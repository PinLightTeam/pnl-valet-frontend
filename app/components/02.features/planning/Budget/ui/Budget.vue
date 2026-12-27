<script setup lang="ts">
import { cents, put } from '~/components/00.shared/lib'
import { HButton, HCard, HDialog, HIcon, HInput, HProgress, HSelect } from '~/ui'
import { useBudget } from '../model'

const { start, income, id, budget, reserve, select, months, confirming, remove, open, submit, error, book, money } = useBudget()
</script>

<template>
  <h-card class="stack accounts__overview">
    <div class="line">
      <h2 class="actions">
        <h-icon name="plan" />Бюджет по месяцам
      </h2>
      <h-button
        v-if="income.length"
        @click="
          select(income[0]!.id);
          confirming = false; start()
        "
      >
        Распределить доход
      </h-button>
    </div>
    <p v-if="!income.length">
      Сначала добавьте доход в операциях.
    </p>
    <small>Укажите лимит расходов и резерв вручную. План не перемещает деньги.
      Повторное сохранение заменяет распределение выбранного дохода.</small>
    <div
      v-for="[month, row] in months"
      :key="month"
      class="row"
    >
      <b>{{ month }}</b><h-progress
        v-if="row.budget > 0"
        label="Расходы от лимита"
        :value="100 * row.actual / row.budget"
      />
      <p>Лимит {{ money(row.budget) }} · Резерв {{ money(row.reserve) }}</p>
      <p>Расходы {{ money(row.actual) }}</p>
      <strong :class="{ negative: row.actual > row.budget }">{{ row.actual > row.budget ? 'Перерасход' : 'Осталось' }}
        {{ money(Math.abs(row.budget - row.actual)) }}</strong>
    </div>
    <h-dialog
      v-model="open"
      title="Распределить доход"
    >
      <form
        class="stack"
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
        <p
          v-if="error"
          role="alert"
        >
          {{ error }}
        </p>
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
      </form>
    </h-dialog>
  </h-card>
</template>
