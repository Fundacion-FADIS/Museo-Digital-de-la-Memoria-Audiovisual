/* nucleo/estado-y-utilidades.js
   ESTADO GLOBAL
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 757–1040).
   Comparte con otros archivos: limpiarTexto, urlLigera, datosYouTube, datosDrive, nombreYApellido, esPersonaje, asignarIds, idObra, migrarClaves, normalizarObra, tipoDeObra, esAudio, nombreTipo, esVideo, formatoDuracion, numeroSala, rectRedondo, envolverTexto, esperarFuentes, Museo, VideoYT.
   Se leen siempre al día desde S3D: A11Y.
*/
SalaPartes.parte('nucleo/estado-y-utilidades', function* (S3D) {
  'use strict';
  S3D.limpiarTexto = limpiarTexto; S3D.urlLigera = urlLigera; S3D.datosYouTube = datosYouTube,
      S3D.datosDrive = datosDrive; S3D.nombreYApellido = nombreYApellido; S3D.esPersonaje = esPersonaje,
      S3D.asignarIds = asignarIds; S3D.idObra = idObra; S3D.migrarClaves = migrarClaves,
      S3D.normalizarObra = normalizarObra; S3D.tipoDeObra = tipoDeObra; S3D.esAudio = esAudio,
      S3D.nombreTipo = nombreTipo; S3D.esVideo = esVideo; S3D.formatoDuracion = formatoDuracion,
      S3D.numeroSala = numeroSala; S3D.rectRedondo = rectRedondo; S3D.envolverTexto = envolverTexto,
      S3D.esperarFuentes = esperarFuentes;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */

  /* ======================================================================
     ESTADO GLOBAL
     ====================================================================== */
  var Museo = {
    sala: null,
    todos: [],          // todas las obras de la sala (data.js)
    items: [],          // las que sí se colgaron, en orden de recorrido
    obras: [],          // entidades de cuadros, en el mismo orden que items
    hover: null,        // cuadro bajo la mira
    abierto: false,
    indice: -1,
    ultimoBloqueo: 0,   // momento en que se activó el pointer lock
    ultimoCierre: 0,
    focoPrevio: null
  }; S3D.Museo = Museo;

  /* ======================================================================
     UTILIDADES
     ====================================================================== */
  function limpiarTexto(t) {
    return String(t == null ? '' : t).replace(/\s+/g, ' ').trim();
  }

  // Acepta youtube.com/watch?v=, youtu.be/, /embed/, /shorts/ y /live/
  /* FLUIDEZ: las imágenes que la sala dibuja sola (placas con nombre, placa de créditos) ya no se guardan
     como texto "data:image/png;base64,…" de varios MB, sino como dirección corta "blob:…". Antes, cada
     revisión (~3 veces por segundo) pasaba esos MB por las búsquedas de YouTube/Drive/video: 50–100 ms
     de trabón cada vez (lo encontró la terminal de rendimiento). */
  function urlLigera(cv) {
    try {
      var d = cv.toDataURL('image/png'), b = atob(d.slice(d.indexOf(',') + 1)), n = b.length, u8 = new Uint8Array(n);
      for (var i = 0; i < n; i++) u8[i] = b.charCodeAt(i);
      return URL.createObjectURL(new Blob([u8], { type: 'image/png' }));
    } catch (e) { return cv.toDataURL('image/png'); }
  }
  function esUrlInterna(u) { return typeof u === 'string' && (u.lastIndexOf('data:', 0) === 0 || u.lastIndexOf('blob:', 0) === 0); }
  function datosYouTube(url) {
    if (esUrlInterna(url)) return null;
    var u = String(url || '');
    var m = u.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/|v\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
    if (!m) return null;
    var inicio = 0, t = u.match(/[?&#](?:t|start)=([0-9hms]+)/);
    if (t) {
      var partes = t[1].match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
      if (partes) inicio = (+partes[1] || 0) * 3600 + (+partes[2] || 0) * 60 + (+partes[3] || 0);
    }
    return { id: m[1], vertical: /\/shorts\//.test(u), inicio: inicio };
  }

  /* REPRODUCTOR DE YOUTUBE dentro de la ficha (los videos "ocultos"/no listados también se pueden).
     1. Primero se intenta con youtube-nocookie (no deja cookies de rastreo).
     2. El reproductor avisa si no puede mostrar el video (se escucha su mensaje "onError"):
        entonces se reintenta con el reproductor normal de youtube.com, que acepta más videos.
     3. Si tampoco se puede (el dueño desactivó "Permitir insertar", o el video es privado),
        en lugar del aviso gris de YouTube se muestra uno del museo; en tu computadora
        (127.0.0.1 / localhost) además te dice qué opción cambiar en YouTube Studio. */
  var VideoYT = (function () {
    var actual = null;
    function src(base, yt) {
      var p = 'autoplay=1&rel=0&modestbranding=1&playsinline=1&enablejsapi=1' + (yt.inicio ? '&start=' + yt.inicio : '');
      if (/^https?:$/.test(location.protocol)) p += '&origin=' + encodeURIComponent(location.origin);
      return base + yt.id + '?' + p;
    }
    function escuchar(iframe) {
      /* el reproductor solo manda sus avisos si alguien le dice que está escuchando */
      var n = 0, decir = function () {
        if (!iframe.contentWindow || n++ > 12 || !actual || actual.iframe !== iframe) return;
        try { iframe.contentWindow.postMessage(JSON.stringify({ event: 'listening', id: 'mm-yt', channel: 'widget' }), '*'); } catch (e) {}
        setTimeout(decir, 400);
      };
      iframe.addEventListener('load', function () { n = 0; decir(); });
    }
    function crear(base) {
      var iframe = document.createElement('iframe');
      iframe.src = src(base, actual.yt);
      iframe.title = actual.titulo;
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');   // YouTube lo exige (evita el error 153)
      escuchar(iframe);
      actual.iframe = iframe; actual.base = base;
      return iframe;
    }
    function sinPermiso() {
      var c = actual.caja, local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || location.protocol === 'file:';
      c.innerHTML = '';
      var d = document.createElement('div');
      d.className = 'mm-yt-aviso';
      d.innerHTML = '<svg viewBox="0 0 24 24" width="34" height="34" aria-hidden="true"><rect x="2.5" y="5" width="19" height="14" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M10 9.2v5.6l4.8-2.8z" fill="currentColor"/></svg>' +
        '<b>Este video no se puede reproducir dentro del museo</b>' +
        '<span>Su dueño solo permite verlo en YouTube.</span>' +
        (local ? '<small><strong>Solo lo ves tú (en tu computadora):</strong> en YouTube Studio abre el video › Detalles › «Mostrar más» › marca <em>Permitir insertar</em> y guarda. ' +
          'Un video «Oculto» sí se puede insertar; «Privado» no.</small>' : '') +
        '<a href="https://www.youtube.com/watch?v=' + actual.yt.id + '" target="_blank" rel="noopener">Abrir en YouTube</a>';
      c.appendChild(d);
    }
    window.addEventListener('message', function (e) {
      if (!actual || !actual.iframe || e.source !== actual.iframe.contentWindow) return;
      if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin)) return;
      var d = e.data;
      if (typeof d === 'string') { try { d = JSON.parse(d); } catch (er) { return; } }
      if (!d || d.event !== 'onError') return;
      /* 2, 5: datos raros · 100: no existe o es privado · 101/150: no se permite insertar · 153: falta el origen */
      if (actual.base.indexOf('nocookie') > 0) {
        var c = actual.caja; c.innerHTML = ''; c.appendChild(crear('https://www.youtube.com/embed/'));
      } else sinPermiso();
    });
    return {
      poner: function (caja, yt, titulo) {
        actual = { caja: caja, yt: yt, titulo: titulo, iframe: null, base: '' };
        caja.appendChild(crear('https://www.youtube-nocookie.com/embed/'));
      },
      quitar: function () { actual = null; }
    };
  })(); S3D.VideoYT = VideoYT;

  /* Google Drive: drive.google.com/file/d/ID/view, open?id=ID, uc?id=ID&export=download…
     Un archivo de Drive no se puede reproducir directo en la página (Drive no lo entrega
     como video); se usa el reproductor de Drive, como con YouTube. El archivo debe estar
     compartido como "Cualquier persona con el enlace". */
  function datosDrive(url) {
    if (esUrlInterna(url)) return null;
    var m = String(url || '').match(/(?:drive|docs)\.google\.com\/(?:file\/d\/|open\?(?:[^#]*&)?id=|uc\?(?:[^#]*&)?id=)([A-Za-z0-9_-]{20,})/);
    return m ? { id: m[1] } : null;
  }

  /* "María de la Luz Hernández Ortiz" → "María Hernández"; "Juan Pérez López" → "Juan Pérez".
     Se quitan tratamientos (Don, Sra., Profr.…), apodos entre comillas o paréntesis y lo que va
     tras una coma. Con 4 palabras o más se toma la penúltima como primer apellido; las
     partículas (de, del, la…) se quedan pegadas al apellido que acompañan. */
  function nombreYApellido(nombre) {
    var t = String(nombre || '').replace(/["“”«»][^"“”«»]*["“”«»]|\([^)]*\)/g, ' ').split(',')[0];
    var trat = /^(don|doña|dona|sr|sra|srta|señor|señora|señorita|profr|profra|prof|profe|profesor|profesora|maestro|maestra|mtro|mtra|dr|dra|doctor|doctora|lic|licenciado|licenciada|ing|ingeniero|ingeniera|arq|gral|cap|padre|fray|sor)\.?$/i;
    var part = /^(de|del|la|las|los|y|da|di|van|von|san|santa)$/i;
    var pal = t.split(/\s+/).filter(Boolean);
    while (pal.length > 1 && trat.test(pal[0])) pal.shift();
    var grupos = [], pend = [];
    pal.forEach(function (w) { pend.push(w); if (!part.test(w)) { grupos.push(pend.join(' ')); pend = []; } });
    if (pend.length && grupos.length) grupos[grupos.length - 1] += ' ' + pend.join(' ');
    if (!grupos.length) return '';
    if (grupos.length === 1) return grupos[0];
    return grupos[0] + ' ' + (grupos.length >= 4 ? grupos[grupos.length - 2] : grupos[1]);
  }

  function esPersonaje(item) {
    return !!item && String(item.tipo || '').toLowerCase() === 'personaje';
  }

  // Un personaje puede escribirse con sus propios campos (nombre, vida, rol,
  // semblanza); se copian a los campos comunes para que placa, ficha y lector
  // funcionen igual que con las demás obras.
  /* IDENTIFICADOR DE CADA OBRA
     Cada obra se reconoce por su "punto" de data.js (cuadro1, personaje2, video1…),
     no por su foto: así dos obras que usan la misma imagen o el mismo título
     se cuentan, se marcan como vistas y se guardan como favoritas por separado.
     Si una obra no tiene "punto", se usa su lugar en la lista de la sala. */
  function asignarIds(items) {
    var usados = {};
    items.forEach(function (item, i) {
      var p = item.punto, id;
      if (p != null && String(p).trim() !== '') {
        id = String(p).trim().toLowerCase().replace(/\s+/g, '').replace(/^punto_/, '').replace(/^cuadro_personaje/, 'personaje');
        if (/^\d+$/.test(id)) id = (esPersonaje(item) ? 'personaje' : (item.tipo === 'video' ? 'video' : 'cuadro')) + id;
        id = 'p:' + id;
      } else id = 'n:' + (i + 1);
      if (usados[id]) id += '#' + (i + 1);            // dos obras con el mismo punto: no se mezclan
      usados[id] = true;
      item.__id = id;
    });
    return items;
  }
  function idObra(item) { return item ? (item.__id || String(item.url || item.titulo || '')) : ''; }
  /* Lo guardado con la versión anterior usaba la dirección de la foto. Se conserva
     solo cuando esa foto pertenece a una única obra (si la comparten varias, no se
     puede saber cuál se vio y no se marca ninguna). */
  function migrarClaves(lista, items) {
    var porId = {}, porViejo = {}, salida = {};
    (items || []).forEach(function (it) {
      porId[idObra(it)] = true;
      var v = String(it.url || it.titulo || '');
      (porViejo[v] = porViejo[v] || []).push(it);
    });
    (lista || []).forEach(function (k) {
      if (porId[k]) salida[k] = true;
      else if (porViejo[k] && porViejo[k].length === 1) salida[idObra(porViejo[k][0])] = true;
    });
    return salida;
  }

  function normalizarObra(item) {
    if (esPersonaje(item)) {
      item.titulo = limpiarTexto(item.nombre || item.titulo);
      item.descripcion = item.semblanza || item.descripcion;
      item.anio = item.vida || item.anio;
    }
    return item;
  }

  function tipoDeObra(item) {
    return esPersonaje(item) ? 'personaje' : (esVideo(item) ? 'video' : 'imagen');
  }

  /* Registro sonoro: en la sala ocupa un lugar de foto (cuenta como foto en listas y mapas),
     pero se nombra "Registro sonoro" y su ficha trae el reproductor arriba. */
  function esAudio(item) {
    return !!item && String(item.tipo || '').toLowerCase() === 'audio';
  }
  function nombreTipo(item) {
    var t = tipoDeObra(item);
    if (item && item.tipoNombre) return String(item.tipoNombre);   /* piezas de la sala de bienvenida: «Cartel», «Objeto destacado»… */
    if (item && item.esCreditos) return 'Créditos';
    if (item && item.esPlaca) return 'Placa';
    if (item && item.esPieza) return 'Objeto de época';
    if (item && item.esMaqueta) return 'Maqueta';
    return t === 'personaje' ? 'Personaje' : t === 'video' ? 'Video' : (esAudio(item) ? 'Registro sonoro' : 'Fotografía');
  }

  function esVideo(item) {
    if (!item) return false;
    if (esUrlInterna(item.url)) return String(item.tipo || '').toLowerCase() === 'video';   /* imagen dibujada aquí: nunca es video */
    if (datosYouTube(item.url) || datosDrive(item.url)) return true;
    if (String(item.tipo || '').toLowerCase() === 'video') return true;
    return /\.(mp4|webm|ogv|mov|m4v)(\?|#|$)/i.test(item.url || '');
  }

  function formatoDuracion(seg) {
    if (typeof seg === 'string') return limpiarTexto(seg);   // "3:25" escrito en data.js
    if (!isFinite(seg) || seg <= 0) return '';
    seg = Math.round(seg);
    var h = Math.floor(seg / 3600), m = Math.floor((seg % 3600) / 60), s = seg % 60;
    var mm = h ? String(m).padStart(2, '0') : String(m);
    return (h ? h + ':' : '') + mm + ':' + String(s).padStart(2, '0');
  }

  function numeroSala(id) {
    return String(id).padStart(2, '0');
  }

  function rectRedondo(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function envolverTexto(ctx, texto, anchoMax, maxLineas) {
    var palabras = texto.split(' ');
    var lineas = [];
    var actual = '';
    for (var i = 0; i < palabras.length; i++) {
      var prueba = actual ? actual + ' ' + palabras[i] : palabras[i];
      if (ctx.measureText(prueba).width > anchoMax && actual) {
        lineas.push(actual);
        actual = palabras[i];
        if (lineas.length === maxLineas) break;
      } else {
        actual = prueba;
      }
    }
    if (lineas.length < maxLineas && actual) lineas.push(actual);
    var usadas = lineas.join(' ').split(' ').length;
    if (usadas < palabras.length) {
      var ultima = lineas[lineas.length - 1];
      while (ultima.length && ctx.measureText(ultima + '…').width > anchoMax) ultima = ultima.slice(0, -1);
      lineas[lineas.length - 1] = ultima.trim() + '…';
    }
    return lineas;
  }

  function esperarFuentes() {
    if (!document.fonts || !document.fonts.load) return Promise.resolve();
    var carga = Promise.all(S3D.A11Y.font === 'opendyslexic' ? [
      document.fonts.load('400 30px "OpenDyslexic"'),
      document.fonts.load('700 60px "OpenDyslexic"')
    ] : [
      document.fonts.load('600 60px "Fraunces"'),
      document.fonts.load('500 30px "Inter"')
    ]);
    var limite = new Promise(function (ok) { setTimeout(ok, 1500); });
    return Promise.race([carga, limite]).catch(function () {});
  }
});