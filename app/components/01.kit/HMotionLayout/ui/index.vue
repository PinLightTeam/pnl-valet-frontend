<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { observeAnimatedHeight } from '../model/height'

const container = ref<HTMLElement>()
const content = ref<HTMLElement>()
let stop: (() => void) | undefined
onMounted(() => {
  if (container.value && content.value)
    stop = observeAnimatedHeight(container.value, content.value)
})
onBeforeUnmount(() => stop?.())
</script>

<template>
  <div
    ref="container"
    class="hui-motion-layout"
  >
    <div
      ref="content"
      class="hui-motion-layout__content"
    >
      <slot />
    </div>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
