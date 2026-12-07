// Zunora-Links (Treffen, Find): gemeinsame Hilfen.
// Der Raum-Schlüssel steht nur hinter „#" im Link und verlässt den Browser nie. Der Server kennt nur die Kennung (t).
// Inhalte sind AES-GCM-verschlüsselt: Base64( IV(12) + Geheimtext + Prüfsumme(16) ) — genau wie ZIdCrypto in den Apps.
(function () {
  const API = 'https://jbezcrnsfvqcjdnldoqj.supabase.co';
  const KEY = 'sb_publishable_JuxihUAw5IpmA6mkWar8lA_a7BhffE5';
  const b64u = (s) => { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return Uint8Array.from(atob(s), (c) => c.charCodeAt(0)); };
  const b64d = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  const b64e = (b) => { let s = ''; for (let i = 0; i < b.length; i += 0x8000) s += String.fromCharCode.apply(null, b.subarray(i, i + 0x8000)); return btoa(s); };

  function params() {
    const h = new URLSearchParams(location.hash.replace(/^#/, ''));
    return { t: h.get('t') || '', k: h.get('k') || '' };
  }
  async function key(k) {
    const raw = b64u(k);
    if (raw.length !== 32) throw new Error('key');
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt']);
  }
  async function open(ck, data) {
    try {
      const b = b64d(data);
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12), tagLength: 128 }, ck, b.slice(12));
      return JSON.parse(new TextDecoder().decode(plain));
    } catch (e) { return null; }
  }
  async function seal(ck, obj) {
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, tagLength: 128 }, ck, new TextEncoder().encode(JSON.stringify(obj))));
    const out = new Uint8Array(12 + c.length); out.set(iv); out.set(c, 12);
    return b64e(out);
  }
  async function rpc(fn, body) {
    const r = await fetch(API + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer', cache: 'no-store' });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return r.json();
  }
  /** Alle Einträge des Links holen und entschlüsseln → { id: inhalt } */
  async function pull(t, ck) {
    const rows = await rpc('zid_link_pull', { p_token: t });
    const out = {};
    for (const r of rows || []) { if (!r.data) continue; const v = await open(ck, r.data); if (v) out[r.item_id] = v; }
    return out;
  }
  const lang = () => document.documentElement.dataset.l || 'de';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  window.ZLink = { params, key, open, seal, rpc, pull, lang, esc };
})();
