import { clamp } from './screen.js';

/** One small palette for everything. Hard edges only: a pixel is either on or off. */
export const C = {
  ink: 0x120a2e, night: 0x0b0620, panel: 0x1b1044, dim: 0x3a2370, violet: 0x6d3fd6, lilac: 0xa88be8,
  soft: 0xcfc3f0, white: 0xffffff, lime: 0xc6f135, leaf: 0x7fae12, pale: 0xf0ffb0,
  coral: 0xff7d6b, brick: 0xb8405a, yellow: 0xffd95a,
};

/** The same "random" number for the same input, so the sky never flickers between frames. */
export const noise = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
export const ease = {
  out: (t) => 1 - (1 - clamp(t)) ** 3,
  inOut: (t) => { t = clamp(t); return t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2; },
};

const INKS = {
  K: C.ink, L: C.lime, l: C.leaf, H: C.pale, V: 0x24124a, R: C.coral, r: C.brick, B: C.violet, b: 0x43248f,
  W: 0xf3e6ff, G: C.lilac,
};
const HEAD = [
  '.........KK.........',
  '.......KKLLKK.......',
  '.....KKLHLLLLKK.....',
  '...KKLHHLLLLLLLKK...',
  '..KLLHLLLLLLLLLLlK..',
  '..KLHLLLLLLLLLLLlK..',
  '..KLLKKKKKKKKKKLlK..',
  '..KLKVVVVVVVVVVKlK..',
  '..KLKVVVVVVVVVVKlK..',
  '..KLKVVVVVVVVVVKlK..',
  '..KLKVVVVVVVVVVKlK..',
  '..KLKVVVVVVVVVVKlK..',
  '..KLLKKKKKKKKKKllK..',
  '...KKlLLLLLLLLlKK...',
  '.....KKlllllLKK.....',
];
const LEGS = ['.....KKbbKKbbKK.....', '......KbbKKbbK......', '.....KGGGKKGGGK.....', '.....KKKKKKKKKK.....'];
const TORSO = ['.....RRRRRRRRRR.....', '....RRrrrrrrrrRRR...', '.....KBBBBBBBBKRR...', '....KBKBBBBBBKBKRR..', '....KBKBBLLBBKBK.r..', '....KWKbbbbbbKWK....'];
const BODY = {
  stand: [...TORSO, ...LEGS],
  sit: [...TORSO, '....KbbbbbbbbbbKGGK.', '....KKKKKKKKKKKKKK..'],
  cheer: ['..KWKRRRRRRRRRRKWK..', '..KBKRrrrrrrrrRKBK..', '...KBBBBBBBBBBBBK...', '....KKBBBBBBBBKK....', '.....KBBBLLBBBK.....', '.....KbbbbbbbbK.....', ...LEGS],
};
const MINI = [
  '.....L.....', '...LHLLL...', '.LLHLLLLLl.', '.LVVVVVVVl.', '.LVVVVVVVl.', '.LVVVVVVVl.', '.LLLLLLLLl.', '...lllll...',
  '..RRRRRRR..', '..BBBBBBBR.', '..bbbbbbb..', '..GG...GG..',
];

export function drawSprite(s, rows, x, y, scale) {
  rows.forEach((row, j) => [...row].forEach((key, i) => key !== '.' && s.rect(x + i * scale, y + j * scale, scale, scale, INKS[key])));
}

/** The night guard. `x` is the middle and `y` the ground. Eyes: 'open', 'shut' or 'happy'. */
export function drawHero(s, x, y, scale, { pose = 'stand', eyes = 'open', nod = 0, look = 0 } = {}) {
  const body = BODY[pose], left = Math.round(x) - 10 * scale, top = Math.round(y) - (HEAD.length + body.length) * scale;
  drawSprite(s, body, left, top + HEAD.length * scale, scale);
  drawSprite(s, HEAD, left, top + nod * scale, scale);
  const dot = (i, j, w, h, color) => s.rect(left + i * scale, top + (j + nod) * scale, w * scale, h * scale, color);
  for (const i of [6, 12]) {
    if (eyes === 'open') { dot(i + look, 8, 2, 3, C.lime); dot(i + look, 8, 1, 1, C.white); }
    if (eyes === 'shut') dot(i, 10, 2, 1, C.leaf);
    if (eyes === 'happy') { dot(i, 8, 2, 1, C.lime); dot(i - 1, 9, 1, 1, C.lime); dot(i + 2, 9, 1, 1, C.lime); }
  }
}

