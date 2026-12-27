export default defineNuxtConfig({
  modules: ['@vite-pwa/nuxt'],
  pwa: {
    registerType: 'prompt',
    filename: 'sw.js',
    manifest: {
      name: 'PnL Valet',
      short_name: 'PnL Valet',
      description: 'Личный финансовый трекер. Данные остаются на устройстве.',
      lang: 'ru',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      background_color: '#171720',
      theme_color: '#171720',
    },
    generateSW: {
      globPatterns: ['**/*.{html,js,css,woff2,svg}', 'manifest.json'],
      globIgnores: ['200.html', '404.html'],
      cleanupOutdatedCaches: true,
      clientsClaim: true,
      skipWaiting: false,
      navigateFallback: '/',
      navigateFallbackDenylist: [/^\/api\//],
    },
    devOptions: {
      enabled: false,
    },
  },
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
