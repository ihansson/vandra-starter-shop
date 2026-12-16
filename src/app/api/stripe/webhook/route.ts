import type Stripe from 'stripe'
import { orderFromSession, orderIds, saveOrder } from '../../../../lib/orders.ts'
import { getStripe, stripeConfigured, webhookSecret } from '../../../../lib/stripe.ts'

/**
 * Stripe calls this when a checkout finishes. Each paid Checkout Session
 * becomes an order document in Vandra, published so it shows in the
 * Studio's order list. Point Stripe here with
 * `stripe listen --forward-to localhost:3000/api/stripe/webhook` while
 * developing, or add the endpoint in the Stripe dashboard once deployed.
 */
export async function POST(request: Request) {
  const secret = webhookSecret()
  if (!stripeConfigured() || !secret)
    return Response.json({ error: 'Set STRIPE_SECRET_KEY and STRIPE_WEBHOOK_SECRET to receive webhooks.' }, { status: 503 })

  const signature = request.headers.get('stripe-signature')
  if (!signature) return Response.json({ error: 'No Stripe-Signature header.' }, { status: 400 })
  const stripe = getStripe()
  let event: Stripe.Event
  try {
    // The signature covers the exact bytes Stripe sent, so read the body as text, not JSON.
    event = await stripe.webhooks.constructEventAsync(await request.text(), signature, secret)
  } catch {
    return Response.json({ error: 'The signature does not match.' }, { status: 400 })
  }

  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const session = event.data.object
      // Bank debits and similar finish later, with async_payment_succeeded.
      if (session.payment_status === 'unpaid') break
      const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ['data.price.product'] })
      const { id } = orderIds(session.id)
      const { created } = await saveOrder(id, orderFromSession(session, items.data))
      console.log(`${created ? 'Saved' : 'Already had'} order ${id} for ${session.id}`)
      break
    }
    default:
      // Other events are acknowledged and ignored.
      break
  }
  return Response.json({ received: true })
}
