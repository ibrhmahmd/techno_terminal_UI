import { describe, it, expect, vi, afterEach } from 'vitest'
import { getTodayISO, getUpcomingDates } from '../utils/formatting'

// 2026-03-15 01:00 in Cairo (UTC+2) is still 2026-03-14 in UTC (#41).
const CAIRO_1AM_UTC = new Date('2026-03-14T23:00:00Z')
const originalTZ = process.env.TZ

afterEach(() => {
  vi.useRealTimers()
  process.env.TZ = originalTZ
})

describe('"today" is the Egypt calendar day (#41)', () => {
  it('getTodayISO and getUpcomingDates use the local date at 01:00 Africa/Cairo', () => {
    process.env.TZ = 'Africa/Cairo'
    vi.useFakeTimers()
    vi.setSystemTime(CAIRO_1AM_UTC)
    // guard: the environment really is in Cairo time, or this test proves nothing
    expect(new Date().getHours()).toBe(1)

    expect(getTodayISO()).toBe('2026-03-15')
    expect(getUpcomingDates(3)).toEqual(['2026-03-15', '2026-03-16', '2026-03-17'])
  })

  it('getUpcomingDates crosses month ends', () => {
    process.env.TZ = 'Africa/Cairo'
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-03-30T22:30:00Z')) // 2026-03-31 00:30 Cairo
    expect(getUpcomingDates(2)).toEqual(['2026-03-31', '2026-04-01'])
  })
})
