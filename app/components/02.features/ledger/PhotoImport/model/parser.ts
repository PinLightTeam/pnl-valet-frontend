import type { PhotoDraft, PhotoOperationType } from './types'
import { cents, decimal } from '../../../../00.shared/lib'
import { bankChrome, bankMetadata, ownTransfer } from './bank'
import { dateHeader } from './date'

const normalize = (line: string) => line.replaceAll(/[−–\u2014]/g, '-').replaceAll(/-{2,}/g, '-').replaceAll(/\s+/g, ' ').trim()
const currency = /(?:₽|руб(?:\.|лей|ля)?|[рp]\.?|rub)\s*$/i
const trailingAmount = /[+-]?\s*(?:\d{1,3}(?: \d{3})+|\d+)(?:[.,]\d{1,2})?$/
const summary = /^(?:траты|расходы|доходы|баланс|остаток|доступно|всего (?:расходов|доходов)|общий баланс|лимит|итого (?:расходов|доходов))(?:$|[ :])/i
const ignored = /^(?:история (?:операций|платежей)|операции|расходы|доходы|\d{1,2}:\d{2}|покупка)$/i

function readAmount(line: string) {
  const hasCurrency = currency.test(line)
  const clean = line.replace(currency, '').trim()
  const match = trailingAmount.exec(clean)

  if (!match || (!hasCurrency && !/^[+-]/.test(match[0].trim())))
    return

  try {
    const raw = match[0].trim()
    const amount = Math.abs(cents(raw.replace(/^\+/, '')))

    if (!amount || amount > 99_999_999_999)
      return

    const type: PhotoOperationType = raw.startsWith('+') ? 'income' : raw.startsWith('-') ? 'expense' : ''

    return {
      amount: decimal(amount),
      type,
      name: clean.slice(0, match.index).trim().replace(/[:|·]+$/, '').trim(),
    }
  }
  catch {
    return undefined
  }
}

function makeRow(
  id: string,
  date: string,
  amount: string,
  name: string,
  type: PhotoOperationType,
): PhotoDraft {
  const transfer = ownTransfer.test(name)
  const ambiguous = /перевод|возврат/i.test(name)

  return {
    id,
    date,
    name: name.slice(0, 120),
    amount,
    type: transfer ? 'transfer' : ambiguous ? '' : type,
    category: '',
    categoryHint: '',
    account: '',
    accountHint: '',
    incomingTransfer: transfer && type === 'income',
    to: '',
    toHint: '',
    selected: Boolean(date && name && type && !ambiguous && !transfer),
    allowDuplicate: false,
  }
}

function operationName(value: string) {
  const name = value.replace(/^[^\p{L}\p{N}]+/u, '').replace(/\s+-+$/, '').trim()

  return ownTransfer.exec(name)?.[0] ?? name
}

interface ParseState {
  rows: PhotoDraft[]
  date: string
  previous: string
  acceptMetadata: boolean
}

function addRow(
  state: ParseState,
  id: string,
  value: NonNullable<ReturnType<typeof readAmount>>,
) {
  const name = operationName(value.name || state.previous)

  if (name && /\p{L}/u.test(name) && !/\d\s*(?:₽|руб|[рp](?:[.\s]|$)|rub)/i.test(name)) {
    state.rows.push(makeRow(
      id,
      state.date,
      value.amount,
      name,
      value.type,
    ))
  }

  state.previous = ''
}

function headerDate(
  line: string,
  reference: string,
  value: ReturnType<typeof readAmount>,
) {
  return dateHeader(line, reference) ?? (value?.name ? dateHeader(value.name, reference) : undefined)
}

function tryMetadata(
  state: ParseState,
  line: string,
  value: ReturnType<typeof readAmount>,
) {
  const last = state.rows.at(-1)

  return !value && state.acceptMetadata && !!last && bankMetadata(last, line)
}

function parseLine(
  state: ParseState,
  line: string,
  id: string,
  reference: string,
) {
  const value = readAmount(line)
  const header = headerDate(
    line,
    reference,
    value,
  )

  if (header !== undefined) {
    state.date = header
    state.previous = ''
    state.acceptMetadata = false

    return
  }

  if (summary.test(line) || bankChrome.test(line)) {
    state.previous = ''
    state.acceptMetadata = false

    return
  }

  if (tryMetadata(
    state,
    line,
    value,
  )) {
    state.previous = ''

    return
  }

  if (value) {
    const count = state.rows.length
    addRow(
      state,
      id,
      value,
    )
    state.acceptMetadata = state.rows.length > count
  }
  else if (!ignored.test(line)) {
    state.previous = /^\D+/.test(line) ? line : ''
    state.acceptMetadata = false
  }
}

export function parsePhotoText(
  text: string,
  hash: string,
  reference: string,
): PhotoDraft[] {
  const state: ParseState = { rows: [], date: '', previous: '', acceptMetadata: false }

  for (const [index, original] of text.split(/\r?\n/).entries()) {
    const line = normalize(original)

    if (line) {
      parseLine(
        state,
        line,
        `photo-${hash}-${index}`,
        reference,
      )
    }
  }

  return state.rows
}
