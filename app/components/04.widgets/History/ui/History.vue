<script setup lang="ts">
import type { Operation } from '~/components/00.shared/lib'
import { accountName, title } from '~/components/00.shared/composables'
import { money, periodReport, types } from '~/components/00.shared/lib'
import { categoryIcons } from '~/components/00.shared/lib/catalog'
import { book } from '~/components/00.shared/stores'
import { openOperationEditor } from '~/components/02.features/ledger/OperationEditor'

const props = defineProps<{
  rows: Operation[]
  compact?: boolean
  maskAmounts?: boolean
  dailyTotals?: boolean
  onEdit?: (row: Operation) => void
}>()

function isCredit(operation: Operation) {
  return operation.type === 'income' || operation.type === 'refund' || (operation.type === 'unresolved' && (operation.bank?.signed ?? 0) > 0)
}

function categoryName(operation: Operation) {
  if (operation.to)
    return `→ ${accountName(operation.to)}`

  return operation.type === 'unresolved' ? '· Не разобрано' : `· ${title(operation.category) || 'Без категории'}`
}

function amountText(operation: Operation) {
  const debit = operation.type === 'expense' || (operation.type === 'unresolved' && (operation.bank?.signed ?? 0) < 0)
  const sign = debit ? '−' : operation.to ? '↔' : '+'

  return sign + money(operation.amount)
}

function operationLabel(operation: Operation) {
  return operation.compensation ? 'Компенсация' : types[operation.type]
}

const icons = {
  expense: 'bag',
  income: 'income',
  transfer: 'arrow-right',
  refund: 'reply',
  unresolved: 'folder',
}

const categories = computed(() => new Map(book.value.categories.map(category => [category.id, category])))

function iconName(operation: Operation) {
  if (operation.type === 'expense' || operation.type === 'income') {
    const category = categories.value.get(operation.category)
    const icon = category && categoryIcons.get(category.parent || category.id)

    if (icon)
      return icon
  }

  return icons[operation.compensation ? 'transfer' : operation.type]
}

const daily = computed(() => {
  const groups = new Map<string, Operation[]>()

  if (props.dailyTotals) {
    for (const row of props.rows) {
      const group = groups.get(row.date) ?? []
      group.push(row)
      groups.set(row.date, group)
    }
  }

  return new Map([...groups].map(([date, group]) => [date, periodReport(group).result]))
})

function dayNet(date: string) {
  const value = daily.value.get(date) ?? 0
  const sign = value > 0 ? '+' : value < 0 ? '−' : ''

  return sign + money(Math.abs(value))
}

function showOperationLabel(operation: Operation) {
  return operation.compensation || !['expense', 'income'].includes(operation.type)
}
</script>

<template>
  <p
    v-if="!rows.length"
    class="history-empty muted"
  >
    Нет операций
  </p>
  <template
    v-for="(o, i) in rows"
    :key="o.id"
  >
    <div
      v-if="!compact && rows[i - 1]?.date !== o.date"
      class="history-day"
    >
      <small class="day">{{ o.date.split('-').reverse().join('.') }}</small>
      <small
        v-if="dailyTotals"
        class="day-net"
        :class="{ positive: (daily.get(o.date) ?? 0) > 0 }"
        title="Доходы минус расходы по показанным операциям, без внутренних переводов"
      >
        {{ maskAmounts ? '••••••' : dayNet(o.date) }}
      </small>
    </div>
    <button
      class="transaction"
      @click="onEdit ? onEdit(o) : openOperationEditor(o)"
    >
      <span
        class="transaction-icon"
        :class="{ positive: isCredit(o) }"
      >
        <h-icon :name="iconName(o)" />
      </span>
      <span class="transaction-name">
        <strong>{{ o.name }}</strong>
        <small>
          {{ accountName(o.account) }}
          {{ categoryName(o) }}
        </small>
      </span>
      <span
        v-if="compact"
        class="transaction-date"
      >
        {{ o.date.split('-').reverse().join('.') }}
      </span>
      <b
        class="transaction-amount"
        :class="{ positive: isCredit(o) }"
      >
        {{ maskAmounts ? '••••••' : amountText(o) }}
        <small v-if="showOperationLabel(o)">
          {{ operationLabel(o) }}
        </small>
      </b>
    </button>
  </template>
</template>

<style lang="scss" scoped src="./style.scss" />
