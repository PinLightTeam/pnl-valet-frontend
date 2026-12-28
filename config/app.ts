import type { NuxtConfig } from 'nuxt/schema'

export const appConfig = {
  head: {
    title: 'PnL Valet',
    viewport: 'width=device-width, initial-scale=1, viewport-fit=cover, interactive-widget=resizes-content',
    link: [
      { rel: 'manifest', href: '/manifest.webmanifest' },
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png', sizes: '180x180' },
    ],
    htmlAttrs: {
      'lang': 'ru',
      'data-hui-theme': 'dark',
      'data-hui-accent': 'lavender',
    },
    meta: [
      { name: 'theme-color', content: '#111116' },
      { name: 'mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-capable', content: 'yes' },
      { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' },
      { name: 'apple-mobile-web-app-title', content: 'PnL Valet' },
      { name: 'format-detection', content: 'telephone=no' },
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
