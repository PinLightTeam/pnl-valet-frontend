<script setup lang="ts">
import type { DialogEntry } from '~/components/00.shared/stores/dialog'
import { useDialogStore } from '~/components/00.shared/stores/dialog'
import { durationMs } from '../../../../motion/timing'
import { confirmDiscard } from '../model/confirm'
import { modalCloseKey } from '../model/context'
import { createDialogResize } from '../model/resize'

const props = defineProps<{ entry: DialogEntry, closing: boolean }>()
const emit = defineEmits<{ closed: [id: number] }>()
const store = useDialogStore()
const dialog = ref<HTMLDialogElement>()
const content = ref<HTMLElement>()
const dimensions = computed(() => ({
  '--modal-width': toValue(props.entry.options.width),
  ...(props.entry.options.height === 'auto' ? {} : { height: props.entry.options.height }),
}))
const id = useId()
let sizing: ReturnType<typeof createDialogResize> | undefined
let pressedOutside = false
let exitTimer: ReturnType<typeof setTimeout> | undefined

function isCurrent() {
  return !props.closing && store.dialogs.value.at(-1)?.id === props.entry.id
}

async function close() {
  if (!isCurrent())
    return

  if (toValue(props.entry.options.dirty) && !await confirmDiscard())
    return

  if (isCurrent())
    store.close(props.entry.id)
}

// Native cancel can also come from a system picker. Only handle explicit keys.
function onEscape(event: KeyboardEvent) {
  if (event.defaultPrevented || dialog.value?.querySelector(':popover-open, [data-picking]'))
    return

  event.preventDefault()

  if (!event.repeat && !event.isComposing)
    void close()
}
provide(modalCloseKey, close)

function outside(event: PointerEvent | MouseEvent) {
  const el = dialog.value

  if (!el || event.target !== el)
    return false

  const rect = el.getBoundingClientRect()

  return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom
}

// Record the gesture before document-level popover listeners dismiss a picker.
function onPointerDown(event: PointerEvent) {
  pressedOutside = outside(event) && !dialog.value?.querySelector(':popover-open')
}

function onBackdrop(event: MouseEvent) {
  if (pressedOutside && outside(event) && props.entry.options.closeOnOverlayClick && store.dialogs.value.at(-1)?.id === props.entry.id)
    close()

  pressedOutside = false
}

onMounted(() => {
  // A save can remove the entry before Vue mounts the panel.
  if (props.closing) {
    emit('closed', props.entry.id)

    return
  }

  window.addEventListener(
    'pointerdown',
    onPointerDown,
    true,
  )

  if (dialog.value && content.value) {
    dialog.value.showModal()

    if (props.entry.options.height === 'auto') {
      sizing = createDialogResize(dialog.value, content.value)
      sizing.resize()
    }
  }
})

function finishClose() {
  if (!props.closing || !dialog.value?.open)
    return

  clearTimeout(exitTimer)
  dialog.value.close()
  emit('closed', props.entry.id)
}

watch(
  () => props.closing,
  (closing) => {
    if (!closing)
      return

    if (matchMedia('(prefers-reduced-motion: reduce)').matches)
      finishClose()
    else
      exitTimer = setTimeout(finishClose, durationMs('--hui-duration', 180) + 80)
  },
  { flush: 'post' },
)

onBeforeUnmount(() => {
  window.removeEventListener(
    'pointerdown',
    onPointerDown,
    true,
  )
  clearTimeout(exitTimer)
  sizing?.destroy()

  if (dialog.value?.open)
    dialog.value.close()
})
</script>

<template>
  <dialog
    ref="dialog"
    class="hui-dialog"
    :class="{ 'is-closing': closing }"
    :style="dimensions"
    :aria-labelledby="entry.options.headerModal ? id : undefined"
    :aria-label="entry.options.headerModal ? undefined : toValue(entry.options.title)"
    @animationend.self="finishClose"
    @cancel.self.prevent
    @keydown.esc="onEscape"
    @click="onBackdrop"
  >
    <div
      ref="content"
      class="hui-dialog-content"
    >
      <header
        v-if="entry.options.headerModal"
        class="hui-dialog-header"
      >
        <h2 :id="id">
          {{ toValue(entry.options.title) }}
        </h2>
        <h-button
          v-if="entry.options.closeable"
          variant="ghost"
          size="sm"
          icon
          aria-label="Закрыть"
          @click="close"
        >
          <h-icon
            name="close"
            :size="16"
          />
        </h-button>
      </header>
      <component
        :is="entry.component"
        v-bind="entry.props"
      />
    </div>
  </dialog>
</template>

<style lang="scss" src="./style.scss" />
