// Writes the sample catalogue: pictures to the media library, then every
// document, then publishes them all. It was run once to make the content in
// this repository. To run it again, delete content/ (but not content/order/),
// public/media/ and .vandra/, render the pictures (see render.mjs), then:
//   node scripts/sample-content/seed.ts <dir of rendered pictures>
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { createClient } from '@vandra/client'
import config from '../../vandra.config.ts'
import { pictures } from './pictures.ts'

const dir = process.argv[2] ?? 'sample-pictures'

const vandra = createClient({ config, actor: 'local' })
const call = (name: string, input: unknown) => (vandra as any).call(name, input) as Promise<any>

let n = 0
const key = () => `k${(++n).toString(36)}`
/** Gives every object in a list a _key, deeply. */
function keyed<T>(value: T): T {
  if (Array.isArray(value))
    return value.map((item) =>
      item && typeof item === 'object' && !Array.isArray(item) ? { _key: key(), ...keyed(item) } : keyed(item),
    ) as T
  if (value && typeof value === 'object')
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, keyed(v)])) as T
  return value
}
const ref = (id: string) => ({ _ref: id })

// ---------------------------------------------------------------- rich text

type Span = string | { text: string; marks?: string[]; href?: string }
function block(style: string, spans: Span[], list?: 'bullet' | 'number') {
  const markDefs: any[] = []
  const children = spans.map((s) => {
    if (typeof s === 'string') return { _key: key(), _type: 'span', text: s, marks: [] }
    const marks = [...(s.marks ?? [])]
    if (s.href) {
      const k = key()
      markDefs.push({ _key: k, _type: 'link', href: s.href })
      marks.push(k)
    }
    return { _key: key(), _type: 'span', text: s.text, marks }
  })
  return { _key: key(), _type: 'block', style, markDefs, children, ...(list ? { listItem: list, level: 1 } : {}) }
}
const p = (...s: Span[]) => block('normal', s)
const h2 = (t: string) => block('h2', [t])
const li = (...s: Span[]) => block('normal', s, 'bullet')
const b = (text: string) => ({ text, marks: ['strong'] })
const a = (text: string, href: string) => ({ text, href })

// ---------------------------------------------------------------- pictures

const alts: Record<string, string> = {
  'mug-oat.svg': 'An oatmeal stoneware mug with a speckled glaze',
  'mug-moss.svg': 'A moss green stoneware mug',
  'mug-slate.svg': 'A slate grey stoneware mug',
  'mug-pair.svg': 'A moss and an oat mug side by side',
  'bowl-oat.svg': 'Two oatmeal bowls on a wooden table',
  'bowl-moss.svg': 'Two moss green bowls',
  'bowl-slate.svg': 'Two slate grey bowls',
  'bowl-chalk.svg': 'A wide chalk white serving bowl',
  'plate-chalk.svg': 'A chalk white dinner plate seen from above',
  'pour-over.svg': 'A stoneware dripper on a glass carafe of coffee',
  'teapot.svg': 'A slate teapot with a cane handle and a small cup',
  'bud-vase.svg': 'Two bud vases, clay and oat, each holding a stem',
  'ridge-vase.svg': 'A tall white vase with fine vertical ridges',
  'round-vase.svg': 'A round moss green vase with a sprig',
  'planter-clay.svg': 'A clay footed planter with a leafy plant',
  'planter-chalk.svg': 'A white footed planter with a leafy plant',
  'planter-slate.svg': 'A slate footed planter with a leafy plant',
  'napkins-natural.svg': 'A folded stack of natural linen napkins',
  'napkins-rust.svg': 'A folded stack of rust linen napkins',
  'napkins-indigo.svg': 'A folded stack of indigo linen napkins',
  'tea-towel.svg': 'A sage tea towel hanging from a wooden rail',
  'runner.svg': 'A natural linen runner on a wooden table',
  'hero.svg': 'A tall vase, a bowl, a mug and a bud vase on a table',
  'collection-tableware.svg': 'A bowl, a mug and a teapot',
  'collection-vases.svg': 'Two vases and a planter',
  'collection-linen.svg': 'A linen runner and a stack of napkins',
  'collection-gifts.svg': 'A mug, a bud vase and folded napkins',
}

const assets: Record<string, string> = {}
for (const filename of Object.keys(pictures)) {
  const jpeg = filename.replace(/\.svg$/, '.jpg')
  const { asset } = await vandra.assets.upload({
    filename: jpeg,
    mimeType: 'image/jpeg',
    body: new Uint8Array(readFileSync(join(dir, jpeg))),
    fields: { alt: alts[filename] ?? '' },
  } as any)
  assets[filename] = asset._id as string
}
const img = (filename: string) => {
  const id = assets[filename]
  if (!id) throw new Error(`No picture ${filename}`)
  return { _ref: id }
}

