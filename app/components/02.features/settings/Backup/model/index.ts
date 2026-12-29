import type { Ledger } from '~/components/00.shared/lib'
import { today, validate } from '~/components/00.shared/lib'
import { book, busy, save } from '~/components/00.shared/stores'

export function useBackup() {
  const copy = shallowRef<Ledger>()
  const open = ref(false)
  const dirty = computed(() => open.value && !!copy.value)
  const fileName = ref('')
  const previewError = ref('')
  const error = ref('')
  let revision = 0
  let sequence = 0
  function download() {
    const a = document.createElement('a')
    a.download = `valet-${today()}.json`
    a.href = URL.createObjectURL(new Blob([JSON.stringify(book.value)], { type: 'application/json' }))
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  }
  async function preview(event: Event) {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]

    if (!file)
      return

    const token = ++sequence
    input.value = ''
    fileName.value = file.name
    previewError.value = ''
    error.value = ''
    revision = book.value.revision

    try {
      const data = await file.text()

      if (token !== sequence)
        return false

      copy.value = validate(JSON.parse(data))
      open.value = true

      return true
    }
    catch {
      if (token === sequence)
        previewError.value = 'Копия повреждена или несовместима. Данные не изменены.'
    }
  }
  async function restore() {
    download()

    if (await save(
      s => Object.assign(
        s,
        { categoryTombstones: undefined },
        copy.value,
      ),
      revision,
      true,
      error,
    )) {
      open.value = false
    }
  }

  return {
    fileName,
    previewError,
    copy,
    open,
    dirty,
    download,
    preview,
    restore,
    busy,
    error,
  }
}
