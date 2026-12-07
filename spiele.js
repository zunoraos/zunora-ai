// Zunora-Webseite 3.0 — Spiele-Regal (wie itch.io): Web-Spiele direkt im Browser spielen, Android-/PC-Spiele laden.
// Daten nur LESEN aus dem Store-Katalog (catalog.js); „Spielen" startet über ZW.play mit der Zunora ID.
const ZG = (() => {
  const esc = ZC.esc, T = (de, en) => (ZC.L() === 'de' ? de : en);
  const isWeb = (a) => (a.platforms || []).includes('webgame') && /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev\//.test(a.webgame_url || '');
  const plats = (a) => [isWeb(a) && 'web', ZC.latest(a.id, 'android') && 'android', ZC.latest(a.id, 'pc') && 'pc'].filter(Boolean);
  let D = null;
  const shots = (a) => { const s = (D && D.shots[a.id]) || {}; return [...(s.pc || []), ...(s.android || [])]; };
  const PL = { web: () => T('Im Browser', 'In browser'), android: () => 'Android', pc: () => 'Windows' };
  function card(a) {
    const sh = shots(a)[0], p = plats(a), soon = a.status === 'announced';
    const tag = soon ? `<span class="tag">${T('DEMNÄCHST', 'SOON')}</span>` : isWeb(a) ? `<span class="tag web">▶ ${T('Im Browser spielbar', 'Play in browser')}</span>` : '';
    return `<a class="z-game reveal" href="spiele.html#spiel=${encodeURIComponent(a.id)}" data-spiel="${esc(a.id)}">
      <div class="z-cover">${sh ? `<img class="shot" src="${esc(ZC.media(sh.path))}" alt="" loading="lazy">` : ZC.icon(a)}${tag}</div>
      <div class="t">${ZC.icon(a)}<div style="min-width:0"><b>${esc(a.name)}</b><small>${esc(a.dev_name || a.developer || 'Zunora')} · ${p.map((x) => PL[x]()).join(' · ') || esc(a.category || '')}</small></div></div></a>`;
  }
  async function load() { D = await ZC.load(); return D.apps.filter((a) => a.kind === 'game'); }
  return { card, load, isWeb, plats, shots, PL };
})();

// ---------------------------------------------------------------- Startseite: „Neue Spiele" (8 Stück)
(async () => {
  const box = document.getElementById('gamesHome'); if (!box) return;
  try {
    const g = (await ZG.load()).filter((a) => a.status !== 'announced').sort((x, y) => (ZG.isWeb(y) - ZG.isWeb(x)) || ((y.downloads || 0) - (x.downloads || 0))).slice(0, 8);
    box.innerHTML = g.length ? g.map(ZG.card).join('') : `<div class="z-empty" style="grid-column:1/-1">${ZC.L() === 'de' ? 'Gleich geht’s los — die ersten Spiele erscheinen hier, sobald der Store wieder offen ist.' : 'Coming up — the first games appear here as soon as the store reopens.'}</div>`;
    if (window.ZReveal) ZReveal();
  } catch { box.closest('section')?.setAttribute('hidden', ''); }
})();

