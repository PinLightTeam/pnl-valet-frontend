<script setup lang="ts">
defineProps<{ label: string, disabled?: boolean }>()
const model = defineModel<boolean>({ required: true })
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="model"
    :disabled="disabled"
    class="hui-toggle"
    @click="model = !model"
  >
    <span
      class="hui-toggle-track"
      aria-hidden="true"
    />
    <span>{{ label }}</span>
  </button>
</template>

<style lang="scss" src="./style.scss"></style>
