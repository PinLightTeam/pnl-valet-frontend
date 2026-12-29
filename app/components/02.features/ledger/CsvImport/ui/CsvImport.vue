<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useCsv } from '../model'
import ImportDialog from './ImportDialog.vue'

const props = withDefaults(defineProps<{ account?: string }>(), { account: '' })
const emit = defineEmits<{ saved: [] }>()
const model = useCsv()

function begin() {
  model.begin(props.account)
  openModelDialog(
    ImportDialog,
    model,
    { title: 'Импорт CSV' },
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
      name="download"
      :size="16"
    />Импорт CSV
  </h-button>
</template>
