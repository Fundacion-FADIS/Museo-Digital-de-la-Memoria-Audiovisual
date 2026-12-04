/**
 * @file sala-3d/ejecutar.js
 * @description Último archivo de la sala 3D: corre todas las partes que se
 *   registraron (ver sala-3d/registro.js), en orden y de una sola vez.
 *   Si algún archivo no llegó (por ejemplo, un nombre mal escrito en
 *   sala-3d.html), lo dice en la consola con su nombre.
 */
(function () {
  'use strict';
  var SP = window.SalaPartes;
  if (!SP) { console.error('[sala 3D] Falta assets/js/sala-3d/registro.js (debe ir antes que las demás partes).'); return; }
  var partes = SP.partes, S3D = SP.comun, i;

  /* ¿Llegaron todos los archivos que pide sala-3d.html? */
  var llegaron = {}, faltan = [];
  partes.forEach(function (p) { llegaron[p.nombre] = true; });
  /* dic. 2026: la lista sale de LISTA_SALA (sala-3d.html), así vale igual con el paquete que con los archivos sueltos */
  var pedidos = window.LISTA_SALA || Array.prototype.map.call(document.querySelectorAll('script[src*="assets/js/sala-3d/"]'), function (s) { return s.getAttribute('src'); });
  pedidos.forEach(function (src) {
    var m = String(src).match(/assets\/js\/sala-3d\/(.+?)\.js(\?|#|$)/);
    if (m && m[1] !== 'registro' && m[1] !== 'ejecutar' && m[1] !== 'paquete-sala' && !llegaron[m[1]]) faltan.push(m[1] + '.js');
  });
  if (faltan.length) {
    console.error('[sala 3D] No se cargaron estos archivos (revisa que existan y que el nombre esté bien en sala-3d.html): ' + faltan.join(', '));
    return;
  }

  var esGenerador = function (fn) { return Object.prototype.toString.call(fn) === '[object GeneratorFunction]'; };
  var pasos = partes.map(function (p) { return esGenerador(p.fn) ? p.fn(S3D) : null; });
  for (i = 0; i < pasos.length; i++) if (pasos[i]) pasos[i].next();   /* 1) cada archivo ofrece sus funciones */
  for (i = 0; i < pasos.length; i++) if (pasos[i]) pasos[i].next();   /* 2) cada archivo toma las de los demás */
  for (i = 0; i < pasos.length; i++) {                                 /* 3) se ejecuta todo, en orden */
    if (pasos[i]) pasos[i].next(); else partes[i].fn();
  }
})();
