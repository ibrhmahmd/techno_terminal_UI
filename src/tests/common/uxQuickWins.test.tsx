import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { LoadingSpinner } from '../../components/common/LoadingSpinner'
import { ErrorState } from '../../components/common/ErrorState'
import { TopNavbar } from '../../components/dashboard/TopNavbar'
import { PaymentMethodPills } from '../../components/finance/PaymentMethodPills'

describe('UX quick wins', () => {
  it('large spinner uses a border width Tailwind generates (#72)', () => {
    render(<LoadingSpinner size="lg" />)
    const ring = screen.getByRole('status').firstElementChild!
    expect(ring.className).toContain('border-4')
    expect(ring.className).not.toContain('border-3')
  })

  it('ErrorState is announced (#74)', () => {
    render(<ErrorState title="Load failed" message="Try later" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Load failed')
  })

  it('form error banners are announced (#74)', () => {
    render(<PaymentMethodPills options={[]} selected="" onChange={vi.fn()} error="Pick a method" />)
    expect(screen.getByRole('alert')).toHaveTextContent('Pick a method')
  })

  it('each page sets its own tab title (#88)', () => {
    render(<MemoryRouter><TopNavbar activePage="Courses" /></MemoryRouter>)
    expect(document.title).toBe('Courses · Techno Terminal')
  })
})