// ---------------------------------------------------------------- Seite „Spiele"
(async () => {
  const main = document.getElementById('spiele'); if (!main) return;
  const esc = ZC.esc, T = (de, en) => (ZC.L() === 'de' ? de : en);
  let all = [], f = 'alle', q = '', sort = 'beliebt';
  const counted = new Set();
  function viewCount(id) {
    if (counted.has(id)) return; counted.add(id);
    fetch('store.json').then((r) => r.json()).then((c) => fetch(String(c.url).replace(/\/+$/, '') + '/rest/v1/rpc/count_view', { method: 'POST', headers: { apikey: c.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ app: id }) })).catch(() => {});
  }
  function list() {
    const ql = q.trim().toLowerCase();
    let l = all.filter((a) => f === 'alle' || (f === 'web' ? ZG.isWeb(a) : ZG.plats(a).includes(f)) || (f === 'bald' && a.status === 'announced'));
    if (f === 'bald') l = all.filter((a) => a.status === 'announced');
    if (ql) l = l.filter((a) => [a.name, a.subtitle, a.category, a.dev_name, a.developer].join(' ').toLowerCase().includes(ql));
    l.sort(sort === 'neu' ? (x, y) => String(y.created_at || '').localeCompare(String(x.created_at || '')) : sort === 'az' ? (x, y) => x.name.localeCompare(y.name) : (x, y) => (y.downloads || 0) - (x.downloads || 0));
    return l;
  }
  function drawShelf() {
    const chip = (k, de, en) => `<button class="z-chip ${f === k ? 'on' : ''}" data-f="${k}">${T(de, en)}</button>`;
    const l = list();
    main.innerHTML = `<div class="z-hero" style="padding-bottom:30px"><div class="kick">Zunora Games</div><h1>${T('Spiele.', 'Games.')}</h1>
      <p>${T('Von Zunora und unabhängigen Entwicklern. Viele laufen direkt hier im Browser — mit deiner Zunora ID, Bestenlisten und Spielständen.', 'From Zunora and independent developers. Many run right here in your browser — with your Zunora ID, leaderboards and saves.')}</p></div>
      <div class="z-bar">${chip('alle', 'Alle', 'All')}${chip('web', '▶ Im Browser', '▶ In browser')}${chip('android', 'Android', 'Android')}${chip('pc', 'Windows', 'Windows')}${chip('bald', 'Demnächst', 'Coming soon')}
        <input class="z-search" id="gq" type="search" placeholder="${T('Spiele suchen', 'Search games')}" value="${esc(q)}">
        <select class="z-chip" id="gs"><option value="beliebt">${T('Beliebt', 'Popular')}</option><option value="neu">${T('Neu', 'New')}</option><option value="az">A–Z</option></select></div>
      ${l.length ? `<div class="z-shelf">${l.map(ZG.card).join('')}</div>` : `<div class="z-empty">${T('Hier ist noch nichts — schau bald wieder vorbei.', 'Nothing here yet — check back soon.')}</div>`}`;
    const gq = main.querySelector('#gq'); gq.oninput = () => { q = gq.value; const p = gq.selectionStart; drawShelf(); const n = main.querySelector('#gq'); n.focus(); n.setSelectionRange(p, p); };
    const gs = main.querySelector('#gs'); gs.value = sort; gs.onchange = () => { sort = gs.value; drawShelf(); };
    main.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { f = b.dataset.f; drawShelf(); });
    if (window.ZReveal) ZReveal();
  }
  function drawGame(a) {
    viewCount(a.id);
    const sh = ZG.shots(a), web = ZG.isWeb(a), soon = a.status === 'announced';
    const dl = ['android', 'pc'].map((p) => { const v = ZC.latest(a.id, p); return v && ZC.safeUrl(v.file_url) ? `<a class="z-btn ghost" href="${esc(ZC.safeUrl(v.file_url))}" data-dl="${esc(a.id)}">${p === 'android' ? 'Android' : 'Windows'} · ${esc(v.version)}</a>` : ''; }).join('');
    const paid = (a.price_cents || 0) > 0;
    main.innerHTML = `<a class="z-back" href="spiele.html" data-back>‹ ${T('Alle Spiele', 'All games')}</a>
      <div class="z-detail"><div>
        <div class="z-stage" id="stage">${sh[0] ? `<img src="${esc(ZC.media(sh[0].path))}" alt="">` : ZC.icon(a, 'big')}</div>
        ${sh.length > 1 ? `<div class="z-thumbs">${sh.map((s, i) => `<img src="${esc(ZC.media(s.path))}" data-i="${i}" class="${i ? '' : 'on'}" alt="" loading="lazy">`).join('')}</div>` : ''}
        <h2 style="margin-top:22px">${T('Über das Spiel', 'About the game')}</h2><div class="z-desc">${esc(a.description || a.subtitle || '')}</div></div>
      <aside class="z-side">${ZC.icon(a)}<h1>${esc(a.name)}</h1><div class="by">${esc(a.dev_name || a.developer || 'Zunora')}</div>
        ${soon ? `<button class="z-btn off">${T('Demnächst', 'Coming soon')}</button>`
          : web && !paid ? `<button class="z-btn play" data-play="${esc(a.id)}">▶ ${T('Jetzt spielen', 'Play now')}</button><p class="muted" style="font-size:12.5px;margin:4px 0 8px">${T('Läuft im Browser, nichts zu installieren. Mit Zunora ID.', 'Runs in your browser, nothing to install. With Zunora ID.')}</p>`
          : web && paid ? `<a class="z-btn" href="store.html#app=${encodeURIComponent(a.id)}">${T('Im Zunora Store kaufen', 'Buy in the Zunora Store')}</a>` : ''}
        ${dl}
        <div class="z-facts"><div><span>${T('Kategorie', 'Category')}</span><b>${esc(a.category || '—')}</b></div><div><span>${T('Alter', 'Age')}</span><b>${esc(a.age_rating || '—')}</b></div>
          <div><span>${T('Läuft auf', 'Runs on')}</span><b>${ZG.plats(a).map((x) => ZG.PL[x]()).join(', ') || '—'}</b></div><div><span>${T('Preis', 'Price')}</span><b>${paid ? (a.price_cents / 100).toFixed(2).replace('.', ',') + ' €' : T('Kostenlos', 'Free')}</b></div></div>
        ${a.dev_user ? `<p class="muted" style="font-size:12.5px;margin-top:12px">${T('Von einem unabhängigen Entwickler. Vom Zunora-Team geprüft.', 'By an independent developer. Reviewed by the Zunora team.')}</p>` : ''}</aside></div>`;
    main.querySelectorAll('.z-thumbs img').forEach((im) => im.onclick = () => { main.querySelector('#stage').innerHTML = `<img src="${esc(ZC.media(sh[+im.dataset.i].path))}" alt="">`; main.querySelectorAll('.z-thumbs img').forEach((x) => x.classList.toggle('on', x === im)); });
    const pb = main.querySelector('[data-play]'); if (pb) pb.onclick = () => ZW.play(a.id, a.webgame_url);
    main.querySelectorAll('[data-dl]').forEach((x) => x.addEventListener('click', () => ZC.counted(a.id)));
    scrollTo({ top: 0, behavior: 'smooth' });
  }
  function route() {
    const m = /spiel=([a-z0-9-]+)/.exec(location.hash), a = m && all.find((x) => x.id === m[1]);
    if (a) { document.title = a.name + ' · Zunora'; drawGame(a); } else { document.title = T('Spiele · Zunora', 'Games · Zunora'); drawShelf(); }
  }
  main.innerHTML = `<div class="z-empty">${T('Spiele werden geladen …', 'Loading games …')}</div>`;
  try { all = await ZG.load(); } catch { main.innerHTML = `<div class="z-empty">${T('Der Katalog ist gerade nicht erreichbar.', 'The catalogue is not reachable right now.')}</div>`; return; }
  addEventListener('hashchange', route);
  main.addEventListener('click', (e) => { if (e.target.closest('[data-back]')) { e.preventDefault(); history.pushState(null, '', 'spiele.html'); route(); } });
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(route, 0); });
  route();
})();
