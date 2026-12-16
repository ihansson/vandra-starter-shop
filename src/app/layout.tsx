import { VandraPreview } from '@vandra/preview/next'
import type { Metadata } from 'next'
import type { ReactNode } from 'react'
import { CartLink, CartProvider } from '../components/cart.tsx'
import { getSettings, linkPath, preview, vandraUrl } from '../lib/vandra.ts'
import './styles.css'

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings()
  const title = settings?.title ?? 'Shop'
  return { title: { default: title, template: `%s | ${title}` }, description: settings?.description }
}

export default async function RootLayout({ children }: { children: ReactNode }) {
  const settings = await getSettings()
  return (
    <html lang="en">
      <body>
        <CartProvider>
          {preview ? (
            <>
              <p className="preview">Preview: drafts are shown. The built shop shows published content only.</p>
              {/* Updates the page in place as the Studio saves, and opens a field when its text is clicked. */}
              <VandraPreview server={vandraUrl} />
            </>
          ) : null}
          <p className="beta">
            <strong>Beta</strong> This shop is a starter kit in progress, not for production use. No real payments.
          </p>
          {settings?.announcement ? <p className="announcement">{settings.announcement}</p> : null}
          <header className="site-header">
            <div className="wrap header-inner">
              <a href="/" className="logo">
                {settings?.title ?? 'Shop'}
              </a>
              <nav aria-label="Main">
                <a href="/products">Shop all</a>
                {settings?.navigation?.map((entry) => (
                  <a key={entry._id} href={linkPath(entry)}>
                    {entry.title}
                  </a>
                ))}
              </nav>
              <CartLink />
            </div>
          </header>
          <main>{children}</main>
          <footer className="site-footer">
            <div className="wrap footer-inner">
              <div>
                <p className="logo">{settings?.title ?? 'Shop'}</p>
                {settings?.description ? <p className="muted">{settings.description}</p> : null}
              </div>
              <nav aria-label="Footer">
                {settings?.footer?.map((page) => (
                  <a key={page._id} href={linkPath(page)}>
                    {page.title}
                  </a>
                ))}
              </nav>
              <p className="muted small">
                Content managed with <a href="https://github.com/ihansson/vandra">Vandra</a>. Payments by Stripe.
              </p>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  )
}
