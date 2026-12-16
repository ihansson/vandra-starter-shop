import { fileURLToPath } from 'node:url'
import type { NextConfig } from 'next'

/**
 * A Next.js server, not a static export: checkout and the Stripe webhook are
 * routes that run on the server. Catalogue pages are still rendered at build
 * time from the files in content/.
 */
const nextConfig: NextConfig = {
  images: { unoptimized: true },
  // Until Vandra is on npm, its packages are linked from ../vandra-cms (see
  // package.json), outside this folder, and Turbopack reads nothing outside
  // its root. So the root is the folder that holds both. Remove this line once
  // the packages come from npm.
  turbopack: { root: fileURLToPath(new URL('..', import.meta.url)) },
}

export default nextConfig
