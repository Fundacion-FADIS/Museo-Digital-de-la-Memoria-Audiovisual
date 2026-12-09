/* ============================================================
   salas-pro.js — Archivo FOCINE · página de Salas
   Capa de diseño y movimiento para salas.html, con el mismo
   lenguaje que la portada (index.html): cine de archivo, película
   perforada, visor de cámara y luz de proyector.

   · No cambia lo que hace la página (eso sigue en salas.js):
     solo cómo se ve y cómo se mueve.
   · Respeta "Menos movimiento", los niveles de animación y
     "Quitar adornos" del menú de accesibilidad.
   · Las fechas especiales (Día de Muertos, posadas y las fiestas
     de Tecámac y Temascalapa) visten la página igual que la portada.
     Se prueban con ?temporada=muertos | posadas  o  ?fiesta=CLAVE
     (por ejemplo ?fiesta=pulque, ?fiesta=cocol, ?fiesta=hoy).
   Va DESPUÉS de salas.js.
   ============================================================ */
(function () {
  'use strict';

  var html = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var punteroFino = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var movilV = Math.min(screen.width, screen.height) < 700;

  /* 0 nada · 1 pocas · 2 medias · 3 todas (lo decide el menú de accesibilidad) */
  function nivel() {
    if (html.classList.contains('a11y-anim-nada')) return 0;
    if (html.classList.contains('a11y-anim-pocas')) return 1;
    if (html.classList.contains('a11y-anim-media')) return 2;
    if (reduce && reduce.matches && !html.classList.contains('a11y-anim-max')) return 1;
    return 3;
  }
  function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }
  function esc2(t) { return String(t).replace(/[&<>"]/g, function (ch) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]; }); }
  function sesion(k, v) { try { if (v == null) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }
  function aviso(texto) {
    var t = document.createElement('div');
    t.className = 'pp-secreto-aviso'; t.setAttribute('role', 'status');
    t.textContent = texto;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('is-visible'); });
    setTimeout(function () { t.classList.remove('is-visible'); setTimeout(function () { t.remove(); }, 500); }, 3800);
  }
  function rafUna(fn) { var p = false; return function () { if (p) return; p = true; requestAnimationFrame(function () { p = false; fn(); }); }; }
  /* dic. 2026: la posición al bajar se lee una vez por cuadro (fluidez.js): releerla en cada dibujante, después de que
     otro ya cambió algo, obligaba a recalcular la página y trababa el scroll en teléfonos de gama media y baja */
  function posY() { var F = window.FocineFluidez; return F && F.posY ? F.posY() : (window.scrollY || 0); }
  function gamaAlta() { var F = window.FocineFluidez; return !F || !F.nivel || F.nivel() === 'alta'; }

  function iniciar() {
    html.classList.add('sp-lista');
    var hero = document.querySelector('.salas-hero');

    /* ==========================================================
       1. TÍTULO: entra palabra por palabra, con su marco de intertítulo
       ========================================================== */
    (function titulo() {
      var h1 = hero && hero.querySelector('h1'); if (!h1 || h1.querySelector('.pp-palabra')) return;
      var i = 0;
      (function partir(nodo) {
        Array.prototype.slice.call(nodo.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var trozos = n.textContent.split(/(\s+)/), f = document.createDocumentFragment();
            trozos.forEach(function (tr) {
              if (!tr) return;
              if (/^\s+$/.test(tr)) { f.appendChild(document.createTextNode(tr)); return; }
              var s = document.createElement('span'); s.className = 'pp-palabra'; s.style.setProperty('--i', i++); s.textContent = tr; f.appendChild(s);
            });
            nodo.replaceChild(f, n);
          } else if (n.nodeType === 1) partir(n);
        });
      })(h1);
      var esquina = '<svg viewBox="0 0 30 30" aria-hidden="true"><path d="M1 29V9a8 8 0 018-8h20" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M6 29V13a7 7 0 017-7h16" fill="none" stroke="currentColor" stroke-width=".9" opacity=".7"/><path d="M9 9l3.5 3.5L9 16l-3.5-3.5z" fill="currentColor"/></svg>';
      var m = document.createElement('span');
      m.className = 'pp-marco'; m.setAttribute('aria-hidden', 'true');
      m.innerHTML = '<i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><i>' + esquina + '</i><b></b>';
      h1.appendChild(m);
      requestAnimationFrame(function () { requestAnimationFrame(function () { m.classList.add('is-listo'); }); });
    })();

    /* ==========================================================
       2. LUZ DE PROYECTOR Y POLVO en la portada de la página
       ========================================================== */
    (function proyector() {
      if (!hero) return;
      var haz = document.createElement('div'); haz.className = 'sp-haz'; haz.setAttribute('aria-hidden', 'true');
      var motas = '';
      var tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;
      for (var k = 0; k < 0; k++) {   /* el polvo ahora lo dibuja el lienzo de proyector (igual que el index) */
        motas += '<i style="--x:' + (8 + Math.random() * 84).toFixed(1) + '%;--y:' + (10 + Math.random() * 80).toFixed(1) + '%;--d:' + (9 + Math.random() * 9).toFixed(1) + 's;--r:' + (-Math.random() * 12).toFixed(1) + 's;--s:' + (0.6 + Math.random() * 0.9).toFixed(2) + '"></i>';
      }
      haz.innerHTML = '<span class="sp-haz__cono"></span><span class="sp-haz__motas">' + motas + '</span>';
      hero.insertBefore(haz, hero.firstChild);
      /* lo que no está en pantalla no se anima */
      if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { hero.classList.toggle('pp-fuera', !e[0].isIntersecting); }).observe(hero);
    })();

    /* ==========================================================
       3. CIFRAS: cuentan desde cero como un contador de metraje
       ========================================================== */
    (function cifras() {
      /* las cifras giran como contador mecánico (igual que en el index) */
      var dts = document.querySelectorAll('.salas-stats dt');
      if (!dts.length) return;
      Array.prototype.forEach.call(dts, function (dt) {
        var b = dt.textContent.trim(); if (!/^\d+$/.test(b)) return;
        var a = '0'; while (a.length < b.length) a = '0' + a;
        dt.innerHTML = '<span class="visually-hidden">' + b + '</span><span class="pp-odo" aria-hidden="true">' + b.split('').map(function (d, i) {
          var desde = +a[i], hasta = +d + (a[i] === d ? 0 : (i === b.length - 1 ? 10 : 0)), tira = '';
          for (var k = 0; k <= 19; k++) tira += '<b>' + (k % 10) + '</b>';
          return '<span class="pp-odo__col" style="--desde:' + desde + ';--hasta:' + hasta + ';--i:' + i + '"><span class="pp-odo__tira">' + tira + '</span></span>';
        }).join('') + '</span>';
      });
      var odos = document.querySelectorAll('.salas-stats .pp-odo');
      if (!('IntersectionObserver' in window) || nivel() < 2) { Array.prototype.forEach.call(odos, function (o) { o.classList.add('is-gira', 'sp-sin-giro'); }); return; }
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { o.unobserve(e.target); setTimeout(function () { e.target.classList.add('is-gira'); }, 500); } });
      }, { threshold: 0.6 });
      Array.prototype.forEach.call(odos, function (n) { o.observe(n); });
    })();

    /* ==========================================================
       4. CABECERA que se compacta al bajar + barra de avance de la página
       ========================================================== */
    (function cabecera() {
      var cab = document.querySelector('.site-header'); if (!cab) return;
      var barra = document.createElement('span'); barra.className = 'sp-avance'; barra.setAttribute('aria-hidden', 'true'); barra.innerHTML = '<i></i>';
      cab.appendChild(barra);
      var relleno = barra.firstChild, compacta = null;
      var pintar = rafUna(function () {
        var y = posY(), alto = Math.max(1, (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight);
        var c = y > 140;
        if (c !== compacta) { compacta = c; cab.classList.toggle('pp-compacta', c); }
        relleno.style.transform = 'scaleX(' + Math.min(1, y / alto).toFixed(4) + ')';
      });
      addEventListener('scroll', pintar, { passive: true });
      addEventListener('resize', pintar);
      pintar();
    })();

    /* ==========================================================
       4b. CABECERA DEL CELULAR: el interruptor Antiguo/Digital y
           "Volver al inicio" se mudan al menú (y regresan en pantallas grandes)
       ========================================================== */
    (function cabeceraCelular() {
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
      var cab = document.querySelector('.site-header');
      function bajoCabecera() { if (cab && mq.matches) nav.style.top = Math.round(cab.getBoundingClientRect().height + 6) + 'px'; else nav.style.top = ''; }
      bajoCabecera(); addEventListener('resize', bajoCabecera);
      var t = document.getElementById('navToggle'); if (t) t.addEventListener('click', bajoCabecera);
    })();

    /* ==========================================================
       5. VOLVER ARRIBA con anillo de avance
       ========================================================== */
    (function arriba() {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'pp-arriba'; b.setAttribute('aria-label', 'Volver al inicio de la página');
      b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="pp-arriba__fondo" cx="24" cy="24" r="21"/><circle class="pp-arriba__anillo" cx="24" cy="24" r="21" pathLength="100"/><path class="pp-arriba__flecha" d="M24 32V17M17.5 23.5L24 17l6.5 6.5"/></svg>';
      document.body.appendChild(b);
      var anillo = b.querySelector('.pp-arriba__anillo');
      var pintar = rafUna(function () {
        var y = posY(), alto = Math.max(1, (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight);
        var v = y > innerHeight * 0.8; if (b.classList.contains('is-visible') !== v) b.classList.toggle('is-visible', v);
        anillo.style.strokeDashoffset = String(100 - Math.min(100, y / alto * 100));
      });
      addEventListener('scroll', pintar, { passive: true });
      pintar();
      b.addEventListener('click', function () {
        window.scrollTo({ top: 0, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
        var d = document.getElementById('salas-top'); if (d) { d.setAttribute('tabindex', '-1'); d.focus({ preventScroll: true }); }
      });
    })();

    /* ==========================================================
       6. VISOR DE CÁMARA alrededor de lo que tiene el foco del teclado
       ========================================================== */
    (function visor() {
      var v = document.createElement('div'); v.className = 'pp-foco-visor'; v.setAttribute('aria-hidden', 'true');
      v.innerHTML = '<i></i><i></i><i></i><i></i><b>REC</b>';
      document.body.appendChild(v);
      var el = null;
      var colocar = rafUna(function () {
        if (!el || !document.contains(el)) { v.classList.remove('is-visible'); return; }
        var r = el.getBoundingClientRect(), m = 7;
        if (!r.width && !r.height) { v.classList.remove('is-visible'); return; }
        v.style.transform = 'translate(' + Math.round(r.left - m) + 'px,' + Math.round(r.top - m) + 'px)';
        v.style.width = Math.round(r.width + m * 2) + 'px'; v.style.height = Math.round(r.height + m * 2) + 'px';
        v.classList.add('is-visible');
      });
      document.addEventListener('focusin', function (e) {
        var t = e.target, ok = false;
        try { ok = t.matches(':focus-visible'); } catch (x) { ok = false; }
        if (!ok || t === document.body || (t.closest && t.closest('.a11y-panel, .lector-bar, .modal-overlay'))) { el = null; v.classList.remove('is-visible'); return; }
        el = t; colocar();
      });
      document.addEventListener('focusout', function () { el = null; v.classList.remove('is-visible'); });
      document.addEventListener('pointerdown', function () { el = null; v.classList.remove('is-visible'); }, true);
      addEventListener('scroll', function () { if (el) colocar(); }, { passive: true });
      addEventListener('resize', function () { if (el) colocar(); });
    })();

    /* ==========================================================
       7. CAMBIO DE MODO con transición de película (quemado / escaneo)
       ========================================================== */
    (function cambioModo() {
      var sw = document.getElementById('modeSwitch'); if (!sw) return;
      sw.addEventListener('click', function (e) {
        if (nivel() < 3 || sinAdornos()) return;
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

    /* ==========================================================
       7b. CAMBIO DE MODO igual que en el index: un iris que se abre desde el
           interruptor (o una cortina de película), aviso por voz y vibración
       ========================================================== */
    (function cambioDeModo() {
      var sw = document.getElementById('modeSwitch');
      if (!sw) return;
      var pasar = false, ocupado = false;
      document.addEventListener('click', function (e) {
        if (!e.target.closest || e.target.closest('#modeSwitch') !== sw) return;
        if (pasar) { pasar = false; return; }
        if (nivel() < 2 || ocupado) return;
        e.stopImmediatePropagation(); e.preventDefault();
        ocupado = true;
        var r = sw.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        var radio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        function cambiar() { pasar = true; sw.click(); }
        if (document.startViewTransition) {
          html.classList.add('pp-vt');
          var t = document.startViewTransition(cambiar);
          t.ready.then(function () {
            html.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + radio + 'px at ' + x + 'px ' + y + 'px)'] },
              { duration: 760, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
          }).catch(function () {});
          t.finished.finally(function () { html.classList.remove('pp-vt'); ocupado = false; });
        } else {
          /* sin View Transitions: una cortina con perforaciones de película cruza la pantalla */
          var c = document.createElement('div'); c.className = 'pp-barrido'; c.setAttribute('aria-hidden', 'true');
          document.body.appendChild(c);
          requestAnimationFrame(function () { c.classList.add('is-entra'); });
          setTimeout(function () { cambiar(); c.classList.add('is-sale'); }, 380);
          setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); ocupado = false; }, 900);
        }
      }, true);
      /* vibración suave en teléfonos y el "clac" del proyector si encendiste el sonido en el index */
      var tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches, ctx = null;
      function clac() {
        var on = false; try { on = localStorage.getItem('focine-sonido-portada') === 'si'; } catch (x) {}
        if (!on || html.classList.contains('a11y-silencio')) return;
        try {
          var FA = window.FocineAudio;
          if (FA && FA.contexto && FA.contexto()) {                     /* el motor único del sitio: canal de interfaz y ruido del pool */
            ctx = FA.contexto(); FA.desbloquear();
            [[0.05, 1800, 0.9, 0.5, 0], [0.08, 700, 1.2, 0.35, 0.06]].forEach(function (p) {
              if (!FA.cupo('ui', p[0] + p[4])) return;
              var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
              s.buffer = FA.golpe(p[0]); f.type = 'bandpass'; f.frequency.value = p[1]; f.Q.value = p[2]; g.gain.value = p[3];
              s.connect(f); f.connect(g); g.connect(FA.canal('ui')); FA.alTerminar(s, [f, g]); s.start(ctx.currentTime + p[4]);
            });
            return;
          }
          if (!ctx) { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; ctx = new C(); }
          if (ctx.state === 'suspended') ctx.resume();
          [[0.05, 1800, 0.9, 0.5, 0], [0.08, 700, 1.2, 0.35, 0.06]].forEach(function (p) {
            var n = Math.floor(ctx.sampleRate * p[0]), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
            var ent = Math.max(1, Math.round(ctx.sampleRate * 0.002));      /* entra en 2 ms: sin golpe seco */
            for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * Math.min(1, i / ent);
            var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
            s.buffer = b; f.type = 'bandpass'; f.frequency.value = p[1]; f.Q.value = p[2]; g.gain.value = p[3];
            s.connect(f); f.connect(g); g.connect(window.FocineFluidez && FocineFluidez.salidaSegura ? FocineFluidez.salidaSegura(ctx) : ctx.destination); s.start(ctx.currentTime + p[4]);
          });
        } catch (x) {}
      }
      if (/[?&]debug=1\b/.test(location.search)) (window.SONOTECA = window.SONOTECA || []).push({ id: 'salas-clac', grupo: 'Página de salas (salas-pro.js)', nombre: '«Clac» del proyector al elegir sala', tocar: function () {
        var antes = null; try { antes = localStorage.getItem('focine-sonido-portada'); localStorage.setItem('focine-sonido-portada', 'si'); } catch (x) {}
        clac(); try { if (antes == null) localStorage.removeItem('focine-sonido-portada'); else localStorage.setItem('focine-sonido-portada', antes); } catch (x) {} } });
      sw.addEventListener('click', function () {
        if (!pasar && nivel() >= 2 && tactil && navigator.vibrate) { try { navigator.vibrate(14); } catch (x) {} }
        clac();
      });
      /* aviso con voz para lectores de pantalla */
      var vivo = document.createElement('p');
      vivo.className = 'visually-hidden'; vivo.setAttribute('aria-live', 'polite');
      document.body.appendChild(vivo);
      var antes = html.getAttribute('data-mode');
      new MutationObserver(function () {
        var m = html.getAttribute('data-mode'); if (m === antes) return; antes = m;
        vivo.textContent = m === 'digital' ? 'Modo Digital activado' : 'Modo Antiguo activado';
      }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    })();

    /* ==========================================================
       7c. BOTONES DORADOS que se acercan al puntero (como en el index)
       ========================================================== */
    (function botonesIman() {
      if (!punteroFino) return;
      var SEL = '.cta-btn, .sala-actions .btn-sala:not(.btn-sala--off)', actual = null, ev = null;
      var mover = rafUna(function () {
        if (!actual || !ev || nivel() < 3) return;
        var r = actual.getBoundingClientRect();
        actual.style.setProperty('--pp-bx', ((ev.clientX - (r.left + r.width / 2)) * 0.18).toFixed(1) + 'px');
        actual.style.setProperty('--pp-by', ((ev.clientY - (r.top + r.height / 2)) * 0.3).toFixed(1) + 'px');
      });
      function soltar() { if (actual) { actual.style.setProperty('--pp-bx', '0px'); actual.style.setProperty('--pp-by', '0px'); } }
      document.addEventListener('pointermove', function (e) {
        var b = e.target.closest ? e.target.closest(SEL) : null;
        if (b !== actual) { soltar(); actual = b; }
        ev = e; if (actual) mover();
      }, { passive: true });
      document.addEventListener('pointerleave', function () { soltar(); actual = null; });
    })();

    /* ==========================================================
       8. LA PÁGINA TOMA EL MATIZ DE LA HORA DEL VALLE (como la portada)
       ========================================================== */
    (function matiz() {
      function hora() {
        try {
          var p = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date());
          var hh = 0, mm = 0; p.forEach(function (x) { if (x.type === 'hour') hh = +x.value; if (x.type === 'minute') mm = +x.value; });
          return (hh % 24) + mm / 60;
        } catch (e) { var d = new Date(); return d.getHours() + d.getMinutes() / 60; }
      }
      function poner() {
        var h = hora(), t = h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 19.75 ? 'atardecer' : 'noche';
        if (html.getAttribute('data-pp-hora') !== t) html.setAttribute('data-pp-hora', t);
      }
      poner(); setInterval(poner, 60000);
    })();

    /* ==========================================================
       9. SEPARADORES con cinta de película (y el ícono de la temporada)
       ========================================================== */
    (function separadores() {
      function sep(tipo) { var s = document.createElement('div'); s.className = 'sp-sep sp-sep--' + tipo; s.setAttribute('aria-hidden', 'true'); s.innerHTML = '<span></span>'; return s; }
      var listado = document.querySelector('.salas-listing'), pie = document.querySelector('.site-footer');
      if (listado) listado.parentNode.insertBefore(sep('cinta'), listado);
      if (pie) pie.parentNode.insertBefore(sep('greca'), pie);
    })();

    /* ==========================================================
       10. BUSCADOR: tecla "/" para buscar y pista en pantalla
       ========================================================== */
    (function buscador() {
      var input = document.getElementById('searchSalas'), barra = input && input.closest('.search-bar');
      if (!input || !barra) return;
      if (punteroFino) {
        var k = document.createElement('kbd'); k.className = 'sp-kbd'; k.setAttribute('aria-hidden', 'true'); k.textContent = '/';
        k.title = 'Pulsa / para buscar';
        barra.appendChild(k);
      }
      function estado() { barra.classList.toggle('sp-con-texto', !!input.value); }
      input.addEventListener('input', estado); estado();
      document.addEventListener('keydown', function (e) {
        if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
        var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
        if (document.querySelector('.modal-overlay.is-open, .a11y-panel.open')) return;
        e.preventDefault(); input.focus(); input.select();
        barra.scrollIntoView({ block: 'center', behavior: nivel() >= 2 ? 'smooth' : 'auto' });
      });
    })();

    /* ==========================================================
       11. TARJETAS: aparecen con un iris de cine, se inclinan como vitrina
           y una luz sigue al cursor (solo con mouse)
       ========================================================== */
    var cont = document.getElementById('salas-container');
    (function tarjetas() {
      if (!cont) return;
      var vistas = {};                     /* las que ya aparecieron no repiten la entrada al guardar o filtrar */
      /* las que entran juntas salen en cascada corta (0, 1, 2… dentro de ese grupo), en el siguiente cuadro */
      var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
        var nuevas = es.filter(function (e) { return e.isIntersecting; }).map(function (e) { return e.target; });
        if (!nuevas.length) return;
        nuevas.sort(function (a, b) { var ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect(); return (ra.top - rb.top) || (ra.left - rb.left); });
        nuevas.forEach(function (c) { io.unobserve(c); vistas[c.getAttribute('data-id')] = 1; });
        requestAnimationFrame(function () {
          nuevas.forEach(function (c, k) {
            c.style.setProperty('--sp-o', Math.min(k, 5));
            c.classList.add('sp-ver', 'sp-entrando');
            setTimeout(function () { c.classList.remove('sp-entrando'); }, 760 + Math.min(k, 5) * 90 + 1300);   /* fuera will-change al terminar */
          });
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;
      function preparar() {
        var completa = nivel() >= 3 && !sinAdornos();
        html.classList.toggle('sp-iris', completa && !!io);
        Array.prototype.forEach.call(cont.children, function (c) {
          if (!c.classList.contains('sala-card') || c._sp) return;
          c._sp = true;
          if (vistas[c.getAttribute('data-id')]) c.classList.add('sp-ver', 'sp-ya');
          else if (io && completa) io.observe(c); else c.classList.add('sp-ver');
        });
      }
      preparar();
      document.addEventListener('focine-salas-pintadas', preparar);
      /* el carrete del conteo da una vuelta cuando cambia la lista */
      var met = document.getElementById('salasMetrics');
      document.addEventListener('focine-salas-pintadas', function () {
        if (!met || nivel() < 2) return;
        met.classList.remove('sp-gira'); void met.offsetWidth; met.classList.add('sp-gira');
      });
      new MutationObserver(function () { preparar(); }).observe(cont, { childList: true });
      /* si se bajan las animaciones o se quitan adornos, todas las tarjetas se muestran ya */
      new MutationObserver(function () {
        if (html.classList.contains('sp-iris') && (nivel() < 3 || sinAdornos())) {
          html.classList.remove('sp-iris');
          Array.prototype.forEach.call(cont.children, function (c) { c.classList.add('sp-ver'); });
        }
      }).observe(html, { attributes: true, attributeFilter: ['class'] });

      if (!punteroFino) return;
      var activa = null, ev = null;
      var mover = rafUna(function () {
        if (!activa || !ev) return;
        var r = activa.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width, y = (ev.clientY - r.top) / r.height;
        activa.style.setProperty('--sp-mx', (x * 100).toFixed(1) + '%');
        activa.style.setProperty('--sp-my', (y * 100).toFixed(1) + '%');
        if (nivel() >= 3 && !cont.classList.contains('list-view')) {
          activa.style.setProperty('--pp-vx', ((0.5 - y) * 5).toFixed(2) + 'deg');
          activa.style.setProperty('--pp-vy', ((x - 0.5) * 6).toFixed(2) + 'deg');
          activa.style.setProperty('--pp-px', ((x - 0.5) * 10).toFixed(1) + 'px');
          activa.style.setProperty('--pp-py', ((y - 0.5) * 8).toFixed(1) + 'px');
          activa.classList.add('is-vitrina');
        }
      });
      cont.addEventListener('pointermove', function (e) {
        var c = e.target.closest && e.target.closest('.sala-card');
        if (c !== activa) { if (activa) soltar(activa); activa = c; }
        ev = e; if (activa) mover();
      });
      function soltar(c) { c.classList.remove('is-vitrina'); ['--pp-vx', '--pp-vy', '--pp-px', '--pp-py'].forEach(function (p) { c.style.removeProperty(p); }); }
      cont.addEventListener('pointerleave', function () { if (activa) soltar(activa); activa = null; });
    })();

    /* ==========================================================
       12. BARRA INFERIOR DEL CELULAR (igual que en la portada)
       ========================================================== */
    (function barraCelular() {
      var ICO = {
        inicio: '<path d="M4 11l8-7 8 7v9a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>',
        territorios: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14"/>',
        buscar: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.3-4.3"/>',
        salas: '<path d="M4 21V10a8 8 0 0116 0v11M2 21h20M9 21v-6h6v6"/>'
      };
      var nav = document.createElement('nav');
      nav.className = 'pp-barra'; nav.setAttribute('aria-label', 'Accesos rápidos');
      nav.innerHTML = [['index.html', 'inicio', 'Inicio'], ['index.html#territorios', 'territorios', 'Territorio'], ['#searchSalas', 'buscar', 'Buscar'], ['#salas-top', 'salas', 'Salas']].map(function (x) {
        return '<a href="' + x[0] + '"' + (x[1] === 'salas' ? ' class="is-activo" aria-current="page"' : '') + ' data-sp="' + x[1] + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[x[1]] + '</svg><span>' + x[2] + '</span></a>';
      }).join('');
      document.body.appendChild(nav);
      nav.addEventListener('click', function (e) {
        var a = e.target.closest('a'); if (!a) return;
        if (a.getAttribute('data-sp') === 'buscar') {
          e.preventDefault();
          var i = document.getElementById('searchSalas');
          if (i) { i.scrollIntoView({ block: 'center', behavior: nivel() >= 2 ? 'smooth' : 'auto' }); setTimeout(function () { i.focus({ preventScroll: true }); }, nivel() >= 2 ? 350 : 0); }
        } else if (a.getAttribute('data-sp') === 'salas') {
          e.preventDefault(); window.scrollTo({ top: 0, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
        }
      });
    })();

    /* ==========================================================
       13. FECHAS ESPECIALES: Día de Muertos, posadas y las fiestas del valle
       ========================================================== */

    /* ==========================================================
       13b. VISTA RÁPIDA COMO CARTEL DE ESTRENO: la imagen a la izquierda con
            visor de cámara y perforaciones, el texto a la derecha
       ========================================================== */
    (function vistaRapida() {
      var modal = document.getElementById('previewModal'), caja = modal && modal.querySelector('.modal-box');
      var cover = document.getElementById('modalCover');
      if (!caja || !cover || caja.querySelector('.sp-vr')) return;
      var vr = document.createElement('div'); vr.className = 'sp-vr';
      var foto = document.createElement('figure'); foto.className = 'sp-vr__foto';
      var info = document.createElement('div'); info.className = 'sp-vr__info';
      var num = document.createElement('span'); num.className = 'sp-vr__num'; num.setAttribute('aria-hidden', 'true');
      info.appendChild(num);
      /* lo que ya existe se mueve (mismos id: salas.js lo sigue llenando igual) */
      Array.prototype.slice.call(caja.children).forEach(function (el) {
        if (el.classList.contains('modal-close')) return;
        if (el === cover) foto.appendChild(el); else info.appendChild(el);
      });
      foto.insertAdjacentHTML('beforeend', '<span class="sp-vr__visor" aria-hidden="true"><i></i><i></i><i></i><i></i><b>REC</b></span><figcaption class="sp-vr__pie" aria-hidden="true"></figcaption>');
      var desc = info.querySelector('#modalDesc');
      if (desc) desc.insertAdjacentHTML('afterend', '<span class="sp-vr__orla" aria-hidden="true"></span>');
      var ir = info.querySelector('#modalVisitBtn');
      if (ir) { var acc = document.createElement('div'); acc.className = 'sp-vr__acciones'; ir.parentNode.insertBefore(acc, ir); acc.appendChild(ir); }
      vr.appendChild(foto); vr.appendChild(info); caja.appendChild(vr);
      var pie = foto.querySelector('.sp-vr__pie');
      function alAbrir() {
        var b = document.getElementById('modalBadge'), m = b && b.textContent.match(/Sala\s+(\d+)/);
        num.textContent = m ? m[1] : '';
        var img = cover.querySelector('img.is-on') || cover.querySelector('img');
        pie.textContent = img ? img.alt : '';
        if (img) img.addEventListener('error', function () { setTimeout(function () { var i2 = cover.querySelector('img'); pie.textContent = i2 ? i2.alt : ''; }, 0); }, { once: true });
        caja.classList.remove('sp-vr-entra'); void caja.offsetWidth; caja.classList.add('sp-vr-entra');
        caja.scrollTop = 0;
      }
      new MutationObserver(function () { if (modal.classList.contains('is-open')) alAbrir(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
      /* con varias fotos, el pie cambia junto con la foto que se ve */
      new MutationObserver(function () { var im = cover.querySelector('img.is-on'); if (im && pie.textContent !== im.alt) pie.textContent = im.alt; }).observe(cover, { attributes: true, subtree: true, attributeFilter: ['class'] });
    })();

    /* ==========================================================
       14. TODO LO DEMÁS DEL INDEX
       ========================================================== */
    var P_TEMPO = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);
    function digital() { return html.getAttribute('data-mode') === 'digital'; }

    /* a) polvo de proyector: motas que flotan y brillan más cerca del puntero */
    (function polvo() {
      if (!hero || nivel() < 3) return;
      var cv = document.createElement('canvas'), c = cv.getContext('2d'); if (!c) return;
      cv.className = 'pp-polvo'; cv.setAttribute('aria-hidden', 'true');
      hero.insertBefore(cv, hero.firstChild);
      var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 1.5), motas = [], visible = true, raf = 0, lx = null, ly = null;
      function medir() { W = hero.clientWidth; H = hero.clientHeight; cv.width = W * dpr; cv.height = H * dpr; }
      medir(); addEventListener('resize', medir);
      var N = Math.min(movilV ? 30 : 70, Math.round(W / 22));
      for (var i = 0; i < N; i++) motas.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + 0.4, v: Math.random() * 0.00012 + 0.00004, f: Math.random() * 6.28, a: Math.random() * 0.5 + 0.2 });
      hero.addEventListener('pointermove', function (e) { var r = hero.getBoundingClientRect(); lx = e.clientX - r.left; ly = e.clientY - r.top; }, { passive: true });
      var cada = movilV || (window.matchMedia && matchMedia('(pointer: coarse)').matches) ? 33 : 0, ultimo = 0;   /* en teléfonos, 30 cuadros por segundo bastan */
      var FF = window.FocineFluidez;                                    /* fluidez.js: en calidad baja el polvo se apaga; en media va a 30 cuadros */
      if (FF) FF.cada(function () { dpr = FF.dpr(1.5); medir(); if (visible && !raf) raf = requestAnimationFrame(paso); });
      if (FF) { dpr = FF.dpr(1.5); medir(); }
      function paso(t) {
        raf = 0;
        if (!visible || document.hidden || nivel() < 3 || html.classList.contains('a11y-sin-adornos') || (FF && FF.nivel() === 'baja')) { c.clearRect(0, 0, cv.width, cv.height); return; }
        var cadaYa = Math.max(cada, FF ? FF.cuadroCada() : 0);
        if (cadaYa && t - ultimo < cadaYa) { raf = requestAnimationFrame(paso); return; }
        ultimo = t;
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
        var D = digital(), px = lx == null ? W * 0.7 : lx, py = ly == null ? H * 0.3 : ly;
        motas.forEach(function (m) {
          m.y -= m.v * 16; m.x += Math.sin(t / 2400 + m.f) * 0.00012;
          if (m.y < -0.02) { m.y = 1.02; m.x = Math.random(); }
          var x = m.x * W, y = m.y * H, cerca = Math.max(0, 1 - Math.hypot(x - px, y - py) / 380);
          c.globalAlpha = Math.min(1, m.a * (0.35 + cerca * 1.4));
          c.fillStyle = D ? '#7ff3e6' : '#c9932f';
          c.beginPath(); c.arc(x, y, m.r * (D ? 0.8 : 1), 0, 6.29); c.fill();
        });
        c.globalAlpha = 1;
        raf = requestAnimationFrame(paso);
      }
      if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible && !raf) raf = requestAnimationFrame(paso); }).observe(hero);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && visible && !raf) raf = requestAnimationFrame(paso); });
      raf = requestAnimationFrame(paso);
    })();

    /* b) el título se proyecta: parpadeo de proyector y un barrido de luz */
    (function tituloProyectado() {
      var h1 = hero && hero.querySelector('h1');
      if (!h1 || nivel() < 2) return;
      setTimeout(function () { h1.classList.add('pp-proyecta'); setTimeout(function () { h1.classList.remove('pp-proyecta'); }, 2600); }, 350);
    })();

    /* c) los títulos aparecen como tinta (Antiguo) o con interferencia (Digital) */
    function titular(h) {
      if (!h || nivel() < 2) return;
      h.classList.remove('pp-tit-senal', 'pp-tit-tinta'); void h.offsetWidth;
      h.classList.add(digital() ? 'pp-tit-senal' : 'pp-tit-tinta');
      setTimeout(function () { h.classList.remove('pp-tit-senal', 'pp-tit-tinta'); }, 1600);
    }
    (function titulos() {
      if (!cont || !('IntersectionObserver' in window)) return;
      var vistos = {};
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (!e.isIntersecting) return; o.unobserve(e.target);
          var id = e.target.closest('.sala-card') && e.target.closest('.sala-card').getAttribute('data-id');
          if (vistos[id]) return; vistos[id] = 1;
          titular(e.target);
        });
      }, { threshold: 0.6 });
      function observar() { Array.prototype.forEach.call(cont.querySelectorAll('.sala-card h3'), function (h) { o.observe(h); }); }
      /* (las tarjetas ya tienen su entrada: animar también su título duplicaba el trabajo) */
      var mod = document.getElementById('previewModal'), mt = document.getElementById('modalTitle');
      if (mod && mt) new MutationObserver(function () { if (mod.classList.contains('is-open')) titular(mt); }).observe(mod, { attributes: true, attributeFilter: ['class'] });
    })();

    /* d) el logo: su anillo gira como carrete al bajar por la página */
    (function logoVivo() {
      var m = document.querySelector('.brand-mark'); if (!m) return;
      m.classList.add('pp-carrete-logo');
      var pintar = rafUna(function () { if (nivel() >= 2 && !(window.FocineFluidez && FocineFluidez.nivel() === 'baja')) m.style.setProperty('--pp-giro', (scrollY * 0.12 % 360).toFixed(1) + 'deg'); });
      addEventListener('scroll', pintar, { passive: true });
    })();

    /* e) marca de cambio de rollo: un punto en la esquina al pasar de sección (como en las películas) */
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
      Array.prototype.forEach.call(document.querySelectorAll('main > section'), function (s) { o.observe(s); });
    })();

    /* f) "Fin": cartel antes del pie, y el pie sube como créditos */
    (function fin() {
      var pie = document.querySelector('.site-footer'); if (!pie) return;
      var T = P_TEMPO && TEMPO[P_TEMPO], frase = T ? '… ' + T.fin.charAt(0).toLowerCase() + T.fin.slice(1) : '… y la memoria continúa';
      var f = document.createElement('div');
      f.className = 'pp-fin'; f.setAttribute('aria-hidden', 'true');
      f.innerHTML = '<div class="pp-fin__cuadro">' + (T ? '<span class="pp-fin__icono">' + svgIcono(T.icono, 'currentColor') + '</span>' : '') +
        '<span class="pp-fin__orla"></span><span class="pp-fin__t">Fin</span><span class="pp-fin__sub"></span><span class="pp-fin__orla"></span></div>';
      f.querySelector('.pp-fin__sub').textContent = frase;
      var sepPie = pie.previousElementSibling && pie.previousElementSibling.classList.contains('sp-sep') ? pie.previousElementSibling : pie;
      pie.parentNode.insertBefore(f, sepPie);
      if (!('IntersectionObserver' in window)) { f.classList.add('is-visto'); pie.classList.add('pp-creditos-ok'); return; }
      pie.classList.add('pp-creditos');
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { f.classList.add('is-visto'); o.disconnect(); } }, { threshold: 0.5 }).observe(f);
      new IntersectionObserver(function (es, o) { if (es[0].isIntersecting) { pie.classList.add('pp-creditos-ok'); o.disconnect(); } }, { threshold: 0.08 }).observe(pie);
    })();

    /* g) contador de metraje: la página como una película de 85 minutos (uno por año, 1905–1990) */
    (function metraje() {
      var m = document.createElement('div');
      m.className = 'pp-metraje'; m.setAttribute('aria-hidden', 'true');
      /* lleva una etiqueta para que se entienda qué cuenta (antes solo se veían los números) */
      m.innerHTML = '<i></i><span class="pp-metraje__t">Metraje</span><span class="pp-metraje__n">00:00:00:00</span>';
      m.title = 'Esta página es una película de 85 minutos: un minuto por cada año del archivo, de 1905 a 1990';
      document.body.appendChild(m);
      var sp = m.querySelector('.pp-metraje__n');
      function dos(n) { return (n < 10 ? '0' : '') + n; }
      var texto = '', vis = null, ultimoM = 0, espera = 0;
      var pintar = rafUna(function () {
        var y = posY(), max = (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight, f = max > 0 ? Math.min(1, y / max) : 0;
        var seg = f * 85 * 60, h = Math.floor(seg / 3600), mi = Math.floor(seg / 60) % 60, s = Math.floor(seg) % 60, fr = Math.floor((seg % 1) * 24);
        var t = dos(h) + ':' + dos(mi) + ':' + dos(s) + ':' + dos(fr);
        if (t !== texto) { texto = t; sp.textContent = t; }
        var v = y > 240; if (v !== vis) { vis = v; m.classList.toggle('is-visible', v); }
      });
      /* en media y baja el contador avanza 8 veces por segundo (es un adorno; así no compite con el scroll) */
      addEventListener('scroll', function () {
        if (gamaAlta()) { pintar(); return; }
        if (espera) return;
        var falta = 125 - (performance.now() - ultimoM);
        espera = setTimeout(function () { espera = 0; ultimoM = performance.now(); pintar(); }, Math.max(0, falta));
      }, { passive: true });
      pintar();
    })();

    /* h) el ícono de la pestaña cambia con el modo y la temporada */
    (function icono() {
      var link = document.querySelector('link[rel="icon"][type="image/svg+xml"]'); if (!link) return;
      var original = link.getAttribute('href'), T = P_TEMPO;
      function svg() {
        var D = digital(), fondo = D ? '#060a14' : '#2c2013', tinta = D ? '#38e6d4' : '#e8c27a', adorno = '';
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

    /* i) mensaje en la pestaña cuando la persona se va a otra */
    (function pestana() {
      var titulo = document.title;
      document.addEventListener('visibilitychange', function () {
        if (document.hidden) { titulo = document.title; document.title = 'La memoria te espera… · Museo Digital'; }
        else document.title = titulo;
      });
    })();

    /* j) código secreto (↑ ↑ ↓ ↓ ← → ← → B A): modo película muda */
    var konamiPos = 0;
    (function peliculaMuda() {
      var SEC = ['arrowup', 'arrowup', 'arrowdown', 'arrowdown', 'arrowleft', 'arrowright', 'arrowleft', 'arrowright', 'b', 'a'], pos = 0, velo = null;
      addEventListener('keydown', function (e) {
        var k = (e.key || '').toLowerCase();
        var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
        if (document.querySelector('.modal-overlay.is-open')) return;
        pos = k === SEC[pos] ? pos + 1 : (k === SEC[0] ? 1 : 0);
        konamiPos = pos;
        if (pos < SEC.length) return;
        pos = 0; konamiPos = 0;
        var on = !html.classList.contains('pp-mudo');
        html.classList.toggle('pp-mudo', on);
        if (on && !velo) { velo = document.createElement('div'); velo.className = 'pp-mudo-velo'; velo.setAttribute('aria-hidden', 'true'); velo.innerHTML = '<i></i><i></i><i></i>'; document.body.appendChild(velo); }
        if (!on && velo) { velo.remove(); velo = null; }
        aviso(on ? 'Modo película muda. Repite el código para volver al color.' : 'Volviste al color.');
      });
    })();

    /* k) atajos de teclado (la tecla ? muestra la ayuda) y su botón en el pie */
    (function atajos() {
      var dlg = null, previo = null, prev = '';
      var LISTA = [['?', 'Mostrar u ocultar esta ayuda'], ['/', 'Buscar una sala, obra o año'], ['M', 'Cambiar entre modo Antiguo y Digital'], ['A', 'Abrir las opciones de accesibilidad'], ['G', 'Ver solo tus salas guardadas'], ['I', 'Volver al inicio de la página']];
      function cerrar() { if (!dlg) return; dlg.classList.remove('is-visible'); var d = dlg; dlg = null; setTimeout(function () { d.remove(); }, 300); if (previo && previo.focus) previo.focus(); }
      function abrir() {
        if (dlg) { cerrar(); return; }
        previo = document.activeElement;
        dlg = document.createElement('div');
        dlg.className = 'pp-atajos'; dlg.setAttribute('role', 'dialog'); dlg.setAttribute('aria-modal', 'true'); dlg.setAttribute('aria-labelledby', 'ppAtajosT');
        dlg.innerHTML = '<div class="pp-atajos__cuadro"><h2 id="ppAtajosT">Atajos de teclado</h2><dl>' +
          LISTA.map(function (l) { return '<div><dt><kbd>' + l[0] + '</kbd></dt><dd>' + l[1] + '</dd></div>'; }).join('') + '</dl>' +
          '<p class="pp-atajos__nota">Los atajos no funcionan mientras escribes en un campo de texto.</p>' +
          '<button type="button" class="cta-btn pp-atajos__cerrar">Cerrar</button></div>';
        dlg.addEventListener('click', function (e) { if (e.target === dlg || e.target.closest('.pp-atajos__cerrar')) cerrar(); });
        dlg.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); cerrar(); } if (e.key === 'Tab') { e.preventDefault(); dlg.querySelector('button').focus(); } });
        document.body.appendChild(dlg);
        requestAnimationFrame(function () { dlg.classList.add('is-visible'); dlg.querySelector('button').focus(); });
      }
      var pie = document.querySelector('.site-footer .wrap');
      if (pie) {
        var fila = document.createElement('div'); fila.className = 'pp-pie-extra';
        fila.innerHTML = '<button type="button" class="pp-pie-boton pp-pie-atajos"><kbd>?</kbd> Atajos de teclado</button>';
        pie.appendChild(fila);
        fila.querySelector('button').addEventListener('click', abrir);
      }
      addEventListener('keydown', function (e) {
        if (e.ctrlKey || e.metaKey || e.altKey || !e.key) return;
        var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName))) return;
        var k = e.key.toLowerCase(), anterior = prev; prev = k;
        if (k === '?') { e.preventDefault(); abrir(); return; }
        if (dlg || document.querySelector('.modal-overlay.is-open, .a11y-panel.open')) return;
        if (konamiPos > 0 || (k === 'a' && anterior === 'b')) return;
        var hecho = true;
        if (k === 'm') { var sw = document.getElementById('modeSwitch'); if (sw) sw.click(); }
        else if (k === 'a') { if (window.FocineA11y && FocineA11y.abrir) FocineA11y.abrir(); else { var l = document.getElementById('a11yLauncher'); if (l) l.click(); else hecho = false; } }
        else if (k === 'g') { var fb = document.getElementById('favsToggleBtn'); if (fb) { fb.click(); var ls = document.querySelector('.salas-listing'); if (ls) ls.scrollIntoView({ behavior: nivel() >= 2 ? 'smooth' : 'auto' }); } }
        else if (k === 'i') scrollTo({ top: 0, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
        else hecho = false;
        if (hecho) e.preventDefault();
      });
    })();

    temporadas(hero);
  }

  /* ------------------------------------------------------------------
     Calendario (el mismo de la portada). Solo cuentan los municipios
     del enfoque, igual que en index.html; si cambias ENFOQUE allá,
     cámbialo también aquí.
     ------------------------------------------------------------------ */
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
  var EXTRA = { muertos: { part: null, escena: 'velas' }, posadas: { part: 'chispas', escena: 'faroles' }, patrias: { part: 'confeti', escena: 'campanas' }, equinoccio: { part: 'luz', escena: null } };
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
    /* (el equinoccio ya no está entre las celebraciones) */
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
  (function () { if (document.getElementById('pp-patrias-css')) return; var st = document.createElement('style'); st.id = 'pp-patrias-css'; st.textContent = 'html.pp-tempo-patrias{--pp-t-a:#1f7a3f;--pp-t-b:#b8322a;--pp-t-c:#e9e4d8}'; (document.head || document.documentElement).appendChild(st); })();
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
      titulo: 'Fiestas patrias', icono: 'campana', motivos: ['campana', 'estrella', 'rombo', 'sol'], fin: '… ¡viva México!',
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

  function temporadas(hero) {
    var P = FIESTA ? (FIESTA.tema.base || 'fiesta') : (TEMPORADA === 'fiesta' ? '' : TEMPORADA);
    if (!P || !TEMPO[P]) return;
    var T = TEMPO[P], mov = nivel() >= 2;
    html.classList.add('pp-tempo', 'pp-tempo-' + P);
    if (FIESTA) html.classList.add('pp-fiesta-hoy', 'pp-tema-' + FIESTA.tema.k);
    html.style.setProperty('--pp-tempo-icono', 'url("data:image/svg+xml,' + encodeURIComponent(svgIcono(T.icono)) + '")');

    /* los colores de la fiesta, siempre mezclados con los tuyos (el CSS hace la mezcla) */
    var TM = FIESTA ? FIESTA.tema : null, EX = EXTRA[P] || {};
    if (TM && TM.col) { html.classList.add('pp-tema'); html.style.setProperty('--pp-tf-a', TM.col[0]); html.style.setProperty('--pp-tf-b', TM.col[1]); html.style.setProperty('--pp-tf-c', TM.col[2]); }

    if (hero) {
      hero.classList.add('sp-hero-tempo');
      /* boleto de cine con la temporada, arriba del título */
      var col = hero.querySelector('.salas-hero-grid > div:first-child'), ojo = col && col.querySelector('.eyebrow');
      if (col) {
        var b = document.createElement('p');
        b.className = 'pp-boleto';
        b.innerHTML = '<span class="pp-boleto__talon" aria-hidden="true">' + svgIcono(T.icono, 'currentColor') + '</span>' +
          '<span class="pp-boleto__txt"><small>' + (FIESTA ? '¡Hoy celebramos en el valle!' : 'Temporada en el valle') + '</small>' +
          '<b>' + esc2(FIESTA ? FIESTA.nombre : T.titulo) + '</b><span>' + esc2(FIESTA ? (FIESTA.lugar || 'En el valle') : T.cuenta()) + '</span>' +
          (FIESTA && FIESTA.desc ? '<em>' + esc2(FIESTA.desc) + '</em>' : '') + '</span>';
        col.insertBefore(b, ojo || col.firstChild);
      }
      /* guirnalda de papel picado a lo ancho */
      if (P !== 'equinoccio') hero.appendChild(guirnalda(T.motivos));
      if (P === 'equinoccio') { var r = document.createElement('div'); r.className = 'pp-rayos'; r.setAttribute('aria-hidden', 'true'); hero.insertBefore(r, hero.firstChild); }
      if (P === 'posadas') {
        var est = document.createElement('div'); est.className = 'pp-cielo'; est.setAttribute('aria-hidden', 'true');
        var he = ''; for (var i = 0; i < (movilV ? 14 : 30); i++) he += '<i style="--x:' + (Math.random() * 100).toFixed(1) + '%;--y:' + (Math.random() * 60).toFixed(1) + '%;--r:' + (-Math.random() * 4).toFixed(2) + 's;--s:' + (0.5 + Math.random() * 0.9).toFixed(2) + '"></i>';
        est.innerHTML = he; hero.insertBefore(est, hero.firstChild);
        pinata(hero);
      }
      var escTipo = (TM && TM.escena) || EX.escena;
      if (escTipo) escena(escTipo, hero);
    }

    /* Día de Muertos: pétalos de cempasúchil por la página y veladoras al pie del listado */
    if (P === 'muertos') {
      if (mov) {
        var capa = document.createElement('div'); capa.className = 'pp-petalos-pagina'; capa.setAttribute('aria-hidden', 'true');
        var hp = ''; for (var k = 0; k < (movilV ? 6 : 12); k++) hp += '<i style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (14 + Math.random() * 12).toFixed(1) + 's;--r:' + (-Math.random() * 26).toFixed(1) + 's;--s:' + (0.6 + Math.random() * 0.8).toFixed(2) + ';--v:' + ((Math.random() - 0.5) * 30).toFixed(0) + 'vw"></i>';
        capa.innerHTML = hp; document.body.appendChild(capa);
      }
      var lst = document.querySelector('.salas-listing');
      if (lst) {
        var vel = document.createElement('div'); vel.className = 'pp-veladoras'; vel.setAttribute('aria-hidden', 'true');
        var hv = ''; for (var v = 0; v < (movilV ? 9 : 18); v++) hv += '<i style="--h:' + (16 + (v * 37 % 5) * 5) + 'px;--r:' + (-(v * 0.37 % 1.3)).toFixed(2) + 's"><b></b></i>';
        vel.innerHTML = hv; lst.appendChild(vel); lst.classList.add('sp-con-veladoras');
      }
    } else {
      var part = (TM && TM.part) || EX.part;
      if (part && mov) particulas(part);
    }

    /* la cinta de las tarjetas y el pie se despiden con la frase de la fiesta */
    var met = document.querySelector('.salas-metrics-row');
    if (met) {
      var f = document.createElement('p'); f.className = 'sp-tempo-frase'; f.setAttribute('aria-hidden', 'true');
      f.innerHTML = '<span class="sp-tempo-frase__ico">' + svgIcono(T.icono, 'currentColor') + '</span>' + esc2(T.fin);
      met.appendChild(f);
    }

    /* el día de la fiesta: lluvia de papel picado (una vez por visita) */
    if (FIESTA) {
      var forzar = /[?&](fiesta=|temporada=fiesta)/.test(location.search);
      setTimeout(function () {
        if (!forzar && sesion('focine-fiesta-hoy-salas') === FIESTA.nombre) return;
        sesion('focine-fiesta-hoy-salas', FIESTA.nombre);
        aviso('¡Hoy es ' + FIESTA.nombre + (FIESTA.lugar ? ', en ' + FIESTA.lugar.replace(/ · /g, ', ') : '') + '!');
        if (nivel() < 2 || sinAdornos()) return;
        var lluvia = document.createElement('div');
        lluvia.className = 'pp-lluvia-picado'; lluvia.setAttribute('aria-hidden', 'true');
        var n = movilV ? 18 : 34, hh = '';
        for (var i2 = 0; i2 < n; i2++) hh += '<i class="pp-t' + (i2 % 3) + '" style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (2.6 + Math.random() * 2.2).toFixed(2) + 's;--r:' + (Math.random() * 0.9).toFixed(2) + 's;--g:' + ((Math.random() - 0.5) * 540).toFixed(0) + 'deg;--v:' + ((Math.random() - 0.5) * 18).toFixed(1) + 'vw"></i>';
        lluvia.innerHTML = hh; document.body.appendChild(lluvia);
        setTimeout(function () { lluvia.remove(); }, 5600);
      }, 900);
    }
  }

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

  /* escena dibujada al pie de la portada de la página (o colgando arriba) */
  function escena(tipo, hero) {
    var W = 1200, x, k;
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
        for (x = 30; x < W; x += 60) { k = (x / 60) % 3 | 0; o += '<g transform="translate(' + x + ' 99)"><path class="pp-t' + k + '" d="M0-16L16 0 0 16-16 0z"/><circle r="5" class="pp-t' + ((k + 1) % 3) + '"/></g>'; }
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

  /* la piñata de las posadas: se mece y, al pegarle, se rompe y suelta dulces */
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
    hero.appendChild(b);
    var rota = false;
    b.addEventListener('click', function () {
      if (rota) return; rota = true;
      b.classList.add('is-rota'); b.setAttribute('aria-label', 'La piñata está rota');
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

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();

/* ==========================================================================
   Llegar desde la portada a una sala concreta: salas.html#sala-N
   La página baja hasta la tarjeta de esa sala y la resalta un momento.
   ========================================================================== */
(function () {
  'use strict';
  function nivelMov() {
    var a = window.FocineAnimaciones && FocineAnimaciones.nivel ? FocineAnimaciones.nivel() : '';
    return !(a === 'nada' || a === 'pocas' || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches));
  }
  function ir() {
    var m = /^#sala-(\d+)$/.exec(location.hash || ''); if (!m) return;
    var id = m[1], intentos = 0;
    (function buscar() {
      var card = document.querySelector('#salas-container .sala-card[data-id="' + id + '"]');
      if (!card) { if (++intentos < 40) setTimeout(buscar, 100); return; }
      var mov = nivelMov();
      card.style.scrollMarginTop = ((document.querySelector('.site-header') || {}).offsetHeight || 70) + 24 + 'px';   /* que no quede bajo el menú de arriba */
      card.scrollIntoView({ block: 'start', behavior: mov ? 'smooth' : 'auto' });
      card.classList.remove('sp-destino'); void card.offsetWidth; card.classList.add('sp-destino');
      var btn = card.querySelector('a.btn-sala');
      setTimeout(function () { if (btn) btn.focus({ preventScroll: true }); }, mov ? 600 : 0);
      setTimeout(function () { card.classList.remove('sp-destino'); }, 4200);
    })();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(ir, 150); });
  else setTimeout(ir, 150);
  addEventListener('hashchange', ir);
})();

/* ==========================================================================
   Tu avance en cada sala (igual que en la portada): barra y porcentaje,
   sin números de obras. Lo guarda la sala 3D en este navegador.
   ========================================================================== */
(function () {
  'use strict';
  var cont = document.getElementById('salas-container'); if (!cont) return;
  function leer(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  function totalDe(s) {
    var t = 0; try { t = parseInt(localStorage.getItem('focine-total-sala-' + s.id), 10) || 0; } catch (e) { }
    if (t) return t;
    (s.elementos || []).forEach(function (e) { if (e && e.url) t++; });
    return t + (Array.isArray(s.maquetas) ? s.maquetas.length : 0);
  }
  function pc(s) {
    var v = leer('focine-vistas-sala-' + s.id), n = Array.isArray(v) ? v.length : 0, tot = totalDe(s);
    return n ? Math.max(1, Math.min(100, Math.round(n / Math.max(tot, n) * 100))) : 0;
  }
  var pend = 0;
  function pintar() {
    pend = 0;
    var d = datos(); if (!d || !Array.isArray(d.salas)) return;
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card[data-id]:not(.is-pronto)'), function (card) {
      var s = d.salas.filter(function (x) { return String(x.id) === card.getAttribute('data-id'); })[0];
      if (!s || !totalDe(s)) return;
      var body = card.querySelector('.sala-body'); if (!body) return;
      var v = pc(s), el = body.querySelector('.sp-tuavance');
      if (!el) {
        el = document.createElement('div'); el.className = 'sp-tuavance';
        el.innerHTML = '<span class="sp-tuavance__t"></span><span class="sp-tuavance__b" aria-hidden="true"><i></i></span><span class="sp-tuavance__pc"></span>';
        body.appendChild(el);
      }
      el.classList.toggle('es-completa', v >= 100);
      el.classList.toggle('es-cero', v === 0);
      el.style.setProperty('--pc', v);
      el.querySelector('.sp-tuavance__t').textContent = v >= 100 ? 'Sala completa' : v ? 'Tu avance' : 'Aún sin empezar';
      el.querySelector('.sp-tuavance__pc').textContent = v >= 100 ? '100%' : v + '%';
      el.setAttribute('aria-label', v >= 100 ? 'Recorriste esta sala completa' : 'Llevas el ' + v + '% de esta sala');
      el.setAttribute('role', 'img');
    });
  }
  function pedir() { if (!pend) pend = requestAnimationFrame(pintar); }
  new MutationObserver(pedir).observe(cont, { childList: true });
  pedir();
  addEventListener('pageshow', function (e) { if (e.persisted) pedir(); });
  addEventListener('storage', function (e) { if (e.key && e.key.indexOf('focine-vistas-sala-') === 0) pedir(); });
})();

