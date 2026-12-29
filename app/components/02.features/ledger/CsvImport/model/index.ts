import { useEditor } from '~/components/00.shared/composables'
import { active, book, describe } from '~/components/00.shared/stores'
import { fields, prepare } from './parser'

export function useCsv() {
  const {
    open,
    start,
    submit,
    error,
    dirty,
  } = useEditor()
  const hasFile = ref(false)
  const lines = shallowRef<string[]>([])
  const hash = ref('')
  const preview = ref<ReturnType<typeof prepare>>()
  const map = ref({
    account: '',
    separator: ';',
    date: '0',
    name: '1',
    amount: '2',
    format: 'ru',
    sign: 'normal',
  })
  const columns = computed(() => {
    try {
      return fields(lines.value[0] ?? '', map.value.separator).map((label, i) => ({ label: `${i + 1} · ${label}`, value: String(i) }))
    }
    catch {
      return []
    }
  })
  let sequence = 0
  function begin(account = '') {
    sequence++
    preview.value = undefined
    lines.value = []
    hasFile.value = false
    map.value.account = account || active.value[0]?.id || ''
    start(() => [map.value, hasFile.value])
  }
  async function read(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    if (!file)
      return

    const token = ++sequence
    hasFile.value = true
    lines.value = []
    error.value = ''

    try {
      const data = await file.arrayBuffer()
      const digest = await crypto.subtle.digest('SHA-256', data)

      if (token !== sequence)
        return

      hash.value = Array.from(new Uint8Array(digest), b =>
        b.toString(16).padStart(2, '0')).join('')
      lines.value = new TextDecoder('utf-8', { fatal: true })
        .decode(data)
        .split(/\r?\n/)

      if (lines.value.length < 2)
        error.value = 'Нет строк после заголовка'
    }
    catch {
      if (token === sequence)
        error.value = 'Не удалось прочитать CSV в UTF-8'
    }
  }
  function inspect() {
    error.value = ''

    try {
      preview.value = prepare(
        lines.value,
        hash.value,
        map.value,
        book.value,
      )
    }
    catch (e) {
      error.value = describe(e)
    }
  }
  const selected = computed(() =>
    preview.value?.rows
      .filter(row => row.selected)
      .map(row => row.operation) ?? [])
  async function commit() {
    await submit((s) => {
      s.operations = [...selected.value, ...s.operations]
    })

    return !open.value
  }

  return {
    map,
    open,
    begin,
    read,
    inspect,
    preview,
    columns,
    selected,
    commit,
    error,
    dirty,
  }
}
