import { describe, expect, it } from 'vitest'
import { empty } from '../app/components/00.shared/lib'
import { possibleBatchDuplicate, possibleDuplicate, rowIssue, toOperation } from '../app/components/02.features/ledger/PhotoImport/model/operations'
import { parsePhotoText } from '../app/components/02.features/ledger/PhotoImport/model/parser'
import { suggestDetails } from '../app/components/02.features/ledger/PhotoImport/model/suggestions'

const reference = '2026-12-29'

describe('photo import', () => {
  it('reads grouped dates, signed ruble amounts and wrapped operation names', () => {
    const rows = parsePhotoText(
      'Сегодня\nКофейня −460 ₽\nЗарплата +100 000,50 руб.\nВчера\nМагазин\n- 1 840 ₽\nБаланс 200 000 ₽',
      'hash',
      reference,
    )
    expect(rows.map(({ name, date, amount, type }) => [name, date, amount, type])).toEqual([
      ['Кофейня', '2026-12-29', '460', 'expense'],
      ['Зарплата', '2026-12-29', '100000.50', 'income'],
      ['Магазин', '2026-12-28', '1840', 'expense'],
    ])
    expect(rows.every(row => row.selected)).toBe(true)
  })

  it('does not guess ambiguous signs, missing dates or transfers', () => {
    const rows = parsePhotoText(
      'Кофе 400 ₽\n24 декабря\nПеревод +1 000 RUB\nПокупка -20.50 RUB',
      'hash',
      reference,
    )
    expect(rows[0]).toMatchObject({ date: '', type: '', selected: false })
    expect(rows[1]).toMatchObject({ date: '2026-12-24', type: '', selected: false })
    expect(rows[2]).toMatchObject({ date: '2026-12-24', type: 'expense', selected: true })
  })

  it('handles change of year for dates without a year', () => {
    const [row] = parsePhotoText(
      '31 декабря\nТакси -500 ₽',
      'hash',
      '2027-01-02',
    )
    expect(row?.date).toBe('2026-12-31')
  })

  it('recognizes bank list metadata without importing daily totals or advertisements', () => {
    const text = [
      'Т-БАНК',
      'Операции',
      '12 345 Р 67 890 Р',
      'Траты Доходы',
      '18 декабря -1 092 ₽',
      'Steam -150 ₽',
      'Цифровые товары Black |',
      '@ Зоомагазин \u2014-246 ₽',
      '=== Животные +24 Дебетовая карта',
      'Пополнение через банк +1 560 ₽',
      'Пополнения Дебетовая карта',
      'Заработная плата по трудовому договору',
      'Между своими счетами 40 ₽',
      'Переводы Black Копилка',
      'Але Рассрочки Ha 6 881,09 Р -190 Р',
      'Незнакомый магазин -190 ₽',
      '17 декабря -50 ₽',
      'Себе в другой банк -50 ₽',
      'Переводы Black',
    ].join('\n')
    const rows = parsePhotoText(
      text,
      'bank',
      reference,
    )
    const ledger = empty()
    ledger.accounts = ['Black', 'Дебетовая карта', 'Копилка'].map(name => ({
      id: name,
      name,
      date: '2025-01-01',
      kind: 'debit',
      opening: 1000000,
      limit: 0,
      archived: false,
    }))

    for (const row of rows)
      suggestDetails(row, ledger)

    expect(rows.map(row => [row.name, row.amount, row.date, row.category, row.account, row.type, row.to])).toEqual([
      ['Steam', '150', '2026-12-18', 'default.leisure.games', 'Black', 'expense', ''],
      ['Зоомагазин', '246', '2026-12-18', 'pets', 'Дебетовая карта', 'expense', ''],
      ['Пополнение через банк', '1560', '2026-12-18', '6', 'Дебетовая карта', 'income', ''],
      ['Между своими счетами', '40', '2026-12-18', '', 'Black', 'transfer', 'Копилка'],
      ['Незнакомый магазин', '190', '2026-12-18', '', '', 'expense', ''],
      ['Себе в другой банк', '50', '2026-12-17', '', 'Black', 'transfer', ''],
    ])
    expect(rowIssue(
      rows[4]!,
      'Black',
      ledger,
    )).toBe('Выберите категорию')
    expect(rowIssue(
      rows[5]!,
      'Black',
      ledger,
    )).toBe('Выберите два разных счёта')
    expect(toOperation(
      rows[3]!,
      'Black',
      ledger,
    )).toMatchObject({
      type: 'transfer',
      account: 'Black',
      to: 'Копилка',
      category: '',
    })
  })

  it('checks both sides of a transfer for overlapping rows', () => {
    const rows = parsePhotoText(
      'Сегодня\nМежду своими счетами -100 ₽\nКопилка +100 ₽',
      'overlap',
      reference,
    )
    Object.assign(rows[0]!, { account: 'a', to: 'b', selected: true })
    rows[1]!.account = 'b'
    expect(possibleBatchDuplicate(rows[1]!, rows)).toBe(false)
    Object.assign(rows[1]!, { type: 'transfer', account: 'a', to: 'b' })
    expect(possibleBatchDuplicate(rows[1]!, rows)).toBe(true)
    expect(possibleBatchDuplicate(rows[0]!, rows.toReversed())).toBe(true)
  })

  it('keeps clipped screenshot rows without a known date and does not guess unknown accounts', () => {
    const [row] = parsePhotoText(
      'Магазин -120 ₽\nСупермаркеты Black',
      'clip',
      reference,
    )
    const ledger = empty()
    suggestDetails(row!, ledger)
    expect(row).toMatchObject({
      date: '',
      accountHint: 'Black',
      account: '',
      category: '1',
      selected: false,
    })
  })

  it('flags overlapping screenshot rows before saving', () => {
    const rows = [
      ...parsePhotoText(
        'Сегодня\nКофе -125,50 ₽',
        'first',
        reference,
      ),
      ...parsePhotoText(
        'Сегодня\nКофе -125.50 ₽',
        'second',
        reference,
      ),
    ]
    expect(possibleBatchDuplicate(rows[0]!, rows)).toBe(false)
    expect(possibleBatchDuplicate(rows[1]!, rows)).toBe(true)
    rows[0]!.selected = false
    expect(possibleBatchDuplicate(rows[1]!, rows)).toBe(false)
  })

  it('validates required details and prevents exact and unconfirmed possible duplicates', () => {
    const ledger = empty()
    ledger.accounts.push({
      id: 'a',
      name: 'Карта',
      kind: 'debit',
      opening: 100000,
      date: '2025-01-01',
      limit: 0,
      archived: false,
    })
    const [row] = parsePhotoText(
      '01.01.2025\nКофе -125,50 ₽',
      'hash',
      reference,
    )
    expect(row).toBeDefined()
    const draft = row!
    expect(() => toOperation(
      draft,
      'a',
      ledger,
    )).toThrow('Выберите категорию')
    draft.category = ledger.categories.find(category => category.type === 'expense' && !category.parent)!.id
    ledger.accounts.push({ ...ledger.accounts[0]!, id: 'b', date: '2025-01-02' })
    const transfer = { ...draft, type: 'transfer' as const, to: 'b' }
    expect(rowIssue(
      transfer,
      'a',
      ledger,
    )).toBe('')
    expect(ledger.accounts[1]).toMatchObject({ date: '2025-01-02', opening: 100000 })
    const operation = toOperation(
      draft,
      'a',
      ledger,
    )
    expect(operation.amount).toBe(12550)
    ledger.operations.push({ ...operation, id: 'other' })
    expect(possibleDuplicate(
      draft,
      'a',
      ledger,
    )).toBe(true)
    expect(() => toOperation(
      draft,
      'a',
      ledger,
    )).toThrow('Подтвердите возможный повтор')
    draft.allowDuplicate = true
    expect(toOperation(
      draft,
      'a',
      ledger,
    )).toEqual(operation)
    ledger.operations.push(operation)
    expect(() => toOperation(
      draft,
      'a',
      ledger,
    )).toThrow('Эта операция уже импортирована')
  })
})

