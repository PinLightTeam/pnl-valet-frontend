import type { NumericFormat } from './decimal'
import { formatDecimal, isNumericDraft, normalizeDecimal, positionForRawOffset } from './decimal'

interface Selection { start: number, end: number }
interface NumericEdit { raw: string, offset: number }

function insertedValue(
  input: HTMLInputElement,
  selection: Selection,
  event: InputEvent,
) {
  if (!event.inputType.startsWith('insert') || event.data === null)
    return undefined

  return input.value.slice(0, selection.start) + event.data + input.value.slice(selection.end)
}

function groupedDeletion(
  value: string,
  selection: Selection,
  type: string,
): NumericEdit | undefined {
  const { start, end } = selection

  if (start !== end)
    return

  const backwards = type === 'deleteContentBackward' && value[start - 1] === ' '
  const forwards = type === 'deleteContentForward' && value[start] === ' '

  if (!backwards && !forwards)
    return

  const raw = normalizeDecimal(value)
  const offset = normalizeDecimal(value.slice(0, start)).length - Number(backwards)

  return { raw: raw.slice(0, offset) + raw.slice(offset + 1), offset }
}

function readEdit(
  input: HTMLInputElement,
  format: NumericFormat,
  allowNegative: boolean,
): NumericEdit | undefined {
  let raw = normalizeDecimal(input.value)
  let offset = normalizeDecimal(input.value.slice(0, input.selectionStart ?? input.value.length)).length

  if (!isNumericDraft(
    raw,
    format,
    allowNegative,
  )) {
    return
  }

  if (raw.startsWith('.') || raw.startsWith('-.')) {
    raw = raw.replace('.', '0.')
    offset++
  }

  return { raw, offset }
}

function applyEdit(input: HTMLInputElement, edit: NumericEdit) {
  const formatted = formatDecimal(edit.raw)

  if (input.value !== formatted) {
    input.value = formatted
    const caret = positionForRawOffset(formatted, edit.offset)
    input.setSelectionRange(caret, caret)
  }
}

export function useNumericEditing() {
  let previousSelection: Selection | undefined

  function beforeInput(
    input: HTMLInputElement,
    event: InputEvent,
    format: NumericFormat,
    allowNegative: boolean,
  ) {
    const { selectionStart: start, selectionEnd: end } = input

    if (start === null || end === null)
      return

    previousSelection = { start, end }
    const candidate = insertedValue(
      input,
      previousSelection,
      event,
    )

    if (candidate !== undefined && !isNumericDraft(
      candidate,
      format,
      allowNegative,
    )) {
      event.preventDefault()

      return
    }

    const edit = groupedDeletion(
      input.value,
      previousSelection,
      event.inputType,
    )

    if (edit) {
      event.preventDefault()
      applyEdit(input, edit)

      return edit.raw
    }
  }

  function inputValue(
    input: HTMLInputElement,
    previous: string,
    format: NumericFormat,
    allowNegative: boolean,
  ) {
    const edit = readEdit(
      input,
      format,
      allowNegative,
    )

    if (edit) {
      applyEdit(input, edit)

      return edit.raw
    }

    const start = previousSelection?.start ?? previous.length
    const end = previousSelection?.end ?? start
    input.value = previous
    input.setSelectionRange(start, end)

    return undefined
  }

  return { beforeInput, inputValue }
}
