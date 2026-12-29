<script setup lang="ts">
import { usePeriod } from '~/components/00.shared/composables'
import { options, periodReport, types } from '~/components/00.shared/lib'
import { operationGroup, operationKind } from '~/components/00.shared/lib/operationKind'
import { active, book } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import { uncategorizedFilter } from '~/components/02.features/ledger/CategoryPicker/model'
import CsvImport from '~/components/02.features/ledger/CsvImport'
import { openOperationEditor } from '~/components/02.features/ledger/OperationEditor'
import Period from '~/components/02.features/ledger/Period'
import PhotoImport from '~/components/02.features/ledger/PhotoImport'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'

const { account, from, until, rows } = usePeriod()
const query = useRoute().query.account
account.value = typeof query === 'string' ? query : ''
const expanded = ref(Boolean(account.value))
const search = ref('')
const type = ref('')
const category = ref('')
const hasUnresolved = computed(() => rows.value.some(o => o.type === 'unresolved'))
const filterCount = computed(() => [
  account.value,
  from.value,
  until.value,
  category.value,
].filter(Boolean).length)

function matchesCategory(operation: (typeof rows.value)[number]) {
  if (category.value === uncategorizedFilter)
    return !operation.category && ['expense', 'income'].includes(operation.type)

  return !category.value || operation.category === category.value || book.value.categories.find(c => c.id === operation.category)?.parent === category.value
}

const filtered = computed(() => rows.value.filter(operation =>
  operation.name.toLowerCase().includes(search.value.trim().toLowerCase())
  && (!type.value || type.value === operationGroup(operationKind(operation)))
  && matchesCategory(operation)))

const report = computed(() => periodReport(filtered.value))
const totalLabel = computed(() => from.value || until.value ? 'За выбранный период' : 'За всё время')
</script>

<template>
  <page-title
    title="Журнал"
    label="Операции"
    compact
    description="История движения денег по счетам."
  >
    <h-button
      v-if="active.length"
      aria-label="+ Операция"
      @click="openOperationEditor()"
    >
      <h-icon
        name="plus"
        :size="18"
      />
      Операция
    </h-button>
  </page-title>
  <section class="ledger">
    <div class="ledger-summary">
      <small>{{ totalLabel }}</small>
      <div class="ledger-summary__values">
        <div>
          <span>Поступило</span>
          <strong><h-money :value="report.income" /></strong>
        </div>
        <div>
          <span>Потрачено</span>
          <strong><h-money :value="report.expenses" /></strong>
        </div>
      </div>
    </div>
    <div class="ledger-toolbar">
      <h-segmented
        v-model="type"
        label="Тип"
        :options="[{ value: '', label: 'Все' }, ...options(types).filter(option => option.value !== 'unresolved' || hasUnresolved)]"
      />
      <div class="ledger-search">
        <h-input
          v-model="search"
          type="search"
          label="Поиск по названию"
          placeholder="Поиск"
        />
        <h-button
          class="filter-toggle"
          variant="secondary"
          :aria-expanded="expanded"
          @click="expanded = !expanded"
        >
          <h-icon
            name="settings"
            :size="16"
          />
          Фильтры {{ filterCount || '' }}
        </h-button>
      </div>
    </div>
    <div
      class="grid filters"
      :class="{ 'is-expanded': expanded }"
    >
      <category-picker
        v-model="category"
        label="Категория"
        include-uncategorized
      />
      <period
        v-model:account="account"
        v-model:from="from"
        v-model:until="until"
      />
    </div>
    <div class="ledger-list">
      <div class="ledger-list__head">
        <small aria-live="polite">Найдено · {{ filtered.length }}</small>
        <div
          v-if="active.length"
          class="ledger-imports"
        >
          <csv-import />
          <photo-import />
        </div>
        <nuxt-link
          v-else
          to="/accounts"
        >
          Добавить счёт
        </nuxt-link>
      </div>
      <history
        :rows="filtered"
        daily-totals
      />
    </div>
  </section>
</template>

<style lang="scss" scoped src="./style.scss" />
