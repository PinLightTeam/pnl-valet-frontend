import type { Operation } from '../app/components/00.shared/lib'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it } from 'vitest'
import { balance, periodReport, postings, put, spent, validate } from '../app/components/00.shared/lib'
import { prepareImport } from '../app/components/00.shared/lib/import'
import { operationGroup, operationKind, storedKind } from '../app/components/00.shared/lib/operationKind'
import { localRepository } from '../app/components/00.shared/services'
import { prepare } from '../app/components/02.features/ledger/CsvImport/model/parser'
import { possibleBatchDuplicate, rowIssue, toOperation } from '../app/components/02.features/ledger/PhotoImport/model/operations'
import { parsePhotoText } from '../app/components/02.features/ledger/PhotoImport/model/parser'
import { cash, fixture, purchase } from './ledger-fixture'

const compensation: Operation = {
  ...purchase,
  id: 'shared',
  account: cash.id,
  type: 'refund',
  compensation: true,
  category: 'default.3.taxi',
  date: '2025-02-01',
  amount: 40000,
  name: 'Перевод',
}

it('opens legacy compensation under transfers and keeps purchase refunds separate', () => {
  const kind = operationKind(compensation)
  expect(kind).toBe('compensation')
  expect(operationGroup(kind)).toBe('transfer')
  expect(storedKind(kind)).toEqual({ type: 'refund', compensation: true })
  expect(storedKind('transfer')).toEqual({ type: 'transfer' })
  const refund = { ...purchase, ...storedKind('refund'), refund: purchase.id }
  expect(operationGroup(operationKind(refund))).toBe('refund')
})

it('books one receipt for two rides and edits it in place across JSON and IndexedDB', async () => {
  const s = fixture()
  const ride = { ...purchase, category: compensation.category, amount: 35000 }
  s.operations = [ride, { ...ride, id: 'second', date: '2025-01-02' }]
  const before = balance(s, cash)!
  s.operations.push(compensation)
  const repo = localRepository(new IDBFactory())
  await repo.save(validate(JSON.parse(JSON.stringify(s))), 0)
  const loaded = await repo.load()
  expect(loaded.operations).toEqual(s.operations)
  expect(postings(compensation)).toEqual([{ id: 'shared', account: cash.id, amount: 40000 }])
  expect(balance(loaded, cash)).toBe(before + 40000)
  expect(spent(compensation)).toBe(-40000)
  expect(periodReport(loaded.operations.filter(o => o.category === ride.category))).toMatchObject({ gross: 70000, expenses: 30000 })
  expect(periodReport(loaded.operations.filter(o => o.date === compensation.date))).toEqual({
    gross: 0,
    income: 0,
    expenses: -40000,
    compensations: 40000,
    refunds: 0,
    result: 40000,
  })
  put(loaded.operations, { ...compensation, amount: 45000, category: '3' })
  await repo.save(loaded, loaded.revision)
  const edited = await repo.load()
  expect(balance(edited, cash)).toBe(before + 45000)
  edited.operations = edited.operations.filter(o => o.id !== compensation.id)
  await repo.save(edited, edited.revision)
  expect(balance(await repo.load(), cash)).toBe(before)
})

it('keeps legacy refund limits and rejects ambiguous or invalid compensation records', () => {
  const s = fixture()
  const linked: Operation = { ...purchase, type: 'refund', refund: purchase.id, id: 'legacy' }
  s.operations.push(linked, compensation)
  expect(validate(s)).toEqual(s)
  expect(() => validate({
    ...s,
    operations: [{ ...purchase, date: '2025-01-02' }, linked],
  })).toThrow('исходный расход')
  expect(periodReport(s.operations)).toMatchObject({ refunds: purchase.amount, compensations: 40000, expenses: -40000 })
  expect(() => prepareImport(s, [{ ...linked, id: 'extra', amount: 1 }])).toThrow('превышают')
  const income = s.categories.find(c => c.type === 'income')!

  for (const patch of [
    { type: 'expense' },
    { type: 'income', category: income.id },
    { category: income.id },
    { category: '' },
    { refund: purchase.id },
    { compensation: undefined },
    { amount: 0 },
    { to: purchase.account },
    { date: '2024-12-31' },
    { id: linked.id },
  ]) {
    expect(() => validate({ ...s, operations: [purchase, linked, { ...compensation, ...patch }] })).toThrow()
  }
})

