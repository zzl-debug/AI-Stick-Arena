const C = {
  main: '#00e8ff',
  dark: '#070b12',
  light: '#f4f7fb',
  mid: '#7ad7ea',
  visor: '#ff4fd8',
  core: '#9b7bff',
  back: '#8aa0b8'
};

const IDLE = { lean: 11, head: 3, armF: [56, 94], armB: [30, 114], legF: [34, -46], legB: [-30, -14] };
const CROUCH = { lean: 22, head: -8, armF: [58, 96], armB: [38, 108], legF: [62, -112], legB: [12, -88] };
const JUMP = { lean: 6, head: 2, armF: [72, 68], armB: [-28, 72], legF: [70, -110], legB: [18, -100], ground: false };
const FALL = { lean: -4, head: -4, armF: [40, 50], armB: [-50, 40], legF: [28, -40], legB: [-18, -30], ground: false };
const GUARD = { lean: 2, head: 12, armF: [80, 98], armB: [68, 106], legF: [30, -44], legB: [-30, -12] };
const GUARD_LOW = { lean: 18, head: 8, armF: [74, 100], armB: [62, 108], legF: [64, -114], legB: [14, -90] };
const HURT = { lean: -26, head: -22, armF: [-42, 38], armB: [-72, 28], legF: [16, -10], legB: [-26, 0] };
const LAUNCH = { lean: -38, head: -28, armF: [-70, 20], armB: [-90, 16], legF: [50, -20], legB: [-40, -10], ground: false };
const DOWN = { lean: -78, head: -16, armF: [-20, 30], armB: [-50, 24], legF: [80, -20], legB: [50, -10], y: -18 };
const WAKE = { lean: 28, head: -6, armF: [40, 80], armB: [20, 90], legF: [70, -100], legB: [20, -80] };
const DASH = { lean: 28, head: 6, armF: [-20, 40], armB: [-50, 30], legF: [50, -30], legB: [-40, -20] };
const BACKDASH = { lean: -18, head: -8, armF: [40, 70], armB: [20, 80], legF: [10, -20], legB: [-50, -10] };
const LAND = { lean: 16, head: -4, armF: [50, 80], armB: [28, 90], legF: [58, -100], legB: [8, -80] };
const PREJUMP = { lean: 20, head: -6, armF: [48, 88], armB: [26, 96], legF: [60, -108], legB: [10, -86] };
const WIN = { lean: -6, head: -8, armF: [168, 8], armB: [150, 12], legF: [28, -36], legB: [-26, -10] };
const KO = { lean: -86, head: -20, armF: [-10, 20], armB: [-40, 16], legF: [88, -8], legB: [60, -6], y: -22 };

