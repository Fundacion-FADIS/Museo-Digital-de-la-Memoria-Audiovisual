/* interfaz/diseno-del-index.js — diseño del index dentro de la sala 3D
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 29188–29936).
   Es un bloque independiente: no comparte variables con los demás archivos. */
/* ======================================================================
   DISEÑO DEL INDEX EN LA SALA 3D
   El mismo lenguaje de la portada (index.html) y de salas.html:
   cine de archivo, película perforada, luz de proyector y las fechas
   especiales del valle. Todo es "capa de diseño": no cambia lo que hace
   la sala, solo cómo se ve y cómo se mueve.
   · Encabezado: botón dorado con brillo, perforaciones y orilla que arde;
     el logo es un carrete que gira mientras caminas; una línea bajo el
     encabezado se llena con las obras que vas conociendo.
   · Cambio Antiguo/Digital: un iris que se abre desde el interruptor
     (con el "clac" del proyector si lo encendiste en el index) y la sala
     vuelve a cargarse con el tren.
   · Portada de la sala: el nombre entra palabra por palabra dentro de su
     marco de intertítulo, parpadea como proyección, polvo de proyector y
     el botón principal con el brillo del index.
   · Fechas especiales (Día de Muertos, posadas, fiestas de Tecámac y
     Temascalapa): boleto, papel picado y aviso, como en el index.
     Se prueban con ?temporada=muertos | posadas  o  ?fiesta=CLAVE.
   · Ícono de la pestaña según el modo y la temporada; mensaje en la
     pestaña cuando te vas a otra.
   Respeta "Menos movimiento", los niveles de animación y "Quitar adornos".
   ====================================================================== */