// ---------------------------------------------------------------- documents

const docs: Array<{ type: string; id: string; document: any }> = []
const add = (type: string, id: string, document: any) => docs.push({ type, id, document: keyed(document) })

/** Options, each with its SKU and, when `pictures` names one, the picture shown for it. */
const glazeOptions = (labels: string[], soldOut: string[] = [], sku = '', pictures?: (label: string) => string) =>
  labels.map((label) => ({
    label,
    sku: `${sku}-${label.toUpperCase().slice(0, 3)}`,
    available: !soldOut.includes(label),
    ...(pictures ? { image: img(pictures(label)) } : {}),
  }))
const named = (prefix: string) => (label: string) => `${prefix}-${label.toLowerCase()}.svg`

add('product', 'stoneware-mug', {
  title: 'Stoneware Mug',
  slug: 'stoneware-mug',
  price: 3200,
  summary: 'A straight-sided mug that holds a proper cup, thrown by hand and glazed in three colours.',
  images: [img('mug-oat.svg'), img('mug-moss.svg'), img('mug-slate.svg'), img('mug-pair.svg')],
  description: [
    p('Our everyday mug, thrown on the wheel and trimmed with a raw foot so it sits steady on the table. The handle takes three fingers and the rim is rolled thin for drinking.'),
    p('Each one is dipped by hand, so the speckle and the line where the glaze stops vary from mug to mug.'),
  ],
  optionName: 'Glaze',
  options: glazeOptions(['Oat', 'Moss', 'Slate'], [], 'MUG', named('mug')),
  details: [
    { label: 'Holds', value: '350 ml' },
    { label: 'Size', value: '9 cm tall, 8.5 cm across' },
    { label: 'Care', value: 'Dishwasher and microwave safe' },
  ],
  available: true,
})
add('product', 'everyday-bowls', {
  title: 'Everyday Bowls, set of two',
  slug: 'everyday-bowls',
  price: 4400,
  summary: 'Deep enough for soup, wide enough for salad. Sold as a pair.',
  images: [img('bowl-oat.svg'), img('bowl-moss.svg'), img('bowl-slate.svg')],
  description: [p('A rounded bowl with a gentle foot for porridge, ramen or a pile of fruit. The inside is glazed glossy and the outside left satin, so it is easy to hold when warm.')],
  optionName: 'Glaze',
  options: glazeOptions(['Oat', 'Moss', 'Slate'], ['Moss'], 'BWL', named('bowl')),
  details: [
    { label: 'Size', value: '15 cm across, 7 cm deep' },
    { label: 'Care', value: 'Dishwasher and microwave safe' },
  ],
  available: true,
})
add('product', 'dinner-plate', {
  title: 'Chalk Dinner Plate',
  slug: 'dinner-plate',
  price: 3800,
  compareAtPrice: 4600,
  summary: 'A wide, low-rimmed plate in our chalk glaze. On sale while this firing lasts.',
  images: [img('plate-chalk.svg')],
  description: [p('Rolled flat, cut round and pressed over a mould, so every plate in a stack sits snug on the next. The low rim keeps sauce on the plate without getting in the way of the knife.')],
  details: [
    { label: 'Size', value: '27 cm across' },
    { label: 'Care', value: 'Dishwasher safe' },
  ],
  available: true,
})
add('product', 'serving-bowl', {
  title: 'Wide Serving Bowl',
  slug: 'serving-bowl',
  price: 6800,
  summary: 'A generous bowl for the middle of the table.',
  images: [img('bowl-chalk.svg')],
  description: [p('Big enough for a salad for six, and handsome enough to leave out with lemons in it between meals.')],
  details: [{ label: 'Size', value: '30 cm across, 11 cm deep' }],
  available: true,
})
add('product', 'pour-over-set', {
  title: 'Pour-over Set',
  slug: 'pour-over-set',
  price: 7800,
  summary: 'A stoneware dripper on a borosilicate carafe, with a cork collar.',
  images: [img('pour-over.svg')],
  description: [
    p('The dripper takes a size 02 paper filter and holds its heat while the water runs through. The carafe holds four cups.'),
    p('Rinse the filter with hot water before adding the coffee, then pour in slow circles.'),
  ],
  details: [
    { label: 'Holds', value: '600 ml' },
    { label: 'Filters', value: 'Size 02 cone' },
  ],
  available: true,
})
add('product', 'slate-teapot', {
  title: 'Slate Teapot',
  slug: 'slate-teapot',
  price: 9600,
  summary: 'A round teapot with a cane handle and a built-in strainer.',
  images: [img('teapot.svg')],
  description: [p('Holds tea for three. The strainer is pierced into the clay behind the spout, so loose leaves stay in the pot.')],
  details: [
    { label: 'Holds', value: '900 ml' },
    { label: 'Care', value: 'Hand wash. Keep the cane handle dry.' },
  ],
  available: true,
})
add('product', 'bud-vase', {
  title: 'Bud Vase',
  slug: 'bud-vase',
  price: 2800,
  summary: 'A small vase for a single stem from the garden.',
  images: [img('bud-vase.svg')],
  description: [p('Narrow at the neck so one stem stands up straight. Glazed inside so it holds water.')],
  optionName: 'Glaze',
  options: glazeOptions(['Clay', 'Oat'], [], 'BUD'),
  details: [{ label: 'Size', value: '14 cm tall' }],
  available: true,
})
add('product', 'ridge-vase', {
  title: 'Tall Ridge Vase',
  slug: 'ridge-vase',
  price: 8400,
  summary: 'A tall vase with fine ridges carved while the clay is leather-hard.',
  images: [img('ridge-vase.svg')],
  description: [p('Each ridge is cut by hand with a loop tool. Tall enough for branches of eucalyptus or a few stems of delphinium.')],
  details: [{ label: 'Size', value: '32 cm tall' }],
  available: true,
})
add('product', 'round-vase', {
  title: 'Round Moss Vase',
  slug: 'round-vase',
  price: 7200,
  compareAtPrice: 8800,
  summary: 'A full, round vase in moss green.',
  images: [img('round-vase.svg')],
  description: [p('A wide belly and a small mouth, so a loose handful of stems falls open by itself.')],
  details: [{ label: 'Size', value: '22 cm tall, 19 cm across' }],
  available: true,
})
add('product', 'footed-planter', {
  title: 'Footed Planter',
  slug: 'footed-planter',
  price: 5800,
  summary: 'A planter on a raised foot, with a drainage hole and a cork plug.',
  images: [img('planter-clay.svg'), img('planter-chalk.svg'), img('planter-slate.svg')],
  description: [p('Fits a nursery pot up to 15 cm. Leave the cork in for a saucer-free shelf, or take it out and stand the planter in the sink to water.')],
  optionName: 'Glaze',
  options: glazeOptions(['Clay', 'Chalk', 'Slate'], ['Slate'], 'PLT', named('planter')),
  details: [{ label: 'Size', value: '18 cm across, 16 cm tall' }],
  available: true,
})
add('product', 'linen-napkins', {
  title: 'Linen Napkins, set of four',
  slug: 'linen-napkins',
  price: 3600,
  summary: 'Stonewashed linen napkins that get softer every wash.',
  images: [img('napkins-natural.svg'), img('napkins-rust.svg'), img('napkins-indigo.svg')],
  description: [p('Woven from European flax and stonewashed before they reach you, so they arrive soft and will not shrink further.')],
  optionName: 'Colour',
  options: glazeOptions(['Natural', 'Rust', 'Indigo'], [], 'NAP', named('napkins')),
  details: [
    { label: 'Size', value: '45 × 45 cm' },
    { label: 'Care', value: 'Machine wash warm, tumble dry low' },
  ],
  available: true,
})
add('product', 'tea-towel', {
  title: 'Waffle Tea Towel',
  slug: 'tea-towel',
  price: 1800,
  summary: 'A thirsty waffle-weave towel with a hanging loop.',
  images: [img('tea-towel.svg')],
  description: [p('Cotton and linen in a deep waffle weave that dries a glass without leaving lint behind.')],
  details: [{ label: 'Size', value: '50 × 70 cm' }],
  available: true,
})
add('product', 'table-runner', {
  title: 'Linen Table Runner',
  slug: 'table-runner',
  price: 6400,
  summary: 'A long runner in natural linen with a hemstitched edge. Back in the spring.',
  images: [img('runner.svg')],
  description: [p('Long enough for a table of eight. Sold out for now: the next weave arrives in March.')],
  details: [{ label: 'Size', value: '40 × 220 cm' }],
  available: false,
})

