'use strict';

// Usage: node tools/duel.js <fighterA> <fighterB> [seed] [--draw]
const fs = require('fs');
const path = require('path');
const { newQuickJSWASMModuleFromVariant } = require('quickjs-emscripten-core');
const variant = require('@jitl/quickjs-wasmfile-release-sync').default;
const { runMatch, loadFighter } = require('../src/runner.js');
const ArenaViews = require('../src/views.js');

async function duel(a, b, seed, { checkDraw = false } = {}) {
  const QJS = await newQuickJSWASMModuleFromVariant(variant);
  const src = id => fs.readFileSync(fs.existsSync(id) ? id : path.join(__dirname, '../fighters', id + '.js'), 'utf8');
  const sources = [src(a), src(b)];
  const t0 = Date.now();
  const r = runMatch(QJS, sources, seed);
  if (!r.ok) throw new Error(`P${r.slot + 1} ${r.stage}: ${r.error}`);
  const ms = Date.now() - t0;
  const m = r.match;
  const counts = {};
  const moveUse = [{}, {}];
  const errors = [];
  for (const f of m.frames) {
    for (const e of f.ev) {
      counts[e.type] = (counts[e.type] || 0) + 1;
      if (e.type === 'move') moveUse[e.owner][e.name] = (moveUse[e.owner][e.name] || 0) + 1;
      if (e.type === 'error' && errors.length < 3) errors.push(`P${e.owner + 1}@${f.t}: ${e.message}`);
    }
  }
  let drawInfo = null;
  if (checkDraw) {
    const sbs = sources.map((s, i) => loadFighter(QJS, s, seed, i));
    let maxCmds = 0, drawErrors = [], t1 = Date.now();
    for (let k = 0; k < m.frames.length; k += 3) {
      const f = m.frames[k];
      for (let i = 0; i < 2; i++) {
        const d = sbs[i].sb.draw(ArenaViews.drawView(f, i, m.defs), ArenaViews.projViews(f, i));
        if (!d.ok) { if (drawErrors.length < 3) drawErrors.push(`P${i + 1}@${f.t}: ${d.error}`); }
        else maxCmds = Math.max(maxCmds, d.body.length);
      }
    }
    sbs.forEach(x => x.sb.dispose());
    drawInfo = { maxCmds, drawErrors, ms: Date.now() - t1 };
  }
  return { m, ms, counts, moveUse, errors, drawInfo };
}

if (require.main === module) {
  const args = process.argv.slice(2);
  const [a, b, seed] = args.filter(x => !x.startsWith('--'));
  duel(a, b, Number(seed) || 20261220, { checkDraw: args.includes('--draw') }).then(({ m, ms, counts, moveUse, errors, drawInfo }) => {
    const s = m.summary();
    const [p0, p1] = s.players;
    const w = s.result.winner;
    console.log(`${p0.name} vs ${p1.name}: winner=${w < 0 ? 'draw' : s.players[w].name} rounds=${s.result.wins.join('-')} frames=${s.frames} sim=${ms}ms`);
    for (const p of s.players) {
      console.log(`  ${p.name}: dmg=${p.damage} hits=${p.hits} maxCombo=${p.maxCombo} counter=${p.counters} punish=${p.punishes} throws=${p.throws} blocks=${p.blocks} supers=${p.supers} specials=${p.specials} proj=${p.projectiles} errors=${p.errors}`);
    }
    console.log(`  events=${JSON.stringify(counts)}`);
    console.log(`  P1 moves=${JSON.stringify(moveUse[0])}`);
    console.log(`  P2 moves=${JSON.stringify(moveUse[1])}`);
    if (errors.length) console.log(`  errors: ${errors.join(' | ')}`);
    if (drawInfo) console.log(`  draw: maxCmds=${drawInfo.maxCmds} ${drawInfo.ms}ms errors=${drawInfo.drawErrors.join(' | ') || 'none'}`);
  }).catch(err => { console.error(err); process.exit(1); });
}

module.exports = { duel };
