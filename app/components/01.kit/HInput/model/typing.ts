import { onBeforeUnmount, shallowRef } from 'vue'

interface TypedText {
  id: number
  value: string
  before: string
  added: string
  after: string
  style: Record<string, string>
}

function textStyle(input: HTMLInputElement): Record<string, string> {
  const css = getComputedStyle(input)
  return {
    top: `${Number.parseFloat(css.borderTopWidth) + Number.parseFloat(css.paddingTop)}px`,
    left: `${Number.parseFloat(css.borderLeftWidth) + Number.parseFloat(css.paddingLeft)}px`,
    right: `${Number.parseFloat(css.borderRightWidth) + Number.parseFloat(css.paddingRight)}px`,
    bottom: `${Number.parseFloat(css.borderBottomWidth) + Number.parseFloat(css.paddingBottom)}px`,
    fontFamily: css.fontFamily,
    fontSize: css.fontSize,
    fontWeight: css.fontWeight,
    fontStyle: css.fontStyle,
    lineHeight: css.lineHeight,
    letterSpacing: css.letterSpacing,
    fontVariantNumeric: css.fontVariantNumeric,
    color: 'var(--hui-text)',
  }
}

function isTypedCharacter(event: InputEvent) {
  return event.inputType === 'insertText' && !event.isComposing
    && !!event.data && Array.from(event.data).length === 1
}

function canAnimate(input: HTMLInputElement, previous: string) {
  return input.selectionStart !== null && input.selectionStart === input.selectionEnd
    && input.value !== previous && input.scrollLeft === 0 && input.scrollWidth <= input.clientWidth + 1
    && !matchMedia('(prefers-reduced-motion: reduce)').matches
    && !matchMedia('(forced-colors: active)').matches
}

export function useTypingAnimation() {
  const typing = shallowRef<TypedText>()
  let timer: ReturnType<typeof setTimeout> | undefined
  let id = 0

  function stop() {
    clearTimeout(timer)
    typing.value = undefined
  }

  function animate(input: HTMLInputElement, event: InputEvent, previous: string) {
    stop()
    const end = input.selectionStart
    const data = event.data
    if (end === null || !data || !isTypedCharacter(event) || !canAnimate(input, previous))
      return
    const start = end - data.length
    if (start < 0)
      return
    const style = textStyle(input)
    typing.value = {
      id: ++id,
      value: input.value,
      before: input.value.slice(0, start),
      added: input.value.slice(start, end),
      after: input.value.slice(end),
      style,
    }
    timer = setTimeout(stop, 320)
  }

  function finish(animationId: number) {
    if (typing.value?.id === animationId)
      stop()
  }

  onBeforeUnmount(stop)
  return { typing, animate, stop, finish }
}
