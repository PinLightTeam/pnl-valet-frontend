<script setup lang="ts">
import { ref } from 'vue'
import { HButton, HCard, HDialog, HIcon } from '~/ui'
import { useBackup } from '../model'

const picker = ref<HTMLInputElement>()
const {
  fileName,
  previewError,
  copy,
  open,
  download,
  preview,
  restore,
  busy,
  error,
} = useBackup()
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
      {{ fileName }} — {{ previewError }}
    </p>
    <h-dialog
      v-model="open"
      title="Заменить все данные?"
    >
      <div
        v-if="copy"
        class="stack"
      >
        <p>
          <strong class="backup__file">{{ fileName }}</strong>
          Счетов — {{ copy.accounts.length }},
          операций — {{ copy.operations.length }},
          целей — {{ copy.goals.length }},
          планов — {{ copy.plans.length }}.
        </p>
        <p>Перед заменой текущая копия будет скачана и сохранена в браузере.</p>
        <p
          v-if="error"
          role="alert"
        >
          {{ error }}
        </p>
        <h-button
          variant="danger"
          :loading="busy"
          @click="restore"
        >
          Заменить данные
        </h-button>
      </div>
    </h-dialog>
  </h-card>
</template>

<style lang="scss" src="./style.scss" />
