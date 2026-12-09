/* ============================================================
   portada-pro.js — Archivo FOCINE
   Movimiento y detalles de la portada (va con portada-pro.css).
   No cambia ningún texto: solo agrega efectos sobre lo que ya hay.
   Respeta "reducir movimiento" del equipo y el nivel de
   Animaciones del menú de accesibilidad (Medias / Pocas / Nada).
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
  var punteroFino = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- 0. ENFOQUE: la portada se centra en estos municipios ----------
     Los demás no se borran: se ocultan en Fiestas y Territorios, y en el mapa quedan
     en blanco y sin tocar. Para volver a mostrar los ocho, deja la lista vacía: [] */
  var ENFOQUE = ['tecamac', 'temascalapa'];
  var NOMBRE_ENF = { tecamac: 'Tecámac', temascalapa: 'Temascalapa', teotihuacan: 'Teotihuacán', sanmartin: 'San Martín de las Pirámides', acolman: 'Acolman', otumba: 'Otumba', axapusco: 'Axapusco', nopaltepec: 'Nopaltepec' };
  window.FocineEnfoque = ENFOQUE.length ? ENFOQUE.slice() : null;
  function fueraDeEnfoque(id) { return !!window.FocineEnfoque && window.FocineEnfoque.indexOf(id) < 0; }
  if (ENFOQUE.length) (function enfoque() {
    html.classList.add('pp-enfoque');
    var lis = Array.prototype.slice.call(document.querySelectorAll('.fiesta'));
    lis.forEach(function (li) {
      var muns = (li.getAttribute('data-mun') || '').split(/\s+/);
      if (!li.getAttribute('data-mun')) return;          /* celebraciones de toda la región: siempre se ven */
      if (muns.some(function (m) { return ENFOQUE.indexOf(m) > -1; })) return;
      li.classList.add('pp-oculta'); li.hidden = true; li.classList.remove('is-next');
      var b = li.querySelector('.fiesta-next'); if (b) b.parentNode.removeChild(b);
    });
    /* la próxima fiesta se vuelve a elegir entre las que quedan */
    if (!document.querySelector('.fiesta.is-next')) {
      var mejor = null;
      lis.forEach(function (li) { if (!li.classList.contains('pp-oculta') && typeof li._faltan === 'number' && (!mejor || li._faltan < mejor._faltan)) mejor = li; });
      if (mejor) {
        mejor.classList.add('is-next');
        var badge = document.createElement('span'); badge.className = 'fiesta-next';
        badge.textContent = mejor._faltan <= 0 ? '¡Se celebra ahora!' : mejor._faltan === 1 ? 'Próxima · mañana' : 'Próxima · faltan ' + mejor._faltan + ' días';
        var body = mejor.querySelector('.fiesta-body'); if (body) body.insertBefore(badge, body.firstChild);
      }
    }
    var nombres = ENFOQUE.map(function (m) { return NOMBRE_ENF[m] || m; });
    var p = document.querySelector('#fiestas .section-head p');
    if (p) p.textContent = p.textContent.replace('en los ocho municipios del valle', 'en ' + (nombres.length > 1 ? nombres.slice(0, -1).join(', ') + ' y ' + nombres[nombres.length - 1] : nombres[0]));
    /* el pie de la maqueta habla solo de los municipios del enfoque */
    var cap = document.querySelector('.hero-panel-caption');
    if (cap) {
      var pl = cap.querySelector('.place-list'), cp = cap.querySelector('p');
      if (pl) pl.textContent = nombres.join(' · ');
      var PUEBLOS = { tecamac: 12 },   /* el proyecto trabaja con 12 pueblos originarios en total */ tot = ENFOQUE.reduce(function (s, m) { return s + (PUEBLOS[m] || 0); }, 0);
      if (cp && tot) cp.textContent = (nombres.length === 2 ? 'Dos municipios, ' : nombres.length + ' municipios, ') + tot + ' pueblos originarios y un archivo compartido.';
    }
  })();

  /* ¿se puede animar? (nivel 0 = nada, 1 = pocas, 2 = medias, 3 = todo) */
  function nivel() {
    if (html.classList.contains('a11y-anim-nada')) return 0;
    if (html.classList.contains('a11y-anim-pocas')) return 1;
    if (html.classList.contains('a11y-anim-media')) return 2;
    if (reduce && reduce.matches) return 1;
    return 3;
  }

  /* ---------- 1. barra de avance y encabezado compacto ---------- */
  var barra = document.createElement('div');
  barra.className = 'pp-avance';
  barra.setAttribute('aria-hidden', 'true');
  document.body.appendChild(barra);
  var pendiente = false;
  function alBajar() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(function () {
      pendiente = false;
      var max = (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight;
      var y = (window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : (window.scrollY || 0));   /* dic. 2026: posición guardada (fluidez.js), sin forzar a recalcular la página */
      barra.style.setProperty('--pp-avance', max > 0 ? Math.min(1, y / max).toFixed(4) : 0);
      if (html.classList.contains('pp-bajando') !== (y > 40)) html.classList.toggle('pp-bajando', y > 40);
    });
  }
  window.addEventListener('scroll', alBajar, { passive: true });
  window.addEventListener('resize', alBajar);
  alBajar();

  /* ---------- 2. menú: marca la sección en la que estás ---------- */
  var enlaces = Array.prototype.slice.call(document.querySelectorAll('.main-nav a[href^="#"]'));
  if ('IntersectionObserver' in window && enlaces.length) {
    var porId = {};
    enlaces.forEach(function (a) { porId[a.getAttribute('href').slice(1)] = a; });
    var visibles = {};
    var io = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (e) { visibles[e.target.__ppSec || e.target.id] = e.isIntersecting ? e.intersectionRatio : 0; });
      var mejor = null, r = 0;
      Object.keys(visibles).forEach(function (id) { if (visibles[id] > r) { r = visibles[id]; mejor = id; } });
      enlaces.forEach(function (a) {
        var si = a === porId[mejor];
        a.classList.toggle('is-actual', si);
        if (si) a.setAttribute('aria-current', 'location'); else a.removeAttribute('aria-current');
      });
    }, { threshold: [0, 0.2, 0.4, 0.6], rootMargin: '-80px 0px -35% 0px' });
    Object.keys(porId).forEach(function (id) {
      var el = id === 'inicio' ? document.querySelector('.hero') : document.getElementById(id);
      if (el) { el.__ppSec = id; io.observe(el); }      /* sin repetir el id "inicio" (ya lo tiene <main>) */
    });
  }

  /* ---------- 3. título de la portada: palabra por palabra ---------- */
  var h1 = document.querySelector('.hero h1');
  if (h1 && nivel() >= 2) {
    var n = 0;
    (function partir(nodo) {
      Array.prototype.slice.call(nodo.childNodes).forEach(function (hijo) {
        if (hijo.nodeType === 3) {
          var frag = document.createDocumentFragment();
          hijo.nodeValue.split(/(\s+)/).forEach(function (pedazo) {
            if (!pedazo) return;
            if (/^\s+$/.test(pedazo)) { frag.appendChild(document.createTextNode(pedazo)); return; }
            var s = document.createElement('span');
            s.className = 'pp-palabra';
            s.style.setProperty('--i', n++);
            s.textContent = pedazo;
            frag.appendChild(s);
          });
          hijo.parentNode.replaceChild(frag, hijo);
        } else if (hijo.nodeType === 1) partir(hijo);
      });
    })(h1);
    /* la coma que va pegada a una palabra (p. ej. "memoria,") no se queda sola en otra línea */
    Array.prototype.forEach.call(h1.querySelectorAll('.pp-palabra'), function (w) {
      if (!/^[,.;:!?»)]+$/.test(w.textContent)) return;
      var antes = w.previousSibling;
      if (!antes || antes.nodeType !== 1) return;
      var junto = document.createElement('span');
      junto.style.whiteSpace = 'nowrap';
      h1.insertBefore(junto, antes);
      junto.appendChild(antes); junto.appendChild(w);
    });
  }

  /* ---------- 4. portada: luz de proyector y panel con visor ---------- */
  var hero = document.querySelector('.hero');
  var panel = document.querySelector('.hero-panel');
  if (panel) {
    var visor = document.createElement('div');
    visor.className = 'pp-visor';
    visor.setAttribute('aria-hidden', 'true');
    visor.innerHTML = '<i></i><i></i><i></i><i></i><b>REC</b>';
    panel.appendChild(visor);
  }
  if (hero && punteroFino) {
    var rafH = 0, ex = 0, ey = 0;
    hero.addEventListener('pointermove', function (e) {
      ex = e.clientX; ey = e.clientY;
      if (rafH || nivel() < 3) return;
      rafH = requestAnimationFrame(function () {
        rafH = 0;
        var r = hero.getBoundingClientRect();
        hero.style.setProperty('--pp-x', (ex - r.left) + 'px');
        hero.style.setProperty('--pp-y', (ey - r.top) + 'px');
        hero.style.setProperty('--pp-luz', 1);
        if (panel) {
          var p = panel.getBoundingClientRect();
          var dx = (ex - (p.left + p.width / 2)) / p.width, dy = (ey - (p.top + p.height / 2)) / p.height;
          var cerca = Math.abs(dx) < 1.2 && Math.abs(dy) < 1.2;
          panel.style.setProperty('--pp-ry', cerca ? (dx * 7).toFixed(2) + 'deg' : '0deg');
          panel.style.setProperty('--pp-rx', cerca ? (-dy * 6).toFixed(2) + 'deg' : '0deg');
        }
      });
    });
    hero.addEventListener('pointerleave', function () {
      hero.style.setProperty('--pp-luz', 0);
      if (panel) { panel.style.setProperty('--pp-rx', '0deg'); panel.style.setProperty('--pp-ry', '0deg'); }
    });
  }

  /* ---------- 5. cinta con el nombre del museo (corre sin parar bajo la portada) ---------- */
  if (hero) {
    var NOMBRE = 'Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán';
    var lugares = [NOMBRE, NOMBRE, NOMBRE];
    var cinta = document.createElement('div');
    cinta.className = 'pp-cinta';
    cinta.setAttribute('role', 'img');
    cinta.setAttribute('aria-label', NOMBRE);
    var grupo = function () {
      return '<div class="pp-cinta__grupo" aria-hidden="true">' + lugares.map(function (l) {
        return '<span>' + l + '</span><i></i>';
      }).join('') + '</div>';
    };
    cinta.innerHTML = '<div class="pp-cinta__pista">' + grupo() + grupo() + '</div>';
    hero.parentNode.insertBefore(cinta, hero.nextSibling);
  }

  /* ---------- 6. tarjetas: la luz sigue al puntero ---------- */
  if (punteroFino) {
    var SEL = '.territory, .timeline-card, .fiesta, .sala-card';
    var rafT = 0, tx = 0, ty = 0, tarjeta = null;
    document.addEventListener('pointermove', function (e) {
      var t = e.target.closest && e.target.closest(SEL);
      if (!t) return;
      tarjeta = t; tx = e.clientX; ty = e.clientY;
      if (rafT || nivel() < 2) return;
      rafT = requestAnimationFrame(function () {
        rafT = 0;
        var r = tarjeta.getBoundingClientRect();
        tarjeta.style.setProperty('--pp-mx', (tx - r.left) + 'px');
        tarjeta.style.setProperty('--pp-my', (ty - r.top) + 'px');
      });
    }, { passive: true });
  }

  /* ---------- 7. línea del tiempo: flechas y arrastre con el mouse ---------- */
  var scroller = document.getElementById('timelineScroller');
  if (scroller) {
    var nav = document.createElement('div');
    nav.className = 'pp-tiempo-nav';
    nav.innerHTML =
      '<button type="button" data-d="-1" aria-label="Ver la década anterior"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg></button>' +
      '<button type="button" data-d="1" aria-label="Ver la década siguiente"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 18l6-6-6-6"/></svg></button>';
    var rail = scroller.parentNode.querySelector('.timeline-rail');
    scroller.parentNode.insertBefore(nav, rail || scroller);
    var paso = function () {
      var c = scroller.querySelector('.timeline-card');
      return c ? c.getBoundingClientRect().width + 20 : 320;
    };
    nav.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      scroller.scrollBy({ left: paso() * +b.getAttribute('data-d'), behavior: nivel() >= 2 ? 'smooth' : 'auto' });
    });
    var estado = function () {
      var max = scroller.scrollWidth - scroller.clientWidth;
      nav.querySelector('[data-d="-1"]').disabled = scroller.scrollLeft <= 4;
      nav.querySelector('[data-d="1"]').disabled = scroller.scrollLeft >= max - 4;
    };
    scroller.addEventListener('scroll', estado, { passive: true });
    window.addEventListener('resize', estado);
    estado();

    if (punteroFino) {
      var arrastre = null, inercia = 0;
      scroller.addEventListener('pointerdown', function (e) {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        cancelAnimationFrame(inercia);
        arrastre = { x: e.clientX, izq: scroller.scrollLeft, movio: false, vx: 0, ux: e.clientX, ut: performance.now() };
      });
      window.addEventListener('pointermove', function (e) {
        if (!arrastre) return;
        var dx = e.clientX - arrastre.x, ahora = performance.now();
        if (!arrastre.movio && Math.abs(dx) > 5) { arrastre.movio = true; scroller.classList.add('is-arrastrando'); }
        if (arrastre.movio) scroller.scrollLeft = arrastre.izq - dx;
        if (ahora > arrastre.ut) { arrastre.vx = 0.7 * arrastre.vx + 0.3 * (e.clientX - arrastre.ux) / (ahora - arrastre.ut); arrastre.ux = e.clientX; arrastre.ut = ahora; }
      });
      window.addEventListener('pointerup', function () {
        if (!arrastre) return;
        var movio = arrastre.movio, v = -arrastre.vx * 16;
        arrastre = null;
        scroller.classList.remove('is-arrastrando');
        /* inercia: el carrete sigue girando un poco y se frena solo (no con "menos movimiento") */
        if (movio && Math.abs(v) > 1.5 && nivel() >= 2) {
          (function girar() { scroller.scrollLeft += v; v *= 0.93; if (Math.abs(v) > 0.4) inercia = requestAnimationFrame(girar); })();
        }
        if (movio) scroller.addEventListener('click', function evita(ev) { ev.preventDefault(); ev.stopPropagation(); scroller.removeEventListener('click', evita, true); }, true);
      });
    }
  }

  /* ---------- 8. aparición escalonada: hermanos uno tras otro ---------- */
  var grupos = new Map();
  Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]'), function (el) {
    var p = el.parentNode;
    if (!grupos.has(p)) grupos.set(p, 0);
    var i = grupos.get(p);
    el.style.setProperty('--pp-orden', Math.min(i, 6));
    grupos.set(p, i + 1);
  });

  /* ---------- 10. salas: los números salen de data.js ----------
     Cuenta las fotos, personajes y videos de cada sala tal como están en data.js.
     Si agregas o quitas algo en data.js, la portada lo muestra solo la próxima vez
     que se abra. (Necesita que index.html cargue data.js antes de este archivo.) */
  (function salasDesdeDatos() {
    var grid = document.getElementById('salasGrid');
    var datos = (typeof museoData !== 'undefined' && museoData) || window.museoData;
    if (!grid || !datos || !Array.isArray(datos.salas) || !datos.salas.length) return;
    var ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    function limpio(t) { return String(t || '').replace(/\s+/g, ' ').trim().replace(/\.$/, ''); }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
    var total = { imagen: 0, video: 0, personaje: 0, audio: 0 }, vistas = {};
    grid.innerHTML = datos.salas.map(function (sala, i) {
      var cuenta = { imagen: 0, video: 0, personaje: 0, audio: 0 };
      (Array.isArray(sala.elementos) ? sala.elementos : []).forEach(function (e) {
        var t = String((e && e.tipo) || '').toLowerCase();
        if (!(t in cuenta)) t = /\.(mp4|webm|ogv|mov|m4v)(\?|#|$)|youtu|drive\.google/i.test((e && e.url) || '') ? 'video' : 'imagen';
        cuenta[t]++; total[t]++;
      });
      var partes = [];
      /* qué hay en la sala, SIN cifras de obras */
      if (cuenta.imagen) partes.push('Fotografías');
      if (cuenta.personaje) partes.push('Semblanzas');
      if (cuenta.video) partes.push('Videos');
      if (cuenta.audio) partes.push('Registros sonoros');
      /* SALA QUE SE ABRE SOLA: en cuanto la sala tiene obras en data.js (de cualquier tipo, o maquetas 3D),
         deja de mostrarse «Apertura en 2027» con el telón y aparece como sala abierta */
      if (!partes.length && (((sala.elementos || []).length) || ((sala.maquetas || []).length))) partes.push('Obras del archivo');
      var n = parseInt(sala.id, 10) || i + 1;
      /* si una sala tiene la misma descripción que otra, no se repite (y se avisa en la consola) */
      var desc = limpio(sala.descripcion);
      if (desc && vistas[desc.toLowerCase()]) {
        console.warn('[Portada] La Sala ' + n + ' tiene la misma descripción que la Sala ' + vistas[desc.toLowerCase()] + ' en data.js: escribe la suya.');
        sala = Object.assign({}, sala, { descripcion: '' });
      } else if (desc) vistas[desc.toLowerCase()] = n;
      return '<article class="sala-card is-visible" data-reveal style="--pp-orden:' + Math.min(i, 6) + '">' +
        '<span class="sala-n">Sala ' + (ROMANOS[n - 1] || n) + '</span>' +
        '<h3>' + esc(limpio(sala.nombre)) + '</h3>' +
        /* sin texto debajo del título (noviembre 2026) */
        (partes.length ? '<span class="sala-meta">' + partes.join(' · ') + '</span>'
                       : '<span class="sala-meta sala-meta--pronto">Apertura en 2027</span>') +
        '</article>';
    }).join('');
    /* data-total: ya no se muestran totales de obras; solo el número de salas */
    Array.prototype.forEach.call(document.querySelectorAll('[data-total]'), function (el) {
      var k = el.getAttribute('data-total');
      el.textContent = k === 'salas' ? datos.salas.length : '';
    });
  })();

  /* ---------- 11. entrada de cine (primera vez de la visita) ----------
     index.html marca <html class="pp-intro"> desde el <head> para que la página
     no se asome antes; aquí corre la cuenta regresiva y luego se enciende todo. */
  (function intro() {
    if (!html.classList.contains('pp-intro')) return;
    var marca = document.querySelector('.brand-text');
    var pre = marca && marca.querySelector('.fundacion') ? marca.querySelector('.fundacion').textContent.trim() : '';
    var tit = marca && marca.querySelector('.titulo') ? marca.querySelector('.titulo').textContent.trim() : '';
    var c = document.createElement('div');
    c.className = 'pp-intro-capa';
    c.innerHTML =
      '<div class="pp-intro__grano" aria-hidden="true"></div>' +
      '<div class="pp-intro__lider" aria-hidden="true"><svg viewBox="0 0 200 200"><circle cx="100" cy="100" r="92"/><circle cx="100" cy="100" r="74"/>' +
      '<line x1="100" y1="0" x2="100" y2="200"/><line x1="0" y1="100" x2="200" y2="100"/></svg><i class="pp-intro__barrido"></i><b class="pp-intro__num">3</b></div>' +
      '<div class="pp-intro__titulo" aria-hidden="true"><small></small><strong></strong></div>' +
      '<button type="button" class="pp-intro__saltar">Saltar intro</button>';
    c.querySelector('small').textContent = pre;
    c.querySelector('strong').textContent = tit;
    document.body.appendChild(c);
    var num = c.querySelector('.pp-intro__num'), timers = [], terminado = false;
    function fin() {
      if (terminado) return;
      terminado = true;
      timers.forEach(clearTimeout);
      try { sessionStorage.setItem('focine-intro', '1'); } catch (e) {}
      c.classList.add('is-saliendo');
      html.classList.remove('pp-intro');
      document.removeEventListener('keydown', alTeclear, true);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 750);
    }
    function alTeclear(e) { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fin(); } }
    document.addEventListener('keydown', alTeclear, true);
    c.addEventListener('click', fin);
    [3, 2, 1].forEach(function (n, k) {
      timers.push(setTimeout(function () {
        num.textContent = n;
        c.classList.remove('is-pulso'); void c.offsetWidth; c.classList.add('is-pulso');
      }, k * 620));
    });
    timers.push(setTimeout(function () { c.classList.add('is-titulo'); }, 3 * 620));
    timers.push(setTimeout(fin, 3 * 620 + 1100));
    setTimeout(function () { var b = c.querySelector('.pp-intro__saltar'); if (b && !terminado) b.focus({ preventScroll: true }); }, 50);
  })();

  /* ---------- 13. línea del tiempo con regla de años y aguja ---------- */
  (function regla() {
    var sc = document.getElementById('timelineScroller');
    if (!sc) return;
    var tarjetas = Array.prototype.slice.call(sc.querySelectorAll('.timeline-card'));
    var anios = tarjetas.map(function (t) { var m = ((t.querySelector('.years') || {}).textContent || '').match(/\d{4}/); return m ? +m[0] : null; });
    if (anios.length < 2 || anios.some(function (a) { return a === null; })) return;
    var INI = Math.min(1905, anios[0]), FIN = Math.max(1990, anios[anios.length - 1]);
    var pos = function (a) { return ((a - INI) / (FIN - INI) * 100).toFixed(2) + '%'; };
    var r = document.createElement('div');
    r.className = 'pp-regla';
    var h = '<div class="pp-regla__pista" aria-hidden="true">';
    for (var y = Math.ceil(INI / 5) * 5; y <= FIN; y += 5) {
      var dec = y % 10 === 0;
      h += '<i class="pp-regla__marca' + (dec ? ' es-decada' : '') + '" style="left:' + pos(y) + '">' + (dec ? '<em>' + y + '</em>' : '') + '</i>';
    }
    h += '<span class="pp-regla__aguja"><b>' + anios[0] + '</b></span></div><div class="pp-regla__puntos">';
    anios.forEach(function (a, i) {
      h += '<button type="button" class="pp-regla__punto" style="left:' + pos(a) + '" data-i="' + i + '" aria-label="Ir a ' + a + '"><span>' + a + '</span></button>';
    });
    r.innerHTML = h + '</div>';
    var rail = sc.parentNode.querySelector('.timeline-rail');
    sc.parentNode.insertBefore(r, rail || sc);
    sc.parentNode.classList.add('pp-con-regla');
    var aguja = r.querySelector('.pp-regla__aguja'), etiqueta = aguja.querySelector('b'), puntos = r.querySelectorAll('.pp-regla__punto');
    var max = function () { return Math.max(1, sc.scrollWidth - sc.clientWidth); };
    /* posición de cada tarjeta: la aguja avanza de una tarjeta a la siguiente según lo deslizado */
    var lados = function () { var a = tarjetas[0].offsetLeft; return tarjetas.map(function (t) { return t.offsetLeft - a; }); };
    function fDe(x, L) {
      for (var j = 0; j < L.length - 1; j++) if (x < L[j + 1]) return j + Math.max(0, (x - L[j]) / Math.max(1, L[j + 1] - L[j]));
      return L.length - 1;
    }
    function indiceDe(x) {               /* 0 … n-1, y llega a la última tarjeta al final del deslizamiento */
      var L = lados(), fMax = fDe(max(), L);
      return fMax > 0 ? Math.min(anios.length - 1, fDe(x, L) * (anios.length - 1) / fMax) : 0;
    }
    function xDe(i) {
      var L = lados(), fMax = fDe(max(), L), f = i * fMax / (anios.length - 1), j = Math.floor(f);
      if (j >= L.length - 1) return max();
      return Math.min(max(), L[j] + (f - j) * (L[j + 1] - L[j]));
    }
    var raf = 0;
    function mover() {
      raf = 0;
      var f = indiceDe(sc.scrollLeft), i = Math.floor(f), k = f - i;
      var anio = i >= anios.length - 1 ? anios[anios.length - 1] : anios[i] + (anios[i + 1] - anios[i]) * k;
      aguja.style.left = pos(anio);
      etiqueta.textContent = Math.round(anio);
      var cerca = Math.round(f);
      Array.prototype.forEach.call(puntos, function (b, j) { b.classList.toggle('is-actual', j === cerca); b.classList.toggle('is-pasado', j < cerca); });
    }
    sc.addEventListener('scroll', function () { if (!raf) raf = requestAnimationFrame(mover); }, { passive: true });
    window.addEventListener('resize', function () { if (!raf) raf = requestAnimationFrame(mover); });
    r.addEventListener('click', function (e) {
      var b = e.target.closest('.pp-regla__punto'); if (!b) return;
      var i = +b.getAttribute('data-i');
      sc.scrollTo({ left: xDe(i), behavior: nivel() >= 2 ? 'smooth' : 'auto' });
    });
    mover();
  })();

  /* ---------- 14. mapa interactivo del valle (límites reales del INEGI) ----------
     Composición como el mapa de referencia: solo los nueve municipios del valle, con su
     contorno, nombres en mayúsculas y el municipio elegido resaltado (al abrir, Teotihuacán).
     La forma y la posición de cada municipio son las reales (Marco Geoestadístico 2023).
     Los trazos están en assets/js/mapa-valle.js, que se descarga solo cuando la persona
     se acerca a esta sección (así la portada abre igual de rápido en el celular).
     Al tocar un municipio se muestra lo que tu portada ya dice de él (de las tarjetas de
     Territorios) y lo que hay del lugar en data.js. No se inventa información. */
  (function mapaValle() {
    /* noviembre 2026: el mapa vuelve a mostrar todo el valle (los ocho municipios), se puede tocar,
       pero ya no muestra los pueblos: sin ficha a la derecha, sin estrellas y sin las tarjetas de abajo */
    var enfMapa = null; function fueraMapa() { return false; }
    var sec = document.getElementById('territorios');
    var grid = document.getElementById('territoriesGrid');
    if (!sec || !grid) return;
    function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function textoDe(sel) { var e = sec.querySelector(sel); return e ? e.textContent.replace(/\s+/g, ' ').trim() : ''; }
    function itemDe(inicio) {
      var li = Array.prototype.find.call(sec.querySelectorAll('.pueblos--bloque li'), function (x) {
        var s = x.querySelector('strong'); return s && norm(s.textContent).indexOf(norm(inicio)) === 0;
      });
      return li ? li.textContent.replace(/\s+/g, ' ').replace(/^[^:]+:\s*/, '').trim() : '';
    }
    function pueblosDe(sel) { return Array.prototype.map.call(sec.querySelectorAll(sel + ' .pueblos:not(.pueblos--bloque) li'), function (li) { return li.textContent.trim(); }); }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

    /* los 8 municipios del proyecto (Anexo 6) y Tepetlaoxtoc, que completa el valle en el mapa de referencia */
    var LISTA = [
      ['teotihuacan', 'Teotihuacán'], ['sanmartin', 'San Martín de las Pirámides'], ['acolman', 'Acolman'],
      ['otumba', 'Otumba'], ['axapusco', 'Axapusco'], ['nopaltepec', 'Nopaltepec'], ['temascalapa', 'Temascalapa'],
      ['tecamac', 'Tecámac']
    ];
    var VECINOS = {};                      /* Tepetlaoxtoc ya no se muestra en el mapa */
    var NOMBRE = {}; LISTA.forEach(function (m) { NOMBRE[m[0]] = m[1]; });
    NOMBRE.zona = 'Zona Arqueológica de Teotihuacán';
    var CLAVES = {
      teotihuacan: ['teotihuacan'], sanmartin: ['san martin de las piramides'], acolman: ['acolman'], otumba: ['otumba'],
      axapusco: ['axapusco'], nopaltepec: ['nopaltepec'], temascalapa: ['temascalapa'], tecamac: ['tecamac'],
      tepetlaoxtoc: ['tepetlaoxtoc'], zona: ['zona arqueologica', 'piramide']
    };
    /* los pueblos de cada municipio salen de tus tarjetas de Territorios (lista con ★ = pueblo originario del valle) */
    function grupoDe(id) {
      var g = sec.querySelector('.pp-mun[data-mun="' + id + '"]');
      if (!g) return null;
      var nota = g.querySelector('.pp-mun__nota');
      return {
        nota: nota ? nota.textContent.replace(/\s+/g, ' ').trim() : '',
        pueblos: Array.prototype.map.call(g.querySelectorAll('.pueblos li'), function (li) {
          var c = li.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll('small, .visually-hidden'), function (x) { x.remove(); });
          return { n: c.textContent.replace(/\s+/g, ' ').trim(), o: li.classList.contains('es-originario'), c: li.classList.contains('es-cabecera') };
        })
      };
    }
    function originarios() { return 0; }   /* sin estrellas de pueblos en el mapa */
    function infoMun(id, tag, txt) { return function () { var g = grupoDe(id) || { nota: '', pueblos: [] }; return { tag: tag, txt: txt || g.nota, pueblos: g.pueblos }; }; }
    var INFO = {
      teotihuacan: infoMun('teotihuacan', 'Municipio · corazón ceremonial del valle'),
      zona: function () { return { tag: 'Zona Arqueológica · municipio de Teotihuacán', txt: (grupoDe('teotihuacan') || {}).nota || '' }; },
      sanmartin: infoMun('sanmartin', 'Municipio · Pueblo Mágico'),
      acolman: infoMun('acolman', 'Municipio'),
      otumba: infoMun('otumba', 'Municipio'),
      axapusco: infoMun('axapusco', 'Municipio'),
      nopaltepec: infoMun('nopaltepec', 'Municipio'),
      tecamac: function () { var g = grupoDe('tecamac') || { pueblos: [] }; return { tag: 'Municipio · 12 pueblos originarios de Tecámac', txt: textoDe('#terr-tecamac > p') || textoDe('[data-territory="tecamac"] .territory__lead'), pueblos: g.pueblos }; },
      temascalapa: function () { var g = grupoDe('temascalapa') || { pueblos: [] }; return { tag: 'Municipio', txt: textoDe('[data-territory="temascalapa"] .territory__lead'), pueblos: g.pueblos }; }
    };
    /* dónde va el nombre de cada municipio (unidades del mapa): [x, y, renglones] — como en la referencia */
    var ETIQUETA = {
      teotihuacan: [250, 340], sanmartin: [292, 230, ['San Martín de', 'las Pirámides']], acolman: [196, 390],
      otumba: [462, 356], axapusco: [520, 252], nopaltepec: [458, 138], temascalapa: [272, 116], tecamac: [104, 322],
      tepetlaoxtoc: [418, 470]
    };

    /* lo que hay del lugar en data.js: referentes de ahí y fotos o videos que lo mencionan */
    function delArchivo(claves) {
      var datos = (typeof museoData !== 'undefined' && museoData) || window.museoData, gente = [], obras = 0;
      if (!datos || !Array.isArray(datos.salas)) return { gente: gente, obras: obras };
      datos.salas.forEach(function (s) {
        (s.elementos || []).forEach(function (e) {
          var esP = String(e.tipo).toLowerCase() === 'personaje';
          var txt = norm([e.origen, e.lugar, e.nacimiento, esP ? '' : e.titulo, esP ? '' : (Array.isArray(e.descripcion) ? e.descripcion.join(' ') : e.descripcion)].join(' '));
          if (!claves.some(function (k) { return txt.indexOf(k) >= 0; })) return;
          if (esP) gente.push(String(e.nombre || e.titulo || '').trim()); else obras++;
        });
      });
      return { gente: gente, obras: obras };
    }

    /* ---- armado de la sección (los botones funcionan aunque el mapa no haya cargado) ---- */
    var caja = document.createElement('div');
    caja.className = 'mapa pp-mapa pp-mapa--solo';
    grid.hidden = true;                    /* las tarjetas de Tecámac y Temascalapa ya no se muestran */
    caja.innerHTML = '<figure class="mapa-figure pp-mapa-fig" data-reveal>' +
      '<div class="pp-mapa-lienzo" aria-busy="true"><p class="pp-mapa-cargando">Cargando el mapa del valle…</p></div>' +
      '<div class="mapa-chips" role="group" aria-label="Los ocho municipios del proyecto">' + LISTA.filter(function (m) { return !VECINOS[m[0]]; }).map(function (m) {
        return '<button type="button" class="mapa-chip" data-mun="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>';
      }).join('') + '</div>' +
      '<div class="mapa-chips pp-mapa-vecinos" role="group" aria-label="Zona Arqueológica"><span class="pp-mapa-vecinos__t">También:</span>' + LISTA.filter(function (m) { return VECINOS[m[0]]; }).map(function (m) {
        return '<button type="button" class="mapa-chip mapa-chip--vecino" data-mun="' + m[0] + '" aria-pressed="false">' + m[1] + '</button>';
      }).join('') + '<button type="button" class="mapa-chip mapa-chip--vecino" data-mun="zona" aria-pressed="false">Zona Arqueológica</button></div>' +
      (enfMapa
        ? '<figcaption class="mapa-nota">Mapa de Tecámac y Temascalapa con sus límites reales (INEGI, Marco Geoestadístico 2023, versión CONABIO). Los 12 pueblos originarios de Tecámac están en la lista de la derecha: toca uno para ver su ficha.</figcaption></figure>'
        : '<figcaption class="mapa-nota">Mapa del Valle de Teotihuacán con los límites reales de sus municipios (INEGI, Marco Geoestadístico 2023, versión CONABIO). Toca un municipio en el mapa o su nombre para resaltarlo.</figcaption></figure>') +
      '';
    grid.parentNode.insertBefore(caja, grid);
    Array.prototype.forEach.call(caja.querySelectorAll('[data-reveal]'), function (el) {
      if (!('IntersectionObserver' in window)) { el.classList.add('is-visible'); return; }
      var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-visible'); o.disconnect(); } }); }, { threshold: 0.1 });
      o.observe(el);
    });
    var lienzo = caja.querySelector('.pp-mapa-lienzo'), panel = caja.querySelector('.mapa-panel'), cabeceras = {}, elegido = enfMapa ? enfMapa[0] : 'teotihuacan';
    Array.prototype.forEach.call(caja.querySelectorAll('.mapa-chip[data-mun]'), function (b) { if (fueraMapa(b.getAttribute('data-mun'))) { b.hidden = true; b.classList.add('es-fuera'); } });
    if (enfMapa) { var vec = caja.querySelector('.pp-mapa-vecinos'); if (vec) vec.hidden = true; }

    /* ---- dibujo con los datos reales ---- */
    function dibujar(D) {
      D = Object.assign({}, D, { munis: D.munis.filter(function (m) { return m.id !== 'tepetlaoxtoc'; }) });
      var W = D.ancho, H = Math.round(D.alto);
      D.munis.forEach(function (m) { cabeceras[m.id] = m.cab; });
      function punto(id) { return (D.puntos || []).filter(function (p) { return p.id === id; })[0]; }
      var s = '<svg class="mapa-svg pp-mapa-svg" viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Mapa del Valle de Teotihuacán con los límites reales de sus municipios">';
      /* municipios */
      /* orilla del valle: los mismos trazos con línea gruesa por debajo (solo se ve el borde de afuera) */
      s += '<g class="pp-m-orilla" aria-hidden="true">' + D.munis.map(function (m) { return '<path d="' + m.d + '"/>'; }).join('') + '</g>';
      s += '<g class="pp-munis">' + D.munis.map(function (m, k) {
        return '<path class="mun' + (VECINOS[m.id] ? ' es-vecino' : '') + '" data-mun="' + m.id + '" d="' + m.d + '" pathLength="1" style="--i:' + k + '" tabindex="0" role="button" aria-label="' + esc(m.nombre) + (VECINOS[m.id] ? ', municipio vecino' : '') + '"></path>';
      }).join('') + '</g>';
      /* orilla exterior del valle, más marcada */
      if (D.contorno && false) s += '<path class="pp-m-contorno" d="' + D.contorno + '" pathLength="1" aria-hidden="true"/>';
      /* Cerro Gordo (discreto) */
      var cg = punto('cerro');
      if (cg) s += '<g class="pp-m-cerro" aria-hidden="true"><path class="pp-m-pico" d="M' + (cg.x - 8) + ' ' + (cg.y + 5) + 'l8 -12 8 12z"/>' +
        '<text x="' + (cg.x + 12) + '" y="' + (cg.y + 2) + '" class="pp-m-lugar izq">Cerro Gordo</text></g>';
      /* Zona Arqueológica: pirámides del Sol y de la Luna (se puede tocar) */
      var sol = punto('sol'), luna = punto('luna');
      if (sol && luna) s += '<g class="pp-m-zona" data-mun="zona" tabindex="0" role="button" aria-label="Zona Arqueológica de Teotihuacán: pirámides del Sol y de la Luna">' +
        '<circle cx="' + ((sol.x + luna.x) / 2) + '" cy="' + ((sol.y + luna.y) / 2) + '" r="17" class="pp-m-zona__area"/>' +
        '<path class="pp-m-pira" d="M' + (luna.x - 7) + ' ' + (luna.y + 1) + 'l7 -10 7 10z"/>' +
        '<path class="pp-m-pira" d="M' + (sol.x - 10) + ' ' + (sol.y + 7) + 'l10 -14 10 14z"/>' +
        '<text x="' + ((sol.x + luna.x) / 2 + 21) + '" y="' + ((sol.y + luna.y) / 2 - 2) + '" class="pp-m-lugar pp-m-zona__nombre" aria-hidden="true">Zona</text>' +
        '<text x="' + ((sol.x + luna.x) / 2 + 21) + '" y="' + ((sol.y + luna.y) / 2 + 10) + '" class="pp-m-lugar pp-m-zona__nombre" aria-hidden="true">Arqueológica</text></g>';
      /* Santiago Tepetitlán, como en la referencia */
      var tp = punto('tepetitlan');
      if (tp) s += '<g class="pp-m-loc" aria-hidden="true"><circle cx="' + tp.x + '" cy="' + tp.y + '" r="2.6"/>' +
        '<text x="' + (tp.x - 6) + '" y="' + (tp.y + 13) + '" class="pp-m-lugar">Santiago</text><text x="' + (tp.x - 6) + '" y="' + (tp.y + 24) + '" class="pp-m-lugar">Tepetitlán</text></g>';
      /* nombres de los municipios, en mayúsculas */
      s += '<g class="mapa-labels pp-m-nombres" aria-hidden="true">' + D.munis.map(function (m) {
        var e = ETIQUETA[m.id] || [m.lx, m.ly], lineas = e[2] || [m.nombre];
        return '<text x="' + e[0] + '" y="' + e[1] + '" data-et="' + m.id + '"' + (VECINOS[m.id] ? ' class="es-vecino"' : '') + '>' + lineas.map(function (l, k) {
          return '<tspan x="' + e[0] + '" dy="' + (k ? '1.1em' : (lineas.length > 1 ? '-0.2em' : '0')) + '">' + esc(l.toLocaleUpperCase('es-MX')) + '</tspan>';
        }).join('') + '</text>';
      }).join('') + '</g>';
      /* ★ cuántos de los 30 pueblos originarios del valle hay en cada municipio */
      s += '<g class="pp-m-estrellas" aria-hidden="true">' + D.munis.map(function (m) {
        var n = originarios(m.id); if (!n) return '';
        var e = ETIQUETA[m.id] || [m.lx, m.ly], dy = (e[2] && e[2].length > 1) ? 22 : 13, w = n > 9 ? 34 : 28;
        return '<g class="pp-m-est" data-et="' + m.id + '" transform="translate(' + e[0] + ' ' + (e[1] + dy) + ')"><rect x="' + (-w / 2) + '" y="-1" width="' + w + '" height="13" rx="6.5"/>' +
          '<text x="0" y="9"><tspan class="pp-m-est__e">★</tspan> ' + n + '</text></g>';
      }).join('') + '</g>';
      /* norte y escala */
      var km5 = 5 / D.kmPorUnidad;
      s += '<g class="pp-m-norte" aria-hidden="true" transform="translate(' + (W - 30) + ' 36)"><circle r="16"/><path d="M0 -12L6 6 0 2 -6 6z"/><text y="-20">N</text></g>';
      s += '<g class="pp-m-escala" aria-hidden="true" transform="translate(' + (W - 22) + ' ' + (H - 20) + ')"><rect x="' + (-km5).toFixed(1) + '" y="-5" width="' + (km5 / 2).toFixed(1) + '" height="5" class="es-llena"/>' +
        '<rect x="' + (-km5 / 2).toFixed(1) + '" y="-5" width="' + (km5 / 2).toFixed(1) + '" height="5"/>' +
        '<text x="' + (-km5).toFixed(1) + '" y="-10">0</text><text x="' + (-km5 / 2).toFixed(1) + '" y="-10">2.5</text><text x="0" y="-10">5 km</text></g>';
      s += '</svg>';
      lienzo.innerHTML = s;
      /* enfoque: los municipios de fuera quedan en blanco, sin nombre resaltado y sin poder tocarse */
      Array.prototype.forEach.call(lienzo.querySelectorAll('[data-mun], [data-et]'), function (el) {
        var id = el.getAttribute('data-mun') || el.getAttribute('data-et');
        if (!fueraMapa(id)) return;
        el.classList.add('es-fuera');
        if (el.hasAttribute('tabindex')) { el.setAttribute('tabindex', '-1'); el.setAttribute('aria-hidden', 'true'); el.removeAttribute('role'); }
      });
      /* y el mapa se acerca solo a los municipios del enfoque: los demás no se dibujan */
      if (true) {                          /* el encuadre se ajusta a los municipios que se dibujan */
        var svgM = lienzo.querySelector('.pp-mapa-svg');
        try {
          var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
          Array.prototype.forEach.call(svgM.querySelectorAll('.mun:not(.es-fuera)'), function (m) { var b = m.getBBox(); x0 = Math.min(x0, b.x); y0 = Math.min(y0, b.y); x1 = Math.max(x1, b.x + b.width); y1 = Math.max(y1, b.y + b.height); });
          if (x1 > x0) { var mg = Math.max(x1 - x0, y1 - y0) * 0.08; var vx = x0 - mg, vy = y0 - mg, vw = x1 - x0 + mg * 2, vh = y1 - y0 + mg * 2;
            svgM.setAttribute('viewBox', vx.toFixed(1) + ' ' + vy.toFixed(1) + ' ' + vw.toFixed(1) + ' ' + vh.toFixed(1));
            /* la rosa del norte y la escala se mueven a las esquinas del nuevo encuadre */
            var no = svgM.querySelector('.pp-m-norte'), ec = svgM.querySelector('.pp-m-escala');
            if (no) no.setAttribute('transform', 'translate(' + (vx + vw - 24).toFixed(1) + ' ' + (vy + 34).toFixed(1) + ')');
            if (ec) ec.setAttribute('transform', 'translate(' + (vx + vw - 12).toFixed(1) + ' ' + (vy + vh - 12).toFixed(1) + ')');
          }
        } catch (e) { }
        if (enfMapa) svgM.setAttribute('aria-label', 'Mapa de ' + enfMapa.map(function (m) { return NOMBRE_ENF[m] || m; }).join(' y ') + ' con sus límites reales');
      }
      lienzo.removeAttribute('aria-busy');
      lienzo.classList.add('is-listo');
      marcar(elegido);
      /* 10. el mapa se dibuja solo la primera vez que se ve: primero los contornos, luego el color */
      var svgM = lienzo.querySelector('svg');
      if (nivel() >= 2 && svgM && 'IntersectionObserver' in window) {
        svgM.classList.add('pp-m-espera');
        var od = new IntersectionObserver(function (es) {
          if (!es.some(function (e) { return e.isIntersecting; })) return;
          od.disconnect();
          svgM.classList.remove('pp-m-espera'); svgM.classList.add('is-dibujando');
          setTimeout(function () { svgM.classList.remove('is-dibujando'); }, 2600);
        }, { threshold: 0.3 });
        od.observe(svgM);
      }
    }

    var pedido = false;
    function cargar() {
      if (pedido) return; pedido = true;
      if (window.FocineMapaValle) { dibujar(window.FocineMapaValle); return; }
      var sc = document.createElement('script');
      sc.src = 'assets/js/mapa-valle.js';
      sc.onload = function () { if (window.FocineMapaValle) dibujar(window.FocineMapaValle); };
      sc.onerror = function () { lienzo.removeAttribute('aria-busy'); lienzo.innerHTML = '<p class="pp-mapa-cargando">No se pudo cargar el mapa. Usa los botones de abajo para conocer cada municipio.</p>'; };
      document.head.appendChild(sc);
    }
    if ('IntersectionObserver' in window) {
      var oc = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { oc.disconnect(); cargar(); } }, { rootMargin: '900px 0px' });
      oc.observe(caja);
    } else cargar();
    addEventListener('beforeprint', cargar);

    function marcar(id) {
      elegido = id;
      Array.prototype.forEach.call(caja.querySelectorAll('[data-mun]'), function (el) {
        var si = el.getAttribute('data-mun') === id;
        el.classList.toggle('is-active', si);
        if (el.tagName === 'BUTTON') el.setAttribute('aria-pressed', si ? 'true' : 'false');
      });
      Array.prototype.forEach.call(caja.querySelectorAll('[data-et]'), function (el) { el.classList.toggle('is-active', el.getAttribute('data-et') === id); });
      /* el municipio elegido se dibuja encima de los demás para que su borde se vea completo */
      var p = caja.querySelector('path.mun[data-mun="' + id + '"]');
      if (p && p.parentNode) p.parentNode.appendChild(p);
    }
    function elegir(id) {
      if (!NOMBRE[id] || fueraMapa(id)) return;
      marcar(id);
      if (!panel) return;                  /* sin ficha: solo se resalta el municipio */
      var info = INFO[id] ? INFO[id]() : null, arch = delArchivo(CLAVES[id] || [norm(NOMBRE[id])]);
      var h = '<span class="mapa-panel__tag">' + esc(info ? info.tag : (VECINOS[id] ? 'Municipio vecino · fuera de los ocho del proyecto' : 'Municipio')) + '</span><h3>' + esc(NOMBRE[id]) + '</h3>';
      var cabL = info && info.pueblos ? info.pueblos.filter(function (p) { return p.c; })[0] : null;
      if (cabL || cabeceras[id]) h += '<p class="pp-mapa-cab">Cabecera municipal: <strong>' + esc(cabL ? cabL.n : cabeceras[id]) + '</strong></p>';
      h += info && info.txt ? '<p>' + esc(info.txt) + '</p>' : '<p>Aún no hay información de este municipio en el archivo.</p>';
      if (info && info.pueblos && info.pueblos.length) {
        var nO = info.pueblos.filter(function (p) { return p.o; }).length;
        h += '<p class="pp-mapa-cuenta">' + (nO ? '<span class="pp-mapa-cuenta__e" aria-hidden="true">★</span> <strong>' + nO + (nO === 1 ? ' pueblo originario' : ' pueblos originarios') + '</strong> del valle · ' : '') +
          info.pueblos.length + (info.pueblos.length === 1 ? ' comunidad' : ' comunidades') + '</p>';
        var tocables = id === 'tecamac';      /* los 12 pueblos originarios del proyecto: cada uno abre su ficha */
        h += '<ul class="pueblos pueblos--mun' + (tocables ? ' pp-pueblos-tocables' : '') + '">' + info.pueblos.map(function (p) {
          var cuerpo = esc(p.n) + (p.o ? '<span class="visually-hidden"> (pueblo originario del valle)</span>' : '') + (p.c ? ' <small>Cabecera</small>' : '');
          return '<li class="' + (p.o ? 'es-originario' : '') + (p.c ? ' es-cabecera' : '') + '">' +
            (tocables ? '<button type="button" class="pp-pueblo-btn" data-pueblo="' + esc(p.n) + '" aria-expanded="false" aria-controls="ppPuebloFicha">' + cuerpo + '</button>' : cuerpo) + '</li>';
        }).join('') + '</ul>';
        if (tocables) h += '<div class="pp-pueblo-ficha" id="ppPuebloFicha" hidden></div>';
      }
      if (arch.gente.length || arch.obras) {
        h += '<p class="pp-mapa-archivo"><strong>En el archivo:</strong> ' +
          [arch.gente.length ? (arch.gente.length === 1 ? '1 referente' : arch.gente.length + ' referentes') + ' (' + arch.gente.map(esc).join(', ') + ')' : '',
           arch.obras ? 'obras que lo mencionan' : ''].filter(Boolean).join(' y ') + '.</p>';
      }
      if (INFO[id] && sec.querySelector('[data-territory]')) h += '<a class="pp-mapa-ver" href="#territoriesGrid">Ver en Territorios <span aria-hidden="true">↓</span></a>';
      panel.innerHTML = h;
      panel.classList.remove('is-empty', 'is-swap'); void panel.offsetWidth; panel.classList.add('is-swap');
    }
    /* ---- ficha de cada uno de los 12 pueblos: lo que el archivo ya tiene de él (data.js); no se inventa nada ---- */
    function fichaPueblo(nombre) {
      var datos = (typeof museoData !== 'undefined' && museoData) || window.museoData;
      var n = norm(nombre), nombres = Array.prototype.map.call(panel.querySelectorAll('.pp-pueblo-btn'), function (b) { return norm(b.getAttribute('data-pueblo')); });
      /* cómo se le nombra en los textos: el nombre completo y, si no se confunde con otro, su última palabra (Acozac, Xolox…) */
      var claves = [n], partes = n.split(' '), ult = partes[partes.length - 1];
      if (/^tecamac/.test(n)) claves = [n, 'san martin azcatepec'];
      else if (ult.length > 5 && ult !== 'nuevo' && nombres.filter(function (x) { return x.split(' ').pop() === ult; }).length === 1) claves.push(ult);
      else if (ult === 'nuevo') claves.push('pueblo nuevo');
      var temas = [], mujeres = {}, sala = null, obras = 0, gente = [];
      if (datos && Array.isArray(datos.salas)) datos.salas.forEach(function (s) {
        (s.elementos || []).forEach(function (e) {
          if (e.esPlaca && Array.isArray(e.mujeres) && norm(e.titulo) === n) {
            if (e.tema && temas.indexOf(e.tema) < 0) temas.push(e.tema);
            e.mujeres.forEach(function (m) { mujeres[norm(String(m).split(/\s[—–-]\s/)[0])] = 1; });
            if (!sala) sala = s;
            return;
          }
          var esP = String(e.tipo).toLowerCase() === 'personaje';
          var txt = norm([e.origen, e.lugar, e.nacimiento, e.titulo, Array.isArray(e.descripcion) ? e.descripcion.join(' ') : e.descripcion].join(' '));
          if (!claves.some(function (k) { return txt.indexOf(k) >= 0; })) return;
          if (esP) gente.push(String(e.nombre || e.titulo || '').trim()); else obras++;
        });
      });
      var nm = Object.keys(mujeres).length, ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
      var h = '<div class="pp-pueblo-ficha__cab"><span class="pp-pueblo-ficha__tag">Pueblo originario de Tecámac</span>' +
        '<button type="button" class="pp-pueblo-ficha__cerrar" aria-label="Cerrar la ficha de ' + esc(nombre) + '">×</button></div>' +
        '<h4>' + esc(nombre) + '</h4><ul class="pp-pueblo-ficha__datos">';
      if (nm) h += '<li><b>' + nm + '</b> ' + (nm === 1 ? 'mujer recordada' : 'mujeres recordadas') + (temas.length ? ' en ' + temas.map(esc).join(', ').replace(/, ([^,]*)$/, ' y $1') : '') + '</li>';
      if (gente.length) h += '<li><b>' + gente.length + '</b> ' + (gente.length === 1 ? 'referente' : 'referentes') + ': ' + gente.map(esc).join(', ') + '</li>';
      if (obras) h += '<li>Aparece en obras del archivo</li>';   /* sin cifras de obras */
      if (!nm && !gente.length && !obras) h += '<li>Todavía no hay piezas de este pueblo en las salas. Si conoces su historia, compártela: también merece estar aquí.</li>';
      h += '</ul>';
      if (sala) h += '<a class="pp-pueblo-ficha__ir" href="sala-3d.html?sala=' + sala.id + '">Conocerlas en la Sala ' + (ROM[sala.id - 1] || sala.id) + ' <span aria-hidden="true">→</span></a>';
      return h;
    }
    if (panel) panel.addEventListener('click', function (e) {
      var ficha = panel.querySelector('#ppPuebloFicha'); if (!ficha) return;
      var cerrar = e.target.closest('.pp-pueblo-ficha__cerrar'), b = e.target.closest('.pp-pueblo-btn');
      if (!cerrar && !b) return;
      var abierto = panel.querySelector('.pp-pueblo-btn[aria-expanded="true"]');
      if (abierto) abierto.setAttribute('aria-expanded', 'false');
      if (cerrar || (b && b === abierto)) { ficha.hidden = true; ficha.innerHTML = ''; if (abierto && cerrar) abierto.focus(); return; }
      b.setAttribute('aria-expanded', 'true');
      ficha.innerHTML = fichaPueblo(b.getAttribute('data-pueblo'));
      ficha.hidden = false;
      ficha.classList.remove('is-swap'); void ficha.offsetWidth; ficha.classList.add('is-swap');
      if (ficha.scrollIntoView && ficha.getBoundingClientRect().bottom > innerHeight) ficha.scrollIntoView({ block: 'nearest', behavior: nivel() >= 2 ? 'smooth' : 'auto' });
    });
    /* al abrir, Teotihuacán ya está elegido (como en el mapa de referencia) */
    cabeceras.teotihuacan = 'San Juan Teotihuacán';
    elegir(enfMapa ? enfMapa[0] : 'teotihuacan');
    if (panel) panel.classList.remove('is-swap');
    caja.addEventListener('click', function (e) { var t = e.target.closest('[data-mun]'); if (t) elegir(t.getAttribute('data-mun')); });
    /* desde la maqueta del inicio: tocar Tecámac o Temascalapa abre aquí su ficha (Tecámac, con sus 12 pueblos tocables) */
    window.FocineMapa = {
      abrir: function (id) {
        if (!NOMBRE[id]) return;
        cargar(); elegir(id);
        var mov = !(window.FocineAnimaciones && /nada|pocas/.test(FocineAnimaciones.nivel ? FocineAnimaciones.nivel() : ''));
        var destino = innerWidth < 900 && panel ? panel : caja;     /* en teléfono la ficha está debajo del mapa: se va directo a ella */
        if (!destino.style.scrollMarginTop) destino.style.scrollMarginTop = (((document.querySelector('.site-header') || {}).offsetHeight) || 70) + 16 + 'px';
        destino.scrollIntoView({ block: 'start', behavior: mov ? 'smooth' : 'auto' });
        setTimeout(function () { var f = panel && panel.querySelector('h3'); if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); } }, mov ? 700 : 0);
      }
    };
    caja.addEventListener('keydown', function (e) {
      var t = e.target.closest('svg [data-mun]');
      if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); elegir(t.getAttribute('data-mun')); }
    });
    /* al pasar el mouse por un municipio se ilumina también su nombre */
    caja.addEventListener('mouseover', function (e) {
      var t = e.target.closest && e.target.closest('path.mun'); if (!t) return;
      var id = t.getAttribute('data-mun');
      Array.prototype.forEach.call(caja.querySelectorAll('[data-et]'), function (el) { el.classList.toggle('is-hover', el.getAttribute('data-et') === id); });
    });
    caja.addEventListener('mouseleave', function () { Array.prototype.forEach.call(caja.querySelectorAll('[data-et].is-hover'), function (el) { el.classList.remove('is-hover'); }); });
  })();

  /* ---------- 16. avisar con voz el cambio de modo (para lectores de pantalla) ---------- */
  (function avisoModo() {
    var vivo = document.createElement('p');
    vivo.className = 'visually-hidden';
    vivo.setAttribute('aria-live', 'polite');
    document.body.appendChild(vivo);
    var antes = html.getAttribute('data-mode');
    new MutationObserver(function () {
      var m = html.getAttribute('data-mode');
      if (m === antes) return;
      antes = m;
      vivo.textContent = m === 'digital' ? 'Modo Digital activado' : 'Modo Antiguo activado';
    }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
  })();

  /* ---------- 17. el sitio se puede instalar y abre sin internet (usa sw.js, junto a index.html) ---------- */
  (function sinInternet() {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        setTimeout(function () {
          var sw = reg.active || navigator.serviceWorker.controller;
          if (!sw) return;
          var urls = [location.href.split('#')[0]];
          try { performance.getEntriesByType('resource').forEach(function (r) { urls.push(r.name); }); } catch (e) {}
          sw.postMessage({ tipo: 'guardar', urls: urls });
        }, 6000);
      }).catch(function () {});
    });
  })();

  /* ======================================================================
     MEJORAS DE DISEÑO (ideas 2 a 18)
     ====================================================================== */
  var datosMuseo = (typeof museoData !== 'undefined' && museoData) || window.museoData || null;
  var ROMANOS_P = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function escP(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }

  /* Iconos propios del valle: un solo grosor de línea, en una cuadrícula de 24 */
  var ICONO = {
    piramide: '<path d="M2.5 20h19M5 20l3-4h8l3 4M8 16l2-3.5h4L16 16M10 12.5l1.2-2.5h1.6l1.2 2.5M11.2 10V7.5h1.6V10"/>',
    iglesia: '<path d="M12 2.5v3M10.5 4h3M8.5 10l3.5-4.5 3.5 4.5M8.5 10v10.5h7V10M4 20.5v-6l4.5-3M20 20.5v-6l-4.5-3M3 20.5h18M11 20.5v-3.5a1 1 0 0 1 2 0v3.5"/>',
    maguey: '<path d="M12 20.5V9M12 20.5c-1.2-4.5-4-8-8-10 1.6 3.4 2.6 6.6 3 10M12 20.5c1.2-4.5 4-8 8-10-1.6 3.4-2.6 6.6-3 10M12 20.5c-.6-3.6-2.3-6.6-4.6-8.4M12 20.5c.6-3.6 2.3-6.6 4.6-8.4M12 9l-1.2-6.5M12 9l1.2-6.5M3 20.5h18"/>',
    camara: '<rect x="3" y="7" width="18" height="13" rx="1.5"/><path d="M8 7l1.5-2.5h5L16 7"/><circle cx="12" cy="13.5" r="3.6"/><circle cx="12" cy="13.5" r="1.2"/><path d="M5.5 9.8h1.5"/>',
    proyector: '<circle cx="7" cy="6.5" r="3"/><circle cx="14.5" cy="6.5" r="3"/><rect x="3.5" y="11" width="13" height="8" rx="1.2"/><path d="M16.5 13.2l4.5-2v7.6l-4.5-2M6 19v2M14 19v2"/>',
    casete: '<rect x="2.5" y="5.5" width="19" height="13" rx="1.6"/><rect x="5.5" y="8" width="13" height="5.5" rx="2.75"/><circle cx="8.8" cy="10.75" r="1.3"/><circle cx="15.2" cy="10.75" r="1.3"/><path d="M6.5 18.5l1.5-2.6h8l1.5 2.6"/>',
    vela: '<path d="M9.5 21h5M10 21V11h4v10M12 11V9.5"/><path d="M12 9.5c-1.6-1.4-1.6-3.2 0-6 1.6 2.8 1.6 4.6 0 6z"/>',
    sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
    pan: '<path d="M3.5 15.5c0-4.2 3.8-7.5 8.5-7.5s8.5 3.3 8.5 7.5c0 1.4-1 2.5-2.4 2.5H5.9c-1.4 0-2.4-1.1-2.4-2.5z"/><path d="M8.5 9.5c.8 1.6.8 3.4 0 5M12 8.5v6M15.5 9.5c-.8 1.6-.8 3.4 0 5"/>',
    burro: '<path d="M8.5 3.5l1.6 5M15.5 3.5l-1.6 5M9.6 8.4c-2.4.9-3.6 3.4-3 6.4l.9 4.2c.3 1.4 1.4 2.4 2.8 2.4h3.4c1.4 0 2.5-1 2.8-2.4l.9-4.2c.6-3-.6-5.5-3-6.4a5.4 5.4 0 0 0-4.8 0z"/><circle cx="10" cy="13" r=".5"/><circle cx="14" cy="13" r=".5"/><path d="M10.5 18.2h3"/>',
    campana: '<path d="M12 3v1.8M6 17h12l-1.4-2.2V10a4.6 4.6 0 0 0-9.2 0v4.8z"/><path d="M10.2 19.5a1.9 1.9 0 0 0 3.6 0M4.5 21h15"/>',
    jarro: '<path d="M7 5h10M8 5c0 2-1.5 2.6-1.5 5.5 0 5 1.8 9 5.5 9s5.5-4 5.5-9C17.5 7.6 16 7 16 5"/><path d="M17.3 9.5c2.2 0 3.2 1.2 3.2 2.8s-1.2 2.9-3.6 3.1M7.5 12h9"/>',
    pinata: '<path d="M12 2.5l1.6 5.4 5.6-2-3.5 4.6 4.8 3.2-5.7.4 .8 5.6L12 15.6l-3.6 4.1.8-5.6-5.7-.4 4.8-3.2-3.5-4.6 5.6 2z"/><circle cx="12" cy="11.2" r="1.6"/>',
    voz: '<path d="M4 10v4h3l4.5 4V6L7 10H4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/>',
    ojo: '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>',
    oido: '<path d="M7 9a5 5 0 0 1 10 0c0 3.5-3.5 4-3.5 7.5a2.5 2.5 0 0 1-5 0"/><path d="M10 9.5a2 2 0 0 1 4 0M3.5 3.5l17 17"/>',
    mano: '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v7M14 10.5V6a1.5 1.5 0 0 1 3 0v8c0 4-2.5 7-6.5 7-3 0-4.5-1.5-6-4l-1.6-3a1.4 1.4 0 0 1 2.3-1.6L8 15"/>',
    letras: '<path d="M3.5 18L8 6l4.5 12M5.2 13.5h5.6M14 18v-7.5M14 13.5c0-1.9 1.4-3.2 3.2-3.2s3.3 1.3 3.3 3.2V18M20.5 15.5h-4.3c-1.3 0-2.2.7-2.2 1.3"/>',
    paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.5-1.8-1.5-3s1-2 2.3-2H17a4 4 0 0 0 4-4c0-3.9-4-7-9-7z"/><circle cx="7.5" cy="11" r="1.2"/><circle cx="10" cy="7" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
    calma: '<path d="M3 12h3l2-4 3 8 2-5 2 3h6"/>',
    foco: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 14h18"/>',
    mayores: '<circle cx="10" cy="5" r="2.2"/><path d="M10 8v6l-3 7M10 14l3 7M7 11h6M17 9v12M15 9h4"/>'
  };
  function svgIcono(nombre, extra) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"' + (extra || '') + '>' + (ICONO[nombre] || '') + '</svg>';
  }

  /* ---------- 2. adelanto en video de la sala (aparece solo si el video existe) ---------- */
  (function adelanto() {
    var f = document.getElementById('ppAdelanto');
    if (!f || !f.getAttribute('data-video')) return;
    var listo = false;
    function preparar() {
      if (listo) return; listo = true;
      var v = document.createElement('video');
      v.muted = true; v.loop = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.preload = 'metadata';
      if (f.getAttribute('data-poster')) v.poster = f.getAttribute('data-poster');
      v.setAttribute('aria-label', 'Recorrido de diez segundos por la sala, sin sonido');
      v.addEventListener('loadedmetadata', function () {
        f.hidden = false;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'pp-adelanto__btn';
        f.appendChild(b);
        var mover = nivel() >= 2;
        function pintar() { var p = v.paused; b.setAttribute('aria-label', p ? 'Reproducir el recorrido' : 'Pausar el recorrido'); b.innerHTML = p ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>' : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; }
        b.addEventListener('click', function () { if (v.paused) { v.play().catch(function () {}); f.classList.add('es-manual'); } else { v.pause(); f.classList.add('es-pausado'); } pintar(); });
        v.addEventListener('play', pintar); v.addEventListener('pause', pintar);
        pintar();
        if (mover && 'IntersectionObserver' in window) {
          new IntersectionObserver(function (es) {
            es.forEach(function (e) {
              if (f.classList.contains('es-pausado')) return;
              if (e.isIntersecting) v.play().catch(function () {}); else v.pause();
            });
          }, { threshold: 0.35 }).observe(f);
        }
      });
      v.addEventListener('error', function () { f.hidden = true; });
      v.src = f.getAttribute('data-video');
      f.insertBefore(v, f.firstChild);
    }
    if ('IntersectionObserver' in window) {
      var o = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { o.disconnect(); preparar(); } }, { rootMargin: '600px 0px' });
      o.observe(document.getElementById('salas') || f);
    } else preparar();
  })();

  /* ---------- 4. un museo para todas las personas: iconos y botón del menú de accesibilidad ---------- */
  (function acceso() {
    var ICP = { 'ceguera': 'voz', 'baja visión': 'ojo', 'sordera o baja audición': 'oido', 'discapacidad motora': 'mano', 'dislexia': 'letras',
      'daltonismo': 'paleta', 'sensible al movimiento': 'calma', 'concentración': 'foco', 'personas mayores': 'mayores' };
    Array.prototype.forEach.call(document.querySelectorAll('#ppPerfiles li'), function (li) {
      var b = li.querySelector('b'); if (!b || li.querySelector('svg')) return;
      var POR_PERFIL = { ceguera: 'voz', vision: 'ojo', sordera: 'oido', motora: 'mano', dislexia: 'letras', daltonismo: 'paleta', movimiento: 'calma', concentracion: 'foco', mayores: 'mayores' };
      var k = POR_PERFIL[li.getAttribute('data-perfil')] || ICP[b.textContent.trim().toLowerCase()];
      if (k) (li.querySelector('.pp-perfil-btn') || li).insertAdjacentHTML('afterbegin', '<span class="pp-perfil__ico">' + svgIcono(k) + '</span>');
    });
    var btn = document.getElementById('ppAbrirAcceso');
    if (btn) btn.addEventListener('click', function () {
      if (window.FocineA11y && typeof window.FocineA11y.abrir === 'function') { window.FocineA11y.abrir(); return; }
      var l = document.getElementById('a11yLauncher') || document.querySelector('.a11y-launcher');
      if (l) { l.click(); l.focus(); }
    });
  })();

  /* ---------- 6. cambio de modo como el iris de una cámara (o un barrido de película) ---------- */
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
  })();

  /* ---------- 9. iconos propios en Territorios, el archivo y las fiestas ---------- */
  (function iconos() {
    var T = { teotihuacan: 'piramide', tecamac: 'iglesia', temascalapa: 'maguey' };
    Object.keys(T).forEach(function (k) {
      var b = document.querySelector('[data-territory="' + k + '"] .territory__badge');
      if (b) b.innerHTML = svgIcono(T[k]);
    });
    var A = ['camara', 'proyector', 'casete'];
    Array.prototype.forEach.call(document.querySelectorAll('.acervo-card .icon'), function (s, i) { if (A[i]) s.innerHTML = svgIcono(A[i]); });
    var F = [[/candelaria/i, 'vela'], [/equinoccio/i, 'sol'], [/cocol/i, 'pan'], [/burro/i, 'burro'], [/san mart[ií]n/i, 'campana'], [/pulque/i, 'jarro'], [/posada|pi[ñn]ata/i, 'pinata']];
    Array.prototype.forEach.call(document.querySelectorAll('.fiesta'), function (li) {
      var h = li.querySelector('h3'); if (!h || li.querySelector('.pp-fiesta-ico')) return;
      for (var i = 0; i < F.length; i++) if (F[i][0].test(h.textContent)) { li.insertAdjacentHTML('beforeend', '<span class="pp-fiesta-ico">' + svgIcono(F[i][1]) + '</span>'); break; }
    });
  })();

  /* ---------- 11. separadores entre secciones (línea fina con una pequeña pirámide) ---------- */
  (function separadores() {
    [['fundacion', 'linea'], ['territorios', 'linea'], ['archivo', 'linea'], ['recorrer', 'linea'], ['accesibilidad', 'linea']].forEach(function (p) {
      var s = document.getElementById(p[0]);
      if (!s || (s.previousElementSibling && s.previousElementSibling.classList.contains('pp-sep'))) return;
      var d = document.createElement('div'); d.className = 'pp-sep pp-sep--' + p[1]; d.setAttribute('aria-hidden', 'true');
      s.parentNode.insertBefore(d, s);
    });
  })();

  /* ---------- 12. índice lateral de secciones (computadora) ---------- */
  (function puntos() {
    var LISTA = [['inicio', 'Inicio'], ['fundacion', 'Las fundaciones'], ['territorios', 'Territorio'], ['historia', 'Historia'], ['fiestas', 'Fiestas'],
      ['archivo', 'El archivo'], ['recorrer', 'Cómo recorrer'], ['salas', 'Salas'], ['accesibilidad', 'Accesibilidad']];
    var secs = LISTA.filter(function (p) { return document.getElementById(p[0]); });
    if (secs.length < 4) return;
    var nav = document.createElement('nav');
    nav.className = 'pp-puntos'; nav.setAttribute('aria-label', 'Secciones de esta página');
    nav.innerHTML = '<ol>' + secs.map(function (p) { return '<li><a href="#' + p[0] + '" data-p="' + p[0] + '"><span class="pp-puntos__t">' + p[1] + '</span></a></li>'; }).join('') + '</ol>';
    document.body.appendChild(nav);
    if (!('IntersectionObserver' in window)) return;
    function activar(id) {
      Array.prototype.forEach.call(nav.querySelectorAll('a'), function (a) {
        var si = a.getAttribute('data-p') === id;
        a.classList.toggle('is-activo', si);
        if (si) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
      });
    }
    var o = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting && e.target.__pp) activar(e.target.__pp); }); }, { rootMargin: '-45% 0px -50% 0px' });
    secs.forEach(function (p) {
      var el = p[0] === 'inicio' ? (document.querySelector('.hero') || document.getElementById('inicio')) : document.getElementById(p[0]);
      if (el) { el.__pp = p[0]; o.observe(el); }
    });
    activar('inicio');
  })();

  /* ---------- 13. volver arriba, con un anillo que se llena según lo recorrido ---------- */
  (function volverArriba() {
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pp-arriba'; b.setAttribute('aria-label', 'Volver al inicio de la página');
    b.innerHTML = '<svg viewBox="0 0 48 48" aria-hidden="true"><circle class="pp-arriba__fondo" cx="24" cy="24" r="21"/><circle class="pp-arriba__anillo" cx="24" cy="24" r="21" pathLength="100"/><path class="pp-arriba__flecha" d="M24 32V17M17.5 23.5L24 17l6.5 6.5"/></svg>';
    document.body.appendChild(b);
    var anillo = b.querySelector('.pp-arriba__anillo'), pend = false;
    function pintar() {
      pend = false;
      var y = (window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : (window.scrollY || 0));
      var max = (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight, p = max > 0 ? Math.min(1, y / max) : 0;
      anillo.style.strokeDashoffset = (100 - p * 100).toFixed(1);
      var v = y > innerHeight * (innerWidth <= 640 ? 2 : 0.9);   /* en el celular aparece después de bajar un buen tramo */
      if (b.classList.contains('is-visible') !== v) b.classList.toggle('is-visible', v);
    }
    addEventListener('scroll', function () { if (!pend) { pend = true; requestAnimationFrame(pintar); } }, { passive: true });
    addEventListener('resize', pintar);
    pintar();
    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: nivel() >= 2 ? 'smooth' : 'auto' });
      var destino = document.querySelector('.site-header a, .brand');
      if (destino) setTimeout(function () { destino.focus({ preventScroll: true }); }, nivel() >= 2 ? 700 : 0);
    });
  })();

  /* ---------- 14. fiestas: la próxima, en grande, y cuántos días faltan para cada una ---------- */
  (function cuentaFiestas() {
    var lista = document.querySelectorAll('.fiesta');
    if (!lista.length) return;
    var prox = document.querySelector('.fiesta.is-next');
    Array.prototype.forEach.call(lista, function (li) {
      if (li === prox || typeof li._faltan !== 'number' || li.querySelector('.pp-faltan')) return;
      var n = li._faltan, t = n <= 0 ? 'Hoy' : n === 1 ? 'Mañana' : n < 60 ? 'En ' + n + ' días' : 'En ' + Math.round(n / 30) + ' meses';
      var body = li.querySelector('.fiesta-body'); if (body) body.insertAdjacentHTML('beforeend', '<small class="pp-faltan">' + t + '</small>');
    });
    var head = document.querySelector('#fiestas .section-head');
    if (!prox || !head || typeof prox._faltan !== 'number') return;
    var n = prox._faltan, h3 = prox.querySelector('h3'), lugar = prox.querySelector('.fiesta-body p');
    var card = document.createElement('div');
    card.className = 'pp-cuenta'; card.setAttribute('data-reveal', '');
    card.innerHTML = '<span class="pp-cuenta__t">Próxima celebración</span>' +
      '<p class="pp-cuenta__num"><b>' + (n <= 0 ? '¡Hoy!' : n) + '</b>' + (n <= 0 ? '' : '<span>' + (n === 1 ? 'día' : 'días') + '</span>') + '</p>' +
      '<p class="pp-cuenta__nombre">' + escP(h3 ? h3.textContent.trim() : '') + '</p>' +
      (lugar ? '<p class="pp-cuenta__lugar">' + escP(lugar.textContent.trim()) + '</p>' : '');
    head.appendChild(card);
    card.classList.add('is-visible');
  })();

  /* ---------- 18. imágenes: se cargan al acercarse y aparecen de borroso a nítido ---------- */
  (function imagenes() {
    var alto = innerHeight * 1.2;
    Array.prototype.forEach.call(document.querySelectorAll('main img'), function (img) {
      if (!img.hasAttribute('decoding')) img.decoding = 'async';
      if (!img.hasAttribute('loading') && img.getBoundingClientRect().top > alto) img.loading = 'lazy';
      if (img.complete && img.naturalWidth) return;
      img.classList.add('pp-difuso');
      img.addEventListener('load', function () { img.classList.add('is-nitida'); }, { once: true });
      img.addEventListener('error', function () { img.classList.remove('pp-difuso'); }, { once: true });
    });
  })();

  /* ---------- 16. impresión: dirección de la página al pie de la hoja ---------- */
  (function impresion() {
    var p = document.createElement('p');
    p.className = 'pp-solo-impresion';
    p.textContent = ((datosMuseo && datosMuseo.nombreMuseo) || 'Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán') + ' · Fundación Xilu Xahui y Fundación FADIS · ' + location.href.split('#')[0];
    document.body.appendChild(p);
  })();

  /* ---------- 9. botones que se acercan al puntero ---------- */
  if (punteroFino) {
    Array.prototype.forEach.call(document.querySelectorAll('.cta-btn'), function (b) {
      b.addEventListener('pointermove', function (e) {
        if (nivel() < 3) return;
        var r = b.getBoundingClientRect();
        b.style.setProperty('--pp-bx', ((e.clientX - (r.left + r.width / 2)) * 0.18).toFixed(1) + 'px');
        b.style.setProperty('--pp-by', ((e.clientY - (r.top + r.height / 2)) * 0.3).toFixed(1) + 'px');
      });
      b.addEventListener('pointerleave', function () { b.style.setProperty('--pp-bx', '0px'); b.style.setProperty('--pp-by', '0px'); });
    });
  }
})();