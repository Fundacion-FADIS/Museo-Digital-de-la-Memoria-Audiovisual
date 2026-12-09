/* ============================================================
   fluidez.js — Archivo FOCINE
   LA FLUIDEZ DE LA SALA 3D, EN TODAS LAS PÁGINAS (portada, salas, créditos, legales, QR…)
   Va en el <head> de cada página, ANTES de las hojas de estilo y de los demás scripts
   (es pequeño y no espera a nada): así la calidad ya está puesta antes del primer cuadro.

   TRES CALIDADES (las mismas de la sala 3D, y se comparten con ella en la visita):
     alta  → todo como está diseñado.
     media → sin desenfoques detrás de paneles (el panel se vuelve casi opaco, se lee igual),
             sin capas de más (will-change), las animaciones que no se ven se pausan, las que
             repintan mucho (desenfoque, sombra, fondo que se desliza) se pausan si son infinitas,
             las secciones de abajo no se dibujan hasta que te acercas (content-visibility),
             los lienzos animados van a 30 cuadros por segundo y a menor resolución.
     baja  → lo esencial que se ve bien: además, las entradas animadas aparecen ya puestas,
             las animaciones infinitas se quedan quietas y los lienzos animados se detienen.

   AUTOMÁTICA (lo normal):
     · Al entrar elige por el equipo (memoria, núcleos, tarjeta de video, si es teléfono y si
       pidió ahorrar datos). Si en esta visita ya se ajustó (aquí o en la sala 3D), empieza ahí.
     · Mide de verdad los cuadros por segundo. Si va lenta (menos de ~45 por segundo durante
       3 segundos seguidos), baja de calidad. Si va holgada (~57 o más) medio minuto, prueba
       subir; si al subir se atora, regresa y ya no lo vuelve a intentar en esta visita.
   MENÚ DE ACCESIBILIDAD → pestaña "Fluidez" (ahora en todas las páginas):
     · Calidad: Automática, Alta, Media o Baja (fija).
     · Ver cuadros por segundo.
   Para probar: ?gama=alta | media | baja en el link (igual que en la sala 3D).

   PARA OTROS SCRIPTS:
     window.FocineFluidez.nivel()          → 'alta' | 'media' | 'baja'
     window.FocineFluidez.alMenos('media') → true / false
     window.FocineFluidez.cada(fn)         → avisa cuando cambia la calidad
     window.FocineFluidez.dpr(max)         → resolución recomendada para un lienzo
     window.FocineFluidez.cuadroCada()     → ms mínimos entre cuadros de un lienzo animado (0 = todos)
     en <html>: clases fx-alta / fx-media / fx-baja y data-fluidez="…"
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineFluidez) return;
  var html = document.documentElement;
  var ORDEN = ['baja', 'media', 'alta'];
  var CLAVE = 'focine-gama';                       /* la misma que usa la sala 3D (sessionStorage) */
  var nivel = null, oyentes = [], modo = 'auto', verFps = false;
  function valido(n) { return ORDEN.indexOf(n) >= 0; }
  function sesion(k, v) { try { if (v === undefined) return sessionStorage.getItem(k) || ''; sessionStorage.setItem(k, v); } catch (e) { return ''; } }
  var forzada = null;
  try { forzada = (location.search.match(/[?&]gama=(alta|media|baja)\b/) || [])[1] || null; } catch (e) {}
  /* lo que se eligió en el menú de accesibilidad (se guarda en localStorage "focine-a11y") */
  (function leerMenu() {
    try {
      var s = JSON.parse(localStorage.getItem('focine-a11y') || 'null');
      if (s && valido(s.calidad)) modo = s.calidad;
      if (s) verFps = !!s.verFps;
    } catch (e) {}
  })();
  function pedida() { if (forzada) return forzada; if (modo !== 'auto' && valido(modo)) return modo; return ''; }

  /* ---------- 1. el equipo ---------- */
  var tactil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  function porEquipo() {
    var pts = 0, mem = +navigator.deviceMemory || 0, nuc = +navigator.hardwareConcurrency || 0, con = navigator.connection || {};
    if (mem && mem <= 2) pts += 2; else if (mem && mem <= 4) pts += 1;
    if (nuc && nuc <= 2) pts += 2; else if (nuc && nuc <= 4) pts += 1;
    if (tactil) pts += 1;
    if (con.saveData) pts += 2;
    if (/^(slow-2g|2g)$/.test(con.effectiveType || '')) pts += 1;
    /* la tarjeta de video (sin crear un contexto si no hace falta: solo si lo anterior no decide) */
    if (pts < 3) {
      try {
        var cv = document.createElement('canvas'), gl = cv.getContext('webgl', { failIfMajorPerformanceCaveat: true }) || null;
        if (!gl) pts += 2;
        else {
          var info = gl.getExtension('WEBGL_debug_renderer_info'), t = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) || '');
          if (/swiftshader|llvmpipe|software|mali-[234]\d\d|mali-t[678]|adreno[^0-9]*[2-4]\d\d\b|powervr sgx|\bgma\b|intel\(r\) hd graphics( [2-4]\d{3})?\s*$/i.test(t)) pts += 2;
          /* dic. 2026: tarjetas de gama media de teléfono (Mali-G31/G51/G52/G57, Adreno 5xx y 610–619, PowerVR GE/GM):
             con más de 4 GB de memoria empezaban en ALTA y se trababan los primeros segundos hasta que bajaba sola */
          else if (/mali-g(31|51|52|57)\b|adreno[^0-9]*(5\d\d|61\d)\b|powervr (ge|gm)\d/i.test(t)) pts += 1;
          var ext = gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext();
        }
      } catch (e) {}
    }
    return pts >= 3 ? 'baja' : pts >= 2 ? 'media' : 'alta';
  }
  function inicial() {
    var p = pedida(); if (p) return p;
    var g = sesion(CLAVE); if (valido(g)) return g;
    return porEquipo();
  }

  /* ---------- 2. poner una calidad ---------- */
  function poner(n, porQue) {
    if (!valido(n) || n === nivel) return false;
    var antes = nivel; nivel = n;
    ORDEN.forEach(function (k) { html.classList.toggle('fx-' + k, k === n); });
    html.setAttribute('data-fluidez', n);
    if (!pedida()) sesion(CLAVE, n);
    cambioT = performance.now();
    if (antes) aplicarDom();
    oyentes.forEach(function (f) { try { f(n, antes); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent('focine-fluidez', { detail: { nivel: n, antes: antes, porQue: porQue || '' } })); } catch (e) {}
    if (antes && window.console) console.info('[Fluidez] Calidad ' + n + (porQue ? ' (automática: ' + (porQue === 'baja' ? 'iba lenta' : 'va holgada') + ')' : ''));
    pintarEstado();
    return true;
  }

  /* ---------- 3. lo que cambia con la calidad: estilos (sin tocar cada hoja) ---------- */
  var CSS = [
    /* media y baja: sin capas de más ni desenfoques detrás de paneles */
    'html.fx-media *, html.fx-baja *, html.fx-media *::before, html.fx-baja *::before, html.fx-media *::after, html.fx-baja *::after { will-change: auto !important; }',
    'html.fx-media *:not(.fx-conserva), html.fx-baja *:not(.fx-conserva), html.fx-media *::before, html.fx-baja *::before, html.fx-media *::after, html.fx-baja *::after { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; }',
    /* el fondo de la página fijo obliga a repintar todo al bajar */
    'html.fx-media *, html.fx-baja * { background-attachment: scroll !important; }',
    /* baja: sin sombras de texto ni desenfoques de adorno (las fotos y los íconos se quedan como están) */
    'html.fx-baja *:not(img):not(svg):not(video):not(canvas):not(picture) { text-shadow: none !important; }',
    'html.fx-baja .pp-intro__grano, html.fx-baja .pp-polvo { display: none !important; }',   /* grano de película y polvo de proyector: puro adorno */
    /* dic. 2026: el grano de la portada (pz-grano) es una capa de pantalla completa con mezcla «multiply» que se mueve
       4 veces por segundo; casi no se ve (opacidad 4 %) y en media y baja obligaba a volver a mezclar toda la pantalla.
       En baja, la capa de tono tampoco se mezcla: el mismo color, puesto encima con transparencia. */
    'html.fx-media .pz-grano, html.fx-baja .pz-grano { display: none !important; }',
    'html.fx-baja .pz-tono { mix-blend-mode: normal !important; opacity: .55; }',
    /* las secciones de abajo no se dibujan hasta acercarse (las elige fluidez.js: solo las que no tienen nada fijo dentro) */
    'html.fx-media .fx-diferida, html.fx-baja .fx-diferida { content-visibility: auto; }',
    /* recuadro de cuadros por segundo (como en la sala 3D) */
    '.fx-fps { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 12px); transform: translateX(-50%); z-index: 2147483000; pointer-events: none;',
    '  padding: .3em .85em; border-radius: 999px; font: 600 .75rem/1.3 system-ui, -apple-system, "Segoe UI", sans-serif; background: rgba(20,16,12,.86); color: #f4ead0;',
    '  border: 1px solid rgba(201,147,47,.55); max-width: calc(100vw - 24px); text-align: center; }',
    /* modos de accesibilidad: crece con el texto (rem), letra de lectura, contraste alto, grosor */
    'html.a11y-contraste-alto .fx-fps { background: #000; color: #fff; border: 2px solid #fff; } html.a11y-contraste-alto .fx-fps b { color: #ffd166; }',
    'html.a11y-grosor .fx-fps { font-weight: 800; } html.a11y-font-opendyslexic .fx-fps { font-family: OpenDyslexic, system-ui, sans-serif; }',
    /* el texto grande de las páginas usa zoom por zonas (no cambia la letra base): el recuadro crece igual que ellas */
    'html.a11y-texto-1 .fx-fps { zoom: 1.15; } html.a11y-texto-2 .fx-fps { zoom: 1.3; } html.a11y-texto-3 .fx-fps { zoom: 1.45; }',
    '.fx-fps b { color: #e0b25a; } .fx-fps[hidden] { display: none; }',
    'html[data-mode="digital"] .fx-fps { background: rgba(6,16,20,.88); color: #d8fff9; border-color: rgba(56,230,212,.5); } html[data-mode="digital"] .fx-fps b { color: #38e6d4; }'
  ].join('\n');
  (function estilos() {
    var st = document.createElement('style'); st.id = 'focine-fluidez-css'; st.textContent = CSS;
    (document.head || html).appendChild(st);
  })();

  /* ---------- 4. lo que cambia con la calidad en la página ---------- */
  /* paneles que tenían desenfoque detrás: sin él, el fondo se vuelve casi opaco para que se lean igual */
  var opacos = [];
  function alfaDe(c) { var m = /rgba?\(([^)]+)\)/.exec(c || ''); if (!m) return 1; var p = m[1].split(/[\s,\/]+/).filter(Boolean); return p.length > 3 ? parseFloat(p[3]) : 1; }
  function opacar() {
    soltarOpacos();
    if (nivel === 'alta') return;
    marcarDesenfoques();
    Array.prototype.forEach.call(document.querySelectorAll('[data-fx-bf]'), function (el) {
      if (el.classList.contains('fx-conserva')) return;
      var bg = getComputedStyle(el).backgroundColor, m = /rgba?\(([^)]+)\)/.exec(bg || ''); if (!m) return;
      var p = m[1].split(/[\s,\/]+/).filter(Boolean), a = p.length > 3 ? parseFloat(p[3]) : 1;
      if (a >= 0.9 || a === 0) return;                                  /* ya opaco, o transparente a propósito */
      opacos.push([el, el.style.backgroundColor]);
      el.style.backgroundColor = 'rgba(' + p[0] + ',' + p[1] + ',' + p[2] + ',' + Math.max(0.93, a) + ')';
    });
  }
  function soltarOpacos() { opacos.forEach(function (q) { q[0].style.backgroundColor = q[1]; }); opacos = []; }
  /* el color «congelado» se vuelve a tomar cuando cambia la paleta: modo Antiguo/Digital o «Colores a tu gusto»
     (antes se quedaba el beige del modo Antiguo pegado en el encabezado al pasar a Digital) */
  var reOpacarT = 0;
  function reOpacar() { if (!opacos.length) return; clearTimeout(reOpacarT); reOpacarT = setTimeout(function () { soltarOpacos(); requestAnimationFrame(function () { try { aplicarDom(); } catch (e) {} }); }, 950); }
  try { new MutationObserver(reOpacar).observe(html, { attributes: true, attributeFilter: ['data-mode'] }); } catch (e) {}
  document.addEventListener('focine-tono', reOpacar);
  /* LAS HOJAS DE ESTILO, leídas una sola vez (y otra solo si se agregan hojas): qué selectores llevan
     desenfoque detrás y cuáles dejan algo fijo o pegajoso (así no hay que medir elemento por elemento) */
  function recorrerUna(h, bf, fijos) { try { recorrerReglas(h.cssRules, bf, fijos); } catch (e) { /* hoja de otro sitio */ } }
  function limpio(x) { return x.replace(/::?(before|after|backdrop|placeholder|selection|marker)\b.*$/i, '').replace(/:(hover|focus|focus-visible|focus-within|active)\b/g, '').trim(); }
  function recorrerReglas(reglas, bf, fijos) {
    for (var i = 0; reglas && i < reglas.length; i++) {
      var r = reglas[i];
      if (r.cssRules && !r.selectorText) { recorrerReglas(r.cssRules, bf, fijos); continue; }
      var st = r.style; if (!st || !r.selectorText) continue;
      var b = st.getPropertyValue('backdrop-filter') || st.getPropertyValue('-webkit-backdrop-filter'), pos = st.getPropertyValue('position');
      var esBf = b && b !== 'none', esFijo = pos === 'fixed' || pos === 'sticky' || pos === '-webkit-sticky';
      if (!esBf && !esFijo) continue;
      r.selectorText.split(',').forEach(function (x) {
        x = x.trim(); if (!x || /^html\.fx-/.test(x) || /^\.fx-fps/.test(x)) return;
        if (esBf && !/::?(before|after|backdrop|placeholder|selection)/i.test(x)) bf.push(limpio(x));
        if (esFijo) { var c = limpio(x); if (c) fijos.push(c); }
      });
    }
  }
  var hojas = { n: -1, bf: [], fijos: [] }, leidas = typeof WeakMap === 'function' ? new WeakMap() : null;
  function leerHojas() {
    var n = document.styleSheets.length; if (n === hojas.n) return hojas;
    var bf = [], fijos = [];
    function recorrer(reglas) { recorrerReglas(reglas, bf, fijos); }
    /* cada hoja se lee UNA vez (las que agregan los scripts después se leen al aparecer) */
    Array.prototype.forEach.call(document.styleSheets, function (h) {
      if (leidas) { leerUna(h); var ya = leidas.get(h); if (ya) { bf.push.apply(bf, ya[0]); fijos.push.apply(fijos, ya[1]); } return; }
      try { recorrer(h.cssRules); } catch (e) { /* hoja de otro sitio */ }
    });
    hojas = { n: n, bf: bf, fijos: fijos };
    return hojas;
  }
  /* lo leído de cada hoja de archivo se guarda (por archivo y tamaño): en las demás páginas y visitas
     no se vuelve a leer; si el archivo cambia de tamaño, se lee otra vez */
  var MEMO = 'focine-fx-hojas', memo = null;
  function memoria() { if (memo) return memo; try { memo = JSON.parse(localStorage.getItem(MEMO) || '{}') || {}; } catch (e) { memo = {}; } return memo; }
  function claveHoja(h) {
    if (!h.href) return '';
    var t = 0; try { var e = performance.getEntriesByName(h.href)[0]; t = e ? (e.decodedBodySize || e.encodedBodySize || 0) : 0; } catch (x) {}
    return t ? h.href.replace(/[?#].*$/, '') + '|' + t : '';
  }
  function leerUna(h) {
    if (!leidas || leidas.get(h)) return;
    var k = claveHoja(h), M = k ? memoria() : null;
    if (M && M[k]) { leidas.set(h, M[k]); return; }
    var bf = [], fijos = []; recorrerUna(h, bf, fijos);
    leidas.set(h, [bf, fijos]);
    if (M) { M[k] = [bf, fijos]; try { localStorage.setItem(MEMO, JSON.stringify(M)); } catch (e) {} }
  }
  function todos(sels) {
    var L = [];
    sels.forEach(function (x) { try { Array.prototype.forEach.call(document.querySelectorAll(x), function (el) { L.push(el); }); } catch (e) {} });
    return L;
  }
  /* leer las hojas nuevas de a una por rato libre (la primera lectura de una hoja grande es lo caro) */
  function prepararHojas(fin) {
    var pend = leidas ? Array.prototype.filter.call(document.styleSheets, function (h) { return !leidas.get(h); }) : [];
    (function una() {
      if (!pend.length) { hojas.n = -1; try { fin(); } catch (e) {} return; }
      try { leerUna(pend.shift()); } catch (e) {}
      enRato(una);
    })();
  }
  function marcarDesenfoques() { todos(leerHojas().bf).forEach(function (el) { el.setAttribute('data-fx-bf', '1'); }); }

  /* SECCIONES DIFERIDAS: las grandes secciones de abajo no se dibujan hasta acercarse.
     Solo las que no tienen nada fijo ni pegajoso dentro, ni lienzos, ni se salen de su caja. */
  var diferidas = [], diferirVuelta = 0;
  function diferir() {
    var vuelta = ++diferirVuelta;
    diferidas.forEach(function (el) { el.classList.remove('fx-diferida'); el.style.containIntrinsicSize = ''; });
    diferidas = [];
    if (nivel === 'alta' || !('contentVisibility' in html.style)) return;
    var main = document.querySelector('main') || document.body; if (!main) return;
    var cand = Array.prototype.filter.call(main.children, function (el) { return /^(SECTION|ARTICLE|DIV|ASIDE)$/.test(el.tagName); });
    var pie = document.querySelector('body > footer, .site-footer'); if (pie) cand.push(pie);
    var fijos = todos(leerHojas().fijos);
    /* una sección por rato libre: nunca un tirón */
    (function una() {
      if (vuelta !== diferirVuelta || !cand.length || nivel === 'alta') return;
      var el = cand.shift();
      try {
        var r = el.getBoundingClientRect();
        var sirve = r.height >= 240 && r.top >= innerHeight * 1.2 &&               /* lo que ya se ve, o casi, se queda */
          !el.querySelector('canvas, video, iframe, a-scene, [data-fx-no-diferir], [style*="fixed"], [style*="sticky"]') &&
          !fijos.some(function (f) { return f !== el && el.contains(f); }) &&
          !(el.scrollWidth > el.clientWidth + 2 || el.scrollHeight > el.clientHeight + 2);   /* algo se sale de la caja: se recortaría */
        if (sirve) {
          el.style.containIntrinsicSize = 'auto ' + Math.round(r.height) + 'px';     /* su alto real: la barra de desplazamiento no brinca */
          el.classList.add('fx-diferida'); diferidas.push(el);
        }
      } catch (e) {}
      enRato(una);
    })();
  }
  function enRato(f) { if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2000 }); else setTimeout(f, 60); }

  /* ANIMACIONES: las que no se ven se pausan (en todas las calidades); en media se pausan las infinitas
     que repintan mucho; en baja las entradas aparecen ya puestas y las infinitas se quedan quietas. */
  var CAROS = /filter|boxShadow|textShadow|backgroundPosition|background-position|clipPath|top|left|width|height|margin|padding|backgroundColor|color|borderColor|fill|stroke|letterSpacing/i;
  var vistas = typeof WeakMap === 'function' ? new WeakMap() : null, porEl = vistas ? new WeakMap() : null, obs = null;
  function propsDe(a) { try { var k = a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : []; var p = []; k.forEach(function (f) { for (var x in f) if (x !== 'offset' && x !== 'easing' && x !== 'composite' && x !== 'computedOffset') p.push(x); }); return p.join(','); } catch (e) { return ''; } }
  var caroNombre = {};                                                /* lo caro de cada animación, por nombre (se lee una vez) */
  function infinita(a) { if (a.__fxInf == null) { try { a.__fxInf = a.effect.getTiming().iterations === Infinity; } catch (e) { a.__fxInf = false; } } return a.__fxInf; }
  /* si la hoja de estilos la pausa a propósito (al pasar el ratón, fuera de vista…), se respeta */
  function pausadaPorCss(a) { try { var el = a.effect.target, ps = getComputedStyle(el).animationPlayState || ''; return a.animationName ? /paused/.test(ps) : false; } catch (e) { return false; } }
  function visible(el) { if (!vistas || !el) return true; var v = vistas.get(el); return v === undefined ? true : v; }
  function revisarAnimaciones() {
    if (!document.getAnimations) return;
    var lista; try { lista = document.getAnimations(); } catch (e) { return; }
    /* ENJAMBRES: animaciones infinitas en 4 o más elementos del mismo contenedor, o con el mismo nombre
       (papel picado, confeti, gotas…): en media se quedan quietos; son adorno y cada uno es una capa más */
    var cuantas = {}, porPadre = typeof Map === 'function' ? new Map() : null;
    lista.forEach(function (a) {
      if (!infinita(a)) return;
      if (a.animationName) cuantas[a.animationName] = (cuantas[a.animationName] || 0) + 1;
      var t = a.effect && a.effect.target, pa = t && t.parentNode;
      if (porPadre && pa) porPadre.set(pa, (porPadre.get(pa) || 0) + 1);
    });
    lista.forEach(function (a) {
      var el = a.effect && a.effect.target; if (!el || a.__fxPropia) return;
      if (el.closest && el.closest('.a11y-panel, .fx-conserva, a-scene')) return;   /* el menú de accesibilidad y la sala 3D, nunca */
      var inf = infinita(a), caro = a.__fxCaro != null ? a.__fxCaro : (a.__fxCaro = a.animationName && caroNombre[a.animationName] != null ? caroNombre[a.animationName] : (caroNombre[a.animationName || '-'] = CAROS.test(propsDe(a))));
      if (!a.__fxVisto) {
        a.__fxVisto = true;
        if (obs && inf) { var L = porEl.get(el); if (!L) { porEl.set(el, L = []); obs.observe(el); } L.push(a); if (L.length > 8) L.splice(0, L.length - 8); }
      }
      var pausar = false;
      if (inf) { a.__fxEnjambre = (cuantas[a.animationName] || 0) >= 4 || (porPadre && el.parentNode && (porPadre.get(el.parentNode) || 0) >= 4); pausar = !visible(el) || document.hidden || nivel === 'baja' || (nivel === 'media' && (caro || a.__fxEnjambre)); }
      else if (nivel === 'baja' && a.playState === 'running') { try { a.finish(); } catch (e) {} return; }   /* entradas: ya puestas */
      else if (nivel === 'media' && caro && a.playState === 'running' && a.playbackRate === 1) { try { a.playbackRate = 1.6; } catch (e) {} }
      if (pausar && a.playState === 'running') { a.pause(); a.__fxPausada = true; }
      else if (!pausar && a.__fxPausada && a.playState === 'paused') { a.__fxPausada = false; if (!pausadaPorCss(a)) a.play(); }
    });
  }
  if ('IntersectionObserver' in window && vistas) {
    obs = new IntersectionObserver(function (es) {
      /* solo las animaciones de los elementos que entraron o salieron (sin volver a pedir todas) */
      es.forEach(function (e) {
        vistas.set(e.target, e.isIntersecting);
        var L = (porEl && porEl.get(e.target)) || [];
        L.forEach(function (a) {
          if (!a.__fxVisto || !infinita(a)) return;
          var pausar = !e.isIntersecting || document.hidden || nivel === 'baja' || (nivel === 'media' && (a.__fxCaro || a.__fxEnjambre));
          if (pausar && a.playState === 'running') { a.pause(); a.__fxPausada = true; }
          else if (!pausar && a.__fxPausada && a.playState === 'paused') { a.__fxPausada = false; if (!pausadaPorCss(a)) a.play(); }
        });
      });
    }, { rootMargin: '120px' });
  }
  var revisando = 0;
  /* en un rato libre (pedir la lista de animaciones obliga al navegador a ponerse al día con los estilos) */
  function pedirRevision() {
    if (revisando) return;
    revisando = setTimeout(function () { enRato(function () { revisando = 0; revisarAnimaciones(); }); }, 500);
  }
  /* las animaciones nuevas aparecen al cambiar clases: se revisan poco después (sin vigilar cada cuadro) */
  document.addEventListener('animationstart', pedirRevision, true);
  document.addEventListener('transitionrun', function () {}, true);
  document.addEventListener('visibilitychange', revisarAnimaciones);
  setInterval(function () { if (!document.hidden) pedirRevision(); }, 4000);

  /* IMÁGENES: las que no se ven todavía se cargan al acercarse y se decodifican aparte */
  function imagenes() {
    Array.prototype.forEach.call(document.images || [], function (im) {
      if (!im.hasAttribute('decoding')) im.decoding = 'async';
      if (!im.hasAttribute('loading') && !im.complete && im.getBoundingClientRect().top > innerHeight * 1.5) im.loading = 'lazy';
    });
  }

  function aplicarDom() {
    try { revisarAnimaciones(); } catch (e) {}
    if (nivel === 'alta') { soltarOpacos(); try { diferir(); } catch (e) {} return; }   /* en alta no hace falta leer las hojas */
    prepararHojas(function () {
      try { opacar(); } catch (e) {}
      try { diferir(); } catch (e) {}
    });
  }

  /* ---------- 5. medir de verdad: cuadros por segundo ---------- */
  var frames = 0, acum = 0, ultimo = 0, muestras = [], cambioT = 0, subidaT = -1e9, sinSubir = false, ultimoFps = 0, inicioT = 0, activoT = 0;
  function cuadro(t) {
    requestAnimationFrame(cuadro);
    if (ultimo) { var dt = t - ultimo; if (dt > 0 && dt < 250 && !document.hidden) { frames++; acum += dt; } }
    ultimo = t;
  }
  /* solo cuenta cuando la página trabaja (bajas por ella, tocas, se anima algo): quieta siempre va "holgada" */
  ['scroll', 'wheel', 'touchmove', 'pointermove', 'keydown'].forEach(function (ev) { addEventListener(ev, function () { activoT = performance.now(); }, { passive: true, capture: true }); });
  function vigilar() {
    var ahora = performance.now();
    if (acum > 400) { ultimoFps = frames * 1000 / acum; if (ahora - inicioT > 2500 && (ahora - activoT < 1500 || ahora - inicioT < 9000)) { muestras.push(ultimoFps); if (muestras.length > 40) muestras.shift(); } }
    frames = 0; acum = 0;
    pintarEstado();
    if (document.hidden || ahora - inicioT < 2500 || pedida()) return;
    if (ahora - cambioT < 4000 || muestras.length < 3) return;          /* después de un cambio, se deja asentar */
    var ult = muestras.slice(-3), prom = ult.reduce(function (a, b) { return a + b; }, 0) / ult.length;
    if (nivel !== 'baja' && (prom < 45 || Math.max.apply(null, ult) < 50)) {
      if (ahora - subidaT < 20000) sinSubir = true;                    /* acababa de subir y no aguantó: ya no se intenta */
      muestras.length = 0;
      poner(ORDEN[ORDEN.indexOf(nivel) - 1], 'baja');
      return;
    }
    if (nivel !== 'alta' && !sinSubir && muestras.length >= 30 && ahora - cambioT > 30000) {
      if (muestras.slice(-30).every(function (f) { return f >= 56; })) { muestras.length = 0; subidaT = ahora; poner(ORDEN[ORDEN.indexOf(nivel) + 1], 'sube'); }
    }
  }

  /* ---------- 6. el menú de accesibilidad: estado y recuadro de cuadros por segundo ---------- */
  var caja = null;
  function textoEstado() {
    var fps = Math.round(ultimoFps), auto = !pedida();
    return (fps ? 'Va a <b>' + fps + '</b> cuadros por segundo' : 'Midiendo…') + ' · calidad <b>' + (nivel || '…') + '</b>' + (auto ? ' (automática)' : ' (fija)');
  }
  function pintarEstado() {
    var p = document.querySelector('.a11y-panel .a11y-fluidez-estado');
    if (p) p.innerHTML = textoEstado() + (!pedida() && nivel !== 'alta' ? '. Sube sola cuando tu equipo va holgado.' : '');
    if (!verFps) { if (caja) caja.hidden = true; return; }
    if (!caja && document.body) { caja = document.createElement('div'); caja.className = 'fx-fps'; caja.setAttribute('aria-hidden', 'true'); document.body.appendChild(caja); }
    if (caja) { caja.hidden = false; caja.innerHTML = textoEstado(); }
  }
  document.addEventListener('focine-a11y', function (e) {
    var s = e && e.detail && e.detail.estado; if (!s) return;
    var antes = modo; modo = valido(s.calidad) ? s.calidad : 'auto'; verFps = !!s.verFps;
    if (modo !== antes) { var p = pedida(); if (p) poner(p); else { muestras.length = 0; sinSubir = false; } }
    pintarEstado();
  });

  /* ---------- 7. arrancar ---------- */
  poner(inicial());
  function listo() {
    inicioT = performance.now();
    imagenes();
    /* lo de la página, en un rato libre (no compite con la primera pintura) */
    var luego = window.requestIdleCallback ? function (f) { requestIdleCallback(f, { timeout: 1500 }); } : function (f) { setTimeout(f, 300); };
    luego(function () { aplicarDom(); });
    setTimeout(function () { luego(function () { if (nivel !== 'alta') prepararHojas(diferir); }); }, 2500);   /* otra vez, ya con todo acomodado */
    requestAnimationFrame(cuadro);
    setInterval(vigilar, 1000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();
  addEventListener('resize', function () { clearTimeout(diferir.t); diferir.t = setTimeout(diferir, 600); });

  /* ALTO DE LA PÁGINA, guardado: leer scrollHeight en cada cuadro al bajar obliga al navegador a
     recalcular estilos a media animación; así se lee solo cuando la página cambia de tamaño */
  var altoDoc = 0;
  function altoPagina() { if (!altoDoc) altoDoc = html.scrollHeight; return altoDoc; }
  /* POSICIÓN AL BAJAR, guardada (dic. 2026): leer window.scrollY después de que otro script cambió algo en el
     mismo cuadro obliga al navegador a recalcular la página. Había ~10 dibujantes de scroll (metraje, barra de
     avance, anillo de «volver arriba», luz de época…) y cada uno releía scrollY tras la escritura del anterior:
     en teléfonos de gama media y baja eso trababa el desplazamiento. Este archivo va primero en <head>, así que
     su oyente es el primero en cada scroll y lee la posición cuando todavía no hay nada pendiente. */
  var posYc = window.scrollY || 0;
  function leerPosY() { posYc = window.scrollY || window.pageYOffset || 0; }
  addEventListener('scroll', leerPosY, { passive: true });
  addEventListener('resize', leerPosY);
  function posY() { return posYc; }
  /* «cuando dejes de bajar»: para lo que no necesita seguir el dedo cuadro por cuadro (tonos de luz de fondo) */
  function alDetenerse(fn, ms) {
    var t = 0;
    addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(fn, ms || 140); }, { passive: true });
  }
  /* se mide en el aviso de cambio de tamaño: llega cuando el navegador ya acomodó todo, así medir es gratis */
  if ('ResizeObserver' in window) {
    try {
      var ro = new ResizeObserver(function () { altoDoc = html.scrollHeight; });
      ro.observe(html);
      if (document.body) ro.observe(document.body); else document.addEventListener('DOMContentLoaded', function () { ro.observe(document.body); });
    } catch (e) {}
  } else { addEventListener('resize', function () { altoDoc = 0; }); addEventListener('load', function () { altoDoc = 0; }); }

  /* ======================================================================
     SIN TRONIDOS: un volumen que va a empezar desde silencio arranca YA en silencio.
     Las piezas de volumen nacen en 1 (el máximo). Si una nota se programa justo en el borde de un
     bloque de audio (cada 128 muestras), el navegador deja pasar ese 1 un instante antes de aplicar la
     entrada suave: un chasquido de hasta -2 dB en un sonido de -50 dB, que en la bocina suena a trueno.
     Se arregla en un solo lugar: la PRIMERA vez que a un volumen se le pide empezar casi en cero, se
     pone en cero desde ese momento. Nada más cambia (ni un volumen que ya suena, ni las frecuencias).
     ====================================================================== */
  (function sinTronidos() {
    var P = window.AudioParam && AudioParam.prototype; if (!P || P.__focineSinTrueno) return; P.__focineSinTrueno = true;
    var orig = P.setValueAtTime, vistos = typeof WeakSet === 'function' ? new WeakSet() : null;
    if (!orig || !vistos) return;
    P.setValueAtTime = function (v, t) {
      if (!vistos.has(this)) {
        vistos.add(this);
        try { if (this.defaultValue === 1 && Math.abs(v) < 0.01 && this.value === 1) this.value = v; } catch (e) {}
      }
      return orig.apply(this, arguments);
    };
  })();

  /* SALIDA DE SONIDO PROTEGIDA para las páginas (clac del proyector, campanita, paisaje sonoro):
     un limitador de pared y un margen antes de la bocina; nada llega a saturarla */
  var seguras = typeof WeakMap === 'function' ? new WeakMap() : null;
  function salidaSegura(ctx) {
    if (!ctx) return null;
    if (window.FocineAudio && FocineAudio.contexto && ctx === FocineAudio.contexto()) return FocineAudio.canal('ui');   /* audio.js manda */
    var s = seguras && seguras.get(ctx); if (s) return s;
    var entrada = ctx.createGain();
    try {
      var lim = ctx.createDynamicsCompressor(); lim.threshold.value = -9; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15;
      var margen = ctx.createGain(); margen.gain.value = 0.8;
      entrada.connect(lim); lim.connect(margen); margen.connect(ctx.destination);
    } catch (e) { entrada.connect(ctx.destination); }
    if (seguras) seguras.set(ctx, entrada);
    return entrada;
  }

  window.FocineFluidez = {
    salidaSegura: salidaSegura,
    altoPagina: altoPagina,
    posY: posY,
    alDetenerse: alDetenerse,
    nivel: function () { return nivel; },
    alMenos: function (n) { return ORDEN.indexOf(nivel) >= ORDEN.indexOf(n); },
    cada: function (fn) { if (typeof fn === 'function') oyentes.push(fn); },
    dpr: function (max) { var d = window.devicePixelRatio || 1, tope = nivel === 'alta' ? (max || 2) : nivel === 'media' ? Math.min(max || 2, 1.5) : 1; return Math.min(d, tope); },
    cuadroCada: function () { return nivel === 'alta' ? 0 : nivel === 'media' ? 33 : 66; },
    poner: function (n) { return poner(n); },
    fps: function () { return Math.round(ultimoFps); }
  };
})();
