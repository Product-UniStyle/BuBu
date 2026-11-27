/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from 'react'
import { useStored } from '../lib/useStored'

export type User = { first: string; last: string; email: string }

type AuthValue = { user: User | null; signIn: (u: User) => void; signOut: () => void }

const AuthContext = createContext<AuthValue | null>(null)

const isUser = (v: unknown) =>
  typeof v === 'object' && v !== null && typeof (v as User).first === 'string' && typeof (v as User).email === 'string'

// Mock only: no password check. Replace with real auth when the backend exists.
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useStored<User | null>('bubu-user', null, isUser)
  return (
    <AuthContext value={{ user, signIn: setUser, signOut: () => setUser(null) }}>{children}</AuthContext>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
