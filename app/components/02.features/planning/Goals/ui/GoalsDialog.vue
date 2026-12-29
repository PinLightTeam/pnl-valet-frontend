<script setup lang="ts">
import type { useGoals } from '../model'

const props = defineProps<{ model: ReturnType<typeof useGoals> }>()
const {
  savings,
  draft,
  amount,
  commit,
  error,
  choices,
} = props.model
</script>

<template>
  <form
    v-if="draft"
    class="stack"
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
      format="decimal"
      required
      label="Сумма, ₽"
    />
    <small>Распределение внутри счёта не меняет его баланс.</small>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
    <h-button type="submit">
      {{
        draft.target ? 'Отложить' : 'Создать'
      }}
    </h-button>
    <h-button
      v-if="draft.target"
      variant="secondary"
      @click="commit(-1)"
    >
      Освободить
    </h-button>
  </form>
</template>
