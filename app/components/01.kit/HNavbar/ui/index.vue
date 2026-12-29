<script setup lang="ts">
interface NavItem {
  id: string
  label: string
}

const props = withDefaults(defineProps<{
  items: NavItem[]
  secondary?: NavItem[]
  label?: string
  logoLabel?: string
}>(), {
  secondary: () => [],
  label: 'Основная навигация',
  logoLabel: 'На главную',
})
const emit = defineEmits<{ logo: [] }>()
const model = defineModel<string>({ required: true })
const bar = ref<HTMLElement>()
const dragPosition = ref<number | null>(null)
const activeIndex = computed(() => props.items.findIndex(item => item.id === model.value))
const highlightedIndex = computed(() => dragPosition.value === null ? activeIndex.value : Math.round(dragPosition.value))
let pointer: { id: number, startX: number, startPosition: number } | null = null

function positionAt(x: number) {
  const element = bar.value

  if (!element || !props.items.length)
    return 0

  const rect = element.getBoundingClientRect()
  const padding = 5
  const cell = (element.clientWidth - padding * 2) / props.items.length

  return Math.max(0, Math.min(props.items.length - 1, (x - rect.left - element.clientLeft - padding) / cell - 0.5))
}

function onPointerDown(event: PointerEvent) {
  const el = bar.value

  if (!el || pointer || event.button !== 0 || !event.isPrimary || !window.matchMedia('(max-width: 560px)').matches)
    return

  if (!props.items.length)
    return

  pointer = { id: event.pointerId, startX: event.clientX, startPosition: positionAt(event.clientX) }
  el.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (pointer?.id !== event.pointerId)
    return

  if (dragPosition.value === null && Math.abs(event.clientX - pointer.startX) < 6)
    return

  dragPosition.value = positionAt(event.clientX)
}

function resetPointer() {
  pointer = null
  dragPosition.value = null
}

function onPointerUp(event: PointerEvent) {
  if (pointer?.id !== event.pointerId)
    return

  const index = Math.round(dragPosition.value === null ? pointer.startPosition : positionAt(event.clientX))
  const item = props.items[index]
  resetPointer()

  if (item)
    model.value = item.id
}
</script>

<template>
  <div class="hui-navbar">
    <button
      v-if="$slots.logo"
      class="hui-navbar__logo"
      type="button"
      :aria-label="logoLabel"
      :title="logoLabel"
      @click="emit('logo')"
    >
      <slot name="logo" />
    </button>
    <nav
      ref="bar"
      class="hui-navbar__main"
      :class="{ 'is-dragging': dragPosition !== null }"
      :aria-label="label"
      :style="{ '--hui-nav-count': Math.max(items.length, 1), '--hui-nav-position': dragPosition ?? Math.max(activeIndex, 0) }"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="resetPointer"
      @lostpointercapture="resetPointer"
    >
      <span
        class="hui-navbar__indicator"
        :class="{ 'is-hidden': highlightedIndex < 0 }"
        aria-hidden="true"
      />
      <button
        v-for="(item, index) in items"
        :key="item.id"
        type="button"
        class="hui-navbar__item"
        :class="{ 'is-active': highlightedIndex === index }"
        :title="item.label"
        :aria-label="item.label"
        :aria-current="model === item.id ? 'page' : undefined"
        @click="model = item.id"
      >
        <span class="hui-navbar__icon">
          <slot
            name="icon"
            :item="item"
          />
        </span>
        <span class="hui-navbar__label">{{ item.label }}</span>
      </button>
    </nav>
    <nav
      v-if="secondary.length"
      class="hui-navbar__secondary"
      aria-label="Дополнительная навигация"
    >
      <button
        v-for="item in secondary"
        :key="item.id"
        type="button"
        class="hui-navbar__item"
        :class="{ 'is-active': model === item.id }"
        :title="item.label"
        :aria-label="item.label"
        :aria-current="model === item.id ? 'page' : undefined"
        @click="model = item.id"
      >
        <span class="hui-navbar__icon">
          <slot
            name="icon"
            :item="item"
          />
        </span>
        <span class="hui-navbar__label">{{ item.label }}</span>
      </button>
    </nav>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
