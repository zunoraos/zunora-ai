/* Zunora Messenger Web-App — Stand 07.12.2026: Im Messenger ist alles kostenlos (seit 1.5.0, Server: msg_plus() = true).
   Die Oberfläche stammt von der PC-App 1.4.0 und kennt das noch nicht. Diese Datei wird direkt nach zplus.js geladen und
   schaltet deshalb alle Plus-Funktionen frei und nimmt Kaufen/Abo aus der Web-App heraus. Die PC-Dateien bleiben unverändert. */
(function () {
  'use strict';
  const root = window, P = root.ZPlus; if (!P) return;
  const en = !/^de/i.test(navigator.language || 'de');
  P.active = () => true;
  P.extraActive = () => true;
  P.trialHint = () => { };
  P.loadOffers = async function () { this.offers = []; return this.offers; };
  const nein = async () => { throw new Error(en ? 'Everything in Zunora Messenger is free.' : 'Im Zunora Messenger ist alles kostenlos.'); };
  P.buy = nein; P.claim = nein; P.kasse = nein;
  const render0 = P.render;
  P.render = function (el, opts) {
    opts = opts || {};
    if (opts.only) return render0.call(this, el, opts);            // Einstell-Abschnitte (Farbe, Hintergrund, App-Sperre) wie gehabt
    el.innerHTML = `<div class="zp-card"><div class="zp-top">✨ <b>${en ? 'Everything is free' : 'Alles kostenlos'}</b></div>
      <p class="small" style="margin-top:6px">${en
        ? 'Everything in Zunora Messenger is free for everyone – including what used to be part of Zunora Plus. You will find these features right in the settings: under Appearance, Chats and Privacy.'
        : 'Im Zunora Messenger ist alles für alle kostenlos – auch das, was früher zu Zunora Plus gehörte. Du findest diese Funktionen direkt in den Einstellungen: unter Darstellung, Chats und Datenschutz.'}</p>
      <p class="small muted">${en ? 'Nothing can be bought here.' : 'Hier kann man nichts kaufen.'}</p></div>`;
  };
  const st = document.createElement('style');
  st.textContent = 'html.zweb .zp-badge{display:none!important}';
  document.head.appendChild(st);
})();
