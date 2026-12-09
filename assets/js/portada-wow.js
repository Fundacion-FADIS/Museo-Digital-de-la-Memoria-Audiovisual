/* ============================================================
   portada-wow.js — Archivo FOCINE
   Efectos especiales de la portada (va con portada-wow.css y DESPUÉS de portada-pro.js):
     1. El valle en 3D en el panel de la portada (Pirámide del Sol, de la Luna y Cerro Gordo),
        hecho a mano en un lienzo, sin librerías ni modelos que descargar.
     2. Su cielo cambia con la hora de quien visita (amanecer, día, atardecer y noche).
     3. El mapa del valle se inclina como una maqueta y el municipio elegido se levanta.
     5. La línea del tiempo se curva como un carrete de película.
     6. Las tarjetas de salas se inclinan como vitrinas con profundidad.
     7. El sello de las fundaciones gira: al frente Xilu Xahui, al reverso FADIS.
     8. Papel picado en Fiestas, que se mece al bajar por la página.
     9. Polvo de proyector flotando en la portada.
    10. Los títulos aparecen como tinta (Antiguo) o con una interferencia (Digital).
    11. Botones con brillo de película al pasar el ratón.
    12. El logo gira como carrete al bajar por la página.
    13. En el celular, la maqueta se mueve al inclinar el teléfono.
    14. Vibración suave al cambiar de modo y al tocar un municipio.
    15. Dos secretos: tocar 7 veces el logo y escribir "teotihuacan".
    16. Sonidos opcionales (apagados al inicio).
   Todo respeta "reducir movimiento" del equipo y el nivel de Animaciones del menú de
   accesibilidad; con "Pocas" o "Nada" no hay movimiento automático.
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var punteroFino = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  function nivel() {
    if (html.classList.contains('a11y-anim-nada')) return 0;
    if (html.classList.contains('a11y-anim-pocas')) return 1;
    if (html.classList.contains('a11y-anim-media')) return 2;
    if (reduce && reduce.matches) return 1;
    return 3;
  }
  function digital() { return html.getAttribute('data-mode') === 'digital'; }
  /* audio.js (administrador central): los avisos van al canal de interfaz y el paisaje al de ambiente;
     sin él, una salida con limitador (fluidez.js) o directo a la bocina */
  function segura(c, canalNombre) {
    var FA = window.FocineAudio; if (FA && FA.contexto && c === FA.contexto()) return FA.canal(canalNombre || 'ui');
    return (window.FocineFluidez && FocineFluidez.salidaSegura) ? FocineFluidez.salidaSegura(c) : c.destination;
  }
  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  /* ==================================================================
     16. SONIDO OPCIONAL (se hace en el momento con Web Audio; no hay archivos)
     ================================================================== */
  var Sonido = (function () {
    /* ENCENDIDOS DE INICIO: los sonidos de la portada suenan desde la primera visita (el navegador espera al
       primer toque o clic para dejarlos sonar). Solo se apagan si la persona los apaga en el menú de
       accesibilidad (Sonido → "Sonidos de la portada") o con "Silenciar sonidos".
       La elección se guarda en "focine-sonido-portada-v2"; la clave vieja se reinicia una vez, porque el
       botón flotante que había antes dejaba guardado "Sin sonido" sin que se notara. */
    var guardado = leer('focine-sonido-portada-v2');
    var ctx = null, activo = guardado ? guardado === 'si' : true;
    guardar('focine-sonido-portada', activo ? 'si' : 'no');   /* la lee salas.html para su "clac" del proyector */
    function puede() { return activo && !html.classList.contains('a11y-silencio'); }
    function audio() {
      var FA = window.FocineAudio;
      if (!ctx && FA && FA.contexto && FA.contexto()) { ctx = FA.contexto(); }   /* el motor único del sitio */
      if (FA && ctx === FA.contexto()) { FA.desbloquear(); return ctx; }
      if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ctx = new C(); }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    }
    function ruido(dur, frec, q, vol, retraso) {
      var a = audio(); if (!a) return;
      var FA = window.FocineAudio, t = a.currentTime + (retraso || 0), b;
      if (FA && a === FA.contexto()) { if (!FA.cupo('ui', dur + (retraso || 0))) return; b = FA.golpe(dur); }   /* del pool: no se calcula cada vez */
      else {
        var n = Math.floor(a.sampleRate * dur), d; b = a.createBuffer(1, n, a.sampleRate); d = b.getChannelData(0);
        var ent = Math.max(1, Math.round(a.sampleRate * 0.002));        /* entra en 2 ms: sin golpe seco en la bocina */
        for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * Math.min(1, i / ent);
      }
      var s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
      s.buffer = b; f.type = 'bandpass'; f.frequency.value = frec; f.Q.value = q; g.gain.value = vol;
      s.connect(f); f.connect(g); g.connect(segura(a)); s.start(t);
    }
    return {
      activo: function () { return activo; },
      /* para el paisaje sonoro: el contexto de audio solo si el sonido está permitido */
      contexto: function () { return puede() ? audio() : null; },
      poner: function (v) { activo = !!v; guardar('focine-sonido-portada-v2', activo ? 'si' : 'no'); guardar('focine-sonido-portada', activo ? 'si' : 'no'); if (activo) audio(); },
      /* clac de proyector: dos golpes cortos */
      proyector: function () { if (!puede()) return; ruido(0.05, 1800, 0.9, 0.5); ruido(0.08, 700, 1.2, 0.35, 0.06); },
      tic: function () { if (!puede()) return; ruido(0.025, 3200, 2, 0.18); },
      /* silbato de vapor, lejano y suave: dos tonos con un soplo de aire */
      silbato: function () {
        if (!puede()) return;
        var a = audio(); if (!a) return;
        var t = a.currentTime + 0.02, out = segura(a), g = a.createGain(), lp = a.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 1500; g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.05, t + 0.12); g.gain.setValueAtTime(0.05, t + 0.75); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.5);
        lp.connect(g); g.connect(out);
        [[523, 'triangle'], [659, 'triangle'], [784, 'sine']].forEach(function (f) {
          var o = a.createOscillator(); o.type = f[1]; o.frequency.setValueAtTime(f[0] * 0.96, t); o.frequency.linearRampToValueAtTime(f[0], t + 0.15);
          o.connect(lp); o.start(t); o.stop(t + 1.55);
        });
        ruido(1.2, 1100, 0.7, 0.04, 0.02);
      },
      paleta: function () { if (!puede()) return; ruido(0.018, 2400 + Math.random() * 900, 3, 0.07); },
      campana: function () {
        if (!puede()) return;
        var a = audio(); if (!a) return;
        [660, 990, 1320].forEach(function (f, i) {
          var o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * 0.09;
          o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
          o.connect(g); g.connect(segura(a)); o.start(t); o.stop(t + 1);
        });
      }
    };
  })();
  /* BIBLIOTECA DE SONIDOS (solo ?debug=1): los sonidos de la portada se toman solos de Sonido */
  if (/[?&]debug=1\b/.test(location.search)) Object.keys(Sonido).forEach(function (k) {
    if (typeof Sonido[k] !== 'function' || /^(activo|contexto|poner|alternar|puede)$/.test(k)) return;
    (window.SONOTECA = window.SONOTECA || []).push({ id: 'portada-' + k, grupo: 'Portada (portada-wow.js)', nombre: k, tocar: function () { var era = Sonido.activo(); if (!era) Sonido.poner(true); Sonido[k](); if (!era) setTimeout(function () { Sonido.poner(false); }, 4000); } });
  });
  /* SONIDOS DE LA PORTADA: ya no hay botón flotante (se encimaba con "Atajos de teclado").
     Se encienden y apagan desde el menú de accesibilidad → pestaña Sonido → "Sonidos de la portada",
     junto a "Silenciar sonidos". El menú usa esta función. La tecla S también los cambia. */
  window.FocineSonidoPortada = {
    activo: function () { return Sonido.activo(); },
    tic: function () { Sonido.tic(); },
    proyector: function () { Sonido.proyector(); },
    poner: function (v) {
      Sonido.poner(!!v);
      if (Sonido.activo()) Sonido.tic();
      document.dispatchEvent(new Event('focine-sonido'));
      return Sonido.activo();
    },
    alternar: function () { return this.poner(!Sonido.activo()); }
  };
  document.dispatchEvent(new Event('focine-sonido'));   /* el menú, si ya está armado, pinta el estado */

  /* ==================================================================
     14. VIBRACIÓN SUAVE (solo teléfonos que la permiten)
     ================================================================== */
  function vibrar(ms) { if (tactil && nivel() >= 2 && navigator.vibrate) { try { navigator.vibrate(ms || 10); } catch (e) {} } }
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('#modeSwitch, [data-mun]');
    if (!t) return;
    if (t.id === 'modeSwitch') { vibrar(14); Sonido.proyector(); } else { vibrar(8); Sonido.tic(); }
  });

  /* ==================================================================
     1, 2, 13 (y 1-4 de la segunda tanda). EL VALLE EN 3D
     Motor pequeño hecho a mano: triángulos en un lienzo 2D, sin librerías.
     crearValle() hace una maqueta; la portada usa una grande (con tren y vuelo al bajar)
     y la línea del tiempo una pequeña que crece década por década.
     ================================================================== */
  var movilV = Math.min(screen.width, screen.height) < 700;
  /* 22 (tercera tanda). modo ahorro: con "ahorro de datos" o poca batería, la maqueta se dibuja más sencilla */
  function ahorro() { return html.classList.contains('pp-ahorro') || html.classList.contains('fx-media') || html.classList.contains('fx-baja'); }   /* fx-*: fluidez.js */
  (function detectarAhorro() {
    var q = /[?&]ahorro=1/.test(location.search), con = navigator.connection || {};
    if (q || con.saveData) html.classList.add('pp-ahorro');
    if (navigator.getBattery) navigator.getBattery().then(function (b) {
      function rev() { if (!q && !con.saveData) html.classList.toggle('pp-ahorro', !b.charging && b.level <= 0.2); }
      rev(); b.addEventListener('levelchange', rev); b.addEventListener('chargingchange', rev);
    }).catch(function () {});
  })();
  function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
  function cruz(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function norma(a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function punto(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  /* temporada del año (se puede probar con ?temporada=muertos | posadas | equinoccio) */
  var TEMPORADA = (function () {
    var q = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1];
    if (q) return /^(muertos|posadas|patrias|fiesta)$/.test(q) ? q : '';   /* solo las temporadas de las celebraciones nuevas */
    var d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
    if ((m === 10 && dia >= 28) || (m === 11 && dia <= 2)) return 'muertos';
    if ((m === 12 && dia >= 12) || (m === 1 && dia <= 6)) return 'posadas';
    if (m === 9) return 'patrias';
    /* (el equinoccio ya no está entre las celebraciones) */   /* el equinoccio es de la Zona Arqueológica: fuera del enfoque */
    return '';
  })();
  window.FocineTemporada = TEMPORADA;
  /* la hora del valle (centro de México), aunque quien visita esté en otro país */
  function horaValle() {
    try {
      var pr = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
      var h = 0, m = 0; pr.forEach(function (x) { if (x.type === 'hour') h = +x.value; if (x.type === 'minute') m = +x.value; });
      return { h: h, m: m };
    } catch (e) { var d = new Date(); return { h: d.getHours(), m: d.getMinutes() }; }
  }

  /* optimización: se sabe cuándo la persona está desplazando la página para aligerar el trabajo en ese momento */
  var desplazando = false, tDesp = 0;
  addEventListener('scroll', function () { desplazando = true; clearTimeout(tDesp); tDesp = setTimeout(function () { desplazando = false; }, 140); }, { passive: true });
  /* dic. 2026: la posición al bajar se lee UNA vez por cuadro (fluidez.js), no en cada dibujante: releerla después de
     que otro cambió algo obligaba a recalcular toda la página y trababa el scroll en teléfonos de gama media y baja */
  function posY() { var F = window.FocineFluidez; return F && F.posY ? F.posY() : (window.scrollY || 0); }
  function gamaAlta() { var F = window.FocineFluidez; return !F || !F.nivel || F.nivel() === 'alta'; }
  /* lo que hay que MEDIR en la página (qué sección se ve) se hace a lo más cada 150 ms y fuera del cuadro de dibujo */
  function cadaRato(fn, ms) {
    var t = 0, ultimo = 0;
    return function () {
      if (t) return;
      var falta = Math.max(0, (ms || 150) - (performance.now() - ultimo));
      t = setTimeout(function () { t = 0; ultimo = performance.now(); fn(); }, falta);
    };
  }

  function crearValle(host, op) {
    if (!host || !window.HTMLCanvasElement) return null;
    var cv = document.createElement('canvas'), c = cv.getContext('2d');
    if (!c) return null;
    cv.className = op.clase || 'pp-valle'; cv.setAttribute('aria-hidden', 'true');
    (op.insertar || function (el) { host.appendChild(el); })(cv);

    var PASO = op.paso || (movilV || ahorro() ? 0.75 : 0.5);
    var tris = [], dest = tris, huellas = [], parcelas = [], gente = [], agua = null, postes = [];   /* huellas: lo que hace sombra (edificios y árboles) */
    function v(x, y, z) { return [x, y, z]; }
    var clave = null, claveY = 0;
    function tri(a, b, cc, base, tipo) { var o = { p: [a, b, cc], n: norma(cruz(sub(b, a), sub(cc, a))), base: base, tipo: tipo || 'suelo' }; if (clave) { o.k = clave; o.y0 = claveY; } dest.push(o); }
    function quad(a, b, cc, d, base, tipo) { tri(a, b, cc, base, tipo); tri(a, cc, d, base, tipo); }
    /* triángulo que siempre mira hacia afuera de «o» (para techos, cúpulas y copas de árbol) */
    function triF(a, b, cc, o, base, tipo) { var n = cruz(sub(b, a), sub(cc, a)); if (punto(n, sub(a, o)) < 0) tri(a, cc, b, base, tipo); else tri(a, b, cc, base, tipo); }

    /* ---- geografía (unidades libres; el norte queda al fondo) ---- */
    var SOL = { x: 1.55, z: -0.2, m: 1.25, h: 1.55, n: 5 }, LUNA = { x: 0, z: -3.45, m: 0.92, h: 1.15, n: 4 };
    var CERRO = { x: 0.6, z: -6.6, r: 3.4, h: 2.6 };
    /* ENFOQUE (Tecámac y Temascalapa): sin pirámides, sin Cerro Gordo y sin calzada; solo lo de esos dos municipios */
    var ENF = !!(op.municipios && window.FocineEnfoque);
    if (ENF) { SOL = { x: 99, z: 99, m: 0, h: 0, n: 0 }; LUNA = { x: -99, z: 99, m: 0, h: 0, n: 0 }; CERRO.h = 0; }
    var X0 = -6, X1 = 6, Z0 = -6.6, Z1 = 5.6, VIA = ENF ? Z1 - 1.45 : Z1 - 0.38;   /* con el enfoque la vía va más adentro, para que el tren se vea sobre la maqueta */
    function ruido(x, z) { return Math.sin(x * 1.7 + z * 0.6) * 0.035 + Math.sin(z * 2.3 - x * 0.9) * 0.025 + Math.sin(x * 4.1 + z * 3.7) * 0.012; }
    function alto(x, z) {
      var dx = x - CERRO.x, dz = (z - CERRO.z) * 1.15, d = Math.sqrt(dx * dx + dz * dz);
      var cerro = d < CERRO.r ? CERRO.h * Math.pow(Math.cos(d / CERRO.r * Math.PI / 2), 1.6) * (1 + 0.12 * Math.sin(x * 3 + z * 2)) : 0;
      var plano = (Math.abs(x) < 0.5 && z > LUNA.z - 0.6) || Math.hypot(x - SOL.x, z - SOL.z) < 1.9 || Math.hypot(x - LUNA.x, z - LUNA.z) < 1.4 || Math.abs(z - VIA) < 0.3 ? 0.35 : 1;
      return Math.max(0, cerro) + ruido(x, z) * plano;
    }
    /* los ocho municipios en la maqueta grande: cada uno con algo que lo representa, todos unidos por caminos al centro del valle */
    var SITIOS = op.municipios ? [
      { id: 'tecamac', x: -5.0, z: 0.6, r: 0.75, n: 'Tecámac · capillas de sus 12 pueblos originarios' },
      { id: 'acolman', x: -3.7, z: 3.4, r: 0.85, n: 'Acolman · Exconvento de San Agustín' },
      { id: 'otumba', x: 3.9, z: 3.3, r: 0.7, n: 'Otumba · Feria del Burro' },
      { id: 'axapusco', x: 4.6, z: -0.5, r: 0.8, n: 'Axapusco · hacienda pulquera' },
      { id: 'nopaltepec', x: 4.0, z: -4.5, r: 1.0, n: 'Nopaltepec · arcos del acueducto del Padre Tembleque' },
      { id: 'sanmartin', x: 3.0, z: -2.9, r: 0.55, n: 'San Martín de las Pirámides · al pie del Cerro Gordo' },
      { id: 'temascalapa', x: -4.2, z: -3.8, r: 1.3, n: 'Temascalapa · tierra magueyera y pulquera' }
    ].filter(function (st) { return !window.FocineEnfoque || window.FocineEnfoque.indexOf(st.id) > -1; }) : [];
    if (ENF) SITIOS = [
      { id: 'tecamac', x: -2.5, z: 1.6, r: 2.1, n: 'Tecámac · su parroquia, el quiosco y las capillas de sus 12 pueblos originarios' },
      { id: 'temascalapa', x: 2.5, z: -2.6, r: 2.3, n: 'Temascalapa · magueyales, tinacal y la parroquia de San Francisco de Asís' }
    ].filter(function (st) { return window.FocineEnfoque.indexOf(st.id) > -1; });
    var ENF_3D = !!window.FocineEnfoque;   /* con el enfoque, sus dos municipios llevan más detalle */
    function libre(x, z, margen) {
      margen = margen || 0;
      for (var si = 0; si < SITIOS.length; si++) if (Math.hypot(x - SITIOS[si].x, z - SITIOS[si].z) < SITIOS[si].r + margen) return false;
      return !(Math.abs(x) < 0.6 + margen && z > LUNA.z - 1) && Math.hypot(x - SOL.x, z - SOL.z) > 2.0 + margen && Math.hypot(x - LUNA.x, z - LUNA.z) > 1.5 + margen &&
        alto(x, z) < 0.3 && Math.abs(z - VIA) > 0.35 && !(agua && Math.hypot((x - agua.x) / (agua.rx + 0.2), (z - agua.z) / (agua.rz + 0.2)) < 1) && (ENF || Math.hypot(x - 0.95, z - 4.6) > 0.9) && x > X0 + 0.25 && x < X1 - 0.25 && z < Z1 - 0.25;
    }
    var anio = op.anio || null;      /* solo la maqueta de la línea del tiempo cambia con los años */
    var epoca = null;                /* la maqueta de la portada: 1905, 1940, 1970 o 1990 (null = como se ve hoy, igual que 1990) */
    function fEpoca() { return !epoca || epoca >= 1990 ? 1 : epoca >= 1970 ? 0.75 : epoca >= 1940 ? 0.45 : 0.2; }
    function azarCon(s) { return function () { s = (s * 9301 + 49297) % 233280; return s / 233280; }; }
    function construir() {
      tris = []; dest = tris;
      var D = digital(), crec = anio ? Math.max(0, Math.min(1, (anio - 1905) / 85)) : 0;
      var nx = Math.round((X1 - X0) / PASO), nz = Math.round((Z1 - Z0) / PASO);
      var PARCELAS = D ? ['#0f1d30', '#112237', '#0d1a2b', '#13263d', '#0e1c2e', '#10203a'] :
        (ENF ? ['#d4bc85', '#c8aa6e', '#dcc898', '#bf9f63', '#b3a86a', '#cdb47c', '#c09a5c', '#d6c08c', '#a8a263'] : ['#cdb47c', '#c2a468', '#d6c08c', '#b99a5c', '#c8ac70', '#d1b983']);
      /* parcelas como las de un ejido visto desde arriba: franjas de distinto ancho y, dentro de cada franja,
         cortes a distinta altura (ya no un tablero de ajedrez) */
      function hsh(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
      var bandaDe = [], corteDe = {}, acum = 0, bnd = 0;
      for (var bi = 0; bi < nx; bi++) { if (bi >= acum) { acum = bi + 2 + Math.floor(hsh(bi, 3) * 3); bnd++; } bandaDe[bi] = bnd; }
      function filaDe(b, j) {
        if (!corteDe[b]) { var cs = [], q = 0, fi = 0; while (q < nz) { var l = 2 + Math.floor(hsh(b, fi) * 3); for (var e = 0; e < l && q < nz; e++, q++) cs[q] = fi; fi++; } corteDe[b] = cs; }
        return corteDe[b][j];
      }
      var MUERTOS = op.temporada && TEMPORADA === 'muertos' && !anio;
      huellas = []; parcelas = []; gente = []; agua = null; var porParcela = {};
      for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
        var x0 = X0 + i * PASO, x1 = x0 + PASO, z0 = Z0 + j * PASO, z1 = z0 + PASO;
        var a = v(x0, alto(x0, z0), z0), b = v(x0, alto(x0, z1), z1), cc = v(x1, alto(x1, z1), z1), d = v(x1, alto(x1, z0), z0);
        var mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, hm = alto(mx, mz), col;
        if (hm > 0.55) col = D ? '#132a44' : (hm > 1.6 ? '#9b8458' : '#a78f5f');
        else if (!ENF && Math.abs(mx) < 0.32 && mz > LUNA.z + 0.7 && mz < Z1 - 0.7) col = MUERTOS && j % 2 ? '#e0a043' : (D ? '#1c3550' : '#e3d3a8');   /* en Muertos, la calzada lleva un tapete de cempasúchil */
        else {
          var k = ENF ? Math.floor(hsh(bandaDe[i], filaDe(bandaDe[i], j) + 7) * PARCELAS.length) % PARCELAS.length
                      : Math.abs(Math.floor(mx / 1.5) * 7 + Math.floor(mz / 1.25) * 13) % PARCELAS.length;
          col = PARCELAS[k];
          if (MUERTOS && k === 2) col = '#dd9238';                        /* campos de cempasúchil */
          if (crec > 0.6 && !D && k % 2) col = '#c3b08a';                   /* menos siembra con el tiempo */
        }
        if (ENF && hm <= 0.55) {                            /* se guarda el contorno de cada parcela para dibujar sus surcos */
          var pk = bandaDe[i] + ':' + filaDe(bandaDe[i], j), pp = porParcela[pk];
          if (!pp) pp = porParcela[pk] = { x0: x0, x1: x1, z0: z0, z1: z1, dir: hsh(bandaDe[i], 9) < 0.5 };
          pp.x0 = Math.min(pp.x0, x0); pp.x1 = Math.max(pp.x1, x1); pp.z0 = Math.min(pp.z0, z0); pp.z1 = Math.max(pp.z1, z1);
        }
        var bc = hex(col);
        if (ENF) { var jit = 1 + 0.03 * Math.sin(mx * 1.3 + mz * 0.7) + 0.02 * Math.sin(mz * 2.1 - mx * 0.5); bc = [bc[0] * jit, bc[1] * jit, bc[2] * jit]; }   /* variación suave, como tierra de verdad */
        quad(a, b, cc, d, bc, hm > 0.55 ? 'cerro' : 'suelo');
      }
      var LADO = hex(D ? '#07101c' : '#7a6240'), FONDO = -0.7;
      if (!ENF) {
        for (var t = 0; t < nx; t++) { var xa = X0 + t * PASO, xb = xa + PASO; quad(v(xa, FONDO, Z1), v(xa, alto(xa, Z1), Z1), v(xb, alto(xb, Z1), Z1), v(xb, FONDO, Z1), LADO, 'lado'); }
        for (var u = 0; u < nz; u++) {
          var za = Z0 + u * PASO, zb = za + PASO;
          quad(v(X1, FONDO, zb), v(X1, alto(X1, zb), zb), v(X1, alto(X1, za), za), v(X1, FONDO, za), LADO, 'lado');
          quad(v(X0, FONDO, za), v(X0, alto(X0, za), za), v(X0, alto(X0, zb), zb), v(X0, FONDO, zb), LADO, 'lado');
        }
      } else {
        /* corte de maqueta profesional: tierra de cultivo, tepetate, una línea clara y el zócalo de madera */
        var CAPAS = D ? [[0.1, '#0b1a2c'], [0.24, '#0e2236'], [0.02, '#38e6d4'], [0.34, '#050b14']] : [[0.1, '#6b4f2e'], [0.24, '#a3855a'], [0.02, '#efe2c2'], [0.34, '#4a3220']];
        function costado(xa, za, xb, zb) {
          var ya = alto(xa, za), yb = alto(xb, zb);
          CAPAS.forEach(function (cp) {
            var ya2 = ya - cp[0], yb2 = yb - cp[0];
            quad(v(xa, ya2, za), v(xa, ya, za), v(xb, yb, zb), v(xb, yb2, zb), hex(cp[1]), 'lado');
            ya = ya2; yb = yb2;
          });
        }
        for (var t2 = 0; t2 < nx; t2++) { var xa2 = X0 + t2 * PASO, xb2 = xa2 + PASO; costado(xa2, Z1, xb2, Z1); costado(xb2, Z0, xa2, Z0); }
        for (var u2 = 0; u2 < nz; u2++) { var za2 = Z0 + u2 * PASO, zb2 = za2 + PASO; costado(X1, zb2, X1, za2); costado(X0, za2, X0, zb2); }
      }
      if (ENF) {
        parcelas = Object.keys(porParcela).map(function (k2) { return porParcela[k2]; });
        /* un jagüey (bordo de agua de lluvia, común en el valle) en un claro del campo */
        [[0.4, 3.5], [-0.8, -3.6], [4.3, 1.9], [-4.4, -2.0]].some(function (pj) {
          if (!libre(pj[0], pj[1], 0.75)) return false;
          agua = { x: pj[0], z: pj[1], rx: 0.62, rz: 0.4 };
          var n = 20, cen = v(pj[0], alto(pj[0], pj[1]) + 0.006, pj[1]), anillo = [], bordo = [];
          for (var q = 0; q < n; q++) {
            var a = q / n * 6.283, w = 1 + 0.12 * Math.sin(a * 3 + 1);
            var ax = pj[0] + Math.cos(a) * agua.rx * w, az = pj[1] + Math.sin(a) * agua.rz * w;
            anillo.push(v(ax, alto(ax, az) + 0.006, az));
            var bx = pj[0] + Math.cos(a) * (agua.rx * w + 0.09), bz = pj[1] + Math.sin(a) * (agua.rz * w + 0.07);
            bordo.push(v(bx, alto(bx, bz) + 0.004, bz));
          }
          agua.anillo = anillo; agua.bordo = bordo;     /* se pinta como figura plana (ver detalleSuelo) */
          return true;
        });
      }
      if (!ENF) {
        piramide(SOL, D); piramide(LUNA, D);
        [[-0.85, -1.6], [0.85, -1.9], [-0.85, 0.9], [0.85, 2.0], [-0.85, 2.9], [0.75, 3.9]].forEach(function (p) { caja(p[0], p[1], 0.28, 0.24, 0.22, D ? '#182c43' : '#b29a70'); });
        caja(0.95, 4.6, 0.55, 0.5, 0.16, D ? '#182c43' : '#b29a70');
      }
      if (op.tren || anio) via(D);
      if (anio) crecimiento(D, crec); else { if (SITIOS.length) municipios(D); magueyes(D, 1); }
    }

    /* ---- lo representativo de cada municipio (a escala de maqueta, un poco más grande para que se lea) ---- */
    function municipios(D) {
      var E = ENF ? (movilV ? 2.75 : 2.65) : (movilV ? 1.9 : 1.7);
      var PIEDRA = D ? '#1e3a57' : '#dccaa4', TECHO = D ? '#2f5f88' : '#a5694a', OSCURO = D ? '#38e6d4' : '#4a3823', ORO = D ? '#d9b24c' : '#c9932f', VERDE = D ? '#2a6b74' : '#6f7c45';
      function base(x, z) { return alto(x, z) * 0.3; }
      /* techo de dos aguas (teja) sobre una caja: la cumbrera va a lo largo del lado más largo */
      function techo2(x, z, w, d, y1, rh, col) {
        var o = [x, y1, z], C = hex(col), ow = w * 1.08, od = d * 1.08;
        if (w >= d) {
          var a = v(x - ow, y1, z + od), b = v(x + ow, y1, z + od), c2 = v(x + ow, y1, z - od), e = v(x - ow, y1, z - od), r1 = v(x - ow, y1 + rh, z), r2 = v(x + ow, y1 + rh, z);
          triF(a, b, r2, o, C, 'casa'); triF(a, r2, r1, o, C, 'casa'); triF(c2, e, r1, o, C, 'casa'); triF(c2, r1, r2, o, C, 'casa');
          triF(b, c2, r2, o, C, 'casa'); triF(e, a, r1, o, C, 'casa');
        } else {
          var a2 = v(x + ow, y1, z + od), b2 = v(x + ow, y1, z - od), c3 = v(x - ow, y1, z - od), e2 = v(x - ow, y1, z + od), s1 = v(x, y1 + rh, z + od), s2 = v(x, y1 + rh, z - od);
          triF(a2, b2, s2, o, C, 'casa'); triF(a2, s2, s1, o, C, 'casa'); triF(c3, e2, s1, o, C, 'casa'); triF(c3, s1, s2, o, C, 'casa');
          triF(b2, c3, s2, o, C, 'casa'); triF(e2, a2, s1, o, C, 'casa');
        }
      }
      /* cúpula de ocho lados con su tambor y linternilla */
      function cupula8(x, z, r, y0, col, colT) {
        var C = hex(col), T = hex(colT), o = [x, y0, z], P0 = [], P1 = [], P2 = [], dh = r * 0.55, ch = r * 0.9;
        for (var k = 0; k < 8; k++) { var a = k / 8 * 6.283 + 0.39; P0.push(v(x + Math.cos(a) * r, y0, z + Math.sin(a) * r)); P1.push(v(x + Math.cos(a) * r, y0 + dh, z + Math.sin(a) * r)); P2.push(v(x + Math.cos(a) * r * 0.45, y0 + dh + ch * 0.8, z + Math.sin(a) * r * 0.45)); }
        for (var q = 0; q < 8; q++) { var q2 = (q + 1) % 8; triF(P0[q], P0[q2], P1[q2], o, C, 'casa'); triF(P0[q], P1[q2], P1[q], o, C, 'casa'); triF(P1[q], P1[q2], P2[q2], o, T, 'casa'); triF(P1[q], P2[q2], P2[q], o, T, 'casa'); }
        var tope = v(x, y0 + dh + ch * 1.15, z);
        for (var q3 = 0; q3 < 8; q3++) triF(P2[q3], P2[(q3 + 1) % 8], tope, o, T, 'casa');
      }
      /* torre de iglesia: cuerpo, campanario con sus vanos, cornisa y remate */
      function torre(tx, tz, k) {
        var ty = base(tx, tz), tw = 0.055 * k * E, hc = 0.3 * k * E;
        caja(tx, tz, tw, tw, hc, PIEDRA, 'casa', ty);
        caja(tx, tz, tw * 1.08, tw * 1.08, 0.012 * k * E, PIEDRA, 'casa', ty + hc * 0.55);                 /* cornisa */
        caja(tx, tz, tw * 0.82, tw * 0.82, 0.075 * k * E, D ? '#2a4a6a' : '#e9dcbc', 'casa', ty + hc);   /* campanario */
        caja(tx, tz, tw * 0.95, tw * 0.95, 0.012 * k * E, PIEDRA, 'casa', ty + hc + 0.075 * k * E);
        cupula8(tx, tz, tw * 0.7, ty + hc + 0.087 * k * E, PIEDRA, TECHO);
      }
      /* ---------- FLORA DEL VALLE (1905-1990) ---------- */
      function copa(x, cy, z, rx, ry, cae, col, azar, n) {   /* copa de pocas caras; «cae» la hace colgante, como el pirul */
        var C = hex(col), C2 = [C[0] * 0.84, C[1] * 0.84, C[2] * 0.84], o = [x, cy, z], ring = [], ring2 = [];
        n = n || 7;
        for (var k = 0; k < n; k++) { var a = k / n * 6.283 + azar(); ring.push(v(x + Math.cos(a) * rx, cy + (azar() - 0.5) * ry * 0.2, z + Math.sin(a) * rx)); ring2.push(v(x + Math.cos(a) * rx * (1 + cae * 0.25), cy - ry * (0.55 + cae * 0.6), z + Math.sin(a) * rx * (1 + cae * 0.25))); }
        var top = v(x, cy + ry, z), bot = v(x, cy - ry * (0.6 + cae * 0.3), z);
        for (var q = 0; q < n; q++) { var q2 = (q + 1) % n; triF(ring[q], ring[q2], top, o, C, 'casa'); triF(ring[q], ring2[q2], ring[q2], o, C2, 'casa'); triF(ring[q], ring2[q], ring2[q2], o, C2, 'casa'); triF(ring2[q2], ring2[q], bot, o, C2, 'casa'); }
      }
      function tronco(x, z, s, h, y) { caja(x, z, s, s, h, D ? '#163047' : '#5e4026', 'casa', y); }
      function pirul(x, z, s, azar) {            /* pirul: copa colgante, verde olivo, el árbol de los caminos del valle */
        var y = alto(x, z) * 0.3; tronco(x, z, s * 0.07, s * 0.5, y);
        copa(x, y + s * 0.75, z, s * (0.55 + azar() * 0.1), s * 0.38, 1, D ? '#1f5a58' : '#7a8346', azar, 7);
        huellas.push({ x: x, z: z, w: s * 0.45, d: s * 0.45, h: s * 1.1, y: y });
      }
      function huizache(x, z, s, azar) {         /* huizache: copa plana como sombrilla */
        var y = alto(x, z) * 0.3; tronco(x, z, s * 0.05, s * 0.45, y);
        copa(x, y + s * 0.55, z, s * 0.6, s * 0.14, 0, D ? '#24605a' : '#8c8a48', azar, 6);
        huellas.push({ x: x, z: z, w: s * 0.5, d: s * 0.5, h: s * 0.6, y: y });
      }
      function eucalipto(x, z, s, azar) {        /* eucalipto: alto y delgado (se plantó en caminos y vías a mediados de siglo) */
        var y = alto(x, z) * 0.3; tronco(x, z, s * 0.05, s * 1.1, y);
        copa(x, y + s * 1.45, z, s * 0.26, s * 0.62, 0, D ? '#2b6f73' : '#8a9a6a', azar, 6);
        huellas.push({ x: x, z: z, w: s * 0.22, d: s * 0.22, h: s * 2, y: y });
      }
      function ahuehuete(x, z, s, azar) {        /* ahuehuete: grande y oscuro, junto al agua */
        var y = alto(x, z) * 0.3; tronco(x, z, s * 0.1, s * 0.5, y);
        copa(x, y + s * 0.95, z, s * 0.5, s * 0.6, 0.3, D ? '#18484e' : '#55693a', azar, 8);
        huellas.push({ x: x, z: z, w: s * 0.42, d: s * 0.42, h: s * 1.5, y: y });
      }
      function nopal(x, z, s, azar) {            /* nopal: pencas ovaladas encimadas */
        var y = alto(x, z) * 0.3, C = hex(D ? '#2a7a68' : '#6f8a45'), C2 = [C[0] * 0.85, C[1] * 0.88, C[2] * 0.85];
        var pencas = [[0, 0, 0.5, azar() * 3], [0.25, 0.42, 0.38, azar() * 3], [-0.22, 0.45, 0.36, azar() * 3], [0.05, 0.8, 0.3, azar() * 3]];
        pencas.forEach(function (pq, i) {
          var a = pq[3], ux = Math.cos(a), uz = Math.sin(a), cx = x + ux * pq[0] * s, cz = z + uz * pq[0] * s, cy = y + pq[1] * s + pq[2] * s * 0.5, hh = pq[2] * s * 0.55, ww = pq[2] * s * 0.38;
          var A = v(cx, cy + hh, cz), B = v(cx + ux * ww, cy, cz + uz * ww), Cc = v(cx, cy - hh, cz), Dd = v(cx - ux * ww, cy, cz - uz * ww);
          tri(A, B, Cc, i % 2 ? C : C2, 'maguey'); tri(A, Cc, Dd, i % 2 ? C2 : C, 'maguey');
        });
      }
      function organos(x0, z0, x1, z1, h) {      /* cerca viva de órganos (cactus columnares) */
        var n = Math.max(2, Math.round(Math.hypot(x1 - x0, z1 - z0) / 0.07)), col = D ? '#2e7a6a' : '#6d8448';
        for (var k = 0; k <= n; k++) { var u = k / n, ox = x0 + (x1 - x0) * u, oz = z0 + (z1 - z0) * u; if (!libre(ox, oz, 0.02)) continue; caja(ox, oz, 0.018, 0.018, h * (0.75 + ((k * 37) % 10) / 30), col, 'casa', alto(ox, oz) * 0.3); }
      }
      function milpa(pc) {                       /* milpa: matas de maíz en surcos */
        var col = hex(D ? '#2a6b5e' : '#8b9a46'), col2 = hex(D ? '#3b8a6e' : '#a7a24e'), n = 0;
        for (var mx = pc.x0 + 0.1; mx < pc.x1 - 0.08 && n < 70; mx += 0.12) for (var mz = pc.z0 + 0.1; mz < pc.z1 - 0.08 && n < 70; mz += 0.12) {
          if (!libre(mx, mz, 0.02)) continue;
          var y = alto(mx, mz), hh = 0.13 + ((n * 13) % 7) * 0.008;
          tri(v(mx - 0.035, y, mz), v(mx + 0.035, y, mz), v(mx, y + hh, mz), col, 'maguey');
          tri(v(mx, y, mz - 0.035), v(mx, y, mz + 0.035), v(mx + 0.01, y + hh * 0.9, mz), col2, 'maguey');
          n++;
        }
      }
      /* la flora repartida por el campo, los caminos, la vía y el jagüey */
      function floraValle() {
        var mitad = ahorro() ? 0.5 : 1, az = azarCon(1905);
        function punto(m) { for (var i = 0; i < 60; i++) { var px = X0 + 0.5 + az() * (X1 - X0 - 1), pz = Z0 + 0.6 + az() * (Z1 - Z0 - 1.3); if (libre(px, pz, m)) return [px, pz]; } return null; }
        /* pirules a lo largo del camino que une a los dos municipios */
        if (SITIOS.length > 1) {
          var a0 = [SITIOS[0].x + 1.0, SITIOS[0].z - 0.8], a1 = [SITIOS[1].x - 1.1, SITIOS[1].z + 0.9], dx = a1[0] - a0[0], dz = a1[1] - a0[1], L = Math.hypot(dx, dz);
          for (var s = 0.3; s < L - 0.2; s += 0.62 / mitad) { var u = s / L, lado = (Math.round(s / 0.62) % 2 ? 1 : -1) * 0.2, px = a0[0] + dx * u - dz / L * lado, pz = a0[1] + dz * u + dx / L * lado; if (libre(px, pz, 0)) pirul(px, pz, 0.36 + az() * 0.08, az); }
        }
        var k, p;
        for (k = 0; k < 6 * mitad; k++) { p = punto(0.15); if (p) pirul(p[0], p[1], 0.34 + az() * 0.1, az); }
        for (k = 0; k < 8 * mitad; k++) { p = punto(0.15); if (p) huizache(p[0], p[1], 0.3 + az() * 0.08, az); }
        for (k = 0; k < 12 * mitad; k++) { p = punto(0.1); if (p) { nopal(p[0], p[1], 0.4 + az() * 0.08, az); if (az() < 0.5) nopal(p[0] + 0.24, p[1] + 0.1, 0.32, az); } }
        /* eucaliptos junto a la vía del tren */
        if (!epoca || epoca >= 1940) for (var ex = X0 + 0.45; ex < 0.6; ex += 0.62 / mitad) if (libre(ex, VIA - 0.45, 0)) eucalipto(ex, VIA - 0.45, 0.4 + az() * 0.08, az);
        /* ahuehuetes junto al jagüey */
        if (agua) { ahuehuete(agua.x - agua.rx - 0.28, agua.z - 0.1, 0.5, az); ahuehuete(agua.x + agua.rx + 0.22, agua.z - 0.22, 0.42, az); }
        /* cercas vivas de órganos */
        organos(-0.3, 2.3, -0.3, 3.5, 0.2); organos(4.7, -5.0, 5.6, -3.7, 0.18);
        /* milpas: las parcelas libres más cercanas a cada cabecera */
        SITIOS.forEach(function (st, si) {
          parcelas.map(function (pc) { return [Math.hypot((pc.x0 + pc.x1) / 2 - st.x, (pc.z0 + pc.z1) / 2 - st.z), pc]; })
            .filter(function (e) { var pc = e[1]; return pc.x1 - pc.x0 > 0.7 && pc.z1 - pc.z0 > 0.7 && e[0] > 2.2 && libre((pc.x0 + pc.x1) / 2, (pc.z0 + pc.z1) / 2, 0.2); })
            .sort(function (a, b) { return a[0] - b[0]; }).slice(0, si ? 1 : 2).forEach(function (e) { e[1].milpa = true; milpa(e[1]); });
        });
        /* postes del telégrafo junto a la vía */
        postes = [];
        for (var tx = X0 + 0.35; tx < X1 - 0.3; tx += 0.8) {
          var tz = VIA + 0.2, ty = alto(tx, tz) * 0.3;
          caja(tx, tz, 0.011, 0.011, 0.36, D ? '#1a3550' : '#4a3823', 'casa', ty);
          caja(tx, tz, 0.006, 0.05, 0.008, D ? '#1a3550' : '#4a3823', 'casa', ty + 0.33);
          postes.push([tx, ty + 0.335, tz]);
        }
      }
      /* árbol (pirul o fresno): tronco y copa redondeada de pocas caras */
      function arbol(x, z, s, col, azar) {
        var y = alto(x, z) * 0.3, C = hex(col), tr = s * 0.55;
        caja(x, z, s * 0.08, s * 0.08, tr, D ? '#163047' : '#6b4a2b', 'casa', y);
        var cy = y + tr + s * 0.42, rx = s * (0.48 + azar() * 0.12), ry = s * 0.5, o = [x, cy, z], ring = [];
        for (var k = 0; k < 7; k++) { var a = k / 7 * 6.283 + azar(); ring.push(v(x + Math.cos(a) * rx, cy + (azar() - 0.5) * s * 0.1, z + Math.sin(a) * rx)); }
        var top = v(x, cy + ry, z), bot = v(x, cy - ry * 0.75, z), C2 = [C[0] * 0.86, C[1] * 0.86, C[2] * 0.86];
        for (var q = 0; q < 7; q++) { var q2 = (q + 1) % 7; triF(ring[q], ring[q2], top, o, C, 'casa'); triF(ring[q2], ring[q], bot, o, C2, 'casa'); }
        huellas.push({ x: x, z: z, w: rx * 0.8, d: rx * 0.8, h: tr + s * 0.75, y: y });
      }
      /* caja relativa a un sitio: (cx, cz) centro; dx, dz desplazamientos y medidas antes de escalar */
      function cj(cx, cz, dx, dz, w, d, h, col, y) { var x = cx + dx * E, z = cz + dz * E; caja(x, z, w * E, d * E, h * E, col, 'casa', (y == null ? base(x, z) : base(x, z) + y * E)); }
      function iglesia(cx, cz, dx, dz, k, cupula) {
        if (ENF) {
          /* nave con techo de dos aguas, torre con campanario y remate, y cúpula de ocho lados */
          var nx = cx + dx * E, nz = cz + (dz + 0.06 * k) * E, y0 = base(nx, nz), w = 0.2 * k * E, d = 0.11 * k * E, h = 0.16 * k * E;
          caja(nx, nz, w, d, h, PIEDRA, 'casa', y0);
          techo2(nx, nz, w * 0.94, d * 0.94, y0 + h, d * 0.55, TECHO);
          torre(cx + (dx + 0.15 * k) * E, cz + (dz - 0.07 * k) * E, k);
          if (cupula) { var ux = cx + (dx - 0.09 * k) * E, uz = cz + (dz + 0.06 * k) * E; cupula8(ux, uz, 0.075 * k * E, base(ux, uz) + h + d * 0.2, PIEDRA, TECHO); }
          return;
        }
        cj(cx, cz, dx, dz + 0.06 * k, 0.2 * k, 0.12 * k, 0.17 * k, PIEDRA);
        cj(cx, cz, dx + 0.13 * k, dz - 0.08 * k, 0.06 * k, 0.06 * k, 0.36 * k, PIEDRA);
        cj(cx, cz, dx + 0.13 * k, dz - 0.08 * k, 0.04 * k, 0.04 * k, 0.08 * k, TECHO, 0.36 * k);
        if (cupula) cj(cx, cz, dx - 0.08 * k, dz + 0.06 * k, 0.07 * k, 0.07 * k, 0.07 * k, TECHO, 0.17 * k);
      }
      function bandera(x, z) {
        var y = base(x, z), h = 0.5 * E;
        caja(x, z, 0.012 * E, 0.012 * E, h, D ? '#7e93aa' : '#4a3823', 'casa', y);
        tri(v(x, y + h, z), v(x, y + h - 0.15 * E, z), v(x + 0.22 * E, y + h - 0.06 * E, z), hex(ORO), 'maguey');
      }
      function camino(x0, z0, x1, z1) {
        var n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.26), col = hex(D ? '#38e6d4' : '#a9762f'), w = 0.055;
        var dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz), px = -dz / l * w, pz = dx / l * w;
        for (var i = 0; i < n; i++) {
          if (i % 3 === 2) continue;                       /* línea punteada, como en los mapas */
          var a = i / n, b = (i + 1) / n, xa = x0 + dx * a, za = z0 + dz * a, xb = x0 + dx * b, zb = z0 + dz * b;
          if (Math.hypot(xa - SOL.x, za - SOL.z) < 1.5 || Math.hypot(xa - LUNA.x, za - LUNA.z) < 1.1) continue;
          var ya = alto(xa, za) + 0.02, yb = alto(xb, zb) + 0.02;
          quad(v(xa - px, ya, za - pz), v(xa + px, ya, za + pz), v(xb + px, yb, zb + pz), v(xb - px, yb, zb - pz), col, 'via');
        }
      }
      /* caminos punteados: de cada municipio a la Calzada de los Muertos, el centro común del valle */
      if (ENF) {
        if (SITIOS.length > 1) camino(SITIOS[0].x + 1.0, SITIOS[0].z - 0.8, SITIOS[1].x - 1.1, SITIOS[1].z + 0.9);   /* el camino que une a los dos municipios */
        SITIOS.forEach(function (st) { enfoqueSitio(st, D, E, cj, iglesia, PIEDRA, TECHO, OSCURO, ORO, VERDE, { base: base, techo2: techo2, arbol: arbol, torre: torre, cupula8: cupula8, pirul: pirul }); bandera(st.x + 0.62 * E, st.z - 0.62 * E); });
        floraValle();
        return;
      }
      SITIOS.forEach(function (st) { camino(st.x, st.z, st.x < 0 ? -0.42 : 0.42, Math.max(LUNA.z + 1.2, Math.min(3.2, st.z * 0.5))); });
      SITIOS.forEach(function (st) {
        var x = st.x, z = st.z;
        if (st.id === 'tecamac') {               /* capillas: una grande y dos pequeñas */
          iglesia(x, z, 0, 0, 1.1, false); iglesia(x, z, -0.3, 0.26, 0.65, false); iglesia(x, z, 0.26, 0.3, 0.65, false);
          if (ENF_3D) {                          /* más capillas de sus pueblos originarios y el magueyal de San Pablo Tecalco (Feria del Pulque) */
            iglesia(x, z, -0.42, -0.22, 0.55, false); iglesia(x, z, 0.4, -0.3, 0.55, false); iglesia(x, z, -0.05, 0.5, 0.55, true);
            var azT = azarCon(53); for (var mt = 0; mt < 5; mt++) maguey(x + (0.55 + azT() * 0.3) * E, z + (0.15 + azT() * 0.35) * E, 0.12 * E, hex(VERDE), azT);
          }
        } else if (st.id === 'acolman') {        /* exconvento: templo con cúpula, claustro y barda del atrio */
          iglesia(x, z, 0, -0.08, 1.3, true);
          cj(x, z, -0.27, -0.02, 0.12, 0.12, 0.12, PIEDRA);
          [[0, 0.3, 0.3, 0.015], [0, -0.33, 0.3, 0.015], [-0.3, -0.015, 0.015, 0.32], [0.3, -0.015, 0.015, 0.32]].forEach(function (q) { cj(x, z, q[0], q[1], q[2], q[3], 0.04, TECHO); });
        } else if (st.id === 'otumba') {         /* burros de la feria y su iglesia */
          [[-0.18, 0.1, 1], [0.04, -0.02, -1], [0.22, 0.18, 1]].forEach(function (q) {
            var col = D ? '#5b86a8' : '#8a7a68', f = q[2], bx = q[0], bz = q[1];
            [[-0.04, -0.018], [0.04, -0.018], [-0.04, 0.018], [0.04, 0.018]].forEach(function (pt) { cj(x, z, bx + pt[0], bz + pt[1], 0.008, 0.008, 0.055, col); });
            cj(x, z, bx, bz, 0.065, 0.028, 0.045, col, 0.055);
            cj(x, z, bx + 0.075 * f, bz, 0.022, 0.018, 0.055, col, 0.08);
            cj(x, z, bx + 0.095 * f, bz, 0.028, 0.016, 0.02, col, 0.12);
          });
          iglesia(x, z, -0.05, -0.3, 0.7, true);
        } else if (st.id === 'axapusco') {       /* hacienda pulquera: casco, tinacal, chimenea y magueyes */
          [[0, -0.22, 0.24, 0.02], [0, 0.22, 0.24, 0.02], [-0.24, 0, 0.02, 0.22], [0.24, 0, 0.02, 0.22]].forEach(function (q) { cj(x, z, q[0], q[1], q[2], q[3], 0.09, PIEDRA); });
          cj(x, z, -0.09, -0.09, 0.12, 0.09, 0.15, PIEDRA); cj(x, z, -0.09, -0.09, 0.13, 0.1, 0.025, TECHO, 0.15);
          cj(x, z, 0.1, 0.09, 0.1, 0.08, 0.08, TECHO);
          cj(x, z, 0.17, -0.14, 0.02, 0.02, 0.28, OSCURO);
          var az = azarCon(17); for (var m = 0; m < 6; m++) maguey(x - 0.45 * E + az() * 0.9 * E, z + 0.32 * E + az() * 0.18 * E, 0.13 * E, hex(VERDE), az);
        } else if (st.id === 'nopaltepec') {     /* arcos del acueducto */
          var ang = -0.5, ux = Math.cos(ang), uz = Math.sin(ang);
          for (var a = -4; a <= 4; a++) cj(x, z, ux * a * 0.13, uz * a * 0.13, 0.022, 0.028, 0.32 - Math.abs(a) * 0.018, PIEDRA);
          for (var c2 = -4; c2 < 4; c2++) cj(x, z, ux * (c2 + 0.5) * 0.13, uz * (c2 + 0.5) * 0.13, 0.075, 0.03, 0.045, PIEDRA, 0.28 - Math.abs(c2 + 0.5) * 0.018);
        } else if (st.id === 'sanmartin') {      /* su iglesia al pie del Cerro Gordo, entre nopales */
          iglesia(x, z, 0, 0, 1, true);
          var az2 = azarCon(23); for (var t = 0; t < 4; t++) { var nx = -0.28 + az2() * 0.56, nz = 0.22 + az2() * 0.14; cj(x, z, nx, nz, 0.024, 0.01, 0.07, VERDE); cj(x, z, nx + 0.024, nz, 0.018, 0.009, 0.05, VERDE, 0.06); }
        } else if (st.id === 'temascalapa') {    /* magueyal en surcos y su tinacal */
          var az3 = azarCon(41);
          for (var r = 0; r < 3; r++) for (var q = 0; q < 4; q++) maguey(x + (-0.4 + q * 0.24) * E, z + (-0.3 + r * 0.26) * E, (0.15 + az3() * 0.03) * E, hex(VERDE), az3);
          cj(x, z, 0.5, 0.05, 0.1, 0.07, 0.09, PIEDRA); cj(x, z, 0.5, 0.05, 0.11, 0.08, 0.02, TECHO, 0.09);
          if (ENF_3D) iglesia(x, z, 0.12, 0.62, 1, true);   /* la parroquia de San Francisco de Asís, en la cabecera */
        }
        bandera(x + (st.id === 'temascalapa' ? 0.62 : 0.36) * E, z - 0.26 * E);
      });
    }
    /* Tecámac y Temascalapa a detalle (solo con el enfoque) */
    function enfoqueSitio(st, D, E, cj, iglesia, PIEDRA, TECHO, OSCURO, ORO, VERDE, H) {
      var base = H.base, techo2 = H.techo2, arbol = H.arbol, torre = H.torre, cupula8 = H.cupula8, pirul = H.pirul;
      var x = st.x, z = st.z, CASA = D ? '#1e3a57' : '#cbb79a', ADOBE = D ? '#24405e' : '#b98f62', MILPA = D ? '#1f5a4a' : '#8f9a52';
      function casitas(semilla, n, cx, cz, r) {
        var az = azarCon(semilla); n = Math.max(3, Math.round(n * fEpoca()));     /* el pueblo crece con los años */
        for (var k = 0; k < n; k++) {
          var ang = az() * 6.283, d = r * (0.55 + az() * 0.45), w = 0.05 + az() * 0.03, h = 0.05 + az() * 0.04, col = az() < 0.5 ? CASA : ADOBE;
          var hx = x + (cx + Math.cos(ang) * d) * E, hz = z + (cz + Math.sin(ang) * d) * E, y0 = base(hx, hz), ww = w * E, dd = (k % 3 ? w * 0.9 : w * 1.35) * E, hh = h * E;
          caja(hx, hz, ww, dd, hh, col, 'casa', y0);
          if (az() < 0.62 || (epoca && epoca < 1970)) techo2(hx, hz, ww * 0.92, dd * 0.92, y0 + hh, Math.min(ww, dd) * 0.5, TECHO);            /* techo de teja (antes de 1970, todas) */
          else caja(hx, hz, ww * 0.95, dd * 0.95, 0.008 * E, D ? '#2c4a68' : '#e6d8b8', 'casa', y0 + hh);          /* azotea con pretil */
        }
      }
      /* calles de la cabecera: dos ejes que cruzan la plaza */
      function calles(cx, cz, largo, ang) {
        largo *= epoca && epoca < 1940 ? 0.6 : epoca && epoca < 1970 ? 0.8 : 1;
        var col = hex(D ? '#1a3550' : '#e2d2a7'), ux = Math.cos(ang), uz = Math.sin(ang);
        [[ux, uz], [-uz, ux]].forEach(function (u) {
          var w = 0.022 * E, px = -u[1] * w, pz = u[0] * w;
          for (var s = -1; s < 1; s += 0.25) {
            var xa = x + (cx + u[0] * largo * s) * E, za = z + (cz + u[1] * largo * s) * E, xb = x + (cx + u[0] * largo * (s + 0.25)) * E, zb = z + (cz + u[1] * largo * (s + 0.25)) * E;
            quad(v(xa - px, alto(xa, za) + 0.012, za - pz), v(xa + px, alto(xa, za) + 0.012, za + pz), v(xb + px, alto(xb, zb) + 0.012, zb + pz), v(xb - px, alto(xb, zb) + 0.012, zb - pz), col, 'via');
          }
        });
      }
      var ARBOL = D ? '#1d5560' : '#6f7d43', ARBOL2 = D ? '#24646c' : '#7f8a4a';
      function arboleda(semilla, n, cx, cz, r0, r1) {
        var az = azarCon(semilla); if (ahorro()) n = Math.ceil(n / 2);     /* con calidad baja, menos árboles */
        for (var k = 0; k < n; k++) { var a = az() * 6.283, dd = (r0 + az() * (r1 - r0)); arbol(x + (cx + Math.cos(a) * dd) * E, z + (cz + Math.sin(a) * dd) * E, (0.1 + az() * 0.04) * E, az() < 0.5 ? ARBOL : ARBOL2, az); }
      }
      if (st.id === 'tecamac') {
        /* plaza: parroquia grande con dos torres y cúpula, y el quiosco */
        cj(x, z, 0, 0, 0.3, 0.3, 0.012, D ? '#24405e' : '#e3d3a8');                     /* la plaza */
        iglesia(x, z, -0.06, -0.12, 1.5, true);
        torre(x - 0.285 * E, z - 0.225 * E, 1.5);                                                         /* segunda torre */
        /* atrio con su barda y la entrada al frente */
        [[-0.06, -0.39, 0.46, 0.01], [-0.52, -0.12, 0.01, 0.27], [0.4, -0.12, 0.01, 0.27], [-0.34, 0.15, 0.18, 0.01], [0.22, 0.15, 0.18, 0.01]].forEach(function (b) { cj(x, z, b[0], b[1], b[2], b[3], 0.028, PIEDRA); });
        /* quiosco de ocho columnas con su techo */
        (function () { var qx = x + 0.16 * E, qz = z + 0.3 * E, qy = base(qx, qz), qr = 0.06 * E;
          caja(qx, qz, qr * 1.15, qr * 1.15, 0.014 * E, D ? '#2a4a6a' : '#e9dcbc', 'casa', qy);
          for (var k = 0; k < 8; k++) { var a = k / 8 * 6.283; caja(qx + Math.cos(a) * qr, qz + Math.sin(a) * qr, 0.005 * E, 0.005 * E, 0.05 * E, PIEDRA, 'casa', qy + 0.014 * E); }
          cupula8(qx, qz, qr * 1.15, qy + 0.064 * E, TECHO, TECHO); })();
        /* portales frente a la plaza */
        (function () { var px = x + 0.47 * E, pz = z + 0.32 * E, py = base(px, pz);
          caja(px + 0.05 * E, pz, 0.04 * E, 0.2 * E, 0.085 * E, CASA, 'casa', py); techo2(px + 0.05 * E, pz, 0.04 * E, 0.2 * E, py + 0.085 * E, 0.03 * E, TECHO);
          for (var k = 0; k < 6; k++) caja(px - 0.015 * E, pz - 0.18 * E + k * 0.072 * E, 0.005 * E, 0.005 * E, 0.06 * E, PIEDRA, 'casa', py);
          caja(px, pz, 0.025 * E, 0.205 * E, 0.006 * E, TECHO, 'casa', py + 0.06 * E); })();
        /* las capillas de sus pueblos originarios, alrededor de la cabecera */
        for (var i = 0; i < 7; i++) { var a = i / 7 * 6.283 + 0.4; iglesia(x, z, Math.cos(a) * 0.68, Math.sin(a) * 0.62, 0.55, i % 3 === 0); }
        calles(0, 0, 0.5, 0.12);
        (function () { var az = azarCon(808); for (var g = 0; g < Math.round(26 * fEpoca()); g++) { var a = az() * 6.283, dd = 0.05 + az() * 0.3; var gx = x + Math.cos(a) * dd * E, gz = z + Math.sin(a) * dd * E; gente.push([gx, base(gx, gz), gz, Math.floor(az() * 5)]); } })();
        casitas(61, 26, 0, 0, 0.42);
        arbol(x + 0.06 * E, z + 0.06 * E, 0.075 * E, ARBOL, azarCon(5)); arbol(x - 0.08 * E, z + 0.12 * E, 0.07 * E, ARBOL2, azarCon(6));   /* fresnos de la plaza */
        arboleda(201, 9, 0, 0, 0.82, 1.0);
        /* el magueyal de San Pablo Tecalco (Feria del Pulque) */
        var azT = azarCon(53); for (var m = 0; m < 7; m++) maguey(x + (0.7 + azT() * 0.25) * E, z + (0.25 + azT() * 0.35) * E, 0.11 * E, hex(VERDE), azT);
      } else if (st.id === 'temascalapa') {
        /* magueyal en surcos */
        var az = azarCon(41);
        for (var r = 0; r < 4; r++) for (var q = 0; q < 6; q++) maguey(x + (-0.62 + q * 0.2) * E, z + (0.1 + r * 0.17) * E, (0.12 + az() * 0.03) * E, hex(VERDE), az, (r === 1 && q === 4) || (r === 3 && q === 1));
        /* casco de hacienda pulquera: patio, casa grande, tinacal largo, trojes y chimenea */
        (function () { var hx = x + 0.66 * E, hz = z + 0.34 * E, hy = base(hx, hz), A = 0.2 * E, PI = PIEDRA;
          [[0, -A, A, 0.008 * E], [0, A, A, 0.008 * E], [-A, 0, 0.008 * E, A], [A, 0, 0.008 * E, A]].forEach(function (b) { caja(hx + b[0], hz + b[1], b[2], b[3], 0.04 * E, PI, 'casa', hy); });
          caja(hx - A * 0.55, hz, 0.06 * E, 0.16 * E, 0.08 * E, CASA, 'casa', hy); techo2(hx - A * 0.55, hz, 0.06 * E, 0.16 * E, hy + 0.08 * E, 0.04 * E, TECHO);          /* casa grande */
          caja(hx + A * 0.45, hz - A * 0.55, 0.11 * E, 0.04 * E, 0.065 * E, ADOBE, 'casa', hy); techo2(hx + A * 0.45, hz - A * 0.55, 0.11 * E, 0.04 * E, hy + 0.065 * E, 0.03 * E, TECHO);   /* tinacal */
          caja(hx + A * 0.45, hz + A * 0.5, 0.07 * E, 0.045 * E, 0.07 * E, ADOBE, 'casa', hy); techo2(hx + A * 0.45, hz + A * 0.5, 0.07 * E, 0.045 * E, hy + 0.07 * E, 0.035 * E, TECHO); /* troje */
          caja(hx + A * 0.85, hz + A * 0.05, 0.012 * E, 0.012 * E, 0.2 * E, D ? '#2a4a6a' : '#8a5a34', 'casa', hy);                                                         /* chimenea */
          caja(hx, hz + A, 0.035 * E, 0.012 * E, 0.07 * E, PI, 'casa', hy); })();
        /* la parroquia de San Francisco de Asís con su atrio */
        iglesia(x, z, 0.02, -0.38, 1.4, true);
        [[0.02, -0.08, 0.3, 0.012], [-0.28, -0.3, 0.012, 0.22], [0.32, -0.3, 0.012, 0.22]].forEach(function (b) { cj(x, z, b[0], b[1], b[2], b[3], 0.035, TECHO); });

        calles(0.02, -0.3, 0.42, -0.08);
        (function () { var az = azarCon(909); for (var g = 0; g < Math.round(16 * fEpoca()); g++) { var a = az() * 6.283, dd = 0.05 + az() * 0.25; var gx = x + (0.02 + Math.cos(a) * dd) * E, gz = z + (-0.2 + Math.sin(a) * dd) * E; gente.push([gx, base(gx, gz), gz, Math.floor(az() * 5)]); } })();
        casitas(77, 18, 0.05, -0.38, 0.5);
        arboleda(303, 8, 0.05, -0.38, 0.75, 0.95);
      }
    }
    function piramide(P, D) {
      var piedra = hex(D ? '#1b3048' : '#bba27a'), th = P.h / P.n, m = P.m, y = alto(P.x, P.z) * 0.3;
      for (var k = 0; k < P.n; k++) {
        var b0 = m, b1 = m * 0.9, y0 = y, y1 = y + th;
        var A = [v(P.x - b0, y0, P.z + b0), v(P.x + b0, y0, P.z + b0), v(P.x + b0, y0, P.z - b0), v(P.x - b0, y0, P.z - b0)];
        var B = [v(P.x - b1, y1, P.z + b1), v(P.x + b1, y1, P.z + b1), v(P.x + b1, y1, P.z - b1), v(P.x - b1, y1, P.z - b1)];
        for (var s = 0; s < 4; s++) { var s2 = (s + 1) % 4; quad(A[s], A[s2], B[s2], B[s], piedra, 'piedra'); }
        m = b1 * 0.86; y = y1;
        if (k === P.n - 1) quad(B[0], B[1], B[2], B[3], piedra, 'piedra');
        else { var C = [v(P.x - m, y, P.z + m), v(P.x + m, y, P.z + m), v(P.x + m, y, P.z - m), v(P.x - m, y, P.z - m)]; for (var r = 0; r < 4; r++) { var r2 = (r + 1) % 4; quad(B[r], B[r2], C[r2], C[r], piedra, 'piedra'); } }
      }
      var esc = hex(D ? '#24405e' : '#d3bf96'), y0e = alto(P.x, P.z) * 0.3;
      if (P.x > 0.5) quad(v(P.x - P.m - 0.02, y0e, P.z - 0.18), v(P.x - P.m - 0.02, y0e, P.z + 0.18), v(P.x - 0.05, P.h + 0.02, P.z + 0.08), v(P.x - 0.05, P.h + 0.02, P.z - 0.08), esc, 'esc');
      else quad(v(P.x - 0.16, y0e, P.z + P.m + 0.02), v(P.x + 0.16, y0e, P.z + P.m + 0.02), v(P.x + 0.07, P.h + 0.02, P.z + 0.05), v(P.x - 0.07, P.h + 0.02, P.z + 0.05), esc, 'esc');
    }
    function caja(x, z, w, d, h, color, tipo, y0) {
      var col = typeof color === 'string' ? hex(color) : color; y0 = y0 == null ? alto(x, z) * 0.3 : y0; var y1 = y0 + h;
      if (ENF && tipo === 'casa' && h > 0.03 && dest === tris) huellas.push({ x: x, z: z, w: w, d: d, h: h, y: y0 });
      var A = [v(x - w, y0, z + d), v(x + w, y0, z + d), v(x + w, y0, z - d), v(x - w, y0, z - d)];
      var B = [v(x - w * 0.92, y1, z + d * 0.92), v(x + w * 0.92, y1, z + d * 0.92), v(x + w * 0.92, y1, z - d * 0.92), v(x - w * 0.92, y1, z - d * 0.92)];
      for (var s = 0; s < 4; s++) { var s2 = (s + 1) % 4; quad(A[s], A[s2], B[s2], B[s], col, tipo || 'piedra'); }
      quad(B[0], B[1], B[2], B[3], col, tipo || 'piedra');
    }
    function via(D) {
      var col = hex(D ? '#2a4a66' : '#5b4630'), y = 0.03;
      for (var x = X0; x < X1 - 0.01; x += 1) {
        var xb = Math.min(X1, x + 1);
        [-0.06, 0.06].forEach(function (o) { quad(v(x, alto(x, VIA + o) + y, VIA + o - 0.015), v(x, alto(x, VIA + o) + y, VIA + o + 0.015), v(xb, alto(xb, VIA + o) + y, VIA + o + 0.015), v(xb, alto(xb, VIA + o) + y, VIA + o - 0.015), col, 'via'); });
      }
    }
    function maguey(x, z, s, col, azar, quiote) {
      var y = alto(x, z);
      if (!ENF) {
        for (var k = 0; k < 6; k++) {
          var ang = k / 6 * Math.PI * 2 + azar() * 0.3, px = Math.cos(ang), pz = Math.sin(ang);
          tri(v(x - pz * 0.03, y, z + px * 0.03), v(x + pz * 0.03, y, z - px * 0.03), v(x + px * s, y + s * 1.5, z + pz * s), col, 'maguey');
        }
        return;
      }
      /* maguey pulquero: pencas anchas que se abren en roseta, en dos tonos, unas más paradas que otras */
      var col2 = [col[0] * 0.8, col[1] * 0.86, col[2] * 0.86], n = 8;
      for (var k2 = 0; k2 < n; k2++) {
        var a = k2 / n * 6.283 + azar() * 0.4, ux = Math.cos(a), uz = Math.sin(a), px2 = -uz, pz2 = ux, alza = (k2 % 2 ? 1.25 : 0.85) * (0.85 + azar() * 0.3);
        var ancho = s * 0.2, b0 = v(x, y, z), m1 = v(x + ux * s * 0.45 + px2 * ancho, y + s * 0.55 * alza, z + uz * s * 0.45 + pz2 * ancho),
            m2 = v(x + ux * s * 0.45 - px2 * ancho, y + s * 0.55 * alza, z + uz * s * 0.45 - pz2 * ancho), punta = v(x + ux * s, y + s * 1.25 * alza, z + uz * s);
        tri(b0, m1, punta, k2 % 2 ? col : col2, 'maguey'); tri(b0, punta, m2, k2 % 2 ? col2 : col, 'maguey');
      }
      if (quiote) {     /* el quiote: el tallo alto que echa el maguey al final de su vida, con sus flores amarillas */
        var hq = s * 4.2, D2 = digital();
        caja(x, z, s * 0.035, s * 0.035, hq, D2 ? '#3a7f6f' : '#7d7038', 'casa', y);
        for (var fq = 0; fq < 4; fq++) { var fy = y + hq * (0.62 + fq * 0.11), fa = fq * 1.7; caja(x + Math.cos(fa) * s * 0.16, z + Math.sin(fa) * s * 0.16, s * 0.07, s * 0.05, s * 0.06, D2 ? '#d9b24c' : '#e0b443', 'casa', fy); }
      }
    }
    function magueyes(D, cuantos) {
      var col = hex(D ? '#2a6b74' : '#7d7b48'), azar = azarCon(7);
      var n = Math.round((movilV ? 16 : 30) * cuantos), hechos = 0, intentos = 0;
      while (hechos < n && intentos++ < 500) {
        var x = X0 + 0.5 + azar() * (X1 - X0 - 1), z = Z0 + 2.4 + azar() * (Z1 - Z0 - 3);
        if (!libre(x, z, 0.1)) continue;
        maguey(x, z, 0.16 + azar() * 0.08, col, azar, ENF && hechos % 7 === 3); hechos++;
      }
    }
    /* 3. el valle década por década: haciendas, pueblos, carretera y mancha urbana */
    function crecimiento(D, crec) {
      var CASA = D ? '#1e3a57' : '#cbb79a', TECHO = D ? '#2b5276' : '#a5694a', GRIS = D ? '#24405e' : '#a8a092', azar = azarCon(31);
      magueyes(D, 1 - crec * 0.75);
      /* cascos de hacienda (desde 1905) */
      [[-4.1, 1.6], [3.9, 1.2], [-3.2, -2.4]].forEach(function (h) {
        if (!libre(h[0], h[1])) return;
        caja(h[0], h[1], 0.42, 0.06, 0.16, D ? '#1a3350' : '#b9a27c', 'casa'); caja(h[0], h[1] + 0.4, 0.42, 0.06, 0.16, D ? '#1a3350' : '#b9a27c', 'casa');
        caja(h[0] - 0.38, h[1] + 0.2, 0.06, 0.2, 0.16, D ? '#1a3350' : '#b9a27c', 'casa'); caja(h[0] + 0.38, h[1] + 0.2, 0.06, 0.2, 0.16, D ? '#1a3350' : '#b9a27c', 'casa');
        caja(h[0] + 0.1, h[1] + 0.2, 0.1, 0.1, 0.36, TECHO, 'casa');
      });
      /* pueblos que crecen alrededor de su plaza (cada casa tiene siempre el mismo lugar, así al cambiar de década solo brotan las nuevas) */
      [[-3.2, 3.4], [3.6, -2.8], [-4.8, -0.6], [4.4, 3.9]].forEach(function (cen, i) {
        var n = Math.round(5 + crec * 22), r = 0.55 + 1.1;
        caja(cen[0], cen[1], 0.11, 0.11, 0.42, TECHO, 'casa');               /* iglesia */
        var az = azarCon(101 + i * 17);
        for (var k = 0; k < 27; k++) {
          var ang = az() * 6.283, d = 0.3 + Math.sqrt(az()) * r * (0.35 + 0.65 * k / 27), x = cen[0] + Math.cos(ang) * d, z = cen[1] + Math.sin(ang) * d;
          var w = 0.07 + az() * 0.04, dd = 0.07 + az() * 0.04, hh = 0.09 + az() * 0.06, colr = az() < 0.5 ? CASA : TECHO;
          if (k >= n || !libre(x, z)) continue;
          clave = 'p' + i + '-' + k; claveY = alto(x, z) * 0.3;
          caja(x, z, w, dd, hh, colr, 'casa');
          clave = null;
        }
      });
      /* carretera (desde 1950) */
      if (anio >= 1950) {
        var zc = 2.3, ancho = 0.11;
        for (var x = X0; x < X1 - 0.01; x += 0.5) { var xb = x + 0.5; if (Math.abs(x) < 0.7) continue; quad(v(x, alto(x, zc) + 0.02, zc - ancho), v(x, alto(x, zc) + 0.02, zc + ancho), v(xb, alto(xb, zc) + 0.02, zc + ancho), v(xb, alto(xb, zc) + 0.02, zc - ancho), hex(GRIS), 'via'); }
      }
      /* mancha urbana desde el suroeste (desde 1965) */
      if (anio >= 1965) {
        var rad = (anio - 1965) / 25 * 5.2;
        for (var gx = X0 + 0.3; gx < X1; gx += 0.34) for (var gz = Z1 - 0.3; gz > Z0; gz -= 0.34) {
          var az2 = azarCon(Math.round((gx + 10) * 97) * 131 + Math.round((gz + 10) * 89));
          az2(); var salto = az2() < 0.18, ox = (az2() - 0.5) * 0.08, oz = (az2() - 0.5) * 0.08, hu = 0.08 + az2() * 0.12, cu = az2() < 0.6 ? CASA : GRIS;
          var dd2 = Math.hypot(gx - X0, (gz - Z1) * 1.2);
          if (dd2 > rad || salto || !libre(gx, gz, 0.15)) continue;
          clave = 'u' + gx.toFixed(2) + ',' + gz.toFixed(2); claveY = alto(gx, gz) * 0.3;
          caja(gx + ox, gz + oz, 0.11, 0.11, hu, cu, 'casa');
          clave = null;
        }
      }
    }

    /* ---- 2. cielo y luz según la hora (y la temporada) ---- */
    var cielo = null, horaForzada = null, temporada = op.temporada ? TEMPORADA : '';
    function calcularCielo() {
      var hv = horaValle(), h = horaForzada != null ? horaForzada : hv.h + hv.m / 60, D = digital();
      var fase = h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 20 ? 'atardecer' : 'noche';
      if (temporada === 'equinoccio' && fase === 'noche') fase = 'amanecer';
      var noche = fase === 'noche', a = Math.max(0.12, Math.min(Math.PI - 0.12, (h - 6) / 12 * Math.PI));
      var dir = noche ? norma([-0.5, 0.75, 0.45]) : norma([Math.cos(a), Math.max(0.18, Math.sin(a)), 0.55]);
      var C = D ? {
        amanecer: ['#14203a', '#2c3c5e', [1.0, 0.85, 0.8], 0.42, 0.62], dia: ['#0b1a30', '#173253', [0.85, 1.0, 1.05], 0.5, 0.65],
        atardecer: ['#1b1631', '#3d2543', [1.05, 0.8, 0.85], 0.42, 0.6], noche: ['#02050c', '#0a1424', [0.7, 0.85, 1.1], 0.36, 0.42]
      }[fase] : {
        amanecer: ['#e3bf98', '#f3e0bd', [1.06, 0.92, 0.82], 0.5, 0.62], dia: ['#e6d3aa', '#f5ebd2', [1.0, 0.98, 0.94], 0.55, 0.62],
        atardecer: ['#cf8a55', '#f0c58c', [1.12, 0.86, 0.68], 0.46, 0.64], noche: ['#272033', '#4b3b42', [0.72, 0.78, 1.0], 0.36, 0.34]
      }[fase];
      cielo = { h: h, fase: fase, arriba: C[0], abajo: C[1], tinte: C[2], amb: C[3], dif: C[4], dir: dir, noche: noche, D: D, estrellas: noche || (D && fase !== 'dia') };
      calcularClima(); sombrear();
    }
    var brillo = 0;
    function tono(t) {
      var l = Math.max(0, punto(t.n, cielo.dir)), k = cielo.amb + cielo.dif * l;
      if (t.tipo === 'lado') k = cielo.amb * 0.9 + cielo.dif * 0.25 * l;
      if (t.tipo === 'agua') k = cielo.amb + cielo.dif * 0.55;
      /* de noche la luna platea un poco las pirámides */
      if (cielo.noche && (t.tipo === 'piedra' || t.tipo === 'esc')) k += 0.1;
      var r = t.base[0] * k * cielo.tinte[0], g = t.base[1] * k * cielo.tinte[1], b = t.base[2] * k * cielo.tinte[2];
      if (lluvia && !cielo.noche) { var gr = (r + g + b) / 3; r = lerp(r, gr, 0.3) * 0.9; g = lerp(g, gr, 0.3) * 0.9; b = lerp(b, gr, 0.3) * 0.92; }
      if (brillo > 0 && (t.tipo === 'piedra' || t.tipo === 'esc')) { var o = cielo.D ? [56, 230, 212] : [241, 195, 90]; r += (o[0] - r) * brillo * 0.8; g += (o[1] - g) * brillo * 0.8; b += (o[2] - b) * brillo * 0.8; }
      return 'rgb(' + Math.min(255, r | 0) + ',' + Math.min(255, g | 0) + ',' + Math.min(255, b | 0) + ')';
    }
    /* 4 (tercera tanda). sombras de las pirámides: se calculan cuando cambia la luz */
    var sombras = [];
    function casco(pts) {
      pts.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      function vuelta(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
      var abajo = [], arriba = [];
      pts.forEach(function (p) { while (abajo.length >= 2 && vuelta(abajo[abajo.length - 2], abajo[abajo.length - 1], p) <= 0) abajo.pop(); abajo.push(p); });
      for (var i = pts.length - 1; i >= 0; i--) { var p = pts[i]; while (arriba.length >= 2 && vuelta(arriba[arriba.length - 2], arriba[arriba.length - 1], p) <= 0) arriba.pop(); arriba.push(p); }
      abajo.pop(); arriba.pop(); return abajo.concat(arriba);
    }
    var sombrasCasas = [];
    function calcularSombras() {
      sombras = []; sombrasCasas = [];
      var L = cielo.dir; if (L[1] < 0.05) return;
      /* cada edificio y árbol proyecta su sombra según la hora (se calcula solo cuando cambia la luz) */
      if (ENF && huellas.length) {
        var hl0 = Math.hypot(L[0], L[2]) || 1, k0 = Math.min(1 / Math.max(L[1], 0.2), 2.4) * Math.sqrt(1 - L[1] * L[1]);
        huellas.forEach(function (hu) {
          var dx = -L[0] / hl0 * hu.h * k0, dz = -L[2] / hl0 * hu.h * k0, pts = [];
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) { var px = hu.x + s[0] * hu.w, pz = hu.z + s[1] * hu.d; pts.push([px, pz]); pts.push([px + dx, pz + dz]); });
          sombrasCasas.push({ y: hu.y + 0.014, pts: casco(pts) });
        });
      }
      (ENF ? [] : [SOL, LUNA]).forEach(function (P) {
        var y0 = alto(P.x, P.z) * 0.3, m = P.m, top = P.m * Math.pow(0.9 * 0.86, P.n - 1) * 0.9, pts = [];
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s) {
          pts.push([P.x + s[0] * m, P.z + s[1] * m]);
          var tx = P.x + s[0] * top, tz = P.z + s[1] * top, largo = Math.min(P.h / L[1], P.h * 2.6);
          var hx = L[0], hz = L[2], hl = Math.hypot(hx, hz) || 1;
          pts.push([tx - hx / hl * largo * Math.sqrt(1 - L[1] * L[1]), tz - hz / hl * largo * Math.sqrt(1 - L[1] * L[1])]);
        });
        sombras.push({ y: y0 + 0.012, pts: casco(pts).map(function (q) { return [Math.max(X0, Math.min(X1, q[0])), Math.max(Z0, Math.min(Z1, q[1]))]; }) });
      });
    }
    var cacheCv = null, cacheCtx = null, cacheClave = '', version = 0;
    function sombrear() { tris.forEach(function (t) { t.col = tono(t); }); calcularSombras(); version++; }

    /* ---- 2 (segunda tanda). el tren de vapor que cruza por el sur ---- */
    var trenEntra = null, pTren = null, humo = [], trenX = null, ruedas = [], faro = null, ventanas = [], trenVentY = 0, trenAvance = 0, trenS = 1;
    function tren(ahora, dyn) {
      trenX = null; ruedas = []; faro = null; ventanas = [];
      if (!op.tren || ahorro()) return;
      var D = digital(), mover = nivel() >= 2, ciclo = 26000;
      var p = mover ? ((ahora % ciclo) / ciclo) : (ENF ? 0.6 : 0.32);
      /* al «Entrar a las salas» el tren cruza la maqueta mientras la cámara se acerca */
      if (trenEntra && mover) {
        if (trenEntra.p0 == null) trenEntra.p0 = p > 0.22 && p < 0.8 ? p : 0.18;
        p = Math.min(1, trenEntra.p0 + (ahora - trenEntra.t0) / 1000 * 0.5);
      }
      var x = lerp(X0 - 2.2, X1 + 0.6, p);
      /* 8 (cuarta pasada). el tren silba al entrar a la maqueta (solo si los sonidos de la portada están encendidos) */
      if (mover && pTren != null && pTren < 0.16 && p >= 0.16 && visible && !document.hidden) Sonido.silbato();
      pTren = mover ? p : null;
      dest = dyn; ruedas = []; faro = null; ventanas = [];
      /* TREN DE VAPOR (como los del Ferrocarril Mexicano): locomotora con caldera, domo, chimenea de campana,
         cabina, faro y quitapiedras; ténder con carbón; un coche de pasajeros y un carro pulquero.
         Las ruedas con sus bielas se pintan aparte, encima, y giran según lo que avanza el tren. */
      var C = D ? { neg: '#0b2233', cab: '#1f5a6a', oro: '#38e6d4', ten: '#123044', coche: '#17465a', techo: '#0e2d3e', pulque: '#1f4f63', marco: '#08192a' }
                : { neg: '#2a1e12', cab: '#7a2f1f', oro: '#c9932f', ten: '#3a2a1a', coche: '#3f5a3a', techo: '#4a3823', pulque: '#8a5a34', marco: '#1e150c' };
      var S = ENF ? 1.45 : 1;          /* en la maqueta del enfoque el tren va un poco más grande para que se luzca */
      var yR = alto(x, VIA) + 0.04, dentro = function (a, b) { return x + (a - x) * S > X0 + 0.06 && x + (b - x) * S < X1 - 0.06; }, noche = cielo && cielo.noche;
      function caldera(x0, x1, cy, rad, col, frente) {
        var P0 = [], P1 = [], o = [(x0 + x1) / 2, cy, VIA], Cc = hex(col), Cf = hex(frente);
        for (var k = 0; k < 8; k++) { var a = k / 8 * 6.283 + 0.39; P0.push(v(x0, cy + Math.sin(a) * rad, VIA + Math.cos(a) * rad)); P1.push(v(x1, cy + Math.sin(a) * rad, VIA + Math.cos(a) * rad)); }
        for (var q = 0; q < 8; q++) { var q2 = (q + 1) % 8; triF(P0[q], P0[q2], P1[q2], o, Cc, 'tren'); triF(P0[q], P1[q2], P1[q], o, Cc, 'tren'); }
        var fc = v(x1 + 0.004, cy, VIA); for (var q3 = 0; q3 < 8; q3++) triF(P1[q3], P1[(q3 + 1) % 8], fc, o, Cf, 'tren');
      }
      /* locomotora (el frente va hacia +x) */
      if (dentro(x - 0.48, x + 0.1)) {
        caja(x - 0.22, VIA, 0.25, 0.075, 0.035, C.marco, 'tren', yR + 0.05);                    /* bastidor */
        caldera(x - 0.3, x - 0.01, yR + 0.15, 0.062, C.neg, C.marco);                          /* caldera */
        caja(x - 0.03, VIA, 0.02, 0.064, 0.115, C.marco, 'tren', yR + 0.085);                   /* caja de humo */
        caja(x - 0.07, VIA, 0.021, 0.021, 0.085, C.neg, 'tren', yR + 0.205);                    /* chimenea */
        caja(x - 0.07, VIA, 0.036, 0.036, 0.024, C.neg, 'tren', yR + 0.29);                     /* campana */
        caja(x - 0.17, VIA, 0.026, 0.026, 0.034, C.oro, 'tren', yR + 0.205);                    /* domo de vapor (latón) */
        caja(x - 0.24, VIA, 0.014, 0.014, 0.03, C.oro, 'tren', yR + 0.205);                     /* silbato */
        caja(x - 0.385, VIA, 0.075, 0.084, 0.165, C.cab, 'tren', yR + 0.085);                   /* cabina */
        caja(x - 0.385, VIA, 0.092, 0.1, 0.016, C.marco, 'tren', yR + 0.25);                    /* techo de la cabina */
        caja(x + 0.005, VIA, 0.016, 0.02, 0.026, C.oro, 'tren', yR + 0.215);                    /* faro */
        var oP = [x + 0.04, yR + 0.05, VIA], pA = v(x + 0.015, yR + 0.085, VIA - 0.075), pB = v(x + 0.015, yR + 0.085, VIA + 0.075), pT = v(x + 0.1, yR + 0.008, VIA);
        triF(pA, pB, pT, oP, hex(C.cab), 'tren'); triF(pA, pT, v(x + 0.015, yR + 0.008, VIA - 0.075), oP, hex(C.cab), 'tren'); triF(pB, v(x + 0.015, yR + 0.008, VIA + 0.075), pT, oP, hex(C.cab), 'tren');   /* quitapiedras */
        ruedas.push([x - 0.005, yR + 0.03, 0.03, 0], [x - 0.12, yR + 0.045, 0.045, 1], [x - 0.225, yR + 0.045, 0.045, 1], [x - 0.33, yR + 0.045, 0.045, 1]);
        faro = [x + 0.03, yR + 0.228, VIA];
        trenX = x - 0.25;
        if (mover && Math.random() < 0.3) humo.push({ x: x - 0.07, y: yR + 0.33, z: VIA, v: 0, a: 0.6 });
      }
      /* ténder con carbón */
      if (dentro(x - 0.7, x - 0.5)) {
        caja(x - 0.6, VIA, 0.1, 0.082, 0.12, C.ten, 'tren', yR + 0.05);
        caja(x - 0.6, VIA, 0.082, 0.066, 0.022, D ? '#061420' : '#15100a', 'tren', yR + 0.17);
        ruedas.push([x - 0.55, yR + 0.028, 0.028, 0], [x - 0.65, yR + 0.028, 0.028, 0]);
      }
      /* coche de pasajeros con ventanillas (de noche se encienden) */
      if (dentro(x - 1.22, x - 0.74)) {
        caja(x - 0.98, VIA, 0.22, 0.084, 0.13, C.coche, 'tren', yR + 0.05);
        caja(x - 0.98, VIA, 0.232, 0.096, 0.018, C.techo, 'tren', yR + 0.18);
        caja(x - 0.98, VIA, 0.2, 0.06, 0.016, C.techo, 'tren', yR + 0.198);                     /* linternilla del techo */
        for (var w = 0; w < 6; w++) ventanas.push(x - 1.16 + w * 0.072);
        ruedas.push([x - 1.13, yR + 0.028, 0.028, 0], [x - 1.07, yR + 0.028, 0.028, 0], [x - 0.89, yR + 0.028, 0.028, 0], [x - 0.83, yR + 0.028, 0.028, 0]);
      }
      /* carro pulquero */
      if (dentro(x - 1.7, x - 1.26)) {
        caja(x - 1.48, VIA, 0.2, 0.084, 0.125, C.pulque, 'tren', yR + 0.05);
        caja(x - 1.48, VIA, 0.21, 0.094, 0.016, C.techo, 'tren', yR + 0.175);
        ruedas.push([x - 1.63, yR + 0.028, 0.028, 0], [x - 1.57, yR + 0.028, 0.028, 0], [x - 1.39, yR + 0.028, 0.028, 0], [x - 1.33, yR + 0.028, 0.028, 0]);
      }
      trenVentY = yR; trenAvance = x; trenS = S;
      /* todo el tren se escala desde el frente de la locomotora */
      if (S !== 1) {
        var esc = function (q) { return [x + (q[0] - x) * S, yR + (q[1] - yR) * S, VIA + (q[2] - VIA) * S]; };
        dyn.forEach(function (tt) { tt.p = tt.p.map(esc); });
        ruedas = ruedas.map(function (rw) { return [x + (rw[0] - x) * S, yR + (rw[1] - yR) * S, rw[2] * S, rw[3]]; });
        ventanas = ventanas.map(function (wx) { return x + (wx - x) * S; });
        if (faro) faro = esc(faro);
        if (trenX != null) trenX = x + (trenX - x) * S;
        for (var hi = Math.max(0, humo.length - 1); hi < humo.length; hi++) { var hh2 = humo[hi]; if (hh2 && hh2.v === 0) { var e2 = esc([hh2.x, hh2.y, hh2.z]); hh2.x = e2[0]; hh2.y = e2[1]; } }
      }
      dest = tris;
      dyn.forEach(function (t) { t.col = tono(t); });
    }

    /* 1 (tercera tanda). globos aerostáticos al amanecer (de 6 a 10 de la mañana) */
    var GLOBOS = [{ x: -2.6, z: -1.2, y: 3.1, c: ['#a9762f', '#f4ead0'], f: 0 }, { x: 3.4, z: 1.4, y: 2.5, c: ['#4a3823', '#c9932f'], f: 2.1 }, { x: -0.6, z: 2.6, y: 3.7, c: ['#c9932f', '#f4ead0'], f: 4.2 }];   /* con los colores del Archivo */
    var globosForzados = /[?&]globos=1/.test(location.search);
    function hayGlobos() { return op.globos && !cielo.D && !lluvia && (globosForzados || (cielo.h >= 6 && cielo.h < 10.5)); }
    function dibujarGlobo(gl, ahora, proy, foco) {
      var t = nivel() >= 2 ? (ahora - t0) / 1000 : 0;
      var wx = gl.x + Math.sin(t / 23 + gl.f) * 0.9 + t * 0.012 % 1, wy = gl.y + Math.sin(t / 5 + gl.f) * 0.12, wz = gl.z + Math.cos(t / 31 + gl.f) * 0.6;
      var pr = proy([wx, wy, wz]); if (!pr) return null;
      var r = 0.42 * foco / pr[2], x = pr[0], y = pr[1];
      c.save();
      c.translate(x, y);
      /* cuerdas y canasta */
      c.strokeStyle = 'rgba(60,40,20,.7)'; c.lineWidth = Math.max(0.5, r * 0.04);
      c.beginPath(); c.moveTo(-r * 0.42, r * 0.78); c.lineTo(-r * 0.16, r * 1.32); c.moveTo(r * 0.42, r * 0.78); c.lineTo(r * 0.16, r * 1.32); c.stroke();
      c.fillStyle = '#6b4a2b'; c.fillRect(-r * 0.18, r * 1.3, r * 0.36, r * 0.24);
      /* envoltura con gajos */
      c.beginPath(); c.moveTo(0, r * 0.95);
      c.bezierCurveTo(-r * 1.25, r * 0.15, -r * 1.05, -r * 1.15, 0, -r * 1.1);
      c.bezierCurveTo(r * 1.05, -r * 1.15, r * 1.25, r * 0.15, 0, r * 0.95); c.closePath();
      c.save(); c.clip();
      for (var k = -3; k <= 3; k++) { c.fillStyle = gl.c[(k + 3) % 2]; c.fillRect(k * r * 0.34 - r * 0.17, -r * 1.2, r * 0.34, r * 2.3); }
      var lz = c.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r * 1.3);
      lz.addColorStop(0, 'rgba(255,240,210,.35)'); lz.addColorStop(1, 'rgba(40,20,10,.35)');
      c.fillStyle = lz; c.fillRect(-r * 1.3, -r * 1.3, r * 2.6, r * 2.6);
      c.restore(); c.restore();
      return [x, y, r];
    }

    /* 3 (tercera tanda). de noche se encienden las luces de los pueblos */
    var LUCES = (function () {
      var a = azarCon(91), l = [];
      (ENF ? SITIOS.map(function (s) { return [s.x, s.z]; }).concat(SITIOS.map(function (s) { return [s.x + 0.6, s.z + 0.5]; })) : [[-3.2, 3.4], [3.6, -2.8], [-4.8, -0.6], [4.4, 3.9], [-4.3, -4.2], [4.7, -5.2], [2.6, 4.9]]).forEach(function (cen) {
        for (var k = 0; k < (ENF ? 12 : 7); k++) { var ang = a() * 6.283, d = Math.sqrt(a()) * 0.7; l.push([cen[0] + Math.cos(ang) * d, cen[1] + Math.sin(ang) * d, a() * 6.28]); }
      });
      return l;
    })();

    /* 5 (tercera tanda). clima según la época: tardes de lluvia de junio a septiembre (se prueba con ?clima=lluvia) */
    var lluvia = false, NUBES = [{ x: -3, z: -2, s: 1.6 }, { x: 2.5, z: 1, s: 2 }, { x: -0.5, z: 3.6, s: 1.3 }], gotas = [];
    for (var gi = 0; gi < (movilV ? 40 : 80); gi++) gotas.push([Math.random(), Math.random(), 0.6 + Math.random() * 0.6]);
    function calcularClima() {
      var q = (location.search.match(/[?&]clima=([a-z]+)/) || [])[1];
      if (q) { lluvia = q === 'lluvia'; return; }
      var m = new Date().getMonth() + 1, h = cielo ? cielo.h : 12;
      lluvia = m >= 6 && m <= 9 && h >= 14.5 && h < 19.5;
    }

    /* ---- cámara ---- */
    var W = 0, H = 0, dpr = 1, V = op.vista || (ENF ? { R: 23, yaw: -0.42, pitch: 0.62, tgt: [0, 0, 0.5] } : { R: 26, yaw: -0.42, pitch: 0.52, tgt: [0.3, 0.1, -0.9] });
    function medir() {
      var r = host.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, movilV || ahorro() ? 1.25 : 1.75);
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      sucio = true;
    }
    var apuntaX = 0, apuntaY = 0, giroX = 0, giroY = 0, vuelo = 0, t0 = performance.now(), estrellas = [];
    var zambulle = 0, zT0 = 0, zPunto = null, entrando = false, escaneoT0 = 0, broteT0 = 0, pantalla = [];
    for (var s = 0; s < 70; s++) estrellas.push([Math.random(), Math.random() * 0.55, Math.random() * 1.2 + 0.3, Math.random() * 6.28]);
    function suave(x) { return x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x); }
    function dibujar(ahora) {
      var animar = nivel() >= 2, fv = animar ? vuelo : 0;
      /* optimización: la cámara ya no se mece sola; así el valle quieto se dibuja una vez y se reutiliza */
      var y = V.yaw + apuntaX * 0.32 + giroX;
      var p = Math.min(0.95, Math.max(0.3, lerp(V.pitch, V.pitch - 0.14, fv) + apuntaY * 0.1 + giroY));
      var R = lerp(V.R, V.R * 0.62, fv), tgt = [lerp(V.tgt[0], 1.1, fv), lerp(V.tgt[1], 0.45, fv), lerp(V.tgt[2], -1.3, fv)];
      var cam = [tgt[0] + R * Math.sin(y) * Math.cos(p), tgt[1] + R * Math.sin(p), tgt[2] + R * Math.cos(y) * Math.cos(p)];
      var f = norma(sub(tgt, cam)), rr = norma(cruz(f, [0, 1, 0])), uu = cruz(rr, f);
      var ancha = W > H * 1.15, foco = Math.min(W, H) * (op.foco || (ancha ? 1.75 : 1.95)), cx = W / 2, cy = H * (op.cy || (ancha ? (ENF ? 0.4 : 0.34) : 0.42));
      function proy(P) { var d = sub(P, cam), z = punto(d, f); return z < 0.5 ? null : [cx + punto(d, rr) / z * foco, cy - punto(d, uu) / z * foco, z]; }
      /* a dónde se lanza la cámara al entrar a las salas (se guarda en pantalla; el acercamiento lo hace la tarjeta de video) */
      zPunto = proy(ENF && SITIOS[0] ? [SITIOS[0].x, 0.4, SITIOS[0].z] : [SOL.x, SOL.h * 0.7, SOL.z]);
      var dyn = []; tren(ahora, dyn);
      var crece = broteT0 && animar ? suave((ahora - broteT0) / 900) : 1;
      if (crece >= 1) broteT0 = 0;
      /* optimización: el valle (cielo, terreno, pirámides, pueblos y sombras) se guarda como imagen
         mientras la cámara y la luz no cambien; en cada cuadro solo se dibuja encima lo que se mueve */
      var clave = [y.toFixed(4), p.toFixed(4), R.toFixed(3), tgt[0].toFixed(3), tgt[1].toFixed(3), tgt[2].toFixed(3), W, H, dpr, version].join('|');
      var conCache = crece >= 1, cReal = c;      /* también con lluvia: lo que se mueve (nubes, gotas) va encima */
      if (conCache && clave === cacheClave && cacheCv) {
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(cacheCv, 0, 0);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
      } else {
      if (conCache) {
        if (!cacheCv) { cacheCv = document.createElement('canvas'); cacheCtx = cacheCv.getContext('2d'); }
        if (cacheCv.width !== cv.width || cacheCv.height !== cv.height) { cacheCv.width = cv.width; cacheCv.height = cv.height; }
        c = cacheCtx;
      }
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      var g = c.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, cielo.arriba); g.addColorStop(0.75, cielo.abajo); g.addColorStop(1, cielo.abajo);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      if (lluvia && !cielo.noche) { c.fillStyle = cielo.D ? 'rgba(20,30,45,.35)' : 'rgba(120,115,110,.28)'; c.fillRect(0, 0, W, H); }
      if (cielo.estrellas && !lluvia) {
        c.fillStyle = cielo.D ? '#9fe9ff' : '#f6e8c8';
        estrellas.forEach(function (e) { c.globalAlpha = 0.35 + 0.35 * Math.sin(e[3]); c.fillRect(e[0] * W, e[1] * H, e[2], e[2]); });
        c.globalAlpha = 1;
      }
      /* sol o luna (en el equinoccio, justo detrás de la Pirámide del Sol) */
      var sp = temporada === 'equinoccio' ? (function () { var q = norma(sub([SOL.x, SOL.h + 3.1, SOL.z - 1.5], cam)); return [cam[0] + q[0] * 90, cam[1] + q[1] * 90, cam[2] + q[2] * 90]; })()
        : [tgt[0] + cielo.dir[0] * 80, tgt[1] + cielo.dir[1] * 80, tgt[2] + cielo.dir[2] * 80];
      var sxy = lluvia ? null : proy(sp);
      if (sxy) {
        var rad = cielo.noche ? 12 : (temporada === 'equinoccio' ? 26 : 18), sg = c.createRadialGradient(sxy[0], sxy[1], 0, sxy[0], sxy[1], rad * 4);
        var col = cielo.noche ? (cielo.D ? '200,240,255' : '250,240,215') : (cielo.D ? '217,178,76' : (cielo.fase === 'atardecer' || temporada === 'equinoccio' ? '255,170,90' : '255,226,160'));
        sg.addColorStop(0, 'rgba(' + col + ',0.95)'); sg.addColorStop(0.25, 'rgba(' + col + ',0.6)'); sg.addColorStop(1, 'rgba(' + col + ',0)');
        c.fillStyle = sg; c.beginPath(); c.arc(sxy[0], sxy[1], rad * 4, 0, 6.29); c.fill();
      }
      if (ENF) fondoEstudio(proy, cam, tgt, f);
      var todos = tris, suelo = [], cosas = [];
      for (var i = 0; i < todos.length; i++) {
        var t = todos[i], P = t.p, pts = [], zz = 0, ok = true;
        if (t.brota && crece < 1) P = P.map(function (q) { return [q[0], t.y0 + (q[1] - t.y0) * crece, q[2]]; });
        for (var k = 0; k < 3; k++) { var pr = proy(P[k]); if (!pr) { ok = false; break; } pts.push(pr[0], pr[1]); zz += pr[2]; }
        if (!ok) continue;
        if ((t.tipo === 'piedra' || t.tipo === 'suelo' || t.tipo === 'cerro' || t.tipo === 'casa' || t.tipo === 'tren') && punto(t.n, sub(cam, P[0])) <= 0) continue;
        (t.tipo === 'suelo' || t.tipo === 'cerro' || t.tipo === 'lado' || t.tipo === 'via' || t.tipo === 'agua' ? suelo : cosas).push([zz, pts, t]);
      }
      suelo.sort(function (a, b) { return b[0] - a[0]; });
      cosas.sort(function (a, b) { return b[0] - a[0]; });
      c.lineJoin = 'round';
      function pintar(lista) {
        for (var n = 0; n < lista.length; n++) {
          var e = lista[n], q = e[1], tt = e[2];
          c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.closePath();
          c.fillStyle = tt.col; c.fill(); c.strokeStyle = tt.col; c.lineWidth = 0.7; c.stroke();
          if (cielo.D && (tt.tipo === 'piedra' || tt.tipo === 'esc' || (tt.tipo === 'cerro' && n % 2))) { c.strokeStyle = 'rgba(56,230,212,' + (tt.tipo === 'cerro' ? 0.14 : 0.45) + ')'; c.lineWidth = 0.6; c.stroke(); }
        }
      }
      pintar(suelo);
      if (ENF) detalleSuelo(proy, foco);
      /* sombras sobre el suelo: de las pirámides y, si llueve, de las nubes */
      c.fillStyle = cielo.D ? 'rgba(0,8,18,' + (cielo.noche ? 0.18 : 0.3) + ')' : 'rgba(60,40,15,' + (cielo.noche ? 0.1 : lluvia ? 0.08 : 0.2) + ')';
      sombras.forEach(function (sm) {
        c.beginPath(); var ok2 = true;
        sm.pts.forEach(function (q, j) { var pr = proy([q[0], sm.y, q[1]]); if (!pr) { ok2 = false; return; } if (j) c.lineTo(pr[0], pr[1]); else c.moveTo(pr[0], pr[1]); });
        if (ok2) { c.closePath(); c.fill(); }
      });
      /* sombras de casas, iglesias y árboles: todas en un solo trazo para que no se oscurezcan al encimarse */
      if (sombrasCasas.length) {
        c.save();
        c.fillStyle = cielo.D ? 'rgba(0,6,14,' + (cielo.noche ? 0.2 : 0.34) + ')' : 'rgba(70,45,15,' + (cielo.noche ? 0.1 : lluvia ? 0.1 : 0.26) + ')';
        c.beginPath();
        sombrasCasas.forEach(function (sm) {
          var q0 = null;
          for (var j = 0; j < sm.pts.length; j++) { var pr = proy([sm.pts[j][0], sm.y, sm.pts[j][1]]); if (!pr) { q0 = null; break; } if (j) c.lineTo(pr[0], pr[1]); else { c.moveTo(pr[0], pr[1]); q0 = pr; } }
          if (q0) c.closePath();
        });
        c.fill('nonzero');
        c.restore();
      }
      pintar(cosas);
      if (ENF) {
        detalleFinal(proy, foco);
        /* viñeta suave y rótulos: también van en la imagen guardada (no se recalculan en cada cuadro) */
        var vg = c.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.45, Math.max(W, H) * 0.78);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, cielo.D ? 'rgba(0,4,12,.42)' : 'rgba(70,45,15,.2)');
        c.fillStyle = vg; c.fillRect(0, 0, W, H);
        if (op.nombres && zambulle === 0) rotulos(proy, foco);
      }
      if (conCache) { c = cReal; cacheClave = clave; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(cacheCv, 0, 0); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
      }
      /* sombras de las nubes de lluvia sobre el campo (se mueven, por eso van encima de la imagen guardada) */
      if (lluvia) {
        var tN0 = animar ? (ahora - t0) / 1000 : 0;
        c.fillStyle = 'rgba(40,40,50,.12)';
        NUBES.forEach(function (nb) {
          var nx = ((nb.x + tN0 * 0.08 + 7) % 14) - 7, pr = proy([nx, 0.05, nb.z]); if (!pr) return;
          var rx = nb.s * foco / pr[2]; c.beginPath(); c.ellipse(pr[0], pr[1], rx, rx * 0.35, 0, 0, 6.29); c.fill();
        });
      }
      /* lo que se mueve: el tren (se ordena solo entre sus piezas) */
      if (dyn.length) {
        var piezas = [];
        dyn.forEach(function (t) {
          var pts = [], zz = 0;
          for (var k = 0; k < 3; k++) { var pr = proy(t.p[k]); if (!pr) return; pts.push(pr[0], pr[1]); zz += pr[2]; }
          if (punto(t.n, sub(cam, t.p[0])) <= 0) return;
          piezas.push([zz, pts, t]);
        });
        piezas.sort(function (a, b) { return b[0] - a[0]; });
        c.lineJoin = 'round';
        piezas.forEach(function (e) { var q = e[1]; c.beginPath(); c.moveTo(q[0], q[1]); c.lineTo(q[2], q[3]); c.lineTo(q[4], q[5]); c.closePath(); c.fillStyle = e[2].col; c.fill(); c.strokeStyle = e[2].col; c.lineWidth = 0.7; c.stroke(); });
        /* del lado que se ve: ventanillas, ruedas con rayos y la biela que une las ruedas motrices */
        var lado = cam[2] > VIA ? 1 : -1, zr = VIA + lado * 0.088 * trenS, Dm = cielo.D;
        if (ventanas.length) {
          c.fillStyle = cielo.noche ? (Dm ? '#bff6ff' : '#ffd27a') : (Dm ? '#06121e' : '#1b140c');
          ventanas.forEach(function (wx) {
            var a = proy([wx, trenVentY + 0.115 * trenS, VIA + lado * 0.0855 * trenS]), b = proy([wx + 0.045 * trenS, trenVentY + 0.16 * trenS, VIA + lado * 0.0855 * trenS]); if (!a || !b) return;
            c.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]));
          });
        }
        var giro = trenAvance / (0.045 * trenS), bielas = [];
        ruedas.forEach(function (rw) {
          var p = proy([rw[0], rw[1], zr]); if (!p) return;
          var rr = Math.max(1.2, rw[2] * foco / p[2]);
          c.fillStyle = Dm ? '#06121e' : '#1b140c'; c.beginPath(); c.arc(p[0], p[1], rr, 0, 6.29); c.fill();
          c.strokeStyle = Dm ? 'rgba(56,230,212,.85)' : 'rgba(201,147,47,.9)'; c.lineWidth = Math.max(0.6, rr * 0.18); c.beginPath(); c.arc(p[0], p[1], rr * 0.82, 0, 6.29); c.stroke();
          if (rr > 2.5) { c.lineWidth = Math.max(0.5, rr * 0.08); c.beginPath(); for (var s = 0; s < 3; s++) { var a = giro * (0.045 * trenS / rw[2]) + s * 1.047; c.moveTo(p[0] - Math.cos(a) * rr * 0.75, p[1] - Math.sin(a) * rr * 0.75); c.lineTo(p[0] + Math.cos(a) * rr * 0.75, p[1] + Math.sin(a) * rr * 0.75); } c.stroke(); }
          if (rw[3]) bielas.push([p[0] + Math.cos(giro) * rr * 0.5, p[1] + Math.sin(giro) * rr * 0.5]);
        });
        if (bielas.length > 1) { c.strokeStyle = Dm ? '#9fe9ff' : '#b9b2a4'; c.lineWidth = 1.4; c.beginPath(); bielas.forEach(function (b, i) { if (i) c.lineTo(b[0], b[1]); else c.moveTo(b[0], b[1]); }); c.stroke(); }
        /* el faro: de noche o al atardecer alumbra la vía */
        if (faro && (cielo.noche || cielo.fase === 'atardecer')) {
          var pf = proy(faro);
          if (pf) { var rf = Math.max(4, 0.12 * foco / pf[2]), gf = c.createRadialGradient(pf[0], pf[1], 0, pf[0], pf[1], rf * 3);
            gf.addColorStop(0, Dm ? 'rgba(191,246,255,.9)' : 'rgba(255,226,150,.95)'); gf.addColorStop(1, 'rgba(255,226,150,0)');
            c.fillStyle = gf; c.beginPath(); c.arc(pf[0], pf[1], rf * 3, 0, 6.29); c.fill(); }
        }
      }
      var tN = animar ? (ahora - t0) / 1000 : 0;
      /* TEMPORADAS EN LA MAQUETA */
      if (op.temporada) {
        /* Día de Muertos: veladoras a lo largo de la Calzada de los Muertos al caer la tarde */
        if (temporada === 'muertos' && (cielo.noche || cielo.fase === 'atardecer')) {
          var VEL = []; if (ENF) SITIOS.forEach(function (s) { for (var ai = 0; ai < 14; ai++) VEL.push([s.x + Math.cos(ai / 14 * 6.283) * 0.9, s.z + Math.sin(ai / 14 * 6.283) * 0.9, ai]); });
          else for (var vz0 = LUNA.z + 1.1; vz0 < Z1 - 0.8; vz0 += 0.42) { VEL.push([-0.4, vz0, 0]); VEL.push([0.4, vz0, 1]); }
          VEL.forEach(function (pv) {
            var vx = pv[0], vz = pv[1], lado = pv[2];
            var pr = proy([vx, alto(vx, vz) + 0.08, vz]); if (!pr) return;
            var fl = 0.75 + (animar ? 0.25 * Math.sin(ahora / 140 + vz * 7 + lado * 3) : 0), rv = Math.max(0.8, 0.03 * foco / pr[2]);
            c.globalAlpha = 0.28 * fl; c.fillStyle = cielo.D ? '#d9b24c' : '#ffb347'; c.beginPath(); c.arc(pr[0], pr[1], rv * 4, 0, 6.29); c.fill();
            c.globalAlpha = fl; c.fillStyle = cielo.D ? '#f6e2a0' : '#ffe1a6'; c.beginPath(); c.arc(pr[0], pr[1], rv, 0, 6.29); c.fill();
          });
          c.globalAlpha = 1;
        }
        /* Posadas: la estrella sobre el valle */
        if (temporada === 'posadas') {
          var es = [W * 0.2, H * 0.1];
          if (es) {
            var tw = animar ? 0.85 + 0.15 * Math.sin(ahora / 400) : 1, re = 16 * tw;
            var ge = c.createRadialGradient(es[0], es[1], 0, es[0], es[1], re * 3.2);
            ge.addColorStop(0, cielo.D ? 'rgba(217,178,76,.9)' : 'rgba(255,236,190,.95)'); ge.addColorStop(1, 'rgba(255,236,190,0)');
            c.fillStyle = ge; c.beginPath(); c.arc(es[0], es[1], re * 3.2, 0, 6.29); c.fill();
            c.fillStyle = cielo.D ? '#f2dc8f' : '#fff4d6'; c.beginPath();
            for (var ei = 0; ei < 8; ei++) { var ang = ei * Math.PI / 4, rr3 = ei % 2 ? re * 0.28 : re * (ei % 4 ? 1 : 1.6); c.lineTo(es[0] + Math.sin(ang) * rr3, es[1] - Math.cos(ang) * rr3); }
            c.closePath(); c.fill();
          }
        }
        /* Equinoccio: visitantes vestidos de blanco en la cima de la Pirámide del Sol */
        if (temporada === 'equinoccio') {
          var topM = SOL.m * Math.pow(0.9 * 0.86, SOL.n - 1) * 0.85, azp = azarCon(5);
          c.fillStyle = cielo.D ? '#e6fbff' : '#fffaf0';
          for (var pi2 = 0; pi2 < 34; pi2++) {
            var px2 = SOL.x + (azp() - 0.5) * topM * 1.8, pz2 = SOL.z + (azp() - 0.5) * topM * 1.8, pr2 = proy([px2, SOL.h + 0.05, pz2]);
            if (!pr2) continue; var rp = Math.max(0.7, 0.022 * foco / pr2[2]);
            c.beginPath(); c.arc(pr2[0], pr2[1] - rp, rp, 0, 6.29); c.fill();
          }
        }
        /* Día de fiesta: castillo de fuegos artificiales sobre los pueblos */
        if (fiestaHoy()) {
          if (animar && ahora - ultimoCohete > 750) {
            ultimoCohete = ahora;
            var CEN = ENF ? SITIOS.map(function (s) { return [s.x, s.z]; }) : [[-3.2, 3.4], [3.6, -2.8], [-4.8, -0.6], [4.4, 3.9]], cen = CEN[Math.floor(Math.random() * CEN.length)];
            cohetes.push({ x: cen[0], z: cen[1], y: 4 + Math.random() * 1.6, t: ahora, c: Math.floor(Math.random() * 3) });
          }
          if (!animar && !cohetes.length) { var c0 = ENF && SITIOS[0] ? SITIOS[0] : { x: -3.2, z: 3.4 }, c1 = ENF && SITIOS[1] ? SITIOS[1] : { x: 3.6, z: -2.8 }; cohetes.push({ x: c0.x, z: c0.z, y: 4.6, t: ahora - 500, c: 0 }, { x: c1.x, z: c1.z, y: 5, t: ahora - 650, c: 1 }); }
          var COL = cielo.D ? ['56,230,212', '217,178,76', '233,241,248'] : ['201,147,47', '255,236,190', '169,118,47'];
          cohetes = cohetes.filter(function (k) { return ahora - k.t < 1700 || !animar; });
          cohetes.forEach(function (k) {
            var pr = proy([k.x, k.y, k.z]); if (!pr) return;
            var e2 = Math.min(1, (ahora - k.t) / 1700), rad2 = (0.15 + Math.sqrt(e2)) * 1.9 * foco / pr[2], al = 1 - e2 * e2;
            if (e2 < 0.18) { c.globalAlpha = (0.18 - e2) * 4; c.fillStyle = 'rgb(' + COL[k.c] + ')'; c.beginPath(); c.arc(pr[0], pr[1], rad2 * 0.6, 0, 6.29); c.fill(); }
            for (var q2 = 0; q2 < 26; q2++) {
              var a2 = q2 / 26 * 6.283, xx = pr[0] + Math.cos(a2) * rad2, yy = pr[1] + Math.sin(a2) * rad2 + e2 * e2 * rad2 * 0.35;
              c.globalAlpha = al; c.fillStyle = 'rgb(' + COL[k.c] + ')'; c.beginPath(); c.arc(xx, yy, Math.max(1.1, 2.3 * (1 - e2 * 0.5)), 0, 6.29); c.fill();
              c.globalAlpha = al * 0.35; c.strokeStyle = 'rgb(' + COL[k.c] + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo(pr[0] + Math.cos(a2) * rad2 * 0.55, pr[1] + Math.sin(a2) * rad2 * 0.55); c.lineTo(xx, yy); c.stroke();
            }
          });
          c.globalAlpha = 1;
        }
      }
      /* luces de los pueblos */
      if (cielo.noche || (cielo.fase === 'atardecer' && (cielo.h > 19 || (op.temporada && temporada === 'posadas' && cielo.h > 18)))) {
        LUCES.forEach(function (l) {
          var pr = proy([l[0], alto(l[0], l[1]) + 0.06, l[1]]); if (!pr) return;
          var a = 0.65 + (animar ? 0.25 * Math.sin(ahora / 700 + l[2]) : 0.15), rr2 = Math.max(0.9, 0.035 * foco / pr[2]);
          c.globalAlpha = a * 0.22; c.fillStyle = cielo.D ? '#9fe9ff' : '#ffc66b'; c.beginPath(); c.arc(pr[0], pr[1], rr2 * 2.6, 0, 6.29); c.fill();
          c.globalAlpha = a; c.fillStyle = cielo.D ? '#e6fbff' : '#ffe2a0'; c.beginPath(); c.arc(pr[0], pr[1], rr2, 0, 6.29); c.fill();
        });
        c.globalAlpha = 1;
      }
      /* humo del tren */
      if (humo.length) {
        humo = humo.filter(function (h) { h.y += 0.012; h.x -= 0.006; h.v += 1; h.a *= 0.975; return h.a > 0.03; });
        humo.forEach(function (h) {
          var pr = proy([h.x, h.y, h.z]); if (!pr) return;
          c.globalAlpha = h.a; c.fillStyle = cielo.D ? '#9fe9ff' : '#f7f0e0';
          c.beginPath(); c.arc(pr[0], pr[1], (2.2 + h.v * 0.09) * foco / pr[2] / 30, 0, 6.29); c.fill();
        });
        c.globalAlpha = 1;
      }
      /* globos */
      var globos = [];
      if (hayGlobos()) GLOBOS.forEach(function (gl) { var r = dibujarGlobo(gl, ahora, proy, foco); if (r) globos.push(r); });
      /* nubes y llovizna */
      if (lluvia) {
        NUBES.forEach(function (nb) {
          var nx = ((nb.x + tN * 0.08 + 7) % 14) - 7, pr = proy([nx, 4.6, nb.z]); if (!pr) return;
          var rx = nb.s * foco / pr[2];
          c.fillStyle = cielo.D ? 'rgba(120,150,180,.35)' : 'rgba(245,242,236,.75)';
          [[0, 0, 1], [-0.55, 0.12, 0.7], [0.6, 0.1, 0.75], [0.15, -0.25, 0.65]].forEach(function (b) { c.beginPath(); c.ellipse(pr[0] + b[0] * rx, pr[1] + b[1] * rx, rx * b[2] * 0.6, rx * b[2] * 0.32, 0, 0, 6.29); c.fill(); });
        });
        c.strokeStyle = cielo.D ? 'rgba(160,220,255,.35)' : 'rgba(90,90,110,.32)'; c.lineWidth = 1; c.beginPath();
        gotas.forEach(function (gt) {
          var gy = ((gt[1] + (animar ? tN * gt[2] * 0.9 : 0)) % 1) * H, gx = (gt[0] * W + gy * 0.18) % W;
          c.moveTo(gx, gy); c.lineTo(gx - 2.5, gy + 9);
        });
        c.stroke();
      }
      var bruma = c.createLinearGradient(0, H * 0.15, 0, H * 0.55);
      bruma.addColorStop(0, cielo.abajo); bruma.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = cielo.D ? 0.25 : 0.32; c.fillStyle = bruma; c.fillRect(0, 0, W, H * 0.55); c.globalAlpha = 1;
      /* 8 (tercera tanda). al pasar a Digital, una línea de escaneo recorre la maqueta */
      if (escaneoT0) {
        var pe = (ahora - escaneoT0) / 1100;
        if (pe >= 1 || !animar) escaneoT0 = 0;
        else {
          var ly = pe * H, gs = c.createLinearGradient(0, ly - 70, 0, ly);
          gs.addColorStop(0, 'rgba(56,230,212,0)'); gs.addColorStop(1, 'rgba(56,230,212,.28)');
          c.fillStyle = gs; c.fillRect(0, ly - 70, W, 70);
          c.fillStyle = 'rgba(56,230,212,.95)'; c.fillRect(0, ly - 1, W, 2);
          c.fillStyle = cielo.D ? 'rgba(2,5,12,.55)' : 'rgba(0,0,0,0)'; c.fillRect(0, ly + 1, W, H - ly);
        }
      }
      /* puntos que se pueden tocar para ver su nombre */
      pantalla = [];
      if (op.nombres) {
        ANCLAS.forEach(function (a) { var pr = proy(a.p); if (pr) pantalla.push({ n: a.n, x: pr[0], y: pr[1], id: a.id }); });
        if (trenX != null) { var pt = proy([trenX, alto(trenX, VIA) + 0.2, VIA]); if (pt) pantalla.push({ n: 'Tren de vapor', x: pt[0], y: pt[1], id: 'tren' }); }
        globos.forEach(function (gp) { pantalla.push({ n: 'Globo aerostático', x: gp[0], y: gp[1], id: 'globo' }); });
      }
      sucio = false;
    }
    /* ====== DETALLE DE ESTUDIO (solo la maqueta de la portada). Todo se dibuja una sola vez en la imagen
       guardada del valle; mientras no cambie la luz, el modo o el tamaño, no se vuelve a calcular. ====== */
    var grano = null;
    function texturaGrano() {          /* grano de papel/maqueta: un mosaico de 96 px hecho una vez */
      if (grano) return grano;
      var g = document.createElement('canvas'); g.width = g.height = 96; var gc = g.getContext('2d'), im = gc.createImageData(96, 96), az = azarCon(4242);
      for (var p = 0; p < im.data.length; p += 4) { var vv = 110 + az() * 145; im.data[p] = im.data[p + 1] = im.data[p + 2] = vv; im.data[p + 3] = 255; }
      gc.putImageData(im, 0, 0); grano = g; return g;
    }
    function fondoEstudio(proy, cam, tgt, f) {
      var D = cielo.D, sinLluvia = !lluvia;
      /* horizonte: un punto lejano al frente de la cámara */
      var fx = f[0], fz = f[2], fl = Math.hypot(fx, fz) || 1, hz = proy([tgt[0] + fx / fl * 70, 0, tgt[2] + fz / fl * 70]);
      var yH = hz ? Math.min(H * 0.7, Math.max(H * 0.06, hz[1])) : H * 0.25;
      /* nubes de algodón (de día) */
      if (sinLluvia && !cielo.noche && !D) {
        var az = azarCon(17);
        for (var n = 0; n < 4; n++) {
          var nx = (0.1 + az() * 0.85) * W, ny = yH * (0.25 + az() * 0.45), s = (0.06 + az() * 0.05) * W;
          var gn = c.createRadialGradient(nx, ny, 0, nx, ny, s * 1.6);
          gn.addColorStop(0, 'rgba(255,252,244,.55)'); gn.addColorStop(1, 'rgba(255,252,244,0)');
          c.fillStyle = gn; c.beginPath(); c.ellipse(nx, ny, s * 1.6, s * 0.55, 0, 0, 6.29); c.fill();
        }
      }
      /* cerros del fondo en dos planos (la sierra que rodea al valle) */
      [[0.9, D ? 'rgba(56,230,212,.05)' : 'rgba(140,110,70,.16)', 0.07, 3], [1, D ? 'rgba(10,26,44,.85)' : 'rgba(150,120,78,.24)', 0.045, 7]].forEach(function (cp, ci) {
        c.beginPath(); c.moveTo(0, yH + 2);
        for (var x = 0; x <= W; x += 8) {
          var u = x / W, hh = (Math.sin(u * 5.1 + cp[3]) * 0.5 + Math.sin(u * 11.3 + cp[3] * 2) * 0.25 + Math.sin(u * 2.3 + cp[3]) * 0.6 + 1.2) * cp[2] * H;
          c.lineTo(x, yH - hh * cp[0]);
        }
        c.lineTo(W, yH + 2); c.closePath(); c.fillStyle = cp[1]; c.fill();
        if (D && ci === 1) { c.strokeStyle = 'rgba(56,230,212,.22)'; c.lineWidth = 1; c.stroke(); }
      });
      /* la sombra de la maqueta sobre la mesa */
      var Y = -0.74, esq = [[X0, Z0], [X1, Z0], [X1, Z1], [X0, Z1]].map(function (q) { return proy([q[0], Y, q[1]]); });
      if (esq.every(Boolean)) {
        c.save();
        c.shadowColor = D ? 'rgba(0,0,0,.7)' : 'rgba(60,38,12,.45)'; c.shadowBlur = Math.min(W, H) * 0.06; c.shadowOffsetY = Math.min(W, H) * 0.035;
        c.fillStyle = D ? '#050b14' : '#4a3220';
        c.beginPath(); esq.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); c.fill();
        c.restore();
      }
    }
    function detalleSuelo(proy, foco) {
      var D = cielo.D;
      /* surcos en cada parcela (en un solo trazo) */
      c.save();
      c.strokeStyle = D ? 'rgba(56,230,212,.08)' : 'rgba(92,62,26,.14)'; c.lineWidth = Math.max(0.5, foco / 900);
      c.beginPath();
      parcelas.forEach(function (pc) {
        var m = 0.07, x0 = pc.x0 + m, x1 = pc.x1 - m, z0 = pc.z0 + m, z1 = pc.z1 - m, paso = 0.11;
        if (x1 - x0 < 0.2 || z1 - z0 < 0.2) return;
        if (pc.milpa || !libre((x0 + x1) / 2, (z0 + z1) / 2, 0.05)) return;
        if (pc.dir) for (var zz = z0; zz <= z1; zz += paso) { var a = proy([x0, alto(x0, zz) + 0.004, zz]), b = proy([x1, alto(x1, zz) + 0.004, zz]); if (a && b) { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } }
        else for (var xx = x0; xx <= x1; xx += paso) { var a2 = proy([xx, alto(xx, z0) + 0.004, z0]), b2 = proy([xx, alto(xx, z1) + 0.004, z1]); if (a2 && b2) { c.moveTo(a2[0], a2[1]); c.lineTo(b2[0], b2[1]); } }
      });
      c.stroke();
      /* cercas de piedra (tecorrales) en algunos linderos */
      c.strokeStyle = D ? 'rgba(120,170,200,.35)' : 'rgba(110,98,84,.75)'; c.lineWidth = Math.max(1, foco / 520);
      if (c.setLineDash) c.setLineDash([2.2, 1.6]);
      c.beginPath();
      parcelas.forEach(function (pc, i) {
        if ((i * 7) % 3) return;
        var z0 = pc.z0 + 0.02, z1 = pc.z1 - 0.02, x0 = pc.x0 + 0.02;
        if (!libre(x0, (z0 + z1) / 2, 0.05)) return;
        for (var s = 0; s <= 6; s++) { var zz = z0 + (z1 - z0) * s / 6, p = proy([x0, alto(x0, zz) + 0.01, zz]); if (!p) continue; if (s) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
      });
      c.stroke();
      if (c.setLineDash) c.setLineDash([]);
      /* orilla de la maqueta: un filo claro, como el corte de una maqueta de estudio */
      c.strokeStyle = D ? 'rgba(56,230,212,.55)' : 'rgba(255,248,230,.75)'; c.lineWidth = 1.2; c.beginPath();
      [[X0, Z1, X1, Z1], [X1, Z1, X1, Z0]].forEach(function (L) {
        for (var s = 0; s <= 24; s++) { var u = s / 24, x = L[0] + (L[2] - L[0]) * u, z = L[1] + (L[3] - L[1]) * u, p = proy([x, alto(x, z) + 0.003, z]); if (!p) continue; if (s) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }
      });
      c.stroke();
      /* el jagüey: su bordo de tierra y el agua, como figuras planas (sin cortes entre triángulos) */
      if (agua && agua.anillo) {
        var luz = function (h, k) { var b = hex(h); return 'rgb(' + Math.min(255, b[0] * k * cielo.tinte[0] | 0) + ',' + Math.min(255, b[1] * k * cielo.tinte[1] | 0) + ',' + Math.min(255, b[2] * k * cielo.tinte[2] | 0) + ')'; };
        [[agua.bordo, luz(D ? '#16324a' : '#a88f5e', cielo.amb + cielo.dif * 0.85)], [agua.anillo, luz(D ? '#0f5a6a' : '#6f8f8a', cielo.amb + cielo.dif * 0.6)]].forEach(function (fg) {
          c.beginPath(); var ok = true;
          fg[0].forEach(function (q, i) { var p = proy(q); if (!p) { ok = false; return; } if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); });
          if (ok) { c.closePath(); c.fillStyle = fg[1]; c.fill(); }
        });
      }
      /* el agua del jagüey refleja el cielo */
      if (agua) {
        var pc = proy([agua.x, alto(agua.x, agua.z), agua.z]);
        if (pc) {
          var rr = agua.rx * foco / pc[2];
          var gw = c.createLinearGradient(pc[0] - rr, pc[1] - rr * 0.4, pc[0] + rr, pc[1] + rr * 0.4);
          gw.addColorStop(0, 'rgba(255,255,255,0)'); gw.addColorStop(0.5, cielo.noche ? 'rgba(200,220,255,.18)' : (D ? 'rgba(56,230,212,.3)' : 'rgba(255,250,235,.38)')); gw.addColorStop(1, 'rgba(255,255,255,0)');
          c.fillStyle = gw; c.beginPath(); c.ellipse(pc[0], pc[1], rr * 0.85, rr * 0.3, -0.25, 0, 6.29); c.fill();
        }
      }
      c.restore();
    }
    function detalleFinal(proy, foco) {
      var D = cielo.D;
      c.save();
      /* gente en las plazas: puntitos de colores, a escala */
      var ROPA = D ? ['#e6fbff', '#38e6d4', '#9fe9ff', '#d9b24c', '#7fd1c8'] : ['#f4ead0', '#a5694a', '#4a3823', '#c9932f', '#7d8a4a'];
      gente.forEach(function (g) {
        var p = proy([g[0], g[1] + 0.03, g[2]]); if (!p) return;
        var rp = Math.max(0.7, 0.016 * foco / p[2]);
        c.fillStyle = ROPA[g[3]]; c.fillRect(p[0] - rp * 0.5, p[1] - rp * 2, rp, rp * 2);
      });
      /* los cables del telégrafo, con su comba entre poste y poste */
      if (postes.length > 1) {
        c.strokeStyle = D ? 'rgba(159,233,255,.45)' : 'rgba(40,30,20,.45)'; c.lineWidth = 0.7; c.beginPath();
        [-0.035, 0.035].forEach(function (oz) {
          for (var i = 0; i < postes.length - 1; i++) {
            var a = postes[i], b = postes[i + 1], pa = proy([a[0], a[1], a[2] + oz]), pb = proy([b[0], b[1], b[2] + oz]), pm = proy([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.04, a[2] + oz]);
            if (pa && pb && pm) { c.moveTo(pa[0], pa[1]); c.quadraticCurveTo(2 * pm[0] - (pa[0] + pb[0]) / 2, 2 * pm[1] - (pa[1] + pb[1]) / 2, pb[0], pb[1]); }
          }
        });
        c.stroke();
      }
      /* grano fino sobre todo: le da textura de maqueta física (no se nota a simple vista, sí al conjunto) */
      try {
        var pat = c.createPattern(texturaGrano(), 'repeat');
        if (pat) { c.globalCompositeOperation = 'soft-light'; c.globalAlpha = D ? 0.1 : 0.16; c.fillStyle = pat; c.fillRect(0, 0, W, H); }
      } catch (e) { }
      c.restore();
    }
    var ROT = {};   /* sin placas «Tecámac / Temascalapa» sobre la maqueta (se quitaron de la portada) */
    var fuenteRot = null;
    function rotulos(proy, foco) {
      if (!fuenteRot) {
        var cs = getComputedStyle(document.documentElement);
        fuenteRot = [(cs.getPropertyValue('--font-display') || '').trim() || 'Georgia, serif', (cs.getPropertyValue('--font-body') || '').trim() || 'system-ui, sans-serif'];
      }
      var D = cielo.D, t1 = Math.round(Math.max(11, Math.min(14, W * 0.027))), t2 = Math.max(8, Math.round(t1 * 0.66));
      var chico = W < 380;    /* en pantallas chicas, solo el nombre */
      SITIOS.forEach(function (st) {
        var nom = ROT[st.id]; if (!nom) return;
        if (chico) nom = [nom[0], ''];
        var piso = proy([st.x, 0.02, st.z]), alto2 = proy([st.x, chico ? 1.7 : 2.3, st.z]); if (!piso || !alto2) return;
        var x = alto2[0], y = alto2[1];
        c.save();
        c.font = '600 ' + t1 + 'px ' + fuenteRot[0]; var w1 = c.measureText(nom[0]).width;
        c.font = '700 ' + t2 + 'px ' + fuenteRot[1]; var w2 = c.measureText(nom[1].toUpperCase()).width + nom[1].length * 0.6;
        var pw = Math.max(w1, chico ? 0 : w2) + 22, ph = chico ? t1 + 12 : t1 + t2 + 16, bx = Math.max(6, Math.min(W - pw - 6, x - pw / 2)), by = y - ph;
        if (by < 52) { by = 52; y = by + ph; }          /* que no tape el REC ni la hora de arriba */
        x = bx + pw / 2;
        /* asta: de la placa al centro del pueblo */
        c.strokeStyle = D ? 'rgba(56,230,212,.7)' : 'rgba(74,56,35,.55)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(x, y); c.lineTo(piso[0], piso[1]); c.stroke();
        c.fillStyle = D ? '#38e6d4' : '#c9932f'; c.beginPath(); c.arc(piso[0], piso[1], 2.6, 0, 6.29); c.fill();
        /* placa */
        c.shadowColor = D ? 'rgba(0,0,0,.5)' : 'rgba(60,40,15,.25)'; c.shadowBlur = 10; c.shadowOffsetY = 3;
        c.fillStyle = D ? 'rgba(6,18,32,.9)' : 'rgba(253,248,236,.95)';
        c.beginPath(); if (c.roundRect) c.roundRect(bx, by, pw, ph, 6); else c.rect(bx, by, pw, ph); c.fill();
        c.shadowColor = 'transparent';
        c.strokeStyle = D ? 'rgba(56,230,212,.85)' : 'rgba(201,147,47,.9)'; c.lineWidth = 1; c.stroke();
        c.fillStyle = D ? '#38e6d4' : '#c9932f'; c.fillRect(bx + 8, by + ph - 4, pw - 16, 1.4);
        c.textAlign = 'center'; c.textBaseline = 'alphabetic';
        c.fillStyle = D ? '#e8fbff' : '#3a2a17'; c.font = '600 ' + t1 + 'px ' + fuenteRot[0]; c.fillText(nom[0], x, by + t1 + 5);
        c.fillStyle = D ? 'rgba(160,230,240,.85)' : '#8a6a3a'; c.font = '700 ' + t2 + 'px ' + fuenteRot[1];
        if ('letterSpacing' in c) c.letterSpacing = '0.6px';
        if (nom[1]) c.fillText(nom[1].toUpperCase(), x, by + t1 + t2 + 8);
        c.restore();
      });
    }
    var cohetes = [], ultimoCohete = 0;
    function fiestaHoy() { return html.classList.contains('pp-fiesta-hoy'); }
    var ANCLAS = [
      { id: 'sol', n: 'Pirámide del Sol', p: [SOL.x, SOL.h * 0.75, SOL.z] },
      { id: 'luna', n: 'Pirámide de la Luna', p: [LUNA.x, LUNA.h * 0.75, LUNA.z] },
      { id: 'cerro', n: 'Cerro Gordo', p: [CERRO.x, alto(CERRO.x, CERRO.z + 0.9) * 0.85, CERRO.z + 0.9] },
      { id: 'calzada', n: 'Calzada de los Muertos', p: [0, 0.05, 1.4] },
      { id: 'ciudadela', n: 'La Ciudadela', p: [0.95, 0.2, 4.6] }
    ].filter(function () { return !ENF; }).concat(SITIOS.map(function (st) { return { id: st.id, n: st.n, p: [st.x, 0.35, st.z] }; }));

    /* ---- ciclo: solo cuando se ve; sin movimiento automático con "menos movimiento" ---- */
    var visible = true, sucio = true, raf = 0, ultimo = 0;
    function bucle(ahora) {
      raf = 0;
      if (!visible || document.hidden) return;
      /* durante el acercamiento la imagen guardada no se recalcula; solo se pinta encima el tren que cruza (si lo hay) */
      if (entrando && !(op.tren && !ahorro() && nivel() >= 2)) return;
      var mov = nivel() >= 2, animar = mov && (!op.quieta || op.tren || hayGlobos() || lluvia || cielo.noche || (op.temporada && fiestaHoy()));
      var extra = escaneoT0 || broteT0 || entrando;
      if (brillo > 0) { brillo = Math.max(0, brillo - 0.004); sombrear(); sucio = true; }
      /* optimización: 30 cuadros por segundo bastan para la maqueta; mientras la página se desplaza baja a ~15 para que el scroll vaya fluido */
      var paso = desplazando ? 66 : extra ? 20 : (ahorro() ? 50 : (op.quieta ? 50 : 33));
      var dibujo = false;
      if (animar || sucio || humo.length || extra) { if (ahora - ultimo > paso) { ultimo = ahora; dibujar(ahora); dibujo = true; } }
      if (animar || brillo > 0 || humo.length || sucio || extra) {
        /* dic. 2026: si todavía no toca dibujar, se espera con un temporizador hasta que toque (antes se despertaba en
           CADA cuadro solo para ver si ya era hora: 60 veces por segundo, quitándole tiempo al scroll) */
        var falta = dibujo ? paso : paso - (ahora - ultimo);
        if (falta > 20) { raf = -1; esperaT = setTimeout(function () { raf = requestAnimationFrame(bucle); }, falta - 12); }
        else raf = requestAnimationFrame(bucle);
      }
    }
    var esperaT = 0;
    function pedir() { sucio = true; if (raf === -1) { clearTimeout(esperaT); raf = 0; } if (!raf) raf = requestAnimationFrame(bucle); }
    construir(); calcularCielo(); calcularClima(); sombrear(); medir(); pedir();
    if ('ResizeObserver' in window) new ResizeObserver(function () { medir(); pedir(); }).observe(host);
    else addEventListener('resize', function () { medir(); pedir(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) pedir(); }).observe(host);
    document.addEventListener('visibilitychange', function () { if (!document.hidden) pedir(); });
    var modoAntes = digital(), ahorroAntes = ahorro();
    new MutationObserver(function () {
      var d = digital(); if (d === modoAntes) return; modoAntes = d;
      construir(); calcularCielo();
      if (d && nivel() >= 2 && visible) escaneoT0 = performance.now();
      pedir();
    }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    new MutationObserver(function () {
      var a = ahorro(); if (a !== ahorroAntes) { ahorroAntes = a; PASO = op.paso || (movilV || a ? 0.75 : 0.5); construir(); sombrear(); medir(); }
      pedir();
    }).observe(html, { attributes: true, attributeFilter: ['class'] });
    setInterval(function () { var fa = cielo.fase, ll = lluvia; calcularCielo(); calcularClima(); if (cielo.fase !== fa || ll !== lluvia) { sombrear(); pedir(); } }, 60000);
    /* al regresar a la portada (botón atrás) la cámara vuelve a su lugar */
    var velo = null;
    function reiniciarEntrada() {
      entrando = false; trenEntra = null;
      cv.classList.remove('pp-valle--entra'); cv.style.removeProperty('--pp-entra'); cv.style.removeProperty('--pp-entra-tr'); cv.style.transformOrigin = ''; cv.style.willChange = '';
      if (velo) { velo.style.transition = 'none'; velo.style.opacity = '0'; }
    }
    /* al regresar a la portada (botón atrás) la maqueta vuelve a su lugar */
    addEventListener('pageshow', function () { reiniciarEntrada(); pedir(); });
    addEventListener('pagehide', function () { setTimeout(reiniciarEntrada, 0); });
    /* 7. "Entrar a las salas": acercamiento fluido. En vez de recalcular los miles de triángulos en cada cuadro
       (eso trababa), la imagen ya dibujada se amplía hacia la pirámide / el pueblo con una transformación
       de CSS que hace la tarjeta de video, y un velo oscuro se funde encima. */
    function entrarFluido(listo) {
      var px = zPunto ? zPunto[0] : W / 2, py = zPunto ? zPunto[1] : H * 0.45;
      px = Math.max(W * 0.12, Math.min(W * 0.88, px)); py = Math.max(H * 0.12, Math.min(H * 0.88, py));
      if (!velo) {
        velo = document.createElement('div');
        velo.className = 'pp-valle-velo'; velo.setAttribute('aria-hidden', 'true');
        cv.parentNode.insertBefore(velo, cv.nextSibling);
      }
      velo.style.background = 'radial-gradient(circle at ' + (px / W * 100).toFixed(1) + '% ' + (py / H * 100).toFixed(1) + '%, ' + (cielo.D ? 'rgba(2,5,12,.55) 0%, #02050c 60%' : 'rgba(13,10,6,.45) 0%, #0d0a06 60%') + ')';
      entrando = true; trenEntra = { t0: performance.now(), p0: null }; pedir();
      cv.classList.add('pp-valle--entra');
      cv.style.willChange = 'transform';
      cv.style.setProperty('--pp-entra-tr', 'none');
      cv.style.transformOrigin = px.toFixed(1) + 'px ' + py.toFixed(1) + 'px';
      cv.style.setProperty('--pp-entra', 'translate3d(0,0,0) scale(1)');
      velo.style.transition = 'none'; velo.style.opacity = '0';
      void cv.offsetWidth;      /* fija el punto de partida antes de animar */
      requestAnimationFrame(function () {
        cv.style.setProperty('--pp-entra-tr', 'transform .95s cubic-bezier(.6,0,.85,.35)');
        cv.style.setProperty('--pp-entra', 'translate3d(' + (W / 2 - px).toFixed(1) + 'px,' + (H / 2 - py).toFixed(1) + 'px,0) scale(5.5)');
        velo.style.transition = 'opacity .8s cubic-bezier(.55,0,.8,.4) .2s';
        velo.style.opacity = '1';
      });
      setTimeout(listo, 980);
    }

    return {
      lienzo: cv,
      pedir: pedir,
      apuntar: function (x, y) { apuntaX = x; apuntaY = y; pedir(); },
      girar: function (x, y) { giroX = x; giroY = y; pedir(); },
      volar: function (p) { vuelo = Math.max(0, Math.min(1, p)); pedir(); },
      brillar: function () { brillo = 1; sombrear(); pedir(); },
      hora: function (h) { horaForzada = h; calcularCielo(); calcularClima(); sombrear(); pedir(); },
      horaActual: function () { return cielo.h; },
      forzada: function () { return horaForzada; },
      temporada: function (t) { temporada = t; construir(); calcularCielo(); sombrear(); pedir(); },
      /* 7 (cuarta pasada). la maqueta de la portada en otra época: el pueblo crece de 1905 a 1990 */
      epoca: function (a) { a = a || null; if (a === epoca) return; epoca = a; construir(); sombrear(); pedir(); },
      epocaActual: function () { return epoca; },
      anio: function (a) {
        if (a === anio) return;
        var antes = {}; tris.forEach(function (t) { if (t.k) antes[t.k] = 1; });
        anio = a; construir(); calcularCielo(); sombrear();
        var nuevas = 0; tris.forEach(function (t) { if (t.k && !antes[t.k]) { t.brota = true; nuevas++; } });
        if (nuevas && nivel() >= 2) broteT0 = performance.now();
        pedir();
      },
      /* 2. el punto con nombre más cercano a (x, y) dentro del lienzo */
      nombreEn: function (x, y, radio) {
        var mejor = null, d0 = radio || 34;
        pantalla.forEach(function (p) { var d = Math.hypot(p.x - x, p.y - y); if (d < d0) { d0 = d; mejor = p; } });
        return mejor;
      },
      /* 7. la cámara se lanza hacia la Pirámide del Sol */
      entrar: function (listo) { entrarFluido(listo); },
      lluvia: function () { return lluvia; },
      puntos: function () { return pantalla.slice(); },
      /* una "fotografía" de la maqueta a mayor resolución (para la postal) */
      foto: function (fw, fh) {
        var w0 = W, h0 = H, d0 = dpr, out = document.createElement('canvas'), v0 = vuelo, ax = apuntaX, ay = apuntaY;
        W = fw; H = fh; dpr = 1; cv.width = fw; cv.height = fh; vuelo = 0; apuntaX = 0; apuntaY = 0;   /* la foto siempre con la vista completa del valle */
        dibujar(performance.now());
        vuelo = v0; apuntaX = ax; apuntaY = ay;
        out.width = fw; out.height = fh; out.getContext('2d').drawImage(cv, 0, 0);
        W = w0; H = h0; dpr = d0; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        dibujar(performance.now());
        return out;
      },
      fase: function () { return cielo.fase; },
      triangulos: function () { return tris.length; },
      /* para hacer el modelo de "Ver en tu mesa" (se usa una sola vez, al preparar los archivos) */
      exportar: function () { return tris.map(function (t) { return { p: t.p, c: t.base }; }); }
    };
  }

  /* ---- la maqueta grande de la portada ---- */
  var Valle = (function () {
    var panel = document.querySelector('.hero-panel');
    if (!panel) return null;
    var tex = panel.querySelector('.hero-panel-texture');
    var api = crearValle(panel, { tren: true, temporada: true, globos: true, nombres: true, municipios: true, insertar: function (el) { panel.insertBefore(el, tex ? tex.nextSibling : panel.firstChild); } });
    if (!api) return null;
    panel.classList.add('con-3d');
    var hero = document.querySelector('.hero') || panel;
    /* OPTIMIZACIÓN: el puntero y el celular ya no vuelven a dibujar el valle; la maqueta (ya dibujada)
       se inclina como un objeto sobre la mesa con una transformación que hace la tarjeta de video.
       Con menos animaciones o calidad baja se queda quieta. */
    var cvT = api.lienzo, tiltX = 0, tiltY = 0, tiltRaf = 0;
    cvT.classList.add('pp-valle--inclina');
    function inclinar(x, y) {
      tiltX = x; tiltY = y;
      if (tiltRaf) return;
      tiltRaf = requestAnimationFrame(function () {
        tiltRaf = 0;
        if (cvT.classList.contains('pp-valle--entra')) return;
        if (nivel() < 2 || ahorro()) { cvT.style.transform = ''; return; }
        cvT.style.transform = 'perspective(1300px) rotateX(' + (-tiltY * 4).toFixed(2) + 'deg) rotateY(' + (tiltX * 5.5).toFixed(2) + 'deg) scale(1.06)';
      });
    }
    if (punteroFino) {
      hero.addEventListener('pointermove', function (e) {
        var r = panel.getBoundingClientRect();
        inclinar(Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 1.4))), Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 1.4))));
      });
      hero.addEventListener('pointerleave', function () { inclinar(0, 0); });
    }
    /* (se quitó el acercamiento al bajar por la página: hacía que el desplazamiento se trabara) */
    /* 13. giroscopio en el celular */
    function alGirar(e) { if (e.gamma == null) return; inclinar(Math.max(-1, Math.min(1, e.gamma / 35)), Math.max(-1, Math.min(1, ((e.beta || 45) - 45) / 35))); }
    if (tactil && 'DeviceOrientationEvent' in window) {
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        var chip = document.createElement('button');
        chip.type = 'button'; chip.className = 'pp-valle-giro'; chip.textContent = 'Mover con el celular';
        chip.addEventListener('click', function () {
          DeviceOrientationEvent.requestPermission().then(function (r) { if (r === 'granted') { addEventListener('deviceorientation', alGirar); chip.remove(); } }).catch(function () { chip.remove(); });
        });
        panel.appendChild(chip);
      } else addEventListener('deviceorientation', alGirar);
    }
    return api;
  })();
  window.FocineValle = Valle;

  /* ---- 3 (segunda tanda). el valle crece con la línea del tiempo ---- */
  var ValleTiempo = (function () {
    var sec = document.getElementById('historia'), sc = document.getElementById('timelineScroller');
    if (!sec || !sc) return null;
    var wrap = sec.querySelector('.wrap');
    var fig = document.createElement('figure');
    fig.className = 'pp-valle-tiempo'; fig.setAttribute('aria-hidden', 'true');
    fig.innerHTML = '<div class="pp-valle-tiempo__lienzo"></div><figcaption>El valle en <b>1905</b></figcaption>';
    if (!wrap) return null;
    wrap.appendChild(fig);
    var caja = fig.querySelector('.pp-valle-tiempo__lienzo'), etiqueta = fig.querySelector('b');
    /* optimización: la mini maqueta solo se crea en pantallas grandes (en celular está oculta)
       y cuando la línea del tiempo está por aparecer */
    var api = null, raf = 0, actual = 1905;
    function iniciar() {
      if (api) return;
      api = crearValle(caja, { anio: 1905, quieta: true, paso: 0.75, foco: 2.5, cy: 0.5, clase: 'pp-valle pp-valle--mini', vista: { R: 22, yaw: -0.55, pitch: 0.6, tgt: [0, 0.2, -0.4] } });
      if (!api) { fig.remove(); return; }
      window.FocineValleTiempo = api; actual = 0; revisar();
    }
    var grande = window.matchMedia ? matchMedia('(min-width: 1000px)') : { matches: true };
    if ('IntersectionObserver' in window) {
      var oi = new IntersectionObserver(function (es) { if (es[0].isIntersecting && grande.matches) { oi.disconnect(); iniciar(); } }, { rootMargin: '700px 0px' });
      oi.observe(fig);
      if (grande.addEventListener) grande.addEventListener('change', function () { if (grande.matches && !api) { oi.disconnect(); oi.observe(fig); } });
    } else iniciar();
    function revisar() {
      raf = 0;
      if (!api) return;
      var r = sc.getBoundingClientRect(), mitad = r.left + r.width / 2, mejor = null, dist = 1e9;
      Array.prototype.forEach.call(sc.querySelectorAll('.timeline-card'), function (cd) {
        var b = cd.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mitad);
        if (d < dist) { dist = d; mejor = cd; }
      });
      /* al principio del carrete manda la primera tarjeta; al final, la última */
      var cards = sc.querySelectorAll('.timeline-card');
      if (sc.scrollLeft < 8) mejor = cards[0];
      else if (sc.scrollLeft > sc.scrollWidth - sc.clientWidth - 8) mejor = cards[cards.length - 1];
      var y = mejor && parseInt(((mejor.querySelector('.years') || {}).textContent || '').match(/\d{4}/), 10);
      if (y && y !== actual) { actual = y; etiqueta.textContent = y; api.anio(y); fig.classList.remove('is-cambia'); void fig.offsetWidth; fig.classList.add('is-cambia'); }
    }
    sc.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(revisar); }, { passive: true });
    return null;
  })();

  /* ==================================================================
     3. MAPA COMO MAQUETA: se inclina con el puntero
     ================================================================== */
  (function mapaInclinado() {
    return;                                /* noviembre 2026: apagado — inclinar el mapa con el puntero trababa la página */
    if (!punteroFino) return;
    var raf = 0;
    document.addEventListener('pointermove', function (e) {
      var l = e.target.closest && e.target.closest('.pp-mapa-lienzo.is-listo');
      var svg = document.querySelector('.pp-mapa-lienzo.is-listo svg'); if (!svg) return;
      if (!l || nivel() < 2) { svg.style.removeProperty('--pp-mx'); svg.style.removeProperty('--pp-my'); return; }
      if (raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = l.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        svg.style.setProperty('--pp-my', (dx * 7).toFixed(2) + 'deg');
        svg.style.setProperty('--pp-mx', (10 - dy * 6).toFixed(2) + 'deg');
      });
    }, { passive: true });
  })();

  /* ==================================================================
     5. LÍNEA DEL TIEMPO COMO CARRETE: las tarjetas se curvan hacia los lados
     ================================================================== */
  (function carrete() {
    var sc = document.getElementById('timelineScroller');
    if (!sc) return;
    var cards = sc.querySelectorAll('.timeline-card'), raf = 0;
    sc.classList.add('pp-carrete');
    function pintar() {
      raf = 0;
      if (nivel() < 2) { Array.prototype.forEach.call(cards, function (c) { c.style.removeProperty('rotate'); c.style.removeProperty('scale'); c.style.removeProperty('opacity'); }); return; }
      var r = sc.getBoundingClientRect(), mitad = r.left + r.width / 2;
      Array.prototype.forEach.call(cards, function (c) {
        var b = c.getBoundingClientRect(), d = ((b.left + b.width / 2) - mitad) / r.width;
        var dd = Math.max(-1, Math.min(1, d * 1.6));
        c.style.rotate = 'y ' + (-dd * 16).toFixed(2) + 'deg';
        c.style.scale = (1 - Math.abs(dd) * 0.07).toFixed(3);
        c.style.opacity = (1 - Math.abs(dd) * 0.28).toFixed(3);
      });
    }
    function pedir() { if (!raf) raf = requestAnimationFrame(pintar); }
    sc.addEventListener('scroll', pedir, { passive: true });
    addEventListener('resize', pedir);
    new MutationObserver(pedir).observe(html, { attributes: true, attributeFilter: ['class'] });
    pedir();
  })();

  /* ==================================================================
     6. TARJETAS DE SALAS COMO VITRINAS (inclinación con profundidad)
     ================================================================== */
  (function vitrinas() {
    var grid = document.getElementById('salasGrid');
    if (!grid || !punteroFino) return;
    var raf = 0;
    grid.addEventListener('pointermove', function (e) {
      var card = e.target.closest && e.target.closest('.sala-card');
      if (!card || nivel() < 2 || raf) return;
      raf = requestAnimationFrame(function () {
        raf = 0;
        var r = card.getBoundingClientRect(), dx = (e.clientX - r.left) / r.width - 0.5, dy = (e.clientY - r.top) / r.height - 0.5;
        card.style.setProperty('--pp-vx', (-dy * 9).toFixed(2) + 'deg');
        card.style.setProperty('--pp-vy', (dx * 11).toFixed(2) + 'deg');
        card.style.setProperty('--pp-px', (dx * 10).toFixed(1) + 'px');
        card.style.setProperty('--pp-py', (dy * 8).toFixed(1) + 'px');
        card.classList.add('is-vitrina');
      });
    });
    grid.addEventListener('pointerout', function (e) {
      var card = e.target.closest && e.target.closest('.sala-card');
      if (card && !card.contains(e.relatedTarget)) { card.classList.remove('is-vitrina'); ['--pp-vx', '--pp-vy', '--pp-px', '--pp-py'].forEach(function (k) { card.style.removeProperty(k); }); }
    });
  })();

  /* ==================================================================
     7. SELLO DOBLE QUE GIRA: las dos fundaciones que presentan el museo
        (al frente Xilu Xahui, al reverso FADIS; se turnan mientras se ve)
     ================================================================== */
  (function sello() {
    var logo = document.querySelector('.fundacion-logo');
    if (!logo || logo.querySelector('.pp-sello__cara')) return;
    var frente = document.createElement('div'); frente.className = 'pp-sello__cara pp-sello__frente';
    while (logo.firstChild) frente.appendChild(logo.firstChild);
    var reverso = document.createElement('div'); reverso.className = 'pp-sello__cara pp-sello__reverso'; reverso.setAttribute('aria-hidden', 'true');
    /* reverso: el logo de FADIS; si la imagen no está, queda su nombre completo */
    var lgF = new Image(); lgF.alt = ''; lgF.decoding = 'async'; lgF.className = 'fundacion-logo-img';
    lgF.onerror = function () { reverso.innerHTML = '<small>FADIS</small><span>Fundación de Aprendizaje, Desarrollo e Innovación Social</span>'; };
    lgF.src = 'assets/images/Logo/logo_fadis.png'; reverso.appendChild(lgF);
    var giro = document.createElement('div'); giro.className = 'pp-sello__giro';
    giro.appendChild(frente); giro.appendChild(reverso);
    logo.appendChild(giro);
    logo.classList.add('pp-sello');
    logo.setAttribute('role', 'img');
    logo.setAttribute('aria-label', 'Sello de las fundaciones que presentan el museo: Fundación Xilu Xahui y Fundación FADIS (Fundación de Aprendizaje, Desarrollo e Innovación Social)');
    logo.tabIndex = 0;
    function voltear(v) { logo.classList.toggle('is-volteado', v == null ? !logo.classList.contains('is-volteado') : v); }
    /* mientras se ve, las dos caras se turnan solas cada 5 s (se detiene si la persona lo toca, lo enfoca o
       pasa el puntero encima, si salió de la pantalla o si pidió menos animaciones) */
    var turno = null, quieto = false, enVista = false;
    function turnar() {
      clearInterval(turno); turno = null;
      if (quieto || !enVista || nivel() < 2 || document.hidden) return;
      turno = setInterval(function () { if (nivel() < 2 || document.hidden) return; voltear(); }, 5000);
    }
    ['pointerenter', 'focus'].forEach(function (ev) { logo.addEventListener(ev, function () { clearInterval(turno); turno = null; }); });
    ['pointerleave', 'blur'].forEach(function (ev) { logo.addEventListener(ev, turnar); });
    document.addEventListener('visibilitychange', turnar);
    logo.addEventListener('click', function () { quieto = true; turnar(); voltear(); });
    logo.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); voltear(); } });
    /* la primera vez que se ve, da una vuelta completa sola */
    if ('IntersectionObserver' in window) {
      var primera = true;
      var o = new IntersectionObserver(function (es) {
        enVista = es[0].isIntersecting;
        if (enVista && primera && nivel() >= 2) { primera = false; setTimeout(function () { voltear(true); }, 700); }
        turnar();
      }, { threshold: 0.6 });
      o.observe(logo);
    }
  })();

  /* ==================================================================
     8. PAPEL PICADO EN FIESTAS
     ================================================================== */
  (function papelPicado() {
    var sec = document.getElementById('fiestas');
    if (!sec || sec.querySelector('.pp-picado')) return;
    /* recortes: pirámide, maguey, sol, flor y rombo (en una bandera de 60 × 72) */
    var R = {
      piramide: 'M30 20l13 22H17zM24 31h12',
      maguey: 'M30 44c-1-8-5-14-12-18 3 6 5 12 5 18zM30 44c1-8 5-14 12-18-3 6-5 12-5 18zM29 44l-1-24h4l-1 24z',
      sol: 'M30 24a8 8 0 1 0 .01 0zM30 13v5M30 42v5M14 30h5M41 30h5M19 19l3 3M38 38l3 3M19 41l3-3M38 22l3-3',
      flor: 'M30 22c4 0 4 6 0 8 4-2 8 2 4 5 4 1 2 7-4 5 0 4-6 4-6 0-6 2-8-4-4-5-4-3 0-7 4-5-4-2-4-8 2-8z',
      rombo: 'M30 18l10 14-10 14-10-14zM30 26l4 6-4 6-4-6z'
    };
    var orden = ['piramide', 'flor', 'maguey', 'sol', 'rombo', 'piramide', 'flor', 'maguey', 'sol', 'rombo', 'piramide', 'flor'];
    function bandera(k, i) {
      var borde = 'M0 0H60V60' + 'q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0Z';
      var cortes = 'M6 52h4M14 52h4M22 52h4M30 52h4M38 52h4M46 52h4';
      return '<li style="--pp-b:' + i + '"><svg viewBox="0 0 60 72" aria-hidden="true"><defs><mask id="ppPic' + i + '"><path d="' + borde + '" fill="#fff"/>' +
        '<path d="' + R[k] + '" fill="#000" stroke="#000" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/>' +
        '<path d="' + cortes + '" stroke="#000" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="#000"/><circle cx="52" cy="8" r="1.6" fill="#000"/></mask></defs>' +
        '<rect width="60" height="72" mask="url(#ppPic' + i + ')" class="pp-picado__papel pp-c' + (i % 4) + '"/></svg></li>';
    }
    var tira = document.createElement('div');
    tira.className = 'pp-picado'; tira.setAttribute('aria-hidden', 'true');
    tira.innerHTML = '<ul>' + orden.map(bandera).join('') + '</ul>';
    sec.insertBefore(tira, sec.firstChild);
    /* (optimización: se quitó el "viento" que se recalculaba en cada movimiento del scroll) */
  })();

  /* ==================================================================
     9. POLVO DE PROYECTOR EN LA PORTADA
     ================================================================== */
  (function polvo() {
    var hero = document.querySelector('.hero');
    if (!hero || nivel() < 3) return;
    var cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.className = 'pp-polvo'; cv.setAttribute('aria-hidden', 'true');
    hero.insertBefore(cv, hero.firstChild);
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), motas = [], visible = true, raf = 0, ultimo = 0;
    var FF = window.FocineFluidez;                                      /* fluidez.js: en baja se apaga; en media, 30 cuadros y menos resolución */
    if (FF) dpr = FF.dpr(1.5);
    /* dic. 2026: el lienzo cubría TODO el héroe (en teléfono, 618×2373 píxeles que se borraban y pintaban 60 veces por
       segundo); el polvo solo se aprecia en la primera pantalla: el lienzo mide eso. En pantallas táctiles, resolución 1. */
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) dpr = 1;
    function medir() {
      W = hero.clientWidth; H = Math.min(hero.clientHeight, Math.round(innerHeight * 1.1));
      cv.style.height = H + 'px'; cv.style.bottom = 'auto';
      cv.width = W * dpr; cv.height = H * dpr;
    }
    medir(); addEventListener('resize', medir);
    if (FF) FF.cada(function () { dpr = FF.dpr(1.5); if (window.matchMedia && matchMedia('(pointer: coarse)').matches) dpr = 1; medir(); if (visible && !raf) raf = requestAnimationFrame(paso); });
    var N = Math.min(70, Math.round(W / 22));
    for (var i = 0; i < N; i++) motas.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00012 + 0.00004, f: Math.random() * 6.28, a: Math.random() * 0.5 + 0.2 });
    function paso(t) {
      raf = 0;
      if (!visible || document.hidden || nivel() < 3 || (FF && FF.nivel() === 'baja')) { c.clearRect(0, 0, cv.width, cv.height); return; }
      var cada = FF ? FF.cuadroCada() : 0;
      if (cada && t - ultimo < cada) { raf = requestAnimationFrame(paso); return; }
      ultimo = t;
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
      var D = digital();
      var lx = parseFloat(hero.style.getPropertyValue('--pp-x')) || W * 0.3, ly = parseFloat(hero.style.getPropertyValue('--pp-y')) || H * 0.3;
      motas.forEach(function (m) {
        m.y -= m.v * 16; m.x += Math.sin(t / 2400 + m.f) * 0.00012;
        if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
        var x = m.x * W, y = m.y * H, cerca = Math.max(0, 1 - Math.hypot(x - lx, y - ly) / 380);
        c.globalAlpha = Math.min(1, m.a * (0.35 + cerca * 1.4));
        c.fillStyle = D ? '#7ff3e6' : '#c9932f';
        c.beginPath(); c.arc(x, y, m.r * (D ? 0.8 : 1), 0, 6.29); c.fill();
      });
      c.globalAlpha = 1;
      raf = requestAnimationFrame(paso);
    }
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(paso); }).observe(hero);
    raf = requestAnimationFrame(paso);
  })();

  /* ==================================================================
     10. TÍTULOS QUE APARECEN COMO TINTA (Antiguo) O CON INTERFERENCIA (Digital)
     ================================================================== */
  (function titulos() {
    if (!('IntersectionObserver' in window)) return;
    var hs = document.querySelectorAll('.section-head h2');
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; o.unobserve(e.target);
        if (nivel() < 2) return;
        var h = e.target; h.setAttribute('data-texto', h.textContent.replace(/\s+/g, ' ').trim());
        h.classList.add(digital() ? 'pp-tit-senal' : 'pp-tit-tinta');
        setTimeout(function () { h.classList.remove('pp-tit-senal', 'pp-tit-tinta'); }, 1600);
      });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(hs, function (h) { o.observe(h); });
  })();

  /* ==================================================================
     12. LOGO VIVO: el anillo gira como carrete al bajar por la página
     ================================================================== */
  (function logoVivo() {
    var m = document.querySelector('.brand-mark');
    if (!m) return;
    m.classList.add('pp-carrete-logo');
    var raf = 0;
    addEventListener('scroll', function () {
      if (raf || nivel() < 2) return;
      raf = requestAnimationFrame(function () { raf = 0; m.style.setProperty('--pp-giro', (posY() * 0.12 % 360).toFixed(1) + 'deg'); });
    }, { passive: true });
  })();

  /* ==================================================================
     15. SECRETOS
     ================================================================== */
  var konamiPos = 0;
  function aviso(texto) {
    var t = document.createElement('div');
    t.className = 'pp-secreto-aviso'; t.setAttribute('role', 'status');
    t.textContent = texto;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-visible'); });
    setTimeout(function () { t.classList.remove('is-visible'); setTimeout(function () { t.remove(); }, 500); }, 3800);
  }
  /* a) escribir "teotihuacan" en cualquier parte: las pirámides se encienden */
  (function palabraSecreta() {
    var buf = '';
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1) return;
      var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      buf = (buf + e.key.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')).slice(-11);
      if (buf === 'teotihuacan') {
        buf = '';
        if (Valle) Valle.brillar();
        var esc = document.querySelector('.hero-scene'); if (esc) { esc.classList.add('pp-brilla'); setTimeout(function () { esc.classList.remove('pp-brilla'); }, 5000); }
        Sonido.campana();
        aviso('¡Encontraste el secreto del valle! Las pirámides se encienden para ti.');
        setTimeout(function () { fotograma('palabra'); }, 4200);
      }
    });
  })();
  /* b) tocar 7 veces el logo: se abre un rollo secreto con un momento de la historia del valle */
  (function rolloSecreto() {
    var marca = document.querySelector('.brand');
    if (!marca) return;
    var toques = [], dlg = null, focoPrevio = null;
    marca.addEventListener('click', function () {
      var ahora = Date.now();
      toques = toques.filter(function (t) { return ahora - t < 3000; }); toques.push(ahora);
      if (toques.length >= 7) { toques = []; abrir(); setTimeout(function () { fotograma('rollo'); }, 600); }
    });
    function cerrar() { if (!dlg) return; dlg.classList.remove('is-visible'); var d = dlg; dlg = null; setTimeout(function () { d.remove(); }, 400); if (focoPrevio && focoPrevio.focus) focoPrevio.focus(); }
    function abrir() {
      var cards = document.querySelectorAll('.timeline-card');
      if (!cards.length || dlg) return;
      var c = cards[Math.floor(Math.random() * cards.length)];
      var anio = (c.querySelector('.years') || {}).textContent || '', tit = (c.querySelector('h3') || {}).textContent || '', txt = (c.querySelector('p') || {}).textContent || '';
      focoPrevio = document.activeElement;
      dlg = document.createElement('div');
      dlg.className = 'pp-rollo'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'ppRolloT');
      dlg.innerHTML = '<div class="pp-rollo__cuadro"><p class="pp-rollo__pre">Rollo secreto · encontraste un fotograma escondido</p>' +
        '<p class="pp-rollo__anio"></p><h2 id="ppRolloT"></h2><p class="pp-rollo__txt"></p>' +
        '<button type="button" class="cta-btn pp-rollo__cerrar">Seguir recorriendo</button></div>';
      dlg.querySelector('.pp-rollo__anio').textContent = anio.trim();
      dlg.querySelector('h2').textContent = tit.trim();
      dlg.querySelector('.pp-rollo__txt').textContent = txt.replace(/\s+/g, ' ').trim();
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.pp-rollo__cerrar')) cerrar(); });
      dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } if (e.key === 'Tab') { e.preventDefault(); dlg.querySelector('button').focus(); } });
      document.body.appendChild(dlg);
      Sonido.proyector();
      requestAnimationFrame(function () { dlg.classList.add('is-visible'); dlg.querySelector('button').focus(); });
    }
  })();

  /* ==================================================================
     SEGUNDA TANDA · CINE, TEMPORADAS Y DETALLES
     ================================================================== */
  function esc2(t) { return String(t).replace(/[&<>"]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]; }); }
  function sesion(k, v) { try { if (v == null) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  /* 5. el título se proyecta: parpadeo de proyector y un barrido de luz */
  (function tituloProyectado() {
    var h1 = document.querySelector('.hero h1');
    if (!h1 || nivel() < 2) return;
    function correr() { if (html.classList.contains('pp-maquina')) return; h1.classList.add('pp-proyecta'); setTimeout(function () { h1.classList.remove('pp-proyecta'); }, 2600); }
    if (html.classList.contains('pp-intro')) {
      var mo = new MutationObserver(function () { if (!html.classList.contains('pp-intro')) { mo.disconnect(); setTimeout(correr, 150); } });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    } else setTimeout(correr, 350);
  })();

  /* 7. marcas de cambio de rollo: un punto en la esquina al pasar de sección (como en las películas) */
  (function marcasRollo() {
    if (!('IntersectionObserver' in window)) return;
    var marca = document.createElement('div');
    marca.className = 'pp-marca'; marca.setAttribute('aria-hidden', 'true');
    document.body.appendChild(marca);
    var ultima = null, listo = false;
    setTimeout(function () { listo = true; }, 1200);
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting || e.target === ultima) return;
        ultima = e.target;
        if (!listo || nivel() < 2) return;
        marca.classList.remove('is-ve'); void marca.offsetWidth; marca.classList.add('is-ve');
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Array.prototype.forEach.call(document.querySelectorAll('main > section[id], main > .cta-band'), function (s) { o.observe(s); });
  })();

  /* 8. marquesina de cine con focos en la banda final */
  (function marquesina() {
    var b = document.querySelector('.cta-band');
    if (!b) return;
    var m = document.createElement('div');
    m.className = 'pp-marquesina'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<i class="pp-marquesina__fila"></i><i class="pp-marquesina__fila pp-marquesina__fila--abajo"></i>';
    b.insertBefore(m, b.firstChild);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { b.classList.toggle('pp-encendida', es[0].isIntersecting); }, { threshold: 0.2 }).observe(b);
    else b.classList.add('pp-encendida');
  })();

  /* 9. "Fin": cartel antes del pie, y el pie sube como créditos */
  (function fin() {
    var pie = document.querySelector('.site-footer');
    if (!pie) return;
    var f = document.createElement('div');
    f.className = 'pp-fin'; f.setAttribute('aria-hidden', 'true');
    f.innerHTML = '<div class="pp-fin__cuadro"><span class="pp-fin__orla"></span><span class="pp-fin__t">Fin</span><span class="pp-fin__sub">… y la memoria continúa</span><span class="pp-fin__orla"></span></div>';
    pie.parentNode.insertBefore(f, pie);
    if (!('IntersectionObserver' in window)) { f.classList.add('is-visto'); pie.classList.add('pp-creditos-ok'); return; }
    pie.classList.add('pp-creditos');
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { f.classList.add('is-visto'); o.disconnect(); } }, { threshold: 0.5 }).observe(f);
    new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { pie.classList.add('pp-creditos-ok'); o.disconnect(); } }, { threshold: 0.08 }).observe(pie);
  })();

  /* 12. saludo según la hora del valle, en la esquina de la maqueta.
     6 (tercera tanda). al tocarlo se abre una rueda de horas para ver el valle del amanecer a la noche */
  var abrirReloj = function () {};
  var chipHora = (function saludo() {
    var panel = document.querySelector('.hero-panel.con-3d');
    if (!panel) return null;
    var chip = document.createElement('button');
    chip.type = 'button'; chip.className = 'pp-valle-hora';
    chip.setAttribute('aria-expanded', 'false'); chip.setAttribute('aria-controls', 'ppReloj');
    panel.appendChild(chip);
    var reloj = document.createElement('div');
    reloj.className = 'pp-valle-reloj'; reloj.id = 'ppReloj'; reloj.hidden = true;
    reloj.innerHTML = '<label for="ppRelojR">Hora del valle <output id="ppRelojO"></output></label>' +
      '<input type="range" id="ppRelojR" min="0" max="23.75" step="0.25">' +
      '<div class="pp-valle-reloj__marcas" aria-hidden="true"><span>0 h</span><span>6</span><span>12</span><span>18</span><span>24</span></div>' +
      '<button type="button" class="pp-valle-reloj__ahora">Volver a la hora real</button>';
    panel.appendChild(reloj);
    var rango = reloj.querySelector('input'), salida = reloj.querySelector('output');
    function fmt(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm; }
    function pintar() {
      var hv = horaValle(), forz = Valle && Valle.forzada(), h = forz != null ? forz : hv.h + hv.m / 60, hh = Math.floor(h);
      var s = hh >= 5 && hh < 12 ? 'Buenos días' : hh >= 12 && hh < 19 ? 'Buenas tardes' : 'Buenas noches';
      chip.innerHTML = '<span>' + s + '</span><span class="pp-valle-hora__h">' + fmt(forz != null ? forz : hv.h + hv.m / 60) + (forz != null ? ' · hora elegida' : ' en el valle') + '</span>';
      chip.setAttribute('aria-label', s + '. ' + fmt(h) + (forz != null ? ', hora elegida' : ' en el valle') + '. Cambiar la hora de la maqueta');
    }
    function abrir(si) {
      reloj.hidden = !si; chip.setAttribute('aria-expanded', si ? 'true' : 'false');
      if (si) { var hv = horaValle(), f = Valle && Valle.forzada(); rango.value = f != null ? f : hv.h + hv.m / 60; salida.textContent = fmt(+rango.value); rango.focus(); }
    }
    abrirReloj = function () { abrir(reloj.hidden); };
    chip.addEventListener('click', function () { abrir(reloj.hidden); });
    rango.addEventListener('input', function () { var h = +rango.value; salida.textContent = fmt(h); if (Valle) Valle.hora(h); pintar(); });
    reloj.querySelector('.pp-valle-reloj__ahora').addEventListener('click', function () { if (Valle) Valle.hora(null); pintar(); abrir(false); chip.focus(); });
    reloj.addEventListener('keydown', function (e) { if (e.key === 'Escape') { abrir(false); chip.focus(); } });
    document.addEventListener('click', function (e) { if (!reloj.hidden && !reloj.contains(e.target) && !chip.contains(e.target)) abrir(false); });
    pintar(); setInterval(pintar, 30000);
    return chip;
  })();

  /* ==================================================================
     10. TEMPORADAS EN TODA LA PÁGINA: Día de Muertos, posadas, equinoccio y días de fiesta.
     Se prueban con ?temporada=muertos | posadas | equinoccio | fiesta  (o ?fiesta=hoy).
     Todo usa los colores del Archivo, con un toque del color de cada temporada.
     ================================================================== */
  /* Cada fiesta del calendario tiene su propio tema: colores, papel picado, partículas y una escena en la portada.
     Se activa sola en sus fechas y se prueba con ?fiesta=CLAVE (por ejemplo ?fiesta=burro, ?fiesta=tuna, ?fiesta=candelaria)
     o con parte del nombre (?fiesta=tecalco, ?fiesta=xonacahuacan). ?fiesta=hoy toma la primera de la lista. */
  var TEMAS = [
    { k: 'anionuevo', re: /a[ñn]o nuevo/i, icono: 'cohete', motivos: ['estrella', 'cohete', 'rombo', 'estrella'], part: 'chispas', escena: 'castillo', col: ['#d4a72c', '#b8325a', '#3b4f8a'], fin: '… y feliz año desde el valle' },
    { k: 'reyes', re: /reyes/i, icono: 'corona', motivos: ['corona', 'estrella', 'rombo'], part: 'chispas', escena: 'campanas', col: ['#d4a72c', '#6a3d8f', '#b8325a'], fin: '… y que los Reyes sigan llegando' },
    { k: 'mujer', re: /mujer/i, icono: 'flor', motivos: ['flor', 'estrella', 'flor', 'rombo'], part: 'petalos', escena: 'velas', col: ['#7b3f8f', '#c0436e', '#d4a72c'], fin: '… y que su memoria siga viva' },
    { k: 'agricultura', re: /agricultura/i, icono: 'maguey', motivos: ['maguey', 'semilla', 'flor', 'maguey'], part: 'semillas', escena: 'magueyes', col: ['#5d8a45', '#a0522d', '#e9b949'], fin: '… y que la tierra siga dando' },
    { k: 'cine', re: /cine/i, icono: 'mascara', motivos: ['estrella', 'mascara', 'rombo', 'estrella'], part: 'confeti', escena: 'mascaras', col: ['#c9932f', '#8a2b2b', '#2f2f3a'], fin: '… y que siga la función' },
    { k: 'independencia', re: /independencia/i, base: 'patrias', part: 'confeti' },
    { k: 'gestor', re: /gestor/i, icono: 'mascara', motivos: ['mascara', 'flor', 'rombo', 'estrella'], part: 'confeti', escena: 'mascaras', col: ['#c0436e', '#2f9c95', '#e9b949'], fin: '… y que la cultura siga en movimiento' },
    { k: 'muertos', re: /muertos/i, base: 'muertos' },
    { k: 'patrimonio', re: /patrimonio/i, icono: 'sol', motivos: ['piramide', 'sol', 'rombo', 'piramide'], part: 'luz', escena: 'campanas', col: ['#b8732f', '#3e8fb0', '#e9b949'], fin: '… y que el patrimonio siga en pie' },
    { k: 'revolucion', re: /revoluci/i, icono: 'estrella', motivos: ['estrella', 'rombo', 'campana', 'estrella'], part: 'confeti', escena: 'campanas', col: ['#1f7a3f', '#b8325a', '#d4a72c'], fin: '… tierra y memoria para todos' },
    { k: 'guadalupe', re: /guadalupe/i, icono: 'flor', motivos: ['flor', 'estrella', 'vela', 'flor'], part: 'petalos', escena: 'velas', col: ['#2f6f5e', '#c0436e', '#d4a72c'], fin: '… y que lleguen las mañanitas' },
    { k: 'navidad', re: /navidad/i, base: 'posadas', part: 'chispas' },
    { k: 'celebracion', re: /./, icono: 'campana', motivos: ['campana', 'flor', 'cohete', 'rombo'], part: 'confeti', escena: 'campanas', col: ['#c9932f', '#c0436e', '#3f8a57'], fin: '… y que siga la celebración' }
  ];
  /* adornos extra para las temporadas de siempre */
  var EXTRA_TEMPORADA = {
    muertos: { part: null, escena: 'velas' },
    posadas: { part: 'chispas', escena: 'faroles' },
    equinoccio: { part: 'luz', escena: null },
    patrias: { part: 'confeti', escena: 'campanas' }
  };
  function temaDe(nombre) { for (var i = 0; i < TEMAS.length; i++) if (TEMAS[i].re.test(nombre)) return TEMAS[i]; return TEMAS[TEMAS.length - 1]; }
  function sinAcentos(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }
  var FIESTA = (function () {
    /* si en el link pediste una temporada (?temporada=posadas, …), esa manda: la fiesta del día no la tapa */
    var qt = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1];
    if (qt && qt !== 'fiesta') return null;
    var q = ((location.search.match(/[?&]fiesta=([a-z0-9-]+)/i) || [])[1] || '').toLowerCase();
    var forzar = q === 'hoy' || /[?&]temporada=fiesta/.test(location.search), hoy = null;
    var lis = Array.prototype.slice.call(document.querySelectorAll('.fiesta:not(.pp-oculta)'));
    function nombreDe(li) { return ((li.querySelector('h3') || {}).textContent || '').trim(); }
    if (q && q !== 'hoy') lis.forEach(function (li) { if (hoy) return; var n = nombreDe(li); if (temaDe(n).k === q || sinAcentos(n).indexOf(sinAcentos(q)) > -1) hoy = li; });
    if (!hoy) lis.forEach(function (li) { if (!hoy && typeof li._faltan === 'number' && li._faltan <= 0) hoy = li; });
    if (!hoy) {                                  /* fechas aproximadas: solo si duran dos semanas o menos */
      var h = new Date(); h.setHours(0, 0, 0, 0);
      lis.forEach(function (li) {
        if (hoy || !li.hasAttribute('data-vago') || !li.hasAttribute('data-m')) return;
        var y = h.getFullYear(), m = +li.getAttribute('data-m') - 1, d = +li.getAttribute('data-d');
        var m2 = li.hasAttribute('data-m2') ? +li.getAttribute('data-m2') - 1 : m, d2 = li.hasAttribute('data-d2') ? +li.getAttribute('data-d2') : d;
        var a = new Date(y, m, d), b = new Date(y, m2, d2);
        if ((b - a) / 864e5 <= 15 && a <= h && h <= b) hoy = li;
      });
    }
    if (!hoy && forzar) hoy = lis[0];
    if (!hoy) return null;
    var lp = hoy.querySelector('.fiesta-body p'), lugar = '';
    if (lp) { lp = lp.cloneNode(true); Array.prototype.forEach.call(lp.querySelectorAll('.visually-hidden'), function (x) { x.remove(); }); lugar = lp.textContent.replace(/\s+/g, ' ').trim(); }
    var nombre = nombreDe(hoy), desc = ((hoy.querySelector('.fiesta-desc') || {}).textContent || '').trim();
    return { li: hoy, nombre: nombre, lugar: lugar, desc: desc, tema: temaDe(nombre), muns: (hoy.getAttribute('data-mun') || '').split(/\s+/).filter(Boolean) };
  })();
  if (FIESTA) { html.classList.add('pp-fiesta-hoy', 'pp-tema-' + FIESTA.tema.k); FIESTA.li.classList.add('pp-es-hoy'); }
  var TEMPO_P = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);

  /* --- dibujos de la temporada (todos en un solo color: el CSS les da el tono) --- */
  function estrellaPts(cx, cy, n, R, r) {
    var p = [];
    for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / n, d = i % 2 ? r : R; p.push((cx + Math.cos(a) * d).toFixed(1) + ' ' + (cy + Math.sin(a) * d).toFixed(1)); }
    return 'M' + p.join('L') + 'Z';
  }
  var ICONO = {
    flor: '<circle cx="12" cy="12" r="3.2"/>' + [0, 45, 90, 135, 180, 225, 270, 315].map(function (a) { var r = a * Math.PI / 180; return '<circle cx="' + (12 + Math.cos(r) * 6.2).toFixed(1) + '" cy="' + (12 + Math.sin(r) * 6.2).toFixed(1) + '" r="3"/>'; }).join(''),
    estrella: '<path d="' + estrellaPts(12, 12.6, 7, 11, 4.4) + '"/>',
    sol: '<circle cx="12" cy="12" r="4.6"/><path d="M12 1.5v3.6M12 18.9v3.6M1.5 12h3.6M18.9 12h3.6M4.6 4.6l2.5 2.5M16.9 16.9l2.5 2.5M4.6 19.4l2.5-2.5M16.9 7.1l2.5-2.5" stroke="#000" stroke-width="2" stroke-linecap="round"/>',
    picado: '<path fill-rule="evenodd" d="M4 3h16v13l-2 3.5-2-3.5-2 3.5-2-3.5-2 3.5-2-3.5-2 3.5L4 16zM12 6.5l3 3.5-3 3.5-3-3.5z"/>'
,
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
  function svgIcono(k, color) { return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="' + (color || '#000') + '">' + ICONO[k] + '</svg>'; }
  /* recortes de papel picado (bandera de 60 × 72): el negro se recorta, el blanco queda como papel */
  var RECORTE = {
    calavera: '<path d="M30 15c-8.5 0-14 5.6-14 13 0 4.6 2.2 7.8 5.4 9.4V44h17.2v-6.6c3.2-1.6 5.4-4.8 5.4-9.4 0-7.4-5.5-13-14-13z" fill="#000"/>' +
      '<circle cx="24.6" cy="28" r="3.7" fill="#fff"/><circle cx="35.4" cy="28" r="3.7" fill="#fff"/><path d="M30 32.2l-2.2 3.6h4.4z" fill="#fff"/><path d="M26.4 38.4v5.6M30 38.4v5.6M33.6 38.4v5.6" stroke="#fff" stroke-width="1.5"/>' +
      '<circle cx="30" cy="20" r="2" fill="#fff"/>',
    flor: '<circle cx="30" cy="30" r="4" fill="#000"/>' + [0, 40, 80, 120, 160, 200, 240, 280, 320].map(function (a) { var r = a * Math.PI / 180; return '<ellipse cx="' + (30 + Math.cos(r) * 9.5).toFixed(1) + '" cy="' + (30 + Math.sin(r) * 9.5).toFixed(1) + '" rx="4.6" ry="3" transform="rotate(' + a + ' ' + (30 + Math.cos(r) * 9.5).toFixed(1) + ' ' + (30 + Math.sin(r) * 9.5).toFixed(1) + ')" fill="#000"/>'; }).join(''),
    vela: '<path d="M25.5 30h9v15h-9z" fill="#000"/><path d="M30 15.5c4 4.6 4 9 0 11.6-4-2.6-4-7 0-11.6z" fill="#000"/><path d="M22 47h16" stroke="#000" stroke-width="2.4"/>',
    estrella: '<path d="' + estrellaPts(30, 31, 7, 15, 6.4) + '" fill="#000"/><circle cx="30" cy="31" r="3" fill="#fff"/>',
    sol: '<circle cx="30" cy="30" r="7" fill="#000"/><path d="M30 14v6M30 40v6M14 30h6M40 30h6M18.7 18.7l4.2 4.2M37.1 37.1l4.2 4.2M18.7 41.3l4.2-4.2M37.1 22.9l4.2-4.2" stroke="#000" stroke-width="2.6" stroke-linecap="round"/>',
    piramide: '<path d="M30 17l14 25H16z" fill="#000"/><path d="M22 34h16M25.5 28h9" stroke="#fff" stroke-width="1.4"/>',
    rombo: '<path d="M30 16l11 15-11 15-11-15z" fill="#000"/><path d="M30 24l5 7-5 7-5-7z" fill="#fff"/>',
    maguey: '<path d="M30 45c-1-8-5-14-12-18 3 6 5 12 5 18zM30 45c1-8 5-14 12-18-3 6-5 12-5 18zM28.4 45l-.9-25h5l-.9 25z" fill="#000"/>'
  };
  var gid = 0;
  function guirnalda(motivos, clase) {
    var n = movilV ? 7 : 13, h = '';
    for (var i = 0; i < n; i++) {
      var k = motivos[i % motivos.length], id = 'ppG' + (gid++);
      if (!RECORTE[k] && ICONO[k]) RECORTE[k] = '<g transform="translate(14 12) scale(1.33)" fill="#000">' + ICONO[k].replace(/fill="#fff"/g, '') + '</g>';
      h += '<li style="--pp-b:' + i + '"><svg viewBox="0 0 60 72" aria-hidden="true"><defs><mask id="' + id + '">' +
        '<path d="M0 0H60V60q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0q-3 6-6 0Z" fill="#fff"/>' + RECORTE[k] +
        '<path d="M6 53h4M14 53h4M22 53h4M30 53h4M38 53h4M46 53h4" stroke="#000" stroke-width="2"/><circle cx="8" cy="8" r="1.6" fill="#000"/><circle cx="52" cy="8" r="1.6" fill="#000"/></mask></defs>' +
        '<rect width="60" height="72" mask="url(#' + id + ')" class="pp-t' + (i % 3) + '"/></svg></li>';
    }
    var g = document.createElement('div');
    g.className = 'pp-guirnalda ' + (clase || ''); g.setAttribute('aria-hidden', 'true');
    g.innerHTML = '<ul>' + h + '</ul>';
    return g;
  }
  function diasHasta(m, d, anioSig) {
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var y = hoy.getFullYear() + (anioSig ? 1 : 0), f = new Date(y, m - 1, d);
    return Math.round((f - hoy) / 864e5);
  }
  function faltan(n) { return n === 1 ? 'Falta 1 día' : 'Faltan ' + n + ' días'; }
  (function () { if (document.getElementById('pp-patrias-css')) return; var st = document.createElement('style'); st.id = 'pp-patrias-css'; st.textContent = 'html.pp-tempo-patrias{--pp-t-a:#1f7a3f;--pp-t-b:#b8322a;--pp-t-c:#e9e4d8}'; (document.head || document.documentElement).appendChild(st); })();
  var TEMPO = {
    muertos: {
      titulo: 'Día de Muertos', icono: 'flor', motivos: ['calavera', 'flor', 'vela', 'flor'], fin: '… y la memoria nunca muere',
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
      titulo: 'Fiestas decembrinas', icono: 'estrella', motivos: ['estrella', 'vela', 'estrella', 'flor'], fin: '… y felices fiestas desde el valle',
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
      titulo: 'Fiestas patrias', icono: 'campana', motivos: ['campana', 'estrella', 'rombo', 'sol'], fin: '… ¡viva México!',
      cuenta: function () { var d = diasHasta(9, 15); return d > 0 && d <= 30 ? faltan(d) + ' para el Grito · 15 de septiembre' : d === 0 ? 'Hoy es la noche del Grito' : d === -1 ? 'Hoy, 16 de septiembre' : 'Septiembre, mes patrio'; }
    },
    equinoccio: {
      titulo: 'Equinoccio de primavera', icono: 'sol', motivos: ['sol', 'piramide', 'sol', 'rombo'], fin: '… y vuelve a salir el sol',
      cuenta: function () {
        var d = diasHasta(3, 21);
        if (d > 0 && d <= 30) return faltan(d) + ' · 21 de marzo';
        if (d === 0) return 'Hoy el sol se alinea con la Pirámide del Sol';
        if (d < 0 && d > -4) return 'La primavera ya llegó al valle';
        return 'Alrededor del 21 de marzo';
      }
    },
    fiesta: {
      titulo: FIESTA ? FIESTA.nombre : 'Día de fiesta', icono: FIESTA && FIESTA.tema.icono ? FIESTA.tema.icono : 'picado',
      motivos: FIESTA && FIESTA.tema.motivos ? FIESTA.tema.motivos : ['rombo', 'flor', 'piramide', 'sol', 'maguey'], fin: FIESTA && FIESTA.tema.fin ? FIESTA.tema.fin : '… y que siga la fiesta',
      cuenta: function () { return FIESTA ? (FIESTA.lugar.replace(/\s*\(.*$/, '') || 'En el valle') : 'En el valle'; }
    }
  };

  (function temporadas() {
    var P = TEMPO_P;
    if (TEMPORADA && TEMPORADA !== 'fiesta') html.classList.add('pp-temporada-' + TEMPORADA);
    if (!P) return;
    var T = TEMPO[P];
    html.classList.add('pp-tempo', 'pp-tempo-' + P);
    var hero = document.querySelector('.hero'), mov = nivel() >= 2;

    /* el ícono de la temporada en los separadores de sección */
    html.style.setProperty('--pp-tempo-icono', 'url("data:image/svg+xml,' + encodeURIComponent(svgIcono(T.icono)) + '")');

    /* boleto de cine con la temporada, arriba del título */
    var col = document.querySelector('.hero-grid > div:first-child'), ojo = col && col.querySelector('.hero-eyebrow');
    if (col) {
      var b = document.createElement('p');
      b.className = 'pp-boleto';
      b.innerHTML = '<span class="pp-boleto__talon" aria-hidden="true">' + svgIcono(T.icono, 'currentColor') + '</span>' +
        '<span class="pp-boleto__txt"><small>' + (FIESTA ? '¡Hoy celebramos en el valle!' : 'Temporada en el valle') + '</small>' +
        '<b>' + esc2(FIESTA ? FIESTA.nombre : T.titulo) + '</b><span>' + esc2(FIESTA ? (FIESTA.lugar || 'En el valle') : T.cuenta()) + '</span>' + (FIESTA && FIESTA.desc ? '<em>' + esc2(FIESTA.desc) + '</em>' : '') + '</span>';
      col.insertBefore(b, ojo || col.firstChild);
    }

    /* guirnalda de papel picado a lo ancho de la portada */
    if (hero && P !== 'equinoccio') hero.appendChild(guirnalda(T.motivos, 'pp-guirnalda--hero'));
    /* la guirnalda de la sección de fiestas también se viste de temporada */
    var picFiestas = document.querySelector('#fiestas .pp-picado');
    if (picFiestas) picFiestas.classList.add('pp-picado--tempo');

    /* equinoccio: rayos de sol detrás de la maqueta */
    if (P === 'equinoccio' && hero) { var r = document.createElement('div'); r.className = 'pp-rayos'; r.setAttribute('aria-hidden', 'true'); hero.insertBefore(r, hero.firstChild); }

    /* posadas: cielo con estrellas en la portada y una piñata que se puede romper */
    if (P === 'posadas' && hero) {
      var est = document.createElement('div'); est.className = 'pp-cielo'; est.setAttribute('aria-hidden', 'true');
      var he = ''; for (var i = 0; i < (movilV ? 14 : 30); i++) he += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' + (Math.random() * 60).toFixed(1) + '%;--r:' + (-Math.random() * 4).toFixed(2) + 's;--s:' + (0.5 + Math.random() * 0.9).toFixed(2) + '"></i>';
      est.innerHTML = he; hero.insertBefore(est, hero.firstChild);
      pinata(hero);

    }

    /* Día de Muertos: pétalos de cempasúchil que cruzan toda la página (pocos y ligeros) */
    if (P === 'muertos' && mov) {
      var capa = document.createElement('div'); capa.className = 'pp-petalos-pagina'; capa.setAttribute('aria-hidden', 'true');
      var hp = ''; for (var k = 0; k < (movilV ? 6 : 12); k++) hp += '<i style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (14 + Math.random() * 12).toFixed(1) + 's;--r:' + (-Math.random() * 26).toFixed(1) + 's;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + ';--v:' + ((Math.random() - 0.5) * 30).toFixed(0) + 'vw"></i>';
      capa.innerHTML = hp; document.body.appendChild(capa);
    }

    /* la banda final: veladoras en Muertos; en las demás, los focos toman el color de la temporada */
    var cta = document.querySelector('.cta-band');
    if (cta && P === 'muertos') {
      var vel = document.createElement('div'); vel.className = 'pp-veladoras'; vel.setAttribute('aria-hidden', 'true');
      var hv = ''; for (var v = 0; v < (movilV ? 9 : 18); v++) hv += '<i style="--h:' + (16 + (v * 37 % 5) * 5) + 'px;--r:' + (-(v * 0.37 % 1.3)).toFixed(2) + 's"><b></b></i>';
      vel.innerHTML = hv; cta.appendChild(vel);
    }

    /* la fiesta de la temporada se marca en la lista de fiestas */
    var marca = FIESTA ? FIESTA.li : P === 'posadas' ? document.querySelector('.fiesta[data-m="12"][data-d="16"]') : P === 'equinoccio' ? document.querySelector('.fiesta[data-m="3"][data-d="20"]') : P === 'fiesta' ? FIESTA.li : null;
    if (marca) {
      marca.classList.add('pp-fiesta-tempo');
      var sello = document.createElement('span'); sello.className = 'pp-fiesta-sello'; sello.setAttribute('aria-hidden', 'true');
      sello.textContent = FIESTA ? '¡Hoy!' : 'Temporada';
      marca.appendChild(sello);
    }

    /* el cartel de "Fin" cambia su despedida */
    var sub = document.querySelector('.pp-fin__sub'); if (sub) sub.textContent = T.fin;
    var fin = document.querySelector('.pp-fin__cuadro');
    if (fin) { var ic = document.createElement('span'); ic.className = 'pp-fin__icono'; ic.setAttribute('aria-hidden', 'true'); ic.innerHTML = svgIcono(T.icono, 'currentColor'); fin.insertBefore(ic, fin.firstChild); }

    /* ---------- lo propio de cada fiesta y temporada, en toda la página ---------- */
    var TM = FIESTA ? FIESTA.tema : null, EX = EXTRA_TEMPORADA[P] || {};
    var part = (TM && TM.part) || EX.part, esc = (TM && TM.escena) || EX.escena;
    /* los colores de la fiesta, siempre mezclados con los tuyos (el CSS hace la mezcla) */
    if (TM && TM.col) { html.classList.add('pp-tema'); html.style.setProperty('--pp-tf-a', TM.col[0]); html.style.setProperty('--pp-tf-b', TM.col[1]); html.style.setProperty('--pp-tf-c', TM.col[2]); }
    if (part && mov) particulas(part);
    if (esc && hero) escena(esc, hero);
    /* el municipio de la fiesta se enciende en el mapa y en la cinta de nombres */
    if (FIESTA && FIESTA.muns.length) {
      var NOM = { tecamac: 'Tecámac', teotihuacan: 'Teotihuacán', sanmartin: 'San Martín', acolman: 'Acolman', otumba: 'Otumba', axapusco: 'Axapusco', nopaltepec: 'Nopaltepec', temascalapa: 'Temascalapa' };
      var marcarMapa = function () {
        var hay = false;
        FIESTA.muns.forEach(function (m) { Array.prototype.forEach.call(document.querySelectorAll('.pp-mapa-svg [data-mun="' + m + '"]'), function (el) { el.classList.add('pp-mun-fiesta'); hay = true; }); });
        return hay;
      };
      if (!marcarMapa()) { var tries = 0, iv = setInterval(function () { if (marcarMapa() || ++tries > 40) clearInterval(iv); }, 500); }
      setTimeout(function () {
        Array.prototype.forEach.call(document.querySelectorAll('.pp-cinta span'), function (s) {
          var tx = s.textContent.trim();
          FIESTA.muns.forEach(function (m) { if (NOM[m] && tx.indexOf(NOM[m]) === 0) s.classList.add('pp-cinta-fiesta'); });
        });
      }, 400);
    }
  })();

  /* partículas ligeras que cruzan la pantalla (pocas, solo con animaciones completas) */
  function particulas(tipo) {
    var sube = /^(burbujas|chispas|luz)$/.test(tipo), n = movilV ? 7 : 14, h = '';
    for (var i = 0; i < n; i++) {
      h += '<i class="pp-t' + (i % 3) + '" style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + ((sube ? 11 : 13) + Math.random() * 10).toFixed(1) + 's;--r:' + (-Math.random() * 22).toFixed(1) +
        's;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + ';--v:' + ((Math.random() - 0.5) * 24).toFixed(0) + 'vw;--g:' + ((Math.random() - 0.5) * 720).toFixed(0) + 'deg"></i>';
    }
    var c = document.createElement('div');
    c.className = 'pp-part pp-part--' + tipo + (sube ? ' pp-part--sube' : ''); c.setAttribute('aria-hidden', 'true');
    c.innerHTML = h; document.body.appendChild(c);
  }

  /* escena dibujada al pie de la portada (o colgando arriba): magueyes, nopales, acueducto, burro, castillo… */
  function escena(tipo, hero) {
    var W = 1200, s = '', k, x;
    function rep(n, f) { var o = ''; for (var i = 0; i < n; i++) o += f(i); return o; }
    var maguey = function (cx, e) { return '<g transform="translate(' + cx + ' 120) scale(' + e + ')"><path d="M0 0C-2-22-10-40-30-58C-20-38-14-20-10 0zM0 0C2-22 10-40 30-58C20-38 14-20 10 0zM-4 0L-3-70h6L4 0zM0 0C-8-14-24-22-46-26C-30-16-18-8-12 0zM0 0C8-14 24-22 46-26C30-16 18-8 12 0z"/></g>'; };
    var D = {
      magueyes: function () { return rep(11, function (i) { var cx = 40 + i * 112 + (i % 2 ? 18 : 0); return '<g class="pp-t' + (i % 3 === 1 ? 1 : 0) + '">' + maguey(cx, 0.75 + (i * 37 % 5) / 10) + '</g>'; }); },
      nopales: function () {
        return rep(8, function (i) {
          var cx = 60 + i * 150, e = 0.8 + (i * 29 % 4) / 10;
          return '<g transform="translate(' + cx + ' 120) scale(' + e + ')"><g class="pp-t1"><ellipse cx="0" cy="-26" rx="17" ry="26"/><ellipse cx="-20" cy="-62" rx="12" ry="17" transform="rotate(-24 -20 -62)"/><ellipse cx="20" cy="-66" rx="12" ry="17" transform="rotate(20 20 -66)"/></g>' +
            '<g class="pp-t0"><ellipse cx="-24" cy="-82" rx="5" ry="6.5"/><ellipse cx="-12" cy="-80" rx="5" ry="6.5"/><ellipse cx="18" cy="-86" rx="5" ry="6.5"/><ellipse cx="30" cy="-82" rx="5" ry="6.5"/><ellipse cx="0" cy="-54" rx="5" ry="6.5"/></g></g>';
        });
      },
      acueducto: function () {
        var o = '<g class="pp-t0"><rect x="0" y="34" width="' + W + '" height="12"/>';
        for (x = 0; x < W; x += 80) o += '<path d="M' + x + ' 46h80v74h-14v-30a26 26 0 00-52 0v30h-14z"/>';
        return o + '</g><g class="pp-t1">' + rep(30, function (i) { return '<rect x="' + (i * 40 + 6) + '" y="28" width="24" height="5" rx="1"/>'; }) + '</g>';
      },
      velas: function () {
        return rep(18, function (i) {
          var cx = 34 + i * 66, hh = 26 + (i * 37 % 5) * 7;
          return '<g transform="translate(' + cx + ' 120)"><rect x="-7" y="' + (-hh) + '" width="14" height="' + hh + '" rx="2" class="pp-t2"/><path class="pp-llama pp-t0" style="--r:' + (-(i * 0.37 % 1.3)).toFixed(2) + 's" d="M0 ' + (-hh - 22) + 'c6 7 6 13 0 18-6-5-6-11 0-18z"/></g>';
        });
      },
      cocoles: function () {
        return rep(6, function (i) {
          var cx = 760 + i * 74, cy = 96 - (i % 2) * 22;
          return '<g transform="translate(' + cx + ' ' + cy + ') rotate(' + (i % 2 ? -8 : 10) + ')"><path class="pp-t0" d="M0-26L34 0 0 26-34 0z"/><g class="pp-t2">' + rep(7, function (j) { return '<ellipse cx="' + ((j * 9) % 30 - 14) + '" cy="' + ((j * 13) % 26 - 12) + '" rx="2.2" ry="1.3"/>'; }) + '</g></g>';
        });
      },
      alfombra: function () {
        var o = '<rect x="0" y="78" width="' + W + '" height="42" class="pp-t1" opacity=".35"/>';
        for (x = 30; x < W; x += 60) {
          k = (x / 60) % 3 | 0;
          o += '<g transform="translate(' + x + ' 99)"><path class="pp-t' + k + '" d="M0-16L16 0 0 16-16 0z"/><circle r="5" class="pp-t' + ((k + 1) % 3) + '"/></g>';
        }
        return o;
      },
      burro: function () {
        return '<g class="pp-burro"><g class="pp-burro__cuerpo pp-t0"><path d="M40 70c0-10 8-15 18-15h48c8 0 12-5 14-13l4-14-3-22h7l3 20 6-20h7l-4 24c8 2 14 8 14 17 0 7-5 11-12 11l-7 14v50h-11v-39h-4l-10 39h-11l5-40H58l-6 40H41l4-41c-4-3-5-6-5-11z" transform="scale(.6) translate(0 60)"/></g>' +
          '<path class="pp-t1" d="M72 70h22l-3 8H75z"/><circle cx="82" cy="72" r="4" class="pp-t2"/></g>';
      },
      castillo: function () {
        return '<g transform="translate(1100 -38) scale(1.3)"><g class="pp-t0"><rect x="-3" y="20" width="6" height="100"/><rect x="-40" y="62" width="80" height="4"/></g>' +
          '<g class="pp-rueda pp-t1" style="transform-origin:0 22px"><circle cx="0" cy="22" r="16" fill="none" stroke-width="3" stroke="currentColor"/><path d="M0 2v40M-20 22h40M-14-6l28 56M14-6l-28 56" stroke="currentColor" stroke-width="2"/></g>' +
          '<g class="pp-rueda pp-rueda--b pp-t2" style="transform-origin:-40px 64px"><circle cx="-40" cy="64" r="11" fill="none" stroke-width="2.5" stroke="currentColor"/><path d="M-40 50v28M-54 64h28" stroke="currentColor" stroke-width="2"/></g>' +
          '<g class="pp-rueda pp-t2" style="transform-origin:40px 64px"><circle cx="40" cy="64" r="11" fill="none" stroke-width="2.5" stroke="currentColor"/><path d="M40 50v28M26 64h28" stroke="currentColor" stroke-width="2"/></g></g>';
      },
      mascaras: function () {
        var ojo = 'style="fill:var(--bg-0)"';
        return '<g transform="translate(1040 112) rotate(-10)"><path class="pp-t0" d="M-30-80h60v40a30 30 0 01-60 0z"/><ellipse cx="-12" cy="-58" rx="7" ry="4" ' + ojo + '/><ellipse cx="12" cy="-58" rx="7" ry="4" ' + ojo + '/><path d="M-14-34q14 14 28 0q-14 6-28 0z" ' + ojo + '/></g>' +
          '<g transform="translate(1110 104) rotate(12)"><path class="pp-t1" d="M-30-80h60v40a30 30 0 01-60 0z"/><ellipse cx="-12" cy="-56" rx="7" ry="4" ' + ojo + '/><ellipse cx="12" cy="-56" rx="7" ry="4" ' + ojo + '/><path d="M-14-28q14-14 28 0q-14-6-28 0z" ' + ojo + '/></g>';
      }
    };
    var arriba = { campanas: 1, faroles: 1 };
    var el = document.createElement('div');
    el.className = 'pp-escena pp-escena--' + tipo + (arriba[tipo] ? ' pp-escena--arriba' : '');
    el.setAttribute('aria-hidden', 'true');
    if (tipo === 'campanas') {
      var campana = '<svg viewBox="0 0 24 26">' + ICONO.campana + '</svg>';
      el.innerHTML = '<i class="pp-t0">' + campana + '</i><i class="pp-t1">' + campana + '</i>';
    } else if (tipo === 'faroles') {
      el.innerHTML = rep(movilV ? 4 : 7, function (i) { return '<i class="pp-t' + (i % 3) + '" style="--r:' + (-(i * 0.6)).toFixed(1) + 's"><b></b></i>'; });
    } else if (D[tipo]) {
      el.innerHTML = '<svg viewBox="0 0 ' + W + ' 120" preserveAspectRatio="xMidYMax slice">' + D[tipo]() + '</svg>';
    } else return;
    hero.appendChild(el);
  }

  /* la piñata de las posadas: se mece con el viento y, al pegarle, se rompe y suelta dulces */
  function pinata(hero) {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pp-pinata'; b.setAttribute('aria-label', 'Romper la piñata');
    var picos = '';
    for (var i = 0; i < 7; i++) {
      var a = -90 + i * 360 / 7;
      picos += '<g class="pp-pinata__pico pp-t' + (i % 2 ? 2 : 0) + '" style="--a:' + a + 'deg"><g transform="rotate(' + a + ' 60 84)"><path d="M78 76L112 84 78 92z"/><path class="pp-pinata__fleco" d="M108 81l9-4M110 84h10M108 87l9 4"/></g></g>';
    }
    b.innerHTML = '<svg viewBox="0 -60 120 210" aria-hidden="true"><path class="pp-pinata__cuerda" d="M60 -60v122"/>' + picos +
      '<g class="pp-pinata__cuerpo"><circle cx="60" cy="84" r="22" class="pp-t1"/><path d="M42 74q18 8 36 0M40 86q20 8 40 0M44 98q16 6 32 0" class="pp-pinata__raya"/></g></svg>';
    /* en pantallas angostas cuelga junto al boleto de la temporada, para no tapar la maqueta */
    var col = window.matchMedia && matchMedia('(max-width: 1000px)').matches && document.querySelector('.hero-grid > div:first-child');
    (col || hero).appendChild(b);
    var rota = false;
    b.addEventListener('click', function () {
      if (rota) return; rota = true;
      b.classList.add('is-rota'); b.setAttribute('aria-label', 'La piñata está rota');
      Sonido.paleta(); setTimeout(Sonido.campana, 120); vibrar(30);
      if (nivel() >= 2) {
        var r = b.getBoundingClientRect(), d = document.createElement('div');
        d.className = 'pp-dulces'; d.setAttribute('aria-hidden', 'true');
        var h = ''; for (var k = 0; k < (movilV ? 18 : 30); k++) h += '<i class="pp-t' + (k % 3) + '" style="--x:' + (r.left + r.width / 2).toFixed(0) + 'px;--y:' + (r.top + r.height * 0.56).toFixed(0) + 'px;--dx:' + ((Math.random() - 0.5) * 340).toFixed(0) + 'px;--dy:' + (80 + Math.random() * 380).toFixed(0) + 'px;--g:' + ((Math.random() - 0.5) * 720).toFixed(0) + 'deg;--d:' + (1.2 + Math.random() * 0.9).toFixed(2) + 's"></i>';
        d.innerHTML = h; document.body.appendChild(d);
        setTimeout(function () { d.remove(); }, 2600);
      }
      aviso('¡Rompiste la piñata! Feliz posada desde el valle.');
      setTimeout(function () { b.classList.remove('is-rota'); b.setAttribute('aria-label', 'Romper la piñata'); rota = false; }, 7000);
    });
  }

  /* 11. papel picado el día de una fiesta: "¡Hoy es…!" (se prueba con ?fiesta=hoy) */
  (function fiestaHoy() {
    var forzar = /[?&](fiesta=|temporada=fiesta)/.test(location.search);
    setTimeout(function () {
      if (!FIESTA) return;
      var hoy = FIESTA.li, nombre = FIESTA.nombre, lugar = FIESTA.lugar;
      hoy.classList.add('pp-es-hoy');
      if (!forzar && sesion('focine-fiesta-hoy') === nombre) return;
      sesion('focine-fiesta-hoy', nombre);
      aviso('¡Hoy es ' + nombre + (lugar ? ', en ' + lugar.replace(/ · /g, ', ') : '') + '!');
      if (nivel() < 2) return;
      var lluvia = document.createElement('div');
      lluvia.className = 'pp-lluvia-picado'; lluvia.setAttribute('aria-hidden', 'true');
      var n = movilV ? 18 : 34, hh = '';
      for (var i = 0; i < n; i++) hh += '<i class="pp-t' + (i % 3) + '" style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (2.6 + Math.random() * 2.2).toFixed(2) + 's;--r:' + (Math.random() * 0.9).toFixed(2) + 's;--g:' + ((Math.random() - 0.5) * 540).toFixed(0) + 'deg;--v:' + ((Math.random() - 0.5) * 18).toFixed(1) + 'vw"></i>';
      lluvia.innerHTML = hh; document.body.appendChild(lluvia);
      Sonido.campana();
      setTimeout(function () { lluvia.remove(); }, 5600);
    }, 900);
  })();

  /* 15. hojas de calendario: al pasar o tocar una fiesta, la fecha gira y muestra el día y el año de la próxima vez */
  (function hojas() {
    var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    Array.prototype.forEach.call(document.querySelectorAll('.fiesta[data-kind="fixed"]'), function (li) {
      var fd = li.querySelector('.fiesta-date'), m = +li.getAttribute('data-m'), d = +li.getAttribute('data-d');
      if (!fd || !m || !d) return;
      var fin = li.getAttribute('data-m2') ? new Date(hoy.getFullYear(), +li.getAttribute('data-m2') - 1, +li.getAttribute('data-d2')) : new Date(hoy.getFullYear(), m - 1, d);
      var f = new Date(hoy.getFullYear(), m - 1, d);
      if (fin < hoy) f = new Date(hoy.getFullYear() + 1, m - 1, d);
      var dorso = document.createElement('span');
      dorso.className = 'pp-hoja-dorso'; dorso.setAttribute('aria-hidden', 'true');
      dorso.innerHTML = '<small>' + DIAS[f.getDay()].slice(0, 3) + '</small><b>' + f.getFullYear() + '</b>';
      fd.classList.add('pp-hoja'); fd.appendChild(dorso);
      fd.setAttribute('title', 'La próxima vez: ' + DIAS[f.getDay()] + ' ' + d + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1] + ' de ' + f.getFullYear());
      var sr = document.createElement('span');
      sr.className = 'visually-hidden'; sr.textContent = ' (la próxima vez cae en ' + DIAS[f.getDay()] + ', ' + f.getFullYear() + ')';
      var p = li.querySelector('.fiesta-body p'); if (p) p.appendChild(sr);
      if (!punteroFino) li.addEventListener('click', function (e) { if (e.target.closest('a, button')) return; li.classList.toggle('pp-hoja-vuelta'); });
    });
  })();

  /* 14. nombres de lugares en el texto: al pasar el mouse se iluminan en el mapa y en la cinta */
  (function lugares() {
    var NOMBRES = [['San Martín de las Pirámides', 'sanmartin'], ['Teotihuacán', 'teotihuacan'], ['Acolman', 'acolman'], ['Otumba', 'otumba'],
      ['Axapusco', 'axapusco'], ['Nopaltepec', 'nopaltepec'], ['Tecámac', 'tecamac'], ['Temascalapa', 'temascalapa'], ['Tepetlaoxtoc', 'tepetlaoxtoc']];
    var re = new RegExp('(' + NOMBRES.map(function (n) { return n[0]; }).join('|') + ')'), ID = {};
    NOMBRES.forEach(function (n) { ID[n[0]] = n[1]; });
    var zonas = document.querySelectorAll('.hero .lede, .fiesta-body p, .territory__lead');
    Array.prototype.forEach.call(zonas, function (z) {
      var w = document.createTreeWalker(z, NodeFilter.SHOW_TEXT, null), nodos = [], t;
      while ((t = w.nextNode())) if (re.test(t.nodeValue)) nodos.push(t);
      nodos.forEach(function (tn) {
        var frag = document.createDocumentFragment(), partes = tn.nodeValue.split(re);
        partes.forEach(function (p, i) {
          if (i % 2) { var s = document.createElement('span'); s.className = 'pp-lugar'; s.setAttribute('data-lugar', ID[p]); s.textContent = p; frag.appendChild(s); }
          else if (p) frag.appendChild(document.createTextNode(p));
        });
        tn.parentNode.replaceChild(frag, tn);
      });
    });
    function quitar(clase) { Array.prototype.forEach.call(document.querySelectorAll('.' + clase), function (el) { el.classList.remove(clase); }); }
    function encender(id) {
      quitar('pp-lugar-on');
      if (!id) return;
      Array.prototype.forEach.call(document.querySelectorAll('.pp-mapa-svg [data-mun="' + id + '"], .pp-mapa-svg [data-et="' + id + '"], .pp-lugar[data-lugar="' + id + '"]'), function (el) { el.classList.add('pp-lugar-on'); });
      var nombre = NOMBRES.filter(function (n) { return n[1] === id; })[0][0].split(' ')[0];
      Array.prototype.forEach.call(document.querySelectorAll('.pp-cinta span'), function (s) { if (s.textContent.indexOf(nombre) === 0) s.classList.add('pp-lugar-on'); });
    }
    document.addEventListener('mouseover', function (e) { var l = e.target.closest && e.target.closest('.pp-lugar'); encender(l ? l.getAttribute('data-lugar') : null); });
    /* en el mapa: al pasar por un municipio también se iluminan sus menciones en el texto */
    document.addEventListener('mouseover', function (e) {
      var m = e.target.closest && e.target.closest('.pp-mapa-svg path.mun'); if (!m) return;
      var id = m.getAttribute('data-mun');
      Array.prototype.forEach.call(document.querySelectorAll('.pp-lugar'), function (s) { s.classList.toggle('pp-lugar-on', s.getAttribute('data-lugar') === id); });
    });
  })();

  /* 13. paisaje sonoro del valle: viento, pájaros de día, grillos de noche y una campana lejana.
         Solo suena con el botón de sonido encendido y con la maqueta a la vista. */
  (function paisaje() {
    var panel = document.querySelector('.hero-panel');
    if (!panel || !(window.AudioContext || window.webkitAudioContext)) return;
    var a = null, viento = null, gan = null, timer = 0, visto = true, sonando = false;
    function hora() { return horaValle().h; }
    function arrancar() {
      if (sonando) return;
      a = Sonido.contexto(); if (!a) return;
      sonando = true;
      /* viento: ruido filtrado que respira despacio */
      var n = a.sampleRate * 4, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0), ult = 0;
      for (var i = 0; i < n; i++) { ult = (ult + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = ult * 3.5; }
      viento = a.createBufferSource(); viento.buffer = b; viento.loop = true;
      var f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      gan = a.createGain(); gan.gain.setValueAtTime(0.0001, a.currentTime); gan.gain.exponentialRampToValueAtTime(0.05, a.currentTime + 2.5);
      var lfo = a.createOscillator(), lg = a.createGain(); lfo.frequency.value = 0.08; lg.gain.value = 0.02; lfo.connect(lg); lg.connect(gan.gain); lfo.start();
      viento.connect(f); f.connect(gan); gan.connect(segura(a, 'ambiente')); viento.start();
      viento._lfo = lfo;
      programar();
    }
    function parar() {
      if (!sonando) return; sonando = false; clearTimeout(timer);
      try { gan.gain.setTargetAtTime(0.0001, a.currentTime, 0.4); var v = viento; setTimeout(function () { try { v.stop(); v._lfo.stop(); } catch (e) {} }, 1500); } catch (e) {}
    }
    function pajaro() {
      var t = a.currentTime, o = a.createOscillator(), g = a.createGain(), base = 2600 + Math.random() * 1600, notas = 2 + Math.floor(Math.random() * 3);
      o.type = 'sine'; g.gain.value = 0.0001;
      for (var k = 0; k < notas; k++) {
        var t0 = t + k * 0.13;
        o.frequency.setValueAtTime(base, t0); o.frequency.exponentialRampToValueAtTime(base * (1.25 + Math.random() * 0.3), t0 + 0.08);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.02, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
      }
      o.connect(g); g.connect(segura(a, 'ambiente')); o.start(t); o.stop(t + notas * 0.13 + 0.1);
    }
    function grillo() {
      var t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.value = 4300 + Math.random() * 300; g.gain.value = 0.0001;
      for (var k = 0; k < 3; k++) { var t0 = t + k * 0.07; g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.012, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.05); }
      o.connect(g); g.connect(segura(a, 'ambiente')); o.start(t); o.stop(t + 0.3);
    }
    function campanaLejos() {
      var t = a.currentTime;
      [392, 784].forEach(function (fr, i) {
        var o = a.createOscillator(), g = a.createGain(); o.type = 'sine'; o.frequency.value = fr;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i ? 0.006 : 0.016, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.5);
        o.connect(g); g.connect(segura(a, 'ambiente')); o.start(t); o.stop(t + 3.6);
      });
    }
    /* BIBLIOTECA DE SONIDOS (solo ?debug=1): el paisaje de la portada */
    if (/[?&]debug=1\b/.test(location.search)) (function () {
      var G = 'Paisaje de la portada (portada-wow.js)', S = window.SONOTECA = window.SONOTECA || [];
      function con(fn) { return function () { a = a || Sonido.contexto(); if (!a) { var era = Sonido.activo(); Sonido.poner(true); a = Sonido.contexto(); if (!era) setTimeout(function () { Sonido.poner(false); }, 5000); } if (a) fn(); }; }
      S.push({ id: 'port-pajaro', grupo: G, nombre: 'Pájaro', tocar: con(pajaro) }, { id: 'port-grillo', grupo: G, nombre: 'Grillo', tocar: con(grillo) },
        { id: 'port-campana', grupo: G, nombre: 'Campana lejana', tocar: con(campanaLejos) },
        { id: 'port-viento', grupo: G, nombre: 'Viento de la portada (12 s)', tocar: function () { var ya = sonando; con(arrancar)(); if (ya) return; var t = setTimeout(parar, 12000); return { parar: function () { clearTimeout(t); parar(); } }; } });
    })();
    var ultimaCampana = 0;
    function programar() {
      if (!sonando) return;
      timer = setTimeout(function () {
        if (!sonando) return;
        if (!Sonido.contexto()) { parar(); return; }
        var h = hora(), noche = h >= 20 || h < 6;
        if (noche) grillo(); else if (Math.random() < 0.6) pajaro();
        if (Date.now() - ultimaCampana > 45000 && Math.random() < 0.15) { ultimaCampana = Date.now(); campanaLejos(); }
        programar();
      }, 1400 + Math.random() * 2600);
    }
    function revisar() { if (Sonido.activo() && !html.classList.contains('a11y-silencio') && visto && !document.hidden) arrancar(); else parar(); }
    document.addEventListener('focine-sonido', revisar);
    document.addEventListener('visibilitychange', revisar);
    new MutationObserver(revisar).observe(html, { attributes: true, attributeFilter: ['class'] });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visto = es[0].isIntersecting; revisar(); }).observe(panel);
    /* si el sonido ya estaba encendido de otra visita, el navegador pide un primer toque antes de sonar */
    addEventListener('pointerdown', function uno() { removeEventListener('pointerdown', uno); revisar(); });
  })();

  var hacerPostal = function () {};
  /* 17. postal del valle: guarda o comparte una imagen de la maqueta tal como se ve ahora */
  (function postal() {
    var panel = document.querySelector('.hero-panel.con-3d'), cv = panel && panel.querySelector('canvas.pp-valle');
    if (!panel || !cv) return;
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pp-valle-postal';
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 15l5-5 4 4 3-3 6 6"/><circle cx="16" cy="9" r="1.6"/></svg><span>Guardar postal</span>';
    b.setAttribute('aria-label', 'Guardar una postal del valle con la maqueta como se ve ahora');
    /* va debajo del texto de la maqueta, para no tapar el valle */
    var pie = panel.querySelector('.hero-panel-caption');
    (pie || panel).appendChild(b);
    b.addEventListener('click', function () { hacerPostal(false); });
    /* si ya recorrió todo el museo, el botón lo dice */
    setTimeout(function () { if (window.FocineAvance && FocineAvance.completo()) { b.querySelector('span').textContent = 'Guardar mi postal final'; b.setAttribute('aria-label', 'Guardar la postal de tu recorrido completo por el museo'); } }, 0);
    window.FocinePostal = function (t) { hacerPostal(t); };
    hacerPostal = function (dorada) {
      /* postal final: la persona ya recorrió todas las salas (se elige sola, o desde el sello «museo completo») */
      var FINAL = dorada === 'final' || (!dorada && window.FocineAvance && FocineAvance.completo());
      if (dorada === 'final') dorada = false;
      var NSALAS = window.FocineAvance ? FocineAvance.salas().length : 0;
      /* postal apaisada de 1800 × 1200: la maqueta como fotografía a la izquierda y el reverso de postal a la derecha */
      var D = digital(), W = 1800, H = 1200, c = document.createElement('canvas'); c.width = W; c.height = H;
      var x = c.getContext('2d');
      function hx(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
      function mez(a, b, t) { var A = hx(a), B = hx(b); return 'rgb(' + [0, 1, 2].map(function (i) { return Math.round(A[i] + (B[i] - A[i]) * t); }).join(',') + ')'; }
      /* tus colores: Antiguo, Digital o la edición dorada */
      var K = D ? { papel: '#0a1120', papel2: '#0d1526', tinta: '#e9f1f8', tinta2: '#b6c6d8', acento: '#38e6d4', oro: '#d9b24c' }
        : { papel: '#f4ead0', papel2: '#ece0c4', tinta: '#2c2013', tinta2: '#6b5539', acento: '#a9762f', oro: '#c9932f' };
      if (dorada) K = { papel: '#2c2013', papel2: '#241a0f', tinta: '#f4ead0', tinta2: '#d8c49a', acento: '#c9932f', oro: '#e8c27a' };
      /* el toque de la temporada, mezclado con tus colores */
      /* las fechas especiales llevan SUS colores, iguales en Antiguo y Digital (no se mezclan con el modo) */
      var KF = { tinta: '#2c2013', acento: '#a9762f', oro: '#c9932f' };
      var P = TEMPO_P, TT = {
        muertos: [mez(KF.oro, '#e8741a', 0.55), mez(KF.tinta, '#7b2d6a', 0.55), mez(KF.acento, '#c0436e', 0.5)],
        posadas: [KF.oro, mez(KF.tinta, '#a3321f', 0.6), mez(KF.tinta, '#2f6a45', 0.5)],
        equinoccio: [mez(KF.oro, '#ff8a1f', 0.3), KF.acento, KF.oro],
        fiesta: FIESTA && FIESTA.tema.col ? [mez(KF.acento, FIESTA.tema.col[0], 0.6), mez(KF.oro, FIESTA.tema.col[1], 0.5), mez(KF.acento, FIESTA.tema.col[2], 0.5)] : [KF.acento, KF.oro, mez(KF.acento, '#c0436e', 0.45)]
      }[P] || [K.acento, K.oro, K.tinta2];
      var titulo = getComputedStyle(document.querySelector('.hero h1') || document.body).fontFamily, cuerpo = getComputedStyle(document.body).fontFamily;
      var hv = horaValle(), hoy = new Date(), fv = { d: hoy.getDate(), m: hoy.getMonth(), y: hoy.getFullYear() };
      try { new Intl.DateTimeFormat('en-US', { timeZone: 'America/Mexico_City', day: 'numeric', month: 'numeric', year: 'numeric' }).formatToParts(hoy).forEach(function (q) { if (q.type === 'day') fv.d = +q.value; if (q.type === 'month') fv.m = q.value - 1; if (q.type === 'year') fv.y = +q.value; }); } catch (e) {}

      /* papel con grano y viñeta */
      x.fillStyle = K.papel; x.fillRect(0, 0, W, H);
      var az = 7; function rnd() { az = (az * 9301 + 49297) % 233280; return az / 233280; }
      x.fillStyle = D ? 'rgba(160,220,255,.05)' : 'rgba(90,60,20,.07)';
      for (var i = 0; i < 9000; i++) x.fillRect(rnd() * W, rnd() * H, 1.4, 1.4);
      var vi = x.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, W * 0.72);
      vi.addColorStop(0, 'rgba(0,0,0,0)'); vi.addColorStop(1, D ? 'rgba(0,0,0,.35)' : 'rgba(90,60,20,.16)');
      x.fillStyle = vi; x.fillRect(0, 0, W, H);
      /* marco doble con esquinas */
      x.strokeStyle = K.acento; x.lineWidth = 4; x.strokeRect(34, 34, W - 68, H - 68);
      x.lineWidth = 1.5; x.strokeRect(48, 48, W - 96, H - 96);
      [[48, 48], [W - 48, 48], [48, H - 48], [W - 48, H - 48]].forEach(function (p) { x.save(); x.translate(p[0], p[1]); x.rotate(Math.PI / 4); x.fillStyle = K.acento; x.fillRect(-9, -9, 18, 18); x.fillStyle = K.papel; x.fillRect(-4, -4, 8, 8); x.restore(); });

      /* la fotografía: la maqueta con borde de papel, ligeramente girada */
      var fx = 110, fy = 120, fw = 1000, fh = 940;
      x.save(); x.translate(fx + fw / 2, fy + fh / 2); x.rotate(-0.018);
      x.shadowColor = 'rgba(0,0,0,' + (D ? 0.6 : 0.28) + ')'; x.shadowBlur = 38; x.shadowOffsetY = 16;
      x.fillStyle = D ? '#e9f1f8' : '#fbf6e8'; x.fillRect(-fw / 2 - 22, -fh / 2 - 22, fw + 44, fh + 44);
      x.shadowColor = 'transparent';
      /* la foto se toma más alta y se recorta arriba: así la maqueta llena el cuadro */
      var foto = Valle && Valle.foto ? Valle.foto(fw * 1.5, Math.round(fh * 1.5 * 1.25)) : cv;
      var r = foto.width / foto.height, sw, sh, sx, sy;
      if (r > fw / fh) { sh = foto.height; sw = sh * fw / fh; sx = (foto.width - sw) / 2; sy = 0; } else { sw = foto.width; sh = sw * fh / fw; sx = 0; sy = Math.max(0, (foto.height - sh) * 0.12); }
      x.drawImage(foto, sx, sy, sw, sh, -fw / 2, -fh / 2, fw, fh);
      /* adorno de temporada sobre la fotografía */
      if (P === 'muertos' || P === 'fiesta' || P === 'posadas') {
        x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-fw / 2, -fh / 2 + 14); x.quadraticCurveTo(0, -fh / 2 + 48, fw / 2, -fh / 2 + 14); x.stroke();
        for (var b = 0; b < 11; b++) {
          var bx = -fw / 2 + 30 + b * (fw - 60) / 10, by = -fh / 2 + 14 + Math.sin(b / 10 * Math.PI) * 30;
          x.fillStyle = TT[b % 3]; x.beginPath(); x.moveTo(bx - 26, by); x.lineTo(bx + 26, by); x.lineTo(bx + 26, by + 50);
          for (var z = 0; z < 6; z++) x.lineTo(bx + 26 - (z + 0.5) * 52 / 6, by + (z % 2 ? 50 : 56));
          x.lineTo(bx - 26, by + 50); x.closePath(); x.fill();
          x.fillStyle = 'rgba(255,255,255,.55)'; x.beginPath(); x.arc(bx, by + 24, 7, 0, 6.29); x.fill();
        }
      } else if (P === 'equinoccio') {
        var gr = x.createRadialGradient(fw * 0.12, -fh * 0.42, 0, fw * 0.12, -fh * 0.42, fw * 0.55);
        gr.addColorStop(0, 'rgba(255,190,90,.55)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = gr; x.fillRect(-fw / 2, -fh / 2, fw, fh);
      }
      x.strokeStyle = 'rgba(0,0,0,.15)'; x.lineWidth = 1; x.strokeRect(-fw / 2, -fh / 2, fw, fh);
      if (FINAL) {
        /* sello dorado de «museo completo» sobre la esquina de la fotografía */
        x.save(); x.translate(fw / 2 - 120, fh / 2 - 120); x.rotate(-0.22);
        x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 18; x.shadowOffsetY = 6;
        var sgr = x.createRadialGradient(-30, -30, 10, 0, 0, 120); sgr.addColorStop(0, '#f6dc96'); sgr.addColorStop(0.6, '#d4a440'); sgr.addColorStop(1, '#9c6f1f');
        x.fillStyle = sgr; x.beginPath();
        for (var dz = 0; dz < 48; dz++) { var ang = dz / 48 * 6.2832, rr2 = dz % 2 ? 100 : 108; x.lineTo(Math.cos(ang) * rr2, Math.sin(ang) * rr2); }
        x.closePath(); x.fill(); x.shadowColor = 'transparent';
        x.strokeStyle = 'rgba(60,40,10,.6)'; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, 84, 0, 6.29); x.stroke(); x.beginPath(); x.arc(0, 0, 58, 0, 6.29); x.stroke();
        x.fillStyle = '#3a2810'; x.textAlign = 'center'; x.font = '700 13px ' + cuerpo;
        var arco = 'MUSEO DIGITAL · RECORRIDO COMPLETO · ';
        for (var tq = 0; tq < arco.length; tq++) { var aa = -Math.PI / 2 + tq / arco.length * 6.2832; x.save(); x.translate(Math.cos(aa) * 71, Math.sin(aa) * 71); x.rotate(aa + Math.PI / 2); x.fillText(arco[tq], 0, 4); x.restore(); }
        x.font = '700 46px ' + titulo; x.fillText('★', 0, 8); x.font = '700 15px ' + cuerpo; x.fillText(String(fv.y), 0, 34);
        x.restore(); x.textAlign = 'left';
      }
      x.restore();

      /* reverso: línea divisoria */
      var cx0 = 1190;
      x.strokeStyle = K.acento; x.globalAlpha = 0.45; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx0 - 26, 140); x.lineTo(cx0 - 26, H - 140); x.stroke(); x.globalAlpha = 1;

      /* timbre con borde dentado */
      var tx = 1490, ty = 110, tw = 200, th = 240;
      x.save(); x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 10; x.shadowOffsetY = 4;
      x.fillStyle = D ? '#e9f1f8' : '#fffaf0'; x.fillRect(tx, ty, tw, th); x.restore();
      x.fillStyle = K.papel;
      for (var px = tx; px <= tx + tw; px += 16) { x.beginPath(); x.arc(px, ty, 6, 0, 6.29); x.fill(); x.beginPath(); x.arc(px, ty + th, 6, 0, 6.29); x.fill(); }
      for (var py = ty; py <= ty + th; py += 16) { x.beginPath(); x.arc(tx, py, 6, 0, 6.29); x.fill(); x.beginPath(); x.arc(tx + tw, py, 6, 0, 6.29); x.fill(); }
      var ix = tx + 16, iy = ty + 16, iw = tw - 32, ih = th - 32;
      var cg = x.createLinearGradient(0, iy, 0, iy + ih); cg.addColorStop(0, dorada ? '#3a2a16' : (D ? '#0d1526' : TT[0])); cg.addColorStop(1, dorada ? '#2c2013' : (D ? '#0a1120' : mez(K.papel, '#c9932f', 0.35)));
      x.fillStyle = cg; x.fillRect(ix, iy, iw, ih);
      /* dibujo del timbre: sol (o el ícono de la temporada) y la Pirámide del Sol */
      x.fillStyle = dorada ? '#e8c27a' : (D ? K.oro : '#fff3d6'); x.beginPath(); x.arc(ix + iw * 0.68, iy + ih * 0.32, 22, 0, 6.29); x.fill();
      x.fillStyle = dorada ? '#c9932f' : (D ? K.acento : mez(K.tinta, K.acento, 0.35));
      x.beginPath(); x.moveTo(ix + 14, iy + ih - 34); x.lineTo(ix + iw * 0.45, iy + ih * 0.42); x.lineTo(ix + iw - 14, iy + ih - 34); x.closePath(); x.fill();
      x.fillStyle = 'rgba(255,255,255,.35)'; for (var e = 1; e < 4; e++) x.fillRect(ix + 14 + e * 12, iy + ih - 34 - e * 22, iw - 28 - e * 24, 2);
      x.fillStyle = dorada ? '#f4ead0' : (D ? K.tinta : '#fffaf0'); x.textAlign = 'center';
      x.font = '700 15px ' + cuerpo; x.fillText('MÉXICO · FOCINE', ix + iw / 2, iy + ih - 12);
      x.textAlign = 'left'; x.font = '600 22px ' + titulo; x.fillText(String(fv.y), ix + 10, iy + 30);

      /* matasellos encima del timbre */
      var mx = tx - 52, my = ty + th * 0.6;
      x.save(); x.globalAlpha = 0.78; x.strokeStyle = D ? K.acento : mez(K.tinta, K.acento, 0.25); x.fillStyle = x.strokeStyle; x.lineWidth = 3;
      x.beginPath(); x.arc(mx, my, 78, 0, 6.29); x.stroke(); x.lineWidth = 1.5; x.beginPath(); x.arc(mx, my, 62, 0, 6.29); x.stroke();
      var texto = 'VALLE DE TEOTIHUACÁN · MUSEO DIGITAL · ';
      x.font = '700 12.5px ' + cuerpo; x.textAlign = 'center';
      for (var t = 0; t < texto.length; t++) { var a = -Math.PI / 2 + t / texto.length * Math.PI * 2; x.save(); x.translate(mx + Math.cos(a) * 70, my + Math.sin(a) * 70); x.rotate(a + Math.PI / 2); x.fillText(texto[t], 0, 4); x.restore(); }
      var MES = ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'];
      x.font = '700 26px ' + cuerpo; x.fillText(fv.d + ' ' + MES[fv.m], mx, my + 2); x.font = '600 18px ' + cuerpo; x.fillText(String(fv.y), mx, my + 26);
      x.lineWidth = 3; for (var w2 = 0; w2 < 4; w2++) { x.beginPath(); for (var q = 0; q <= 220; q += 6) x.lineTo(mx + 86 + q, my - 30 + w2 * 18 + Math.sin(q / 14) * 5); x.stroke(); }
      x.restore(); x.textAlign = 'left';

      /* texto principal */
      var lx = cx0, ly = 470;
      x.fillStyle = TT[0] === K.acento ? K.acento : TT[0]; x.font = '700 22px ' + cuerpo;
      var pre = FINAL ? 'RECORRÍ COMPLETO EL MUSEO DIGITAL' : dorada ? 'EDICIÓN DORADA · 5 DE 5 FOTOGRAMAS' : (P ? 'EDICIÓN ' + ({ muertos: 'DÍA DE MUERTOS', posadas: 'DE POSADAS', equinoccio: 'DEL EQUINOCCIO', fiesta: 'DE FIESTA' })[P] : 'SALUDOS DESDE EL');
      if ('letterSpacing' in x) x.letterSpacing = '4px';
      var tp = 22; while (x.measureText(pre).width > W - 130 - lx && tp > 14) { tp--; x.font = '700 ' + tp + 'px ' + cuerpo; }
      x.fillText(pre, lx, ly);
      if ('letterSpacing' in x) x.letterSpacing = '0px';
      x.fillStyle = K.tinta; x.font = '600 84px ' + titulo; x.fillText('Valle de', lx - 4, ly + 92); x.fillText('Teotihuacán', lx - 4, ly + 182);
      x.fillStyle = dorada ? K.oro : K.acento; x.font = 'italic 500 42px ' + titulo; x.fillText(FINAL ? 'recorrí toda su memoria' : 'una sola memoria', lx, ly + 246);
      /* renglones de postal escritos a mano */
      var lineas = [FINAL ? (NSALAS > 1 ? 'Visité las ' + NSALAS + ' salas de principio a fin' : 'Visité el museo de principio a fin') : P === 'fiesta' && FIESTA ? '¡Hoy es ' + FIESTA.nombre + '!' : 'Con cariño, desde el Museo Digital de la Memoria Audiovisual',
        hoy.toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'America/Mexico_City' }) + ' · ' + (hv.h < 10 ? '0' : '') + hv.h + ':' + (hv.m < 10 ? '0' : '') + hv.m + ' h',
        'Fundaciones Xilu Xahui y FADIS · 1905 – 1990'];
      lineas.forEach(function (l, k) {
        var yy = ly + 330 + k * 68;
        x.strokeStyle = K.tinta2; x.globalAlpha = 0.5; x.setLineDash([2, 7]); x.lineWidth = 1.5; x.beginPath(); x.moveTo(lx, yy + 10); x.lineTo(W - 120, yy + 10); x.stroke(); x.setLineDash([]); x.globalAlpha = 1;
        var tam = k === 0 ? 34 : 28, texto2 = l.charAt(0).toUpperCase() + l.slice(1), ancho = W - 130 - lx;
        do { x.font = 'italic ' + (k === 0 ? '500 ' : '400 ') + tam + 'px ' + titulo; tam -= 1; } while (x.measureText(texto2).width > ancho && tam > 16);
        x.fillStyle = k === 0 ? K.tinta : K.tinta2; x.fillText(texto2, lx + 6, yy);
      });
      /* tira de película al pie */
      var fy2 = H - 128, fx2 = lx, fw2 = W - 120 - lx;
      x.fillStyle = K.tinta; x.fillRect(fx2, fy2, fw2, 34);
      x.fillStyle = K.papel; for (var s = fx2 + 8; s < fx2 + fw2 - 12; s += 26) { x.fillRect(s, fy2 + 5, 13, 6); x.fillRect(s, fy2 + 23, 13, 6); }
      Sonido.proyector();
      var nombre = (FINAL ? 'postal-recorrido-completo' : dorada ? 'postal-dorada' : P ? 'postal-' + P : 'postal') + '-valle-teotihuacan.jpg';
      function bajar(blob) {
        var url = URL.createObjectURL(blob), l = document.createElement('a');
        l.href = url; l.download = nombre; document.body.appendChild(l); l.click(); l.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        aviso('Tu postal del valle se guardó en descargas.');
      }
      c.toBlob(function (blob) {
        if (!blob) return;
        var archivo = window.File ? new File([blob], nombre, { type: 'image/jpeg' }) : null;
        if (tactil && archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
          navigator.share({ files: [archivo], title: 'Postal del Valle de Teotihuacán', text: 'Desde el Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán · Fundación Xilu Xahui y Fundación FADIS' }).catch(function (e) { if (e && e.name !== 'AbortError') bajar(blob); });
        } else bajar(blob);
      }, 'image/jpeg', 0.92);
    };
  })();

  /* 4. "Ver en tu mesa": la maqueta en realidad aumentada (solo teléfonos y tabletas que lo permiten) */
  (function verEnMesa() {
    var panel = document.querySelector('.hero-panel.con-3d');
    if (!panel || !tactil) return;
    var ua = navigator.userAgent || '', ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1), android = /Android/i.test(ua);
    var base = new URL('assets/modelos/', location.href).href, a = document.createElement('a');
    a.className = 'pp-valle-ar';
    a.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg><span>Ver en tu mesa</span>';
    if (ios) {
      if (!(a.relList && a.relList.supports && a.relList.supports('ar'))) return;
      a.rel = 'ar'; a.href = base + 'valle.usdz';
      var img = document.createElement('img'); img.alt = ''; img.width = 1; img.height = 1;
      img.src = 'data:image/gif;base64,R0lGODlhAQABAAAAACw=';
      a.insertBefore(img, a.firstChild);
    } else if (android) {
      if (location.protocol !== 'https:') return;      /* Scene Viewer necesita la página publicada en https */
      a.href = 'intent://arvr.google.com/scene-viewer/1.2?file=' + encodeURIComponent(base + 'valle.glb') + '&mode=ar_preferred&title=' + encodeURIComponent('Valle de Teotihuacán') +
        '#Intent;scheme=https;package=com.google.android.googlequicksearchbox;action=android.intent.action.VIEW;S.browser_fallback_url=' + encodeURIComponent(location.href.split('#')[0]) + ';end;';
    } else return;
    a.setAttribute('aria-label', 'Ver la maqueta del valle sobre tu mesa con realidad aumentada');
    panel.appendChild(a);
  })();

  /* 18. código secreto (↑ ↑ ↓ ↓ ← → ← → B A): modo película muda */
  (function peliculaMuda() {
    var SEC = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'], pos = 0, velo = null;
    addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase();
      var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      pos = k === SEC[pos] ? pos + 1 : (k === SEC[0] ? 1 : 0);
      konamiPos = pos;
      if (pos < SEC.length) return;
      pos = 0;
      var on = !html.classList.contains('pp-mudo');
      html.classList.toggle('pp-mudo', on);
      if (on && !velo) { velo = document.createElement('div'); velo.className = 'pp-mudo-velo'; velo.setAttribute('aria-hidden', 'true'); velo.innerHTML = '<i></i><i></i><i></i>'; document.body.appendChild(velo); }
      if (!on && velo) { velo.remove(); velo = null; }
      Sonido.proyector();
      aviso(on ? 'Modo película muda. Repite el código para volver al color.' : 'Volviste al color.');
      if (on) setTimeout(function () { fotograma('muda'); }, 4200);
    });
  })();

  /* ==================================================================
     TERCERA TANDA · cierre de la portada
     ================================================================== */

  /* 19. colección de 5 fotogramas escondidos (se guarda solo en este navegador) */
  var FOTOGRAMAS = [
    ['palabra', 'Una palabra mágica del valle, escrita en cualquier parte'],
    ['rollo', 'El logo guarda un rollo si insistes'],
    ['muda', 'Un viejo código de videojuegos'],
    ['tren', 'Algo que cruza el valle echando humo'],
    ['fin', 'Al final de la película']
  ];
  function fotogramasVistos() { try { return JSON.parse(localStorage.getItem('focine-fotogramas') || '[]'); } catch (e) { return []; } }
  function fotograma(id) {
    var v = fotogramasVistos();
    if (v.indexOf(id) >= 0) return;
    v.push(id); guardar('focine-fotogramas', JSON.stringify(v));
    Sonido.campana();
    if (v.length < FOTOGRAMAS.length) { aviso('Encontraste un fotograma escondido · ' + v.length + ' de ' + FOTOGRAMAS.length); return; }
    /* la colección completa: postal dorada */
    var d = document.createElement('div');
    d.className = 'pp-rollo pp-coleccion'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); d.setAttribute('aria-labelledby', 'ppColT');
    d.innerHTML = '<div class="pp-rollo__cuadro"><p class="pp-rollo__pre">Colección completa · 5 de 5 fotogramas</p><h2 id="ppColT">Eres parte del archivo</h2>' +
      '<p class="pp-rollo__txt">Encontraste todos los fotogramas escondidos del Museo Digital de la Memoria Audiovisual. Llévate la postal dorada del valle.</p>' +
      '<div class="pp-coleccion__btns"><button type="button" class="cta-btn pp-col-postal">Descargar postal dorada</button><button type="button" class="ghost-btn pp-col-cerrar">Seguir recorriendo</button></div></div>';
    var previo = document.activeElement;
    function cerrar() { d.classList.remove('is-visible'); setTimeout(function () { d.remove(); }, 400); if (previo && previo.focus) previo.focus(); }
    d.addEventListener('click', function (e) {
      if (e.target.closest('.pp-col-postal')) { hacerPostal(true); cerrar(); }
      else if (e.target === d || e.target.closest('.pp-col-cerrar')) cerrar();
    });
    d.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
      if (e.key === 'Tab') { var bs = d.querySelectorAll('button'), i = Array.prototype.indexOf.call(bs, document.activeElement); e.preventDefault(); bs[(i + (e.shiftKey ? bs.length - 1 : 1)) % bs.length].focus(); }
    });
    document.body.appendChild(d);
    requestAnimationFrame(function () { d.classList.add('is-visible'); d.querySelector('button').focus(); });
  }
  (function finSecreto() {
    var f = document.querySelector('.pp-fin__cuadro');
    if (f) f.addEventListener('click', function () { fotograma('fin'); });
  })();

  /* 2. nombres al tocar la maqueta (y al pasar el mouse en computadora) */
  (function nombres() {
    var panel = document.querySelector('.hero-panel.con-3d');
    if (!panel || !Valle) return;
    var et = document.createElement('div');
    et.className = 'pp-valle-nombre'; et.setAttribute('role', 'status');
    panel.appendChild(et);
    var timer = 0, actual = null, fijoHasta = 0, TOCABLES = { tecamac: 1, temascalapa: 1 };
    et.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-valle-nombre__ir'); if (!b) return;
      e.stopPropagation(); et.classList.remove('is-visible', 'es-tocable'); actual = null;
      if (window.FocineMapa) FocineMapa.abrir(b.getAttribute('data-mun'));
    });
    function mostrar(p, fijo) {
      if (fijo) fijoHasta = Date.now() + (p && TOCABLES[p.id] ? 6000 : 3500);
      if (!p) { if (!fijo) { et.classList.remove('is-visible', 'es-tocable'); actual = null; } return; }
      /* Tecámac y Temascalapa: al tocarlos, la etiqueta trae un botón que abre su ficha en el mapa del valle */
      var tocable = fijo && TOCABLES[p.id] && window.FocineMapa;
      if (actual !== p.id || fijo) {
        et.textContent = p.n; actual = p.id;
        if (tocable) { var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'pp-valle-nombre__ir'; bt.setAttribute('data-mun', p.id); bt.innerHTML = 'Ver su ficha <span aria-hidden="true">↓</span>'; et.appendChild(bt); }
        et.classList.toggle('es-tocable', !!tocable);
      }
      et.style.left = p.x + 'px'; et.style.top = p.y + 'px';
      et.classList.add('is-visible');
      clearTimeout(timer); if (fijo) timer = setTimeout(function () { et.classList.remove('is-visible', 'es-tocable'); actual = null; }, TOCABLES[p.id] ? 6000 : 3500);
    }
    function local(e) { var r = Valle.lienzo.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    panel.addEventListener('click', function (e) {
      if (e.target.closest('a, button, input, label, .pp-valle-reloj')) return;
      var q = local(e), p = Valle.nombreEn(q[0], q[1], tactil ? 44 : 34);
      mostrar(p, true);
      if (p) { Sonido.tic(); if (p.id === 'tren') fotograma('tren'); }
    });
    if (punteroFino) {
      var raf = 0, ultimoE = null;
      panel.addEventListener('pointermove', function (e) {
        ultimoE = e; if (raf) return;
        raf = requestAnimationFrame(function () {
          raf = 0; if (!ultimoE || ultimoE.target.closest('a, button, input, .pp-valle-reloj')) return;
          var q = local(ultimoE), p = Valle.nombreEn(q[0], q[1], 30);
          panel.style.cursor = p && (TOCABLES[p.id] || p.id === 'tren') ? 'pointer' : '';
          if (p) mostrar(p, false); else if (Date.now() > fijoHasta) mostrar(null, false);
        });
      });
      panel.addEventListener('pointerleave', function () { mostrar(null, false); });
    }
  })();

  /* 7. entrada de película: al pulsar "Entrar a las salas" con la maqueta a la vista, la cámara se lanza a la Pirámide del Sol */
  (function entradaCine() {
    var panel = document.querySelector('.hero-panel.con-3d');
    if (!panel || !Valle) return;
    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest && e.target.closest('a[href]');
      if (!a || !/(^|\/)salas\.html(\?|#|$)/.test(a.getAttribute('href') || '') || nivel() < 2) return;
      var r = panel.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.3 || r.top > innerHeight * 0.7) return;      /* la maqueta no se ve: transición normal */
      e.preventDefault(); e.stopPropagation();
      Sonido.proyector();
      var destino = a.href;
      /* la cámara se lanza a la pirámide y enseguida pasa el tren de vapor (transicion.js) */
      if (window.FocineTransicion && FocineTransicion.ir) { Valle.entrar(function () {}); setTimeout(function () { FocineTransicion.ir(destino); }, 420); return; }
      Valle.entrar(function () {
        try { sessionStorage.setItem('focine-transicion', String(Date.now())); } catch (er) {}
        location.href = destino;
      });
    }, true);
  })();

  /* 11. contador de metraje: la página como una película de 85 minutos (uno por año, 1905–1990) */
  (function metraje() {
    var m = document.createElement('div');
    m.className = 'pp-metraje'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<i></i><span>00:00:00:00</span>';
    document.body.appendChild(m);
    var sp = m.querySelector('span'), raf = 0, texto = '', vis = null, ultimoM = 0;
    function dos(n) { return (n < 10 ? '0' : '') + n; }
    function pintar() {
      raf = 0;
      var y = posY(), max = (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight, f = max > 0 ? Math.min(1, y / max) : 0;
      var seg = f * 85 * 60, h = Math.floor(seg / 3600), mi = Math.floor(seg / 60) % 60, s = Math.floor(seg) % 60, fr = Math.floor((seg % 1) * 24);
      var t = dos(h) + ':' + dos(mi) + ':' + dos(s) + ':' + dos(fr);
      if (t !== texto) { texto = t; sp.textContent = t; }
      var v = y > 240; if (v !== vis) { vis = v; m.classList.toggle('is-visible', v); }
    }
    /* en media y baja el contador avanza 8 veces por segundo (es un adorno; así no compite con el scroll) */
    addEventListener('scroll', function () {
      if (raf) return;
      if (!gamaAlta()) { var falta = 125 - (performance.now() - ultimoM); if (falta > 0) { raf = setTimeout(function () { raf = 0; ultimoM = performance.now(); pintar(); }, falta); return; } ultimoM = performance.now(); }
      raf = requestAnimationFrame(pintar);
    }, { passive: true });
    pintar();
  })();

  /* 13. el ícono de la pestaña cambia con el modo y la temporada */
  (function icono() {
    var link = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (!link) return;
    var original = link.getAttribute('href');
    function svg() {
      var D = digital(), fondo = D ? '#060a14' : '#2c2013', tinta = D ? '#38e6d4' : '#e8c27a', T = TEMPO_P, adorno = '';
      if (T === 'muertos') adorno = '<g fill="#f0902a">' + [0, 60, 120, 180, 240, 300].map(function (a) { return '<circle cx="' + (50 + 30 * Math.cos(a * Math.PI / 180)).toFixed(1) + '" cy="' + (50 + 30 * Math.sin(a * Math.PI / 180)).toFixed(1) + '" r="13"/>'; }).join('') + '</g><circle cx="50" cy="50" r="20" fill="#f7b23b"/>';
      else if (T === 'posadas') adorno = '<path d="M50 8l8 26h27l-22 16 8 26-21-16-21 16 8-26-22-16h27z" fill="#c9932f" opacity=".95"/>';
      else if (T === 'equinoccio') adorno = '<circle cx="50" cy="50" r="40" fill="none" stroke="#f1a33a" stroke-width="6" stroke-dasharray="6 7"/>';
      else if (T === 'fiesta') adorno = '<circle cx="50" cy="50" r="40" fill="none" stroke="' + (FIESTA && FIESTA.tema.col ? FIESTA.tema.col[0] : '#c9932f') + '" stroke-width="7" stroke-dasharray="3 6"/>';
      return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><circle cx="50" cy="50" r="48" fill="' + fondo + '"/>' + adorno +
        '<circle cx="50" cy="50" r="' + (T ? 26 : 38) + '" fill="' + fondo + '" stroke="' + tinta + '" stroke-width="3"/>' +
        '<text x="50" y="' + (T ? 61 : 66) + '" text-anchor="middle" font-family="Georgia,serif" font-weight="700" font-size="' + (T ? 32 : 46) + '" fill="' + tinta + '">F</text></svg>';
    }
    function poner() { link.setAttribute('href', 'data:image/svg+xml,' + encodeURIComponent(svg())); }
    poner();
    new MutationObserver(poner).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    addEventListener('beforeprint', function () { link.setAttribute('href', original); });
  })();

  /* 14. mensaje en la pestaña cuando la persona se va a otra */
  (function pestana() {
    var titulo = document.title;
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) { titulo = document.title; document.title = 'La memoria te espera… · Museo Digital'; }
      else document.title = titulo;
    });
  })();

  /* 15. las cifras de arriba giran como contador mecánico */
  (function odometro() {
    var els = document.querySelectorAll('.hero-meta [data-count]');
    if (!els.length || !('IntersectionObserver' in window)) return;
    Array.prototype.forEach.call(els, function (el) {
      var fin = el.getAttribute('data-count'), ini = el.getAttribute('data-from') || '0';
      var nuevo = el.cloneNode(false);
      nuevo.removeAttribute('data-count'); nuevo.removeAttribute('data-from');
      nuevo.className = (nuevo.className ? nuevo.className + ' ' : '') + 'pp-odo';
      var a = String(ini), b = String(fin);
      while (a.length < b.length) a = '0' + a;
      nuevo.innerHTML = b.split('').map(function (d, i) {
        var desde = +a[i], hasta = +d + (a[i] === d ? 0 : (i === b.length - 1 ? 10 : 0)), tira = '';
        for (var k = 0; k <= 19; k++) tira += '<b>' + (k % 10) + '</b>';
        return '<span class="pp-odo__col" style="--desde:' + desde + ';--hasta:' + hasta + ';--i:' + i + '"><span class="pp-odo__tira">' + tira + '</span></span>';
      }).join('');
      el.parentNode.replaceChild(nuevo, el);
    });
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); requestAnimationFrame(function () { e.target.classList.add('is-gira'); }); } });
    }, { threshold: 0.6 });
    Array.prototype.forEach.call(document.querySelectorAll('.pp-odo'), function (n) { o.observe(n); });
  })();

  /* 18. "Bienvenido de nuevo": recuerda dónde se quedó la persona (solo en su navegador) */
  (function regreso() {
    var CLAVE = 'focine-recuerdo', sc = document.getElementById('timelineScroller'), anioVisto = null;
    function anioCentro() {
      if (!sc) return null;
      var r = sc.getBoundingClientRect(), mitad = r.left + r.width / 2, mejor = null, dist = 1e9;
      Array.prototype.forEach.call(sc.querySelectorAll('.timeline-card'), function (cd) { var b = cd.getBoundingClientRect(), d = Math.abs(b.left + b.width / 2 - mitad); if (d < dist) { dist = d; mejor = cd; } });
      var y = mejor && ((mejor.querySelector('.years') || {}).textContent || '').match(/\d{4}/);
      return y ? +y[0] : null;
    }
    if (sc) sc.addEventListener('scroll', function () { if (sc.scrollLeft > 30) anioVisto = anioCentro(); }, { passive: true });
    function guardarAhora() {
      var antes = {}; try { antes = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) {}
      guardar(CLAVE, JSON.stringify({ t: Date.now(), anio: anioVisto || antes.anio || null }));
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) guardarAhora(); });
    addEventListener('pagehide', guardarAhora);
    var datos = null; try { datos = JSON.parse(localStorage.getItem(CLAVE) || 'null'); } catch (e) {}
    var forzar = /[?&]regreso=1/.test(location.search);
    if (forzar && !(datos && datos.anio)) datos = { t: 0, anio: 1948 };
    if (!datos || !datos.anio || (!forzar && Date.now() - datos.t < 20 * 60 * 1000)) return;
    setTimeout(function () {
      var t = document.createElement('div');
      t.className = 'pp-regreso'; t.setAttribute('role', 'status');
      t.innerHTML = '<p><b>Bienvenido de nuevo.</b> La última vez te quedaste en <b>' + datos.anio + '</b>.</p>' +
        '<button type="button" class="pp-regreso__si">Seguir en ' + datos.anio + '</button><button type="button" class="pp-regreso__no" aria-label="Cerrar aviso">×</button>';
      document.body.appendChild(t);
      requestAnimationFrame(function () { t.classList.add('is-visible'); });
      var quitar = function () { t.classList.remove('is-visible'); setTimeout(function () { t.remove(); }, 400); };
      var auto = setTimeout(quitar, 14000);
      t.querySelector('.pp-regreso__no').addEventListener('click', function () { clearTimeout(auto); quitar(); });
      t.querySelector('.pp-regreso__si').addEventListener('click', function () {
        clearTimeout(auto); quitar();
        var hist = document.getElementById('historia'); if (!hist) return;
        hist.scrollIntoView({ behavior: nivel() >= 2 ? 'smooth' : 'auto' });
        var card = null;
        Array.prototype.forEach.call(sc ? sc.querySelectorAll('.timeline-card') : [], function (cd) { if (((cd.querySelector('.years') || {}).textContent || '').indexOf(String(datos.anio)) >= 0) card = cd; });
        if (card) setTimeout(function () {
          sc.scrollTo({ left: card.offsetLeft - (sc.clientWidth - card.offsetWidth) / 2, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
          card.setAttribute('tabindex', '-1'); card.focus({ preventScroll: true });
        }, nivel() >= 2 ? 700 : 50);
      });
    }, 1600);
  })();

  /* 17. app instalable: botón discreto en el pie cuando el navegador lo permite */
  var botonInstalar = null;
  (function instalar() {
    var aviso2 = null;
    addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault(); aviso2 = e;
      if (botonInstalar) botonInstalar.hidden = false;
    });
    addEventListener('appinstalled', function () { if (botonInstalar) botonInstalar.hidden = true; aviso('¡Listo! El museo quedó en tu pantalla de inicio.'); });
    var pie = document.querySelector('.site-footer .wrap');
    if (!pie) return;
    var fila = document.createElement('div');
    fila.className = 'pp-pie-extra';
    fila.innerHTML = '<button type="button" class="pp-pie-boton pp-pie-atajos"><kbd>?</kbd> Atajos de teclado</button>' +
      '<button type="button" class="pp-pie-boton pp-pie-instalar" hidden>Instalar el museo en tu teléfono o computadora</button>';
    pie.appendChild(fila);
    botonInstalar = fila.querySelector('.pp-pie-instalar');
    if (aviso2) botonInstalar.hidden = false;
    botonInstalar.addEventListener('click', function () {
      if (!aviso2) return;
      aviso2.prompt(); aviso2.userChoice.finally(function () { aviso2 = null; botonInstalar.hidden = true; });
    });
    fila.querySelector('.pp-pie-atajos').addEventListener('click', function () { abrirAtajos(); });
  })();

  /* 21. atajos de teclado (la tecla ? muestra la ayuda) */
  var abrirAtajos = function () {};
  (function atajos() {
    var dlg = null, previo = null, prev = '', buf = '';
    var LISTA = [['?', 'Mostrar u ocultar esta ayuda'], ['M', 'Cambiar entre modo Antiguo y Digital'], ['S', 'Encender o apagar los sonidos'], ['A', 'Abrir las opciones de accesibilidad'],
      ['H', 'Cambiar la hora de la maqueta'], ['P', 'Guardar una postal del valle'], ['L', 'Ir a la línea del tiempo'], ['I', 'Volver al inicio'], ['C', 'Noche de cine: oscurecer todo menos lo que ves']];
    function cerrar() { if (!dlg) return; dlg.classList.remove('is-visible'); var d = dlg; dlg = null; setTimeout(function () { d.remove(); }, 300); if (previo && previo.focus) previo.focus(); }
    abrirAtajos = function () {
      if (dlg) { cerrar(); return; }
      previo = document.activeElement;
      var v = fotogramasVistos();
      dlg = document.createElement('div');
      dlg.className = 'pp-atajos'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'ppAtajosT');
      dlg.innerHTML = '<div class="pp-atajos__cuadro"><h2 id="ppAtajosT">Atajos de teclado</h2><dl>' +
        LISTA.map(function (l) { return '<div><dt><kbd>' + l[0] + '</kbd></dt><dd>' + l[1] + '</dd></div>'; }).join('') + '</dl>' +
        '<p class="pp-atajos__nota">Los atajos no funcionan mientras escribes en un campo de texto.</p>' +
        '<h3>Fotogramas escondidos · ' + v.length + ' de ' + FOTOGRAMAS.length + '</h3><ul class="pp-atajos__pistas">' +
        FOTOGRAMAS.map(function (f) { var ok = v.indexOf(f[0]) >= 0; return '<li class="' + (ok ? 'is-ok' : '') + '"><span aria-hidden="true">' + (ok ? '✓' : '·') + '</span> ' + esc2(f[1]) + (ok ? '<span class="visually-hidden"> (encontrado)</span>' : '') + '</li>'; }).join('') + '</ul>' +
        '<button type="button" class="cta-btn pp-atajos__cerrar">Cerrar</button></div>';
      dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.pp-atajos__cerrar')) cerrar(); });
      dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } if (e.key === 'Tab') { e.preventDefault(); dlg.querySelector('button').focus(); } });
      document.body.appendChild(dlg);
      requestAnimationFrame(function () { dlg.classList.add('is-visible'); dlg.querySelector('button').focus(); });
    };
    var PALABRA = 'teotihuacan';
    addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || !e.key) return;
      var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
      var k = e.key.toLowerCase();
      if (k.length === 1) buf = (buf + k.normalize('NFD').replace(/[̀-ͯ]/g, '')).slice(-12);
      var anterior = prev; prev = k;
      if (k === '?') { e.preventDefault(); abrirAtajos(); return; }
      if (dlg || document.querySelector('.pp-rollo, .pp-coleccion')) return;
      /* si la persona está escribiendo la palabra secreta o el código, no se disparan atajos */
      for (var n = 2; n <= Math.min(buf.length, PALABRA.length); n++) if (PALABRA.indexOf(buf.slice(-n)) === 0) return;
      if (konamiPos > 0 || (k === 'a' && anterior === 'b')) return;
      var hecho = true;
      if (k === 'm') { var sw = document.getElementById('modeSwitch'); if (sw) sw.click(); }
      else if (k === 's') { window.FocineSonidoPortada.alternar(); }
      else if (k === 'a') { if (window.FocineA11y && FocineA11y.abrir) FocineA11y.abrir(); else hecho = false; }
      else if (k === 'h') { abrirReloj(); var hp = document.querySelector('.hero-panel'); if (hp) hp.scrollIntoView({ block: 'center', behavior: nivel() >= 2 ? 'smooth' : 'auto' }); }
      else if (k === 'p') hacerPostal(false);
      else if (k === 'l') { var hi = document.getElementById('historia'), sc = document.getElementById('timelineScroller'); if (hi) hi.scrollIntoView({ behavior: nivel() >= 2 ? 'smooth' : 'auto' }); if (sc) setTimeout(function () { sc.focus({ preventScroll: true }); }, 400); }
      else if (k === 'i') scrollTo({ top: 0, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
      else hecho = false;
      if (hecho) e.preventDefault();
    });
  })();

  /* ==================================================================
     OPTIMIZACIÓN: las animaciones que no se ven se pausan
     (lo que está fuera de la pantalla no gasta batería ni hace lento el desplazamiento)
     ================================================================== */
  (function pausarFueraDeVista() {
    if (!('IntersectionObserver' in window)) return;
    var zonas = document.querySelectorAll('.hero, .pp-cinta, main > section, .cta-band, .pp-fin, .site-footer');
    var o = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.target.classList.toggle('pp-fuera', !e.isIntersecting); });
    }, { rootMargin: '120px 0px' });
    Array.prototype.forEach.call(zonas, function (z) { o.observe(z); });
  })();
})();

/* ============================================================
   CABECERA DEL CELULAR: el interruptor Antiguo/Digital y
   "Entrar a las salas" se mudan al menú (y regresan en pantallas grandes)
   ============================================================ */
(function () {
  'use strict';
  var nav = document.getElementById('mainNav'), sw = document.getElementById('modeSwitch');
  var acciones = sw && sw.parentNode, cta = acciones && acciones.querySelector('.cta-btn');
  if (!nav || !sw || !acciones || !window.matchMedia) return;
  var mq = window.matchMedia('(max-width: 640px)');
  var extra = document.createElement('div');
  extra.className = 'pp-nav-extra';
  extra.innerHTML = '<div class="pp-nav-extra__fila"><span class="pp-nav-extra__t">Estilo de la página<b>Antiguo o Digital</b></span></div>';
  if (cta) {
    var ir = cta.cloneNode(true);
    ir.removeAttribute('id');
    var largo = ir.querySelector('.long'); if (largo) largo.className = '';
    extra.appendChild(ir);
  }
  nav.appendChild(extra);
  var fila = extra.querySelector('.pp-nav-extra__fila'), marca = document.createComment('lugar del interruptor');
  acciones.insertBefore(marca, sw);
  function acomodar() {
    if (mq.matches) { if (sw.parentNode !== fila) fila.appendChild(sw); }
    else if (sw.parentNode !== acciones) acciones.insertBefore(sw, marca);
  }
  acomodar();
  if (mq.addEventListener) mq.addEventListener('change', acomodar); else if (mq.addListener) mq.addListener(acomodar);
  /* el menú queda justo debajo de la cabecera, mida lo que mida */
  var cab = document.querySelector('.site-header');
  function bajoCabecera() { if (cab && mq.matches) nav.style.top = Math.round(cab.getBoundingClientRect().height + 6) + 'px'; else nav.style.top = ''; }
  bajoCabecera(); addEventListener('resize', bajoCabecera);
  var t = document.getElementById('navToggle'); if (t) t.addEventListener('click', bajoCabecera);
})();

/* ============================================================
   SEGUNDA PASADA DE DISEÑO
   marco del título · separadores · iris · cabecera compacta · visor de foco
   sellos de municipios · claqueta activa · sello "Abierta" · matiz por hora
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;
  function nivelBajo() {
    return html.classList.contains('a11y-anim-pocas') || html.classList.contains('a11y-anim-nada') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('a11y-anim-max'));
  }

  /* 1. marco de intertítulo alrededor del título */
  (function marco() {
    var h1 = document.querySelector('.hero h1'); if (!h1 || h1.querySelector('.pp-marco')) return;
    var esquina = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M1 29V9a8 8 0 018-8h20" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 29V13a7 7 0 017-7h16" fill="none" stroke="currentColor" stroke-width=".9" opacity=".7"/><path d="M9 9l3.5 3.5L9 16l-3.5-3.5z" fill="currentColor"/></svg>';
    var m = document.createElement('span');
    m.className = 'pp-marco'; m.setAttribute('aria-hidden', 'true');
    m.innerHTML = '<i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><b></b>';
    h1.appendChild(m);
    requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('is-listo'); }); });
  })();

  /* 2. separadores con carácter */
  (function separadores() {
    var TIPO = { fundacion: 'cinta', territorios: 'maguey', archivo: 'greca', recorrer: 'cinta', accesibilidad: 'greca' };
    function poner() {
      Object.keys(TIPO).forEach(function (id) {
        var s = document.getElementById(id), p = s && s.previousElementSibling;
        if (p && p.classList.contains('pp-sep')) p.classList.add('pp-sep--' + TIPO[id]);
      });
    }
    poner(); setTimeout(poner, 600);
  })();

  /* 4. iris de cine (solo con animaciones completas) */
  (function iris() {
    if (nivelBajo() || html.classList.contains('a11y-anim-media')) return;
    html.classList.add('pp-iris');
    /* si la persona baja el nivel de animaciones, se quita */
    new MutationObserver(function () { if (html.classList.contains('pp-iris') && (nivelBajo() || html.classList.contains('a11y-anim-media'))) html.classList.remove('pp-iris'); })
      .observe(html, { attributes: true, attributeFilter: ['class'] });
  })();

  /* 5. cabecera compacta con el nombre de la sección */
  (function cabecera() {
    var cab = document.querySelector('.site-header'), txt = cab && cab.querySelector('.brand-text');
    if (!cab || !txt) return;
    var et = document.createElement('span'); et.className = 'pp-cab-sec'; et.setAttribute('aria-hidden', 'true');
    txt.appendChild(et);
    var SEC = [['fundacion', 'Las fundaciones'], ['territorios', 'Territorio'], ['historia', 'Historia'], ['fiestas', 'Fiestas'],
      ['archivo', 'El archivo'], ['recorrer', 'Cómo recorrer'], ['salas', 'Las salas'], ['accesibilidad', 'Accesibilidad']]
      .map(function (s) { return [document.getElementById(s[0]), s[1]]; }).filter(function (s) { return s[0]; });
    var pend = false, ultimo = null, compacta = null;
    function posY() { var F = window.FocineFluidez; return F && F.posY ? F.posY() : (window.scrollY || 0); }
    function cadaRato(fn, ms) { var t = 0, ult = 0; return function () { if (t) return; t = setTimeout(function () { t = 0; ult = performance.now(); fn(); }, Math.max(0, (ms || 150) - (performance.now() - ult))); }; }
    /* dic. 2026: lo compacto (solo la posición) va con el dedo; el nombre de la sección se busca a lo más cada 150 ms
       y fuera del cuadro de dibujo (medir 8 secciones en cada cuadro forzaba a recalcular la página) */
    function compactar() {
      pend = false;
      var c = posY() > 140;
      if (c !== compacta) { compacta = c; cab.classList.toggle('pp-compacta', c); }
    }
    function nombrar() {
      var nombre = '', linea = innerHeight * 0.35;
      for (var i = 0; i < SEC.length; i++) { var r = SEC[i][0].getBoundingClientRect(); if (r.top <= linea && r.bottom > linea) { nombre = SEC[i][1]; break; } }
      if (nombre !== ultimo) { ultimo = nombre; et.textContent = nombre; }
    }
    var nombrarLuego = cadaRato(nombrar, 150);
    function pintar() { compactar(); nombrar(); }
    addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(compactar); } nombrarLuego(); }, { passive: true });
    addEventListener('resize', function () { if (!pend) { pend = true; requestAnimationFrame(pintar); } });
    pintar();
  })();

  /* 6. visor de cámara alrededor de lo que tiene el foco del teclado */
  (function visor() {
    var v = document.createElement('div'); v.className = 'pp-foco-visor'; v.setAttribute('aria-hidden', 'true');
    v.innerHTML = '<i></i><i></i><i></i><i></i><b>REC</b>';
    document.body.appendChild(v);
    var el = null, pend = false;
    function colocar() {
      pend = false;
      if (!el || !document.contains(el)) { v.classList.remove('is-visible'); return; }
      var r = el.getBoundingClientRect(), m = 7;
      if (!r.width && !r.height) { v.classList.remove('is-visible'); return; }
      v.style.transform = 'translate(' + Math.round(r.left - m) + 'px,' + Math.round(r.top - m) + 'px)';
      v.style.width = Math.round(r.width + m * 2) + 'px'; v.style.height = Math.round(r.height + m * 2) + 'px';
      v.classList.add('is-visible');
    }
    function pedir() { if (!pend) { pend = true; requestAnimationFrame(colocar); } }
    document.addEventListener('focusin', function (e) {
      var t = e.target, ok = false;
      try { ok = t.matches(':focus-visible'); } catch (x) { ok = false; }
      if (!ok || t === document.body || (t.closest && t.closest('.a11y-panel, .lector-bar'))) { el = null; v.classList.remove('is-visible'); return; }
      el = t; pedir();
    });
    document.addEventListener('focusout', function () { el = null; v.classList.remove('is-visible'); });
    document.addEventListener('pointerdown', function () { el = null; v.classList.remove('is-visible'); }, true);
    addEventListener('scroll', function () { if (el) pedir(); }, { passive: true, capture: true });
    addEventListener('resize', function () { if (el) pedir(); });
  })();

  /* 7. sellos de los municipios (los símbolos de la maqueta 3D) */
  (function sellos() {
    var S = {
      teotihuacan: '<path d="M3 27h26M6 27l2.5-4.5h15L26 27M9 22.5l2-4h10l2 4M12 18.5l1.5-3.5h5l1.5 3.5M14.5 15l.8-3h1.4l.8 3"/><path d="M16 9V6"/>',
      sanmartin: '<path d="M4 27V15l5-4 5 4v12M9 11V6M7.3 7.8h3.4M7 27v-4.5a2 2 0 014 0V27M3 27h26"/><ellipse cx="21" cy="20" rx="3" ry="4"/><ellipse cx="25.5" cy="13.5" rx="2.3" ry="3.1"/><path d="M21 24v3"/>',
      acolman: '<path d="M4 27V13h15v14M4 13l7.5-6 7.5 6M8.5 27v-6a3 3 0 016 0v6M19 17h9v10h-9M23.5 17v-5M21.8 13.6h3.4M3 27h26"/>',
      otumba: '<path d="M7 20c0-2 1.8-3 3.8-3h8.5c1.6 0 2.6-1 3.2-2.8l.8-2.6M23.3 11.6c2 .2 4 1.3 4 3.2 0 1.6-1.6 2.2-3 2.2M23.3 11.6l-1.2-5.3M24.6 11.4l1.8-5M9 20v7M12.5 20.5V27M19 20.5V27M22 18.6V27M7 20l-2.2 3.4"/>',
      axapusco: '<path d="M3 27h26M5 27V15h16v12M5 15l8-4.5 8 4.5M8 27v-4a2 2 0 014 0v4M14 27v-4a2 2 0 014 0v4M23.5 27V9h3v18M23.5 12h3"/>',
      nopaltepec: '<path d="M3 9h26M3 13h26M5 13v14M16 13v14M27 13v14M5 27c0-6 2.5-9.5 5.5-9.5S16 21 16 27M16 27c0-6 2.5-9.5 5.5-9.5S27 21 27 27"/>',
      tecamac: '<path d="M3 27h26M5 27v-9l4-3.2 4 3.2v9M9 14.8V11M7.4 12.4h3.2M15 27V14.5l5-4 5 4V27M20 10.5V6M18.2 7.8h3.6M18.5 27v-4a1.5 1.5 0 013 0v4"/>',
      temascalapa: '<path d="M4 27h24M16 27c0-8-1.8-14-6.5-19.5M16 27c0-8 1.8-14 6.5-19.5M16 27c-2-5.5-6.2-8.5-12-9.4M16 27c2-5.5 6.2-8.5 12-9.4M16 27V8"/>'
    };
    function svg(k) { return '<svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + S[k] + '</svg>'; }
    window.FocineSellos = S;   /* el calendario de fiestas usa los mismos sellos */
    var CARTA = { teotihuacan: 'teotihuacan', tecamac: 'tecamac', temascalapa: 'temascalapa' };
    Array.prototype.forEach.call(document.querySelectorAll('.territory[data-territory]'), function (t) {
      var k = CARTA[t.getAttribute('data-territory')], b = t.querySelector('.territory__badge');
      if (k && b && !b.classList.contains('pp-sello-mun')) { b.innerHTML = svg(k); b.classList.add('pp-sello-mun'); }
    });
    Array.prototype.forEach.call(document.querySelectorAll('.pp-mun[data-mun]'), function (m) {
      var k = m.getAttribute('data-mun'), h = m.querySelector('.pp-mun__t');
      if (!S[k] || !h || h.querySelector('.pp-mun__sello')) return;
      var s = document.createElement('span'); s.className = 'pp-mun__sello'; s.innerHTML = svg(k);
      h.insertBefore(s, h.firstChild);
    });
  })();

  /* 8. la tarjeta de la línea del tiempo que señala la aguja queda activa */
  (function claqueta() {
    var sc = document.getElementById('timelineScroller'); if (!sc) return;
    var tarjetas = sc.querySelectorAll('.timeline-card');
    function sync() {
      var puntos = document.querySelectorAll('.pp-regla__punto'), k = -1;
      Array.prototype.forEach.call(puntos, function (p, i) { if (p.classList.contains('is-actual')) k = i; });
      if (k < 0) k = 0;
      Array.prototype.forEach.call(tarjetas, function (t, i) { t.classList.toggle('pp-activa', i === k); });
    }
    function enganchar() {
      var r = document.querySelector('.pp-regla__puntos');
      if (!r) return false;
      new MutationObserver(sync).observe(r, { subtree: true, attributes: true, attributeFilter: ['class'] });
      sync(); return true;
    }
    if (!enganchar()) setTimeout(enganchar, 800);
  })();

  /* 11. salas: cinta en las que están en preparación y sello en las abiertas */
  (function salas() {
    var g = document.getElementById('salasGrid'); if (!g) return;
    function marcar() {
      Array.prototype.forEach.call(g.querySelectorAll('.sala-card:not(.pp-proximas)'), function (c) {
        var pronto = !!c.querySelector('.sala-meta--pronto');
        c.classList.toggle('pp-pronto', pronto);
        var sello = c.querySelector('.pp-sala-sello');
        if (!pronto && !sello) { sello = document.createElement('span'); sello.className = 'pp-sala-sello'; sello.textContent = 'Abierta'; c.appendChild(sello); }
        else if (pronto && sello) sello.remove();
      });
    }
    marcar();
    new MutationObserver(function (m) { if (m.some(function (r) { return r.type === 'childList' && r.target === g; })) marcar(); }).observe(g, { childList: true });
  })();

  /* 12. matiz de la página según la hora del valle (la de la maqueta, o la de Teotihuacán) */
  (function matiz() {
    function horaValle() {
      var v = window.FocineValle;
      if (v && typeof v.horaActual === 'function') { var h = +v.horaActual(); if (!isNaN(h)) return h; }
      try {
        var p = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
        var hh = 0, mm = 0; p.forEach(function (x) { if (x.type === 'hour') hh = +x.value; if (x.type === 'minute') mm = +x.value; });
        return (hh % 24) + mm / 60;
      } catch (e) { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
    }
    var actual = '';
    function poner() {
      var h = horaValle(), t = h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 19.75 ? 'atardecer' : 'noche';
      if (t !== actual) { actual = t; html.setAttribute('data-pp-hora', t); }
    }
    poner();
    setInterval(poner, 2000);
  })();
})();

/* ============================================================
   TERCERA PASADA DE DISEÑO
   rollos con grabados · encabezados editoriales · cambio de modo con película
   barra inferior del celular · cuenta regresiva mientras carga
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;
  function quieto() {
    return html.classList.contains('a11y-anim-pocas') || html.classList.contains('a11y-anim-nada') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('a11y-anim-max'));
  }

  /* Ilustraciones de grabado (línea fina con achurado), una por rollo */
  var GRABADO = {
    fundacion: /* carrete de película */
      '<circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="20.5" class="h"/><circle cx="30" cy="30" r="4"/>' +
      '<circle cx="30" cy="17" r="5.2"/><circle cx="41.3" cy="23.5" r="5.2"/><circle cx="41.3" cy="36.5" r="5.2"/><circle cx="30" cy="43" r="5.2"/><circle cx="18.7" cy="36.5" r="5.2"/><circle cx="18.7" cy="23.5" r="5.2"/>' +
      '<path d="M50 44c4 3 8 4 12 4M48.5 47.5c4 3 8.5 4.5 13.5 4.5" /><path class="h" d="M51 46.5l1-2M54 47.5l.6-2.2M57 48.2l.3-2.2"/>' +
      '<path class="h" d="M12 12l3 3M8 20l3.5 1.5M48 12l-3 3M52 20l-3.5 1.5"/>',
    territorios: /* pirámide, sol y magueyes */
      '<circle cx="47" cy="15" r="6"/><path class="h" d="M47 5v3M47 22v3M37 15h3M54 15h3M40 8l2 2M52 20l2 2M54 8l-2 2"/>' +
      '<path d="M8 48l8-8h20l8 8M14 42l5-6h14l5 6M19 36l3.5-5h8l3.5 5M22.5 31l2-4h3l2 4"/>' +
      '<path class="h" d="M12 47l6-6M17 47l6-6M22 47l5-5M28 36l3-4M33 36l2-3"/>' +
      '<path d="M2 50h58"/><path d="M52 50c0-4-1-7-3-10M52 50c0-4 1-7 3-10M52 50c-1-3-3-5-7-6M52 50c1-3 3-5 7-6M52 50v-12"/>' +
      '<path class="h" d="M4 54h10M18 54h16M38 54h18"/>',
    historia: /* locomotora de vapor */
      '<path d="M6 44h40v-14H24v-8h-6v8H10v14"/><path d="M46 44h6v-6l-6-8"/><rect x="28" y="16" width="14" height="14" rx="1"/><path d="M31 20h8v6h-8z"/>' +
      '<path d="M12 22v-8h6v8M10 14h10"/><path class="h" d="M14 10c-2-3 0-5 3-6M18 8c1-3 4-4 7-3"/>' +
      '<circle cx="16" cy="48" r="6"/><circle cx="34" cy="48" r="6"/><circle cx="16" cy="48" r="1.5" class="f"/><circle cx="34" cy="48" r="1.5" class="f"/>' +
      '<path d="M16 48h18"/><path d="M2 56h58"/><path class="h" d="M6 59h4M14 59h4M22 59h4M30 59h4M38 59h4M46 59h4M54 59h4"/><path class="h" d="M10 34h12M10 38h12"/>',
    fiestas: /* papel picado y cohete */
      '<path d="M2 8c10 4 20 5 30 5s20-1 28-5"/>' +
      '<path d="M6 10v14l3-3 3 3 3-3 3 3V12M22 12v14l3-3 3 3 3-3 3 3V13M38 13v13l3-3 3 3 3-3 3 3V11"/>' +
      '<path class="h" d="M9 15l3 3M12 15l-3 3M25 17h6M28 14v6M41 16l6 4M47 16l-6 4"/>' +
      '<path d="M46 58L38 36"/><path d="M36 34l4-2 1.5 5-4 1.5z"/><path class="h" d="M30 30l-4-3M33 28l-1-5M38 28l2-5M42 30l4-2M28 35l-5 0"/>' +
      '<circle cx="34" cy="30" r="1" class="f"/><circle cx="24" cy="26" r="1" class="f"/><circle cx="46" cy="27" r="1" class="f"/>',
    archivo: /* cámara de fuelle en tripié */
      '<rect x="8" y="16" width="14" height="20" rx="1.5"/><path d="M22 18l14-4v24l-14-4"/><path class="h" d="M26 17v18M30 16v20M33 15v22"/>' +
      '<rect x="36" y="18" width="10" height="16" rx="1"/><circle cx="51" cy="26" r="5"/><circle cx="51" cy="26" r="2.4"/>' +
      '<path d="M27 36l-9 22M27 36l0 22M27 36l9 22"/><path class="h" d="M22 48h10"/><path d="M12 16v-4h6v4"/>',
    recorrer: /* rosa de los vientos */
      '<circle cx="30" cy="30" r="22"/><circle cx="30" cy="30" r="18" class="h"/>' +
      '<path d="M30 6l4 20-4 4-4-4zM30 54l-4-20 4-4 4 4zM6 30l20-4 4 4-4 4zM54 30l-20 4-4-4 4-4z"/>' +
      '<path class="h" d="M30 6v24M6 30h24M41 19l-7 7M19 41l7-7"/><path d="M30 1v3M30 56v3M1 30h3M56 30h3"/><circle cx="30" cy="30" r="1.6" class="f"/>',
    salas: /* arco de museo con un cuadro */
      '<path d="M8 56V24a22 22 0 0144 0v32"/><path class="h" d="M12 56V25a18 18 0 0136 0v31"/>' +
      '<rect x="20" y="24" width="20" height="16" rx="1"/><path d="M23 37l5-6 4 4 3-2 3 4"/><circle cx="35" cy="28" r="1.8"/>' +
      '<path d="M30 24l-5-6M30 24l5-6"/><path d="M4 56h52"/><path class="h" d="M16 48h28M18 52h24"/>',
    accesibilidad: /* figura de acceso universal */
      '<circle cx="30" cy="30" r="24"/><circle cx="30" cy="30" r="20" class="h"/><circle cx="30" cy="16" r="3.5"/>' +
      '<path d="M16 22l14 3 14-3M30 25v11M30 36l-6 12M30 36l6 12"/><path class="h" d="M8 30h-4M56 30h-4M30 2v4M12 12l3 3M48 12l-3 3"/>'
  };
  var ORDEN = ['fundacion', 'territorios', 'historia', 'fiestas', 'archivo', 'recorrer', 'salas', 'accesibilidad'];

  /* 1, 3 y 5. rollos, grabados y encabezados editoriales */
  (function rollos() {
    var cuenta = 0;
    ORDEN.forEach(function (id) {
      var s = document.getElementById(id), h = s && s.querySelector('.section-head');
      if (!h || h.querySelector('.pp-cap') || getComputedStyle(s).display === 'none') return;   /* las secciones ocultas no cuentan */
      cuenta++;
      var n = (cuenta < 10 ? '0' : '') + cuenta;
      var r = document.createElement('div');
      r.className = 'pp-cap'; r.setAttribute('aria-hidden', 'true');
      r.innerHTML = '<span class="pp-cap__img"><svg viewBox="0 0 60 60">' + GRABADO[id] + '</svg></span>' +
        '<span class="pp-cap__txt"><span class="pp-cap__t">Rollo</span><span class="pp-cap__n">' + n + '</span></span>';
      h.insertBefore(r, h.firstChild);
      /* la etiqueta de la sección lleva el mismo número del rollo (antes, en modo Digital, todas decían 01) */
      var eti = h.querySelector('.eyebrow'); if (eti) eti.setAttribute('data-n', n);
      /* encabezado de revista: solo los que van a todo lo ancho */
      if (h.parentNode.classList.contains('wrap') && id !== 'fiestas' && id !== 'historia' && h.querySelector(':scope > p')) h.classList.add('pp-editorial');
      /* el índice lateral muestra el número del rollo */
      var a = document.querySelector('.pp-puntos a[data-p="' + id + '"] .pp-puntos__t');
      if (a && !a.querySelector('b')) { var b = document.createElement('b'); b.textContent = n; a.insertBefore(b, a.firstChild); }
    });
  })();

  /* 9. cambio de modo con transición de película */
  (function cambioModo() {
    var sw = document.getElementById('modeSwitch'); if (!sw) return;
    sw.addEventListener('click', function (e) {
      if (quieto() || html.classList.contains('a11y-anim-media')) return;
      var r = sw.getBoundingClientRect(), x = e.clientX || (r.left + r.width / 2), y = e.clientY || (r.top + r.height / 2);
      setTimeout(function () {
        var modo = html.getAttribute('data-mode') === 'digital' ? 'digital' : 'antiguo';
        var c = document.createElement('div');
        c.className = 'pp-cambio pp-cambio--' + modo; c.setAttribute('aria-hidden', 'true');
        c.style.setProperty('--x', Math.round(x) + 'px'); c.style.setProperty('--y', Math.round(y) + 'px');
        document.body.appendChild(c);
        setTimeout(function () { c.remove(); }, 1100);
      }, 0);
    });
  })();

  /* 10. barra inferior del celular */
  (function barra() {
    var ICO = {
      inicio: '<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>',
      territorios: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
      fiestas: '<path d="M3 5c6 2 12 2 18 0M5 6v7l2-2 2 2 2-2 2 2 2-2 2 2 2-2V6"/><path d="M12 15v6"/>',
      salas: '<path d="M4 21V10a8 8 0 0116 0v11M2 21h20M9 21v-6h6v6"/>'
    };
    var LISTA = [['inicio', 'Inicio'], ['territorios', 'Territorio'], ['fiestas', 'Fiestas'], ['salas', 'Salas']]
      .filter(function (x) { return document.getElementById(x[0]); });
    if (!LISTA.length) return;
    var nav = document.createElement('nav');
    nav.className = 'pp-barra'; nav.setAttribute('aria-label', 'Accesos rápidos');
    nav.innerHTML = LISTA.map(function (x) {
      return '<a href="#' + x[0] + '" data-b="' + x[0] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[x[0]] + '</svg><span>' + x[1] + '</span></a>';
    }).join('');
    document.body.appendChild(nav);
    var links = nav.querySelectorAll('a'), secs = LISTA.map(function (x) { return document.getElementById(x[0]); }), pend = false;
    function marcar() {
      pend = false;
      var k = 0, linea = innerHeight * 0.4;
      secs.forEach(function (s, i) { if (s.getBoundingClientRect().top <= linea) k = i; });
      Array.prototype.forEach.call(links, function (a, i) { a.classList.toggle('is-activo', i === k); if (i === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    }
    function cadaRato(fn, ms) { var t = 0, ult = 0; return function () { if (t) return; t = setTimeout(function () { t = 0; ult = performance.now(); fn(); }, Math.max(0, (ms || 150) - (performance.now() - ult))); }; }
    var marcarLuego = cadaRato(function () { pend = false; marcar(); }, 150);   /* dic. 2026: medir secciones, fuera del cuadro de dibujo */
    addEventListener('scroll', function () { if (!pend && innerWidth <= 640) { pend = true; marcarLuego(); } }, { passive: true });
    marcar();
  })();

  /* 11. cuenta regresiva de proyector mientras carga el mapa o la mini maqueta */
  (function lider() {
    function vigilar(caja, listo) {
      if (!caja || listo(caja) || caja.querySelector('.pp-lider')) return;
      if (getComputedStyle(caja).position === 'static') caja.style.position = 'relative';
      var l = document.createElement('div');
      l.className = 'pp-lider'; l.setAttribute('aria-hidden', 'true');
      l.innerHTML = '<span class="pp-lider__c"><i>3</i><i>2</i><i>1</i></span>';
      caja.appendChild(l);
      var t = setTimeout(function () { l.classList.add('is-visible'); }, 250);   /* si carga rápido, ni se ve */
      var o = new MutationObserver(function () { if (listo(caja)) { clearTimeout(t); o.disconnect(); l.classList.remove('is-visible'); setTimeout(function () { l.remove(); }, 320); } });
      o.observe(caja, { attributes: true, attributeFilter: ['class'], childList: true, subtree: true });
    }
    vigilar(document.querySelector('.pp-mapa-lienzo'), function (c) { return c.classList.contains('is-listo'); });
    function mini() { vigilar(document.querySelector('.pp-valle-tiempo__lienzo'), function (c) { return !!c.querySelector('canvas'); }); }
    mini();
    var tl = document.getElementById('historia');
    if (tl) new MutationObserver(function (m, o) { if (document.querySelector('.pp-valle-tiempo__lienzo')) { o.disconnect(); mini(); } }).observe(tl, { childList: true, subtree: true });
  })();
})();

/* ============================================================
   CALENDARIO DEL VALLE (sección Fiestas y ferias)
   Todo cabe en una sola vista, sin scroll largo:
   · la cinta del año: los meses son botones y cada rombo es una fiesta
   · un panel que muestra "Próximas", un mes o un municipio (máx. una pantalla)
   · en el celular el panel se desliza de lado
   Para agregar o quitar una fiesta, edita los <li class="fiesta"> en index.html.
   ============================================================ */
(function () {
  'use strict';
  var sec = document.getElementById('fiestas'), ol = sec && sec.querySelector('.fiestas-list');
  if (!ol) return;
  var html = document.documentElement;
  var items = Array.prototype.slice.call(ol.querySelectorAll('.fiesta:not(.pp-oculta)'));
  if (!items.length) return;
  var MUN = { tecamac: 'Tecámac', teotihuacan: 'Teotihuacán', sanmartin: 'San Martín de las Pirámides', acolman: 'Acolman', otumba: 'Otumba', axapusco: 'Axapusco', nopaltepec: 'Nopaltepec', temascalapa: 'Temascalapa' };
  var CORTO = { sanmartin: 'San Martín' };
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var PROXIMAS = 6;
  var S = window.FocineSellos || {};
  function sello(k, cls) { return S[k] ? '<svg class="' + (cls || '') + '" viewBox="0 0 32 32" aria-hidden="true" focusable="false">' + S[k] + '</svg>' : ''; }
  function mov() { return !(html.classList.contains('a11y-anim-pocas') || html.classList.contains('a11y-anim-nada') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('a11y-anim-max'))); }
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'); }

  var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  function pascua(y) {
    var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3),
      h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
    return new Date(y, Math.floor((h + l - 7 * m + 114) / 31) - 1, ((h + l - 7 * m + 114) % 31) + 1);
  }
  function rango(li, y) {
    if (li.getAttribute('data-kind') === 'semana-santa') { var p = pascua(y), r = new Date(p); r.setDate(p.getDate() - 7); return [r, p]; }
    var m = +li.getAttribute('data-m') - 1, d = +li.getAttribute('data-d');
    var m2 = li.hasAttribute('data-m2') ? +li.getAttribute('data-m2') - 1 : m, d2 = li.hasAttribute('data-d2') ? +li.getAttribute('data-d2') : d;
    return [new Date(y, m, d), new Date(y, m2, d2)];
  }
  function diaDelAnio(f) { return (f - new Date(f.getFullYear(), 0, 1)) / 86400000; }
  var largoAnio = diaDelAnio(new Date(hoy.getFullYear(), 11, 31)) + 1;

  /* ---------- datos de cada fiesta ---------- */
  var datos = items.map(function (li, i) {
    var y = hoy.getFullYear(), r = rango(li, y);
    if (r[1] < hoy) { y++; r = rango(li, y); }
    var r0 = rango(li, hoy.getFullYear());
    var meses = []; for (var m = r0[0].getMonth(); m <= r0[1].getMonth(); m++) meses.push(m);
    return { li: li, i: i, ini: r[0], fin: r[1], faltan: Math.round((r[0] - hoy) / 86400000), enCurso: r[0] <= hoy && hoy <= r[1],
      muns: (li.getAttribute('data-mun') || '').split(/\s+/).filter(Boolean), vago: li.getAttribute('data-vago'),
      nombre: ((li.querySelector('h3') || {}).textContent || '').trim(), anioIni: r0[0], anioFin: r0[1], pasada: r0[1] < hoy, meses: meses };
  });
  var porFecha = datos.slice().sort(function (a, b) { return a.faltan - b.faltan || a.i - b.i; });
  var proxima = porFecha.filter(function (d) { return !d.vago; })[0];

  /* ---------- cada tarjeta: ícono, sello del municipio y fecha aproximada ---------- */
  var ICO = [
    [/a[ñn]o nuevo/i, '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M18 6l-2.5 2.5M8.5 15.5 6 18"/>'],
    [/reyes/i, '<path d="M4 18h16M5 18 4 8l5 4 3-6 3 6 5-4-1 10"/>'],
    [/mujer/i, '<circle cx="12" cy="9" r="5"/><path d="M12 14v7M9 18h6"/>'],
    [/agricultura/i, '<path d="M12 21v-9M12 12c0-4 3-6 7-6 0 4-3 6-7 6zM12 14c0-3-2.5-5-6-5 0 3 2.5 5 6 5z"/>'],
    [/cine/i, '<path d="M4 10h16v10H4zM4 10l1.5-5 14 0L18 10M9.5 5 8 10M14.5 5 13 10"/>'],
    [/independencia|revoluci/i, '<path d="M5 21V3M5 4h14l-3 4 3 4H5"/>'],
    [/gestor/i, '<path d="M4 5h7v6a3.5 3.5 0 01-7 0zM13 9h7v6a3.5 3.5 0 01-7 0z"/><path d="M6 8.5h.01M9 8.5h.01M15.5 12.5h.01M18 12.5h.01M6 11.5c.8.6 2.2.6 3 0M15.5 16c.8-.6 2.2-.6 3 0"/>'],
    [/muertos/i, '<circle cx="12" cy="10" r="2.5"/><path d="M12 7.5V4M12 12.5V21M9.5 10H6M14.5 10H18M10.2 8.2 8 6M13.8 8.2 16 6M10.2 11.8 8 14M13.8 11.8 16 14"/>'],
    [/patrimonio/i, '<path d="M3 20h18L12 5zM7.5 14h9M5.5 17h13"/>'],
    [/guadalupe|navidad/i, '<path d="M12 3l2.6 5.6 6.1.7-4.5 4.2 1.2 6L12 16.6 6.6 19.5l1.2-6-4.5-4.2 6.1-.7z"/>'],
    [/santa cruz|regional de tec/i, '<path d="M12 3v18M7 8h10"/><path d="M9 21h6"/>'],
    [/tuna/i, '<path d="M12 21v-6M12 15c-3 0-5-2.2-5-5s2.2-5 5-5 5 2.2 5 5-2 5-5 5z"/><circle cx="7" cy="5" r="1.6"/><circle cx="17" cy="5" r="1.6"/><path d="M10 9.5h.01M14 11h.01M12 7.5h.01"/>'],
    [/acueducto/i, '<path d="M2 7h20M2 10h20M4 10v11M12 10v11M20 10v11M4 21c0-4.5 1.8-7 4-7s4 2.5 4 7M12 21c0-4.5 1.8-7 4-7s4 2.5 4 7"/>'],
    [/esteban|castillo/i, '<path d="M12 21V9M8 21l4-6 4 6M12 9l-3-3M12 9l3-3M12 9V4"/><circle cx="6" cy="4" r="1"/><circle cx="18" cy="4" r="1"/><circle cx="12" cy="2.5" r=".8"/>'],
    [/pur[íi]sima|asunci[óo]n/i, '<path d="M12 21v-8"/><path d="M12 13c-2.5 0-4.5-2-4.5-4.5C10 8.5 12 10 12 13zM12 13c2.5 0 4.5-2 4.5-4.5C14 8.5 12 10 12 13zM12 9c-1.4-1.4-1.4-3.6 0-5 1.4 1.4 1.4 3.6 0 5z"/><path d="M8 21h8"/>'],
    [/festival/i, '<path d="M4 5h7v6a3.5 3.5 0 01-7 0zM13 9h7v6a3.5 3.5 0 01-7 0z"/><path d="M6 8.5h.01M9 8.5h.01M15.5 12.5h.01M18 12.5h.01M6 11.5c.8.6 2.2.6 3 0M15.5 16c.8-.6 2.2-.6 3 0"/>'],
    [/./, '<path d="M12 3v1.8M6 17h12l-1.4-2.2V10a4.6 4.6 0 00-9.2 0v4.8z"/><path d="M10.5 19.5a1.5 1.5 0 003 0"/>']
  ];
  datos.forEach(function (d) {
    var li = d.li, body = li.querySelector('.fiesta-body');
    if (!li.querySelector('.pp-fiesta-ico')) {
      for (var k = 0; k < ICO.length; k++) if (ICO[k][0].test(d.nombre)) {
        li.insertAdjacentHTML('beforeend', '<span class="pp-fiesta-ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICO[k][1] + '</svg></span>');
        break;
      }
    }
    if (!body) return;
    var pie = document.createElement('span'); pie.className = 'fiesta-pie';
    pie.innerHTML = d.muns.map(function (m) { return '<span class="fiesta-mun__u">' + sello(m) + '<span>' + (CORTO[m] || MUN[m] || m) + '</span></span>'; }).join('');
    var falt = body.querySelector('.pp-faltan');
    if (d.vago && !falt) {
      falt = document.createElement('small'); falt.className = 'pp-faltan';
      falt.textContent = d.enCurso ? 'Esta temporada' : d.faltan < 60 ? 'En unos ' + d.faltan + ' días' : 'En unos ' + Math.round(d.faltan / 30) + ' meses';
      body.insertAdjacentHTML('beforeend', '<small class="fiesta-vago">Fecha aproximada · ' + esc(d.vago) + '</small>');
      li.classList.add('es-vaga');
    }
    if (falt) pie.appendChild(falt);
    body.appendChild(pie);
    if (d.enCurso && !d.vago) li.classList.add('es-ahora');
  });

  /* ---------- la cinta del año (los meses son botones) ---------- */
  var cal = document.createElement('div');
  cal.className = 'pp-cal';
  var carriles = [], marcas = '';
  datos.slice().sort(function (a, b) { return a.anioIni - b.anioIni; }).forEach(function (d) {
    var a = diaDelAnio(d.anioIni), b = Math.max(a, diaDelAnio(d.anioFin));
    var c = 0; while (carriles[c] != null && carriles[c] > a - 9) c++;
    carriles[c] = b;
    var fecha = d.vago ? d.vago : (d.anioIni.getDate() + ' ' + MES3[d.anioIni.getMonth()] + (b > a ? ' – ' + d.anioFin.getDate() + ' ' + MES3[d.anioFin.getMonth()] : ''));
    marcas += '<button type="button" class="pp-cal__m' + (d === proxima ? ' es-proxima' : '') + (d.pasada ? ' es-pasada' : '') + (d.vago ? ' es-vaga' : '') +
      '" style="left:' + (a / largoAnio * 100).toFixed(2) + '%;--w:' + ((b - a) / largoAnio * 100).toFixed(2) + '%;--c:' + c + '" data-i="' + d.i + '" data-mun="' + d.muns.join(' ') +
      '" data-t="' + esc(d.nombre + ' · ' + fecha) + '" aria-label="' + esc(d.nombre + ', ' + fecha + ', ' + d.muns.map(function (m) { return MUN[m]; }).join(' y ')) + '"><i></i></button>';
  });
  var conteoMes = MES3.map(function (x, m) { return datos.filter(function (d) { return d.meses.indexOf(m) > -1; }).length; });
  cal.innerHTML =
    '<div class="pp-cal__cab"><p class="pp-cal__t">El año en el valle <b>' + datos.length + ' celebraciones · en toda la región</b></p>' +
      '<p class="pp-cal__ley" aria-hidden="true"><span><i class="l-prox"></i>Próxima</span><span><i class="l-hoy"></i>Hoy</span></p></div>' +
    '<div class="pp-cal__cinta">' +
      '<div class="pp-cal__meses" role="group" aria-label="Ver las fiestas de un mes">' + MES3.map(function (m, i) {
        return '<button type="button" data-mes="' + i + '" aria-pressed="false" aria-label="' + MESES[i] + ', ' + conteoMes[i] + ' fiestas"' + (i === hoy.getMonth() ? ' class="es-actual"' : '') + '>' + m + '<em>' + conteoMes[i] + '</em></button>';
      }).join('') + '</div>' +
      '<div class="pp-cal__pista" role="group" aria-label="Fiestas a lo largo del año" style="--carriles:' + Math.max(1, carriles.length) + '">' + marcas +
        '<span class="pp-cal__hoy" style="left:' + (diaDelAnio(hoy) / largoAnio * 100).toFixed(2) + '%" aria-hidden="true"><b>Hoy</b></span></div>' +
    '</div>' +
    '<div class="pp-cal__filtros" role="group" aria-label="Ver las fiestas de un municipio"></div>';
  ol.parentNode.insertBefore(cal, ol);

  /* filtros: próximas + municipios con su sello */
  var filtros = cal.querySelector('.pp-cal__filtros');
  var cuenta = {}; datos.forEach(function (d) { d.muns.forEach(function (m) { cuenta[m] = (cuenta[m] || 0) + 1; }); });
  var hf = '<button type="button" class="pp-cal__f es-prox" data-f="" aria-pressed="true"><svg class="pp-cal__s" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v3M12 18v3M3 12h3M18 12h3"/><circle cx="12" cy="12" r="4"/></svg><span>Próximas</span></button>';
  Object.keys(MUN).forEach(function (m) {
    if (cuenta[m]) hf += '<button type="button" class="pp-cal__f" data-f="' + m + '" aria-pressed="false">' + sello(m, 'pp-cal__s') + '<span>' + (CORTO[m] || MUN[m]) + '</span><em>' + cuenta[m] + '</em></button>';
  });
  filtros.innerHTML = hf;
  filtros.hidden = true; filtros.style.display = 'none';     /* ya no hay filtros: todas son de toda la región */

  /* ---------- el panel: título, flechas y tarjetas ---------- */
  var panelCab = document.createElement('div');
  panelCab.className = 'pp-cal__panel';
  panelCab.innerHTML = '<p class="pp-cal__vista" aria-live="polite"><span class="pp-cal__vista-t"></span><small class="pp-cal__vista-n"></small></p>' +
    '<span class="pp-cal__nav"><button type="button" class="pp-cal__flecha" data-d="-1" aria-label="Mes anterior"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg></button>' +
    '<button type="button" class="pp-cal__flecha" data-d="1" aria-label="Mes siguiente"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button></span>';
  ol.parentNode.insertBefore(panelCab, ol);
  sec.classList.add('pp-cal-listo');

  var vista = { tipo: 'prox', valor: null };
  function lista() {
    if (vista.tipo === 'mes') return datos.filter(function (d) { return d.meses.indexOf(vista.valor) > -1; }).sort(function (a, b) { return a.anioIni - b.anioIni; });
    if (vista.tipo === 'mun') return porFecha.filter(function (d) { return d.muns.indexOf(vista.valor) > -1; });
    return porFecha.slice(0, PROXIMAS);
  }
  function pintar(animar) {
    var ver = lista(), n = 0;
    datos.forEach(function (d) { d.li.classList.add('pp-fuera-filtro'); });
    ver.forEach(function (d) {
      d.li.classList.remove('pp-fuera-filtro');
      d.li.style.setProperty('--pp-orden', String(n++));
      ol.appendChild(d.li);                       /* el orden de la vista */
      d.li.classList.add('is-visible');
      if (animar && mov()) { d.li.classList.remove('pp-entra'); void d.li.offsetWidth; d.li.classList.add('pp-entra'); }
    });
    ol.scrollLeft = 0;
    var t = vista.tipo === 'mes' ? MESES[vista.valor] : vista.tipo === 'mun' ? MUN[vista.valor] : 'Próximas celebraciones';
    panelCab.querySelector('.pp-cal__vista-t').textContent = t;
    panelCab.querySelector('.pp-cal__vista-n').textContent = vista.tipo === 'prox' ? 'Las ' + ver.length + ' que siguen' :
      ver.length + (ver.length === 1 ? ' celebración' : ' celebraciones') + (vista.tipo === 'mes' ? ' este mes' : ' en el año');
    panelCab.classList.toggle('con-flechas', vista.tipo === 'mes');
    Array.prototype.forEach.call(cal.querySelectorAll('.pp-cal__meses button'), function (b) { b.setAttribute('aria-pressed', vista.tipo === 'mes' && +b.getAttribute('data-mes') === vista.valor ? 'true' : 'false'); });
    Array.prototype.forEach.call(filtros.querySelectorAll('.pp-cal__f'), function (b) {
      var f = b.getAttribute('data-f');
      b.setAttribute('aria-pressed', (vista.tipo === 'prox' && !f) || (vista.tipo === 'mun' && f === vista.valor) ? 'true' : 'false');
    });
    Array.prototype.forEach.call(cal.querySelectorAll('.pp-cal__m'), function (b) {
      var d = datos[+b.getAttribute('data-i')];
      b.classList.toggle('es-apagada', vista.tipo !== 'prox' && ver.indexOf(d) < 0);
    });
  }
  function ir(tipo, valor, animar) { vista = { tipo: tipo, valor: valor }; pintar(animar !== false); }
  /* en temporada (posadas, equinoccio…) se abre en el mes de la fiesta marcada si no está entre las próximas */
  var marcada = datos.filter(function (d) { return d.li.classList.contains('pp-fiesta-tempo'); })[0];
  if (marcada && lista().indexOf(marcada) < 0) vista = { tipo: 'mes', valor: marcada.anioIni.getMonth() };
  pintar(false);

  filtros.addEventListener('click', function (e) {
    var b = e.target.closest('.pp-cal__f'); if (!b) return;
    var f = b.getAttribute('data-f');
    ir(f ? 'mun' : 'prox', f || null);
  });
  cal.querySelector('.pp-cal__meses').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var m = +b.getAttribute('data-mes');
    if (vista.tipo === 'mes' && vista.valor === m) ir('prox', null); else ir('mes', m);
  });
  panelCab.addEventListener('click', function (e) {
    var b = e.target.closest('.pp-cal__flecha'); if (!b || vista.tipo !== 'mes') return;
    ir('mes', (vista.valor + +b.getAttribute('data-d') + 12) % 12);
  });
  /* tocar un rombo: abre su mes y la resalta */
  cal.querySelector('.pp-cal__pista').addEventListener('click', function (e) {
    var b = e.target.closest('.pp-cal__m'); if (!b) return;
    var d = datos[+b.getAttribute('data-i')]; if (!d) return;
    var visible = !d.li.classList.contains('pp-fuera-filtro');
    if (!visible) ir('mes', d.anioIni.getMonth());
    var li = d.li;
    if (ol.scrollWidth > ol.clientWidth + 4) ol.scrollTo({ left: li.offsetLeft - ol.offsetLeft - 8, behavior: mov() ? 'smooth' : 'auto' });
    else { var r = li.getBoundingClientRect(); if (r.top < 80 || r.bottom > innerHeight) li.scrollIntoView({ block: 'center', behavior: mov() ? 'smooth' : 'auto' }); }
    li.classList.remove('pp-destello'); void li.offsetWidth; li.classList.add('pp-destello');
    li.setAttribute('tabindex', '-1'); setTimeout(function () { try { li.focus({ preventScroll: true }); } catch (x) { } }, 60);
  });
})();

/* ==========================================================================
   PULIDO DE LA PORTADA (noviembre 2026)
   · Lo que se rescata: cuántas fotos, videos y audios hay ya en las salas (de data.js)
   · Un museo para todas las personas: cada opción se enciende al tocarla, con «Deshacer»;
     en teléfono los tres grupos se abren y se cierran
   · Cierre: «Continúa en la Sala …» si la persona ya había entrado a una sala
   Todo respeta el modo Antiguo/Digital (son estilos) y el nivel de animaciones.
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  function quieto() {
    var a = window.FocineAnimaciones && window.FocineAnimaciones.nivel ? window.FocineAnimaciones.nivel() : '';
    return a === 'nada' || a === 'pocas' || html.classList.contains('fx-baja') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];

  /* el avance por sala y el sello de «Sala completa» están en valle-arte.js (los comparte salas.html) */
  function avanceSalas() { return window.FocineAvance ? window.FocineAvance.salas() : []; }

  /* 1. Lo que se rescata: conteos reales */
  (function conteos() {
    var d = datos(); if (!d || !Array.isArray(d.salas)) return;
    var tot = { imagen: 0, video: 0, audio: 0 };
    d.salas.forEach(function (s) {
      (s.elementos || []).forEach(function (e) {
        if (!e || e.esPlaca) return;
        var t = String(e.tipo || '').toLowerCase();
        if (t === 'personaje') return;
        if (t === 'video' || /youtu|\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(e.url || '')) tot.video++;
        else if (t === 'audio') tot.audio++;
        else if (t === 'imagen') tot.imagen++;
      });
    });
    var TXT = {
      /* sin cifras de obras: solo si ya hay de ese tipo en las salas */
      imagen: function () { return 'Ya hay fotografías en las salas'; },
      video: function () { return 'Ya hay videos en las salas'; },
      audio: function () { return 'Ya hay audios en las salas'; }
    };
    Array.prototype.forEach.call(document.querySelectorAll('.acervo-card__hay[data-hay]'), function (p) {
      var k = p.getAttribute('data-hay'), n = tot[k] || 0;
      p.textContent = n ? TXT[k](n) : 'En preparación para las salas';
      p.classList.toggle('es-pronto', !n);
      p.hidden = false;
    });
  })();

  /* 2. Perfiles que se encienden al tocarlos */
  (function perfiles() {
    var caja = document.getElementById('ppPerfiles'); if (!caja) return;
    var grupos = caja.querySelectorAll('.pp-perfil-grupo');
    /* en teléfono los grupos empiezan cerrados (la sección se acorta); en pantallas grandes siempre abiertos */
    var chico = window.matchMedia ? matchMedia('(max-width: 600px)') : null;
    function acomodar() {
      Array.prototype.forEach.call(grupos, function (g) {
        if (!chico || !chico.matches) g.open = true;
        else if (!g.__tocado) g.open = !!g.querySelector('.pp-perfil-btn[aria-pressed="true"]');
      });
    }
    Array.prototype.forEach.call(grupos, function (g) {
      var s = g.querySelector('summary');
      s.addEventListener('click', function (e) { if (!chico || !chico.matches) { e.preventDefault(); return; } g.__tocado = true; });
    });
    if (chico) { if (chico.addEventListener) chico.addEventListener('change', acomodar); else if (chico.addListener) chico.addListener(acomodar); }

    function pintar(est) {
      var pf = (est && est.profiles) || {};
      Array.prototype.forEach.call(caja.querySelectorAll('li[data-perfil]'), function (li) {
        var b = li.querySelector('.pp-perfil-btn'), on = !!pf[li.getAttribute('data-perfil')];
        if (!b) return;
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
        var e = b.querySelector('.pp-perfil-btn__estado'); if (e) e.textContent = on ? 'Activado' : 'Activar';
      });
      Array.prototype.forEach.call(grupos, function (g) {
        var n = g.querySelectorAll('.pp-perfil-btn[aria-pressed="true"]').length, c = g.querySelector('.pp-perfil-grupo__n');
        if (c) c.textContent = n ? (n === 1 ? '1 activada' : n + ' activadas') : g.querySelectorAll('li').length + ' opciones';
        g.classList.toggle('tiene-activos', n > 0);
      });
    }
    function estado() { try { return window.FocineA11y && window.FocineA11y.estado ? window.FocineA11y.estado() : null; } catch (e) { return null; } }
    document.addEventListener('focine-a11y', function (e) { pintar(e.detail && e.detail.estado); });
    pintar(estado()); acomodar();
    setTimeout(function () { pintar(estado()); acomodar(); }, 800);   /* por si accesibilidad.js terminó de montar después */

    /* aviso con «Deshacer» (dura más si la persona pidió avisos largos) */
    var aviso = null, tAviso = 0;
    function avisar(txt) {
      if (!aviso) {
        aviso = document.createElement('div'); aviso.className = 'pp-perfil-aviso'; aviso.setAttribute('role', 'status');
        aviso.innerHTML = '<span class="pp-perfil-aviso__t"></span><button type="button" class="pp-perfil-aviso__des">Deshacer</button>' +
          '<button type="button" class="pp-perfil-aviso__x" aria-label="Cerrar aviso">×</button>';
        document.body.appendChild(aviso);
        aviso.querySelector('.pp-perfil-aviso__des').addEventListener('click', function () {
          if (window.FocineA11y && window.FocineA11y.deshacer) window.FocineA11y.deshacer();
          cerrar();
        });
        aviso.querySelector('.pp-perfil-aviso__x').addEventListener('click', cerrar);
      }
      aviso.querySelector('.pp-perfil-aviso__t').textContent = txt;
      aviso.classList.add('is-ve');
      clearTimeout(tAviso);
      /* «Tiempo para leer los avisos» del menú de accesibilidad: normal, el doble o sin prisa (no se quita solo) */
      var e = estado(), tiempo = e && e.tiempo ? +e.tiempo : 0;
      if (tiempo < 2) tAviso = setTimeout(cerrar, tiempo ? 16000 : 8000);
    }
    function cerrar() { if (aviso) aviso.classList.remove('is-ve'); clearTimeout(tAviso); }

    caja.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-perfil-btn'); if (!b) return;
      var li = b.closest('li[data-perfil]'), k = li && li.getAttribute('data-perfil');
      var A = window.FocineA11y;
      if (!k || !A || !A.perfil) {             /* sin el menú de accesibilidad: se abre el menú como antes */
        var l = document.getElementById('a11yLauncher') || document.querySelector('.a11y-launcher'); if (l) l.click();
        return;
      }
      var on = b.getAttribute('aria-pressed') !== 'true';
      A.perfil(k, on);
      pintar(estado());
      var nombre = (b.querySelector('b') || b).textContent.trim();
      avisar((on ? 'Activaste «' : 'Desactivaste «') + nombre + '» en todo el sitio.');
    });
  })();

  /* 2b. SALAS (sección 6). Las tarjetas las arma app.js; aquí se completan (y se vuelve a hacer si se rearman):
     · las abiertas muestran su edificio visto desde la entrada (imagen fija de su .glb) en el lugar del
       «Sala I, II, III»: de día en modo Antiguo y de noche en modo Digital (solo baja la del modo que se ve)
     · cuánto trae cada sala (fotografías, personajes, videos) y, si la persona ya entró, «Visitada»
     · las tres abiertas del mismo tamaño; en teléfono las de «en preparación» se juntan en una sola tarjeta
     · el avance (3 de 7) y el texto de arriba se cuentan solos
     Las salas abiertas sí son enlace: llevan a su sala 3D. */
  (function salas() {
    var grid = document.getElementById('salasGrid'), d = datos();
    if (!grid || !d || !Array.isArray(d.salas)) return;
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    /* edificio de cada sala: imagen de día, de noche y su descripción para lectores de pantalla.
       Si una sala nueva tiene su edificio, agrega aquí sus dos imágenes. */
    var EXTERIOR = {
      1: { dia: 'assets/images/salas/exterior-sala-1.webp', noche: 'assets/images/salas/exterior-sala-1-noche.webp',
           alt: 'Fachada de la Sala I vista desde la entrada: edificio largo de muros claros y zoclo de piedra, con techo de teja y portales de madera' },
      2: { dia: 'assets/images/salas/exterior-sala-2.webp', noche: 'assets/images/salas/exterior-sala-2-noche.webp',
           alt: 'Fachada de la Sala II vista desde la entrada: edificio de muros de piedra volcánica con techos de teja, espadaña con campanas y patio con pozo y árboles' },
      3: { dia: 'assets/images/salas/exterior-sala-3.webp', noche: 'assets/images/salas/exterior-sala-3-noche.webp',
           alt: 'Fachada de la Sala III vista desde la entrada: edificio octagonal lila con cúpula de cristal y puerta de madera entre arcos' }
    };
    var ROMS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    var PAL = ['ninguna', 'una', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
    function digital() { return html.getAttribute('data-mode') === 'digital'; }
    function cuenta(s) {
      var c = { imagen: 0, personaje: 0, video: 0 };
      (s.elementos || []).forEach(function (e) {
        if (!e || e.esPlaca || e.esPieza) return;
        var t = String(e.tipo || '').toLowerCase();
        if (t === 'video' || /youtu|\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(e.url || '')) c.video++;
        else if (t in c) c[t]++;
      });
      /* nombres de mujeres en las placas de los pueblos (sin repetir) y maquetas 3D */
      var muj = {};
      (s.elementos || []).forEach(function (e) {
        if (e && Array.isArray(e.mujeres)) e.mujeres.forEach(function (m) { muj[String(m).split(/\s[—–-]\s/)[0].toLowerCase().replace(/\s+/g, ' ').trim()] = 1; });
      });
      var nm = Object.keys(muj).length, nq = Array.isArray(s.maquetas) ? s.maquetas.length : 0;
      var p = [];
      if (nm) p.push(nm + (nm === 1 ? ' mujer nombrada' : ' mujeres nombradas'));
      if (c.imagen) p.push('fotografías');      /* sin cifras de obras */
      if (c.personaje) p.push('semblanzas');
      if (c.video) p.push('videos');
      if (nq) p.push(nq === 1 ? 'maqueta 3D' : 'maquetas 3D');
      return p.join(' · ');
    }
    /* cuántas obras tiene la sala: lo guarda la sala 3D al abrirse (focine-total-sala-N);
       si aún no lo ha guardado, se calcula con data.js (obras con imagen + maquetas) */
    function totalDe(s) {
      var t = 0; try { t = parseInt(localStorage.getItem('focine-total-sala-' + s.id), 10) || 0; } catch (e) { }
      if (t) return t;
      (s.elementos || []).forEach(function (e) { if (e && e.url) t++; });
      return t + (Array.isArray(s.maquetas) ? s.maquetas.length : 0);
    }
    function vistas(id) { try { return (JSON.parse(localStorage.getItem('focine-vistas-sala-' + id)) || []).length; } catch (e) { return 0; } }
    function pintarEdificios() {
      Array.prototype.forEach.call(grid.querySelectorAll('.sala-card__foto.es-edificio img[data-dia]'), function (im) {
        var u = digital() ? im.getAttribute('data-noche') : im.getAttribute('data-dia');
        if (im.getAttribute('src') !== u) im.setAttribute('src', u);
      });
    }
    /* salas «Apertura en 2027»: el mismo cartel que en salas.html (telón rojo, película y marquesina «Próximamente») */
    var DIB = {
      camara: '<rect x="18" y="30" width="56" height="34" rx="4"/><circle cx="30" cy="20" r="10"/><circle cx="54" cy="18" r="12"/><circle cx="30" cy="20" r="3"/><circle cx="54" cy="18" r="4"/><path d="M74 40l18-9v32l-18-9z"/><path d="M30 64l-8 22M46 64v22M62 64l8 22"/><rect x="26" y="40" width="14" height="10" rx="2"/>',
      arbol: '<path d="M4 84Q30 50 58 70T112 62V90H4z"/><path d="M70 84V52"/><circle cx="70" cy="40" r="16"/><circle cx="58" cy="48" r="10"/><circle cx="82" cy="48" r="10"/><circle cx="28" cy="22" r="9"/><path d="M28 6v5M28 33v5M12 22h5M39 22h5M17 11l3 3M36 30l3 3M39 11l-3 3M20 30l-3 3"/>',
      manos: '<path d="M22 70c-6-6-8-14-6-22l4-14c1-4 7-3 6 1l-3 12M26 47l5-22c1-4 7-3 6 1l-4 20M37 44l3-24c1-4 7-3 6 1l-2 24M46 45l2-18c1-4 7-3 6 1l-2 22c4-4 9-8 13-5 2 2 1 5-1 7L52 72c-6 6-20 6-30-2z"/><path d="M62 66c8-2 16 2 22 8M70 58c9-3 18 0 26 6"/><circle cx="92" cy="30" r="6"/><path d="M92 38v14l10 10M84 46h16"/>',
      bandera: '<path d="M24 14v76"/><path d="M24 16c12-6 24 6 36 0s24-6 36 0v40c-12-6-24 6-36 0s-24-6-36 0z"/><path d="M24 23c12-6 24 6 36 0s24-6 36 0M24 30c12-6 24 6 36 0s24-6 36 0M24 37c12-6 24 6 36 0s24-6 36 0M24 44c12-6 24 6 36 0s24-6 36 0M24 51c12-6 24 6 36 0s24-6 36 0"/>',
      rollo: '<circle cx="50" cy="48" r="32"/><circle cx="50" cy="48" r="6"/><circle cx="50" cy="28" r="7"/><circle cx="67" cy="40" r="7"/><circle cx="61" cy="62" r="7"/><circle cx="39" cy="62" r="7"/><circle cx="33" cy="40" r="7"/>'
  };
    function dibujoDe(s) {
      var t = String((s.nombre || '') + ' ' + (s.descripcion || '')).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (/lgbt/.test(t)) return 'bandera';
      if (/discapacidad/.test(t)) return 'manos';
      if (/ecolog|paisaje|ambiental/.test(t)) return 'arbol';
      if (/tecnolog|audiovisual|camara|cine/.test(t)) return 'camara';
      return 'rollo';
    }
    function telones() {
      Array.prototype.forEach.call(grid.querySelectorAll('.sala-card:not(.pp-proximas)'), function (c, i) {
        var s = d.salas[i]; if (!s || c.querySelector('.pp-telon')) return;
        if (!(c.querySelector('.sala-meta--pronto') || c.classList.contains('pp-pronto'))) return;
        var id = s.id || i + 1, num = (id < 10 ? '0' : '') + id;
        var t = document.createElement('div'); t.className = 'pp-telon'; t.setAttribute('aria-hidden', 'true');
        t.innerHTML = '<span class="sp-perfo sp-perfo--arriba"></span><span class="sp-perfo sp-perfo--abajo"></span>' +
          '<span class="sp-cinta">Apertura en 2027</span>' +
          '<div class="sm-marq"><span class="sm-marq__focos"><i></i></span><span class="sm-marq__ico"><svg viewBox="0 0 116 96">' + DIB[dibujoDe(s)] + '</svg></span>' +
          '<b class="sm-marq__t">Próximamente</b><span class="sm-marq__s">Sala ' + num + ' · apertura en 2027</span></div>';
        c.insertBefore(t, c.firstChild);
        c.classList.add('pp-con-telon');
        var n = c.querySelector('.sala-n'); if (n) n.classList.add('visually-hidden');
        var m = c.querySelector('.sala-meta--pronto'); if (m) m.classList.add('visually-hidden');
      });
    }
    function completar() {
      var cards = grid.querySelectorAll('.sala-card'), abiertas = 0, prox = [];
      Array.prototype.forEach.call(cards, function (c, i) {
        var s = d.salas[i]; if (!s) return;
        var id = s.id || i + 1;
        var pronto = !!c.querySelector('.sala-meta--pronto') || c.classList.contains('pp-pronto');
        if (pronto) { prox.push(s); return; }
        abiertas++;
        if (c.__pp2) return;
        c.__pp2 = true;
        c.classList.add('es-abierta');
        /* las salas abiertas se pueden abrir desde aquí: botón «Entrar a la sala» y toda la tarjeta lleva a la sala 3D */
        if (!c.querySelector('.pp-sala-entrar')) {
          var ir = document.createElement('a');
          ir.className = 'pp-sala-entrar'; ir.href = 'sala-3d.html?sala=' + id;
          ir.innerHTML = 'Entrar a la Sala ' + (ROMS[id - 1] || id) + ' <span aria-hidden="true">→</span>';
          ir.setAttribute('aria-label', 'Entrar a la Sala ' + (ROMS[id - 1] || id) + ': ' + String(s.nombre || '').replace(/\.$/, ''));
          c.appendChild(ir);
          c.classList.add('es-enlace');
        }
        /* una sala que se abra después usa assets/images/salas/exterior-sala-N.webp (y -noche) si existen */
        var n = c.querySelector('.sala-n'), ex = EXTERIOR[id] || { dia: 'assets/images/salas/exterior-sala-' + id + '.webp', noche: 'assets/images/salas/exterior-sala-' + id + '-noche.webp',
          alt: 'Edificio de la Sala ' + (ROMS[id - 1] || id) + ', ' + String(s.nombre || '').replace(/\.$/, '') };
        if (ex && n) {
          var f = document.createElement('span'); f.className = 'sala-card__foto es-edificio';
          f.innerHTML = '<img alt="' + esc(ex.alt) + '" data-dia="' + esc(ex.dia) + '" data-noche="' + esc(ex.noche) + '" loading="lazy" decoding="async">';
          var im = f.querySelector('img');
          im.onerror = function () { f.remove(); n.classList.remove('visually-hidden'); };
          im.setAttribute('src', digital() ? ex.noche : ex.dia);
          n.parentNode.insertBefore(f, n);
          n.classList.add('visually-hidden');
        }
        /* las cuentas de fotos no se muestran en la portada */
        var viejo = c.querySelector('.sala-meta');
        if (viejo) { viejo.style.display = 'none'; viejo.setAttribute('aria-hidden', 'true'); }
        /* si ya la visitó: cuánto lleva recorrido, con barra y porcentaje */
        var v = vistas(id);
        if (v) {
          var tot = totalDe(s), pc = Math.min(100, Math.round(v / Math.max(tot, v) * 100));
          var b = document.createElement('div'); b.className = 'pp-sala-visitada' + (pc >= 100 ? ' es-completa' : ''); b.__sinCifra = true;
          b.innerHTML = '<span class="pp-sala-visitada__t">' + (pc >= 100 ? 'Sala completa' : 'Visitada') + '</span>' +
            '<span class="pp-sala-visitada__barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pc +
            '" aria-label="Avance de tu recorrido en esta sala"><i style="transform:scaleX(' + (pc / 100) + ')"></i></span>' +
            '<span class="pp-sala-visitada__pc">' + pc + ' %</span>';
          c.insertBefore(b, viejo ? viejo.nextSibling : null);
          Array.prototype.forEach.call(b.querySelectorAll('*'), function (x) { x.__sinCifra = true; });
        }
      });
      telones();
      grid.classList.add('pp-salas-v2');
      grid.style.setProperty('--pp-abiertas', Math.max(1, Math.min(abiertas, 3)));
      /* en teléfono: una sola tarjeta con las próximas salas */
      var px = grid.querySelector('.pp-proximas');
      if (prox.length && !px) {
        px = document.createElement('article'); px.className = 'sala-card pp-proximas';
        px.innerHTML = '<span class="pp-proximas__tag">Apertura en 2027</span><h3>Próximas salas</h3><ol>' + prox.map(function (s) {
          var k = d.salas.indexOf(s) + 1;
          return '<li><b>Sala ' + (ROMS[(s.id || k) - 1] || s.id || k) + '</b> ' + esc(String(s.nombre || '').replace(/\.$/, '')) + '</li>';
        }).join('') + '</ol>';
        grid.appendChild(px);
      }
      /* avance y texto de arriba */
      var tot = d.salas.length, av = document.getElementById('ppSalasAvance'), est = document.getElementById('ppSalasEstado');
      if (av && tot) {
        av.hidden = false;
        av.style.setProperty('--pp-avance', (abiertas / tot).toFixed(3));
        av.querySelector('.pp-salas-avance__t').textContent = abiertas + ' de ' + tot + ' salas abiertas';
      }
      if (est && tot) {
        var faltan = tot - abiertas, cap = function (w) { return w.charAt(0).toUpperCase() + w.slice(1); };
        est.textContent = !faltan ? 'Todas ya están abiertas.' :
          cap(abiertas === 1 ? 'una ya está abierta' : (PAL[abiertas] || abiertas) + ' ya están abiertas') + ' y ' +
          (faltan === 1 ? 'una se está preparando.' : (PAL[faltan] || faltan) + ' se están preparando.');
      }
      pintarEdificios();
    }
    completar();
    if (window.MutationObserver) {
      new MutationObserver(function (ms) {
        if (ms.some(function (m) { return Array.prototype.some.call(m.addedNodes, function (x) { return x.classList && x.classList.contains('sala-card') && !x.classList.contains('pp-proximas'); }); })) completar();
      }).observe(grid, { childList: true });
      new MutationObserver(pintarEdificios).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    }
    document.addEventListener('DOMContentLoaded', completar);
  })();

  /* 3. Cierre: te invita a la sala que te falta por recorrer.
     · Primera visita → «Empieza por la Sala I».
     · Dejaste una sala a medias → «Continúa en la Sala …» con su porcentaje.
     · La terminaste → te lleva a la siguiente que te falta.
     · Todas completas → felicitación.
     El botón siempre lleva a salas.html, justo a la tarjeta de esa sala (salas.html#sala-N).
     No se muestran números de obras: solo el porcentaje recorrido. */
  (function continuar() {
    var band = document.querySelector('.cta-band'); if (!band) return;
    var h = band.querySelector('h2'), p = band.querySelector('.cta-band-inner p'), a = band.querySelector('a.cta-btn');
    if (!h || !a) return;
    function pintar() {
      var salas = avanceSalas();     /* solo las salas abiertas (las que ya tienen obras), en orden */
      if (!salas.length) return;
      var nueva = !salas.some(function (x) { return x.entro; });
      var reciente = salas.filter(function (x) { return x.entro; }).sort(function (x, y) { return y.t - x.t; })[0];
      var meta, tipo;
      if (nueva) { meta = salas[0]; tipo = 'nueva'; }
      else if (reciente && reciente.pc < 100) { meta = reciente; tipo = 'seguir'; }
      else {
        /* la siguiente que falte, empezando después de la última que terminaste */
        var desde = reciente ? salas.indexOf(reciente) : -1, faltan = salas.filter(function (x) { return x.pc < 100; });
        meta = faltan.filter(function (x) { return salas.indexOf(x) > desde; })[0] || faltan[0] || null;
        tipo = meta ? (meta.entro ? 'seguir' : 'falta') : 'todas';
      }
      var R = function (n) { return ROM[n - 1] || n; }, nombre = function (x) { return x && x.s.nombre ? String(x.s.nombre).replace(/\.$/, '') : ''; };
      var completas = salas.filter(function (x) { return x.pc >= 100; }).length;
      if (tipo === 'nueva') {
        h.textContent = 'Empieza por la Sala ' + R(meta.n);
        if (p) p.textContent = (nombre(meta) ? nombre(meta) + '. ' : '') + 'Tu recorrido por la memoria del valle comienza aquí.';
        a.innerHTML = 'Ir a la Sala ' + R(meta.n) + ' <span aria-hidden="true">→</span>';
      } else if (tipo === 'seguir') {
        h.textContent = 'Continúa en la Sala ' + R(meta.n);
        if (p) p.textContent = (nombre(meta) ? nombre(meta) + '. ' : '') + 'Llevas el ' + meta.pc + '% de esta sala: ' + (meta.pc >= 70 ? 'te falta poco para completarla.' : 'sigue justo donde te quedaste.');
        a.innerHTML = 'Seguir en la Sala ' + R(meta.n) + ' <span aria-hidden="true">→</span>';
      } else if (tipo === 'falta') {
        h.textContent = 'Te falta la Sala ' + R(meta.n);
        if (p) p.textContent = (nombre(meta) ? nombre(meta) + '. ' : '') + (completas ? 'Ya completaste ' + (completas === 1 ? 'una sala' : completas + ' salas') + '; esta te espera.' : 'Aún no la recorres; te espera.');
        a.innerHTML = 'Ir a la Sala ' + R(meta.n) + ' <span aria-hidden="true">→</span>';
      } else {
        h.textContent = 'Recorriste todas las salas';
        if (p) p.textContent = 'Gracias por visitar el museo completo. Puedes volver a cualquier sala cuando quieras.';
        a.innerHTML = 'Volver a las salas <span aria-hidden="true">→</span>';
      }
      a.setAttribute('href', meta ? 'salas.html#sala-' + meta.n : 'salas.html');
      band.classList.add('es-continuar');
      band.classList.toggle('es-nueva', tipo === 'nueva');
      band.classList.toggle('es-todas', tipo === 'todas');
      /* avance de cada sala: una barrita por sala con su porcentaje (la que toca, resaltada) */
      var caja = band.querySelector('.pp-cierre-avance');
      if (!caja) { caja = document.createElement('ol'); caja.className = 'pp-cierre-avance'; caja.setAttribute('aria-label', 'Tu avance en las salas'); (p || h).parentNode.appendChild(caja); }
      caja.innerHTML = salas.map(function (x) {
        var es = meta && x.n === meta.n;
        return '<li class="' + (es ? 'es-meta' : '') + (x.pc >= 100 ? ' es-completa' : '') + '" style="--pc:' + x.pc + '">' +
          '<span class="pp-cierre-avance__n">Sala ' + R(x.n) + '</span>' +
          '<span class="pp-cierre-avance__b" aria-hidden="true"><i></i></span>' +
          '<span class="pp-cierre-avance__pc">' + (x.pc >= 100 ? 'Completa' : x.pc + '%') + '</span></li>';
      }).join('');
      caja.__sinCifra = true;
      Array.prototype.forEach.call(caja.querySelectorAll('*'), function (el) { el.__sinCifra = true; });
    }
    pintar();
    document.addEventListener('DOMContentLoaded', pintar);
    addEventListener('pageshow', function (e) { if (e.persisted) pintar(); });   /* al volver de una sala, ya con el avance nuevo */
  })();
})();

/* ==========================================================================
   CUARTA PASADA DE DISEÑO (noviembre 2026)
   (1+5 luz de época, 29 noche de cine y el dibujo de las escenas están en valle-arte.js: los comparte salas.html)
   2 polvo en secciones oscuras · 3 siluetas del valle
   4 papel envejecido / rejilla digital · 6 título a máquina
   15 mesa de luz · 17 rollo, negativo y casete · 18 muestras de accesibilidad
   25 pie ilustrado · 27 clic de proyector
   29 noche de cine · 30 folleto impreso
   (19, 26 y 28 son solo estilos, en portada-wow.css)
   Todo respeta Antiguo/Digital, los niveles de animación y la calidad (fluidez.js).
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  function nivelAnim() { var a = window.FocineAnimaciones && FocineAnimaciones.nivel ? FocineAnimaciones.nivel() : ''; return a; }
  function quieto() {
    var a = nivelAnim();
    return a === 'nada' || a === 'pocas' || html.classList.contains('fx-baja') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && !html.classList.contains('a11y-anim-max'));
  }
  function digital() { return html.getAttribute('data-mode') === 'digital'; }
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function alVer(el, fn, opc) {
    if (!el) return;
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting, e); }); }, opc || { rootMargin: '120px 0px' }).observe(el);
  }
  var S = function () { return window.FocineSonidoPortada || null; };

  /* 2. POLVO DE PROYECTOR también en las secciones oscuras (solo con calidad alta y animaciones completas) */
  (function motas() {
    var sel = ['#archivo', '#salas', '.cta-band', '.pp-fin'];
    sel.forEach(function (q) {
      var s = document.querySelector(q); if (!s) return;
      var m = document.createElement('span'); m.className = 'pp-motas'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<i></i><i></i>';
      s.classList.add('pp-con-motas'); s.insertBefore(m, s.firstChild);
      alVer(s, function (v) { m.classList.toggle('is-anda', v); });
    });
  })();

  /* 3. SILUETAS DEL VALLE entre secciones; el tren las cruza cuando están a la vista */
  function siluetas() {
    if (!window.FocineArte) return;
    var ANTES = { territorios: 'torres', archivo: 'via', recorrer: 'hacienda', salas: 'maguey', accesibilidad: 'cerros' };
    Object.keys(ANTES).forEach(function (id) {
      var sec = document.getElementById(id); if (!sec) return;
      var prev = sec.previousElementSibling;
      if (prev && prev.classList.contains('pp-silueta')) return;
      var d = document.createElement('div');
      d.className = 'pp-silueta pp-silueta--' + ANTES[id]; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = window.FocineArte.tira(ANTES[id]);
      sec.parentNode.insertBefore(d, sec);
      if (prev && prev.classList.contains('pp-sep')) prev.classList.add('pp-sep--con-silueta');
      alVer(d, function (v) { d.classList.toggle('is-anda', v); });
    });
  }

  /* 6. EL TÍTULO SE ESCRIBE A MÁQUINA (solo la primera visita; luego queda como siempre) */
  (function maquina() {
    var h1 = document.querySelector('.hero h1'); if (!h1) return;
    var CLAVE = 'focine-maquina', ya = false; try { ya = !!localStorage.getItem(CLAVE); } catch (e) { }
    if (ya || quieto() || /[?&]sinmaquina/.test(location.search)) return;
    html.classList.add('pp-maquina');            /* el título no hace además el parpadeo de proyector */
    var original = h1.innerHTML, n = 0, texto = h1.textContent.replace(/\s+/g, ' ').trim();
    h1.setAttribute('aria-label', texto);
    (function envolver(nodo) {
      Array.prototype.slice.call(nodo.childNodes).forEach(function (ch) {
        if (ch.nodeType === 3) {
          var f = document.createDocumentFragment();
          ch.textContent.split('').forEach(function (c) { var s = document.createElement('span'); s.className = 'pp-tecla'; s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--i', n++); s.textContent = c; f.appendChild(s); });
          nodo.replaceChild(f, ch);
        } else if (ch.nodeType === 1 && !ch.classList.contains('pp-marco')) envolver(ch);
      });
    })(h1);
    var cursor = document.createElement('span'); cursor.className = 'pp-tecla-cursor'; cursor.setAttribute('aria-hidden', 'true');
    h1.appendChild(cursor);
    function empezar() {
      h1.classList.add('pp-escribe');
      var dura = n * 32 + 900;
      setTimeout(function () {
        var marco = h1.querySelector('.pp-marco');
        h1.innerHTML = original; if (marco && !h1.querySelector('.pp-marco')) h1.appendChild(marco);
        h1.removeAttribute('aria-label'); h1.classList.remove('pp-escribe'); html.classList.remove('pp-maquina');
        try { localStorage.setItem(CLAVE, '1'); } catch (e) { }
      }, dura);
    }
    if (html.classList.contains('pp-intro')) {
      var mo = new MutationObserver(function () { if (!html.classList.contains('pp-intro')) { mo.disconnect(); setTimeout(empezar, 120); } });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
    } else setTimeout(empezar, 250);
  })();

  /* 15. MESA DE LUZ: negativos del acervo; al pasar el mouse o tocarlos se revelan en positivo */
  (function mesaDeLuz() {
    return;                                /* noviembre 2026: la mesa de luz ya no se muestra */
    var sec = document.getElementById('archivo'), d = datos(); if (!sec || !d) return;
    var URLS = ['Seccion 7/foto6.webp', 'Seccion 4/foto2.webp', 'Seccion 3/foto2.webp', 'Seccion 4/foto3.webp', 'Seccion 2/Foto6.webp'];   /* dic. 2026: sin fotos de secciones resguardadas */
    var fotos = [];
    d.salas.forEach(function (s) { (s.elementos || []).forEach(function (e) {
      if (!e || !e.url || String(e.tipo).toLowerCase() !== 'imagen') return;
      var k = URLS.indexOf(String(e.url).replace('assets/images/Imagenes/', '')); if (k < 0 || fotos.some(function (f) { return f.url === e.url; })) return;
      var m = String(e.anio || '').match(/1[89]\d\d|20\d\d/); fotos.push({ k: k, url: e.url, t: e.titulo || '', y: m ? m[0] : '', sala: s.id });
    }); });
    fotos.sort(function (a, b) { return a.k - b.k; });
    if (fotos.length < 3) return;
    var caja = document.createElement('div');
    caja.className = 'pp-mesa'; caja.setAttribute('data-reveal', '');
    caja.innerHTML = '<p class="pp-mesa__t"><b>Mesa de luz</b> <span>Así llegan muchas imágenes al archivo: como negativos. Pasa el mouse o toca uno para revelarlo.</span></p>' +
      '<ul class="pp-mesa__tira">' + fotos.map(function (f, i) {
        return '<li style="--r:' + ((i % 2 ? 1 : -1) * (0.6 + (i % 3) * 0.5)).toFixed(1) + 'deg"><button type="button" class="pp-negativo" aria-pressed="false">' +
          '<img src="' + esc(f.url) + '" alt="' + esc(f.t) + '" loading="lazy" decoding="async" width="320" height="240" onerror="this.closest(\'li\').remove()">' +
          '<span class="pp-negativo__pie">' + (f.y ? '<b>' + esc(f.y) + '</b> ' : '') + esc(f.t) + '</span></button></li>';
      }).join('') + '</ul>';
    var ref = sec.querySelector('.pp-fotograma');
    (ref ? ref.parentNode : sec.querySelector('.wrap') || sec).insertBefore(caja, ref || null);
    caja.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-negativo'); if (!b) return;
      var on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on));
      if (S()) S().tic();
    });
    if ('IntersectionObserver' in window) { var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); o.disconnect(); } }); }, { threshold: 0.1 }); o.observe(caja); }
    else caja.classList.add('is-visible');
  })();

  /* 17. EL MATERIAL COMO OBJETO: negativo, rollo de película y casete (sin cifras grandes) */
  (function objetos() {
    var ICO = {
      imagen: '<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="1" y="4" width="62" height="32" rx="2" class="o-base"/><g class="o-hueco">' + (function () { var s = ''; for (var x = 5; x < 62; x += 7) s += '<rect x="' + x + '" y="6" width="4" height="3" rx=".6"/><rect x="' + x + '" y="31" width="4" height="3" rx=".6"/>'; return s; })() + '</g><rect x="6" y="12" width="15" height="16" class="o-cuadro"/><rect x="24.5" y="12" width="15" height="16" class="o-cuadro"/><rect x="43" y="12" width="15" height="16" class="o-cuadro"/><path d="M27 26l4-5 3 3 2-2 3 4z" class="o-dib"/><circle cx="35" cy="16" r="1.6" class="o-dib"/></svg>',
      video: '<svg viewBox="0 0 64 40" aria-hidden="true"><g class="o-rueda"><circle cx="20" cy="20" r="17" class="o-base"/><circle cx="20" cy="20" r="3" class="o-cuadro"/>' + [0, 1, 2, 3, 4, 5].map(function (i) { var a = i * 1.047; return '<circle cx="' + (20 + Math.cos(a) * 9.5).toFixed(1) + '" cy="' + (20 + Math.sin(a) * 9.5).toFixed(1) + '" r="4" class="o-cuadro"/>'; }).join('') + '</g><path d="M34 30c8 2 16 3 29 2v5c-13 1-21 0-30-3z" class="o-base"/></svg>',
      audio: '<svg viewBox="0 0 64 40" aria-hidden="true"><rect x="2" y="3" width="60" height="34" rx="3" class="o-base"/><rect x="8" y="8" width="48" height="13" rx="2" class="o-cuadro"/><g class="o-rueda"><circle cx="20" cy="14.5" r="4.5" class="o-base"/><path d="M20 10.5v8M16 14.5h8" class="o-linea"/></g><g class="o-rueda"><circle cx="44" cy="14.5" r="4.5" class="o-base"/><path d="M44 10.5v8M40 14.5h8" class="o-linea"/></g><path d="M14 37l4-9h28l4 9" class="o-cuadro"/><rect x="11" y="24" width="42" height="2" rx="1" class="o-dib"/></svg>'
    };
    Array.prototype.forEach.call(document.querySelectorAll('.acervo-card'), function (c) {
      var hay = c.querySelector('[data-hay]'), k = hay && hay.getAttribute('data-hay'), ic = c.querySelector('.icon');
      if (!k || !ICO[k] || !ic || c.querySelector('.pp-objeto')) return;
      var o = document.createElement('span'); o.className = 'pp-objeto pp-objeto--' + k; o.setAttribute('aria-hidden', 'true'); o.innerHTML = ICO[k];
      ic.parentNode.replaceChild(o, ic);
    });
  })();

  /* 18. MUESTRA EN VIVO de cada opción de accesibilidad (cómo se vería, antes de activarla) */
  (function muestras() {
    var M = {
      vision: '<span class="m-vision">Aa <i>➜</i></span>',
      dislexia: '<span class="m-dislexia">Así se lee</span>',
      daltonismo: '<span class="m-dalto"><i class="a"></i><i class="b"></i><i class="c"></i></span>',
      mayores: '<span class="m-mayores">Aa <b>Botón</b></span>',
      ceguera: '<span class="m-voz"><svg viewBox="0 0 24 24"><path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 8a5 5 0 010 8M18.5 5.5a8.5 8.5 0 010 13" fill="none"/></svg><i></i><i></i><i></i></span>',
      sordera: '<span class="m-subt">[ música de banda ]</span>',
      motora: '<span class="m-motora"><b></b></span>',
      movimiento: '<span class="m-mov"><svg viewBox="0 0 24 24"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg></span>',
      concentracion: '<span class="m-regla"><i></i><i></i><i class="on"></i><i></i></span>'
    };
    Array.prototype.forEach.call(document.querySelectorAll('li[data-perfil] .pp-perfil-btn'), function (b) {
      var k = b.closest('li').getAttribute('data-perfil'); if (!M[k] || b.querySelector('.pp-muestra')) return;
      var m = document.createElement('span'); m.className = 'pp-muestra'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = M[k];
      var est = b.querySelector('.pp-perfil-btn__estado'); b.insertBefore(m, est || null);
    });
  })();

  siluetas();     /* 3. siluetas del valle entre secciones */

  /* 25. PIE ILUSTRADO: el horizonte de Tecámac y Temascalapa con la vía de lado a lado */
  (function pieIlustrado() {
    var pie = document.querySelector('.site-footer'); if (!pie || pie.querySelector('.pp-horizonte') || !window.FocineArte) return;
    var h = document.createElement('div'); h.className = 'pp-horizonte'; h.setAttribute('aria-hidden', 'true');
    h.innerHTML = window.FocineArte.pie();
    pie.insertBefore(h, pie.firstChild);
    alVer(h, function (v) { h.classList.toggle('is-anda', v); });
  })();

  /* 27. CLIC DE PROYECTOR suave en los botones (solo si los sonidos de la portada están encendidos) */
  (function clics() {
    document.addEventListener('click', function (e) {
      var s = S(); if (!s || !s.activo || !s.activo()) return;
      var b = e.target.closest && e.target.closest('a.cta-btn, a.ghost-btn, .pp-perfil-btn, .mapa-chip, .footer-col a');
      if (!b || b.closest('[data-mun]') || /salas\.html/.test(b.getAttribute('href') || '')) return;   /* esos ya suenan */
      if (b.matches('a.cta-btn')) s.proyector(); else s.tic();
    });
  })();

  /* 30. FOLLETO IMPRESO: botón en el pie; la hoja de estilos de impresión hace el resto */
  (function folleto() {
    return;                                /* noviembre 2026: ya no se muestra «Imprimir folleto del museo» */
    var col = document.querySelectorAll('.site-footer .footer-col ul')[1]; if (!col) return;
    var li = document.createElement('li');
    li.innerHTML = '<button type="button" class="footer-cookies pp-imprimir">Imprimir folleto del museo</button>';
    col.appendChild(li);
    li.querySelector('button').addEventListener('click', function () { window.print(); });
    var portada = document.createElement('div'); portada.className = 'pp-folleto-portada'; portada.setAttribute('aria-hidden', 'true');
    portada.innerHTML = '<p>Folleto · Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán</p><p>Visítalo en línea: ' + esc(location.host ? location.host + location.pathname.replace(/index\.html$/, '') : 'Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán') + '</p>';
    var hero = document.querySelector('.hero'); if (hero) hero.insertBefore(portada, hero.firstChild);
    /* al imprimir, el lienzo cambia de tamaño y se borra: justo antes se toma una foto de la maqueta para la portada */
    var foto = null;
    addEventListener('beforeprint', function () {
      var V = window.FocineValle, panel = document.querySelector('.hero-panel'); if (!V || !V.lienzo || !panel) return;
      try {
        var src = V.foto ? V.foto(1400, 900).toDataURL('image/jpeg', 0.86) : V.lienzo.toDataURL('image/jpeg', 0.86);
        if (!foto) { foto = document.createElement('img'); foto.className = 'pp-valle-impresa'; foto.alt = 'Maqueta de Tecámac y Temascalapa'; panel.appendChild(foto); }
        foto.src = src;
      } catch (e) { }
    });
  })();
})();