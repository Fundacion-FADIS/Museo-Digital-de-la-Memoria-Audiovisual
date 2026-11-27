/* interfaz/menu.js
   MENÚ DE LA SALA: todas las funciones en un solo lugar, con nombre…
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 13970–14176).
   Comparte con otros archivos: Menu.
   Usa de otros archivos: numeroSala, pendienteCercana, irAObra, pausarJugador, CONFIG, ESTA_TACTIL, Museo, Sonido, Recorrido, Vida, Conexiones, Visitas, Juegos, Interfaz, Mapa, Progreso, Rumbo, Huellas, Indice.
   Se leen siempre al día desde S3D: A11Y, Voz, Escena, Textos.
*/
SalaPartes.parte('interfaz/menu', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var numeroSala = S3D.numeroSala, pendienteCercana = S3D.pendienteCercana, irAObra = S3D.irAObra,
      pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido,
      Recorrido = S3D.Recorrido, Vida = S3D.Vida, Conexiones = S3D.Conexiones, Visitas = S3D.Visitas,
      Juegos = S3D.Juegos, Interfaz = S3D.Interfaz, Mapa = S3D.Mapa, Progreso = S3D.Progreso,
      Rumbo = S3D.Rumbo, Huellas = S3D.Huellas, Indice = S3D.Indice;

  /* ======================================================================
     MENÚ DE LA SALA: todas las funciones en un solo lugar, con nombre,
     explicación y estado (encendido / apagado). En teléfono reemplaza a los
     iconos sueltos de la barra, que no decían qué hacía cada uno.
     ====================================================================== */
  var Menu = (function () {
    var panel = null, velo = null, abierto = false, focoPrevio = null;
    var I = {
      guiado: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
      obras: '<path d="M9 6h11M9 12h11M9 18h11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cx="4.5" cy="6" r="1.3" fill="currentColor"/><circle cx="4.5" cy="12" r="1.3" fill="currentColor"/><circle cx="4.5" cy="18" r="1.3" fill="currentColor"/>',
      sigue: '<path d="M12 3l7 17-7-4-7 4z" fill="currentColor"/>',
      mapa: '<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.9"/>',
      flecha: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor"/>',
      pantalla: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      sonido: '<path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      controles: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 2" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="12" cy="17" r="1" fill="currentColor"/>',
      acceso: '<circle cx="12" cy="5" r="2.2" fill="currentColor"/><path d="M5 9.5l7 1.5 7-1.5M12 11v4l-3 6M12 15l3 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
      rutas: '<circle cx="6" cy="18" r="2.4" fill="none" stroke="currentColor" stroke-width="1.9"/><circle cx="18" cy="6" r="2.4" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M8.2 17.2c4.5-1 2-5.5 5.8-6.4 2.2-.5 2.6-1.4 2.7-2.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-dasharray="2.4 2.6"/>',
      pelicula: '<rect x="3.5" y="5" width="17" height="14" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.9"/><path d="M7 5v14M17 5v14M3.5 9.5H7M3.5 14.5H7M17 9.5h3.5M17 14.5h3.5" stroke="currentColor" stroke-width="1.7"/>',
      tiempo: '<path d="M4 12h16" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><circle cx="6.5" cy="12" r="2.1" fill="currentColor"/><circle cx="12" cy="12" r="2.1" fill="currentColor"/><circle cx="17.5" cy="12" r="2.1" fill="currentColor"/><path d="M6.5 6v3M17.5 6v3M12 15v3" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      volver: '<path d="M14 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
      juegos: '<path d="M9 3h3a2 2 0 1 1 4 0h3v5a2 2 0 1 0 0 4v5h-5a2 2 0 1 1-4 0H5v-5a2 2 0 1 0 0-4V3h4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
      boleto: '<path d="M4 7h16v3a2 2 0 0 0 0 4v3H4v-3a2 2 0 0 0 0-4V7Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M14.5 8v8" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-dasharray="1.2 2.6"/><circle cx="9" cy="12" r="1.5" fill="currentColor"/>',
      creditos: '<path d="M4 9h16v11H4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M4 9l2.2-5 15.3 3.4L20 9" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M8.6 4.6l1.6 3.8M13.4 5.6l1.6 3.8M8 13h8M8 16.5h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
      linterna: '<path d="M9 3h6l-1 6h-4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M10 9h4v11h-4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><path d="M12 13v2M5 4l2 2M19 4l-2 2" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>',
      libro: '<path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4ZM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/>',
      recuerdo: '<path d="M4 8h3l1.5-2h7L17 8h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/><circle cx="12" cy="13.5" r="3.4" fill="none" stroke="currentColor" stroke-width="1.9"/>'
    };
    /* id, icono, título, explicación, tecla, tipo ('accion' | 'interruptor') */
    var GRUPOS = [
      ['Recorrer la sala', [
        ['guiado', 'guiado', 'Recorrido guiado', 'Te llevamos obra por obra; sigue donde te quedaste', 'N', 'accion'],
        ['obras', 'obras', 'Lista de obras', 'Busca, filtra y ve directo a una obra', 'I', 'accion'],
        ['tiempo', 'tiempo', 'Línea del tiempo', 'Las obras por año, década por década', 'L', 'accion'],
        ['rutas', 'rutas', 'Rutas por tema', 'Recorridos cortos por un solo tema', 'R', 'accion'],
        ['boleto', 'boleto', 'Mi boleto de la visita', 'Se perfora con cada obra; guárdalo como imagen', 'T', 'accion']
      ].concat(CONFIG.fotoRecuerdo ? [['recuerdo', 'recuerdo', 'Foto del recuerdo', 'Una foto de lo que ves con el marco del Archivo', 'O', 'accion']] : [])],
      ['Jugar y aprender', [
        ['juegos', 'juegos', 'Juegos de la sala', 'Rompecabezas, ¿de qué año es? y ¿quién es?', 'J', 'accion']
      ]],
      ['Lo que ves', [
        ['plano', 'mapa', 'Plano del recorrido', 'El orden de las estaciones y dónde estás, en grande', '', 'accion'],
        ['mapa', 'mapa', 'Mapa de la sala', 'Tu posición y las obras, en una esquina', 'P', 'interruptor'],
        ['flecha', 'flecha', 'Flecha y huellas guía', 'Señala a qué obra ir y te deja pisadas en el piso hasta ella', '', 'interruptor'],
        ['pelicula', 'pelicula', 'Película antigua', 'La sala en sepia, con grano, como en el cine de antes', 'C', 'interruptor'],
        ['pantalla', 'pantalla', 'Pantalla completa', 'La sala ocupa toda la pantalla', 'F', 'interruptor']
      ]],
      ['Sobre el proyecto', [
        ['intro', 'libro', 'Introducción de la sala', 'El texto con el que abre esta sala', '', 'accion'],
        ['cierre', 'libro', 'Cierre de la sala', 'El texto con el que termina el recorrido', '', 'accion'],
        ['creditos', 'creditos', 'Ver créditos', 'Las personas, la Fundación y el equipo que hicieron posible la sala', '', 'accion'],
        ['legal', 'libro', 'Privacidad y términos', 'Aviso de privacidad, términos y condiciones y créditos y licencias (se abren en otra pestaña)', '', 'accion'],
        ['cookies', 'acceso', 'Preferencias de cookies', 'Mira o cambia lo que permites que se guarde', '', 'accion']
      ]],
      ['Sonido y ayuda', [
        ['sonido', 'sonido', 'Sonido ambiental', 'Pájaros, grillos y viento según la hora, y tus pasos', 'M', 'interruptor'],
        ['controles', 'controles', 'Cómo moverme', 'Muestra los controles para caminar y mirar', 'H', 'accion'],
        ['acceso', 'acceso', 'Accesibilidad', 'Lector en voz alta, contraste, letra más grande…', '', 'accion']
      ]]
    ];
    function estado(id) {
      if (id === 'mapa') return !document.documentElement.classList.contains('mm-mapa-oculto');
      if (id === 'flecha') return Rumbo.activo();
      if (id === 'pelicula') return Visitas.pelicula();
      if (id === 'linterna') return S3D.Escena.linterna();
      if (id === 'pantalla') return !!document.fullscreenElement;
      if (id === 'sonido') { var b = document.querySelector('.mm-sonido'); return !b || b.getAttribute('aria-pressed') !== 'false'; }
      return false;
    }
    function pintar() {
      if (!panel) return;
      Array.prototype.forEach.call(panel.querySelectorAll('[data-m]'), function (b) {
        var id = b.getAttribute('data-m');
        if (b.getAttribute('role') === 'switch') {
          var on = estado(id);
          b.setAttribute('aria-checked', on ? 'true' : 'false');
          b.querySelector('.mm-menu__sw').textContent = on ? 'Sí' : 'No';
        }
        if (id === 'guiado') {
          var g = Recorrido.activo();
          b.querySelector('b').textContent = g ? 'Salir del recorrido guiado' : 'Recorrido guiado';
          b.querySelector('small').textContent = g ? 'Vuelve a caminar libremente por la sala' : 'Te llevamos obra por obra; sigue donde te quedaste';
        }
        if (id === 'sigue') b.disabled = !pendienteCercana();
        if (id === 'intro' || id === 'cierre') { var fila = b.closest('li') || b; fila.hidden = !S3D.Textos.hay(id === 'intro' ? 'introduccion' : 'cierre'); b.disabled = fila.hidden; }
      });
      var r = panel.querySelector('.mm-ind__resumen');
      if (r) r.textContent = Progreso.total() ? 'Llevas el ' + Math.floor(Progreso.cuantas() / Progreso.total() * 100) + ' % de la sala' : '';
    }
    function ejecutar(id) {
      if (id === 'mapa') { Mapa.alternar(); pintar(); return; }
      if (id === 'flecha') { Rumbo.poner(!Rumbo.activo()); pintar(); return; }
      if (id === 'pelicula') { Visitas.alternarPelicula(); pintar(); return; }
      if (id === 'linterna') { S3D.Escena.alternarLinterna(); pintar(); return; }
      if (id === 'sonido') { Sonido.alternar(); pintar(); return; }
      if (id === 'pantalla') { Interfaz.pantalla(); setTimeout(pintar, 350); return; }
      cerrar();
      if (id === 'creditos') { setTimeout(function () { S3D.Escena.creditos(); }, 300); return; }
      if (id === 'intro' || id === 'cierre') { setTimeout(function () { S3D.Textos.abrir(id === 'intro' ? 'introduccion' : 'cierre'); }, 300); return; }
      if (id === 'plano') { setTimeout(function () { Huellas.plano(); }, 300); return; }
      if (id === 'cookies') { if (window.FocineCookies) setTimeout(function () { window.FocineCookies.abrir(); }, 250); return; }
      if (id === 'legal') { try { window.open('aviso-privacidad.html', '_blank', 'noopener'); } catch (e) { } return; }
      if (id === 'guiado') { if (Recorrido.activo()) Recorrido.salir(); else { Sonido.iniciar(); Recorrido.continuar(); } }
      else if (id === 'obras') setTimeout(function () { Indice.abrir(); }, 120);
      else if (id === 'tiempo') setTimeout(function () { Conexiones.tiempo(); }, 120);
      else if (id === 'rutas') setTimeout(function () { Visitas.rutas(); }, 120);
      else if (id === 'boleto') setTimeout(function () { Vida.boleto(); }, 200);
      else if (id === 'recuerdo') setTimeout(function () { S3D.Escena.foto(); }, 450);
      else if (id === 'juegos') setTimeout(function () { Juegos.abrir(); }, 200);
      else if (id === 'sigue') { var el = pendienteCercana(); if (el) irAObra(el, false); }
      else if (id === 'controles') setTimeout(function () { Interfaz.alternarAyuda(true); }, 250);
      else if (id === 'acceso') setTimeout(function () { var l = document.getElementById('a11yLauncher') || document.querySelector('.a11y-launcher'); if (l) { l.click(); l.focus({ preventScroll: true }); } }, 250);
      else if (id === 'volver') { var v = document.querySelector('.mm-volver'); if (v) v.click(); }
    }
    function crear() {
      velo = document.createElement('div');
      velo.className = 'mm-ind-velo';
      velo.addEventListener('click', cerrar);
      document.body.appendChild(velo);
      panel = document.createElement('aside');
      panel.className = 'mm-ind mm-menu';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Menú de la sala');
      var h = '<header class="mm-ind__cab"><div><p class="mm-ind__eyebrow">Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '</p><h2>Menú de la sala</h2></div>' +
        '<button type="button" class="mm-ind__cerrar" aria-label="Cerrar el menú"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>' +
        '<p class="mm-ind__resumen"></p><div class="mm-menu__cuerpo">';
      GRUPOS.forEach(function (g) {
        var filas = g[1].filter(function (f) {
          if (f[0] === 'pantalla' && !document.documentElement.requestFullscreen) return false;
          if (f[0] === 'rutas' && !Visitas.hayRutas()) return false;
          if (f[0] === 'juegos' && !Juegos.hay()) return false;
          if ((f[0] === 'guiado' || f[0] === 'obras' || f[0] === 'sigue' || f[0] === 'flecha' || f[0] === 'boleto') && !(Museo.todos || []).length) return false;
          return true;
        });
        if (!filas.length) return;
        h += '<p class="mm-menu__grupo">' + g[0] + '</p><ul class="mm-menu__lista">';
        filas.forEach(function (f) {
          var sw = f[5] === 'interruptor';
          h += '<li><button type="button" class="mm-menu__fila" data-m="' + f[0] + '"' + (sw ? ' role="switch" aria-checked="false"' : '') + '>' +
            '<span class="mm-menu__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="20" height="20">' + I[f[1]] + '</svg></span>' +
            '<span class="mm-menu__txt"><b>' + f[2] + '</b><small>' + f[3] + '</small></span>' +
            (f[4] && !ESTA_TACTIL ? '<kbd aria-hidden="true">' + f[4] + '</kbd>' : '') +
            (sw ? '<span class="mm-menu__sw" aria-hidden="true">No</span>' : '<svg class="mm-menu__ir" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>') +
            '</button></li>';
        });
        h += '</ul>';
      });
      h += '</div><footer class="mm-ind__pie"><button type="button" class="mm-menu__salir" data-m="volver"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">' + I.volver + '</svg>Volver a las salas</button><p class="mm-menu__legal"><a href="privacidad.html">Privacidad</a><a href="terminos.html">Términos</a><a href="creditos.html">Créditos</a><button type="button" data-m="cookies">Cookies</button></p></footer>';
      panel.innerHTML = h;
      document.body.appendChild(panel);
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' || e.code === 'KeyQ') { e.preventDefault(); cerrar(); }
        else if (e.key === 'Tab') {
          var f = panel.querySelectorAll('button:not([disabled]), a[href]'), pri = f[0], ult = f[f.length - 1];
          if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
          else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
        } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {     /* flechas: subir y bajar entre opciones */
          var filas = Array.prototype.slice.call(panel.querySelectorAll('.mm-menu__fila:not([disabled]), .mm-menu__salir'));
          var i = filas.indexOf(document.activeElement);
          e.preventDefault();
          filas[(i + (e.key === 'ArrowDown' ? 1 : -1) + filas.length) % filas.length].focus();
        }
        e.stopPropagation();
      });
      panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
      ['mousedown', 'touchstart', 'wheel'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      panel.querySelector('.mm-ind__cerrar').addEventListener('click', cerrar);
      panel.addEventListener('click', function (e) { var b = e.target.closest('[data-m]'); if (b && !b.disabled) { Sonido.ui(); ejecutar(b.getAttribute('data-m')); } });
      document.addEventListener('fullscreenchange', function () { if (abierto) pintar(); });
    }
    function abrir() {
      if (abierto || Museo.abierto || Museo.enPortada) return;
      Conexiones.cerrarTiempo(); Visitas.cerrarRutas();
      if (!panel) crear();
      abierto = true;
      focoPrevio = document.activeElement;
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pausarJugador(true);
      pintar();
      document.documentElement.classList.add('mm-ind-abierto');
      var b = document.querySelector('.mm-btn-menu'); if (b) b.setAttribute('aria-pressed', 'true');
      Sonido.ui();
      requestAnimationFrame(function () {
        if (!abierto) return;                 /* se cerró antes de alcanzar a mostrarse */
        panel.classList.add('is-visible'); velo.classList.add('is-visible');
        setTimeout(function () { if (abierto) panel.querySelector(ESTA_TACTIL ? '.mm-ind__cerrar' : '.mm-menu__fila').focus({ preventScroll: true }); }, 80);
      });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Menú de la sala. Usa Tabulador o las flechas para recorrer las opciones y Enter para elegir. Escape para cerrar.');
    }
    function cerrar() {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove('is-visible'); velo.classList.remove('is-visible');
      if (!Indice.abierto()) document.documentElement.classList.remove('mm-ind-abierto');
      var b = document.querySelector('.mm-btn-menu'); if (b) b.setAttribute('aria-pressed', 'false');
      if (!Museo.abierto && !Museo.enPortada && !Indice.abierto()) pausarJugador(false);
      /* el foco no debe quedarse dentro del panel ya oculto (se tragaría las teclas) */
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio) && !panel.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
    }
    return { abrir: abrir, cerrar: cerrar, abierto: function () { return abierto; }, alternar: function () { if (abierto) cerrar(); else abrir(); } };
  })(); S3D.Menu = Menu;

  /* Escape cierra el panel lateral abierto aunque el foco del teclado esté en otra parte */
  window.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || Museo.abierto) return;
    if (Menu.abierto()) Menu.cerrar(); else if (Indice.abierto()) Indice.cerrar();
  });
});
