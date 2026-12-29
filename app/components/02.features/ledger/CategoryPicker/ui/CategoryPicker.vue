<script setup lang="ts">
import type { PickerProps } from '../model'
import { uncategorizedFilter, usePicker } from '../model'

const props = defineProps<PickerProps>()
const model = defineModel<string>({ required: true })
const {
  group,
  query,
  parent,
  rows,
  archived,
  icon,
  path,
  byId,
} = usePicker(props)
const current = computed(() => byId.value.get(model.value))
const selectedLabel = computed(() => {
  if (current.value)
    return path(current.value)

  if (props.includeUncategorized && model.value === uncategorizedFilter)
    return 'Без категории'

  return props.type ? props.allowEmpty ? 'Без категории' : 'Выбрать' : 'Все категории'
})
const isUncategorized = computed(() => props.includeUncategorized && model.value === uncategorizedFilter)
const rootLabel = computed(() => {
  if (parent.value)
    return props.type ? 'Без подкатегории' : 'Вся группа'

  return props.type && props.allowEmpty ? 'Без категории' : 'Все категории'
})
const showUncategorized = computed(() => props.includeUncategorized && !parent.value && 'без категории'.includes(query.value.trim().toLowerCase()))
const id = useId()
const trigger = ref<HTMLButtonElement>()
const menu = ref<HTMLElement>()
const search = ref<HTMLInputElement>()
const list = ref<HTMLElement>()
const open = ref(false)

function position() {
  const panel = menu.value

  if (!panel || !trigger.value)
    return

  const rect = trigger.value.getBoundingClientRect()
  const viewport = window.visualViewport
  const start = viewport?.offsetTop ?? 0
  const end = start + (viewport?.height ?? window.innerHeight)
  const above = rect.top - start
  const below = end - rect.bottom
  const height = Math.min(end - start - 8, Math.max(120, Math.min(374, Math.max(above, below) - 14)))
  const desired = above > below ? rect.top - height - 6 : rect.bottom + 6
  const width = Math.min(window.innerWidth - 16, Math.max(230, rect.width))
  const left = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8))
  panel.style.width = `${width}px`
  panel.style.left = `${left}px`
  panel.style.height = `${height}px`
  panel.style.top = `${Math.max(start + 4, Math.min(desired, end - height - 4))}px`
}
function cleanup() {
  window.removeEventListener('resize', position)
  window.removeEventListener(
    'scroll',
    position,
    true,
  )
  window.visualViewport?.removeEventListener('resize', position)
  window.visualViewport?.removeEventListener('scroll', position)
}
async function browse(id = '') {
  group.value = id
  query.value = ''
  await nextTick()
  search.value?.focus({ preventScroll: true })

  if (list.value)
    list.value.scrollTop = 0
}
function toggle() {
  open.value = !!menu.value?.matches(':popover-open')
  cleanup()

  if (open.value) {
    position()
    window.addEventListener('resize', position)
    window.addEventListener(
      'scroll',
      position,
      true,
    )
    window.visualViewport?.addEventListener('resize', position)
    window.visualViewport?.addEventListener('scroll', position)
    browse()
  }
}
onBeforeUnmount(cleanup)
function close() {
  menu.value?.hidePopover()
  trigger.value?.focus({ preventScroll: true })
}
function choose(value: string) {
  model.value = value
  close()
}
function move(step: number) {
  const buttons = Array.from(list.value?.querySelectorAll('button') ?? [])
  const i = buttons.findIndex(b => b === document.activeElement)

  if (i === -1 && step < 0)
    buttons.at(-1)?.focus()
  else (buttons[i + step] ?? search.value)?.focus()
}
</script>

<template>
  <div class="hui-field hui-select-field category-picker">
    <label :for="id">{{ label }}</label>
    <button
      :id="id"
      ref="trigger"
      type="button"
      class="hui-select"
      :popovertarget="`${id}-menu`"
      :aria-expanded="open"
      aria-haspopup="dialog"
      @keydown.down.prevent="menu?.showPopover()"
    >
      <h-icon
        :name="current ? icon(current) : 'folder'"
        :size="18"
      />
      <span
        class="hui-select__value"
        :class="{ 'is-placeholder': !current && !isUncategorized }"
        :title="current && path(current)"
      >
        {{ selectedLabel }}
      </span>
      <small v-if="current && archived(current)">Архив</small>
      <h-icon
        class="hui-select__chevron"
        name="chevron-down"
        :size="16"
      />
    </button>
    <div
      :id="`${id}-menu`"
      ref="menu"
      popover="auto"
      role="dialog"
      :aria-label="label"
      class="category-menu"
      @beforetoggle="position"
      @toggle="toggle"
      @keydown.esc.stop.prevent="close"
      @keydown.down.prevent="move(1)"
      @keydown.up.prevent="move(-1)"
    >
      <template v-if="open">
        <div class="category-search">
          <button
            v-if="parent"
            type="button"
            aria-label="Назад"
            @click="browse()"
          >
            <h-icon name="arrow-left" />
          </button>
          <h-icon
            v-else
            name="search"
            :size="18"
          />
          <input
            ref="search"
            v-model="query"
            type="search"
            aria-label="Поиск категорий"
            :placeholder="parent?.name || 'Поиск категорий'"
            @input="list?.scrollTo(0, 0)"
            @keydown.enter.prevent="list?.querySelector('button')?.click()"
          >
          <button
            type="button"
            aria-label="Закрыть выбор"
            @click="close"
          >
            <h-icon
              name="close"
              :size="16"
            />
          </button>
        </div>
        <div
          ref="list"
          class="category-list"
        >
          <button
            v-if="!query.trim() && (parent || !type || allowEmpty)"
            type="button"
            :aria-pressed="model === group"
            @click="choose(group)"
          >
            <h-icon
              :name="parent ? icon(parent) : 'folder'"
              :size="18"
            />
            <span>{{ rootLabel }}</span>
            <h-icon
              v-if="model === group"
              name="check"
              :size="16"
            />
          </button>
          <button
            v-if="showUncategorized"
            type="button"
            :aria-pressed="isUncategorized"
            @click="choose(uncategorizedFilter)"
          >
            <h-icon
              name="folder"
              :size="18"
            />
            <span>Без категории</span>
            <h-icon
              v-if="isUncategorized"
              name="check"
              :size="16"
            />
          </button>
          <button
            v-for="{ c, label: text, drill } in rows"
            :key="c.id"
            type="button"
            :aria-pressed="model === c.id || (drill && current?.parent === c.id)"
            @click="drill ? browse(c.id) : choose(c.id)"
          >
            <h-icon
              :name="icon(c)"
              :size="18"
            />
            <span>{{ text }}</span>
            <small v-if="archived(c)">Архив</small>
            <small v-else-if="!type && !c.parent">{{ c.type === 'income' ? 'Доход' : 'Расход' }}</small>
            <h-icon
              v-if="model === c.id || (drill && current?.parent === c.id)"
              name="check"
              :size="16"
            />
            <h-icon
              v-if="drill"
              name="chevron-right"
              :size="16"
            />
          </button>
          <div
            v-if="!rows.length"
            class="hui-select__empty"
            role="status"
          >
            Ничего не найдено
          </div>
        </div>
      </template>
    </div>
  </div>
</template>

<style lang="scss" src="./style.scss" />
