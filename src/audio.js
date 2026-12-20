'use strict';

// Synthesized arcade sound effects (WebAudio, no asset files). Driven by match events during playback.
const ArenaAudio = (() => {
  function create() {
    let ctx = null, master = null, noiseBuf = null;
    let enabled = true;

    function ensure() {
      if (ctx) return ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 4;
      master = ctx.createGain();
      master.gain.value = 0.55;
      master.connect(comp); comp.connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return ctx;
    }

    function unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume();
    }

    function envGain(t, peak, attack, decay) {
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      g.connect(master);
      return g;
    }

    function tone(t, { type = 'sine', f0, f1 = f0, dur = 0.15, gain = 0.3, attack = 0.004, pan = 0 }) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
      const g = envGain(t, gain, attack, dur);
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(); p.pan.value = pan; o.connect(p); p.connect(g);
      } else o.connect(g);
      o.start(t); o.stop(t + attack + dur + 0.05);
    }

    function noise(t, { filter = 'bandpass', f0 = 1200, f1 = f0, q = 1, dur = 0.12, gain = 0.3, attack = 0.002, pan = 0 }) {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = filter; f.Q.value = q;
      f.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), t + dur);
      const g = envGain(t, gain, attack, dur);
      s.connect(f);
      if (pan && ctx.createStereoPanner) {
        const p = ctx.createStereoPanner(); p.pan.value = pan; f.connect(p); p.connect(g);
      } else f.connect(g);
      s.start(t, Math.random() * 0.5); s.stop(t + attack + dur + 0.05);
    }

    const panOf = x => Math.max(-0.8, Math.min(0.8, (x || 0) / 600));

    const STYLE_SWOOSH = {
      strike: { f0: 900, f1: 2600, q: 0.8 },
      slash: { f0: 2200, f1: 7000, q: 2.5 },
      wind: { f0: 500, f1: 1800, q: 0.6 },
      energy: { f0: 600, f1: 3000, q: 3 },
      fire: { f0: 300, f1: 1400, q: 0.7 },
      lightning: { f0: 3000, f1: 9000, q: 4 },
      ice: { f0: 4000, f1: 2000, q: 6 }
    };

    const sounds = {
      move(e, t) {
        const st = (e.fx && e.fx.style) || 'strike';
        const sw = STYLE_SWOOSH[st] || STYLE_SWOOSH.strike;
        const big = e.kind === 'special' || e.kind === 'super';
        noise(t, { ...sw, dur: big ? 0.22 : 0.09, gain: big ? 0.16 : 0.09, pan: panOf(e.x) });
        if (big && (st === 'energy' || st === 'lightning' || st === 'ice')) tone(t, { type: 'triangle', f0: 380, f1: 1100, dur: 0.25, gain: 0.08 });
        if (big && st === 'fire') noise(t + 0.02, { filter: 'lowpass', f0: 700, f1: 200, dur: 0.35, gain: 0.14 });
      },
      hit(e, t) {
        const p = panOf(e.x);
        const k = Math.min(1, (e.damage || 30) / 120);
        if (e.throw) {
          noise(t, { filter: 'lowpass', f0: 500, f1: 80, dur: 0.3, gain: 0.5, pan: p });
          tone(t, { type: 'sine', f0: 110, f1: 40, dur: 0.35, gain: 0.55 });
          return;
        }
        const st = (e.fx && e.fx.style) || 'strike';
        tone(t, { type: 'sine', f0: 160 - k * 60, f1: 45, dur: 0.12 + k * 0.18, gain: 0.45 + k * 0.3 });
        noise(t, { filter: 'bandpass', f0: st === 'slash' ? 4200 : 1800 - k * 700, f1: 300, q: st === 'slash' ? 3 : 0.9, dur: 0.06 + k * 0.12, gain: 0.35 + k * 0.25, pan: p });
        if (st === 'lightning') noise(t, { filter: 'highpass', f0: 5000, dur: 0.18, gain: 0.18, pan: p });
        if (st === 'fire') noise(t, { filter: 'lowpass', f0: 900, f1: 150, dur: 0.3, gain: 0.2, pan: p });
        if (e.counter || e.punish) {
          tone(t + 0.01, { type: 'square', f0: 1320, dur: 0.12, gain: 0.08 });
          tone(t + 0.06, { type: 'square', f0: 1760, dur: 0.16, gain: 0.07 });
        }
        if (e.combo >= 3) tone(t, { type: 'triangle', f0: 600 + Math.min(12, e.combo) * 70, dur: 0.07, gain: 0.05 });
        if (e.ko) {
          tone(t, { type: 'sawtooth', f0: 90, f1: 30, dur: 1.2, gain: 0.35 });
          noise(t, { filter: 'lowpass', f0: 1200, f1: 60, dur: 1.4, gain: 0.5 });
        }
      },
      block(e, t) {
        const p = panOf(e.x);
        noise(t, { filter: 'bandpass', f0: 3200, q: 4, dur: 0.05, gain: 0.25, pan: p });
        tone(t, { type: 'triangle', f0: 880, f1: 660, dur: 0.08, gain: 0.1 });
      },
      throw(e, t) { noise(t, { filter: 'bandpass', f0: 400, f1: 1600, q: 0.7, dur: 0.18, gain: 0.18, pan: panOf(e.x) }); },
      tech(e, t) {
        tone(t, { type: 'square', f0: 1200, dur: 0.06, gain: 0.12 });
        tone(t + 0.04, { type: 'square', f0: 900, dur: 0.12, gain: 0.1 });
        noise(t, { filter: 'highpass', f0: 3000, dur: 0.1, gain: 0.15 });
      },
      clash(e, t) { tone(t, { type: 'sawtooth', f0: 1800, f1: 300, dur: 0.2, gain: 0.12 }); noise(t, { filter: 'highpass', f0: 4000, dur: 0.15, gain: 0.2 }); },
      projectile(e, t) { tone(t, { type: 'triangle', f0: 300, f1: 900, dur: 0.18, gain: 0.12, pan: panOf(e.x) }); },
      super(e, t) {
        noise(t, { filter: 'bandpass', f0: 200, f1: 6000, q: 1.5, dur: 0.6, gain: 0.25 });
        [262, 330, 392, 523].forEach((f, i) => tone(t + 0.05 + i * 0.05, { type: 'sawtooth', f0: f, dur: 0.6, gain: 0.06 }));
        tone(t, { type: 'sine', f0: 55, f1: 110, dur: 0.7, gain: 0.3 });
      },
      jump(e, t) { noise(t, { filter: 'lowpass', f0: 900, f1: 400, dur: 0.06, gain: 0.05, pan: panOf(e.x) }); },
      land(e, t) { noise(t, { filter: 'lowpass', f0: 300, dur: 0.05, gain: 0.08, pan: panOf(e.x) }); },
      dash(e, t) { noise(t, { filter: 'bandpass', f0: 700, f1: 2000, q: 0.8, dur: 0.12, gain: 0.07, pan: panOf(e.x) }); },
      down(e, t) { tone(t, { type: 'sine', f0: 90, f1: 35, dur: 0.25, gain: 0.4 }); noise(t, { filter: 'lowpass', f0: 400, f1: 80, dur: 0.25, gain: 0.25, pan: panOf(e.x) }); },
      round_start(e, t) { tone(t, { type: 'triangle', f0: 523, dur: 0.18, gain: 0.12 }); tone(t + 0.2, { type: 'triangle', f0: 659, dur: 0.25, gain: 0.12 }); },
      fight(e, t) {
        [392, 523, 659, 784].forEach(f => tone(t, { type: 'sawtooth', f0: f, dur: 0.5, gain: 0.05, attack: 0.01 }));
        noise(t, { filter: 'bandpass', f0: 800, f1: 4000, dur: 0.3, gain: 0.12 });
      },
      round_end(e, t) { tone(t, { type: 'sine', f0: 220, f1: 110, dur: 0.6, gain: 0.15 }); },
      match_end(e, t) {
        [523, 659, 784, 1047].forEach((f, i) => tone(t + i * 0.14, { type: 'square', f0: f, dur: i === 3 ? 0.6 : 0.16, gain: 0.07 }));
      }
    };

    // Plays the events of frames (from, to]; caps the burst so seeking does not explode.
    function playFrames(frames, from, to, defs) {
      if (!enabled || !ctx || ctx.state !== 'running' || to <= from) return;
      const start = Math.max(from + 1, to - 3);
      const t0 = ctx.currentTime + 0.01;
      let n = 0;
      for (let k = start; k <= to; k++) {
        const f = frames[k];
        if (!f) continue;
        for (let e of f.ev) {
          const fn = sounds[e.type];
          if (!fn || n >= 6) continue;
          if (e.type === 'move' && defs) {
            const m = defs[e.owner].moves[e.id];
            e = { ...e, fx: m && m.fx, x: f.p[e.owner].x };
          }
          fn(e, t0);
          n++;
        }
      }
    }

    return {
      unlock, playFrames,
      get enabled() { return enabled; },
      set enabled(v) { enabled = !!v; if (enabled) unlock(); }
    };
  }

  return { create };
})();
