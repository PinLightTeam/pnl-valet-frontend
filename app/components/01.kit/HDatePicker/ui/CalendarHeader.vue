<script setup lang="ts">
import { months } from '../model'

defineProps<{
  month: number
  choosing: boolean
  previousDisabled: boolean
  nextDisabled: boolean
}>()

const emit = defineEmits<{
  previous: []
  next: []
  toggle: []
  yearCommit: [event: Event]
  yearConfirm: [event: KeyboardEvent]
}>()

const yearText = defineModel<string>('yearText', { required: true })

function onYearInput(event: Event) {
  const input = event.target as HTMLInputElement

  if (/^\d{0,4}$/.test(input.value))
    yearText.value = input.value
  else
    input.value = yearText.value
}
</script>

<template>
  <div class="hui-date__head">
    <button
      type="button"
      aria-label="Предыдущий месяц"
      :disabled="previousDisabled"
      @click="emit('previous')"
    >
      <h-icon
        name="chevron-left"
        :size="16"
      />
    </button>
    <button
      type="button"
      aria-live="polite"
      :aria-expanded="choosing"
      @click="emit('toggle')"
    >
      {{ months[month - 1] }} <h-icon
        name="chevron-down"
        :size="14"
      />
    </button>
    <input
      :value="yearText"
      aria-label="Год"
      maxlength="4"
      inputmode="numeric"
      @input="onYearInput"
      @focus="($event.target as HTMLInputElement).select()"
      @blur="emit('yearCommit', $event)"
      @keydown.enter.prevent="emit('yearConfirm', $event)"
    >
    <button
      type="button"
      aria-label="Следующий месяц"
      :disabled="nextDisabled"
      @click="emit('next')"
    >
      <h-icon
        name="chevron-right"
        :size="16"
      />
    </button>
  </div>
</template>