add('collection', 'tableware', {
  title: 'Tableware',
  slug: 'tableware',
  description: 'Mugs, bowls and plates for every day, thrown and glazed in our studio.',
  image: img('collection-tableware.svg'),
  products: ['stoneware-mug', 'everyday-bowls', 'dinner-plate', 'serving-bowl', 'pour-over-set', 'slate-teapot'].map(ref),
})
add('collection', 'vases-planters', {
  title: 'Vases and planters',
  slug: 'vases-planters',
  description: 'Somewhere for the stems you bring home and the plants that stay.',
  image: img('collection-vases.svg'),
  products: ['bud-vase', 'ridge-vase', 'round-vase', 'footed-planter'].map(ref),
})
add('collection', 'kitchen-linen', {
  title: 'Kitchen linen',
  slug: 'kitchen-linen',
  description: 'Napkins, towels and runners in stonewashed linen.',
  image: img('collection-linen.svg'),
  products: ['linen-napkins', 'tea-towel', 'table-runner'].map(ref),
})
add('collection', 'gifts', {
  title: 'Gifts under $50',
  slug: 'gifts',
  description: 'Small things that are easy to wrap and hard to get wrong.',
  image: img('collection-gifts.svg'),
  products: ['bud-vase', 'stoneware-mug', 'linen-napkins', 'tea-towel', 'everyday-bowls', 'dinner-plate'].map(ref),
})

