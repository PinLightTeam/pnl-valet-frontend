import { durationMs } from '../../../../motion/timing'

export function observeAnimatedHeight(container: HTMLElement, content: HTMLElement) {
  let animation: Animation | undefined
  let target = -1

  function resize() {
    const next = content.offsetHeight
    if (next === target)
      return
    const start = container.offsetHeight
    const first = target === -1
    target = next
    animation?.cancel()
    container.style.height = `${next}px`
    container.removeAttribute('data-resizing')
    if (first || Math.abs(next - start) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    container.setAttribute('data-resizing', '')
    const current = container.animate(
      [{ height: `${start}px` }, { height: `${next}px` }],
      { duration: durationMs('--hui-layout-duration', 260), easing: 'cubic-bezier(0.2, 0, 0, 1)' },
    )
    animation = current
    current.onfinish = () => {
      if (animation === current)
        container.removeAttribute('data-resizing')
    }
  }

  const observer = new ResizeObserver(resize)
  observer.observe(content)
  resize()
  return () => {
    observer.disconnect()
    animation?.cancel()
    container.style.removeProperty('height')
    container.removeAttribute('data-resizing')
  }
}
