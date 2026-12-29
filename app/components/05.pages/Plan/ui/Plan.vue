<script setup lang="ts">
import Budget from '~/components/02.features/planning/Budget'
import Goals from '~/components/02.features/planning/Goals'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
</script>

<template>
  <page-title
    compact
    title="Мой план"
    description="Бюджет на месяц и цели накоплений."
  />
  <div class="plan-spread">
    <budget />
    <goals />
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
