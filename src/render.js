'use strict';

// v3 renderer: arcade stage, camera, fighters (AI-drawn bodies + engine readability layer), effects and HUD.

const ArenaRender = (() => {
  const W = 1280, H = 720, GY = 610;
  const TAU = Math.PI * 2;
  const FONT_EN = 'Impact, "Arial Black", "Segoe UI Black", sans-serif';
  const FONT_CN = '"Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const easeOutBack = t => { t = clamp(t, 0, 1); const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  function hexA(hex, a) {
    if (typeof hex !== 'string' || hex[0] !== '#') return hex;
    let h = hex.slice(1);
    if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h.slice(0, 6), 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // ---------- stage art ----------

  function makeRand(seed) {
    let s = seed;
    return () => ((s = (s * 16807) % 2147483647) / 2147483647);
  }

  function buildStage() {
    const sky = document.createElement('canvas');
    sky.width = W; sky.height = GY;
    let g = sky.getContext('2d');
    const grad = g.createLinearGradient(0, 0, 0, GY);
    grad.addColorStop(0, '#0d0a26');
    grad.addColorStop(0.35, '#2a1352');
    grad.addColorStop(0.62, '#7a2a6e');
    grad.addColorStop(0.82, '#e0546a');
    grad.addColorStop(1, '#ffa35c');
    g.fillStyle = grad;
    g.fillRect(0, 0, W, GY);
    const rand = makeRand(4242);
    for (let i = 0; i < 160; i++) {
      const y = rand() * GY * 0.5;
      g.globalAlpha = (1 - y / (GY * 0.5)) * (0.3 + rand() * 0.7);
      g.fillStyle = '#fff6e8';
      g.fillRect(rand() * W, y, rand() < 0.1 ? 2 : 1, rand() < 0.1 ? 2 : 1);
    }
    g.globalAlpha = 1;
    // Retro striped sun.
    const sunX = W / 2, sunY = GY - 120, sunR = 170;
    const halo = g.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, sunR * 2.4);
    halo.addColorStop(0, 'rgba(255,190,120,0.55)');
    halo.addColorStop(1, 'rgba(255,120,120,0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, W, GY);
    g.save();
    g.beginPath(); g.arc(sunX, sunY, sunR, 0, TAU); g.clip();
    const sg = g.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
    sg.addColorStop(0, '#fff1a8');
    sg.addColorStop(0.5, '#ffb267');
    sg.addColorStop(1, '#ff5f7e');
    g.fillStyle = sg;
    g.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);
    g.globalCompositeOperation = 'destination-out';
    for (let k = 0; k < 9; k++) {
      const y = sunY + 10 + k * 18;
      g.fillRect(sunX - sunR, y, sunR * 2, 3 + k * 1.3);
    }
    g.restore();
    // Clouds bands.
    g.globalAlpha = 0.35;
    g.fillStyle = '#ff9fb0';
    for (let i = 0; i < 7; i++) {
      const y = 250 + i * 34 + rand() * 10;
      const x = rand() * W;
      g.beginPath(); g.ellipse(x, y, 140 + rand() * 160, 5 + rand() * 4, 0, 0, TAU); g.fill();
    }
    g.globalAlpha = 1;

    const far = document.createElement('canvas');
    far.width = 2200; far.height = GY;
    g = far.getContext('2d');
    g.fillStyle = '#4a1f5e';
    g.beginPath(); g.moveTo(0, GY);
    for (let x = 0; x <= far.width; x += 20) {
      const y = GY - 150 - Math.sin(x * 0.004) * 60 - Math.sin(x * 0.011 + 1.3) * 34 - Math.abs(Math.sin(x * 0.0023)) * 70;
      g.lineTo(x, y);
    }
    g.lineTo(far.width, GY); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,150,170,0.18)';
    g.fillRect(0, GY - 90, far.width, 90);

    const mid = document.createElement('canvas');
    mid.width = 2600; mid.height = GY;
    g = mid.getContext('2d');
    const r2 = makeRand(99);
    g.fillStyle = '#1c0f2e';
    let x = 0;
    while (x < mid.width) {
      const w = 50 + r2() * 90, h = 60 + r2() * 170;
      const pagoda = r2() < 0.22;
      g.fillStyle = '#1c0f2e';
      g.fillRect(x, GY - h, w, h);
      if (pagoda) {
        for (let k = 0; k < 3; k++) {
          const yy = GY - h - k * 26;
          g.beginPath();
          g.moveTo(x - 16 + k * 6, yy);
          g.quadraticCurveTo(x + w / 2, yy - 22, x + w + 16 - k * 6, yy);
          g.lineTo(x + w - 4 - k * 6, yy + 4);
          g.lineTo(x + 4 + k * 6, yy + 4);
          g.closePath(); g.fill();
          g.fillRect(x + 10 + k * 6, yy - 24, w - 20 - k * 12, 24);
        }
      }
      g.fillStyle = 'rgba(255,190,110,0.85)';
      for (let wy = GY - h + 14; wy < GY - 16; wy += 16) {
        for (let wx = x + 8; wx < x + w - 8; wx += 13) {
          if (r2() < 0.28) g.fillRect(wx, wy, 5, 7);
        }
      }
      x += w + 6 + r2() * 30;
    }
    // Lantern strings.
    for (let k = 0; k < 6; k++) {
      const x0 = k * 460 + 60, x1 = x0 + 380, yy = GY - 250 - (k % 2) * 30;
      g.strokeStyle = 'rgba(30,10,30,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x0, yy); g.quadraticCurveTo((x0 + x1) / 2, yy + 60, x1, yy); g.stroke();
      for (let i = 1; i < 8; i++) {
        const u = i / 8;
        const lx = x0 + (x1 - x0) * u, ly = yy + 4 * 60 * u * (1 - u) * 0.5 + 10;
        const lg = g.createRadialGradient(lx, ly, 1, lx, ly, 22);
        lg.addColorStop(0, 'rgba(255,170,90,0.9)');
        lg.addColorStop(1, 'rgba(255,90,90,0)');
        g.fillStyle = lg; g.fillRect(lx - 22, ly - 22, 44, 44);
        g.fillStyle = '#ff5a4a';
        g.beginPath(); g.ellipse(lx, ly, 7, 9, 0, 0, TAU); g.fill();
      }
    }
    return { sky, far, mid };
  }

  // ---------- draw command executor (fighter local space, +y up) ----------

  function execCmds(ctx, cmds, facing) {
    if (!Array.isArray(cmds) || !cmds.length) return;
    ctx.save();
    let depth = 0;
    for (const c of cmds) {
      if (!Array.isArray(c)) continue;
      try {
        switch (c[0]) {
          case 'S': ctx.save(); depth++; break;
          case 'R': if (depth > 0) { ctx.restore(); depth--; } break;
          case 'M': ctx.translate(c[1], c[2]); break;
          case 'Q': ctx.rotate(c[1]); break;
          case 'K': ctx.scale(c[1], c[2]); break;
          case 'L': {
            const [, color, width, pts, alpha = 1] = c;
            if (!Array.isArray(pts) || pts.length < 4) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
            for (let i = 2; i + 1 < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
            ctx.stroke();
            break;
          }
          case 'P': {
            const [, color, pts, alpha = 1, sc, sw = 0] = c;
            if (!Array.isArray(pts) || pts.length < 6) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.beginPath(); ctx.moveTo(pts[0], pts[1]);
            for (let i = 2; i + 1 < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
            ctx.closePath();
            if (color) { ctx.fillStyle = color; ctx.fill(); }
            if (sc && sw > 0) { ctx.strokeStyle = sc; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.stroke(); }
            break;
          }
          case 'B': {
            const [, color, width, x1, y1, cx1, cy1, cx2, cy2, x2, y2, alpha = 1] = c;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.moveTo(x1, y1); ctx.bezierCurveTo(cx1, cy1, cx2, cy2, x2, y2); ctx.stroke();
            break;
          }
          case 'C': {
            const [, color, x, y, r, alpha = 1, sc, sw = 0] = c;
            if (!(r > 0)) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.beginPath(); ctx.arc(x, y, r, 0, TAU);
            if (color) { ctx.fillStyle = color; ctx.fill(); }
            if (sc && sw > 0) { ctx.strokeStyle = sc; ctx.lineWidth = sw; ctx.stroke(); }
            break;
          }
          case 'O': {
            const [, color, x, y, rx, ry, ang = 0, alpha = 1, sc, sw = 0] = c;
            if (!(rx > 0 && ry > 0)) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.beginPath(); ctx.ellipse(x, y, rx, ry, ang, 0, TAU);
            if (color) { ctx.fillStyle = color; ctx.fill(); }
            if (sc && sw > 0) { ctx.strokeStyle = sc; ctx.lineWidth = sw; ctx.stroke(); }
            break;
          }
          case 'A': {
            const [, color, width, x, y, r, a0, a1, alpha = 1] = c;
            if (!(r > 0)) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
            ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke();
            break;
          }
          case 'G': {
            const [, color, x, y, r, alpha = 0.5] = c;
            if (!(r > 0)) break;
            ctx.globalAlpha = clamp(alpha, 0, 1);
            const gr = ctx.createRadialGradient(x, y, 0, x, y, r);
            gr.addColorStop(0, color);
            gr.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gr;
            ctx.fillRect(x - r, y - r, r * 2, r * 2);
            break;
          }
          case 'T': {
            const [, s, x, y, size = 14, color = '#fff', alpha = 1] = c;
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(facing, -1);
            ctx.globalAlpha = clamp(alpha, 0, 1);
            ctx.fillStyle = color;
            ctx.font = `700 ${clamp(size, 6, 64)}px ${FONT_CN}`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'alphabetic';
            ctx.fillText(String(s), 0, 0);
            ctx.restore();
            break;
          }
          default: break;
        }
      } catch {}
    }
    while (depth-- > 0) ctx.restore();
    ctx.restore();
  }

  // ---------- helpers ----------

  function outlinedText(ctx, text, x, y, opt = {}) {
    const size = opt.size || 32;
    ctx.save();
    ctx.translate(x, y);
    if (opt.skew) ctx.transform(1, 0, opt.skew, 1, 0, 0);
    if (opt.scale) ctx.scale(opt.scale, opt.scale);
    ctx.globalAlpha = opt.alpha ?? 1;
    ctx.font = `${opt.italic ? 'italic ' : ''}${opt.weight || 900} ${size}px ${opt.font || FONT_EN}`;
    ctx.textAlign = opt.align || 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    if (opt.shadow) { ctx.shadowColor = opt.shadow; ctx.shadowBlur = opt.shadowBlur || 18; }
    ctx.lineWidth = opt.stroke ?? Math.max(3, size * 0.16);
    ctx.strokeStyle = opt.strokeColor || '#140a1e';
    ctx.strokeText(text, 0, 0);
    ctx.shadowBlur = 0;
    if (opt.gradient) {
      const gr = ctx.createLinearGradient(0, -size / 2, 0, size / 2);
      opt.gradient.forEach((c, i) => gr.addColorStop(i / (opt.gradient.length - 1), c));
      ctx.fillStyle = gr;
    } else ctx.fillStyle = opt.color || '#fff';
    ctx.fillText(text, 0, 0);
    ctx.restore();
  }

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const stage = buildStage();

    function camera(frames, idx, cfg) {
      let sx = 0, sz = 0, n = 0;
      for (let k = Math.max(0, idx - 7); k <= idx; k++) {
        const f = frames[k];
        if (!f) continue;
        const a = f.p[0], b = f.p[1];
        const dist = Math.abs(a.x - b.x);
        const vis = clamp(dist + 460, 720, 1200);
        sz += W / vis;
        sx += (a.x + b.x) / 2;
        n++;
      }
      const zoom = sz / n;
      const half = W / 2 / zoom;
      const lim = cfg.stageHalf + 90;
      const cx = clamp(sx / n, -lim + half, lim - half);
      return { x: half >= lim ? 0 : cx, zoom };
    }

    function shake(frames, idx) {
      let mag = 0;
      for (let k = idx; k >= Math.max(0, idx - 14); k--) {
        const age = idx - k;
        for (const e of frames[k].ev) {
          let m = 0;
          if (e.type === 'hit') m = e.ko ? 16 : clamp(2 + e.damage / 14, 2, 10) + (e.counter ? 3 : 0);
          else if (e.type === 'block') m = 2;
          else if (e.type === 'super') m = 6;
          else if (e.type === 'down') m = 4;
          mag = Math.max(mag, m * (1 - age / 14));
        }
      }
      if (frames[idx].freeze === 'hit') mag = Math.max(mag, 2);
      if (mag < 0.3) return [0, 0];
      const t = frames[idx].t;
      return [Math.sin(t * 2.7) * mag, Math.cos(t * 3.9) * mag * 0.6];
    }

    function drawBackground(cam) {
      ctx.drawImage(stage.sky, 0, 0);
      const fz = 1 + (cam.zoom - 1) * 0.25;
      const mz = 1 + (cam.zoom - 1) * 0.55;
      const layer = (img, par, z) => {
        const w = img.width * z, h = img.height * z;
        const x = W / 2 - w / 2 - cam.x * par * cam.zoom;
        ctx.drawImage(img, x, GY - h, w, h);
      };
      layer(stage.far, 0.2, fz);
      layer(stage.mid, 0.5, mz);
      // Floor.
      const fl = ctx.createLinearGradient(0, GY, 0, H);
      fl.addColorStop(0, '#3a1c3e');
      fl.addColorStop(0.25, '#24112c');
      fl.addColorStop(1, '#0c0612');
      ctx.fillStyle = fl;
      ctx.fillRect(0, GY, W, H - GY);
      const refl = ctx.createRadialGradient(W / 2, GY + 6, 10, W / 2, GY + 6, 520);
      refl.addColorStop(0, 'rgba(255,170,110,0.32)');
      refl.addColorStop(1, 'rgba(255,120,140,0)');
      ctx.fillStyle = refl;
      ctx.fillRect(0, GY, W, H - GY);
      ctx.save();
      ctx.beginPath(); ctx.rect(0, GY, W, H - GY); ctx.clip();
      ctx.strokeStyle = 'rgba(255,140,190,0.16)';
      ctx.lineWidth = 1;
      const vpx = W / 2 - cam.x * cam.zoom * 0.2;
      for (let wx = -1200; wx <= 1200; wx += 80) {
        const x0 = W / 2 + (wx - cam.x) * cam.zoom;
        ctx.beginPath();
        ctx.moveTo(x0, GY);
        ctx.lineTo(vpx + (x0 - vpx) * 2.6, H);
        ctx.stroke();
      }
      for (let k = 1; k < 6; k++) {
        const y = GY + Math.pow(k / 6, 1.8) * (H - GY);
        ctx.globalAlpha = 0.5;
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
      }
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.fillStyle = 'rgba(255,200,230,0.55)';
      ctx.fillRect(0, GY - 1, W, 2);
    }

    // ---------- main render ----------

    function render(st) {
      const { frames, idx, defs, getDraw } = st;
      const frame = frames[idx];
      if (!frame) return;
      const cfg = st.cfg;
      const cam = camera(frames, idx, cfg);
      const [shx, shy] = st.noShake ? [0, 0] : shake(frames, idx);
      const S = cam.zoom;
      const sx = wx => W / 2 + (wx - cam.x) * S;
      const sy = wy => GY - wy * S;

      ctx.save();
      ctx.clearRect(0, 0, W, H);
      ctx.translate(shx, shy);
      drawBackground(cam);

      // Stage edges.
      for (const side of [-1, 1]) {
        const x = sx(side * cfg.stageHalf);
        if (x < -20 || x > W + 20) continue;
        const gr = ctx.createLinearGradient(x - side * 30, 0, x, 0);
        gr.addColorStop(0, 'rgba(255,90,160,0)');
        gr.addColorStop(1, 'rgba(255,120,190,0.35)');
        ctx.fillStyle = gr;
        ctx.fillRect(Math.min(x, x - side * 30), GY - 360, 30, 360);
        ctx.fillStyle = '#ff8cc6';
        ctx.fillRect(x - 2, GY - 360, 4, 360);
      }

      const superOn = frame.freeze === 'super';
      if (superOn) drawSuperBackdrop(frame, sx, sy);

      // Shadows.
      for (const p of frame.p) {
        const k = clamp(1 - p.y / 300, 0.3, 1);
        ctx.fillStyle = `rgba(0,0,0,${0.45 * k})`;
        ctx.beginPath(); ctx.ellipse(sx(p.x), GY + 4, 34 * S * k, 7 * S * k, 0, 0, TAU); ctx.fill();
      }

      // World-space layer: fighters + readability cues.
      const order = [0, 1];
      const busy = i => frame.p[i].st === 'move' ? 2 : frame.p[i].st === 'hitstun' || frame.p[i].st === 'launched' ? 0 : 1;
      order.sort((a, b) => busy(a) - busy(b));

      for (const i of order) drawMoveCue(frames, idx, i, defs, sx, sy, S, 'back');
      for (const i of order) {
        drawAfterimages(frames, idx, i, defs, getDraw, sx, sy, S);
        drawFighter(frame, i, defs, getDraw(idx), sx, sy, S, superOn);
      }
      for (const i of order) drawMoveCue(frames, idx, i, defs, sx, sy, S, 'front');
      drawProjectiles(frames, idx, defs, getDraw(idx), sx, sy, S);
      for (const i of order) drawStatusCue(frame, i, defs, sx, sy, S);
      drawEffects(frames, idx, defs, sx, sy, S);
      if (st.overlay) drawOverlay(frame, sx, sy, S);
      drawCallouts(frames, idx, defs, sx, sy, S);
      ctx.restore();

      drawHUD(frames, idx, defs, cfg);
      drawCombos(frames, idx, defs);
      drawBanners(frames, idx, defs);
      if (st.commentary !== false) drawCommentary(frames, idx, defs);
      drawFlash(frames, idx);
    }

    // ---------- commentary: one plain-language line explaining the latest key exchange ----------

    const LINE_FRAMES = 170;

    function explain(frames, k, e, defs) {
      const name = i => defs[i].meta.name;
      const color = i => defs[i].meta.colors[0];
      const prev = frames[k - 1] || frames[k];
      const moveName = (i, f = prev) => {
        const mv = f.p[i].mv;
        const m = mv && defs[i].moves[mv.id];
        return m ? `「${m.name}」` : '';
      };
      switch (e.type) {
        case 'hit': {
          const A = name(e.owner), B = name(e.target), c = color(e.owner);
          const before = prev.p[e.target];
          if (e.ko) return { tag: 'K.O.', color: '#ff4d6a', text: `${A} 用「${e.name}」击倒 ${B}`, pri: 5 };
          if (e.throw) {
            return before.st === 'guard' || before.st === 'guard_low' || before.st === 'blockstun'
              ? { tag: '投破防', color: '#9fd0ff', text: `${B} 一直防御，被 ${A} 的投技「${e.name}」抓住——投技无法防御`, pri: 4 }
              : { tag: '投', color: '#9fd0ff', text: `${A} 贴身用「${e.name}」抓住 ${B}`, pri: 3 };
          }
          if (e.combo >= 3) {
            let start = k;
            for (let j = k - 1; j >= Math.max(0, k - 400); j--) {
              const h = frames[j].ev.find(x => x.type === 'hit' && x.owner === e.owner);
              if (h && h.combo === 1) { start = j; break; }
            }
            const first = frames[start].ev.find(x => x.type === 'hit' && x.owner === e.owner);
            const how = first && first.punish ? '确反起手，' : first && first.counter ? '打康起手，' : '';
            return { tag: `${e.combo} 连击`, color: c, text: `${how}${A} 用取消把招式接成连段，累计 ${e.comboDamage} 伤害`, pri: 4 };
          }
          if (e.punish) return { tag: '确反', color: '#ffd23f', text: `${B} 的${moveName(e.target) || '招式'}收招有破绽，被 ${A} 抓住反击`, pri: 4 };
          if (e.counter) return { tag: '打康', color: '#ff9a3d', text: `${B} 出${moveName(e.target) || '招'}的前摇中被 ${A} 抢先打断，伤害 +20%`, pri: 4 };
          const atkMove = defs[e.owner].moves[(prev.p[e.owner].mv || {}).id];
          if (before.y > 20 && atkMove && atkMove.stance !== 'air' && frames[k].p[e.owner].y < 40)
            return { tag: '对空', color: c, text: `${B} 跳过来，被 ${A} 的「${e.name}」打下来`, pri: 3 };
          if (atkMove && atkMove.guard === 'low' && before.st === 'guard')
            return { tag: '下段', color: c, text: `${B} 站着防御，挡不住 ${A} 的下段「${e.name}」——要蹲防`, pri: 3 };
          if (atkMove && atkMove.guard === 'high' && before.st === 'guard_low')
            return { tag: '上段', color: c, text: `${B} 蹲着防御，挡不住 ${A} 的上段「${e.name}」——要站防`, pri: 3 };
          if (e.launch) return { tag: '浮空', color: c, text: `${A} 的「${e.name}」把 ${B} 打上天，可以继续追打`, pri: 2 };
          if (e.combo === 2) return { tag: '连段', color: c, text: `${A} 命中后立刻取消出下一招，${B} 来不及防`, pri: 2 };
          return null;
        }
        case 'block': {
          const A = name(e.owner), B = name(e.target);
          if (e.kind === 'special' || e.kind === 'super')
            return { tag: '防住', color: '#7fc8ff', text: `${B} 挡下 ${A} 的「${e.name}」，${A} 收招时可能被反打`, pri: 2 };
          return null;
        }
        case 'whiff': return { tag: '挥空', color: '#c9c3d9', text: `${name(e.owner)} 的「${e.name}」打空了，收招变慢，是反击的机会`, pri: 1 };
        case 'tech': return { tag: '拆投', color: '#9fd0ff', text: '双方同时出投，互相弹开', pri: 3 };
        case 'clash': return { tag: '相杀', color: '#ffffff', text: '两个飞行道具撞在一起，互相抵消', pri: 1 };
        case 'super': return { tag: '超必杀', color: color(e.owner), text: `${name(e.owner)} 消耗气槽发动「${e.name}」`, pri: 4 };
        case 'round_end':
          if (e.reason === 'TIME') return { tag: '时间到', color: '#ffd23f', text: e.winner >= 0 ? `剩余血量更多的 ${name(e.winner)} 拿下这一局` : '血量相同，平局', pri: 5 };
          return null;
        default: return null;
      }
    }

    function drawCommentary(frames, idx, defs) {
      // An important line holds the screen for a while; only equal or higher priority lines may replace it.
      let line = null, at = -1;
      for (let k = Math.max(1, idx - LINE_FRAMES); k <= idx; k++) {
        for (const e of frames[k].ev) {
          const l = explain(frames, k, e, defs);
          if (!l) continue;
          if (!line || l.pri >= line.pri || k - at > 40 + line.pri * 15) { line = l; at = k; }
        }
      }
      if (!line) return;
      const age = idx - at;
      const a = clamp(Math.min(0.6 + age / 8, (LINE_FRAMES - age) / 20), 0, 1);
      if (a <= 0) return;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.font = `900 17px ${FONT_CN}`;
      const tw = ctx.measureText(line.tag).width + 22;
      ctx.font = `600 17px ${FONT_CN}`;
      const bw = ctx.measureText(line.text).width + 28;
      const w = tw + bw, h = 38, x = (W - w) / 2, y = H - 64 + (1 - Math.min(1, age / 6)) * 8;
      ctx.fillStyle = 'rgba(10,5,22,0.78)';
      ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
      ctx.fillStyle = line.color;
      ctx.beginPath(); ctx.roundRect(x, y, tw, h, [10, 0, 0, 10]); ctx.fill();
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#12091f';
      ctx.font = `900 17px ${FONT_CN}`;
      ctx.fillText(line.tag, x + 11, y + h / 2 + 1);
      ctx.fillStyle = '#f4ecff';
      ctx.font = `600 17px ${FONT_CN}`;
      ctx.fillText(line.text, x + tw + 14, y + h / 2 + 1);
      ctx.restore();
    }

    // ---------- fighters ----------

    function fighterTransform(p, sx, sy, S, cfg) {
      ctx.translate(sx(p.x), sy(p.y));
      ctx.scale(S * p.f, -S);
      const h = p.h || 120;
      if ((p.st === 'hitstun' || p.st === 'blockstun') && p.fl > 0) ctx.translate(Math.sin(p.sf * 7 + p.x) * 3, 0);
      if (p.st === 'hitstun') {
        const k = p.sm ? p.stun / p.sm : 0;
        ctx.rotate(0.24 * Math.sqrt(k));
      } else if (p.st === 'launched') {
        ctx.translate(0, h * 0.45);
        ctx.rotate(clamp(0.5 + p.sf * 0.05, 0, 1.45));
        ctx.translate(0, -h * 0.45);
      } else if (p.st === 'knockdown' || (p.st === 'ko' && p.y <= 0)) {
        ctx.rotate(Math.PI / 2 * 0.96);
        ctx.translate(-8, 0);
      } else if (p.st === 'wakeup') {
        ctx.rotate(Math.PI / 2 * 0.96 * (1 - ease(p.sf / 18)));
      } else if (p.st === 'thrown') {
        ctx.translate(0, h * 0.5);
        ctx.rotate(p.sf * 0.22);
        ctx.translate(0, -h * 0.5);
      } else if (p.st === 'land' && p.sf < 4) {
        ctx.scale(1.08, 0.9);
      } else if (p.st === 'blockstun') {
        ctx.rotate(0.06);
      }
    }

    function drawFighter(frame, i, defs, draws, sx, sy, S, superOn) {
      const p = frame.p[i];
      const d = draws && draws[i];
      const color = defs[i].meta.colors[0];
      ctx.save();
      fighterTransform(p, sx, sy, S);
      let filter = 'none';
      if (p.fl > 0) filter = 'brightness(0) invert(1)';
      else if (p.st === 'hitstun' || p.st === 'launched' || p.st === 'thrown') filter = 'sepia(1) saturate(5) hue-rotate(-38deg) brightness(1.05)';
      else if (superOn && frame.superOwner !== i) filter = 'brightness(0.45)';
      if (superOn && frame.superOwner === i) filter = `brightness(1.25) drop-shadow(0 0 10px ${color})`;
      else if (p.inv && p.st !== 'knockdown' && p.st !== 'ko' && p.st !== 'win' && (frame.t % 6) < 3) filter = 'brightness(1.6)';
      if (frame.phase !== 'intro' && p.st === 'ko' && p.y <= 0) filter = 'grayscale(0.6) brightness(0.8)';
      ctx.filter = filter;
      if (d && d.body && d.body.length) execCmds(ctx, d.body, p.f);
      else drawFallbackBody(p, color);
      ctx.filter = 'none';
      ctx.restore();
    }

    function drawFallbackBody(p, color) {
      ctx.strokeStyle = color; ctx.lineWidth = 7; ctx.lineCap = 'round';
      const h = p.h || 120;
      ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(0, h * 0.45); ctx.lineTo(14, 0);
      ctx.moveTo(0, h * 0.45); ctx.lineTo(0, h * 0.82);
      ctx.moveTo(0, h * 0.78); ctx.lineTo(24, h * 0.7);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, h * 0.9, 12, 0, TAU); ctx.fillStyle = color; ctx.fill();
    }

    function drawAfterimages(frames, idx, i, defs, getDraw, sx, sy, S) {
      const p = frames[idx].p[i];
      const m = p.mv ? defs[i].moves[p.mv.id] : null;
      const fast = p.st === 'dash' || (m && (m.kind === 'super' || m.kind === 'special') && p.mv.ph !== 'recovery' && p.mv.fr > 2);
      if (!fast || frames[idx].freeze) return;
      const color = (m && m.fx.color) || defs[i].meta.colors[0];
      for (const k of [6, 4, 2]) {
        const f = frames[idx - k];
        const d = f && getDraw(idx - k, true);
        if (!d || !d[i]) continue;
        const q = f.p[i];
        if (Math.abs(q.x - p.x) < 6 && Math.abs(q.y - p.y) < 6) continue;
        ctx.save();
        fighterTransform(q, sx, sy, S);
        ctx.globalAlpha = 0.16 + (6 - k) * 0.04;
        ctx.filter = `brightness(0) invert(1) drop-shadow(0 0 6px ${color})`;
        execCmds(ctx, d[i].body, q.f);
        ctx.filter = 'none';
        ctx.restore();
      }
    }

    // Engine readability layer for moves: startup charge, active smear, recovery fade.
    function drawMoveCue(frames, idx, i, defs, sx, sy, S, layer) {
      const frame = frames[idx];
      const p = frame.p[i];
      if (p.st !== 'move' || !p.mv) return;
      const m = defs[i].moves[p.mv.id];
      if (!m) return;
      const color = m.fx.color || defs[i].meta.colors[0];
      const heavy = m.kind !== 'normal' || m.startup >= 9 || m.damage >= 80;
      if (p.mv.ph === 'startup' && layer === 'back') {
        const k = p.mv.fr / m.startup;
        let ax, ay;
        if (m.projectile) { ax = p.x + p.f * m.projectile.x; ay = p.y + m.projectile.y; }
        else if (m.hitboxes.length) { const hb = m.hitboxes[0]; ax = p.x + p.f * Math.min(hb.x, 60); ay = p.y + hb.y; }
        else { ax = p.x; ay = p.y + 80; }
        const X = sx(ax), Y = sy(ay);
        const n = heavy ? 10 : 5;
        const R = (heavy ? 70 : 36) * (1 - ease(k)) + 6;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, (heavy ? 46 : 22) * S);
        gr.addColorStop(0, hexA(color, 0.25 + 0.55 * k));
        gr.addColorStop(1, hexA(color, 0));
        ctx.fillStyle = gr;
        ctx.fillRect(X - 60 * S, Y - 60 * S, 120 * S, 120 * S);
        ctx.fillStyle = hexA(color, 0.9);
        for (let a = 0; a < n; a++) {
          const ang = a / n * TAU + frame.t * 0.12;
          ctx.beginPath();
          ctx.arc(X + Math.cos(ang) * R * S, Y + Math.sin(ang) * R * S, (heavy ? 3.2 : 2.2) * S, 0, TAU);
          ctx.fill();
        }
        if (heavy) {
          ctx.strokeStyle = hexA(color, 0.5 + 0.4 * k);
          ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(X, Y, R * S * 0.8 + 4, 0, TAU); ctx.stroke();
        }
        ctx.restore();
        // Body rim light during wind-up, so the commitment is visible.
        if (heavy && k > 0.3) {
          ctx.save();
          ctx.globalAlpha = 0.35 * k;
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.ellipse(sx(p.x), sy(p.y + p.h / 2), 38 * S, p.h * 0.6 * S, 0, 0, TAU);
          ctx.globalCompositeOperation = 'lighter';
          const rg = ctx.createRadialGradient(sx(p.x), sy(p.y + p.h / 2), 5, sx(p.x), sy(p.y + p.h / 2), p.h * 0.6 * S);
          rg.addColorStop(0, hexA(color, 0));
          rg.addColorStop(1, hexA(color, 0.6));
          ctx.fillStyle = rg;
          ctx.fill();
          ctx.restore();
        }
        return;
      }
      if (layer !== 'front') return;
      // Active smear, plus a short fading tail into recovery.
      let boxes = p.hit, fade = 1;
      if (!boxes.length || p.mv.ph === 'recovery') {
        fade = 0;
        for (let k = 1; k <= 8; k++) {
          const f = frames[idx - k];
          if (!f) break;
          const q = f.p[i];
          if (!q.mv || q.mv.id !== p.mv.id) break;
          if (q.hit.length) { boxes = q.hit; fade = 1 - k / 9; break; }
        }
        if (!fade) return;
      }
      if (m.kind === 'throw') {
        if (p.mv.c === 'throw') return;
        boxes.forEach(b => {
          ctx.save();
          ctx.strokeStyle = hexA('#d78bff', 0.8 * fade);
          ctx.lineWidth = 3;
          const X = sx(b[0] + b[2] / 2), Y = sy(b[1] + b[3] / 2);
          ctx.beginPath(); ctx.arc(X, Y, 26 * S, 0, TAU); ctx.stroke();
          ctx.restore();
        });
        return;
      }
      const t = frame.t;
      for (const b of boxes) smear(m.fx.style, color, b, p, fade, sx, sy, S, t, m);
    }

    function smear(style, color, b, p, fade, sx, sy, S, t, m) {
      const cx = b[0] + b[2] / 2, cy = b[1] + b[3] / 2;
      const X = sx(cx), Y = sy(cy);
      const rw = b[2] / 2 * S, rh = b[3] / 2 * S;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = fade;
      if (style === 'slash') {
        const ox = sx(p.x), oy = sy(p.y + p.h * 0.62);
        const reach = Math.hypot(X - ox, Y - oy) + Math.max(rw, rh) * 0.7;
        const dir = p.f;
        const a0 = dir > 0 ? -1.25 : Math.PI + 1.25, a1 = dir > 0 ? 0.95 : Math.PI - 0.95;
        for (let k = 0; k < 4; k++) {
          ctx.strokeStyle = k === 0 ? 'rgba(255,255,255,0.95)' : hexA(color, 0.55 - k * 0.12);
          ctx.lineWidth = (k === 0 ? 5 : 10 + k * 7) * S;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(ox, oy, reach - k * 5 * S, Math.min(a0, a1), Math.max(a0, a1));
          ctx.stroke();
        }
      } else if (style === 'strike') {
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, Math.max(rw, rh) * 1.6);
        gr.addColorStop(0, 'rgba(255,255,255,0.95)');
        gr.addColorStop(0.35, hexA(color, 0.7));
        gr.addColorStop(1, hexA(color, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.ellipse(X, Y, rw * 1.5, rh * 1.1, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = hexA(color, 0.8);
        ctx.lineWidth = 2.5;
        for (let k = 0; k < 3; k++) {
          const yy = Y + (k - 1) * rh * 0.7;
          ctx.beginPath();
          ctx.moveTo(X - p.f * rw * 0.6, yy);
          ctx.lineTo(X - p.f * (rw * 0.6 + 40 * S), yy);
          ctx.stroke();
        }
      } else {
        const R = Math.max(rw, rh) * 1.25;
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, R * 1.4);
        gr.addColorStop(0, 'rgba(255,255,255,0.9)');
        gr.addColorStop(0.3, hexA(color, 0.75));
        gr.addColorStop(1, hexA(color, 0));
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.ellipse(X, Y, rw * 1.4, rh * 1.4, 0, 0, TAU); ctx.fill();
        ctx.strokeStyle = hexA(color, 0.9);
        ctx.lineWidth = 2.5;
        if (style === 'lightning') {
          for (let k = 0; k < 4; k++) {
            ctx.beginPath();
            let x = X, y = Y;
            ctx.moveTo(x, y);
            for (let s = 0; s < 5; s++) {
              const a = (k / 4) * TAU + Math.sin(t * 1.7 + s + k) * 0.9;
              x += Math.cos(a) * R * 0.3; y += Math.sin(a) * R * 0.3;
              ctx.lineTo(x, y);
            }
            ctx.stroke();
          }
        } else if (style === 'wind') {
          for (let k = 0; k < 3; k++) {
            ctx.beginPath();
            ctx.ellipse(X, Y, rw * (0.6 + k * 0.3), rh * (0.3 + k * 0.15), 0, t * 0.4 + k, t * 0.4 + k + 3.6);
            ctx.stroke();
          }
        } else {
          for (let k = 0; k < 12; k++) {
            const a = k / 12 * TAU + t * 0.25;
            const r0 = R * 0.35, r1 = R * (0.8 + 0.25 * Math.sin(t + k * 2.1));
            ctx.beginPath();
            ctx.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0);
            ctx.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1);
            ctx.stroke();
          }
        }
      }
      ctx.restore();
    }

    function drawStatusCue(frame, i, defs, sx, sy, S) {
      const p = frame.p[i];
      const X = sx(p.x);
      // Stun bar: how long this fighter is stuck.
      if ((p.st === 'hitstun' || p.st === 'blockstun') && p.sm > 0) {
        const k = clamp(p.stun / p.sm, 0, 1);
        const w = 70 * S, y = sy(p.y) + 14;
        ctx.fillStyle = 'rgba(10,5,20,0.65)';
        ctx.fillRect(X - w / 2 - 2, y - 2, w + 4, 8);
        ctx.fillStyle = p.st === 'hitstun' ? '#ff4a5e' : '#59b8ff';
        ctx.fillRect(X - w / 2, y, w * k, 4);
      }
      // Guard shield.
      const guarding = p.st === 'blockstun' || ((p.st === 'guard' || p.st === 'guard_low' || p.st === 'walk_b') && p.g);
      if (guarding) {
        const low = p.g === 'low' || p.st === 'guard_low';
        const cy = p.y + (low ? p.h * 0.45 : p.h * 0.62);
        const gx = sx(p.x + p.f * 30), gy = sy(cy);
        const strong = p.st === 'blockstun';
        ctx.save();
        ctx.globalAlpha = strong ? 0.9 : 0.28;
        ctx.strokeStyle = '#8fd8ff';
        ctx.fillStyle = 'rgba(80,170,255,0.18)';
        ctx.lineWidth = strong ? 3 : 2;
        const r = (low ? 34 : 42) * S;
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = k / 6 * TAU + Math.PI / 6;
          const x = gx + Math.cos(a) * r * 0.55, y = gy + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
    }

    function drawProjectiles(frames, idx, defs, draws, sx, sy, S) {
      const frame = frames[idx];
      const counters = [0, 0];
      for (const q of frame.proj) {
        const m = defs[q.o].moves[q.mv];
        const color = (m && m.fx.color) || defs[q.o].meta.colors[0];
        const X = sx(q.x), Y = sy(q.y);
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let k = 1; k <= 5; k++) {
          ctx.globalAlpha = 0.28 - k * 0.045;
          ctx.fillStyle = color;
          ctx.beginPath();
          ctx.ellipse(X - Math.sign(q.vx) * k * 14 * S, Y, q.w * 0.45 * S * (1 - k * 0.1), q.h * 0.4 * S * (1 - k * 0.1), 0, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
        const d = draws && draws[q.o] && draws[q.o].proj ? draws[q.o].proj[counters[q.o]] : null;
        counters[q.o]++;
        ctx.save();
        ctx.translate(X, Y);
        ctx.scale(S * q.f, -S);
        if (d && d.length) execCmds(ctx, d, q.f);
        else {
          ctx.fillStyle = color;
          ctx.beginPath(); ctx.ellipse(0, 0, q.w / 2, q.h / 2, 0, 0, TAU); ctx.fill();
        }
        ctx.restore();
      }
    }

    // ---------- effects ----------

    function drawEffects(frames, idx, defs, sx, sy, S) {
      for (let k = idx; k >= Math.max(0, idx - 34); k--) {
        const age = idx - k;
        for (const e of frames[k].ev) effect(e, age, defs, sx, sy, S, frames[k].t);
      }
    }

    function spark(X, Y, n, r0, r1, color, width, rot) {
      ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round';
      for (let k = 0; k < n; k++) {
        const a = rot + k / n * TAU + (k % 2) * 0.2;
        const rr = r1 * (k % 2 ? 0.65 : 1);
        ctx.beginPath();
        ctx.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0);
        ctx.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr);
        ctx.stroke();
      }
    }

    function effect(e, age, defs, sx, sy, S, t) {
      if (e.type === 'hit') {
        if (age > 26) return;
        const X = sx(e.x), Y = sy(e.y);
        const tier = e.ko ? 3 : e.damage >= 90 || e.kind === 'super' ? 2 : e.damage >= 45 ? 1 : 0;
        const color = (e.fx && e.fx.color) || defs[e.owner].meta.colors[0];
        const u = age / (14 + tier * 4);
        if (u > 1) return;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        const R = [26, 40, 62, 90][tier] * S;
        const gr = ctx.createRadialGradient(X, Y, 0, X, Y, R * (1 + u));
        gr.addColorStop(0, `rgba(255,255,255,${0.95 * (1 - u)})`);
        gr.addColorStop(0.4, hexA(color, 0.7 * (1 - u)));
        gr.addColorStop(1, hexA(color, 0));
        ctx.fillStyle = gr;
        ctx.fillRect(X - R * 2, Y - R * 2, R * 4, R * 4);
        ctx.globalAlpha = 1 - u;
        spark(X, Y, [8, 10, 14, 18][tier], R * 0.3 + u * R * 0.6, R * (0.9 + u * 0.9), '#ffffff', (3 + tier) * (1 - u * 0.6), t * 0.3);
        spark(X, Y, [6, 8, 10, 12][tier], R * 0.5 + u * R, R * (1.2 + u * 1.2), hexA(color, 0.9), 2 + tier, t * 0.3 + 0.3);
        if (tier >= 1) {
          ctx.strokeStyle = hexA(color, 0.9);
          ctx.lineWidth = 3 + tier * 2;
          ctx.beginPath(); ctx.arc(X, Y, R * (0.5 + u * 1.6), 0, TAU); ctx.stroke();
        }
        ctx.restore();
        if (age < 30 && (e.counter || e.punish)) {
          outlinedText(ctx, e.counter ? 'COUNTER' : 'PUNISH', X, Y - 50 * S - age * 1.2, {
            size: 30, italic: true, alpha: clamp(1.4 - age / 26, 0, 1),
            gradient: e.counter ? ['#fff7a8', '#ffb020'] : ['#ffd0f0', '#ff4fa0'], skew: -0.15, scale: age < 4 ? 1.4 - age * 0.1 : 1
          });
        }
      } else if (e.type === 'block') {
        if (age > 18) return;
        const X = sx(e.x), Y = sy(e.y), u = age / 18;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - u;
        ctx.strokeStyle = '#a8e4ff';
        ctx.lineWidth = 4 * (1 - u) + 1;
        const r = (30 + u * 26) * S;
        ctx.beginPath();
        for (let k = 0; k <= 6; k++) {
          const a = k / 6 * TAU;
          const x = X + Math.cos(a) * r, y = Y + Math.sin(a) * r;
          if (k === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        spark(X, Y, 8, r * 0.4, r * 0.9, '#d8f4ff', 2.5, t);
        ctx.restore();
        if (age < 16) outlinedText(ctx, 'GUARD', X, Y - 44 * S - age, { size: 18, italic: true, color: '#bfe9ff', alpha: 1 - u });
      } else if (e.type === 'throw') {
        if (age > 26) return;
        const X = sx(e.x), Y = sy(e.y), u = age / 26;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = hexA('#d78bff', 1 - u);
        ctx.lineWidth = 6 * (1 - u) + 1;
        ctx.beginPath(); ctx.arc(X, Y, (24 + u * 80) * S, 0, TAU); ctx.stroke();
        ctx.restore();
        outlinedText(ctx, '投!', X, Y - 70 * S, { size: 34, font: FONT_CN, color: '#f1c8ff', alpha: 1 - u, scale: age < 5 ? 1.5 - age * 0.1 : 1 });
      } else if (e.type === 'tech') {
        if (age > 30) return;
        outlinedText(ctx, '拆投!', sx(e.x), sy(e.y) - 40, { size: 30, font: FONT_CN, color: '#ffffff', alpha: 1 - age / 30 });
      } else if (e.type === 'clash') {
        if (age > 22) return;
        const X = sx(e.x), Y = sy(e.y), u = age / 22;
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - u;
        spark(X, Y, 14, 10, (40 + u * 50) * S, '#fff3a0', 4, t);
        ctx.restore();
        outlinedText(ctx, '相杀', X, Y - 46, { size: 24, font: FONT_CN, color: '#fff3a0', alpha: 1 - u });
      } else if (e.type === 'land' || e.type === 'jump' || e.type === 'down' || e.type === 'dash') {
        const life = e.type === 'down' ? 26 : 16;
        if (age > life) return;
        const u = age / life;
        const X = sx(e.x);
        ctx.save();
        ctx.fillStyle = `rgba(255,220,240,${0.4 * (1 - u)})`;
        const n = e.type === 'down' ? 7 : 4;
        for (let k = 0; k < n; k++) {
          const side = k % 2 ? 1 : -1;
          const dx = side * (10 + k * 7 + u * (e.type === 'down' ? 60 : 30)) * S;
          ctx.beginPath(); ctx.arc(X + dx, GY - (4 + u * 12) * S, (5 + k + u * 8) * S, 0, TAU); ctx.fill();
        }
        ctx.restore();
      } else if (e.type === 'projectile') {
        if (age > 10) return;
        const X = sx(e.x), Y = sy(e.y);
        const color = defs[e.owner].meta.colors[0];
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 1 - age / 10;
        spark(X, Y, 10, 6, 40 * S, color, 3, 0);
        ctx.restore();
      }
    }

    function drawSuperBackdrop(frame, sx, sy) {
      const p = frame.p[frame.superOwner];
      if (!p) return;
      ctx.save();
      ctx.fillStyle = 'rgba(8,2,16,0.72)';
      ctx.fillRect(-20, -20, W + 40, H + 40);
      const X = sx(p.x), Y = sy(p.y + p.h * 0.55);
      ctx.globalCompositeOperation = 'lighter';
      const t = frame.t;
      for (let k = 0; k < 40; k++) {
        const a = k / 40 * TAU + Math.sin(k * 7.3) * 0.05;
        const len = 600 + ((k * 97 + t * 23) % 300);
        ctx.strokeStyle = `rgba(255,255,255,${0.05 + (k % 3) * 0.04})`;
        ctx.lineWidth = 2 + (k % 4) * 2;
        ctx.beginPath();
        ctx.moveTo(X + Math.cos(a) * 80, Y + Math.sin(a) * 80);
        ctx.lineTo(X + Math.cos(a) * len, Y + Math.sin(a) * len);
        ctx.stroke();
      }
      ctx.restore();
    }

    function drawOverlay(frame, sx, sy, S) {
      ctx.save();
      for (const p of frame.p) {
        ctx.strokeStyle = 'rgba(90,255,140,0.9)';
        ctx.lineWidth = 1.5;
        for (const b of p.hurt) ctx.strokeRect(sx(b[0]), sy(b[1] + b[3]), b[2] * S, b[3] * S);
        ctx.strokeStyle = '#ff3d5a';
        ctx.fillStyle = 'rgba(255,60,90,0.25)';
        for (const b of p.hit) { ctx.fillRect(sx(b[0]), sy(b[1] + b[3]), b[2] * S, b[3] * S); ctx.strokeRect(sx(b[0]), sy(b[1] + b[3]), b[2] * S, b[3] * S); }
      }
      ctx.strokeStyle = '#ffd34d';
      for (const q of frame.proj) ctx.strokeRect(sx(q.x - q.w / 2), sy(q.y + q.h / 2), q.w * S, q.h * S);
      ctx.restore();
    }

    // Move-name callouts above the fighter that started the move.
    function drawCallouts(frames, idx, defs, sx, sy, S) {
      const frame = frames[idx];
      for (let i = 0; i < 2; i++) {
        let found = null;
        for (let k = idx; k >= Math.max(0, idx - 50); k--) {
          const e = frames[k].ev.find(x => x.type === 'move' && x.owner === i);
          if (e) { found = { e, age: idx - k }; break; }
        }
        if (!found) continue;
        const { e, age } = found;
        const m = defs[i].moves[e.id];
        if (!m) continue;
        const big = m.kind !== 'normal';
        const life = big ? 50 : 26;
        if (age > life) continue;
        const p = frame.p[i];
        const X = sx(p.x), Y = sy(p.y + p.h) - 34 * S;
        const a = clamp(1.6 - age / life * 1.6, 0, 1);
        const pop = age < 5 ? 1.35 - age * 0.07 : 1;
        if (big) {
          const color = m.fx.color || defs[i].meta.colors[0];
          ctx.save();
          ctx.globalAlpha = a;
          ctx.font = `900 24px ${FONT_CN}`;
          const tw = ctx.measureText(m.name).width + 34;
          ctx.translate(X, Y - 10);
          ctx.scale(pop, pop);
          ctx.transform(1, 0, -0.18, 1, 0, 0);
          ctx.fillStyle = 'rgba(16,6,24,0.82)';
          ctx.fillRect(-tw / 2, -18, tw, 36);
          ctx.fillStyle = color;
          ctx.fillRect(-tw / 2, -18, 6, 36);
          ctx.fillRect(tw / 2 - 6, -18, 6, 36);
          ctx.restore();
          outlinedText(ctx, m.name, X, Y - 10, { size: 24, font: FONT_CN, color: '#ffffff', alpha: a, scale: pop, stroke: 4, shadow: color, shadowBlur: 12 });
          if (e.cancel) outlinedText(ctx, 'CANCEL', X, Y - 40, { size: 13, italic: true, color: color, alpha: a });
        } else {
          outlinedText(ctx, m.name, X, Y, { size: 16, font: FONT_CN, color: '#f4eefc', alpha: a * 0.9, stroke: 3 });
        }
      }
    }

    // ---------- HUD ----------

    function drawHUD(frames, idx, defs, cfg) {
      const frame = frames[idx];
      const top = 26, barH = 26, barW = 500, gap = 70;
      for (let i = 0; i < 2; i++) {
        const p = frame.p[i];
        const meta = defs[i].meta;
        const left = i === 0;
        const x0 = left ? W / 2 - gap - barW : W / 2 + gap;
        const k = clamp(p.hp / cfg.maxHp, 0, 1), kr = clamp(p.red / cfg.maxHp, 0, 1);
        const slant = 14;
        const para = (x, w, y, h) => {
          ctx.beginPath();
          if (left) { ctx.moveTo(x + slant, y); ctx.lineTo(x + w, y); ctx.lineTo(x + w - slant * 0, y + h); ctx.lineTo(x, y + h); }
          else { ctx.moveTo(x, y); ctx.lineTo(x + w - slant, y); ctx.lineTo(x + w, y + h); ctx.lineTo(x, y + h); }
          ctx.closePath();
        };
        ctx.save();
        ctx.fillStyle = 'rgba(12,6,22,0.85)';
        para(x0 - 4, barW + 8, top - 4, barH + 8); ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,250,0.6)'; ctx.lineWidth = 1.5; ctx.stroke();
        const fillW = barW * k, redW = barW * kr;
        ctx.save();
        para(x0, barW, top, barH); ctx.clip();
        ctx.fillStyle = '#3a0d1c';
        ctx.fillRect(x0, top, barW, barH);
        ctx.fillStyle = '#ff3b48';
        if (left) ctx.fillRect(x0 + barW - redW, top, redW, barH); else ctx.fillRect(x0, top, redW, barH);
        const gr = ctx.createLinearGradient(0, top, 0, top + barH);
        const low = k < 0.3;
        gr.addColorStop(0, low ? '#ffe36b' : '#fff6a6');
        gr.addColorStop(0.5, low ? '#ff9f1c' : '#ffd23f');
        gr.addColorStop(1, low ? '#e8590c' : '#f59f00');
        ctx.fillStyle = gr;
        if (left) ctx.fillRect(x0 + barW - fillW, top, fillW, barH); else ctx.fillRect(x0, top, fillW, barH);
        ctx.fillStyle = 'rgba(255,255,255,0.35)';
        ctx.fillRect(x0, top + 3, barW, 3);
        ctx.restore();
        // Name plate.
        const nx = left ? x0 + 6 : x0 + barW - 6;
        ctx.fillStyle = meta.colors[0];
        ctx.fillRect(left ? x0 : x0 + barW - 6, top + barH + 8, 6, 22);
        outlinedText(ctx, meta.name, left ? nx + 10 : nx - 10, top + barH + 19, { size: 20, font: FONT_CN, align: left ? 'left' : 'right', color: '#ffffff', stroke: 4 });
        if (meta.title) {
          ctx.font = `600 12px ${FONT_CN}`;
          const nw = (() => { ctx.font = `900 20px ${FONT_CN}`; return ctx.measureText(meta.name).width; })();
          outlinedText(ctx, meta.title, left ? nx + 20 + nw : nx - 20 - nw, top + barH + 21, { size: 12, font: FONT_CN, weight: 600, align: left ? 'left' : 'right', color: meta.colors[2] || '#ddd', stroke: 3 });
        }
        // Round wins.
        for (let r = 0; r < cfg.roundsToWin; r++) {
          const cx = left ? x0 + barW - 12 - r * 22 : x0 + 12 + r * 22;
          const cy = top + barH + 20;
          ctx.save();
          ctx.translate(cx, cy); ctx.rotate(Math.PI / 4);
          ctx.fillStyle = r < p.w ? '#ffd23f' : 'rgba(30,14,40,0.9)';
          ctx.strokeStyle = r < p.w ? '#fff6c2' : 'rgba(255,220,250,0.5)';
          ctx.lineWidth = 1.5;
          ctx.fillRect(-6, -6, 12, 12); ctx.strokeRect(-6, -6, 12, 12);
          ctx.restore();
        }
        ctx.restore();
        drawMeter(p, i, meta, cfg, frame.t);
      }
      // Timer.
      ctx.save();
      ctx.translate(W / 2, top + 16);
      ctx.fillStyle = 'rgba(12,6,22,0.9)';
      ctx.strokeStyle = 'rgba(255,220,250,0.7)'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 36); }
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      const tl = frame.phase === 'intro' ? Math.ceil(cfg.roundFrames / 60) : frame.timer;
      outlinedText(ctx, String(tl), W / 2, top + 16, { size: 40, gradient: tl <= 10 ? ['#ffb0b0', '#ff3b48'] : ['#ffffff', '#ffd6f0'], stroke: 5 });
      outlinedText(ctx, `ROUND ${frame.round}`, W / 2, top + 62, { size: 12, color: '#ffc8e8', stroke: 3, weight: 700 });
    }

    function drawMeter(p, i, meta, cfg, t) {
      const left = i === 0;
      const segs = cfg.meterMax / cfg.superCost;
      const segW = 120, h = 14, y = H - 40;
      const x0 = left ? 40 : W - 40 - segW * segs - 8 * (segs - 1);
      ctx.save();
      for (let s = 0; s < segs; s++) {
        const sx0 = x0 + s * (segW + 8);
        const fill = clamp((p.m - s * cfg.superCost) / cfg.superCost, 0, 1);
        ctx.fillStyle = 'rgba(12,6,22,0.85)';
        ctx.fillRect(sx0 - 2, y - 2, segW + 4, h + 4);
        const full = fill >= 1;
        const gr = ctx.createLinearGradient(sx0, 0, sx0 + segW, 0);
        gr.addColorStop(0, full ? '#7af7ff' : '#3b7bd6');
        gr.addColorStop(1, full ? '#c38bff' : '#5a8fe0');
        ctx.fillStyle = gr;
        const fw = segW * fill;
        ctx.fillRect(left ? sx0 : sx0 + segW - fw, y, fw, h);
        if (full) {
          ctx.globalAlpha = 0.35 + 0.35 * Math.sin(t * 0.2 + s);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(sx0, y, segW, h);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = 'rgba(200,230,255,0.6)'; ctx.lineWidth = 1;
        ctx.strokeRect(sx0 - 2, y - 2, segW + 4, h + 4);
      }
      const lv = Math.floor(p.m / cfg.superCost);
      outlinedText(ctx, lv > 0 ? `SUPER ×${lv}` : 'SUPER', left ? x0 : x0 + segW * segs + 8 * (segs - 1), y - 14, {
        size: 15, italic: true, align: left ? 'left' : 'right', color: lv > 0 ? '#9ff7ff' : '#7a86a8', stroke: 3
      });
      ctx.restore();
    }

    function drawCombos(frames, idx, defs) {
      for (let i = 0; i < 2; i++) {
        // Combo performed BY player i is stored on the defender.
        let best = null;
        for (let k = idx; k >= Math.max(0, idx - 60); k--) {
          const d = frames[k].p[1 - i];
          if (d.combo >= 2) { best = { n: d.combo, dmg: d.cd, age: idx - k }; break; }
        }
        if (!best) continue;
        const alpha = best.age === 0 ? 1 : clamp(1 - (best.age - 20) / 40, 0, 1);
        if (alpha <= 0) continue;
        const left = i === 0;
        const x = left ? 70 : W - 70;
        const color = defs[i].meta.colors[0];
        const pop = best.age === 0 && frames[idx].ev.some(e => e.type === 'hit' && e.owner === i) ? 1.25 : 1;
        outlinedText(ctx, String(best.n), x, 250, {
          size: 78, italic: true, align: left ? 'left' : 'right', alpha, scale: pop,
          gradient: ['#ffffff', '#ffe08a', '#ff8a3d'], stroke: 7, skew: -0.12, shadow: color
        });
        outlinedText(ctx, 'HITS', left ? x + 6 : x - 6, 300, { size: 26, italic: true, align: left ? 'left' : 'right', alpha, color: '#ffd8a8', stroke: 4 });
        outlinedText(ctx, `${best.dmg} 伤害`, left ? x + 6 : x - 6, 330, { size: 16, font: FONT_CN, align: left ? 'left' : 'right', alpha, color: '#ffffff', stroke: 3 });
      }
    }

    function drawBanners(frames, idx, defs) {
      const f = frames[idx];
      if (f.phase === 'intro') {
        if (f.pf < 64) {
          const k = easeOutBack(f.pf / 16);
          outlinedText(ctx, `ROUND ${f.round}`, W / 2, H / 2 - 40, { size: 96, italic: true, scale: k, gradient: ['#ffffff', '#ffd6f0', '#ff7ac6'], stroke: 9, skew: -0.12, shadow: '#ff5ab0', shadowBlur: 30, alpha: clamp((64 - f.pf) / 10, 0, 1) });
        } else {
          const k = easeOutBack((f.pf - 64) / 10);
          outlinedText(ctx, 'FIGHT!', W / 2, H / 2 - 40, { size: 130, italic: true, scale: k * 1.05, gradient: ['#fff9c4', '#ffd23f', '#ff6b1a'], stroke: 11, skew: -0.15, shadow: '#ff9a3c', shadowBlur: 40 });
        }
      }
      if (f.freeze === 'super' && f.superOwner >= 0) {
        let age = 0;
        for (let k = idx; k >= Math.max(0, idx - 60); k--) { if (frames[k].ev.some(e => e.type === 'super')) { age = idx - k; break; } }
        const ev = (() => { for (let k = idx; k >= Math.max(0, idx - 60); k--) { const e = frames[k].ev.find(x => x.type === 'super'); if (e) return e; } return null; })();
        if (ev) {
          const left = ev.owner === 0;
          const color = defs[ev.owner].moves[ev.id]?.fx.color || defs[ev.owner].meta.colors[0];
          const slide = 1 - easeOutBack(age / 12);
          ctx.save();
          ctx.translate((left ? -1 : 1) * slide * W, 0);
          ctx.fillStyle = hexA(color, 0.85);
          ctx.beginPath();
          ctx.moveTo(0, H * 0.62); ctx.lineTo(W, H * 0.52); ctx.lineTo(W, H * 0.68); ctx.lineTo(0, H * 0.78);
          ctx.closePath(); ctx.fill();
          ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillRect(0, H * 0.62 - 3, W, 2);
          ctx.restore();
          outlinedText(ctx, ev.name, W / 2 + (left ? -1 : 1) * slide * W, H * 0.65, { size: 56, font: FONT_CN, color: '#ffffff', stroke: 8, skew: -0.15, shadow: color, shadowBlur: 24 });
          outlinedText(ctx, `${defs[ev.owner].meta.name} · SUPER ART`, W / 2 + (left ? -1 : 1) * slide * W, H * 0.73, { size: 18, italic: true, color: '#fff0c8', stroke: 4 });
        }
      }
      if (f.phase === 'ko' || f.phase === 'end') {
        const reason = f.roundReason;
        const w = f.roundWinner;
        if (f.phase === 'ko' && f.pf < 100) {
          const k = easeOutBack(f.pf / 14);
          const text = reason === 'TIME' ? 'TIME UP' : reason === 'DOUBLE KO' ? 'DOUBLE K.O.' : 'K.O.';
          outlinedText(ctx, text, W / 2, H / 2 - 50, { size: 150, italic: true, scale: k, gradient: ['#ffffff', '#ff9ab0', '#ff2e4d'], stroke: 12, skew: -0.15, shadow: '#ff2e4d', shadowBlur: 40, alpha: clamp((100 - f.pf) / 12, 0, 1) });
        } else if (f.phase === 'ko') {
          const k = easeOutBack((f.pf - 100) / 12);
          const text = w >= 0 ? `${defs[w].meta.name} 胜` : '平局';
          outlinedText(ctx, text, W / 2, H / 2 - 50, { size: 72, font: FONT_CN, scale: k, color: '#ffffff', stroke: 9, shadow: w >= 0 ? defs[w].meta.colors[0] : '#888', shadowBlur: 30 });
        } else {
          const res = f.ev && null;
          let winner = -1;
          const last = f.p;
          winner = last[0].w === last[1].w ? -1 : last[0].w > last[1].w ? 0 : 1;
          const k = easeOutBack(f.pf / 16);
          outlinedText(ctx, winner >= 0 ? `${defs[winner].meta.name}` : 'DRAW', W / 2, H / 2 - 70, { size: 84, font: FONT_CN, scale: k, color: '#ffffff', stroke: 10, shadow: winner >= 0 ? defs[winner].meta.colors[0] : '#888', shadowBlur: 36 });
          outlinedText(ctx, winner >= 0 ? 'WINS!' : '', W / 2, H / 2 + 10, { size: 70, italic: true, scale: k, gradient: ['#fff9c4', '#ffd23f', '#ff6b1a'], stroke: 9, skew: -0.15 });
          outlinedText(ctx, `${last[0].w} - ${last[1].w}`, W / 2, H / 2 + 70, { size: 30, color: '#ffd6f0', stroke: 5 });
        }
      }
    }

    function drawFlash(frames, idx) {
      for (let k = idx; k >= Math.max(0, idx - 10); k--) {
        const e = frames[k].ev.find(x => (x.type === 'hit' && x.ko) || x.type === 'super');
        if (e) {
          const age = idx - k;
          const a = (e.type === 'super' ? 0.5 : 0.85) * (1 - age / 10);
          ctx.fillStyle = `rgba(255,255,255,${a})`;
          ctx.fillRect(0, 0, W, H);
          return;
        }
      }
    }

    return { render, W, H };
  }

  return { create, execCmds };
})();
