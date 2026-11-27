/* obras/colocacion-en-puntos.js
   COLOCAR CUADROS EN LOS "Punto_cuadro" DEL GLB
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 7129–7226).
   Comparte con otros archivos: claveNombre, buscarPuntos.
   Usa de otros archivos: CONFIG.
*/
SalaPartes.parte('obras/colocacion-en-puntos', function* (S3D) {
  'use strict';
  S3D.claveNombre = claveNombre; S3D.buscarPuntos = buscarPuntos;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG;

  /* ======================================================================
     COLOCAR CUADROS EN LOS "Punto_cuadro" DEL GLB
     ====================================================================== */
  // "Punto_cuadro.003" (Blender) llega a Three.js como "Punto_cuadro003":
  // se compara sin puntos, guiones ni mayúsculas para que ambos coincidan.
  function claveNombre(texto) {
    return String(texto == null ? '' : texto).toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function numeroDePunto(nombre) {
    var m = String(nombre).match(/(\d+)\s*$/);
    return m ? parseInt(m[1], 10) : 0;          // "Punto_cuadro" sin número = 0
  }

  function buscarPuntos(obj3D) {
    var puntos = [], vistos = {};
    obj3D.updateMatrixWorld(true);
    obj3D.traverse(function (node) {
      if (node.isMesh || vistos[node.uuid]) return;
      var original = (node.userData && node.userData.name) || node.name || '';
      var clave = claveNombre(original);
      // Acepta Punto_personaje1, Punto_cuadro_personaje1, Punto_video1, Punto_cuadro1...
      var esPunto = clave.indexOf('punto') === 0 || clave.indexOf('soportecuadro') === 0;
      var tipo = !esPunto ? null
               : clave.indexOf('personaje') !== -1 ? 'personaje'
               : clave.indexOf('video') !== -1 ? 'video'
               : clave.indexOf('cuadro') !== -1 ? 'cuadro'
               : null;
      if (!tipo) return;
      vistos[node.uuid] = true;

      var pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3();
      node.getWorldPosition(pos);
      node.getWorldQuaternion(quat);
      node.getWorldScale(esc);
      // Empty de Blender con Display Size 1 = cubo de -1 a 1 → mide 2 × escala
      var caja = null;
      if (CONFIG.tamanoDesdeEmpty) {
        caja = {
          w: Math.max(CONFIG.tamanoMinimo, Math.abs(esc.x) * 2),
          h: Math.max(CONFIG.tamanoMinimo, Math.abs(esc.y) * 2)
        };
      }
      /* "Punto_video8 y 9": un mismo lugar para DOS obras, una junto a la otra, cada una del
         tamaño del empty (izquierda = el primer número). Pensado para un muro o panel ancho. */
      var doble = String(original).match(/^(.*?)(\d+)[\s_]*(?:y|e|&|\+)[\s_]*(\d+)\s*$/i);
      if (doble) {
        var ancho = caja ? caja.w : CONFIG.anchoMax + 0.6, hueco = 0.3;
        var lado = new THREE.Vector3(1, 0, 0).applyQuaternion(quat);
        [[doble[2], -1], [doble[3], 1]].forEach(function (par) {
          var nom = doble[1].replace(/[\s_]+$/, '') + par[0];
          puntos.push({
            tipo: tipo, nombre: nom, clave: claveNombre(nom), numero: parseInt(par[0], 10),
            caja: caja,
            reservado: /ocupado|reservado/.test(clave),
            position: pos.clone().addScaledVector(lado, par[1] * (ancho + hueco) / 2),
            quaternion: quat.clone()
          });
        });
        return;
      }
      puntos.push({
        tipo: tipo,
        caja: caja,
        nombre: original,
        clave: clave,
        numero: numeroDePunto(original),
        // Nombra el empty "Punto_cuadro_ocupado" o "..._reservado" para que no se use
        reservado: /ocupado|reservado/.test(clave),
        position: pos,
        quaternion: quat
      });
    });
    var orden = { cuadro: 0, personaje: 1, video: 2 };
    puntos.sort(function (x, y) {
      return orden[x.tipo] - orden[y.tipo] || x.numero - y.numero || x.clave.localeCompare(y.clave);
    });
    // Sección del recorrido guiado:
    //   Punto_cuadro_personaje N y Punto_video N → sección N (por su posición en orden)
    //   Punto_cuadro: los 7 primeros → sección 1, los 7 siguientes → sección 2, ...
    var cuenta = { cuadro: 0, personaje: 0, video: 0 };
    var porSeccion = Math.max(1, CONFIG.cuadrosPorSeccion);
    puntos.forEach(function (p) {
      var i = cuenta[p.tipo]++;
      p.orden = i;
      p.seccion = p.tipo === 'cuadro' ? Math.floor(i / porSeccion) + 1 : i + 1;
    });
    return puntos;
  }

  /**
   * Una obra por punto. Primero se respetan las obras que piden un punto
   * concreto (campo "punto" en data.js); después cada obra va al siguiente
   * punto LIBRE. Si ya no quedan puntos libres, la obra no se cuelga.
   * Orden: el 1.er elemento de data.js va a Punto_cuadro, el 2.º al siguiente
   * número (Punto_cuadro.001 o Punto_cuadro2), y así sucesivamente.
   * Devuelve [{ item, punto, numero }] en el MISMO orden que data.js.
   */
});
