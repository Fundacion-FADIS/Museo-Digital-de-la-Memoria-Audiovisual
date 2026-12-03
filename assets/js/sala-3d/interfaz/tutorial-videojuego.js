/* ======================================================================
   interfaz/tutorial-videojuego.js
   «MONA» · ASISTENTE GUÍA DE LA SALA 3D (tutorial interactivo)
   ----------------------------------------------------------------------
   Mar es una pequeña asistente (no es una IA real: responde con una base
   de conocimiento local) que explica TODO lo que se ve y se usa en
   sala-3d.html:
     01 Bienvenida y cómo usar el tutorial
     02 Barra superior (sala, tira de obras vistas, botones)
     03 Menú de la sala (Q) y sus atajos
     04 Moverse y mirar (teclado, ratón, celular)        → misión real
     05 Huellas guía en el piso
     06 Flecha de rumbo, «Llévame» (G) y marca «SIGUE»   → misión real
     07 La mariposa guía (y su indicador en la orilla)
     08 Fotografías: mira, aviso y abrir la obra          → misión real
     09 La ficha de la obra (zoom, voz, guardar, compartir)
     10 Mapa, plano y progreso                            → misión real
     11 Juegos y efectos
     12 Menú de accesibilidad completo (Para ti, Ver, Leer, Navegar,
        Movimiento, Sonido y Fluidez) con «Llévame» a cada ajuste → misión
     13 Recompensa: la puerta principal
   Además:
     · Órdenes en «Pregúntame»: «pon la letra más grande», «quita las animaciones»,
       «baja la música», «activa el modo oscuro», «llévame a la siguiente obra»…
       Mar hace el cambio (FocineA11y y funciones de la sala) y ofrece «Deshacer».
     · Pestaña «Pregúntame»: chat con Mar (preguntas libres o sugeridas).
       Si preguntan por cualquier ajuste de accesibilidad, Mar dice en qué
       pestaña está y con «Llévame ahí» abre el menú, entra a la pestaña y
       resalta el ajuste.
     · Ilustraciones animadas por lección, spotlight sobre la interfaz real,
       lectura en voz alta y misiones que se comprueban solas al hacerlas.
     · «Probar en la sala» oculta el panel y deja una píldora con la misión.
     · Recuerda el avance (localStorage) y respeta «menos movimiento».
     · MAR PLUS (interfaz/mar-plus.js, se carga solo): recorrido guiado completo por voz
       (activar, desactivar, pausa, siguiente, anterior, ¿en qué parada voy?, corto, por tema),
       huellas y flecha, favoritas, compartir, ¿qué hay a mi alrededor?, describir fotos,
       trivia, dato curioso, búsqueda del tesoro, insignias, fiestas al calendario,
       resumen de la visita, botones rápidos, Alt + M y modo manos libres.
   Activación: solo tras elegir «Explorar libremente» y cuando terminan el
   telón y las franjas de cine. Tecla «?» o el botón de la mariposa para
   abrirlo después. API: window.abrirTutorialVideojuego(n).
   ====================================================================== */

