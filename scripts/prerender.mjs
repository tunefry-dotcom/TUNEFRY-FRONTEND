// Post-build step:
//  1. moves the client index.html to dist/server/template.html (the SSR
//     template) so Vercel never serves the bare shell for "/";
//  2. prerenders the static public pages to dist/client/<route>.html
//     (served at /<route> thanks to "cleanUrls" in vercel.json);
//  3. writes dist/client/app-shell.html, the empty, noindex shell that the
//     logged-in app routes are served from.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import path from 'node:path'

const DIST = path.resolve('dist')
const CLIENT = path.join(DIST, 'client')
const SERVER = path.join(DIST, 'server')

// '/pricing' and '/refer-earn-public' are NOT here: they show admin-editable values
// (plan prices, referral %) so they are rendered per request (see vercel.json).
export const PRERENDER_ROUTES = [
  '/services',
  '/distribution',
  '/playlist-pitching',
  '/callertune',
  '/song-transfer',
  '/content-id',
  '/trending',
  '/about',
  '/contact',
  '/terms',
  '/privacy',
  '/refund',
  '/login',
  '/forgot-password',
]

mkdirSync(SERVER, { recursive: true })
renameSync(path.join(CLIENT, 'index.html'), path.join(SERVER, 'template.html'))

const { renderPage, fillTemplate } = await import('../server/render.js')
const template = readFileSync(path.join(SERVER, 'template.html'), 'utf-8')

let failed = 0
for (const route of PRERENDER_ROUTES) {
  const { status, html } = await renderPage(route, { withData: false })
  if (status !== 200) {
    console.error(`  ✗ ${route} rendered with status ${status}`)
    failed++
    continue
  }
  const file = path.join(CLIENT, `${route.slice(1)}.html`)
  mkdirSync(path.dirname(file), { recursive: true })
  writeFileSync(file, html)
  console.log(`  ✓ ${route} → ${path.relative(DIST, file)}`)
}

const shell = fillTemplate(template, {
  head: '<title>Tunefry</title>\n    <meta name="robots" content="noindex, nofollow">',
})
writeFileSync(path.join(CLIENT, 'app-shell.html'), shell)
console.log('  ✓ app shell → client/app-shell.html')

if (failed) {
  console.error(`prerender: ${failed} route(s) failed`)
  process.exit(1)
}
