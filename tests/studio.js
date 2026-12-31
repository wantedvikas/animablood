// Runs inside the open studio page (paste into the console, or load it from a test page).
// Drives the real buttons, stage and timeline, then checks the file that results.
globalThis.studioTest = async () => {
  const $ = i => document.getElementById(i), S = $('stage'), wait = ms => new Promise(r => setTimeout(r, ms)), res = {}, ok = (n, v) => { res[n] = v === true ? 'ok' : 'FAIL ' + JSON.stringify(v) }
  S.setPointerCapture = () => {}
  const A = animablood, D = () => A.doc, last = () => D().layers.at(-1), fresh = () => D().layers.find(l => l.id === document.querySelector('.row.on [data-sel]')?.dataset.sel)
  const lens = () => { const W = S.clientWidth, H = S.clientHeight, k = Math.min((W - 40) / D().w, (H - 90) / D().h), r = S.getBoundingClientRect(); return p => [r.left + W / 2 + (p[0] - D().w / 2) * k, r.top + H / 2 - 4 + (p[1] - D().h / 2) * k] }
  const ev = (el, n, [x, y], o = {}) => el.dispatchEvent(new PointerEvent(n, { bubbles: true, clientX: x, clientY: y, pointerId: 1, buttons: n === 'pointerup' ? 0 : 1, detail: 1, ...o }))
  const pull = (a, b, o) => { const L = lens(); ev(S, 'pointerdown', L(a), o); ev(S, 'pointermove', L([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]), o); ev(S, 'pointermove', L(b), o); ev(S, 'pointerup', L(b), o) }
  const press = q => document.querySelector(q).click(), key = (k, o) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, ...o })), tool = v => press(`#tools [data-v=${v}]`), near = (a, b, d = 1.5) => Math.abs(a - b) < d || [a, b]
  const type = (id, v) => { const i = $(id); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })) }, box = id => A.eng.frame(A.inst, order().indexOf(id)).slice(0, 4)
  const order = () => { const out = [], go = up => { for (const l of D().layers) if (l.up === up) { out.push(l.id); go(l.id) } }; go(null); return out }
  press('[data-do=new]'); press('[data-v=design]')
  tool('rect'); pull([100, 100], [300, 200]); const r = last().id
  ok('draw a rectangle', near(last().p.w, 200) === true && near(last().p.h, 100))
  pull([200, 150], [260, 190]); ok('move it', near(last().p.x, 260))
  await wait(50); pull([360, 240], [410, 265]); ok('resize by a corner', near(last().p.w, 300, 3))
  await wait(50); { const b = box(r), L = lens(), top = L([260, b[1]]); const q = [260, b[1] - 22 / ((L([1, 0])[0] - L([0, 0])[0]))]; pull(q, [600, 190]); ok('turn by the handle', near(last().p.r, 90, 2)) }
  tool('limb'); pull([700, 200], [700, 500]); ok('draw a limb', last().kind === 'limb' && near(last().p.r, 90))
  press('[data-do=group]'); const g = fresh(); ok('group it', g.kind === 'group' && last().up === g.id)
  press('[data-do=twin]'); ok('duplicate a group', D().layers.filter(l => l.kind === 'limb').length === 2)
  key('z', { metaKey: true }); ok('undo', D().layers.filter(l => l.kind === 'limb').length === 1)
  key('z', { metaKey: true, shiftKey: true }); ok('redo', D().layers.filter(l => l.kind === 'limb').length === 2)
  // Reparenting keeps the picture still.
  press(`[data-sel="${g.id}"]`); type('p-r', 30); type('p-x', 500); await wait(60)
  const was = box(r); { const data = new DataTransfer(), from = document.querySelector(`[data-row="${r}"]`), to = document.querySelector(`[data-row="${g.id}"]`), b = to.getBoundingClientRect(), at = { bubbles: true, cancelable: true, dataTransfer: data, clientX: b.left + 20, clientY: b.top + b.height / 2 }; from.dispatchEvent(new DragEvent('dragstart', at)); to.dispatchEvent(new DragEvent('dragover', at)); to.dispatchEvent(new DragEvent('drop', at)); await wait(80) }
  ok('drop into a turned group without moving', D().layers.find(l => l.id === r).up === g.id && was.every((v, i) => Math.abs(v - box(r)[i]) < 1.5) || [was, box(r)])
  // Animate
  press('[data-v=animate]'); press(`[data-sel="${g.id}"]`); $('first').click()
  const lane = document.querySelector('#ruler .lane').getBoundingClientRect(), scrub = u => { ev(document.querySelector('#ruler .lane'), 'pointerdown', [lane.left + lane.width * u, lane.top + 5]); dispatchEvent(new PointerEvent('pointerup')) }
  scrub(0); press('[data-kf=x]'); scrub(.5); type('p-x', 800); await wait(60)
  const tr = () => D().anims[0].tracks[g.id + '.x']
  ok('keyframes from the inspector', tr()?.length === 2 && near(tr()[1][0], 1, .02) === true && tr()[1][1] === 800)
  { const k = document.querySelector(`[data-key="${g.id}.x"][data-j="1"]`), b = k.getBoundingClientRect(); ev(k, 'pointerdown', [b.left + 5, b.top + 5]); dispatchEvent(new PointerEvent('pointermove', { clientX: lane.left + lane.width * .75, clientY: b.top, buttons: 1 })); dispatchEvent(new PointerEvent('pointerup')) }
  ok('drag a keyframe', near(tr()[1][0], 1.5, .03))
  press(`[data-key="${g.id}.x"][data-j="0"]`); ev(document.querySelector(`[data-key="${g.id}.x"][data-j="0"]`), 'pointerdown', [0, 0]); dispatchEvent(new PointerEvent('pointerup')); await wait(30)
  document.querySelectorAll('[data-ease]')[0].click(); ok('easing preset', JSON.stringify(tr()[0][2]) === '[0,0,1,1]')
  // Interact
  press('[data-do=addanim]'); press('[data-v=interact]'); press('[data-do=addtrigger]')
  { const n = document.querySelector('[data-link="0"]'), b = document.querySelector('[data-node="1"]').getBoundingClientRect(); ev(n, 'pointerdown', [0, 0]); dispatchEvent(new PointerEvent('pointermove', { clientX: b.left + 40, clientY: b.top + 15, buttons: 1 })); dispatchEvent(new PointerEvent('pointerup')) }
  ok('add a transition', D().moves.length === 1); type('mwhen', 'on|Trigger'); press('[data-node="0"]'); ev(document.querySelector('[data-node="0"]'), 'pointerdown', [0, 0]); dispatchEvent(new PointerEvent('pointerup')); await wait(80)
  press('[data-fire]'); await wait(200); ok('a trigger runs it', $('which').textContent === D().anims[1].name)
  // Files
  const copy = A.check(JSON.parse(JSON.stringify(D()))); ok('a saved file opens the same', JSON.stringify(copy.layers.map(l => l.id)) === JSON.stringify(D().layers.map(l => l.id)) && JSON.stringify(copy.anims) === JSON.stringify(D().anims))
  const refuse = f => { const d = JSON.parse(JSON.stringify(D())); f(d); try { A.check(d); return false } catch { return true } }
  ok('damaged files are refused', refuse(d => { d.layers[0].id = '"><img>' }) && refuse(d => { d.layers[1].up = d.layers[1].id }) && refuse(d => { d.anims = [] }) && refuse(d => { delete d.v }))
  const art = A.artwork('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><style>.a{fill:#00ff00}</style><script>window.HACKED=1<\/script><g id="G" transform="translate(10 0)" onclick="window.HACKED=1"><rect class="a" width="20" height="10"/><circle cx="50" cy="50" r="10" fill="none" stroke="red" stroke-width="2" onload="window.HACKED=1"/></g><path d="M0 0a5 5 0 01-2 0z"/></svg>')
  const rect = art.find(l => l.name === 'Rectangle'), circle = art.find(l => l.name === 'Circle'), G = art.find(l => l.name === 'G')
  ok('SVG import', rect.p.fill === 0x00ff00 && circle.p.stroke === 0xff0000 && circle.p.fill === -1 && near(G.p.x + rect.p.x, 600 + (20 - 50) * 6) === true && near(circle.p.thick, 12) === true && !window.HACKED || [rect.p, circle.p, G.p])
  const s = A.outlines('M0 0h10v10H0z M5 5a5 5 0 1 0 10 0'); ok('path reader', s.length === 2 && s[0].closed && s[0].pts.length === 4 && near(Math.max(...s[1].pts.map(p => p[1])), 10, .1) === true || s)
  return res
}
