import type { ProductCard as Card } from '../lib/vandra.ts'
import { Price } from './price.tsx'

export function ProductCard({ product, currency }: { product: Card; currency: string }) {
  const image = product.images?.[0]
  const soldOut = product.available === false || (product.options?.length ? product.options.every((o) => o.available === false) : false)
  const hover = product.images?.[1]
  return (
    <a href={`/products/${product.slug}`} className="card">
      <div className="card-image">
        {image ? <img src={image.url} alt={image.alt ?? ''} loading="lazy" /> : null}
        {hover ? <img src={hover.url} alt="" loading="lazy" className="card-hover" aria-hidden="true" /> : null}
        {soldOut ? <span className="badge">Sold out</span> : product.compareAtPrice ? <span className="badge sale">Sale</span> : null}
      </div>
      <div className="card-text">
        <h3>{product.title}</h3>
        <Price amount={product.price} was={product.compareAtPrice} currency={currency} />
      </div>
    </a>
  )
}

export function ProductGrid({ products, currency }: { products: readonly Card[]; currency: string }) {
  return (
    <div className="grid">
      {products.map((product) => (
        <ProductCard key={product._id} product={product} currency={currency} />
      ))}
    </div>
  )
}
