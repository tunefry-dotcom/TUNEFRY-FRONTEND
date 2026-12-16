import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'

// Data fetched by the server for the first rendered URL. Pages seed their
// state from it so the hydrated markup matches the server HTML, and they skip
// their first client fetch. After the first client-side navigation the data is
// dropped, so pages go back to fetching for themselves.
const InitialDataContext = createContext(null)

export function InitialDataProvider({ value, children }) {
  const location = useLocation()
  const firstKey = useRef(location.key)
  const [data, setData] = useState(value || null)

  useEffect(() => {
    if (data && location.key !== firstKey.current) setData(null)
  }, [location.key, data])

  return <InitialDataContext.Provider value={data}>{children}</InitialDataContext.Provider>
}

/** Returns the server-loaded value for `key`, or undefined when there is none. */
export function useInitialData(key) {
  const data = useContext(InitialDataContext)
  return data ? data[key] : undefined
}
