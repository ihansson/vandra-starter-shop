// Product pictures for the sample catalogue, drawn as SVG so the starter ships
// no photographs it would need a licence for. Each is a still life on a soft
// backdrop: replace them with your own photos in the Studio.

export const glazes = {
  oat: { base: '#e9e0cf', dark: '#c9bca5', speck: '#8a7a64' },
  moss: { base: '#94a477', dark: '#6d7d55', speck: '#4c5a3a' },
  slate: { base: '#6b7780', dark: '#4a545c', speck: '#2f373d' },
  clay: { base: '#c98a62', dark: '#a56a45', speck: '#7a4a2e' },
  chalk: { base: '#f3f0ea', dark: '#d8d2c6', speck: '#a39b8d' },
} as const
export type Glaze = keyof typeof glazes

export const linens = {
  natural: { base: '#d8cab0', dark: '#b8a888' },
  rust: { base: '#b8653f', dark: '#8f4a2b' },
  indigo: { base: '#45507a', dark: '#2f385a' },
  sage: { base: '#a9b597', dark: '#838f72' },
} as const
export type Linen = keyof typeof linens

const backdrops = ['#efe8de', '#e7ebe3', '#ece6e9', '#e9e6dc', '#e4e9ec', '#f0e6dc'] as const

let uid = 0
const id = (p: string) => `${p}${++uid}`

/** A little seeded random, so the speckles are the same on every run. */
function random(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

function speckles(clip: string, x: number, y: number, w: number, h: number, colour: string, seed: number, n = 140) {
  const r = random(seed)
  let dots = ''
  for (let i = 0; i < n; i++)
    dots += `<circle cx="${(x + r() * w).toFixed(1)}" cy="${(y + r() * h).toFixed(1)}" r="${(0.8 + r() * 2.2).toFixed(1)}" fill="${colour}" opacity="${(0.25 + r() * 0.45).toFixed(2)}"/>`
  return `<g clip-path="url(#${clip})">${dots}</g>`
}

/** A left-to-right shade, light on the left, for round things lit from the window. */
function shade(base: string, dark: string) {
  const g = id('g')
  return {
    id: g,
    def: `<linearGradient id="${g}" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${base}"/><stop offset="0.35" stop-color="${base}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`,
  }
}

function shadow(cx: number, cy: number, rx: number, ry = rx * 0.12) {
  const g = id('s')
  return {
    def: `<radialGradient id="${g}"><stop offset="0" stop-color="#3a3026" stop-opacity="0.28"/><stop offset="1" stop-color="#3a3026" stop-opacity="0"/></radialGradient>`,
    el: `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#${g})"/>`,
  }
}

interface Piece {
  defs: string
  body: string
}

// ------------------------------------------------------------------ objects

export function mug(cx: number, base: number, size: number, glaze: Glaze, seed = 1): Piece {
  const c = glazes[glaze]
  const w = size
  const h = size * 1.05
  const x = cx - w / 2
  const top = base - h
  const s = shade(c.base, c.dark)
  const clip = id('c')
  const sh = shadow(cx + w * 0.1, base, w * 0.8)
  const body = `M${x},${top} L${x + w},${top} L${x + w},${base - w * 0.08} Q${x + w},${base} ${x + w - w * 0.1},${base} L${x + w * 0.1},${base} Q${x},${base} ${x},${base - w * 0.08} Z`
  const handle = `<path d="M${x + w - 2},${top + h * 0.22} C${x + w + w * 0.42},${top + h * 0.18} ${x + w + w * 0.42},${top + h * 0.72} ${x + w - 2},${top + h * 0.68}" fill="none" stroke="${c.dark}" stroke-width="${w * 0.1}" stroke-linecap="round"/>`
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${body}"/></clipPath>`,
    body: `${sh.el}${handle}<path d="${body}" fill="url(#${s.id})"/>${speckles(clip, x, top, w, h, c.speck, seed)}
<rect x="${x}" y="${base - h * 0.22}" width="${w}" height="${h * 0.22}" fill="#b49a7c" clip-path="url(#${clip})" opacity="0.55"/>
<ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${w * 0.09}" fill="${c.dark}"/><ellipse cx="${cx}" cy="${top + 2}" rx="${w / 2 - 6}" ry="${w * 0.07}" fill="#4a3c30" opacity="0.55"/>`,
  }
}

