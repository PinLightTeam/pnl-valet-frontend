<script setup lang="ts">
import type { DialogEntry } from '~/components/00.shared/stores/dialog'
import { useDialogStore } from '~/components/00.shared/stores/dialog'
import { durationMs } from '../../../../motion/timing'
import { modalCloseKey } from '../model/context'
import { createDialogResize } from '../model/resize'

const props = defineProps<{ entry: DialogEntry, closing: boolean }>()
const emit = defineEmits<{ closed: [id: number] }>()
const store = useDialogStore()
const dialog = ref<HTMLDialogElement>()
const content = ref<HTMLElement>()
const id = useId()
let sizing: ReturnType<typeof createDialogResize> | undefined
let pressedOutside = false
let exitTimer: ReturnType<typeof setTimeout> | undefined

function close() {
  if (!props.closing)
    store.close(props.entry.id)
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
    :style="{ '--modal-width': entry.options.width, 'height': entry.options.height === 'auto' ? undefined : entry.options.height }"
    :aria-labelledby="entry.options.headerModal ? id : undefined"
    :aria-label="entry.options.headerModal ? undefined : toValue(entry.options.title)"
    @animationend.self="finishClose"
    @cancel.prevent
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
