import type { DonutItem, DonutShare } from './segments'
import { onBeforeUnmount, onMounted, ref, shallowRef, watch } from 'vue'
import { durationMs } from '../../../../motion/timing'
import { interpolateShares, normalizedShares } from './segments'

export function useDonutMotion(
  items: () => readonly DonutItem[],
  level: () => string,
) {
  const shares = shallowRef<DonutShare[]>(normalizedShares(items()))
  const ghost = shallowRef<DonutShare[]>([])
  const ghostOpacity = ref(0)
  const moving = ref(false)
  let frame = 0
  let mounted = false
  let previousLevel = level()
  let media: MediaQueryList | undefined

  function finish() {
    cancelAnimationFrame(frame)
    shares.value = normalizedShares(items())
    ghost.value = []
    ghostOpacity.value = 0
    moving.value = false
  }

  function animate(reset = false) {
    cancelAnimationFrame(frame)
    const next = normalizedShares(items())
    const changedLevel = level() !== previousLevel
    previousLevel = level()
    if (media?.matches) {
      finish()
      return
    }
    if (changedLevel) {
      ghost.value = shares.value
      ghostOpacity.value = 1
    }
    const initialGhostOpacity = ghostOpacity.value
    const from = reset || changedLevel ? [] : shares.value
    const start = performance.now()
    const duration = durationMs('--hui-chart-duration', 340)
    moving.value = true
    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - (1 - progress) ** 3
      shares.value = interpolateShares(from, next, eased)
      ghostOpacity.value = initialGhostOpacity * Math.max(0, 1 - progress * 3)
      if (progress < 1)
        frame = requestAnimationFrame(tick)
      else
        finish()
    }
    shares.value = interpolateShares(from, next, 0)
    frame = requestAnimationFrame(tick)
  }

  function onMotionChange() {
    if (media?.matches)
      finish()
  }
  onMounted(() => {
    mounted = true
    media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', onMotionChange)
    animate(true)
  })
  watch([items, level], () => {
    if (mounted)
      animate()
    else
      shares.value = normalizedShares(items())
  })
  onBeforeUnmount(() => {
    cancelAnimationFrame(frame)
    media?.removeEventListener('change', onMotionChange)
  })
  return { shares, ghost, ghostOpacity, moving }
}
