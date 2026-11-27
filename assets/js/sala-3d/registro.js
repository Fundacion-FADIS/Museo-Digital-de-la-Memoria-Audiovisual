/**
 * @file sala-3d/registro.js
 * @description Primer archivo de la sala 3D. Antes todo vivía en un solo
 *   assets/js/sala-3d.js (~30 000 líneas); ahora está repartido por tema en
 *   las carpetas de assets/js/sala-3d/. Lo que hace la sala NO cambió:
 *
 *   Cuadros 3D para el museo (A-Frame 1.5 / Three.js):
 *   - Marco de madera con filete dorado, paspartú, lienzo y placa grabada.
 *   - Lámpara de galería con halo de luz falso (sin luces reales = sin lag).
 *   - El lienzo se ajusta a la proporción real de cada foto.
 *   - Hover con realce suave, clic (mouse / mira central) y toque en móvil.
 *   - Modal con la foto grande, ficha, audio, navegación y zoom.
 *   - Videos propios (.mp4) o de YouTube: en la sala se ven como miniatura
 *     pausada con botón de play; en el modal se reproducen con su ficha.
 *   Mantiene las funciones globales abrirModal(item) y cerrarModal().
 *
 * CÓMO ESTÁ ARMADO
 *   · Cada archivo se registra con SalaPartes.parte('carpeta/nombre', …) y
 *     todavía NO se ejecuta. Al final, sala-3d/ejecutar.js corre todas las
 *     partes, en el mismo orden en que estaban en el archivo original y de
 *     una sola vez (igual que cuando era un solo archivo).
 *   · Lo que un archivo comparte con otro pasa por el objeto S3D:
 *       S3D.mostrarAviso = mostrarAviso;   → este archivo lo ofrece
 *       var mostrarAviso = S3D.mostrarAviso; → otro archivo lo usa
 *     Las cosas que cambian de valor mientras la sala corre (A11Y, MODO,
 *     PALETA, DOM…) o que se definen en un archivo que va DESPUÉS se escriben
 *     siempre como S3D.Nombre, para leer el valor del momento.
 *   · Los "yield" del principio de cada archivo marcan las 3 fases:
 *       1) cada archivo deja listas sus funciones (como cuando JavaScript
 *          las "subía" al inicio del archivo grande);
 *       2) cada archivo toma las funciones de los demás;
 *       3) se ejecuta el código del archivo.
 *
 * SI AGREGAS UN ARCHIVO NUEVO: ponlo en sala-3d.html entre registro.js y
 *   ejecutar.js, en el lugar donde deba correr.
 */
(function () {
  'use strict';
  var partes = [];
  window.SalaPartes = {
    partes: partes,
    comun: {},            /* el objeto S3D que comparten todos los archivos */
    parte: function (nombre, fn) { partes.push({ nombre: nombre, fn: fn }); }
  };
})();
