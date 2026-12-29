import { z } from 'zod'

const months = 'января февраля марта апреля мая июня июля августа сентября октября ноября декабря'.split(' ')

function isoDate(
  year: number,
  month: number,
  day: number,
) {
  const date = [year, month, day].map((value, i) => String(value).padStart(i ? 2 : 4, '0')).join('-')

  return z.iso.date().safeParse(date).success ? date : ''
}

function inferDate(
  day: number,
  month: number,
  year: string | undefined,
  reference: string,
) {
  const currentYear = Number(reference.slice(0, 4))
  const date = isoDate(
    year ? Number(year) : currentYear,
    month,
    day,
  )

  if (!year && date > reference) {
    return isoDate(
      currentYear - 1,
      month,
      day,
    )
  }

  return date
}

function relativeDate(line: string, reference: string) {
  const relative = /^(сегодня|вчера)(?:,?\s+\d{1,2}\s+\p{L}+(?:,\s*\p{L}+)?)?$/iu.exec(line)

  if (!relative)
    return undefined

  if (relative[1]?.toLowerCase() === 'сегодня')
    return reference

  const previous = new Date(`${reference}T00:00:00Z`)
  previous.setUTCDate(previous.getUTCDate() - 1)

  return previous.toISOString().slice(0, 10)
}

export function dateHeader(line: string, reference: string): string | undefined {
  const relative = relativeDate(line, reference)

  if (relative !== undefined)
    return relative

  const iso = /^(\d{4}-\d{2}-\d{2})(?:\s+\d{1,2}:\d{2})?$/.exec(line)

  if (iso)
    return z.iso.date().safeParse(iso[1]).success ? iso[1] : ''

  const numeric = /^(\d{1,2})\.(\d{1,2})(?:\.(\d{4}))?(?:\s+\d{1,2}:\d{2})?$/.exec(line)

  if (numeric) {
    return inferDate(
      Number(numeric[1]),
      Number(numeric[2]),
      numeric[3],
      reference,
    )
  }

  const named = /^(\d{1,2})\s+(\p{L}+)(?:\s+(\d{4}))?(?:,\s*\p{L}+)?$/iu.exec(line)

  if (named) {
    const month = months.indexOf(named[2]?.toLowerCase() ?? '') + 1

    if (month) {
      return inferDate(
        Number(named[1]),
        month,
        named[3],
        reference,
      )
    }
  }
}
