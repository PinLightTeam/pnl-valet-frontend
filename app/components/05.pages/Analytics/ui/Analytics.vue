<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { title, usePeriod } from '~/components/00.shared/composables'
import { money, spent } from '~/components/00.shared/lib'
import { book } from '~/components/00.shared/stores'
import Period from '~/components/02.features/ledger/Period'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'
import { HButton, HCard, HDonutChart, HIcon } from '~/ui'

const { account, from, until, rows } = usePeriod()
const parent = ref('')
const selected = ref('')
const hidden = ref<string[]>([])
const palette = [
  '#ac99f8',
  '#76ceb1',
  '#f7bb82',
  '#91c6ff',
  '#e79bbb',
  '#d8d78a',
]
function root(id: string) {
  return book.value.categories.find(c => c.id === id)?.parent || id
}
const expenses = computed(() =>
  rows.value.filter(
    o => spent(o) && (!parent.value || root(o.category) === parent.value),
  ),
)
const groups = computed(() => {
  const sums = new Map<string, number>()
  for (const o of expenses.value) {
    const id = parent.value ? o.category : root(o.category)
    sums.set(id, (sums.get(id) ?? 0) + spent(o))
  }
  return Array.from(sums, ([id, value], i) => ({
    id,
    value,
    label: id === parent.value ? 'Без подкатегории' : title(id),
    color: palette[i % palette.length]!,
  }))
})
const visible = computed(() =>
  groups.value.filter(g => g.value > 0 && !hidden.value.includes(g.id)),
)
function drill(id: string) {
  if (!parent.value)
    parent.value = id
  else selected.value = id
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
    title="Аналитика"
    description="Расходы по категориям за выбранный период."
  />
  <div class="stack">
    <h-card class="grid">
      <period
        v-model:account="account"
        v-model:from="from"
        v-model:until="until"
      />
    </h-card>
    <h-card
      class="stack"
      animate-size
    >
      <div class="line">
        <h2>
          {{
            selected ? title(selected) : parent ? title(parent) : 'Чистые расходы'
          }}
          <span class="chart-total">{{
            money(
              expenses
                .filter((o) => !selected || o.category === selected)
                .reduce((n, o) => n + spent(o), 0),
            )
          }}</span>
        </h2>
        <h-button
          v-if="parent"
          variant="secondary"
          @click="selected ? (selected = '') : (parent = '')"
        >
          Назад
        </h-button>
      </div>
      <history
        v-if="selected"
        :rows="expenses.filter((o) => o.category === selected)"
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
          <small>На кольце</small><b class="amount">{{
            money(visible.reduce((n, g) => n + g.value, 0))
          }}</b>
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
              @click="drill(g.id)"
            >
              <span :style="{ color: g.color }">●</span>{{ g.label }}<h-icon
                name="chevron-right"
                :size="14"
              />
            </h-button>
            <div class="actions">
              <b>{{ money(g.value) }}</b>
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
          <small>На кольце только положительные суммы. Нажмите категорию для
            детализации.</small>
        </div>
      </div>
      <p
        v-else
        class="history-empty muted"
      >
        За этот период расходов нет
      </p>
    </h-card>
  </div>
</template>
