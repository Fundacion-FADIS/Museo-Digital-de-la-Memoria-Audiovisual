/* ficha/abrir-y-cerrar-ficha.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 15367–15436).
   Comparte con otros archivos: pausarJugador, abrirModal, cerrarModal.
   Usa de otros archivos: mostrarObjetivo, crearModal, actualizarScroll, mostrarObra, callarFicha, detenerVideo, cerrarZoom, pausarRender, Museo, Sonido, Guia, Dinamica, Avisos.
   Se leen siempre al día desde S3D: DOM.
*/
SalaPartes.parte('ficha/abrir-y-cerrar-ficha', function* (S3D) {
  'use strict';
  S3D.pausarJugador = pausarJugador; S3D.abrirModal = abrirModal; S3D.cerrarModal = cerrarModal;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var mostrarObjetivo = S3D.mostrarObjetivo, crearModal = S3D.crearModal,
      actualizarScroll = S3D.actualizarScroll, mostrarObra = S3D.mostrarObra, callarFicha = S3D.callarFicha,
      detenerVideo = S3D.detenerVideo, cerrarZoom = S3D.cerrarZoom, pausarRender = S3D.pausarRender;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Sonido = S3D.Sonido, Guia = S3D.Guia, Dinamica = S3D.Dinamica, Avisos = S3D.Avisos;


  function pausarJugador(pausar) {
    var jugador = document.getElementById('player');
    if (!jugador) return;
    if (pausar) jugador.pause(); else jugador.play();
  }

  /**
   * Abre la ficha de una obra. Se mantiene la firma original abrirModal(item).
   */
  /* A PRUEBA DE ERRORES: si algún extra (sonido, animación, un ajuste de accesibilidad) falla en un teléfono,
     la ficha se abre igual. Antes, un error a la mitad dejaba la sala «con la ficha abierta» pero sin mostrarla,
     y ya no se podía abrir ninguna foto. */
  function seguro(fn) { try { fn(); } catch (e) { try { console.warn('[Sala 3D] Ficha:', e); } catch (x) {} } }
  function abrirModal(item) {
    if (item && item.esMaqueta) { if (item.__abrir) item.__abrir(); return; }   /* la maqueta se ve en su vista de cerca */
    try {
      crearModal();
      var indice = Museo.items.indexOf(item);
      if (indice < 0) { Museo.items = [item]; indice = 0; }
      Museo.focoPrevio = document.activeElement;
      Museo.abierto = true;
      Museo.abiertoEn = performance.now();
      mostrarObra(indice);
    } catch (e) {
      Museo.abierto = false; document.documentElement.classList.remove('mm-ficha-abierta');
      try { console.error('[Sala 3D] No se pudo abrir la ficha:', e); } catch (x) {}
      return;
    }
    Museo.abierto = true;
    document.documentElement.classList.add('mm-ficha-abierta');
    seguro(function () { var a11y = document.querySelector('.a11y-panel.open'); if (a11y && window.FocineA11y && window.FocineA11y.cerrar) window.FocineA11y.cerrar(); });
    seguro(function () { if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); });
    seguro(function () { pausarJugador(true); });
    seguro(function () { pausarRender(true); });
    seguro(function () { mostrarObjetivo(null); });
    seguro(function () { Sonido.barrido(); Sonido.atenuar(true); });

    S3D.DOM.overlay.style.display = 'flex';
    seguro(function () {
      S3D.DOM.card.scrollTop = 0;                 // ya visible: la ficha empieza desde arriba
      S3D.DOM.cuerpo.scrollTop = 0;
      var inf = S3D.DOM.card.querySelector('.mm-info'); if (inf) inf.scrollTop = 0;
      actualizarScroll();
    });
    seguro(function () { Dinamica.abreFicha(item); });               // la ficha crece desde la obra que se abrió
    requestAnimationFrame(function () {
      S3D.DOM.overlay.classList.add('is-visible');
      seguro(function () { S3D.DOM.cerrar.focus({ preventScroll: true }); });
    });
  }

  /**
   * Cierra la ficha, detiene el audio y devuelve el control al recorrido.
   */
  function cerrarModal() {
    if (!S3D.DOM || !Museo.abierto) return;
    Museo.abierto = false;
    document.documentElement.classList.remove('mm-ficha-abierta');
    Museo.ultimoCierre = performance.now();
    S3D.DOM.overlay.classList.remove('is-visible');
    seguro(cerrarZoom);
    seguro(detenerVideo);
    seguro(callarFicha);
    seguro(function () { S3D.DOM.audio.pause(); S3D.DOM.audio.currentTime = 0; });
    seguro(function () { Dinamica.cierraFicha(); });
    seguro(function () { Sonido.cerrar(); });
    seguro(function () { pausarRender(false); });
    seguro(function () { pausarJugador(false); });
    seguro(function () { Sonido.atenuar(false); Sonido.atenuar(false, 'embebido'); });
    setTimeout(function () {
      if (!Museo.abierto) S3D.DOM.overlay.style.display = 'none';
    }, 320);
    if (Museo.focoPrevio && Museo.focoPrevio.focus) Museo.focoPrevio.focus({ preventScroll: true });
    Avisos.fichaCerrada();
    if (Museo.itemsSala) { Museo.items = Museo.itemsSala; Museo.itemsSala = null; Museo.indice = 0; return; }   /* se cerró la ficha de una pieza de repisa */
    Guia.alCerrarFicha(Museo.items[Museo.indice]);
  }

  // Compatibilidad con tu código anterior
  window.abrirModal = abrirModal;
  window.cerrarModal = cerrarModal;
});
