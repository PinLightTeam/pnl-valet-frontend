<script setup lang="ts">
import type { useAddOperation } from '../model/add'
import ImportDialog from '../../CsvImport/ui/ImportDialog.vue'
import PhotoDialog from '../../PhotoImport/ui/PhotoDialog.vue'
import AddMethodPicker from './AddMethodPicker.vue'
import OperationEditor from './OperationEditor.vue'

const props = defineProps<{ model: ReturnType<typeof useAddOperation> }>()
const {
  method,
  manual,
  csv,
  photo,
  choose,
  saved,
} = props.model
</script>

<template>
  <div class="stack add-operation">
    <add-method-picker
      v-if="method === 'choose'"
      @choose="choose"
    />
    <template v-else>
      <h-button
        class="add-operation__back"
        variant="ghost"
        size="sm"
        @click="choose('choose')"
      >
        <h-icon
          name="arrow-left"
          :size="16"
        />Другой способ
      </h-button>
      <operation-editor
        v-if="method === 'manual'"
        :model="manual"
      />
      <import-dialog
        v-else-if="method === 'file'"
        :model="csv"
        :on-pdf="() => choose('pdf')"
        :on-saved="saved"
      />
      <photo-dialog
        v-else
        :model="method === 'pdf' ? model.pdf : photo"
        :on-saved="saved"
      />
    </template>
  </div>
</template>

<style lang="scss" scoped src="./add-operation.scss" />
