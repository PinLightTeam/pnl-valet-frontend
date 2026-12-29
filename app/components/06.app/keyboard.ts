const keyboardThreshold = 100

function revealFocusedField() {
  const field = document.activeElement

  if (!(field instanceof HTMLElement) || field.closest(':popover-open'))
    return

  const dialog = field.closest<HTMLDialogElement>('dialog[open]')

  if (!dialog)
    return

  let parent = field.parentElement

  while (parent && dialog.contains(parent)) {
    if (parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY)) {
      const bounds = parent.getBoundingClientRect()
      const rect = field.getBoundingClientRect()

      if (rect.bottom > bounds.bottom - 12)
        parent.scrollTop += rect.bottom - bounds.bottom + 12
      else if (rect.top < bounds.top + 12)
        parent.scrollTop += rect.top - bounds.top - 12
    }

    parent = parent.parentElement
  }
}

function editableField() {
  const field = document.activeElement

  return field instanceof HTMLElement && field.matches('textarea:not([readonly]):not([disabled]), input:not([readonly]):not([disabled]):not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="file"]):not([type="hidden"]), [contenteditable="true"]')
}

export function watchKeyboardViewport() {
  const viewport = window.visualViewport

  if (!viewport)
    return () => {}

  const visible = viewport
  const root = document.documentElement
  const touch = matchMedia('(pointer: coarse)')
  let width = window.innerWidth
  let restingHeight = viewport.height
  let keyboard = false
  let frame = 0

  function clear() {
    delete root.dataset.huiKeyboard
    root.style.removeProperty('--hui-stable-height')
    root.style.removeProperty('--hui-visible-top')
    root.style.removeProperty('--hui-visible-bottom')
    root.style.removeProperty('--hui-visible-height')
  }

  function sync() {
    frame = 0

    if (!touch.matches || Math.abs(visible.scale - 1) > 0.05) {
      keyboard = false
      clear()

      return
    }

    const height = visible.height

    if (window.innerWidth !== width) {
      width = window.innerWidth
      restingHeight = Math.max(height, root.clientHeight)
      keyboard = false
    }

    const focused = editableField()
    const shrink = restingHeight - height
    keyboard = keyboard ? shrink > 24 : focused && shrink > keyboardThreshold

    if (!keyboard) {
      // Do not learn a smaller viewport while an editable field is focused.
      if (!focused || height > restingHeight)
        restingHeight = height

      clear()

      return
    }

    root.dataset.huiKeyboard = 'true'
    root.style.setProperty('--hui-stable-height', `${Math.round(restingHeight)}px`)
    root.style.setProperty('--hui-visible-top', `${Math.max(0, Math.round(visible.offsetTop))}px`)
    root.style.setProperty('--hui-visible-bottom', `${Math.max(0, Math.round(root.clientHeight - visible.offsetTop - height))}px`)
    root.style.setProperty('--hui-visible-height', `${Math.round(height)}px`)

    if (focused)
      revealFocusedField()
  }

  function schedule() {
    if (!frame)
      frame = requestAnimationFrame(sync)
  }

  viewport.addEventListener('resize', schedule)
  viewport.addEventListener('scroll', schedule)
  window.addEventListener('resize', schedule)
  document.addEventListener('focusin', schedule)
  document.addEventListener('focusout', schedule)
  sync()

  return () => {
    cancelAnimationFrame(frame)
    viewport.removeEventListener('resize', schedule)
    viewport.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    document.removeEventListener('focusin', schedule)
    document.removeEventListener('focusout', schedule)
    clear()
  }
}
