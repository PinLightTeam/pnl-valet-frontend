<script setup lang="ts">
import type { Operation } from '~/components/00.shared/lib'
import { accountName, title } from '~/components/00.shared/composables'
import { money, types } from '~/components/00.shared/lib'
import OperationEditor from '~/components/02.features/ledger/OperationEditor'

import { HIcon } from '~/ui'

defineProps<{ rows: Operation[], compact?: boolean, maskAmounts?: boolean, onEdit?: (row: Operation) => void }>()
const icons = { expense: 'bag', income: 'income', transfer: 'arrow-right', refund: 'reply' }
const editor = ref<InstanceType<typeof OperationEditor>>()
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
    >{{
      o.date.split('-').reverse().join('.')
    }}</small>
    <button
      class="transaction"
      @click="onEdit ? onEdit(o) : editor?.edit(o)"
    >
      <span
        class="transaction-icon"
        :class="{ positive: o.type === 'income' || o.type === 'refund' }"
      ><h-icon :name="icons[o.type]" /></span><span class="transaction-name"><strong>{{ o.name }}</strong><small>{{ accountName(o.account) }}
        {{
          o.to ? `→ ${accountName(o.to)}` : `· ${title(o.category)}`
        }}</small></span>
      <span
        v-if="compact"
        class="transaction-date"
      >{{ o.date.split('-').reverse().join('.') }}</span><b
        class="transaction-amount"
        :class="{ positive: o.type === 'income' || o.type === 'refund' }"
      >{{ maskAmounts ? '••••••' : o.type === 'expense' ? '−' : o.to ? '↔' : '+' }}<template v-if="!maskAmounts">{{ money(o.amount) }}</template><small v-if="!compact">{{ types[o.type] }}</small></b>
    </button>
  </template>
  <operation-editor
    v-if="!onEdit"
    ref="editor"
  />
</template>
