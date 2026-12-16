// Every picture the sample catalogue uses, by file name.
import {
  bowl,
  flatLay,
  type Glaze,
  type Linen,
  mug,
  napkins,
  planter,
  plate,
  pourOver,
  runner,
  scene,
  stems,
  teapot,
  towel,
  vase,
} from './images.ts'

const W = 1200
const H = 1500
const T = H * 0.66

export const pictures: Record<string, string> = {}

for (const [glaze, b] of [['oat', 0], ['moss', 1], ['slate', 4]] as Array<[Glaze, number]>) {
  pictures[`mug-${glaze}.svg`] = scene(W, H, [mug(W / 2 - 60, T + 150, 540, glaze, 11)], { backdrop: b, table: T })
  pictures[`bowl-${glaze}.svg`] = scene(W, H, [bowl(W / 2 - 170, T + 170, 560, glaze, 21), bowl(W / 2 + 210, T + 250, 460, glaze, 22)], { backdrop: b, table: T })
}
pictures['mug-pair.svg'] = scene(W, H, [mug(W / 2 - 250, T + 150, 420, 'moss', 12), mug(W / 2 + 200, T + 230, 420, 'oat', 13)], { backdrop: 3, table: T })
pictures['plate-chalk.svg'] = flatLay(W, H, [plate(W / 2, H / 2, 880, 'chalk', 31)], '#cdbfa8')
pictures['bowl-chalk.svg'] = scene(W, H, [bowl(W / 2, T + 160, 700, 'chalk', 32)], { backdrop: 5, table: T })
pictures['pour-over.svg'] = scene(W, H, [pourOver(W / 2, T + 200, 720, 'oat', 41)], { backdrop: 2, table: T })
pictures['teapot.svg'] = scene(W, H, [teapot(W / 2 + 10, T + 170, 740, 'slate', 51), mug(W / 2 + 400, T + 250, 200, 'slate', 52)], { backdrop: 4, table: T })
pictures['bud-vase.svg'] = scene(W, H, [vase(W / 2 - 190, T + 160, 500, 'clay', 'bud', 61), vase(W / 2 + 200, T + 230, 400, 'oat', 'bud', 62)], { backdrop: 0, table: T, extra: stems(W / 2 - 190, T + 160 - 500, 320) + stems(W / 2 + 200, T + 230 - 400, 240, '#8a9a6b') })
pictures['ridge-vase.svg'] = scene(W, H, [vase(W / 2, T + 200, 1000, 'chalk', 'ridge', 71)], { backdrop: 3, table: T })
pictures['round-vase.svg'] = scene(W, H, [vase(W / 2, T + 200, 740, 'moss', 'round', 81)], { backdrop: 1, table: T, extra: stems(W / 2, T + 200 - 740, 380) })
for (const [glaze, b] of [['clay', 0], ['chalk', 2], ['slate', 4]] as Array<[Glaze, number]>)
  pictures[`planter-${glaze}.svg`] = scene(W, H, [planter(W / 2, T + 230, 660, glaze, 91)], { backdrop: b, table: T })
for (const [colour, bg] of [['natural', '#e9e1d4'], ['rust', '#eadfd6'], ['indigo', '#e4e6ea']] as Array<[Linen, string]>)
  pictures[`napkins-${colour}.svg`] = flatLay(W, H, [napkins(W / 2 - 60, H / 2 + 300, 860, colour)], bg)
pictures['tea-towel.svg'] = scene(W, H, [towel(W / 2, 260, 820, 'sage')], { backdrop: 1, table: H * 0.9 })
pictures['runner.svg'] = flatLay(W, H, [runner(W / 2, H / 2, 620, 'natural')], '#e8e1d6')

// Wide pictures for the homepage and collections.
const HW = 1800
const HH = 1100
const HT = HH * 0.68
// The homepage's banner is wide and short, with the pieces on the right so the heading has room.
const BW = 2400
const BH = 1000
const BT = 700
pictures['hero.svg'] = scene(
  BW,
  BH,
  [
    vase(BW * 0.6, BT + 110, 620, 'chalk', 'ridge', 101),
    bowl(BW * 0.72, BT + 170, 340, 'oat', 102),
    mug(BW * 0.81, BT + 140, 200, 'moss', 103),
    vase(BW * 0.89, BT + 100, 250, 'clay', 'bud', 104),
  ],
  { backdrop: 0, table: BT, extra: stems(BW * 0.89, BT + 100 - 250, 190) },
)
pictures['collection-tableware.svg'] = scene(HW, HH, [bowl(HW * 0.32, HT + 170, 420, 'slate', 111), mug(HW * 0.55, HT + 160, 260, 'oat', 112), teapot(HW * 0.75, HT + 180, 420, 'moss', 113)], { backdrop: 4, table: HT })
pictures['collection-vases.svg'] = scene(HW, HH, [vase(HW * 0.3, HT + 160, 560, 'moss', 'round', 121), vase(HW * 0.55, HT + 140, 700, 'oat', 'ridge', 122), planter(HW * 0.78, HT + 180, 380, 'clay', 123)], { backdrop: 1, table: HT, extra: stems(HW * 0.3, HT + 160 - 560, 300) })
pictures['collection-linen.svg'] = flatLay(HW, HH, [runner(HW * 0.36, HH * 0.5, 680, 'natural'), napkins(HW * 0.72, HH * 0.62, 460, 'rust')], '#e6ddd0')
pictures['collection-gifts.svg'] = scene(HW, HH, [mug(HW * 0.3, HT + 160, 280, 'clay', 131), vase(HW * 0.5, HT + 130, 360, 'chalk', 'bud', 132), napkins(HW * 0.72, HT + 210, 360, 'indigo', 3)], { backdrop: 5, table: HT, extra: stems(HW * 0.5, HT + 130 - 360, 200) })
