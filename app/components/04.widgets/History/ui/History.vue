<script setup lang="ts">
import type { Operation } from '~/components/00.shared/lib'
import { accountName, title } from '~/components/00.shared/composables'
import { money, types } from '~/components/00.shared/lib'
import { openOperationEditor } from '~/components/02.features/ledger/OperationEditor'

defineProps<{
  rows: Operation[]
  compact?: boolean
  maskAmounts?: boolean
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
    <small
      v-if="!compact && rows[i - 1]?.date !== o.date"
      class="day"
    >
      {{ o.date.split('-').reverse().join('.') }}
    </small>
    <button
      class="transaction"
      @click="onEdit ? onEdit(o) : openOperationEditor(o)"
    >
      <span
        class="transaction-icon"
        :class="{ positive: isCredit(o) }"
      >
        <h-icon :name="icons[o.compensation ? 'transfer' : o.type]" />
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
        <small v-if="!compact || o.compensation || o.type === 'unresolved'">
          {{ operationLabel(o) }}
        </small>
      </b>
    </button>
  </template>
</template>

<style lang="scss" scoped src="./style.scss" />
