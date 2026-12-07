/* Zunora Messenger am PC — 1.4.0 (29.11.2026): Design-Welten neu, wie am Handy (MWelten.kt):
   • Eigene Seite mit allen Welten und Suche. Zunora Automatisch/Hell/Dunkel/Schwarz sind kostenlos (ersetzen „Hell oder dunkel"),
     die anderen Welten gehören zu Zunora Plus (ausprobieren kann jeder).
   • Jede Welt bearbeiten: Farben, Antipp-Animation, Seitenleiste, Partikel → Speichern oder auf Standard. (Die Farb-Themen sind jetzt Farb-Vorschläge.)
   • Partikel (unter Design einschaltbar, im Anruf immer an) und ein Regler für den Zunora-Look.
   Wird nach design-chat.js geladen und erweitert ZMDesign (Seite „Design"). */
(function (root) {
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (s) => (root.ZLang && root.ZLang.t ? root.ZLang.t(s) : s);
  const plus = () => !!(root.ZPlus && root.ZPlus.active && root.ZPlus.active());
  const D = () => root.ZMDesign;
  const html = document.documentElement;
  const W = root.ZMWelten = {};

  // ======================================================================================= Welten
  W.ZUNORA = [
    { key: 'zunora-auto', title: 'Zunora Automatisch', emoji: '🌗', desc: 'Hell am Tag, dunkel nachts — wie Windows.', free: true, theme: 'system' },
    { key: 'zunora-hell', title: 'Zunora Hell', emoji: '☀️', desc: 'Pastell-Farben mit dunkler Schrift und Farbwolken.', free: true, theme: 'hell' },
    { key: 'zunora-dunkel', title: 'Zunora Dunkel', emoji: '🌙', desc: 'Tiefes Blau-Violett mit leuchtenden Farbwolken.', free: true, theme: 'dunkel' },
    { key: 'zunora-schwarz', title: 'Zunora Schwarz', emoji: '⚫', desc: 'Fast schwarz — angenehm nachts.', free: true, theme: 'schwarz' },
  ];
  W.all = () => W.ZUNORA.concat(((D() && D().LOOKS) || []).map((l) => ({ key: l.key, title: l.title, emoji: l.emoji, desc: l.desc, free: false, look: l })));
  W.byKey = (k) => W.all().find((w) => w.key === k) || null;
  W.search = (q, list = W.all()) => {
    const s = String(q || '').trim().toLowerCase(); if (!s) return list;
    return list.filter((w) => [w.title, T(w.title), w.desc, T(w.desc), w.key, w.free ? 'kostenlos gratis free zunora' : 'plus'].some((x) => String(x).toLowerCase().includes(s)));
  };
  const themeNow = () => (root.ZMTheme ? root.ZMTheme.now() : LS.get('zm-theme', 'system'));
  W.activeKey = () => { const l = D() && D().look(); return l ? l.key : ((W.ZUNORA.find((w) => w.theme === themeNow()) || W.ZUNORA[0]).key); };
  W.apply = (w) => {
    if (w.look) { if (plus()) D().choose(w.key); else D().startTrial(w.key, W.H); }
    else { D().choose(''); D().endTrial && D().endTrial(); LS.set('zm-theme', w.theme); if (root.ZMTheme) root.ZMTheme.apply(); }
    W.paintColors(); if (W.H) W.H.renderAll();
  };

  // ---- Bearbeiten (je Welt, auf diesem PC)
  W.edit = (k) => { try { const o = JSON.parse(LS.get('zd-welt-' + k, '') || 'null'); return o && Object.keys(o).some((x) => o[x] !== '' && o[x] != null) ? o : null; } catch (e) { return null; } };
  W.save = (k, e) => { const empty = !e || !Object.keys(e).some((x) => e[x] !== '' && e[x] != null); LS.set('zd-welt-' + k, empty ? '' : JSON.stringify(e)); W.paintColors(); if (D()) D().apply(); };
  W.reset = (k) => W.save(k, null);
  W.editFx = () => { if (!plus()) return null; const e = W.edit(W.activeKey()); return (e && e.fx) || null; };
  W.editNav = () => { if (!plus()) return null; const e = W.edit(W.activeKey()); return (e && e.nav) || null; };
  W.SWATCHES = ['#7c5cff', '#1e88e5', '#0891b2', '#2e9d5b', '#14b88f', '#ff7043', '#e53970', '#d63a6e', '#e040fb', '#9575cd', '#f5a524', '#78909c'];
  W.SWATCH_OTHER = ['#0f3a5f', '#5d2a1a', '#1d3b2a', '#2a1b3d', '#3a3152', '#4a1a2c', '#2b3338', '#ffffff', '#fff4d6', '#e8f4ff', '#ffe3ec'];
  /** Farben der aktiven Welt mit den eigenen Änderungen (CSS-Variablen) */
  W.paintColors = () => {
    let st = document.getElementById('zw-farben'); if (!st) { st = document.createElement('style'); st.id = 'zw-farben'; document.head.appendChild(st); }
    const k = W.activeKey(), e = plus() ? W.edit(k) : null, w = W.byKey(k);
    if (!e || !(e.a || e.a2 || e.o)) { st.textContent = ''; return; }
    const sel = w && w.look ? 'html.zd-' + k : 'html:not(.zd-on)';
    const a = e.a || (w && w.look ? w.look.v.accent : ''), a2 = e.a2 || (w && w.look ? w.look.v.accent2 : '');
    st.textContent = `${sel}{${a ? `--accent:${a}!important;` : ''}${a2 ? `--accent2:${a2}!important;` : ''}${a ? `--out:linear-gradient(135deg,${a},${a2 || a})!important;` : ''}${e.o ? `--in:${e.o}!important;` : ''}}`;
  };

  // ======================================================================================= Zunora-Look-Regler
  W.look = () => Math.max(0, Math.min(100, +LS.get('zw-look', '50') || 50));
  W.setLook = (v) => { LS.set('zw-look', String(Math.round(v))); W.applyLook(); };
  W.applyLook = () => {
    const s = W.look() / 100;
    let st = document.getElementById('zw-look'); if (!st) { st = document.createElement('style'); st.id = 'zw-look'; document.head.appendChild(st); }
    const blur = Math.round(10 + s * 24), sat = (1.1 + s * 0.6).toFixed(2);
    st.textContent = W.look() === 50 ? '' : `.zm-rail,.zm-list,.zm-main .head,.composer,.replybar,.dlg,.ring,#zm-toast,.bub,.post{backdrop-filter:blur(${blur}px) saturate(${sat})!important;-webkit-backdrop-filter:blur(${blur}px) saturate(${sat})!important}`;
    if (root.ZLook && root.ZLook.setStrength && !root.ZLook.calm) root.ZLook.setStrength(20 + s * 66);
  };

  // ======================================================================================= Partikel (wie in Zunora Fitness)
  const P = W.P = {
    LEVELS: [['dezent', 'Dezent'], ['mittel', 'Mittel'], ['kraeftig', 'Kräftig']],
    KINDS: [['stern', 'Sterne'], ['punkt', 'Punkte'], ['blase', 'Blasen'], ['schnee', 'Schnee'], ['bluete', 'Blüten'], ['regen', 'Regen'], ['pixel', 'Pixel'], ['konfetti', 'Konfetti'], ['gluehwurm', 'Glühwürmchen'], ['funke', 'Funken'],
      ['herz', 'Herzen'], ['feuer', 'Feuer-Funken'], ['blatt', 'Blätter'], ['komet', 'Sterne mit Schweif'],
      ['glitzer', 'Glitzer'], ['noten', 'Musiknoten'], ['falter', 'Schmetterlinge'], ['wolke', 'Wölkchen'], ['bunt', 'Regenbogen-Punkte']],          // 1.4.0-beta.5
    EMOJI_SETS: ['💜✨', '🎉🥳', '❤️🧡💛', '🌸🌼', '🔥', '⚽', '🍕🍩', '🐱🐶', '⭐🌙', '👻🎃', '❄️⛄', '💸'],
    /** "emoji:🎉🥳" → einzelne Emojis (ganze Zeichen, damit ❤️ zusammenbleibt) */
    emojis(raw) {
      const s = String(raw || '').replace(/^emoji:/, '').trim(); if (!s) return ['✨'];
      const seg = typeof Intl !== 'undefined' && Intl.Segmenter ? [...new Intl.Segmenter('de', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment) : Array.from(s);
      const out = seg.filter((x) => x.trim()).slice(0, 8); return out.length ? out : ['✨'];
    },
    danceAt: 0, voiceLvl: 0, voiceAt: 0,
    dance() { P.danceAt = Date.now(); },
    voice(l) { const now = Date.now(); P.voiceLvl = Math.max(Math.min(1, Math.max(0, l)), P.voiceNow(now)); P.voiceAt = now; },
    voiceNow: (now = Date.now()) => Math.max(0, Math.min(1, P.voiceLvl * (1 - (now - P.voiceAt) / 450))),
    danceLevel: (now = Date.now()) => Math.max(0, Math.min(1, (1600 - (now - P.danceAt)) / 1600)),
    on: () => LS.get('zw-partikel', '0') === '1',
    level: () => LS.get('zw-partikel-stufe', 'mittel'),
    amount(always) {
      const calm = (root.ZLook && root.ZLook.calm) || matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!always && !P.on()) return 0; if (calm) return always ? 0.35 : 0;
      return { dezent: 0.45, kraeftig: 1.7 }[P.level()] || 1;
    },
    defaultKind: (w) => ({ 'zunora-hell': 'punkt', bausteine: 'konfetti', papier: 'blatt', unterwasser: 'blase', pixel: 'pixel', polarlicht: 'schnee', kirschbluete: 'bluete', neonstadt: 'regen', weltraum: 'komet' }[w] || 'stern'),
    kindNow() { const k = W.activeKey(), e = W.edit(k); return (e && e.p) || P.defaultKind(k); },
    flashAt: 0, typingAt: 0, mouse: null,
    flash() { P.flashAt = Date.now(); }, typing() { P.typingAt = Date.now(); },
    flashLevel: (now = Date.now()) => Math.max(0, Math.min(1, (1400 - (now - P.flashAt)) / 1400)),
    tempo: (now = Date.now()) => 1 + (now - P.typingAt < 1500 ? 1.2 : 0) + P.flashLevel(now) * 1.5 + P.voiceNow(now) * 2.2 + P.danceLevel(now) * 1.2,
    swirl: (now = Date.now()) => P.flashLevel(now) + P.danceLevel(now) * 1.6,
    glow: (now = Date.now()) => Math.max(P.flashLevel(now), P.voiceNow(now) * 0.9),
    spec: (k) => (String(k).startsWith('emoji') ? [16, .01, -.07, .05, 9, 15] : { punkt: [30, .03, -.04, .05, 1.5, 3], blase: [24, 0, -.16, .05, 3, 9], schnee: [40, .02, .1, .05, 1.5, 3.5], bluete: [22, .06, .08, .05, 4, 7], regen: [46, -.06, .9, .04, 10, 22],
      pixel: [26, 0, -.06, .05, 3, 6], konfetti: [30, .02, .12, .08, 3, 6], gluehwurm: [22, 0, 0, .07, 2, 4.5], funke: [34, -.2, -.05, .08, 1.2, 3.2],
      herz: [20, .01, -.09, .05, 4, 8], feuer: [40, .01, -.34, .1, 1.6, 3.8], blatt: [18, .07, .07, .06, 5, 9], komet: [12, .38, .2, .06, 1.6, 3], glitzer: [30, 0, .02, .03, 2.5, 5], noten: [16, .02, -.08, .05, 6, 10], falter: [12, .05, -.03, .08, 5, 8], wolke: [8, .05, 0, .02, 14, 26], bunt: [36, 0, -.03, .05, 2, 4] }[k] || [34, 0, 0, .03, 1, 2.6]),
  };
  const LEAF = ['#7cb342', '#f9a825', '#ef6c00', '#c0ca33'], FIRE = ['#ffd54f', '#ff9800', '#ff5722'];
  /** Ein Teilchen zeichnen (Hintergrund und Funken). kind 'emoji' braucht emo (Liste). */
  W.drawOne = (g, kind, i, x, y, sz, col, a0, t, ph, vx, vy, emo) => {
    const tw = .55 + .45 * Math.sin(t * 2.2 + ph), A = (v) => Math.max(0, Math.min(1, v));
    g.globalAlpha = 1;
    switch (kind) {
      case 'blase': g.strokeStyle = col; g.globalAlpha = A(.45 * a0); g.lineWidth = .8; g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.stroke(); break;
      case 'schnee': g.fillStyle = '#fff'; g.globalAlpha = A(.75 * a0); g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill(); break;
      case 'bluete': g.save(); g.translate(x, y); g.rotate(t * .9 + ph); g.fillStyle = '#f48fb1'; g.globalAlpha = A(.75 * a0); g.beginPath(); g.ellipse(0, 0, sz, sz * .6, 0, 0, 6.283); g.fill(); g.restore(); break;
      case 'regen': g.strokeStyle = col; g.globalAlpha = A(.28 * a0); g.lineWidth = .8; g.beginPath(); g.moveTo(x, y); g.lineTo(x - sz * .15, y + sz); g.stroke(); break;
      case 'pixel': g.fillStyle = col; g.globalAlpha = A(.5 * tw * a0); g.fillRect(x, y, sz, sz); break;
      case 'konfetti': g.save(); g.translate(x, y); g.rotate(t * 1.6 + ph); g.fillStyle = ['#e53935', '#ffc400', '#1e88e5', '#43a047'][Math.floor(ph * 10) % 4]; g.globalAlpha = A(.7 * a0); g.fillRect(-sz * .8, -sz * .4, sz * 1.6, sz * .8); g.restore(); break;
      case 'gluehwurm': { const gr = g.createRadialGradient(x, y, 0, x, y, sz * 4); gr.addColorStop(0, col); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.globalAlpha = A(.5 * a0 * tw); g.beginPath(); g.arc(x, y, sz * 4, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.globalAlpha = A(.8 * a0 * tw); g.beginPath(); g.arc(x, y, sz * .6, 0, 6.283); g.fill(); break; }
      case 'funke': g.fillStyle = col; g.globalAlpha = A(.25 * a0); g.beginPath(); g.arc(x, y, sz * 2.4, 0, 6.283); g.fill(); g.fillStyle = '#fff'; g.globalAlpha = A(.85 * a0); g.beginPath(); g.arc(x, y, sz * .7, 0, 6.283); g.fill(); break;
      case 'punkt': g.fillStyle = col; g.globalAlpha = A(.5 * a0); g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill(); break;
      case 'herz': g.save(); g.translate(x, y); g.rotate(Math.sin(t * 1.5 + ph) * .25); g.fillStyle = '#ff4f7b'; g.globalAlpha = A(.8 * a0); g.beginPath(); g.moveTo(0, sz * .9);
        g.bezierCurveTo(-sz * 1.6, -sz * .1, -sz * .7, -sz * 1.3, 0, -sz * .45); g.bezierCurveTo(sz * .7, -sz * 1.3, sz * 1.6, -sz * .1, 0, sz * .9); g.fill(); g.restore(); break;
      case 'feuer': { const c = FIRE[i % 3], gr = g.createRadialGradient(x, y, 0, x, y, sz * 3.2); gr.addColorStop(0, c); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.globalAlpha = A(.55 * a0 * tw); g.beginPath(); g.arc(x, y, sz * 3.2, 0, 6.283); g.fill();
        g.fillStyle = '#fff3c4'; g.globalAlpha = A(.9 * a0); g.beginPath(); g.arc(x, y, sz * .55, 0, 6.283); g.fill(); break; }
      case 'blatt': g.save(); g.translate(x, y); g.rotate(t * .7 + ph + Math.sin(t + ph) * .5); g.fillStyle = LEAF[i % 4]; g.globalAlpha = A(.8 * a0); g.beginPath(); g.moveTo(-sz, 0); g.quadraticCurveTo(0, -sz * .9, sz, 0); g.quadraticCurveTo(0, sz * .9, -sz, 0); g.fill(); g.restore(); break;
      case 'komet': { const len = Math.hypot(vx, vy) || .01, tx = x - vx / len * sz * 14, ty = y - vy / len * sz * 14, gr = g.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, 'transparent'); gr.addColorStop(1, col);
        g.strokeStyle = gr; g.globalAlpha = A(.6 * a0); g.lineWidth = sz * .9; g.lineCap = 'round'; g.beginPath(); g.moveTo(tx, ty); g.lineTo(x, y); g.stroke(); g.fillStyle = '#fff'; g.globalAlpha = A(.95 * a0); g.beginPath(); g.arc(x, y, sz * .9, 0, 6.283); g.fill(); break; }
      case 'glitzer': { const s2 = sz * (.6 + .8 * tw); g.strokeStyle = '#fff'; g.globalAlpha = A(.9 * a0 * tw); g.lineWidth = sz * .25; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - s2, y); g.lineTo(x + s2, y); g.moveTo(x, y - s2); g.lineTo(x, y + s2); g.stroke(); break; }
      case 'noten': g.globalAlpha = A(.8 * a0); g.fillStyle = col; g.font = Math.round(sz * 2.4) + 'px "Segoe UI Symbol", sans-serif'; g.textAlign = 'center'; g.fillText(i % 2 ? '♫' : '♪', x, y); break;
      case 'falter': { const fl = Math.abs(Math.sin(t * 8 + ph)); g.fillStyle = ['#ff7ab6', '#7cc4ff', '#ffc23d', '#b38cff'][i % 4]; g.globalAlpha = A(.85 * a0); g.beginPath(); g.ellipse(x - sz * (.1 + fl / 2), y, sz * (.1 + fl / 2), sz * .55, 0, 0, 6.283); g.ellipse(x + sz * (.1 + fl / 2), y, sz * (.1 + fl / 2), sz * .55, 0, 0, 6.283); g.fill(); break; }
      case 'wolke': g.fillStyle = '#fff'; g.globalAlpha = A(.22 * a0); g.beginPath(); g.arc(x, y, sz * .6, 0, 6.283); g.arc(x - sz * .6, y + sz * .15, sz * .45, 0, 6.283); g.arc(x + sz * .6, y + sz * .1, sz * .5, 0, 6.283); g.fill(); break;
      case 'bunt': g.fillStyle = `hsl(${Math.round((t * 40 + ph * 57 + i * 23) % 360)} 70% 60%)`; g.globalAlpha = A(.7 * a0); g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill(); break;
      case 'emoji': g.globalAlpha = A(.9 * a0); g.font = Math.round(sz * 2.6) + 'px "Segoe UI Emoji", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(emo[i % emo.length], x, y); break;
      default: g.fillStyle = html.getAttribute('data-theme') === 'light' && !html.classList.contains('zd-on') ? col : '#fff'; g.globalAlpha = A(tw * .8 * a0); g.beginPath(); g.arc(x, y, sz, 0, 6.283); g.fill();
    }
    g.globalAlpha = 1;
  };
  /** Ein Partikel-Feld auf einer Leinwand. opts: { always, amount, color, kind } → { stop() } */
  W.field = (cv, opts = {}) => {
    let raf = 0, last = 0, t = 0, sys = null, key = '';
    const g = cv.getContext('2d');
    const build = (raw, n) => { const [, vx, vy, sp, s0, s1] = P.spec(raw); const a = []; for (let i = 0; i < n; i++) a.push({ x: Math.random(), y: Math.random(), vx: vx + (Math.random() - .5) * sp * 2, vy: vy + (Math.random() - .5) * sp * 2, s: s0 + Math.random() * (s1 - s0), ph: Math.random() * 6.28 });
      const kind = String(raw).startsWith('emoji') ? 'emoji' : raw; return { kind, vx, vy, a, emo: kind === 'emoji' ? P.emojis(raw) : [] }; };
    const frame = (now) => {
      const am = opts.amount != null ? opts.amount : P.amount(!!opts.always);
      if (am <= 0 || !cv.isConnected) { g.clearRect(0, 0, cv.width, cv.height); raf = cv.isConnected ? requestAnimationFrame(frame) : 0; return; }
      const kind = opts.kind || P.kindNow(), n = Math.max(4, Math.round(P.spec(kind)[0] * am));
      if (!sys || key !== kind + n) { sys = build(kind, n); key = kind + n; }
      const dpr = devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
      if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt;
      const tempo = P.tempo(), glow = P.glow(), swirl = P.swirl(), sc = Math.min(w, h) || 1, r = cv.getBoundingClientRect();
      const m = P.mouse ? { x: (P.mouse.x - r.left) / (w || 1), y: (P.mouse.y - r.top) / (h || 1) } : null;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const col = opts.color || getComputedStyle(html).getPropertyValue('--accent').trim() || '#9b7bff';
      for (let i = 0; i < sys.a.length; i++) {
        const p = sys.a[i]; let ax = 0, ay = 0;
        if (sys.kind === 'gluehwurm') { ax = Math.sin(t * .7 + p.ph) * .02; ay = Math.cos(t * .5 + p.ph * 1.3) * .02; }
        if (sys.kind === "blatt" || sys.kind === "herz" || sys.kind === "emoji" || sys.kind === "falter" || sys.kind === "noten") ax += Math.sin(t * 1.3 + p.ph) * .05;
        if (sys.kind === "feuer") ax += Math.sin(t * 9 + p.ph * 3) * .08;
        if (swirl > 0) { const dx = p.x - .5, dy = p.y - .5, d = Math.hypot(dx, dy) || 1; ax += -dy / d * .25 * swirl; ay += dx / d * .25 * swirl; }
        if (m) { const dx = (p.x - m.x) * w, dy = (p.y - m.y) * h, d2 = dx * dx + dy * dy, rad = sc * .22; if (d2 < rad * rad && d2 > 1) { const d = Math.sqrt(d2), f = (1 - d / rad) * 2.4; ax += dx / d * f; ay += dy / d * f; } }
        p.vx += ax * dt * 3; p.vy += ay * dt * 3; p.vx += (sys.vx - p.vx) * dt * .6; p.vy += (sys.vy - p.vy) * dt * .6;
        p.x += p.vx * sc * dt * tempo * .5 / (w || 1); p.y += p.vy * sc * dt * tempo * .5 / (h || 1);
        if (p.x < -.1 || p.x > 1.1 || p.y < -.1 || p.y > 1.1 || (sys.kind === "feuer" && p.y < .35 && Math.random() < dt * 2)) { p.x = Math.random(); p.y = Math.random(); if (sys.vx > .2) { if (Math.random() < .5) p.x = -.05; else p.y = -.05; } else if (sys.vy > .05) p.y = -.05; else if (sys.vy < -.05) p.y = 1.05; if (sys.vx < -.1) p.x = 1.05; }
        W.drawOne(g, sys.kind, i, p.x * w, p.y * h, p.s * (1 + glow * .5) * .55, col, Math.min(1, 1 + glow * .8), t, p.ph, p.vx, p.vy, sys.emo);
      }
      g.globalAlpha = 1;
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return { stop() { cancelAnimationFrame(raf); raf = 0; } };
  };
  // Maus/Finger, neue Nachrichten, Schreiben
  addEventListener('pointermove', (e) => { P.mouse = { x: e.clientX, y: e.clientY }; }, true);
  addEventListener('pointerleave', () => { P.mouse = null; }, true);
  document.addEventListener('mouseleave', () => { P.mouse = null; });
  document.addEventListener('input', (e) => { if (e.target && e.target.id === 'mInput') P.typing(); }, true);
  const S = root.ZM && root.ZM.Store;
  if (S && S.onLive && !S._zw) {
    S._zw = true; const ol = S.onLive.bind(S);
    S.onLive = async function (ch) { try { if (ch && ch.table === 'messages' && ch.type === 'INSERT' && ch.record && ch.record.sender_id && root.ZM.Api && ch.record.sender_id !== root.ZM.Api.userId) P.flash(); } catch (e) { } return ol(ch); };
  }
  /** Ebenen anlegen: App-Hintergrund, Chat, Anruf (Anruf immer an) */
  const layers = new Map();
  function ensureLayer(id, parent, always, before) {
    if (!parent) return;
    let cv = parent.querySelector(':scope > canvas.zw-p[data-id="' + id + '"]');
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'zw-p'; cv.dataset.id = id;
      if (before) parent.insertBefore(cv, parent.firstChild); else parent.appendChild(cv);
      const old = layers.get(id); if (old) old.stop();
      layers.set(id, W.field(cv, { always }));
    }
  }
  W.layers = () => {
    ensureLayer('app', document.body, false, true);
    const ml = document.getElementById('mList'); if (ml && ml.parentElement) ensureLayer('chat', ml.parentElement, false, true);
    const call = document.getElementById('callScreen'); if (call) ensureLayer('call', call, true, true);
  };
  setInterval(W.layers, 1200);

  // ======================================================================================= Seite „Design"
  const DS = D();
  if (DS && !DS._zw) {
    DS._zw = true;
    const os = DS.settings, ow = DS.wire, osec = DS.sections;
    DS.settings = function (body) {
      os(body);
      // „Hell oder dunkel" und die alte Welten-/Animationen-Liste entfallen: alles steckt jetzt in den Welten
      const d = body.design || ''; const a = d.indexOf('<div class="cat" style="padding-left:0;margin-top:14px">' + T('Chats'));
      const b = d.indexOf('<div class="cat" style="padding-left:0;margin-top:18px">' + T('App-Design'));
      const chats = a >= 0 && b > a ? d.slice(a, b) : '';
      const k = W.activeKey(), w = W.byKey(k) || W.ZUNORA[0];
      // beta.6: Design in Reitern — Welt · Chats · App-Symbol · Feinschliff (Plus)
      const dtab = LS.get('zm-design-tab', 'welt'), dt = (k) => (dtab === k ? '' : ' hidden');
      const DT = [['welt', 'Welt'], ['chats', 'Chats'], ['symbol', 'App-Symbol']].concat(root.ZPlus && root.ZPlus.active() ? [['fein', 'Feinschliff']] : []);
      body.design = `<div class="dtabs">${DT.map(([k, n]) => `<button class="${dtab === k ? 'on' : ''}" data-dtab="${k}">${T(n)}</button>`).join('')}</div><div class="dpanel${dt('welt')}" data-dp="welt">
        <div class="cat" style="padding-left:0;margin-top:14px">${T('Design-Welt')}</div><p class="small muted" style="margin:0 0 6px">${T('Farben, Hintergrund, Sprechblasen, Schrift, Animationen und Partikel der ganzen App. Die Zunora-Welten sind kostenlos.')}</p>
        <div class="kcard zw-card" data-zwopen="1" style="cursor:pointer;display:flex;gap:12px;align-items:center">${thumb(w, 64, 92)}<div style="flex:1"><b>${esc(w.emoji + ' ' + T(w.title))}</b><div class="small" style="color:var(--accent)">${T('Aktiv')}${W.edit(k) ? ' · ' + T('bearbeitet') : ''}</div><div class="small muted">${T('Alle Welten ansehen, suchen und bearbeiten')}</div></div><span class="muted">›</span></div>
        <div class="cat" style="padding-left:0;margin-top:14px">${T('Zunora-Look')}</div><p class="small muted" style="margin:0 0 6px">${T('Glas, Liquid und Animationen bleiben immer zusammen an — hier nur sanfter oder kräftiger.')}</p>
        <div style="display:flex;gap:10px;align-items:center"><span class="small muted">${T('Sanft')}</span><input type="range" id="zwLook" min="0" max="100" value="${W.look()}" style="flex:1"><span class="small muted">${T('Kräftig')}</span></div>
        <div class="cat" style="padding-left:0;margin-top:14px">${T('Partikel')}</div>
        <label class="small chk"><input type="checkbox" id="zwPart" ${P.on() ? 'checked' : ''}> <span>${T('Schwebende Teilchen passend zur Welt — im App-Hintergrund und im Chat. Die Maus schiebt sie weg, neue Nachrichten lassen sie aufleuchten, Reaktionen lassen sie tanzen, im Anruf und bei Sprachnachrichten bewegen sie sich im Takt der Stimme. Im Anruf sind sie immer an.')}</span></label>
        <div class="chips" style="margin-top:6px">${P.LEVELS.map(([x, l]) => `<button class="chip ${P.level() === x ? 'on' : ''}" data-zwlvl="${x}">${T(l)}</button>`).join('')}</div>
        <label class="small chk" style="margin-top:8px"><input type="checkbox" id="zwFunken" ${LS.get("zw-funken", "1") === "1" ? "checked" : ""}> <span>${T("Funken beim Senden")} — ${T("Beim Senden schießen Teilchen aus dem Knopf, bei Reaktionen springen die Emojis heraus — auch wenn die schwebenden Partikel aus sind.")}</span></label>
        <div class="zw-prev"><canvas id="zwPrev"></canvas><span>${T('Vorschau · mit der Maus darüber fahren · klicken = neue Nachricht')}</span></div>
        </div><div class="dpanel${dt('chats')}" data-dp="chats"><div class="kcard" style="margin-top:6px"><b>${T('So gilt es')}</b><div class="small muted">${T('1. Dein Design für einen Chat (im Chat → Chat-Design)  ·  2. Dein Design für alle Chats  ·  3. Das App-Design. Andere sehen davon nichts.')}</div></div>${chats}</div><div class="dpanel${dt('symbol')}" data-dp="symbol"><!--ZM-SYMBOL--></div>`;
    };
    DS.sections = function (list) {
      const out = osec(list);
      out.forEach((x) => { if (x[0] === 'design') { const w = W.byKey(W.activeKey()); x[3] = (w ? T(w.title) : 'Zunora') + ' · ' + T('Welten, Partikel, Chats'); } });
      return out;
    };
    DS.wire = function (el, page, H) {
      W.H = H;
      ow(el, page, H);
      if (page !== 'design') return;
      el.querySelectorAll('[data-dtab]').forEach((b) => b.onclick = () => { LS.set('zm-design-tab', b.dataset.dtab); el.querySelectorAll('[data-dtab]').forEach((x) => x.classList.toggle('on', x === b)); el.querySelectorAll('[data-dp]').forEach((p) => p.classList.toggle('hidden', p.dataset.dp !== b.dataset.dtab)); });
      el.querySelectorAll('[data-zwopen]').forEach((b) => b.onclick = () => worldsPage(H));
      el.querySelectorAll('canvas[data-zwmini]').forEach((c) => requestAnimationFrame(() => paintThumb(c)));
      const lk = el.querySelector('#zwLook'); if (lk) lk.onchange = () => W.setLook(+lk.value);
      const pt = el.querySelector('#zwPart'); if (pt) pt.onchange = () => { LS.set('zw-partikel', pt.checked ? '1' : '0'); };
      const fu = el.querySelector("#zwFunken"); if (fu) fu.onchange = () => LS.set("zw-funken", fu.checked ? "1" : "0");
      el.querySelectorAll('[data-zwlvl]').forEach((b) => b.onclick = () => { LS.set('zw-partikel-stufe', b.dataset.zwlvl); el.querySelectorAll('[data-zwlvl]').forEach((x) => x.classList.toggle('on', x === b)); });
      const pv = el.querySelector('#zwPrev'); if (pv) { W.field(pv, { always: true, amount: 1, color: '#fff' }); pv.parentElement.onclick = () => P.flash(); }
    };
  }

  // ---- Bildchen einer Welt
  function thumb(w, wd, ht) {
    if (w.look) return `<canvas data-zwmini="${w.key}" style="width:${wd}px;height:${ht}px;border-radius:14px;flex:0 0 auto"></canvas>`;
    const [a, b, t] = { hell: ['#f3eeff', '#dce8ff', '#2a2540'], dunkel: ['#1a1645', '#2a1f6b', '#fff'], schwarz: ['#000', '#15121f', '#fff'] }[w.theme] || ['#f3eeff', '#1a1645', '#fff'];
    const e = W.edit(w.key), acc = (e && e.a) || '#7c5cff';
    return `<div class="zw-zthumb" style="width:${wd}px;height:${ht}px;background:linear-gradient(160deg,${a},${b});color:${t}"><i style="background:${t}33"></i><i class="me" style="background:${acc}"></i><i style="background:${t}38"></i><b>${w.emoji}</b></div>`;
  }
  function paintThumb(c) { const w = W.byKey(c.dataset.zwmini); if (!w || !w.look || !D()) return; D().paint(c, edited(w.look), 0.5, true); }
  function edited(l) {
    const e = plus() || (D().trialKey && D().trialKey() === l.key) ? W.edit(l.key) : null; if (!e) return l;
    const v = Object.assign({}, l.v); if (e.a) { v.accent = e.a; v.out = `linear-gradient(135deg,${e.a},${e.a2 || e.a})`; } if (e.a2) v.accent2 = e.a2; if (e.o) v.in = e.o;
    return Object.assign({}, l, { v, fx: e.fx || l.fx, nav: e.nav || l.nav });
  }

  // ---- Seite: alle Welten mit Suche
  function worldsPage(H) {
    const ov = document.createElement('div'); ov.className = 'zw-page';
    ov.innerHTML = `<div class="zw-head"><button class="ico" data-zwx>‹</button><b>${T('Design-Welten')}</b></div><input class="search" id="zwQ" placeholder="🔍 ${esc(T('Welt suchen …'))}"><div class="zw-list" id="zwList"></div>`;
    document.body.appendChild(ov);
    const draw = () => {
      const list = W.search(ov.querySelector('#zwQ').value), act = W.activeKey();
      ov.querySelector('#zwList').innerHTML = [[true, 'Kostenlos'], [false, 'Mit Zunora Plus']].map(([free, head]) => {
        const part = list.filter((w) => !!w.free === free); if (!part.length) return '';
        return `<div class="cat" style="padding-left:0;margin-top:12px">${T(head)}</div><div class="zw-grid">${part.map((w) => `<button class="zw-tile ${w.key === act ? 'on' : ''}" data-zww="${w.key}">${thumb(w, 150, 200)}
          <div class="small">${esc(w.emoji + ' ' + T(w.title))}</div><div class="small muted">${w.key === act ? '✓ ' + T('Aktiv') : w.free ? T('Kostenlos') : plus() ? 'Plus' : '✦ Plus · ' + T('ausprobieren')}${W.edit(w.key) ? ' · ' + T('bearbeitet') : ''}</div></button>`).join('')}</div>`;
      }).join('') || `<p class="muted small" style="padding:14px">${T('Keine Welt gefunden.')}</p>`;
      ov.querySelectorAll('canvas[data-zwmini]').forEach((c) => requestAnimationFrame(() => paintThumb(c)));
      ov.querySelectorAll('[data-zww]').forEach((b) => b.onclick = () => worldSheet(W.byKey(b.dataset.zww), H, () => { ov.remove(); }, draw));
    };
    ov.querySelector('#zwQ').oninput = draw; ov.querySelector('[data-zwx]').onclick = () => ov.remove();
    draw(); setTimeout(() => ov.querySelector('#zwQ').focus(), 30);
  }
  // ---- Blatt: Vorschau, Übernehmen, Bearbeiten
  function worldSheet(w, H, closePage, redraw) {
    const ov = document.createElement('div'); ov.className = 'zw-sheet';
    const on = W.activeKey() === w.key;
    ov.innerHTML = `<div class="in"><h3>${esc(w.emoji + ' ' + T(w.title))}</h3><p class="small muted">${esc(T(w.desc))}</p>${w.look ? '<canvas id="zwBig" style="width:100%;height:300px;border-radius:18px"></canvas>' : thumb(w, 520, 220).replace('width:520px', 'width:100%')}
      <div class="rowb" style="margin-top:12px">${on ? `<span class="small" style="color:var(--accent)">✓ ${T('Diese Welt ist aktiv')}</span>` : w.free || plus() ? `<button class="btn" data-zwgo>${T('Übernehmen')}</button>` : `<button class="btn" data-zwgo>${T('2 Minuten ausprobieren')}</button><button class="btn ghost" data-zwplus>${T('Mit Zunora Plus behalten')}</button>`}
      <button class="btn ghost" data-zwedit>${T('Bearbeiten')}</button><button class="btn ghost" data-zwclose>${T('Schließen')}</button></div></div>`;
    document.body.appendChild(ov);
    let raf = 0; const big = ov.querySelector('#zwBig'), t0 = performance.now();
    if (big) { const loop = (n) => { if (!big.isConnected) return; D().paint(big, edited(w.look), (n - t0) / 1000, true); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
    const close = () => { cancelAnimationFrame(raf); ov.remove(); };
    ov.onclick = (e) => { if (e.target === ov) close(); };
    ov.querySelector('[data-zwclose]').onclick = close;
    const go = ov.querySelector('[data-zwgo]'); if (go) go.onclick = () => { close(); closePage(); W.apply(w); };
    const pl = ov.querySelector('[data-zwplus]'); if (pl) pl.onclick = () => { close(); closePage(); const b = document.querySelector('[data-setpage="plus"]'); if (b) b.click(); };
    ov.querySelector('[data-zwedit]').onclick = () => { close(); editor(w, H, redraw); };
  }
  // ---- Bearbeiten
  function editor(w, H, redraw) {
    let e = Object.assign({ a: "", a2: "", o: "", fx: "", nav: "", p: "", t: "", sh: "", pg: "", sd: "", ls: "", b: "" }, W.edit(w.key) || {});
    W.preview = { key: w.key, get e() { return e; } }; W.applyGlass();
    const ov = document.createElement('div'); ov.className = 'zw-page';
    document.body.appendChild(ov);
    const chips = (list, cur, key, locked) => `<div class="chips">${list.map(([k, l]) => `<button class="chip ${cur === k ? 'on' : ''}" data-zwset="${key}" data-v="${k}">${locked && k ? '✦ ' : ''}${esc(T(l))}</button>`).join('')}</div>`;
    const sw = (list, cur, key, locked) => `<div class="zw-sw"><button class="${!cur ? 'on' : ''}" data-zwset="${key}" data-v="">Std</button>${list.map((c) => `<button class="${cur === c ? 'on' : ''}" style="background:${c}" data-zwset="${key}" data-v="${c}">${locked ? '✦' : ''}</button>`).join('')}</div>`;
    let pf = null, raf = 0, advOpen = false;          // beta.6: „Erweitert" bleibt beim Neuzeichnen offen
    const draw = () => {
      const p = plus(), lk = !p, ds = D();
      ov.innerHTML = `<div class="zw-head"><button class="ico" data-zwx>‹</button><b>${esc(T('{0} bearbeiten').replace('{0}', T(w.title)))}</b></div>
        <div class="zw-edit"><div class="zw-eprev">${w.look ? '<canvas id="zwEp" style="width:100%;height:240px;border-radius:18px"></canvas>' : thumb(w, 400, 240).replace('width:400px', 'width:100%')}<canvas id="zwEpp" class="zw-pp"></canvas></div>
        ${lk ? `<p class="small" style="color:var(--accent)">✦ ${T('Farben und Antipp-Animationen ändern geht mit Zunora Plus — Partikel, Glas und die übrigen Animationen kann jeder einstellen.')}</p>` : ''}
        <div class="cat" style="padding-left:0">${T('Akzentfarbe')}</div>${sw(W.SWATCHES, e.a, 'a', lk)}
        ${w.look ? `<div class="cat" style="padding-left:0">${T('Zweite Farbe (Verlauf der eigenen Blasen)')}</div>${sw(W.SWATCHES, e.a2, 'a2', lk)}` : ''}
        <div class="cat" style="padding-left:0">${T('Fremde Sprechblasen')}</div>${sw(W.SWATCH_OTHER, e.o, 'o', lk)}
        <div class="cat" style="padding-left:0">${T('Partikel')}</div>${chips([['', 'Passend zur Welt']].concat(P.KINDS, [['emoji:', 'Eigene Emojis']]), String(e.p).startsWith('emoji:') ? 'emoji:' : e.p, 'p', false)}
        ${String(e.p).startsWith('emoji:') ? `<div class="small muted">${T('Deine Emojis (bis zu 8) — als Partikel und als Funken beim Senden')}</div><input id="zwEmo" maxlength="40" value="${esc(String(e.p).slice(6))}" style="width:100%;font-size:20px;margin:4px 0 6px">
          ${chips(P.EMOJI_SETS.map((s) => ['emoji:' + s, s]), e.p, 'p', false)}` : ''}
        ${P.on() ? '' : `<p class="small muted">${T('Partikel sind gerade aus — einschalten unter Design → Partikel. Im Anruf sind sie immer an.')}</p>`}
        <details class="zw-adv" ${advOpen ? 'open' : ''}><summary><b>${T('Erweitert')}</b><span class="small muted">${T('Antippen, Menüleiste, Funken, Glas, Senden, Chat-Liste')}</span></summary>
        <div class="cat" style="padding-left:0">${T('Animation beim Antippen')}</div>${chips([['', 'Passend zur Welt'], ['wasser', 'Wasserwellen']].concat((ds.KINDS || []).map((x) => [x[0], x[1]])), e.fx, 'fx', lk)}
        <div class="cat" style="padding-left:0">${T('Animation in der Seitenleiste')}</div>${chips([['', 'Passend zur Welt']].concat(ds.NAV || []), e.nav, 'nav', lk)}
        <label class="small chk"><input type="checkbox" id="zwBurst" ${e.b !== 'aus' ? 'checked' : ''}> <span>${T('Funken beim Senden und Reagieren')} — ${T('Teilchen schießen aus dem Senden-Knopf, Reaktionen lassen die Partikel tanzen.')}</span></label>
        <div class="cat" style="padding-left:0">${T('Liquid Glass')}</div><p class="small muted" style="margin:0 0 4px">${T('Wie stark das Glas die Farbe der Welt annimmt — die Vorschau siehst du sofort an allen Glasflächen.')}</p>
        <div style="display:flex;gap:10px;align-items:center"><span class="small muted">${T('Klar')}</span><input type="range" id="zwTint" min="0" max="40" value="${e.t !== '' && e.t != null ? e.t : W.defTint(w.key)}" style="flex:1"><span class="small muted">${T('Farbig')}</span></div>
        <div class="small" style="margin-top:6px">${T('Schimmernde Kanten')}</div>${chips([['', 'Passend zur Welt']].concat(W.SHIMMERS), e.sh, 'sh', false)}
        <div class="cat" style="padding-left:0">${T('Beim Senden')}</div><p class="small muted" style="margin:0 0 4px">${T('Die neue Nachricht fliegt aus dem Eingabefeld in den Chat und federt an ihren Platz.')}</p>${chips([['', 'Passend zur Welt']].concat(W.SENDS), e.sd, 'sd', false)}
        <label class="small chk"><input type="checkbox" id="zwList" ${e.ls !== 'aus' ? 'checked' : ''}> <span>${T('Lebendige Chat-Liste')} — ${T('Neue Nachricht: der Chat gleitet nach oben und leuchtet kurz auf.')}</span></label>
        </details>
        <p class="small" id="zwMsg" style="color:var(--accent)"></p>
        <div class="rowb"><button class="btn ghost" data-zwstd>${T('Auf Standard')}</button><button class="btn" data-zwsave>${T('Speichern')}</button></div></div>`;
      const adv = ov.querySelector('.zw-adv'); if (adv) adv.ontoggle = () => { advOpen = adv.open; };
      const ep = ov.querySelector('#zwEp'), t0 = performance.now(); cancelAnimationFrame(raf);
      if (ep) { const look = Object.assign({}, w.look, { v: Object.assign({}, w.look.v, e.a ? { accent: e.a, out: `linear-gradient(135deg,${e.a},${e.a2 || e.a})` } : {}, e.a2 ? { accent2: e.a2 } : {}, e.o ? { in: e.o } : {}) });
        const loop = (n) => { if (!ep.isConnected) return; ds.paint(ep, look, (n - t0) / 1000, true); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop); }
      if (pf) pf.stop(); pf = W.field(ov.querySelector('#zwEpp'), { always: true, amount: 1, color: '#fff', kind: e.p || P.defaultKind(w.key) });
      ov.querySelector("[data-zwx]").onclick = () => { cancelAnimationFrame(raf); if (pf) pf.stop(); ov.remove(); W.preview = null; W.applyGlass(); if (redraw) redraw(); };
      const emo = ov.querySelector("#zwEmo"); if (emo) emo.onchange = () => { e.p = "emoji:" + (emo.value.trim() ? P.emojis(emo.value).join("") : ""); draw(); };
      const tn = ov.querySelector("#zwTint"); if (tn) tn.oninput = () => { e.t = +tn.value; W.applyGlass(); };
      const bu = ov.querySelector("#zwBurst"); if (bu) bu.onchange = () => { e.b = bu.checked ? "" : "aus"; if (bu.checked && W.burst) { const r = bu.getBoundingClientRect(); W.burst(r.left + 20, r.top, e.p || P.defaultKind(w.key), 18, true); } };
      const li = ov.querySelector("#zwList"); if (li) li.onchange = () => { e.ls = li.checked ? "" : "aus"; };
      W.applyGlass();
      ov.querySelectorAll('[data-zwset]').forEach((b) => b.onclick = () => {
        const k = b.dataset.zwset; let v = b.dataset.v;
        if (!W.FREE.includes(k) && !plus() && v) return;
        if (k === "p" && v === "emoji:") v = String(e.p).startsWith("emoji:") ? e.p : "emoji:💜✨";
        e[k] = v; if (k === 'fx' && v && v !== 'wasser' && ds.spawn) { const r = b.getBoundingClientRect(); ds.spawn(v, r.left + r.width / 2, r.top); }
        draw();
      });
      ov.querySelector("[data-zwstd]").onclick = () => { e = { a: "", a2: "", o: "", fx: "", nav: "", p: "", t: "", sh: "", pg: "", sd: "", ls: "", b: "" }; W.reset(w.key); draw(); ov.querySelector('#zwMsg').textContent = '✓ ' + T('Auf Standard zurückgesetzt'); };
      ov.querySelector('[data-zwsave]').onclick = () => {
        W.save(w.key, plus() ? e : W.freeOf(e));
        ov.querySelector('#zwMsg').textContent = '✓ ' + T('Gespeichert') + (W.activeKey() !== w.key ? ' · ' + T('Übernimm die Welt, damit es gilt.') : '');
        if (H) H.renderAll();
      };
    };
    draw();
  }

  // ---- Aussehen
  const css = document.createElement('style');
  css.textContent = `canvas.zw-p{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:0}
body>canvas.zw-p[data-id=app]{position:fixed;z-index:0}
#mList,.call .grid,.call .top,.call .bar{position:relative;z-index:1}
.zw-zthumb{border-radius:14px;padding:8px;display:flex;flex-direction:column;gap:5px;box-sizing:border-box;flex:0 0 auto;position:relative;overflow:hidden}.zw-zthumb i{display:block;height:10px;border-radius:6px;width:70%}.zw-zthumb i.me{align-self:flex-end;width:60%}.zw-zthumb b{position:absolute;bottom:6px;left:0;right:0;text-align:center}
.zw-prev{position:relative;height:110px;border-radius:16px;overflow:hidden;margin-top:8px;background:linear-gradient(135deg,var(--accent),transparent);cursor:pointer}.zw-prev canvas{position:absolute;inset:0;width:100%;height:100%}.zw-prev span{position:absolute;left:0;right:0;bottom:8px;text-align:center;color:#fff;font-size:12px}
.zw-page{position:fixed;inset:0;z-index:70;background:var(--bg);color:var(--text);overflow:auto;padding:0 18px 30px}.zw-head{display:flex;align-items:center;gap:8px;padding:12px 0;position:sticky;top:0;background:var(--bg);z-index:2}.zw-head .ico{font-size:22px}
.zw-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(160px,1fr));gap:12px}.zw-tile{background:none;border:0;color:inherit;text-align:left;cursor:pointer;padding:0}.zw-tile canvas,.zw-tile .zw-zthumb{width:100%!important;height:200px!important;border-radius:16px;border:3px solid transparent}.zw-tile.on canvas,.zw-tile.on .zw-zthumb{border-color:var(--text)}
.zw-sheet{position:fixed;inset:0;z-index:80;background:#0008;display:flex;align-items:flex-end;justify-content:center}.zw-sheet .in{background:var(--panel);backdrop-filter:blur(22px);border-radius:22px 22px 0 0;padding:18px;width:min(620px,100%)}
.zw-edit{max-width:760px}.zw-eprev{position:relative}.zw-pp{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;border-radius:18px}
.zw-sw{display:flex;gap:8px;flex-wrap:wrap;margin:6px 0 10px}.zw-sw button{width:34px;height:34px;border-radius:50%;border:2px solid var(--line);cursor:pointer;color:#fff;font-size:11px;background:var(--panel2)}.zw-sw button.on{border:3px solid var(--text)}`;
  document.head.appendChild(css);
  W.paintColors(); W.applyLook();
})(window);
