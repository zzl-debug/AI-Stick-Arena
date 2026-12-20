// Claude · 星芒书灵
// 人形火柴拳师，头部是 Claude 标志性的陶土橙放射星芒，围巾同色。
// 打法：稳健的立回 + 确认命中后的取消连段；招式名都取自 Claude 的特点。

const C = {
  clay: '#D97757', clayDeep: '#B5583A', peach: '#F2B596',
  cream: '#F0EEE6', paper: '#FAF9F5', ink: '#141413', back: '#A89F8C'
};
const RAYS = [1.0, 0.74, 0.9, 0.68, 0.97, 0.8, 0.93, 0.7, 0.88, 0.78, 1.0, 0.72];

const IDLE = { lean: 12, head: 4, armF: [58, 92], armB: [32, 112], legF: [34, -46], legB: [-30, -14] };
const CROUCH = { lean: 30, head: -6, armF: [70, 88], armB: [52, 100], legF: [78, -128], legB: [-26, -78] };
const JUMP = { lean: 8, armF: [70, 70], armB: [-30, 70], legF: [70, -110], legB: [20, -100], ground: false };
const GUARD = { lean: 2, head: 14, armF: [78, 96], armB: [66, 104], legF: [30, -44], legB: [-30, -12] };
const GUARD_LOW = { lean: 20, head: 6, armF: [84, 84], armB: [70, 96], legF: [74, -124], legB: [-26, -78] };
const HURT = { lean: -24, head: -22, armF: [-25, 30], armB: [-55, 20], legF: [14, -8], legB: [-26, 0] };
const DASH = { lean: 28, armF: [-40, 40], armB: [-60, 30], legF: [50, -60], legB: [-40, -20] };
const WIN = { lean: 0, head: 6, armF: [168, 6], armB: [-20, 60], legF: [10, -4], legB: [-10, 0] };

// [wind-up, strike]; base pose is chosen by stance.
const MOVE_POSES = {
  jab: [{ lean: 2, armF: [40, 120] }, { lean: 12, armF: [86, 4], armB: [20, 120], legF: [28, -26], legB: [-24, -4] }],
  straight: [{ lean: -2, armF: [20, 130], armB: [40, 100] }, { lean: 24, armF: [84, 2], armB: [-30, 60], legF: [38, -30], legB: [-38, 0] }],
  palm: [{ lean: -12, armF: [-50, 70], armB: [60, 80], legF: [16, -20], legB: [-26, -6] }, { lean: 26, armF: [88, 0], armB: [-60, 20], legF: [44, -34], legB: [-42, 2] }],
  low_kick: [{ legF: [80, -130] }, { lean: 8, legF: [86, 2], legB: [-4, -100], armF: [60, 90], armB: [30, 100] }],
  sweep: [{ lean: 30, legF: [70, -120] }, { lean: 36, legF: [92, -2], legB: [10, -110], armF: [120, 20], armB: [100, 20] }],
  jump_kick: [{ lean: 0, legF: [60, -110], legB: [10, -100] }, { lean: -12, legF: [82, 0], legB: [10, -100], armF: [60, 80], armB: [-40, 40] }],
  throw: [{ armF: [70, 20], armB: [60, 30] }, { lean: -14, armF: [120, 40], armB: [110, 50], legF: [28, -20], legB: [-30, -4] }],
  token_shot: [{ lean: -8, armF: [-30, 60], armB: [-20, 70] }, { lean: 14, armF: [88, 0], armB: [82, 6], legF: [36, -30], legB: [-36, 0] }],
  star_rise: [{ lean: 22, armF: [40, 60], legF: [62, -112], legB: [12, -88] }, { lean: -8, armF: [172, 0], armB: [-30, 40], legF: [80, -100], legB: [-4, 0] }],
  tool_hook: [{ lean: -4, armF: [30, 110] }, { lean: 12, armF: [90, 0], armB: [20, 110], legF: [32, -26], legB: [-30, -4] }],
  chain_thought: [{ lean: 4, armF: [40, 120] }, { lean: 20, armF: [88, 0], armB: [30, 110], legF: [36, -30], legB: [-36, 0] }],
  long_context: [{ lean: -10, armF: [-40, 80], armB: [-30, 90] }, { lean: 22, armF: [90, 0], armB: [80, 0], legF: [42, -32], legB: [-40, 0] }]
};

