// AnimaBlood player: plays .art files. The motion, state machine and shapes run in Blood (compiled to
// WebAssembly and packed into this file); this script only draws the result on a canvas.
const WASM = '__WASM__'
let started
/** One engine serves every animation on the page. */
export const engine = () => started ??= WebAssembly.instantiate(Uint8Array.from(atob(WASM), c => c.charCodeAt(0)), {}).then(({ instance }) => new Engine(instance.exports))

export class Engine {
  constructor(wasm) {
    this.w = wasm
    wasm.__wasm_call_ctors?.()
    this.h = wasm.art_open()
    this.room(4096)
  }
  room(n) {
    if (this.at) this.w.blood_free(this.at, this.size * 4)
    this.at = this.w.blood_alloc(n * 4, 16) >>> 0
    if (!this.at) throw new Error('AnimaBlood: out of memory')
    this.size = n
  }
  out(n) { return new Float32Array(this.w.memory.buffer, this.at, n) }
  /** Reads a file's numbers, or replaces an earlier file with them. */
  load(words, slot = 0) {
    if (words.length > this.size) this.room(words.length)
    this.out(words.length).set(words)
    const id = this.w.art_load(this.h, this.at, words.length, slot) >>> 0
    if (!id) throw new Error('AnimaBlood: this file is damaged or from another version')
    return id
  }
  create(file) { return this.w.art_new(this.h, file) }
  drop(i) { this.w.art_drop(this.h, i) }
  step(i, dt, x, y) { return this.w.art_step(this.h, i, dt, x, y) }
  seek(i, anim, t) { this.w.art_seek(this.h, i, anim, t) }
  time(i) { return this.w.art_time(this.h, i) }
  set(i, input, on) { this.w.art_set(this.h, i, input, +on) }
  get(i, input) { return !!this.w.art_get(this.h, i, input) }
  tap(i, x, y, press) { return !!this.w.art_tap(this.h, i, x, y, +press) }
  hit(i, x, y) { return this.w.art_hit(this.h, i, x, y) }
  frame(i, node) { this.w.art_frame(this.h, i, node, this.at, 16); return [...this.out(16)] }
  pose(i) { const n = this.w.art_pose(this.h, i, this.at, this.size); if (n > this.size) { this.room(n); return this.pose(i) } return this.out(n).slice() }
  list(i) { const n = this.w.art_draw(this.h, i, this.at, this.size) >>> 0; if (n > this.size) { this.room(n * 2); return this.list(i) } return this.out(n) }
}

/** Splits a .art file into the engine's numbers and the words that go with them. */
export function open(buffer) {
  const v = new DataView(buffer)
  if (buffer.byteLength < 8 || v.getUint32(0) !== 0x41525431) throw new Error('AnimaBlood: not a .art file')
  const n = v.getUint32(4, true)
  if (8 + n * 4 > buffer.byteLength) throw new Error('AnimaBlood: this file is cut short')
  return { words: new Float32Array(buffer.slice(8, 8 + n * 4)), ...JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8 + n * 4))) }
}

const colours = new Map(), numbers = []
const colour = n => { let c = colours.get(n); if (!c) colours.set(n, c = '#' + n.toString(16).padStart(6, '0')); return c }
/** The words a text layer shows: its own, or a number such as $48,210. */
export const say = (x, value) => x.t ?? (x.pre ?? '') + (numbers[x.dec ?? 0] ??= new Intl.NumberFormat('en-US', { minimumFractionDigits: x.dec ?? 0, maximumFractionDigits: x.dec ?? 0 })).format(value) + (x.suf ?? '')
export const font = (x, size) => `${x.w ?? 400} ${size}px ${x.f ?? 'Inter, system-ui, sans-serif'}`

