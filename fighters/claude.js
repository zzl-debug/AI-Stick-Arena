// Claude · 星芒书灵
// 米白长衫的书卷拳师，头部是 Claude 标志性的陶土橙放射星芒。
// 招式取自 Claude 的特点：Token、工具调用、思维链、宪章、长上下文、Artifact。
// 打法：读帧数据的稳健型——先防、抓收招、看对手防御习惯混下段/上段/投。

const C = {
  clay: '#D97757', clayDeep: '#A9502F', clayLight: '#EFA987', gold: '#F4C976',
  robe: '#F3EDE2', robeShade: '#CFC3B1', trim: '#D97757',
  skin: '#F7F1E8', pants: '#4A4038', ink: '#211D1A', paper: '#FBF8F2'
};
const RAYS = [1.0, 0.72, 0.92, 0.66, 0.98, 0.78, 0.9, 0.7, 0.95, 0.75, 0.86, 0.69];

// ---------- poses (Rig: degrees, 0 = down, 90 = forward, 180 = up) ----------

const IDLE = { lean: 10, head: 4, armF: [64, 66], armB: [34, 98], legF: [34, -46], legB: [-30, -14] };
const CROUCH = { lean: 28, head: -4, armF: [72, 70], armB: [52, 96], legF: [78, -128], legB: [-26, -78] };
const GUARD = { lean: 0, head: 12, armF: [76, 100], armB: [62, 110], legF: [30, -44], legB: [-32, -12] };
const GUARD_LOW = { lean: 18, head: 6, armF: [96, 80], armB: [80, 92], legF: [74, -124], legB: [-26, -78] };
const JUMP_UP = { lean: 4, armF: [110, 50], armB: [-40, 60], legF: [56, -96], legB: [8, -64], ground: false };
const JUMP_TUCK = { lean: 14, armF: [70, 80], armB: [24, 90], legF: [92, -132], legB: [44, -122], ground: false };
const DASH_F = { lean: 30, armF: [-30, 40], armB: [-64, 30], legF: [58, -66], legB: [-48, -18] };
const DASH_B = { lean: -14, head: 6, armF: [44, 90], armB: [14, 90], legF: [22, -30], legB: [-50, -30] };
const HURT = { lean: -26, head: -24, armF: [-20, 40], armB: [-60, 30], legF: [16, -10], legB: [-28, 0] };
const WIN = { lean: -2, head: 8, armF: [150, 30], armB: [40, 100], legF: [12, -6], legB: [-12, 0] };
const BOW = { lean: 36, head: 18, armF: [52, 96], armB: [46, 100], legF: [8, -4], legB: [-8, 0] };
const SLUMP = { lean: 22, head: 30, armF: [10, 10], armB: [-6, 10], legF: [16, -18], legB: [-16, -6] };

// [windup, strike, follow-through]; base pose is chosen by stance.
const P = {
  tap: [{ lean: 4, armF: [44, 110] }, { lean: 14, armF: [88, 4], armB: [24, 112], legF: [36, -40], legB: [-28, -8] }],
  push: [{ lean: -4, armF: [26, 128], armB: [44, 100] }, { lean: 24, armF: [86, 2], armB: [-30, 70], legF: [44, -36], legB: [-40, 0] }],
  low: [{ legF: [66, -140] }, { lean: 14, legF: [76, 6], legB: [-10, -96], armF: [64, 80], armB: [40, 100] }],
  heavy: [{ lean: -14, armF: [-40, 80], armB: [64, 70], legF: [20, -24], legB: [-28, -8] },
    { lean: 28, armF: [90, 0], armB: [-62, 20], legF: [48, -36], legB: [-44, 2] }, { lean: 22, armF: [84, 10] }],
  sweep: [{ lean: 34, legF: [60, -120], armF: [100, 30] }, { lean: 36, legF: [80, 4], legB: [-30, -100], armF: [124, 20], armB: [104, 20] }],
  brush: [{ lean: -16, head: -4, armF: [176, -10], armB: [-30, 60], legF: [20, -26], legB: [-26, -8] },
    { lean: 32, armF: [100, 10], armB: [-40, 40], legF: [52, -42], legB: [-46, 2] }, { lean: 30, armF: [58, 12] }],
  uplift: [{ lean: 18, armF: [40, 40], legF: [50, -80] }, { lean: -10, head: -8, armF: [168, 4], armB: [-30, 50], legF: [36, -30], legB: [-30, 0] }],
  airkick: [{ legF: [60, -110], legB: [10, -100] }, { lean: -14, legF: [84, 0], legB: [16, -110], armF: [60, 80], armB: [-50, 40] }],
  grab: [{ lean: 12, armF: [76, 20], armB: [66, 30] }, { lean: -16, armF: [128, 40], armB: [118, 50], legF: [26, -20], legB: [-32, -6] }],
  token: [{ lean: -8, armF: [-30, 70], armB: [-20, 80] }, { lean: 16, armF: [88, 0], armB: [84, 6], legF: [40, -34], legB: [-38, 0] }],
  rise: [{ lean: 24, armF: [30, 70], legF: [70, -120], legB: [10, -90] }, { lean: -10, armF: [174, 0], armB: [-30, 40], legF: [84, -110], legB: [-6, 0] }],
  hook: [{ lean: -6, armF: [20, 120] }, { lean: 12, armF: [90, 0], armB: [20, 110], legF: [34, -30], legB: [-32, -6] }],
  chain: [{ lean: 4, armF: [40, 120] }, { lean: 18, armF: [88, 2], armB: [30, 110], legF: [38, -32], legB: [-36, 0] }],
  counter: [{ lean: -4, head: 10, armF: [88, 56], armB: [74, 76] }, { lean: 26, armF: [90, 0], armB: [-50, 30], legF: [46, -36], legB: [-42, 0] }],
  context: [{ lean: -10, armF: [-40, 80], armB: [-30, 90] }, { lean: 22, armF: [90, 0], armB: [20, 110], legF: [42, -32], legB: [-40, 0] }],
  artifact: [{ lean: -6, head: -6, armF: [150, 20], armB: [140, 30] }, { lean: 14, armF: [90, 0], armB: [86, 4], legF: [40, -34], legB: [-38, 0] }]
};
const CHAIN_STEPS = [
  { lean: 18, armF: [88, 2], armB: [30, 110], legF: [38, -32], legB: [-36, 0] },
  { lean: 20, armF: [30, 120], armB: [88, 0], legF: [40, -32], legB: [-38, 0] },
  { lean: 30, armF: [90, 0], armB: [-60, 20], legF: [50, -38], legB: [-46, 2] }
];

