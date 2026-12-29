<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useCategories } from '../model'
import CategoriesDialog from './CategoriesDialog.vue'

const model = useCategories()
const {
  options,
  type,
  query,
  search,
  groups,
  current,
  visibleChildren,
  select,
  inside,
} = model
function edit(...args: Parameters<typeof model.edit>) {
  model.edit(...args)
  openModelDialog(
    CategoriesDialog,
    model,
    { title: () => model.removal.value ? 'Удаление категории' : 'Категория' },
  )
}
</script>

<template>
  <h-card class="catalog">
    <div class="catalog__bar">
      <h2 class="actions">
        <h-icon name="grid" />Категории
      </h2>
      <h-button
        size="sm"
        variant="secondary"
        aria-label="Добавить категорию"
        @click="edit()"
      >
        <h-icon
          name="plus"
          :size="16"
        />Добавить
      </h-button>
    </div>
    <div
      class="catalog__body"
      :class="{ 'is-inside': inside && current }"
    >
      <div class="catalog__master">
        <h-input
          v-model="query"
          type="search"
          label="Поиск по всем категориям"
          placeholder="Например, продукты"
        />
        <h-segmented
          v-if="!search"
          v-model="type"
          label="Тип категории"
          :options="options({ expense: 'Расходы', income: 'Доходы' })"
        />
        <small
          v-else
          class="catalog__scope"
        >
          Результаты по расходам и доходам
        </small>
        <div
          :key="search || type"
          class="catalog__list"
        >
          <button
            v-for="{ root, icon, items, matches } in groups"
            :key="root.id"
            type="button"
            class="catalog__row"
            :aria-pressed="current?.root.id === root.id"
            @click="select(root)"
          >
            <h-icon
              :name="icon"
              :size="18"
            />
            <span>
              {{ root.name }}
              <small v-if="root.archived">Архив</small>
              <small v-if="search">
                {{ root.type === 'income' ? 'Доход' : 'Расход' }}
                {{ matches.length ? ` · ${matches[0]?.name}` : '' }}
              </small>
            </span>
            <small>{{ items.length }}</small>
            <h-icon
              name="chevron-right"
              :size="15"
            />
          </button>
          <p v-if="!groups.length">
            {{ search ? 'Ничего не найдено. Измените запрос.' : 'Категорий пока нет.' }}
          </p>
        </div>
      </div>
      <div
        v-if="current"
        class="catalog__detail"
      >
        <h-button
          class="catalog__back"
          variant="ghost"
          size="sm"
          @click="inside = false"
        >
          <h-icon
            name="arrow-left"
            :size="16"
          />Назад
        </h-button>
        <div class="catalog__bar">
          <h-icon :name="current.icon" />
          <strong>
            {{ current.root.name }}
            <small v-if="current.root.archived">Архив</small>
          </strong>
          <h-button
            icon
            size="sm"
            variant="secondary"
            aria-label="Изменить группу"
            title="Изменить группу"
            @click="edit(current.root)"
          >
            <h-icon
              name="edit"
              :size="16"
            />
          </h-button>
        </div>
        <small>Подкатегории · {{ current.items.length }}</small>
        <div
          :key="current.root.id + search"
          class="catalog__list"
        >
          <button
            v-for="c in visibleChildren"
            :key="c.id"
            type="button"
            class="catalog__row"
            @click="edit(c)"
          >
            <span>{{ c.name }}</span>
            <small v-if="c.archived">Архив</small>
            <h-icon
              name="edit"
              :size="15"
            />
          </button>
          <p v-if="!current.items.length">
            Подкатегорий пока нет
          </p>
        </div>
        <h-button
          v-if="!current.root.archived"
          size="sm"
          variant="secondary"
          @click="edit(undefined, current.root)"
        >
          <h-icon
            name="plus"
            :size="16"
          />
          Добавить подкатегорию
        </h-button>
      </div>
      <p
        v-else
        class="catalog__detail"
      >
        Выберите категорию, чтобы увидеть подкатегории
      </p>
    </div>
  </h-card>
</template>

<style lang="scss" src="./style.scss" />
