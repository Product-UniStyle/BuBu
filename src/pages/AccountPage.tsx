import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useToast } from '../components/Toast'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useWishlist } from '../context/WishlistContext'
import { aed } from '../lib/pricing'

type Mode = 'in' | 'up' | 'forgot'
const TITLE = { in: 'Welcome back', up: 'Join BUBU', forgot: 'Reset password' }
const SUBMIT = { in: 'Sign in', up: 'Create account', forgot: 'Send reset link' }
const linkButton = { border: 0, background: 'none', cursor: 'pointer' }

export default function AccountPage() {
  const { user, signIn, signOut } = useAuth()
  const { order } = useCart()
  const { wish } = useWishlist()
  const toast = useToast()
  const [mode, setMode] = useState<Mode>('in')

  if (user) {
    return (
      <>
        <div className="wrap page-title"><h1>Hi {user.first}!</h1></div>
        <div className="wrap" style={{ paddingBottom: 60, display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
          <div className="panel">
            <h3>My orders</h3>
            <p className="hint">{order ? `#${order.no} · ${aed(order.total)} · Out for delivery` : 'No orders yet.'}</p>
            <Link className="link" to="/shop">Shop snacks →</Link>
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

  // Mock: the password is validated by the form but never read or stored.
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (mode === 'forgot') {
      toast('Reset link sent (mock)')
      setMode('in')
      return
    }
    const data = new FormData(e.currentTarget)
    const field = (name: string) => String(data.get(name) ?? '').trim()
    const email = field('email')
    const fromEmail = email.split('@')[0].replace(/^\w/, c => c.toUpperCase())
    signIn({ first: mode === 'up' ? field('first') : fromEmail, last: mode === 'up' ? field('last') : '', email })
    toast(mode === 'up' ? 'Account created' : 'Signed in')
  }

  return (
    <div className="wrap auth">
      <h1 style={{ textAlign: 'center', fontSize: 40, marginBottom: 6 }}>{TITLE[mode]}</h1>
      <p className="hint" style={{ textAlign: 'center', margin: '0 0 18px' }}>
        {mode === 'forgot' ? 'We will email you a reset link.' : 'Save addresses, track orders and keep a wishlist.'}
      </p>
      {mode !== 'forgot' && (
        <div className="tl">
          <button className={mode === 'in' ? 'on' : undefined} onClick={() => setMode('in')}>Sign in</button>
          <button className={mode === 'up' ? 'on' : undefined} onClick={() => setMode('up')}>Create account</button>
        </div>
      )}
      <form className="panel" onSubmit={submit}>
        <div className="form">
          {mode === 'up' && (
            <>
              <div className="field"><label htmlFor="u-first">First name</label><input id="u-first" name="first" required placeholder="Sara" /></div>
              <div className="field"><label htmlFor="u-last">Last name</label><input id="u-last" name="last" required placeholder="Ahmed" /></div>
            </>
          )}
          <div className="field full"><label htmlFor="u-email">Email</label><input id="u-email" name="email" type="email" required placeholder="you@example.com" /></div>
          {mode !== 'forgot' && (
            <div className="field full"><label htmlFor="u-pass">Password</label><input id="u-pass" type="password" required minLength={6} placeholder="At least 6 characters" /></div>
          )}
          <div className="full"><button className="btn green block">{SUBMIT[mode]}</button></div>
          <div className="full hint" style={{ textAlign: 'center' }}>
            {mode === 'in' && <button type="button" className="link" style={linkButton} onClick={() => setMode('forgot')}>Forgot password?</button>}
            {mode === 'forgot' && <button type="button" className="link" style={linkButton} onClick={() => setMode('in')}>Back to sign in</button>}
            {mode === 'up' && <>By joining you agree to our <Link className="link" to="/terms">terms</Link>.</>}
          </div>
        </div>
      </form>
    </div>
  )
}
