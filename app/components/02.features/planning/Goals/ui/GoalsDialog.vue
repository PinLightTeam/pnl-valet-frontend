<script setup lang="ts">
import type { useGoals } from '../model'

const props = defineProps<{ model: ReturnType<typeof useGoals> }>()
const {
  savings,
  draft,
  amount,
  canCommit,
  commit,
  error,
  choices,
} = props.model
</script>

<template>
  <h-form
    v-if="draft"
    :error="error"
    @submit.prevent="commit(1)"
  >
    <template v-if="!draft.target">
      <h-input
        v-model="draft.name"
        required
        label="Название"
      />
      <h-select
        v-model="draft.account"
        label="Счёт"
        :options="choices(savings)"
      />
      <h-date-picker
        v-model="draft.deadline"
        required
        label="Срок"
      />
    </template>
    <h-input
      v-model="amount"
      variant="amount"
      format="decimal"
      required
      label="Сумма, ₽"
    />
    <small>Распределение внутри счёта не меняет его баланс.</small>
    <template #actions>
      <h-button
        type="submit"
        :disabled="!canCommit"
      >
        {{
          draft.target ? 'Отложить' : 'Создать'
        }}
      </h-button>
      <h-button
        v-if="draft.target"
        variant="secondary"
        :disabled="!canCommit"
        @click="commit(-1)"
      >
        Освободить
      </h-button>
    </template>
  </h-form>
</template>
