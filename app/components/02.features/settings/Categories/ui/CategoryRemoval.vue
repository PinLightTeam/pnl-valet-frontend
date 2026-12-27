<script setup lang="ts">
import type { removalPlan } from '~/components/00.shared/lib/categoryRemoval'
import { title } from '~/components/00.shared/composables'
import { busy, error } from '~/components/00.shared/stores'
import { HButton, HSelect } from '~/ui'

defineProps<{ removal: ReturnType<typeof removalPlan> }>()
const emit = defineEmits<{ archive: [], cancel: [], remove: [destination: string] }>()
const destination = ref('')
</script>

<template>
  <div
    class="stack catalog-removal"
  >
    <strong>{{ removal.source.name }}</strong>
    <p>Подкатегорий — {{ removal.children.length }}. Операций — {{ removal.operations.length }}.</p>
    <p v-if="removal.children.length">
      Вместе с группой будут удалены все подкатегории: {{ removal.children.map(c => c.name).join(', ') }}.
    </p>
    <p>Удаление необратимо. История операций сохранится.</p>
    <template v-if="removal.operations.length">
      <template v-if="removal.destinations.length">
        <p>Выберите, куда перенести все операции, включая возвраты.</p>
        <h-select
          v-model="destination"
          label="Перенести в"
          :options="removal.destinations.map(c => ({ value: c.id, label: title(c.id) }))"
        />
      </template>
      <p v-else>
        Для переноса нужна другая активная категория того же типа.
      </p>
      <h-button
        v-if="!removal.source.archived"
        variant="secondary"
        :disabled="busy"
        @click="emit('archive')"
      >
        В архив
      </h-button>
    </template>
    <p
      v-if="error"
      role="alert"
    >
      {{ error }}
    </p>
    <h-button
      v-if="!removal.operations.length || removal.destinations.length"
      variant="danger"
      :disabled="!!removal.operations.length && !destination"
      :loading="busy"
      @click="emit('remove', destination)"
    >
      {{ removal.operations.length ? 'Перенести и удалить' : removal.children.length ? 'Удалить всю группу' : 'Удалить навсегда' }}
    </h-button>
    <h-button
      variant="secondary"
      :disabled="busy"
      @click="emit('cancel')"
    >
      Отмена
    </h-button>
  </div>
</template>
