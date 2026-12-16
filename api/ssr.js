// Vercel Node function: server-renders the per-request public routes
// ("/", "/article/:slug", "/daily-public", "/signup") and answers every
// unknown URL with a real 404 page. See vercel.json for the routing.
import { renderPage } from '../server/render.js'

export default async function handler(req, res) {
  try {
    const { status, cacheControl, html } = await renderPage(req.url || '/')
    res.statusCode = status
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', cacheControl)
    res.end(html)
  } catch (err) {
    console.error('[ssr] render failed for', req.url, err)
    res.statusCode = 500
    res.setHeader('Content-Type', 'text/html; charset=utf-8')
    res.setHeader('Cache-Control', 'no-store')
    res.end('<!DOCTYPE html><title>Tunefry</title><p>Something went wrong. Please refresh the page.</p>')
  }
}
