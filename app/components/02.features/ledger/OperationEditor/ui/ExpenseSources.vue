<script setup lang="ts">
import type { Operation } from '~/components/00.shared/lib'
import type { availableExpenses } from '~/components/00.shared/lib/reimbursements'
import { title } from '~/components/00.shared/composables'
import { cents, money } from '~/components/00.shared/lib'
import { distribute } from '~/components/00.shared/lib/reimbursements'

const props = defineProps<{
  expenses: ReturnType<typeof availableExpenses>
  date: string
  amount: string
  previous?: Operation['allocations']
}>()
const ids = defineModel<string[]>({ required: true })
const selected = computed(() => ids.value.map(id => props.expenses.find(o => o.id === id)))
const category = computed(() => {
  const first = selected.value[0]?.category

  return selected.value.every(o => o?.category === first) ? first : undefined
})
const options = computed(() => props.expenses
  .filter(o => o.date <= props.date || ids.value.includes(o.id))
  .map(o => ({
    value: o.id,
    label: `${o.name} · ${money(o.amount)} · ${o.date} · ${title(o.category)} · доступно ${money(o.remaining)}`,
  })))
const preview = computed<{ allocations?: Operation['allocations'], error?: string } | undefined>(() => {
  if (!ids.value.length)
    return

  try {
    return distribute(
      props.expenses,
      ids.value,
      props.date,
      props.amount ? cents(props.amount) : 0,
      props.previous,
    )
  }
  catch (error) {
    return { error: (error as Error).message }
  }
})
</script>

<template>
  <div class="sources">
    <h-select
      v-model:selected-values="ids"
      model-value=""
      label="Исходные расходы"
      placeholder="Выбрать расходы"
      :options="options"
      multiple
      searchable
    />
    <small v-if="preview?.allocations">
      {{ selected.map((o, i) => `${o?.name ?? 'Расход'} · ${money(preview!.allocations![i]!.amount)}`).join(' / ') }}
    </small>
    <small v-if="category">Категория · {{ title(category) }}</small>
    <small
      v-if="preview?.error"
      role="alert"
    >
      {{ preview.error }}
    </small>
  </div>
</template>

<style scoped lang="scss">
.sources {
  display: grid;
  gap: 4px;
  min-width: 0;
  overflow-wrap: anywhere;
}
</style>
