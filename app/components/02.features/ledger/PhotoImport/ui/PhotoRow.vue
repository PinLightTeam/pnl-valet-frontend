<script setup lang="ts">
import type { PhotoDraft } from '../model/types'
import { accountName, choices, title } from '~/components/00.shared/composables'
import { cents, money, operationStart, options, today, types } from '~/components/00.shared/lib'
import { isOperationKind, operationGroup, purchaseOptions, transferModes } from '~/components/00.shared/lib/operationKind'
import { availableExpenses } from '~/components/00.shared/lib/reimbursements'
import { active, book, sorted } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import ExpenseSources from '../../OperationEditor/ui/ExpenseSources.vue'
import { accountFor, possibleBatchDuplicate, possibleDuplicate, rowIssue } from '../model/operations'
import { suggestCategory } from '../model/suggestions'

const props = defineProps<{ account: string, rows: PhotoDraft[], repeats?: Set<string>, expanded: boolean }>()
const emit = defineEmits<{ toggle: [], inspect: [index: number, id: string] }>()
const row = defineModel<PhotoDraft>({ required: true })
const duplicate = computed(() => (props.repeats?.has(row.value.id) ?? possibleBatchDuplicate(
  row.value,
  props.rows,
  props.account,
)) || possibleDuplicate(
  row.value,
  props.account,
  book.value,
))
const issue = computed(() => rowIssue(
  row.value,
  props.account,
  book.value,
  props.rows,
  props.repeats,
))
const currentAccount = computed(() => accountFor(row.value, props.account))
const minDate = computed(() => operationStart(
  book.value,
  currentAccount.value,
  row.value.type === 'transfer' ? row.value.to : '',
))
const accountOptions = computed(() => row.value.accountHint || (row.value.type === 'transfer' && row.value.incomingTransfer)
  ? choices(active.value)
  : [{ value: '', label: 'По умолчанию' }, ...choices(active.value)])
const destinationOptions = computed(() => choices(active.value.filter(account => account.id !== currentAccount.value)))

const expenses = computed(() => availableExpenses(sorted.value, ''))
const sourceCategory = computed(() => expenses.value.find(o => o.id === row.value.sources?.[0])?.category)
const categoryName = computed(() => row.value.pdf && !row.value.type
  ? 'Уточните тип'
  : row.value.type === 'transfer'
    ? 'Перевод'
    : row.value.type === 'compensation'
      ? sourceCategory.value ? title(sourceCategory.value) : 'Выберите исходный расход'
      : row.value.type === 'unresolved' ? 'Не разобрано' : title(row.value.category) || (row.value.pdf ? 'Без категории' : 'Выберите категорию'))
const accountCaption = computed(() => {
  const from = accountName(currentAccount.value) || row.value.accountHint || 'Без счёта'

  return row.value.type === 'transfer'
    ? [from, accountName(row.value.pdf && row.value.incomingTransfer ? props.account : row.value.to) || row.value.toHint || 'Без назначения'].join(' → ')
    : from
})
const total = computed(() => {
  try {
    const amount = cents(row.value.amount)

    if (row.value.pdf)
      return (row.value.incomingTransfer ? '+' : '-') + (row.value.pdf.blocked ? `${row.value.amount} ${row.value.pdf.currency}` : money(amount))

    const sign = row.value.type === 'expense' ? '-' : ['income', 'refund', 'compensation'].includes(row.value.type) ? '+' : ''

    return sign + money(amount)
  }
  catch {
    return row.value.amount ? `${row.value.amount} ₽` : '-'
  }
})
const formattedDate = computed(() => row.value.date ? row.value.date.split('-').reverse().join('.') : 'Без даты')
const editorId = useId()

function changeType(value: string) {
  if (!isOperationKind(value))
    return

  if (value === row.value.type)
    return

  if (row.value.incomingTransfer && value === 'compensation' && row.value.to)
    row.value.account = row.value.to

  row.value.sources = []
  row.value.refund = ''
  row.value.allowDuplicate = false
  row.value.type = value
  row.value.category = row.value.pdf ? '' : suggestCategory(row.value, book.value)
}
</script>

