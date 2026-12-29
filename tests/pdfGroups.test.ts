import { expect, it, vi } from 'vitest'
import { localRepository } from '../app/components/00.shared/services'
import { book } from '../app/components/00.shared/stores'
import { usePhotoImport } from '../app/components/02.features/ledger/PhotoImport/model'
import { statement } from '../app/components/02.features/ledger/PhotoImport/model/pdf'
import { useQueues } from '../app/components/02.features/ledger/PhotoImport/model/queues'
import { classifier, ruleKey } from '../app/components/02.features/ledger/PhotoImport/model/rules'
import { fixture, purchase } from './ledger-fixture'
import { layout, table } from './pdfFixture'
import 'fake-indexeddb/auto'

async function parse(entries: string[][]) {
  const source = statement()

  for (const [index, parts] of entries.entries()) {
    const [amount, name, ...rest] = parts
    const data = table(name, amount).slice(0, 5)
    data[4]![4] = rest.shift() ?? ''

    for (const line of rest) data.push(['', '', '', '', line])

    source.page(layout(data), index + 1)
  }

  await source.keys()

  return source.rows.map((row, i) => ({ ...row, id: `pdf-test-${i}` }))
}

it('joins all purpose lines and isolates masked destinations by direction and full identity', async () => {
  const own = ['Внутренний перевод', 'на договор']
  const external = ['Внешний перевод', 'по номеру телефона']
  const rows = await parse([
    ['-1 ₽', 'Оплата', 'в Studio 42', 'Digital 24', 'телефон +7 999 222 11 22', 'Подпись'],
    ['-2 ₽', ...own, '1234567890'],
    ['-3 ₽', ...own, '9876567890'],
    ['+4 ₽', ...own, '1234567890'],
    ['-5 ₽', ...own, '1234567890'],
    ['-6 ₽', ...external, '+7 999 222 11 22'],
    ['-7 ₽', ...external, '+7 998 222 11 22'],
    ['+8 ₽', 'Перевод'],
    ['-9 ₽', 'Оплата'],
    ['+10 ₽', 'Возврат покупки'],
    ['+11 ₽', 'Компенсация'],
    ['-12 ₽', 'Снятие'],
    ['+13 ₽', 'Кэшбэк'],
    ['+14 ₽', 'Проценты на остаток'],
    ['+15 ₽', 'Зарплата'],
    ['-16 ₽', 'Комиссия'],
  ])
  expect(rows[0]!.name).toBe('Оплата в Studio 42 Digital 24')
  expect(rows[1]!.name).toContain('•••7890')
  expect(JSON.stringify(rows)).not.toMatch(/1234567890|9876567890|222 11 22/)
  expect(new Set(rows.slice(1, 7).map(r => r.pdf?.key)).size).toBe(5)
  expect(rows.slice(7, 9).every(r => !r.pdf?.key)).toBe(true)
  expect(rows.slice(1, 8).every(r => !r.type)).toBe(true)
  expect(rows.slice(9).map(r => r.type)).toEqual(['refund', 'compensation', '', 'income', 'income', 'income', 'expense'])
  book.value = fixture()
  const model = usePhotoImport(true)
  model.begin('a')
  model.enabled.value = false
  model.initialize(rows)
  expect(model.groups.value[0]).toHaveLength(2)
  model.apply(
    model.groups.value[0]!,
    { type: 'transfer', target: 'b' },
    false,
  )
  expect(model.rows.value[1]).toMatchObject({ to: 'b', selected: true })
  expect(model.rows.value[2]).toMatchObject({ type: 'unresolved', selected: true, category: '' })
  expect(model.rows.value.slice(-4).every(row => row.selected)).toBe(true)
  expect(model.issue({ ...rows[9]!, type: 'income', category: '6' })).toMatch(/исходный/)
})

it('respects unique history, conflicts, explicit rules and archived targets', async () => {
  const ledger = fixture()
  const [row] = await parse([['-1 ₽', 'Покупка в Steam']])
  const run = () => {
    const draft = { ...row! }
    classifier(
      ledger,
      'a',
      new Map(),
    )(draft)

    return draft.category
  }
  expect(ledger.categories.find(c => c.id === run())?.name).toBe('Видеоигры')
  ledger.operations.push({ ...purchase, name: 'steam' })
  expect(run()).toBe('2')
  ledger.operations.push({ ...purchase, name: 'Оплата в STEAM', category: '1' })
  expect(run()).toBe('')
  const rules = new Map([[ruleKey(row!, 'a'), { type: 'expense' as const, target: '1' }]])
  classifier(
    ledger,
    'a',
    rules,
  )(row!)
  expect(row!.category).toBe('1')
  ledger.categories = ledger.categories.map(c => ({ ...c, archived: c.id === '1' }))
  row!.category = ''
  classifier(
    ledger,
    'a',
    rules,
  )(row!)
  expect(row!.category).toBe('')
})

