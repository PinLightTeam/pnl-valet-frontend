<script setup lang="ts">
import { choices } from '~/components/00.shared/composables'
import { book } from '~/components/00.shared/stores'
import { HDatePicker, HSelect } from '~/ui'

const account = defineModel<string>('account', { required: true })
const from = defineModel<string>('from', { required: true })
const until = defineModel<string>('until', { required: true })
</script>

<template>
  <h-select
    v-model="account"
    label="Счёт"
    :options="[{ value: '', label: 'Все счета' }, ...choices(book.accounts)]"
  />
  <h-date-picker
    v-model="from"
    label="С даты"
  />
  <h-date-picker
    v-model="until"
    label="До (не включая)"
  />
</template>
