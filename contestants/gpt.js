// GPT · 织答 — a shuttle boxer who weaves six threads into one answer.
const ink = '#102438', jade = '#24e2b1', pearl = '#eafff8';
const gold = '#ffbd50', sea = '#318b91', deep = '#17465b';
const slash = { style: 'slash', color: jade };
const flare = { style: 'energy', color: gold };
const box = (x, y, w, h) => [{ x, y, w, h }];

const moves = {
  pin: {
    name: '点针', kind: 'normal', startup: 4, active: 3, recovery: 8,
    damage: 38, hitstun: 18, blockstun: 10, knockback: 2, hitstop: 5,
    hitboxes: box(63, 81, 42, 24)
  },
  hem: {
    name: '扫线脚', kind: 'normal', stance: 'crouch', guard: 'low',
    startup: 6, active: 3, recovery: 12, damage: 53, hitstun: 21,
    blockstun: 11, knockback: 2.5, hitboxes: box(69, 14, 64, 24), fx: slash
  },
  stitch: {
    name: '长梭刺', kind: 'normal', startup: 8, active: 3, recovery: 15,
    damage: 74, hitstun: 23, blockstun: 12, knockback: 3, hitstop: 7,
    hitboxes: box(94, 73, 88, 28), fx: slash
  },
  fold: {
    name: '落金锤', kind: 'normal', guard: 'high', startup: 17, active: 4,
    recovery: 17, damage: 92, hitstun: 25, blockstun: 12, knockback: 3,
    hitboxes: box(81, 78, 60, 66), hitstop: 10, fx: flare
  },
  snare: {
    name: '缠腕抛', kind: 'throw', guard: 'unblockable', startup: 5, active: 3,
    recovery: 24, damage: 115, hitstun: 24, blockstun: 0, knockdown: true,
    hitboxes: box(45, 68, 50, 78), fling: { vx: 8, vy: 10 }, cancel: []
  },
  dive: {
    name: '燕穿帘', kind: 'normal', stance: 'air', guard: 'high',
    startup: 6, active: 11, recovery: 8, damage: 66, hitstun: 22,
    blockstun: 11, knockback: 3, hitboxes: box(53, 22, 66, 44), fx: slash
  },
  cross: {
    name: '穿梭突', kind: 'special', startup: 7, active: 5, recovery: 19,
    damage: 125, hitstun: 27, blockstun: 12, knockback: 4, hitstop: 9,
    chip: 0.1, hitboxes: box(95, 67, 130, 52),
    motion: [{ frames: [4, 10], dx: 6 }], fx: slash
  },
  spire: {
    name: '挑星升龙', kind: 'special', startup: 5, active: 8, recovery: 27,
    damage: 119, hitstun: 24, blockstun: 13, knockback: 5, launch: 12,
    knockdown: true, hitstop: 10, chip: 0.1, invuln: [1, 7],
    hitboxes: box(46, 119, 72, 122), motion: [{ frames: [6, 13], dx: 3, dy: 8 }],
    cancel: [], fx: flare
  },
  shuttle: {
    name: '流光飞梭', kind: 'special', startup: 14, active: 2, recovery: 23,
    damage: 72, hitstun: 20, blockstun: 13, knockback: 5, chip: 0.13,
    projectile: { frame: 15, x: 66, y: 72, vx: 10, vy: 0, gravity: 0,
      w: 54, h: 32, life: 114, hits: 1, damage: 72, guard: 'mid' },
    cancel: [], fx: { style: 'energy', color: jade }
  },
  loom: {
    name: '终式·六合织光', kind: 'super', cost: 100, startup: 7, active: 24,
    recovery: 32, invuln: [1, 8], damage: 40, hitstun: 26, blockstun: 13,
    hitstop: 4, knockback: 0.6, chip: 0.08, cancel: [],
    hitboxes: [0, 1, 2, 3, 4].map(i => ({
      x: 112, y: 78, w: 188, h: 110, frames: [8 + 4 * i, 10 + 4 * i], group: i
    })).concat([{ x: 148, y: 79, w: 260, h: 124, frames: [28, 31], group: 5,
      damage: 148, hitstop: 13, knockback: 13, launch: 9, knockdown: true }]),
    fx: { style: 'lightning', color: gold }
  }
};

