import type { Product } from './api'

const SITE_NAME = 'BUBU Snacks'
const SITE_URL = import.meta.env.VITE_SITE_URL as string

const PAGES: Record<string, [title: string, description: string]> = {
  '/': ["BUBU Snacks | Fun Kids' Snacks in the UAE", "Fruit bites and baked crackers shaped like dinos, lions and stars. Shop BUBU kids' snacks online with delivery across the UAE."],
  '/shop': ["Shop Kids' Snacks", "Browse BUBU fruit bites, baked crackers and lunchbox packs for kids, delivered across the UAE."],
  '/lunchbox': ['Build a Lunchbox', "Mix and match BUBU snacks to build your child's lunchbox for the school week."],
  '/about': ['Our Story', 'Meet BUBU and the friendly characters behind our fruit bites and baked crackers for kids.'],
  '/contact': ['Contact Us', 'Get in touch with the BUBU Snacks team about an order, a product or anything else.'],
  '/faqs': ['Frequently Asked Questions', 'Answers to common questions about BUBU snacks, orders and delivery.'],
  '/shipping': ['Shipping & Delivery', 'Delivery areas, times and fees for BUBU Snacks orders in the UAE.'],
  '/returns': ['Returns & Refunds', 'How returns, replacements and refunds work at BUBU Snacks.'],
  '/privacy': ['Privacy Policy', 'How BUBU Snacks collects, uses and protects your personal information.'],
  '/terms': ['Terms & Conditions', 'The terms for shopping with BUBU Snacks.'],
  '/cart': ['Your Bag', 'Review the snacks in your bag.'],
  '/checkout': ['Checkout', 'Complete your BUBU Snacks order.'],
  '/confirm': ['Order Placed', 'Your BUBU Snacks order.'],
  '/account': ['Your Account', 'Log in or manage your BUBU Snacks account.'],
  '/wishlist': ['Your Wishlist', 'The BUBU snacks you saved.'],
  '/admin': ['Admin', 'BUBU Snacks staff area.'],
}

const setTag = (selector: string, attribute: 'content' | 'href', value: string) =>
  document.head.querySelector(selector)?.setAttribute(attribute, value)

/** Sets what browser tabs and Google show for the current page. */
export function updateSeo(pathname: string, product?: Product) {
  const path = pathname.replace(/\/+$/, '') || '/'
  const [pageTitle, pageDescription] = product
    ? [product.name, product.desc || `Buy ${product.name} from BUBU Snacks, with delivery across the UAE.`]
    : PAGES[path] ?? PAGES['/']

  const title = pageTitle.includes(SITE_NAME) ? pageTitle : `${pageTitle} | ${SITE_NAME}`
  const clean = pageDescription.replace(/\s+/g, ' ').trim()
  const description = clean.length > 160 ? `${clean.slice(0, 157).trimEnd()}...` : clean

  document.title = title
  setTag('meta[name="description"]', 'content', description)
  setTag('meta[property="og:title"]', 'content', title)
  setTag('meta[property="og:description"]', 'content', description)
  setTag('link[rel="canonical"]', 'href', SITE_URL + path)
  setTag('meta[property="og:url"]', 'content', SITE_URL + path)
}
