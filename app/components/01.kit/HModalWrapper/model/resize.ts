import { durationMs } from '../../../../motion/timing'

export function createDialogResize(
  dialog: HTMLDialogElement,
  content: HTMLElement,
) {
  let animation: Animation | undefined
  let naturalHeight = 0

  function measure() {
    const style = getComputedStyle(dialog)

    const verticalInsets = [
      'paddingTop',
      'paddingBottom',
      'borderTopWidth',
      'borderBottomWidth',
    ] as const

    return Math.ceil(content.offsetHeight + verticalInsets.reduce((sum, key) => sum + Number.parseFloat(style[key]), 0))
  }

  function reset() {
    animation?.cancel()
    animation = undefined
    naturalHeight = 0
    dialog.style.removeProperty('height')
  }

  function resize() {
    if (!dialog.open || !dialog.offsetWidth)
      return
    const nextHeight = measure()
    if (!nextHeight || nextHeight === naturalHeight)
      return
    const from = dialog.offsetHeight
    const first = naturalHeight === 0
    naturalHeight = nextHeight
    animation?.cancel()
    dialog.style.height = `${nextHeight}px`
    const to = dialog.offsetHeight
    if (first || Math.abs(from - to) < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    animation = dialog.animate(
      [
        { height: `${from}px` },
        { height: `${to}px` },
      ],
      {
        duration: durationMs('--hui-layout-duration', 260),
        easing: 'cubic-bezier(0.2, 0, 0, 1)',
      },
    )
  }

  const observer = new ResizeObserver(resize)
  observer.observe(content)
  function destroy() {
    observer.disconnect()
    reset()
  }

  return {
    resize,
    reset,
    destroy,
  }
}
