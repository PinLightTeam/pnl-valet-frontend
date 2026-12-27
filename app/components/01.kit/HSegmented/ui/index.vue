<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ label: string, options: { label: string, value: string }[] }>()
const model = defineModel<string>({ required: true })
const index = computed(() => props.options.findIndex(option => option.value === model.value))
</script>

<template>
  <div
    class="hui-segment-controls"
    role="group"
    :aria-label="label"
    :style="{ '--hui-segment-count': Math.max(options.length, 1), '--hui-segment-index': Math.max(index, 0) }"
  >
    <span
      class="hui-segment-controls__indicator"
      :class="{ 'is-hidden': index < 0 }"
      aria-hidden="true"
    />
    <button
      v-for="option in options"
      :key="option.value"
      type="button"
      :aria-pressed="model === option.value"
      @click="model = option.value"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
