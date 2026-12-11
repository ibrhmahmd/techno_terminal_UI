import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { AxiosError, AxiosHeaders } from 'axios'
import { CreateReceiptPanel } from '../../components/finance/CreateReceiptPanel'
import type { UnpaidEnrollment } from '../../api/crm/students/types/finance'

const create = vi.fn()
vi.mock('../../hooks/finance', () => ({ useReceipts: () => ({ create, isCreating: false }) }))
vi.mock('../../hooks/useDirectory', () => ({ useStudentsSearch: () => ({ data: [], isLoading: false }) }))
vi.mock('../../hooks/finance/useStudentEnrollments', () => ({
  useStudentEnrollments: () => ({ enrollments: [], loading: false, error: null }),
}))
vi.mock('../../components/finance/CreateReceipt/SlideToConfirm', () => ({
  SlideToConfirm: ({ onConfirm, label }: { onConfirm: () => void; label: string }) => (
    <button onClick={onConfirm}>{label}</button>
  ),
}))

const enrollment: UnpaidEnrollment = {
  enrollment_id: 5, student_id: 9, student_name: 'Nour', group_id: 1, group_name: 'G1',
  course_name: 'Robotics', level_number: 1, amount_due: 600, discount_applied: 0,
  total_paid: 100, remaining_balance: 500, enrolled_at: '2026-01-01',
}

function renderPanel() {
  const onError = vi.fn()
  render(<CreateReceiptPanel isLoading={false} onSuccess={vi.fn()} onError={onError} initialData={enrollment} />)
  fireEvent.click(screen.getByRole('button', { name: /cash/i }))
  return { onError }
}

const discount = () => screen.getByLabelText('Discount')
const submit = () => fireEvent.click(screen.getByRole('button', { name: /create receipt/i }))

beforeEach(() => {
  sessionStorage.clear()
  create.mockReset()
})

describe('Create receipt: discount checks and errors (#42)', () => {
  it('rejects a negative discount inline and blocks submit', () => {
    renderPanel()
    fireEvent.change(discount(), { target: { value: '-50' } })

    expect(screen.getByRole('alert')).toHaveTextContent("Discount can't be negative")
    submit()
    expect(screen.queryByText(/slide/i)).not.toBeInTheDocument()
    expect(create).not.toHaveBeenCalled()
  })

  it('rejects a discount above the remaining balance inline and blocks submit', () => {
    renderPanel()
    fireEvent.change(discount(), { target: { value: '501' } })

    expect(screen.getByRole('alert')).toHaveTextContent("Discount can't be more than the remaining balance (500 EGP)")
    submit()
    expect(create).not.toHaveBeenCalled()
  })

  it("shows the backend's message when creating the receipt fails", async () => {
    const response = { status: 422, data: { message: 'Discount exceeds amount due' }, statusText: '', headers: {}, config: { headers: new AxiosHeaders() } }
    create.mockRejectedValue(new AxiosError('Request failed with status code 422', '422', undefined, undefined, response))
    const { onError } = renderPanel()
    fireEvent.change(discount(), { target: { value: '50' } })
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()

    submit()
    fireEvent.click(await screen.findByRole('button', { name: /slide/i }))

    await waitFor(() => expect(onError).toHaveBeenLastCalledWith('Discount exceeds amount due'))
  })
})