export function bowl(cx: number, base: number, size: number, glaze: Glaze, seed = 2): Piece {
  const c = glazes[glaze]
  const w = size
  const h = size * 0.48
  const top = base - h
  const s = shade(c.base, c.dark)
  const clip = id('c')
  const sh = shadow(cx, base, w * 0.6)
  const d = `M${cx - w / 2},${top} C${cx - w / 2},${top + h * 0.95} ${cx - w * 0.2},${base} ${cx},${base} C${cx + w * 0.2},${base} ${cx + w / 2},${top + h * 0.95} ${cx + w / 2},${top} Z`
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${d}"/></clipPath>`,
    body: `${sh.el}<rect x="${cx - w * 0.16}" y="${base - 10}" width="${w * 0.32}" height="10" rx="3" fill="#b49a7c"/><path d="${d}" fill="url(#${s.id})"/>${speckles(clip, cx - w / 2, top, w, h, c.speck, seed, 120)}
<ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${w * 0.1}" fill="${c.dark}"/><ellipse cx="${cx}" cy="${top + 3}" rx="${w / 2 - 8}" ry="${w * 0.085}" fill="${c.base}"/>`,
  }
}

export function plate(cx: number, cy: number, size: number, glaze: Glaze, seed = 3): Piece {
  const c = glazes[glaze]
  const r = size / 2
  const clip = id('c')
  const g = id('r')
  return {
    defs: `<radialGradient id="${g}" cx="0.4" cy="0.38"><stop offset="0" stop-color="${c.base}"/><stop offset="0.7" stop-color="${c.base}"/><stop offset="1" stop-color="${c.dark}"/></radialGradient><clipPath id="${clip}"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`,
    body: `<circle cx="${cx + 14}" cy="${cy + 18}" r="${r}" fill="#3a3026" opacity="0.12"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="url(#${g})"/><circle cx="${cx}" cy="${cy}" r="${r * 0.66}" fill="none" stroke="${c.dark}" stroke-width="3" opacity="0.45"/>${speckles(clip, cx - r, cy - r, size, size, c.speck, seed, 220)}
<circle cx="${cx}" cy="${cy}" r="${r - 2}" fill="none" stroke="#b49a7c" stroke-width="5" opacity="0.6"/>`,
  }
}

