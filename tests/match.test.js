'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { newQuickJSWASMModuleFromVariant } = require('quickjs-emscripten-core');
const variant = require('@jitl/quickjs-wasmfile-release-sync').default;
const FightEngine = require('../src/engine.js');
const { runMatch, loadFighter } = require('../src/runner.js');
const ArenaViews = require('../src/views.js');

const fighter = id => fs.readFileSync(path.join(__dirname, '../fighters', id + '.js'), 'utf8');
const qjs = newQuickJSWASMModuleFromVariant(variant);

function guideTemplate() {
  const md = fs.readFileSync(path.join(__dirname, '../AI_参赛指南与提示词.md'), 'utf8');
  const prompt = md.match(/```text\r?\n([\s\S]*?)\r?\n```/)[1];
  const start = prompt.indexOf('\n', prompt.indexOf('最小可运行模板')) + 1;
  return prompt.slice(start);
}

// ---------- scripted engine-level mechanics ----------

const BASE = {
  meta: { name: 'T' },
  body: { width: 50, height: 130, crouchHeight: 86 },
  moves: {
    jab: { startup: 4, active: 2, recovery: 8, damage: 30, hitstun: 16, blockstun: 10, hitboxes: [{ x: 66, y: 98, w: 40, h: 20 }] },
    low: { stance: 'crouch', startup: 6, active: 3, recovery: 12, damage: 38, guard: 'low', hitboxes: [{ x: 70, y: 14, w: 50, h: 22 }] },
    grab: { kind: 'throw', startup: 5, active: 3, recovery: 22, damage: 110, hitboxes: [{ x: 48, y: 70, w: 50, h: 80 }] },
    blast: { kind: 'special', startup: 6, active: 4, recovery: 20, damage: 80, hitboxes: [{ x: 70, y: 90, w: 70, h: 80 }] }
  }
};

function fight(cfg = {}) {
  const m = FightEngine.createMatch([BASE, BASE], { seed: 1, cfg: { startGap: 90, ...cfg } });
  while (m.phase !== 'fight') m.step();
  return m;
}

// Steps with a per-frame policy until `stop(events)` or the frame budget runs out; returns all events.
function play(m, policy, frames, stop = () => false) {
  const evs = [];
  for (let k = 0; k < frames && !m.over; k++) {
    const acts = m.needsThink() ? [policy[0](k, m), policy[1](k, m)] : [null, null];
    m.step(acts);
    const ev = m.frames[m.frames.length - 1].ev;
    evs.push(...ev);
    if (stop(evs)) break;
  }
  return evs;
}

const once = (a, then = 'idle') => k => (k === 0 ? a : then);
const always = a => () => a;

test('a jab hits an idle opponent and deals damage', () => {
  const m = fight();
  const evs = play(m, [once('jab'), always('idle')], 40);
  const hit = evs.find(e => e.type === 'hit');
  assert.ok(hit, 'expected a hit');
  assert.equal(hit.owner, 0);
  assert.equal(m.buildView(1).self.hp, FightEngine.CFG.maxHp - hit.damage);
});

test('standing guard blocks mids but not lows; crouch guard blocks lows', () => {
  let evs = play(fight(), [once('jab'), always('guard')], 40);
  assert.ok(evs.some(e => e.type === 'block') && !evs.some(e => e.type === 'hit'));
  evs = play(fight(), [once('low'), always('guard')], 40);
  assert.ok(evs.some(e => e.type === 'hit'), 'low should beat standing guard');
  evs = play(fight(), [once('low'), always('guard_low')], 40);
  assert.ok(evs.some(e => e.type === 'block') && !evs.some(e => e.type === 'hit'));
});

test('throws beat guard, and simultaneous throws are teched', () => {
  let evs = play(fight(), [once('grab'), always('guard')], 60);
  assert.ok(evs.some(e => e.type === 'throw'));
  evs = play(fight(), [once('grab'), once('grab')], 60);
  assert.ok(evs.some(e => e.type === 'tech'));
  assert.ok(!evs.some(e => e.type === 'throw'));
});

test('strikes beat throw startup', () => {
  const evs = play(fight(), [once('jab'), k => (k === 0 ? 'grab' : 'idle')], 60);
  assert.ok(evs.some(e => e.type === 'hit' && e.owner === 0));
  assert.ok(!evs.some(e => e.type === 'throw'));
});

test('a normal that connects can be cancelled into a special for a 2-hit combo', () => {
  const m = fight();
  const evs = play(m, [k => (k === 0 ? 'jab' : 'blast'), always('idle')], 60);
  const moves = evs.filter(e => e.type === 'move' && e.owner === 0);
  assert.deepEqual(moves.map(e => e.id).slice(0, 2), ['jab', 'blast']);
  assert.equal(moves[1].cancel, true);
  const hits = evs.filter(e => e.type === 'hit');
  assert.equal(hits.length, 2);
  assert.equal(hits[1].combo, 2);
});

