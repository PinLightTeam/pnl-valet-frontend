<script setup lang="ts">
import type { useBudget } from '../model'
import { cents, put } from '~/components/00.shared/lib'

const props = defineProps<{ model: ReturnType<typeof useBudget> }>()
const {
  id,
  budget,
  reserve,
  income,
  select,
  confirming,
  remove,
  submit,
  error,
  book,
  money,
} = props.model
</script>

<template>
  <h-form
    :error="error"
    @submit.prevent="
      submit((s) =>
        put(s.plans, {
          id,
          budget: cents(budget),
          reserve: cents(reserve),
        }),
      )
    "
  >
    <h-select
      :model-value="id"
      label="Доход"
      :options="
        income.map((o) => ({
          value: o.id,
          label: `${o.date} · ${o.name} · ${money(o.amount)}`,
        }))
      "
      @update:model-value="select"
    />
    <h-input
      v-model="budget"
      label="На расходы, ₽"
      format="decimal"
      required
    />
    <h-input
      v-model="reserve"
      label="В резерв, ₽"
      format="decimal"
      required
    />
    <template #actions>
      <h-button type="submit">
        Подтвердить
      </h-button>
      <h-button
        v-if="book.plans.some((p) => p.id === id)"
        variant="danger"
        @click="confirming = true"
      >
        Удалить план
      </h-button>
      <div
        v-if="confirming"
        class="stack"
      >
        <p>Удалить распределение этого дохода?</p>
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
