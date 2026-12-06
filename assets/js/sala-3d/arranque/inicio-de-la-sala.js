/* arranque/inicio-de-la-sala.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 29047–29185).
   Usa de otros archivos: plantilla, asignarIds, normalizarObra, inyectarEstilos, crearHud, mostrarPortada, ajustarCamara, iniciarAtmosfera, configurarEntrada, precargarObras, crearCuadros, crearModal, placaDeCreditos, placaDeNombre, crearPanelA11y, activarProteccion, iniciarMedidor, aparecerEnPunto, CONFIG, Perf, ESTA_TACTIL, Museo, Vida, Mapa, Dinamica, Habitada, SalaViva, Gama, Entorno, Cartas, Maqueta.
*/
SalaPartes.parte('arranque/inicio-de-la-sala', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, asignarIds = S3D.asignarIds, normalizarObra = S3D.normalizarObra,
      inyectarEstilos = S3D.inyectarEstilos, crearHud = S3D.crearHud, mostrarPortada = S3D.mostrarPortada,
      ajustarCamara = S3D.ajustarCamara, iniciarAtmosfera = S3D.iniciarAtmosfera,
      configurarEntrada = S3D.configurarEntrada, precargarObras = S3D.precargarObras,
      crearCuadros = S3D.crearCuadros, crearModal = S3D.crearModal, placaDeCreditos = S3D.placaDeCreditos,
      placaDeNombre = S3D.placaDeNombre, crearPanelA11y = S3D.crearPanelA11y,
      activarProteccion = S3D.activarProteccion, iniciarMedidor = S3D.iniciarMedidor,
      aparecerEnPunto = S3D.aparecerEnPunto;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, Perf = S3D.Perf, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo,
      Vida = S3D.Vida, Mapa = S3D.Mapa, Dinamica = S3D.Dinamica, Habitada = S3D.Habitada,
      SalaViva = S3D.SalaViva, Gama = S3D.Gama, Entorno = S3D.Entorno, Cartas = S3D.Cartas,
      Maqueta = S3D.Maqueta;

  window.addEventListener('DOMContentLoaded', function () {
    var params = new URLSearchParams(window.location.search);
    var salaId = parseInt(params.get('sala'), 10) || 1;

    if (typeof museoData === 'undefined') {
      console.warn('[Museo 3D] La variable global "museoData" no está definida.');
      return;
    }
    var sala = museoData.salas.find(function (s) { return s.id === salaId; });
    if (!sala) {
      console.error('[Museo 3D] No se encontró la sala con ID ' + salaId);
      return;
    }

    Museo.sala = sala;
    var elementosSala = (sala.elementos || []).slice();
    try { var placaCred = placaDeCreditos(sala); if (placaCred) elementosSala.push(placaCred); } catch (e) { console.warn('[Sala 3D] Placa de créditos no disponible:', e); }
    /* placas con nombre (data.js: "placas"): se cambia la imagen sencilla por la placa dibujada */
    elementosSala.forEach(function (it) {
      if (it && it.esPlaca) { try { it.url = placaDeNombre(it, sala); } catch (e) { console.warn('[Sala 3D] Placa de ' + (it.titulo || 'una persona') + ' no disponible:', e); } }
    });
    Museo.todos = asignarIds(elementosSala.filter(function (it) { return it && it.url; }).map(normalizarObra));
    Museo.items = Museo.todos.slice();

    inyectarEstilos();
    crearHud(sala);
    crearModal();
    crearPanelA11y();
    Mapa.crear();
    /* En cuanto termina de descargarse el edificio (y mientras el navegador lo arma),
       se adelanta la descarga de las primeras fotos: no le quitan ancho de banda al
       edificio y aparecen antes en las paredes. */
    if (CONFIG.precargar > 0) {
      var archivoModelo = document.getElementById('modelo-museo');
      var adelantar = function () { try { precargarObras(Museo.todos); } catch (e) {} };
      if (archivoModelo && !archivoModelo.hasLoaded) archivoModelo.addEventListener('loaded', adelantar, { once: true });
    }
    if (params.get('rendimiento') || params.get('prueba')) iniciarMedidor(!!params.get('prueba'));
    activarProteccion();

    var modeloEl = document.getElementById('museo-modelo');
    var escena = document.querySelector('a-scene');
    if (!modeloEl || !escena) return;

    /* hacia dónde se mira al aparecer (luego "continuar donde me quedé" o el recorrido lo cambian si toca) */
    var intentosGiro = 0, girarAlInicio = function () {
      var g = +CONFIG.giroInicial || 0; if (!g) return;
      var cam = escena.camera && escena.camera.el, lc = cam && cam.components['look-controls'];
      if (lc && lc.yawObject) lc.yawObject.rotation.y = g * Math.PI / 180;
      else if (++intentosGiro < 50) setTimeout(girarAlInicio, 100);
    };
    /* TELÉFONOS: las texturas del edificio se achican a 512 px EN CUANTO llega el modelo, antes
       de subirlas a la tarjeta de video (antes se subían grandes y se achicaban después: ese
       pico de memoria dejaba la pantalla "en blanco" en muchos teléfonos).
       Con ?ligero=1 (o si el teléfono ya se quedó sin memoria una vez) el relieve baja a 256 px. */
    var ligero = /[?&]ligero=1/.test(location.search);
    try { if (sessionStorage.getItem('focine-sala-ligera') === 'si') ligero = true; } catch (e) {}
    var pocaMemoria = ESTA_TACTIL;
    function achicar(tex, lado) {
      var img = tex && tex.image; if (!img || !img.width || Math.max(img.width, img.height) <= lado) return;
      var k = lado / Math.max(img.width, img.height), cv = document.createElement('canvas');
      cv.width = Math.max(1, Math.round(img.width * k)); cv.height = Math.max(1, Math.round(img.height * k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      if (img.close) try { img.close(); } catch (e) {}
      tex.image = cv; tex.needsUpdate = true;
    }
    function aligerar() {
      if (!pocaMemoria && !ligero) return;
      var o = modeloEl.getObject3D('mesh'), hechas = new Set(); if (!o) return;
      o.traverse(function (n) {
        if (!n.isMesh) return;
        (Array.isArray(n.material) ? n.material : [n.material]).forEach(function (m) {
          if (!m) return;
          ['normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'map'].forEach(function (k) {
            var t = m[k]; if (!t || hechas.has(t)) return; hechas.add(t);
            achicar(t, k !== 'map' && ligero ? 256 : (+CONFIG.texturaEdificioTelefono || 512));
          });
        });
      });
    }
    if (modeloEl.getObject3D('mesh')) aligerar(); else modeloEl.addEventListener('model-loaded', aligerar, { once: true });
    /* si aun así el teléfono se queda sin memoria (pantalla en blanco), se avisa y se ofrece la versión ligera */
    function sinMemoria(e) {
      if (e && e.preventDefault) e.preventDefault();
      if (document.querySelector('.mm-sin-memoria')) return;
      try { sessionStorage.setItem('focine-sala-ligera', 'si'); } catch (er) {}
      /* dic. 2026: la tarjeta de video se reinició (memoria llena o trabajo de más en una gráfica integrada). Este equipo
         queda en MODO SEGURO 30 días y la sala se vuelve a abrir sola UNA vez así; si vuelve a pasar, se ofrece el botón. */
      try {
        var prev = JSON.parse(localStorage.getItem('focine-modo-seguro') || 'null') || {};
        localStorage.setItem('focine-modo-seguro', JSON.stringify({ t: Date.now(), n: (prev.n || 0) + 1, tarjeta: window.FOCINE_TARJETA || '' }));
      } catch (er) {}
      var yaRecargo = false; try { yaRecargo = sessionStorage.getItem('focine-recarga-segura') === '1'; } catch (er) {}
      if (!yaRecargo && !window.FOCINE_MODO_SEGURO && !S3D.DEPURAR) {
        try { sessionStorage.setItem('focine-recarga-segura', '1'); } catch (er) {}
        var u0 = new URL(location.href); u0.searchParams.set('seguro', '1');
        setTimeout(function () { location.replace(u0.toString()); }, 400);
        return;
      }
      var c = document.createElement('div'); c.className = 'mm-sin-memoria'; c.setAttribute('role', 'alertdialog');
            c.innerHTML = plantilla('tpl-sin-memoria');
      c.querySelector('button').addEventListener('click', function () { var u = new URL(location.href); u.searchParams.set('ligero', '1'); u.searchParams.set('seguro', '1'); location.replace(u.toString()); });
      document.body.appendChild(c);
    }
    var ponerVigia = function () { var cv = escena.canvas; if (cv) cv.addEventListener('webglcontextlost', sinMemoria, false); };
    if (escena.canvas) ponerVigia(); else escena.addEventListener('renderstart', ponerVigia, { once: true });
    var arrancar = function () {
      /* FLUIDEZ: el rayo del cursor (a qué obra apuntas) se calcula 10 veces por segundo en lugar de en cada
         cuadro; la mira de la sala ya revisa ~7 veces por segundo, así que se siente igual */
      try { var cur = document.querySelector('a-cursor, [cursor]'); if (cur) cur.setAttribute('raycaster', 'interval', 100); } catch (e) {}
      try { Perf.enganchar(); } catch (e) { console.warn('[Depuración] Terminal sin enganchar:', e); }
      girarAlInicio();
      mostrarPortada(sala, escena);
      ajustarCamara(escena);
      try { Vida.iniciar(escena); } catch (e) { console.warn('[Museo 3D] Vida de la sala no disponible:', e); }
      var atmosfera = function () { try { iniciarAtmosfera(escena); } catch (e) { console.warn('[Museo 3D] Atmósfera no disponible:', e); } };
      if (escena.camera) atmosfera(); else escena.addEventListener('camera-set-active', atmosfera, { once: true });
      configurarEntrada(escena);
      try { Dinamica.iniciar(); } catch (e) { console.warn('[Museo 3D] Dinámica no disponible:', e); }
      try { Habitada.iniciar(escena); } catch (e) { console.warn('[Museo 3D] Sala habitada no disponible:', e); }
      try { SalaViva.iniciar(escena); } catch (e) { console.warn('[Museo 3D] Sala viva no disponible:', e); }
      try { Gama.iniciar(escena); } catch (e) { console.warn('[Museo 3D] Fluidez automática no disponible:', e); }
      try { Entorno.iniciar(escena); } catch (e) { console.warn('[Museo 3D] Entorno vivo no disponible:', e); }
      var procesar = function () {
        /* primero el lugar donde apareces: de ahí se decide qué obras se arman al entrar */
        try { aparecerEnPunto(modeloEl); }
        catch (error) { console.warn('[Aparición] No se pudo usar el Punto_aparicion:', error); }
        try { crearCuadros(modeloEl); }
        catch (error) { console.error('[Museo 3D] Error al crear los cuadros:', error); }
        /* maquetas 3D en los empties "Punto_maqueta", "Punto_maqueta2"… (si la sala tiene "maqueta" o "maquetas" en data.js) */
        try { Maqueta.crear(modeloEl, sala); }
        catch (error) { console.warn('[Maqueta] No se pudo armar la maqueta:', error); }
        /* objetos de época en los empties "Punto_objeto" (si la sala tiene "objetos" en data.js) */
        try { Maqueta.objetos(modeloEl, sala); }
        catch (error) { console.warn('[Objetos] No se pudieron colocar los objetos:', error); }
        /* el jardín del valle en los empties "vegetacion…" y el pirul en el empty "arbol" (si el modelo los trae) */
        try { Maqueta.jardin(modeloEl); }
        catch (error) { console.warn('[Jardín] No se pudo plantar el jardín:', error); }
        /* la vitrina con la carta de bienvenida (y la de despedida), si la sala tiene introducción y cierre en data.js */
        try { Cartas.crear(modeloEl, sala); }
        catch (error) { console.warn('[Cartas] No se pudo armar la vitrina de las cartas:', error); }
        /* los "sombreadores" (programas de la tarjeta de video) de todo lo que ya está en la sala se preparan
           una sola vez al entrar, y no la primera vez que cada cosa aparece frente a ti (eso era un tirón) */
        setTimeout(function () {
          try { var r = escena.renderer, c = escena.camera; if (r && c && r.compile) r.compile(escena.object3D, c); } catch (e) {}
        }, 900);
      };
      if (modeloEl.getObject3D('mesh')) procesar();
      else modeloEl.addEventListener('model-loaded', procesar, { once: true });
    };
    if (escena.hasLoaded) arrancar(); else escena.addEventListener('loaded', arrancar, { once: true });
  });
});