function think(v, mem) {
  const s = v.self, e = v.enemy, m = s.move, em = e.move, now = v.tick;
  const delay = v.reactionDelay, d = v.distance;
  const info = em && mem.book[em.id];
  const low = e.guard === 'low' || e.state === 'guard_low';
  const blocking = low || e.guard === 'high' || e.state === 'guard' || e.state === 'walk_b';
  const urgent = s.hp < e.hp && v.timeLeft < 600;
  const ready = s.meter >= 100;
  const hold = (action, n) => {
    mem.intent = action;
    mem.until = now + n;
    return action;
  };
  if (mem.round !== v.round) {
    mem.round = v.round;
    mem.until = mem.nextShot = mem.wake = mem.tempo = 0;
    mem.bait = false;
  }
  // Slowly learn which guard to break, without interpreting blockstun as a choice.
  if (d < 192 && e.canAct && !e.airborne) {
    mem.shell += ((blocking ? 1 : 0) - mem.shell) * 0.025;
    if (blocking) mem.low += ((low ? 1 : 0) - mem.low) * 0.045;
  }
  if (s.state === 'knockdown' || s.state === 'wakeup') {
    mem.wake = now + 7;
    mem.until = 0;
  }
  if (m && s.canCancel && m.connected === 'hit' && !s.airborne) {
    if (m.id === 'cross' && ready) return 'loom';
    if (['pin', 'hem', 'stitch', 'fold'].includes(m.id)) {
      if (ready && (s.meter >= 180 || e.hp <= 320 || d > 148 || urgent)) return 'loom';
      return 'cross';
    }
  }
  if (m && m.connected === 'block' && m.id === 'pin') mem.tempo = now + 18;
  if (!s.canAct) return 'idle';
  if (s.airborne) {
    if (s.airMoveUsed) return 'idle';
    const drop = s.y + 6 * s.vy - 13;
    return d < 109 && s.vy < 1 && drop < e.y + e.height - 12 ? 'dive' : 'idle';
  }

  const r = Math.random();
  const defend = info && info.guard === 'high' || e.airborne ? 'guard' : 'guard_low';
  if (now < mem.wake) {
    mem.wake = 0;
    if (d < 94 && !blocking && r < 0.37) return 'spire';
    return hold(defend, 8);
  }
  // Incoming projectiles are delayed too. Only commit if one is closing.
  for (const p of v.projectiles) {
    if (p.mine || Math.abs(p.vx) < 0.1) continue;
    const eta = (s.x - p.x) / p.vx - delay;
    if (eta < -3 || eta > 19 || p.y - p.h / 2 > s.height + 12) continue;
    const data = mem.book[p.moveId];
    if (eta > 9 && d > 215 && (urgent || r < 0.58)) return 'jump_forward';
    return hold(data && data.guard === 'high' ? 'guard' : 'guard_low', 6);
  }
  if (e.airborne && e.state !== 'launched') {
    const vy = e.vy - mem.gravity * delay;
    const y = e.y + delay * e.vy - mem.gravity * delay * (delay + 1) / 2;
    const gap = Math.abs(e.x + e.vx * delay - s.x);
    if (gap < 105 && vy <= 1 && y > 17 && y < 202) {
      if (gap < 84 && y > 39 && !e.invulnerable) return 'spire';
      return hold('guard', 5);
    }
  }
  if (em && info && d < (info.reach || 120) + 36) {
    const age = em.frame + delay;
    const left = em.total - age;
    if (age <= info.startup + info.active + 1) {
      if (info.kind === 'throw') return d < 102 ? 'pin' : 'back';
      if (info.guard === 'unblockable') return 'jump_back';
      if (age + 5 < info.startup && d < 95 && !info.invuln) return 'pin';
      return hold(defend, 4);
    }
    if (left >= 5 && d < 100) return 'pin';
    if (left >= 9 && d < 154) return 'stitch';
    if (left >= 10 && d < 198) return 'cross';
  }
  if (now < mem.until) return mem.intent;
  if (e.state === 'knockdown' || e.state === 'wakeup') {
    return hold(d > 90 ? 'forward' : 'guard_low', 5);
  }
  if (mem.bait) {
    mem.bait = false;
    if (d < 80 && blocking) return 'snare';
    if (d < 147) return d < 100 ? 'pin' : 'stitch';
  }
  if (d < 82 && (blocking || now < mem.tempo || mem.shell > 0.55)) {
    if (r < 0.49) return 'snare';
    if (r < 0.68 && !s.inCorner) {
      mem.bait = true;
      return hold('back', 7);
    }
  }
  if (d < 115) {
    if (blocking && low && r < 0.45) return 'fold';
    if (r < 0.31 && d < 99) return 'pin';
    if (r < 0.66) return 'hem';
    if (r < 0.77 && !s.inCorner && !urgent) return 'dash_back';
    if (r < 0.88) return 'stitch';
    return hold(r < 0.96 ? 'guard_low' : 'guard', 6);
  }
  if (d < 154) {
    if (blocking && mem.low > 0.62 && d < 129 && r < 0.52) return 'fold';
    if (r < 0.52) return 'stitch';
    if (r < 0.67 && !urgent && !s.inCorner) {
      mem.bait = true;
      return hold('back', 6);
    }
    return hold('forward', 7);
  }
  if (d < 205 && !blocking && r < 0.32) return 'cross';
  if (d > 255 && now >= mem.nextShot && !e.airborne && r < (urgent ? 0.2 : 0.53)) {
    mem.nextShot = now + 78;
    return 'shuttle';
  }
  if (d < 292 && r < 0.32) return 'jump_forward';
  if (d > 226 && (urgent || r < 0.6)) return 'dash_forward';
  return hold('forward', d > 300 ? 13 : 8);
}

