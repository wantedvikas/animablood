const { engine, draw, font, say } = await import(URL.createObjectURL(new Blob([document.getElementById('player').textContent], { type: 'text/javascript' })))
const eng = await engine()
const $ = i => document.getElementById(i), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`)
const ICONS = { select: 'M5 3l13 8-6 1.5L9 19z', points: 'M4 18C6 8 12 6 20 6M2 16h4v4H2zM18 4h4v4h-4z', rect: 'M4 6h16v12H4z', oval: 'M12 5a8 7 0 100 14 8 7 0 000-14z', pen: 'M12 3l5 8-4 9h-2l-4-9zM12 3v9', pencil: 'M4 20c3-9 6-1 9-7s3-7 7-9', text: 'M5 6V4h14v2M12 4v16M9 20h6', limb: 'M5 20c-1-9 3-7 5-10s-1-6 5-7c5 0 5 5 2 5', hand: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3', play: 'M7 4l13 8-13 8z', pause: 'M8 5v14M16 5v14', first: 'M6 5v14M19 5L9 12l10 7z', undo: 'M8 5L4 9l4 4M4 9h10a5 5 0 010 10h-3', redo: 'M16 5l4 4-4 4M20 9H10a5 5 0 000 10h3', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 000-6z', shut: 'M3 3l18 18M5 7c-2 2-3 5-3 5s4 7 10 7c2 0 4-1 5-2M10 5c7-1 12 7 12 7l-2 3', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', layers: 'M12 3l9 5-9 5-9-5zM3 13l9 5 9-5', tune: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4', bin: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13', copy: 'M9 9h11v11H9zM5 15V4h11', group: 'M3 8V4h6l2 3h10v13H3z', up: 'M12 19V5M6 11l6-6 6 6', down: 'M12 5v14M6 13l6 6 6-6' }
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`
for (const [a, b] of [['openleft', 'layers'], ['openright', 'tune'], ['undo', 'undo'], ['redo', 'redo'], ['first', 'first'], ['out', 'minus'], ['in', 'plus']]) $(a).innerHTML = icon(b)

// ---- the file being edited
const PROPS = ['x', 'y', 'r', 'sx', 'sy', 'o', 'w', 'h', 'rad', 'fill', 'fill2', 'stroke', 'thick', 'from', 'to', 'gap', 'flow', 'curl', 'sway', 'phase', 'val']
const REST = { x: 0, y: 0, r: 0, sx: 1, sy: 1, o: 1, w: 0, h: 0, rad: 0, fill: -1, fill2: -1, stroke: -1, thick: 0, from: 0, to: 1, gap: 0, flow: 0, curl: 0, sway: 0, phase: 0, val: 0 }
const NAMES = { x: 'X', y: 'Y', r: 'Rotation', sx: 'Scale X', sy: 'Scale Y', o: 'Opacity', w: 'Width', h: 'Height', rad: 'Corners', fill: 'Colour', fill2: 'Second', stroke: 'Line', thick: 'Line width', from: 'Trim start', to: 'Trim end', gap: 'Dot gap', flow: 'Dot flow', curl: 'Curl', sway: 'Sway', phase: 'Ripple', val: 'Number' }
const KINDS = ['group', 'rect', 'oval', 'path', 'text', 'limb'], EASES = [['Linear', LINEAR], ['Smooth', SMOOTH], ['Quick', QUICK], ['Bouncy', BOUNCY]]
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches
const HOME = 'animablood-file'
let doc, past = [], next = []
let mode = 'animate', tool = 'select', sel = null, anim = 0, t = 0, playing = !calm, rate = 1, key = null, wire = 0, point = null, bones = true, open = new Set()
let view = { x: 0, y: 0, z: 1 }, ptr = [600, 375], drag = null, pen = null, slot = 0, inst = 0, flat = [], renaming = null
const layer = id => doc.layers.find(l => l.id === id), kids = id => doc.layers.filter(l => l.up === id)
const inside = (id, up) => { for (let l = layer(id); l; l = layer(l.up)) if (l.id === up) return true; return false }
const uid = () => 'l' + Math.random().toString(36).slice(2, 9)
const unique = (want, list) => { let n = want, i = 2; while (list.includes(n)) n = want.replace(/ \d+$/, '') + ' ' + i++; return n }

const pencil = document.createElement('canvas').getContext('2d')
const wide = (text, l) => { pencil.font = font(text, 100); return pencil.measureText(say(text, l.p.val ?? 0)).width * (l.p.h ?? 0) / 100 }

/** Turns the file into what the engine and the player read. */
function encode() {
  const order = [], walk = up => { for (const l of kids(up)) { order.push(l); walk(l.id) } }
  walk(null)
  const at = new Map(order.map((l, i) => [l.id, i])), texts = [], w = [1, doc.w, doc.h, order.length]
  for (const l of order) {
    const path = l.kind === 'path' ? l.path.flatMap(o => [+o.closed, o.pts.length, ...o.pts.flat()]) : []
    w.push(KINDS.indexOf(l.kind), l.up ? at.get(l.up) + 1 : 0, +l.vis, +!!l.clip, l.ax ?? .5, l.ay ?? .5, l.fx ?? 0, l.fy ?? 0, texts.length, l.side ?? 1, path.length, ...path)
    if (l.kind === 'text') texts.push(l.text)
    const p = { ...REST, ...l.p }
    if (l.kind === 'text') p.w = wide(l.text, l)
    for (const k of PROPS) w.push(p[k])
  }
  w.push(doc.anims.length)
  for (const a of doc.anims) {
    const list = Object.entries(a.tracks).map(([k, keys]) => [...k.split('.'), keys]).filter(([id, , keys]) => at.has(id) && keys.length)
    w.push(a.dur, +a.loop, list.length)
    for (const [id, p, keys] of list) { w.push(at.get(id), PROPS.indexOf(p), keys.length); for (const [time, v, e = SMOOTH] of keys) w.push(time, v, ...e) }
  }
  const input = n => doc.inputs.findIndex(i => i.name === n), state = n => doc.anims.findIndex(a => a.name === n)
  w.push(doc.inputs.length, ...doc.inputs.map(i => +i.trigger))
  const moves = doc.moves.filter(m => state(m.from) >= 0 && state(m.to) >= 0 && (m.when === 'end' || input(m.input) >= 0))
  w.push(moves.length)
  for (const m of moves) w.push(state(m.from) + 1, state(m.to), m.when === 'end' ? 0 : m.when === 'off' ? 2 : doc.inputs[input(m.input)].trigger ? 3 : 1, m.when === 'end' ? 0 : input(m.input), m.mix)
  const taps = doc.taps.filter(x => at.has(x.layer) && input(x.input) >= 0)
  w.push(taps.length, ...taps.flatMap(x => [at.get(x.layer), input(x.input)]))
  return { words: Float32Array.from(w), texts, order }
}
/** The .art file that websites play. */
function pack() {
  const { words, texts } = encode(), tail = new TextEncoder().encode(JSON.stringify({ name: doc.name, texts, anims: doc.anims.map(a => a.name), inputs: doc.inputs.map(i => i.name) }))
  const out = new Uint8Array(8 + words.byteLength + tail.length), v = new DataView(out.buffer)
  v.setUint32(0, 0x41525431); v.setUint32(4, words.length, true)
  out.set(new Uint8Array(words.buffer), 8); out.set(tail, 8 + words.byteLength)
  return out
}
let texts = [], keep = 0
/** Hands the edited file to the engine, which carries on from where it was. */
function sync() {
  const e = encode()
  slot = eng.load(e.words, slot); flat = e.order; texts = e.texts
  inst ||= eng.create(slot)
  clearTimeout(keep)
  keep = setTimeout(() => { try { localStorage.setItem(HOME, JSON.stringify(doc)) } catch { $('hint').textContent = 'This browser can’t keep your work. Use File, Save to disk.' } }, 400)
}
const save = () => { past.push(JSON.stringify(doc)); if (past.length > 80) past.shift(); next = []; buttons() }
const buttons = () => { $('undo').disabled = !past.length; $('redo').disabled = !next.length }
function settle() { if (!layer(sel)) sel = null; anim = Math.min(anim, doc.anims.length - 1); wire = Math.min(wire, Math.max(doc.moves.length - 1, 0)); key = null; point = null; pen = null; sync(); panels() }
const step = (a, b) => { if (!a.length) return; b.push(JSON.stringify(doc)); doc = JSON.parse(a.pop()); settle() }

/** Checks a file from disk before trusting it: names and numbers only, in the shapes we expect. */
function check(d) {
  const bad = m => { throw new Error(m) }, n = (v, d = 0) => Number.isFinite(v) ? v : d, s = (v, d) => typeof v === 'string' ? v.slice(0, 200) : d
  if (d?.v !== 1 || !Array.isArray(d.layers) || !Array.isArray(d.anims) || !d.anims.length) bad('This isn’t an AnimaBlood file.')
  const ease = e => Array.isArray(e) && e.length === 4 ? e.map(v => n(v)) : [...SMOOTH], ids = new Set()
  const layers = d.layers.map(l => {
    if (!KINDS.includes(l.kind) || !/^[\w-]+$/.test(l.id) || ids.has(l.id)) bad('A layer in this file is damaged.')
    ids.add(l.id)
    const o = { id: l.id, kind: l.kind, name: s(l.name, 'Layer'), up: l.up ?? null, vis: l.vis !== false, ax: n(l.ax, .5), ay: n(l.ay, .5), p: {} }
    for (const k of PROPS) if (Number.isFinite(l.p?.[k])) o.p[k] = l.p[k]
    if (l.clip) o.clip = true
    if (l.fx) o.fx = n(l.fx); if (l.fy) o.fy = n(l.fy)
    if (l.kind === 'limb') o.side = l.side < 0 ? -1 : 1
    if (l.kind === 'text') { const x = l.text ?? {}; o.text = { ...typeof x.t === 'string' ? { t: x.t.slice(0, 500) } : { pre: s(x.pre, ''), suf: s(x.suf, ''), dec: Math.min(6, Math.max(0, n(x.dec) | 0)) }, w: n(x.w, 400) } }
    if (l.kind === 'path') { o.path = (l.path ?? []).map(c => ({ closed: !!c.closed, pts: c.pts.map(q => [0, 1, 2, 3, 4, 5].map(i => n(q[i]))) })).filter(c => c.pts.length); if (!o.path.length) bad('A shape in this file is damaged.') }
    return o
  })
  for (const l of layers) { const seen = new Set(); for (let q = l; q; q = layers.find(x => x.id === q.up)) { if (seen.has(q.id)) bad('The groups in this file go in a circle.'); seen.add(q.id) } if (l.up !== null && !ids.has(l.up)) l.up = null }
  const anims = d.anims.map((a, i) => ({ name: s(a.name, 'Animation ' + (i + 1)), dur: Math.min(600, Math.max(.1, n(a.dur, 1))), loop: !!a.loop, tracks: Object.fromEntries(Object.entries(a.tracks ?? {}).filter(([k, v]) => ids.has(k.split('.')[0]) && PROPS.includes(k.split('.')[1]) && Array.isArray(v) && v.length).map(([k, v]) => [k, v.map(q => [n(q[0]), n(q[1]), ease(q[2])]).sort((x, y) => x[0] - y[0])])) }))
  const inputs = (d.inputs ?? []).map(i => ({ name: s(i.name, 'Input'), trigger: !!i.trigger }))
  return { v: 1, name: s(d.name, 'Untitled'), w: Math.min(8000, Math.max(16, n(d.w, 1200))), h: Math.min(8000, Math.max(16, n(d.h, 750))), layers, anims, inputs, moves: (d.moves ?? []).map(m => ({ from: s(m.from, ''), to: s(m.to, ''), when: ['end', 'on', 'off'].includes(m.when) ? m.when : 'end', input: s(m.input, ''), mix: Math.max(0, n(m.mix)) })), taps: (d.taps ?? []).map(x => ({ layer: s(x.layer, ''), input: s(x.input, '') })), spots: Object.fromEntries(anims.map((a, i) => [a.name, (d.spots?.[a.name] ?? [34 + i % 4 * 180, 20 + (i >> 2) * 70]).map(v => n(v))])) }
}
/** Shows another file. The one before stays one Undo away. */
function show(d, first) {
  const was = doc
  doc = d
  try { eng.drop(eng.create(eng.load(encode().words))) } catch (e) { doc = was; if (!was) throw e; throw new Error('This file is damaged, so nothing was changed.') }
  if (!first) { doc = was; save(); doc = d }
  open = new Set(kids(null).map(l => l.id)); sel = kids(null).findLast(l => l.kind === 'group')?.id ?? kids(null).at(-1)?.id ?? null
  anim = 0; t = 0; view = { x: 0, y: 0, z: 1 }; wire = 0; settle()
}

