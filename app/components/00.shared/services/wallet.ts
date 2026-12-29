import type { ApiClient } from './fetch'
import { z } from 'zod'

const accountSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  type: z.enum(['debit', 'credit', 'saving', 'cash', 'other']),
  currency: z.enum(['RUB', 'USD']),
  balance: z.int(),
  is_primary: z.boolean(),
})

type RemoteAccount = z.infer<typeof accountSchema>

export function walletApi({ getReq }: Pick<ApiClient, 'getReq'>) {
  async function accounts(): Promise<RemoteAccount[]> {
    const result = z.array(accountSchema).safeParse(await getReq<unknown>('/accounts'))

    if (!result.success)
      throw new Error('Сервер вернул неизвестный формат счетов.')

    return result.data
  }

  async function verifyGuest(expected?: string) {
    const first = await accounts()
    const primary = first.find(account => account.is_primary)

    if (!primary)
      throw new Error('Сервер не вернул основной счёт.')

    if (expected && primary.id !== expected)
      throw new Error('Сессия изменилась. Прежний аккаунт не подтверждён.')

    const second = await accounts()

    if (second.find(account => account.is_primary)?.id !== primary.id)
      throw new Error('Браузер не сохранил серверную сессию. Проверьте cookie.')

    return { primaryId: primary.id, accounts: second }
  }

  return { verifyGuest }
}