// ---------- frame data ----------

const MOVES = {
  tap: {
    name: '点掌', startup: 4, active: 2, recovery: 8, damage: 34, hitstun: 15, blockstun: 10, knockback: 3,
    hitboxes: [{ x: 62, y: 100, w: 44, h: 24 }],
    cancel: ['tap', 'push', 'special', 'super'], fx: { style: 'strike', color: C.paper }
  },
  push: {
    name: '推掌', startup: 7, active: 3, recovery: 13, damage: 66, hitstun: 20, blockstun: 14, knockback: 5,
    hitboxes: [{ x: 86, y: 98, w: 62, h: 30 }], motion: [{ frames: [3, 9], dx: 3 }],
    fx: { style: 'strike', color: C.clayLight }
  },
  low: {
    name: '探足', stance: 'crouch', startup: 5, active: 3, recovery: 10, damage: 38, hitstun: 15, blockstun: 10,
    guard: 'low', knockback: 3, hitboxes: [{ x: 70, y: 18, w: 62, h: 24 }], motion: [{ frames: [2, 6], dx: 2 }],
    cancel: ['low', 'special', 'super'], fx: { style: 'strike', color: C.paper }
  },
  heavy: {
    name: '星掌', startup: 11, active: 4, recovery: 20, damage: 100, hitstun: 24, blockstun: 16, knockback: 9, hitstop: 11,
    hitboxes: [{ x: 96, y: 98, w: 74, h: 48 }], motion: [{ frames: [5, 13], dx: 3.6 }],
    fx: { style: 'energy', color: C.clay }
  },
  sweep: {
    name: '扫堂', stance: 'crouch', startup: 9, active: 4, recovery: 22, damage: 78, guard: 'low', knockdown: true, knockback: 6,
    hitboxes: [{ x: 84, y: 12, w: 96, h: 22 }], motion: [{ frames: [3, 10], dx: 2.4 }], cancel: ['super'], fx: { style: 'wind', color: C.clayLight }
  },
  brush: {
    name: '落笔', startup: 18, active: 3, recovery: 14, damage: 72, hitstun: 22, blockstun: 14, guard: 'high', knockback: 5, hitstop: 10,
    hitboxes: [{ x: 76, y: 72, w: 72, h: 90 }], motion: [{ frames: [8, 19], dx: 2.8 }],
    cancel: ['special', 'super'], fx: { style: 'slash', color: C.ink }
  },
  uplift: {
    name: '仰星', startup: 7, active: 5, recovery: 16, damage: 62, hitstun: 20, blockstun: 12, launch: 9, knockback: 2,
    hitboxes: [{ x: 34, y: 140, w: 56, h: 70 }], cancel: ['special', 'super'], fx: { style: 'energy', color: C.clayLight }
  },
  airkick: {
    name: '飞白', stance: 'air', startup: 5, active: 9, recovery: 5, damage: 60, hitstun: 19, blockstun: 13, guard: 'high', knockback: 4,
    hitboxes: [{ x: 52, y: 42, w: 50, h: 36 }], fx: { style: 'strike', color: C.paper }
  },
  grab: {
    name: '书卷投', kind: 'throw', startup: 4, active: 2, recovery: 22, damage: 112,
    hitboxes: [{ x: 48, y: 70, w: 50, h: 90 }], fling: { vx: 8, vy: 11 }, fx: { style: 'strike', color: C.clay }
  },
  token: {
    name: 'Token 流', kind: 'special', startup: 13, active: 2, recovery: 26,
    projectile: { frame: 14, x: 66, y: 98, vx: 7.5, w: 46, h: 34, life: 130, damage: 70, hitstun: 22, blockstun: 16, knockback: 6 },
    fx: { style: 'energy', color: C.clay }
  },
  rise: {
    name: '星芒升天', kind: 'special', startup: 4, active: 10, recovery: 26, damage: 115, launch: 13, hitstop: 12, invuln: [1, 7],
    hitboxes: [{ x: 32, y: 112, w: 50, h: 104 }], motion: [{ frames: [5, 14], dx: 2.2, dy: 9 }],
    cancel: ['super'], fx: { style: 'fire', color: C.clay }
  },
  hook: {
    name: '工具调用', kind: 'special', startup: 14, active: 6, recovery: 22, damage: 50, hitstun: 36, blockstun: 12,
    knockback: -15, hitstop: 10, hitboxes: [{ x: 172, y: 98, w: 196, h: 26 }], fx: { style: 'energy', color: C.clayLight }
  },
  chain: {
    name: '思维链', kind: 'special', startup: 10, active: 18, recovery: 20, damage: 38, hitstun: 22, blockstun: 12, knockback: 1.5, hitstop: 6,
    hitboxes: [
      { x: 66, y: 98, w: 56, h: 32, frames: [11, 13], group: 0 },
      { x: 66, y: 98, w: 56, h: 32, frames: [17, 19], group: 1 },
      { x: 80, y: 96, w: 72, h: 50, frames: [24, 28], group: 2, damage: 100, knockback: 13, hitstop: 13, hitstun: 26 }
    ],
    motion: [{ frames: [4, 26], dx: 4.4 }], fx: { style: 'energy', color: C.clay }
  },
  counter: {
    name: '宪章·守', kind: 'special', startup: 7, active: 5, recovery: 22, damage: 90, hitstun: 26, blockstun: 10, knockdown: true, knockback: 10,
    hitstop: 14, invuln: [1, 10], hitboxes: [{ x: 60, y: 96, w: 64, h: 70 }], motion: [{ frames: [8, 12], dx: 4 }],
    fx: { style: 'lightning', color: C.gold }
  },
  context: {
    name: '长上下文·千芒', kind: 'super', startup: 6, active: 38, recovery: 30, damage: 34, hitstun: 30, blockstun: 10,
    knockback: 1, hitstop: 5, invuln: [1, 14],
    hitboxes: [0, 1, 2, 3, 4, 5].map(i => ({ x: 70, y: 98, w: 100, h: 96, frames: [7 + i * 5, 9 + i * 5], group: i }))
      .concat([{ x: 76, y: 104, w: 120, h: 120, frames: [40, 44], group: 6, damage: 120, launch: 14, hitstop: 20, knockback: 8 }]),
    motion: [{ frames: [6, 18], dx: 5 }], fx: { style: 'energy', color: C.clay }
  },
  artifact: {
    name: 'Artifact·万象', kind: 'super', startup: 10, active: 4, recovery: 34, invuln: [1, 12],
    projectile: { frame: 12, x: 80, y: 92, vx: 9, w: 110, h: 110, life: 100, hits: 5, hitGap: 5, damage: 58, hitstun: 26, blockstun: 12, knockback: 2 },
    fx: { style: 'lightning', color: C.gold }
  }
};