export function drawMini(s, x, y, eyes = true) {
  const left = Math.round(x) - 5, top = Math.round(y) - MINI.length;
  drawSprite(s, MINI, left, top, 1);
  for (const i of [3, 7]) s.rect(left + i, top + (eyes ? 4 : 5), 1, eyes ? 2 : 1, C.lime);
}

/** A closed laptop to sit on. The light shows whether something is running. */
export function drawLaptop(s, x, y, half, unit, on) {
  x = Math.round(x); y = Math.round(y);
  s.rect(x - half + unit, y, half * 2 - unit * 2, unit, 0xe9ddff);
  s.rect(x - half, y + unit, half * 2, unit, C.lilac);
  s.rect(x - half, y + unit * 2, half * 2, unit, 0x6b55a8);
  s.rect(x + half - unit * 4, y + unit, unit * 2, unit, on ? C.lime : C.dim);
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dither = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const SKY = [0x0b0620, 0x150b38, 0x211052, 0x34186a, 0x54247c, 0x8a3b86, 0xc9527f, 0xf0766f, 0xffa66b];
const STOPS = [0, 0.16, 0.32, 0.46, 0.58, 0.68, 0.77, 0.86, 1.01];

/** Night sky, moon, a sleeping city and hills, painted once per window size. `u` is the size of one art pixel. */
export function paintWorld(width, height) {
  const u = height >= 88 ? 2 : 1, w = Math.ceil(width / u), h = Math.ceil(height / u);
  const px = new Uint32Array(w * h), windows = [], horizon = h * 0.84;
  const mx = Math.round(w * 0.79), my = Math.round(h * 0.52), mr = Math.round(Math.min(h * 0.34, w * 0.19));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const t = Math.min(1, y / horizon), k = Math.max(1, STOPS.findIndex((at) => at > t));
    let color = SKY[k - 1 + Number((t - STOPS[k - 1]) / (STOPS[k] - STOPS[k - 1]) > dither(x, y))];
    const dx = x - mx, dy = y - my, d = Math.hypot(dx, dy);
    if (d < mr + 0.4) {
      const crater = [[-0.45, -0.5, 0.19], [0.5, -0.55, 0.12], [-0.68, 0.1, 0.12], [0.68, 0, 0.14]].some(([cx, cy, r]) => Math.hypot(dx - cx * mr, dy - cy * mr) < r * mr);
      color = crater ? 0xcfa9e6 : (dx + dy) / mr / 2.6 > dither(x, y) ? 0xd9bcf0 : 0xf8eaff;
    } else if ((1 - (d - mr) / (mr * 0.45)) * 0.6 > dither(x, y)) color = SKY[Math.min(5, k + 1)];
    px[y * w + x] = color;
  }
  for (const [layer, color, tall] of [[1, 0x431d6b, 0.17], [2, 0x2c1558, 0.11]])
    for (let x = 0, n = layer * 100; x < w; n++) {
      const wide = 5 + Math.floor(noise(n) * 7), top = Math.round(horizon - h * tall * (0.35 + noise(n + 0.5)));
      for (let bx = x; bx < Math.min(w, x + wide); bx++) for (let y = top; y < h; y++) px[y * w + bx] = color;
      if (noise(n + 0.2) > 0.6) for (let y = Math.max(0, top - 3); y < top; y++) if (x + 2 < w) px[y * w + x + 2] = color;
      if (layer === 2) for (let y = top + 2; y < horizon; y += 2) for (let bx = x + 1; bx < x + wide - 1; bx += 2)
        if (bx < w && noise(bx * 3.1 + y * 7.7) > 0.6) windows.push([bx * u, y * u]);
      x += wide;
    }
  for (const [color, edge, level, swing, wave] of [[0x211052, 0x34186a, 0.87, 0.035, 0.05], [C.ink, 0x211052, 0.94, 0.03, 0.035]])
    for (let x = 0; x < w; x++) {
      const top = Math.round(h * (level + swing * Math.sin(x * wave + level * 40)));
      for (let y = Math.max(0, top); y < h; y++) px[y * w + x] = y === top ? edge : color;
    }
  const stars = [];
  for (let n = 0; n < (w * h) / 110; n++) {
    const x = Math.floor(noise(n + 0.1) * w), y = Math.floor(noise(n + 0.7) ** 1.5 * h * 0.6);
    if (Math.hypot(x - mx, y - my) > mr + 2) stars.push([x * u, y * u, noise(n + 0.3) * 4, noise(n + 0.9) > 0.9]);
  }
  if (u === 1) return { px, stars, windows, u };
  const full = new Uint32Array(width * height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) full[y * width + x] = px[(y >> 1) * w + (x >> 1)];
  return { px: full, stars, windows, u };
}

