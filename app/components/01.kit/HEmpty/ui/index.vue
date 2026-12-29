<script setup lang="ts">
defineProps<{ title: string, description?: string }>()
</script>

<template>
  <div class="hui-empty">
    <slot name="icon" />
    <strong>{{ title }}</strong>
    <p v-if="description">
      {{ description }}
    </p>
    <slot />
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
