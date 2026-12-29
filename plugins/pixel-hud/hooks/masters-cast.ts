import type { Palette } from './slime'

// The masters stage's cast: original pixel art after the Dragon Quest Monsters
// masters and their guide spirit, each facing right, 14 wide and 16 tall.
// K pupils, F/f skin, u mouth; every other letter is the master's own.
export type Master = { name: string; stand: readonly string[]; walk: readonly (readonly string[])[]; palette: Palette; still: string }

// A stride swaps the legs and leaves the rest of the standing sprite alone.
function master(name: string, still: string, palette: Record<string, number>, stand: readonly string[], strides: readonly (readonly string[])[]): Master {
  return { name, still, palette, stand, walk: strides.map(legs => [...stand.slice(0, -legs.length), ...legs]) }
}

const SKIN = { F: 0xfcd8a8, f: 0xd89870, K: 0x181818, u: 0xc05040 }

export const MASTERS = {
  bianca: master('Bianca', '#f8d868', { ...SKIN, Y: 0xf8d868, y: 0xc89430, G: 0x18886c, t: 0x90d8b0, P: 0xf088b0, O: 0xfcac18, o: 0xc87808, S: 0x4878a0, T: 0x8c5c38 }, [
    '....yYYYYYy...',
    '...YYYYYYYYY..',
    '..YYYyYYYYYYY.',
    '..YYyYYYFFYYY.',
    '..YyYYFFFFFFY.',
    '..YYYFFKFFKF..',
    '..yYfFFKFFKF..',
    '.yYyfFFuuFFf..',
    '.Yy.GGPPPGG...',
    'yYyGGtGPGtGG..',
    'YY.GtGGOGGtG..',
    'yP.FGGOOOGGF..',
    '....oOOOOOo...',
    '...oOOOOOOOo..',
    '....SS...SS...',
    '....TTT..TTT..',
  ], [['...SS.....SS..', '..TTT.....TTT.'], ['.....SSSSS....', '.....TTTTT....']]),
  flora: master('Flora', '#4c80c8', { ...SKIN, B: 0x4c80c8, c: 0x88b8f0, b: 0x2c5490, P: 0xf07cd0, p: 0xb04898, M: 0xc83c98, m: 0xf498cc, V: 0x7848a8, W: 0xfcfcfc, w: 0xc0c0dc, N: 0xe888c8 }, [
    '.....BBBBBb...',
    '.PP.BBcBBBBB..',
    'PPPBBcBBBBBBB.',
    'PpPBcBBBFFBBB.',
    'PPPBBBFFFFFFB.',
    '.PpBBFFKFFKF..',
    '.p.BfFFKFFKF..',
    '...bbFFuuFFf..',
    '..bBbMMVVMM...',
    '..b.MmMMMMmM..',
    '...MmMMVVMMmM.',
    '...FWMVVVVMWF.',
    '....wWWWWWw...',
    '...wWWWWWWWw..',
    '...NNNNNNNNN..',
    '....VV...VV...',
  ], [['...VV.....VV..'], ['.....VVVV.....']]),
  debora: master('Debora', '#e82838', { ...SKIN, H: 0x4c4860, h: 0x8480a0, R: 0xe82838, r: 0x981020, W: 0xfcfcfc, w: 0xc0c0d0, E: 0x28b088, P: 0xf4a0b0, Q: 0xe85870, V: 0x605080, T: 0xa06038 }, [
    '..H.HHH.HH....',
    '.H.HHhHRRr....',
    '..HHHHRRrRR...',
    '..HHhHHRRRH...',
    '..HHHHFFFHHH..',
    '..HHHFFFFFFH..',
    '..HhFFKFFKF...',
    '..HHfFKFFKF...',
    '..HhfFFuuFf...',
    '..H.WWWEWWW...',
    '..HFWwPQPwWF..',
    '...FPQPPPQPF..',
    '....PPPPPRRR..',
    '...QPPPPPRrR..',
    '....VV...VV...',
    '....TTT..TTT..',
  ], [['...VV.....VV..', '..TTT.....TTT.'], ['.....VVVVV....', '.....TTTTT....']]),
  watabou: master('Watabou', '#7c74c8', { k: 0x707088, V: 0x7c74c8, v: 0x5048a0, W: 0xfcfcfc, w: 0xb8bcd8, K: 0x181828, M: 0xe05868 }, [
    '....kk........',
    '......k.......',
    '.v....k.....v.',
    '.Vv..WWWWW.vV.',
    '..VvWWWWWWWVv.',
    '...WWVVVVVVW..',
    '..WWVVKVVKVV..',
    '..WWVVKVVKVV..',
    '.WWWVVVVVVVVW.',
    '.WWWVVMMMMVWW.',
    'VWWWWVVMMVWWWV',
    '.VWWWWWWWWWWV.',
    '..wWWWWWWWWw..',
    '..wwWWWWWWww..',
    '...wwwwwwww...',
    '...VVV..VVV...',
  ], [['..VVV....VVV..'], ['....VVVVV.....']]),
} satisfies Record<string, Master>

