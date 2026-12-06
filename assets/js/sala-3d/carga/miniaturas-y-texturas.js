/* carga/miniaturas-y-texturas.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 7526–7962).
   Comparte con otros archivos: cargarMiniaturaVideo, enCola, subirGPU, enTurno, prepararFuente, cargarTextura, Nitidez.
   Usa de otros archivos: actividad, datosYouTube, datosDrive, formatoDuracion, rectRedondo, texturaCanvas, texturaNoDisponible, liberarTextura, CONFIG, FUENTES, Museo.
   Se leen siempre al día desde S3D: PALETA, RECURSOS.
*/
SalaPartes.parte('carga/miniaturas-y-texturas', function* (S3D) {
  'use strict';
  S3D.cargarMiniaturaVideo = cargarMiniaturaVideo; S3D.enCola = enCola; S3D.subirGPU = subirGPU,
      S3D.enTurno = enTurno; S3D.prepararFuente = prepararFuente; S3D.cargarTextura = cargarTextura;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, datosYouTube = S3D.datosYouTube, datosDrive = S3D.datosDrive,
      formatoDuracion = S3D.formatoDuracion, rectRedondo = S3D.rectRedondo,
      texturaCanvas = S3D.texturaCanvas, texturaNoDisponible = S3D.texturaNoDisponible,
      liberarTextura = S3D.liberarTextura;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, FUENTES = S3D.FUENTES, Museo = S3D.Museo;

  // Dibuja la miniatura con un botón de "play" y la duración encima
  /* dic. 2026: MEMORIA RESGUARDADA (data.js: reservada: true). La imagen se pinta velada: se reduce a unos pocos
     píxeles y se vuelve a agrandar en dos pasos (desenfoque suave, igual en todos los navegadores), con el letrero
     «Imagen resguardada». El detalle original nunca llega a la tarjeta de video. */
  function esReservada(u) { try { return !!(window.MEDIOS_RESERVADOS && window.MEDIOS_RESERVADOS.es(u)); } catch (e) { return false; } }
  function pintarVelada(c, fuente, W, H, volteada) {
    var a = document.createElement('canvas'), b = document.createElement('canvas');
    a.width = 20; a.height = Math.max(2, Math.round(20 * H / W)); b.width = 90; b.height = Math.max(2, Math.round(90 * H / W));
    var ca = a.getContext('2d'), cb = b.getContext('2d');
    ca.imageSmoothingQuality = cb.imageSmoothingQuality = c.imageSmoothingQuality = 'high';
    ca.drawImage(fuente, 0, 0, a.width, a.height); cb.drawImage(a, 0, 0, b.width, b.height); c.drawImage(b, 0, 0, W, H);
    c.fillStyle = 'rgba(40, 28, 18, 0.22)'; c.fillRect(0, 0, W, H);               /* un velo cálido encima */
    c.save();
    if (volteada) { c.translate(0, H); c.scale(1, -1); }                              /* la imagen ya venía volteada: el letrero también */
    var fs = Math.max(14, Math.round(Math.min(W, H) * 0.075)), txt = 'Imagen resguardada';
    c.font = '600 ' + fs + 'px system-ui, sans-serif'; var tw = c.measureText(txt).width, ph = fs * 1.9, pw = tw + fs * 1.6;
    c.fillStyle = 'rgba(30, 20, 12, 0.72)'; c.beginPath();
    if (c.roundRect) c.roundRect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph, ph / 2); else c.rect(W / 2 - pw / 2, H / 2 - ph / 2, pw, ph);
    c.fill(); c.fillStyle = '#f7ecd4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, W / 2, H / 2 + 1);
    c.restore();
  }
  function componerMiniatura(fuente, anchoOrig, altoOrig, duracion, reservada) {
    var escala = Math.min(1, CONFIG.texturaMax / Math.max(anchoOrig, altoOrig));
    var W = Math.max(2, Math.round(anchoOrig * escala)), H = Math.max(2, Math.round(altoOrig * escala));
    var cv = document.createElement('canvas');
    cv.width = W; cv.height = H;
    var c = cv.getContext('2d');
    if (fuente && reservada) pintarVelada(c, fuente, W, H, false);
    else if (fuente) c.drawImage(fuente, 0, 0, W, H);
    else { c.fillStyle = S3D.PALETA.vacio; c.fillRect(0, 0, W, H); }

    // Viñeta y degradado inferior (se lee como "video pausado")
    var vin = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
    vin.addColorStop(0, 'rgba(0,0,0,0)'); vin.addColorStop(1, 'rgba(0,0,0,0.45)');
    c.fillStyle = vin; c.fillRect(0, 0, W, H);

    // Botón play
    var r = Math.min(W, H) * 0.13, cx = W / 2, cy = H / 2;
    c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2);
    c.fillStyle = S3D.PALETA.circulo; c.fill();
    c.lineWidth = Math.max(3, r * 0.08); c.strokeStyle = S3D.PALETA.acento; c.stroke();
    c.beginPath();
    c.moveTo(cx - r * 0.3, cy - r * 0.42);
    c.lineTo(cx + r * 0.48, cy);
    c.lineTo(cx - r * 0.3, cy + r * 0.42);
    c.closePath();
    c.fillStyle = S3D.PALETA.claro; c.fill();

    // Duración
    var texto = formatoDuracion(duracion);
    if (texto) {
      var fs = Math.max(18, Math.round(H * 0.055));
      c.font = '600 ' + fs + 'px ' + FUENTES.sans;
      var tw = c.measureText(texto).width, bp = fs * 0.5;
      var bw = tw + bp * 2, bh = fs * 1.6, bx = W - bw - fs * 0.8, by = H - bh - fs * 0.8;
      rectRedondo(c, bx, by, bw, bh, bh / 2);
      c.fillStyle = S3D.PALETA.insignia; c.fill();
      c.fillStyle = S3D.PALETA.claro; c.textBaseline = 'middle';
      c.fillText(texto, bx + bp, by + bh / 2 + 1);
    }
    return cv;
  }

  function cargarImagen(url) {
    return new Promise(function (ok, mal) {
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function () { ok(img); };
      img.onerror = mal;
      img.src = url;
    });
  }

  // Lee duración y (si no hay miniatura) un cuadro del video, sin reproducirlo
  function leerVideo(url, necesitaCuadro) {
    return new Promise(function (ok) {
      var v = document.createElement('video');
      var listo = false;
      var terminar = function (res) {
        if (listo) return;
        listo = true;
        clearTimeout(limite);
        ok(res);
        v.removeAttribute('src'); v.load();   // libera la conexión y la memoria
      };
      var limite = setTimeout(function () { terminar(null); }, 10000);
      v.muted = true; v.playsInline = true; v.crossOrigin = 'anonymous';
      v.preload = necesitaCuadro ? 'auto' : 'metadata';
      v.addEventListener('error', function () { terminar(null); });
      v.addEventListener('loadedmetadata', function () {
        if (!necesitaCuadro) { terminar({ duracion: v.duration, video: null }); return; }
        // Un cuadro al 10 % (máx. 2 s) suele evitar la pantalla negra inicial
        v.currentTime = Math.min(2, (v.duration || 1) * 0.1);
      });
      v.addEventListener('seeked', function () {
        terminar({ duracion: v.duration, video: v, ancho: v.videoWidth, alto: v.videoHeight, cv: dibujarCuadro(v) });
      });
      v.src = url;
    });
  }

  function dibujarCuadro(v) {
    var cv = document.createElement('canvas');
    cv.width = v.videoWidth || 1280; cv.height = v.videoHeight || 720;
    cv.getContext('2d').drawImage(v, 0, 0, cv.width, cv.height);
    return cv;
  }

  // Recorta al centro para quitar las franjas negras de las miniaturas 4:3
  function recortarA(img, ratio) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
    var sw = w, sh = h;
    if (w / h > ratio) sw = h * ratio; else sh = w / ratio;
    var cv = document.createElement('canvas');
    cv.width = Math.round(sw); cv.height = Math.round(sh);
    var c = cv.getContext('2d');
    // ¿La imagen permite usarse en WebGL? Se comprueba en un lienzo de 1 píxel:
    // leer el lienzo grande obligaba a traer toda la imagen de vuelta desde la tarjeta de video.
    var prueba = document.createElement('canvas');
    prueba.width = prueba.height = 1;
    var pc = prueba.getContext('2d', { willReadFrequently: true });
    pc.drawImage(img, 0, 0, 1, 1);
    pc.getImageData(0, 0, 1, 1);           // lanza error si la imagen es de otro dominio sin permiso
    c.drawImage(img, (w - sw) / 2, (h - sh) / 2, sw, sh, 0, 0, cv.width, cv.height);
    return cv;
  }

  function cargarMiniaturaYouTube(item) {
    var yt = datosYouTube(item.url);
    var ratio = yt.vertical ? 9 / 16 : 16 / 9;
    item.__duracion = formatoDuracion(item.duracion || '');

    var candidatos = item.miniatura
      ? [item.miniatura]
      : ['https://i.ytimg.com/vi/' + yt.id + '/maxresdefault.jpg',
         'https://i.ytimg.com/vi/' + yt.id + '/hqdefault.jpg'];

    function probar(i) {
      if (i >= candidatos.length) return Promise.resolve(null);
      return cargarImagen(candidatos[i]).then(function (img) {
        // YouTube responde con una imagen gris de 120 px cuando no existe la versión HD
        return (img.naturalWidth > 120) ? img : probar(i + 1);
      }, function () { return probar(i + 1); });
    }

    return probar(0).then(function (img) {
      var fuente = null;
      if (img) {
        try { fuente = recortarA(img, ratio); }
        catch (e) { console.warn('[Sala 3D] La miniatura de YouTube no se pudo usar en 3D:', item.url); }
      } else {
        console.warn('[Sala 3D] Sin miniatura para el video de YouTube:', item.url);
      }
      var W = yt.vertical ? 720 : 1280, H = yt.vertical ? 1280 : 720;
      var cv = componerMiniatura(fuente, W, H, item.__duracion, esReservada(item.url));
      var tex = texturaCanvas(cv);
      tex.anisotropy = S3D.RECURSOS.maxAniso;
      return { tex: tex, ratio: ratio };
    });
  }

  /* Video de Drive: su miniatura (si Drive la deja usar) o la tarjeta de video con el título */
  function cargarMiniaturaDrive(item) {
    var dr = datosDrive(item.url);
    item.__duracion = formatoDuracion(item.duracion || '');
    var url = item.miniatura || ('https://drive.google.com/thumbnail?id=' + dr.id + '&sz=w1280');
    return cargarImagen(url).then(function (img) { return img; }, function () { return null; }).then(function (img) {
      var fuente = null;
      if (img) { try { fuente = recortarA(img, 16 / 9); } catch (e) { fuente = null; } }
      var cv = componerMiniatura(fuente, 1280, 720, item.__duracion, esReservada(item.url));
      var tex = texturaCanvas(cv);
      tex.anisotropy = S3D.RECURSOS.maxAniso;
      return { tex: tex, ratio: 16 / 9 };
    });
  }

  function cargarMiniaturaVideo(item) {
    if (datosYouTube(item.url)) return cargarMiniaturaYouTube(item);
    if (datosDrive(item.url)) return cargarMiniaturaDrive(item);
    var conMiniatura = !!item.miniatura;
    var promesaImg = conMiniatura ? cargarImagen(item.miniatura).catch(function () { return null; }) : Promise.resolve(null);
    return Promise.all([promesaImg, leerVideo(item.url, !conMiniatura)]).then(function (r) {
      var img = r[0], info = r[1];
      var duracion = info ? info.duracion : 0;
      item.__duracion = formatoDuracion(duracion);

      var fuente = null, w = 1280, hgt = 720;
      if (img) { fuente = img; w = img.naturalWidth; hgt = img.naturalHeight; }
      else if (info && info.cv) { fuente = info.cv; w = info.ancho || 1280; hgt = info.alto || 720; }
      else console.warn('[Sala 3D] Sin miniatura para el video:', item.url);

      var cv;
      try { cv = componerMiniatura(fuente, w, hgt, duracion, esReservada(item.url)); }
      catch (e) { cv = componerMiniatura(null, 1280, 720, duracion); } // video de otro dominio sin CORS

      // Póster para el modal (si no diste una miniatura)
      if (!conMiniatura && fuente) {
        try { item.__poster = (info.cv).toDataURL('image/jpeg', 0.82); } catch (e) {}
      }
      var tex = texturaCanvas(cv);
      tex.anisotropy = S3D.RECURSOS.maxAniso;
      return { tex: tex, ratio: w / hgt || 16 / 9 };
    });
  }

  // Cola: como máximo N descargas a la vez (evita picos de red y de memoria)
  var colaCargas = [], cargasActivas = 0;
  function enCola(tarea, cerca) {
    return new Promise(function (ok, mal) {
      colaCargas.push({ tarea: tarea, ok: ok, mal: mal, cerca: cerca || null });
      siguienteCarga();
    });
  }
  /* la siguiente descarga es la de la obra más cercana a donde estás AHORA (si caminas, cambia) */
  var jugadorCola = null;
  function tomarMasCercana() {
    var mejor = 0, dMin = Infinity;
    jugadorCola = jugadorCola || document.getElementById('player');
    var pj = jugadorCola && jugadorCola.object3D && jugadorCola.object3D.position;
    if (pj) for (var i = 0; i < colaCargas.length; i++) {
      var c = colaCargas[i].cerca; if (!c) { mejor = i; break; }
      var dx = c.x - pj.x, dz = c.z - pj.z, d = dx * dx + dz * dz;
      if (d < dMin) { dMin = d; mejor = i; }
    }
    return colaCargas.splice(mejor, 1)[0];
  }
  function siguienteCarga() {
    while (cargasActivas < CONFIG.cargasSimultaneas && colaCargas.length) {
      var t = tomarMasCercana();
      cargasActivas++;
      Promise.resolve().then(t.tarea).then(t.ok, t.mal).then(function () {
        cargasActivas--;
        siguienteCarga();
      });
    }
  }

  // Sube UNA textura a la tarjeta de video por cuadro (sin tirones al aparecer).
  // Las fotos que apenas aparecen (la primera vez y al entrar a una zona) suben enseguida, igual que
  // siempre. Solo el cambio a la versión NÍTIDA de una foto que ya se ve (S3D.Nitidez) espera a que
  // dejes de caminar o girar, con un cuadro libre entre una y otra; si llevas mucho rato
  // moviéndote, sube igual para que la foto no se quede borrosa.
  var colaGPU = [], ultimaSubida = 0, esperandoDesde = 0, ultimaUrgente = 0, cuadroAnt = 0, saltos = 0;
  var GPU_ENTRE_NITIDAS = (window.FOCINE_GPU_INTEGRADA || window.FOCINE_EQUIPO_MODESTO) ? 160 : 60, GPU_ESPERA_MAX = 1500;
  var GPU_ENTRE_URGENTES = 40;   /* (ms) caminando: una foto nueva cada ~2 cuadros, no en cuadros seguidos */
  /* dic. 2026: RITMO QUE SE AJUSTA SOLO. Subir una foto a la tarjeta (con sus mipmaps) en una gráfica integrada
     (Radeon Vega, Intel UHD…) puede costar 20–40 ms: varias seguidas al aparecer una sección eran el «de 60 a 40 de
     golpe». Ahora, después de cada subida se mira cuánto tardó el cuadro siguiente: si tardó de más, la próxima
     espera más (hasta medio segundo); si fue bien, el espacio vuelve a achicarse. En integradas se empieza más espaciado. */
  var INTEGRADA = !!(window.FOCINE_GPU_INTEGRADA || window.FOCINE_EQUIPO_MODESTO);
  var PAUSA_BASE = INTEGRADA ? 70 : 0, pausaGPU = PAUSA_BASE, ultimaCualquiera = 0, medirTras = false;
  function subirGPU(texturas, nitida) {
    return new Promise(function (ok) {
      var tarea = { texturas: texturas, ok: ok, nitida: !!nitida };
      /* lo urgente (fotos nuevas) se adelanta a las nítidas que esperan */
      if (!tarea.nitida) {
        var k = 0; while (k < colaGPU.length && !colaGPU[k].nitida) k++;
        if (k === 0 && colaGPU.length) k = 1;                          /* la que ya se está subiendo no se interrumpe */
        colaGPU.splice(k, 0, tarea);
      } else colaGPU.push(tarea);
      if (colaGPU.length === 1) requestAnimationFrame(procesarGPU);
    });
  }
  function enCargaTren() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
  function moviendose() {
    var F = S3D.Fluidez;
    return !!(F && typeof F.caminando === 'function' && !Museo.enPortada && F.caminando());
  }
  function procesarGPU(ahora) {
    var tarea = colaGPU[0];
    if (!tarea) return;
    ahora = ahora || performance.now();
    var dt = cuadroAnt ? ahora - cuadroAnt : 16; cuadroAnt = ahora;
    if (medirTras) {                                   /* ¿cuánto costó la subida anterior? */
      medirTras = false;
      if (dt > 28) pausaGPU = Math.min(500, pausaGPU * 1.6 + 40);
      else pausaGPU = Math.max(PAUSA_BASE, pausaGPU * 0.8 - 5);
    }
    if (!enCargaTren() && ahora - ultimaCualquiera < pausaGPU) { requestAnimationFrame(procesarGPU); return; }
    /* si el cuadro anterior ya salió lento, no se le suma una subida encima (como mucho se espera 3 cuadros) */
    if (dt > 45 && saltos < 3 && !enCargaTren()) { saltos++; requestAnimationFrame(procesarGPU); return; }
    saltos = 0;
    if (!tarea.nitida && moviendose() && ahora - ultimaUrgente < GPU_ENTRE_URGENTES) { requestAnimationFrame(procesarGPU); return; }
    if (tarea.nitida) {
      ahora = ahora || performance.now();
      if (ahora - ultimaSubida < GPU_ENTRE_NITIDAS) { requestAnimationFrame(procesarGPU); return; }
      if (moviendose()) {
        if (!esperandoDesde) esperandoDesde = ahora;
        if (ahora - esperandoDesde < GPU_ESPERA_MAX) { requestAnimationFrame(procesarGPU); return; }
      }
      esperandoDesde = 0;
    }
    var r = Museo.escena && Museo.escena.renderer;
    var tex = tarea.texturas.shift();
    if (tex && r && r.initTexture) {
      try { r.initTexture(tex); } catch (e) {}
      if (tarea.nitida) ultimaSubida = performance.now(); else ultimaUrgente = performance.now();
      ultimaCualquiera = performance.now(); medirTras = true;
    }
    if (!tarea.texturas.length) { colaGPU.shift(); tarea.ok(); }
    if (colaGPU.length) requestAnimationFrame(procesarGPU);
    else cuadroAnt = 0;
  }

  /* Arma los cuadros de uno en uno (máximo ~7 ms por cuadro de pantalla): cuando llegan
     muchas fotos juntas ya no se construyen todas en el mismo instante */
  var colaTurno = [];
  function enTurno(fn) {
    colaTurno.push(fn);
    if (colaTurno.length === 1) requestAnimationFrame(turno);
  }
  function turno() {
    var t0 = performance.now();
    var tope = moviendose() ? 4 : 7;                     /* caminando: menos trabajo por cuadro */
    do { var fn = colaTurno.shift(); try { fn(); } catch (e) { console.warn('[Sala 3D]', e); } }
    while (colaTurno.length && performance.now() - t0 < tope);
    if (colaTurno.length) requestAnimationFrame(turno);
  }

  /* ----------------------------------------------------------------------
     NITIDEZ POR CERCANÍA: las fotos que tienes cerca se cambian a la versión
     nítida y las que quedan lejos regresan a la ligera (y se libera su memoria).
     Solo empieza cuando ya llegaron todas las fotos ligeras; pide una a la vez.
     ---------------------------------------------------------------------- */
  var Nitidez = (function () {
    var pidiendo = 0, lista = [];
    function soltar(tex) { liberarTextura(tex); }   /* memoria de video + imagen (solo si ninguna otra obra la usa) */
    function poner(comp, tex) {
      var l = comp.partes && comp.partes.lienzo;
      if (!l || !l.material) return false;
      var n = comp.partes.nit, actual = l.material.map;
      if (actual !== n.baja && actual !== n.alta) return false;   /* otra cosa usa el lienzo (vista previa de video): no se toca */
      if (actual !== tex) { l.material.map = tex; actividad(300); }
      return true;
    }
    function bajar(comp) {
      var n = comp.partes.nit;
      if (!n.alta) return;
      if (poner(comp, n.baja)) { soltar(n.alta); n.alta = null; }
    }
    function subir(comp) {
      var n = comp.partes.nit;
      n.pidiendo = true; pidiendo++;
      cargarTextura(n.url, CONFIG.texturaMax).then(function (r) {
        return subirGPU([r.tex], true).then(function () { return r.tex; });   /* nítida: puede esperar a que te detengas */
      }).then(function (tex) {
        pidiendo--; n.pidiendo = false;
        var d = comp.dist == null ? Infinity : comp.dist;
        if (!comp.partes || comp.partes.nit !== n || d > CONFIG.distanciaBorrosa || !poner(comp, tex)) { soltar(tex); return; }
        n.alta = tex;
      }, function () { pidiendo--; n.pidiendo = false; n.fallo++; });
    }
    return {
      /* se llama ~3 veces por segundo desde el sistema que mide las distancias */
      revisar: function (comps) {
        if (colaCargas.length || cargasActivas || colaTurno.length || colaGPU.length) return;   /* primero que lleguen todas las ligeras */
        if (CONFIG.texturaMax <= CONFIG.texturaBaja) return;
        lista.length = 0;
        for (var i = 0; i < comps.length; i++) { var c = comps[i]; if (c.partes && c.partes.nit) lista.push(c); }
        lista.sort(function (a, b) { return (a.dist == null ? 1e9 : a.dist) - (b.dist == null ? 1e9 : b.dist); });
        var cupo = CONFIG.nitidasMax, nitidas = 0;
        for (i = 0; i < lista.length; i++) {
          var cp = lista[i], n = cp.partes.nit, d = cp.dist == null ? Infinity : cp.dist;
          if (n.dormida) continue;                                   /* foto suelta por la carga por zonas */
          var quiere = i < cupo && d < CONFIG.distanciaNitida;
          var conserva = i < cupo + 4 && d < CONFIG.distanciaBorrosa;
          if (n.alta) { if (!conserva) bajar(cp); else nitidas++; }
          else if (quiere && !n.pidiendo && !pidiendo && n.fallo < 2 && cp.el.object3D.visible) subir(cp);
        }
      },
      liberar: function (partes) { var n = partes && partes.nit; if (!n) return; partes.nit = null; soltar(n.alta); soltar(n.baja); if (n.mini) { try { n.mini.dispose(); } catch (e) {} n.mini = null; } }
    };
  })(); S3D.Nitidez = Nitidez;

  // Reduce la imagen al tamaño útil en 3D y la decodifica fuera del frame
  function reducirImagen(img, max) {
    var w = img.naturalWidth, h = img.naturalHeight; max = max || CONFIG.texturaMax;
    if (Math.max(w, h) <= max) return img;
    var k = max / Math.max(w, h);
    var cv = document.createElement('canvas');
    cv.width = Math.round(w * k); cv.height = Math.round(h * k);
    var c = cv.getContext('2d');
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    c.drawImage(img, 0, 0, cv.width, cv.height);
    return cv;
  }

  /* ----------------------------------------------------------------------
     VÍA RÁPIDA: un "ayudante" (Web Worker) descarga, decodifica, reduce y
     voltea cada foto en un hilo aparte, y la entrega lista para la tarjeta
     de video. Antes todo eso se hacía en el hilo principal y la sala se
     trababa un momento por cada foto grande. Si el navegador no lo soporta
     (se comprueba una vez), se usa la vía anterior, que sigue intacta.
     ---------------------------------------------------------------------- */
  /* VÍA DIRECTA (noviembre 2026): si el navegador lo permite (se prueba una vez dentro del ayudante), la foto se
     decodifica y se reduce con createImageBitmap YA VOLTEADA, SIN PREMULTIPLICAR y SIN CONVERSIÓN DE COLOR, que es
     justo como la pide la tarjeta de video. Así Chrome la copia directo al subirla. Con la vía anterior (lienzo del
     ayudante) la foto llegaba premultiplicada y en la tarjeta: al subirla, el navegador la tenía que regresar,
     convertir y volver a subir EN EL HILO PRINCIPAL, y eso era un cuadro trabado por cada foto al entrar a una
     sección. También sale de aquí la miniatura borrosa de 32 px (antes se dibujaba en el hilo principal). */
  var CODIGO_AYUDANTE =
    'var OP={premultiplyAlpha:"none",colorSpaceConversion:"none"},DIRECTA=false;' +
    'function op(x){var o={premultiplyAlpha:"none",colorSpaceConversion:"none"};for(var k in x)o[k]=x[k];return o;}' +
    /* prueba: arriba rojo, abajo azul; volteada y agrandada, arriba debe quedar el azul */
    'function probarDirecta(){try{var c=new OffscreenCanvas(2,2),x=c.getContext("2d");x.fillStyle="#f00";x.fillRect(0,0,2,1);x.fillStyle="#00f";x.fillRect(0,1,2,1);' +
      'return c.convertToBlob({type:"image/png"}).then(function(bl){return createImageBitmap(bl,OP);}).then(function(b0){' +
      'return createImageBitmap(b0,op({imageOrientation:"flipY",resizeWidth:4,resizeHeight:4,resizeQuality:"high"})).then(function(b1){b0.close();' +
      'var ok=b1.width===4&&b1.height===4,c2=new OffscreenCanvas(4,4),x2=c2.getContext("2d");x2.drawImage(b1,0,0);var p=x2.getImageData(1,0,1,1).data;b1.close();' +
      'return ok&&p[2]>200&&p[0]<60;});}).catch(function(){return false;});}catch(e){return Promise.resolve(false);}}' +
    'function directa(blob,d){return createImageBitmap(blob,OP).then(function(b0){var w=b0.width,h=b0.height,k=Math.min(1,d.max/Math.max(w,h)),' +
      'W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k)),m=32/Math.max(w,h),mw=Math.max(1,Math.round(w*m)),mh=Math.max(1,Math.round(h*m));' +
      'return Promise.all([createImageBitmap(b0,op({imageOrientation:"flipY",resizeWidth:W,resizeHeight:H,resizeQuality:"high"})),' +
      'd.mini?createImageBitmap(b0,op({imageOrientation:"flipY",resizeWidth:mw,resizeHeight:mh,resizeQuality:"medium"})):null]).then(function(r){b0.close();' +
      'var t=[r[0]];if(r[1])t.push(r[1]);self.postMessage({id:d.id,ok:true,bitmap:r[0],mini:r[1],w:w,h:h,directa:true},t);});});}' +
    'function lienzo(blob,d){return createImageBitmap(blob).then(function(im){var w=im.width,h=im.height,k=Math.min(1,d.max/Math.max(w,h)),' +
      'W=Math.max(1,Math.round(w*k)),H=Math.max(1,Math.round(h*k));' +
      'var c=new OffscreenCanvas(W,H),x=c.getContext("2d");' +
      'x.imageSmoothingEnabled=true;x.imageSmoothingQuality="high";' +
      'x.translate(0,H);x.scale(1,-1);x.drawImage(im,0,0,W,H);if(im.close)im.close();' +   /* volteada: como la espera la tarjeta de video */
      'var o=c.transferToImageBitmap();self.postMessage({id:d.id,ok:true,bitmap:o,w:w,h:h},[o]);});}' +
    'self.onmessage=function(e){var d=e.data;' +
    'if(d.probar){try{var c0=new OffscreenCanvas(2,2);c0.getContext("2d").fillRect(0,0,1,1);var b0=c0.transferToImageBitmap();' +
      'probarDirecta().then(function(si){DIRECTA=si;self.postMessage({id:d.id,ok:typeof createImageBitmap==="function"&&typeof fetch==="function",bitmap:b0,directa:si},[b0]);});}' +
      'catch(x){self.postMessage({id:d.id,ok:false});}return;}' +
    'fetch(d.url,{mode:"cors",credentials:"same-origin"})' +
    '.then(function(r){if(!r.ok)throw new Error("HTTP "+r.status);return r.blob();})' +
    '.then(function(b){return DIRECTA?directa(b,d).catch(function(){return lienzo(b,d);}):lienzo(b,d);})' +
    '.catch(function(err){self.postMessage({id:d.id,ok:false,error:String(err&&err.message||err)});});};';

  var ayudante = null, ayudanteListo = null, trabajos = {}, sigTrabajo = 1;
  function pedirAyudante(datos) {
    return new Promise(function (ok, mal) {
      var id = sigTrabajo++;
      trabajos[id] = { ok: ok, mal: mal };
      datos.id = id;
      ayudante.postMessage(datos);
    });
  }
  function soportaBitmap() {
    if (ayudanteListo) return ayudanteListo;
    ayudanteListo = new Promise(function (resolver) {
      var terminado = false;
      var fin = function (si) {
        if (terminado) return; terminado = true;
        if (!si && ayudante) { try { ayudante.terminate(); } catch (e) {} ayudante = null; }
        resolver(si);
      };
      try {
        if (!window.Worker || !window.OffscreenCanvas || !window.createImageBitmap || !window.Blob || !window.URL) { fin(false); return; }
        var dir = URL.createObjectURL(new Blob([CODIGO_AYUDANTE], { type: 'text/javascript' }));
        ayudante = new Worker(dir);
        ayudante.onmessage = function (e) {
          var d = e.data || {}, t = trabajos[d.id];
          if (!t) return;
          delete trabajos[d.id];
          if (d.ok) t.ok(d); else t.mal(new Error(d.error || 'sin soporte'));
        };
        ayudante.onerror = function () {          /* el ayudante falló: todo lo pendiente pasa a la vía anterior */
          var ids = Object.keys(trabajos);
          ids.forEach(function (id) { var t = trabajos[id]; delete trabajos[id]; t.mal(new Error('ayudante')); });
          fin(false);
        };
        setTimeout(function () { fin(false); }, 4000);
        pedirAyudante({ probar: true }).then(function (d) {
          if (d.bitmap && d.bitmap.close) d.bitmap.close();
          fin(true);
        }, function () { fin(false); });
      } catch (e) { fin(false); }
    });
    return ayudanteListo;
  }

  function fuenteBitmap(url, max) {
    if (!ayudante) return Promise.reject(new Error('sin ayudante'));
    var absoluta = new URL(url, window.location.href).href;
    return pedirAyudante({ url: absoluta, max: max || CONFIG.texturaMax, mini: CONFIG.miniaturaBorrosa !== false && (max || 0) <= CONFIG.texturaBaja }).then(function (d) {
      return { bitmap: d.bitmap, mini: d.mini || null, directa: !!d.directa, ratio: d.w / d.h || 4 / 3 };
    });
  }

  function fuenteClasica(url, max) {
    return cargarImagen(url).then(function (img) {
      var decodificar = img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      return decodificar.then(function () {
        return { imagen: reducirImagen(img, max), original: img, ratio: img.naturalWidth / img.naturalHeight || 4 / 3 };
      });
    });
  }

  // Descarga y prepara una foto. Se recuerda por dirección: lo que se adelantó
  // mientras llegaba el edificio no se vuelve a descargar.
  var fuentes = {};
  function prepararFuente(url, max) {
    max = max || CONFIG.texturaBaja;
    if (esReservada(url)) max = 48;                       /* resguardada: nunca se descarga grande a la tarjeta */
    var clave = max + '|' + url;
    if (fuentes[clave]) return fuentes[clave];
    fuentes[clave] = soportaBitmap().then(function (si) {
      if (!si) return fuenteClasica(url, max);
      return fuenteBitmap(url, max).catch(function () { return fuenteClasica(url, max); });
    });
    return fuentes[clave];
  }

  /* PRECARGA: se adelanta la descarga y decodificación (en el ayudante, sin tocar el hilo principal ni la tarjeta
     de video) de las fotos de la sección a la que te acercas. Si no llegas a entrar en 40 s, se sueltan. */
  function precargarFuente(url, max) {
    max = max || CONFIG.texturaBaja;
    if (esReservada(url)) max = 48;
    var clave = max + '|' + url;
    if (fuentes[clave]) return fuentes[clave];
    var pr = prepararFuente(url, max);
    setTimeout(function () {
      if (fuentes[clave] !== pr) return;                  /* ya se usó (cargarTextura la quita) */
      delete fuentes[clave];
      pr.then(function (f) { if (f && !f.usos) { if (f.bitmap && f.bitmap.close) f.bitmap.close(); if (f.mini && f.mini.close) f.mini.close(); f.bitmap = f.mini = null; } }, function () {});
    }, 40000);
    return pr;
  }
  S3D.precargarFuente = precargarFuente;

  function cargarTextura(url, max) {
    max = max || CONFIG.texturaBaja;
    var reservada = esReservada(url);
    if (reservada) max = 48;
    var clave = max + '|' + url;
    return prepararFuente(url, max).then(function (f) {
      delete fuentes[clave];                              // ya no hace falta recordarla
      f.usos = (f.usos || 0) + 1;                         // cuántas texturas comparten esta imagen (para cerrarla al final)
      var tex;
      if (reservada) {                                    /* velada, con su letrero (ver pintarVelada) */
        var fuenteV = f.bitmap || f.imagen, rr = f.ratio || 1.33, WV = rr >= 1 ? 512 : Math.round(512 * rr), HV = rr >= 1 ? Math.round(512 / rr) : 512;
        var cvV = document.createElement('canvas'); cvV.width = WV; cvV.height = HV;
        pintarVelada(cvV.getContext('2d'), fuenteV, WV, HV, !!f.bitmap);
        tex = new THREE.CanvasTexture(cvV);
        if (f.bitmap) tex.flipY = false;                  /* el ayudante la entregó ya volteada: se respeta igual que una foto normal */
      } else if (f.bitmap) {
        tex = new THREE.Texture(f.bitmap);
        tex.flipY = false;                                // la imagen ya viene volteada
        tex.premultiplyAlpha = false;                     // y sin premultiplicar (vía directa): se copia tal cual a la tarjeta
      } else {
        tex = f.imagen === f.original ? new THREE.Texture(f.imagen) : new THREE.CanvasTexture(f.imagen);
      }
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = S3D.RECURSOS.maxAniso;
      tex.needsUpdate = true;
      tex.userData.fuente = f;
      return { tex: tex, ratio: f.ratio };
    }).catch(function () {
      delete fuentes[clave];
      console.warn('[Sala 3D] No se pudo cargar la imagen:', url);
      return { tex: texturaNoDisponible(), ratio: 4 / 3 };
    });
  }
});