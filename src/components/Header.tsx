import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useCart } from '../context/CartContext'
import { useLanguage } from '../context/LanguageContext'
import { useWishlist } from '../context/WishlistContext'

const NAV = [
  ['/', 'nav_home'],
  ['/shop', 'nav_shop'],
  ['/lunchbox', 'nav_lunch'],
  ['/about', 'nav_about'],
  ['/faqs', 'nav_faq'],
]

function Search({ onSearch }: { onSearch: (q: string) => void }) {
  const { t } = useLanguage()
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    onSearch(String(new FormData(e.currentTarget).get('q')).trim())
    ;(document.activeElement as HTMLElement | null)?.blur()
  }
  return (
    <form className="search" role="search" onSubmit={submit}>
      <input name="q" type="search" placeholder={t('search')} aria-label={t('search')} />
      <button className="ibtn" style={{ width: 32, height: 32 }} aria-label="Search">
        <svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7" /><path d="m20 20-4-4" /></svg>
      </button>
    </form>
  )
}

export default function Header() {
  const { lang, toggleLang, t } = useLanguage()
  const { count } = useCart()
  const { wish } = useWishlist()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const search = (q: string) => {
    setOpen(false)
    navigate(q ? `/shop?q=${encodeURIComponent(q)}` : '/shop')
  }
  const isOn = (to: string) =>
    to === '/shop' ? pathname === '/shop' || pathname.startsWith('/product/') : pathname === to

  return (
    <header className="site">
      <div className="wrap">
        <div className="hdr">
          <Link className="logo" to="/" aria-label="BUBU home">
            <svg className="leafs" width="30" height="14" viewBox="0 0 30 14" aria-hidden="true"><path d="M15 13C11 13 4 11 2 3c7-1 12 3 13 10z" fill="#5bb043" /><path d="M15 13c4 0 11-2 13-10-7-1-12 3-13 10z" fill="#3f9a33" /></svg>
            <b>BUBU</b>
            <svg width="62" height="12" viewBox="0 0 62 12" aria-hidden="true"><path d="M4 3c14 10 40 10 54 0" stroke="#f5871f" strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
          </Link>
          <nav className="main" aria-label="Main">
            {NAV.map(([to, key]) => <Link key={to} to={to} className={isOn(to) ? 'on' : undefined}>{t(key)}</Link>)}
          </nav>
          <div className="tools">
            <Search onSearch={search} />
            <button className="lang" type="button" onClick={toggleLang} aria-label="Switch language">{lang === 'ar' ? 'English' : 'عربي'}</button>
            <Link className="ibtn" to="/wishlist" aria-label="Wishlist">
              <svg viewBox="0 0 24 24"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" /></svg>
              <span className="badge" data-n={wish.length}>{wish.length}</span>
            </Link>
            <Link className="ibtn" to="/account" aria-label="Account">
              <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4" /><path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></svg>
            </Link>
            <Link className="ibtn" to="/cart" aria-label="Bag">
              <svg viewBox="0 0 24 24"><path d="M5 8h14l-1 12H6z" /><path d="M9 8a3 3 0 0 1 6 0" /></svg>
              <span className="badge" data-n={count}>{count}</span>
            </Link>
            <button className="ibtn burger" onClick={() => setOpen(o => !o)} aria-label="Menu" aria-expanded={open}>
              <svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
          </div>
        </div>
        <div className={open ? 'mnav open' : 'mnav'}>
          <Search onSearch={search} />
          {[...NAV, ['/contact', 'contact']].map(([to, key]) => <Link key={to} to={to} onClick={() => setOpen(false)}>{t(key)}</Link>)}
        </div>
      </div>
    </header>
  )
}
