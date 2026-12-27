<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue'
import { balance, kinds, money, spent, today } from '~/components/00.shared/lib'
import { active, book, sorted } from '~/components/00.shared/stores'
import AccountEditor from '~/components/02.features/ledger/AccountEditor'
import OperationEditor from '~/components/02.features/ledger/OperationEditor'
import Goals from '~/components/02.features/planning/Goals'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'
import { HButton, HCard, HIcon, HProgress } from '~/ui'

const account = ref<InstanceType<typeof AccountEditor>>()
const operation = ref<InstanceType<typeof OperationEditor>>()
const month = computed(() =>
  sorted.value.filter(o => o.date.startsWith(today().slice(0, 7))),
)
function total(...kinds: string[]) {
  const accounts = active.value.filter(a => kinds.includes(a.kind))
  if (accounts.some(a => a.opening === null))
    return null
  return accounts.reduce((n, a) => {
    const value = balance(book.value, a)!
    return n + (a.kind === 'credit' ? Math.max(0, -value) : value)
  }, 0)
}
const income = computed(() => month.value.reduce((n, o) => n + (o.type === 'income' ? o.amount : 0), 0))
const expenses = computed(() => month.value.reduce((n, o) => n + spent(o), 0))
const monthName = new Intl.DateTimeFormat('ru-RU', { month: 'long' }).format(new Date())
const viewport = window.matchMedia('(max-width: 560px)')
const mobile = ref(viewport.matches)
function updateLayout() {
  mobile.value = viewport.matches
}
viewport.addEventListener('change', updateLayout)
onUnmounted(() => viewport.removeEventListener('change', updateLayout))

const selected = ref('')
const key = 'pnl-valet.hide-balance'
const hidden = ref(false)
try {
  hidden.value = localStorage.getItem(key) === 'true'
}
catch { /* Storage can be disabled. */ }

function toggle() {
  hidden.value = !hidden.value
  try {
    localStorage.setItem(key, String(hidden.value))
  }
  catch { /* Keep the preference in memory. */ }
}

const cards = computed(() => active.value.map(a => ({
  ...a,
  value: balance(book.value, a),
})))
const overall = computed(() => cards.value.some(a => a.value === null)
  ? null
  : cards.value.reduce((sum, a) => sum + a.value!, 0))
function display(value: number | null) {
  return hidden.value ? '••••••' : money(value)
}
</script>

