/* interfaz/indice-de-obras.js
   ÍNDICE DE OBRAS: lista de todo lo que hay en la sala, con buscador…
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 13473–13699).
   Comparte con otros archivos: Indice.
   Usa de otros archivos: plantilla, limpiarTexto, esPersonaje, tipoDeObra, numeroSala, mostrarAviso, bloqueDe, miniLienzo, irAObra, pausarJugador, ESTA_TACTIL, Museo, Sonido, Recorrido, Conexiones, Visitas, Progreso, Favoritas.
   Se leen siempre al día desde S3D: A11Y, Menu, Dinamica, Voz.
*/
SalaPartes.parte('interfaz/indice-de-obras', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      tipoDeObra = S3D.tipoDeObra, numeroSala = S3D.numeroSala, mostrarAviso = S3D.mostrarAviso,
      bloqueDe = S3D.bloqueDe, miniLienzo = S3D.miniLienzo, irAObra = S3D.irAObra,
      pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido, Recorrido = S3D.Recorrido,
      Conexiones = S3D.Conexiones, Visitas = S3D.Visitas, Progreso = S3D.Progreso, Favoritas = S3D.Favoritas;

  /* ======================================================================
     ÍNDICE DE OBRAS: lista de todo lo que hay en la sala, con buscador,
     filtros (pendientes, favoritas, tipo) y orden por año. Desde aquí se
     puede ir caminando "de un salto" a una obra o abrir su ficha.
     ====================================================================== */
  var Indice = (function () {
    var panel = null, velo = null, lista = null, busca = null, resumen = null, vacio = null, focoPrevio = null;
    var filtro = 'todas', orden = 'sala', abierto = false, inicio = performance.now(), segundos = 0, confirmando = null;
    var NOMBRES = { imagen: 'Fotografía', video: 'Video', personaje: 'Personaje' };
    function norm(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function anioDe(item) { var m = String(item.anio || '').match(/\d{4}/); return m ? parseInt(m[0], 10) : 99999; }

    function crear() {
      velo = document.createElement('div');
      velo.className = 'mm-ind-velo';
      velo.addEventListener('click', cerrar);
      document.body.appendChild(velo);

      panel = document.createElement('aside');
      panel.className = 'mm-ind';
      panel.setAttribute('role', 'dialog');
      panel.setAttribute('aria-label', 'Obras de la sala');
      var tipos = {};
      (Museo.items || []).forEach(function (it) { tipos[tipoDeObra(it)] = true; });
      var chip = function (v, t) { return '<button type="button" class="mm-ind__chip" data-f="' + v + '" aria-pressed="' + (v === 'todas') + '">' + t + '</button>'; };
      panel.innerHTML =
        '<header class="mm-ind__cab"><div><p class="mm-ind__eyebrow">Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '</p><h2>Obras de la sala</h2></div>' +
          '<button type="button" class="mm-ind__cerrar" aria-label="Cerrar la lista de obras"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>' +
        '<div class="mm-ind__avance"><span class="mm-ind__linea" aria-hidden="true"><i></i></span><p class="mm-ind__resumen" aria-live="polite"></p></div>' +
        '<div class="mm-ind__busca"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>' +
          '<input type="search" placeholder="Buscar por título, año o texto…" aria-label="Buscar obras" autocomplete="off" spellcheck="false"></div>' +
        '<div class="mm-ind__filtros" role="group" aria-label="Filtrar obras">' + chip('todas', 'Todas') + chip('pendientes', 'Pendientes') + chip('favoritas', 'Favoritas') +
          (tipos.imagen && (tipos.video || tipos.personaje) ? chip('imagen', 'Fotos') : '') + (tipos.video ? chip('video', 'Videos') : '') + (tipos.personaje ? chip('personaje', 'Personajes') : '') + '</div>' +
        '<div class="mm-ind__orden"><span class="mm-ind__cuantas"></span>' +
          '<label>Ordenar <select aria-label="Ordenar obras"><option value="sala">por sección</option><option value="anio">más antiguas primero</option><option value="reciente">más recientes primero</option><option value="az">por título (A–Z)</option></select></label></div>' +
        '<ul class="mm-ind__lista"></ul><p class="mm-ind__vacio" hidden>No hay obras con ese filtro.</p>' +
        '<footer class="mm-ind__pie">' +
          '<button type="button" class="mm-ind__sig"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg><span>Recorrido guiado</span></button>' +
          '<button type="button" class="mm-ind__reiniciar">Reiniciar avance</button>' +
        '</footer>';
      document.body.appendChild(panel);
      lista = panel.querySelector('.mm-ind__lista'); busca = panel.querySelector('input[type="search"]');
      resumen = panel.querySelector('.mm-ind__resumen'); vacio = panel.querySelector('.mm-ind__vacio');

      /* Dentro del panel se escribe: las teclas no deben mover al visitante ni activar atajos */
      panel.addEventListener('keydown', function (e) {
        if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
        else if (e.key === 'Tab') atrapar(e);
        e.stopPropagation();
      });
      panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
      ['mousedown', 'touchstart', 'wheel'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      panel.querySelector('.mm-ind__cerrar').addEventListener('click', cerrar);
      busca.addEventListener('input', pintar);
      panel.querySelector('.mm-ind__filtros').addEventListener('click', function (e) {
        var b = e.target.closest('[data-f]'); if (!b) return;
        filtro = b.getAttribute('data-f');
        Array.prototype.forEach.call(panel.querySelectorAll('[data-f]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
        pintar();
      });
      panel.querySelector('select').addEventListener('change', function (e) { orden = e.target.value; pintar(); });
      lista.addEventListener('click', function (e) {
        var fila = e.target.closest('li'); if (!fila || !fila.__el) return;
        if (e.target.closest('.mm-ind__fav')) {
          S3D.Dinamica.favorita(Favoritas.alternar(fila.__el.__obra.item));
          if (filtro === 'favoritas') pintar(); else { marcarFila(fila); pintarResumen(); }
          return;
        }
        irAObra(fila.__el, !!e.target.closest('.mm-ind__ficha'));
      });
      panel.querySelector('.mm-ind__sig').addEventListener('click', function () {
        cerrar();
        if (Recorrido.activo()) { Recorrido.salir(); return; }
        Sonido.iniciar();
        setTimeout(function () { Recorrido.continuar(); }, 150);       // empieza en lo que te falta
      });
      var br = panel.querySelector('.mm-ind__reiniciar');
      br.addEventListener('click', function () {
        if (!confirmando) {            /* se pide confirmar con un segundo toque */
          br.textContent = '¿Seguro? Toca otra vez';
          br.classList.add('is-confirmar');
          confirmando = setTimeout(function () { confirmando = null; br.textContent = 'Reiniciar avance'; br.classList.remove('is-confirmar'); }, 4000);
          return;
        }
        clearTimeout(confirmando); confirmando = null;
        br.textContent = 'Reiniciar avance'; br.classList.remove('is-confirmar');
        Progreso.reiniciar();
        pintar();
        mostrarAviso('Listo: tu avance empieza de nuevo. ¡A redescubrir la sala!', 3600, { icono: 'ok' });
      });
    }

    function atrapar(e) {
      var f = panel.querySelectorAll('button:not([disabled]), input, select');
      if (!f.length) return;
      var primero = f[0], ultimo = f[f.length - 1];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    }

    function pintarResumen() {
      var min = Math.max(1, Math.round((segundos + (performance.now() - inicio) / 1000) / 60));
      var f = Favoritas.cuantas(), n = Progreso.cuantas(), t = Progreso.total();
      resumen.textContent = (t ? Math.floor(n / t * 100) : 0) + ' % visto' + (f ? ' · ' + f + (f === 1 ? ' favorita' : ' favoritas') : '') + ' · ' + min + ' min en la sala';
      panel.querySelector('.mm-ind__linea i').style.transform = 'scaleX(' + (t ? n / t : 0) + ')';
    }
    function marcarFila(li) {
      var it = li.__el.__obra.item, v = Progreso.visto(it), f = Favoritas.es(it), sigue = Museo.rumbo === li.__el;
      li.classList.toggle('is-vista', v);
      li.classList.toggle('is-sigue', sigue && !v);
      var bf = li.querySelector('.mm-ind__fav');
      bf.setAttribute('aria-pressed', f ? 'true' : 'false');
      bf.setAttribute('aria-label', (f ? 'Quitar de favoritas: ' : 'Guardar en favoritas: ') + li.__titulo);
      li.querySelector('.mm-ind__estado').textContent = v ? 'Vista' : (sigue ? 'Sigue esta' : '');
      li.querySelector('.mm-ind__ir').setAttribute('aria-label', 'Ir a la obra: ' + li.__titulo + (v ? ' (ya vista)' : ' (pendiente)'));
    }
    var PRIORIDAD = { personaje: 0, video: 1, cuadro: 2 };
    function pintar() {
      var q = norm(busca.value).trim(), filas = [];
      Museo.obras.forEach(function (el, i) {
        if (!el.__obra) return;
        var it = el.__obra.item, tipo = tipoDeObra(it);
        if (filtro === 'pendientes' && Progreso.visto(it)) return;
        if (filtro === 'favoritas' && !Favoritas.es(it)) return;
        if ((filtro === 'imagen' || filtro === 'video' || filtro === 'personaje') && tipo !== filtro) return;
        if (q && norm([it.titulo, it.anio, it.descripcion, it.rol, it.autor, it.lugar].join(' ')).indexOf(q) === -1) return;
        filas.push({ el: el, it: it, tipo: tipo, i: i });
      });
      var porSeccion = orden === 'sala';
      if (porSeccion) filas.sort(function (a, b) {      /* igual que en la sala: personaje → video → fotos */
        var x = a.el.__obra, y = b.el.__obra;
        return bloqueDe(a.el || a) - bloqueDe(b.el || b) || PRIORIDAD[x.tipoPunto] - PRIORIDAD[y.tipoPunto] || (x.seccion || 1) - (y.seccion || 1) || x.ordenPunto - y.ordenPunto;
      });
      else if (orden === 'anio') filas.sort(function (a, b) { return anioDe(a.it) - anioDe(b.it) || a.i - b.i; });
      else if (orden === 'reciente') filas.sort(function (a, b) { return (anioDe(b.it) % 99999) - (anioDe(a.it) % 99999) || a.i - b.i; });
      else if (orden === 'az') filas.sort(function (a, b) { return norm(a.it.titulo).localeCompare(norm(b.it.titulo)); });

      /* Avance y personaje de cada sección (para los encabezados) */
      var secs = {}, grupoDe = {};
      Museo.obras.forEach(function (el) {
        if (el.__obra && esPersonaje(el.__obra.item) && limpiarTexto(el.__obra.item.grupo)) grupoDe[el.__obra.seccion || 1] = limpiarTexto(el.__obra.item.grupo);
      });
      /* las secciones de un mismo grupo (campo "grupo") van bajo un solo encabezado */
      var llaveSec = function (n) { return grupoDe[n] ? 'g:' + grupoDe[n] : n; };
      Museo.obras.forEach(function (el) {
        if (!el.__obra) return;
        var n = llaveSec(el.__obra.seccion || 1), sx = secs[n] || (secs[n] = { total: 0, vistas: 0, nombre: '', nums: [] });
        sx.total++; if (Progreso.visto(el.__obra.item)) sx.vistas++;
        if (sx.nums.indexOf(el.__obra.seccion || 1) < 0) sx.nums.push(el.__obra.seccion || 1);
        if (grupoDe[el.__obra.seccion || 1]) sx.nombre = grupoDe[el.__obra.seccion || 1];
        else if (!sx.nombre && (el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item))) sx.nombre = limpiarTexto(el.__obra.item.titulo);
      });
      var variasSecciones = Object.keys(secs).length > 1;

      lista.textContent = '';
      var frag = document.createDocumentFragment(), secActual = null;
      filas.forEach(function (f) {
        var n = llaveSec(f.el.__obra.seccion || 1);
        if (porSeccion && variasSecciones && n !== secActual) {
          secActual = n;
          var cab = document.createElement('li');
          cab.className = 'mm-ind__sec' + (secs[n].vistas >= secs[n].total ? ' is-completa' : '');
          cab.innerHTML = plantilla('tpl-ind-seccion');
          var nums = secs[n].nums.slice().sort(function (a, b) { return a - b; });
          cab.querySelector('.mm-ind__sec-n').textContent = nums.length > 1 ? 'Secciones ' + nums[0] + (nums[nums.length - 1] - nums[0] === 1 ? ' y ' : '–') + nums[nums.length - 1] : 'Sección ' + nums[0];
          cab.querySelector('.mm-ind__sec-t').textContent = secs[n].nombre;
          cab.querySelector('.mm-ind__sec-a').textContent = secs[n].vistas >= secs[n].total ? 'Completa' : Math.floor(secs[n].vistas / Math.max(1, secs[n].total) * 100) + ' %';
          frag.appendChild(cab);
        }
        var li = document.createElement('li');
        li.className = 'mm-ind__fila es-' + f.tipo;
        li.__el = f.el; li.__titulo = limpiarTexto(f.it.titulo) || 'Sin título';
        li.innerHTML = plantilla('tpl-indice-fila');
        li.querySelector('b').textContent = li.__titulo;
        li.querySelector('.mm-ind__meta').textContent = [limpiarTexto(f.it.anio), NOMBRES[f.tipo]].filter(Boolean).join(' · ');
        li.querySelector('.mm-ind__ficha').setAttribute('aria-label', 'Abrir la ficha de: ' + li.__titulo);
        var mini = miniLienzo(f.el);
        if (mini) li.querySelector('.mm-ind__mini').appendChild(mini);
        marcarFila(li);
        frag.appendChild(li);
      });
      lista.appendChild(frag);
      panel.querySelector('.mm-ind__cuantas').textContent = '';   /* sin cifras de obras */
      vacio.hidden = filas.length > 0;
      vacio.textContent = q ? 'Ninguna obra coincide con «' + busca.value.trim() + '».' : (filtro === 'favoritas' ? 'Aún no guardas favoritas. Abre una ficha y toca el corazón.' : filtro === 'pendientes' ? '¡Ya viste todas las obras!' : 'No hay obras con ese filtro.');
      pintarResumen();
    }

    function abrir() {
      if (abierto || Museo.abierto || Museo.enPortada || !Museo.obras.length) return;
      Conexiones.cerrarTiempo(); Visitas.cerrarRutas();
      if (!panel) crear();
      abierto = true;
      focoPrevio = document.activeElement;
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      pausarJugador(true);
      pintar();
      document.documentElement.classList.add('mm-ind-abierto');
      var b = document.querySelector('.mm-btn-indice'); if (b) b.setAttribute('aria-pressed', 'true');
      Sonido.ui();
      requestAnimationFrame(function () {
        if (!abierto) return;                 /* se cerró antes de alcanzar a mostrarse */
        panel.classList.add('is-visible'); velo.classList.add('is-visible');
        /* el panel tarda un instante en volverse visible; el foco entra justo después */
        setTimeout(function () { if (abierto) (ESTA_TACTIL ? panel.querySelector('.mm-ind__cerrar') : busca).focus({ preventScroll: true }); }, 80);
      });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Lista de obras de la sala. Llevas el ' + (Progreso.total() ? Math.floor(Progreso.cuantas() / Progreso.total() * 100) : 0) + ' por ciento. Escribe para buscar, o recorre la lista con Tabulador. Escape para cerrar.');
    }
    function cerrar() {
      if (!abierto) return;
      abierto = false;
      panel.classList.remove('is-visible'); velo.classList.remove('is-visible');
      if (!S3D.Menu.abierto()) document.documentElement.classList.remove('mm-ind-abierto');
      var b = document.querySelector('.mm-btn-indice'); if (b) b.setAttribute('aria-pressed', 'false');
      if (!Museo.abierto && !Museo.enPortada && !S3D.Menu.abierto()) pausarJugador(false);
      /* el foco no debe quedarse dentro del panel ya oculto (se tragaría las teclas) */
      if (panel.contains(document.activeElement)) document.activeElement.blur();
      if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio) && !panel.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
    }
    /* el tiempo solo cuenta con la pestaña a la vista */
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) segundos += (performance.now() - inicio) / 1000; else inicio = performance.now();
    });
    return { abrir: abrir, cerrar: cerrar, abierto: function () { return abierto; }, alternar: function () { if (abierto) cerrar(); else abrir(); },
      refrescar: function () { if (abierto) pintar(); } };
  })(); S3D.Indice = Indice;
});
