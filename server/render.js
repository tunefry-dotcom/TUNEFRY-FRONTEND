// Shared HTML assembly for the Vercel SSR function, the build-time prerender
// script and the local preview server. Expects a production build:
//   dist/server/entry-server.js   (vite build --ssr)
//   dist/server/template.html     (the client index.html, saved by prerender)
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const DIST = path.resolve(process.env.TUNEFRY_DIST || path.join(process.cwd(), 'dist'))

let cached = null
export async function loadRenderer() {
  if (!cached) {
    const entry = await import(pathToFileURL(path.join(DIST, 'server', 'entry-server.js')).href)
    const template = readFileSync(path.join(DIST, 'server', 'template.html'), 'utf-8')
    cached = { entry, template }
  }
  return cached
}

function safeJson(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
}

export function fillTemplate(template, { head = '', html = '', data = null }) {
  const dataTag = data ? `<script>window.__INITIAL_DATA__=${safeJson(data)}</script>` : ''
  return template
    .replace('<!--app-head-->', () => head)
    .replace('<!--app-html-->', () => html)
    .replace('<!--app-data-->', () => dataTag)
}

/**
 * Server-render one URL. Returns { status, html, cacheControl }.
 * `withData` loads route data (home content, blog posts) before rendering.
 */
export async function renderPage(url, { withData = true } = {}) {
  const { entry, template } = await loadRenderer()
  const pathname = new URL(url, 'http://localhost').pathname

  let status = 200
  let data = null
  if (withData) {
    const loaded = await entry.loadRouteData(pathname)
    if (loaded.redirect) {
      return { status: loaded.status || 301, redirect: loaded.redirect, cacheControl: 'public, max-age=0, s-maxage=300', html: '' }
    }
    status = loaded.status
    data = loaded.data
  }

  const { html, head, notFound } = entry.render(url, data)
  if (status === 200 && notFound) status = 404

  // Fresh pages are cached at the edge for 60 seconds. No long stale-while-
  // revalidate window: it served the OLD article to the first visitor after
  // every expiry, so admin edits looked like they had not saved. 404s briefly;
  // backend failures not at all.
  const cacheControl =
    status === 200
      ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=10'
      : status === 404
        ? 'public, max-age=0, s-maxage=60'
        : 'no-store'

  return { status, cacheControl, html: fillTemplate(template, { head, html, data }) }
}