export function vase(cx: number, base: number, height: number, glaze: Glaze, kind: 'bud' | 'ridge' | 'round', seed = 4): Piece {
  const c = glazes[glaze]
  const h = height
  const top = base - h
  const s = shade(c.base, c.dark)
  const clip = id('c')
  let d: string
  let w: number
  if (kind === 'bud') {
    w = h * 0.55
    d = `M${cx - w * 0.12},${top} L${cx + w * 0.12},${top} C${cx + w * 0.12},${top + h * 0.35} ${cx + w / 2},${top + h * 0.45} ${cx + w / 2},${top + h * 0.72} C${cx + w / 2},${base - h * 0.04} ${cx + w * 0.3},${base} ${cx},${base} C${cx - w * 0.3},${base} ${cx - w / 2},${base - h * 0.04} ${cx - w / 2},${top + h * 0.72} C${cx - w / 2},${top + h * 0.45} ${cx - w * 0.12},${top + h * 0.35} ${cx - w * 0.12},${top} Z`
  } else if (kind === 'ridge') {
    w = h * 0.42
    d = `M${cx - w * 0.3},${top} L${cx + w * 0.3},${top} C${cx + w * 0.3},${top + h * 0.12} ${cx + w / 2},${top + h * 0.2} ${cx + w / 2},${top + h * 0.4} L${cx + w * 0.42},${base} L${cx - w * 0.42},${base} L${cx - w / 2},${top + h * 0.4} C${cx - w / 2},${top + h * 0.2} ${cx - w * 0.3},${top + h * 0.12} ${cx - w * 0.3},${top} Z`
  } else {
    w = h * 0.85
    d = `M${cx - w * 0.18},${top} L${cx + w * 0.18},${top} C${cx + w * 0.2},${top + h * 0.12} ${cx + w / 2},${top + h * 0.2} ${cx + w / 2},${top + h * 0.58} C${cx + w / 2},${base - h * 0.08} ${cx + w * 0.3},${base} ${cx},${base} C${cx - w * 0.3},${base} ${cx - w / 2},${base - h * 0.08} ${cx - w / 2},${top + h * 0.58} C${cx - w / 2},${top + h * 0.2} ${cx - w * 0.2},${top + h * 0.12} ${cx - w * 0.18},${top} Z`
  }
  const sh = shadow(cx + w * 0.15, base, w * 0.75)
  let ridges = ''
  if (kind === 'ridge')
    for (let i = -4; i <= 4; i++)
      ridges += `<line x1="${cx + i * w * 0.1}" y1="${top + h * 0.06}" x2="${cx + i * w * 0.095}" y2="${base}" stroke="${c.dark}" stroke-width="3" opacity="0.5"/>`
  const neck = kind === 'ridge' ? w * 0.3 : kind === 'bud' ? w * 0.12 : w * 0.18
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${d}"/></clipPath>`,
    body: `${sh.el}<path d="${d}" fill="url(#${s.id})"/><g clip-path="url(#${clip})">${ridges}</g>${speckles(clip, cx - w / 2, top, w, h, c.speck, seed, 160)}
<ellipse cx="${cx}" cy="${top}" rx="${neck}" ry="${neck * 0.22}" fill="#3e3228" opacity="0.7"/>`,
  }
}

export function stems(cx: number, top: number, height: number, colour = '#6f7f52'): string {
  return `<g fill="none" stroke="${colour}" stroke-width="4" stroke-linecap="round">
<path d="M${cx},${top} C${cx - 10},${top - height * 0.5} ${cx - 40},${top - height * 0.8} ${cx - 60},${top - height}"/>
<path d="M${cx},${top} C${cx + 6},${top - height * 0.5} ${cx + 20},${top - height * 0.9} ${cx + 30},${top - height * 1.15}"/>
<path d="M${cx},${top} C${cx + 20},${top - height * 0.3} ${cx + 60},${top - height * 0.5} ${cx + 80},${top - height * 0.62}"/></g>
<g fill="${colour}" opacity="0.9"><ellipse cx="${cx - 60}" cy="${top - height}" rx="16" ry="7" transform="rotate(-35 ${cx - 60} ${top - height})"/>
<ellipse cx="${cx + 30}" cy="${top - height * 1.15}" rx="16" ry="7" transform="rotate(-70 ${cx + 30} ${top - height * 1.15})"/>
<ellipse cx="${cx + 80}" cy="${top - height * 0.62}" rx="16" ry="7" transform="rotate(-20 ${cx + 80} ${top - height * 0.62})"/>
<ellipse cx="${cx - 30}" cy="${top - height * 0.6}" rx="14" ry="6" transform="rotate(30 ${cx - 30} ${top - height * 0.6})"/></g>`
}

