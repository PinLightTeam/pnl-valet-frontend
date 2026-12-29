<script setup lang="ts">
import { balance, creditStatus, free, kinds, money } from '~/components/00.shared/lib'
import { book } from '~/components/00.shared/stores'
import { openAccountEditor } from '~/components/02.features/ledger/AccountEditor'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
</script>

<template>
  <page-title
    title="Счета"
    description="Остатки, накопления и кредитные лимиты."
  >
    <h-button
      aria-label="+ Добавить счёт"
      @click="openAccountEditor()"
    >
      <h-icon
        name="plus"
        :size="18"
      />
      Добавить счёт
    </h-button>
  </page-title>
  <div class="stack">
    <div class="accounts__grid">
      <h-card
        v-for="a in book.accounts"
        :key="a.id"
        class="accounts__card"
      >
        <div>
          <span class="actions">
            <h-icon :name="a.kind === 'savings' ? 'shield' : a.kind === 'cash' ? 'wallet' : 'card'" />
            <small>{{ kinds[a.kind] }} {{ a.archived ? '· Архив' : '' }}</small>
          </span>
          <h2>{{ a.name }}</h2>
        </div>
        <div>
          <small>Остаток</small>
          <strong class="accounts__balance">
            <h-money :value="balance(book, a)" />
          </strong>
          <small v-if="a.kind === 'credit'">
            Лимит <h-money :value="a.limit" /> · Доступно
            <h-money :value="creditStatus(book, a).available" />
          </small>
          <small v-if="a.kind === 'savings' && a.opening !== null">
            Свободно <h-money :value="free(book, a)" />
          </small>
          <p
            v-if="free(book, a) < -a.limit"
            role="alert"
          >
            {{ a.kind === 'credit' ? 'Превышен лимит' : 'Недостаточно средств' }}
          </p>
        </div>
        <small>На {{ a.date }} · {{ money(a.opening) }}</small>
        <div class="line accounts__actions">
          <nuxt-link :to="{ path: '/operations', query: { account: a.id } }">
            История
          </nuxt-link>
          <h-button
            variant="secondary"
            @click="openAccountEditor(a)"
          >
            Изменить
          </h-button>
        </div>
      </h-card>
    </div>
    <h-card
      v-if="!book.accounts.length"
      class="accounts__empty"
    >
      <h-icon
        name="wallet"
        :size="36"
      />
      <h2>Пока нет счетов</h2>
      <p>Добавьте счёт и укажите начальный остаток.</p>
    </h-card>
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
