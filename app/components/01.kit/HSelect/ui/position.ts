export function positionSelect(
  menu: HTMLElement,
  button: HTMLElement,
  floating: boolean,
) {
  const rect = button.getBoundingClientRect()
  const { offsetTop: start, height } = window.visualViewport ?? { offsetTop: 0, height: window.innerHeight }
  const end = start + height

  const outside = rect.bottom < start || rect.top > end

  if (outside && !menu.contains(document.activeElement))
    return undefined

  const below = end - rect.bottom - 14
  const top = rect.top - start - 14
  const above = below < Math.min(260, top) && top > below
  const maxHeight = Math.min(height - 12, Math.max(64, Math.min(280, above ? top : below)))
  menu.style.maxHeight = `${maxHeight}px`

  if (floating) {
    menu.style.width = `${rect.width}px`
    menu.style.left = `${rect.left}px`
    const desired = above ? rect.top - 6 - menu.offsetHeight : rect.bottom + 6
    menu.style.top = `${Math.max(start + 6, Math.min(desired, end - 6 - menu.offsetHeight))}px`
  }

  return above
}
