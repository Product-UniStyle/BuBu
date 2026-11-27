/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'

const ToastContext = createContext<(message: string) => void>(() => {})

export function ToastProvider({ children }: { children: ReactNode }) {
  const [message, setMessage] = useState('')
  const [show, setShow] = useState(false)
  const timer = useRef<number>(undefined)

  const toast = useCallback((m: string) => {
    setMessage(m)
    setShow(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setShow(false), 2200)
  }, [])

  return (
    <ToastContext value={toast}>
      {children}
      <div className={show ? 'toast show' : 'toast'} role="status" aria-live="polite">{message}</div>
    </ToastContext>
  )
}

export const useToast = () => useContext(ToastContext)
