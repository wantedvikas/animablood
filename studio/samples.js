// The files the studio can open with. They use the same layers as anything a person draws.
const rgb = s => parseInt(s.slice(1), 16)
const SMOOTH = [.42, 0, .58, 1], LINEAR = [0, 0, 1, 1], BOUNCY = [.3, 1.6, .5, 1], QUICK = [.16, 1, .3, 1]
const maker = doc => {
  const add = (kind, id, name, up, p, more = {}) => { doc.layers.push({ id, kind, name, up, vis: true, ax: .5, ay: .5, p, ...more }); return id }
  return {
    add,
    group: (id, name, up) => add('group', id, name, up, {}),
    // x and y are the top left corner; the layer turns around its middle.
    rect: (id, name, up, x, y, w, h, rad, fill, p, more) => add('rect', id, name, up, { x: x + w / 2, y: y + h / 2, w, h, rad, fill: rgb(fill), ...p }, more),
    oval: (id, name, up, x, y, rx, ry, fill, p, more) => add('oval', id, name, up, { x, y, w: rx * 2, h: ry * 2, ...fill && { fill: rgb(fill) }, ...p }, more),
    path: (id, name, up, d, p) => add('path', id, name, up, p, { path: outlines(d) }),
    text: (id, name, up, x, y, words, size, fill, ax = 0, p) => add('text', id, name, up, { x, y, h: size, fill: rgb(fill), ...p }, { ax, ay: 0, text: typeof words === 'string' ? { t: words, w: 400 } : words }),
    /** Gives a group a middle, keeping everything where it is. */
    pivot(id, x, y) {
      const move = (k, v) => { for (const a of doc.anims) for (const q of a.tracks[k] ?? []) q[1] += v }
      const g = doc.layers.find(l => l.id === id)
      g.p.x = (g.p.x ?? 0) + x; g.p.y = (g.p.y ?? 0) + y; move(id + '.x', x); move(id + '.y', y)
      for (const l of doc.layers) if (l.up === id) { l.p.x = (l.p.x ?? 0) - x; l.p.y = (l.p.y ?? 0) - y; move(l.id + '.x', -x); move(l.id + '.y', -y) }
    },
  }
}
const blank = () => ({ v: 1, name: 'Untitled', w: 1200, h: 750, layers: [{ id: 'bg', kind: 'rect', name: 'Background', up: null, vis: true, ax: .5, ay: .5, p: { x: 600, y: 375, w: 1200, h: 750, fill: 0x1a0c0f } }], anims: [{ name: 'Animation 1', dur: 2, loop: true, tracks: {} }], inputs: [], moves: [], taps: [], spots: { 'Animation 1': [290, 80] } })

