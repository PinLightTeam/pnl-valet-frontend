import type { Operation } from '../app/components/00.shared/lib'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it } from 'vitest'
import { balance, periodReport, validate } from '../app/components/00.shared/lib'
import { availableExpenses, distribute } from '../app/components/00.shared/lib/reimbursements'
import { localRepository } from '../app/components/00.shared/services'
import { cash, fixture, purchase, transfer } from './ledger-fixture'

const ride = { ...purchase, name: 'Внешний перевод', category: 'default.3.taxi', amount: 30000 }
const second = { ...ride, id: 'second', date: '2025-01-02' }
const refund: Operation = {
  ...ride,
  type: 'refund',
  id: 'refund',
  refund: ride.id,
  amount: 10001,
}
const rows = [ride, second, refund, transfer]
const date = '2025-01-03'
const expenses = availableExpenses(rows, '')
const ids = [ride.id, second.id]
const receipt: Operation = {
  ...ride,
  date,
  account: cash.id,
  type: 'refund',
  compensation: true,
  id: 'receipt',
  amount: 40000,
  ...distribute(
    expenses,
    ids,
    date,
    40000,
  ),
}
const ledger = { ...fixture(), operations: [...rows, receipt] }

it('shares exact kopecks across two rides after a refund, keeping one credit through backup and IndexedDB', async () => {
  expect(expenses.map(o => o.id)).toEqual(ids)
  expect(receipt.allocations).toEqual([{ source: ride.id, amount: 19999 }, { source: second.id, amount: 20001 }])
  const repo = localRepository(new IDBFactory())
  await repo.save(validate(JSON.parse(JSON.stringify(ledger))), 0)
  const loaded = await repo.load()
  expect(loaded.operations).toEqual(ledger.operations)
  expect(balance(loaded, cash)).toBe(balance({ ...ledger, operations: rows }, cash)! + 40000)
  expect(periodReport(loaded.operations.filter(o => o.date === date))).toMatchObject({ gross: 0, income: 0, expenses: -40000 })
  expect(availableExpenses(loaded.operations, receipt.id)).toEqual(expenses)
})

it('limits repeated claims in either order and releases the balance on deletion', () => {
  const remaining = availableExpenses(ledger.operations, '')
  expect(remaining).toMatchObject([{ id: second.id, remaining: 9999 }])

  for (const last of [
    {
      ...refund,
      id: 'last',
      date,
      refund: second.id,
      amount: 9999,
    },
    { ...receipt, id: 'last', amount: 9999, allocations: [{ source: second.id, amount: 9999 }] },
  ]) {
    const operations = [last, ...ledger.operations]
    expect(availableExpenses(validate({ ...ledger, operations }).operations, '')).toEqual([])
    expect(() => validate({
      ...ledger,
      operations: [...operations, {
        ...refund,
        id: 'extra',
        amount: 1,
        date,
        refund: second.id,
      }],
    })).toThrow('превышают')
    expect(availableExpenses(operations.filter(o => o.id !== receipt.id), '')).toHaveLength(2)
  }
})

it('rejects mixed categories, future dates, exhausted budgets and destructive source edits', () => {
  expect(() => distribute(
    expenses,
    [],
    date,
    40000,
  )).toThrow('исходный расход')
  const mixed = [...expenses, { ...purchase, id: 'food', remaining: 1 }]
  expect(() => distribute(
    mixed,
    [ride.id, 'food'],
    date,
    2,
  )).toThrow('Разделите')
  expect(() => distribute(
    expenses,
    ids,
    ride.date,
    40000,
  )).toThrow('дату')
  expect(() => distribute(
    expenses,
    ids,
    date,
    50000,
  )).toThrow('остаток')
  expect(() => distribute(
    expenses,
    ids,
    date,
    1,
  )).toThrow('копейк')

  for (const replacement of [[], [{ ...second, amount: 20000 }], [{ ...second, category: purchase.category }], [{ ...second, date: '2025-01-04' }], [{ ...transfer, id: second.id }]])
    expect(() => validate({ ...ledger, operations: [ride, refund, receipt, ...replacement] })).toThrow()
})

it('rejects malformed allocations while keeping legacy unlinked receipts valid', () => {
  const part = { source: second.id, amount: 20000 }

  for (const allocations of [[], [part], [part, part], [part, { ...part, source: transfer.id }], [{ ...part, amount: 0 }]])
    expect(() => validate({ ...ledger, operations: [...rows, { ...receipt, allocations }] })).toThrow()

  expect(() => validate({ ...ledger, operations: [{ ...ride, allocations: receipt.allocations }] })).toThrow()
  expect(availableExpenses(validate({ ...ledger, operations: [...rows, { ...receipt, allocations: undefined }] }).operations, '')).toEqual(expenses)
})
