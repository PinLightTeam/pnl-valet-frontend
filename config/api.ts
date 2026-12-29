import type { NuxtConfig } from 'nuxt/schema'
import process from 'node:process'

function apiUpstream() {
  const value = process.env.WALLET_API_URL?.trim()

  if (!value)
    return ''

  const url = new URL(value)

  if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.search || url.hash)
    throw new Error('WALLET_API_URL должен быть HTTP(S) URL без credentials, query и hash')

  return url.href.replace(/\/+$/, '')
}

const upstream = apiUpstream()

export const runtimeConfig = {
  public: {
    walletApiBase: '/api',
    walletApiEnabled: Boolean(upstream),
  },
} satisfies NonNullable<NuxtConfig['runtimeConfig']>

export const routeRulesConfig = {
  ...(upstream && {
    '/api/**': {
      proxy: `${upstream}/**`,
      headers: { 'cache-control': 'private, no-store' },
    },
  }),
} satisfies NonNullable<NuxtConfig['routeRules']>
