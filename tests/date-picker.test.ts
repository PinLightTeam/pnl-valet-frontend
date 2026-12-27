import { describe, expect, it } from 'vitest'
import { display, lengthOfMonth, localDay, shift, valid, weekday } from '../app/components/01.kit/HDatePicker/model'

describe('hDatePicker', () => {
  it('uses local date components and Russian display order', () => {
    expect(localDay(new Date(2025, 0, 1, 0, 1))).toBe('2025-01-01')
    expect(display('2025-01-01')).toBe('01.01.2025')
  })
  it('starts on Monday', () => {
    expect(weekday('2024-01-01')).toBe(0)
    expect(weekday('2023-01-01')).toBe(6)
  })
  it.each([[2024, 1, 31], [2024, 2, 29], [1900, 2, 28], [2000, 2, 29], [2025, 4, 30]])('counts %i-%i', (year, month, count) => {
    expect(lengthOfMonth(year, month)).toBe(count)
  })
  it.each(['2025-02-29', '2024-04-31', '2025-00-01', '2025-13-01', '2025-01-00', '2025-1-1', '0000-01-01'])('rejects %s', date => expect(valid(date, {})).toBe(false))
  it('allows empty filters but requires a date when requested', () => {
    expect(valid('', { min: '2024-01-01' })).toBe(true)
    expect(valid('', { required: true })).toBe(false)
  })
  it('includes both limits and clamps navigation', () => {
    const limits = { min: '2024-02-29', max: '2024-03-02' }
    expect(valid(limits.min, limits)).toBe(true)
    expect(valid(limits.max, limits)).toBe(true)
    expect(valid('2024-02-28', limits)).toBe(false)
    expect(valid('2024-03-03', limits)).toBe(false)
    expect(shift(limits.max, -7, 0, limits)).toBe(limits.min)
    expect(shift(limits.min, 0, 1, limits)).toBe(limits.max)
  })
  it('crosses New Year in both directions', () => {
    expect(shift('2024-12-31', 1, 0, {})).toBe('2025-01-01')
    expect(shift('2025-01-01', -1, 0, {})).toBe('2024-12-31')
    expect(shift('2025-01-31', 0, -1, {})).toBe('2024-12-31')
    expect(shift('2024-12-01', 0, 1, {})).toBe('2025-01-01')
  })
  it('preserves the closest day across short months', () => {
    expect(shift('2024-01-31', 0, 1, {})).toBe('2024-02-29')
    expect(shift('2024-02-29', 0, 12, {})).toBe('2025-02-28')
  })
})
