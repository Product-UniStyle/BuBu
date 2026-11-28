import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useWishlist } from '../context/WishlistContext'
import { api, fils, type OrderSummaryRow } from '../lib/api'
import { aed } from '../lib/pricing'

type Mode = 'in' | 'up' | 'forgot' | 'reset'
const TITLE: Record<Mode, string> = { in: 'Welcome back', up: 'Join BUBU', forgot: 'Reset password', reset: 'Choose a new password' }
const SUBMIT: Record<Mode, string> = { in: 'Sign in', up: 'Create account', forgot: 'Send reset link', reset: 'Save new password' }
const linkButton = { border: 0, background: 'none', cursor: 'pointer' }

const resetTokenFromUrl = () => {
  const query = window.location.hash.split('?')[1]
  return new URLSearchParams(query ?? '').get('reset')
}

export default function AccountPage() {
  const { user, token, loading, signIn, signUp, signOut } = useAuth()
  const { wish } = useWishlist()
  const toast = useToast()
  const [mode, setMode] = useState<Mode>(() => (resetTokenFromUrl() ? 'reset' : 'in'))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [orders, setOrders] = useState<OrderSummaryRow[] | null>(null)

  useEffect(() => {
    if (!token) return
    let alive = true
    api.accountOrders(token)
      .then(rows => { if (alive) setOrders(rows) })
      .catch(() => { if (alive) setOrders([]) })
    return () => { alive = false }
  }, [token])

  if (user) {
    return (
      <>
        <div className="wrap page-title"><h1>Hi {user.firstName}!</h1></div>
        <div className="wrap" style={{ paddingBottom: 60, display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
          <div className="panel">
            <h3>My orders</h3>
            {orders === null && <p className="hint">Loading your orders…</p>}
            {orders?.length === 0 && <p className="hint">No orders yet.</p>}
            {!!orders?.length && (
              <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                {orders.map(o => (
                  <li key={o.orderNo} className="hint" style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <span>#{o.orderNo} · {o.itemCount} item{o.itemCount === 1 ? '' : 's'}</span>
                    <b>{aed(fils(o.totalFils))}</b>
                  </li>
                ))}
              </ul>
            )}
            <Link className="link" to="/shop" style={{ display: 'inline-block', marginTop: 10 }}>Shop snacks →</Link>
          </div>
          <div className="panel">
            <h3>Wishlist</h3>
            <p className="hint">{wish.length} saved snack{wish.length === 1 ? '' : 's'}</p>
            <Link className="link" to="/wishlist">Open wishlist →</Link>
          </div>
          <div className="panel">
            <h3>Profile</h3>
            <p className="hint">{user.email}</p>
            <button className="btn ghost" onClick={() => { signOut(); toast('Signed out') }}>Sign out</button>
          </div>
        </div>
      </>
    )
  }

  if (loading) return <div className="wrap page-title"><h1>Account</h1><p className="hint">Checking your session…</p></div>

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    const email = field('email')
    const password = field('password')
    setBusy(true)
    setError('')
    try {
      if (mode === 'forgot') {
        await api.forgot(email)
        toast('If that email exists, a reset link is on its way')
        setMode('in')
      } else if (mode === 'reset') {
        await api.reset(resetTokenFromUrl() ?? '', password)
        toast('Password saved. Please sign in.')
        setMode('in')
      } else if (mode === 'up') {
        await signUp({ firstName: field('first'), lastName: field('last'), email, password })
        toast('Account created')
      } else {
        await signIn(email, password)
        toast('Signed in')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="wrap auth">
      <h1 style={{ textAlign: 'center', fontSize: 40, marginBottom: 6 }}>{TITLE[mode]}</h1>
      <p className="hint" style={{ textAlign: 'center', margin: '0 0 18px' }}>
        {mode === 'forgot' ? 'We will email you a reset link.' : mode === 'reset' ? 'Pick at least 8 characters.' : 'Save addresses, track orders and keep a wishlist.'}
      </p>
      {mode !== 'forgot' && mode !== 'reset' && (
        <div className="tl">
          <button className={mode === 'in' ? 'on' : undefined} onClick={() => { setMode('in'); setError('') }}>Sign in</button>
          <button className={mode === 'up' ? 'on' : undefined} onClick={() => { setMode('up'); setError('') }}>Create account</button>
        </div>
      )}
      <form className="panel" onSubmit={submit}>
        <div className="form">
          {mode === 'up' && (
            <>
              <div className="field"><label htmlFor="u-first">First name</label><input id="u-first" name="first" required placeholder="Sara" /></div>
              <div className="field"><label htmlFor="u-last">Last name</label><input id="u-last" name="last" placeholder="Ahmed" /></div>
            </>
          )}
          {mode !== 'reset' && (
            <div className="field full"><label htmlFor="u-email">Email</label><input id="u-email" name="email" type="email" required placeholder="you@example.com" /></div>
          )}
          {mode !== 'forgot' && (
            <div className="field full">
              <label htmlFor="u-pass">Password</label>
              <input id="u-pass" name="password" type="password" required minLength={8} placeholder="At least 8 characters" autoComplete={mode === 'in' ? 'current-password' : 'new-password'} />
            </div>
          )}
          {error && <div className="full err" role="alert">{error}</div>}
          <div className="full"><button className="btn green block" disabled={busy}>{busy ? 'Please wait…' : SUBMIT[mode]}</button></div>
          <div className="full hint" style={{ textAlign: 'center' }}>
            {mode === 'in' && <button type="button" className="link" style={linkButton} onClick={() => { setMode('forgot'); setError('') }}>Forgot password?</button>}
            {(mode === 'forgot' || mode === 'reset') && <button type="button" className="link" style={linkButton} onClick={() => { setMode('in'); setError('') }}>Back to sign in</button>}
            {mode === 'up' && <>By joining you agree to our <Link className="link" to="/terms">terms</Link>.</>}
          </div>
        </div>
      </form>
    </div>
  )
}
