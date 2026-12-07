// Zunora Store für iPhone — Developer 2.0 Teil D: Web-Spiele (spielen über die Webseite, mit Zunora ID) und iPhone-Web-Apps von Entwicklern.
// Liest nur öffentliche Katalog-Daten (öffentlicher Schlüssel). Alle Texte werden maskiert.
(() => {
  const de = (navigator.language || 'de').toLowerCase().startsWith('de');
  const T = (d, e) => (de ? d : e);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const isWeb = (a) => (a.platforms || []).includes('webgame') && /^https:\/\/[a-z0-9-]+\.[a-z0-9-]+\.pages\.dev\//.test(a.webgame_url || '');
  const webApp = (a) => (a.platforms || []).includes('web') && /^https:\/\//.test(a.website || '') && a.dev_user;
  (async () => {
    try {
      const cfg = await (await fetch('../store.json', { cache: 'no-store' })).json();
      const url = String(cfg.url || '').replace(/\/+$/, '');
      if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(cfg.anon || '').startsWith('sb_publishable_')) return;
      const r = await fetch(url + '/rest/v1/apps?select=id,name,subtitle,kind,platforms,webgame_url,website,icon_path,dev_user,dev_name,developer,access,status,price_cents&published=eq.true&order=sort.asc,name.asc', { headers: { apikey: cfg.anon }, cache: 'no-store' });
      if (!r.ok) return;
      const apps = (await r.json()).filter((a) => a.access !== 'invite' && a.status !== 'announced');
      const icon = (a) => a.icon_path ? `<img class="symbol" src="${esc(String(a.icon_path).startsWith('https://') ? a.icon_path : url + '/storage/v1/object/public/store-media/' + String(a.icon_path).split('/').map(encodeURIComponent).join('/'))}" alt="" width="64" height="64">` : `<span class="symbol leer-symbol">${esc((a.name || '?').charAt(0))}</span>`;
      const zeile = (a, i, knopf) => `<div class="app-zeile ${i ? '' : 'erste'}">${icon(a)}<div class="app-text"><b>${esc(a.name)}</b><span>${esc(a.subtitle || a.dev_name || a.developer || '')}</span></div>${knopf}</div>`;
      // Spiele: im Browser spielen (auf der Zunora-Webseite, dort mit Zunora ID anmelden)
      const spiele = apps.filter((a) => isWeb(a) && !(a.price_cents > 0));
      if (spiele.length) {
        document.getElementById('s-spiele').innerHTML = `<article class="karte liste">${spiele.map((a, i) => zeile(a, i, `<a class="knopf holen" href="../spiele.html#spiel=${encodeURIComponent(a.id)}" target="_blank" rel="noopener">${T('Spielen', 'Play')}</a>`)).join('')}</article>
          <p class="fuss">${T('Läuft in Safari — mit deiner Zunora ID, Bestenlisten und Spielständen.', 'Runs in Safari — with your Zunora ID, leaderboards and saves.')}</p><p class="fuss"><a href="../konto.html" target="_blank" rel="noopener">${T('Meine Käufe · Geld zurück ›', 'My purchases · Refunds ›')}</a></p>`;
      }
      // Apps: Web-Apps von Entwicklern (öffnen in Safari, dann „Zum Home-Bildschirm")
      const web = apps.filter(webApp);
      if (web.length) {
        const box = document.createElement('article'); box.className = 'karte liste';
        box.innerHTML = `<h3>${T('Von Entwicklern', 'From developers')}</h3>` + web.map((a, i) => zeile(a, i, `<a class="knopf holen" href="${esc(a.website)}" target="_blank" rel="noopener noreferrer">${T('Öffnen', 'Open')}</a>`)).join('');
        const fuss = document.querySelector('#s-apps .fuss'); fuss.parentNode.insertBefore(box, fuss);
      }
    } catch { /* ohne Internet bleibt alles wie es ist */ }
  })();
})();