function dashboard() {
  const doc = { v: 1, name: 'Revenue dashboard', w: 1200, h: 750, layers: [], anims: [], inputs: [{ name: 'Refresh', trigger: true }, { name: 'Alert', trigger: true }, { name: 'Show month', trigger: false }], moves: [], taps: [], spots: { Intro: [34, 14], Overview: [290, 80], Refresh: [590, 14], Alert: [590, 146], Monthly: [34, 146] } }
  const m = maker(doc), red = '#d4152a', ink = '#fbeeeb', dim = '#c2a9a5', bold = (t, w = 700) => ({ t, w })
  const card = (id, name, up, x, y, w, h) => m.rect(id, name, up, x, y, w, h, 8, '#1f1114', { stroke: rgb('#45222a'), thick: 1 })
  m.rect('bg', 'Backdrop', null, 0, 0, 1200, 750, 0, '#24090f', { fill2: rgb('#0a0304') })
  m.group('panel', 'Dashboard', null)
  m.rect('shade', 'Shadow', 'panel', 96, 80, 1008, 614, 16, '#000000', { o: .45 })
  m.rect('window', 'Window', 'panel', 100, 70, 1000, 610, 12, '#150b0d', { stroke: rgb('#5b2630'), thick: 1.5 })
  m.group('nav', 'Sidebar', 'panel')
  m.path('side', 'Side panel', 'nav', 'M100 82q0 -12 12 -12H270V680H112q-12 0 -12 -12Z', { fill: rgb('#0c0607') })
  m.rect('edge', 'Edge', 'nav', 269.5, 70, 1, 610, 0, '#45222a')
  m.path('drop', 'Drop', 'nav', 'M137 92C143 102 149 108 149 115a12 12 0 01-24 0C125 108 131 102 137 92Z', { fill: rgb(red) })
  m.text('brand', 'Brand', 'nav', 164, 115, bold('Northwind', 600), 16, ink)
  m.rect('here', 'Current page', 'nav', 112, 150, 146, 36, 6, red, { o: .38 })
  ;['Overview', 'Orders', 'Customers', 'Products', 'Reports', 'Settings'].forEach((n, i) => { m.oval('dot' + i, n + ' dot', 'nav', 134, 168 + i * 42, 5, 5, i ? '#8d6f6c' : '#ff5a66'); m.text('nav' + i, n, 'nav', 152, 174 + i * 42, n, 16, ink, 0, { o: i ? .72 : 1 }) })
  m.group('kpi', 'Key figures', 'panel')
  const drips = [[470, 38], [500, 74], [534, 30], [574, 104], [612, 48], [650, 64], [690, 26]]
  m.path('blood', 'Blood', 'kpi', 'M430 0H740' + drips.toReversed().map(([x, l]) => `C${x + 20} 2 ${x + 9} 6 ${x + 7} ${8 + l * .6}V${10 + l}a7 7 0 01-14 0V${8 + l * .6}C${x - 9} 6 ${x - 14} 3 ${x - 17} 2`).join('') + 'Z', { y: 70, fill: rgb('#f4182f'), fill2: rgb('#7a0c18') })
  m.text('title', 'Title', 'kpi', 300, 118, bold('Revenue'), 26, ink)
  ;[['Revenue', 48210, '$', 0, '', '+12.4%'], ['Orders', 1284, '', 0, '', '+8.1%'], ['Conversion', 3.6, '', 1, '%', '+0.3 pts']].forEach(([n, v, pre, dec, suf, up], i) => {
    const x = 300 + i * 260
    card('card' + i, n + ' card', 'kpi', x, 190, 250, 86)
    m.text('kn' + i, n + ' label', 'kpi', x + 18, 216, n, 15, dim)
    m.text('kv' + i, n + ' figure', 'kpi', x + 18, 257, { pre, dec, suf, w: 700 }, 31, ink, 0, { val: v })
    m.text('ku' + i, n + ' change', 'kpi', x + 232, 257, bold(up, 600), 15, '#ff9c98', 1)
  })
  m.group('range', 'Week or month', 'panel')
  m.rect('rail', 'Rail', 'range', 920, 94, 150, 34, 6, '#2b171b')
  m.rect('thumb', 'Thumb', 'range', 923, 97, 70, 28, 4, red)
  m.text('week', 'Week', 'range', 958, 116, 'Week', 15, '#ffffff', .5)
  m.text('month', 'Month', 'range', 1033, 116, 'Month', 15, '#ffffff', .5)
  const wk = [42, 58, 51, 66, 60, 78, 71, 84, 69, 88, 80, 96], mo = [70, 64, 82, 75, 90, 72, 60, 79, 93, 86, 74, 88], tall = v => +(v * 1.6).toFixed(1)
  m.group('bars', 'Revenue bars', 'panel')
  card('barcard', 'Card', 'bars', 300, 290, 480, 216)
  wk.forEach((v, i) => {
    const x = 328 + i * 36
    m.rect('vial' + i, 'Vial ' + (i + 1), 'bars', x, 306, 24, 184, 12, '#2a161a', { stroke: rgb(i === 11 ? '#ff8a86' : '#5b2d35'), thick: 1.5 }, { clip: true })
    m.add('rect', 'fill' + i, 'Blood ' + (i + 1), 'vial' + i, { x: 0, y: 94, w: 46, h: tall(v), fill: rgb('#f4182f'), fill2: rgb('#6a0a15'), o: i === 11 ? 1 : .8 }, { ay: 1 })
    m.add('rect', 'shine' + i, 'Shine ' + (i + 1), 'vial' + i, { x: -5.5, y: 0, w: 2.4, h: 154, rad: 1.2, fill: 0xffffff, o: .16 })
  })
  m.group('best', 'Best day', 'bars')
  m.rect('bestbox', 'Label', 'best', 685, 300, 74, 28, 5, ink)
  m.text('bestv', 'Amount', 'best', 722, 319, { pre: '$', dec: 0, w: 700 }, 15, '#7a0c1c', .5, { val: 5920 })
  m.group('line', 'Visitors line', 'panel')
  card('linecard', 'Card', 'line', 300, 520, 480, 142)
  m.text('linename', 'Label', 'line', 318, 546, 'Visitors', 15, dim)
  const trace = list => 'M' + list.map((v, i) => `${322 + i * 61} ${648 - v}`).join('L')
  m.path('lw', 'Week line', 'line', trace([26, 42, 32, 58, 50, 72, 64, 84]), { stroke: rgb('#ff3b4d'), thick: 4 })
  m.path('lm', 'Month line', 'line', trace([48, 36, 60, 54, 78, 58, 82, 74]), { stroke: rgb('#ff3b4d'), thick: 4, o: 0 })
  m.oval('ping', 'Pulse', 'line', 749, 564, 8, 8, '#ff3b4d', { o: 0 })
  m.oval('now', 'Latest', 'line', 749, 564, 7, 7, '#ff3b4d', { stroke: 0xffffff, thick: 2 })
  m.group('split', 'Channel split', 'panel')
  card('splitcard', 'Card', 'split', 796, 290, 274, 372)
  m.text('splitname', 'Label', 'split', 814, 318, 'Sales by channel', 15, dim)
  m.oval('ring', 'Ring', 'split', 933, 428, 76, 76, '', { stroke: rgb('#3a0b14'), thick: 38 })
  const tones = [red, '#750c17', '#e9b8b0'], part = [46, 31, 23], partM = [38, 35, 27], arcs = p => p.map((v, i) => { const a = p.slice(0, i).reduce((x, y) => x + y, 0); return [+(a / 100 + .0).toFixed(3), +((a + v) / 100).toFixed(3)] })
  // Drawn as separate rings; square gaps come from trimming a little off each.
  arcs(part).forEach(([a, b], i) => m.oval('arc' + i, ['Online store', 'Marketplace', 'Retail'][i] + ' arc', 'split', 933, 428, 76, 76, '', { stroke: rgb(tones[i]), thick: 26, from: a + .034, to: b - .034 }))
  m.text('share', 'Share', 'split', 933, 438, { dec: 0, suf: '%', w: 700 }, 30, ink, .5, { val: 46 })
  ;['Online store', 'Marketplace', 'Retail'].forEach((n, i) => { m.oval('key' + i, n + ' dot', 'split', 824, 567 + i * 32, 6, 6, tones[i]); m.text('keyn' + i, n, 'split', 840, 572 + i * 32, n, 15, ink); m.text('keyv' + i, n + ' share', 'split', 1052, 572 + i * 32, { dec: 0, suf: '%', w: 600 }, 15, ink, 1, { val: part[i] }) })
  m.group('tip', 'Notification', 'panel')
  doc.layers.at(-1).p.o = 0
  m.rect('tipbox', 'Box', 'tip', 780, 92, 300, 70, 8, '#a30d1d', { stroke: rgb('#ff6b72'), thick: 1 })
  m.oval('tipdot', 'Badge', 'tip', 812, 127, 15, 15, '#ffffff')
  m.path('beat', 'Heartbeat', 'tip', 'M803 127h5l3 -7 4 13 3 -6h4', { stroke: rgb('#a30d1d'), thick: 2.4 })
  m.text('tip1', 'Headline', 'tip', 840, 122, bold('Daily target reached', 600), 16, '#ffffff')
  m.text('tip2', 'Detail', 'tip', 840, 143, '$48,210 in sales today', 15, '#ffd9d5')

  // Motion
  const figures = [48210, 1284, 3.6], S = SMOOTH, O = QUICK, L = LINEAR
  const rise = (from, start, end, low = 0) => { const t = {}
    figures.forEach((v, i) => t[`kv${i}.val`] = [...from ? [[0, v, S]] : [], [start, 0, O], [end, v, S]])
    t['share.val'] = [...from ? [[0, 46, S]] : [], [start, 0, O], [end, 46, S]]
    part.forEach((v, i) => t[`keyv${i}.val`] = [...from ? [[0, v, S]] : [], [start, 0, O], [end, v, S]])
    wk.forEach((v, i) => { const lag = i * .045; t[`fill${i}.h`] = [...from ? [[0, tall(v), S]] : [], [+(start + lag).toFixed(2), low, O], [+Math.min(end + lag * .5, from ? 1.75 : 2.6).toFixed(2), tall(v), S]] })
    arcs(part).forEach(([a, b], i) => { t[`arc${i}.to`] = [...from ? [[0, b - .034, S]] : [], [start, a * .2, O], [end, b - .034, S]]; t[`arc${i}.from`] = [...from ? [[0, a + .034, S]] : [], [start, a * .2, O], [end, a + .034, S]] })
    t['lw.to'] = [...from ? [[0, 1, S]] : [], [start, 0, S], [end + .1, 1, S]]
    t['now.o'] = [...from ? [[0, 1, S]] : [], [from ? .1 : 0, 0, L], [end, 0, S], [+(end + .15).toFixed(2), 1, S]]
    t['best.o'] = [...from ? [[0, 1, S]] : [], [from ? .15 : 0, 0, L], [end - .2, 0, S], [end + .1, 1, S]]
    return t }
  const slosh = Object.fromEntries(wk.map((_, i) => [`fill${i}.r`, i % 2 ? [[0, 0, S], [1, 4, S], [3, -4, S], [4, 0, S]] : [[0, 0, S], [1, -4, S], [3, 4, S], [4, 0, S]]]))
  const ping = { 'ping.sx': [[0, 1, O], [2, 3.4, L], [2.01, 1, O], [4, 3.4, L]], 'ping.sy': [[0, 1, O], [2, 3.4, L], [2.01, 1, O], [4, 3.4, L]], 'ping.o': [[0, .45, L], [2, 0, L], [2.01, .45, L], [4, 0, L]] }
  const monthly = { 'thumb.x': [[0, 1032, L]], 'lw.o': [[0, 0, L]], 'lm.o': [[0, 1, L]], 'now.y': [[0, 574, L]], 'bestv.val': [[0, 5495, L]] }
  ;[196400, 5310, 3.9].forEach((v, i) => monthly[`kv${i}.val`] = [[0, v, L]])
  monthly['share.val'] = [[0, 38, L]]
  partM.forEach((v, i) => monthly[`keyv${i}.val`] = [[0, v, L]])
  mo.forEach((v, i) => monthly[`fill${i}.h`] = [[0, tall(v), L]])
  arcs(partM).forEach(([a, b], i) => { monthly[`arc${i}.from`] = [[0, a + .034, L]]; monthly[`arc${i}.to`] = [[0, b - .034, L]] })
  doc.anims = [
    { name: 'Intro', dur: 3, loop: false, tracks: { 'panel.y': [[0, 70, O], [.8, 0, S]], 'panel.o': [[0, 0, O], [.45, 1, S]], 'blood.sy': [[.3, .05, O], [2.2, 1, S]], ...rise(false, .55, 2) } },
    { name: 'Overview', dur: 4, loop: true, tracks: { ...ping, ...structuredClone(slosh) } },
    { name: 'Refresh', dur: 1.9, loop: false, tracks: { 'blood.sy': [[0, 1, S], [.4, .3, O], [1.7, 1, S]], ...rise(true, .4, 1.6, 6) } },
    { name: 'Alert', dur: 3, loop: false, tracks: { 'tip.o': [[0, 0, O], [.25, 1, S], [2.65, 1, S], [3, 0, S]], 'tip.y': [[0, -46, BOUNCY], [.5, 0, S], [2.65, 0, S], [3, -24, S]], 'beat.to': [[.3, 0, S], [1.2, 1, S]] } },
    { name: 'Monthly', dur: 4, loop: true, tracks: { ...monthly, ...structuredClone(slosh) } },
  ]
  doc.moves = [['Overview', 'Refresh', 'on', 'Refresh', .12], ['Refresh', 'Overview', 'end', '', .2], ['Overview', 'Alert', 'on', 'Alert', .12], ['Alert', 'Overview', 'end', '', .2], ['Overview', 'Monthly', 'on', 'Show month', .6], ['Monthly', 'Overview', 'off', 'Show month', .6], ['Intro', 'Overview', 'end', '', .2]].map(([from, to, when, input, mix]) => ({ from, to, when, input, mix }))
  doc.taps = [{ layer: 'range', input: 'Show month' }, { layer: 'panel', input: 'Refresh' }]
  for (const [id, x, y] of [['nav', 185, 375], ['kpi', 685, 170], ['range', 995, 111], ['bars', 540, 398], ['best', 722, 328], ['line', 540, 587], ['split', 933, 476], ['tip', 930, 127], ['panel', 600, 375]]) m.pivot(id, x, y)
  return doc
}

