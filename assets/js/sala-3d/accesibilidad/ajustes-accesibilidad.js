/* accesibilidad/ajustes-accesibilidad.js
   ACCESIBILIDAD: mismos ajustes que el sitio (app.js)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 590–756).
   Comparte con otros archivos: aplicarA11y, hacerPaleta, CLAVE_MODO, FUENTES, ESTA_TACTIL.
   Usa de otros archivos: aplicarMira, aplicarMovimiento.
   Se leen siempre al día desde S3D: A11Y, MODO, DOM, Pasos, Voz.
*/
SalaPartes.parte('accesibilidad/ajustes-accesibilidad', function* (S3D) {
  'use strict';
  S3D.aplicarA11y = aplicarA11y; S3D.hacerPaleta = hacerPaleta;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var aplicarMira = S3D.aplicarMira, aplicarMovimiento = S3D.aplicarMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */

  /* ======================================================================
     ACCESIBILIDAD: mismos ajustes que el sitio (app.js)
     Lee "focine-a11y" y "focine-mode" de localStorage, así que lo que el
     visitante activó en el sitio (modo oscuro, contraste alto, daltonismo,
     saturación, texto grande, espaciado, resaltado, tipografía, cursor y
     lector) se aplica igual dentro del museo. Si lo cambia en otra pestaña
     del sitio, el museo se actualiza al momento.
     ====================================================================== */
  var CLAVE_MODO = 'focine-mode'; S3D.CLAVE_MODO = CLAVE_MODO;
  var CLAVE_A11Y = 'focine-a11y';

  var A11Y_BASE = {
    audio: false, contrasteAlto: false, contrasteOscuro: false, saturacion: false,
    zoom: false, espaciado: false, resaltado: false,
    colorBlind: 'none', font: 'default', cursor: 'normal',
    pasos: false, camara: 1, paso: 1,         // ir de obra en obra con botones, giro de cámara y velocidad al caminar
    subtitulos: false, tiempo: 0              // transcripción de videos y audios; más tiempo para avisos y avance automático
  };

  function leerA11y() {
    var guardado = null;
    try { guardado = JSON.parse(localStorage.getItem(CLAVE_A11Y)); } catch (e) {}
    var s = {};
    for (var k in A11Y_BASE) s[k] = (guardado && k in guardado) ? guardado[k] : A11Y_BASE[k];
    /* Perfil "Ceguera": recorrido guiado narrado de principio a fin */
    s.ceguera = !!(guardado && guardado.profiles && guardado.profiles.ceguera);
    if (s.ceguera) s.audio = true;
    return s;
  }

  // Filtros de daltonismo: si la página ya tiene los del sitio (#cb-...), se usan esos
  function asegurarFiltrosDaltonismo() {
    if (document.getElementById('cb-protanopia') || !document.body) return;
    var matrices = {
      protanopia:    '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
      deuteranopia:  '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
      tritanopia:    '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
      achromatopsia: '0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0'
    };
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>';
    for (var id in matrices) {
      svg += '<filter id="cb-' + id + '" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="' + matrices[id] + '"/></filter>';
    }
    svg += '</defs></svg>';
    var cont = document.createElement('div');
    cont.innerHTML = svg;
    document.body.appendChild(cont.firstChild);
  }

  function aplicarA11y() {
    var s = leerA11y();
    var html = document.documentElement;
    var poner = function (clase, activo) { html.classList.toggle(clase, !!activo); };

    /* Las clases y los filtros los pone accesibilidad.js. Esto queda solo como respaldo
       mientras ese archivo termina de cargar. */
    if (!window.FocineA11y) {
      poner('a11y-contraste-alto', s.contrasteAlto);
      poner('a11y-dark', s.contrasteOscuro);
      poner('a11y-zoom', s.zoom);
      poner('a11y-espaciado', s.espaciado);
      poner('a11y-resaltado', s.resaltado);
      poner('a11y-audio-hint', s.audio);
      poner('a11y-font-opendyslexic', s.font === 'opendyslexic');
      poner('a11y-font-sans', s.font === 'sans');
      poner('a11y-font-serif', s.font === 'serif');
      poner('a11y-cursor-grande', s.cursor === 'grande');
      poner('a11y-cursor-extragrande', s.cursor === 'extragrande');

      // Filtros de color (igual que applyFilters() de app.js)
      var filtros = [];
      if (s.colorBlind && s.colorBlind !== 'none') {
        if (document.body) { asegurarFiltrosDaltonismo(); filtros.push('url(#cb-' + s.colorBlind + ')'); }
      }
      if (s.contrasteAlto) filtros.push('contrast(1.3)');
      if (s.saturacion) filtros.push('saturate(1.65)');
      html.style.filter = filtros.join(' ');
    }

    S3D.A11Y = s;
    if (typeof aplicarMovimiento === 'function') aplicarMovimiento();
    if (typeof S3D.Pasos !== 'undefined' && S3D.Pasos) S3D.Pasos.alDia();
    if (typeof aplicarMira === 'function') aplicarMira();
    if (S3D.DOM && S3D.DOM.leer) {
      S3D.DOM.leer.hidden = !s.audio || !('speechSynthesis' in window);
      if (S3D.DOM.lectorCtrl) S3D.DOM.lectorCtrl.hidden = S3D.DOM.leer.hidden;
    }
    if (!s.audio && typeof S3D.Voz !== 'undefined' && S3D.Voz) S3D.Voz.detener();
    return s;
  }

  S3D.A11Y = aplicarA11y();

  // Tipografía para los textos dibujados en 3D (placas, miniaturas)
  var FUENTES = (function () {
    if (S3D.A11Y.font === 'opendyslexic') return { serif: '"OpenDyslexic", "Atkinson Hyperlegible", Verdana, Tahoma, sans-serif', sans: '"OpenDyslexic", "Atkinson Hyperlegible", Verdana, Tahoma, sans-serif' };   // perfil Dislexia: también las placas y miniaturas
    if (S3D.A11Y.font === 'sans') return { serif: 'Arial, Helvetica, sans-serif', sans: 'Arial, Helvetica, sans-serif' };
    if (S3D.A11Y.font === 'serif') return { serif: 'Georgia, "Times New Roman", serif', sans: 'Georgia, "Times New Roman", serif' };
    return { serif: '"Fraunces", Georgia, serif', sans: '"Inter", "Segoe UI", sans-serif' };
  })(); S3D.FUENTES = FUENTES;

  /* Modo de color, igual que en tu sitio:
       - Si la página ya trae <html data-mode="digital">, se respeta.
       - ?modo=digital o ?modo=analogico en la URL lo fuerza.
       - Si tu sitio guardó el modo en localStorage, se intenta leer.
     Sin nada de lo anterior se usa el modo analógico (sepia). */
  S3D.MODO = (function () {
    var html = document.documentElement;
    var modo = html.getAttribute('data-mode');
    var enUrl = (window.location.search.match(/[?&]modo=([a-z]+)/i) || [])[1];
    if (enUrl) modo = /dig/i.test(enUrl) ? 'digital' : 'analogico';
    if (!modo) {
      try {
        [CLAVE_MODO, 'museo-modo', 'data-mode', 'mode', 'modo'].some(function (k) {
          var v = localStorage.getItem(k);
          if (v) { modo = /dig|dark|oscuro|noche/i.test(v) ? 'digital' : 'analogico'; return true; }
          return false;
        });
      } catch (e) {}
    }
    html.setAttribute('data-mode', modo === 'digital' ? 'digital' : 'antiguo');   // mismos valores que app.js
    return modo === 'digital' ? 'digital' : 'analogico';
  })();

  window.addEventListener('storage', function (e) {
    if (e.key === CLAVE_A11Y) aplicarA11y();
    if (e.key === CLAVE_MODO) {
      document.documentElement.setAttribute('data-mode', e.newValue === 'digital' ? 'digital' : 'antiguo');
    }
  });
  window.addEventListener('DOMContentLoaded', aplicarA11y);   // para los filtros de daltonismo (necesitan <body>)

  // Al volver a esta página con "Atrás" el navegador la restaura de memoria
  // (sin recargar): se releen los ajustes por si cambiaron en otra página.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    aplicarA11y();
    try {
      var m = localStorage.getItem(CLAVE_MODO);
      if (m) document.documentElement.setAttribute('data-mode', m === 'digital' ? 'digital' : 'antiguo');
    } catch (x) {}
  });

  var OSCURO_A11Y = document.documentElement.classList.contains('a11y-dark');
  /* colores de las placas y cédulas según el modo (se recalculan si cambias de modo sin recargar) */
  function hacerPaleta() {
  var PALETA = S3D.MODO === 'digital' ? {
    placaDe: '#0d1526', placaA: '#060a14', placaBorde: 'rgba(56, 230, 212, 0.55)', placaBorde2: 'rgba(56, 230, 212, 0.22)',
    titulo: '#e9f1f8', pie: '#7e93aa', accion: '#38e6d4',
    vacio: '#0a1120', acento: '#38e6d4', claro: '#e9f1f8', circulo: 'rgba(6, 10, 20, 0.62)', insignia: 'rgba(6, 10, 20, 0.8)'
  } : {
    placaDe: '#f4ead0', placaA: '#e3d3a8', placaBorde: 'rgba(74, 56, 35, 0.55)', placaBorde2: 'rgba(74, 56, 35, 0.25)',
    titulo: '#2c2013', pie: '#6b5539', accion: '#a9762f',
    vacio: '#2c2013', acento: '#c9932f', claro: '#f4ead0', circulo: 'rgba(44, 32, 19, 0.62)', insignia: 'rgba(44, 32, 19, 0.82)'
  };
  if (OSCURO_A11Y) {
    PALETA.placaDe = '#121417'; PALETA.placaA = '#08090b';
    PALETA.placaBorde = 'rgba(255, 255, 255, 0.3)'; PALETA.placaBorde2 = 'rgba(255, 255, 255, 0.14)';
    PALETA.titulo = '#f4f2ee'; PALETA.pie = '#a6a196';
  }
  return PALETA;
  }
  S3D.PALETA = hacerPaleta();

  var ESTA_TACTIL = window.matchMedia && window.matchMedia('(pointer: coarse)').matches; S3D.ESTA_TACTIL = ESTA_TACTIL;
  if (ESTA_TACTIL) document.documentElement.classList.add('mm-tactil');
});
