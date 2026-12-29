import type { Ledger } from '~/components/00.shared/lib'

export function quickExpenses({ categories, operations }: Ledger) {
  const available = categories.filter(c => !c.archived && c.type === 'expense')
  const parents = new Set(available.map(c => c.parent))
  const groups = available.filter(c => !c.parent && parents.has(c.id))
  const roots = new Set(groups.map(c => c.id))
  const valid = new Map(available.filter(c => roots.has(c.parent || c.id)).map(c => [c.id, c]))
  const counts = new Map<string, number>()

  // New operations are prepended. Stable sorting keeps recent ties first.
  for (const o of operations) {
    if (o.type === 'expense' && valid.has(o.category))
      counts.set(o.category, (counts.get(o.category) ?? 0) + 1)
  }

  const popular = [...counts.keys()].sort((a, b) => counts.get(b)! - counts.get(a)!)
  const ids = new Set([...popular.slice(0, 2), ...counts.keys(), ...groups.map(c => c.id)])

  return [...ids].slice(0, 3).map(id => valid.get(id)!)
}
