/* ============================================================
   ESTADO EN CLASES (dic. 2026)
   Antes el CSS preguntaba cosas como `html:has(.a11y-panel.open)` o `body:has(.pp-telon)`. Esas
   reglas obligan a Chrome a revisar los estilos de TODA la página cada vez que cambia algo en
   cualquier parte (un aviso, una clase, una pieza nueva): en la sala daba pausas de ~30 ms.
   Ahora se pone una clase en <html> (mm-h-…) y el CSS pregunta por esa clase. Se revisa a lo más
   una vez por cuadro, antes de pintar (no hay parpadeo), y solo con listas que el navegador ya
   lleva al día (getElementsByClassName): casi no cuesta.
   ============================================================ */
(function () {
  'use strict';
  if (window.__focineEstadoClases) return;
  window.__focineEstadoClases = true;
  var html = document.documentElement;
  function hay(clase, prueba) {
    var l = document.getElementsByClassName(clase);
    return function () {
      for (var i = 0; i < l.length; i++) if (!prueba || prueba(l[i])) return true;
      return false;
    };
  }
  var con = function (c) { return function (el) { return el.classList.contains(c); }; };
  var noOculto = function (el) { return !el.hidden; };
  var REGLAS = [
    ['mm-h-a11y', hay('a11y-panel', con('open'))],
    ['mm-h-overlay', hay('mm-overlay', con('is-visible'))],
    ['mm-h-portada', hay('mm-portada', con('is-visible'))],
    ['mm-h-ayuda', hay('mm-ayuda', function (el) { return !el.classList.contains('is-oculta'); })],
    ['mm-h-cine-visible', hay('mm-cine', con('is-visible'))],
    ['mm-h-cine', hay('mm-cine')],
    ['mm-h-telon', hay('pp-telon')],
    ['mm-h-metraje', hay('pp-metraje')],
    ['mm-h-a11y-bienvenida', hay('a11y-bienvenida', con('is-visible'))],
    ['mm-h-cookies', hay('cookies', noOculto)],
    ['mm-h-fb', hay('fb', noOculto)],
    ['mm-h-pp-barra', hay('pp-barra')],
    ['mm-h-intro', hay('pp-intro-capa')],
    ['mm-h-tr', hay('tr-capa', con('es-visible'))]
  ];
  var pend = false;
  function revisar() {
    pend = false;
    for (var i = 0; i < REGLAS.length; i++) {
      var si = REGLAS[i][1]();
      if (html.classList.contains(REGLAS[i][0]) !== si) html.classList.toggle(REGLAS[i][0], si);
    }
  }
  function pedir() { if (pend) return; pend = true; (window.requestAnimationFrame || setTimeout)(revisar); }
  revisar();
  /* dic. 2026: solo se revisa si el cambio toca alguna de las piezas de la lista. Antes CUALQUIER cambio de clase en la
     página (y al bajar hay varios por cuadro: metraje, barra, anillo, menú…) volvía a revisar las 15 reglas. */
  var PIEZAS = ['a11y-panel', 'mm-overlay', 'mm-portada', 'mm-ayuda', 'mm-cine', 'pp-telon', 'pp-metraje', 'a11y-bienvenida', 'cookies', 'fb', 'pp-barra', 'pp-intro-capa', 'tr-capa'];
  function esPieza(n) {
    if (!n || n.nodeType !== 1 || !n.classList) return false;
    for (var i = 0; i < PIEZAS.length; i++) if (n.classList.contains(PIEZAS[i])) return true;
    return false;
  }
  function contienePieza(n) {
    if (esPieza(n)) return true;
    if (!n || n.nodeType !== 1 || !n.querySelector) return false;
    for (var i = 0; i < PIEZAS.length; i++) if (n.getElementsByClassName(PIEZAS[i]).length) return true;
    return false;
  }
  function importa(lista) {
    for (var i = 0; i < lista.length; i++) {
      var m = lista[i];
      if (m.type === 'attributes') {
        if (m.target === html) continue;                                     /* las clases de <html> las pone esta misma revisión */
        /* la pieza cambió su clase (abierta, visible…) o alguien le puso o quitó la clase de pieza */
        if (esPieza(m.target) || (m.attributeName === 'class' && m.oldValue && PIEZAS.some(function (c) { return (' ' + m.oldValue + ' ').indexOf(' ' + c + ' ') >= 0; }))) return true;
      } else {
        var k;
        for (k = 0; k < m.addedNodes.length; k++) if (contienePieza(m.addedNodes[k])) return true;
        for (k = 0; k < m.removedNodes.length; k++) if (m.removedNodes[k].nodeType === 1) return true;   /* algo salió: se revisa (barato y seguro) */
      }
    }
    return false;
  }
  if (window.MutationObserver) {
    new MutationObserver(function (lista) { if (!pend && importa(lista)) pedir(); }).observe(html, { subtree: true, childList: true, attributes: true, attributeOldValue: true, attributeFilter: ['class', 'hidden'] });
  }
  document.addEventListener('DOMContentLoaded', revisar);
  window.FocineEstadoClases = { revisar: revisar };
})();

