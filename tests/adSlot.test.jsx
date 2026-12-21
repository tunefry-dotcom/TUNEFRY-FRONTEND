import { describe, it, expect } from 'vitest'
import { renderToStaticMarkup } from 'react-dom/server'
import AdSlot from '../src/components/AdSlot.jsx'
import { AD_SLOTS, ADSENSE_CLIENT } from '../src/lib/ads.js'

describe('AdSlot', () => {
  it('renders nothing without a slot id, so there is never an empty ad box', () => {
    expect(renderToStaticMarkup(<AdSlot slot="" />)).toBe('')
    expect(renderToStaticMarkup(<AdSlot />)).toBe('')
  })

  it('renders a responsive adsbygoogle unit for the publisher when a slot id is set', () => {
    const html = renderToStaticMarkup(<AdSlot slot="1234567890" />)
    expect(html).toContain('class="adsbygoogle"')
    expect(html).toContain(`data-ad-client="${ADSENSE_CLIENT}"`)
    expect(html).toContain('data-ad-slot="1234567890"')
    expect(html).toContain('data-full-width-responsive="true"')
    expect(html).toContain('Advertisement')
  })
})

describe('ad config', () => {
  it('uses the Tunefry publisher id and only configures blog slots', () => {
    expect(ADSENSE_CLIENT).toBe('ca-pub-1337496118671613')
    expect(Object.keys(AD_SLOTS).sort()).toEqual(['article', 'daily'])
  })
})
