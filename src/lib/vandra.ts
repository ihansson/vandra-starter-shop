import { createClient } from '@vandra/client'
import config from '../../vandra.config.ts'

/**
 * True while the site's dev server runs. The site then shows drafts as the
 * Studio saves them, read as you, the local user. A build reads published
 * content only, so drafts never reach the deployed shop. Set
 * VANDRA_PREVIEW=off to see the dev server as the build will.
 */
export const preview = process.env.NODE_ENV === 'development' && process.env.VANDRA_PREVIEW !== 'off'

/** Where `pnpm studio` runs, for the preview page's live updates. Set VANDRA_URL if it took another port. */
export const vandraUrl = process.env.VANDRA_URL ?? 'http://127.0.0.1:4321'

/**
 * Reads the catalogue in this process, straight from content/ (and
 * .vandra/drafts in preview). In preview, text also carries invisible markers
 * of where it came from, so clicking it opens its field in the Studio.
 */
export const vandra = createClient({
  config,
  ...(preview ? ({ actor: 'local', perspective: 'draft', stega: true } as const) : {}),
})

// ------------------------------------------------------------------ fields

const card = {
  _id: true,
  title: true,
  slug: true,
  price: true,
  compareAtPrice: true,
  summary: true,
  images: true,
  available: true,
  options: { label: true, available: true },
} as const

const full = {
  ...card,
  description: true,
  optionName: true,
  options: { label: true, sku: true, available: true, image: true },
  details: { label: true, value: true },
} as const

const link = { _id: true, title: true, slug: true } as const

// ------------------------------------------------------------------ queries

export const getSettings = () =>
  vandra.singleton('settings').select({
    title: true,
    description: true,
    currency: true,
    announcement: true,
    hero: { eyebrow: true, heading: true, lead: true, image: true, collection: { title: true, slug: true } },
    featured: { _id: true, title: true, slug: true, description: true, products: card },
    navigation: { collection: link, page: link },
    footer: link,
    shipping: { rate: true, freeOver: true, countries: true },
  })

export type Settings = NonNullable<Awaited<ReturnType<typeof getSettings>>>

export const getProducts = () => vandra.from('product').select(card).orderBy('title')

export const getProduct = (slug: string) => vandra.from('product').select(full).where({ slug }).first()

export const getCollections = () => vandra.from('collection').select({ _id: true, title: true, slug: true }).orderBy('title')

export const getCollection = (slug: string) =>
  vandra
    .from('collection')
    .select({ _id: true, title: true, slug: true, description: true, image: true, products: card })
    .where({ slug })
    .first()

/** The collections a product is in, for the links under its title. */
export const getCollectionsWith = (productId: string) =>
  vandra.from('collection').select({ _id: true, title: true, slug: true }).where({ products: { contains: productId } })

export const getPage = (slug: string) =>
  vandra.from('page').select({ _id: true, title: true, slug: true, description: true, body: true }).where({ slug }).first()

export const getPageSlugs = async () => (await vandra.from('page').select({ slug: true })).map((p) => p.slug).filter(Boolean)
export const getProductSlugs = async () => (await vandra.from('product').select({ slug: true })).map((p) => p.slug).filter(Boolean)
export const getCollectionSlugs = async () =>
  (await vandra.from('collection').select({ slug: true })).map((p) => p.slug).filter(Boolean)

export type ProductCard = Awaited<ReturnType<typeof getProducts>>[number]
export type Product = NonNullable<Awaited<ReturnType<typeof getProduct>>>

/** The address of a navigation entry: a collection or a page. */
export function linkPath(entry: { _type?: string; slug: string }): string {
  return entry._type === 'collection' ? `/collections/${entry.slug}` : `/${entry.slug}`
}