function trace(c, l, at, end, dashed) {
  c.beginPath()
  // The browser draws and clips its own rounded rectangles and ovals much faster than the same shape made of curves.
  const kind = dashed || at + 4 + l[at + 1] * 6 < end ? 0 : l[at]
  if (kind === 2 && c.roundRect) {
    const round = l[at + 1] === 8, x = l[at + (round ? 44 : 20)], y = l[at + 3], X = l[at + (round ? 14 : 8)], Y = l[at + (round ? 27 : 15)]
    return round ? c.roundRect(x, y, X - x, Y - y, l[at + 2] - x) : c.rect(x, y, X - x, Y - y)
  }
  if (kind === 3) {
    const x = l[at + 2], y = l[at + 9]
    return c.ellipse(x, y, l[at + 8] - x, y - l[at + 3], 0, 0, 7)
  }
  while (at < end) {
    const closed = l[at], n = l[at + 1]
    let x = l[at + 2], y = l[at + 3]
    at += 4
    c.moveTo(x, y)
    for (let i = 0; i < n; i++, at += 6) {
      const X = l[at + 4], Y = l[at + 5]
      if (l[at] === x && l[at + 1] === y && l[at + 2] === X && l[at + 3] === Y) c.lineTo(X, Y)
      else c.bezierCurveTo(l[at], l[at + 1], l[at + 2], l[at + 3], X, Y)
      x = X; y = Y
    }
    if (closed) c.closePath()
  }
}

/** Draws the engine's list (or part of it) on a 2D canvas, `k` pixels per unit, with the corner at `x` `y`. */
export function draw(c, l, texts, k, x, y, from = 0, to = l.length) {
  const place = i => c.setTransform(l[i] * k, l[i + 1] * k, l[i + 2] * k, l[i + 3] * k, l[i + 4] * k + x, l[i + 5] * k + y)
  c.lineCap = c.lineJoin = 'round'
  for (let i = from; i < to;) {
    const op = l[i]
    if (op === 4) { c.restore(); i++; continue }
    place(i + 1)
    if (op === 3) {
      const end = i + 8 + l[i + 7]
      c.save(); trace(c, l, i + 8, end); c.clip(); i = end
    } else if (op === 2) {
      const t = texts[l[i + 11]]
      if (t && l[i + 8] >= 0) {
        c.globalAlpha = l[i + 7]; c.fillStyle = colour(l[i + 8]); c.font = font(t, l[i + 9])
        c.textAlign = l[i + 10] < .25 ? 'left' : l[i + 10] > .75 ? 'right' : 'center'
        c.fillText(say(t, l[i + 12]), 0, 0)
      }
      i += 13
    } else {
      const [o, fill, fill2, stroke, wide, dash, gap, shift, top, low, size] = l.subarray(i + 7, i + 18), end = i + 18 + size
      trace(c, l, i + 18, end, gap)
      c.globalAlpha = o
      if (fill >= 0) {
        if (fill2 >= 0) { const g = c.createLinearGradient(0, top, 0, low); g.addColorStop(0, colour(fill)); g.addColorStop(1, colour(fill2)); c.fillStyle = g } else c.fillStyle = colour(fill)
        c.fill()
      }
      if (stroke >= 0) {
        c.strokeStyle = colour(stroke); c.lineWidth = wide
        if (gap) { c.setLineDash([dash, gap]); c.lineDashOffset = shift }
        c.stroke()
        if (gap) c.setLineDash([])
      }
      i = end
    }
  }
  c.globalAlpha = 1
}

const CALM = 20, FEW = 4, LAYERS = 3, SMALL = 5e5
const span = (l, i) => l[i] === 4 ? 1 : l[i] === 3 ? 8 + l[i + 7] : l[i] === 2 ? 13 : 18 + l[i + 17]
let scratch, era = 0
// Words drawn before their font arrived must be drawn again.
globalThis.document?.fonts?.addEventListener('loadingdone', () => era++)

