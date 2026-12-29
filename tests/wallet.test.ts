import type { ApiTransport } from '../app/components/00.shared/services/fetch'
import { expect, it, vi } from 'vitest'
import { createApiClient } from '../app/components/00.shared/services/fetch'
import { walletApi } from '../app/components/00.shared/services/wallet'

const id = '00000000-0000-4000-8000-000000000001'
const otherId = '00000000-0000-4000-8000-000000000002'
function account(accountId = id) {
  return {
    id: accountId,
    name: 'Основной',
    type: 'debit',
    currency: 'RUB',
    balance: 100,
    is_primary: true,
  }
}
function ok(accountId = id) {
  return [account(accountId)]
}

it('verifies a cookie-backed session without sending ledger or credentials in body', async () => {
  const request = vi.fn<ApiTransport>().mockResolvedValueOnce(ok()).mockResolvedValueOnce(ok())
  const result = await walletApi(createApiClient('/api', request)).verifyGuest()
  expect(result.primaryId).toBe(id)
  expect(result.accounts).toEqual([account()])
  expect(request).toHaveBeenCalledTimes(2)

  for (const [url, options] of request.mock.calls) {
    expect(url).toBe('/accounts')
    expect(options.baseURL).toBe('/api')
    expect(options?.credentials).toBe('include')
    expect(options?.body).toBeUndefined()
    expect(options.method).toBe('GET')
    expect(options.retry).toBe(0)
  }
})

it('rejects changing sessions when cookies are blocked', async () => {
  const request = vi.fn<ApiTransport>().mockResolvedValueOnce(ok()).mockResolvedValueOnce(ok(otherId))
  await expect(walletApi(createApiClient('/api', request)).verifyGuest()).rejects.toThrow('cookie')
})

it('does not accept a newly created guest as the previous guest', async () => {
  const request = vi.fn<ApiTransport>().mockResolvedValueOnce(ok(otherId))
  await expect(walletApi(createApiClient('/api', request)).verifyGuest(id)).rejects.toThrow('Сессия изменилась')
  expect(request).toHaveBeenCalledTimes(1)
})

it('reports unauthorized responses without automatically retrying', async () => {
  const request = vi.fn<ApiTransport>().mockRejectedValueOnce({ statusCode: 401 })
  await expect(walletApi(createApiClient('/api', request)).verifyGuest()).rejects.toThrow('Сессия недействительна')
  expect(request).toHaveBeenCalledTimes(1)
})
