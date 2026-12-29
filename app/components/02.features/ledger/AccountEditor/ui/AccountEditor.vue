<script setup lang="ts">
import type { useAccountEditor } from '../model'
import { put } from '~/components/00.shared/lib'

const props = defineProps<{ model: ReturnType<typeof useAccountEditor> }>()
const {
  draft,
  opening,
  limit,
  editing,
  confirming,
  commit,
  remove,
  submit,
  options,
  kinds,
  today,
  busy,
  error,
} = props.model
</script>

<template>
  <h-form
    v-if="draft"
    :error="error"
    @submit.prevent="commit"
  >
    <h-input
      v-model="draft.name"
      required
      label="Название"
      maxlength="120"
    />
    <h-select
      v-model="draft.kind"
      label="Тип счёта"
      :options="options(kinds)"
    />
    <h-input
      v-if="draft.kind === 'credit'"
      v-model="limit"
      format="decimal"
      required
      label="Кредитный лимит, ₽"
    />
    <h-input
      v-model="opening"
      :variant="draft.kind === 'credit' ? 'default' : 'amount'"
      format="decimal"
      :allow-negative="draft.kind !== 'credit'"
      :label="
        draft.kind === 'credit' ? 'Начальный долг, ₽' : 'Начальный остаток, ₽'
      "
      hint="Если неизвестен, оставьте пустым"
    />
    <h-date-picker
      v-model="draft.date"
      required
      :max="today()"
      label="Начало учёта (включительно)"
    />
    <template #actions>
      <h-button
        type="submit"
        :loading="busy"
      >
        Сохранить
      </h-button>
      <div
        v-if="editing"
        class="line"
      >
        <h-button
          variant="secondary"
          @click="
            submit((s) =>
              put(s.accounts, { ...draft!, archived: !draft!.archived }),
            )
          "
        >
          {{ draft.archived ? 'Вернуть' : 'В архив' }}
        </h-button>
        <h-button
          variant="danger"
          @click="confirming = true"
        >
          Удалить
        </h-button>
      </div>
      <div
        v-if="confirming"
        class="stack"
      >
        <p>Удалить счёт? Счета с историей можно убрать в архив.</p>
        <h-button
          variant="danger"
          @click="remove"
        >
          Подтвердить удаление
        </h-button>
        <h-button
          variant="ghost"
          @click="confirming = false"
        >
          Отмена
        </h-button>
      </div>
    </template>
  </h-form>
</template>
