// Renders the SVG drawings in pictures.ts to JPEG files, which seed.ts
// uploads. Needs Playwright, which the shop does not depend on:
//   npx -y playwright@1 install chromium && node scripts/sample-content/render.mjs <out dir>
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { pictures } from './pictures.ts'

const out = process.argv[2] ?? 'sample-pictures'
mkdirSync(out, { recursive: true })
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {})
const page = await browser.newPage()
for (const [name, svg] of Object.entries(pictures)) {
  const [, w, h] = /viewBox="0 0 (\d+) (\d+)"/.exec(svg)
  await page.setViewportSize({ width: Number(w), height: Number(h) })
  await page.setContent(`<body style="margin:0">${svg}</body>`)
  await page.screenshot({ path: join(out, name.replace(/\.svg$/, '.jpg')), type: 'jpeg', quality: 86 })
}
await browser.close()
console.log(`Rendered ${Object.keys(pictures).length} pictures to ${out}`)
