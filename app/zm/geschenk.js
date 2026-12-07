/* Zunora Messenger am PC — 1.4.0-beta.3: Zunora Plus geschenkt bekommen (Store Studio → „Plus schenken"), wie am Handy (MGift.kt).
   Beim Start und wenn das Fenster wieder nach vorn kommt: noch nicht gesehene Geschenke holen und ein Geschenk-Fenster mit Konfetti
   zeigen (wie lange, bis wann, Gruß, Absender). „Gesehen" geht an den Server, damit es nur einmal kommt. */
(function (root) {
  'use strict';
  const T = (s) => (root.ZLang && root.ZLang.t ? root.ZLang.t(s) : s);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const G = root.ZMGift = { queue: [], last: 0, showing: false };

  G.duration = (d) => d >= 18250 ? T('für immer') : d % 365 === 0 ? (d / 365 === 1 ? T('1 Jahr') : T('{0} Jahre').replace('{0}', d / 365))
    : d % 30 === 0 && d >= 30 ? (d / 30 === 1 ? T('1 Monat') : T('{0} Monate').replace('{0}', d / 30)) : d === 7 ? T('1 Woche') : d === 1 ? T('1 Tag') : T('{0} Tage').replace('{0}', d);

  G.check = async function (force) {
    const Api = root.ZM && root.ZM.Api; if (!Api || !Api.loggedIn) return;
    const now = Date.now(); if (!force && now - G.last < 30000) return; G.last = now;
    let rows; try { rows = await Api.rpc('my_plus_gifts', {}); } catch (e) { return; }          // alter Server → still nichts
    (Array.isArray(rows) ? rows : []).forEach((r) => { if (r && r.id && !G.queue.some((x) => x.id === r.id)) G.queue.push(r); });
    if (G.queue.length) { try { if (root.ZPlus && root.ZPlus.load) await root.ZPlus.load(); } catch (e) { } G.show(); }
  };
  G.seen = function (g) {
    G.queue = G.queue.filter((x) => x.id !== g.id);
    const Api = root.ZM && root.ZM.Api; if (Api) Api.rpc('plus_gift_seen', { gid: g.id }).catch(() => { });
  };
  G.show = function () {
    if (G.showing) return; const g = G.queue[0]; if (!g) return; G.showing = true;
    const loc = (root.ZLang && root.ZLang.lang) || navigator.language || 'de';
    const until = new Date(g.ends_at).toLocaleDateString(loc, { day: 'numeric', month: 'long', year: 'numeric' }), from = g.from_name || 'Zunora-Team';
    const line = g.days >= 18250 ? T('Für immer — von {1}') : T('{0} Zunora Plus von {1} · gilt bis {2}');
    const ov = document.createElement('div'); ov.className = 'zgift';
    ov.innerHTML = `<div class="in"><div class="ic">🎁</div><h2>${esc(T('Du hast Zunora Plus geschenkt bekommen!'))}</h2>
      <p class="muted">${esc(line.replace('{0}', G.duration(g.days)).replace('{1}', from).replace('{2}', until))}</p>
      ${g.message ? `<div class="msg">„${esc(g.message)}“<div class="from">— ${esc(from)}</div></div>` : ''}
      <p class="small muted">${esc(T('Gilt sofort in allen Zunora-Apps: Design-Welten, Chat-Designs, mehr geplante Nachrichten, Zweitkonten und vieles mehr.'))}</p>
      <div class="btns"><button class="btn ghost" data-g="plus">${esc(T('Plus ansehen'))}</button><button class="btn" data-g="ok">${esc(T('Danke!'))} 💜</button></div></div>`;
    document.body.appendChild(ov);
    requestAnimationFrame(() => {
      ov.classList.add('on');
      const W = root.ZMWelten; if (W && W.burst) W.burst(innerWidth / 2, innerHeight * 0.4, 'emoji:🎁✨🎉💜', 26, false);
    });
    const close = (plus) => {
      G.seen(g); ov.classList.remove('on'); setTimeout(() => { ov.remove(); G.showing = false; if (G.queue.length) G.show(); }, 220);
      if (plus) { const b = document.querySelector('[data-view=settings]'); if (b) b.click(); setTimeout(() => { const p = document.querySelector('[data-setpage="plus"]'); if (p) p.click(); }, 300); }
    };
    ov.querySelector('[data-g=ok]').onclick = () => close(false);
    ov.querySelector('[data-g=plus]').onclick = () => close(true);
    ov.onclick = (e) => { if (e.target === ov) close(false); };
  };

  // Start (wenn angemeldet) + Fenster wieder vorn
  const kick = () => G.check(false);
  setTimeout(() => G.check(true), 2500);
  root.addEventListener('focus', kick);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') kick(); });

  const css = document.createElement('style');
  css.textContent = `.zgift{position:fixed;inset:0;z-index:90;background:#0007;display:flex;align-items:center;justify-content:center;opacity:0;transition:opacity .2s}
.zgift.on{opacity:1}.zgift .in{background:var(--panel);backdrop-filter:blur(24px);border:1px solid var(--line);border-radius:26px;padding:24px;width:min(440px,92vw);text-align:center;transform:scale(.7);transition:transform .45s cubic-bezier(.3,1.6,.5,1)}
.zgift.on .in{transform:none}.zgift .ic{width:92px;height:92px;margin:0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:46px;background:linear-gradient(135deg,var(--accent),var(--accent2,var(--accent)))}
.zgift h2{margin:14px 0 6px}.zgift .msg{margin:12px 0;padding:14px;border-radius:18px;background:color-mix(in srgb,var(--accent) 14%,transparent);text-align:left;font-weight:500}
.zgift .from{text-align:right;font-weight:400;color:var(--sub);margin-top:6px;font-size:13px}.zgift .btns{display:flex;gap:8px;margin-top:14px}.zgift .btns .btn{flex:1}`;
  document.head.appendChild(css);
})(typeof window !== 'undefined' ? window : globalThis);
