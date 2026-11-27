/* ============================================================
   NIVEL DE ANIMACIONES — Archivo FOCINE
   Agrega al menú de accesibilidad una línea con cuatro niveles:

       Máximas  ·  Medias  ·  Pocas  ·  Nada

   · Máximas: todo el movimiento del sitio.
   · Medias:  se quitan los movimientos que se repiten solos
              (fondos animados, latidos, acercamientos lentos).
   · Pocas:   solo quedan fundidos muy cortos; nada se mueve solo.
   · Nada:    sin animaciones ni transiciones.

   Funciona en todas las páginas y en la sala 3D: este archivo se
   carga solo desde app.js, legal.js y sala-3d.js (no hay que tocar
   ningún HTML). La elección se guarda en el navegador
   ("focine-animaciones") y se comparte entre páginas y pestañas.

   Para otros archivos:
       FocineAnimaciones.nivel()        → 'max' | 'media' | 'pocas' | 'nada'
       FocineAnimaciones.poner('pocas')
       evento "focine-animaciones" en document (detail.nivel)
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineAnimaciones) return;

  var CLAVE = 'focine-animaciones';
  var html = document.documentElement;
  var NIVELES = ['max', 'media', 'pocas', 'nada'];
  var TEXTO = {
    max: ['Máximas', 'Todo el movimiento del sitio.'],
    media: ['Medias', 'Sin movimientos que se repiten solos.'],
    pocas: ['Pocas', 'Solo cambios suaves y muy cortos.'],
    nada: ['Nada', 'Sin animaciones: todo aparece al instante.']
  };
  var pideMenos = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PREDETERMINADO = pideMenos ? 'pocas' : 'max';   // se respeta lo que el equipo ya pide
  var nivel = PREDETERMINADO;
  try {
    var g = localStorage.getItem(CLAVE);
    if (NIVELES.indexOf(g) >= 0) nivel = g;
    /* quien ya había apagado "Animaciones" en el menú de la sala 3D conserva su elección */
    else if (localStorage.getItem('focine-museo-animaciones') === 'off') nivel = 'nada';
  } catch (e) { }

  /* ---------- 1. Lo que cambia en cada nivel ---------- */
  function estilos() {
    if (document.getElementById('focine-animaciones-css')) return;
    var T = 'html.a11y-anim-', todo = ' *, ', ant = ' *::before, ', des = ' *::after';
    var css = [
      /* --- Medias: nada se repite solo --- */
      T + 'media' + todo + T + 'media' + ant + T + 'media' + des + ' { animation-iteration-count: 1 !important; }',
      T + 'media #meshCanvas, ' + T + 'pocas #meshCanvas, ' + T + 'nada #meshCanvas { display: none !important; }',
      T + 'media .scroll-cue .stick::after, ' + T + 'media .vr-play::after { animation: none !important; }',
      /* acercamiento lento de las fotos de la vista rápida */
      T + 'media .vr .vr-capa .vr-foto, ' + T + 'media .vr .vr-capa--video img { animation: none !important; }',

      /* --- Pocas: solo fundidos cortos --- */
      T + 'pocas' + todo + T + 'pocas' + ant + T + 'pocas' + des +
        ' { animation-duration: 0.18s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;' +
        ' transition-duration: 0.16s !important; transition-delay: 0s !important; scroll-behavior: auto !important; }',
      T + 'pocas .vr .vr-capa .vr-foto, ' + T + 'pocas .vr-play::after, ' + T + 'pocas .scroll-cue .stick::after { animation: none !important; }',
      T + 'pocas .vr-capa, ' + T + 'pocas .vr-capa.vr-de-der, ' + T + 'pocas .vr-capa.vr-de-izq, ' + T + 'pocas .vr-capa.vr-sale-izq, ' + T + 'pocas .vr-capa.vr-sale-der { transform: none !important; clip-path: none !important; }',
      T + 'pocas .vr-capa.vr-capitulo:not(.is-activa) { opacity: 0 !important; }',
      T + 'pocas .vr-avance .es-actual b, ' + T + 'nada .vr-avance .es-actual b { animation: none !important; transform: none !important; }',
      T + 'pocas .cta-btn::before, ' + T + 'nada .cta-btn::before { display: none !important; }',
      T + 'pocas .pulso-card:hover, ' + T + 'pocas .sala-card:hover, ' + T + 'pocas .cta-btn:hover, ' +
        T + 'nada .pulso-card:hover, ' + T + 'nada .sala-card:hover, ' + T + 'nada .cta-btn:hover { transform: none !important; }',

      /* --- Nada: todo aparece al instante --- */
      T + 'nada' + todo + T + 'nada' + ant + T + 'nada' + des +
        ' { animation: none !important; transition: none !important; scroll-behavior: auto !important; }',
      T + 'nada [data-reveal], ' + T + 'pocas [data-reveal] { opacity: 1 !important; transform: none !important; }',
      T + 'nada .vr-capa:not(.is-activa) { opacity: 0 !important; }',
      T + 'nada .vr-capa.is-activa { opacity: 1 !important; transform: none !important; clip-path: none !important; }',

      /* --- El control dentro del menú de accesibilidad --- */
      '.a11y-anim { --an: var(--accent-0, var(--mm-ocre, #a9762f)); --an-linea: var(--card-border, var(--mm-linea-fuerte, rgba(74,56,35,.3)));',
      '  --an-tinta: var(--ink-0, var(--mm-hueso, #2c2013)); --an-suave: var(--ink-2, var(--mm-niebla, #6b5539));',
      '  margin-top: 18px; padding: 14px 14px 12px; border-radius: 12px; border: 1px solid var(--an-linea);',
      '  background: var(--card-bg, color-mix(in srgb, var(--an) 6%, transparent)); }',
      '.a11y-anim__cab { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }',
      '.a11y-anim__tit { font-size: 12px; color: var(--an-suave); }',
      '.a11y-anim__val { font-size: 13px; font-weight: 700; color: var(--an); }',
      '.a11y-anim__linea { position: relative; display: flex; justify-content: space-between; margin: 16px 6px 0; }',
      '.a11y-anim__linea::before, .a11y-anim__relleno { content: ""; position: absolute; left: 9px; right: 9px; top: 8px; height: 3px; border-radius: 3px; background: var(--an-linea); }',
      '.a11y-anim__relleno { right: auto; width: calc((100% - 18px) * var(--an-p, 0)); background: var(--an); transition: width 0.25s ease; }',
      '.a11y-anim__paso { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 8px; width: 18px; padding: 0;',
      '  border: none; background: none; color: var(--an-suave); font: inherit; font-size: 11.5px; cursor: pointer; overflow: visible; }',
      '.a11y-anim__paso i { display: block; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--an-linea);',
      '  background: var(--bg-0, var(--mm-obsidiana, #ece0c4)); transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease; }',
      '.a11y-anim__paso span { white-space: nowrap; }',
      '.a11y-anim__paso:hover i { border-color: var(--an); transform: scale(1.1); }',
      '.a11y-anim__paso.es-pasado i { border-color: var(--an); background: var(--an); }',
      '.a11y-anim__paso[aria-checked="true"] { color: var(--an-tinta); font-weight: 700; }',
      '.a11y-anim__paso[aria-checked="true"] i { border-color: var(--an); background: var(--an); transform: scale(1.25); box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 24%, transparent); }',
      '.a11y-anim__paso:focus-visible { outline: none; }',
      '.a11y-anim__paso:focus-visible i { outline: 3px solid var(--an); outline-offset: 3px; }',
      '.a11y-anim__paso:first-child { align-items: flex-start; } .a11y-anim__paso:last-child { align-items: flex-end; }',
      '.a11y-anim__desc { margin: 12px 0 0; font-size: 12px; line-height: 1.4; color: var(--an-suave); min-height: 1.4em; }',
      'html.a11y-contraste-alto .a11y-anim, html.a11y-contraste-alto .a11y-anim__paso i { border-color: currentColor; }'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'focine-animaciones-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* ---------- 2. Aplicar ---------- */
  function aplicar(avisar) {
    NIVELES.forEach(function (n) { if (n !== 'max') html.classList.toggle('a11y-anim-' + n, n === nivel); });
    html.setAttribute('data-animaciones', nivel);
    pintar();
    if (avisar !== false) {
      try { document.dispatchEvent(new CustomEvent('focine-animaciones', { detail: { nivel: nivel } })); } catch (e) { }
    }
  }
  function poner(n, guardar) {
    if (NIVELES.indexOf(n) < 0) return;
    nivel = n;
    if (guardar !== false) { try { localStorage.setItem(CLAVE, n); } catch (e) { } }
    aplicar();
  }

  /* ---------- 3. El control en cada menú de accesibilidad ---------- */
  var cajas = [];
  function pintar() {
    var i = NIVELES.indexOf(nivel);
    cajas.forEach(function (c) {
      c.querySelector('.a11y-anim__val').textContent = TEXTO[nivel][0];
      c.querySelector('.a11y-anim__desc').textContent = TEXTO[nivel][1];
      c.querySelector('.a11y-anim__linea').style.setProperty('--an-p', String(i / (NIVELES.length - 1)));
      Array.prototype.forEach.call(c.querySelectorAll('.a11y-anim__paso'), function (b, k) {
        b.setAttribute('aria-checked', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
        b.classList.toggle('es-pasado', k < i);
      });
    });
  }
  function insertar() {
    var cuerpos = document.querySelectorAll('.a11y-panel .a11y-body');
    Array.prototype.forEach.call(cuerpos, function (cuerpo) {
      if (cuerpo.querySelector('.a11y-anim')) return;
      var caja = document.createElement('div');
      caja.className = 'a11y-anim';
      caja.innerHTML =
        '<div class="a11y-anim__cab"><span class="a11y-anim__tit" id="a11yAnimTit">Animaciones</span><span class="a11y-anim__val" aria-hidden="true"></span></div>' +
        '<div class="a11y-anim__linea" role="radiogroup" aria-labelledby="a11yAnimTit"><span class="a11y-anim__relleno" aria-hidden="true"></span>' +
        NIVELES.map(function (n) {
          return '<button type="button" class="a11y-anim__paso" role="radio" data-anim="' + n + '" aria-checked="false"><i aria-hidden="true"></i><span>' + TEXTO[n][0] + '</span></button>';
        }).join('') +
        '</div><p class="a11y-anim__desc" aria-live="polite"></p>';
      var reset = cuerpo.querySelector('.a11y-reset, #a11yReset');
      if (reset) cuerpo.insertBefore(caja, reset); else cuerpo.appendChild(caja);
      cajas.push(caja);

      caja.addEventListener('click', function (e) {
        var b = e.target.closest('[data-anim]');
        if (b) poner(b.getAttribute('data-anim'));
      });
      /* flechas del teclado: moverse por la línea */
      caja.addEventListener('keydown', function (e) {
        var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : 0;
        if (e.key === 'Home') d = -9; if (e.key === 'End') d = 9;
        if (!d) return;
        e.preventDefault(); e.stopPropagation();
        var k = Math.max(0, Math.min(NIVELES.length - 1, NIVELES.indexOf(nivel) + d));
        poner(NIVELES[k]);
        var b = caja.querySelector('[data-anim="' + NIVELES[k] + '"]');
        if (b) b.focus();
      });
      /* "Restablecer todos los ajustes" también devuelve las animaciones a su valor inicial */
      if (reset && !reset.__anim) {
        reset.__anim = true;
        reset.addEventListener('click', function () { try { localStorage.removeItem(CLAVE); } catch (e) { } nivel = PREDETERMINADO; aplicar(); });
      }
    });
    pintar();
    return cuerpos.length;
  }

  /* ---------- 4. Arranque ---------- */
  estilos();
  aplicar(false);
  function listo() {
    insertar();
    aplicar();                         // avisa a quien escuche (sala 3D, vista rápida…)
    /* la sala 3D arma su menú un poco después: se revisa unos segundos */
    var intentos = 0;
    var t = setInterval(function () { insertar(); if (++intentos > 40) clearInterval(t); }, 750);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();

  /* otra pestaña del sitio cambió el nivel */
  window.addEventListener('storage', function (e) {
    if (e.key !== CLAVE) return;
    nivel = NIVELES.indexOf(e.newValue) >= 0 ? e.newValue : PREDETERMINADO;
    aplicar();
  });

  window.FocineAnimaciones = {
    nivel: function () { return nivel; },
    poner: function (n) { poner(n); },
    pocas: function () { return nivel === 'pocas' || nivel === 'nada'; },   // ¿hay que evitar lo que se mueve solo?
    niveles: NIVELES.slice()
  };
})();
