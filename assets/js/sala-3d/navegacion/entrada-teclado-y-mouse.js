/* navegacion/entrada-teclado-y-mouse.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 6880–6974).
   Comparte con otros archivos: configurarEntrada.
   Usa de otros archivos: mostrarAviso, intentarAbrir, aplicarMira, controlesTactiles, CONFIG, ESTA_TACTIL, Museo.
*/
SalaPartes.parte('navegacion/entrada-teclado-y-mouse', function* (S3D) {
  'use strict';
  S3D.configurarEntrada = configurarEntrada;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var mostrarAviso = S3D.mostrarAviso, intentarAbrir = S3D.intentarAbrir, aplicarMira = S3D.aplicarMira,
      controlesTactiles = S3D.controlesTactiles;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo;


  function configurarEntrada(escena) {
    var limite = CONFIG.distanciaInteraccion;
    var raycaster = new THREE.Raycaster();
    var ndc = new THREE.Vector2();
    var canvas = escena.canvas;
    var listaObras = [], golpes = [];   // se reutilizan: nada de basura en memoria por cada consulta

    // Obra bajo un punto de la pantalla (sin límite de distancia) → { el, distancia }
    function obraEnPantalla(x, y) {
      ndc.set(x, y);
      raycaster.setFromCamera(ndc, escena.camera);
      raycaster.far = 60;
      if (listaObras.length !== Museo.obras.length) {
        listaObras.length = 0;
        for (var i = 0; i < Museo.obras.length; i++) listaObras.push(Museo.obras[i].object3D);
      }
      golpes.length = 0;
      raycaster.intersectObjects(listaObras, true, golpes);
      if (!golpes.length) return null;
      if (Museo.mapaTapaRayo && Museo.mapaTapaRayo(raycaster.ray.origin, raycaster.ray.direction, golpes[0].distance)) return null;   /* el plano está delante */
      var nodo = golpes[0].object;
      while (nodo && !(nodo.el && nodo.el.__obra)) nodo = nodo.parent;
      return nodo ? { el: nodo.el, distancia: golpes[0].distance } : null;
    }

    document.addEventListener('pointerlockchange', function () {
      if (document.pointerLockElement) Museo.ultimoBloqueo = performance.now();
    });

    // Tecla E / Enter sobre la obra en la mira (la mira solo alcanza obras cercanas)
    window.addEventListener('keydown', function (e) {
      if (Museo.abierto || (e.code !== 'KeyE' && e.code !== 'Enter')) return;
      if (Museo.hover) intentarAbrir(Museo.hover, 'teclado');
      else if (document.pointerLockElement) {
        var o = obraEnPantalla(0, 0);
        if (o && o.distancia > limite) mostrarAviso('Acércate un poco más para descubrir esta obra', 2800, { icono: 'pasos' });
      }
    });

    var cursor = escena.querySelector('a-cursor, [cursor]');
    if (cursor) {
      if (ESTA_TACTIL) {
        // En móvil manda el toque; la mira no debe disparar clics
        cursor.setAttribute('raycaster', 'objects', '.mm-sin-objetivo');
      } else {
        // El rayo de la mira nace donde está el cursor (1 m delante de la cámara),
        // así que se descuenta ese tramo para medir desde los ojos del jugador.
        var adelanto = Math.abs(cursor.object3D.position.z) || 0;
        cursor.setAttribute('raycaster', 'far', Math.max(0.5, limite - adelanto));
        cursor.setAttribute('raycaster', 'interval', 60);
        Museo.mira = cursor;
        aplicarMira();
      }
    }

    // Escritorio: clic a una obra lejana → aviso "Acércate"
    if (!ESTA_TACTIL) {
      canvas.addEventListener('mousedown', function () {
        if (Museo.abierto || Museo.hover || !document.pointerLockElement) return;
        if (performance.now() - Museo.ultimoBloqueo < 450) return;
        var o = obraEnPantalla(0, 0);
        if (o && o.distancia > limite) mostrarAviso('Acércate un poco más para descubrir esta obra', 2800, { icono: 'pasos' });
      });
      return;
    }

    // Móvil: controles tipo videojuego (joystick + arrastrar para mirar + botón Ver)
    controlesTactiles(escena, obraEnPantalla, limite);

    // Móvil: distingue un "tap" de un arrastre para mirar
    var inicio = null;
    canvas.addEventListener('touchstart', function (e) {
      if (e.touches.length !== 1) { inicio = null; return; }
      inicio = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() };
    }, { passive: true });

    canvas.addEventListener('touchend', function (e) {
      if (!inicio || Museo.abierto) return;
      var toque = e.changedTouches[0];
      var dx = toque.clientX - inicio.x, dy = toque.clientY - inicio.y;
      var rapido = performance.now() - inicio.t < 350;
      inicio = null;
      if (!rapido || dx * dx + dy * dy > 144) return;

      var rect = canvas.getBoundingClientRect();
      var o = obraEnPantalla(((toque.clientX - rect.left) / rect.width) * 2 - 1,
                             -((toque.clientY - rect.top) / rect.height) * 2 + 1);
      if (!o) return;
      if (o.distancia > limite) { mostrarAviso('Acércate un poco más para descubrir esta obra', 2800, { icono: 'pasos' }); return; }
      intentarAbrir(o.el, 'toque');
    }, { passive: true });
  }
});
