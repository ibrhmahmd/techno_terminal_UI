import axios from 'axios'
import { describe, it, expect, vi } from 'vitest'

const get = vi.fn().mockResolvedValue({ data: { data: { groups: [] } } })
vi.mock('../../api/client', () => ({ client: { get } }))

describe('getStudentsGrouped query string (#75)', () => {
  it('sends filter arrays as repeated params the backend reads', async () => {
    const { getStudentsGrouped } = await import('../../api/crm/students/search')
    await getStudentsGrouped('status', {}, { filterParams: { status: ['active', 'waiting'], gender: ['female'] } })
    const [url, config] = get.mock.calls[0]
    const query = decodeURIComponent(axios.getUri({ url, ...config }))
    expect(query).toContain('status=active&status=waiting')
    expect(query).toContain('gender=female')
    expect(query).not.toContain('[]')
  })
})
