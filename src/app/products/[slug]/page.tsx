import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { AddToCart } from '../../../components/add-to-cart.tsx'
import { ChosenImage } from '../../../components/chosen-image.tsx'
import { Gallery } from '../../../components/gallery.tsx'
import { Price } from '../../../components/price.tsx'
import { RichText } from '../../../components/rich-text.tsx'
import { getCollectionsWith, getProduct, getProductSlugs, getSettings } from '../../../lib/vandra.ts'

type Params = { params: Promise<{ slug: string }> }

export async function generateStaticParams() {
  return (await getProductSlugs()).map((slug) => ({ slug }))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const product = await getProduct((await params).slug)
  return product ? { title: product.title, description: product.summary } : {}
}

export default async function ProductPage({ params }: Params) {
  const product = await getProduct((await params).slug)
  if (!product) notFound()
  const [settings, collections] = await Promise.all([getSettings(), getCollectionsWith(product._id)])
  const currency = settings?.currency ?? 'usd'
  const images = (product.images ?? []).filter((image) => image.url).map((image) => ({ url: image.url, alt: image.alt }))
  return (
    <article className="wrap product">
      <ChosenImage>
      <Gallery images={images} />
      <div className="product-info">
        {collections.length ? (
          <p className="eyebrow">
            {collections.map((c, i) => (
              <span key={c._id}>
                {i ? ' · ' : ''}
                <a href={`/collections/${c.slug}`}>{c.title}</a>
              </span>
            ))}
          </p>
        ) : null}
        <h1>{product.title}</h1>
        <Price amount={product.price} was={product.compareAtPrice} currency={currency} />
        {product.summary ? <p className="lead">{product.summary}</p> : null}
        <AddToCart
          product={{ _id: product._id, slug: product.slug, title: product.title, price: product.price, available: product.available, image: images[0]?.url }}
          optionName={product.optionName}
          options={product.options}
        />
        <div className="prose">
          <RichText value={product.description} />
        </div>
        {product.details?.length ? (
          <dl className="details">
            {product.details.map((d) => (
              <div key={d._key}>
                <dt>{d.label}</dt>
                <dd>{d.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      </ChosenImage>
    </article>
  )
}
