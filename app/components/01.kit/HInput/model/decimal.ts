// Display formatting does not change the raw decimal string used by calculations.
export function normalizeDecimal(value: string) {
  return value.replace(/\s/g, '').replace(',', '.')
}

export function formatDecimal(value: string) {
  const raw = normalizeDecimal(value)
  const match = /^(\d*)(?:\.(\d*))?$/.exec(raw)
  if (!match)
    return raw
  const integer = (match[1] ?? '').replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
  return match[2] === undefined ? integer : `${integer},${match[2]}`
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
