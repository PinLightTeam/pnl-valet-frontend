import { useCsv } from '../../CsvImport/model'
import { usePhotoImport } from '../../PhotoImport/model'
import { useOperationEditor } from './index'

export type AddMethod = 'choose' | 'manual' | 'file' | 'photo' | 'pdf'

const titles = {
  choose: 'Добавить операцию',
  manual: 'Новая операция',
  file: 'Импорт из файла',
  pdf: 'Импорт PDF',
  photo: 'Импорт по фото',
}

export function useAddOperation(account: string, onSaved: () => void) {
  const open = ref(true)
  const method = ref<AddMethod>('choose')
  const title = computed(() => titles[method.value])

  function saved() {
    open.value = false
    onSaved()
  }

  const manual = useOperationEditor(saved)
  const csv = useCsv()
  const photo = usePhotoImport()

  const pdf = usePhotoImport(true)
  const dirty = computed(() => manual.dirty.value || csv.dirty.value || photo.dirty.value || pdf.dirty.value)
  const width = computed(() => (method.value === 'photo' && photo.sources.value.length && !photo.recognizing.value) || (method.value === 'pdf' && pdf.totals.value) ? '1100px' : '440px')

  function choose(value: AddMethod) {
    photo.stop()
    pdf.stop()

    if (value === 'pdf' && !pdf.open.value)
      pdf.begin(account)

    manual.error.value = ''
    csv.error.value = ''
    photo.error.value = ''

    if (value === 'manual' && !manual.open.value)
      manual.edit(undefined, account)

    if (value === 'file' && !csv.open.value)
      csv.begin(account)

    if (value === 'photo' && !photo.open.value)
      photo.begin(account)

    method.value = value
  }

  return {
    open,
    method,
    title,
    width,
    dirty,
    manual,
    csv,
    photo,
    pdf,
    choose,
    saved,
  }
}
