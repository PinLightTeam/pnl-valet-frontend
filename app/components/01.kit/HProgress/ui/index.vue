<script setup lang="ts">
import { computed } from 'vue'

const props = defineProps<{ value: number, label: string, tone?: 'accent' | 'success' }>()
const percentage = computed(() => Math.min(100, Math.max(0, Number.isFinite(props.value) ? props.value : 0)))
</script>

<template>
  <div
    class="hui-progress"
    role="progressbar"
    :aria-label="label"
    :aria-valuenow="percentage"
    :aria-valuemin="0"
    :aria-valuemax="100"
    :data-tone="tone"
  >
    <div :style="{ width: `${percentage}%` }" />
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
