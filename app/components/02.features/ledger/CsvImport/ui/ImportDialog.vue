<script setup lang="ts">
import type { useCsv } from '../model'
import { accountName, choices } from '~/components/00.shared/composables'
import { money, options, types } from '~/components/00.shared/lib'
import { active, busy } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'

const props = defineProps<{ model: ReturnType<typeof useCsv>, onPdf?: () => void, onSaved?: () => void }>()
const {
  map,
  read,
  inspect,
  preview,
  columns,
  selected,
  commit,
  error,
} = props.model
async function saveImport() {
  if (await commit())
    props.onSaved?.()
}
</script>

<template>
  <h-form
    as="div"
    :error="error"
  >
    <template v-if="!preview">
      <h-button
        v-if="onPdf"
        variant="secondary"
        @click="onPdf"
      >
        PDF · Т-Банк
      </h-button>
      <strong v-if="onPdf">CSV</strong>
      <small>
        UTF-8 с заголовком. Одна операция на строку. Поддерживаются доходы и
        расходы. Переводы, возвраты и компенсации исключите и внесите вручную.
      </small>
      <h-file-input
        label="Выписка"
        accept=".csv"
        button-label="Выбрать CSV"
        @change="read"
      />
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
      >
        {{ issue }}
      </small>
      <div
        v-for="row in preview.rows"
        :key="row.operation.id"
        class="row stack"
      >
        <label>
          <input
            v-model="row.selected"
            type="checkbox"
          >
          {{ row.operation.date }} · {{ types[row.operation.type] }} ·
          {{ money(row.operation.amount) }}
          {{ row.possible ? '· Возможный повтор' : '' }}
        </label>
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
    </template>
    <template
      v-if="preview || columns.length >= 3"
      #actions
    >
      <h-button
        v-if="!preview"
        @click="inspect"
      >
        Проверить строки
      </h-button>
      <template v-else>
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
    </template>
  </h-form>
</template>

<style lang="scss" scoped src="./style.scss" />
