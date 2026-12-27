<script setup lang="ts">
import { computed, ref } from 'vue'
import { usePeriod } from '~/components/00.shared/composables'
import { options, types } from '~/components/00.shared/lib'
import { active, book } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import CsvImport from '~/components/02.features/ledger/CsvImport'
import OperationEditor from '~/components/02.features/ledger/OperationEditor'
import Period from '~/components/02.features/ledger/Period'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'
import { HButton, HCard, HIcon, HInput, HSegmented } from '~/ui'

const editor = ref<InstanceType<typeof OperationEditor>>()
const { account, from, until, rows } = usePeriod()
const query = useRoute().query.account
account.value = typeof query === 'string' ? query : ''
const expanded = ref(Boolean(account.value))
const search = ref('')
const type = ref('')
const category = ref('')
const filterCount = computed(() => [account.value, from.value, until.value, category.value].filter(Boolean).length)
const filtered = computed(() =>
  rows.value.filter(
    o =>
      o.name.toLowerCase().includes(search.value.trim().toLowerCase())
      && (!type.value || type.value === o.type)
      && (!category.value
        || o.category === category.value
        || book.value.categories.find(c => c.id === o.category)?.parent
        === category.value),
  ),
)
</script>

<template>
  <page-title
    title="Операции"
    description="История движения денег по счетам."
  >
    <h-button
      v-if="active.length"
      aria-label="+ Операция"
      @click="editor?.edit()"
    >
      <h-icon
        name="plus"
        :size="18"
      />Операция
    </h-button>
  </page-title>
  <div class="stack">
    <h-card class="stack ledger">
      <div class="line">
        <h2>Найдено · {{ filtered.length }}</h2><csv-import v-if="active.length" /><nuxt-link
          v-else
          to="/accounts"
        >Добавить счёт</nuxt-link>
      </div>
      <h-segmented
        v-model="type"
        label="Тип"
        :options="[{ value: '', label: 'Все' }, ...options(types)]"
      />
      <div
        class="grid filters"
        :class="{ 'is-expanded': expanded }"
      >
        <h-input
          v-model="search"
          type="search"
          label="Поиск по названию"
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
          />Фильтры {{ filterCount || '' }}<h-icon
            :name="expanded ? 'chevron-up' : 'chevron-down'"
            :size="14"
          />
        </h-button>
        <category-picker
          v-model="category"
          label="Категория"
        />
        <period
          v-model:account="account"
          v-model:from="from"
          v-model:until="until"
        />
      </div><div><history :rows="filtered" /></div>
    </h-card>
    <operation-editor ref="editor" />
  </div>
</template>
