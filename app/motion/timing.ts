export function durationMs(token: string, fallback: number) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(token).trim()
  const numeric = Number.parseFloat(value)

  if (!Number.isFinite(numeric) || numeric <= 0)
    return fallback

  return value.endsWith('ms') ? numeric : numeric * 1000
}