SalaPartes.parte('interfaz/diseno-del-index', function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var punteroFino = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var movilV = Math.min(screen.width, screen.height) < 700;
  function nivel() {
    if (html.classList.contains('a11y-anim-nada') || html.getAttribute('data-animaciones') === 'nada') return 0;
    if (html.classList.contains('a11y-anim-pocas') || html.getAttribute('data-animaciones') === 'pocas') return 1;
    if (html.classList.contains('a11y-anim-media')) return 2;
    if (reduce && reduce.matches && !html.classList.contains('a11y-anim-max')) return 1;
    return 3;
  }
  function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }
  function esc2(t) { return String(t).replace(/[&<>"]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]; }); }
  function sesion(k, v) { try { if (v == null) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function rafUna(fn) { var p = false; return function () { if (p) return; p = true; requestAnimationFrame(function () { p = false; fn(); }); }; }
  function digital() { return html.getAttribute('data-mode') === 'digital'; }
  function aviso(texto) {
    var t = document.createElement('div');
    t.className = 'pp-secreto-aviso'; t.setAttribute('role', 'status');
    t.textContent = texto;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-visible'); });
    setTimeout(function () { t.classList.remove('is-visible'); setTimeout(function () { t.remove(); }, 500); }, 4200);
  }

  var ENFOQUE = ['tecamac', 'temascalapa'];
  /* celebraciones que se comparten en toda la región (las mismas de index.html) */
  var FIESTAS = [
    { n: 'Año Nuevo', l: 'Todo México', d: 'El valle despide el año viejo y recibe el nuevo en familia.', mun: '', m: 1, dd: 1 },
    { n: 'Día de Reyes', l: 'Todo México', d: 'Rosca, juguetes y reuniones familiares que se comparten en cada pueblo.', mun: '', m: 1, dd: 6 },
    { n: 'Día Internacional de la Mujer', l: 'Celebración internacional', d: 'Memoria y reconocimiento de las mujeres que sostienen la vida de las comunidades.', mun: '', m: 3, dd: 8 },
    { n: 'Día de la Agricultura Nacional', l: 'Todo México', d: 'Homenaje al trabajo del campo: la raíz agrícola y pulquera del valle.', mun: '', m: 7, dd: 2 },
    { n: 'Día del Cine Mexicano', l: 'Todo México', d: 'La fecha que da sentido a este museo: la memoria contada en imágenes.', mun: '', m: 8, dd: 15 },
    { n: 'Día de la Independencia', l: 'Todo México', d: 'El Grito y el desfile reúnen a cada pueblo en su plaza.', mun: '', m: 9, dd: 15, m2: 9, d2: 16 },
    { n: 'Día del Gestor Cultural', l: 'Todo México', d: 'Reconoce a quienes organizan y sostienen la vida cultural de las comunidades.', mun: '', m: 10, dd: 22 },
    { n: 'Día de Muertos', l: 'Todo México', d: 'Ofrendas, cempasúchil y visitas al panteón para recordar a quienes se fueron.', mun: '', m: 11, dd: 1, m2: 11, d2: 2 },
    { n: 'Día Internacional del Patrimonio Mundial', l: 'Celebración internacional', d: 'Una invitación a cuidar el patrimonio, como la Zona Arqueológica de Teotihuacán.', mun: '', m: 11, dd: 16 },
    { n: 'Día de la Revolución Mexicana', l: 'Todo México', d: 'Desfiles y memoria de la lucha por la tierra.', mun: '', m: 11, dd: 20 },
    { n: 'Día de la Virgen de Guadalupe', l: 'Todo México', d: 'Peregrinaciones, mañanitas y danzas en las parroquias del valle.', mun: '', m: 12, dd: 12 },
    { n: 'Navidad', l: 'Todo México', d: 'Posadas, nacimientos y cena en familia para cerrar el año.', mun: '', m: 12, dd: 25 }
  ].filter(function (f) { return !ENFOQUE.length || !f.mun || f.mun.split(' ').some(function (m) { return ENFOQUE.indexOf(m) > -1; }); });

  /* los mismos temas de la portada: colores, papel picado, partículas y escena */
  var TEMAS = [
    { k: 'anionuevo', re: /a[ñn]o nuevo/i, icono: 'cohete', motivos: ['estrella', 'cohete', 'rombo', 'estrella'], part: 'chispas', escena: 'castillo', col: ['#d4a72c', '#b8325a', '#3b4f8a'], fin: 'Feliz año desde el valle' },
    { k: 'reyes', re: /reyes/i, icono: 'corona', motivos: ['corona', 'estrella', 'rombo'], part: 'chispas', escena: 'campanas', col: ['#d4a72c', '#6a3d8f', '#b8325a'], fin: 'Que los Reyes sigan llegando' },
    { k: 'mujer', re: /mujer/i, icono: 'flor', motivos: ['flor', 'estrella', 'flor', 'rombo'], part: 'petalos', escena: 'velas', col: ['#7b3f8f', '#c0436e', '#d4a72c'], fin: 'Que su memoria siga viva' },
    { k: 'agricultura', re: /agricultura/i, icono: 'maguey', motivos: ['maguey', 'semilla', 'flor', 'maguey'], part: 'semillas', escena: 'magueyes', col: ['#5d8a45', '#a0522d', '#e9b949'], fin: 'Que la tierra siga dando' },
    { k: 'cine', re: /cine/i, icono: 'mascara', motivos: ['estrella', 'mascara', 'rombo', 'estrella'], part: 'confeti', escena: 'mascaras', col: ['#c9932f', '#8a2b2b', '#2f2f3a'], fin: 'Que siga la función' },
    { k: 'independencia', re: /independencia/i, base: 'patrias', part: 'confeti' },
    { k: 'gestor', re: /gestor/i, icono: 'mascara', motivos: ['mascara', 'flor', 'rombo', 'estrella'], part: 'confeti', escena: 'mascaras', col: ['#c0436e', '#2f9c95', '#e9b949'], fin: 'Que la cultura siga en movimiento' },
    { k: 'muertos', re: /muertos/i, base: 'muertos' },
    { k: 'patrimonio', re: /patrimonio/i, icono: 'sol', motivos: ['piramide', 'sol', 'rombo', 'piramide'], part: 'luz', escena: 'campanas', col: ['#b8732f', '#3e8fb0', '#e9b949'], fin: 'Que el patrimonio siga en pie' },
    { k: 'revolucion', re: /revoluci/i, icono: 'estrella', motivos: ['estrella', 'rombo', 'campana', 'estrella'], part: 'confeti', escena: 'campanas', col: ['#1f7a3f', '#b8325a', '#d4a72c'], fin: 'Tierra y memoria para todos' },
    { k: 'guadalupe', re: /guadalupe/i, icono: 'flor', motivos: ['flor', 'estrella', 'vela', 'flor'], part: 'petalos', escena: 'velas', col: ['#2f6f5e', '#c0436e', '#d4a72c'], fin: 'Que lleguen las mañanitas' },
    { k: 'navidad', re: /navidad/i, base: 'posadas', part: 'chispas' },
    { k: 'celebracion', re: /./, icono: 'campana', motivos: ['campana', 'flor', 'cohete', 'rombo'], part: 'confeti', escena: 'campanas', col: ['#c9932f', '#c0436e', '#3f8a57'], fin: 'Que siga la celebración' }
  ];
  var EXTRA = { muertos: { part: null, escena: 'velas' }, posadas: { part: 'chispas', escena: 'faroles' }, patrias: { part: 'confeti', escena: 'campanas' } };
  function temaDe(nombre) { for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].re.test(nombre)) return TEMAS[i]; return TEMAS[TEMAS.length - 1]; }
  function sinAcentos(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }
  function pascua(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }
  function rangoDe(f, y) {
    if (f.santa) { var p = pascua(y), r = new Date(p); r.setDate(p.getDate() - 7); return [r, p]; }
    return [new Date(y, f.m - 1, f.dd), new Date(y, (f.m2 || f.m) - 1, f.d2 || f.dd)];
  }
  var TEMPORADA = (function () {
    var q = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1];
    if (q) return /^(muertos|posadas|patrias|fiesta)$/.test(q) ? q : '';   /* solo las temporadas de las celebraciones nuevas */
    var d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
    if ((m === 10 && dia >= 28) || (m === 11 && dia <= 2)) return 'muertos';
    if ((m === 12 && dia >= 12) || (m === 1 && dia <= 6)) return 'posadas';
    if (m === 9) return 'patrias';
    return '';
  })();
  var FIESTA = (function () {
    /* si en el link pediste una temporada (?temporada=posadas, …), esa manda: la fiesta del día no la tapa */
    var qt = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1];
    if (qt && qt !== 'fiesta') return null;
    var q = ((location.search.match(/[?&]fiesta=([a-z0-9-]+)/i) || [])[1] || '').toLowerCase();
    var forzar = q === 'hoy' || /[?&]temporada=fiesta/.test(location.search), hoy = null;
    if (q && q !== 'hoy') FIESTAS.forEach(function (f) { if (!hoy && (temaDe(f.n).k === q || sinAcentos(f.n).indexOf(sinAcentos(q)) > -1)) hoy = f; });
    var h = new Date(); h.setHours(0, 0, 0, 0);
    if (!hoy) FIESTAS.forEach(function (f) {              /* fechas fijas y Semana Santa: hoy cae dentro */
      if (hoy || f.vago) return;
      var y = h.getFullYear(), r = rangoDe(f, y);
      if (r[1] < h) r = rangoDe(f, y + 1);
      if (r[0] <= h && h <= r[1]) hoy = f;
    });
    if (!hoy) FIESTAS.forEach(function (f) {              /* fechas aproximadas: solo si duran dos semanas o menos */
      if (hoy || !f.vago) return;
      var r = rangoDe(f, h.getFullYear());
      if ((r[1] - r[0]) / 864e5 <= 15 && r[0] <= h && h <= r[1]) hoy = f;
    });
    if (!hoy && forzar) hoy = FIESTAS[0];
    return hoy ? { nombre: hoy.n, lugar: hoy.l, desc: hoy.d, tema: temaDe(hoy.n) } : null;
  })();
  window.FOCINE_FIESTA = FIESTA;          /* la sala 3D adorna sus secciones con la fiesta del día */

  /* --- dibujos (un solo color: el CSS les da el tono de la temporada) --- */
  function estrellaPts(cx, cy, n, R, r) {
    var p = [];
    for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; p.push((cx + Math.cos(a) * d).toFixed(1) + ' ' + (cy + Math.sin(a) * d).toFixed(1)); }
    return 'M' + p.join('L') + 'Z';
  }
  var ICONO = {
    flor: '<circle cx="12" cy="12" r="3.2"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (12 + Math.cos(r) * 6.2).toFixed(1) + '" cy="' + (12 + Math.sin(r) * 6.2).toFixed(1) + '" r="3"/>'; }).join(''),
    estrella: '<path d="' + estrellaPts(12, 12.6, 7, 11, 4.4) + '"/>',
    sol: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.5v3.6M12 18.9v3.6M1.5 12h3.6M18.9 12h3.6M4.6 4.6l2.5 2.5M16.9 16.9l2.5 2.5M4.6 19.4l2.5-2.5M16.9 7.1l2.5-2.5" stroke="#000" stroke-width="2" stroke-linecap="round"/>',
    picado: '<path fill-rule="evenodd" d="M4 3h16v13l-2 3.5-2-3.5-2 3.5-2-3.5-2 3.5-2-3.5-2 3.5L4 16zM12 6.5l3 3.5-3 3.5-3-3.5z"/>',
    vela: '<path d="M10 11h4v10h-4z"/><path d="M12 3c2.2 2.6 2.2 5 0 6.6-2.2-1.6-2.2-4 0-6.6z"/><path d="M7 21.5h10V23H7z"/>',
    pan: '<path d="M12 3l8.5 9L12 21 3.5 12z"/>',
    cruz: '<path d="M10.5 2h3v6h6v3h-6v11h-3V11h-6V8h6z"/>',
    campana: '<path d="M12 2.5c.8 0 1.4.6 1.4 1.4v.6a6 6 0 014.6 5.8V15l2 3H4l2-3v-4.7a6 6 0 014.6-5.8v-.6c0-.8.6-1.4 1.4-1.4z"/><circle cx="12" cy="20.3" r="2"/>',
    corona: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    gota: '<path d="M12 2.5C8 8 5.5 11.4 5.5 14.8a6.5 6.5 0 0013 0C18.5 11.4 16 8 12 2.5z"/>',
    castillo: '<path d="M11 6h2v16h-2z"/><circle cx="12" cy="6" r="3.5"/><path d="M5 14h14v2H5z"/><circle cx="5" cy="15" r="2.6"/><circle cx="19" cy="15" r="2.6"/>',
    paloma: '<path d="M3 13c3-1 5-4 6-8 2 2 3 4 3 7 2-1 5-1 9 1-2 1-3 3-5 4-3 2-8 2-11 0l-3 1z"/>',
    jarro: '<path d="M7 4h10l-1 3c2 1 3 3 3 6 0 4-3 7-7 7s-7-3-7-7c0-3 1-5 3-6z"/>',
    tuna: '<ellipse cx="12" cy="13.5" rx="6" ry="7.5"/><path d="M10 2.5h4l-1 3.5h-2z"/>',
    burro: '<path d="M4 12c0-1.7 1.3-2.5 3-2.5h8c1.3 0 2-.8 2.4-2.2l.6-2.3L17 1.5h1.2l.5 3.4 1-3.4h1.1l-.7 4.1c1.4.4 2.4 1.4 2.4 2.8 0 1.2-.9 1.8-2 1.8l-1.2 2.3v8.3h-1.8v-6.5h-.6l-1.6 6.5h-1.8l.8-6.6H8l-1 6.6H5.2l.6-6.8C4.6 13.4 4 12.9 4 12z"/>',
    arcos: '<path fill-rule="evenodd" d="M1 4h22v3H1zM2 7h20v15h-6v-6a4 4 0 00-8 0v6H2z"/>',
    mascara: '<path d="M3 4h8v7a4 4 0 01-8 0zM13 8h8v7a4 4 0 01-8 0z"/>',
    maguey: '<path d="M12 22c-.5-6-2.5-11-7-15 2 5 3.5 10 3.5 15zM12 22c.5-6 2.5-11 7-15-2 5-3.5 10-3.5 15zM11 22l-.6-17h3.2L13 22z"/>',
    semilla: '<ellipse cx="12" cy="12" rx="4.6" ry="7.2"/>',
    nopal: '<ellipse cx="12" cy="15.5" rx="5" ry="6.5"/><ellipse cx="7" cy="6.8" rx="3" ry="4"/><ellipse cx="17" cy="6.8" rx="3" ry="4"/>',
    herradura: '<path fill-rule="evenodd" d="M5 3h4v9a3 3 0 006 0V3h4v9a7 7 0 01-14 0z"/>',
    cohete: '<path d="M12 2l3 5v9H9V7z"/><path d="M11.3 16h1.4v6h-1.4z"/>'
  };
  function svgIcono(k, color) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + (color || '#000') + '">' + (ICONO[k] || ICONO.picado) + '</svg>'; }
  var RECORTE = {
    calavera: '<path d="M30 15c-8.5 0-14 5.6-14 13 0 4.6 2.2 7.8 5.4 9.4V44h17.2v-6.6c3.2-1.6 5.4-4.8 5.4-9.4 0-7.4-5.5-13-14-13z" fill="#000"/>' +
      '<circle cx="24.6" cy="28" r="3.7" fill="#fff"/><circle cx="35.4" cy="28" r="3.7" fill="#fff"/><path d="M30 32.2l-2.2 3.6h4.4z" fill="#fff"/><path d="M26.4 38.4v5.6M30 38.4v5.6M33.6 38.4v5.6" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="30" cy="20" r="2" fill="#fff"/>',
    flor: '<circle cx="30" cy="30" r="4" fill="#000"/>' + [0, 40, 80, 120, 160, 200, 240, 280, 320].map(function (a) { var r = a * Math.PI / 180, x = (30 + Math.cos(r) * 9.5).toFixed(1), y = (30 + Math.sin(r) * 9.5).toFixed(1); return '<ellipse cx="' + x + '" cy="' + y + '" rx="4.6" ry="3" transform="rotate(' + a + ' ' + x + ' ' + y + ')" fill="#000"/>'; }).join(''),
    vela: '<path d="M25.5 30h9v15h-9z" fill="#000"/><path d="M30 15.5c4 4.6 4 9 0 11.6-4-2.6-4-7 0-11.6z" fill="#000"/><path d="M22 47h16" stroke="#000" stroke-width="2.4"/>',
    estrella: '<path d="' + estrellaPts(30, 31, 7, 15, 6.4) + '" fill="#000"/><circle cx="30" cy="31" r="3" fill="#fff"/>',
    sol: '<circle cx="30" cy="30" r="7" fill="#000"/><path d="M30 14v6M30 40v6M14 30h6M40 30h6M18.7 18.7l4.2 4.2M37.1 37.1l4.2 4.2M18.7 41.3l4.2-4.2M37.1 22.9l4.2-4.2" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>',
    rombo: '<path d="M30 16l11 15-11 15-11-15z" fill="#000"/><path d="M30 24l5 7-5 7-5-7z" fill="#fff"/>',
    maguey: '<path d="M30 45c-1-8-5-14-12-18 3 6 5 12 5 18zM30 45c1-8 5-14 12-18-3 6-5 12-5 18zM28.4 45l-.9-25h5l-.9 25z" fill="#000"/>'
  };
  var gid = 0;
  function guirnalda(motivos) {
    var n = movilV ? 7 : 13, h = '';
    for (var i = 0; i < n; i++) {
      var k = motivos[i % motivos.length], id = 'spG' + (gid++);
      if (!RECORTE[k] && ICONO[k]) RECORTE[k] = '<g transform="translate(14 12) scale(1.33)" fill="#000">' + ICONO[k] + '</g>';
      h += '<li style="--pp-b:' + i + '"><svg viewBox="0 0 60 72" aria-hidden="true"><defs><mask id="' + id + '">' +
        '<path d="M0 0H60V60q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0Z" fill="#fff"/>' + (RECORTE[k] || RECORTE.rombo) +
        '<path d="M6 53h4M14 53h4M22 53h4M30 53h4M38 53h4M46 53h4" stroke="#000" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="#000"/><circle cx="52" cy="8" r="1.6" fill="#000"/></mask></defs>' +
        '<rect width="60" height="72" mask="url(#' + id + ')" class="pp-t' + (i % 3) + '"/></svg></li>';
    }
    var g = document.createElement('div');
    g.className = 'pp-guirnalda pp-guirnalda--hero'; g.setAttribute('aria-hidden', 'true');
    g.innerHTML = '<ul>' + h + '</ul>';
    return g;
  }
  function diasHasta(m, d, sig) { var h = new Date(); h.setHours(0, 0, 0, 0); return Math.round((new Date(h.getFullYear() + (sig ? 1 : 0), m - 1, d) - h) / 864e5); }
  function faltan(n) { return n === 1 ? 'Falta 1 día' : 'Faltan ' + n + ' días'; }
  var TEMPO = {
    muertos: {
      titulo: 'Día de Muertos', icono: 'flor', motivos: ['calavera', 'flor', 'vela', 'flor'], fin: 'Y la memoria nunca muere',
      cuenta: function () {
        var d = diasHasta(11, 1), m = new Date().getMonth() + 1;
        if (m === 1 || d < -2) d = diasHasta(11, 1, m > 11);
        if (d > 0 && d <= 45) return faltan(d) + ' · 1 y 2 de noviembre';
        if (d === 0) return 'Hoy, 1 de noviembre: Todos Santos';
        if (d === -1) return 'Hoy, 2 de noviembre: Fieles Difuntos';
        return 'Del 28 de octubre al 2 de noviembre';
      }
    },
    posadas: {
      titulo: 'Fiestas decembrinas', icono: 'estrella', motivos: ['estrella', 'vela', 'estrella', 'flor'], fin: 'Felices fiestas desde el valle',
      cuenta: function () {
        var hoy = new Date(), m = hoy.getMonth() + 1, d = hoy.getDate();
        if (m === 12 && d < 25) return faltan(25 - d) + ' para Navidad';
        if (m === 12 && d === 25) return 'Hoy es Navidad';
        if (m === 12 && d > 25) return faltan(32 - d) + ' para Año Nuevo';
        if (m === 1 && d < 6) return faltan(6 - d) + ' para el Día de Reyes';
        if (m === 1 && d === 6) return 'Hoy es Día de Reyes';
        if (m === 12) return 'Felices fiestas desde el valle';
        return 'Del 12 de diciembre al 6 de enero';
      }
    },
    patrias: {
      titulo: 'Fiestas patrias', icono: 'campana', motivos: ['campana', 'estrella', 'rombo', 'sol'], fin: '¡Viva México!',
      cuenta: function () { var d = diasHasta(9, 15); return d > 0 && d <= 30 ? faltan(d) + ' para el Grito · 15 de septiembre' : d === 0 ? 'Hoy es la noche del Grito' : d === -1 ? 'Hoy, 16 de septiembre' : 'Septiembre, mes patrio'; }
    },
    equinoccio: {
      titulo: 'Equinoccio de primavera', icono: 'sol', motivos: ['sol', 'rombo', 'sol', 'rombo'], fin: 'Y vuelve a salir el sol',
      cuenta: function () { var d = diasHasta(3, 21); return d > 0 && d <= 30 ? faltan(d) + ' · 21 de marzo' : d === 0 ? 'Hoy llega la primavera' : 'Alrededor del 21 de marzo'; }
    },
    fiesta: {
      titulo: FIESTA ? FIESTA.nombre : 'Día de fiesta', icono: FIESTA && FIESTA.tema.icono ? FIESTA.tema.icono : 'picado',
      motivos: FIESTA && FIESTA.tema.motivos ? FIESTA.tema.motivos : ['rombo', 'flor', 'sol', 'maguey'], fin: FIESTA && FIESTA.tema.fin ? FIESTA.tema.fin : 'Que siga la fiesta',
      cuenta: function () { return FIESTA ? (FIESTA.lugar || 'En el valle') : 'En el valle'; }
    }
  };


  /* ---------------------------- estilos ---------------------------- */
  function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }

  /* ---------------------------- encabezado ---------------------------- */
  function encabezado() {
    var cab = document.querySelector('.site-header'); if (!cab) return;
    /* línea de avance: obras conocidas de esta sala */
    var barra = document.createElement('span'); barra.className = 'sp-avance'; barra.setAttribute('aria-hidden', 'true'); barra.innerHTML = '<i></i>';
    cab.appendChild(barra);
    var relleno = barra.firstChild, ultimo = '';
    function leerAvance() {
      /* se lee el porcentaje de la barra de la sala (antes buscaba un texto «14 de 17» que ya no existe) */
      var c = document.querySelector('.mm-barra__cuenta, .mm-vistas-n'), txt = c ? (c.textContent || '') : '';
      var mp = txt.match(/(\d+(?:[.,]\d+)?)\s*%/), m = txt.match(/(\d+)\s*(?:de|\/)\s*(\d+)/), f;
      if (mp) f = Math.min(1, parseFloat(mp[1].replace(',', '.')) / 100);
      else if (m) f = +m[2] ? Math.min(1, +m[1] / +m[2]) : 0;
      else return;
      var k = f.toFixed(3);
      if (k !== ultimo) { ultimo = k; relleno.style.transform = 'scaleX(' + k + ')'; }
    }
    setInterval(leerAvance, 700); leerAvance();

    /* el logo: carrete que gira mientras caminas */
    var marca = cab.querySelector('.brand-mark');
    if (marca) {
      marca.classList.add('pp-carrete-logo');
      var giro = 0, ant = null;
      setInterval(function () {
        if (nivel() < 2 || document.hidden) return;
        var j = document.getElementById('player'), p = j && j.object3D && j.object3D.position;
        if (!p) return;
        if (ant) {
          var d = Math.hypot(p.x - ant[0], p.z - ant[1]);
          if (d > 0.01 && d < 6) { giro = (giro + d * 24) % 360; marca.style.setProperty('--pp-giro', giro.toFixed(1) + 'deg'); }
        }
        ant = [p.x, p.z];
      }, 120);
    }

    /* botones dorados que se acercan al puntero */
    if (punteroFino) {
      var SEL = '.site-header .cta-btn, .mm-portada__btn.is-principal', actual = null, ev = null;
      var mover = rafUna(function () {
        if (!actual || !ev || nivel() < 3) return;
        var r = actual.getBoundingClientRect();
        actual.style.setProperty('--pp-bx', ((ev.clientX - (r.left + r.width / 2)) * 0.16).toFixed(1) + 'px');
        actual.style.setProperty('--pp-by', ((ev.clientY - (r.top + r.height / 2)) * 0.28).toFixed(1) + 'px');
      });
      var soltar = function () { if (actual) { actual.style.setProperty('--pp-bx', '0px'); actual.style.setProperty('--pp-by', '0px'); } };
      document.addEventListener('pointermove', function (e) {
        if (document.pointerLockElement) return;
        var b = e.target.closest ? e.target.closest(SEL) : null;
        if (b !== actual) { soltar(); actual = b; }
        ev = e; if (actual) mover();
      }, { passive: true });
    }
  }

  /* ---------------- cambio de modo: iris + "clac" + vuelve a cargar con el tren ---------------- */
  function cambioDeModo() {
    var sw = document.getElementById('modeSwitch') || document.querySelector('.site-header .mode-switch'); if (!sw) return;
    var pasar = false, ocupado = false, ctx = null;
    function clac() {
      var on = false; try { on = localStorage.getItem('focine-sonido-portada') === 'si'; } catch (x) {}
      if (!on || html.classList.contains('a11y-silencio')) return;
      try {
        var FAu = window.FocineAudio;
        if (FAu && FAu.contexto()) {
          /* el motor compartido (ya no se abre un segundo motor que podía cortar al de la sala) */
          ctx = FAu.contexto(); FAu.desbloquear();
          [[0.05, 1800, 0.9, 0.5, 0], [0.08, 700, 1.2, 0.35, 0.06]].forEach(function (p) {
            if (!FAu.cupo('ui', p[0] + p[4])) return;
            var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = FAu.golpe(p[0]); f.type = 'bandpass'; f.frequency.value = p[1]; f.Q.value = p[2]; g.gain.value = p[3];
            s.connect(f); f.connect(g); g.connect(FAu.canal('ui')); FAu.alTerminar(s, [f, g]); s.start(ctx.currentTime + p[4]);
          });
          return;
        }
        if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); }
        if (ctx.state === 'suspended') ctx.resume();
        [[0.05, 1800, 0.9, 0.5, 0], [0.08, 700, 1.2, 0.35, 0.06]].forEach(function (p) {
          var n = Math.floor(ctx.sampleRate * p[0]), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
          var ent = Math.max(1, Math.round(ctx.sampleRate * 0.002));        /* entra en 2 ms: sin golpe seco */
          for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * Math.min(1, i / ent);
          var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
          s.buffer = b; f.type = 'bandpass'; f.frequency.value = p[1]; f.Q.value = p[2]; g.gain.value = p[3];
          if (!ctx.__seguro) { try { var lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15; var mg = ctx.createGain(); mg.gain.value = 0.8; lim.connect(mg); mg.connect(ctx.destination); ctx.__seguro = lim; } catch (x) { ctx.__seguro = ctx.destination; } }
          s.connect(f); f.connect(g); g.connect(ctx.__seguro); s.start(ctx.currentTime + p[4]);
        });
      } catch (x) {}
    }
    if (/[?&]debug=1\b/.test(location.search)) (window.SONOTECA = window.SONOTECA || []).push({ id: 'modo-clac', grupo: 'Cambio de modo (diseno-del-index.js)', nombre: '«Clac» al cambiar de Antiguo a Digital', tocar: function () {
      var antes = null; try { antes = localStorage.getItem('focine-sonido-portada'); localStorage.setItem('focine-sonido-portada', 'si'); } catch (x) {}
      clac(); try { if (antes == null) localStorage.removeItem('focine-sonido-portada'); else localStorage.setItem('focine-sonido-portada', antes); } catch (x) {} } });
    var vivo = document.createElement('p');
    vivo.setAttribute('aria-live', 'polite'); vivo.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
    document.body.appendChild(vivo);
    new MutationObserver(function () { vivo.textContent = digital() ? 'Modo Digital activado' : 'Modo Antiguo activado'; }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    /* se escucha en "window" (antes que el encabezado de la sala): primero el iris, luego el cambio */
    window.addEventListener('click', function (e) {
      if (!e.target.closest || e.target.closest('#modeSwitch, .mode-switch') !== sw) return;
      if (pasar) { pasar = false; return; }
      if (ocupado) { e.stopImmediatePropagation(); e.preventDefault(); return; }
      clac();
      if (window.matchMedia && matchMedia('(pointer: coarse)').matches && navigator.vibrate) { try { navigator.vibrate(14); } catch (x) {} }
      if (nivel() < 2 || sinAdornos()) return;          /* sin animación: cambia directo */
      e.stopImmediatePropagation(); e.preventDefault();
      ocupado = true;
      var r = sw.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      /* igual que en el index: la página (y la sala) en el modo nuevo se abre en círculo desde el interruptor */
      /* el cambio se hace al instante: mientras dura el iris el navegador no dibuja cuadros nuevos,
         así que NO se espera ningún cuadro aquí (antes eso dejaba la pantalla trabada unos segundos).
         La vista nueva del iris es "en vivo": la sala 3D se ve ya con los colores nuevos al abrirse. */
      /* IRIS COMO EN EL INDEX, hecho a mano (no depende de la "View Transition" del navegador,
         que con la sala 3D en marcha se saltaba y el cambio se veía plano):
         1) se toma una "foto" de lo que se ve: el último cuadro de la sala 3D y una copia congelada
            (con los colores de ahora) del encabezado, la barra, el mapa y los botones, puesta
            exactamente encima de cada original;
         2) la página cambia de modo por debajo;
         3) a todas esas copias se les abre el mismo hueco circular desde el interruptor. */
      var PROPS = ['color', 'background-color', 'background-image', 'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
        'outline-color', 'box-shadow', 'text-shadow', 'fill', 'stroke', 'opacity', 'filter', 'backdrop-filter', 'display', 'visibility', 'transform',
        '-webkit-text-fill-color', 'font-family', 'font-weight', 'letter-spacing', 'text-transform'];
      var NO_COPIAR = /(^|\s)(mm-portada|mm-overlay|mm-ind|pp-modo-foto|pp-modo-copia|pp-iris|pp-barrido|a11y-voz)(\s|$)/;
      function congelar(orig, copia) {
        var a = [orig].concat(Array.prototype.slice.call(orig.querySelectorAll('*'))), b = [copia].concat(Array.prototype.slice.call(copia.querySelectorAll('*')));
        for (var i = 0; i < a.length && i < b.length; i++) {
          var cs = getComputedStyle(a[i]), st = b[i].style;
          if (!st) continue;
          if (cs.display === 'none') { st.setProperty('display', 'none', 'important'); continue; }
          for (var k = 0; k < PROPS.length; k++) { var v = cs.getPropertyValue(PROPS[k]); if (v) st.setProperty(PROPS[k], v, 'important'); }
          st.setProperty('transition', 'none', 'important'); st.setProperty('animation', 'none', 'important');
          if (a[i].tagName === 'CANVAS' && a[i].width && a[i].height) { try { b[i].getContext('2d').drawImage(a[i], 0, 0); } catch (er) {} }
        }
      }
      function tomarFoto() {
        /* una sola capa a pantalla completa, encima de todo: ahí van la foto de la sala y las copias */
        var capa = document.createElement('div'); capa.className = 'pp-modo-foto'; capa.setAttribute('aria-hidden', 'true');
        try { capa.inert = true; } catch (er) {}
        capa.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;margin:0;padding:0;border:0;z-index:2147482500;pointer-events:none;overflow:hidden;background:none;';
        /* 1. la sala 3D: su último cuadro */
        var esc = document.querySelector('a-scene'), gl = esc && esc.canvas;
        if (gl && esc.renderer && esc.camera) {
          var rc = gl.getBoundingClientRect();
          if (rc.width && rc.height) {
            var foto = document.createElement('canvas'); foto.width = gl.width; foto.height = gl.height;
            try {
              esc.renderer.render(esc.object3D, esc.camera); foto.getContext('2d').drawImage(gl, 0, 0);
              foto.style.cssText = 'position:fixed;margin:0;padding:0;border:0;display:block;left:' + rc.left + 'px;top:' + rc.top + 'px;width:' + rc.width + 'px;height:' + rc.height + 'px;';
              capa.appendChild(foto);
            } catch (er) {}
          }
        }
        /* 2. la interfaz: todo lo visible fuera de la escena 3D, con sus colores de ahora */
        var lista = [];
        (function juntar(padre) {
          Array.prototype.forEach.call(padre.children, function (n) {
            if (n === capa || /^(SCRIPT|STYLE|LINK|TEMPLATE|NOSCRIPT|META|CANVAS)$/.test(n.tagName) || /^A-/.test(n.tagName)) return;
            if (NO_COPIAR.test(typeof n.className === 'string' ? n.className : '')) return;
            if (n.querySelector && n.querySelector('a-scene')) { juntar(n); return; }     /* contenedor de la sala: solo su interfaz */
            var cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || +cs.opacity === 0) return;
            var r = n.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom < 0 || r.top > innerHeight) return;
            lista.push({ n: n, r: r, cs: cs });
          });
        })(document.body);
        lista.sort(function (p, q) { return (parseInt(p.cs.zIndex, 10) || 0) - (parseInt(q.cs.zIndex, 10) || 0); });
        lista.forEach(function (o) {
          var n = o.n, c = n.cloneNode(true), st;
          congelar(n, c);
          c.classList.add('pp-modo-copia');
          st = c.style;
          if (o.cs.position !== 'fixed') {                              /* lo que no está fijo: se clava donde se ve */
            st.setProperty('position', 'fixed', 'important'); st.setProperty('margin', '0', 'important');
            st.setProperty('left', o.r.left + 'px', 'important'); st.setProperty('top', o.r.top + 'px', 'important');
            st.setProperty('right', 'auto', 'important'); st.setProperty('bottom', 'auto', 'important');
            st.setProperty('width', o.r.width + 'px', 'important'); st.setProperty('height', o.r.height + 'px', 'important');
            st.setProperty('box-sizing', 'border-box', 'important'); st.setProperty('transform', 'none', 'important');
          }
          capa.appendChild(c);
        });
        document.body.appendChild(capa);
        return capa;
      }
      function abrirHueco(capa, alTerminar) {
        var t0 = 0, D = 760;
        function mascara(R) {
          var m = 'radial-gradient(circle at ' + x.toFixed(1) + 'px ' + y.toFixed(1) + 'px, transparent ' + R.toFixed(1) + 'px, #000 ' + (R + 1.5).toFixed(1) + 'px)';
          capa.style.setProperty('-webkit-mask-image', m, 'important'); capa.style.setProperty('mask-image', m, 'important');
        }
        function paso(ahora) {
          if (!t0) t0 = ahora;
          var k = Math.min(1, (ahora - t0) / D), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   /* la misma curva que el index */
          mascara(e * radio);
          if (k < 1) requestAnimationFrame(paso); else alTerminar();
        }
        mascara(0); requestAnimationFrame(paso);
      }
      var capa = null, listo = false;
      function quitarCapa() { if (capa && capa.parentNode) capa.parentNode.removeChild(capa); capa = null; }
      function fin() {
        if (listo) return; listo = true; ocupado = false;
        quitarCapa();
        if (window.__ppPausa3D) window.__ppPausa3D(false);
      }
      function cambiar() {
        pasar = true; window.__ppModoSuave = true;
        try { sw.click(); } finally { window.__ppModoSuave = false; }
        if (window.__ppPausa3D) window.__ppPausa3D(true);         /* la sala ya cambió: se queda quieta mientras se abre el círculo */
      }
      var conMascara = window.CSS && CSS.supports && (CSS.supports('mask-image', 'radial-gradient(#000,#000)') || CSS.supports('-webkit-mask-image', 'radial-gradient(#000,#000)'));
      if (conMascara) {
        try { capa = tomarFoto(); } catch (er) { quitarCapa(); }
        cambiar();
        setTimeout(fin, 2600);                                     /* seguro: nada se queda congelado */
        if (capa) abrirHueco(capa, fin); else fin();
      } else {
        /* navegador muy viejo: una cortina con perforaciones de película cruza la pantalla */
        var c = document.createElement('div'); c.className = 'pp-barrido'; c.setAttribute('aria-hidden', 'true');
        document.body.appendChild(c);
        requestAnimationFrame(function () { c.classList.add('is-entra'); });
        setTimeout(function () { cambiar(); c.classList.add('is-sale'); }, 380);
        setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); fin(); }, 900);
      }
    }, true);
  }

  /* ---------------------------- portada de la sala ---------------------------- */
  function portada(p) {
    if (!p || p.__pp) return; p.__pp = true;
    var h = p.querySelector('.mm-portada__nombre');
    /* título palabra por palabra dentro de su marco de intertítulo */
    if (h && !h.querySelector('.pp-palabra')) {
      var i = 0, trozos = h.textContent.split(/(\s+)/), f = document.createDocumentFragment();
      trozos.forEach(function (tr) {
        if (!tr) return;
        if (/^\s+$/.test(tr)) { f.appendChild(document.createTextNode(tr)); return; }
        var s = document.createElement('span'); s.className = 'pp-palabra'; s.style.setProperty('--i', i++); s.textContent = tr; f.appendChild(s);
      });
      h.setAttribute('aria-label', h.textContent);
      h.textContent = ''; h.appendChild(f);
      h.classList.add('pp-titulo');
      var esquina = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M1 29V9a8 8 0 018-8h20" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 29V13a7 7 0 017-7h16" fill="none" stroke="currentColor" stroke-width=".9" opacity=".7"/><path d="M9 9l3.5 3.5L9 16l-3.5-3.5z" fill="currentColor"/></svg>';
      var m = document.createElement('span');
      m.className = 'pp-marco'; m.setAttribute('aria-hidden', 'true');
      m.innerHTML = '<i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><b></b>';
      h.appendChild(m);
      requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('is-listo'); }); });
      if (nivel() >= 2) setTimeout(function () { h.classList.add('pp-proyecta'); setTimeout(function () { h.classList.remove('pp-proyecta'); }, 2600); }, 450 + i * 80);
    }
    /* perforaciones del botón principal */
    var bp = p.querySelector('.mm-portada__btn.is-principal');
    if (bp && !bp.querySelector('.pp-perfo')) { var pf = document.createElement('span'); pf.className = 'pp-perfo'; pf.setAttribute('aria-hidden', 'true'); bp.appendChild(pf); }
    /* polvo de proyector (solo mientras se ve la portada) */
    if (nivel() >= 3 && !sinAdornos()) {
      var cv = document.createElement('canvas'), c = cv.getContext('2d');
      if (c) {
        cv.className = 'pp-polvo'; cv.setAttribute('aria-hidden', 'true');
        p.insertBefore(cv, p.firstChild);
        var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), motas = [], raf = 0, lx = null, ly = null, ultimo = 0;
        var medir = function () { W = p.clientWidth; H = p.clientHeight; cv.width = W * dpr; cv.height = H * dpr; };
        medir(); addEventListener('resize', medir);
        var N = Math.min(movilV ? 30 : 70, Math.round(W / 22));
        for (var k = 0; k < N; k++) motas.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00012 + 0.00004, f: Math.random() * 6.28, a: Math.random() * 0.5 + 0.2 });
        p.addEventListener('pointermove', function (e) { var r = p.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; }, { passive: true });
        var cada = movilV || (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 33 : 0;
        var paso = function (t) {
          raf = 0;
          if (!p.isConnected || !p.classList.contains('is-visible')) { if (p.isConnected) raf = requestAnimationFrame(paso); return; }
          if (document.hidden) { raf = requestAnimationFrame(paso); return; }
          if (cada && t - ultimo < cada) { raf = requestAnimationFrame(paso); return; }
          ultimo = t;
          c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
          var D = digital(), px = lx == null ? W * 0.7 : lx, py = ly == null ? H * 0.3 : ly;
          motas.forEach(function (m) {
            m.y -= m.v * 16; m.x += Math.sin(t / 2400 + m.f) * 0.00012;
            if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
            var x = m.x * W, y = m.y * H, cerca = Math.max(0, 1 - Math.hypot(x - px, y - py) / 380);
            c.globalAlpha = Math.min(1, m.a * (0.35 + cerca * 1.4));
            c.fillStyle = D ? '#7ff3e6' : '#e3b866';
            c.beginPath(); c.arc(x, y, m.r * (D ? 0.8 : 1), 0, 6.29); c.fill();
          });
          c.globalAlpha = 1;
          raf = requestAnimationFrame(paso);
        };
        raf = requestAnimationFrame(paso);
      }
    }
    /* fechas especiales: boleto arriba del número y papel picado arriba */
    var P = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);
    if (P && TEMPO[P]) {
      var T = TEMPO[P], caja = p.querySelector('.mm-portada__caja'), ojo = p.querySelector('.mm-portada__eyebrow');
      if (caja && !caja.querySelector('.pp-boleto')) {
        var b = document.createElement('p');
        b.className = 'pp-boleto';
        b.innerHTML = '<span class="pp-boleto__talon" aria-hidden="true">' + svgIcono(T.icono, 'currentColor') + '</span>' +
          '<span class="pp-boleto__txt"><small>' + (FIESTA ? '¡Hoy hay fiesta en el valle!' : 'Temporada en el valle') + '</small>' +
          '<b>' + esc2(FIESTA ? FIESTA.nombre : T.titulo) + '</b><span>' + esc2(FIESTA ? (FIESTA.lugar || 'En el valle') : T.cuenta()) + '</span>' +
          (FIESTA && FIESTA.desc ? '<em>' + esc2(FIESTA.desc) + '</em>' : '') + '</span>';
        caja.insertBefore(b, ojo || caja.firstChild);
      }
      if (P !== 'equinoccio' && !p.querySelector('.pp-guirnalda')) p.appendChild(guirnalda(T.motivos));
    }
  }

  /* ---------------- fechas especiales en toda la sala ---------------- */
  function temporadas() {
    var P = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);
    if (!P || !TEMPO[P]) return;
    html.classList.add('pp-tempo', 'pp-tempo-' + P);
    var TM = FIESTA ? FIESTA.tema : null;
    if (TM && TM.col) { html.classList.add('pp-tema'); html.style.setProperty('--pp-tf-a', TM.col[0]); html.style.setProperty('--pp-tf-b', TM.col[1]); html.style.setProperty('--pp-tf-c', TM.col[2]); }
    if (FIESTA) {
      var forzar = /[?&](fiesta=|temporada=fiesta)/.test(location.search);
      setTimeout(function () {
        if (!forzar && sesion('focine-fiesta-hoy-sala3d') === FIESTA.nombre) return;
        sesion('focine-fiesta-hoy-sala3d', FIESTA.nombre);
        aviso('¡Hoy es ' + FIESTA.nombre + (FIESTA.lugar ? ', en ' + FIESTA.lugar.replace(/ · /g, ', ') : '') + '!');
        if (nivel() < 2 || sinAdornos()) return;
        var lluvia = document.createElement('div');
        lluvia.className = 'pp-lluvia-picado'; lluvia.setAttribute('aria-hidden', 'true');
        var n = movilV ? 18 : 34, hh = '';
        for (var i2 = 0; i2 < n; i2++) hh += '<i class="pp-t' + (i2 % 3) + '" style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (2.6 + Math.random() * 2.2).toFixed(2) + 's;--r:' + (Math.random() * 0.9).toFixed(2) + 's;--g:' + ((Math.random() - 0.5) * 540).toFixed(0) + 'deg;--v:' + ((Math.random() - 0.5) * 18).toFixed(1) + 'vw"></i>';
        lluvia.innerHTML = hh; document.body.appendChild(lluvia);
        setTimeout(function () { lluvia.remove(); }, 5600);
      }, 3200);
    }
  }

  /* ---------------- pestaña: ícono según modo y temporada; mensaje al irte ---------------- */
  function pestana() {
    var link = document.querySelector('link[rel="icon"]');
    if (!link) { link = document.createElement('link'); link.rel = 'icon'; link.type = 'image/svg+xml'; document.head.appendChild(link); }
    var T = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);
    function svg() {
      var D = digital(), fondo = D ? '#060a14' : '#2c2013', tinta = D ? '#38e6d4' : '#e8c27a', adorno = '';
      if (T === 'muertos') adorno = '<g fill="#f0902a">' + [0, 60, 120, 180, 240, 300].map(function (a) { return '<circle cx="' + (50 + 30 * Math.cos(a * Math.PI / 180)).toFixed(1) + '" cy="' + (50 + 30 * Math.sin(a * Math.PI / 180)).toFixed(1) + '" r="13"/>'; }).join('') + '</g><circle cx="50" cy="50" r="20" fill="#f7b23b"/>';
      else if (T === 'posadas') adorno = '<path d="M50 8l8 26h27l-22 16 8 26-21-16-21 16 8-26-22-16h27z" fill="#c9932f" opacity=".95"/>';
      else if (T === 'fiesta') adorno = '<circle cx="50" cy="50" r="40" fill="none" stroke="' + (FIESTA && FIESTA.tema.col ? FIESTA.tema.col[0] : '#c9932f') + '" stroke-width="7" stroke-dasharray="3 6"/>';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="' + fondo + '"/>' + adorno +
        '<circle cx="50" cy="50" r="' + (T ? 26 : 38) + '" fill="' + fondo + '" stroke="' + tinta + '" stroke-width="3"/>' +
        '<text x="50" y="' + (T ? 61 : 66) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + (T ? 32 : 46) + '" fill="' + tinta + '">F</text></svg>';
    }
    link.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg()));
    var titulo = document.title;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { titulo = document.title; document.title = 'La memoria te espera… · Museo Digital'; }
      else document.title = titulo;
    });
  }


  /* ---------------- ENCABEZADO IDÉNTICO AL INDEX ----------------
     Son las mismas reglas de inicio.css, portada-pro.css y portada-wow.css que dibujan el
     encabezado del index (colores por modo y por hora del valle, logo, interruptor, botón
     dorado, menú), más las mismas letras (assets/css/fuentes.css) y el mismo logotipo. */
  function cabeceraIndex() {
    if (!document.querySelector('link[href$="fuentes.css"]')) {
      var lf = document.createElement('link'); lf.rel = 'stylesheet'; lf.href = 'assets/css/fuentes.css'; document.head.appendChild(lf);
    }
    /* (los estilos del encabezado están en assets/css/sala-3d.css) */
    /* el logotipo de la fundación, como en el index (si no está la imagen, queda la "F") */
    var bm = document.querySelector('.site-header .brand-mark');
    if (bm && !bm.querySelector('.brand-mark-img')) {
      var letra = (bm.textContent || 'F').trim() || 'F';
      bm.textContent = '';
      var img = document.createElement('img'); img.src = 'assets/images/Logo/logo_xilu.png'; img.alt = ''; img.className = 'brand-mark-img';
      img.onerror = function () { bm.classList.add('sin-logo'); img.remove(); };
      var f = document.createElement('span'); f.className = 'brand-mark-f'; f.textContent = letra;
      bm.appendChild(img); bm.appendChild(f);
    }
    /* el encabezado toma el matiz de la hora del valle (como en el index) */
    function hora() {
      try {
        var p = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
        var hh = 0, mm = 0; p.forEach(function (x) { if (x.type === 'hour') hh = +x.value; if (x.type === 'minute') mm = +x.value; });
        return (hh % 24) + mm / 60;
      } catch (e) { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
    }
    function matiz() {
      var h = hora(), t = h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 19.75 ? 'atardecer' : 'noche';
      if (html.getAttribute('data-pp-hora') !== t) html.setAttribute('data-pp-hora', t);
    }
    matiz(); setInterval(matiz, 60000);
    /* al cambiar de modo: el destello de película del index (quemado en Antiguo, escaneo en Digital) */
    var sw = document.getElementById('modeSwitch');
    if (sw) sw.addEventListener('click', function (e) {
      if (nivel() < 3 || sinAdornos()) return;
      var r = sw.getBoundingClientRect(), x = e.clientX || (r.left + r.width / 2), y = e.clientY || (r.top + r.height / 2);
      setTimeout(function () {
        var modo = digital() ? 'digital' : 'antiguo';
        var c = document.createElement('div');
        c.className = 'pp-cambio pp-cambio--' + modo; c.setAttribute('aria-hidden', 'true');
        c.style.setProperty('--x', Math.round(x) + 'px'); c.style.setProperty('--y', Math.round(y) + 'px');
        document.body.appendChild(c);
        setTimeout(function () { c.remove(); }, 1100);
      }, 0);
    });
  }

  /* ---------------------------------------------------------------------
     MENÚS CON EL DISEÑO DEL INDEX Y DE SALAS
     Todos los paneles de la sala (menú, lista de obras, línea del tiempo,
     recorridos, juegos, ficha y avisos) usan el mismo lenguaje que el
     menú de accesibilidad del index y la "Vista rápida" de salas.html:
     tira de película perforada, marco interior de cédula, logotipo,
     etiquetas en letra de máquina de escribir, orla con grecas, número
     de sala de fondo, botones dorados con brillo y botones fantasma.
     --------------------------------------------------------------------- */

  function menusIndex() {
    /* (los estilos de los menús están en assets/css/sala-3d.css) */
    /* animaciones solo con el nivel medio o completo, y sin "Quitar adornos" (guardado contra bucles: solo toca la clase si cambia) */
    function animOk() { return nivel() >= 2 && !sinAdornos(); }
    function marcarAnim() {
      var q = animOk(), t = html.classList.contains('pp-menus-anim');
      if (q && !t) html.classList.add('pp-menus-anim'); else if (!q && t) html.classList.remove('pp-menus-anim');
    }
    marcarAnim();
    new MutationObserver(marcarAnim).observe(html, { attributes: true, attributeFilter: ['class', 'data-animaciones'] });
    if (reduce && reduce.addEventListener) reduce.addEventListener('change', marcarAnim);

    function numeroDe(txt) { var m = String(txt || '').match(/\d+/); return m ? ('0' + (+m[0])).slice(-2) : ''; }
    function adornarPanel(p) {
      if (p.__ppAdorno) return; p.__ppAdorno = true;
      var cab = p.querySelector('.mm-ind__cab');
      if (cab && !cab.querySelector('.pp-ind-logo')) {
        var lg = document.createElement('span'); lg.className = 'pp-ind-logo'; lg.setAttribute('aria-hidden', 'true');
        lg.innerHTML = '<b>F</b>';
        var im = new Image(); im.alt = ''; im.decoding = 'async';
        im.onload = function () { lg.classList.add('con-img'); }; im.onerror = function () { im.remove(); };
        im.src = 'assets/images/Logo/logo_xilu.png'; lg.insertBefore(im, lg.firstChild);
        cab.insertBefore(lg, cab.firstChild);
        var orla = document.createElement('span'); orla.className = 'pp-orla'; orla.setAttribute('aria-hidden', 'true');
        cab.parentNode.insertBefore(orla, cab.nextSibling);
        var ey = cab.querySelector('.mm-ind__eyebrow'), n = numeroDe(ey && ey.textContent);
        if (n) { var nm = document.createElement('span'); nm.className = 'pp-ind-num'; nm.setAttribute('aria-hidden', 'true'); nm.textContent = n; p.insertBefore(nm, p.firstChild); }
      }
    }
    function cascada(p) {
      var lista = p.querySelectorAll('.mm-ind__cab, .pp-orla, .mm-ind__resumen, .mm-ind__avance, .mm-ind__busca, .mm-ind__filtros, .mm-menu__grupo, .mm-menu__lista > li, .mm-ind__fila, .mm-ind__pie, .mm-ruta');
      var k = 0;
      for (var i = 0; i < lista.length && k < 16; i++) {
        var e = lista[i];
        if (!e.offsetParent && e.offsetHeight === 0) continue;
        e.classList.add('pp-cascada'); e.style.setProperty('--pp-i', k++);
      }
      for (; i < lista.length; i++) if (lista[i].classList.contains('pp-cascada')) lista[i].classList.remove('pp-cascada');
    }
    function vigilarPanel(p) {
      adornarPanel(p);
      var abierto = p.classList.contains('is-visible'), t = 0;
      new MutationObserver(function () {
        var ahora = p.classList.contains('is-visible');
        if (ahora === abierto) return;
        abierto = ahora;
        if (!ahora) { if (p.classList.contains('pp-entrando')) p.classList.remove('pp-entrando'); return; }
        adornarPanel(p);
        if (!html.classList.contains('pp-menus-anim')) return;
        cascada(p);
        if (!p.classList.contains('pp-entrando')) p.classList.add('pp-entrando');
        clearTimeout(t); t = setTimeout(function () { if (p.classList.contains('pp-entrando')) p.classList.remove('pp-entrando'); }, 1500);
      }).observe(p, { attributes: true, attributeFilter: ['class'] });
    }
    function adornarFicha(ov) {
      if (ov.__ppAdorno) return; ov.__ppAdorno = true;
      var media = ov.querySelector('.mm-media'), info = ov.querySelector('.mm-info'), cab = ov.querySelector('.mm-cabecera'), cont = ov.querySelector('.mm-contador');
      if (media && !media.querySelector('.pp-visor')) {
        var v = document.createElement('span'); v.className = 'pp-visor'; v.setAttribute('aria-hidden', 'true');
        v.innerHTML = '<i></i><i></i><i></i><i></i><b>REC</b>'; media.appendChild(v);
      }
      if (cab && !cab.querySelector('.pp-orla')) {
        var o = document.createElement('span'); o.className = 'pp-orla'; o.setAttribute('aria-hidden', 'true'); cab.appendChild(o);
      }
      if (info && cont) {
        var num = document.createElement('span'); num.className = 'pp-vr-num'; num.setAttribute('aria-hidden', 'true');
        info.insertBefore(num, info.firstChild);
        var poner = function () { var t = numeroDe(cont.textContent); if (num.textContent !== t) num.textContent = t; };
        poner();
        new MutationObserver(poner).observe(cont, { childList: true, characterData: true, subtree: true });
      }
    }
    function revisar(n) {
      if (n.nodeType !== 1) return;
      if (n.classList.contains('mm-ind')) vigilarPanel(n);
      else if (n.classList.contains('mm-overlay')) adornarFicha(n);
    }
    Array.prototype.forEach.call(document.querySelectorAll('.mm-ind, .mm-overlay'), revisar);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, revisar); });
    }).observe(document.body, { childList: true });
  }

  function iniciar() {
    cabeceraIndex();
    estilos();
    menusIndex();
    encabezado();
    cambioDeModo();
    temporadas();
    pestana();
    /* la portada de la sala aparece cuando el museo termina de cargar */
    var ya = document.querySelector('.mm-portada'); if (ya) portada(ya);
    new MutationObserver(function (ms) {
      ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1 && n.classList.contains('mm-portada')) portada(n); }); });
    }).observe(document.body, { childList: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
});