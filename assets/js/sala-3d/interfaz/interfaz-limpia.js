/* interfaz/interfaz-limpia.js
   INTERFAZ LIMPIA (escritorio)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 9298–9423).
   Comparte con otros archivos: Interfaz.
   Usa de otros archivos: CONFIG, ESTA_TACTIL, Museo, Vida, Conexiones, Visitas, Juegos.
   Se leen siempre al día desde S3D: A11Y, Mapa, Rumbo, Indice, Menu, Voz, Escena.
*/
SalaPartes.parte('interfaz/interfaz-limpia', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Vida = S3D.Vida,
      Conexiones = S3D.Conexiones, Visitas = S3D.Visitas, Juegos = S3D.Juegos;

  /* ======================================================================
     INTERFAZ LIMPIA (escritorio)
     - La ayuda de controles se ve unos segundos al empezar y luego se guarda
       en el botón "?" (o tecla H).
     - El panel de la sala se pliega en una pastilla; se abre al pasar el mouse.
     - Pantalla completa (F) y mapa (P) desde la barra de arriba.
     ====================================================================== */
  var Interfaz = (function () {
    var html = document.documentElement, guardada = false, timer = null;
    function esEscribiendo(e) { var t = e.target; return t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable); }
    function guardar() {
      if (guardada) return;
      guardada = true;
      html.classList.add('mm-ayuda-guardada', 'mm-hud-mini');
    }
    var timerAyuda = null;
    function alternarAyuda(forzar) {
      var b = document.querySelector('.mm-btn-ayuda');
      if (ESTA_TACTIL) {
        /* Teléfono: el botón "?" muestra los controles táctiles unos segundos */
        var caja = document.querySelector('.mm-ayuda');
        if (!caja) return;
        var mostrar = typeof forzar === 'boolean' ? forzar : caja.classList.contains('is-oculta');
        caja.classList.toggle('is-oculta', !mostrar);
        if (b) b.setAttribute('aria-pressed', mostrar ? 'true' : 'false');
        clearTimeout(timerAyuda);
        if (mostrar) {
          timerAyuda = setTimeout(function () { alternarAyuda(false); }, 7000);
          if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) {
            S3D.Voz.anunciar('Controles: usa el joystick de la izquierda para caminar; llévalo al tope para correr. Arrastra el dedo en la pantalla para mirar. ' +
              'Toca Ver obra, o toca una obra cercana, para abrir su ficha.');
          }
        }
        return;
      }
      var abrir = typeof forzar === 'boolean' ? forzar : !html.classList.contains('mm-ayuda-abierta');
      html.classList.toggle('mm-ayuda-abierta', abrir);
      if (b) b.setAttribute('aria-pressed', abrir ? 'true' : 'false');
      if (abrir && S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) {
        S3D.Voz.anunciar('Controles: clic para mirar. W, A, S y D para caminar. Shift para correr. E para ver la obra cercana. Escape para soltar el mouse. ' +
          'P muestra el mapa, F la pantalla completa y M silencia el sonido.');
      }
    }
    /* Teléfono: el panel de la sala es una pastilla compacta; al tocarla se abre con
       la descripción y los conteos, y se cierra sola o al tocar la sala. */
    function iniciarTactil() {
      var hud = document.querySelector('.mm-hud');
      if (!hud) return;
      var cierre = null;
      var nombre = hud.querySelector('.mm-hud__nombre'), num = hud.querySelector('.mm-hud__num b');
      hud.setAttribute('role', 'button');
      hud.setAttribute('tabindex', '0');
      hud.setAttribute('aria-expanded', 'false');
      hud.setAttribute('aria-label', 'Sala ' + (num ? num.textContent : '') + ': ' + (nombre ? nombre.textContent : '') + '. Toca para ver la descripción.');
      var abrir = function (si) {
        hud.classList.toggle('is-abierta', si);
        hud.setAttribute('aria-expanded', si ? 'true' : 'false');
        clearTimeout(cierre);
        if (si) cierre = setTimeout(function () { abrir(false); }, 8000);
      };
      hud.addEventListener('click', function (e) { e.stopPropagation(); abrir(!hud.classList.contains('is-abierta')); });
      hud.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrir(!hud.classList.contains('is-abierta')); } });
      hud.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
      /* tocar la sala, el joystick o cualquier otro lado la cierra */
      document.addEventListener('touchstart', function (e) {
        if (hud.classList.contains('is-abierta') && !hud.contains(e.target)) abrir(false);
      }, { passive: true, capture: true });
    }
    function alternarPantalla() {
      if (document.fullscreenElement) { if (document.exitFullscreen) document.exitFullscreen(); }
      else if (html.requestFullscreen) { var r = html.requestFullscreen(); if (r && r.catch) r.catch(function () {}); }
    }
    /* DOBLE TOQUE = PANTALLA COMPLETA (teléfonos y tabletas)
       Dos toques rápidos sobre la sala (no sobre botones, joystick ni fichas) entran o salen de pantalla
       completa. Solo cuenta si los dos toques son cortos, sin arrastrar y en el mismo lugar, así que
       mirar alrededor con el dedo o tocar una obra siguen funcionando igual. */
    function dobleToque() {
      var ini = null, ultimo = null;
      function enSala(t) { return !!(t && t.closest && (t.closest('a-scene') || t.classList.contains('a-canvas'))); }
      document.addEventListener('touchstart', function (e) {
        if (e.touches.length !== 1 || !enSala(e.target)) { ini = null; return; }
        var t = e.touches[0]; ini = { x: t.clientX, y: t.clientY, t: Date.now(), movio: false };
      }, { passive: true, capture: true });
      document.addEventListener('touchmove', function (e) {
        if (!ini) return;
        var t = e.touches[0]; if (Math.abs(t.clientX - ini.x) + Math.abs(t.clientY - ini.y) > 12) ini.movio = true;
      }, { passive: true, capture: true });
      document.addEventListener('touchend', function (e) {
        if (!ini) return;
        var toque = ini; ini = null;
        if (toque.movio || Date.now() - toque.t > 280 || !enSala(e.target)) { ultimo = null; return; }
        if (Museo.abierto || Museo.enPortada || html.classList.contains('mm-juego-abierto')) { ultimo = null; return; }
        if (ultimo && toque.t - ultimo.t < 330 && Math.abs(toque.x - ultimo.x) + Math.abs(toque.y - ultimo.y) < 45) {
          ultimo = null;
          if (e.cancelable) e.preventDefault();               /* que el navegador no haga zoom con el doble toque */
          if (html.requestFullscreen || document.fullscreenElement) {
            var entrando = !document.fullscreenElement;
            alternarPantalla();
            if (S3D.mostrarAviso) S3D.mostrarAviso(entrando ? 'Pantalla completa · toca dos veces para salir' : 'Saliste de pantalla completa', 2200);
          } else if (S3D.mostrarAviso) {
            S3D.mostrarAviso('Este teléfono no permite pantalla completa en el navegador. Agrega el museo a tu pantalla de inicio para verlo sin barras.', 4200);
          }
          return;
        }
        ultimo = toque;
      }, { passive: false, capture: true });
    }
    return {
      alternarAyuda: alternarAyuda,
      pantalla: function () { alternarPantalla(); },
      iniciar: function () {
        if (ESTA_TACTIL) { iniciarTactil(); dobleToque(); }
        else {
          /* Se guarda sola: 9 s después de entrar, o en cuanto la persona empieza a caminar */
          var programar = function () { clearTimeout(timer); timer = setTimeout(guardar, 9000); };
          var esperar = setInterval(function () {
            if (Museo.enPortada) return;
            clearInterval(esperar); programar();
          }, 400);
          document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement) { guardar(); alternarAyuda(false); } });
        }

        var bAyuda = document.querySelector('.mm-btn-ayuda');
        if (bAyuda) bAyuda.addEventListener('click', function () { guardar(); alternarAyuda(); });
        var bFs = document.querySelector('.mm-btn-fs');
        if (bFs) bFs.addEventListener('click', alternarPantalla);
        document.addEventListener('fullscreenchange', function () {
          var on = !!document.fullscreenElement;
          if (bFs) {
            bFs.classList.toggle('is-activa', on);
            bFs.setAttribute('aria-pressed', on ? 'true' : 'false');
            var et = bFs.querySelector('span'); if (et) et.innerHTML = (on ? 'Salir de pantalla completa' : 'Pantalla completa') + ' <kbd>F</kbd>';
          }
        });
        var bMapa = document.querySelector('.mm-btn-mapa');
        if (bMapa) bMapa.addEventListener('click', function () { S3D.Mapa.alternar(); });
        var bInd = document.querySelector('.mm-btn-indice');
        if (bInd) bInd.addEventListener('click', function () { S3D.Menu.cerrar(); S3D.Indice.alternar(); });
        var bMenu = document.querySelector('.mm-btn-menu');
        if (bMenu) bMenu.addEventListener('click', function () { S3D.Indice.cerrar(); S3D.Menu.alternar(); });

        window.addEventListener('keydown', function (e) {
          if (e.ctrlKey || e.altKey || e.metaKey || esEscribiendo(e) || Museo.abierto || Museo.enPortada) return;
          if (e.code === 'KeyH') { guardar(); alternarAyuda(); }
          else if (e.code === 'KeyF') alternarPantalla();
          else if (e.code === 'KeyP') S3D.Mapa.alternar();
          else if (e.code === 'KeyI') { e.preventDefault(); S3D.Menu.cerrar(); Conexiones.cerrarTiempo(); S3D.Indice.alternar(); }
          else if (e.code === 'KeyL') { e.preventDefault(); Visitas.cerrarRutas(); Conexiones.tiempo(); }
          else if (e.code === 'KeyR') { e.preventDefault(); Visitas.rutas(); }
          else if (e.code === 'KeyC') { e.preventDefault(); Visitas.alternarPelicula(); }
          else if (e.code === 'KeyQ') { e.preventDefault(); S3D.Indice.cerrar(); S3D.Menu.alternar(); }
          else if (e.code === 'KeyG') { e.preventDefault(); S3D.Rumbo.llevar(); }
          else if (e.code === 'KeyT') { e.preventDefault(); S3D.Menu.cerrar(); S3D.Indice.cerrar(); Vida.boleto(); }
          else if (e.code === 'KeyJ') { e.preventDefault(); S3D.Menu.cerrar(); S3D.Indice.cerrar(); Juegos.alternar(); }
          /* (tecla K: el recorrido con linterna se quitó) */
          else if (e.code === 'KeyO' && CONFIG.fotoRecuerdo) { e.preventDefault(); S3D.Escena.foto(); }
        });
      }
    };
  })(); S3D.Interfaz = Interfaz;
});
