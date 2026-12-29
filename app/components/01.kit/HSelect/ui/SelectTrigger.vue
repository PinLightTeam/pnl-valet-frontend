<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{
  id: string
  labelId: string
  listId: string
  open: boolean
  disabled: boolean
  activeId: string | undefined
  selectedLabel: string | undefined
  placeholder: string
}>()

const emit = defineEmits<{
  click: [event: MouseEvent]
  keydown: [event: KeyboardEvent]
  blur: [event: FocusEvent]
}>()

const element = ref<HTMLButtonElement>()
defineExpose({ element })
</script>

<template>
  <button
    v-bind="$attrs"
    :id="id"
    ref="element"
    type="button"
    role="combobox"
    class="hui-select"
    :disabled="disabled"
    :aria-labelledby="labelId"
    :aria-expanded="open"
    :aria-controls="open ? listId : undefined"
    :aria-activedescendant="activeId"
    aria-haspopup="listbox"
    @click="emit('click', $event)"
    @keydown="emit('keydown', $event)"
    @blur="emit('blur', $event)"
  >
    <span
      class="hui-select__value"
      :class="{ 'is-placeholder': selectedLabel === undefined }"
    >
      {{ selectedLabel ?? placeholder }}
    </span>
    <h-icon
      class="hui-select__chevron"
      name="chevron-down"
      :size="16"
    />
  </button>
</template>
