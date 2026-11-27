/* obras/conexiones.js
   CONEXIONES (sin bases de datos: todo sale de data.js)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 5700–6071).
   Comparte con otros archivos: Conexiones.
   Usa de otros archivos: plantilla, datosMuseo, limpiarTexto, esPersonaje, tipoDeObra, numeroSala, miniLienzo, irAObra, pausarJugador, cerrarModal, CONFIG, DEPURAR, Museo, Sonido.
   Se leen siempre al día desde S3D: A11Y, Visitas, DOM, Progreso, Indice, Menu, Voz.
*/
SalaPartes.parte('obras/conexiones', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, limpiarTexto = S3D.limpiarTexto,
      esPersonaje = S3D.esPersonaje, tipoDeObra = S3D.tipoDeObra, numeroSala = S3D.numeroSala,
      miniLienzo = S3D.miniLienzo, irAObra = S3D.irAObra, pausarJugador = S3D.pausarJugador,
      cerrarModal = S3D.cerrarModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, Museo = S3D.Museo, Sonido = S3D.Sonido;

  /* ======================================================================
     CONEXIONES (sin bases de datos: todo sale de data.js)
     1. "Se conocen": en cada ficha, los referentes que se mencionan en el
        texto, quién lo menciona a él y los de su mismo colectivo ("grupo").
        Al tocar uno, caminas hasta esa persona y se abre su ficha.
     2. Línea del tiempo: las obras colgadas, por década (L o el menú).
     3. Palabras del lugar: las palabras de "glosario" en data.js se pueden
        tocar dentro de la ficha y muestran su significado.
     ====================================================================== */
  var Conexiones = (function () {
    var PARTICULAS = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1, e: 1, san: 1 };
    var LETRA = 'a-z0-9';                                  /* en texto ya sin acentos */
    var red = null;                                        /* se calcula una sola vez */

    function norm(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function textoDe(item) {
      var d = item.descripcion != null ? item.descripcion : item.semblanza;
      if (Array.isArray(d)) d = d.join(' ');
      return [d, item.rol, item.cita].filter(Boolean).join(' ');
    }
    function nombreDe(item) { return limpiarTexto(item.titulo || item.nombre); }
    function escRe(t) { return t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

    /* ---------- 1. quién menciona a quién ---------- */
    function alias(nombre) {
      var t = norm(nombre).replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter(function (x) { return x && !PARTICULAS[x]; });
      var out = [];
      if (t.length >= 2) out.push(t.join(' '));
      /* "José Cirilo Morales Ramírez" → "José Morales", "Cirilo Morales", … */
      for (var i = 0; i < Math.min(2, t.length); i++) for (var j = i + 1; j < t.length; j++) out.push(t[i] + ' ' + t[j]);
      return out;
    }
    function calcularRed() {
      var personas = [], cuenta = {};
      Museo.obras.forEach(function (el) {
        if (!el.__obra || !esPersonaje(el.__obra.item)) return;
        var it = el.__obra.item, a = alias(nombreDe(it));
        a.forEach(function (x) { cuenta[x] = (cuenta[x] || 0) + 1; });
        personas.push({ el: el, item: it, alias: a });
      });
      personas.forEach(function (p) {           /* un alias que comparten dos personas (p. ej. "Romo Quezada") no sirve */
        p.alias = p.alias.filter(function (x) { return cuenta[x] === 1; });
        p.re = p.alias.length ? new RegExp('(^|[^' + LETRA + '])(' + p.alias.map(escRe).join('|') + ')(?![' + LETRA + '])') : null;
      });
      var menciona = new Map(), mencionadoPor = new Map();
      Museo.obras.forEach(function (el) {
        if (!el.__obra) return;
        var it = el.__obra.item, txt = norm(textoDe(it)).replace(/[^a-z0-9]+/g, ' ');
        var lista = [];
        personas.forEach(function (p) {
          if (p.item === it || !p.re || !p.re.test(txt)) return;
          lista.push(p);
          if (esPersonaje(it)) {
            var r = mencionadoPor.get(p.item) || [];
            r.push({ el: el, item: it }); mencionadoPor.set(p.item, r);
          }
        });
        if (lista.length) menciona.set(it, lista);
      });
      red = { personas: personas, menciona: menciona, mencionadoPor: mencionadoPor };
      if (DEPURAR) window.__mmRed = red;
      return red;
    }

    function chip(p) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'mm-red__chip';
      b.__el = p.el;
      var nombre = nombreDe(p.item) || 'Sin nombre', sec = p.el.__obra.seccion || 1;
      b.innerHTML = plantilla('tpl-red-chip');
      b.querySelector('b').textContent = nombre;
      b.querySelector('small').textContent = 'Sección ' + sec + (S3D.Progreso.visto(p.item) ? ' · ya la viste' : '');
      b.setAttribute('aria-label', 'Ir con ' + nombre + ', sección ' + sec + ', y abrir su ficha');
      var mini = miniLienzo(p.el), caja = b.querySelector('.mm-red__mini');
      if (mini) {               /* el lienzo pequeño se comparte con la lista de obras: se copia */
        var c = document.createElement('canvas'); c.width = c.height = 56;
        try { c.getContext('2d').drawImage(mini, 0, 0, 56, 56); caja.appendChild(c); } catch (e) { caja.textContent = nombre.charAt(0); }
      } else caja.textContent = nombre.charAt(0);
      return b;
    }

    function pintarRed(item) {
      var viejo = S3D.DOM.card.querySelector('.mm-red');
      if (viejo) viejo.parentNode.removeChild(viejo);
      return;                                             /* bloque "Se conocen entre ellos" QUITADO de las fichas */
      if (!esPersonaje(item)) return;                     /* solo en las fichas de personas: una foto, un video o un audio no llevan este bloque */
      if (!Museo.obras.length) return;
      if (!red) calcularRed();
      var grupos = [], vistos = new Set([item]);
      var agrega = function (titulo, gente) {
        gente = gente.filter(function (p) { if (vistos.has(p.item)) return false; vistos.add(p.item); return true; });
        if (gente.length) grupos.push([titulo, gente]);
      };
      var g = limpiarTexto(item.grupo);
      if (g) agrega(g, red.personas.filter(function (p) { return limpiarTexto(p.item.grupo) === g; }));
      agrega(esPersonaje(item) ? 'Menciona a' : 'En este texto aparece', red.menciona.get(item) || []);
      if (esPersonaje(item)) agrega('Aparece en la historia de', red.mencionadoPor.get(item) || []);
      if (!grupos.length) return;

      var sec = document.createElement('section');
      sec.className = 'mm-red';
      sec.setAttribute('aria-label', 'Personas relacionadas');
      var h = document.createElement('h4'); h.textContent = 'Se conocen entre ellos'; sec.appendChild(h);
      grupos.forEach(function (gr) {
        var p = document.createElement('p'); p.className = 'mm-red__tit'; p.textContent = gr[0]; sec.appendChild(p);
        var ul = document.createElement('div'); ul.className = 'mm-red__lista';
        gr[1].forEach(function (x) { ul.appendChild(chip(x)); });
        sec.appendChild(ul);
      });
      sec.addEventListener('click', function (e) {
        var b = e.target.closest('.mm-red__chip'); if (!b || !b.__el) return;
        var el = b.__el;
        Sonido.ui();
        cerrarModal();
        setTimeout(function () { irAObra(el, true); }, 60);
      });
      var tras = S3D.DOM.desc, t = S3D.DOM.desc.parentNode.querySelector('.mm-trans');
      if (t) tras = t;
      tras.parentNode.insertBefore(sec, tras.nextSibling);
    }

    /* ---------- 3. palabras del lugar ---------- */
    var glosa = null, pop = null, popDe = null;
    var VARIANTES = { a: 'aáàä', e: 'eéèë', i: 'iíìï', o: 'oóòö', u: 'uúùü', n: 'nñ' };
    function claseDe(ch) {
      var v = VARIANTES[norm(ch)];
      return v ? '[' + v + v.toUpperCase() + ']' : (/\s/.test(ch) ? '\\s+' : escRe(ch));
    }
    function prepararGlosario() {
      var g = datosMuseo().glosario || {}, lista = [];
      Object.keys(g).forEach(function (k) {
        var def = limpiarTexto(g[k]), pal = limpiarTexto(k);
        if (!def || !pal) return;
        lista.push({ palabra: pal, def: def, llave: norm(pal) });
      });
      if (!lista.length) { glosa = { lista: [] }; return glosa; }
      lista.sort(function (a, b) { return b.palabra.length - a.palabra.length; });   /* "arte plumario" antes que "arte" */
      var partes = lista.map(function (x) { return '(' + Array.prototype.map.call(x.palabra, claseDe).join('') + ')'; });
      var L = 'A-Za-z0-9À-ÖØ-öø-ÿ';
      glosa = { lista: lista, re: new RegExp('(^|[^' + L + '])(?:' + partes.join('|') + ')((?:e?s)?)(?![' + L + '])', 'i') };
      return glosa;
    }
    function marcar(cont) {
      if (!glosa) prepararGlosario();
      if (!glosa.lista.length) return;
      var usadas = {}, nodos = [], w = document.createTreeWalker(cont, NodeFilter.SHOW_TEXT, null);
      while (w.nextNode()) nodos.push(w.currentNode);
      nodos.forEach(function (n) {
        var resto = n;
        while (resto && resto.nodeValue) {
          var txt = resto.nodeValue, m = null, desde = 0, cual = -1;
          /* busca la primera palabra del glosario que aún no se marcó en esta ficha */
          while (desde < txt.length) {
            m = glosa.re.exec(txt.slice(desde));
            if (!m) break;
            cual = -1;
            for (var i = 0; i < glosa.lista.length; i++) if (m[i + 2] !== undefined) { cual = i; break; }
            if (cual >= 0 && !usadas[cual]) break;
            desde += m.index + m[0].length; m = null;
          }
          if (!m) break;
          usadas[cual] = true;
          var ini = desde + m.index + m[1].length, palabra = m[cual + 2] + m[glosa.lista.length + 2];
          var antes = resto.splitText(ini);           /* resto = texto previo; antes = desde la palabra */
          var despues = antes.splitText(palabra.length);
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'mm-glosa';
          b.textContent = palabra;
          b.__def = glosa.lista[cual];
          b.setAttribute('aria-expanded', 'false');
          b.setAttribute('aria-label', palabra + ': toca para ver qué significa');
          antes.parentNode.replaceChild(b, antes);
          resto = despues;
        }
      });
    }
    function cerrarPop() {
      if (!pop || pop.hidden) return;
      pop.hidden = true;
      if (popDe) { popDe.setAttribute('aria-expanded', 'false'); popDe.classList.remove('is-abierta'); }
      popDe = null;
    }
    function abrirPop(b) {
      if (popDe === b) { cerrarPop(); return; }
      cerrarPop();
      if (!pop) {
        pop = document.createElement('div');
        pop.className = 'mm-glosa-pop';
        pop.id = 'mm-glosa-pop';
        pop.setAttribute('role', 'tooltip');
        pop.innerHTML = '<b></b><p></p>';
        pop.hidden = true;
        S3D.DOM.overlay.appendChild(pop);
        S3D.DOM.overlay.addEventListener('scroll', cerrarPop, true);
        S3D.DOM.overlay.addEventListener('pointerdown', function (e) { if (!e.target.closest('.mm-glosa, .mm-glosa-pop')) cerrarPop(); });
        /* también fuera de la ficha (la vista de cerca de las maquetas usa estas mismas palabras) */
        document.addEventListener('pointerdown', function (e) { if (pop && !pop.hidden && !(e.target.closest && e.target.closest('.mm-glosa, .mm-glosa-pop'))) cerrarPop(); });
        document.addEventListener('keydown', function (e) {    /* Escape cierra primero la palabra, no la ficha */
          if (e.key === 'Escape' && pop && !pop.hidden) { e.preventDefault(); e.stopPropagation(); var b2 = popDe; cerrarPop(); if (b2) b2.focus({ preventScroll: true }); }
        }, true);
        window.addEventListener('resize', cerrarPop);
      }
      /* la palabra puede estar en la ficha o en otra ventana (maquetas): la definición va donde se vea */
      var casa = S3D.DOM.overlay && S3D.DOM.overlay.contains(b) ? S3D.DOM.overlay : document.body;
      if (pop.parentNode !== casa) casa.appendChild(pop);
      var d = b.__def;
      pop.querySelector('b').textContent = d.palabra.charAt(0).toUpperCase() + d.palabra.slice(1);
      pop.querySelector('p').textContent = d.def;
      pop.hidden = false;
      popDe = b;
      b.setAttribute('aria-expanded', 'true');
      b.setAttribute('aria-describedby', 'mm-glosa-pop');
      b.classList.add('is-abierta');
      var r = b.getBoundingClientRect(), anchoV = window.innerWidth, altoV = window.innerHeight;
      var ancho = Math.min(300, anchoV - 24);
      pop.style.width = ancho + 'px';
      var x = Math.max(12, Math.min(anchoV - ancho - 12, r.left + r.width / 2 - ancho / 2));
      pop.style.left = x + 'px';
      var alto = pop.offsetHeight, arriba = r.top - alto - 10;
      pop.classList.toggle('es-abajo', arriba < 12);
      pop.style.top = (arriba < 12 ? Math.min(altoV - alto - 12, r.bottom + 10) : arriba) + 'px';
      pop.style.setProperty('--mm-flecha', (r.left + r.width / 2 - x) + 'px');
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.decirYa(d.palabra + ': ' + d.def);
    }

    /* ---------- 2. línea del tiempo ---------- */
    var panel = null, velo = null, lista = null, abierto = false, focoPrevio = null;
    var NOMBRES = { imagen: 'Fotografía', video: 'Video', personaje: 'Nace' };
    function anioDe(item) { var m = String(item.anio || item.vida || '').match(/\b(1[89]\d\d|20\d\d)\b/); return m ? parseInt(m[1], 10) : 0; }
    function crearPanel() {
      velo = document.createElement('div');
      velo.className = 'mm-ind-velo';
      velo.addEventListener('click', cerrarTiempo);
      document.body.appendChild(velo);
      panel = document.createElement('aside');
      panel.className = 'mm-ind mm-tiempo';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Línea del tiempo');
      panel.innerHTML =
        '<header class="mm-ind__cab"><div><p class="mm-ind__eyebrow">Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '</p><h2>Línea del tiempo</h2></div>' +
          '<button type="button" class="mm-ind__cerrar" aria-label="Cerrar la línea del tiempo"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>' +
        '<p class="mm-tiempo__nota"></p>' +
        '<ul class="mm-ind__lista"></ul><p class="mm-ind__vacio mm-tiempo__sin" hidden></p>';
      document.body.appendChild(panel);
      lista = panel.querySelector('.mm-ind__lista');
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.code === 'KeyL') { e.preventDefault(); cerrarTiempo(); }
        else if (e.key === 'Tab') {
          var f = panel.querySelectorAll('button:not([disabled])');
          if (f.length) {
            var a = f[0], z = f[f.length - 1];
            if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
            else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
          }
        }
        e.stopPropagation();
      });
      panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
      /* Escape también cierra aunque el foco aún no haya entrado al panel */
      document.addEventListener('keydown', function (e) { if (abierto && e.key === 'Escape' && !panel.contains(document.activeElement)) { e.preventDefault(); cerrarTiempo(); } });
      ['mousedown', 'touchstart', 'wheel'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      panel.querySelector('.mm-ind__cerrar').addEventListener('click', cerrarTiempo);
      lista.addEventListener('click', function (e) {
        var fila = e.target.closest('li'); if (!fila || !fila.__el) return;
        cerrarTiempo();
        irAObra(fila.__el, !!e.target.closest('.mm-ind__ficha'));
      });
    }
    function pintarTiempo() {
      var filas = [], sin = 0;
      Museo.obras.forEach(function (el, i) {
        if (!el.__obra) return;
        var it = el.__obra.item, a = anioDe(it);
        if (!a) { sin++; return; }
        filas.push({ el: el, it: it, a: a, i: i, tipo: tipoDeObra(it) });
      });
      filas.sort(function (x, y) { return x.a - y.a || x.i - y.i; });
      lista.textContent = '';
      var frag = document.createDocumentFragment(), dec = null, cuenta = {};
      filas.forEach(function (f) { var d = Math.floor(f.a / 10) * 10; cuenta[d] = (cuenta[d] || 0) + 1; });
      filas.forEach(function (f) {
        var d = Math.floor(f.a / 10) * 10;
        if (d !== dec) {
          dec = d;
          var cab = document.createElement('li');
          cab.className = 'mm-ind__sec mm-tiempo__dec';
          cab.innerHTML = plantilla('tpl-ind-seccion');
          cab.querySelector('.mm-ind__sec-n').textContent = 'Década';
          cab.querySelector('.mm-ind__sec-t').textContent = 'de ' + d;
          cab.querySelector('.mm-ind__sec-a').textContent = '';   /* sin cifras de obras */
          frag.appendChild(cab);
        }
        var li = document.createElement('li'), titulo = nombreDe(f.it) || 'Sin título', visto = S3D.Progreso.visto(f.it);
        li.className = 'mm-ind__fila mm-tiempo__fila es-' + f.tipo + (visto ? ' is-vista' : '');
        li.__el = f.el;
        li.innerHTML = plantilla('tpl-tiempo-fila');
        li.querySelector('.mm-tiempo__anio').textContent = f.a;
        li.querySelector('b').textContent = titulo;
        li.querySelector('.mm-ind__meta').textContent = (f.tipo === 'personaje' ? 'Nace en ' + f.a : (NOMBRES[f.tipo] || 'Obra')) + ' · Sección ' + (f.el.__obra.seccion || 1);
        li.querySelector('.mm-ind__estado').textContent = visto ? 'Vista' : '';
        li.querySelector('.mm-ind__ir').setAttribute('aria-label', 'Ir a: ' + titulo + ', ' + f.a + (visto ? ' (ya vista)' : ''));
        li.querySelector('.mm-ind__ficha').setAttribute('aria-label', 'Abrir la ficha de: ' + titulo);
        var mini = miniLienzo(f.el);
        if (mini) li.querySelector('.mm-ind__mini').appendChild(mini);
        frag.appendChild(li);
      });
      lista.appendChild(frag);
      var ini = filas.length ? filas[0].a : 0, fin = filas.length ? filas[filas.length - 1].a : 0;
      panel.querySelector('.mm-tiempo__nota').textContent = filas.length
        ? 'Obras de ' + ini + (fin !== ini ? ' a ' + fin : '') + '. Los personajes aparecen en el año en que nacieron.'
        : 'Todavía no hay obras con año.';
      var bs = panel.querySelector('.mm-tiempo__sin');
      bs.hidden = !sin;
      bs.textContent = sin ? (sin === 1 ? 'Una obra no tiene año todavía.' : 'Algunas obras no tienen año todavía.') : '';
    }
    function abrirTiempo() {
      if (abierto || Museo.abierto || Museo.enPortada || !Museo.obras.length) return;
      S3D.Indice.cerrar(); S3D.Menu.cerrar(); S3D.Visitas.cerrarRutas();
      if (!panel) crearPanel();
      abierto = true;
      focoPrevio = document.activeElement;
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pausarJugador(true);
      pintarTiempo();
      document.documentElement.classList.add('mm-ind-abierto');
      Sonido.ui();
      requestAnimationFrame(function () {
        if (!abierto) return;
        panel.classList.add('is-visible'); velo.classList.add('is-visible');
        /* empieza a la vista la década de la primera obra pendiente */
        var p = lista.querySelector('.mm-ind__fila:not(.is-vista)');
        setTimeout(function () {
          if (!abierto) return;
          if (p && p.previousElementSibling) lista.scrollTop = Math.max(0, p.offsetTop - lista.offsetTop - 50);
          panel.querySelector('.mm-ind__cerrar').focus({ preventScroll: true });
        }, 80);
      });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Línea del tiempo. ' + panel.querySelector('.mm-tiempo__nota').textContent + ' Recorre la lista con Tabulador. Escape para cerrar.');
    }
    function cerrarTiempo() {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove('is-visible'); velo.classList.remove('is-visible');
      if (!S3D.Menu.abierto() && !S3D.Indice.abierto() && !S3D.Visitas.rutasAbierto()) document.documentElement.classList.remove('mm-ind-abierto');
      if (!Museo.abierto && !Museo.enPortada && !S3D.Menu.abierto() && !S3D.Indice.abierto()) pausarJugador(false);
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio) && !panel.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
    }

    /* ---------- estilos (con tus colores) ---------- */
    function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }

    return {
      /* se llama cada vez que la ficha muestra una obra */
      alMostrar: function (item) {
        try {
          estilos();
          cerrarPop();
          if (CONFIG.glosario !== false) {
            marcar(S3D.DOM.desc);
            if (!S3D.DOM.desc.__glosa) {
              S3D.DOM.desc.__glosa = true;
              S3D.DOM.desc.addEventListener('click', function (e) { var b = e.target.closest('.mm-glosa'); if (b) { e.preventDefault(); abrirPop(b); } });
            }
          }
          if (CONFIG.seConocen !== false) pintarRed(item);
        } catch (e) { if (DEPURAR) console.warn('[Conexiones]', e); }
      },
      /* PALABRAS DEL GLOSARIO EN OTRO TEXTO (la ficha de la vista de cerca de las maquetas, por ejemplo):
         se marcan las palabras de data.js → glosario y al tocarlas sale su definición */
      glosario: function (cont) {
        try {
          if (!cont || CONFIG.glosario === false) return;
          cerrarPop();
          marcar(cont);
          if (!cont.__glosa) {
            cont.__glosa = true;
            cont.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('.mm-glosa'); if (b) { e.preventDefault(); e.stopPropagation(); abrirPop(b); } });
            cont.addEventListener('scroll', cerrarPop);
          }
        } catch (e) { if (DEPURAR) console.warn('[Glosario]', e); }
      },
      tiempo: function () { estilos(); if (abierto) cerrarTiempo(); else abrirTiempo(); },
      cerrarTiempo: cerrarTiempo,
      tiempoAbierto: function () { return abierto; },
      /* si cambian las obras colgadas, se vuelve a calcular */
      olvidar: function () { red = null; glosa = null; }
    };
  })(); S3D.Conexiones = Conexiones;
});