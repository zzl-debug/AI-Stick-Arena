'use strict';

// Headless Edge: open index.html, wait for the match, then screenshot key moments into v3/shots/.
// Usage: node tools/capture.js [p1] [p2] [seed]
const { spawn } = require('child_process');
const os = require('os');
const path = require('path');
const fs = require('fs');

const [p1, p2, seedArg] = process.argv.slice(2);
const target = path.resolve(__dirname, '../index.html');
const fileUrl = 'file:///' + target.replace(/\\/g, '/');
const outDir = path.resolve(__dirname, '../shots');
fs.mkdirSync(outDir, { recursive: true });
const edgePath = [
  'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
].find(p => fs.existsSync(p));
const port = 9240 + (process.pid % 50);
const userDataDir = path.join(os.tmpdir(), 'arena-v3-shot-' + process.pid);
const child = spawn(edgePath, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--hide-scrollbars', '--autoplay-policy=no-user-gesture-required',
  '--window-size=1360,1300', `--remote-debugging-port=${port}`, `--user-data-dir=${userDataDir}`, fileUrl
], { stdio: 'ignore' });

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function main() {
  for (let i = 0; i < 60; i++) {
    try { const r = await fetch(`http://127.0.0.1:${port}/json/list`); if (r.ok) break; } catch {}
    await sleep(150);
  }
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json();
  const page = tabs.find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let seq = 1;
  const call = (method, params = {}) => new Promise(res => {
    const id = seq++;
    const fn = ev => { const m = JSON.parse(ev.data); if (m.id === id) { ws.removeEventListener('message', fn); res(m); } };
    ws.addEventListener('message', fn);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evalJs = async expr => (await call('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true })).result?.result?.value;
  const errors = [];
  await call('Runtime.enable');
  await call('Log.enable');
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC: ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG: ' + m.params.entry.text);
  });

  await sleep(400);
  if (p1 || p2 || seedArg) {
    await evalJs(`(() => {
      ${p1 ? `document.getElementById('pick0').value = ${JSON.stringify(p1)}; document.getElementById('pick0').dispatchEvent(new Event('change'));` : ''}
      ${p2 ? `document.getElementById('pick1').value = ${JSON.stringify(p2)}; document.getElementById('pick1').dispatchEvent(new Event('change'));` : ''}
      ${seedArg ? `document.getElementById('seed').value = ${JSON.stringify(seedArg)}; document.getElementById('restartBtn').click();` : ''}
    })()`);
  }
  for (let i = 0; i < 120; i++) {
    const done = await evalJs(`!!(window.__arena && window.__arena.state() && window.__arena.state().done)`);
    if (done) break;
    await sleep(250);
  }
  // Pick interesting frames.
  const picks = await evalJs(`(() => {
    const M = window.__arena.state();
    const F = M.frames;
    const out = {};
    const find = (pred, from = 0) => { for (let i = from; i < F.length; i++) if (pred(F[i], i)) return i; return -1; };
    out.intro = find(f => f.phase === 'intro' && f.pf === 70);
    out.startup = find(f => f.phase === 'fight' && f.p.some((p, i) => p.mv && p.mv.ph === 'startup' && M.defs[i].moves[p.mv.id].kind === 'special' && p.mv.fr === Math.max(1, M.defs[i].moves[p.mv.id].startup - 2)));
    out.active = find(f => f.phase === 'fight' && !f.freeze && f.p.some((p, i) => p.hit.length && M.defs[i].moves[p.mv.id].kind !== 'normal'));
    out.hit = find(f => f.ev.some(e => e.type === 'hit' && e.damage >= 60 && !e.ko));
    if (out.hit >= 0) out.hit += 2;
    out.combo = find(f => f.p.some(p => p.combo >= 4));
    if (out.combo >= 0) out.combo += 1;
    out.block = find(f => f.ev.some(e => e.type === 'block'));
    if (out.block >= 0) out.block += 2;
    out.super = find(f => f.freeze === 'super' && f.ev.length === 0 && F[Math.max(0, f.t - 14)] && F[f.t - 14].freeze === 'super');
    out.throw = find(f => f.ev.some(e => e.type === 'throw'));
    if (out.throw >= 0) out.throw += 10;
    out.ko = find(f => f.phase === 'ko' && f.pf === 30);
    out.end = find(f => f.phase === 'end' && f.pf === 40);
    out.total = F.length;
    return out;
  })()`);
  console.log('PICKS', JSON.stringify(picks));
  const rect = await evalJs(`(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; })()`);
  const saved = [];
  for (const [name, idx] of Object.entries(picks)) {
    if (name === 'total' || idx < 0) continue;
    await evalJs(`window.__arena.seek(${idx})`);
    await sleep(450);
    const shot = await call('Page.captureScreenshot', { format: 'png', clip: { x: rect.x, y: rect.y, width: rect.w, height: rect.h, scale: 1 } });
    const file = path.join(outDir, `${name}.png`);
    fs.writeFileSync(file, Buffer.from(shot.result.data, 'base64'));
    saved.push(name);
  }
  await evalJs(`window.__arena.seek(${picks.hit >= 0 ? picks.hit : 300})`);
  await evalJs(`document.getElementById('frameData').open = true`);
  const audioCheck = await evalJs(`(async () => {
    try {
      const a = ArenaAudio.create(); a.unlock(); await new Promise(r => setTimeout(r, 200));
      const M = window.__arena.state(); const seen = new Set();
      for (let k = 0; k < M.frames.length; k += 4) { a.playFrames(M.frames, k - 4, k, M.defs); M.frames[k].ev.forEach(e => seen.add(e.type)); }
      return 'ok ' + [...seen].sort().join(',');
    } catch (e) { return 'FAIL ' + e.message; }
  })()`);
  console.log('AUDIO', audioCheck);
  await sleep(400);
  const full = await call('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  fs.writeFileSync(path.join(outDir, 'page.png'), Buffer.from(full.result.data, 'base64'));
  const st = await evalJs(`(() => { const M = window.__arena.state(); return { frames: M.frames.length, drawErrors: M.drawErrors, result: M.summary && M.summary.result, status: document.getElementById('status').textContent }; })()`);
  console.log('STATE', JSON.stringify(st));
  console.log('SAVED', saved.join(', '));
  console.log('ERRORS', errors.length ? errors.slice(0, 6).join('\n') : 'NONE');
  ws.close();
  child.kill();
  await sleep(300);
  try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
}

main().catch(err => { console.error(err); child.kill(); process.exit(1); });
