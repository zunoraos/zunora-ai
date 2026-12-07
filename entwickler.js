// Zunora-Webseite 3.0 — „Für Entwickler": Download von Zunora Developer (nur echte GitHub-Release-Dateien aus dem Store-Katalog).
(async () => {
  const T = (de, en) => (ZC.L() === 'de' ? de : en), esc = ZC.esc;
  const put = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
  const btn = (v, label) => v && ZC.safeUrl(v.file_url) ? `<a class="z-btn" href="${esc(ZC.safeUrl(v.file_url))}" data-dl>${label} · ${esc(v.version)}${v.size ? ' · ' + esc(ZC.size(v.size)) : ''}</a>` : `<span class="z-btn off">${T('Bald verfügbar', 'Coming soon')}</span>`;
  async function draw() {
    try {
      await ZC.load();
      put('dlAndroid', btn(ZC.latest('developer', 'android'), T('Für Android laden', 'Get for Android')));
      put('dlPc', btn(ZC.latest('developer', 'pc'), T('Für Windows laden', 'Get for Windows')));
      document.querySelectorAll('[data-dl]').forEach((a) => a.addEventListener('click', () => ZC.counted('developer')));
    } catch { put('dlAndroid', `<a class="z-btn" href="download.html">${T('Zum Download', 'To downloads')}</a>`); put('dlPc', `<a class="z-btn" href="download.html">${T('Zum Download', 'To downloads')}</a>`); }
  }
  draw();
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(draw, 0); });
})();
