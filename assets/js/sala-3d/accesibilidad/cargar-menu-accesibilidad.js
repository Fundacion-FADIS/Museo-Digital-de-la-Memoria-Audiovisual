/* accesibilidad/cargar-menu-accesibilidad.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 14402–14441).
*/
SalaPartes.parte('accesibilidad/cargar-menu-accesibilidad', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */

  /* MENÚ DE ACCESIBILIDAD: su lógica vive en assets/js/accesibilidad.js (el mismo archivo
     para todo el sitio). Se carga solo desde aquí, sin tocar el HTML. */
  (function () {
    if (window.FocineA11y || document.querySelector('script[data-focine-a11y]')) return;
    var s = document.createElement('script');
    s.src = 'assets/js/accesibilidad.js';
    s.setAttribute('data-focine-a11y', '');
    /* Si el archivo no carga: lo que el visitante ya tenía activado sigue aplicado, se reintenta
       una vez y, si tampoco llega, el botón avisa en lugar de quedarse sin responder. */
    s.onerror = function () {
      if (window.console) console.warn('No se pudo cargar assets/js/accesibilidad.js');
      if (!window.__focineA11yReintento) {
        window.__focineA11yReintento = true;
        setTimeout(function () {
          var r = document.createElement('script');
          r.src = 'assets/js/accesibilidad.js?r=' + Date.now();
          r.setAttribute('data-focine-a11y', '');
          r.onerror = s.onerror;
          document.head.appendChild(r);
        }, 1500);
        return;
      }
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('.a11y-launcher');
        if (!b || window.FocineA11y) return;
        var a = document.getElementById('a11yFalla');
        if (!a) {
          a = document.createElement('div');
          a.id = 'a11yFalla'; a.setAttribute('role', 'alert');
          a.className = 'mm-a11y-falla';
          document.body.appendChild(a);
        }
        a.textContent = 'El menú de accesibilidad no pudo cargarse. Revisa tu conexión y recarga la página.';
        a.hidden = false;
        clearTimeout(a.__t); a.__t = setTimeout(function () { a.hidden = true; }, 6000);
      });
    };
    document.head.appendChild(s);
  })();
});
