import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AddSessionDialog } from '../../components/groups/detail/AddSessionDialog'
import { EditGroupLevelDialog } from '../../components/groups/detail/EditGroupLevelDialog'
import { getCoursesPaginated } from '../../api/academics'
import { getEmployees } from '../../api/hr'
import { useAllCourses } from '../../hooks/useAllCourses'

vi.mock('../../api/hr', () => ({ getEmployees: vi.fn() }))
vi.mock('../../api/academics', () => ({ getCoursesPaginated: vi.fn() }))
vi.mock('../../api/academics/sessions/core', () => ({ addExtraSession: vi.fn(), updateSession: vi.fn() }))

const employee = { id: 7, full_name: 'Instructor Seven', job_title: 'Instructor', is_active: true }

function addSession() {
  return <AddSessionDialog isOpen groupId={1} levelNumber={1} onClose={() => {}} />
}
function editLevel() {
  return (
    <EditGroupLevelDialog
      isOpen
      levelNumber={1}
      currentInstructorId={null}
      currentCourseId={null}
      currentPriceOverride={null}
      currentNotes={null}
      onClose={() => {}}
      onConfirm={async () => {}}
      isLoading={false}
    />
  )
}

function renderInOrder(first: () => ReactNode, second: () => ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrap = (node: ReactNode) => <QueryClientProvider client={client}>{node}</QueryClientProvider>
  const view = render(wrap(first()))
  return { client, openSecond: () => view.rerender(wrap(<>{first()}{second()}</>)) }
}

beforeEach(() => {
  vi.mocked(getEmployees).mockReset().mockResolvedValue({ data: [employee] } as never)
  vi.mocked(getCoursesPaginated).mockReset().mockResolvedValue({ items: [] } as never)
})

describe('group dialogs share one employee list (#38)', () => {
  it.each([
    ['Add session, then Edit level', addSession, editLevel],
    ['Edit level, then Add session', editLevel, addSession],
  ])('%s: both pickers list the instructor', async (_, first, second) => {
    const { openSecond } = renderInOrder(first, second)
    await waitFor(() => expect(getEmployees).toHaveBeenCalled())
    openSecond()
    // Pickers list their options once focused.
    await waitFor(() => {
      document.querySelectorAll('input[type="text"], input:not([type])').forEach(i => fireEvent.focus(i))
      expect(screen.getAllByText('Instructor Seven')).toHaveLength(2)
    })
    expect(getEmployees).toHaveBeenCalledTimes(1)
  })
})

describe('useAllCourses (#43)', () => {
  it('pages until a short page so courses past the first page can be picked', async () => {
    const course = (id: number) => ({ id, name: `Course ${id}` })
    vi.mocked(getCoursesPaginated)
      .mockResolvedValueOnce({ items: Array.from({ length: 100 }, (_, i) => course(i + 1)) } as never)
      .mockResolvedValueOnce({ items: [course(101)] } as never)
    function Probe() {
      const courses = useAllCourses().data ?? []
      return <p>{courses.length}:{courses.at(-1)?.name}</p>
    }
    render(<QueryClientProvider client={new QueryClient()}><Probe /></QueryClientProvider>)
    expect(await screen.findByText('101:Course 101')).toBeInTheDocument()
    expect(getCoursesPaginated).toHaveBeenNthCalledWith(2, { skip: 100, limit: 100 })
  })
})
