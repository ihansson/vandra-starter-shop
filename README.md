# Vandra shop starter (beta)

> **Beta, in progress: not for production use.** This starter shows how a shop can be built on Vandra and Stripe, but it has not been through real payments and its orders are not yet stored safely on serverless hosts (see [Orders in production](#orders-in-production)). Use it to try things out, not to take real money.

An online shop whose catalogue lives in this repository, edited with [Vandra](https://github.com/ihansson/vandra), with checkout by [Stripe](https://stripe.com). Products, collections, pages and settings are JSON files in `content/`. The cart lives in the browser, Stripe Checkout takes the payment, and a webhook writes each paid order into Vandra, where the team sees it in the Studio.

It runs without a Stripe account: until you add your keys, the cart places demo orders that take no payment, so you can try the whole flow first.

![The shop's homepage](screenshots/home-light.png)

The sample shop, Northfold, sells stoneware and linen: 13 products, 4 collections, 3 pages and the settings. Its pictures are drawings made for this starter, so replace them with your own photos.

## Start

```sh
pnpm install
pnpm studio   # the Studio and API on http://127.0.0.1:4321
pnpm dev      # the shop on http://localhost:3000, in a second terminal
```

Open the shop, add something to the cart and press **Place demo order**. The order appears in the Studio under **Sales → Order**.

> Vandra is not on npm yet. `package.json` links the Vandra packages from a checkout of the Vandra repository next to this folder (`../vandra-cms`), and `next.config.ts` sets `turbopack.root` to the folder holding both. Clone Vandra there with `git clone https://github.com/ihansson/vandra vandra-cms` and run `pnpm install && pnpm build` in it first. Once Vandra is published, the `link:` lines become ordinary versions.

## Turn on Stripe (test mode)

1. Copy `.env.example` to `.env.local`.
2. Put your test secret key from [dashboard.stripe.com/test/apikeys](https://dashboard.stripe.com/test/apikeys) in `STRIPE_SECRET_KEY`. It starts with `sk_test_`.
3. Forward Stripe's webhooks to the dev server with the [Stripe CLI](https://docs.stripe.com/stripe-cli), and put the `whsec_` secret it prints in `STRIPE_WEBHOOK_SECRET`:

   ```sh
   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded --forward-to localhost:3000/api/stripe/webhook
   ```

4. Restart `pnpm dev`. The cart's button now says **Check out** and opens Stripe Checkout. Pay with card `4242 4242 4242 4242`, any future date and any CVC.

When the payment goes through, Stripe sends the shopper back to `/checkout/success` and calls the webhook, which saves the order in `content/order/`. Sending the same webhook twice is harmless: an order's id comes from its Checkout Session, so the second delivery finds the order already there.

No products need to be set up in Stripe. Checkout gets each line's name and price from the catalogue (Stripe's `price_data`), so Vandra is the one list of products and prices.

## How it fits together

| Path                          | What it is                                                                                    |
| ----------------------------- | --------------------------------------------------------------------------------------------- |
| `schema.ts`                   | The content model: `product`, `collection`, `page`, `settings` and `order`                    |
| `vandra.config.ts`            | Where content and uploads are kept, the rule that keeps orders private, and the preview links |
| `content/`                    | Published content, one JSON file per document. Commit it, except `content/order/`            |
| `public/media/`               | Published pictures. Commit them                                                               |
| `src/lib/vandra.ts`           | Every catalogue query. Their types are inferred from the schema                               |
| `src/lib/checkout.ts`         | Checks and prices a cart from published content                                               |
| `src/lib/orders.ts`           | The Checkout Session, and turning a paid session into an order                                |
| `src/app/api/checkout/`       | Starts a checkout: Stripe Checkout, or a demo order without Stripe                            |
| `src/app/api/stripe/webhook/` | Receives Stripe's events and saves orders                                                     |
| `src/components/cart.tsx`     | The cart, kept in the browser's `localStorage`                                                 |
| `test/`                       | Tests for pricing, orders, the webhook's signature check and who can read orders              |
| `scripts/sample-content/`     | How the sample catalogue and its pictures were made. Not needed to run the shop               |

The catalogue pages are rendered at build time from `content/`. The cart, checkout, webhook and confirmation page run on the server.

### Prices

Prices are whole numbers in the currency's smallest unit, as Stripe takes them: `3200` is $32.00. The currency, the flat shipping rate, the free-shipping threshold and the countries Checkout ships to are in **Settings**. The cart in the browser shows prices, but the server prices every line again from **published** content before it talks to Stripe, so a draft price or an edited request is never charged.

### Selling out

Turn off **Available** on a product to show it as sold out, or on one of its options (a glaze, a size) to sell out just that one. There is no stock count: a shop with a warehouse usually keeps stock elsewhere.

### Orders

Orders are documents of type `order`, written by the webhook as a system actor (`system:shop`). In the Studio, everything about an order is read-only except its **Status** (paid, fulfilled, cancelled, refunded) and a **Note** for the team. Orders hold customers' names, emails and addresses, so:

- `.gitignore` keeps `content/order/` out of git, and
- the `private-orders` plugin in `vandra.config.ts` hides orders from anyone who is not signed in, including the public API and preview links.

### Orders in production

The file store suits the catalogue, which you edit and commit. It does not suit orders on a host whose disk is read-only or short-lived, such as Vercel or Netlify. Before you take real orders there, point Vandra at a database: `@vandra/store-postgres` or `@vandra/store-sqlite` in `vandra.config.ts` (see the Vandra docs on hosted mode). The catalogue then lives in the database too, edited in a hosted Studio. On a server with a lasting disk (a VPS, or a container with a volume) the file store works as it is.

Whichever you choose, in production:

- set `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET` and `SHOP_URL`, and
- add a webhook endpoint at `https://<your shop>/api/stripe/webhook` in the Stripe dashboard for `checkout.session.completed` and `checkout.session.async_payment_succeeded`, and use its signing secret.

A production build with no Stripe keys refuses to check out rather than take demo orders. `SHOP_DEMO_CHECKOUT=on` turns the demo back on, for a staging site.

## Scripts

| Script           | Runs                                                 |
| ---------------- | ---------------------------------------------------- |
| `pnpm studio`    | `vandra dev`: the Studio and API on port 4321        |
| `pnpm dev`       | The shop's dev server on port 3000, showing drafts   |
| `pnpm build`     | `vandra check`, then `next build`                    |
| `pnpm start`     | The built shop on port 3000                          |
| `pnpm test`      | The tests in `test/`, with `node --test`             |
| `pnpm typecheck` | TypeScript, including every query against the schema |
| `pnpm check`     | `vandra check`: every document against the schema    |

## Save, publish, deploy

| Step    | What happens                                | Where the content is                 |
| ------- | ------------------------------------------- | ------------------------------------ |
| Save    | The Studio saves a draft                    | `.vandra/drafts`, on this machine    |
| Publish | The draft is validated and becomes the file | `content/`, as an uncommitted change |
| Deploy  | You commit and push                         | The repository, then the live shop   |

While `pnpm dev` runs, the shop shows drafts as the Studio saves them, with a "Preview" line at the top, and clicking text opens its field in the Studio. The Studio's **Preview** button opens a product, collection or page on the dev server. A build shows published content only. Set `VANDRA_PREVIEW=off` to see the dev server as the build will.

## Screenshots

`screenshots/` holds the shop and the Studio in light and dark mode, at 1440 × 900 and twice the pixel density: the homepage, a collection, a product, the cart, the order confirmation, and the Studio's product editor and order list.

## Design decisions

1. **Next.js as a server, not a static export.** Checkout and the webhook need a server, so this starter does not use `output: 'export'` as the plain Next.js starter does. Catalogue pages are still prerendered from the files.
2. **Vandra holds the catalogue, Stripe holds only payments.** Checkout Sessions use inline `price_data`, so there is no product sync and no second place to change a price.
3. **The cart is in the browser, the price is on the server.** A `localStorage` cart keeps catalogue pages static. `/api/checkout` reads published products and settings with an anonymous client, so drafts are never charged and the browser's prices are ignored.
4. **An order's id and number come from the Checkout Session id** (a SHA-256 of it), which makes the webhook idempotent without a lookup table. Numbers look like `NF-3E94EC`; change `ORDER_PREFIX` in `src/lib/orders.ts`.
5. **Orders are published documents**, so they show in the Studio's lists without a publish step. They are read-only there except for status and note.
6. **Orders are private by an access rule, not only by `.gitignore`.** A plugin with only a `read` rule narrows the default access without replacing it.
7. **The demo checkout runs only on the dev server** (or with `SHOP_DEMO_CHECKOUT=on`), so a deployed shop without keys cannot hand out free orders.
8. **Placeholders count as not set up.** `sk_test_replace_me` and `whsec_replace_me` from `.env.example` put the shop in demo mode, the same as no key at all.
9. **Option labels are not marked for click to edit** (`studio: { stega: false }`). They are buttons on the product page: with markers, clicking a glaze in preview would open the Studio instead of choosing it.
10. **The sample pictures are SVG drawings rendered to JPEG.** The file store refuses SVG uploads unless `allowSvg` is set, because SVG can carry script, and a shop's pictures are photos anyway.
