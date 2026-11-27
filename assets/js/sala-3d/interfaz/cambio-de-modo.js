/* interfaz/cambio-de-modo.js
   CAMBIO DE MODO SIN RECARGAR (como en el index)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 2828–2899).
   Comparte con otros archivos: aplicarModoVivo, texturaNoDisponible.
   Usa de otros archivos: actividad, hacerPaleta, texturaCanvas, pintarPlaca, pintarNota, pausarRender, FUENTES, ESTA_TACTIL, Museo.
   Se leen siempre al día desde S3D: MODO, PALETA, Vida, Mapa, Huellas, Escena.
*/
SalaPartes.parte('interfaz/cambio-de-modo', function* (S3D) {
  'use strict';
  S3D.aplicarModoVivo = aplicarModoVivo; S3D.texturaNoDisponible = texturaNoDisponible;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, hacerPaleta = S3D.hacerPaleta, texturaCanvas = S3D.texturaCanvas,
      pintarPlaca = S3D.pintarPlaca, pintarNota = S3D.pintarNota, pausarRender = S3D.pausarRender;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo;

  /* ======================================================================
     CAMBIO DE MODO SIN RECARGAR (como en el index)
     La interfaz cambia sola con el CSS; aquí se vuelven a pintar las placas,
     las semblanzas, las frases en la pared, el polvo, las huellas y los letreros.
     ====================================================================== */
  var repintarModo = { cola: [], t: 0, vuelta: 0 };
  function aplicarModoVivo(nuevo) {
    S3D.MODO = nuevo === 'digital' ? 'digital' : 'analogico';
    S3D.PALETA = hacerPaleta();
    try { S3D.Escena.modo(); } catch (e) {}
    /* las placas y semblanzas se repintan poco a poco (dos por cuadro), primero las más cercanas,
       para que el cambio de modo nunca congele la pantalla */
    var vuelta = ++repintarModo.vuelta, cam = null;
    try { cam = document.getElementById('player').object3D.position; } catch (e) {}
    var cola = (Museo.obras || []).slice();
    if (cam) cola.sort(function (a, b) {
      var pa = a.object3D.position, pb = b.object3D.position;
      return (pa.x - cam.x) * (pa.x - cam.x) + (pa.z - cam.z) * (pa.z - cam.z) - ((pb.x - cam.x) * (pb.x - cam.x) + (pb.z - cam.z) * (pb.z - cam.z));
    });
    function uno(el) {
      var comp = el.components && el.components['obra-cuadro'], pl = comp && comp.partes && comp.partes.placa;
      var map = pl && pl.material && pl.material.map;
      if (!map || !map.image || !el.__obra) return;
      try {
        if (map.image.width / map.image.height < 2) pintarNota(map.image, el.__obra.item);     /* semblanza (más alta que ancha) */
        else pintarPlaca(map.image, el.__obra.item, null);
        map.needsUpdate = true;
      } catch (e) {}
    }
    function tanda(limite) {
      if (vuelta !== repintarModo.vuelta) return;            /* se cambió de modo otra vez: esta tanda ya no sirve */
      var t0 = performance.now();
      while (cola.length && performance.now() - t0 < (limite || 10)) uno(cola.shift());
      actividad(400);
      if (cola.length) setTimeout(tanda, espera); espera = 0;
    }
    /* durante el iris (la transición de colores) no se trabaja de más: las placas lejanas
       esperan a que termine, así el círculo se abre suave */
    var espera = window.__ppModoSuave ? 900 : 0;
    /* TODO cambia en el mismo instante que la interfaz: letreros, plano, huellas, frases
       y las placas que tienes alrededor se repintan ya (el iris muestra la sala ya cambiada);
       solo las placas lejanas, que no se ven, terminan en los cuadros siguientes */
    try { S3D.Vida.modo(); } catch (e) {}
    try { S3D.Huellas.modo(); } catch (e) {}
    try { S3D.Mapa.modo(); } catch (e) {}
    try { S3D.Despedida.modo(); } catch (e) {}   /* la sala de despedida (escena/sala-de-despedida.js) */
    tanda(ESTA_TACTIL ? 90 : 160);
    actividad(1500);
    /* un cuadro de la sala YA con los colores nuevos: así el iris (la transición de colores)
       se abre mostrando la sala cambiada, sin que letreros o plano cambien después */
    try { var esc = Museo.escena || document.querySelector('a-scene'); if (esc && esc.renderer && esc.camera && !esc.is('vr-mode')) esc.renderer.render(esc.object3D, esc.camera); } catch (e) {}
  }

  /* La capa de diseño (iris del cambio de modo) congela la sala 3D mientras el círculo se abre:
     la sala ya está dibujada con los colores nuevos y el navegador anima el círculo sin tirones */
  var irisPausa = false;
  window.__ppPausa3D = function (pausar) {
    if (pausar) { if (irisPausa || Museo.abierto) return; irisPausa = true; pausarRender(true); }
    else { if (!irisPausa) return; irisPausa = false; if (!Museo.abierto) pausarRender(false); actividad(1500); }
  };

  function texturaNoDisponible() {
    var cv = document.createElement('canvas');
    cv.width = 800; cv.height = 600;
    var c = cv.getContext('2d');
    c.fillStyle = S3D.PALETA.vacio; c.fillRect(0, 0, 800, 600);
    c.fillStyle = S3D.PALETA.acento;
    c.font = '600 44px ' + FUENTES.serif;
    c.textAlign = 'center';
    c.fillText('Imagen no disponible', 400, 310);
    return texturaCanvas(cv);
  }
});
