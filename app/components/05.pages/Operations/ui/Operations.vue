<script setup lang="ts">
import { usePeriod } from '~/components/00.shared/composables'
import { options, types } from '~/components/00.shared/lib'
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
</script>

<template>
  <page-title
    title="Операции"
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
  <div class="stack">
    <h-card class="stack ledger">
      <div class="line">
        <h2>Найдено · {{ filtered.length }}</h2>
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
            placeholder="Например, такси"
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
      <div>
        <history :rows="filtered" />
      </div>
    </h-card>
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
