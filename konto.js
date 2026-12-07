// Zunora-Webseite 3.0 — „Zunora ID & Plus": angemeldet sein, Plus-Stand, verbundene Spiele trennen, abmelden.
(() => {
  const box = document.getElementById('kontoBox'); if (!box) return;
  const { T, esc } = ZW;
  const day = (s) => { try { return new Date(s).toLocaleDateString(T('de-DE', 'en-GB'), { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return ''; } };
  async function draw() {
    if (!ZW.loggedIn) {
      box.innerHTML = `<h2 style="margin-top:0">${T('Melde dich an', 'Sign in')}</h2><p class="muted">${T('Mit deiner Zunora ID spielst du Web-Spiele, siehst deine verbundenen Spiele und deinen Plus-Stand.', 'With your Zunora ID you can play web games and see your connected games and Plus status.')}</p>
        <button class="z-btn" data-in>${T('Mit Zunora ID anmelden', 'Sign in with Zunora ID')}</button>`;
      box.querySelector('[data-in]').onclick = () => ZW.login(); return;
    }
    box.innerHTML = `<h2 style="margin-top:0">@${esc(ZW.name)}</h2><div id="kPlus" class="muted">${T('Plus wird geprüft …', 'Checking Plus …')}</div>
      <h3>${T('Meine Käufe', 'My purchases')}</h3><p class="muted small" style="margin-top:-6px">${T('Innerhalb von 14 Tagen nach dem Kauf kannst du dein Geld zurück beantragen — das Zunora-Team prüft jeden Antrag.', 'Within 14 days of a purchase you can ask for a refund — the Zunora team reviews every request.')}</p><div id="kBuy" class="muted">${T('Wird geladen …', 'Loading …')}</div>
      <h3>${T('Verbundene Spiele', 'Connected games')}</h3><div id="kLinks" class="muted">${T('Wird geladen …', 'Loading …')}</div>
      <div style="display:flex;justify-content:flex-end;margin-top:18px"><button class="z-btn ghost small" data-out>${T('Abmelden', 'Sign out')}</button></div>`;
    box.querySelector('[data-out]').onclick = async () => { await ZW.signOut(); ZW.toast(T('Abgemeldet.', 'Signed out.')); };
    try {
      const r = await ZW.rpc('my_subscription'); const x = (Array.isArray(r) ? r[0] : r) || {};
      box.querySelector('#kPlus').innerHTML = x.active
        ? `✦ <b>Zunora Plus</b> ${T('ist aktiv', 'is active')}${x.ends_at ? ' · ' + T('bis ', 'until ') + esc(day(x.ends_at)) : ''}`
        : `${T('Kein Zunora Plus.', 'No Zunora Plus.')} <a class="z-link" href="abo.html">${T('Plus ansehen ›', 'See Plus ›')}</a>`;
    } catch { box.querySelector('#kPlus').textContent = ''; }
    links(); buys();
  }
  async function links() {
    const el = box.querySelector('#kLinks'); if (!el) return;
    let l = []; try { l = await ZW.rpc('sdk_my_links') || []; } catch (e) { el.textContent = e.message; return; }
    let names = {}; try { const d = typeof ZC !== 'undefined' ? await ZC.load() : null; if (d) names = Object.fromEntries(d.apps.map((a) => [a.id, a.name])); } catch { }
    el.innerHTML = l.length ? l.map((x) => `<div style="display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--line)">
        <span><b style="color:var(--text)">${esc(names[x.game_id] || x.game_id)}</b><br><small>${T('zuletzt', 'last')} ${esc(day(x.last_at))}</small></span>
        <button class="z-btn ghost small" data-un="${esc(x.id)}">${T('Trennen', 'Disconnect')}</button></div>`).join('')
      : T('Noch kein Spiel verbunden.', 'No game connected yet.');
    el.querySelectorAll('[data-un]').forEach((b) => b.onclick = async () => { b.disabled = true; try { await ZW.rpc('sdk_unlink', { p_id: b.dataset.un }); links(); } catch (e) { ZW.toast(e.message); b.disabled = false; } });
  }
  // Developer 2.0 Teil F (ZID-SQL 125): Meine Käufe + Geld zurück
  const eur = (c) => (Number(c || 0) / 100).toLocaleString(T('de-DE', 'en-GB'), { style: 'currency', currency: 'EUR' });
  async function buys() {
    const el = box.querySelector('#kBuy'); if (!el) return;
    let l = []; try { l = await ZW.rpc('my_purchases') || []; } catch (e) { el.textContent = e.message; return; }
    let names = {}; try { const d = typeof ZC !== 'undefined' ? await ZC.load() : null; if (d) names = Object.fromEntries(d.apps.map((a) => [a.id, a.name])); } catch { }
    el.innerHTML = !l.length ? T('Noch nichts gekauft.', 'No purchases yet.') : l.map((p, i) => {
      const r = p.request || {};
      const st = p.refunded ? `<br><small style="color:#3ddc97">${T('Erstattet', 'Refunded')}</small>`
        : r.status === 'offen' ? `<br><small style="color:#ffb020">${T('Geld zurück beantragt', 'Refund requested')}</small>`
        : r.status === 'abgelehnt' ? `<br><small style="color:#ff6b6b">${T('Abgelehnt: ', 'Declined: ')}${esc(r.note || '')}</small>` : '';
      return `<div style="padding:8px 0;border-top:1px solid var(--line)"><div style="display:flex;justify-content:space-between;gap:10px"><span><b style="color:var(--text)">${esc(p.title)}</b><br><small>${esc(names[p.app] || p.app)} · ${esc(day(p.at))}</small>${st}</span><b style="color:var(--text)">${eur(p.amount_cents)}</b></div>
        ${p.refundable ? `<div data-rf="${i}"><button class="z-btn ghost small" data-rq="${i}" style="margin-top:6px">${T('Geld zurück', 'Request refund')}</button></div>` : ''}</div>`;
    }).join('');
    el.querySelectorAll('[data-rq]').forEach((b) => b.onclick = () => {
      const i = +b.dataset.rq, p = l[i], w = el.querySelector('[data-rf="' + i + '"]');
      w.innerHTML = `<textarea maxlength="500" rows="3" style="width:100%;margin-top:6px" placeholder="${T('Warum möchtest du dein Geld zurück?', 'Why do you want a refund?')}"></textarea>
        <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button class="z-btn ghost small" data-no>${T('Abbrechen', 'Cancel')}</button><button class="z-btn small" data-yes>${T('Antrag senden', 'Send request')}</button></div>`;
      w.querySelector('[data-no]').onclick = buys;
      w.querySelector('[data-yes]').onclick = async (ev) => {
        const why = w.querySelector('textarea').value.trim();
        if (why.length < 3) { ZW.toast(T('Bitte schreib kurz, warum.', 'Please tell us why.')); return; }
        ev.target.disabled = true;
        try { await ZW.rpc('refund_request', { p_kind: p.kind, p_ref: p.ref, p_reason: why }); ZW.toast(T('Antrag gesendet.', 'Request sent.')); buys(); }
        catch (x) { ZW.toast(x.message); ev.target.disabled = false; }
      };
    });
  }
  document.addEventListener('zid-web', draw);
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) setTimeout(draw, 0); });
})();
