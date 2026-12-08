// Zunora App Store im Browser (3.0, 08.12.2026): Seitenleiste links wie ein großer App Store im Web —
// Heute · Spiele · Apps · Demnächst · Kategorien · Gerät. Details mit Download (Android / Windows) als Fenster.
(() => {
  const $ = (s) => document.querySelector(s);
  const esc = ZC.esc;
  const T = (de, en) => (ZC.L() === 'de' ? de : en);
  const PLAT = { android: { icon: '🤖', name: 'Android', file: 'APK' }, pc: { icon: '🪟', name: 'Windows', file: 'ZIP' } };
  const ua = navigator.userAgent || '';
  const myPlat = /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'pc' : null;
  let D = null, view = 'heute', plat = 'all', q = '', open = null, chosen = null;

  const has = (a, p) => !!ZC.latest(a.id, p);
  const platsOf = (a) => ['android', 'pc'].filter((p) => (a.platforms || []).includes(p));
  const soon = (a) => a.status === 'announced';
  const kindOf = (a) => a.kind || 'app';
  const euro = (c) => (c / 100).toLocaleString(ZC.L() === 'de' ? 'de-DE' : 'en-US', { style: 'currency', currency: 'EUR' });
  const paid = (a) => (a.price_cents || 0) > 0;
  const col = (c, d) => (/^#[0-9a-fA-F]{6}$/.test(c || '') ? c : d);
  const onPlat = (a) => plat === 'all' || (a.platforms || []).includes(plat);
  const avail = (a) => !soon(a) && (has(a, 'android') || has(a, 'pc'));
  const top = (k) => D.apps.filter((a) => kindOf(a) === k && avail(a) && onPlat(a)).sort((x, y) => (y.downloads || 0) - (x.downloads || 0));

  // ------------------------------------------------------------ Wartung
  function maintOn() {
    const s = D && D.status; if (!s || !s.maint_from) return null;
    const now = Date.now(), f = new Date(s.maint_from).getTime(), u = s.maint_until ? new Date(s.maint_until).getTime() : 0;
    return now >= f && (!u || now < u) ? s : null;
  }
  function maint() {
    const s = maintOn();
    return s ? `<div class="s3maint"><span class="em">🛠</span><div><b>${esc(s.title || T('Der Store wird gerade aktualisiert', 'The store is being updated'))}</b><p>${esc(s.body || '')}</p>
      ${s.maint_until ? `<small>${T('Wieder da um', 'Back at')} ${new Date(s.maint_until).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${T(' Uhr', '')}</small>` : ''}</div></div>` : '';
  }
  function cd(at) {
    const ms = new Date(at).getTime() - Date.now(); if (ms <= 0) return T('Jetzt da', 'Out now');
    const d = Math.floor(ms / 864e5), h = Math.floor(ms % 864e5 / 36e5), m = Math.floor(ms % 36e5 / 6e4), s = Math.floor(ms % 6e4 / 1e3);
    return (d ? d + T(' T. ', 'd ') : '') + [h, m, s].map((x) => String(x).padStart(2, '0')).join(':');
  }
  setInterval(() => document.querySelectorAll('[data-cd]').forEach((x) => { x.textContent = cd(x.dataset.cd); }), 1000);

  // ------------------------------------------------------------ Bausteine
  function btn(a) {
    if (soon(a)) return `<span class="s3get soon">${T('Bald', 'Soon')}</span>`;
    if (paid(a)) return `<span class="s3get">${euro(a.price_cents)}</span>`;
    return `<span class="s3get">${T('Laden', 'Get')}</span>`;
  }
  // eine Zeile: Symbol · Name · Untertitel · Knopf (wie in den Listen großer App Stores)
  const lock = (a, nr) => `<div class="s3lock" data-open="${esc(a.id)}">${nr ? `<span class="nr">${nr}</span>` : ''}${ZC.icon(a)}
    <span class="t"><b>${esc(a.name)}</b><small>${esc(a.subtitle || a.category || '')}</small>${window.ZA ? ZA.line(a.id) : ''}</span>${btn(a)}</div>`;
  const shelf = (title, list, more) => list.length ? `<section class="s3shelf"><div class="s3h"><h2>${title}</h2>${more ? `<a href="#${more}" data-view="${more}">${T('Alle ansehen', 'See all')}</a>` : ''}</div>
    <div class="s3grid">${list.map((a) => lock(a)).join('')}</div></section>` : '';
  const ranks = (title, list, more) => list.length >= 3 ? `<section class="s3shelf"><div class="s3h"><h2>${title}</h2>${more ? `<a href="#${more}" data-view="${more}">${T('Alle ansehen', 'See all')}</a>` : ''}</div>
    <div class="s3grid">${list.map((a, i) => lock(a, i + 1)).join('')}</div></section>` : '';
  // große Karte mit Farbverlauf und großem, unscharfem Symbol im Hintergrund
  const spot = (a, kick) => `<div class="s3spot" data-open="${esc(a.id)}" style="--c:${col(a.accent, '#7C5CFF')}">
    <div class="bg">${ZC.icon(a)}</div><div class="in"><small>${esc(kick)}</small><b>${esc(a.featured_text || a.subtitle || a.name)}</b></div>
    <div class="foot">${ZC.icon(a)}<span class="t"><b>${esc(a.name)}</b><small>${esc(a.category || '')}</small></span>${btn(a)}</div></div>`;
  const storyCard = (s) => {
    const a = s.app_id ? D.apps.find((x) => x.id === s.app_id) : null;
    return `<div class="s3story" data-story="${esc(s.id)}" style="--c1:${col(s.color1, '#9B7BFF')};--c2:${col(s.color2, '#5AA9FF')}">
      ${s.image_path ? `<img class="ph" src="${esc(ZC.media(s.image_path))}" alt="" loading="lazy">` : a ? `<div class="bg">${ZC.icon(a)}</div>` : ''}
      ${s.emoji && !s.image_path ? `<span class="em">${esc(s.emoji)}</span>` : ''}
      <div class="in"><small>${esc(s.kicker || '')}</small><b>${esc(s.title)}</b><span>${esc(s.subtitle || '')}</span>
      ${s.countdown_at && new Date(s.countdown_at) > new Date() ? `<span class="cd" data-cd="${esc(s.countdown_at)}">${cd(s.countdown_at)}</span>` : ''}</div>
      ${a ? `<div class="foot" data-open="${esc(a.id)}">${ZC.icon(a)}<span class="t"><b>${esc(a.name)}</b><small>${esc(a.subtitle || '')}</small></span>${btn(a)}</div>` : ''}</div>`;
  };
  const head = (kick, title) => `<header class="s3head"><small>${esc(kick)}</small><h1>${title}</h1></header>`;

  // ------------------------------------------------------------ Seiten
  function pageToday() {
    const day = new Date().toLocaleDateString(ZC.L() === 'de' ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });
    const st = (D.stories || []).filter((s) => s.style !== 'aktion');
    const prem = D.apps.filter((a) => paid(a) && onPlat(a));
    return head(day, T('Heute', 'Today'))
      + (st.length ? `<div class="s3stories">${st.map(storyCard).join('')}</div>` : '')
      + ranks(T('Top-Apps', 'Top apps'), top('app').slice(0, 6), 'apps')
      + ranks(T('Top-Spiele', 'Top games'), top('game').slice(0, 6), 'spiele')
      + shelf(T('Premium-Apps', 'Premium apps'), prem);
  }
  function pageKind(k) {
    const all = D.apps.filter((a) => kindOf(a) === k && onPlat(a));
    const ok = all.filter((a) => !soon(a));
    const t = top(k);
    const spots = [...ok.filter((a) => a.featured), ...t].filter((a, i, l) => l.indexOf(a) === i).slice(0, 3);
    const cnt = {}; ok.forEach((a) => { if (a.category) cnt[a.category] = (cnt[a.category] || 0) + 1; });
    const cats = Object.keys(cnt).sort((x, y) => cnt[y] - cnt[x]);
    const fresh = ok.filter((a) => ZC.latest(a.id, 'android') || ZC.latest(a.id, 'pc'))
      .sort((x, y) => (newest(y) > newest(x) ? 1 : -1)).slice(0, 6);
    const later = all.filter(soon);
    if (!all.length) return head('Zunora Store', k === 'game' ? T('Spiele', 'Games') : 'Apps') + `<div class="s3empty">${T('Hier kommt bald etwas.', 'Something is coming here soon.')}</div>`;
    return head('Zunora Store', k === 'game' ? T('Spiele', 'Games') : 'Apps')
      + (spots.length ? `<div class="s3spots">${spots.map((a, i) => spot(a, i === 0 ? T('Im Rampenlicht', 'In the spotlight') : a.category || '')).join('')}</div>` : '')
      + ranks(k === 'game' ? T('Top-Spiele', 'Top games') : T('Top-Apps', 'Top apps'), t.slice(0, 9))
      + shelf(T('Neu & aktualisiert', 'New & updated'), fresh)
      + (cats.length >= 2 ? `<section class="s3shelf"><div class="s3h"><h2>${T('Kategorien', 'Categories')}</h2></div><div class="s3cats">${cats.map((c) => `<a class="s3cat" href="#kat=${encodeURIComponent(c)}" data-view="kat:${esc(c)}"><b>${esc(c)}</b><small>${cnt[c]}</small></a>`).join('')}</div></section>` : '')
      + (k === 'game' ? `<a class="s3web" href="spiele.html"><span>🕹️</span><span class="t"><b>${T('Web-Spiele', 'Web games')}</b><small>${T('Direkt im Browser spielen — ohne Installation', 'Play right in your browser — nothing to install')}</small></span><span class="go">›</span></a>` : '')
      + shelf(T('Demnächst', 'Coming soon'), later)
      + shelf(k === 'game' ? T('Alle Spiele', 'All games') : T('Alle Apps', 'All apps'), ok.sort((x, y) => x.name.localeCompare(y.name)));
  }
  function newest(a) {
    const v = [ZC.latest(a.id, 'android'), ZC.latest(a.id, 'pc')].filter(Boolean).map((x) => x.created_at || '').sort().pop();
    return v || '';
  }
  function pageSoon() {
    const l = D.apps.filter((a) => soon(a) && onPlat(a));
    return head('Zunora Store', T('Demnächst', 'Coming soon'))
      + (l.length ? `<div class="s3grid">${l.map((a) => `<div class="s3lock" data-open="${esc(a.id)}">${ZC.icon(a)}<span class="t"><b>${esc(a.name)}</b><small>${esc(a.release_text || a.subtitle || '')}</small></span>${btn(a)}</div>`).join('')}</div>`
        : `<div class="s3empty">${T('Gerade ist nichts angekündigt.', 'Nothing announced right now.')}</div>`);
  }
  function pageCat(c) {
    const l = D.apps.filter((a) => a.category === c && onPlat(a));
    return head(T('Kategorie', 'Category'), esc(c)) + (l.length ? `<div class="s3grid">${l.map((a) => lock(a)).join('')}</div>` : `<div class="s3empty">${T('Nichts gefunden.', 'Nothing found.')}</div>`);
  }
  function pageSearch() {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const l = D.apps.filter((a) => onPlat(a) && words.every((w) => [a.name, a.subtitle, a.category, a.description].join(' ').toLowerCase().includes(w)));
    return head(T('Suche', 'Search'), `„${esc(q)}“`) + (l.length ? `<div class="s3grid">${l.map((a) => lock(a)).join('')}</div>` : `<div class="s3empty">${T('Nichts gefunden.', 'Nothing found.')}</div>`);
  }

  // ------------------------------------------------------------ Seitenleiste
  function side() {
    const cats = {}; D.apps.filter((a) => !soon(a)).forEach((a) => { if (a.category) cats[a.category] = (cats[a.category] || 0) + 1; });
    const list = Object.keys(cats).sort((x, y) => cats[y] - cats[x]).slice(0, 10);
    $('#s3cats').innerHTML = list.map((c) => `<a href="#kat=${encodeURIComponent(c)}" data-view="kat:${esc(c)}" class="${view === 'kat:' + c ? 'on' : ''}"><span class="si">${catIcon(c)}</span>${esc(c)}</a>`).join('');
    document.querySelectorAll('#s3nav [data-view]').forEach((x) => x.classList.toggle('on', !q && x.dataset.view === view));
    document.querySelectorAll('[data-plat]').forEach((x) => x.classList.toggle('on', x.dataset.plat === plat));
  }
  const CI = { Spiele: '🎮', Games: '🎮', Werkzeuge: '🛠', Kommunikation: '💬', Produktivität: '✅', Fotos: '🖼', Foto: '🖼', Musik: '🎵', Video: '🎬', Gesundheit: '💪', Fitness: '💪', Sicherheit: '🔒', Soziales: '👥', Nachrichten: '📰', Finanzen: '💶', Bildung: '🎓', Lernen: '🎓', Reisen: '🧭', Navigation: '🧭', Unterhaltung: '🍿', Action: '⚡', Puzzle: '🧩', Strategie: '🏰', Rennspiele: '🏁', Wörter: '🔤', Lifestyle: '🌿' };
  const catIcon = (c) => CI[c] || '◻️';

  function draw() {
    if (!D) return;
    side();
    const m = maint();
    let h;
    if (q) h = pageSearch();
    else if (view === 'spiele') h = pageKind('game');
    else if (view === 'apps') h = pageKind('app');
    else if (view === 'bald') h = pageSoon();
    else if (view.startsWith('kat:')) h = pageCat(view.slice(4));
    else h = pageToday();
    if (m && !q) h = m + h;
    if (maintOn() && !D.apps.length) h += `<div class="s3empty">${T('Während der Wartung sind die Apps kurz nicht zu sehen — gleich geht es weiter.', 'During maintenance the apps are hidden for a moment — back soon.')}</div>`;
    const main = $('#s3main');
    main.innerHTML = h;
    main.classList.remove('in'); void main.offsetWidth; main.classList.add('in');
  }
  function go(v) {
    view = v; q = ''; $('#q').value = '';
    if (location.hash !== '#' + hashOf(v)) history.replaceState(null, '', v === 'heute' ? location.pathname : '#' + hashOf(v));
    draw(); window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  const hashOf = (v) => (v.startsWith('kat:') ? 'kat=' + encodeURIComponent(v.slice(4)) : v);

  // ------------------------------------------------------------ Geschichte und App-Details (Fenster)
  function storyDlg(s) {
    if (s.app_id && !s.body) { detail(s.app_id); return; }
    $('#dlg').innerHTML = `<div class="dlg" data-close="1"><div class="glass box"><button class="x" data-close="1" aria-label="close">✕</button>
      <div class="story big" style="--c1:${col(s.color1, '#9B7BFF')};--c2:${col(s.color2, '#5AA9FF')}"><span class="em">${esc(s.emoji || '')}</span><div class="st"><small>${esc(s.kicker || '')}</small><b>${esc(s.title)}</b><span>${esc(s.subtitle || '')}</span></div></div>
      <div class="desc">${esc(s.body || '').replace(/^## (.*)$/gm, '<b>$1</b>').replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')}</div>
      ${s.app_id ? `<button class="btn big" data-open="${esc(s.app_id)}">${T('Zur App', 'View app')}</button>` : ''}</div></div>`;
    document.body.style.overflow = 'hidden';
  }
  function badges(a) {
    return platsOf(a).map((p) => PLAT[p].icon).join(' ') + (soon(a) ? ` <span class="chip soon">${T('DEMNÄCHST', 'SOON')}</span>` : a.status === 'beta' ? ' <span class="chip beta">BETA</span>' : '') + (paid(a) && !soon(a) ? ` <span class="chip price">💎 ${euro(a.price_cents)}</span>` : '');
  }
  function detail(id) {
    const a = D.apps.find((x) => x.id === id); if (!a) return;
    open = a;
    const av = platsOf(a).filter((p) => has(a, p));
    if (!chosen || !av.includes(chosen)) chosen = av.includes(myPlat) ? myPlat : av[0] || null;
    const v = chosen ? ZC.latest(a.id, chosen) : null;
    const shotsP = (D.shots[a.id]?.[chosen || 'android'] || D.shots[a.id]?.android || D.shots[a.id]?.pc || []);
    const opts = platsOf(a).map((p) => {
      const x = ZC.latest(a.id, p);
      return `<button class="opt ${p === chosen ? 'on' : ''}" data-plat-pick="${p}" ${x ? '' : 'disabled'}>
        <b>${PLAT[p].icon} ${PLAT[p].name}${p === myPlat ? ` · ${T('dein Gerät', 'your device')}` : ''}</b>
        <small>${x ? `Version ${esc(x.version)} · ${ZC.size(x.size)} · ${PLAT[p].file}` : T('noch nicht verfügbar', 'not available yet')}</small></button>`;
    }).join('');
    const dl = v ? `<a class="btn big" id="dlBtn" href="${esc(ZC.safeUrl(v.file_url))}" rel="noopener">⬇ ${T('Herunterladen für', 'Download for')} ${PLAT[chosen].name}</a>
        <div class="muted" style="margin-top:6px">${esc(v.min_os || '')}${v.min_os ? ' · ' : ''}${chosen === 'android' ? T('APK antippen und installieren. Beim ersten Mal „Apps aus dieser Quelle erlauben“.', 'Tap the APK to install. The first time, allow apps from this source.') : T('ZIP entpacken und das Programm darin starten.', 'Extract the ZIP and start the program inside.')}</div>
        ${v.sha256 ? `<code class="sha">SHA-256: ${esc(v.sha256)}</code>` : ''}` : '';
    const rank = top(kindOf(a)).indexOf(a);
    $('#dlg').innerHTML = `<div class="dlg" data-close="1"><div class="glass box s3det" style="--c:${col(a.accent, '#7C5CFF')}">
      <button class="x" data-close="1" aria-label="close">✕</button>
      <div class="det-head">${ZC.icon(a, 'xl')}<div><h2>${esc(a.name)}</h2><p>${esc(a.subtitle || '')}</p>${window.ZA ? ZA.line(a.id) : ''}<span class="plat">${badges(a)}</span></div></div>
      <div class="s3facts"><div><small>${T('Kategorie', 'Category')}</small><b>${esc(a.category || '–')}</b></div>
        ${rank >= 0 && rank < 50 ? `<div><small>Charts</small><b>#${rank + 1}</b></div>` : ''}
        <div><small>${T('Preis', 'Price')}</small><b>${paid(a) ? euro(a.price_cents) : T('Kostenlos', 'Free')}</b></div>
        <div><small>${T('Geräte', 'Devices')}</small><b>${platsOf(a).map((p) => PLAT[p].name).join(' · ') || '–'}</b></div></div>
      ${paid(a) && !soon(a) ? `<div class="choose"><b>💎 ${euro(a.price_cents)}${a.plus_discount !== false ? ' · ' + T('mit Zunora Plus günstiger', 'cheaper with Zunora Plus') : ''}</b><div class="muted">${T('Einmal kaufen — alle Updates inklusive. Kaufen geht in der App „Zunora App Store“ (Android und Windows) mit deiner Zunora ID.', 'Buy once — all updates included. Buy in the Zunora App Store app (Android and Windows) with your Zunora ID.')}</div><a class="btn big" href="store.html#app=store" data-open="store">${T('Zunora App Store laden', 'Get the Zunora App Store')}</a></div>`
        : soon(a) ? `<div class="choose"><b>🕒 ${T('Demnächst', 'Coming soon')}</b><div class="muted">${esc(a.release_text || T('Kommt bald in den Zunora App Store.', 'Coming soon to the Zunora App Store.'))}</div></div>`
        : av.length ? `<div class="choose"><b>${T('Für welches Gerät möchtest du es laden?', 'Which device do you want it for?')}</b><div class="row">${opts}</div>${dl}</div>`
        : `<div class="choose"><b>${T('Noch keine Version zum Laden', 'No version to download yet')}</b></div>`}
      ${a.price_model && a.price_model !== 'free' && a.price_text ? `<p class="muted">💎 ${esc(a.price_text)}</p>` : ''}
      ${shotsP.length ? `<div class="shots ${chosen === 'pc' ? 'pc' : ''}">${shotsP.map((s) => `<img src="${esc(ZC.media(s.path))}" alt="${esc(s.caption || '')}" loading="lazy">`).join('')}</div>` : ''}
      ${a.trailer_path ? `<video class="trailer" controls preload="none" playsinline poster="${esc(ZC.media(a.trailer_path.replace(/\.[a-z0-9]+$/i, '.jpg')))}" src="${esc(ZC.media(a.trailer_path))}"></video>` : ''}
      <h3>${T('Beschreibung', 'Description')}</h3><div class="desc">${esc(a.description || '')}</div>
      ${v && v.notes ? `<h3>${T('Neu in Version', 'New in version')} ${esc(v.version)}</h3><div class="desc">${esc(v.notes)}</div>` : ''}
      <div id="rvBox"></div>
      <h3>${T('App-Datenschutz', 'App privacy')}</h3>
      <div class="s3priv"><div><span>🛡️</span><b>${T('Kein Tracking', 'No tracking')}</b><small>${T('Keine Werbe-IDs, kein Verfolgen über andere Apps und Webseiten.', 'No ad IDs, no tracking across other apps and websites.')}</small></div>
        <div><span>🔒</span><b>${T('Daten bleiben privat', 'Data stays private')}</b><small>${T('Ende-zu-Ende verschlüsselt, Server in der EU.', 'End-to-end encrypted, servers in the EU.')}</small></div>
        <div><span>👤</span><b>${T('Mit dir verknüpft', 'Linked to you')}</b><small>${T('Nur dein Konto — damit du dich anmelden kannst.', 'Only your account — so you can sign in.')}</small></div></div>
    </div></div>`;
    document.body.style.overflow = 'hidden';
    if (window.ZA && ZA.rating(a.id)) ZA.reviews(a.id).then((h) => { const bx = document.getElementById('rvBox'); if (bx && open && open.id === a.id) bx.innerHTML = h; });
    const b = document.getElementById('dlBtn'); if (b) b.addEventListener('click', () => { ZC.counted(a.id); toast(T('Download startet …', 'Download starting …')); });
    if (location.hash !== '#app=' + a.id) history.replaceState(null, '', '#app=' + encodeURIComponent(a.id));
  }
  function close() { open = null; $('#dlg').innerHTML = ''; document.body.style.overflow = ''; history.replaceState(null, '', view === 'heute' ? location.pathname : '#' + hashOf(view)); }
  function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }

  // ------------------------------------------------------------ Klicks
  document.addEventListener('click', (e) => {
    const sto = e.target.closest('[data-story]'); if (sto && D && !e.target.closest('[data-open]')) { const s = (D.stories || []).find((x) => x.id === sto.dataset.story); if (s) storyDlg(s); return; }
    const o = e.target.closest('[data-open]'); if (o && D) { e.preventDefault(); chosen = null; detail(o.dataset.open); return; }
    const pp = e.target.closest('[data-plat-pick]'); if (pp && open) { chosen = pp.dataset.platPick; detail(open.id); return; }
    if (e.target.closest('.x') || e.target.classList.contains('dlg')) { close(); return; }
    const v = e.target.closest('[data-view]'); if (v && D) { e.preventDefault(); go(v.dataset.view); return; }
    const p = e.target.closest('[data-plat]'); if (p) { plat = p.dataset.plat; draw(); return; }
    if (e.target.closest('button.lang')) setTimeout(() => { $('#q').placeholder = T('Suchen', 'Search'); draw(); if (open) detail(open.id); }, 0);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) close(); });
  $('#q').addEventListener('input', (e) => { q = e.target.value.trim(); draw(); });
  $('#q').placeholder = T('Suchen', 'Search');
  plat = myPlat || 'all';

  // 3D-Neigen der großen Karten mit der Maus (wie in der Store-App)
  document.addEventListener('pointermove', (e) => {
    const c = e.target.closest && e.target.closest('.s3story, .s3spot');
    document.querySelectorAll('.s3tilt').forEach((x) => { if (x !== c) { x.classList.remove('s3tilt'); x.style.removeProperty('--rx'); x.style.removeProperty('--ry'); } });
    if (!c || e.pointerType !== 'mouse') return;
    const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.classList.add('s3tilt'); c.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg'); c.style.setProperty('--ry', (x * 8).toFixed(2) + 'deg');
    c.style.setProperty('--mx', ((x + 0.5) * 100).toFixed(1) + '%'); c.style.setProperty('--my', ((y + 0.5) * 100).toFixed(1) + '%');
  });

  function fromHash() {
    const h = location.hash.slice(1);
    const m = /^app=([\w-]+)/.exec(h); if (m) { detail(decodeURIComponent(m[1])); return; }
    if (h.startsWith('kat=')) view = 'kat:' + decodeURIComponent(h.slice(4));
    else if (['spiele', 'apps', 'bald'].includes(h)) view = h;
  }
  // Zurück/Vor im Browser und Links mit #spiele, #apps … 
  window.addEventListener('hashchange', () => { if (!D) return; const h = location.hash.slice(1); if (h.startsWith('app=')) { fromHash(); return; } if (open) { open = null; $('#dlg').innerHTML = ''; document.body.style.overflow = ''; } view = 'heute'; fromHash(); q = ''; $('#q').value = ''; draw(); });
  ZC.load().then((d) => {
    D = d;
    const h = location.hash.slice(1);
    if (!h.startsWith('app=')) fromHash();
    draw();
    if (h.startsWith('app=')) fromHash();
    if (window.ZA) ZA.onReady(() => draw());          // Sterne nachtragen, sobald sie da sind
  }).catch(() => { $('#s3main').innerHTML = `<div class="s3empty">${T('Der Store ist gerade nicht erreichbar. Bitte später noch einmal.', 'The store is not reachable right now. Please try again later.')}</div>`; });
})();
