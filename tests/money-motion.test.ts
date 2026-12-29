import { expect, it } from 'vitest'
import { interpolateAmount } from '../app/components/01.kit/HMoney/model/interpolate'

it('eases toward an exact integer-kopeck amount without overshoot', () => {
  expect(interpolateAmount(
    0,
    500050,
    0,
  )).toBe(0)
  expect(interpolateAmount(
    0,
    500050,
    1,
  )).toBe(500050)
  expect(interpolateAmount(
    500050,
    -100,
    0.5,
  )).toBeGreaterThan(-100)
  expect(interpolateAmount(
    500050,
    -100,
    1,
  )).toBe(-100)
  expect(Number.isInteger(interpolateAmount(
    0,
    500050,
    0.37,
  ))).toBe(true)
})

it('does not display fake kopecks when animating whole rubles', () => {
  expect(interpolateAmount(
    0,
    100000,
    0.37,
  ) % 100).toBe(0)
  expect(interpolateAmount(
    100000,
    0,
    0.5,
  ) % 100).toBe(0)
})
