import { create } from 'zustand'
import { extractErrorMessage } from '../../utils/apiErrors'

type ToastType = 'success' | 'error' | 'info'

interface ToastState {
  toast: { id: number; message: string; type: ToastType } | null
  showToast: (message: string, type?: ToastType) => void
  hideToast: () => void
}

// One app-wide toast, rendered by <ToastHost /> in App, so a toast survives the
// caller unmounting or navigating away (#33).
export const useToastStore = create<ToastState>((set) => ({
  toast: null,
  showToast: (message, type = 'info') =>
    set((s) => ({ toast: { id: (s.toast?.id ?? 0) + 1, message, type } })),
  hideToast: () => set({ toast: null }),
}))

export function useToast() {
  const showToast = useToastStore((s) => s.showToast)
  const hideToast = useToastStore((s) => s.hideToast)
  // shortcut: ToastComponent is always null now; kept so files on unmerged branches still compile. Drop once they land.
  return { showToast, hideToast, ToastComponent: null }
}

/** onError for mutations whose callers show nothing on failure (#68). */
export function toastError(err: unknown) {
  useToastStore.getState().showToast(extractErrorMessage(err), 'error')
}
