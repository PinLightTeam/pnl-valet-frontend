<script setup lang="ts">
import { active, book, sorted } from '~/components/00.shared/stores'
import { openAccountEditor } from '~/components/02.features/ledger/AccountEditor'
import { openOperationEditor } from '~/components/02.features/ledger/OperationEditor'
import Goals from '~/components/02.features/planning/Goals'
import PageTitle from '~/components/03.layouts/Shell/ui/PageTitle.vue'
import History from '~/components/04.widgets/History'
import { useHome } from '../model'
import MobileOverview from './MobileOverview.vue'

const {
  total,
  report,
  income,
  expenses,
  monthName,
  mobile,
  selected,
  hidden,
  toggle,
  cards,
  overall,
} = useHome()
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
    title="Обзор"
    compact
    description="Сколько есть сейчас и что делать дальше."
    label="Обзор"
  >
    <h-button
      v-if="active.length"
      aria-label="+ Операция"
      @click="openOperationEditor(undefined, '', () => selected = '')"
    >
      <h-icon
        name="plus"
        :size="18"
      />
      Операция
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
        <h-button @click="openAccountEditor()">
          Добавить счёт
        </h-button>
        <nuxt-link to="/settings">
          Восстановить копию
        </nuxt-link>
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
          @click="openAccountEditor()"
        >
          <h-icon
            name="plus"
            :size="15"
          />
          Добавить счёт
        </h-button>
      </div>
      <div :class="mobile ? undefined : 'overview-dashboard__grid'">
        <mobile-overview
          v-if="mobile"
          v-model:selected="selected"
          :available="total('debit', 'cash')"
          :overall="overall"
          :cards="cards"
          :hidden="hidden"
          @toggle="toggle"
          @add="openOperationEditor(undefined, selected, () => selected = '')"
        />
        <template v-else>
          <h-card class="overview-wallet">
            <div class="section-head">
              <div>
                <h2>Доступно сейчас</h2>
                <p>На обычных счетах и наличными</p>
              </div>
              <nuxt-link to="/accounts">
                Все счета
                <h-icon
                  name="chevron-right"
                  :size="14"
                />
              </nuxt-link>
            </div>
            <div class="overview-wallet__total">
              <strong>
                <h-money :value="total('debit', 'cash')" />
              </strong>
              <small>Без накоплений и кредитного лимита</small>
              <small v-if="active.some(a => a.opening === null)">
                Для точного итога задайте начальные остатки на счетах.
              </small>
            </div>
            <div class="overview-wallet__metrics">
              <div>
                <span class="overview-wallet__metric-icon">
                  <h-icon name="shield" />
                </span>
                <span>
                  <small>Накопления</small>
                  <strong>
                    <h-money :value="total('savings')" />
                  </strong>
                </span>
              </div>
              <div>
                <span class="overview-wallet__metric-icon is-debt">
                  <h-icon name="card" />
                </span>
                <span>
                  <small>Долг по кредиткам</small>
                  <strong>
                    <h-money :value="total('credit')" />
                  </strong>
                </span>
              </div>
            </div>
          </h-card>
          <h-card class="overview-plan">
            <div class="section-head">
              <div>
                <h2>Мой план</h2>
                <p>За {{ monthName }}</p>
              </div>
              <h-icon name="plan" />
            </div>
            <div class="overview-plan__body">
              <div>
                <h3>Доходы за месяц</h3>
                <strong class="overview-plan__amount">
                  <h-money :value="income" />
                </strong>
                <p class="muted">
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
              <div>
                <h2>За {{ monthName }}</h2>
                <p>Доходы и траты по всем счетам</p>
              </div>
              <nuxt-link to="/analytics">
                К расходам
                <h-icon
                  name="chevron-right"
                  :size="14"
                />
              </nuxt-link>
            </div>
            <div class="overview-month__values">
              <div>
                <small>Получено</small>
                <strong class="positive">
                  <h-money :value="income" />
                </strong>
              </div>
              <div>
                <small>Потрачено</small>
                <strong>
                  <h-money :value="expenses" />
                </strong>
              </div>
            </div>
            <h-progress
              v-if="income > 0"
              label="Доля расходов в доходах"
              :value="expenses / income * 100"
            />
            <p class="overview-month__difference muted">
              Разница · <h-money :value="report.result" />
            </p>
          </h-card>
        </template>
        <h-card class="transactions-card">
          <div class="section-head">
            <h2>Последние операции</h2>
            <nuxt-link to="/operations">
              Все операции
              <h-icon
                name="chevron-right"
                :size="14"
              />
            </nuxt-link>
          </div>
          <history
            :compact="!mobile"
            :mask-amounts="mobile && hidden"
            :on-edit="row => openOperationEditor(row, '', () => selected = '')"
            :rows="sorted.slice(0, 5)"
          />
        </h-card>
        <goals v-if="!mobile && (book.goals.length || active.some(a => a.kind === 'savings'))" />
      </div>
    </template>
  </div>
</template>

<style lang="scss" scoped src="./style.scss" />
