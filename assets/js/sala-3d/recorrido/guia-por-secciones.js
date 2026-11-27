/* recorrido/guia-por-secciones.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 9941–10104).
   Comparte con otros archivos: miniLienzo, elDeItem, posJugador, maquetaDeSeccion, pendienteCercana, MAQUETAS_GUIA, Guia.
   Usa de otros archivos: limpiarTexto, esPersonaje, mostrarAviso, mostrarLogroSeccion, bloqueDe, CONFIG, Museo, Sonido, Recorrido, Progreso.
   Se leen siempre al día desde S3D: A11Y, Huellas, Voz, Cartas.
*/
SalaPartes.parte('recorrido/guia-por-secciones', function* (S3D) {
  'use strict';
  S3D.miniLienzo = miniLienzo; S3D.elDeItem = elDeItem; S3D.posJugador = posJugador,
      S3D.maquetaDeSeccion = maquetaDeSeccion; S3D.pendienteCercana = pendienteCercana;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje, mostrarAviso = S3D.mostrarAviso,
      mostrarLogroSeccion = S3D.mostrarLogroSeccion, bloqueDe = S3D.bloqueDe;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, Museo = S3D.Museo, Sonido = S3D.Sonido, Recorrido = S3D.Recorrido,
      Progreso = S3D.Progreso;

  /* Miniatura pequeña de una obra, tomada de la textura que ya está en la sala
     (no vuelve a descargar ni a decodificar la foto original). */
  function miniLienzo(el) {
    if (el.__mini) return el.__mini;
    var c = el.components && el.components['obra-cuadro'];
    var tex = c && c.partes && c.partes.texturas && c.partes.texturas[0], im = tex && tex.image;
    if (!im || !(im.width > 0)) return null;
    var L = 112, k = Math.max(L / im.width, L / im.height), w = im.width * k, h = im.height * k;
    var cv = document.createElement('canvas'); cv.width = cv.height = L;
    try {
      var x = cv.getContext('2d');
      if (tex.flipY === false) { x.translate(0, L); x.scale(1, -1); }   /* la textura viene volteada */
      x.drawImage(im, (L - w) / 2, (L - h) / 2, w, h);
    } catch (e) { return null; }
    el.__mini = cv;
    return cv;
  }

  function elDeItem(item) {
    for (var i = 0; i < Museo.obras.length; i++) if (Museo.obras[i].__obra && Museo.obras[i].__obra.item === item) return Museo.obras[i];
    return null;
  }
  function posJugador() {
    var j = document.getElementById('player');
    return j ? j.object3D.position : null;
  }
  /* ----------------------------------------------------------------------
     GUÍA POR SECCIONES
     Cada sección es: personaje (retrato + semblanza) → video → sus fotos.
     La flecha lleva primero al PERSONAJE de la sección en curso. Cuando ya
     se leyó su semblanza, lleva a lo que falte de esa misma sección, y al
     completarla pasa al personaje de la sección siguiente.
     Si alguien se salta al personaje y abre otra obra, al cerrar la ficha
     sale una invitación breve que no interrumpe.
     ---------------------------------------------------------------------- */
  /* MAQUETAS COMO PIEZA PRINCIPAL: cada maqueta con "lugar" (el nombre de su sección) se suma al
     recorrido como la pieza principal de esa sección, igual que una semblanza: cuenta en el avance de la
     sala, las huellas y la flecha llevan primero a ella, sale en el recorrido guiado y en las estaciones del
     plano, y "verla" es abrir su vista de cerca. Cada una es un "ancla" ligera (no es un cuadro). */
  var MAQUETAS_GUIA = []; S3D.MAQUETAS_GUIA = MAQUETAS_GUIA;
  function maquetaDeSeccion(n) { for (var i = 0; i < MAQUETAS_GUIA.length; i++) if (MAQUETAS_GUIA[i].__obra.seccion === n) return MAQUETAS_GUIA[i]; return null; }
  /* las recepciones con la introducción de cada sección (obras/vitrina-de-las-cartas.js) */
  function cartasDeSecciones() { try { return S3D.Cartas && S3D.Cartas.guia ? S3D.Cartas.guia() : []; } catch (e) { return []; } }
  function elDeItemOMaqueta(item) { if (item && item.esMaqueta) { for (var i = 0; i < MAQUETAS_GUIA.length; i++) if (MAQUETAS_GUIA[i].__obra.item === item) return MAQUETAS_GUIA[i]; } return elDeItem(item); }

  var Guia = (function () {
    var cache = null, cacheVer = -1, cacheN = -1, cacheS = -1, ultimaInvitacion = -1e9, felicitacion = null, todas = {};
    /* la sección que manda: la que pisas si tiene algo sin ver; si no, la que sigue en el recorrido */
    function seccionGuia() {
      var enCurso = seccionActual();
      var n = null;
      try { n = typeof S3D.Huellas !== 'undefined' && S3D.Huellas.aqui ? S3D.Huellas.aqui() : null; } catch (e) { n = null; }
      var s = n != null ? todas[n] : null;
      return s && s.pendientes.length ? s : enCurso;
    }
    /* la primera obra sin ver de la sección, en el ORDEN DE VISITA (video → fotos y placas, por su lugar en el orden) */
    var PRIO_VISITA = { carta: -2, maqueta: -1, personaje: 0, video: 1, cuadro: 2 };
    function primeraEnOrden(lista) {
      return lista.slice().sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return ((S3D.prioVisita(PRIO_VISITA, x.tipoPunto) != null ? S3D.prioVisita(PRIO_VISITA, x.tipoPunto) : 2) - (S3D.prioVisita(PRIO_VISITA, y.tipoPunto) != null ? S3D.prioVisita(PRIO_VISITA, y.tipoPunto) : 2)) ||
               ((x.ordenPunto || 0) - (y.ordenPunto || 0));
      })[0] || null;
    }
    function esRetrato(el) { return el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item); }
    /* Sección en curso: la primera (en orden) que todavía tiene algo sin ver */
    function seccionActual() {
      var sv = typeof S3D.Huellas !== 'undefined' ? S3D.Huellas.version() : 0;
      var nObrasG = Museo.obras.length + MAQUETAS_GUIA.length * 10000 + cartasDeSecciones().length * 1000000;
      if (cache !== null && cacheVer === Progreso.version() && cacheN === nObrasG && cacheS === sv) return cache || null;
      cacheVer = Progreso.version(); cacheN = nObrasG; cacheS = sv;
      var secs = {}, nums = [];
      todas = secs;
      Museo.obras.forEach(function (el) {
        if (!el.__obra) return;
        var n = el.__obra.seccion || 1, s = secs[n];
        if (!s) { s = secs[n] = { num: n, personaje: null, pendientes: [], total: 0 }; nums.push(n); }
        s.total++;
        if (!s.personaje && esRetrato(el)) s.personaje = el;
        if (!Progreso.visto(el.__obra.item)) s.pendientes.push(el);
      });
      MAQUETAS_GUIA.forEach(function (mq) {                     /* la maqueta, pieza principal de su sección */
        var n = mq.__obra.seccion, s = secs[n];
        if (!s) { s = secs[n] = { num: n, personaje: null, pendientes: [], total: 0 }; nums.push(n); }
        s.total++;
        if (!s.personaje) s.personaje = mq;
        if (!Progreso.visto(mq.__obra.item)) s.pendientes.push(mq);
      });
      cartasDeSecciones().forEach(function (ca) {               /* la introducción de la sección (su recepción): va PRIMERO */
        var n = ca.__obra.seccion, s = secs[n];
        if (!s) { s = secs[n] = { num: n, personaje: null, pendientes: [], total: 0 }; nums.push(n); }
        s.total++;
        s.personaje = ca;
        if (!Progreso.visto(ca.__obra.item)) s.pendientes.push(ca);
      });
      nums.sort(function (a, b) { return a - b; });
      cache = false;
      var salt = function (n) { return typeof S3D.Huellas !== 'undefined' && S3D.Huellas.saltada(n); };
      for (var i = 0; i < nums.length; i++) if (secs[nums[i]].pendientes.length && !salt(nums[i])) { cache = secs[nums[i]]; break; }
      if (!cache) for (i = 0; i < nums.length; i++) if (secs[nums[i]].pendientes.length) { cache = secs[nums[i]]; break; }
      return cache || null;
    }
    function masCercana(lista) {
      var p = posJugador(), mejor = lista[0] || null, d2 = Infinity;
      if (!p) return mejor;
      /* dentro de la sección, el video va antes que las fotos */
      var videos = lista.filter(function (el) { return el.__obra.tipoPunto === 'video'; });
      if (videos.length && !Museo.ordenData) lista = videos;      /* sala en orden de data.js: el video va donde está escrito */
      var dPrev = Infinity;
      lista.forEach(function (el) {
        var o = el.object3D.position, dx = o.x - p.x, dz = o.z - p.z, d = dx * dx + dz * dz;
        if (el === masCercana.ultima) dPrev = d;
        if (d < d2) { d2 = d; mejor = el; }
      });
      /* FLUIDEZ: la obra que sigue no cambia a cada paso (cada cambio recalcula las huellas del piso);
         solo cambia si otra queda claramente más cerca (2.5 m) */
      if (masCercana.ultima && isFinite(dPrev) && Math.sqrt(dPrev) < Math.sqrt(d2) + 2.5) mejor = masCercana.ultima;
      masCercana.ultima = mejor;
      return mejor;
    }
    return {
      /* { el, seccion, esPersonaje, faltan } o null si ya se vio toda la sala */
      objetivo: function () {
        var ca = typeof S3D.Cartas !== 'undefined' && S3D.Cartas.objetivo('antes');      /* primero, la carta de bienvenida */
        if (ca) return ca;
        var s = seccionGuia();
        if (!s) return (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.objetivo('despues')) || null;   /* al final, la de despedida */
        var retratoPendiente = s.personaje && !Progreso.visto(s.personaje.__obra.item);
        /* la que sigue es la PRIMERA sin ver en el orden de visita (antes: la más cercana a ti) */
        return { el: retratoPendiente ? s.personaje : primeraEnOrden(s.pendientes), seccion: s.num, esPersonaje: !!retratoPendiente, faltan: s.pendientes.length,
                 pct: s.total ? Math.floor((s.total - s.pendientes.length) / s.total * 100) : 0 };
      },
      /* ¿Qué invitación corresponde a la obra que se abrió? ('' = ninguna)
         - Obra de OTRA sección (otro personaje o sus fotos) con la sección en curso sin terminar:
           invitación a recorrer a todos los referentes, en orden.
         - Obra de la misma sección sin haber visto antes a su personaje: invitación a conocerlo. */
      /* ¿Qué invitación corresponde a la obra que se abrió? (null = ninguna)
         - Obra de OTRA sección (otro personaje o sus fotos) con la sección en curso sin terminar:
           invitación a recorrer a todos los referentes, en orden.
         - Obra de la misma sección sin haber visto antes a su personaje: invitación a conocerlo. */
      mensaje: function (item) {
        if (Recorrido.activo() || !item) return null;
        var s = seccionGuia(), el = elDeItem(item);
        if (!s || !el) return null;
        var nombre = s.personaje ? limpiarTexto(s.personaje.__obra.item.titulo) : '';
        var tx = textosDeSala();
        if ((el.__obra.seccion || 1) !== s.num) {
          var nomSec = '';
          try { nomSec = typeof S3D.nombreEvento === 'function' ? S3D.nombreEvento(s.num) : ''; } catch (e) {}
          if (/^sin t[ií]tulo$/i.test(nomSec || '')) nomSec = '';
          return { icono: 'estrella', titulo: tx.tituloInvitacion,
            texto: tx.invitacion +
              (nombre && !Progreso.visto(s.personaje.__obra.item) ? ' Te espera ' + nombre + '.' : ' Aún te espera la sección ' + s.num + (nomSec ? ', «' + nomSec + '»' : '') + '.') };
        }
        if (s.personaje && s.personaje.__esCarta && !Progreso.visto(s.personaje.__obra.item)) {
          return { icono: 'lupa', titulo: 'Antes de las obras de esta sección',
            texto: 'Lee primero su introducción, en la recepción de la sección. ¡' + (CONFIG.huellasGuia === false ? 'Sigue la flecha' : 'Sigue las huellas del piso') + '!' };
        }
        if (s.personaje && s.personaje.__esMaqueta && s.personaje.__obra.item !== item && !Progreso.visto(s.personaje.__obra.item)) {
          return { icono: 'lupa', titulo: 'La pieza principal de esta sección',
            texto: 'No te pierdas la maqueta «' + nombre + '»: ahí cobra vida esta historia. ¡' + (CONFIG.huellasGuia === false ? 'Sigue la flecha' : 'Sigue las huellas del piso') + '!' };
        }
        if (s.personaje && s.personaje.__obra.item !== item && !Progreso.visto(s.personaje.__obra.item)) {
          return { icono: 'persona', titulo: tx.tituloPersona,
            texto: tx.persona + ' ' + (nombre || tx.personaSinNombre) + '. ¡' + (CONFIG.huellasGuia === false ? 'Sigue la flecha' : 'Sigue las huellas del piso') + '!' };
        }
        return null;
      },
      /* Al ver una obra: si con ella se completa su sección, se prepara una felicitación */
      alVer: function (item) {
        var el = elDeItemOMaqueta(item);
        if (!el || Recorrido.activo()) return;
        var n = el.__obra.seccion || 1, falta = false;
        Museo.obras.forEach(function (o) { if (o.__obra && (o.__obra.seccion || 1) === n && !Progreso.visto(o.__obra.item)) falta = true; });
        var mqS = maquetaDeSeccion(n); if (mqS && !Progreso.visto(mqS.__obra.item)) falta = true;
        cartasDeSecciones().forEach(function (ca) { if (ca.__obra.seccion === n && !Progreso.visto(ca.__obra.item)) falta = true; });
        if (falta) return;
        var sig = seccionActual(), nombre = sig && sig.personaje && !Progreso.visto(sig.personaje.__obra.item) ? limpiarTexto(sig.personaje.__obra.item.titulo) : '';
        var esMq = sig && sig.personaje && sig.personaje.__esMaqueta;
        felicitacion = { icono: 'ok', bloque: bloqueDe(el), titulo: '¡Sección ' + n + ' completa!',
          texto: nombre ? (esMq ? 'Ahora te espera la maqueta «' + nombre + '». ' + (CONFIG.huellasGuia === false ? 'Sigue la flecha.' : 'Sigue las huellas del piso.') : 'Ahora te espera la historia de ' + nombre + '. ' + (CONFIG.huellasGuia === false ? 'Sigue la flecha.' : 'Sigue las huellas del piso hasta su semblanza.')) : 'Vas muy bien. ' + (CONFIG.huellasGuia === false ? 'Sigue la flecha' : 'Sigue las huellas del piso') + ' para continuar el recorrido.' };
      },
      /* Al cerrar la ficha, el aviso aparece un momento en la sala */
      alCerrarFicha: function (item) {
        var m = felicitacion, ahora = performance.now();
        felicitacion = null;
        if (!m) {
          m = Guia.mensaje(item);
          if (!m || ahora - ultimaInvitacion < 45000) return;   /* como máximo una invitación cada 45 segundos */
          ultimaInvitacion = ahora;
        }
        setTimeout(function () {
          if (Museo.abierto || Museo.enPortada) return;
          if (m.icono === 'ok' && m.bloque != null && CONFIG.selloSeccion !== false) mostrarLogroSeccion(m);   /* aviso + sello en una sola tarjeta */
          else { mostrarAviso(m.texto, 7000, m); if (m.icono === 'ok') Sonido.acercarse(); }
          if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(m.titulo + '. ' + m.texto);
        }, 900);
      }
    };
  })(); S3D.Guia = Guia;
  function pendienteCercana() { var g = Guia.objetivo(); return g ? g.el : null; }

  /* ======================================================================
     TEXTOS DE LAS INVITACIONES, SEGÚN LA SALA
     Antes todas las salas decían «referentes culturales» (solo es cierto en la sala 1).
     Cada sala tiene aquí los suyos; una sala nueva que no esté en la lista usa los
     textos generales (con el nombre de la sala). También se pueden escribir en la sala
     de data.js, y ahí mandan:
        avisos: {
          tituloInvitacion: 'Hay más historias por descubrir',
          invitacion: 'Te invitamos a recorrer …',          ← aviso al abrir una obra de otra sección
          tituloPersona: 'Conoce a …',                       ← aviso para ir al personaje de la sección
          persona: 'Descubre la historia de',                ← va seguido del nombre del personaje
          personaSinNombre: 'esta persona'
        }
     ====================================================================== */
  var TEXTOS_SALA = {
    1: { invitacion: 'Te invitamos a recorrer la maravillosa trayectoria de todos nuestros increíbles referentes culturales.',
         tituloPersona: 'Conoce a nuestro referente cultural', persona: 'Descubre la maravillosa historia y trayectoria de', personaSinNombre: 'nuestro referente cultural' },
    2: { invitacion: 'Te invitamos a recorrer todos los oficios, rituales y celebraciones de esta sala: tradiciones de nuestras comunidades que hoy corren el riesgo de perderse.',
         tituloPersona: 'Conoce a quien mantiene viva esta tradición', persona: 'Descubre la historia de', personaSinNombre: 'quien mantiene viva esta tradición' },
    3: { invitacion: 'Te invitamos a recorrer las historias de todas las mujeres que, con su trabajo y su voz, han dado forma a la vida del Valle.',
         tituloPersona: 'Conoce a una mujer del Valle', persona: 'Descubre la historia y el legado de', personaSinNombre: 'esta mujer del Valle' },
    4: { invitacion: 'Te invitamos a recorrer todas las historias de esta sala: la presencia y los aportes de la comunidad LGBTIQ+ del Valle.',
         tituloPersona: 'Conoce esta historia', persona: 'Descubre la historia y los aportes de', personaSinNombre: 'esta persona' },
    5: { invitacion: 'Te invitamos a recorrer todas las historias de esta sala: la vida, la lucha y los aportes de las personas con discapacidad del Valle.',
         tituloPersona: 'Conoce esta historia', persona: 'Descubre la historia y la trayectoria de', personaSinNombre: 'esta persona' },
    6: { invitacion: 'Te invitamos a recorrer todos los testimonios de esta sala sobre cómo ha cambiado el territorio y la naturaleza del Valle.',
         tituloPersona: 'Conoce este testimonio', persona: 'Descubre el testimonio de', personaSinNombre: 'quien vivió estos cambios' },
    7: { invitacion: 'Te invitamos a recorrer todas las miradas de esta sala: las técnicas, narrativas y producciones audiovisuales de la región.',
         tituloPersona: 'Conoce a quien estuvo detrás de la cámara', persona: 'Descubre la historia y la obra de', personaSinNombre: 'quien estuvo detrás de la cámara' }
  };
  var textosCache = null, textosSala = null;
  function textosDeSala() {
    var sala = Museo.sala || {};
    if (textosCache && textosSala === sala) return textosCache;
    var nomSala = limpiarTexto(sala.nombre || '').replace(/\.$/, '');
    var base = {
      tituloInvitacion: 'Hay más historias por descubrir',
      invitacion: nomSala ? 'Te invitamos a recorrer todas las historias de la sala «' + nomSala + '».' : 'Te invitamos a recorrer todas las historias de esta sala.',
      tituloPersona: 'Conoce esta historia', persona: 'Descubre la historia de', personaSinNombre: 'esta persona'
    };
    var propia = TEXTOS_SALA[parseInt(sala.id, 10)] || {}, deData = (sala.avisos && typeof sala.avisos === 'object') ? sala.avisos : {};
    textosCache = {};
    Object.keys(base).forEach(function (k) {
      var v = limpiarTexto(deData[k] || '') || propia[k] || base[k];
      textosCache[k] = v;
    });
    textosSala = sala;
    return textosCache;
  }
});