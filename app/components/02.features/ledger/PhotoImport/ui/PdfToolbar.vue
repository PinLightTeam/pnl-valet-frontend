<script setup lang="ts">
import type { usePhotoImport } from '../model'
import type { useQueues } from '../model/queues'
import PdfGroups from './PdfGroups.vue'

const props = defineProps<{ model: ReturnType<typeof usePhotoImport>, queues: ReturnType<typeof useQueues> }>()
const emit = defineEmits<{ ready: [] }>()
const {
  group,
  filter,
  filters,
  filtered,
  page,
  pages,
} = props.queues
</script>

<template>
  <pdf-groups
    v-model="group"
    :model="model"
  />
  <small>{{ filters.slice(1, 7).map(item => item.label).join(' · ') }}</small>
  <h-select
    v-model="filter"
    label="Показать"
    :options="filters"
  />
  <h-button
    size="sm"
    variant="secondary"
    @click="emit('ready')"
  >
    Импортировать готовые
  </h-button>
  <small>Категории необязательны. Неразобранные движения влияют только на баланс. Проверьте остатки и подтвердите импорт.</small>
  <div>
    <h-button
      size="sm"
      :disabled="page <= 1"
      @click="page--"
    >
      Назад
    </h-button>
    {{ page }} / {{ pages }} · {{ filtered.length }}
    <h-button
      size="sm"
      :disabled="page >= pages"
      @click="page++"
    >
      Далее
    </h-button>
  </div>
</template>
