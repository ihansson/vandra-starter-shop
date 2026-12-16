import { CartError, parseCart, priceCart } from '../../../lib/checkout.ts'
import { checkoutSession, demoOrder, loadCatalogue, orderIds, saveOrder } from '../../../lib/orders.ts'
import { demoAllowed, getStripe, shopUrl, stripeConfigured } from '../../../lib/stripe.ts'

/**
 * Starts a checkout for the cart in the request body. With Stripe set up it
 * makes a Checkout Session and answers with its address. Without Stripe, on
 * the dev server, it places a demo order straight away (see `demoAllowed`).
 */
export async function POST(request: Request) {
  try {
    const cart = parseCart(await request.json().catch(() => null))
    const { products, settings } = await loadCatalogue(cart.map((line) => line.productId))
    const priced = priceCart(cart, products, settings)
    if (stripeConfigured()) {
      const session = await getStripe().checkout.sessions.create(
        checkoutSession(priced, settings.shipping?.countries, shopUrl(request)),
      )
      return Response.json({ url: session.url })
    }
    if (!demoAllowed()) return Response.json({ error: 'Checkout is not set up yet.' }, { status: 503 })
    const seed = `demo:${crypto.randomUUID()}`
    const { id } = orderIds(seed)
    await saveOrder(id, demoOrder(priced, 'demo@example.com', seed))
    return Response.json({ url: `/checkout/success?order=${id}` })
  } catch (error) {
    if (error instanceof CartError) return Response.json({ error: error.message }, { status: 400 })
    console.error(error)
    return Response.json({ error: 'Something went wrong starting the checkout. Please try again.' }, { status: 500 })
  }
}