// The kin in profile, shaded like the onion kin and drawn with their palettes.
// 11 wide; the tip trails behind and the eyes look ahead.
export const PROFILE = {
  stand: [
    '..BD.......',
    '...BB......',
    '...BLB.....',
    '..HHLDDB...',
    '.HHLLLBDDB.',
    'HHLLLWWBWWB',
    'HLLLWWKWWKE',
    'BLLLBWWBWWE',
    'BBBDMDDDDME',
    'DBBDDMMMME.',
    '.DDEEEEEE..',
  ],
  blink: [
    '..BD.......',
    '...BB......',
    '...BLB.....',
    '..HHLDDB...',
    '.HHLLLBDDB.',
    'HHLLLBBBBBB',
    'HLLLBKKBKKE',
    'BLLLBBBBBBE',
    'BBBDMDDDDME',
    'DBBDDMMMME.',
    '.DDEEEEEE..',
  ],
  squash: [
    '...BD......',
    '..HHLLDB...',
    '.HHLLLBDDB.',
    'HHLLLWWBWWB',
    'HLLLWWKWWKE',
    'BBLLBWWBWWE',
    'BBBDDMMMMME',
    'DDDEEEEEEEE',
  ],
  air: [
    'BD.........',
    '.BBB.......',
    '..HHLLB....',
    '.HHLLLBDDB.',
    'HHLLLWWBWWB',
    'HLLLWWKWWKE',
    'BLLLBWWBWWE',
    '.BBDMDDDDME',
    '.DBDDMMMME.',
    '...EEEEEE..',
  ],
} as const satisfies Record<string, readonly string[]>
export type ProfilePose = keyof typeof PROFILE

// The three onigiri slimes: pickled plum, mixed rice and shrimp tempura.
export const ONIGIRI = [
  [
    '.....W.....',
    '....WWW....',
    '...WWKWWw..',
    '..WWWWWWww.',
    '.WKWWWWWWKw',
    '.WWWWKWWKWw',
    'WWWWWKWWKWw',
    'WKWWWWWWWWw',
    'WWWWWRRRWKw',
    '.wWWRRRRRw.',
    '..wwwRRRw..',
  ],
  [
    '.....Y.....',
    '....YYy....',
    '...YOYYy...',
    '..YYYYOYy..',
    '.YOYYYYYyy.',
    'YYYYWWYWWyy',
    'YYOYWKYWKyo',
    'YYYYWWYWWyy',
    'YOYRYYYYYRy',
    '.yYYRRRRRy.',
    '..yyyyyyy..',
  ],
  [
    '...S...S...',
    '...sS.Ss...',
    '....SsS....',
    '....TTt....',
    '...WTTtW...',
    '..WWWTWWW..',
    '.NNNWWWNNn.',
    'NNNNNNNNNNn',
    'NNNWWNNWWNn',
    'NNNWKNNWKNn',
    'NNNWWNNWWNn',
    '.nNNNNNNNn.',
  ],
] as const satisfies readonly (readonly string[])[]
export const SHRIMP_TAIL = [
  'S...S',
  'sS.Ss',
  '.SsS.',
  '.TTt.',
] as const
export const ONIGIRI_PALETTE = { W: 0xfcfcfc, w: 0xc0c0c8, K: 0x181818, R: 0xd83848, Y: 0xf8d070, y: 0xc89038, O: 0xe87830, o: 0xe87830, S: 0xf04830, s: 0xa81c18, T: 0xfcc050, t: 0xd08828, N: 0x345c40, n: 0x1e3c2a }