/** Paints one canvas frame after frame. Steps that stay the same are kept as pictures, so only what moves is drawn. */
export class Painter {
  was = new Float32Array(0); at = [0]; calm = []; kept = []
  paint(c, l, texts, k) {
    const { was, at: old, calm } = this, { width: w, height: h } = c.canvas, at = [], look = `${w} ${h} ${k} ${era}`, fresh = look !== this.look
    let changed = fresh, i = 0, n = 0
    for (; i < l.length; n++) {
      const size = span(l, i), j = old[n]
      let q = 0
      if (!fresh && old[n + 1] - j === size) while (q < size && l[i + q] === was[j + q]) q++
      if (q === size) calm[n]++; else { calm[n] = 0; changed = true }
      at.push(i); i += size
    }
    at.push(i)
    if (n !== old.length - 1) changed = true
    if (!changed) return
    this.look = look; this.at = at
    if (was.length < l.length) this.was = new Float32Array(l.length * 1.5 | 0)
    this.was.set(l)
    const kept = this.keep(l, texts, k, w, h, at, n)
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h)
    let done = 0
    for (const p of kept) {
      draw(c, l, texts, k, 0, 0, at[done], at[p.a])
      c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(p.picture, 0, 0)
      done = p.b
    }
    draw(c, l, texts, k, 0, 0, at[done], at[n])
  }
  /** Finds the longest runs of still steps. A clip and everything in it count as one.
      On a big canvas copying a picture costs more than drawing the shapes, so only small ones keep any. */
  keep(l, texts, k, w, h, at, n) {
    if (!globalThis.OffscreenCanvas || w * h > SMALL) return []
    let runs = [], a = 0
    for (let i = 0; i < n;) {
      let b = i, deep = 0, still = true
      do { const op = l[at[b]]; deep += op === 3 ? 1 : op === 4 ? -1 : 0; still &&= this.calm[b] >= CALM; b++ } while (deep && b < n)
      if (!still) { if (i - a >= FEW) runs.push({ a, b: i }); a = b }
      i = b
    }
    if (n - a >= FEW) runs.push({ a, b: n })
    runs = runs.sort((p, q) => q.b - q.a - p.b + p.a).slice(0, LAYERS).sort((p, q) => p.a - q.a).map(p => this.kept.find(q => q.a === p.a && q.b === p.b) ?? p)
    for (const p of this.kept) if (!runs.includes(p)) p.picture.close()
    for (const p of runs) if (!p.picture) {
      scratch ??= new OffscreenCanvas(1, 1).getContext('2d')
      scratch.canvas.width = w; scratch.canvas.height = h
      draw(scratch, l, texts, k, 0, 0, at[p.a], at[p.b])
      p.picture = scratch.canvas.transferToImageBitmap()
    }
    return this.kept = runs
  }
  /** Lets go of the pictures and starts again. */
  clear() { for (const p of this.kept) p.picture.close(); this.kept = []; this.look = '' }
}

const files = new Map(), playing = new Set()
const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)')
let last = 0
const tick = now => {
  const dt = Math.min((now - last) / 1000, .1)
  last = now
  for (const p of playing) p.step(dt)
  if (playing.size) requestAnimationFrame(tick)
}

