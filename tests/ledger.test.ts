import type { Account, Goal, Operation } from '../app/components/00.shared/lib'
import { expect, it } from 'vitest'
import {
  allocate,
  balance,
  cents,
  empty,
  free,
  money,
  put,
  spent,
  validate,
} from '../app/components/00.shared/lib'
import { localRepository } from '../app/components/00.shared/services'
import { prepare } from '../app/components/02.features/ledger/CsvImport/model/parser'
import { quickExpenses } from '../app/components/02.features/ledger/OperationEditor/model/quick'
import 'fake-indexeddb/auto'

const date = '2025-01-01'
const cash: Account = {
  id: 'a',
  name: 'Банк',
  date,
  kind: 'debit',
  opening: 20000000,
  limit: 0,
  archived: false,
}
const card: Account = {
  ...cash,
  id: 'b',
  kind: 'credit',
  opening: 0,
  limit: 1000000,
}
const purchase: Operation = {
  id: 'x',
  name: 'Кафе',
  date,
  amount: 100000,
  type: 'expense',
  category: '2',
  account: 'b',
  to: '',
  refund: '',
}
const transfer: Operation = {
  ...purchase,
  id: 't',
  type: 'transfer',
  account: 'a',
  to: 'b',
  category: '',
}
function fixture() {
  return {
    ...empty(),
    accounts: [cash, card],
    operations: [purchase, transfer],
  }
}
it('stores exact kopecks and validates input', () => {
  expect(cents('1 234,56')).toBe(123456)
  expect(cents('-0.01')).toBe(-1)
  expect(money(1000000)).toBe('10 000 ₽')

  for (const raw of ['1.234', '1e6', '-', ''])
    expect(() => cents(raw)).toThrow()
})
it('repayment and editing a transfer affect both balances but not spending', () => {
  const s = validate(fixture())
  expect(balance(s, card)).toBe(0)
  expect(balance(s, cash)).toBe(19900000)
  put(s.operations, { ...transfer, amount: 1000000 })
  expect(balance(s, cash)).toBe(19000000)
  expect(balance(s, card)).toBe(900000)
  s.operations = [purchase]
  expect(balance(s, card)).toBe(-100000)
  expect(spent(transfer)).toBe(0)
  expect(balance(s, { ...cash, opening: null })).toBeNull()
})
it('enforces refund, date, category and account links', () => {
  const s = fixture()
  const refund: Operation = {
    ...purchase,
    type: 'refund',
    refund: 'x',
    id: 'r',
  }
  s.operations.push(refund)
  expect(spent(refund) + spent(purchase)).toBe(0)
  expect(validate(s)).toEqual(s)

  for (const patch of [
    { refund: 'missing' },
    { category: '0' },
    { amount: 100001 },
    { date: '2025-02-31' },
    { account: 'missing' },
  ]) {
    put(s.operations, { ...refund, ...patch })
    expect(() => validate(s)).toThrow()
  }
})
it('reserves savings across goals without touching balance', () => {
  const s = fixture()
  const savings: Account = { ...cash, kind: 'savings' }
  s.accounts = [savings, card]
  s.operations = []
  const g: Goal = {
    name: 'Дом',
    id: '1',
    account: 'a',
    target: 20000000,
    deadline: '2030-01-01',
    entries: [{ amount: 6800000, date }],
  }
  s.goals = [g, { ...g, id: '2', entries: [{ amount: 4200000, date }] }]
  expect(free(s, savings)).toBe(9000000)
  allocate(
    s,
    g,
    1000000,
  )
  expect(free(s, savings)).toBe(8000000)
  expect(balance(validate(s), savings)).toBe(20000000)
  expect(() => allocate(
    s,
    g,
    8000001,
  )).toThrow()
})
it('updates the same income plan within available income', () => {
  const s = fixture()
  s.operations.push({
    ...purchase,
    id: 'salary',
    type: 'income',
    category: '6',
  })
  const p = { id: 'salary', budget: 90000, reserve: 10000 }
  put(s.plans, p)
  put(s.plans, p)
  expect(validate(s).plans).toHaveLength(1)
  put(s.plans, { ...p, reserve: 10001 })
  expect(() => validate(s)).toThrow()
})
it('commits only valid snapshots, rejects stale tabs and rolls back invalid restores', async () => {
  const repo = localRepository()
  expect(await repo.load()).toEqual(empty())
  const first = await repo.save(fixture(), 0)
  await expect(repo.save(empty(), 0)).rejects.toThrow()
  await expect(repo.save(
    { ...empty(), operations: [transfer] },
    1,
    true,
  )).rejects.toThrow()
  expect(await repo.load()).toEqual(first)
  const restored = await repo.save(
    validate(JSON.parse(JSON.stringify(first))),
    1,
    true,
  )
  expect(await localRepository().load()).toEqual({ ...first, revision: 2 })
  expect(restored.operations).toEqual(first.operations)
})

