<script setup lang="ts">
import {
  book,
  error,
  load,
  ready,
  save,
} from '~/components/00.shared/stores'
import {
  HBadge,
  HButton,
  HIcon,
  HNavbar,
} from '~/ui'

const route = useRoute()
const { $pwa } = useNuxtApp()
const offlineError = computed(() => $pwa?.registrationError ?? false)
const items = [
  { id: '/', label: 'Обзор', icon: 'home' },
  { id: '/operations', label: 'Операции', icon: 'list-check' },
  { id: '/accounts', label: 'Счета', icon: 'card' },
  { id: '/plan', label: 'Мой план', icon: 'plan' },
  { id: '/analytics', label: 'Аналитика', icon: 'stats-up' },
  { id: '/settings', label: 'Настройки', icon: 'settings' },
]
const path = computed(() => route.path.replace(/\/$/, '') || '/')
const title = computed(() => items.find(i => i.id === path.value)?.label)
const date = new Intl.DateTimeFormat('ru-RU', {
  month: 'long',
  year: 'numeric',
}).format(new Date()).replace(/ г\.$/, '')
function toggleTheme() {
  save((s) => {
    s.theme = s.theme === 'light' ? 'dark' : 'light'
  })
}
</script>

<template>
  <div class="valet shell">
    <aside class="sidebar">
      <h-navbar
        :model-value="path"
        :items="items.slice(0, 5)"
        :secondary="items.slice(5)"
        logo-label="PnL Valet — на главную"
        @logo="navigateTo('/')"
        @update:model-value="navigateTo($event)"
      >
        <template #logo>
          <span class="brand">
            <span class="brand-mark">
              <h-icon name="wallet" />
            </span>
            <span class="brand-copy">
              <strong>PnL Valet<span class="brand-dot">.</span></strong>
              <small>Личные финансы</small>
            </span>
          </span>
        </template>
        <template #icon="{ item }">
          <h-icon :name="items.find((i) => i.id === item.id)!.icon" />
        </template>
      </h-navbar>
    </aside>
    <main>
      <header class="topbar">
        <div class="breadcrumb">
          PnL Valet
          <h-icon
            name="chevron-right"
            :size="13"
          />
          <span>{{ title }}</span>
        </div>
        <div class="top-actions">
          <h-badge>{{ date }}</h-badge>
          <h-button
            icon
            variant="secondary"
            aria-label="Переключить тему"
            :disabled="!ready"
            @click="toggleTheme"
          >
            <h-icon
              :name="book.theme === 'light' ? 'weather-moon' : 'weather-sun'"
              :size="17"
            />
          </h-button>
          <h-button
            icon
            variant="ghost"
            class="mobile-action"
            aria-label="Настройки"
            @click="navigateTo('/settings')"
          >
            <h-icon
              name="settings"
              :size="19"
            />
          </h-button>
        </div>
      </header>
      <div class="content">
        <div
          :key="path"
          class="page-view"
        >
          <div
            v-if="error"
            role="alert"
          >
            {{ error }}
            <h-button
              variant="secondary"
              @click="load"
            >
              Обновить
            </h-button>
          </div>
          <small v-if="offlineError">
            Не удалось сохранить оболочку для работы без сети.
          </small>
          <slot v-if="ready" />
          <p v-else-if="!error">
            Открываем данные…
          </p>
        </div>
      </div>
    </main>
  </div>
</template>

<style lang="scss" src="./style.scss"></style>
