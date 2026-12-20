// 影刃 · 隼
// 持刀忍者，红色头巾与围巾，蓝白刀光。打法：高速突进、空中压制、上下段二择。

const C = {
  limb: '#DCE3F0', back: '#7D8AA6', mask: '#262C48', red: '#FF3B4E', redDeep: '#B81E33',
  blade: '#EAF8FF', bladeGlow: '#6FD6FF', hilt: '#3B2A22'
};

const IDLE = { lean: 16, head: 4, armF: [60, 40], armB: [-20, 80], legF: [38, -50], legB: [-36, -14], blade: 128 };
const CROUCH = { lean: 26, head: -10, armF: [70, 30], armB: [0, 90], legF: [62, -112], legB: [12, -88], blade: 110 };
const JUMP = { lean: 16, armF: [60, 60], armB: [-40, 60], legF: [76, -120], legB: [24, -110], blade: 150, ground: false };
const GUARD = { lean: 4, head: 12, armF: [72, 84], armB: [50, 100], legF: [34, -46], legB: [-34, -14], blade: 175 };
const GUARD_LOW = { lean: 22, armF: [70, 50], armB: [40, 90], legF: [62, -112], legB: [12, -88], blade: 150 };
const HURT = { lean: -26, head: -24, armF: [-30, 30], armB: [-60, 20], legF: [14, -8], legB: [-28, 0], blade: 40 };
const DASH = { lean: 34, armF: [-60, 20], armB: [-80, 20], legF: [56, -70], legB: [-46, -20], blade: -100 };
const WIN = { lean: 4, head: 4, armF: [150, 30], armB: [-10, 60], legF: [20, -10], legB: [-20, 0], blade: 180 };

const MOVE_POSES = {
  slash_l: [{ armF: [130, 20], blade: 170 }, { lean: 18, armF: [84, 6], blade: 76, legF: [40, -36], legB: [-38, -4] }],
  slash_h: [{ lean: -10, armF: [-150, -10], armB: [-40, 60], blade: -170 }, { lean: 30, armF: [92, 0], blade: 56, legF: [54, -44], legB: [-48, 0] }],
  low_slash: [{ armF: [110, 10], blade: 140 }, { lean: 34, armF: [62, -4], blade: 58 }],
  sweep: [{ lean: 30, armF: [-60, 20], blade: -120 }, { lean: 42, armF: [86, -6], blade: 82, legF: [88, -4], legB: [10, -110] }],
  air_slash: [{ armF: [-150, -10], blade: -160 }, { lean: 10, armF: [104, 10], blade: 42 }],
  throw: [{ armB: [80, 10], armF: [70, 30] }, { lean: -18, armB: [140, 30], armF: [110, 40], legF: [26, -20], legB: [-32, -4] }],
  shuriken: [{ lean: -6, armB: [-130, 10] }, { lean: 18, armB: [96, 0], legF: [40, -34], legB: [-40, -2] }],
  dive_kick: [{ lean: 4, legF: [80, -120], legB: [30, -110] }, { lean: -24, legF: [52, 0], legB: [-10, -100], armF: [-40, 40], armB: [-70, 30], blade: -130 }],
  whirlwind: [{ lean: 6, armF: [-120, 10], blade: -150 }, { lean: 14, armF: [90, 0], blade: 90 }],
  thousand_blades: [{ lean: -6, armF: [-160, 0], blade: -175 }, { lean: 40, armF: [92, 0], blade: 88, legF: [70, -60], legB: [-60, -10] }]
};