add('page', 'about', {
  title: 'About Northfold',
  slug: 'about',
  description: 'A small studio making stoneware and linen for the kitchen table.',
  body: [
    p('Northfold is a two-wheel pottery and a small linen shop. We make a few things well, in batches small enough that we know each one has been looked at twice.'),
    h2('How we work'),
    p('Every piece of stoneware is thrown or pressed by hand, bisque fired, glazed by dipping and fired again to 1240 °C. That makes it hard-wearing enough for the dishwasher and dense enough that it will not take on water.'),
    p('Our linen is woven from European flax and stonewashed before it is cut, so it arrives soft and keeps its size.'),
    h2('Visit'),
    p('The studio is open on the first Saturday of every month, from 10 until 4. Seconds are on a table by the door.'),
  ],
})
add('page', 'shipping-returns', {
  title: 'Shipping and returns',
  slug: 'shipping-returns',
  description: 'Where we ship, what it costs and how to send something back.',
  body: [
    h2('Shipping'),
    p('Orders are packed in recycled paper and posted within two working days. Shipping is a flat $8, and free on orders of $120 or more.'),
    li('United States and Canada: 3 to 6 working days'),
    li('United Kingdom and Europe: 4 to 8 working days'),
    li('Australia: 7 to 12 working days'),
    h2('Returns'),
    p('If something is not right, send it back unused within 30 days for a full refund. Write to ', a('hello@northfold.example', 'mailto:hello@northfold.example'), ' with your order number and we will send a label.'),
    p(b('Breakages: '), 'if a piece arrives broken, send us a photo and we will replace it. There is no need to return it.'),
  ],
})
add('page', 'care', {
  title: 'Care guide',
  slug: 'care',
  description: 'How to look after stoneware and linen so they last.',
  body: [
    h2('Stoneware'),
    li('Dishwasher and microwave safe, unless the product says otherwise.'),
    li('Avoid sudden changes in temperature: do not move a piece from the fridge into a hot oven.'),
    li('The raw clay foot can mark a table. A felt pad or a quick rub with fine sandpaper softens it.'),
    h2('Linen'),
    li('Wash warm with like colours. Linen softens with every wash.'),
    li('Tumble dry low, or line dry and shake out while damp.'),
    li('Iron while slightly damp if you like it crisp, or not at all if you like it relaxed.'),
  ],
})

add('settings', 'settings', {
  title: 'Northfold',
  description: 'Stoneware and linen for the kitchen table, made in small batches.',
  currency: 'usd',
  announcement: 'Free shipping on orders over $120',
  hero: {
    eyebrow: 'The winter firing',
    heading: 'Stoneware for slow mornings',
    lead: 'Mugs, bowls and vases thrown by hand in small batches, with linen to match.',
    image: img('hero.svg'),
    collection: ref('tableware'),
  },
  featured: [ref('tableware'), ref('vases-planters')],
  navigation: [ref('tableware'), ref('vases-planters'), ref('kitchen-linen'), ref('about')],
  footer: [ref('about'), ref('shipping-returns'), ref('care')],
  shipping: { rate: 800, freeOver: 12000, countries: ['US', 'CA', 'GB', 'IE', 'SE', 'DE', 'FR', 'NL', 'AU'] },
})

// Products first, so the collections and settings that reference them pass.
for (const d of docs) await call('documents.create', d)
await call('documents.publish', { documents: docs.map((d) => ({ id: d.id })) })
console.log(`Wrote ${Object.keys(assets).length} pictures and ${docs.length} documents.`)
