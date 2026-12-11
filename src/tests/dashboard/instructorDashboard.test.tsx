import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { StudentInfo } from '../../components/attendance/StudentInfo'
import { PaymentSummaryStrip } from '../../components/attendance/PaymentSummaryStrip'
import { QuickActionsGrid } from '../../components/dashboard/QuickActionsGrid'

let mockRole = 'instructor'

vi.mock('../../store/authStore', () => ({
  useAuthStore: (selector: (state: unknown) => unknown) => selector({ user: { role: mockRole } }),
}))
vi.mock('../../hooks/useDirectory', () => ({ useCreateStudent: () => ({ mutateAsync: vi.fn() }) }))
vi.mock('../../components/crm/StudentForm', () => ({ StudentForm: () => null }))

describe('instructor dashboard', () => {
  it('renders no billing UI when billing_status is null', () => {
    const roster = [{ student_id: 1, student_name: 'A', gender: 'male' as const, billing_status: null, balance: -1 }]
    render(<><StudentInfo fullName="A" billingStatus={null} balance={-1} /><PaymentSummaryStrip roster={roster} /></>)
    expect(screen.getByText('A')).toBeInTheDocument()
    expect(screen.queryByText(/paid|due/i)).toBeNull()
  })

  it('hides Create Payment and Quick Reports for instructors only', () => {
    const { unmount } = render(<MemoryRouter><QuickActionsGrid todaySessionCount={1} /></MemoryRouter>)
    expect(screen.queryByText('Create Payment')).toBeNull()
    expect(screen.queryByText('Quick Reports')).toBeNull()
    unmount()
    mockRole = 'admin'
    render(<MemoryRouter><QuickActionsGrid todaySessionCount={1} /></MemoryRouter>)
    expect(screen.getByText('Create Payment')).toBeInTheDocument()
    expect(screen.getByText('Quick Reports')).toBeInTheDocument()
  })
})
