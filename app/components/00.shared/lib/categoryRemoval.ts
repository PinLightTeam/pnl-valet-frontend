import type { Ledger } from './index'
import { check } from './index'

export function removalPlan(s: Ledger, id: string) {
  const source = s.categories.find(c => c.id === id)
  check(source, 'Категория не найдена')
  const children = s.categories.filter(c => c.parent === id)
  const ids = new Set([id, ...children.map(c => c.id)])
  const operations = s.operations.filter(o => ids.has(o.category))
  const roots = new Set(s.categories.filter(c => !c.parent && !c.archived).map(c => c.id))
  const destinations = s.categories.filter(c =>
    c.type === source.type && !ids.has(c.id) && !c.archived && (!c.parent || roots.has(c.parent)))

  return {
    source,
    children,
    ids,
    operations,
    destinations,
  }
}

export function removeCategory(
  s: Ledger,
  id: string,
  destination = '',
) {
  const { ids, operations, destinations } = removalPlan(s, id)

  if (operations.length || destination)
    check(destinations.some(c => c.id === destination), 'Выберите активную категорию того же типа вне удаляемой группы')

  for (const operation of operations)
    operation.category = destination

  s.categories = s.categories.filter(c => !ids.has(c.id))
  s.categoryTombstones = {
    version: 1,
    ids: [...(s.categoryTombstones?.ids ?? []), ...ids],
  }
}
