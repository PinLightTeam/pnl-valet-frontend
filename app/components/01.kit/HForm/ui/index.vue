<script setup lang="ts">
withDefaults(defineProps<{
  as?: 'form' | 'div'
  error?: string
}>(), { as: 'form', error: '' })
const element = ref<HTMLElement>()
defineExpose({ element })
</script>

<template>
  <component
    :is="as"
    ref="element"
    class="hui-form"
  >
    <slot />
    <p
      v-if="error"
      class="hui-form__error"
      role="alert"
    >
      {{ error }}
    </p>
    <div
      v-if="$slots.actions"
      class="hui-form__actions"
    >
      <slot name="actions" />
    </div>
  </component>
</template>

<style lang="scss" src="./style.scss" />
