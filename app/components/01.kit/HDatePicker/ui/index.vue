<script setup lang="ts">
import type { Limits } from '../model'
import {
  clamp,
  display,
  localDay,
  parts,
  shift,
  valid,
} from '../model'
import CalendarGrid from './CalendarGrid.vue'
import CalendarHeader from './CalendarHeader.vue'
import { positionPopover } from './position'

const props = defineProps<Limits & { label: string, disabled?: boolean }>()
const model = defineModel<string>({ required: true })
const id = useId()
const trigger = ref<HTMLButtonElement>()
const validation = ref<HTMLInputElement>()
const panel = ref<HTMLElement>()
const open = ref(false)
const invalid = ref(false)
const today = ref(localDay())
const cursor = ref(today.value)
const current = computed(() => parts(cursor.value))
const choosing = ref(false)
const yearText = ref('')

watchEffect(() => {
  const ok = valid(model.value, props)
  validation.value?.setCustomValidity(ok ? '' : 'Выберите допустимую дату')

  if (ok)
    invalid.value = false
})

function position() {
  positionPopover(panel.value, trigger.value)
}

function outside(event: Event) {
  if (event.type === 'focusin' && event.target === trigger.value?.closest('dialog'))
    return

  if (!event.composedPath().includes(panel.value!)
    && !event.composedPath().includes(trigger.value!)) {
    close()
  }
}

function escape(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    close(true)
  }
}

function close(restore = false) {
  if (!open.value)
    return

  open.value = false
  document.removeEventListener(
    'pointerdown',
    outside,
    true,
  )
  document.removeEventListener(
    'focusin',
    outside,
    true,
  )
  document.removeEventListener(
    'keydown',
    escape,
    true,
  )
  window.removeEventListener('resize', position)
  window.visualViewport?.removeEventListener('resize', position)
  window.visualViewport?.removeEventListener('scroll', position)
  window.removeEventListener(
    'scroll',
    position,
    true,
  )

  if (panel.value?.matches(':popover-open'))
    panel.value.hidePopover()

  if (restore)
    trigger.value?.focus({ preventScroll: true })
}

async function focusDay() {
  await nextTick()
  panel.value?.querySelector<HTMLButtonElement>('[tabindex="0"]')?.focus({ preventScroll: true })
}

async function show() {
  if (open.value || props.disabled)
    return

  today.value = localDay()
  cursor.value = clamp(valid(model.value, props) && model.value ? model.value : today.value, props)
  yearText.value = String(current.value.year)
  choosing.value = false
  open.value = true
  await nextTick()

  if (!open.value || !panel.value)
    return

  panel.value.showPopover()
  position()
  document.addEventListener(
    'pointerdown',
    outside,
    true,
  )
  document.addEventListener(
    'focusin',
    outside,
    true,
  )
  document.addEventListener(
    'keydown',
    escape,
    true,
  )
  window.addEventListener('resize', position)
  window.visualViewport?.addEventListener('resize', position)
  window.visualViewport?.addEventListener('scroll', position)
  window.addEventListener(
    'scroll',
    position,
    true,
  )
  await focusDay()
}

function choose(value: string) {
  if (valid(value, props)) {
    model.value = value
    close(true)
  }
}

function move(days: number, months = 0) {
  cursor.value = shift(
    cursor.value,
    days,
    months,
    props,
  )
  yearText.value = String(current.value.year)
  choosing.value = false
  void focusDay()
}

function setYear(event: Event) {
  const input = event.target as HTMLInputElement

  if (/^\d{1,4}$/.test(input.value) && Number(input.value) > 0) {
    cursor.value = shift(
      cursor.value,
      0,
      (Number(input.value) - current.value.year) * 12,
      props,
    )
  }

  yearText.value = input.value = String(current.value.year)
}

function canMove(delta: number) {
  return shift(
    cursor.value,
    0,
    delta,
    props,
  ).slice(0, 7) !== cursor.value.slice(0, 7)
}

watch(() => props.disabled, () => close())
onBeforeUnmount(() => close())
</script>

<template>
  <div class="hui-date">
    <label :for="id">{{ label }}</label>
    <button
      :id="id"
      ref="trigger"
      class="hui-date__trigger"
      type="button"
      :disabled="disabled"
      aria-haspopup="dialog"
      :aria-expanded="open"
      :aria-controls="open ? `${id}-panel` : undefined"
      :aria-invalid="invalid"
      :aria-describedby="`${id}-value`"
      @click="open ? close(true) : show()"
      @keydown.down.prevent="show"
    >
      <span
        :id="`${id}-value`"
        :class="{ 'is-empty': !model }"
      >
        {{ display(model) || 'ДД.ММ.ГГГГ' }}
        <span
          v-if="required"
          class="hui-date__hidden"
        >
          Обязательное поле
        </span>
      </span>
      <h-icon
        name="calendar"
        :size="18"
      />
    </button>
    <input
      ref="validation"
      class="hui-date__hidden"
      tabindex="-1"
      aria-hidden="true"
      :disabled="disabled"
      :required="required"
      :value="model"
      @invalid.prevent="invalid = true; show()"
    >
    <small
      v-if="invalid"
      role="alert"
      data-error="true"
    >
      Выберите допустимую дату
    </small>
    <div
      v-if="open"
      :id="`${id}-panel`"
      ref="panel"
      class="hui-date__panel"
      role="dialog"
      :aria-label="label"
      popover="manual"
    >
      <calendar-header
        v-model:year-text="yearText"
        :month="current.month"
        :choosing="choosing"
        :previous-disabled="!canMove(-1)"
        :next-disabled="!canMove(1)"
        @previous="move(0, -1)"
        @next="move(0, 1)"
        @toggle="choosing = !choosing"
        @year-commit="setYear"
        @year-confirm="setYear($event); move(0)"
      />
      <calendar-grid
        :cursor="cursor"
        :today="today"
        :selected="model"
        :choosing="choosing"
        :limits="props"
        @move="move"
        @choose="choose"
      />
      <div class="hui-date__foot">
        <button
          type="button"
          :disabled="!valid(today, props)"
          @click="choose(today)"
        >
          Сегодня
        </button>
        <button
          v-if="!required"
          type="button"
          @click="choose('')"
        >
          Очистить
        </button>
      </div>
    </div>
  </div>
</template>

<style lang="scss" src="./style.scss" />
