import type { Category, Operation } from '~/components/00.shared/lib'
import { categoryIcons } from '~/components/00.shared/lib/catalog'
import { book } from '~/components/00.shared/stores'

export interface PickerProps {
  label: string
  type?: Operation['type']
  allowEmpty?: boolean
  includeUncategorized?: boolean
}
export const uncategorizedFilter = '__uncategorized__'
const normalize = (s: string) => s.toLowerCase().replaceAll('ё', 'е').trim()

const byId = computed(() => new Map(book.value.categories.map(c => [c.id, c])))
export function usePicker(props: PickerProps) {
  const group = ref('')
  const query = ref('')
  const parent = computed(() => byId.value.get(group.value))
  function icon(c: Category) {
    return categoryIcons.get(c.parent || c.id) ?? 'folder'
  }
  function archived(c: Category) {
    return c.archived || byId.value.get(c.parent)?.archived
  }
  function path(c: Category) {
    const root = byId.value.get(c.parent)

    return (root ? `${root.name} / ` : '') + c.name
  }
  const available = computed(() => book.value.categories.filter(c =>
    !props.type || (c.type === props.type && !archived(c))))
  const branches = computed(() => new Set(available.value.map(c => c.parent)))
  const rows = computed(() => {
    const search = normalize(query.value)

    return available.value.filter((c) => {
      if (group.value && c.parent !== group.value)
        return false

      return search ? normalize(group.value ? c.name : path(c)).includes(search) : c.parent === group.value
    }).map(c => ({
      c,
      label: search && !group.value ? path(c) : c.name,
      drill: !search && !group.value && branches.value.has(c.id),
    }))
  })

  return {
    group,
    query,
    parent,
    rows,
    archived,
    icon,
    path,
    byId,
  }
}
