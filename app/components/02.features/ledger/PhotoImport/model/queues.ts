import type { usePhotoImport } from './index'
import type { PhotoDraft } from './types'
import { computed, ref, watch } from 'vue'

function queue(message: string, type: string) {
  if (!message)
    return 'ready'

  if (message.includes('повтор'))
    return 'duplicate'

  if (message.includes('категорию'))
    return 'category'

  if (message.includes('тип'))
    return 'type'

  return ['refund', 'compensation'].includes(type) ? 'sources' : 'other'
}

function secondaryQueue(row: PhotoDraft) {
  if (row.type === 'unresolved')
    return 'type'

  return !row.category && ['expense', 'income'].includes(row.type) ? 'category' : undefined
}

export function useQueues(model: ReturnType<typeof usePhotoImport>) {
  const {
    issue: problem,
    groups,
    rows,
    totals,
    pdf,
  } = model
  const filter = ref('all')
  const page = ref(1)
  const group = ref('')
  watch(group, () => {
    filter.value = 'all'
    page.value = 1
  })
  watch(totals, () => {
    group.value = ''
    filter.value = 'all'
    page.value = 1
  })
  const queues = computed(() => {
    const all = groups.value.find(items => items[0]?.pdf?.key === group.value)?.slice() ?? rows.value
    const buckets: Record<string, typeof all> = {
      all,
      ready: [],
      category: [],
      type: [],
      duplicate: [],
      other: [],
      sources: [],
      issues: [],
      selected: [],
    }

    for (const row of all) {
      const message = problem(row)

      if (row.selected)
        buckets.selected!.push(row)

      if (message)
        buckets.issues!.push(row)

      const status = queue(message, row.type)
      buckets[status]!.push(row)

      if (!message) {
        const extra = secondaryQueue(row)

        if (extra)
          buckets[extra]!.push(row)
      }
    }

    return buckets
  })
  const filters = computed(() => Object.entries({
    all: 'Все',
    ready: 'Готово',
    category: 'Без категории',
    type: 'Не разобрано',
    duplicate: 'Возможные дубли',
    sources: 'Возвраты и компенсации',
    other: 'Другие проблемы',
    issues: 'С проблемами',
    selected: 'Выбранные',
  }).map(([value, label]) => ({ value, label: `${label} · ${queues.value[value]!.length}` })))
  const filtered = computed(() => queues.value[filter.value]!)
  const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / 25)))
  watch(pages, (count) => {
    page.value = Math.min(count, page.value)
  })
  watch(filter, () => {
    page.value = 1
  })
  const visible = computed(() => pdf ? filtered.value.slice((page.value - 1) * 25, page.value * 25) : rows.value)

  return {
    filter,
    page,
    group,
    filters,
    filtered,
    pages,
    visible,
  }
}
