export function positionPopover(menu?: HTMLElement, button?: HTMLElement) {
  if (!menu || !button)
    return

  const rect = button.getBoundingClientRect()
  const { offsetTop: start, height: visibleHeight } = window.visualViewport ?? { offsetTop: 0, height: window.innerHeight }
  const end = start + visibleHeight
  menu.style.maxHeight = `${Math.max(0, visibleHeight - 16)}px`
  const height = menu.offsetHeight
  const below = rect.bottom + 6
  const above = rect.top - height - 6
  const top = below + height > end - 8 && rect.top - start > end - rect.bottom ? above : below
  menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8))}px`
  menu.style.top = `${Math.max(start + 8, Math.min(top, end - height - 8))}px`
}
