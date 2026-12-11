import { render, screen, fireEvent } from '@testing-library/react'
import { TodayReceiptsList } from '../../components/finance/TodayReceiptsList'

// GET /finance/receipts returns no total_amount yet (backend #352)
const search = vi.fn()
vi.mock('../../hooks/finance', () => ({
  useDailyReceipts: () => ({ receipts: [], isLoading: false, error: null }),
  useReceipts: () => ({ search, isSearching: false }),
}))
vi.mock('../../components/finance/ReceiptDetailPanel', () => ({ ReceiptDetailPanel: () => null }))

describe("Today's Receipts search without amounts (#126)", () => {
  it('renders search results that have no total_amount instead of crashing', async () => {
    search.mockResolvedValue([
      { id: 7, receipt_number: 'TR-7', payer_name: 'Mona', payment_method: 'cash', paid_at: '2026-12-01T10:00:00Z' },
    ])
    render(<TodayReceiptsList />)
    fireEvent.click(screen.getByRole('button', { name: /advanced search/i }))
    fireEvent.change(screen.getByLabelText('From Date'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('To Date'), { target: { value: '2026-12-02' } })
    fireEvent.click(screen.getByRole('button', { name: /^search$/i }))

    expect(await screen.findByText('Mona')).toBeInTheDocument()
    expect(screen.getByText('Total: —')).toBeInTheDocument()
    expect(screen.queryByText(/NaN/)).not.toBeInTheDocument()
  })
})
