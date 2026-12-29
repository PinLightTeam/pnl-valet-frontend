import type { Category } from '~/components/00.shared/lib'
import { choices, useEditor } from '~/components/00.shared/composables'
import { options, put } from '~/components/00.shared/lib'
import { categoryIcons } from '~/components/00.shared/lib/catalog'
import { removalPlan, removeCategory } from '~/components/00.shared/lib/categoryRemoval'
import { book } from '~/components/00.shared/stores'

const normalize = (name: string) => name.trim().toLowerCase().replaceAll('ё', 'е')

export function useCategories() {
  const {
    start,
    open,
    submit,
    error,
    dirty,
  } = useEditor()
  const draft = ref<Category>()
  const editing = ref(false)
  const type = ref<Category['type']>('expense')
  const query = ref('')
  const search = computed(() => normalize(query.value))
  const selected = ref('')
  const inside = ref(false)
  const groups = computed(() => {
    const children = new Map<string, Category[]>()

    for (const c of book.value.categories) {
      if (!c.parent)
        continue

      if (!children.has(c.parent))
        children.set(c.parent, [])

      children.get(c.parent)!.push(c)
    }

    return book.value.categories.filter(c => !c.parent).map((root) => {
      const items = children.get(root.id) ?? []
      const matches = search.value ? items.filter(c => normalize(c.name).includes(search.value)) : []

      return { root, items, matches, icon: categoryIcons.get(root.id) ?? 'folder' }
    }).filter(({ root, matches }) => search.value
      ? normalize(root.name).includes(search.value) || matches.length
      : root.type === type.value)
  })
  const current = computed(() => groups.value.find(g => g.root.id === selected.value) ?? groups.value[0])

  const visibleChildren = computed(() => {
    if (!current.value)
      return []

    const { items, matches } = current.value
    const first = new Set(matches)

    return matches.length ? [...matches, ...items.filter(c => !first.has(c))] : items
  })

  function select(root: Category) {
    selected.value = root.id
    inside.value = true
  }

  const destination = ref('')
  const removal = shallowRef<ReturnType<typeof removalPlan>>()
  let snapshot = book.value
  function confirmRemoval() {
    error.value = ''
    destination.value = ''
    removal.value = removalPlan(snapshot, draft.value!.id)
  }

  async function remove(destination: string) {
    const { source } = removal.value!
    await submit(s => removeCategory(
      s,
      source.id,
      destination,
    ))

    if (!open.value && !source.parent)
      inside.value = false
  }

  function edit(c?: Category, parent?: Category) {
    snapshot = book.value
    removal.value = undefined
    destination.value = ''
    editing.value = !!c
    draft.value = c
      ? { ...c }
      : {
          id: crypto.randomUUID(),
          type: parent?.type ?? type.value,
          name: '',
          parent: parent?.id ?? '',
          archived: false,
        }
    start(() => [draft.value, destination.value])
  }

  async function save(toggleArchive = false) {
    const c = { ...draft.value! }

    if (toggleArchive)
      c.archived = !c.archived

    await submit(s => put(s.categories, c))

    if (open.value)
      return

    type.value = c.type
    selected.value = c.parent || c.id

    if (!groups.value.some(g => g.root.id === selected.value))
      query.value = ''

    inside.value = true
  }

  return {
    removal,
    destination,
    confirmRemoval,
    remove,
    draft,
    editing,
    edit,
    open,
    save,
    options,
    error,
    dirty,
    book,
    choices,
    type,
    query,
    search,
    groups,
    current,
    visibleChildren,
    select,
    inside,
  }
}
