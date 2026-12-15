import type { ReactNode } from 'react'
import { render, screen, renderHook } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { GroupInfoCard } from '../../components/groups/detail/GroupInfoCard'
import { GroupsHeader } from '../../components/groups/GroupsHeader'
import { useEmployees } from '../../hooks/useStaff'
import { useAuthStore } from '../../store/authStore'
import { fetchEmployeesPaginated } from '../../api/hr'
import type { EnrichedGroupPublic } from '../../api/academics'
import type { User } from '../../api/auth'

vi.mock('../../api/hr', async (orig) => ({
  ...(await orig<typeof import('../../api/hr')>()),
  fetchEmployeesPaginated: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

const group = {
  id: 5, name: 'Robotics A', notes: null, status: 'active', instructor_id: 10, instructor_name: 'Ahmed Ali',
  course_id: 1, course_name: 'Robotics EV3', current_student_count: 8,
  schedule: { day: 'Saturday', start_time: '18:00', end_time: '20:00' },
} as unknown as EnrichedGroupPublic

const asRole = (role: User['role']) => useAuthStore.setState({ user: { id: 1, role } as User, isAuthenticated: true })

function card() {
  render(
    <MemoryRouter>
      <GroupInfoCard group={group} currentLevel={null} onEdit={vi.fn()} onDelete={vi.fn()} onArchive={vi.fn()}
        onLevelUp={vi.fn()} onCreateNewLevel={vi.fn()} canLevelUp onNotesChange={vi.fn()} />
    </MemoryRouter>,
  )
}

// #139: instructors were offered actions the backend refuses (require_admin).
describe('admin-only actions', () => {
  it('instructor: no group actions, read-only notes, instructor name not linked to /staff', () => {
    asRole('instructor')
    card()
    expect(screen.queryByRole('button', { name: /new level|level up|edit group|archive group|delete group/i })).toBeNull()
    expect(screen.getByLabelText(/group notes/i)).toHaveAttribute('readonly')
    expect(screen.queryByRole('link', { name: 'Ahmed Ali' })).toBeNull()
  })

  it('admin: group actions are shown', () => {
    asRole('admin')
    card()
    expect(screen.getByRole('button', { name: /new level/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /delete group/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/group notes/i)).not.toHaveAttribute('readonly')
  })

  it('GroupsHeader hides Create Group without a handler', () => {
    render(<GroupsHeader totalGroups={1} searchTerm="" onSearchChange={vi.fn()} />)
    expect(screen.queryByRole('button', { name: /create/i })).toBeNull()
  })

  it('instructor: the admin-only employee list is not requested', async () => {
    asRole('instructor')
    const qc = new QueryClient()
    const wrapper = ({ children }: { children: ReactNode }) => <QueryClientProvider client={qc}>{children}</QueryClientProvider>
    const { result } = renderHook(() => useEmployees('', 1, 100), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    await new Promise((r) => setTimeout(r, 0))
    expect(fetchEmployeesPaginated).not.toHaveBeenCalled()
  })
})
