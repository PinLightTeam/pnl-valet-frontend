<script setup lang="ts">
import { title, usePeriod } from '~/components/00.shared/composables'
import { periodReport, spent } from '~/components/00.shared/lib'
import { book } from '~/components/00.shared/stores'
import Period from '~/components/02.features/ledger/Period'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'

const { account, from, until, rows } = usePeriod()
const uncategorized = '__uncategorized__'
const parent = ref('')
const selected = ref('')
const hidden = ref<string[]>([])
const palette = [
  '#75966f',
  '#c68b6b',
  '#d1b36f',
  '#6fa8a5',
  '#a699bc',
  '#8e9fae',
]
function root(id: string) {
  return book.value.categories.find(c => c.id === id)?.parent || id || uncategorized
}
const expenses = computed(() =>
  rows.value.filter(o => spent(o) && (!parent.value || root(o.category) === parent.value)))
const details = computed(() => expenses.value.filter(o => !selected.value || (o.category || uncategorized) === selected.value))
const report = computed(() => periodReport(details.value))
const unresolved = computed(() => rows.value.filter(o => o.type === 'unresolved').reduce((total, o) => ({
  count: total.count + 1,
  plus: total.plus + Math.max(0, o.bank?.signed ?? 0),
  minus: total.minus + Math.max(0, -(o.bank?.signed ?? 0)),
}), { count: 0, plus: 0, minus: 0 }))
const groups = computed(() => {
  const grouped = new Map<string, typeof expenses.value>()

  for (const o of expenses.value) {
    const id = parent.value ? o.category || uncategorized : root(o.category)
    const group = grouped.get(id) ?? []
    group.push(o)
    grouped.set(id, group)
  }

  return Array.from(grouped, ([id, group], i) => ({
    id,
    value: periodReport(group).gross,
    label: id === uncategorized ? 'Без категории' : id === parent.value ? 'Без подкатегории' : title(id),
    color: palette[i % palette.length]!,
  }))
})
const visible = computed(() =>
  groups.value.filter(g => g.value > 0 && !hidden.value.includes(g.id)))
function drill(id: string) {
  if (id === uncategorized) {
    parent.value = uncategorized
    selected.value = uncategorized
  }
  else if (!parent.value) {
    parent.value = id
  }
  else {
    selected.value = id
  }
}
watch([account, from, until], () => {
  parent.value = ''
  selected.value = ''
})
watch(parent, () => {
  hidden.value = []
})
</script>

<template>
  <page-title
    compact
    title="Аналитика"
    description="Расходы по категориям за выбранный период."
  />
  <div class="stack">
    <section class="grid analytics-filters">
      <period
        v-model:account="account"
        v-model:from="from"
        v-model:until="until"
      />
    </section>
    <h-card
      class="stack analytics-card"
      animate-size
    >
      <div class="line">
        <h2 class="analytics-heading">
          {{ selected === uncategorized || parent === uncategorized ? 'Без категории' : selected ? title(selected) : parent ? title(parent) : 'Чистые расходы' }}
          <span class="chart-total">
            <h-money :value="report.expenses" />
          </span>
        </h2>
        <h-button
          v-if="parent"
          variant="secondary"
          @click="selected === uncategorized ? (selected = parent = '') : selected ? (selected = '') : (parent = '')"
        >
          Назад
        </h-button>
      </div>
      <div class="analytics-statement">
        <div><small>Валовые расходы</small><b><h-money :value="report.gross" /></b></div>
        <div><small>Возвраты</small><b><h-money :value="report.refunds" /></b></div>
        <div><small>Компенсации</small><b><h-money :value="report.compensations" /></b></div>
      </div>
      <small v-if="unresolved.count">
        Не разобрано: {{ unresolved.count }} · зачисления <h-money :value="unresolved.plus" /> · списания <h-money :value="unresolved.minus" />. Не входят в доходы и расходы.
      </small>
      <history
        v-if="selected"
        :rows="details"
      />
      <div
        v-else-if="groups.length"
        class="grid breakdown"
      >
        <h-donut-chart
          :items="visible"
          :level="parent"
          label="Расходы"
          @select="drill"
        >
          <small>На кольце</small>
          <b class="amount">
            <h-money :value="visible.reduce((n, g) => n + g.value, 0)" />
          </b>
        </h-donut-chart>
        <div>
          <div
            v-for="g in groups"
            :key="g.id"
            class="line row"
            :class="{ dimmed: hidden.includes(g.id) }"
          >
            <h-button
              variant="ghost"
              :aria-label="g.label"
              @click="drill(g.id)"
            >
              <span
                class="legend-mark"
                aria-hidden="true"
                :style="{ background: g.color }"
              />
              {{ g.label }}
              <h-icon
                name="chevron-right"
                :size="14"
              />
            </h-button>
            <div class="actions">
              <b><h-money :value="g.value" /></b>
              <h-button
                v-if="g.value > 0"
                icon
                size="sm"
                variant="ghost"
                :aria-label="hidden.includes(g.id) ? 'Показать' : 'Скрыть'"
                @click="
                  hidden.includes(g.id)
                    ? (hidden = hidden.filter((id) => id !== g.id))
                    : hidden.push(g.id)
                "
              >
                <h-icon :name="hidden.includes(g.id) ? 'eye-off' : 'eye'" />
              </h-button>
            </div>
          </div>
          <small>
            На кольце валовые расходы видимых категорий. Нажмите категорию для детализации.
          </small>
        </div>
      </div>
      <p
        v-else
        class="analytics-empty muted"
      >
        За этот период расходов нет
      </p>
    </h-card>
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
