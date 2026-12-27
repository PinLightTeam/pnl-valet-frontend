<script setup lang="ts">
import { computed, useId } from 'vue'
import { formatDecimal, normalizeDecimal, positionForRawOffset } from '../model/decimal'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label: string, hint?: string, error?: string, type?: 'text' | 'number' | 'search' | 'email', format?: 'decimal' }>()
const model = defineModel<string>({ required: true })
const id = useId()
const display = computed(() => props.format === 'decimal' ? formatDecimal(model.value) : model.value)

function onBeforeInput(event: InputEvent) {
  if (props.format !== 'decimal')
    return
  const input = event.target as HTMLInputElement
  const start = input.selectionStart
  if (start === null || start !== input.selectionEnd)
    return
  const backwards = event.inputType === 'deleteContentBackward' && input.value[start - 1] === ' '
  const forwards = event.inputType === 'deleteContentForward' && input.value[start] === ' '
  if (!backwards && !forwards)
    return
  event.preventDefault()
  const raw = normalizeDecimal(input.value)
  const offset = normalizeDecimal(input.value.slice(0, start)).length
  const removal = backwards ? offset - 1 : offset
  const next = raw.slice(0, removal) + raw.slice(removal + 1)
  input.value = formatDecimal(next)
  model.value = next
  const caret = positionForRawOffset(input.value, removal)
  input.setSelectionRange(caret, caret)
}

function onInput(event: Event) {
  const input = event.target as HTMLInputElement
  if (props.format !== 'decimal') {
    model.value = input.value
    return
  }
  const rawOffset = normalizeDecimal(input.value.slice(0, input.selectionStart ?? input.value.length)).length
  const raw = normalizeDecimal(input.value)
  const formatted = formatDecimal(raw)
  if (input.value !== formatted) {
    input.value = formatted
    const position = positionForRawOffset(formatted, rawOffset)
    input.setSelectionRange(position, position)
  }
  model.value = raw
}
</script>

<template>
  <div class="hui-field hui-input-field">
    <label :for="id">{{ label }}</label>
    <input
      v-bind="$attrs"
      :id="id"
      :value="display"
      class="hui-input"
      :type="format === 'decimal' ? 'text' : (type || 'text')"
      :inputmode="format === 'decimal' ? 'decimal' : undefined"
      :aria-invalid="!!error"
      :aria-describedby="error || hint ? `${id}-hint` : undefined"
      @beforeinput="onBeforeInput"
      @input="onInput"
    >
    <small
      v-if="error || hint"
      :id="`${id}-hint`"
      :data-error="!!error"
    >{{ error || hint }}</small>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