/** Everything in the sky that moves. */
export function drawLife(s, world, t) {
  const { u } = world;
  for (const [x, y, phase, big] of world.stars) {
    const beat = Math.floor(t * 1.5 + phase) % 4;
    s.rect(x, y, u, u, [C.white, C.lilac, C.dim, C.lilac][beat]);
    if (big && beat === 0) for (const [dx, dy] of [[-u, 0], [u, 0], [0, -u], [0, u]]) s.rect(x + dx, y + dy, u, u, C.lilac);
  }
  world.windows.forEach(([x, y], n) => noise(n + Math.floor(t / 5 + noise(n) * 5) * 17) > 0.45 && s.rect(x, y, u, u, C.yellow));
  const beat = t % 7, n = Math.floor(t / 7), run = beat * s.w * 0.45;
  if (beat < 0.8) for (let k = 0; k < 6; k++)
    s.rect(s.w * (0.15 + noise(n) * 0.5) + run - k * 2 * u, s.h * (0.05 + noise(n + 9) * 0.2) + run * 0.35 - k * u, 2 * u, u, [C.white, C.pale, C.lilac, C.lilac, C.violet, C.dim][k]);
}

const LOGO = {
  H: '110011 110011 110011 111111 110011 110011 110011', E: '111111 110000 110000 111110 110000 110000 111111',
  X: '110011 110011 011110 001100 011110 110011 110011', A: '011110 110011 110011 111111 110011 110011 110011',
  N: '110011 111011 111011 111111 110111 110111 110011', O: '001100 011110 110011 110011 110011 011110 001100',
  V: '110011 110011 110011 110011 011110 011110 001100',
};
export const LOGO_SIZE = { w: 55, h: 7 };

/** `drop(n)` returns how far letter n has landed: 0 above the window, 1 in place. */
export function drawLogo(s, x, y, scale, t, drop = () => 1) {
  const shine = ((t % 5) / 0.8) * 70 - 8, deep = Math.max(1, Math.floor(scale / 2));
  [...'HEXANOVA'].forEach((letter, n) => {
    const p = drop(n);
    if (p <= 0) return;
    const rows = LOGO[letter].split(' '), left = x + n * 7 * scale, top = Math.round(y - (1 - p) * (LOGO_SIZE.h * scale + y + 6));
    const each = (paint) => rows.forEach((row, j) => [...row].forEach((bit, i) => bit === '1' && paint(left + i * scale, top + j * scale, i, j)));
    each((a, b) => s.rect(a - deep, b - deep, scale + deep * 2, scale + deep * 3, C.ink));
    each((a, b) => s.rect(a, b + deep, scale, scale, C.violet));
    each((a, b, i, j) => s.rect(a, b, scale, scale, Math.abs(n * 7 + i + j - shine) < 2 ? C.white : j < 2 ? C.pale : j < 5 ? C.lime : C.leaf));
  });
}

