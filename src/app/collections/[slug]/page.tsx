import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductGrid } from '../../../components/product-card.tsx'
import { getCollection, getCollectionSlugs, getSettings } from '../../../lib/vandra.ts'

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getCollectionSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const collection = await getCollection((await params).slug)
  return collection ? { title: collection.title, description: collection.description } : {}
}

export default async function CollectionPage({ params }: Params) {
  const collection = await getCollection((await params).slug)
  if (!collection) notFound()
  const settings = await getSettings()
  return (
    <>
      <section className="collection-head">
        {collection.image ? <img src={collection.image.url} alt={collection.image.alt ?? ''} /> : null}
        <div className="wrap">
          <h1>{collection.title}</h1>
          {collection.description ? <p className="lead">{collection.description}</p> : null}
        </div>
      </section>
      <section className="wrap section">
        <ProductGrid products={collection.products ?? []} currency={settings?.currency ?? 'usd'} />
      </section>
    </>
  )
}