const POSES = {
  jab: [
    { lean: 6, armF: [42, 118], armB: [28, 110] },
    { lean: 16, armF: [90, 4], armB: [24, 108] }
  ],
  mid: [
    { lean: -4, armF: [-10, 90], armB: [36, 100], legF: [28, -40] },
    { lean: 18, armF: [92, 2], armB: [18, 100], legF: [40, -36] }
  ],
  heavy: [
    { lean: -14, head: -6, armF: [-50, 70], armB: [-20, 80], legF: [22, -30], legB: [-36, -8] },
    { lean: 24, head: 8, armF: [96, 0], armB: [-8, 70], legF: [48, -28], legB: [-40, -6] }
  ],
  kick: [
    { lean: -8, legF: [20, -70], armF: [40, 90] },
    { lean: -12, legF: [88, -4], legB: [-18, -20], armF: [30, 80], armB: [-20, 70] }
  ],
  upper: [
    { lean: 22, armF: [28, 124], legF: [40, -70] },
    { lean: -10, armF: [172, 4], armB: [20, 90], legF: [36, -60] }
  ],
  overhead: [
    { lean: -8, armF: [160, 20], armB: [40, 90], legF: [26, -36] },
    { lean: 20, armF: [70, 8], armB: [24, 80], legF: [42, -30] }
  ],
  c_jab: [
    { lean: 18, armF: [50, 110] },
    { lean: 24, armF: [88, 6], armB: [34, 100] }
  ],
  low: [
    { lean: 16, legF: [42, -86] },
    { lean: -4, legF: [86, -2], legB: [-8, -92], armF: [40, 90] }
  ],
  sweep: [
    { lean: 10, legF: [30, -100], legB: [8, -80] },
    { lean: -16, legF: [96, 0], legB: [-20, -70], armF: [20, 70], armB: [-30, 60] }
  ],
  air_kick: [
    { lean: 4, legF: [70, -120], ground: false },
    { lean: -18, legF: [78, -2], legB: [16, -96], armF: [40, 60], ground: false }
  ],
  air_dive: [
    { lean: -10, armF: [-30, 80], armB: [-50, 70], legF: [40, -80], ground: false },
    { lean: 28, armF: [100, 8], armB: [70, 20], legF: [20, -40], ground: false }
  ],
  grab: [
    { lean: 8, armF: [70, 40], armB: [50, 50] },
    { lean: -8, armF: [128, 36], armB: [118, 28], legF: [36, -40] }
  ],
  wave: [
    { lean: -10, armF: [-42, 62], armB: [-52, 58], legF: [28, -40] },
    { lean: 16, armF: [92, 2], armB: [86, 4], legF: [38, -34] }
  ],
  rising: [
    { lean: 26, armF: [24, 128], legF: [44, -78], legB: [-20, -30] },
    { lean: -12, armF: [176, 2], armB: [30, 80], legF: [50, -50], ground: false }
  ],
  rush: [
    { lean: -6, armF: [-20, 100], armB: [20, 90], legF: [20, -30] },
    { lean: 26, armF: [70, 70], armB: [-10, 50], legF: [56, -24], legB: [-36, -8] }
  ],
  slide: [
    { lean: 18, legF: [50, -100], legB: [16, -86] },
    { lean: -8, legF: [100, 0], legB: [-30, -40], armF: [30, 70], y: -8 }
  ],
  super: [
    { lean: -16, head: -8, armF: [-70, 70], armB: [-86, 56], legF: [20, -28], legB: [-40, -8] },
    { lean: 18, armF: [94, 2], armB: [82, 10], legF: [50, -36], legB: [-44, 0] }
  ]
};

function clamp(t, a, b) { return t < a ? a : t > b ? b : t; }
function lerp(a, b, t) { return a + (b - a) * t; }

function movePose(v, base) {
  const m = v.move;
  const pair = POSES[m.id];
  if (!pair) return base;
  const windup = Rig.lerp(base, pair[0], 1);
  const strike = Rig.lerp(base, pair[1], 1);
  if (m.id === 'super' && m.frame > m.startup && m.frame <= m.startup + m.active) {
    const pulse = Math.sin(m.frame * 0.7);
    return Rig.lerp(strike, {
      lean: 16 + pulse * 6,
      armF: [90 + pulse * 8, 4],
      armB: [78 - pulse * 10, 12 + pulse * 8]
    }, 1);
  }
  if (m.frame <= m.startup) return Rig.lerp(base, windup, Rig.easeOut(m.frame / Math.max(1, m.startup)));
  if (m.frame <= m.startup + m.active || m.connected === 'throw') return strike;
  const recT = (m.frame - m.startup - m.active) / Math.max(1, m.recovery);
  return Rig.lerp(strike, base, Rig.ease(clamp(recT, 0, 1)));
}

