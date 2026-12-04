/* carga/carga-por-zonas.js
   CARGA POR ZONAS (streaming de fotos) — la sala solo guarda en memoria
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 7963–8371).
   Comparte con otros archivos: liberarTextura, precargarObras, crearCuadros, Zonas.
   Usa de otros archivos: actividad, esPersonaje, esVideo, esperarFuentes, texturaCanvas, crearRecursos, construirCuadro, claveNombre, buscarPuntos, usarVitrinas, seccionesPorVitrina, asignarPuntos, ubicacionesDeRespaldo, cargarMiniaturaVideo, enCola, subirGPU, enTurno, prepararFuente, cargarTextura, programarUnion, mapaBloques, CONFIG, DEPURAR, Museo, Sonido, Vida.
   Se leen siempre al día desde S3D: PALETA, RECURSOS, texEsperaUnica, Huellas, Escena.
*/
SalaPartes.parte('carga/carga-por-zonas', function* (S3D) {
  'use strict';
  S3D.liberarTextura = liberarTextura; S3D.precargarObras = precargarObras; S3D.crearCuadros = crearCuadros;
  /* PRIORIDAD DE VISITA dentro de una sección (personaje → video → cuadros). En una sala "en orden de data.js"
     (Museo.ordenData, la sala 2) el video NO se adelanta: va donde está escrito, después de las fotos. */
  S3D.prioVisita = function (mapa, tipo) {
    var M = S3D.Museo;
    if (M && M.ordenData && tipo === 'video' && mapa && mapa.cuadro != null) return mapa.cuadro;
    return mapa ? mapa[tipo] : undefined;
  };
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, esPersonaje = S3D.esPersonaje, esVideo = S3D.esVideo,
      esperarFuentes = S3D.esperarFuentes, texturaCanvas = S3D.texturaCanvas,
      crearRecursos = S3D.crearRecursos, construirCuadro = S3D.construirCuadro,
      claveNombre = S3D.claveNombre, buscarPuntos = S3D.buscarPuntos, usarVitrinas = S3D.usarVitrinas,
      seccionesPorVitrina = S3D.seccionesPorVitrina, asignarPuntos = S3D.asignarPuntos,
      ubicacionesDeRespaldo = S3D.ubicacionesDeRespaldo, cargarMiniaturaVideo = S3D.cargarMiniaturaVideo,
      enCola = S3D.enCola, subirGPU = S3D.subirGPU, enTurno = S3D.enTurno,
      prepararFuente = S3D.prepararFuente, cargarTextura = S3D.cargarTextura,
      programarUnion = S3D.programarUnion, mapaBloques = S3D.mapaBloques;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, Museo = S3D.Museo, Sonido = S3D.Sonido, Vida = S3D.Vida;

  /* ======================================================================
     CARGA POR ZONAS (streaming de fotos) — la sala solo guarda en memoria
     las fotos de la zona donde estás:
       · Al entrar se arman solo las obras cercanas a ti; las demás quedan
         "dormidas" (su lugar existe, pero sin descargar nada).
       · Al acercarte a menos de "distanciaCargar" la obra se descarga (en un hilo
         aparte), se sube a la tarjeta de video de una en una y aparece.
       · La sección a la que te llevan las huellas se adelanta (la encuentras lista).
       · Si te alejas más de "distanciaSoltar" durante "esperaSoltar" ms, la FOTO
         se suelta: textura fuera de la tarjeta de video y la imagen se cierra
         (el marco se queda, pesa casi nada). Al volver, se recarga sola.
       · Si hay más fotos que "fotosEnMemoria", se sueltan primero las más lejanas.
     Las dos distancias distintas (histéresis) y la espera evitan cargar y soltar
     la misma foto una y otra vez si caminas en el borde de una zona.
     ====================================================================== */
  S3D.texEsperaUnica = null;
  function texturaEspera() {               /* lienzo liso del color del paspartú: lo que ves mientras llega la foto */
    if (S3D.texEsperaUnica) return S3D.texEsperaUnica;
    var cv = document.createElement('canvas'); cv.width = cv.height = 32;
    var c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 0, 32);
    g.addColorStop(0, '#e9dcbc'); g.addColorStop(1, '#d6c49c'); c.fillStyle = g; c.fillRect(0, 0, 32, 32);
    S3D.texEsperaUnica = texturaCanvas(cv);
    return S3D.texEsperaUnica;
  }
  /* Suelta una textura de foto: memoria de video (dispose) y, si nadie más la usa,
     la imagen decodificada (ImageBitmap.close). Así no quedan fugas de memoria. */
  function liberarTextura(tex) {
    if (!tex || tex === S3D.texEsperaUnica || tex.isVideoTexture) return;
    try { tex.dispose(); } catch (e) {}
    var f = tex.userData && tex.userData.fuente;
    if (f) {
      tex.userData.fuente = null;
      f.usos = (f.usos || 1) - 1;
      if (f.usos <= 0 && f.bitmap && f.bitmap.close) { try { f.bitmap.close(); } catch (e) {} f.bitmap = null; }
      if (f.usos <= 0 && f.mini && f.mini.close) { try { f.mini.close(); } catch (e) {} f.mini = null; }
    }
  }
  /* MINIATURA BORROSA: al cargar una foto se guarda una versión de 32 px (unos 4 KB). Cuando la foto se suelta, el
     marco muestra esa miniatura (borrosa, con los colores reales) en vez de un lienzo liso, y al llegar la foto
     real la miniatura se desvanece encima: se ve como si la foto "se enfocara". */
  function crearMini(tex) {
    if (CONFIG.miniaturaBorrosa === false) return null;
    try {
      /* la vía directa ya la trae hecha desde el ayudante (sin dibujar nada en el hilo principal) */
      var f = tex && tex.userData && tex.userData.fuente;
      if (f && f.mini) {
        var mt = new THREE.Texture(f.mini); f.mini = null;
        mt.colorSpace = THREE.SRGBColorSpace; mt.flipY = false; mt.premultiplyAlpha = false;
        mt.minFilter = mt.magFilter = THREE.LinearFilter; mt.generateMipmaps = false; mt.needsUpdate = true;
        return mt;
      }
      var im = tex && tex.image; if (!im) return null;
      var w = im.width || im.naturalWidth, h = im.height || im.naturalHeight; if (!w || !h) return null;
      var k = 32 / Math.max(w, h), cw = Math.max(1, Math.round(w * k)), ch = Math.max(1, Math.round(h * k));
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
      var cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
      cx.drawImage(im, 0, 0, cw, ch);
      var m = new THREE.CanvasTexture(cv);
      m.colorSpace = THREE.SRGBColorSpace; m.flipY = tex.flipY;          /* misma orientación que la foto original */
      m.minFilter = m.magFilter = THREE.LinearFilter; m.generateMipmaps = false; m.needsUpdate = true;
      return m;
    } catch (e) { return null; }
  }
  function enfocar(l, mini) {
    if (!mini || !l || !l.parent || !l.material) return;
    try {
      if (document.documentElement.getAttribute('data-animaciones') === 'nada' ||
          (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
      var m2 = l.material.clone();
      m2.map = mini; m2.transparent = true; m2.depthWrite = false; m2.opacity = 1;
      m2.polygonOffset = true; m2.polygonOffsetFactor = -2; m2.polygonOffsetUnits = -2; m2.needsUpdate = true;
      var ov = new THREE.Mesh(l.geometry, m2);                          /* misma forma que el lienzo (la geometría no se libera aquí) */
      ov.position.copy(l.position); ov.quaternion.copy(l.quaternion); ov.scale.copy(l.scale);
      ov.renderOrder = (l.renderOrder || 0) + 1; ov.raycast = function () {};
      l.parent.add(ov);
      var t0 = performance.now(), DUR = 650;
      (function paso() {
        var k = (performance.now() - t0) / DUR;
        if (k >= 1 || !ov.parent) { if (ov.parent) ov.parent.remove(ov); m2.dispose(); return; }
        m2.opacity = 1 - k * k * (3 - 2 * k);
        actividad(80); requestAnimationFrame(paso);
      })();
    } catch (e) {}
  }
  var Zonas = (function () {
    var lejosDesde = new Map(), t0 = 0, cola = [];
    function activa() { return CONFIG.cargaPorZonas !== false && !Museo.pocasObras; }   /* sala chica: todo visible siempre */
    /* secciones unidas (CONFIG.seccionesJuntas): todas comparten la clave de la menor del grupo,
       así cargan, aparecen y se descargan como UNA sola sección */
    var grupoDe = {};
    (CONFIG.seccionesJuntas || []).forEach(function (gr) {
      if (!gr || !gr.length) return;
      var base = Math.min.apply(null, gr);
      gr.forEach(function (n) { grupoDe[n] = base; });
    });
    ((Museo.sala && Museo.sala.juntas) || []).forEach(function (gr) {
      if (!gr || !gr.length) return;
      var base = Math.min.apply(null, gr);
      gr.forEach(function (n) { grupoDe[n] = base; });
    });
    /* además, los grupos de data.js ("grupo" en los personajes): todas sus secciones son una sola */
    function clave(s) {
      if (grupoDe[s] != null) return grupoDe[s];
      try { var b = mapaBloques().de[s]; if (b != null) return b; } catch (e) {}
      return s;
    }
    function seccionDestino() {
      try { var d = typeof S3D.Huellas !== 'undefined' && S3D.Huellas.destino && S3D.Huellas.destino(); return d && d.__obra ? clave(d.__obra.seccion || 1) : null; } catch (e) { return null; }
    }
    function protegida(c) { return Museo.hover === c.el || c.alAlcance; }
    /* quita la foto (deja el marco) */
    function dormirFoto(c) {
      var p = c.partes, n = p && p.nit; if (!n || n.dormida || n.pidiendo) return;
      var l = p.lienzo; if (!l || !l.material) return;
      var actual = l.material.map;
      if (actual !== n.baja && actual !== n.alta) return;          /* otra cosa usa el lienzo (vista previa de video, etc.) */
      l.material.map = n.mini || texturaEspera();       /* miniatura borrosa de 32 px (o el lienzo liso si no hay) */
      liberarTextura(n.alta); liberarTextura(n.baja);
      n.alta = n.baja = null; n.dormida = true;
      if (p.texturas) p.texturas[0] = null;
      actividad(200);
    }
    /* vuelve a poner la foto ligera en su marco */
    function despertarFoto(c) {
      var p = c.partes, n = p && p.nit; if (!n || !n.dormida || n.pidiendo) return;
      n.pidiendo = true;
      enCola(function () { return cargarTextura(n.url, CONFIG.texturaBaja); }, c.el.object3D.position).then(function (r) {
        return subirGPU([r.tex]).then(function () { return r.tex; });
      }).then(function (tex) {
        n.pidiendo = false;
        var l = c.partes && c.partes.lienzo;
        if (!c.partes || c.partes.nit !== n || !n.dormida || !l || l.material.map !== (n.mini || S3D.texEsperaUnica)) { liberarTextura(tex); return; }
        enfocar(l, n.mini);                              /* la miniatura se funde con la foto real */
        l.material.map = tex; n.baja = tex; n.dormida = false;
        if (c.partes.texturas) c.partes.texturas[0] = tex;
        actividad(400);
      }, function () { n.pidiendo = false; });
    }
    /* ---------------- CARGA POR SECCIÓN ----------------
       Una sección = todas las obras con el mismo "seccion" (personaje, video y sus fotos).
       Estados: viva (marcos visibles + fotos en memoria) o descargada (marcos ocultos, fotos liberadas).
       Se mide la distancia a la obra MÁS CERCANA de cada sección; con eso:
         · la sección de tu obra más cercana (con margen de 2,5 m) es "la tuya": aparece escalonada
         · la que sigue en el recorrido aparece solo al estar a "seccionVecina" m de ella
         · cualquier otra viva se descarga tras "esperaSoltarSeccion" ms (se libera todo) */
    var viva = {}, lejosSec = {}, inicial = null, actual = null, precargada = {};
    function numSec(el) { return el.__obra ? clave(el.__obra.seccion || 1) : 0; }
    /* la imagen de la semblanza (retrato del personaje) NO entra en la carga por secciones: siempre está cargada y visible */
    function esSemblanza(el) { return !!el.__obra && (el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item)); }
    function porOrden(a, b) { return (a.el.__obra.ordenPunto || 0) - (b.el.__obra.ordenPunto || 0); }

    /* sin animaciones (ajuste de accesibilidad o del sistema): todo cambia al instante y las lámparas no hacen cascada */
    function sinAnim() {
      try {
        return document.documentElement.getAttribute('data-animaciones') === 'nada' ||
          (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      } catch (e) { return false; }
    }
    /* LÁMPARAS EN CASCADA: la lámpara de cada cuadro se apaga y vuelve a encenderse justo después de que
       su marco termina de aparecer, en el mismo orden (la primera se enciende primero) */
    function reiniciarLampara(c, retraso) {
      if (!c.partes || sinAnim()) return;
      c.luz = 0; c.luzMeta = 0; c.encT = 0;
      c.retardo = retraso + 250 + Math.random() * 120;
      c.partes.cuerpo && c.aplicar && c.aplicar();
    }

    /* el marco reaparece con su animación escalonada (el primero sale ya, los demás uno tras otro) */
    function mostrarMarco(c, orden) {
      var el = c.el;
      if (el.__saliendo) { el.__saliendo = false; el.removeAttribute('animation__salida'); }   /* volviste mientras se encogía */
      el.__fuera = false;
      el.__retraso = Math.min(orden, 8) * CONFIG.retrasoEntrada;
      if (!el.__armada) return;                       /* aún no se construye: cargarObra lo animará al terminar */
      el.object3D.visible = true;
      el.object3D.scale.setScalar(0.001);
      actividad(900 + el.__retraso);
      /* Montar el componente «animation» y reiniciar la lámpara es caro: si toda la sección lo hace en el
         mismo cuadro, la pantalla se traba. Se reparte en turnos de ~4 ms por cuadro. */
      var retraso = el.__retraso;
      enTurnoMarco(function () {
        if (el.__fuera || el.__saliendo || !el.object3D.visible) return;   /* te fuiste antes de su turno */
        el.removeAttribute('animation__entrada');
        el.setAttribute('animation__entrada', { property: 'scale', from: '0.001 0.001 0.001', to: '1 1 1',
          dur: 700, delay: retraso, easing: 'easeOutBack' });
        reiniciarLampara(c, retraso + 700 * 0.5);
      });
    }
    var colaMarcos = [], corriendoMarcos = false;
    function enTurnoMarco(fn) {
      colaMarcos.push(fn);
      if (!corriendoMarcos) { corriendoMarcos = true; requestAnimationFrame(vaciarMarcos); }
    }
    function vaciarMarcos() {
      var t0 = performance.now();
      do { var f = colaMarcos.shift(); try { f(); } catch (e) {} }
      while (colaMarcos.length && performance.now() - t0 < 4);
      if (colaMarcos.length) requestAnimationFrame(vaciarMarcos); else corriendoMarcos = false;
    }
    /* cierre definitivo: el marco deja de dibujarse y su foto sale de la tarjeta de video y de la RAM */
    function cerrarMarco(c) {
      var el = c.el, n = c.partes && c.partes.nit;
      el.__saliendo = false; el.__fuera = true; el.__retraso = null;
      el.removeAttribute('animation__salida');
      el.object3D.visible = false;
      if (n && !n.dormida) dormirFoto(c);
    }
    /* SALIDA SUAVE: el marco se encoge en unos instantes y recién entonces se oculta y se libera la foto
       (así no se ve el lienzo vacío durante la animación). Si no se ve, se oculta directo. */
    function ocultarMarco(c) {
      var el = c.el, n = c.partes && c.partes.nit;
      if (esSemblanza(el) || el.__saliendo) return;
      if (el.__fuera) { if (n && !n.dormida) dormirFoto(c); return; }   /* reintento si la foto aún estaba llegando */
      var dur = +CONFIG.salidaSuave || 0;
      if (!dur || sinAnim() || !el.__armada || !el.object3D.visible) { cerrarMarco(c); return; }
      el.__saliendo = true;
      el.removeAttribute('animation__entrada');
      el.setAttribute('animation__salida', { property: 'scale', to: '0.001 0.001 0.001', dur: dur, easing: 'easeInQuad' });
      actividad(dur + 100);
      setTimeout(function () { if (el.__saliendo) cerrarMarco(c); }, dur + 60);
    }
    /* dic. 2026: LO ARMADO SE QUEDA. En computadoras con memoria (no celular, no equipo modesto, 8 GB o más) una sección
       ya armada no se vuelve a desarmar: cruzar de una sección a otra ya no arma y desarma marcos y fotos mientras
       caminas (era lo que bajaba de 60 a 30). Las fotos lejanas se quedan en su versión ligera (512 px); la nítida
       sigue yendo y viniendo, pero esa espera a que te detengas. CONFIG.seccionesQuedan = false lo apaga. */
    function seccionesQuedan() {
      if (CONFIG.seccionesQuedan === false) return false;
      if (window.FOCINE_EQUIPO_MODESTO) return false;
      if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return false;
      if (navigator.deviceMemory && navigator.deviceMemory < 8) return false;
      return true;
    }
    /* ARMAR EN REPOSO: mientras estás quieto (viendo una obra), se arma la sección más cercana que falta, una a la vez
       y sin sonido; así, cuando llegas, ya está colgada y no hay nada que subir a la tarjeta de video */
    var quietoDesde = 0, ultimoPrearme = 0;
    function quietoHace(t) {
      var F = S3D.Fluidez, anda = !!(F && F.caminando && F.caminando());
      if (anda || Museo.abierto || Museo.enPortada) { quietoDesde = 0; return 0; }
      if (!quietoDesde) quietoDesde = t;
      return t - quietoDesde;
    }
    function activar(g, callado) {
      viva[g.n] = true; delete lejosSec[g.n];
      g.lista.sort(porOrden);
      var nuevoSitio = false;
      g.lista.forEach(function (c, k) { if (c.el.__fuera || c.el.__saliendo) { mostrarMarco(c, k); nuevoSitio = true; } });
      /* sonido y polvo van al final de la cola, cuando ya se montaron los marcos */
      if (nuevoSitio && !callado) enTurnoMarco(function () {
        if (Museo.obrasArmadas && !Museo.abierto && !sinAnim()) { try { Sonido.seccion(); } catch (e) {} }   /* campanita al entrar */
        if (typeof S3D.Escena !== 'undefined' && S3D.Escena.polvoEntrada) { try { S3D.Escena.polvoEntrada(); } catch (e) {} }   /* más motas en los haces */
      });
    }
    function desactivar(g) { viva[g.n] = false; delete lejosSec[g.n]; }

    return {
      /* ¿esta sección se arma desde el inicio? (la de donde apareces) */
      alInicio: function (seccion, el) {
        return !activa() || inicial === null || !!inicial[clave(seccion)] || (!!el && esSemblanza(el));
      },
      /* antes de crear las obras: decide cuál sección es la de partida (la más cercana a donde apareces) */
      preparar: function (colocadas, inicio) {
        viva = {}; lejosSec = {};
        if (!activa() || !inicio) { inicial = null; return; }
        var min = {}, mejor = null, dMejor = Infinity;
        colocadas.forEach(function (c) {
          var s = clave((c.punto && c.punto.seccion) || 1), p = c.punto.position;
          var dx = p.x - inicio.x, dz = p.z - inicio.z, d = Math.sqrt(dx * dx + dz * dz);
          if (min[s] == null || d < min[s]) min[s] = d;
        });
        inicial = {};
        Object.keys(min).forEach(function (k) { if (min[k] < dMejor) { dMejor = min[k]; mejor = k; } });
        if (mejor != null) { inicial[mejor] = true; actual = parseInt(mejor, 10); }   /* SOLO la sección donde apareces */
        Object.keys(inicial).forEach(function (k) { viva[k] = true; });
      },
      /* ~3 veces por segundo, con las distancias ya medidas por el sistema "obras-visibles" */
      revisar: function (comps, t) {
        if (!activa()) return;
        var porSec = {}, i, c, s, d, g;
        for (i = 0; i < comps.length; i++) {
          c = comps[i]; s = numSec(c.el); if (!s) continue;
          d = c.dist == null ? Infinity : c.dist;
          g = porSec[s] || (porSec[s] = { n: s, min: Infinity, lista: [] });
          g.lista.push(c); if (d < g.min) g.min = d;
        }
        var dest = seccionDestino(), grupos = [], mejor = null, quedan = seccionesQuedan();
        Object.keys(porSec).forEach(function (k) { grupos.push(porSec[k]); });
        if (!grupos.length) return;

        /* 1) ¿en qué sección estás? La de la obra más cercana; la que ya tenías se conserva mientras
           no haya otra claramente más cerca (2,5 m de margen: así no cambia de un lado a otro en la puerta) */
        grupos.forEach(function (g) { if (!mejor || g.min < mejor.min) mejor = g; });
        if (actual != null && porSec[actual] && porSec[actual].min <= mejor.min + 2.5) mejor = porSec[actual];
        if (mejor.n !== actual) {
          actual = mejor.n;
          if (DEPURAR) console.info('[Sala 3D] Ahora estás en la sección', actual);
        }

        /* 2) viven: tu sección y, solo si ya estás en su puerta, la que sigue en el recorrido.
              Las demás se descargan (tras una pequeña espera) */
        /* PRECARGA: la sección que sigue en el recorrido, cuando ya vas hacia ella (a menos del doble de la distancia en
           que aparece): sus fotos se descargan y decodifican en el ayudante, así al entrar solo falta subirlas. */
        grupos.forEach(function (g) {
          if (g.n !== dest || viva[g.n] || g.min > CONFIG.seccionVecina * 2 || precargada[g.n] > t - 30000 || !S3D.precargarFuente) return;
          precargada[g.n] = t;
          g.lista.forEach(function (cc) {
            var el = cc.el, n = cc.partes && cc.partes.nit, it = el.__carga && el.__carga.item;
            var url = el.__dormida && it && it.url && !esVideo(it) ? it.url : n && n.dormida && !n.pidiendo ? n.url : null;
            if (url) enCola(function () { return Promise.resolve(S3D.precargarFuente(url, CONFIG.texturaBaja)).catch(function () {}); }, el.object3D.position);   /* de 3 en 3, como las demás descargas */
          });
        });
        grupos.forEach(function (g) {
          var quiere = g.n === actual || (g.n === dest && g.min < CONFIG.seccionVecina);
          if (quiere) { delete lejosSec[g.n]; if (!viva[g.n]) activar(g); }
          else if (viva[g.n] && quedan) delete lejosSec[g.n];
          else if (viva[g.n]) {
            if (lejosSec[g.n] == null) lejosSec[g.n] = t;
            else if (t - lejosSec[g.n] > CONFIG.esperaSoltarSeccion) desactivar(g);
          }
        });
        /* tope de secciones vivas por si algo se quedó pendiente */
        var vivas = grupos.filter(function (g) { return viva[g.n]; }).sort(function (a, b) { return a.min - b.min; });
        if (!quedan) for (var q = Math.max(1, CONFIG.seccionesMax); q < vivas.length; q++) if (vivas[q].n !== actual) desactivar(vivas[q]);
        /* armar en reposo: quieto 1,5 s, sin marcos pendientes, una sección cada 3 s (la siguiente del recorrido primero) */
        if (quedan && CONFIG.armarEnReposo !== false && !colaMarcos.length && quietoHace(t) > 1500 && t - ultimoPrearme > 3000) {
          var falta = null;
          grupos.forEach(function (g) {
            if (viva[g.n]) return;
            if (!falta || (g.n === dest && falta.n !== dest) || (falta.n !== dest && g.min < falta.min)) falta = g;
          });
          if (falta) { ultimoPrearme = t; activar(falta, true); if (DEPURAR) console.info('[Sala 3D] Sección ' + falta.n + ' armada en reposo'); }
        } else if (quedan) quietoHace(t);

        /* luz de la sección: el halo de las lámparas de tu sección brilla más y el de las demás un poco menos */
        grupos.forEach(function (g) {
          var meta = CONFIG.luzSeccion === false ? 1 : (g.n === actual ? 1.25 : 0.65);
          for (var u = 0; u < g.lista.length; u++) { g.lista[u].realceMeta = meta; g.lista[u].activa = g.n === actual; }
        });

        /* 3) mantener: las vivas completan lo que falte; las descargadas liberan lo que quede (idempotente) */
        grupos.forEach(function (g) {
          for (var k = 0; k < g.lista.length; k++) {
            var cc = g.lista[k], el = cc.el;
            if (viva[g.n] || esSemblanza(el)) {
              if (el.__dormida) cargarObra(el);
              else if (cc.partes && cc.partes.nit && cc.partes.nit.dormida) despertarFoto(cc);
            } else ocultarMarco(cc);
          }
        });
      },
      /* para el medidor de rendimiento (?rendimiento=1) */
      estado: function (comps) {
        var a = 0, b = 0, z = 0, sv = 0;
        (comps || []).forEach(function (c) { if (c.el.__dormida) z++; else if (c.partes && c.partes.nit) { if (c.partes.nit.dormida) b++; else a++; } });
        Object.keys(viva).forEach(function (k) { if (viva[k]) sv++; });
        return { enMemoria: a, sueltas: b, dormidas: z, secciones: sv };
      }
    };
  })(); S3D.Zonas = Zonas;

  // Mientras se descarga el edificio se adelantan las primeras fotos de la sala
  function precargarObras(items) {
    var n = 0;
    (items || []).some(function (it) {
      if (!it || !it.url || esVideo(it)) return false;
      (function (url) { enCola(function () { return prepararFuente(url, CONFIG.texturaBaja).catch(function () {}); }); })(it.url);
      return ++n >= CONFIG.precargar;
    });
  }

  /* Descarga y arma UNA obra (antes esto se hacía con todas al entrar; ahora lo pide la
     carga por zonas cuando te acercas). Prioridad: la más cercana a ti primero. */
  /* OBRAS DE LA PANTALLA DE CARGA: las obras que se arman al entrar (la sección donde apareces y los retratos)
     se cuentan; cuando la última ya está armada y en la tarjeta de video se avisa con "focine-obras".
     La pantalla del tren espera ese aviso, así al abrir la sala esas obras ya están colgadas. Las demás
     secciones NO se cargan aquí: siguen apareciendo al visitarlas. */
  var obrasInicio = { pendientes: 0, abierto: true, avisado: false };
  function enPantallaDeCarga() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
  function obraInicioLista() {
    obrasInicio.pendientes = Math.max(0, obrasInicio.pendientes - 1);
    revisarObrasInicio();
  }
  function revisarObrasInicio() {
    if (obrasInicio.abierto || obrasInicio.avisado || obrasInicio.pendientes > 0) return;
    obrasInicio.avisado = true; window.__focineObrasListas = true;
    if (DEPURAR) console.info('[Sala 3D] Obras de la sección inicial listas');
    try { document.dispatchEvent(new CustomEvent('focine-obras')); } catch (e) {}
  }

  function cargarObra(el, deInicio) {
    var C = el.__carga; if (!C || el.__cargando || el.__armada) return;
    var avisar = deInicio ? (obrasInicio.pendientes++, function () { if (avisar) { avisar = null; obraInicioLista(); } }) : null;
    el.__dormida = false; el.__cargando = true;
    var item = C.item, ub = C.ub, index = C.index, tarde = !!Museo.obrasArmadas;    /* las que llegan al caminar entran sin la espera escalonada */
    var promesa = enCola(function () {
      return esVideo(item) ? cargarMiniaturaVideo(item) : cargarTextura(item.url, CONFIG.texturaBaja);
    }, ub.position);
    Promise.all([promesa, C.fuentes]).then(function (res) {
      if (!el.parentNode) { liberarTextura(res[0].tex); if (avisar) avisar(); return; }
      var construir = function () { enTurno(construirYa); };
      var construirYa = function () {
        if (!el.parentNode) { if (avisar) avisar(); return; }
        construirCuadro(el, item, res[0].tex, res[0].ratio, ub.caja || null);
        el.__armada = true; el.__cargando = false;
        var partes = el.components['obra-cuadro'] && el.components['obra-cuadro'].partes;
        if (partes && !esVideo(item) && item.url) partes.nit = { baja: res[0].tex, alta: null, url: item.url, pidiendo: false, fallo: 0, mini: crearMini(res[0].tex) };
        if (partes) S3D.Escena.preparar(el, partes);
        subirGPU(partes ? partes.texturas.slice() : []).then(function () {
          if (enPantallaDeCarga()) {                  /* detrás de la pantalla de carga: ya colgada, sin animación de entrada */
            el.removeAttribute('animation__entrada');
            el.object3D.scale.setScalar(1);
            var cpC = el.components['obra-cuadro'];
            if (cpC && !cpC.luz) { cpC.encT = 0; cpC.retardo = 0; }
            actividad(600);
            if (avisar) avisar();
            return;
          }
          if (avisar) avisar();
          var espera = el.__retraso != null ? el.__retraso : (tarde ? 0 : Math.min(index, 8) * CONFIG.retrasoEntrada);
          var cpL = el.components['obra-cuadro'];      /* su lámpara se enciende después de que aparece el marco */
          if (cpL && !cpL.luz) { cpL.encT = 0; cpL.retardo = espera + 350 + Math.random() * 120; }
          actividad(1300 + espera);
          el.setAttribute('animation__entrada', {
            property: 'scale', from: '0.001 0.001 0.001', to: '1 1 1',
            dur: tarde ? 700 : 900, delay: espera, easing: 'easeOutBack'
          });
        });
      };
      if (el.hasLoaded) construir(); else el.addEventListener('loaded', construir, { once: true });
    }, function () { el.__cargando = false; el.__dormida = true; if (avisar) avisar(); });   /* si una foto falla, la carga no se queda esperándola */
  }

  /* ORDEN DE VISITA en las secciones con placas de pueblos (sala 3): siempre empieza con la primera placa
     (Tecámac) y las fotos van EN MEDIO de cada cuatro placas, como están en la sala:
        placa 1 (Tecámac) · 2 · 3 · 4 · foto 1 · placa 5 · 6 · 7 · 8 · foto 2 · placa 9 · 10 · 11 · 12 · (fotos que sobren)
     Las obras siguen colgadas en el mismo lugar; solo cambia el orden para verlas. Como todo lo demás
     (Siguiente/Anterior de la ficha, recorrido guiado, índice, barra y huellas) ordena por "ordenPunto",
     todos siguen este mismo orden. Las secciones sin placas de pueblo no cambian. */
  var PLACAS_ENTRE_FOTOS = 4;
  function ordenDeVisita() {
    var porSec = {};
    Museo.obras.forEach(function (el, k) {
      var o = el.__obra; if (!o || o.tipoPunto !== 'cuadro') return;
      var s = o.seccion || 1; (porSec[s] || (porSec[s] = [])).push({ el: el, k: k });
    });
    Object.keys(porSec).forEach(function (s) {
      var L = porSec[s];
      var esPueblo = function (x) { var it = x.el.__obra.item; return !!(it && it.esPlaca && !it.esCreditos); };
      var placas = L.filter(esPueblo), otras = L.filter(function (x) { return !esPueblo(x); });
      if (!placas.length || !otras.length) return;
      /* en el orden en que están escritas en data.js (Tecámac primero) */
      var deData = function (a, b) { return Museo.todos.indexOf(a.el.__obra.item) - Museo.todos.indexOf(b.el.__obra.item) || a.k - b.k; };
      placas.sort(deData); otras.sort(deData);
      var base = Math.min.apply(null, L.map(function (x) { return x.el.__obra.ordenPunto || 0; }));
      var n = 0, f = 0;
      placas.forEach(function (x, i) {
        x.el.__obra.ordenPunto = base + n++;
        if ((i + 1) % PLACAS_ENTRE_FOTOS === 0 && f < otras.length && i + 1 < placas.length) otras[f++].el.__obra.ordenPunto = base + n++;
      });
      while (f < otras.length) otras[f++].el.__obra.ordenPunto = base + n++;
    });
  }

  /* OBRAS EN LÍNEA (salas por temas: la 2 y la 3)
     Los números de los empties de Blender no siguen el muro (p. ej. en la sala 3 Punto_cuadro4 está en el
     muro de enfrente y Punto_cuadro8 junto al 3; en la sala 2 Punto_cuadro.002 queda entre Punto_cuadro y
     Punto_cuadro.001). Si cada obra se queda en el número que pide, el recorrido brinca de un lado a otro.
     Aquí, en cada sección:
       1) se arma la LÍNEA del muro con los lugares que ocupa la sección: los cuadros juntos (a menos de 1.6 m)
          son una columna (primero el de arriba y luego el de abajo) y las columnas se recorren siempre a la
          más cercana, empezando por el lugar de la primera obra de data.js (Tecámac en la sala 3);
       2) las obras se cuelgan en esa línea EN EL ORDEN DE data.js. Las placas van a los lugares de placa y las
          fotos a los de foto (cada una en un lugar de su tamaño), así que las fotos se quedan en medio, donde
          están en el edificio;
       3) el orden de visita (Siguiente/Anterior, huellas, mariposa, recorrido guiado, índice) es esa línea.
     Para dejar cada obra en el número exacto que escribiste: en la sala de data.js pon  enLinea: false. */
  function obrasEnLinea(colocadas) {
    var sala = Museo.sala || {};
    if (sala.enLinea === false || CONFIG.obrasEnLinea === false) return false;
    if (sala.enLinea !== true && !(S3D.salaSecuencial && S3D.salaSecuencial()) && !(S3D.zonasConNombre && S3D.zonasConNombre())) return false;
    var porSec = {}, hubo = false;
    colocadas.forEach(function (c, k) {
      if (!c.punto || c.punto.tipo !== 'cuadro' || !c.punto.position) return;
      var s = parseInt(c.item && c.item.seccion, 10) || c.punto.seccion || 1;
      (porSec[s] || (porSec[s] = [])).push({ c: c, k: k });
    });
    function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
    Object.keys(porSec).forEach(function (s) {
      var L = porSec[s]; if (L.length < 2) return;
      L.sort(function (a, b) { return a.k - b.k; });                       /* orden de data.js */
      /* 1) columnas */
      var cols = [];
      L.forEach(function (x) {
        var p = x.c.punto, col = null;
        for (var i = 0; i < cols.length && !col; i++) {
          if (cols[i].lista.some(function (q) { return dist(q.position, p.position) < 1.6; })) col = cols[i];
        }
        if (!col) cols.push(col = { lista: [] });
        col.lista.push(p);
      });
      cols.forEach(function (col) {
        col.lista.sort(function (a, b) { return (b.position.y - a.position.y) || (a.numero || 0) - (b.numero || 0); });
        var cx = 0, cz = 0; col.lista.forEach(function (p) { cx += p.position.x; cz += p.position.z; });
        col.x = cx / col.lista.length; col.z = cz / col.lista.length;
      });
      /* la línea empieza en la columna del lugar de la primera obra de data.js y sigue a la más cercana */
      /* dic. 2026: la línea empieza en el lugar de la primera PLACA de data.js (Tecámac), no en el de la primera obra:
         las fotos grandes de la sección van antes en data.js y están a media pared, así que la línea arrancaba en
         medio y Tecámac quedaba corrido (San Francisco ocupaba su lugar). Se toma la clase con más obras (las placas). */
      var claseDe = function (it) { return it && it.esCreditos ? 'creditos' : it && it.esPlaca ? 'placa' : 'foto'; };
      var cuenta = {}; L.forEach(function (x) { var k = claseDe(x.c.item); cuenta[k] = (cuenta[k] || 0) + 1; });
      var mayor = Object.keys(cuenta).sort(function (a, b) { return cuenta[b] - cuenta[a]; })[0];
      var primero = L.filter(function (x) { return claseDe(x.c.item) === mayor; })[0] || L[0];
      var p0 = primero.c.punto, inicio = 0;
      cols.forEach(function (col, i) { if (col.lista.indexOf(p0) >= 0) inicio = i; });
      var ruta = [cols[inicio]], quedan = cols.filter(function (_, i) { return i !== inicio; });
      while (quedan.length) {
        var u = ruta[ruta.length - 1], mj = 0, dm = Infinity;
        quedan.forEach(function (col, i) { var d = dist(col, u); if (d < dm) { dm = d; mj = i; } });
        ruta.push(quedan.splice(mj, 1)[0]);
      }
      /* pulido (2-opt con el inicio fijo): quita cruces si un tramo invertido queda más corto */
      for (var vuelta = 0, mejoro = true; mejoro && vuelta < 20; vuelta++) {
        mejoro = false;
        for (var i = 1; i < ruta.length - 1; i++) for (var j = i + 1; j < ruta.length; j++) {
          var antes = dist(ruta[i - 1], ruta[i]) + (j + 1 < ruta.length ? dist(ruta[j], ruta[j + 1]) : 0);
          var despues = dist(ruta[i - 1], ruta[j]) + (j + 1 < ruta.length ? dist(ruta[i], ruta[j + 1]) : 0);
          if (despues + 0.01 < antes) { var tramo = ruta.slice(i, j + 1).reverse(); Array.prototype.splice.apply(ruta, [i, tramo.length].concat(tramo)); mejoro = true; }
        }
      }
      var linea = []; ruta.forEach(function (col) { col.lista.forEach(function (p) { linea.push(p); }); });
      /* 2) cada clase de obra (placa de pueblo, placa de créditos, foto) llena SUS lugares en el orden de la línea */
      var clase = function (it) { return it && it.esCreditos ? 'creditos' : it && it.esPlaca ? 'placa' : 'foto'; };
      var lugares = {};
      L.forEach(function (x) { var k = clase(x.c.item); (lugares[k] || (lugares[k] = [])).push(x.c.punto); });
      Object.keys(lugares).forEach(function (k) { lugares[k].sort(function (a, b) { return linea.indexOf(a) - linea.indexOf(b); }); });
      var base = Math.min.apply(null, L.map(function (x) { return x.c.punto.orden != null ? x.c.punto.orden : x.k; }));
      var cambios = [];
      L.forEach(function (x) {
        var p = lugares[clase(x.c.item)].shift();
        if (p !== x.c.punto) cambios.push(limpiarNombre(x.c.item) + ' → ' + String(p.nombre).replace(/^Punto_/i, ''));
        x.c.punto = p; p.seccion = parseInt(s, 10);
        if (x.c.item) { x.c.item.punto = p.nombre; x.c.item.puntoAuto = true; }
        x.c.ordenLinea = base + linea.indexOf(p);                           /* 3) orden de visita = la línea */
      });
      hubo = true;
      if (DEPURAR || cambios.length) console.info('[Sala 3D] Sección ' + s + ' en línea: ' +
        linea.map(function (p) { return String(p.nombre).replace(/^Punto_/i, ''); }).join(' → ') +
        (cambios.length ? '  ·  acomodadas en orden de data.js: ' + cambios.join(' · ') : ''));
    });
    /* VIDEOS (sala 2): van en el orden en que están escritos en data.js, DESPUÉS de las fotos de su sección
       (así están en data.js: primero "fotos" y luego "videos"). Para eso se recorren como una obra más de la
       fila (tipoPunto "cuadro"; "tipoReal" sigue diciendo que es video). */
    var vids = {};
    colocadas.forEach(function (c, k) {
      if (!c.punto || c.punto.tipo !== 'video') return;
      var s = parseInt(c.item && c.item.seccion, 10) || c.punto.seccion || 1;
      (vids[s] || (vids[s] = [])).push({ c: c, k: k });
    });
    Object.keys(vids).forEach(function (s) {
      var fin = -1;
      colocadas.forEach(function (c) {
        var sc = parseInt(c.item && c.item.seccion, 10) || (c.punto && c.punto.seccion) || 1;
        if (String(sc) === s && c.ordenLinea != null && c.ordenLinea > fin) fin = c.ordenLinea;
      });
      if (fin < 0) fin = (parseInt(s, 10) || 1) * 1000;                       /* sección sin fotos: solo sus videos */
      vids[s].sort(function (a, b) { return a.k - b.k; }).forEach(function (x, i) {
        x.c.ordenLinea = fin + 1 + i; x.c.enFila = true;
      });
      hubo = true;
    });
    return hubo;
  }
  /* ORDEN DE data.js (sala 2): cada sección se recorre como está escrita en data.js: primero sus fotos
     (en línea por el muro, en su orden) y después sus videos, en el orden en que los escribiste.
     Se activa solo en las salas por temas sin "zonas" (la 2). En data.js: ordenData: false lo quita
     (vuelve el video primero); ordenData: true lo pone en otra sala. */
  function ordenDeData() {
    var sala = Museo.sala || {};
    Museo.ordenData = sala.ordenData === true || (sala.ordenData !== false &&
      !!(S3D.salaSecuencial && S3D.salaSecuencial()) && !(S3D.zonasConNombre && S3D.zonasConNombre()));
    if (!Museo.ordenData) return;
    var porSec = {};
    Museo.obras.forEach(function (el, k) {
      var o = el.__obra; if (!o) return;
      (porSec[o.seccion || 1] || (porSec[o.seccion || 1] = [])).push({ el: el, k: k });
    });
    var rango = { personaje: 0, cuadro: 1, video: 2 };
    Object.keys(porSec).forEach(function (s) {
      porSec[s].sort(function (a, b) {
        var x = a.el.__obra, y = b.el.__obra;
        return ((rango[x.tipoPunto] != null ? rango[x.tipoPunto] : 1) - (rango[y.tipoPunto] != null ? rango[y.tipoPunto] : 1)) ||
          (x.tipoPunto === 'video' ? a.k - b.k : (x.ordenPunto || 0) - (y.ordenPunto || 0)) || a.k - b.k;
      });
      porSec[s].forEach(function (x, i) { x.el.__obra.ordenPunto = parseInt(s, 10) * 1000 + i; });
    });
  }
  /* ORDEN A MANO DE UNA SECCIÓN (data.js → secciones[n].ordenPuntos: ["video8", "cuadro7", …]):
     el orden de visita (huellas, recorrido guiado, Siguiente/Anterior) sigue esa lista, lugar por lugar.
     Las obras de la sección que no estén en la lista van al final, en el orden que ya tenían. */
  function ordenManual() {
    /* secciones con "lugar" en sus obras: el orden de visita (huellas, recorrido guiado, índice, Siguiente/Anterior)
       es el de "lugar", sin adelantar videos ni nada */
    var porSec = {};
    Museo.obras.forEach(function (el) { var o = el.__obra; if (o && Museo.secConLugar && Museo.secConLugar[o.seccion || 1]) (porSec[o.seccion || 1] || (porSec[o.seccion || 1] = [])).push(el); });
    Object.keys(porSec).forEach(function (s) {
      var L = porSec[s];
      var base = Math.min.apply(null, L.map(function (el) { return el.__obra.ordenPunto || 0; }));
      L.sort(function (a, b) {
        var la = parseInt(a.__obra.item && a.__obra.item.lugar, 10), lb = parseInt(b.__obra.item && b.__obra.item.lugar, 10);
        return (la > 0 ? la : 999) - (lb > 0 ? lb : 999) || (a.__obra.ordenPunto || 0) - (b.__obra.ordenPunto || 0);
      });
      L.forEach(function (el, j) { el.__obra.ordenPunto = base + j; el.__obra.ordenAMano = true; });
    });
  }
  /* lugares de una sección ordenados ALREDEDOR del cuarto: desde la entrada, muro de la izquierda, el del
     fondo y el de la derecha (el hueco más grande entre lugares es la entrada) */
  function ordenAlrededor(P) {
    var cx = 0, cz = 0; P.forEach(function (q) { cx += q.x / P.length; cz += q.z / P.length; });
    var ang = P.map(function (q, k) { return { k: k, a: Math.atan2(q.z - cz, q.x - cx) }; }).sort(function (a, b) { return a.a - b.a; });
    var gap = -1, ini = 0;
    ang.forEach(function (q, k) { var sig = ang[(k + 1) % ang.length], d = sig.a - q.a + (k === ang.length - 1 ? Math.PI * 2 : 0); if (d > gap) { gap = d; ini = (k + 1) % ang.length; } });
    var out = []; for (var j = 0; j < ang.length; j++) out.push(ang[(ini + j) % ang.length].k);
    return out;   /* índices de P en el orden de la fila */
  }
  /* COLOCAR EN FILA (data.js → "lugar": N en cada foto o video de una sección): la obra con lugar 1 va en el
     primer lugar de la fila alrededor del cuarto (desde la entrada: muro de la izquierda, el del fondo y el de la
     derecha), la 2 en el segundo… sin importar si el lugar es de foto o de pantalla. Va después de "en línea",
     así manda sobre todo lo demás. Ojo: a la sala 3D no le llegan las secciones de data.js, solo sus obras;
     por eso todo se decide con el "lugar" de cada obra. */
  var conLugar = function (it) { return parseInt(it && it.lugar, 10) > 0; };
  function secDe(c) { return parseInt(c.item && c.item.seccion, 10) || (c.punto && c.punto.seccion) || 1; }
  function colocarAlrededor(colocadas) {
    var clavePunto = function (nm) {
      var c = claveNombre(nm).replace(/^punto/, ''), m = c.match(/^([a-z]+?)0*(\d+)$/);
      return m ? m[1] + parseInt(m[2], 10) : c;
    };
    Museo.secConLugar = {};
    var info = (Museo.sala && Museo.sala.infoSecciones) || {}, nums = [];
    colocadas.forEach(function (c) { if (c && conLugar(c.item)) { var n0 = secDe(c); if (nums.indexOf(n0) < 0) nums.push(n0); } });
    nums.forEach(function (n) {
      var sec = info[n] || {};
      var L = colocadas.map(function (c, k) { return { c: c, k: k }; }).filter(function (x) { return x.c && x.c.item && secDe(x.c) === n; });
      if (L.length < 2) return;
      Museo.secConLugar[n] = true;
      /* los lugares del cuarto: los que dice data.js ("lugares" de la sección) o, si no, los que ya tienen las obras */
      var todos = Museo.puntos || [], lugares = [];
      if (Array.isArray(sec.lugares) && sec.lugares.length) {
        sec.lugares.forEach(function (nm) {
          var k = clavePunto(nm), p = null;
          todos.forEach(function (q) { if (!p && q.position && clavePunto(q.nombre) === k) p = q; });
          if (p && lugares.indexOf(p) < 0) lugares.push(p); else if (!p) console.warn('[Sala 3D] Sección ' + n + ': no existe el lugar "' + nm + '".');
        });
      } else L.forEach(function (x) { if (x.c.punto && x.c.punto.position && lugares.indexOf(x.c.punto) < 0) lugares.push(x.c.punto); });
      if (lugares.length < 2) return;
      var fila = ordenAlrededor(lugares.map(function (p) { return p.position; })).map(function (j) { return lugares[j]; });
      L.sort(function (a, b) {
        var la = parseInt(a.c.item.lugar, 10), lb = parseInt(b.c.item.lugar, 10);
        return (la > 0 ? la : 999) - (lb > 0 ? lb : 999) || a.k - b.k;
      });
      var base = n * 1000 - 500;
      L.forEach(function (x, j) {
        var p = fila[j]; if (!p) return;
        /* si ese lugar lo tenía otra obra (de otra sección), se le da el lugar que deja esta */
        colocadas.forEach(function (c2) { if (c2 !== x.c && c2.punto === p) { c2.punto = x.c.punto; if (c2.item && x.c.punto) { c2.item.punto = x.c.punto.nombre; c2.item.puntoAuto = true; } } });
        x.c.punto = p; p.seccion = n;
        x.c.item.punto = p.nombre; x.c.item.puntoAuto = true;
        x.c.ordenLinea = base + j; x.c.enFila = true;
      });
      /* el índice y la ficha también van en este orden */
      var huecos = L.map(function (x) { return x.k; }).sort(function (a, b) { return a - b; });
      var nuevas = L.map(function (x) { return x.c; });
      huecos.forEach(function (k, j) { colocadas[k] = nuevas[j]; });
      if (Array.isArray(Museo.todos)) {
        var hT = [], iT = nuevas.map(function (c) { return c.item; });
        Museo.todos.forEach(function (it, k) { if (iT.indexOf(it) >= 0) hT.push(k); });
        if (hT.length === iT.length) hT.forEach(function (k, j) { Museo.todos[k] = iT[j]; });
      }
      console.info('[Sala 3D] Sección ' + n + ' de izquierda a derecha: ' + nuevas.map(function (c, j) { return (j + 1) + '. ' + limpiarNombre(c.item) + ' → ' + String(c.punto && c.punto.nombre).replace(/^Punto_/i, ''); }).join(' · '));
    });
  }
  function limpiarNombre(it) { return String((it && (it.titulo || it.nombre)) || '').replace(/\s+/g, ' ').trim(); }

  function crearCuadros(modeloEl) {
    var escena = modeloEl.sceneEl;
    Museo.escena = escena;
    var contenedor = document.getElementById('elementos-exhibicion');
    if (!contenedor) return;

    crearRecursos();
    /* filtrado de las fotos: 8 en computadora; en teléfono 4 (en pantalla chica se ve igual y calienta menos) */
    var tactilA = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (escena.renderer) S3D.RECURSOS.maxAniso = Math.min(tactilA ? 4 : 8, escena.renderer.capabilities.getMaxAnisotropy());
    /* los TEXTOS siempre con filtrado fino (8), también en el teléfono: son pocos y es lo que se lee de lado */
    if (escena.renderer) S3D.RECURSOS.anisoTexto = Math.min(8, escena.renderer.capabilities.getMaxAnisotropy());

    while (contenedor.firstChild) contenedor.removeChild(contenedor.firstChild);
    Museo.obras = [];

    var puntos = buscarPuntos(modeloEl.object3D);
    try { if (usarVitrinas(puntos)) puntos = seccionesPorVitrina(puntos, Museo.todos); }
    catch (e) { console.warn('[Sala 3D] No se pudieron ordenar las secciones por vitrina:', e); }
    Museo.puntos = puntos;                  // todos los puntos del edificio (también los vacíos): dan la forma de cada sección
    var colocadas = puntos.length ? asignarPuntos(Museo.todos, puntos) : ubicacionesDeRespaldo(Museo.todos);
    var salaId = Museo.sala && parseInt(Museo.sala.id, 10);
    var siemprePorSeccion = (Museo.sala && Museo.sala.cargaPorSecciones === true) ||
      (CONFIG.zonasSiempre || []).some(function (n) { return parseInt(n, 10) === salaId; });
    Museo.pocasObras = !siemprePorSeccion && colocadas.length <= (+CONFIG.zonasDesde || 0);   /* sala chica: no se ocultan secciones al caminar */
    /* La sección la dice data.js (así un colectivo que comparte vitrinas, o una sección que usa
       el espacio de otra, se recorre y se rotula con su propia sección) */
    colocadas.forEach(function (c) { var s = parseInt(c.item && c.item.seccion, 10); if (s > 0 && c.punto) c.punto.seccion = s; });
    var enLinea = false;
    try { enLinea = obrasEnLinea(colocadas); } catch (e) { console.warn('[Sala 3D] No se pudieron poner las obras en línea:', e); }
    try { colocarAlrededor(colocadas); } catch (e) { console.warn('[Sala 3D] No se pudo colocar la sección alrededor del cuarto:', e); }

    // El modal navega por las obras colgadas en el mismo orden de data.js
    Museo.items = colocadas.map(function (c) { return c.item; });
    var fuentesListas = esperarFuentes();
    /* dónde apareces: desde ahí se decide qué obras se arman al entrar */
    var jug = document.getElementById('player'), inicio = jug && jug.object3D ? jug.object3D.position.clone() : null;
    Museo.obrasArmadas = false;
    Zonas.preparar(colocadas, inicio);       /* qué sección es la de partida (las demás esperan dormidas y ocultas) */
    setTimeout(function () { Museo.obrasArmadas = true; }, 4000);

    colocadas.forEach(function (colocada, index) {
      var item = colocada.item;
      var ub = colocada.punto;
      var el = document.createElement('a-entity');
      el.classList.add('interactuable', 'obra-interactiva');
      el.setAttribute('position', ub.position.x + ' ' + ub.position.y + ' ' + ub.position.z);
      var e = new THREE.Euler().setFromQuaternion(ub.quaternion, 'YXZ');
      el.setAttribute('rotation',
        THREE.MathUtils.radToDeg(e.x) + ' ' + THREE.MathUtils.radToDeg(e.y) + ' ' + THREE.MathUtils.radToDeg(e.z));
      el.setAttribute('scale', '0.001 0.001 0.001');
      el.setAttribute('obra-cuadro', '');
      /* SECCIÓN DE LA OBRA: manda la que calcula data.js (item.seccion). Contar los empties de
         Blender en orden falla cuando el modelo tiene huecos o lugares compartidos: p. ej. sin la
         sección 6, Punto_cuadro_personaje10 (Héctor, del colectivo) caía en la sección 9 y
         jalaba las fotos y el video de Enrique al colectivo. Solo si data.js no la trae se usa
         la del empty. */
      var secItem = parseInt(item && item.seccion, 10);
      var secObra = secItem > 0 ? secItem : (ub.seccion || 1);
      el.__obra = {
        item: item, indice: index, punto: ub.nombre, caja: ub.caja || null,
        seccion: secObra, tipoPunto: colocada.enFila ? 'cuadro' : (ub.tipo || 'cuadro'), tipoReal: ub.tipo || 'cuadro', ordenPunto: colocada.ordenLinea != null ? colocada.ordenLinea : (ub.orden != null ? ub.orden : index)
      };
      el.dataset.punto = ub.nombre;
      if (DEPURAR) {
        var etiqueta = document.createElement('a-text');
        var altoCaja = ub.caja ? ub.caja.h : CONFIG.altoMax + 0.7;
        etiqueta.setAttribute('value', '#' + (colocada.numero || index + 1) + '  ' + claveNombre(ub.nombre));
        etiqueta.setAttribute('align', 'center');
        etiqueta.setAttribute('color', S3D.PALETA.acento);
        etiqueta.setAttribute('width', 6);
        etiqueta.setAttribute('position', '0 ' + (altoCaja / 2 + 0.9) + ' 0.1');
        el.appendChild(etiqueta);
      }
      contenedor.appendChild(el);
      Museo.obras.push(el);

      el.__carga = { item: item, ub: ub, index: index, fuentes: fuentesListas };
      /* carga por zonas: solo se arma ya si está cerca de donde apareces; las demás esperan */
      if (Zonas.alInicio(ub.seccion || 1, el)) cargarObra(el, true);
      else { el.__dormida = true; el.__fuera = true; el.object3D.visible = false; }   /* sección aún no visitada: ni marco ni foto */
    });
    if (!enLinea) ordenDeVisita();          /* en línea el orden ya es el del muro (y el de data.js) */
    ordenDeData();
    try { ordenManual(); } catch (e) { console.warn('[Sala 3D] Orden a mano de la sección:', e); }
    obrasInicio.abierto = false; revisarObrasInicio();   /* ya se pidieron todas las del inicio (si no hubo ninguna, se avisa ya) */
    Vida.piso(colocadas);                   // años de cada sección, pintados en el piso
    programarUnion(escena);
  }
});