//app.js
(function () {
  "use strict";

  var html = document.documentElement;
  var MODE_KEY = "focine-mode";
  var A11Y_KEY = "focine-a11y";

  /* MENÚ DE ACCESIBILIDAD: toda su lógica vive en assets/js/accesibilidad.js (un solo
     archivo para inicio, salas, páginas legales y sala 3D). Aquí solo se hacen dos cosas:
     1) pintar de inmediato lo que el visitante ya tenía activado, para que no parpadee;
     2) cargar ese archivo, sin tocar el HTML. */
  (function () {
    var h = document.documentElement;
    try {
      var p = JSON.parse(localStorage.getItem('focine-a11y-pintado'));
      if (p) {
        (p.c || []).forEach(function (c) { h.classList.add(c); });
        if (p.f && p.f.indexOf('url(') < 0) h.style.filter = p.f;
        if (p.a) h.setAttribute('data-animaciones', p.a);
      }
    } catch (e) { }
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
          a.style.cssText = 'position:fixed;left:16px;right:16px;bottom:92px;z-index:99999;max-width:420px;margin:0 auto;padding:12px 16px;border-radius:12px;background:#1f1810;color:#fff8ea;font:500 14px/1.45 system-ui,sans-serif;box-shadow:0 10px 28px -8px rgba(0,0,0,.6)';
          document.body.appendChild(a);
        }
        a.textContent = 'El menú de accesibilidad no pudo cargarse. Revisa tu conexión y recarga la página.';
        a.hidden = false;
        clearTimeout(a.__t); a.__t = setTimeout(function () { a.hidden = true; }, 6000);
      });
    };
    document.head.appendChild(s);
  })();

  var modeSwitch = document.getElementById("modeSwitch");

  function applyMode(mode) {
    html.setAttribute("data-mode", mode);
    if (modeSwitch) {
      modeSwitch.setAttribute("aria-pressed", mode === "digital" ? "true" : "false");
      modeSwitch.setAttribute("aria-label", "Cambiar a modo " + (mode === "digital" ? "Antiguo" : "Digital") + " (modo actual: " + (mode === "digital" ? "Digital" : "Antiguo") + ")");
    }
    try { localStorage.setItem(MODE_KEY, mode); } catch (e) { }
  }

  (function initMode() {
    var saved = null;
    try { saved = localStorage.getItem(MODE_KEY); } catch (e) { }
    applyMode(saved === "digital" ? "digital" : "antiguo");
  })();

  /* Cada parte revisa que su elemento exista en la página: así este archivo sirve
     igual en el inicio, en las salas y en cualquier página nueva, y si a una
     página le falta algo (por ejemplo la línea del tiempo) lo demás sigue funcionando. */
  if (modeSwitch) modeSwitch.addEventListener("click", function () {
    var current = html.getAttribute("data-mode");
    applyMode(current === "digital" ? "antiguo" : "digital");
  });

  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  if (navToggle && mainNav) {
    navToggle.addEventListener("click", function () {
      var isOpen = mainNav.classList.toggle("open");
      navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
    });
    mainNav.querySelectorAll("a").forEach(function (a) {
      a.addEventListener("click", function () {
        mainNav.classList.remove("open");
        navToggle.setAttribute("aria-expanded", "false");
      });
    });
  }

  var revealEls = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15, rootMargin: "0px 0px -60px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  var scroller = document.getElementById("timelineScroller");
  var fill = document.getElementById("timelineFill");
  /* La línea del tiempo solo existe en el inicio. Antes, en las páginas que no la
     tienen, aquí se detenía todo el archivo y el menú de accesibilidad no llegaba a activarse. */
  function updateTimelineFill() {
    var max = scroller.scrollWidth - scroller.clientWidth;
    var pct = max > 0 ? (scroller.scrollLeft / max) * 100 : 0;
    fill.style.width = pct + "%";
  }
  if (scroller && fill) {
    scroller.addEventListener("scroll", updateTimelineFill, { passive: true });
    updateTimelineFill();
  }

  var canvas = document.getElementById("meshCanvas");
  var ctx = canvas && canvas.getContext ? canvas.getContext("2d") : null;
  var particles = [];
  var W, H;

  function resizeCanvas() {
    if (!ctx) return;
    W = canvas.width = window.innerWidth;
    H = canvas.height = Math.min(window.innerHeight * 1.4, 1600);
  }
  function initParticles() {
    particles = [];
    var count = Math.min(70, Math.floor((W * H) / 26000));
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 0.25,
        vy: (Math.random() - 0.5) * 0.25
      });
    }
  }
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var mallaUltimo = 0, mallaQuieta = false;
  function drawMesh(t) {
    if (!ctx) return;
    /* la malla solo se ve en modo Digital: en modo Antiguo no se gasta en dibujarla */
    /* dic. 2026: cuando la malla no se dibuja (modo Antiguo, pestaña oculta o menos animaciones) se vuelve a revisar cada
       medio segundo con un temporizador. Antes se pedía un cuadro nuevo 60 veces por segundo SOLO para revisar: la
       página nunca descansaba y eso le quitaba tiempo al scroll. */
    if (html.getAttribute("data-mode") !== "digital" || document.hidden || (html.getAttribute("data-animaciones") || "max") !== "max") { mallaQuieta = false; if (!reduceMotion) { setTimeout(function () { requestAnimationFrame(drawMesh); }, 500); } return; }
    /* fluidez.js: en calidad baja la malla se dibuja una vez y se queda quieta; en media, a 30 cuadros por segundo */
    var FF = window.FocineFluidez, cada = FF ? FF.cuadroCada() : 0;
    if (FF && FF.nivel() === "baja") { if (mallaQuieta) { if (!reduceMotion) { setTimeout(function () { requestAnimationFrame(drawMesh); }, 500); } return; } mallaQuieta = true; }
    else mallaQuieta = false;
    if (cada && t && t - mallaUltimo < cada) { if (!reduceMotion) { requestAnimationFrame(drawMesh); } return; }
    mallaUltimo = t || 0;
    ctx.clearRect(0, 0, W, H);
    ctx.strokeStyle = "rgba(56,230,212,0.28)";
    ctx.fillStyle = "rgba(56,230,212,0.65)";
    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      if (!reduceMotion) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, 1.4, 0, Math.PI * 2);
      ctx.fill();
      for (var j = i + 1; j < particles.length; j++) {
        var q = particles[j];
        var dx = p.x - q.x, dy = p.y - q.y;
        var dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 130) {
          ctx.globalAlpha = 1 - dist / 130;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(q.x, q.y);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }
      }
    }
    if (!reduceMotion) { requestAnimationFrame(drawMesh); }
  }

  resizeCanvas();
  initParticles();
  requestAnimationFrame(drawMesh);
  window.addEventListener("resize", function () {
    resizeCanvas();
    initParticles();
    if (reduceMotion) { drawMesh(); }
  });

  /* Si se cambia el modo Antiguo/Digital en otra pestaña del sitio, esta página se actualiza sola
     (los ajustes de accesibilidad los sincroniza accesibilidad.js) */
  window.addEventListener("storage", function (e) {
    if (e.key === MODE_KEY && e.newValue) {
      html.setAttribute("data-mode", e.newValue === "digital" ? "digital" : "antiguo");
      if (modeSwitch) modeSwitch.setAttribute("aria-pressed", e.newValue === "digital" ? "true" : "false");
    }
  });

})();

