<script setup lang="ts">
import { options, themes } from '~/components/00.shared/lib'
import { book, save } from '~/components/00.shared/stores'
import AccountSync from '~/components/02.features/settings/AccountSync'
import Backup from '~/components/02.features/settings/Backup'
import Categories from '~/components/02.features/settings/Categories'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
</script>

<template>
  <page-title
    compact
    title="Настройки"
    description="Аккаунт, оформление, резервные копии и категории."
  />
  <div class="settings-spread">
    <account-sync class="settings-spread__wide" />
    <h-card class="stack settings-spread__appearance">
      <h2 class="actions">
        <h-icon name="settings" />Оформление
      </h2>
      <div class="grid">
        <h-select
          label="Тема"
          :model-value="book.theme"
          :options="options(themes)"
          @update:model-value="
            (v) =>
              save((s) => {
                s.theme = v as keyof typeof themes
              })
          "
        />
      </div>
    </h-card>
    <backup />
    <categories class="settings-spread__wide" />
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
