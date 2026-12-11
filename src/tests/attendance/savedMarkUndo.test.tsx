import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import type { ReactElement } from 'react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { SessionWithAttendanceDTO, StudentRosterDTO } from '../../api/dashboard'
import { AttendanceGrid } from '../../components/attendance/AttendanceGrid'
import { AttendanceMobileSheet } from '../../components/attendance/AttendanceMobileSheet'
import { ToastHost } from '../../components/common/Toast'
import { useToastStore } from '../../components/common/useToast'
import { getNextStatus } from '../../utils/attendanceStatus'

// #39: a saved mark can't be cleared (no backend delete), and skipped students are reported.
const mockMarkAttendance = vi.fn()

vi.mock('../../api/attendance', () => ({
  markAttendance: (...args: unknown[]) => mockMarkAttendance(...args),
}))
vi.mock('../../api/academics', () => ({
  cancelSession: vi.fn(),
  deleteSession: vi.fn(),
  reactivateSession: vi.fn(),
  updateSession: vi.fn(),
}))
vi.mock('../../hooks/useEmployees', () => ({
  useEmployees: () => ({ employees: [], isLoading: false }),
}))

const SAVED = 1
const NEW = 2
const roster: StudentRosterDTO[] = [
  { student_id: SAVED, student_name: 'Saved Sara', gender: 'female', billing_status: 'paid', balance: 0 },
  { student_id: NEW, student_name: 'New Nour', gender: 'female', billing_status: 'paid', balance: 0 },
]

const session: SessionWithAttendanceDTO = {
  session_id: 10,
  id: 10,
  session_number: 1,
  date: '2026-09-20',
  session_date: '2026-09-20',
  time_start: '16:00',
  start_time: '16:00',
  time_end: '18:00',
  end_time: '18:00',
  status: 'scheduled',
  is_extra_session: false,
  group_id: 5,
  level_number: 1,
  actual_instructor_id: 1,
  instructor_name: 'Teacher',
  is_substitute: false,
  notes: null,
  attendance: [
    { student_id: SAVED, student_name: 'Saved Sara', gender: 'female', status: 'present' },
    { student_id: NEW, student_name: 'New Nour', gender: 'female', status: null },
  ],
}

function renderWithProviders(ui: ReactElement) {
  return render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        {ui}
        <ToastHost />
      </MemoryRouter>
    </QueryClientProvider>
  )
}

const cell = (student: string) => screen.getByRole('button', { name: new RegExp(`^Attendance for ${student} on .*: `) })
const statusOf = (student: string) => cell(student).getAttribute('aria-label')?.split(': ').pop()

beforeEach(() => {
  mockMarkAttendance.mockReset().mockResolvedValue([])
  useToastStore.setState({ toast: null })
})

describe('getNextStatus for saved marks (#39)', () => {
  it('flips present <-> absent and never returns not_taken', () => {
    expect(getNextStatus('present', true)).toBe('absent')
    expect(getNextStatus('absent', true)).toBe('present')
  })

  it('keeps the full cycle for unsaved cells', () => {
    expect(getNextStatus('absent')).toBe('not_taken')
  })
})

describe('desktop grid (#39)', () => {
  function renderGrid() {
    renderWithProviders(<AttendanceGrid sessions={[session]} roster={roster} groupId={5} level={1} />)
  }

  it('present -> absent -> (would be not_taken) stays present, explains why, and saves a real mark', async () => {
    renderGrid()
    fireEvent.click(cell('Saved Sara'))
    expect(statusOf('Saved Sara')).toBe('absent')
    fireEvent.click(cell('Saved Sara'))
    expect(statusOf('Saved Sara')).toBe('present')
    expect(screen.getByRole('status')).toHaveTextContent("can't be cleared")

    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(mockMarkAttendance).toHaveBeenCalled())
    expect(mockMarkAttendance).toHaveBeenCalledWith(10, [{ student_id: String(SAVED), status: 'present' }])
  })

  it('an unsaved cell still cycles back to not_taken', () => {
    renderGrid()
    for (let i = 0; i < 3; i++) fireEvent.click(cell('New Nour'))
    expect(statusOf('New Nour')).toBe('not_taken')
  })

  it('warns, by name, about students the backend skipped instead of reporting success', async () => {
    mockMarkAttendance.mockResolvedValue([NEW])
    renderGrid()
    fireEvent.click(cell('New Nour'))
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved, except for New Nour'))
  })
})

describe('mobile sheet (#39)', () => {
  function openSession() {
    renderWithProviders(
      <AttendanceMobileSheet
        isOpen
        groupId={5}
        groupName="G"
        instructorName="Teacher"
        sessions={[session]}
        roster={roster}
        selectedDate={session.date}
        onClose={vi.fn()}
      />
    )
    const button = within(screen.getByRole('dialog')).getByText(session.date).closest('button')
    if (!button) throw new Error('session button not found')
    fireEvent.click(button)
  }

  it('a saved present never goes back to not_taken', () => {
    openSession()
    fireEvent.click(cell('Saved Sara'))
    expect(statusOf('Saved Sara')).toBe('absent')
    fireEvent.click(cell('Saved Sara'))
    expect(statusOf('Saved Sara')).toBe('present')
    expect(screen.getByRole('status')).toHaveTextContent("can't be cleared")
  })

  it('warns about skipped students', async () => {
    mockMarkAttendance.mockResolvedValue([NEW])
    openSession()
    fireEvent.click(cell('New Nour'))
    fireEvent.click(screen.getByRole('button', { name: /Save Attendance/ }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Saved, except for New Nour'))
  })
})
