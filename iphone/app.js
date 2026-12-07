// Zunora Store für iPhone (Web-App). Liest nur öffentliche Daten vom Store-Server (Wartungs-Sperre, Messenger-Symbol)
// und prüft Einladungscodes dort (redeem_invite) – genau wie der Zunora Store auf Android und am PC.
(() => {
  const de = (navigator.language || 'de').toLowerCase().startsWith('de');
  const EN = {
    heute: 'Today', apps: 'Apps', spiele: 'Games',
    wartungKicker: 'MAINTENANCE', wartungTitel: 'The Zunora Store is under maintenance',
    wartungText: 'We are rebuilding things to make everything even better. Check back soon – we will let you know in Zunora News as soon as it continues.',
    neuKicker: 'NEW · WITH INVITE CODE', msgTitel: 'Zunora Messenger for iPhone',
    msgText: 'End-to-end encrypted chats and groups, status, polls, voice and video calls. Currently in testing – with an invite code you can get it right now.',
    msgSub: 'Chats, status and calls', holen: 'Get', oeffnenKurz: 'Open', nurCode: 'Invite code only',
    instTitel: 'Add Zunora Store to your Home Screen', inst1: 'In Safari, tap', inst2: 'Choose “Add to Home Screen”.',
    inst3: 'Tap “Add” – done. The store then opens like its own app.',
    leerText: 'More apps and games will follow.',
    spieleTitel: 'Games come later', spieleText: 'Zunora games are coming to iPhone soon. Until then you can find them in the Zunora Store for Android.',
    codeTitel: 'Invite code', codeText: 'Zunora Messenger for iPhone is currently in testing. With an invite code from the Zunora team you can get it right now.',
    freischalten: 'Unlock', fertigTitel: 'Unlocked', fertigText: 'How to put the Messenger on your iPhone:',
    schritt1: 'Tap “Open Messenger” below. It opens in Safari.', schritt2: 'There, tap', schritt2b: 'and choose “Add to Home Screen”.',
    schritt3: 'Start the Messenger from your Home Screen and sign in with your Zunora ID. If it asks for the code again, enter it there.',
    oeffnen: 'Open Messenger'
  };
  const TX = de ? {
    ph: 'Einladungscode', kurz: 'Bitte gib den ganzen Einladungscode ein.', prueft: 'Wird geprüft …', falsch: 'Dieser Einladungscode stimmt nicht oder gilt nicht mehr.',
    netz: 'Keine Verbindung zum Zunora Store. Bitte prüfe dein Internet und versuch es noch einmal.', viele: 'Zu viele falsche Versuche — bitte in einer Stunde noch einmal.',
    holen: 'Holen', oeffnen: 'Öffnen', frei: 'Freischalten'
  } : {
    ph: 'Invite code', kurz: 'Please enter the whole invite code.', prueft: 'Checking …', falsch: 'This invite code is not correct or no longer valid.',
    netz: 'No connection to the Zunora Store. Please check your internet and try again.', viele: 'Too many wrong attempts — please try again in an hour.',
    holen: 'Get', oeffnen: 'Open', frei: 'Unlock'
  };
  if (!de) {
    document.documentElement.lang = 'en';
    document.querySelectorAll('[data-t]').forEach((el) => { const t = EN[el.dataset.t]; if (t) el.textContent = t; });
    document.getElementById('code').placeholder = TX.ph; document.getElementById('code').setAttribute('aria-label', TX.ph);
    document.getElementById('blattZu').setAttribute('aria-label', 'Close');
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

  // Server: Adresse + öffentlicher Schlüssel aus ../store.json (nur lesen, Codes prüfen)
  const nurGithub = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && x.hostname === 'github.com' && x.pathname.startsWith('/zunoraos/zunora-ai/releases/download/') ? x.href : null; } catch { return null; } };
  let server = null;
  const verbindung = (async () => {
    const cfg = await (await fetch('../store.json', { cache: 'no-store' })).json();
    const url = String(cfg.url || '').replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(cfg.anon || '').startsWith('sb_publishable_')) throw new Error('store.json');
    server = { url, anon: cfg.anon }; return server;
  })();
  (async () => {
    try {
      const s = await verbindung;
      const get = async (p) => { const r = await fetch(s.url + '/rest/v1/' + p, { headers: { apikey: s.anon }, cache: 'no-store' }); return r.ok ? r.json() : []; };
      const [lock, apps] = await Promise.all([get('store_lock?select=lock_from,lock_until&id=eq.1'), get('apps?select=icon_path&id=eq.messenger')]);
      const l = lock[0], jetzt = Date.now();
      if (l && l.lock_from && Date.parse(l.lock_from) <= jetzt && (!l.lock_until || Date.parse(l.lock_until) > jetzt)) document.getElementById('wartung').hidden = false;
      const sym = (apps[0] && nurGithub(apps[0].icon_path)) || 'https://github.com/zunoraos/zunora-ai/releases/download/store-symbole-v2/messenger.png';
      ['msgSymbol', 'msgSymbol2', 'msgSymbol3'].forEach((id) => { const el = document.getElementById(id); if (el) el.src = sym; });
    } catch { /* ohne Internet: Seite bleibt wie sie ist */ }
  })();

  // ---------------------------------------------------------------- Messenger: mit Einladungscode holen
  const APP = 'messenger', MERK = 'einladung.' + APP;
  const norm = (s) => String(s || '').toUpperCase().replace(/\s+/g, '');
  const gemerkt = () => { try { return localStorage.getItem(MERK) || ''; } catch { return ''; } };
  const merken = (c) => { try { localStorage.setItem(MERK, c); } catch { /* privates Surfen */ } };
  const blatt = document.getElementById('blatt'), feld = document.getElementById('code'), ok = document.getElementById('codeOk'), meldung = document.getElementById('codeMeldung');
  const teilCode = document.getElementById('blattCode'), teilFertig = document.getElementById('blattFertig'), link = document.getElementById('oeffnen');

  function knoepfe() {
    const frei = !!gemerkt();
    document.querySelectorAll('[data-holen]').forEach((b) => { b.textContent = frei ? TX.oeffnen : TX.holen; b.classList.toggle('frei', frei); });
  }
  function zeigen() {
    const c = gemerkt();
    teilCode.hidden = !!c; teilFertig.hidden = !c;
    if (c) link.href = '../app/?e=' + encodeURIComponent(c);
    meldung.textContent = ''; ok.disabled = false; ok.textContent = TX.frei;
    blatt.hidden = false; document.body.classList.add('blatt-offen');
    if (!c) setTimeout(() => feld.focus(), 80);
  }
  function schliessen() { blatt.hidden = true; document.body.classList.remove('blatt-offen'); }
  async function pruefen() {
    const c = norm(feld.value);
    if (c.length < 4) { meldung.textContent = TX.kurz; return; }
    ok.disabled = true; ok.textContent = TX.prueft; meldung.textContent = '';
    try {
      const s = server || await verbindung;
      const r = await fetch(s.url + '/rest/v1/rpc/redeem_invite', { method: 'POST', cache: 'no-store',
        headers: { apikey: s.anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_app: APP, p_code: c }) });
      if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch { /* kein JSON */ } throw new Error(/zu viele/i.test(m) ? TX.viele : TX.netz); }
      if ((await r.json()) !== true) throw new Error(TX.falsch);
      merken(c); feld.value = ''; knoepfe(); zeigen();
    } catch (e) {
      meldung.textContent = e && e.message && [TX.viele, TX.falsch, TX.netz].includes(e.message) ? e.message : TX.netz;
      ok.disabled = false; ok.textContent = TX.frei;
    }
  }
  document.querySelectorAll('[data-holen]').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); zeigen(); }));
  document.getElementById('blattZu').addEventListener('click', schliessen);
  blatt.addEventListener('click', (e) => { if (e.target === blatt) schliessen(); });
  ok.addEventListener('click', pruefen);
  feld.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); pruefen(); } });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !blatt.hidden) schliessen(); });
  knoepfe();

  // Offline-Fähigkeit
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
