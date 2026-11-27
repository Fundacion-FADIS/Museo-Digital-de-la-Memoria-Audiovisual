/* ============================================================
   salas-mejoras.js — Archivo FOCINE (noviembre 2026)
   Va después de salas.js, salas-pro.js y valle-arte.js.

   1. (quitado: fotos de archivo de fondo en las salas en preparación)
   2. Botón «Entrar a la sala 3D» del encabezado: si ya empezaste una
      sala sin terminarla, te lleva a esa.
   3. En celular, «Noche de cine» se esconde mientras bajas la página
      para no tapar los botones de las tarjetas.
   4. Filas de filtros que se deslizan: un degradado en la orilla avisa
      que hay más botones (y se quita al llegar al final).
   5–9. Pulido de diseño: función de noche, marquesina,
      entrada por la puerta y cartelera (ver más abajo).
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;

  /* ---------- 2. el botón de la sala 3D lleva a donde te quedaste ---------- */
  function botonSala3d() {
    var A = window.FocineAvance; if (!A || !A.salas) return;
    var lista = A.salas(); if (!lista || !lista.length) return;
    var reciente = lista.filter(function (x) { return x.entro && x.pc < 100; }).sort(function (a, b) { return b.t - a.t; })[0];
    if (!reciente) return;
    var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    Array.prototype.forEach.call(document.querySelectorAll('.cta-sala3d'), function (a) {
      a.setAttribute('href', 'sala-3d.html?sala=' + reciente.n);
      var t = a.querySelector('.long, span:not([aria-hidden])');
      if (t) t.textContent = 'Seguir en la Sala ' + (ROM[reciente.n - 1] || reciente.n);
      a.addEventListener('click', function () { try { sessionStorage.setItem('focine-continuar', '1'); } catch (e) { } });
    });
  }

  /* ---------- 3. en celular, «Noche de cine» va en el menú y no estorba mientras bajas ---------- */
  function cineEnMenu() {
    var real = document.querySelector('.pp-cine-btn'), extra = document.querySelector('.pp-nav-extra');
    if (!real || !extra || extra.querySelector('.sm-cine-menu')) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'sm-cine-menu'; b.setAttribute('aria-pressed', real.getAttribute('aria-pressed') || 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v11H4z"/><path d="M4 7l3-3M10 7l3-3M16 7l3-3"/></svg><span>Noche de cine</span>';
    b.addEventListener('click', function () {
      real.click();
      var t = document.getElementById('navToggle');      /* cierra el menú para ver el efecto */
      if (t && t.getAttribute('aria-expanded') === 'true') t.click();
    });
    extra.appendChild(b);
    new MutationObserver(function () {
      var on = real.getAttribute('aria-pressed') === 'true';
      b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Encender la luz' : 'Noche de cine';
    }).observe(real, { attributes: true, attributeFilter: ['aria-pressed'] });
  }
  function cineQuieto() {
    var mq = window.matchMedia ? matchMedia('(max-width: 760px)') : null;
    var t = 0;
    addEventListener('scroll', function () {
      if (!mq || !mq.matches) return;
      html.classList.add('sm-bajando');
      clearTimeout(t);
      t = setTimeout(function () { html.classList.remove('sm-bajando'); }, 900);
    }, { passive: true });
  }

  /* ---------- 4. degradado en las filas que se deslizan ---------- */
  function orillas() {
    var filas = document.querySelectorAll('.filters-row, .toolbar-block');
    function medir(f) {
      var hay = f.scrollWidth - f.clientWidth > 4;
      f.classList.toggle('sm-desliza', hay);
      f.classList.toggle('sm-al-final', !hay || f.scrollLeft + f.clientWidth >= f.scrollWidth - 4);
      f.classList.toggle('sm-al-inicio', f.scrollLeft <= 4);
    }
    Array.prototype.forEach.call(filas, function (f) {
      medir(f);
      f.addEventListener('scroll', function () { medir(f); }, { passive: true });
      if (window.MutationObserver) new MutationObserver(function () { medir(f); }).observe(f, { childList: true });
    });
    addEventListener('resize', function () { Array.prototype.forEach.call(filas, medir); });
  }

  /* ==================================================================
     PULIDO DE DISEÑO (noviembre 2026)
     5. La sala grande como función de cine de noche: haz de proyector
     6. (quitado: avance en video al pasar el ratón)
     7. Marquesina «Próximamente» en las salas en preparación
     8. Entrar por la puerta: el edificio crece hacia su puerta al explorar
     9. Cartelera junto al título: marquesina «3 salas abiertas de 7»
     ================================================================== */
  var cont = document.getElementById('salas-container');
  function quieto() {
    return html.classList.contains('fx-baja') || /\ba11y-anim-(nada|pocas)\b/.test(html.className) ||
      !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  function salaDe(id) { var d = datos(); return d && d.salas ? d.salas.filter(function (s) { return String(s.id) === String(id); })[0] : null; }
  function dos(n) { n = +n || 0; return (n < 10 ? '0' : '') + n; }
  function grande() {
    if (!cont || cont.classList.contains('list-view') || !cont.classList.contains('sp-destacada')) return null;   /* noviembre 2026: todas las salas con el mismo diseño */
    var c = cont.firstElementChild;
    return c && c.classList.contains('sala-card') && !c.classList.contains('is-pronto') ? c : null;
  }

  /* ---------- 5. función de noche: haz del proyector ---------- */
  /* (6. el avance en video al pasar el ratón se quitó) */
  function funcion() {
    var card = grande(), cv = card && card.querySelector('.sala-cover'); if (!cv) return;
    if (!cv.querySelector('.sm-haz')) {
      var haz = document.createElement('span'); haz.className = 'sm-haz'; haz.setAttribute('aria-hidden', 'true');
      haz.innerHTML = '<i></i><i></i><i></i><i></i><i></i><i></i>';
      cv.appendChild(haz);
    }
  }

  /* ---------- 7. marquesina «Próximamente» ---------- */
  function marquesinas() {
    if (!cont) return;
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card.is-pronto .sala-cover'), function (cv) {
      var id = cv.closest('.sala-card').getAttribute('data-id');
      var m = cv.querySelector('.sm-marq');
      if (!m) {
        m = document.createElement('div'); m.className = 'sm-marq'; m.setAttribute('aria-hidden', 'true');
        m.innerHTML = '<span class="sm-marq__focos"><i></i></span>' +
          '<b class="sm-marq__t">Próximamente</b><span class="sm-marq__s">Sala ' + dos(id) + ' · apertura en 2027</span>';
        cv.appendChild(m); cv.classList.add('sm-con-marq');
      }
      /* el dibujo de la sala (lo pone salas-pro.js) pasa a la marquesina, en dorado */
      var dib = cv.querySelector('.sp-dibujo svg');
      if (dib && !m.querySelector('.sm-marq__ico')) {
        var ico = document.createElement('span'); ico.className = 'sm-marq__ico'; ico.appendChild(dib.cloneNode(true));
        m.insertBefore(ico, m.querySelector('.sm-marq__t'));
      }
    });
  }

  /* ---------- 8. entrar por la puerta (toma de cine) ----------
     0.0 s  la página se oscurece y se desenfoca; entran las franjas negras de cine
     0.0 s  el edificio se levanta un poco (toma impulso)
     0.3 s  la cámara avanza hasta la puerta del edificio, que se enciende
     0.8 s  la luz de la puerta llena la pantalla y aparece el nombre de la sala
     1.5 s  sigue la pantalla del tren (transicion.js) */
  /* dónde está la puerta en cada imagen (fracción del ancho y del alto de la imagen) */
  var PUERTA = { 1: [0.465, 0.70], 2: [0.62, 0.78], 3: [0.50, 0.87] };
  function rectoImagen(im) {
    /* la imagen usa object-fit: contain y va pegada abajo al centro: se calcula dónde se pinta de verdad */
    var r = im.getBoundingClientRect(), nw = im.naturalWidth || r.width, nh = im.naturalHeight || r.height;
    var k = Math.min(r.width / nw, r.height / nh), w = nw * k, h = nh * k;
    return { left: r.left + (r.width - w) / 2, top: r.top + (r.height - h), width: w, height: h };
  }
  function entrada() {
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('.sala-card a.btn-sala');
      if (!a || a.__smPasa || quieto()) return;
      var card = a.closest('.sala-card'), im = card && card.querySelector('.sp-edificio');
      if (!im || !im.complete || !im.naturalWidth || !Element.prototype.animate) return;
      e.preventDefault(); e.stopImmediatePropagation();

      var id = card.getAttribute('data-id'), s = salaDe(id);
      var r = rectoImagen(im), p = PUERTA[id] || [0.5, 0.8];
      var ox = r.width * p[0], oy = r.height * p[1], px = r.left + ox, py = r.top + oy;
      /* cuánto hay que acercarse para que la puerta «tape» la pantalla */
      var zoom = Math.max(14, Math.ceil(Math.max(innerWidth, innerHeight) / Math.max(40, r.width * 0.08)));

      var capa = document.createElement('div'); capa.className = 'sm-entrada'; capa.setAttribute('aria-hidden', 'true');
      capa.innerHTML = '<span class="sm-entrada__velo"></span>' +
        '<span class="sm-entrada__cam"><img class="sm-entrada__edif" alt=""><span class="sm-entrada__puerta"></span></span>' +
        '<span class="sm-entrada__luz"></span>' +
        '<span class="sm-entrada__franja sm-entrada__franja--a"></span><span class="sm-entrada__franja sm-entrada__franja--b"></span>' +
        '<span class="sm-entrada__titulo"><small>Sala ' + dos(id) + '</small><b></b></span>';
      var velo = capa.children[0], cam = capa.children[1], edif = cam.children[0], puerta = cam.children[1], luz = capa.children[2],
        fa = capa.children[3], fb = capa.children[4], tit = capa.children[5];
      tit.querySelector('b').textContent = s ? String(s.nombre || '').replace(/\s+/g, ' ').trim().replace(/\.$/, '') : '';
      edif.src = im.currentSrc || im.src;
      if (im.classList.contains('sp-noche-css')) edif.classList.add('sp-noche-css');
      /* la «cámara» (cam) se mueve para centrar la puerta; dentro, el edificio y su puerta crecen */
      cam.style.cssText = 'left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px';
      edif.style.transformOrigin = ox + 'px ' + oy + 'px';
      puerta.style.left = ox + 'px'; puerta.style.top = oy + 'px';
      document.body.appendChild(capa);
      im.style.visibility = 'hidden';                   /* el original se esconde: la copia hace la toma */

      var suave = 'cubic-bezier(.22,.61,.36,1)', acelera = 'cubic-bezier(.6,0,.86,.3)', T = 1750;
      /* la cámara lleva la puerta al centro de la pantalla mientras se acerca */
      var dx = Math.round(innerWidth / 2 - px), dy = Math.round(innerHeight / 2 - py);
      velo.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: suave, fill: 'forwards' });
      fa.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 60, easing: suave, fill: 'forwards' });
      fb.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 520, delay: 60, easing: suave, fill: 'forwards' });
      /* 1) toma impulso */
      edif.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-6px) scale(1.05)' }], { duration: 260, easing: suave, fill: 'forwards' });
      /* 2) la cámara centra la puerta (suave)… */
      cam.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: 640, delay: 180, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'forwards' });
      /* …y avanza hacia ella: lenta al inicio y rápida al final */
      edif.animate([
        { transform: 'translateY(-6px) scale(1.05)', filter: 'brightness(1) blur(0px)' },
        { transform: 'translateY(0) scale(' + zoom + ')', filter: 'brightness(1.6) blur(6px)' }
      ], { duration: 1050, delay: 260, easing: 'cubic-bezier(.7,0,.9,.35)', fill: 'forwards' });
      edif.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: 1100, fill: 'forwards' });
      /* la luz de la puerta se enciende y crece */
      puerta.animate([
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.3)' },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.4 },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(3)' }
      ], { duration: 1000, delay: 300, easing: 'cubic-bezier(.6,0,.86,.3)', fill: 'forwards' });
      /* 3) la luz llena la pantalla */
      luz.style.left = '50%'; luz.style.top = '50%';
      luz.animate([
        { opacity: 0, transform: 'translate(-50%,-50%) scale(.04)' },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(.2)', offset: 0.35 },
        { opacity: 1, transform: 'translate(-50%,-50%) scale(1)' }
      ], { duration: 560, delay: 820, easing: acelera, fill: 'forwards' });
      /* 4) el nombre de la sala, sobre la luz */
      tit.animate([{ opacity: 0, transform: 'translate(-50%,-40%)', letterSpacing: '.12em' }, { opacity: 1, transform: 'translate(-50%,-50%)', letterSpacing: '0em' }],
        { duration: 520, delay: 1250, easing: suave, fill: 'forwards' });

      setTimeout(function () {
        a.__smPasa = true; a.click(); a.__smPasa = false;       /* sigue la pantalla del tren (transicion.js) */
        capa.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 500, delay: 120, easing: 'ease', fill: 'forwards' });
        setTimeout(function () { if (capa.parentNode) capa.remove(); im.style.visibility = ''; }, 900);
      }, T);
    }, true);
    addEventListener('pageshow', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.sm-entrada'), function (c) { c.remove(); });
      Array.prototype.forEach.call(document.querySelectorAll('.sp-edificio'), function (i) { i.style.visibility = ''; });
    });
  }

  /* ---------- 9. cartelera junto al título ---------- */
  function cartelera() {
    var st = document.querySelector('.salas-hero .salas-stats'); if (!st || st.closest('.sm-cartelera')) return;
    var w = document.createElement('div'); w.className = 'sm-cartelera';
    st.parentNode.insertBefore(w, st);
    /* (los tres edificios encima de la marquesina se quitaron) */
    w.appendChild(st);
  }

  function iniciar() {
    funcion(); marquesinas(); entrada(); cartelera();
    if (cont && window.MutationObserver) {
      new MutationObserver(function () { funcion(); marquesinas(); }).observe(cont, { childList: true, attributes: true, attributeFilter: ['class'] });
    }
    botonSala3d();
    cineQuieto();
    /* el botón de Noche de cine lo crea valle-arte.js cuando la página termina de cargar */
    setTimeout(cineEnMenu, 0); addEventListener('load', cineEnMenu);
    /* los filtros de contenido se arman después de cargar: se mide un momento después */
    setTimeout(orillas, 300);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
