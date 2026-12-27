<script setup lang="ts">
import { Icon } from '@iconify/vue'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { localIcon } from '../model/registry'

const props = withDefaults(defineProps<{ name: string, size?: number | string, animated?: boolean }>(), { size: 20 })
const reduced = ref(true)
let media: MediaQueryList | undefined
function updateMotion() {
  reduced.value = media?.matches ?? true
}
onMounted(() => {
  media = window.matchMedia('(prefers-reduced-motion: reduce)')
  updateMotion()
  media.addEventListener('change', updateMotion)
})
onBeforeUnmount(() => media?.removeEventListener('change', updateMotion))
const iconData = computed(() => {
  const name = props.name.replace(/^app:/, '')
  const prefix = props.animated && !reduced.value ? 'app' : 'app-static'
  return localIcon(prefix, name)
})
</script>

<template>
  <icon
    :icon="iconData"
    :width="size"
    :height="size"
    ssr
    aria-hidden="true"
  />
</template>

<style lang="scss" src="./style.scss"></style>
