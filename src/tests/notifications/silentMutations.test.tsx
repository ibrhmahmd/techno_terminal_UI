import type { ReactNode } from 'react'
import { render, screen, fireEvent, waitFor, renderHook, act } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { AdminSettingsTab } from '../../components/notifications/tabs/AdminSettingsTab'
import { useAddComment } from '../../hooks/useTasks'
import { useToastStore } from '../../components/common/useToast'
import { addRecipient, getAdminSettings } from '../../api/notifications'
import { addComment } from '../../api/tasks'

vi.mock('../../api/notifications', async (orig) => ({
  ...(await orig<typeof import('../../api/notifications')>()),
  getAdminSettings: vi.fn(),
  addRecipient: vi.fn(),
}))
vi.mock('../../api/tasks', async (orig) => ({
  ...(await orig<typeof import('../../api/tasks')>()),
  addComment: vi.fn(),
}))

function wrapper({ children }: { children: ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

// #68: these mutations failed with no feedback.
describe('failed mutations are reported', () => {
  beforeEach(() => useToastStore.setState({ toast: null }))

  it('a failed task comment shows an error toast', async () => {
    vi.mocked(addComment).mockRejectedValue(new Error('Comment rejected'))
    const { result } = renderHook(() => useAddComment(), { wrapper })
    act(() => result.current.mutate({ taskId: 't1', content: 'hi' }))
    await waitFor(() => expect(useToastStore.getState().toast).toMatchObject({ message: 'Comment rejected', type: 'error' }))
  })

  it('a failed recipient save toasts and keeps the modal open with the input', async () => {
    vi.mocked(getAdminSettings).mockResolvedValue({ settings: [], additional_recipients: [] } as never)
    vi.mocked(addRecipient).mockRejectedValue(new Error('Email already registered'))
    render(<AdminSettingsTab />, { wrapper })

    fireEvent.click(await screen.findByRole('button', { name: /add recipient/i }))
    fireEvent.change(screen.getByLabelText(/email address/i), { target: { value: 'a@b.co' } })
    const buttons = screen.getAllByRole('button', { name: /add recipient/i })
    fireEvent.click(buttons[buttons.length - 1])

    await waitFor(() => expect(useToastStore.getState().toast).toMatchObject({ message: 'Email already registered', type: 'error' }))
    expect(screen.getByLabelText(/email address/i)).toHaveValue('a@b.co')
  })
})
