// Makes one GIF, then goes away: a fresh engine each time gives its memory back.
let wasm, at, bytes, job
onmessage = async ({ data }) => {
  try {
    if (data.engine) {
      job = data
      wasm = (await WebAssembly.instantiate(data.engine, { env: { tick: n => postMessage({ done: n }) } })).exports
      wasm.__wasm_call_ctors?.()
      bytes = job.w * job.h * 3
      at = wasm.blood_alloc(bytes * job.count, 16) >>> 0
      if (!at) throw new Error('out of memory')
      return postMessage({ ready: true })
    }
    if (data.frame) return void new Uint8Array(wasm.memory.buffer, at + data.i * bytes, bytes).set(data.frame)
    // Packed pixels take 12 bits at most, and each frame may bring its own colours.
    const room = Math.ceil(job.count * (bytes / 2 * 1.02 + 900) + 1000)
    const to = wasm.blood_alloc(room, 16) >>> 0
    if (!to) throw new Error('out of memory')
    const n = wasm.make_gif(at, bytes * job.count, job.w, job.h, job.fps, job.quality, to, room) >>> 0
    if (!n) throw new Error('no gif')
    const gif = new Uint8Array(wasm.memory.buffer, to, n).slice()
    postMessage({ gif }, [gif.buffer])
  } catch (e) {
    postMessage({ error: String(e) })
  }
}