export function planter(cx: number, base: number, size: number, glaze: Glaze, seed = 5): Piece {
  const c = glazes[glaze]
  const w = size
  const h = size * 0.72
  const top = base - h
  const s = shade(c.base, c.dark)
  const clip = id('c')
  const sh = shadow(cx + w * 0.1, base, w * 0.7)
  const d = `M${cx - w / 2},${top} L${cx + w / 2},${top} L${cx + w * 0.36},${base - h * 0.12} L${cx - w * 0.36},${base - h * 0.12} Z`
  const foot = `M${cx - w * 0.3},${base - h * 0.12} L${cx + w * 0.3},${base - h * 0.12} L${cx + w * 0.26},${base} L${cx - w * 0.26},${base} Z`
  // A plant: a fan of broad leaves.
  let leaves = ''
  const r = random(seed * 7)
  for (let i = 0; i < 9; i++) {
    const a = -150 + i * 15 + r() * 8
    const len = size * (0.55 + r() * 0.35)
    const rad = (a * Math.PI) / 180
    const ex = cx + Math.cos(rad) * len
    const ey = top + Math.sin(rad) * len
    leaves += `<path d="M${cx},${top + 6} Q${(cx + ex) / 2 + 30},${(top + ey) / 2} ${ex},${ey} Q${(cx + ex) / 2 - 30},${(top + ey) / 2} ${cx},${top + 6}" fill="${i % 2 ? '#5f7448' : '#76895a'}"/>`
  }
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${d}"/></clipPath>`,
    body: `${sh.el}${leaves}<path d="${foot}" fill="${c.dark}"/><path d="${d}" fill="url(#${s.id})"/>${speckles(clip, cx - w / 2, top, w, h, c.speck, seed, 140)}
<ellipse cx="${cx}" cy="${top}" rx="${w / 2}" ry="${w * 0.07}" fill="${c.dark}"/><ellipse cx="${cx}" cy="${top + 2}" rx="${w / 2 - 8}" ry="${w * 0.055}" fill="#4a3a2c"/>`,
  }
}

export function teapot(cx: number, base: number, size: number, glaze: Glaze, seed = 6): Piece {
  const c = glazes[glaze]
  const w = size
  const h = size * 0.7
  const top = base - h
  const s = shade(c.base, c.dark)
  const clip = id('c')
  const sh = shadow(cx, base, w * 0.75)
  const d = `M${cx - w * 0.3},${top + h * 0.08} C${cx - w / 2},${top + h * 0.2} ${cx - w / 2},${base - h * 0.05} ${cx - w * 0.25},${base} L${cx + w * 0.25},${base} C${cx + w / 2},${base - h * 0.05} ${cx + w / 2},${top + h * 0.2} ${cx + w * 0.3},${top + h * 0.08} Z`
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${d}"/></clipPath>`,
    body: `${sh.el}<path d="M${cx - w * 0.42},${top + h * 0.45} C${cx - w * 0.62},${top + h * 0.4} ${cx - w * 0.66},${top + h * 0.15} ${cx - w * 0.72},${top + h * 0.02}" fill="none" stroke="${c.base}" stroke-width="${w * 0.07}" stroke-linecap="round"/>
<path d="M${cx + w * 0.3},${top + h * 0.05} C${cx + w * 0.1},${top - h * 0.45} ${cx - w * 0.1},${top - h * 0.45} ${cx - w * 0.3},${top + h * 0.05}" fill="none" stroke="#7a5a3c" stroke-width="7"/>
<path d="${d}" fill="url(#${s.id})"/>${speckles(clip, cx - w / 2, top, w, h, c.speck, seed, 180)}
<ellipse cx="${cx}" cy="${top + h * 0.08}" rx="${w * 0.3}" ry="${w * 0.05}" fill="${c.dark}"/><circle cx="${cx}" cy="${top + h * 0.0}" r="${w * 0.04}" fill="${c.dark}"/>`,
  }
}

