import { routeRulesConfig, runtimeConfig } from './config/api'
import { appConfig, cssConfig } from './config/app'
import { componentsConfig, componentsWatch } from './config/components'
import { nitroConfig } from './config/nitro'
import { pwaConfig } from './config/pwa'

export default defineNuxtConfig({
  compatibilityDate: '2026-12-26',
  ssr: false,
  devtools: {
    enabled: false,
  },
  experimental: {
    parallelBuild: false,
  },
  typescript: {
    strict: true,
  },
  modules: ['@vite-pwa/nuxt'],
  imports: {
    scan: false,
  },
  components: componentsConfig,
  watch: componentsWatch,
  app: appConfig,
  css: cssConfig,
  runtimeConfig,
  routeRules: routeRulesConfig,
  pwa: pwaConfig,
  nitro: nitroConfig,
})
