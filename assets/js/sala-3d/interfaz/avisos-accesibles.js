/* interfaz/avisos-accesibles.js
   FUENTES Y ESTILOS DEL MODAL / HUD
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 1041–1165).
   Comparte con otros archivos: inyectarEstilos, AvisosA11y.
*/
SalaPartes.parte('interfaz/avisos-accesibles', function* (S3D) {
  'use strict';
  S3D.inyectarEstilos = inyectarEstilos;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */

  /* ======================================================================
     FUENTES Y ESTILOS DEL MODAL / HUD
     ====================================================================== */
  /* ======================================================================
     AVISOS ACCESIBLES Y SIN ENCIMARSE
     Todas las notificaciones de la sala (avisos, «sección completa», obra en la mira, pistas…)
     siguen TODOS los ajustes del menú de accesibilidad: letra (OpenDyslexic / sans / serif),
     tamaño, espaciado, interlineado, grosor, resaltado y su tinte, sin adornos, contraste,
     temas de color, modo oscuro, animaciones y toque fácil.
     Su diseño fija la letra con !important; aquí se gana con "body:not(#mm-a11y)" (más peso).
     Además nunca se enciman con el minimapa ni con el botón de accesibilidad: el ancho se
     limita al hueco libre entre los dos (se mide en vivo, también con el mapa grande u oculto).
     ====================================================================== */
  var AvisosA11y = (function () {
    var N = ':is(.mm-aviso, .mm-sentarse, .mm-logro, .mm-rotulo, .mm-objetivo, .mm-soltar, .mm-ficha-aviso, .mm-expo-pista, .pp-secreto-aviso, .mm-cumple, .mm-yt-aviso, .mm-visto-sello, .pl-pista, .mm-rumbo, .mm-recuerdo, .mm-sentarse)';
    var ABAJO = ':is(.mm-aviso, .mm-sentarse, .mm-logro, .mm-objetivo, .mm-soltar, .mm-expo-pista, .pp-secreto-aviso, .mm-cumple, .mm-yt-aviso)';
    var B = 'body:not(#mm-a11y) ' + N, T = B + ' :is(span, small, p, b, strong, em, i, li, button, a, label, kbd, div, h2, h3)';
    var CSS = [
      /* --- letra --- */
      'html.a11y-font-opendyslexic ' + B + ', html.a11y-font-opendyslexic ' + T + ' { font-family: "OpenDyslexic", "Atkinson Hyperlegible", Verdana, sans-serif !important; font-style: normal !important; }',
      'html.a11y-font-sans ' + B + ', html.a11y-font-sans ' + T + ' { font-family: Arial, Helvetica, sans-serif !important; font-style: normal !important; }',
      'html.a11y-font-serif ' + B + ', html.a11y-font-serif ' + T + ' { font-family: Georgia, "Times New Roman", serif !important; }',
      'html.a11y-font-opendyslexic ' + T + ' { font-size: 0.94em; }',
      /* --- espaciado entre letras y palabras --- */
      'html.a11y-espaciado ' + B + ', html.a11y-espaciado ' + T + ' { letter-spacing: 0.03em !important; word-spacing: 0.12em !important; }',
      'html.a11y-espaciado-2 ' + B + ', html.a11y-espaciado-2 ' + T + ' { letter-spacing: 0.05em !important; word-spacing: 0.2em !important; }',
      'html.a11y-font-opendyslexic.a11y-espaciado ' + T + ' { letter-spacing: 0.01em !important; word-spacing: 0.08em !important; }',
      /* --- interlineado --- */
      'html.a11y-renglon-1 ' + T + ' { line-height: 1.8 !important; }',
      'html.a11y-renglon-2 ' + T + ' { line-height: 2.1 !important; }',
      /* --- letra más gruesa --- */
      'html.a11y-grosor ' + T + ' { font-weight: 600 !important; }',
      'html.a11y-grosor ' + B + ' :is(b, strong, h2, h3) { font-weight: 800 !important; }',
      /* --- resaltado (con el tinte elegido) --- */
      'html.a11y-resaltado ' + B + ' :is(.mm-aviso__txt > b, .mm-objetivo__titulo, h2, h3, strong) { text-decoration: underline !important; text-decoration-color: var(--a11y-tinte, #d4a72c) !important; text-decoration-thickness: 3px !important; text-underline-offset: 4px !important; }',
      'html.a11y-resaltado ' + B + ' .mm-aviso__txt > span { background: color-mix(in srgb, var(--a11y-tinte, #d4a72c) 14%, transparent) !important; border-radius: 4px; padding-left: 0.3em; padding-right: 0.3em; }',
      'html.a11y-resaltado ' + B + ' { outline: 2px solid color-mix(in srgb, var(--a11y-tinte, #d4a72c) 70%, transparent) !important; outline-offset: 2px !important; }',
      /* --- sin adornos: color liso, sin desenfoque ni brillos --- */
      'html.a11y-sin-adornos ' + B + ' { background: var(--aviso-solido, var(--mm-panel-fuerte)) !important; background-image: none !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: none !important; }',
      'html.a11y-sin-adornos ' + B + '::after, html.a11y-sin-adornos ' + B + '::before { background-image: none !important; box-shadow: none !important; }',
      /* --- contraste alto (también en los que no lo tenían) y modo oscuro --- */
      'html.a11y-contraste-alto ' + B + ' { background: var(--aviso-solido, var(--mm-panel-fuerte)) !important; background-image: none !important; border: 2px solid var(--cumple, var(--mm-ocre)) !important; color: var(--aviso-tinta, var(--mm-hueso)) !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
      'html.a11y-contraste-alto ' + T + ' { color: var(--aviso-tinta, var(--mm-hueso)) !important; }',
      'html.a11y-contraste-alto ' + B + ' :is(.mm-aviso__eti, .mm-aviso__accion) { color: var(--cumple, var(--mm-ocre)) !important; }',
      /* --- temas de color del menú: los avisos toman su papel y su tinta --- */
      'html[class*="a11y-tema-"] ' + B + ' { background: var(--mm-panel-fuerte) !important; color: var(--mm-hueso) !important; border-color: var(--mm-ocre) !important; }',
      'html[class*="a11y-tema-"] ' + T + ' { color: var(--mm-hueso) !important; }',
      'html[class*="a11y-tema-"] ' + B + ' :is(.mm-aviso__eti, .mm-aviso__ico) { color: var(--mm-ocre) !important; }',
      /* --- animaciones: pocas = solo aparecer; nada = sin movimiento --- */
      'html.a11y-anim-pocas ' + B + ', html[data-animaciones="pocas"] ' + B + ' { transition: opacity .2s ease !important; animation: none !important; }',
      'html.a11y-anim-nada ' + B + ', html[data-animaciones="nada"] ' + B + ', html.a11y-anim-nada ' + B + ' *, html[data-animaciones="nada"] ' + B + ' * { transition: none !important; animation: none !important; }',
      'html.a11y-anim-nada body:not(#mm-a11y) .mm-aviso__tiempo, html[data-animaciones="nada"] body:not(#mm-a11y) .mm-aviso__tiempo { display: none !important; }',
      /* --- toque fácil: botones de los avisos más grandes --- */
      'html.a11y-toque ' + B + ' :is(button, a) { min-height: 44px !important; min-width: 44px; padding-top: 10px !important; padding-bottom: 10px !important; }',
      /* --- texto grande: los avisos crecen con la letra, sin salirse de la pantalla --- */
      'html.a11y-zoom ' + B + ' { max-height: calc(100vh - 140px); overflow-y: auto; }',
      /* --- NO SE ENCIMAN: entre el botón de accesibilidad (izquierda) y el minimapa (derecha) --- */
      'body:not(#mm-a11y) ' + ABAJO + ' { max-width: min(var(--mm-aviso-max, 640px), calc(100vw - 2 * var(--mm-aviso-reserva, 24px))) !important; box-sizing: border-box !important; }',
      'body:not(#mm-a11y) ' + ABAJO + ' .mm-aviso__txt { min-width: 0; overflow-wrap: anywhere; }',
      'html.a11y-zoom body:not(#mm-a11y) ' + ABAJO + ' { --mm-aviso-max: 700px; }',
      /* colores del papel picado en septiembre (fiestas patrias) */
      'html.pp-tempo-patrias { --pp-t-a: #1f7a3f; --pp-t-b: #b8322a; --pp-t-c: #e9e4d8; }'   /* los mismos en Antiguo y Digital: son los colores de la fiesta */
    ].join('\n');
    var listo = false, pend = 0, ultRes = null;
    function caja(sel) {
      var e = document.querySelector(sel); if (!e) return null;
      var cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return null;
      var r = e.getBoundingClientRect(); return r.width && r.height ? r : null;
    }
    /* el ancho que les queda: se aparta de lo que haya en la franja de abajo de la pantalla */
    function medir() {
      pend = 0;
      var W = window.innerWidth, H = window.innerHeight, franja = H - Math.min(320, H * 0.45), res = 16;
      var der = caja('.mm-mapa'), izq = caja('.a11y-launcher') || caja('#a11yLauncher');
      if (der && der.bottom > franja) res = Math.max(res, W - der.left + 14);
      if (izq && izq.bottom > franja) res = Math.max(res, izq.right + 14);
      res = Math.min(res, W * 0.36);                                 /* pantalla angosta: nunca más chico que un tercio */
      var txt = Math.round(res) + 'px';
      if (txt !== ultRes) { ultRes = txt; document.documentElement.style.setProperty('--mm-aviso-reserva', txt); }   /* solo si cambió */
    }
    /* se mide en un rato libre (medir obliga a recalcular la página: a mitad de un cuadro daba picos de ~17 ms) */
    function pedir() { if (pend) return; pend = 1; if (window.requestIdleCallback) requestIdleCallback(medir, { timeout: 500 }); else setTimeout(medir, 120); }
    function iniciar() {
      if (listo) return; listo = true;
      var st = document.createElement('style'); st.id = 'mm-avisos-a11y'; st.textContent = CSS;
      (document.head || document.documentElement).appendChild(st);
      window.addEventListener('resize', pedir);
      /* solo cuando cambia algo que mueve los botones (accesibilidad, modo, animaciones): no con las clases que entran y
         salen al caminar (mm-andando, mm-barra-asomada…), que antes la hacían medir a cada paso */
      try {
        new MutationObserver(function (lista) {
          for (var i = 0; i < lista.length; i++) {
            var m = lista[i];
            if (m.attributeName !== 'class') { pedir(); return; }
            var antes = ' ' + (m.oldValue || '') + ' ', ahora = ' ' + document.documentElement.className + ' ';
            var dif = (antes + ahora).split(' ').filter(function (c) { return c && (antes.indexOf(' ' + c + ' ') < 0) !== (ahora.indexOf(' ' + c + ' ') < 0); });
            if (dif.some(function (c) { return /^(a11y-|modo-|is-digital|mm-mapa)/.test(c); })) { pedir(); return; }
          }
        }).observe(document.documentElement, { attributes: true, attributeOldValue: true, attributeFilter: ['class', 'data-mode', 'data-animaciones'] });
      } catch (e) {}
      var observar = function () {
        if (typeof ResizeObserver === 'undefined') return;
        var ro = new ResizeObserver(pedir);
        ['.mm-mapa', '.a11y-launcher'].forEach(function (sel) { var e = document.querySelector(sel); if (e) ro.observe(e); });
      };
      setTimeout(observar, 1500); setTimeout(observar, 6000);         /* el minimapa y el botón se crean después */
      setInterval(pedir, 2500);                                        /* por si el mapa se agranda o se oculta */
      pedir();
    }
    return { iniciar: iniciar, medir: pedir };
  })(); S3D.AvisosA11y = AvisosA11y;

  function inyectarEstilos() {
    /* Los estilos de la sala están en assets/css/sala-3d.css (se enlaza desde sala-3d.html).
       Aquí solo queda lo que debe existir aunque se olvide algo en el HTML. */
    if (inyectarEstilos.listo) return;
    inyectarEstilos.listo = true;
    try { AvisosA11y.iniciar(); } catch (e) { console.warn('[Sala 3D] Avisos accesibles no disponibles:', e); }

    // Sin esto, en celular la interfaz se ve diminuta
    if (!document.querySelector('meta[name="viewport"]')) {
      var vp = document.createElement('meta');
      vp.name = 'viewport';
      vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover';
      document.head.appendChild(vp);
    }

    /* las letras (guardadas en el propio sitio) se piden desde sala-3d.html; esto solo es respaldo si ahí no están */
    if (!document.querySelector('link[href$="fuentes.css"]')) {
      var fuentes = document.createElement('link');
      fuentes.rel = 'stylesheet';
      fuentes.href = 'assets/css/fuentes.css';
      document.head.appendChild(fuentes);
    }
    /* aviso si falta la hoja de estilos de la sala en el HTML */
    if (!document.querySelector('link[href$="sala-3d.css"]')) console.warn('[Sala 3D] Falta <link rel="stylesheet" href="assets/css/sala-3d.css"> en sala-3d.html: la sala se verá sin diseño.');

  }
});