const FONT = Object.fromEntries(`A 010 101 111 101 101|B 110 101 110 101 110|C 011 100 100 100 011|D 110 101 101 101 110|E 111 100 110 100 111
F 111 100 110 100 100|G 011 100 101 101 011|H 101 101 111 101 101|I 111 010 010 010 111|J 001 001 001 101 010|K 101 101 110 101 101
L 100 100 100 100 111|M 10001 11011 10101 10001 10001|N 1001 1101 1011 1001 1001|O 010 101 101 101 010|P 110 101 110 100 100
Q 010 101 101 110 011|R 110 101 110 101 101|S 011 100 010 001 110|T 111 010 010 010 010|U 101 101 101 101 111|V 101 101 101 101 010
W 10001 10001 10101 11011 10001|X 101 101 010 101 101|Y 101 101 010 010 010|Z 111 001 010 100 111|! 1 1 1 0 1|? 110 001 010 000 010`
  .split(/[|\n]/).map((line) => { const [key, ...rows] = line.split(' '); return [key, rows]; }));
const glyph = (char) => FONT[char] ?? ['00', '00', '00', '00', '00'];
export const pixelWidth = (text, scale = 1) => [...text.toUpperCase()].reduce((sum, c) => sum + (glyph(c)[0].length + 1) * scale, -scale);

/** Words drawn in pixels, for headings and for the menu on large windows. */
export function drawWords(s, text, x, y, color, scale = 1) {
  for (const char of text.toUpperCase()) {
    const rows = glyph(char);
    rows.forEach((row, j) => [...row].forEach((bit, i) => bit === '1' && s.rect(x + i * scale, y + j * scale, scale, scale, color)));
    x += (rows[0].length + 1) * scale;
  }
}

/** A dialogue box with notched corners. */
export function drawPanel(s, col, row, cols, rows, color = C.white) {
  const y = row * 2, h = rows * 2;
  s.rect(col + 1, y, cols - 2, h, color);
  s.rect(col, y + 1, cols, h - 2, color);
  s.rect(col + 1, y + 1, cols - 2, h - 2, C.violet);
  s.rect(col + 2, y + 2, cols - 4, h - 4, C.panel);
}

/** A bar made of blocks, like the health bar in an old game. */
export function drawBar(s, x, y, width, part, color) {
  const blocks = Math.floor(width / 3), full = Math.round(part * blocks);
  for (let n = 0; n < blocks; n++) s.rect(x + n * 3, y, 2, 2, n < full ? color : C.dim);
}

/** Hexagon tiles that cover the window (p up to 0.5) and clear it again (p up to 1). */
export function drawTiles(s, p) {
  const size = Math.max(6, Math.round(s.h / 8)), dx = size * 1.73, dy = size * 1.5;
  for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
    let best = 99, delay = 0;
    const r0 = Math.floor(y / dy);
    for (let r = r0; r <= r0 + 1; r++) {
      const shift = r % 2 ? dx / 2 : 0, k = Math.round((x - shift) / dx);
      const ax = Math.abs(x - k * dx - shift), ay = Math.abs(y - r * dy);
      const d = Math.max(ax * 1.155, ax * 0.577 + ay) / size;
      if (d < best) { best = d; delay = (k * dx + shift) / s.w * 0.6 + (r * dy) / s.h * 0.4; }
    }
    const grown = p < 0.5 ? clamp(p * 5 - delay * 1.45) : clamp((1 - p) * 5 - (1 - delay) * 1.45);
    if (best >= grown * 1.02) continue;
    s.ch[(y >> 1) * s.cols + x] = '';
    s.dot(x, y, best > grown * 1.02 - 0.16 && grown < 1 ? C.lime : 0x211052);
  }
}
