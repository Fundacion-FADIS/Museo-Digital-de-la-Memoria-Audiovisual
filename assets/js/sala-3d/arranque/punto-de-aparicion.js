/* arranque/punto-de-aparicion.js
   ARRANQUE
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 24348–24393).
   Comparte con otros archivos: aparecerEnPunto.
   Usa de otros archivos: claveNombre, DEPURAR.
*/
SalaPartes.parte('arranque/punto-de-aparicion', function* (S3D) {
  'use strict';
  S3D.aparecerEnPunto = aparecerEnPunto;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var claveNombre = S3D.claveNombre;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var DEPURAR = S3D.DEPURAR;

  /* ======================================================================
     ARRANQUE
     ====================================================================== */
  /* ======================================================================
     PUNTO DE APARICIÓN
     Si el .glb de la sala trae un empty llamado "Punto_aparicion" (también vale
     "Punto_aparición" o "Punto_inicio"), el visitante aparece ahí. Si no lo trae,
     aparece donde siempre: en la posición del <a-entity id="player"> de sala-3d.html.
       · Se toma su lugar en el piso (x, z); la altura de los ojos la sigue poniendo
         "caminante" (alturaOjos / alturaSuelo), como en el resto de la sala.
       · Si el empty está girado en Blender, se mira hacia donde apunta su flecha verde
         (eje Y). Si no está girado, se usa el giro de siempre (CONFIG.giroInicial).
       · data.js → sala.aparicion: { mirarA: { x, z } } manda sobre los dos: al aparecer se mira
         siempre hacia ese punto del plano.
       · Después, "continuar donde me quedé", el recorrido guiado o un enlace a una obra
         (?obra=4) pueden llevarte a otro lado, igual que antes.
     ====================================================================== */
  function aparecerEnPunto(modeloEl) {
    var o3 = modeloEl && modeloEl.getObject3D('mesh'), jug = document.getElementById('player');
    if (!o3 || !jug || !jug.object3D) return false;
    var punto = null;
    o3.updateMatrixWorld(true);
    o3.traverse(function (n) {
      if (punto || n.isMesh) return;
      var nom = String((n.userData && n.userData.name) || n.name || '');
      try { nom = nom.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {}
      nom = claveNombre(nom);
      if (nom.indexOf('puntoaparicion') === 0 || nom.indexOf('puntoinicio') === 0) punto = n;
    });
    if (!punto) { if (DEPURAR) console.log('[Aparición] El modelo no trae "Punto_aparicion": apareces donde está el player en sala-3d.html.'); return false; }
    var pos = new THREE.Vector3(), quat = new THREE.Quaternion();
    punto.getWorldPosition(pos); punto.getWorldQuaternion(quat);
    jug.object3D.position.x = pos.x;
    jug.object3D.position.z = pos.z;
    /* hacia dónde mira: solo si el empty está girado */
    var giro = new THREE.Euler().setFromQuaternion(quat, 'YXZ').y;
    /* data.js → sala.aparicion.mirarA = { x, z }: al aparecer siempre ves hacia ese punto (p. ej. la recepción) */
    var ap = S3D.Museo && S3D.Museo.sala && S3D.Museo.sala.aparicion, ma = ap && ap.mirarA;
    if (ma && typeof ma.x === 'number' && typeof ma.z === 'number') {
      var dx = ma.x - pos.x, dz = ma.z - pos.z;
      if (dx * dx + dz * dz > 0.01) giro = Math.atan2(-dx, -dz);   /* la cámara ve hacia su -z */
      if (Math.abs(giro) <= 0.01) giro = 0.011;                    /* (que sí se aplique aunque sea casi 0) */
    }
    if (Math.abs(giro) > 0.01) {
      var intentos = 0, mirar = function () {
        var esc = modeloEl.sceneEl, cam = esc && esc.camera && esc.camera.el, lc = cam && cam.components['look-controls'];
        if (lc && lc.yawObject) lc.yawObject.rotation.y = giro;
        else if (++intentos < 50) setTimeout(mirar, 100);
      };
      mirar();
    }
    if (DEPURAR) console.log('[Aparición] Apareces en "' + (punto.name || 'Punto_aparicion') + '": x ' + pos.x.toFixed(2) + ', z ' + pos.z.toFixed(2) + (Math.abs(giro) > 0.01 ? ', mirando a ' + Math.round(giro * 180 / Math.PI) + '°' : ''));
    return true;
  }
});