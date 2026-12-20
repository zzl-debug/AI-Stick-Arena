'use strict';

// QuickJS guest runtime for v3 fighters. Works in Node (tests) and in the browser Worker.

const GUEST_PRELUDE = `
(function() {
  let _seed = 1;
  function _rand() {
    _seed = (_seed + 0x6D2B79F5) >>> 0;
    let t = Math.imul(_seed ^ (_seed >>> 15), 1 | _seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  let _tick = 0;
  Math.random = _rand;
  if (typeof Date === 'function') Date.now = () => Math.floor(_tick * (1000 / 60));

  const D2R = Math.PI / 180;
  const RIG_DIMS = { hip: 64, torso: 46, neck: 7, head: 13, upperArm: 25, foreArm: 23, thigh: 33, shin: 33 };
  function seg(p, ang, len) {
    const r = ang * D2R;
    return { x: p.x + Math.sin(r) * len, y: p.y - Math.cos(r) * len };
  }
  function pair(v, d0, d1) {
    return Array.isArray(v) ? [Number(v[0]) || 0, Number(v[1]) || 0] : [d0, d1];
  }
  const Rig = {
    dims: RIG_DIMS,
    // Angles in degrees, in the fighter's local space (+x = facing direction).
    // Limbs: 0 = straight down, 90 = straight forward, 180 = straight up, -90 = straight back.
    // [base, bend]: base is the upper segment angle, bend is added for the lower segment.
    solve(pose, dimsOverride) {
      const d = Object.assign({}, RIG_DIMS, dimsOverride || {});
      const ps = pose || {};
      const lean = Number(ps.lean) || 0;
      const hip = { x: Number(ps.x) || 0, y: d.hip };
      const neck = seg(hip, 180 - lean, d.torso);
      const shoulder = seg(hip, 180 - lean, d.torso * 0.9);
      const head = seg(neck, 180 - lean - (Number(ps.head) || 0), d.neck + d.head);
      const aF = pair(ps.armF, 20, 60), aB = pair(ps.armB, -10, 50);
      const lF = pair(ps.legF, 12, -14), lB = pair(ps.legB, -12, -6);
      const elbowF = seg(shoulder, aF[0], d.upperArm), handF = seg(elbowF, aF[0] + aF[1], d.foreArm);
      const elbowB = seg(shoulder, aB[0], d.upperArm), handB = seg(elbowB, aB[0] + aB[1], d.foreArm);
      const kneeF = seg(hip, lF[0], d.thigh), footF = seg(kneeF, lF[0] + lF[1], d.shin);
      const kneeB = seg(hip, lB[0], d.thigh), footB = seg(kneeB, lB[0] + lB[1], d.shin);
      const j = { hip, neck, shoulder, head, elbowF, handF, elbowB, handB, kneeF, footF, kneeB, footB };
      let dy = Number(ps.y) || 0;
      if (ps.ground !== false) dy -= Math.min(footF.y, footB.y, kneeF.y, kneeB.y);
      for (const k in j) j[k].y += dy;
      j.headR = d.head;
      j.handFAngle = aF[0] + aF[1];
      j.handBAngle = aB[0] + aB[1];
      j.footFAngle = lF[0] + lF[1];
      j.torsoAngle = 180 - lean;
      return j;
    },
    draw(gfx, pose, style) {
      const s = style || {};
      const j = Rig.solve(pose, s.dims);
      const c = s.color || '#ffffff';
      const back = s.backColor || c;
      const w = s.width || 7;
      const ba = s.backAlpha === undefined ? 0.8 : s.backAlpha;
      const L = (pts, col, a, wd) => gfx.line(col, wd, pts, a);
      L([j.hip.x, j.hip.y, j.kneeB.x, j.kneeB.y, j.footB.x, j.footB.y], back, ba, w);
      L([j.shoulder.x, j.shoulder.y, j.elbowB.x, j.elbowB.y, j.handB.x, j.handB.y], back, ba, w * 0.9);
      L([j.hip.x, j.hip.y, j.neck.x, j.neck.y], s.torsoColor || c, 1, w * (s.torsoScale || 1.25));
      L([j.hip.x, j.hip.y, j.kneeF.x, j.kneeF.y, j.footF.x, j.footF.y], c, 1, w);
      if (s.drawHead !== false) gfx.circle(s.headColor || c, j.head.x, j.head.y, j.headR, 1, s.outline || null, s.outlineWidth || 0);
      L([j.shoulder.x, j.shoulder.y, j.elbowF.x, j.elbowF.y, j.handF.x, j.handF.y], c, 1, w * 0.9);
      return j;
    },
    lerp(a, b, t) {
      const out = {};
      const keys = new Set(Object.keys(a || {}).concat(Object.keys(b || {})));
      for (const k of keys) {
        const va = a ? a[k] : undefined, vb = b ? b[k] : undefined;
        if (typeof va === 'number' && typeof vb === 'number') out[k] = va + (vb - va) * t;
        else if (Array.isArray(va) && Array.isArray(vb)) out[k] = va.map((x, i) => x + ((vb[i] === undefined ? x : vb[i]) - x) * t);
        else out[k] = vb === undefined ? va : vb;
      }
      return out;
    },
    ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); },
    easeOut(t) { t = Math.max(0, Math.min(1, t)); return 1 - (1 - t) * (1 - t); },
    easeIn(t) { t = Math.max(0, Math.min(1, t)); return t * t; }
  };
  globalThis.Rig = Rig;

  function makeGfx(cmds, limit) {
    const push = cmd => { if (cmds.length < limit) cmds.push(cmd); };
    return {
      line(color, width, points, alpha = 1) { push(['L', color, width, points, alpha]); },
      poly(color, points, alpha = 1, strokeColor = null, strokeWidth = 0) { push(['P', color, points, alpha, strokeColor, strokeWidth]); },
      curve(color, width, x1, y1, cx1, cy1, cx2, cy2, x2, y2, alpha = 1) { push(['B', color, width, x1, y1, cx1, cy1, cx2, cy2, x2, y2, alpha]); },
      circle(color, x, y, r, alpha = 1, strokeColor = null, strokeWidth = 0) { push(['C', color, x, y, r, alpha, strokeColor, strokeWidth]); },
      oval(color, x, y, rx, ry, angle = 0, alpha = 1, strokeColor = null, strokeWidth = 0) { push(['O', color, x, y, rx, ry, angle, alpha, strokeColor, strokeWidth]); },
      arc(color, width, x, y, r, start, end, alpha = 1) { push(['A', color, width, x, y, r, start, end, alpha]); },
      glow(color, x, y, r, alpha = 0.5) { push(['G', color, x, y, r, alpha]); },
      text(str, x, y, size = 14, color = '#ffffff', alpha = 1) { push(['T', String(str).slice(0, 32), x, y, size, color, alpha]); },
      push() { push(['S']); },
      pop() { push(['R']); },
      translate(x, y) { push(['M', x, y]); },
      rotate(angle) { push(['Q', angle]); },
      scale(sx, sy = sx) { push(['K', sx, sy]); }
    };
  }

  let _mod = null;
  let _mem = {};
  let _drawLimit = 400;

  globalThis.__load = function(source, seed, drawLimit) {
    _drawLimit = drawLimit || 400;
    _seed = (seed >>> 0) || 1;
    _tick = 0;
    const exportsObj = {};
    const moduleObj = { exports: exportsObj };
    const src = String(source || '');
    const wrapped = src.replace(/^\\s*export\\s+default\\s+/m, 'return ');
    const fn = wrapped !== src
      ? new Function('module', 'exports', 'Rig', wrapped)
      : new Function('module', 'exports', 'Rig', src + '\\n;return module.exports;');
    const result = fn(moduleObj, exportsObj, Rig);
    if (!result || typeof result !== 'object') throw new Error('选手模块必须导出对象 { meta, body, moves, think, draw }');
    _mod = result;
    _mem = {};
    return JSON.stringify({
      def: { meta: _mod.meta || {}, body: _mod.body || {}, moves: _mod.moves || {} },
      has: {
        init: typeof _mod.init === 'function',
        think: typeof _mod.think === 'function',
        draw: typeof _mod.draw === 'function',
        drawProjectile: typeof _mod.drawProjectile === 'function'
      }
    });
  };

  globalThis.__init = function(ctxJson) {
    const ctx = JSON.parse(ctxJson);
    _mem = {};
    if (typeof _mod.init === 'function') {
      const m = _mod.init(ctx);
      if (m && typeof m === 'object') _mem = m;
    }
    return '1';
  };

  globalThis.__think = function(viewJson) {
    const view = JSON.parse(viewJson);
    _tick = view.tick | 0;
    if (typeof _mod.think !== 'function') return 'null';
    const a = _mod.think(view, _mem);
    if (typeof a === 'string') return JSON.stringify(a.slice(0, 32));
    if (a && typeof a === 'object' && typeof a.action === 'string') return JSON.stringify(a.action.slice(0, 32));
    return 'null';
  };

  globalThis.__draw = function(viewJson, projJson) {
    const view = JSON.parse(viewJson);
    const projs = JSON.parse(projJson);
    _tick = view.tick | 0;
    const body = [];
    if (typeof _mod.draw === 'function') _mod.draw(makeGfx(body, _drawLimit), view);
    const pc = [];
    for (let i = 0; i < projs.length; i++) {
      const c = [];
      if (typeof _mod.drawProjectile === 'function') _mod.drawProjectile(makeGfx(c, 120), projs[i], view);
      pc.push(c);
    }
    return JSON.stringify([body, pc]);
  };
})();
`;