/* ==========================================================================
   Lo que salas.html toma de la portada (dibujo compartido en valle-arte.js):
   · una escena del valle con el tren, debajo del encabezado, y el horizonte en el pie
   · el edificio de cada sala abierta en su tarjeta (de día en Antiguo, de noche en Digital),
     con la luz que sale por la puerta al pasar el mouse
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  function digital() { return html.getAttribute('data-mode') === 'digital'; }
  function alVer(el, fn) {
    if (!('IntersectionObserver' in window)) { fn(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { fn(e.isIntersecting); }); }, { rootMargin: '120px 0px' }).observe(el);
  }
  function escenas() {
    var A = window.FocineArte; if (!A) return;
    var filtros = document.querySelector('.filters-section') || document.querySelector('.salas-listing');   /* la tira del tren va antes del listado */
    if (filtros && !document.querySelector('.pp-silueta')) {
      var d = document.createElement('div');
      d.className = 'pp-silueta pp-silueta--via sp-silueta'; d.setAttribute('aria-hidden', 'true');
      d.innerHTML = A.tira('via');
      filtros.parentNode.insertBefore(d, filtros);
      alVer(d, function (v) { d.classList.toggle('is-anda', v); });
    }
    var pie = document.querySelector('.site-footer');
    if (pie && !pie.querySelector('.pp-horizonte')) {
      var h = document.createElement('div'); h.className = 'pp-horizonte'; h.setAttribute('aria-hidden', 'true');
      h.innerHTML = A.pie(); pie.insertBefore(h, pie.firstChild);
      alVer(h, function (v) { h.classList.toggle('is-anda', v); });
    }
  }
  /* [de día, de noche]. Las de noche (exterior-sala-N-noche.webp) todavía no existen: mientras estén
     en null se usa la de día oscurecida con CSS. Cuando las tengas, pon aquí su ruta. */
  var EDIFICIO = {
    1: ['assets/images/salas/exterior-sala-1.webp', 'assets/images/salas/exterior-sala-1-noche.webp'],
    2: ['assets/images/salas/exterior-sala-2.webp', 'assets/images/salas/exterior-sala-2-noche.webp'],
    3: ['assets/images/salas/exterior-sala-3.webp', 'assets/images/salas/exterior-sala-3-noche.webp']
  };
  var cont = document.getElementById('salas-container');
  var SIN_NOCHE = {};   /* imágenes de noche que no existen (se recuerdan para no pedirlas otra vez) */
  function edificios() {
    if (!cont) return;
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card[data-id]:not(.is-pronto)'), function (card) {
      var idS = card.getAttribute('data-id');
      /* una sala que se abra después usa assets/images/salas/exterior-sala-N.webp (y -noche) si existen; si no, su portada normal */
      var u = EDIFICIO[idS] || ['assets/images/salas/exterior-sala-' + idS + '.webp', 'assets/images/salas/exterior-sala-' + idS + '-noche.webp'], cover = card.querySelector('.sala-cover');
      if (!u || !cover) return;
      /* si la sala trae su propia foto de portada y carga, se respeta; si no existe, se pone el edificio */
      var foto = cover.querySelector('img:not(.sp-edificio)');
      if (foto) {
        if (foto.complete && foto.naturalWidth) return;
        if (!foto.__spEspera) { foto.__spEspera = true; foto.addEventListener('error', function () { setTimeout(pedir, 0); }); foto.addEventListener('load', function () { var e = cover.querySelector('.sp-edificio'); if (e) { e.remove(); var l = cover.querySelector('.sp-puerta'); if (l) l.remove(); cover.classList.remove('sp-con-edificio'); } }); }
        if (!foto.complete) return;
      }
      var im = cover.querySelector('.sp-edificio');
      if (!im) {
        im = document.createElement('img'); im.className = 'sp-edificio'; im.alt = ''; im.decoding = 'async'; im.loading = 'lazy';
        im.onerror = function () {
          /* si no existe la versión de noche, se usa la de día y el CSS la oscurece (clase sp-noche-css) */
          var actual = im.getAttribute('src') || '';
          if (/-noche\.webp$/.test(actual)) { SIN_NOCHE[actual] = 1; pedir(); return; }
          im.remove(); cover.classList.remove('sp-con-edificio');
        };
        var luz = document.createElement('span'); luz.className = 'sp-puerta'; luz.setAttribute('aria-hidden', 'true');
        cover.appendChild(im); cover.appendChild(luz); cover.classList.add('sp-con-edificio');
      }
      /* la sala grande (la primera) va siempre de noche: es la «función» de la página */
      var funcion = cont.classList.contains('sp-destacada') && !cont.classList.contains('list-view') && card === cont.firstElementChild;   /* ya no hay sala destacada: todas iguales */
      var noche = digital() || funcion, src = u[noche ? 1 : 0];
      if (noche && (!src || SIN_NOCHE[src])) src = u[0];
      im.classList.toggle('sp-noche-css', noche && src === u[0]);
      if (im.getAttribute('src') !== src) im.setAttribute('src', src);
    });
  }
  var pend = 0; function pedir() { if (!pend) pend = requestAnimationFrame(function () { pend = 0; edificios(); }); }
  if (cont) new MutationObserver(pedir).observe(cont, { childList: true, attributes: true, attributeFilter: ['class'] });
  new MutationObserver(pedir).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
  function iniciar() { escenas(); edificios(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();

/* ==========================================================================
   PULIDO DE LA PÁGINA DE SALAS (noviembre 2026)
   4 la tarjeta grande con datos de la sala · 5 un dibujo para cada sala en preparación
   6 «continúa donde te quedaste» · 8 sugerencias al buscar · 9 la época como línea del tiempo
   10 despedida con los tres edificios · 11 las tarjetas se reacomodan suave al filtrar
   12 un mensaje con dibujo y sugerencias cuando no hay resultados
   (7 está en salas.js; 13 es solo estilo, en salas-pro.css)
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  var cont = document.getElementById('salas-container'); if (!cont) return;
  function quieto() {
    var a = window.FocineAnimaciones && FocineAnimaciones.nivel ? FocineAnimaciones.nivel() : '';
    return a === 'nada' || a === 'pocas' || html.classList.contains('fx-baja') || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
  function norm(t) { return String(t || '').replace(/\s+/g, ' ').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function salaDe(id) { var d = datos(); return d && d.salas ? d.salas.filter(function (s) { return String(s.id) === String(id); })[0] : null; }
  var EDIF = { 1: 'assets/images/salas/exterior-sala-1', 2: 'assets/images/salas/exterior-sala-2', 3: 'assets/images/salas/exterior-sala-3' };
  /* (las versiones -noche todavía no existen: se usa siempre la de día) */
  function edif(id) { return EDIF[id] ? EDIF[id] + '.webp' : ''; }

  /* ---------- 4. la tarjeta grande: periodo, qué material tiene y unas fotos (sin cifras) ---------- */
  var ICO = {
    foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M21 16l-5-4-4 3-3-2-6 5"/></svg>',
    video: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 10l4-2.5v9L17 14"/></svg>',
    persona: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/></svg>',
    cubo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/></svg>'
  };
  /* (ahora va en TODAS las salas abiertas, no solo en la primera, para que se vean parejas) */
  function destacada() {
    if (cont.classList.contains('list-view')) return;
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card:not(.is-pronto)'), fichaDe);
  }
  function fichaDe(card) {
    if (!card || card.querySelector('.sp-ficha')) return;
    var s = salaDe(card.getAttribute('data-id')); if (!s) return;
    var els = s.elementos || [], tipos = [];
    if (els.some(function (e) { return e.tipo === 'imagen'; })) tipos.push(['foto', 'Fotografías']);
    if (els.some(function (e) { return e.tipo === 'video'; })) tipos.push(['video', 'Videos']);
    if (els.some(function (e) { return e.tipo === 'personaje'; })) tipos.push(['persona', 'Personajes']);
    if (Array.isArray(s.maquetas) && s.maquetas.length) tipos.push(['cubo', 'Maquetas 3D']);
    /* (las fotos tipo polaroid de la tarjeta se quitaron; quedan solo los tipos de material) */
    var f = document.createElement('div'); f.className = 'sp-ficha';
    f.innerHTML = '<ul class="sp-ficha__tipos" aria-label="Lo que encontrarás">' + tipos.map(function (t) { return '<li>' + ICO[t[0]] + esc(t[1]) + '</li>'; }).join('') + '</ul>';
    var body = card.querySelector('.sala-body'); if (body) body.appendChild(f);
  }

  /* ---------- 5. salas en preparación: un dibujo para cada una (en tono apagado) ---------- */
  var DIB = {
    camara: '<rect x="18" y="30" width="56" height="34" rx="4"/><circle cx="30" cy="20" r="10"/><circle cx="54" cy="18" r="12"/><circle cx="30" cy="20" r="3"/><circle cx="54" cy="18" r="4"/><path d="M74 40l18-9v32l-18-9z"/><path d="M30 64l-8 22M46 64v22M62 64l8 22"/><rect x="26" y="40" width="14" height="10" rx="2"/>',
    arbol: '<path d="M4 84Q30 50 58 70T112 62V90H4z"/><path d="M70 84V52"/><circle cx="70" cy="40" r="16"/><circle cx="58" cy="48" r="10"/><circle cx="82" cy="48" r="10"/><circle cx="28" cy="22" r="9"/><path d="M28 6v5M28 33v5M12 22h5M39 22h5M17 11l3 3M36 30l3 3M39 11l-3 3M20 30l-3 3"/>',
    manos: '<path d="M22 70c-6-6-8-14-6-22l4-14c1-4 7-3 6 1l-3 12M26 47l5-22c1-4 7-3 6 1l-4 20M37 44l3-24c1-4 7-3 6 1l-2 24M46 45l2-18c1-4 7-3 6 1l-2 22c4-4 9-8 13-5 2 2 1 5-1 7L52 72c-6 6-20 6-30-2z"/><path d="M62 66c8-2 16 2 22 8M70 58c9-3 18 0 26 6"/><circle cx="92" cy="30" r="6"/><path d="M92 38v14l10 10M84 46h16"/>',
    bandera: '<path d="M24 14v76"/><path d="M24 16c12-6 24 6 36 0s24-6 36 0v40c-12-6-24 6-36 0s-24-6-36 0z"/><path d="M24 23c12-6 24 6 36 0s24-6 36 0M24 30c12-6 24 6 36 0s24-6 36 0M24 37c12-6 24 6 36 0s24-6 36 0M24 44c12-6 24 6 36 0s24-6 36 0M24 51c12-6 24 6 36 0s24-6 36 0"/>',
    rollo: '<circle cx="50" cy="48" r="32"/><circle cx="50" cy="48" r="6"/><circle cx="50" cy="28" r="7"/><circle cx="67" cy="40" r="7"/><circle cx="61" cy="62" r="7"/><circle cx="39" cy="62" r="7"/><circle cx="33" cy="40" r="7"/>'
  };
  function dibujoDe(s) {
    var t = norm((s.nombre || '') + ' ' + (s.descripcion || ''));
    if (/lgbt/.test(t)) return 'bandera';
    if (/discapacidad/.test(t)) return 'manos';
    if (/ecolog|paisaje|ambiental/.test(t)) return 'arbol';
    if (/tecnolog|audiovisual|camara|cine/.test(t)) return 'camara';
    return 'rollo';
  }
  function preparacion() {
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card.is-pronto .sala-cover'), function (cv) {
      if (cv.querySelector('.sp-dibujo')) return;
      var s = salaDe(cv.closest('.sala-card').getAttribute('data-id')); if (!s) return;
      var d = document.createElement('span'); d.className = 'sp-dibujo sp-dibujo--' + dibujoDe(s); d.setAttribute('aria-hidden', 'true');
      d.innerHTML = '<svg viewBox="0 0 116 96">' + DIB[dibujoDe(s)] + '</svg>';
      cv.appendChild(d);
    });
  }

  /* ---------- 6. continúa donde te quedaste ---------- */
  function continuar() {
    var A = window.FocineAvance; if (!A) return;
    var salas = A.salas(); if (!salas.length) return;
    var caja = document.querySelector('.sp-sigue');
    var reciente = salas.filter(function (x) { return x.entro; }).sort(function (a, b) { return b.t - a.t; })[0];
    var meta = null, tipo = '';
    if (!reciente) { meta = salas[0]; tipo = 'nueva'; }
    else if (reciente.pc < 100) { meta = reciente; tipo = 'seguir'; }
    else { meta = salas.filter(function (x) { return x.pc < 100; })[0] || null; tipo = meta ? 'falta' : ''; }
    /* si es la primera visita, la tarjeta grande de la sala ya invita a entrar: no se repite el aviso */
    if (tipo === 'nueva') meta = null;
    if (!meta) { if (caja) caja.remove(); return; }
    if (!caja) {
      caja = document.createElement('div'); caja.className = 'sp-sigue';
      /* va dentro de la taquilla, debajo del buscador: así no queda sola en la página */
      var taq = document.querySelector('.sp-taquilla .salas-hero-grid > div:first-child');
      if (taq) { caja.classList.add('sp-sigue--taquilla'); taq.appendChild(caja); }
      else { var fila = document.querySelector('.salas-listing .salas-metrics-row'); (fila || cont).parentNode.insertBefore(caja, fila || cont); }
    }
    var R = ROM[meta.n - 1] || meta.n, nombre = String(meta.s.nombre || '').replace(/\.$/, '');
    var titulo = tipo === 'nueva' ? 'Empieza por la Sala ' + R : tipo === 'seguir' ? 'Continúa en la Sala ' + R : 'Te falta la Sala ' + R;
    var src = edif(meta.n);
    caja.innerHTML = (src ? '<img class="sp-sigue__edif" src="' + src + '" alt="" loading="lazy" decoding="async" onerror="this.remove()">' : '') +
      '<div class="sp-sigue__txt"><b>' + esc(titulo) + '</b><span>' + esc(nombre) + '</span>' +
      (tipo !== 'nueva' ? '<span class="sp-sigue__av"><span class="sp-sigue__b" aria-hidden="true"><i style="--pc:' + meta.pc + '"></i></span>' + meta.pc + '%</span>' : '') + '</div>' +
      '<a class="cta-btn sp-sigue__ir" href="sala-3d.html?sala=' + meta.n + '">' + (tipo === 'seguir' ? 'Seguir en la Sala ' : 'Entrar a la Sala ') + R + ' <span aria-hidden="true">→</span></a>';
    caja.querySelector('a').addEventListener('click', function () { try { if (tipo === 'seguir') sessionStorage.setItem('focine-continuar', '1'); } catch (e) { } });
  }

  /* ---------- 8. sugerencias al buscar: obras, personas y años, con su sala ---------- */
  function sugerencias() {
    var inp = document.getElementById('searchSalas'), d = datos(); if (!inp || !d || inp.__spSug) return;
    inp.__spSug = true;
    var idx = [];
    d.salas.forEach(function (s) {
      idx.push({ t: String(s.nombre || '').replace(/\.$/, ''), k: 'Sala', sala: s.id, n: norm(s.nombre) });
      (s.elementos || []).forEach(function (e) {
        var t = String(e.titulo || e.nombre || '').trim(); if (!t) return;
        idx.push({ t: t, k: e.tipo === 'personaje' ? 'Persona' : e.tipo === 'video' ? 'Video' : 'Foto', a: e.anio ? String(e.anio).match(/1[89]\d\d|20\d\d/) : null, sala: s.id, n: norm(t + ' ' + (e.anio || '') + ' ' + (e.nombre || '')) });
      });
    });
    var lista = document.createElement('ul'); lista.className = 'sp-sug'; lista.id = 'spSug'; lista.setAttribute('role', 'listbox'); lista.hidden = true;
    /* la lista va en el body y se coloca junto al buscador: así no la recorta el encabezado */
    document.body.appendChild(lista);
    var barra = inp.closest('.search-bar') || inp.parentNode;
    function colocar() { if (lista.hidden) return; var r = barra.getBoundingClientRect(); lista.style.left = r.left + 'px'; lista.style.top = (r.bottom + 8) + 'px'; lista.style.width = r.width + 'px'; }
    addEventListener('scroll', colocar, { passive: true }); addEventListener('resize', colocar);
    inp.setAttribute('aria-controls', 'spSug'); inp.setAttribute('aria-autocomplete', 'list'); inp.setAttribute('aria-expanded', 'false');
    var act = -1, items = [];
    function cerrar() { lista.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); act = -1; }
    function marcar(k) { act = k; Array.prototype.forEach.call(lista.children, function (li, i) { li.classList.toggle('is-act', i === k); li.setAttribute('aria-selected', String(i === k)); }); if (k >= 0) inp.setAttribute('aria-activedescendant', 'spSug' + k); }
    function elegir(it) {
      cerrar();
      if (it.k !== 'Sala') { inp.value = it.t; inp.dispatchEvent(new Event('input')); }
      setTimeout(function () { location.hash = ''; location.hash = 'sala-' + it.sala; }, 220);
    }
    inp.addEventListener('input', function () {
      var q = norm(inp.value); if (q.length < 2) { cerrar(); return; }
      items = idx.filter(function (x) { return x.n.indexOf(q) >= 0; }).slice(0, 6);
      if (!items.length) { cerrar(); return; }
      lista.innerHTML = items.map(function (it, i) {
        return '<li id="spSug' + i + '" role="option" aria-selected="false"><span class="sp-sug__k">' + esc(it.k) + '</span><span class="sp-sug__t">' + esc(it.t) + (it.a ? ' <small>' + esc(it.a[0]) + '</small>' : '') + '</span><span class="sp-sug__s">Sala ' + (ROM[it.sala - 1] || it.sala) + '</span></li>';
      }).join('');
      lista.hidden = false; colocar(); inp.setAttribute('aria-expanded', 'true'); act = -1;
    });
    inp.addEventListener('keydown', function (e) {
      if (lista.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); marcar(Math.min(items.length - 1, act + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(Math.max(0, act - 1)); }
      else if (e.key === 'Enter' && act >= 0) { e.preventDefault(); elegir(items[act]); }
      else if (e.key === 'Escape') { cerrar(); }
    });
    lista.addEventListener('mousedown', function (e) { var li = e.target.closest('li'); if (!li) return; e.preventDefault(); elegir(items[Array.prototype.indexOf.call(lista.children, li)]); });
    inp.addEventListener('blur', function () { setTimeout(cerrar, 150); });
  }

  /* ---------- 9. la época como una línea del tiempo de 1905 a 1990 ---------- */
  function lineaEpoca() {
    var box = document.getElementById('timelineFilters'); if (!box || box.querySelector('.sp-linea')) return;
    var bs = Array.prototype.filter.call(box.querySelectorAll('.timeline-btn'), function (b) { return /^\d{4}-\d{4}$/.test(b.getAttribute('data-epoca') || ''); });
    if (!bs.length) return;
    var linea = document.createElement('div'); linea.className = 'sp-linea';
    bs[0].parentNode.insertBefore(linea, bs[0]);
    bs.forEach(function (b) {
      var r = b.getAttribute('data-epoca').split('-').map(Number);
      b.style.setProperty('--ancho', String(r[1] - r[0] + 1));
      b.innerHTML = '<span class="sp-linea__anios">' + r[0] + ' – ' + r[1] + '</span>';
      linea.appendChild(b);
    });
    /* (las marcas sueltas 1905 · 1930 · 1955 · 1990 bajo la línea se quitaron: los botones ya dicen los años) */
  }

  /* ---------- 10. despedida: ¿a qué sala entras primero? (en lugar del cartel «Fin») ---------- */
  /* (la despedida «¿A qué sala entras primero?» ya no se muestra: repetía las salas de arriba. Se dejó la función por si se quiere volver a usar: basta con llamar adios() en iniciar) */
  function adios() {
    var d = datos(); if (!d || document.querySelector('.sp-adios')) return;
    var abiertas = d.salas.filter(function (s) { return (s.elementos || []).length; });
    if (!abiertas.length) return;
    var a = document.createElement('section'); a.className = 'sp-adios'; a.setAttribute('aria-labelledby', 'spAdiosT');
    a.innerHTML = '<div class="wrap"><p class="sp-adios__eti">Antes de irte</p><h2 id="spAdiosT">¿A qué sala entras primero?</h2><ul class="sp-adios__salas">' +
      abiertas.map(function (s) {
        var src = edif(s.id);
        return '<li><a href="sala-3d.html?sala=' + s.id + '" class="sp-adios__sala">' + (src ? '<img src="' + src + '" alt="" loading="lazy" decoding="async" data-sala="' + s.id + '" onerror="this.remove()">' : '') +
          '<span class="sp-adios__n">Sala ' + (ROM[s.id - 1] || s.id) + '</span><span class="sp-adios__t">' + esc(String(s.nombre || '').replace(/\.$/, '')) + '</span></a></li>';
      }).join('') + '</ul></div>';
    var pie = document.querySelector('.site-footer');
    if (pie) pie.parentNode.insertBefore(a, pie);
  }

  /* ---------- 11. al filtrar, las tarjetas se reacomodan suave (técnica FLIP) ---------- */
  var antes = null;
  function tomar() { antes = {}; Array.prototype.forEach.call(cont.querySelectorAll('.sala-card[data-id]'), function (c) { antes[c.getAttribute('data-id')] = c.getBoundingClientRect(); }); }
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#categoryFilters, #timelineFilters, #favsToggleBtn, #resetFilters, #gridViewBtn, #listViewBtn, .fav-card-btn')) tomar(); }, true);
  document.addEventListener('input', function (e) { if (e.target && e.target.id === 'searchSalas') tomar(); }, true);
  function acomodar() {
    if (!antes || quieto()) { antes = null; return; }
    var prev = antes; antes = null;
    Array.prototype.forEach.call(cont.querySelectorAll('.sala-card[data-id]'), function (c) {
      var r0 = prev[c.getAttribute('data-id')], r1 = c.getBoundingClientRect();
      c.style.animation = 'none';
      if (r0) {
        var dx = r0.left - r1.left, dy = r0.top - r1.top, sx = r0.width / r1.width, sy = r0.height / r1.height;
        if (Math.abs(dx) < 1 && Math.abs(dy) < 1 && Math.abs(sx - 1) < 0.01) return;
        c.style.transformOrigin = '0 0'; c.style.transition = 'none';
        c.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + sx + ',' + sy + ')';
        requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transition = 'transform .5s cubic-bezier(.2,.7,.2,1)'; c.style.transform = ''; }); });
      } else {
        c.style.opacity = '0'; c.style.transform = 'scale(.94)';
        requestAnimationFrame(function () { requestAnimationFrame(function () { c.style.transition = 'opacity .4s ease, transform .5s cubic-bezier(.2,.7,.2,1)'; c.style.opacity = ''; c.style.transform = ''; }); });
      }
      setTimeout(function () { c.style.transition = ''; c.style.transformOrigin = ''; }, 650);
    });
  }

  /* ---------- 12. sin resultados: dibujo y sugerencias de qué buscar ---------- */
  function sinResultados() {
    var nr = document.getElementById('noResults'), d = datos(); if (!nr || nr.querySelector('.sp-nada') || !d) return;
    var ideas = [];
    d.salas.forEach(function (s) { (s.elementos || []).forEach(function (e) { var y = String(e.anio || '').match(/19\d\d/); if (y && ideas.indexOf(y[0]) < 0 && ideas.length < 2) ideas.push(y[0]); }); });
    ['Tecámac', 'Temascalapa', 'maestro', 'fiesta', 'escuela'].forEach(function (w) { var n = norm(w); if (ideas.length < 6 && d.salas.some(function (s) { return norm(JSON.stringify(s.elementos || [])).indexOf(n) >= 0; })) ideas.push(w); });
    var dib = document.createElement('div'); dib.className = 'sp-nada';
    if (!ideas.length) return;
    dib.innerHTML = (ideas.length ? '<p class="sp-nada__t">Prueba con:</p><div class="sp-nada__ideas">' + ideas.map(function (w) { return '<button type="button" data-q="' + esc(w) + '">' + esc(w) + '</button>'; }).join('') + '</div>' : '');
    nr.appendChild(dib);     /* (la página ya trae su dibujo; aquí van las ideas, después del mensaje) */
    dib.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-q]'); if (!b) return;
      var reset = document.getElementById('resetFilters'); if (reset && !reset.hidden) reset.click();
      var inp = document.getElementById('searchSalas'); if (inp) { inp.value = b.getAttribute('data-q'); inp.dispatchEvent(new Event('input')); inp.focus(); }
    });
  }

  function alPintar() { acomodar(); destacada(); preparacion(); }
  document.addEventListener('focine-salas-pintadas', alPintar);
  new MutationObserver(function () { destacada(); preparacion(); }).observe(cont, { childList: true });
  new MutationObserver(function () {
    Array.prototype.forEach.call(document.querySelectorAll('.sp-adios img[data-sala], .sp-sigue__edif'), function (im) {
      var id = im.getAttribute('data-sala') || (im.getAttribute('src').match(/sala-(\d)/) || [])[1]; if (id) im.src = edif(id);
    });
  }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
  function iniciar() { destacada(); preparacion(); continuar(); sugerencias(); lineaEpoca(); sinResultados(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(iniciar, 0); }); else iniciar();
  addEventListener('pageshow', function (e) { if (e.persisted) continuar(); });
})();