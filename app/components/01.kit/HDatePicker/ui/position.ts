export function positionPopover(menu?: HTMLElement, button?: HTMLElement) {
  if (!menu || !button)
    return

  const rect = button.getBoundingClientRect()
  const height = menu.offsetHeight
  const below = rect.bottom + 6
  const above = rect.top - height - 6
  const top = below + height > window.innerHeight - 8 && rect.top > window.innerHeight - rect.bottom ? above : below
  menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8))}px`
  menu.style.top = `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`
}