// ---- values
const props = () => { const p = eng.pose(inst); return id => { const i = flat.findIndex(l => l.id === id); return i < 0 ? null : Object.fromEntries(PROPS.map((k, j) => [k, p[i * PROPS.length + j]])) } }
const now = id => props()(id)
const track = (id, p) => doc.anims[anim].tracks[id + '.' + p]
const round = (v, n = 2) => +(+v).toFixed(n)
function setKey(id, p, v) {
  const list = doc.anims[anim].tracks[id + '.' + p] ??= [], time = round(Math.min(t, doc.anims[anim].dur))
  let j = list.findIndex(q => Math.abs(q[0] - time) < .02)
  if (j < 0) { list.push([time, v, [...SMOOTH]]); list.sort((a, b) => a[0] - b[0]); j = list.findIndex(q => q[0] === time) } else list[j][1] = v
  key = [id + '.' + p, j]
}
const LIMIT = { o: [0, 1], w: [0, 9999], h: [0, 9999], rad: [0, 9999], thick: [0, 999], from: [0, 1], to: [0, 1], gap: [0, 999] }
function set(id, p, v) {
  if (!Number.isFinite(v)) return
  if (LIMIT[p]) v = Math.min(LIMIT[p][1], Math.max(LIMIT[p][0], v))
  mode === 'animate' ? setKey(id, p, v) : layer(id).p[p] = v
}
const hex = n => '#' + Math.max(0, n).toString(16).padStart(6, '0')

// ---- layers
function remove(id) {
  const gone = new Set(doc.layers.filter(l => inside(l.id, id)).map(l => l.id))
  doc.layers = doc.layers.filter(l => !gone.has(l.id)); doc.taps = doc.taps.filter(x => !gone.has(x.layer))
  for (const a of doc.anims) for (const k in a.tracks) if (gone.has(k.split('.')[0])) delete a.tracks[k]
}
function twin(id) {
  const ids = new Map(doc.layers.filter(l => inside(l.id, id)).map(l => [l.id, uid()])), made = []
  for (const l of doc.layers) if (ids.has(l.id)) made.push({ ...structuredClone(l), id: ids.get(l.id), up: ids.get(l.up) ?? l.up, name: l.id === id ? l.name + ' copy' : l.name })
  made.find(l => l.id === ids.get(id)).p.x = (layer(id).p.x ?? 0) + 24
  doc.layers.splice(doc.layers.indexOf(layer(id)) + 1, 0, ...made)
  for (const a of doc.anims) for (const [k, v] of Object.entries(a.tracks)) { const [i, p] = k.split('.'); if (ids.has(i)) a.tracks[ids.get(i) + '.' + p] = structuredClone(v) }
  return ids.get(id)
}
const M = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]
const back = m => { const d = m[0] * m[3] - m[1] * m[2] || 1e-9; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d] }
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]]
/** Box, parent's transform and own transform, in artboard units. */
const frame = id => { const f = eng.frame(inst, flat.findIndex(l => l.id === id)); return { box: f.slice(0, 4), up: f.slice(4, 10), own: f.slice(10, 16) } }
/** Moves a layer to another group or place without it jumping on screen. */
function place(id, up, before) {
  const l = layer(id)
  if (up !== l.up) {
    eng.seek(inst, 9999, 0)
    const own = frame(id).own, m = mul(back(up ? frame(up).own : [1, 0, 0, 1, 0, 0]), own)
    Object.assign(l.p, { x: round(m[4]), y: round(m[5]), r: round(Math.atan2(m[1], m[0]) * 180 / Math.PI), sx: round(Math.hypot(m[0], m[1]), 3), sy: round((m[0] * m[3] - m[1] * m[2]) / (Math.hypot(m[0], m[1]) || 1), 3) })
    l.up = up
  }
  doc.layers.splice(doc.layers.indexOf(l), 1)
  before ? doc.layers.splice(doc.layers.indexOf(layer(before)), 0, l) : doc.layers.push(l)
}
function add(l) {
  save()
  const up = layer(sel)?.kind === 'group' ? sel : layer(sel)?.up ?? null, m = up ? back(frame(up).own) : [1, 0, 0, 1, 0, 0]
  const at = M(m, l.p.x, l.p.y), size = Math.hypot(m[0], m[1])
  Object.assign(l.p, { x: round(at[0]), y: round(at[1]), sx: round(size, 3), sy: round(size, 3), r: round((l.p.r ?? 0) + Math.atan2(m[1], m[0]) * 180 / Math.PI) })
  l = { id: uid(), up, vis: true, ax: .5, ay: .5, ...l, name: unique(l.name, doc.layers.map(q => q.name)) }
  doc.layers.push(l); if (up) open.add(up); sel = l.id; tool = 'select'; key = null; sync(); panels()
}