test('the enemy view is delayed by the reaction window', () => {
  const m = fight();
  play(m, [always('idle'), always('forward')], 30);
  const v = m.buildView(0);
  const live = m.buildView(1).self.x;
  assert.notEqual(v.enemy.x, live);
});

test('overpowered moves are trimmed to the budget with explanations', () => {
  const def = FightEngine.normFighter({
    moves: {
      nuke: { startup: 1, active: 3, recovery: 2, damage: 400, blockstun: 60, invuln: [1, 30], hitboxes: [{ x: 300, y: 80, w: 600, h: 80 }] },
      dp: { kind: 'special', startup: 4, active: 8, recovery: 6, damage: 300, invuln: [1, 20], hitboxes: [{ x: 40, y: 100, w: 50, h: 100 }] }
    }
  }, 0);
  const [nuke, dp] = FightEngine.moveReport(def);
  assert.equal(nuke.startup, FightEngine.BUDGET.minStartup.normal);
  assert.ok(nuke.damage <= FightEngine.BUDGET.damage.normal(nuke.startup));
  assert.equal(nuke.invuln, null);
  assert.ok(nuke.reach <= FightEngine.BUDGET.reach.normal);
  assert.ok(nuke.onBlock <= FightEngine.BUDGET.blockAdv);
  assert.ok(nuke.notes.length >= 4);
  assert.deepEqual(dp.invuln, [1, FightEngine.BUDGET.invuln.special]);
  assert.ok(dp.recovery >= FightEngine.BUDGET.invulnRecovery);
  assert.ok(dp.damage <= FightEngine.BUDGET.damage.special(4));
});

test('built-in fighters and the guide template stay within the budget', async () => {
  const QJS = await qjs;
  for (const id of ['claude', 'ninja', 'template']) {
    const l = loadFighter(QJS, id === 'template' ? guideTemplate() : fighter(id), 1, 0);
    const notes = FightEngine.moveReport(FightEngine.normFighter(l.def, 0)).flatMap(r => r.notes);
    l.sb.dispose();
    assert.deepEqual(notes, [], id);
  }
});

// ---------- sandboxed full matches ----------

test('claude vs ninja is deterministic and finishes without errors', async () => {
  const QJS = await qjs;
  const src = [fighter('claude'), fighter('ninja')];
  const a = runMatch(QJS, src, 4242);
  const b = runMatch(QJS, src, 4242);
  assert.equal(a.ok, true, a.error);
  assert.ok(a.match.result, 'match should have a result');
  assert.deepEqual(a.match.result, b.match.result);
  assert.equal(a.match.frames.length, b.match.frames.length);
  assert.deepEqual(a.lastErrors, [null, null]);
  const s = a.match.stats;
  assert.ok(s[0].hits + s[1].hits > 10);
});

test('the guide template fighter loads, fights and draws', async () => {
  const QJS = await qjs;
  const r = runMatch(QJS, [guideTemplate(), fighter('claude')], 9);
  assert.equal(r.ok, true, r.error);
  assert.deepEqual(r.lastErrors, [null, null]);
  const l = loadFighter(QJS, guideTemplate(), 9, 0);
  assert.equal(l.ok, true, l.error);
  const defs = r.match.defs;
  for (let idx = 0; idx < r.match.frames.length; idx += 97) {
    const f = r.match.frames[idx];
    const d = l.sb.draw(ArenaViews.drawView(f, 0, defs), ArenaViews.projViews(f, 0));
    assert.equal(d.ok, true, d.error);
    assert.ok(d.body.length > 3);
  }
  l.sb.dispose();
});

test('a fighter whose think throws still completes the match as idle', async () => {
  const QJS = await qjs;
  const bad = `export default { meta: { name: 'Bad' }, moves: {}, think() { throw new Error('boom'); }, draw(g) { g.circle('#fff', 0, 60, 20); } };`;
  const r = runMatch(QJS, [bad, fighter('ninja')], 3);
  assert.equal(r.ok, true);
  assert.match(String(r.lastErrors[0]), /boom/);
  assert.equal(r.match.result.winner, 1);
});

test('an infinite loop in think is interrupted', async () => {
  const QJS = await qjs;
  const loop = `export default { meta: { name: 'Loop' }, moves: {}, think() { for (;;) {} }, draw() {} };`;
  const r = runMatch(QJS, [loop, fighter('claude')], 3, { cfg: { roundFrames: 300 } });
  assert.equal(r.ok, true);
  assert.ok(r.lastErrors[0]);
  assert.equal(r.match.result.winner, 1);
});