export default {
  meta: { name: 'Claude', title: '星芒书灵', colors: [C.clay, C.cream, C.peach] },

  body: {
    width: 52, height: 134, crouchHeight: 88,
    walkSpeed: 3.4, backSpeed: 2.8, dashSpeed: 9.5, dashFrames: 15, backdashFrames: 19,
    jumpSpeed: 15, jumpForward: 4.4, gravity: 0.72
  },

  moves: {
    jab: {
      name: '轻拳', kind: 'normal', startup: 4, active: 2, recovery: 7,
      damage: 30, hitstun: 15, blockstun: 10, knockback: 3,
      hitboxes: [{ x: 50, y: 98, w: 38, h: 20 }],
      cancel: ['jab', 'straight', 'special', 'super'], fx: { style: 'strike', color: C.cream }
    },
    straight: {
      name: '直拳', kind: 'normal', startup: 7, active: 3, recovery: 13,
      damage: 60, hitstun: 20, blockstun: 14, knockback: 5,
      hitboxes: [{ x: 60, y: 96, w: 46, h: 22 }],
      motion: [{ frames: [5, 9], dx: 2.5 }],
      fx: { style: 'strike', color: C.peach }
    },
    palm: {
      name: '星掌', kind: 'normal', startup: 11, active: 4, recovery: 20,
      damage: 95, hitstun: 24, blockstun: 16, knockback: 9, hitstop: 11,
      hitboxes: [{ x: 66, y: 96, w: 56, h: 42 }],
      motion: [{ frames: [8, 13], dx: 3 }],
      fx: { style: 'energy', color: C.clay }
    },
    low_kick: {
      name: '下段踢', kind: 'normal', stance: 'crouch', startup: 5, active: 3, recovery: 9,
      damage: 28, hitstun: 14, blockstun: 10, guard: 'low', knockback: 3,
      hitboxes: [{ x: 54, y: 22, w: 48, h: 22 }],
      cancel: ['low_kick', 'sweep', 'special', 'super'], fx: { style: 'strike', color: C.cream }
    },
    sweep: {
      name: '扫堂腿', kind: 'normal', stance: 'crouch', startup: 9, active: 4, recovery: 22,
      damage: 70, guard: 'low', knockdown: true, knockback: 6,
      hitboxes: [{ x: 60, y: 12, w: 64, h: 22 }],
      cancel: [], fx: { style: 'slash', color: C.peach }
    },
    jump_kick: {
      name: '飞踢', kind: 'normal', stance: 'air', startup: 5, active: 9, recovery: 4,
      damage: 62, hitstun: 19, blockstun: 13, guard: 'high', knockback: 4,
      hitboxes: [{ x: 54, y: 44, w: 50, h: 34 }],
      cancel: [], fx: { style: 'strike', color: C.cream }
    },
    throw: {
      name: '书卷投', kind: 'throw', startup: 4, active: 2, recovery: 22,
      damage: 110, hitboxes: [{ x: 48, y: 70, w: 50, h: 90 }],
      fling: { vx: 8, vy: 11 }, fx: { style: 'strike', color: C.clay }
    },
    token_shot: {
      name: 'Token 弹', kind: 'special', startup: 13, active: 2, recovery: 28,
      projectile: { frame: 14, x: 66, y: 98, vx: 7.5, w: 46, h: 34, life: 130, damage: 70, hitstun: 22, blockstun: 16, knockback: 6 },
      fx: { style: 'energy', color: C.clay }
    },
    star_rise: {
      name: '星芒升天', kind: 'special', startup: 4, active: 10, recovery: 26,
      damage: 120, launch: 13, hitstop: 12, invuln: [1, 7],
      hitboxes: [{ x: 32, y: 112, w: 50, h: 104 }],
      motion: [{ frames: [5, 14], dx: 2.2, dy: 9 }],
      cancel: ['super'], fx: { style: 'energy', color: C.clay }
    },
    tool_hook: {
      name: '工具调用', kind: 'special', startup: 14, active: 6, recovery: 22,
      damage: 50, hitstun: 36, blockstun: 12, knockback: -15, hitstop: 10,
      hitboxes: [{ x: 172, y: 98, w: 196, h: 26 }],
      fx: { style: 'energy', color: C.peach }
    },
    chain_thought: {
      name: '思维链', kind: 'special', startup: 10, active: 18, recovery: 20,
      damage: 30, hitstun: 22, blockstun: 12, knockback: 1.5, hitstop: 6,
      hitboxes: [
        { x: 54, y: 98, w: 46, h: 30, frames: [11, 13], group: 0 },
        { x: 54, y: 98, w: 46, h: 30, frames: [17, 19], group: 1 },
        { x: 64, y: 96, w: 62, h: 46, frames: [24, 28], group: 2, damage: 75, knockback: 13, hitstop: 13, hitstun: 26 }
      ],
      motion: [{ frames: [8, 26], dx: 3.2 }],
      fx: { style: 'energy', color: C.clay }
    },
    long_context: {
      name: '长上下文·千芒', kind: 'super', startup: 6, active: 38, recovery: 30,
      damage: 34, hitstun: 30, blockstun: 10, knockback: 1, hitstop: 5, invuln: [1, 14],
      hitboxes: [0, 1, 2, 3, 4, 5].map(i => ({ x: 70, y: 98, w: 100, h: 96, frames: [7 + i * 5, 9 + i * 5], group: i }))
        .concat([{ x: 76, y: 104, w: 120, h: 120, frames: [40, 44], group: 6, damage: 120, launch: 14, hitstop: 20, knockback: 8 }]),
      motion: [{ frames: [6, 18], dx: 5 }],
      fx: { style: 'energy', color: C.clay }
    }
  },

  init(ctx) {
    const em = {};
    for (const m of ctx.enemyMoves) em[m.id] = m;
    return { em, intent: null, until: 0, jabs: 0, lastShot: -999, lastHook: -999, hookHit: -999 };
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
      if (id === 'tool_hook' && s.move.connected === 'hit') mem.hookHit = t;
      if (s.canCancel && s.move.connected === 'hit') {
        if (id === 'jab') return ++mem.jabs < 2 ? 'jab' : 'straight';
        if (id === 'low_kick') return 'chain_thought';
        if (id === 'straight') return s.meter >= 100 && R < 0.5 ? 'long_context' : 'chain_thought';
        if (id === 'palm') return s.meter >= 100 ? 'long_context' : 'star_rise';
        if (id === 'chain_thought' && s.meter >= 100) return 'long_context';
      }
      if (s.canCancel && s.move.connected === 'block' && (id === 'straight' || id === 'palm') && R < 0.25) return 'token_shot';
      return null;
    }
    mem.jabs = 0;
    if (s.state === 'knockdown' || s.state === 'wakeup') {
      if (!mem.wake) mem.wake = R < 0.25 ? 'star_rise' : R < 0.65 ? 'guard_low' : 'guard';
      return mem.wake;
    }
    mem.wake = null;
    if (s.state === 'hitstun' || s.state === 'blockstun') return guardFor(em);
    if (s.airborne) {
      if (s.canAct && d < 135 && s.vy < 3) return 'jump_kick';
      return null;
    }
    if (!s.canAct) return null;

    if (t - mem.hookHit < 45) return d < 105 ? 'straight' : 'forward';

    if (!e.airborne) mem.aa = null;
    if (e.airborne && d < 175 && e.y > 20) {
      if (!mem.aa) mem.aa = R < 0.5 ? 'star_rise' : R < 0.8 ? 'guard' : 'dash_back';
      return mem.aa === 'star_rise' && d >= 125 ? 'guard' : mem.aa;
    }

    const shot = v.projectiles.find(q => !q.mine && Math.sign(s.x - q.x) === Math.sign(q.vx) && Math.abs(q.x - s.x) < 280);
    if (shot) return Math.abs(shot.x - s.x) > 150 && R < 0.3 ? 'jump_forward' : 'guard_low';

    if (e.move && e.move.phase === 'recovery' && d < 160) {
      if (s.meter >= 100 && R < 0.4) return 'long_context';
      return d < 100 ? 'palm' : 'chain_thought';
    }
    if (e.move && e.move.phase !== 'recovery' && d < (em && em.reach ? em.reach + 70 : 170)) {
      if (em && em.kind === 'throw') return R < 0.6 ? 'jab' : 'back';
      return R < 0.82 ? guardFor(em) : 'star_rise';
    }

    const turtling = e.state === 'guard' || e.state === 'guard_low' || e.state === 'blockstun';
    if (turtling && d < 95 && R < 0.08) return 'throw';

    if (mem.intent && t < mem.until) return mem.intent;
    mem.intent = null;

    if (d > 380) {
      if (t - mem.lastShot > 80 && R < 0.5) { mem.lastShot = t; return 'token_shot'; }
      return hold(R < 0.3 ? 'dash_forward' : 'forward', 16);
    }
    if (d > 200) {
      if (R < 0.12 && t - mem.lastHook > 100) { mem.lastHook = t; return 'tool_hook'; }
      if (R < 0.26 && t - mem.lastShot > 80) { mem.lastShot = t; return 'token_shot'; }
      if (R < 0.32) return 'jump_forward';
      return hold(R < 0.85 ? 'forward' : 'back', 12);
    }
    if (d > 105) {
      if (R < 0.16) return 'straight';
      if (R < 0.26) return 'low_kick';
      if (R < 0.36) return 'dash_forward';
      if (R < 0.42 && t - mem.lastHook > 100) { mem.lastHook = t; return 'tool_hook'; }
      if (R < 0.47) return 'jump_forward';
      return hold(R < 0.78 ? 'forward' : 'guard_low', 10);
    }
    if (R < 0.15) return 'jab';
    if (R < 0.25) return 'low_kick';
    if (R < 0.35) return 'throw';
    if (R < 0.41) return 'palm';
    if (R < 0.45) return 'sweep';
    if (R < 0.9) return hold(R < 0.7 ? 'guard_low' : 'guard', 12);
    return hold('dash_back', 8);
  },

  draw(g, v) {
    const t = v.tick;
    let pose = IDLE;
    let base = IDLE;
    const st = v.state;
    if (st === 'walk_f' || st === 'walk_b') {
      const ph = v.stateFrame * 0.2 * (st === 'walk_f' ? 1 : -1);
      pose = Rig.lerp(IDLE, { legF: [30 + Math.sin(ph) * 18, -40 - Math.max(0, Math.cos(ph)) * 16], legB: [-28 - Math.sin(ph) * 18, -14 - Math.max(0, -Math.cos(ph)) * 16] }, 1);
    } else if (st === 'crouch') pose = CROUCH;
    else if (st === 'guard' || (st === 'blockstun' && v.guard !== 'low')) pose = GUARD;
    else if (st === 'guard_low' || st === 'blockstun') pose = GUARD_LOW;
    else if (st === 'prejump' || st === 'land') pose = CROUCH;
    else if (st === 'air' || st === 'fall') pose = JUMP;
    else if (st === 'dash') pose = v.vx >= 0 ? DASH : Rig.lerp(DASH, { lean: -20, armF: [40, 90] }, 1);
    else if (st === 'hitstun' || st === 'launched' || st === 'thrown' || st === 'knockdown' || st === 'ko') pose = HURT;
    else if (st === 'wakeup') pose = Rig.lerp(CROUCH, IDLE, v.stateFrame / 18);
    else if (st === 'win') pose = WIN;
    else if (st === 'move' && v.move) {
      const m = v.move;
      base = m.id === 'jump_kick' ? JUMP : (m.id === 'low_kick' || m.id === 'sweep') ? CROUCH : IDLE;
      const mp = MOVE_POSES[m.id];
      if (mp) {
        let windup = Rig.lerp(base, mp[0], 1), strike = Rig.lerp(base, mp[1], 1);
        if (m.id === 'chain_thought' && m.frame > m.startup) {
          const k = m.frame - m.startup;
          if (k >= 6 && k < 12) strike = Rig.lerp(base, { lean: 18, armB: [88, 0], armF: [30, 120], legF: [36, -30], legB: [-36, 0] }, 1);
          if (k >= 12) strike = Rig.lerp(base, MOVE_POSES.palm[1], 1);
        }
        if (m.frame <= m.startup) pose = Rig.lerp(base, windup, Rig.easeOut(m.frame / m.startup));
        else if (m.frame <= m.startup + m.active || m.connected === 'throw') pose = strike;
        else pose = Rig.lerp(strike, base, Rig.ease((m.frame - m.startup - m.active) / Math.max(1, m.recovery)));
      }
    }
    if (st === 'idle') {
      const b = Math.sin(t * 0.09);
      pose = Rig.lerp(IDLE, { legF: [34, -46 - b * 5], legB: [-30, -14 - b * 4], armF: [58 + b * 3, 92] }, 1);
    }
    if (v.airborne && pose.ground !== false) pose = Object.assign({}, pose, { ground: false });

    // Scarf behind everything.
    const j0 = Rig.solve(pose);
    const wave = Math.sin(t * 0.16);
    const sx = j0.neck.x, sy = j0.neck.y - 4;
    const tail = 34 + Math.min(30, Math.abs(v.vx) * 4);
    g.curve(C.clayDeep, 7, sx, sy, sx - 16, sy + 4 + wave * 6, sx - tail * 0.7, sy - 6 - wave * 8, sx - tail, sy - 2 + wave * 10, 0.95);
    g.curve(C.clay, 4, sx, sy, sx - 14, sy + 2 + wave * 5, sx - tail * 0.65, sy - 8 - wave * 7, sx - tail * 0.92, sy - 4 + wave * 9, 1);

    const special = v.move && (v.move.kind === 'special' || v.move.kind === 'super');
    const j = Rig.draw(g, pose, { color: C.cream, backColor: C.back, width: 8.5, drawHead: false });
    g.circle(C.paper, j.handF.x, j.handF.y, 6.5, 1);
    g.circle(C.back, j.handB.x, j.handB.y, 6, 0.9);
    g.oval(C.clayDeep, j.hip.x, j.hip.y + 2, 11, 5, 0, 0.95);

    // Starburst head: the Claude mark.
    const hx = j.head.x, hy = j.head.y;
    const charging = v.move && v.move.phase === 'startup' && special;
    const rot = t * 0.02 + (charging ? v.move.frame * 0.25 : 0);
    const len = 19 + (charging ? 5 : 0) + (st === 'win' ? 4 : 0);
    if (special) g.glow(C.clay, hx, hy, 46, 0.5);
    for (let i = 0; i < 12; i++) {
      const a = rot + i * Math.PI / 6;
      const L = len * RAYS[i];
      g.line(C.clay, 5.5, [hx + Math.cos(a) * 3, hy + Math.sin(a) * 3, hx + Math.cos(a) * L, hy + Math.sin(a) * L], 1);
    }
    g.circle(C.peach, hx, hy, 5, 1);

    if (v.move) {
      const m = v.move;
      const act = m.phase === 'active';
      if ((m.id === 'palm' || m.id === 'token_shot' || m.id === 'long_context' || m.id === 'chain_thought') && m.phase !== 'recovery') {
        const k = m.phase === 'startup' ? m.frame / m.startup : 1;
        g.glow(C.clay, j.handF.x, j.handF.y, 14 + k * 22, 0.4 + k * 0.4);
        if (act) {
          for (let i = 0; i < 12; i += 2) {
            const a = i * Math.PI / 6 + t * 0.3;
            g.line(C.peach, 3, [j.handF.x, j.handF.y, j.handF.x + Math.cos(a) * 24 * RAYS[i], j.handF.y + Math.sin(a) * 24 * RAYS[i]], 0.9);
          }
        }
      }
      if (m.id === 'tool_hook' && m.phase !== 'startup') {
        const r = m.phase === 'active' ? 1 : Math.max(0, 1 - (m.frame - m.startup - m.active) / 10);
        const ex = j.handF.x + 214 * r;
        if (r > 0) {
          g.line(C.peach, 2.5, [j.handF.x, j.handF.y, ex, j.handF.y], 0.9);
          g.circle(C.paper, ex, j.handF.y, 13, 1, C.clay, 3);
          g.text('{ }', ex, j.handF.y - 5, 14, C.clayDeep, 1);
        }
      }
      if (m.id === 'star_rise' && act) {
        g.glow(C.clay, j.handF.x, j.handF.y, 40, 0.7);
      }
    }
  },

  drawProjectile(g, p) {
    const word = 'Claude';
    const ch = word[Math.floor(p.age / 6) % word.length];
    g.glow(C.clay, 0, 0, 46, 0.55);
    for (let i = 1; i <= 3; i++) g.line(C.clay, 6 - i * 1.5, [-14 - i * 12, 0, -24 - i * 12, 0], 0.5 - i * 0.12);
    g.poly(C.paper, [-20, -15, 18, -15, 22, -11, 22, 15, -20, 15], 1, C.clay, 3);
    g.text(ch, 1, -7, 22, C.clayDeep, 1);
  }
};
