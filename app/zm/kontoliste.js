/* Zunora Messenger am PC — 1.4.0-beta.2: übersichtlichere Konto-Seite (wie am Handy, MKontoUi.kt).
   Oben das Profil (Bild, Name, @Nutzername, QR-Code, Teilen), darunter eine Liste wie beim iPhone — jede Zeile öffnet ihre Unterseite.
   Die Konto-Inhalte der anderen Teile (mehr.js, wuensche.js, start.js, pluslook.js) bleiben unverändert: sie werden ganz gerendert und
   verdrahtet, hier nur nach Unterseite ein- und ausgeblendet (so funktionieren alle Knöpfe weiter). */
(function (root) {
  'use strict';
  const T = (s) => (root.ZLang ? root.ZLang.t(s) : s);
  const ROWS = [
    ['konto-profil', 'user', 'Profil bearbeiten', 'Name, Info, Profilbild, Stimmung, Links'],
    ['konto-name', 'hash', 'Nutzername', ''],
    ['konto-storys', 'star', 'Meine Storys', 'Archiv und Highlights'],
    ['konto-look', 'sparkle', 'Profil-Look & Statistik', 'Dein Jahr im Messenger'],
    ['konto-sicherheit', 'key', 'Sicherheit & Passwort', 'Passwort, Geräte-Ampel'],
    ['konto-geraete', 'shield', 'Geräte', 'Wo du angemeldet bist'],
    ['konto-konten', 'account', 'Konten', 'Zweites Konto in eigenem Fenster'],
    ['konto-daten', 'download', 'Meine Daten', 'Herunterladen, Datenschutz'],
    ['konto-abmelden', 'logout', 'Abmelden', 'Auf diesem PC oder überall abmelden', true],
  ];
  const GROUPS = [[0, 4], [4, 8], [8, 9]];
  /** Zu welcher Unterseite gehört ein Teil der Konto-Seite? (an festen Kennungen erkannt, nicht am Text — der ist übersetzt) */
  const MARKS = [['.khero', 'hero'], ['.k2card', 'konto-konten'], ['#kArchiv', 'konto-storys'], ['#setDisp', 'konto-profil'], ['#zwMore', 'konto-profil'],
    ['#setUname', 'konto-name'], ['#pwOld', 'konto-sicherheit'], ['#zwDev', 'konto-sicherheit'], ['[data-act="logout"]', 'konto-abmelden'],
    ['#zExMsgs', 'konto-daten'], ['[data-act="zExport"]', 'konto-daten'], ['#plLook', 'konto-look'], ['.zw-stats', 'konto-look'], ['[data-setpage="plus"]', 'konto-look']];
  function pageOf(node) {
    if (!(node instanceof Element)) return null;
    for (const [sel, p] of MARKS) if (node.matches(sel) || node.querySelector(sel)) return p;
    return null;
  }
  const isPage = (p) => p === 'konto' || ROWS.some((r) => r[0] === p);
  const parent = (p) => (p && p.startsWith('konto-') ? 'konto' : '');
  const title = (p) => { const r = ROWS.find((x) => x[0] === p); return r ? r[2] : null; };
  /** Body-Schlüssel für ui.js (alle Konto-Unterseiten nutzen den Inhalt „konto"; Geräte die Seite „geraete") */
  const bodyKey = (p) => (p === 'konto-geraete' ? 'geraete' : isPage(p) ? 'konto' : p);

  /** Teile der Seite der Reihe nach einer Unterseite zuordnen; Teile ohne Kennung (Überschriften, Hinweise) gehören zum nächsten bzw. vorigen Teil */
  function classify(nodes) {
    const out = nodes.map(pageOf);
    for (let i = 0; i < out.length; i++) if (!out[i]) { let j = i + 1; while (j < out.length && !out[j]) j++; out[i] = j < out.length ? out[j] : (out[i - 1] || 'konto-profil'); }
    // ein Teil, der zwischen zwei gleichen liegt und selbst keine Kennung hat, ist schon richtig; Überschriften (.cat) nehmen den Folgenden
    return out;
  }

  function apply(el, p, H) {
    if (!isPage(p) || p === 'konto-geraete') return;
    const sc = el.querySelector('.scroll'); if (!sc) return;
    const nodes = [...sc.children];
    const pages = classify(nodes);
    nodes.forEach((n, i) => { const show = p === 'konto' ? pages[i] === 'hero' : pages[i] === p; n.classList.toggle('hidden', !show); });
    if (p === 'konto-daten') sc.insertAdjacentHTML('beforeend', `<div class="kcard"><div class="kh">${H.I('lock', 18)}<b>${T('Datenschutz')}</b></div><div class="small muted">${T('Wer dich finden kann, wer was sieht, Anfragen und Blockierte.')}</div><button class="btn ghost" data-setpage="datenschutz" style="width:100%;margin-top:8px">${T('Zum Datenschutz')}</button></div>`);
    if (p === 'konto-sicherheit') sc.querySelectorAll('[data-setpage="geraete"]').forEach((b) => b.dataset.setpage = 'konto-geraete');
    if (p !== 'konto') return;
    const me = H.S.me || {};
    const sub = { 'konto-name': '@' + (me.username || H.Api.username || '') };
    const rowHtml = (r) => `<div class="row setsec krow ${r[4] ? 'kdanger' : ''}" data-setpage="${r[0]}"><span class="secic">${H.I(r[1], 19)}</span><div class="main"><div class="title">${T(r[2])}</div><div class="prev">${H.esc(sub[r[0]] || T(r[3]))}</div></div>${H.I('forward', 14)}</div>`;
    sc.insertAdjacentHTML('beforeend', GROUPS.map(([a, b]) => `<div class="kgroup">${ROWS.slice(a, b).map(rowHtml).join('')}</div>`).join(''));
  }

  root.ZMKontoListe = { ROWS, isPage, parent, title, bodyKey, apply, classify, pageOf };
})(typeof window !== 'undefined' ? window : globalThis);
