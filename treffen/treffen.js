// Zunora Treffen: Einladung per Link — Termine ansehen und ohne Konto zu-/absagen.
(function () {
  const $ = (id) => document.getElementById(id);
  const { t, k } = ZLink.params();
  const show = (id) => ['tLoading', 'tError', 'tMeet', 'tVote'].forEach((x) => $(x).classList.toggle('hidden', !(Array.isArray(id) ? id.includes(x) : id === x)));
  const tr = (de, en) => (ZLink.lang() === 'en' ? en : de);
  let ck = null, meet = null, votes = {}, mine = {};

  // Eigene Gast-Kennung je Link (bleibt im Browser, damit man seine Antwort später ändern kann)
  const gkey = 'z-meet-guest-' + t;
  let guest = '';
  try { guest = localStorage.getItem(gkey) || ''; } catch (e) { }
  if (!/^g[A-Za-z0-9]{8,32}$/.test(guest)) {
    const a = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    guest = 'g' + Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => a[b % a.length]).join('');
    try { localStorage.setItem(gkey, guest); } catch (e) { }
  }

  function when(o) {
    const [y, m, d] = (o.day || '').split('-').map(Number);
    if (!y) return o.day || '';
    const dt = new Date(y, m - 1, d);
    const day = new Intl.DateTimeFormat(ZLink.lang(), { weekday: 'long', day: 'numeric', month: 'long' }).format(dt);
    return o.time ? day + ', ' + o.time + tr(' Uhr', '') : day;
  }
  function counts(id) {
    let y = 0, mb = 0, n = 0;
    Object.values(votes).forEach((v) => { const a = (v.a || {})[id]; if (a === 'yes') y++; else if (a === 'maybe') mb++; else if (a === 'no') n++; });
    return [y, mb, n];
  }
  function render() {
    $('tTitle').textContent = meet.title || tr('Treffen', 'Meet-up');
    $('tPlace').textContent = meet.place || '';
    $('tNote').textContent = meet.note || '';
    const opts = (meet.options || []).slice().sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
    $('tOpts').innerHTML = opts.map((o) => {
      const [y, mb, n] = counts(o.id);
      const fin = meet.final && meet.final === o.id;
      const a = mine[o.id] || '';
      return '<div class="opt' + (fin ? ' final' : '') + '"><div class="when"><b>' + ZLink.esc(when(o)) + '</b><small>' +
        (fin ? tr('Festgelegt · ', 'Confirmed · ') : '') + y + ' ✓ · ' + mb + ' ? · ' + n + ' ✕</small></div>' +
        '<div class="ans" data-o="' + ZLink.esc(o.id) + '">' +
        ['yes', 'maybe', 'no'].map((v) => '<button class="' + v + (a === v ? ' on' : '') + '" data-v="' + v + '" aria-label="' + v + '">' + ({ yes: '✓', maybe: '?', no: '✕' })[v] + '</button>').join('') +
        '</div></div>';
    }).join('');
    const fo = opts.find((o) => o.id === meet.final);
    if (fo) { $('tIcs').href = ics(fo); $('tIcs').classList.remove('hidden'); } else $('tIcs').classList.add('hidden');
  }
  function ics(o) {
    const d = (o.day || '').replace(/-/g, '');
    const start = o.time ? 'DTSTART:' + d + 'T' + o.time.replace(':', '') + '00' : 'DTSTART;VALUE=DATE:' + d;
    let end = '';
    if (o.time) { const [h, m] = o.time.split(':').map(Number); const e = (h + 2) % 24; end = 'DTEND:' + d + 'T' + String(e).padStart(2, '0') + String(m).padStart(2, '0') + '00'; }
    const f = (s) => String(s || '').replace(/[\\;,]/g, (c) => '\\' + c).replace(/\n/g, '\\n');
    const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Zunora//Treffen//DE', 'BEGIN:VEVENT', 'UID:' + t + '@zunora', start, end, 'SUMMARY:' + f(meet.title), 'LOCATION:' + f(meet.place), 'DESCRIPTION:' + f(meet.note), 'END:VEVENT', 'END:VCALENDAR']
      .filter(Boolean).join('\r\n');
    return 'data:text/calendar;charset=utf-8,' + encodeURIComponent(body);
  }

  $('tOpts').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-v]'); if (!b) return;
    const o = b.parentElement.dataset.o, v = b.dataset.v;
    mine[o] = mine[o] === v ? '' : v; if (!mine[o]) delete mine[o];
    render();
  });
  $('tSend').addEventListener('click', async () => {
    const name = $('tName').value.trim().slice(0, 40);
    const msg = $('tMsg');
    if (!name) { msg.textContent = tr('Bitte gib deinen Namen ein.', 'Please enter your name.'); $('tName').focus(); return; }
    if (!Object.keys(mine).length) { msg.textContent = tr('Tippe bei mindestens einem Termin auf ✓, ? oder ✕.', 'Tap ✓, ? or ✕ for at least one date.'); return; }
    try { localStorage.setItem('z-meet-name', name); } catch (e) { }
    $('tSend').classList.add('off'); msg.textContent = tr('Wird gesendet …', 'Sending …');
    try {
      const data = await ZLink.seal(ck, { name, a: mine, guest: true, at: Date.now() });
      const ok = await ZLink.rpc('zid_link_vote', { p_token: t, p_guest: guest, p_data: data });
      if (ok === true) { votes['v_' + guest] = { name, a: mine }; render(); msg.textContent = tr('Danke! Deine Antwort ist angekommen. Du kannst sie hier jederzeit ändern.', 'Thanks! Your answer has been sent. You can change it here any time.'); }
      else msg.textContent = tr('Das hat nicht geklappt – der Link ist vielleicht nicht mehr gültig.', 'That didn\'t work – the link may no longer be valid.');
    } catch (e) { msg.textContent = tr('Keine Verbindung. Bitte später noch einmal.', 'No connection. Please try again later.'); }
    $('tSend').classList.remove('off');
  });

  async function load() {
    if (!t || !k) { show('tError'); return; }
    try {
      ck = await ZLink.key(k);
      const items = await ZLink.pull(t, ck);
      meet = items.meet;
      if (!meet) { show('tError'); return; }
      votes = {}; Object.keys(items).filter((x) => x.startsWith('v_')).forEach((x) => { votes[x] = items[x]; });
      const own = votes['v_' + guest];
      if (own) { mine = Object.assign({}, own.a || {}); $('tName').value = own.name || ''; }
      else { try { $('tName').value = localStorage.getItem('z-meet-name') || ''; } catch (e) { } }
      document.title = (meet.title || 'Treffen') + ' · Zunora Treffen';
      render(); show(['tMeet', 'tVote']);
    } catch (e) { show('tError'); }
  }
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang') && meet) setTimeout(render, 0); });
  load();
})();
