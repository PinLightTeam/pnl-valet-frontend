<script setup lang="ts">
defineProps<{
  title: string
  description: string
  label?: string
  compact?: boolean
}>()
</script>

<template>
  <div
    class="page-title"
    :class="{ 'page-title--compact': compact }"
  >
    <div>
      <p
        v-if="!compact"
        class="eyebrow"
      >
        ЛИЧНЫЕ ФИНАНСЫ
      </p>
      <h1 :aria-label="label">
        {{ title }}
      </h1>
      <p v-if="!compact">
        {{ description }}
      </p>
    </div>
    <slot />
  </div>
</template>

<style lang="scss" scoped src="./page-title.scss" />
