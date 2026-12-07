// Zunora-Webseite 3.0 — Anmelden mit der Zunora ID (nur Nutzername + Passwort, wie in den Apps) und Web-Spiele starten.
// Gespeichert wird nur die Sitzung dieser Webseite (im Browser, kein Cookie). Konten werden in den Zunora-Apps angelegt.
const ZW = (() => {
  const KEY = 'zweb.zid.v1';
  const T = (de, en) => ((document.documentElement.dataset.l || 'en') === 'de' ? de : en);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  let cfg = null, s = null;
  try { s = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch { s = null; }
  const save = () => { try { s ? localStorage.setItem(KEY, JSON.stringify(s)) : localStorage.removeItem(KEY); } catch { } };

  async function conf() {
    if (cfg) return cfg;
    const j = await (await fetch('zid.json', { cache: 'no-store' })).json();
    const url = String(j.url || '').replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(j.anon || '').startsWith('sb_publishable_')) throw new Error('config');
    return (cfg = { url, anon: j.anon });
  }
  const german = (code, t) => {
    let m = t; try { const o = JSON.parse(t); m = o.msg || o.message || o.error_description || t; } catch { }
    if (/Invalid login credentials/i.test(m)) return T('Nutzername oder Passwort stimmt nicht.', 'Username or password is wrong.');
    if (code === 0) return T('Keine Verbindung.', 'No connection.');
    if (code === 429) return T('Zu viele Versuche — bitte kurz warten.', 'Too many attempts — please wait a moment.');
    return String(m).slice(0, 200);
  };
  async function raw(method, path, body, token) {
    const c = await conf();
    const h = { apikey: c.anon, 'Content-Type': 'application/json' };
    if (token) h.Authorization = 'Bearer ' + token;
    let r; try { r = await fetch(c.url + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' }); } catch { return { code: 0, text: '' }; }
    return { code: r.status, text: await r.text() };
  }
  const take = (o) => { s = { access: o.access_token, refresh: o.refresh_token || (s && s.refresh), exp: Date.now() + (o.expires_in || 3600) * 1000, uid: (o.user && o.user.id) || (s && s.uid), name: (s && s.name) || '' }; save(); };
  async function token() {
    if (!s || !s.refresh) return null;
    if (s.access && Date.now() < s.exp - 60000) return s.access;
    const { code, text } = await raw('POST', '/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh });
    if (code !== 200) { if (code >= 400 && code < 500) { s = null; save(); paint(); } return null; }
    take(JSON.parse(text)); return s.access;
  }
  async function signIn(name, password) {
    const n = String(name).trim().toLowerCase().replace(/^@/, '');
    const { code, text } = await raw('POST', '/auth/v1/token?grant_type=password', { email: n + '@nutzer.zunora.invalid', password });
    if (code !== 200) throw new Error(german(code, text));
    take(JSON.parse(text)); s.name = n; save();
    try { const p = JSON.parse((await raw('GET', `/rest/v1/profiles?id=eq.${s.uid}&select=username,display_name`, null, s.access)).text)[0]; if (p) { s.name = p.username || n; s.display = p.display_name || ''; save(); } } catch { }
    paint();
  }
  async function signOut() { const t = await token(); if (t) await raw('POST', '/auth/v1/logout', null, t); s = null; save(); paint(); }
  async function rpc(fn, body) {
    const t = await token(); if (!t) throw new Error(T('Bitte mit deiner Zunora ID anmelden.', 'Please sign in with your Zunora ID.'));
    const { code, text } = await raw('POST', '/rest/v1/rpc/' + fn, body || {}, t);
    let j = null; try { j = text ? JSON.parse(text) : null; } catch { }
    if (code < 200 || code > 299) throw new Error((j && j.message) || german(code, text));
    return j;
  }

  function toast(t) { const el = document.createElement('div'); el.className = 'z-toast'; el.textContent = t; document.body.appendChild(el); setTimeout(() => el.remove(), 3400); }

  /** Anmelde-Fenster. Ergebnis: true = angemeldet. */
  function login(why) {
    return new Promise((done) => {
      const el = document.createElement('div'); el.className = 'z-modal';
      el.innerHTML = `<div class="box" role="dialog" aria-modal="true"><h2>${T('Mit Zunora ID anmelden', 'Sign in with Zunora ID')}</h2>
        <p>${esc(why || T('Eine Anmeldung für alle Zunora-Apps und -Spiele.', 'One sign-in for all Zunora apps and games.'))}</p>
        <input id="zwN" autocomplete="username" placeholder="${T('Nutzername', 'Username')}" maxlength="40">
        <input id="zwP" type="password" autocomplete="current-password" placeholder="${T('Passwort', 'Password')}" maxlength="200">
        <div class="err" id="zwE"></div>
        <div class="row"><button class="z-btn ghost small" data-x>${T('Abbrechen', 'Cancel')}</button><button class="z-btn small" id="zwGo">${T('Anmelden', 'Sign in')}</button></div>
        <p style="margin:14px 0 0;font-size:13px">${T('Noch keine Zunora ID? Leg sie kostenlos in einer Zunora-App an (z. B. im Zunora Store).', 'No Zunora ID yet? Create one for free in any Zunora app (e.g. the Zunora Store).')} <a class="z-link" href="download.html">${T('Apps laden', 'Get the apps')}</a></p></div>`;
      document.body.appendChild(el);
      const close = (v) => { el.remove(); document.removeEventListener('keydown', key); done(v); };
      const key = (e) => { if (e.key === 'Escape') close(false); };
      document.addEventListener('keydown', key);
      el.addEventListener('click', (e) => { if (e.target === el || e.target.closest('[data-x]')) close(false); });
      const go = el.querySelector('#zwGo'), err = el.querySelector('#zwE');
      const send = async () => {
        const n = el.querySelector('#zwN').value, p = el.querySelector('#zwP').value;
        if (!n.trim() || !p) { err.textContent = T('Bitte Nutzername und Passwort eingeben.', 'Please enter username and password.'); return; }
        go.disabled = true; err.textContent = '';
        try { await signIn(n, p); close(true); toast(T('Angemeldet als @', 'Signed in as @') + s.name); } catch (e) { err.textContent = e.message; go.disabled = false; }
      };
      go.onclick = send; el.querySelector('#zwP').addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });
      setTimeout(() => el.querySelector('#zwN').focus(), 50);
    });
  }

  /** Web-Spiel starten: Anmeldung nötig, Schlüssel nur für dieses eine Spiel (ZID-SQL 123), Spiel in neuem Tab. */
  async function play(game, url) {
    if (!/^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev\//.test(url || '')) return;
    if (!s && !(await login(T('Zum Spielen brauchst du deine Zunora ID — so werden Bestenlisten und Spielstände gespeichert.', 'You need your Zunora ID to play — that is how leaderboards and saves are kept.')))) return;
    const w = window.open('', '_blank');
    if (w) { try { w.opener = null; w.document.title = 'Zunora'; w.document.body.style.cssText = 'background:#07060f;color:#aaa;font:16px system-ui;display:grid;place-items:center;height:100vh;margin:0'; w.document.body.textContent = T('Spiel wird gestartet …', 'Starting game …'); } catch { } }
    try {
      const r = await rpc('sdk_launch', { p_game: game });
      if (!r || !/^zg_[a-f0-9]+$/.test(r.token || '')) throw new Error(T('Anmeldung fürs Spiel ging nicht.', 'Could not sign in to the game.'));
      const target = url.split('#')[0] + '#zunora=' + r.token;
      if (w) w.location.replace(target); else { toast(T('Bitte Pop-ups für diese Seite erlauben.', 'Please allow pop-ups for this site.')); }
    } catch (e) { if (w) w.close(); toast(e.message); }
  }

  // Leiste oben: „Anmelden" bzw. Name
  function paint() {
    document.querySelectorAll('nav.top').forEach((nav) => {
      let b = nav.querySelector('.zid-chip');
      if (!b) { b = document.createElement('button'); b.className = 'zid-chip'; const lang = nav.querySelector('button.lang'); nav.insertBefore(b, lang); }
      b.innerHTML = s ? `<i>${esc((s.display || s.name || '?').charAt(0).toUpperCase())}</i>@${esc(s.name)}` : `<i>ID</i>${T('Anmelden', 'Sign in')}`;
      b.title = s ? T('Deine Zunora ID', 'Your Zunora ID') : T('Mit Zunora ID anmelden', 'Sign in with Zunora ID');
    });
    document.dispatchEvent(new CustomEvent('zid-web', { detail: { loggedIn: !!s } }));
  }
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.zid-chip')) return;
    if (s) location.href = 'konto.html'; else login();
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
  if (s) token();

  return { get loggedIn() { return !!s; }, get name() { return s ? s.name : ''; }, get uid() { return s ? s.uid : ''; }, login, signOut, rpc, play, toast, token, conf, T, esc };
})();