function octopus() {
  const doc = { v: 1, name: 'Octopus character', w: 1200, h: 750, layers: [], anims: [], inputs: [{ name: 'Wave', trigger: true }, { name: 'Poke', trigger: true }, { name: 'Swimming', trigger: false }], moves: [], taps: [{ layer: 'oct', input: 'Poke' }], spots: { Idle: [290, 80], Wave: [590, 14], Startled: [590, 146], Swim: [34, 80] } }
  const m = maker(doc), body = '#c8142a', S = SMOOTH, O = QUICK, L = LINEAR
  const limb = (id, name, up, x, y, r, w, h, side, p) => m.add('limb', id, name, up, { x, y, r, w, h, ...p }, { side, ax: 0 })
  m.group('sea', 'Water', null)
  m.rect('deep', 'Water', 'sea', 0, 0, 1200, 750, 0, '#3d0b16')
  m.path('mid', 'Middle water', 'sea', 'M0 340C200 400 400 380 600 350S1000 310 1200 330V750H0Z', { fill: rgb('#320912') })
  m.path('low', 'Deep water', 'sea', 'M0 540C250 600 500 560 760 520S1050 500 1200 510V750H0Z', { fill: rgb('#28070f') })
  ;[150, 420, 800, 1040].forEach((x, i) => m.path('ray' + i, 'Light ' + (i + 1), 'sea', `M${x} -10L${x + 90 + i * 20} -10L${x - 160 + i * 20} 700L${x - 360} 700Z`, { fill: 0xffffff, o: .05 }))
  m.group('kelp', 'Kelp', null)
  ;[[70, 330, 20], [128, 250, 16], [1068, 360, 20], [1130, 270, 16], [1010, 190, 14]].forEach(([x, l, w], i) => {
    m.group('plant' + i, 'Plant ' + (i + 1), 'kelp')
    for (let j = 1; j < 5; j++) { const s = j % 2 ? 1 : -1, y = 700 - l * j / 5.4; m.path(`leaf${i}-${j}`, 'Leaf ' + j, 'plant' + i, `M${x} ${y}q${s * 30} -34 ${s * 58} -22q${-s * 14} 32 ${-s * 58} 22`, { fill: rgb(i % 2 ? '#560f1d' : '#781428') }) }
    limb('stem' + i, 'Stem', 'plant' + i, x, 700, -90, l, w, 1, { sway: 9, phase: i * .2, fill: rgb(i % 2 ? '#4b0d19' : '#6b1224') })
  })
  m.group('sand', 'Sea floor', null)
  m.path('floor', 'Floor', 'sand', 'M0 660C150 676 280 676 420 668S900 646 1200 662V750H0Z', { fill: rgb('#4a161d') })
  m.path('floor2', 'Front', 'sand', 'M0 716C200 726 450 726 700 712S1050 706 1200 714V750H0Z', { fill: rgb('#3e1218') })
  m.path('rock', 'Rock', 'sand', 'M210 690a52 34 0 01104 0z', { fill: rgb('#2c0c12') })
  m.path('star', 'Starfish', 'sand', 'M884 676l14 -26 14 26 28 4 -21 18 6 26 -27 -13 -26 13 5 -26 -20 -18z', { fill: rgb('#e8b9a6') })
  m.group('bub', 'Bubbles', null)
  const bubbles = [[300, 560, 13], [340, 430, 8], [268, 300, 17], [905, 520, 11], [948, 350, 16], [890, 210, 8], [770, 130, 10], [430, 170, 9]]
  bubbles.forEach(([x, y, r], i) => m.oval('b' + i, 'Bubble ' + (i + 1), 'bub', x, y, r, r, '#ff8f95', { o: .5, stroke: 0xffffff, thick: 1.5 }))
  m.group('oct', 'Octopus', null)
  m.group('back', 'Back arms', 'oct')
  ;[[540, 415, 128, 250, 1], [575, 425, 104, 230, 1], [628, 425, 76, 230, -1], [660, 415, 52, 250, -1]].forEach(([x, y, r, w, s], i) => limb('back' + i, 'Back arm ' + (i + 1), 'back', x, y, r, w, 25, s, { curl: 5.6, sway: 7, phase: i * .27 + .4, fill: rgb('#7a0c1c') }))
  m.group('arms', 'Front arms', 'oct')
  ;[[512, 398, 150, 300, 1], [556, 424, 116, 268, 1], [644, 424, 64, 268, -1]].forEach(([x, y, r, w, s], i) => limb('arm' + i, 'Front arm ' + (i + 1), 'arms', x, y, r, w, 31, s, { curl: 9, sway: 7, phase: i * .31, fill: rgb(body), stroke: rgb('#ff9d94') }))
  m.group('head', 'Head', 'oct')
  m.path('skull', 'Head shape', 'head', 'M600 88C716 88 772 176 760 268C754 320 722 344 716 396C712 446 660 462 600 462S488 446 484 396C478 344 446 320 440 268C428 176 484 88 600 88Z', { fill: rgb('#dc1b33'), fill2: rgb('#a81022') })
  m.path('dark', 'Shadow side', 'head', 'M600 88C716 88 772 176 760 268C754 320 722 344 716 396C712 446 660 462 600 462C690 430 672 372 696 316C730 230 700 116 600 88Z', { fill: rgb('#8f0e1e'), o: .7 })
  m.path('glow', 'Highlight', 'head', 'M482 214C486 160 520 126 560 118', { stroke: rgb('#ff8d8a'), thick: 15 })
  ;[[545, 172, 13], [588, 142, 8], [650, 164, 16], [612, 196, 9]].forEach(([x, y, r], i) => m.oval('spot' + i, 'Spot ' + (i + 1), 'head', x, y, r, r, '#8f0e1e'))
  ;[497, 703].forEach((x, i) => m.oval('cheek' + i, 'Cheek ' + (i + 1), 'head', x, 368, 21, 12, '#ff6b6b'))
  m.path('mouth', 'Mouth', 'head', 'M570 392Q600 416 630 392', { stroke: rgb('#4a0a12'), thick: 7 })
  m.group('eyes', 'Eyes', 'head')
  ;[545, 655].forEach((x, i) => { m.oval('eye' + i, 'Eye ' + (i + 1), 'eyes', x, 304, 40, 46, '#ffe9c9', {}, { clip: true }); m.oval('pupil' + i, 'Pupil ' + (i + 1), 'eye' + i, 0, 0, 19, 24, '#2b0f16', {}, { fx: 15, fy: 15 }); m.oval('glint' + i, 'Glint ' + (i + 1), 'eye' + i, 6, -9, 6.5, 6.5, '#ffffff', {}, { fx: 15, fy: 15 }) })
  limb('wave', 'Waving arm', 'oct', 684, 396, 30, 292, 31, -1, { curl: 9, sway: 7, phase: .2, fill: rgb(body), stroke: rgb('#ff9d94') })

  const each = (ids, prop, f) => Object.fromEntries(ids.map((id, i) => [id + '.' + prop, f(i)])), front = ['arm0', 'arm1', 'arm2', 'wave'], rear = ['back0', 'back1', 'back2', 'back3'], ph = [0, .31, .62, .2]
  const ripple = (d, n = 1) => ({ ...each(front, 'phase', i => [[0, ph[i], L], [d, ph[i] + n, L]]), ...each(rear, 'phase', i => [[0, i * .27 + .4, L], [d, i * .27 + .4 + n, L]]) })
  const sea = d => ({ ...each(['stem0', 'stem1', 'stem2', 'stem3', 'stem4'], 'phase', i => [[0, i * .2, L], [d, i * .2 + 1, L]]) })
  const rise = d => Object.fromEntries(bubbles.map(([, y], i) => { const cut = +(d * (y + 40) / 800).toFixed(2); return [`b${i}.y`, [[0, y, L], [cut, -40, L], [cut + .01, 760, L], [d, y, L]]] }))
  const curl = keys => ({ ...each(front, 'curl', () => structuredClone(keys)), ...each(rear, 'curl', () => keys.map(([t, v, e]) => [t, v * .62, e])) }), sway = keys => each([...front, ...rear], 'sway', () => structuredClone(keys))
  const lids = keys => each(['eye0', 'eye1'], 'h', () => keys.map(([t, v, e]) => [t, v, e]))
  doc.anims = [
    { name: 'Idle', dur: 4, loop: true, tracks: { 'oct.y': [[0, 0, S], [2, -26, S], [4, 0, S]], 'head.r': [[0, -2, S], [2, 2, S], [4, -2, S]], 'head.sy': [[0, 1, S], [2, 1.04, S], [4, 1, S]], ...curl([[0, 9, S], [2, 12, S], [4, 9, S]]), ...ripple(4), ...lids([[0, 92, S], [2.7, 92, S], [2.82, 5, S], [2.96, 92, S], [4, 92, S]]), ...rise(4), ...sea(4) } },
    { name: 'Wave', dur: 2.4, loop: false, tracks: { 'oct.y': [[0, 0, S], [1.2, -14, S], [2.4, 0, S]], 'head.r': [[0, -2, O], [.5, 7, S], [1.9, 7, S], [2.4, -2, S]], 'wave.r': [[0, 30, O], [.45, -47, S], [.8, -21, S], [1.15, -49, S], [1.5, -21, S], [1.85, -45, S], [2.4, 30, S]], 'wave.curl': [[0, 9, O], [.45, 4, S], [1.85, 4, S], [2.4, 9, S]], ...ripple(2.4), ...lids([[0, 92, S], [.5, 52, S], [1.9, 52, S], [2.4, 92, S]]), ...sea(2.4) } },
    { name: 'Startled', dur: 1.6, loop: false, tracks: { 'oct.y': [[0, 0, O], [.25, -46, S], [.9, -30, S], [1.6, 0, S]], 'oct.sx': [[0, 1, O], [.14, 1.12, O], [.36, .94, S], [1.6, 1, S]], 'oct.sy': [[0, 1, O], [.14, .86, O], [.36, 1.1, S], [1.6, 1, S]], ...curl([[0, 9, O], [.25, -3, S], [1, 2, S], [1.6, 9, S]]), ...sway([[0, 7, O], [.2, 20, S], [1.6, 7, S]]), ...ripple(1.6, 2), ...lids([[0, 92, O], [.15, 112, S], [1.1, 112, S], [1.6, 92, S]]), ...sea(1.6) } },
    { name: 'Swim', dur: 1.8, loop: true, tracks: { 'oct.y': [[0, 20, O], [.55, -70, S], [1.8, 20, S]], 'oct.r': [[0, 10, S], [.55, 16, S], [1.8, 10, S]], 'head.sy': [[0, 1.08, O], [.45, .93, S], [1.8, 1.08, S]], ...curl([[0, 14, O], [.5, -2, S], [1.8, 14, S]]), ...ripple(1.8), ...rise(1.8), ...sea(1.8) } },
  ]
  doc.moves = [['Idle', 'Wave', 'on', 'Wave', .25], ['Wave', 'Idle', 'end', '', .3], ['Idle', 'Startled', 'on', 'Poke', .08], ['Startled', 'Idle', 'end', '', .35], ['Idle', 'Swim', 'on', 'Swimming', .5], ['Swim', 'Idle', 'off', 'Swimming', .5]].map(([from, to, when, input, mix]) => ({ from, to, when, input, mix }))
  for (const [id, x, y] of [['sea', 600, 375], ['kelp', 600, 700], ['sand', 600, 700], ['bub', 600, 375], ['back', 600, 410], ['arms', 600, 410], ['eyes', 600, 304], ['head', 600, 440], ['oct', 600, 330]]) m.pivot(id, x, y)
  return doc
}
