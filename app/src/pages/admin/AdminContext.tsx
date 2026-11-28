/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type Staff } from '../../lib/api'

const TOKEN_KEY = 'bubu-admin-token'

type AdminValue = {
  token: string | null
  staff: Staff | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => void
}

const AdminContext = createContext<AdminValue | null>(null)

export function AdminProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  })
  const [staff, setStaff] = useState<Staff | null>(null)
  const [loading, setLoading] = useState(Boolean(token))

  const store = useCallback((next: string | null) => {
    try {
      if (next) localStorage.setItem(TOKEN_KEY, next)
      else localStorage.removeItem(TOKEN_KEY)
    } catch {
      // storage blocked: session only
    }
    setToken(next)
  }, [])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.adminMe(token)
      .then(res => { if (alive) setStaff(res.staff) })
      .catch(() => { if (alive) { setStaff(null); store(null) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token, store])

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api.adminLogin(email, password)
    store(res.token)
    setStaff(res.staff)
  }, [store])

  const signOut = useCallback(() => {
    store(null)
    setStaff(null)
    setLoading(false)
  }, [store])

  return <AdminContext value={{ token, staff, loading, signIn, signOut }}>{children}</AdminContext>
}

export function useAdmin() {
  const ctx = useContext(AdminContext)
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider')
  return ctx
}
