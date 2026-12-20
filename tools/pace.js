'use strict';

// Pace check: round length, combos/whiffs/blocks per minute, time spent per state, spacing.
// Usage: node tools/pace.js [fighterA fighterB] [seed]   (no fighters = a few built-in pairings)
const fs = require('fs');
const path = require('path');
const { newQuickJSWASMModuleFromVariant } = require('quickjs-emscripten-core');
const variant = require('@jitl/quickjs-wasmfile-release-sync').default;
const { runMatch } = require('../src/runner.js');

(async () => {
  const Q = await newQuickJSWASMModuleFromVariant(variant);
  const args = process.argv.slice(2);
  const seed = Number(args.find(x => /^\d+$/.test(x))) || 7;
  const ids = args.filter(x => !/^\d+$/.test(x));
  const pairs = ids.length >= 2 ? [[ids[0], ids[1]]]
    : [['claude', 'contestants/gemini.js'], ['contestants/gpt.js', 'contestants/grok.js'], ['claude', 'ninja'], ['contestants/gemini.js', 'contestants/gpt.js']];
  const src = id => fs.readFileSync(fs.existsSync(id) ? id : path.join(__dirname, '../fighters', id + '.js'), 'utf8');
  for (const [a, b] of pairs) {
    const all = runMatch(Q, [src(a), src(b)], seed).match.frames.filter(f => f.phase === 'fight');
    const F = [];
    for (const f of all) {
      if (f.freeze && F.length) F[F.length - 1] = { ...F[F.length - 1], ev: F[F.length - 1].ev.concat(f.ev) };
      else F.push(f);
    }
    const rounds = new Set(all.map(f => f.round)).size;
    const n = F.length, sec = n / 60;
    const st = [{}, {}], flips = [0, 0], dirFlips = [0, 0], dist = { '<100': 0, '100-200': 0, '200-350': 0, '>350': 0 };
    let hits = 0, blocks = 0, gaps = [], lastEv = 0, moves = 0, whiffs = 0, openers = 0;
    for (let k = 1; k < n; k++) {
      const f = F[k], g = F[k - 1];
      for (let i = 0; i < 2; i++) {
        const s = f.p[i].st;
        st[i][s] = (st[i][s] || 0) + 1;
        if (s !== g.p[i].st) flips[i]++;
        const w = x => (x === 'walk_f' ? 1 : x === 'walk_b' ? -1 : 0);
        if (w(s) && w(g.p[i].st) && w(s) !== w(g.p[i].st)) dirFlips[i]++;
      }
      const d = Math.abs(f.p[0].x - f.p[1].x);
      dist[d < 100 ? '<100' : d < 200 ? '100-200' : d < 350 ? '200-350' : '>350']++;
      for (const e of f.ev) {
        if (e.type === 'hit') { hits++; if (e.combo === 1) openers++; }
        if (e.type === 'whiff') whiffs++;
        if (e.type === 'block') blocks++;
        if (e.type === 'move') moves++;
        if (e.type === 'hit' || e.type === 'block') { gaps.push(k - lastEv); lastEv = k; }
      }
    }
    gaps.sort((x, y) => x - y);
    const pct = o => Object.entries(o).sort((x, y) => y[1] - x[1]).slice(0, 6).map(([k, v]) => `${k} ${Math.round(v / n * 100)}%`).join(', ');
    console.log(`\n${a} vs ${b}: ${sec.toFixed(0)}s of fighting over ${rounds} rounds (${(sec / rounds).toFixed(1)}s/round)`);
    console.log(`  combos started/min ${(openers / sec * 60).toFixed(0)}  whiffs/min ${(whiffs / sec * 60).toFixed(0)}  avg hits per combo ${(hits / Math.max(1, openers)).toFixed(1)}`);
    console.log(`  hits/min ${(hits / sec * 60).toFixed(0)}  blocks/min ${(blocks / sec * 60).toFixed(0)}  moves/min ${(moves / sec * 60).toFixed(0)}  median gap between contacts ${(gaps[gaps.length >> 1] / 60).toFixed(2)}s`);
    console.log(`  state changes/sec P1 ${(flips[0] / sec).toFixed(1)} P2 ${(flips[1] / sec).toFixed(1)}   walk direction flips/sec P1 ${(dirFlips[0] / sec).toFixed(2)} P2 ${(dirFlips[1] / sec).toFixed(2)}`);
    console.log(`  distance: ${Object.entries(dist).map(([k, v]) => `${k} ${Math.round(v / n * 100)}%`).join(', ')}`);
    console.log(`  P1 states: ${pct(st[0])}`);
    console.log(`  P2 states: ${pct(st[1])}`);
  }
})();
