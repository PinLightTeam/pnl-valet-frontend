<script setup lang="ts">
import { HButton, HCard, HDatePicker, HDialog, HIcon, HInput, HProgress, HSelect } from '~/ui'
import { useGoals } from '../model'

const { savings, draft, amount, edit, commit, open, error, book, choices, money, accountName, free, funded } = useGoals()
</script>

<template>
  <h-card class="stack">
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
      :class="{ negative: free(book, a) < 0 }"
    >
      {{ a.name }} · Свободно {{ money(free(book, a)) }}
      {{ free(book, a) < 0 ? '· Недостаточно покрытия' : '' }}
    </div>
    <div
      v-for="g in book.goals"
      :key="g.id"
    >
      <button
        class="line row"
        @click="edit(g)"
      >
        <span>{{ g.name
        }}<small>{{ accountName(g.account) }} · до {{ g.deadline }}</small></span><b>{{ money(funded(g)) }} / {{ money(g.target) }} ›</b>
      </button>
      <h-progress
        :label="g.name"
        :value="(100 * funded(g)) / g.target"
      />
    </div>
    <h-dialog
      v-model="open"
      :title="draft?.target ? draft.name : 'Новая цель'"
    >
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
    </h-dialog>
  </h-card>
</template>
