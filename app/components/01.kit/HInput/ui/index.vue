<script setup lang="ts">
import type { NumericFormat } from '../model/decimal'
import { formatDecimal } from '../model/decimal'
import { useNumericEditing } from '../model/numeric'
import { useTypingAnimation } from '../model/typing'

defineOptions({ inheritAttrs: false })
const props = defineProps<{ label: string, hint?: string, error?: string, type?: 'text' | 'number' | 'search' | 'email', format?: NumericFormat, allowNegative?: boolean, variant?: 'default' | 'amount' }>()
const model = defineModel<string>({ required: true })
const id = useId()
const numericFormat = computed(() => props.format ?? (props.type === 'number' ? 'integer' : undefined))
const display = computed(() => numericFormat.value ? formatDecimal(model.value) : model.value)
const inputMode = computed(() => numericFormat.value === 'integer' ? 'numeric' : numericFormat.value === 'decimal' ? 'decimal' : props.type === 'email' ? 'email' : undefined)
const { beforeInput, inputValue } = useNumericEditing()
const { typing, animate, stop, finish } = useTypingAnimation()
watch(display, (value) => {
  if (typing.value && typing.value.value !== value)
    stop()
})

function onSelection(event: Event) {
  const input = event.target as HTMLInputElement

  if (input.selectionStart !== input.selectionEnd)
    stop()
}

function onBeforeInput(event: InputEvent) {
  stop()
  const format = numericFormat.value

  if (!format)
    return

  const input = event.target as HTMLInputElement
  const raw = beforeInput(
    input,
    event,
    format,
    !!props.allowNegative,
  )

  if (raw !== undefined)
    model.value = raw
}

function onInput(event: Event) {
  const previous = display.value
  const input = event.target as HTMLInputElement
  const format = numericFormat.value
  const raw = format
    ? inputValue(
        input,
        previous,
        format,
        !!props.allowNegative,
      )
    : input.value

  if (raw === undefined) {
    stop()

    return
  }

  model.value = raw
  animate(
    input,
    event as InputEvent,
    previous,
  )
}
</script>

<template>
  <div class="hui-field hui-input-field">
    <label :for="id">{{ label }}</label>
    <div class="hui-input-wrap">
      <input
        v-bind="$attrs"
        :id="id"
        :value="display"
        class="hui-input"
        :class="{ 'hui-input--typing': typing, 'hui-input--amount': variant === 'amount' }"
        :type="numericFormat ? 'text' : (type || 'text')"
        :inputmode="inputMode"
        :aria-invalid="!!error"
        :aria-describedby="error || hint ? `${id}-hint` : undefined"
        @beforeinput="onBeforeInput"
        @input="onInput"
        @blur="stop"
        @select="onSelection"
        @scroll="stop"
        @pointerdown="stop"
        @compositionstart="stop"
      >
      <span
        v-if="typing"
        class="hui-input-typing"
        :style="typing.style"
        aria-hidden="true"
      >
        <span class="hui-input-typing__text">
          <span v-text="typing.before" />
          <span
            :key="typing.id"
            class="hui-input-typing__character"
            @animationend="finish(typing.id)"
            v-text="typing.added"
          />
          <span v-text="typing.after" />
        </span>
      </span>
    </div>
    <small
      v-if="error || hint"
      :id="`${id}-hint`"
      :data-error="!!error"
    >
      {{ error || hint }}
    </small>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
