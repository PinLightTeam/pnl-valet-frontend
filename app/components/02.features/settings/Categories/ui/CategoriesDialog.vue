<script setup lang="ts">
import type { useCategories } from '../model'
import CategoryRemoval from './CategoryRemoval.vue'

const props = defineProps<{ model: ReturnType<typeof useCategories> }>()
const {
  removal,
  confirmRemoval,
  remove,
  draft,
  editing,
  save,
  options,
  error,
  book,
  choices,
} = props.model
</script>

<template>
  <category-removal
    v-if="removal"
    :removal="removal"
    @archive="save(true)"
    @cancel="removal = undefined"
    @remove="remove"
  />
  <form
    v-else-if="draft"
    class="stack"
    @submit.prevent="save()"
  >
    <h-input
      v-model="draft.name"
      label="Название"
      required
      maxlength="120"
    />
    <template v-if="!editing">
      <h-select
        v-model="draft.type"
        label="Тип"
        :options="options({ income: 'Доход', expense: 'Расход' })"
        @update:model-value="draft.parent = ''"
      />
      <h-select
        v-model="draft.parent"
        label="Родительская категория"
        :options="[
          { value: '', label: 'Нет' },
          ...choices(
            book.categories.filter(
              (c) => !c.parent && !c.archived && c.type === draft!.type,
            ),
          ),
        ]"
      />
    </template>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
    <h-button type="submit">
      Сохранить
    </h-button>
    <h-button
      v-if="editing"
      variant="secondary"
      @click="save(true)"
    >
      {{ draft.archived ? 'Вернуть' : 'В архив' }}
    </h-button>
    <template v-if="editing">
      <small>Перед удалением можно проверить связанные операции и подкатегории.</small>
      <h-button
        variant="danger"
        @click="confirmRemoval"
      >
        Удалить
      </h-button>
    </template>
  </form>
</template>

<style lang="scss" scoped src="./style.scss" />
