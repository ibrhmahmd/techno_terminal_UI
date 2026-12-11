import type { ReactNode } from 'react'
import { renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useStudentActions } from '../../hooks/directory/useStudentActions'
import { useToastStore } from '../../components/common/useToast'
import { useCreateStudent } from '../../hooks/useDirectory'
import { linkParentToStudent } from '../../api/crm'
import { logActivity } from '../../api/crm/students/activity'
import type { CreateStudentDTO, ParentListItem } from '../../api/crm'

vi.mock('../../hooks/useDirectory', () => ({
  useCreateStudent: vi.fn(),
  useUpdateStudent: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useSoftDeleteStudent: () => ({ mutate: vi.fn(), isPending: false }),
  useRestoreStudent: () => ({ mutate: vi.fn(), isPending: false }),
  useHardDeleteStudent: () => ({ mutate: vi.fn(), isPending: false }),
}))
vi.mock('../../api/crm', () => ({ linkParentToStudent: vi.fn(), updateStudentStatus: vi.fn() }))
vi.mock('../../api/crm/students/activity', () => ({ logActivity: vi.fn() }))

const createStudent = vi.fn()
const parent = { id: 7 } as ParentListItem
const data = { full_name: 'Nour' } as CreateStudentDTO

function setup() {
  const closeCreate = vi.fn()
  const qc = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={qc}>{children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useStudentActions(closeCreate, vi.fn(), vi.fn()), { wrapper })
  return { result, closeCreate }
}

beforeEach(() => {
  vi.clearAllMocks()
  useToastStore.setState({ toast: null })
  vi.mocked(useCreateStudent).mockReturnValue({ mutateAsync: createStudent, isPending: false } as never)
})

describe('creating a student with follow-up calls (#40)', () => {
  it('create ok, link fails: closes the modal and warns which step failed', async () => {
    createStudent.mockResolvedValue({ id: 42 })
    vi.mocked(linkParentToStudent).mockRejectedValue(new Error('boom'))
    vi.mocked(logActivity).mockResolvedValue({} as never)
    const { result, closeCreate } = setup()

    await act(() => result.current.handleCreateStudent(data, parent, 'active' as never, { activity_type: 'call', description: 'hi' }))

    expect(closeCreate).toHaveBeenCalledTimes(1)
    expect(logActivity).toHaveBeenCalledWith(42, { activity_type: 'call', description: 'hi' })
    const toast = useToastStore.getState().toast
    expect(toast?.type).toBe('error')
    expect(toast?.message).toBe("Student created, but linking the parent failed. Finish it from the student's page.")
  })

  it('create fails: keeps the modal open and shows the error', async () => {
    createStudent.mockRejectedValue(new Error('Phone already used'))
    const { result, closeCreate } = setup()

    await act(() => result.current.handleCreateStudent(data, parent, 'active' as never))

    expect(closeCreate).not.toHaveBeenCalled()
    expect(linkParentToStudent).not.toHaveBeenCalled()
    expect(useToastStore.getState().toast?.message).toBe('Phone already used')
  })

  it('everything ok: closes with the success toast', async () => {
    createStudent.mockResolvedValue({ id: 42 })
    vi.mocked(linkParentToStudent).mockResolvedValue(undefined as never)
    const { result, closeCreate } = setup()

    await act(() => result.current.handleCreateStudent(data, parent, 'active' as never))

    expect(closeCreate).toHaveBeenCalledTimes(1)
    expect(useToastStore.getState().toast).toMatchObject({ type: 'success', message: 'Student added successfully' })
  })
})
