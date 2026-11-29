import {CanvasTexture, RepeatWrapping, SRGBColorSpace} from 'three';

// Seamless, deterministic surface textures drawn in code: no image files, identical in preview and export.
const SIZE = 512;
const hash = (x, y, s) => { let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; };
/** Periodic value noise: `cells` divides the tile so the pattern wraps without seams. */
function noise(u, v, cells, seed) {
  const x = u * cells, y = v * cells, x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
  const at = (i, j) => hash(((x0 + i) % cells + cells) % cells, ((y0 + j) % cells + cells) % cells, seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  return (at(0, 0) * (1 - sx) + at(1, 0) * sx) * (1 - sy) + (at(0, 1) * (1 - sx) + at(1, 1) * sx) * sy;
}
const fbm = (u, v, base, seed, octaves = 4) => { let sum = 0, amp = .5, total = 0; for (let o = 0; o < octaves; o++) { sum += noise(u, v, base << o, seed + o) * amp; total += amp; amp *= .5; } return sum / total; };
/** Distance to nearest and second-nearest periodic cell point (for cobbles). */
function cells(u, v, n, seed) {
  const x = u * n, y = v * n, cx = Math.floor(x), cy = Math.floor(y); let d1 = 9, d2 = 9, id = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const gx = cx + i, gy = cy + j, wx = ((gx % n) + n) % n, wy = ((gy % n) + n) % n;
    const px = gx + hash(wx, wy, seed), py = gy + hash(wx, wy, seed + 7), d = Math.hypot(px - x, py - y);
    if (d < d1) { d2 = d1; d1 = d; id = hash(wx, wy, seed + 13); } else if (d < d2) d2 = d;
  }
  return {d1, d2, id};
}
const mix = (a, b, t) => a.map((n, i) => n + (b[i] - n) * t);
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

const PAINT = {
  grass: (u, v) => { const n = fbm(u, v, 8, 1), blades = noise(u, v, 128, 2); return mix(mix(hex('#3f6b2c'), hex('#7aa84e'), n), hex('#9cc46a'), blades > .8 ? .5 : 0).map(c => c * (.85 + .15 * noise(u, v, 64, 3))); },
  dirt: (u, v) => { const n = fbm(u, v, 6, 11), p = noise(u, v, 96, 12); return mix(hex('#5e4430'), hex('#8a6a4a'), n).map(c => c * (p > .86 ? 1.25 : 1)); },
  sand: (u, v) => { const n = fbm(u, v, 8, 21), ripple = .5 + .5 * Math.sin((v * 22 + fbm(u, v, 4, 22) * 3) * Math.PI * 2); return mix(hex('#cdb68a'), hex('#e8d6ab'), n * .7 + ripple * .3).map(c => c * (.94 + .06 * noise(u, v, 256, 23))); },
  stone: (u, v) => { const c = cells(u, v, 7, 31), edge = Math.min(1, (c.d2 - c.d1) * 6); const base = mix(hex('#6f6d69'), hex('#a8a49c'), c.id * .8 + fbm(u, v, 16, 32) * .2); return mix(hex('#3a3936'), base, edge); },
  rock: (u, v) => { const n = fbm(u, v, 6, 41, 5), crack = Math.abs(fbm(u, v, 4, 42) - .5) < .02; return mix(hex('#5b5953'), hex('#9c978d'), n).map(c => crack ? c * .55 : c); },
  wood: (u, v) => { const plank = Math.floor(v * 6), seam = (v * 6) % 1 < .04, grain = .5 + .5 * Math.sin((u * 3 + fbm(u, v + plank * .17, 8, 51) * 2.5) * Math.PI * 8); const base = mix(hex('#7a5232'), hex('#a8774a'), hash(plank, 0, 52) * .6 + grain * .4); return seam ? base.map(c => c * .45) : base; },
  brick: (u, v) => { const row = Math.floor(v * 12), shift = row % 2 ? .5 / 6 : 0, col = Math.floor((u + shift) * 6); const mortar = (v * 12) % 1 < .1 || ((u + shift) * 6) % 1 < .05; const base = mix(hex('#8a3b2a'), hex('#b5583e'), hash(col, row, 61) * .7 + fbm(u, v, 32, 62) * .3); return mortar ? hex('#b9b2a6') : base; },
  tiles: (u, v) => { const grout = (u * 8) % 1 < .05 || (v * 8) % 1 < .05; return grout ? hex('#8d8a84') : mix(hex('#d9d3c7'), hex('#efe9dd'), hash(Math.floor(u * 8), Math.floor(v * 8), 71) * .6 + fbm(u, v, 16, 72) * .4); },
  snow: (u, v) => mix(hex('#dfe8f2'), hex('#ffffff'), fbm(u, v, 8, 81)).map(c => Math.min(255, c * (noise(u, v, 256, 82) > .97 ? 1.08 : 1))),
  water: (u, v) => { const n = fbm(u, v, 6, 91), wave = .5 + .5 * Math.sin((u * 10 + fbm(u, v, 4, 92) * 4) * Math.PI * 2); return mix(hex('#1f5f86'), hex('#3d8fb8'), n * .6 + wave * .4); }
};
/** Metres covered by one tile of each texture. */
export const TILE = {grass: 4, dirt: 4, sand: 4, stone: 2, rock: 3, wood: 2.4, brick: 2, tiles: 1.6, snow: 5, water: 6};
const cache = new Map();
export function surfaceTexture(kind) {
  if (cache.has(kind)) return cache.get(kind);
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d'), image = context.createImageData(SIZE, SIZE), paint = PAINT[kind];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const [r, g, b] = paint(x / SIZE, y / SIZE), i = (y * SIZE + x) * 4;
    image.data[i] = r; image.data[i + 1] = g; image.data[i + 2] = b; image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping; texture.colorSpace = SRGBColorSpace; texture.anisotropy = 8;
  cache.set(kind, texture); return texture;
}
