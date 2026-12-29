<script setup lang="ts">
withDefaults(defineProps<{
  label: string
  accept: string
  buttonLabel?: string
  icon?: string
  multiple?: boolean
  disabled?: boolean
  showName?: boolean
}>(), {
  buttonLabel: 'Выбрать файл',
  icon: 'folder',
  showName: true,
})
const emit = defineEmits<{ change: [event: Event] }>()
const picker = ref<HTMLInputElement>()
const picking = ref(false)
const id = useId()
const names = ref<string[]>([])

function select(event: Event) {
  picking.value = false
  const input = event.target as HTMLInputElement

  if (!input.files?.length)
    return

  names.value = Array.from(input.files, file => file.name)
  emit('change', event)
  input.value = ''
}
</script>

<template>
  <div class="hui-file-input">
    <label :for="id">{{ label }}</label>
    <input
      :id="id"
      ref="picker"
      hidden
      type="file"
      :aria-label="label"
      :accept="accept"
      :multiple="multiple"
      :disabled="disabled"
      :data-picking="picking || undefined"
      @click="picking = true"
      @cancel="picking = false"
      @change="select"
    >
    <h-button
      variant="secondary"
      :disabled="disabled"
      @click="picker?.click()"
    >
      <h-icon
        :name="icon"
        :size="18"
      />
      {{ buttonLabel }}
    </h-button>
    <small v-if="showName && names.length">{{ names.join(', ') }}</small>
  </div>
</template>

<style lang="scss" src="./style.scss" />
