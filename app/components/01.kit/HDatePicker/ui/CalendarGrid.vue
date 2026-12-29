<script setup lang="ts">
import type { Limits } from '../model'
import {
  display,
  iso,
  keyboardStep,
  lengthOfMonth,
  months,
  parts,
  valid,
  weekday,
  weekdays,
} from '../model'

const props = defineProps<{
  cursor: string
  today: string
  selected: string
  choosing: boolean
  limits: Limits
}>()

const emit = defineEmits<{
  move: [days: number, months: number]
  choose: [date: string]
}>()

const current = computed(() => parts(props.cursor))
const days = computed(() => {
  const { year, month } = current.value

  return Array.from({
    length: lengthOfMonth(year, month),
  }, (_, i) => iso(
    year,
    month,
    i + 1,
  ))
})

function available(month: number) {
  const year = current.value.year
  const { min, max } = props.limits

  return (!max || iso(
    year,
    month,
    1,
  ) <= max)
  && (!min || iso(
    year,
    month,
    lengthOfMonth(year, month),
  ) >= min)
}

function navigate(event: KeyboardEvent) {
  const step = keyboardStep(
    props.cursor,
    event.key,
    event.shiftKey,
  )

  if (!step)
    return

  emit('move', ...step)
  event.preventDefault()
}
</script>

<template>
  <div
    v-if="choosing"
    class="hui-date__months"
  >
    <button
      v-for="(name, index) in months"
      :key="name"
      type="button"
      :aria-pressed="index + 1 === current.month"
      :disabled="!available(index + 1)"
      @click="emit('move', 0, index + 1 - current.month)"
    >
      {{ name }}
    </button>
  </div>
  <div
    v-else
    class="hui-date__days"
    @keydown="navigate"
  >
    <span
      v-for="name in weekdays"
      :key="name"
    >
      {{ name }}
    </span>
    <button
      v-for="(date, index) in days"
      :key="date"
      type="button"
      :style="index === 0 ? { gridColumnStart: weekday(date) + 1 } : undefined"
      :tabindex="cursor === date ? 0 : -1"
      :aria-label="display(date)"
      :aria-current="date === today ? 'date' : undefined"
      :aria-pressed="date === selected"
      :disabled="!valid(date, limits)"
      @click="emit('choose', date)"
    >
      {{ index + 1 }}
    </button>
  </div>
</template>