function pickPose(v) {
  const st = v.state;
  if (st === 'move' && v.move) {
    const id = v.move.id;
    const base = (id === 'c_jab' || id === 'low' || id === 'sweep' || id === 'slide') ? CROUCH
      : (id === 'air_kick' || id === 'air_dive') ? JUMP
      : IDLE;
    return movePose(v, base);
  }
  if (st === 'crouch' || st === 'guard_low') return st === 'guard_low' ? GUARD_LOW : CROUCH;
  if (st === 'prejump') return PREJUMP;
  if (st === 'land') return LAND;
  if (st === 'guard' || st === 'blockstun') return v.guard === 'low' ? GUARD_LOW : GUARD;
  if (st === 'air') return JUMP;
  if (st === 'fall') return FALL;
  if (st === 'dash') return v.vx >= 0 ? DASH : BACKDASH;
  if (st === 'wakeup') return WAKE;
  if (st === 'knockdown') return DOWN;
  if (st === 'ko') return KO;
  if (st === 'win') return WIN;
  if (st === 'launched' || st === 'thrown') return LAUNCH;
  if (st === 'hitstun') return HURT;
  if (st === 'walk_f' || st === 'walk_b') {
    const ph = v.stateFrame * 0.22;
    const dir = st === 'walk_b' ? -1 : 1;
    return Rig.lerp(IDLE, {
      lean: 11 + dir * 3,
      legF: [34 + Math.sin(ph) * 18 * dir, -46],
      legB: [-30 - Math.sin(ph) * 18 * dir, -14],
      armF: [56 + Math.sin(ph) * 8, 94],
      armB: [30 - Math.sin(ph) * 8, 114]
    }, 1);
  }
  const breath = Math.sin(v.tick * 0.08) * 2;
  return Rig.lerp(IDLE, { lean: 11 + breath * 0.3, armF: [56, 94 + breath], armB: [30, 114 - breath] }, 1);
}

function drawGear(g, j, v) {
  const hx = j.head.x, hy = j.head.y;
  g.glow(C.main, hx, hy + 2, 16, 0.35);
  g.poly(C.dark, [
    hx - 12, hy + 5,
    hx + 13, hy + 6,
    hx + 11, hy - 3,
    hx - 10, hy - 4
  ], 0.95, C.main, 2);
  g.line(C.visor, 2.4, [hx - 8, hy + 1.5, hx + 9, hy + 2.2], 0.95);
  g.circle(C.light, hx + 4, hy + 2, 1.6, 0.9);
  const antX = hx - 2, antY = hy + (j.headR || 13) + 2;
  g.line(C.mid, 3, [hx, hy + 10, antX, antY + 12], 0.95);
  g.circle(C.main, antX, antY + 14, 4.2, 0.95, C.light, 1.4);
  g.glow(C.main, antX, antY + 14, 10 + Math.sin(v.tick * 0.2) * 2, 0.55);

  const nx = j.neck.x, ny = j.neck.y;
  g.glow(C.core, nx, ny - 16, 14, 0.4);
  g.circle(C.core, nx + 1, ny - 18, 5.5, 0.9, C.main, 1.6);
  g.circle(C.light, nx + 1, ny - 18, 2.2, 0.85);

  g.circle(C.main, j.handF.x, j.handF.y, 7.2, 0.95, C.light, 1.5);
  g.circle(C.dark, j.handF.x, j.handF.y, 3.2, 0.9);
  g.circle(C.mid, j.handB.x, j.handB.y, 6.2, 0.85, C.main, 1.2);

  g.curve(C.main, 3, j.neck.x - 4, j.neck.y - 2, j.hip.x - 18, j.hip.y + 10, j.hip.x - 22, j.hip.y - 8, j.hip.x - 10, j.hip.y - 28, 0.55);
}