function createSandbox(QuickJS, options = {}) {
  const maxPollsPerCall = options.maxPollsPerCall ?? 600;
  const maxPollsLoad = options.maxPollsLoad ?? 40000;
  const memoryBytes = options.memoryBytes ?? 24 * 1024 * 1024;
  const drawLimit = options.drawLimit ?? 400;

  const runtime = QuickJS.newRuntime();
  runtime.setMemoryLimit(memoryBytes);
  runtime.setMaxStackSize(options.maxStackBytes ?? 512 * 1024);
  let polls = 0;
  let pollCap = maxPollsLoad;
  runtime.setInterruptHandler(() => ++polls > pollCap);
  const vm = runtime.newContext();

  function call(fnName, args, cap) {
    polls = 0;
    pollCap = cap;
    const fnHandle = vm.getProp(vm.global, fnName);
    const argHandles = args.map(a => (typeof a === 'number' ? vm.newNumber(a) : vm.newString(String(a))));
    try {
      const res = vm.callFunction(fnHandle, vm.global, ...argHandles);
      if (res.error) {
        const err = vm.dump(res.error);
        res.error.dispose();
        const msg = err && err.message ? String(err.message) : String(err);
        return { ok: false, error: polls > cap ? `超出计算预算（${msg}）` : msg };
      }
      const value = vm.getString(res.value);
      res.value.dispose();
      return { ok: true, value };
    } finally {
      for (const h of argHandles) h.dispose();
      fnHandle.dispose();
    }
  }

  const pre = vm.evalCode(GUEST_PRELUDE, 'arena-v3-prelude.js');
  if (pre.error) {
    const err = vm.dump(pre.error);
    pre.error.dispose();
    vm.dispose();
    runtime.dispose();
    throw new Error('QuickJS prelude failed: ' + (err?.message || err));
  }
  pre.value.dispose();

  let disposed = false;
  return {
    load(source, seed) {
      const r = call('__load', [source, seed >>> 0, drawLimit], maxPollsLoad);
      if (!r.ok) return r;
      try {
        const info = JSON.parse(r.value);
        return { ok: true, def: info.def, has: info.has };
      } catch (e) {
        return { ok: false, error: 'moves/body/meta 必须是纯数据（可 JSON 序列化）：' + e.message };
      }
    },
    init(ctx) {
      return call('__init', [JSON.stringify(ctx)], maxPollsLoad);
    },
    think(view) {
      const r = call('__think', [JSON.stringify(view)], maxPollsPerCall);
      if (!r.ok) return { ok: false, error: r.error, action: null };
      return { ok: true, action: JSON.parse(r.value) };
    },
    draw(view, projs) {
      const r = call('__draw', [JSON.stringify(view), JSON.stringify(projs || [])], maxPollsPerCall * 2);
      if (!r.ok) return { ok: false, error: r.error, body: [], proj: [] };
      const [body, proj] = JSON.parse(r.value);
      return { ok: true, body, proj };
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      vm.dispose();
      runtime.dispose();
    }
  };
}

if (typeof module !== 'undefined') module.exports = { createSandbox, GUEST_PRELUDE };
