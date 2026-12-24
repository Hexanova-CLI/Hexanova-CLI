import { C, LOGO_SIZE, drawBar, drawHero, drawLaptop, drawLife, drawLogo, drawMini, drawPanel, drawTiles, drawWords, ease, noise, paintWorld } from './art.js';
import { Screen, clamp } from './screen.js';

export const MIN = { cols: 72, rows: 24 };
const INTRO = 4.4;
const STAGES = ['Check', 'Agent', 'Limits', 'Ready'];
const KEYS = { '\x1b[A': 'up', '\x1b[B': 'down', '\x1b[C': 'right', '\x1b[D': 'left', '\x1bOA': 'up', '\x1bOB': 'down', '\x1bOC': 'right', '\x1bOD': 'left', '\r': 'enter', '\n': 'enter', ' ': 'enter', '\x1b': 'back', '\x7f': 'back', '\b': 'back', '\x03': 'quit', '\t': 'down', '\x1b[Z': 'up' };

/** One chunk of input can hold several keys. */
export const readKeys = (data) => (String(data).match(/\x1b(?:\[[0-9;?]*[ -/]*[@-~]|O.)|[\s\S]/g) ?? []).map((k) => KEYS[k] ?? (k.length === 1 ? k.toLowerCase() : '')).filter(Boolean);
export const duration = (ms) => {
  const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h} h ${m} min` : m ? `${m} min ${s % 60} s` : `${s} s`;
};
const cut = (text, width) => {
  if (text.length <= width) return text;
  const tail = Math.floor((width - 2) / 2);
  return `${text.slice(0, width - 2 - tail)}..${text.slice(text.length - tail)}`;
};
const wrap = (text, width) => text.split(' ').reduce((lines, word) => {
  const last = lines[lines.length - 1];
  if (last && last.length + word.length + 1 > width) lines.push(word);
  else lines[lines.length - 1] = last ? `${last} ${word}` : word;
  return lines;
}, ['']);

/**
 * Every screen of the full-screen interface. It only draws and collects choices:
 * the real work is in `actions`, which cli.js provides. Time comes in through frame(), so tests can control it.
 */
export class App {
  constructor({ actions, cols, rows, trueColor = true, start = 'menu', still = false, platform = process.platform }) {
    Object.assign(this, { actions, start, still, platform });
    this.screen = new Screen(cols, rows, trueColor);
    this.t = 0;
    this.summary = [];
    this.config = actions.readConfig();
    this.agentIndex = 0;
    this.setup = start === 'check';
    this.resize(cols, rows);
    this.go(still ? start : 'intro');
  }

  resize(cols, rows) {
    this.screen.resize(cols, rows);
    this.world = paintWorld(this.screen.w, this.screen.h);
    const { w, h } = this.screen;
    this.logo = Math.max(1, Math.floor(Math.min((w - 8) / LOGO_SIZE.w, (h * 0.27) / LOGO_SIZE.h)));
    this.roomy = rows >= 30;
    this.huge = rows >= 44 && cols >= 150;
  }

  get age() { return this.t - this.since; }
  get agents() { return [...this.actions.agents, null]; } // null stands for "any other agent"
  get agent() { return this.agents[this.agentIndex]; }

  go(name) {
    this.name = name;
    this.since = this.t;
    this.pick = 0;
    this.slide = 0;
    this.error = '';
    if (name === 'check') this.runChecks();
    if (name === 'limits') this.config = this.config ?? this.actions.readConfig();
    if (name === 'watch') this.poll();
  }

  /** Change screens behind a sweep of hexagons. */
  move(name) {
    if (this.still) return this.go(name);
    this.sweep = { from: this.t, name };
  }

  async runChecks() {
    this.checks = [];
    this.checked = null;
    const run = (this.checkRun = {});
    const result = await this.actions.check((line) => { if (run === this.checkRun) this.checks.push({ ...line, at: this.t }); })
      .catch((error) => { this.checks.push({ kind: 'fail', text: error.message, at: this.t }); return false; });
    if (run === this.checkRun) this.checked = result;
    this.wake?.();
  }

  async poll() {
    if (this.polling) return;
    this.polling = true;
    try {
      this.state = this.actions.state();
      if (!this.batteryAt || this.t - this.batteryAt > 20) {
        this.batteryAt = this.t || 0.001;
        this.battery = await this.actions.battery().catch(() => null);
      }
    } catch (error) { this.error = error.message; }
    this.polledAt = this.t;
    this.polling = false;
    this.wake?.();
  }

  get menu() {
    return [
      { label: this.actions.agents.some((a) => a.installed()) ? 'Set up again' : 'Start setup', go: 'check', setup: true },
      { label: 'Watch the lock', go: 'watch' },
      { label: 'Change limits', go: 'limits' },
      { label: 'Check this computer', go: 'check' },
      { label: 'Quit', go: 'quit' },
    ];
  }

  leave() { if (this.start !== 'menu') this.done = true; else this.move('menu'); }

  key(key) {
    if (key === 'quit' || (key === 'q' && !this.busy)) { this.done = true; return; }
    if (key === 'm') { this.still = !this.still; if (this.name === 'intro') this.go(this.start); this.sweep = null; return; }
    if (this.sweep || this.busy) return;
    if (this.name === 'intro') { this.enter(); return; }
    this[`on_${this.name}`](key);
  }

  enter() {
    if (this.start === 'check') this.move('check'); else this.go(this.start);
  }

  choose(key, count) {
    const step = key === 'up' || key === 'k' ? -1 : key === 'down' || key === 'j' ? 1 : 0;
    if (step) this.pick = (this.pick + step + count) % count;
    return Boolean(step);
  }

  on_menu(key) {
    if (this.choose(key, this.menu.length) || key !== 'enter') return;
    const item = this.menu[this.pick];
    if (item.go === 'quit') { this.done = true; return; }
    this.setup = Boolean(item.setup);
    this.config = this.actions.readConfig();
    this.move(item.go);
  }

  on_check(key) {
    if (key === 'back') return this.leave();
    if (key === 'r' && this.checked !== null) return this.go('check');
    if (key !== 'enter' || this.checked === null) return;
    if (!this.setup) return this.leave();
    if (this.checked) this.go('agent');
  }

  on_agent(key) {
    if (this.choose(key, this.agents.length)) return;
    if (key === 'back') return this.go('check');
    if (key === 'enter') { this.agentIndex = this.pick; this.go('limits'); }
  }

  on_limits(key) {
    const names = Object.keys(this.actions.limits);
    if (this.choose(key, names.length)) return;
    const name = names[this.pick], limit = this.actions.limits[name], step = name === 'minBattery' ? 5 : 1;
    if (key === 'left' || key === 'right' || key === 'h' || key === 'l') {
      const up = key === 'right' || key === 'l', now = this.config[name] / step;
      this.config = { ...this.config, [name]: clamp((up ? Math.floor(now + 1) : Math.ceil(now - 1)) * step, Math.max(step, limit.min), limit.max) };
      return;
    }
    if (key === 'back') { if (this.setup) this.go('agent'); else this.leave(); return; }
    if (key !== 'enter') return;
    if (this.setup) return this.go('review');
    this.attempt(() => { this.save(); this.summary = [this.limitsText()]; this.leave(); });
  }

  on_review(key) {
    if (key === 'back') return this.go('limits');
    if (key !== 'enter') return;
    this.attempt(() => {
      this.agent?.install();
      this.save();
      this.summary = [
        this.agent ? `${this.agent.name} hooks added to ${this.agent.file}. Restart open sessions to use them.` : 'Ready. Start your agent with: hexanova run -- <command>',
        this.limitsText(),
        ...(this.platform === 'darwin' ? ['To cover a closed lid on macOS, run "hexanova permit" once.'] : []),
      ];
      this.move('finale');
    });
  }

  on_finale(key) {
    if (key === 'enter') this.move('watch');
    if (key === 'back') this.leave();
  }

  on_watch(key) {
    if (key === 'back' || key === 'enter') return this.leave();
    if (key !== 'r' || !this.state?.awake) return;
    this.busy = 'Releasing the lock';
    this.error = '';
    this.actions.off().catch((error) => { this.error = error.message; }).finally(() => { this.busy = ''; this.poll(); });
  }

  attempt(work) {
    try { this.error = ''; work(); } catch (error) { this.error = error.message; }
  }

  save() { for (const [name, value] of Object.entries(this.config)) this.actions.setConfig(name, value); }
  limitsText() { return `Limits: release at ${this.config.minBattery}% battery or after ${this.config.maxHours} h.`; }

  /** Draw one moment and return the bytes to send to the terminal. */
  frame(seconds) {
    this.t = seconds;
    const s = this.screen;
    if (this.sweep) {
      const p = (this.t - this.sweep.from) / 0.9;
      if (p >= 0.5 && this.sweep.name) { this.go(this.sweep.name); this.sweep.name = ''; }
      if (p >= 1) this.sweep = null;
    }
    if (s.cols < MIN.cols || s.rows < MIN.rows) {
      s.begin(C.night);
      s.text(2, 1, 'HEXANOVA needs a bigger window.', C.lime);
      s.text(2, 3, `${MIN.cols} x ${MIN.rows} at least. This is ${s.cols} x ${s.rows}.`, C.white);
      s.text(2, 5, 'Q  quit', C.soft);
      return s.flush();
    }
    if (this.name === 'intro' && !this.sweep && this.age >= INTRO) this.enter();
    if (this.name === 'intro') this.draw_intro();
    else {
      s.begin(this.world.px);
      drawLife(s, this.world, this.still ? 1 : this.t);
      this[`draw_${this.name}`]();
    }
    if (this.sweep) drawTiles(s, (this.t - this.sweep.from) / 0.9);
    return s.flush();
  }

  /** Seconds since the screen opened, or "long ago" when motion is off. */
  since_(delay = 0) { return this.still ? 99 : this.age - delay; }

  /** Put the plain backdrop back, so no star shines through the letters. */
  quiet(col, row, cols) {
    const s = this.screen, from = Math.max(0, col), to = Math.min(s.w, col + cols);
    for (let y = row * 2; y < row * 2 + 2; y++) s.px.set(this.world.px.subarray(y * s.w + from, y * s.w + to), y * s.w + from);
  }

  hints(...pairs) {
    const s = this.screen, row = s.rows - 2;
    this.quiet(0, row, s.cols);
    let x = 4;
    for (const [key, what] of pairs) {
      if (x + key.length + what.length + 5 > s.cols - 2) break;
      s.rect(x, row * 2, key.length + 2, 2, C.violet);
      s.text(x + 1, row, key, C.white);
      s.text(x + key.length + 3, row, what, C.soft);
      x += key.length + what.length + 6;
    }
  }

  /** The highlight slides between rows instead of jumping. `y` and `gap` are in pixels. */
  highlight(x, y, gap, width, tall) {
    const s = this.screen;
    this.slide += (this.pick - this.slide) * (this.still ? 1 : 0.45);
    if (Math.abs(this.pick - this.slide) < 0.03) this.slide = this.pick;
    y = Math.round(y + this.slide * gap);
    s.rect(x, y, width, tall, C.lime);
    if (tall > 2) { s.rect(x, y, width, 1, C.pale); s.rect(x, y + tall - 1, width, 1, C.leaf); }
  }

  /** The guard on the closed laptop: asleep, or awake while a lock is held. */
  sleeper(awake = false) {
    const s = this.screen, { x, y, scale } = this.seat, t = this.still ? 0.8 : this.t;
    drawLaptop(s, x, y, 14 * scale, scale, awake ? Math.floor(t * 2) % 2 === 0 : false);
    drawHero(s, x, y, scale, {
      pose: 'sit', eyes: !awake || t % 3.7 > 3.5 ? 'shut' : 'open', nod: Math.floor(t / (awake ? 0.5 : 1.1)) % 2, look: awake ? [0, 1, 0, -1][Math.floor(t / 1.3) % 4] : 0,
    });
    if (awake) return;
    for (let z = 0; z < 3; z++) {
      const p = Math.floor(((t / 3.2 + z / 3) % 1) * 10) / 10;
      if (p < 0.1 || p > 0.8) continue;
      drawWords(s, 'Z', Math.round(x + (10 + p * 3 + (Math.floor(p * 10) % 2)) * scale), Math.round(y - (20 + p * 15) * scale), 0x43248f, scale);
    }
  }

  /** Where the guard sits on the title screen: the middle of the seat and the top of the laptop. */
  get seat() {
    const { w, h } = this.screen, scale = this.world.u;
    return { x: Math.round(w * 0.79), y: Math.round(h * 0.86), scale };
  }

  draw_intro() {
    const s = this.screen, { w, h } = s, t = this.age, seat = this.seat;
    const cx = w / 2, cy = h * 0.46;
    s.begin(C.night);
    // The world opens from the hexagon outwards.
    const open = ease.inOut((t - 2) / 1) * Math.hypot(w, h) * 0.75;
    if (open > 0) {
      const { px } = this.world;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const ax = Math.abs(x - cx), ay = Math.abs(y - cy), d = Math.max(ax, ax * 0.5 + ay * 0.866) - open;
        if (d < 0) s.px[y * w + x] = d > -2 ? C.lime : px[y * w + x];
      }
      if (t > 3) drawLife(s, this.world, this.t);
    }
    // Stars rush past, then slow down.
    if (t < 2.2) for (let n = 0; n < 90; n++) {
      const angle = noise(n) * 6.283, speed = 0.35 + noise(n + 0.4) * 0.9;
      const p = (noise(n + 0.8) + ease.out(t / 1.9) * speed * 2.2) % 1, far = p * p * w * 0.62, tail = 1 + p * 9 * (1 - ease.out(t / 1.9));
      for (let k = 0; k < tail; k++) s.dot(cx + Math.cos(angle) * (far - k), cy + Math.sin(angle) * (far - k) * 0.8, n % 6 ? C.white : n % 4 ? C.violet : C.lime, p * (1 - k / tail) * (1 - clamp((t - 1.7) / 0.5)));
    }
    const big = Math.max(1, Math.floor(h / 29)), ground = Math.round(cy + 12.5 * big), hx = cx, hy = ground - 17.5 * big;
    const corners = [[0, -9], [9, -4.5], [9, 4.5], [0, 9], [-9, 4.5], [-9, -4.5], [0, -9]];
    // Light draws the hexagon that becomes the helmet.
    if (t > 0.5 && t < 1.6) {
      const p = ease.inOut((t - 0.5) / 1.05) * 6;
      for (let k = 0; k < p * 30; k++) {
        const e = Math.min(5, Math.floor(k / 30)), f = k / 30 - e, age = p * 30 - k;
        const x = hx + (corners[e][0] + (corners[e + 1][0] - corners[e][0]) * f) * big, y = hy + (corners[e][1] + (corners[e + 1][1] - corners[e][1]) * f) * big;
        s.rect(x, y, big, big, age < 6 ? C.white : age < 16 ? C.lime : C.violet);
        if (age < 3) for (let q = 0; q < 5; q++) s.rect(x + (noise(k + q) - 0.5) * 10 * big, y + (noise(k * 2 + q) - 0.5) * 10 * big, 1, 1, C.pale);
      }
    }
    if (t >= 1.6) {
      const ring = (t - 1.6) / 0.5;
      if (ring < 1) for (let a = 0; a < 48; a++) {
        const far = (12 + ring * 26) * big;
        s.rect(hx + Math.cos(a * 0.131) * far, hy + Math.sin(a * 0.131) * far, big, big, ring < 0.4 ? C.white : ring < 0.7 ? C.lime : C.leaf);
      }
      const jump = clamp((t - 2.55) / 0.7);
      if (t > 3.45) this.sleeper();
      else if (jump > 0) {
        const move = ease.inOut(jump), scale = Math.max(seat.scale, Math.round(big + (seat.scale - big) * move));
        drawLaptop(s, seat.x, seat.y, 14 * seat.scale, seat.scale, false);
        drawHero(s, cx + (seat.x - cx) * move, ground + (seat.y - ground) * move - Math.sin(move * Math.PI) * h * 0.1, scale, { pose: jump < 1 ? 'cheer' : 'sit', eyes: jump < 1 ? 'happy' : 'open' });
      } else drawHero(s, cx, ground, big, { eyes: t < 1.95 ? 'shut' : 'open', look: t > 2.25 ? 1 : 0, nod: t < 1.75 ? 1 : 0 });
      if (t < 1.68) s.rect(0, 0, w, h, C.white);
    }
    this.title(t - 2.75);
    if (t > 0.3 && t < 1.5) s.text(4, s.rows - 2, 'Any key to skip', C.lilac);
  }

  title(t) {
    const s = this.screen, x = 5, y = Math.max(2, Math.round(s.h * 0.06)), tall = LOGO_SIZE.h * this.logo;
    const fall = (n) => { const p = clamp((t - n * 0.075) / 0.42); return p < 0.7 ? (p / 0.7) ** 2 : 1 - Math.sin(((p - 0.7) / 0.3) * Math.PI) * 0.07; };
    drawLogo(s, x, y, this.logo, Math.max(0, t), fall);
    for (let n = 0; n < 8; n++) {
      const p = (t - n * 0.075 - 0.29) / 0.35;
      if (p > 0 && p < 1) for (let k = 0; k < 6; k++)
        s.rect(x + (n * 7 + noise(n * 7 + k) * 6) * this.logo, y + tall + 2 - Math.sin(p * 3.14) * 4 * noise(k + n), 1, 1, p < 0.6 ? C.white : C.lilac);
    }
    const line = 'Close the lid. Your agent keeps working.', shown = clamp((t - 0.95) / 0.6), row = Math.ceil((y + tall) / 2) + 1;
    if (shown) this.quiet(x, row, line.length);
    s.text(x, row, line.slice(0, Math.floor(line.length * shown)), C.white);
    return row;
  }

  draw_menu() {
    const s = this.screen, big = this.huge, tall = big ? 9 : this.roomy ? 4 : 2, gap = big ? 10 : this.roomy ? 4 : 2, wide = big ? 92 : 28;
    const row = Math.max(this.title(this.still ? 99 : this.t + 20) + 2, Math.floor(s.rows * 0.42)), top = row * 2 + (tall > 2 ? 1 : 0);
    this.sleeper();
    const inn = (n) => Math.round((1 - ease.out(this.since_(n * 0.06) / 0.4)) * -(wide + 6));
    // Text rows are two pixels tall, so the highlight keeps one pixel of room above and below them.
    this.menu.forEach((item, n) => s.rect(5 + inn(n), top + n * gap, wide, tall, C.panel));
    if (this.since_() > 0.2) this.highlight(5 + inn(this.pick), top, gap, wide, tall);
    this.menu.forEach((item, n) => {
      const on = this.since_() > 0.2 && Math.abs(this.slide - n) < 0.5, y = top + n * gap, color = on ? C.ink : C.white;
      if (big) {
        drawWords(s, item.label, 13 + inn(n), y + 2, color);
        if (on) for (let k = 0; k < 3; k++) s.rect(8 + k, y + 2 + k, 1, 5 - k * 2, C.ink);
      } else {
        s.text(9 + inn(n), Math.ceil(y / 2), item.label, color);
        if (on) s.text(7 + inn(n), Math.ceil(y / 2), '>', C.ink);
      }
    });
    this.hints(['Arrows', 'choose'], ['Enter', 'open'], ['M', this.still ? 'motion on' : 'motion off'], ['Q', 'quit'], ...(this.platform === 'win32' ? [['F11', 'whole screen']] : []));
  }

  /** The level map: the guard jumps from level to level. Returns the first free row under it. */
  map(stage) {
    const s = this.screen, extra = Math.max(0, Math.floor((s.rows - 34) / 3)) * 2, size = this.roomy ? 4 : 2;
    const y = (this.roomy ? 20 : 14) + extra, wide = Math.min(s.w * 0.72, 104), x0 = Math.round((s.w - wide) / 2), gap = wide / 3;
    this.at ??= stage;
    if (this.at !== stage && !this.hop) this.hop = { from: this.at, to: stage, t: this.t };
    let where = this.at, up = 0;
    if (this.hop) {
      const p = this.still ? 1 : clamp((this.t - this.hop.t) / 0.6);
      where = this.hop.from + (this.hop.to - this.hop.from) * ease.inOut(p);
      up = Math.sin(p * Math.PI) * (this.roomy ? 4 : 2);
      if (p >= 1) { this.at = this.hop.to; this.hop = null; }
    }
    s.rect(x0, y - 1, gap * 3, 3, C.ink);
    for (let x = 0; x < gap * 3; x++) if (x % 4 < 2) s.rect(x0 + x, y, 1, 1, x / gap < where ? C.lime : C.lilac);
    STAGES.forEach((label, n) => {
      const cx = Math.round(x0 + n * gap), done = n <= where + 0.05;
      const tile = (r, color) => { s.rect(cx - r, y - r + 1, r * 2 + 1, r * 2 - 1, color); s.rect(cx - r + 1, y - r, r * 2 - 1, r * 2 + 1, color); };
      tile(size + 1, C.ink); tile(size, done ? C.pale : C.lilac); tile(size - 1, done ? C.lime : C.dim);
      const row = Math.floor((y + size) / 2) + 1;
      s.rect(cx - Math.ceil(label.length / 2) - 1, row * 2, label.length + 2, 2, C.ink);
      s.text(cx - Math.floor(label.length / 2), row, label, done ? C.lime : C.white);
    });
    drawMini(s, x0 + where * gap, y - size + (this.roomy ? 1 : 2) - up, this.still || this.t % 3 < 2.85);
    return Math.floor((y + size) / 2) + (this.roomy ? 2 : 3);
  }

  /** Panel with a heading. Returns the first free cell and the width inside. */
  panel(stage, heading) {
    const s = this.screen, cols = Math.min(s.cols - 8, 92), col = Math.floor((s.cols - cols) / 2);
    const row = stage === null ? Math.max(2, Math.floor(s.rows * 0.2)) : this.map(stage);
    const rows = Math.min(s.rows - row - 3, this.roomy ? 15 : 12), rise = Math.round((1 - ease.out(this.since_() / 0.35)) * 6);
    drawPanel(s, col, row + rise, cols, rows);
    this.heading(col + 4, row + rise + 1, heading);
    return { x: col + 4, row: row + rise + (this.roomy ? 5 : 3), width: cols - 8, last: row + rise + rows - 2 };
  }

  heading(col, row, text, color = C.lime) {
    if (this.roomy) drawWords(this.screen, text, col, row * 2 + 1, color); else this.screen.text(col, row, text, color);
  }

  note({ x, last, width }, text, color = C.soft) {
    const lines = this.error ? wrap(this.error, width).slice(0, 2) : [cut(text, width)];
    lines.forEach((line, n) => this.screen.text(x, last - lines.length + 1 + n, line, this.error ? C.coral : color));
  }

  draw_check() {
    const s = this.screen, p = this.panel(this.setup ? 0 : null, 'System check');
    const badge = { ok: [' OK ', C.lime, C.ink], fail: ['STOP', C.coral, C.ink], info: ['NOTE', C.violet, C.white] };
    const lines = this.checks.filter((c, n) => this.since_(0.25 + n * 0.22) > 0 && this.t - c.at >= 0);
    let row = p.row;
    for (const line of lines) {
      const [label, back, front] = badge[line.kind];
      s.rect(p.x, row * 2, 6, 2, back);
      s.text(p.x + 1, row, label, front);
      const parts = wrap(line.text.replace(/ \("hexanova setup.*/, ''), p.width - 8).slice(0, line.kind === 'fail' ? 3 : 1);
      parts.forEach((part, n) => s.text(p.x + 8, row + n, part, C.white));
      row += parts.length;
    }
    if (this.checked === null) {
      const dots = Math.floor(this.t * 9) % 6;
      for (let k = 0; k < 6; k++) s.rect(p.x + k, row * 2, 1, 2, k === dots ? C.lime : C.dim);
      s.text(p.x + 8, row, 'Reading your power settings', C.soft);
    }
    const ready = this.checked !== null && lines.length === this.checks.length;
    this.note(p, !ready ? '' : this.checked ? 'Everything it needs is here.' : 'HEXANOVA cannot hold a lock here yet.', this.checked ? C.lime : C.coral);
    this.hints(...(ready && this.checked ? [['Enter', this.setup ? 'next' : 'done']] : []), ['R', 'check again'], ['Esc', 'back']);
  }

  draw_agent() {
    const s = this.screen, p = this.panel(1, 'Choose your agent'), gap = this.roomy ? 2 : 1;
    const tall = this.roomy ? 4 : 2;
    this.highlight(p.x - 1, p.row * 2 - (tall > 2 ? 1 : 0), gap * 2, p.width + 2, tall);
    this.agents.forEach((agent, n) => {
      const on = Math.abs(this.slide - n) < 0.5;
      s.text(p.x + 1, p.row + n * gap, agent ? agent.name : 'Any other command-line agent', on ? C.ink : C.white);
      if (agent?.installed()) s.text(p.x + p.width - 14, p.row + n * gap, 'already set up', on ? C.ink : C.soft);
    });
    const agent = this.agents[this.pick], row = p.row + this.agents.length * gap + (this.roomy ? 0 : 1);
    const about = agent
      ? 'Automatic. The lock turns on when you send a prompt and off when the turn ends.'
      : 'You start it through HEXANOVA, and the lock lasts until the command exits:  hexanova run -- codex';
    wrap(about, p.width).slice(0, 3).forEach((line, n) => s.text(p.x, row + n, line, C.soft));
    this.hints(['Up/Down', 'choose'], ['Enter', 'next'], ['Esc', 'back']);
  }

  draw_limits() {
    const s = this.screen, p = this.panel(this.setup ? 2 : null, 'Set your limits');
    const labels = { minBattery: (v) => [`Battery drops to ${v}%`, C.coral], maxHours: (v) => [`A task runs for ${v} h`, C.lime] };
    Object.entries(this.actions.limits).forEach(([name, limit], n) => {
      const row = p.row + n * 3, on = n === this.pick, value = this.config[name];
      const [label, color] = labels[name](value), full = (value - limit.min) / (limit.max - limit.min), width = p.width - 2;
      this.fills ??= {};
      this.fills[name] = this.still || this.fills[name] === undefined ? full : this.fills[name] + (full - this.fills[name]) * 0.3;
      if (on) s.text(p.x - 2, row, '>', C.lime);
      s.text(p.x, row, label, on ? C.white : C.soft);
      drawBar(s, p.x, row * 2 + 2, width, this.fills[name], on ? color : C.lilac);
    });
    this.note(p, 'Whichever comes first. Your own sleep settings then come back.');
    this.hints(['Up/Down', 'choose'], ['Left/Right', 'change'], ['Enter', this.setup ? 'next' : 'save'], ['Esc', 'back']);
  }

  draw_review() {
    const s = this.screen, p = this.panel(3, 'Ready?');
    const lines = [
      ['Agent', this.agent?.name ?? 'Any other, with "hexanova run"'],
      ['Changes', this.agent ? cut(this.agent.file, p.width - 13) : 'No hooks are added'],
      ['Lets go at', `${this.config.minBattery}% battery, or after ${this.config.maxHours} h`],
      ['Undo', this.agent ? `hexanova remove ${this.agent.id}` : 'Nothing to undo'],
    ];
    lines.forEach(([name, value], n) => { s.text(p.x, p.row + n, name, C.soft); s.text(p.x + 13, p.row + n, value, C.white); });
    this.note(p, 'Nothing has been changed yet. Press Enter to do it.', C.lime);
    this.hints(['Enter', this.agent ? 'add the hooks' : 'save'], ['Esc', 'back']);
  }

  draw_finale() {
    const s = this.screen, { w, h } = s, t = this.since_(0.35);
    const x = 4, cols = Math.min(66, w < 100 ? w - 32 : Math.floor(w * 0.52)), row = Math.max(2, Math.floor(s.rows * 0.14)), top = this.roomy ? 5 : 3;
    const steps = [
      ...(this.agent ? [`Restart any open ${this.agent.name} session.`, 'Send a prompt.'] : ['Start it with:  hexanova run -- <command>']),
      ...(this.platform === 'darwin' ? ['Run "hexanova permit" once to cover a closed lid.'] : []),
      'Close the lid.',
    ];
    const warning = wrap('Keep it on a hard, open surface. Never put a working laptop in a bag: it cannot cool down there.', cols - 8);
    const lines = steps.flatMap((step, n) => wrap(step, cols - 11).map((line, k) => [k ? '' : `${n + 1}`, line]));
    const scale = Math.max(1, Math.min(Math.floor(h / 29), Math.floor((w - cols - 6) / 22))), jump = this.still || t > 5 ? 0 : Math.abs(Math.sin(this.t * 4)) * 5 * scale;
    drawHero(s, x + cols + (w - x - cols) / 2, Math.round(h * 0.93) - jump, scale, { pose: 'cheer', eyes: 'happy' });
    if (!this.still) for (let n = 0; n < 130; n++) {
      const life = t - noise(n) * 0.5, side = n % 2 ? 1 : -1;
      if (life < 0 || life > 4) continue;
      const px = w * (0.5 - side * 0.5) + side * (noise(n + 0.2) * w * 0.55) * ease.out(life / 1.3) + Math.sin(life * 4 + n) * 2;
      const py = h * 0.9 - noise(n + 0.6) * h * 1.15 * ease.out(life / 1.1) + life * life * h * 0.09;
      s.rect(px, py, (n % 3 ? 1 : 2) * this.world.u, this.world.u, [C.lime, C.coral, C.yellow, C.white, C.lilac][n % 5]);
    }
    drawPanel(s, x, row, cols, lines.length + warning.length + top + 3);
    this.heading(x + 4, row + 1, 'Level clear!');
    lines.forEach(([number, line], n) => { s.text(x + 4, row + top + n, number, C.lime); s.text(x + 7, row + top + n, line, C.white); });
    warning.forEach((line, n) => s.text(x + 4, row + top + 1 + lines.length + n, line, C.yellow));
    this.hints(['Enter', 'watch the lock'], ['Esc', this.start === 'menu' ? 'menu' : 'finish'], ['Q', 'quit']);
  }

  draw_watch() {
    const s = this.screen, state = this.state, limits = state?.config ?? this.config;
    if (this.t - (this.polledAt ?? 0) > 1) this.poll();
    const awake = Boolean(state?.awake);
    this.sleeper(awake);
    const cols = Math.floor(Math.min(s.cols * 0.56, 64)), sessions = state?.sessions ?? [];
    const head = Math.max(2, Math.floor(s.rows * 0.1)), room = this.roomy ? 5 : 4, row = head + (this.roomy ? 3 : 0);
    drawPanel(s, 4, head, cols, room + 13 + row - head, awake ? C.lime : C.white);
    const x = 8, width = cols - 8;
    this.heading(x, head + 1, this.busy ? 'Releasing' : awake ? 'Awake' : 'No lock', awake ? C.lime : C.white);
    s.text(x, row + 2, cut(awake ? (state.lid ? 'You can close the lid.' : 'Keep the lid open.') : 'Your normal sleep settings apply.', width), C.soft);
    if (this.battery) {
      const { percent, discharging } = this.battery, w = width - 1;
      s.text(x, row + 4, `Battery ${percent}%, ${discharging ? 'on battery' : 'plugged in'}`, C.white);
      drawBar(s, x, row * 2 + 10, w, percent / 100, percent <= limits.minBattery ? C.coral : C.lime);
    } else s.text(x, row + 4, 'No battery reading, so only the time limit applies.'.slice(0, width), C.soft);
    s.text(x, row + 7, 'Sessions', C.soft);
    if (!sessions.length) s.text(x, row + 8, 'None yet. Send your agent a prompt.'.slice(0, width), C.white);
    sessions.slice(0, room).forEach((one, n) => {
      const working = one.state === 'working', what = working ? `working, ${duration(this.actions.now() - one.startedAt)}` : one.reason ?? one.state;
      s.rect(x, (row + 8 + n) * 2, 1, 2, working ? C.lime : C.lilac);
      s.text(x + 2, row + 8 + n, cut(`${one.agent}  ${what}`, width - 2), C.white);
    });
    if (sessions.length > room) s.text(x, row + 8 + room, `and ${sessions.length - room} more`, C.soft);
    const foot = this.error || state?.note || `Limits: release at ${limits.minBattery}% battery or after ${limits.maxHours} h.`;
    wrap(foot, width).slice(0, 2).forEach((line, n) => s.text(x, row + room + 10 + n, line, this.error ? C.coral : C.soft));
    this.hints(...(awake ? [['R', 'release now']] : []), ['Esc', 'back'], ['Q', 'quit']);
  }
}

/** True when the terminal can show the full-screen interface. Pipes, CI and tiny panes get plain text. */
export function canPlay({ stdin = process.stdin, stdout = process.stdout, env = process.env } = {}) {
  return Boolean(stdin.isTTY && stdout.isTTY && !env.CI && !env.NO_COLOR && !env.HEXANOVA_PLAIN && env.TERM !== 'dumb'
    && stdout.columns >= MIN.cols && stdout.rows >= MIN.rows && stdout.getColorDepth(env) >= 8);
}

/** Take over the terminal, run until the person leaves, and always give the terminal back. */
export function play(options) {
  const { stdin, stdout } = process;
  const still = Boolean(process.env.HEXANOVA_STILL);
  const app = new App({ ...options, still, cols: stdout.columns, rows: stdout.rows, trueColor: stdout.getColorDepth() >= 24 });
  let open = true;
  const close = () => {
    if (!open) return;
    open = false;
    try { stdin.setRawMode(false); } catch {}
    stdout.write('\x1b[?2026l\x1b[0m\x1b[?25h\x1b[?1049l');
  };
  return new Promise((resolve, reject) => {
    const began = performance.now();
    let timer, last = 0;
    const end = (error) => {
      clearInterval(timer);
      stdin.off('data', input);
      stdout.off('resize', resize);
      for (const signal of ['SIGTERM', 'SIGHUP']) process.off(signal, stop);
      process.off('exit', close);
      stdin.pause();
      close();
      if (error) reject(error); else resolve(app);
    };
    const draw = () => {
      try {
        const bytes = app.frame((performance.now() - began) / 1000);
        last = performance.now();
        if (app.done) return end();
        if (bytes) stdout.write(`\x1b[?2026h${bytes}\x1b[?2026l`);
      } catch (error) { end(error); }
    };
    // A slow terminal skips frames instead of falling behind. Without motion, one frame a second is enough.
    const tick = () => { if (!stdout.writableNeedDrain && (!app.still || performance.now() - last > 1000)) draw(); };
    const input = (data) => {
      try { for (const key of readKeys(data)) if (!app.done) app.key(key); } catch (error) { return end(error); }
      if (app.done || app.still) draw();
    };
    const resize = () => { app.resize(stdout.columns, stdout.rows); stdout.write('\x1b[0m\x1b[2J'); };
    const stop = () => { app.done = true; end(); };
    app.wake = () => { if (open && app.still) draw(); };
    process.on('exit', close);
    for (const signal of ['SIGTERM', 'SIGHUP']) process.on(signal, stop);
    stdin.setRawMode(true);
    stdin.resume();
    stdin.on('data', input);
    stdout.on('resize', resize);
    stdout.write('\x1b[?1049h\x1b[?25l\x1b[2J');
    timer = setInterval(tick, 33);
    draw();
  });
}
