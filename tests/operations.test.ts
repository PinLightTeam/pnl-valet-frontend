import type { Operation } from '../app/components/00.shared/lib'
import { IDBFactory } from 'fake-indexeddb'
import { expect, it } from 'vitest'
import { balance, creditStatus, periodReport } from '../app/components/00.shared/lib'
import { prepareImport, sameMovement } from '../app/components/00.shared/lib/import'
import { localRepository } from '../app/components/00.shared/services'
import { card, cash, fixture, purchase, transfer } from './ledger-fixture'

it('restores each opening against its original boundary and posts the boundary day normally', () => {
  const s = fixture()
  s.accounts = [{ ...cash, date: '2024-12-20' }, card]
  const plan = prepareImport(s, [
    { ...transfer, id: 'early', date: '2024-12-10' },
    { ...transfer, id: 'boundary', date: '2024-12-20' },
    { ...purchase, id: 'later', date: '2025-01-01' },
  ])
  expect(plan.changes.map(change => change.after.opening)).toEqual([20100000, -200000])
  const [a, b] = plan.next.accounts
  expect(balance(plan.next, a!)).toBe(balance(s, cash)! - transfer.amount)
  expect(balance(plan.next, b!)).toBe(-purchase.amount)
  expect(balance(
    plan.next,
    b!,
    '2024-12-19',
  )).toBe(-100000)
  expect(balance(
    plan.next,
    a!,
    '2024-12-09',
  )).toBeNull()
  expect(s.accounts[1]).toEqual(card)
  expect(s.operations).toHaveLength(2)
})

it('preserves unknown openings and rejects positive credit openings', () => {
  const s = fixture()
  const historical = { ...purchase, id: 'old', date: '2024-12-10' }
  expect(() => prepareImport(s, [historical])).toThrow('положительный')
  s.accounts = [cash, { ...card, opening: null }]
  const { next } = prepareImport(s, [historical])
  expect(next.accounts[1]).toMatchObject({ date: historical.date, opening: null })
  expect(balance(next, next.accounts[1]!)).toBeNull()
})

it('persists history atomically and rejects invalid rows and stale previews', async () => {
  const repo = localRepository(new IDBFactory())
  const initial = await repo.save(fixture(), 0)
  const old = {
    ...purchase,
    account: cash.id,
    id: 'old',
    date: '2024-12-18',
    amount: 150000,
  }
  const { next } = prepareImport(initial, [old])
  expect(next.accounts[0]!.opening).toBe(cash.opening! + old.amount)
  expect(balance(next, next.accounts[0]!)).toBe(balance(initial, cash))
  expect(() => prepareImport(initial, [old, { ...purchase, id: 'bad', category: '' }])).toThrow()
  expect(await repo.load()).toEqual(initial)
  const saved = await repo.save(next, initial.revision)
  await expect(repo.save(initial, initial.revision)).rejects.toThrow('изменены')
  expect(await repo.load()).toEqual(saved)
})

it('keeps principal out of reports, clamps credit and books refunds on receipt', () => {
  const refund: Operation = {
    ...purchase,
    id: 'back',
    type: 'refund',
    refund: purchase.id,
    amount: 30000,
    date: '2025-02-01',
  }
  const salary: Operation = { ...purchase, type: 'income', amount: 10000000 }
  expect(periodReport([transfer, purchase, salary, refund])).toEqual({
    gross: 100000,
    expenses: 70000,
    refunds: 30000,
    compensations: 0,
    income: 10000000,
    result: 9930000,
  })
  expect(periodReport([refund])).toMatchObject({ expenses: -30000, income: 0, result: 30000 })
  expect(creditStatus(fixture(), card)).toEqual({ available: card.limit, debt: 0 })
  expect(creditStatus({ ...fixture(), operations: [purchase] }, { ...card, limit: 100 })).toEqual({ available: 0, debt: 100000 })
})

it('compares both transfer endpoints and distinguishes names and types', () => {
  expect(sameMovement(transfer, { ...transfer, name: 'Другой банк' })).toBe(true)
  expect(sameMovement(transfer, { ...transfer, account: 'b', to: 'a' })).toBe(false)
  expect(sameMovement(transfer, { ...transfer, to: 'c' })).toBe(false)
  expect(sameMovement(transfer, { ...purchase, type: 'income' })).toBe(false)
  expect(sameMovement(purchase, { ...purchase, name: 'Кино' })).toBe(false)
})
