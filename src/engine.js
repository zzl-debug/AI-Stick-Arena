'use strict';

// AI Stick Arena v3 · 街机格斗引擎
// 引擎固定"格斗语法"（状态机、帧数据、防御、投技、取消连段、浮空、气槽、反应延迟），
// 选手自由设计身体、招式表、打法与画面。坐标：地面 y=0，+y 向上，单位像素与帧（60 帧/秒）。

const FightEngine = (() => {
  const CFG = {
    stageHalf: 600,
    roundFrames: 60 * 60,
    roundsToWin: 2,
    maxRounds: 5,
    maxHp: 1500,
    meterMax: 200,
    superCost: 100,
    reactionDelay: 12,
    inputBuffer: 6,
    introFrames: 110,
    koFrames: 190,
    endFrames: 150,
    slowmoFrames: 75,
    superFreezeFrames: 50,
    juggleMax: 6,
    cancelGrace: 10,
    prejumpFrames: 4,
    landFrames: 4,
    knockdownFrames: 34,
    wakeupFrames: 18,
    throwHoldFrames: 24,
    techFrames: 16,
    whiffRecovery: 8,
    blockPush: 1.7,
    maxProjectiles: 3,
    startGap: 300,
    maxErrors: 180
  };

  const ACTIONABLE = new Set(['idle', 'walk_f', 'walk_b', 'crouch', 'guard', 'guard_low']);
  const NEUTRAL_FACING = new Set(['idle', 'walk_f', 'walk_b', 'crouch', 'guard', 'guard_low', 'land', 'wakeup', 'knockdown']);
  const MOVE_KINDS = ['normal', 'special', 'super', 'throw'];
  const GUARDS = ['mid', 'low', 'high', 'unblockable'];
  const FX_STYLES = ['strike', 'slash', 'energy', 'fire', 'lightning', 'wind', 'ice'];
  const BASIC_ACTIONS = new Set([
    'idle', 'forward', 'back', 'crouch', 'guard', 'guard_low', 'crouch_back',
    'jump', 'jump_forward', 'jump_back', 'dash_forward', 'dash_back'
  ]);
  const DEFAULT_COLORS = [['#58d6ff', '#1d3b5c', '#ffffff'], ['#ff6a7a', '#5c1d2b', '#ffffff']];

  const isNum = v => typeof v === 'number' && Number.isFinite(v);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const cn = (v, lo, hi, d) => clamp(isNum(v) ? v : d, lo, hi);
  const ci = (v, lo, hi, d) => Math.round(cn(v, lo, hi, d));
  const str = (v, d, n) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, n) : d);
  const colorOr = (v, d) => (typeof v === 'string' && /^(#[0-9a-fA-F]{3,8}|rgba?\([\d\s.,%]+\)|hsla?\([\d\s.,%deg]+\))$/.test(v.trim()) ? v.trim() : d);
  const r2 = v => Math.round(v * 100) / 100;
  const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);

  // ---------- 定义校验 ----------

  function normRange(r, lo, hi, d) {
    if (!Array.isArray(r) || r.length < 2 || !isNum(r[0]) || !isNum(r[1])) return d;
    const a = ci(r[0], lo, hi, lo), b = ci(r[1], lo, hi, hi);
    return [Math.min(a, b), Math.max(a, b)];
  }

  const ATTACK_KEYS = ['damage', 'hitstun', 'blockstun', 'guard', 'knockback', 'launch', 'knockdown', 'hitstop', 'chip'];

  function normBox(b, total, defFrames) {
    return {
      x: cn(b.x, -300, 500, 40), y: cn(b.y, -60, 400, 70),
      w: cn(b.w, 4, 700, 40), h: cn(b.h, 4, 400, 30),
      frames: normRange(b.frames, 1, total, defFrames),
      group: ci(b.group, 0, 31, 0),
      raw: ATTACK_KEYS.some(k => b[k] !== undefined) ? b : null
    };
  }

  function normAttack(a, kind, stance, fb = {}) {
    const damage = cn(a.damage, 0, 400, fb.damage ?? 40);
    const hitstun = ci(a.hitstun, 0, 90, fb.hitstun ?? Math.round(12 + damage / 8));
    return {
      damage,
      hitstun,
      blockstun: ci(a.blockstun, 0, 80, fb.blockstun ?? Math.round(hitstun * 0.7)),
      guard: GUARDS.includes(a.guard) ? a.guard : (fb.guard || (stance === 'air' ? 'high' : 'mid')),
      knockback: cn(a.knockback, -20, 30, fb.knockback ?? 5),
      launch: cn(a.launch, 0, 24, fb.launch ?? 0),
      knockdown: a.knockdown === undefined ? !!fb.knockdown : !!a.knockdown,
      hitstop: ci(a.hitstop, 0, 30, fb.hitstop ?? Math.round(5 + damage / 30)),
      chip: cn(a.chip, 0, 0.5, kind === 'special' ? 0.15 : kind === 'super' ? 0.25 : 0)
    };
  }

  // ---------- 招式预算：软上限，超出部分自动削弱并在 notes 里说明 ----------

  const BUDGET = {
    minStartup: { normal: 3, throw: 4, special: 4, super: 5 },
    damage: {
      normal: s => Math.min(100, 20 + s * 9),
      throw: () => 130,
      special: s => Math.min(180, 80 + s * 10),
      super: () => 400
    },
    reach: { normal: 170, throw: 90, special: 300, super: 420 },
    invuln: { normal: 0, throw: 0, special: 10, super: 20 },
    invulnRecovery: 18,
    blockAdv: 3
  };

  function moveDamage(m) {
    if (m.kind === 'throw') return m.damage;
    const groups = new Map();
    for (const hb of m.hitboxes) groups.set(hb.group, Math.max(groups.get(hb.group) || 0, (hb.atk || m).damage));
    let total = 0;
    for (const v of groups.values()) total += v;
    if (m.projectile) total += m.projectile.damage * m.projectile.hits;
    return Math.round(total);
  }

  function applyBudget(mv, notes) {
    const inv = BUDGET.invuln[mv.kind];
    if (mv.invuln) {
      if (!inv) { mv.invuln = null; notes.push('只有必杀技/超必杀可以带无敌，已移除'); }
      else if (mv.invuln[1] - mv.invuln[0] + 1 > inv) {
        mv.invuln = [mv.invuln[0], mv.invuln[0] + inv - 1];
        notes.push(`无敌帧最多 ${inv} 帧，已缩短为 ${mv.invuln[0]}~${mv.invuln[1]}`);
      }
      if (mv.invuln && mv.recovery < BUDGET.invulnRecovery) {
        notes.push(`带无敌的招收招至少 ${BUDGET.invulnRecovery} 帧（原 ${mv.recovery}）`);
        mv.recovery = BUDGET.invulnRecovery;
        mv.total = mv.startup + mv.active + mv.recovery;
      }
    }

    const cap = BUDGET.damage[mv.kind](mv.startup);
    const dmg = moveDamage(mv);
    if (dmg > cap) {
      const k = cap / dmg;
      const scale = a => { a.damage = Math.floor(a.damage * k); };
      scale(mv);
      for (const hb of mv.hitboxes) if (hb.atk) scale(hb.atk);
      if (mv.projectile) scale(mv.projectile);
      notes.push(`总伤害 ${dmg} 超过上限 ${cap}（${mv.kind}，起手 ${mv.startup} 帧），已按比例削弱`);
    }

    const reach = BUDGET.reach[mv.kind];
    let clipped = false;
    for (const hb of mv.hitboxes) {
      const right = hb.x + hb.w / 2;
      if (right <= reach) continue;
      const left = Math.min(hb.x - hb.w / 2, reach - 4);
      hb.w = reach - left; hb.x = (reach + left) / 2;
      clipped = true;
    }
    if (clipped) notes.push(`判定框最远只能到身前 ${reach} 像素，已截短`);

    if (mv.stance !== 'air' && mv.kind !== 'throw') {
      let capped = false;
      for (const hb of mv.hitboxes) {
        const a = hb.atk || mv;
        const limit = mv.total - hb.frames[1] + BUDGET.blockAdv;
        if (a.blockstun > limit) { a.blockstun = Math.max(0, limit); capped = true; }
      }
      if (capped) notes.push(`被防最多 +${BUDGET.blockAdv} 帧有利，防御硬直已下调`);
    }
  }

  function normMove(id, m) {
    if (!m || typeof m !== 'object') return null;
    const kind = MOVE_KINDS.includes(m.kind) ? m.kind : 'normal';
    const stance = ['stand', 'crouch', 'air'].includes(m.stance) ? m.stance : 'stand';
    const notes = [];
    const minStartup = BUDGET.minStartup[kind];
    const rawStartup = ci(m.startup, 1, 60, 5);
    if (rawStartup < minStartup) notes.push(`${kind} 起手至少 ${minStartup} 帧（原 ${rawStartup}）`);
    const startup = Math.max(minStartup, rawStartup);
    const active = ci(m.active, 1, 60, 3);
    const recovery = ci(m.recovery, 0, 90, 10);
    const total = startup + active + recovery;
    const activeRange = [startup + 1, startup + active];
    const atk = normAttack(m, kind, stance);
    const hitboxes = (Array.isArray(m.hitboxes) ? m.hitboxes : [])
      .filter(b => b && typeof b === 'object').slice(0, 16).map(b => normBox(b, total, activeRange));
    if (!hitboxes.length && !m.projectile) hitboxes.push(normBox({}, total, activeRange));
    for (const hb of hitboxes) {
      hb.atk = hb.raw ? normAttack(hb.raw, kind, stance, atk) : null;
      delete hb.raw;
    }
    const hurtboxes = (Array.isArray(m.hurtboxes) ? m.hurtboxes : [])
      .filter(b => b && typeof b === 'object').slice(0, 8).map(b => normBox(b, total, [1, total]));
    const motion = (Array.isArray(m.motion) ? m.motion : [])
      .filter(s => s && typeof s === 'object').slice(0, 16).map(s => ({
        frames: normRange(s.frames, 1, total, [1, total]),
        dx: cn(s.dx, -30, 30, 0),
        dy: isNum(s.dy) ? cn(s.dy, -30, 30, 0) : null
      }));
    let projectile = null;
    if (m.projectile && typeof m.projectile === 'object') {
      const p = m.projectile;
      projectile = {
        frame: ci(p.frame, 1, total, startup + 1),
        x: cn(p.x, -100, 300, 60), y: cn(p.y, 0, 300, 80),
        vx: cn(p.vx, -30, 30, 8), vy: cn(p.vy, -30, 30, 0), gravity: cn(p.gravity, -2, 2, 0),
        w: cn(p.w, 6, 300, 40), h: cn(p.h, 6, 300, 30),
        life: ci(p.life, 1, 300, 90), hits: ci(p.hits, 1, 8, 1), hitGap: ci(p.hitGap, 2, 30, 6),
        ...normAttack(p, kind, 'stand', { damage: atk.damage, hitstun: atk.hitstun, guard: 'mid' })
      };
    }
    const fx = m.fx && typeof m.fx === 'object' ? m.fx : {};
    const fling = m.fling && typeof m.fling === 'object' ? m.fling : {};
    const defaultCancel = kind === 'normal' ? ['special', 'super'] : kind === 'special' ? ['super'] : [];
    const cost = ci(m.cost, 0, CFG.meterMax, kind === 'super' ? CFG.superCost : 0);
    const mv = {
      id, name: str(m.name, id, 14), kind, stance, startup, active, recovery, total,
      ...atk,
      hitboxes, hurtboxes, motion, projectile,
      invuln: normRange(m.invuln, 1, total, null),
      cancel: Array.isArray(m.cancel) ? m.cancel.filter(s => typeof s === 'string').slice(0, 24) : defaultCancel,
      cost: kind === 'super' ? Math.max(CFG.superCost, cost) : cost,
      fx: {
        style: FX_STYLES.includes(fx.style) ? fx.style : (kind === 'normal' || kind === 'throw' ? 'strike' : 'energy'),
        color: colorOr(fx.color, null)
      },
      fling: { vx: cn(fling.vx, -20, 20, 7), vy: cn(fling.vy, 0, 24, 10) }
    };
    applyBudget(mv, notes);
    mv.notes = notes;
    return mv;
  }

  // 帧数据体检：命中/被防后的有利帧（正数 = 攻击方先能动）、总伤害、距离与预算调整说明。
  function moveReport(def) {
    return Object.values(def.moves).map(m => {
      const melee = m.kind !== 'throw' && m.hitboxes.length > 0;
      const last = m.hitboxes.reduce((f, hb) => Math.max(f, hb.frames[1]), 0);
      const lastAtk = melee ? (m.hitboxes.find(hb => hb.frames[1] === last).atk || m) : null;
      const ground = m.stance !== 'air';
      return {
        id: m.id, name: m.name, kind: m.kind, stance: m.stance,
        startup: m.startup, active: m.active, recovery: m.recovery, total: m.total,
        damage: moveDamage(m),
        onHit: melee && ground ? lastAtk.hitstun - (m.total - last) : null,
        onBlock: melee && ground ? lastAtk.blockstun - (m.total - last) : null,
        guard: m.kind === 'throw' ? 'throw' : m.guard,
        reach: m.hitboxes.length ? Math.round(Math.max(...m.hitboxes.map(b => b.x + b.w / 2))) : null,
        projectile: !!m.projectile,
        invuln: m.invuln, cost: m.cost,
        notes: m.notes
      };
    });
  }

  function normFighter(raw, slot) {
    const def = raw && typeof raw === 'object' ? raw : {};
    const meta = def.meta && typeof def.meta === 'object' ? def.meta : {};
    const dc = DEFAULT_COLORS[slot] || DEFAULT_COLORS[0];
    const colors = Array.isArray(meta.colors) ? meta.colors : [];
    const b = def.body && typeof def.body === 'object' ? def.body : {};
    const height = cn(b.height, 60, 220, 130);
    const body = {
      width: cn(b.width, 24, 140, 46),
      height,
      crouchHeight: cn(b.crouchHeight, 36, height, Math.round(height * 0.66)),
      walkSpeed: cn(b.walkSpeed, 1, 8, 3.4),
      backSpeed: cn(b.backSpeed, 1, 8, 2.8),
      dashSpeed: cn(b.dashSpeed, 3, 20, 9),
      dashFrames: ci(b.dashFrames, 6, 30, 16),
      backdashFrames: ci(b.backdashFrames, 6, 30, 20),
      jumpSpeed: cn(b.jumpSpeed, 8, 24, 15),
      jumpForward: cn(b.jumpForward, 0, 10, 4.2),
      gravity: cn(b.gravity, 0.3, 1.6, 0.72)
    };
    const moves = {};
    const src = def.moves && typeof def.moves === 'object' ? def.moves : {};
    for (const id of Object.keys(src).slice(0, 40)) {
      if (!/^[A-Za-z_][A-Za-z0-9_]{0,23}$/.test(id) || BASIC_ACTIONS.has(id)) continue;
      const m = normMove(id, src[id]);
      if (m) moves[id] = m;
    }
    return {
      meta: {
        name: str(meta.name, slot === 0 ? '一号选手' : '二号选手', 12),
        title: str(meta.title, '', 16),
        colors: [colorOr(colors[0], dc[0]), colorOr(colors[1], dc[1]), colorOr(colors[2], dc[2])]
      },
      body, moves
    };
  }

  function moveSummary(def) {
    return Object.values(def.moves).map(m => ({
      id: m.id, name: m.name, kind: m.kind, stance: m.stance,
      startup: m.startup, active: m.active, recovery: m.recovery, total: m.total,
      damage: m.damage, guard: m.guard, cost: m.cost,
      reach: m.hitboxes.length ? Math.round(Math.max(...m.hitboxes.map(b => b.x + b.w / 2))) : null,
      projectile: !!m.projectile, invuln: m.invuln
    }));
  }

  // ---------- 对局 ----------

  function createMatch(rawDefs, options = {}) {
    const cfg = { ...CFG, ...(options.cfg || {}) };
    const defs = [normFighter(rawDefs[0], 0), normFighter(rawDefs[1], 1)];
    const seed = options.seed >>> 0;

    let t = 0;
    let round = 1;
    let phase = 'intro';
    let phaseFrame = 0;
    let roundFrame = 0;
    let hitstop = 0;
    let superFreeze = 0;
    let superOwner = -1;
    let slowmo = 0;
    let roundResult = null;
    let result = null;
    let over = false;
    let events = [];
    let projectiles = [];
    let projSeq = 1;
    const frames = [];
    const pubHistory = [];
    const stats = [0, 1].map(() => ({
      damage: 0, hits: 0, maxCombo: 0, counters: 0, punishes: 0, throws: 0, techs: 0,
      blocks: 0, supers: 0, specials: 0, projectiles: 0, roundsWon: 0, errors: 0
    }));

    const P = [0, 1].map(i => ({
      i, def: defs[i], b: defs[i].body,
      x: 0, y: 0, vx: 0, vy: 0, facing: 1,
      state: 'idle', sf: 0, timer: 0,
      hp: cfg.maxHp, redHp: cfg.maxHp, redHold: 0, meter: 0, wins: 0,
      move: null, airMoveUsed: false, guardHold: null,
      combo: 0, comboDmg: 0, juggle: 0, juggleInvuln: false,
      slide: 0, slideSrc: -1, invuln: 0, buffer: null,
      thrownBy: -1, throwData: null, flash: 0, stunMax: 0,
      jumpDir: 0, dashDir: 0, errors: 0
    }));

    function resetRound() {
      for (const p of P) {
        p.x = p.i === 0 ? -cfg.startGap / 2 : cfg.startGap / 2;
        p.y = 0; p.vx = 0; p.vy = 0;
        p.facing = p.i === 0 ? 1 : -1;
        setState(p, 'idle');
        p.hp = cfg.maxHp; p.redHp = cfg.maxHp; p.redHold = 0;
        p.move = null; p.airMoveUsed = false; p.guardHold = null;
        p.combo = 0; p.comboDmg = 0; p.juggle = 0; p.juggleInvuln = false;
        p.slide = 0; p.invuln = 0; p.buffer = null; p.thrownBy = -1; p.flash = 0;
      }
      projectiles = [];
      hitstop = 0; superFreeze = 0; slowmo = 0; roundFrame = 0; roundResult = null;
      pubHistory.length = 0;
    }

    function emit(e) { events.push(e); }

    function setState(p, s, timer = 0) {
      p.state = s; p.sf = 0; p.timer = timer;
      if (s !== 'move') p.move = null;
    }

    function gainMeter(p, v) { p.meter = clamp(p.meter + v, 0, cfg.meterMax); }

    function phaseOf(mv) {
      const m = mv.m;
      if (mv.frame <= m.startup) return 'startup';
      if (mv.frame <= m.startup + m.active) return 'active';
      return 'recovery';
    }

    function whiffable(m) {
      return (m.kind === 'normal' || m.kind === 'special') && m.stance !== 'air' && !m.projectile && m.hitboxes.length > 0;
    }

    function moveTotal(mv) {
      return mv.m.total + Math.ceil(mv.whiff / 2);
    }

    function lastHitFrame(m) {
      let f = m.startup + m.active;
      for (const hb of m.hitboxes) f = Math.max(f, hb.frames[1]);
      return f;
    }

    function curHeight(p) {
      const s = p.state;
      if (s === 'crouch' || s === 'guard_low' || (s === 'blockstun' && p.guardHold === 'low')) return p.b.crouchHeight;
      if (s === 'move' && p.move.m.stance === 'crouch') return p.b.crouchHeight;
      if (s === 'knockdown' || s === 'ko') return Math.round(p.b.height * 0.3);
      if (s === 'launched' || s === 'thrown') return Math.round(p.b.height * 0.7);
      return p.b.height;
    }

    function boxWorld(p, b) {
      const cx = p.x + p.facing * b.x, cy = p.y + b.y;
      return [cx - b.w / 2, cy - b.h / 2, b.w, b.h];
    }

    function bodyBox(p) {
      return [p.x - p.b.width / 2, p.y, p.b.width, curHeight(p)];
    }

    const overlap = (a, b) => a[0] < b[0] + b[2] && b[0] < a[0] + a[2] && a[1] < b[1] + b[3] && b[1] < a[1] + a[3];

    function contactPoint(a, b) {
      const x0 = Math.max(a[0], b[0]), x1 = Math.min(a[0] + a[2], b[0] + b[2]);
      const y0 = Math.max(a[1], b[1]), y1 = Math.min(a[1] + a[3], b[1] + b[3]);
      return { x: r2((x0 + x1) / 2), y: r2((y0 + y1) / 2) };
    }

    function hurtBoxes(p) {
      const boxes = [bodyBox(p)];
      if (p.state === 'move') {
        const m = p.move.m, f = p.move.frame;
        for (const hb of m.hurtboxes) if (f >= hb.frames[0] && f <= hb.frames[1]) boxes.push(boxWorld(p, hb));
        if (m.kind !== 'throw') {
          // Extended limbs stay hittable through the first half of recovery: whiffs can be punished.
          const tail = Math.ceil(m.recovery / 2);
          for (const hb of m.hitboxes) {
            if (f >= hb.frames[0] && f <= hb.frames[1] + tail) {
              const w = boxWorld(p, hb);
              const shrink = w[2] * 0.15;
              boxes.push([w[0] + shrink, w[1] + w[3] * 0.1, w[2] - shrink * 2, w[3] * 0.8]);
            }
          }
        }
      }
      return boxes;
    }

    function activeHitboxes(p) {
      if (p.state !== 'move' || p.move.m.kind === 'throw' || p.move.hold > 0) return [];
      const mv = p.move, f = mv.frame, out = [];
      for (const hb of mv.m.hitboxes) {
        if (f >= hb.frames[0] && f <= hb.frames[1] && !mv.groups.has(hb.group)) out.push({ box: boxWorld(p, hb), group: hb.group, atk: hb.atk || mv.m });
      }
      return out;
    }

    function throwActive(p) {
      if (p.state !== 'move' || p.move.m.kind !== 'throw' || p.move.connected) return null;
      const m = p.move.m, f = p.move.frame;
      const hb = m.hitboxes.find(b => f >= b.frames[0] && f <= b.frames[1]);
      return hb ? boxWorld(p, hb) : null;
    }

    function isInvuln(p) {
      if (p.invuln > 0) return true;
      if (p.state === 'knockdown' || p.state === 'wakeup' || p.state === 'ko' || p.state === 'win' || p.state === 'thrown') return true;
      if (p.state === 'launched' && p.juggleInvuln) return true;
      if (p.state === 'move') {
        if (p.move.hold > 0) return true;
        const inv = p.move.m.invuln;
        if (inv && p.move.frame >= inv[0] && p.move.frame <= inv[1]) return true;
      }
      return false;
    }

    function throwable(p) {
      if (p.y > 0 || isInvuln(p)) return false;
      return ACTIONABLE.has(p.state) || p.state === 'dash' || p.state === 'land' || (p.state === 'move' && p.move.m.stance !== 'air');
    }

    function canBlock(def, guard, fromX) {
      if (guard === 'unblockable' || def.y > 0 || !def.guardHold) return false;
      if (!ACTIONABLE.has(def.state) && def.state !== 'blockstun') return false;
      if (Math.abs(fromX - def.x) > 4 && Math.sign(fromX - def.x) !== def.facing) return false;
      if (guard === 'low' && def.guardHold !== 'low') return false;
      if (guard === 'high' && def.guardHold !== 'high') return false;
      return true;
    }

    function faceOpponent(p) {
      const o = P[1 - p.i];
      if (Math.abs(o.x - p.x) > 2) p.facing = o.x > p.x ? 1 : -1;
    }

    // ---------- 输入 ----------

    function parseAction(p, raw) {
      let a = raw && typeof raw === 'object' ? raw.action : raw;
      if (typeof a !== 'string') return 'idle';
      a = a.slice(0, 32);
      return BASIC_ACTIONS.has(a) || own(p.def.moves, a) ? a : 'idle';
    }

    const isMoveId = (p, a) => own(p.def.moves, a);

    function startMove(p, id, viaCancel) {
      const m = p.def.moves[id];
      if (m.cost > p.meter) return false;
      const airborne = p.y > 0;
      if ((m.stance === 'air') !== airborne) return false;
      if (airborne && p.airMoveUsed && !viaCancel) return false;
      p.meter -= m.cost;
      if (!airborne) { faceOpponent(p); p.vx = 0; p.vy = 0; }
      else p.airMoveUsed = true;
      setState(p, 'move');
      p.move = { id, m, frame: 0, groups: new Set(), connected: null, hold: 0, whiff: 0 };
      p.buffer = null;
      if (m.kind === 'special') stats[p.i].specials++;
      emit({ type: 'move', owner: p.i, id, name: m.name, kind: m.kind, cancel: !!viaCancel });
      if (m.kind === 'super') {
        superFreeze = cfg.superFreezeFrames;
        superOwner = p.i;
        stats[p.i].supers++;
        emit({ type: 'super', owner: p.i, id, name: m.name, x: r2(p.x), y: r2(p.y + p.b.height * 0.6) });
      }
      return true;
    }

    function tryCancel(p, id) {
      const mv = p.move;
      if (!mv.connected || mv.connected === 'throw' || mv.hold > 0) return false;
      if (mv.frame < mv.m.startup + 1 || mv.frame > lastHitFrame(mv.m) + cfg.cancelGrace) return false;
      const n = p.def.moves[id];
      if (!(mv.m.cancel.includes(id) || mv.m.cancel.includes(n.kind))) return false;
      return startMove(p, id, true);
    }

    function applyInput(p, raw) {
      let a = parseAction(p, raw);
      p.guardHold = a === 'back' || a === 'guard' ? 'high' : a === 'guard_low' || a === 'crouch_back' ? 'low' : null;
      const commit = isMoveId(p, a) || a.startsWith('jump') || a.startsWith('dash');
      const s = p.state;

      if (s === 'move') {
        if (isMoveId(p, a) && tryCancel(p, a)) return;
        if (commit) p.buffer = { a, ttl: cfg.inputBuffer };
        return;
      }
      if (s === 'air') {
        const cand = isMoveId(p, a) ? a : p.buffer && isMoveId(p, p.buffer.a) ? p.buffer.a : null;
        if (cand && p.def.moves[cand].stance === 'air' && !p.airMoveUsed) startMove(p, cand, false);
        else if (commit) p.buffer = { a, ttl: cfg.inputBuffer };
        return;
      }
      if (!ACTIONABLE.has(s)) {
        if (commit) p.buffer = { a, ttl: cfg.inputBuffer };
        return;
      }
      if (!commit && p.buffer) a = p.buffer.a;
      p.buffer = null;

      if (isMoveId(p, a)) {
        if (startMove(p, a, false)) return;
        a = 'idle';
      }
      const go = (st, timer = 0) => { if (p.state !== st) setState(p, st, timer); };
      switch (a) {
        case 'forward': go('walk_f'); break;
        case 'back': go('walk_b'); break;
        case 'crouch': go('crouch'); break;
        case 'guard': go('guard'); break;
        case 'guard_low': case 'crouch_back': go('guard_low'); break;
        case 'jump': case 'jump_forward': case 'jump_back':
          p.jumpDir = a === 'jump' ? 0 : a === 'jump_forward' ? 1 : -1;
          setState(p, 'prejump');
          break;
        case 'dash_forward':
          p.dashDir = 1; setState(p, 'dash', p.b.dashFrames);
          emit({ type: 'dash', owner: p.i, dir: 1, x: r2(p.x) });
          break;
        case 'dash_back':
          p.dashDir = -1; setState(p, 'dash', p.b.backdashFrames); p.invuln = Math.max(p.invuln, 5);
          emit({ type: 'dash', owner: p.i, dir: -1, x: r2(p.x) });
          break;
        default: go('idle');
      }
    }

    // ---------- 推进 ----------

    function land(p, frames) {
      p.y = 0; p.vy = 0; p.vx = 0;
      setState(p, 'land', frames);
      emit({ type: 'land', owner: p.i, x: r2(p.x) });
    }

    function spawnProjectile(p, m) {
      if (projectiles.filter(q => q.owner === p.i).length >= cfg.maxProjectiles) return;
      const s = m.projectile;
      const q = {
        id: projSeq++, owner: p.i, moveId: p.move.id, name: m.name, kind: m.kind, fx: m.fx,
        x: p.x + p.facing * s.x, y: p.y + s.y, vx: s.vx * p.facing, vy: s.vy, gravity: s.gravity,
        w: s.w, h: s.h, life: s.life, age: 0, hits: s.hits, gap: 0, facing: p.facing, atk: s
      };
      projectiles.push(q);
      stats[p.i].projectiles++;
      emit({ type: 'projectile', owner: p.i, id: q.id, name: m.name, x: r2(q.x), y: r2(q.y) });
    }

    function advanceMove(p) {
      const mv = p.move, m = mv.m;
      if (mv.hold > 0) { mv.hold--; return; }
      const finish = () => setState(p, p.y > 0 ? 'fall' : 'idle');
      // A whiffed ground normal/special plays its recovery at half speed (cfg.whiffRecovery extra frames).
      if (mv.whiff > 0) {
        mv.whiff--;
        if (mv.frame >= m.total) { if (mv.whiff === 0) finish(); return; }
        if (mv.whiff % 2 === 1) return;
      }
      mv.frame++;
      const f = mv.frame;
      if (f === lastHitFrame(m) + 1 && !mv.connected && f < m.total && p.y <= 0 && whiffable(m)) {
        mv.whiff = cfg.whiffRecovery * 2;
        emit({ type: 'whiff', owner: p.i, id: mv.id, name: m.name, x: r2(p.x) });
      }
      let dyOverride = null;
      for (const s of m.motion) {
        if (f < s.frames[0] || f > s.frames[1]) continue;
        p.x += p.facing * s.dx;
        if (s.dy !== null) dyOverride = (dyOverride || 0) + s.dy;
      }
      if (dyOverride !== null) {
        p.y += dyOverride;
        p.vy = dyOverride * 0.6;
      } else if (p.y > 0 || p.vy > 0) {
        if (m.stance === 'air') p.x += p.vx;
        p.y += p.vy;
        p.vy -= p.b.gravity;
      }
      if (p.y <= 0 && (p.vy < 0 || (dyOverride !== null && dyOverride < 0))) {
        p.y = 0; p.vy = 0;
        if (m.stance === 'air') { land(p, cfg.landFrames + 2); return; }
      }
      if (p.y < 0) p.y = 0;
      if (m.projectile && f === m.projectile.frame) spawnProjectile(p, m);
      if (f >= m.total && mv.whiff === 0) finish();
    }

    function releaseThrow(att, def) {
      const m = def.throwData;
      def.thrownBy = -1;
      def.throwData = null;
      if (!m) { setState(def, 'idle'); return; }
      const dmg = Math.round(m.damage);
      def.hp = Math.max(0, def.hp - dmg);
      def.combo = 1; def.comboDmg = dmg;
      def.juggle = cfg.juggleMax - 1;
      setState(def, 'launched');
      def.vx = att.facing * m.fling.vx;
      def.vy = m.fling.vy;
      def.y = Math.max(def.y, 1);
      def.flash = 4;
      stats[att.i].damage += dmg;
      stats[att.i].hits++;
      gainMeter(att, dmg * 0.12 + 4);
      gainMeter(def, dmg * 0.05);
      hitstop = Math.max(hitstop, def.hp <= 0 ? 40 : 9);
      emit({
        type: 'hit', owner: att.i, target: def.i, x: r2(def.x), y: r2(def.y + def.b.height * 0.4),
        damage: dmg, combo: 1, comboDamage: dmg, counter: false, punish: false, throw: true,
        name: m.name, kind: 'throw', fx: m.fx, launch: true, ko: def.hp <= 0
      });
    }

    function advance(p) {
      p.sf++;
      if (p.flash > 0) p.flash--;
      if (p.invuln > 0) p.invuln--;
      if (p.buffer && --p.buffer.ttl <= 0) p.buffer = null;
      const b = p.b;
      switch (p.state) {
        case 'walk_f': p.x += p.facing * b.walkSpeed; break;
        case 'walk_b': p.x -= p.facing * b.backSpeed; break;
        case 'prejump':
          if (p.sf >= cfg.prejumpFrames) {
            setState(p, 'air');
            p.vy = b.jumpSpeed;
            p.vx = p.jumpDir * b.jumpForward * p.facing;
            p.y = 0.01;
            p.airMoveUsed = false;
            emit({ type: 'jump', owner: p.i, x: r2(p.x) });
          }
          break;
        case 'air': case 'fall':
          p.x += p.vx; p.y += p.vy; p.vy -= b.gravity;
          if (p.y <= 0) land(p, p.state === 'fall' ? cfg.landFrames * 2 : cfg.landFrames);
          break;
        case 'land': if (p.sf >= p.timer) setState(p, 'idle'); break;
        case 'dash': {
          const k = 1 - p.sf / p.timer;
          p.x += p.facing * p.dashDir * b.dashSpeed * (0.3 + 0.7 * k);
          if (p.sf >= p.timer) setState(p, 'idle');
          break;
        }
        case 'move': advanceMove(p); break;
        case 'hitstun':
          if (p.sf >= p.timer) setState(p, 'idle');
          break;
        case 'blockstun':
          if (p.sf >= p.timer) setState(p, p.guardHold === 'low' ? 'guard_low' : p.guardHold ? 'guard' : 'idle');
          break;
        case 'launched':
          p.x += p.vx; p.y += p.vy; p.vy -= b.gravity * 0.85;
          if (p.y <= 0 && p.vy < 0) {
            p.y = 0; p.vx = 0; p.vy = 0;
            p.juggle = 0; p.juggleInvuln = false;
            if (p.hp <= 0) setState(p, 'ko');
            else setState(p, 'knockdown', cfg.knockdownFrames);
            emit({ type: 'down', owner: p.i, x: r2(p.x) });
          }
          break;
        case 'knockdown': if (p.sf >= p.timer) setState(p, 'wakeup', cfg.wakeupFrames); break;
        case 'wakeup': if (p.sf >= p.timer) setState(p, 'idle'); break;
        case 'thrown': {
          const t2 = P[p.thrownBy];
          if (!t2) { setState(p, 'idle'); break; }
          const k = p.sf / Math.max(1, p.timer);
          p.x = t2.x + t2.facing * (t2.b.width / 2 + p.b.width / 2 - 6);
          p.y = 6 + Math.sin(k * Math.PI) * 34;
          if (p.sf >= p.timer) releaseThrow(t2, p);
          break;
        }
        case 'ko':
          if (p.y > 0) { p.x += p.vx; p.y += p.vy; p.vy -= b.gravity; if (p.y < 0) { p.y = 0; p.vx = 0; p.vy = 0; } }
          break;
        default: break;
      }
      if (p.slide && p.y <= 0) {
        p.x += p.slide;
        p.slide *= 0.8;
        if (Math.abs(p.slide) < 0.25) p.slide = 0;
      }
    }

    function separateAndClamp() {
      const [a, c] = P;
      const lim = p => cfg.stageHalf - p.b.width / 2;
      const prevX = P.map(p => p.x);
      for (const p of P) p.x = clamp(p.x, -lim(p), lim(p));
      // Pushback that runs into a wall is transferred to the attacker (corner pushback).
      for (const p of P) {
        const overflow = prevX[p.i] - p.x;
        if (overflow && p.slide && p.slideSrc >= 0) {
          const src = P[p.slideSrc];
          if (src.y <= 0 && src.state === 'move') src.x -= overflow * 0.85;
        }
      }
      if (a.state === 'thrown' || c.state === 'thrown') return;
      const ha = curHeight(a), hc = curHeight(c);
      if (!(a.y < c.y + hc && c.y < a.y + ha)) return;
      const minD = (a.b.width + c.b.width) / 2;
      const dx = c.x - a.x;
      if (Math.abs(dx) >= minD) return;
      const dir = dx !== 0 ? Math.sign(dx) : a.facing;
      const push = (minD - Math.abs(dx)) / 2;
      a.x -= dir * push; c.x += dir * push;
      for (const p of P) p.x = clamp(p.x, -lim(p), lim(p));
      const d2 = c.x - a.x;
      if (Math.abs(d2) < minD) {
        const need = minD - Math.abs(d2);
        if (Math.abs(a.x) >= lim(a) - 0.5) c.x += dir * need; else a.x -= dir * need;
        for (const p of P) p.x = clamp(p.x, -lim(p), lim(p));
      }
    }

    function updateFacing() {
      for (const p of P) if (NEUTRAL_FACING.has(p.state) && p.y <= 0) faceOpponent(p);
    }

    function advanceProjectiles() {
      for (const q of projectiles) {
        q.age++; q.x += q.vx; q.y += q.vy; q.vy -= q.gravity;
        if (q.gap > 0) q.gap--;
      }
      projectiles = projectiles.filter(q => q.age < q.life && q.hits > 0 &&
        Math.abs(q.x) < cfg.stageHalf + 120 && q.y + q.h / 2 > 0 && q.y < 900);
    }

    const projBox = q => [q.x - q.w / 2, q.y - q.h / 2, q.w, q.h];

    // ---------- 判定 ----------

    function applyStrike(s, pre) {
      const { att, def, atk } = s;
      const fromX = s.proj ? s.proj.x - Math.sign(s.proj.vx || s.proj.facing) * 40 : att.x;
      const dir = s.proj ? (Math.sign(s.proj.vx) || s.proj.facing) : (def.x >= att.x ? 1 : -1);
      const mv = s.mv;
      const kind = s.proj ? s.proj.kind : mv.m.kind;
      const name = s.proj ? s.proj.name : mv.m.name;
      const fx = s.proj ? s.proj.fx : mv.m.fx;
      if (mv) mv.groups.add(s.group);

      if (canBlock(def, atk.guard, fromX)) {
        if (mv && !mv.connected) mv.connected = 'block';
        const chip = Math.round(atk.damage * atk.chip);
        def.hp = Math.max(0, def.hp - chip);
        setState(def, 'blockstun', Math.max(1, atk.blockstun));
        def.stunMax = def.timer;
        def.slide = dir * Math.max(4, Math.abs(atk.knockback) * cfg.blockPush);
        def.slideSrc = s.proj ? -1 : att.i;
        gainMeter(att, atk.damage * 0.04 + 1);
        gainMeter(def, atk.damage * 0.06);
        hitstop = Math.max(hitstop, Math.max(3, Math.round(atk.hitstop * 0.7)));
        stats[def.i].blocks++;
        stats[att.i].damage += chip;
        emit({
          type: 'block', owner: att.i, target: def.i, x: s.pt.x, y: s.pt.y, damage: chip,
          name, kind, fx, guard: atk.guard, ko: def.hp <= 0
        });
        if (def.hp <= 0) { setState(def, 'launched'); def.vx = dir * 3; def.vy = 8; def.y = 1; hitstop = 40; }
        return;
      }

      const counter = pre.state === 'move' && pre.phase !== 'recovery';
      const punish = pre.state === 'move' && pre.phase === 'recovery';
      const inCombo = def.state === 'hitstun' || def.state === 'launched' || def.state === 'thrown';
      if (inCombo) def.combo++;
      else { def.combo = 1; def.comboDmg = 0; def.juggle = 0; def.juggleInvuln = false; }
      const n = def.combo;
      const scale = n <= 2 ? 1 : Math.max(0.3, 1 - 0.1 * (n - 2));
      const dmg = Math.max(1, Math.round(atk.damage * scale * (counter ? 1.2 : 1)));
      def.hp = Math.max(0, def.hp - dmg);
      def.comboDmg += dmg;
      if (mv && mv.connected !== 'hit') mv.connected = 'hit';
      const airborne = def.y > 0 || def.state === 'launched';
      const stunScale = Math.max(0.5, 1 - 0.035 * (n - 1));
      setState(def, 'hitstun');
      def.flash = 4;
      def.slideSrc = s.proj ? -1 : att.i;
      const ko = def.hp <= 0;
      if (airborne || atk.launch > 0 || atk.knockdown || ko) {
        setState(def, 'launched');
        def.juggle++;
        const decay = Math.max(0.55, 1 - 0.08 * (def.juggle - 1));
        let vy = atk.launch > 0 ? atk.launch : airborne ? 6.5 : atk.knockdown ? 5 : 0;
        if (ko) vy = Math.max(vy, 10);
        def.vy = Math.max(3, vy * decay);
        const kb = atk.knockback;
        def.vx = dir * (kb >= 0 ? 1 : -1) * Math.max(1.5, Math.abs(kb) * 0.45) * (ko ? 1.8 : 1);
        def.y = Math.max(def.y, 1);
        def.slide = 0;
        if (def.juggle > cfg.juggleMax) def.juggleInvuln = true;
      } else {
        def.timer = Math.max(1, Math.round(atk.hitstun * (counter ? 1.25 : 1) * stunScale));
        def.stunMax = def.timer;
        def.slide = dir * atk.knockback;
      }
      gainMeter(att, dmg * 0.1 + 2);
      gainMeter(def, dmg * 0.06);
      hitstop = Math.max(hitstop, ko ? 42 : atk.hitstop + (counter ? 4 : 0));
      const st = stats[att.i];
      st.damage += dmg; st.hits++;
      st.maxCombo = Math.max(st.maxCombo, n);
      if (counter) st.counters++;
      if (punish) st.punishes++;
      emit({
        type: 'hit', owner: att.i, target: def.i, x: s.pt.x, y: s.pt.y, damage: dmg,
        combo: n, comboDamage: def.comboDmg, counter, punish, throw: false,
        name, kind, fx, launch: def.state === 'launched', ko, projectile: !!s.proj
      });
    }

    function startThrow(att, def) {
      att.move.connected = 'throw';
      att.move.hold = cfg.throwHoldFrames;
      def.throwData = att.move.m;
      setState(def, 'thrown', cfg.throwHoldFrames);
      def.thrownBy = att.i;
      def.slide = 0;
      stats[att.i].throws++;
      emit({ type: 'throw', owner: att.i, target: def.i, x: r2((att.x + def.x) / 2), y: r2(att.b.height * 0.6), name: att.move.m.name });
    }

    function resolveHits() {
      const strikes = [];
      for (const p of P) {
        const d = P[1 - p.i];
        const hits = activeHitboxes(p);
        if (!hits.length || isInvuln(d)) continue;
        const hurts = hurtBoxes(d);
        for (const h of hits) {
          const hurt = hurts.find(hb => overlap(h.box, hb));
          if (hurt) { strikes.push({ att: p, def: d, atk: h.atk, group: h.group, mv: p.move, pt: contactPoint(h.box, hurt) }); break; }
        }
      }
      for (const a of projectiles) {
        if (a.owner !== 0 || a.hits <= 0) continue;
        for (const c of projectiles) {
          if (c.owner !== 1 || c.hits <= 0) continue;
          if (overlap(projBox(a), projBox(c))) {
            a.hits--; c.hits--;
            emit({ type: 'clash', x: r2((a.x + c.x) / 2), y: r2((a.y + c.y) / 2) });
          }
        }
      }
      for (const q of projectiles) {
        if (q.hits <= 0 || q.gap > 0) continue;
        const d = P[1 - q.owner];
        if (isInvuln(d)) continue;
        const pb = projBox(q);
        const hurt = hurtBoxes(d).find(hb => overlap(pb, hb));
        if (hurt) {
          strikes.push({ att: P[q.owner], def: d, atk: q.atk, proj: q, pt: contactPoint(pb, hurt) });
          q.hits--; q.gap = q.atk.hitGap;
        }
      }
      const byDef = [null, null];
      for (const s of strikes) if (!byDef[s.def.i]) byDef[s.def.i] = s;
      const pre = P.map(p => ({ state: p.state, phase: p.move ? phaseOf(p.move) : null }));
      for (const s of byDef) if (s) applyStrike(s, pre[s.def.i]);

      const tb = P.map(p => (byDef[p.i] ? null : throwActive(p)));
      if (tb[0] && tb[1] && overlap(tb[0], bodyBox(P[1])) && overlap(tb[1], bodyBox(P[0]))) {
        for (const p of P) {
          setState(p, 'blockstun', cfg.techFrames);
          p.stunMax = cfg.techFrames;
          p.slide = (p.x < P[1 - p.i].x ? -1 : 1) * 7;
          stats[p.i].techs++;
        }
        emit({ type: 'tech', x: r2((P[0].x + P[1].x) / 2), y: 80 });
        return;
      }
      for (const p of P) {
        const box = tb[p.i];
        const d = P[1 - p.i];
        if (!box || byDef[d.i] || p.state !== 'move') continue;
        if (throwable(d) && overlap(box, bodyBox(d))) startThrow(p, d);
      }
    }

    // ---------- 回合 ----------

    function updateRedHp() {
      for (const p of P) {
        const busy = p.state === 'hitstun' || p.state === 'launched' || p.state === 'thrown' || p.state === 'blockstun';
        if (busy) p.redHold = 0; else p.redHold++;
        if (p.redHp < p.hp) p.redHp = p.hp;
        if (p.redHold > 24 && p.redHp > p.hp) p.redHp = Math.max(p.hp, p.redHp - 9);
        if (!busy && p.state !== 'knockdown' && p.state !== 'wakeup') { p.combo = 0; }
      }
    }

    function checkRoundEnd() {
      const [a, c] = P;
      const ko = a.hp <= 0 || c.hp <= 0;
      const timeUp = roundFrame >= cfg.roundFrames;
      if (!ko && !timeUp) return;
      let winner;
      if (ko) winner = a.hp <= 0 && c.hp <= 0 ? -1 : a.hp <= 0 ? 1 : 0;
      else winner = a.hp === c.hp ? -1 : a.hp > c.hp ? 0 : 1;
      if (winner >= 0) { P[winner].wins++; stats[winner].roundsWon++; }
      roundResult = { winner, reason: ko ? (winner < 0 ? 'DOUBLE KO' : 'KO') : 'TIME' };
      phase = 'ko';
      phaseFrame = 0;
      slowmo = ko ? cfg.slowmoFrames : 0;
      for (const p of P) p.buffer = null;
      emit({ type: 'round_end', round, winner, reason: roundResult.reason });
    }

    function koPhase() {
      for (const p of P) {
        p.guardHold = null;
        if (ACTIONABLE.has(p.state) && p.state !== 'idle') setState(p, 'idle');
      }
      if (phaseFrame === 70 && roundResult.winner >= 0) {
        const w = P[roundResult.winner];
        if (w.y <= 0 && (ACTIONABLE.has(w.state) || w.state === 'land')) { faceOpponent(w); setState(w, 'win'); }
      }
      if (phaseFrame >= cfg.koFrames) {
        const decided = P.some(p => p.wins >= cfg.roundsToWin) || round >= cfg.maxRounds;
        if (decided) {
          const winner = P[0].wins === P[1].wins
            ? (P[0].hp === P[1].hp ? -1 : P[0].hp > P[1].hp ? 0 : 1)
            : P[0].wins > P[1].wins ? 0 : 1;
          result = { winner, wins: [P[0].wins, P[1].wins], rounds: round, frame: t };
          phase = 'end';
          phaseFrame = 0;
          if (winner >= 0) { const w = P[winner]; if (w.state !== 'win' && w.y <= 0 && w.state !== 'ko') setState(w, 'win'); }
          emit({ type: 'match_end', winner });
        } else {
          round++;
          resetRound();
          phase = 'intro';
          phaseFrame = 0;
          emit({ type: 'round_start', round });
        }
      }
    }

    function publicInfo(p) {
      return {
        x: r2(p.x), y: r2(p.y), vx: r2(p.vx), vy: r2(p.vy), facing: p.facing,
        state: p.state, stateFrame: p.sf, airborne: p.y > 0,
        hp: p.hp, maxHp: cfg.maxHp, meter: Math.round(p.meter), wins: p.wins,
        stun: p.state === 'hitstun' || p.state === 'blockstun' ? Math.max(0, p.timer - p.sf) : 0,
        guard: p.guardHold,
        invulnerable: isInvuln(p),
        height: curHeight(p), width: p.b.width,
        inCorner: Math.abs(p.x) > cfg.stageHalf - p.b.width / 2 - 70,
        move: p.move ? {
          id: p.move.id, name: p.move.m.name, kind: p.move.m.kind, frame: p.move.frame,
          phase: phaseOf(p.move), total: moveTotal(p.move), connected: p.move.connected, whiffed: p.move.whiff > 0
        } : null
      };
    }

    function publicProjectile(q) {
      return { id: q.id, owner: q.owner, moveId: q.moveId, x: r2(q.x), y: r2(q.y), vx: r2(q.vx), vy: r2(q.vy), w: q.w, h: q.h, age: q.age };
    }

    function recordPublic() {
      pubHistory.push({ p: P.map(publicInfo), q: projectiles.map(publicProjectile) });
      if (pubHistory.length > cfg.reactionDelay + 2) pubHistory.shift();
    }

    function snapshot() {
      frames.push({
        t, round, phase, pf: phaseFrame, rf: roundFrame,
        timer: Math.max(0, Math.ceil((cfg.roundFrames - roundFrame) / 60)),
        freeze: hitstop > 0 ? 'hit' : superFreeze > 0 ? 'super' : null,
        superOwner: superFreeze > 0 ? superOwner : -1,
        slowmo: slowmo > 0,
        roundWinner: roundResult ? roundResult.winner : null,
        roundReason: roundResult ? roundResult.reason : null,
        p: P.map(p => ({
          x: r2(p.x), y: r2(p.y), vx: r2(p.vx), vy: r2(p.vy), f: p.facing,
          st: p.state, sf: p.sf, hp: p.hp, red: Math.round(p.redHp), m: Math.round(p.meter), w: p.wins,
          mv: p.move ? { id: p.move.id, fr: p.move.frame, ph: phaseOf(p.move), c: p.move.connected, hold: p.move.hold > 0, wh: p.move.whiff > 0 } : null,
          stun: p.state === 'hitstun' || p.state === 'blockstun' ? Math.max(0, p.timer - p.sf) : 0,
          sm: p.stunMax, fl: p.flash, inv: isInvuln(p), g: p.guardHold,
          combo: p.combo, cd: p.comboDmg, h: curHeight(p), jg: p.juggle,
          hit: activeHitboxes(p).map(h => h.box.map(r2)).concat(throwActive(p) ? [throwActive(p).map(r2)] : []),
          hurt: hurtBoxes(p).map(b => b.map(r2))
        })),
        proj: projectiles.map(q => ({ id: q.id, o: q.owner, mv: q.moveId, x: r2(q.x), y: r2(q.y), vx: r2(q.vx), vy: r2(q.vy), w: q.w, h: q.h, age: q.age, f: q.facing })),
        ev: events
      });
    }

    // ---------- 对外接口 ----------

    function needsThink() {
      return !over && phase === 'fight' && hitstop === 0 && superFreeze === 0;
    }

    function buildView(i) {
      const me = P[i];
      const hist = pubHistory.length > cfg.reactionDelay ? pubHistory[pubHistory.length - 1 - cfg.reactionDelay] : pubHistory[0];
      const foe = hist ? hist.p[1 - i] : publicInfo(P[1 - i]);
      const foeProj = hist ? hist.q.filter(q => q.owner !== i) : [];
      const self = publicInfo(me);
      const mv = me.move;
      self.canAct = ACTIONABLE.has(me.state) || (me.state === 'air' && !me.airMoveUsed);
      self.canCancel = !!(mv && mv.connected && mv.connected !== 'throw' && mv.frame > mv.m.startup &&
        mv.frame <= lastHitFrame(mv.m) + cfg.cancelGrace);
      self.airMoveUsed = me.airMoveUsed;
      self.comboOnEnemy = P[1 - i].combo;
      return {
        tick: t, frame: roundFrame, round, timeLeft: cfg.roundFrames - roundFrame,
        stage: { left: -cfg.stageHalf, right: cfg.stageHalf },
        reactionDelay: cfg.reactionDelay,
        self, enemy: foe,
        distance: r2(Math.abs(foe.x - me.x)),
        projectiles: projectiles.filter(q => q.owner === i).map(publicProjectile).map(q => ({ ...q, mine: true }))
          .concat(foeProj.map(q => ({ ...q, mine: false })))
      };
    }

    function initContext(i) {
      return {
        player: i, seed, stage: { left: -cfg.stageHalf, right: cfg.stageHalf },
        reactionDelay: cfg.reactionDelay, maxHp: cfg.maxHp, meterMax: cfg.meterMax, superCost: cfg.superCost,
        myMoves: moveSummary(defs[i]), enemyMoves: moveSummary(defs[1 - i]),
        enemy: { name: defs[1 - i].meta.name, body: defs[1 - i].body }
      };
    }

    function step(actions = [null, null]) {
      if (over) return;
      t++;
      events = [];
      phaseFrame++;
      if (phase === 'intro') {
        if (phaseFrame >= cfg.introFrames) { phase = 'fight'; phaseFrame = 0; emit({ type: 'fight', round }); }
        recordPublic();
        snapshot();
        return;
      }
      if (phase === 'end') {
        for (const p of P) advance(p);
        if (phaseFrame >= cfg.endFrames) over = true;
        snapshot();
        return;
      }
      if (hitstop > 0) { hitstop--; snapshot(); return; }
      if (superFreeze > 0) { superFreeze--; snapshot(); return; }
      if (slowmo > 0) slowmo--;
      if (phase === 'fight') {
        roundFrame++;
        for (const p of P) {
          const a = actions[p.i];
          if (a === undefined) continue;
          applyInput(p, a);
        }
      } else {
        koPhase();
        if (phase !== 'ko') { snapshot(); return; }
      }
      for (const p of P) advance(p);
      separateAndClamp();
      updateFacing();
      advanceProjectiles();
      if (phase === 'fight') resolveHits();
      updateRedHp();
      if (phase === 'fight') checkRoundEnd();
      recordPublic();
      snapshot();
    }

    function recordError(i, msg) {
      P[i].errors++;
      stats[i].errors++;
      emit({ type: 'error', owner: i, message: String(msg || 'error').slice(0, 160) });
    }

    resetRound();
    emit({ type: 'round_start', round });
    snapshot();

    return {
      cfg, defs, seed, frames, stats,
      get tick() { return t; },
      get over() { return over; },
      get result() { return result; },
      get phase() { return phase; },
      needsThink, buildView, initContext, step, recordError,
      summary() {
        return {
          seed, frames: t, result,
          players: [0, 1].map(i => ({ name: defs[i].meta.name, wins: P[i].wins, ...stats[i] }))
        };
      }
    };
  }

  return { CFG, BUDGET, createMatch, normFighter, moveSummary, moveReport, BASIC_ACTIONS: [...BASIC_ACTIONS] };
})();

if (typeof module !== 'undefined') module.exports = FightEngine;
