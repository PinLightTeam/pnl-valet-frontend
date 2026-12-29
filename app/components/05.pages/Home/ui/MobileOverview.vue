<script setup lang="ts">
import type { useHome } from '../model'
import { kinds, money } from '~/components/00.shared/lib'

defineProps<{
  available: number | null
  overall: number | null
  cards: ReturnType<typeof useHome>['cards']['value']
  hidden: boolean
}>()
const emit = defineEmits<{ toggle: [], add: [] }>()
const selected = defineModel<string>('selected', { required: true })
</script>

<template>
  <section class="mobile-overview">
    <h-card class="overview-wallet home-total">
      <div class="line">
        <h2>Доступно сейчас</h2>
        <h-button
          icon
          variant="ghost"
          :aria-label="hidden ? 'Показать суммы' : 'Скрыть суммы'"
          @click="emit('toggle')"
        >
          <h-icon :name="hidden ? 'eye-off' : 'eye'" />
        </h-button>
      </div>
      <strong>
        <h-money
          :value="available"
          :masked="hidden"
        />
      </strong>
      <small class="home-total__overall">
        Общий баланс
        <b>{{ hidden ? '••••••' : money(overall) }}</b>
      </small>
      <small v-if="overall === null">
        Укажите начальные остатки в разделе «Счета».
      </small>
      <h-button
        class="home-add"
        size="lg"
        aria-label="+ Операция"
        @click="emit('add')"
      >
        Записать операцию
        <h-icon
          name="plus"
          :size="20"
        />
      </h-button>
    </h-card>
    <div class="section-head">
      <h2>Счета</h2>
      <nuxt-link to="/accounts">
        Все счета
        <h-icon
          name="chevron-right"
          :size="14"
        />
      </nuxt-link>
    </div>
    <div class="home-cards">
      <button
        v-for="a in cards"
        :key="a.id"
        type="button"
        :aria-pressed="selected === a.id"
        @click="selected = selected === a.id ? '' : a.id"
      >
        <span class="home-card__icon">
          <h-icon
            :name="a.kind === 'cash' ? 'wallet' : a.kind === 'savings' ? 'shield' : 'card'"
            :size="20"
          />
        </span>
        <span class="home-card__copy">
          <b>{{ a.name }}</b>
          <small>{{ kinds[a.kind] }}</small>
        </span>
        <strong>
          <h-money
            :value="a.value"
            :masked="hidden"
          />
        </strong>
      </button>
    </div>
  </section>
</template>

<style lang="scss" scoped src="./mobile.scss" />
