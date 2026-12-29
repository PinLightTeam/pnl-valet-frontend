import type { ApiTransport } from '../app/components/00.shared/services/fetch'
import { basename } from 'node:path'
import { expect, it, vi } from 'vitest'
import { createApiClient } from '../app/components/00.shared/services/fetch'
import { componentsConfig } from '../config/components'

it('registers only public UI-kit entries, not internal model/index.ts', () => {
  const dirs = componentsConfig.dirs
  expect(dirs.map(dir => basename(dir.path)).sort()).toEqual([
    'HBadge',
    'HButton',
    'HCard',
    'HDatePicker',
    'HModalWrapper',
    'HDonutChart',
    'HEmpty',
    'HFileInput',
    'HForm',
    'HIcon',
    'HInput',
    'HMoney',
    'HMotionLayout',
    'HNavbar',
    'HProgress',
    'HSegmented',
    'HSelect',
    'HSkeleton',
    'HSwitch',
  ].sort())
  expect(dirs.every(dir => dir.pattern === 'index.ts' && !dir.pathPrefix)).toBe(true)
})

it('passes typed CRUD requests with cookies and no automatic retry', async () => {
  const send = vi.fn<ApiTransport>().mockResolvedValue({ ok: true })
  const api = createApiClient('/api', send)
  const result = await api.getReq<{ ok: boolean }>('/operations', { limit: 50 })
  expect(result.ok).toBe(true)
  await api.postReq('/operations', { amount: 1000 })
  await api.putReq('/categories/a', { name: 'Food' })
  await api.delReq('/operations/a')
  expect(send.mock.calls.map(([path, options]) => [path, options.method])).toEqual([
    ['/operations', 'GET'],
    ['/operations', 'POST'],
    ['/categories/a', 'PUT'],
    ['/operations/a', 'DELETE'],
  ])
  expect(send.mock.calls[0]?.[1].query).toEqual({ limit: 50 })
  expect(send.mock.calls[1]?.[1].body).toEqual({ amount: 1000 })
  expect(send.mock.calls.every(([, options]) => options.credentials === 'include' && options.retry === 0)).toBe(true)
  await expect(api.getReq('//host.example')).rejects.toThrow()
  expect(send).toHaveBeenCalledTimes(4)
})