// ---- outlines
/** Reads an SVG path into points with handles. */
function outlines(d) {
  const q = d.match(/[a-z]|[-+]?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/gi) ?? [], out = []
  let i = 0, cmd = '', x = 0, y = 0, sx = 0, sy = 0, lx = 0, ly = 0, was = '', c = null
  // Arc flags may be stuck to the next number, as in "a1 1 0 01-2 0".
  const n = () => +q[i++], flag = () => { const s = q[i]; if (s.length > 1) { q[i] = s.slice(1); return +s[0] } i++; return +s }
  const start = () => { if (!c) out.push(c = { closed: false, pts: [[x, y, 0, 0, 0, 0]] }) }
  const to = (a, b, e, f, X, Y) => { start(); const p = c.pts.at(-1); p[4] = a - p[0]; p[5] = b - p[1]; c.pts.push([X, Y, e - X, f - Y, 0, 0]); x = X; y = Y }
  while (i < q.length) {
    if (/[a-z]/i.test(q[i])) cmd = q[i++]; else if (!cmd || /z/i.test(cmd)) break
    const r = cmd === cmd.toLowerCase(), u = cmd.toUpperCase(), ox = r ? x : 0, oy = r ? y : 0
    if (u === 'Z') { if (c) { const a = c.pts[0], b = c.pts.at(-1); if (c.pts.length > 1 && Math.hypot(a[0] - b[0], a[1] - b[1]) < .01) { a[2] = b[2]; a[3] = b[3]; c.pts.pop() } c.closed = true } x = sx; y = sy; c = null }
    else if (u === 'M') { x = ox + n(); y = oy + n(); sx = x; sy = y; c = null; start(); cmd = r ? 'l' : 'L' }
    else if (u === 'L') { const X = ox + n(), Y = oy + n(); to(x, y, X, Y, X, Y) }
    else if (u === 'H') { const X = ox + n(); to(x, y, X, y, X, y) }
    else if (u === 'V') { const Y = oy + n(); to(x, y, x, Y, x, Y) }
    else if (u === 'C' || u === 'S') { const a = u === 'S' ? /[CS]/.test(was) ? 2 * x - lx : x : ox + n(), b = u === 'S' ? /[CS]/.test(was) ? 2 * y - ly : y : oy + n(); lx = ox + n(); ly = oy + n(); to(a, b, lx, ly, ox + n(), oy + n()) }
    else if (u === 'Q' || u === 'T') { const a = u === 'T' ? /[QT]/.test(was) ? 2 * x - lx : x : ox + n(), b = u === 'T' ? /[QT]/.test(was) ? 2 * y - ly : y : oy + n(), X = ox + n(), Y = oy + n(); lx = a; ly = b; to(x + (a - x) * 2 / 3, y + (b - y) * 2 / 3, X + (a - X) * 2 / 3, Y + (b - Y) * 2 / 3, X, Y) }
    else if (u === 'A') arc(Math.abs(n()), Math.abs(n()), n(), flag(), flag(), ox + n(), oy + n())
    else break
    was = u
  }
  function arc(rx, ry, turn, big, sweep, X, Y) {
    if (!rx || !ry || (x === X && y === Y)) return to(x, y, X, Y, X, Y)
    const a = turn * Math.PI / 180, C = Math.cos(a), S = Math.sin(a), dx = (x - X) / 2, dy = (y - Y) / 2, px = C * dx + S * dy, py = -S * dx + C * dy
    const k = Math.sqrt(Math.max(1, px * px / rx / rx + py * py / ry / ry)); rx *= k; ry *= k
    const f = (big === sweep ? -1 : 1) * Math.sqrt(Math.max(0, (rx * rx * ry * ry - rx * rx * py * py - ry * ry * px * px) / (rx * rx * py * py + ry * ry * px * px))), ux = f * rx * py / ry, uy = -f * ry * px / rx
    const cx = C * ux - S * uy + (x + X) / 2, cy = S * ux + C * uy + (y + Y) / 2, s = Math.atan2((py - uy) / ry, (px - ux) / rx)
    let e = Math.atan2((-py - uy) / ry, (-px - ux) / rx) - s
    if (sweep && e < 0) e += 2 * Math.PI; if (!sweep && e > 0) e -= 2 * Math.PI
    const parts = Math.ceil(Math.abs(e) / 1.571), w = e / parts, h = 4 / 3 * Math.tan(w / 4), at = (u, v) => [cx + C * rx * u - S * ry * v, cy + S * rx * u + C * ry * v]
    for (let j = 0; j < parts; j++) { const p = s + w * j, z = p + w; to(...at(Math.cos(p) - h * Math.sin(p), Math.sin(p) + h * Math.cos(p)), ...at(Math.cos(z) + h * Math.sin(z), Math.sin(z) - h * Math.cos(z)), ...(j === parts - 1 ? [X, Y] : at(Math.cos(z), Math.sin(z)))) }
  }
  return out.filter(o => o.pts.length > 1)
}
globalThis.outlines = outlines
/** Puts a path's own zero at its middle, so it turns and grows around there. */
function middle(path) { const q = path.flatMap(o => o.pts), x = q.map(p => p[0]), y = q.map(p => p[1]), cx = (Math.min(...x) + Math.max(...x)) / 2, cy = (Math.min(...y) + Math.max(...y)) / 2; for (const p of q) { p[0] -= cx; p[1] -= cy } return [cx, cy] }
/** Smooths a hand-drawn line: fewer points, with handles along the direction of travel. */
function smooth(pts) {
  const few = pts.filter((p, i) => i === 0 || i === pts.length - 1)
  few.splice(1, 0, ...pts.slice(1, -1).filter((p => q => { if (Math.hypot(q[0] - p[0], q[1] - p[1]) < 16) return false; p = q; return true })(pts[0])))
  return few.map((p, i) => { const a = few[i - 1] ?? p, b = few[i + 1] ?? p, dx = (b[0] - a[0]) / 6, dy = (b[1] - a[1]) / 6; return [p[0], p[1], -dx, -dy, dx, dy] })
}
/** Reads SVG artwork. Only shapes and their look are taken; nothing in the file can run. */
function artwork(text) {
  const from = new DOMParser().parseFromString(text, 'image/svg+xml')
  if (from.querySelector('parsererror') || from.documentElement.localName !== 'svg') throw new Error('This isn’t an SVG file.')
  const NS = 'http://www.w3.org/2000/svg', TAGS = ['g', 'a', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon'], KEEP = ['id', 'class', 'd', 'x', 'y', 'width', 'height', 'rx', 'ry', 'cx', 'cy', 'r', 'x1', 'y1', 'x2', 'y2', 'points', 'transform', 'fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity', 'display', 'visibility']
  const LOOK = ['fill', 'stroke', 'stroke-width', 'opacity', 'fill-opacity', 'display', 'visibility'], css = []
  const copy = (e, to) => { for (const c of e.children) { if (c.localName === 'style') css.push(c.textContent.replace(/@import[^;]*;?|url\((?!["']?#)[^)]*\)/gi, '')); if (c.localName === 'defs') copyStyles(c); if (!TAGS.includes(c.localName)) continue; const n = document.createElementNS(NS, c.localName === 'a' ? 'g' : c.localName); for (const a of KEEP) if (c.hasAttribute(a)) n.setAttribute(a, c.getAttribute(a)); for (const s of LOOK) if (c.style?.getPropertyValue(s)) n.style.setProperty(s, c.style.getPropertyValue(s)); to.append(n); copy(c, n) } }
  const copyStyles = d => { for (const s of d.querySelectorAll('style')) css.push(s.textContent.replace(/@import[^;]*;?|url\((?!["']?#)[^)]*\)/gi, '')) }
  const host = document.createElement('div'); host.style.cssText = 'position:absolute;opacity:0;pointer-events:none;width:0;height:0;overflow:hidden'
  const root = host.attachShadow({ mode: 'closed' }), svg = document.createElementNS(NS, 'svg')
  copy(from.documentElement, svg)
  const sheet = document.createElement('style'); sheet.textContent = css.join('\n'); root.append(sheet, svg); document.body.append(host)
  try {
    const box = from.documentElement.getAttribute('viewBox')?.trim().split(/[\s,]+/).map(Number), vb = box?.length === 4 && box.every(Number.isFinite) && box[2] > 0 ? box : [0, 0, parseFloat(from.documentElement.getAttribute('width')) || 300, parseFloat(from.documentElement.getAttribute('height')) || 150]
    const k = Math.min(doc.w * .8 / vb[2], doc.h * .8 / vb[3]), fit = [k, 0, 0, k, doc.w / 2 - (vb[0] + vb[2] / 2) * k, doc.h / 2 - (vb[1] + vb[3] / 2) * k]
    const made = [], probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
    const colour = (c, ref) => { if (!c || c === 'none') return -1; if (c.startsWith('url')) { const id = c.match(/#([^"')]+)/)?.[1], s = id && from.getElementById(id)?.querySelector('stop'); c = s ? s.getAttribute('stop-color') || s.style?.stopColor || '#888' : '#888' } probe.clearRect(0, 0, 1, 1); probe.fillStyle = '#000'; probe.fillStyle = c; probe.fillRect(0, 0, 1, 1); const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data; return a ? r << 16 | g << 8 | b : -1 }
    const v = (e, a) => parseFloat(e.getAttribute(a)) || 0
    const shape = e => { const n = e.localName, x = v(e, 'x'), y = v(e, 'y'), w = v(e, 'width'), h = v(e, 'height')
      if (n === 'path') return e.getAttribute('d') ?? ''
      if (n === 'rect') { const r = Math.min(v(e, 'rx') || v(e, 'ry'), w / 2, h / 2); return r ? `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z` : `M${x} ${y}H${x + w}V${y + h}H${x}Z` }
      if (n === 'circle' || n === 'ellipse') { const cx = v(e, 'cx'), cy = v(e, 'cy'), rx = v(e, 'rx') || v(e, 'r'), ry = v(e, 'ry') || v(e, 'r'); return rx && ry ? `M${cx} ${cy - ry}A${rx} ${ry} 0 0 1 ${cx} ${cy + ry}A${rx} ${ry} 0 0 1 ${cx} ${cy - ry}Z` : '' }
      if (n === 'line') return `M${v(e, 'x1')} ${v(e, 'y1')}L${v(e, 'x2')} ${v(e, 'y2')}`
      const p = e.getAttribute('points') ?? ''; return p && 'M' + p + (n === 'polygon' ? 'Z' : '') }
    const walk = (e, up) => { for (const c of e.children) {
      const look = getComputedStyle(c); if (look.display === 'none') continue
      const id = uid(), name = c.id || { g: 'Group', path: 'Shape', rect: 'Rectangle', circle: 'Circle', ellipse: 'Ellipse', line: 'Line' }[c.localName] || 'Shape', o = +look.opacity
      if (c.localName === 'g') { const l = { id, kind: 'group', name, up, vis: true, ax: .5, ay: .5, p: { o } }; made.push(l); walk(c, id); const mine = made.filter(q => q.up === id); if (!mine.length) made.splice(made.indexOf(l), 1); else { const x = mine.reduce((s, q) => s + q.p.x, 0) / mine.length, y = mine.reduce((s, q) => s + q.p.y, 0) / mine.length; l.p.x = x; l.p.y = y; for (const q of mine) { q.p.x -= x; q.p.y -= y } } continue }
      const path = outlines(shape(c)); if (!path.length || look.visibility === 'hidden') continue
      const g = c.getCTM(), m = mul(fit, g ? [g.a, g.b, g.c, g.d, g.e, g.f] : [1, 0, 0, 1, 0, 0]), turn = (x, y) => [m[0] * x + m[2] * y, m[1] * x + m[3] * y]
      for (const q of path) for (const p of q.pts) [p[0], p[1], p[2], p[3], p[4], p[5]] = [...M(m, p[0], p[1]), ...turn(p[2], p[3]), ...turn(p[4], p[5])]
      const [x, y] = middle(path), stroke = colour(look.stroke), fo = parseFloat(look.fillOpacity)
      made.push({ id, kind: 'path', name, up, vis: true, ax: .5, ay: .5, path, p: { x, y, o: o * (stroke < 0 && Number.isFinite(fo) ? fo : 1), fill: c.localName === 'line' ? -1 : colour(look.fill), stroke, thick: stroke < 0 ? 0 : (parseFloat(look.strokeWidth) || 1) * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) } })
    } }
    walk(svg, null)
    if (!made.length) throw new Error('No shapes found in this SVG.')
    return made
  } finally { host.remove() }
}

// ---- the stage
const C = $('stage'), c = C.getContext('2d')
/** Artboard units to canvas pixels: scale, then where 0 0 lands. */
function lens() { const W = C.clientWidth, H = C.clientHeight, k = Math.min((W - 40) / doc.w, (H - 90) / doc.h) * view.z; return { k, x: W / 2 - (doc.w / 2 + view.x) * k, y: H / 2 - 4 - (doc.h / 2 + view.y) * k } }
const spot = e => { const r = C.getBoundingClientRect(), v = lens(); return [(e.clientX - r.left - v.x) / v.k, (e.clientY - r.top - v.y) / v.k] }
const joints = (l, p) => { const pts = [[0, 0]]; let x = 0, y = 0, d = 0; for (let i = 1; i <= 11; i++) { const u = i / 11; d += l.side * p.curl * (.35 + u * 1.25) + p.sway * Math.sin(2 * Math.PI * (p.phase - u * .8)) * u; x += Math.cos(d * Math.PI / 180) * p.w / 11; y += Math.sin(d * Math.PI / 180) * p.w / 11; pts.push([x, y]) } return pts }
function handles() {
  if (mode === 'interact' || !layer(sel) || !flat.includes(layer(sel)) || pen) return null
  const f = frame(sel), v = lens(), b = [f.box[0] * v.k + v.x, f.box[1] * v.k + v.y, f.box[2] * v.k + v.x, f.box[3] * v.k + v.y]
  return b[2] < b[0] ? null : { f, b, corners: [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]], turn: [(b[0] + b[2]) / 2, b[1] - 22] }
}
function paint() {
  const W = C.clientWidth, H = C.clientHeight, d = Math.min(devicePixelRatio, 2)
  if (C.width !== Math.round(W * d) || C.height !== Math.round(H * d)) { C.width = Math.round(W * d); C.height = Math.round(H * d) }
  const v = lens()
  c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H)
  c.fillStyle = '#b89f9c'; c.font = '13px Inter, system-ui, sans-serif'; c.textAlign = 'left'
  c.fillText(`Artboard, ${doc.w} × ${doc.h}`, Math.max(v.x, 8), v.y - 9)
  c.save(); c.beginPath(); c.rect(v.x, v.y, doc.w * v.k, doc.h * v.k); c.fillStyle = '#000'; c.fill(); c.clip()
  draw(c, eng.list(inst), texts, v.k * d, v.x * d, v.y * d)
  c.restore(); c.setTransform(d, 0, 0, d, 0, 0); c.setLineDash([])
  if (mode === 'interact') return
  const at = (m, x, y) => { const p = M(m, x, y); return [p[0] * v.k + v.x, p[1] * v.k + v.y] }
  if (bones && mode === 'animate') { const get = props(); for (const l of flat) if (l.kind === 'limb' && inside(l.id, sel)) { const pts = joints(l, get(l.id)).map(p => at(frame(l.id).own, ...p)); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); c.fillStyle = '#ffd23f'; pts.forEach((p, i) => { if (i % 2 === 0) { c.beginPath(); c.arc(...p, 3, 0, 7); c.fill() } }) } }
  const h = handles(), l = layer(sel)
  const knob = (x, y, on, round) => { c.beginPath(); round ? c.arc(x, y, 4.5, 0, 7) : c.rect(x - 4, y - 4, 8, 8); c.fillStyle = on ? '#fff' : '#c20f22'; c.fill(); c.strokeStyle = on ? '#c20f22' : '#fff'; c.lineWidth = 1.5; c.stroke() }
  if (h && tool === 'points' && l.kind === 'path') {
    l.path.forEach((o, a) => o.pts.forEach((p, b) => { const q = at(h.f.own, p[0], p[1]), on = point?.[0] === a && point[1] === b; if (on) for (const i of [2, 4]) { const e = at(h.f.own, p[0] + p[i], p[1] + p[i + 1]); c.strokeStyle = '#ffb0ac'; c.lineWidth = 1; c.beginPath(); c.moveTo(...q); c.lineTo(...e); c.stroke(); knob(...e, true, true) } knob(...q, on) }))
  } else if (h) {
    c.strokeStyle = '#000a'; c.lineWidth = 3; c.strokeRect(h.b[0], h.b[1], h.b[2] - h.b[0], h.b[3] - h.b[1]); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.strokeRect(h.b[0], h.b[1], h.b[2] - h.b[0], h.b[3] - h.b[1])
    c.beginPath(); c.moveTo(h.turn[0], h.b[1]); c.lineTo(...h.turn); c.stroke()
    for (const p of h.corners) knob(...p); knob(...h.turn, false, true)
  }
  const ghost = pen ?? drag?.ghost
  if (ghost) {
    c.save(); c.translate(v.x, v.y); c.scale(v.k, v.k); c.beginPath()
    if (ghost.pts) { ghost.pts.forEach((p, i) => { const q = ghost.pts[i - 1]; i ? c.bezierCurveTo(q[0] + q[4], q[1] + q[5], p[0] + p[2], p[1] + p[3], p[0], p[1]) : c.moveTo(p[0], p[1]) }); if (pen) c.lineTo(...ptr) }
    else if (ghost.oval) c.ellipse(ghost.x, ghost.y, ghost.w / 2, ghost.h / 2, 0, 0, 7); else if (ghost.line) { c.moveTo(...ghost.line[0]); c.lineTo(...ghost.line[1]) } else c.rect(ghost.x - ghost.w / 2, ghost.y - ghost.h / 2, ghost.w, ghost.h)
    c.restore(); c.strokeStyle = '#ff4757'; c.lineWidth = 2; c.stroke()
    if (pen) pen.pts.forEach(p => knob(p[0] * v.k + v.x, p[1] * v.k + v.y, true))
  }
}

// ---- panels
const press = (id, list, cur) => $(id).innerHTML = list.map(([v, n]) => `<button data-v="${v}" aria-pressed="${v === cur}" ${id === 'tools' ? `aria-label="${n}" title="${n}"` : ''}>${id === 'tools' ? icon(v) : n}</button>`).join('')
const HINTS = { select: 'Drag to move. Corners resize, the round handle turns.', rect: 'Drag to draw a rectangle.', oval: 'Drag to draw an ellipse.', pen: 'Click to add points, drag for curves. Click the first point to close, or press Enter.', pencil: 'Draw a line freehand.', text: 'Click where the text starts.', limb: 'Drag from the shoulder to the tip. A limb can curl, sway and ripple.', points: 'Drag a point or its handles. Double-click a point to switch between corner and curve.', hand: 'Drag to look around.' }
function panels() {
  press('modes', [['design', 'Design'], ['animate', 'Animate'], ['interact', 'Interact']], mode)
  press('tools', mode === 'interact' ? [['select', 'Try it'], ['hand', 'Look around']] : [['select', 'Select (V)'], ['points', 'Edit points (A)'], ['rect', 'Rectangle (R)'], ['oval', 'Ellipse (O)'], ['pen', 'Pen (P)'], ['pencil', 'Pencil (N)'], ['text', 'Text (T)'], ['limb', 'Limb (L)'], ['hand', 'Look around (H)']], tool)
  press('speed', [[.25, '¼×'], [.5, '½×'], [1, '1×'], [2, '2×']], rate)
  const a = doc.anims[anim]
  $('play').innerHTML = icon(playing ? 'pause' : 'play'); $('which').textContent = mode === 'design' ? '' : a.name
  $('animopts').innerHTML = mode === 'animate' ? `<label>Length <input type="number" id="dur" min=".1" max="600" step=".1" value="${a.dur}"></label><label><input type="checkbox" id="loop" ${a.loop ? 'checked' : ''}> Loop</label>` : ''
  $('hint').textContent = mode === 'interact' ? 'This is the finished result. Move over it and tap it.' : tool !== 'select' ? HINTS[tool] : mode === 'design' ? HINTS.select : 'Changes here become keyframes at the playhead.'
  if (document.activeElement !== $('docname')) $('docname').value = doc.name
  leftPanel(); rightPanel()
  $('tracks').hidden = mode === 'interact'; $('graph').hidden = mode !== 'interact'
  mode === 'interact' ? graph() : tracks(); buttons()
}
function leftPanel() {
  const top = $('left').firstElementChild?.scrollTop, rows = (up, deep) => kids(up).reverse().map(l => { const has = kids(l.id).length, f = l.p.fill ?? -1, s = l.p.stroke ?? -1
    return `<div class="row ${sel === l.id ? 'on' : ''} ${l.vis ? '' : 'off'}" style="padding-left:${deep * 12}px" data-row="${l.id}" draggable="${renaming !== l.id}">${has ? `<button class="fold" data-fold="${l.id}" aria-label="${open.has(l.id) ? 'Close' : 'Open'} ${esc(l.name)}" aria-expanded="${open.has(l.id)}">${open.has(l.id) ? '▾' : '▸'}</button>` : '<span class="fold"></span>'}${renaming === l.id ? `<input id="rename" value="${esc(l.name)}" aria-label="Layer name">` : `<button class="name" data-sel="${l.id}">${l.kind === 'group' ? '' : `<span class="dot" style="background:${hex(f >= 0 ? f : s)}"></span>`}${esc(l.name)}</button><button class="icon" data-vis="${l.id}" aria-label="${l.vis ? 'Hide' : 'Show'} ${esc(l.name)}">${icon(l.vis ? 'eye' : 'shut')}</button>`}</div>${has && open.has(l.id) ? rows(l.id, deep + 1) : ''}` }).join('')
  const act = (n, i, label, off) => `<button class="icon" data-do="${n}" aria-label="${label}" title="${label}" ${off ? 'disabled' : ''}>${icon(i)}</button>`
  $('left').innerHTML = `<section><h2>Layers<span class="acts">${act('forward', 'up', 'Bring forward (])', !sel)}${act('backward', 'down', 'Send back ([)', !sel)}${act('group', 'group', 'Put in a group (⌘G)', !sel)}${act('twin', 'copy', 'Duplicate (⌘D)', !sel)}${act('del', 'bin', 'Delete layer', !sel)}</span></h2>${rows(null, 0) || '<p class="note">Pick a tool and draw, or import an SVG from the File menu.</p>'}</section>
  <section><h2>Animations<span class="acts">${act('addanim', 'plus', 'New animation')}${act('twinanim', 'copy', 'Duplicate animation')}${act('delanim', 'bin', 'Delete animation', doc.anims.length < 2)}</span></h2>${doc.anims.map((a, i) => `<div class="row ${i === anim ? 'on' : ''}">${renaming === i ? `<input id="rename" value="${esc(a.name)}" aria-label="Animation name">` : `<button class="name" data-anim="${i}">${esc(a.name)}</button><small>${round(a.dur, 1)} s</small>`}</div>`).join('')}</section>`
  if (top) $('left').firstElementChild.scrollTop = top
  if (renaming !== null) { $('rename')?.focus(); $('rename')?.select() }
}
const field = (id, p, st = 1) => { const tr = mode === 'animate' && track(id, p), on = tr && tr.some(q => Math.abs(q[0] - t) < .02); return `<div class="field ${mode === 'animate' ? 'keyable' : ''}">${mode === 'animate' ? `<button class="kf ${tr ? 'has' : ''} ${on ? 'now' : ''}" data-kf="${p}" aria-label="${on ? 'Remove' : 'Add'} a ${NAMES[p]} keyframe"></button>` : ''}<label for="p-${p}">${NAMES[p]}</label><input id="p-${p}" type="number" step="${st}" data-p="${p}"></div>` }
const ink = (id, p, can = true) => { const v = now(id)?.[p] ?? -1, tr = mode === 'animate' && track(id, p), on = tr && tr.some(q => Math.abs(q[0] - t) < .02); return `<div class="field ${v < 0 ? 'none' : ''} ${mode === 'animate' ? 'keyable' : ''}">${mode === 'animate' ? `<button class="kf ${tr ? 'has' : ''} ${on ? 'now' : ''}" data-kf="${p}" aria-label="${on ? 'Remove' : 'Add'} a ${NAMES[p]} keyframe"></button>` : ''}<label for="p-${p}">${NAMES[p]}</label>${v < 0 ? `<button class="icon" data-ink="${p}" aria-label="Add ${NAMES[p]}">${icon('plus')}</button>` : `<input type="color" id="p-${p}" data-c="${p}" value="${hex(v)}">${can ? `<button class="icon" data-noink="${p}" aria-label="Remove ${NAMES[p]}">${icon('minus')}</button>` : ''}`}</div>` }
const pick = (id, label, list, cur) => `<div class="field wide"><label for="${id}">${label}</label><select id="${id}">${list.map(([v, n]) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></div>`
function rightPanel() {
  const l = layer(sel)
  let k = ''
  if (mode === 'interact') {
    const w = doc.moves[wire], states = doc.anims.map(a => [a.name, a.name])
    k = `<section><h2>Inputs<span class="acts"><button data-do="addswitch">+ Switch</button><button data-do="addtrigger">+ Trigger</button></span></h2><div class="inputs">${doc.inputs.map((n, i) => `<div class="field"><input type="text" data-input="${i}" value="${esc(n.name)}" aria-label="Input name" maxlength="40">${n.trigger ? `<button class="main" style="min-height:26px" data-fire="${i}">Fire</button>` : `<button class="switch" role="switch" data-flip="${i}" aria-label="${esc(n.name)}" aria-checked="${eng.get(inst, i)}"></button>`}<button class="icon" data-delinput="${i}" aria-label="Delete ${esc(n.name)}">${icon('bin')}</button></div>`).join('') || '<p class="note" style="margin:0">Add a switch or a trigger that your app or a tap can use.</p>'}</div></section>
    <section><h2>Transition${w ? `<button class="icon" data-do="delwire" aria-label="Delete transition">${icon('bin')}</button>` : ''}</h2>${w ? `<div class="grid">${pick('mfrom', 'From', states, w.from)}${pick('mto', 'To', states, w.to)}${pick('mwhen', 'Starts', [['end|', 'When it ends'], ...doc.inputs.flatMap(n => n.trigger ? [['on|' + n.name, n.name + ' fires']] : [['on|' + n.name, n.name + ' is on'], ['off|' + n.name, n.name + ' is off']])], w.when === 'end' ? 'end|' : w.when + '|' + w.input)}<div class="field wide"><label for="mix">Blend</label><input type="range" id="mix" min="0" max="2" step=".01" value="${w.mix}"><output id="mixv">${w.mix.toFixed(2)} s</output></div></div><p class="note">Tap an arrow below to change another one. Drag the dot on a box to another box to add one.</p>` : '<p class="note" style="margin:0">Drag the dot on a box below to another box.</p>'}</section>`
  } else if (!l) k = `<section><h2>Artboard</h2><div class="grid"><div class="field"><label for="bw">Width</label><input type="number" id="bw" min="16" max="8000" value="${doc.w}"></div><div class="field"><label for="bh">Height</label><input type="number" id="bh" min="16" max="8000" value="${doc.h}"></div></div><p class="note">Select a layer to change it.</p></section>`
  else {
    const f = (...a) => field(sel, ...a), shape = ['rect', 'oval', 'path', 'limb'].includes(l.kind), v = now(sel) ?? { ...REST, ...l.p }
    k = `<section><h2>${esc(l.name)}</h2><div class="grid">${f('x')}${f('y')}${f('r')}${f('o', .05)}${f('sx', .05)}${f('sy', .05)}${l.kind === 'rect' || l.kind === 'oval' ? f('w') + f('h') : ''}${l.kind === 'rect' ? f('rad') : ''}</div></section>`
    if (l.kind === 'text') { const num = l.text.t === undefined; k += `<section><h2>Text</h2><div class="grid">${pick('tkind', 'Shows', [['words', 'Words'], ['number', 'A number that can count']], num ? 'number' : 'words')}${num ? `${f('val')}<div class="field"><label for="tdec">Decimals</label><input type="number" id="tdec" min="0" max="6" value="${l.text.dec ?? 0}"></div><div class="field"><label for="tpre">Before</label><input type="text" id="tpre" value="${esc(l.text.pre ?? '')}" maxlength="20"></div><div class="field"><label for="tsuf">After</label><input type="text" id="tsuf" value="${esc(l.text.suf ?? '')}" maxlength="20"></div>` : `<div class="field wide"><label for="twords">Words</label><input type="text" id="twords" value="${esc(l.text.t)}" maxlength="500"></div>`}${f('h').replace('>Height<', '>Size<')}${ink(sel, 'fill', false)}${pick('tw', 'Weight', [['400', 'Regular'], ['500', 'Medium'], ['600', 'Semibold'], ['700', 'Bold']], String(l.text.w ?? 400))}${pick('talign', 'Align', [['0', 'Left'], ['0.5', 'Centre'], ['1', 'Right']], String(l.ax))}</div></section>` }
    if (shape) k += `<section><h2>Fill and line</h2><div class="grid">${ink(sel, 'fill')}${v.fill >= 0 ? ink(sel, 'fill2') : ''}${ink(sel, 'stroke')}${v.stroke >= 0 && l.kind !== 'limb' ? f('thick', .5) + f('from', .01) + f('to', .01) + f('gap') + (v.gap > 0 || track(sel, 'flow') ? f('flow', .1) : '') : ''}</div>${l.kind === 'limb' ? '<p class="note">The line colour draws the suckers.</p>' : ''}</section>`
    if (l.kind === 'limb') k += `<section><h2>Limb</h2><div class="grid">${f('w').replace('>Width<', '>Length<')}${f('h').replace('>Height<', '>Width<')}${f('curl', .5)}${f('sway', .5)}${f('phase', .05)}</div><div style="margin-top:8px"><button data-do="flip">Curl the other way</button></div></section>`
    k += `<section><h2>Behaviour</h2><div class="grid">${pick('tap', 'On tap', [['', 'Nothing'], ...doc.inputs.map(i => [i.name, (i.trigger ? 'Fire ' : 'Switch ') + i.name])], doc.taps.find(x => x.layer === sel)?.input ?? '')}<div class="field"><label for="fx">Follow X</label><input type="number" id="fx" value="${l.fx ?? 0}"></div><div class="field"><label for="fy">Follow Y</label><input type="number" id="fy" value="${l.fy ?? 0}"></div>${shape ? `<div class="field wide"><span>Hide what’s outside this shape</span><button class="switch" role="switch" data-do="clip" aria-label="Hide what’s outside this shape" aria-checked="${!!l.clip}"></button></div>` : ''}</div><p class="note">Follow is how far it moves toward the pointer.</p></section>`
    if (mode === 'animate') { const list = key && doc.anims[anim].tracks[key[0]], q = list?.[key[1]], last = q && key[1] === list.length - 1; k += `<section><h2>Easing${q ? `<button class="icon" data-do="delkey" aria-label="Delete keyframe">${icon('bin')}</button>` : ''}</h2>${q && !last ? `<svg id="curve" viewBox="-20 -45 240 192" aria-label="Easing curve. Drag the round handles."></svg><div class="chips">${EASES.map(([n, e]) => `<button data-ease="${e}">${n}</button>`).join('')}</div>` : `<p class="note" style="margin:0">${q ? 'This is the last keyframe, so nothing follows it.' : 'Tap a diamond in the timeline to shape how it moves to the next one.'}</p>`}</section>` }
  }
  const top = $('right').scrollTop; $('right').innerHTML = k; $('right').scrollTop = top; curve(); numbers()
}
/** Keeps the number boxes on the current moment, except the one being typed in. */
function numbers() { const v = mode !== 'interact' && layer(sel) && now(sel); if (v) for (const i of document.querySelectorAll('#right [data-p]')) if (i !== document.activeElement) { const n = String(round(v[i.dataset.p])); if (i.value !== n) i.value = n } }
function curve() {
  const s = $('curve'); if (!s) return
  const e = doc.anims[anim].tracks[key[0]][key[1]][2], X = v => v * 200, Y = v => 100 - v * 100
  s.innerHTML = `<path d="M0 100H200M0 0H200" stroke="var(--line)" stroke-width="1.5"/><path d="M0 100L${X(e[0])} ${Y(e[1])}M200 0L${X(e[2])} ${Y(e[3])}" stroke="var(--dim)" stroke-width="1.5"/><path d="M0 100C${X(e[0])} ${Y(e[1])} ${X(e[2])} ${Y(e[3])} 200 0" fill="none" stroke="var(--hot)" stroke-width="4" stroke-linecap="round"/>${[0, 2].map(i => `<circle data-h="${i}" cx="${X(e[i])}" cy="${Y(e[i + 1])}" r="9" fill="var(--panel)" stroke="var(--hot)" stroke-width="3" style="cursor:grab"/>`).join('')}`
}
/** The selected layer's tracks come first, then the rest in layer order. */
function tracks() {
  const a = doc.anims[anim], top = $('tracks').scrollTop, unit = a.dur > 20 ? 5 : a.dur > 8 ? 2 : a.dur > 3 ? 1 : .5, n = Math.floor(a.dur / unit + .001), place = id => { const i = flat.findIndex(l => l.id === id); return id === sel ? -1e6 : (sel && inside(id, sel) ? 0 : 1e5) - i }
  const list = Object.entries(a.tracks).filter(([k]) => layer(k.split('.')[0])).sort((p, q) => place(p[0].split('.')[0]) - place(q[0].split('.')[0]))
  $('tracks').innerHTML = `<div id="head"></div><div class="track" id="ruler"><button disabled style="opacity:1;font-weight:600">${list.length} ${list.length === 1 ? 'track' : 'tracks'}</button><div class="lane">${Array.from({ length: n + 1 }, (_, i) => `<span style="left:${i * unit / a.dur * 100}%">${round(i * unit, 1)}s</span>`).join('')}</div></div>` + list.map(([k, v]) => { const [i, p] = k.split('.'), l = layer(i); return `<div class="track ${i === sel ? 'on' : ''}"><button data-sel="${i}">${esc(l.name)} · ${NAMES[p]}</button><div class="lane">${v.length > 1 ? `<u data-a="${v[0][0]}" data-b="${v.at(-1)[0]}" style="left:${v[0][0] / a.dur * 100}%;right:${100 - v.at(-1)[0] / a.dur * 100}%"></u>` : ''}${v.map((q, j) => `<button class="key ${key?.[0] === k && key[1] === j ? 'on' : ''}" data-key="${k}" data-j="${j}" style="left:${q[0] / a.dur * 100}%" aria-label="${NAMES[p]} ${round(q[1])} at ${q[0].toFixed(2)} seconds"></button>`).join('')}</div></div>` }).join('') + (list.length ? '' : `<p class="empty">${mode === 'design' ? 'Open Animate to add movement.' : 'No movement yet. Go to a moment on the ruler, then move or change a layer. Each change becomes a keyframe.'}</p>`)
  $('head').style.height = (list.length + 1) * 28 + 'px'; $('tracks').scrollTop = top
}
function graph(line = '') {
  const at = n => [doc.spots[n][0] + 56, doc.spots[n][1] + 21], label = m => m.when === 'end' ? 'at end' : doc.inputs.find(i => i.name === m.input)?.trigger ? m.input : `${m.input} ${m.when}`
  $('graph').innerHTML = `<svg aria-hidden="true"><defs><marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" style="fill:var(--ink);stroke:none"/></marker></defs>${doc.moves.map((m, i) => { if (!doc.spots[m.from] || !doc.spots[m.to]) return ''; const a = at(m.from), b = at(m.to), h = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / h, uy = (b[1] - a[1]) / h, nx = -uy * 13, ny = ux * 13, cut = Math.min(66 / Math.max(Math.abs(ux), .01), 27 / Math.max(Math.abs(uy), .01)), d = `M${a[0] + ux * cut + nx} ${a[1] + uy * cut + ny}L${b[0] - ux * cut + nx} ${b[1] - uy * cut + ny}`; return `<path d="${d}" class="${i === wire ? 'on' : ''}" marker-end="url(#ar)"/><path d="${d}" class="wire" data-wire="${i}"/><text x="${a[0] * .42 + b[0] * .58 + nx * 1.9}" y="${a[1] * .42 + b[1] * .58 + ny * 1.9 + 4}">${esc(label(m))}</text>` }).join('')}${line}</svg>${doc.anims.map((a, i) => `<button class="node ${i === anim ? 'live' : ''}" data-node="${i}" style="left:${doc.spots[a.name][0]}px;top:${doc.spots[a.name][1]}px">${esc(a.name)}<i></i><b data-link="${i}" title="Drag to another box"></b></button>`).join('')}`
}

// ---- commands
const dropKey = () => { if (!key) return; save(); const tr = doc.anims[anim].tracks; tr[key[0]].splice(key[1], 1); if (!tr[key[0]].length) delete tr[key[0]]; key = null; sync(); panels() }
const changed = f => { save(); f(); sync(); panels() }
const shift = by => changed(() => { const l = layer(sel), row = kids(l.up), j = row.indexOf(l) + by; if (j < 0 || j >= row.length) return; const a = doc.layers.indexOf(l), b = doc.layers.indexOf(row[j]); doc.layers[a] = row[j]; doc.layers[b] = l })
const file = (kind, take) => { const p = $('pick'); p.accept = kind; p.value = ''; p.onchange = async () => { const f = p.files[0]; if (!f) return; try { take(await f.text(), f.name) } catch (e) { $('hint').textContent = e instanceof SyntaxError ? 'This isn’t an AnimaBlood file.' : e.message } }; p.click() }
const give = (data, name, type) => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000) }
const slug = () => doc.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'animation'
function finishPen(closed) { const p = pen; pen = null; if (p && p.pts.length > 1) { const path = [{ closed, pts: p.pts }], [x, y] = middle(path); add({ kind: 'path', name: 'Shape', path, p: { x, y, ...closed ? { fill: 0xd4152a } : { stroke: 0xff4757, thick: 8 } } }) } else panels() }
/** A free place for a new box in the state graph. */
const gapFor = () => { for (const y of [80, 14, 146]) for (const x of [34, 220, 406, 592]) if (!Object.values(doc.spots).some(s => Math.abs(s[0] - x) < 130 && Math.abs(s[1] - y) < 50)) return [x, y]; return [320, 110] }
const DO = {
  new: () => show(blank()), dash: () => show(dashboard()), octo: () => show(octopus()),
  open: () => file('.anima,application/json', s => show(check(JSON.parse(s)))), savefile: () => give(JSON.stringify(doc), slug() + '.anima', 'application/json'),
  svg: () => file('.svg,image/svg+xml', (s, n) => { const made = artwork(s); save(); const id = uid(); doc.layers.push({ id, kind: 'group', name: n.replace(/\.svg$/i, ''), up: null, vis: true, ax: .5, ay: .5, p: { x: doc.w / 2, y: doc.h / 2 } }); for (const l of made) if (!l.up) { l.up = id; l.p.x -= doc.w / 2; l.p.y -= doc.h / 2 } doc.layers.push(...made); sel = id; open.add(id); sync(); panels() }),
  forward: () => shift(1), backward: () => shift(-1), del: () => sel && changed(() => { const up = layer(sel).up; remove(sel); sel = up; key = null }), twin: () => sel && changed(() => { sel = twin(sel) }),
  group: () => sel && changed(() => { const l = layer(sel), id = uid(), i = doc.layers.indexOf(l), x = l.p.x ?? 0, y = l.p.y ?? 0; doc.layers.splice(i, 0, { id, kind: 'group', name: unique('Group', doc.layers.map(q => q.name)), up: l.up, vis: true, ax: .5, ay: .5, p: { x, y } }); l.up = id; l.p.x = 0; l.p.y = 0; for (const a of doc.anims) for (const [p, v] of [['x', x], ['y', y]]) for (const q of a.tracks[l.id + '.' + p] ?? []) q[1] -= v; open.add(id); sel = id }),
  addanim: () => changed(() => { const name = unique('Animation 1', doc.anims.map(a => a.name)), n = doc.anims.length; doc.anims.push({ name, dur: 2, loop: true, tracks: {} }); doc.spots[name] = gapFor(); anim = n; t = 0; key = null }),
  twinanim: () => changed(() => { const a = structuredClone(doc.anims[anim]); a.name = unique(a.name + ' copy', doc.anims.map(q => q.name)); doc.anims.push(a); doc.spots[a.name] = gapFor(); anim = doc.anims.length - 1; key = null }),
  delanim: () => doc.anims.length > 1 && changed(() => { const [a] = doc.anims.splice(anim, 1); doc.moves = doc.moves.filter(m => m.from !== a.name && m.to !== a.name); delete doc.spots[a.name]; anim = Math.max(0, anim - 1); t = 0; key = null; wire = 0 }),
  addswitch: () => changed(() => doc.inputs.push({ name: unique('Switch', doc.inputs.map(i => i.name)), trigger: false })), addtrigger: () => changed(() => doc.inputs.push({ name: unique('Trigger', doc.inputs.map(i => i.name)), trigger: true })),
  delwire: () => changed(() => { doc.moves.splice(wire, 1); wire = 0 }), delkey: dropKey, flip: () => changed(() => { layer(sel).side *= -1 }), clip: () => changed(() => { layer(sel).clip = !layer(sel).clip }),
}
const zoom = (k, p) => { const z = Math.min(12, Math.max(.2, view.z * k)); if (p) { view.x += (p[0] - doc.w / 2 - view.x) * (1 - view.z / z); view.y += (p[1] - doc.h / 2 - view.y) * (1 - view.z / z) } view.z = z }
document.addEventListener('click', e => {
  const b = e.target.closest('button,[data-wire]')
  if (!b) { if (!e.target.closest('aside')) for (const a of document.querySelectorAll('aside')) a.classList.remove('open'); return }
  const d = b.dataset, g = b.parentNode.id
  if (g === 'modes') { mode = d.v; if (tool !== 'hand') tool = 'select'; key = null; pen = null; if (mode === 'interact') { anim = 0; t = 0; playing = true; eng.seek(inst, 0, 0) } panels() }
  else if (g === 'tools') { tool = d.v; pen = null; point = null; panels() }
  else if (g === 'speed') { rate = +d.v; panels() }
  else if (g === 'kinds') kind(d.v)
  else if (d.do) { if (b.closest('[popover]')) $('filemenu').hidePopover(); DO[d.do]() }
  else if (d.fold) { open.has(d.fold) ? open.delete(d.fold) : open.add(d.fold); leftPanel() }
  else if (d.sel) { sel = d.sel; key = null; point = null; panels() }
  else if (d.vis) changed(() => { const l = layer(d.vis); l.vis = !l.vis })
  else if (d.anim) { anim = +d.anim; t = 0; key = null; if (mode === 'design') mode = 'animate'; if (mode === 'interact') eng.seek(inst, anim, 0); panels() }
  else if (d.kf) changed(() => { const list = track(sel, d.kf), j = list?.findIndex(q => Math.abs(q[0] - t) < .02) ?? -1; if (j >= 0) { list.splice(j, 1); if (!list.length) delete doc.anims[anim].tracks[sel + '.' + d.kf]; key = null } else setKey(sel, d.kf, now(sel)[d.kf]) })
  else if (d.ink) changed(() => { if (d.ink === 'stroke' && layer(sel).kind !== 'limb' && !(now(sel).thick > 0)) layer(sel).p.thick = 4; layer(sel).p[d.ink] = d.ink === 'fill2' ? 0x4a0a12 : 0xd4152a })
  else if (d.noink) changed(() => { layer(sel).p[d.noink] = -1; for (const a of doc.anims) delete a.tracks[sel + '.' + d.noink] })
  else if (d.ease) changed(() => { doc.anims[anim].tracks[key[0]][key[1]][2] = d.ease.split(',').map(Number) })
  else if (d.wire) { wire = +d.wire; panels() }
  else if (d.fire) eng.set(inst, +d.fire, true)
  else if (d.flip) { eng.set(inst, +d.flip, !eng.get(inst, +d.flip)); rightPanel() }
  else if (d.delinput) changed(() => { const [i] = doc.inputs.splice(+d.delinput, 1); doc.moves = doc.moves.filter(m => m.when === 'end' || m.input !== i.name); doc.taps = doc.taps.filter(x => x.input !== i.name); wire = 0 })
  else ({ undo: () => step(past, next), redo: () => step(next, past), play: () => { playing = !playing; panels() }, first: () => { t = 0; if (mode === 'interact') eng.seek(inst, anim, 0) }, in: () => zoom(1.25), out: () => zoom(.8), fit: () => { view = { x: 0, y: 0, z: 1 } }, openleft: () => { $('left').classList.toggle('open'); $('right').classList.remove('open') }, openright: () => { $('right').classList.toggle('open'); $('left').classList.remove('open') }, export: () => { kind('site'); $('out-dialog').showModal() }, done: () => $('out-dialog').close(), make, copy: async () => { try { await navigator.clipboard.writeText($('code').textContent); $('copy').textContent = 'Copied' } catch { $('copy').textContent = 'Select and copy it' } } }[b.id] ?? (() => {}))()
})
$('left').addEventListener('dblclick', e => { const r = e.target.closest('[data-sel],[data-anim]'); if (r) { renaming = r.dataset.sel ?? +r.dataset.anim; leftPanel() } })
function endRename(keepIt) {
  if (renaming === null) return
  const id = renaming, v = $('rename').value.trim(); renaming = null
  if (!keepIt || !v) return leftPanel()
  changed(() => { if (typeof id === 'string') layer(id).name = v; else { const old = doc.anims[id].name, n = unique(v, doc.anims.filter((_, i) => i !== id).map(a => a.name)); doc.anims[id].name = n; const s = doc.spots[old]; delete doc.spots[old]; doc.spots[n] = s; for (const m of doc.moves) { if (m.from === old) m.from = n; if (m.to === old) m.to = n } } })
}
$('left').addEventListener('focusout', e => { if (e.target.id === 'rename') endRename(true) })
$('left').addEventListener('keydown', e => { if (e.target.id === 'rename' && (e.key === 'Enter' || e.key === 'Escape')) { e.stopPropagation(); endRename(e.key === 'Enter') } })
// Drag layers to reorder them or drop them into a group.
let lifted = null
const zone = e => { const r = e.target.closest('[data-row]'); if (!r || !lifted || inside(r.dataset.row, lifted)) return null; const b = r.getBoundingClientRect(), u = (e.clientY - b.top) / b.height; return { r, id: r.dataset.row, where: layer(r.dataset.row).kind === 'group' && u > .25 && u < .75 ? 'inside' : u < .5 ? 'above' : 'below' } }
const unmark = () => { for (const r of document.querySelectorAll('.above,.below,.inside')) r.classList.remove('above', 'below', 'inside') }
$('left').addEventListener('dragstart', e => { lifted = e.target.closest?.('[data-row]')?.dataset.row ?? null; e.dataTransfer.effectAllowed = 'move' })
$('left').addEventListener('dragover', e => { unmark(); const z = zone(e); if (z) { e.preventDefault(); z.r.classList.add(z.where) } })
$('left').addEventListener('dragend', () => { unmark(); lifted = null })
$('left').addEventListener('drop', e => { const z = zone(e); unmark(); if (!z) return; e.preventDefault(); const id = lifted; changed(() => { if (z.where === 'inside') { place(id, z.id); open.add(z.id) } else { const o = layer(z.id), row = kids(o.up).filter(l => l.id !== id), i = row.indexOf(o) + (z.where === 'above' ? 1 : 0); place(id, o.up, row[i]?.id) } sel = id }) })

document.addEventListener('change', e => {
  const i = e.target, d = i.dataset, l = layer(sel)
  if (d.p) { if (i.value !== '') changed(() => set(sel, d.p, +i.value)); return }
  if (d.input) { const old = doc.inputs[+d.input].name, n = unique(i.value.trim() || old, doc.inputs.filter((_, j) => j !== +d.input).map(q => q.name)); return changed(() => { doc.inputs[+d.input].name = n; for (const m of doc.moves) if (m.input === old) m.input = n; for (const x of doc.taps) if (x.input === old) x.input = n }) }
  const v = i.value, n = +v, w = doc.moves[wire]
  const f = { docname: () => { doc.name = v.trim() || 'Untitled' }, bw: () => { doc.w = Math.min(8000, Math.max(16, n || 16)) }, bh: () => { doc.h = Math.min(8000, Math.max(16, n || 16)) }, fx: () => { l.fx = n || 0 }, fy: () => { l.fy = n || 0 },
    dur: () => { const a = doc.anims[anim]; a.dur = Math.min(600, Math.max(.1, n || 1)); t = Math.min(t, a.dur) }, loop: () => { doc.anims[anim].loop = i.checked },
    tkind: () => { l.text = v === 'number' ? { pre: '', suf: '', dec: 0, w: l.text.w } : { t: say(l.text, now(sel).val), w: l.text.w } }, twords: () => { l.text.t = v }, tpre: () => { l.text.pre = v }, tsuf: () => { l.text.suf = v }, tdec: () => { l.text.dec = Math.min(6, Math.max(0, n | 0)) }, tw: () => { l.text.w = n }, talign: () => { l.ax = n },
    tap: () => { doc.taps = doc.taps.filter(x => x.layer !== sel); if (v) doc.taps.push({ layer: sel, input: v }) },
    mfrom: () => { w.from = v }, mto: () => { w.to = v }, mwhen: () => { const [when, ...rest] = v.split('|'); w.when = when; w.input = rest.join('|') } }[i.id]
  if (f) changed(f)
})
let armed = ''
document.addEventListener('input', e => {
  const i = e.target, id = i.dataset.c ?? (i.id === 'mix' ? 'mix' : ''); if (!id) return
  if (armed !== id) { save(); armed = id; i.addEventListener('change', () => { armed = ''; panels() }, { once: true }) }
  if (id === 'mix') { doc.moves[wire].mix = +i.value; $('mixv').textContent = (+i.value).toFixed(2) + ' s' } else set(sel, id, parseInt(i.value.slice(1), 16))
  sync()
})

// ---- the pointer on the stage
const near = (a, b, r = 9) => Math.hypot(a[0] - b[0], a[1] - b[1]) < r
C.onpointerdown = e => {
  C.setPointerCapture(e.pointerId)
  const p = ptr = spot(e), r = C.getBoundingClientRect(), s = [e.clientX - r.left, e.clientY - r.top]
  if (tool === 'hand' || e.button === 1) return drag = { pan: s, v: { ...view } }
  if (mode === 'interact') { eng.tap(inst, ...p, true); rightPanel(); return }
  if (tool === 'pen') { const v = lens(), first = pen?.pts[0]; if (first && pen.pts.length > 1 && near(s, [first[0] * v.k + v.x, first[1] * v.k + v.y])) return finishPen(true); pen ??= { pts: [] }; pen.pts.push([...p, 0, 0, 0, 0]); return drag = { bend: pen.pts.at(-1), p } }
  if (tool === 'text') { add({ kind: 'text', name: 'Text', ax: 0, ay: 0, text: { t: 'Your text', w: 600 }, p: { x: p[0], y: p[1], h: 48, fill: 0xfbeeeb } }); $('twords')?.select(); $('twords')?.focus(); e.preventDefault(); return }
  if (tool !== 'select' && tool !== 'points') return drag = { draw: tool, p, pts: [p] }
  const h = handles(), l = layer(sel)
  if (h && tool === 'points' && l.kind === 'path') {
    const v = lens(), at = (x, y) => { const q = M(h.f.own, x, y); return [q[0] * v.k + v.x, q[1] * v.k + v.y] }
    if (point) { const q = l.path[point[0]]?.pts[point[1]]; for (const i of [2, 4]) if (q && (q[2] || q[3] || q[4] || q[5]) && near(s, at(q[0] + q[i], q[1] + q[i + 1]))) return drag = { handle: i, q, m: back(h.f.own) } }
    for (const [a, o] of l.path.entries()) for (const [b, q] of o.pts.entries()) if (near(s, at(q[0], q[1]))) { point = [a, b]; return drag = { q, m: back(h.f.own) } }
    point = null
  } else if (h && tool === 'select') {
    const base = now(sel), turn = near(s, h.turn)
    if (turn || h.corners.some(q => near(s, q))) { if (mode === 'animate') playing = false; return drag = { [turn ? 'turn' : 'size']: true, p, base, own: h.f.own } }
  }
  const i = eng.hit(inst, ...p)
  // A click takes the outermost group first; clicking again goes one step in.
  if (i < 0) { sel = null; key = null; return panels() }
  const chain = []; for (let q = flat[i]; q; q = layer(q.up)) chain.unshift(q.id)
  const deep = chain.indexOf(sel), was = sel
  if (e.detail > 1 || tool === 'points') sel = chain[Math.min(deep + 1, chain.length - 1)] ?? chain[0]
  else if (deep < 0) { const up = layer(sel)?.up; sel = chain[chain.indexOf(up) + 1] ?? chain[0] }
  for (let q = layer(sel)?.up; q; q = layer(q).up) open.add(q)
  if (mode === 'animate') playing = false
  if (sel !== was) key = null
  point = null; panels()
  if (tool === 'select' && !(sel === kids(null)[0]?.id && layer(sel).kind === 'rect')) { const v = now(sel); drag = { move: true, p, x: v.x, y: v.y, m: back(frame(sel).up) } }
}
C.onpointermove = e => {
  if (drag && !e.buttons) return
  const p = ptr = spot(e), r = C.getBoundingClientRect(), s = [e.clientX - r.left, e.clientY - r.top]
  if (!drag) { if (mode === 'interact') C.style.cursor = eng.tap(inst, ...p, false) ? 'pointer' : ''; else { const h = tool === 'select' && handles(); C.style.cursor = tool === 'hand' ? 'grab' : tool === 'text' ? 'text' : !['select', 'points'].includes(tool) ? 'crosshair' : h && near(s, h.turn) ? 'grab' : h && h.corners.some((q, i) => near(s, q)) ? 'nwse-resize' : '' } return }
  if (drag.pan) { const k = lens().k; view.x = drag.v.x - (s[0] - drag.pan[0]) / k; view.y = drag.v.y - (s[1] - drag.pan[1]) / k; return }
  if (drag.bend) { const q = drag.bend, dx = p[0] - drag.p[0], dy = p[1] - drag.p[1]; if (Math.hypot(dx, dy) > 3) { q[4] = dx; q[5] = dy; q[2] = -dx; q[3] = -dy } return }
  if (drag.draw) { const a = drag.p; drag.pts.push(p); drag.ghost = drag.draw === 'pencil' ? { pts: smooth(drag.pts) } : drag.draw === 'limb' ? { line: [a, p] } : { x: (a[0] + p[0]) / 2, y: (a[1] + p[1]) / 2, w: Math.abs(a[0] - p[0]), h: Math.abs(a[1] - p[1]), oval: drag.draw === 'oval' }; if (e.shiftKey && drag.ghost.w) { const z = Math.max(drag.ghost.w, drag.ghost.h); drag.ghost.w = drag.ghost.h = z; drag.ghost.x = a[0] + Math.sign(p[0] - a[0]) * z / 2; drag.ghost.y = a[1] + Math.sign(p[1] - a[1]) * z / 2 } return }
  if (!drag.on) { if (drag.p && Math.hypot(p[0] - drag.p[0], p[1] - drag.p[1]) * lens().k < 4) return; save(); drag.on = true }
  if (drag.q) { const z = M(drag.m, ...p), q = drag.q; if (drag.handle) { const i = drag.handle, o = 6 - i; q[i] = z[0] - q[0]; q[i + 1] = z[1] - q[1]; if (!e.altKey) { const n = Math.hypot(q[o], q[o + 1]) || Math.hypot(q[i], q[i + 1]), k = n / (Math.hypot(q[i], q[i + 1]) || 1); q[o] = -q[i] * k; q[o + 1] = -q[i + 1] * k } } else { q[0] = z[0]; q[1] = z[1] } return sync() }
  const l = layer(sel)
  if (drag.move) { const a = M(drag.m, ...drag.p), b = M(drag.m, ...p); let dx = b[0] - a[0], dy = b[1] - a[1]; if (e.shiftKey) Math.abs(dx) > Math.abs(dy) ? dy = 0 : dx = 0; set(sel, 'x', round(drag.x + dx, 1)); set(sel, 'y', round(drag.y + dy, 1)) }
  else if (drag.turn) { const o = drag.own, a = q => Math.atan2(q[1] - o[5], q[0] - o[4]) * 180 / Math.PI; let v = drag.base.r + ((a(p) - a(drag.p) + 540) % 360) - 180; if (e.shiftKey) v = Math.round(v / 15) * 15; set(sel, 'r', round(v, 1)) }
  else if (drag.size) { const m = back(drag.own), a = M(m, ...drag.p), b = M(m, ...p); let kx = Math.max(.02, Math.abs(a[0]) < 1 ? 1 : b[0] / a[0]), ky = Math.max(.02, Math.abs(a[1]) < 1 ? 1 : b[1] / a[1]); const even = Math.hypot(...b) / (Math.hypot(...a) || 1); if (e.shiftKey || !['rect', 'oval', 'path'].includes(l.kind)) kx = ky = even
    const [w, h] = l.kind === 'rect' || l.kind === 'oval' ? ['w', 'h'] : l.kind === 'text' ? [null, 'h'] : ['sx', 'sy'], n = w === 'sx' ? 3 : 1; if (w) set(sel, w, round(drag.base[w] * kx, n)); set(sel, h, round(drag.base[h] * ky, n)) }
  sync(); if (mode === 'animate') tracks()
}
C.onpointerup = C.onpointercancel = () => {
  const d = drag; drag = null; if (!d) return
  const g = d.ghost
  if (d.draw && g) {
    if (d.draw === 'pencil' && g.pts.length > 1) { const path = [{ closed: false, pts: g.pts }], [x, y] = middle(path); return add({ kind: 'path', name: 'Line', path, p: { x, y, stroke: 0xff4757, thick: 10 } }) }
    if (d.draw === 'limb') { const [a, b] = g.line, w = Math.hypot(b[0] - a[0], b[1] - a[1]); if (w > 12) return add({ kind: 'limb', name: 'Limb', ax: 0, side: 1, p: { x: a[0], y: a[1], r: Math.atan2(b[1] - a[1], b[0] - a[0]) * 180 / Math.PI, w: round(w, 1), h: round(Math.max(6, w * .1), 1), curl: 4, sway: 7, fill: 0xc8142a, stroke: 0xff9d94 } }) }
    else if (g.w > 3 && g.h > 3) return add({ kind: d.draw, name: d.draw === 'rect' ? 'Rectangle' : 'Ellipse', p: { x: g.x, y: g.y, w: round(g.w, 1), h: round(g.h, 1), fill: 0xd4152a } })
  }
  if (!d.pan && !d.bend) panels()
}
C.ondblclick = e => { if (tool === 'pen') { pen?.pts.pop(); return finishPen(false) } const l = layer(sel); if (tool === 'points' && point && l?.kind === 'path') changed(() => { const pts = l.path[point[0]].pts, i = point[1], q = pts[i], a = pts.at(i - 1), b = pts[(i + 1) % pts.length]; if (q[2] || q[3] || q[4] || q[5]) q[2] = q[3] = q[4] = q[5] = 0; else { const dx = (b[0] - a[0]) / 5, dy = (b[1] - a[1]) / 5; q[2] = -dx; q[3] = -dy; q[4] = dx; q[5] = dy } }) }
C.addEventListener('wheel', e => { e.preventDefault(); if (e.ctrlKey || e.metaKey || !e.deltaX && Math.abs(e.deltaY) >= 60) zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), spot(e)); else { const k = lens().k; view.x += e.deltaX / k; view.y += e.deltaY / k } }, { passive: false })

// ---- timeline, state graph and curve
const follow = (mv, up) => { const stop = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop); up?.() }; addEventListener('pointermove', mv); addEventListener('pointerup', stop); addEventListener('pointercancel', stop) }
$('bottom').addEventListener('pointerdown', e => {
  const k = e.target.closest('.key'), n = e.target.closest('.node'), lane = e.target.closest('#ruler .lane'), a = doc.anims[anim]
  const sec = (x, r) => Math.min(1, Math.max(0, (x - r.left) / r.width)) * a.dur
  if (lane) { playing = false; if (mode === 'design') mode = 'animate'; const r = lane.getBoundingClientRect(), f = e => { t = sec(e.clientX, r) }; f(e); follow(f, panels) }
  else if (k) {
    const id = k.dataset.key, j = +k.dataset.j, r = k.parentNode.getBoundingClientRect(), list = a.tracks[id]; let saved = false
    key = [id, j]; sel = id.split('.')[0]; t = list[j][0]; playing = false; if (mode === 'design') mode = 'animate'; panels()
    follow(e => { if (!saved) { save(); saved = true } const lo = j ? list[j - 1][0] + .02 : 0, hi = j < list.length - 1 ? list[j + 1][0] - .02 : a.dur; t = list[j][0] = round(Math.min(hi, Math.max(lo, sec(e.clientX, r)))); sync(); tracks() }, () => { if (saved) panels() })
  } else if (n) {
    const i = +n.dataset.node, name = doc.anims[i].name, o = [e.clientX, e.clientY], p = [...doc.spots[name]], g = $('graph'), box = g.getBoundingClientRect(); let moved = false
    if (e.target.dataset.link) { let over = null; return follow(e => { const x = e.clientX - box.left + g.scrollLeft, y = e.clientY - box.top + g.scrollTop; over = doc.anims.find(q => { const s = doc.spots[q.name]; return q.name !== name && x > s[0] && x < s[0] + 112 && y > s[1] && y < s[1] + 42 }); graph(`<path class="on" d="M${p[0] + 112} ${p[1] + 21}L${x} ${y}"/>`) }, () => over ? changed(() => { doc.moves.push({ from: name, to: over.name, when: 'end', input: '', mix: .25 }); wire = doc.moves.length - 1 }) : graph()) }
    follow(e => { const x = e.clientX - o[0], y = e.clientY - o[1]; if (!moved && Math.hypot(x, y) < 4) return; if (!moved) { save(); moved = true } doc.spots[name] = [Math.min(640, Math.max(0, p[0] + x)), Math.min(156, Math.max(0, p[1] + y))]; graph() }, () => { if (moved) sync(); else { anim = i; eng.seek(inst, i, 0); panels() } })
  }
})
$('right').addEventListener('pointerdown', e => { const h = e.target.dataset.h; if (h === undefined) return; save(); const s = $('curve'), i = +h; follow(e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()), q = doc.anims[anim].tracks[key[0]][key[1]][2]; q[i] = round(Math.min(1, Math.max(0, p.x / 200)), 3); q[i + 1] = round(Math.min(2, Math.max(-1, 1 - p.y / 100)), 3); curve(); sync() }) })
addEventListener('keydown', e => {
  if (e.target.matches('input,select,textarea') || $('out-dialog').open) return
  const cmd = e.metaKey || e.ctrlKey, k = e.key.toLowerCase(), done = f => { e.preventDefault(); f() }
  if (cmd && k === 'z') done(() => e.shiftKey ? step(next, past) : step(past, next))
  else if (cmd && k === 's') done(DO.savefile)
  else if (cmd && k === 'd') done(() => mode !== 'interact' && DO.twin())
  else if (cmd && k === 'g') done(() => mode !== 'interact' && DO.group())
  else if (cmd) return
  else if (k === ' ' && !e.target.matches('button')) done(() => { playing = !playing; panels() })
  else if (pen && k === 'enter') done(() => finishPen(false))
  else if (k === 'escape') { pen = null; drag = null; tool = 'select'; point = null; panels() }
  else if (mode === 'interact') return
  else if (k === 'delete' || k === 'backspace') done(() => { const l = layer(sel); if (point && l?.kind === 'path') changed(() => { const o = l.path[point[0]]; if (o.pts.length > 2) o.pts.splice(point[1], 1); point = null }); else if (key) dropKey(); else DO.del() })
  else if (k === ']' && sel) shift(1)
  else if (k === '[' && sel) shift(-1)
  else if (k.startsWith('arrow') && sel && !e.target.matches('button')) done(() => { const v = now(sel), n = e.shiftKey ? 10 : 1, [p, by] = { arrowleft: ['x', -n], arrowright: ['x', n], arrowup: ['y', -n], arrowdown: ['y', n] }[k]; if (mode === 'animate') playing = false; changed(() => set(sel, p, round(v[p] + by, 1))) })
  else { const go = { v: 'select', a: 'points', r: 'rect', o: 'oval', p: 'pen', n: 'pencil', t: 'text', l: 'limb', h: 'hand' }[k]; if (go) { tool = go; pen = null; panels() } }
})

// ---- export
const OUT = { site: ['Website', '.art file and player'], page: ['Single page', 'one .html to open or send'], react: ['React', 'component'], video: ['Video', 'WebM or MP4'], gif: ['GIF', 'made with GifBlood'] }
let out = 'site', busy = false
function kind(v) {
  if (busy) return
  out = v; const name = slug(), i = doc.inputs[0], w = `width: 100%; aspect-ratio: ${doc.w}/${doc.h}`
  $('kinds').innerHTML = Object.entries(OUT).map(([k, x]) => `<button data-v="${k}" aria-pressed="${k === v}">${x[0]}<small>${x[1]}</small></button>`).join('')
  $('options').innerHTML = v === 'video' || v === 'gif' ? pick('oanim', 'Plays', doc.anims.map((a, i) => [String(i), a.name]), String(anim)) + pick('osize', 'Width', (v === 'gif' ? [480, 640, 800] : [1280, 1920, 960]).map(n => [String(n), n + ' pixels']), v === 'gif' ? '640' : '1280') : ''
  $('code').textContent = v === 'site' ? `<script type="module" src="animablood.js"><\/script>\n<animablood-player src="${name}.art" label="${doc.name.replaceAll('"', '&quot;')}"></animablood-player>${i ? `\n\n// From your own code:\ndocument.querySelector('animablood-player').${i.trigger ? `fire(${JSON.stringify(i.name)})` : `set(${JSON.stringify(i.name)}, true)`}` : ''}` : v === 'react' ? `import './animablood.js'\n\nexport const ${name.replace(/(^|-)([a-z0-9])/g, (_, a, b) => b.toUpperCase()).replace(/^\d/, 'A$&')} = () => (\n  <animablood-player src="/${name}.art" style={{ display: 'block' }} />\n)` : ''
  $('outnote').textContent = { site: `Downloads ${name}.art and animablood.js. Put both next to your page.`, react: `Downloads ${name}.art and animablood.js. Put the .art file in your public folder.`, page: 'One file with everything inside. It opens without the internet.', video: 'Plays through once while it records, so keep this tab open.', gif: 'Made on your computer. Nothing is uploaded.' }[v]
  $('copy').hidden = !$('code').textContent; $('copy').textContent = 'Copy code'; $('make').textContent = v === 'video' || v === 'gif' ? 'Make it' : 'Download'
}
const player = () => $('player').textContent
async function make() {
  if (busy) return
  const name = slug(), note = s => { $('outnote').textContent = s }
  if (out === 'site' || out === 'react') { give(pack(), name + '.art', 'application/octet-stream'); setTimeout(() => give(player(), 'animablood.js', 'text/javascript'), 400); return note(`Saved ${name}.art and animablood.js.`) }
  if (out === 'page') {
    const b64 = btoa(Array.from(pack(), b => String.fromCharCode(b)).join(''))
    give(`<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(doc.name)}</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#000}animablood-player{width:min(100vw,${round(doc.w / doc.h * 100)}vh)}</style><animablood-player label="${esc(doc.name)}"></animablood-player><script type="module">${player()}\ndocument.querySelector('animablood-player').load(Uint8Array.from(atob('${b64}'),c=>c.charCodeAt(0)).buffer)<\/script></html>`, name + '.html', 'text/html')
    return note(`Saved ${name}.html.`)
  }
  busy = true; $('make').disabled = true
  const i = +$('oanim').value, W = +$('osize').value & ~1, H = Math.round(W * doc.h / doc.w) & ~1, dur = doc.anims[i].dur, one = eng.create(slot), cv = Object.assign(document.createElement('canvas'), { width: W, height: H }), x = cv.getContext('2d', { willReadFrequently: out === 'gif' })
  const still = s => { eng.seek(one, i, s); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); draw(x, eng.list(one), texts, W / doc.w, 0, 0) }
  try {
    if (out === 'video') {
      const type = ['video/mp4;codecs=avc1.640028', 'video/webm;codecs=vp9', 'video/webm'].find(q => globalThis.MediaRecorder?.isTypeSupported(q)); if (!type) throw new Error('This browser can’t record video.')
      still(0)
      const rec = new MediaRecorder(cv.captureStream(60), { mimeType: type, videoBitsPerSecond: 12e6 }), parts = [], ended = new Promise((ok, no) => { rec.onstop = ok; rec.onerror = no }); rec.ondataavailable = e => parts.push(e.data); rec.start()
      await new Promise(ok => { const s = performance.now(), go = n => { const at = (n - s) / 1000; still(Math.min(at, dur)); note(`Recording, ${Math.min(100, Math.round(at / dur * 100))}%`); at >= dur ? ok() : requestAnimationFrame(go) }; requestAnimationFrame(go) })
      rec.stop(); await ended; give(new Blob(parts, { type }), name + (type.includes('mp4') ? '.mp4' : '.webm'), type)
    } else {
      const fps = 25, count = Math.max(1, Math.round(dur * fps)); if (W * H * 3 * count > 7e8) throw new Error('That GIF is too big. Pick a smaller width or a shorter animation.')
      const made = await WebAssembly.compile(Uint8Array.from(atob($('gifwasm').textContent), c => c.charCodeAt(0))), work = new Worker(URL.createObjectURL(new Blob([$('gifworker').textContent], { type: 'text/javascript' })))
      const gif = await new Promise((ok, no) => {
        work.onerror = e => no(new Error(e.message))
        work.onmessage = async ({ data }) => { if (data.error) no(new Error('The GIF couldn’t be made. ' + data.error)); else if (data.gif) ok(data.gif); else if (data.done) note(`Making the GIF, frame ${data.done} of ${count}`); else if (data.ready) { for (let f = 0; f < count; f++) { still(f / fps); const q = x.getImageData(0, 0, W, H).data, rgb = new Uint8Array(W * H * 3); for (let a = 0, b = 0; a < q.length; a += 4) { rgb[b++] = q[a]; rgb[b++] = q[a + 1]; rgb[b++] = q[a + 2] } work.postMessage({ frame: rgb, i: f }, [rgb.buffer]); if (f % 8 === 0) await new Promise(requestAnimationFrame) } work.postMessage({}) } }
        work.postMessage({ engine: made, w: W, h: H, count, fps, quality: 1 })
      }).finally(() => work.terminate())
      give(gif, name + '.gif', 'image/gif')
    }
    note('Saved. Look in your downloads.')
  } catch (e) { note(e.message) } finally { eng.drop(one); busy = false; $('make').disabled = false }
}

// ---- running
let last = performance.now()
function loop(n) {
  const dt = Math.min((n - last) / 1000, .1) * rate; last = n
  if (mode === 'design') eng.seek(inst, 9999, 0)
  else if (mode === 'animate') { const a = doc.anims[anim]; if (playing && !drag) { t += dt; if (t >= a.dur) t = t % a.dur } eng.seek(inst, anim, t) }
  else { const s = playing ? eng.step(inst, dt, ...ptr) : anim; t = eng.time(inst); if (s !== anim) { anim = s; panels() } }
  paint()
  const d = doc.anims[anim].dur; $('time').textContent = mode === 'design' ? 'At rest' : `${t.toFixed(2)} / ${round(d, 1).toFixed(1)} s`
  const h = $('head'); if (h && mode !== 'interact') { const lane = $('ruler').lastElementChild; h.hidden = mode === 'design'; h.style.left = lane.offsetLeft + lane.clientWidth * t / d + 'px'; for (const u of document.querySelectorAll('.lane u')) u.style.setProperty('--full', mode === 'design' ? '0%' : Math.min(100, Math.max(0, (t - u.dataset.a) / (u.dataset.b - u.dataset.a || 1) * 100)) + '%') }
  const live = document.querySelector('.node.live i'); if (live) live.style.width = t / d * 100 + '%'
  if (!drag) numbers(); else if (drag.on) numbers()
  requestAnimationFrame(loop)
}
let kept = null
try { kept = check(JSON.parse(localStorage.getItem(HOME))) } catch { /* nothing kept, or it can't be read: start with the example */ }
try { show(kept ?? dashboard(), true) } catch { show(dashboard(), true) }
past = []; buttons()
// Text is measured, so measure again once the real font arrives.
document.fonts.addEventListener('loadingdone', sync)
globalThis.animablood = { eng, get doc() { return doc }, get inst() { return inst }, check, pack, outlines, artwork }
requestAnimationFrame(loop)
