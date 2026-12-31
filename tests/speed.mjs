// Measures 100 copies in a windowless Chrome: node tests/speed.mjs http://localhost:8174 /tmp/empty-folder
// Needs bench.html (in this folder), index.html, animablood.js and before.js (the build to compare with) served at that address.
import { spawn } from 'node:child_process'
const [, , at, home] = process.argv, wait = ms => new Promise(r => setTimeout(r, ms))
const chrome = spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', ['--headless=new', '--remote-debugging-port=9377', `--user-data-dir=${home}`, '--window-size=1440,1200', '--force-device-scale-factor=2', '--use-angle=metal', '--no-first-run', 'about:blank'], { stdio: 'ignore' })
try {
  let tab; for (let i = 0; i < 40 && !tab; i++) { await wait(250); tab = await fetch('http://127.0.0.1:9377/json').then(r => r.json()).then(l => l.find(t => t.type === 'page')).catch(() => 0) }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r)
  let n = 0; const waiting = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result) }
  const send = (method, params = {}) => new Promise(r => { waiting.set(++n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  const run = async code => { const r = await send('Runtime.evaluate', { expression: code, awaitPromise: true, returnByValue: true }); return r.exceptionDetails ? r.exceptionDetails.exception?.description : r.result.value }
  await send('Page.navigate', { url: at + '/index.html' }); await wait(4000)
  await run(`for (const n of ['octo', 'dash']) { document.querySelector('[data-do=' + n + ']').click(); localStorage.setItem('bench-' + n, btoa(Array.from(animablood.pack(), b => String.fromCharCode(b)).join(''))) }`)
  console.log(await run(`(()=>{const g=document.createElement('canvas').getContext('webgl'),x=g.getExtension('WEBGL_debug_renderer_info');return g.getParameter(x.UNMASKED_RENDERER_WEBGL)})()`))
  for (let round = 0; round < 2; round++) for (const q of ['dash&before', 'dash', 'octo&before', 'octo']) {
    await send('Page.navigate', { url: `${at}/bench.html?${q}` }); await wait(5500)
    const m = await run('measure(4000)'); console.log(q.padEnd(12), JSON.stringify(m))
  }
} finally { chrome.kill() }