<template>
  <h1
    v-if="mobile"
    class="home-label"
  >
    Обзор
  </h1>
  <page-title
    v-else
    class="home-title"
    title="Твои деньги"
    description="Сколько есть сейчас и что делать дальше."
    label="Обзор"
  >
    <h-button
      v-if="active.length"
      aria-label="+ Операция"
      @click="operation?.edit()"
    >
      <h-icon
        name="plus"
        :size="18"
      />Операция
    </h-button>
  </page-title>
  <div :class="mobile ? 'home' : 'stack'">
    <h-card
      v-if="!active.length"
      class="overview-wallet overview-dashboard__empty welcome"
    >
      <h-icon
        name="wallet"
        :size="32"
      />
      <h2>Начните со счёта</h2>
      <p>
        Данные останутся только в этом браузере. При очистке сайта они могут
        исчезнуть. Скачивайте копии в настройках.
      </p>
      <div class="actions">
        <h-button @click="account?.edit()">
          Добавить счёт
        </h-button><nuxt-link to="/settings">Восстановить копию</nuxt-link>
      </div>
    </h-card>
    <template v-else>
      <div
        v-if="!mobile"
        class="overview-dashboard__toolbar"
      >
        <h-button
          variant="ghost"
          size="sm"
          @click="account?.edit()"
        >
          <h-icon
            name="plus"
            :size="15"
          />Добавить счёт
        </h-button>
      </div>
      <div :class="mobile ? undefined : 'overview-dashboard__grid'">
        <template v-if="mobile">
          <h-card class="overview-wallet home-total">
            <div class="line">
              <h2>Общий баланс</h2>
              <h-button
                icon
                variant="ghost"
                :aria-label="hidden ? 'Показать суммы' : 'Скрыть суммы'"
                @click="toggle"
              >
                <h-icon :name="hidden ? 'eye-off' : 'eye'" />
              </h-button>
            </div>
            <strong>{{ display(overall) }}</strong>
            <small v-if="overall === null">Укажите начальные остатки в разделе «Счета».</small>
          </h-card>
          <div class="section-head">
            <h2>Счета</h2>
            <nuxt-link to="/accounts">Все счета <h-icon
              name="chevron-right"
              :size="14"
            /></nuxt-link>
          </div>
          <div class="home-cards">
            <button
              v-for="a in cards"
              :key="a.id"
              type="button"
              :aria-pressed="selected === a.id"
              @click="selected = selected === a.id ? '' : a.id"
            >
              <span><h-icon
                :name="a.kind === 'cash' ? 'wallet' : a.kind === 'savings' ? 'shield' : 'card'"
                :size="18"
              />{{ kinds[a.kind] }}</span>
              <b>{{ a.name }}</b>
              <strong>{{ display(a.value) }}</strong>
            </button>
          </div>
          <h-button
            class="home-add"
            size="lg"
            aria-label="+ Операция"
            @click="operation?.edit(undefined, selected)"
          >
            <h-icon
              name="plus"
              :size="20"
            />Операция
          </h-button>
        </template>
        <template v-else>
          <h-card class="overview-wallet">
            <div class="section-head">
              <div><h2>Доступно сейчас</h2><p>На обычных счетах и наличными</p></div><nuxt-link to="/accounts">Все счета <h-icon
                name="chevron-right"
                :size="14"
              /></nuxt-link>
            </div>
            <div class="overview-wallet__total">
              <strong>{{ money(total('debit', 'cash')) }}</strong><small>Без накоплений и кредитного лимита</small><small v-if="active.some(a => a.opening === null)">Для точного итога задайте начальные остатки на счетах.</small>
            </div>
            <div class="overview-wallet__metrics">
              <div><span class="overview-wallet__metric-icon"><h-icon name="shield" /></span><span><small>Накопления</small><strong>{{ money(total('savings')) }}</strong></span></div>
              <div><span class="overview-wallet__metric-icon is-debt"><h-icon name="card" /></span><span><small>Долг по кредиткам</small><strong>{{ money(total('credit')) }}</strong></span></div>
            </div>
          </h-card>
          <h-card class="overview-plan">
            <div class="section-head">
              <div><h2>Мой план</h2><p>За {{ monthName }}</p></div><h-icon name="plan" />
            </div>
            <div class="overview-plan__body">
              <div>
                <h3>Доходы за месяц</h3><strong class="overview-plan__amount">{{ money(income) }}</strong><p class="muted">
                  {{ income ? 'Распределите доход между расходами и резервом.' : 'Добавьте доход, чтобы запланировать расходы и резерв.' }}
                </p>
              </div>
              <h-button @click="navigateTo('/plan')">
                Открыть план <h-icon
                  name="arrow-right"
                  :size="16"
                />
              </h-button>
            </div>
          </h-card>
          <h-card class="overview-month">
            <div class="section-head">
              <div><h2>За {{ monthName }}</h2><p>Доходы и траты по всем счетам</p></div><nuxt-link to="/analytics">К расходам <h-icon
                name="chevron-right"
                :size="14"
              /></nuxt-link>
            </div>
            <div class="overview-month__values">
              <div><small>Получено</small><strong class="positive">{{ money(income) }}</strong></div><div><small>Потрачено</small><strong>{{ money(expenses) }}</strong></div>
            </div>
            <h-progress
              v-if="income > 0"
              label="Доля расходов в доходах"
              :value="expenses / income * 100"
            />
            <p class="overview-month__difference muted">
              Разница · {{ money(income - expenses) }}
            </p>
          </h-card>
        </template>
        <h-card class="transactions-card">
          <div class="section-head">
            <h2>Последние операции</h2><nuxt-link to="/operations">Все операции <h-icon
              name="chevron-right"
              :size="14"
            /></nuxt-link>
          </div><history
            :compact="!mobile"
            :mask-amounts="mobile && hidden"
            :on-edit="row => operation?.edit(row)"
            :rows="sorted.slice(0, 5)"
          />
        </h-card>
        <goals v-if="!mobile && (book.goals.length || active.some(a => a.kind === 'savings'))" />
      </div>
    </template><account-editor ref="account" /><operation-editor
      ref="operation"
      @saved="selected = ''"
    />
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
