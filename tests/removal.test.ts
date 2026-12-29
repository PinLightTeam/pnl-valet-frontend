import { IDBFactory } from 'fake-indexeddb'
import { expect, it } from 'vitest'
import { balance, empty, validate } from '../app/components/00.shared/lib'
import { removalPlan, removeCategory } from '../app/components/00.shared/lib/categoryRemoval'
import { localRepository } from '../app/components/00.shared/services'

function fixture() {
  const s = empty()
  const date = '2025-01-01'
  s.accounts.push({
    id: 'a',
    name: 'Банк',
    date,
    kind: 'cash',
    opening: 10000,
    limit: 0,
    archived: false,
  })
  const purchase = {
    id: 'x',
    name: 'Еда',
    date,
    type: 'expense' as const,
    category: '2',
    account: 'a',
    to: '',
    refund: '',
    amount: 500,
  }
  s.operations.push(purchase, { ...purchase, id: 'y', category: '0' })

  for (const id of ['r1', 'r2']) {
    s.operations.push({
      ...purchase,
      id,
      type: 'refund',
      refund: 'x',
      amount: 100,
    })
  }

  return validate(s)
}

it('moves the complete tree and refunds without changing history or balance', () => {
  const s = fixture()
  const before = structuredClone(s)
  const plan = removalPlan(s, '0')
  expect(plan.operations).toHaveLength(4)
  removeCategory(
    s,
    '0',
    'default.3.metro',
  )
  expect(validate(s).operations).toEqual(before.operations.map(o => ({ ...o, category: 'default.3.metro' })))
  expect(balance(s, s.accounts[0]!)).toBe(balance(before, before.accounts[0]!))
  expect(s.categories).toEqual(before.categories.filter(c => !plan.ids.has(c.id)))
})

it('rejects missing, wrong type, inside tree and archived destinations before mutation', () => {
  const s = fixture()
  s.categories.find(c => c.id === '3')!.archived = true
  const before = structuredClone(s)

  for (const id of ['', 'missing', '6', '0', '2', '3', 'default.3.metro']) {
    expect(() => removeCategory(
      s,
      '0',
      id,
    )).toThrow()
    expect(s).toEqual(before)
  }
})

it('keeps legacy snapshots intact and validates version, ids and conflicts', () => {
  const s = empty()
  expect(validate(s)).toEqual(s)

  for (const ids of [[''], [1], ['0'], ['x', 'x']])
    expect(() => validate({ ...s, categoryTombstones: { version: 1, ids } })).toThrow()

  expect(() => validate({ ...s, categoryTombstones: { version: 2, ids: [] } })).toThrow()
})

it('persists single and group deletions through restore, concurrent writes and reload', async () => {
  const repo = localRepository(new IDBFactory())
  const s = await repo.load()
  s.categories.push({
    id: 'custom',
    name: 'Своя',
    type: 'expense',
    parent: '',
    archived: false,
  })
  removeCategory(s, 'custom')
  removeCategory(s, '1')
  removeCategory(s, '3')
  const saved = await repo.save(s, s.revision)
  expect(saved.categories).toEqual(s.categories)
  expect(saved.categories.some(c => c.id === '2')).toBe(true)
  await expect(repo.save(empty(), s.revision)).rejects.toThrow(/вкладке/)
  const restored = await repo.save(
    validate(JSON.parse(JSON.stringify(saved))),
    saved.revision,
    true,
  )
  expect(restored.categories).toEqual(s.categories)
  expect(await repo.load()).toEqual(restored)
  expect(await repo.load()).toEqual(restored)
})