const WAVES = {
  tap: { color: C.paper }, push: { color: C.clayLight }, heavy: { color: C.clay }, chain: { color: C.clayLight },
  low: { color: C.paper, foot: true }, sweep: { color: C.clayLight, foot: true }
};
// Effective reach = hitbox front edge + how far the move carries me before its first active frame.
const REACH = {};
for (const id in MOVES) {
  const m = MOVES[id];
  if (!m.hitboxes) continue;
  const first = m.hitboxes[0].frames ? m.hitboxes[0].frames[0] : m.startup + 1;
  const travel = (m.motion || []).reduce((s, mo) => s + (mo.dx || 0) * Math.max(0, Math.min(mo.frames[1], first) - mo.frames[0] + 1), 0);
  REACH[id] = Math.max(...m.hitboxes.map(b => b.x + b.w / 2)) + travel - 6;
}
const WHIFF = 8;
const PUNISHERS = ['heavy', 'chain', 'push', 'low', 'tap']
  .map(id => ({ id, startup: MOVES[id].startup, reach: REACH[id] }));

// ---------- AI helpers ----------

function observe(v, mem) {
  const e = v.enemy, d = v.distance;
  if (e.state === 'prejump' && mem.lastE !== 'prejump') mem.jumps++;
  if (d < 170) {
    if (e.state === 'guard') mem.gHi++;
    if (e.state === 'guard_low') mem.gLo++;
    if (e.state === 'guard' || e.state === 'guard_low' || e.state === 'blockstun') mem.turtle++;
    mem.close++;
  }
  if (e.move && e.move.frame <= 2 && mem.lastMove !== e.move.id + ':' + (v.tick - e.move.frame)) {
    mem.lastMove = e.move.id + ':' + (v.tick - e.move.frame);
    const m = mem.em[e.move.id];
    mem.cur = { key: mem.lastMove, eff: d - e.width / 2, done: false };
    if (m) {
      if (m.kind === 'throw') mem.throws++;
      if (m.guard === 'high') mem.highSeen++;
      if (m.guard === 'low') mem.lowSeen++;
      if (d < 150) mem.pokes++;
    }
  }
  // Learn how far their moves really threaten (rushes travel farther than their hitbox).
  const cm = e.move && mem.em[e.move.id];
  if (cm && !cm.projectile && cm.kind !== 'super' && mem.cur && !mem.cur.done && e.move.connected) {
    mem.cur.done = true;
    mem.threat = Math.min(280, Math.max(mem.threat, mem.cur.eff + 10));
  }
  if (mem.lastE === 'wakeup' && e.state !== 'wakeup') {
    if (e.state === 'move') mem.wakeAtk++; else mem.wakeCalm++;
  }
  mem.lastE = e.state;
}

function preGuard(mem) {
  return mem.highSeen > mem.lowSeen * 1.3 + 2 ? 'guard' : 'guard_low';
}

function guardVs(m, mem) {
  if (!m) return preGuard(mem);
  return m.guard === 'high' ? 'guard' : m.guard === 'low' ? 'guard_low' : preGuard(mem);
}

function punisher(remaining, eff, meter) {
  if (meter >= 100 && remaining >= 7 && eff <= 115) return 'context';
  for (const c of PUNISHERS) if (c.startup + 1 <= remaining && eff <= c.reach) return c.id;
  if (remaining >= 15 && eff > 90 && eff <= 262) return 'hook';
  return null;
}

// ---------- drawing helpers ----------

function limb(g, pts, color, w) {
  g.line(C.ink, w + 3.6, pts, 1);
  g.line(color, w, pts, 1);
}

function star(g, x, y, r, color, alpha, rot) {
  for (let i = 0; i < 4; i++) {
    const a = rot + i * Math.PI / 2, b = a + Math.PI / 4;
    g.poly(color, [x + Math.cos(a) * r, y + Math.sin(a) * r, x + Math.cos(b) * r * 0.28, y + Math.sin(b) * r * 0.28,
      x, y, x + Math.cos(b - Math.PI / 2) * r * 0.28, y + Math.sin(b - Math.PI / 2) * r * 0.28], alpha);
  }
}

function starburst(g, x, y, len, rot, color, core) {
  for (let i = 0; i < 12; i++) {
    const a = rot + i * Math.PI / 6;
    const L = len * RAYS[i];
    const ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(a + Math.PI / 2), sp = Math.sin(a + Math.PI / 2);
    g.poly(color, [x + cp * 3.4 + ca * 2, y + sp * 3.4 + sa * 2, x + ca * L, y + sa * L, x - cp * 3.4 + ca * 2, y - sp * 3.4 + sa * 2], 1);
  }
  g.circle(core, x, y, 5.5, 1);
}

function animate(m, base, keys) {
  const S = m.startup, A = m.active, R = Math.max(1, m.recovery), f = m.frame;
  const windup = Rig.lerp(base, keys[0], 1);
  const strike = Rig.lerp(base, keys[1], 1);
  const follow = keys[2] ? Rig.lerp(strike, keys[2], 1) : Rig.lerp(strike, base, 0.25);
  if (f <= S) return Rig.lerp(base, windup, Rig.easeOut(Math.min(1, f / Math.max(1, S * 0.75))));
  if (f <= S + A || m.connected === 'throw') return Rig.lerp(strike, follow, ((f - S) / A) * 0.35);
  const k = (f - S - A) / R;
  if (k < 0.3) return Rig.lerp(Rig.lerp(strike, follow, 0.35), follow, k / 0.3);
  return Rig.lerp(follow, base, Rig.ease((k - 0.3) / 0.7));
}

