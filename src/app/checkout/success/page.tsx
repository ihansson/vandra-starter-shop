import type { Metadata } from 'next'
import { ClearCart } from '../../../components/cart.tsx'
import { formatMoney } from '../../../lib/money.ts'
import { getOrder, orderIds } from '../../../lib/orders.ts'
import { getStripe, stripeConfigured } from '../../../lib/stripe.ts'

export const metadata: Metadata = { title: 'Thank you', robots: { index: false } }
export const dynamic = 'force-dynamic'

type Props = { searchParams: Promise<{ session_id?: string; order?: string }> }

/**
 * Where Stripe sends the shopper after paying, and where the demo checkout
 * lands. The order number comes from the Checkout Session, so it can be
 * shown before the webhook has saved the order.
 */
export default async function Success({ searchParams }: Props) {
  const { session_id: sessionId, order: orderId } = await searchParams
  let summary: { number: string; email?: string | null; total?: number | null; currency?: string | null; demo?: boolean } | null = null

  if (sessionId && stripeConfigured() && /^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    const session = await getStripe().checkout.sessions.retrieve(sessionId).catch(() => null)
    if (session && session.status === 'complete')
      summary = { number: orderIds(session.id).number, email: session.customer_details?.email, total: session.amount_total, currency: session.currency }
  } else if (orderId && /^order-[a-f0-9]{24}$/.test(orderId)) {
    const order = await getOrder(orderId)
    if (order) summary = { number: order.number, email: order.email, total: order.total, currency: order.currency, demo: order.source === 'demo' }
  }

  if (!summary)
    return (
      <section className="wrap narrow section">
        <h1>We could not find that order</h1>
        <p>
          If you paid, your confirmation email has the details. <a href="/">Back to the shop</a>
        </p>
      </section>
    )

  return (
    <section className="wrap narrow section confirmation">
      <ClearCart />
      <p className="eyebrow">Order {summary.number}</p>
      <h1>Thank you for your order</h1>
      <p className="lead">
        {summary.email ? <>Confirmation for {summary.email}. </> : null}
        {summary.total != null && summary.currency ? <>You paid {formatMoney(summary.total, summary.currency)}.</> : null}
      </p>
      {summary.demo ? (
        <p className="notice">
          This was a demo order: no payment was taken. It is in the Studio under Orders. Add your Stripe test keys to
          check out with Stripe instead.
        </p>
      ) : null}
      <p>
        <a className="button" href="/products">
          Keep shopping
        </a>
      </p>
    </section>
  )
}
