<script setup lang="ts">
import type { useOperationEditor } from '../model'
import { title } from '~/components/00.shared/composables'
import { balance, money, operationStart } from '~/components/00.shared/lib'
import { isOperationKind, operationGroup, transferModes } from '~/components/00.shared/lib/operationKind'
import { book } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import ExpenseSources from './ExpenseSources.vue'

const props = defineProps<{ model: ReturnType<typeof useOperationEditor> }>()
const {
  quick,
  draft,
  amount,
  original,
  accounts,
  expenses,
  available,
  sources,
  confirming,
  commit,
  remove,
  options,
  types,
  today,
  busy,
  error,
} = props.model
const fast = computed(() => !original.value && draft.value?.type === 'expense')
const account = computed(() => book.value.accounts.find(item => item.id === draft.value?.account))
const minDate = computed(() => operationStart(
  book.value,
  draft.value?.account ?? '',
  draft.value?.type === 'transfer' ? draft.value.to : '',
))
const accountBalance = computed(() => account.value ? money(balance(book.value, account.value)) : '')
const form = ref<{ element?: HTMLElement }>()
const bank = computed(() => draft.value?.bank)
const incomingBankTransfer = computed(() => draft.value?.type === 'transfer' && (bank.value?.signed ?? 0) > 0)
const typeOptions = computed(() => options(types).filter((option) => {
  if (!bank.value)
    return option.value !== 'unresolved'

  if (bank.value.reimbursement)
    return ['unresolved', 'refund', 'transfer'].includes(option.value)

  return bank.value.signed < 0 ? ['expense', 'transfer', 'unresolved'].includes(option.value) : option.value !== 'expense'
}))
const fromOptions = computed(() => incomingBankTransfer.value ? accounts.value.filter(a => a.value !== bank.value?.account) : accounts.value)
const modeOptions = computed(() => options(transferModes).filter(option => !(bank.value && bank.value.signed < 0 && option.value === 'compensation') && !(bank.value?.reimbursement && option.value === 'transfer')))

function resetBankAccounts(operation: NonNullable<typeof draft.value>) {
  const record = operation.bank

  if (!record)
    return

  const incoming = operation.type === 'transfer' && record.signed > 0
  operation.account = incoming ? '' : record.account
  operation.to = incoming ? record.account : ''
}

function changeType(value: string) {
  const operation = draft.value

  if (!operation)
    return

  const kind = operation.bank?.reimbursement && value === 'transfer' ? 'compensation' : value

  if (operation.type === kind || !isOperationKind(kind))
    return

  operation.type = kind
  operation.category = ''
  operation.refund = ''
  sources.value = []
  operation.to = ''
  resetBankAccounts(operation)
}

onMounted(async () => {
  await nextTick()

  if (!original.value)
    form.value?.element?.querySelector<HTMLInputElement>('[autofocus]')?.focus({ preventScroll: true })
})
</script>

<template>
  <h-form
    v-if="draft"
    ref="form"
    class="operation-fields"
    :error="error"
    @submit.prevent="commit"
  >
    <h-segmented
      :model-value="operationGroup(draft.type)"
      label="Тип операции"
      :options="typeOptions"
      @update:model-value="changeType"
    />
    <h-segmented
      v-if="operationGroup(draft.type) === 'transfer'"
      :model-value="draft.type"
      label="Вид перевода"
      :options="modeOptions"
      @update:model-value="changeType"
    />
    <small v-if="draft.type === 'compensation'">Выберите исходные расходы одной категории.</small>
    <h-input
      v-model="amount"
      autofocus
      required
      :disabled="!!bank"
      variant="amount"
      format="decimal"
      label="Сумма, ₽"
      placeholder="0"
    />
    <div class="operation-fields__account">
      <h-select
        v-model="draft.account"
        :label="incomingBankTransfer ? 'Откуда' : 'Счёт'"
        :disabled="!!bank && !incomingBankTransfer"
        :options="fromOptions"
      />
      <small
        v-if="accountBalance"
        class="operation-fields__balance"
      >
        Остаток: {{ accountBalance }}
      </small>
    </div>
    <h-select
      v-if="draft.type === 'transfer'"
      v-model="draft.to"
      :disabled="incomingBankTransfer"
      label="Куда"
      :options="accounts.filter((a) => a.value !== draft!.account)"
    />
    <h-select
      v-else-if="draft.type === 'refund'"
      v-model="draft.refund"
      label="Исходный расход"
      :options="expenses"
    />
    <expense-sources
      v-else-if="draft.type === 'compensation'"
      v-model="sources"
      :expenses="available"
      :date="draft.date"
      :amount="amount"
      :previous="original?.allocations"
    />
    <category-picker
      v-else-if="draft.type === 'expense' || draft.type === 'income'"
      v-model="draft.category"
      :allow-empty="!!bank"
      label="Категория"
      :type="draft.type"
    />
    <small v-if="draft.type === 'unresolved'">Учтено в балансе, но не в доходах или расходах.</small>
    <div
      v-if="fast && quick.length"
      class="shortcuts"
    >
      <h-button
        v-for="c in quick"
        :key="c.id"
        size="sm"
        :title="title(c.id)"
        :aria-pressed="draft.category === c.id"
        :variant="draft.category === c.id ? 'primary' : 'secondary'"
        @click="draft.category = c.id"
      >
        {{ c.name }}
      </h-button>
    </div>
    <nuxt-link
      v-else-if="fast && !book.categories.some(c => !c.archived && !c.parent && c.type === 'expense')"
      to="/settings"
    >
      Добавить категорию в настройках
    </nuxt-link>
    <details
      v-if="fast"
      :key="draft.id"
      class="operation-fields__details"
    >
      <summary>
        <h-icon
          name="chevron-right"
          :size="14"
        />
        Название и дата
        <small>{{ draft.date === today() ? 'Сегодня' : draft.date }}</small>
      </summary>
      <h-input
        v-model="draft.name"
        label="Название"
        placeholder="Например, обед"
        maxlength="120"
      />
      <h-date-picker
        v-model="draft.date"
        required
        :disabled="!!bank"
        :min="minDate"
        :max="today()"
        label="Дата"
      />
      <small v-if="minDate">Начало учёта: {{ minDate.split('-').reverse().join('.') }}. Более ранние движения входят в начальный остаток.</small>
    </details>
    <template v-else>
      <h-input
        v-model="draft.name"
        required
        label="Название"
        placeholder="Название операции"
        maxlength="120"
      />
      <h-date-picker
        v-model="draft.date"
        required
        :disabled="!!bank"
        :min="minDate"
        :max="today()"
        label="Дата"
      />
    </template>
    <small v-if="minDate && !fast">Начало учёта: {{ minDate.split('-').reverse().join('.') }}. Более ранние движения входят в начальный остаток.</small>
    <template #actions>
      <h-button
        type="submit"
        :loading="busy"
      >
        Сохранить
      </h-button>
      <h-button
        v-if="original"
        variant="danger"
        @click="confirming = true"
      >
        Удалить
      </h-button>
      <div
        v-if="confirming"
        class="stack"
      >
        <p>Подтвердите удаление. Для перевода между своими счетами будут удалены обе проводки.</p>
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

<style lang="scss" scoped src="./style.scss" />
