import { describe, it, expect, vi, beforeAll } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import i18n from '../../i18n'
import { UsersTab } from '../../components/settings/UsersTab'

// A username an attacker could pick: if it reaches innerHTML, an <img> appears in the DOM.
const HOSTILE = '<img src=x onerror="window.__xss=1">evil'

const hostileUser = {
  id: 2,
  username: HOSTILE,
  role: 'admin',
  is_active: true,
  created_at: '2026-01-01T00:00:00Z',
}

const mutation = { mutateAsync: vi.fn(), isPending: false }

vi.mock('../../hooks/useAuthQueries', () => ({
  useUsers: () => ({ data: { data: [hostileUser], total: 1 }, isLoading: false, error: null }),
  useUpdateUser: () => mutation,
  useInviteUser: () => mutation,
  useCreateUser: () => mutation,
  useResetPassword: () => mutation,
}))

vi.mock('../../store/authStore', () => ({
  useAuthStore: (selector?: (s: unknown) => unknown) => {
    const state = { user: { id: 1, username: 'me', role: 'system_admin' } }
    return selector ? selector(state) : state
  },
}))

function renderTab() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <UsersTab />
    </QueryClientProvider>
  )
}

describe('UsersTab renders usernames as text, never HTML (#35)', () => {
  beforeAll(async () => {
    await i18n.changeLanguage('en')
  })

  it('reset-password dialog', () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /^reset$/i }))
    const dialog = screen.getByRole('dialog', { name: 'Reset password' })
    expect(dialog.querySelector('img')).toBeNull()
    expect(within(dialog).getByText(HOSTILE)).toBeInTheDocument()
  })

  it('deactivate dialog', () => {
    renderTab()
    fireEvent.click(screen.getByRole('button', { name: /^deactivate$/i }))
    const dialog = screen.getByRole('dialog', { name: 'Confirm deactivation' })
    expect(dialog.querySelector('img')).toBeNull()
    expect(within(dialog).getByText(HOSTILE)).toBeInTheDocument()
  })
})
