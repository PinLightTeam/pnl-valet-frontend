<script setup lang="ts">
import type { SelectOption } from '../model/types'

const props = defineProps<{
  id: string
  labelId: string
  options: SelectOption[]
  selectedValue: string
  selectedValues: string[]
  multiple: boolean
  searchable: boolean
  query: string
  active: number
  floating: boolean
  above: boolean
}>()

const emit = defineEmits<{
  'activate': [index: number]
  'choose': [index: number]
  'update:query': [value: string]
  'searchKeydown': [event: KeyboardEvent]
}>()

function selected(value: string) {
  return props.multiple ? props.selectedValues.includes(value) : props.selectedValue === value
}

const element = ref<HTMLElement>()
defineExpose({ element })
</script>

<template>
  <div
    ref="element"
    popover="manual"
    class="hui-select__menu"
    :class="{ 'is-floating': floating, 'is-above': above }"
  >
    <input
      v-if="searchable"
      type="search"
      aria-label="Поиск"
      placeholder="Поиск по списку"
      class="hui-select__search"
      :value="query"
      @input="emit('update:query', ($event.target as HTMLInputElement).value)"
      @keydown="emit('searchKeydown', $event)"
    >
    <div
      :id="id"
      role="listbox"
      :aria-labelledby="labelId"
      :aria-multiselectable="multiple || undefined"
    >
      <div
        v-for="(option, i) in options"
        :id="`${id}-${i}`"
        :key="option.value"
        class="hui-select__option"
        :class="{ 'is-active': active === i }"
        role="option"
        :aria-selected="selected(option.value)"
        :aria-disabled="option.disabled || undefined"
        @mousedown.prevent
        @pointermove="!option.disabled && emit('activate', i)"
        @click="emit('choose', i)"
      >
        <span>{{ option.label }}</span>
        <h-icon
          v-if="selected(option.value)"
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
  </div>
</template>
