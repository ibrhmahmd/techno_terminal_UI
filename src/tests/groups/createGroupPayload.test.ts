import { describe, it, expect, vi } from 'vitest'

const post = vi.fn().mockResolvedValue({ data: { data: { id: 1 } } })
vi.mock('../../api/client', () => ({ client: { post } }))

describe('createGroup payload (#73)', () => {
  it('sends capacity as max_capacity and keeps name and start_date', async () => {
    const { createGroup } = await import('../../api/academics/groups/core')
    await createGroup({
      course_id: 3,
      name: 'Robotics A',
      capacity: 20,
      instructor_id: 7,
      schedule: { day: 'Monday', time_start: '14:00', time_end: '15:30' },
      start_date: '2027-01-04',
    })
    const body = post.mock.calls[0][1]
    expect(body).toMatchObject({ max_capacity: 20, name: 'Robotics A', start_date: '2027-01-04' })
    expect(body).not.toHaveProperty('capacity')
  })
})
