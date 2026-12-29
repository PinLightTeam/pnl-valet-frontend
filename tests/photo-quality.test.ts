import { expect, it, vi } from 'vitest'
import { parsePhotoText } from '../app/components/02.features/ledger/PhotoImport/model/parser'
import { bestReading } from '../app/components/02.features/ledger/PhotoImport/model/quality'

const text = '12.05.2025\nКофейня -125.50 RUB\nСупермаркет -450 RUB'
const low = { text, confidence: 62 }

it('keeps a clear image on the first pass and survives a failed retry', async () => {
  const retry = vi.fn().mockRejectedValue(new Error('canvas'))
  expect(await bestReading({ text, confidence: 92 }, retry)).toEqual({ text, uncertain: false })
  expect(retry).not.toHaveBeenCalled()
  expect(await bestReading(low, retry)).toEqual({ text, uncertain: true })
  expect(retry).toHaveBeenCalledOnce()
})

it.each([
  text.replace('450', '490'),
  text.replace('Кофейня', 'Магазин'),
  text.replace('-450', '+450'),
  text.slice(11),
  text.split('\n').slice(0, 2).join('\n'),
])('rejects higher confidence with lost or changed data %s', async (candidate) => {
  const result = await bestReading(low, async () => ({ text: candidate, confidence: 98 }))
  expect(result.text).toBe(text)
})

it('uses one complete reading for a degraded image without merging passes', async () => {
  const poor = { text: '12052025\nКофейня: -125.50 RUB\nСупермаркет 450 RUB', confidence: 62 }
  const result = await bestReading(poor, async () => ({ text, confidence: 88 }))
  expect(result).toEqual({ text, uncertain: true, recovered: true })
})

it('removes edge logo marks while preserving real punctuation in account names', () => {
  const rows = parsePhotoText(
    'Кофе -125 RUB\nКафе © врум врум |\nКофе -150 RUB\nКафе Мой © счёт №2',
    'photo',
    '2026-12-29',
  )
  expect(rows.map(row => row.accountHint)).toEqual(['врум врум', 'Мой © счёт №2'])
})
