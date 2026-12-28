<script setup lang="ts">
defineProps<{
  title: string
  description: string
  label?: string
}>()
</script>

<template>
  <div class="page-title">
    <div>
      <p class="eyebrow">
        ЛИЧНЫЕ ФИНАНСЫ
      </p>
      <h1 :aria-label="label">
        {{ title }}
      </h1>
      <p>{{ description }}</p>
    </div>
    <slot />
  </div>
</template>

<style lang="scss" scoped src="./page-title.scss" />
