export interface Limits {
  min?: string
  max?: string
  required?: boolean
}

export const months = 'Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь'.split(' ')
export const weekdays = 'Пн Вт Ср Чт Пт Сб Вс'.split(' ')

export function iso(
  year: number,
  month: number,
  day: number,
) {
  return [year, month, day].map((part, i) => String(part).padStart(i ? 2 : 4, '0')).join('-')
}

export function localDay(date = new Date()) {
  return iso(
    date.getFullYear(),
    date.getMonth() + 1,
    date.getDate(),
  )
}

export function display(value: string) {
  return value.split('-').reverse().join('.')
}

export function parts(value: string) {
  return { year: Number(value.slice(0, 4)), month: Number(value.slice(5, 7)), day: Number(value.slice(8)) }
}

// Local noon avoids the midnight clock change in zones with DST.
function calendar(
  year: number,
  month: number,
  day: number,
) {
  const date = new Date(
    2000,
    0,
    1,
    12,
  )
  date.setFullYear(
    year,
    month - 1,
    day,
  )

  return date
}

export function lengthOfMonth(year: number, month: number) {
  return calendar(
    year,
    month + 1,
    0,
  ).getDate()
}

export function weekday(value: string) {
  const { year, month, day } = parts(value)

  return (calendar(
    year,
    month,
    day,
  ).getDay() + 6) % 7
}

export function valid(value: string, limits: Limits) {
  if (!value)
    return !limits.required

  const { year, month, day } = parts(value)

  return year >= 1 && year <= 9999 && month >= 1 && month <= 12
    && day >= 1 && day <= lengthOfMonth(year, month)
    && value === iso(
      year,
      month,
      day,
    ) && value === clamp(value, limits)
}

export function clamp(value: string, limits: Limits) {
  const min = limits.min || '0001-01-01'
  const max = limits.max || '9999-12-31'

  return value < min ? min : value > max ? max : value
}

export function shift(
  value: string,
  days: number,
  months: number,
  limits: Limits,
) {
  const { year, month, day } = parts(value)
  const target = calendar(
    year,
    month + months,
    1,
  )
  target.setDate(Math.min(day, lengthOfMonth(target.getFullYear(), target.getMonth() + 1)) + days)

  if (target.getFullYear() < 1)
    return clamp('0001-01-01', limits)

  if (target.getFullYear() > 9999)
    return clamp('9999-12-31', limits)

  return clamp(localDay(target), limits)
}

export function keyboardStep(
  value: string,
  key: string,
  shiftKey: boolean,
): [days: number, months: number] | undefined {
  const offset = weekday(value)
  const steps: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -7,
    ArrowDown: 7,
    Home: -offset,
    End: 6 - offset,
  }
  const step = steps[key]

  if (step !== undefined)
    return [step, 0]

  if (key === 'PageUp' || key === 'PageDown')
    return [0, (shiftKey ? 12 : 1) * (key === 'PageUp' ? -1 : 1)]
}
