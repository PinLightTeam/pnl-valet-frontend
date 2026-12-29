export function interpolateAmount(
  from: number,
  to: number,
  progress: number,
) {
  if (progress <= 0)
    return from

  if (progress >= 1)
    return to

  const eased = 1 - (1 - progress) ** 3
  const unit = from % 100 === 0 && to % 100 === 0 ? 100 : 1

  return Math.round((from + (to - from) * eased) / unit) * unit
}