it('keeps identical CSV trips, flags overlaps and skips reimported rows', () => {
  const s = fixture()
  const lines = [
    'Дата;Название;Сумма',
    '02.01.2025;"Такси; А";-600',
    '02.01.2025;"Такси; А";-600',
    '31.02.2025;Ошибка;-60',
    '01.01.2024;Раньше;-100',
  ]
  const mapping = {
    account: 'a',
    separator: ';',
    date: '0',
    name: '1',
    amount: '2',
    format: 'ru',
    sign: 'normal',
  }
  const result = prepare(
    lines,
    'file',
    mapping,
    s,
  )
  expect(result.issues).toHaveLength(2)
  expect(result.rows).toHaveLength(2)

  for (const row of result.rows) {
    expect(row.operation.name).toBe('Такси; А')
    s.operations.push({ ...row.operation, category: '3' })
  }

  expect(prepare(
    lines,
    'file',
    mapping,
    validate(s),
  ).duplicates).toBe(2)
  expect(prepare(
    lines,
    'other',
    mapping,
    s,
  ).rows.every(r => r.possible && !r.selected)).toBe(true)
})

it('seeds an empty ledger with a complete two-level catalog and no transactions', () => {
  const s = validate(empty())
  expect(s.operations).toEqual([])
  expect(s.categories.filter(c => !c.parent)).toHaveLength(32)
  expect(s.categories.filter(c => c.parent)).toHaveLength(161)
  expect(new Set(s.categories.map(c => [c.type, c.parent, c.name].join('/'))).size).toBe(193)
})

it('upgrades a stored v1 snapshot atomically across tabs and after JSON restore', async () => {
  const old = fixture()
  old.revision = 42
  old.categories = old.categories.filter(c => /^[0-7]$/.test(c.id))
  const food = old.categories.find(c => c.id === '0')!
  old.categories.push({
    ...food,
    id: 'mine',
    parent: '0',
    name: 'РЕСТОРАНЫ',
    archived: true,
  })
  old.operations.push({ ...purchase, id: 'mine-op', category: 'mine' })
  old.categories.find(c => c.id === '3')!.name = 'Личные расходы'
  old.categories.find(c => c.id === '4')!.parent = '5'
  old.categories.push({ ...food, id: 'car', name: 'Своя группа' }, { ...food, id: 'pet-custom', name: 'Питомцы' })
  const json = JSON.stringify(old)
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.open('pnl-valet', 1)
    req.onupgradeneeded = () => req.result.createObjectStore('ledger')
    req.onsuccess = () => {
      const tx = req.result.transaction('ledger', 'readwrite')
      tx.objectStore('ledger').put(old, 'current')
      tx.oncomplete = () => resolve()
      tx.onabort = () => reject(tx.error)
      req.result.close()
    }
  })
  const repo = localRepository()
  const [first, other] = await Promise.all([repo.load(), localRepository().load()])
  expect(first).toEqual(other)
  expect(first.revision).toBe(42)
  expect(first.operations).toEqual(old.operations)
  expect(first.categories.slice(0, old.categories.length)).toEqual(old.categories)
  expect(first.categories.some(c => c.id === 'default.0.delivery')).toBe(true)
  expect(first.categories.some(c => ['3', '4', 'car', 'pets'].includes(c.parent) || ['pets', 'default.0.restaurant'].includes(c.id))).toBe(false)
  expect(await repo.load()).toEqual(first)
  const saved = await repo.save(old, 42)
  expect(saved).toEqual({ ...first, revision: 43 })
  const restored = await repo.save(
    validate(JSON.parse(json)),
    43,
    true,
  )
  expect(restored).toEqual({ ...first, revision: 44 })
  await expect(repo.save(old, 43)).rejects.toThrow(/другой вкладке/)
  expect(await repo.load()).toEqual(restored)
})

it('suggests frequent and recent expenses only from active branches', () => {
  const ledger = empty()
  ledger.operations = ['3', '1', '2', '2'].map((category, id) => ({ ...purchase, id: String(id), category }))
  const ids = () => quickExpenses(ledger).map(c => c.id)
  expect(ids()).toEqual(['2', '3', '1'])

  for (const c of ledger.categories)
    c.archived = c.id === '0' || c.parent === '3'

  expect(ids()).not.toContain('2')
  expect(ids()).not.toContain('3')
  ledger.categories = []
  expect(ids()).toEqual([])
})
