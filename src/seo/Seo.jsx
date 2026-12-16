import { createContext, useContext, useEffect } from 'react'
import { buildHead } from './head'

// On the server, a collector object is provided; <Seo> writes its meta into it
// during render so the server can emit the tags in <head>. In the browser there
// is no collector and <Seo> updates document.head after render instead.
const HeadContext = createContext(null)

export function HeadProvider({ collector, children }) {
  return <HeadContext.Provider value={collector}>{children}</HeadContext.Provider>
}

export default function Seo(props) {
  const collector = useContext(HeadContext)
  if (collector) collector.meta = props

  const key = JSON.stringify(props)
  useEffect(() => {
    const { title, tags } = buildHead(props)
    document.title = title
    document.head.querySelectorAll('[data-seo]').forEach((el) => el.remove())
    document.head.insertAdjacentHTML('beforeend', tags)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return null
}