/** <animablood-player src="scene.art" label="What it shows"></animablood-player> */
export class AnimaPlayer extends (globalThis.HTMLElement ?? class {}) {
  static observedAttributes = ['src']
  #canvas; #c; #painter = new Painter; #ptr; #sees; #size; #wait = []
  attributeChangedCallback(_, was, src) { if (src && src !== was) this.load(src) }
  connectedCallback() {
    if (!this.#canvas) {
      const root = this.attachShadow({ mode: 'open' })
      root.innerHTML = '<style>:host{display:block}canvas{display:block;width:100%;touch-action:manipulation}</style><canvas></canvas>'
      this.#canvas = root.lastChild
      this.#c = this.#canvas.getContext('2d')
      this.#canvas.addEventListener('contextrestored', () => { this.#painter.clear(); this.paint() })
      const spot = this.spot = e => { const r = this.#canvas.getBoundingClientRect(), k = this.art.w / r.width; return this.#ptr = [(e.clientX - r.left) * k, (e.clientY - r.top) * k] }
      this.#canvas.addEventListener('click', e => { if (this.inst) { this.e.tap(this.inst, ...spot(e), true); this.poke() } })
    }
    this.gone = new AbortController()
    addEventListener('pointermove', e => { if (this.inst && playing.has(this)) this.#canvas.style.cursor = this.e.tap(this.inst, ...this.spot(e), false) && e.composedPath()[0] === this.#canvas ? 'pointer' : '' }, { passive: true, signal: this.gone.signal })
    if (this.art && !this.inst) this.start()
    if (this.getAttribute('label')) { this.#canvas.role = 'img'; this.#canvas.ariaLabel = this.getAttribute('label') }
    this.#sees = new IntersectionObserver(([x]) => { this.seen = x.isIntersecting; this.play() })
    this.#sees.observe(this)
    this.#size = new ResizeObserver(() => this.paint())
    this.#size.observe(this)
  }
  disconnectedCallback() { this.#sees.disconnect(); this.#size.disconnect(); this.gone.abort(); this.#painter.clear(); playing.delete(this); if (this.inst) { this.e.drop(this.inst); this.inst = 0 } }
  start() {
    this.#painter.clear()
    if (this.inst) this.e.drop(this.inst)
    this.inst = this.e.create(this.art.id)
    this.now = 0
    this.#ptr = [this.art.w / 2, this.art.h / 2]
    this.#canvas.style.aspectRatio = this.art.w + '/' + this.art.h
    for (const [n, on] of this.#wait.splice(0)) this.set(n, on)
    this.poke()
    this.play()
  }
  /** Plays a file: an address, or its bytes. */
  async load(src) {
    try {
      const e = this.e = await engine()
      let f = files.get(src)
      if (!f) files.set(src, f = (typeof src === 'string' ? fetch(src).then(r => { if (!r.ok) throw new Error(`AnimaBlood: ${src} ${r.status}`); return r.arrayBuffer() }) : Promise.resolve(src)).then(b => { const art = open(b); art.id = e.load(art.words); art.w = art.words[1]; art.h = art.words[2]; return art }))
      const turn = this.turn = {}, art = await f
      if (turn !== this.turn) return
      this.art = art
      if (this.isConnected) this.start()
      this.dispatchEvent(new Event('load'))
    } catch (error) { files.delete(src); console.error(error); this.dispatchEvent(new ErrorEvent('error', { error })) }
  }
  play() {
    if (!this.seen || !this.inst || calm.matches || this.paused) return void playing.delete(this)
    if (!playing.size) { last = performance.now(); requestAnimationFrame(tick) }
    playing.add(this)
  }
  pause() { this.paused = true; this.play() }
  resume() { this.paused = false; this.play() }
  /** Turns an input on or off. */
  set(name, on) {
    if (!this.inst) return void this.#wait.push([name, on])
    const i = this.art.inputs.indexOf(name)
    if (i < 0) throw new Error(`AnimaBlood: no input called "${name}"`)
    this.e.set(this.inst, i, on)
    this.poke()
  }
  /** Fires a trigger. */
  fire(name) { this.set(name, true) }
  get state() { return this.art?.anims[this.now ?? 0] }
  // With reduced motion, skip straight to where the animation settles.
  poke() { if (calm.matches) for (let i = 0; i < 80; i++) this.now = this.e.step(this.inst, .1, ...this.#ptr); this.paint() }
  step(dt) {
    const was = this.now
    this.now = this.e.step(this.inst, dt, ...this.#ptr)
    if (was !== this.now) this.dispatchEvent(new CustomEvent('state', { detail: this.state }))
    this.paint()
  }
  paint() {
    if (!this.inst || !this.#canvas) return
    const c = this.#canvas, w = Math.round(this.clientWidth * Math.min(devicePixelRatio, 2)), h = Math.round(w * this.art.h / this.art.w)
    if (!w) return
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; this.#painter.clear() }
    this.#painter.paint(this.#c, this.e.list(this.inst), this.art.texts, w / this.art.w)
  }
}
globalThis.customElements?.get('animablood-player') ?? globalThis.customElements?.define('animablood-player', AnimaPlayer)
