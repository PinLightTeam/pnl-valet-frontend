<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useBackup } from '../model'
import BackupDialog from './BackupDialog.vue'

const picker = ref<HTMLInputElement>()
const model = useBackup()
const { fileName, previewError, download } = model
async function preview(event: Event) {
  await model.preview(event)

  if (model.open.value) {
    openModelDialog(
      BackupDialog,
      model,
      { title: 'Заменить все данные?' },
    )
  }
}
</script>

<template>
  <h-card class="backup">
    <div class="backup__header">
      <h2>Резервная копия</h2>
      <div class="backup__actions">
        <h-button
          size="sm"
          @click="download"
        >
          <h-icon
            name="download"
            :size="16"
          />
          Скачать копию
        </h-button>
        <h-button
          size="sm"
          variant="secondary"
          aria-haspopup="dialog"
          @click="picker?.click()"
        >
          <h-icon
            name="upload"
            :size="16"
          />
          Восстановить
        </h-button>
        <input
          ref="picker"
          hidden
          type="file"
          accept=".json"
          @change="preview"
        >
      </div>
    </div>
    <p class="backup__note">
      Данные хранятся только в этом браузере. Копия в JSON не зашифрована.
    </p>
    <p
      v-if="previewError"
      class="backup__error"
      role="alert"
    >
      {{ fileName }}: {{ previewError }}
    </p>
  </h-card>
</template>

<style lang="scss" src="./style.scss" />
