// Gemini·双子 — 星棱共鸣 · 光谱武者
// AI Stick Arena v3 Contestant

const C = {
  blue: '#4E8CFF',
  cyan: '#38D9FF',
  violet: '#A855F7',
  lavender: '#D8B4FF',
  dark: '#1A1D3A',
  navy: '#2B3568',
  white: '#F4F8FF',
  gold: '#FFE27A',
  coral: '#FF6B9D'
};

// Base Rig Poses
const IDLE = { lean: 11, head: 4, armF: [56, 94], armB: [28, 114], legF: [33, -44], legB: [-31, -14] };
const CROUCH = { lean: 24, head: -12, armF: [64, 92], armB: [36, 108], legF: [64, -114], legB: [10, -90] };
const JUMP_UP = { lean: 10, head: -4, armF: [76, 68], armB: [-36, 74], legF: [72, -108], legB: [18, -96], ground: false };
const JUMP_DOWN = { lean: 16, head: 8, armF: [46, 94], armB: [-50, 56], legF: [44, -76], legB: [-18, -46], ground: false };
const GUARD_H = { lean: 0, head: 12, armF: [82, 92], armB: [66, 108], legF: [28, -40], legB: [-32, -12] };
const GUARD_L = { lean: 16, head: 2, armF: [78, 96], armB: [58, 108], legF: [62, -112], legB: [10, -92] };
const DASH_F = { lean: 32, head: -12, armF: [24, 96], armB: [-52, 62], legF: [48, -68], legB: [-54, -18] };
const DASH_B = { lean: -16, head: 10, armF: [84, 58], armB: [-26, 86], legF: [22, -26], legB: [-48, -32] };
const HURT = { lean: -26, head: -22, armF: [-38, 42], armB: [-72, 28], legF: [18, -12], legB: [-28, -4] };
const HURT_AIR = { lean: -38, head: -26, armF: [-60, 34], armB: [-90, 20], legF: [36, -30], legB: [-12, -48], ground: false };
const WAKEUP = { lean: 18, head: -4, armF: [42, 108], armB: [12, 118], legF: [52, -88], legB: [-14, -64] };
const WIN_POSE = { lean: -6, head: -12, armF: [152, 24], armB: [138, 28], legF: [28, -28], legB: [-28, -12] };

// Per-move [windup, strike] partial poses (merged over base via Rig.lerp)
const MOVE_POSES = {
  jab: [
    { lean: 6, armF: [38, 118], armB: [18, 120] },
    { lean: 18, armF: [92, 2], armB: [-10, 120], legF: [40, -48], legB: [-34, -10] }
  ],
  low_kick: [
    { lean: 18, legF: [44, -118], armF: [44, 104] },
    { lean: -10, armF: [-18, 84], armB: [-42, 68], legF: [86, 2], legB: [-14, -92] }
  ],
  mid_palm: [
    { lean: -4, armF: [-22, 110], armB: [58, 78], legF: [24, -36] },
    { lean: 24, armF: [88, 4], armB: [-24, 112], legF: [46, -54], legB: [-42, -6] }
  ],
  sweep: [
    { lean: 28, armF: [32, 112], legF: [36, -124], legB: [18, -94] },
    { lean: -18, armF: [-40, 56], armB: [36, 74], legF: [88, 0], legB: [-24, -96] }
  ],
  overhead: [
    { lean: -12, head: -8, armF: [164, -22], armB: [120, 34], legF: [42, -70], legB: [-22, -26] },
    { lean: 28, head: 8, armF: [64, 16], armB: [-26, 98], legF: [48, -58], legB: [-38, -8] }
  ],
  launcher: [
    { lean: 26, armF: [24, 120], armB: [-12, 110], legF: [46, -68], legB: [-26, -30] },
    { lean: -10, head: -10, armF: [158, 12], armB: [-28, 92], legF: [36, -38], legB: [-32, -8] }
  ],
  air_kick: [
    { lean: 14, armF: [68, 86], legF: [82, -128], legB: [22, -104] },
    { lean: -16, armF: [-24, 72], armB: [-54, 48], legF: [66, 2], legB: [16, -106] }
  ],
  prism_throw: [
    { lean: 18, armF: [84, 18], armB: [74, 24] },
    { lean: -14, head: -8, armF: [138, 28], armB: [122, 34], legF: [40, -48], legB: [-38, -10] }
  ],
  star_orb: [
    { lean: -10, armF: [-32, 92], armB: [-44, 96], legF: [30, -42], legB: [-32, -16] },
    { lean: 18, armF: [92, 0], armB: [82, 8], legF: [42, -50], legB: [-38, -10] }
  ],
  gemini_arc: [
    { lean: -14, armF: [136, 48], armB: [-38, 98], legF: [28, -42], legB: [-34, -18] },
    { lean: 20, armF: [96, 0], armB: [78, 14], legF: [44, -52], legB: [-40, -10] }
  ],
  rising_star: [
    { lean: 28, armF: [26, 122], armB: [-18, 110], legF: [52, -82], legB: [-16, -54] },
    { lean: -8, head: -10, armF: [174, 2], armB: [-20, 102], legF: [56, -86], legB: [-12, -26], ground: false }
  ],
  twin_rush: [
    { lean: 26, armF: [-36, 98], armB: [62, 86], legF: [50, -76], legB: [-36, -24] },
    { lean: 28, armF: [96, 0], armB: [-34, 62], legF: [52, -60], legB: [-46, -12] }
  ],
  prism_nova: [
    { lean: -12, head: -6, armF: [-48, 92], armB: [-62, 84], legF: [38, -56], legB: [-36, -22] },
    { lean: 22, armF: [94, 0], armB: [82, 8], legF: [48, -52], legB: [-44, -8] }
  ],
  starlight_beam: [
    { lean: -14, head: -4, armF: [-38, 106], armB: [-50, 108], legF: [36, -52], legB: [-36, -20] },
    { lean: 16, armF: [92, 0], armB: [88, 2], legF: [46, -52], legB: [-46, -10] }
  ]
};

// Drawing helper: crisp 4-pointed Gemini star polygon (axis-independent math)
function drawStar4(g, cx, cy, rOuter, rInner, rot, fill, alpha, stroke, strokeW) {
  const pts = [];
  for (let i = 0; i < 8; i++) {
    const a = rot + (i * Math.PI) / 4;
    const r = i % 2 === 0 ? rOuter : rInner;
    pts.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
  }
  g.poly(fill, pts, alpha, stroke, strokeW);
}

// Drawing helper: circular arc approximated with smooth polyline (immune to CW/CCW axis flip)
function drawSlashArc(g, cx, cy, rx, ry, a0, a1, width, color, alpha) {
  const steps = 8;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    pts.push(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
  }
  g.line(color, width, pts, alpha);
}