<template>
  <article
    class="photo-row"
    :class="{ 'is-expanded': expanded, 'has-issue': row.selected && issue }"
  >
    <div class="photo-row__header">
      <input
        v-model="row.selected"
        :disabled="row.pdf?.blocked"
        type="checkbox"
        :aria-label="`Выбрать: ${row.name || 'Операция без названия'}`"
      >
      <button
        type="button"
        class="photo-row__summary"
        :aria-expanded="expanded"
        :aria-controls="expanded ? editorId : undefined"
        :aria-label="`Редактировать: ${row.name || 'Операция без названия'}`"
        @click="emit('toggle')"
      >
        <span class="photo-row__description">
          <strong>{{ row.name || 'Операция без названия' }}</strong>
          <small class="photo-row__category">{{ row.type === 'compensation' ? 'Компенсация · ' : '' }}{{ row.type === 'refund' ? 'Возврат' : categoryName }}</small>
          <small class="photo-row__meta">{{ formattedDate }} <template v-if="row.pdf">{{ row.pdf.time || 'Время неизвестно' }} · стр. {{ row.pdf.page }} {{ row.pdf.card ? `· •${row.pdf.card}` : '' }}</template> · {{ accountCaption }}</small>
        </span>
        <span
          class="photo-row__amount"
          :class="{ 'is-income': row.type === 'income' || row.type === 'refund' || row.type === 'compensation' || (row.type === 'unresolved' && row.incomingTransfer) }"
        >
          {{ total }}
        </span>
        <h-icon
          class="photo-row__chevron"
          name="chevron-down"
          :size="16"
        />
      </button>
    </div>
    <h-button
      v-if="row.sourceIndex !== undefined && (expanded || row.uncertain)"
      size="sm"
      variant="ghost"
      @click="emit('inspect', row.sourceIndex, row.id)"
    >
      <h-icon
        name="camera"
        :size="14"
      />
      {{ row.uncertain ? 'Проверьте по фото' : 'Сверить с фото' }}
    </h-button>
    <small v-if="row.originalName && row.name !== row.originalName">На фото: {{ row.originalName }}</small>
    <h-button
      v-if="row.suggestedName && row.name === row.originalName"
      variant="secondary"
      @click="row.name = row.suggestedName"
    >
      Исправить на «{{ row.suggestedName }}»
    </h-button>
    <small
      v-if="(row.pdf || row.selected) && issue"
      class="photo-row__issue photo-row__warning"
    >
      {{ issue }}
    </small>
    <div
      v-if="expanded && !row.pdf?.blocked"
      :id="editorId"
      class="stack photo-row__editor"
    >
      <div class="photo-row__fields">
        <h-input
          v-model="row.name"
          label="Название"
          maxlength="120"
        />
        <h-input
          v-model="row.amount"
          label="Сумма, ₽"
          format="decimal"
        />
        <h-select
          :model-value="operationGroup(row.type)"
          label="Тип операции"
          :options="options(types).filter(option => row.pdf || option.value !== 'unresolved')"
          @update:model-value="changeType"
        />
        <h-date-picker
          v-model="row.date"
          label="Дата"
          :max="today()"
          required
        />
      </div>
      <h-segmented
        v-if="operationGroup(row.type) === 'transfer'"
        label="Вид перевода"
        :model-value="row.type"
        :options="options(transferModes)"
        @update:model-value="changeType"
      />
      <h-select
        v-if="!row.pdf || (row.type === 'transfer' && row.incomingTransfer)"
        v-model="row.account"
        :label="row.pdf ? 'Откуда' : row.accountHint ? `Счёт · ${row.accountHint}` : 'Счёт'"
        :options="accountOptions"
      />
      <h-select
        v-if="row.type === 'transfer' && !(row.pdf && row.incomingTransfer)"
        v-model="row.to"
        :label="row.toHint ? `Куда · ${row.toHint}` : 'Куда'"
        :options="destinationOptions"
      />
      <h-select
        v-else-if="row.type === 'refund'"
        :model-value="row.refund ?? ''"
        label="Исходный расход"
        :options="purchaseOptions(sorted)"
        @update:model-value="row.refund = $event"
      />
      <expense-sources
        v-else-if="row.type === 'compensation'"
        :model-value="row.sources ?? []"
        :expenses="expenses"
        :amount="row.amount"
        :date="row.date"
        @update:model-value="row.sources = $event"
      />
      <category-picker
        v-else-if="row.type === 'expense' || row.type === 'income'"
        v-model="row.category"
        :allow-empty="!!row.pdf"
        label="Категория / подкатегория"
        :type="row.type"
      />
      <small v-if="row.type === 'unresolved'">Движение учитывается только в балансе. Назначение можно разобрать после импорта.</small>
      <small v-if="minDate">Начальный остаток учитывается с {{ minDate.split('-').reverse().join('.') }}. Для более ранних операций подтвердите перенос даты перед импортом.</small>
      <small v-if="row.categoryHint && (row.type === 'expense' || row.type === 'income')">В банке: {{ row.categoryHint }}{{ row.category ? '' : ' · Выберите подходящую категорию' }}</small>
      <label v-if="duplicate">
        <input
          v-model="row.allowDuplicate"
          type="checkbox"
        > Возможный повтор, всё равно импортировать
      </label>
    </div>
  </article>
</template>