export function pourOver(cx: number, base: number, size: number, glaze: Glaze, seed = 7): Piece {
  const c = glazes[glaze]
  const w = size
  // A glass carafe with a ceramic dripper on top.
  const ch = w * 0.85
  const ctop = base - ch
  const carafe = `M${cx - w * 0.16},${ctop} L${cx + w * 0.16},${ctop} C${cx + w * 0.18},${ctop + ch * 0.3} ${cx + w * 0.45},${ctop + ch * 0.45} ${cx + w * 0.45},${ctop + ch * 0.75} C${cx + w * 0.45},${base} ${cx + w * 0.3},${base} ${cx},${base} C${cx - w * 0.3},${base} ${cx - w * 0.45},${base} ${cx - w * 0.45},${ctop + ch * 0.75} C${cx - w * 0.45},${ctop + ch * 0.45} ${cx - w * 0.18},${ctop + ch * 0.3} ${cx - w * 0.16},${ctop} Z`
  const coffee = `M${cx - w * 0.42},${ctop + ch * 0.62} L${cx + w * 0.42},${ctop + ch * 0.62} C${cx + w * 0.45},${base - 4} ${cx + w * 0.3},${base} ${cx},${base} C${cx - w * 0.3},${base} ${cx - w * 0.45},${base - 4} ${cx - w * 0.42},${ctop + ch * 0.62} Z`
  const dh = w * 0.42
  const dtop = ctop - dh + 6
  const dripper = `M${cx - w * 0.36},${dtop} L${cx + w * 0.36},${dtop} L${cx + w * 0.12},${ctop + 6} L${cx - w * 0.12},${ctop + 6} Z`
  const s = shade(c.base, c.dark)
  const clip = id('c')
  const sh = shadow(cx, base, w * 0.6)
  return {
    defs: `${s.def}${sh.def}<clipPath id="${clip}"><path d="${dripper}"/></clipPath>`,
    body: `${sh.el}<path d="${coffee}" fill="#4a2e1e" opacity="0.85"/><path d="${carafe}" fill="#ffffff" fill-opacity="0.28" stroke="#9aa3a8" stroke-width="3"/>
<rect x="${cx - w * 0.17}" y="${ctop + ch * 0.22}" width="${w * 0.34}" height="${ch * 0.1}" rx="6" fill="#8a6a4c"/>
<path d="${dripper}" fill="url(#${s.id})"/>${speckles(clip, cx - w * 0.36, dtop, w * 0.72, dh, c.speck, seed, 80)}
<ellipse cx="${cx}" cy="${dtop}" rx="${w * 0.36}" ry="${w * 0.05}" fill="${c.dark}"/>`,
  }
}

export function napkins(cx: number, base: number, size: number, colour: Linen, count = 4): Piece {
  const c = linens[colour]
  const w = size
  const t = size * 0.07
  const sh = shadow(cx, base, w * 0.65, w * 0.06)
  let stack = ''
  for (let i = 0; i < count; i++) {
    const y = base - (i + 1) * t
    stack += `<path d="M${cx - w / 2},${y} L${cx + w / 2},${y} L${cx + w / 2 - 6},${y + t} L${cx - w / 2 + 6},${y + t} Z" fill="${i % 2 ? c.dark : c.base}"/>
<line x1="${cx - w / 2 + 10}" y1="${y + t / 2}" x2="${cx + w / 2 - 10}" y2="${y + t / 2}" stroke="${c.dark}" stroke-width="1.5" opacity="0.4" stroke-dasharray="4 5"/>`
  }
  const topY = base - count * t
  const top = `M${cx - w / 2},${topY} L${cx - w * 0.3},${topY - w * 0.32} L${cx + w * 0.62},${topY - w * 0.32} L${cx + w / 2},${topY} Z`
  let weave = ''
  for (let i = 1; i < 12; i++)
    weave += `<line x1="${cx - w / 2 + (i * w) / 12}" y1="${topY}" x2="${cx - w * 0.3 + (i * w * 0.92) / 12}" y2="${topY - w * 0.32}" stroke="${c.dark}" stroke-width="1" opacity="0.25"/>`
  return {
    defs: sh.def,
    body: `${sh.el}${stack}<path d="${top}" fill="${c.base}"/>${weave}<path d="M${cx + w * 0.1},${topY - w * 0.32} L${cx + w * 0.62},${topY - w * 0.32}" stroke="${c.dark}" stroke-width="2" opacity="0.5"/>`,
  }
}

