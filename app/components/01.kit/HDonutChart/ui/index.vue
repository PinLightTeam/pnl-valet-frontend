<script setup lang="ts">
import type { DonutItem } from '../model/segments'
import { computed } from 'vue'
import { useDonutMotion } from '../model/motion'
import { normalizedShares, pathsForShares } from '../model/segments'

const props = withDefaults(defineProps<{
  items: readonly DonutItem[]
  label: string
  activeId?: string | null
  level?: string
}>(), {
  level: 'default',
  activeId: null,
})

const emit = defineEmits<{
  select: [id: string]
  highlight: [id: string | null]
}>()

const {
  shares,
  ghost,
  ghostOpacity,
  moving,
} = useDonutMotion(
  () => props.items,
  () => props.level,
)

const segments = computed(() => pathsForShares(shares.value))
const ghosts = computed(() => pathsForShares(ghost.value))
const targetShares = computed(() => new Map(normalizedShares(props.items).map(item => [item.id, item.share])))

const interactive = (id: string) => (targetShares.value.get(id) ?? 0) > 0
const ariaLabel = (id: string, label: string) => `${label}: ${Math.round((targetShares.value.get(id) ?? 0) * 1000) / 10}%`
</script>

<template>
  <div
    class="hui-donut"
    :data-moving="moving"
  >
    <svg
      viewBox="0 0 320 320"
      role="group"
      :aria-label="label"
    >
      <circle
        cx="160"
        cy="160"
        r="125"
        fill="none"
        stroke="var(--hui-surface)"
        stroke-width="42"
      />
      <g
        aria-hidden="true"
        pointer-events="none"
        :opacity="ghostOpacity"
      >
        <path
          v-for="segment in ghosts"
          :key="segment.id"
          :d="segment.path"
          :fill="segment.color"
        />
      </g>
      <path
        v-for="segment in segments"
        :key="segment.id"
        class="hui-donut__segment"
        :class="{ 'is-dimmed': activeId && activeId !== segment.id }"
        :d="segment.path"
        :fill="segment.color"
        :aria-label="ariaLabel(segment.id, segment.label)"
        :aria-hidden="!interactive(segment.id) || undefined"
        :role="interactive(segment.id) ? 'button' : undefined"
        :tabindex="interactive(segment.id) ? 0 : -1"
        :style="{ pointerEvents: interactive(segment.id) ? undefined : 'none' }"
        @pointerenter="emit('highlight', segment.id)"
        @pointerleave="emit('highlight', null)"
        @focus="emit('highlight', segment.id)"
        @blur="emit('highlight', null)"
        @click="emit('select', segment.id)"
        @keydown.enter.prevent="emit('select', segment.id)"
        @keydown.space.prevent="emit('select', segment.id)"
      />
    </svg>
    <div class="hui-donut__center">
      <slot />
    </div>
  </div>
</template>

<style lang="scss" src="./style.scss" />
