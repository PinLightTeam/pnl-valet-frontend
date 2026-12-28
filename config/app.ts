import type { NuxtConfig } from 'nuxt/schema'

export const appConfig = {
  head: {
    title: 'PnL Valet',
    htmlAttrs: {
      'lang': 'ru',
      'data-hui-theme': 'dark',
      'data-hui-accent': 'lavender',
    },
    meta: [
      {
        name: 'description',
        content: 'Личный финансовый трекер. Данные остаются на устройстве.',
      },
    ],
  },
} satisfies NonNullable<NuxtConfig['app']>

export const cssConfig = [
  '~/assets/scss/normalize.scss',
  '~/assets/scss/style.scss',
]
