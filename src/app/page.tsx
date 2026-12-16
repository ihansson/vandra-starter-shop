import { ProductGrid } from '../components/product-card.tsx'
import { getSettings } from '../lib/vandra.ts'

export default async function Home() {
  const settings = await getSettings()
  if (!settings) return <p className="wrap">Publish the shop's Settings in the Studio to see the homepage.</p>
  const { hero } = settings
  return (
    <>
      {hero ? (
        <section className="hero">
          {hero.image ? <img className="hero-image" src={hero.image.url} alt={hero.image.alt ?? ''} /> : null}
          <div className="hero-text">
            {hero.eyebrow ? <p className="eyebrow">{hero.eyebrow}</p> : null}
            <h1>{hero.heading}</h1>
            {hero.lead ? <p className="lead">{hero.lead}</p> : null}
            <a className="button" href={hero.collection ? `/collections/${hero.collection.slug}` : '/products'}>
              {hero.collection ? `Shop ${hero.collection.title.toLowerCase()}` : 'Shop all'}
            </a>
          </div>
        </section>
      ) : null}
      {settings.featured?.map((collection) => (
        <section key={collection._id} className="wrap section">
          <div className="section-head">
            <div>
              <h2>{collection.title}</h2>
              {collection.description ? <p className="muted">{collection.description}</p> : null}
            </div>
            <a href={`/collections/${collection.slug}`} className="more">
              View all
            </a>
          </div>
          <ProductGrid products={(collection.products ?? []).slice(0, 4)} currency={settings.currency} />
        </section>
      ))}
    </>
  )
}
