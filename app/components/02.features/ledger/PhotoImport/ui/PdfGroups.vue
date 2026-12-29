<script setup lang="ts">
import type { usePhotoImport } from '../model'
import type { PhotoOperationType } from '../model/types'
import { choices } from '~/components/00.shared/composables'
import { options, types } from '~/components/00.shared/lib'
import { active } from '~/components/00.shared/stores'
import CategoryPicker from '../../CategoryPicker'
import { reusable } from '../model/groups'

const props = defineProps<{ model: ReturnType<typeof usePhotoImport> }>()
const key = defineModel<string>({ required: true })
const {
  groups,
  account,
  enabled,
  warning,
  clearRules,
  apply,
} = props.model
const page = ref(0)
const chunk = computed(() => groups.value.slice(page.value * 10, page.value * 10 + 10))
const list = computed(() => groups.value.find(items => items[0]?.pdf?.key === key.value))
const first = computed(() => list.value?.[0])
const kind = ref<PhotoOperationType>('')
const target = ref('')
const remember = ref(false)
const done = ref(false)
const available = computed(() => {
  const kind = first.value?.pdf?.kind

  if (kind === 'compensation' || kind === 'refund')
    return options({ refund: types.refund, compensation: 'Компенсация', unresolved: types.unresolved })

  return options({ ...types, compensation: 'Компенсация' }).filter(item => first.value?.incomingTransfer ? item.value !== 'expense' : ['transfer', 'expense', 'unresolved'].includes(item.value))
})
const canRemember = computed(() => first.value && reusable(first.value, { type: kind.value, target: target.value }))
watch([key, account], () => {
  const row = first.value
  kind.value = row?.type ?? ''
  target.value = row?.category || row?.account || row?.to || ''
  remember.value = false
  done.value = false
})
function confirmGroup() {
  if (list.value) {
    apply(
      list.value,
      { type: kind.value, target: target.value },
      remember.value,
    )
    done.value = true
  }
}
</script>

<template>
  <div class="pdf-groups">
    <details v-if="groups.length">
      <summary>Группы · {{ groups.length }}</summary>
      <div class="pdf-groups__list">
        <button
          v-for="items in chunk"
          :key="items[0]!.id"
          type="button"
          :aria-pressed="key === items[0]!.pdf!.key"
          @click="key = items[0]!.pdf!.key!"
        >
          <span>{{ items[0]!.name }}</span>
          <strong>{{ items.length }}</strong>
        </button>
      </div>
      <div v-if="groups.length > 10">
        <h-button
          size="sm"
          :disabled="!page"
          @click="page--"
        >
          Предыдущие
        </h-button>
        {{ page + 1 }} / {{ Math.ceil(groups.length / 10) }}
        <h-button
          size="sm"
          :disabled="(page + 1) * 10 >= groups.length"
          @click="page++"
        >
          Следующие
        </h-button>
      </div>
    </details>
    <div
      v-if="first && list"
      class="stack"
    >
      <strong>{{ first.name }} · {{ list.length }}</strong>
      <h-button
        size="sm"
        variant="ghost"
        @click="key = ''"
      >
        Все операции
      </h-button>
      <h-select
        :model-value="kind"
        label="Тип группы"
        :options="available"
        @update:model-value="kind = $event as PhotoOperationType; target = ''; done = false"
      />
      <category-picker
        v-if="kind === 'expense' || kind === 'income'"
        v-model="target"
        label="Категория группы"
        :type="kind"
        allow-empty
        @update:model-value="done = false"
      />
      <h-select
        v-else-if="kind === 'transfer'"
        v-model="target"
        :label="first.incomingTransfer ? 'Откуда' : 'Куда'"
        :options="choices(active.filter(a => a.id !== account))"
        @update:model-value="done = false"
      />
      <small v-else-if="kind === 'refund' || kind === 'compensation'">Укажите исходные расходы в каждой строке.</small>
      <label v-if="enabled && canRemember">
        <input
          v-model="remember"
          type="checkbox"
          @change="done = false"
        > Запомнить после импорта на этом устройстве
      </label>
      <small>Изменятся все строки группы, включая индивидуальные правки. Готовые будут выбраны.</small>
      <h-button
        :disabled="!kind || (kind === 'transfer' && !target) || done"
        @click="confirmGroup"
      >
        {{ done ? 'Применено' : 'Подтвердить для группы' }} · {{ list.length }}
      </h-button>
    </div>
    <small
      v-if="warning"
      role="status"
    >
      {{ warning }}
    </small>
    <details>
      <summary>Локальные правила</summary>
      <small>Действуют для счёта выписки. В резервную копию не входят. История категорий учитывается отдельно.</small>
      <h-button
        size="sm"
        variant="ghost"
        @click="clearRules"
      >
        Сбросить правила
      </h-button>
    </details>
  </div>
</template>

<style lang="scss">
.pdf-groups {
  display: grid;
  width: 100%;
  grid-template-columns: minmax(0, 1fr);
  gap: 8px;
  summary {
    cursor: pointer;
    color: var(--hui-accent);
  }
  &__list {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 4px;
    margin: 8px 0;
    button {
      display: flex;
      justify-content: space-between;
      gap: 8px;
      border: 0;
      padding: 8px;
      background: var(--hui-surface);
      color: var(--hui-text);
      text-align: left;
      overflow-wrap: anywhere;
      cursor: pointer;
      &[aria-pressed='true'] {
        color: var(--hui-accent);
      }
    }
  }
}
</style>