// Drawing helper: twin light-ribbons flowing from shoulders
function drawTwinScarf(g, neck, vx, vy, tick) {
  const dragX = Math.max(-28, Math.min(28, -vx * 3.6 - 12));
  const dragY = Math.max(-18, Math.min(18, -vy * 1.4));
  const w1 = Math.sin(tick * 0.22) * 8;
  const w2 = Math.cos(tick * 0.22 + 1.1) * 9;
  // Cyan ribbon
  g.curve(
    C.cyan, 4.5,
    neck.x - 2, neck.y - 2,
    neck.x + dragX * 0.7 - 10, neck.y + dragY * 0.5 + w1,
    neck.x + dragX * 1.3 - 22, neck.y + dragY - 6 - w1,
    neck.x + dragX * 1.9 - 34, neck.y + dragY - 12 + w2 * 0.7,
    0.85
  );
  // Violet twin ribbon
  g.curve(
    C.violet, 4,
    neck.x - 3, neck.y - 4,
    neck.x + dragX * 0.65 - 12, neck.y + dragY * 0.5 - 6 + w2,
    neck.x + dragX * 1.25 - 26, neck.y + dragY - 14 - w2,
    neck.x + dragX * 1.8 - 38, neck.y + dragY - 20 + w1 * 0.7,
    0.8
  );
}

// Drawing helper: diamond prism guard barrier
function drawPrismShield(g, cx, cy, h, color, tick) {
  const pulse = 1 + Math.sin(tick * 0.35) * 0.06;
  const w = 18 * pulse;
  const hh = h * pulse;
  g.glow(color, cx, cy, hh * 0.9, 0.35);
  g.poly(
    'rgba(78, 140, 255, 0.28)',
    [cx, cy + hh, cx + w, cy, cx, cy - hh, cx - w * 0.5, cy],
    0.85,
    C.cyan,
    3
  );
  g.line(C.white, 2, [cx + 2, cy + hh * 0.65, cx + w * 0.75, cy, cx + 2, cy - hh * 0.65], 0.8);
}

