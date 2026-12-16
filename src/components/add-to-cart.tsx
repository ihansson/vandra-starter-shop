'use client'

import { useState } from 'react'
import { useCart } from './cart.tsx'
import { useChosenImage } from './chosen-image.tsx'

interface Props {
  product: { _id: string; slug: string; title: string; price: number; available?: boolean; image?: string }
  optionName?: string
  options?: ReadonlyArray<{ _key: string; label: string; available?: boolean; image?: { url: string } }>
}

/** The option picker, quantity and the Add to cart button on a product page. */
export function AddToCart({ product, optionName, options }: Props) {
  const cart = useCart()
  const choices = options ?? []
  const [option, setOption] = useState(choices.find((o) => o.available !== false)?.label)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)
  const { choose } = useChosenImage()
  const chosen = choices.find((o) => o.label === option)
  const soldOut = product.available === false || (choices.length > 0 && !choices.some((o) => o.available !== false))

  return (
    <form
      className="buy"
      onSubmit={(event) => {
        event.preventDefault()
        cart.add({
          productId: product._id,
          slug: product.slug,
          title: product.title,
          price: product.price,
          quantity,
          ...(chosen ? { option: chosen.label } : {}),
          ...(chosen?.image?.url || product.image ? { image: chosen?.image?.url ?? product.image } : {}),
        })
        setAdded(true)
      }}
    >
      {choices.length > 0 ? (
        <fieldset className="options">
          <legend>{optionName ?? 'Option'}</legend>
          {choices.map((o) => (
            <label key={o._key} className={o.available === false ? 'option sold-out' : 'option'}>
              <input
                type="radio"
                name="option"
                value={o.label}
                checked={option === o.label}
                disabled={o.available === false}
                onChange={() => {
                  setOption(o.label)
                  setAdded(false)
                  if (o.image?.url) choose(o.image.url)
                }}
              />
              <span>{o.label}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <div className="buy-row">
        <label className="quantity">
          <span className="visually-hidden">Quantity</span>
          <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="One fewer">
            −
          </button>
          <input type="number" min={1} max={20} value={quantity} onChange={(e) => setQuantity(Math.max(1, Math.min(20, Number(e.target.value) || 1)))} />
          <button type="button" onClick={() => setQuantity((q) => Math.min(20, q + 1))} aria-label="One more">
            +
          </button>
        </label>
        <button type="submit" className="button" disabled={soldOut}>
          {soldOut ? 'Sold out' : 'Add to cart'}
        </button>
      </div>
      <p className="added" role="status">
        {added ? (
          <>
            Added to your cart. <a href="/cart">View cart</a>
          </>
        ) : null}
      </p>
    </form>
  )
}
