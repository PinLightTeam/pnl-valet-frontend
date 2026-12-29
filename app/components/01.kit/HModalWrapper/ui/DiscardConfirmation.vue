<script setup lang="ts">
const props = defineProps<{ onContinue: () => void, onDiscard: () => void, onFinished: () => void }>()
onUnmounted(props.onFinished)
</script>

<template>
  <h-form as="div">
    <p>Несохранённые изменения будут потеряны.</p>
    <template #actions>
      <h-button @click="onContinue">
        Продолжить редактирование
      </h-button>
      <h-button
        variant="danger"
        @click="onDiscard"
      >
        Выйти без сохранения
      </h-button>
    </template>
  </h-form>
</template>