/* ============================================================
EXTRAS — interacciones nuevas de la portada
Independiente de app.js. Todo respeta "reducir movimiento".
============================================================ */
(function () {
  "use strict";

  /* Candado: aunque el archivo se cargue dos veces, estas funciones solo se ejecutan una vez
     (antes cada tarjeta se abría y se cerraba en el mismo clic). */
  if (window.__focineExtras) return;
  window.__focineExtras = true;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ----------------------------------------------------------
     1. HORIZONTE ANIMADO CON EL SCROLL
     El sol sube, el tren avanza y el maguey crece al bajar.
     ---------------------------------------------------------- */
  (function horizonte() {
    var hero = document.querySelector('.hero');
    var sun = document.getElementById('scSun');
    var train = document.getElementById('scTrain');
    var maguey = document.getElementById('scMaguey');
    if (!hero || !sun || !train || !maguey) return;

    function pintar(p) {
      /* sol: amanece entre las pirámides y sube hacia la derecha */
      var sx = 200 + p * 170;
      var sy = 245 - p * 190;
      sun.setAttribute('transform', 'translate(' + sx.toFixed(1) + ' ' + sy.toFixed(1) + ')');
      /* tren: recorre la vía de izquierda a derecha */
      var tx = -40 + p * 420;
      train.setAttribute('transform', 'translate(' + tx.toFixed(1) + ' 0)');
      /* maguey: crece desde la base (400,270) */
      var s = 0.45 + p * 0.55;
      maguey.setAttribute('transform', 'translate(400 270) scale(' + s.toFixed(3) + ') translate(-400 -270)');
    }

    if (reduceMotion) { pintar(0.55); return; }

    var ticking = false, altoHero = 0, ultimoP = -1;
    function quieto() { var n = document.documentElement.getAttribute('data-animaciones'); return n === 'pocas' || n === 'nada'; }
    document.addEventListener('focine-animaciones', function () { actualizar(); });
    function actualizar() {
      /* optimización: si la maqueta 3D ya reemplazó este dibujo, no se recalcula al desplazar */
      if (document.querySelector('.hero-panel.con-3d')) { ticking = false; return; }
      if (quieto()) { pintar(0.55); ticking = false; return; }   /* pocas o ninguna animación: el dibujo se queda fijo */
      /* dic. 2026: el alto del héroe se mide solo al cambiar el tamaño, y la posición es la guardada (fluidez.js) */
      var alto = altoHero || (altoHero = hero.offsetHeight || window.innerHeight);
      var yh = window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : window.scrollY;
      if (yh > alto * 1.2 && ultimoP === 1) { ticking = false; return; }          /* ya pasaste el héroe: no hay nada que mover */
      var p = Math.min(Math.max(yh / (alto * 0.9), 0), 1); ultimoP = p;
      /* un pequeño avance inicial para que la escena no se vea vacía */
      pintar(0.3 + p * 0.7);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; window.requestAnimationFrame(actualizar); }
    }, { passive: true });
    window.addEventListener('resize', function () { altoHero = 0; actualizar(); });
    actualizar();
  })();

  /* ----------------------------------------------------------
     2. CIFRAS QUE CUENTAN HACIA ARRIBA
     ---------------------------------------------------------- */
  (function contadores() {
    var nums = document.querySelectorAll('[data-count]');
    if (!nums.length) return;

    function animar(el) {
      var fin = parseInt(el.getAttribute('data-count'), 10);
      var ini = parseInt(el.getAttribute('data-from') || '0', 10);
      var nv = document.documentElement.getAttribute('data-animaciones');
      if (reduceMotion || nv === 'pocas' || nv === 'nada') { el.textContent = fin; return; }
      var dur = 1500, t0 = null;
      function paso(t) {
        if (!t0) t0 = t;
        var k = Math.min((t - t0) / dur, 1);
        var e = 1 - Math.pow(1 - k, 3); /* easeOutCubic */
        el.textContent = Math.round(ini + (fin - ini) * e);
        if (k < 1) window.requestAnimationFrame(paso);
      }
      el.textContent = ini;
      window.requestAnimationFrame(paso);
    }

    if (!('IntersectionObserver' in window)) return;
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) { animar(en.target); io.unobserve(en.target); }
      });
    }, { threshold: 0.6 });
    nums.forEach(function (n) { io.observe(n); });
  })();

  /* ----------------------------------------------------------
     3. TERRITORIOS DESPLEGABLES (las 3 tarjetas)
     ---------------------------------------------------------- */
  document.querySelectorAll('.territory').forEach(function (card) {
    var btn = card.querySelector('.territory__toggle');
    if (!btn) return;
    var panel = document.getElementById(btn.getAttribute('aria-controls'));
    function toggle() {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      panel.hidden = !open;
      card.classList.toggle('is-open', open);
    }
    btn.addEventListener('click', function (e) { e.stopPropagation(); toggle(); });
    card.addEventListener('click', function (e) {
      if (panel.contains(e.target)) return;
      toggle();
    });
  });

  /* ----------------------------------------------------------
     4. MAPA INTERACTIVO DEL TERRITORIO
     ---------------------------------------------------------- */
  (function mapa() {
    var MUN = {
      temascalapa: {
        nombre: 'Temascalapa', tag: 'Borde norte · tradición magueyera',
        texto: 'Municipio de profunda tradición rural, magueyera y pulquera, colindante con Teotihuacán y Tecámac.',
        pueblos: ['Temascalapa (Cabecera municipal)', 'San Juan Teacalco', 'Santa María Maquixco', 'San Luis Tecuautitlán',
          'San Bartolomé Actopan', 'San Mateo Tecalco', 'Venta de Carpio', 'Tierra Blanca', 'Jalpa']
      },
      tecamac: {
        nombre: 'Tecámac', tag: '“En la boca de piedra” · 12 pueblos originarios',
        texto: 'Doce comunidades que conservan tradiciones, capillas históricas y organización de mayordomías.',
        pueblos: ['Tecámac de Felipe Villanueva (Cabecera municipal)', 'Los Reyes Acozac', 'San Francisco Cuautliquixca',
          'San Jerónimo Xonacahuacan', 'San Juan Pueblo Nuevo', 'San Lucas Xolox', 'San Pablo Tecalco', 'San Pedro Atzompa',
          'San Pedro Pozohuacán', 'Santa María Ajoloapan', 'Santa María Ozumbilla', 'Santo Domingo Ajoloapan']
      },
      teotihuacan: {
        nombre: 'Teotihuacán', tag: 'Cabecera prehispánica',
        texto: 'Resguarda la mayor porción de la Zona Arqueológica. Su cabecera es San Juan Teotihuacán de Arista, Pueblo Mágico.',
        pueblos: ['San Juan Teotihuacán de Arista (Cabecera municipal)', 'San Francisco Mazapa', 'San Sebastián Xolalpan',
          'Santiago Tepetitlán', 'San Agustín Actipan', 'Atlatongo', 'San Lorenzo Tlalmimilolpan', 'Purificación',
          'Maquixco', 'Cuauhtémoc', 'Boox']
      },
      sanmartin: {
        nombre: 'San Martín de las Pirámides', tag: 'Pueblo Mágico · Cerro Gordo',
        texto: 'Un municipio joven, nacido del reparto agrario, custodiado por el Cerro Gordo (Tenan).',
        pueblos: ['San Martín de las Pirámides (Cabecera municipal)', 'San Belem', 'Ixtlahuaca', 'Palma Sola',
          'San Jerónimo Tlaxupan', 'Bojay']
      },
      acolman: {
        nombre: 'Acolman', tag: 'Trazo virreinal · cuna de las posadas',
        texto: 'El Exconvento de San Agustín y Tepexpan, famoso por el hombre prehistórico, como puerta de entrada al valle.',
        pueblos: ['Acolman de Nezahualcóyotl (Cabecera municipal)', 'Tepexpan', 'San Juan Tezompa', 'San Lucas Xochimanca',
          'San Pablito Caltengo', 'Santa Catarina Acolman', 'San Miguel Ometusco', 'Cuanalan']
      },
      otumba: {
        nombre: 'Otumba', tag: 'Rutas y ferias',
        texto: 'Escenario de la Batalla de Otumba (1520), mercado histórico y tierra de arrieros.',
        pueblos: ['Otumba (Cabecera municipal)', 'Oxtotipac', 'San Marcos Nepantla', 'Cuautlacingo', 'Tlahuelilpan']
      },
      axapusco: {
        nombre: 'Axapusco', tag: 'Frontera agrícola · haciendas pulqueras',
        texto: 'Llanuras de cultivo y haciendas pulqueras como Metepec y Jalpan.',
        pueblos: ['Axapusco (Cabecera municipal)', 'Santa María Aticpac', 'Santo Domingo Aztacameca', 'Jaltepec']
      }
    };

    var zonas = document.querySelectorAll('.mapa-svg .mun');
    var chips = document.querySelectorAll('.mapa-chip');
    var panel = document.getElementById('mapaPanel');
    if (!zonas.length || !panel) return;

    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

    function seleccionar(clave) {
      var m = MUN[clave];
      if (!m) return;
      zonas.forEach(function (z) {
        var on = z.getAttribute('data-mun') === clave;
        z.classList.toggle('is-active', on);
        z.setAttribute('aria-pressed', String(on));
      });
      chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.getAttribute('data-mun') === clave)); });
      panel.innerHTML =
        '<span class="mapa-panel__tag">' + esc(m.tag) + '</span>' +
        '<h3>' + esc(m.nombre) + '</h3>' +
        '<p>' + esc(m.texto) + '</p>' +
        '<span class="mapa-panel__count">' + m.pueblos.length + ' pueblos y localidades</span>' +
        '<ul class="pueblos">' + m.pueblos.map(function (p) { return '<li>' + esc(p) + '</li>'; }).join('') + '</ul>';
      panel.classList.remove('is-empty');
      panel.classList.remove('is-swap'); void panel.offsetWidth; panel.classList.add('is-swap');
      /* en celular el panel queda debajo del mapa: lo acercamos a la vista */
      if (window.innerWidth <= 900) {
        var r = panel.getBoundingClientRect();
        if (r.top > window.innerHeight * 0.6) {
          panel.scrollIntoView({ block: 'nearest', behavior: reduceMotion ? 'auto' : 'smooth' });
        }
      }
    }

    zonas.forEach(function (z) {
      z.addEventListener('click', function () { seleccionar(z.getAttribute('data-mun')); });
      z.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); seleccionar(z.getAttribute('data-mun')); }
      });
    });
    chips.forEach(function (c) {
      c.addEventListener('click', function () { seleccionar(c.getAttribute('data-mun')); });
    });
  })();

  /* ----------------------------------------------------------
     5. QUIZ "¿CUÁNTO SABES DEL VALLE?"
     ---------------------------------------------------------- */
  (function quiz() {
    var box = document.getElementById('quizBox');
    if (!box) return;

    var PREGUNTAS = [
      {
        q: '¿En qué año se libró la Batalla de Otumba?',
        o: ['1519', '1520', '1521', '1810'], c: 1,
        e: 'Fue en julio de 1520, días después de la llamada Noche Triste.'
      },
      {
        q: '¿Dónde se sitúa, según la tradición, el origen de las posadas navideñas?',
        o: ['Catedral de Texcoco', 'Exconvento de San Agustín, Acolman', 'Santuario de Otumba', 'Parroquia de Tecámac'], c: 1,
        e: 'La tradición ubica en el convento agustino de Acolman las primeras misas de aguinaldo, antecedente de las posadas.'
      },
      {
        q: '¿Qué bebida sostuvo la economía de las haciendas del valle a inicios del siglo XX?',
        o: ['Mezcal', 'Pulque', 'Café', 'Tequila'], c: 1,
        e: 'Las llanuras de maguey y las haciendas pulqueras fueron el motor económico de la región.'
      },
      {
        q: '¿Por qué es conocido Tepexpan, en Acolman?',
        o: ['Por una batalla revolucionaria', 'Por el hallazgo del “Hombre de Tepexpan”', 'Por su estación de tren', 'Por sus minas de plata'], c: 1,
        e: 'Ahí se hallaron restos humanos prehistóricos conocidos como el Hombre de Tepexpan.'
      },
      {
        q: '¿Qué día se celebra el Día del Cine Mexicano?',
        o: ['2 de julio', '15 de agosto', '22 de octubre', '16 de noviembre'], c: 1,
        e: 'Cada 15 de agosto se reconoce el trabajo de quienes hacen cine en México y la historia de nuestro cine.'
      },
      {
        q: '¿Cuántos pueblos originarios tiene Tecámac, contando la cabecera?',
        o: ['7', '9', '12', '15'], c: 2,
        e: 'Doce pueblos, cada uno con su propia mayordomía y tradiciones.'
      }
    ];

    var i = 0, puntos = 0;

    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

    function inicio() {
      i = 0; puntos = 0;
      box.innerHTML =
        '<div class="quiz-start">' +
        '<p class="quiz-kicker">' + PREGUNTAS.length + ' preguntas · 1 minuto</p>' +
        '<h3>¿Cuánto sabes del valle?</h3>' +
        '<p>Pon a prueba lo que conoces de tu región y compártelo con tu familia.</p>' +
        '<button type="button" class="cta-btn quiz-go">Empezar <span aria-hidden="true">→</span></button>' +
        '</div>';
      box.querySelector('.quiz-go').addEventListener('click', pregunta);
    }

    function pregunta() {
      var p = PREGUNTAS[i];
      box.innerHTML =
        '<div class="quiz-progress" aria-hidden="true"><span style="width:' + ((i) / PREGUNTAS.length * 100) + '%"></span></div>' +
        '<p class="quiz-kicker">Pregunta ' + (i + 1) + ' de ' + PREGUNTAS.length + '</p>' +
        '<h3 id="quizQ" tabindex="-1">' + esc(p.q) + '</h3>' +
        '<div class="quiz-options" role="group" aria-labelledby="quizQ">' +
        p.o.map(function (op, k) {
          return '<button type="button" class="quiz-opt" data-k="' + k + '"><span class="quiz-letter" aria-hidden="true">' +
            'ABCD'[k] + '</span>' + esc(op) + '</button>';
        }).join('') +
        '</div>' +
        '<div class="quiz-feedback" aria-live="polite"></div>';
      var h = box.querySelector('#quizQ'); if (i > 0) h.focus();
      box.querySelectorAll('.quiz-opt').forEach(function (b) {
        b.addEventListener('click', function () { responder(parseInt(b.getAttribute('data-k'), 10)); });
      });
    }

    function responder(k) {
      var p = PREGUNTAS[i];
      var ok = k === p.c;
      if (ok) puntos++;
      box.querySelectorAll('.quiz-opt').forEach(function (b) {
        var n = parseInt(b.getAttribute('data-k'), 10);
        b.disabled = true;
        if (n === p.c) b.classList.add('is-correct');
        else if (n === k) b.classList.add('is-wrong');
      });
      var ultimo = i === PREGUNTAS.length - 1;
      var fb = box.querySelector('.quiz-feedback');
      fb.innerHTML =
        '<p><strong>' + (ok ? '¡Correcto!' : 'Casi.') + '</strong> ' + esc(p.e) + '</p>' +
        '<button type="button" class="ghost-btn quiz-next">' + (ultimo ? 'Ver resultado' : 'Siguiente') + ' <span aria-hidden="true">→</span></button>';
      var next = fb.querySelector('.quiz-next');
      next.focus();
      next.addEventListener('click', function () { i++; if (ultimo) resultado(); else pregunta(); });
    }

    function resultado() {
      var total = PREGUNTAS.length;
      var msg = puntos === total ? '¡Eres memoria viva del valle!'
        : puntos >= total - 2 ? 'Conoces muy bien tu región.'
          : puntos >= total / 2 ? 'Vas bien: las salas del museo te esperan.'
            : 'Hay mucho por descubrir en las salas del museo.';
      var texto = 'Saqué ' + puntos + ' de ' + total + ' en el quiz del Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán. ¿Cuánto sabes tú del Valle de Teotihuacán?';
      box.innerHTML =
        '<div class="quiz-result">' +
        '<div class="quiz-score" aria-hidden="true"><strong>' + puntos + '</strong><span>/' + total + '</span></div>' +
        '<h3 tabindex="-1" id="quizRes">' + msg + '</h3>' +
        '<p class="visually-hidden">Obtuviste ' + puntos + ' de ' + total + ' respuestas correctas.</p>' +
        '<div class="quiz-actions">' +
        '<button type="button" class="cta-btn quiz-share">Compartir resultado</button>' +
        '<button type="button" class="ghost-btn quiz-again">Volver a jugar</button>' +
        '<a href="salas.html" class="ghost-btn">Entrar a las salas <span aria-hidden="true">→</span></a>' +
        '</div>' +
        '<p class="quiz-share-note" aria-live="polite"></p>' +
        '</div>';
      box.querySelector('#quizRes').focus();
      box.querySelector('.quiz-again').addEventListener('click', function () { inicio(); box.querySelector('.quiz-go').focus(); });
      box.querySelector('.quiz-share').addEventListener('click', function () {
        var url = window.location.href.split('#')[0];
        var nota = box.querySelector('.quiz-share-note');
        if (navigator.share) {
          navigator.share({ title: 'Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán', text: texto, url: url }).catch(function () { });
        } else {
          window.open('https://wa.me/?text=' + encodeURIComponent(texto + ' ' + url), '_blank', 'noopener');
          nota.textContent = 'Se abrió WhatsApp para compartir tu resultado.';
        }
      });
    }

    inicio();
  })();

  /* ----------------------------------------------------------
     6. CALENDARIO: marca la próxima fiesta y cuántos días faltan
     ---------------------------------------------------------- */
  (function fiestas() {
    var items = document.querySelectorAll('.fiesta[data-kind]');
    if (!items.length) return;

    function pascua(y) { /* algoritmo gregoriano anónimo */
      var a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
        f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
        i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
        mes = Math.floor((h + l - 7 * m + 114) / 31), dia = ((h + l - 7 * m + 114) % 31) + 1;
      return new Date(y, mes - 1, dia);
    }
    var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

    function rango(el, y) {
      if (el.getAttribute('data-kind') === 'semana-santa') {
        var p = pascua(y);
        var ramos = new Date(p); ramos.setDate(p.getDate() - 7);
        return [ramos, p];
      }
      var m = +el.getAttribute('data-m') - 1, d = +el.getAttribute('data-d');
      var m2 = el.hasAttribute('data-m2') ? +el.getAttribute('data-m2') - 1 : m;
      var d2 = el.hasAttribute('data-d2') ? +el.getAttribute('data-d2') : d;
      return [new Date(y, m, d), new Date(y, m2, d2)];
    }

    var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    var mejor = null;

    items.forEach(function (el) {
      var y = hoy.getFullYear();
      var r = rango(el, y);
      if (r[1] < hoy) { y++; r = rango(el, y); }
      var faltan = Math.round((r[0] - hoy) / 86400000);
      el._faltan = faltan;
      /* Semana Santa: escribe las fechas reales del año */
      if (el.getAttribute('data-kind') === 'semana-santa') {
        var f = el.querySelector('.fiesta-fechas');
        if (f) f.textContent = r[0].getDate() + ' ' + MESES[r[0].getMonth()] + ' – ' + r[1].getDate() + ' ' + MESES[r[1].getMonth()] + ' ' + y;
      }
      if (!mejor || faltan < mejor._faltan) mejor = el;
    });

    if (mejor) {
      mejor.classList.add('is-next');
      var badge = document.createElement('span');
      badge.className = 'fiesta-next';
      badge.textContent = mejor._faltan <= 0 ? '¡Se celebra ahora!'
        : mejor._faltan === 1 ? 'Próxima · mañana'
          : 'Próxima · faltan ' + mejor._faltan + ' días';
      mejor.querySelector('.fiesta-body').prepend(badge);
    }
  })();

  /* ----------------------------------------------------------
     7. SALAS: se leen de museoData (si está cargado)
     ---------------------------------------------------------- */
  /* data.js puede cargarse después de este archivo: las tarjetas se arman cuando el documento ya lo tiene */
  function cuandoListo(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, { once: true });
    else fn();
  }
  cuandoListo(function salas() {
    var grid = document.getElementById('salasGrid');
    if (!grid || typeof museoData === 'undefined' || !museoData || !Array.isArray(museoData.salas)) return;

    var ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
    function limpio(t) { return String(t || '').replace(/\s+/g, ' ').trim().replace(/\.$/, ''); }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

    grid.innerHTML = museoData.salas.map(function (sala, i) {
      var els = Array.isArray(sala.elementos) ? sala.elementos : [];
      var cuenta = { imagen: 0, video: 0, personaje: 0 };
      els.forEach(function (e) { if (cuenta.hasOwnProperty(e.tipo)) cuenta[e.tipo]++; });
      var partes = [];
      /* qué hay en la sala, SIN cifras de obras */
      if (cuenta.imagen) partes.push('Fotografías');
      if (cuenta.personaje) partes.push('Semblanzas');
      if (cuenta.video) partes.push('Videos');
      /* SALA QUE SE ABRE SOLA: en cuanto la sala tiene obras en data.js (de cualquier tipo, o maquetas 3D),
         deja de mostrarse «Apertura en 2027» con el telón y aparece como sala abierta */
      if (!partes.length && (((sala.elementos || []).length) || ((sala.maquetas || []).length))) partes.push('Obras del archivo');
      var meta = partes.length
        ? '<span class="sala-meta">' + partes.join(' · ') + '</span>'
        : '<span class="sala-meta sala-meta--pronto">Apertura en 2027</span>';
      var num = ROMANOS[(sala.id || i + 1) - 1] || (sala.id || i + 1);
      return '<article class="sala-card is-visible" data-reveal>' +
        '<span class="sala-n">Sala ' + num + '</span>' +
        '<h3>' + esc(limpio(sala.nombre)) + '</h3>' +
        /* sin texto debajo del título (noviembre 2026) */
        meta +
        '</article>';
    }).join('');
  });

})();

