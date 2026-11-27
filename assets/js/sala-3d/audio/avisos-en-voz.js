/* audio/avisos-en-voz.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 14977–15106).
   Comparte con otros archivos: Avisos.
   Usa de otros archivos: limpiarTexto, numeroSala, leerFicha, ESTA_TACTIL, Museo, Recorrido, Voz.
   Se leen siempre al día desde S3D: A11Y.
*/
SalaPartes.parte('audio/avisos-en-voz', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var limpiarTexto = S3D.limpiarTexto, numeroSala = S3D.numeroSala, leerFicha = S3D.leerFicha;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Recorrido = S3D.Recorrido, Voz = S3D.Voz;


  /* Avisos en voz alta dentro de la sala (solo con el lector activo)
     - Modo normal (lector activo): solo se dice el TÍTULO de cada cosa.
     - Perfil "Ceguera": se narra todo, incluido el menú del recorrido guiado.
     - Las fichas (modales) siempre se leen completas, en los dos modos. */
  var Avisos = (function () {
    var ultimo = null, cuando = 0, timer = null, introOida = false;
    /* Recorrido guiado con voz:
       · la presentación de la sala (nombre, descripción y cuántas obras hay) se dice UNA sola vez, al inicio;
       · los controles se repiten en las primeras VECES_CONTROLES obras y después ya no. */
    var VECES_CONTROLES = 4, conControles = [], tConfirmar = null;
    function controlesGuia() {
      return ESTA_TACTIL
        ? 'Usa los botones de la barra inferior: Anterior, Ver ficha, Siguiente y Salir.'
        : 'Teclas: N o Avanzar página para la siguiente obra, B para la anterior, Enter para abrir la ficha, y el botón Salir para dejar el recorrido.';
    }
    function introSala(sala) {
      var n = (Museo.todos || []).length;
      return 'Sala ' + numeroSala(sala.id) + '. ' + limpiarTexto(sala.nombre) + '. ' + limpiarTexto(sala.descripcion) + ' ' +
        (n ? '' : 'Esta sala está en preparación. ');   /* sin cifras de obras */
    }
    return {
      marcarIntro: function () { introOida = true; },
      introSala: introSala,
      /* Obra frente a la mira (exploración libre): solo el título */
      obra: function (item) {
        clearTimeout(timer);
        if (!S3D.A11Y.audio || !item || Museo.abierto || Museo.enPortada) return;
        if (Recorrido.activo()) return;   /* en el recorrido ya se anuncia cada paso */
        timer = setTimeout(function () {
          if (Museo.abierto || Museo.hover == null) return;
          if (ultimo === item && performance.now() - cuando < 12000) return;
          ultimo = item; cuando = performance.now();
          Voz.anunciar(limpiarTexto(item.titulo) || 'Sin título');
        }, 600);
      },
      /* Al entrar a explorar libremente */
      entrada: function (sala) {
        if (!S3D.A11Y.audio || !sala) return;
        if (!S3D.A11Y.ceguera) { Voz.decirYa('Sala ' + numeroSala(sala.id) + '. ' + limpiarTexto(sala.nombre) + '.'); return; }
        Voz.decirYa(introSala(sala) + (ESTA_TACTIL
          ? 'Arrastra para mirar y usa el control de la pantalla para caminar. Toca una obra para escuchar su ficha.'
          : 'Camina con las flechas o con W, A, S y D. Acércate a una obra y haz clic para escuchar su ficha.'));
      },
      /* Cada paso del recorrido guiado */
      guia: function (item, barra) {
        if (!S3D.A11Y.audio || !item) return;
        var titulo = limpiarTexto(item.titulo) || 'Sin título';
        if (!S3D.A11Y.ceguera) { Voz.decirYa(titulo); return; }
        var paso = barra ? limpiarTexto(barra.querySelector('.mm-guia__paso').textContent) : '';
        var diceIntro = !introOida && !!Museo.sala;
        var yaContada = conControles.indexOf(item) >= 0;
        var diceControles = yaContada || conControles.length < VECES_CONTROLES;
        var primera = !conControles.length || (yaContada && conControles[0] === item);
        var texto = '';
        if (diceIntro) texto += introSala(Museo.sala);
        if (diceControles && primera) texto += 'Recorrido guiado. ' + controlesGuia() + ' ';
        texto += paso + '. ' + titulo + '. ';
        if (diceControles && !primera) texto += controlesGuia() + ' ';
        texto += 'Abriendo su ficha.';
        /* La presentación se da por dicha en cuanto la voz funciona. Los controles solo cuentan cuando la frase
           se oyó completa: si la persona pasa a otra obra antes, se vuelven a decir en la siguiente. */
        var confirmar = function () { if (diceIntro && Voz.yaHablo()) introOida = true; };
        clearTimeout(tConfirmar);
        Voz.decirYa(texto, {
          alTerminar: function (ok) {
            confirmar();
            if (ok !== false && Voz.yaHablo() && diceControles && conControles.indexOf(item) < 0 && conControles.length < VECES_CONTROLES) conControles.push(item);
            /* en modo ceguera la ficha se abre sola y se lee completa */
            if (ok !== false && !Museo.abierto && Recorrido.activo()) Recorrido.abrir();
          }
        });
        confirmar();
        tConfirmar = setTimeout(confirmar, 1200);
      },
      salirGuia: function () {
        if (!S3D.A11Y.audio) return;
        Voz.decirYa(S3D.A11Y.ceguera
          ? 'Saliste del recorrido guiado. Ahora puedes caminar libremente con las flechas o con W, A, S y D.'
          : 'Recorrido guiado terminado.');
      },
      fichaCerrada: function () {
        if (!S3D.A11Y.audio) return;
        if (!S3D.A11Y.ceguera) { Voz.decirYa('Ficha cerrada.'); return; }
        Voz.decirYa(Recorrido.activo()
          ? 'Ficha cerrada. ' + (ESTA_TACTIL ? 'Toca Siguiente para continuar.' : 'Pulsa N para la siguiente obra.')
          : 'Ficha cerrada. Sigues en la sala.');
      },
      /* Botones al recibir el foco con el teclado: se dice su nombre */
      foco: function (el) {
        if (!S3D.A11Y.audio || !el) return;
        var nombre = el.querySelector ? el.querySelector('.card-label, .profile-label') : null;   /* filas del menú de accesibilidad: solo el nombre */
        var t = limpiarTexto(el.getAttribute('aria-label') || (nombre ? nombre.textContent : el.textContent) || el.title || '');
        if (!t) return;
        var tipo = el.tagName === 'A' ? 'enlace' : (el.tagName === 'SELECT' ? 'lista' : 'botón');
        var papel = el.getAttribute('role');
        if (papel === 'tab') tipo = 'pestaña'; else if (papel === 'radio') tipo = 'opción';
        if (el.disabled) t += ', no disponible';
        /* estado (activado, seleccionado) y la descripción breve de las opciones del menú de accesibilidad */
        var estado = el.getAttribute('aria-pressed') === 'true' ? ', activado' : el.getAttribute('aria-pressed') === 'false' ? ', desactivado' :
          (el.getAttribute('aria-checked') === 'true' || el.getAttribute('aria-selected') === 'true') ? ', seleccionado' : '';
        var grupo = papel === 'radio' && el.closest('[role="radiogroup"]') ? el.closest('[role="radiogroup"]') : null;
        var titulo = grupo && grupo.getAttribute('aria-labelledby') ? document.getElementById(grupo.getAttribute('aria-labelledby')) : null;
        var desc = el.getAttribute('aria-description') || (grupo ? grupo.getAttribute('aria-description') : '') || '';
        var frase = (titulo ? limpiarTexto(titulo.textContent) + ': ' : '') + t + ', ' + tipo + estado + (desc ? '. ' + limpiarTexto(desc) : '');
        if (el.closest('.a11y-panel')) Voz.decirYa(frase); else Voz.anunciar(frase);
      }
    };
  })(); S3D.Avisos = Avisos;

  /* Al recorrer con Tab, se dice el nombre de cada botón (incluido "Cerrar ficha") */
  document.addEventListener('focusin', function (e) {
    var el = e.target;
    if (!el || !el.matches || !el.matches('button, a[href], select')) return;
    if (!el.matches(':focus-visible')) return;          /* solo con teclado */
    if (el.closest('.a-canvas')) return;
    Avisos.foco(el);
  });

  /* Alt + L: con la ficha abierta lee o pausa la ficha; en la sala, repite la bienvenida */
  window.addEventListener('keydown', function (e) {
    if (!e.altKey || e.ctrlKey || e.metaKey || (e.key !== 'l' && e.key !== 'L')) return;
    if (!S3D.A11Y.audio) return;
    e.preventDefault();
    if (Museo.abierto) {
      if (Voz.leyendo()) Voz.pausar(); else if (Voz.enPausa()) Voz.reanudar(); else leerFicha(Museo.items[Museo.indice]);
    } else if (Voz.leyendo()) Voz.detener();
    else Avisos.entrada(Museo.sala);
  });
});
