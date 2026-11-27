/* interfaz/encabezado.js
   ENCABEZADO DEL SITIO dentro de la sala (logo, navegación, modo, volver)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 13700–13748).
   Comparte con otros archivos: Encabezado.
   Usa de otros archivos: aplicarModoVivo, CLAVE_MODO.
*/
SalaPartes.parte('interfaz/encabezado', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var aplicarModoVivo = S3D.aplicarModoVivo;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CLAVE_MODO = S3D.CLAVE_MODO;

  /* ======================================================================
     ENCABEZADO DEL SITIO dentro de la sala (logo, navegación, modo, volver)
     - El interruptor Antiguo/Digital guarda el modo y vuelve a cargar la sala,
       porque las placas y luces 3D se pintan con los colores del modo; al
       recargar, el visitante sigue donde estaba.
     - El botón de menú abre la navegación en pantallas angostas.
     ====================================================================== */
  var Encabezado = (function () {
    var listo = false;
    return {
      iniciar: function () {
        var cab = document.querySelector('.site-header');
        if (listo || !cab) return;
        listo = true;
        var sw = cab.querySelector('#modeSwitch, .mode-switch'), nav = cab.querySelector('#mainNav, .main-nav'), tog = cab.querySelector('#navToggle, .nav-toggle');
        var digital = function () { return document.documentElement.getAttribute('data-mode') === 'digital'; };
        if (sw) sw.setAttribute('aria-pressed', digital() ? 'true' : 'false');
        ['mousedown', 'touchstart'].forEach(function (n) { cab.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
        /* Se atienden aquí, antes que cualquier otro script de la página, para que no se dupliquen */
        document.addEventListener('click', function (e) {
          var t = e.target;
          if (sw && sw.contains(t)) {
            e.preventDefault(); e.stopPropagation();
            var nuevo = digital() ? 'antiguo' : 'digital';
            try { localStorage.setItem(CLAVE_MODO, nuevo); } catch (x) {}
            document.documentElement.setAttribute('data-mode', nuevo);
            sw.setAttribute('aria-pressed', nuevo === 'digital' ? 'true' : 'false');
            sw.setAttribute('aria-label', 'Cambiar a modo ' + (nuevo === 'digital' ? 'Antiguo' : 'Digital') + ' (modo actual: ' + (nuevo === 'digital' ? 'Digital' : 'Antiguo') + ')');
            aplicarModoVivo(nuevo);                              /* como en el index: sin recargar la sala */
          } else if (tog && tog.contains(t)) {
            e.preventDefault(); e.stopPropagation();
            var abre = !nav.classList.contains('open');
            nav.classList.toggle('open', abre);
            tog.setAttribute('aria-expanded', abre ? 'true' : 'false');
            tog.setAttribute('aria-label', abre ? 'Cerrar menú de navegación' : 'Abrir menú de navegación');
          } else if (nav && nav.classList.contains('open') && !nav.contains(t)) {
            nav.classList.remove('open');
            if (tog) tog.setAttribute('aria-expanded', 'false');
          }
        }, true);
        window.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' && nav && nav.classList.contains('open')) { nav.classList.remove('open'); if (tog) { tog.setAttribute('aria-expanded', 'false'); tog.focus(); } }
        });
        /* las teclas escritas con el foco en el encabezado no mueven al visitante */
        cab.addEventListener('keydown', function (e) { if (e.key !== 'Escape') e.stopPropagation(); });
      }
    };
  })(); S3D.Encabezado = Encabezado;
});
