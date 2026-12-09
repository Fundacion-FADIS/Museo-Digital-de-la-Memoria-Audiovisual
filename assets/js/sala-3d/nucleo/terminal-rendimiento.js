/* nucleo/terminal-rendimiento.js
   TERMINAL DE RENDIMIENTO (solo con ?debug=1)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 345–589).
   Comparte con otros archivos: Perf.
   Usa de otros archivos: DEPURAR.
   Se leen siempre al día desde S3D: Vida, Nitidez, Zonas, Rumbo, Huellas, Habitada, Entorno, Escena.
*/
SalaPartes.parte('nucleo/terminal-rendimiento', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var DEPURAR = S3D.DEPURAR;

  /* ======================================================================
     TERMINAL DE RENDIMIENTO (solo con ?debug=1)
     Pulsa º (la tecla a la izquierda del 1) o F9 para abrirla o cerrarla.
     Mide en vivo qué parte de la sala se lleva más tiempo en cada cuadro:
       · cada sistema y componente de A-Frame (colisiones, caminante, obras…),
       · cada módulo de la sala (huellas, flechas, escena viva, sala habitada…),
       · cada temporizador (setInterval / setTimeout / requestAnimationFrame) con el
         archivo y la línea donde se creó,
       · el dibujado (render) y el tiempo "no explicado" (tarjeta de video o navegador).
     Guarda los tirones (cuadros de más de 40 ms) con los 3 culpables de ese cuadro.
     "Copiar informe" copia todo como texto para mandarlo.
     Sin ?debug=1 no se instala nada: cero costo.
     ====================================================================== */
  var Perf = (function () {
    if (!DEPURAR) return { activo: false, enganchar: function () {} };
    var ahora = function () { return performance.now(); };
    var cuadro = {}, marcos = [], tirones = [], largas = [], MAXM = 900;
    var etiquetaCache = new WeakMap();

    function sumar(et, ms) { cuadro[et] = (cuadro[et] || 0) + ms; }
    /* tiempo PROPIO de cada parte: si una parte llama a otra (obras-visibles → huellas), el tiempo de
       la de adentro se le resta a la de afuera; así nada se cuenta dos veces y el culpable es el real */
    var pila = [];
    function medir(et, fn, ctx, args) {
      var t0 = ahora(); pila.push(0);
      try { return fn.apply(ctx, args); }
      finally {
        var total = ahora() - t0, hijos = pila.pop();
        sumar(et, total - hijos);
        if (pila.length) pila[pila.length - 1] += total;
      }
    }
    /* con el paquete (paquete-sala.js) la línea se traduce al archivo original: "minimapa.js:238" */
    function lugarReal(arch, lin) {
      var M = window.MAPA_PAQUETE;
      if (arch !== 'paquete-sala.js' || !M || !M.length) return arch + ':' + lin;
      var lo = 0, hi = M.length - 1;
      while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (M[mid][0] <= lin) lo = mid; else hi = mid - 1; }
      return M[lo][1] + ':' + (lin - M[lo][0] + 1);
    }
    /* de dónde se creó un temporizador: "sala-3d.js:13158" */
    function origen() {
      /* 0 Error · 1 origen · 2 nombreDe · 3 el envoltorio de setInterval/rAF · 4 quien lo creó */
      var lineas = (new Error().stack || '').split('\n');
      for (var i = 4; i < lineas.length; i++) {
        var m = lineas[i].match(/([\w\-.]+\.(?:js|html)):(\d+)/);
        if (m) return lugarReal(m[1], +m[2]);
      }
      return '?';
    }
    function nombreDe(fn, tipo) {
      var e = etiquetaCache.get(fn);
      if (e) return e;
      e = tipo + ' ' + (fn.name ? fn.name + ' ' : '') + '@' + origen();
      etiquetaCache.set(fn, e);
      return e;
    }
    /* 1) temporizadores: se envuelven ANTES de que la sala cree los suyos */
    ['setInterval', 'setTimeout'].forEach(function (k) {
      var original = window[k];
      window[k] = function (fn, ms) {
        if (typeof fn !== 'function') return original.apply(window, arguments);
        var et = nombreDe(fn, k === 'setInterval' ? 'intervalo' : 'espera'), args = Array.prototype.slice.call(arguments, 2);
        return original.call(window, function envuelto() { return medir(et, fn, this, args); }, ms);
      };
    });
    /* dic. 2026: también los RATOS LIBRES (requestIdleCallback): mucho trabajo pesado se mandó ahí para no caer en
       medio del dibujo (rehacer planos, medir la página…), y no se medía: salía como «tarjeta de video/navegador» */
    if (window.requestIdleCallback) {
      var ricOriginal = window.requestIdleCallback.bind(window);
      window.requestIdleCallback = function (fn, op) {
        if (typeof fn !== 'function') return ricOriginal(fn, op);
        var et = nombreDe(fn, 'rato libre');
        return ricOriginal(function envuelto(d) { return medir(et, fn, this, [d]); }, op);
      };
    }
    var rafOriginal = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = function (fn) {
      if (typeof fn !== 'function') return rafOriginal(fn);
      var et = nombreDe(fn, 'cuadro');
      return rafOriginal(function envuelto(t) { return medir(et, fn, this, [t]); });
    };

    /* 2) cada cuadro: se cierra el anterior y se guarda */
    var ultimo = ahora(), pausado = false;
    /* PAUSAS QUE NO SON TIRONES (dic. 2026): si la ventana se tapa, se cambia de pestaña o de programa, o se
       minimiza, el navegador deja de dibujar; al volver, ese «cuadro» medía 3 o 20 segundos y salía como tirón de
       la tarjeta de video. Ahora, si en ese cuadro la página se ocultó o perdió el foco, o si duró más de 1.5 s
       casi sin código, es una pausa y no se cuenta. */
    var ultimaPausa = -1e9;
    function marcarPausa(e) { if (!e || e.type === 'visibilitychange' || e.target === window || e.target === document) ultimaPausa = ahora(); }
    ['visibilitychange', 'pagehide', 'pageshow', 'freeze', 'resume'].forEach(function (ev) { document.addEventListener(ev, marcarPausa); });
    ['blur', 'focus', 'pagehide', 'pageshow'].forEach(function (ev) { window.addEventListener(ev, marcarPausa); });
    function esPausa(fin, dur, medido) { return ultimaPausa >= fin - dur - 100 || (dur > 1500 && medido < dur * 0.05); }
    (function latido(t) {
      var n = ahora(), dur = n - ultimo; ultimo = n;
      var medidoC = 0; for (var kc in cuadro) medidoC += cuadro[kc];
      if (!pausado && !document.hidden && !(dur > 40 && esPausa(n, dur, medidoC))) {
        var marco = { t: n, dur: dur, obra: cuadro };
        marcos.push(marco); if (marcos.length > MAXM) marcos.shift();
        if (dur > 40) {
          var lista = Object.keys(cuadro).map(function (k) { return [k, cuadro[k]]; }).sort(function (a, b) { return b[1] - a[1]; }).slice(0, 3);
          var medido = medidoC;
          tirones.unshift({ t: n, dur: dur, top: lista, sinExplicar: Math.max(0, dur - base() - medido), caminando: caminandoAhora() });
          if (tirones.length > 25) tirones.pop();
        }
      }
      cuadro = {};
      rafOriginal(latido);
    })();
    /* duración de un cuadro "normal" de esta pantalla (16.7 ms a 60 Hz): lo que pase de eso sin
       que el código lo explique es tiempo de la tarjeta de video o del navegador */
    function base() {
      var d = marcos.slice(-240).map(function (m) { return m.dur; }).sort(function (a, b) { return a - b; });
      return d.length ? d[Math.floor(d.length * 0.1)] : 16.7;
    }
    function caminandoAhora() {
      var j = document.getElementById('player'), c = j && j.components && j.components.caminante;
      var k = (c && c.teclas) || {};
      return !!(k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight || (c && c.joy && c.joy.m > 0.12));
    }
    if (window.PerformanceObserver) {
      try {
        new PerformanceObserver(function (l) {
          l.getEntries().forEach(function (e) { largas.unshift({ t: e.startTime, dur: e.duration, nombre: e.name }); if (largas.length > 15) largas.pop(); });
        }).observe({ entryTypes: ['longtask'] });
      } catch (e) {}
    }

    /* 3) sistemas y componentes de A-Frame, módulos de la sala y el dibujado */
    var envueltos = new WeakSet();
    function envolverMetodo(obj, metodo, et) {
      if (!obj || typeof obj[metodo] !== 'function' || envueltos.has(obj[metodo])) return;
      var f = obj[metodo];
      var w = function () { return medir(et, f, this, arguments); };
      envueltos.add(w); obj[metodo] = w;
    }
    function engancharEscena() {
      var esc = document.querySelector('a-scene');
      if (!esc) return;
      var lista = (esc.behaviors && esc.behaviors.tick) || [];
      lista.forEach(function (b) {
        if (!b || !b.tick || envueltos.has(b.tick)) return;
        var nombre = b.attrName || b.name || (b.constructor && b.constructor.name) || 'componente';
        envolverMetodo(b, 'tick', (b.el && b.el === esc ? 'sistema ' : 'componente ') + nombre);
      });
      (esc.behaviors && esc.behaviors.tock || []).forEach(function (b) {
        if (b && b.tock && !envueltos.has(b.tock)) envolverMetodo(b, 'tock', 'tock ' + (b.attrName || b.name || 'componente'));
      });
      var r = esc.renderer;
      if (r && !r.__perf) { r.__perf = true; envolverMetodo(r, 'render', 'dibujar (render)'); }
    }
    function enganchar() {
      [['Huellas', S3D.Huellas, ['paso']], ['Rumbo (flecha)', S3D.Rumbo, ['paso']], ['Escena viva', S3D.Escena, ['cuadro', 'revisar']],
       /* lo de adentro de Escena viva, paso por paso (para saber cuál da los picos) */
       ['Escena viva', S3D.Escena && S3D.Escena._perf, ['revelado', 'haces', 'cercana', 'avivar', 'sellos', 'proyector', 'afuera', 'marca', 'mariposa']],
       ['Huellas paso', S3D.Huellas && S3D.Huellas._perf, ['zonas', 'piso', 'vigilar', 'campo', 'trazar', 'pisadas', 'aro', 'animar', 'marcas', 'mapa', 'extra']],
       ['Sala habitada', S3D.Habitada, ['cuadro', 'revisar']], ['Vida de la sala', S3D.Vida, ['cuadro', 'tick']],
       ['Nitidez', S3D.Nitidez, ['revisar']], ['Zonas', S3D.Zonas, ['revisar']], ['Entorno vivo', S3D.Entorno, ['cuadro']],
       ['Entorno revisar', S3D.Entorno && S3D.Entorno._perf, ['clima', 'lluvia', 'cielo', 'sombras', 'gato', 'edificio', 'acustica', 'bancas', 'viento', 'cotidiano', 'movimiento', 'lugares']],
       /* la sala de bienvenida: cada pieza por separado (animación, vigía, mira, televisor, saludo, sonido, letrero, polvo) */
       ['Bienvenida', S3D.Bienvenida && S3D.Bienvenida._perf, ['cuadro', 'vigia', 'mira', 'tele', 'saludo', 'globo', 'sonido', 'polvo', 'letrero', 'fotos']],
       ['Visitante recuerda', S3D.SalaViva && S3D.SalaViva._recuerdos, ['revisar']]].forEach(function (q) {
        if (!q[1]) return;
        q[2].forEach(function (m) { envolverMetodo(q[1], m, q[0] + '.' + m); });
      });
      engancharEscena();
      setInterval(engancharEscena, 2000);                         /* componentes que aparecen después */
    }

    /* 4) la terminal */
    var caja = null, cuerpo = null, reloj = null;
    function resumen() {
      var lim = ahora() - 5000, ult = marcos.filter(function (m) { return m.t >= lim; });
      var tot = {}, max = {}, n = ult.length, durs = ult.map(function (m) { return m.dur; }).sort(function (a, b) { return a - b; });
      var sinExp = 0, b0 = base();
      ult.forEach(function (m) {
        var med = 0;
        Object.keys(m.obra).forEach(function (k) { var v = m.obra[k]; tot[k] = (tot[k] || 0) + v; if (!max[k] || v > max[k]) max[k] = v; med += v; });
        sinExp += Math.max(0, m.dur - b0 - med);
      });
      var suma = durs.reduce(function (a, b) { return a + b; }, 0);
      var filas = Object.keys(tot).map(function (k) { return { k: k, porCuadro: tot[k] / Math.max(1, n), max: max[k], pct: suma ? tot[k] / suma * 100 : 0 }; })
        .sort(function (a, b) { return b.porCuadro - a.porCuadro; });
      var esc = document.querySelector('a-scene'), r = esc && esc.renderer, info = r && r.info;
      var rend = esc && esc.systems && esc.systems.rendimiento;
      return {
        n: n, fps: n ? n / ((ult[n - 1].t - ult[0].t) / 1000 || 1) : 0,
        prom: n ? suma / n : 0, p95: n ? durs[Math.floor(n * 0.95)] || 0 : 0, peor: n ? durs[n - 1] : 0,
        lentos: durs.filter(function (d) { return d > 33; }).length,
        sinExplicar: n ? sinExp / n : 0, base: b0,
        filas: filas,
        llamadas: info ? info.render.calls : 0, tri: info ? info.render.triangles : 0,
        texturas: info ? info.memory.textures : 0, geometrias: info ? info.memory.geometries : 0, programas: info && info.programs ? info.programs.length : 0,
        escala: rend ? rend.escala : 1, reposo: rend ? rend.enReposo : false,
        memoria: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
        pixeles: r ? r.getPixelRatio() : 0, lienzo: esc && esc.canvas ? esc.canvas.width + '×' + esc.canvas.height : ''
      };
    }
    /* DE DÓNDE SALEN LOS DIBUJOS: cada pieza visible y dentro de la vista cuenta como un dibujo (aprox.).
       Se agrupan por la entidad o el grupo de primer nivel con nombre, para saber qué conviene juntar o esconder. */
    var qdCache = null;
    function quienDibuja() {
      var esc = document.querySelector('a-scene'), cam = esc && esc.camera; if (!esc || !cam || !window.THREE) return [];
      var fr = new THREE.Frustum(), m = new THREE.Matrix4(), cuenta = {};
      cam.updateMatrixWorld(); m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m);
      function nombre(o) {
        for (var n = o; n; n = n.parent) {
          if (n.el && n.el.id) return '#' + n.el.id;
          if (n.el && n.el.classList && n.el.classList.length) return '.' + n.el.classList[0];
          if (n.name && n.parent && n.parent.isScene) return n.name;
          if (n.parent && n.parent.isScene) return n.el ? n.el.tagName.toLowerCase() + (n.el.getAttribute('mixin') ? '[' + n.el.getAttribute('mixin') + ']' : '') : (n.type || 'grupo');
        }
        return 'otro';
      }
      (function bajar(o) {
        if (!o.visible) return;
        if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.material) {
          var dentro = !o.frustumCulled;
          if (!dentro) { try { if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); dentro = fr.intersectsObject(o); } catch (e) { dentro = true; } }
          if (dentro) {
            var k = nombre(o) + (o.isInstancedMesh ? ' (instancias)' : ''), mats = Array.isArray(o.material) ? o.material.length : 1;
            cuenta[k] = (cuenta[k] || 0) + mats;
          }
        }
        for (var i = 0; i < o.children.length; i++) bajar(o.children[i]);
      })(esc.object3D);
      return Object.keys(cuenta).map(function (k) { return { k: k, n: cuenta[k] }; }).sort(function (a, b) { return b.n - a.n; });
    }
    function consejo(R) {
      var c = [];
      if (R.sinExplicar > 3) c.push('El tiempo "no explicado" es alto: el cuello de botella es la TARJETA DE VIDEO (dibujar la imagen), no el código. Ayuda: menos resolución (la sala ya la ajusta sola), menos luces, menos transparencias (haces, halos, humo).');
      var top = R.filas[0];
      if (top && top.porCuadro > 3) c.push('Lo que más pesa del código: «' + top.k + '» (' + top.porCuadro.toFixed(2) + ' ms por cuadro, pico ' + top.max.toFixed(1) + ' ms).');
      R.filas.slice(0, 8).forEach(function (f) { if (f.max > 25) c.push('«' + f.k + '» tuvo un pico de ' + f.max.toFixed(0) + ' ms: eso es un tirón visible.'); });
      if (R.llamadas > 400) c.push('Hay ' + R.llamadas + ' dibujos por cuadro (draw calls): arriba de ~300 empieza a pesar en laptops.');
      if (R.programas > 60) c.push(R.programas + ' programas de sombreado: cada material distinto es uno; prepararlos da tirones la primera vez.');
      if (!c.length) c.push('Todo en orden en los últimos 5 s.');
      return c;
    }
    function texto() {
      var R = resumen(), L = [];
      L.push('=== RENDIMIENTO · últimos 5 s ===');
      L.push('FPS ' + R.fps.toFixed(0) + ' · cuadro prom ' + R.prom.toFixed(1) + ' ms · p95 ' + R.p95.toFixed(1) + ' · peor ' + R.peor.toFixed(0) + ' ms · lentos(>33ms) ' + R.lentos + '/' + R.n);
      L.push('Dibujos ' + R.llamadas + ' · triángulos ' + R.tri + ' · texturas ' + R.texturas + ' · geometrías ' + R.geometrias + ' · programas ' + R.programas);
      L.push('Resolución ' + Math.round(R.escala * 100) + '% · pixelRatio ' + (R.pixeles || 0).toFixed(2) + ' · lienzo ' + R.lienzo + (R.reposo ? ' · en reposo' : '') + (R.memoria != null ? ' · memoria JS ' + R.memoria + ' MB' : ''));
      var GI = S3D.Gama && S3D.Gama.info ? S3D.Gama.info() : null;
      if (GI) L.push('Calidad ' + GI.nivel + (GI.automatica ? ' (automática)' : ' (fija)') + ' · pantalla ' + GI.pantallaHz + ' Hz · meta ' + GI.meta + ' · medido ' + GI.fps + ' cps · tirones ' + GI.tirones + (GI.sinSubir ? ' · ya no intenta subir' : '') + (GI.tarjeta ? ' · tarjeta: ' + GI.tarjeta : ''));
      var EF = S3D.Fluidez && S3D.Fluidez.estado ? S3D.Fluidez.estado() : null;
      if (EF) L.push('Ritmo: ' + (EF.ritmoParejo ? '30 cuadros PAREJOS (el equipo no sostenía 60 al caminar; los FPS de arriba cuentan también los cuadros que se saltan)' : 'libre, hasta 60') +
        ' · veces que se fijó en 30: ' + EF.vecesParejo + ' · texturas por subir ' + EF.texturasPorSubir + ' (subidas ' + EF.texturasSubidas + ') · sombreadores preparados ' + EF.sombreadoresPreparados + ' veces');
      L.push('Cuadro normal de tu pantalla ' + R.base.toFixed(1) + ' ms · tiempo extra que NO es del código (tarjeta de video / navegador): ' + R.sinExplicar.toFixed(2) + ' ms por cuadro');
      L.push('');
      L.push('--- Lo que más pesa (tiempo propio: ms por cuadro · pico · % del tiempo) ---');
      R.filas.slice(0, 18).forEach(function (f) { L.push(pad(f.porCuadro.toFixed(2), 7) + '  ' + pad(f.max.toFixed(1), 6) + '  ' + pad(f.pct.toFixed(1) + '%', 6) + '  ' + f.k); });
      L.push('');
      L.push('--- Tirones recientes (>40 ms) ---');
      if (!tirones.length) L.push('(ninguno)');
      tirones.slice(0, 12).forEach(function (q) {
        var hace = ((ahora() - q.t) / 1000).toFixed(0);
        L.push('hace ' + hace + ' s · ' + q.dur.toFixed(0) + ' ms' + (q.caminando ? ' (caminando)' : '') + ' → ' +
          q.top.map(function (x) { return x[0] + ' ' + x[1].toFixed(1); }).join(' | ') + (q.sinExplicar > 8 ? ' | tarjeta de video/navegador ' + q.sinExplicar.toFixed(0) : ''));
      });
      if (largas.length) {
        L.push('');
        L.push('--- Tareas largas del navegador ---');
        largas.slice(0, 6).forEach(function (q) { L.push(q.dur.toFixed(0) + ' ms (' + q.nombre + ')'); });
      }
      var EB = S3D.Bienvenida && S3D.Bienvenida._perf && S3D.Bienvenida._perf.estado ? S3D.Bienvenida._perf.estado() : null;
      if (EB) {
        L.push('');
        L.push('--- Sala de bienvenida ---');
        if (EB.lucesFusionadas) L.push('manchas de luz pintadas juntadas en 1 dibujo: ' + EB.lucesFusionadas);
        L.push('armada ' + (EB.armado ? 'sí' : 'no') + ' · estás dentro ' + (EB.dentro ? 'sí' : 'no') + ' · sonido ' + (EB.sonido ? 'sonando' : 'apagado') + ' · piezas con clic ' + EB.piezasConClic + (EB.apuntando ? ' · apuntas a «' + EB.apuntando + '»' : ''));
        if (EB.televisor) L.push('televisor: ' + EB.televisor.videos + ' videos · imágenes cargadas ' + EB.televisor.cargadas + ' · en pantalla el n.º ' + (EB.televisor.viendo + 1));
        if (EB.polvo) L.push('polvo: ' + EB.polvo.dibujadas + ' de ' + EB.polvo.motas + ' motas · ' + (EB.polvo.visible ? 'visible' : 'apagado'));
        if (EB.saludo) L.push('saludo: ' + (EB.saludo.mostrando ? 'hablando' : 'en silencio') + ' (globo ' + EB.saludo.alfa + ')');
        L.push('letrero «Comienza aquí»: ' + (EB.letrero.hecho ? (EB.letrero.puerta ? 'puesto en x ' + EB.letrero.puerta.x.toFixed(1) + ', z ' + EB.letrero.puerta.z.toFixed(1) : 'no hizo falta') : 'buscando (intento ' + EB.letrero.intentos + ')') + ' · caminos calculados ' + EB.letrero.caminos);
      }
      if (R.llamadas > 300) {
        /* recorrer toda la escena cuesta unos ms: se recalcula cada 4 s, no en cada repintado */
        if (!qdCache || ahora() - qdCache.t > 4000) qdCache = { t: ahora(), d: quienDibuja() };
        var DD = qdCache.d;
        if (DD.length) {
          L.push('');
          L.push('--- Quién dibuja más (piezas visibles en la cámara, por grupo) ---');
          DD.slice(0, 10).forEach(function (q) { L.push(pad(q.n, 5) + '  ' + q.k); });
        }
      }
      L.push('');
      L.push('--- Qué hacer ---');
      consejo(R).forEach(function (c) { L.push('• ' + c); });
      return L.join('\n');
    }
    function pad(s, n) { s = String(s); while (s.length < n) s = ' ' + s; return s; }
    function abrir() {
      if (!caja) {
        caja = document.createElement('div');
        caja.className = 'mm-terminal';
        caja.setAttribute('role', 'region'); caja.setAttribute('aria-label', 'Terminal de rendimiento');
        caja.style.cssText = 'position:fixed;left:12px;top:12px;z-index:2147483600;width:min(720px,calc(100vw - 24px));max-height:calc(100vh - 24px);display:flex;flex-direction:column;background:rgba(6,10,8,.94);color:#b8f5c8;border:1px solid #2f6b44;border-radius:10px;box-shadow:0 20px 50px rgba(0,0,0,.6);font:12px/1.45 ui-monospace,Consolas,"Courier New",monospace';
        var barra = document.createElement('div');
        barra.style.cssText = 'display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid #2f6b44';
        barra.innerHTML = '<b style="flex:1;color:#6ef0a0">▌ terminal de rendimiento <span style="color:#7aa88a;font-weight:400">(º o F9 para cerrar)</span></b>';
        [['Pausar', function (b) { pausado = !pausado; b.textContent = pausado ? 'Seguir' : 'Pausar'; }],
         ['Limpiar', function () { marcos.length = 0; tirones.length = 0; largas.length = 0; pintar(); }],
         ['Copiar informe', function (b) { var t = texto(); try { navigator.clipboard.writeText(t).then(function () { b.textContent = 'Copiado ✓'; setTimeout(function () { b.textContent = 'Copiar informe'; }, 1500); }); } catch (e) { console.log(t); } }],
         ['✕', function () { cerrar(); }]].forEach(function (q) {
          var b = document.createElement('button'); b.type = 'button'; b.textContent = q[0];
          b.style.cssText = 'font:inherit;color:#b8f5c8;background:#10261a;border:1px solid #2f6b44;border-radius:6px;padding:3px 8px;cursor:pointer';
          b.addEventListener('click', function (e) { e.stopPropagation(); q[1](b); });
          b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
          barra.appendChild(b);
        });
        cuerpo = document.createElement('pre');
        cuerpo.style.cssText = 'margin:0;padding:10px;overflow:auto;white-space:pre-wrap;flex:1';
        caja.appendChild(barra); caja.appendChild(cuerpo);
        caja.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        document.body.appendChild(caja);
      }
      caja.style.display = 'flex';
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pintar(); clearInterval(reloj); reloj = setInterval(pintar, 700);
    }
    function cerrar() { if (caja) caja.style.display = 'none'; clearInterval(reloj); reloj = null; }
    function pintar() { if (cuerpo && !pausado) cuerpo.textContent = texto(); }
    document.addEventListener('keydown', function (e) {
      if (e.code !== 'Backquote' && e.code !== 'F9') return;
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      e.preventDefault();
      /* dic. 2026: la terminal vive dentro del panel de depuración (pestaña «Fluidez»); esta caja solo queda de respaldo */
      var P = window.MarDepuracion && window.MarDepuracion.panel;
      if (P) { if (caja) cerrar(); P.alternar('fluidez'); return; }
      if (caja && caja.style.display !== 'none') cerrar(); else abrir();
    }, true);
    console.info('%c[Depuración] Pulsa º (la tecla a la izquierda del 1), F9 o Ctrl+Shift+D para abrir el panel de depuración.', 'color:#2f9e5c;font-weight:bold');
    function limpiar() { marcos.length = 0; tirones.length = 0; largas.length = 0; }
    /* el último tirón con sus culpables (para que el aviso de la consola diga quién fue) */
    function ultimoTiron() { return tirones[0] || null; }
    return { activo: true, enganchar: enganchar, abrir: abrir, texto: texto, limpiar: limpiar, ultimoTiron: ultimoTiron, esPausa: esPausa };
  })(); S3D.Perf = Perf;
});