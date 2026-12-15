import { describe, it, expect, vi } from 'vitest'

const get = vi.fn().mockResolvedValue({ data: { data: [], total: 0 } })
vi.mock('../../api/client', () => ({ client: { get } }))

describe('history pagination sends offset (#79)', () => {
  it('enrollment and status history page with offset, not skip', async () => {
    const { getEnrollmentHistory } = await import('../../api/crm/students/activity')
    const { getStatusHistory } = await import('../../api/crm/students/history')
    await getEnrollmentHistory(5, { skip: 50, limit: 50 })
    await getStatusHistory(5, { skip: 100, limit: 50 })
    expect(get.mock.calls[0][1].params).toEqual({ offset: 50, limit: 50 })
    expect(get.mock.calls[1][1].params).toEqual({ offset: 100, limit: 50 })
  })
})
