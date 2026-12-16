// Local stand-in for Vercel: serves a production build (npm run build) with
// the same routing as vercel.json, so SSR/SSG output can be checked with curl
// or a browser at http://localhost:4173.
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'

const CLIENT = path.resolve('dist/client')
const config = JSON.parse(readFileSync('vercel.json', 'utf-8'))
const { renderPage } = await import('../server/render.js')
const sitemap = (await import('../api/sitemap.js')).default
const PORT = Number(process.env.PORT || 4173)

const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json' }

// Vercel path patterns (":name", ":name*", "(regex)") → RegExp
function toRegex(source) {
  const re = source
    .replace(/:(\w+)\*/g, '(?:.*)')
    .replace(/:(\w+)/g, '[^/]+')
  return new RegExp(`^${re}$`)
}
const rewrites = config.rewrites.map((r) => ({ re: toRegex(r.source), dest: r.destination }))
const redirects = config.redirects.map((r) => ({ re: toRegex(r.source), dest: r.destination }))

function staticFile(p) {
  const candidates = [p, `${p}.html`]
  for (const c of candidates) {
    const f = path.join(CLIENT, c)
    if (f.startsWith(CLIENT) && existsSync(f) && statSync(f).isFile()) return f
  }
  return null
}

function sendFile(res, file, status = 200) {
  res.writeHead(status, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' })
  res.end(readFileSync(file))
}

createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x')
  const redirect = redirects.find((r) => r.re.test(pathname))
  if (redirect) {
    res.writeHead(308, { Location: redirect.dest })
    return res.end()
  }
  const file = pathname !== '/' && staticFile(pathname)
  if (file) return sendFile(res, file)

  const rule = rewrites.find((r) => r.re.test(pathname))
  if (!rule) {
    res.writeHead(404)
    return res.end('Not found')
  }
  if (rule.dest === '/api/ssr') {
    const { status, cacheControl, html, redirect } = await renderPage(req.url)
    if (redirect) {
      res.writeHead(status, { Location: redirect, 'Cache-Control': cacheControl })
      return res.end()
    }
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': cacheControl, 'X-Render': 'ssr' })
    return res.end(html)
  }
  if (rule.dest === '/api/sitemap') return sitemap(req, res)
  const dest = staticFile(rule.dest)
  return dest ? sendFile(res, dest) : (res.writeHead(404), res.end())
}).listen(PORT, () => console.log(`SSR preview on http://localhost:${PORT}`))
