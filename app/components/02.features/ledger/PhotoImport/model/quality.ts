import type { PhotoDraft } from './types'
import { today } from '../../../../00.shared/lib'
import { parsePhotoText } from './parser'
import { visualKey } from './suggestions'

interface Reading {
  text: string
  confidence: number
}

function assess(data: Reading) {
  const rows = parsePhotoText(
    data.text,
    'check',
    today(),
  )
  const complete = rows.filter(row => row.date && row.type).length

  return { ...data, rows, complete }
}

function preservesRow(row: PhotoDraft, other: PhotoDraft) {
  const fields = ['date', 'type', 'accountHint', 'toHint', 'categoryHint'] as const

  return visualKey(row.name) === visualKey(other.name)
    && row.amount === other.amount && row.incomingTransfer === other.incomingTransfer
    && fields.every(key => !row[key] || row[key] === other[key])
}

function improves(first: ReturnType<typeof assess>, next: ReturnType<typeof assess>) {
  if (next.text === first.text || !next.rows.length || next.confidence < first.confidence)
    return false

  // Never splice passes. Preserve the order and multiplicity of already parsed amounts.
  let cursor = 0

  for (const row of first.rows) {
    while (cursor < next.rows.length && !preservesRow(row, next.rows[cursor]!))
      cursor++

    if (cursor === next.rows.length)
      return false

    cursor++
  }

  return next.complete > first.complete || next.confidence >= first.confidence + 5
}

export async function bestReading(data: Reading, retry: () => Promise<Reading>) {
  const first = assess(data)
  const uncertain = !first.rows.length || first.confidence < 80
  const original = { text: data.text, uncertain }

  if (!uncertain && (first.complete || first.confidence >= 90))
    return original

  try {
    const next = assess(await retry())

    if (improves(first, next))
      return { text: next.text, uncertain: true, recovered: true }
  }
  catch {
    // Optional enhancement must not prevent reviewing the original result.
  }

  return original
}
