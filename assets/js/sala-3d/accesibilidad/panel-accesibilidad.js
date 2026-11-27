/* accesibilidad/panel-accesibilidad.js
   PANEL DE ACCESIBILIDAD DENTRO DEL MUSEO
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 15107–15185).
   Comparte con otros archivos: crearPanelA11y.
   Usa de otros archivos: plantilla, aplicarA11y, limpiarTexto, numeroSala, pintarTranscripcion, pausarJugador, Museo, Recorrido, Voz, Avisos.
   Se leen siempre al día desde S3D: A11Y.
*/
SalaPartes.parte('accesibilidad/panel-accesibilidad', function* (S3D) {
  'use strict';
  S3D.crearPanelA11y = crearPanelA11y;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, aplicarA11y = S3D.aplicarA11y, limpiarTexto = S3D.limpiarTexto,
      numeroSala = S3D.numeroSala, pintarTranscripcion = S3D.pintarTranscripcion,
      pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Recorrido = S3D.Recorrido, Voz = S3D.Voz, Avisos = S3D.Avisos;

  /* ======================================================================
     PANEL DE ACCESIBILIDAD DENTRO DEL MUSEO
     Mismo botón, mismo menú y misma lógica que tu app.js, guardando en la
     misma clave ("focine-a11y"): lo que se cambie aquí también queda
     activado al volver al sitio, y al revés.
     Si ya pegaste el HTML del panel en la página, se usa ese; si no, se crea.
     ====================================================================== */
  /* el panel de accesibilidad ahora está en sala-3d.html como <template id="tpl-a11y-panel"> */

  function crearPanelA11y() {
    if (!document.getElementById('a11yLauncher')) {
      var cont = document.createElement('div');
      cont.innerHTML = plantilla('tpl-a11y-panel');
      while (cont.firstChild) document.body.appendChild(cont.firstChild);
    }
    var $ = function (id) { return document.getElementById(id); };
    var launcher = $('a11yLauncher'), panel = $('a11yPanel');
    if (!launcher || !panel) return;

    /* Los botones del menú los maneja accesibilidad.js. La sala solo necesita enterarse de dos cosas: */

    // 1) cuándo se abre o se cierra (el recorrido se pausa mientras el menú está abierto)
    var guiadoPendiente = false;
    function empezarGuiado() {                  // perfil Ceguera: el recorrido narrado arranca solo
      guiadoPendiente = false;
      if (!S3D.A11Y.ceguera) return;
      var enPortada = document.querySelector('.mm-portada.is-visible [data-accion="guiado"]');
      if (enPortada) enPortada.click();
      else if (!Museo.abierto && !Recorrido.activo() && (Museo.obras || []).length) Recorrido.iniciar();
    }
    document.addEventListener('focine-a11y-panel', function (e) {
      if (e.detail && e.detail.abierto) {
        if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
        pausarJugador(true);
      } else {
        if (!Museo.abierto) pausarJugador(false);
        if (guiadoPendiente && !(e.detail && e.detail.lectura)) setTimeout(empezarGuiado, 350);
      }
    });
    // 2) cuándo cambia un ajuste (mira 3D, lector y sonido de la sala)
    //    Si se enciende el lector o el perfil Ceguera AQUÍ, la sala empieza a hablar en ese momento
    //    (antes solo hablaba si ya venía encendido al cargar la página).
    var audioAntes = !!S3D.A11Y.audio, cegueraAntes = !!S3D.A11Y.ceguera, callarAvisos = 0;
    document.addEventListener('focine-a11y', function () {
      aplicarA11y();
      if (Museo.abierto && Museo.items) pintarTranscripcion(Museo.items[Museo.indice]);
      var audio = !!S3D.A11Y.audio, ceguera = !!S3D.A11Y.ceguera;
      if (typeof Voz !== 'undefined' && Voz && audio && (!audioAntes || (ceguera && !cegueraAntes))) {
        callarAvisos = Date.now() + 900;
        var menuAbierto = !!document.querySelector('.a11y-panel.open');
        if (ceguera) {
          var habra = (Museo.todos || []).length > 0 && !Recorrido.activo();
          Voz.decirYa('Perfil de ceguera activado. ' + (Museo.sala ? Avisos.introSala(Museo.sala) : '') +
            (habra ? (menuAbierto ? 'Al cerrar este menú con la tecla Escape empezará el recorrido guiado, que lee cada obra.' : 'Empieza el recorrido guiado.') : ''));
          if (Museo.sala) Avisos.marcarIntro();
          if (habra) { if (menuAbierto) guiadoPendiente = true; else setTimeout(empezarGuiado, 350); }
        } else {
          Voz.decirYa('Lector en voz alta activado. ' + (Museo.sala ? 'Estás en la sala ' + numeroSala(Museo.sala.id) + ', ' + limpiarTexto(Museo.sala.nombre) + '. ' : '') +
            'Con la tecla Tabulador escucharás el nombre de cada botón. Abre una obra para escuchar su ficha. Alt más L repite la bienvenida.');
        }
      }
      if (!ceguera) guiadoPendiente = false;
      audioAntes = audio; cegueraAntes = ceguera;
    });
    // 3) lo que el menú anuncia al cambiar un ajuste ("Modo oscuro: activado") también se dice en voz alta
    document.addEventListener('focine-a11y-aviso', function (e) {
      if (!S3D.A11Y.audio || typeof Voz === 'undefined' || !Voz || Date.now() < callarAvisos || !e.detail || !e.detail.texto) return;
      Voz.decirYa(String(e.detail.texto));
    });

    // Que los clics del menú no lleguen al 3D (no capturan el mouse ni abren obras)
    [launcher, panel].forEach(function (el) {
      el.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      el.addEventListener('touchend', function (e) { e.stopPropagation(); });
    });

    if (window.FocineA11y) window.FocineA11y.montar();
  }
});
