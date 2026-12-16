import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { scrollTopInstant } from '../lib/smoothScroll'

export default function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    scrollTopInstant()
  }, [pathname])
  return null
}