function bodyPose(v) {
  const st = v.state, t = v.tick;
  if (v.phase === 'intro') return v.stateFrame < 70 ? BOW : Rig.lerp(BOW, IDLE, Rig.ease((v.stateFrame - 70) / 30));
  if (v.phase === 'lose' && st === 'idle') return SLUMP;
  switch (st) {
    case 'idle': {
      const b = Math.sin(t * 0.08);
      return Rig.lerp(IDLE, { legF: [34, -46 - b * 5], legB: [-30, -14 - b * 4], armF: [64 + b * 3, 66 - b * 4], armB: [34 - b * 2, 98] }, 1);
    }
    case 'walk_f': case 'walk_b': {
      const ph = v.stateFrame * 0.2 * (st === 'walk_f' ? 1 : -1);
      const s = Math.sin(ph);
      return Rig.lerp(IDLE, {
        legF: [32 + s * 16, -44 - Math.max(0, Math.cos(ph)) * 18], legB: [-28 - s * 16, -14 - Math.max(0, -Math.cos(ph)) * 18],
        armF: [64 - s * 6, 66], armB: [34 + s * 8, 98]
      }, 1);
    }
    case 'crouch': return CROUCH;
    case 'guard': return GUARD;
    case 'guard_low': return GUARD_LOW;
    case 'blockstun': return Rig.lerp(v.guard === 'low' ? GUARD_LOW : GUARD, { lean: v.guard === 'low' ? 10 : -8 }, 1);
    case 'prejump': return Rig.lerp(IDLE, CROUCH, 0.6);
    case 'land': return Rig.lerp(CROUCH, IDLE, Math.min(1, v.stateFrame / 6));
    case 'air': case 'fall': return v.vy > 2 ? JUMP_UP : Rig.lerp(JUMP_UP, JUMP_TUCK, Math.min(1, (2 - v.vy) / 6));
    case 'dash': return v.vx >= 0 ? DASH_F : DASH_B;
    case 'hitstun': {
      const k = v.stunMax ? v.stun / v.stunMax : 1;
      return Rig.lerp(IDLE, HURT, 0.35 + 0.65 * k);
    }
    case 'launched': case 'thrown': case 'knockdown': case 'ko': return HURT;
    case 'wakeup': return Rig.lerp(CROUCH, IDLE, Rig.ease(v.stateFrame / 18));
    case 'win': return WIN;
    default: return IDLE;
  }
}

function movePose(v) {
  const m = v.move;
  const base = m.id === 'airkick' ? JUMP_TUCK : (m.id === 'low' || m.id === 'sweep') ? CROUCH : IDLE;
  if (m.id === 'chain' && m.frame > m.startup) {
    const k = m.frame - m.startup;
    const step = k < 6 ? 0 : k < 13 ? 1 : 2;
    return animate(m, base, [P.chain[0], CHAIN_STEPS[step]]);
  }
  if (m.id === 'context' && m.frame > m.startup && m.frame < 40) {
    const i = Math.floor((m.frame - 7) / 5);
    const strike = i % 2 ? { lean: 24, armF: [30, 120], armB: [90, 0], legF: [44, -34], legB: [-40, 0] } : P.context[1];
    return Rig.lerp(IDLE, strike, 1);
  }
  if (m.id === 'context' && m.frame >= 40) return animate(Object.assign({}, m, { startup: 39, active: 5, recovery: m.total - 44 }), IDLE, [P.uplift[0], P.uplift[1]]);
  return animate(m, base, P[m.id] || P.tap);
}

// ---------- fighter ----------