export function towel(cx: number, top: number, size: number, colour: Linen): Piece {
  const c = linens[colour]
  const w = size * 0.62
  const h = size
  let stripes = ''
  for (const f of [0.12, 0.16, 0.84, 0.88])
    stripes += `<rect x="${cx - w / 2}" y="${top + h * f}" width="${w}" height="${h * 0.018}" fill="${c.dark}" opacity="0.8"/>`
  return {
    defs: '',
    body: `<line x1="${cx - w * 0.9}" y1="${top - 8}" x2="${cx + w * 0.9}" y2="${top - 8}" stroke="#8a6a4c" stroke-width="12" stroke-linecap="round"/>
<path d="M${cx - 8},${top - 14} q8,-30 16,0" fill="none" stroke="${c.dark}" stroke-width="4"/>
<rect x="${cx - w / 2 + 16}" y="${top + 18}" width="${w}" height="${h}" fill="#3a3026" opacity="0.1"/>
<path d="M${cx - w / 2},${top} L${cx + w / 2},${top} L${cx + w / 2 + 4},${top + h} L${cx - w / 2 - 4},${top + h} Z" fill="${c.base}"/>${stripes}
<path d="M${cx - w / 2 - 4},${top + h} l0,14 M${cx - w / 4},${top + h} l0,14 M${cx},${top + h} l0,14 M${cx + w / 4},${top + h} l0,14 M${cx + w / 2 + 4},${top + h} l0,14" stroke="${c.base}" stroke-width="3"/>`,
  }
}

export function runner(cx: number, cy: number, size: number, colour: Linen): Piece {
  const c = linens[colour]
  const w = size
  const d = `M${cx - w * 0.55},${cy + w * 0.28} L${cx - w * 0.2},${cy - w * 0.3} L${cx + w * 0.55},${cy - w * 0.3} L${cx + w * 0.2},${cy + w * 0.28} Z`
  return {
    defs: '',
    body: `<path d="M${cx - w * 0.75},${cy + w * 0.4} L${cx - w * 0.35},${cy - w * 0.42} L${cx + w * 0.8},${cy - w * 0.42} L${cx + w * 0.4},${cy + w * 0.4} Z" fill="#c4a27c"/>
<path d="${d}" fill="${c.base}"/><path d="M${cx - w * 0.49},${cy + w * 0.18} L${cx + w * 0.26},${cy + w * 0.18}" stroke="${c.dark}" stroke-width="5"/><path d="M${cx - w * 0.26},${cy - w * 0.2} L${cx + w * 0.49},${cy - w * 0.2}" stroke="${c.dark}" stroke-width="5"/>`,
  }
}

// ------------------------------------------------------------------ scenes

/** A picture: a backdrop with a table edge, and the pieces standing on it. */
export function scene(width: number, height: number, pieces: Piece[], options: { backdrop?: number; table?: number; extra?: string } = {}): string {
  const bg = backdrops[(options.backdrop ?? 0) % backdrops.length]
  const table = options.table ?? height * 0.68
  const g = id('b')
  const t = id('t')
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs><linearGradient id="${g}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${bg}"/><stop offset="1" stop-color="${bg}" stop-opacity="0.85"/></linearGradient>
<linearGradient id="${t}" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#d9c8b0"/><stop offset="1" stop-color="#c7b394"/></linearGradient>${pieces.map((p) => p.defs).join('')}</defs>
<rect width="${width}" height="${height}" fill="#fbf8f3"/><rect width="${width}" height="${table}" fill="url(#${g})"/><rect y="${table}" width="${width}" height="${height - table}" fill="url(#${t})"/>
<rect y="${table}" width="${width}" height="3" fill="#ffffff" opacity="0.5"/>
<path d="M${width * 0.62},0 L${width},0 L${width},${table} L${width * 0.8},${table} Z" fill="#ffffff" opacity="0.18"/>
${options.extra ?? ''}${pieces.map((p) => p.body).join('\n')}</svg>`
}

/** A flat-lay: the camera looks straight down on a linen cloth. */
export function flatLay(width: number, height: number, pieces: Piece[], backdrop = '#d8ccb8'): string {
  let weave = ''
  for (let x = 0; x < width; x += 9) weave += `<line x1="${x}" y1="0" x2="${x}" y2="${height}" stroke="#000" stroke-opacity="0.025"/>`
  for (let y = 0; y < height; y += 9) weave += `<line x1="0" y1="${y}" x2="${width}" y2="${y}" stroke="#fff" stroke-opacity="0.04"/>`
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}">
<defs>${pieces.map((p) => p.defs).join('')}</defs><rect width="${width}" height="${height}" fill="${backdrop}"/>${weave}
${pieces.map((p) => p.body).join('\n')}</svg>`
}
