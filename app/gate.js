/* Zunora Messenger Web-App — Testphase: nur mit Einladungscode (07.12.2026).
   Der Code steht NICHT in dieser Datei. Er wird einmal beim Store-Server geprüft (redeem_invite, App „messenger“),
   genau wie die Einladungscodes im Zunora Store. Codes legt der Betreiber im Studio an (oder per Store-SQL) und kann sie dort auch abschalten.
   Danach merkt sich das Gerät die Freigabe und fragt nicht wieder — die App startet dann auch ohne Internet.
   Der Zunora Store fürs iPhone übergibt den Code in der Adresse (?e=CODE), dann fragt die App nicht noch einmal.
   Hinweis: Das ist eine Tür für Tester, kein Schutz der Daten — die Daten schützt weiter die Anmeldung und die Ende-zu-Ende-Verschlüsselung. */
(function () {
  'use strict';
  const STORE = 'https://gbthapdqdzkulqaduzgv.supabase.co';          // Zunora Store (öffentliche Adresse)
  const ANON = 'sb_publishable_hF09w0LKVEd3SeLrAhSRPg_Zw5q8q0O';      // öffentlicher Schlüssel (steht auch in store.json)
  const APP = 'messenger';
  const KEY = 'zweb-einladung';
  let saved = ''; try { saved = localStorage.getItem(KEY) || ''; } catch (e) { }
  if (saved) return;

  const norm = (s) => String(s || '').toUpperCase().replace(/\s+/g, '');
  const en = !/^de/i.test(navigator.language || 'de');
  const TX = en ? {
    tag: 'Test phase', h: 'Zunora Messenger for iPhone', p: 'The web app is currently open by invitation only. Please enter your invite code.',
    ph: 'Invite code', go: 'Continue', wait: 'Checking …', bad: 'This invite code is not correct or no longer valid.',
    net: 'No connection to the Zunora Store. Please check your internet and try again.', many: 'Too many wrong attempts — please try again in an hour.'
  } : {
    tag: 'Testphase', h: 'Zunora Messenger fürs iPhone', p: 'Die Web-App ist gerade nur mit Einladung geöffnet. Bitte gib deinen Einladungscode ein.',
    ph: 'Einladungscode', go: 'Weiter', wait: 'Wird geprüft …', bad: 'Dieser Einladungscode stimmt nicht oder gilt nicht mehr.',
    net: 'Keine Verbindung zum Zunora Store. Bitte prüfe dein Internet und versuch es noch einmal.', many: 'Zu viele falsche Versuche — bitte in einer Stunde noch einmal.'
  };

  /** true = gültig · false = falsch · wirft bei Netz-/Serverfehler */
  async function check(code) {
    const r = await fetch(STORE + '/rest/v1/rpc/redeem_invite', { method: 'POST', cache: 'no-store',
      headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_app: APP, p_code: code }) });
    if (!r.ok) { let m = ''; try { m = (await r.json()).message || ''; } catch (e) { } const x = new Error(/zu viele/i.test(m) ? TX.many : TX.net); x.many = /zu viele/i.test(m); throw x; }
    return (await r.json()) === true;
  }

  document.documentElement.classList.add('zgate');
  const css = `html.zgate body > *:not(#zgate){visibility:hidden!important}
    #zgate{position:fixed;inset:0;z-index:2147483647;display:flex;align-items:center;justify-content:center;padding:24px;
      padding-top:calc(24px + env(safe-area-inset-top));background:radial-gradient(120% 80% at 20% 0%,#7a2bff55,transparent 60%),radial-gradient(120% 80% at 100% 100%,#2f7bff44,transparent 60%),#100e1f;
      color:#fff;font:16px/1.45 -apple-system,BlinkMacSystemFont,"Segoe UI",system-ui,sans-serif}
    #zgate .box{width:100%;max-width:380px;background:rgba(255,255,255,.08);border:1px solid rgba(255,255,255,.14);border-radius:28px;padding:26px 22px;
      backdrop-filter:blur(22px);-webkit-backdrop-filter:blur(22px);box-shadow:0 20px 60px rgba(0,0,0,.45);text-align:center}
    #zgate img{display:block;width:76px;height:76px;border-radius:20px;margin:0 auto 12px}
    #zgate h1{font-size:22px;margin:0 0 4px} #zgate p{margin:0 0 16px;color:rgba(255,255,255,.75);font-size:14px}
    #zgate .tag{display:inline-block;font-size:12px;font-weight:600;padding:3px 10px;border-radius:99px;background:#ffc23d;color:#2b1b00;margin-bottom:10px}
    #zgate input{width:100%;box-sizing:border-box;font-size:17px;padding:14px 16px;border-radius:16px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:#fff;text-align:center;outline:none;text-transform:uppercase;letter-spacing:1px}
    #zgate input::placeholder{text-transform:none;letter-spacing:0}
    #zgate input:focus{border-color:#9b7bff}
    #zgate button{width:100%;margin-top:12px;font-size:17px;font-weight:600;padding:14px;border:0;border-radius:16px;color:#fff;background:linear-gradient(135deg,#7c5cff,#2f7bff);cursor:pointer}
    #zgate button:disabled{opacity:.6}
    #zgate .err{min-height:20px;margin-top:10px;color:#ff8aa8;font-size:14px}
    #zgate.shake .box{animation:zgs .35s} @keyframes zgs{25%{transform:translateX(-8px)}75%{transform:translateX(8px)}}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  function open(code) {
    try { localStorage.setItem(KEY, code); } catch (x) { }
    const g = document.getElementById('zgate'); if (g) g.remove();
    document.documentElement.classList.remove('zgate');
    dispatchEvent(new Event('resize'));
  }
  function show(first) {
    if (document.getElementById('zgate')) return;
    const g = document.createElement('div'); g.id = 'zgate';
    g.innerHTML = `<form class="box" autocomplete="off" data-notr translate="no"><img src="icons/icon-192.png" alt=""><div class="tag"></div>
      <h1></h1><p></p>
      <input id="zgCode" type="text" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="40">
      <button type="submit"></button><div class="err" id="zgErr" role="alert"></div></form>`;
    g.querySelector('.tag').textContent = TX.tag; g.querySelector('h1').textContent = TX.h; g.querySelector('p').textContent = TX.p;
    const f = g.querySelector('form'), inp = g.querySelector('#zgCode'), err = g.querySelector('#zgErr'), btn = g.querySelector('button');
    inp.placeholder = TX.ph; inp.setAttribute('aria-label', TX.ph); btn.textContent = TX.go;
    document.body.appendChild(g);
    const shake = (t) => { err.textContent = t; g.classList.remove('shake'); void g.offsetWidth; g.classList.add('shake'); };
    async function tryCode(v, quiet) {
      if (v.length < 4) { if (!quiet) shake(TX.bad); return; }
      btn.disabled = true; btn.textContent = TX.wait; err.textContent = '';
      try {
        if (await check(v)) return open(v);
        if (!quiet) { shake(TX.bad); inp.select(); }
      } catch (x) { shake(x.message || TX.net); }
      btn.disabled = false; btn.textContent = TX.go;
    }
    f.onsubmit = (e) => { e.preventDefault(); tryCode(norm(inp.value), false); };
    if (first) { inp.value = first; tryCode(first, false); } else setTimeout(() => inp.focus(), 50);
  }
  // Code aus der Adresse (vom Zunora Store fürs iPhone): ?e=CODE oder #e=CODE
  let fromUrl = '';
  try { const m = /[?&#]e=([A-Za-z0-9-]{4,32})/.exec(location.search + location.hash); if (m) fromUrl = norm(m[1]); } catch (e) { }
  const start = () => show(fromUrl);
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
