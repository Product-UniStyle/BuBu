import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import { getSiteUrl, seo } from './seo-plugin.ts'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = { ...process.env, ...loadEnv(mode, process.cwd(), 'VITE_') }
  const siteUrl = getSiteUrl(env)
  return {
    plugins: [react(), seo(siteUrl, env.VITE_API_URL || siteUrl)],
    define: { 'import.meta.env.VITE_SITE_URL': JSON.stringify(siteUrl) },
    server: {
      port: 5174,
      strictPort: true,
      proxy: {
        '/api': 'http://127.0.0.1:4000',
        '/uploads': 'http://127.0.0.1:4000',
      },
    },
  }
})
