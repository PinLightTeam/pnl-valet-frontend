import type { NuxtConfig } from 'nuxt/schema'

export const nitroConfig = {
  prerender: {
    routes: [
      '/',
      '/accounts',
      '/operations',
      '/plan',
      '/analytics',
      '/settings',
    ],
    crawlLinks: false,
  },
} satisfies NonNullable<NuxtConfig['nitro']>
