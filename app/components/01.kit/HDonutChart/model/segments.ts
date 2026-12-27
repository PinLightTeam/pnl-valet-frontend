export interface DonutItem { id: string, label: string, value: number, color: string }
export interface DonutSegment extends DonutItem { share: number, path: string }

const FULL = Math.PI * 2
const CENTER = 160
const OUTER = 146
const INNER = 104

function point(radius: number, angle: number) {
  return `${(CENTER + radius * Math.cos(angle)).toFixed(4)} ${(CENTER + radius * Math.sin(angle)).toFixed(4)}`
}

function arc(radius: number, start: number, sweep: number) {
  const steps = Math.ceil(Math.abs(sweep) / Math.PI)
  const direction = sweep > 0 ? 1 : 0
  return Array.from({ length: steps }, (_, index) => `A ${radius} ${radius} 0 0 ${direction} ${point(radius, start + sweep * (index + 1) / steps)}`).join(' ')
}

function ringPath(start: number, sweep: number) {
  return `M ${point(OUTER, start)} ${arc(OUTER, start, sweep)} L ${point(INNER, start + sweep)} ${arc(INNER, start + sweep, -sweep)} Z`
}

export interface DonutShare extends DonutItem { share: number }

export function normalizedShares(items: readonly DonutItem[]): DonutShare[] {
  const values = items.map(item => ({ ...item, value: Number.isFinite(item.value) && item.value > 0 ? item.value : 0 }))
  const total = values.reduce((sum, item) => sum + item.value, 0)
  return values.map(item => ({ ...item, share: Number.isFinite(total) && total > 0 ? item.value / total : 0 }))
}

export function pathsForShares(shares: readonly DonutShare[]): DonutSegment[] {
  const positive = shares.filter(item => item.share > 0.000000001)
  let start = -Math.PI / 2
  return positive.map((item) => {
    const sweep = Math.min(1, item.share) * FULL
    const gap = positive.length > 1 ? Math.min(0.012, sweep * 0.12) : 0
    const path = ringPath(start + gap, sweep - gap * 2)
    start += sweep
    return { ...item, path }
  })
}

export function donutSegments(items: readonly DonutItem[]): DonutSegment[] {
  return pathsForShares(normalizedShares(items))
}

export function interpolateShares(from: readonly DonutShare[], to: readonly DonutShare[], progress: number): DonutShare[] {
  const prior = new Map(from.map(item => [item.id, item.share]))
  const t = Math.max(0, Math.min(1, progress))
  return to.map((item) => {
    const start = prior.get(item.id) ?? 0
    return { ...item, share: start + (item.share - start) * t }
  })
}