it('paginates 3058 drafts and stages bulk rules only for confirmed import', async () => {
  const storage = { getItem: vi.fn(() => null), setItem: vi.fn() }
  vi.stubGlobal('localStorage', storage)

  try {
    book.value = await localRepository().save(fixture(), 0)
    const model = usePhotoImport(true)
    model.begin('a')
    const rows = await parse(Array.from({ length: 3058 }, (_, i) => [`-${i + 1} ₽`, i % 2 ? 'Оплата в Steam' : 'Покупка в Studio 42']))
    model.initialize(rows)
    expect(model.selected.value).toHaveLength(3058)
    const queues = useQueues(model)
    queues.filter.value = 'category'
    expect(queues.visible.value).toHaveLength(25)
    model.apply(
      model.groups.value[0]!,
      { type: 'expense', target: '2' },
      true,
    )
    expect(queues.filtered.value).toHaveLength(0)
    queues.filter.value = 'selected'
    expect(queues.filtered.value).toHaveLength(3058)
    expect(model.preview.value.plan?.next.operations).toHaveLength(3060)
    expect(await model.commit()).toBe(false)
    expect(book.value.operations).toHaveLength(2)
    expect(storage.setItem).not.toHaveBeenCalled()
    model.confirmed.value = true
    expect(await model.commit()).toBe(true)
    expect(book.value.operations).toHaveLength(3060)
    expect(storage.setItem).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(storage.setItem.mock.calls)).not.toContain('Studio')
  }
  finally { vi.unstubAllGlobals() }
})

it('only reuses a transfer rule for the same destination, direction and active accounts', async () => {
  const ledger = fixture()
  const name = 'Внутренний перевод'
  const rows = await parse([
    ['+1 ₽', name, 'с договора 1111111234'],
    ['+2 ₽', name, 'с договора 2222221234'],
    ['-1 ₽', name, 'с договора 1111111234'],
    ['+3 ₽', name, 'с договора 1111111234'],
    ['+4 ₽', name, 'с договора ****1234'],
  ])
  const rules = new Map([[ruleKey(rows[0]!, 'a'), { type: 'transfer' as const, target: 'b' }]])
  const apply = classifier(
    ledger,
    'a',
    rules,
  )
  const archived = { ...ledger, accounts: ledger.accounts.map(a => ({ ...a, archived: a.id === 'b' })) }
  const copy = { ...rows[0]! }
  classifier(
    archived,
    'a',
    rules,
  )(copy)
  expect(copy.type).toBe('unresolved')
  rows.forEach(apply)
  expect(rows.map(row => row.account)).toEqual(['b', '', '', 'b', ''])
  expect(rows[4]!.pdf?.key).toBeUndefined()
})

it('keeps matching transfers on review and never fills refund sources in bulk', async () => {
  const rows = await parse([
    ['+10 ₽', 'Возврат покупки в Studio 42'],
    ['+12 ₽', 'Возврат покупки в Studio 42'],
    ['+1000 ₽', 'Внутренний перевод', 'с договора 1234567890'],
  ])
  book.value = fixture()
  rows[2]!.date = '2025-01-01'
  const model = usePhotoImport(true)
  model.begin('b')
  model.enabled.value = false
  model.initialize(rows)
  model.apply(
    model.groups.value[0]!,
    { type: 'income', target: '6' },
    true,
  )
  expect(rows[0]!.type).toBe('unresolved')
  model.apply(
    model.groups.value[0]!,
    { type: 'compensation', target: 'x' },
    true,
  )
  expect(rows[1]!.sources).toEqual([])
  model.apply(
    model.groups.value[1]!,
    { type: 'transfer', target: 'a' },
    false,
  )
  expect(model.issue(model.rows.value[2]!)).toMatch(/повтор/)
  expect(model.selected.value).toHaveLength(0)
  expect(model.canSave.value).toBe(false)
})
