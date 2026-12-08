// Zunora-Webseite: Sprache (Deutsch/Englisch) — Standard nach Browser-Sprache, gemerkt im Browser. Keine Cookies, kein Tracking.
// Auf den rechtlichen Seiten: Inhaltsverzeichnis aus den Überschriften der gewählten Sprache (mit Markierung beim Scrollen).
(() => {
  let l = 'en';
  try { l = localStorage.getItem('z-web-lang') || ((navigator.language || 'en').toLowerCase().startsWith('de') ? 'de' : 'en'); } catch (e) { }
  const toc = () => {
    const box = document.querySelector('[data-toc]'); if (!box) return;
    const art = document.querySelector(`article.legal[lang="${l}"]`); if (!art) return;
    const hs = [...art.querySelectorAll('h3')];
    hs.forEach((h, i) => { h.id = h.id || `${l}-${i}`; });
    box.innerHTML = `<b>${l === 'de' ? 'Inhalt' : 'Contents'}</b>` + hs.map((h) => `<a href="#${h.id}">${h.textContent.replace(/[<>&]/g, '')}</a>`).join('');
    const links = [...box.querySelectorAll('a')];
    let last = -1;
    const mark = () => { let cur = 0; hs.forEach((h, i) => { if (h.getBoundingClientRect().top < 160) cur = i; }); links.forEach((a, i) => a.classList.toggle('on', i === cur));
      // Handy: Inhaltsverzeichnis ist eine Chip-Leiste — den aktuellen Abschnitt mitscrollen
      if (cur !== last && innerWidth <= 640 && links[cur]) box.scrollTo({ left: links[cur].offsetLeft - 16, behavior: 'smooth' }); last = cur; };
    window.onscroll = mark; mark();
  };
  const set = (x) => { l = x; document.documentElement.dataset.l = x; document.documentElement.lang = x; try { localStorage.setItem('z-web-lang', x); } catch (e) { }
    document.querySelectorAll('button.lang').forEach((b) => { b.innerHTML = x === 'de' ? '<span class="lf">English</span><span class="ls">EN</span>' : '<span class="lf">Deutsch</span><span class="ls">DE</span>'; b.title = x === 'de' ? 'English' : 'Deutsch'; }); toc(); };
  // Handy: Leiste unten wie in einer App (Spiele, Apps, Zunora ID, Entwickler, Download) — die Links oben werden dann ausgeblendet (style.css)
  const ICONS = { 'index.html': '<path d="M4 11.5 12 5l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5H15v-6H9v6H5.5A1.5 1.5 0 0 1 4 19z"/>',
    'store.html': '<path d="M5 8h14l-1.2 11.2a1.5 1.5 0 0 1-1.5 1.3H7.7a1.5 1.5 0 0 1-1.5-1.3z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
    'download.html': '<path d="M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5"/><path d="M5 19.5h14"/>',
    'spiele.html': '<rect x="3" y="7" width="18" height="11" rx="5"/><path d="M8 10.5v4M6 12.5h4"/><circle cx="15.5" cy="11.5" r=".9" fill="currentColor"/><circle cx="17.5" cy="13.5" r=".9" fill="currentColor"/>',
    'konto.html': '<circle cx="12" cy="8.5" r="3.5"/><path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5"/>',
    'entwickler.html': '<path d="m8.5 8-4 4 4 4M15.5 8l4 4-4 4M13.5 5.5l-3 13"/>' };
  const nav = document.querySelector('nav.top');
  // Webseite 4.0 (Apple-Stil): auf dem Handy ein Menü-Knopf rechts, das Menü klappt über die ganze Seite auf (statt Leiste unten)
  if (nav && !nav.querySelector('.menu')) {
    const b = document.createElement('button'); b.className = 'menu'; b.type = 'button'; b.setAttribute('aria-label', 'Menü'); b.innerHTML = '<span></span>';
    nav.appendChild(b);
    const m = document.createElement('div'); m.className = 'z-menu'; m.setAttribute('role', 'dialog');
    const links = [...nav.querySelectorAll('a.l')];
    m.innerHTML = `<a href="index.html"><span lang="de">Start</span><span lang="en">Home</span></a>` + links.map((a, i) => `<a href="${a.getAttribute('href')}" style="transition-delay:${(i + 1) * 30}ms">${a.innerHTML}</a>`).join('')
      + `<small><span lang="de">Mehr von Zunora</span><span lang="en">More from Zunora</span></small><a class="s" href="abo.html">Zunora Plus</a><a class="s" href="datenschutz.html"><span lang="de">Datenschutz</span><span lang="en">Privacy</span></a><a class="s" href="impressum.html"><span lang="de">Impressum</span><span lang="en">Imprint</span></a>`;
    document.body.appendChild(m);
    const close = () => document.documentElement.classList.remove('menu-open');
    b.onclick = () => document.documentElement.classList.toggle('menu-open');
    m.addEventListener('click', (e) => { if (e.target.closest('a')) close(); });
    addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
    addEventListener('resize', () => { if (innerWidth > 833) close(); });
    const sc = () => nav.classList.toggle('scrolled', scrollY > 4); addEventListener('scroll', sc, { passive: true }); sc();
  }
  if (false && nav && !document.querySelector('nav.tabbar')) {
    const bar = document.createElement('nav'); bar.className = 'tabbar'; bar.setAttribute('aria-label', 'Navigation');
    bar.innerHTML = [...nav.querySelectorAll('a.l')].map((a) => { const h = a.getAttribute('href');
      return `<a href="${h}" class="${a.classList.contains('on') ? 'on' : ''}"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[h] || ''}</svg><span>${h === 'konto.html' ? 'Zunora ID' : a.innerHTML}</span></a>`; }).join('');
    document.body.appendChild(bar);
  }
  set(l);
  document.addEventListener('click', (e) => { if (e.target.closest('button.lang')) set(l === 'de' ? 'en' : 'de'); });
})();
// Webseite 2.0 (30.11.): Abschnitte gleiten beim Scrollen sanft herein (ohne Bibliothek; bei „weniger Bewegung" sofort sichtbar)
(() => {
  const els = () => document.querySelectorAll('.reveal:not(.shown)');
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) { document.querySelectorAll('.reveal').forEach((e) => e.classList.add('shown')); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('shown'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: .08 });
  const watch = () => els().forEach((e) => io.observe(e));
  watch(); window.ZReveal = watch;          // nach dem Nachladen (Apps, Neuigkeiten) erneut aufrufen
})();
