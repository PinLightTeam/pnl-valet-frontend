<script setup lang="ts">
import { accents, options, themes } from '~/components/00.shared/lib'
import { book, save } from '~/components/00.shared/stores'
import AccountSync from '~/components/02.features/settings/AccountSync'
import Backup from '~/components/02.features/settings/Backup'
import Categories from '~/components/02.features/settings/Categories'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
</script>

<template>
  <page-title
    title="Настройки"
    description="Аккаунт, оформление, резервные копии и категории."
  />
  <div class="stack">
    <account-sync />
    <h-card class="stack">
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
        <h-select
          label="Акцент"
          :model-value="book.accent"
          :options="options(accents)"
          @update:model-value="
            (v) =>
              save((s) => {
                s.accent = v as keyof typeof accents
              })
          "
        />
      </div>
    </h-card>
    <backup />
    <categories />
  </div>
</template>
