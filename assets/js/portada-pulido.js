/* ============================================================
   PORTADA · PULIDO DE DISEÑO (va con assets/css/portada-pulido.css)
   Solo estilo: no cambia ningún texto.
   - Títulos de sección: las últimas palabras en cursiva dorada (como «tejiendo diversas memorias»)
   - Luz del día al bajar por la página y grano de película
   - Revelado de fotos y barrido de obturador al aparecer las tarjetas
   - Luz de proyector que sigue al puntero en los botones
   ============================================================ */
(function () {
  'use strict';
  if (window.__pzPulido) return; window.__pzPulido = true;
  var html = document.documentElement;

  function quieto() {
    return (html.getAttribute('data-animaciones') || 'max') !== 'max' || html.classList.contains('a11y-sin-animaciones') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function marcarQuieto() { html.classList.toggle('pz-quieto', quieto()); }
  marcarQuieto();
  try { new MutationObserver(marcarQuieto).observe(html, { attributes: true, attributeFilter: ['class', 'data-animaciones'] }); } catch (e) {}

  /* MANIFIESTO DE LA PORTADA: la segunda parte se pliega bajo «Leer completo» (sin JavaScript se ve todo) */
  (function manifiesto() {
    var caja = document.getElementById('heroManifiesto');
    if (!caja) return;
    var btn = caja.querySelector('.hero-manifiesto__btn'), mas = document.getElementById('heroManifiestoMas'), txt = btn && btn.querySelector('.hero-manifiesto__btn-txt');
    if (!btn || !mas) return;
    function poner(abierto) {
      caja.classList.toggle('is-plegado', !abierto);
      btn.setAttribute('aria-expanded', abierto ? 'true' : 'false');
      if (txt) txt.textContent = abierto ? 'Leer menos' : 'Leer completo';
      if (abierto) { mas.removeAttribute('inert'); mas.removeAttribute('aria-hidden'); }
      else { mas.setAttribute('inert', ''); mas.setAttribute('aria-hidden', 'true'); }
    }
    btn.hidden = false;
    poner(false);
    btn.addEventListener('click', function () {
      var abrir = caja.classList.contains('is-plegado');
      poner(abrir);
      if (abrir) { var p = mas.querySelector('p'); if (p) { p.setAttribute('tabindex', '-1'); try { p.focus({ preventScroll: true }); } catch (e) {} } }
    });
  })();

  function listo(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }

  listo(function () {
    /* ---------- 1. títulos: últimas palabras en cursiva dorada (si el título no trae una ya) ---------- */
    document.querySelectorAll('main .section-head h2').forEach(function (h) {
      if (h.querySelector('em') || h.children.length) return;
      var t = h.textContent.replace(/\s+/g, ' ').trim();
      var i = t.lastIndexOf(', ');
      var corte;
      if (i > 0 && t.length - i < 30) corte = i + 2;
      else { var ps = t.split(' '); if (ps.length < 3) return; corte = t.length - ps.slice(-2).join(' ').length; }
      h.textContent = t.slice(0, corte);
      var em = document.createElement('em'); em.textContent = t.slice(corte); h.appendChild(em);
    });

    /* ---------- 2. luz del día + grano ---------- */
    var tono = document.createElement('div'); tono.className = 'pz-tono'; tono.setAttribute('aria-hidden', 'true');
    var grano = document.createElement('div'); grano.className = 'pz-grano'; grano.setAttribute('aria-hidden', 'true');
    document.body.appendChild(tono); document.body.appendChild(grano);
    /* amanecer → mediodía → tarde → atardecer (papel); en Digital: noche azul → aqua → violeta */
    var PAPEL = [[255, 196, 160, .10], [255, 250, 236, 0], [246, 196, 120, .09], [214, 126, 84, .12]];
    var DIGI = [[40, 70, 140, .10], [20, 120, 140, .05], [60, 150, 160, .08], [110, 70, 150, .10]];
    function mezcla(L, f) {
      var n = L.length - 1, x = Math.max(0, Math.min(1, f)) * n, a = Math.floor(x), b = Math.min(n, a + 1), k = x - a;
      return L[a].map(function (v, j) { return v + (L[b][j] - v) * k; });
    }
    var pend = false;
    function pintar() {
      pend = false;
      var max = Math.max(1, (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight);
      var c = mezcla(html.getAttribute('data-mode') === 'digital' ? DIGI : PAPEL, (window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : (window.scrollY || 0)) / max);
      tono.style.backgroundColor = 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + c[3].toFixed(3) + ')';
    }
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(pintar); } }
    /* dic. 2026: la capa de tono cubre toda la pantalla y se MEZCLA con lo de abajo; cambiarle el color en cada cuadro
       al bajar obligaba a repintar y mezclar toda la pantalla 60 veces por segundo. Ahora el tono cambia cuando dejas
       de bajar (con su transición suave de .5 s): se ve igual y el scroll queda libre. */
    if (window.FocineFluidez && FocineFluidez.alDetenerse) FocineFluidez.alDetenerse(pedir, 160);
    else addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    try { new MutationObserver(pedir).observe(html, { attributes: true, attributeFilter: ['data-mode'] }); } catch (e) {}
    pintar();

    /* ---------- 3. revelado de fotos y barrido de obturador ---------- */
    if ('IntersectionObserver' in window && !quieto()) {
      var fotos = document.querySelectorAll('main .sala-card__foto, main .acervo-card img, main .timeline-card img, main .fiesta img, main .territory img');
      var tarjetas = document.querySelectorAll('main .acervo-card, main #recorrer li');
      /* una tarjeta recortada no «cruza» la pantalla para el navegador: se vigila su contenedor */
      var hijos = new Map();
      function entrar(el) {
        el.classList.add('pz-dentro');
        if (el.classList.contains('pz-obtura')) {
          el.addEventListener('animationend', function () { el.classList.add('pz-listo'); }, { once: true });
          setTimeout(function () { el.classList.add('pz-listo'); }, 2200);
        }
      }
      var ojo = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var t = e.target; ojo.unobserve(t);
          if (hijos.has(t)) { hijos.get(t).forEach(entrar); hijos.delete(t); } else entrar(t);
        });
      }, { rootMargin: '0px 0px -4% 0px', threshold: .05 });
      fotos.forEach(function (el) { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add('pz-revela'); ojo.observe(el); } });
      var grupos = new Map();
      tarjetas.forEach(function (el) {
        if (el.getBoundingClientRect().top <= innerHeight) return;            /* lo que ya se ve no se tapa */
        var p = el.parentElement, n = grupos.get(p) || 0; grupos.set(p, n + 1);
        el.style.setProperty('--pz-d', (n * 110) + 'ms');
        el.classList.add('pz-obtura');
        if (!hijos.has(p)) { hijos.set(p, []); ojo.observe(p); }
        hijos.get(p).push(el);
      });
    }

    /* ---------- 7. luz de proyector en los botones ---------- */
    document.addEventListener('pointermove', function (e) {
      var b = e.target && e.target.closest ? e.target.closest('.cta-btn') : null;
      if (!b) return;
      var r = b.getBoundingClientRect();
      b.style.setProperty('--pz-mx', (e.clientX - r.left) + 'px');
      b.style.setProperty('--pz-my', (e.clientY - r.top) + 'px');
    }, { passive: true });
  });
})();
