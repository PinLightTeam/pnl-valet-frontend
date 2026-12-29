/// <reference types="vite/client" />
import type { PhotoDraft } from './types'
import { cents, decimal } from '../../../../00.shared/lib'
import { describePurpose } from './purpose'

interface Item { str: string, transform: number[], width: number }
interface Word { x: number, y: number, text: string }

const date = /^\d{2}\.\d{2}\.\d{4}$/

function lines(items: Item[]) {
  const words = items.flatMap(({ str, transform, width }) => Array.from(str.matchAll(/\S+/g), match => ({
    x: transform[4]! + width * match.index / str.length,
    y: transform[5]!,
    text: match[0],
  }))).sort((a, b) => b.y - a.y)
  const result: Word[][] = []

  for (const word of words) {
    const last = result.at(-1)

    if (last && last[0]!.y - word.y <= 2)
      last.push(word)
    else
      result.push([word])
  }

  return result.map(line => line.sort((a, b) => a.x - b.x))
}

function heading(line: Word[], following: Word[][]) {
  const anchors = line.filter(word => /^(?:Дата|Сумма|Описание|Номер)$/i.test(word.text))

  if (anchors.map(word => word.text.toLowerCase()).join(' ') !== 'дата дата сумма сумма описание номер')
    return

  const columns = anchors.map(word => word.x - 3)
  const labels = cells(line, columns)

  for (const next of following) {
    const parts = cells(next, columns)

    if (date.test(parts[0]!))
      break

    for (const [index, part] of parts.entries())
      labels[index] += ` ${part}`
  }

  const expected = ['дата и время операции', 'дата списания', 'сумма в валюте операции', 'сумма операции в валюте карты', 'описание операции', 'номер карты']

  if (expected.every((label, index) => labels[index]!.toLowerCase().replaceAll(/\s+/g, ' ').startsWith(label)))
    return columns
}

function cells(line: Word[], columns: number[]) {
  const result = ['', '', '', '', '', '']

  for (const word of line) {
    const index = columns.findLastIndex(x => word.x >= x)

    if (index >= 0)
      result[index] = [result[index], word.text].filter(Boolean).join(' ')
  }

  return result
}

const amount = /^([+−-]?)\s*(\d+(?:\s+\d{3})*(?:[.,]\d{1,2})?)\s*([A-Z]{3}|[₽€$£¥])$/i

function draft(parts: string[], page: number): PhotoDraft | undefined {
  const match = amount.exec(parts[3]!)

  if (!date.test(parts[1]!) || !amount.test(parts[2]!) || !match?.[1] || !parts[4]?.trim())
    return

  const incoming = !['-', '−'].includes(match[1]!)
  const currency = match[3]!.toUpperCase()

  return {
    id: '',
    date: parts[0]!.split('.').reverse().join('-'),
    name: '',
    amount: decimal(cents(match[2]!)),
    type: '',
    account: '',
    accountHint: '',
    to: '',
    toHint: '',
    category: '',
    categoryHint: '',
    incomingTransfer: incoming,
    selected: false,
    allowDuplicate: false,
    pdf: {
      page,
      currency,
      time: '',
      card: parts[5]!.match(/\d{4}$/)?.[0] ?? '',
      blocked: !['RUB', '₽'].includes(currency),
    },
  }
}