// Puppet tracks: hip/neck/head, then elbow/fist and knee/foot on each side.
// Endpoints are in the same space as the boxes; the luminous shuttle extends the fist.
const stance = {
  t: [0, 57, 9, 101, 11, 117],
  f: [30, 85, 44, 104], b: [-8, 80, 12, 86],
  l: [24, 35, 31, 5], r: [-20, 34, -37, 5]
};
const crouch = {
  t: [-8, 26, 11, 58, 17, 73], f: [32, 45, 41, 65], b: [-9, 37, 11, 44],
  l: [23, 30, 38, 5], r: [1, 6, -31, 5]
};
const air = {
  t: [0, 57, 6, 99, 12, 114], f: [28, 89, 44, 102], b: [-18, 86, -36, 97],
  l: [31, 64, 21, 33], r: [-12, 28, -41, 40]
};
const recoil = {
  t: [-5, 53, -27, 89, -39, 101], f: [0, 82, 21, 69], b: [-51, 75, -67, 86],
  l: [19, 32, 37, 5], r: [-23, 33, -30, 5]
};
const coil = { t: [-13, 47, -18, 88, -14, 104], f: [-34, 69, -13, 68],
  b: [6, 82, 23, 98], l: [15, 31, 36, 5], r: [-36, 31, -40, 5] };
const drive = { t: [9, 43, 36, 75, 43, 91], f: [60, 71, 84, 68],
  b: [11, 66, -13, 70], l: [39, 32, 39, 5], r: [-19, 27, -48, 5] };
const press = { ...drive, b: [55, 59, 75, 65], f: [55, 88, 76, 81] };
const keys = {
  pin: [{ f: [7, 77, 18, 95], t: [-3, 55, 0, 98, 2, 115] },
    { t: [4, 54, 21, 94, 24, 111], f: [44, 85, 68, 81] }],
  hem: [{ ...crouch, l: [18, 39, 5, 11], f: [32, 55, 38, 77] },
    { t: [9, 24, -5, 61, -3, 78], f: [17, 51, 33, 66], b: [-26, 43, -35, 20],
      l: [42, 19, 75, 13], r: [-16, 6, -47, 5] }],
  stitch: [coil, { ...drive, f: [60, 75, 84, 73] }],
  fold: [{ t: [-7, 61, -15, 104, -12, 120], f: [7, 122, 4, 146], b: [-30, 126, -10, 143] },
    { ...drive, f: [57, 89, 75, 72], b: [51, 78, 69, 66] }],
  snare: [{ ...coil, f: [7, 83, 19, 64], b: [-28, 72, -7, 56] },
    { ...drive, f: [49, 96, 62, 79], b: [43, 53, 62, 59] }],
  dive: [{ ...air, l: [29, 74, 4, 57], f: [19, 120, 38, 133] },
    { ...air, t: [1, 53, -17, 93, -15, 109], f: [6, 84, 29, 88],
      l: [30, 37, 58, 19], r: [-22, 31, -52, 41] }],
  cross: [{ ...coil, f: [-37, 74, -49, 55], b: [4, 78, 24, 87] }, drive],
  spire: [{ ...crouch, f: [-10, 39, 3, 19], b: [28, 52, 34, 73] },
    { t: [4, 60, 13, 104, 13, 120], f: [33, 120, 44, 143],
      b: [-9, 89, -19, 67], l: [34, 74, 26, 42], r: [-4, 28, -25, 5] }],
  shuttle: [{ ...coil, b: [-41, 82, -25, 98], f: [-36, 67, -22, 56] }, press],
  loom: [{ ...coil, f: [2, 108, 21, 124], b: [-30, 67, -46, 52] }, press]
};

