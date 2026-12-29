<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useBudget } from '../model'
import BudgetDialog from './BudgetDialog.vue'

const model = useBudget()
const { income, months } = model
function edit() {
  model.select(income.value[0]!.id)
  model.confirming.value = false
  model.start()
  openModelDialog(
    BudgetDialog,
    model,
    { title: 'Распределить доход' },
  )
}
</script>

<template>
  <h-card class="stack budget">
    <div class="line">
      <h2 class="actions">
        <h-icon name="plan" />Бюджет по месяцам
      </h2>
      <h-button
        v-if="income.length"
        @click="edit"
      >
        Распределить доход
      </h-button>
    </div>
    <p v-if="!income.length">
      Сначала добавьте доход в операциях.
    </p>
    <small>
      Укажите лимит расходов и резерв вручную. План не перемещает деньги.
      Повторное сохранение заменяет распределение выбранного дохода.
    </small>
    <div
      v-for="[month, row] in months"
      :key="month"
      class="row"
    >
      <b>{{ month }}</b>
      <h-progress
        v-if="row.budget > 0"
        label="Расходы от лимита"
        :value="100 * row.actual / row.budget"
      />
      <p>Лимит <h-money :value="row.budget" /> · Резерв <h-money :value="row.reserve" /></p>
      <p>Расходы <h-money :value="row.actual" /></p>
      <strong :class="{ negative: row.actual > row.budget }">
        {{ row.actual > row.budget ? 'Перерасход' : 'Осталось' }}
        <h-money :value="Math.abs(row.budget - row.actual)" />
      </strong>
    </div>
  </h-card>
</template>

<style lang="scss" scoped src="./style.scss" />
