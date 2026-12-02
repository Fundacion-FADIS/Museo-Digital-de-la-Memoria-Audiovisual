/* progreso/progreso-y-favoritas.js
   PROGRESO: obras vistas en la sala (se guarda en el navegador)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 9837–9940).
   Comparte con otros archivos: Progreso, Favoritas.
   Usa de otros archivos: idObra, migrarClaves, ESTA_TACTIL, Museo, ICONOS_AVISO, Notif.
   Se leen siempre al día desde S3D: A11Y, Guia, Barra, Dinamica, Voz, Escena.
*/
SalaPartes.parte('progreso/progreso-y-favoritas', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var idObra = S3D.idObra, migrarClaves = S3D.migrarClaves;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, ICONOS_AVISO = S3D.ICONOS_AVISO, Notif = S3D.Notif;

  /* ======================================================================
     PROGRESO: obras vistas en la sala (se guarda en el navegador)
     ====================================================================== */
  var Progreso = (function () {
    var vistas = {}, clave = '', total = 0, version = 0, extras = {}, base = 0, validosIds = [];
    function idDe(item) { return idObra(item); }
    function guardar() { try { localStorage.setItem(clave, JSON.stringify(Object.keys(vistas))); } catch (e) {} }
    function pintar(pulso) {
      /* la portada (index) lee cuántas obras tiene la sala para mostrar el avance de quien ya la visitó */
      if (clave && total) { try { localStorage.setItem(clave.replace('focine-vistas-', 'focine-total-'), String(total)); } catch (e) {} }
      var hud = document.querySelector('.mm-hud');
      if (!hud) return;
      var n = Object.keys(vistas).length;
      var b = hud.querySelector('.mm-vistas-n'), barra = hud.querySelector('.mm-hud__barra i'), caja = hud.querySelector('.mm-hud__avance');
      if (b) b.textContent = (total ? Math.floor(n / total * 100) : 0) + ' %';
      if (barra) barra.style.transform = 'scaleX(' + (total ? n / total : 0) + ')';
      hud.classList.toggle('is-completa', total > 0 && n >= total);
      if (pulso && caja) { caja.classList.remove('is-pulso'); void caja.offsetWidth; caja.classList.add('is-pulso'); }
    }
    function pintarTodo(pulso) { pintar(pulso); if (typeof S3D.Barra !== 'undefined') S3D.Barra.pintar(); }
    return {
      iniciar: function (sala, items) {
        clave = 'focine-vistas-sala-' + sala.id;
        var validos = {};
        (items || []).forEach(function (it) { validos[idDe(it)] = true; });
        validosIds = Object.keys(validos);
        base = validosIds.length; total = base + Object.keys(extras).length;
        var guardadas = [];
        try { guardadas = JSON.parse(localStorage.getItem(clave)) || []; vistas = migrarClaves(guardadas, items); } catch (e) { vistas = {}; }
        Object.keys(extras).forEach(function (k) { if (guardadas.indexOf(k) >= 0) vistas[k] = true; });
        version++;
        pintarTodo(false);
      },
      /* piezas que no son cuadros pero cuentan (las maquetas): se suman al total */
      agregar: function (items) {
        var guardadas = [];
        try { guardadas = JSON.parse(localStorage.getItem(clave)) || []; } catch (e) {}
        (items || []).forEach(function (it) { var k = idDe(it); if (!k || extras[k]) return; extras[k] = true; if (clave && guardadas.indexOf(k) >= 0) vistas[k] = true; });
        if (clave) { total = base + Object.keys(extras).length; version++; pintarTodo(false); }
      },
      version: function () { return version; },
      cuantas: function () { return Object.keys(vistas).length; },
      total: function () { return total; },
      reiniciar: function () { vistas = {}; version++; guardar(); pintarTodo(false); },
      /* DEPURACIÓN (Mar con ?debug=1): todas las obras y maquetas de la sala como vistas, de un jalón y sin
         lanzar el aviso de cada obra; al final, la felicitación de «sala completa» como si la hubieras recorrido */
      completarTodo: function () {
        if (!clave) return false;
        validosIds.concat(Object.keys(extras)).forEach(function (k) { if (k) vistas[k] = true; });
        version++; guardar(); pintarTodo(true);
        Progreso.felicitar();
        return true;
      },
      visto: function (item) { return !!vistas[idDe(item)]; },
      marcar: function (item) {
        if (item && item.esPieza) return;               /* las piezas de las repisas no cuentan como obras vistas */
        var k = idDe(item);
        if (!k || vistas[k]) return;
        vistas[k] = true;
        version++;
        guardar();
        pintarTodo(true);
        if (typeof S3D.Dinamica !== 'undefined') S3D.Dinamica.vista(item);
        if (typeof S3D.Escena !== 'undefined') S3D.Escena.vista(item);
        if (total && Object.keys(vistas).length === total) Progreso.felicitar();
        else if (typeof S3D.Guia !== 'undefined') S3D.Guia.alVer(item);
      },
      felicitar: function () {
        var el = document.createElement('div');
        el.className = 'mm-logro';
        if (typeof S3D.Dinamica !== 'undefined') S3D.Dinamica.completa();
        if (typeof S3D.Escena !== 'undefined') S3D.Escena.completa();
        el.setAttribute('role', 'status');
        el.innerHTML = '<span class="mm-logro__ico" aria-hidden="true"><svg viewBox="0 0 24 24" width="26" height="26">' + ICONOS_AVISO.estrella + '</svg></span>' +
          '<small>¡Sala completa!</small><strong>Conociste toda esta sala</strong>' +
          '<em>Gracias por mantener viva la memoria de nuestra comunidad</em>' +
          '<span class="mm-logro__boleto">Tu boleto quedó completo: ' + (ESTA_TACTIL ? 'ábrelo desde Menú › Mi boleto' : 'pulsa T para verlo') + '</span>';
        var sacar = function () { el.classList.remove('is-visible'); setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 700); };
        Notif.pedir({ id: 'boleto', prio: 7, dur: 6000, caduca: 60000,
          mostrar: function () { document.body.appendChild(el); requestAnimationFrame(function () { el.classList.add('is-visible'); }); },
          ocultar: sacar });
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') setTimeout(function () { if (!S3D.Voz.leyendo()) S3D.Voz.anunciar('¡Sala completa! Conociste toda esta sala. Gracias por mantener viva la memoria de nuestra comunidad.'); }, 600);
      }
    };
  })(); S3D.Progreso = Progreso;

  /* ======================================================================
     FAVORITAS: obras que la persona guarda con el corazón de la ficha.
     Se guardan en su navegador (por sala); no se envía nada a ningún lado.
     ====================================================================== */
  var Favoritas = (function () {
    var favs = null, version = 0;
    function clave() { return 'focine-favs-sala-' + (Museo.sala ? Museo.sala.id : 0); }
    function idDe(item) { return idObra(item); }
    function leer() {
      if (favs) return favs;
      favs = {};
      try { favs = migrarClaves(JSON.parse(localStorage.getItem(clave())) || [], Museo.todos); } catch (e) { favs = {}; }
      return favs;
    }
    return {
      version: function () { return version; },
      es: function (item) { return !!leer()[idDe(item)]; },
      cuantas: function () { return Object.keys(leer()).length; },
      vaciar: function () { favs = {}; version++; try { localStorage.removeItem(clave()); } catch (e) {} },
      alternar: function (item) {
        var k = idDe(item); if (!k) return false;
        leer();
        if (favs[k]) delete favs[k]; else favs[k] = true;
        version++;
        try { localStorage.setItem(clave(), JSON.stringify(Object.keys(favs))); } catch (e) {}
        return !!favs[k];
      }
    };
  })(); S3D.Favoritas = Favoritas;
});