// Paints frames with and without kept pictures and compares every pixel. Soft edges may round differently; a stale picture shows as thousands of values.
// Both canvases must be drawn the same way: software and graphics-card drawing differ on their own.
globalThis.sameTest = async (bytes, W = 600, frames = 400, other = './animablood.js') => {
  const { engine, open, draw, Painter } = await import('./animablood.js'), e = await engine(), art = open(bytes), inst = e.create(e.load(art.words)), k = W / art.words[1], H = Math.round(W * art.words[2] / art.words[1])
  // `other` compares with an older build, which has its own engine.
  const o = await import(other), e2 = await o.engine(), inst2 = e2.create(e2.load(art.words))
  const make = () => Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d', { willReadFrequently: false })
  const a = make(), b = make(), p = new Painter; let worst = 0, off = 0, most = 0, kept = 0, looked = 0
  for (let f = 0; f < frames; f++) {
    if (f % 90 === 60) for (const [n, i] of [[e, inst], [e2, inst2]]) n.set(i, (f / 90 | 0) % art.inputs.length, true)
    e.step(inst, 1 / 30, 300 + f, 300); e2.step(inst2, 1 / 30, 300 + f, 300); const l = e.list(inst); p.paint(a, l, art.texts, k); kept += p.kept.length > 0
    if (f % 5) continue
    b.setTransform(1, 0, 0, 1, 0, 0); b.clearRect(0, 0, W, H); o.draw(b, e2.list(inst2), art.texts, k, 0, 0); looked++
    const x = a.getImageData(0, 0, W, H).data, y = b.getImageData(0, 0, W, H).data
    const before = off
    for (let i = 0; i < x.length; i++) { const d = Math.abs(x[i] - y[i]); if (d > worst) worst = d; if (d > 3) off++ }
    most = Math.max(most, off - before)
  }
  e.drop(inst); e2.drop(inst2); p.clear()
  return { ok: most < W * H * 4 / 2000, worst, mostValuesOffByOver3: most, valuesPerFrame: W * H * 4, framesCompared: looked, framesWithKeptPictures: kept }
}
