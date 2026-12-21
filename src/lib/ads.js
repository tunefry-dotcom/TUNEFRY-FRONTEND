// Google AdSense settings.
//
// A slot renders nothing until its ID is filled in, so the site never shows an
// empty ad box (before approval, or while a slot is not set up yet).
//
// To turn a slot on: AdSense > Ads > By ad unit > Display ads, create a unit,
// and paste the numeric data-ad-slot value below.
//
// Ads go on blog content pages only. Keep them off pricing, signup, checkout and
// the logged-in app: they push visitors away from buying a plan, and the app lets
// users upload audio, which falls under AdSense's copyright policy.
export const ADSENSE_CLIENT = 'ca-pub-1337496118671613'

export const AD_SLOTS = {
  article: '', // under every blog article
  daily: '', // under the article list on Tunefry Daily
}
