/* navegacion/fluidez-al-caminar.js
   FLUIDEZ AL CAMINAR
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 6363–6521).
   Comparte con otros archivos: Fluidez.
   Usa de otros archivos: DEPURAR, Museo.
*/
SalaPartes.parte('navegacion/fluidez-al-caminar', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var DEPURAR = S3D.DEPURAR, Museo = S3D.Museo;

  /* ======================================================================
     FLUIDEZ AL CAMINAR
     Evita que el visitante "se detenga" de repente mientras camina:
     1. Si un cuadro tarda (el equipo se atora un instante), el paso no se pierde:
        se avanza lo que corresponde al tiempo real (con tope, sin atravesar muros).
     2. Las fotos se suben a la tarjeta de video poco a poco mientras estás quieto,
        no la primera vez que aparecen frente a ti (ese era el tirón al llegar a otra sección).
     3. La resolución adaptable ya no cambia mientras caminas (cada cambio es un tirón):
        espera a que te detengas, y no sube y baja a cada rato.
     4. Con ?debug=1 la consola avisa de cada tirón largo y qué estaba pasando.
     5. RITMO PAREJO: si el equipo no alcanza a sostener 60 cuadros al caminar (salta de 60 a 20 y se
        siente a jalones), la sala se fija en 30 cuadros PAREJOS: dibuja uno sí y uno no, siempre igual.
        30 constantes se ven más suaves que 60 que caen a 20. Cada rato prueba si ya puede volver a 60.
        (Se apaga con CONFIG.ritmoParejo = false.)
     6. Las texturas se suben primero las más CERCANAS, también mientras caminas (las chicas, de una en
        una), y los sombreadores de todo lo cargado se preparan en las pausas: así no se suben ni se
        preparan de golpe la primera vez que algo aparece frente a ti (esos eran los tirones de 50–90 ms).
     ====================================================================== */
  var Fluidez = (function () {
    var listo = false, escena = null, jugador = null, cam = null;
    var TOPE_PASO = 90;              // ms de movimiento que se recuperan como máximo en un cuadro lento

    function caminanteDe() { return jugador && jugador.components && jugador.components.caminante; }
    /* girar la vista (ratón, dedo o flechas) también es "moverse": nada pesado mientras miras alrededor */
    var ultimoGiro = 0;
    ['mousemove', 'touchmove', 'pointermove'].forEach(function (ev) {
      document.addEventListener(ev, function (e) {
        if (ev === 'mousemove' && !document.pointerLockElement && !(e.buttons & 1)) return;
        ultimoGiro = performance.now();
      }, { passive: true });
    });
    function caminando() {
      if (performance.now() - ultimoGiro < 450) return true;
      var c = caminanteDe(); if (!c) return false;
      var k = c.teclas || {}, j = c.joy || {};
      return !!(k.KeyW || k.KeyA || k.KeyS || k.KeyD || k.ArrowUp || k.ArrowDown || k.ArrowLeft || k.ArrowRight || (j.m > 0.12));
    }

    /* 1. el paso no se pierde en un cuadro lento */
    function pasoCompleto() {
      var c = caminanteDe();
      if (!c || c.__fluido || typeof c.tick !== 'function') return !!(c && c.__fluido);
      var original = c.tick;
      c.tick = function (t, dt) {
        /* el componente original recorta cada cuadro a 30 ms: con un cuadro de 100 ms se avanzaba un tercio
           y parecía que el visitante se frenaba. Se reparte el tiempo real en tramos de 30 ms. */
        if (!dt || dt <= 30) return original.call(this, t, dt);
        var resto = Math.min(dt, TOPE_PASO);
        while (resto > 0.5) { var p = Math.min(30, resto); original.call(this, t, p); resto -= p; }
      };
      c.__fluido = true;
      return true;
    }

    /* 2. subir texturas a la tarjeta de video de a poco, cuando no estás caminando */
    var porSubir = [], vistas = new Set();
    function juntarTexturas() {
      if (!escena || !escena.object3D) return;
      escena.object3D.traverse(function (o) {
        if (!o.isMesh && !o.isSprite && !o.isPoints) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
          if (!m) return;
          ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap'].forEach(function (k) {
            var t = m[k];
            if (!t || !t.isTexture || t.isVideoTexture || vistas.has(t)) return;
            vistas.add(t); porSubir.push({ t: t, o: o });
          });
        });
      });
    }
    var subidas = 0, ultimaCaminando = 0, PJ = null, PO = null;
    function yaSubida(r, t) { try { var p = r.properties && r.properties.get(t); return !!(p && p.__webglTexture && p.__version === t.version); } catch (e) { return false; } }
    function pixeles(t) { var im = t.image; return im && im.width ? im.width * im.height : 0; }
    /* la más cercana a ti primero (lo que vas a ver enseguida) */
    function laMasCercana(r, soloChicas) {
      if (!jugador) return -1;
      PJ = PJ || new THREE.Vector3(); PO = PO || new THREE.Vector3();
      jugador.object3D.getWorldPosition(PJ);
      var mejor = -1, dMin = Infinity, lim = Math.min(porSubir.length, 400);
      for (var i = 0; i < lim; i++) {
        var q = porSubir[i];
        if (!q.t.image || yaSubida(r, q.t)) { porSubir.splice(i, 1); i--; lim--; continue; }
        if (soloChicas && pixeles(q.t) > 512 * 512) continue;
        q.o.getWorldPosition(PO);
        var d = (PO.x - PJ.x) * (PO.x - PJ.x) + (PO.z - PJ.z) * (PO.z - PJ.z);
        if (d < dMin) { dMin = d; mejor = i; }
      }
      return mejor;
    }
    function subirAlgunas() {
      var r = escena && escena.renderer;
      if (!r || !r.initTexture || !porSubir.length || Museo.abierto || document.hidden) return;
      var ahora = performance.now();
      if (caminando()) {
        /* caminando: solo una chica de vez en cuando (sube en ~1 ms), para que lo cercano ya esté listo */
        if (ahora - ultimaCaminando < 450) return;
        ultimaCaminando = ahora;
        var c = laMasCercana(r, true); if (c < 0) return;
        try { r.initTexture(porSubir.splice(c, 1)[0].t); subidas++; } catch (e) {}
        return;
      }
      var limite = ahora + 6, n = 0;                          // en pausa: hasta 6 ms, de la más cercana a la más lejana
      while (porSubir.length && performance.now() < limite && n < 2) {
        var k = laMasCercana(r, false); if (k < 0) break;
        try { r.initTexture(porSubir.splice(k, 1)[0].t); subidas++; n++; } catch (e) {}
      }
    }
    /* sombreadores: se preparan en las pausas, no la primera vez que algo aparece frente a ti.
       ANTES: cada 20 s se volvía a preparar TODA la escena aunque no hubiera nada nuevo (tareas de 50–90 ms
       que el medidor no veía y salían como «tarjeta de video/navegador»).
       AHORA: se recorre la escena buscando materiales que aún no se han preparado; si no hay ninguno no se
       hace nada, y si los hay se preparan SOLO esos objetos, unos pocos por rato libre. */
    var ultimaCompilacion = 0, compilaciones = 0, materialesListos = new WeakSet(), colaCompilar = [], compilando = false;
    function materialesDe(o) { var m = o.material; return !m ? [] : Array.isArray(m) ? m : [m]; }
    function buscarNuevos() {
      var nuevos = [];
      escena.object3D.traverse(function (o) {
        if (!o.isMesh && !o.isPoints && !o.isLine && !o.isSprite) return;
        var ms = materialesDe(o), falta = false;
        for (var i = 0; i < ms.length; i++) if (ms[i] && !materialesListos.has(ms[i])) { falta = true; break; }
        if (falta) nuevos.push(o);
      });
      return nuevos;
    }
    function prepararSombreadores() {
      var r = escena && escena.renderer, cam = escena && escena.camera;
      /* dic. 2026: con compileAsync (el navegador prepara los sombreadores EN PARALELO, sin detener la sala) se puede
         preparar aunque camines, y se revisa más seguido: lo nuevo que aparece al cruzar una sección queda listo antes
         de verlo. Antes, compile() bloqueaba 100–200 ms por material; si echabas a andar en ese momento, el tirón caía encima. */
      var asincrono = !!r && typeof r.compileAsync === 'function';
      if (!r || !r.compile || !cam || (caminando() && !asincrono) || Museo.abierto || document.hidden || compilando) return;
      var ahora = performance.now();
      if (ahora - ultimaCompilacion < (asincrono ? 2500 : compilaciones < 3 ? 4000 : 8000)) return;
      ultimaCompilacion = ahora;
      colaCompilar = buscarNuevos();
      if (!colaCompilar.length) return;                       /* nada nuevo: no se toca la tarjeta de video */
      compilando = true;
      var t00 = performance.now(), hechos = 0;
      if (asincrono) {
        /* todos juntos en un grupo temporal: una sola llamada que no bloquea */
        var lista = colaCompilar.filter(function (o) { return o && o.parent; }); colaCompilar = [];
        /* dic. 2026: en gráficas integradas, pocos objetos por vez (lo que queda se toma en la siguiente vuelta): muchos
           sombreadores juntos en una Intel vieja pueden tardar segundos y Windows reinicia la tarjeta (pantalla negra) */
        var tope = window.FOCINE_EQUIPO_MODESTO ? 4 : window.FOCINE_GPU_INTEGRADA ? 8 : 60;
        if (lista.length > tope) lista = lista.slice(0, tope);
        var hecho = function () {
          lista.forEach(function (o) { materialesDe(o).forEach(function (m) { if (m) materialesListos.add(m); }); });
          compilando = false; compilaciones++;
          if (DEPURAR) console.info('[Fluidez] sombreadores de ' + lista.length + ' objetos nuevos preparados en paralelo (' + (performance.now() - t00).toFixed(0) + ' ms, sin detener la sala)');
        };
        var pend = lista.length, uno = function () { if (--pend <= 0) hecho(); };
        if (!pend) { hecho(); return; }
        /* dic. 2026: lo OCULTO también se prepara. compile() de three solo recorre lo visible, y los marcos de una sección que
           se arma en reposo (o una maqueta lejana) están ocultos hasta que aparecen: su material se preparaba de golpe en
           el primer cuadro en que se veían (tirones de ~180 ms en «dibujar»). Se hacen visibles SOLO durante la llamada
           (la parte que recorre la escena es inmediata) y se regresan como estaban: en pantalla no cambia nada. */
        lista.forEach(function (o) {
          var ocultos = [];
          if (!S3D.CONFIG || S3D.CONFIG.precalentarOcultos !== false) o.traverse(function (x) { if (!x.visible) { ocultos.push(x); x.visible = true; } });
          try { var pr = r.compileAsync(o, cam, escena.object3D); if (pr && pr.then) pr.then(uno, uno); else uno(); } catch (e) { uno(); }
          for (var k = 0; k < ocultos.length; k++) ocultos[k].visible = false;
        });
        return;
      }
      var lote = function (plazo) {
        var t0 = performance.now(), tope = plazo && plazo.timeRemaining ? Math.max(2, plazo.timeRemaining() - 2) : 4;
        while (colaCompilar.length && performance.now() - t0 < tope) {
          if (caminando()) break;                             /* empezaste a caminar: sigue en el próximo rato libre */
          var o = colaCompilar.shift();
          if (!o || !o.parent) continue;
          try { r.compile(o, cam, escena.object3D); hechos++; } catch (e) {}
          materialesDe(o).forEach(function (m) { if (m) materialesListos.add(m); });
        }
        if (colaCompilar.length) { if (window.requestIdleCallback) window.requestIdleCallback(lote, { timeout: 4000 }); else setTimeout(lote, 120); return; }
        compilando = false; compilaciones++;
        if (DEPURAR) console.info('[Fluidez] sombreadores de ' + hechos + ' objetos nuevos preparados (' + (performance.now() - t00).toFixed(0) + ' ms en total, programas: ' + ((r.info && r.info.programs) ? r.info.programs.length : '?') + ')');
      };
      if (window.requestIdleCallback) window.requestIdleCallback(lote, { timeout: 4000 }); else setTimeout(lote, 50);
    }

    /* 5. RITMO PAREJO: 30 cuadros constantes cuando 60 no se sostienen */
    /* ventana circular de duraciones de cuadro: agregar y vaciar no mueven memoria (antes push + shift en cada cuadro)
       y lleva la cuenta de cuadros caídos al día, sin recorrer la lista */
    function Ventana(tam, umbral) {
      this.datos = new Float64Array(tam); this.orden = new Float64Array(tam);
      this.tam = tam; this.umbral = umbral; this.length = 0; this.sig = 0; this.caidos = 0;
    }
    Ventana.prototype.agregar = function (v) {
      if (this.length === this.tam) { if (this.datos[this.sig] > this.umbral) this.caidos--; }
      else this.length++;
      this.datos[this.sig] = v; if (v > this.umbral) this.caidos++;
      this.sig = (this.sig + 1) % this.tam;
    };
    Ventana.prototype.vaciar = function () { this.length = 0; this.sig = 0; this.caidos = 0; };
    Ventana.prototype.percentil = function (p) {
      var n = this.length, o = this.orden.subarray(0, n);
      o.set(this.datos.subarray(0, n)); o.sort();                 /* orden numérico nativo del arreglo tipado */
      return o[Math.floor(n * p)];
    };
    var tope = { activo: false, ultimo: 0, muestras: new Ventana(100, 24), tras: new Ventana(150, 24), recien: false, desde: 0, apagadoEn: -1e9, veces: 0, revisadoP90: 0 };
    function ritmoParejo() {
      var r = escena && escena.renderer;
      if (!r || r.__mmParejo || (S3D.CONFIG && S3D.CONFIG.ritmoParejo === false)) return;
      r.__mmParejo = true;
      /* si la calidad cambia, se vuelve a medir desde cero (la nueva calidad quizá ya sostiene 60) */
      try {
        if (S3D.Gama && S3D.Gama.alCambiar) S3D.Gama.alCambiar(function () {
          tope.muestras.vaciar(); tope.tras.vaciar();
          if (tope.activo) { tope.activo = false; tope.apagadoEn = performance.now(); if (DEPURAR) console.info('[Fluidez] cambió la calidad: se prueba otra vez a 60'); }
        });
      } catch (e) {}
      var dibujar = r.render;
      r.render = function (esc3D) {
        if (esc3D === escena.object3D && r.getRenderTarget() === null && !(r.xr && r.xr.isPresenting)) {
          if (tope.activo) {
            var ahora = performance.now();
            if (ahora - tope.ultimo < 27) return;                  // uno sí, uno no (a 60 Hz): siempre 33 ms entre cuadros
            tope.ultimo = ahora;
          }
          tope.recien = true;
        }
        return dibujar.apply(r, arguments);
      };
      var antes = performance.now();
      (function medir() {
        var ahora = performance.now(), dt = ahora - antes; antes = ahora;
        var rend = escena.systems && escena.systems.rendimiento;
        if (!document.hidden && !Museo.abierto && !Museo.enPortada && dt < 250 && !(rend && rend.enReposo)) {
          if (tope.activo) { if (tope.recien) tope.tras.agregar(dt); }
          else tope.muestras.agregar(dt);
          decidir(ahora, rend);
        }
        tope.recien = false;
        requestAnimationFrame(medir);
      })();
    }
    function decidir(ahora, rend) {
      if (!tope.activo) {
        var m = tope.muestras; if (m.length < 100 || ahora - tope.apagadoEn < 8000) return;
        var parte = m.caidos / m.length, enMinimo = !rend || rend.escala <= rend.data.escalaMin + 0.01;
        /* ORDEN de lo que se intenta (lo que de verdad aligera a la tarjeta de video va primero):
           1) la resolución baja sola, 2) la CALIDAD baja sola (alta → media → baja: menos haces, humo, brillos,
           distancia…), y solo si ya está en baja y todavía se cae, 3) ritmo parejo a 30.
           (Antes el ritmo parejo entraba enseguida y escondía la lentitud: la calidad se quedaba en alta.) */
        var Gm = S3D.Gama, gi = Gm && Gm.info ? Gm.info() : null;
        /* dic. 2026: con calidad FIJA, los 30 parejos solo entran cuando el alivio (menos distancia y resolución) ya se
           agotó; antes entraban enseguida y la sala se quedaba en 30–37 aunque pudiera ir a 60 con menos detalle */
        var yaEnBaja = !gi || gi.nivel === 'baja' || (!gi.automatica && (gi.alivio || 0) >= 3);
        /* primero se agota la resolución (no quita nada de la sala); los 30 parejos entran antes solo si va rarísimo */
        if (yaEnBaja && ((parte > 0.22 && enMinimo) || parte > 0.7)) {
          tope.activo = true; tope.desde = ahora; tope.tras.vaciar(); tope.veces++;
          if (DEPURAR) console.info('[Fluidez] ritmo parejo: 30 cuadros constantes (' + Math.round(parte * 100) + '% de cuadros caídos a 60)');
        }
        return;
      }
      /* ¿ya alcanzaría 60? si lo que tarda cada cuadro dibujado cabe holgado en 16.7 ms, se vuelve a probar 60 */
      var tr = tope.tras, espera = tope.veces > 2 ? 20000 : 8000;   /* se vuelve a probar 60 antes que antes */
      if (tr.length < 150 || ahora - tope.desde < espera) return;
      /* el percentil se calcula a lo más 4 veces por segundo (antes se ordenaba la lista en cada cuadro) */
      if (ahora - tope.revisadoP90 < 250) return;
      tope.revisadoP90 = ahora;
      var p90 = tr.percentil(0.9);
      if (p90 <= 18.5) {
        tope.activo = false; tope.apagadoEn = ahora; tope.muestras.vaciar();
        if (DEPURAR) console.info('[Fluidez] vuelve a 60 cuadros (cada cuadro tarda ' + p90.toFixed(1) + ' ms)');
      }
    }

    /* 3. resolución adaptable: sin cambios mientras caminas y sin subir-bajar seguido */
    function resolucionTranquila() {
      var rend = escena && escena.systems && escena.systems.rendimiento;
      if (!rend || rend.__tranquilo || typeof rend.tick !== 'function') return;
      rend.__tranquilo = true;
      var malos = 0, buenos = 0, ultimoCambio = 0, muyMalos = 0;
      /* el equipo recuerda su resolución cómoda: la próxima visita empieza ahí (sin trabarse mientras la encuentra) */
      var CLAVE_ESC = 'focine-escala-sala';
      try {
        var guardada = parseFloat(localStorage.getItem(CLAVE_ESC));
        if (guardada >= rend.data.escalaMin && guardada < 1) { rend.escala = guardada; rend.aplicar(); ultimoCambio = performance.now(); }
      } catch (e) {}
      function recordar(v) { try { localStorage.setItem(CLAVE_ESC, String(v)); } catch (e) {} }
      rend.tick = function (t, dt) {
        if (!this.data.adaptable || !dt || dt > 250 || document.hidden) return;
        if (this.enReposo) { this.acum = 0; this.frames = 0; return; }
        if (this.espera > 0) { this.espera -= dt; return; }
        this.acum += dt; this.frames++;
        if (this.acum < 2000) return;
        var fps = this.fpsNormal ? this.fpsNormal(this.frames * 1000 / this.acum) : this.frames * 1000 / this.acum;   /* en teléfono, 30 elegidos = "a tiempo" */
        this.acum = 0; this.frames = 0;
        if (tope.activo) { malos = 0; buenos = 0; muyMalos = 0; return; }   // a ritmo parejo no se cuenta: los cuadros se saltan a propósito
        if (fps < this.data.fpsMinimo) { malos++; buenos = 0; }
        else if (fps > this.data.fpsHolgado) { buenos++; malos = 0; }
        else { malos = 0; buenos = 0; }
        muyMalos = fps < 32 ? muyMalos + 1 : 0;
        var ahora = performance.now();
        /* muy lento (menos de 32 cuadros por segundo, 4 s seguidos): se baja YA, aunque estés caminando:
           un solo ajuste se nota menos que seguir trabado */
        var urgente = muyMalos >= 2 && this.escala > this.data.escalaMin && ahora - ultimoCambio > 4000;
        if (!urgente && ahora - ultimoCambio < 7000) return;   // un cambio a la vez (antes 12 s: tardaba medio minuto en encontrar su resolución)
        var nueva = this.escala;
        if (urgente || malos >= 2) nueva = Math.max(this.data.escalaMin, this.escala - 0.15);   // 4 s seguidos lento
        else if (buenos >= 4) nueva = Math.min(1, this.escala + 0.1);                            // 8 s seguidos sobrado
        if (nueva === this.escala) return;
        if (!urgente && caminando()) return;                   // espera a que te detengas: el cambio no se nota
        this.escala = nueva; malos = 0; buenos = 0; muyMalos = 0; ultimoCambio = ahora;
        recordar(nueva);
        this.aplicar();
        this.espera = 3000;
        if (DEPURAR) console.info('[Fluidez] resolución → ' + Math.round(nueva * 100) + '%');
      };
    }

    /* 4. con ?debug=1: avisar de tirones largos */
    function vigilarTirones() {
      if (!DEPURAR) return;
      var antes = performance.now(), ultimos = 0;
      (function bucle() {
        var ahora = performance.now(), d = ahora - antes;
        antes = ahora;
        if (d > 160 && !document.hidden && ahora - ultimos > 1000) {
          ultimos = ahora;
          var carga = document.getElementById('carga'), enCarga = carga && !carga.classList.contains('is-lista');
          var detalle = ' · texturas por subir: ' + porSubir.length + ' · resolución: ' + Math.round(((escena.systems.rendimiento || {}).escala || 1) * 100) + '%';
          /* más de 5 s sin cuadros no es un tirón: la página estuvo detenida (otra ventana encima, un diálogo,
             las herramientas del navegador en pausa…). Y lo que pasa con la pantalla del tren puesta es la carga. */
          if (d > 5000) console.info('[Fluidez] pausa de ' + Math.round(d / 1000) + ' s (la página estuvo detenida: otra ventana, un diálogo o la consola en pausa; no es un tirón)');
          else if (enCarga) console.info('[Fluidez] durante la carga (tren): ' + Math.round(d) + ' ms' + detalle);
          else (function (dur, cam0, det) {
            /* dic. 2026: el aviso dice QUIÉN causó el tirón (lo que midió la pestaña Fluidez en ese mismo cuadro) */
            setTimeout(function () {
              var P = S3D.Perf, q = P && P.ultimoTiron ? P.ultimoTiron() : null, quien = '';
              /* dic. 2026: si la pestaña Fluidez no lo contó como tirón porque la ventana se ocultó o perdió el foco
                 en ese rato (o pasó de 1.5 s casi sin código), fue una PAUSA: antes salía como «tirón de 3053 ms ·
                 tarjeta de video 3015 ms» al cambiar de ventana. */
              var real = q && Math.abs(q.dur - dur) < 25;
              if (!real && P && P.esPausa && P.esPausa(performance.now() - 80, dur, 0)) {
                console.info('[Fluidez] pausa de ' + (dur >= 1000 ? (dur / 1000).toFixed(1) + ' s' : Math.round(dur) + ' ms') + ' (la ventana estuvo tapada, en segundo plano o sin foco; no es un tirón)');
                return;
              }
              if (real) {
                quien = q.top.filter(function (x) { return x[1] >= 1; }).map(function (x) { return x[0] + ' ' + x[1].toFixed(0) + ' ms'; }).join(' | ');
                if (q.sinExplicar > 15) quien += (quien ? ' | ' : '') + 'tarjeta de video/navegador ' + q.sinExplicar.toFixed(0) + ' ms';
              }
              console.warn('[Fluidez] tirón de ' + Math.round(dur) + ' ms' + (cam0 ? ' (caminando)' : '') + det + (quien ? ' · causa: ' + quien : ' · detalle en Depuración → 🚀 Fluidez'));
            }, 80);
          })(d, caminando(), detalle);
        }
        requestAnimationFrame(bucle);
      })();
    }

    function arranque() {
      if (listo) return;
      escena = Museo.escena || document.querySelector('a-scene');
      jugador = document.getElementById('player');
      if (!escena || !jugador) return;
      listo = true;
      var intentos = 0;
      (function enganchar() {
        var ok = pasoCompleto();
        if (!ok && ++intentos < 40) setTimeout(enganchar, 500);
      })();
      resolucionTranquila();
      vigilarTirones();
      ritmoParejo();
      setInterval(prepararSombreadores, 2000);
      /* cada pocos segundos se buscan texturas nuevas (fotos que terminaron de cargar, exterior…) */
      var buscar = function () { juntarTexturas(); };
      setTimeout(buscar, 1500);
      setInterval(buscar, 5000);
      setInterval(subirAlgunas, 250);
      if (DEPURAR) window.__mmFluidez = { pendientes: function () { return porSubir.length; }, subidas: function () { return subidas; }, ritmo: estado };
    }
    function estado() { return { ritmoParejo: tope.activo, vecesParejo: tope.veces, texturasPorSubir: porSubir.length, texturasSubidas: subidas, sombreadoresPreparados: compilaciones }; }

    /* PARA REVISAR: en la consola escribe  focineDibujos()  y dice de dónde salen los dibujos (draw calls) que
       se ven AHORA desde donde estás: cuántos por cada grupo de la escena. Solo cuenta lo que está a la vista. */
    function dibujosPorGrupo() {
      if (!escena || !escena.camera) return null;
      var cam = escena.camera, fr = new THREE.Frustum(), m4 = new THREE.Matrix4(), esf = new THREE.Sphere(), cuenta = {}, total = 0, tris = {};
      cam.updateMatrixWorld(); m4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(m4);
      function etiqueta(o) {
        var x = o, hijo = null;
        while (x.parent && x.parent !== escena.object3D) { hijo = x; x = x.parent; }
        var el = x.el, base = el ? (el.id ? '#' + el.id : el.getAttribute && el.getAttribute('class') ? '.' + el.getAttribute('class') : el.tagName.toLowerCase()) : (x.name || x.type);
        /* dentro del edificio se distingue cada pieza por su nombre de Blender (adorno_…, Museo, piso…) */
        if (el && el.id === 'museo-modelo') { var y = o; while (y.parent && y.parent.type !== 'Scene' && !(y.parent.el === el && y.parent === el.object3D)) { if (y.name) var nom = y.name; y = y.parent; } return base + ' › ' + (nom || o.name || '?'); }
        return base + (hijo && hijo.name ? ' › ' + hijo.name : '');
      }
      escena.object3D.traverseVisible(function (o) {
        if (!(o.isMesh || o.isPoints || o.isLine || o.isSprite) || !o.geometry && !o.isSprite) return;
        if (o.frustumCulled !== false && o.geometry) {
          if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
          esf.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld);
          if (!fr.intersectsSphere(esf)) return;
        }
        var n = Array.isArray(o.material) ? o.material.length : 1, k = etiqueta(o);
        cuenta[k] = (cuenta[k] || 0) + n; total += n;
        var g = o.geometry, t = g ? (g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3 * (o.isInstancedMesh ? o.count : 1) : 0;
        tris[k] = (tris[k] || 0) + Math.round(t);
      });
      var filas = Object.keys(cuenta).map(function (k) { return { grupo: k, dibujos: cuenta[k], triangulos: tris[k] }; }).sort(function (a, b) { return b.dibujos - a.dibujos; });
      return { total: total, filas: filas.slice(0, 25) };
    }
    try {
      window.focineDibujos = function () {
        var r = dibujosPorGrupo(); if (!r) { console.log('La sala todavía no está lista'); return; }
        console.log('Dibujos a la vista desde aquí: ' + r.total + ' (el informe cuenta también lo que sale de pantalla por sombras o reflejos)');
        if (console.table) console.table(r.filas); return r;
      };
    } catch (e) {}

    return { arranque: arranque, caminando: caminando, estado: estado };
  })(); S3D.Fluidez = Fluidez;
});