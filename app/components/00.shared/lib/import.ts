import type { Ledger, Operation } from './index'
import { check, postings, validate } from './index'

export function hasCounterpart(
  rows: Operation[],
  transfer: Operation,
  statement: string,
) {
  const other = postings(transfer).find(p => p.account !== statement)

  return !!other && rows.some(o => o.id !== transfer.id && o.date === transfer.date && o.amount === transfer.amount
    && postings(o).some(p => p.account === other.account && p.amount === other.amount))
}

type Match = Pick<Operation, 'date' | 'amount' | 'type' | 'account' | 'to' | 'name'>

function normalized(value: string) {
  return value.trim().toLowerCase().replaceAll('ё', 'е').replaceAll(/\s+/g, ' ')
}

export function sameMovement(a: Match, b: Match) {
  // A bank credit can be classified differently during a second import.
  const sameType = a.type === b.type || (['income', 'refund'].includes(a.type) && ['income', 'refund'].includes(b.type))

  return a.date === b.date && a.amount === b.amount && sameType
    && a.account === b.account && a.to === b.to
    && (a.type === 'transfer' || normalized(a.name) === normalized(b.name))
}

export function prepareImport(ledger: Ledger, additions: Operation[]) {
  const accounts = ledger.accounts.map(item => ({ ...item }))

  for (const operation of additions) {
    for (const posting of postings(operation)) {
      const index = ledger.accounts.findIndex(item => item.id === posting.account)
      const original = ledger.accounts[index]
      check(original && !original.archived, 'Выберите действующий счёт')

      // Always compare against the original boundary, even with unsorted rows.
      if (operation.date >= original.date)
        continue

      const next = accounts[index]!

      if (operation.date < next.date)
        next.date = operation.date

      if (next.opening !== null)
        next.opening -= posting.amount
    }
  }

  const changes = accounts.flatMap((after, index) => {
    const before = ledger.accounts[index]!
    check(after.kind !== 'credit' || (after.opening ?? 0) <= 0, `${after.name}: расчётный начальный остаток кредитки положительный. Проверьте историю или снимите выбор строк.`)

    return before.date === after.date ? [] : [{ before, after }]
  })
  const next = validate({ ...ledger, accounts, operations: [...additions, ...ledger.operations] })

  return { changes, next }
}