(function () {
  'use strict';

  function registrarEnSala(S3D) {
    S3D = S3D || {};
    var ESTA_TACTIL = (typeof S3D.ESTA_TACTIL === 'boolean') ? S3D.ESTA_TACTIL
      : ('ontouchstart' in window || navigator.maxTouchPoints > 0);
    var CLAVE = 'focine-mona';
    var PLUS = null;          /* módulo de funciones extra (mar-plus.js); se conecta con window.Mar.extender */
    /* MAR EN EL SITIO: en la portada (index.html) y en Salas (salas.html) Mar también acompaña,
       pero sin el tutorial: solo «Pregúntame» (respuestas de cada página), órdenes de accesibilidad
       y botones para ir a las salas. Nunca se abre sola: aparece la mariposa y se abre al tocarla. */
    var PAGINA = (function () {
      if (window.SalaPartes || document.querySelector('a-scene')) return '';
      var f = (location.pathname.split('/').pop() || '').toLowerCase();
      if (f === 'salas.html') return 'salas';
      if (f === '' || f === 'index.html') return 'inicio';
      return '';
    })();
    var SITIO = !!PAGINA;
    if (SITIO) document.documentElement.classList.add('mar-sitio', 'mar-' + PAGINA);

    /* ====================================================================
       0. UTILIDADES
       ==================================================================== */
    function $(sel, raiz) { return (raiz || document).querySelector(sel); }
    function museo() { return S3D.Museo || {}; }
    function fichaAbierta() { return !!museo().abierto; }
    function menuAbierto() {
      try { return !!(S3D.Menu && S3D.Menu.abierto && S3D.Menu.abierto()); } catch (e) { return false; }
    }
    function enPortada() {
      var h = document.documentElement;
      return h.classList.contains('mm-en-portada') || !!museo().enPortada || !!$('.mm-portada.is-visible');
    }
    function sinAnimacion() {
      try { if (typeof S3D.pocoMovimiento === 'function' && S3D.pocoMovimiento()) return true; } catch (e) {}
      return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
    /* ---- Efectos visuales: chispas, confeti, salida del panel, fantasma de la lección ---- */
    var tSalida = null, tAbierto = 0;
    function fxNivel() {
      try { return (S3D.Gama && S3D.Gama.nivel && S3D.Gama.nivel()) || 'alta'; } catch (e) { return 'alta'; }
    }
    function aplicarNivelFx() {
      var baja = fxNivel() === 'baja';
      if (elPanel) elPanel.classList.toggle('mona--lite', baja);
      if (elOrb) elOrb.classList.toggle('mona-orb--lite', baja);
    }
    function chispas(cx, cy, n, modo) {
      var nv = fxNivel();
      if (sinAnimacion() || !document.body || nv === 'baja' || document.hidden) return;
      if (nv === 'media') n = Math.ceil(n * .5);
      var conf = modo === 'conf';
      var cols = ['var(--mo-acento)', 'var(--mo-brillo)', '#ffffff', 'var(--mo-ok)', 'var(--mo-acento-2)'];
      for (var i = 0; i < n; i++) {
        var e = document.createElement('i');
        e.className = 'mona-chispa' + (conf ? ' mona-chispa--conf' : '');
        e.setAttribute('aria-hidden', 'true');
        var ang = Math.random() * Math.PI * 2;
        var d = conf ? 70 + Math.random() * 140 : 26 + Math.random() * 56;
        var tam = conf ? 6 + Math.random() * 6 : 6 + Math.random() * 10;
        e.style.cssText = 'left:' + cx + 'px;top:' + cy + 'px;' +
          '--dx:' + (Math.cos(ang) * d).toFixed(1) + 'px;' +
          '--dy:' + (Math.sin(ang) * d - (conf ? 70 : 0)).toFixed(1) + 'px;' +
          '--r:' + Math.round(Math.random() * 600 - 300) + 'deg;--s:' + tam.toFixed(1) + 'px;' +
          'background:' + cols[Math.floor(Math.random() * (conf ? cols.length : 3))] + ';' +
          'animation-duration:' + Math.round((conf ? 1300 : 800) + Math.random() * 700) + 'ms;' +
          'animation-delay:' + Math.round(Math.random() * 180) + 'ms;';
        document.body.appendChild(e);
        (function (x) { setTimeout(function () { if (x.parentNode) x.parentNode.removeChild(x); }, 2400); })(e);
      }
    }
    function centroDe(el) {
      if (!el) return null;
      var r = el.getBoundingClientRect();
      if (!r.width && !r.height) return null;
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    function ocultarPanel() {
      if (!elPanel) return;
      var estaba = elPanel.classList.contains('is-visible');
      elPanel.classList.remove('is-visible');
      aplicarNivelFx();
      if (!estaba || sinAnimacion() || fxNivel() === 'baja') return;
      elPanel.classList.add('is-saliendo');
      clearTimeout(tSalida);
      tSalida = setTimeout(function () { if (elPanel) elPanel.classList.remove('is-saliendo'); }, 360);
    }
    function fantasma(v, dir) {
      try {
        var c = elPanel.querySelector('[data-r="cuerpo"]');
        Array.prototype.forEach.call(c.querySelectorAll('.mona__fantasma'), function (x) { x.parentNode.removeChild(x); });
        var g = document.createElement('div');
        g.className = 'mona__fantasma'; g.setAttribute('aria-hidden', 'true'); g.setAttribute('data-dir', dir);
        Array.prototype.forEach.call(v.childNodes, function (n) { g.appendChild(n.cloneNode(true)); });
        Array.prototype.forEach.call(g.querySelectorAll('[data-r],[data-a],[id]'), function (x) {
          x.removeAttribute('data-r'); x.removeAttribute('data-a'); x.removeAttribute('id');
        });
        c.appendChild(g);
        setTimeout(function () { if (g.parentNode) g.parentNode.removeChild(g); }, 420);
      } catch (e) {}
    }
    function escribiendoEn(e) {
      var t = e && e.target;
      return !!(t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable));
    }
    function normalizar(s) {
      return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9ñ\s]/g, ' ').replace(/\s+/g, ' ').trim();
    }
    /* LENGUAJE RESPETUOSO (el museo es institucional): Mar nunca repite, lee en voz alta ni guarda
       groserías u ofensas. Si alguien las escribe o las dicta, se tapan («p•••») y Mar responde con cortesía.
       Para agregar palabras: escríbelas sin acentos en GROS (completas) o en GROS_RAIZ (inicio de palabra). */
    var GROS = {};
    ('pendejo pendeja pendejos pendejas pendejada pendejadas chinga chingas chingar chingada chingadas chingado chingados chingadera chingaderas chingue chinguen ' +
     'chingon chingona chingones chingate chingatumadre verga vergas vergazo vergazos vergudo culero culera culeros culeras culo culos cabron cabrona cabrones cabronas ' +
     'puto puta putos putas putada putazo putazos putamadre putisimo mierda mierdas joder jodido jodida jodidos jodete jodanse cono carajo carajos pinche pinches ' +
     'mamada mamadas mamon mamona mamones mames mamar ojete ojetes ogt hdp ptm alv nmms vrg cdtm ctm valemadre madrazo madrazos coger cogiendo cogida cogido ' +
     'idiota idiotas imbecil imbeciles estupido estupida estupidos estupidas tarado tarada pendejete zorra zorras perra perras maricon maricones marica joto jotos ' +
     'nalgas tetas chichis porno pornografia ' +
     'fuck fucking fucker shit bitch asshole dick motherfucker wtf stfu').split(' ').forEach(function (w) { GROS[w] = 1; });
    var GROS_RAIZ = ['pendej', 'chingad', 'chingon', 'culer', 'cabron', 'mierd', 'putit', 'putaz', 'verguit', 'vergaz', 'mamad', 'jodid', 'estupid', 'imbecil', 'idiot', 'fuck'];
    var GROS_FRASES = [/\b(hijo|hija|hijos|hijas) de (la )?(puta|tu madre|su madre)\b/g, /\b(tu|su) (puta )?madre\b/g, /\ba la verga\b/g, /\bvale (madre|madres|verga)\b/g];
    function sinAcentoMin(w) { return String(w).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function claveGros(w) {
      return sinAcentoMin(w).replace(/[0@4]/g, function (c) { return c === '0' ? 'o' : 'a'; }).replace(/[1!]/g, 'i').replace(/3/g, 'e').replace(/\$/g, 's')
        .replace(/[^a-zñ]/g, '').replace(/(.)\1+/g, '$1');
    }
    function esGroseria(w) {
      var c = claveGros(w); if (c.length < 2) return false;
      if (GROS[c] || GROS[c.replace(/s$/, '')]) return true;
      for (var i = 0; i < GROS_RAIZ.length; i++) if (c.indexOf(GROS_RAIZ[i]) === 0) return true;
      return false;
    }
    /* devuelve { mostrar: texto con las groserías tapadas, limpio: texto sin ellas, hubo: true/false } */
    function filtrarGroserias(txt) {
      var hubo = false, t = String(txt || '');
      var base = sinAcentoMin(t);
      GROS_FRASES.forEach(function (rx) { rx.lastIndex = 0; if (rx.test(base)) hubo = true; });
      var partes = t.split(/(\s+)/), mostrar = [], limpio = [];
      partes.forEach(function (p) {
        if (/^\s+$/.test(p) || !p) { mostrar.push(p); limpio.push(p); return; }
        var nucleo = p.replace(/^[^\wÀ-ÿ@$0-9]+|[^\wÀ-ÿ@$0-9!]+$/g, '');
        if (nucleo && esGroseria(nucleo)) { hubo = true; mostrar.push(p.replace(nucleo, nucleo.charAt(0) + '•••')); }
        else { mostrar.push(p); limpio.push(p); }
      });
      var limpioT = limpio.join('');
      if (hubo) GROS_FRASES.forEach(function (rx) { limpioT = sinAcentoMin(limpioT).replace(rx, ' '); });
      return { mostrar: mostrar.join(''), limpio: limpioT.replace(/\s+/g, ' ').trim(), hubo: hubo };
    }
    function censurar(txt) { return filtrarGroserias(txt).mostrar; }

    /* EDAD: el cuestionario de bienvenida guarda solo el GRUPO de edad (nunca los años) en «focine-etapa»:
       nino (5–12) · adolescente (13–17) · adulto (18–59) · mayor (60+). Mar adapta su forma de hablar, su voz,
       sus sugerencias y el tamaño de su panel. La persona también puede decírselo a Mar («tengo 10 años»). */
    var CLAVE_ETAPA = 'focine-etapa';
    function etapa() { try { var e = localStorage.getItem(CLAVE_ETAPA) || ''; return /^(nino|adolescente|adulto|mayor)$/.test(e) ? e : ''; } catch (x) { return ''; } }
    function grupoDeEdad(n) { return n < 13 ? 'nino' : n < 18 ? 'adolescente' : n < 60 ? 'adulto' : 'mayor'; }
    function esc(s) {
      return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    }

    /* Avance guardado */
    var guardado = { visto: {}, misiones: {}, fin: false, leccion: 0 };
    try {
      var g0 = JSON.parse(localStorage.getItem(CLAVE) || 'null');
      if (g0 && typeof g0 === 'object') {
        guardado.visto = g0.visto || {}; guardado.misiones = g0.misiones || {};
        guardado.fin = !!g0.fin; guardado.leccion = g0.leccion | 0;
      }
    } catch (e) {}
    function guardar() { try { localStorage.setItem(CLAVE, JSON.stringify(guardado)); } catch (e) {} }

    /* ====================================================================
       1. SONIDO SUAVE (Web Audio) — respeta el silencio de la sala
       ==================================================================== */
    var audioCtx = null, sonidoOn = true;
    function ctxAudio() {
      if (!audioCtx) {
        /* el mismo contexto de sonido del museo: en iPhone, un segundo contexto podía apagar la música y el ambiente */
        try { if (window.FocineAudio && window.FocineAudio.contexto) audioCtx = window.FocineAudio.contexto(); } catch (e) {}
        var C = window.AudioContext || window.webkitAudioContext;
        if (!audioCtx && C) { try { audioCtx = new C({ latencyHint: 'playback' }); } catch (e) { try { audioCtx = new C(); } catch (e2) {} } }
      }
      if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(function () {});
      return audioCtx;
    }
    function callado() {
      if (!sonidoOn) return true;
      try { if (S3D.Sonido && typeof S3D.Sonido.silenciado === 'function') return S3D.Sonido.silenciado(); } catch (e) {}
      return false;
    }
    function tono(notas, tipo, vol) {
      if (callado()) return;
      try {
        var c = ctxAudio(); if (!c) return;
        var t = c.currentTime;
        notas.forEach(function (n) {
          var o = c.createOscillator(), g = c.createGain();
          o.type = tipo || 'sine';
          o.frequency.setValueAtTime(n[0], t + n[1]);
          g.gain.setValueAtTime(0.0001, t + n[1]);
          g.gain.exponentialRampToValueAtTime(vol || 0.05, t + n[1] + 0.012);
          g.gain.exponentialRampToValueAtTime(0.0001, t + n[1] + n[2]);
          var dest = c.destination; try { if (window.FocineAudio && window.FocineAudio.canal) dest = window.FocineAudio.canal('ui') || dest; } catch (e) {}
          o.connect(g); g.connect(dest);
          o.start(t + n[1]); o.stop(t + n[1] + n[2] + 0.02);
        });
      } catch (e) {}
    }
    var sClick = function () { tono([[620, 0, 0.06]], 'triangle', 0.035); };
    var sPaso = function () { tono([[523.25, 0, 0.14], [783.99, 0.07, 0.18]], 'sine', 0.04); };
    var sMensaje = function () { tono([[880, 0, 0.08], [1174.7, 0.06, 0.12]], 'sine', 0.03); };
    var sLogro = function () { tono([[659.25, 0, 0.12], [783.99, 0.09, 0.12], [1046.5, 0.18, 0.32]], 'triangle', 0.055); };
    var sFin = function () { tono([[523.25, 0, 0.12], [659.25, 0.1, 0.12], [783.99, 0.2, 0.14], [1046.5, 0.32, 0.45]], 'triangle', 0.06); };

    if (/[?&]debug=1\b/.test(location.search)) (window.SONOTECA = window.SONOTECA || []).push({ id: 'tut-click', grupo: 'Tutorial (tutorial-videojuego.js)', nombre: 'Clic', tocar: function () { sClick(); } }, { id: 'tut-paso', grupo: 'Tutorial (tutorial-videojuego.js)', nombre: 'Paso del tutorial', tocar: function () { sPaso(); } }, { id: 'tut-mensaje', grupo: 'Tutorial (tutorial-videojuego.js)', nombre: 'Mensaje', tocar: function () { sMensaje(); } }, { id: 'tut-logro', grupo: 'Tutorial (tutorial-videojuego.js)', nombre: 'Logro', tocar: function () { sLogro(); } }, { id: 'tut-fin', grupo: 'Tutorial (tutorial-videojuego.js)', nombre: 'Fin del tutorial', tocar: function () { sFin(); } });

    /* Voz (lectura en voz alta de la lección) */
    function hablar(texto) {
      if (!('speechSynthesis' in window)) return false;
      try {
        window.speechSynthesis.cancel();
        var u = new SpeechSynthesisUtterance(filtrarGroserias(texto).limpio);
        u.lang = 'es-MX'; u.rate = ({ nino: 0.95, mayor: 0.85 })[etapa()] || 1;
        var v = vozDeMujer();
        if (v) { u.voice = v; u.lang = v.lang; }
        /* si el equipo no trae ninguna voz de mujer en español, se sube el tono para que suene más aguda */
        u.pitch = ((v && esVozDeMujer(v)) ? 1.05 : 1.35) + (etapa() === 'nino' ? 0.1 : 0);
        window.speechSynthesis.speak(u);
        return true;
      } catch (e) { return false; }
    }
    /* Voz de mujer: se busca por el nombre de las voces femeninas en español más comunes
       (Windows, macOS/iOS, Android y Chrome) y se evitan las masculinas */
    var MUJER = /(female|mujer|femenin|paulina|m[oó]nica|sabina|dalia|helena|laura|elvira|paloma|luc[ií]a|marisol|esperanza|soledad|isabela|isabel|camila|valentina|francisca|catalina|ximena|carmen|ana\b|mar[ií]a|google espa[nñ]ol)/i;
    var HOMBRE = /(male\b|hombre|masculin|jorge|pablo|ra[uú]l|diego|juan|carlos|[aá]lvaro|enrique|gerardo|jos[eé]|alonso|andr[eé]s|tom[aá]s|miguel)/i;
    function esVozDeMujer(x) { return MUJER.test(x.name) && !HOMBRE.test(x.name); }
    function vozDeMujer() {
      var voces = [];
      try { voces = window.speechSynthesis.getVoices() || []; } catch (e) {}
      var es = voces.filter(function (x) { return /^es/i.test(x.lang); });
      var mx = es.filter(function (x) { return /^es(-|_)(MX|US|419)/i.test(x.lang); });
      return mx.filter(esVozDeMujer)[0] || es.filter(esVozDeMujer)[0] ||
             mx.filter(function (x) { return !HOMBRE.test(x.name); })[0] ||
             es.filter(function (x) { return !HOMBRE.test(x.name); })[0] || null;
    }
    /* algunos navegadores cargan la lista de voces tarde */
    try { if ('speechSynthesis' in window) { window.speechSynthesis.getVoices(); window.speechSynthesis.addEventListener('voiceschanged', function () {}); } } catch (e) {}

    function callarVoz() { try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (e) {} }

    /* ====================================================================
       2. ESTILOS
       ==================================================================== */
    function inyectarEstilos() {
      if (document.getElementById('mona-estilos')) return;
      var st = document.createElement('style');
      st.id = 'mona-estilos';
      st.textContent = `
:root, html[data-mode="antiguo"] {
  --mo-acento: #d4a23c; --mo-acento-2: #a9762f; --mo-brillo: #f6d78a;
  --mo-suave: rgba(212,162,60,.16); --mo-borde: rgba(212,162,60,.32);
  --mo-panel: rgba(24,17,11,.94); --mo-panel-2: rgba(40,29,18,.88); --mo-linea: rgba(255,236,200,.09);
  --mo-texto: #fbf5ea; --mo-texto-2: #c9b693; --mo-texto-3: #8f7d60;
  --mo-sobre-acento: #1b1208; --mo-ok: #7fc97a;
  --mo-ala-1: #e8892a; --mo-ala-2: #c96a14; --mo-ala-borde: #3a2410;
  --mo-fuente: 'Inter', system-ui, -apple-system, 'Segoe UI', sans-serif;
}
html[data-mode="digital"] {
  --mo-acento: #38e6d4; --mo-acento-2: #0fa595; --mo-brillo: #9ff7ee;
  --mo-suave: rgba(56,230,212,.14); --mo-borde: rgba(56,230,212,.30);
  --mo-panel: rgba(8,14,28,.95); --mo-panel-2: rgba(16,26,46,.9); --mo-linea: rgba(200,240,255,.08);
  --mo-texto: #eaf3fa; --mo-texto-2: #a9bdd2; --mo-texto-3: #6f86a0;
  --mo-sobre-acento: #04121a; --mo-ok: #5ee6a0;
  --mo-ala-1: #38e6d4; --mo-ala-2: #1aa9c9; --mo-ala-borde: #062a33;
}
/* ---------- MAR SEGÚN LA EDAD ---------- */
.mona.mona--e-mayor { font-size: 15.5px; line-height: 1.6; }
.mona.mona--e-mayor .mona-msj { font-size: 15.5px; }
.mona.mona--e-mayor .mona-msj__acciones button, .mona.mona--e-mayor .mona-sug button { font-size: 14px; padding: 9px 14px; min-height: 40px; }
.mona.mona--e-mayor .mona-form input { height: 46px; font-size: 15.5px; }
.mona.mona--e-mayor .mona-form button { width: 46px; height: 46px; }
.mona-orb.mona-orb--grande { transform: scale(1.18); }
.mona.mona--e-nino .mona-msj--mona { border-radius: 18px; }
.mona.mona--e-nino .mona-sug button { border-radius: 999px; }

/* ---------- MAR MÁS COMPLETA ---------- */
.mona-mic { background: transparent !important; color: var(--mo-acento) !important; border: 1px solid var(--mo-borde) !important; }
.mona-mic.es-oyendo { background: #c0392b !important; color: #fff !important; border-color: transparent !important; animation: mona-oye 1.1s ease-in-out infinite; }
@keyframes mona-oye { 50% { box-shadow: 0 0 0 6px rgba(192,57,43,.25); } }
.mona__ib--leer[aria-pressed="true"] { color: var(--mo-acento); background: var(--mo-suave); }
.mona-msj--antes { opacity: .72; }
.mona-sep { display: flex; align-items: center; gap: 10px; margin: 10px 0; font: 600 10.5px/1 var(--mo-fuente); letter-spacing: .14em; text-transform: uppercase; color: var(--mo-texto-3); }
.mona-sep::before, .mona-sep::after { content: ""; flex: 1; height: 1px; background: var(--mo-borde); }
.mona-msj kbd { font: 600 11px ui-monospace, monospace; padding: 1px 5px; border-radius: 4px; border: 1px solid var(--mo-borde); }
@media (prefers-reduced-motion: reduce) { .mona-mic.es-oyendo { animation: none; } }

/* ---------- MAR EN EL SITIO (portada y Salas) ---------- */
html.mar-sitio .mona__segs, html.mar-sitio .mona__tabs, html.mar-sitio .mona__pie, html.mar-sitio .mona__ib[data-a="probar"] { display: none !important; }
html.mar-sitio .mona-orb { right: 94px; bottom: 26px; z-index: 950; }
html.mar-sitio.a11y-boton-izq .mona-orb { right: 22px; }
html.mar-sitio .mona { right: 22px; bottom: 96px; z-index: 2147483000; width: min(400px, calc(100vw - 44px)); max-height: min(600px, calc(100vh - 120px)); max-height: min(600px, calc(100dvh - 120px)); }
html.mar-sitio .mona-sug { max-height: 92px; overflow-y: auto; }
/* el panel es un <section> y su cabecera un <header>: que no les lleguen los estilos de la página */
html.mar-sitio .mona { padding: 0; margin: 0; min-height: 0; height: auto; }
html.mar-sitio .mona > header, html.mar-sitio .mona > footer, html.mar-sitio .mona > form { position: static; top: auto; margin: 0; min-height: 0; box-shadow: none; }
html.mar-sitio .mona__cuerpo { min-height: 160px; }
/* mientras están las preguntas de bienvenida, el tren o la intro, Mar no se asoma */
html.mar-sitio:has(.fb:not([hidden])) .mona-orb, html.mar-sitio:has(.tr-capa.es-visible) .mona-orb,
html.mar-sitio:has(.pp-intro-capa) .mona-orb, html.mar-sitio:has(.cookies:not([hidden])) .mona-orb { display: none !important; }
@media (max-width: 640px) {
  html.mar-sitio .mona-orb { right: 86px; bottom: 22px; width: 46px; height: 46px; }
  html.mar-sitio .mona { left: 8px; right: 8px; bottom: calc(env(safe-area-inset-bottom) + 8px); width: auto; max-height: 78vh; max-height: 78dvh; }
  /* con la barra de abajo del celular (Inicio, Territorio, Buscar, Salas): Mar va encima de ella */
  html.mar-sitio:has(.pp-barra) .mona-orb { right: 14px; bottom: calc(env(safe-area-inset-bottom) + 84px); }
  html.mar-sitio:has(.pp-barra) .mona { bottom: calc(env(safe-area-inset-bottom) + 76px); max-height: calc(100dvh - 150px); }
}
html.a11y-contraste-alto .mona, html.a11y-contraste-alto .mona-pill { --mo-panel: #000; --mo-panel-2: #111; --mo-texto-2: #fff; --mo-borde: var(--mo-acento); }

/* Nada del tutorial mientras la portada está abierta */
html.mm-en-portada .mona, html.mm-en-portada .mona-pill, html.mm-en-portada .mona-orb, html.mm-en-portada .mona-spot,
html:has(.mm-portada.is-visible) .mona, html:has(.mm-portada.is-visible) .mona-pill,
html:has(.mm-portada.is-visible) .mona-orb, html:has(.mm-portada.is-visible) .mona-spot { display: none !important; }

@keyframes mona-entrar { from { opacity: 0; transform: translateY(14px) scale(.98); } to { opacity: 1; transform: none; } }
@keyframes mona-aleteo { 0%,100% { transform: scaleX(1); } 50% { transform: scaleX(.55); } }
@keyframes mona-flotar { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
@keyframes mona-latido { 0%,100% { scale: 1; } 50% { scale: 1.07; } }   /* antes animaba box-shadow (repinta cada cuadro encima del 3D); scale va en la tarjeta de video */
@keyframes mona-punto { 0%,80%,100% { opacity: .25; transform: translateY(0); } 40% { opacity: 1; transform: translateY(-3px); } }
@keyframes mona-spot { 0%,100% { box-shadow: 0 0 0 3px var(--mo-acento), 0 0 26px 2px var(--mo-borde); } 50% { box-shadow: 0 0 0 3px var(--mo-brillo), 0 0 40px 6px var(--mo-borde); } }
@keyframes mona-pisada { 0% { opacity: 0; } 12% { opacity: 1; } 55% { opacity: .9; } 100% { opacity: 0; } }
@keyframes mona-rumbo { 0%,100% { transform: rotate(-28deg); } 50% { transform: rotate(22deg); } }
@keyframes mona-sube { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-5px); } }
@keyframes mona-llenar { from { transform: scaleX(.08); } to { transform: scaleX(1); } }
@keyframes mona-mira { 0%,10% { transform: translate(-70px, 26px); } 55%,100% { transform: translate(0, 0); } }
@keyframes mona-marco { 0%,50% { stroke: var(--mo-texto-3); } 60%,100% { stroke: var(--mo-acento); } }
@keyframes mona-aviso { 0%,55% { opacity: 0; transform: translateY(6px); } 65%,100% { opacity: 1; transform: none; } }
@keyframes mona-tecla { 0%,100% { transform: none; } 50% { transform: translateY(2px); } }
@keyframes mona-hoja-i { 0%,30% { transform: rotateY(0); } 70%,100% { transform: rotateY(-70deg); } }
@keyframes mona-hoja-d { 0%,30% { transform: rotateY(0); } 70%,100% { transform: rotateY(70deg); } }
@keyframes mona-luz { 0%,30% { opacity: 0; } 70%,100% { opacity: 1; } }
@keyframes mona-orb-entra {
  0% { opacity: 0; transform: translateY(46px) scale(.15) rotate(-35deg); filter: blur(6px); }
  50% { opacity: 1; transform: translateY(-10px) scale(1.2) rotate(8deg); filter: blur(0); }
  72% { transform: translateY(3px) scale(.93) rotate(-3deg); }
  88% { transform: translateY(-2px) scale(1.04) rotate(1deg); }
  100% { opacity: 1; transform: none; filter: none; }
}
@keyframes mona-orb-onda { 0% { opacity: .8; transform: scale(1); } 100% { opacity: 0; transform: scale(2.7); } }
@keyframes mona-orb-destello {
  0% { box-shadow: 0 0 0 0 var(--mo-brillo), 0 10px 26px rgba(0,0,0,.5); }
  35% { box-shadow: 0 0 0 5px var(--mo-borde), 0 0 36px 10px var(--mo-acento), 0 10px 26px rgba(0,0,0,.5); }
  100% { box-shadow: 0 0 0 0 transparent, 0 10px 26px rgba(0,0,0,.5); }
}
@keyframes mona-orb-vuela {
  0% { transform: translate(-22px, 18px) rotate(-40deg) scale(.5); opacity: 0; }
  60% { transform: translate(5px, -6px) rotate(12deg) scale(1.12); opacity: 1; }
  100% { transform: none; opacity: 1; }
}
@keyframes mona-orb-tip {
  0% { opacity: 0; transform: translateY(-50%) translateX(14px) scale(.9); }
  10%, 82% { opacity: 1; transform: translateY(-50%) translateX(0) scale(1); }
  100% { opacity: 0; transform: translateY(-50%) translateX(8px) scale(.96); }
}
@keyframes mona-panel-abre {
  0% { opacity: 0; transform: translateY(26px) scale(.18); }
  55% { opacity: 1; transform: translateY(-6px) scale(1.035); }
  78% { transform: translateY(2px) scale(.99); }
  100% { opacity: 1; transform: none; }
}
@keyframes mona-brillo-barrido { 0% { transform: translateX(-130%); opacity: 0; } 15% { opacity: 1; } 100% { transform: translateX(130%); opacity: 0; } }
@keyframes mona-baja-in { from { opacity: 0; transform: translateY(-12px); } to { opacity: 1; transform: none; } }
@keyframes mona-sube-in { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
@keyframes mona-pop-in { 0% { opacity: 0; transform: scale(.3) rotate(-25deg); } 60% { opacity: 1; transform: scale(1.18) rotate(6deg); } 100% { opacity: 1; transform: none; } }
@keyframes mona-seg-in { from { opacity: 0; transform: scaleX(0); } to { opacity: 1; transform: none; } }
@keyframes mona-pill-entra {
  0% { opacity: 0; transform: translateY(30px) scale(.6); }
  60% { opacity: 1; transform: translateY(-5px) scale(1.04); }
  100% { opacity: 1; transform: none; }
}
@keyframes mona-eti-pop {
  0% { opacity: 0; transform: translateX(-50%) translateY(8px) scale(.8); }
  65% { opacity: 1; transform: translateX(-50%) translateY(-2px) scale(1.06); }
  100% { opacity: 1; transform: translateX(-50%) scale(1); }
}
@keyframes mona-sello { 0% { opacity: 0; transform: scale(.2) rotate(-40deg); } 60% { opacity: 1; transform: scale(1.18) rotate(8deg); } 100% { opacity: 1; transform: none; } }
@keyframes mona-sello-onda { 0% { opacity: .7; transform: scale(1); } 100% { opacity: 0; transform: scale(2); } }
@keyframes mona-aura { 0% { opacity: 0; } 25% { opacity: 1; } 100% { opacity: .4; } }
@keyframes mona-panel-cierra { 0% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(22px) scale(.14) rotate(4deg); } }
@keyframes mona-chispa { 0% { opacity: 0; transform: translate(0,0) scale(.2) rotate(0); } 18% { opacity: 1; transform: translate(calc(var(--dx) * .35), calc(var(--dy) * .35)) scale(1.1) rotate(calc(var(--r) * .3)); } 100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(.3) rotate(var(--r)); } }
@keyframes mona-confeti { 0% { opacity: 1; transform: translate(0,0) rotate(0); } 55% { opacity: 1; transform: translate(var(--dx), var(--dy)) rotate(var(--r)); } 100% { opacity: 0; transform: translate(calc(var(--dx) * 1.15), calc(var(--dy) + 150px)) rotate(calc(var(--r) * 1.8)); } }
@keyframes mona-paso-sig { from { opacity: 0; transform: translateX(38px); } to { opacity: 1; transform: none; } }
@keyframes mona-paso-ant { from { opacity: 0; transform: translateX(-38px); } to { opacity: 1; transform: none; } }
@keyframes mona-sale-sig { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateX(-44px); } }
@keyframes mona-sale-ant { from { opacity: 1; transform: none; } to { opacity: 0; transform: translateX(44px); } }
@keyframes mona-avatar-vuelo { 0% { transform: none; } 30% { transform: translate(5px,-9px) rotate(18deg) scale(1.22); } 60% { transform: translate(-3px,-3px) rotate(-12deg) scale(1.1); } 100% { transform: none; } }
@keyframes mona-seg-ping { 0% { opacity: .9; transform: scale(1); } 100% { opacity: 0; transform: scale(1.6, 3.4); } }
@keyframes mona-titulo-brillo { from { background-position: 100% 0; } to { background-position: 0% 0; } }
@keyframes mona-mision-ok { 0% { transform: scale(1); box-shadow: 0 0 0 0 var(--mo-ok); } 30% { transform: scale(1.04); box-shadow: 0 0 0 6px transparent, 0 0 30px 4px var(--mo-ok); } 100% { transform: none; box-shadow: 0 0 0 0 transparent; } }
@keyframes mona-orb-salto { 0%, 90%, 100% { transform: none; } 93% { transform: translateY(-14px) scale(1.1) rotate(-6deg); } 96% { transform: translateY(0) scale(.96); } 98% { transform: translateY(-5px) scale(1.03) rotate(3deg); } }
@keyframes mona-orb-llama { 0%, 90% { opacity: 0; transform: scale(1); } 92% { opacity: .8; } 100% { opacity: 0; transform: scale(2.8); } }
@keyframes mona-check { from { transform: scale(.4); opacity: 0; } to { transform: none; opacity: 1; } }

.mona *, .mona-pill *, .mona-orb * { box-sizing: border-box; }

/* ---------- Panel principal ---------- */
.mona {
  position: fixed; right: 212px; bottom: 20px; z-index: 2147483600;
  width: min(410px, calc(100vw - 236px)); max-height: min(640px, calc(100vh - 110px));
  display: none; flex-direction: column; overflow: hidden;
  background: var(--mo-panel); color: var(--mo-texto); font-family: var(--mo-fuente);
  border: 1px solid var(--mo-borde); border-radius: 20px;
  box-shadow: 0 24px 60px rgba(0,0,0,.6), 0 0 0 1px rgba(0,0,0,.4), inset 0 1px 0 var(--mo-linea);
  font-size: 13.5px; line-height: 1.5;
}
.mona.is-visible { display: flex; transform-origin: calc(100% - 25px) calc(100% - 25px);
  animation: mona-panel-abre .7s cubic-bezier(.2,.9,.25,1) both; }
html.mm-mapa-oculto .mona { right: 20px; }
@media (max-width: 900px), (max-height: 560px) {
  .mona { right: 166px; width: min(400px, calc(100vw - 186px)); }
}
@media (max-width: 640px) {
  .mona, html.mm-mapa-oculto .mona { left: 8px; right: 8px; bottom: 8px; width: auto; max-height: 72vh; border-radius: 18px; }
}

.mona__cab { display: flex; align-items: center; gap: 11px; padding: 13px 14px 10px; }
.mona__avatar {
  position: relative; width: 42px; height: 42px; flex: none; border-radius: 13px;
  display: grid; place-items: center;
  background: radial-gradient(circle at 50% 40%, var(--mo-suave), transparent 70%), var(--mo-panel-2);
  border: 1px solid var(--mo-borde);
}
.mona__avatar svg { width: 32px; height: 32px; animation: mona-flotar 3s ease-in-out infinite; }
.mona__avatar::after {
  content: ""; position: absolute; right: -2px; bottom: -2px; width: 11px; height: 11px; border-radius: 50%;
  background: var(--mo-ok); border: 2px solid var(--mo-panel);
}
.mona__quien { flex: 1; min-width: 0; }
.mona__nombre { display: flex; align-items: center; gap: 7px; font-weight: 800; font-size: 14.5px; letter-spacing: .01em; }
.mona__tag { font-size: 9.5px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--mo-acento);
  background: var(--mo-suave); border: 1px solid var(--mo-borde); border-radius: 999px; padding: 1px 7px; }
.mona__estado { font-size: 11.5px; color: var(--mo-texto-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mona__iconos { display: flex; gap: 4px; }
.mona__ib {
  width: 30px; height: 30px; display: grid; place-items: center; border-radius: 9px; cursor: pointer;
  background: transparent; border: 1px solid transparent; color: var(--mo-texto-2); transition: .15s;
}
.mona__ib:hover, .mona__ib:focus-visible { background: var(--mo-suave); border-color: var(--mo-borde); color: var(--mo-texto); outline: none; }
.mona__ib svg { width: 16px; height: 16px; }

/* Segmentos de avance (clic = ir a la lección) */
.mona__segs { display: flex; gap: 3px; padding: 0 14px 10px; }
.mona__seg { flex: 1; height: 5px; border-radius: 3px; border: 0; padding: 0; cursor: pointer; background: var(--mo-linea); transition: .2s; }
.mona__seg.is-visto { background: color-mix(in srgb, var(--mo-acento) 45%, transparent); }
.mona__seg.is-actual { background: var(--mo-acento); box-shadow: 0 0 8px var(--mo-borde); }
.mona__seg:hover { transform: scaleY(1.6); }

/* Pestañas */
.mona__tabs { display: flex; gap: 4px; margin: 0 14px; padding: 3px; border-radius: 11px; background: var(--mo-panel-2); border: 1px solid var(--mo-linea); }
.mona__tab { flex: 1; border: 0; background: transparent; color: var(--mo-texto-2); font: 700 12px/1 var(--mo-fuente);
  padding: 8px 6px; border-radius: 8px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; gap: 6px; transition: .15s; }
.mona__tab svg { width: 14px; height: 14px; }
.mona__tab[aria-selected="true"] { background: var(--mo-acento); color: var(--mo-sobre-acento); }
.mona__tab:not([aria-selected="true"]):hover { color: var(--mo-texto); }

.mona__cuerpo { flex: 1; min-height: 0; overflow-y: auto; padding: 12px 14px 4px; scrollbar-width: thin; scrollbar-color: var(--mo-borde) transparent; overscroll-behavior: contain; }
.mona__vista[hidden] { display: none !important; }

/* Lección */
.mona__meta { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; font-size: 10.5px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--mo-acento); }
.mona__meta span + span { color: var(--mo-texto-3); }
.mona__titulo { margin: 0 0 10px; font-size: 18px; line-height: 1.25; font-weight: 800; letter-spacing: -.01em; }
.mona__ilus { position: relative; border-radius: 14px; overflow: hidden; margin-bottom: 11px;
  background: radial-gradient(120% 90% at 50% 0%, var(--mo-suave), transparent 70%), var(--mo-panel-2);
  border: 1px solid var(--mo-linea); min-height: 118px; display: grid; place-items: center; }
.mona__ilus svg { display: block; width: 100%; height: auto; max-height: 150px; }
.mona__burbuja { position: relative; background: var(--mo-panel-2); border: 1px solid var(--mo-linea); border-radius: 4px 14px 14px 14px; padding: 10px 12px; margin-bottom: 10px; cursor: pointer; }
.mona__burbuja p { margin: 0 0 7px; } .mona__burbuja p:last-child { margin-bottom: 0; }
.mona__burbuja strong { color: var(--mo-brillo); font-weight: 700; }
.mona__burbuja ul { margin: 4px 0 0; padding: 0; list-style: none; }
.mona__burbuja li { position: relative; padding-left: 15px; margin: 4px 0; }
.mona__burbuja li::before { content: ""; position: absolute; left: 2px; top: .62em; width: 5px; height: 5px; border-radius: 50%; background: var(--mo-acento); }
.mona__cursor { display: inline-block; width: 7px; height: 1em; margin-left: 2px; vertical-align: -2px; background: var(--mo-acento); animation: mona-punto 1s infinite; }
.mona kbd, .mona-pill kbd {
  display: inline-flex; align-items: center; justify-content: center; min-width: 21px; height: 21px; padding: 0 5px; margin: 0 1px;
  font: 800 11px/1 ui-monospace, 'SF Mono', Menlo, monospace; color: var(--mo-texto);
  background: linear-gradient(var(--mo-panel-2), var(--mo-panel)); border: 1px solid var(--mo-borde); border-bottom-width: 2px; border-radius: 5px; vertical-align: 1px;
}

/* Misión */
.mona__mision { display: flex; gap: 10px; align-items: flex-start; padding: 10px 12px; margin-bottom: 10px; border-radius: 12px;
  border: 1px dashed var(--mo-borde); background: color-mix(in srgb, var(--mo-acento) 6%, transparent); }
.mona__mision-ico { flex: none; width: 26px; height: 26px; border-radius: 8px; display: grid; place-items: center; background: var(--mo-suave); color: var(--mo-acento); }
.mona__mision-ico svg { width: 15px; height: 15px; }
.mona__mision b { display: block; font-size: 10.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--mo-acento); }
.mona__mision span { font-size: 13px; }
.mona__mision.is-hecha { border-style: solid; border-color: color-mix(in srgb, var(--mo-ok) 55%, transparent); background: color-mix(in srgb, var(--mo-ok) 9%, transparent); }
.mona__mision.is-hecha .mona__mision-ico { background: var(--mo-ok); color: #06210d; animation: mona-check .35s ease; }
.mona__mision.is-hecha b { color: var(--mo-ok); }

/* Teclas interactivas */
.mona-teclas { display: grid; gap: 10px; padding: 14px; width: 100%; }
.mona-teclas__fila { display: flex; align-items: center; justify-content: center; gap: 14px; flex-wrap: wrap; }
.mona-wasd { display: grid; grid-template-columns: repeat(3, 34px); grid-template-rows: 34px 34px; gap: 4px; }
.mona-wasd .k-w { grid-column: 2; } .mona-wasd .k-a { grid-column: 1; grid-row: 2; } .mona-wasd .k-s { grid-column: 2; grid-row: 2; } .mona-wasd .k-d { grid-column: 3; grid-row: 2; }
.mona-k { display: grid; place-items: center; min-width: 34px; height: 34px; padding: 0 8px; border-radius: 8px;
  font: 800 12px/1 ui-monospace, Menlo, monospace; color: var(--mo-texto);
  background: linear-gradient(color-mix(in srgb, var(--mo-panel-2) 70%, #fff 8%), var(--mo-panel));
  border: 1px solid var(--mo-borde); border-bottom-width: 3px; transition: transform .08s, background .15s, color .15s; }
.mona-k.is-pulsada { transform: translateY(2px); border-bottom-width: 1px; background: var(--mo-acento); color: var(--mo-sobre-acento); box-shadow: 0 0 14px var(--mo-borde); }
.mona-k.is-hecha { border-color: var(--mo-ok); color: var(--mo-ok); }
.mona-k.is-hecha.is-pulsada { color: var(--mo-sobre-acento); }
.mona-k-desc { font-size: 11.5px; color: var(--mo-texto-2); text-align: center; margin-top: 5px; }
.mona-raton { width: 30px; height: 44px; border-radius: 15px; border: 2px solid var(--mo-borde); position: relative; margin: 0 auto; }
.mona-raton::before { content: ""; position: absolute; left: 50%; top: 7px; width: 3px; height: 8px; margin-left: -1.5px; border-radius: 2px; background: var(--mo-acento); animation: mona-sube 1.4s infinite; }

/* Mosaico de funciones */
.mona-mosaico { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; padding: 12px; width: 100%; }
.mona-mosaico div { display: grid; justify-items: center; gap: 3px; padding: 8px 2px 7px; border-radius: 10px; background: var(--mo-panel); border: 1px solid var(--mo-linea); font-size: 10.5px; color: var(--mo-texto-2); text-align: center; }
.mona-mosaico svg { width: 18px; height: 18px; color: var(--mo-acento); }
.mona-mosaico kbd { transform: scale(.85); }

/* Puerta */
.mona-puerta { position: relative; width: 120px; height: 104px; margin: 12px auto; perspective: 300px; }
.mona-puerta__luz { position: absolute; inset: 0; border-radius: 60px 60px 4px 4px; background: radial-gradient(circle at 50% 70%, #fff7d6, var(--mo-acento) 45%, transparent 75%); animation: mona-luz 4s ease-in-out infinite alternate; }
.mona-puerta__hoja { position: absolute; top: 0; bottom: 0; width: 50%; background: linear-gradient(90deg, #5b3a1c, #7a5129); border: 2px solid #3b2410; }
html[data-mode="digital"] .mona-puerta__hoja { background: linear-gradient(90deg, #0e2238, #173a5c); border-color: var(--mo-acento); }
.mona-puerta__hoja.i { left: 0; border-radius: 60px 0 0 4px; transform-origin: left center; animation: mona-hoja-i 4s ease-in-out infinite alternate; }
.mona-puerta__hoja.d { right: 0; border-radius: 0 60px 4px 0; transform-origin: right center; animation: mona-hoja-d 4s ease-in-out infinite alternate; }

/* Pie de navegación */
.mona__pie { display: flex; align-items: center; gap: 8px; padding: 10px 14px 13px; border-top: 1px solid var(--mo-linea); }
.mona__pie[hidden] { display: none; }
.mona__esp { flex: 1; }
.mona-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 34px; padding: 0 13px; border-radius: 10px;
  font: 700 12.5px/1 var(--mo-fuente); cursor: pointer; transition: .15s; white-space: nowrap; border: 1px solid var(--mo-borde); background: transparent; color: var(--mo-texto); }
.mona-btn svg { width: 14px; height: 14px; }
.mona-btn:hover, .mona-btn:focus-visible { background: var(--mo-suave); outline: none; }
.mona-btn--pri { background: linear-gradient(135deg, var(--mo-brillo), var(--mo-acento)); color: var(--mo-sobre-acento); border-color: transparent; box-shadow: 0 6px 16px -6px var(--mo-acento); }
.mona-btn--pri:hover, .mona-btn--pri:focus-visible { filter: brightness(1.08); background: linear-gradient(135deg, var(--mo-brillo), var(--mo-acento)); }
.mona-btn--icono { width: 34px; padding: 0; }
.mona-btn:disabled { opacity: .35; pointer-events: none; }
@media (max-width: 420px) { .mona-btn .mona-txt-opc { display: none; } }

/* Chat */
.mona-chat { display: flex; flex-direction: column; gap: 8px; padding-bottom: 6px; }
.mona-msj { max-width: 88%; padding: 9px 12px; border-radius: 14px; animation: mona-entrar .22s ease; }
.mona-msj p { margin: 0 0 6px; } .mona-msj p:last-child { margin: 0; }
.mona-msj strong { color: var(--mo-brillo); }
.mona-msj--mona { align-self: flex-start; background: var(--mo-panel-2); border: 1px solid var(--mo-linea); border-top-left-radius: 4px; }
.mona-msj--yo { align-self: flex-end; background: var(--mo-acento); color: var(--mo-sobre-acento); border-top-right-radius: 4px; font-weight: 600; }
.mona-msj__acciones { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.mona-msj__acciones button { font: 700 11.5px/1 var(--mo-fuente); padding: 6px 10px; border-radius: 999px; cursor: pointer; border: 1px solid var(--mo-borde); background: transparent; color: var(--mo-acento); }
.mona-msj__acciones button:hover { background: var(--mo-suave); }
.mona-escribe { align-self: flex-start; display: inline-flex; gap: 4px; padding: 11px 13px; border-radius: 14px 14px 14px 4px; background: var(--mo-panel-2); border: 1px solid var(--mo-linea); }
.mona-escribe i { width: 6px; height: 6px; border-radius: 50%; background: var(--mo-acento); animation: mona-punto 1.1s infinite; }
.mona-escribe i:nth-child(2) { animation-delay: .15s; } .mona-escribe i:nth-child(3) { animation-delay: .3s; }
.mona-sug { display: flex; flex: 0 0 auto; gap: 6px; overflow-x: auto; overflow-y: hidden; padding: 8px 14px 0; scrollbar-width: none; min-height: 0; }
.mona-sug::-webkit-scrollbar { display: none; }
.mona-sug button { flex: none; font: 600 11.5px/1 var(--mo-fuente); padding: 7px 11px; border-radius: 999px; cursor: pointer; border: 1px solid var(--mo-borde); background: var(--mo-panel-2); color: var(--mo-texto); }
.mona-sug button:hover { border-color: var(--mo-acento); color: var(--mo-acento); }
.mona-form { display: flex; flex: 0 0 auto; gap: 8px; padding: 10px 14px 13px; }
.mona__cab, .mona__segs, .mona__tabs, .mona__pie { flex: 0 0 auto; }
.mona-form[hidden], .mona-sug[hidden] { display: none; }
.mona-form input { flex: 1; min-width: 0; height: 38px; padding: 0 13px; border-radius: 12px; font: 500 13px var(--mo-fuente);
  color: var(--mo-texto); background: var(--mo-panel-2); border: 1px solid var(--mo-borde); outline: none; }
.mona-form input:focus { border-color: var(--mo-acento); box-shadow: 0 0 0 3px var(--mo-suave); }
.mona-form input::placeholder { color: var(--mo-texto-3); }
.mona-form button { width: 38px; height: 38px; flex: none; border-radius: 12px; border: 0; cursor: pointer; display: grid; place-items: center;
  background: var(--mo-acento); color: var(--mo-sobre-acento); }
.mona-form button svg { width: 16px; height: 16px; }

/* Final */
.mona-final { text-align: center; padding: 6px 2px 4px; }
.mona-final__sello { width: 74px; height: 74px; margin: 2px auto 10px; border-radius: 50%; display: grid; place-items: center; background: radial-gradient(circle, var(--mo-suave), transparent 70%); border: 2px solid var(--mo-acento); }
.mona-final__sello svg { width: 40px; height: 40px; color: var(--mo-acento); }
.mona-final h3 { margin: 0 0 4px; font-size: 19px; }
.mona-final p { margin: 0 0 12px; color: var(--mo-texto-2); }
.mona-final__stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 6px; margin-bottom: 12px; }
.mona-final__stats div { padding: 9px 4px; border-radius: 10px; background: var(--mo-panel-2); border: 1px solid var(--mo-linea); }
.mona-final__stats b { display: block; font-size: 18px; color: var(--mo-acento); }
.mona-final__stats small { font-size: 10.5px; color: var(--mo-texto-2); }

/* ---------- Invitación ---------- */
.mona--invita .mona__cuerpo { padding-top: 4px; }

/* ---------- Spotlight sobre la interfaz real ---------- */
.mona-spot { position: fixed; z-index: 2147483400; pointer-events: none; border-radius: 14px; display: none;
  animation: mona-spot 1.8s ease-in-out infinite; transition: left .3s, top .3s, width .3s, height .3s; }
.mona-spot.is-activo { display: block; }
.mona-spot__eti { position: absolute; left: 50%; top: calc(100% + 10px); transform: translateX(-50%); white-space: nowrap;
  font: 800 11.5px/1 var(--mo-fuente); padding: 7px 10px; border-radius: 8px; background: var(--mo-acento); color: var(--mo-sobre-acento); box-shadow: 0 6px 18px rgba(0,0,0,.45); }
.mona-spot.arriba .mona-spot__eti { top: auto; bottom: calc(100% + 10px); }

/* ---------- Píldora (modo probar) y botón flotante ---------- */
.mona-pill, .mona-orb { position: fixed; right: 212px; bottom: 20px; z-index: 2147483500; font-family: var(--mo-fuente); }
html.mm-mapa-oculto .mona-pill, html.mm-mapa-oculto .mona-orb { right: 20px; }
@media (max-width: 900px), (max-height: 560px) { .mona-pill, .mona-orb { right: 166px; } }
@media (max-width: 640px) { .mona-pill { left: 50%; right: auto; transform: translateX(-50%); bottom: 12px; max-width: calc(100vw - 24px); } }
.mona-pill { display: none; align-items: center; gap: 10px; padding: 7px 8px 7px 8px; border-radius: 999px; color: var(--mo-texto);
  background: var(--mo-panel); border: 1px solid var(--mo-borde); box-shadow: 0 12px 30px rgba(0,0,0,.55); }   /* sin desenfoque: el panel ya es 94 % opaco y el blur sobre el 3D se rehacía en cada cuadro */
.mona-pill.is-visible { display: flex; animation: mona-entrar .3s ease; }
.mona-pill__ava { width: 30px; height: 30px; flex: none; border-radius: 50%; display: grid; place-items: center; background: var(--mo-suave); }
.mona-pill__ava svg { width: 22px; height: 22px; }
.mona-pill__txt { min-width: 0; font-size: 12.5px; line-height: 1.3; }
.mona-pill__txt b { display: block; font-size: 9.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--mo-acento); }
.mona-pill__txt span { display: block; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.mona-pill.is-hecha { border-color: var(--mo-ok); }
.mona-pill.is-hecha .mona-pill__txt b { color: var(--mo-ok); }
.mona-pill .mona-btn { height: 30px; border-radius: 999px; }
.mona-orb { display: none; width: 50px; height: 50px; border-radius: 50%; cursor: pointer; place-items: center;
  background: var(--mo-panel); border: 1px solid var(--mo-borde); box-shadow: 0 10px 26px rgba(0,0,0,.5); animation: mona-latido 2.8s infinite; }
.mona-orb.is-visible { display: grid; }
.mona-orb.is-visible {
  animation: mona-orb-entra .95s cubic-bezier(.2,.9,.3,1) both, mona-orb-destello 1.5s .55s ease-out backwards, mona-latido 2.8s 2.1s infinite;
}
.mona-orb::before, .mona-orb::after { content: ""; position: absolute; inset: 0; border-radius: 50%; pointer-events: none; opacity: 0;
  border: 2px solid var(--mo-acento); }
.mona-orb.is-visible::before { animation: mona-orb-onda 1.5s .5s cubic-bezier(.2,.6,.3,1) 2 both; }
.mona-orb.is-visible::after { animation: mona-orb-onda 1.5s .95s cubic-bezier(.2,.6,.3,1) 2 both; border-color: var(--mo-brillo); }
.mona-orb.is-visible svg { animation: mona-orb-vuela 1s .15s cubic-bezier(.2,.9,.3,1) backwards, mona-flotar 3s 1.15s ease-in-out infinite; }
.mona-orb.is-visible .mona-orb__tip { animation: mona-orb-tip 5s 1.4s ease both; }
.mona-orb svg { width: 32px; height: 32px; animation: mona-flotar 3s ease-in-out infinite; }
.mona-orb:hover { border-color: var(--mo-acento); }
.mona-orb__tip { position: absolute; right: calc(100% + 10px); top: 50%; transform: translateY(-50%); white-space: nowrap; pointer-events: none;
  font: 700 12px/1 var(--mo-fuente); padding: 8px 10px; border-radius: 9px; color: var(--mo-texto); background: var(--mo-panel); border: 1px solid var(--mo-borde); opacity: 0; transition: .2s; }
.mona-orb:hover .mona-orb__tip, .mona-orb:focus-visible .mona-orb__tip { opacity: 1; }
body.mona-abierta .mona-orb, html.mm-ind-abierto .mona-orb { display: none !important; }

/* ---------- Teléfonos y tabletas (vertical y horizontal) ----------
   La mariposa va abajo a la DERECHA, con el mismo tamaño y la misma altura que el botón de
   accesibilidad (abajo a la izquierda: 48 px, a 12 px de la orilla), debajo de «Ver obra». */
html.mm-tactil .mona-orb {
  left: auto; right: calc(env(safe-area-inset-right) + 12px); bottom: calc(env(safe-area-inset-bottom) + 12px);
  width: 48px; height: 48px; transform: none;
}
html.mm-tactil .mona-orb svg { width: 30px; height: 30px; }
html.mm-tactil .mona-orb__tip { display: none; }
/* La píldora de misión: entre el botón de accesibilidad y la orilla derecha */
html.mm-tactil .mona-pill {
  left: calc(env(safe-area-inset-left) + 70px); right: calc(env(safe-area-inset-right) + 12px); transform: none;
  bottom: calc(env(safe-area-inset-bottom) + 12px); max-width: none; min-height: 48px;
}
/* Horizontal: «Ver obra» sube un poco para dejar la mariposa debajo; la píldora va a la derecha
   (el joystick ocupa la esquina izquierda) y el panel de Mar es una columna a la derecha */
@media (orientation: landscape) and (max-height: 520px) {
  html.mm-tactil .mt-ver { bottom: calc(env(safe-area-inset-bottom) + 72px) !important; }
  html.mm-tactil .mona-pill { left: auto; right: calc(env(safe-area-inset-right) + 12px); max-width: min(380px, 50vw); }
  html.mm-tactil .mona, html.mm-tactil.mm-mapa-oculto .mona {
    left: auto; right: calc(env(safe-area-inset-right) + 10px);
    top: calc(env(safe-area-inset-top) + 8px); bottom: calc(env(safe-area-inset-bottom) + 8px);
    width: min(400px, 62vw); max-height: none;
  }
}
/* Vertical: el panel es una hoja inferior que deja libre la barra de arriba */
@media (orientation: portrait) and (max-width: 640px) {
  html.mm-tactil .mona { left: calc(env(safe-area-inset-left) + 8px); right: calc(env(safe-area-inset-right) + 8px);
    bottom: calc(env(safe-area-inset-bottom) + 8px); width: auto; max-height: 70vh; max-height: 70dvh; }
}

/* ---------- Lección de accesibilidad: pestañas del menú ---------- */
.mona-a11y { margin-bottom: 10px; }
.mona-a11y__tabs { display: flex; flex-wrap: wrap; gap: 5px; margin-bottom: 8px; }
.mona-a11y__tabs button { font: 700 11.5px/1 var(--mo-fuente); padding: 7px 10px; border-radius: 999px; cursor: pointer;
  border: 1px solid var(--mo-borde); background: var(--mo-panel-2); color: var(--mo-texto-2); transition: .15s; }
.mona-a11y__tabs button:hover { color: var(--mo-texto); border-color: var(--mo-acento); }
.mona-a11y__tabs button[aria-selected="true"] { background: var(--mo-acento); color: var(--mo-sobre-acento); border-color: transparent; }
.mona-a11y__det { border-radius: 12px; border: 1px solid var(--mo-linea); background: var(--mo-panel-2); padding: 10px; animation: mona-entrar .2s ease; }
.mona-a11y__desc { margin: 0 0 8px; font-size: 12.5px; color: var(--mo-texto-2); }
.mona-a11y__det ul { list-style: none; margin: 0 0 10px; padding: 0; display: grid; gap: 4px; }
.mona-a11y__det li button { width: 100%; display: grid; grid-template-columns: 1fr auto; align-items: center; column-gap: 8px; text-align: left; cursor: pointer;
  padding: 7px 9px; border-radius: 9px; border: 1px solid transparent; background: var(--mo-panel); color: var(--mo-texto); font: 500 12px/1.35 var(--mo-fuente); }
.mona-a11y__det li button:hover, .mona-a11y__det li button:focus-visible { border-color: var(--mo-borde); outline: none; }
.mona-a11y__det li b { font-size: 12.5px; }
.mona-a11y__det li small { grid-column: 1; color: var(--mo-texto-2); font-size: 11.5px; }
.mona-a11y__det li span { grid-row: 1 / span 2; grid-column: 2; color: var(--mo-acento); font-size: 16px; }
.mona-a11y__ir { width: 100%; }
.mona-msj__donde { display: inline-flex; align-items: center; gap: 5px; margin-top: 2px; font-size: 11.5px; font-weight: 700; color: var(--mo-acento); }

/* Ilustraciones */
.mona-ilu-pie { fill: var(--mo-acento); animation: mona-pisada 2.8s infinite both; }
.mona-ilu-flecha { transform-box: fill-box; transform-origin: center; animation: mona-rumbo 3s ease-in-out infinite; }
.mona-ilu-sube { animation: mona-sube 1.6s ease-in-out infinite; }
.mona-ilu-llenar { transform-box: fill-box; transform-origin: left center; animation: mona-llenar 3.5s ease-in-out infinite alternate; }
.mona-ilu-mira { animation: mona-mira 3.6s ease-in-out infinite alternate; }
.mona-ilu-marco { animation: mona-marco 3.6s ease-in-out infinite alternate; }
.mona-ilu-aviso { animation: mona-aviso 3.6s ease-in-out infinite alternate; }
.mona-ilu-ala { transform-box: fill-box; transform-origin: center; animation: mona-aleteo .32s ease-in-out infinite; }
.mona-ilu-texto { font: 700 10px var(--mo-fuente); fill: var(--mo-texto-2); }
.mona-ilu-texto-b { font: 800 10px var(--mo-fuente); fill: var(--mo-texto); }


/* ---------- Animaciones de entrada del tutorial ---------- */
.mona::before { content: ""; position: absolute; inset: 0; z-index: 5; pointer-events: none; opacity: 0;
  background: linear-gradient(105deg, transparent 38%, rgba(255,255,255,.16) 50%, transparent 62%); }
.mona.is-visible::before { animation: mona-brillo-barrido 1.1s .4s ease-out 1 both; }
.mona.is-visible .mona__avatar { animation: mona-pop-in .7s .25s cubic-bezier(.2,.9,.3,1) backwards; }
.mona.is-visible .mona__quien { animation: mona-baja-in .5s .35s ease-out backwards; }
.mona.is-visible .mona__ib { animation: mona-pop-in .5s cubic-bezier(.2,.9,.3,1) backwards; }
.mona.is-visible .mona__ib:nth-child(1) { animation-delay: .4s; }
.mona.is-visible .mona__ib:nth-child(2) { animation-delay: .47s; }
.mona.is-visible .mona__ib:nth-child(3) { animation-delay: .54s; }
.mona.is-visible .mona__seg { transform-origin: left center; animation: mona-seg-in .4s ease-out backwards; }
.mona.is-visible .mona__seg:nth-child(1) { animation-delay: 0.54s; }
.mona.is-visible .mona__seg:nth-child(2) { animation-delay: 0.57s; }
.mona.is-visible .mona__seg:nth-child(3) { animation-delay: 0.60s; }
.mona.is-visible .mona__seg:nth-child(4) { animation-delay: 0.64s; }
.mona.is-visible .mona__seg:nth-child(5) { animation-delay: 0.68s; }
.mona.is-visible .mona__seg:nth-child(6) { animation-delay: 0.71s; }
.mona.is-visible .mona__seg:nth-child(7) { animation-delay: 0.74s; }
.mona.is-visible .mona__seg:nth-child(8) { animation-delay: 0.78s; }
.mona.is-visible .mona__seg:nth-child(9) { animation-delay: 0.82s; }
.mona.is-visible .mona__seg:nth-child(10) { animation-delay: 0.85s; }
.mona.is-visible .mona__seg:nth-child(11) { animation-delay: 0.89s; }
.mona.is-visible .mona__seg:nth-child(12) { animation-delay: 0.92s; }
.mona.is-visible .mona__seg:nth-child(13) { animation-delay: 0.96s; }
.mona.is-visible .mona__seg:nth-child(14) { animation-delay: 0.99s; }
.mona.is-visible .mona__seg:nth-child(15) { animation-delay: 1.02s; }
.mona.is-visible .mona__seg:nth-child(16) { animation-delay: 1.06s; }
.mona.is-visible .mona__seg:nth-child(17) { animation-delay: 1.10s; }
.mona.is-visible .mona__seg:nth-child(18) { animation-delay: 1.13s; }
.mona.is-visible .mona__seg:nth-child(19) { animation-delay: 1.17s; }
.mona.is-visible .mona__seg:nth-child(20) { animation-delay: 1.20s; }
.mona.is-visible .mona__seg:nth-child(21) { animation-delay: 1.24s; }
.mona.is-visible .mona__seg:nth-child(22) { animation-delay: 1.27s; }
.mona.is-visible .mona__seg:nth-child(23) { animation-delay: 1.31s; }
.mona.is-visible .mona__seg:nth-child(24) { animation-delay: 1.34s; }
.mona.is-visible .mona__tabs { animation: mona-sube-in .5s .45s ease-out backwards; }
.mona.is-visible .mona__cuerpo { animation: mona-sube-in .55s .55s ease-out backwards; }
.mona.is-visible .mona__pie { animation: mona-sube-in .5s .65s ease-out backwards; }
/* Contenido de cada lección: entra escalonado cada vez que cambia */
.mona__vista[data-v="recorrido"] > * { animation: mona-sube-in .5s cubic-bezier(.2,.9,.3,1) backwards; }
.mona__vista[data-v="recorrido"] > *:nth-child(1) { animation-delay: .06s; }
.mona__vista[data-v="recorrido"] > *:nth-child(2) { animation-delay: .12s; }
.mona__vista[data-v="recorrido"] > *:nth-child(3) { animation-delay: .18s; }
.mona__vista[data-v="recorrido"] > *:nth-child(4) { animation-delay: .24s; }
.mona__vista[data-v="recorrido"] > *:nth-child(5) { animation-delay: .30s; }
.mona__vista[data-v="recorrido"] > *:nth-child(n+6) { animation-delay: .36s; }
/* Cambio de pestaña, sugerencias y campo del chat */
.mona__vista:not([hidden]) { animation: mona-sube-in .35s ease-out; }
.mona-sug:not([hidden]) { animation: mona-sube-in .45s .05s ease-out backwards; }
.mona-sug:not([hidden]) button { animation: mona-pop-in .45s cubic-bezier(.2,.9,.3,1) backwards; }
.mona-sug:not([hidden]) button:nth-child(1) { animation-delay: .1s; }
.mona-sug:not([hidden]) button:nth-child(2) { animation-delay: .17s; }
.mona-sug:not([hidden]) button:nth-child(3) { animation-delay: .24s; }
.mona-sug:not([hidden]) button:nth-child(4) { animation-delay: .31s; }
.mona-sug:not([hidden]) button:nth-child(n+5) { animation-delay: .38s; }
.mona-form:not([hidden]) { animation: mona-sube-in .45s .12s ease-out backwards; }
/* Píldora del modo probar y etiqueta del foco */
.mona-pill.is-visible { animation: mona-pill-entra .6s cubic-bezier(.2,.9,.3,1) both; }
.mona-pill.is-visible .mona-pill__ava svg { animation: mona-pop-in .7s .2s cubic-bezier(.2,.9,.3,1) backwards; }
.mona-spot.is-activo .mona-spot__eti { animation: mona-eti-pop .5s .1s cubic-bezier(.2,.9,.3,1) backwards; }
/* Pantalla final */
.mona-final__sello { position: relative; animation: mona-sello .9s .1s cubic-bezier(.2,.9,.3,1) backwards; }
.mona-final__sello::after { content: ""; position: absolute; inset: -2px; border-radius: 50%; border: 2px solid var(--mo-acento); pointer-events: none;
  animation: mona-sello-onda 1.6s .7s ease-out 2 backwards; }
.mona-final h3, .mona-final p { animation: mona-sube-in .5s .5s ease-out backwards; }
.mona-final__stats div { animation: mona-pop-in .5s cubic-bezier(.2,.9,.3,1) backwards; }
.mona-final__stats div:nth-child(1) { animation-delay: .7s; }
.mona-final__stats div:nth-child(2) { animation-delay: .8s; }
.mona-final__stats div:nth-child(3) { animation-delay: .9s; }


/* ---------- Más magia: aura, pasos de lección, chispas, salida ---------- */
.mona.is-visible::after { content: ""; position: absolute; inset: 0; z-index: 6; border-radius: inherit; padding: 2px; pointer-events: none;
  background: conic-gradient(from 200deg, transparent 0 40%, var(--mo-acento) 72%, var(--mo-brillo) 88%, transparent 100%);
  -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
  animation: mona-aura 1.6s .1s ease-out both; }
.mona.is-saliendo:not(.is-visible) { display: flex; pointer-events: none; transform-origin: calc(100% - 25px) calc(100% - 25px);
  animation: mona-panel-cierra .34s cubic-bezier(.5,0,.8,.5) both; }
.mona-chispa { position: fixed; z-index: 2147483640; width: var(--s, 8px); height: var(--s, 8px); margin: calc(var(--s, 8px) / -2) 0 0 calc(var(--s, 8px) / -2);
  pointer-events: none; opacity: 0; animation: mona-chispa 1s cubic-bezier(.15,.7,.3,1) forwards;
  clip-path: polygon(50% 0, 62% 38%, 100% 50%, 62% 62%, 50% 100%, 38% 62%, 0 50%, 38% 38%); }
.mona-chispa--conf { height: calc(var(--s, 8px) * .55); clip-path: none; border-radius: 2px; animation-name: mona-confeti; animation-timing-function: cubic-bezier(.2,.7,.4,1); }
.mona__cuerpo { position: relative; }
.mona__fantasma { position: absolute; left: 14px; right: 14px; top: 12px; z-index: 2; pointer-events: none; animation: mona-sale-sig .34s cubic-bezier(.5,0,.8,.4) forwards; }
.mona__fantasma[data-dir="ant"] { animation-name: mona-sale-ant; }
.mona__vista[data-v="recorrido"][data-dir="sig"] > * { animation-name: mona-paso-sig; animation-duration: .6s; }
.mona__vista[data-v="recorrido"][data-dir="ant"] > * { animation-name: mona-paso-ant; animation-duration: .6s; }
.mona--paso .mona__avatar svg { animation: mona-avatar-vuelo .8s cubic-bezier(.3,.8,.3,1), mona-flotar 3s .8s ease-in-out infinite; }
.mona__seg { position: relative; }
.mona__seg.is-actual::after { content: ""; position: absolute; inset: 0; border-radius: 3px; background: var(--mo-brillo); pointer-events: none; animation: mona-seg-ping .8s ease-out both; }
.mona__titulo { background: linear-gradient(100deg, var(--mo-texto) 40%, var(--mo-brillo) 50%, var(--mo-texto) 60%) 0 0 / 250% 100%;
  -webkit-background-clip: text; background-clip: text; -webkit-text-fill-color: transparent; color: transparent;
  animation: mona-titulo-brillo 1.3s .25s ease-out backwards; }
.mona__ilus::after { content: ""; position: absolute; inset: 0; pointer-events: none;
  background: linear-gradient(110deg, transparent 35%, rgba(255,255,255,.24) 50%, transparent 65%); animation: mona-brillo-barrido 1s .3s ease-out both; }
.mona__mision.is-recien { animation: mona-mision-ok 1s ease-out; }
.mona-orb.is-visible::before { animation: mona-orb-onda 1.5s .5s cubic-bezier(.2,.6,.3,1) 2 both, mona-orb-llama 8s 6s infinite; }
.mona-orb.is-visible { animation: mona-orb-entra .95s cubic-bezier(.2,.9,.3,1) both, mona-orb-destello 1.5s .55s ease-out backwards, mona-latido 2.8s 2.1s infinite, mona-orb-salto 8s 6s infinite; }


/* MONA INDEPENDIENTE DE LA SALA 3D: cada pieza de Mar vive en su propia capa de la tarjeta de video.
   Sus animaciones (transform, opacity, scale) se hacen ahí y ya no obligan a repintar nada del 3D. */
.mona.is-visible, .mona-orb.is-visible, .mona-pill.is-visible { will-change: transform; }

/* Equipos modestos (calidad «baja» de la sala): casi sin efectos, solo una entrada suave */
.mona--lite, .mona--lite::before, .mona--lite::after, .mona--lite * { animation: none !important; transition: none !important; }
.mona--lite.is-visible { animation: mona-entrar .22s ease !important; }
.mona-orb--lite.is-visible { animation: mona-latido 2.8s infinite !important; }
.mona-orb--lite::before, .mona-orb--lite::after { display: none; }
.mona--lite .mona__fantasma, .mona--lite .mona__ilus::after { display: none; }
@media (prefers-reduced-motion: reduce) { .mona *, .mona-orb *, .mona-pill *, .mona-spot { animation: none !important; transition: none !important; } }
@media (prefers-reduced-motion: reduce) { .mona, .mona::before, .mona::after, .mona-pill, .mona-final__sello::after, .mona-chispa, .mona__ilus::after, .mona__seg::after { animation: none !important; } .mona__ilus::after, .mona-chispa { display: none; } }
html.a11y-sin-movimiento .mona, html.a11y-sin-movimiento .mona::before, html.a11y-sin-movimiento .mona::after, html.a11y-sin-movimiento .mona__ilus::after, html.a11y-sin-movimiento .mona *, html.a11y-sin-movimiento .mona-pill, html.a11y-sin-movimiento .mona-pill *, html.a11y-sin-movimiento .mona-final__sello::after { animation: none !important; }
@media (prefers-reduced-motion: reduce) { .mona-orb, .mona-orb::before, .mona-orb::after { animation: none !important; } }
html.a11y-sin-movimiento .mona-orb, html.a11y-sin-movimiento .mona-orb::before, html.a11y-sin-movimiento .mona-orb::after { animation: none !important; }
html.a11y-sin-movimiento .mona *, html.a11y-sin-movimiento .mona-orb * { animation: none !important; }
      `;
      document.head.appendChild(st);
    }

    /* ====================================================================
       3. ÍCONOS Y DIBUJOS
       ==================================================================== */
    function mariposa(cls) {
      return '<svg viewBox="0 0 64 56" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' +
        '<g class="mona-ilu-ala">' +
        '<path d="M31 27C24 9 8 4 5 13c-3 9 7 15 19 16C12 32 9 44 16 47c7 3 13-8 15-16Z" fill="var(--mo-ala-1)" stroke="var(--mo-ala-borde)" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M33 27C40 9 56 4 59 13c3 9-7 15-19 16 12 3 15 15 8 18-7 3-13-8-15-16Z" fill="var(--mo-ala-2)" stroke="var(--mo-ala-borde)" stroke-width="1.6" stroke-linejoin="round"/>' +
        '<path d="M9 13c4 1 9 5 13 10M55 13c-4 1-9 5-13 10M16 43c3-4 7-8 12-11M48 43c-3-4-7-8-12-11" stroke="var(--mo-ala-borde)" stroke-width="1.1" fill="none" opacity=".7"/>' +
        '<circle cx="9" cy="12" r="1.4" fill="#fff" opacity=".85"/><circle cx="55" cy="12" r="1.4" fill="#fff" opacity=".85"/>' +
        '</g>' +
        '<rect x="30.4" y="16" width="3.2" height="26" rx="1.6" fill="var(--mo-ala-borde)"/>' +
        '<path d="M31 17c-2-6-5-9-8-10M33 17c2-6 5-9 8-10" stroke="var(--mo-ala-borde)" stroke-width="1.4" fill="none" stroke-linecap="round"/>' +
        '</svg>';
    }
    var IC_LEER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h9M4 9h7M4 13h5"/><path d="M14 13v6l3-2h2v-6h-2l-3 2Z" fill="currentColor" stroke="none"/><path d="M21 11.5a3 3 0 0 1 0 4"/></svg>';
    var IC = {
      x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg>',
      min: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
      son: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      mute: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m16 9 5 6m0-6-5 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
      voz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3Z"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
      ojo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg>',
      jugar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><circle cx="12" cy="12" r="3"/></svg>',
      izq: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
      der: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
      libro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2Z"/><path d="M4 19V5"/></svg>',
      chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4Z"/></svg>',
      enviar: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 20 21 12 3 4l2 8-2 8Zm2-8h9" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>',
      meta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>',
      ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
      trofeo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 4h10v5a5 5 0 0 1-10 0Z"/><path d="M7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 21h8M9 18h6"/></svg>',
      reinicio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 12a8 8 0 1 0 2.6-5.9M4 4v5h5"/></svg>',
      pieza: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M10 3h4v3a2 2 0 1 0 4 0V3h3v7h-3a2 2 0 1 0 0 4h3v7h-7v-3a2 2 0 1 0-4 0v3H3V3h7Z"/></svg>',
      reloj: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
      ruta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="6" cy="18" r="2"/><circle cx="18" cy="6" r="2"/><path d="M8 18h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/></svg>',
      cine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 5v14M17 5v14M3 9h4M3 15h4M17 9h4M17 15h4"/></svg>',
      linterna: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M8 3h8l-1 6H9Z"/><path d="M9 9v11h6V9M12 13v2"/></svg>',
      camara: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 7h4l2-3h4l2 3h4v12H4Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
      boleto: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4Z"/><path d="M14 7v10" stroke-dasharray="2 2"/></svg>',
      pantalla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      acceso: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="4.5" r="1.8" fill="currentColor"/><path d="M5 8.5l7 1.5 7-1.5M12 10v4l-3 6M12 14l3 6"/></svg>'
    };

    /* Ilustraciones de cada lección (SVG / HTML animado) */
    var ILU = {
      bienvenida: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<g opacity=".5" fill="var(--mo-acento)"><circle cx="60" cy="30" r="1.6"/><circle cx="262" cy="44" r="1.3"/><circle cx="94" cy="104" r="1.2"/><circle cx="236" cy="100" r="1.8"/><circle cx="210" cy="22" r="1.1"/></g>' +
          '<g transform="translate(126 20)" class="mona-ilu-sube"><g transform="scale(1.06)">' + mariposa().replace('<svg', '<svg width="64" height="56"') + '</g></g>' +
          '<text x="160" y="100" text-anchor="middle" class="mona-ilu-texto-b" style="font-size:13px">Hola, soy Mar</text>' +
          '<text x="160" y="116" text-anchor="middle" class="mona-ilu-texto">tu asistente en el Museo Digital</text></svg>';
      },
      barra: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="10" y="26" width="300" height="42" rx="12" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<rect x="18" y="33" width="28" height="28" rx="7" fill="var(--mo-suave)" stroke="var(--mo-borde)"/><text x="32" y="51" text-anchor="middle" class="mona-ilu-texto-b" style="font-size:12px">3</text>' +
          '<rect x="52" y="37" width="70" height="6" rx="3" fill="var(--mo-texto-2)"/>' +
          '<g fill="var(--mo-acento)">' + [0, 1, 2, 3, 4, 5, 6].map(function (i) { return '<rect x="' + (52 + i * 10) + '" y="49" width="7" height="8" rx="1.5" opacity="' + (i < 4 ? 1 : .25) + '"/>'; }).join('') + '</g>' +
          '<rect x="130" y="34" width="86" height="26" rx="13" fill="var(--mo-suave)" stroke="var(--mo-borde)"/>' +
          '<path class="mona-ilu-flecha" d="M146 40l6 14-6-3-6 3z" fill="var(--mo-acento)"/><text x="160" y="51" class="mona-ilu-texto-b">Siguiente</text><text x="200" y="51" class="mona-ilu-texto">8 m</text>' +
          [0, 1, 2, 3, 4].map(function (i) { return '<rect x="' + (224 + i * 17) + '" y="37" width="14" height="20" rx="5" fill="var(--mo-panel-2)" stroke="var(--mo-borde)"/>'; }).join('') +
          '<g class="mona-ilu-texto" text-anchor="middle"><text x="32" y="88">Sala</text><text x="86" y="88">Obras vistas</text><text x="173" y="88">Rumbo</text><text x="266" y="88">Acciones</text></g>' +
          '<g stroke="var(--mo-acento)" stroke-width="1.2" opacity=".6"><path d="M32 70v8M86 70v8M173 62v16M266 70v8"/></g>' +
          '<text x="160" y="114" text-anchor="middle" class="mona-ilu-texto">▶ Guiado · ☰ Lista · ⌖ Mapa · 🔊 Sonido · ≡ Menú</text></svg>';
      },
      menu: function () {
        var filas = [['Recorrido guiado', 'N'], ['Lista de obras', 'I'], ['Línea del tiempo', 'L'], ['Juegos de la sala', 'J']];
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="70" y="8" width="180" height="114" rx="12" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<text x="84" y="26" class="mona-ilu-texto-b" style="font-size:11px">Menú de la sala</text>' +
          filas.map(function (f, i) {
            var y = 36 + i * 21;
            return '<rect x="80" y="' + y + '" width="160" height="18" rx="6" fill="' + (i === 1 ? 'var(--mo-suave)' : 'var(--mo-panel-2)') + '"/>' +
              '<rect x="85" y="' + (y + 4) + '" width="10" height="10" rx="3" fill="var(--mo-acento)" opacity=".8"/>' +
              '<text x="101" y="' + (y + 12.5) + '" class="mona-ilu-texto-b">' + f[0] + '</text>' +
              '<rect x="220" y="' + (y + 3) + '" width="14" height="12" rx="3" fill="none" stroke="var(--mo-borde)"/><text x="227" y="' + (y + 12) + '" text-anchor="middle" class="mona-ilu-texto">' + f[1] + '</text>';
          }).join('') +
          '<text x="34" y="66" text-anchor="middle" class="mona-ilu-texto-b" style="font-size:16px">Q</text><text x="34" y="82" text-anchor="middle" class="mona-ilu-texto">abre / cierra</text>' +
          '<text x="286" y="70" text-anchor="middle" class="mona-ilu-texto">+ 5 grupos</text></svg>';
      },
      mover: function () {
        if (ESTA_TACTIL) {
          return '<svg viewBox="0 0 320 130">' +
            '<circle cx="80" cy="70" r="36" fill="var(--mo-panel)" stroke="var(--mo-borde)" stroke-width="2"/>' +
            '<circle cx="80" cy="70" r="15" fill="var(--mo-acento)" class="mona-ilu-mira" style="animation-duration:2.4s"/>' +
            '<text x="80" y="122" text-anchor="middle" class="mona-ilu-texto">Joystick: caminar (al tope corre)</text>' +
            '<path d="M200 70h70" stroke="var(--mo-acento)" stroke-width="2" stroke-dasharray="4 4"/><circle cx="236" cy="70" r="11" fill="var(--mo-suave)" stroke="var(--mo-acento)" class="mona-ilu-sube"/>' +
            '<text x="236" y="122" text-anchor="middle" class="mona-ilu-texto">Arrastra a la derecha: mirar</text></svg>';
        }
        return '<div class="mona-teclas">' +
          '<div class="mona-teclas__fila">' +
            '<div><div class="mona-wasd">' +
              '<span class="mona-k k-w" data-tecla="KeyW ArrowUp">W</span><span class="mona-k k-a" data-tecla="KeyA ArrowLeft">A</span>' +
              '<span class="mona-k k-s" data-tecla="KeyS ArrowDown">S</span><span class="mona-k k-d" data-tecla="KeyD ArrowRight">D</span>' +
            '</div><div class="mona-k-desc">Caminar (o flechas)</div></div>' +
            '<div><span class="mona-k" data-tecla="ShiftLeft ShiftRight" style="min-width:64px">Shift</span><div class="mona-k-desc">+ mover = correr</div></div>' +
            '<div><div class="mona-raton"></div><div class="mona-k-desc">Clic y mueve: mirar</div></div>' +
          '</div>' +
          '<div class="mona-teclas__fila">' +
            '<div><span class="mona-k" data-tecla="Tab">Tab</span><div class="mona-k-desc">Soltar ratón</div></div>' +
            '<div><span class="mona-k" data-tecla="KeyE Enter">E</span><div class="mona-k-desc">Ver obra</div></div>' +
            '<div><span class="mona-k" data-tecla="KeyH">H</span><div class="mona-k-desc">Ayuda</div></div>' +
          '</div></div>';
      },
      huellas: function () {
        var pts = [[30, 104, 10], [56, 108, -5], [84, 110, 0], [112, 110, -8], [140, 108, -14], [168, 102, -22], [194, 92, -30], [218, 78, -38], [240, 62, -42], [258, 46, -40]];
        return '<svg viewBox="0 0 320 130">' +
          '<defs><path id="mona-pie" d="M0-6c2.6 0 3.4 2.6 3 5.2C2.6 2 1.8 3 0 3s-2.6-1-3-3.8C-3.4-3.4-2.6-6 0-6Zm0 7.4c1.6 0 2.2 1 2 2.4-.2 1-1 1.6-2 1.6s-1.8-.6-2-1.6c-.2-1.4.4-2.4 2-2.4Z"/></defs>' +
          '<rect x="110" y="14" width="64" height="58" rx="6" fill="var(--mo-panel)" stroke="var(--mo-borde)"/><text x="142" y="47" text-anchor="middle" class="mona-ilu-texto">vitrina</text>' +
          pts.map(function (p, i) {
            var lado = (i % 2 ? 4 : -4);
            return '<use href="#mona-pie" class="mona-ilu-pie" style="animation-delay:' + (i * 0.22).toFixed(2) + 's" transform="translate(' + p[0] + ' ' + (p[1] + lado) + ') rotate(' + (90 + p[2]) + ')"/>';
          }).join('') +
          '<circle cx="18" cy="104" r="6" fill="var(--mo-texto)"/><text x="18" y="124" text-anchor="middle" class="mona-ilu-texto">tú</text>' +
          '<rect x="262" y="14" width="46" height="30" rx="4" fill="var(--mo-suave)" stroke="var(--mo-acento)"/><text x="285" y="33" text-anchor="middle" class="mona-ilu-texto-b">Semblanza</text>' +
          '</svg>';
      },
      rumbo: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="14" y="20" width="160" height="40" rx="20" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<circle cx="36" cy="40" r="13" fill="var(--mo-suave)"/><path class="mona-ilu-flecha" d="M36 30l7 16-7-4-7 4z" fill="var(--mo-acento)"/>' +
          '<text x="56" y="36" class="mona-ilu-texto">SIGUIENTE</text><text x="56" y="50" class="mona-ilu-texto-b">Retrato familiar</text><text x="142" y="45" class="mona-ilu-texto-b" style="font-size:12px">12 m</text>' +
          '<rect x="32" y="56" width="124" height="2.5" rx="1" fill="var(--mo-linea)"/><rect x="32" y="56" width="124" height="2.5" rx="1" fill="var(--mo-acento)" class="mona-ilu-llenar"/>' +
          '<text x="94" y="84" text-anchor="middle" class="mona-ilu-texto">Clic o <tspan class="mona-ilu-texto-b">G</tspan> = «Llévame»</text>' +
          '<rect x="214" y="44" width="70" height="56" rx="3" fill="var(--mo-panel-2)" stroke="var(--mo-acento)" stroke-width="2.5" style="filter:drop-shadow(0 0 6px var(--mo-acento))"/>' +
          '<rect x="222" y="52" width="54" height="40" fill="var(--mo-suave)"/>' +
          '<g class="mona-ilu-sube"><text x="249" y="20" text-anchor="middle" class="mona-ilu-texto-b" style="fill:var(--mo-acento)">SIGUE</text><path d="M242 25h14l-7 10z" fill="var(--mo-acento)"/></g>' +
          '<text x="249" y="118" text-anchor="middle" class="mona-ilu-texto">marco de luz en la pared</text></svg>';
      },
      mariposa: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="196" y="22" width="80" height="70" rx="3" fill="var(--mo-panel-2)" stroke="var(--mo-borde)" stroke-width="2.5"/><rect x="204" y="30" width="64" height="54" fill="var(--mo-suave)"/>' +
          '<path id="mona-ocho" d="M40 90 C90 90 120 60 170 60 C200 60 210 40 236 40 C262 40 262 74 236 74 C210 74 210 40 236 40" fill="none" stroke="var(--mo-acento)" stroke-width="1.2" stroke-dasharray="3 5" opacity=".55"/>' +
          '<g><g transform="translate(-11 -10) scale(.36)">' + mariposa().replace(/<\/?svg[^>]*>/g, '') + '</g>' +
          '<animateMotion dur="7s" repeatCount="indefinite" rotate="0"><mpath href="#mona-ocho"/></animateMotion></g>' +
          '<circle cx="30" cy="96" r="6" fill="var(--mo-texto)"/>' +
          '<g class="mona-ilu-texto" text-anchor="middle"><text x="40" y="118">te espera</text><text x="130" y="118">vuela delante</text><text x="236" y="118">dibuja ochos y se posa</text></g></svg>';
      },
      foto: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="120" y="14" width="80" height="66" rx="3" fill="var(--mo-panel-2)" stroke-width="3" class="mona-ilu-marco"/>' +
          '<rect x="128" y="22" width="64" height="50" fill="var(--mo-suave)"/><path d="M128 66l18-18 14 12 10-8 22 14v6h-64z" fill="var(--mo-acento)" opacity=".45"/>' +
          '<g class="mona-ilu-mira"><circle cx="160" cy="47" r="8" fill="none" stroke="var(--mo-texto)" stroke-width="2"/><circle cx="160" cy="47" r="1.6" fill="var(--mo-texto)"/></g>' +
          '<g class="mona-ilu-aviso"><rect x="74" y="92" width="172" height="28" rx="14" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<rect x="80" y="97" width="18" height="18" rx="4" fill="var(--mo-suave)"/><text x="104" y="104" class="mona-ilu-texto">FOTOGRAFÍA · 1962</text><text x="104" y="115" class="mona-ilu-texto-b">Retrato familiar</text>' +
          '<rect x="200" y="98" width="15" height="15" rx="3" fill="none" stroke="var(--mo-borde)"/><text x="207.5" y="109" text-anchor="middle" class="mona-ilu-texto-b">E</text><text x="219" y="109" class="mona-ilu-texto">clic</text></g></svg>';
      },
      ficha: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="20" y="10" width="280" height="110" rx="12" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<rect x="30" y="20" width="112" height="90" rx="8" fill="var(--mo-suave)"/><path d="M30 96l30-30 22 18 16-12 44 30v8H30z" fill="var(--mo-acento)" opacity=".45"/>' +
          '<rect x="96" y="94" width="40" height="12" rx="6" fill="var(--mo-panel)"/><text x="116" y="103" text-anchor="middle" class="mona-ilu-texto" style="font-size:8px">Ampliar</text>' +
          '<text x="154" y="28" class="mona-ilu-texto" style="font-size:8px">N.º INVENTARIO · 0241</text>' +
          '<rect x="154" y="34" width="120" height="8" rx="3" fill="var(--mo-texto)"/><text x="154" y="56" class="mona-ilu-texto-b" style="fill:var(--mo-acento);font-size:13px">1962</text>' +
          '<rect x="154" y="62" width="134" height="4" rx="2" fill="var(--mo-texto-3)"/><rect x="154" y="70" width="120" height="4" rx="2" fill="var(--mo-texto-3)"/>' +
          '<g class="mona-ilu-texto" style="font-size:8.5px"><rect x="154" y="82" width="46" height="14" rx="7" fill="var(--mo-suave)"/><text x="177" y="92" text-anchor="middle">▶ Escuchar</text>' +
          '<rect x="204" y="82" width="40" height="14" rx="7" fill="var(--mo-suave)"/><text x="224" y="92" text-anchor="middle">♥ Guardar</text>' +
          '<rect x="248" y="82" width="44" height="14" rx="7" fill="var(--mo-suave)"/><text x="270" y="92" text-anchor="middle">Compartir</text>' +
          '<text x="154" y="112">◀ Anterior</text><text x="292" y="112" text-anchor="end">Siguiente ▶</text></g></svg>';
      },
      mapa: function () {
        return '<svg viewBox="0 0 320 130">' +
          '<rect x="22" y="8" width="114" height="114" rx="14" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<path d="M34 30h90v80H34z M78 30v30 M34 70h30" fill="none" stroke="var(--mo-texto-3)" stroke-width="2"/>' +
          '<path d="M54 96 C70 92 84 86 96 74 S110 52 114 44" fill="none" stroke="var(--mo-acento)" stroke-width="1.6" stroke-dasharray="2 4"/>' +
          '<g fill="var(--mo-ok)"><circle cx="44" cy="40" r="3.5"/><circle cx="66" cy="40" r="3.5"/></g>' +
          '<g fill="none" stroke="var(--mo-acento)" stroke-width="1.6"><circle cx="114" cy="44" r="3.5"/><circle cx="114" cy="96" r="3.5"/><circle cx="90" cy="40" r="3.5"/></g>' +
          '<path d="M54 96 l26 -20 a32 32 0 0 1 10 16z" fill="var(--mo-acento)" opacity=".18"/><path d="M54 90l5 10-5-2.6-5 2.6z" fill="var(--mo-texto)" transform="rotate(50 54 96)"/>' +
          '<text x="34" y="24" class="mona-ilu-texto-b" style="font-size:9px">MAPA</text>' +
          '<g class="mona-ilu-texto"><circle cx="160" cy="28" r="4" fill="var(--mo-ok)"/><text x="170" y="31">Obra vista</text>' +
          '<circle cx="160" cy="48" r="4" fill="none" stroke="var(--mo-acento)" stroke-width="1.6"/><text x="170" y="51">Pendiente</text>' +
          '<path d="M160 64l4 9-4-2-4 2z" fill="var(--mo-texto)"/><text x="170" y="71">Tú y hacia dónde miras</text>' +
          '<path d="M154 88h12" stroke="var(--mo-acento)" stroke-dasharray="2 3" stroke-width="1.6"/><text x="170" y="91">Huellas</text>' +
          '<text x="154" y="114" class="mona-ilu-texto-b">Clic: agrandar · P: ocultar</text></g></svg>';
      },
      extras: function () {
        var t = [['pieza', 'Juegos', 'J'], ['reloj', 'Línea tiempo', 'L'], ['ruta', 'Rutas', 'R'], ['boleto', 'Boleto', 'T'],
                 ['cine', 'Película', 'C'], ['camara', 'Recuerdo', 'O'], ['acceso', 'Accesible', '']];
        return '<div class="mona-mosaico">' + t.map(function (x) {
          return '<div>' + IC[x[0]] + '<span>' + x[1] + '</span>' + (x[2] && !ESTA_TACTIL ? '<kbd>' + x[2] + '</kbd>' : '') + '</div>';
        }).join('') + '</div>';
      },
      accesibilidad: function () {
        var tabs = ['Para ti', 'Ver', 'Leer', 'Navegar', 'Movim.', 'Sonido', 'Fluidez'];
        return '<svg viewBox="0 0 320 130">' +
          '<circle cx="34" cy="100" r="18" fill="var(--mo-panel)" stroke="var(--mo-acento)" stroke-width="2"/>' +
          '<circle cx="34" cy="92" r="2.6" fill="var(--mo-acento)"/><path d="M26 97l8 1.6 8-1.6M34 99v5l-3.4 6M34 104l3.4 6" fill="none" stroke="var(--mo-texto)" stroke-width="1.8" stroke-linecap="round"/>' +
          '<text x="34" y="126" text-anchor="middle" class="mona-ilu-texto">abajo izq.</text>' +
          '<path d="M54 92 C70 80 74 66 84 60" fill="none" stroke="var(--mo-acento)" stroke-width="1.4" stroke-dasharray="3 4"/>' +
          '<rect x="86" y="8" width="224" height="114" rx="12" fill="var(--mo-panel)" stroke="var(--mo-borde)"/>' +
          '<text x="98" y="26" class="mona-ilu-texto-b" style="font-size:11px">Menú de accesibilidad</text>' +
          '<rect x="98" y="33" width="200" height="14" rx="7" fill="var(--mo-panel-2)"/><text x="108" y="43" class="mona-ilu-texto" style="font-size:8.5px">🔍 Buscar un ajuste: letra, color, voz…</text>' +
          tabs.map(function (t, i) {
            var x = 98 + i * 29;
            return '<rect x="' + x + '" y="53" width="26" height="22" rx="5" fill="' + (i === 0 ? 'var(--mo-acento)' : 'var(--mo-panel-2)') + '"/>' +
              '<text x="' + (x + 13) + '" y="67" text-anchor="middle" class="mona-ilu-texto" style="font-size:6.6px;' + (i === 0 ? 'fill:var(--mo-sobre-acento);font-weight:800' : '') + '">' + t + '</text>';
          }).join('') +
          '<rect x="98" y="81" width="96" height="16" rx="5" fill="var(--mo-suave)"/><rect x="200" y="81" width="98" height="16" rx="5" fill="var(--mo-suave)"/>' +
          '<rect x="98" y="100" width="96" height="16" rx="5" fill="var(--mo-suave)"/><rect x="200" y="100" width="98" height="16" rx="5" fill="var(--mo-panel-2)" stroke="var(--mo-borde)"/>' +
          '<text x="249" y="111" text-anchor="middle" class="mona-ilu-texto" style="font-size:8px">Restablecer todo</text></svg>';
      },
      puerta: function () {
        return '<div style="width:100%;padding:4px 0 10px;text-align:center">' +
          '<div class="mona-puerta"><div class="mona-puerta__luz"></div><div class="mona-puerta__hoja i"></div><div class="mona-puerta__hoja d"></div></div>' +
          '<div style="font-size:11.5px;color:var(--mo-texto-2)">100 % de obras vistas → la puerta tallada se abre</div></div>';
      }
    };

    /* ====================================================================
       4. MISIONES (se comprueban solas)
       ==================================================================== */
    var senales = { teclas: {}, joy: false, rumbo: false, mapa: false, a11y: false };
    var MISIONES = {
      menu: {
        texto: ESTA_TACTIL ? 'Toca el botón de menú (☰) de la barra superior.' : 'Abre el menú con la tecla Q o con el botón ☰.',
        hecha: function () { return menuAbierto(); }
      },
      mover: {
        texto: ESTA_TACTIL ? 'Mueve el joystick para dar unos pasos.' : 'Pulsa W, A, S y D (o las flechas) para caminar.',
        hecha: function () {
          if (ESTA_TACTIL) return senales.joy;
          var t = senales.teclas;
          return (t.KeyW || t.ArrowUp) && (t.KeyA || t.ArrowLeft) && (t.KeyS || t.ArrowDown) && (t.KeyD || t.ArrowRight);
        }
      },
      rumbo: {
        texto: ESTA_TACTIL ? 'Toca la flecha de rumbo de la barra para que te lleve.' : 'Pulsa G (o clic en la flecha de rumbo) para usar «Llévame».',
        hecha: function () { return senales.rumbo; }
      },
      foto: {
        texto: ESTA_TACTIL ? 'Acércate a una fotografía y toca «Ver obra».' : 'Acércate a una fotografía, apúntala y pulsa E o haz clic.',
        hecha: function () { return fichaAbierta(); }
      },
      mapa: {
        texto: ESTA_TACTIL ? 'Toca el mapa para agrandarlo.' : 'Haz clic en el mapa de la esquina para agrandarlo (o pulsa P).',
        hecha: function () { return senales.mapa; }
      },
      a11y: {
        texto: 'Abre el menú de accesibilidad (botón con la figura, abajo a la izquierda).',
        hecha: function () { return senales.a11y || !!$('.a11y-panel.open'); }
      }
    };

    /* ====================================================================
       5. LECCIONES
       ==================================================================== */
    var T = ESTA_TACTIL;
    var LECCIONES = [
      {
        id: 'bienvenida', cat: 'Introducción', titulo: 'Te doy la bienvenida a la sala', ilu: 'bienvenida', target: null,
        texto: '<p>¡Hola! Soy <strong>Mar</strong>, la mariposa guía del Museo Digital de la Memoria Audiovisual. En unos minutos te enseño todo lo que puedes ver y hacer en esta sala.</p>' +
          '<ul><li>Avanza con <strong>Siguiente</strong> o toca las barritas de arriba para saltar a un tema.</li>' +
          '<li><strong>Muéstrame</strong> resalta en la pantalla lo que te explico.</li>' +
          '<li><strong>Probar</strong> oculta este panel para que practiques; yo te aviso cuando cumplas la misión.</li>' +
          '<li>¿Dudas? Abre la pestaña <strong>Pregúntame</strong> y escríbeme. También puedo <strong>hacer cambios por ti</strong>: «pon la letra más grande», «quita las animaciones»…</li></ul>'
      },
      {
        id: 'barra', cat: 'Interfaz', titulo: 'La barra superior', ilu: 'barra', target: '.mm-barra', etiqueta: 'Barra de la sala',
        texto: '<p>Arriba está la <strong>barra de la sala</strong>, tu tablero principal:</p>' +
          '<ul><li><strong>Número y nombre</strong>: tócalos para desplegar la descripción de la sala y lo que vas a encontrar.</li>' +
          '<li><strong>Tira de fotogramas</strong>: cada cuadrito se llena con una obra vista; al lado ves la cuenta.</li>' +
          '<li><strong>Flecha de rumbo</strong>: señala la siguiente obra (la vemos más adelante).</li>' +
          '<li><strong>Botones</strong>: recorrido guiado, lista de obras, mapa, sonido ambiental y el menú ☰.</li></ul>'
      },
      {
        id: 'menu', cat: 'Interfaz', titulo: 'El menú de la sala', ilu: 'menu', target: '.mm-btn-menu', etiqueta: T ? 'Menú ☰' : 'Menú ☰ · tecla Q', mision: 'menu',
        texto: '<p>El <strong>menú</strong> reúne todo en cinco grupos' + (T ? '' : ' (cada opción muestra su tecla)') + ':</p>' +
          '<ul><li><strong>Recorrer la sala</strong>: recorrido guiado' + (T ? '' : ' <kbd>N</kbd>') + ', lista de obras' + (T ? '' : ' <kbd>I</kbd>') + ', línea del tiempo' + (T ? '' : ' <kbd>L</kbd>') + ', rutas por tema' + (T ? '' : ' <kbd>R</kbd>') + ' y tu boleto' + (T ? '' : ' <kbd>T</kbd>') + '.</li>' +
          '<li><strong>Jugar y aprender</strong>: juegos de la sala' + (T ? '' : ' <kbd>J</kbd>') + '.</li>' +
          '<li><strong>Lo que ves</strong>: plano, mapa' + (T ? '' : ' <kbd>P</kbd>') + ', flecha y huellas, película antigua' + (T ? '' : ' <kbd>C</kbd>') + ' y pantalla completa' + (T ? '' : ' <kbd>F</kbd>') + '.</li>' +
          '<li><strong>Sobre el proyecto</strong>: introducción, cierre y créditos.</li>' +
          '<li><strong>Sonido y ayuda</strong>: sonido ambiental' + (T ? '' : ' <kbd>M</kbd>') + ', cómo moverme' + (T ? '' : ' <kbd>H</kbd>') + ' y accesibilidad.</li></ul>'
      },
      {
        id: 'mover', cat: 'Controles', titulo: T ? 'Caminar y mirar en el celular' : 'Caminar y mirar', ilu: 'mover', target: T ? '.mt-joy' : null, etiqueta: 'Joystick', mision: 'mover',
        texto: T
          ? '<ul><li><strong>Joystick</strong> (izquierda): camina; llévalo al tope para correr.</li>' +
            '<li><strong>Arrastra</strong> con el otro dedo en la pantalla para mirar alrededor.</li>' +
            '<li><strong>Ver obra</strong>: aparece cuando tienes una obra cerca; también puedes tocarla.</li></ul>'
          : '<ul><li><strong>Caminar</strong>: <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> o las flechas. Mantén <kbd>Shift</kbd> para correr.</li>' +
            '<li><strong>Mirar 360°</strong>: haz <strong>clic en la sala</strong> y mueve el ratón (el puntero se queda fijo).</li>' +
            '<li><strong>Soltar el ratón</strong>: <kbd>Tab</kbd> o <kbd>Esc</kbd>, para usar botones y menús.</li>' +
            '<li>Los muros y vitrinas son sólidos: te deslizas a lo largo de ellos, sin atravesarlos.</li></ul>' +
            '<p>Prueba las teclas: se iluminan aquí mismo.</p>'
      },
      {
        id: 'huellas', cat: 'Guías', titulo: 'Las huellas en el piso', ilu: 'huellas', target: null,
        texto: '<p>Mira al suelo: un <strong>rastro de pisadas luminosas</strong> te lleva a la <strong>semblanza</strong> (el cartel de presentación) de la sección que toca.</p>' +
          '<ul><li>La ruta <strong>rodea muros y vitrinas</strong> y prefiere el centro de los pasillos.</li>' +
          '<li>Las pisadas están ancladas al piso: las que pisas se desvanecen atrás y aparecen nuevas al frente.</li>' +
          '<li>Al entrar a la sección se apagan y la <strong>flecha</strong> te guía obra por obra.</li>' +
          '<li>Puedes apagarlas en el menú: <strong>«Flecha y huellas guía»</strong>.</li></ul>'
      },
      {
        id: 'rumbo', cat: 'Guías', titulo: 'Flecha de rumbo y marca «SIGUE»', ilu: 'rumbo', target: '.mm-rumbo', etiqueta: T ? 'Toca: Llévame' : 'Rumbo · tecla G', mision: 'rumbo',
        texto: '<ul><li><strong>Flecha de rumbo</strong> (en la barra): gira hacia la siguiente obra, muestra su nombre y los <strong>metros</strong> que faltan; la barrita de abajo se llena conforme te acercas.</li>' +
          '<li><strong>«Llévame»</strong>: ' + (T ? 'tócala' : 'haz clic en ella o pulsa <kbd>G</kbd>') + ' y te coloca frente a la siguiente parada.</li>' +
          '<li><strong>Marca «SIGUE»</strong>: en la pared, la obra que toca tiene un <strong>marco de luz</strong> que respira y una flechita «SIGUE» que flota encima.</li></ul>'
      },
      {
        id: 'mariposa', cat: 'Guías', titulo: 'La mariposa guía', ilu: 'mariposa', target: '.mm-mariposa-ind', etiqueta: 'Aquí está la mariposa',
        texto: '<p>En la sala vuela una <strong>mariposa monarca</strong> (de luz aqua en modo Digital). Es mi prima: también te lleva a la obra que sigue.</p>' +
          '<ul><li><strong>Lejos</strong>: vuela unos pasos <strong>delante de ti</strong> por el camino de las huellas.</li>' +
          '<li><strong>Si te detienes</strong>: te espera revoloteando; cuando caminas, avanza.</li>' +
          '<li><strong>Cerca</strong>: vuela frente al cuadro dibujando <strong>ochos</strong> y, si te quedas quieto, <strong>se posa en el marco</strong>.</li>' +
          '<li>Si queda fuera de la pantalla, un <strong>indicador en la orilla</strong> te señala hacia dónde está.</li></ul>'
      },
      {
        id: 'foto', cat: 'Obras', titulo: 'Ver una fotografía', ilu: 'foto', target: T ? '.mt-ver' : '.mm-reticula', etiqueta: T ? 'Ver obra' : 'Tu mira', mision: 'foto',
        texto: '<ol style="margin:0;padding-left:18px">' +
          '<li><strong>Acércate</strong> a una fotografía' + (T ? '' : ' y ponla en la <strong>mira</strong> (el puntito del centro)') + '.</li>' +
          '<li>Aparece un <strong>aviso</strong> con miniatura, tipo de pieza, año y <strong>✓ Vista</strong> si ya la conoces.</li>' +
          '<li>' + (T ? 'Toca <strong>Ver obra</strong> o toca la foto.' : 'Pulsa <kbd>E</kbd>, <kbd>Enter</kbd> o haz <strong>clic</strong>.') + ' Se abre su <strong>ficha</strong>.</li></ol>' +
          '<p style="margin-top:8px">Cada obra que abres cuenta como vista: avanza tu tira, tu mapa y tu boleto.</p>'
      },
      {
        id: 'ficha', cat: 'Obras', titulo: 'La ficha de la obra', ilu: 'ficha', target: null,
        texto: '<ul><li><strong>Imagen</strong>: tócala o usa <strong>Ampliar</strong> para verla en pantalla completa con zoom.</li>' +
          '<li><strong>Datos</strong>: número de inventario, año de registro, semblanza y cita.</li>' +
          '<li><strong>Escuchar ficha</strong>: te la leo en voz alta; puedes saltar párrafos y cambiar la velocidad. Algunas obras traen <strong>testimonio</strong> en audio.</li>' +
          '<li><strong>Guardar</strong> la marca como favorita y <strong>Compartir</strong> copia un enlace directo a la obra.</li>' +
          '<li>Las <strong>personas relacionadas</strong> te llevan a otras obras; <strong>Anterior / Siguiente</strong> recorre la sala sin cerrar.</li>' +
          '<li>Cierra con la <strong>×</strong>' + (T ? '' : ' o <kbd>Esc</kbd>') + '.</li></ul>'
      },
      {
        id: 'mapa', cat: 'Orientación', titulo: 'Mapa, plano y progreso', ilu: 'mapa', target: '.mm-mapa', etiqueta: T ? 'Mapa' : 'Mapa · tecla P', mision: 'mapa',
        texto: '<ul><li>El <strong>mapa</strong> de la esquina se dibuja en tiempo real: <strong>obras vistas</strong>, <strong>pendientes</strong>, <strong>tu posición</strong> con el cono de visión y el rastro de <strong>huellas</strong>.</li>' +
          '<li>' + (T ? 'Tócalo' : 'Haz clic') + ' para agrandarlo' + (T ? '' : '; <kbd>P</kbd> lo oculta o lo muestra') + '.</li>' +
          '<li>En el menú, <strong>Plano del recorrido</strong> lo abre en grande: estaciones, porcentaje por sección y viaje directo a cada una.</li>' +
          '<li>Al completar una sección aparece su <strong>sello</strong>, y tu <strong>boleto</strong> se perfora con cada obra.</li></ul>'
      },
      {
        id: 'extras', cat: 'Extras', titulo: 'Juegos y efectos', ilu: 'extras', target: '.mm-btn-menu', etiqueta: 'Todo está en el menú',
        texto: '<ul><li><strong>Juegos</strong>: rompecabezas, ¿de qué año es? y ¿quién es?</li>' +
          '<li><strong>Línea del tiempo</strong> por décadas y <strong>rutas por tema</strong> cortas.</li>' +
          '<li><strong>Película antigua</strong> (sepia y grano).</li>' +
          '<li><strong>Foto del recuerdo</strong> con el marco del Archivo y <strong>modo Antiguo / Digital</strong> en el encabezado.</li>' +
          '<li><strong>Boleto</strong> de la visita: se perfora con cada obra y lo guardas como imagen.</li></ul>'
      },
      {
        id: 'accesibilidad', cat: 'Accesibilidad', titulo: 'El menú de accesibilidad', ilu: 'accesibilidad', target: '.a11y-launcher', etiqueta: 'Accesibilidad', mision: 'a11y',
        texto: '<p>El botón redondo con la <strong>figura</strong>, abajo a la <strong>izquierda</strong>, abre el menú para ajustar el museo a tu manera. Se guarda solo en este dispositivo.</p>' +
          '<ul><li>Tiene <strong>7 pestañas</strong>: Para ti, Ver, Leer, Navegar, Movimiento, Sonido y Fluidez.</li>' +
          '<li>Arriba hay un <strong>buscador</strong> («letra», «color», «voz»…) y abajo <strong>Restablecer todo</strong>.</li>' +
          '<li>Toca una pestaña aquí abajo para ver <strong>todo lo que tiene</strong>; toca un ajuste y <strong>te llevo directo</strong> a él.</li></ul>',
        extra: function () { return htmlA11y(a11ySel); }
      },
      {
        id: 'puerta', cat: 'Recompensa', titulo: 'Tu recompensa', ilu: 'puerta', target: null,
        texto: '<p>Cuando veas <strong>todas las obras</strong> de la sala, la <strong>puerta principal tallada</strong> se abrirá hacia el exterior y podrás salir a los jardines.</p>' +
          '<ul><li>Verás los <strong>créditos de «FIN»</strong> y tu <strong>boleto completo</strong>.</li>' +
          '<li>La marquesina <strong>«Próxima función»</strong> te lleva a la siguiente sala.</li>' +
          '<li>Tu avance se guarda en este navegador: puedes volver cuando quieras.</li></ul>'
      }
    ];
    var TOTAL = LECCIONES.length;

    /* ====================================================================
       5b. MENÚ DE ACCESIBILIDAD (assets/js/accesibilidad.js): pestañas y ajustes
       [nombre tal como aparece en el menú, qué hace, palabras con que lo pueden pedir]
       ==================================================================== */
    var A11Y = [
      { id: 'perfiles', n: 'Para ti', d: 'Opciones listas que ajustan varias cosas a la vez, tus ajustes activos y cómo llevarlos a otro dispositivo.', k: ['para ti', 'perfiles', 'perfil'], it: [
        ['Moverme con menos esfuerzo', 'Botones y flecha más grandes; en la sala recorres obra por obra, sin caminar.', ['discapacidad motora', 'motora', 'movilidad', 'silla de ruedas', 'una mano', 'menos esfuerzo']],
        ['Escuchar el museo', 'Una voz te lee cada página y un recorrido narrado te acompaña en la sala.', ['ceguera', 'ciego', 'ciega', 'no veo', 'escuchar el museo', 'narrado']],
        ['Ajustar los colores', 'Elige el filtro con el que distingues mejor los colores.', ['daltonismo', 'daltonico', 'ajustar los colores']],
        ['Leer con más comodidad', 'Letra pensada para leer fácil, más espacio entre letras y fondo crema.', ['dislexia', 'disléxico', 'leer con mas comodidad']],
        ['Ver todo más grande', 'Letras muy grandes, más contraste y una flecha fácil de encontrar.', ['baja vision', 'ver todo mas grande', 'vista cansada', 'veo poco', 'lentes']],
        ['Menos movimiento', 'Sin animaciones, colores tranquilos y una cámara suave en la sala 3D.', ['mareo', 'me mareo', 'menos movimiento', 'vertigo', 'nauseas']],
        ['Enfocarme mejor', 'Una guía para no perder el renglón, sin adornos ni sonidos y con muy poco movimiento.', ['concentracion', 'concentrarme', 'enfocarme', 'me distraigo', 'tdah', 'atencion']],
        ['Todo más claro y sencillo', 'Letras y botones más grandes y enlaces fáciles de ver.', ['personas mayores', 'adulto mayor', 'abuelo', 'abuela', 'mas sencillo', 'claro y sencillo']],
        ['Leer en lugar de escuchar', 'Sin sonido de fondo y con avisos que duran más en pantalla.', ['sordera', 'sordo', 'sorda', 'no escucho', 'no oigo', 'audicion', 'leer en lugar de escuchar']],
        ['Mis combinaciones', 'Guarda los ajustes de ahora con un nombre para volver a usarlos.', ['combinaciones', 'guardar mis ajustes', 'guardar ajustes', 'guardar configuracion']],
        ['Llevar mis ajustes a otro dispositivo', 'Copia un enlace con tus ajustes o pega un código para aplicarlos.', ['otro dispositivo', 'copiar enlace', 'codigo de ajustes', 'llevar mis ajustes', 'otro celular', 'otra computadora']]
      ] },
      { id: 'ver', n: 'Ver', d: 'Contraste, colores, fondos, lupa y cursor.', k: ['pestana ver'], it: [
        ['Más contraste', 'Texto y bordes más marcados.', ['contraste', 'mas contraste', 'alto contraste']],
        ['Modo oscuro', 'Fondo oscuro con letras claras.', ['modo oscuro', 'tema oscuro', 'fondo oscuro', 'modo noche']],
        ['Lupa de texto', 'Muestra en letra grande el texto que está bajo el cursor o el dedo.', ['lupa', 'aumentar texto', 'ampliar texto']],
        ['Quitar adornos', 'Oculta fondos y texturas que solo decoran.', ['adornos', 'decoracion', 'texturas', 'quitar fondos']],
        ['Fondo para leer', 'Original, crema, amarillo suave o azul claro.', ['fondo para leer', 'fondo crema', 'fondo amarillo', 'fondo azul', 'color de fondo']],
        ['Color', 'Quita o aviva los colores de todo: grises, suave, normal o vivo.', ['saturacion', 'grises', 'blanco y negro', 'colores vivos', 'colores suaves', 'menos color']],
        ['Filtros de color', 'Protanopia, deuteranopia, tritanopia y monocromía.', ['filtros de color', 'filtro de color', 'protanopia', 'deuteranopia', 'tritanopia', 'monocromia']],
        ['Tamaño del cursor', 'La flecha del mouse normal, grande o extragrande.', ['cursor', 'flecha del mouse', 'puntero grande', 'raton grande', 'tamano del cursor']]
      ] },
      { id: 'leer', n: 'Leer', d: 'Tamaño y tipo de letra, espacios, guía de lectura y lector en voz alta.', k: ['pestana leer'], it: [
        ['Tamaño del texto', 'Normal, grande, muy grande o máximo.', ['tamano del texto', 'tamano de letra', 'tamano de la letra', 'texto grande', 'letra grande', 'letras grandes', 'agrandar la letra', 'agrando la letra', 'agrandar letra', 'agrandar', 'agrando', 'letra', 'letra mas grande', 'zoom de texto']],
        ['Espacio entre letras', 'Separa las letras y las palabras.', ['espacio entre letras', 'espaciado', 'separar letras']],
        ['Espacio entre renglones', 'Separa los renglones para no perderte al leer.', ['espacio entre renglones', 'interlineado', 'renglones juntos']],
        ['Largo de los renglones', 'Renglones más cortos se leen con menos esfuerzo.', ['largo de los renglones', 'renglones cortos', 'ancho del texto']],
        ['Tipo de letra', 'Estándar, OpenDyslexic, sans-serif o serif clásica.', ['tipo de letra', 'fuente', 'tipografia', 'opendyslexic', 'cambiar la letra']],
        ['Letra más gruesa', 'Engrosa la letra sin agrandarla.', ['letra gruesa', 'letra mas gruesa', 'negrita', 'grosor']],
        ['Marcar el texto', 'Marca títulos y párrafos para distinguirlos mejor.', ['marcar el texto', 'resaltado', 'resaltar texto', 'subrayar texto']],
        ['Guía de lectura', 'Una regla o una máscara que sigue al cursor o al dedo para no perder el renglón.', ['guia de lectura', 'regla de lectura', 'mascara de lectura', 'pierdo el renglon']],
        ['Color de la guía y del texto marcado', 'Ocre, amarillo, verde, azul o rosa.', ['color de la guia', 'color del resaltado', 'tinte']],
        ['Leer en voz alta', 'Una voz lee el contenido de la página.', ['leer en voz alta', 'lector de pantalla', 'lector en voz', 'voz alta', 'que me lea', 'que lea']],
        ['Velocidad de la voz', 'Lenta, normal, rápida o muy rápida.', ['velocidad de la voz', 'voz mas rapida', 'voz mas lenta', 'voz rapida', 'voz lenta']],
        ['Volumen de la voz', 'Bajo, medio o alto.', ['volumen de la voz', 'voz mas fuerte', 'voz mas baja']],
        ['Lectura simplificada', 'Abre el texto en una vista limpia y fácil de leer.', ['lectura simplificada', 'modo lectura', 'texto simple', 'lectura facil']]
      ] },
      { id: 'navegar', n: 'Navegar', d: 'Enlaces, botones, saltos rápidos, cámara, velocidad al caminar y lugar del botón de este menú.', k: ['pestana navegar', 'navegar'], it: [
        ['Resaltar enlaces', 'Subraya los enlaces y enmarca los botones para encontrarlos rápido.', ['resaltar enlaces', 'enlaces', 'links', 'vinculos']],
        ['Botones grandes', 'Agranda botones y enlaces para acertar más fácil.', ['botones grandes', 'botones mas grandes', 'botones pequenos', 'tocar mas facil']],
        ['Ir de obra en obra', 'Botones Anterior y Siguiente para recorrer la sala sin caminar.', ['ir de obra en obra', 'sin caminar', 'no puedo caminar', 'no quiero caminar', 'obra en obra']],
        ['Usar con un solo botón', 'El foco avanza solo; pulsa Espacio o toca la pantalla para elegir.', ['un solo boton', 'barrido', 'pulsador', 'switch', 'una sola tecla']],
        ['Botón del menú grande', 'Agranda el botón redondo que abre este menú.', ['boton del menu grande', 'boton de accesibilidad grande']],
        ['Giro de la cámara', 'Qué tan rápido gira la vista: lento, normal o rápido.', ['giro de la camara', 'camara lenta', 'camara rapida', 'sensibilidad', 'gira muy rapido', 'gira muy lento', 'velocidad de la camara']],
        ['Velocidad al caminar', 'Lenta, normal o rápida.', ['velocidad al caminar', 'caminar mas lento', 'caminar mas rapido', 'camino muy rapido', 'camino muy lento']],
        ['Lugar del botón de este menú', 'Automático, a la izquierda o a la derecha.', ['lugar del boton', 'mover el boton', 'cambiar de lado', 'boton a la derecha', 'boton a la izquierda']],
        ['Ir directo a', 'Saltos rápidos a las partes de la página.', ['ir directo', 'saltos', 'saltar a']]
      ] },
      { id: 'movimiento', n: 'Movimiento', d: 'Animaciones, tiempo de los avisos y el botón para detener todo.', k: ['pestana movimiento'], it: [
        ['Detener todo', 'Detiene de golpe animaciones, videos y sonido.', ['detener todo', 'parar todo', 'detener animaciones', 'congelar']],
        ['Animaciones', 'Máximas, medias, pocas o nada.', ['animaciones', 'animacion', 'quitar animaciones', 'sin animaciones']],
        ['Tiempo para leer los avisos', 'Normal, el doble o sin prisa: los avisos duran más en pantalla.', ['tiempo para leer', 'avisos duran', 'mas tiempo', 'se quitan rapido', 'avisos rapidos']]
      ] },
      { id: 'sonido', n: 'Sonido', d: 'Silenciar todo y el volumen de cada tipo de sonido.', k: ['pestana sonido'], it: [
        ['Silenciar sonidos', 'Apaga todos los sonidos del sitio y de la sala; la lectura en voz alta sigue.', ['silenciar sonidos', 'silenciar todo', 'quitar el sonido', 'sin sonido', 'mute']],
        ['Volumen general', 'Sube o baja todos los sonidos a la vez.', ['volumen general', 'volumen', 'subir el volumen', 'bajar el volumen']],
        ['Ambiente y paisaje', 'Pájaros, viento, lluvia, campanas y la vida de cada sección de la sala.', ['ambiente y paisaje', 'sonido ambiente', 'volumen del ambiente']],
        ['Música de época', 'Las radios y melodías de época que suenan en la sala.', ['musica', 'musica de epoca', 'radio', 'melodias']],
        ['Efectos: pasos, puertas y objetos', 'Tus pasos, puertas, golpes y los objetos con los que juegas.', ['efectos de sonido', 'sonido de pasos', 'ruido de pasos', 'puertas']],
        ['Avisos y sonidos de botones', 'Las notas al acercarte a una obra, al abrir menús y al tocar botones.', ['sonidos de botones', 'avisos sonoros', 'sonido de clic']],
        ['Testimonios, videos y audios', 'Los testimonios, registros sonoros y videos de las obras.', ['testimonios', 'volumen de videos', 'audios de las obras']]
      ] },
      { id: 'fluidez', n: 'Fluidez', d: 'Calidad de la sala 3D y partes que puedes quitar para que vaya más ligera.', k: ['pestana fluidez', 'fluidez'], it: [
        ['Calidad de la sala 3D', 'Automática, alta, media o baja; además te dice qué tan fluida va.', ['calidad', 'graficos', 'va lenta', 'va lento', 'se traba', 'trabado', 'lag', 'rendimiento', 'lento', 'calidad baja']],
        ['Quitar plantas de afuera', 'Sin magueyes, nopales ni pirules: lo que más ayuda en equipos lentos.', ['plantas', 'magueyes', 'nopales', 'pirules']],
        ['Quitar haces, bruma y polvo', 'Sin haces de luz, manchas de sol, bruma ni polvo flotando.', ['bruma', 'polvo', 'haces de luz', 'neblina']],
        ['Quitar visitantes de otra época', 'Sin las figuras de visitantes ni su sombra.', ['visitantes', 'fantasmas', 'personas de otra epoca', 'figuras']],
        ['Quitar brillos de las fotos', 'Sin barniz, movimiento dentro del marco, enfoque al acercarte ni neón.', ['brillos', 'reflejos', 'neon']],
        ['Quitar lluvia y clima', 'Cielo despejado: sin lluvia, niebla ni relámpagos.', ['lluvia', 'clima', 'niebla', 'relampagos']],
        ['Quitar animales', 'Sin golondrinas, gato, mariposas ni pájaros afuera.', ['quitar animales', 'gato', 'golondrinas']],
        ['Ver cuadros por segundo', 'Un recuadro pequeño dice qué tan fluida va la sala y en qué calidad.', ['fps', 'cuadros por segundo']]
      ] }
    ];
    var a11ySel = 'perfiles';
    function pestA11y(id) { for (var i = 0; i < A11Y.length; i++) if (A11Y[i].id === id) return A11Y[i]; return A11Y[0]; }
    function detA11y(id) {
      var p = pestA11y(id);
      return '<p class="mona-a11y__desc">' + p.d + '</p><ul>' + p.it.map(function (it) {
        return '<li><button type="button" data-mi="' + p.id + '|' + esc(it[0]) + '" title="Llévame a este ajuste"><b>' + it[0] + '</b><small>' + it[1] + '</small><span aria-hidden="true">›</span></button></li>';
      }).join('') + '</ul><button type="button" class="mona-btn mona-btn--pri mona-a11y__ir" data-mi="' + p.id + '|">Abrir «' + p.n + '» en el menú' + IC.der + '</button>';
    }
    function htmlA11y(sel) {
      return '<div class="mona-a11y"><div class="mona-a11y__tabs" role="tablist" aria-label="Pestañas del menú de accesibilidad">' +
        A11Y.map(function (p) { return '<button type="button" role="tab" data-mt="' + p.id + '" aria-selected="' + (p.id === sel) + '">' + p.n + '</button>'; }).join('') +
        '</div><div class="mona-a11y__det" data-r="a11ydet">' + detA11y(sel) + '</div></div>';
    }
    function indicePorId(id) { for (var i = 0; i < TOTAL; i++) if (LECCIONES[i].id === id) return i; return -1; }

    /* ====================================================================
       6. BASE DE CONOCIMIENTO DEL CHAT («Pregúntame»)
       ==================================================================== */
    var KB = [
      { k: ['hola', 'buenas', 'que tal', 'hey'], r: '<p>¡Hola! ¿Qué quieres saber? Puedo explicarte las huellas, la mariposa, cómo abrir una foto, el mapa, los atajos…</p>' },
      { k: ['que puedes hacer', 'que sabes hacer', 'que cambios', 'puedes cambiar', 'ordenes', 'comandos'],
        r: '<p>Además de explicarte la sala, <strong>hago cambios por ti</strong>. Escríbeme como si me lo pidieras:</p>' +
          '<ul style="margin:4px 0 0;padding-left:16px"><li><strong>Letra</strong>: «pon la letra más grande», «letra para dislexia», «quita la negrita».</li>' +
          '<li><strong>Ver</strong>: «activa el modo oscuro», «pon más contraste», «colores en grises», «cursor grande», «fondo crema».</li>' +
          '<li><strong>Movimiento</strong>: «quita las animaciones», «detén todo», «avisos sin prisa».</li>' +
          '<li><strong>Sonido</strong>: «baja la música», «silencia todo», «sube el volumen».</li>' +
          '<li><strong>Sala</strong>: «quita la lluvia», «baja la calidad», «camina más lento», «pon la película antigua», «oculta el mapa», «modo digital».</li>' +
          '<li><strong>Ir</strong>: «llévame a la siguiente obra», «abre los juegos», «abre mi boleto», «inicia el recorrido guiado».</li>' +
          '<li><strong>Perfiles</strong>: «activa menos movimiento», «activa el perfil de dislexia».</li></ul>' +
          '<p>Siempre podrás tocar <strong>Deshacer</strong>.</p>' },
      { k: ['gracias', 'genial', 'perfecto', 'excelente'], r: '<p>¡Con gusto! Aquí estaré revoloteando por si me necesitas. 🦋</p>' },
      { k: ['quien eres', 'que eres', 'eres una ia', 'inteligencia artificial', 'como te llamas'], r: '<p>Soy <strong>Mar</strong>, la asistente de la sala. No soy una inteligencia artificial de verdad: conozco muy bien este museo y respondo con lo que sé de él.</p>' },
      { k: ['caminar', 'mover', 'moverme', 'avanzar', 'wasd', 'correr', 'desplazar', 'joystick'], l: 'mover',
        r: T ? '<p>Usa el <strong>joystick</strong> de la izquierda para caminar (al tope corres) y <strong>arrastra</strong> con el otro dedo para mirar.</p>'
             : '<p>Camina con <strong>W A S D</strong> o las flechas, y mantén <strong>Shift</strong> para correr. Para mirar, haz clic en la sala y mueve el ratón.</p>' },
      { k: ['mirar', 'girar', 'raton', 'mouse', 'camara', 'voltear', 'puntero', 'cursor bloqueado', 'soltar'], l: 'mover',
        r: T ? '<p>Arrastra el dedo en la parte derecha de la pantalla para mirar alrededor.</p>'
             : '<p>Haz <strong>clic en la sala</strong> para que el ratón controle la mirada. Para recuperar el cursor pulsa <strong>Tab</strong> o <strong>Esc</strong>.</p>' },
      { k: ['huella', 'huellas', 'pisada', 'pisadas', 'piso', 'suelo', 'rastro', 'pies'], l: 'huellas',
        r: '<p>Las <strong>huellas</strong> del piso te llevan a la semblanza de la sección que sigue, rodeando muros y vitrinas. Dentro de la sección se apagan y la flecha te guía obra por obra. Puedes apagarlas en el menú, en «Flecha y huellas guía».</p>' },
      { k: ['flecha', 'rumbo', 'brujula', 'llevame', 'teletransport', 'metros', 'tecla g', 'sigue'], l: 'rumbo', t: '.mm-rumbo',
        r: '<p>La <strong>flecha de rumbo</strong> de la barra apunta a la siguiente obra y dice cuántos metros faltan. ' + (T ? 'Tócala' : 'Haz clic en ella o pulsa <strong>G</strong>') + ' para que te lleve. En la pared, la obra que toca tiene un marco de luz y una flechita <strong>«SIGUE»</strong>.</p>' },
      { k: ['mariposa', 'monarca', 'bicho', 'volando', 'insecto'], l: 'mariposa',
        r: '<p>La <strong>mariposa guía</strong> vuela delante de ti hacia la obra que sigue. Si te detienes te espera; cerca del cuadro dibuja ochos y se posa en el marco. Si sale de la pantalla, un indicador en la orilla te dice dónde está.</p>' },
      { k: ['foto', 'fotos', 'fotografia', 'obra', 'obras', 'cuadro', 'abrir', 'abro', 'ver obra', 'interactuar', 'clic', 'tecla e'], l: 'foto',
        r: T ? '<p>Acércate a una fotografía y toca <strong>Ver obra</strong> (o toca la foto). Se abrirá su ficha.</p>'
             : '<p>Acércate a una fotografía, apúntala con la <strong>mira</strong> del centro y pulsa <strong>E</strong>, <strong>Enter</strong> o haz <strong>clic</strong>. Se abrirá su ficha.</p>' },
      { k: ['ficha', 'zoom', 'ampliar', 'escuchar', 'audio', 'leer', 'voz', 'testimonio', 'guardar', 'favorita', 'compartir', 'enlace'], l: 'ficha',
        r: '<p>En la <strong>ficha</strong> puedes ampliar la imagen, leer la semblanza, <strong>escucharla en voz alta</strong>, oír el testimonio, <strong>guardarla</strong> como favorita y <strong>compartir</strong> su enlace. Con Anterior / Siguiente recorres la sala sin cerrarla.</p>' },
      { k: ['mapa', 'minimapa', 'plano', 'donde estoy', 'perdido', 'perdi', 'ubicacion', 'orientar'], l: 'mapa', t: '.mm-mapa',
        r: '<p>El <strong>mapa</strong> de la esquina muestra dónde estás, hacia dónde miras y qué obras te faltan. ' + (T ? 'Tócalo' : 'Haz clic') + ' para agrandarlo. Si te pierdes, usa la flecha de rumbo: te lleva a la siguiente obra.</p>' },
      { k: ['menu', 'opciones', 'configuracion', 'tecla q'], l: 'menu', t: '.mm-btn-menu',
        r: '<p>El <strong>menú ☰</strong>' + (T ? '' : ' (tecla <strong>Q</strong>)') + ' tiene el recorrido guiado, la lista de obras, la línea del tiempo, rutas, boleto, juegos, efectos, créditos, sonido y accesibilidad.</p>' },
      { k: ['atajo', 'atajos', 'teclas', 'teclado', 'tecla'], l: 'menu',
        r: T ? '<p>En el celular todo se hace tocando: joystick, botón Ver obra, barra y menú.</p>'
             : '<p>Atajos: <strong>Q</strong> menú · <strong>N</strong> guiado · <strong>I</strong> lista · <strong>L</strong> línea del tiempo · <strong>R</strong> rutas · <strong>T</strong> boleto · <strong>J</strong> juegos · <strong>P</strong> mapa · <strong>G</strong> llévame · <strong>C</strong> película · <strong>F</strong> pantalla completa · <strong>M</strong> sonido · <strong>H</strong> ayuda · <strong>?</strong> Mar.</p>' },
      { k: ['guiado', 'recorrido', 'automatico', 'tour', 'visita guiada'], l: 'menu',
        r: '<p>El <strong>recorrido guiado</strong> te lleva obra por obra' + (T ? '' : ' (tecla <strong>N</strong>)') + '. Abajo verás botones para anterior, ficha, siguiente, <strong>Auto</strong> (avanza solo cada 10 s) y Salir.</p>' },
      { k: ['lista', 'buscar', 'busqueda', 'filtrar', 'indice', 'encontrar'], l: 'menu',
        r: '<p>La <strong>lista de obras</strong>' + (T ? '' : ' (tecla <strong>I</strong>)') + ' te deja buscar, filtrar, marcar favoritas e ir directo a cualquier obra.</p>' },
      { k: ['juego', 'juegos', 'rompecabezas', 'jugar', 'adivina'], l: 'extras',
        r: '<p>Hay <strong>juegos</strong>' + (T ? '' : ' (tecla <strong>J</strong>)') + ': rompecabezas, ¿de qué año es? y ¿quién es?, hechos con las fotos de la sala.</p>' },
      { k: ['boleto', 'ticket', 'entrada'], l: 'mapa',
        r: '<p>Tu <strong>boleto</strong>' + (T ? '' : ' (tecla <strong>T</strong>)') + ' se perfora con cada obra que ves y puedes guardarlo como imagen.</p>' },
      { k: ['tiempo', 'linea del tiempo', 'decada', 'anos', 'cronologia'], l: 'extras',
        r: '<p>La <strong>línea del tiempo</strong>' + (T ? '' : ' (tecla <strong>L</strong>)') + ' ordena las obras por año, década por década.</p>' },
      { k: ['pelicula', 'sepia', 'antigua', 'grano', 'efecto'], l: 'extras',
        r: '<p><strong>Película antigua</strong>' + (T ? '' : ' (<strong>C</strong>)') + ' pone la sala en sepia con grano.</p>' },
      { k: ['recuerdo', 'captura', 'foto del recuerdo', 'screenshot'], l: 'extras',
        r: '<p>La <strong>foto del recuerdo</strong>' + (T ? '' : ' (tecla <strong>O</strong>)') + ' toma una imagen de lo que ves con el marco del Archivo para descargarla o compartirla.</p>' },
      { k: ['accesibilidad', 'accesible', 'discapacidad', 'menu de accesibilidad', 'ajustes', 'configurar'], l: 'accesibilidad', t: '.a11y-launcher', a11yTodo: true,
        r: '<p>El <strong>menú de accesibilidad</strong> se abre con el botón redondo de la <strong>figura</strong>, abajo a la <strong>izquierda</strong>. Tiene 7 pestañas:</p>' +
          '<ul style="margin:4px 0 0;padding-left:16px"><li><strong>Para ti</strong>: perfiles listos, tus combinaciones y llevar ajustes a otro dispositivo.</li>' +
          '<li><strong>Ver</strong>: contraste, modo oscuro, lupa, fondos, color, filtros y cursor.</li>' +
          '<li><strong>Leer</strong>: tamaño y tipo de letra, espacios, guía de lectura y voz.</li>' +
          '<li><strong>Navegar</strong>: enlaces, botones grandes, un solo botón, cámara y caminar.</li>' +
          '<li><strong>Movimiento</strong>: detener todo, animaciones y tiempo de avisos.</li>' +
          '<li><strong>Sonido</strong>: silenciar y volumen de cada tipo de sonido.</li>' +
          '<li><strong>Fluidez</strong>: calidad de la sala y quitar partes para que vaya ligera.</li></ul>' +
          '<p>Toca una para llevarte ahí, o pregúntame por un ajuste («¿dónde agrando la letra?»).</p>' },
      { k: ['sonido', 'silencio', 'ruido', 'bocina'],
        r: '<p>El <strong>sonido ambiental</strong> (pájaros, grillos, viento y tus pasos) se activa o silencia con el botón de la bocina de la barra' + (T ? '' : ' o con la tecla <strong>M</strong>') + '. El volumen de cada tipo de sonido está en <strong>Accesibilidad › Sonido</strong>.</p>', a11y: ['sonido', ''] },
      { k: ['modo', 'digital', 'antiguo', 'colores', 'tema'],
        r: '<p>Arriba a la derecha está el interruptor <strong>Antiguo / Digital</strong>: cambia la sala y la interfaz entre madera y oro, u obsidiana y luz aqua.</p>' },
      { k: ['puerta', 'salir', 'exterior', 'jardin', 'terminar', 'completar', 'recompensa', '100', 'fin'], l: 'puerta',
        r: '<p>Al ver <strong>todas las obras</strong> se abre la <strong>puerta principal</strong> hacia los jardines, salen los créditos de FIN y la «Próxima función» te lleva a la siguiente sala.</p>' },
      { k: ['progreso', 'cuantas', 'faltan', 'avance', 'vistas'], l: 'mapa',
        r: function () {
          var P = S3D.Progreso, n = 0, t = 0;
          try { n = P.cuantas(); t = P.total(); } catch (e) {}
          return t ? '<p>Llevas <strong>' + n + ' de ' + t + '</strong> obras vistas (' + Math.round(n / t * 100) + ' %). ¡Sigue la mariposa para encontrar las que faltan!</p>'
                   : '<p>Tu avance aparece en la tira de fotogramas de la barra, en el mapa y en tu boleto.</p>';
        } },
      { k: ['pantalla completa', 'fullscreen', 'tecla f'],
        r: '<p>' + (T ? 'Desde el menú activa <strong>Pantalla completa</strong>.' : 'Pulsa <strong>F</strong> o usa el menú para la <strong>pantalla completa</strong>.') + '</p>' },
      { k: ['tutorial', 'ayuda', 'reiniciar', 'empezar de nuevo', 'repetir'],
        r: '<p>Puedes repasar cualquier tema en la pestaña <strong>Recorrido</strong>. Para volver a abrirme, toca la mariposa flotante' + (T ? '' : ' o pulsa <strong>?</strong>') + '.</p>' }
    ];
    A11Y.forEach(function (p) {
      KB.push({
        k: p.k.concat(['pestana ' + normalizar(p.n), 'accesibilidad ' + normalizar(p.n)]), l: 'accesibilidad', a11y: [p.id, ''], a11yPest: p.id,
        r: '<p>La pestaña <strong>' + p.n + '</strong> del menú de accesibilidad: ' + p.d + '</p>' +
          '<ul style="margin:4px 0 0;padding-left:16px">' + p.it.map(function (it) { return '<li><strong>' + it[0] + '</strong>: ' + it[1] + '</li>'; }).join('') + '</ul>'
      });
      p.it.forEach(function (it) {
        KB.push({
          k: [normalizar(it[0])].concat(it[2]), l: 'accesibilidad', a11y: [p.id, it[0]], a11yPest: p.id,
          r: '<p><strong>' + it[0] + '</strong>: ' + it[1] + '</p>' +
            '<p>Lo encuentras en el <strong>menú de accesibilidad</strong> (botón redondo de la figura, abajo a la izquierda), pestaña <strong>' + p.n + '</strong>.</p>' +
            '<span class="mona-msj__donde">📍 Accesibilidad › ' + p.n + ' › ' + it[0] + '</span>'
        });
      });
    });
    var SUGERENCIAS = ['Pon la letra más grande', 'Activa el modo oscuro', 'Quita las animaciones', 'Baja la música', '¿Cómo abro una foto?', '¿Qué son las huellas?', '¿Para qué sirve la mariposa?', '¿Cómo me muevo?', 'Atajos de teclado', '¿Cuántas obras llevo?', 'Accesibilidad', '¿Dónde agrando la letra?', 'Me mareo', 'La sala va lenta', 'Quiero que me lea', '¿Qué pasa al terminar?'];
    if (T) SUGERENCIAS.splice(4, 1);

    /* ---------- MAR EN EL SITIO: lo que sabe de la portada y de Salas ---------- */
    function salasDelMuseo() {
      var d = window.museoData || {}, out = [];
      (d.salas || []).forEach(function (sl) {
        out.push({ id: sl.id, nombre: String(sl.nombre || '').replace(/\s+/g, ' ').trim().replace(/\.$/, ''), abierta: !!(sl.elementos && sl.elementos.length) });
      });
      return out;
    }
    function romano(n) { return ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][n] || String(n); }
    function irA_pagina(url) {
      /* con el tren de la transición, si está (transicion.js escucha los clics en enlaces) */
      var a = document.createElement('a'); a.href = url; a.style.display = 'none'; document.body.appendChild(a);
      try { a.click(); } catch (e) { location.href = url; }
      setTimeout(function () { if (a.parentNode) a.parentNode.removeChild(a); }, 1000);
      return true;
    }
    function irSeccion(id) {
      var el = document.getElementById(id);
      if (!el) return irA_pagina('index.html#' + id);
      if (estrecho() && elPanel && elPanel.classList.contains('is-visible')) cerrar();
      try { el.scrollIntoView({ behavior: document.documentElement.classList.contains('a11y-sin-animaciones') ? 'auto' : 'smooth', block: 'start' }); } catch (e) { el.scrollIntoView(); }
      return true;
    }
    function respSalas() {
      var L = salasDelMuseo(), ab = L.filter(function (x) { return x.abierta; }), pr = L.filter(function (x) { return !x.abierta; });
      if (!L.length) return { r: '<p>Las salas están en la página <strong>Salas</strong>. Te llevo.</p>', ir: [['Ver las salas', 'salas.html']] };
      return {
        r: '<p>Hoy hay <strong>' + ab.length + (ab.length === 1 ? ' sala abierta' : ' salas abiertas') + '</strong>:</p>' +
          '<ul style="margin:4px 0 0;padding-left:16px">' + ab.map(function (x) { return '<li><strong>Sala ' + romano(x.id) + '</strong> · ' + x.nombre + '</li>'; }).join('') + '</ul>' +
          (pr.length ? '<p>Y ' + pr.length + ' más abrirán en <strong>2027</strong>: ' + pr.map(function (x) { return x.nombre; }).join(', ') + '.</p>' : ''),
        ir: ab.map(function (x) { return ['Entrar a la Sala ' + romano(x.id), 'sala-3d.html?sala=' + x.id]; })
      };
    }
    var KB_SITIO = [
      { k: ['hola', 'buenas', 'que tal', 'hey', 'buenos dias', 'buenas tardes', 'buenas noches'],
        r: function () { return PAGINA === 'salas'
          ? '<p>¡Hola! Aquí eliges a qué sala entrar. ¿Te digo cuáles están abiertas o por cuál empezar?</p>'
          : '<p>¡Hola! ¿Qué quieres saber? Te cuento qué es el museo, qué salas hay, cómo se recorre o te ayudo con la accesibilidad.</p>'; } },
      { k: ['gracias', 'genial', 'perfecto', 'excelente', 'muy bien'], r: '<p>¡Con gusto! Aquí estaré revoloteando por si me necesitas. 🦋</p>' },
      { k: ['quien eres', 'que eres', 'eres una ia', 'inteligencia artificial', 'como te llamas', 'mar'],
        r: '<p>Soy <strong>Mar</strong>, la mariposa guía del museo. No soy una inteligencia artificial de verdad: conozco muy bien este museo y respondo con lo que sé de él. Dentro de cada sala también estoy, y ahí te enseño a recorrerla.</p>' },
      { k: ['que puedes hacer', 'que sabes hacer', 'como me ayudas', 'ordenes', 'comandos', 'ayuda'],
        r: '<p>Te respondo dudas del museo, te llevo a las salas o a cualquier parte de la página y <strong>hago cambios de accesibilidad por ti</strong>. Escríbeme como si me lo pidieras:</p>' +
          '<ul style="margin:4px 0 0;padding-left:16px"><li>«pon la letra más grande», «letra para dislexia»</li><li>«activa el modo oscuro», «pon más contraste», «cursor grande»</li>' +
          '<li>«quita las animaciones», «silencia todo»</li><li>«activa el perfil de menos movimiento»</li><li>«llévame a la sala 1», «muéstrame las fiestas»</li><li>«cambia a modo digital»</li></ul>' +
          '<p>Siempre podrás tocar <strong>Deshacer</strong>.</p>' },
      { k: ['que es el museo', 'que puedo ver', 'que hay para ver', 'que es esto', 'de que trata', 'que es este museo', 'museo digital', 'sobre el museo', 'que hay aqui', 'que encuentro'],
        r: '<p>El <strong>Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán</strong> reúne fotografías, videos, cartas y testimonios que guardaban las familias del valle (1905–1990). Se recorre en <strong>salas en 3D</strong>, como si caminaras por un museo de verdad, y cada sala cuenta un tema de la región.</p>',
        ir: [['Conoce el museo', '#archivo']] },
      { k: ['quien lo hace', 'quien hizo', 'quienes hicieron', 'quien hizo esto', 'quien creo', 'quienes son ustedes', 'fundacion', 'fundaciones', 'xilu xahui', 'fadis', 'imcine', 'focine', 'apoyo'],
        r: '<p>Lo hacen la <strong>Fundación Xilu Xahui</strong> (Apoyo al desarrollo integral sustentable A.C.) y la <strong>Fundación FADIS</strong> (Fundación para el Aprendizaje Desarrollo e Innovación Social A.C.), con el apoyo del <strong>Imcine</strong> a través del programa <strong>Focine</strong>.</p>',
        ir: [['Las fundaciones', '#fundacion']] },
      { k: ['salas', 'sala', 'cuantas salas', 'que salas', 'abiertas', 'disponibles', 'temas'], r: respSalas },
      { k: ['por cual empiezo', 'por donde empiezo', 'empezar', 'primera sala', 'recomiendas', 'cual primero', 'orden'],
        r: function () {
          var ab = salasDelMuseo().filter(function (x) { return x.abierta; }), p = ab[0];
          return { r: '<p>Te recomiendo empezar por la <strong>Sala ' + (p ? romano(p.id) + '</strong> · ' + p.nombre : 'I</strong>') + '. Cada sala se puede ver sola y en cualquier orden, pero así sigues el hilo del museo. Al terminar una sala, la «Próxima función» te lleva a la siguiente.</p>',
            ir: p ? [['Entrar a la Sala ' + romano(p.id), 'sala-3d.html?sala=' + p.id]] : [['Ver las salas', 'salas.html']] };
        } },
      { k: ['entrar', 'como entro', 'como empiezo', 'explorar sala', 'abrir una sala', 'ir a una sala'],
        r: function () {
          if (PAGINA === 'salas') return '<p>Toca la tarjeta de la sala y luego <strong>Explorar sala</strong>. Mientras carga verás pasar el tren con algunos consejos.</p>';
          return { r: '<p>Ve a <strong>Salas</strong>, elige una y toca <strong>Explorar sala</strong>. ¿Te llevo?</p>', ir: [['Ir a Salas', 'salas.html']] };
        } },
      { k: ['como se recorre', 'como funciona', 'recorrer', 'moverme', 'caminar', 'huellas', 'como me muevo'],
        r: '<p>Dentro de la sala caminas ' + (T ? 'con el <strong>joystick</strong> y miras arrastrando el dedo' : 'con <strong>W A S D</strong> o las flechas y miras con el ratón') + '. Las <strong>huellas</strong> del piso y la <strong>mariposa</strong> te llevan a la siguiente historia; acércate a una obra y toca <strong>Ver obra</strong>. Si quieres, adentro te doy un recorrido de 3 minutos.</p>',
        ir: [['Cómo recorrer el museo', '#recorrer']] },
      { k: ['celular', 'telefono', 'tablet', 'computadora', 'instalar', 'descargar', 'aplicacion', 'app', 'dispositivo', 'requisitos', 'navegador', 'internet'],
        r: '<p>El museo funciona en <strong>computadora, tableta y celular</strong>, desde el navegador y sin instalar nada. Las salas 3D cargan mejor con buena conexión; si va lento, en <strong>Accesibilidad › Fluidez</strong> puedes bajar la calidad.</p>', a11y: ['fluidez', ''] },
      { k: ['lento', 'tarda', 'no carga', 'se traba', 'pesado'],
        r: '<p>La primera vez la sala tarda un poco en descargarse; después abre más rápido. Si se siente pesada, baja la calidad en <strong>Accesibilidad › Fluidez</strong>.</p>', a11y: ['fluidez', ''] },
      { k: ['cuanto dura', 'cuanto tiempo', 'duracion', 'minutos'],
        r: '<p>Cada sala se recorre en unos <strong>20 a 40 minutos</strong>, según cuánto leas y veas. Puedes salir cuando quieras: el museo recuerda lo que ya visitaste en este dispositivo.</p>' },
      { k: ['guarda', 'progreso', 'avance', 'recuerda', 'volver despues', 'continuar'],
        r: '<p>Sí: lo que ves en cada sala queda guardado <strong>en este dispositivo</strong>. Si vuelves, sigues donde te quedaste.</p>' },
      { k: ['cuesta', 'precio', 'gratis', 'pagar', 'paga', 'de paga', 'cobran', 'costo'], r: '<p>El museo es <strong>gratuito</strong> y está abierto para todas las personas.</p>' },
      { k: ['juegos', 'que juegos hay', 'jugar', 'retos', 'rompecabezas', 'adivina', 'actividades', 'para ninos'],
        r: '<p>¡Sí hay! 🎮 Dentro de las salas puedes <strong>armar rompecabezas</strong> con las fotos, <strong>adivinar el año</strong> de una imagen, seguir <strong>rutas por tema</strong> y <strong>perforar tu boleto</strong> con cada obra que ves.</p>',
        ir: [['Cómo recorrer el museo', '#recorrer']] },
      { k: ['boleto', 'ticket'],
        r: '<p>Dentro de cada sala tienes un <strong>boleto</strong> que se perfora con cada obra que ves; puedes guardarlo como imagen al final.</p>' },
      { k: ['buscar', 'busqueda', 'buscador', 'donde busco', 'como busco', 'encontrar una obra', 'encontrar'],
        r: function () { return PAGINA === 'salas'
          ? '<p>Usa el <strong>buscador</strong> de arriba: busca por sala, obra, persona o año.</p>'
          : { r: '<p>En <strong>Salas</strong> hay un buscador para encontrar salas, obras o años. ¿Te llevo?</p>', ir: [['Ir a Salas', 'salas.html']] }; } },
      { k: ['municipios', 'territorio', 'valle', 'pueblos', 'teotihuacan', 'tecamac', 'temascalapa', 'mapa'],
        r: '<p>El <strong>Valle de Teotihuacán</strong> lo forman varios municipios del Estado de México, como Tecámac, Temascalapa, Acolman, Teotihuacán, San Martín, Nopaltepec, Axapusco y Otumba. En la sección <strong>Territorio e identidad</strong> los conoces uno por uno.</p>',
        ir: [['Territorio e identidad', '#territorios']] },
      { k: ['historia', '1905', '1990', 'decadas', 'linea del tiempo'],
        r: '<p>En <strong>Historia 1905–1990</strong> recorres ocho décadas del valle contadas en fragmentos.</p>', ir: [['Historia 1905–1990', '#historia']] },
      { k: ['fiestas', 'ferias', 'celebraciones', 'calendario', 'fiesta'],
        r: '<p>En <strong>Celebraciones que nos unen</strong> están las fiestas y ferias de toda la región con sus fechas.</p>', ir: [['Fiestas y ferias', '#fiestas']] },
      { k: ['archivo', 'rescate', 'fotografias', 'acervo', 'donar', 'compartir mis fotos', 'mis fotos'],
        r: '<p>Todo viene de <strong>archivos familiares</strong>: fotos, películas y cartas que las personas del valle compartieron. En <strong>El archivo</strong> te contamos qué se rescata y por qué importa.</p>', ir: [['El archivo', '#archivo']] },
      { k: ['modo', 'digital', 'antiguo', 'tema', 'colores del sitio'],
        r: '<p>Arriba está el interruptor <strong>Antiguo / Digital</strong>: cambia todo el museo entre papel y oro, o noche y luz aqua. También puedes pedírmelo: «cambia a modo digital».</p>' },
      { k: ['bienvenida', 'preguntas', 'cuestionario', 'ajustar a mi', 'que se ajuste'],
        r: '<p>Las <strong>preguntas de bienvenida</strong> ajustan el museo a ti (cómo ves, lees, oyes o te mueves). Puedes volver a contestarlas cuando quieras.</p>', bienvenida: true },
      { k: ['privacidad', 'cookies', 'datos personales', 'aviso'],
        r: '<p>El museo solo guarda en tu dispositivo lo necesario para recordar tus ajustes y tu avance. Los detalles están en el <strong>Aviso de privacidad</strong> y la <strong>Política de cookies</strong>, al pie de la página.</p>' },
      { k: ['contacto', 'correo', 'escribir', 'comunicarme'],
        r: '<p>Puedes escribir a la Fundación Xilu Xahui: <strong>XiluXahui@gmail.com</strong>.</p>' },
      { k: ['tutorial', 'recorrido de mar', 'enseñame'],
        r: '<p>Mi tutorial vive <strong>dentro de las salas</strong>: al entrar, toca la mariposa y te enseño en 3 minutos a moverte, seguir las huellas y abrir las fotografías.</p>' }
    ];
    var SUG_SITIO = PAGINA === 'salas'
      ? ['¿Qué salas están abiertas?', '¿Por cuál empiezo?', '¿Cómo entro a una sala?', 'Pon la letra más grande', 'Activa el modo oscuro', 'Quita las animaciones', '¿Funciona en celular?', 'Accesibilidad', '¿Cuánto dura una sala?', 'Me mareo', 'Quiero que me lea', '¿Quién eres?']
      : ['¿Qué es el museo?', '¿Qué salas hay?', '¿Por cuál empiezo?', 'Pon la letra más grande', 'Activa el modo oscuro', 'Quita las animaciones', 'Accesibilidad', '¿Cómo se recorre?', 'Fiestas y ferias', '¿Quién lo hace?', 'Preguntas de bienvenida', 'Me mareo', 'Quiero que me lea', '¿Funciona en celular?'];
    if (SITIO) {
      /* se quedan las respuestas de accesibilidad (las mismas de la sala) y las del sitio */
      KB = KB_SITIO.concat(KB.filter(function (e) { return e.a11yPest || e.a11yTodo; }));
      SUGERENCIAS = SUG_SITIO;
    }

    function responderPuntos(pregunta) {
      var q = ' ' + normalizar(pregunta) + ' ';
      var mejor = null, max = 0;
      KB.forEach(function (e) {
        var p = 0;
        e.k.forEach(function (k) {
          var nk = normalizar(k);
          if (q.indexOf(' ' + nk) !== -1) { p += nk.length + (nk.indexOf(' ') !== -1 ? 4 : 0); return; }
          var pal = nk.split(' ').filter(function (w) { return w.length > 2; });
          if (pal.length > 1 && pal.every(function (w) { return q.indexOf(' ' + w) !== -1; })) p += Math.round(nk.length * 0.7);
        });
        if (p > max) { max = p; mejor = e; }
      });
      return { e: mejor, p: max };
    }
    function responder(pregunta) {
      var q = ' ' + normalizar(pregunta) + ' ';
      var mejor = null, max = 0;
      KB.forEach(function (e) {
        var p = 0;
        e.k.forEach(function (k) {
          var nk = normalizar(k);
          if (q.indexOf(' ' + nk) !== -1) { p += nk.length + (nk.indexOf(' ') !== -1 ? 4 : 0); return; }
          /* frase con las mismas palabras en otro orden o con palabras de por medio */
          var pal = nk.split(' ').filter(function (w) { return w.length > 2; });
          if (pal.length > 1 && pal.every(function (w) { return q.indexOf(' ' + w) !== -1; })) p += Math.round(nk.length * 0.7);
        });
        if (p > max) { max = p; mejor = e; }
      });
      if (!mejor) {
        if (SITIO) return { r: '<p>Mmm, esa no la sé todavía. Prueba preguntándome por: <strong>las salas</strong>, <strong>por cuál empezar</strong>, <strong>qué es el museo</strong>, <strong>fiestas</strong>, <strong>territorio</strong> o <strong>accesibilidad</strong>. También puedo hacer cambios: «pon la letra más grande».</p>' };
        return { r: '<p>Mmm, esa no la sé todavía. Prueba preguntándome por: <strong>huellas</strong>, <strong>mariposa</strong>, <strong>fotos</strong>, <strong>ficha</strong>, <strong>mapa</strong>, <strong>menú</strong>, <strong>atajos</strong> o <strong>accesibilidad</strong>.</p>' };
      }
      var rr = typeof mejor.r === 'function' ? mejor.r() : mejor.r, ir = mejor.ir;
      if (rr && typeof rr === 'object') { ir = rr.ir || ir; rr = rr.r; }
      if (SITIO) rr = String(rr).replace(/abajo a la (<strong>)?izquierda(<\/strong>)?/g, 'abajo a la $1' + (document.documentElement.classList.contains('a11y-boton-izq') ? 'izquierda' : 'derecha') + '$2');
      return { r: rr, l: SITIO ? null : mejor.l, t: mejor.t, a11y: mejor.a11y, a11yPest: SITIO ? null : mejor.a11yPest, a11yTodo: mejor.a11yTodo, ir: ir, bienvenida: mejor.bienvenida };
    }

    /* ====================================================================
       7. DOM
       ==================================================================== */
    var elPanel = null, elSpot = null, elPill = null, elOrb = null;
    var vista = 'recorrido', actual = 0, modoProbar = false, invitando = false;
    var tEscribir = null, escribiendo = false, terminarEscritura = null, sondeo = null;

    function aislar(el) {
      ['mousedown', 'touchstart', 'wheel', 'pointerdown'].forEach(function (n) {
        el.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true });
      });
    }

    function crearDOM() {
      if (elPanel || !document.body) return;
      inyectarEstilos();

      /* Panel */
      elPanel = document.createElement('section');
      elPanel.className = 'mona';
      elPanel.setAttribute('role', 'dialog');
      elPanel.setAttribute('aria-modal', 'false');
      elPanel.setAttribute('aria-label', SITIO ? 'Mar, la guía del museo' : 'Mar, asistente guía de la sala');
      elPanel.innerHTML =
        '<header class="mona__cab">' +
          '<div class="mona__avatar">' + mariposa() + '</div>' +
          '<div class="mona__quien"><div class="mona__nombre">Mar <span class="mona__tag">Guía</span></div><div class="mona__estado" data-r="estado">En línea · lista para ayudarte</div></div>' +
          '<div class="mona__iconos">' +
            '<button type="button" class="mona__ib" data-a="sonido" aria-label="Silenciar efectos del tutorial" title="Efectos de sonido">' + IC.son + '</button>' +
            (('speechSynthesis' in window) ? '<button type="button" class="mona__ib mona__ib--leer" data-a="leerauto" aria-pressed="false" aria-label="Leer en voz alta las respuestas de Mar" title="Leer mis respuestas en voz alta">' + IC_LEER + '</button>' : '') +
            '<button type="button" class="mona__ib" data-a="probar" aria-label="Ocultar y probar en la sala" title="Minimizar y probar">' + IC.min + '</button>' +
            '<button type="button" class="mona__ib" data-a="cerrar" aria-label="Cerrar el tutorial" title="Cerrar (Esc)">' + IC.x + '</button>' +
          '</div>' +
        '</header>' +
        '<div class="mona__segs" data-r="segs" role="tablist" aria-label="Lecciones"></div>' +
        '<div class="mona__tabs" role="tablist">' +
          '<button type="button" class="mona__tab" role="tab" data-tab="recorrido" aria-selected="true">' + IC.libro + 'Recorrido</button>' +
          '<button type="button" class="mona__tab" role="tab" data-tab="chat" aria-selected="false">' + IC.chat + 'Pregúntame</button>' +
        '</div>' +
        '<div class="mona__cuerpo" data-r="cuerpo">' +
          '<div class="mona__vista" data-v="recorrido" aria-live="polite"></div>' +
          '<div class="mona__vista mona-chat" data-v="chat" hidden role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversación con Mar"></div>' +
        '</div>' +
        '<footer class="mona__pie" data-r="pie">' +
          '<button type="button" class="mona-btn mona-btn--icono" data-a="voz" aria-label="Leer en voz alta" title="Leer en voz alta">' + IC.voz + '</button>' +
          '<button type="button" class="mona-btn" data-a="mostrar" title="Resaltar en la pantalla">' + IC.ojo + '<span class="mona-txt-opc">Muéstrame</span></button>' +
          '<button type="button" class="mona-btn" data-a="probar" title="Ocultar el panel para practicar">' + IC.jugar + '<span class="mona-txt-opc">Probar</span></button>' +
          '<span class="mona__esp"></span>' +
          '<button type="button" class="mona-btn mona-btn--icono" data-a="ant" aria-label="Lección anterior">' + IC.izq + '</button>' +
          '<button type="button" class="mona-btn mona-btn--pri" data-a="sig">Siguiente' + IC.der + '</button>' +
        '</footer>' +
        '<div class="mona-sug" data-r="sug" hidden></div>' +
        '<form class="mona-form" data-r="form" hidden autocomplete="off">' +
          '<input type="text" maxlength="160" placeholder="Pregúntale algo a Mar…" aria-label="Escribe tu pregunta">' +
          (Reconoce ? '<button type="button" class="mona-mic" data-a="dictar" aria-pressed="false" aria-label="Dictar la pregunta con tu voz" title="Dictar con tu voz">' + IC.voz + '</button>' : '') +
          '<button type="submit" aria-label="Enviar">' + IC.enviar + '</button>' +
        '</form>';
      document.body.appendChild(elPanel);
      aislar(elPanel);
      var bLeer = elPanel.querySelector('[data-a="leerauto"]'); if (bLeer) bLeer.setAttribute('aria-pressed', MARX.leerAuto() ? 'true' : 'false');

      /* Segmentos */
      var segs = elPanel.querySelector('[data-r="segs"]');
      LECCIONES.forEach(function (l, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mona__seg'; b.setAttribute('role', 'tab');
        b.setAttribute('aria-label', (i + 1) + '. ' + l.titulo); b.title = (i + 1) + '. ' + l.titulo;
        b.addEventListener('click', function () { sClick(); cambiarVista('recorrido'); irA(i); });
        segs.appendChild(b);
      });

      /* Sugerencias (cambian según la edad) */
      pintarSugerencias();
      aplicarEtapa();

      /* Formulario del chat: las teclas no deben mover al jugador ni disparar atajos */
      var form = elPanel.querySelector('[data-r="form"]'), inp = form.querySelector('input');
      ['keydown', 'keyup', 'keypress'].forEach(function (n) {
        inp.addEventListener(n, function (e) {
          e.stopPropagation();
          if (n === 'keydown' && e.key === 'Escape') { e.preventDefault(); if (!inp.value) { cerrar(); if (elOrb) try { elOrb.focus(); } catch (er) {} } else inp.value = ''; }
          if (n === 'keydown' && e.key === 'ArrowUp' && !inp.value && ultimoYo) { e.preventDefault(); inp.value = ultimoYo; }
        });
      });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var v = inp.value.trim(); if (!v) return;
        inp.value = ''; preguntar(v);
      });

      /* Acciones */
      elPanel.addEventListener('click', function (e) {
        var mt = e.target.closest('[data-mt]');
        if (mt) {
          sClick(); a11ySel = mt.getAttribute('data-mt');
          elPanel.querySelectorAll('[data-mt]').forEach(function (b) { b.setAttribute('aria-selected', b === mt ? 'true' : 'false'); });
          var det = elPanel.querySelector('[data-r="a11ydet"]'); if (det) det.innerHTML = detA11y(a11ySel);
          return;
        }
        var mi = e.target.closest('[data-mi]');
        if (mi) { sClick(); var par = mi.getAttribute('data-mi').split('|'); llevarA11y(par[0], par[1] || ''); return; }
        var tab = e.target.closest('[data-tab]');
        if (tab) { sClick(); cambiarVista(tab.getAttribute('data-tab')); return; }
        var b = e.target.closest('[data-a]'); if (!b) return;
        var a = b.getAttribute('data-a');
        if (a !== 'sonido') sClick();
        if (a === 'cerrar') cerrar();
        else if (a === 'probar') probar();
        else if (a === 'sig') { if (escribiendo) { terminarEscritura && terminarEscritura(); } else siguiente(); }
        else if (a === 'ant') anterior();
        else if (a === 'mostrar') mostrarObjetivo(true);
        else if (a === 'voz') leerLeccion();
        else if (a === 'dictar') dictar(b, elPanel.querySelector('.mona-form input'));
        else if (a === 'leerauto') {
          var on = !MARX.leerAuto(); try { localStorage.setItem(MARX.CLAVE_LEER, on ? '1' : '0'); } catch (er) {}
          b.setAttribute('aria-pressed', on ? 'true' : 'false'); if (!on) callarVoz();
          estado(on ? 'Leeré mis respuestas en voz alta' : 'Ya no leo en voz alta');
        }
        else if (a === 'sonido') {
          sonidoOn = !sonidoOn; b.innerHTML = sonidoOn ? IC.son : IC.mute; if (sonidoOn) sClick();
        }
        else if (a === 'empezar') { invitando = false; elPanel.classList.remove('mona--invita'); irA(guardado.fin ? 0 : (guardado.leccion || 0)); }
        else if (a === 'luego') { invitando = false; cerrar(); }
        else if (a === 'reiniciar') { guardado.visto = {}; guardado.misiones = {}; guardado.fin = false; guardar(); irA(0); }
        else if (a === 'chat') cambiarVista('chat');
      });
      elPanel.querySelector('[data-v="recorrido"]').addEventListener('click', function (e) {
        if (e.target.closest('.mona__burbuja') && escribiendo && terminarEscritura) terminarEscritura();
      });

      /* Spotlight */
      elSpot = document.createElement('div');
      elSpot.className = 'mona-spot'; elSpot.setAttribute('aria-hidden', 'true');
      elSpot.innerHTML = '<span class="mona-spot__eti"></span>';
      document.body.appendChild(elSpot);

      /* Píldora del modo probar */
      elPill = document.createElement('div');
      elPill.className = 'mona-pill'; elPill.setAttribute('role', 'status');
      elPill.innerHTML = '<span class="mona-pill__ava">' + mariposa() + '</span>' +
        '<span class="mona-pill__txt"><b data-r="pt">Misión</b><span data-r="pd"></span></span>' +
        '<button type="button" class="mona-btn mona-btn--pri" data-a="volver">Volver</button>';
      document.body.appendChild(elPill);
      aislar(elPill);
      elPill.querySelector('[data-a="volver"]').addEventListener('click', function () { sClick(); reanudar(); });

      /* Botón flotante */
      elOrb = document.createElement('button');
      elOrb.type = 'button'; elOrb.className = 'mona-orb';
      elOrb.setAttribute('aria-label', 'Abrir a Mar, la guía ' + (SITIO ? 'del museo' : 'de la sala') + (T ? '' : ' (tecla ?)'));
      elOrb.innerHTML = mariposa() + '<span class="mona-orb__tip">Pregúntale a Mar' + (T ? '' : ' · ?') + '</span>';
      document.body.appendChild(elOrb);
      aislar(elOrb);
      /* la primera vez que se toca, Mar saluda y pregunta si quieres el recorrido; después abre directo */
      elOrb.addEventListener('click', function () { sClick(); if (SITIO) { abrir(); return; } if (fichaAbierta()) { mostrarPanel(); invitando = false; elPanel.classList.remove('mona--invita'); cambiarVista('chat'); return; } if (!guardado.fin && !(guardado.leccion > 0) && !yaSaludo) { yaSaludo = true; invitar(); } else abrir(); });
      aplicarNivelFx();
      try {
        var orbVisto = false;
        new MutationObserver(function () {
          var vis = elOrb.classList.contains('is-visible');
          if (vis && !orbVisto) setTimeout(function () { var c = centroDe(elOrb); if (c) chispas(c.x, c.y, 8); }, 520);
          orbVisto = vis;
        }).observe(elOrb, { attributes: true, attributeFilter: ['class'] });
      } catch (e) {}

      window.addEventListener('resize', function () { if (elSpot.classList.contains('is-activo')) mostrarObjetivo(false); });
    }

    /* ====================================================================
       8. RENDER DE LECCIONES
       ==================================================================== */
    function pintarSegmentos() {
      var segs = elPanel.querySelectorAll('.mona__seg');
      for (var i = 0; i < segs.length; i++) {
        segs[i].classList.toggle('is-actual', i === actual && vista === 'recorrido');
        segs[i].classList.toggle('is-visto', !!guardado.visto[LECCIONES[i].id]);
        segs[i].setAttribute('aria-selected', i === actual ? 'true' : 'false');
      }
    }
    function estado(txt) { var e = elPanel.querySelector('[data-r="estado"]'); if (e) e.textContent = txt; }

    function htmlMision(l) {
      if (!l.mision) return '';
      var hecha = !!guardado.misiones[l.mision];
      return '<div class="mona__mision' + (hecha ? ' is-hecha' : '') + '" data-r="mision">' +
        '<span class="mona__mision-ico">' + (hecha ? IC.ok : IC.meta) + '</span>' +
        '<div><b>' + (hecha ? 'Misión cumplida' : 'Misión') + '</b><span>' + MISIONES[l.mision].texto + '</span></div></div>';
    }

    function irA(i) {
      if (!elPanel) return;
      callarVoz();
      if (i >= TOTAL) { pintarFinal(); return; }
      var previo = actual;
      actual = Math.max(0, i);
      invitando = false;
      elPanel.classList.remove('mona--invita');
      if (vista === 'recorrido') elPanel.querySelector('[data-r="pie"]').hidden = false;
      var l = LECCIONES[actual];
      guardado.visto[l.id] = true; guardado.leccion = actual; guardar();
      sPaso();

      var v = elPanel.querySelector('[data-v="recorrido"]');
      var haciaDelante = actual >= previo;
      var hayPaso = !sinAnimacion() && fxNivel() !== 'baja' && !v.hidden && v.childNodes.length && elPanel.classList.contains('is-visible') && (Date.now() - tAbierto > 700);
      if (hayPaso) { fantasma(v, haciaDelante ? 'sig' : 'ant'); v.setAttribute('data-dir', haciaDelante ? 'sig' : 'ant'); }
      else v.removeAttribute('data-dir');
      v.innerHTML =
        '<div class="mona__meta"><span>' + l.cat + '</span><span>' + String(actual + 1).padStart(2, '0') + ' / ' + TOTAL + '</span></div>' +
        '<h3 class="mona__titulo">' + l.titulo + '</h3>' +
        '<div class="mona__ilus">' + (ILU[l.ilu] ? ILU[l.ilu]() : '') + '</div>' +
        '<div class="mona__burbuja" data-r="burbuja" title="Toca para mostrar todo el texto"></div>' +
        htmlMision(l) + (l.extra ? l.extra() : '');
      elPanel.querySelector('[data-r="cuerpo"]').scrollTop = 0;
      marcarTeclasHechas();

      var pie = elPanel.querySelector('[data-r="pie"]');
      pie.querySelector('[data-a="ant"]').disabled = actual === 0;
      pie.querySelector('[data-a="mostrar"]').disabled = !l.target;
      pie.querySelector('[data-a="probar"]').style.display = '';
      pie.querySelector('[data-a="voz"]').style.display = ('speechSynthesis' in window) ? '' : 'none';
      pie.querySelector('[data-a="sig"]').innerHTML = (actual === TOTAL - 1 ? 'Terminar' : 'Siguiente') + IC.der;

      estado('Lección ' + (actual + 1) + ' de ' + TOTAL + ' · ' + l.cat);
      pintarSegmentos();
      escribir(v.querySelector('[data-r="burbuja"]'), l.texto);
      mostrarObjetivo(false);
      if (hayPaso) {
        elPanel.classList.add('mona--paso');
        setTimeout(function () { if (elPanel) elPanel.classList.remove('mona--paso'); }, 900);
        setTimeout(function () {
          var c = centroDe(elPanel.querySelector('.mona__avatar'));
          if (c && elPanel.classList.contains('is-visible')) chispas(c.x, c.y, 6);
        }, 160);
      }
    }

    /* Máquina de escribir que respeta el HTML (negritas, listas, teclas) */
    function escribir(cont, html) {
      clearTimeout(tEscribir);
      cont.innerHTML = html;
      if (sinAnimacion()) { escribiendo = false; return; }
      var nodos = [], w = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT, null, false), n;
      while ((n = w.nextNode())) { nodos.push({ n: n, t: n.nodeValue }); n.nodeValue = ''; }
      var cursor = document.createElement('span'); cursor.className = 'mona__cursor'; cont.appendChild(cursor);
      var i = 0, j = 0, cuenta = 0;
      escribiendo = true;
      terminarEscritura = function () {
        clearTimeout(tEscribir);
        nodos.forEach(function (x) { x.n.nodeValue = x.t; });
        if (cursor.parentNode) cursor.parentNode.removeChild(cursor);
        escribiendo = false; terminarEscritura = null;
      };
      (function paso() {
        if (!escribiendo) return;
        var porVuelta = 3;
        while (porVuelta-- > 0 && i < nodos.length) {
          var x = nodos[i];
          if (j < x.t.length) { j++; x.n.nodeValue = x.t.slice(0, j); }
          else { i++; j = 0; }
        }
        if (i >= nodos.length) { terminarEscritura && terminarEscritura(); return; }
        if (++cuenta % 6 === 0) tono([[700 + Math.random() * 120, 0, 0.025]], 'sine', 0.012);
        tEscribir = setTimeout(paso, 14);
      })();
    }

    function leerLeccion() {
      if (vista !== 'recorrido' || actual >= TOTAL) return;
      var l = LECCIONES[actual], d = document.createElement('div');
      d.innerHTML = l.texto;
      var extra = l.id === 'accesibilidad' ? ' Pestañas: ' + A11Y.map(function (p) { return p.n + ': ' + p.d; }).join(' ') : '';
      hablar(l.titulo + '. ' + (d.textContent || '').replace(/\s+/g, ' ') + extra);
    }

    function pintarFinal() {
      actual = TOTAL; guardado.fin = true; guardar();
      sFin(); mostrarObjetivo(false, true);
      var nm = Object.keys(guardado.misiones).length, tm = Object.keys(MISIONES).length;
      var vistas = 0, total = 0;
      try { vistas = S3D.Progreso.cuantas(); total = S3D.Progreso.total(); } catch (e) {}
      var v = elPanel.querySelector('[data-v="recorrido"]');
      if (!sinAnimacion() && fxNivel() !== 'baja' && !v.hidden && v.childNodes.length && elPanel.classList.contains('is-visible')) { fantasma(v, 'sig'); v.setAttribute('data-dir', 'sig'); }
      v.innerHTML = '<div class="mona-final">' +
        '<div class="mona-final__sello">' + IC.trofeo + '</div>' +
        '<h3>¡Ya conoces la sala!</h3>' +
        '<p>Ahora sigue la mariposa y descubre cada historia del Archivo.</p>' +
        '<div class="mona-final__stats">' +
          '<div><b>' + TOTAL + '/' + TOTAL + '</b><small>Lecciones</small></div>' +
          '<div><b>' + nm + '/' + tm + '</b><small>Misiones</small></div>' +
          '<div><b>' + (total ? vistas + '/' + total : '—') + '</b><small>Obras vistas</small></div>' +
        '</div>' +
        '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' +
          '<button type="button" class="mona-btn" data-a="reiniciar">' + IC.reinicio + 'Repetir</button>' +
          '<button type="button" class="mona-btn" data-a="chat">' + IC.chat + 'Pregúntame</button>' +
        '</div></div>';
      var pie = elPanel.querySelector('[data-r="pie"]');
      pie.querySelector('[data-a="ant"]').disabled = false;
      pie.querySelector('[data-a="mostrar"]').disabled = true;
      pie.querySelector('[data-a="probar"]').style.display = 'none';
      pie.querySelector('[data-a="sig"]').innerHTML = '¡A explorar!' + IC.der;
      estado('Tutorial completado');
      pintarSegmentos();
      setTimeout(function () {
        var r = elPanel && elPanel.getBoundingClientRect();
        if (r && r.width && elPanel.classList.contains('is-visible')) {
          chispas(r.left + r.width / 2, r.top + 150, 24, 'conf');
        }
      }, 420);
    }

    function siguiente() { if (actual >= TOTAL) { cerrar(); return; } irA(actual + 1); }
    function anterior() { if (actual > 0) irA(Math.min(actual, TOTAL) - 1); }

    /* ====================================================================
       9. CHAT
       ==================================================================== */
    var chatIniciado = false;
    var SALUDOS = {
      nino: function () { return { r: '<p>¡Hola! 👋 Soy <strong>Mar</strong>, una mariposa 🦋 que cuida las historias de este museo.</p>' +
        (SITIO ? '<p>Aquí hay fotos, videos y cartas de cómo vivían las familias del valle hace muchos años. ¿Quieres entrar a una sala y explorarla como en un videojuego? 🎮</p>'
               : '<p>¡Esta sala es como un videojuego! 🎮 Sigue las <strong>huellas</strong> 👣 del piso y descubre las historias. Si no sabes algo, pregúntame.</p>'),
        ir: SITIO ? [['¡Sí, vamos a las salas!', 'salas.html']] : null }; },
      adolescente: function () { return { r: '<p>¡Qué tal! Soy <strong>Mar</strong> 🦋, la guía del museo.</p>' +
        (SITIO ? '<p>Aquí está la memoria del Valle de Teotihuacán: fotos, videos y cartas reales de las familias. Pregúntame lo que quieras o pídeme cambios («modo oscuro», «quita las animaciones»).</p>'
               : '<p>Sigue las huellas o pídeme «llévame a la siguiente obra». También te digo qué te falta para completar la sala.</p>') }; },
      mayor: function () { return { r: '<p>¡Qué gusto saludarte! Soy <strong>Mar</strong> 🦋, la guía del museo. Estoy para ayudarte en lo que necesites, paso a paso y sin prisa.</p>' +
        (SITIO ? '<p>Si quieres, puedo <strong>agrandar la letra</strong>, <strong>leerte en voz alta</strong> o <strong>llevarte a una sala</strong>. Solo escríbeme o toca uno de los botones de abajo.</p>'
               : '<p>Para caminar ' + (T ? 'usa el círculo de abajo a la izquierda' : 'usa las flechas del teclado') + '. Si prefieres no caminar, dime «llévame a la siguiente obra» y yo te llevo.</p>') }; }
    };
    function cambiarVista(v) {
      vista = v;
      elPanel.querySelectorAll('.mona__tab').forEach(function (t) { t.setAttribute('aria-selected', t.getAttribute('data-tab') === v ? 'true' : 'false'); });
      elPanel.querySelector('[data-v="recorrido"]').hidden = v !== 'recorrido';
      elPanel.querySelector('[data-v="chat"]').hidden = v !== 'chat';
      elPanel.querySelector('[data-r="pie"]').hidden = v !== 'recorrido';
      elPanel.querySelector('[data-r="sug"]').hidden = v !== 'chat';
      elPanel.querySelector('[data-r="form"]').hidden = v !== 'chat';
      pintarSegmentos();
      if (v === 'chat') {
        if (escribiendo && terminarEscritura) terminarEscritura();
        mostrarObjetivo(false, true);
        estado('En línea · pregúntame lo que quieras');
        if (!chatIniciado && MARX.restaurar(elPanel.querySelector('[data-v="chat"]'))) { chatIniciado = true; bajarChat(); }
        if (!chatIniciado) {
          chatIniciado = true;
          var saludoE = SALUDOS[etapa()];
          if (saludoE) mensajeMona(saludoE(), 300);
          else if (SITIO) mensajeMona(PAGINA === 'salas'
            ? { r: '<p>¡Hola! Soy <strong>Mar</strong> 🦋, la mariposa guía del museo. Aquí eliges tu sala: te digo cuáles están abiertas, por cuál empezar o te llevo directo.</p>' +
                '<p>También hago cambios por ti: «pon la letra más grande», «activa el modo oscuro», «quita las animaciones».</p>', ir: respSalas().ir }
            : { r: '<p>¡Hola! Soy <strong>Mar</strong> 🦋, la mariposa guía del museo. Pregúntame qué es el museo, qué salas hay o cómo se recorre, y te llevo a donde quieras.</p>' +
                '<p>También hago cambios por ti: «pon la letra más grande», «activa el modo oscuro», «quita las animaciones».</p>', ir: [['Ver las salas', 'salas.html']] }, 300);
          else mensajeMona({ r: '<p>¡Pregúntame lo que quieras sobre la sala o <strong>pídeme cambios</strong> y los hago por ti!</p>' +
            '<p>Por ejemplo: «pon la letra más grande», «activa el modo oscuro», «quita las animaciones», «baja la música», «quita la lluvia», «llévame a la siguiente obra».</p>' }, 300);
        }
        if (!T) setTimeout(function () { var i = elPanel.querySelector('.mona-form input'); if (i) i.focus(); }, 60);
      } else if (actual < TOTAL) {
        estado('Lección ' + (actual + 1) + ' de ' + TOTAL + ' · ' + LECCIONES[actual].cat);
      }
    }
    function bajarChat() { var c = elPanel.querySelector('[data-r="cuerpo"]'); c.scrollTop = c.scrollHeight; }
    function mensajeYo(txt, noGuardar) {
      var chat = elPanel.querySelector('[data-v="chat"]');
      var m = document.createElement('div'); m.className = 'mona-msj mona-msj--yo'; m.textContent = txt;
      chat.appendChild(m); bajarChat();
      if (!noGuardar) MARX.guardar(true, txt);
    }
    function mensajeMona(res, espera) {
      var chat = elPanel.querySelector('[data-v="chat"]');
      var pensando = document.createElement('div');
      pensando.className = 'mona-escribe'; pensando.innerHTML = '<i></i><i></i><i></i>';
      pensando.setAttribute('aria-hidden', 'true');
      chat.appendChild(pensando); bajarChat();
      estado('Escribiendo…');
      setTimeout(function () {
        if (pensando.parentNode) pensando.parentNode.removeChild(pensando);
        var m = document.createElement('div'); m.className = 'mona-msj mona-msj--mona';
        m.innerHTML = res.r;
        if (res.deshacer || res.opciones) {
          var accO = document.createElement('div'); accO.className = 'mona-msj__acciones';
          (res.opciones || []).forEach(function (op) {
            var bo = document.createElement('button'); bo.type = 'button'; bo.textContent = op.txt;
            bo.addEventListener('click', function () {
              sClick();
              accO.querySelectorAll('button').forEach(function (x) { x.disabled = true; });
              mensajeYo(op.txt);
              var r2 = null; try { r2 = op.fn(); } catch (e) {}
              if (r2) mensajeMona(r2, 380);
            });
            accO.appendChild(bo);
          });
          if (res.deshacer) {
            var bd = document.createElement('button'); bd.type = 'button'; bd.textContent = '↶ Deshacer';
            bd.addEventListener('click', function () {
              sClick(); bd.disabled = true; bd.textContent = 'Deshecho';
              try { res.deshacer(); } catch (e) {}
              mensajeMona({ r: '<p>Listo, lo dejé como estaba.</p>' }, 300);
            });
            accO.appendChild(bd);
          }
          m.appendChild(accO);
        }
        if (res.acciones && res.acciones.length) {
          var accX = document.createElement('div'); accX.className = 'mona-msj__acciones';
          res.acciones.forEach(function (a) {
            var bx = document.createElement('button'); bx.type = 'button'; bx.textContent = a.txt;
            bx.addEventListener('click', function () { sClick(); a.fn(); });
            accX.appendChild(bx);
          });
          m.appendChild(accX);
        }
        if (res.cerrarLuego) setTimeout(function () { if (elPanel && elPanel.classList.contains('is-visible')) cerrar(); }, 1100);
        if (res.ir && res.ir.length) {
          var accI = document.createElement('div'); accI.className = 'mona-msj__acciones';
          res.ir.forEach(function (x) {
            var bi = document.createElement('button'); bi.type = 'button'; bi.textContent = x[0];
            bi.addEventListener('click', function () { sClick(); if (x[1].charAt(0) === '#') irSeccion(x[1].slice(1)); else { cerrar(); irA_pagina(x[1]); } });
            accI.appendChild(bi);
          });
          m.appendChild(accI);
        }
        if (res.bienvenida && window.FocineBienvenida && typeof window.FocineBienvenida.abrir === 'function') {
          var accB = document.createElement('div'); accB.className = 'mona-msj__acciones';
          var bb = document.createElement('button'); bb.type = 'button'; bb.textContent = 'Contestar las preguntas';
          bb.addEventListener('click', function () { sClick(); cerrar(); setTimeout(function () { try { window.FocineBienvenida.abrir(true); } catch (e) {} }, 120); });
          accB.appendChild(bb); m.appendChild(accB);
        }
        if (res.l || res.t || res.a11y || res.a11yTodo) {
          var acc = document.createElement('div'); acc.className = 'mona-msj__acciones';
          var boton = function (txt, fn) {
            var b = document.createElement('button'); b.type = 'button'; b.textContent = txt;
            b.addEventListener('click', function () { sClick(); fn(); });
            acc.appendChild(b);
          };
          if (res.a11yTodo) {
            A11Y.forEach(function (p) { boton(p.n, function () { llevarA11y(p.id, ''); }); });
          }
          if (res.a11y) {
            boton(res.a11y[1] ? 'Llévame ahí' : 'Abrir «' + pestA11y(res.a11y[0]).n + '»', function () { llevarA11y(res.a11y[0], res.a11y[1]); });
          }
          if (res.a11yPest) {
            boton('Ver toda la pestaña', function () { a11ySel = res.a11yPest; cambiarVista('recorrido'); irA(indicePorId('accesibilidad')); });
          }
          if (res.t && !res.a11y && !res.a11yTodo) {
            var b1 = document.createElement('button'); b1.type = 'button'; b1.textContent = 'Muéstrame dónde';
            b1.addEventListener('click', function () { sClick(); resaltar(res.t, 'Aquí', true); });
            acc.appendChild(b1);
          }
          if (res.l && indicePorId(res.l) !== -1 && !res.a11yPest) {
            var b2 = document.createElement('button'); b2.type = 'button'; b2.textContent = 'Ver la lección';
            b2.addEventListener('click', function () { sClick(); cambiarVista('recorrido'); irA(indicePorId(res.l)); });
            acc.appendChild(b2);
          }
          m.appendChild(acc);
        }
        chat.appendChild(m); bajarChat(); sMensaje();
        try {
          var cop = m.cloneNode(true); cop.querySelectorAll('.mona-msj__acciones').forEach(function (x) { x.remove(); });
          if (!res.noGuardar) { MARX.guardar(false, cop.innerHTML); MARX.leerMensaje(m); }
        } catch (e) {}
        estado('En línea · pregúntame lo que quieras');
      }, espera != null ? espera : Math.min(1300, 450 + res.r.length * 2));
    }
    /* ====================================================================
       9b. ÓRDENES: «pon la letra más grande», «quita las animaciones»…
       Mar hace el cambio con las funciones que ya existen (FocineA11y y la sala)
       y ofrece «Deshacer». No es una IA: reconoce verbos y palabras clave.
       ==================================================================== */
    var V_ON = ['pon', 'ponme', 'ponle', 'poner', 'pongas', 'activa', 'activar', 'activame', 'enciende', 'encender', 'prende', 'prender', 'muestra', 'mostrar', 'muestrame', 'usa', 'usar', 'agrega', 'quiero', 'necesito', 'dame', 'habilita', 'haz', 'hazme', 'deja', 'dejame'];
    var V_OFF = ['quita', 'quitar', 'quitame', 'quites', 'apaga', 'apagar', 'apagame', 'desactiva', 'desactivar', 'oculta', 'ocultar', 'esconde', 'sin', 'elimina', 'deshabilita', 'retira', 'silencia', 'silenciar', 'mutea', 'calla', 'no'];
    var V_UP = ['sube', 'subir', 'subele', 'aumenta', 'aumentar', 'agranda', 'agrandar', 'amplia', 'ampliar', 'mas', 'incrementa', 'acelera'];
    var V_DOWN = ['baja', 'bajar', 'bajale', 'reduce', 'reducir', 'disminuye', 'achica', 'achicar', 'menos', 'frena'];
    var V_SET = ['cambia', 'cambiar', 'cambiame', 'ajusta', 'ajustar', 'ajustame', 'configura', 'modifica', 'alterna'];
    var V_OPEN = ['abre', 'abrir', 'abreme', 'llevame', 'lleva', 'entra', 'entrame', 'entrar', 'pasame', 'inicia', 'iniciar', 'empieza', 'empezar', 'comienza', 've', 'ir', 'toma', 'tomame', 'juega', 'jugar'];
    var V_RESET = ['restablece', 'restablecer', 'reinicia', 'resetea', 'como estaba', 'todo normal', 'valores originales', 'deshaz todos'];
    var PREGUNTA = /^(donde|como|que|cual|cuales|para que|por que|sabes|hay|existe|cuando|quien)\b/;

    function tiene(q, lista) {
      for (var i = 0; i < lista.length; i++) if (q.indexOf(' ' + lista[i] + ' ') !== -1) return true;
      return false;
    }
    function puntuar(q, keys) {
      var p = 0;
      keys.forEach(function (k) {
        var nk = normalizar(k);
        if (q.indexOf(' ' + nk) !== -1) p = Math.max(p, nk.length + (nk.indexOf(' ') !== -1 ? 4 : 0));
      });
      return p;
    }
    /* busca un valor por sus palabras (las listas largas primero: «muy grande» antes que «grande») */
    function valorEn(q, ops) {
      var mejor = null, largo = 0;
      Object.keys(ops).forEach(function (v) {
        ops[v].forEach(function (w) {
          var nw = normalizar(w);
          if (q.indexOf(' ' + nw) !== -1 && nw.length > largo) { largo = nw.length; mejor = v; }
        });
      });
      return mejor;
    }
    function A11yListo() { return !!(window.FocineA11y && typeof window.FocineA11y.poner === 'function'); }
    function fotoA11y() { try { return window.FocineA11y.estado(); } catch (e) { return null; } }
    function restaurarA11y(f) {
      var A = window.FocineA11y; if (!A || !f) return;
      try {
        var ahora = A.estado();
        Object.keys(f.profiles || {}).forEach(function (k) {
          if (!!(ahora.profiles || {})[k] !== !!f.profiles[k]) A.perfil(k, !!f.profiles[k]);
        });
        ahora = A.estado();
        Object.keys(f).forEach(function (k) {
          if (k === 'profiles' || k === 'pestana' || k === 'animaciones' || /Open$/.test(k) || k === 'zoom' || k === 'espaciado' || k === 'saturacion') return;
          if (JSON.stringify(ahora[k]) !== JSON.stringify(f[k])) A.poner(k, f[k]);
        });
        if (f.animaciones && A.estado().animaciones !== f.animaciones) A.poner('animaciones', f.animaciones);
      } catch (e) {}
    }
    function deshacerA11y(f) { return function () { restaurarA11y(f); }; }

    /* --- Catálogo de lo que Mar sabe cambiar --- */
    var NIV = {
      texto: { n: 'Tamaño del texto', max: 3, et: ['Normal', 'Grande', 'Muy grande', 'Máximo'], k: ['letra', 'letras', 'texto', 'tamano de letra', 'tamano de la letra', 'tamano del texto'],
        ops: { 0: ['normal', 'chica', 'pequena', 'original'], 1: ['grande'], 2: ['muy grande'], 3: ['maximo', 'maxima', 'enorme', 'lo mas grande', 'gigante'] } },
      espacio: { n: 'Espacio entre letras', max: 2, et: ['Normal', 'Amplio', 'Muy amplio'], k: ['espacio entre letras', 'espaciado', 'separacion de letras', 'separa las letras'],
        ops: { 0: ['normal'], 1: ['amplio'], 2: ['muy amplio'] } },
      renglon: { n: 'Espacio entre renglones', max: 2, et: ['Normal', 'Amplio', 'Muy amplio'], k: ['renglones', 'interlineado', 'espacio entre renglones'],
        ops: { 0: ['normal'], 1: ['amplio'], 2: ['muy amplio'] } },
      ancho: { n: 'Largo de los renglones', max: 2, et: ['Normal', 'Medio', 'Corto'], k: ['largo de los renglones', 'renglones cortos', 'renglones mas cortos', 'ancho del texto'],
        ops: { 0: ['normal', 'largo'], 1: ['medio'], 2: ['corto', 'cortos'] } },
      camara: { n: 'Giro de la cámara', max: 2, et: ['Lento', 'Normal', 'Rápido'], k: ['camara', 'giro', 'girar', 'gira', 'sensibilidad'],
        ops: { 0: ['lento', 'lenta', 'despacio'], 1: ['normal'], 2: ['rapido', 'rapida'] } },
      paso: { n: 'Velocidad al caminar', max: 2, et: ['Lenta', 'Normal', 'Rápida'], k: ['caminar', 'camina', 'camino', 'velocidad al caminar', 'velocidad de caminar', 'paso'],
        ops: { 0: ['lento', 'lenta', 'despacio'], 1: ['normal'], 2: ['rapido', 'rapida'] } },
      tiempo: { n: 'Tiempo para leer los avisos', max: 2, et: ['Normal', 'El doble', 'Sin prisa'], k: ['tiempo de los avisos', 'tiempo para leer', 'avisos', 'tiempo de avisos'],
        ops: { 0: ['normal'], 1: ['doble'], 2: ['sin prisa', 'mucho tiempo'] } }
    };
    var VOL = {
      volGeneral: { n: 'Volumen general', k: ['volumen', 'volumen general', 'todo el volumen'] },
      volMusica: { n: 'Música de época', k: ['volumen de la musica', 'sonido de la musica', 'musica', 'radio', 'radios', 'melodias', 'cancion', 'canciones'] },
      volAmbiente: { n: 'Ambiente y paisaje', k: ['volumen del ambiente', 'sonido del ambiente', 'ambiente', 'paisaje', 'pajaros', 'viento', 'campanas'] },
      volEfectos: { n: 'Efectos: pasos, puertas y objetos', k: ['volumen de los efectos', 'sonido de los pasos', 'sonido de pasos', 'efectos de sonido', 'efectos', 'pasos', 'ruido de pasos', 'puertas'] },
      volAvisos: { n: 'Avisos y sonidos de botones', k: ['volumen de los avisos', 'avisos sonoros', 'sonidos de botones', 'sonido de botones', 'clics', 'sonido de los botones'] },
      volVoces: { n: 'Testimonios, videos y audios', k: ['volumen de los videos', 'volumen de los testimonios', 'testimonios', 'videos', 'audios', 'voces'] }
    };
    var VOL_ET = ['Apagado', 'Bajo', 'Medio', 'Alto', 'Máximo'];
    var BOOL = {
      contrasteAlto: { n: 'Más contraste', k: ['contraste', 'alto contraste', 'mas contraste'] },
      contrasteOscuro: { n: 'Modo oscuro', k: ['modo oscuro', 'tema oscuro', 'fondo oscuro', 'modo noche', 'oscuro'] },
      lupa: { n: 'Lupa de texto', k: ['lupa'] },
      decorativas: { n: 'Quitar adornos', k: ['adornos', 'decoracion', 'texturas'], inv: true },
      resaltado: { n: 'Marcar el texto', k: ['marcar el texto', 'marcar texto', 'resaltado', 'resaltar texto', 'resalta el texto'] },
      enlaces: { n: 'Resaltar enlaces', k: ['enlaces', 'links', 'vinculos', 'resaltar enlaces'] },
      toque: { n: 'Botones grandes', k: ['botones grandes', 'botones mas grandes', 'botones'] },
      grosor: { n: 'Letra más gruesa', k: ['letra gruesa', 'letra mas gruesa', 'negrita', 'grosor', 'gruesa'] },
      audio: { n: 'Leer en voz alta', k: ['leer en voz alta', 'lector', 'lector de pantalla', 'voz alta', 'que me lea', 'lea en voz'] },
      barrido: { n: 'Usar con un solo botón', k: ['un solo boton', 'una sola tecla', 'barrido'] },
      botonGrande: { n: 'Botón del menú grande', k: ['boton del menu grande', 'boton de accesibilidad grande', 'boton del menu mas grande'] },
      pasos: { n: 'Ir de obra en obra', k: ['obra en obra', 'sin caminar', 'botones de anterior y siguiente'] },
      silencio: { n: 'Silenciar sonidos', k: ['silencio', 'sonido', 'sonidos', 'todo el sonido', 'mute'], inv: true },
      verFps: { n: 'Ver cuadros por segundo', k: ['fps', 'cuadros por segundo'] },
      quitarPlantas: { n: 'Plantas de afuera', k: ['plantas', 'magueyes', 'nopales', 'pirules'], inv: true },
      quitarLuces: { n: 'Haces de luz, bruma y polvo', k: ['bruma', 'polvo', 'haces de luz', 'haces', 'neblina'], inv: true },
      quitarVisitantes: { n: 'Visitantes de otra época', k: ['visitantes', 'fantasmas', 'personas de otra epoca', 'figuras'], inv: true },
      quitarBrillos: { n: 'Brillos de las fotos', k: ['brillos', 'reflejos', 'neon', 'barniz'], inv: true },
      quitarClima: { n: 'Lluvia y clima', k: ['lluvia', 'clima', 'niebla', 'relampagos'], inv: true },
      quitarAnimales: { n: 'Animales', k: ['animales', 'golondrinas', 'gato', 'pajaros de afuera'], inv: true }
    };
    var ENUM = {
      color: { n: 'Color', k: ['color', 'colores', 'saturacion', 'blanco y negro', 'grises'], arriba: 'alta', abajo: 'baja', apagar: 'normal',
        ops: { grises: ['grises', 'gris', 'blanco y negro', 'sin color'], baja: ['suave', 'suaves', 'tenue', 'menos color', 'apagados'], normal: ['normal', 'original'], alta: ['vivo', 'vivos', 'intenso', 'intensos', 'mas color', 'saturado'] },
        et: { grises: 'Grises', baja: 'Suave', normal: 'Normal', alta: 'Vivo' } },
      tema: { n: 'Fondo para leer', k: ['fondo para leer', 'fondo', 'fondo crema', 'fondo amarillo', 'fondo azul'], encender: 'crema', apagar: 'no',
        ops: { no: ['original', 'normal', 'sin fondo'], crema: ['crema'], amarillo: ['amarillo'], azul: ['azul'] },
        et: { no: 'Original', crema: 'Crema', amarillo: 'Amarillo suave', azul: 'Azul claro' } },
      colorBlind: { n: 'Filtros de color', k: ['filtro', 'filtros', 'filtro de color', 'filtros de color', 'daltonismo', 'protanopia', 'deuteranopia', 'tritanopia', 'monocromia'], apagar: 'none',
        ops: { none: ['ninguno', 'sin filtro', 'estandar', 'normal'], protanopia: ['protanopia', 'rojo', 'rojos'], deuteranopia: ['deuteranopia', 'verde', 'verdes'], tritanopia: ['tritanopia', 'azul', 'azules', 'amarillo'], achromatopsia: ['monocromia', 'acromatopsia'] },
        et: { none: 'Sin filtro', protanopia: 'Protanopia (rojos)', deuteranopia: 'Deuteranopia (verdes)', tritanopia: 'Tritanopia (azul y amarillo)', achromatopsia: 'Monocromía' } },
      font: { n: 'Tipo de letra', k: ['tipo de letra', 'fuente', 'tipografia', 'opendyslexic', 'letra para dislexia', 'letra de dislexia', 'letra serif', 'letra sans'], apagar: 'default',
        ops: { 'default': ['normal', 'estandar', 'original'], opendyslexic: ['opendyslexic', 'dislexia'], sans: ['sans'], serif: ['serif', 'clasica'] },
        et: { 'default': 'Estándar', opendyslexic: 'OpenDyslexic', sans: 'Sans-serif', serif: 'Serif clásica' } },
      cursor: { n: 'Tamaño del cursor', k: ['cursor', 'flecha del mouse', 'puntero', 'raton', 'mouse'], encender: 'grande', apagar: 'normal', escala: ['normal', 'grande', 'extragrande'],
        ops: { normal: ['normal'], grande: ['grande'], extragrande: ['extragrande', 'extra grande', 'enorme', 'muy grande'] },
        et: { normal: 'Normal', grande: 'Grande', extragrande: 'Extragrande' } },
      guia: { n: 'Guía de lectura', k: ['guia de lectura', 'guia', 'regla', 'mascara'], encender: 'regla', apagar: 'no',
        ops: { no: ['apagada', 'sin guia'], regla: ['regla'], mascara: ['mascara'] },
        et: { no: 'Apagada', regla: 'Regla', mascara: 'Máscara' } },
      calidad: { n: 'Calidad de la sala 3D', k: ['calidad', 'graficos', 'resolucion'], arriba: 'alta', abajo: 'baja', apagar: 'auto', escala: ['baja', 'media', 'alta'],
        ops: { auto: ['automatica', 'auto'], alta: ['alta'], media: ['media'], baja: ['baja', 'ligera', 'fluida'] },
        et: { auto: 'Automática', alta: 'Alta', media: 'Media', baja: 'Baja' } },
      boton: { n: 'Lugar del botón de accesibilidad', k: ['boton de accesibilidad', 'lugar del boton', 'boton del menu de accesibilidad'], apagar: 'auto',
        ops: { auto: ['automatico'], izq: ['izquierda'], der: ['derecha'] },
        et: { auto: 'Automático', izq: 'Izquierda', der: 'Derecha' } },
      animaciones: { n: 'Animaciones', k: ['animaciones', 'animacion', 'movimientos de la pagina'], encender: 'max', apagar: 'nada', escala: ['nada', 'pocas', 'media', 'max'],
        ops: { max: ['maximas', 'todas', 'completas'], media: ['medias'], pocas: ['pocas', 'poquitas'], nada: ['nada', 'ninguna', 'cero'] },
        et: { max: 'Máximas', media: 'Medias', pocas: 'Pocas', nada: 'Nada' } }
    };
    var PERF = {
      motora: { n: 'Moverme con menos esfuerzo', k: ['moverme con menos esfuerzo', 'perfil motor', 'discapacidad motora', 'movilidad reducida', 'silla de ruedas'] },
      ceguera: { n: 'Escuchar el museo', k: ['escuchar el museo', 'perfil de ceguera', 'modo ciego', 'ceguera'] },
      daltonismo: { n: 'Ajustar los colores', k: ['ajustar los colores', 'perfil de daltonismo', 'modo daltonico', 'soy daltonico'] },
      dislexia: { n: 'Leer con más comodidad', k: ['leer con mas comodidad', 'perfil de dislexia', 'modo dislexia', 'soy dislexico'] },
      vision: { n: 'Ver todo más grande', k: ['ver todo mas grande', 'baja vision', 'vista cansada', 'perfil de vision'] },
      movimiento: { n: 'Menos movimiento', k: ['menos movimiento', 'perfil de movimiento', 'modo sin mareo', 'mareo', 'me mareo'] },
      concentracion: { n: 'Enfocarme mejor', k: ['enfocarme mejor', 'modo concentracion', 'concentracion', 'enfocarme'] },
      mayores: { n: 'Todo más claro y sencillo', k: ['todo mas claro y sencillo', 'adulto mayor', 'personas mayores', 'modo sencillo'] },
      sordera: { n: 'Leer en lugar de escuchar', k: ['leer en lugar de escuchar', 'perfil de sordera', 'sordera', 'soy sordo', 'soy sorda'] }
    };
    function sonidoSalaOn() { var b = $('.mm-sonido'); return b ? b.getAttribute('aria-pressed') !== 'false' : true; }
    function mapaOn() { return !document.documentElement.classList.contains('mm-mapa-oculto'); }
    function llamar(obj, fn) { try { if (obj && typeof obj[fn] === 'function') { obj[fn](); return true; } } catch (e) {} return false; }
    var SALA = {
      mapa: { n: 'Mapa de la sala', k: ['mapa', 'minimapa'], estado: mapaOn, cambiar: function () { return llamar(S3D.Mapa, 'alternar'); } },
      ambiental: { n: 'Sonido ambiental', k: ['sonido ambiental', 'sonido de fondo', 'sonidos de la sala', 'ambiental'], estado: sonidoSalaOn, cambiar: function () { return llamar(S3D.Sonido, 'alternar'); } },
      pelicula: { n: 'Película antigua', k: ['pelicula', 'pelicula antigua', 'sepia', 'cine antiguo', 'grano'],
        estado: function () { try { return !!S3D.Visitas.pelicula(); } catch (e) { return false; } }, cambiar: function () { return llamar(S3D.Visitas, 'alternarPelicula'); } },
      pantalla: { n: 'Pantalla completa', k: ['pantalla completa', 'fullscreen', 'toda la pantalla'],
        estado: function () { return !!document.fullscreenElement; },
        cambiar: function () {
          try {
            if (document.fullscreenElement) document.exitFullscreen();
            else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else return false;
            return true;
          } catch (e) { return false; }
        } }
    };
    var ABRIR = {
      siguiente: { n: 'la siguiente obra', k: ['siguiente obra', 'siguiente foto', 'siguiente parada', 'la siguiente', 'la que sigue', 'proxima obra'], f: function () { return llamar(S3D.Rumbo, 'llevar'); }, txt: 'Te llevé frente a la siguiente obra.' },
      lista: { n: 'la lista de obras', k: ['lista de obras', 'lista', 'indice'], f: function () { return llamar(S3D.Indice, 'abrir'); } },
      tiempo: { n: 'la línea del tiempo', k: ['linea del tiempo', 'cronologia'], f: function () { return llamar(S3D.Conexiones, 'tiempo'); } },
      juegos: { n: 'los juegos', k: ['juegos', 'juego', 'rompecabezas'], f: function () { return llamar(S3D.Juegos, 'abrir'); } },
      boleto: { n: 'tu boleto', k: ['boleto', 'ticket'], f: function () { return llamar(S3D.Vida, 'boleto'); } },
      rutas: { n: 'las rutas por tema', k: ['rutas', 'rutas por tema'], f: function () { return llamar(S3D.Visitas, 'rutas'); } },
      guiado: { n: 'el recorrido guiado', k: ['recorrido guiado', 'visita guiada', 'guiado', 'tour'], f: function () { llamar(S3D.Sonido, 'iniciar'); return llamar(S3D.Recorrido, 'continuar'); } },
      recuerdo: { n: 'la foto del recuerdo', k: ['foto del recuerdo', 'captura de pantalla', 'toma una foto'], f: function () { return !!(S3D.CONFIG && S3D.CONFIG.fotoRecuerdo) && llamar(S3D.Escena, 'foto'); } },
      menu: { n: 'el menú de la sala', k: ['menu de la sala', 'menu'], f: function () { return llamar(S3D.Menu, 'abrir'); } },
      a11y: { n: 'el menú de accesibilidad', k: ['menu de accesibilidad', 'accesibilidad'], f: function () { if (!A11yListo()) return false; setTimeout(function () { try { window.FocineA11y.abrir(); } catch (e) {} }, 40); return true; } }
    };

    if (SITIO) {
      Object.keys(SALA).forEach(function (k) { if (k !== 'pantalla') delete SALA[k]; });
      ABRIR = {
        a11y: ABRIR.a11y,
        salas: { n: 'la página de Salas', k: ['salas', 'todas las salas', 'pagina de salas', 'las salas'], f: function () { if (PAGINA === 'salas') { window.scrollTo(0, 0); return true; } return irA_pagina('salas.html'); }, txt: 'Vamos a Salas.' },
        inicio: { n: 'el inicio', k: ['inicio', 'portada', 'pagina principal'], f: function () { if (PAGINA === 'inicio') { window.scrollTo(0, 0); return true; } return irA_pagina('index.html'); }, txt: 'Vamos al inicio.' },
        territorio: { n: 'Territorio e identidad', k: ['territorio', 'municipios', 'pueblos'], f: function () { return irSeccion('territorios'); }, txt: 'Te llevé a Territorio e identidad.' },
        historia: { n: 'Historia 1905–1990', k: ['historia'], f: function () { return irSeccion('historia'); }, txt: 'Te llevé a Historia 1905–1990.' },
        fiestas: { n: 'Fiestas y ferias', k: ['fiestas', 'ferias', 'celebraciones'], f: function () { return irSeccion('fiestas'); }, txt: 'Te llevé a Fiestas y ferias.' },
        archivo: { n: 'El archivo', k: ['archivo', 'rescate'], f: function () { return irSeccion('archivo'); }, txt: 'Te llevé a El archivo.' },
        fundacion: { n: 'Las fundaciones', k: ['fundaciones', 'fundacion'], f: function () { return irSeccion('fundacion'); }, txt: 'Te llevé a las fundaciones.' },
        recorrer: { n: 'Cómo recorrer el museo', k: ['como recorrer', 'como se recorre'], f: function () { return irSeccion('recorrer'); }, txt: 'Te llevé a Cómo recorrer el museo.' },
        bienvenida: { n: 'las preguntas de bienvenida', k: ['preguntas de bienvenida', 'bienvenida', 'cuestionario'],
          f: function () { if (!window.FocineBienvenida) return false; setTimeout(function () { cerrar(); try { window.FocineBienvenida.abrir(true); } catch (e) {} }, 60); return true; } }
      };
      salasDelMuseo().forEach(function (x) {
        if (!x.abierta) return;
        ABRIR['sala' + x.id] = { n: 'la Sala ' + romano(x.id), k: ['sala ' + x.id, 'sala ' + romano(x.id).toLowerCase(), 'la ' + x.id, normalizar(x.nombre)],
          f: function () { return irA_pagina('sala-3d.html?sala=' + x.id); }, txt: 'Vamos a la Sala ' + romano(x.id) + ' · ' + x.nombre + '.' };
      });
    }

    /* Decide qué quiso decir: el objetivo con más puntos gana */
    function buscarObjetivo(q) {
      var mejor = null, max = 0;
      function probarGrupo(tipo, grupo) {
        Object.keys(grupo).forEach(function (id) {
          var p = puntuar(q, grupo[id].k);
          if (p > max) { max = p; mejor = { tipo: tipo, id: id, d: grupo[id] }; }
        });
      }
      probarGrupo('nivel', NIV); probarGrupo('vol', VOL); probarGrupo('bool', BOOL); probarGrupo('enum', ENUM);
      probarGrupo('perfil', PERF); probarGrupo('sala', SALA); probarGrupo('abrir', ABRIR);
      return mejor;
    }

    function listo(txt, deshacer, extra) { return { r: '<p>✅ ' + txt + '</p>', deshacer: deshacer, orden: true, opciones: extra }; }
    function noPude(txt) { return { r: '<p>' + txt + '</p>', orden: true }; }
    function sinMenu() { return noPude('El menú de accesibilidad todavía está cargando. Inténtalo en un momento.'); }

    function aplicarNivel(id, v) {
      var d = NIV[id], f = fotoA11y(); if (!f) return sinMenu();
      v = Math.max(0, Math.min(d.max, v));
      if (f[id] === v) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + d.et[v] + '</strong>.');
      window.FocineA11y.poner(id, v);
      return listo('<strong>' + d.n + '</strong>: ' + d.et[v] + '.', deshacerA11y(f));
    }
    function aplicarVol(id, v) {
      var d = VOL[id], f = fotoA11y(); if (!f) return sinMenu();
      v = Math.max(0, Math.min(4, v));
      if (f[id] === v) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + VOL_ET[v] + '</strong>.');
      window.FocineA11y.poner(id, v);
      if (v > 0 && f.silencio) window.FocineA11y.poner('silencio', false);
      return listo('<strong>' + d.n + '</strong>: ' + VOL_ET[v] + '.', deshacerA11y(f));
    }
    function aplicarBool(id, v) {
      var d = BOOL[id], f = fotoA11y(); if (!f) return sinMenu();
      if (!!f[id] === v) {
        return noPude(d.inv ? ('<strong>' + d.n + '</strong> ya ' + (v ? 'estaban quitados' : 'están puestos') + '.') : ('<strong>' + d.n + '</strong> ya estaba ' + (v ? 'activado' : 'apagado') + '.'));
      }
      window.FocineA11y.poner(id, v);
      var txt = id === 'silencio' ? (v ? 'Silencié todos los sonidos (la lectura en voz alta sigue).' : 'Volví a encender los sonidos.')
        : d.inv ? (v ? 'Quité: <strong>' + d.n + '</strong>.' : 'Volví a poner: <strong>' + d.n + '</strong>.')
        : (v ? 'Activé <strong>' + d.n + '</strong>.' : 'Apagué <strong>' + d.n + '</strong>.');
      return listo(txt, deshacerA11y(f));
    }
    function aplicarEnum(id, v) {
      var d = ENUM[id], f = fotoA11y(); if (!f) return sinMenu();
      var actualV = id === 'animaciones' ? f.animaciones : f[id];
      if (actualV === v) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + d.et[v] + '</strong>.');
      window.FocineA11y.poner(id, v);
      return listo('<strong>' + d.n + '</strong>: ' + d.et[v] + '.', deshacerA11y(f));
    }
    function opcionesEnum(id) {
      var d = ENUM[id];
      return { r: '<p>¿Cómo quieres <strong>' + d.n + '</strong>?</p>', orden: true,
        opciones: Object.keys(d.et).map(function (v) { return { txt: d.et[v], fn: function () { return aplicarEnum(id, v); } }; }) };
    }
    function opcionesNivel(id) {
      var d = NIV[id];
      return { r: '<p>¿Cómo quieres <strong>' + d.n + '</strong>?</p>', orden: true,
        opciones: d.et.map(function (t, i) { return { txt: t, fn: function () { return aplicarNivel(id, i); } }; }) };
    }

    function ejecutarOrden(texto) {
      var q = ' ' + normalizar(texto).replace(/^(oye |mar |mona |porfa |por favor |puedes |podrias |me puedes |me podrias )+/, '') + ' ';
      q = q.replace(/ por favor /g, ' ');
      if (PREGUNTA.test(q.trim())) return null;
      if (puntuar(q, ['detener todo', 'deten todo', 'para todo', 'parar todo', 'congela todo', 'detenlo todo'])) {
        var fd = fotoA11y(); if (!fd) return sinMenu();
        try { window.FocineA11y.detenerTodo(); } catch (e) {}
        return listo('Detuve animaciones, videos y sonido.', deshacerA11y(fd));
      }
      /* «sin prisa», «sin filtro»… son valores, no la orden «quitar» */
      var qd = q.replace(/ sin (prisa|filtro|fondo|color|guia|caminar) /g, ' ');
      var dir = tiene(qd, V_RESET) ? 'reset' : tiene(qd, V_UP) ? 'up' : tiene(qd, V_DOWN) ? 'down' : tiene(qd, V_OFF) ? 'off'
        : tiene(qd, V_OPEN) ? 'open' : tiene(qd, V_ON) ? 'on' : tiene(qd, V_SET) ? 'set' : null;
      if (!dir) return null;

      /* acciones de todo el menú */
      if (dir === 'reset' || puntuar(q, ['restablece todo', 'restablecer todo', 'quita todos los ajustes', 'borra mis ajustes'])) {
        var f0 = fotoA11y(); if (!f0) return sinMenu();
        try { window.FocineA11y.restablecer(); } catch (e) {}
        return listo('Restablecí todos los ajustes de accesibilidad.', deshacerA11y(f0));
      }
      if (puntuar(q, ['velocidad de la voz', 'volumen de la voz', 'voz mas rapida', 'voz mas lenta', 'voz mas fuerte', 'voz mas baja'])) {
        var pa = puntuar(q, ['volumen de la voz', 'voz mas fuerte', 'voz mas baja']) ? 'Volumen de la voz' : 'Velocidad de la voz';
        return { r: '<p>Eso se ajusta en <strong>Accesibilidad › Leer › ' + pa + '</strong>. Te llevo.</p>', orden: true, a11y: ['leer', pa] };
      }

      var o = buscarObjetivo(q);
      if (!o) return null;
      var d = o.d, f, v;

      if (o.tipo === 'nivel') {
        f = fotoA11y(); if (!f) return sinMenu();
        var cur = f[o.id] | 0, val = valorEn(q, d.ops);
        if (val !== null) {
          v = +val;
          if (dir === 'up' && v <= cur) v = cur + 1;
          if (dir === 'down' && v >= cur) v = cur - 1;
        } else if (dir === 'up') v = cur + 1;
        else if (dir === 'down') v = cur - 1;
        else if (dir === 'off') v = (o.id === 'camara' || o.id === 'paso') ? 1 : 0;
        else if (dir === 'on') v = Math.max(cur, 1);
        else return opcionesNivel(o.id);
        if (v > d.max || v < 0) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + d.et[cur] + '</strong>; no puede ' + (v > d.max ? 'subir' : 'bajar') + ' más.');
        return aplicarNivel(o.id, v);
      }
      if (o.tipo === 'vol') {
        f = fotoA11y(); if (!f) return sinMenu();
        var cv = f[o.id] == null ? 4 : f[o.id];
        v = dir === 'up' ? cv + 1 : dir === 'down' ? cv - 1 : dir === 'off' ? 0 : (cv === 0 ? 3 : 4);
        if (v > 4 || v < 0) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + VOL_ET[cv] + '</strong>.');
        return aplicarVol(o.id, v);
      }
      if (o.tipo === 'bool') {
        if (o.id === 'silencio' && (dir === 'up' || dir === 'down')) {   /* «sube / baja el sonido» = volumen general */
          f = fotoA11y(); if (!f) return sinMenu();
          var g = f.volGeneral == null ? 4 : f.volGeneral;
          if (dir === 'up' && f.silencio) { window.FocineA11y.poner('silencio', false); return listo('Volví a encender los sonidos.', deshacerA11y(f)); }
          return aplicarVol('volGeneral', g + (dir === 'up' ? 1 : -1));
        }
        f = fotoA11y(); if (!f) return sinMenu();
        var encender = dir === 'off' ? false : (dir === 'set' ? !f[o.id] : true);
        if (d.inv && dir !== 'set') encender = dir === 'off';
        return aplicarBool(o.id, encender);
      }
      if (o.tipo === 'enum') {
        f = fotoA11y(); if (!f) return sinMenu();
        var ev = valorEn(q, d.ops), ca = o.id === 'animaciones' ? f.animaciones : f[o.id];
        if (ev === null) {
          if ((dir === 'up' || dir === 'down') && d.escala) {
            var i = d.escala.indexOf(ca); if (i < 0) i = dir === 'up' ? 0 : d.escala.length - 1;
            i += dir === 'up' ? 1 : -1;
            if (i < 0 || i >= d.escala.length) return noPude('<strong>' + d.n + '</strong> ya está en <strong>' + d.et[ca] + '</strong>.');
            ev = d.escala[i];
          } else if (dir === 'up' && d.arriba) ev = d.arriba;
          else if (dir === 'down' && d.abajo) ev = d.abajo;
          else if (dir === 'off' && d.apagar) ev = d.apagar;
          else if (dir === 'on' && d.encender) ev = d.encender;
          else return opcionesEnum(o.id);
        }
        return aplicarEnum(o.id, ev);
      }
      if (o.tipo === 'perfil') {
        if (!A11yListo()) return sinMenu();
        f = fotoA11y();
        var on = dir !== 'off';
        if (!!((f && f.profiles) || {})[o.id] === on) return noPude('El perfil <strong>' + d.n + '</strong> ya estaba ' + (on ? 'activado' : 'apagado') + '.');
        try { window.FocineA11y.perfil(o.id, on); } catch (e) {}
        return listo((on ? 'Activé' : 'Apagué') + ' el perfil <strong>' + d.n + '</strong> (de la pestaña Para ti).', deshacerA11y(f));
      }
      if (o.tipo === 'sala') {
        var est = d.estado(), quiero = dir === 'off' ? false : (dir === 'set' ? !est : true);
        if (o.id === 'mapa' && dir === 'up') {
          var caja = $('.mm-mapa'); if (!est) d.cambiar();
          if (caja && !caja.classList.contains('is-grande')) caja.click();
          return listo('Agrandé el <strong>mapa</strong>.', function () { var c = $('.mm-mapa'); if (c && c.classList.contains('is-grande')) c.click(); });
        }
        if (est === quiero) return noPude('<strong>' + d.n + '</strong> ya estaba ' + (quiero ? 'activado' : 'apagado') + '.');
        if (!d.cambiar()) return noPude('No pude cambiar <strong>' + d.n + '</strong> en este momento.');
        return listo((quiero ? 'Activé' : 'Apagué') + ' <strong>' + d.n + '</strong>.', function () { d.cambiar(); });
      }
      if (o.tipo === 'abrir') {
        if (dir === 'off') return null;
        if (!d.f()) return noPude('No pude abrir ' + d.n + ' en este momento.');
        return { r: '<p>✅ ' + (d.txt || 'Abrí ' + d.n + '.') + '</p>', orden: true, cerrarLuego: true };
      }
      return null;
    }

    /* modo Antiguo / Digital (interruptor del encabezado)
       1) se pulsa el interruptor de verdad (así sale la misma transición en círculo que con el mouse);
       2) si en un instante el modo no cambió, se aplica directo: guarda el modo, mueve el interruptor
          (aria-pressed), cambia los colores (data-mode) y repinta la sala 3D (aplicarModoVivo). */
    function modoActual() { return document.documentElement.getAttribute('data-mode') === 'digital' ? 'digital' : 'antiguo'; }
    function ponerModoDirecto(m) {
      var html = document.documentElement;
      try { localStorage.setItem(S3D.CLAVE_MODO || 'focine-mode', m); } catch (e) {}
      html.setAttribute('data-mode', m);
      document.querySelectorAll('#modeSwitch, .mode-switch').forEach(function (sw) {
        sw.setAttribute('aria-pressed', m === 'digital' ? 'true' : 'false');
        sw.setAttribute('aria-label', 'Cambiar a modo ' + (m === 'digital' ? 'Antiguo' : 'Digital') + ' (modo actual: ' + (m === 'digital' ? 'Digital' : 'Antiguo') + ')');
      });
      try { if (typeof S3D.aplicarModoVivo === 'function') S3D.aplicarModoVivo(m); } catch (e) {}
    }
    function cambiarModo(m) {
      if (modoActual() === m) return;
      var sw = document.getElementById('modeSwitch') || $('.mode-switch');
      if (sw) {
        try {
          sw.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        } catch (e) { try { sw.click(); } catch (e2) {} }
      }
      if (!sw) { ponerModoDirecto(m); return; }
      /* la transición puede tardar un poco en navegadores viejos (cortina de 380 ms): se revisa después,
         para no cambiar dos veces */
      setTimeout(function () { if (modoActual() !== m) ponerModoDirecto(m); }, 480);
      setTimeout(function () { var s2 = document.getElementById('modeSwitch'); if (s2) resaltarEl(s2, m === 'digital' ? 'Modo Digital' : 'Modo Antiguo', true); }, 250);
    }
    function ordenModo(texto) {
      var q = ' ' + normalizar(texto) + ' ';
      if (PREGUNTA.test(q.trim())) return null;
      var quiere = puntuar(q, ['modo digital', 'digital']) ? 'digital' : puntuar(q, ['modo antiguo', 'antiguo', 'analogico', 'modo analogico']) ? 'antiguo' : null;
      if (!quiere) {
        /* «cambia el modo» sin decir cuál: se alterna */
        if (puntuar(q, ['cambia el modo', 'cambia de modo', 'cambiar el modo', 'cambiar de modo', 'otro modo'])) quiere = modoActual() === 'digital' ? 'antiguo' : 'digital';
        else return null;
      } else if (!(tiene(q, V_ON) || tiene(q, V_SET) || tiene(q, V_OPEN) || tiene(q, ['a', 'al', 'modo', 'en']))) return null;
      var antes = modoActual(), nombre = quiere === 'digital' ? 'Digital' : 'Antiguo';
      if (antes === quiere) return noPude((SITIO ? 'El museo' : 'La sala') + ' ya está en modo <strong>' + nombre + '</strong>.');
      cambiarModo(quiere);
      return listo('Cambié ' + (SITIO ? 'el museo' : 'la sala') + ' a modo <strong>' + nombre + '</strong>.', function () { cambiarModo(antes); });
    }

    var ultimoYo = '';
    var avisoRespeto = 0;
    /* PANEL OCULTO DE PRUEBAS (solo para el equipo; no aparece en sugerencias ni en ningún texto del sitio):
       escribe en el chat de Mar exactamente  #mar-pruebas  → cambiar el grupo de edad, correr las pruebas, etc. */
    var CLAVE_SECRETA = '#mar-pruebas';
    function panelPruebas() {
      var nom = { nino: 'Niñez (5–12)', adolescente: 'Adolescencia (13–17)', adulto: 'Adultez (18–59)', mayor: '60 y más', '': 'Sin edad' };
      function ponEdad(e) {
        return function () {
          try { if (e) localStorage.setItem(CLAVE_ETAPA, e); else localStorage.removeItem(CLAVE_ETAPA); } catch (x) {}
          try { document.dispatchEvent(new CustomEvent('focine-etapa')); } catch (x) {}
          chatIniciado = true;
          mensajeMona({ r: '<p>🧪 Edad de prueba: <strong>' + nom[e] + '</strong>. Así saluda Mar:</p>', noGuardar: true }, 150);
          var sal = SALUDOS[e]; if (sal) { var r0 = sal(); r0.noGuardar = true; mensajeMona(r0, 500); }
        };
      }
      return { noGuardar: true,
        r: '<p>🧪 <strong>Panel de pruebas</strong> (oculto). Grupo de edad actual: <strong>' + nom[etapa()] + '</strong>.</p><p style="opacity:.75">Cambia la edad para ver cómo se adapta Mar (saludo, sugerencias, voz, tamaño). Se guarda solo en este dispositivo.</p>',
        acciones: [
          { txt: '👧 Niñez', fn: ponEdad('nino') }, { txt: '🧑 Adolescencia', fn: ponEdad('adolescente') }, { txt: '🧑‍💼 Adultez', fn: ponEdad('adulto') },
          { txt: '👵 60 y más', fn: ponEdad('mayor') }, { txt: '⊘ Sin edad', fn: ponEdad('') },
          { txt: '▶ Correr pruebas', fn: function () { var sp = document.createElement('script'); sp.src = 'assets/js/sala-3d/interfaz/mar-pruebas.js?' + Date.now(); document.head.appendChild(sp); } },
          { txt: '📋 Preguntas sin respuesta', fn: function () { preguntar('preguntas sin respuesta'); } },
          { txt: '🗑 Borrar la plática', fn: function () { try { sessionStorage.removeItem('mar-historial'); } catch (x) {} var c = elPanel.querySelector('[data-v="chat"]'); c.innerHTML = ''; chatIniciado = false; cambiarVista('chat'); } },
          { txt: '↺ Cuestionario de bienvenida', fn: function () { cerrar(); try { window.FocineBienvenida.abrir(true); } catch (x) {} } }
        ] };
    }
    function preguntar(txt) {
      if (vista !== 'chat') cambiarVista('chat');
      if (String(txt).trim().toLowerCase() === CLAVE_SECRETA) { mensajeYo(String(txt).trim(), true); mensajeMona(panelPruebas(), 200); return; }
      var fg = filtrarGroserias(txt);
      mensajeYo(fg.mostrar); ultimoYo = fg.mostrar;
      if (fg.hubo) {
        txt = fg.limpio;
        /* si quitando la grosería casi no queda nada («eres una ___») es un insulto: solo se responde con cortesía */
        var util = normalizar(txt).split(' ').filter(function (w) { return w.length > 2 && !/^(eres|estas|esta|son|que|una|uno|unos|unas|bien|muy|tan|tus|usted|ustedes|mar|mona|oye|pues|nomas|todos|todas|los|las|del|por)$/.test(w); }).length >= 2 ? 1 : 0;
        avisoRespeto++;
        var nota = avisoRespeto > 2
          ? '<p>🦋 Este es un espacio para todas las personas, así que solo contesto mensajes respetuosos. Cuando quieras, aquí estoy para ayudarte con el museo.</p>'
          : '<p>🦋 Con gusto te ayudo; solo te pido que platiquemos con respeto, porque este museo es un espacio para todas las personas.</p>';
        if (!util) { mensajeMona({ r: nota + (avisoRespeto > 2 ? '' : '<p>¿Qué te gustaría saber o cambiar?</p>') }, 500); return; }
        var resG = null; try { resG = MARX.atender(txt); } catch (e) { resG = null; }
        if (!resG) { mensajeMona({ r: nota }, 500); return; }
        MARX.recordar(resG);
        var cop = {}; for (var kk in resG) cop[kk] = resG[kk]; cop.r = nota + resG.r;
        mensajeMona(MARX.acortar(cop), 500);
        return;
      }
      ultimoYo = txt;
      /* las órdenes se hacen al instante (dentro del clic: la pantalla completa lo necesita) */
      var res = null, fallo = false;
      try { res = MARX.atender(txt); } catch (e) { fallo = true; try { console.warn('[Mar]', e); } catch (x) {} }
      if (fallo) {
        try { res = ordenModo(txt) || ejecutarOrden(txt); } catch (e) { res = null; }
        if (!res) res = responder(txt);
      }
      if (!res) return;                                   /* la respuesta llega después (gancho de IA) */
      MARX.recordar(res);
      mensajeMona(MARX.acortar(res), res.orden ? 380 : undefined);
      /* «Confírmame en voz»: dice en voz alta cada cambio que hace, aunque no lea todo */
      if (res.orden && !MARX.leerAuto()) {
        try {
          if (localStorage.getItem('mar-confirma') === '1') {
            var dv = document.createElement('div'); dv.innerHTML = res.r;
            var tv = dv.textContent.replace(/[🦋✅🎉↶]/g, '').replace(/\s+/g, ' ').trim();
            if (tv) hablar(tv);
          }
        } catch (e) {}
      }
    }

    /* ====================================================================
       10. SPOTLIGHT
       ==================================================================== */
    function visible(el) {
      if (!el) return null;
      var r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return null;
      var cs = getComputedStyle(el);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) === 0) return null;
      return r;
    }
    var tSpot = null, spotTemporal = false, spotClave = '';
    function resaltar(sel, etiqueta, temporal) {
      if (!elSpot) return false;
      var lista = String(sel).split(','), el = null, r = null;
      for (var i = 0; i < lista.length && !r; i++) { el = $(lista[i].trim()); r = visible(el); }
      return resaltarEl(r ? el : null, etiqueta, temporal);
    }
    function resaltarEl(el, etiqueta, temporal) {
      if (!elSpot) return false;
      var r = visible(el);
      clearTimeout(tSpot); spotTemporal = false;
      if (!r) { elSpot.classList.remove('is-activo'); spotClave = ''; return false; }
      var pad = 7;
      var sl = Math.max(4, r.left - pad), st = Math.max(4, r.top - pad),
          sw = Math.min(window.innerWidth - 8, r.width + pad * 2),
          sh = Math.min(window.innerHeight - 8, r.height + pad * 2),
          sa = r.bottom > window.innerHeight - 70;
      var clave = [sl, st, sw, sh, sa, etiqueta || ''].join('|');
      /* Solo se toca el DOM si el resaltado cambió de verdad (antes se reescribía
         estilo y texto en cada sondeo, forzando layout/repintado sobre el 3D) */
      if (clave !== spotClave || !elSpot.classList.contains('is-activo')) {
        spotClave = clave;
        elSpot.style.left = sl + 'px';
        elSpot.style.top = st + 'px';
        elSpot.style.width = sw + 'px';
        elSpot.style.height = sh + 'px';
        elSpot.classList.toggle('arriba', sa);
        var eti = elSpot.querySelector('.mona-spot__eti');
        eti.textContent = etiqueta || '';
        eti.style.display = etiqueta ? '' : 'none';
        elSpot.classList.add('is-activo');
      }
      if (temporal) {
        spotTemporal = true;
        tSpot = setTimeout(function () { spotTemporal = false; elSpot.classList.remove('is-activo'); }, 4500);
      }
      return true;
    }

    /* Abre el menú de accesibilidad, entra a la pestaña y resalta el ajuste pedido */
    function estrecho() { return T || window.innerWidth <= 640; }
    function llevarA11y(pest, etiqueta) {
      var A = window.FocineA11y, p = pestA11y(pest);
      if (!A || typeof A.abrir !== 'function' || !$('.a11y-panel')) {
        resaltar('.a11y-launcher', 'Toca aquí › ' + p.n, true);
        return;
      }
      /* en el teléfono el menú ocupa la pantalla: Mar se recoge en su mariposa */
      if (estrecho() && elPanel && elPanel.classList.contains('is-visible')) cerrar();
      /* se espera un instante: el clic que pidió esto aún va subiendo y el menú lo tomaría como «clic afuera» */
      setTimeout(function () {
        try { if (typeof A.buscar === 'function') A.buscar(''); } catch (e) {}
        try { A.abrir(); } catch (e) {}
        senales.a11y = true;
        setTimeout(function () {
          var tab = $('.a11y-panel .a11y-tab[data-pestana="' + pest + '"]');
          if (tab && tab.getAttribute('aria-selected') !== 'true') tab.click();
          setTimeout(function () {
            var el = null;
            if (etiqueta) {
              var sec = $('.a11y-panel .a11y-seccion[data-seccion="' + pest + '"]'), buscado = normalizar(etiqueta);
              if (sec) {
                var cands = sec.querySelectorAll('.profile-chip, .a11y-fila, .a11y-linea, .a11y-subpanel, .a11y-llevar, .a11y-section-label, .a11y-saltos-tit');
                for (var i = 0; i < cands.length && !el; i++) {
                  var lab = cands[i].querySelector('.card-label, .profile-label, .a11y-linea__tit, .a11y-subpanel-label');
                  var txt = normalizar(lab ? lab.textContent : cands[i].textContent);
                  if (txt.indexOf(buscado) === 0 || txt === buscado) el = cands[i];
                }
                for (var j = 0; j < cands.length && !el; j++) if (normalizar(cands[j].textContent).indexOf(buscado) !== -1) el = cands[j];
              }
            }
            if (el) {
              try { el.scrollIntoView({ block: 'center', behavior: sinAnimacion() ? 'auto' : 'smooth' }); } catch (e) { el.scrollIntoView(); }
              setTimeout(function () { resaltarEl(el, etiqueta, true); }, sinAnimacion() ? 60 : 420);
            } else if (tab) {
              resaltarEl(tab, p.n, true);
            }
          }, 200);
        }, 160);
      }, 40);
    }
    function mostrarObjetivo(avisar, apagar) {
      if (!elSpot) return;
      var l = LECCIONES[actual];
      if (apagar || !l || !l.target || vista !== 'recorrido') { elSpot.classList.remove('is-activo'); return; }
      var ok = resaltar(l.target, l.etiqueta, false);
      if (!ok && avisar) {
        estado(l.id === 'mariposa' ? 'La mariposa está en pantalla: su indicador solo sale si se esconde'
          : 'Ese elemento no está visible ahora mismo');
      }
    }

    /* ====================================================================
       11. MISIONES: señales y sondeo
       ==================================================================== */
    function marcarTeclasHechas() {
      if (!elPanel) return;
      elPanel.querySelectorAll('.mona-k[data-tecla]').forEach(function (k) {
        var hecha = k.getAttribute('data-tecla').split(' ').some(function (c) { return senales.teclas[c]; });
        k.classList.toggle('is-hecha', hecha);
      });
    }
    /* Mar «activa» = panel abierto o modo práctica. Si no, no se procesa nada. */
    function monaActiva() {
      return modoProbar || !!(elPanel && elPanel.classList.contains('is-visible'));
    }
    document.addEventListener('keydown', function (e) {
      if (!monaActiva() || escribiendoEn(e)) return;
      senales.teclas[e.code] = true;
      if (e.code === 'KeyG') senales.rumbo = true;
      if (e.code === 'KeyP') senales.mapa = true;
      if (elPanel && elPanel.classList.contains('is-visible')) {
        elPanel.querySelectorAll('.mona-k[data-tecla]').forEach(function (k) {
          if ((' ' + k.getAttribute('data-tecla') + ' ').indexOf(' ' + e.code + ' ') !== -1) k.classList.add('is-pulsada', 'is-hecha');
        });
      }
    }, true);
    document.addEventListener('keyup', function (e) {
      if (!elPanel || !elPanel.classList.contains('is-visible')) return;
      elPanel.querySelectorAll('.mona-k.is-pulsada').forEach(function (k) {
        if ((' ' + k.getAttribute('data-tecla') + ' ').indexOf(' ' + e.code + ' ') !== -1) k.classList.remove('is-pulsada');
      });
    }, true);
    document.addEventListener('click', function (e) {
      if (!monaActiva()) return;
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('.mm-rumbo')) senales.rumbo = true;
      if (t.closest('.mm-mapa') || t.closest('.mm-btn-mapa')) senales.mapa = true;
      if (t.closest('.a11y-launcher')) senales.a11y = true;
    }, true);
    document.addEventListener('touchstart', function (e) {
      if (!monaActiva()) return;
      var t = e.target; if (t && t.closest && t.closest('.mt-joy')) senales.joy = true;
    }, { capture: true, passive: true });

    function misionPendiente() {
      if (actual >= TOTAL) return false;
      var l = LECCIONES[actual];
      return !!(l && l.mision && !guardado.misiones[l.mision]);
    }
    function revisarMision() {
      if (!misionPendiente()) return;
      var l = LECCIONES[actual];
      var m = MISIONES[l.mision], ok = false;
      try { ok = !!m.hecha(); } catch (e) {}
      if (!ok) return;
      guardado.misiones[l.mision] = true; guardar();
      sLogro();
      var box = elPanel && elPanel.querySelector('[data-r="mision"]');
      if (box) {
        box.classList.add('is-hecha');
        box.querySelector('.mona__mision-ico').innerHTML = IC.ok;
        box.querySelector('b').textContent = 'Misión cumplida';
        box.classList.add('is-recien');
        var cm = centroDe(box); if (cm) { chispas(cm.x, cm.y, 16, 'conf'); }
      }
      if (modoProbar) {
        pintarPildora(true);
        var cp = centroDe(elPill); if (cp) { chispas(cp.x, cp.y, 16, 'conf'); }
      }
    }

    function arrancarSondeo() {
      if (sondeo) return;
      sondeo = setInterval(function () {
        var abierto = elPanel && elPanel.classList.contains('is-visible');
        if (!abierto && !modoProbar) { clearInterval(sondeo); sondeo = null; return; }
        if (document.hidden) return;
        var enRecorrido = abierto && !invitando && vista === 'recorrido';
        /* Misión: solo se evalúa si la lección actual tiene una pendiente */
        if (!SITIO && !invitando && misionPendiente()) {
          if (enRecorrido && LECCIONES[actual].mision === 'mover') marcarTeclasHechas();
          revisarMision();
        }
        /* Si se abre la ficha o el menú encima, la LECCIÓN se hace a un lado; la plática (chat) se queda
           para poder decir «mira esto», «léeme la ficha» o «describe esta foto» con la obra abierta */
        if (abierto && (menuAbierto() || (fichaAbierta() && vista !== 'chat'))) probar();
        if (enRecorrido && !spotTemporal && elSpot.classList.contains('is-activo')) mostrarObjetivo(false);
      }, 300);
    }

    /* ====================================================================
       12. ABRIR / CERRAR / PROBAR
       ==================================================================== */
    function mostrarPanel() {
      crearDOM();
      elPill.classList.remove('is-visible');
      elOrb.classList.remove('is-visible');
      aplicarNivelFx();
      var yaAbierto = elPanel.classList.contains('is-visible');
      elPanel.classList.remove('is-saliendo'); clearTimeout(tSalida);
      elPanel.classList.add('is-visible');
      if (!yaAbierto) {
        tAbierto = Date.now();
        var rp = elPanel.getBoundingClientRect();
        if (rp.width) setTimeout(function () { chispas(rp.right - 25, rp.bottom - 25, 10); }, 260);
      }
      document.body.classList.add('mona-abierta');
      modoProbar = false;
      arrancarSondeo();
      try { document.dispatchEvent(new CustomEvent('mar-panel', { detail: { abierto: true } })); } catch (e) {}
    }

    function abrir(n) {
      if (SITIO) { mostrarPanel(); invitando = false; elPanel.classList.remove('mona--invita'); cambiarVista('chat'); return; }
      if (enPortada()) return;
      mostrarPanel();
      invitando = false;
      elPanel.classList.remove('mona--invita');
      if (fichaAbierta() && typeof n !== 'number') { cambiarVista('chat'); return; }   /* con una obra abierta: la plática, no la lección */
      if (vista !== 'recorrido') cambiarVista('recorrido');
      irA(typeof n === 'number' ? n : (guardado.fin ? 0 : (guardado.leccion || 0)));
    }

    function invitar() {
      if (enPortada()) return;
      mostrarPanel();
      invitando = true;
      elPanel.classList.add('mona--invita');
      cambiarVista('recorrido');
      var retomar = !guardado.fin && guardado.leccion > 0;
      var v = elPanel.querySelector('[data-v="recorrido"]');
      v.innerHTML =
        '<div class="mona__ilus">' + ILU.bienvenida() + '</div>' +
        '<div class="mona__burbuja" data-r="burbuja"></div>' +
        '<div style="display:flex;gap:8px;margin:4px 0 12px">' +
          '<button type="button" class="mona-btn mona-btn--pri" data-a="empezar" style="flex:1">' + (retomar ? 'Continuar (' + (guardado.leccion + 1) + '/' + TOTAL + ')' : 'Sí, enséñame') + '</button>' +
          '<button type="button" class="mona-btn" data-a="luego" style="flex:1">Ahora no</button>' +
        '</div>';
      elPanel.querySelector('[data-r="pie"]').hidden = true;
      estado('En línea · ¿empezamos?');
      pintarSegmentos();
      sMensaje();
      escribir(v.querySelector('[data-r="burbuja"]'),
        '<p>¡Hola! Soy <strong>Mar</strong> 🦋. ¿Te enseño en <strong>3 minutos</strong> a moverte, seguir las <strong>huellas</strong> y la <strong>mariposa</strong>, y abrir las <strong>fotografías</strong>?</p>' +
        '<p>Si prefieres explorar solo, aquí estaré: toca la mariposa flotante' + (T ? '' : ' o pulsa <kbd>?</kbd>') + '.</p>');
    }

    function cerrar() {
      callarVoz();
      var focoDentro = elPanel && document.activeElement && elPanel.contains(document.activeElement);
      clearTimeout(tEscribir); escribiendo = false; terminarEscritura = null;
      ocultarPanel();
      if (elSpot) elSpot.classList.remove('is-activo');
      if (elPill) elPill.classList.remove('is-visible');
      document.body.classList.remove('mona-abierta');
      modoProbar = false; invitando = false;
      if (elOrb && !enPortada()) elOrb.classList.add('is-visible');
      if (focoDentro && elOrb) setTimeout(function () { try { elOrb.focus(); } catch (e) {} }, 60);
    }

    function pintarPildora(hecha) {
      var l = LECCIONES[actual];
      var tieneMision = l && l.mision;
      var hechaYa = hecha || (tieneMision && guardado.misiones[l.mision]);
      elPill.classList.toggle('is-hecha', !!hechaYa);
      elPill.querySelector('[data-r="pt"]').textContent = tieneMision ? (hechaYa ? '¡Misión cumplida!' : 'Tu misión') : 'Modo práctica';
      elPill.querySelector('[data-r="pd"]').textContent = tieneMision
        ? (hechaYa ? 'Toca «Volver» para seguir' : MISIONES[l.mision].texto)
        : 'Lección ' + Math.min(actual + 1, TOTAL) + ' de ' + TOTAL + ' en pausa';
    }

    function probar() {
      if (!elPanel) return;
      callarVoz();
      if (escribiendo && terminarEscritura) terminarEscritura();
      if (invitando) { cerrar(); return; }
      ocultarPanel();
      elSpot.classList.remove('is-activo');
      document.body.classList.remove('mona-abierta');
      modoProbar = true;
      pintarPildora(false);
      elPill.classList.add('is-visible');
      arrancarSondeo();
    }

    function reanudar() {
      if (menuAbierto()) return;
      if (fichaAbierta()) { mostrarPanel(); cambiarVista('chat'); return; }   /* con una obra abierta: directo a la plática */
      mostrarPanel();
      if (vista === 'chat') return;
      if (actual >= TOTAL) pintarFinal(); else irA(actual);
    }

    /* Atajo global: «?» abre/cierra a Mar; Esc la cierra */
    window.addEventListener('keydown', function (e) {
      if (escribiendoEn(e) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (enPortada()) return;
      var abierto = elPanel && elPanel.classList.contains('is-visible');
      if (e.key === '?') {
        e.preventDefault();
        if (abierto) cerrar(); else if (modoProbar) reanudar(); else abrir();
        return;
      }
      if (abierto && e.key === 'Escape' && !fichaAbierta() && !menuAbierto()) cerrar();
    });

    /* ====================================================================
       13. CUÁNDO APARECE: tras «Explorar libremente», telón y franjas de cine
       ==================================================================== */
    var vigilando = false, yaInvito = false, yaSaludo = false;
    function entradaActiva() {
      var h = document.documentElement;
      return h.classList.contains('mm-cine-activo') || !!$('.mm-cine') || !!$('.pp-telon') || !!museo().enEntrada;
    }
    function vigilarEntrada() {
      if (vigilando || yaInvito) return;
      vigilando = true;
      var t0 = Date.now(), huboEntrada = false;
      var iv = setInterval(function () {
        var h = document.documentElement;
        if (h.classList.contains('mm-en-guiado') || h.classList.contains('mm-guiado')) { clearInterval(iv); vigilando = false; return; }
        var activa = entradaActiva(); if (activa) huboEntrada = true;
        var portada = h.classList.contains('mm-en-portada') || !!$('.mm-portada');
        if ((huboEntrada || Date.now() - t0 > 1200) && !activa && !portada) {
          clearInterval(iv); vigilando = false;
          setTimeout(function () {
            if (yaInvito || h.classList.contains('mm-en-guiado') || h.classList.contains('mm-guiado')) return;
            yaInvito = true;
            crearDOM();
            /* Mar ya no se abre sola al cargar: solo aparece la mariposa flotante.
               Se abre cuando la persona la toca (o pulsa ?). */
            elOrb.classList.add('is-visible');
          }, 900);
        }
        if (Date.now() - t0 > 15000) { clearInterval(iv); vigilando = false; }
      }, 150);
    }
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('[data-accion]');
      if (b && b.getAttribute('data-accion') === 'libre') vigilarEntrada();
    }, false);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && document.documentElement.classList.contains('mm-en-portada')) vigilarEntrada();
    }, false);

    /* ====================================================================
       12. MAR MÁS COMPLETA (noviembre 2026)
       Todo sigue siendo local (sin internet ni IA), salvo el gancho opcional del punto 15.
        1. Entiende errores de escritura (acesibilidad, letra mas grade, salaz…)
        2. Entiende frases del habla de aquí (está muy chiquito, ya me perdí, ¿dónde le pico?)
        3. Varias órdenes en una frase (pon letra grande y modo oscuro)
        4. Contexto de la plática (sí, la segunda, llévame a esa, repite, dime más)
        5. Cuando no sabe, ofrece las respuestas más parecidas
        6. Conoce las obras de data.js (quién es…, fotos de 1960, Avenida 5 de Mayo)
        7. En la sala sabe dónde estás (¿qué es esto?, ¿qué me falta?)
        8. Fiestas y municipios (¿cuál es la próxima fiesta?, ¿qué hay en Temascalapa?)
        9. Dictar por voz · 10. Lee sus respuestas · 11. Lector de pantalla y respuestas cortas
       12. La plática sigue al cambiar de página · 13. Pruebas (?probar-mar) · 14. Preguntas sin respuesta
       15. Gancho opcional a una IA (data.js → marIA: "https://…"); vacío = apagado
       ==================================================================== */
    var MARX = (function () {
      var STOP = {};
      ('a al algo alguna alguno algunos ante como con cual cuales cuando de del desde donde el ella ellas ellos en entre era es esa ese eso esta este esto estos fue ha hay la las le les lo los me mi mis muy nada ni no nos o para pero por porque que quien se sea ser si sin sobre su sus te ti tu tus un una uno unos y ya yo hola mar oye favor porfa puedes podrias quiero saber dime decir sabes').split(' ').forEach(function (w) { STOP[w] = 1; });

      /* ---------- 1. corrector: se arma con todas las palabras que Mar ya conoce ---------- */
      var VOC = null, FON = null;
      function fon(w) {
        return w.replace(/ch/g, '§').replace(/h/g, '').replace(/§/g, 'ch').replace(/ll/g, 'y').replace(/v/g, 'b').replace(/z/g, 's')
          .replace(/c([ei])/g, 's$1').replace(/qu/g, 'k').replace(/c/g, 'k').replace(/(.)\1+/g, '$1');
      }
      function agregar(txt) {
        normalizar(txt).split(' ').forEach(function (w) { if (w.length >= 3 && !/\d/.test(w)) { VOC[w] = 1; if (!FON[fon(w)]) FON[fon(w)] = w; } });
      }
      function vocab() {
        if (VOC) return;
        VOC = {}; FON = {};
        function deLista(l) { (l || []).forEach(function (k) { agregar(k); }); }
        KB.forEach(function (e) { deLista(e.k); });
        try { KB_SITIO.forEach(function (e) { deLista(e.k); }); } catch (e) {}
        deLista(SUGERENCIAS); deLista(V_ON); deLista(V_OFF); deLista(V_UP); deLista(V_DOWN); deLista(V_SET); deLista(V_OPEN); deLista(V_RESET);
        [NIV, VOL, BOOL, ENUM, PERF, SALA, ABRIR].forEach(function (g) {
          Object.keys(g || {}).forEach(function (id) {
            var d = g[id]; deLista(d.k); agregar(d.n || '');
            if (d.ops) Object.keys(d.ops).forEach(function (v) { deLista(d.ops[v]); });
          });
        });
        FIESTAS.forEach(function (f) { agregar(f[0]); (f[5] || []).forEach(agregar); });
        MUNIS.forEach(function (m) { agregar(m[1]); });
        try { obras().forEach(function (o) { agregar(o.tit); }); } catch (e) {}
        EXTRA.forEach(function (e) { deLista(e.k); });
        ['museo', 'sala', 'salas', 'obra', 'obras', 'foto', 'fotos', 'video', 'videos', 'fiesta', 'fiestas', 'accesibilidad', 'grande', 'oscuro', 'claro',
          'animaciones', 'musica', 'sonido', 'volumen', 'letra', 'contraste', 'siguiente', 'anterior', 'mapa', 'ayuda', 'cuantas', 'faltan',
          'respuestas cortas completas largas breves sencillo lenguaje supiste preguntas celebra celebracion fiesta proxima deshaz deshacer deshazlo regresalo'].forEach(agregar);
        MESES.forEach(agregar);
        try { if (PLUS && PLUS.vocabulario) agregar(PLUS.vocabulario); } catch (e) {}     /* palabras de mar-plus.js */
        /* palabras comunes que nunca se «corrigen» */
        agregar('viendo veo ver vi mira miro mirar estoy esta estan estamos tengo tiene tienen hago hace hacer puedo puede poder necesito gusta gustan enfrente aqui alla ' +
          'esto eso este ese esta aquella falta faltan sigue siguiente anterior antes despues ahora hoy manana ayer bien mal mejor peor bonito bonita gracias perdon ' +
          'donde cuando cual cuales quien quienes porque para pero tambien entonces luego mucho mucha poco poca todo toda todos todas nada algo alguien nadie ' +
          'casa familia pueblo pueblos gente persona personas mama papa abuelo abuela hijo hija nino nina historia historias recuerdo recuerdos memoria memorias ' +
          'primero primera segundo segunda tercero tercera ultimo ultima otro otra otros otras nuevo nueva viejo vieja antiguo antigua grande grandes pequeno pequena ' +
          'camino camina caminar muevo mueve mover moverme avanzo avanzar giro girar volteo voltear subo bajo entro salgo regreso regresar volver vuelvo ' +
          'paga pago pagar gratis costo precio boleto escuchar escucho oir oigo leer leo lee hablar hablo habla hablame digo dice dijo dijiste entiendo entender explica explicame cuenta cuentame ensena ensename');
      }
      function lev(a, b, tope) {
        if (Math.abs(a.length - b.length) > tope) return tope + 1;
        var v0 = [], v1 = [], i, j;
        for (j = 0; j <= b.length; j++) v0[j] = j;
        for (i = 0; i < a.length; i++) {
          v1[0] = i + 1; var mn = v1[0];
          for (j = 0; j < b.length; j++) {
            v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + (a[i] === b[j] ? 0 : 1));
            if (a[i] === b[j - 1] && a[i - 1] === b[j] && i > 0 && j > 0) v1[j + 1] = Math.min(v1[j + 1], v0[j - 1] + 1);   /* letras volteadas */
            if (v1[j + 1] < mn) mn = v1[j + 1];
          }
          if (mn > tope) return tope + 1;
          var t = v0; v0 = v1; v1 = t;
        }
        return v0[b.length];
      }
      function corregirPalabra(w) {
        if (w.length < 4 || VOC[w] || STOP[w] || /\d/.test(w)) return w;
        var f = FON[fon(w)]; if (f) return f;
        var tope = w.length >= 8 ? 2 : 1, mejor = w, md = tope + 1;
        for (var k in VOC) {
          if (k.charAt(0) !== w.charAt(0) && fon(k).charAt(0) !== fon(w).charAt(0)) continue;
          var d = lev(w, k, tope);
          if (d < md) { md = d; mejor = k; if (d === 1 && tope === 1) break; }
        }
        return mejor;
      }

      /* ---------- 2. frases del habla de aquí → lo que Mar ya entiende ---------- */
      var REESCRIBE = [
        [/\b(porfa|porfis|plis|please|xfa|x fa|ahorita|orita)\b/g, ' '],
        [/\b(q|k|ke)\b/g, 'que'], [/\b(xq|pq|porq)\b/g, 'porque'], [/\b(tmb|tb|tambn)\b/g, 'tambien'],
        [/\bsala (uno|una)\b/g, 'sala 1'], [/\bsala dos\b/g, 'sala 2'], [/\bsala tres\b/g, 'sala 3'], [/\bsala cuatro\b/g, 'sala 4'],
        [/^(silencia todo|silencio|silencio total|quita todo el sonido|sin sonido|apaga todo el sonido|mutea todo|calla todo)$/g, 'quita el volumen'],
        [/\b(chiquito|chiquita|chiquitito|chiquitita|pequenito|pequenita)\b/g, 'pequeno'],
        [/\b(grandote|grandota|grandotas)\b/g, 'grande'],
        [/^(esta |se ve |se ven |las letras estan |la letra esta |el texto esta )?(muy |bien |super )?(pequeno|pequena|pequenas|chico|chica)s?( la letra| el texto| las letras)?$/g, 'pon la letra mas grande'],
        [/\b(no alcanzo a leer|no le alcanzo|no veo bien|no veo nada|veo borroso|veo muy mal|no puedo leer|casi no veo)\b.*/g, 'pon la letra mas grande'],
        [/\b(me lastima la luz|me duele la vista|me molesta la luz|mucha luz|muy brillante|esta muy blanco|me encandila)\b.*/g, 'activa el modo oscuro'],
        [/\b(se mueve mucho|mucho movimiento|todo se mueve|me distrae lo que se mueve)\b.*/g, 'quita las animaciones'],
        [/\b(esta muy fuerte|esta muy alto|mucho ruido|muy fuerte el sonido|muy alta la musica)\b.*/g, 'baja la musica'],
        [/^(leemelo|leeme|lee en voz alta|lee la pantalla|quiero oir|quiero escuchar|no puedo leer)$/g, 'quiero que me lea'],
        [/\b(que onda|quiubo|quibo|que hubo)\b/g, 'hola'],
        [/\bentre (lineas|linea|renglon)\b/g, 'entre renglones'], [/^entrar a la sala/g, 'entra a la sala'],
        [/\b(quita|borra|elimina) (todos )?(mis |los )?ajustes\b/g, 'restablece todo'],
        [/^(la siguiente|siguiente|la que sigue|otra obra|siguiente obra|la proxima|proxima obra|a la siguiente|vamos a la siguiente)$/g, SITIO ? 'por cual empiezo' : 'llevame a la siguiente obra']
      ];
      function reescribir(q) { REESCRIBE.forEach(function (r) { q = q.replace(r[0], r[1]); }); return q.replace(/\s+/g, ' ').trim(); }
      function preparar(txt) {
        vocab();
        var q = reescribir(normalizar(txt));
        q = q.split(' ').map(corregirPalabra).join(' ');
        return reescribir(q);
      }
      /* respuestas para el habla de aquí que no son órdenes */
      var EXTRA = [
        { k: ['no le entiendo', 'no entiendo', 'no se que hacer', 'como le hago', 'que hago', 'ayudame', 'no se usar', 'no se como', 'estoy confundido', 'estoy confundida'],
          r: function () { return SITIO
            ? { r: '<p>¡Tranquilidad, vamos paso a paso! 🦋 Este museo se recorre en <strong>salas en 3D</strong>. Lo más fácil: toca <strong>Entrar a las salas</strong>, elige una y adentro te enseño a moverte en 3 minutos.</p>', ir: [['Ver las salas', 'salas.html']] }
            : '<p>¡Vamos paso a paso! 🦋 ' + (T ? 'Mueve el <strong>joystick</strong> para caminar y arrastra el dedo para mirar.' : 'Camina con <strong>W A S D</strong> o las flechas y mira con el ratón.') +
              ' Sigue las <strong>huellas</strong> del piso; cuando estés frente a una obra, toca <strong>Ver obra</strong>. Si quieres, pídeme «llévame a la siguiente obra» y yo te llevo.</p>'; } },
        { k: ['me perdi', 'ya me perdi', 'estoy perdido', 'estoy perdida', 'donde estoy', 'no se donde estoy', 'como regreso', 'como salgo'],
          r: function () { return SITIO
            ? '<p>Estás en ' + (PAGINA === 'salas' ? 'la página de <strong>Salas</strong>, donde eliges a cuál entrar' : 'la <strong>portada</strong> del museo') + '. Pídeme «llévame a la sala 1» o «ve al inicio» y te llevo.</p>'
            : '<p>No pasa nada. Abre el <strong>mapa</strong>' + (T ? '' : ' (tecla <kbd>M</kbd>)') + ' para ver dónde estás, o sigue las <strong>huellas</strong>. También puedes decirme «llévame a la siguiente obra».</p>'; },
          t: '.mm-minimap, .mm-mapa, [data-mm="mapa"]' },
        { k: ['como me muevo', 'como camino', 'como avanzo', 'como giro', 'como volteo', 'como me desplazo', 'como camino en la sala'], soloSala: true,
          r: function () { return T
            ? '<p>Mueve el <strong>joystick</strong> (abajo a la izquierda) para caminar y <strong>arrastra el dedo</strong> en la pantalla para mirar. Si prefieres no caminar, pídeme «llévame a la siguiente obra».</p>'
            : '<p>Camina con <strong>W A S D</strong> o las <strong>flechas</strong> y mira moviendo el <strong>ratón</strong> (haz clic en la sala para tomar el control; <kbd>Esc</kbd> lo suelta). Si prefieres no caminar, pídeme «llévame a la siguiente obra».</p>'; } },
        { k: ['jaja', 'jajaja', 'jajajaja', 'jeje', 'jejeje', 'lol', 'xd'], r: '<p>😄 ¡Me alegra! ¿Te ayudo con algo más?</p>' },
        { k: ['color favorito', 'tu color favorito'], r: '<p>¡El dorado de los atardeceres en el valle! 🦋 Aunque el morado de las jacarandas en primavera también me gusta mucho.</p>' },
        { k: ['cuantos anos tienes', 'tu edad', 'cuando naciste'], r: '<p>Nací con este museo, en 2026. Pero la memoria que cuido tiene más de cien años 🦋</p>' },
        { k: ['te quiero', 'eres linda', 'eres bonita', 'me caes bien', 'eres la mejor'], r: '<p>¡Gracias! 🦋 Me alegra acompañarte. Lo más bonito aquí son las historias de las familias del valle.</p>' },
        { k: ['eres real', 'eres humana', 'eres una persona', 'con quien hablo'], r: '<p>Soy Mar, la mariposa guía del museo: un programa que conoce muy bien este museo. No soy una persona, pero aquí estoy para ayudarte 🦋</p>' },
        { k: ['donde le pico', 'donde le doy', 'donde toco', 'donde presiono', 'donde aprieto', 'que boton', 'cual boton', 'donde le aplasto'],
          r: function () { return SITIO
            ? '<p>Para entrar al museo toca el botón dorado <strong>Entrar a las salas</strong>. La figura redonda de abajo es el menú de <strong>accesibilidad</strong>, y yo soy la mariposa.</p>'
            : '<p>Acércate a una obra: aparece el botón <strong>Ver obra</strong>' + (T ? '' : ' (o pulsa <kbd>E</kbd>)') + '. Arriba está tu avance, el mapa y el menú; la figura redonda es <strong>accesibilidad</strong>.</p>'; } }
      ];

      /* ---------- 8. fiestas (las 12 de la portada) y municipios ---------- */
      var FIESTAS = [
        ['Año Nuevo', 1, 1, 0, 0, ['ano nuevo', 'anio nuevo']], ['Día de Reyes', 1, 6, 0, 0, ['reyes', 'rosca']],
        ['Día Internacional de la Mujer', 3, 8, 0, 0, ['dia de la mujer', '8 de marzo']], ['Día de la Agricultura Nacional', 7, 2, 0, 0, ['agricultura']],
        ['Día del Cine Mexicano', 8, 15, 0, 0, ['dia del cine', 'cine mexicano']], ['Día de la Independencia', 9, 15, 9, 16, ['independencia', 'grito', '15 de septiembre', 'fiestas patrias']],
        ['Día del Gestor Cultural', 10, 22, 0, 0, ['gestor cultural']], ['Día de Muertos', 11, 1, 11, 2, ['muertos', 'dia de muertos', 'ofrenda']],
        ['Día Internacional del Patrimonio Mundial', 11, 16, 0, 0, ['patrimonio mundial']], ['Día de la Revolución Mexicana', 11, 20, 0, 0, ['revolucion']],
        ['Día de la Virgen de Guadalupe', 12, 12, 0, 0, ['guadalupe', 'virgen', '12 de diciembre']], ['Navidad', 12, 25, 0, 0, ['navidad', 'nochebuena', 'posadas']]
      ];
      var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
      function diasA(f) {
        var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
        var d = new Date(hoy.getFullYear(), f[1] - 1, f[2]);
        var fin = f[3] ? new Date(hoy.getFullYear(), f[3] - 1, f[4]) : d;
        if (fin < hoy) { d.setFullYear(d.getFullYear() + 1); fin.setFullYear(fin.getFullYear() + 1); }
        return d <= hoy && hoy <= fin ? 0 : Math.round((d - hoy) / 864e5);
      }
      function fechaF(f) { return f[2] + (f[3] ? ' y ' + f[4] : '') + ' de ' + MESES[f[1] - 1]; }
      function cuandoTxt(n) { return n === 0 ? '<strong>¡es hoy!</strong>' : n === 1 ? 'es <strong>mañana</strong>' : 'faltan <strong>' + n + ' días</strong>'; }
      var MUNIS = [
        ['tecamac', 'Tecámac', ['tecamac']], ['temascalapa', 'Temascalapa', ['temascalapa']], ['teotihuacan', 'Teotihuacán', ['teotihuacan', 'piramides']],
        ['sanmartin', 'San Martín de las Pirámides', ['san martin']], ['acolman', 'Acolman', ['acolman']], ['otumba', 'Otumba', ['otumba']],
        ['axapusco', 'Axapusco', ['axapusco']], ['nopaltepec', 'Nopaltepec', ['nopaltepec']]
      ];

      /* ---------- 6. las obras de data.js ---------- */
      var OBRAS = null;
      function textoDe(v) { return Array.isArray(v) ? v.join(' ') : String(v || ''); }
      function obras() {
        if (OBRAS) return OBRAS;
        OBRAS = [];
        ((window.museoData || {}).salas || []).forEach(function (s) {
          (s.elementos || []).forEach(function (it) {
            var tit = String(it.nombre || it.titulo || '').replace(/\s+/g, ' ').trim(); if (!tit) return;
            var otro = [it.descripcion, it.semblanza, it.rol, it.grupo, it.lugar, it.origen, it.anio, it.vida].map(textoDe).join(' ');
            OBRAS.push({ it: it, sala: s.id, salaN: s.nombre, tit: tit, nt: ' ' + normalizar(tit) + ' ', no: ' ' + normalizar(otro) + ' ', anio: String(it.anio || it.vida || '') });
          });
        });
        return OBRAS;
      }
      function tokens(q) { return q.split(' ').filter(function (w) { return w.length >= 3 && !STOP[w]; }); }
      function buscarObras(q) {
        var ts = tokens(q); if (!ts.length) return [];
        var res = [];
        obras().forEach(function (o) {
          var p = 0, enTit = 0;
          ts.forEach(function (w) {
            if (/^(1[89]|20)\d\d$/.test(w)) { if (o.anio.indexOf(w) !== -1 || o.nt.indexOf(w) !== -1) { p += 5; enTit++; } else if (o.no.indexOf(' ' + w) !== -1) p += 2; return; }
            if (o.nt.indexOf(' ' + w + ' ') !== -1 || (w.length >= 5 && o.nt.indexOf(' ' + w) !== -1)) { p += 3; enTit++; } else if (o.no.indexOf(' ' + w + ' ') !== -1) p += 1;
          });
          if (enTit && p >= 3) res.push({ o: o, p: p + enTit });
        });
        res.sort(function (a, b) { return b.p - a.p; });
        return res.slice(0, 3).map(function (x) { return x.o; });
      }
      function tipoTxt(it) { return ({ personaje: 'Persona', foto: 'Fotografía', cuadro: 'Fotografía', video: 'Video', carta: 'Carta', maqueta: 'Maqueta' })[it.tipo] || 'Obra'; }
      function resumen(it, n) {
        var t = textoDe(it.descripcion || it.semblanza || '').replace(/\s+/g, ' ').trim();
        if (t.length > n) t = t.slice(0, n).replace(/\s+\S*$/, '') + '…';
        return esc(t);
      }
      /* el museo de la sala vive en S3D.Museo (no es una variable global) */
      function MU() { return (window.S3D && window.S3D.Museo) || window.Museo || null; }
      function elDeItem(it) {
        var l = (MU() && MU().obras) || [];
        for (var i = 0; i < l.length; i++) if (l[i].__obra && l[i].__obra.item === it) return l[i];
        return null;
      }
      function salaActual() { return SITIO ? 0 : ((MU() && MU().sala && MU().sala.id) || 0); }
      function accionObra(o) {
        if (!SITIO && o.sala === salaActual()) {
          return { txt: 'Llévame a «' + o.tit.slice(0, 28) + (o.tit.length > 28 ? '…' : '') + '»', fn: function () { var el = elDeItem(o.it); if (el && S3D.irAObra) { cerrar(); S3D.irAObra(el, true); } } };
        }
        return { txt: '«' + o.tit.slice(0, 26) + (o.tit.length > 26 ? '…' : '') + '» · Sala ' + romano(o.sala), fn: function () { cerrar(); irA_pagina('sala-3d.html?sala=' + o.sala); } };
      }
      function respObras(lista, q) {
        if (!lista.length) return null;
        var html = lista.length === 1 ? '' : '<p>Encontré esto en el museo:</p>';
        lista.forEach(function (o) {
          html += '<p><strong>' + esc(o.tit) + '</strong> · <span style="opacity:.75">' + tipoTxt(o.it) + (o.anio ? ', ' + esc(o.anio) : '') + ' · Sala ' + romano(o.sala) + '</span>' +
            (lista.length === 1 ? '<br>' + resumen(o.it, 260) : '') + '</p>';
        });
        return { r: html, acciones: lista.map(accionObra) };
      }

      /* ---------- 7. en la sala: la obra que tienes enfrente y lo que te falta ---------- */
      function posCam() {
        try { var c = document.querySelector('[camera]'); var v = new THREE.Vector3(); c.object3D.getWorldPosition(v); return v; } catch (e) { return null; }
      }
      function cercana(maxD) {
        var p = posCam(), l = (MU() && MU().obras) || [], mejor = null, md = (maxD || 7) * (maxD || 7);
        if (!p) return null;
        var v = new THREE.Vector3();
        l.forEach(function (el) {
          if (!el.__obra || !el.object3D) return;
          el.object3D.getWorldPosition(v);
          var d = (v.x - p.x) * (v.x - p.x) + (v.z - p.z) * (v.z - p.z);
          if (d < md) { md = d; mejor = el; }
        });
        return mejor;
      }
      function visto(it) { try { return !!S3D.Progreso.visto(it); } catch (e) { return false; } }
      function respAqui() {
        if (SITIO) return { r: '<p>Aquí no hay obras enfrente: estás en ' + (PAGINA === 'salas' ? 'la página de Salas' : 'la portada') + '. Entra a una sala y pregúntamelo frente a una obra.</p>', ir: [['Ver las salas', 'salas.html']] };
        var el = cercana(7);
        if (!el) return { r: '<p>No tienes ninguna obra cerca. Sigue las <strong>huellas</strong> o pídeme «llévame a la siguiente obra».</p>' };
        var it = el.__obra.item, tit = String(it.nombre || it.titulo || 'Obra sin título').trim();
        return { r: '<p>Tienes enfrente: <strong>' + esc(tit) + '</strong> · <span style="opacity:.75">' + tipoTxt(it) + (it.anio || it.vida ? ', ' + esc(it.anio || it.vida) : '') + '</span></p>' +
            (resumen(it, 280) ? '<p>' + resumen(it, 280) + '</p>' : ''),
          acciones: [{ txt: 'Ver obra completa', fn: function () { cerrar(); try { S3D.abrirModal(it); } catch (e) {} } }] };
      }
      function respFalta() {
        if (SITIO) return { r: '<p>Tu avance se cuenta <strong>dentro de cada sala</strong> y se guarda en este dispositivo. Entra a una sala y pregúntame ahí «¿qué me falta?»: te digo cuántas obras llevas y te llevo a las que faltan.</p>', ir: [['Ver las salas', 'salas.html']] };
        var l = ((MU() && MU().obras) || []).filter(function (el) { return el.__obra && el.__obra.item && /^(cuadro|video|personaje)$/.test(el.__obra.tipoPunto || '') && (el.__obra.item.nombre || el.__obra.item.titulo); });
        var faltan = l.filter(function (el) { return !visto(el.__obra.item); });
        if (!l.length) return null;
        if (!faltan.length) return { r: '<p>🎉 ¡Ya viste <strong>todas</strong> las obras de esta sala! Al final del recorrido te esperan los créditos.</p>' };
        var aqui = cercana(40), sec = aqui ? aqui.__obra.seccion : null;
        var deSec = sec != null ? faltan.filter(function (el) { return el.__obra.seccion === sec; }) : [];
        var muestra = (deSec.length ? deSec : faltan).slice(0, 4);
        return { r: '<p>Te faltan <strong>' + faltan.length + ' de ' + l.length + '</strong> obras en esta sala' + (deSec.length ? ', y <strong>' + deSec.length + '</strong> en la sección donde estás' : '') + '. Algunas:</p>' +
            '<ul style="margin:4px 0 0;padding-left:16px">' + muestra.map(function (el) { return '<li>' + esc(String(el.__obra.item.nombre || el.__obra.item.titulo).trim()) + '</li>'; }).join('') + '</ul>',
          acciones: muestra.slice(0, 3).map(function (el) { var it = el.__obra.item, t = String(it.nombre || it.titulo).trim(); return { txt: 'Llévame a «' + t.slice(0, 24) + (t.length > 24 ? '…' : '') + '»', fn: function () { cerrar(); try { S3D.irAObra(el, true); } catch (e) {} } }; }) };
      }
      function respFiesta(q) {
        var lista = FIESTAS.map(function (f) { return { f: f, n: diasA(f) }; });
        var cual = null;
        FIESTAS.forEach(function (f) { (f[5] || []).concat([normalizar(f[0])]).forEach(function (k) { if (q.indexOf(normalizar(k)) !== -1) cual = f; }); });
        if (cual) {
          var n = diasA(cual);
          return { r: '<p><strong>' + cual[0] + '</strong>: ' + fechaF(cual) + '. ' + cuandoTxt(n).replace(/^./, function (c) { return c.toUpperCase(); }) + '.</p>', ir: [['Ver el calendario de fiestas', SITIO && PAGINA === 'inicio' ? '#fiestas' : 'index.html#fiestas']] };
        }
        var mes = -1; MESES.forEach(function (m, i) { if ((' ' + q + ' ').indexOf(' ' + m + ' ') !== -1) mes = i + 1; });
        if (mes > 0) {
          var delMes = FIESTAS.filter(function (f) { return f[1] === mes; });
          return { r: delMes.length
              ? '<p>En <strong>' + MESES[mes - 1] + '</strong> se celebra: ' + delMes.map(function (f) { return '<strong>' + f[0] + '</strong> (' + fechaF(f) + ')'; }).join(', ') + '.</p>'
              : '<p>En el calendario de la portada no hay celebraciones en <strong>' + MESES[mes - 1] + '</strong>.</p>',
            ir: [['Ver el calendario de fiestas', SITIO && PAGINA === 'inicio' ? '#fiestas' : 'index.html#fiestas']] };
        }
        lista.sort(function (a, b) { return a.n - b.n; });
        var p = lista[0], s = lista.slice(1, 3);
        return { r: '<p>La próxima celebración es <strong>' + p.f[0] + '</strong> (' + fechaF(p.f) + '): ' + cuandoTxt(p.n) + '.</p>' +
            '<p>Después vienen ' + s.map(function (x) { return '<strong>' + x.f[0] + '</strong> (' + fechaF(x.f) + ')'; }).join(' y ') + '.</p>',
          ir: [['Ver el calendario de fiestas', SITIO && PAGINA === 'inicio' ? '#fiestas' : 'index.html#fiestas']] };
      }
      function respMunicipio(m) {
        var lead = '';
        try { var e = document.querySelector('[data-territory="' + m[0] + '"] .territory__lead, #terr-' + m[0] + ' > p'); if (e) lead = e.textContent.replace(/\s+/g, ' ').trim(); } catch (er) {}
        var deAhi = obras().filter(function (o) { return o.no.indexOf(' ' + normalizar(m[1]).split(' ')[0]) !== -1 || o.nt.indexOf(' ' + normalizar(m[1]).split(' ')[0]) !== -1; });
        var r = '<p><strong>' + m[1] + '</strong> es uno de los municipios del Valle de Teotihuacán.' + (lead ? ' ' + esc(lead) : '') + '</p>';
        if (deAhi.length) r += '<p>En el museo hay <strong>' + deAhi.length + (deAhi.length === 1 ? ' obra relacionada' : ' obras relacionadas') + '</strong> con ' + m[1] + '.</p>';
        var acc = deAhi.slice(0, 2).map(accionObra);
        acc.push({ txt: 'Territorio e identidad', fn: function () { if (SITIO && PAGINA === 'inicio') irSeccion('territorios'); else { cerrar(); irA_pagina('index.html#territorios'); } } });
        return { r: r, acciones: acc };
      }

      /* ---------- detectores ---------- */
      var RX_AQUI = /^(que es esto|que es eso|que estoy viendo|que tengo enfrente|que es lo que veo|de que trata esto|que es (esta|este) (obra|foto|carta|imagen|video)|de que trata (esta|este) (obra|foto|video|carta|imagen)|quien es (el|ella|este|esta|esa persona|el de la foto|la de la foto)|explicame (esta|este) (obra|foto|video)|cuentame de (esta|este) (obra|foto|video))( aqui)?$/;
      var RX_FALTA = /\b(que me falta|que me faltan|cuantas me faltan|cuantas obras me faltan|que no he visto|me faltan|cuanto me falta|cuantas llevo|cuantas obras llevo|mi avance)\b/;
      var RX_FIESTA = /\b(proxima fiesta|siguiente fiesta|proxima celebracion|siguiente celebracion|que fiesta sigue|que se celebra|cuando es|cuando cae|que dia es|fiesta de|dia de)\b/;
      var RX_BUSCA = /\b(quien es|quien fue|quienes son|busca|buscame|buscar|encuentra|encuentrame|foto de|fotos de|video de|videos de|donde esta la|donde esta el|hay algo de|que hay de|obras de|algo sobre|semblanza)\b/;
      var RX_SI = /^(si|sii|simon|sale|va|vale|ok|okay|okey|claro|dale|andale|orale|por supuesto|si por favor|si porfa|si gracias|si llevame|llevame|si quiero|de acuerdo|perfecto)$/;
      var RX_NO = /^(no|nel|no gracias|ahorita no|despues|luego|mejor no|asi esta bien|nada)$/;
      var RX_REP = /^(otra vez|repite|repitelo|repitemelo|que dijiste|como dijiste|no te entendi|de nuevo)$/;
      var RX_MAS = /^(mas|dime mas|cuentame mas|explicame mas|y que mas|explica|explicame|mas informacion|sigue)$/;
      var ORD = { primer: 0, primera: 0, primero: 0, uno: 0, '1': 0, segunda: 1, segundo: 1, dos: 1, '2': 1, tercera: 2, tercer: 2, tercero: 2, tres: 2, '3': 2, cuarta: 3, cuarto: 3, '4': 3, ultima: -1, ultimo: -1 };

      /* ---------- 4. contexto ---------- */
      var ctx = { lista: [], oferta: null, ultimo: null, mas: null, deshacer: null };
      var RX_DESH = /^(deshaz|deshacer|deshazlo|deshaz eso|regresalo|regresa como estaba|dejalo como estaba|como estaba antes|ya no|quitalo|undo)$/;
      function recordar(res) {
        var acc = [];
        (res.acciones || []).forEach(function (a) { acc.push(a); });
        (res.ir || []).forEach(function (x) { acc.push({ txt: x[0], fn: function () { if (x[1].charAt(0) === '#') irSeccion(x[1].slice(1)); else { cerrar(); irA_pagina(x[1]); } } }); });
        if (acc.length) { ctx.lista = acc; ctx.oferta = acc.length === 1 ? acc[0] : null; }
        ctx.ultimo = res;
        if (res.deshacer) ctx.deshacer = res.deshacer;
      }
      function porContexto(q) {
        if (q.split(' ').length > 6) return null;
        if (RX_REP.test(q) && ctx.ultimo) return ctx.ultimo;
        if (RX_DESH.test(q)) {
          if (ctx.deshacer) { var d = ctx.deshacer; ctx.deshacer = null; try { d(); } catch (e) {} return { r: '<p>✅ Listo, lo dejé como estaba.</p>', orden: true }; }
          return { r: '<p>No tengo ningún cambio reciente que deshacer. Si quieres volver todo a como estaba, dime «restablece todo».</p>' };
        }
        if (RX_MAS.test(q)) return ctx.mas ? { r: ctx.mas } : { r: '<p>Eso es todo lo que sé de eso. Pregúntame otra cosa 🦋</p>' };
        if (RX_SI.test(q)) {
          if (ctx.oferta) { var o = ctx.oferta; ctx.oferta = null; setTimeout(o.fn, 350); return { r: '<p>¡Vamos! 🦋</p>' }; }
          if (q === 'llevame') return null;
          return { r: '<p>¡Va! ¿Qué te gustaría hacer? Puedes preguntarme o pedirme un cambio.</p>' };
        }
        if (RX_NO.test(q)) { ctx.oferta = null; return { r: '<p>Está bien. Aquí sigo por si me necesitas 🦋</p>' }; }
        if (ctx.lista.length) {
          var m = q.match(/\b(primer|primera|primero|segunda|segundo|tercera|tercer|tercero|cuarta|cuarto|ultima|ultimo|uno|dos|tres|1|2|3|4)\b/);
          var refiere = /^(la |el |a la |al |llevame a la |llevame al |llevame a |quiero la |quiero el |esa|ese|esa misma|la de|llevame ahi|ahi|a esa|a ese)/.test(q) || q.split(' ').length <= 3;
          if (m && refiere && !/\bsala\b/.test(q)) {
            var i = ORD[m[1]]; if (i === -1) i = ctx.lista.length - 1;
            var a = ctx.lista[i]; if (a) { setTimeout(a.fn, 350); return { r: '<p>¡Vamos a «' + esc(a.txt) + '»! 🦋</p>' }; }
          }
          if (/^(esa|ese|a esa|a ese|llevame a esa|llevame a ese|llevame ahi|ahi|esa misma|esa sala)$/.test(q) && ctx.lista.length === 1) { var b = ctx.lista[0]; setTimeout(b.fn, 350); return { r: '<p>¡Vamos! 🦋</p>' }; }
        }
        return null;
      }

      /* ---------- 3. varias órdenes en una frase ---------- */
      var VERBOS = null;
      function verbos() { if (!VERBOS) { VERBOS = {}; [V_ON, V_OFF, V_UP, V_DOWN, V_SET, V_OPEN].forEach(function (l) { l.forEach(function (v) { if (v.indexOf(' ') === -1) VERBOS[v] = 1; }); }); delete VERBOS.no; delete VERBOS.sin; delete VERBOS.mas; delete VERBOS.menos; } return VERBOS; }
      function verboDe(p) { var w = p.split(' '); for (var i = 0; i < w.length; i++) if (verbos()[w[i]]) return w[i]; return null; }
      function partes(q) {
        var ps = q.split(/ (?:y|e|tambien|ademas|luego|despues|y tambien|y luego|y ademas) /).map(function (x) { return x.trim(); }).filter(Boolean);
        if (ps.length < 2) return null;
        var v = verboDe(ps[0]); if (!v) return null;
        var out = ps.map(function (p, i) { return i && !verboDe(p) ? v + ' ' + p : p; });
        /* solo si cada parte apunta a un ajuste distinto */
        var ids = {};
        for (var i = 0; i < out.length; i++) {
          var o = buscarObjetivo(' ' + out[i] + ' ');
          var modo = /\b(modo digital|digital|modo antiguo|antiguo)\b/.test(out[i]);
          if (!o && !modo) return null;
          var id = modo ? 'modo' : o.tipo + o.id; if (ids[id]) return null; ids[id] = 1;
        }
        return out;
      }
      function variasOrdenes(q) {
        var ps = partes(q); if (!ps) return null;
        var rs = [];
        ps.forEach(function (p) { var o = null; try { o = ordenModo(p) || ejecutarOrden(p); } catch (e) {} if (o) rs.push(o); });
        if (rs.length < 2) return rs[0] || null;
        var des = rs.filter(function (r) { return r.deshacer; }).map(function (r) { return r.deshacer; }).reverse();
        var vistosR = {};
        return { r: rs.map(function (r) { return r.r; }).filter(function (h) { if (vistosR[h]) return false; vistosR[h] = 1; return true; }).join(''), orden: true, deshacer: des.length ? function () { des.forEach(function (f) { try { f(); } catch (e) {} }); } : null };
      }

      /* ---------- 5. «¿Quisiste decir…?» ---------- */
      function parecidas(q) {
        var ts = tokens(q); if (!ts.length) return [];
        var lista = [];
        KB.concat(EXTRA).forEach(function (e) {
          var p = 0, mejorK = e.k[0];
          e.k.forEach(function (k) {
            var nk = normalizar(k).split(' '), pk = 0;
            ts.forEach(function (w) { nk.forEach(function (x) { if (x.length >= 3 && (x === w || lev(w, x, 1) <= 1 || (x.length > 4 && w.length > 4 && (x.indexOf(w) === 0 || w.indexOf(x) === 0)))) pk++; }); });
            if (pk > p) { p = pk; mejorK = k; }
          });
          if (p) lista.push({ k: mejorK, p: p });
        });
        lista.sort(function (a, b) { return b.p - a.p; });
        var vistos = {};
        return lista.filter(function (x) { var n = normalizar(x.k); if (vistos[n]) return false; vistos[n] = 1; return true; }).slice(0, 3).map(function (x) {
          var t = x.k.charAt(0).toUpperCase() + x.k.slice(1);
          return /^(que|como|donde|cual|cuando|quien|por que|para que)\b/.test(normalizar(x.k)) ? '¿' + t + '?' : t;
        });
      }

      /* ---------- 14. preguntas sin respuesta (solo en este dispositivo) ---------- */
      var CLAVE_SR = 'mar-sin-respuesta';
      function guardarSinRespuesta(txt) {
        try {
          var l = JSON.parse(localStorage.getItem(CLAVE_SR) || '[]');
          txt = censurar(txt);
          if (!l.some(function (x) { return x.q === txt; })) l.push({ q: txt, p: PAGINA || ('sala ' + salaActual()), f: new Date().toISOString().slice(0, 10) });
          localStorage.setItem(CLAVE_SR, JSON.stringify(l.slice(-150)));
        } catch (e) {}
      }
      function sinRespuesta() { try { return JSON.parse(localStorage.getItem(CLAVE_SR) || '[]'); } catch (e) { return []; } }
      function respSinRespuesta() {
        var l = sinRespuesta();
        if (!l.length) return { r: '<p>No tengo preguntas pendientes: todo lo que me han preguntado en este dispositivo lo he sabido contestar 🦋</p>' };
        return { r: '<p>Estas son las <strong>' + l.length + '</strong> preguntas que no supe contestar en este dispositivo (para enseñarme después):</p><ul style="margin:4px 0 0;padding-left:16px;max-height:180px;overflow:auto">' +
            l.slice(-40).reverse().map(function (x) { return '<li>' + esc(x.q) + ' <span style="opacity:.6">· ' + esc(x.p) + ' · ' + x.f + '</span></li>'; }).join('') + '</ul>',
          acciones: [
            { txt: 'Copiar la lista', fn: function () { try { navigator.clipboard.writeText(l.map(function (x) { return x.q + '\t' + x.p + '\t' + x.f; }).join('\n')); mensajeMona({ r: '<p>✅ Copié la lista.</p>' }, 200); } catch (e) {} } },
            { txt: 'Borrar la lista', fn: function () { try { localStorage.removeItem(CLAVE_SR); } catch (e) {} mensajeMona({ r: '<p>✅ Borré la lista.</p>' }, 200); } }
          ] };
      }

      /* ---------- 11. respuestas cortas ---------- */
      var CLAVE_CORTAS = 'mar-cortas', CLAVE_LEER = 'mar-leer';
      function cortas() { try { var c = localStorage.getItem(CLAVE_CORTAS); if (c === '1') return true; if (c === '0') return false; } catch (e) {} return etapa() === 'nino'; }
      function acortar(res) {
        ctx.mas = null;
        if (!cortas() || !res || !res.r || res.orden) return res;
        var div = document.createElement('div'); div.innerHTML = res.r;
        var bloques = div.children; if (bloques.length < 2) return res;
        ctx.mas = res.r;
        var copia = {}; for (var k in res) copia[k] = res[k];
        copia.r = bloques[0].outerHTML + '<p style="opacity:.75">Dime «<strong>más</strong>» si quieres saber más.</p>';
        return copia;
      }

      /* ---------- 15. gancho opcional a una IA ---------- */
      function urlIA() { try { return String((window.museoData && window.museoData.marIA) || window.MAR_IA_URL || '').trim(); } catch (e) { return ''; } }
      function preguntarIA(txt, siFalla) {
        var url = urlIA(); if (!url || !window.fetch) return false;
        var ctl = window.AbortController ? new AbortController() : null, tt = setTimeout(function () { if (ctl) ctl.abort(); }, 9000);
        estado('Pensando…');
        fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctl ? ctl.signal : undefined,
          body: JSON.stringify({ pregunta: txt, pagina: PAGINA || 'sala', sala: salaActual() }) })
          .then(function (r) { return r.json(); })
          .then(function (j) {
            clearTimeout(tt);
            var t = String((j && (j.respuesta || j.answer || j.texto)) || '').trim(); if (!t) throw 0;
            if (filtrarGroserias(t).hubo) throw 0;                                              /* nunca se muestra una respuesta con groserías */
            mensajeMona({ r: t.split(/\n{2,}/).map(function (p) { return '<p>' + esc(p).replace(/\n/g, '<br>') + '</p>'; }).join('') + '<p style="opacity:.6;font-size:.9em">Respuesta generada automáticamente.</p>' });
          })
          .catch(function () { clearTimeout(tt); siFalla(); });
        return true;
      }

      /* ---------- edad dicha en la plática ---------- */
      function edadDicha(q) {
        if (/\b(olvida mi edad|borra mi edad|no quiero decir mi edad|prefiero no decir mi edad)\b/.test(q)) return 'borrar';
        var m = q.match(/\btengo (\d{1,3}) (anos|ano|anitos)\b/); if (m) { var n = +m[1]; if (n >= 3 && n <= 110) return grupoDeEdad(n); }
        if (/\b(soy (un |una )?(nino|nina|ninos|ninas)|soy chiquito|soy chiquita|hablame como nino|hablame como nina)\b/.test(q)) return 'nino';
        if (/\b(soy (un |una )?(adolescente|chavo|chava|joven|puberto)|estoy en la secundaria|estoy en la prepa|hablame como adolescente)\b/.test(q)) return 'adolescente';
        if (/\b(soy (un |una )?(adulto mayor|adulta mayor|persona mayor|abuelo|abuela|abuelito|abuelita|jubilado|jubilada)|soy de la tercera edad|hablame como adulto mayor)\b/.test(q)) return 'mayor';
        if (/\b(soy (un |una )?(adulto|adulta)|hablame como adulto|hablame normal|hablame como adulta)\b/.test(q)) return 'adulto';
        return null;
      }
      function respEdad(e) {
        try { if (e === 'borrar') localStorage.removeItem(CLAVE_ETAPA); else localStorage.setItem(CLAVE_ETAPA, e); } catch (x) {}
        try { document.dispatchEvent(new CustomEvent('focine-etapa')); } catch (x) {}
        var r = {
          borrar: '<p>✅ Listo, olvidé tu grupo de edad. Te hablaré como a cualquier persona.</p>',
          nino: '<p>¡Genial! 🎉 Te voy a explicar todo fácil y cortito. Si quieres saber más de algo, dime «más». 🦋</p>',
          adolescente: '<p>¡Va! 👍 Te contesto directo y al grano. Pregúntame lo que quieras.</p>',
          adulto: '<p>✅ Perfecto, te contesto con toda la información.</p>',
          mayor: '<p>✅ Con mucho gusto. Te hablaré con calma y claridad, y haré mis mensajes más grandes. Si quieres que te lea en voz alta, dime «quiero que me lea».</p>'
        }[e];
        return { r: r + '<p style="opacity:.7;font-size:.9em">Solo recuerdo tu grupo de edad en este dispositivo, nunca los años.</p>', orden: true };
      }
      /* ---------- palabras del lugar (data.js → glosario) ---------- */
      function glosarioDe(q) {
        var g = (window.museoData && window.museoData.glosario) || {}, m = q.match(/^(que es|que son|que significa|que quiere decir|que es un|que es una|que es el|que es la|define|significado de)\s+(un |una |el |la |los |las )?(.+?)$/);
        if (!m) return null;
        var t = m[3].trim(), mejor = null;
        Object.keys(g).forEach(function (k) { var nk = normalizar(k); if (nk === t || nk + 's' === t || nk === t.replace(/es$/, '')) mejor = [k, g[k]]; });
        return mejor;
      }

      /* ---------- la clasificación (también para las pruebas) ---------- */
      function clasificar(txt) {
        var q = preparar(txt), qq = ' ' + q + ' ';
        /* MAR PLUS (mar-plus.js): recorrido guiado, órdenes nuevas, juegos, resumen… va primero */
        if (PLUS && typeof PLUS.clasificar === 'function') {
          var px = null; try { px = PLUS.clasificar(q, txt); } catch (e) { px = null; }
          if (px && px.id) return { tipo: 'mas', q: q, id: px.id, run: px.run };
        }
        if (/\b(preguntas sin respuesta|que no supiste|lo que no supiste)\b/.test(q)) return { tipo: 'sinrespuesta', q: q };
        var ed = edadDicha(q); if (ed) return { tipo: 'edad', q: q, e: ed };
        var gl = glosarioDe(q); if (gl) return { tipo: 'glosario', q: q, k: gl[0] };
        if (/\b(respuestas cortas|lenguaje sencillo|respuestas breves|habla sencillo)\b/.test(q)) return { tipo: 'cortas', q: q };
        if (/\b(respuestas completas|respuestas largas)\b/.test(q)) return { tipo: 'largas', q: q };
        if (porContextoSeco(q)) return { tipo: 'contexto', q: q };
        if (ctx.lista.length && q.split(' ').length <= 5 && /\b(primer|primera|primero|segunda|segundo|tercera|tercer|tercero|cuarta|cuarto|ultima|ultimo|esa|ese|ahi)\b/.test(q) && !/\bsala \d/.test(q)) return { tipo: 'contexto', q: q };
        var ps = partes(q); if (ps) return { tipo: 'varias', q: q, n: ps.length };
        if (!PREGUNTA.test(q)) {
          if (/\b(modo digital|modo antiguo|cambia el modo|cambia de modo)\b/.test(q) || (/\b(digital|antiguo)\b/.test(q) && verboDe(q))) return { tipo: 'orden', q: q, id: 'modo' };
          if (tiene(qq, V_RESET) || /\b(restablece todo|detener todo|deten todo|para todo|parar todo|congela todo)\b/.test(q)) return { tipo: 'orden', q: q, id: 'reset' };
          var qd = qq.replace(/ sin (prisa|filtro|fondo|color|guia|caminar) /g, ' ');
          var dir = tiene(qd, V_RESET) || tiene(qd, V_UP) || tiene(qd, V_DOWN) || tiene(qd, V_OFF) || tiene(qd, V_OPEN) || tiene(qd, V_ON) || tiene(qd, V_SET);
          var ob = dir ? buscarObjetivo(qq) : null;
          if (ob) return { tipo: 'orden', q: q, id: ob.tipo + ':' + ob.id };
        }
        if (RX_AQUI.test(q) && !SITIO) return { tipo: 'aqui', q: q };
        if (RX_FALTA.test(q)) return { tipo: 'falta', q: q };
        var mun = null; MUNIS.forEach(function (m) { m[2].forEach(function (k) { if (qq.indexOf(' ' + k + ' ') !== -1) mun = m; }); });
        var fiestaNom = FIESTAS.some(function (f) { return (f[5] || []).some(function (k) { return qq.indexOf(' ' + k) !== -1; }); });
        var conMes = MESES.some(function (m) { return qq.indexOf(' ' + m + ' ') !== -1; });
        if (RX_FIESTA.test(q) && (fiestaNom || conMes || /fiesta|celebracion|celebra/.test(q)) || (fiestaNom && /\b(cuando|fecha|dia|falta|faltan|cuanto)\b/.test(q)) || (conMes && /\b(fiesta|fiestas|celebra|celebracion|celebraciones)\b/.test(q))) return { tipo: 'fiesta', q: q };
        var kb = responderPuntos(q);
        var ext = mejorExtra(q);
        if (ext && ext.p >= kb.p) return { tipo: 'extra', q: q, k: ext.e.k[0] };
        if (mun) {
          /* «feminicidio en Tecámac», «fiestas de Otumba»: si además del municipio hay un tema con obras, gana el tema */
          var qo = (' ' + q + ' '); mun[2].forEach(function (k) { qo = qo.replace(' ' + k + ' ', ' '); }); qo = qo.trim();
          var temas = tokens(qo).filter(function (w) { return w.length >= 4 && !/^(hay|cosas|informacion|pueblo|pueblos|municipio|cuentame|hablame|sobre)$/.test(w); });
          if (temas.length) { var obT = buscarObras(qo); if (obT.length) return { tipo: 'obra', q: q, qo: qo, n: obT.length, tit: obT[0].tit }; }
          if (kb.p < 12 || /\b(que hay en|de|sobre|cuentame)\b/.test(q)) return { tipo: 'municipio', q: q, m: mun };
        }
        if (RX_BUSCA.test(q)) { var ob2 = buscarObras(q); if (ob2.length) return { tipo: 'obra', q: q, n: ob2.length, tit: ob2[0].tit }; }
        if (kb.e) return { tipo: 'kb', q: q, k: kb.e.k[0], p: kb.p };
        var ob3 = buscarObras(q); if (ob3.length) return { tipo: 'obra', q: q, n: ob3.length, tit: ob3[0].tit };
        return { tipo: 'nada', q: q };
      }
      function porContextoSeco(q) {
        if (q.split(' ').length > 6) return false;
        return RX_REP.test(q) || RX_MAS.test(q) || RX_DESH.test(q) || (RX_SI.test(q) && q !== 'llevame') || RX_NO.test(q);
      }
      function mejorExtra(q) {
        var qq = ' ' + q + ' ', mejor = null, max = 0;
        EXTRA.forEach(function (e) { if (e.soloSala && SITIO) return; e.k.forEach(function (k) { var nk = normalizar(k); if (qq.indexOf(' ' + nk + ' ') !== -1 && nk.length + 4 > max) { max = nk.length + 4; mejor = e; } }); });
        return mejor ? { e: mejor, p: max } : null;
      }

      /* ---------- el flujo completo de una pregunta ---------- */
      function atender(txt) {
        var c = clasificar(txt), q = c.q, res = null;
        switch (c.tipo) {
          case 'mas': try { res = c.run ? c.run() : null; } catch (e) { res = null; try { console.warn('[Mar plus]', e); } catch (x) {} } break;
          case 'sinrespuesta': res = respSinRespuesta(); break;
          case 'edad': res = respEdad(c.e); break;
          case 'glosario': var gg = glosarioDe(q); res = { r: '<p>📖 <strong>' + esc(gg[0].charAt(0).toUpperCase() + gg[0].slice(1)) + ':</strong> ' + esc(gg[1]) + '</p>' }; break;
          case 'cortas': try { localStorage.setItem(CLAVE_CORTAS, '1'); } catch (e) {} res = { r: '<p>✅ Listo: te contestaré <strong>corto y sencillo</strong>. Si quieres saber más, dime «más». Para volver: «respuestas completas».</p>', orden: true }; break;
          case 'largas': try { localStorage.setItem(CLAVE_CORTAS, '0'); } catch (e) {} res = { r: '<p>✅ Listo: vuelvo a contestar completo.</p>', orden: true }; break;
          case 'contexto': res = porContexto(q); break;
          case 'varias': res = variasOrdenes(q); break;
          case 'orden': try { res = ordenModo(q) || ejecutarOrden(q); } catch (e) { res = null; } break;
          case 'aqui': res = respAqui(); break;
          case 'falta': res = respFalta(); break;
          case 'fiesta': res = respFiesta(q); break;
          case 'municipio': res = respMunicipio(c.m); break;
          case 'extra': var ex = mejorExtra(q).e; res = { r: typeof ex.r === 'function' ? ex.r() : ex.r, t: ex.t }; if (res.r && typeof res.r === 'object') { res.ir = res.r.ir; res.r = res.r.r; } break;
          case 'obra': res = respObras(buscarObras(c.qo || q), q); break;
          case 'kb': res = responder(q); break;
        }
        if (res && etapa() === 'nino' && !res.orden && /feminicid|violencia|asesinat|abuso|homicid|delito|carpetas de investigacion/i.test(normalizar(String(res.r || '')))) {
          res = { r: '<p>Ese tema es serio y delicado 💛. Te recomiendo verlo junto con una persona adulta de tu confianza, para que te lo explique y puedan platicarlo.</p>' };
        }
        if (!res && c.tipo !== 'nada') { var c2 = porContexto(q); res = c2 || (responderPuntos(q).e ? responder(q) : null); }
        if (!res) {
          guardarSinRespuesta(String(txt).trim().slice(0, 160));
          var sug = parecidas(q);
          var nada = { r: '<p>Mmm, esa no la sé todavía 🦋' + (sug.length ? ' ¿Quisiste decir…?' : '') + '</p>' +
              (sug.length ? '' : '<p>Prueba preguntándome por ' + (SITIO ? '<strong>las salas</strong>, <strong>qué es el museo</strong>, <strong>las fiestas</strong> o <strong>accesibilidad</strong>' : '<strong>huellas</strong>, <strong>la mariposa</strong>, <strong>las fotos</strong>, <strong>el mapa</strong> o <strong>accesibilidad</strong>') + '.</p>'),
            acciones: sug.map(function (s) { return { txt: s, fn: function () { preguntar(s); } }; }) };
          if (preguntarIA(txt, function () { mensajeMona(nada); recordar(nada); })) return null;
          res = nada;
        }
        return res;
      }

      /* ---------- 12. la plática sigue al cambiar de página ---------- */
      var CLAVE_H = 'mar-historial';
      function historial() { try { return JSON.parse(sessionStorage.getItem(CLAVE_H) || '[]'); } catch (e) { return []; } }
      function guardar(yo, html) {
        try { var h = historial(); h.push({ y: yo ? 1 : 0, h: html }); sessionStorage.setItem(CLAVE_H, JSON.stringify(h.slice(-24))); } catch (e) {}
      }
      function restaurar(chat) {
        var h = historial(); if (!h.length) return false;
        h.forEach(function (x) {
          var m = document.createElement('div'); m.className = 'mona-msj ' + (x.y ? 'mona-msj--yo' : 'mona-msj--mona') + ' mona-msj--antes';
          if (x.y) m.textContent = x.h; else m.innerHTML = x.h;
          chat.appendChild(m);
        });
        var sep = document.createElement('div'); sep.className = 'mona-sep'; sep.textContent = 'Seguimos donde nos quedamos';
        chat.appendChild(sep);
        return true;
      }

      /* ---------- 10. leer en voz alta las respuestas ---------- */
      function leerAuto() {
        try { if (localStorage.getItem(CLAVE_LEER) === '1') return true; if (localStorage.getItem(CLAVE_LEER) === '0') return false; } catch (e) {}
        var f = fotoA11y(); return !!(f && (f.audio || (f.profiles && f.profiles.ceguera)));
      }
      function leerMensaje(m) {
        if (!leerAuto()) return;
        var c = m.cloneNode(true); c.querySelectorAll('.mona-msj__acciones').forEach(function (x) { x.remove(); });
        var t = c.textContent.replace(/[🦋✅🎉↶]/g, '').replace(/\s+/g, ' ').trim();
        if (t) hablar(t);
      }

      return { atender: atender, clasificar: clasificar, recordar: recordar, acortar: acortar, guardar: guardar, restaurar: restaurar, leerAuto: leerAuto, leerMensaje: leerMensaje,
        CLAVE_LEER: CLAVE_LEER, sinRespuesta: sinRespuesta, preparar: preparar,
        /* para mar-plus.js */
        obras: obras, buscarObras: buscarObras, respObras: respObras, accionObra: accionObra, tipoTxt: tipoTxt, resumen: resumen,
        cercana: cercana, posCam: posCam, visto: visto, elDeItem: elDeItem, salaActual: salaActual,
        FIESTAS: FIESTAS, diasA: diasA, fechaF: fechaF, vocabReset: function () { VOC = null; FON = null; } };
    })();

    /* 9. dictar por voz */
    var Reconoce = window.SpeechRecognition || window.webkitSpeechRecognition || null;
    var oyendo = null;
    function dictar(btn, inp) {
      if (!Reconoce) return;
      if (oyendo) { try { oyendo.stop(); } catch (e) {} return; }
      var r; try { r = new Reconoce(); } catch (e) { return; }
      r.lang = 'es-MX'; r.interimResults = true; r.maxAlternatives = 1;
      var final = '';
      oyendo = r; btn.classList.add('es-oyendo'); btn.setAttribute('aria-pressed', 'true'); estado('Te escucho…');
      callarVoz();
      r.onresult = function (e) {
        var t = ''; for (var i = e.resultIndex; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) final = t; }
        inp.value = censurar(final || t);
      };
      r.onerror = function (e) { if (e && e.error === 'not-allowed') mensajeMona({ r: '<p>Necesito permiso para usar el micrófono. Revisa el candado junto a la dirección de la página.</p>' }, 200); };
      r.onend = function () {
        oyendo = null; btn.classList.remove('es-oyendo'); btn.setAttribute('aria-pressed', 'false'); estado('En línea · pregúntame lo que quieras');
        var v = (final || inp.value).trim(); if (v) { inp.value = ''; preguntar(v); }      /* preguntar() tapa y filtra las groserías */
      };
      try { r.start(); } catch (e) { oyendo = null; btn.classList.remove('es-oyendo'); }
    }

    /* 13. pruebas: abre cualquier página con ?probar-mar y mira el resultado */
    if (/[?&]probar-mar\b/.test(location.search)) {
      var sp = document.createElement('script'); sp.src = 'assets/js/sala-3d/interfaz/mar-pruebas.js'; sp.defer = true; document.head.appendChild(sp);
    }
    window.Mar = { clasificar: MARX.clasificar, preparar: MARX.preparar, sinRespuesta: MARX.sinRespuesta, preguntar: function (t) { mostrarPanel(); cambiarVista('chat'); preguntar(t); } };

    /* MAR PLUS: puente para mar-plus.js (recorrido guiado completo, órdenes nuevas, juegos, avisos…).
       El módulo recibe estas herramientas y entrega { clasificar(q, txt) → { id, run } | null }. */
    window.Mar.extender = function (modulo) {
      PLUS = modulo || null;
      MARX.vocabReset();                              /* el corrector aprende las palabras nuevas */
      return {
        S3D: S3D, SITIO: SITIO, PAGINA: PAGINA, ESTA_TACTIL: ESTA_TACTIL,
        normalizar: normalizar, esc: esc, etapa: etapa, romano: romano,
        hablar: hablar, callarVoz: callarVoz, sClick: sClick, sLogro: sLogro,
        A11yListo: A11yListo, fotoA11y: fotoA11y, llamar: llamar, irA_pagina: irA_pagina, salasDelMuseo: salasDelMuseo,
        listo: listo, noPude: noPude,
        abrirChat: function () { mostrarPanel(); cambiarVista('chat'); },
        cerrar: cerrar, preguntar: function (t) { mostrarPanel(); cambiarVista('chat'); preguntar(t); },
        mostrar: function (res) { mostrarPanel(); cambiarVista('chat'); mensajeMona(res, 300); },
        panel: function () { return elPanel; }, orbe: function () { return elOrb; },
        abierto: function () { return !!(elPanel && elPanel.classList.contains('is-visible')); },
        enChat: function () { return vista === 'chat'; },
        fichaAbierta: fichaAbierta, enPortada: enPortada, leerAuto: MARX.leerAuto, sinAnimacion: sinAnimacion,
        X: MARX
      };
    };
    if (!window.__marPlusCargado) {
      window.__marPlusCargado = true;
      var spx = document.createElement('script'); spx.src = 'assets/js/sala-3d/interfaz/mar-plus.js'; spx.defer = true; document.head.appendChild(spx);
    }


    if (SITIO) {
      var ponerOrb = function () { crearDOM(); if (elOrb && !(elPanel && elPanel.classList.contains('is-visible'))) elOrb.classList.add('is-visible'); };
      if (document.readyState === 'complete') setTimeout(ponerOrb, 1200); else window.addEventListener('load', function () { setTimeout(ponerOrb, 1200); });
    }

    /* ---------- sugerencias y estilo según la edad ---------- */
    var SUG_EDAD = {
      nino: SITIO
        ? ['¿Qué es el museo?', '¿Qué juegos hay?', '¿Quién eres?', '¿Qué es un metate?', '¿Cuál es la próxima fiesta?', 'Llévame a la sala 1', 'Quiero que me lea']
        : ['¿Cómo me muevo?', '¿Qué es esto?', '¿Qué son las huellas?', '¿Qué me falta?', 'Llévame a la siguiente obra', '¿Qué es un rebozo?', 'Quiero que me lea'],
      adolescente: SITIO
        ? ['¿Qué salas hay?', '¿Qué juegos hay?', '¿Qué es el museo?', 'Activa el modo oscuro', '¿Funciona en celular?', '¿Cuál es la próxima fiesta?', '¿Quién lo hace?']
        : ['¿Qué es esto?', '¿Qué me falta?', 'Llévame a la siguiente obra', 'Atajos de teclado', 'Activa el modo oscuro', '¿Qué pasa al terminar?'],
      mayor: SITIO
        ? ['Pon la letra más grande', '¿Cómo entro a una sala?', 'Quiero que me lea', '¿Qué salas hay?', '¿Qué es el museo?', 'Quita las animaciones', '¿Funciona en celular?']
        : ['¿Cómo me muevo?', 'Llévame a la siguiente obra', 'Pon la letra más grande', 'Quiero que me lea', '¿Qué es esto?', 'Me mareo', 'Quita las animaciones']
    };
    function pintarSugerencias() {
      if (!elPanel) return;
      var sug = elPanel.querySelector('[data-r="sug"]'); if (!sug) return;
      sug.innerHTML = '';
      (SUG_EDAD[etapa()] || SUGERENCIAS).forEach(function (s) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = s;
        b.addEventListener('click', function () { preguntar(s); });
        sug.appendChild(b);
      });
    }
    function aplicarEtapa() {
      if (!elPanel) return;
      ['nino', 'adolescente', 'adulto', 'mayor'].forEach(function (e) { elPanel.classList.toggle('mona--e-' + e, etapa() === e); });
      if (elOrb) elOrb.classList.toggle('mona-orb--grande', etapa() === 'mayor');
    }
    document.addEventListener('focine-etapa', function () { pintarSugerencias(); aplicarEtapa(); });
    window.addEventListener('storage', function (e) { if (e.key === CLAVE_ETAPA) { pintarSugerencias(); aplicarEtapa(); } });

    /* API pública */
    window.abrirTutorialVideojuego = function (paso) { abrir(typeof paso === 'number' ? paso : 0); };
    window.FOCINE_MONA = {
      abrir: function (n) { abrir(n); },
      cerrar: cerrar,
      preguntar: function (txt) { if (!elPanel || !elPanel.classList.contains('is-visible')) abrir(); preguntar(txt); },
      reiniciar: function () { guardado = { visto: {}, misiones: {}, fin: false, leccion: 0 }; guardar(); }
    };

    inyectarEstilos();
  }

  /* ======================================================================
     REGISTRO EN SalaPartes O MODO AUTÓNOMO
     ====================================================================== */
  if (window.SalaPartes && typeof window.SalaPartes.parte === 'function') {
    window.SalaPartes.parte('interfaz/tutorial-videojuego', function* (S3D) {
      'use strict';
      S3D.abrirTutorialVideojuego = function (p) {
        if (window.abrirTutorialVideojuego) window.abrirTutorialVideojuego(p);
      };
      yield;
      yield;
      registrarEnSala(S3D);
    });
  } else {
    var go = function () { registrarEnSala(window.S3D || {}); };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', go); else go();
  }
})();