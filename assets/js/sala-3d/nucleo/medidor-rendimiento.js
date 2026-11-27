/* nucleo/medidor-rendimiento.js
   MEDIDOR Y PRUEBA DE RENDIMIENTO
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 15437–15646).
   Comparte con otros archivos: iniciarMedidor.
   Usa de otros archivos: numeroSala, Museo, Recorrido.
*/
SalaPartes.parte('nucleo/medidor-rendimiento', function* (S3D) {
  'use strict';
  S3D.iniciarMedidor = iniciarMedidor;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var numeroSala = S3D.numeroSala;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Recorrido = S3D.Recorrido;

  /* ======================================================================
     MEDIDOR Y PRUEBA DE RENDIMIENTO
     - ?sala=1&rendimiento=1 → medidor en vivo: camina y mira los números.
     - ?sala=1&prueba=1      → prueba automática (unos 25 segundos): la sala se
       mide sola quieta, girando y saltando de obra en obra, y al final entrega
       un informe con calificación y qué conviene mejorar. El botón lo copia.
     ====================================================================== */
  function iniciarMedidor(auto) {
    var caja = document.createElement('div');
    caja.className = 'mm-medidor';
    caja.setAttribute('aria-hidden', 'true');
    var txt = document.createElement('div'), boton = document.createElement('button');
    boton.type = 'button'; boton.textContent = 'Copiar resultado';
    caja.appendChild(txt); caja.appendChild(boton);
    document.body.appendChild(caja);
    caja.addEventListener('mousedown', function (e) { e.stopPropagation(); });

    var escenaEl = document.querySelector('a-scene');
    var tListo = 0, tareasLargas = 0, tareaPeor = 0;
    if (escenaEl) escenaEl.addEventListener('colisiones-listas', function () { tListo = performance.now(); }, { once: true });
    try {   /* tirones del hilo principal (más de 50 ms) desde que abrió la página */
      new PerformanceObserver(function (l) {
        l.getEntries().forEach(function (e) {
          if (tListo && e.startTime > tListo + 4000) return;      /* solo cuenta la carga, no la prueba */
          tareasLargas++; if (e.duration > tareaPeor) tareaPeor = e.duration;
        });
      }).observe({ type: 'longtask', buffered: true });
    } catch (e) {}

    function rendDe() { var e = Museo.escena || escenaEl; return e && e.systems && e.systems.rendimiento; }
    function contarLuces() {
      var n = 0, e = Museo.escena || escenaEl;
      if (e && e.object3D) e.object3D.traverse(function (o) { if (o.isLight && !o.isAmbientLight && o.visible) n++; });
      return n;
    }
    function num(n) { return Math.round(n).toLocaleString('es-MX'); }

    /* ---- Prueba automática ---- */
    var FASES = [
      { nombre: 'Quieto', ms: 4000 },
      { nombre: 'Girando', ms: 7000 },
      { nombre: 'De obra en obra', ms: 9000 }
    ];
    var prueba = auto ? { fase: -1, inicio: 0, espera: 0, res: [], cuadros: [], calls: 0, tris: 0, n: 0, dib0: 0, base: 0, salto: -1, origen: null, fin: false } : null;
    function lc() { var c = (Museo.escena || escenaEl).camera; c = c && c.el && c.el.components['look-controls']; return c && c.yawObject ? c : null; }
    function abrirFase(t) {
      prueba.fase++; prueba.inicio = t; prueba.cuadros = []; prueba.calls = 0; prueba.tris = 0; prueba.n = 0; prueba.salto = -1;
      var rd = rendDe(); prueba.dib0 = rd ? rd.dibujados : 0;
      var l = lc(); prueba.base = l ? l.yawObject.rotation.y : 0;
    }
    function cerrarFase(t) {
      var f = prueba.cuadros.slice().sort(function (x, y) { return x - y; }), suma = 0;
      f.forEach(function (d) { suma += d; });
      var rd = rendDe(), seg = (t - prueba.inicio) / 1000;
      prueba.res.push({
        nombre: FASES[prueba.fase].nombre,
        fps: f.length ? 1000 * f.length / suma : 0,
        minimo: f.length ? 1000 / f[Math.min(f.length - 1, Math.floor(f.length * 0.99))] : 0,
        peor: f.length ? f[f.length - 1] : 0,
        calls: prueba.n ? prueba.calls / prueba.n : 0, tris: prueba.n ? prueba.tris / prueba.n : 0,
        dibujados: rd && seg ? (rd.dibujados - prueba.dib0) / seg : 0
      });
    }
    function moverFase(t, d) {
      var l = lc(); if (!l) return;
      var k = (t - prueba.inicio) / 1000;
      if (prueba.fase === 1) l.yawObject.rotation.y = prueba.base + k * (Math.PI * 2 / 3.5);      // dos vueltas completas
      else if (prueba.fase === 2) {
        var paso = Math.floor(k / 1.5), obras = Museo.obras;
        if (paso !== prueba.salto && obras.length) {
          prueba.salto = paso;
          Recorrido.colocar(obras[Math.round(paso * (obras.length - 1) / 5) % obras.length]);
          prueba.base = l.yawObject.rotation.y;
        }
        l.yawObject.rotation.y = prueba.base + Math.sin(k * 2.2) * 0.45;
      }
    }
    function informe() {
      var e = Museo.escena || escenaEl, r = e && e.renderer, info = r && r.info, rd = rendDe();
      var R = prueba.res, mov = (R[1].fps + R[2].fps) / 2, minimo = Math.min(R[1].minimo, R[2].minimo);
      var nota = mov >= 55 && minimo >= 40 ? 'EXCELENTE' : mov >= 45 ? 'BIEN' : mov >= 30 ? 'ACEPTABLE' : 'LENTO';
      var calls = Math.max(R[1].calls, R[2].calls), tris = Math.max(R[1].tris, R[2].tris), luces = contarLuces();
      var L = [];
      L.push('PRUEBA DE RENDIMIENTO · Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0));
      L.push('Resultado: ' + nota + '  (' + mov.toFixed(0) + ' cuadros por segundo en movimiento)');
      L.push('');
      R.forEach(function (x, i) {
        L.push((x.nombre + ':').padEnd(17) + x.fps.toFixed(0) + ' fps   mínimo ' + x.minimo.toFixed(0) + '   peor tirón ' + x.peor.toFixed(0) + ' ms' +
          (i === 0 && x.dibujados ? '   (dibuja ' + x.dibujados.toFixed(0) + '/s: ahorro ' + (x.dibujados < x.fps * 0.8 ? 'activo' : 'inactivo') + ')' : ''));
      });
      L.push('');
      L.push('Dibujos por cuadro: ' + num(calls) + '   triángulos: ' + num(tris) + '   luces: ' + luces);
      if (info) L.push('Texturas: ' + info.memory.textures + '   geometrías: ' + info.memory.geometries + '   obras: ' + Museo.obras.length);
      if (r && r.domElement) L.push('Resolución: ' + r.domElement.width + ' x ' + r.domElement.height + (rd ? '   calidad: ' + Math.round(rd.escala * 100) + ' %' : ''));
      var glb = null;
      try { performance.getEntriesByType('resource').forEach(function (x) { if (/\.glb(\?|$)/i.test(x.name)) glb = x; }); } catch (err) {}
      var peso = glb ? (glb.decodedBodySize || glb.encodedBodySize || 0) / 1048576 : 0;
      L.push('Carga: ' + (glb ? 'edificio ' + (peso ? peso.toFixed(1) + ' MB ' : '') + 'en ' + (glb.duration / 1000).toFixed(1) + ' s   ' : '') +
        (tListo ? 'sala lista a los ' + (tListo / 1000).toFixed(1) + ' s' : ''));
      L.push('Tirones al cargar: ' + tareasLargas + (tareasLargas ? '   el más largo: ' + tareaPeor.toFixed(0) + ' ms' : ''));
      if (performance.memory) L.push('Memoria de la página: ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB');

      var C = [];
      if (luces > 6) C.push('Hay ' + luces + ' luces. Cada luz se calcula en cada punto de la pantalla: con 4 a 6 la sala rinde mucho más. En sala-3d.html, en auto-iluminar, agrega "maximo: 6" (o quita empties "luz_" en Blender).');
      if (calls > 350) C.push('Se dibujan ' + num(calls) + ' piezas por cuadro. Une en Blender (Ctrl+J) los objetos que comparten material; lo ideal es menos de 250.');
      if (tris > 600000) C.push('El edificio tiene ' + num(tris) + ' triángulos a la vista. Con el modificador Decimate baja a menos de 400 mil.');
      if (peso > 25) C.push('El edificio pesa ' + peso.toFixed(0) + ' MB. Exporta las texturas en JPG de 1024 o 2048 px para que cargue más rápido.');
      if (rd && rd.escala < 1) C.push('Este equipo necesitó bajar la calidad al ' + Math.round(rd.escala * 100) + ' % para mantenerse fluido.');
      if (tareaPeor > 400) C.push('Al cargar hubo un tirón de ' + tareaPeor.toFixed(0) + ' ms (normal mientras se arma el edificio; si pasa de 1 segundo, el modelo es pesado).');
      L.push('');
      L.push(C.length ? 'Qué conviene mejorar:' : 'Sin recomendaciones: la sala está bien optimizada para este equipo.');
      C.forEach(function (c) { L.push(' • ' + c); });
      return { texto: L.join('\n'), nota: nota };
    }

    var previo = 0, n = 0, suma = 0, peor = 0, lentos = 0, ultimoPintado = 0, dibPrev = 0, dibT = 0;
    var total = { n: 0, suma: 0, peor: 0, lentos: 0, inicio: performance.now() }, resumen = '';
    function paso(t) {
      requestAnimationFrame(paso);
      var d = previo ? t - previo : 0;
      if (previo && !document.hidden && !Museo.abierto) {
        if (d < 1000) {
          n++; suma += d; if (d > peor) peor = d; if (d > 33.4) lentos++;
          total.n++; total.suma += d; if (d > total.peor) total.peor = d; if (d > 33.4) total.lentos++;
        }
      }
      previo = t;

      if (prueba && !prueba.fin) {
        var escena = Museo.escena || escenaEl, r0 = escena && escena.renderer;
        if (prueba.fase < 0) {
          /* Empieza cuando se cierra la portada y las obras ya están colgadas */
          var listas = Museo.obras.length && Museo.obras.every(function (el) { var c = el.components && el.components['obra-cuadro']; return c && c.partes; });
          if (Museo.enPortada || !tListo) { prueba.espera = 0; txt.textContent = 'PRUEBA DE RENDIMIENTO\nElige "Explorar libremente" para empezar.\nDespués no toques nada: dura unos 25 segundos.'; }
          else {
            if (!prueba.espera) prueba.espera = t;
            txt.textContent = 'PRUEBA DE RENDIMIENTO\nPreparando la sala…';
            if ((listas && t - prueba.espera > 2500) || t - prueba.espera > 12000) {
              var j = document.getElementById('player'), l0 = lc();
              prueba.origen = j ? { x: j.object3D.position.x, z: j.object3D.position.z, yaw: l0 ? l0.yawObject.rotation.y : 0, pitch: l0 ? l0.pitchObject.rotation.x : 0 } : null;
              abrirFase(t);
            }
          }
          return;
        }
        if (d > 0 && d < 1000 && !document.hidden) {
          prueba.cuadros.push(d);
          if (r0 && r0.info) { prueba.calls += r0.info.render.calls; prueba.tris += r0.info.render.triangles; prueba.n++; }
        }
        moverFase(t, d);
        var F = FASES[prueba.fase], avance = (t - prueba.inicio) / F.ms;
        if (t - ultimoPintado > 250) {
          ultimoPintado = t;
          txt.textContent = 'PRUEBA DE RENDIMIENTO  ' + (prueba.fase + 1) + ' de ' + FASES.length + '\n' + F.nombre + '… ' + Math.min(100, Math.round(avance * 100)) + ' %\nNo toques nada hasta que termine.';
        }
        if (avance >= 1) {
          cerrarFase(t);
          if (prueba.fase + 1 < FASES.length) abrirFase(t);
          else {
            prueba.fin = true;
            var jug = document.getElementById('player'), l1 = lc(), o = prueba.origen;
            if (jug && o) { jug.object3D.position.x = o.x; jug.object3D.position.z = o.z; if (l1) { l1.yawObject.rotation.y = o.yaw; l1.pitchObject.rotation.x = o.pitch; } }
            var inf = informe();
            resumen = inf.texto;
            caja.classList.add('is-informe');
            var clase0 = inf.nota === 'EXCELENTE' || inf.nota === 'BIEN' ? 'ok' : (inf.nota === 'ACEPTABLE' ? 'medio' : 'mal');
            txt.textContent = resumen;
            txt.innerHTML = txt.innerHTML.replace(inf.nota, '<b class="' + clase0 + '">' + inf.nota + '</b>');
            window.__pruebaMuseo = { informe: resumen, fases: prueba.res, nota: inf.nota };   /* para pruebas automáticas */
          }
        }
        return;
      }
      if (prueba) return;   /* informe final en pantalla: no se sobrescribe */

      if (t - ultimoPintado < 500 || !n) return;
      var fps = 1000 / (suma / n), escena2 = Museo.escena || escenaEl;
      var r = escena2 && escena2.renderer, info = r && r.info, rend = rendDe();
      var clase = fps >= 55 ? 'ok' : (fps >= 40 ? 'medio' : 'mal');
      var veredicto = fps >= 55 ? 'Fluido' : (fps >= 40 ? 'Aceptable' : 'Lento');
      var fpsTotal = total.n ? 1000 / (total.suma / total.n) : 0;
      var lineas = [
        'Cuadros por segundo: ' + fps.toFixed(0) + '  (' + veredicto + ')',
        'Peor tirón (0.5 s): ' + peor.toFixed(0) + ' ms',
        'Promedio de la prueba: ' + fpsTotal.toFixed(0) + ' fps en ' + ((t - total.inicio) / 1000).toFixed(0) + ' s',
        'Cuadros con tirón: ' + (total.n ? (100 * total.lentos / total.n).toFixed(1) : '0') + ' %   peor: ' + total.peor.toFixed(0) + ' ms'
      ];
      if (rend && rend.dibujados != null) {
        var porSeg = dibT ? (rend.dibujados - dibPrev) * 1000 / (t - dibT) : 0;
        dibPrev = rend.dibujados; dibT = t;
        lineas.push('Dibujados: ' + porSeg.toFixed(0) + ' por segundo' + (rend.enReposo ? '   (en reposo: ahorro activo)' : ''));
      }
      if (info) {
        lineas.push('Dibujos por cuadro: ' + info.render.calls + '   triángulos: ' + info.render.triangles.toLocaleString('es-MX'));
        lineas.push('Texturas: ' + info.memory.textures + '   geometrías: ' + info.memory.geometries + '   luces: ' + contarLuces());
      }
      if (r && r.domElement) lineas.push('Resolución: ' + r.domElement.width + ' x ' + r.domElement.height + (rend ? '   calidad: ' + Math.round(rend.escala * 100) + ' %' : ''));
      if (performance.memory) lineas.push('Memoria de la página: ' + Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB');
      ultimoPintado = t;
      resumen = lineas.join('\n');
      txt.innerHTML = '<b class="' + clase + '">' + fps.toFixed(0) + ' fps</b> · ' + veredicto + '\n' + lineas.slice(1).join('\n');
      n = 0; suma = 0; peor = 0; lentos = 0;
    }
    boton.addEventListener('click', function () {
      var listo = function () { boton.textContent = 'Copiado'; setTimeout(function () { boton.textContent = 'Copiar resultado'; }, 1500); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(resumen).then(listo, function () {});
    });
    requestAnimationFrame(paso);
  }
});
