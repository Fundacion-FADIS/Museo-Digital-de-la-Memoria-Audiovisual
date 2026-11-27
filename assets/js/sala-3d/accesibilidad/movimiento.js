/* accesibilidad/movimiento.js
   ACCESIBILIDAD DE MOVIMIENTO (ajustes del menú de accesibilidad, pestaña "Navegar")
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 10105–10192).
   Comparte con otros archivos: factorCamara, aplicarMovimiento, irAObra, Pasos.
   Usa de otros archivos: actividad, limpiarTexto, abrirModal, Museo, Sonido, Recorrido.
   Se leen siempre al día desde S3D: A11Y, Indice, Voz.
*/
SalaPartes.parte('accesibilidad/movimiento', function* (S3D) {
  'use strict';
  S3D.factorCamara = factorCamara; S3D.aplicarMovimiento = aplicarMovimiento; S3D.irAObra = irAObra;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto, abrirModal = S3D.abrirModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Sonido = S3D.Sonido, Recorrido = S3D.Recorrido;

  /* ======================================================================
     ACCESIBILIDAD DE MOVIMIENTO (ajustes del menú de accesibilidad, pestaña "Navegar")
       · Giro de la cámara:    Lento · Normal · Rápido
       · Velocidad al caminar: Lenta · Normal · Rápida
       · Ir de obra en obra:   botones Anterior / Ver / Siguiente, para
                               recorrer la sala sin caminar ni usar el mouse
     ====================================================================== */
  function factorCamara() { return [0.5, 1, 1.5][S3D.A11Y && S3D.A11Y.camara != null ? +S3D.A11Y.camara : 1] || 1; }
  function factorPaso() { return [0.55, 1, 1.4][S3D.A11Y && S3D.A11Y.paso != null ? +S3D.A11Y.paso : 1] || 1; }
  var velBase = null;
  function aplicarMovimiento() {
    var j = document.getElementById('player');
    if (!j || !j.getAttribute || !j.hasAttribute('caminante')) return;
    var d = j.getAttribute('caminante');
    if (!d || typeof d !== 'object') return;
    if (!velBase) velBase = { velocidad: +d.velocidad || 5, correr: +d.correr || 10 };
    var f = factorPaso();
    j.setAttribute('caminante', { velocidad: velBase.velocidad * f, correr: velBase.correr * f });
  }
  /* Con el mouse, A-Frame gira siempre igual: aquí se suma o se resta lo que falta según el ajuste */
  document.addEventListener('mousemove', function (e) {
    var f = factorCamara();
    if (f === 1 || !document.pointerLockElement) return;
    var esc = Museo.escena || document.querySelector('a-scene'), cam = esc && esc.camera && esc.camera.el, lc = cam && cam.components['look-controls'];
    if (!lc || !lc.yawObject || !lc.pitchObject) return;
    var k = 0.002 * (f - 1), tope = Math.PI / 2 * 0.95;
    lc.yawObject.rotation.y -= (e.movementX || 0) * k;
    lc.pitchObject.rotation.x = Math.max(-tope, Math.min(tope, lc.pitchObject.rotation.x - (e.movementY || 0) * k));
  });

  var Pasos = (function () {
    var caja = null, txt = null, i = -1, intentos = 0, prioridad = { personaje: 0, video: 1, cuadro: 2 };
    function lista() {
      return (Museo.obras || []).filter(function (el) { return el.__obra; }).slice().sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return x.seccion - y.seccion || prioridad[x.tipoPunto] - prioridad[y.tipoPunto] || x.ordenPunto - y.ordenPunto;
      });
    }
    function crear() {
      if (caja || !document.body) return;
      caja = document.createElement('div');
      caja.className = 'mm-pasos';
      caja.setAttribute('role', 'group'); caja.setAttribute('aria-label', 'Recorrer la sala sin caminar');
      var fl = function (d) { return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>'; };
      caja.innerHTML =
        '<button type="button" data-paso="-1" aria-label="Ir a la obra anterior">' + fl('M15 5l-7 7 7 7') + '<span class="mm-pasos__txt">Anterior</span></button>' +
        '<button type="button" class="mm-pasos__ver" data-paso="0"><span>Ver obra</span><small></small></button>' +
        '<button type="button" data-paso="1" aria-label="Ir a la obra siguiente"><span class="mm-pasos__txt">Siguiente</span>' + fl('M9 5l7 7-7 7') + '</button>';
      txt = caja.querySelector('small');
      caja.addEventListener('click', function (e) {
        var b = e.target.closest('[data-paso]'); if (!b) return;
        var d = +b.getAttribute('data-paso'), l = lista();
        if (!l.length) return;
        if (d === 0) { if (i < 0) i = 0; irAObra(l[i], true); }
        else { i = i < 0 ? (d > 0 ? 0 : l.length - 1) : (i + d + l.length) % l.length; irAObra(l[i], false); }
        pintar(l);
      });
      ['mousedown', 'touchend'].forEach(function (n) { caja.addEventListener(n, function (e) { e.stopPropagation(); }); });   // no llegan al 3D
      document.body.appendChild(caja);
      pintar(lista());
    }
    function pintar(l) {
      if (!txt) return;
      txt.textContent = (i >= 0 && l[i]) ? 'Obra ' + (i + 1) + ' · ' + (limpiarTexto(l[i].__obra.item.titulo) || 'Sin título') : '';
    }
    return {
      alDia: function () {
        if (!S3D.A11Y || !S3D.A11Y.pasos || caja) return;
        if ((Museo.obras || []).some(function (el) { return el.__obra; })) crear();
        else if (intentos++ < 90) setTimeout(Pasos.alDia, 1000);      // las obras aún se están colocando
      }
    };
  })(); S3D.Pasos = Pasos;

  /* Lleva al visitante frente a una obra (y, si se pide, abre su ficha) */
  function irAObra(el, abrirFicha) {
    if (!el || !el.__obra) return;
    S3D.Indice.cerrar();
    if (Recorrido.activo()) Recorrido.salir();
    if (document.pointerLockElement && document.exitPointerLock && abrirFicha) document.exitPointerLock();
    Sonido.barrido();
    Recorrido.colocar(el);
    actividad(900);
    var item = el.__obra.item;
    if (abrirFicha) setTimeout(function () { if (!Museo.abierto) abrirModal(item); }, 380);
    else if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Estás frente a: ' + (limpiarTexto(item.titulo) || 'obra sin título') + '.');
  }
});