function drawMoveFx(g, j, v) {
  const m = v.move;
  if (!m) return;
  const active = m.phase === 'active' || m.connected === 'throw';
  const wind = m.phase === 'startup';
  if (m.kind === 'normal' && active) {
    g.glow(C.main, j.handF.x, j.handF.y, 18, 0.45);
  }
  if (m.id === 'wave') {
    const t = m.frame;
    g.glow(C.main, j.handF.x, j.handF.y, 22 + t * 0.6, 0.55);
    g.arc(C.light, 3, (j.handF.x + j.handB.x) * 0.5, (j.handF.y + j.handB.y) * 0.5, 16 + t * 0.4, 0, Math.PI * 2, 0.7);
    if (wind) g.text('…?', j.head.x + 18, j.head.y + 22, 14, C.main, 0.8);
  }
  if (m.id === 'rising') {
    g.glow(C.core, j.handF.x, j.handF.y, 28, 0.7);
    g.arc(C.main, 4, j.hip.x, j.hip.y + 20, 26 + m.frame, -0.4, 2.2, 0.65);
    g.line(C.light, 3, [j.handF.x, j.handF.y, j.handF.x + 6, j.handF.y + 28], 0.8);
  }
  if (m.id === 'rush' || m.id === 'slide') {
    g.glow(C.main, j.hip.x - 10, j.hip.y, 20, 0.4);
    g.line(C.main, 3, [j.hip.x - 28, j.hip.y + 8, j.hip.x - 8, j.hip.y + 4], 0.55);
    g.line(C.mid, 2, [j.hip.x - 34, j.hip.y - 4, j.hip.x - 12, j.hip.y - 2], 0.45);
  }
  if (m.id === 'overhead' && (wind || active)) {
    g.arc(C.visor, 3, j.handF.x, j.handF.y, 18, -0.2, 1.8, 0.7);
  }
  if (m.id === 'super') {
    const r = 34 + Math.sin(v.tick * 0.4) * 6;
    g.glow(C.core, j.neck.x, j.neck.y - 10, 50, 0.55);
    g.arc(C.main, 4, 0, 70, r, 0, Math.PI * 2, 0.75);
    g.arc(C.visor, 2.5, 0, 70, r + 12, m.frame * 0.2, m.frame * 0.2 + 4.2, 0.7);
    g.arc(C.light, 2, 0, 70, r - 10, -m.frame * 0.25, -m.frame * 0.25 + 3.4, 0.6);
    if (m.phase !== 'recovery') g.text('GROK', 0, 168, 16, C.main, 0.9);
    for (let i = 0; i < 5; i++) {
      const a = v.tick * 0.15 + i * 1.25;
      g.circle(C.light, Math.cos(a) * (28 + i * 3), 70 + Math.sin(a) * 22, 2.4, 0.8);
    }
  }
  if (m.kind === 'throw' && m.connected === 'throw') {
    g.glow(C.visor, j.handF.x, j.handF.y, 24, 0.6);
  }
}

function incomingProjectile(v) {
  const s = v.self;
  let best = null;
  for (let i = 0; i < v.projectiles.length; i++) {
    const p = v.projectiles[i];
    if (p.mine) continue;
    const front = (p.x - s.x) * s.facing;
    const toward = p.vx * s.facing < 0;
    if (front > -10 && front < 340 && toward) {
      if (!best || front < best.front) best = { p, front };
    }
  }
  return best;
}

function myProjectileCount(v) {
  let n = 0;
  for (let i = 0; i < v.projectiles.length; i++) if (v.projectiles[i].mine) n++;
  return n;
}

function enemyMoveInfo(mem, e) {
  if (!e.move) return null;
  return mem.em[e.move.id] || e.move;
}

