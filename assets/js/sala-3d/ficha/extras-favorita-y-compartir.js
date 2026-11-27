/* ficha/extras-favorita-y-compartir.js
   EXTRAS: corazón y "Compartir" en la ficha, enlace directo a una obra
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 14177–14379).
   Comparte con otros archivos: miniaturaDe, inventarioDe, tinteDe, Extras.
   Usa de otros archivos: plantilla, datosMuseo, actividad, limpiarTexto, datosYouTube, datosDrive, esPersonaje, esVideo, numeroSala, pintarAviso, mostrarAviso, elDeItem, posJugador, irAObra, ESTA_TACTIL, Museo, Favoritas, Guia.
   Se leen siempre al día desde S3D: A11Y, DOM, Dinamica, Voz.
*/
SalaPartes.parte('ficha/extras-favorita-y-compartir', function* (S3D) {
  'use strict';
  S3D.miniaturaDe = miniaturaDe; S3D.inventarioDe = inventarioDe; S3D.tinteDe = tinteDe;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, actividad = S3D.actividad,
      limpiarTexto = S3D.limpiarTexto, datosYouTube = S3D.datosYouTube, datosDrive = S3D.datosDrive,
      esPersonaje = S3D.esPersonaje, esVideo = S3D.esVideo, numeroSala = S3D.numeroSala,
      pintarAviso = S3D.pintarAviso, mostrarAviso = S3D.mostrarAviso, elDeItem = S3D.elDeItem,
      posJugador = S3D.posJugador, irAObra = S3D.irAObra;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Favoritas = S3D.Favoritas, Guia = S3D.Guia;

  /* ======================================================================
     EXTRAS: corazón y "Compartir" en la ficha, enlace directo a una obra
     (…sala-3d.html?sala=1&obra=4) y "Continuar donde te quedaste".
     ====================================================================== */
  var Extras = (function () {
    var bFav = null, bComp = null, itemActual = null, obraPedida = null, guardada = null;
    function clavePos() { return 'focine-pos-sala-' + (Museo.sala ? Museo.sala.id : 0); }

    function enlaceDe(item) {
      var n = Museo.todos.indexOf(item) + 1;
      return window.location.href.split('#')[0].split('?')[0] + '?sala=' + (Museo.sala ? Museo.sala.id : 1) + (n > 0 ? '&obra=' + n : '');
    }
    function copiar(texto) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(texto).catch(function () { return copiarClasico(texto); });
      }
      return copiarClasico(texto);
    }
    function copiarClasico(texto) {
      return new Promise(function (ok, mal) {
        try {
          var t = document.createElement('textarea'); t.value = texto; t.setAttribute('readonly', '');
          t.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
          document.body.appendChild(t); t.select();
          var bien = document.execCommand('copy'); document.body.removeChild(t);
          if (bien) ok(); else mal();
        } catch (e) { mal(e); }
      });
    }
    function pintarFav() {
      if (!bFav || !itemActual) return;
      var f = Favoritas.es(itemActual);
      bFav.setAttribute('aria-pressed', f ? 'true' : 'false');
      bFav.setAttribute('aria-label', f ? 'Quitar de mis favoritas' : 'Guardar en mis favoritas');
      bFav.querySelector('span').textContent = f ? 'Guardada' : 'Guardar';
    }
    function prepararFicha() {
      if (bFav || !S3D.DOM) return;
      var caja = document.createElement('div');
      caja.className = 'mm-ficha-acc';
      caja.innerHTML =
        plantilla('tpl-ficha-acciones');
      var etq = S3D.DOM.overlay.querySelector('.mm-etiquetas');
      if (!etq) return;
      etq.appendChild(caja);
      bFav = caja.querySelector('.mm-ficha-fav'); bComp = caja.querySelector('.mm-ficha-comp');
      bFav.addEventListener('click', function () {
        if (!itemActual) return;
        var f = Favoritas.alternar(itemActual);
        pintarFav();
        bFav.classList.remove('is-latido'); void bFav.offsetWidth; if (f) bFav.classList.add('is-latido');
        if (f) avisoEnFicha({ icono: 'corazon', titulo: 'Guardada en tus favoritas', texto: 'La encontrarás en la lista de obras, en el filtro «Favoritas».' });
        S3D.Dinamica.favorita(f);
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(f ? 'Guardada en tus favoritas.' : 'Quitada de tus favoritas.');
      });
      bComp.addEventListener('click', function () {
        if (!itemActual) return;
        var url = enlaceDe(itemActual), titulo = limpiarTexto(itemActual.titulo) || 'Obra', etq2 = bComp.querySelector('span');
        var hecho = function (t) { etq2.textContent = t; setTimeout(function () { etq2.textContent = 'Compartir'; }, 2200);
          if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(t); };
        var aCopiar = function () { copiar(url).then(function () { hecho('Enlace copiado'); }, function () { hecho('No se pudo copiar'); }); };
        /* En teléfono se abre el menú de compartir del propio aparato (WhatsApp, mensajes…) */
        if (ESTA_TACTIL && navigator.share) {
          navigator.share({ title: titulo, text: titulo + ' — ' + (limpiarTexto(datosMuseo().institucion) || 'Museo virtual'), url: url })
            .catch(function (e) { if (!e || e.name !== 'AbortError') aCopiar(); });
        } else aCopiar();
      });
    }

    /* Invitación dentro de la ficha: una cinta sobre la foto que se va sola */
    var cinta = null, timerCinta = null;
    function avisoEnFicha(texto) {
      if (!S3D.DOM) return;
      if (!cinta) {
        var media = S3D.DOM.overlay.querySelector('.mm-media');
        if (!media) return;
        cinta = document.createElement('div');
        cinta.className = 'mm-ficha-aviso mm-aviso-tarjeta';
        cinta.setAttribute('role', 'status');
        media.appendChild(cinta);
      }
      clearTimeout(timerCinta);
      if (!texto) { cinta.classList.remove('is-visible'); return; }
      pintarAviso(cinta, texto.texto || texto, typeof texto === 'object' ? texto : null, 8000);
      cinta.classList.remove('is-visible'); void cinta.offsetWidth;
      cinta.classList.add('is-visible');
      timerCinta = setTimeout(function () { cinta.classList.remove('is-visible'); }, 8000);
    }

    /* Posición: se guarda cada pocos segundos para poder continuar otro día */
    function guardarPos() {
      if (Museo.enPortada || document.hidden || !Museo.obras.length) return;
      var p = posJugador(), esc = Museo.escena, cam = esc && esc.camera && esc.camera.el, lc = cam && cam.components['look-controls'];
      if (!p || !lc || !lc.yawObject) return;
      try {
        localStorage.setItem(clavePos(), JSON.stringify({ x: +p.x.toFixed(2), z: +p.z.toFixed(2), y: +lc.yawObject.rotation.y.toFixed(3), p: +lc.pitchObject.rotation.x.toFixed(3), t: Date.now() }));
      } catch (e) {}
    }
    setInterval(guardarPos, 4000);
    window.addEventListener('pagehide', guardarPos);

    return {
      alMostrar: function (item) {
        itemActual = item;
        prepararFicha();
        pintarFav();
        avisoEnFicha(Guia.mensaje(item));
        if (bComp) bComp.hidden = Museo.todos.indexOf(item) < 0;
      },
      /* Portada: botones extra según el caso */
      portada: function (p) {
        var acciones = p.querySelector('.mm-portada__acciones');
        if (!acciones) return;
        var extra = document.createElement('div');
        extra.className = 'mm-portada__extras';
        var n = parseInt((window.location.search.match(/[?&]obra=(\d+)/) || [])[1], 10);
        if (n > 0 && Museo.todos[n - 1]) {
          obraPedida = Museo.todos[n - 1];
          var b = document.createElement('button');
          b.type = 'button'; b.className = 'mm-portada__pill is-obra'; b.setAttribute('data-accion', 'obra');
          b.innerHTML = plantilla('tpl-portada-ir-obra');
          b.querySelector('span').textContent = 'Ir a la obra: ' + (limpiarTexto(obraPedida.titulo) || 'compartida');
          extra.appendChild(b);
        }
        try { guardada = JSON.parse(localStorage.getItem(clavePos())); } catch (e) { guardada = null; }
        if (guardada && typeof guardada.x === 'number' && Date.now() - (guardada.t || 0) < 14 * 86400000) {
          var c = document.createElement('button');
          c.type = 'button'; c.className = 'mm-portada__pill'; c.setAttribute('data-accion', 'continuar');
          c.innerHTML = plantilla('tpl-continuar');
          extra.appendChild(c);
        } else guardada = null;
        if (extra.children.length) acciones.appendChild(extra);
        /* Si la sala se recargó por cambiar de modo, sigue sola donde estaba el visitante */
        var seguir = false;
        try { seguir = sessionStorage.getItem('focine-continuar') === '1'; sessionStorage.removeItem('focine-continuar'); } catch (e) {}
        if (seguir && guardada) {
          var pill = extra.querySelector('[data-accion="continuar"]'), n2 = 0;
          var esperar = setInterval(function () {
            if (!p.parentNode || ++n2 > 240) { clearInterval(esperar); return; }
            if (p.classList.contains('is-visible')) { clearInterval(esperar); if (pill) pill.click(); }
          }, 250);
        }
      },
      alElegir: function (accion) {
        if (accion === 'continuar' && guardada) {
          setTimeout(function () {
            var p = posJugador(), esc = Museo.escena || document.querySelector('a-scene'), cam = esc && esc.camera && esc.camera.el, lc = cam && cam.components['look-controls'];
            if (!p) return;
            p.x = guardada.x; p.z = guardada.z;
            if (lc && lc.yawObject) { lc.yawObject.rotation.y = guardada.y || 0; lc.pitchObject.rotation.x = guardada.p || 0; }
            actividad(900);
            mostrarAviso('Continúas justo donde te quedaste.', 4500, { titulo: '¡Qué gusto verte de nuevo!', icono: 'ok' });
          }, 300);
        } else if (accion === 'obra' && obraPedida) {
          var intentos = 0;
          var ir = function () {       /* espera a que la obra ya esté colgada */
            var el = elDeItem(obraPedida);
            if (el) irAObra(el, true);
            else if (++intentos < 40) setTimeout(ir, 250);
            else mostrarAviso('Esa obra ya no está en esta sala, pero hay muchas más por descubrir', 4200);
          };
          setTimeout(ir, 500);
        }
      }
    };
  })(); S3D.Extras = Extras;

  /* Miniatura de una obra (foto, retrato o portada del video) */
  function miniaturaDe(item) {
    if (!item) return '';
    if (esVideo(item) && !esPersonaje(item)) {
      if (item.miniatura) return item.miniatura;
      if (item.__poster) return item.__poster;
      var yt = datosYouTube(item.url), dr = datosDrive(item.url);
      return yt ? 'https://i.ytimg.com/vi/' + yt.id + '/mqdefault.jpg' : dr ? 'https://drive.google.com/thumbnail?id=' + dr.id + '&sz=w480' : '';
    }
    return item.url || '';
  }

  /* Número de inventario: se toma del nombre del archivo (ej. FADIS-FOT-0001) */
  function inventarioDe(item, indice) {
    var m = String((item && item.url) || '').match(/([A-Za-z]{2,}-[A-Za-z]{2,}-\d{2,})/);
    if (item && item.inventario) return limpiarTexto(item.inventario);
    if (m) return m[1].toUpperCase();
    return 'S' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '-' + String((indice || 0) + 1).padStart(3, '0');
  }

  /* Color promedio de la foto para teñir el fondo de la ficha */
  function tinteDe(img, cb) {
    try {
      var c = document.createElement('canvas'); c.width = c.height = 12;
      var x = c.getContext('2d', { willReadFrequently: true });
      x.drawImage(img, 0, 0, 12, 12);
      var d = x.getImageData(0, 0, 12, 12).data, r = 0, g = 0, b = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      r /= n; g /= n; b /= n;
      /* se aviva un poco para que el tinte se note sin ser chillón */
      var m = (r + g + b) / 3, k = 1.45;
      var f = function (v) { return Math.max(0, Math.min(255, Math.round(m + (v - m) * k))); };
      cb('rgb(' + f(r) + ', ' + f(g) + ', ' + f(b) + ')');
    } catch (e) { cb(null); }   /* imagen de otro dominio: se queda el color del sitio */
  }
});
