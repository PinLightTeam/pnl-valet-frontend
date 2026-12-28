import type { NuxtConfig } from 'nuxt/schema'

export const pwaConfig = {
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
} satisfies NonNullable<NuxtConfig['pwa']>
