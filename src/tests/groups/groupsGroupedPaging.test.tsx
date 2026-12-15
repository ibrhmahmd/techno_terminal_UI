import { renderHook, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { describe, it, expect, vi } from 'vitest'

const getGroupsGrouped = vi.fn()
vi.mock('../../api/academics', () => ({
  getGroupsGrouped: (...args: unknown[]) => getGroupsGrouped(...args),
  getGroupsPaginated: vi.fn(),
  getGroupsByCourse: vi.fn(),
}))

const bucket = (i: number) => ({ key: String(i), label: `Course ${i}`, count: 1, groups: [] })

describe('useGroupsGrouped (#43)', () => {
  it('pages until every bucket is loaded', async () => {
    const all = Array.from({ length: 450 }, (_, i) => bucket(i))
    getGroupsGrouped.mockImplementation(async (_by: string, { skip, limit }: { skip: number; limit: number }) => ({
      groups: all.slice(skip, skip + limit), total: all.length, groupBy: 'course',
    }))
    const { useGroupsGrouped } = await import('../../hooks/useGroupQueries')
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={new QueryClient()}>{children}</QueryClientProvider>
    )
    const { result } = renderHook(() => useGroupsGrouped('course', true), { wrapper })
    await waitFor(() => expect(result.current.data).toHaveLength(450))
    expect(result.current.data?.at(-1)?.label).toBe('Course 449')
    expect(getGroupsGrouped).toHaveBeenCalledTimes(3)
  })
})
