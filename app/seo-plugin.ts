import { readFileSync } from 'node:fs'
import type { Plugin } from 'vite'

const PAGES = ['/', '/shop', '/lunchbox', '/about', '/contact', '/faqs', '/shipping', '/returns', '/privacy', '/terms']
const PRIVATE_PAGES = ['/admin', '/account', '/cart', '/checkout', '/confirm', '/wishlist']

/** VITE_SITE_URL if set, otherwise the address Vercel gives the live site while it builds. */
export function getSiteUrl(env: Record<string, string | undefined>) {
  const url = env.VITE_SITE_URL || env.VERCEL_PROJECT_PRODUCTION_URL || ''
  return url && (/^https?:\/\//.test(url) ? url : `https://${url}`).replace(/\/+$/, '')
}

async function getProductPaths(apiUrl: string) {
  const res = await fetch(`${apiUrl.replace(/\/+$/, '')}/api/products`, { signal: AbortSignal.timeout(20000) })
  if (!res.ok) throw new Error(`the server answered ${res.status}`)
  const products = (await res.json()) as { slug: string }[]
  return products.map(p => `/product/${encodeURIComponent(p.slug)}`)
}

/** Fills in the site address in index.html and writes robots.txt, sitemap.xml and the sharing picture. */
export function seo(siteUrl: string, apiUrl: string): Plugin {
  return {
    name: 'bubu-seo',
    transformIndexHtml(html) {
      if (siteUrl) return html.replaceAll('%SITE_URL%', siteUrl)
      return html.replace(/^.*%SITE_URL%.*\r?\n/gm, '')
    },
    async generateBundle() {
      const emit = (fileName: string, source: string | Uint8Array) => this.emitFile({ type: 'asset', fileName, source })
      emit('share.jpg', readFileSync(new URL('./src/assets/range.jpg', import.meta.url)))

      const robots = ['User-agent: *', ...PRIVATE_PAGES.map(p => `Disallow: ${p}`)]
      if (!siteUrl) {
        this.warn('No site address (VITE_SITE_URL), so sitemap.xml was not made.')
        emit('robots.txt', robots.join('\n') + '\n')
        return
      }
      emit('robots.txt', [...robots, '', `Sitemap: ${siteUrl}/sitemap.xml`].join('\n') + '\n')

      let products: string[] = []
      try {
        products = await getProductPaths(apiUrl)
      } catch (err) {
        this.warn(`Products are missing from sitemap.xml: ${(err as Error).message}`)
      }
      const urls = [...PAGES, ...products].map(p => `  <url><loc>${siteUrl}${p}</loc></url>`)
      emit(
        'sitemap.xml',
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`,
      )
    },
  }
}
