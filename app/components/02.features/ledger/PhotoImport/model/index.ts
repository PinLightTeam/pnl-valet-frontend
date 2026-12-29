import type { PhotoDraft, PhotoSource } from './types'
import { computed, ref, shallowRef } from 'vue'
import { useEditor } from '../../../../00.shared/composables'
import { today } from '../../../../00.shared/lib'
import { active, book, describe } from '../../../../00.shared/stores'
import { useMapping } from './mapping'
import { possibleBatchDuplicate, possibleDuplicate } from './operations'
import { parsePhotoText } from './parser'
import { readPdf } from './pdf'
import { createRecognizer, imageHash, recognizeFile } from './recognition'
import { useReview } from './review'
import { suggestDetails } from './suggestions'

const MAX_FILES = 5
const MAX_FILE_SIZE = 15 * 1024 * 1024

export function usePhotoImport(pdf = false) {
  const totals = shallowRef<Awaited<ReturnType<typeof readPdf>>['totals']>()
  let controller: AbortController | undefined
  const editor = useEditor()
  const {
    open,
    start,
    error,
    dirty,
  } = editor
  const account = ref('')
  const missingDate = ref('')
  const files = shallowRef<File[]>([])
  const sources = ref<PhotoSource[]>([])
  const rows = ref<PhotoDraft[]>([])
  const issues = ref<string[]>([])
  const duplicates = ref(0)
  const recognizing = ref(false)
  const progress = ref(0)
  const status = ref('')
  let sequence = 0
  let worker: Awaited<ReturnType<typeof createRecognizer>> | undefined

  const review = useReview({
    pdf,
    account,
    rows,
    recognizing,
    editor,
  })
  function stop() {
    controller?.abort()
    sequence++
    recognizing.value = false
    const current = worker
    worker = undefined

    if (current)
      void current.terminate().catch(() => {})
  }

  function reset() {
    totals.value = undefined
    sources.value = []
    rows.value = []
    issues.value = []
    duplicates.value = 0
    progress.value = 0
    status.value = ''
    missingDate.value = ''
  }

  function begin(selectedAccount = '') {
    stop()
    reset()
    files.value = []
    account.value = selectedAccount || active.value[0]?.id || ''
    start(() => [account.value, files.value.length])
  }

  function read(event: Event) {
    const input = event.target as HTMLInputElement
    const selected = Array.from(input.files ?? [])
    input.value = ''

    if (!selected.length)
      return

    stop()
    reset()

    if (pdf) {
      files.value = selected.slice(0, 1)

      return
    }

    files.value = selected
      .filter(file => file.size <= MAX_FILE_SIZE && (file.type.startsWith('image/') || /\.(?:png|jpe?g|webp|heic|heif|bmp|gif)$/i.test(file.name)))
      .slice(0, MAX_FILES)

    if (files.value.length !== selected.length)
      issues.value.push('Можно выбрать до 5 изображений, каждое не больше 15 МБ.')
  }

  function suggestDate(parsed: PhotoDraft[]) {
    // Suggest the prior visible date for a continuation screenshot, but require confirmation.
    if (parsed.some(row => !row.date)) {
      const previousDate = rows.value.findLast(row => row.date)?.date

      if (previousDate && (!missingDate.value || missingDate.value === previousDate))
        missingDate.value = previousDate
    }
  }

  function append(source: PhotoSource) {
    const existing = new Set(book.value.operations.map(operation => operation.id))
    const parsed = parsePhotoText(
      source.text,
      source.hash,
      today(),
    )

    suggestDate(parsed)

    for (const row of parsed) {
      if (existing.has(row.id)) {
        duplicates.value++

        continue
      }

      row.sourceIndex = source.index
      row.uncertain = source.uncertain

      row.selected = row.selected && !source.recovered

      suggestDetails(row, book.value)

      if (possibleBatchDuplicate(
        row,
        rows.value,
        account.value,
      ) || possibleDuplicate(
        row,
        account.value,
        book.value,
      )) {
        row.selected = false
      }

      rows.value.push(row)
    }
  }

  function reparse() {
    missingDate.value = ''
    rows.value = []
    duplicates.value = 0

    for (const source of sources.value)
      append(source)
  }

  async function recognizeQueue(
    current: Awaited<ReturnType<typeof createRecognizer>>,
    token: number,
    queue: File[],
  ) {
    const processed = new Set<string>()

    for (const [index, file] of queue.entries()) {
      if (token !== sequence)
        return

      status.value = `Фото ${index + 1} из ${queue.length}`
      progress.value = 0

      try {
        const hash = await imageHash(file)

        if (processed.has(hash))
          continue

        const reading = await recognizeFile(
          current,
          file,
          () => token === sequence,
          () => { status.value = `Уточняем текст · фото ${index + 1} из ${queue.length}` },
        )

        if (!reading || token !== sequence)
          return

        const source = { name: file.name, hash, index, ...reading }
        sources.value.push(source)
        processed.add(hash)
        append(source)
      }
      catch (e) {
        if (token === sequence)
          issues.value.push(`${file.name}: ${describe(e)}`)
      }
    }
  }

  async function parseStatement(token: number, file: File) {
    controller = new AbortController()
    const result = await readPdf(
      file,
      controller.signal,
      (page, count) => {
        if (token === sequence) {
          status.value = `Страница ${page} из ${count}`
          progress.value = Math.round(page * 100 / count)
        }
      },
    )

    if (token !== sequence)
      return

    if (!result.rows.length) {
      issues.value.push('Не найдена таблица операций Т-Банка. Проверьте шаблон и наличие текстового слоя.')

      return
    }

    totals.value = result.totals
    const existing = new Set(book.value.operations.map(item => item.id))
    review.initialize(result.rows.filter(row => !existing.has(row.id)))
    duplicates.value = result.rows.length - rows.value.length
  }

  async function recognize() {
    if (recognizing.value || !files.value.length)
      return

    const token = ++sequence
    const queue = [...files.value]
    reset()
    recognizing.value = true
    status.value = 'Подготовка распознавания'

    try {
      if (pdf) {
        await parseStatement(token, queue[0]!)

        return
      }

      const current = await createRecognizer((value, stage) => {
        if (token === sequence && stage === 'recognizing text')
          progress.value = Math.round(value * 100)
      })

      if (token !== sequence) {
        await current.terminate()

        return
      }

      worker = current
      await recognizeQueue(
        current,
        token,
        queue,
      )
    }
    catch {
      if (token === sequence)
        issues.value.push(pdf ? 'Не удалось прочитать PDF. Нужна целая выписка без пароля.' : 'Не удалось запустить распознавание. При первом использовании нужен интернет для загрузки локальных моделей.')
    }
    finally {
      if (token === sequence) {
        const current = worker
        worker = undefined
        recognizing.value = false
        progress.value = 100
        status.value = ''
        await current?.terminate().catch(() => {})
      }
    }
  }

  const accountHints = computed(() => [...new Set(rows.value.flatMap(row => [row.accountHint, row.toHint]).filter(Boolean))])

  const { mappedAccount, mapAccount } = useMapping(rows)

  function applyDate() {
    if (!missingDate.value)
      return

    for (const row of rows.value.filter(item => !item.date)) {
      row.date = missingDate.value
      row.selected = !row.uncertain && Boolean(row.type && row.type !== 'transfer' && row.name)
        && !possibleBatchDuplicate(
          row,
          rows.value,
          account.value,
        )
        && !possibleDuplicate(
          row,
          account.value,
          book.value,
        )
    }

    missingDate.value = ''
  }

  return {
    ...review,
    open,
    pdf,
    totals,
    account,
    files,
    sources,
    rows,
    issues,
    duplicates,
    recognizing,
    progress,
    status,
    accountHints,
    mappedAccount,
    mapAccount,
    missingDate,
    applyDate,
    begin,
    read,
    recognize,
    reparse,
    error,
    dirty,
    stop,
  }
}