/* ============================================================
   ANIMACIONES FUERA DE VISTA — en todas las páginas
   Lo que se anima sin parar (latidos, brillos, cintas, fondos que se
   mueven) solo corre mientras se ve en la pantalla. Al bajar y dejarlo
   atrás se pausa; al regresar sigue justo donde se quedó. (Con la pestaña
   oculta el navegador ya lo detiene todo por su cuenta.)
   Las animaciones que pasan una sola vez (entradas, avisos) no se tocan.
   ============================================================ */
(function () {
  'use strict';
  if (window.__focineAnimVista || !('IntersectionObserver' in window)) return;
  window.__focineAnimVista = true;

  var CLASE = 'anim-fuera';
  var estilo = document.createElement('style');
  estilo.textContent =
    '.' + CLASE + ', .' + CLASE + '::before, .' + CLASE + '::after { animation-play-state: paused !important; }';
  (document.head || document.documentElement).appendChild(estilo);

  var vigilados = typeof WeakSet === 'function' ? new WeakSet() : null;
  var ojo = new IntersectionObserver(function (es) {
    for (var i = 0; i < es.length; i++) {
      var fuera = !es[i].isIntersecting;
      if (es[i].target.classList.contains(CLASE) !== fuera) es[i].target.classList.toggle(CLASE, fuera);
    }
  }, { rootMargin: '150px 0px' });          /* un poco antes de entrar a la pantalla ya está andando */

  function sinFin(cs) {
    if (!cs || !cs.animationName || cs.animationName === 'none') return false;
    return /infinite/.test(cs.animationIterationCount);
  }
  function revisar(el) {
    if (!el || el.nodeType !== 1 || (vigilados && vigilados.has(el))) return;
    var anima = sinFin(getComputedStyle(el));
    if (!anima) { try { anima = sinFin(getComputedStyle(el, '::before')) || sinFin(getComputedStyle(el, '::after')); } catch (e) {} }
    if (!anima) return;
    if (vigilados) vigilados.add(el);
    ojo.observe(el);
  }

  /* la revisión va por partes, en ratos libres: no traba la carga de la página */
  var pendientes = [], programado = false;
  var ocio = window.requestIdleCallback ? function (fn) { window.requestIdleCallback(fn, { timeout: 1500 }); } : function (fn) { setTimeout(function () { fn({ timeRemaining: function () { return 8; } }); }, 60); };
  /* dic. 2026: uno por uno mirando el reloj (antes un lote de 150 aunque se acabara el rato libre: hasta ~50 ms), y sin
     las piezas de A-Frame (<a-entity>…), que no tienen animaciones CSS y en la sala son cientos */
  function trabajar(plazo) {
    programado = false;
    while (pendientes.length && plazo.timeRemaining() > 4) {
      var lote = pendientes[0];
      while (lote.length && plazo.timeRemaining() > 4) {
        var el = lote.shift();
        if (el.tagName && el.tagName.charCodeAt(0) === 65 && el.tagName.charCodeAt(1) === 45) continue;   /* "A-…" */
        revisar(el);
      }
      if (!lote.length) pendientes.shift();
    }
    if (pendientes.length) programar();
  }
  function programar() { if (!programado) { programado = true; ocio(trabajar); } }
  function encolar(raiz) {
    if (raiz.closest && raiz.closest('a-scene')) return;               /* lo que entra a la escena 3D no se revisa */
    var todos = raiz.getElementsByTagName ? raiz.getElementsByTagName('*') : [];
    var lista = [raiz];
    for (var i = 0; i < todos.length; i++) lista.push(todos[i]);
    for (var j = 0; j < lista.length; j += 150) pendientes.push(lista.slice(j, j + 150));
    programar();
  }

  function iniciar() {
    if (!document.body) return;
    /* dic. 2026: en la sala 3D no: cada revisión obligaba a recalcular estilos (~30 ms) y ahí casi no hay animaciones
       CSS sin fin fuera de pantalla (la página es la escena) */
    if (document.querySelector('a-scene')) return;
    encolar(document.body);
    /* lo que se agrega después (tarjetas, avisos, paneles) también se revisa */
    if (window.MutationObserver) {
      var nuevos = [], espera = 0;
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) for (var k = 0; k < ms[i].addedNodes.length; k++) {
          var n = ms[i].addedNodes[k]; if (n.nodeType === 1) nuevos.push(n);
        }
        if (nuevos.length && !espera) espera = setTimeout(function () {
          espera = 0; var l = nuevos; nuevos = [];
          for (var q = 0; q < l.length; q++) if (l[q].isConnected !== false) encolar(l[q]);
        }, 600);
      }).observe(document.body, { childList: true, subtree: true });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar, { once: true });
  else iniciar();
})();
