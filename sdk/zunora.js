/*
 * Zunora-Baukasten für Web-Spiele (JavaScript) — Version 1.1
 * Anmeldung mit Zunora ID (per Code, ohne Passwort), Ranglisten, Erfolge, Spielzeit, Cloud-Spielstände,
 * In-App-Käufe und Abos über die Zunora-Kasse (neu in 1.1).
 * Einbinden:  <script src="zunora.js"></script>   dann   const z = await Zunora.start('meine-spiel-id');
 * Ausführliche Anleitung: ANLEITUNG.md
 */
(function (root) {
  'use strict';
  const URL_ = 'https://jbezcrnsfvqcjdnldoqj.supabase.co', KEY = 'sb_publishable_JuxihUAw5IpmA6mkWar8lA_a7BhffE5';
  const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { } } };

  async function rpc(fn, body) {
    const r = await fetch(URL_ + '/rest/v1/rpc/' + fn, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) });
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null; } catch { j = t; }
    if (!r.ok) throw new Error((j && j.message) || 'Zunora antwortet gerade nicht (' + r.status + ').');
    return j;
  }
  async function kasse(body) {
    const r = await fetch(URL_ + '/functions/v1/dev-kasse', { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || j.error) { const e = new Error(j.error || 'Die Zunora-Kasse antwortet gerade nicht (' + r.status + ').'); e.owned = !!j.owned; throw e; }
    return j;
  }

  class ZunoraGame {
    constructor(game) {
      if (!/^[a-z0-9][a-z0-9-]{1,39}$/.test(game)) throw new Error('Spiel-ID: wie im Zunora Store (z. B. mein-spiel).');
      this.game = game; this.key = 'zunora.sdk.' + game;
      const s = JSON.parse(store.get(this.key) || 'null'); this.token = s && s.token || null; this.name = s && s.name || null;
      this._t0 = Date.now(); this._timer = null;
      // Aus dem Zunora Store gestartet: der Store gibt die Anmeldung hinten in der Adresse mit (#zunora=…) — nie an einen Server geschickt
      try {
        const m = /(?:^#|&)zunora=(zg_[A-Za-z0-9]{16,128})(?:&|$)/.exec(location.hash || '');
        if (m) {
          this.token = m[1]; this.name = null; store.set(this.key, JSON.stringify({ token: this.token, name: null }));
          history.replaceState(null, '', location.pathname + location.search);
          this.me().then((r) => { if (r && r.name) { this.name = r.name; store.set(this.key, JSON.stringify({ token: this.token, name: r.name })); } }).catch(() => {});
        }
      } catch { }
    }
    /** true, wenn schon verbunden */
    get connected() { return !!this.token; }

    /**
     * Verbinden: zeigt einen Code (onCode(code) — im Spiel anzeigen), der Nutzer bestätigt ihn im Zunora Store
     * (Einstellungen → „Spiel verbinden"). Wartet höchstens 10 Minuten. Gibt den Spielernamen zurück.
     */
    async connect(onCode) {
      const st = await rpc('sdk_link_start', { p_game: this.game });
      if (onCode) onCode(st.code);
      const end = Date.now() + 600000;
      while (Date.now() < end) {
        await new Promise((r) => setTimeout(r, 3000));
        const r = await rpc('sdk_link_poll', { p_code: st.code, p_secret: st.secret });
        if (r && r.token) { this.token = r.token; this.name = r.name; store.set(this.key, JSON.stringify({ token: r.token, name: r.name })); this.startPlaytime(); return r.name; }
      }
      throw new Error('Der Code ist abgelaufen — bitte noch einmal verbinden.');
    }
    async logout() { if (this.token) await rpc('sdk_logout', { p_token: this.token }).catch(() => {}); this.token = null; this.name = null; store.set(this.key, null); this.stopPlaytime(); }
    _need() { if (!this.token) throw new Error('Nicht mit Zunora ID verbunden.'); return this.token; }
    async _call(fn, body) {
      try { return await rpc(fn, Object.assign({ p_token: this._need() }, body || {})); }
      catch (e) { if (/Nicht verbunden/.test(e.message)) { this.token = null; store.set(this.key, null); } throw e; }
    }

    /** Spieler: {name, avatar, xp, level, …} */
    me() { return this._call('sdk_me'); }
    /** Punktestand melden — gespeichert wird der beste. Gibt den besten Stand zurück. */
    submitScore(score, board = 'main') { return this._call('sdk_score', { p_board: board, p_score: Math.floor(score) }); }
    /** Rangliste: {top:[{pos,name,score}], me:{pos,score}} — friends=true nur Freunde */
    leaderboard(board = 'main', friends = false) { return this._call('sdk_board', { p_board: board, p_friends: friends }); }
    /** Erfolg freischalten (Schlüssel wie in Zunora Developer angelegt). Gibt die XP zurück. */
    unlock(key) { return this._call('sdk_unlock', { p_key: key }); }
    /** Spielstand in der Cloud speichern (Text oder Objekt, höchstens 200 000 Zeichen, bis zu 10 Plätze) */
    save(data, slot = 'main') { return this._call('sdk_save_put', { p_slot: slot, p_data: typeof data === 'string' ? data : JSON.stringify(data) }); }
    /** Spielstand laden — null, wenn es noch keinen gibt */
    async load(slot = 'main') { const r = await this._call('sdk_save_get', { p_slot: slot }); if (!r) return null; try { return JSON.parse(r.data); } catch { return r.data; } }
    listSaves() { return this._call('sdk_save_list'); }

    // ---------------------------------------------------------------- Kaufen (In-App-Käufe und Abos, angelegt in Zunora Developer → Preise)
    /** Angebote: [{key, kind:'iap'|'sub', title, description, price_cents, interval, consumable}] */
    async products() { return (await kasse({ action: 'produkte', app: this.game })).products || []; }
    /**
     * Kaufen: öffnet die Zunora-Kasse (Stripe) in einem neuen Fenster. ageOk = true erst, nachdem der Spieler bestätigt hat,
     * dass er volljährig ist oder seine Eltern einverstanden sind. Danach mit purchases() prüfen, ob der Kauf da ist.
     */
    async buy(productKey, ageOk) {
      if (ageOk !== true) throw new Error('Bitte zuerst fragen: „Bist du 18 oder sind deine Eltern einverstanden?“ und dann buy(key, true) aufrufen.');
      const r = await kasse({ action: 'kaufen', app: this.game, product: productKey, age_ok: true, sdk_token: this._need() });
      if (r.url) window.open(r.url, '_blank', 'noopener');
      return r.url;
    }
    /** Gekauftes (noch nicht eingelöst): {items:[{id, key, title, at}], subs:[{key, title, until, ends}]} — nur laufende Abos */
    purchases() { return this._call('sdk_purchases'); }
    /** true, wenn der Spieler das Produkt (oder das Abo) gerade besitzt */
    async owns(productKey) {
      const p = await this.purchases();
      return (p.items || []).some((i) => i.key === productKey) || (p.subs || []).some((x) => x.key === productKey);
    }
    /** Verbrauchbaren Kauf einlösen (z. B. Münzen gutschreiben) — jede Kauf-ID nur einmal. Gibt true zurück, wenn es geklappt hat. */
    consume(purchaseId) { return this._call('sdk_consume', { p_id: purchaseId }); }
    /** Abo kündigen oder ändern: öffnet die Abo-Verwaltung */
    async manageSubscription() { const r = await kasse({ action: 'abo_verwalten', app: this.game, sdk_token: this._need() }); if (r.url) window.open(r.url, '_blank', 'noopener'); return r.url; }

    /** Spielzeit zählen (für die Statistik des Entwicklers) — jede Minute, nur solange die Seite sichtbar ist */
    startPlaytime() {
      if (this._timer || !this.token) return;
      this._t0 = Date.now();
      this._timer = setInterval(() => this._flush(), 60000);
      document.addEventListener('visibilitychange', () => { if (document.hidden) this._flush(); else this._t0 = Date.now(); });
    }
    stopPlaytime() { if (this._timer) { clearInterval(this._timer); this._timer = null; this._flush(); } }
    _flush() {
      if (!this.token || document.hidden) return;
      const s = Math.round((Date.now() - this._t0) / 1000); this._t0 = Date.now();
      if (s >= 5) rpc('sdk_time', { p_token: this.token, p_seconds: Math.min(s, 3600) }).catch(() => {});
    }
  }

  root.Zunora = {
    version: '1.1',
    /** Baukasten für ein Spiel holen. Ist der Spieler schon verbunden, läuft die Spielzeit sofort mit. */
    async start(game) { const g = new ZunoraGame(game); if (g.connected) g.startPlaytime(); return g; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
