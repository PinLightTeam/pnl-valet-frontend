<script setup lang="ts">
import type { usePhotoImport } from '../model'
import { choices } from '~/components/00.shared/composables'
import { today } from '~/components/00.shared/lib'
import { active, busy } from '~/components/00.shared/stores'
import { useQueues } from '../model/queues'
import PdfToolbar from './PdfToolbar.vue'
import PhotoRow from './PhotoRow.vue'
import PhotoUpload from './PhotoUpload.vue'
import ReviewTotals from './ReviewTotals.vue'

const props = defineProps<{ model: ReturnType<typeof usePhotoImport>, onSaved?: () => void }>()
const {
  account,
  pdf,
  totals,
  enabled,
  choose,
  repeats,
  files,
  sources,
  rows,
  issues,
  duplicates,
  recognizing,
  progress,
  status,
  selected,
  accountHints,
  mappedAccount,
  mapAccount,
  missingDate,
  applyDate,
  hasIssues,
  keepReady,
  canSave,
  read,
  recognize,
  reparse,
  commit,
  error,
  stop,
} = props.model

const reviewing = computed(() => (!!totals.value || sources.value.length > 0) && !recognizing.value)
const queues = useQueues(props.model)
const { visible } = queues
const balances = ref<HTMLElement>()
async function ready() {
  choose()
  await nextTick()
  balances.value?.querySelector('.photo-import__totals')?.scrollIntoView({ block: 'nearest' })
}
const expanded = ref('')
const settings = ref<HTMLDetailsElement>()
const upload = ref<InstanceType<typeof PhotoUpload>>()
const mapping = ref(false)
const missing = computed(() => rows.value.some(row => !row.date))

async function inspect(index: number, id: string) {
  if (settings.value)
    settings.value.open = true

  await nextTick()
  upload.value?.inspect(index, Number(id.split('-').at(-1)))
}

async function saveImport() {
  if (await commit())
    props.onSaved?.()
}
</script>

<template>
  <h-form
    as="div"
    class="photo-import"
    :class="{ 'photo-import--review': reviewing }"
    :error="error"
  >
    <div class="photo-import__body">
      <component
        :is="reviewing ? 'details' : 'div'"
        ref="settings"
        class="photo-import__settings"
      >
        <summary v-if="reviewing">
          {{ pdf ? 'Файл PDF' : `Файлы и распознанный текст · ${files.length}` }}
          <h-icon
            name="chevron-down"
            :size="16"
          />
        </summary>
        <div class="stack">
          <template v-if="pdf">
            <small>Т-Банк · Справка о движении средств с текстовым слоем. Файл обрабатывается локально.</small>
            <label>
              <input
                v-model="enabled"
                type="checkbox"
                :disabled="reviewing || recognizing"
              > Использовать локальные правила для этой выписки
            </label>
            <h-file-input
              label="Выписка"
              accept=".pdf"
              button-label="Выбрать PDF"
              @change="read"
            />
          </template>
          <small v-if="!pdf && !reviewing">Фото распознаются на устройстве и не сохраняются. При первом запуске загрузятся языковые модели. Для возмещения от человека выберите «Перевод» → «Компенсация» и сохранённые исходные расходы. Для возврата покупки укажите исходный расход.</small>
          <photo-upload
            v-if="!pdf"
            ref="upload"
            :files="files"
            :sources="sources"
            :busy="recognizing"
            @read="read"
            @reparse="reparse"
          />
          <h-select
            v-if="!pdf || !reviewing"
            v-model="account"
            :label="pdf ? 'Счёт выписки' : 'Счёт по умолчанию'"
            :disabled="recognizing"
            :options="choices(active)"
          />
        </div>
      </component>
      <div
        v-if="recognizing"
        class="stack"
        role="status"
        aria-live="polite"
      >
        <small>{{ status }} · {{ progress }}%</small>
        <progress
          :value="progress"
          max="100"
        />
        <h-button
          variant="ghost"
          @click="stop"
        >
          Остановить распознавание
        </h-button>
      </div>
      <p
        v-for="issue in issues"
        :key="issue"
        role="alert"
        class="photo-row__issue"
      >
        {{ issue }}
      </p>
      <template v-if="reviewing">
        <section class="photo-import__operations">
          <div class="photo-import__summary">
            <strong>Найдено: {{ pdf ? rows.length + duplicates : rows.length }} · Уже импортировано: {{ duplicates }}</strong>
            <pdf-toolbar
              v-if="pdf"
              :queues="queues"
              :model="model"
              @ready="ready"
            />
            <small v-else>Нажмите на операцию для правки. «Сегодня» и «вчера» отсчитываются от текущего дня.</small>
            <h-button
              v-if="hasIssues"
              size="sm"
              variant="secondary"
              @click="keepReady"
            >
              Оставить только готовые
            </h-button>
          </div>
          <p v-if="!rows.length && !duplicates">
            Не удалось выделить операции. Исправьте распознанный текст: одна строка с датой, затем название и сумма со знаком (например, Кофе -450 ₽).
          </p>
          <div class="photo-import__list">
            <photo-row
              v-for="row in visible"
              :key="row.id"
              :repeats="repeats"
              :model-value="row"
              :account="account"
              :rows="rows"
              :expanded="expanded === row.id"
              @inspect="inspect"
              @toggle="expanded = expanded === row.id ? '' : row.id"
              @update:model-value="rows[rows.indexOf(row)] = $event"
            />
          </div>
        </section>
        <div
          ref="balances"
          class="photo-import__sidebar"
        >
          <div
            v-if="accountHints.length || missing"
            class="photo-import__options"
          >
            <button
              type="button"
              :aria-expanded="mapping"
              @click="mapping = !mapping"
            >
              Карты и счета {{ missing ? '· Нужна дата' : '' }}
              <h-icon
                name="chevron-down"
                :size="16"
              />
            </button>
            <div
              class="stack"
              :class="{ 'is-collapsed': !mapping }"
            >
              <strong v-if="accountHints.length">Сопоставьте карты и счета</strong>
              <div
                v-if="accountHints.length"
                class="stack photo-import__mapping"
              >
                <div class="photo-import__mapping-grid">
                  <h-select
                    v-for="hint in accountHints"
                    :key="hint"
                    :label="hint"
                    :model-value="mappedAccount(hint)"
                    :options="choices(active)"
                    @update:model-value="mapAccount(hint, $event)"
                  />
                </div>
              </div>
              <div
                v-if="missing"
                class="stack photo-import__mapping"
              >
                <small>На фрагменте экрана нет даты. Укажите дату для строк без даты или выберите её отдельно у каждой операции.</small>
                <h-date-picker
                  v-model="missingDate"
                  label="Дата для остальных строк"
                  :max="today()"
                />
                <h-button
                  variant="secondary"
                  :disabled="!missingDate"
                  @click="applyDate"
                >
                  Применить дату
                </h-button>
              </div>
            </div>
          </div>
          <review-totals :model="model" />
        </div>
      </template>
    </div>
    <template
      v-if="!recognizing"
      #actions
    >
      <h-button
        v-if="!reviewing"
        :disabled="!files.length || !account"
        @click="recognize"
      >
        Распознать операции
      </h-button>
      <h-button
        v-else
        :disabled="!canSave"
        :loading="busy"
        @click="saveImport"
      >
        Импортировать · {{ selected.length }}
      </h-button>
    </template>
  </h-form>
</template>

<style lang="scss" src="./style.scss" />
