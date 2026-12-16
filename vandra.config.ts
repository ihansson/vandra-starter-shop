import { fsAssets } from '@vandra/assets-fs'
import { fsStore } from '@vandra/store-fs'
import { defineConfig, definePlugin } from 'vandra'
import { schema } from './schema.ts'

/**
 * Orders hold customers' names, emails and addresses, so nobody reads them
 * without signing in: not the public API, and not a preview link handed to
 * someone outside the team. Everything else stays public, as it is by default.
 * The webhook and the Studio's local user are signed in, so they can.
 */
const privateOrders = definePlugin({
  name: 'private-orders',
  access: {
    read: (actor, type) => type !== 'order' || (actor.id !== 'anonymous' && !actor.id.startsWith('preview:')),
  },
})

/**
 * Local files (mode A): the catalogue is committed in content/ and its
 * pictures in public/media/. Drafts and new uploads stay on this machine in
 * .vandra/ until they are published. Orders land in content/order/, which
 * .gitignore keeps out of git: see "Orders in production" in the README.
 */
export default defineConfig({
  schema,
  store: fsStore({ dir: './content' }),
  assets: fsAssets({ dir: './public/media', baseUrl: '/media' }),
  plugins: [privateOrders],
  // The Studio's Preview button shows the page on the site's dev server
  // (`pnpm dev`), which updates in place as you edit. Clicking text on it
  // opens the field it came from.
  preview: {
    origin: 'http://localhost:3000',
    urls: {
      product: (doc) => (typeof doc.slug === 'string' && doc.slug ? `/products/${doc.slug}` : undefined),
      collection: (doc) => (typeof doc.slug === 'string' && doc.slug ? `/collections/${doc.slug}` : undefined),
      page: (doc) => (typeof doc.slug === 'string' && doc.slug ? `/${doc.slug}` : undefined),
      settings: () => '/',
    },
  },
})
