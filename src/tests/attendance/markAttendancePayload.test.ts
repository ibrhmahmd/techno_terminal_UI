import { describe, it, expect, vi } from 'vitest'

const post = vi.fn().mockResolvedValue({ data: { data: { skipped: [] } } })
vi.mock('../../api/client', () => ({ client: { post } }))

describe('markAttendance payload (#55)', () => {
  it('sends not_taken so the backend clears the saved mark', async () => {
    const { markAttendance } = await import('../../api/attendance/attendance')
    await markAttendance(10, [
      { student_id: '1', status: 'not_taken' },
      { student_id: '2', status: 'present' },
    ])
    expect(post).toHaveBeenCalledWith('/attendance/session/10/mark', {
      entries: [
        { student_id: 1, status: 'not_taken' },
        { student_id: 2, status: 'present' },
      ],
    })
  })
})
