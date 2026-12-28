<script setup lang="ts">
defineProps<{ animateSize?: boolean }>()
</script>

<template>
  <section class="hui-card">
    <h-motion-layout v-if="animateSize">
      <slot />
    </h-motion-layout>
    <slot v-else />
  </section>
</template>

<style lang="scss" src="./style.scss" />