export default {
  meta: { name: 'Grok', title: '好奇格斗核', colors: [C.main, C.dark, C.light] },
  body: {
    width: 48, height: 134, crouchHeight: 88,
    walkSpeed: 3.5, backSpeed: 2.9, dashSpeed: 9.2, dashFrames: 16, backdashFrames: 20,
    jumpSpeed: 15.2, jumpForward: 4.3, gravity: 0.72
  },
  moves: {
    jab: {
      name: '快刺拳', kind: 'normal', stance: 'stand',
      startup: 4, active: 2, recovery: 8, damage: 34, hitstun: 15, blockstun: 8,
      guard: 'mid', knockback: 3.5, hitstop: 6, chip: 0,
      hitboxes: [{ x: 64, y: 100, w: 38, h: 20 }],
      fx: { style: 'strike', color: C.main }
    },
    mid: {
      name: '中段直拳', kind: 'normal', stance: 'stand',
      startup: 6, active: 3, recovery: 13, damage: 50, hitstun: 18, blockstun: 11,
      guard: 'mid', knockback: 5, hitstop: 8,
      hitboxes: [{ x: 78, y: 96, w: 46, h: 22 }],
      fx: { style: 'strike', color: C.main }
    },
    heavy: {
      name: '重裂拳', kind: 'normal', stance: 'stand',
      startup: 9, active: 4, recovery: 20, damage: 80, hitstun: 22, blockstun: 12,
      guard: 'mid', knockback: 8, hitstop: 13,
      hitboxes: [{ x: 88, y: 92, w: 52, h: 28 }],
      fx: { style: 'strike', color: C.visor }
    },
    kick: {
      name: '探针踢', kind: 'normal', stance: 'stand',
      startup: 7, active: 3, recovery: 15, damage: 56, hitstun: 18, blockstun: 11,
      guard: 'mid', knockback: 6.5, hitstop: 9,
      hitboxes: [{ x: 94, y: 52, w: 58, h: 24 }],
      fx: { style: 'strike', color: C.mid }
    },
    upper: {
      name: '对空上勾', kind: 'normal', stance: 'stand',
      startup: 7, active: 5, recovery: 18, damage: 62, hitstun: 20, blockstun: 12,
      guard: 'mid', knockback: 4, launch: 11, hitstop: 11,
      hitboxes: [{ x: 38, y: 128, w: 46, h: 72 }],
      fx: { style: 'wind', color: C.main }
    },
    overhead: {
      name: '头顶劈问', kind: 'normal', stance: 'stand',
      startup: 17, active: 3, recovery: 20, damage: 72, hitstun: 21, blockstun: 14,
      guard: 'high', knockback: 6, hitstop: 12,
      hitboxes: [{ x: 70, y: 112, w: 50, h: 36 }],
      fx: { style: 'slash', color: C.visor }
    },
    c_jab: {
      name: '蹲刺拳', kind: 'normal', stance: 'crouch',
      startup: 4, active: 2, recovery: 8, damage: 30, hitstun: 14, blockstun: 8,
      guard: 'mid', knockback: 3, hitstop: 6,
      hitboxes: [{ x: 60, y: 68, w: 38, h: 18 }],
      fx: { style: 'strike', color: C.main }
    },
    low: {
      name: '下段踢', kind: 'normal', stance: 'crouch',
      startup: 6, active: 3, recovery: 12, damage: 42, hitstun: 16, blockstun: 10,
      guard: 'low', knockback: 4.5, hitstop: 7,
      hitboxes: [{ x: 74, y: 16, w: 54, h: 22 }],
      fx: { style: 'strike', color: C.mid }
    },
    sweep: {
      name: '扫堂腿', kind: 'normal', stance: 'crouch',
      startup: 8, active: 4, recovery: 22, damage: 58, hitstun: 18, blockstun: 11,
      guard: 'low', knockback: 7, knockdown: true, hitstop: 11,
      hitboxes: [{ x: 92, y: 14, w: 70, h: 24 }],
      fx: { style: 'wind', color: C.main }
    },
    air_kick: {
      name: '飞踢', kind: 'normal', stance: 'air',
      startup: 6, active: 8, recovery: 8, damage: 50, hitstun: 16, blockstun: 12,
      guard: 'high', knockback: 6, hitstop: 9,
      hitboxes: [{ x: 54, y: 34, w: 52, h: 40 }],
      fx: { style: 'strike', color: C.main }
    },
    air_dive: {
      name: '俯冲拳', kind: 'normal', stance: 'air',
      startup: 8, active: 10, recovery: 8, damage: 58, hitstun: 16, blockstun: 12,
      guard: 'high', knockback: 5, hitstop: 10,
      hitboxes: [{ x: 42, y: 22, w: 46, h: 38 }],
      fx: { style: 'energy', color: C.core }
    },
    grab: {
      name: '好奇擒拿', kind: 'throw', stance: 'stand',
      startup: 5, active: 3, recovery: 24, damage: 120, hitstun: 20, blockstun: 0,
      guard: 'unblockable', knockback: 0, hitstop: 12,
      hitboxes: [{ x: 48, y: 70, w: 50, h: 80 }],
      fling: { vx: 8.2, vy: 11 },
      fx: { style: 'energy', color: C.visor }
    },
    wave: {
      name: '好奇波', kind: 'special', stance: 'stand',
      startup: 14, active: 2, recovery: 26, damage: 58, hitstun: 18, blockstun: 14,
      guard: 'mid', knockback: 6, chip: 0.18, hitstop: 8,
      projectile: { frame: 15, x: 58, y: 92, vx: 8.4, vy: 0, gravity: 0, w: 40, h: 28, life: 92, hits: 1, damage: 58, guard: 'mid', chip: 0.18 },
      fx: { style: 'energy', color: C.main }
    },
    rising: {
      name: '升龙核击', kind: 'special', stance: 'stand',
      startup: 4, active: 8, recovery: 28, damage: 100, hitstun: 24, blockstun: 14,
      guard: 'mid', knockback: 5, launch: 13, knockdown: true, chip: 0.12, hitstop: 12,
      hitboxes: [{ x: 34, y: 118, w: 50, h: 104 }],
      motion: [{ frames: [5, 12], dx: 2.2, dy: 8.6 }],
      invuln: [1, 6],
      fx: { style: 'lightning', color: C.core }
    },
    rush: {
      name: '突进肘', kind: 'special', stance: 'stand',
      startup: 11, active: 4, recovery: 20, damage: 78, hitstun: 20, blockstun: 13,
      guard: 'mid', knockback: 8, chip: 0.16, hitstop: 11,
      hitboxes: [{ x: 82, y: 88, w: 70, h: 40 }],
      motion: [{ frames: [7, 15], dx: 7.2 }],
      fx: { style: 'wind', color: C.main }
    },
    slide: {
      name: '滑铲问号', kind: 'special', stance: 'crouch',
      startup: 10, active: 6, recovery: 22, damage: 68, hitstun: 18, blockstun: 12,
      guard: 'low', knockback: 7, knockdown: true, chip: 0.14, hitstop: 10,
      hitboxes: [{ x: 74, y: 16, w: 82, h: 24 }],
      motion: [{ frames: [6, 16], dx: 8.0, dy: 0 }],
      fx: { style: 'wind', color: C.mid }
    },
    super: {
      name: '奇点爆发', kind: 'super', stance: 'stand',
      startup: 7, active: 28, recovery: 34, damage: 45, hitstun: 22, blockstun: 16,
      guard: 'mid', knockback: 3, chip: 0.22, hitstop: 8, cost: 100,
      invuln: [1, 8],
      hitboxes: [0, 1, 2, 3].map(i => ({
        x: 88, y: 92, w: 118, h: 96,
        frames: [8 + i * 6, 11 + i * 6],
        group: i, damage: 45, hitstun: 22, blockstun: 14
      })).concat([{
        x: 96, y: 94, w: 130, h: 108,
        frames: [32, 35], group: 4,
        damage: 160, hitstun: 28, blockstun: 16,
        knockdown: true, knockback: 16, hitstop: 14
      }]),
      motion: [{ frames: [8, 33], dx: 2.1 }],
      fx: { style: 'lightning', color: C.main }
    }
  },

  init(ctx) {
    const em = {};
    const list = (ctx && ctx.enemyMoves) || [];
    for (let i = 0; i < list.length; i++) em[list[i].id] = list[i];
    return {
      em,
      intent: 'idle',
      until: 0,
      lastAct: 'idle',
      lastAttack: '',
      seenJump: 0,
      seenGuard: 0,
      seenThrow: 0,
      seenLow: 0,
      seenHigh: 0,
      seenDash: 0,
      blockMe: 0,
      hitMe: 0,
      plan: 'neutral',
      woke: 0
    };
  },

  think(v, mem) {
    const s = v.self, e = v.enemy, d = v.distance, R = Math.random;
    const hold = (a, n) => { mem.intent = a; mem.until = v.tick + n; mem.lastAct = a; return a; };
    const once = (a) => { mem.lastAct = a; if (a !== 'idle' && a !== 'forward' && a !== 'back' && a !== 'guard' && a !== 'guard_low') mem.lastAttack = a; return a; };

    if (e.airborne) mem.seenJump += 0.04;
    if (e.state === 'guard' || e.state === 'guard_low' || e.state === 'blockstun') mem.seenGuard += 0.03;
    if (e.state === 'dash') mem.seenDash += 0.05;
    if (e.move) {
      const info = enemyMoveInfo(mem, e);
      if (info && info.kind === 'throw') mem.seenThrow += 0.08;
      if (info && info.guard === 'low') mem.seenLow += 0.05;
      if (info && info.guard === 'high') mem.seenHigh += 0.05;
    }
    if (s.state === 'blockstun') mem.blockMe += 0.2;
    if (s.state === 'hitstun' || s.state === 'launched') mem.hitMe += 0.2;
    mem.seenJump *= 0.995; mem.seenGuard *= 0.995; mem.seenThrow *= 0.995;
    mem.blockMe *= 0.99; mem.hitMe *= 0.99;

    if (s.move && s.canCancel && s.move.connected === 'hit') {
      const id = s.move.id;
      if (id === 'jab' || id === 'c_jab' || id === 'low' || id === 'mid' || id === 'kick') {
        if (s.meter >= 100 && R() < 0.78) return once('super');
        if (d < 120) return once('rising');
        return once(myProjectileCount(v) < 3 ? 'wave' : 'rush');
      }
      if ((id === 'heavy' || id === 'upper' || id === 'rush' || id === 'rising' || id === 'overhead') && s.meter >= 100)
        return once('super');
    }
    if (s.move && s.canCancel && s.move.connected === 'block') {
      return once(R() < 0.55 ? 'guard_low' : 'guard');
    }

    if (s.airborne) {
      if (!s.airMoveUsed && d < 170) return once(e.y > s.y + 10 ? 'air_dive' : 'air_kick');
      return 'idle';
    }

    if (s.move && s.move.phase === 'recovery' && (s.move.connected == null || s.move.connected === 'block')) {
      mem.intent = s.move.connected === 'block' ? 'guard' : 'guard_low';
      mem.until = v.tick + 10;
    }

    if (!s.canAct) return 'idle';

    if (s.state === 'wakeup' || mem.woke > 0) {
      mem.woke = s.state === 'wakeup' ? 8 : Math.max(0, mem.woke - 1);
      if (d < 150 && R() < 0.22) return once('rising');
      return hold(R() < 0.5 ? 'guard_low' : 'guard', 8);
    }

    const shot = incomingProjectile(v);
    if (shot && s.canAct) {
      if (shot.front > 90 && shot.front < 280 && R() < 0.62) return once('jump_forward');
      if (shot.front <= 90) return hold('guard', 8);
    }

    if (e.airborne && d < 190 && e.vy <= 1.5) {
      if (d < 150) return once(R() < 0.72 ? 'rising' : 'upper');
      return once('upper');
    }

    if (e.state === 'knockdown' || e.state === 'wakeup') {
      if (d > 100) return hold('forward', 8);
      return hold(R() < 0.45 ? 'guard_low' : 'crouch', 8);
    }

    const em = enemyMoveInfo(mem, e);
    if (e.move && e.move.phase === 'startup' && d < 250) {
      if (em && em.kind === 'throw' && d < 110) return once('jab');
      if (em && em.startup >= 12 && d < (em.reach || 90) + 10 && R() < 0.55) {
        return once(d < 80 ? 'jab' : 'kick');
      }
      if (em && em.guard === 'low') return hold('guard_low', 8);
      if (em && em.guard === 'high') return hold('guard', 8);
      return hold(R() < 0.5 ? 'guard_low' : 'guard', 7);
    }

    if (e.move && e.move.phase === 'recovery' && d < 150) {
      const rec = em ? (em.startup + em.active + em.recovery) : 20;
      if (d < 78) return once(R() < 0.35 && mem.seenGuard > 1.2 ? 'grab' : 'jab');
      if (d < 120) return once(R() < 0.5 ? 'mid' : 'kick');
      if (rec > 24) return once('heavy');
    }

    if (e.state === 'hitstun' || e.state === 'blockstun') {
      if (e.state === 'hitstun' && d < 100) return once(d < 70 ? 'jab' : 'mid');
    }

    if (v.tick < mem.until) return mem.intent;

    const lead = s.hp - e.hp;
    const timeTight = v.timeLeft < 600;
    const turtling = (timeTight && lead > 80) || (lead > 220 && v.timeLeft < 1800);
    const throwBias = clamp(0.12 + mem.seenGuard * 0.08 + mem.blockMe * 0.04 - mem.seenThrow * 0.05, 0.06, 0.34);
    const lowBias = clamp(0.16 + mem.seenHigh * 0.06, 0.1, 0.3);
    const airBias = clamp(0.08 + mem.seenDash * 0.04, 0.05, 0.18);

    if (turtling) {
      if (d < 140) return hold(R() < 0.55 ? 'guard_low' : 'back', 12);
      if (d > 280 && myProjectileCount(v) < 2 && R() < 0.18) return once('wave');
      return hold(R() < 0.5 ? 'back' : 'guard', 10);
    }

    if (s.inCorner && d < 160) {
      if (R() < 0.28) return once('rising');
      if (R() < 0.5) return once('jump_back');
      if (R() < 0.7) return once('dash_back');
    }

    if (d > 400) {
      if (myProjectileCount(v) < 2 && R() < 0.16) return once('wave');
      if (R() < 0.12) return once('jump_forward');
      return hold('forward', 14);
    }

    if (d > 250) {
      const r = R();
      if (myProjectileCount(v) < 2 && r < 0.14) return once('wave');
      if (r < 0.28) return once('dash_forward');
      if (r < 0.28 + airBias) return once('jump_forward');
      if (r < 0.46) return once('rush');
      if (r < 0.56) return hold('back', 10);
      return hold('forward', 10);
    }

    if (d > 145) {
      const r = R();
      if (r < 0.18) return once('kick');
      if (r < 0.30) return once('wave');
      if (r < 0.42) return once('slide');
      if (r < 0.54) return once('dash_forward');
      if (r < 0.64) return hold('guard_low', 10);
      if (r < 0.74) return hold('back', 9);
      if (r < 0.84) return once('jump_forward');
      return hold('forward', 8);
    }

    if (d > 88) {
      const r = R();
      if (r < 0.20) return once(mem.lastAttack === 'kick' ? 'mid' : 'kick');
      if (r < 0.20 + lowBias) return once(R() < 0.55 ? 'low' : 'sweep');
      if (r < 0.50) return once('mid');
      if (r < 0.62) return once('overhead');
      if (r < 0.72) return hold('guard_low', 9);
      if (r < 0.82) return once('dash_back');
      return hold('back', 8);
    }

    const r = R();
    if (r < 0.22) return once(mem.lastAttack === 'jab' ? 'c_jab' : 'jab');
    if (r < 0.22 + lowBias) return once('low');
    if (r < 0.48) return once('mid');
    if (r < 0.48 + throwBias) return once('grab');
    if (r < 0.70) return once('overhead');
    if (r < 0.80) return hold(R() < 0.5 ? 'guard_low' : 'guard', 8);
    if (r < 0.90) return once('dash_back');
    return hold('crouch', 7);
  },

  draw(g, v) {
    let pose = pickPose(v);
    if (v.airborne) pose = Object.assign({}, pose, { ground: false });
    if (v.invulnerable) g.glow(C.main, 0, 70, 46, 0.28);

    const j = Rig.draw(g, pose, {
      color: C.light,
      backColor: C.back,
      width: 8.4,
      headColor: C.dark,
      torsoColor: C.dark,
      torsoScale: 1.05
    });

    drawGear(g, j, v);
    drawMoveFx(g, j, v);

    if (v.state === 'win') {
      g.glow(C.main, j.head.x, j.head.y + 20, 26, 0.5);
      g.text('curious.', 0, 176, 13, C.main, 0.85);
    }
    if (v.guard) {
      const gy = v.guard === 'low' ? 46 : 78;
      g.arc(C.main, 3, 18, gy, 22, -0.9, 0.9, 0.55);
    }
    if (v.state === 'hitstun' || v.state === 'launched') {
      g.glow(C.visor, j.head.x, j.head.y, 16, 0.4);
    }
  },

  drawProjectile(g, p) {
    const pulse = 1 + Math.sin(p.age * 0.45) * 0.12;
    g.glow(C.main, 0, 0, 34 * pulse, 0.65);
    g.glow(C.core, 0, 0, 18, 0.45);
    g.poly(C.main, [16, 0, 6, 12, -10, 8, -16, 0, -10, -8, 6, -12], 0.9, C.light, 2);
    g.circle(C.light, 2, 0, 5.5 * pulse, 0.95);
    g.arc(C.visor, 2, 0, 0, 14, p.age * 0.3, p.age * 0.3 + 2.4, 0.8);
    g.line(C.mid, 2, [-22, 4, -10, 2], 0.5);
    g.line(C.mid, 2, [-24, -3, -12, -1], 0.45);
  }
};
