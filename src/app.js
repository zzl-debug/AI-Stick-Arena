'use strict';

(function () {
  const $ = id => document.getElementById(id);
  const renderer = ArenaRender.create($('stage'));
  const audio = ArenaAudio.create();
  let heardIdx = -1;
  const statusEl = $('status');
  const scrub = $('scrub');
  const pickEls = [$('pick0'), $('pick1')];
  const fileEls = [$('file0'), $('file1')];

  const BUILTIN_LABELS = {
    claude: 'Claude · 星芒书灵', ninja: '影刃·隼 · 疾风忍者',
    gpt: 'GPT·织答（GPT 按提示词设计）', gemini: 'Gemini·双子（Gemini 按提示词设计）', grok: 'Grok · 好奇格斗核（Grok 按提示词设计）'
  };
  const registry = new Map();
  for (const [id, source] of Object.entries(window.ARENA_FIGHTERS || {})) {
    registry.set(id, { id, label: BUILTIN_LABELS[id] || id, source });
  }
  const selected = ['claude', 'ninja'];

  const workerUrl = URL.createObjectURL(new Blob([window.ARENA_WORKER_SOURCE], { type: 'application/javascript' }));
  let simWorker = null;
  const drawWorker = new Worker(workerUrl);

  let gen = 0;
  let M = null; // current match state
  let speed = 1;
  let playing = true;
  let lastTs = 0;

  function status(text, sticky) {
    statusEl.textContent = text;
    statusEl.classList.toggle('hide', !text);
    clearTimeout(status.timer);
    if (text && !sticky) status.timer = setTimeout(() => statusEl.classList.add('hide'), 2600);
  }

  function refreshPickers() {
    pickEls.forEach((sel, i) => {
      sel.innerHTML = '';
      for (const f of registry.values()) {
        const o = document.createElement('option');
        o.value = f.id; o.textContent = f.label; o.selected = f.id === selected[i];
        sel.appendChild(o);
      }
    });
  }

  // ---------- drawing pipeline ----------

  drawWorker.onmessage = ev => {
    const msg = ev.data;
    if (!M || msg.gen !== M.gen) return;
    if (msg.type === 'drawn') {
      for (const r of msg.results) {
        M.draws.set(r.idx, r.d);
        M.pending.delete(r.idx);
        r.d.forEach((d, i) => { if (d.error && !M.drawErrors[i]) M.drawErrors[i] = d.error; });
      }
      M.inflight = false;
      requestDraws();
    } else if (msg.type === 'drawReady') {
      M.drawReady = true;
      requestDraws();
    }
  };

  function requestDraws() {
    if (!M || !M.drawReady || M.inflight || !M.defs) return;
    const base = Math.floor(M.play);
    const items = [];
    for (let k = -6; k <= 14 && items.length < 16; k++) {
      const idx = base + k;
      if (idx < 0 || idx >= M.frames.length || M.draws.has(idx) || M.pending.has(idx)) continue;
      const f = M.frames[idx];
      items.push({
        idx,
        views: [ArenaViews.drawView(f, 0, M.defs), ArenaViews.drawView(f, 1, M.defs)],
        projs: [ArenaViews.projViews(f, 0), ArenaViews.projViews(f, 1)]
      });
      M.pending.add(idx);
    }
    if (!items.length) return;
    M.inflight = true;
    drawWorker.postMessage({ type: 'draw', gen: M.gen, items });
    if (M.draws.size > 900) {
      for (const k of M.draws.keys()) if (Math.abs(k - base) > 300) M.draws.delete(k);
    }
  }

  function getDraw(idx, exactOnly) {
    if (!M) return null;
    const d = M.draws.get(idx);
    if (d || exactOnly) return d || null;
    for (let k = 1; k <= 4; k++) { const p = M.draws.get(idx - k); if (p) return p; }
    return null;
  }

  // ---------- match lifecycle ----------

  function startMatch() {
    const f0 = registry.get(selected[0]), f1 = registry.get(selected[1]);
    if (!f0 || !f1) return;
    gen++;
    if (simWorker) simWorker.terminate();
    simWorker = new Worker(workerUrl);
    const seed = (parseInt($('seed').value, 10) || 20261220) >>> 0;
    const sources = [f0.source, f1.source];
    heardIdx = -1;
    M = { gen, frames: [], defs: null, cfg: null, done: false, summary: null, play: 0, draws: new Map(), pending: new Set(), inflight: false, drawReady: false, drawErrors: [null, null], seed };
    playing = true;
    $('playBtn').textContent = '❚❚';
    $('resultBig').textContent = '—';
    $('resultSmall').textContent = '比赛进行中';
    status('正在载入选手沙箱…', true);
    const myGen = gen;
    simWorker.onmessage = ev => {
      const msg = ev.data;
      if (!M || msg.gen !== myGen) return;
      if (msg.type === 'start') {
        M.defs = msg.defs; M.cfg = msg.cfg;
        for (let i = 0; i < 2; i++) {
          const meta = msg.defs[i].meta;
          $('name' + i).textContent = meta.title ? `${meta.name} · ${meta.title}` : meta.name;
          $('card' + i).style.setProperty('--accent', meta.colors[0]);
          $('stat' + i).style.setProperty('--accent', meta.colors[0]);
        }
        const warnings = renderFrameData(msg.defs, msg.reports);
        status(warnings ? `⚠ ${warnings} 处招式超出预算，已自动削弱（见下方招式表）` : '', warnings > 0);
      } else if (msg.type === 'frames') {
        for (const f of msg.frames) M.frames.push(f);
        scrub.max = String(M.frames.length - 1);
        requestDraws();
      } else if (msg.type === 'done') {
        M.done = true;
        M.summary = msg.summary;
        renderStats();
        const errs = msg.lastErrors.map((e, i) => e ? `${i + 1}P 脚本报错：${e}` : '').filter(Boolean);
        if (errs.length) status(errs.join('；'), true);
      } else if (msg.type === 'fail') {
        status(msg.slot !== undefined ? `${msg.slot + 1}P ${msg.stage === 'load' ? '载入' : '初始化'}失败：${msg.error}` : `出错：${msg.error}`, true);
      }
    };
    simWorker.postMessage({ type: 'sim', gen: myGen, sources, seed });
    drawWorker.postMessage({ type: 'drawLoad', gen: myGen, sources, seed });
  }

  function renderStats() {
    const s = M.summary;
    if (!s) return;
    const rows = [
      ['伤害', 'damage'], ['命中', 'hits'], ['最大连击', 'maxCombo'], ['Counter', 'counters'],
      ['确反', 'punishes'], ['投技', 'throws'], ['防御', 'blocks'], ['必杀技', 'specials'], ['超必杀', 'supers']
    ];
    for (let i = 0; i < 2; i++) {
      const p = s.players[i], o = s.players[1 - i];
      $('stat' + i).querySelector('h3').textContent = `${i + 1}P · ${p.name}`;
      $('stat' + i).querySelector('.list').innerHTML = rows.map(([label, k]) => {
        const v = p[k] || 0, max = Math.max(1, v, o[k] || 0);
        return `<div class="stat"><span>${label}</span><div class="bar"><i style="width:${(v / max) * 100}%"></i></div><b>${v}</b></div>`;
      }).join('');
    }
    const w = s.result.winner;
    $('resultBig').textContent = w >= 0 ? `${s.players[w].name} 胜` : '平局';
    $('resultBig').style.color = w >= 0 ? M.defs[w].meta.colors[0] : '#fff';
    $('resultSmall').innerHTML = `回合 ${s.result.wins[0]} : ${s.result.wins[1]} · 共 ${s.result.rounds} 回合<br>对局时长 ${(s.frames / 60).toFixed(1)} 秒 · 种子 ${s.seed}`;
  }

  const KIND_LABEL = { normal: '普通', special: '必杀', super: '超必杀', throw: '投' };
  const GUARD_LABEL = { mid: '中段', low: '下段', high: '上段', unblockable: '不可防', throw: '投' };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

  function renderFrameData(defs, reports) {
    let warnings = 0;
    for (let i = 0; i < 2; i++) {
      const adv = (v, block) => {
        if (v === null) return '<td>—</td>';
        const cls = block && v <= -6 ? 'bad' : v > 0 ? 'pos' : v < 0 ? 'neg' : '';
        return `<td class="${cls}">${v > 0 ? '+' : ''}${v}</td>`;
      };
      const rows = reports[i].map(r => {
        warnings += r.notes.length;
        const inv = r.invuln ? ` <span title="无敌帧">★${r.invuln[0]}~${r.invuln[1]}</span>` : '';
        return `<tr><td>${esc(r.name)}${inv}</td><td class="kind-${r.kind}">${KIND_LABEL[r.kind]}</td>` +
          `<td>${r.startup}</td><td>${r.active}</td><td>${r.recovery}</td><td>${r.damage}</td>` +
          adv(r.onHit, false) + adv(r.onBlock, true) +
          `<td>${r.projectile ? '飞行道具' : GUARD_LABEL[r.guard]}</td></tr>` +
          r.notes.map(n => `<tr class="note"><td colspan="9">⚠ ${esc(n)}</td></tr>`).join('');
      }).join('');
      const el = $('fd' + i);
      el.style.setProperty('--accent', defs[i].meta.colors[0]);
      el.innerHTML = `<h4>${i + 1}P · ${esc(defs[i].meta.name)}</h4><table class="fd"><thead><tr><th>招式</th><th>类型</th><th>起手</th><th>判定</th><th>收招</th><th>伤害</th><th>命中</th><th>被防</th><th>段位</th></tr></thead><tbody>${rows}</tbody></table>`;
    }
    $('fdWarn').textContent = warnings ? `⚠ ${warnings} 处被预算调整` : '';
    return warnings;
  }

  // ---------- playback ----------

  const fmt = f => {
    const s = Math.floor(f / 60);
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  };

  function loop(ts) {
    const dt = lastTs ? Math.min(50, ts - lastTs) : 16;
    lastTs = ts;
    if (M && M.frames.length && M.defs) {
      const maxF = M.frames.length - 1;
      if (playing) {
        const cur = M.frames[Math.floor(M.play)];
        const slow = cur && cur.slowmo ? 0.35 : 1;
        M.play = Math.min(maxF, M.play + dt / (1000 / 60) * speed * slow);
        if (M.play >= maxF && M.done) { playing = false; $('playBtn').textContent = '▶'; }
        scrub.value = String(Math.floor(M.play));
      }
      const idx = Math.max(0, Math.min(maxF, Math.floor(M.play)));
      if (playing && idx > heardIdx) audio.playFrames(M.frames, heardIdx, idx, M.defs);
      heardIdx = idx;
      requestDraws();
      renderer.render({
        frames: M.frames, idx, defs: M.defs, cfg: M.cfg,
        getDraw, overlay: $('overlay').checked, commentary: $('commentary').checked
      });
      $('time').textContent = `${fmt(idx)} / ${fmt(maxF)}${M.done ? '' : '…'}`;
    }
    requestAnimationFrame(loop);
  }

  // ---------- UI wiring ----------

  async function importFile(slot, file) {
    if (!file) return;
    const source = await file.text();
    const vw = new Worker(workerUrl);
    const res = await new Promise(resolve => {
      vw.onmessage = ev => resolve(ev.data);
      vw.postMessage({ type: 'validate', id: 1, source });
    });
    vw.terminate();
    if (!res.ok) { status(`导入失败（${file.name}）：${res.error}`, true); return; }
    const id = 'custom_' + Date.now() + '_' + slot;
    registry.set(id, { id, label: `${res.name || file.name}（导入）`, source });
    selected[slot] = id;
    refreshPickers();
    status(`已导入：${res.name || file.name}`);
    if (res.warnings) $('frameData').open = true;
    startMatch();
  }

  function togglePlay() {
    if (!M) return;
    if (M.play >= M.frames.length - 1 && M.done) M.play = 0;
    playing = !playing;
    $('playBtn').textContent = playing ? '❚❚' : '▶';
  }

  function stepFrame(d) {
    if (!M) return;
    playing = false;
    $('playBtn').textContent = '▶';
    M.play = Math.max(0, Math.min(M.frames.length - 1, Math.floor(M.play) + d));
    scrub.value = String(M.play);
  }

  pickEls.forEach((sel, i) => sel.addEventListener('change', () => { selected[i] = sel.value; startMatch(); }));
  fileEls.forEach((inp, i) => inp.addEventListener('change', () => { importFile(i, inp.files[0]); inp.value = ''; }));
  $('playBtn').addEventListener('click', togglePlay);
  $('restartBtn').addEventListener('click', startMatch);
  scrub.addEventListener('input', () => { if (!M) return; playing = false; $('playBtn').textContent = '▶'; M.play = Number(scrub.value); });
  $('speed').addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    speed = Number(b.dataset.v);
    $('speed').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
  });
  document.addEventListener('keydown', ev => {
    if (ev.target.tagName === 'INPUT' && ev.target.type !== 'range' && ev.target.type !== 'checkbox') return;
    if (ev.code === 'Space') { ev.preventDefault(); togglePlay(); }
    else if (ev.code === 'ArrowRight') { ev.preventDefault(); stepFrame(1); }
    else if (ev.code === 'ArrowLeft') { ev.preventDefault(); stepFrame(-1); }
    else if (ev.code === 'KeyR') startMatch();
    else if (ev.code === 'KeyB') $('overlay').checked = !$('overlay').checked;
    else if (ev.code === 'KeyM') { $('sound').checked = !$('sound').checked; audio.enabled = $('sound').checked; }
  });
  $('sound').addEventListener('change', () => { audio.enabled = $('sound').checked; });
  for (const type of ['pointerdown', 'keydown']) {
    document.addEventListener(type, () => { if (audio.enabled) audio.unlock(); }, { capture: true });
  }

  async function copyPrompt() {
    const text = window.ARENA_PROMPT || '';
    $('promptText').value = text;
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {}
    $('promptDlg').showModal();
    $('promptText').focus();
    $('promptText').select();
    if (!ok) { try { document.execCommand('copy'); } catch {} }
  }
  $('promptBtn').addEventListener('click', copyPrompt);
  $('copyAgainBtn').addEventListener('click', () => { $('promptText').select(); try { document.execCommand('copy'); } catch {} status('已复制'); });
  $('closeDlgBtn').addEventListener('click', () => $('promptDlg').close());

  window.__arena = {
    state: () => M,
    seek(idx) { if (!M) return; playing = false; $('playBtn').textContent = '▶'; M.play = idx; scrub.value = String(idx); }
  };

  refreshPickers();
  startMatch();
  requestAnimationFrame(loop);
})();
