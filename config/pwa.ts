import type { NuxtConfig } from 'nuxt/schema'

export const pwaConfig = {
  registerType: 'prompt',
  filename: 'sw.js',
  manifest: {
    name: 'PnL Valet',
    short_name: 'PnL Valet',
    description: 'Личный финансовый трекер. Данные остаются на устройстве.',
    lang: 'ru',
    id: '/',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    background_color: '#101a17',
    theme_color: '#101a17',
    icons: [
      { src: '/pwa-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
      { src: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png', purpose: 'any' },
    ],
  },
  generateSW: {
    globPatterns: ['**/*.{html,js,css,woff2,svg,png}', 'manifest.json'],
    globIgnores: ['200.html', '404.html', 'ocr/**'],
    cleanupOutdatedCaches: true,
    clientsClaim: true,
    skipWaiting: false,
    navigateFallback: '/',
    navigateFallbackDenylist: [/^\/api\//],
    runtimeCaching: [{
      urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/ocr/v7/'),
      handler: 'CacheFirst',
      options: {
        cacheName: 'pnl-valet-ocr-v7',
        cacheableResponse: { statuses: [200] },
      },
    }],
  },
  devOptions: {
    enabled: false,
  },
} satisfies NonNullable<NuxtConfig['pwa']>
