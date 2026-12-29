<script setup lang="ts">
import { useAccountSync } from '../model'

const config = useRuntimeConfig().public
const {
  primaryId,
  verified,
  count,
  busy,
  error,
  connect,
  disconnect,
} = useAccountSync()
</script>

<template>
  <h-card class="account-sync">
    <div class="account-sync__header">
      <h2 class="actions">
        <h-icon name="user" /> Аккаунт и синхронизация
      </h2>
      <h-badge :tone="verified ? 'success' : 'neutral'">
        {{ verified ? 'Гостевой аккаунт' : primaryId ? 'Требуется проверка' : 'Локальный режим' }}
      </h-badge>
    </div>
    <div class="account-sync__row">
      <div class="account-sync__text">
        <strong>Аккаунт</strong>
        <p v-if="!config.walletApiEnabled">
          API не настроен. Кошелёк работает локально.
        </p>
        <p v-else-if="verified">
          Подключение подтверждено. Счетов на сервере: {{ count }}.
        </p>
        <p v-else>
          Можно подключить гостевой аккаунт без регистрации. Текущий кошелёк останется на устройстве.
        </p>
      </div>
      <div class="account-sync__actions">
        <h-button
          size="sm"
          :loading="busy"
          :disabled="!config.walletApiEnabled"
          @click="connect"
        >
          {{ primaryId ? 'Проверить аккаунт' : 'Подключить аккаунт' }}
        </h-button>
        <h-button
          v-if="primaryId"
          size="sm"
          variant="secondary"
          :disabled="busy"
          @click="disconnect"
        >
          Отключить
        </h-button>
      </div>
    </div>
    <div
      v-if="error"
      class="account-sync__error"
      role="alert"
    >
      {{ error }}
    </div>
    <div class="account-sync__row">
      <div class="account-sync__text">
        <strong>Синхронизация данных</strong>
        <p>Пока недоступна. Счета, операции и цели сохраняются локально; перенос и привязка других устройств появятся позже.</p>
      </div>
      <h-badge>Локально</h-badge>
    </div>
    <p class="account-sync__note">
      Отключение прекращает проверку аккаунта в этом браузере, но не удаляет серверную сессию или данные.
    </p>
  </h-card>
</template>

<style lang="scss" src="./style.scss" />
