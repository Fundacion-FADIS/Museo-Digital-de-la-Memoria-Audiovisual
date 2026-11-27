/* interfaz/telon.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 24326–24347).
   Usa de otros archivos: plantilla, pocoMovimiento, CONFIG.
*/
SalaPartes.parte('interfaz/telon', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, pocoMovimiento = S3D.pocoMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG;


  /* 11. TELÓN DE TERCIOPELO: se abre cuando dejas la portada y entras a la sala */
  (function () {
    var raizHtml = document.documentElement, estaba = raizHtml.classList.contains('mm-en-portada');
    function telon() {
      if (CONFIG.efectos === false || CONFIG.telon === false || pocoMovimiento() || raizHtml.classList.contains('a11y-sin-adornos') ||
          (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches && !raizHtml.getAttribute('data-animaciones'))) return;
      var t = document.createElement('div');
      t.className = 'pp-telon'; t.setAttribute('aria-hidden', 'true');
      t.innerHTML = plantilla('tpl-telon');
      document.body.appendChild(t);
      requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.add('is-abre'); }); });
      setTimeout(function () { t.remove(); }, 2300);
    }
    /* solo lee la clase (no la cambia): no puede entrar en bucle */
    new MutationObserver(function () {
      var ahora = raizHtml.classList.contains('mm-en-portada');
      if (estaba && !ahora) telon();
      estaba = ahora;
    }).observe(raizHtml, { attributes: true, attributeFilter: ['class'] });
  })();
});
