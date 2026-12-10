import { useEffect, useState } from 'react'
import { useToastStore } from './useToast'

interface ToastProps {
  message: string
  type?: 'success' | 'error' | 'info'
  duration?: number
  onClose?: () => void
}

export function Toast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      onClose?.()
    }, duration)

    return () => clearTimeout(timer)
  }, [duration, onClose])

  const bgColors = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    info: 'bg-blue-500',
  }

  const icons = {
    success: 'check_circle',
    error: 'error',
    info: 'info',
  }

  if (!isVisible) return null

  return (
    <div role="status" className="fixed bottom-20 lg:bottom-4 end-4 z-[70] animate-in slide-in-from-bottom-2 fade-in duration-200">
      <div className={`${bgColors[type]} text-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 min-w-[200px]`}>
        <span className="material-symbols-outlined text-sm">{icons[type]}</span>
        <span className="text-sm font-medium">{message}</span>
        <button
          onClick={() => {
            setIsVisible(false)
            onClose?.()
          }}
          aria-label="Close"
          className="ml-2 text-white/80 hover:text-white"
        >
          <span className="material-symbols-outlined text-sm">close</span>
        </button>
      </div>
    </div>
  )
}

/** Renders the app-wide toast raised by useToast().showToast. Mount once, in App. */
export function ToastHost() {
  const toast = useToastStore((s) => s.toast)
  const hideToast = useToastStore((s) => s.hideToast)
  if (!toast) return null
  // key: a new toast restarts the timer even when the message repeats
  return <Toast key={toast.id} message={toast.message} type={toast.type} onClose={hideToast} />
}
