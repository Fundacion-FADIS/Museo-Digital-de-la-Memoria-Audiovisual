/* interfaz/avisos-sin-tapar-el-mapa.js — avisos que no tapan el mapa
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 29938–29994).
   Es un bloque independiente: no comparte variables con los demás archivos. */
/* ======================================================================
   AVISOS SIN TAPAR EL MAPA
   Mide el espacio que ocupa el mapa (chico, grande o en teléfono) y lo deja
   libre en las dos orillas, para que los avisos centrados nunca queden debajo.
   Si la pantalla es tan angosta que no cabría un aviso a los lados, el aviso
   sube por encima del mapa. Con el mapa oculto, los avisos usan todo el ancho.
   ====================================================================== */
SalaPartes.parte('interfaz/avisos-sin-tapar-el-mapa', function () {
  'use strict';
  var html = document.documentElement, mapa = null, pend = false, ultReserva = null, ultAlto = null;
  var SEPARACION = 16, MINIMO = 300;                 /* aire entre aviso y mapa · ancho mínimo para un aviso */
  function medir() {
    pend = false;
    if (!mapa || !document.body.contains(mapa)) mapa = document.querySelector('.mm-mapa');
    var cs = mapa ? getComputedStyle(mapa) : null;
    var r = cs && cs.display !== 'none' ? mapa.getBoundingClientRect() : null;   /* el mapa es fixed: offsetParent no sirve aquí */
    var visible = !!(r && r.width > 0 && !html.classList.contains('mm-mapa-oculto') && !html.classList.contains('mm-en-portada'));
    /* Se mide su lugar final, no el de la animación de entrada (que lo corre a la derecha) ni el de un
       crecimiento a medias: se toma lo que quede más a la izquierda y más arriba. */
    var izq = r ? r.left : 0, arr = r ? r.top : 0;
    if (visible) {
      var der = parseFloat(cs.right), abj = parseFloat(cs.bottom);
      if (!isNaN(der)) izq = Math.min(izq, window.innerWidth - der - Math.max(mapa.offsetWidth, r.width));
      if (!isNaN(abj)) arr = Math.min(arr, window.innerHeight - abj - Math.max(mapa.offsetHeight, r.height));
    }
    var reserva = visible ? Math.max(0, Math.round(window.innerWidth - izq + SEPARACION)) : 0;
    var arriba = visible && window.innerWidth - 2 * reserva < MINIMO;
    /* solo se escribe lo que cambió: cada escritura en <html> despierta a todo lo que lo vigila */
    var reservaTxt = (arriba ? 0 : reserva) + 'px', altoTxt = visible ? Math.round(window.innerHeight - arr + SEPARACION) + 'px' : '0px';
    if (reservaTxt !== ultReserva) { ultReserva = reservaTxt; html.style.setProperty('--mm-reserva-mapa', reservaTxt); }
    if (altoTxt !== ultAlto) { ultAlto = altoTxt; html.style.setProperty('--mm-alto-mapa', altoTxt); }
    if (html.classList.contains('mm-aviso-sobre-mapa') !== arriba) html.classList.toggle('mm-aviso-sobre-mapa', arriba);
  }
  /* dic. 2026: se mide en un rato libre, no al empezar el cuadro siguiente: justo después de un cambio de clase la
     página está a medio recalcular y medir ahí costaba ~15 ms (tirones al echar a andar) */
  function pedir() { if (!pend) { pend = true; if (window.requestIdleCallback) requestIdleCallback(medir, { timeout: 300 }); else setTimeout(medir, 50); } }
  /* de las clases de <html> solo importan las que mueven o esconden el mapa (no «caminando», «barra asomada»…) */
  var CLASES_MAPA = /^(mm-mapa|mm-en-portada|mm-tactil|mm-guiado|mm-dinamica|mm-ficha|mm-cine|a11y-|is-movil|mm-movil|mm-acostado|mm-pantalla)/;
  function clasesQueImportan(lista) {
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i], antes = ' ' + (m.oldValue || '') + ' ', ahora = ' ' + html.className + ' ';
      var dif = (antes + ahora).split(' ').filter(function (c) { return c && (antes.indexOf(' ' + c + ' ') < 0) !== (ahora.indexOf(' ' + c + ' ') < 0); });
      if (dif.some(function (c) { return CLASES_MAPA.test(c); })) { pedir(); return; }
    }
  }
  function iniciar() {
    pedir();
    window.addEventListener('resize', pedir);
    new MutationObserver(clasesQueImportan).observe(html, { attributes: true, attributeOldValue: true, attributeFilter: ['class'] });
    var vigilar = function () {
      var m = document.querySelector('.mm-mapa');
      if (!m) return false;
      mapa = m;
      if (window.ResizeObserver) new ResizeObserver(pedir).observe(m);
      new MutationObserver(pedir).observe(m, { attributes: true, attributeFilter: ['class', 'style'] });
      m.addEventListener('animationend', pedir); m.addEventListener('transitionend', pedir);   /* al terminar de entrar o de crecer */
      pedir();
      return true;
    };
    /* cada vez que aparece un aviso se vuelve a medir, por si el mapa cambió sin avisar */
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        var t = ms[i].target;
        if (t.classList && (t.classList.contains('is-visible') || t.classList.contains('is-on')) && t.matches('.mm-aviso, .mm-objetivo, .mm-expo-pista, .pp-secreto-aviso, .mm-cumple')) { pedir(); return; }
      }
    }).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
    if (!vigilar()) { var n = 0, t = setInterval(function () { if (vigilar() || ++n > 60) clearInterval(t); }, 500); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
});
