/** Display formatting does not change the raw decimal string used by calculations. */
export function normalizeDecimal(value: string) {
  return value.replace(/\s/g, '').replace(',', '.')
}

export type NumericFormat = 'decimal' | 'integer'

export function isNumericDraft(
  value: string,
  format: NumericFormat,
  allowNegative = false,
) {
  const raw = normalizeDecimal(value)

  if (!allowNegative && raw.startsWith('-'))
    return false

  return (format === 'integer' ? /^-?\d{0,9}$/ : /^-?\d{0,9}(?:\.\d{0,2})?$/).test(raw)
}

export function formatDecimal(value: string) {
  const raw = normalizeDecimal(value)
  const match = /^(-?)(\d*)(?:\.(\d*))?$/.exec(raw)

  if (!match)
    return raw

  const integer = (match[2] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  const signed = `${match[1] ?? ''}${integer}`

  return match[3] === undefined ? signed : `${signed},${match[3]}`
}

export function positionForRawOffset(value: string, offset: number) {
  if (offset <= 0)
    return 0

  let count = 0

  for (let i = 0; i < value.length; i++) {
    if (value[i] !== ' ')
      count++

    if (count === offset)
      return i + 1
  }

  return value.length
}
