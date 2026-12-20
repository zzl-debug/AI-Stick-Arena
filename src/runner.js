'use strict';

// Runs a full match: two "think" sandboxes drive the engine. Shared by Node tools/tests and the sim Worker.

const FightEngine = require('./engine.js');
const { createSandbox } = require('./qjs-host.js');

const slotSeed = (seed, i) => (seed ^ Math.imul(i + 1, 0x9e3779b9)) >>> 0;

function loadFighter(QuickJS, source, seed, i, options) {
  const sb = createSandbox(QuickJS, options);
  const r = sb.load(source, slotSeed(seed, i));
  if (!r.ok) { sb.dispose(); return { ok: false, error: r.error }; }
  return { ok: true, sb, def: r.def, has: r.has };
}

function runMatch(QuickJS, sources, seed, opts = {}) {
  const loaded = [];
  for (let i = 0; i < 2; i++) {
    const l = loadFighter(QuickJS, sources[i], seed, i, opts.sandbox);
    if (!l.ok) {
      loaded.forEach(x => x.sb.dispose());
      return { ok: false, slot: i, stage: 'load', error: l.error };
    }
    loaded.push(l);
  }
  const match = FightEngine.createMatch(loaded.map(l => l.def), { seed, cfg: opts.cfg });
  for (let i = 0; i < 2; i++) {
    const r = loaded[i].sb.init(match.initContext(i));
    if (!r.ok) {
      loaded.forEach(x => x.sb.dispose());
      return { ok: false, slot: i, stage: 'init', error: r.error };
    }
  }
  opts.onStart?.(match, loaded.map(l => l.has));
  const chunk = opts.chunk ?? 120;
  let sent = 0;
  const lastErrors = [null, null];
  while (!match.over) {
    if (match.needsThink()) {
      const acts = [null, null];
      for (let i = 0; i < 2; i++) {
        const r = loaded[i].sb.think(match.buildView(i));
        if (r.ok) acts[i] = r.action;
        else { match.recordError(i, r.error); lastErrors[i] = r.error; }
      }
      match.step(acts);
    } else {
      match.step([null, null]);
    }
    if (opts.onFrames && match.frames.length - sent >= chunk) {
      opts.onFrames(match.frames.slice(sent));
      sent = match.frames.length;
    }
  }
  if (opts.onFrames && sent < match.frames.length) opts.onFrames(match.frames.slice(sent));
  loaded.forEach(l => l.sb.dispose());
  return { ok: true, match, lastErrors };
}

module.exports = { runMatch, loadFighter, slotSeed };
