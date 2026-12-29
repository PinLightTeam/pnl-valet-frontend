<script setup lang="ts">
import type { SelectOption } from '../model/types'
import SelectMenu from './SelectMenu.vue'
import SelectTrigger from './SelectTrigger.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{ label: string, options: SelectOption[], disabled?: boolean, placeholder?: string }>(), { placeholder: 'Выбрать' })
const model = defineModel<string>({ required: true })
const id = useId()
const listId = `${id}-list`
const root = ref<HTMLElement>()
const triggerView = ref<InstanceType<typeof SelectTrigger>>()
const popupView = ref<InstanceType<typeof SelectMenu>>()
const trigger = computed(() => triggerView.value?.element)
const popup = computed(() => popupView.value?.element)
const open = ref(false)
const active = ref(-1)
const floating = ref(false)
const above = ref(false)
const selected = computed(() => props.options.find(option => option.value === model.value))
const activeId = computed(() => open.value && active.value >= 0 ? `${listId}-${active.value}` : undefined)
let typeahead = ''
let typingTimer: ReturnType<typeof setTimeout> | undefined

function lastEnabled() {
  for (let i = props.options.length - 1; i >= 0; i--) {
    if (!props.options[i]?.disabled)
      return i
  }

  return -1
}

function initialIndex(last = false) {
  const current = props.options.findIndex(option => option.value === model.value && !option.disabled)

  if (current >= 0)
    return current

  return last ? lastEnabled() : props.options.findIndex(option => !option.disabled)
}

function position() {
  const menu = popup.value
  const button = trigger.value

  if (!menu || !button)
    return

  const rect = button.getBoundingClientRect()

  if (rect.bottom < 0 || rect.top > window.innerHeight) {
    close()

    return
  }

  const below = window.innerHeight - rect.bottom - 14
  const top = rect.top - 14
  above.value = below < Math.min(260, top) && top > below
  const maxHeight = Math.max(64, Math.min(280, above.value ? top : below))
  menu.style.maxHeight = `${maxHeight}px`

  if (!floating.value)
    return

  menu.style.width = `${rect.width}px`
  menu.style.left = `${rect.left}px`
  menu.style.top = `${above.value ? Math.max(6, rect.top - 6 - menu.offsetHeight) : rect.bottom + 6}px`
}

function scrollActive() {
  const menu = popup.value
  const item = activeId.value ? document.getElementById(activeId.value) : null

  if (!menu || !item)
    return

  const bounds = menu.getBoundingClientRect()
  const row = item.getBoundingClientRect()

  if (row.bottom > bounds.bottom)
    menu.scrollTop += row.bottom - bounds.bottom
  else if (row.top < bounds.top)
    menu.scrollTop -= bounds.top - row.top
}

function onOutside(event: PointerEvent) {
  if (event.target instanceof Node && !root.value?.contains(event.target))
    close()
}

function onEscape(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    event.stopPropagation()
    close()
    trigger.value?.focus({ preventScroll: true })
  }
}

function close() {
  if (!open.value)
    return

  if (floating.value && popup.value?.matches(':popover-open'))
    popup.value.hidePopover()

  open.value = false
  floating.value = false
  document.removeEventListener(
    'pointerdown',
    onOutside,
    true,
  )
  document.removeEventListener(
    'keydown',
    onEscape,
    true,
  )
  window.removeEventListener('resize', position)
  window.removeEventListener(
    'scroll',
    position,
    true,
  )
  clearTimeout(typingTimer)
  typeahead = ''
}

async function show(last = false) {
  if (open.value || props.disabled)
    return

  trigger.value?.focus({ preventScroll: true })
  active.value = initialIndex(last)
  open.value = true
  await nextTick()
  const menu = popup.value

  if (!open.value || !menu)
    return

  if (typeof menu.showPopover === 'function') {
    floating.value = true
    menu.showPopover()
  }

  position()
  scrollActive()
  document.addEventListener(
    'pointerdown',
    onOutside,
    true,
  )
  document.addEventListener(
    'keydown',
    onEscape,
    true,
  )
  window.addEventListener('resize', position)
  window.addEventListener(
    'scroll',
    position,
    true,
  )
}

function choose(index: number) {
  const option = props.options[index]

  if (!option || option.disabled)
    return

  model.value = option.value
  close()
  trigger.value?.focus()
}

function move(direction: number) {
  const count = props.options.length

  if (!count)
    return

  for (let step = 1; step <= count; step++) {
    const index = (active.value + direction * step + count * 2) % count

    if (!props.options[index]?.disabled) {
      active.value = index
      scrollActive()

      return
    }
  }
}

function search(key: string) {
  typeahead += key.toLocaleLowerCase()
  clearTimeout(typingTimer)
  typingTimer = setTimeout(() => {
    typeahead = ''
  }, 600)
  const index = props.options.findIndex(option => !option.disabled && option.label.toLocaleLowerCase().startsWith(typeahead))

  if (index >= 0) {
    active.value = index
    scrollActive()
  }
}

function toggle() {
  if (open.value)
    close()
  else
    void show()
}

function seek(index: number) {
  active.value = index
  scrollActive()
}

const keyActions: Record<string, () => void> = {
  'ArrowDown': () => move(1),
  'ArrowUp': () => move(-1),
  'Home': () => seek(props.options.findIndex(option => !option.disabled)),
  'End': () => seek(lastEnabled()),
  'Enter': () => choose(active.value),
  ' ': () => choose(active.value),
  'Escape': close,
  'Tab': close,
}

function canSearch(event: KeyboardEvent) {
  return event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
}

function onKeydown(event: KeyboardEvent) {
  if (!open.value)
    return

  const action = keyActions[event.key]

  if (action) {
    if (event.key !== 'Tab')
      event.preventDefault()

    if (event.key === 'Escape')
      event.stopPropagation()

    action()
  }
  else if (canSearch(event)) {
    search(event.key)
  }
}
function onClosedKeydown(event: KeyboardEvent) {
  if (!open.value && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
    event.preventDefault()
    void show(event.key === 'ArrowUp')
  }
  else {
    onKeydown(event)
  }
}
watch(() => props.disabled, (value) => {
  if (value)
    close()
})
onBeforeUnmount(close)
</script>

<template>
  <div class="hui-field hui-select-field">
    <label
      :id="`${id}-label`"
      :for="id"
    >{{ label }}</label>
    <div
      ref="root"
      class="hui-select-wrap"
    >
      <select-trigger
        v-bind="$attrs"
        :id="id"
        ref="triggerView"
        :label-id="`${id}-label`"
        :list-id="listId"
        :open="open"
        :active-id="activeId"
        :selected-label="selected?.label"
        :placeholder="placeholder"
        :disabled="!!disabled"
        @click="toggle"
        @keydown="onClosedKeydown"
        @blur="close"
      />
      <select-menu
        v-if="open"
        :id="listId"
        ref="popupView"
        :label-id="`${id}-label`"
        :options="options"
        :selected-value="model"
        :active="active"
        :floating="floating"
        :above="above"
        @activate="active = $event"
        @choose="choose"
      />
    </div>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
