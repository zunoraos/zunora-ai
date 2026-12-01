// Zunora-Webseite (01.12.2026): Video-Aktion + Sterne aus dem Zunora App Store.
// Liest NUR öffentliche Angaben vom Zunora-ID-Server (öffentlicher Schlüssel aus zid.json): läuft die Aktion, bis wann, die Gewinner,
// Durchschnitts-Sterne und Rezensionen. Einsenden und Bewerten geht nur in der Store-App (mit Zunora ID).
// Sicherheit: alle Texte werden maskiert; Links zu Videos nur, wenn es echte TikTok-Adressen sind.
window.ZA = (() => {
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const L = () => document.documentElement.dataset.l || 'en';
  const T = (de, en) => (L() === 'de' ? de : en);
  const LINK = /^https:\/\/(www\.|m\.|vm\.|vt\.)?tiktok\.com\/[A-Za-z0-9@._\/?=&%-]{4,250}$/i;
  const S = { cfg: null, contest: null, winners: [], ratings: {}, ready: false, subs: [] };

  async function cfg() {
    if (S.cfg) return S.cfg;
    const c = await (await fetch('zid.json', { cache: 'no-store' })).json();
    const url = String(c.url || '').replace(/\/+$/, '');
    if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url) || !String(c.anon || '').startsWith('sb_publishable_')) throw new Error('zid.json');
    return (S.cfg = { url, anon: c.anon });
  }
  async function rpc(fn, body) {
    const c = await cfg();
    const r = await fetch(c.url + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: c.anon, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}), cache: 'no-store' });
    if (!r.ok) throw new Error(String(r.status));
    return r.json();
  }
  const one = (r) => (Array.isArray(r) ? r[0] : r) || null;

  // ------------------------------------------------------------ Aktion
  const visible = () => { const c = S.contest, t = Date.now(); return !!(c && c.active && c.starts_at && Date.parse(c.starts_at) <= t && (!c.ends_at || t < Date.parse(c.ends_at) + 45 * 864e5)); };
  const over = () => !!(S.contest && S.contest.ends_at && Date.parse(S.contest.ends_at) <= Date.now());
  const months = () => Math.max(1, Math.floor(((S.contest && S.contest.plus_days) || 60) / 30));
  const max = () => (S.contest && S.contest.max_winners) || 30;
  const endDay = () => new Date(Date.parse(S.contest.ends_at) - 60000).toLocaleDateString(L() === 'de' ? 'de-DE' : 'en-GB', { day: 'numeric', month: 'long' });
  function badge() {
    const c = S.contest;
    if (c.winners_public && S.winners.length) return `<span class="ak-b done">${T('GEWINNER STEHEN FEST', 'WINNERS ANNOUNCED')}</span>`;
    if (over()) return `<span class="ak-b done">${T('BEENDET — AUSWERTUNG LÄUFT', 'ENDED — JUDGING')}</span>`;
    const d = Math.max(0, Math.ceil((Date.parse(c.ends_at) - Date.now()) / 864e5));
    return `<span class="ak-b">${d <= 1 ? T('NUR NOCH HEUTE', 'LAST DAY') : T('NOCH ' + d + ' TAGE', d + ' DAYS LEFT')}</span>`;
  }
  /** Kennung → lesbarer Name (die Aktions-Seite lädt den Katalog nicht): „messenger" → „Zunora Messenger", „wolkenreich" → „Wolkenreich" */
  const appName = (id) => { const s = String(id || ''); const n = s.charAt(0).toUpperCase() + s.slice(1); return s === 'wolkenreich' ? n : 'Zunora ' + n; };
  const prize = () => T(`Die ${max()} besten Videos gewinnen ${months()} Monate Zunora Plus.`, `The ${max()} best videos win ${months()} months of Zunora Plus.`);
  /** Banner auf Start- und Store-Seite (leer, solange keine Aktion läuft) */
  function banner() {
    if (!visible()) return '';
    return `<a class="ak-banner in" href="aktion.html"><i class="ak-g1"></i><i class="ak-g2"></i>
      <div class="ak-t"><small>${T('VIDEO-AKTION', 'VIDEO CHALLENGE')}</small><b>${T('Zeig Zunora auf TikTok', 'Show Zunora on TikTok')}</b><span>${esc(prize())}</span></div>
      <div class="ak-r">${badge()}<span class="ak-go">${over() ? T('Ansehen', 'View') : T('Mitmachen', 'Join')} ›</span></div></a>`;
  }
  /** Stand + Gewinner für die Aktions-Seite */
  function status() {
    const c = S.contest;
    if (!c || !c.active || !c.starts_at || Date.parse(c.starts_at) > Date.now())
      return `<div class="glass ak-state">${T('Die Aktion läuft gerade nicht. Schau bald wieder vorbei!', 'The challenge is not running right now. Check back soon!')}</div>`;
    const line = over() ? T('Die Aktion lief bis ' + endDay() + '.', 'The challenge ran until ' + endDay() + '.') : T('Einsenden bis ' + endDay() + ', 23:59 Uhr.', 'Submit by ' + endDay() + ', 23:59.');
    let win = '';
    if (over()) {
      win = c.winners_public && S.winners.length
        ? `<h2 class="ak-h">${T('Die Gewinner', 'The winners')}</h2><div class="glass charts">${S.winners.map((w, i) => `<${LINK.test(w.url) ? 'a href="' + esc(w.url) + '" target="_blank" rel="noopener noreferrer"' : 'div'} class="chart">
            <span class="nr ${i < 3 ? 'first' : ''}">${i + 1}</span><span class="t"><b>${esc(w.name)}</b><small>${esc(appName(w.app_id))}</small></span>${LINK.test(w.url) ? `<span class="ak-go">${T('Ansehen', 'Watch')} ›</span>` : ''}</${LINK.test(w.url) ? 'a' : 'div'}>`).join('')}</div>`
        : `<p class="muted">${T('Das Zunora-Team sieht sich gerade alle Videos an — die Gewinner stehen bald hier.', 'The Zunora team is reviewing all videos — the winners will appear here soon.')}</p>`;
    }
    return `<div class="glass ak-state">${badge()} <b>${esc(line)}</b><div class="muted">${esc(prize())}</div></div>${win}`;
  }

  // ------------------------------------------------------------ Sterne
  const stars = (v, px) => `<span class="stars" style="--v:${Math.max(0, Math.min(5, +v || 0))};${px ? 'font-size:' + px + 'px' : ''}"></span>`;
  const rating = (id) => { const r = S.ratings[id]; return r && r.n > 0 ? r : null; };
  const avg = (r) => r.avg.toLocaleString(L() === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  /** kleine Zeile: ★★★★☆ 4,6 · 12 */
  const line = (id) => { const r = rating(id); return r ? `<span class="rl">${stars(r.avg, 12)} ${avg(r)} · ${r.n}</span>` : ''; };
  /** Rezensionen einer App (für das Detail-Fenster), höchstens 6 */
  async function reviews(id) {
    try {
      const l = (await rpc('app_reviews_list', { app: id, lim: 6, sort: 'neu' })) || [];
      const r = rating(id); if (!r) return '';
      return `<h3>${T('Bewertungen & Rezensionen', 'Ratings & reviews')}</h3><div class="rv-sum"><b>${avg(r)}</b>${stars(r.avg, 18)}<small>${r.n === 1 ? T('1 Bewertung', '1 rating') : r.n + T(' Bewertungen', ' ratings')}</small></div>
        ${l.map((v) => `<div class="glass rv"><div class="rv-h"><b>${esc(v.title || '')}</b>${stars(v.stars, 12)}</div>${v.body ? `<p>${esc(v.body)}</p>` : ''}<small>${esc(v.name || '')}</small>
          ${v.reply ? `<div class="rv-reply"><small>${T('Antwort von Zunora', 'Reply from Zunora')}</small><p>${esc(v.reply)}</p></div>` : ''}</div>`).join('')}
        <p class="muted">${T('Bewerten kannst du in der App „Zunora App Store“.', 'You can rate in the Zunora App Store app.')}</p>`;
    } catch { return ''; }
  }

  function paint() {
    document.querySelectorAll('[data-ak="banner"]').forEach((el) => { el.innerHTML = banner(); });
    document.querySelectorAll('[data-ak="status"]').forEach((el) => { el.innerHTML = status(); });
  }
  async function load() {
    try { S.contest = one(await rpc('video_contest_info')); } catch { S.contest = null; }
    try { S.winners = S.contest && S.contest.winners_public ? (await rpc('video_winners')) || [] : []; } catch { S.winners = []; }
    try { const a = (await rpc('app_ratings')) || []; S.ratings = {}; a.forEach((o) => { S.ratings[o.app_id] = { n: +o.n || 0, avg: +o.avg || 0 }; }); } catch { }
    S.ready = true; paint(); S.subs.forEach((f) => { try { f(); } catch { } });
  }
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(paint, 0); });
  load();
  return { line, stars, rating, avg, reviews, visible, reload: load, onReady: (f) => { if (S.ready) f(); else S.subs.push(f); } };
})();