function blend(a, b, t) {
  const out = {};
  for (const k of ['t', 'f', 'b', 'l', 'r']) {
    out[k] = b[k] ? a[k].map((n, i) => n + (b[k][i] - n) * t) : a[k];
  }
  return out;
}
const unit = x => Math.min(1, Math.max(0, x));
const ease = x => x * x * (3 - 2 * x);
const hurt = st => ['hitstun', 'launched', 'thrown', 'knockdown', 'ko'].includes(st);
const guarding = st => ['guard', 'guard_low', 'blockstun'].includes(st);

function pose(v, m) {
  const st = v.state, t = v.stateFrame;
  if (m) {
    const base = m.id === 'hem' ? crouch : m.id === 'dive' ? air : stance;
    const [wind, hit] = keys[m.id];
    const a = m.frame - m.startup;
    if (a <= 0) return blend(base, wind, 1 - (1 - unit(m.frame / m.startup)) ** 3);
    let end = blend(base, hit, 1);
    if (m.id === 'loom' && a <= 20) {
      const beat = Math.sin((a - 1) * Math.PI / 4);
      end = blend(end, { f: [56, 94, 70, 110], b: [52, 49, 70, 39] }, 0.5 + beat * 0.5);
    }
    if (a <= m.active) return end;
    const u = unit((a - m.active) / m.recovery);
    if (m.id === 'snare' && m.connected === 'throw') {
      const toss = blend(stance, { ...coil, f: [3, 103, 23, 119], b: [-23, 114, -9, 134] }, 1);
      return u < 0.33 ? blend(end, toss, ease(u * 3)) : blend(toss, base, ease((u - 0.33) / 0.67));
    }
    return blend(end, base, ease(u));
  }
  if (hurt(st)) {
    const flinch = v.airborne ? { ...recoil, l: [22, 60, 48, 42], r: [-2, 24, -29, 11] } : recoil;
    return blend(stance, flinch, st === 'hitstun' ? 0.52 + 0.48 * unit(v.stun / Math.max(1, v.stunMax)) : 1);
  }
  if (guarding(st)) {
    const low = st === 'guard_low' || v.guard === 'low';
    const h = low ? 60 : 99;
    return blend(low ? crouch : stance, {
      f: [32, h - 14, 34, h + 12], b: [21, h - 18, 29, h + 4]
    }, 1);
  }
  if (st === 'win') return blend(stance, { t: [0, 62, 0, 106, 0, 123],
    f: [16, 126, 28, 147], b: [-22, 88, -4, 74] }, ease(unit(t / 18)));
  if (st === 'wakeup') return blend(crouch, stance, unit(t / 12));
  if (st === 'prejump' || st === 'land' || st === 'crouch') return crouch;
  if (v.airborne || st === 'air' || st === 'fall') return blend(air, {
    l: [27, 39, 42, 12], r: [-8, 27, -31, 9], b: [-19, 108, -36, 126]
  }, unit(-v.vy / 13));
  if (st === 'dash') return v.vx < 0 ? { ...coil, f: [4, 76, 29, 81] }
    : { ...drive, f: [12, 58, 25, 38], b: [12, 82, -12, 86] };
  if (st === 'walk_f' || st === 'walk_b') {
    const a = (st === 'walk_f' ? 1 : -1) * t * 0.24;
    const foot = (p, side) => {
      const x = 26 * Math.sin(p) + 9 * side, y = 5 + 13 * Math.max(0, Math.cos(p));
      return [x * 0.5 + 14, 32 + y * 0.4, x, y];
    };
    return { ...stance, l: foot(a, 1), r: foot(a + Math.PI, -1), f: [27, 83, 40, 100 - 5 * Math.sin(a)] };
  }
  return blend(stance, { t: [-2, 53, 6, 97, 8, 113], f: [27, 82, 40, 101] },
    0.5 + 0.5 * Math.sin(v.tick * 0.105));
}

