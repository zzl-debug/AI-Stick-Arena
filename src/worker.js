import { newQuickJSWASMModuleFromVariant } from 'quickjs-emscripten-core';
import { QuickJSFFI } from '@jitl/quickjs-wasmfile-release-sync/ffi';
import QuickJSRaw from '@jitl/quickjs-wasmfile-release-sync/emscripten-module';
import runner from './runner.js';
import FightEngine from './engine.js';

// One script, two roles: the "sim" worker runs whole matches; the "draw" worker renders fighter bodies on demand.

function decodeBase64(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}

let qjsPromise = null;
function getQuickJS() {
  if (!qjsPromise) {
    const wasmBinary = decodeBase64(globalThis.__QJS_WASM_B64__);
    qjsPromise = newQuickJSWASMModuleFromVariant({
      type: 'sync',
      importFFI: async () => QuickJSFFI,
      importModuleLoader: async () => (moduleArg = {}) => QuickJSRaw({ ...moduleArg, wasmBinary, locateFile: p => p })
    });
  }
  return qjsPromise;
}

let drawers = [null, null];
let drawGen = -1;

self.onmessage = async ev => {
  const msg = ev.data || {};
  try {
    const QJS = await getQuickJS();
    if (msg.type === 'sim') {
      const r = runner.runMatch(QJS, msg.sources, msg.seed >>> 0, {
        chunk: 90,
        onStart: (match, has) => self.postMessage({
          type: 'start', gen: msg.gen, defs: match.defs, cfg: match.cfg, has,
          reports: match.defs.map(FightEngine.moveReport)
        }),
        onFrames: frames => self.postMessage({ type: 'frames', gen: msg.gen, frames })
      });
      if (!r.ok) { self.postMessage({ type: 'fail', gen: msg.gen, slot: r.slot, stage: r.stage, error: r.error }); return; }
      self.postMessage({ type: 'done', gen: msg.gen, summary: r.match.summary(), lastErrors: r.lastErrors });
      return;
    }
    if (msg.type === 'validate') {
      const l = runner.loadFighter(QJS, msg.source, 1, 0);
      if (l.ok) l.sb.dispose();
      const warnings = l.ok ? FightEngine.moveReport(FightEngine.normFighter(l.def, 0)).reduce((n, r) => n + r.notes.length, 0) : 0;
      self.postMessage({ type: 'validated', id: msg.id, ok: l.ok, error: l.error, name: l.ok ? l.def.meta && l.def.meta.name : null, warnings });
      return;
    }
    if (msg.type === 'drawLoad') {
      drawers.forEach(d => d && d.sb.dispose());
      drawers = msg.sources.map((s, i) => {
        const l = runner.loadFighter(QJS, s, msg.seed >>> 0, i, { drawLimit: 400 });
        return l.ok ? l : null;
      });
      drawGen = msg.gen;
      self.postMessage({ type: 'drawReady', gen: msg.gen });
      return;
    }
    if (msg.type === 'draw') {
      if (msg.gen !== drawGen) return;
      const results = msg.items.map(item => ({
        idx: item.idx,
        d: [0, 1].map(i => {
          const dr = drawers[i];
          if (!dr) return { body: [], proj: [], error: 'not loaded' };
          const r = dr.sb.draw(item.views[i], item.projs[i]);
          return r.ok ? { body: r.body, proj: r.proj } : { body: [], proj: [], error: r.error };
        })
      }));
      self.postMessage({ type: 'drawn', gen: msg.gen, results });
      return;
    }
  } catch (err) {
    self.postMessage({ type: 'fail', gen: msg.gen, error: err && err.message ? err.message : String(err) });
  }
};
