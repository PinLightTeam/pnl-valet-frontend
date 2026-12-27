<script setup lang="ts">
withDefaults(defineProps<{ width?: string, height?: string }>(), { width: '100%', height: '16px' })
</script>

<template>
  <div
    class="hui-skeleton"
    aria-hidden="true"
    :style="{ width, height }"
  />
</template>

<style lang="scss" src="./style.scss"></style>
