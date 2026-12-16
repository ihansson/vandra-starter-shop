import { defineSchema, defineType, f, markdownBlocks } from 'vandra'

/**
 * The shop's content model. Each type is a folder under content/ and each
 * document one JSON file in it. The storefront's query types are inferred
 * from this file, so a query that names a missing field fails to compile.
 *
 * Prices are whole numbers in the currency's smallest unit (cents, pence,
 * öre), as Stripe takes them: 3200 is 32.00. The currency is set once, in
 * Settings.
 */

const money = (description: string) => f.number({ description }).min(0)

export const schema = defineSchema({
  types: [
    defineType({
      name: 'product',
      description: 'Something the shop sells. A product shows on the site once it is published.',
      fields: {
        title: f.string().required(),
        slug: f
          .string({ description: 'The product\'s address, such as "stoneware-mug" for /products/stoneware-mug.' })
          .required()
          .unique(),
        price: money('In the smallest unit of the shop\'s currency: 3200 is 32.00.').required(),
        compareAtPrice: money('The price before a sale, shown struck through. Leave empty when not on sale.'),
        summary: f.string({ description: 'One sentence, shown on product cards and in search results.' }).max(160),
        images: f.array(f.asset({ accept: 'image/*' }), { description: 'The first image is the one on cards.' }).min(1),
        description: f.richText({ blocks: markdownBlocks }),
        optionName: f.string({ description: 'What the options are, such as "Size" or "Glaze". Leave empty for none.' }),
        options: f.array(
          f.object({
            // A button on the product page, so preview's click to edit leaves it alone.
            label: f.string().required().studio({ stega: false }),
            sku: f.string(),
            available: f.boolean({ description: 'Turn off to show the option as sold out.' }).default(true),
            image: f.asset({ accept: 'image/*', description: 'The picture shown when this option is chosen.' }),
          }),
          { description: 'Each option is one choice in the product\'s picker, such as a size.' },
        ),
        details: f.array(f.object({ label: f.string().required(), value: f.string().required() }), {
          description: 'Short facts listed under the description, such as Dimensions or Care.',
        }),
        available: f
          .boolean({ description: 'Turn off to keep the product on the site but stop it being bought.' })
          .default(true),
      },
      studio: {
        title: 'title',
        subtitle: 'summary',
        columns: ['title', 'price', 'available', '_updatedAt'],
        groups: [
          { name: 'product', title: 'Product', fields: ['title', 'slug', 'summary', 'images', 'description'] },
          {
            name: 'pricing',
            title: 'Price and stock',
            fields: ['price', 'compareAtPrice', 'available', 'optionName', 'options'],
          },
          { name: 'details', title: 'Details', fields: ['details'], collapsed: true },
        ],
      },
    }),
    defineType({
      name: 'collection',
      description: 'A group of products with a page of its own, such as "Tableware" or "New in".',
      fields: {
        title: f.string().required(),
        slug: f
          .string({ description: 'The collection\'s address, such as "tableware" for /collections/tableware.' })
          .required()
          .unique(),
        description: f.string({ description: 'One or two sentences under the title.' }),
        image: f.asset({ accept: 'image/*' }),
        products: f.array(f.reference('product'), { description: 'In the order the page shows them.' }),
      },
      studio: { title: 'title', subtitle: 'description' },
    }),
    defineType({
      name: 'page',
      description: 'A page of plain content, such as About or Shipping and returns.',
      fields: {
        title: f.string().required(),
        slug: f
          .string({ description: 'The page\'s URL path, such as "about" for /about. Letters, digits and hyphens.' })
          .required()
          .unique(),
        description: f.string({ description: 'One or two sentences for search results and link previews.' }),
        body: f.richText({ blocks: markdownBlocks }),
      },
    }),
    defineType({
      name: 'settings',
      singleton: true,
      description: 'The shop\'s name, currency, shipping and homepage.',
      fields: {
        title: f.string().required(),
        description: f.string({ description: 'One or two sentences for search results and link previews.' }),
        currency: f
          .enum(['usd', 'eur', 'gbp', 'sek', 'cad', 'aud'], { description: 'Every price is in this currency.' })
          .required(),
        announcement: f.string({ description: 'A line in the bar at the top of every page. Leave empty for none.' }),
        hero: f.object({
          eyebrow: f.string(),
          heading: f.string().required(),
          lead: f.string(),
          image: f.asset({ accept: 'image/*' }),
          collection: f.reference('collection', { description: 'Where the button goes.' }),
        }),
        featured: f.array(f.reference('collection'), {
          description: 'Collections shown on the homepage, each with its first four products.',
        }),
        navigation: f.array(f.reference(['collection', 'page'])),
        footer: f.array(f.reference('page'), { description: 'Pages linked in the footer.' }),
        shipping: f.object({
          rate: money('The flat shipping charge per order.').required(),
          freeOver: money('Orders at or above this subtotal ship free. Leave empty to always charge.'),
          countries: f.array(f.string(), {
            description: 'Two-letter country codes Stripe Checkout will ship to, such as US, GB or SE.',
          }),
        }),
      },
    }),
    defineType({
      name: 'order',
      description:
        'A paid order, written by the Stripe webhook, or by the demo checkout while Stripe is not set up. Only signed-in people can read orders: the public API does not serve them.',
      fields: {
        number: f.string().required().unique().readOnly(),
        status: f
          .enum(['paid', 'fulfilled', 'cancelled', 'refunded'], {
            description: 'Set to Fulfilled once the parcel is on its way.',
          })
          .required(),
        source: f
          .enum(['stripe', 'demo'], { description: 'Demo orders were placed without Stripe. No money was taken.' })
          .required()
          .readOnly(),
        email: f.string().required().readOnly(),
        name: f.string().readOnly(),
        items: f
          .array(
            f.object({
              product: f.reference('product').weak(),
              title: f.string().required(),
              option: f.string(),
              quantity: f.number().required(),
              unitPrice: f.number().required(),
            }),
          )
          .required()
          .readOnly(),
        subtotal: f.number().required().readOnly(),
        shipping: f.number().required().readOnly(),
        total: f.number().required().readOnly(),
        currency: f.string().required().readOnly(),
        address: f
          .object({
            line1: f.string(),
            line2: f.string(),
            city: f.string(),
            postalCode: f.string(),
            state: f.string(),
            country: f.string(),
          })
          .readOnly(),
        placedAt: f.datetime().required().readOnly(),
        stripeSession: f.string({ description: 'The Checkout Session id, to find the payment in Stripe.' }).readOnly(),
        note: f.string({ description: 'For the team: anything about packing or shipping this order.' }),
      },
      studio: {
        title: 'number',
        subtitle: 'email',
        columns: ['number', 'email', 'total', 'status', 'placedAt'],
        orderBy: { field: 'placedAt', direction: 'desc' },
      },
    }),
  ],
  studio: {
    typeGroups: [
      { name: 'catalogue', title: 'Catalogue', types: ['product', 'collection'] },
      { name: 'sales', title: 'Sales', types: ['order'] },
      { name: 'site', title: 'Site', types: ['page', 'settings'] },
    ],
  },
})

export type Schema = typeof schema
