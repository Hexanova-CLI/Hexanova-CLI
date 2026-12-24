/**
 * A pixel canvas for the terminal. Each character cell shows two pixels with the "▀" block:
 * the text colour paints the top one and the background colour the bottom one.
 * Colours are 0xRRGGBB numbers. flush() returns only what changed since the last frame.
 */
export const mix = (a, b, t) => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const ch = (s) => Math.round(((a >> s) & 255) + (((b >> s) & 255) - ((a >> s) & 255)) * t) << s;
  return ch(16) | ch(8) | ch(0);
};
export const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Nearest colour of the 256-colour palette, for terminals without true colour. */
export function to256(c) {
  const rgb = [(c >> 16) & 255, (c >> 8) & 255, c & 255];
  const steps = [0, 95, 135, 175, 215, 255];
  const near = rgb.map((v) => steps.reduce((best, s, i) => (Math.abs(s - v) < Math.abs(steps[best] - v) ? i : best), 0));
  const grey = clamp(Math.round((rgb[0] + rgb[1] + rgb[2]) / 3 / 10 - 0.8), 0, 23);
  const off = (list) => list.reduce((sum, v, i) => sum + (v - rgb[i]) ** 2, 0);
  return off(near.map((i) => steps[i])) <= off(Array(3).fill(8 + grey * 10)) ? 16 + near[0] * 36 + near[1] * 6 + near[2] : 232 + grey;
}

export class Screen {
  constructor(cols, rows, trueColor = true) {
    this.trueColor = trueColor;
    this.codes = new Map();
    this.resize(cols, rows);
  }

  resize(cols, rows) {
    Object.assign(this, { cols, rows, w: cols, h: rows * 2 });
    this.px = new Uint32Array(cols * rows * 2);
    this.ch = Array(cols * rows).fill('');
    this.fg = new Uint32Array(cols * rows);
    this.shown = Array(cols * rows).fill(null);
  }

  /** Start a frame from a background of the same size, or from one flat colour. */
  begin(background) {
    if (typeof background === 'number') this.px.fill(background);
    else this.px.set(background);
    this.ch.fill('');
  }

  dot(x, y, color, alpha = 1) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h || alpha <= 0) return;
    const i = y * this.w + x;
    this.px[i] = mix(this.px[i], color, alpha);
  }

  rect(x, y, w, h, color, alpha = 1) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dot(x + i, y + j, color, alpha);
  }

  /** Text sits on whatever is painted under it, so paint first and write second. */
  text(x, row, string, color = 0xffffff) {
    row = Math.round(row); x = Math.round(x);
    if (row < 0 || row >= this.rows) return;
    let i = 0;
    for (const char of string) {
      const col = x + i++;
      if (col < 0 || col >= this.cols) continue;
      this.ch[row * this.cols + col] = char;
      this.fg[row * this.cols + col] = color;
    }
  }

  code(kind, color) {
    const key = kind * 0x1000000 + color;
    let code = this.codes.get(key);
    if (!code) {
      code = this.trueColor ? `${kind};2;${color >> 16};${(color >> 8) & 255};${color & 255}` : `${kind};5;${to256(color)}`;
      if (this.codes.size > 20000) this.codes.clear();
      this.codes.set(key, code);
    }
    return code;
  }

  flush() {
    let out = '', style = '', at = -1;
    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        const i = row * this.cols + col;
        const top = this.px[row * 2 * this.w + col], bottom = this.px[(row * 2 + 1) * this.w + col];
        const char = this.ch[i];
        const cell = char.trim()
          ? `${this.code(38, this.fg[i])};${this.code(48, mix(top, bottom, 0.5))}m${char}`
          : top === bottom
            ? `${this.code(48, top)}m `
            : `${this.code(38, top)};${this.code(48, bottom)}m▀`;
        if (cell === this.shown[i]) continue;
        this.shown[i] = cell;
        if (at !== i || col === 0) out += `\x1b[${row + 1};${col + 1}H`;
        const cut = cell.indexOf('m') + 1, next = cell.slice(0, cut);
        out += (next === style ? '' : `\x1b[${next}`) + cell.slice(cut);
        style = next;
        at = i + 1;
      }
    }
    return out && `${out}\x1b[0m`;
  }
}
