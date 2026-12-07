// Zunora-Webseite 3.0 — „Im Browser einreichen" (Developer 2.0 Teil D).
// Gebaut, aber noch NICHT offen: solange OFFEN = false, zeigt die Seite nur „Demnächst" (Freigabe durch den Betreiber).
// Ablauf wie in Zunora Developer: Zunora ID → geprüftes Entwickler-Konto → Dateien in den eigenen Ordner „dev-uploads/<id>/…" → dev_submit.
(() => {
  const OFFEN = false;
  const main = document.getElementById('einreichen'); if (!main) return;
  const { T, esc } = ZW;
  const PART = 45 * 1024 * 1024, MAX = 200 * 1024 * 1024;
  const F = { platform: 'webgame', app_id: '', name: '', subtitle: '', description: '', category: '', age: '0', version: '1.0.0', web_url: '', notes: '', access: 'public', file: null, icon: null, shots: [] };
  let me = null, busy = false;

  function soon() {
    main.innerHTML = `<section class="z-hero"><div class="kick">Zunora Developer</div><h1>${T('Im Browser einreichen', 'Submit in the browser')} <span class="z-soon">${T('DEMNÄCHST', 'SOON')}</span></h1>
      <p>${T('Bald kannst du Web-Spiele und Web-Apps direkt hier einreichen. Bis dahin geht es mit der App Zunora Developer für Android und Windows.', 'Soon you can submit web games and web apps right here. Until then, use the Zunora Developer app for Android and Windows.')}</p>
      <div class="z-cta"><a class="z-btn" href="entwickler.html#download">${T('Zunora Developer laden', 'Get Zunora Developer')}</a></div></section>`;
  }

  async function sha256(file) { const b = await crypto.subtle.digest('SHA-256', await file.arrayBuffer()); return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join(''); }
  async function upload(file, folder, prog) {
    if (file.size > MAX) throw new Error(T('Die Datei ist größer als 200 MB.', 'The file is larger than 200 MB.'));
    const c = await ZW.conf(), t = await ZW.token(); if (!t) throw new Error(T('Bitte neu anmelden.', 'Please sign in again.'));
    const safe = file.name.replace(/[^A-Za-z0-9._-]/g, '_').slice(-80);
    const path = `${ZW.uid}/${folder}/${Date.now()}-${safe}`;
    const put = async (p, blob, type) => {
      const r = await fetch(`${c.url}/storage/v1/object/dev-uploads/${p.split('/').map(encodeURIComponent).join('/')}`, { method: 'POST', headers: { apikey: c.anon, Authorization: 'Bearer ' + t, 'Content-Type': type || 'application/octet-stream', 'x-upsert': 'false' }, body: blob });
      if (!r.ok) throw new Error(T('Hochladen ging nicht', 'Upload failed') + ` (${r.status}).`);
    };
    const sum = await sha256(file);
    if (file.size > PART) {
      const parts = Math.ceil(file.size / PART);
      for (let i = 0; i < parts; i++) { prog(T(`Teil ${i + 1} von ${parts} wird hochgeladen …`, `Uploading part ${i + 1} of ${parts} …`)); await put(`${path}.part${i}`, file.slice(i * PART, (i + 1) * PART)); }
      return { path, size: file.size, sha256: sum, parts };
    }
    await put(path, file, file.type || 'application/octet-stream');
    return { path, size: file.size, sha256: sum, parts: 1 };
  }

  function checks() {
    const c = [[T('App-ID', 'App ID'), /^[a-z0-9][a-z0-9-]{1,39}$/.test(F.app_id)], ['Name', F.name.trim().length >= 2], [T('Version', 'Version'), !!F.version.trim()],
      F.platform === 'web' ? [T('https-Adresse', 'https address'), /^https:\/\//.test(F.web_url)] : [T('Spiel als ZIP-Datei', 'Game as ZIP file'), !!F.file && /\.zip$/i.test(F.file.name)],
      [T('Beschreibung (mind. 30 Zeichen)', 'Description (min. 30 characters)'), F.description.trim().length >= 30], [T('Kategorie', 'Category'), !!F.category.trim()],
      [T('Symbol (PNG/JPG)', 'Icon (PNG/JPG)'), !!F.icon], [T('Mindestens 2 Bilder', 'At least 2 images'), F.shots.length >= 2]];
    return c;
  }

  function form() {
    const inp = (k, label, ph = '', max = 80) => `<label class="muted" style="display:block;margin-top:10px">${label}</label><input class="z-search" style="width:100%;border-radius:14px" data-k="${k}" maxlength="${max}" placeholder="${esc(ph)}" value="${esc(F[k])}">`;
    const chip = (k, v, l) => `<button class="z-chip ${F[k] === v ? 'on' : ''}" data-c="${k}" data-v="${v}">${l}</button>`;
    const c = checks();
    main.innerHTML = `<section class="z-sec left" style="padding-top:40px"><h2>${T('Einreichen', 'Submit')}</h2><p class="sub">${T('Angemeldet als', 'Signed in as')} @${esc(ZW.name)} · ${esc(me.developer.display_name || '')}</p></section>
      <div class="z-detail"><div class="z-card">
        <div class="z-bar">${chip('platform', 'webgame', T('Web-Spiel (ZIP)', 'Web game (ZIP)'))}${chip('platform', 'web', T('iPhone-Web-App (Adresse)', 'iPhone web app (address)'))}</div>
        ${inp('app_id', T('App-ID (wie im Store, z. B. mein-spiel)', 'App ID (as in the store, e.g. my-game)'), 'mein-spiel', 40)}${inp('name', 'Name', '', 40)}${inp('subtitle', T('Untertitel', 'Subtitle'), '', 60)}
        <label class="muted" style="display:block;margin-top:10px">${T('Beschreibung', 'Description')}</label><textarea class="z-search" style="width:100%;border-radius:14px;min-height:120px" data-k="description" maxlength="4000">${esc(F.description)}</textarea>
        ${inp('category', T('Kategorie', 'Category'), T('z. B. Puzzle, Action', 'e.g. Puzzle, Action'), 40)}${inp('version', 'Version', '1.0.0', 20)}
        ${F.platform === 'web' ? inp('web_url', T('Adresse der Web-App (https://…)', 'Web app address (https://…)'), 'https://', 300) : ''}
        <label class="muted" style="display:block;margin-top:10px">${T('Alter', 'Age')}</label><div class="z-bar">${['0', '6', '12', '16', '18'].map((a) => chip('age', a, a + '+')).join('')}</div>
        <label class="muted" style="display:block">${T('Wer darf laden?', 'Who can get it?')}</label><div class="z-bar">${chip('access', 'public', T('Alle', 'Everyone'))}${chip('access', 'invite', T('Nur Tester (Code)', 'Testers only (code)'))}</div>
        ${F.platform === 'webgame' ? `<label class="muted" style="display:block">${T('Spiel (ZIP, index.html ganz oben, bis 200 MB)', 'Game (ZIP, index.html at the top, up to 200 MB)')}</label><input type="file" accept=".zip,application/zip" data-f="file"> <small class="muted">${F.file ? esc(F.file.name) : ''}</small>` : ''}
        <label class="muted" style="display:block;margin-top:10px">${T('Symbol', 'Icon')}</label><input type="file" accept="image/png,image/jpeg,image/webp" data-f="icon"> <small class="muted">${F.icon ? esc(F.icon.name) : ''}</small>
        <label class="muted" style="display:block;margin-top:10px">${T('Bilder (2–6)', 'Images (2–6)')}</label><input type="file" accept="image/png,image/jpeg,image/webp" multiple data-f="shots"> <small class="muted">${F.shots.length ? F.shots.length + T(' gewählt', ' selected') : ''}</small>
        ${inp('notes', T('Hinweise fürs Zunora-Team (optional)', 'Notes for the Zunora team (optional)'), '', 500)}
      </div>
      <aside class="z-side"><b>${T('Prüfliste', 'Checklist')}</b>${c.map(([t, ok]) => `<div style="margin:6px 0">${ok ? '✅' : '⬜'} ${esc(t)}</div>`).join('')}
        <p class="err" id="eErr" style="color:#ff6961;min-height:20px"></p><p class="muted" id="eProg"></p>
        <button class="z-btn" id="eGo" ${busy ? 'disabled' : ''}>${busy ? '…' : T('Einreichen', 'Submit')}</button>
        <p class="muted" style="font-size:12.5px">${T('Das Zunora-Team prüft deine Einreichung. Du bekommst eine Mitteilung in Zunora Developer.', 'The Zunora team reviews your submission. You get a notification in Zunora Developer.')}</p></aside></div>`;
    main.querySelectorAll('[data-k]').forEach((x) => x.oninput = () => { F[x.dataset.k] = x.value; });
    main.querySelectorAll('[data-k]').forEach((x) => x.onchange = () => form());
    main.querySelectorAll('[data-c]').forEach((b) => b.onclick = () => { F[b.dataset.c] = b.dataset.v; form(); });
    main.querySelectorAll('[data-f]').forEach((x) => x.onchange = () => { const k = x.dataset.f; if (k === 'shots') F.shots = [...x.files].slice(0, 6); else F[k] = x.files[0] || null; form(); });
    main.querySelector('#eGo').onclick = send;
  }

  async function send() {
    const err = main.querySelector('#eErr'), pr = main.querySelector('#eProg'); err.textContent = '';
    const miss = checks().filter((c) => !c[1]); if (miss.length) { err.textContent = T('Es fehlt noch: ', 'Still missing: ') + miss.map((c) => c[0]).join(', '); return; }
    if ([F.icon, ...F.shots].some((f) => f.size > 5 * 1024 * 1024)) { err.textContent = T('Bilder höchstens 5 MB.', 'Images at most 5 MB.'); return; }
    busy = true; const btn = main.querySelector('#eGo'); btn.disabled = true;
    const prog = (t) => { pr.textContent = t; };
    try {
      let up = null; if (F.platform === 'webgame') { prog(T('Spiel wird hochgeladen …', 'Uploading game …')); up = await upload(F.file, F.app_id, prog); }
      prog(T('Symbol wird hochgeladen …', 'Uploading icon …')); const icon = (await upload(F.icon, F.app_id + '/bilder', prog)).path;
      const shots = []; for (let i = 0; i < F.shots.length; i++) { prog(T(`Bild ${i + 1} von ${F.shots.length} …`, `Image ${i + 1} of ${F.shots.length} …`)); shots.push((await upload(F.shots[i], F.app_id + '/bilder', prog)).path); }
      prog(T('Wird eingereicht …', 'Submitting …'));
      const sid = await ZW.rpc('dev_submit', { p: { app_id: F.app_id, platform: F.platform, kind: 'game', name: F.name.trim(), subtitle: F.subtitle.trim(), description: F.description.trim(), category: F.category.trim(),
        age_rating: F.age, website: '', channel: 'stable', version: F.version.trim(), version_code: 0, notes: F.notes.trim(), file_path: up ? up.path : '', file_size: up ? up.size : 0, sha256: up ? up.sha256 : '',
        web_url: F.platform === 'web' ? F.web_url.trim() : '', icon_path: icon, screen_paths: shots, package_name: '', file_parts: up ? up.parts : 1, trailer_url: '' } });
      if (F.access === 'invite' && sid) await ZW.rpc('dev_submit_access', { p_id: String(sid).replace(/"/g, ''), p_access: 'invite' }).catch(() => {});
      main.innerHTML = `<section class="z-hero"><h1>${T('Eingereicht!', 'Submitted!')}</h1><p>${T('Das Zunora-Team prüft dein Spiel. Den Stand siehst du in Zunora Developer.', 'The Zunora team is reviewing your game. You can see the status in Zunora Developer.')}</p><div class="z-cta"><a class="z-btn" href="entwickler.html">${T('Zurück', 'Back')}</a></div></section>`;
    } catch (e) { err.textContent = e.message; } finally { busy = false; if (btn.isConnected) btn.disabled = false; }
  }

  async function start() {
    if (!OFFEN) { soon(); return; }
    if (!ZW.loggedIn) {
      main.innerHTML = `<section class="z-hero"><h1>${T('Im Browser einreichen', 'Submit in the browser')}</h1><p>${T('Melde dich mit deiner Zunora ID an.', 'Sign in with your Zunora ID.')}</p><div class="z-cta"><button class="z-btn" data-in>${T('Anmelden', 'Sign in')}</button></div></section>`;
      main.querySelector('[data-in]').onclick = () => ZW.login(); return;
    }
    try { me = await ZW.rpc('dev_me') || {}; } catch (e) { main.innerHTML = `<div class="z-empty">${esc(e.message)}</div>`; return; }
    if (!me.developer || me.developer.status !== 'verified') {
      main.innerHTML = `<section class="z-hero"><h1>${T('Erst Entwickler werden', 'Become a developer first')}</h1><p>${T('Melde dich in Zunora Developer an und trage Name, Anschrift und Telefonnummer ein. Sobald das Zunora-Team dein Konto geprüft hat, kannst du hier einreichen.', 'Sign in to Zunora Developer and enter your name, address and phone number. Once the Zunora team has checked your account, you can submit here.')}</p><div class="z-cta"><a class="z-btn" href="entwickler.html#download">Zunora Developer</a></div></section>`; return;
    }
    form();
  }
  document.addEventListener('zid-web', start);
})();
