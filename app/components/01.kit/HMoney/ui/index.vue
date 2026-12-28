<script setup lang="ts">
import { money } from '~/components/00.shared/lib'
import { useAmountMotion } from '../model/motion'

const props = defineProps<{ value: number | null, masked?: boolean }>()
const { displayed, moving, reserve } = useAmountMotion(() => props.value, () => !!props.masked)
const target = computed(() => props.masked ? '••••••' : money(props.value))
const visible = computed(() => props.masked ? '••••••' : money(displayed.value))
</script>

<template>
  <span
    class="hui-money"
    :data-reserve="masked ? '••••••' : reserve || target"
    :data-moving="moving"
    :aria-label="target"
  >
    <span class="hui-money__value">{{ visible }}</span>
  </span>
</template>

<style lang="scss" scoped src="./style.scss" />