export default {
  meta: { name: 'Claude', title: '星芒书灵', colors: [C.clay, C.robe, C.clayLight] },

  body: {
    width: 48, height: 136, crouchHeight: 88,
    walkSpeed: 3.8, backSpeed: 3.1, dashSpeed: 10, dashFrames: 14, backdashFrames: 18,
    jumpSpeed: 15.2, jumpForward: 4.4, gravity: 0.72
  },

  moves: MOVES,

  init(ctx) {
    const em = {};
    let reach = 90;
    for (const m of ctx.enemyMoves) {
      em[m.id] = m;
      if (m.kind === 'normal' && m.stance !== 'air' && m.reach) reach = Math.max(reach, m.reach);
    }
    return {
      em, reach, intent: null, until: 0, lastE: null, lastMove: null, wake: null, aa: null, airPlan: null,
      jumps: 0, gHi: 1, gLo: 1, turtle: 0, close: 1, highSeen: 0, lowSeen: 0, pokes: 0, wakeAtk: 0, wakeCalm: 1,
      tapChain: 0, lastToken: -999, lastHook: -999, hookHit: -999, adv: -999, stunAt: -999,
      shotPlan: null, shotAct: null, projKey: null, projAct: null, cur: null, threat: reach, throws: 0,
      kbKey: null, kbT: -999, kbAmt: 0, stunPlanAt: -999, stunPlan: null, whiffPunish: 0
    };
  },

  think(v, mem) {
    const s = v.self, e = v.enemy, t = v.tick;
    const R = Math.random();
    // My hits push them away, but I see them 12 frames late: add the slide my view hasn't caught up with.
    if (s.move && s.move.connected && s.move.connected !== 'throw') {
      const key = s.move.id + ':' + (t - s.move.frame) + ':' + s.comboOnEnemy;
      if (mem.kbKey !== key) {
        mem.kbKey = key;
        const m = MOVES[s.move.id];
        const hb = (m.hitboxes || []).find(b => b.frames && s.move.frame >= b.frames[0] && s.move.frame <= b.frames[1] + 1);
        const kb = Math.abs((hb && hb.knockback) || m.knockback || 3);
        mem.kbT = t; mem.kbAmt = s.move.connected === 'block' ? Math.max(2.5, kb * 1.15) : kb;
      }
    }
    const slid = n => (n <= 0 ? 0 : mem.kbAmt * 5 * (1 - Math.pow(0.8, n)));
    const d = v.distance + slid(t - mem.kbT) - slid(t - mem.kbT - v.reactionDelay);
    const eff = d - e.width / 2;
    observe(v, mem);
    const hold = (a, n) => { mem.intent = a; mem.until = t + n; return a; };
    const em = e.move ? mem.em[e.move.id] : null;
    const remaining = e.move ? e.move.total - (e.move.frame + v.reactionDelay) : 0;

    // 1. My own move: confirm hits into cancels, keep pressure on block.
    if (s.state === 'move' && s.move) {
      const id = s.move.id, c = s.move.connected;
      if (id === 'hook' && c === 'hit') mem.hookHit = t;
      if (s.canCancel && c === 'hit') {
        const finish = s.meter >= 100 && (e.hp <= 340 || R < 0.45);
        if (id === 'tap') return ++mem.tapChain < 2 ? 'tap' : 'push';
        if (id === 'low') return ++mem.tapChain < 2 ? 'low' : (finish ? 'context' : 'chain');
        if (id === 'push' || id === 'brush') return finish ? 'context' : 'chain';
        if (id === 'heavy') return finish ? 'context' : 'chain';
        if (id === 'uplift') return 'rise';
        if (id === 'chain' && s.meter >= 100) return 'context';
        if (id === 'rise' && s.meter >= 100 && e.hp <= 300) return 'context';
      }
      if (s.canCancel && c === 'block') {
        mem.adv = t;
        if ((id === 'push' || id === 'heavy') && d > 120 && R < 0.3) return 'token';
      }
      return null;
    }
    mem.tapChain = 0;

    // 2. Knockdown / wakeup: decide once.
    if (s.state === 'knockdown' || s.state === 'wakeup') {
      if (!mem.wake) {
        const near = d < 130;
        mem.wake = near && s.meter >= 100 && R < 0.25 ? 'context'
          : near && R < 0.2 ? 'counter' : near && R < 0.32 ? 'rise' : preGuard(mem);
      }
      return mem.wake;
    }
    if (s.state === 'hitstun' || s.state === 'blockstun') { mem.stunAt = t; return guardVs(em, mem); }
    if (mem.wake) { mem.wake = null; mem.stunAt = t; }

    // 3. Air.
    if (s.airborne) {
      if (!s.canAct) return null;
      if (mem.airPlan === null) mem.airPlan = R < 0.8 ? 'kick' : 'none';
      if (mem.airPlan === 'kick' && d < 140 && s.vy < 4) return 'airkick';
      return null;
    }
    mem.airPlan = null;
    if (!s.canAct) return null;

    // 4. Follow-ups: hook pull-in, juggle a launched enemy.
    if (t - mem.hookHit < 40) return d < 110 ? 'heavy' : 'forward';
    if (e.state === 'launched' && d < 110 && e.y > 30) return 'uplift';

    // 5. Anti-air: one plan per enemy jump.
    if (!e.airborne || e.state === 'launched') mem.aa = null;
    if (e.airborne && e.state !== 'launched' && d < 200 && e.y > 15) {
      if (!mem.aa) {
        const jumpy = mem.jumps > 6;
        mem.aa = R < (jumpy ? 0.55 : 0.4) ? 'rise' : R < 0.75 ? 'uplift' : 'guard';
      }
      if (mem.aa === 'rise') return d < 120 ? 'rise' : 'guard';
      if (mem.aa === 'uplift') return d < 100 ? 'uplift' : 'back';
      return 'guard';
    }

    // 6. Projectiles.
    const shot = v.projectiles.find(q => !q.mine && Math.sign(s.x - q.x) === Math.sign(q.vx) && Math.abs(q.x + q.vx * 12 - s.x) < 240);
    if (shot) {
      if (mem.shotPlan !== shot.id) {
        const gap = Math.abs(shot.x + shot.vx * 12 - s.x);
        mem.shotPlan = shot.id;
        mem.shotAct = s.meter >= 100 && d < 420 && R < 0.12 ? 'artifact'
          : gap > 150 && d < 330 && R < 0.35 ? 'jump_forward' : guardVs(mem.em[shot.moveId], mem);
      }
      return mem.shotAct;
    }

    // 7. Punish what I can see is recovering (seen 12 frames late, so count from there).
    if (e.move && remaining > 0 && (e.move.phase === 'recovery' || e.move.connected === 'block' || (e.move.phase === 'active' && em && eff > em.reach + 10))) {
      const p = punisher(remaining, eff, s.meter);
      if (p) return p;
    }
    // 7b. They swung at air from outside their reach: a whiffed normal recovers 8 frames slower.
    // Wait until its active frames are really over, then go.
    if (e.move && em && em.kind === 'normal' && em.stance !== 'air' && !e.move.connected && em.reach && eff > em.reach + 8 &&
        e.move.frame + v.reactionDelay > em.startup + em.active) {
      const total = e.move.whiffed ? e.move.total : em.total + WHIFF;
      const p = punisher(total - (e.move.frame + v.reactionDelay), eff, s.meter);
      if (p) { mem.whiffPunish++; return p; }
    }

    // 8. Incoming attack. A projectile move is dangerous until its shot shows up in my (late) view;
    // rushing specials travel, so their hitbox reach understates them.
    if (em && em.projectile && e.move.frame <= em.startup + em.active && d < 480) {
      const key = e.move.id + ':' + (t - e.move.frame);
      if (mem.projKey !== key) {
        mem.projKey = key;
        mem.projAct = d > 300 && t - mem.lastToken > 40 && R < 0.3 ? 'token' : guardVs(em, mem);
        if (mem.projAct === 'token') mem.lastToken = t;
      }
      return mem.projAct;
    }
    if (e.move && remaining > 0 && !e.move.connected && em && !em.projectile && e.move.frame + v.reactionDelay <= em.startup + em.active) {
      const threat = eff < (em.reach || 90) + (em.kind === 'normal' || em.kind === 'throw' ? 25 : 140);
      if (threat) {
        if (em.kind === 'throw') return R < 0.6 ? 'tap' : 'dash_back';
        const toActive = em.startup - (e.move.frame + v.reactionDelay);
        if (toActive >= 5 && eff < 70) return 'tap';
        if (R < 0.1 && toActive >= 1) return 'counter';
        return guardVs(em, mem);
      }
    }

    // 9. Okizeme: time a meaty or a throw on their wakeup.
    if (e.state === 'knockdown' || e.state === 'wakeup') {
      const sf = e.stateFrame + v.reactionDelay;
      const up = e.state === 'knockdown' ? 34 - sf + 18 : 18 - sf;
      if (d > 85) return 'forward';
      if (!mem.okiPlan) {
        const reversal = mem.wakeAtk / (mem.wakeAtk + mem.wakeCalm);
        mem.okiPlan = R < reversal * 0.85 ? 'bait' : R < 0.5 ? 'low' : R < 0.78 ? 'grab' : 'tap';
      }
      if (up > 6) return 'forward';
      if (mem.okiPlan === 'bait') return preGuard(mem);
      if (mem.okiPlan === 'low' && up <= 4) return 'low';
      if (mem.okiPlan === 'tap' && up <= 3) return 'tap';
      if (mem.okiPlan === 'grab' && up <= 1) return 'grab';
      return preGuard(mem);
    }
    mem.okiPlan = null;

    // 10. Neutral.
    if (mem.intent && t < mem.until) return mem.intent;
    mem.intent = null;
    const leading = s.hp > e.hp * 1.25 && v.timeLeft < 1200;
    const myShot = v.projectiles.some(q => q.mine);
    const turtleRate = mem.turtle / mem.close;
    const lowBias = mem.gHi / (mem.gHi + mem.gLo);

    if (d > 380) {
      if (!myShot && t - mem.lastToken > 70 && R < 0.55) { mem.lastToken = t; return 'token'; }
      if (leading) return hold('guard_low', 12);
      return hold(R < 0.3 ? 'dash_forward' : 'forward', 14);
    }
    if (d > 220) {
      if (!myShot && t - mem.lastToken > 70 && R < 0.22) { mem.lastToken = t; return 'token'; }
      if (R < 0.08 && t - mem.lastHook > 90 && d < 330) { mem.lastHook = t; return 'hook'; }
      if (R < 0.14 && !leading) return 'jump_forward';
      if (R < 0.26) return hold(preGuard(mem), 8);
      return hold(leading ? 'back' : 'forward', 10);
    }
    // Footsies. `edge` is where their best grounded hit stops reaching me. I dance on that line
    // (walking back also blocks), let them swing at air, and only poke when mine outranges theirs
    // or they walk into it.
    const edge = mem.threat + 14;
    const danger = eff < mem.threat + 30;
    const longPoke = ['heavy', 'push', 'sweep', 'low'].find(id => eff <= REACH[id]);
    if (eff > edge + 50) {
      if (R < 0.05 && t - mem.lastHook > 90 && eff < REACH.hook) { mem.lastHook = t; return 'hook'; }
      if (R < 0.06 && !leading) return 'jump_forward';
      if (R < 0.14) return 'dash_forward';
      if (R < 0.26) return hold(preGuard(mem), 8);
      return hold('forward', 6 + Math.floor(R * 8));
    }
    if (eff > edge - 15) {
      if (e.state === 'walk_f' && longPoke && R < 0.5) return longPoke;
      if (s.inCorner && R < 0.3) return R < 0.15 ? 'jump_forward' : 'dash_forward';
      const pick = R;
      if (pick < 0.3) return hold('back', 6 + Math.floor(R * 20));
      if (pick < 0.55) return hold('forward', 4 + Math.floor(R * 6));
      if (pick < 0.68) return hold(preGuard(mem), 8);
      if (pick < 0.76) return hold('idle', 6);
      if (pick < 0.86 && longPoke) return longPoke;
      if (pick < 0.9 && t - mem.lastHook > 90 && eff < REACH.hook) { mem.lastHook = t; return 'hook'; }
      if (pick < 0.95) return 'dash_forward';
      return leading ? hold('back', 10) : 'jump_forward';
    }
    // Inside their range: either fight (below) or walk back out, blocking as I go.
    if (!s.inCorner && t - mem.stunAt >= 10 && R < (leading ? 0.3 : 0.16)) return hold('back', 10);
    // Just out of blockstun or wakeup I'm usually at a disadvantage: respect it,
    // unless they love to throw me there, then beat the throw with my faster grab / palm.
    const throwy = Math.min(1, mem.throws / 5);
    if (t - mem.stunAt < 10) {
      if (mem.stunPlanAt !== mem.stunAt) {
        mem.stunPlanAt = mem.stunAt;
        const th = 0.1 + throwy * 0.5;
        mem.stunPlan = eff < 80 && R < th ? (eff <= 66 && R < th * 0.55 ? 'grab' : 'tap')
          : R < th + 0.1 ? 'dash_back' : preGuard(mem);
      }
      const a = mem.stunPlan;
      if (a === 'grab' || a === 'tap' || a === 'dash_back') mem.stunPlan = preGuard(mem);
      return a;
    }

    // Poke / close range: weighted pick among moves that actually reach.
    const plus = t - mem.adv < 20;
    const close = eff <= 85;
    const opts = [];
    const add = (a, w, n) => { if (w > 0 && (!REACH[a] || eff <= REACH[a])) opts.push([a, w, n]); };
    add(preGuard(mem), (plus ? 0.14 : leading ? 0.4 : 0.26) * (close ? 1 - throwy * 0.6 : 1), close ? 6 : 10);
    const guarding = e.state === 'guard' || e.state === 'guard_low';
    if (close) {
      if (eff <= 66) add('grab', 0.06 + turtleRate * 0.2 + throwy * 0.1 + (guarding ? 0.2 : 0));
      add('tap', 0.16 + throwy * 0.12);
      add('low', 0.06 + lowBias * 0.1 + (e.state === 'guard' ? 0.14 : 0));
      add('brush', e.state === 'guard_low' ? 0.06 + (1 - lowBias) * 0.1 : 0.01);
      add('push', 0.08);
      add('sweep', 0.04);
      add('heavy', 0.04);
      add('chain', 0.04);
      add('counter', 0.02);
      add('dash_back', 0.05 + throwy * 0.06, 8);
    } else {
      add('back', danger ? 0.14 : 0.08, 8);
      add('forward', plus ? 0.25 : danger ? 0.04 : 0.14, 6);
      add('push', 0.12);
      add('low', 0.1);
      add('heavy', 0.06);
      add('sweep', 0.05);
      add('chain', 0.06);
      add('brush', e.state === 'guard_low' ? 0.04 : 0);
    }
    let pick = R * opts.reduce((s, o) => s + o[1], 0);
    for (const [a, w, n] of opts) {
      if ((pick -= w) < 0) return n ? hold(a, n) : a;
    }
    return preGuard(mem);
  },

  draw(g, v) {
    const t = v.tick;
    let pose = v.state === 'move' && v.move ? movePose(v) : bodyPose(v);
    if (v.airborne && pose.ground !== false) pose = Object.assign({}, pose, { ground: false });
    const j = Rig.solve(pose);
    const m = v.move;
    const special = m && (m.kind === 'special' || m.kind === 'super');
    const charging = special && m.phase === 'startup';
    const superReady = v.meter >= 100;

    // Spine frame for the robe.
    const ux0 = j.neck.x - j.hip.x, uy0 = j.neck.y - j.hip.y;
    const ul = Math.hypot(ux0, uy0) || 1;
    const ux = ux0 / ul, uy = uy0 / ul, fx = uy, fy = -ux;
    const H = j.hip;
    const at = (b, f, u) => [b.x + fx * f + ux * u, b.y + fy * f + uy * u];

    // Coat tails and sash ribbons trail behind.
    const wave = Math.sin(t * 0.15), speed = Math.min(1, Math.abs(v.vx) / 8);
    const tail = 30 + speed * 22 + (v.airborne ? 10 : 0);
    const [tbx, tby] = at(H, -10, 2);
    g.poly(C.robeShade, [tbx, tby, tbx - tail * 0.5, tby - 30 + wave * 3, tbx - tail, tby - 40 + wave * 6, tbx - tail * 0.7, tby - 22 + wave * 4, tbx + 6, tby - 8], 1, C.ink, 2);
    const [sbx, sby] = at(H, -9, 8);
    g.curve(C.clayDeep, 6, sbx, sby, sbx - 14, sby - 4 + wave * 5, sbx - tail * 0.8, sby - 12 - wave * 6, sbx - tail * 1.1, sby - 6 + wave * 9, 1);
    g.curve(C.clay, 4, sbx, sby + 2, sbx - 12, sby + wave * 4, sbx - tail * 0.7, sby - 2 - wave * 7, sbx - tail * 0.95, sby + 4 + wave * 7, 1);

    // Back limbs (shaded).
    limb(g, [j.hip.x, j.hip.y, j.kneeB.x, j.kneeB.y], C.robeShade, 12);
    limb(g, [j.kneeB.x, j.kneeB.y, j.footB.x, j.footB.y], '#3A322C', 8);
    g.line(C.ink, 7, [j.footB.x - 3, j.footB.y + 1, j.footB.x + 7, j.footB.y + 1], 1);
    limb(g, [j.shoulder.x, j.shoulder.y, j.elbowB.x, j.elbowB.y], C.robeShade, 10);
    limb(g, [j.elbowB.x, j.elbowB.y, j.handB.x, j.handB.y], '#DDD3C4', 7.5);
    g.circle('#E8DFD2', j.handB.x, j.handB.y, 6, 1, C.ink, 2);

    // Robe torso + collar + sash.
    const torso = [
      ...at(H, -11, -3), ...at(H, 11, -3), ...at(H, 13, 22),
      ...at(j.shoulder, 10, 0), ...at(j.neck, 3, 2), ...at(j.neck, -6, 1), ...at(j.shoulder, -11, -2)
    ];
    g.poly(C.robe, torso, 1, C.ink, 2.6);
    const [c1x, c1y] = at(j.neck, 2, 0), [c2x, c2y] = at(H, 9, 26), [c3x, c3y] = at(j.neck, -4, 0);
    g.line(C.trim, 3, [c3x, c3y, c2x, c2y], 1);
    g.line(C.trim, 3, [c1x, c1y, c2x - fx * 3, c2y - fy * 3], 0.7);
    const [w1x, w1y] = at(H, -12, 7), [w2x, w2y] = at(H, 13, 7);
    g.line(C.ink, 9, [w1x, w1y, w2x, w2y], 1);
    g.line(C.clay, 6, [w1x, w1y, w2x, w2y], 1);

    // Front leg: robe flap over the thigh, dark trousers, shoe.
    limb(g, [j.hip.x, j.hip.y, j.kneeF.x, j.kneeF.y], C.robe, 13);
    limb(g, [j.kneeF.x, j.kneeF.y, j.footF.x, j.footF.y], C.pants, 8.5);
    g.line(C.ink, 7.5, [j.footF.x - 3, j.footF.y + 1, j.footF.x + 8, j.footF.y + 1], 1);

    // Head: the Claude starburst. Spins up while charging, glows gold when super is ready.
    const hx = j.head.x, hy = j.head.y;
    const rot = t * 0.02 + (charging ? m.frame * 0.3 : 0);
    const len = 20 + (charging ? 5 : 0) + (v.state === 'win' ? 4 : 0);
    g.glow(superReady ? C.gold : C.clay, hx, hy, special ? 52 : 30, special ? 0.55 : 0.22);
    g.line(C.ink, 7, [j.neck.x, j.neck.y, hx - (hx - j.neck.x) * 0.4, hy - (hy - j.neck.y) * 0.4], 1);
    starburst(g, hx, hy, len, rot, v.state === 'hitstun' && v.stun > 0 && t % 4 < 2 ? C.clayLight : C.clay, superReady ? C.gold : C.clayLight);

    // Front arm: sleeve + wrapped forearm + palm.
    limb(g, [j.shoulder.x, j.shoulder.y, j.elbowF.x, j.elbowF.y], C.robe, 11);
    limb(g, [j.elbowF.x, j.elbowF.y, j.handF.x, j.handF.y], C.skin, 8);
    g.line(C.clay, 3, [j.elbowF.x + (j.handF.x - j.elbowF.x) * 0.55, j.elbowF.y + (j.handF.y - j.elbowF.y) * 0.55,
      j.elbowF.x + (j.handF.x - j.elbowF.x) * 0.75, j.elbowF.y + (j.handF.y - j.elbowF.y) * 0.75], 1);
    const hot = special && m.phase !== 'recovery';
    if (hot) g.glow(m.kind === 'super' ? C.gold : C.clay, j.handF.x, j.handF.y, 18 + (charging ? (m.frame / m.startup) * 20 : 26), 0.7);
    g.circle(hot ? C.clayLight : C.paper, j.handF.x, j.handF.y, 7, 1, C.ink, 2.2);

    if (charging) {
      for (let i = 0; i < 3; i++) {
        const a = t * 0.25 + i * 2.09, r = 34 - (m.frame / m.startup) * 18;
        star(g, j.handF.x + Math.cos(a) * r, j.handF.y + Math.sin(a) * r, 6, C.gold, 0.9, t * 0.2);
      }
    }
    if (m) drawMoveFx(g, v, j);
    if (v.state === 'win') {
      g.poly(C.paper, [j.handB.x - 2, j.handB.y + 4, j.handB.x + 22, j.handB.y + 10, j.handB.x + 22, j.handB.y - 12, j.handB.x - 2, j.handB.y - 18], 1, C.ink, 2);
      g.poly(C.paper, [j.handB.x - 2, j.handB.y + 4, j.handB.x - 24, j.handB.y + 10, j.handB.x - 24, j.handB.y - 12, j.handB.x - 2, j.handB.y - 18], 1, C.ink, 2);
      g.line(C.clay, 2, [j.handB.x - 2, j.handB.y + 4, j.handB.x - 2, j.handB.y - 18], 1);
      g.text(v.round % 2 ? 'Happy to help.' : 'Good game!', 0, j.head.y + 44, 16, C.clayLight, Math.min(1, v.stateFrame / 20));
    }
  },

  drawProjectile(g, p) {
    if (p.moveId === 'artifact') {
      const s = 1 + Math.sin(p.age * 0.3) * 0.04;
      g.glow(C.gold, 0, 0, 90, 0.5);
      g.push(); g.scale(s, s);
      g.poly(C.paper, [-52, -46, 52, -46, 52, 46, -52, 46], 0.95, C.clay, 4);
      g.poly(C.clay, [-52, 46, 52, 46, 52, 32, -52, 32], 1);
      for (let i = 0; i < 3; i++) g.circle(C.paper, -42 + i * 10, 39, 3, 1);
      for (let i = 0; i < 5; i++) {
        const w = 30 + ((i * 37 + p.age * 3) % 60);
        g.line(i % 2 ? C.clayDeep : C.ink, 4, [-40, 20 - i * 12, -40 + w, 20 - i * 12], 0.8);
      }
      starburst(g, 34, -26, 14, p.age * 0.15, C.clay, C.gold);
      g.pop();
      return;
    }
    const word = 'Claude';
    const ch = word[Math.floor(p.age / 6) % word.length];
    g.glow(C.clay, 0, 0, 46, 0.55);
    for (let i = 1; i <= 3; i++) g.circle(C.clay, -20 - i * 12, Math.sin(p.age * 0.4 + i) * 3, 5 - i, 0.6 - i * 0.15);
    g.poly(C.paper, [-20, -15, 18, -15, 22, -11, 22, 15, -20, 15], 1, C.clay, 3);
    g.text(ch, 1, -7, 22, C.clayDeep, 1);
  }
};

