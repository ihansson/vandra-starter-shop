import type { Metadata } from 'next'
import { ProductGrid } from '../../components/product-card.tsx'
import { getProducts, getSettings } from '../../lib/vandra.ts'

export const metadata: Metadata = { title: 'Shop all' }

export default async function Products() {
  const [settings, products] = await Promise.all([getSettings(), getProducts()])
  return (
    <section className="wrap section">
      <div className="page-head">
        <h1>Shop all</h1>
        <p className="muted">{products.length} things, made in small batches.</p>
      </div>
      <ProductGrid products={products} currency={settings?.currency ?? 'usd'} />
    </section>
  )
}
