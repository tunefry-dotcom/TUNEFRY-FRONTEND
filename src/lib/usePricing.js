import { useEffect, useMemo, useState } from 'react'
import { useInitialData } from '../ssr/InitialData.jsx'
import { fetchPlans } from './billing.js'
import { PLANS, applyPricing, priceFor } from '../data/plans.jsx'

// Live plan prices (admin "Plans & Offers"). Seeds from the server-rendered
// payload when the page was rendered per request (no flash, matches the HTML),
// then revalidates from /billing/plans so a client-side visit is current too.
//
// `loaded` is true once the server has answered (or SSR supplied the data).
// Money screens (checkout, Your Plan) must not show a price before that.
// `plans` is always usable: shipped fallback prices until `loaded`.
export function usePricing() {
  const seeded = useInitialData('plans')
  const [catalogue, setCatalogue] = useState(Array.isArray(seeded) ? seeded : null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    fetchPlans()
      .then((data) => { if (alive && Array.isArray(data)) setCatalogue(data) })
      .catch(() => { if (alive) setFailed(true) })
    return () => { alive = false }
  }, [])

  const plans = useMemo(() => applyPricing(PLANS, catalogue), [catalogue])
  return {
    plans,
    catalogue,
    loaded: catalogue !== null,
    failed: failed && catalogue === null,
    priceFor: (id, fallback) => priceFor(catalogue, id, fallback),
  }
}
