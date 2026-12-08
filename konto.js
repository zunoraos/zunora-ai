// Zunora-Webseite — „Zunora ID & Plus“: das Konto für ALLE Zunora-Apps an einem Ort (08.12.2026, Auftrag aus dem Messenger).
// Profil (Bild, Anzeigename, Nutzername), Zunora Plus, Käufe, verbundene Spiele, Geräte, Apps mit Daten,
// Passwort, Daten herunterladen, Konto löschen. Nur der öffentliche Schlüssel; alles läuft mit der eigenen Anmeldung.
(() => {
  const box = document.getElementById('kontoBox'); if (!box) return;
  const { T, esc } = ZW;
  const day = (s) => { try { return new Date(s).toLocaleDateString(T('de-DE', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
  const when = (s) => { try { return new Date(s).toLocaleString(T('de-DE', 'en-GB'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return ''; } };
  const sec = (id, title, intro) => `<section class="k-sec" id="${id}"><h3>${title}</h3>${intro ? `<p class="muted small" style="margin-top:-6px">${intro}</p>` : ''}<div class="k-body muted">${T('Wird geladen …', 'Loading …')}</div></section>`;
  const body = (id) => box.querySelector('#' + id + ' .k-body');
  const row = (left, right) => `<div class="k-row"><span>${left}</span>${right || ''}</div>`;
  let profile = null;

  async function draw() {
    if (!ZW.loggedIn) {
      box.innerHTML = `<h2 style="margin-top:0">${T('Melde dich an', 'Sign in')}</h2><p class="muted">${T('Hier verwaltest du deine Zunora ID für alle Zunora-Apps: Profil, Passwort, Zunora Plus, Geräte und deine Daten.', 'Manage your Zunora ID for every Zunora app: profile, password, Zunora Plus, devices and your data.')}</p>
        <button class="z-btn" data-in>${T('Mit Zunora ID anmelden', 'Sign in with Zunora ID')}</button>`;
      box.querySelector('[data-in]').onclick = () => ZW.login(); return;
    }
    box.innerHTML = `<div class="k-head"><div class="k-av" id="kAv">${esc((ZW.name || '?').charAt(0).toUpperCase())}</div><div><h2 style="margin:0" id="kName">@${esc(ZW.name)}</h2><div class="muted small" id="kUser">@${esc(ZW.name)}</div></div></div>
      <nav class="k-nav">${[['kProfil', T('Profil', 'Profile')], ['kPlus', 'Plus'], ['kBuy', T('Käufe', 'Purchases')], ['kGeraete', T('Geräte', 'Devices')], ['kSicher', T('Sicherheit', 'Security')], ['kDaten', T('Deine Daten', 'Your data')]]
        .map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}</nav>
      ${sec('kProfil', T('Profil', 'Profile'), T('Gilt in allen Zunora-Apps.', 'Used in every Zunora app.'))}
      ${sec('kPlus', 'Zunora Plus')}
      ${sec('kBuy', T('Meine Käufe', 'My purchases'), T('Innerhalb von 14 Tagen nach dem Kauf kannst du dein Geld zurück beantragen — das Zunora-Team prüft jeden Antrag.', 'Within 14 days of a purchase you can ask for a refund — the Zunora team reviews every request.'))}
      ${sec('kLinks', T('Verbundene Spiele', 'Connected games'))}
      ${sec('kApps', T('Apps mit deinen Daten', 'Apps with your data'), T('Diese Apps haben Daten in deiner Zunora ID gespeichert — immer Ende-zu-Ende verschlüsselt.', 'These apps stored data in your Zunora ID — always end-to-end encrypted.'))}
      ${sec('kGeraete', T('Angemeldete Geräte', 'Signed-in devices'), T('Geräte, die mit dem Zunora Messenger verbunden sind.', 'Devices connected to Zunora Messenger.'))}
      ${sec('kSicher', T('Sicherheit', 'Security'))}
      ${sec('kDaten', T('Deine Daten', 'Your data'))}`;
    loadProfile(); plus(); buys(); links(); apps(); devices(); security(); data();
  }

  // ------------------------------------------------------------------ Profil
  async function loadProfile() {
    const el = body('kProfil');
    try { profile = ((await ZW.rest('GET', `/rest/v1/profiles?id=eq.${ZW.uid}&select=username,display_name,avatar_path`)) || [])[0] || {}; }
    catch (e) { el.textContent = e.message; return; }
    const disp = profile.display_name || '';
    box.querySelector('#kName').textContent = disp || '@' + (profile.username || ZW.name);
    box.querySelector('#kUser').textContent = '@' + (profile.username || ZW.name);
    if (profile.username && profile.username !== ZW.name) ZW.name = profile.username;
    const src = await ZW.avatarSrc(profile.avatar_path);
    const av = box.querySelector('#kAv');
    av.innerHTML = src ? `<img alt="" src="${esc(src)}">` : esc((disp || profile.username || '?').charAt(0).toUpperCase());
    const encHint = profile.avatar_path && profile.avatar_path.endsWith('.zenc') && !src
      ? `<p class="small muted">${ZW.hasKey ? T('Dein Profilbild ist im Messenger verschlüsselt. Öffne einmal den aktuellen Zunora Messenger, dann erscheint es hier.', 'Your picture is encrypted in Messenger. Open the latest Zunora Messenger once and it shows up here.') : T('Dein Profilbild ist verschlüsselt — melde dich hier einmal neu an, dann erscheint es.', 'Your picture is encrypted — sign in here again to see it.')}</p>` : '';
    el.innerHTML = `
      ${row(`<b>${T('Profilbild', 'Profile picture')}</b><br><small>${T('Quadratisch zugeschnitten, für alle sichtbar, mit denen du schreibst.', 'Cropped square, visible to people you chat with.')}</small>`,
        `<span style="display:flex;gap:6px;flex-wrap:wrap"><button class="z-btn ghost small" data-pic>${T('Ändern', 'Change')}</button>${profile.avatar_path ? `<button class="z-btn ghost small" data-nopic>${T('Entfernen', 'Remove')}</button>` : ''}</span>`)}
      ${encHint}<input type="file" id="kPic" accept="image/*" hidden>
      ${row(`<b>${T('Anzeigename', 'Display name')}</b><br><small>${esc(disp || T('— noch keiner —', '— none yet —'))}</small>`, `<button class="z-btn ghost small" data-disp>${T('Ändern', 'Change')}</button>`)}
      <div data-dispf></div>
      ${row(`<b>${T('Nutzername', 'Username')}</b><br><small>@${esc(profile.username || ZW.name)} · ${T('damit meldest du dich an', 'you sign in with it')}</small>`, `<button class="z-btn ghost small" data-user>${T('Ändern', 'Change')}</button>`)}
      <div data-userf></div>`;
    el.querySelector('[data-pic]').onclick = () => { const f = el.querySelector('#kPic'); f.onchange = () => f.files[0] && setPic(f.files[0]); f.click(); };
    const np = el.querySelector('[data-nopic]'); if (np) np.onclick = async () => { if (!confirm(T('Profilbild entfernen?', 'Remove profile picture?'))) return; await patch({ avatar_path: null }, T('Profilbild entfernt.', 'Picture removed.')); };
    el.querySelector('[data-disp]').onclick = () => {
      const f = el.querySelector('[data-dispf]');
      f.innerHTML = `<div class="k-form"><input maxlength="40" value="${esc(disp)}" placeholder="${T('Anzeigename', 'Display name')}"><button class="z-btn small">${T('Speichern', 'Save')}</button></div>`;
      f.querySelector('button').onclick = () => { const v = f.querySelector('input').value.trim(); patch({ display_name: v || null }, T('Anzeigename gespeichert.', 'Display name saved.')); };
    };
    el.querySelector('[data-user]').onclick = async () => {
      const f = el.querySelector('[data-userf]');
      let info = ''; try { const i = await ZW.rpc('username_change_info'); const x = Array.isArray(i) ? i[0] : i; if (x && (x.next_at || x.next)) info = T('Nächste Änderung möglich ab ', 'Next change possible from ') + day(x.next_at || x.next); } catch { }
      f.innerHTML = `<div class="k-form"><input maxlength="30" placeholder="${T('neuer Nutzername', 'new username')}" autocomplete="off"><button class="z-btn small">${T('Ändern', 'Change')}</button></div>
        <p class="small muted">${T('Nur a–z, 0–9, Punkt und Unterstrich. Du meldest dich danach überall mit dem neuen Namen an.', 'Only a–z, 0–9, dot and underscore. Afterwards you sign in everywhere with the new name.')} ${esc(info)}</p>`;
      f.querySelector('button').onclick = async (ev) => {
        const v = f.querySelector('input').value.trim().toLowerCase().replace(/^@/, '');
        if (!/^[a-z0-9._]{3,30}$/.test(v)) { ZW.toast(T('Bitte 3–30 Zeichen: a–z, 0–9, Punkt, Unterstrich.', 'Please use 3–30 characters: a–z, 0–9, dot, underscore.')); return; }
        if (!confirm(T(`Nutzername wirklich in @${v} ändern? Danach meldest du dich überall mit @${v} an.`, `Really change your username to @${v}? You will then sign in everywhere as @${v}.`))) return;
        ev.target.disabled = true;
        try { await ZW.rpc('change_username', { new_name: v }); ZW.name = v; ZW.toast(T('Nutzername geändert.', 'Username changed.')); loadProfile(); }
        catch (e) { ZW.toast(e.message); ev.target.disabled = false; }
      };
    };
  }
  async function patch(fields, ok) {
    try { await ZW.rest('PATCH', `/rest/v1/profiles?id=eq.${ZW.uid}`, fields, 'return=minimal'); ZW.toast(ok); loadProfile(); }
    catch (e) { ZW.toast(e.message); }
  }
  async function setPic(file) {
    try {
      ZW.toast(T('Bild wird gespeichert …', 'Saving picture …'));
      const img = await createImageBitmap(file);
      const s = Math.min(img.width, img.height), c = document.createElement('canvas'); c.width = c.height = 512;
      c.getContext('2d').drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, 512, 512);
      const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.88));
      const path = await ZW.uploadAvatar(blob);
      await patch({ avatar_path: path }, T('Profilbild gespeichert — überall in Zunora.', 'Picture saved — everywhere in Zunora.'));
    } catch (e) { ZW.toast(e.message || T('Das Bild ließ sich nicht speichern.', 'Could not save the picture.')); }
  }

  // ------------------------------------------------------------------ Zunora Plus
  async function plus() {
    const el = body('kPlus');
    let x = {}; try { const r = await ZW.rpc('my_subscription'); x = (Array.isArray(r) ? r[0] : r) || {}; } catch (e) { el.textContent = e.message; return; }
    const paid = !!x.paid_status && x.paid_status !== 'canceled';
    const until = x.ends_at || x.renews_at;
    el.innerHTML = (x.active
      ? `<p>✦ <b style="color:var(--text)">Zunora Plus</b> ${T('ist aktiv', 'is active')}${until ? ' · ' + (x.cancel_at ? T('endet am ', 'ends on ') + esc(day(x.cancel_at)) : (paid ? T('verlängert sich am ', 'renews on ') : T('bis ', 'until ')) + esc(day(until))) : ''}</p>`
      : `<p>${T('Du hast kein Zunora Plus.', 'You have no Zunora Plus.')} <a class="z-link" href="abo.html">${T('Plus ansehen ›', 'See Plus ›')}</a></p>`)
      + (paid ? `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="z-btn ghost small" data-manage>${T('Zahlart & Rechnungen', 'Payment & invoices')}</button>${x.cancel_at ? '' : `<button class="z-btn ghost small" data-cancel>${T('Abo kündigen', 'Cancel subscription')}</button>`}</div>
        <p class="small muted">${T('Die Zahlung läuft sicher über Stripe. Nach dem Kündigen bleibt Plus bis zum Ende der bezahlten Zeit aktiv.', 'Payment runs securely via Stripe. After cancelling, Plus stays active until the end of the paid period.')}</p>` : '');
    const m = el.querySelector('[data-manage]'); if (m) m.onclick = async () => { m.disabled = true; try { const r = await ZW.fn('plus-kasse', { action: 'verwalten' }); if (/^https:\/\//.test(r.url || '')) location.href = r.url; else throw new Error(T('Die Kasse ließ sich nicht öffnen.', 'Could not open checkout.')); } catch (e) { ZW.toast(e.message); m.disabled = false; } };
    const c = el.querySelector('[data-cancel]'); if (c) c.onclick = async () => {
      if (!confirm(T('Zunora Plus wirklich kündigen? Plus bleibt bis zum Ende der bezahlten Zeit aktiv.', 'Really cancel Zunora Plus? Plus stays active until the end of the paid period.'))) return;
      c.disabled = true; try { await ZW.fn('plus-kasse', { action: 'kuendigen', plan: 'plus' }); ZW.toast(T('Gekündigt.', 'Cancelled.')); plus(); } catch (e) { ZW.toast(e.message); c.disabled = false; }
    };
  }

  // ------------------------------------------------------------------ Käufe + Geld zurück (Developer 2.0 Teil F)
  const eur = (c) => (Number(c || 0) / 100).toLocaleString(T('de-DE', 'en-GB'), { style: 'currency', currency: 'EUR' });
  let names = null;
  async function appNames() { if (names) return names; names = {}; try { const d = typeof ZC !== 'undefined' ? await ZC.load() : null; if (d) names = Object.fromEntries(d.apps.map((a) => [a.id, a.name])); } catch { } return names; }
  async function buys() {
    const el = body('kBuy');
    let l = []; try { l = await ZW.rpc('my_purchases') || []; } catch (e) { el.textContent = e.message; return; }
    const nm = await appNames();
    el.innerHTML = !l.length ? T('Noch nichts gekauft.', 'No purchases yet.') : l.map((p, i) => {
      const r = p.request || {};
      const st = p.refunded ? `<br><small style="color:#3ddc97">${T('Erstattet', 'Refunded')}</small>`
        : r.status === 'offen' ? `<br><small style="color:#ffb020">${T('Geld zurück beantragt', 'Refund requested')}</small>`
        : r.status === 'abgelehnt' ? `<br><small style="color:#ff6b6b">${T('Abgelehnt: ', 'Declined: ')}${esc(r.note || '')}</small>` : '';
      return `<div class="k-row k-col"><div style="display:flex;justify-content:space-between;gap:10px;width:100%"><span><b style="color:var(--text)">${esc(p.title)}</b><br><small>${esc(nm[p.app] || p.app)} · ${esc(day(p.at))}</small>${st}</span><b style="color:var(--text)">${eur(p.amount_cents)}</b></div>
        ${p.refundable ? `<div data-rf="${i}"><button class="z-btn ghost small" data-rq="${i}" style="margin-top:6px">${T('Geld zurück', 'Request refund')}</button></div>` : ''}</div>`;
    }).join('');
    el.querySelectorAll('[data-rq]').forEach((b) => b.onclick = () => {
      const i = +b.dataset.rq, p = l[i], w = el.querySelector('[data-rf="' + i + '"]');
      w.innerHTML = `<textarea maxlength="500" rows="3" style="width:100%;margin-top:6px" placeholder="${T('Warum möchtest du dein Geld zurück?', 'Why do you want a refund?')}"></textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="z-btn ghost small" data-no>${T('Abbrechen', 'Cancel')}</button><button class="z-btn small" data-yes>${T('Antrag senden', 'Send request')}</button></div>`;
      w.querySelector('[data-no]').onclick = buys;
      w.querySelector('[data-yes]').onclick = async (ev) => {
        const why = w.querySelector('textarea').value.trim();
        if (why.length < 3) { ZW.toast(T('Bitte schreib kurz, warum.', 'Please tell us why.')); return; }
        ev.target.disabled = true;
        try { await ZW.rpc('refund_request', { p_kind: p.kind, p_ref: p.ref, p_reason: why }); ZW.toast(T('Antrag gesendet.', 'Request sent.')); buys(); }
        catch (x) { ZW.toast(x.message); ev.target.disabled = false; }
      };
    });
  }

  // ------------------------------------------------------------------ Verbundene Spiele
  async function links() {
    const el = body('kLinks');
    let l = []; try { l = await ZW.rpc('sdk_my_links') || []; } catch (e) { el.textContent = e.message; return; }
    const nm = await appNames();
    el.innerHTML = l.length ? l.map((x) => row(`<b style="color:var(--text)">${esc(nm[x.game_id] || x.game_id)}</b><br><small>${T('zuletzt', 'last')} ${esc(day(x.last_at))}</small>`,
        `<button class="z-btn ghost small" data-un="${esc(x.id)}">${T('Trennen', 'Disconnect')}</button>`)).join('')
      : T('Noch kein Spiel verbunden.', 'No game connected yet.');
    el.querySelectorAll('[data-un]').forEach((b) => b.onclick = async () => { b.disabled = true; try { await ZW.rpc('sdk_unlink', { p_id: b.dataset.un }); links(); } catch (e) { ZW.toast(e.message); b.disabled = false; } });
  }

  // ------------------------------------------------------------------ Apps mit Daten
  const APP = { notes: 'Zunora Notizen', calendar: 'Zunora Kalender', reminders: 'Zunora Erinnerungen', passwords: 'Zunora Passwörter', browser: 'Zunora Browser', docs: 'Zunora Dokumente',
    habits: 'Zunora Gewohnheiten', diary: 'Zunora Tagebuch', budget: 'Zunora Haushaltsbuch', learn: 'Zunora Lernen', maps: 'Zunora Karten', find: 'Zunora Find', weather: 'Zunora Wetter',
    clip: 'Zunora Tastatur (Zwischenablage)', kalio: 'Kalio', wolkenreich: 'Wolkenreich', zid: 'Zunora ID' };
  async function apps() {
    const el = body('kApps');
    let l = []; try { l = await ZW.rest('GET', '/rest/v1/zid_items?select=app&deleted=eq.false&limit=5000') || []; } catch (e) { el.textContent = e.message; return; }
    const n = {}; l.forEach((x) => { n[x.app] = (n[x.app] || 0) + 1; });
    const keys = Object.keys(n).filter((k) => k !== 'zid').sort((a, b) => (APP[a] || a).localeCompare(APP[b] || b));
    el.innerHTML = keys.length ? keys.map((k) => row(`<b style="color:var(--text)">${esc(APP[k] || k)}</b>`, `<small>${n[k]} ${n[k] === 1 ? T('Eintrag', 'item') : T('Einträge', 'items')}</small>`)).join('')
      : T('Noch keine App hat Daten in deiner Zunora ID gespeichert.', 'No app has stored data in your Zunora ID yet.');
  }

  // ------------------------------------------------------------------ Geräte
  async function devices() {
    const el = body('kGeraete');
    let l = []; try { l = await ZW.rest('GET', '/rest/v1/devices?select=id,name,platform,last_seen,is_main,created_at&revoked=eq.false&order=last_seen.desc.nullslast') || []; } catch (e) { el.textContent = e.message; return; }
    el.innerHTML = (l.length ? l.map((d) => row(`<b style="color:var(--text)">${esc(d.name || d.platform || T('Gerät', 'Device'))}</b>${d.is_main ? ` <small class="k-tag">${T('Hauptgerät', 'Main device')}</small>` : ''}<br><small>${esc(d.platform || '')} · ${T('zuletzt aktiv', 'last active')} ${esc(when(d.last_seen || d.created_at))}</small>`,
        d.is_main ? '' : `<button class="z-btn ghost small" data-rv="${esc(d.id)}">${T('Abmelden', 'Sign out')}</button>`)).join('')
      : T('Kein Gerät mit dem Messenger verbunden.', 'No device connected to Messenger.'))
      + `<p class="small muted">${T('Das Hauptgerät lässt sich nur im Messenger selbst wechseln.', 'The main device can only be changed in Messenger itself.')}</p>
        <button class="z-btn ghost small" data-all>${T('Überall abmelden', 'Sign out everywhere')}</button>`;
    el.querySelectorAll('[data-rv]').forEach((b) => b.onclick = async () => {
      if (!confirm(T('Dieses Gerät abmelden? Dort muss man sich danach neu anmelden.', 'Sign out this device? It has to sign in again afterwards.'))) return;
      b.disabled = true; try { await ZW.rest('PATCH', `/rest/v1/devices?id=eq.${encodeURIComponent(b.dataset.rv)}`, { revoked: true }, 'return=minimal'); ZW.toast(T('Gerät abgemeldet.', 'Device signed out.')); devices(); } catch (e) { ZW.toast(e.message); b.disabled = false; }
    });
    el.querySelector('[data-all]').onclick = async () => {
      if (!confirm(T('Wirklich überall abmelden? Alle Zunora-Apps auf allen Geräten und diese Webseite melden sich ab.', 'Really sign out everywhere? All Zunora apps on all devices and this website will be signed out.'))) return;
      await ZW.signOut(true); ZW.toast(T('Überall abgemeldet.', 'Signed out everywhere.'));
    };
  }

  // ------------------------------------------------------------------ Sicherheit
  function security() {
    const el = body('kSicher');
    el.innerHTML = `${row(`<b style="color:var(--text)">${T('Passwort', 'Password')}</b><br><small>${T('Gilt für alle Zunora-Apps.', 'Used in every Zunora app.')}</small>`, `<button class="z-btn ghost small" data-pw>${T('Ändern', 'Change')}</button>`)}<div data-pwf></div>
      <p class="small muted">${T('Deine Zunora ID braucht keine E-Mail-Adresse und keine Telefonnummer — du meldest dich nur mit Nutzername und Passwort an. Merk dir dein Passwort gut: Deine verschlüsselten Daten lassen sich ohne es nicht wiederherstellen.', 'Your Zunora ID needs no e-mail and no phone number — you sign in with username and password only. Keep your password safe: your encrypted data cannot be recovered without it.')}</p>
      <div style="display:flex;justify-content:flex-end"><button class="z-btn ghost small" data-out>${T('Auf dieser Webseite abmelden', 'Sign out on this website')}</button></div>`;
    el.querySelector('[data-out]').onclick = async () => { await ZW.signOut(); ZW.toast(T('Abgemeldet.', 'Signed out.')); };
    el.querySelector('[data-pw]').onclick = () => {
      const f = el.querySelector('[data-pwf]');
      f.innerHTML = `<div class="k-form k-col"><input type="password" autocomplete="current-password" placeholder="${T('bisheriges Passwort', 'current password')}" data-o>
        <input type="password" autocomplete="new-password" placeholder="${T('neues Passwort (mind. 8 Zeichen)', 'new password (min. 8 characters)')}" data-n>
        <input type="password" autocomplete="new-password" placeholder="${T('neues Passwort wiederholen', 'repeat new password')}" data-n2>
        <button class="z-btn small">${T('Passwort ändern', 'Change password')}</button></div>`;
      f.querySelector('button').onclick = async (ev) => {
        const o = f.querySelector('[data-o]').value, n = f.querySelector('[data-n]').value, n2 = f.querySelector('[data-n2]').value;
        if (n !== n2) { ZW.toast(T('Die neuen Passwörter sind nicht gleich.', 'The new passwords do not match.')); return; }
        ev.target.disabled = true;
        try { await ZW.changePassword(o, n); f.innerHTML = ''; ZW.toast(T('Passwort geändert — in den anderen Apps einmal neu anmelden.', 'Password changed — sign in again in your other apps.')); }
        catch (e) { ZW.toast(e.message); ev.target.disabled = false; }
      };
    };
  }

  // ------------------------------------------------------------------ Daten + Konto löschen
  function data() {
    const el = body('kDaten');
    el.innerHTML = `${row(`<b style="color:var(--text)">${T('Daten herunterladen', 'Download your data')}</b><br><small>${T('Alles, was der Server über dich weiß, als Datei (JSON).', 'Everything the server knows about you, as a file (JSON).')}</small>`, `<button class="z-btn ghost small" data-exp>${T('Herunterladen', 'Download')}</button>`)}
      <div class="k-danger">${row(`<b style="color:#ff6b6b">${T('Konto löschen', 'Delete account')}</b><br><small>${T('Löscht deine Zunora ID mit allen Chats, Freunden, gespeicherten Daten und Käufen in allen Apps. Das lässt sich nicht rückgängig machen.', 'Deletes your Zunora ID with all chats, friends, stored data and purchases in every app. This cannot be undone.')}</small>`, `<button class="z-btn ghost small" data-del style="color:#ff6b6b">${T('Löschen …', 'Delete …')}</button>`)}<div data-delf></div></div>`;
    el.querySelector('[data-exp]').onclick = async (ev) => {
      ev.target.disabled = true;
      try {
        const j = await ZW.rpc('export_my_data');
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(j, null, 2)], { type: 'application/json' }));
        a.download = 'zunora-id-daten-' + new Date().toISOString().slice(0, 10) + '.json'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      } catch (e) { ZW.toast(e.message); }
      ev.target.disabled = false;
    };
    el.querySelector('[data-del]').onclick = () => {
      const f = el.querySelector('[data-delf]');
      f.innerHTML = `<p class="small">${T('Läuft noch ein bezahltes Zunora Plus, kündige es bitte vorher. Zum Bestätigen gib deinen Nutzernamen ein:', 'If you still have a paid Zunora Plus, please cancel it first. To confirm, type your username:')} <b>@${esc(ZW.name)}</b></p>
        <div class="k-form"><input autocomplete="off" placeholder="${T('Nutzername', 'username')}"><button class="z-btn small" style="background:#c0392b">${T('Endgültig löschen', 'Delete for good')}</button></div>`;
      f.querySelector('button').onclick = async (ev) => {
        if (f.querySelector('input').value.trim().toLowerCase().replace(/^@/, '') !== ZW.name) { ZW.toast(T('Der Nutzername stimmt nicht.', 'The username does not match.')); return; }
        if (!confirm(T('Letzte Frage: Konto wirklich für immer löschen?', 'Last question: really delete your account forever?'))) return;
        ev.target.disabled = true;
        try { await ZW.rpc('delete_account'); await ZW.signOut().catch(() => { }); ZW.toast(T('Dein Konto wurde gelöscht.', 'Your account has been deleted.')); }
        catch (e) { ZW.toast(e.message); ev.target.disabled = false; }
      };
    };
  }

  document.addEventListener('zid-web', draw);
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(draw, 0); });
})();
