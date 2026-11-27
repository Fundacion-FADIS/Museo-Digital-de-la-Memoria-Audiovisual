/* nucleo/visitas.js
   VISITAS
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 6072–6362).
   Comparte con otros archivos: Visitas.
   Usa de otros archivos: plantilla, limpiarTexto, numeroSala, factorTiempo, mostrarAviso, miniLienzo, inventarioDe, pausarJugador, cerrarModal, CONFIG, DEPURAR, ESTA_TACTIL, Museo, Sonido, Recorrido, Conexiones.
   Se leen siempre al día desde S3D: A11Y, Progreso, Favoritas, Indice, Menu, Voz.
*/
SalaPartes.parte('nucleo/visitas', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, numeroSala = S3D.numeroSala,
      factorTiempo = S3D.factorTiempo, mostrarAviso = S3D.mostrarAviso, miniLienzo = S3D.miniLienzo,
      inventarioDe = S3D.inventarioDe, pausarJugador = S3D.pausarJugador, cerrarModal = S3D.cerrarModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo,
      Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, Conexiones = S3D.Conexiones;

  /* ======================================================================
     VISITAS
     1. Película antigua: la sala en sepia, con grano, parpadeo y viñeta.
     2. Rutas por tema: recorridos cortos escritos en data.js ("rutas").
     3. Modo exposición (?expo=1): para una pantalla fija en un evento.
     4. Sin internet: guarda la sala para abrirla sin señal (usa sw.js).
     ====================================================================== */
  var Visitas = (function () {
    var EXPO = /[?&]expo=1\b/.test(window.location.search) || CONFIG.modoExposicion === true;
    function norm(t) { return String(t == null ? '' : t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim(); }

    /* ---------- 1. película antigua ---------- */
    var pelicula = false, capa = null;
    try { pelicula = localStorage.getItem('focine-pelicula') === 'on'; } catch (e) {}
    function grano() {
      /* ruido pequeño (96 px) que se repite: casi no pesa */
      var c = document.createElement('canvas'); c.width = c.height = 96;
      var x = c.getContext('2d'), d = x.createImageData(96, 96);
      for (var i = 0; i < d.data.length; i += 4) {
        var v = Math.random() * 255 | 0;
        d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = Math.random() < 0.5 ? 0 : 60;
      }
      x.putImageData(d, 0, 0);
      return c.toDataURL('image/png');
    }
    function crearCapa() {
      if (capa) return;
      capa = document.createElement('div');
      capa.className = 'mm-pelicula-capa';
      capa.setAttribute('aria-hidden', 'true');
      capa.innerHTML = plantilla('tpl-pelicula-capa');
      capa.querySelector('.mm-pelicula__grano').style.backgroundImage = 'url(' + grano() + ')';
      var escena = document.querySelector('a-scene');
      (escena || document.body).appendChild(capa);
    }
    function ponerPelicula(si, avisar) {
      pelicula = !!si;
      if (pelicula) crearCapa();
      document.documentElement.classList.toggle('mm-pelicula', pelicula);
      try { localStorage.setItem('focine-pelicula', pelicula ? 'on' : 'off'); } catch (e) {}
      if (avisar) {
        mostrarAviso(pelicula ? 'Ahora ves la sala como en una película antigua' : 'La sala vuelve a sus colores', 2800, { icono: 'info' });
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar(pelicula ? 'Modo película antigua activado.' : 'Modo película antigua desactivado.');
      }
    }

    /* ---------- 2. rutas por tema ---------- */
    var panel = null, velo = null, lista = null, abierto = false, focoPrevio = null;
    function rutasCrudas() { var s = Museo.sala; return (s && Array.isArray(s.rutas)) ? s.rutas : []; }
    function resolver(ref) {
      var r = norm(ref); if (!r) return null;
      var R = String(ref).trim().toUpperCase();
      for (var i = 0; i < Museo.obras.length; i++) {
        var el = Museo.obras[i]; if (!el.__obra) continue;
        var it = el.__obra.item;
        if (norm(it.titulo || it.nombre) === r) return el;
        if (inventarioDe(it, Museo.items.indexOf(it)) === R) return el;
        if (norm(el.__obra.punto).replace(/^punto_cuadro_/, '') === r.replace(/\s/g, '')) return el;
      }
      return null;
    }
    function rutas() {
      var out = [];
      rutasCrudas().forEach(function (r, k) {
        if (!r || !Array.isArray(r.obras)) return;
        var els = [], faltan = [];
        r.obras.forEach(function (ref) { var el = resolver(ref); if (el) { if (els.indexOf(el) < 0) els.push(el); } else faltan.push(ref); });
        if (faltan.length) console.warn('[Rutas] En la ruta «' + (r.nombre || k + 1) + '» no encontré: ' + faltan.join(', ') + '. Escribe el título exacto, el número de inventario o el lugar (cuadro3, personaje2).');
        if (!els.length) return;
        out.push({ nombre: limpiarTexto(r.nombre) || 'Ruta ' + (k + 1), descripcion: limpiarTexto(r.descripcion), els: els });
      });
      return out;
    }
    function crearPanel() {
      velo = document.createElement('div');
      velo.className = 'mm-ind-velo';
      velo.addEventListener('click', cerrarRutas);
      document.body.appendChild(velo);
      panel = document.createElement('aside');
      panel.className = 'mm-ind mm-rutas';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Rutas por tema');
      panel.innerHTML =
        '<header class="mm-ind__cab"><div><p class="mm-ind__eyebrow">Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '</p><h2>Rutas por tema</h2></div>' +
          '<button type="button" class="mm-ind__cerrar" aria-label="Cerrar las rutas"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>' +
        '<p class="mm-rutas__nota">Recorridos cortos por un solo tema. Te llevamos obra por obra.</p>' +
        '<ul class="mm-ind__lista mm-rutas__lista"></ul>';
      document.body.appendChild(panel);
      lista = panel.querySelector('.mm-rutas__lista');
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); cerrarRutas(); }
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
      document.addEventListener('keydown', function (e) { if (abierto && e.key === 'Escape' && !panel.contains(document.activeElement)) { e.preventDefault(); cerrarRutas(); } });
      ['mousedown', 'touchstart', 'wheel'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      panel.querySelector('.mm-ind__cerrar').addEventListener('click', cerrarRutas);
      lista.addEventListener('click', function (e) {
        var b = e.target.closest('.mm-ruta'); if (!b || !b.__ruta) return;
        var r = b.__ruta;
        cerrarRutas();
        Sonido.iniciar();
        setTimeout(function () { Recorrido.iniciar(0, r); }, 150);
      });
    }
    function pintarRutas() {
      lista.textContent = '';
      var rs = rutas();
      rs.forEach(function (r) {
        var li = document.createElement('li');
        var vistas = r.els.filter(function (el) { return S3D.Progreso.visto(el.__obra.item); }).length;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'mm-ruta' + (vistas >= r.els.length ? ' is-completa' : '');
        b.__ruta = r;
        b.innerHTML = plantilla('tpl-ruta');
        b.querySelector('b').textContent = r.nombre;
        var d = b.querySelector('.mm-ruta__desc'); d.textContent = r.descripcion; d.hidden = !r.descripcion;
        var min = Math.max(1, Math.round(r.els.length * 0.8));
        b.querySelector('small').textContent = 'Unos ' + min + ' min' +
          (vistas ? ' · ' + (vistas >= r.els.length ? 'ya la recorriste' : Math.floor(vistas / r.els.length * 100) + ' % visto') : '');
        b.setAttribute('aria-label', 'Empezar la ruta ' + r.nombre + ', unos ' + min + ' minutos' + (r.descripcion ? '. ' + r.descripcion : ''));
        var minis = b.querySelector('.mm-ruta__minis');
        r.els.slice(0, 4).forEach(function (el) {
          var m = miniLienzo(el), s = document.createElement('span');
          if (m) { var c = document.createElement('canvas'); c.width = c.height = 48; try { c.getContext('2d').drawImage(m, 0, 0, 48, 48); s.appendChild(c); } catch (e) {} }
          minis.appendChild(s);
        });
        li.appendChild(b);
        lista.appendChild(li);
      });
      if (!rs.length) {
        var li = document.createElement('li'); li.className = 'mm-ind__vacio';
        li.textContent = 'Esta sala todavía no tiene rutas.';
        lista.appendChild(li);
      }
    }
    function abrirRutas() {
      if (abierto || Museo.abierto || Museo.enPortada || !Museo.obras.length) return;
      S3D.Indice.cerrar(); S3D.Menu.cerrar(); Conexiones.cerrarTiempo();
      estilos();
      if (!panel) crearPanel();
      abierto = true;
      focoPrevio = document.activeElement;
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pausarJugador(true);
      pintarRutas();
      document.documentElement.classList.add('mm-ind-abierto');
      Sonido.ui();
      requestAnimationFrame(function () {
        if (!abierto) return;
        panel.classList.add('is-visible'); velo.classList.add('is-visible');
        setTimeout(function () { if (abierto) { var p = panel.querySelector('.mm-ruta') || panel.querySelector('.mm-ind__cerrar'); p.focus({ preventScroll: true }); } }, 80);
      });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Rutas por tema. ' + rutas().length + ' rutas. Elige una para empezar. Escape para cerrar.');
    }
    function cerrarRutas() {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove('is-visible'); velo.classList.remove('is-visible');
      if (!S3D.Menu.abierto() && !S3D.Indice.abierto() && !Conexiones.tiempoAbierto()) document.documentElement.classList.remove('mm-ind-abierto');
      if (!Museo.abierto && !Museo.enPortada && !S3D.Menu.abierto() && !S3D.Indice.abierto() && !Conexiones.tiempoAbierto()) pausarJugador(false);
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio) && !panel.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
    }
    function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }

    /* ---------- 3. modo exposición ---------- */
    var expo = { activo: false, ciclo: null, ultimo: 0, pausado: false, pista: null, candado: null };
    function expoEspera() { return Math.max(30, +CONFIG.exposicionEspera || 120) * 1000; }
    function expoPista(si) {
      if (!expo.pista) {
        expo.pista = document.createElement('div');
        expo.pista.className = 'mm-expo-pista';
        expo.pista.setAttribute('aria-hidden', 'true');
        expo.pista.textContent = ESTA_TACTIL ? 'Toca la pantalla para explorar' : 'Toca o mueve el ratón para explorar';
        document.body.appendChild(expo.pista);
      }
      expo.pista.classList.toggle('is-visible', !!si);
    }
    function expoPaso(fase) {
      clearTimeout(expo.ciclo);
      if (!expo.activo || expo.pausado) return;
      if (!Recorrido.activo()) { Recorrido.iniciar(0); expo.ciclo = setTimeout(function () { expoPaso('mirar'); }, 2500); return; }
      if (fase === 'mirar') {            /* frente a la obra unos segundos, luego su ficha */
        expo.ciclo = setTimeout(function () { if (!Museo.abierto) Recorrido.abrir(); expoPaso('ficha'); }, 4000);
      } else if (fase === 'ficha') {     /* la ficha se queda abierta y luego pasa a la siguiente */
        expo.ciclo = setTimeout(function () {
          if (Museo.abierto) cerrarModal();
          expo.ciclo = setTimeout(function () { Recorrido.siguiente(); expoPaso('mirar'); }, 900);
        }, 15000 * factorTiempo());
      }
    }
    function expoReiniciar() {
      /* nadie la ha tocado en un rato: se borra lo que hizo esa persona y vuelve a empezar */
      if (Museo.abierto) cerrarModal();
      S3D.Indice.cerrar(); S3D.Menu.cerrar(); Conexiones.cerrarTiempo(); cerrarRutas();
      try { S3D.Progreso.reiniciar(); } catch (e) {}
      try { S3D.Favoritas.vaciar(); } catch (e) {}
      if (Recorrido.activo()) Recorrido.salir();
      expo.pausado = false;
      expoPista(true);
      setTimeout(function () { Recorrido.iniciar(0); expo.ciclo = setTimeout(function () { expoPaso('mirar'); }, 2500); }, 600);
    }
    function expoToque(e) {
      if (!expo.activo || (e && e.isTrusted === false)) return;
      expo.ultimo = Date.now();
      if (!expo.pausado) {
        expo.pausado = true;
        clearTimeout(expo.ciclo);
        expoPista(false);
      }
    }
    function expoMantenerPantalla() {
      if (!navigator.wakeLock || expo.candado) return;
      navigator.wakeLock.request('screen').then(function (c) { expo.candado = c; c.addEventListener('release', function () { expo.candado = null; }); }).catch(function () {});
    }
    function iniciarExpo() {
      if (expo.activo || !Museo.obras.length) return;
      expo.activo = true;
      estilos();
      document.documentElement.classList.add('mm-expo');
      ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(function (n) { window.addEventListener(n, expoToque, { capture: true, passive: true }); });
      window.addEventListener('mousemove', function (e) { if (Math.abs(e.movementX) + Math.abs(e.movementY) > 6) expoToque(e); }, { passive: true });
      setInterval(function () {
        if (expo.pausado && Date.now() - expo.ultimo > expoEspera()) expoReiniciar();
      }, 5000);
      document.addEventListener('visibilitychange', function () { if (!document.hidden) expoMantenerPantalla(); });
      expoMantenerPantalla();
      expoReiniciar();
    }
    function vigilarPortadaExpo() {
      /* entra sola: se elige el recorrido guiado en la portada */
      var intentos = 0, t = setInterval(function () {
        var b = document.querySelector('.mm-portada.is-visible [data-accion="guiado"]');
        if (b) { clearInterval(t); b.click(); setTimeout(iniciarExpo, 2200); }
        else if (++intentos > 240) clearInterval(t);
      }, 500);
    }

    /* ---------- 4. sin internet ---------- */
    function sinInternet() {
      if (CONFIG.sinInternet === false || !('serviceWorker' in navigator) || !window.isSecureContext) return;
      try { if (performance.setResourceTimingBufferSize) performance.setResourceTimingBufferSize(2000); } catch (e) {}
      var archivo = CONFIG.archivoSinInternet || 'sw.js';
      navigator.serviceWorker.register(archivo).then(function (reg) {
        /* lo que ya se descargó en esta visita se guarda (el GLB, las fotos, los scripts…) */
        var mandar = function () {
          var sw = reg.active || navigator.serviceWorker.controller;
          if (!sw) return;
          var urls = [location.href.split('#')[0]];
          try {
            performance.getEntriesByType('resource').forEach(function (r) { urls.push(r.name); });
          } catch (e) {}
          sw.postMessage({ tipo: 'guardar', urls: urls });
        };
        var cuando = function () { if (reg.active) mandar(); else setTimeout(cuando, 1500); };
        /* espera a que la sala termine de cargar (texturas incluidas) */
        setTimeout(cuando, 12000);
        setTimeout(cuando, 60000);
      }).catch(function (e) { if (DEPURAR) console.warn('[Sin internet] no se pudo activar:', e); });
      var avisarRed = function () {
        if (!navigator.onLine) mostrarAviso('Estás sin internet. La sala sigue funcionando con lo que ya se guardó; los videos de YouTube no se verán hasta que vuelva la señal.', 6500, { titulo: 'Sin conexión', icono: 'info' });
      };
      window.addEventListener('offline', avisarRed);
      setTimeout(avisarRed, 4000);
    }

    return {
      arranque: function () {
        if (pelicula) ponerPelicula(true);
        sinInternet();
        if (EXPO) vigilarPortadaExpo();
      },
      pelicula: function () { return pelicula; },
      alternarPelicula: function () { ponerPelicula(!pelicula, true); },
      rutas: function () { if (abierto) cerrarRutas(); else abrirRutas(); },
      cerrarRutas: cerrarRutas,
      rutasAbierto: function () { return abierto; },
      hayRutas: function () { return rutasCrudas().length > 0; },
      expo: function () { return expo.activo; }
    };
  })(); S3D.Visitas = Visitas;
});
