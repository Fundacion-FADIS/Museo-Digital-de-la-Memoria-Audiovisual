/* navegacion/minimapa.js
   MINIMAPA
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 9424–9836).
   Comparte con otros archivos: Mapa.
   Usa de otros archivos: plantilla, FUENTES, ESTA_TACTIL, Museo.
   Se leen siempre al día desde S3D: A11Y, Progreso, Favoritas, Huellas, Voz.
*/
SalaPartes.parte('navegacion/minimapa', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo;

  /* ======================================================================
     MINIMAPA
     Plano de la sala dibujado a partir de las colisiones (muros y vitrinas),
     con tu posición, hacia dónde miras y un punto por obra (dorado = vista).
     Solo se redibuja cuando algo cambia (te mueves, giras, ves una obra):
     si estás quieto no gasta nada.
     ====================================================================== */
  var Mapa = (function () {
    var caja = null, cv = null, ctx = null, plano = null, planoVersion = -1;
    var lim = null, colores = null, coloresT = 0, ultimo = 0, visible = true;
    var planoPendiente = false, ultL = 0, ultM = null;
    var v = null, dir = null;
    var tenido = null, tenidoColor = '', tenidoVersion = -1;
    var puntos = null, puntosN = -1, puntosVersion = -1;
    var enMarcha = false, pie = null, pieTexto = '', escenaRef = null, jugadorRef = null;
    /* Estado del último dibujo: si nada de esto cambió, no se toca el lienzo */
    var ant = { S: 0, H: 0, plano: -2, col: null, n: -1, vistas: -1, mira: -2, x: 1e9, z: 1e9, a: 1e9, fav: -1, rumbo: null };
    var vistasN = 0, vistasVer = -1, vistasLista = null;
    try { visible = localStorage.getItem('focine-museo-mapa') !== 'off'; } catch (e) {}

    var coloresPrevios = null;
    function leerColores() {
      var cs = getComputedStyle(document.documentElement);
      var g = function (n, d) { return (cs.getPropertyValue(n) || '').trim() || d; };
      var nuevos = { acento: g('--mm-ocre', '#a9762f'), acento2: g('--mm-tezontle', '#c9932f'), texto: g('--mm-hueso', '#2c2013'),
        suave: g('--mm-niebla', '#6b5539'), muro: g('--mm-texto-2', '#4a3823'), fondo: g('--mm-panel-fuerte', '#f4ead0') };
      nuevos.firma = nuevos.acento + nuevos.acento2 + nuevos.texto + nuevos.muro;
      /* si los colores no cambiaron se conserva el mismo objeto: el mapa no se vuelve a pintar por nada */
      var igual = coloresPrevios && coloresPrevios.firma === nuevos.firma && coloresPrevios.suave === nuevos.suave && coloresPrevios.fondo === nuevos.fondo;
      colores = coloresPrevios = igual ? coloresPrevios : nuevos;
    }
    /* tamaño del recuadro: lo avisa el navegador cuando cambia (leerlo en cada dibujo forzaba a recalcular la página) */
    var tamCaja = null;
    function medirCaja() {
      if (tamCaja) return tamCaja;
      return { w: caja.clientWidth, h: caja.clientHeight };
    }

    /* Límites y plano de muros a partir de la rejilla de colisiones */
    function construirPlano(sis) {
      var cel = sis.cel, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity, celdas = [];
      /* dic. 2026: solo la estructura: lo que choca pero no es del edificio (plantas de afuera) no se dibuja ni agranda el mapa */
      var ocultos = sis.ocultosMapa ? sis.ocultosMapa() : null;
      sis.celdas.forEach(function (arr, clave) {
        if (!arr || !arr.length) return;
        if (ocultos) { var alguno = false; for (var q = 0; q < arr.length; q++) if (!ocultos[arr[q]]) { alguno = true; break; } if (!alguno) return; }
        var ix = Math.floor(clave / 200003) - 100000, iz = (clave % 200003) - 100000;
        celdas.push(ix, iz);
        if (ix < minX) minX = ix; if (ix > maxX) maxX = ix;
        if (iz < minZ) minZ = iz; if (iz > maxZ) maxZ = iz;
      });
      if (!celdas.length) { lim = null; plano = null; return; }
      /* más detalle: se usan los triángulos reales (segmentos en X/Z) cuando no son demasiados */
      lim = { x0: minX * cel - cel, x1: (maxX + 1) * cel + cel, z0: minZ * cel - cel, z1: (maxZ + 1) * cel + cel };
      var W = 512, H = 512;
      plano = document.createElement('canvas'); plano.width = W; plano.height = H;
      var c = plano.getContext('2d');
      var esc = Math.min(W / (lim.x1 - lim.x0), H / (lim.z1 - lim.z0));
      var ox = (W - (lim.x1 - lim.x0) * esc) / 2, oz = (H - (lim.z1 - lim.z0) * esc) / 2;
      plano.__t = { esc: esc / W, ox: ox / W, oz: oz / H, w: W };
      c.lineCap = 'round'; c.strokeStyle = '#fff'; c.fillStyle = '#fff';
      var n = sis.nTri, tri = sis.tri, vivo = sis.vivo;
      if (n && n < 60000) {
        c.lineWidth = Math.max(1.5, esc * 0.22);
        c.beginPath();
        for (var t = 0; t < n; t++) {
          if (!vivo[t] || (ocultos && ocultos[t])) continue;
          var o = t * 9;
          var ax = ox + (tri[o] - lim.x0) * esc, az = oz + (tri[o + 2] - lim.z0) * esc;
          var bx = ox + (tri[o + 3] - lim.x0) * esc, bz = oz + (tri[o + 5] - lim.z0) * esc;
          var cx = ox + (tri[o + 6] - lim.x0) * esc, cz = oz + (tri[o + 8] - lim.z0) * esc;
          c.moveTo(ax, az); c.lineTo(bx, bz); c.lineTo(cx, cz); c.lineTo(ax, az);
        }
        c.stroke();
      } else {
        var lado = cel * esc;
        for (var i = 0; i < celdas.length; i += 2) {
          c.fillRect(ox + (celdas[i] * cel - lim.x0) * esc + lado * 0.2, oz + (celdas[i + 1] * cel - lim.z0) * esc + lado * 0.2, lado * 0.6, lado * 0.6);
        }
      }
    }

    function tipoMini(o) {
      var it = o.item || {}, tp = o.el && o.el.__obra && o.el.__obra.tipoPunto;
      if (it.tipo === 'audio' || it.audioUrl) return 'audio';
      if (tp === 'personaje' || it.tipo === 'personaje') return 'personaje';
      if (tp === 'video' || it.tipo === 'video') return 'video';
      return 'foto';
    }
    function iconoMini(c, tipo, x, y, r, col) {
      c.save(); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
      if (tipo === 'personaje') {                              /* busto: cabeza y hombros */
        c.beginPath(); c.arc(x, y - r * 0.22, r * 0.3, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(x, y + r * 0.5, r * 0.52, r * 0.34, 0, Math.PI, 0); c.fill();
      } else if (tipo === 'video') {                           /* ▶ */
        c.beginPath(); c.moveTo(x - r * 0.3, y - r * 0.45); c.lineTo(x + r * 0.5, y); c.lineTo(x - r * 0.3, y + r * 0.45); c.closePath(); c.fill();
      } else if (tipo === 'audio') {                           /* ♪ */
        c.beginPath(); c.ellipse(x - r * 0.18, y + r * 0.3, r * 0.24, r * 0.18, -0.4, 0, Math.PI * 2); c.fill();
        c.lineWidth = Math.max(1, r * 0.16); c.beginPath(); c.moveTo(x + r * 0.04, y + r * 0.28); c.lineTo(x + r * 0.04, y - r * 0.5); c.lineTo(x + r * 0.42, y - r * 0.32); c.stroke();
      } else {                                                 /* foto: montañita y sol dentro del marco */
        c.beginPath(); c.moveTo(x - r * 0.55, y + r * 0.42); c.lineTo(x - r * 0.12, y - r * 0.08); c.lineTo(x + r * 0.12, y + r * 0.18); c.lineTo(x + r * 0.3, y + r * 0.02); c.lineTo(x + r * 0.58, y + r * 0.42); c.closePath(); c.fill();
        c.beginPath(); c.arc(x + r * 0.3, y - r * 0.32, r * 0.15, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
    /* simbología del mapa grande */
    function simbologia(c, L, dpr) {
      var items = [['personaje', 'Personaje'], ['video', 'Video'], ['foto', 'Foto'], ['audio', 'Audio']];
      var r = Math.max(5 * dpr, L * 0.016), fs = Math.max(9 * dpr, L * 0.028), y = L - 36 * dpr - r * 1.9, pad = r * 1.4;          /* justo encima del contador de obras vistas */
      c.save(); c.font = '600 ' + Math.round(fs) + 'px ' + (FUENTES.sans || 'sans-serif'); c.textBaseline = 'middle';
      var ancho = 0; items.forEach(function (it) { ancho += r * 2 + r * 0.6 + c.measureText(it[1]).width + pad; });
      var x = (L - ancho + pad) / 2;
      c.globalAlpha = 0.92; c.fillStyle = colores.fondo; c.beginPath();
      if (c.roundRect) c.roundRect(x - pad * 0.8, y - r * 1.6, ancho + pad * 0.6, r * 3.2, r * 1.6); else c.rect(x - pad * 0.8, y - r * 1.6, ancho + pad * 0.6, r * 3.2);
      c.fill(); c.globalAlpha = 1; c.lineWidth = Math.max(1, dpr); c.strokeStyle = colores.acento; c.stroke();
      items.forEach(function (it) {
        var cx0 = x + r;
        c.beginPath();
        if (it[0] === 'foto') c.rect(cx0 - r * 0.85, y - r * 0.85, r * 1.7, r * 1.7); else c.arc(cx0, y, r, 0, Math.PI * 2);
        c.fillStyle = colores.fondo; c.fill(); c.lineWidth = Math.max(1.2, r * 0.24); c.strokeStyle = colores.acento; c.stroke();
        iconoMini(c, it[0], cx0, y, r, colores.acento);
        c.fillStyle = colores.texto; c.fillText(it[1], x + r * 2 + r * 0.6, y + dpr * 0.5);
        x += r * 2 + r * 0.6 + c.measureText(it[1]).width + pad;
      });
      c.restore();
    }

    function aPantalla(x, z, S) {
      var t = plano.__t;
      return [(t.ox + (x - lim.x0) * t.esc) * S, (t.oz + (z - lim.z0) * t.esc) * S];
    }

    /* Plano ya teñido con el color del modo y al tamaño exacto del mapa:
       se prepara una sola vez y después cada cuadro es un único "pegado". */
    /* si el plano teñido hay que rehacerlo (cambió el plano o el color) y ya hay uno del mismo tamaño, se sigue
       dibujando el anterior y el nuevo se arma en un rato libre: armarlo en medio del dibujo daba picos de ~15 ms */
    var tenidoPend = false;
    function planoListo(L, m) {
      var vigente = tenido && tenido.width === L && tenidoColor === colores.firma + colores.fondo + m.y && tenidoVersion === planoVersion;
      /* dic. 2026: si solo cambió el TAMAÑO (la barra se esconde al correr y el mapa cambia de medida) también se
         sigue con el anterior, estirado, y el nuevo se arma en un rato libre: armarlo al momento daba picos de ~27 ms */
      if (vigente || !tenido) return planoTenido(L, m);
      if (!tenidoPend) {
        tenidoPend = true;
        var hacer = function () { tenidoPend = false; try { planoTenido(L, m); } catch (e) {} ultimo = 0; ant.S = 0; };
        if (window.requestIdleCallback) requestIdleCallback(hacer, { timeout: 1500 }); else setTimeout(hacer, 300);
      }
      return tenido;
    }
    function planoTenido(L, m) {
      if (tenido && tenido.width === L && tenidoColor === colores.firma + colores.fondo + m.y && tenidoVersion === planoVersion) return tenido;
      tenido = tenido || document.createElement('canvas');
      tenido.width = L; tenido.height = L;
      var c = tenido.getContext('2d'), Li = m.L;
      c.clearRect(0, 0, L, L);
      /* papel del plano: fondo sólido con un leve degradado (el 3D no se transparenta) */
      var g = c.createLinearGradient(0, 0, 0, L);
      g.addColorStop(0, colores.fondo); g.addColorStop(1, colores.fondo);
      c.fillStyle = g; c.globalAlpha = 1; c.fillRect(0, 0, L, L);
      var luz = c.createRadialGradient(L * 0.5, L * 0.42, L * 0.05, L * 0.5, L * 0.5, L * 0.75);
      luz.addColorStop(0, colores.acento); luz.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.07; c.fillStyle = luz; c.fillRect(0, 0, L, L);
      /* cuadrícula fina de plano arquitectónico, con una línea más marcada cada cuatro */
      var paso = Li / 16;
      c.lineWidth = Math.max(1, L / 400);
      for (var k = -16; k <= 32; k++) {
        var px = m.x + k * paso, py = m.y + k * paso;
        c.globalAlpha = k % 4 === 0 ? 0.13 : 0.055; c.strokeStyle = colores.suave;
        if (px > 0 && px < L) { c.beginPath(); c.moveTo(px, 0); c.lineTo(px, L); c.stroke(); }
        if (py > 0 && py < L) { c.beginPath(); c.moveTo(0, py); c.lineTo(L, py); c.stroke(); }
      }
      /* muros: sombra corrida + trazo teñido con el color del modo */
      var tinta = document.createElement('canvas'); tinta.width = Li; tinta.height = Li;
      var t = tinta.getContext('2d');
      t.drawImage(plano, 0, 0, Li, Li);
      t.globalCompositeOperation = 'source-in';
      t.fillStyle = colores.muro; t.fillRect(0, 0, Li, Li);
      var sombra = document.createElement('canvas'); sombra.width = Li; sombra.height = Li;
      var o = sombra.getContext('2d');
      o.drawImage(plano, 0, 0, Li, Li);
      o.globalCompositeOperation = 'source-in';
      o.fillStyle = '#000'; o.fillRect(0, 0, Li, Li);
      var d = Math.max(1, L / 170);
      c.globalAlpha = 0.22; c.drawImage(sombra, m.x + d, m.y + d * 1.4);
      c.globalAlpha = 0.18; c.drawImage(tinta, m.x - d * 0.6, m.y - d * 0.6);   /* doble trazo: muro con grosor */
      c.globalAlpha = 0.95; c.drawImage(tinta, m.x, m.y);
      /* viñeta en las orillas */
      var vi = c.createRadialGradient(L / 2, L / 2, L * 0.38, L / 2, L / 2, L * 0.74);
      vi.addColorStop(0, 'rgba(0,0,0,0)'); vi.addColorStop(1, 'rgba(0,0,0,0.16)');
      c.globalAlpha = 1; c.fillStyle = vi; c.fillRect(0, 0, L, L);
      tenidoColor = colores.firma + colores.fondo + m.y; tenidoVersion = planoVersion;
      return tenido;
    }

    /* Zona útil del plano: deja libres la cabecera y el pie del recuadro */
    function margenes(L, grande) {
      var arriba = Math.round(L * (grande ? 0.15 : 0.12)), abajo = Math.round(L * (grande ? 0.14 : 0.15));
      var Li = L - arriba - abajo;
      return { x: Math.round((L - Li) / 2), y: arriba, L: Li };
    }

    /* Estrella de cinco picos (obras favoritas en el mapa) */
    function estrella(c, x, y, r) {
      c.beginPath();
      for (var k = 0; k < 10; k++) {
        var a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? r * 0.45 : r;
        c[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      c.closePath();
    }

    /* Las obras no se mueven: su posición se calcula una vez */
    function posicionesObras() {
      var obras = Museo.obras || [];
      if (puntos && puntosN === obras.length && puntosVersion === planoVersion) return puntos;
      puntos = [];
      for (var i = 0; i < obras.length; i++) {
        var el = obras[i];
        if (!el || !el.__obra || !el.object3D) continue;
        el.object3D.getWorldPosition(v);
        puntos.push({ el: el, item: el.__obra.item, x: v.x, z: v.z });
      }
      puntosN = obras.length; puntosVersion = planoVersion;
      return puntos;
    }

    function programar() { if (!enMarcha && caja && visible) { enMarcha = true; requestAnimationFrame(dibujar); } }

    function dibujar(ahora, unaVez) {
      if (!caja || !visible) { if (unaVez !== true) enMarcha = false; return; }          // mapa oculto: el bucle se detiene del todo
      if (unaVez !== true) requestAnimationFrame(dibujar);                                 // unaVez: dibujo inmediato (cambio de modo), sin abrir otro bucle
      if (unaVez !== true && ahora - ultimo < 130) return;   /* antes 80 ms: el dibujo del mapa daba picos de 14–21 ms; ~8 veces por segundo se ve igual de fluido */
      if (Museo.abierto || Museo.enPortada || document.hidden) return;
      ultimo = ahora;
      escenaRef = escenaRef || Museo.escena || document.querySelector('a-scene');
      jugadorRef = jugadorRef || document.getElementById('player');
      var escena = escenaRef, jugador = jugadorRef;
      var sis = escena && escena.systems && escena.systems.colisiones;
      if (!sis || !sis.listo || !jugador || !escena.camera) return;
      /* El plano se arma la primera vez al momento. Si después cambia (aparecen o se quitan objetos con
         colisión, p. ej. al cargar una sección), se rehace en un rato libre y mientras tanto se sigue
         dibujando el anterior: rehacerlo en medio de un paso daba tirones de ~11 ms. */
      if (!plano) { construirPlano(sis); planoVersion = sis.version; }
      else if (planoVersion !== sis.version && !planoPendiente) {
        planoPendiente = true;
        var rehacer = function () {
          planoPendiente = false;
          if (planoVersion === sis.version) return;
          construirPlano(sis); planoVersion = sis.version;
          if (ultL && ultM && colores) { try { planoTenido(ultL, ultM); } catch (e) {} }   /* también el plano teñido, fuera del dibujo */
          ultimo = 0; ant.S = 0;
        };
        if (window.requestIdleCallback) requestIdleCallback(rehacer, { timeout: 2500 }); else setTimeout(rehacer, 1200);
      }
      if (!plano || !lim) return;
      if (!colores) leerColores();
      v = v || new THREE.Vector3(); dir = dir || new THREE.Vector3();

      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      var tc = medirCaja(), S = Math.round(tc.w * dpr), Hh = Math.round(tc.h * dpr);
      if (!S || !Hh) return;

      /* ¿Cambió algo desde el último dibujo? Si no, no se toca el lienzo. */
      var lista = posicionesObras(), mira = -1, i;
      /* Las obras vistas solo se recuentan cuando la persona ve una nueva */
      if (vistasVer !== S3D.Progreso.version() || vistasLista !== lista) {
        vistasN = 0;
        for (i = 0; i < lista.length; i++) { lista[i].visto = S3D.Progreso.visto(lista[i].item); if (lista[i].visto) vistasN++; }
        vistasVer = S3D.Progreso.version(); vistasLista = lista;
      }
      var vistas = vistasN + '|' + S3D.Progreso.version();   /* también cambia si se ve algo que no está en el mapa */
      if (Museo.hover) for (i = 0; i < lista.length; i++) if (Museo.hover === lista[i].el) { mira = i; break; }
      jugador.object3D.getWorldPosition(v);
      escena.camera.getWorldDirection(dir);
      var ang = Math.atan2(dir.z, dir.x);
      var qx = Math.round(v.x * 12), qz = Math.round(v.z * 12), qa = Math.round(ang * 40);
      var rutaH = typeof S3D.Huellas !== 'undefined' ? S3D.Huellas.ruta() : null, rutaVer = (rutaH ? S3D.Huellas.rutaVer() : '') + '|' + (typeof S3D.Huellas !== 'undefined' ? S3D.Huellas.marcasVersion() : '');
      if (ant.S === S && ant.H === Hh && ant.plano === planoVersion && ant.col === colores && ant.n === lista.length &&
          ant.vistas === vistas && ant.mira === mira && ant.x === qx && ant.z === qz && ant.a === qa &&
          ant.fav === S3D.Favoritas.version() && ant.rumbo === (Museo.rumbo || null) && ant.ruta === rutaVer) return;
      ant.fav = S3D.Favoritas.version(); ant.rumbo = Museo.rumbo || null; ant.ruta = rutaVer;
      ant.S = S; ant.H = Hh; ant.plano = planoVersion; ant.col = colores; ant.n = lista.length;
      ant.vistas = vistas; ant.mira = mira; ant.x = qx; ant.z = qz; ant.a = qa;

      if (cv.width !== S || cv.height !== Hh) { cv.width = S; cv.height = Hh; }
      var L = Math.min(S, Hh), dx = (S - L) / 2, dy = (Hh - L) / 2;
      var grande = caja.classList.contains('is-grande'), M = margenes(L, grande), Li = M.L;
      ultL = L; ultM = M;
      ctx.clearRect(0, 0, S, Hh);
      ctx.save(); ctx.translate(dx, dy);

      /* papel, cuadrícula y muros (ya horneados: un solo pegado) */
      var pl = planoListo(L, M); if (pl.width === L) ctx.drawImage(pl, 0, 0); else ctx.drawImage(pl, 0, 0, L, L);
      ctx.translate(M.x, M.y);

      var yo = aPantalla(v.x, v.z, Li);
      var r = Math.max(2.6 * dpr, Li * (grande ? 0.024 : 0.021));

      /* camino de las huellas (rodea muros) hasta la semblanza de la sección que sigue */
      if (rutaH) {
        ctx.save();
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.beginPath();
        for (i = 0; i < rutaH.pts.length; i++) { var pq = aPantalla(rutaH.pts[i][0], rutaH.pts[i][1], Li); ctx[i ? 'lineTo' : 'moveTo'](pq[0], pq[1]); }
        ctx.globalAlpha = 0.35; ctx.lineWidth = Math.max(3, r * 1.1); ctx.strokeStyle = colores.acento2; ctx.stroke();
        ctx.globalAlpha = 0.95; ctx.lineWidth = Math.max(1.4, r * 0.38); ctx.setLineDash([r * 0.2, r * 0.8]); ctx.strokeStyle = colores.acento2; ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }

      /* camino sugerido: línea punteada de ti a la obra que sigue */
      if (!rutaH && Museo.rumbo) for (i = 0; i < lista.length; i++) if (Museo.rumbo === lista[i].el) {
        var pr = aPantalla(lista[i].x, lista[i].z, Li);
        ctx.save(); ctx.globalAlpha = 0.75;
        ctx.lineWidth = Math.max(1.2, r * 0.32); ctx.strokeStyle = colores.acento2; ctx.lineCap = 'round';
        ctx.setLineDash([r * 0.15, r * 0.75]);
        ctx.beginPath(); ctx.moveTo(yo[0], yo[1]); ctx.lineTo(pr[0], pr[1]); ctx.stroke();
        ctx.restore(); break;
      }

      /* obras: pendiente = aro, vista = disco con palomita, favorita = estrella */
      for (i = 0; i < lista.length; i++) {
        var o = lista[i], p = aPantalla(o.x, o.z, Li), visto = o.visto, enMira = i === mira, ri = enMira ? r * 1.45 : r;
        if (enMira) {
          ctx.beginPath(); ctx.arc(p[0], p[1], ri * 2, 0, Math.PI * 2);
          ctx.globalAlpha = 0.22; ctx.fillStyle = colores.acento2; ctx.fill(); ctx.globalAlpha = 1;
        }
        /* base del color del papel: el punto se lee aunque caiga sobre un muro */
        ctx.beginPath(); ctx.arc(p[0], p[1], ri + Math.max(1, r * 0.35), 0, Math.PI * 2);
        ctx.fillStyle = colores.fondo; ctx.fill();
        /* cada cosa con su ícono: retrato (personaje), ▶ (video), marco (foto), ♪ (audio) */
        var tipoP = tipoMini(o);
        if (tipoP === 'personaje') { ri *= 1.25; }
        ctx.beginPath();
        if (tipoP === 'foto') { var ladoF = ri * 1.7; ctx.rect(p[0] - ladoF / 2, p[1] - ladoF / 2, ladoF, ladoF); }
        else ctx.arc(p[0], p[1], ri, 0, Math.PI * 2);
        if (visto) { ctx.fillStyle = colores.acento2; ctx.fill(); }
        else { ctx.fillStyle = colores.fondo; ctx.fill(); ctx.lineWidth = Math.max(1.3, ri * 0.26); ctx.strokeStyle = colores.acento; ctx.stroke(); }
        iconoMini(ctx, tipoP, p[0], p[1], ri, visto ? colores.fondo : colores.acento);
        if (enMira) { ctx.beginPath(); ctx.arc(p[0], p[1], ri + Math.max(1.5, r * 0.3), 0, Math.PI * 2); ctx.lineWidth = Math.max(1.2, r * 0.22); ctx.strokeStyle = colores.texto; ctx.stroke(); }
        if (S3D.Favoritas.es(o.item)) {
          estrella(ctx, p[0] + ri * 0.95, p[1] - ri * 0.95, Math.max(2.4, ri * 0.62));
          ctx.fillStyle = colores.acento2; ctx.fill(); ctx.lineWidth = Math.max(1, r * 0.16); ctx.strokeStyle = colores.fondo; ctx.stroke();
        }
        if (Museo.rumbo === o.el) {
          ctx.beginPath(); ctx.arc(p[0], p[1], r * 2.1, 0, Math.PI * 2);
          ctx.lineWidth = Math.max(1.2, r * 0.3); ctx.strokeStyle = colores.acento2; ctx.setLineDash([r * 0.7, r * 0.5]); ctx.stroke(); ctx.setLineDash([]);
        }
      }

      /* secciones: número en cada una (palomita = completa, dorada = la que sigue, aro = pendiente) */
      var secs = typeof S3D.Huellas !== 'undefined' ? S3D.Huellas.estadoSecciones() : null;
      if (secs) secs.forEach(function (sc) {
        if (rutaH && sc.estado === 'sigue') return;            /* esa ya la marca el destino de las huellas */
        var ps = aPantalla(sc.x, sc.z, Li), rs = Math.max(4.5 * dpr, r * 1.5);
        ctx.save();
        ctx.beginPath(); ctx.arc(ps[0], ps[1], rs, 0, Math.PI * 2);
        if (sc.estado === 'hecha') { ctx.fillStyle = colores.suave; ctx.globalAlpha = 0.9; ctx.fill(); }
        else { ctx.fillStyle = colores.fondo; ctx.fill(); ctx.lineWidth = Math.max(1.2, r * 0.3); ctx.strokeStyle = sc.estado === 'sigue' ? colores.acento2 : colores.suave; ctx.stroke(); }
        ctx.globalAlpha = 1;
        if (sc.estado === 'hecha') {
          ctx.beginPath(); ctx.moveTo(ps[0] - rs * 0.45, ps[1]); ctx.lineTo(ps[0] - rs * 0.1, ps[1] + rs * 0.35); ctx.lineTo(ps[0] + rs * 0.48, ps[1] - rs * 0.35);
          ctx.lineWidth = Math.max(1.3, rs * 0.26); ctx.lineCap = 'round'; ctx.strokeStyle = colores.fondo; ctx.stroke();
        } else {
          ctx.fillStyle = sc.estado === 'sigue' ? colores.acento2 : colores.texto; ctx.font = '700 ' + Math.round(rs * 1.15) + 'px ' + (FUENTES.sans || 'sans-serif');
          ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(sc.num), ps[0], ps[1] + rs * 0.06);
        }
        ctx.restore();
      });

      /* destino de las huellas: círculo con el número de la sección (encima de las obras) */
      if (rutaH) {
        ctx.save();
        /* destino: círculo con el número de la sección */
        var pd = aPantalla(rutaH.pts[0][0], rutaH.pts[0][1], Li), rd = Math.max(5 * dpr, r * 1.9);
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(pd[0], pd[1], rd, 0, Math.PI * 2);
        ctx.fillStyle = colores.acento2; ctx.fill(); ctx.lineWidth = Math.max(1.2, r * 0.3); ctx.strokeStyle = colores.fondo; ctx.stroke();
        ctx.fillStyle = colores.fondo; ctx.font = '700 ' + Math.round(rd * 1.15) + 'px ' + (FUENTES.sans || 'sans-serif');
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(String(S3D.Huellas.seccionDestino()), pd[0], pd[1] + rd * 0.06);
        ctx.restore();
      }

      /* tú: cono de visión, halo y flecha con sombra */
      ctx.save(); ctx.translate(yo[0], yo[1]);
      var halo = Li * (grande ? 0.05 : 0.065);
      ctx.beginPath(); ctx.arc(0, 0, halo, 0, Math.PI * 2);
      ctx.globalAlpha = 0.16; ctx.fillStyle = colores.acento; ctx.fill();
      ctx.globalAlpha = 0.5; ctx.lineWidth = Math.max(1, L / 300); ctx.strokeStyle = colores.acento; ctx.stroke();
      ctx.rotate(ang);
      var alcance = Li * (grande ? 0.26 : 0.3), grad = ctx.createRadialGradient(0, 0, 0, 0, 0, alcance);
      grad.addColorStop(0, colores.acento); grad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.4; ctx.fillStyle = grad;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, alcance, -0.5, 0.5); ctx.closePath(); ctx.fill();
      ctx.globalAlpha = 1;
      var a = Math.max(6 * dpr, Li * (grande ? 0.045 : 0.06));
      ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = a * 0.6; ctx.shadowOffsetY = a * 0.15;
      ctx.beginPath(); ctx.moveTo(a, 0); ctx.lineTo(-a * 0.7, a * 0.66); ctx.lineTo(-a * 0.32, 0); ctx.lineTo(-a * 0.7, -a * 0.66); ctx.closePath();
      ctx.fillStyle = colores.acento; ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = Math.max(1.2, a * 0.17); ctx.lineJoin = 'round'; ctx.strokeStyle = colores.fondo; ctx.stroke();
      ctx.restore();
      ctx.restore();

      if (grande) { ctx.save(); ctx.translate(dx, dy); simbologia(ctx, L, dpr); ctx.restore(); }

      /* el avance en porcentaje: se cuenta igual que en la barra de arriba (S3D.Progreso),
         para que los dos marquen siempre el mismo número */
      var pN = S3D.Progreso.cuantas(), pT = S3D.Progreso.total();
      var texto = pT ? Math.floor(pN / pT * 100) + ' %' : '0 %';
      if (pie && texto !== pieTexto) {
        pie.textContent = texto; pieTexto = texto;
        caja.title = pT ? 'Llevas el ' + texto + ' de la sala' : '';
        caja.style.setProperty('--vistas', pT ? Math.min(1, pN / pT).toFixed(3) : '0');   /* el anillo de progreso */
        caja.classList.toggle('es-completo', pT > 0 && pN >= pT);
      }
    }

    function aplicar() {
      document.documentElement.classList.toggle('mm-mapa-oculto', !visible);
      var b = document.querySelector('.mm-btn-mapa');
      if (b) b.setAttribute('aria-pressed', visible ? 'true' : 'false');
    }

    return {
      crear: function () {
        if (caja) return;
        caja = document.createElement('button');
        caja.type = 'button';
        caja.className = 'mm-mapa';
        caja.setAttribute('aria-label', 'Mapa de la sala. Pulsa para agrandarlo o reducirlo.');
        caja.innerHTML = plantilla('tpl-mapa');
        document.body.appendChild(caja);
        cv = caja.querySelector('canvas'); ctx = cv.getContext('2d');
        if (window.ResizeObserver) {
          /* dentro de este aviso la página ya está medida: leer el tamaño aquí no cuesta nada */
          new ResizeObserver(function () {
            tamCaja = { w: caja.clientWidth, h: caja.clientHeight };
            ultimo = 0;
          }).observe(caja);
        }
        pie = caja.querySelector('.mm-mapa__pie b');
        caja.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        caja.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
        caja.addEventListener('click', function () { caja.classList.toggle('is-grande'); ultimo = 0; ant.S = 0; setTimeout(function () { ant.S = 0; ultimo = 0; }, 380); });
        /* Teléfono: el mapa grande se cierra al tocar fuera de él */
        if (ESTA_TACTIL) document.addEventListener('touchstart', function (e) {
          if (caja.classList.contains('is-grande') && !caja.contains(e.target)) { caja.classList.remove('is-grande'); ultimo = 0; ant.S = 0; }
        }, { passive: true, capture: true });
        /* Los colores solo se vuelven a leer cuando cambia el modo o un ajuste de accesibilidad */
        if (window.MutationObserver) {
          /* dic. 2026: los colores se vuelven a leer en un rato libre y mientras tanto se usan los de antes. Antes se
             borraban y el siguiente dibujo leía los estilos de la página en medio del cuadro: cada cambio de clase
             (la barra que se esconde al caminar, un aviso…) obligaba a recalcularlos y daba tirones de ~24 ms */
          var coloresPend = false;
          var COLORES_CLASES = /^(is-digital|modo-|a11y-|mm-tema|tema-|mm-noche|mm-hora|contraste)/;
          var tocaColores = function (ms) {
            for (var i = 0; i < ms.length; i++) {
              var m = ms[i];
              if (m.attributeName !== 'class') return true;                 /* data-mode o style: sí */
              var a = (m.oldValue || '').split(/\s+/), b = (m.target.className || '').split(/\s+/), dif = a.filter(function (x) { return b.indexOf(x) < 0; }).concat(b.filter(function (x) { return a.indexOf(x) < 0; }));
              if (dif.some(function (c) { return COLORES_CLASES.test(c); })) return true;
            }
            return false;
          };
          new MutationObserver(function (ms) {
            if (coloresPend || !tocaColores(ms)) return; coloresPend = true;   /* las clases de caminar, avisos, etc. no cambian colores */
            (window.requestIdleCallback || function (f) { return setTimeout(f, 200); })(function () { coloresPend = false; var antes = colores; try { leerColores(); } catch (e) {} if (colores !== antes) ultimo = 0; }, { timeout: 1000 });
          })
            .observe(document.documentElement, { attributes: true, attributeOldValue: true, attributeFilter: ['class', 'data-mode', 'style'] });
        }
        aplicar();
        programar();
      },
      /* cambio de modo: el minimapa toma los colores nuevos en el mismo instante que el resto */
      modo: function () { colores = null; ultimo = 0; ant.S = 0; try { dibujar(performance.now(), true); } catch (e) {} },
      alternar: function () {
        visible = !visible;
        try { localStorage.setItem('focine-museo-mapa', visible ? 'on' : 'off'); } catch (e) {}
        aplicar(); ultimo = 0; ant.S = 0;
        programar();
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(visible ? 'Mapa visible' : 'Mapa oculto');
      }
    };
  })(); S3D.Mapa = Mapa;
});