import type { Operation } from './index'

export function spent(o: Operation) {
  return o.type === 'expense' ? o.amount : o.type === 'refund' ? -o.amount : 0
}

export function periodReport(rows: Operation[]) {
  let income = 0
  let gross = 0
  let refunds = 0
  let compensations = 0

  for (const row of rows) {
    if (row.type === 'income')
      income += row.amount
    else if (row.type === 'expense')
      gross += row.amount
    else if (row.compensation)
      compensations += row.amount
    else if (row.type === 'refund')
      refunds += row.amount
  }

  const expenses = gross - refunds - compensations

  return {
    income,
    gross,
    refunds,
    compensations,
    expenses,
    result: income - expenses,
  }
}
