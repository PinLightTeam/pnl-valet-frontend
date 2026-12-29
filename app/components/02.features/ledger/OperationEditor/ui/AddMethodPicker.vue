<script setup lang="ts">
import type { AddMethod } from '../model/add'

const emit = defineEmits<{ choose: [method: AddMethod] }>()

const methods = [
  {
    value: 'manual',
    title: 'Вручную',
    description: 'Расход, доход, перевод, возврат',
    icon: 'edit',
  },
  {
    value: 'file',
    title: 'Из файла',
    description: 'Выписка PDF или CSV',
    icon: 'folder',
  },
  {
    value: 'photo',
    title: 'По фото',
    description: 'Чек или скриншот операций',
    icon: 'camera',
  },
] as const
</script>

<template>
  <div class="add-methods">
    <button
      v-for="method in methods"
      :key="method.value"
      type="button"
      class="add-methods__item"
      :aria-label="method.title"
      :aria-description="method.description"
      @click="emit('choose', method.value)"
    >
      <span class="add-methods__icon">
        <h-icon
          :name="method.icon"
          :size="20"
        />
      </span>
      <span class="add-methods__text">
        <strong>{{ method.title }}</strong>
        <small>{{ method.description }}</small>
      </span>
      <h-icon
        class="add-methods__arrow"
        name="chevron-right"
        :size="16"
      />
    </button>
  </div>
</template>

<style lang="scss" scoped src="./add-methods.scss" />
