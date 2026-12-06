// Download-Seite: Gerät erkennen, Plattform wählen, neueste Versionen live aus dem Katalog (sonst feste Links).
(() => {
  const FALLBACK = {
    store: { android: { url: 'https://github.com/zunoraos/zunora-ai/releases/download/store-store-android-v1.1.1/store-android-1.1.1.apk', version: '1.1.1' },
             pc: { url: 'https://github.com/zunoraos/zunora-ai/releases/download/store-store-pc-v1.2.0/store-pc-1.2.0.zip', version: '1.2.0' } },
    messenger: { android: { url: 'https://github.com/zunoraos/zunora-ai/releases/download/store-messenger-android-v1.1.2-beta.5/messenger-android-1.1.2-beta.5.apk', version: '1.1.2-beta.5' },
                 pc: { url: 'https://github.com/zunoraos/zunora-ai/releases/download/store-messenger-pc-v1.1.2-beta.6/messenger-pc-1.1.2-beta.6.zip', version: '1.1.2-beta.6' } },
  };
  const ua = navigator.userAgent || '';
  const ios = /iPhone|iPad|iPod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  const guess = ios ? 'iphone' : /Android/i.test(ua) ? 'android' : /Windows/i.test(ua) ? 'windows' : (location.hash === '#windows' ? 'windows' : 'android');
  let plat = ['#windows', '#android', '#iphone'].includes(location.hash) ? location.hash.slice(1) : guess;
  let live = null;
  // Knopf-Texte merken (für den Wechsel zum iPhone und zurück)
  const label = {};
  document.querySelectorAll('[data-dl]').forEach((a) => { label[a.dataset.dl] = [...a.querySelectorAll('span')].map((s) => s.textContent); });
  const setLabel = (a, de, en) => { const s = a.querySelectorAll('span'); if (s[0]) s[0].textContent = de; if (s[1]) s[1].textContent = en; };

  function drawIphone() {
    // iPhone: Zunora Store als Web-App (website/iphone), Messenger nur angekündigt
    const st = document.querySelector('[data-dl="store"]');
    if (st) { st.href = 'iphone/'; st.onclick = null; st.classList.remove('off'); st.removeAttribute('aria-disabled'); setLabel(st, 'Holen', 'Get'); }
    const ms = document.querySelector('[data-dl="messenger"]');
    if (ms) { ms.removeAttribute('href'); ms.onclick = (e) => e.preventDefault(); ms.classList.add('off'); ms.setAttribute('aria-disabled', 'true'); setLabel(ms, 'Demnächst', 'Coming soon'); }
    const m1 = document.querySelector('[data-meta="store"]'); if (m1) m1.textContent = 'iPhone & iPad · Web-App';
    const m2 = document.querySelector('[data-meta="messenger"]'); if (m2) m2.textContent = 'iPhone & iPad · ' + (ZC.L() === 'de' ? 'demnächst' : 'coming soon');
    document.querySelectorAll('[data-sha]').forEach((s) => { s.textContent = ''; });
  }

  function draw() {
    const p = plat === 'windows' ? 'pc' : 'android';
    document.querySelectorAll('#platTabs button').forEach((b) => b.classList.toggle('on', b.dataset.p === plat));
    document.querySelectorAll('[data-steps]').forEach((d) => { d.style.display = d.dataset.steps === plat ? '' : 'none'; });
    const de = ZC.L() === 'de';
    const rec = document.getElementById('recText');
    rec.textContent = plat === guess ? (de ? '✓ Passend für dein Gerät' : '✓ Matches your device') : (de ? 'Für ein anderes Gerät' : 'For another device');
    if (plat === 'iphone') { drawIphone(); return; }
    document.querySelectorAll('[data-dl]').forEach((a) => { a.classList.remove('off'); a.removeAttribute('aria-disabled'); const t = label[a.dataset.dl]; if (t) setLabel(a, t[0], t[1]); });
    for (const id of ['store', 'messenger']) {
      const v = (live && ZC.latest(id, p)) || null;
      const fb = FALLBACK[id][p];
      const url = v ? ZC.safeUrl(v.file_url) : fb.url;
      const a = document.querySelector(`[data-dl="${id}"]`); if (a && url) { a.href = url; a.onclick = () => ZC.counted(id); }
      const m = document.querySelector(`[data-meta="${id}"]`);
      if (m) m.textContent = (plat === 'windows' ? 'Windows · ' : 'Android · ') + 'Version ' + (v ? v.version : fb.version) + (v && v.size ? ' · ' + ZC.size(v.size) : '');
      const s = document.querySelector(`[data-sha="${id}"]`);
      if (s) s.textContent = v && v.sha256 ? 'SHA-256: ' + v.sha256 : '';
    }
  }
  document.getElementById('platTabs').addEventListener('click', (e) => { const b = e.target.closest('button[data-p]'); if (b) { plat = b.dataset.p; history.replaceState(null, '', '#' + plat); draw(); } });
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(draw, 0); });
  draw();
  ZC.load().then((d) => { live = d; draw(); }).catch(() => { });
})();
