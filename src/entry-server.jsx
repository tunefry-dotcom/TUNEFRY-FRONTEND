import { StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from './App.jsx'
import { HeadProvider } from './seo/Seo.jsx'
import { renderHeadString } from './seo/head.js'

export { loadRouteData } from './ssr/loaders.js'

/**
 * Render one URL to HTML.
 * @param {string} url      path + query, e.g. "/article/foo"
 * @param {object} data     route data from loadRouteData (or null)
 * @returns {{ html: string, head: string, notFound: boolean }}
 */
export function render(url, data = null) {
  const collector = { meta: null }
  const html = renderToString(
    <StrictMode>
      <HeadProvider collector={collector}>
        <StaticRouter location={url}>
          <App initialData={data} />
        </StaticRouter>
      </HeadProvider>
    </StrictMode>,
  )
  const meta = collector.meta || {}
  return { html, head: renderHeadString(meta), notFound: Boolean(meta.notFound) }
}
