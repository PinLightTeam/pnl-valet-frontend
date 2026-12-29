<script setup lang="ts">
import type { useBackup } from '../model'

const props = defineProps<{ model: ReturnType<typeof useBackup> }>()
const {
  fileName,
  copy,
  restore,
  busy,
  error,
} = props.model
</script>

<template>
  <div
    v-if="copy"
    class="stack"
  >
    <p>
      <strong class="backup__file">{{ fileName }}</strong>
      Счетов: {{ copy.accounts.length }},
      операций: {{ copy.operations.length }},
      целей: {{ copy.goals.length }},
      планов: {{ copy.plans.length }}.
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
</template>

<style lang="scss" scoped src="./style.scss" />
