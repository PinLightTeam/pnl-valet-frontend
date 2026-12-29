<script setup lang="ts">
import type { useOperationEditor } from '../model'
import { title } from '~/components/00.shared/composables'
import { book } from '~/components/00.shared/stores'
import CategoryPicker from '~/components/02.features/ledger/CategoryPicker'
import CsvImport from '~/components/02.features/ledger/CsvImport'

const props = defineProps<{ model: ReturnType<typeof useOperationEditor>, onSaved?: () => void }>()
const {
  quick,
  draft,
  amount,
  original,
  accounts,
  expenses,
  confirming,
  commit,
  remove,
  open,
  options,
  types,
  today,
  busy,
  error,
} = props.model
const fast = computed(() => !original.value && draft.value?.type === 'expense')
const photo = ref('')
const file = ref<HTMLInputElement>()
function clearPhoto() {
  if (photo.value)
    URL.revokeObjectURL(photo.value)

  photo.value = ''
}
function preview(event: Event) {
  const input = event.target as HTMLInputElement
  const image = input.files?.[0]

  if (!image)
    return

  clearPhoto()
  photo.value = URL.createObjectURL(image)
  input.value = ''
}
onBeforeUnmount(clearPhoto)
</script>

<template>
  <form
    v-if="draft"
    class="stack"
    @submit.prevent="commit"
  >
    <h-input
      v-model="amount"
      autofocus
      required
      format="decimal"
      label="Сумма, ₽"
      placeholder="0"
    />
    <div
      v-if="!original"
      class="sources"
    >
      <csv-import
        :account="draft.account"
        @saved="open = false; props.onSaved?.()"
      />
      <h-button
        variant="secondary"
        @click="file?.click()"
      >
        По фото
      </h-button>
      <input
        ref="file"
        hidden
        type="file"
        accept="image/*"
        @change="preview"
      >
    </div>
    <div
      v-if="photo"
      class="receipt"
    >
      <img
        :src="photo"
        alt="Чек"
      >
      <small>Введите данные вручную. Фото не сохраняется.</small>
      <h-button
        variant="ghost"
        size="sm"
        @click="clearPhoto"
      >
        Убрать фото
      </h-button>
    </div>
    <h-select
      v-model="draft.type"
      label="Тип операции"
      :options="options(types)"
      @update:model-value="
        draft.category = '';
        draft.refund = '';
        draft.to = ''
      "
    />
    <h-select
      v-model="draft.account"
      label="Счёт"
      :options="accounts"
    />
    <h-select
      v-if="draft.type === 'transfer'"
      v-model="draft.to"
      label="Куда"
      :options="accounts.filter((a) => a.value !== draft!.account)"
    />
    <h-select
      v-else-if="draft.type === 'refund'"
      v-model="draft.refund"
      label="Исходный расход"
      :options="expenses"
    />
    <category-picker
      v-else
      v-model="draft.category"
      label="Категория / подкатегория"
      :type="draft.type"
    />
    <div
      v-if="fast && quick.length"
      class="shortcuts"
    >
      <h-button
        v-for="c in quick"
        :key="c.id"
        size="sm"
        :title="title(c.id)"
        :aria-pressed="draft.category === c.id"
        :variant="draft.category === c.id ? 'primary' : 'secondary'"
        @click="draft.category = c.id"
      >
        {{ c.name }}
      </h-button>
    </div>
    <nuxt-link
      v-else-if="fast && !book.categories.some(c => !c.archived && !c.parent && c.type === 'expense')"
      to="/settings"
    >Добавить категорию в настройках</nuxt-link>
    <details
      v-if="fast"
      :key="draft.id"
    >
      <summary>Название и дата</summary>
      <h-input
        v-model="draft.name"
        label="Название"
        placeholder="Как у категории"
        maxlength="120"
      />
      <h-date-picker
        v-model="draft.date"
        required
        :max="today()"
        label="Дата"
      />
    </details>
    <template v-else>
      <h-input
        v-model="draft.name"
        required
        label="Название"
        maxlength="120"
      />
      <h-date-picker
        v-model="draft.date"
        required
        :max="today()"
        label="Дата"
      />
    </template>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
    <h-button
      type="submit"
      :loading="busy"
    >
      Сохранить
    </h-button>
    <h-button
      v-if="original"
      variant="danger"
      @click="confirming = true"
    >
      Удалить
    </h-button>
    <div
      v-if="confirming"
      class="stack"
    >
      <p>Подтвердите удаление. Для перевода будут удалены обе проводки.</p>
      <h-button
        variant="danger"
        @click="remove"
      >
        Подтвердить удаление
      </h-button>
      <h-button
        variant="ghost"
        @click="confirming = false"
      >
        Отмена
      </h-button>
    </div>
  </form>
</template>

<style lang="scss" scoped src="./style.scss" />
