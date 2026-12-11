import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ActivityHistoryTab } from '../../components/student/ActivityHistoryTab'

// Shape GET /crm/students/{id}/history really returns: activity_id, nested reference/performed_by, meta
const item = {
  activity_id: 42,
  student_id: 9,
  activity_type: 'payment',
  activity_subtype: null,
  description: 'Paid level 2',
  reference: { reference_type: 'payment', reference_id: 77 },
  performed_by: { user_id: 3, user_name: null },
  meta: { changes_summary: 'Amount 500 -> 600' },
  created_at: '2026-12-01T10:00:00',
}

const deleteActivity = vi.fn().mockResolvedValue(undefined)
const updateActivity = vi.fn().mockResolvedValue({})

vi.mock('../../hooks/useStudentActivity', () => ({
  useActivityHistory: () => ({ data: [item], isLoading: false, refetch: vi.fn() }),
  useActivitySummary: () => ({ data: [], isLoading: false, refetch: vi.fn() }),
  useEnrollmentHistory: () => ({ data: undefined, isLoading: false }),
  useDeleteActivity: () => ({ mutateAsync: deleteActivity }),
}))
vi.mock('../../api/crm', () => ({
  logActivity: vi.fn(),
  updateActivity: (...args: unknown[]) => updateActivity(...args),
  getStudentPayments: vi.fn().mockResolvedValue([]),
  getStudentById: vi.fn().mockResolvedValue(null),
}))
vi.mock('../../api/academics', () => ({
  getCoursesPaginated: vi.fn().mockResolvedValue({ items: [] }),
  getGroupsPaginated: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('../../api/competitions', () => ({ getCompetitions: vi.fn().mockResolvedValue([]) }))
vi.mock('../../api/enrollments', () => ({ getStudentEnrollments: vi.fn().mockResolvedValue([]) }))
vi.mock('../../store/authStore', () => ({
  useAuthStore: (sel: (s: unknown) => unknown) => sel({ user: { role: 'admin' } }),
}))

function renderTab() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={qc}>
      <ActivityHistoryTab studentId={9} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  deleteActivity.mockClear()
  updateActivity.mockClear()
})

describe('Student activity uses activity_id (#127)', () => {
  it('shows the change summary from meta', () => {
    renderTab()
    expect(screen.getByText('Amount 500 -> 600')).toBeInTheDocument()
  })

  it('deletes the activity by its activity_id', async () => {
    renderTab()
    fireEvent.click(screen.getByTitle('Delete Log'))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(deleteActivity).toHaveBeenCalledWith({ studentId: 9, activityId: 42 }))
  })

  it('edits the activity by its activity_id and keeps its reference and metadata', async () => {
    renderTab()
    fireEvent.click(screen.getByTitle('Edit Log'))
    fireEvent.submit(document.querySelector('form')!)
    await waitFor(() => expect(updateActivity).toHaveBeenCalled())
    const [studentId, activityId, payload] = updateActivity.mock.calls[0]
    expect(studentId).toBe(9)
    expect(activityId).toBe(42)
    expect(payload).toMatchObject({
      reference_type: 'payment',
      reference_id: 77,
      metadata: { changes_summary: 'Amount 500 -> 600' },
    })
  })
})
