export default defineNuxtConfig({
  experimental: {
    parallelBuild: false,
  },
  compatibilityDate: '2026-12-26',
  ssr: false,
  devtools: {
    enabled: false,
  },
  components: {
    dirs: [],
  },
  imports: {
    scan: false,
  },
  css: [
    '~/style.scss',
    '~/styles/valet.scss',
  ],
  app: {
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
  },
  typescript: {
    strict: true,
  },
  nitro: {
    prerender: {
      routes: [
        '/',
        '/accounts',
        '/operations',
        '/plan',
        '/analytics',
        '/settings',
        '/demo',
      ],
      crawlLinks: false,
    },
  },
})
