<script setup lang="ts">
import { accountName, choices } from '~/components/00.shared/composables'
import { money, options, types } from '~/components/00.shared/lib'
import { active, busy, error } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import { HButton, HDialog, HIcon, HInput, HSelect } from '~/ui'
import { useCsv } from '../model'

const props = withDefaults(defineProps<{ account?: string }>(), { account: '' })
const emit = defineEmits<{ saved: [] }>()
const {
  map,
  open,
  begin,
  read,
  inspect,
  preview,
  columns,
  selected,
  commit,
} = useCsv()
async function saveImport() {
  if (await commit())
    emit('saved')
}
</script>

<template>
  <h-button
    variant="secondary"
    @click="begin(props.account)"
  >
    <h-icon
      name="download"
      :size="16"
    />Импорт CSV
  </h-button>
  <h-dialog
    v-model="open"
    title="Импорт CSV"
  >
    <div
      v-if="open"
      class="stack"
    >
      <template v-if="!preview">
        <small>UTF-8 с заголовком. Одна операция на строку. Поддерживаются доходы и
          расходы. Переводы и возвраты исключите и внесите вручную.</small>
        <label>Выписка
          <input
            type="file"
            accept=".csv"
            style="max-width: 100%"
            @change="read"
          ></label>
        <h-select
          v-model="map.account"
          label="Счёт"
          :options="choices(active)"
        />
        <h-select
          v-model="map.separator"
          label="Разделитель"
          :options="options({ ';': 'Точка с запятой', ',': 'Запятая' })"
        />
        <template v-if="columns.length >= 3">
          <h-select
            v-model="map.date"
            label="Дата"
            :options="columns"
          />
          <h-select
            v-model="map.name"
            label="Название"
            :options="columns"
          />
          <h-select
            v-model="map.amount"
            label="Сумма"
            :options="columns"
          />
          <h-select
            v-model="map.format"
            label="Формат даты"
            :options="options({ ru: 'ДД.ММ.ГГГГ', iso: 'ГГГГ-ММ-ДД' })"
          />
          <h-select
            v-model="map.sign"
            label="Знак расходов"
            :options="options({ normal: 'Минус', reverse: 'Плюс' })"
          />
          <h-button @click="inspect">
            Проверить строки
          </h-button>
        </template>
        <small v-else>Нужны минимум три колонки. Проверьте разделитель и кавычки.</small>
      </template>
      <template v-else>
        <p>
          {{ accountName(map.account) }} · Новых
          {{ preview.rows.filter((r) => !r.possible).length }}, возможных
          повторов {{ preview.rows.filter((r) => r.possible).length }}, уже
          загружено {{ preview.duplicates }}, ошибок {{ preview.issues.length }}
        </p>
        <small
          v-for="issue in preview.issues"
          :key="issue"
        >{{ issue }}</small>
        <div
          v-for="row in preview.rows"
          :key="row.operation.id"
          class="row stack"
        >
          <label><input
                   v-model="row.selected"
                   type="checkbox"
                 >
            {{ row.operation.date }} · {{ types[row.operation.type] }} ·
            {{ money(row.operation.amount) }}
            {{ row.possible ? '· Возможный повтор' : '' }}</label>
          <h-input
            v-model="row.operation.name"
            label="Название"
          />
          <category-picker
            v-model="row.operation.category"
            label="Категория"
            :type="row.operation.type"
          />
        </div>
        <h-button
          :disabled="!selected.length"
          :loading="busy"
          @click="saveImport"
        >
          Импортировать · {{ selected.length }}
        </h-button>
        <h-button
          variant="ghost"
          @click="preview = undefined"
        >
          Вернуться к настройке
        </h-button>
      </template>
      <p
        v-if="error"
        role="alert"
      >
        {{ error }}
      </p>
    </div>
  </h-dialog>
</template>
