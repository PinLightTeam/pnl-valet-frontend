import type { Operation } from './index'

export function claims(o: Operation) {
  return o.refund ? [{ source: o.refund, amount: o.amount }] : o.allocations ?? []
}

export function availableExpenses(rows: Operation[], editing: string) {
  const used = new Map<string, number>()

  for (const row of rows) {
    if (row.id === editing)
      continue

    for (const { source, amount } of claims(row))
      used.set(source, (used.get(source) ?? 0) + amount)
  }

  return rows.filter(o => o.type === 'expense' && o.id !== editing)
    .map(o => ({ ...o, remaining: o.amount - (used.get(o.id) ?? 0) }))
    .filter(o => o.remaining > 0)
}

type Expense = ReturnType<typeof availableExpenses>[number]

export function distribute(
  expenses: Expense[],
  ids: string[],
  date: string,
  amount: number,
  previous?: Operation['allocations'],
) {
  const selected = selectExpenses(
    expenses,
    ids,
    date,
  )
  const category = selected[0]!.category

  if (amount < ids.length)
    throw new Error('На каждый расход нужна хотя бы одна копейка')

  if (previous?.length === ids.length && previous.every((a, i) => a.source === ids[i] && a.amount <= selected[i]!.remaining)
    && previous.reduce((sum, a) => sum + a.amount, 0) === amount) {
    return { category, allocations: previous }
  }

  let left = amount
  const allocations = ids.map((source, i) => {
    // Reserve at least one kopeck for each subsequent selection.
    const part = Math.min(selected[i]!.remaining, left - (ids.length - i - 1))
    left -= part

    return { source, amount: part }
  })

  if (left)
    throw new Error('Сумма превышает доступный остаток выбранных расходов')

  return { category, allocations }
}

function selectExpenses(
  expenses: Expense[],
  ids: string[],
  date: string,
) {
  if (!ids.length)
    throw new Error('Выберите хотя бы один исходный расход')

  if (new Set(ids).size !== ids.length)
    throw new Error('Исходные расходы не должны повторяться')

  const byId = new Map(expenses.map(o => [o.id, o]))
  const selected = ids.map(id => byId.get(id))
  const category = selected[0]?.category

  if (category === undefined || selected.some(o => !o || o.date > date))
    throw new Error('Проверьте дату и доступный остаток исходных расходов')

  if (selected.some(o => o?.category !== category))
    throw new Error('Разные категории или подкатегории. Разделите компенсацию на несколько поступлений.')

  return selected
}
