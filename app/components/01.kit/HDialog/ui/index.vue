<script setup lang="ts">
import HButton from '../../HButton'
import HIcon from '../../HIcon'
import { createDialogResize } from '../model/resize'

defineProps<{ title: string }>()
const model = defineModel<boolean>({ required: true })
const dialog = ref<HTMLDialogElement>()
const content = ref<HTMLElement>()
const id = useId()
let sizing: ReturnType<typeof createDialogResize> | undefined
function sync() {
  if (!dialog.value)
    return
  if (model.value && !dialog.value.open) {
    dialog.value.showModal()
    sizing?.resize()
  }
  else if (!model.value && dialog.value.open) {
    dialog.value.close()
    sizing?.reset()
  }
}

function onClose() {
  if (dialog.value?.open)
    return
  sizing?.reset()
  model.value = false
}

onMounted(() => {
  if (dialog.value && content.value)
    sizing = createDialogResize(dialog.value, content.value)
  sync()
})

onBeforeUnmount(() => sizing?.destroy())

watch(model, sync, { flush: 'post' })
</script>

<template>
  <dialog
    ref="dialog"
    class="hui-dialog"
    :aria-labelledby="id"
    @close="onClose"
    @cancel.prevent
  >
    <div
      ref="content"
      class="hui-dialog-content"
    >
      <header class="hui-dialog-header">
        <h2 :id="id">
          {{ title }}
        </h2><h-button
          variant="ghost"
          size="sm"
          icon
          aria-label="Закрыть"
          @click="model = false"
        >
          <h-icon
            name="close"
            :size="16"
          />
        </h-button>
      </header>
      <slot />
    </div>
  </dialog>
</template>

<style lang="scss" src="./style.scss" />
