import type { Metadata } from 'next'
import { CartView } from '../../components/cart-view.tsx'
import { getSettings } from '../../lib/vandra.ts'
import { demoAllowed, stripeConfigured, stripeLive } from '../../lib/stripe.ts'

export const metadata: Metadata = { title: 'Cart' }
// Whether Stripe is set up is read when the page is requested, not at build time.
export const dynamic = 'force-dynamic'

export default async function CartPage() {
  const settings = await getSettings()
  const mode = stripeConfigured() ? (stripeLive() ? 'live' : 'test') : demoAllowed() ? 'demo' : 'off'
  return (
    <section className="wrap section">
      <div className="page-head">
        <h1>Your cart</h1>
      </div>
      <CartView currency={settings?.currency ?? 'usd'} shipping={settings?.shipping} mode={mode} />
    </section>
  )
}