it('offers a unique local OCR match without replacing the source', () => {
  const ledger = empty()
  const parse = () => parsePhotoText(
    '01.01.2025\nсе; 3000nTToprP® -400 ₽\nЖивотные',
    'ocr',
    reference,
  )[0]!
  const row = parse()
  suggestDetails(row, ledger)
  expect(row.suggestedName).toBeUndefined()
  expect(row.category).toBeTruthy()
  const known = {
    id: 'known',
    name: 'ЗооОптТоргРФ',
    category: row.category,
    date: row.date,
    type: 'expense' as const,
    amount: 40000,
    account: 'a',
    to: '',
    refund: '',
  }
  ledger.operations.push(known)
  suggestDetails(row, ledger)
  expect(row.name).toBe('се; 3000nTToprP®')
  expect(row.suggestedName).toBe(known.name)
  ledger.operations.push({ ...known, id: 'second', name: 'Зоо Опт Торг РФ' })
  const ambiguous = parse()
  suggestDetails(ambiguous, ledger)
  expect(ambiguous.suggestedName).toBeUndefined()
})

it('does not confuse a deposit with a transfer on the receiving account', () => {
  const [income] = parsePhotoText(
    '01.01.2025\nПодарок +400 ₽',
    'deposit',
    reference,
  )
  const ledger = empty()
  ledger.operations.push({
    id: 'move',
    name: 'Подарок',
    type: 'transfer',
    amount: 40000,
    date: income!.date,
    account: 'a',
    to: 'b',
    category: '',
    refund: '',
  })
  expect(possibleDuplicate(
    income!,
    'b',
    ledger,
  )).toBe(false)
  const move = {
    ...income!,
    id: 'move',
    type: 'transfer' as const,
    account: 'a',
    to: 'b',
  }
  expect(possibleBatchDuplicate(
    income!,
    [move],
    'b',
  )).toBe(false)
})
