<script setup lang="ts">
import type { PhotoSource } from '../model/types'

const props = defineProps<{ files: File[], sources: PhotoSource[], busy: boolean }>()
const emit = defineEmits<{ read: [event: Event], reparse: [] }>()
const selected = ref(-1)
const editor = ref<HTMLTextAreaElement>()
const source = computed(() => props.sources.find(item => item.index === selected.value))
const previews = shallowRef<{ name: string, size: number, url: string }[]>([])
const preview = computed(() => previews.value[selected.value])

function clear() {
  for (const item of previews.value)
    URL.revokeObjectURL(item.url)
}

watch(
  () => props.files,
  (files) => {
    selected.value = -1
    clear()
    previews.value = files.map(file => ({ name: file.name, size: Math.ceil(file.size / 1024), url: URL.createObjectURL(file) }))
  },
  { immediate: true },
)

async function inspect(index: number, line: number) {
  selected.value = index
  await nextTick()
  const field = editor.value

  if (!field)
    return

  const start = field.value.split('\n').slice(0, line).join('\n').length + Number(line > 0)
  const end = field.value.indexOf('\n', start)
  field.focus()
  field.setSelectionRange(start, end < 0 ? field.value.length : end)
  field.scrollIntoView({ block: 'center' })
}

defineExpose({ inspect })
onBeforeUnmount(clear)
</script>

<template>
  <div class="stack photo-upload">
    <h-file-input
      label="Фотографии операций"
      accept="image/*"
      icon="camera"
      multiple
      :show-name="false"
      :disabled="busy"
      :button-label="previews.length ? 'Выбрать другие фото' : 'Выбрать фотографии'"
      @change="emit('read', $event)"
    />
    <div
      v-if="previews.length"
      class="photo-upload__previews"
    >
      <button
        v-for="(item, index) in previews"
        :key="item.url"
        type="button"
        :aria-expanded="selected === index"
        @click="selected = selected === index ? -1 : index"
      >
        <img
          :src="item.url"
          alt=""
        >
        <span>{{ item.name }}</span>
        <small>{{ item.size }} КБ</small>
        <h-icon
          name="chevron-down"
          :size="16"
        />
      </button>
    </div>
    <div
      v-if="preview"
      class="photo-upload__compare"
    >
      <div class="photo-upload__original">
        <img
          :src="preview.url"
          :alt="preview.name"
        >
      </div>
      <div
        v-if="source && !busy"
        class="stack"
      >
        <label>
          Распознанный текст
          <textarea
            ref="editor"
            v-model="source.text"
            rows="10"
          />
        </label>
        <small>Пересборка по тексту всех фото сбросит правки операций и выбор строк.</small>
        <h-button
          variant="secondary"
          size="sm"
          @click="emit('reparse')"
        >
          Пересобрать список
        </h-button>
      </div>
    </div>
    <small v-if="!sources.length">До 5 фото по 15 МБ. Лучше всего читаются скриншоты истории операций.</small>
  </div>
</template>
