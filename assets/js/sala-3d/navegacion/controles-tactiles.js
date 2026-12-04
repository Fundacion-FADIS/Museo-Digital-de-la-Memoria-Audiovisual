/* navegacion/controles-tactiles.js
   CONTROLES TÁCTILES (celular / tableta) — como en los videojuegos
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 6975–7128).
   Comparte con otros archivos: controlesTactiles.
   Usa de otros archivos: plantilla, limpiarTexto, mostrarAviso, intentarAbrir, factorCamara, Museo, Sonido.
*/
SalaPartes.parte('navegacion/controles-tactiles', function* (S3D) {
  'use strict';
  S3D.controlesTactiles = controlesTactiles;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, mostrarAviso = S3D.mostrarAviso,
      intentarAbrir = S3D.intentarAbrir, factorCamara = S3D.factorCamara;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Sonido = S3D.Sonido;

  /* ======================================================================
     CONTROLES TÁCTILES (celular / tableta) — como en los videojuegos
       - Joystick abajo a la izquierda: caminar (suave: empujar poco = despacio; ya no corre).
       - Arrastrar el dedo en la pantalla: mirar alrededor (arriba/abajo también).
       - Botón "Ver obra" abajo a la derecha: se enciende cuando la mira del
         centro apunta a una obra cercana y abre su ficha.
       - Tocar directo una obra cercana sigue funcionando igual.
     Se apaga el giroscopio (el efecto "realidad virtual" al mover el celular).
     Requiere que el componente "caminante" tenga la propiedad joy (index.html).
     ====================================================================== */
  function controlesTactiles(escena, obraEnPantalla, limite) {
    if (document.querySelector('.mt-joy')) return;
    var html = document.documentElement;
    html.classList.add('mm-tactil');

    var camEl = escena.querySelector('[camera]');
    var jugador = document.getElementById('player') || (camEl && camEl.parentNode);
    if (camEl) {
      camEl.setAttribute('look-controls', 'magicWindowTrackingEnabled', false);
      camEl.setAttribute('look-controls', 'touchEnabled', false);
    }
    var caminante = function () { return jugador && jugador.components && jugador.components.caminante; };
    /* (sus estilos están en assets/css/sala-3d.css) */

    // ---- Joystick ----
    var joy = document.createElement('div');
    joy.className = 'mt-joy';
    joy.setAttribute('role', 'application');
    joy.setAttribute('aria-label', 'Joystick: arrastra para caminar; entre más lo empujes, más rápido');
    joy.innerHTML = plantilla('tpl-joystick');
    document.body.appendChild(joy);
    var bola = joy.querySelector('.mt-joy__bola');

    var toqueJoy = null, cx = 0, cy = 0, radio = 1, usoJoy = false;
    function moverJoy(x, y) {
      var dx = x - cx, dy = y - cy, d = Math.sqrt(dx * dx + dy * dy);
      if (d > radio) { dx *= radio / d; dy *= radio / d; d = radio; }
      bola.style.transform = 'translate(' + dx.toFixed(1) + 'px,' + dy.toFixed(1) + 'px)';
      var c = caminante();
      if (c && c.joy) { c.joy.x = dx / radio; c.joy.y = dy / radio; c.joy.m = d / radio; }
      if (d / radio > 0.15) usoJoy = true;
    }
    function soltarJoy() {
      toqueJoy = null;
      joy.classList.remove('is-activo', 'is-corriendo');
      bola.style.transform = '';
      var c = caminante();
      if (c && c.joy) { c.joy.x = 0; c.joy.y = 0; c.joy.m = 0; }
    }
    joy.addEventListener('touchstart', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (toqueJoy !== null) return;
      var t = e.changedTouches[0], r = joy.getBoundingClientRect();
      toqueJoy = t.identifier; cx = r.left + r.width / 2; cy = r.top + r.height / 2; radio = r.width * 0.36;
      joy.classList.add('is-activo');
      try { Sonido.iniciar(); } catch (err) {}
      moverJoy(t.clientX, t.clientY);
    }, { passive: false });
    joy.addEventListener('touchmove', function (e) {
      e.preventDefault(); e.stopPropagation();
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === toqueJoy) moverJoy(e.changedTouches[i].clientX, e.changedTouches[i].clientY);
      }
    }, { passive: false });
    var finJoy = function (e) {
      e.stopPropagation();
      for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === toqueJoy) soltarJoy();
    };
    joy.addEventListener('touchend', finJoy);
    joy.addEventListener('touchcancel', finJoy);
    joy.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    window.addEventListener('blur', soltarJoy);
    document.addEventListener('visibilitychange', function () { if (document.hidden) soltarJoy(); });

    // ---- Mirar arrastrando el dedo (un dedo en el resto de la pantalla) ----
    var canvas = escena.canvas, toqueVista = null, px = 0, py = 0, SENS_BASE = 0.0030;   /* antes 0.0042: giraba demasiado rápido */
    function girar(dx, dy) {
      var lc = camEl && camEl.components['look-controls'];
      if (!lc || !lc.yawObject || !lc.pitchObject) return;
      var SENS = SENS_BASE * factorCamara();      // "Giro de la cámara" del menú de accesibilidad
      lc.yawObject.rotation.y -= dx * SENS;
      var p = lc.pitchObject.rotation.x - dy * SENS, tope = Math.PI / 2 * 0.95;
      lc.pitchObject.rotation.x = Math.max(-tope, Math.min(tope, p));
    }
    if (canvas) {
      canvas.style.touchAction = 'none';
      canvas.addEventListener('touchstart', function (e) {
        if (toqueVista !== null) return;
        var t = e.changedTouches[0];
        toqueVista = t.identifier; px = t.clientX; py = t.clientY;
      }, { passive: true });
      canvas.addEventListener('touchmove', function (e) {
        if (e.cancelable) e.preventDefault();
        if (Museo.abierto || html.classList.contains('mm-guiado')) return;
        for (var i = 0; i < e.changedTouches.length; i++) {
          var t = e.changedTouches[i];
          if (t.identifier !== toqueVista) continue;
          var ddx = Math.max(-60, Math.min(60, t.clientX - px)), ddy = Math.max(-60, Math.min(60, t.clientY - py));   /* sin giros bruscos */
          girar(ddx, ddy * 0.8);
          px = t.clientX; py = t.clientY;
        }
      }, { passive: false });
      var finVista = function (e) {
        for (var i = 0; i < e.changedTouches.length; i++) if (e.changedTouches[i].identifier === toqueVista) toqueVista = null;
      };
      canvas.addEventListener('touchend', finVista, { passive: true });
      canvas.addEventListener('touchcancel', finVista, { passive: true });
    }

    // ---- ¿Cómo quieres recorrer la sala? (una vez por dispositivo) y ayuda si alguien se pierde ----
    var CLAVE_MODO = 'focine-modo-tactil';
    /* «Sí, llévame» de Mar = el MISMO recorrido guiado que se elige en la pantalla de inicio
       («Exploración libre» o «Recorrido guiado»): barra con Anterior, Ver ficha, Siguiente, Auto y Salir */
    function recorridoGuiado(desdeInicio) {
      try { if (S3D.Sonido && S3D.Sonido.iniciar) S3D.Sonido.iniciar(); } catch (e) {}
      try { if (S3D.Recorrido) { if (desdeInicio) S3D.Recorrido.iniciar(0); else S3D.Recorrido.continuar(); } } catch (e) {}
    }
    function enGuiado() { try { return !!(S3D.Recorrido && S3D.Recorrido.activo()); } catch (e) { return html.classList.contains('mm-guiado'); } }
    function etapaEdad() { try { return localStorage.getItem('focine-etapa') || ''; } catch (e) { return ''; } }
    var estiloModo = document.createElement('style');
    estiloModo.textContent =
      '.mar-burbuja{position:fixed;right:12px;bottom:calc(env(safe-area-inset-bottom) + 150px);z-index:2147482000;display:flex;gap:10px;align-items:flex-start;width:min(330px,calc(100vw - 24px));padding:12px 12px 12px 12px;border-radius:18px 18px 6px 18px;background:var(--mm-panel-fuerte,#241a12);color:var(--mm-hueso,#f4ead0);border:1px solid var(--mm-linea-fuerte,rgba(240,197,106,.4));box-shadow:0 18px 40px rgba(0,0,0,.5);font:500 .9rem/1.4 var(--mm-sans,system-ui,sans-serif);animation:mt-modo-in .35s ease-out both}' +
      '@keyframes mt-modo-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}' +
      '.mar-burbuja__ico{flex:none;width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(240,197,106,.16);font-size:18px}' +
      '.mar-burbuja__c{flex:1;min-width:0}.mar-burbuja__c b{display:block;font-size:.78rem;letter-spacing:.06em;text-transform:uppercase;color:var(--mm-ocre,#f0c56a)}' +
      '.mar-burbuja__c p{margin:2px 0 8px}.mar-burbuja__b{display:flex;flex-wrap:wrap;gap:6px}' +
      '.mar-burbuja__b button{min-height:40px;padding:8px 12px;border-radius:10px;border:1px solid var(--mm-linea-fuerte,rgba(240,197,106,.4));background:transparent;color:inherit;font:600 .85rem var(--mm-sans,sans-serif)}' +
      '.mar-burbuja__b button.es-pri{background:var(--mm-ocre,#f0c56a);color:#2a1d10;border-color:transparent}' +
      '.mar-burbuja__x{flex:none;width:30px;height:30px;border:0;background:transparent;color:inherit;opacity:.65;font-size:14px}' +
      '@media (prefers-reduced-motion:reduce){.mar-burbuja{animation:none}}';
    document.head.appendChild(estiloModo);
    /* MAR LO PREGUNTA (no una ventana): una burbuja junto a su mariposa, sin abrir su panel.
       La entrada de la sala ya ofrece «Explorar libremente»; aquí Mar solo ofrece la forma fácil. */
    function burbujaMar(texto, botones, dura) {
      var vieja = document.querySelector('.mar-burbuja'); if (vieja) vieja.remove();
      var b = document.createElement('div'); b.className = 'mar-burbuja'; b.setAttribute('role', 'status');
      b.innerHTML = '<span class="mar-burbuja__ico" aria-hidden="true">🦋</span><div class="mar-burbuja__c"><b>Mar</b><p>' + texto + '</p><div class="mar-burbuja__b"></div></div>' +
        '<button type="button" class="mar-burbuja__x" aria-label="Cerrar">✕</button>';
      var caja = b.querySelector('.mar-burbuja__b');
      botones.forEach(function (x) {
        var bt = document.createElement('button'); bt.type = 'button'; bt.textContent = x[0]; if (x[2]) bt.className = 'es-pri';
        bt.addEventListener('click', function () { b.remove(); x[1](); }); caja.appendChild(bt);
      });
      b.querySelector('.mar-burbuja__x').addEventListener('click', function () { b.remove(); });
      ['touchstart', 'touchmove', 'touchend', 'mousedown'].forEach(function (n) { b.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      /* junto a la mariposa de Mar, si está a la vista */
      var orb = document.querySelector('.mona-orb.is-visible'), r = orb && orb.getBoundingClientRect();
      if (r && r.width) { b.style.right = Math.max(10, innerWidth - r.right) + 'px'; b.style.bottom = (innerHeight - r.top + 10) + 'px'; }
      document.body.appendChild(b);
      /* dic. 2026: sale del círculo de Mar como un pensamiento (burbujitas), si mar-plus.js ya cargó */
      if (r && r.width && window.MarNube) { b.classList.add('mar-nube'); try { window.MarNube.colocar(b); } catch (e) {} }
      if (dura) setTimeout(function () { if (b.parentNode) b.remove(); }, dura);
      return b;
    }
    function preguntarModo() {
      if (enGuiado() || html.classList.contains('mm-guiado') || html.classList.contains('a11y-pasos')) { try { localStorage.setItem(CLAVE_MODO, 'ya'); } catch (e) {} return; }
      var facil = etapaEdad() === 'nino' || etapaEdad() === 'mayor';
      burbujaMar((facil ? 'Para que no te pierdas, ' : 'Si caminar con el círculo se te complica, ') + 'te llevo en el <strong>recorrido guiado</strong>: voy de obra en obra y tú solo tocas «Siguiente». ¿Te llevo?', [
        ['Sí, llévame', function () { try { localStorage.setItem(CLAVE_MODO, 'guiado'); } catch (e) {} recorridoGuiado(true); }, true],
        ['Prefiero caminar', function () { try { localStorage.setItem(CLAVE_MODO, 'caminar'); } catch (e) {} mostrarAviso('Empuja poco el círculo para caminar despacio', 3200, { icono: 'mira' }); }]
      ], 20000);
      try { localStorage.setItem(CLAVE_MODO, 'preguntado'); } catch (e) {}
    }
    var yaPreguntado = false; try { yaPreguntado = !!localStorage.getItem(CLAVE_MODO); } catch (e) {}
    /* si se pierde: mucho joystick, ninguna obra vista y no está en «obra en obra» → se le ofrece ayuda, una vez por visita */
    var tJoy = 0, ofrecido = false;
    setInterval(function () {
      if (ofrecido || Museo.abierto || Museo.enPortada || html.classList.contains('a11y-pasos') || enGuiado()) return;
      if (toqueJoy !== null) tJoy++;
      var vistas = 0; try { vistas = S3D.Progreso.cuantas(); } catch (e) {}
      if (tJoy >= 40 && vistas === 0) {
        ofrecido = true;
        burbujaMar('¿Te ayudo? Te llevo en el <strong>recorrido guiado</strong>, de obra en obra y sin caminar.', [
          ['Sí, llévame', function () { recorridoGuiado(false); try { localStorage.setItem(CLAVE_MODO, 'guiado'); } catch (er) {} }, true],
          ['No, gracias', function () {}]
        ], 15000);
      }
    }, 500);

    // ---- Mira central + botón "Ver obra" ----
    var mira = document.createElement('div');
    mira.className = 'mt-mira';
    mira.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mira);

    var ver = document.createElement('button');
    ver.type = 'button';
    ver.className = 'mt-ver';
    ver.setAttribute('aria-label', 'Ver la obra que está en la mira');
    ver.innerHTML = plantilla('tpl-boton-ver');
    document.body.appendChild(ver);
    var nombre = ver.querySelector('small');

    var enMira = null, lejos = false;
    ver.addEventListener('touchstart', function (e) { e.stopPropagation(); }, { passive: true });
    ver.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (enMira) { soltarJoy(); intentarAbrir(enMira, 'toque'); }
      else if (lejos) mostrarAviso('Acércate un poco más para descubrir esta obra', 2800, { icono: 'pasos' });
      else mostrarAviso('Apunta el círculo del centro hacia una obra', 2800, { icono: 'mira' });
    });

    // Revisa ~7 veces por segundo qué obra hay al centro
    setInterval(function () {
      html.classList.toggle('mt-oculto', !!Museo.abierto || !!Museo.enPortada);
      if (!yaPreguntado && !Museo.abierto && !Museo.enPortada && escena.hasLoaded && !document.querySelector('.fb.is-visible, .mona.is-visible')) { yaPreguntado = true; setTimeout(preguntarModo, 4000); }
      if (Museo.abierto || document.hidden || !escena.camera) return;
      var o = obraEnPantalla(0, 0);
      var el = o && o.distancia <= limite ? o.el : null;
      lejos = !!(o && o.distancia > limite);
      if (el === enMira) return;
      enMira = el;
      ver.classList.toggle('is-listo', !!el);
      mira.classList.toggle('is-listo', !!el);
      if (el) {
        var item = el.__obra.item;
        nombre.textContent = limpiarTexto(item.titulo || item.nombre) || '';
        nombre.hidden = !nombre.textContent;
        ver.setAttribute('aria-label', 'Ver ficha: ' + (nombre.textContent || 'obra'));
      } else {
        nombre.hidden = true;
        ver.setAttribute('aria-label', 'Ver la obra que está en la mira');
      }
    }, 140);
  }
});
