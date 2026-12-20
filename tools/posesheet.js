'use strict';

// Renders every state and move phase of a fighter into one image: v3/shots/poses_<id>.png
// Usage: node tools/posesheet.js <fighterId>
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { newQuickJSWASMModuleFromVariant } = require('quickjs-emscripten-core');
const variant = require('@jitl/quickjs-wasmfile-release-sync').default;
const { loadFighter } = require('../src/runner.js');
const FightEngine = require('../src/engine.js');

const arg = process.argv[2] || 'claude';
const id = arg;
const tag = path.basename(arg, '.js');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function view(state, extra = {}) {
  return Object.assign({
    tick: 40, round: 1, phase: 'fight', frozen: null, state, stateFrame: 6, airborne: false,
    vx: 0, vy: 0, hp: 1000, meter: 0, stun: 10, stunMax: 20, guard: null, invulnerable: false, height: 130,
    move: null, enemy: { dx: 160, dy: 0, state: 'idle' }
  }, extra);
}

async function main() {
  const QJS = await newQuickJSWASMModuleFromVariant(variant);
  const src = fs.readFileSync(fs.existsSync(id) ? id : path.join(__dirname, '../fighters', id + '.js'), 'utf8');
  const l = loadFighter(QJS, src, 1, 0);
  if (!l.ok) throw new Error(l.error);
  const def = FightEngine.normFighter(l.def, 0);
  const cells = [];
  const add = (label, v, boxes = []) => {
    const d = l.sb.draw(v, []);
    cells.push({ label, cmds: d.ok ? d.body : [], err: d.ok ? null : d.error, boxes, h: def.body.height, crouch: def.body.crouchHeight });
  };
  add('idle', view('idle'));
  add('walk_f', view('walk_f', { stateFrame: 8 }));
  add('crouch', view('crouch'));
  add('guard', view('guard', { guard: 'high' }));
  add('guard_low', view('guard_low', { guard: 'low' }));
  add('jump', view('air', { airborne: true }));
  add('dash', view('dash', { vx: 9 }));
  add('hitstun', view('hitstun'));
  add('win', view('win'));
  for (const m of Object.values(def.moves)) {
    const air = m.stance === 'air';
    const sample = [
      ['起手', Math.max(1, Math.round(m.startup * 0.5))],
      ['前摇末', m.startup],
      ['判定', m.startup + 1],
      ['收招', m.startup + m.active + Math.ceil(m.recovery / 2)]
    ];
    for (const [tag, fr] of sample) {
      const phase = fr <= m.startup ? 'startup' : fr <= m.startup + m.active ? 'active' : 'recovery';
      const v = view('move', {
        airborne: air,
        move: { id: m.id, name: m.name, kind: m.kind, frame: fr, phase, startup: m.startup, active: m.active, recovery: m.recovery, total: m.total, progress: fr / m.total, connected: null }
      });
      const boxes = m.hitboxes.filter(b => fr >= b.frames[0] && fr <= b.frames[1]).map(b => [b.x - b.w / 2, b.y - b.h / 2, b.w, b.h]);
      add(`${m.name} · ${tag}`, v, boxes);
    }
  }
  l.sb.dispose();

  const renderJs = fs.readFileSync(path.join(__dirname, '../src/render.js'), 'utf8');
  const perPage = 18;
  const pages = [];
  for (let k = 0; k < cells.length; k += perPage) pages.push(cells.slice(k, k + perPage));
  for (let pi = 0; pi < pages.length; pi++) await renderPage(pages[pi], renderJs, `../shots/poses_${tag}_${pi + 1}.png`);
  console.log('pages', pages.length, 'cells', cells.length);
}

async function renderPage(cells, renderJs, outRel) {
  const cols = 6, cw = 260, ch = 250;
  const rows = Math.ceil(cells.length / cols);
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{margin:0;background:#160c26}</style></head><body>
<canvas id="c" width="${cols * cw}" height="${rows * ch}"></canvas>
<script>${renderJs}</script>
<script>
const cells = ${JSON.stringify(cells)};
const c = document.getElementById('c'), ctx = c.getContext('2d');
cells.forEach((cell, i) => {
  const x = (i % ${cols}) * ${cw}, y = Math.floor(i / ${cols}) * ${ch};
  ctx.fillStyle = (i % 2) ? '#22143a' : '#1d1133'; ctx.fillRect(x, y, ${cw}, ${ch});
  ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.beginPath(); ctx.moveTo(x, y + 200); ctx.lineTo(x + ${cw}, y + 200); ctx.stroke();
  ctx.save(); ctx.translate(x + 90, y + 200); ctx.scale(1, -1);
  ctx.strokeStyle = 'rgba(90,255,140,0.5)'; ctx.strokeRect(-23, 0, 46, cell.h);
  ArenaRender.execCmds(ctx, cell.cmds, 1);
  ctx.fillStyle = 'rgba(255,60,90,0.3)'; ctx.strokeStyle = '#ff3d5a';
  for (const b of cell.boxes) { ctx.fillRect(b[0], b[1], b[2], b[3]); ctx.strokeRect(b[0], b[1], b[2], b[3]); }
  ctx.restore();
  ctx.fillStyle = cell.err ? '#ff6b6b' : '#e8dcff'; ctx.font = '600 13px Microsoft YaHei';
  ctx.fillText(cell.err ? 'ERR ' + cell.err.slice(0, 30) : cell.label, x + 8, y + 222);
});
</script></body></html>`;
  const tmp = path.join(os.tmpdir(), `posesheet-${process.pid}.html`);
  fs.writeFileSync(tmp, html);
  const edge = ['C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe', 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'].find(p => fs.existsSync(p));
  const port = 9300 + (process.pid % 50);
  const udd = path.join(os.tmpdir(), 'posesheet-edge-' + process.pid);
  const child = spawn(edge, ['--headless=new', '--disable-gpu', `--window-size=${cols * cw},${rows * ch}`, `--remote-debugging-port=${port}`, `--user-data-dir=${udd}`, 'file:///' + tmp.replace(/\\/g, '/')], { stdio: 'ignore' });
  for (let i = 0; i < 60; i++) { try { if ((await fetch(`http://127.0.0.1:${port}/json/list`)).ok) break; } catch {} await sleep(150); }
  const page = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  await sleep(500);
  const shot = await new Promise(res => {
    ws.addEventListener('message', ev => { const m = JSON.parse(ev.data); if (m.id === 1) res(m); });
    ws.send(JSON.stringify({ id: 1, method: 'Page.captureScreenshot', params: { format: 'png', clip: { x: 0, y: 0, width: cols * cw, height: rows * ch, scale: 1 } } }));
  });
  const out = path.resolve(__dirname, outRel);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.result.data, 'base64'));
  ws.close(); child.kill();
  await sleep(300);
  try { fs.rmSync(udd, { recursive: true, force: true }); fs.rmSync(tmp); } catch {}
}

main().catch(e => { console.error(e); process.exit(1); });
