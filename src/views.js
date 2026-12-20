'use strict';

// Builds the read-only view handed to a fighter's draw()/drawProjectile() from a recorded frame.
// draw() is pure: everything it may depend on is in this view, so any frame can be redrawn while scrubbing.

const ArenaViews = (() => {
  function drawView(frame, i, defs) {
    const p = frame.p[i], e = frame.p[1 - i];
    const def = defs[i];
    const m = p.mv ? def.moves[p.mv.id] : null;
    let phase = frame.phase;
    if (phase === 'ko' || phase === 'end') {
      phase = frame.roundWinner === i ? 'win' : frame.roundWinner === 1 - i ? 'lose' : 'draw';
    }
    return {
      tick: frame.t,
      round: frame.round,
      phase,
      frozen: frame.freeze,
      state: p.st,
      stateFrame: p.sf,
      airborne: p.y > 0,
      vx: p.vx * p.f,
      vy: p.vy,
      hp: p.hp,
      meter: p.m,
      stun: p.stun,
      stunMax: p.sm,
      guard: p.g,
      invulnerable: p.inv,
      height: p.h,
      move: m ? {
        id: m.id, name: m.name, kind: m.kind,
        frame: p.mv.fr, phase: p.mv.ph,
        startup: m.startup, active: m.active, recovery: m.recovery, total: m.total,
        progress: Math.min(1, p.mv.fr / m.total),
        connected: p.mv.c
      } : null,
      enemy: { dx: (e.x - p.x) * p.f, dy: e.y - p.y, state: e.st }
    };
  }

  function projViews(frame, i) {
    return frame.proj.filter(q => q.o === i).map(q => ({
      id: q.id, moveId: q.mv, age: q.age, vx: q.vx * q.f, vy: q.vy, w: q.w, h: q.h
    }));
  }

  return { drawView, projViews };
})();

if (typeof module !== 'undefined') module.exports = ArenaViews;
