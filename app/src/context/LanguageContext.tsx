/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useEffect, type ReactNode } from 'react'
import type { ApiCategory, Product } from '../lib/api'
import { T, type Lang } from '../data/translations'
import { useStored } from '../lib/useStored'

type LanguageValue = {
  lang: Lang
  toggleLang: () => void
  t: (key: string) => string
  productName: (p: Product) => string
  /** A product's category name in the current language (English when no Arabic name is set). */
  categoryOf: (p: Product) => string
  categoryName: (c: ApiCategory) => string
}

const LanguageContext = createContext<LanguageValue | null>(null)

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useStored<Lang>('bubu-lang', 'en', v => v === 'en' || v === 'ar')

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  const value: LanguageValue = {
    lang,
    toggleLang: () => setLang(l => (l === 'en' ? 'ar' : 'en')),
    t: key => T[lang][key] ?? T.en[key] ?? key,
    productName: p => (lang === 'ar' ? p.ar : p.name),
    categoryOf: p => (lang === 'ar' && p.catNameAr) || p.catName,
    categoryName: c => (lang === 'ar' && c.name.ar) || c.name.en,
  }
  return <LanguageContext value={value}>{children}</LanguageContext>
}

export function useLanguage() {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider')
  return ctx
}