export function statement() {
  const purposes = new Map<PhotoDraft, string>()
  async function keys() {
    const cache = new Map<string, Promise<string>>()

    for (const [row, purpose] of purposes) {
      const input = JSON.stringify([row.type, row.incomingTransfer, purpose])

      if (!cache.has(input))
        cache.set(input, fingerprint(new TextEncoder().encode(input).buffer))

      row.pdf!.key = await cache.get(input)!

      if (row.pdf!.internal !== undefined)
        row.name += ` · ${row.pdf!.key.slice(0, 6)}`
    }

    purposes.clear()
  }
  const rows: PhotoDraft[] = []
  const totals = {
    plus: 0,
    minus: 0,
    credits: undefined as number | undefined,
    debits: undefined as number | undefined,
    skipped: 0,
    foreign: 0,
  }

  function page(items: Item[], number: number) {
    let columns: number[] | undefined
    let current: PhotoDraft | undefined

    let raw = ''
    function continuation(
      parts: string[],
      text: string,
      row: PhotoDraft,
    ) {
      const time = /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(parts[0]!)

      if (time)
        row.pdf!.time ||= parts[0]!

      if (/^(?:итого|подпись|страница|стр\.|ао |т-банк|\d+ из \d+|пополнения:|расходы:)/iu.test(text))
        finish()
      else if ((time || !parts.slice(0, 4).some(Boolean)) && parts[4])
        raw += ` ${parts[4]}`
    }
    function finish() {
      if (current) {
        const key = describePurpose(current, raw)

        if (key)
          purposes.set(current, key)
      }

      current = undefined
      raw = ''
    }
    const layout = lines(items)

    for (const [index, line] of layout.entries()) {
      const text = line.map(word => word.text).join(' ')
      const total = /^(?:Пополнения|Расходы):([\d\s.,]+)(?:₽|RUB)$/i.exec(text)

      if (total) {
        totals[/^П/i.test(text) ? 'credits' : 'debits'] = cents(total[1]!)
        columns = undefined
      }

      const header = heading(line, layout.slice(index + 1, index + 5))

      if (header) {
        columns = header
        finish()
        continue
      }

      if (!columns)
        continue

      const parts = cells(line, columns)

      if (date.test(parts[0]!)) {
        finish()
        current = append(parts, number)
        raw = parts[4]!
      }
      else if (current) {
        continuation(
          parts,
          text,
          current,
        )
      }
    }

    finish()
  }

  function append(parts: string[], number: number) {
    const current = draft(parts, number)

    if (!current) {
      totals.skipped++

      return
    }

    rows.push(current)

    if (current.pdf!.blocked)
      totals.foreign++
    else
      totals[current.incomingTransfer ? 'plus' : 'minus'] += cents(current.amount)

    return current
  }

  return { page, rows, totals, keys }
}

async function fingerprint(data: ArrayBuffer) {
  const digest = await crypto.subtle.digest('SHA-256', data)

  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function identify(rows: PhotoDraft[], hash: string) {
  const cards = new Map<string, string>()

  for (const [index, row] of rows.entries()) {
    const { card, time } = row.pdf!

    if (card && !cards.has(card))
      cards.set(card, (await fingerprint(new TextEncoder().encode(card).buffer)).slice(0, 16))

    row.id = `pdf-${hash}-${index}-${time}-${cards.get(card) ?? ''}`
  }
}

export async function readPdf(
  file: File,
  signal: AbortSignal,
  progress: (page: number, count: number) => void,
) {
  const [pdf, worker, data] = await Promise.all([
    import('pdfjs-dist'),
    import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
    file.arrayBuffer(),
  ])
  signal.throwIfAborted()
  pdf.GlobalWorkerOptions.workerSrc = worker.default
  const hash = await fingerprint(data)
  signal.throwIfAborted()
  const task = pdf.getDocument({ data, verbosity: 0, useWorkerFetch: false, useWasm: false })
  const result = statement()
  const cancel = () => {
    void task.destroy().catch(() => {})
  }
  task.onPassword = cancel
  signal.addEventListener('abort', cancel)

  try {
    const doc = await task.promise

    for (let index = 1; index <= doc.numPages; index++) {
      signal.throwIfAborted()
      const page = await doc.getPage(index)
      const content = await page.getTextContent()
      result.page(content.items.filter(item => 'str' in item), index)
      page.cleanup()
      progress(index, doc.numPages)

      if (index % 5 === 0)
        await new Promise(resolve => setTimeout(resolve, 0))
    }

    signal.throwIfAborted()

    await result.keys()
    await identify(result.rows, hash)
    signal.throwIfAborted()

    return result
  }
  finally {
    signal.removeEventListener('abort', cancel)

    if (!task.destroyed)
      await task.destroy()
  }
}
