/* navegacion/brujula.js
   BRÚJULA: una flecha discreta que señala la obra pendiente más cercana
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 10193–10272).
   Comparte con otros archivos: Rumbo.
   Usa de otros archivos: plantilla, limpiarTexto, irAObra, CONFIG, Museo, Recorrido, Guia.
   Se leen siempre al día desde S3D: Huellas, Indice, Barra, Menu.
*/
SalaPartes.parte('navegacion/brujula', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, irAObra = S3D.irAObra;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, Museo = S3D.Museo, Recorrido = S3D.Recorrido, Guia = S3D.Guia;

  /* ======================================================================
     BRÚJULA: una flecha discreta que señala la obra pendiente más cercana
     y dice a cuántos metros está. Se apaga sola cuando ya viste todo.
     ====================================================================== */
  var Rumbo = (function () {
    var caja = null, flecha = null, txt = null, dist = null, rotulo = null, rotuloAnt = '', guia = null, ult = 0, ultBusca = 0, activo = true;
    var v = null, d = null, angAnt = 1e9, txtAnt = '', distAnt = '', visibleAnt = false;
    /* barrita de avance: se llena desde donde estabas cuando la obra se volvió tu meta hasta llegar a ella */
    var avance = null, metaAnt = null, m0 = 0, avAnt = -1, cercaAnt = null;
    try { activo = localStorage.getItem('focine-rumbo') !== 'off'; } catch (e) {}
    function crear() {
      caja = document.createElement('div');
      caja.className = 'mm-rumbo';
      /* "Llévame": al tocarla (o con la tecla G) te coloca frente a la siguiente parada */
      caja.setAttribute('role', 'button'); caja.setAttribute('tabindex', '0');
      caja.setAttribute('aria-label', 'Llévame a la siguiente parada (tecla G)');
      caja.title = 'Llévame (G)';
      caja.addEventListener('click', function (e) { e.stopPropagation(); llevar(); });
      caja.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); llevar(); } });
      caja.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      caja.innerHTML = plantilla('tpl-rumbo');
      var barraSala = document.querySelector('.mm-barra');
      if (barraSala) barraSala.insertBefore(caja, barraSala.querySelector('.mm-acciones')); else document.body.appendChild(caja);
      flecha = caja.querySelector('.mm-rumbo__flecha'); txt = caja.querySelector('b'); dist = caja.querySelector('.mm-rumbo__dist');
      rotulo = caja.querySelector('small');
      avance = document.createElement('span'); avance.className = 'mm-rumbo__avance'; avance.setAttribute('aria-hidden', 'true');
      avance.innerHTML = '<i></i>';
      caja.appendChild(avance);
    }
    function mostrar(si) { if (si !== visibleAnt) { visibleAnt = si; caja.classList.toggle('is-visible', si); } }
    function saltar() {
      var destino = Museo.rumbo && Museo.rumbo.__esCarta ? Museo.rumbo : (typeof S3D.Huellas !== 'undefined' && S3D.Huellas.destino()) || Museo.rumbo;
      if (!destino || Museo.abierto) return;
      irAObra(destino, false);
    }
    function llevar() { saltar(); }
    return {
      llevar: llevar,
      saltar: saltar,
      activo: function () { return activo; },
      poner: function (si) {
        activo = !!si;
        try { localStorage.setItem('focine-rumbo', activo ? 'on' : 'off'); } catch (e) {}
        if (!activo) { Museo.rumbo = null; S3D.Barra.objetivo(null); if (caja) mostrar(false); }
        ult = 0; ultBusca = 0;
      },
      paso: function (t, cam) {
        if (t - ult < 100) return;
        ult = t;
        S3D.Barra.revisar();
        if (!activo || !cam || !Museo.obras.length) return;
        if (!caja) crear();
        if (t - ultBusca > 450) { ultBusca = t; guia = Guia.objetivo(); Museo.rumbo = guia ? guia.el : null; S3D.Barra.objetivo(Museo.rumbo); }
        var el = Museo.rumbo;
        if (!el || Museo.abierto || Museo.enPortada || Museo.hover || Recorrido.activo() || S3D.Indice.abierto() || S3D.Menu.abierto()) { mostrar(false); return; }
        v = v || new THREE.Vector3(); d = d || new THREE.Vector3();
        cam.getWorldPosition(v); cam.getWorldDirection(d);
        var o = el.object3D.position, dx = o.x - v.x, dz = o.z - v.z, m = Math.sqrt(dx * dx + dz * dz);
        var ang = Math.round(Math.atan2(d.x * dz - d.z * dx, d.x * dx + d.z * dz) * 180 / Math.PI / 3) * 3;
        if (ang !== angAnt) { angAnt = ang; flecha.style.transform = 'rotate(' + ang + 'deg)'; }
        var titulo = limpiarTexto(el.__obra.item.titulo) || 'Sin título';
        if (titulo !== txtAnt) { txtAnt = titulo; txt.textContent = titulo; }
        var rot = !guia ? '' : guia.rotulo ? guia.rotulo : el.__esCarta ? 'Sección ' + guia.seccion + ' · Lee primero su introducción' : guia.esPersonaje && el.__esMaqueta ? 'Sección ' + guia.seccion + ' · Pieza principal · Maqueta' : guia.esPersonaje ? 'Sección ' + guia.seccion + ' · Conoce a' : 'Sección ' + guia.seccion + ' · ' + (guia.pct || 0) + ' % visto';   /* sin cifras de obras */
        if (rot !== rotuloAnt) { rotuloAnt = rot; rotulo.textContent = rot; caja.classList.toggle('es-personaje', !!(guia && guia.esPersonaje)); }
        var mc = typeof S3D.Huellas !== 'undefined' ? S3D.Huellas.metros(el) : null;
        if (mc != null) m = mc;                 /* lo que se camina, no en línea recta */
        var dd = m <= CONFIG.distanciaInteraccion ? 'Muy cerca' : Math.round(m) + ' m';
        if (dd !== distAnt) { distAnt = dd; dist.textContent = dd; }
        /* avance hacia la meta (0 = donde empezaste, 1 = llegaste) y un pulso al llegar */
        var cerca = m <= CONFIG.distanciaInteraccion;
        if (el !== metaAnt) { metaAnt = el; m0 = Math.max(m, CONFIG.distanciaInteraccion + 1); avAnt = -1; }
        if (m > m0) m0 = m;                       /* si te alejas, la barra no se vuelve negativa: se recalcula desde ahí */
        var av = cerca ? 1 : Math.max(0, Math.min(1, (m0 - m) / Math.max(0.5, m0 - CONFIG.distanciaInteraccion)));
        if (Math.abs(av - avAnt) > 0.015) { avAnt = av; caja.style.setProperty('--avance', av.toFixed(3)); }
        if (cerca !== cercaAnt) { cercaAnt = cerca; caja.classList.toggle('is-cerca', cerca); }
        mostrar(true);
      }
    };
  })(); S3D.Rumbo = Rumbo;
});