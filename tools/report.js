'use strict';

// Frame-data health report for a fighter.
// Usage: node tools/report.js <fighterId | path/to/fighter.js>
const fs = require('fs');
const path = require('path');
const { newQuickJSWASMModuleFromVariant } = require('quickjs-emscripten-core');
const variant = require('@jitl/quickjs-wasmfile-release-sync').default;
const { loadFighter } = require('../src/runner.js');
const FightEngine = require('../src/engine.js');

const arg = process.argv[2] || 'claude';
const file = fs.existsSync(arg) ? arg : path.join(__dirname, '../fighters', arg + '.js');

const sign = v => (v === null ? '  -' : (v > 0 ? '+' : '') + v);
const pad = (s, n) => {
  s = String(s);
  const w = [...s].reduce((a, c) => a + (c.charCodeAt(0) > 255 ? 2 : 1), 0);
  return s + ' '.repeat(Math.max(0, n - w));
};

(async () => {
  const QJS = await newQuickJSWASMModuleFromVariant(variant);
  const l = loadFighter(QJS, fs.readFileSync(file, 'utf8'), 1, 0);
  if (!l.ok) { console.error('LOAD FAILED:', l.error); process.exit(1); }
  const def = FightEngine.normFighter(l.def, 0);
  l.sb.dispose();
  console.log(`${def.meta.name} ${def.meta.title}  body ${def.body.width}x${def.body.height}  walk ${def.body.walkSpeed}  jump ${def.body.jumpSpeed}`);
  console.log(pad('招式', 18) + pad('类型', 9) + pad('起手', 6) + pad('判定', 6) + pad('收招', 6) + pad('伤害', 6) + pad('命中', 6) + pad('被防', 6) + pad('段位', 7) + pad('距离', 6) + '无敌');
  let warnings = 0;
  for (const r of FightEngine.moveReport(def)) {
    console.log(
      pad(r.name, 18) + pad(r.kind, 9) + pad(r.startup, 6) + pad(r.active, 6) + pad(r.recovery, 6) + pad(r.damage, 6) +
      pad(sign(r.onHit), 6) + pad(sign(r.onBlock), 6) + pad(r.guard, 7) + pad(r.projectile ? '飞行' : r.reach ?? '-', 6) +
      (r.invuln ? r.invuln.join('~') : '')
    );
    for (const n of r.notes) { console.log('    ⚠ ' + n); warnings++; }
  }
  console.log(warnings ? `${warnings} 处被预算调整` : '全部招式在预算内');
})();
