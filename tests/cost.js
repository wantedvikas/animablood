// The whole cost of one frame of 100 copies, graphics card included, in milliseconds. Keeps the quickest of many
// frames, so other programs on the computer don't spoil it. `patch` can switch off one kind of drawing.
globalThis.costTest = async (file, name, patch = '', N = 100, W = 278) => {
  const m = await import(file), e = await m.engine(), art = m.open(Uint8Array.from(atob(localStorage.getItem('bench-' + name)), c => c.charCodeAt(0)).buffer), doc = e.load(art.words), k = W / art.words[1], H = Math.round(art.words[2] * k)
  const all = [...Array(N)].map(() => ({ i: e.create(doc), p: m.Painter && new m.Painter, c: Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d') }))
  const paint = () => { for (const s of all) { e.step(s.i, 1 / 60, 300, 300); const l = e.list(s.i); if (s.p) s.p.paint(s.c, l, art.texts, k); else { s.c.setTransform(1, 0, 0, 1, 0, 0); s.c.clearRect(0, 0, W, H); m.draw(s.c, l, art.texts, k, 0, 0) } } }
  // Reading one pixel of a fresh canvas that all 100 were drawn on waits for the card to finish.
  const finish = () => { const f = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }).getContext('2d'); for (const s of all) f.drawImage(s.c.canvas, 0, 0, 8, 8); f.getImageData(0, 0, 1, 1) }
  for (let f = 0; f < 230; f++) for (const s of all) e.step(s.i, 1 / 60, 300, 300)
  for (let f = 0; f < 30; f++) { paint(); finish() }
  const P = CanvasRenderingContext2D.prototype, keep = Object.getOwnPropertyDescriptors(P); new Function('P', patch)(P)
  const script = [], total = []
  for (let f = 0; f < 60; f++) { await new Promise(requestAnimationFrame); const a = performance.now(); paint(); const b = performance.now(); finish(); script.push(b - a); total.push(performance.now() - a) }
  Object.defineProperties(P, keep); for (const s of all) { e.drop(s.i); s.p?.clear() }
  const low = a => +a.sort((x, y) => x - y)[3].toFixed(1)
  return { script: low(script), total: low(total), middle: +total[30].toFixed(1) }
}
