<script setup lang="ts">
import { openModelDialog } from '~/components/00.shared/composables/useModelDialog'
import { useGoals } from '../model'
import GoalsDialog from './GoalsDialog.vue'

const model = useGoals()
const {
  savings,
  book,
  money,
  accountName,
  free,
  funded,
} = model
function edit(goal?: Parameters<typeof model.edit>[0]) {
  model.edit(goal)
  openModelDialog(
    GoalsDialog,
    model,
    { title: () => model.draft.value?.target ? model.draft.value.name : 'Новая цель' },
  )
}
</script>

<template>
  <h-card class="stack goal-ledger">
    <div class="line">
      <h2 class="actions">
        <h-icon name="shield" />Цели
      </h2>
      <h-button
        v-if="savings.length"
        variant="secondary"
        @click="edit()"
      >
        Создать цель
      </h-button>
    </div>
    <p v-if="!savings.length">
      Для новой цели нужен накопительный счёт с известным остатком.
    </p>
    <div
      v-for="a in savings"
      :key="a.id"
      class="goal-ledger__account"
      :class="{ negative: free(book, a) < 0 }"
    >
      {{ a.name }} · Свободно <h-money :value="free(book, a)" />
      {{ free(book, a) < 0 ? '· Недостаточно покрытия' : '' }}
    </div>
    <div
      v-for="g in book.goals"
      :key="g.id"
      class="goal-ledger__goal"
    >
      <button
        class="line row"
        @click="edit(g)"
      >
        <span>
          {{ g.name
          }}
          <small>{{ accountName(g.account) }} · до {{ g.deadline }}</small>
        </span>
        <b><h-money :value="funded(g)" /> / {{ money(g.target) }} ›</b>
      </button>
      <h-progress
        :label="g.name"
        :value="(100 * funded(g)) / g.target"
      />
    </div>
  </h-card>
</template>

<style lang="scss" scoped src="./style.scss" />