// Helper: clamp
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export default {
  meta: {
    name: 'Gemini·双子',
    title: '星棱共鸣 · 光谱武者',
    colors: [C.blue, C.dark, C.lavender]
  },

  body: {
    width: 46,
    height: 132,
    crouchHeight: 86,
    walkSpeed: 3.8,
    backSpeed: 3.1,
    dashSpeed: 9.6,
    dashFrames: 15,
    backdashFrames: 19,
    jumpSpeed: 15.4,
    jumpForward: 4.5,
    gravity: 0.72
  },

  moves: {
    // --- NORMALS ---
    jab: {
      name: '星点刺',
      kind: 'normal',
      stance: 'stand',
      startup: 4,
      active: 2,
      recovery: 7,
      damage: 34,
      hitstun: 15,
      blockstun: 9,
      guard: 'mid',
      knockback: 3.5,
      hitstop: 5,
      hitboxes: [{ x: 64, y: 100, w: 48, h: 24 }],
      cancel: ['mid_palm', 'low_kick', 'special', 'super'],
      fx: { style: 'energy', color: C.cyan }
    },

    low_kick: {
      name: '折射低扫',
      kind: 'normal',
      stance: 'crouch',
      startup: 5,
      active: 3,
      recovery: 9,
      damage: 38,
      hitstun: 16,
      blockstun: 10,
      guard: 'low',
      knockback: 4,
      hitstop: 6,
      hitboxes: [{ x: 74, y: 16, w: 62, h: 24 }],
      cancel: ['special', 'super'],
      fx: { style: 'energy', color: C.blue }
    },

    mid_palm: {
      name: '棱光推掌',
      kind: 'normal',
      stance: 'stand',
      startup: 7,
      active: 3,
      recovery: 12,
      damage: 64,
      hitstun: 20,
      blockstun: 13,
      guard: 'mid',
      knockback: 5.5,
      hitstop: 8,
      hitboxes: [{ x: 84, y: 92, w: 72, h: 32 }],
      motion: [{ frames: [4, 8], dx: 2.2 }],
      cancel: ['special', 'super'],
      fx: { style: 'energy', color: C.blue }
    },

    sweep: {
      name: '星弧扫腿',
      kind: 'normal',
      stance: 'crouch',
      startup: 9,
      active: 4,
      recovery: 20,
      damage: 78,
      hitstun: 24,
      blockstun: 12,
      guard: 'low',
      knockback: 6,
      knockdown: true,
      hitstop: 10,
      hitboxes: [{ x: 96, y: 18, w: 88, h: 26 }],
      motion: [{ frames: [6, 11], dx: 2.5 }],
      cancel: ['super'],
      fx: { style: 'slash', color: C.cyan }
    },

    overhead: {
      name: '坠星劈掌',
      kind: 'normal',
      stance: 'stand',
      startup: 16,
      active: 4,
      recovery: 13,
      damage: 76,
      hitstun: 22,
      blockstun: 11,
      guard: 'high',
      knockback: 4.5,
      hitstop: 10,
      hitboxes: [{ x: 78, y: 86, w: 68, h: 66 }],
      motion: [{ frames: [6, 16], dx: 2.4 }],
      cancel: ['special', 'super'],
      fx: { style: 'slash', color: C.violet }
    },

    launcher: {
      name: '升棱勾拳',
      kind: 'normal',
      stance: 'stand',
      startup: 8,
      active: 4,
      recovery: 16,
      damage: 75,
      hitstun: 26,
      blockstun: 11,
      guard: 'mid',
      knockback: 3.5,
      launch: 11.5,
      hitstop: 10,
      hitboxes: [{ x: 58, y: 120, w: 64, h: 86 }],
      cancel: ['special', 'super'],
      fx: { style: 'energy', color: C.cyan }
    },

    air_kick: {
      name: '流星飞蹴',
      kind: 'normal',
      stance: 'air',
      startup: 5,
      active: 11,
      recovery: 6,
      damage: 56,
      hitstun: 20,
      blockstun: 13,
      guard: 'high',
      knockback: 3.5,
      hitstop: 8,
      hitboxes: [{ x: 56, y: 24, w: 64, h: 48 }],
      fx: { style: 'wind', color: C.cyan }
    },

    // --- THROW ---
    prism_throw: {
      name: '双星回旋摔',
      kind: 'throw',
      stance: 'stand',
      startup: 5,
      active: 3,
      recovery: 22,
      damage: 115,
      guard: 'unblockable',
      knockdown: true,
      hitstop: 10,
      hitboxes: [{ x: 48, y: 72, w: 50, h: 84 }],
      fling: { vx: 8.5, vy: 10.5 },
      fx: { style: 'energy', color: C.violet }
    },

    // --- SPECIALS ---
    star_orb: {
      name: '星芒折射弹',
      kind: 'special',
      stance: 'stand',
      startup: 12,
      active: 2,
      recovery: 22,
      damage: 68,
      hitstun: 20,
      blockstun: 14,
      guard: 'mid',
      knockback: 5,
      hitstop: 7,
      chip: 0.18,
      projectile: {
        frame: 13,
        x: 64,
        y: 96,
        vx: 9.5,
        vy: 0,
        gravity: 0,
        w: 46,
        h: 34,
        life: 95,
        hits: 1,
        damage: 68,
        hitstun: 20,
        blockstun: 14,
        knockback: 5,
        chip: 0.18,
        guard: 'mid'
      },
      cancel: ['super'],
      fx: { style: 'energy', color: C.cyan }
    },

    gemini_arc: {
      name: '双子双星波',
      kind: 'special',
      stance: 'stand',
      startup: 16,
      active: 2,
      recovery: 25,
      damage: 45,
      hitstun: 22,
      blockstun: 15,
      guard: 'mid',
      knockback: 4.5,
      hitstop: 7,
      chip: 0.2,
      projectile: {
        frame: 17,
        x: 62,
        y: 100,
        vx: 6.4,
        vy: 0,
        gravity: 0,
        w: 50,
        h: 42,
        life: 110,
        hits: 2,
        hitGap: 7,
        damage: 45,
        hitstun: 22,
        blockstun: 15,
        knockback: 4.5,
        chip: 0.2,
        guard: 'mid'
      },
      cancel: ['super'],
      fx: { style: 'energy', color: C.violet }
    },

    rising_star: {
      name: '极光升星拳',
      kind: 'special',
      stance: 'stand',
      startup: 4,
      active: 10,
      recovery: 26,
      damage: 48,
      hitstun: 24,
      blockstun: 12,
      guard: 'mid',
      chip: 0.15,
      invuln: [1, 7],
      hitboxes: [
        {
          x: 46, y: 88, w: 56, h: 90,
          frames: [5, 7], group: 0,
          damage: 48, launch: 11, hitstun: 22, blockstun: 12, knockback: 2.5, hitstop: 7
        },
        {
          x: 40, y: 130, w: 58, h: 112,
          frames: [8, 14], group: 1,
          damage: 64, launch: 13, knockdown: true, hitstun: 26, blockstun: 12, knockback: 5, hitstop: 10
        }
      ],
      motion: [{ frames: [5, 14], dx: 2.8, dy: 9.2 }],
      cancel: ['super'],
      fx: { style: 'lightning', color: C.cyan }
    },

    twin_rush: {
      name: '双影棱袭',
      kind: 'special',
      stance: 'stand',
      startup: 9,
      active: 12,
      recovery: 18,
      damage: 55,
      hitstun: 22,
      blockstun: 13,
      guard: 'mid',
      chip: 0.18,
      hitboxes: [
        {
          x: 76, y: 88, w: 72, h: 52,
          frames: [10, 14], group: 0,
          damage: 55, hitstun: 22, blockstun: 12, knockback: 3, hitstop: 7
        },
        {
          x: 96, y: 92, w: 86, h: 64,
          frames: [16, 21], group: 1,
          damage: 75, hitstun: 26, blockstun: 13, knockback: 9, knockdown: true, hitstop: 10
        }
      ],
      motion: [
        { frames: [6, 14], dx: 7.5 },
        { frames: [15, 20], dx: 4.5 }
      ],
      cancel: ['super'],
      fx: { style: 'slash', color: C.violet }
    },

    // --- SUPERS ---
    prism_nova: {
      name: '极星·双子超新星',
      kind: 'super',
      stance: 'stand',
      cost: 100,
      startup: 6,
      active: 28,
      recovery: 28,
      damage: 50,
      hitstun: 30,
      blockstun: 16,
      guard: 'mid',
      chip: 0.25,
      invuln: [1, 10],
      hitboxes: [
        { x: 82, y: 92, w: 112, h: 86, frames: [7, 10], group: 0, damage: 50, hitstun: 30, blockstun: 14, knockback: 2.5, hitstop: 6 },
        { x: 88, y: 96, w: 118, h: 90, frames: [13, 16], group: 1, damage: 50, hitstun: 30, blockstun: 14, knockback: 2.5, hitstop: 6 },
        { x: 96, y: 96, w: 126, h: 96, frames: [19, 22], group: 2, damage: 50, hitstun: 30, blockstun: 14, knockback: 2.5, hitstop: 7 },
        { x: 98, y: 110, w: 130, h: 110, frames: [25, 28], group: 3, damage: 60, launch: 9, hitstun: 32, blockstun: 14, knockback: 3, hitstop: 8 },
        { x: 115, y: 105, w: 160, h: 130, frames: [31, 34], group: 4, damage: 150, launch: 12, knockdown: true, hitstun: 36, blockstun: 16, knockback: 14, hitstop: 14 }
      ],
      motion: [
        { frames: [6, 26], dx: 4.2 },
        { frames: [27, 32], dx: 2.0 }
      ],
      fx: { style: 'lightning', color: C.blue }
    },

    starlight_beam: {
      name: '光谱·星河折射炮',
      kind: 'super',
      stance: 'stand',
      cost: 100,
      startup: 9,
      active: 20,
      recovery: 30,
      damage: 65,
      hitstun: 28,
      blockstun: 16,
      guard: 'mid',
      chip: 0.25,
      invuln: [1, 8],
      hitboxes: [
        { x: 220, y: 94, w: 360, h: 58, frames: [10, 13], group: 0, damage: 65, hitstun: 28, blockstun: 14, knockback: 3, hitstop: 5 },
        { x: 225, y: 94, w: 370, h: 64, frames: [15, 18], group: 1, damage: 65, hitstun: 28, blockstun: 14, knockback: 3, hitstop: 5 },
        { x: 225, y: 94, w: 370, h: 70, frames: [20, 23], group: 2, damage: 70, hitstun: 28, blockstun: 14, knockback: 4, hitstop: 6 },
        { x: 225, y: 94, w: 370, h: 82, frames: [25, 29], group: 3, damage: 120, launch: 8, knockdown: true, hitstun: 34, blockstun: 16, knockback: 13, hitstop: 12 }
      ],
      fx: { style: 'energy', color: C.cyan }
    }
  },

  init(ctx) {
    const em = {};
    let hasProj = false;
    let hasInvuln = false;
    let maxNormalReach = 120;
    let throwReach = 80;
    const list = (ctx && ctx.enemyMoves) || [];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      em[m.id] = m;
      if (m.projectile) hasProj = true;
      if (m.invuln) hasInvuln = true;
      if (m.kind === 'normal' && m.reach && m.reach > maxNormalReach) maxNormalReach = m.reach;
      if (m.kind === 'throw' && m.reach && m.reach > throwReach) throwReach = m.reach;
    }
    return {
      em,
      enemyHasProj: hasProj,
      enemyHasInvuln: hasInvuln,
      enemyMaxNormalReach: maxNormalReach,
      enemyThrowReach: throwReach,
      lastRound: -1,
      intent: 'idle',
      until: 0,
      lastProjTick: -100,
      lastMoveId: null,
      lastMoveConnected: null,
      // Adaptation counters (persist across rounds for best-of-3 mind games)
      oppBlockedLow: 0,
      oppBlockedHigh: 0,
      oppBlockedTotal: 0,
      oppWakeupInvuln: 0,
      oppPrevState: 'idle',
      justBlockedTick: -100
    };
  },

  think(v, mem) {
    const s = v.self;
    const e = v.enemy;
    const d = v.distance;
    const R = Math.random();
    const delay = v.reactionDelay || 12;

    // Reset short-term timers on new round
    if (v.round !== mem.lastRound) {
      mem.lastRound = v.round;
      mem.intent = 'idle';
      mem.until = 0;
      mem.lastProjTick = -100;
      mem.oppPrevState = 'idle';
      mem.justBlockedTick = -100;
    }

    // Track opponent habits
    if (s.move && s.move.connected === 'block' && mem.lastMoveConnected !== 'block') {
      mem.oppBlockedTotal++;
      if (e.guard === 'low' || e.state === 'guard_low') mem.oppBlockedLow++;
      else mem.oppBlockedHigh++;
      mem.justBlockedTick = v.tick;
    }
    if (mem.oppPrevState === 'wakeup' && e.move && mem.em[e.move.id] && mem.em[e.move.id].invuln) {
      mem.oppWakeupInvuln++;
    }
    mem.lastMoveId = s.move ? s.move.id : null;
    mem.lastMoveConnected = s.move ? s.move.connected : null;
    mem.oppPrevState = e.state;

    const hold = (act, frames) => {
      mem.intent = act;
      mem.until = v.tick + frames;
      return act;
    };

    // 1. HIT-CONFIRM & CANCEL SYSTEM
    if (s.move && s.canCancel) {
      const id = s.move.id;
      const conn = s.move.connected;
      if (conn === 'hit') {
        if (id === 'jab') {
          if (d < 118) return 'mid_palm';
          if (s.meter >= 100 && (e.hp <= 340 || R < 0.5)) return 'prism_nova';
          return 'twin_rush';
        }
        if (id === 'low_kick') {
          if (s.meter >= 100 && (e.hp <= 350 || R < 0.55)) return 'prism_nova';
          return d < 140 ? 'twin_rush' : 'star_orb';
        }
        if (id === 'mid_palm' || id === 'overhead') {
          if (s.meter >= 100 && (e.hp <= 380 || R < 0.65)) return 'prism_nova';
          return d < 145 ? 'twin_rush' : 'star_orb';
        }
        if (id === 'launcher') {
          if (s.meter >= 100 && (e.hp <= 380 || R < 0.6)) return 'prism_nova';
          return 'rising_star';
        }
        if (id === 'sweep') {
          if (s.meter >= 100 && e.hp <= 350) return 'prism_nova';
        }
        if (id === 'twin_rush' || id === 'rising_star') {
          if (s.meter >= 100 && (e.hp <= 340 || (s.hp < 360 && R < 0.75))) return 'prism_nova';
        }
      } else if (conn === 'block') {
        // Safe pressure / frame-trap mix on block
        if (id === 'jab' && d < 110 && R < 0.28) return 'mid_palm';
        if (id === 'mid_palm' && d > 105 && R < 0.25) return 'star_orb';
      }
    }

    // 2. AIRBORNE ACTION
    if (s.airborne) {
      if (!s.airMoveUsed && d < 168 && s.y < 150 && s.vy <= 3.8 && e.y < s.y + 40) {
        return 'air_kick';
      }
      return 'idle';
    }

    // 3. WAKEUP REVERSAL / DEFENSE (using 6-frame input buffer!)
    if (s.state === 'wakeup') {
      if (d < 155) {
        if (s.meter >= 100 && s.hp < 320 && R < 0.25) return 'prism_nova';
        if (R < 0.18) return 'rising_star';
        if (R < 0.32 && !s.inCorner) return 'dash_back';
        return hold(R < 0.78 ? 'guard_low' : 'guard', 10);
      }
      return hold('guard_low', 8);
    }

    if (!s.canAct) return 'idle';

    // 4. ANTI-AIR (react to enemy jumping in)
    if (e.airborne && d < 185 && e.y > 32) {
      const estEnemyY = e.y + e.vy * (delay * 0.5);
      if (estEnemyY > 15 && e.vy <= 5.5) {
        if (s.meter >= 100 && e.hp <= 320 && d < 150 && R < 0.45) return 'prism_nova';
        return R < 0.72 ? 'rising_star' : 'launcher';
      }
    }

    // 5. INCOMING PROJECTILE DEFENSE & PUNISH
    let myProjCount = 0;
    let dangerProj = null;
    let dangerDist = 9999;
    const projs = v.projectiles || [];
    for (let i = 0; i < projs.length; i++) {
      const p = projs[i];
      if (p.mine) {
        myProjCount++;
        continue;
      }
      const towardMe = (s.x - p.x) * p.vx > 0;
      if (!towardMe) continue;
      // Extrapolate enemy projectile position by reactionDelay
      const estX = p.x + p.vx * delay;
      const pDist = Math.abs(s.x - estX);
      if (pDist < dangerDist) {
        dangerDist = pDist;
        dangerProj = p;
      }
    }

    if (dangerProj) {
      if (dangerDist < 155) {
        // Check if we can beam-punish through it!
        if (s.meter >= 100 && d < 395 && d > 130 && R < 0.4) return 'starlight_beam';
        if (dangerDist > 95 && d > 170 && dangerProj.y < 115 && R < 0.35) return 'jump_forward';
        return hold('guard_low', 10);
      }
      if (dangerDist < 260 && d > 210 && dangerProj.y < 115 && R < 0.25) {
        return 'jump_forward';
      }
    }

    // 6. REACT TO ENEMY MOVE (compensating for 12-frame reaction delay)
    if (e.move) {
      const em = mem.em[e.move.id];
      const estFrame = e.move.frame + delay;
      const startup = em ? em.startup : 8;
      const active = em ? em.active : 4;
      const total = e.move.total || (em ? em.startup + em.active + em.recovery : 28);
      const reach = (em && em.reach) ? em.reach : 140;

      // Enemy is currently in recovery (or about to enter recovery) -> PUNISH!
      if (estFrame >= startup + active - 1 && estFrame < total - 2) {
        const rem = total - estFrame;
        if (d < 92 && rem >= 4) return 'jab';
        if (d < 126 && rem >= 7) return 'mid_palm';
        if (d < 146 && rem >= 9) return R < 0.65 ? 'sweep' : 'twin_rush';
        if (d < 205 && rem >= 10) return 'twin_rush';
        if (s.meter >= 100 && d < 395 && rem >= 10) return 'starlight_beam';
      }

      // Enemy attack is active or arriving now
      if (estFrame < startup + active + 2 && d < reach + 42) {
        if (em && em.kind === 'throw') {
          if (d < 105) return R < 0.72 ? 'jab' : 'dash_back';
        } else if (em && em.guard === 'unblockable') {
          if (!s.inCorner && R < 0.6) return 'dash_back';
          return 'rising_star';
        } else if (em && em.guard === 'high') {
          return hold('guard', 10);
        } else if (em && em.guard === 'low') {
          return hold('guard_low', 10);
        } else {
          // Mid attack: guard low (also blocks mid), occasionally super reversal if lethal
          if (s.meter >= 100 && e.hp < 260 && d < 160 && R < 0.16) return 'prism_nova';
          return hold('guard_low', 9);
        }
      }

      // Punish slow projectile startup from mid/far range with laser super!
      if (em && em.projectile && s.meter >= 100 && d < 395 && d > 130 && R < 0.5) {
        return 'starlight_beam';
      }
    }

    // 7. OKIZEME (pressure downed / waking opponent)
    if (e.state === 'knockdown' || e.state === 'wakeup') {
      if (d > 105) {
        return d > 190 && R < 0.5 ? 'dash_forward' : hold('forward', 8);
      }
      if (e.state === 'wakeup') {
        // Respect opponent's invincible wakeup DP if they have one!
        const baitChance = mem.enemyHasInvuln ? (mem.oppWakeupInvuln > 0 ? 0.52 : 0.34) : 0.15;
        if (R < baitChance) return hold('guard_low', 14);
        const lowRatio = mem.oppBlockedTotal > 2 ? mem.oppBlockedLow / mem.oppBlockedTotal : 0.5;
        if (R < baitChance + 0.25) return 'low_kick';
        if (R < baitChance + 0.45) return lowRatio > 0.55 ? 'overhead' : 'jab';
        if (d < 78) return 'prism_throw';
        return 'mid_palm';
      }
      // Still knocked down: close in smoothly or toss slow twin-star meaty from mid-close
      if (d > 82) return hold('forward', 6);
      return hold('guard_low', 6);
    }

    // 8. HONOR ONGOING MOVEMENT / GUARD INTENT (prevents twitchy frame-by-frame jitter)
    if (v.tick < mem.until) return mem.intent;

    // 9. NEUTRAL FOOTSIES & ADAPTIVE MIND GAMES
    const canProj = myProjCount < 2 && v.tick - mem.lastProjTick > 42;
    const lowBlockBias = mem.oppBlockedTotal >= 3 ? mem.oppBlockedLow / mem.oppBlockedTotal : 0.5;

    // Corner escape priority when pinned
    if (s.inCorner && d < 150 && R < 0.22) {
      return 'jump_forward';
    }

    // FAR RANGE (d > 320)
    if (d > 320) {
      if (canProj && R < 0.34) {
        mem.lastProjTick = v.tick;
        return R < 0.18 ? 'gemini_arc' : 'star_orb';
      }
      if (R < 0.55) return 'dash_forward';
      if (R < 0.88) return hold('forward', 16);
      return hold('back', 10);
    }

    // MID RANGE (135 < d <= 320)
    if (d > 135) {
      if (d < 156 && R < 0.24) return 'sweep';
      if (d < 148 && R < 0.44) return 'mid_palm';
      if (d < 215 && R < 0.58) return 'twin_rush';
      if (canProj && d > 195 && R < 0.72) {
        mem.lastProjTick = v.tick;
        return R < 0.65 ? 'star_orb' : 'gemini_arc';
      }
      if (R < 0.80) return d > 210 ? 'dash_forward' : hold('forward', 12);
      if (R < 0.89 && !mem.enemyHasInvuln) return 'jump_forward';
      if (R < 0.94 && !s.inCorner) return hold('back', 12);
      return hold('guard_low', 12);
    }

    // CLOSE RANGE (d <= 135) — Strike / Throw / High-Low / Shimmy!
    // If opponent just blocked our jab, strong tick-throw / overhead / shimmy mix
    const afterBlock = v.tick - mem.justBlockedTick < 18;
    if (afterBlock && d < 78) {
      if (R < 0.38) return 'prism_throw';
      if (R < 0.60) return lowBlockBias > 0.5 ? 'overhead' : 'low_kick';
      if (R < 0.78 && !s.inCorner) return 'dash_back';
      return 'jab';
    }

    if (d <= 78 && R < 0.22 + (mem.oppBlockedTotal >= 3 ? 0.1 : 0)) {
      return 'prism_throw';
    }
    if (R < 0.42) return 'jab';
    if (R < 0.60) return 'low_kick';
    if (R < 0.72 + (lowBlockBias > 0.6 ? 0.1 : 0)) return 'overhead';
    if (R < 0.84) return 'mid_palm';
    if (R < 0.91 && !s.inCorner) return 'dash_back';
    return hold(R < 0.97 ? 'guard_low' : 'guard', 11);
  },

  draw(g, v) {
    const st = v.state;
    const m = v.move;
    const tick = v.tick;
    let pose = IDLE;
    let drawTwinGhost = false;
    let ghostOffset = { x: -18, y: 0 };

    // --- 1. SELECT & INTERPOLATE POSE ---
    if (st === 'idle') {
      const breath = Math.sin(tick * 0.11);
      pose = Rig.lerp(
        IDLE,
        {
          lean: 11 + breath * 1.6,
          armF: [56 + breath * 3, 94 - breath * 2],
          armB: [28 - breath * 2, 114 + breath * 2]
        },
        1
      );
    } else if (st === 'walk_f' || st === 'walk_b') {
      const dir = st === 'walk_f' ? 1 : -1;
      const ph = v.stateFrame * 0.23 * dir;
      pose = Rig.lerp(
        IDLE,
        {
          lean: st === 'walk_f' ? 15 : 5,
          armF: [54 + Math.sin(ph) * 14, 94],
          armB: [30 - Math.sin(ph) * 14, 110],
          legF: [32 + Math.sin(ph) * 24, -44 + Math.cos(ph) * 14],
          legB: [-28 - Math.sin(ph) * 24, -18 - Math.cos(ph) * 14]
        },
        1
      );
    } else if (st === 'crouch' || st === 'prejump' || st === 'land') {
      pose = CROUCH;
    } else if (st === 'guard_low') {
      pose = GUARD_L;
    } else if (st === 'guard' || st === 'blockstun') {
      pose = v.guard === 'low' ? GUARD_L : GUARD_H;
    } else if (st === 'dash') {
      const isBack = v.vx < 0;
      pose = isBack ? DASH_B : DASH_F;
      drawTwinGhost = true;
      ghostOffset = { x: isBack ? 20 : -22, y: 2 };
    } else if (st === 'air' || st === 'fall') {
      pose = v.vy > 0 ? JUMP_UP : JUMP_DOWN;
    } else if (st === 'launched' || st === 'thrown') {
      pose = HURT_AIR;
    } else if (st === 'hitstun' || st === 'knockdown' || st === 'ko') {
      const shake = st === 'hitstun' ? Math.sin(v.stateFrame * 1.4) * 5 : 0;
      pose = Rig.lerp(HURT, { lean: HURT.lean + shake }, 1);
    } else if (st === 'wakeup') {
      pose = Rig.lerp(WAKEUP, IDLE, Rig.easeOut(clamp(v.stateFrame / 16, 0, 1)));
    } else if (st === 'win') {
      const t = Rig.easeOut(clamp(v.stateFrame / 18, 0, 1));
      pose = Rig.lerp(IDLE, WIN_POSE, t);
    } else if (st === 'move' && m && MOVE_POSES[m.id]) {
      const base = (m.id === 'low_kick' || m.id === 'sweep')
        ? CROUCH
        : m.id === 'air_kick'
          ? JUMP_DOWN
          : IDLE;
      const windup = Rig.lerp(base, MOVE_POSES[m.id][0], 1);
      let strike = Rig.lerp(base, MOVE_POSES[m.id][1], 1);

      // Multi-hit dynamic strike poses for specials & supers
      if (m.id === 'twin_rush' && m.frame >= 16 && m.frame <= 21) {
        strike = Rig.lerp(base, { lean: 24, armF: [-22, 86], armB: [98, 0], legF: [56, -54], legB: [-48, -10] }, 1);
      } else if (m.id === 'prism_nova' && m.frame > m.startup && m.frame <= m.startup + m.active) {
        const beat = Math.floor((m.frame - m.startup - 1) / 6);
        if (beat === 1) strike = Rig.lerp(base, { lean: 20, armF: [-18, 96], armB: [94, 0], legF: [50, -56], legB: [-44, -8] }, 1);
        else if (beat === 2) strike = Rig.lerp(base, { lean: 26, armF: [88, 12], armB: [76, -12], legF: [54, -52], legB: [-46, -10] }, 1);
        else if (beat === 3) strike = Rig.lerp(base, { lean: -8, armF: [158, 8], armB: [134, 18], legF: [42, -46], legB: [-38, -12] }, 1);
        else if (beat >= 4) strike = Rig.lerp(base, { lean: 14, armF: [92, 0], armB: [86, 4], legF: [46, -50], legB: [-44, -10] }, 1);
      }

      if (m.frame <= m.startup) {
        const t = Rig.easeOut(clamp(m.frame / Math.max(1, m.startup), 0, 1));
        pose = Rig.lerp(base, windup, t);
      } else if (m.frame <= m.startup + m.active || m.connected === 'throw') {
        if (m.connected === 'throw') {
          const throwT = clamp((m.frame - m.startup) / 14, 0, 1);
          pose = Rig.lerp(windup, strike, Rig.easeOut(throwT));
        } else {
          pose = strike;
        }
      } else {
        const t = Rig.ease(clamp((m.frame - m.startup - m.active) / Math.max(1, m.recovery), 0, 1));
        pose = Rig.lerp(strike, base, t);
      }

      if (m.id === 'twin_rush' || m.id === 'rising_star' || m.id === 'prism_nova' || m.id === 'starlight_beam') {
        drawTwinGhost = m.phase !== 'recovery';
        ghostOffset = m.id === 'rising_star' ? { x: -12, y: -18 } : { x: -20, y: 2 };
      }
    }

    if (v.airborne) {
      pose = Object.assign({}, pose, { ground: false });
    }

    // --- 2. BACKGROUND AURA & TWIN ECHO GHOST ---
    if (v.meter >= 100 && st !== 'ko') {
      const auraR = 52 + Math.sin(tick * 0.25) * 8;
      g.glow(C.blue, 0, 74, auraR, 0.22);
    }

    if (v.invulnerable && st !== 'knockdown') {
      g.glow(C.cyan, 0, 74, 62 + Math.sin(tick * 0.5) * 10, 0.35);
    }

    // Super flash cinematic aura
    if (v.frozen && m && m.kind === 'super') {
      g.glow(C.blue, 8, 92, 130, 0.65);
      g.glow(C.violet, 8, 92, 90, 0.55);
      drawStar4(g, 8, 92, 86, 18, tick * 0.08, C.white, 0.9, C.cyan, 3);
      g.text('✦ GEMINI OVERDRIVE ✦', 0, 178, 16, C.gold, 1);
    }

    // Translucent Violet "Twin" Echo Ghost during high-speed / special / super moves
    if (drawTwinGhost) {
      const ghostPose = Object.assign({}, pose, {
        x: (pose.x || 0) + ghostOffset.x,
        y: (pose.y || 0) + ghostOffset.y,
        ground: false
      });
      Rig.draw(g, ghostPose, {
        color: 'rgba(168, 85, 247, 0.42)',
        backColor: 'rgba(78, 140, 255, 0.26)',
        torsoColor: 'rgba(168, 85, 247, 0.45)',
        headColor: 'rgba(216, 180, 255, 0.45)',
        width: 8,
        backAlpha: 0.35
      });
    }

    // --- 3. DRAW MAIN FIGHTER RIG ---
    const j = Rig.draw(g, pose, {
      color: C.white,
      backColor: '#8CA3D8',
      torsoColor: C.blue,
      torsoScale: 1.15,
      headColor: C.dark,
      width: 8.5,
      backAlpha: 0.85
    });

    // --- 4. SIGNATURE COSTUME & GEMINI LANDMARKS ---
    // Twin light-ribbon scarf flowing from neck
    drawTwinScarf(g, j.neck, v.vx || 0, v.vy || 0, tick);

    // Sleek celestial collar / chest prism core
    const chestX = (j.shoulder.x + j.hip.x) * 0.5 + 2;
    const chestY = (j.shoulder.y + j.hip.y) * 0.5 + 6;
    drawStar4(g, chestX, chestY, 9, 3.2, 0, C.cyan, 0.95, C.white, 1.5);

    // Head ring & glowing Gemini visor
    g.circle(C.dark, j.head.x, j.head.y, j.headR + 1, 1, C.blue, 3);
    g.line(C.cyan, 4.5, [j.head.x - 2, j.head.y + 3, j.head.x + j.headR + 1, j.head.y + 4], 0.95);
    g.circle(C.white, j.head.x + 6, j.head.y + 4, 2.2, 0.95);

    // Dual Twin-Star Gauntlets (Front = Cyan, Back = Violet)
    g.circle(C.cyan, j.handF.x, j.handF.y, 7.5, 0.95, C.white, 2);
    g.circle(C.violet, j.handB.x, j.handB.y, 6.5, 0.9, C.lavender, 1.8);

    // Luminous ankle boots
    g.circle(C.blue, j.footF.x, j.footF.y, 5.5, 0.95, C.cyan, 1.5);
    g.circle(C.navy, j.footB.x, j.footB.y, 5, 0.9, C.violet, 1.5);

    // Floating Orbiting 4-Point Gemini Star Halo behind head
    const haloAngle = tick * 0.055;
    const haloX = j.head.x - 16 + Math.cos(haloAngle) * 4;
    const haloY = j.head.y + 20 + Math.sin(haloAngle * 1.3) * 4;
    const superReady = v.meter >= 100;
    g.glow(superReady ? C.gold : C.blue, haloX, haloY, superReady ? 26 : 18, superReady ? 0.55 : 0.38);
    drawStar4(
      g,
      haloX,
      haloY,
      superReady ? 14 : 11,
      superReady ? 4.8 : 3.8,
      Math.sin(tick * 0.04) * 0.35,
      superReady ? C.gold : C.white,
      0.95,
      superReady ? C.cyan : C.blue,
      2
    );

    // --- 5. STATE-SPECIFIC EFFECTS (GUARD / HURT / WIN) ---
    if (st === 'guard' || st === 'guard_low' || st === 'blockstun') {
      const isLow = st === 'guard_low' || v.guard === 'low';
      drawPrismShield(g, j.handF.x + 16, isLow ? 46 : 88, isLow ? 34 : 46, C.cyan, tick);
    }

    if (st === 'hitstun' || st === 'launched' || st === 'thrown') {
      // Shattered prism sparks around torso on hit
      drawStar4(g, j.shoulder.x - 10, j.shoulder.y + 8, 9, 2.5, tick * 0.3, C.coral, 0.85);
      drawStar4(g, j.hip.x + 12, j.hip.y + 6, 7, 2, -tick * 0.25, C.lavender, 0.75);
    }

    if (st === 'win') {
      const winY = j.head.y + 52;
      g.glow(C.blue, 0, winY, 72, 0.55);
      g.glow(C.violet, 0, winY, 44, 0.5);
      drawStar4(g, 0, winY, 34 + Math.sin(tick * 0.18) * 4, 10, tick * 0.03, C.white, 0.95, C.cyan, 2.5);
      drawStar4(g, -38, winY - 14, 12, 4, -tick * 0.06, C.cyan, 0.9);
      drawStar4(g, 38, winY - 14, 12, 4, tick * 0.06, C.violet, 0.9);
      g.text('✦ GEMINI ✦', 0, winY + 46, 15, C.gold, 0.95);
    }

    // --- 6. MOVE-SPECIFIC VFX ALIGNED WITH HITBOXES ---
    if (st === 'move' && m) {
      const isStartup = m.phase === 'startup';
      const isActive = m.phase === 'active';

      if (m.id === 'jab' && isActive) {
        g.glow(C.cyan, 68, 100, 26, 0.65);
        drawStar4(g, 76, 100, 16, 4.5, 0, C.white, 0.95, C.cyan, 2);
      }

      if (m.id === 'low_kick' && isActive) {
        g.glow(C.blue, 78, 16, 30, 0.55);
        g.line(C.cyan, 6, [j.footF.x - 10, 16, 104, 16], 0.9);
        drawStar4(g, 100, 16, 13, 4, 0.3, C.white, 0.9, C.cyan, 1.5);
      }

      if (m.id === 'mid_palm') {
        if (isStartup) {
          g.glow(C.blue, j.handF.x, j.handF.y, 24, 0.5);
        } else if (isActive) {
          g.glow(C.blue, 86, 92, 44, 0.7);
          drawStar4(g, 92, 92, 26, 8, tick * 0.15, C.white, 0.9, C.cyan, 2.5);
          drawSlashArc(g, 62, 92, 54, 24, -0.75, 0.75, 6, C.cyan, 0.9);
        }
      }

      if (m.id === 'sweep' && isActive) {
        g.glow(C.cyan, 96, 18, 42, 0.6);
        drawSlashArc(g, 42, 18, 96, 20, -0.45, 0.55, 8, C.cyan, 0.9);
        drawSlashArc(g, 42, 18, 90, 14, -0.35, 0.45, 4, C.white, 0.9);
      }

      if (m.id === 'overhead') {
        if (isStartup) {
          g.glow(C.violet, j.handF.x, j.handF.y, 32, 0.65);
          drawStar4(g, j.handF.x, j.handF.y, 16, 5, tick * 0.2, C.lavender, 0.9);
        } else if (isActive) {
          g.glow(C.violet, 78, 86, 50, 0.65);
          drawSlashArc(g, 28, 92, 82, 68, -0.5, 1.25, 10, C.violet, 0.9);
          drawSlashArc(g, 28, 92, 78, 62, -0.4, 1.15, 4.5, C.white, 0.95);
        }
      }

      if (m.id === 'launcher' && isActive) {
        g.glow(C.cyan, 58, 120, 48, 0.65);
        drawSlashArc(g, 22, 96, 62, 68, -0.3, 1.35, 9, C.cyan, 0.9);
        drawStar4(g, 62, 148, 18, 5, tick * 0.2, C.white, 0.95, C.blue, 2);
      }

      if (m.id === 'air_kick' && isActive) {
        g.glow(C.cyan, 58, 24, 34, 0.6);
        g.line(C.cyan, 7, [j.footF.x - 16, j.footF.y + 10, 82, 18], 0.9);
        drawStar4(g, 80, 18, 14, 4, 0.4, C.white, 0.95, C.cyan, 1.5);
      }

      if (m.id === 'prism_throw') {
        if (isActive || m.connected === 'throw') {
          g.glow(C.violet, 54, 84, 44, 0.65);
          drawStar4(g, 54, 84, 24, 7, tick * 0.25, C.lavender, 0.9, C.cyan, 2);
        }
      }

      if (m.id === 'star_orb' || m.id === 'gemini_arc') {
        const col = m.id === 'gemini_arc' ? C.violet : C.cyan;
        if (isStartup) {
          const charge = clamp(m.frame / Math.max(1, m.startup), 0, 1);
          const cx = (j.handF.x + j.handB.x) * 0.5;
          const cy = (j.handF.y + j.handB.y) * 0.5;
          g.glow(col, cx, cy, 18 + charge * 26, 0.75);
          drawStar4(g, cx, cy, 8 + charge * 14, 3 + charge * 4, tick * 0.3, C.white, 0.95, col, 2);
        } else if (isActive) {
          g.glow(col, 64, 98, 42, 0.8);
          g.circle('rgba(255,255,255,0.1)', 64, 98, 24, 0.9, col, 3.5);
        }
      }

      if (m.id === 'rising_star') {
        if (isStartup) {
          g.glow(C.cyan, j.handF.x, j.handF.y, 34, 0.7);
        } else if (isActive) {
          // Aurora spiral column aligned to rising hitboxes
          g.glow(C.cyan, 44, 128, 68, 0.7);
          g.glow(C.violet, 42, 92, 52, 0.5);
          g.line(C.cyan, 7, [22, 40, 56, 86, 26, 130, 58, 174], 0.9);
          g.line(C.violet, 5, [52, 44, 22, 92, 56, 138, 30, 178], 0.85);
          drawStar4(g, 44, 172, 24, 7, tick * 0.3, C.white, 0.95, C.cyan, 2.5);
        }
      }

      if (m.id === 'twin_rush') {
        if (isStartup) {
          g.glow(C.violet, j.handF.x, j.handF.y, 30, 0.65);
        } else if (isActive) {
          const hit2 = m.frame >= 16;
          const col = hit2 ? C.violet : C.cyan;
          const hx = hit2 ? 96 : 76;
          g.glow(col, hx, 90, 56, 0.7);
          drawSlashArc(g, hx - 36, 90, 76, 42, -1.0, 1.0, 11, col, 0.9);
          drawSlashArc(g, hx - 36, 90, 70, 34, -0.85, 0.85, 4.5, C.white, 0.95);
          g.line(col, 3.5, [-20, 108, -68, 108], 0.7);
          g.line(C.cyan, 3, [-14, 72, -58, 72], 0.65);
        }
      }

      if (m.id === 'prism_nova') {
        if (isStartup) {
          const charge = clamp(m.frame / Math.max(1, m.startup), 0, 1);
          g.glow(C.blue, 14, 94, 40 + charge * 40, 0.8);
          drawStar4(g, 14, 94, 22 + charge * 20, 6, tick * 0.25, C.gold, 0.95, C.cyan, 2.5);
        } else if (isActive) {
          const beat = Math.floor((m.frame - m.startup - 1) / 6);
          if (beat < 4) {
            const col = beat % 2 === 0 ? C.cyan : C.violet;
            const hx = 84 + beat * 6;
            g.glow(col, hx, 96, 68, 0.75);
            drawSlashArc(g, hx - 30, 96, 84, 52, -1.15, 1.15, 12, col, 0.92);
            drawStar4(g, hx + 26, 96 + (beat % 2 === 0 ? 12 : -12), 26, 7, tick * 0.35, C.white, 0.95, col, 2);
          } else {
            // Finisher: Prismatic Supernova Explosion aligned with (115, 105, 160x130)
            g.glow(C.blue, 115, 105, 120, 0.85);
            g.glow(C.gold, 115, 105, 76, 0.8);
            drawStar4(g, 115, 105, 84, 24, tick * 0.14, C.white, 0.95, C.cyan, 3.5);
            drawStar4(g, 115, 105, 62, 18, -tick * 0.14 + 0.78, C.violet, 0.75, C.gold, 2);
            g.text('✦ NOVA ✦', 115, 182, 15, C.gold, 1);
          }
        }
      }

      if (m.id === 'starlight_beam') {
        if (isStartup) {
          const charge = clamp(m.frame / Math.max(1, m.startup), 0, 1);
          g.glow(C.cyan, 56, 94, 26 + charge * 48, 0.85);
          drawStar4(g, 56, 94, 16 + charge * 26, 5 + charge * 6, tick * 0.3, C.white, 0.95, C.blue, 2.5);
          g.circle('rgba(78,140,255,0.2)', 56, 94, 42 - charge * 24, 0.85, C.violet, 2.5);
        } else if (isActive) {
          // Layered Prismatic Beam spanning exact hitbox x: 40..410, y: 94
          const pulse = Math.sin(tick * 0.9) * 6;
          const x0 = 42;
          const x1 = 410;
          const y0 = 94;
          const halfH = 34 + pulse * 0.4;
          g.glow(C.blue, 60, y0, 74, 0.8);
          g.glow(C.cyan, 225, y0, 96, 0.55);
          // Outer violet sheath
          g.poly(C.violet, [x0, y0 + halfH, x1, y0 + halfH * 1.15, x1, y0 - halfH * 1.15, x0, y0 - halfH], 0.45);
          // Mid Gemini blue beam
          g.poly(C.blue, [x0, y0 + halfH * 0.72, x1, y0 + halfH * 0.82, x1, y0 - halfH * 0.82, x0, y0 - halfH * 0.72], 0.72);
          // Inner cyan core
          g.poly(C.cyan, [x0, y0 + halfH * 0.42, x1, y0 + halfH * 0.46, x1, y0 - halfH * 0.46, x0, y0 - halfH * 0.42], 0.88);
          // Pure white center lance
          g.line(C.white, 11 + pulse * 0.3, [x0, y0, x1, y0], 0.96);
          // Emitter & impact stars
          drawStar4(g, x0 + 6, y0, 36, 10, tick * 0.25, C.white, 0.95, C.cyan, 2.5);
          drawStar4(g, x1 - 10, y0, 44 + pulse, 12, -tick * 0.22, C.gold, 0.9, C.cyan, 2);
          g.text('✦ SPECTRUM ✦', 190, 154, 14, C.cyan, 0.95);
        }
      }
    }
  },

  drawProjectile(g, p) {
    if (p.moveId === 'gemini_arc') {
      // Twin orbiting stars (Cyan + Violet) connected by prismatic ring
      const a = p.age * 0.24;
      const ox = Math.cos(a) * 14;
      const oy = Math.sin(a) * 14;
      g.glow(C.violet, 0, 0, 48, 0.55);
      g.glow(C.cyan, 0, 0, 32, 0.5);
      g.circle('rgba(78, 140, 255, 0.16)', 0, 0, 21, 0.85, C.lavender, 2.5);
      g.line(C.cyan, 3, [-18, 0, -46, Math.sin(p.age * 0.5) * 6], 0.55);
      g.line(C.violet, 3, [-16, 4, -42, -Math.sin(p.age * 0.5) * 6], 0.5);
      drawStar4(g, ox, oy, 15, 4.5, a, C.white, 0.95, C.cyan, 2);
      drawStar4(g, -ox, -oy, 15, 4.5, -a, C.lavender, 0.95, C.violet, 2);
    } else {
      // Fast single Starlight Prism Orb
      const rot = p.age * 0.22;
      g.glow(C.blue, 0, 0, 42, 0.65);
      g.line(C.cyan, 5, [-10, 0, -44, 0], 0.65);
      g.line(C.violet, 3, [-10, 7, -34, 11], 0.45);
      g.line(C.violet, 3, [-10, -7, -34, -11], 0.45);
      drawStar4(g, 0, 0, 20 + Math.sin(p.age * 0.5) * 2, 6, rot, C.white, 0.96, C.cyan, 2.5);
      g.circle(C.cyan, 0, 0, 7, 0.85);
    }
  }
};
