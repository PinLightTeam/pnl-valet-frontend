import type { Ledger } from '~/components/00.shared/lib'
import { today, validate } from '~/components/00.shared/lib'
import { book, busy, error, save } from '~/components/00.shared/stores'

export function useBackup() {
  const copy = shallowRef<Ledger>()
  const open = ref(false)
  const fileName = ref('')
  const previewError = ref('')
  let revision = 0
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

    input.value = ''
    fileName.value = file.name
    previewError.value = ''
    error.value = ''
    revision = book.value.revision

    try {
      copy.value = validate(JSON.parse(await file.text()))
      open.value = true
    }
    catch {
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
    )) {
      open.value = false
    }
  }

  return {
    fileName,
    previewError,
    copy,
    open,
    download,
    preview,
    restore,
    busy,
    error,
  }
}
