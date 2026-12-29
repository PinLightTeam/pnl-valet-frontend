<script setup lang="ts">
import type { SelectOption } from '../model/types'

defineProps<{
  id: string
  labelId: string
  options: SelectOption[]
  selectedValue: string
  active: number
  floating: boolean
  above: boolean
}>()

const emit = defineEmits<{
  activate: [index: number]
  choose: [index: number]
}>()

const element = ref<HTMLElement>()
defineExpose({ element })
</script>

<template>
  <div
    :id="id"
    ref="element"
    role="listbox"
    popover="manual"
    :aria-labelledby="labelId"
    class="hui-select__menu"
    :class="{ 'is-floating': floating, 'is-above': above }"
    @mousedown.prevent
  >
    <div
      v-for="(option, i) in options"
      :id="`${id}-${i}`"
      :key="option.value"
      class="hui-select__option"
      :class="{ 'is-active': active === i }"
      role="option"
      :aria-selected="selectedValue === option.value"
      :aria-disabled="option.disabled || undefined"
      @pointermove="!option.disabled && emit('activate', i)"
      @click="emit('choose', i)"
    >
      <span>{{ option.label }}</span>
      <h-icon
        v-if="selectedValue === option.value"
        name="check"
        :size="16"
      />
    </div>
    <div
      v-if="!options.length"
      class="hui-select__empty"
    >
      Нет вариантов
    </div>
  </div>
</template>
