import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../context/LanguageContext'
import { useProducts } from '../context/ProductsContext'
import { useToast } from './Toast'

export default function Footer() {
  const { t, categoryName } = useLanguage()
  const { categories } = useProducts()
  const toast = useToast()
  const join = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    e.currentTarget.reset()
    toast('Welcome to the BUBU Club! (mock)')
  }

  return (
    <footer>
      <div className="wrap">
        <div className="fgrid">
          <div>
            <Link className="logo" to="/" aria-label="BUBU home">
              <b>BUBU</b>
              <svg width="62" height="12" viewBox="0 0 62 12" aria-hidden="true"><path d="M4 3c14 10 40 10 54 0" stroke="#f5871f" strokeWidth="5" fill="none" strokeLinecap="round" /></svg>
            </Link>
            <p>{t('foot_blurb')}</p>
            <div className="social" aria-label="Social links">
              <Link to="/contact" aria-label="Instagram">IG</Link>
              <Link to="/contact" aria-label="TikTok">TT</Link>
              <Link to="/contact" aria-label="Facebook">FB</Link>
              <Link to="/contact" aria-label="YouTube">YT</Link>
            </div>
          </div>
          <div>
            <h4>{t('f_shop')}</h4>
            <ul>
              {categories.slice(0, 4).map(c => (
                <li key={c.key}><Link to={`/shop?cat=${encodeURIComponent(c.key)}`}>{categoryName(c)}</Link></li>
              ))}
              <li><Link to="/lunchbox">Lunchbox Multipack</Link></li>
              <li><Link to="/shop">{t('all_snacks')}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t('f_help')}</h4>
            <ul>
              <li><Link to="/contact">{t('contact')}</Link></li>
              <li><Link to="/shipping">{t('shipping')}</Link></li>
              <li><Link to="/returns">{t('returns')}</Link></li>
              <li><Link to="/faqs">{t('nav_faq')}</Link></li>
              <li><Link to="/about">{t('nav_about')}</Link></li>
            </ul>
          </div>
          <div>
            <h4>{t('f_club')}</h4>
            <p>{t('f_club_p')}</p>
            <form className="news" onSubmit={join}>
              <input type="email" required placeholder="Parent's email" aria-label="Email" />
              <button>{t('join')}</button>
            </form>
          </div>
        </div>
        <div className="legal">
          <span>© 2026 BUBU Foods. Dubai, UAE.</span>
          <span><Link to="/privacy">Privacy policy</Link> · <Link to="/terms">Terms &amp; conditions</Link></span>
        </div>
      </div>
    </footer>
  )
}
