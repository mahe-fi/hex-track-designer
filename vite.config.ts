import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { thirdPartyNotices } from './scripts/thirdPartyNotices.ts'

/**
 * The Content Security Policy of the built site. GitHub Pages can't send headers, so it goes in a <meta> tag: scripts,
 * styles, fonts and connections from the site only, images also from data: and blob: URLs (the PDF export draws through
 * them), no plugins, no inline scripts, and nothing sent anywhere else. (frame-ancestors can't be set in a <meta> tag.)
 */
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  "connect-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ')

/** Adds the Content Security Policy to the built page only: the dev server needs inline scripts for hot reloading. */
function contentSecurityPolicy(): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: () => [
      { tag: 'meta', attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY }, injectTo: 'head-prepend' },
    ],
  }
}

/**
 * The site's path: /hex-track-designer/ on GitHub Pages (pnpm build:site sets it unless SITE_BASE is already set, as
 * the preview's is), unset everywhere else.
 */
const siteBase = process.env.SITE_BASE

// https://vite.dev/config/
export default defineConfig({
  // On the site the app sits under app/, beside the documentation pages at the site root (site/); elsewhere at /.
  base: siteBase ? `${siteBase}app/` : '/',
  build: { outDir: siteBase ? 'dist/app' : 'dist' },
  plugins: [react(), contentSecurityPolicy(), thirdPartyNotices()],
  server: {
    // Under WSL, file changes on a Windows drive (/mnt/c, /mnt/d…) don't reach the file watcher, so the dev server
    // would keep serving stale code. Poll there instead (see "WSL" in README.md).
    watch: { usePolling: process.cwd().startsWith('/mnt/') },
  },
})
