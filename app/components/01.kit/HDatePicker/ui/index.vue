<script setup lang="ts">
import type { Limits } from '../model'
import {
  clamp,
  display,
  iso,
  lengthOfMonth,
  localDay,
  months,
  parts,
  shift,
  valid,
  weekday,
  weekdays,
} from '../model'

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
const days = computed(() => {
  const { year, month } = current.value
  return Array.from({
    length: lengthOfMonth(year, month),
  }, (_, i) => iso(year, month, i + 1))
})

watchEffect(() => {
  const ok = valid(model.value, props)
  validation.value?.setCustomValidity(ok ? '' : 'Выберите допустимую дату')
  if (ok)
    invalid.value = false
})

function position() {
  const menu = panel.value
  const button = trigger.value
  if (!menu || !button)
    return
  const rect = button.getBoundingClientRect()
  const height = menu.offsetHeight
  const below = rect.bottom + 6
  const above = rect.top - height - 6
  const top = below + height > window.innerHeight - 8 && rect.top > window.innerHeight - rect.bottom ? above : below
  menu.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - menu.offsetWidth - 8))}px`
  menu.style.top = `${Math.max(8, Math.min(top, window.innerHeight - height - 8))}px`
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
  document.removeEventListener('pointerdown', outside, true)
  document.removeEventListener('focusin', outside, true)
  document.removeEventListener('keydown', escape, true)
  window.removeEventListener('resize', position)
  window.removeEventListener('scroll', position, true)
  if (panel.value?.matches(':popover-open'))
    panel.value.hidePopover()
  if (restore)
    trigger.value?.focus({ preventScroll: true })
}

async function focusDay() {
  await nextTick()
  panel.value?.querySelector<HTMLButtonElement>(
    '[tabindex="0"]',
  )?.focus({ preventScroll: true })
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
  document.addEventListener('pointerdown', outside, true)
  document.addEventListener('focusin', outside, true)
  document.addEventListener('keydown', escape, true)
  window.addEventListener('resize', position)
  window.addEventListener('scroll', position, true)
  await focusDay()
}

function choose(value: string) {
  if (valid(value, props)) {
    model.value = value
    close(true)
  }
}

function move(days: number, months = 0) {
  cursor.value = shift(cursor.value, days, months, props)
  yearText.value = String(current.value.year)
  choosing.value = false
  void focusDay()
}

function onYearInput(event: Event) {
  const input = event.target as HTMLInputElement
  if (/^\d{0,4}$/.test(input.value))
    yearText.value = input.value
  else
    input.value = yearText.value
}

function setYear(event: Event) {
  const input = event.target as HTMLInputElement
  if (/^\d{1,4}$/.test(input.value) && Number(input.value) > 0)
    cursor.value = shift(cursor.value, 0, (Number(input.value) - current.value.year) * 12, props)
  yearText.value = input.value = String(current.value.year)
}

function canMove(delta: number) {
  return shift(cursor.value, 0, delta, props).slice(0, 7) !== cursor.value.slice(0, 7)
}

function available(month: number) {
  const year = current.value.year
  return (!props.max || iso(year, month, 1) <= props.max)
    && (!props.min || iso(year, month, lengthOfMonth(year, month)) >= props.min)
}

function navigate(event: KeyboardEvent) {
  const offset = weekday(cursor.value)
  const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -offset, End: 6 - offset }
  const step = steps[event.key]
  if (step !== undefined)
    move(step)
  else if (event.key === 'PageUp' || event.key === 'PageDown')
    move(0, (event.shiftKey ? 12 : 1) * (event.key === 'PageUp' ? -1 : 1))
  else
    return
  event.preventDefault()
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
      >{{ display(model) || 'ДД.ММ.ГГГГ' }}<span
        v-if="required"
        class="hui-date__hidden"
      > Обязательное поле</span></span>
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
    >Выберите допустимую дату</small>
    <div
      v-if="open"
      :id="`${id}-panel`"
      ref="panel"
      class="hui-date__panel"
      role="dialog"
      :aria-label="label"
      popover="manual"
    >
      <div class="hui-date__head">
        <button
          type="button"
          aria-label="Предыдущий месяц"
          :disabled="!canMove(-1)"
          @click="move(0, -1)"
        >
          <h-icon
            name="chevron-left"
            :size="16"
          />
        </button>
        <button
          type="button"
          aria-live="polite"
          :aria-expanded="choosing"
          @click="choosing = !choosing"
        >
          {{ months[current.month - 1] }} <h-icon
            name="chevron-down"
            :size="14"
          />
        </button>
        <input
          :value="yearText"
          aria-label="Год"
          maxlength="4"
          inputmode="numeric"
          @input="onYearInput"
          @focus="($event.target as HTMLInputElement).select()"
          @blur="setYear"
          @keydown.enter.prevent="setYear($event); move(0)"
        >
        <button
          type="button"
          aria-label="Следующий месяц"
          :disabled="!canMove(1)"
          @click="move(0, 1)"
        >
          <h-icon
            name="chevron-right"
            :size="16"
          />
        </button>
      </div>
      <div
        v-if="choosing"
        class="hui-date__months"
      >
        <button
          v-for="(name, index) in months"
          :key="name"
          type="button"
          :aria-pressed="index + 1 === current.month"
          :disabled="!available(index + 1)"
          @click="move(0, index + 1 - current.month)"
        >
          {{ name }}
        </button>
      </div>
      <div
        v-else
        class="hui-date__days"
        @keydown="navigate"
      >
        <span
          v-for="name in weekdays"
          :key="name"
        >{{ name }}</span>
        <button
          v-for="(date, index) in days"
          :key="date"
          type="button"
          :style="index === 0 ? { gridColumnStart: weekday(date) + 1 } : undefined"
          :tabindex="cursor === date ? 0 : -1"
          :aria-label="display(date)"
          :aria-current="date === today ? 'date' : undefined"
          :aria-pressed="date === model"
          :disabled="!valid(date, props)"
          @click="choose(date)"
        >
          {{ index + 1 }}
        </button>
      </div>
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
