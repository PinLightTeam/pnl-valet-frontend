<script setup lang="ts">
import type { usePhotoImport } from '../model'
import { choices } from '~/components/00.shared/composables'
import { balance, cents, money } from '~/components/00.shared/lib'
import { active, book } from '~/components/00.shared/stores'

const props = defineProps<{ model: ReturnType<typeof usePhotoImport> }>()
const {
  totals,
  pdf,
  account,
  selected,
  sources,
  rows,
  preview,
  confirmed,
} = props.model
const sums = computed(() => {
  const values = { plus: 0, minus: 0 }

  try {
    for (const row of selected.value)
      values[row.incomingTransfer ? 'plus' : 'minus'] += cents(row.amount)

    return values
  }
  catch {
    return undefined
  }
})
</script>

<template>
  <aside class="photo-import__totals">
    <template v-if="totals">
      <h-select
        v-model="account"
        label="Счёт выписки"
        :options="choices(active)"
      />
      <small>Карты служат подсказкой. Банковские обороты включают переводы и отличаются от доходов и расходов бюджета.</small>
      <strong>Все строки RUB / итог PDF</strong>
      <small>Пополнения {{ money(totals.plus) }} / {{ totals.credits === undefined ? 'нет итога' : money(totals.credits) }}</small>
      <small>Расходы {{ money(totals.minus) }} / {{ totals.debits === undefined ? 'нет итога' : money(totals.debits) }}</small>
      <small
        v-if="totals.foreign"
        role="alert"
      >
        Валюта карты не RUB. Заблокировано строк: {{ totals.foreign }}
      </small>
      <small
        v-if="totals.skipped || totals.foreign || totals.plus !== totals.credits || totals.minus !== totals.debits"
        role="alert"
      >
        Сверка не пройдена. Пропущено строк: {{ totals.skipped }}. Проверьте выписку.
      </small>
      <small v-if="sums">Выбранные зачисления {{ money(sums.plus) }} · списания {{ money(sums.minus) }}</small>
    </template>
    <strong>Выбрано {{ selected.length }} из {{ rows.length }}</strong>
    <small v-if="sources.some(source => source.uncertain)">Есть неточно распознанные фото. Сверьте отмеченные строки с оригиналом и выберите нужные.</small>
    <p
      v-if="preview.conflict"
      role="alert"
      class="photo-row__issue"
    >
      {{ preview.conflict }}
    </p>
    <div
      v-if="preview.plan?.changes.length"
      class="stack photo-import__mapping"
    >
      <strong>{{ pdf ? 'Баланс после импорта' : 'Перенос начала учёта' }}</strong>
      <small>Операции до прежней даты начала учёта меняют только расчётный начальный остаток. При неполной истории он может отличаться от банковского.</small>
      <div
        v-for="{ before, after } in preview.plan.changes"
        :key="before.id"
        class="photo-import__balance"
      >
        <strong>{{ before.name }}</strong>
        <div class="photo-import__balance-line">
          <small>Начальный остаток</small>
          <span>{{ before.date.split('-').reverse().join('.') }} · {{ money(before.opening) }} → {{ after.date.split('-').reverse().join('.') }} · {{ money(after.opening) }}</span>
        </div>
        <div class="photo-import__balance-line photo-import__current">
          <small>Текущий баланс после импорта</small>
          <span>{{ money(balance(book, before)) }} → {{ money(balance(preview.plan.next, after)) }}</span>
        </div>
      </div>
      <label class="photo-import__confirm">
        <input
          v-model="confirmed"
          type="checkbox"
        > {{ pdf ? 'Подтверждаю импорт и изменение остатков' : 'Подтверждаю перенос начала учёта и пересчёт остатков' }}
      </label>
    </div>
  </aside>
</template>