export default {
  meta: { name: '影刃·隼', title: '疾风忍者', colors: [C.red, C.limb, C.bladeGlow] },

  body: {
    width: 50, height: 128, crouchHeight: 84,
    walkSpeed: 3.9, backSpeed: 3.0, dashSpeed: 11, dashFrames: 14, backdashFrames: 18,
    jumpSpeed: 15.5, jumpForward: 4.8, gravity: 0.74
  },

  moves: {
    slash_l: {
      name: '疾斩', kind: 'normal', startup: 5, active: 3, recovery: 8,
      damage: 32, hitstun: 15, blockstun: 11, knockback: 3,
      hitboxes: [{ x: 64, y: 96, w: 64, h: 44 }],
      cancel: ['slash_l', 'slash_h', 'special', 'super'], fx: { style: 'slash', color: C.bladeGlow }
    },
    slash_h: {
      name: '重斩', kind: 'normal', startup: 12, active: 4, recovery: 20,
      damage: 95, hitstun: 24, blockstun: 16, knockback: 9, hitstop: 11,
      hitboxes: [{ x: 78, y: 88, w: 92, h: 84 }],
      motion: [{ frames: [9, 14], dx: 3 }],
      fx: { style: 'slash', color: C.bladeGlow }
    },
    low_slash: {
      name: '下段斩', kind: 'normal', stance: 'crouch', startup: 6, active: 3, recovery: 11,
      damage: 34, hitstun: 15, blockstun: 10, guard: 'low', knockback: 3,
      hitboxes: [{ x: 70, y: 20, w: 72, h: 26 }],
      cancel: ['special', 'super'], fx: { style: 'slash', color: C.bladeGlow }
    },
    sweep: {
      name: '燕返', kind: 'normal', stance: 'crouch', startup: 10, active: 4, recovery: 24,
      damage: 72, guard: 'low', knockdown: true, knockback: 6,
      hitboxes: [{ x: 80, y: 14, w: 92, h: 24 }],
      cancel: [], fx: { style: 'slash', color: C.red }
    },
    air_slash: {
      name: '落月斩', kind: 'normal', stance: 'air', startup: 6, active: 7, recovery: 4,
      damage: 64, hitstun: 19, blockstun: 13, guard: 'high', knockback: 4,
      hitboxes: [{ x: 52, y: 40, w: 76, h: 70 }],
      cancel: [], fx: { style: 'slash', color: C.bladeGlow }
    },
    throw: {
      name: '影缚', kind: 'throw', startup: 4, active: 2, recovery: 22,
      damage: 105, hitboxes: [{ x: 48, y: 70, w: 50, h: 90 }],
      fling: { vx: -9, vy: 11 }, fx: { style: 'strike', color: C.red }
    },
    shuriken: {
      name: '手里剑', kind: 'special', startup: 11, active: 2, recovery: 24,
      projectile: { frame: 12, x: 50, y: 104, vx: 11, w: 30, h: 22, life: 90, damage: 48, hitstun: 18, blockstun: 12, knockback: 4 },
      fx: { style: 'wind', color: C.bladeGlow }
    },
    dive_kick: {
      name: '隼落', kind: 'special', stance: 'air', startup: 4, active: 24, recovery: 4,
      damage: 70, hitstun: 20, blockstun: 12, guard: 'high', knockback: 6,
      hitboxes: [{ x: 32, y: 10, w: 44, h: 40 }],
      motion: [{ frames: [5, 28], dx: 7, dy: -8 }],
      fx: { style: 'wind', color: C.red }
    },
    whirlwind: {
      name: '旋风斩', kind: 'special', startup: 8, active: 24, recovery: 20,
      damage: 26, hitstun: 22, blockstun: 10, knockback: 1.5, hitstop: 5,
      hitboxes: [0, 1, 2].map(i => ({ x: 56, y: 80, w: 110, h: 100, frames: [9 + i * 6, 11 + i * 6], group: i }))
        .concat([{ x: 62, y: 84, w: 124, h: 110, frames: [28, 32], group: 3, damage: 62, knockback: 12, hitstop: 12, hitstun: 26 }]),
      motion: [{ frames: [8, 30], dx: 3.6 }],
      fx: { style: 'slash', color: C.bladeGlow }
    },
    thousand_blades: {
      name: '绝影·千刃', kind: 'super', startup: 8, active: 46, recovery: 28,
      damage: 30, hitstun: 30, blockstun: 10, knockback: 0.5, hitstop: 5, invuln: [1, 16],
      hitboxes: [{ x: 60, y: 90, w: 120, h: 110, frames: [9, 16], group: 0, damage: 70, hitstun: 70, knockback: 0, hitstop: 10 }]
        .concat([0, 1, 2, 3, 4].map(i => ({ x: 70, y: 95, w: 124, h: 124, frames: [26 + i * 4, 27 + i * 4], group: 1 + i })))
        .concat([{ x: 76, y: 100, w: 140, h: 140, frames: [50, 54], group: 6, damage: 115, launch: 15, hitstop: 20, knockback: 9 }]),
      motion: [{ frames: [9, 16], dx: 12 }],
      fx: { style: 'slash', color: C.red }
    }
  },

  init(ctx) {
    const em = {};
    for (const m of ctx.enemyMoves) em[m.id] = m;
    return { em, intent: null, until: 0, chain: 0, lastStar: -999, lastWhirl: -999, airPlan: null };
  },

  think(v, mem) {
    const s = v.self, e = v.enemy, t = v.tick;
    const d = Math.abs(e.x - s.x);
    const R = Math.random();
    const em = e.move ? mem.em[e.move.id] : null;
    const guardFor = m => (m && m.guard === 'high' ? 'guard' : 'guard_low');
    const hold = (a, n) => { mem.intent = a; mem.until = t + n; return a; };

    if (s.state === 'move' && s.move) {
      const id = s.move.id;
      if (s.canCancel && s.move.connected === 'hit') {
        if (id === 'slash_l') return ++mem.chain < 2 ? 'slash_l' : 'slash_h';
        if (id === 'slash_h' || id === 'low_slash') return s.meter >= 100 && R < 0.55 ? 'thousand_blades' : 'whirlwind';
        if (id === 'whirlwind' && s.meter >= 100) return 'thousand_blades';
      }
      if (s.canCancel && s.move.connected === 'block' && id === 'slash_l' && R < 0.4) return 'slash_h';
      return null;
    }
    mem.chain = 0;
    if (s.state === 'knockdown' || s.state === 'wakeup') {
      if (!mem.wake) mem.wake = R < 0.5 ? 'guard_low' : R < 0.8 ? 'guard' : 'dash_back';
      return mem.wake;
    }
    mem.wake = null;
    if (s.state === 'hitstun' || s.state === 'blockstun') return guardFor(em);
    if (s.airborne) {
      if (!s.canAct) return null;
      if (mem.airPlan === null) mem.airPlan = R < 0.35 ? 'dive' : R < 0.85 ? 'slash' : 'none';
      if (mem.airPlan === 'dive' && d > 90 && d < 260 && s.y > 70) return 'dive_kick';
      if (mem.airPlan !== 'none' && d < 150 && s.vy < 4) return 'air_slash';
      return null;
    }
    mem.airPlan = null;
    if (!s.canAct) return null;

    if (e.airborne && d < 170 && e.y > 30) return R < 0.5 ? 'guard' : 'dash_back';

    const shot = v.projectiles.find(q => !q.mine && Math.sign(s.x - q.x) === Math.sign(q.vx) && Math.abs(q.x - s.x) < 260);
    if (shot) return Math.abs(shot.x - s.x) > 120 && R < 0.5 ? 'jump_forward' : 'guard_low';

    if (e.move && e.move.phase === 'recovery' && d < 170) {
      if (s.meter >= 100 && R < 0.5) return 'thousand_blades';
      return d < 110 ? 'slash_h' : 'whirlwind';
    }
    if (e.move && e.move.phase !== 'recovery' && d < (em && em.reach ? em.reach + 70 : 170)) {
      if (em && em.kind === 'throw') return R < 0.6 ? 'slash_l' : 'jump_back';
      return R < 0.78 ? guardFor(em) : 'dash_back';
    }

    const turtling = e.state === 'guard' || e.state === 'guard_low' || e.state === 'blockstun';
    if (turtling && d < 95 && R < 0.1) return 'throw';

    if (mem.intent && t < mem.until) return mem.intent;
    mem.intent = null;

    if (d > 360) {
      if (R < 0.18 && t - mem.lastStar > 70) { mem.lastStar = t; return 'shuriken'; }
      if (R < 0.4) return 'jump_forward';
      return hold('dash_forward', 6);
    }
    if (d > 170) {
      if (R < 0.3) return 'jump_forward';
      if (R < 0.42) return 'dash_forward';
      if (R < 0.5 && t - mem.lastStar > 70) { mem.lastStar = t; return 'shuriken'; }
      return hold(R < 0.88 ? 'forward' : 'back', 10);
    }
    if (d > 100) {
      if (R < 0.2) return 'low_slash';
      if (R < 0.32) return 'dash_forward';
      if (R < 0.4) return 'slash_h';
      if (R < 0.46 && t - mem.lastWhirl > 120) { mem.lastWhirl = t; return 'whirlwind'; }
      if (R < 0.54) return 'jump_forward';
      return hold(R < 0.82 ? 'forward' : 'guard_low', 8);
    }
    if (R < 0.18) return 'slash_l';
    if (R < 0.3) return 'low_slash';
    if (R < 0.42) return 'throw';
    if (R < 0.47) return 'sweep';
    if (R < 0.52) return 'jump_back';
    if (R < 0.9) return hold(R < 0.72 ? 'guard_low' : 'guard', 12);
    return hold('dash_back', 8);
  },

  draw(g, v) {
    const t = v.tick;
    const st = v.state;
    let pose = IDLE;
    let base = IDLE;
    if (st === 'idle') {
      const b = Math.sin(t * 0.1);
      pose = Rig.lerp(IDLE, { legF: [38, -50 - b * 5], legB: [-36, -14 - b * 4], blade: 128 + b * 4 }, 1);
    } else if (st === 'walk_f' || st === 'walk_b') {
      const ph = v.stateFrame * 0.24 * (st === 'walk_f' ? 1 : -1);
      pose = Rig.lerp(IDLE, { legF: [34 + Math.sin(ph) * 20, -44 - Math.max(0, Math.cos(ph)) * 18], legB: [-34 - Math.sin(ph) * 20, -14 - Math.max(0, -Math.cos(ph)) * 18] }, 1);
    } else if (st === 'crouch' || st === 'prejump' || st === 'land') pose = CROUCH;
    else if (st === 'guard' || (st === 'blockstun' && v.guard !== 'low')) pose = GUARD;
    else if (st === 'guard_low' || st === 'blockstun') pose = GUARD_LOW;
    else if (st === 'air' || st === 'fall') pose = JUMP;
    else if (st === 'dash') pose = v.vx >= 0 ? DASH : Rig.lerp(DASH, { lean: -22, armF: [40, 60], blade: 150 }, 1);
    else if (st === 'hitstun' || st === 'launched' || st === 'thrown' || st === 'knockdown' || st === 'ko') pose = HURT;
    else if (st === 'wakeup') pose = Rig.lerp(CROUCH, IDLE, v.stateFrame / 18);
    else if (st === 'win') pose = WIN;
    else if (st === 'move' && v.move) {
      const m = v.move;
      base = (m.id === 'air_slash' || m.id === 'dive_kick') ? JUMP : (m.id === 'low_slash' || m.id === 'sweep') ? CROUCH : IDLE;
      const mp = MOVE_POSES[m.id];
      if (mp) {
        const windup = Rig.lerp(base, mp[0], 1);
        let strike = Rig.lerp(base, mp[1], 1);
        if ((m.id === 'whirlwind' || m.id === 'thousand_blades') && m.phase === 'active') {
          const k = m.frame - m.startup;
          const sw = Math.sin(k * 0.9);
          strike = Rig.lerp(strike, { armF: [90 + sw * 80, 0], blade: 90 + sw * 150, lean: 14 + sw * 10 }, 1);
        }
        if (m.frame <= m.startup) pose = Rig.lerp(base, windup, Rig.easeOut(m.frame / m.startup));
        else if (m.frame <= m.startup + m.active || m.connected === 'throw') pose = strike;
        else pose = Rig.lerp(strike, base, Rig.ease((m.frame - m.startup - m.active) / Math.max(1, m.recovery)));
      }
    }
    if (v.airborne && pose.ground !== false) pose = Object.assign({}, pose, { ground: false });

    const j0 = Rig.solve(pose);
    const wave = Math.sin(t * 0.2);
    const tail = 40 + Math.min(40, Math.abs(v.vx) * 4);
    g.curve(C.redDeep, 6, j0.neck.x, j0.neck.y - 3, j0.neck.x - 18, j0.neck.y + wave * 7, j0.neck.x - tail * 0.7, j0.neck.y - 10 - wave * 9, j0.neck.x - tail, j0.neck.y - 4 + wave * 12, 1);

    const j = Rig.draw(g, pose, { color: C.limb, backColor: C.back, width: 8, drawHead: false });

    // Head: mask + headband with fluttering tails.
    const hx = j.head.x, hy = j.head.y;
    g.line(C.red, 3.5, [hx - 6, hy + 4, hx - 26, hy + 8 + wave * 6, hx - 40, hy + 2 - wave * 6], 1);
    g.line(C.red, 3, [hx - 6, hy + 4, hx - 22, hy - 2 + wave * 5, hx - 34, hy - 8 - wave * 4], 0.85);
    g.circle(C.mask, hx, hy, 13, 1, C.limb, 2);
    g.line(C.red, 4, [hx - 13, hy + 4, hx + 13, hy + 4], 1);
    g.line(C.bladeGlow, 2.5, [hx + 2, hy - 2, hx + 11, hy - 2], 1);

    // Katana in the front hand.
    const a = (pose.blade === undefined ? 128 : pose.blade) * Math.PI / 180;
    const ux = Math.sin(a), uy = -Math.cos(a);
    const hx2 = j.handF.x, hy2 = j.handF.y;
    const swinging = v.move && v.move.phase === 'active';
    if (swinging) g.glow(C.bladeGlow, hx2 + ux * 36, hy2 + uy * 36, 46, 0.45);
    g.line(C.hilt, 5, [hx2 - ux * 12, hy2 - uy * 12, hx2 + ux * 4, hy2 + uy * 4], 1);
    g.line(C.red, 7, [hx2 + ux * 3, hy2 + uy * 3 - 0.01, hx2 + ux * 6, hy2 + uy * 6], 1);
    g.line(swinging ? '#ffffff' : C.blade, 3.5, [hx2 + ux * 6, hy2 + uy * 6, hx2 + ux * 64, hy2 + uy * 64], 1);
    g.circle(C.back, j.handB.x, j.handB.y, 4.5, 0.9);
  },

  drawProjectile(g, p) {
    g.glow(C.bladeGlow, 0, 0, 30, 0.45);
    g.push();
    g.rotate(-p.age * 0.6);
    g.poly(C.blade, [0, 14, 3.5, 3.5, 14, 0, 3.5, -3.5, 0, -14, -3.5, -3.5, -14, 0, -3.5, 3.5], 1, C.back, 1.5);
    g.circle(C.mask, 0, 0, 3, 1);
    g.pop();
  }
};
