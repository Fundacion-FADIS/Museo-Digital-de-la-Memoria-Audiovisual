/* juegos/juegos-de-la-sala.js
   JUEGOS DE LA SALA (menú → "Juegos de la sala", o la tecla J)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 6522–6879).
   Comparte con otros archivos: Juegos.
   Usa de otros archivos: plantilla, limpiarTexto, esPersonaje, tipoDeObra, numeroSala, pausarRender, irAObra, pausarJugador, ESTA_TACTIL, Museo, Sonido, Conexiones, Visitas.
   Se leen siempre al día desde S3D: A11Y, Indice, Menu, Voz.
*/
SalaPartes.parte('juegos/juegos-de-la-sala', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      tipoDeObra = S3D.tipoDeObra, numeroSala = S3D.numeroSala, pausarRender = S3D.pausarRender,
      irAObra = S3D.irAObra, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido, Conexiones = S3D.Conexiones,
      Visitas = S3D.Visitas;

  /* ======================================================================
     JUEGOS DE LA SALA (menú → "Juegos de la sala", o la tecla J)
     Dinámicas lúdicas hechas con las obras que ya están colgadas en la sala,
     sin escribir nada extra en data.js:
       1. Rompecabezas: arma una foto del archivo (3×3 o 4×4).
       2. ¿De qué año es?: adivina la década de cada foto (usa el campo "anio").
       3. ¿Quién es?: une cada retrato con el nombre del personaje.
     Se juega con el dedo, el ratón o el teclado (Tab, flechas y Enter), y el
     lector en voz alta anuncia cada pregunta y cada resultado.
     Un juego aparece solo si la sala tiene material suficiente para él.
     ====================================================================== */
  var Juegos = (function () {
    var velo = null, panel = null, cuerpo = null, vivo = null, abierto = false, focoPrevio = null;

    /* ---------- material de la sala ----------
       Al abrir los juegos se elige CON QUÉ obras se juega:
         · si todavía no has visto ninguna obra de la sala → solo las de la sección donde estás;
         · si ya exploraste → las que ya viste más las de tu sección (crece mientras recorres);
         · si tu sección no alcanza para ningún juego → toda la sala, como antes.
       Mientras los juegos están cerrados (para saber si hay juegos), cuenta toda la sala. */
    var material = null, alcance = '';
    function todasLasObras() { return (Museo.obras || []).filter(function (el) { return el && el.__obra && el.__obra.item; }); }
    function obras() { return material || todasLasObras(); }
    function seccionActual(todas) {
      var p = S3D.posJugador ? S3D.posJugador() : null, mejor = null, md = Infinity;
      if (!p || typeof THREE === 'undefined' || !S3D.bloqueDe) return null;
      var v = new THREE.Vector3();
      todas.forEach(function (el) {
        if (!el.object3D) return;
        el.object3D.getWorldPosition(v);
        var d = (v.x - p.x) * (v.x - p.x) + (v.z - p.z) * (v.z - p.z);
        if (d < md) { md = d; mejor = el; }
      });
      return mejor ? S3D.bloqueDe(mejor) : null;
    }
    function elegirMaterial() {
      var todas = todasLasObras(), P = S3D.Progreso, sec = seccionActual(todas);
      var vistas = P && P.visto ? todas.filter(function (el) { return P.visto(el.__obra.item); }) : [];
      var deSec = sec == null ? [] : todas.filter(function (el) { return S3D.bloqueDe(el) === sec; });
      var pool = [];
      deSec.concat(vistas).forEach(function (el) { if (pool.indexOf(el) < 0) pool.push(el); });
      var nomSec = sec == null ? '' : (S3D.textoBloque ? limpiarTexto(S3D.textoBloque(sec)) : 'Sección ' + sec);
      material = pool;
      var d = disponibles();
      if (!pool.length || !(d.rompecabezas || d.anio || d.quien)) {
        material = null;
        alcance = 'Juega con las obras de esta sala. Al terminar puedes ir directo a la ficha de cada una.';
      } else if (vistas.length) {
        alcance = 'Juega con las obras que ya viste y las de ' + (nomSec ? 'tu sección (' + esc(nomSec) + ')' : 'tu sección') + ': ' + pool.length + ' obras. Mientras más recorras, más crece el juego.';
      } else {
        alcance = 'Juega con las obras de la sección donde estás' + (nomSec ? ' (' + esc(nomSec) + ')' : '') + '. Cuando explores más obras de la sala, también entrarán al juego.';
      }
    }
    function esAudioItem(it) { return String(it.tipo || '').toLowerCase() === 'audio'; }
    function fotos() {
      return obras().filter(function (el) { var it = el.__obra.item; return tipoDeObra(it) === 'imagen' && !esAudioItem(it) && it.url; });
    }
    function anioDe(it) { var m = String(it.anio || '').match(/(1[89]\d\d|20\d\d)/); return m ? parseInt(m[1], 10) : null; }
    function fotosConAnio() { return fotos().filter(function (el) { return anioDe(el.__obra.item) != null; }); }
    function retratos() {
      var vistos = {};
      return obras().filter(function (el) {
        var it = el.__obra.item, n = limpiarTexto(it.titulo || it.nombre);
        if (!esPersonaje(it) || !it.url || !n || vistos[n]) return false;
        vistos[n] = true; return true;
      });
    }
    function disponibles() {
      return {
        rompecabezas: fotos().length >= 1,
        anio: fotosConAnio().length >= 1,
        quien: retratos().length >= 3
      };
    }
    function hay() { var d = disponibles(); return d.rompecabezas || d.anio || d.quien; }

    /* ---------- utilidades ---------- */
    function mezclar(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function esc(t) { return String(t == null ? '' : t).replace(/[&<>"]/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]; }); }
    function cssUrl(u) { return 'url("' + String(u).replace(/["\\\n]/g, function (c) { return '\\' + c; }) + '")'; }
    function decir(t, ya) {
      if (vivo) { vivo.textContent = ''; setTimeout(function () { vivo.textContent = t; }, 30); }
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') { if (ya && S3D.Voz.decirYa) S3D.Voz.decirYa(t); else S3D.Voz.anunciar(t); }
    }
    function enfocar(sel) { setTimeout(function () { var e = panel && panel.querySelector(sel); if (e && abierto) e.focus({ preventScroll: true }); }, 60); }
    function titulo(it) { return limpiarTexto(it.titulo || it.nombre) || 'Sin título'; }
    /* EDAD (del cuestionario de bienvenida; solo el grupo, nunca los años): adapta los juegos
         · niño: el rompecabezas empieza con 2×2 (4 piezas)
         · mayor: «¿Quién es?» se vuelve «¿Lo reconoces?», sin contar aciertos ni puntaje: es para recordar con calma */
    function etapa() { try { var e = localStorage.getItem('focine-etapa') || ''; return /^(nino|adolescente|adulto|mayor)$/.test(e) ? e : ''; } catch (x) { return ''; } }
    function calma() { return etapa() === 'mayor' && qz && qz.tipo === 'quien'; }

    /* ---------- vista de inicio: elegir juego ---------- */
    var ICONOS = {
      rompecabezas: '<path d="M9 3h3a2 2 0 1 1 4 0h3v5a2 2 0 1 0 0 4v5h-5a2 2 0 1 1-4 0H5v-5a2 2 0 1 0 0-4V3h4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      anio: '<rect x="3.5" y="5" width="17" height="15" rx="2" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><text x="12" y="17.5" text-anchor="middle" font-size="6.5" font-weight="700" fill="currentColor">19··</text>',
      quien: '<circle cx="12" cy="9" r="3.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M5 20c1-4 3.8-6 7-6s6 2 7 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="M18.5 3.5v3M17 5h3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>'
    };
    function inicio() {
      var d = disponibles();
      var juegos = [
        ['rompecabezas', 'Rompecabezas', 'Arma una foto del archivo pieza por pieza.', d.rompecabezas, material ? 'Aquí todavía no hay fotos: explora más obras.' : 'Esta sala todavía no tiene fotos.'],
        ['anio', '¿De qué año es?', 'Mira la foto y adivina de qué década es.', d.anio, material ? 'Las fotos que tienes cerca no tienen año: explora más obras.' : 'Las fotos de esta sala todavía no tienen año.'],
        etapa() === 'mayor' ? ['quien', '¿Lo reconoces?', 'Mira cada retrato con calma y recuerda quién es. Sin prisa y sin puntaje.', d.quien,
          material ? 'Hacen falta tres personajes con retrato: conoce a más personas de la sala.' : 'Hacen falta al menos tres personajes con retrato.'] :
        ['quien', '¿Quién es?', 'Une cada retrato con el nombre de su personaje.', d.quien, material ? 'Hacen falta tres personajes con retrato: conoce a más personas de la sala.' : 'Hacen falta al menos tres personajes con retrato.']
      ];
      cuerpo.innerHTML = '<p class="mm-juego__intro">' + (alcance || 'Juega con las obras de esta sala. Al terminar puedes ir directo a la ficha de cada una.') + '</p>' +
        '<ul class="mm-juego__menu">' + juegos.map(function (j) {
          return '<li><button type="button" class="mm-juego__opcion" data-j="' + j[0] + '"' + (j[3] ? '' : ' disabled') + '>' +
            '<span class="mm-juego__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30">' + ICONOS[j[0]] + '</svg></span>' +
            '<span class="mm-juego__txt"><b>' + j[1] + '</b><small>' + (j[3] ? j[2] : j[4]) + '</small></span></button></li>';
        }).join('') + '</ul>';
      enfocar('.mm-juego__opcion:not([disabled])');
    }

    /* ---------- 1. rompecabezas ---------- */
    var rc = null;
    function rompecabezas(n, el) {
      var lista = fotos(); if (!lista.length) return inicio();
      if (!el) {
        /* se prefiere una foto distinta a la anterior */
        var otras = lista.filter(function (x) { return !rc || x !== rc.el; });
        el = (otras.length ? otras : lista)[Math.floor(Math.random() * (otras.length || lista.length))];
      }
      n = n || (rc && rc.n) || (etapa() === 'nino' ? 2 : 3);
      var it = el.__obra.item;
      cuerpo.innerHTML = plantilla('tpl-juego-cargando');
      var img = new Image();
      img.onload = function () { if (abierto) armar(n, el, img.naturalWidth / img.naturalHeight || 1); };
      img.onerror = function () { if (abierto) armar(n, el, 1); };
      img.src = it.url;
    }
    function armar(n, el, ratio) {
      var it = el.__obra.item, total = n * n;
      ratio = Math.max(0.62, Math.min(1.6, ratio));
      var orden = [];
      for (var i = 0; i < total; i++) orden.push(i);
      /* bien revuelto: al menos dos tercios de las piezas fuera de su lugar */
      do { orden = mezclar(orden); } while (orden.filter(function (v, k) { return v !== k; }).length < Math.ceil(total * 2 / 3));
      rc = { n: n, el: el, orden: orden, sel: -1, movs: 0, listo: false };
      cuerpo.innerHTML =
        '<div class="mm-juego__barra"><button type="button" class="mm-juego__volver" data-a="inicio">← Juegos</button>' +
          '<div class="mm-juego__nivel" role="group" aria-label="Dificultad">' +
            (etapa() === 'nino' || n === 2 ? '<button type="button" data-a="n2" aria-pressed="' + (n === 2) + '">Muy fácil · 2×2</button>' : '') +
            '<button type="button" data-a="n3" aria-pressed="' + (n === 3) + '">Fácil · 3×3</button>' +
            '<button type="button" data-a="n4" aria-pressed="' + (n === 4) + '">Difícil · 4×4</button></div></div>' +
        '<p class="mm-juego__instr">Toca una pieza y luego otra para cambiarlas de lugar. ' + (ESTA_TACTIL ? '' : 'Con teclado: muévete con las flechas y usa Enter. ') +
          'Cada pieza tiene un número: ordénalas del 1 al ' + total + '.</p>' +
        '<div class="mm-rc-zona"><div class="mm-rc" role="grid" aria-label="Rompecabezas de ' + esc(titulo(it)) + '" style="--rc-n:' + n + ';--rc-r:' + ratio + '"></div>' +
          '<figure class="mm-rc-modelo" hidden><img alt="" src=""><figcaption>Así se ve completa</figcaption></figure></div>' +
        '<p class="mm-juego__estado" aria-hidden="true"></p>' +
        '<div class="mm-juego__acciones"><button type="button" data-a="modelo" aria-pressed="false">Ver la foto completa</button>' +
          '<button type="button" data-a="otra">Otra foto</button></div>';
      cuerpo.querySelector('.mm-rc-modelo img').src = it.url;
      pintarRc();
      decir('Rompecabezas de ' + titulo(it) + '. ' + total + ' piezas revueltas. Ordénalas del 1 al ' + total + '.');
      enfocar('.mm-rc__pieza');
    }
    function pintarRc(foco) {
      var caja = cuerpo.querySelector('.mm-rc'); if (!caja) return;
      var n = rc.n, it = rc.el.__obra.item, filas = [];
      caja.textContent = '';
      for (var f = 0; f < n; f++) {
        var fila = document.createElement('div'); fila.setAttribute('role', 'row'); fila.className = 'mm-rc__fila';
        for (var c = 0; c < n; c++) {
          var lugar = f * n + c, pieza = rc.orden[lugar];
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'mm-rc__pieza' + (rc.sel === lugar ? ' is-sel' : '') + (pieza === lugar ? ' is-bien' : '');
          b.setAttribute('role', 'gridcell');
          b.dataset.l = lugar;
          b.tabIndex = (foco != null ? foco === lugar : lugar === 0) ? 0 : -1;
          b.style.backgroundImage = cssUrl(it.url);
          b.style.backgroundSize = (n * 100) + '% ' + (n * 100) + '%';
          b.style.backgroundPosition = (n > 1 ? (pieza % n) / (n - 1) * 100 : 0) + '% ' + (n > 1 ? Math.floor(pieza / n) / (n - 1) * 100 : 0) + '%';
          b.setAttribute('aria-label', 'Pieza ' + (pieza + 1) + ', en el lugar ' + (lugar + 1) + (pieza === lugar ? ', en su sitio' : '') + (rc.sel === lugar ? ', elegida' : ''));
          b.innerHTML = '<span aria-hidden="true">' + (pieza + 1) + '</span>';
          if (rc.listo) b.disabled = true;
          fila.appendChild(b);
        }
        caja.appendChild(fila);
      }
      var bien = rc.orden.filter(function (v, k) { return v === k; }).length;
      var est = cuerpo.querySelector('.mm-juego__estado');
      if (est) est.textContent = rc.movs + (rc.movs === 1 ? ' movimiento' : ' movimientos') + ' · ' + bien + ' de ' + (n * n) + ' piezas en su sitio';
      if (foco != null) { var p = caja.querySelector('[data-l="' + foco + '"]'); if (p) p.focus({ preventScroll: true }); }
    }
    function tocarPieza(lugar) {
      if (!rc || rc.listo) return;
      if (rc.sel < 0) { rc.sel = lugar; Sonido.ui(); pintarRc(lugar); decir('Elegiste la pieza ' + (rc.orden[lugar] + 1) + '. Ahora elige con cuál cambiarla.', true); return; }
      if (rc.sel === lugar) { rc.sel = -1; pintarRc(lugar); decir('Pieza soltada.', true); return; }
      var a = rc.sel, t = rc.orden[a]; rc.orden[a] = rc.orden[lugar]; rc.orden[lugar] = t;
      rc.sel = -1; rc.movs++;
      Sonido.ui();
      var bien = rc.orden.every(function (v, k) { return v === k; });
      if (bien) { rc.listo = true; pintarRc(); terminadoRc(); return; }
      pintarRc(lugar);
      decir('Cambiadas. Pieza ' + (rc.orden[lugar] + 1) + ' en el lugar ' + (lugar + 1) + (rc.orden[lugar] === lugar ? ', en su sitio.' : '.'), true);
    }
    function terminadoRc() {
      var it = rc.el.__obra.item;
      var caja = cuerpo.querySelector('.mm-rc'); if (caja) caja.classList.add('is-completo');
      var m = cuerpo.querySelector('.mm-rc-modelo'); if (m) m.hidden = true;
      var acc = cuerpo.querySelector('.mm-juego__acciones');
      acc.innerHTML = '<p class="mm-juego__logro"><b>¡Lo armaste!</b> ' + rc.movs + ' movimientos. Es «' + esc(titulo(it)) + '»' + (it.anio ? ', ' + esc(limpiarTexto(it.anio)) : '') + '.</p>' +
        '<button type="button" class="is-principal" data-a="ficha">Ver su ficha en la sala</button><button type="button" data-a="otra">Otra foto</button>';
      decir('¡Lo armaste en ' + rc.movs + ' movimientos! Es ' + titulo(it) + '. Puedes ver su ficha en la sala o jugar con otra foto.');
      enfocar('[data-a="ficha"]');
    }
    function moverFoco(lugar, tecla) {
      var n = rc.n, f = Math.floor(lugar / n), c = lugar % n;
      if (tecla === 'ArrowLeft') c = Math.max(0, c - 1);
      else if (tecla === 'ArrowRight') c = Math.min(n - 1, c + 1);
      else if (tecla === 'ArrowUp') f = Math.max(0, f - 1);
      else if (tecla === 'ArrowDown') f = Math.min(n - 1, f + 1);
      else if (tecla === 'Home') c = 0;
      else if (tecla === 'End') c = n - 1;
      var nuevo = f * n + c;
      Array.prototype.forEach.call(cuerpo.querySelectorAll('.mm-rc__pieza'), function (b) { b.tabIndex = +b.dataset.l === nuevo ? 0 : -1; });
      var p = cuerpo.querySelector('.mm-rc__pieza[data-l="' + nuevo + '"]'); if (p) p.focus({ preventScroll: true });
    }

    /* ---------- 2 y 3. preguntas con tres opciones ---------- */
    var qz = null;
    function decada(a) { return Math.floor(a / 10) * 10; }
    function preparar(tipo) {
      var preguntas = [];
      if (tipo === 'anio') {
        var lista = mezclar(fotosConAnio()).slice(0, 5);
        var todas = {}; fotosConAnio().forEach(function (el) { todas[decada(anioDe(el.__obra.item))] = true; });
        lista.forEach(function (el) {
          var it = el.__obra.item, ok = decada(anioDe(it));
          /* distractores: otras décadas de la sala o las vecinas, dentro de 1900-1990 */
          var cand = Object.keys(todas).map(Number).filter(function (d) { return d !== ok; });
          [-20, -10, 10, 20, -30, 30].forEach(function (k) { var d = ok + k; if (d >= 1900 && d <= 1990 && cand.indexOf(d) < 0) cand.push(d); });
          var malas = mezclar(cand).slice(0, 2);
          preguntas.push({
            el: el, img: it.url, pregunta: '¿De qué década es esta foto?', pie: titulo(it),
            opciones: mezclar([ok].concat(malas)).map(function (d) { return { t: 'Década de ' + d, ok: d === ok }; }),
            dato: 'Es de ' + limpiarTexto(it.anio) + '.'
          });
        });
      } else {
        var gente = retratos(), elegidos = mezclar(gente).slice(0, 5);
        elegidos.forEach(function (el) {
          var it = el.__obra.item, nombre = titulo(it);
          var otros = mezclar(gente.filter(function (x) { return x !== el; })).slice(0, 2).map(function (x) { return titulo(x.__obra.item); });
          var rol = limpiarTexto(it.rol), vida = limpiarTexto(it.vida || it.anio);
          preguntas.push({
            el: el, img: it.url, pregunta: '¿Quién es?', pie: '',
            opciones: mezclar([nombre].concat(otros)).map(function (t) { return { t: t, ok: t === nombre }; }),
            dato: nombre + (rol ? ': ' + rol : '') + (vida ? ' (' + vida + ')' : '') + '.'
          });
        });
      }
      qz = { tipo: tipo, preguntas: preguntas, i: 0, puntos: 0, respondida: false };
      pregunta();
    }
    function pregunta() {
      var q = qz.preguntas[qz.i], total = qz.preguntas.length;
      var nombreJuego = qz.tipo === 'anio' ? '¿De qué año es?' : calma() ? '¿Lo reconoces?' : '¿Quién es?';
      qz.respondida = false;
      cuerpo.innerHTML =
        '<div class="mm-juego__barra"><button type="button" class="mm-juego__volver" data-a="inicio">← Juegos</button>' +
          '<span class="mm-juego__paso">' + nombreJuego + ' · ' + (qz.i + 1) + ' de ' + total + (calma() ? '' : ' · ' + qz.puntos + (qz.puntos === 1 ? ' acierto' : ' aciertos')) + '</span></div>' +
        '<figure class="mm-qz__foto' + (qz.tipo === 'quien' ? ' es-retrato' : '') + '"><img alt="" src=""></figure>' +
        '<p class="mm-qz__pregunta">' + esc(q.pregunta) + (q.pie ? ' <span>«' + esc(q.pie) + '»</span>' : '') + '</p>' +
        '<div class="mm-qz__opciones" role="group" aria-label="Opciones">' + q.opciones.map(function (o, k) {
          return '<button type="button" class="mm-qz__op" data-o="' + k + '">' + esc(o.t) + '</button>';
        }).join('') + '</div>' +
        '<p class="mm-qz__res" aria-hidden="true"></p><div class="mm-juego__acciones"></div>';
      var im = cuerpo.querySelector('.mm-qz__foto img');
      im.src = q.img;
      im.alt = qz.tipo === 'quien' ? 'Retrato de un personaje de la sala' : 'Foto: ' + q.pie;
      decir(nombreJuego + '. Pregunta ' + (qz.i + 1) + ' de ' + total + '. ' + q.pregunta + (q.pie ? ' Foto: ' + q.pie + '.' : '') +
        ' Opciones: ' + q.opciones.map(function (o) { return o.t; }).join(', ') + '.');
      enfocar('.mm-qz__op');
    }
    function responder(k) {
      if (!qz || qz.respondida) return;
      var q = qz.preguntas[qz.i], o = q.opciones[k];
      qz.respondida = true;
      if (o.ok) qz.puntos++;
      Sonido.ui();
      Array.prototype.forEach.call(cuerpo.querySelectorAll('.mm-qz__op'), function (b, j) {
        b.disabled = true;
        if (q.opciones[j].ok) b.classList.add('is-bien');
        else if (j === k) b.classList.add('is-mal');
        if (q.opciones[j].ok) b.setAttribute('aria-label', b.textContent + ', respuesta correcta');
      });
      var res = calma() ? (o.ok ? '¡Así es! ' : 'Es ') + q.dato : (o.ok ? '¡Bien! ' : 'Casi. ') + q.dato;
      cuerpo.querySelector('.mm-qz__res').textContent = res;
      cuerpo.querySelector('.mm-qz__res').classList.add(o.ok ? 'is-bien' : 'is-mal');
      var ultima = qz.i >= qz.preguntas.length - 1;
      cuerpo.querySelector('.mm-juego__acciones').innerHTML =
        '<button type="button" class="is-principal" data-a="' + (ultima ? 'fin' : 'sig') + '">' + (ultima ? 'Ver resultado' : 'Siguiente') + '</button>' +
        '<button type="button" data-a="ficha-q">Ver su ficha en la sala</button>';
      decir(res, true);
      enfocar('[data-a="sig"], [data-a="fin"]');
    }
    function finQz() {
      var total = qz.preguntas.length, p = qz.puntos;
      if (calma()) {
        var fr = 'Viste a ' + total + ' personas de la sala. Si quieres saber más de alguna, abre su ficha: ahí está su historia.';
        cuerpo.innerHTML = '<div class="mm-juego__barra"><button type="button" class="mm-juego__volver" data-a="inicio">← Juegos</button></div>' +
          '<div class="mm-qz__fin"><p>' + fr + '</p></div>' +
          '<div class="mm-juego__acciones"><button type="button" class="is-principal" data-a="otra-vez">Ver otros retratos</button><button type="button" data-a="inicio">Otros juegos</button></div>';
        decir(fr); enfocar('[data-a="otra-vez"]');
        return;
      }
      var frase = p === total ? '¡Perfecto! Conoces muy bien esta sala.' : p >= total / 2 ? '¡Muy bien! Ya conoces buena parte de la sala.' : 'Recorre la sala y vuelve a intentarlo: cada ficha tiene la respuesta.';
      cuerpo.innerHTML = '<div class="mm-juego__barra"><button type="button" class="mm-juego__volver" data-a="inicio">← Juegos</button></div>' +
        '<div class="mm-qz__fin"><p class="mm-qz__marcador"><b>' + p + '</b> de ' + total + '</p><p>' + frase + '</p></div>' +
        '<div class="mm-juego__acciones"><button type="button" class="is-principal" data-a="otra-vez">Jugar otra vez</button><button type="button" data-a="inicio">Otros juegos</button></div>';
      decir('Resultado: ' + p + ' de ' + total + '. ' + frase);
      enfocar('[data-a="otra-vez"]');
    }

    /* ---------- ventana ---------- */
    function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }
    function crear() {
      estilos();
      velo = document.createElement('div');
      velo.className = 'mm-juego-velo';
      velo.addEventListener('click', cerrar);
      document.body.appendChild(velo);
      panel = document.createElement('section');
      panel.className = 'mm-juego';
      panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'mm-juego-t');
      panel.innerHTML = plantilla('tpl-juegos');
      document.body.appendChild(panel);
      cuerpo = panel.querySelector('.mm-juego__cuerpo');
      vivo = panel.querySelector('.mm-juego__vivo');
      panel.querySelector('.mm-juego__cab p').textContent = 'Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0);
      panel.addEventListener('click', function (e) {
        if (e.target.closest('.mm-juego__cerrar')) { cerrar(); return; }
        var op = e.target.closest('.mm-juego__opcion');
        if (op && !op.disabled) { Sonido.ui(); var j = op.getAttribute('data-j'); if (j === 'rompecabezas') rompecabezas(); else preparar(j); return; }
        var pz = e.target.closest('.mm-rc__pieza');
        if (pz && !pz.disabled) { tocarPieza(+pz.dataset.l); return; }
        var o = e.target.closest('.mm-qz__op');
        if (o && !o.disabled) { responder(+o.getAttribute('data-o')); return; }
        var b = e.target.closest('[data-a]'); if (!b) return;
        var a = b.getAttribute('data-a');
        Sonido.ui();
        if (a === 'inicio') inicio();
        else if (a === 'n2' || a === 'n3' || a === 'n4') rompecabezas(a === 'n2' ? 2 : a === 'n3' ? 3 : 4, rc ? rc.el : null);
        else if (a === 'otra') rompecabezas(rc ? rc.n : 3);
        else if (a === 'modelo') { var m = cuerpo.querySelector('.mm-rc-modelo'); if (m) { m.hidden = !m.hidden; b.setAttribute('aria-pressed', m.hidden ? 'false' : 'true'); b.textContent = m.hidden ? 'Ver la foto completa' : 'Ocultar la foto completa'; } }
        else if (a === 'ficha' && rc) irA(rc.el);
        else if (a === 'ficha-q' && qz) irA(qz.preguntas[qz.i].el);
        else if (a === 'sig' && qz) { qz.i++; pregunta(); }
        else if (a === 'fin') finQz();
        else if (a === 'otra-vez' && qz) preparar(qz.tipo);
      });
      panel.addEventListener('keydown', function (e) {
        var pz = e.target.closest && e.target.closest('.mm-rc__pieza');
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
        else if (pz && /^(Arrow(Left|Right|Up|Down)|Home|End)$/.test(e.key)) { e.preventDefault(); moverFoco(+pz.dataset.l, e.key); }
        else if (e.key === 'Tab') {
          var f = Array.prototype.filter.call(panel.querySelectorAll('button:not([disabled])'), function (x) { return x.tabIndex !== -1 && x.offsetParent !== null; });
          if (f.length) {
            var pri = f[0], ult = f[f.length - 1];
            if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
            else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
          }
        }
        e.stopPropagation();
      });
      panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
      ['mousedown', 'touchstart', 'wheel', 'contextmenu'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
    }
    function irA(el) {
      cerrar();
      setTimeout(function () { irAObra(el, true); }, 260);
    }
    function abrir() {
      if (abierto || Museo.abierto || Museo.enPortada || !(Museo.obras || []).length) return;
      if (typeof S3D.Menu !== 'undefined') S3D.Menu.cerrar();
      if (typeof S3D.Indice !== 'undefined') S3D.Indice.cerrar();
      Conexiones.cerrarTiempo(); Visitas.cerrarRutas();
      if (!panel) crear();
      abierto = true;
      focoPrevio = document.activeElement;
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pausarJugador(true);
      pausarRender(true);                  /* la sala no se dibuja detrás del juego: ahorra batería y el juego va fluido */
      document.documentElement.classList.add('mm-juego-abierto');
      elegirMaterial();
      inicio();
      requestAnimationFrame(function () {
        if (!abierto) return;
        velo.classList.add('is-visible'); panel.classList.add('is-visible');
      });
      decir('Juegos de la sala. Elige un juego: rompecabezas, de qué año es, o quién es. Escape para cerrar.');
    }
    function cerrar() {
      if (!abierto) return;
      abierto = false;
      material = null;
      velo.classList.remove('is-visible'); panel.classList.remove('is-visible');
      document.documentElement.classList.remove('mm-juego-abierto');
      if (!Museo.abierto) pausarRender(false);
      if (!Museo.abierto && !Museo.enPortada && !(typeof S3D.Menu !== 'undefined' && S3D.Menu.abierto()) && !(typeof S3D.Indice !== 'undefined' && S3D.Indice.abierto())) pausarJugador(false);
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio) && !panel.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && S3D.Voz.detener) S3D.Voz.detener();
    }
    window.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && abierto) { e.stopPropagation(); cerrar(); }
    }, true);
    return { abrir: abrir, cerrar: cerrar, abierto: function () { return abierto; }, hay: hay, alternar: function () { if (abierto) cerrar(); else abrir(); },
      /* Mar puede abrir un juego directo («¿lo reconoces?» → quien) */
      jugar: function (j) {
        if (!abierto) abrir();
        var d = disponibles();
        /* pedido directo (Mar, «¿lo reconoces?»): si tu sección no alcanza para ese juego, se juega con toda la sala */
        if (!d[j] && material) { var antes = material; material = null; d = disponibles(); if (d[j]) alcance = 'Juega con las obras de esta sala. Al terminar puedes ir directo a la ficha de cada una.'; else material = antes; }
        if (!d[j]) return false; if (j === 'rompecabezas') rompecabezas(); else preparar(j); return true; },
      disponibles: function () { return disponibles(); } };
  })(); S3D.Juegos = Juegos;
});
