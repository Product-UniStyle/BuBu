/* eslint-disable react-refresh/only-export-components */
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api, type Customer } from '../lib/api'

const TOKEN_KEY = 'bubu-token'

export type User = Customer

type AuthValue = {
  user: User | null
  token: string | null
  loading: boolean
  signIn: (email: string, password: string) => Promise<void>
  signUp: (input: { firstName: string; lastName: string; email: string; password: string }) => Promise<void>
  signOut: () => void
  refresh: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => {
    try { return localStorage.getItem(TOKEN_KEY) } catch { return null }
  })
  const [user, setUser] = useState<User | null>(null)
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

  const refresh = useCallback(async () => {
    if (!token) { setUser(null); return }
    try {
      const { user: me } = await api.me(token)
      setUser(me)
    } catch {
      setUser(null)
      store(null)
    }
  }, [token, store])

  useEffect(() => {
    if (!token) return
    let alive = true
    api.me(token)
      .then(({ user: me }) => { if (alive) setUser(me) })
      .catch(() => { if (alive) { setUser(null); store(null) } })
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [token, store])

  const signIn = useCallback(async (email: string, password: string) => {
    const res = await api.login(email, password)
    store(res.token)
    setUser(res.user)
  }, [store])

  const signUp = useCallback(async (input: { firstName: string; lastName: string; email: string; password: string }) => {
    const res = await api.register(input)
    store(res.token)
    setUser(res.user)
  }, [store])

  const signOut = useCallback(() => {
    store(null)
    setUser(null)
    setLoading(false)
  }, [store])

  return (
    <AuthContext value={{ user, token, loading, signIn, signUp, signOut, refresh }}>
      {children}
    </AuthContext>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
