// Zunora Find: Standort auf Zeit — zeigt den geteilten Standort, aktualisiert alle 20 Sekunden, endet von selbst.
(function () {
  const $ = (id) => document.getElementById(id);
  const { t, k } = ZLink.params();
  const tr = (de, en) => (ZLink.lang() === 'en' ? en : de);
  const show = (id) => ['sLoading', 'sEnded', 'sLive'].forEach((x) => $(x).classList.toggle('hidden', x !== id));
  let ck = null, info = null, pos = null, timer = 0, lastKey = '';

  function time(ms) { return new Intl.DateTimeFormat(ZLink.lang(), { hour: '2-digit', minute: '2-digit' }).format(new Date(ms)); }
  function ago(ms) {
    const m = Math.max(0, Math.round((Date.now() - ms) / 60000));
    if (m < 1) return tr('gerade eben', 'just now');
    if (m < 60) return tr('vor ' + m + ' Min.', m + ' min ago');
    return tr('vor ' + Math.floor(m / 60) + ' Std.', Math.floor(m / 60) + ' h ago');
  }
  /** Karte aus 3 × 3 OpenStreetMap-Kacheln, der Punkt genau in der Mitte */
  function map(lat, lng) {
    const z = 16, n = Math.pow(2, z);
    const x = (lng + 180) / 360 * n;
    const r = lat * Math.PI / 180;
    const y = (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n;
    const tx = Math.floor(x), ty = Math.floor(y);
    const key = z + '/' + tx + '/' + ty + '/' + Math.round((x - tx) * 256) + '/' + Math.round((y - ty) * 256);
    if (key === lastKey) return; lastKey = key;
    const box = $('sTiles'); box.innerHTML = '';
    for (let dx = -2; dx <= 2; dx++) for (let dy = -1; dy <= 1; dy++) {
      const img = document.createElement('img');
      img.referrerPolicy = 'origin';   // Wunsch von OpenStreetMap: Herkunft mitschicken
      img.alt = '';
      img.src = 'https://tile.openstreetmap.org/' + z + '/' + (((tx + dx) % n) + n) % n + '/' + (ty + dy) + '.png';
      img.style.left = ((tx + dx - x) * 256) + 'px'; img.style.top = ((ty + dy - y) * 256) + 'px';
      box.appendChild(img);
    }
  }
  function render() {
    $('sName').textContent = (info && info.name) || tr('Geteilter Standort', 'Shared location');
    const until = info && info.until;
    $('sState').textContent = until ? tr('teilt den Standort bis ' + time(until) + ' Uhr', 'sharing location until ' + time(until)) : tr('teilt den Standort', 'sharing location');
    $('sAge').textContent = tr('Zuletzt aktualisiert ', 'Last updated ') + ago(pos.at) + (pos.battery >= 0 ? ' · ' + tr('Akku ', 'Battery ') + pos.battery + ' %' : '');
    $('sOpen').href = 'https://www.openstreetmap.org/?mlat=' + pos.lat + '&mlon=' + pos.lng + '#map=17/' + pos.lat + '/' + pos.lng;
    $('sGeo').href = 'geo:' + pos.lat + ',' + pos.lng + '?q=' + pos.lat + ',' + pos.lng + '(' + encodeURIComponent((info && info.name) || 'Zunora') + ')';
    map(pos.lat, pos.lng);
  }
  async function tick() {
    try {
      const items = await ZLink.pull(t, ck);
      info = items.info || info;
      const ps = Object.keys(items).filter((x) => x.startsWith('l_')).map((x) => items[x]).filter((p) => typeof p.lat === 'number' && typeof p.lng === 'number');
      ps.sort((a, b) => (b.at || 0) - (a.at || 0));
      const ended = !Object.keys(items).length || (info && info.until && Date.now() > info.until);
      if (ended || !ps.length) { if (ended) { show('sEnded'); clearInterval(timer); } else if (!pos) show('sEnded'); return; }
      pos = { lat: ps[0].lat, lng: ps[0].lng, at: ps[0].at || Date.now(), battery: typeof ps[0].battery === 'number' ? ps[0].battery : -1 };
      render(); show('sLive');
    } catch (e) { if (!pos) show('sEnded'); }
  }
  async function start() {
    if (!t || !k) { show('sEnded'); return; }
    try { ck = await ZLink.key(k); } catch (e) { show('sEnded'); return; }
    await tick();
    timer = setInterval(tick, 20000);
  }
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang') && pos) setTimeout(render, 0); });
  start();
})();
