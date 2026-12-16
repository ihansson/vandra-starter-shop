'use client'

import { useState } from 'react'
import { formatMoney, shippingFor } from '../lib/money.ts'
import { useCart } from './cart.tsx'

interface Props {
  currency: string
  shipping?: { rate: number; freeOver?: number }
  /** How checkout will run: Stripe test or live mode, the demo checkout, or not at all. */
  mode: 'test' | 'live' | 'demo' | 'off'
}

export function CartView({ currency, shipping, mode }: Props) {
  const cart = useCart()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string>()
  if (!cart.ready) return <p className="muted">Loading your cart…</p>
  if (cart.items.length === 0)
    return (
      <div className="empty">
        <p>Your cart is empty.</p>
        <a className="button" href="/products">
          Shop all
        </a>
      </div>
    )

  const delivery = shippingFor(cart.subtotal, shipping)
  const toFree = shipping?.freeOver !== undefined ? shipping.freeOver - cart.subtotal : undefined

  async function checkout() {
    setBusy(true)
    setError(undefined)
    try {
      const response = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ lines: cart.items.map(({ productId, option, quantity }) => ({ productId, option, quantity })) }),
      })
      const body = (await response.json().catch(() => ({}))) as { url?: string; error?: string }
      if (!response.ok || !body.url) throw new Error(body.error ?? 'Checkout did not start. Please try again.')
      window.location.assign(body.url)
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <div className="cart">
      <ul className="cart-lines">
        {cart.items.map((item) => (
          <li key={`${item.productId}:${item.option ?? ''}`} className="cart-line">
            <a href={`/products/${item.slug}`} className="cart-thumb">
              {item.image ? <img src={item.image} alt="" /> : null}
            </a>
            <div className="cart-line-text">
              <a href={`/products/${item.slug}`}>{item.title}</a>
              {item.option ? <p className="muted small">{item.option}</p> : null}
              <button type="button" className="link" onClick={() => cart.remove(item.productId, item.option)}>
                Remove
              </button>
            </div>
            <label className="quantity">
              <span className="visually-hidden">Quantity of {item.title}</span>
              <button type="button" aria-label="One fewer" onClick={() => cart.setQuantity(item.productId, item.option, item.quantity - 1)}>
                −
              </button>
              <input
                type="number"
                min={1}
                max={20}
                value={item.quantity}
                onChange={(e) => cart.setQuantity(item.productId, item.option, Number(e.target.value) || 1)}
              />
              <button type="button" aria-label="One more" onClick={() => cart.setQuantity(item.productId, item.option, item.quantity + 1)}>
                +
              </button>
            </label>
            <p className="cart-line-total">{formatMoney(item.price * item.quantity, currency)}</p>
          </li>
        ))}
      </ul>
      <aside className="summary">
        <h2>Summary</h2>
        <dl>
          <div>
            <dt>Subtotal</dt>
            <dd>{formatMoney(cart.subtotal, currency)}</dd>
          </div>
          <div>
            <dt>Shipping</dt>
            <dd>{delivery === 0 ? 'Free' : formatMoney(delivery, currency)}</dd>
          </div>
          <div className="total">
            <dt>Total</dt>
            <dd>{formatMoney(cart.subtotal + delivery, currency)}</dd>
          </div>
        </dl>
        {toFree !== undefined && toFree > 0 ? (
          <p className="muted small">Add {formatMoney(toFree, currency)} more for free shipping.</p>
        ) : null}
        <button type="button" className="button wide" onClick={checkout} disabled={busy || mode === 'off'}>
          {busy ? 'Starting checkout…' : mode === 'demo' ? 'Place demo order' : 'Check out'}
        </button>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <CheckoutNote mode={mode} />
      </aside>
    </div>
  )
}

function CheckoutNote({ mode }: { mode: Props['mode'] }) {
  switch (mode) {
    case 'test':
      return (
        <p className="notice">
          Stripe test mode: pay with card <code>4242 4242 4242 4242</code>, any future date and any CVC.
        </p>
      )
    case 'live':
      return <p className="muted small">You will pay securely with Stripe.</p>
    case 'demo':
      return (
        <p className="notice">
          Stripe is not set up, so this places a demo order with no payment. Put your Stripe test keys in{' '}
          <code>.env.local</code> to check out with Stripe.
        </p>
      )
    default:
      return <p className="notice">Checkout is not set up yet.</p>
  }
}
