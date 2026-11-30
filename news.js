// Zunora-Webseite 2.0 (30.11.2026): „Neu bei Zunora" — die neuesten Meldungen aus Zunora News (Store-Server, nur LESEN, öffentlicher Schlüssel).
// Sicherheit: alle Texte werden maskiert (ZC.esc). Ohne Verbindung oder ohne Meldungen bleibt der Bereich verborgen.
(async () => {
  const sec = document.getElementById('newsBox'), box = document.getElementById('newsLive'); if (!sec || !box || typeof ZC === 'undefined') return;
  const KIND = {
    neu: { de: 'Neu', en: 'New', c: '#b57cff' }, info: { de: 'Info', en: 'Info', c: '#5aa9ff' },
    wartung: { de: 'Wartung', en: 'Maintenance', c: '#5aa9ff' }, stoerung: { de: 'Störung', en: 'Outage', c: '#ff4d4f' }, behoben: { de: 'Behoben', en: 'Resolved', c: '#34c759' },
  };
  try {
    const r = await fetch('store.json', { cache: 'no-store' }); const cfg = await r.json();
    const url = String(cfg.url || '').replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(cfg.anon || '').startsWith('sb_publishable_')) return;
    const now = new Date().toISOString();
    const res = await fetch(url + '/rest/v1/news_posts?select=kind,title,body,show_from,pinned&published=eq.true'
      + '&show_from=lte.' + encodeURIComponent(now) + '&or=' + encodeURIComponent('(show_until.is.null,show_until.gt.' + now + ')')
      + '&order=pinned.desc,show_from.desc&limit=3',
      { headers: { apikey: cfg.anon }, cache: 'no-store' });
    if (!res.ok) return;
    const posts = await res.json();
    if (!Array.isArray(posts) || !posts.length) return;
    const day = (t) => { try { return new Date(t).toLocaleDateString(ZC.L() === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long' }); } catch { return ''; } };
    const short = (s) => { const t = String(s || '').replace(/^##\s.*$/gm, '').replace(/\s+/g, ' ').trim(); return t.length > 170 ? t.slice(0, 168).replace(/\s\S*$/, '') + ' …' : t; };
    box.innerHTML = posts.map((p) => {
      const k = KIND[p.kind] || KIND.info;
      return `<a class="glass news-card reveal" href="store.html#app=news" style="--kc:${k.c}">
        <span class="k"><svg class="zi"><use href="#i-sparkle"/></svg><span lang="de">${k.de}</span><span lang="en">${k.en}</span></span>
        <b>${ZC.esc(p.title)}</b><p>${ZC.esc(short(p.body))}</p><time>${ZC.esc(day(p.show_from))}</time></a>`;
    }).join('');
    sec.hidden = false;
    if (window.ZReveal) window.ZReveal();
  } catch { /* Bereich bleibt verborgen */ }
})();
