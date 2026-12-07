/* Zunora Messenger am PC — 1.4.0-beta.2 (wie am Handy: MWelten.kt / MMotion.kt / ZGlassFx):
   • Funken: beim Senden schießen Teilchen der Welt aus dem Senden-Knopf, bei Reaktionen springen die Emojis heraus, Partikel tanzen.
   • Stimme: im Anruf und bei Sprachnachrichten bewegen sich die Partikel im Takt der Lautstärke.
   • Liquid Glass je Welt: Tönung in der Weltfarbe + schimmernde Kanten (Weltfarben oder Regenbogen).
   • Animationen je Welt: Seitenwechsel (Gleiten, Zoom, Zoom aus dem Bild, Morphen …), Senden (fliegen & federn), lebendige Chat-Liste.
   Alles im Welt-Bearbeiten einstellbar und abschaltbar; ohne Plus gelten die freien Teile. Wird nach welten.js geladen. */
(function (root) {
  const W = root.ZMWelten; if (!W || W._b2) return; W._b2 = true;
  const P = W.P, html = document.documentElement;
  const LS = { get: (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v; } catch (e) { return d; } } };
  const plus = () => !!(root.ZPlus && root.ZPlus.active && root.ZPlus.active());
  const calm = () => (root.ZLook && root.ZLook.calm) || matchMedia('(prefers-reduced-motion: reduce)').matches || html.classList.contains('eco');

  // ======================================================================================= Einstellungen je Welt
  W.FREE = ['p', 't', 'sh', 'pg', 'sd', 'ls', 'b'];
  W.freeOf = (e) => { const o = {}; W.FREE.forEach((k) => { if (e && e[k] !== undefined) o[k] = e[k]; }); return o; };
  W.defTint = (k) => (String(k).startsWith('zunora-') ? 0 : 12);
  W.defShimmer = () => 'aus';          // schimmernde Kanten überall aus (Nutzer 29.11.: zu sehr Gaming) — einschalten nur im Bearbeiten
  W.SHIMMERS = [['aus', 'Aus'], ['welt', 'In Weltfarben'], ['regenbogen', 'Regenbogen']];
  W.PAGES = [['gleiten', 'Gleiten'], ['blende', 'Überblenden'], ['zoom', 'Zoom'], ['zoombild', 'Zoom aus dem Bild'], ['morph', 'Morphen'], ['aus', 'Aus']];
  W.SENDS = [['flug', 'Fliegen & federn'], ['feder', 'Nur federn'], ['aus', 'Aus']];
  /** gilt gerade (im Bearbeiten: die noch nicht gespeicherten Werte der bearbeiteten Welt) */
  W.cur = () => {
    if (W.preview) return { key: W.preview.key, e: W.preview.e || {} };
    const k = W.activeKey(), e = W.edit(k) || {};
    return { key: k, e: plus() || (root.ZMDesign && root.ZMDesign.trialKey && root.ZMDesign.trialKey() === k) ? e : W.freeOf(e) };
  };
  const os = W.save; W.save = (k, e) => { os(k, e); W.applyGlass(); };

  // ======================================================================================= Liquid Glass: Tönung + schimmernde Kanten
  const GLASS = '.zm-list header,.zm-main .head,.composer,.kcard,.kgroup,.navpill,.zm-list .search,.zw-card,.dlg';
  let shimRaf = 0, shimMode = 0;
  W.applyGlass = () => {
    const { key, e } = W.cur();
    const tint = Math.max(0, Math.min(40, e.t !== '' && e.t != null ? +e.t : W.defTint(key)));
    const sh = { welt: 1, regenbogen: 2 }[e.sh || W.defShimmer(key)] || 0;
    shimMode = calm() ? 0 : sh;
    let st = document.getElementById('zw-glas'); if (!st) { st = document.createElement('style'); st.id = 'zw-glas'; document.head.appendChild(st); }
    const parts = [];
    if (shimMode) parts.push('inset 0 0 0 1.5px var(--zw-s1)', '0 0 16px -5px var(--zw-s2)');
    if (tint > 0) parts.push(`inset 0 0 0 3000px color-mix(in srgb, var(--accent) ${tint}%, transparent)`);
    st.textContent = parts.length ? `${GLASS}{box-shadow:${parts.join(',')}!important}` : '';
    cancelAnimationFrame(shimRaf);
    if (shimMode) { let last = 0; const loop = (n) => { if (n - last > 50) { last = n; paintShim(n / 9000 % 1); } shimRaf = requestAnimationFrame(loop); }; shimRaf = requestAnimationFrame(loop); }
  };
  function paintShim(ph) {
    let a, b;
    if (shimMode === 2) { a = `hsl(${Math.round(ph * 360)} 85% 65%)`; b = `hsl(${Math.round(ph * 360 + 120)} 85% 65%)`; }
    else { const m = Math.round((0.5 + 0.5 * Math.sin(ph * 6.283)) * 100); a = `color-mix(in srgb, var(--accent) ${m}%, var(--accent2, var(--accent)))`; b = `color-mix(in srgb, var(--accent2, var(--accent)) ${m}%, var(--accent))`; }
    html.style.setProperty('--zw-s1', a); html.style.setProperty('--zw-s2', b);
  }

  // ======================================================================================= Funken (Senden, Reaktionen)
  let fcv = null, fparts = [], fraf = 0;
  const funkenOn = () => LS.get('zw-funken', '1') === '1' && W.cur().e.b !== 'aus' && !calm();
  W.burst = (x, y, raw, n, up) => {
    if (!fcv || !fcv.isConnected) { fcv = document.createElement('canvas'); fcv.className = 'zw-funken'; document.body.appendChild(fcv); }
    const kind = String(raw).startsWith('emoji') ? 'emoji' : raw, emo = kind === 'emoji' ? P.emojis(raw) : [], [, , , , s0, s1] = P.spec(raw), now = performance.now();
    for (let i = 0; i < n; i++) {
      const ang = up ? (-Math.PI * 0.62 + (Math.random() - 0.5) * 1.5) : (-Math.PI / 2 + (Math.random() - 0.5) * 2.4), sp = 0.45 + Math.random() * 0.55;
      fparts.push({ x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, s: (s0 + Math.random() * (s1 - s0)) * (kind === 'emoji' ? 1 : 1.4), ph: Math.random() * 6.28, born: now + i * 10, life: 900 + Math.random() * 500, kind, emo, i });
    }
    if (fparts.length > 160) fparts = fparts.slice(-120);
    if (!fraf) { let last = 0; const loop = (t) => {
      const dpr = devicePixelRatio || 1, w = innerWidth, h = innerHeight; if (fcv.width !== Math.round(w * dpr)) { fcv.width = Math.round(w * dpr); fcv.height = Math.round(h * dpr); }
      const dt = last ? Math.min(0.05, (t - last) / 1000) : 0.016; last = t;
      const g = fcv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
      const col = getComputedStyle(html).getPropertyValue('--accent').trim() || '#9b7bff';
      fparts = fparts.filter((p) => t - p.born < p.life);
      for (const p of fparts) { if (t < p.born) continue; p.x += p.vx * dt * 520; p.y += p.vy * dt * 520; p.vy += dt * 0.9; p.vx *= (1 - dt * 1.2);
        const life = Math.min(1, (t - p.born) / p.life); W.drawOne(g, p.kind, p.i, p.x, p.y, p.s * 0.75 * (1 - life * 0.3), col, 1 - life * life, life * 3, p.ph, p.vx, p.vy, p.emo); }
      fraf = fparts.length ? requestAnimationFrame(loop) : 0; if (!fraf) g.clearRect(0, 0, w, h);
    }; fraf = requestAnimationFrame(loop); }
  };
  W.sentAt = 0;
  /** aus ui.js send(): rect = Senden-Knopf */
  W.sent = (rect) => { W.sentAt = Date.now(); if (rect && funkenOn()) W.burst(rect.left + rect.width / 2, rect.top + rect.height / 2, P.kindNow(), 22, true); };
  const S = root.ZM && root.ZM.Store, Api = root.ZM && root.ZM.Api;
  if (S && S.react && !S._zwr) {
    S._zwr = true; const orig = S.react.bind(S);
    S.react = async function (m, emoji) {
      try { const mine = m.reactions && m.reactions[emoji] && m.reactions[emoji].has(Api.userId); if (!mine) { P.dance(); if (funkenOn()) { const at = P.mouse || { x: innerWidth / 2, y: innerHeight * 0.6 }; W.burst(at.x, at.y, 'emoji:' + emoji, 12, false); } } } catch (e) { }
      return orig(m, emoji);
    };
  }

  // ======================================================================================= Chat-Liste lebendig + Partikel tanzen bei fremden Reaktionen
  const bumped = new Map(), done = new Set(), started = new Map();
  if (S && S.onLive && !S._zwb) {
    S._zwb = true; const ol = S.onLive.bind(S);
    S.onLive = async function (ch) {
      try {
        if (ch && ch.type === 'INSERT' && ch.record) {
          if (ch.table === 'messages' && ch.record.chat_id) bumped.set(ch.record.chat_id, Date.now());
          if (ch.table === 'reactions' && Api && ch.record.user_id !== Api.userId) P.dance();
        }
      } catch (e) { }
      setTimeout(() => markRows(document), 120);          // auch wenn die Liste nicht neu gezeichnet wird
      return ol(ch);
    };
  }
  const listLive = () => !calm() && W.cur().e.ls !== 'aus';
  function markRows(rootEl) {
    if (!listLive()) return;
    const now = Date.now();
    rootEl.querySelectorAll('.zm-list [data-chat]').forEach((r) => {
      const t = bumped.get(r.dataset.chat); if (!t || now - t > 3500) return;
      // Die Liste wird oft neu gezeichnet: eine neue Zeile setzt das Aufleuchten dort fort, wo es war (statt neu zu beginnen)
      const k = r.dataset.chat + '|' + t; if (!done.has(k)) { done.add(k); started.set(k, now); }
      const s0 = started.get(k) || now; if (now - s0 > 1300 || r.classList.contains('zw-bump')) return;
      r.style.animationDelay = -(now - s0) + 'ms'; r.classList.add('zw-bump');
    });
    if (done.size > 200) { done.clear(); started.clear(); }
  }

  // ======================================================================================= Senden: Nachricht fliegt aus dem Eingabefeld hoch
  const flown = new Set();
  function flyNew() {
    if (Date.now() - W.sentAt > 2500) return;
    const sd = calm() ? 'aus' : (W.cur().e.sd || 'flug'); if (sd === 'aus') return;
    const mine = document.querySelectorAll('#mList .bub.me[data-msg]'); const b = mine[mine.length - 1]; if (!b) return;
    const id = b.dataset.msg; if (flown.has(id)) return; flown.add(id);
    b.classList.add(sd === 'feder' ? 'zw-feder' : 'zw-fly'); setTimeout(() => b.classList.remove('zw-fly', 'zw-feder'), 900);
  }
  let moQ = 0;          // höchstens einmal pro Bild prüfen
  const mo = new MutationObserver(() => { if (moQ) return; moQ = requestAnimationFrame(() => { moQ = 0; flyNew(); markRows(document); }); });
  mo.observe(document.body, { childList: true, subtree: true });

  // ======================================================================================= Seitenwechsel beim Öffnen eines Chats
  let tap = null;
  document.addEventListener('pointerdown', (e) => { tap = { x: e.clientX, y: e.clientY, at: Date.now() }; }, true);
  document.addEventListener('click', (e) => {
    const row = e.target.closest && e.target.closest('.zm-list [data-chat]'); if (!row || calm()) return;
    const st = 'gleiten';          // 1.4.0-beta.5: keine Einstellung mehr (Nutzer) if (st === 'aus') return;
    requestAnimationFrame(() => {
      const main = document.querySelector('.zm-main'); if (!main) return;
      const r = main.getBoundingClientRect(), t = tap || { x: r.left, y: r.top + r.height / 3 };
      main.style.setProperty('--zw-ox', (t.x - r.left) + 'px'); main.style.setProperty('--zw-oy', (t.y - r.top) + 'px');
      main.classList.remove('zw-pg-gleiten', 'zw-pg-blende', 'zw-pg-zoom', 'zw-pg-zoombild', 'zw-pg-morph'); void main.offsetWidth;
      main.classList.add('zw-pg-' + st); setTimeout(() => main.classList.remove('zw-pg-' + st), 700);
    });
  }, true);

  // ======================================================================================= Stimme → Partikel (Anruf: Mikrofon + Gegenüber; Sprachnachrichten)
  let ac = null; const an = new WeakMap(), buf = new Uint8Array(256);
  function levelOf(stream, key) {
    try {
      if (!ac) ac = new (root.AudioContext || root.webkitAudioContext)();
      let a = an.get(key); if (!a) { const src = ac.createMediaStreamSource(stream); a = ac.createAnalyser(); a.fftSize = 256; src.connect(a); an.set(key, a); }
      a.getByteTimeDomainData(buf); let s = 0; for (let i = 0; i < buf.length; i++) { const v = (buf[i] - 128) / 128; s += v * v; }
      return Math.sqrt(s / buf.length);
    } catch (e) { return 0; }
  }
  setInterval(() => {
    if (calm()) return;
    let lv = 0;
    const C = root.ZMCall;
    if (C && C.local && C.local.getAudioTracks && C.local.getAudioTracks().some((t) => t.enabled && t.readyState === 'live')) lv = Math.max(lv, levelOf(C.local, C.local));
    document.querySelectorAll('audio').forEach((el) => {
      if (el.paused || el.muted) return;
      let s = el.srcObject; if (!s && el.captureStream) { try { s = el._zwCap || (el._zwCap = el.captureStream()); } catch (e) { s = null; } }
      if (s && s.getAudioTracks && s.getAudioTracks().length) lv = Math.max(lv, levelOf(s, el));
    });
    if (lv > 0.01) P.voice(Math.min(1, lv * 6));
  }, 110);

  // ======================================================================================= Aussehen
  const css = document.createElement('style');
  css.textContent = `canvas.zw-funken{position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:95}
.bub.zw-fly{animation:zwFly .62s cubic-bezier(.3,1.5,.5,1) both;transform-origin:100% 100%}
.bub.zw-feder{animation:zwFeder .55s cubic-bezier(.3,1.7,.5,1) both;transform-origin:100% 100%}
@keyframes zwFly{0%{transform:translate(26px,170px) scale(.62);opacity:0}35%{opacity:1}100%{transform:none;opacity:1}}
@keyframes zwFeder{0%{transform:scale(.62);opacity:0}40%{opacity:1}100%{transform:none}}
.zm-list [data-chat].zw-bump{animation:zwBump 1.3s ease-out both}
@keyframes zwBump{0%{transform:translateY(26px);background:color-mix(in srgb,var(--accent) 30%,transparent)}25%{transform:none}100%{background:transparent}}
.zm-main.zw-pg-gleiten{animation:zwPgSlide .42s cubic-bezier(.2,.9,.3,1)}
.zm-main.zw-pg-blende{animation:zwPgFade .3s ease-out}
.zm-main.zw-pg-zoom{animation:zwPgZoom .34s cubic-bezier(.2,.9,.3,1)}
.zm-main.zw-pg-zoombild{animation:zwPgZoomB .48s cubic-bezier(.2,1,.3,1);transform-origin:var(--zw-ox) var(--zw-oy)}
.zm-main.zw-pg-morph{animation:zwPgMorph .55s cubic-bezier(.3,1.35,.5,1);transform-origin:var(--zw-ox) var(--zw-oy)}
@keyframes zwPgSlide{from{transform:translateX(60px);opacity:0}}
@keyframes zwPgFade{from{opacity:0}}
@keyframes zwPgZoom{from{transform:scale(.9);opacity:0}}
@keyframes zwPgZoomB{from{transform:scale(.1);opacity:0}40%{opacity:1}}
@keyframes zwPgMorph{from{transform:scale(.82);border-radius:44px;opacity:0}60%{opacity:1}to{border-radius:inherit}}`;
  document.head.appendChild(css);
  W.applyGlass();
  if (root.ZMDesign && root.ZMDesign.apply && !root.ZMDesign._zwg) { root.ZMDesign._zwg = true; const oa = root.ZMDesign.apply; root.ZMDesign.apply = function () { const r = oa.apply(this, arguments); W.applyGlass(); return r; }; }
  const oap = W.apply; W.apply = (w) => { oap(w); W.applyGlass(); };
})(window);
