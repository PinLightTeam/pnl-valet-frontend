<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { usePhotoImport } from '../model'
import PhotoDialog from './PhotoDialog.vue'

const props = withDefaults(defineProps<{ account?: string }>(), { account: '' })
const emit = defineEmits<{ saved: [] }>()

function begin() {
  const model = usePhotoImport()
  model.begin(props.account)
  openModelDialog(
    PhotoDialog,
    model,
    { title: 'Импорт по фото', width: () => model.sources.value.length && !model.recognizing.value ? '1100px' : '560px', onClose: model.stop },
    { onSaved: () => emit('saved') },
  )
}
</script>

<template>
  <h-button
    variant="secondary"
    @click="begin"
  >
    <h-icon
      name="camera"
      :size="16"
    />По фото
  </h-button>
</template>
