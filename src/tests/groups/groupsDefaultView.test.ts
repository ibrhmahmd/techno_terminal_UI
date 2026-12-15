import { renderHook, act } from '@testing-library/react'
import { useGroups } from '../../hooks/useGroups'
import { useGroupsFlat, useGroupsGrouped } from '../../hooks/useGroupQueries'

vi.mock('../../hooks/useGroupQueries', () => ({
  useGroupsFlat: vi.fn(() => ({ data: undefined, isLoading: false, error: null, refetch: vi.fn() })),
  useGroupsGrouped: vi.fn(() => ({ data: undefined, isLoading: false, error: null, refetch: vi.fn() })),
}))

const KEY = 'tt:groups:groupBy'

// #136: a first visit showed "All" selected but loaded nothing.
describe('useGroups default view', () => {
  beforeEach(() => { localStorage.clear(); vi.mocked(useGroupsFlat).mockClear() })

  it('opens the All view and loads the flat list on a first visit', () => {
    const { result } = renderHook(() => useGroups())
    expect(result.current.groupBy).toBeNull()
    expect(vi.mocked(useGroupsFlat).mock.calls[0][1]).toBe(true)
  })

  it('falls back to All on a bad stored value', () => {
    localStorage.setItem(KEY, 'bogus')
    expect(renderHook(() => useGroups()).result.current.groupBy).toBeNull()
  })

  it('remembers the chosen view across visits', () => {
    const { result } = renderHook(() => useGroups())
    act(() => result.current.setGroupBy('course'))
    expect(localStorage.getItem(KEY)).toBe('course')
    expect(renderHook(() => useGroups()).result.current.groupBy).toBe('course')
    expect(vi.mocked(useGroupsGrouped)).toHaveBeenLastCalledWith('course', true)
  })
})