it('requires manual photo classification, checks duplicates and adjusts historical opening once', () => {
  const s = fixture()
  const row = parsePhotoText(
    'Сегодня\nПеревод +400 ₽',
    'photo',
    '2024-12-30',
  )[0]!
  expect(row).toMatchObject({ type: '', selected: false })
  row.type = 'compensation'
  row.selected = true
  expect(rowIssue(
    row,
    cash.id,
    s,
  )).toContain('Сначала импортируйте')
  s.accounts = [cash, { ...s.accounts[1]!, date: '2024-12-29' }]
  s.operations[0] = { ...purchase, date: '2024-12-29' }
  row.category = compensation.category
  expect(rowIssue(
    row,
    cash.id,
    s,
  )).toContain('исходный расход')
  row.sources = [purchase.id]
  const receipt = toOperation(
    row,
    cash.id,
    s,
  )
  expect(receipt).toMatchObject({ type: 'refund', compensation: true, refund: '' })
  expect(receipt.category).toBe(purchase.category)
  expect(receipt.allocations).toEqual([{ source: purchase.id, amount: 40000 }])
  const { next } = prepareImport(s, [receipt])
  expect(next.accounts[0]!.opening).toBe(cash.opening! - 40000)
  expect(balance(next, next.accounts[0]!)).toBe(balance(s, cash))
  const repeat = { ...row, id: 'another' }
  expect(possibleBatchDuplicate(
    repeat,
    [row, repeat],
    cash.id,
  )).toBe(true)
  expect(rowIssue(
    repeat,
    cash.id,
    next,
  )).toContain('повтор')
  expect(rowIssue(
    { ...row, allowDuplicate: true },
    cash.id,
    next,
  )).toContain('уже импортирована')
  const csv = prepare(
    ['date;name;amount', '2024-12-30;Перевод;+400'],
    'csv',
    {
      account: cash.id,
      separator: ';',
      date: '0',
      name: '1',
      amount: '2',
      format: 'iso',
      sign: 'normal',
    },
    next,
  )
  expect(csv.rows[0]).toMatchObject({ possible: true, selected: false, operation: { type: 'income' } })
})

it('requires a purchase for photo refunds and enforces the remaining amount', () => {
  const s = fixture()
  const row = parsePhotoText(
    'Сегодня\nВозврат +400 ₽',
    'shop',
    '2025-01-02',
  )[0]!
  row.type = 'refund'
  expect(rowIssue(
    row,
    cash.id,
    s,
  )).toContain('исходный расход')
  row.refund = purchase.id
  const refund = toOperation(
    row,
    cash.id,
    s,
  )
  expect(refund).toMatchObject({ refund: purchase.id, category: purchase.category })
  expect(refund.compensation).toBeUndefined()
  expect(() => prepareImport(s, [{ ...refund, amount: purchase.amount + 1 }])).toThrow('превышают')
  expect(() => prepareImport(s, [{ ...refund, date: '2024-12-31' }])).toThrow('исходный расход')
})

it('allocates a photo compensation across saved rides after a partial refund', () => {
  const s = fixture()
  const ride = { ...purchase, category: compensation.category, amount: 25000 }
  const second = { ...ride, id: 'second', date: '2025-01-02' }
  s.operations = [ride, second, {
    ...ride,
    id: 'partial',
    type: 'refund',
    refund: ride.id,
    amount: 10000,
  }]
  const row = parsePhotoText(
    'Сегодня\nПеревод +400 ₽',
    'rides',
    second.date,
  )[0]!
  row.type = 'compensation'
  row.sources = [ride.id, second.id]
  row.category = purchase.category
  const receipt = toOperation(
    row,
    cash.id,
    s,
  )
  expect(receipt.category).toBe(ride.category)
  expect(receipt.allocations).toEqual([{ source: ride.id, amount: 15000 }, { source: second.id, amount: 25000 }])
  expect(balance(prepareImport(s, [receipt]).next, cash)).toBe(balance(s, cash)! + 40000)
  expect(rowIssue(
    { ...row, amount: '400.01' },
    cash.id,
    s,
  )).toContain('остаток')
  expect(rowIssue(
    { ...row, date: ride.date },
    cash.id,
    s,
  )).toContain('дату')
})
