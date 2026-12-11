import { describe, it, expect, beforeEach } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useEffect } from 'react'
import { ToastHost } from '../../components/common/Toast'
import { useToast, useToastStore } from '../../components/common/useToast'

function RaisesToastThenUnmounts({ message }: { message: string }) {
  const { showToast } = useToast()
  useEffect(() => showToast(message, 'error'), [message, showToast])
  return null
}

describe('ToastHost (#33)', () => {
  beforeEach(() => useToastStore.setState({ toast: null }))

  it('shows a toast raised by a component that never renders it, even after that component unmounts', () => {
    const { rerender } = render(
      <>
        <RaisesToastThenUnmounts message="Save failed" />
        <ToastHost />
      </>
    )
    rerender(<ToastHost />)
    expect(screen.getByRole('status')).toHaveTextContent('Save failed')
  })

  it('the close button clears it', () => {
    render(<ToastHost />)
    act(() => useToastStore.getState().showToast('Saved', 'success'))
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('status')).toBeNull()
    expect(useToastStore.getState().toast).toBeNull()
  })
})
