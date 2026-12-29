<script setup lang="ts">
withDefaults(defineProps<{
  tone?: 'neutral' | 'accent' | 'success' | 'warning' | 'danger'
}>(), {
  tone: 'neutral',
})
</script>

<template>
  <span
    class="hui-badge"
    :data-tone="tone"
  >
    <slot />
  </span>
</template>

<style lang="scss" src="./style.scss" />
