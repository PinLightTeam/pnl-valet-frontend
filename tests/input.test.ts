import { expect, it } from 'vitest'
import { formatDecimal, isNumericDraft } from '../app/components/01.kit/HInput/model/decimal'

it('accepts only digits and two fractional digits in decimal fields', () => {
  for (const value of ['', '0', '1 234,56', '1234.', '.5', '0,00'])
    expect(isNumericDraft(value, 'decimal')).toBe(true)

  for (const value of ['12a', '1e3', '-1', '3.141', '1,2,3', '1.2,3', '+10'])
    expect(isNumericDraft(value, 'decimal')).toBe(false)
})

it('supports negative balances only when explicitly allowed', () => {
  expect(isNumericDraft(
    '-',
    'decimal',
    true,
  )).toBe(true)
  expect(isNumericDraft(
    '-1 234,56',
    'decimal',
    true,
  )).toBe(true)
  expect(isNumericDraft('-1 234,56', 'decimal')).toBe(false)
  expect(formatDecimal('-1234.50')).toBe('-1 234,50')
})

it('integer fields do not accept decimal separators or exponent notation', () => {
  expect(isNumericDraft('1 234', 'integer')).toBe(true)

  for (const value of ['1.2', '2,5', '1e6', '42x', '-100'])
    expect(isNumericDraft(value, 'integer')).toBe(false)
})

it('limits numeric drafts to nine whole digits without losing kopecks', () => {
  for (const value of ['999999999', '999 999 999,99', '-999999999.99']) {
    expect(isNumericDraft(
      value,
      'decimal',
      true,
    )).toBe(true)
  }

  for (const value of ['1000000000', '999 999 999,999', '-1000000000']) {
    expect(isNumericDraft(
      value,
      'decimal',
      true,
    )).toBe(false)
  }

  expect(isNumericDraft('999999999', 'integer')).toBe(true)
  expect(isNumericDraft('1000000000', 'integer')).toBe(false)
})