function drawMoveFx(g, v, j) {
  const m = v.move, t = v.tick;
  const act = m.phase === 'active';
  const hx = j.handF.x, hy = j.handF.y;

  // Palm / foot wave: shows the reach of the hitbox beyond the limb.
  const wave = WAVES[m.id];
  const hb = wave && act && MOVES[m.id].hitboxes.find(b => !b.frames || (m.frame >= b.frames[0] && m.frame <= b.frames[1]));
  if (hb) {
    const sx = wave.foot ? j.footF.x : hx, sy = wave.foot ? j.footF.y : hy;
    const ex = hb.x + hb.w / 2, hh = hb.h * 0.45;
    const k = (m.frame - m.startup) / Math.max(1, m.active);
    g.poly(wave.color, [sx, sy - 4, ex - 10, hb.y - hh, ex + 4, hb.y, ex - 10, hb.y + hh, sx, sy + 4], 0.55 - k * 0.3);
    g.curve(C.paper, 2.5, sx, sy, (sx + ex) / 2, hb.y + hh * 0.6, ex - 14, hb.y + hh * 0.4, ex, hb.y, 0.8 - k * 0.4);
    if (!wave.foot) star(g, ex - 6, hb.y, 7 + 3 * Math.sin(t), C.gold, 0.9 - k * 0.4, t * 0.4);
  }

  if (m.id === 'brush') {
    const a = j.handFAngle * Math.PI / 180;
    const dx = Math.sin(a), dy = -Math.cos(a);
    g.line('#7A5230', 4, [hx - dx * 8, hy - dy * 8, hx + dx * 26, hy + dy * 26], 1);
    g.poly(C.ink, [hx + dx * 24 - dy * 4, hy + dy * 24 + dx * 4, hx + dx * 40, hy + dy * 40, hx + dx * 24 + dy * 4, hy + dy * 24 - dx * 4], 1);
    if (act || (m.phase === 'recovery' && m.frame - m.startup - m.active < 6)) {
      const fade = act ? 0.9 : 0.9 - (m.frame - m.startup - m.active) * 0.15;
      g.curve(C.ink, 11, 20, 170, 70, 165, 95, 110, 80, 40, fade);
      g.curve(C.clayDeep, 3, 24, 166, 70, 160, 92, 110, 78, 44, fade * 0.8);
    }
  }
  if (m.id === 'hook' && m.phase !== 'startup') {
    const r = act ? 1 : Math.max(0, 1 - (m.frame - m.startup - m.active) / 10);
    const ex = hx + 214 * r;
    if (r > 0) {
      g.line(C.clayLight, 2.5, [hx, hy, ex, hy], 0.9);
      g.circle(C.paper, ex, hy, 14, 1, C.clay, 3);
      g.text('{ }', ex, hy - 5, 14, C.clayDeep, 1);
    }
  }
  if (m.id === 'chain' && m.frame > m.startup) {
    const k = m.frame - m.startup;
    const step = k < 6 ? 0 : k < 13 ? 1 : 2;
    const local = k - [0, 6, 13][step];
    g.text(String(step + 1), hx + 8, hy + 18 + local * 1.5, 18, C.clayLight, Math.max(0, 1 - local / 10));
  }
  if (m.id === 'counter' && m.frame <= 10) {
    const a = 0.35 + 0.25 * Math.sin(t * 0.8);
    g.poly(C.paper, [40, 40, 78, 46, 78, 150, 40, 144], a + 0.2, C.gold, 3);
    for (let i = 0; i < 4; i++) g.line(C.ink, 2, [47, 128 - i * 18, 72, 132 - i * 18], a);
    g.text('宪', 59, 70, 20, C.clayDeep, a + 0.3);
  }
  if (m.id === 'rise' && act) {
    for (let i = 0; i < 4; i++) star(g, hx + Math.sin(t + i) * 12, hy - 20 - i * 22, 8 - i, C.gold, 0.8 - i * 0.15, t * 0.3);
  }
  if (m.id === 'context' && m.phase !== 'recovery') {
    for (let i = 0; i < 7; i++) {
      const y = 40 + i * 16, x0 = -40 - ((t * 9 + i * 53) % 160);
      g.line(i % 2 ? C.clayLight : C.paper, 3, [x0, y, x0 + 26 + (i * 13) % 30, y], 0.45);
    }
    if (m.frame >= 40 && act) starburst(g, hx, hy, 46, t * 0.2, C.clay, C.gold);
  }
  if (m.id === 'artifact' && m.phase === 'startup') {
    const k = m.frame / m.startup;
    g.poly(C.paper, [hx - 20 * k, hy + 10, hx + 20 * k, hy + 10, hx + 20 * k, hy + 10 + 30 * k, hx - 20 * k, hy + 10 + 30 * k], 0.8, C.clay, 2);
  }
  if (m.id === 'token' && m.phase === 'startup') g.text('Claude'.slice(0, 1 + Math.floor(m.frame / 3)), hx, hy + 20, 12, C.clayLight, 0.9);
}
