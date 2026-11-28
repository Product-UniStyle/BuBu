import { useState, type FormEvent } from 'react'
import { useAdmin } from './AdminContext'

export default function AdminLoginPage() {
  const { signIn } = useAdmin()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try {
      await signIn(String(data.get('email') ?? ''), String(data.get('password') ?? ''))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not sign in')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap auth">
      <h1 style={{ textAlign: 'center', fontSize: 40, marginBottom: 6 }}>BUBU admin</h1>
      <p className="hint" style={{ textAlign: 'center', margin: '0 0 18px' }}>Staff sign in. Editors cannot see coupons or staff.</p>
      <form className="panel" onSubmit={submit}>
        <div className="form">
          <div className="field full"><label htmlFor="ad-email">Email</label><input id="ad-email" name="email" type="email" required autoComplete="username" /></div>
          <div className="field full"><label htmlFor="ad-pass">Password</label><input id="ad-pass" name="password" type="password" required autoComplete="current-password" /></div>
          {error && <div className="full err" role="alert">{error}</div>}
          <div className="full"><button className="btn green block" disabled={busy}>{busy ? 'Signing in…' : 'Sign in'}</button></div>
        </div>
      </form>
    </div>
  )
}
