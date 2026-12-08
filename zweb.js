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
    try { const k = await unwrapKey(password, s.access); if (k) dk(k); } catch { }
    try { const p = JSON.parse((await raw('GET', `/rest/v1/profiles?id=eq.${s.uid}&select=username,display_name`, null, s.access)).text)[0]; if (p) { s.name = p.username || n; s.display = p.display_name || ''; save(); } } catch { }
    paint();
  }
  async function signOut(everywhere) { const t = await token(); if (t) await raw('POST', '/auth/v1/logout' + (everywhere ? '?scope=global' : ''), null, t); s = null; save(); dk(null); paint(); }

  // ---- Persönlicher Daten-Schlüssel (wie ZIdCrypto in den Apps): mit dem Passwort ausgepackt, nur in dieser Browser-Sitzung gehalten.
  // Damit kann die Konto-Seite das eigene verschlüsselte Profilbild zeigen und beim Passwortwechsel den Schlüssel neu einpacken.
  const DK = 'zweb.zid.dk';
  const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u)));
  const unb64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
  function dk(v) { try { if (v === undefined) { const x = sessionStorage.getItem(DK); return x ? unb64(x) : null; } v ? sessionStorage.setItem(DK, b64(v)) : sessionStorage.removeItem(DK); } catch { return null; } }
  async function kek(password, salt, iter) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }
  async function aesKey(raw32) { return crypto.subtle.importKey('raw', raw32, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  async function openSealed(key, sealedB64) { const b = unb64(sealedB64); return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, key, b.slice(12))); }
  async function seal(key, plain) { const iv = crypto.getRandomValues(new Uint8Array(12)); const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, plain)); const o = new Uint8Array(12 + c.length); o.set(iv); o.set(c, 12); return b64(o); }
  /** Daten-Schlüssel mit dem Passwort auspacken (null = keiner angelegt oder falsches Passwort). */
  async function unwrapKey(password, t) {
    try {
      const r = await raw('GET', '/rest/v1/zid_keys?select=wrapped,salt,iter&user_id=eq.' + s.uid, null, t);
      const row = r.code === 200 ? JSON.parse(r.text)[0] : null; if (!row) return null;
      const k = await openSealed(await kek(password, unb64(row.salt), row.iter || 210000), row.wrapped);
      return k.length === 32 ? k : null;
    } catch { return null; }
  }
  /** Passwort ändern: altes prüfen, Daten-Schlüssel mit dem neuen Passwort neu einpacken (sonst wären Notizen usw. weg). */
  async function changePassword(oldPw, newPw) {
    if ((newPw || '').length < 8) throw new Error(T('Das neue Passwort braucht mindestens 8 Zeichen.', 'The new password needs at least 8 characters.'));
    const v = await raw('POST', '/auth/v1/token?grant_type=password', { email: s.name + '@nutzer.zunora.invalid', password: oldPw });
    if (v.code !== 200) throw new Error(T('Das bisherige Passwort stimmt nicht.', 'The current password is wrong.'));
    take(JSON.parse(v.text));
    const t = await token();
    const key = await unwrapKey(oldPw, t);
    const r = await raw('PUT', '/auth/v1/user', { password: newPw }, t);
    if (r.code < 200 || r.code > 299) throw new Error(german(r.code, r.text));
    if (key) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const w = await seal(await kek(newPw, salt, 210000), key);
      await raw('PATCH', '/rest/v1/zid_keys?user_id=eq.' + s.uid, { wrapped: w, salt: b64(salt), iter: 210000 }, t);
      dk(key);
    }
  }
  /** Eigenes Profilbild als Bild-Adresse (auch verschlüsselte Messenger-Bilder über die eigene Kopie). */
  async function avatarSrc(path) {
    const c = await conf();
    if (!path) return null;
    if (!path.endsWith('.zenc')) return c.url + '/storage/v1/object/public/avatars/' + path;
    const k = dk(); if (!k) return null;
    try {
      const r = await rest('GET', '/rest/v1/zid_items?app=eq.zid&item_id=eq.profilbild&select=data,deleted');
      const row = (r || [])[0]; if (!row || row.deleted) return null;
      const o = JSON.parse(new TextDecoder().decode(await openSealed(await aesKey(k), row.data)));
      return o.path === path && o.jpeg ? 'data:image/jpeg;base64,' + o.jpeg : null;
    } catch { return null; }
  }
  /** REST am Zunora-ID-Server mit eigener Anmeldung (Antwort als JSON). */
  async function rest(method, path, body, prefer) {
    const t = await token(); if (!t) throw new Error(T('Bitte mit deiner Zunora ID anmelden.', 'Please sign in with your Zunora ID.'));
    const c = await conf();
    const h = { apikey: c.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' }; if (prefer) h.Prefer = prefer;
    let r; try { r = await fetch(c.url + path, { method, headers: h, body: body == null ? undefined : JSON.stringify(body), cache: 'no-store' }); } catch { throw new Error(T('Keine Verbindung.', 'No connection.')); }
    const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch { }
    if (!r.ok) throw new Error((j && (j.message || j.error)) || german(r.status, text));
    return j;
  }
  /** Server-Funktion (z. B. plus-kasse) mit eigener Anmeldung. */
  async function fn(name, body) {
    const j = await rest('POST', '/functions/v1/' + name, body || {});
    if (j && j.error) throw new Error(j.error);
    return j;
  }
  /** Profilbild hochladen (JPEG-Bytes) → Pfad. Der Messenger verschlüsselt es danach selbst neu. */
  async function uploadAvatar(bytes) {
    const t = await token(); const c = await conf();
    const path = s.uid + '/' + crypto.randomUUID() + '.jpg';
    const r = await fetch(c.url + '/storage/v1/object/avatars/' + path, { method: 'POST', headers: { apikey: c.anon, Authorization: 'Bearer ' + t, 'Content-Type': 'image/jpeg', 'x-upsert': 'true' }, body: bytes });
    if (!r.ok) throw new Error(german(r.status, await r.text()));
    return path;
  }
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
      b.innerHTML = s ? `<i>${esc((s.display || s.name || '?').charAt(0).toUpperCase())}</i><span>@${esc(s.name)}</span>` : `<i>ID</i><span>${T('Anmelden', 'Sign in')}</span>`;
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

  return { get loggedIn() { return !!s; }, get name() { return s ? s.name : ''; }, set name(v) { if (s) { s.name = v; save(); paint(); } }, get uid() { return s ? s.uid : ''; }, get hasKey() { return !!dk(); }, login, signOut, rpc, rest, fn, changePassword, avatarSrc, uploadAvatar, play, toast, token, conf, T, esc };
})();