function needle(g, x, y, tipX, tipY, width, color, alpha = 1) {
  const dx = tipX - x, dy = tipY - y, len = Math.max(1, Math.hypot(dx, dy));
  const nx = -dy * width / len, ny = dx * width / len;
  const u = x + 0.4 * dx, w = y + 0.4 * dy;
  g.poly(color, [x, y, u + nx, w + ny, tipX, tipY, u - nx, w - ny], alpha, ink, 1.5);
  g.line(pearl, 2.5, [x, y, u - nx * 0.5, w - ny * 0.5, tipX, tipY], alpha);
}

function rosette(g, x, y, r, angle, alpha) {
  for (let i = 0; i < 6; i++) {
    const a = angle + i * Math.PI / 3, u = r * Math.cos(a), w = r * Math.sin(a);
    g.oval(i % 2 ? gold : jade, x + u * 0.6, y + w * 0.6, r * 0.47, r * 0.24,
      a + 0.44, alpha, pearl, 1.2);
  }
  g.circle(ink, x, y, r * 0.3, alpha, jade, 2);
}

function effects(g, m, p) {
  const f = m.frame, a = f - m.startup, id = m.id;
  const fade = 1 - unit((a - m.active) / m.recovery);
  const [,, x, y] = p.f, [,, bx, by] = p.b;
  const color = id === 'spire' || id === 'loom' || id === 'fold' ? gold : jade;
  if (m.kind === 'special' || m.kind === 'super') {
    const power = unit(f / m.startup) * fade;
    g.glow(color, x, y, 32 + 6 * Math.sin(f), 0.68 * power);
    for (let i = 0; i < 3; i++) {
      const angle = f * 0.28 + i * 2.094;
      g.arc(color, 3, x, y, 14 + 10 * power, angle, angle + 1.1, 0.88 * power);
    }
    if (id === 'loom') rosette(g, x, y, 19 + 16 * power, f * 0.18, power);
    if (id === 'shuttle' && a <= 0) needle(g, x - 18, y + 16, x + 21, y + 18, 12, jade, power);
  }
  if (a <= 0) return;
  const trail = 1 - unit((a - m.active) / 6);
  if (id === 'snare') {
    g.curve(gold, 4, x, y, x + 33, y + 37, bx + 31, by - 36, bx, by, fade);
    g.oval(jade, (x + bx) / 2 - 9, (y + by) / 2, 18, 38, -0.3, 0.18 * fade, gold, 3);
  }
  if (trail <= 0) return;
  if (id === 'hem' || id === 'dive') {
    const [,, kx, ky] = p.l;
    needle(g, kx - 16, ky + 6, kx + 26, id === 'hem' ? ky : ky - 17, 10, jade, trail);
    g.curve(jade, 5, kx - 49, ky + 30, kx - 28, ky - 2, kx - 11, ky, kx + 16, ky, 0.6 * trail);
  } else if (id === 'fold') {
    g.curve(gold, 13, 2, 146, 56, 161, 96, 114, x + 10, y - 11, 0.55 * trail);
    needle(g, x - 2, y + 35, x + 17, y - 26, 23, gold, trail);
  } else if (id === 'pin' || id === 'stitch' || id === 'cross') {
    const rush = id === 'cross';
    if (rush) {
      for (let i = -1; i <= 1; i++) {
        const dy = i * 21;
        g.curve(jade, 5, -75 + f % 3 * 8, y + dy, 16, y + dy + 19, 83, y + dy, 154, y, trail * 0.76);
      }
    }
    needle(g, x - 9, y, x + (rush ? 76 : id === 'pin' ? 16 : 54), y, rush ? 19 : 10, jade, trail);
  } else if (id === 'spire') {
    g.curve(gold, 14, 9, 57, 77, 65, 94, 143, x, y + 30, 0.72 * trail);
    needle(g, x - 10, y - 30, x + 5, y + 37, 19, gold, trail);
  } else if (id === 'loom') {
    const finish = a > 20, reach = finish ? 278 : 206;
    g.glow(gold, 125, 78, finish ? 129 : 90, trail * 0.67);
    for (let i = 0; i < 6; i++) {
      const dy = 56 * Math.sin(i * Math.PI / 3 + a * 0.24);
      const bright = finish || i === Math.floor((a - 1) / 4);
      g.curve(i % 2 ? jade : gold, bright ? 12 : 4, 22, 78 + dy, 77, 78 - dy * 1.6,
        148, 78 + dy * 1.6, reach, 78 - dy, trail * (bright ? 0.95 : 0.6));
    }
    rosette(g, 131, 78, finish ? 61 : 46, f * 0.25, trail);
    if (finish) needle(g, 28, 78, reach, 78, 29, gold, trail);
  }
}

