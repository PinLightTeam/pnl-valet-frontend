import { money } from '~/components/00.shared/lib'
import { durationMs } from '../../../../motion/timing'
import { interpolateAmount } from './interpolate'

export function useAmountMotion(value: () => number | null, masked: () => boolean) {
  const displayed = ref<number | null>(null)
  const moving = ref(false)
  const reserve = ref('')
  let frame = 0
  let media: MediaQueryList | undefined

  function cancel() {
    cancelAnimationFrame(frame)
    moving.value = false
  }

  function snap() {
    cancel()
    displayed.value = masked() ? null : value()
    reserve.value = masked() ? '••••••' : money(value())
  }

  function animate() {
    const target = value()

    if (masked() || target === null || media?.matches) {
      snap()

      return
    }

    const from = displayed.value ?? 0
    cancel()

    if (from === target) {
      snap()

      return
    }

    const labels = [money(from), money(target)]
    reserve.value = labels.reduce((longest, text) => text.length > longest.length ? text : longest)
    displayed.value = from
    const duration = durationMs('--hui-number-duration', 520)
    const start = performance.now()
    moving.value = true

    function step(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      displayed.value = interpolateAmount(
        from,
        target!,
        progress,
      )

      if (progress < 1)
        frame = requestAnimationFrame(step)
      else
        snap()
    }
    frame = requestAnimationFrame(step)
  }

  onMounted(() => {
    media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', animate)
    animate()
  })
  watch(
    [value, masked],
    animate,
    { flush: 'sync' },
  )
  onBeforeUnmount(() => {
    media?.removeEventListener('change', animate)
    cancel()
  })

  return { displayed, moving, reserve }
}
