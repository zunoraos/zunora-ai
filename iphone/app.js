// Zunora Store für iPhone (Web-App). Liest nur öffentliche Daten vom Store-Server (Wartungs-Sperre, Messenger-Symbol).
(() => {
  const de = (navigator.language || 'de').toLowerCase().startsWith('de');
  const EN = {
    heute: 'Today', apps: 'Apps', spiele: 'Games',
    wartungKicker: 'MAINTENANCE', wartungTitel: 'The Zunora Store is under maintenance',
    wartungText: 'We are rebuilding things to make everything even better. Check back soon – we will let you know in Zunora News as soon as it continues.',
    bald: 'COMING TO IPHONE', msgTitel: 'Zunora Messenger is coming to iPhone',
    msgText: 'End-to-end encrypted chats and groups, status, polls, voice and video calls – soon right here in the Zunora Store for your iPhone.',
    msgSub: 'Chats, status and calls', demnaechst: 'Coming soon',
    instTitel: 'Add Zunora Store to your Home Screen', inst1: 'In Safari, tap', inst2: 'Choose “Add to Home Screen”.',
    inst3: 'Tap “Add” – done. The store then opens like its own app.',
    leerTitel: 'No iPhone apps yet', leerText: 'Zunora Messenger comes first. More apps and games will follow.',
    spieleTitel: 'Games come later', spieleText: 'Zunora games are coming to iPhone soon. Until then you can find them in the Zunora Store for Android.'
  };
  if (!de) {
    document.documentElement.lang = 'en';
    document.querySelectorAll('[data-t]').forEach((el) => { const t = EN[el.dataset.t]; if (t) el.textContent = t; });
  }

  // Datum oben wie im App Store
  document.getElementById('datum').textContent = new Date().toLocaleDateString(de ? 'de-DE' : 'en-US', { weekday: 'long', day: 'numeric', month: 'long' });

  // Bereiche unten
  const titel = document.querySelector('h1');
  document.querySelectorAll('.leiste button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll('.leiste button').forEach((x) => x.classList.toggle('an', x === b));
    document.querySelectorAll('.seite').forEach((s) => s.classList.toggle('an', s.id === 's-' + b.dataset.s));
    titel.textContent = b.querySelector('span').textContent;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }));

  // Hinweis „Zum Home-Bildschirm“ nur in Safari auf iPhone/iPad, wenn noch nicht installiert
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const installiert = window.navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  if (ios && !installiert) document.getElementById('installieren').hidden = false;

  // Server: Wartungs-Sperre + Messenger-Symbol (nur öffentlicher Schlüssel, nur lesen)
  const nurGithub = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'github.com' && x.pathname.startsWith('/zunoraos/zunora-ai/releases/download/') ? x.href : null; } catch { return null; } };
  (async () => {
    try {
      const cfg = await (await fetch('../store.json', { cache: 'no-store' })).json();
      const url = String(cfg.url || '').replace(/\/+$/, '');
      if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(cfg.anon || '').startsWith('sb_publishable_')) return;
      const get = async (p) => { const r = await fetch(url + '/rest/v1/' + p, { headers: { apikey: cfg.anon }, cache: 'no-store' }); return r.ok ? r.json() : []; };
      const [lock, apps] = await Promise.all([get('store_lock?select=lock_from,lock_until&id=eq.1'), get('apps?select=icon_path&id=eq.messenger')]);
      const l = lock[0], jetzt = Date.now();
      if (l && l.lock_from && Date.parse(l.lock_from) <= jetzt && (!l.lock_until || Date.parse(l.lock_until) > jetzt)) document.getElementById('wartung').hidden = false;
      const sym = apps[0] && nurGithub(apps[0].icon_path);
      document.getElementById('msgSymbol').src = sym || 'https://github.com/zunoraos/zunora-ai/releases/download/store-symbole-v2/messenger.png';
    } catch { /* ohne Internet: Seite bleibt wie sie ist */ }
  })();

  // Offline-Fähigkeit
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