function draw(g, v) {
  const st = v.state, m = st === 'move' && v.move && keys[v.move.id] ? v.move : null;
  const p = pose(v, m), [hx, hy, sx, sy, x, y] = p.t;
  const beat = v.tick * 0.12, wave = 7 * Math.sin(beat);
  const bright = v.meter >= 100 || st === 'win';
  const wind = st === 'dash' || (m && m.id === 'cross') ? 30 : 0;
  const limb = (startX, startY, track, color) => {
    const points = [startX, startY, ...track];
    g.line(ink, 13, points);
    g.line(color, 8, points);
    g.line(ink, 4, [track[0], track[1], track[2], track[3]], 0.32);
  };
  // Twin selvages trail behind a porcelain mask and a six-loop bobbin.
  for (const i of [-1, 1]) {
    g.curve(i < 0 ? sea : jade, i < 0 ? 6 : 9, sx, sy, sx - 32, sy + wave,
      sx - 44, sy - 25 + i * 14, sx - 71 - wind, sy - 18 + i * 14 + wave, 0.92);
  }
  if (bright) g.glow(gold, x - 11, y + 3, 35, 0.55);
  rosette(g, x - 12, y + 3, bright ? 23 : 19, beat * 0.32, 0.96);
  limb(hx, hy, p.r, sea);
  limb(sx, sy, p.b, sea);
  g.circle(gold, p.b[2], p.b[3], 7, 1, ink, 2);
  limb(hx, hy, p.l, pearl);
  for (const leg of [p.r, p.l]) {
    const [,, fx, fy] = leg;
    g.line(ink, 11, [fx - 2, fy, fx + 9, fy]);
    g.line(jade, 5, [fx, fy, fx + 9, fy]);
  }
  g.line(ink, 20, [hx, hy, sx, sy]);
  g.line(deep, 14, [hx, hy, sx, sy]);
  g.line(jade, 4, [hx + 4, hy, sx + 4, sy]);
  g.line(gold, 6, [hx - 10, hy + 2, hx + 9, hy - 1]);
  g.line(jade, 9, [sx - 11, sy + 2, sx + 9, sy - 2]);
  g.circle(pearl, x, y, 13, 1, ink, 3);
  g.poly(ink, [x - 4, y + 6, x + 15, y + 4, x + 12, y - 5, x, y - 6]);
  g.line(hurt(st) ? gold : jade, 3.4, [x + 2, y + 1, x + 11, y + (hurt(st) ? -3 : 2)]);
  limb(sx, sy, p.f, pearl);
  const [,, handX, handY] = p.f;
  g.circle(ink, handX, handY, 9, 1, jade, 3);
  g.circle(gold, handX, handY, 4);
  if (guarding(st)) {
    const cy = handY - 13, flash = st === 'blockstun';
    g.poly(flash ? gold : jade, [36, cy + 31, 51, cy + 16, 51, cy - 18, 36, cy - 33,
      30, cy - 12, 30, cy + 14], flash ? 0.52 : 0.22, pearl, 2.5);
  }
  if (st === 'win') rosette(g, handX, handY + 21, 17, beat, 1);
  if (m) effects(g, m, p);
}

export default {
  meta: { name: 'GPT·织答', title: '六合穿梭拳师', colors: [jade, ink, pearl] },
  body: { width: 46, height: 131, crouchHeight: 87, walkSpeed: 3.5, backSpeed: 2.9,
    dashSpeed: 9, dashFrames: 15, backdashFrames: 19, jumpSpeed: 15, jumpForward: 4.3, gravity: 0.72 },
  moves,
  init(ctx) {
    const book = Object.create(null);
    for (const move of ctx.enemyMoves) book[move.id] = move;
    return { book, gravity: ctx.enemy.body.gravity || 0.72, round: -1, intent: 'idle',
      until: 0, shell: 0.25, low: 0.5, nextShot: 0, tempo: 0, wake: 0, bait: false };
  },
  think,
  draw,
  drawProjectile(g, p) {
    const a = p.age * 0.31;
    g.glow(jade, 0, 0, 41, 0.68);
    for (const i of [-1, 1]) {
      g.curve(i > 0 ? gold : jade, 4, -67, i * 12 * Math.sin(a), -41, i * 19,
        -25, -i * 17, 14, 0, 0.82);
    }
    needle(g, -27, 0, 27, 0, 15, jade);
    rosette(g, -5, 0, 10, a, 1);
  }
};
