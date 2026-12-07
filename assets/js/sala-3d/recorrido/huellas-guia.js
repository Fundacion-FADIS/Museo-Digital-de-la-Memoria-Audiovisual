/* recorrido/huellas-guia.js
   HUELLAS GUÍA (de sección en sección)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 10273–13472).
   Comparte con otros archivos: Huellas.
   Usa de otros archivos: plantilla, actividad, limpiarTexto, nombreYApellido, esPersonaje, numeroSala, envolverTexto, mostrarObjetivo, mostrarAviso, texturaCanvas, sinRaycast, salaSecuencial, zonaDeSeccion, zonasConNombre, sectoresDeSala, rayoNuevo, nombreEvento, maquetaDeSeccion, irAObra, miniaturaDe, pocoMovimiento, pausarJugador, CONFIG, DEPURAR, FUENTES, ESTA_TACTIL, Museo, Sonido, Recorrido, RayoRapido, Progreso, MAQUETAS_GUIA, Rumbo.
   Se leen siempre al día desde S3D: A11Y, RECURSOS, Voz, SalaViva.
*/
SalaPartes.parte('recorrido/huellas-guia', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto,
      nombreYApellido = S3D.nombreYApellido, esPersonaje = S3D.esPersonaje, numeroSala = S3D.numeroSala,
      envolverTexto = S3D.envolverTexto, mostrarObjetivo = S3D.mostrarObjetivo,
      mostrarAviso = S3D.mostrarAviso, texturaCanvas = S3D.texturaCanvas, sinRaycast = S3D.sinRaycast,
      salaSecuencial = S3D.salaSecuencial, zonaDeSeccion = S3D.zonaDeSeccion,
      zonasConNombre = S3D.zonasConNombre, sectoresDeSala = S3D.sectoresDeSala, rayoNuevo = S3D.rayoNuevo,
      nombreEvento = S3D.nombreEvento, maquetaDeSeccion = S3D.maquetaDeSeccion, irAObra = S3D.irAObra,
      miniaturaDe = S3D.miniaturaDe, pocoMovimiento = S3D.pocoMovimiento, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL,
      Museo = S3D.Museo, Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, RayoRapido = S3D.RayoRapido,
      Progreso = S3D.Progreso, MAQUETAS_GUIA = S3D.MAQUETAS_GUIA, Rumbo = S3D.Rumbo;

  /* ======================================================================
     HUELLAS GUÍA (de sección en sección)
     Pisadas en el piso que te llevan a la SEMBLANZA de la sección que toca.
     Ya dentro de la sección se apagan y la flecha de arriba guía obra por obra.

     Cómo funciona por dentro (pensado para que sea estable y ligero):
     1. PLANO: con las colisiones se hace una cuadrícula de 35 cm de la sala y se mide
        a qué distancia está cada casilla del muro más cercano. Solo se camina por donde
        cabe una persona (el radio del caminante); el camino prefiere el centro de los pasillos.
     2. CAMPO DE DISTANCIAS: una sola vez por destino se calcula, desde la semblanza,
        cuánto se camina desde CUALQUIER punto de la sala. Después, seguir el camino desde
        donde estés es casi gratis (bajar por el campo), sin recalcular rutas al caminar.
     3. PISADAS ANCLADAS AL PISO: cada pisada está a una distancia fija de la semblanza
        (1 m, 1.8 m, 2.6 m…), así que NO se deslizan contigo: las que pisas se desvanecen
        detrás de ti y aparecen nuevas al fondo, como un rastro de verdad.
     4. ZONAS: "estar dentro de una sección" se mide caminando (no en línea recta):
        una sección al otro lado de un muro no cuenta como cerca.
     5. Se dibujan todas las pisadas en una sola llamada a la tarjeta de video (instancias)
        y la altura del piso se mide con un rayo por pisada, repartido entre cuadros.
     6. Sin camino posible (por ejemplo, en una zona cerrada) las huellas no inventan
        uno a través de los muros: se ocultan y queda la flecha.
     ====================================================================== */
  var Huellas = (function () {
    var G = 0.35;                           /* casilla del plano (m) */
    var PASO = 0.8, LADO = 0.2, VISTA = 11, SLOTS = 20, ZONA = 3.2, LLEGADA = 1.5;
    var rej = null, rejVer = -1, escena = null, grupo = null, tex = null, texModo = '';
    var texPolvo = null, texAroF = null, texAroG = null, aroF = null, aroG = null, aroClave = '';
    var mallaH = null, mallaP = null, matTmp = null, qTmp = null, eTmp = null, sTmp = null, pTmp = null, cTmp = null;
    var vP = null, vO = null, vD = null;
    var secAviso = null, tAviso = 0;
    var SEC = null, secN = -1, saltadas = {}, saltVer = 0, dentroDe = null, ultPos = null;
    var campo = null, zonas = {}, ruta = null, Ljug = Infinity;
    var metaFija = null;   /* sección sin semblanza: la obra a la que llevan las huellas (no cambia a cada paso) */
    var pisadas = {}, libres = [], colaPiso = [];
    var suave = false, ultSonido = 0, tramoVoz = 0, marcasVer = '', marcas = {};
    var vis = false, ultCalc = 0, ultMov = -1e9, pAnt = null, ultT = 0, desde = null, metaEl = null, primeraVez = true;
    var ola = null, OLA_PASO = 360;     /* "caminante invisible": una pisada se reaviva tras otra, de ti hacia la sección */
    var entrada0 = true, ultPulso = -1e9, AROCERCA = 4.5, aroSale = 0, aroNace = 0, aroFin = 0, aroSec = 1, aroVis = false, aroYaw = 0, aroGiro = 0, aroX = 0, aroZ = 0, aroY = 0;

    function nombreDe(el) { return el ? limpiarTexto(el.__obra.item.titulo || el.__obra.item.nombre).replace(/\.$/, '') : ''; }
    function esRetratoEl(el) { return el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item); }
    function secciones() {
      var obras = Museo.obras || [];
      if (SEC && secN === obras.length + MAQUETAS_GUIA.length * 10000) return SEC;
      var m = {}, orden = [], v = new THREE.Vector3();
      obras.forEach(function (el) {
        if (!el || !el.__obra || !el.object3D) return;
        var n = el.__obra.seccion || 1, sc = m[n];
        if (!sc) { sc = m[n] = { num: n, obras: [], personaje: null, cx: 0, cz: 0, r: 0 }; orden.push(n); }
        el.object3D.getWorldPosition(v);
        sc.obras.push({ el: el, x: v.x, z: v.z });
        if (!sc.personaje && esRetratoEl(el)) sc.personaje = el;
      });
      orden.sort(function (a, b) { return a - b; });
      var lista = orden.map(function (n) {
        var sc = m[n];
        sc.obras.forEach(function (o) { sc.cx += o.x; sc.cz += o.z; });
        sc.cx /= sc.obras.length; sc.cz /= sc.obras.length;
        sc.obras.forEach(function (o) { sc.r = Math.max(sc.r, Math.hypot(o.x - sc.cx, o.z - sc.cz)); });
        sc.r = Math.min(9, sc.r + 1.6);                     /* "zona" de la sección */
        sc.nombre = nombreDe(sc.personaje);
        sc.evento = nombreEvento(n);
        /* ANCLA: la pieza donde "para el tren" en el plano y se cuelga el letrero. Con referente es su
           semblanza; en las salas por temas (sin referentes) es la primera obra de la sección */
        sc.ancla = sc.personaje || sc.obras.slice().sort(function (a, b) {
          return ((a.el.__obra.ordenPunto || 0) - (b.el.__obra.ordenPunto || 0));
        })[0].el;                 /* sección sin personaje: su propio nombre (letreros y plano) */
        var mq = maquetaDeSeccion(n);                       /* la maqueta: pieza principal de la sección (se cuenta y se visita primero) */
        if (mq) { mq.object3D.getWorldPosition(v); sc.obras.push({ el: mq, x: v.x, z: v.z }); if (!sc.personaje) sc.personaje = mq; }
        return sc;
      });
      SEC = lista; secN = obras.length + MAQUETAS_GUIA.length * 10000;
      return SEC;
    }
    function pendientes(sc) { var k = 0; sc.obras.forEach(function (o) { if (!Progreso.visto(o.el.__obra.item)) k++; }); return k; }
    /* LA SECCIÓN DONDE ESTÁS (en cualquier sala): si entras a una sección que tiene algo sin ver, la meta es ESA
       sección, aunque no sea la que seguía en el recorrido. Si sales y entras a otra, pasa a la otra; si regresas,
       retoma la de antes donde se quedó. Se mide con la distancia CAMINANDO a sus obras (no a través de los muros). */
    var iJug = -1, aquiSec = null;
    function seccionAqui() {
      if (iJug < 0 || !rej) return null;
      var L = secciones();
      var zA = aquiSec && L.indexOf(aquiSec) >= 0 ? zona(aquiSec) : null;
      if (zA && pendientes(aquiSec) && zA[iJug] <= ZONA + 0.8) return aquiSec;   /* margen en la orilla */
      var mejor = null, dm = Infinity;
      for (var k = 0; k < L.length; k++) {
        if (!pendientes(L[k])) continue;
        var zk = zona(L[k]); if (!zk) continue;                        /* todavía calculándose */
        var d = zk[iJug];
        if (d <= ZONA && d < dm) { dm = d; mejor = L[k]; }
      }
      aquiSec = mejor;
      return mejor;
    }
    /* la primera obra sin ver de una sección, en el ORDEN DE VISITA (semblanza o maqueta → video → fotos y placas) */
    var PRIO_VISITA = { maqueta: -1, personaje: 0, video: 1, cuadro: 2 };
    function primeraPendiente(sc) {
      /* si la sección tiene su recepción con la introducción y no la has leído, esa va primero */
      try {
        var cas = S3D.Cartas && S3D.Cartas.guia ? S3D.Cartas.guia() : [];
        for (var c = 0; c < cas.length; c++) if (cas[c].__obra.seccion === sc.num && !Progreso.visto(cas[c].__obra.item)) return cas[c];
      } catch (e) {}
      var L = sc.obras.filter(function (o) { return !Progreso.visto(o.el.__obra.item); }).map(function (o) { return o.el; });
      if (L.some(function (el) { return el.__obra.ordenAMano; })) { L.sort(function (a, b) { return (a.__obra.ordenPunto || 0) - (b.__obra.ordenPunto || 0); }); return L[0] || null; }   /* orden a mano (data.js → ordenPuntos): lugar por lugar */
      L.sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return ((S3D.prioVisita(PRIO_VISITA, x.tipoPunto) != null ? S3D.prioVisita(PRIO_VISITA, x.tipoPunto) : 2) - (S3D.prioVisita(PRIO_VISITA, y.tipoPunto) != null ? S3D.prioVisita(PRIO_VISITA, y.tipoPunto) : 2)) ||
               ((x.ordenPunto || 0) - (y.ordenPunto || 0));
      });
      return L[0] || null;
    }
    function seccionMeta() {
      var aqui = seccionAqui();
      if (aqui) return aqui;                                  /* estás dentro de una sección con pendientes: esa manda */
      var L = secciones(), i;
      for (i = 0; i < L.length; i++) if (!saltadas[L[i].num] && pendientes(L[i])) return L[i];
      for (i = 0; i < L.length; i++) if (pendientes(L[i])) {            /* solo quedan las saltadas: volver a ellas */
        saltadas = {}; saltVer++; return L[i];
      }
      return null;
    }
    function siguienteDe(sc) {
      var L = secciones();
      for (var i = 0; i < L.length; i++) if (L[i] !== sc && !saltadas[L[i].num] && pendientes(L[i]) && L[i].num > sc.num) return L[i];
      return null;
    }
    function quieta() { return pocoMovimiento() || !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }

    function pisoY() {
      var j = document.getElementById('player'), c = j && j.getAttribute('caminante');
      if (c && c.alturaSuelo != null && !isNaN(+c.alturaSuelo)) return +c.alturaSuelo;
      return j ? j.object3D.position.y - 1.6 : 0;
    }
    /* Altura REAL del piso bajo un punto: se mide con un rayo hacia abajo contra el edificio
       (el piso del modelo puede estar más arriba que el "alturaSuelo" del caminante). */
    var rayoPiso = null, vAbajo = null, vDesde = null, pisoCache = null;
    var pisoMem = new Map();
    function pisoReal(x, z, techo) {
      var clave = Math.round(x / 0.7) + ':' + Math.round(z / 0.7) + ':' + Math.round(techo);
      if (pisoMem.has(clave)) return pisoMem.get(clave);
      var r = pisoRealRayo(x, z, techo);
      /* SIN HUELLAS GIGANTES: si la huella cae bajo la orilla de una vitrina o un mueble, el rayo chocaba con su
         tapa y la huella quedaba flotando casi a la altura de los ojos (se veía enorme y dorada). Un piso más de
         35 cm arriba del tuyo no es piso: se mide otra vez desde abajo del mueble y, si no, se usa el tuyo. */
      /* dic. 2026: la referencia es el piso donde de verdad caminas (alturaSuelo del caminante), NO otro rayo: antes era
         pisoCache, que se medía desde tus ojos; parada junto a un atril, ese rayo pegaba en su tapa inclinada, la «altura
         de tu piso» quedaba en el atril y TODAS las huellas salían flotando frente a la cara, gigantes. */
      var ref = pisoY();
      if (r != null && (r > ref + 0.35 || r < ref - 1.5)) {
        var r2 = pisoRealRayo(x, z, ref + 0.3);
        r = r2 != null && Math.abs(r2 - ref) < 0.6 ? r2 : ref;
      }
      if (pisoMem.size > 8000) pisoMem.clear();
      pisoMem.set(clave, r);
      return r;
    }
    /* tu piso medido con rayo solo vale si está cerca del piso del caminante (el del modelo puede ir unos cm más arriba;
       la tapa de un mueble va más de 1 m arriba) */
    function pisoSano(y) { var b = pisoY(); return y > b - 0.8 && y < b + 0.8 ? y : b; }
    function pisoRealRayo(x, z, techo) {
      if (RayoRapido.listo()) { var hr = RayoRapido.lanzar(x, techo, z, 0, -1, 0, techo - pisoY() + 3); return hr ? hr.point.y : null; }
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return null;
      rayoPiso = rayoPiso || rayoNuevo(); vAbajo = vAbajo || new THREE.Vector3(0, -1, 0); vDesde = vDesde || new THREE.Vector3();
      vDesde.set(x, techo, z); rayoPiso.set(vDesde, vAbajo); rayoPiso.near = 0; rayoPiso.far = techo - pisoY() + 3;
      var g;
      try { g = rayoPiso.intersectObject(o3, true); } catch (e) { return null; }
      for (var i = 0; i < g.length; i++) {
        var mat = Array.isArray(g[i].object.material) ? g[i].object.material[0] : g[i].object.material;
        if (mat && mat.visible === false) continue;
        return g[i].point.y;
      }
      return null;
    }

    /* ---------- 1. PLANO ---------- */
    function radioCaminante() {
      var j = document.getElementById('player'), c = j && j.getAttribute('caminante');
      var r = c && +c.radio;
      return Math.max(0.3, Math.min(0.55, (r || 0.6) * 0.7));
    }
    function altoCabeza() {
      var j = document.getElementById('player'), c = j && j.getAttribute('caminante');
      var ojos = (c && +c.alturaOjos) || 3.2;
      return Math.max(2, Math.min(3.9, ojos * 0.85 + 0.15));   /* hasta el pecho, como choca el visitante (rodilla, cadera, pecho) */
    }
    function construir(sis) {
      var n = sis.nTri, tri = sis.tri, vivo = sis.vivo;
      if (!n || !tri) return null;
      var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, t, o, k;
      for (t = 0; t < n; t++) {
        if (!vivo[t]) continue; o = t * 9;
        for (k = 0; k < 9; k += 3) {
          var x = tri[o + k], z = tri[o + k + 2];
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z;
        }
      }
      if (!isFinite(x0)) return null;
      x0 -= 2; z0 -= 2; x1 += 2; z1 += 2;
      G = 0.35;
      var W = Math.ceil((x1 - x0) / G), H = Math.ceil((z1 - z0) / G);
      if (W * H > 400000) { G = Math.sqrt((x1 - x0) * (z1 - z0) / 400000); W = Math.ceil((x1 - x0) / G); H = Math.ceil((z1 - z0) / G); }
      /* dic. 2026: la franja llega hasta la CABEZA (antes solo hasta ~1 m): las vitrinas de pared que empiezan a la
         altura del pecho, las vitrinas de mesa sobre patas y lo que cuelga a la altura de la cara ya cuentan como
         estorbo, y el camino (huellas, recorrido y gente que camina) las rodea en vez de pasar por debajo */
      var N = W * H, lleno = new Uint8Array(N), y0 = pisoCache != null ? pisoCache : pisoY(), ya = y0 + 0.25, yb = y0 + altoCabeza();
      /* dic. 2026: MUROS DEL PLANO aparte de lo que estorba al caminar: las plantas de afuera chocan (las huellas las rodean)
         pero no se dibujan en los mapas, que muestran solo la estructura */
      var ocultos = sis.ocultosMapa ? sis.ocultosMapa() : null, muro = ocultos ? new Uint8Array(N) : lleno, enMuro = true;
      /* dic. 2026: los MUEBLES (vitrinas, maquetas, mamparas…) se guardan aparte para que el camino nunca se les pegue */
      var muebT = sis.mueblesMapa ? sis.mueblesMapa() : null, mueble = new Uint8Array(N), enMueble = false;
      function marcar(ax, az, bx, bz) {
        var L = Math.hypot(bx - ax, bz - az), pasos = Math.max(1, Math.ceil(L / (G * 0.45)));
        for (var s = 0; s <= pasos; s++) {
          var f = s / pasos, ix = Math.floor((ax + (bx - ax) * f - x0) / G), iz = Math.floor((az + (bz - az) * f - z0) / G);
          if (ix >= 0 && iz >= 0 && ix < W && iz < H) { lleno[iz * W + ix] = 1; if (enMuro) muro[iz * W + ix] = 1; if (enMueble) mueble[iz * W + ix] = 1; }
        }
      }
      for (t = 0; t < n; t++) {
        if (!vivo[t]) continue; o = t * 9;
        var ymin = Math.min(tri[o + 1], tri[o + 4], tri[o + 7]), ymax = Math.max(tri[o + 1], tri[o + 4], tri[o + 7]);
        if (ymax < ya || ymin > yb) continue;            /* solo lo que estorba a la altura de una persona */
        enMuro = !ocultos || !ocultos[t]; enMueble = !!(muebT && muebT[t]);
        marcar(tri[o], tri[o + 2], tri[o + 3], tri[o + 5]);
        marcar(tri[o + 3], tri[o + 5], tri[o + 6], tri[o + 8]);
        marcar(tri[o + 6], tri[o + 8], tri[o], tri[o + 2]);
      }
      /* distancia al muro más cercano (dos pasadas, 8 vecinos) */
      var dm = new Float32Array(N), INF = 1e9, ix, iz, i;
      for (i = 0; i < N; i++) dm[i] = lleno[i] ? 0 : INF;
      var D1 = G, D2 = G * 1.4142;
      for (iz = 0; iz < H; iz++) for (ix = 0; ix < W; ix++) {
        i = iz * W + ix; if (!dm[i]) continue;
        var v = dm[i];
        if (ix > 0 && dm[i - 1] + D1 < v) v = dm[i - 1] + D1;
        if (iz > 0) {
          if (dm[i - W] + D1 < v) v = dm[i - W] + D1;
          if (ix > 0 && dm[i - W - 1] + D2 < v) v = dm[i - W - 1] + D2;
          if (ix < W - 1 && dm[i - W + 1] + D2 < v) v = dm[i - W + 1] + D2;
        }
        dm[i] = v;
      }
      for (iz = H - 1; iz >= 0; iz--) for (ix = W - 1; ix >= 0; ix--) {
        i = iz * W + ix; if (!dm[i]) continue;
        var u = dm[i];
        if (ix < W - 1 && dm[i + 1] + D1 < u) u = dm[i + 1] + D1;
        if (iz < H - 1) {
          if (dm[i + W] + D1 < u) u = dm[i + W] + D1;
          if (ix < W - 1 && dm[i + W + 1] + D2 < u) u = dm[i + W + 1] + D2;
          if (ix > 0 && dm[i + W - 1] + D2 < u) u = dm[i + W - 1] + D2;
        }
        dm[i] = u;
      }
      /* dónde cabe una persona (estricto) y dónde al menos no hay muro (suelto) */
      var R = radioCaminante(), ancho = new Uint8Array(N), medio = new Uint8Array(N), suelto = new Uint8Array(N), ultimo = new Uint8Array(N);
      var dmM = distanciaA(mueble, W, H, G);
      for (i = 0; i < N; i++) {
        var lejosMueble = dmM[i] >= R;                      /* junto a una vitrina siempre cabe una persona completa */
        ultimo[i] = lleno[i] ? 0 : 1; suelto[i] = ultimo[i] && lejosMueble ? 1 : 0;
        ancho[i] = dm[i] >= R ? 1 : 0; medio[i] = dm[i] >= R * 0.5 && lejosMueble ? 1 : 0;
      }
      /* niveles: primero donde cabe holgado; si una puerta angosta deja algo sin conexión, se afloja SOLO junto a los
         muros (nunca junto a una vitrina ni a través de nada). El último nivel (sin muro) queda por si una vitrina
         casi tapa un paso: aun así nunca se atraviesa nada */
      return { x0: x0, z0: z0, W: W, H: H, N: N, lleno: lleno, muro: muro, mueble: mueble, dm: dm, dmM: dmM, ancho: ancho, suelto: suelto, niveles: [ancho, medio, suelto, ultimo] };
    }
    function distanciaA(m, W, H, G) {
      var N = W * H, d = new Float32Array(N), INF = 1e9, D1 = G, D2 = G * 1.4142, ix, iz, i, v;
      for (i = 0; i < N; i++) d[i] = m[i] ? 0 : INF;
      for (iz = 0; iz < H; iz++) for (ix = 0; ix < W; ix++) {
        i = iz * W + ix; if (!d[i]) continue; v = d[i];
        if (ix > 0 && d[i - 1] + D1 < v) v = d[i - 1] + D1;
        if (iz > 0) { if (d[i - W] + D1 < v) v = d[i - W] + D1; if (ix > 0 && d[i - W - 1] + D2 < v) v = d[i - W - 1] + D2; if (ix < W - 1 && d[i - W + 1] + D2 < v) v = d[i - W + 1] + D2; }
        d[i] = v;
      }
      for (iz = H - 1; iz >= 0; iz--) for (ix = W - 1; ix >= 0; ix--) {
        i = iz * W + ix; if (!d[i]) continue; v = d[i];
        if (ix < W - 1 && d[i + 1] + D1 < v) v = d[i + 1] + D1;
        if (iz < H - 1) { if (d[i + W] + D1 < v) v = d[i + W] + D1; if (ix < W - 1 && d[i + W + 1] + D2 < v) v = d[i + W + 1] + D2; if (ix > 0 && d[i + W - 1] + D2 < v) v = d[i + W - 1] + D2; }
        d[i] = v;
      }
      return d;
    }
    function idx(x, z) {
      var ix = Math.floor((x - rej.x0) / G), iz = Math.floor((z - rej.z0) / G);
      return ix < 0 || iz < 0 || ix >= rej.W || iz >= rej.H ? -1 : iz * rej.W + ix;
    }
    function cx(i) { return rej.x0 + (i % rej.W + 0.5) * G; }
    function cz(i) { return rej.z0 + (((i / rej.W) | 0) + 0.5) * G; }
    /* la casilla transitable más cercana (por si el punto cae junto a un muro) */
    function soltar(i, ok) {
      if (i < 0) return -1;
      if (ok[i]) return i;
      var W = rej.W, x = i % W, z = (i / W) | 0;
      for (var r = 1; r <= 8; r++) for (var dz = -r; dz <= r; dz++) for (var dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        var nx = x + dx, nz = z + dz;
        if (nx >= 0 && nz >= 0 && nx < W && nz < rej.H && ok[nz * W + nx]) return nz * W + nx;
      }
      return -1;
    }

    /* ---------- 2. CAMPO DE DISTANCIAS (Dijkstra desde una o varias casillas) ---------- */
    var hI = [], hD = [];
    function hMeter(i, d) {
      hI.push(i); hD.push(d); var k = hI.length - 1;
      while (k > 0) { var p = (k - 1) >> 1; if (hD[p] <= d) break; hI[k] = hI[p]; hD[k] = hD[p]; k = p; }
      hI[k] = i; hD[k] = d;
    }
    function hSacar() {
      var top = hI[0], li = hI.pop(), ld = hD.pop(), n = hI.length;
      if (n) {
        var k = 0;
        for (;;) {
          var l = 2 * k + 1, r = l + 1, m = -1, md = ld;
          if (l < n && hD[l] < md) { m = l; md = hD[l]; }
          if (r < n && hD[r] < md) { m = r; md = hD[r]; }
          if (m < 0) break;
          hI[k] = hI[m]; hD[k] = hD[m]; k = m;
        }
        hI[k] = li; hD[k] = ld;
      }
      return top;
    }
    var VEC = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    /* RENDIMIENTO: "parar" (opcional) dice cuándo ya se tiene lo necesario: al llegar a esa casilla
       (o a una marcada) se sigue solo un poco más y se termina, en vez de recorrer toda la sala. */
    function dijkstra(fuentes, ok, penal, limite, parar) {
      var W = rej.W, H = rej.H, N = rej.N, d = new Float32Array(N), dm = rej.dm;
      d.fill(Infinity); hI.length = 0; hD.length = 0;
      fuentes.forEach(function (i) { if (i >= 0) { d[i] = 0; hMeter(i, 0); } });
      while (hI.length) {
        var dd = hD[0], i = hSacar();
        if (dd > d[i]) continue;
        if (dd > limite) break;
        if (parar && (i === parar.casilla || (parar.marca && parar.marca[i]))) { limite = Math.min(limite, dd + parar.extra); parar = null; }
        var x = i % W, z = (i / W) | 0;
        for (var k = 0; k < 8; k++) {
          var v = VEC[k], nx = x + v[0], nz = z + v[1];
          if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var j = nz * W + nx;
          if (!ok[j]) continue;
          if (v[2] > 1 && (!ok[z * W + nx] || !ok[nz * W + x])) continue;      /* sin cortar esquinas */
          var c = v[2] * G;
          if (penal && dm[j] < 1.1) c *= 1 + (1.1 - dm[j]) * 1.6;           /* mejor por el centro del pasillo */
          var nd = Math.fround(dd + c);             /* mismo redondeo que el arreglo (si no, se "pierden" casillas) */
          if (nd < d[j]) { d[j] = nd; hMeter(j, nd); }
        }
      }
      return d;
    }

    /* Celdas alrededor de una obra (hasta r metros) */
    function alrededor(x, z, r, fn) {
      var W = rej.W, c0 = idx(x, z); if (c0 < 0) return;
      var R = Math.ceil(r / G), X = c0 % W, Z = (c0 / W) | 0;
      for (var dz = -R; dz <= R; dz++) for (var dx = -R; dx <= R; dx++) {
        var nx = X + dx, nz = Z + dz;
        if (nx < 0 || nz < 0 || nx >= W || nz >= rej.H) continue;
        var j = nz * W + nx, ddx = cx(j) - x, ddz = cz(j) - z, dd = Math.hypot(ddx, ddz);
        if (dd <= r) fn(j, dd, ddx, ddz);
      }
    }
    /* Campo desde la semblanza. El punto de llegada se elige entre las casillas junto a la
       obra a las que SÍ se puede llegar desde donde estás (no en un hueco detrás del muro),
       de preferencia enfrente y a ~1.4 m. Si una puerta angosta corta el paso, se afloja. */
    /* El mismo Dijkstra, pero EN PASOS: se detiene cada tanto para que quien lo llama mida su tiempo.
       Tiene su propio montón (no comparte hI/hD), así otro cálculo en el mismo cuadro no lo descompone. */
    function* dijkstraPasos(fuentes, ok, penal, limite, parar) {
      var W = rej.W, H = rej.H, N = rej.N, d = new Float32Array(N), dm = rej.dm, I = [], D = [], cuenta = 0;
      d.fill(Infinity);
      function meter(i, dd) {
        I.push(i); D.push(dd); var k = I.length - 1;
        while (k > 0) { var p = (k - 1) >> 1; if (D[p] <= dd) break; I[k] = I[p]; D[k] = D[p]; k = p; }
        I[k] = i; D[k] = dd;
      }
      function sacar() {
        var top = I[0], li = I.pop(), ld = D.pop(), n = I.length;
        if (n) {
          var k = 0;
          for (;;) {
            var l = 2 * k + 1, r = l + 1, m = -1, md = ld;
            if (l < n && D[l] < md) { m = l; md = D[l]; }
            if (r < n && D[r] < md) { m = r; md = D[r]; }
            if (m < 0) break;
            I[k] = I[m]; D[k] = D[m]; k = m;
          }
          I[k] = li; D[k] = ld;
        }
        return top;
      }
      fuentes.forEach(function (i) { if (i >= 0) { d[i] = 0; meter(i, 0); } });
      while (I.length) {
        var dd = D[0], i = sacar();
        if (dd > d[i]) continue;
        if (dd > limite) break;
        if (parar && (i === parar.casilla || (parar.marca && parar.marca[i]))) { limite = Math.min(limite, dd + parar.extra); parar = null; }
        var x = i % W, z = (i / W) | 0;
        for (var k = 0; k < 8; k++) {
          var v = VEC[k], nx = x + v[0], nz = z + v[1];
          if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var j = nz * W + nx;
          if (!ok[j]) continue;
          if (v[2] > 1 && (!ok[z * W + nx] || !ok[nz * W + x])) continue;
          var c = v[2] * G;
          if (penal && dm[j] < 1.1) c *= 1 + (1.1 - dm[j]) * 1.6;
          var nd = Math.fround(dd + c);
          if (nd < d[j]) { d[j] = nd; meter(j, nd); }
        }
        if (++cuenta % 1200 === 0) yield;
      }
      return d;
    }
    /* Campo desde la semblanza. El punto de llegada se elige entre las casillas junto a la
       obra a las que SÍ se puede llegar desde donde estás (no en un hueco detrás del muro),
       de preferencia enfrente y a ~1.4 m. Si una puerta angosta corta el paso, se afloja.
       RENDIMIENTO (nov. 2026): al cambiar de obra este cálculo recorre buena parte de la sala y daba tirones de
       hasta 32 ms («Huellas.paso»). Ahora se hace EN PASOS de ~4 ms por cuadro; mientras termina se quedan las
       huellas que ya estaban (en la pantalla de carga se hace de una vez). */
    var marcaObra = null, tareaCampo = null;
    function* campoPasos(el, i) {
      el.object3D.getWorldPosition(vO); el.object3D.getWorldDirection(vD); vD.y = 0;
      if (vD.lengthSq() < 1e-4) vD.set(0, 0, 1); vD.normalize();
      var ox = vO.x, oz = vO.z, nx = vD.x, nz = vD.z;
      for (var n = campo.nivel + 1; n < rej.niveles.length; n++) {
        var ok = rej.niveles[n], yo = soltar(i, ok);
        if (yo < 0) continue;
        /* desde ti solo hasta alcanzar los alrededores de la obra (y un poco más), no toda la sala */
        marcaObra = marcaObra && marcaObra.length === rej.N ? marcaObra : new Uint8Array(rej.N); marcaObra.fill(0);
        alrededor(ox, oz, 2.6, function (j) { marcaObra[j] = 1; });
        var desdeMi = yield* dijkstraPasos([yo], ok, false, 400, { marca: marcaObra, extra: 10 }), mejor = -1, mp = Infinity;
        alrededor(ox, oz, 2.6, function (j, dd, ddx, ddz) {
          if (!ok[j] || !isFinite(desdeMi[j]) || dd < 0.6) return;
          var p = Math.abs(dd - 1.4) + ((ddx * nx + ddz * nz) < 0 ? 1.2 : 0) + (rej.dm[j] < 0.7 ? 0.4 : 0);
          if (p < mp) { mp = p; mejor = j; }
        });
        if (mejor < 0) continue;
        var dCampo = yield* dijkstraPasos([mejor], ok, true, 400, { casilla: yo, extra: 35 });   /* el campo llega hasta ti y 35 m más */
        campo.nivel = n; campo.ok = ok; campo.fx = cx(mejor); campo.fz = cz(mejor); campo.d = dCampo;
        if (isFinite(campo.d[yo])) return yo;
      }
      campo.malo = true;
      return -1;
    }
    /* -2 = todavía calculando (se sigue en el próximo cuadro) */
    function prepararCampo(el, i) {
      if (!campo || campo.el !== el || campo.ver !== rejVer) { campo = { el: el, ver: rejVer, nivel: -1, d: null, ok: null, fx: 0, fz: 0, malo: false }; tareaCampo = null; }
      if (campo.d) { var j0 = soltar(i, campo.ok); if (j0 >= 0 && isFinite(campo.d[j0])) return j0; }
      if (campo.d) { campo.nivel = -1; campo.d = null; }               /* te saliste de lo calculado: se calcula de nuevo desde el principio */
      if (!tareaCampo || tareaCampo.campo !== campo) tareaCampo = { campo: campo, gen: campoPasos(el, i) };
      var cargaC = document.getElementById('carga'), sinPrisa = !!(cargaC && !cargaC.classList.contains('is-lista'));
      var fin = performance.now() + (sinPrisa ? 1e9 : 4), r;
      do { r = tareaCampo.gen.next(); } while (!r.done && performance.now() < fin);
      if (!r.done) return -2;
      tareaCampo = null;
      if (r.value < 0) return -1;
      var j1 = soltar(i, campo.ok);                                    /* te pudiste mover mientras se calculaba */
      return j1 >= 0 && isFinite(campo.d[j1]) ? j1 : r.value;
    }

    /* ---------- 4. ZONAS: distancia CAMINANDO a las obras de cada sección ---------- */
    /* ZONAS EN SEGUNDO PLANO (dic. 2026): antes, al empezar (y cada vez que el plano se rehacía mientras cargaban
       los objetos) se calculaba DE GOLPE la zona de cada sección de la sala: varios Dijkstra en un mismo cuadro,
       tirones de hasta 42 ms al inicio. Ahora se calculan en pasos de ~2.5 ms por cuadro (en la pantalla de carga,
       más), y quien pregunta por una zona que aún no está recibe null: la pregunta se repite al siguiente cuadro. */
    var zonaCola = [], zonaTarea = null;
    function zona(sc) {
      var z = zonas[sc.num];
      if (z && z.ver === rejVer) return z.d;
      if (zonaCola.indexOf(sc) < 0) zonaCola.unshift(sc);              /* la que se pidió va primero */
      return null;
    }
    function avanzarZonas(presupuesto) {
      if (!rej) return;
      var fin = performance.now() + presupuesto;
      while (performance.now() < fin) {
        if (!zonaTarea) {
          var sc = null;
          while (zonaCola.length && !sc) { var c = zonaCola.shift(); if (!(zonas[c.num] && zonas[c.num].ver === rejVer)) sc = c; }
          if (!sc) { var L = secciones(); for (var k = 0; k < L.length && !sc; k++) if (!(zonas[L[k].num] && zonas[L[k].num].ver === rejVer)) sc = L[k]; }
          if (!sc) return;
          var fuentes = [];
          var libreZ = rej.niveles[3] || rej.suelto;        /* la zona mide distancias: basta con no cruzar nada */
          sc.obras.forEach(function (o) { alrededor(o.x, o.z, 1.8, function (j) { if (libreZ[j]) fuentes.push(j); }); });
          zonaTarea = { sc: sc, ver: rejVer, gen: dijkstraPasos(fuentes, libreZ, false, 40) };
        }
        var r = zonaTarea.gen.next();
        if (r.done) { if (zonaTarea.ver === rejVer) zonas[zonaTarea.sc.num] = { ver: rejVer, d: r.value }; zonaTarea = null; }
        else if (zonaTarea.ver !== rejVer) zonaTarea = null;           /* el plano cambió a medio cálculo: se empieza de nuevo */
      }
    }
    function dentroDeZona(sc, i) { var z = zona(sc); return i >= 0 && !!z && z[i] <= ZONA; }

    /* Entrar y salir de las secciones.
       - Dentro de una sección (con su semblanza vista) las huellas descansan y guía la flecha.
       - En cuanto sales de su zona, las huellas llevan YA a la semblanza de la siguiente.
         Si dejaste obras sin ver, un aviso lo dice; la sección queda para el final.
       - Si vuelves a entrar a una sección que dejaste incompleta, se retoma ahí mismo. */
    function vigilarSalida(sc, t, i) {
      if (ultPos && Math.hypot(ultPos[0] - vP.x, ultPos[1] - vP.z) > 4) dentroDe = null;   /* salto (índice, recorrido): no cuenta */
      ultPos = [vP.x, vP.z];
      if (i < 0) return;
      /* ¿volviste a una sección que habías dejado? */
      secciones().forEach(function (o) {
        if (saltadas[o.num] && pendientes(o) && dentroDeZona(o, i) && (!o.personaje || Progreso.visto(o.personaje.__obra.item))) {
          delete saltadas[o.num]; saltVer++; dentroDe = o.num;
        }
      });
      var zS = zona(sc); if (!zS) return;                               /* todavía calculándose: se revisa en el siguiente paso */
      var zd = zS[i];
      if (zd <= ZONA) { if (!sc.personaje || Progreso.visto(sc.personaje.__obra.item)) dentroDe = sc.num; return; }
      if (dentroDe !== sc.num || zd <= ZONA + 0.8) return;          /* un poco de margen en la orilla */
      dentroDe = null;
      var faltan = pendientes(sc);
      if (!faltan) return;
      saltadas[sc.num] = true; saltVer++;
      var sig = seccionMeta();
      /* en porcentaje (sin cifras de obras) y con el texto que corresponde a cada sala:
         sección con persona → «la historia de …»; sección con nombre propio (celebración, tema) → «…»; si no, genérico */
      var pctFalta = Math.max(1, Math.round(faltan / Math.max(1, sc.obras.length) * 100));
      var conPersona = !!(sc.nombre && sc.personaje && !sc.personaje.__esMaqueta);
      var titAviso = conPersona ? 'Aún te falta la historia de ' + sc.nombre : sc.evento ? 'Aún te falta parte de «' + sc.evento + '»' : 'Aún te falta parte de esta sección';
      var sigTxt = sig && sig !== sc ? 'Las huellas te llevan ahora a la Sección ' + sig.num + (sig.nombre && sig.personaje && !sig.personaje.__esMaqueta ? ', con ' + sig.nombre : sig.evento ? ', «' + sig.evento + '»' : '') + '.' : '';
      mostrarAviso('Te falta el ' + pctFalta + ' % de la Sección ' + sc.num + '; puedes volver cuando quieras. ' + sigTxt +
        (ESTA_TACTIL ? ' Toca la flecha de arriba para ir directo.' : ' Pulsa G para ir directo.'),
        7000, { titulo: titAviso, icono: conPersona ? 'persona' : 'lupa' });
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar('Aún te falta el ' + pctFalta + ' por ciento de la sección ' + sc.num + '.');
    }

    /* ---------- Camino desde ti: bajar por el campo y enderezarlo desde la semblanza ---------- */
    function despejado(a, b, ok) {
      var ax = a % rej.W, az = (a / rej.W) | 0, bx = b % rej.W, bz = (b / rej.W) | 0;
      var dx = bx - ax, dz = bz - az, n = Math.max(Math.abs(dx), Math.abs(dz)) * 2;
      for (var s = 1; s < n; s++) {
        var x = Math.round(ax + dx * s / n), z = Math.round(az + dz * s / n);
        if (!ok[z * rej.W + x] || rej.dm[z * rej.W + x] < 0.6) return false;
      }
      return true;
    }
    function trazar(i0) {
      var d = campo.d, ok = campo.ok, W = rej.W, H = rej.H, celdas = [i0], i = i0, pasos = 0;
      while (d[i] > 0 && pasos++ < 4000) {
        var x = i % W, z = (i / W) | 0, mejor = -1, md = d[i];
        for (var k = 0; k < 8; k++) {
          var v = VEC[k], nx = x + v[0], nz = z + v[1];
          if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var j = nz * W + nx;
          if (!ok[j] || d[j] >= md) continue;
          if (v[2] > 1 && (!ok[z * W + nx] || !ok[nz * W + x])) continue;
          md = d[j]; mejor = j;
        }
        if (mejor < 0) break;
        celdas.push(mejor); i = mejor;
      }
      celdas.reverse();                                   /* ahora va de la semblanza hacia ti */
      /* enderezar empezando por la semblanza: así el final del rastro no cambia al caminar */
      var pts = [[campo.fx, campo.fz]], a = 0;
      while (a < celdas.length - 1) {
        var b = a + 1;
        while (b + 1 < celdas.length && despejado(celdas[a], celdas[b + 1], ok)) b++;
        pts.push([cx(celdas[b]), cz(celdas[b])]); a = b;
      }
      pts[pts.length - 1] = [vP.x, vP.z];
      pts = redondear(pts);
      var s = [0];
      for (var q = 1; q < pts.length; q++) s.push(s[q - 1] + Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]));
      return { pts: pts, s: s, L: s[s.length - 1] };
    }
    /* Esquinas redondeadas: en cada vuelta se recorta hasta 0.6 m y se une con una curva
       suave (las pisadas giran poco a poco, como al caminar de verdad) */
    /* ¿la curva pasa holgada? (al redondear una esquina la curva se acerca a lo que rodea: si roza una vitrina o un muro,
       esa esquina se deja en punta) */
    function holgado(x, z) { if (!rej) return true; var i = idx(x, z); return i >= 0 && !rej.lleno[i] && rej.dm[i] >= radioCaminante() * 0.8; }
    function redondear(p) {
      if (p.length < 3) return p;
      var out = [p[0]];
      for (var i = 1; i < p.length - 1; i++) {
        var a = p[i - 1], v = p[i], b = p[i + 1];
        var l1 = Math.hypot(v[0] - a[0], v[1] - a[1]), l2 = Math.hypot(b[0] - v[0], b[1] - v[1]);
        if (l1 < 1e-3 || l2 < 1e-3) { out.push(v); continue; }
        var c1 = Math.min(0.6, l1 * 0.4), c2 = Math.min(0.6, l2 * 0.4);
        var A = [v[0] - (v[0] - a[0]) / l1 * c1, v[1] - (v[1] - a[1]) / l1 * c1], B = [v[0] + (b[0] - v[0]) / l2 * c2, v[1] + (b[1] - v[1]) / l2 * c2];
        var curva = [A];
        for (var k = 1; k < 4; k++) {                    /* curva de Bézier A → v → B */
          var f = k / 4, g = 1 - f;
          curva.push([g * g * A[0] + 2 * g * f * v[0] + f * f * B[0], g * g * A[1] + 2 * g * f * v[1] + f * f * B[1]]);
        }
        curva.push(B);
        var bien = true;
        for (var q = 0; q < curva.length - 1 && bien; q++) for (var m = 0; m <= 3; m++) {
          var u2 = m / 4; if (!holgado(curva[q][0] + (curva[q + 1][0] - curva[q][0]) * u2, curva[q][1] + (curva[q + 1][1] - curva[q][1]) * u2)) { bien = false; break; }
        }
        if (bien) curva.forEach(function (c) { out.push(c); }); else out.push(v);
      }
      out.push(p[p.length - 1]);
      return out;
    }
    /* punto y rumbo (hacia la semblanza) a una distancia dada sobre el camino */
    function enRuta(dist) {
      var p = ruta.pts, s = ruta.s, k = 1;
      while (k < p.length - 1 && s[k] < dist) k++;
      var a = p[k - 1], b = p[k], L = s[k] - s[k - 1] || 1e-6, f = Math.max(0, Math.min(1, (dist - s[k - 1]) / L));
      var ux = (b[0] - a[0]) / L, uz = (b[1] - a[1]) / L;          /* de la semblanza hacia ti */
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, -ux, -uz];
    }

    /* ---------- 3. PISADAS ANCLADAS ---------- */
    function actualizarPisadas(t, entrada) {
      var vista = suave ? 4.6 : VISTA, contraste = document.documentElement.classList.contains('a11y-contraste-alto');
      var fin = Ljug - 1.0, ini = Math.max(LLEGADA - 0.2, fin - vista), quedan = {}, nuevas = [], pisadasAtras = 0;
      var kmin = Math.max(0, Math.ceil((ini - 1.0) / PASO)), kmax = Math.floor((fin - 1.0) / PASO);
      var y = pisoCache != null ? pisoCache : pisoY();
      for (var k = kmin; k <= kmax; k++) {
        var sd = 1.0 + k * PASO, r = enRuta(sd), lado = k % 2 ? 1 : -1;
        /* rumbo promediado entre un poco antes y un poco después: giros suaves en las vueltas */
        var ra = enRuta(Math.max(0, sd - 0.45)), rb = enRuta(Math.min(ruta.L, sd + 0.45));
        var hx = ra[0] - rb[0], hz = ra[1] - rb[1], hl = Math.hypot(hx, hz) || 1; hx /= hl; hz /= hl;
        var azar = Math.sin(k * 12.9898) * 43758.5453; azar -= Math.floor(azar);        /* fijo para cada pisada */
        var x = r[0] - hz * LADO * lado, z = r[1] + hx * LADO * lado, yaw = Math.atan2(-hx, -hz) + (azar - 0.5) * 0.12 + lado * 0.06;
        var p = pisadas[k];
        if (!p) {
          if (!libres.length) continue;
          p = pisadas[k] = { k: k, slot: libres.pop(), x: x, z: z, y: y, yaw: yaw, lado: lado, a: 0, nace: 0, muere: 0, sd: sd, tam: 0.95 + azar * 0.1 };
          nuevas.push(p);
          colaPiso.push(p);
        } else if (Math.hypot(p.x - x, p.z - z) > 0.35 || Math.abs(p.yaw - yaw) > 0.5) { p.x = x; p.z = z; p.yaw = yaw; }   /* el camino cambió de verdad */
        p.muere = 0;
        /* se desvanecen hacia el fondo y junto a ti */
        p.meta = Math.min(1, 0.35 + (fin - sd) / 1.4) * Math.max(0.15, Math.min(1, (sd - ini) / (suave ? 1.6 : 2.6) + 0.15));
        if (suave) p.meta *= 0.45;                                /* dentro de la sección: apenas una pista */
        if (contraste) { p.meta = Math.max(p.meta, suave ? 0.6 : 0.95); p.tam = Math.max(p.tam, 1.25); }   /* baja visión: más grandes y firmes */
        quedan[k] = true;
      }
      /* el rastro aparece pisada por pisada, de ti hacia la sección */
      nuevas.sort(function (a, b) { return b.sd - a.sd; });
      nuevas.forEach(function (p, n) { p.nace = t + (entrada ? n * 110 : n * 40); });
      for (var kk in pisadas) if (!quedan[kk] && !pisadas[kk].muere) {
        pisadas[kk].muere = t;                                     /* las que ya pisaste se desvanecen */
        if (pisadas[kk].sd > fin - 0.3) pisadasAtras++;
      }
      /* al pasar sobre una huella suena muy suave (con el sonido de la sala activo) */
      if (pisadasAtras && !entrada && t - ultMov < 300 && t - ultSonido > 220 && typeof Sonido !== 'undefined' && Sonido.huella) {
        ultSonido = t; Sonido.huella(texModo === 'd');
      }
    }
    function liberar(p) { delete pisadas[p.k]; libres.push(p.slot); }
    function vaciar() { for (var k in pisadas) liberar(pisadas[k]); colaPiso.length = 0; }

    /* ---------- 5. DIBUJO ---------- */
    /* Contorno de una suela de huarache (punta arriba). Se dibuja una vez en un lienzo pequeño. */
    function contornoSuela(c) {
      c.beginPath();
      c.moveTo(82, 18);
      c.bezierCurveTo(120, 18, 130, 66, 125, 108);
      c.bezierCurveTo(121, 148, 106, 168, 106, 200);
      c.bezierCurveTo(106, 248, 94, 272, 75, 272);
      c.bezierCurveTo(53, 272, 44, 250, 46, 214);
      c.bezierCurveTo(48, 178, 38, 150, 37, 108);
      c.bezierCurveTo(36, 58, 46, 18, 82, 18);
      c.closePath();
    }
    function dibujarTextura() {
      var dig = document.documentElement.getAttribute('data-mode') === 'digital';
      var cv = tex ? tex.image : document.createElement('canvas');
      cv.width = 160; cv.height = 288;
      var c = cv.getContext('2d');
      c.clearRect(0, 0, 160, 288);
      /* azar fijo (la textura sale igual cada vez) */
      var semilla = 7; function rnd() { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
      if (!dig) {
        /* ANTIGUO: pisada de huarache ESTAMPADA CON TINTA SEPIA, como un sello en papel viejo.
           La punta lleva más tinta (se lee hacia dónde ir), la orilla se encharca un poco más oscura,
           la tinta tiene granitos sin imprimir y un halo dorado tenue para que se vea en pisos oscuros. */
        c.save(); c.shadowColor = 'rgba(255,214,130,0.95)'; c.shadowBlur = 24; c.fillStyle = 'rgba(255,214,130,0.45)'; contornoSuela(c); c.fill(); c.restore();
        c.save(); c.lineWidth = 12; c.strokeStyle = 'rgba(255,230,170,0.85)'; contornoSuela(c); c.stroke(); c.restore();
        var g = c.createLinearGradient(0, 20, 0, 270);
        g.addColorStop(0, 'rgba(38,18,4,0.98)'); g.addColorStop(0.5, 'rgba(68,38,12,0.94)'); g.addColorStop(1, 'rgba(104,64,24,0.86)');
        c.fillStyle = g; contornoSuela(c); c.fill();
        c.save(); contornoSuela(c); c.clip();
        /* donde el sello no tocó: tejido de la suela y correas sin tinta */
        c.globalCompositeOperation = 'destination-out';
        c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = 2.2;
        for (var k = -300; k < 300; k += 14) { c.beginPath(); c.moveTo(k, 0); c.lineTo(k + 288, 288); c.stroke(); }
        c.strokeStyle = 'rgba(0,0,0,0.9)'; c.lineWidth = 6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(56, 62); c.quadraticCurveTo(80, 112, 106, 62); c.stroke();
        c.beginPath(); c.moveTo(50, 196); c.quadraticCurveTo(76, 186, 104, 196); c.stroke();
        /* granitos de tinta que no pegaron (más hacia el talón, donde se apoya menos) */
        for (var n = 0; n < 260; n++) {
          var gx = 30 + rnd() * 100, gy = 20 + rnd() * 255, gr = 0.6 + rnd() * (gy > 150 ? 2.4 : 1.4);
          c.fillStyle = 'rgba(0,0,0,' + (0.35 + rnd() * 0.5) + ')'; c.beginPath(); c.arc(gx, gy, gr, 0, Math.PI * 2); c.fill();
        }
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(40,20,4,0.9)'; c.beginPath(); c.arc(80, 100, 5.5, 0, Math.PI * 2); c.fill();   /* el nudo del huarache */
        c.restore();
        /* orilla con la tinta encharcada */
        c.lineWidth = 4.5; c.strokeStyle = 'rgba(36,18,4,0.88)'; contornoSuela(c); c.stroke();
      } else {
        /* DIGITAL: pisada de luz aqua, contorno de neón y retícula de puntos que brilla más en la punta
           (se lee hacia dónde ir), con líneas de barrido como holograma */
        c.save(); c.shadowColor = '#38e6d4'; c.shadowBlur = 26; c.fillStyle = 'rgba(56,230,212,0.24)'; contornoSuela(c); c.fill(); c.restore();
        c.save(); contornoSuela(c); c.clip();
        var gd = c.createLinearGradient(0, 20, 0, 270);
        gd.addColorStop(0, 'rgba(56,230,212,0.38)'); gd.addColorStop(1, 'rgba(10,17,32,0.5)');
        c.fillStyle = gd; c.fillRect(0, 0, 160, 288);
        for (var y = 30; y < 280; y += 14) for (var x = 40; x < 130; x += 14) {
          c.fillStyle = 'rgba(170,255,246,' + (0.95 - (y - 30) / 250 * 0.6).toFixed(2) + ')';
          c.beginPath(); c.arc(x + (y / 14 % 2) * 7, y, 2.2, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = 'rgba(233,255,252,0.10)';
        for (var yl = 22; yl < 280; yl += 6) c.fillRect(0, yl, 160, 2);
        c.restore();
        c.save(); c.shadowColor = '#38e6d4'; c.shadowBlur = 16; c.lineWidth = 7; c.strokeStyle = '#38e6d4'; contornoSuela(c); c.stroke(); c.restore();
        c.lineWidth = 2; c.strokeStyle = '#e9fffc'; contornoSuela(c); c.stroke();
        c.strokeStyle = 'rgba(217,178,76,0.95)'; c.lineWidth = 4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(60, 66); c.quadraticCurveTo(82, 110, 104, 66); c.stroke();
      }
      if (!tex) { tex = texturaCanvas(cv); tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4; }
      tex.needsUpdate = true;
      /* polvo que levanta cada pisada al estamparse */
      var cp = texPolvo ? texPolvo.image : document.createElement('canvas');
      cp.width = cp.height = 128;
      var q = cp.getContext('2d'); q.clearRect(0, 0, 128, 128);
      var col = dig ? '56,230,212' : '196,140,70';
      var rg = q.createRadialGradient(64, 64, 18, 64, 64, 62);
      rg.addColorStop(0, 'rgba(' + col + ',0)'); rg.addColorStop(0.55, 'rgba(' + col + ',0.75)'); rg.addColorStop(1, 'rgba(' + col + ',0)');
      q.fillStyle = rg; q.fillRect(0, 0, 128, 128);
      for (var p = 0; p < 14; p++) {
        var an = p / 14 * Math.PI * 2 + (p % 3) * 0.2, rr = 40 + (p * 7 % 18);
        q.fillStyle = 'rgba(' + col + ',' + (0.5 + (p % 4) * 0.12) + ')';
        q.beginPath(); q.arc(64 + Math.cos(an) * rr, 64 + Math.sin(an) * rr, 2 + (p % 3), 0, Math.PI * 2); q.fill();
      }
      if (!texPolvo) texPolvo = texturaCanvas(cp);
      texPolvo.needsUpdate = true;
      texModo = dig ? 'd' : 'a';
      aroClave = '';                                   /* el aro de llegada se repinta con los colores nuevos */
    }

    /* AROS DE LLEGADA: dos piezas en el piso frente a la semblanza.
       - fijo: "SECCIÓN" + número grande, dentro de un círculo (se lee al llegar)
       - giro: corona punteada con cuatro marcas, gira despacio mientras caminas */
    function dibujarAro(num) {
      var dig = texModo === 'd', clave = num + texModo;
      if (clave === aroClave) return;
      aroClave = clave;
      var luz = dig ? '#38e6d4' : '#f3c46a', tinta = dig ? '#e9fffc' : '#fff1cf', sombra = 'rgba(0,0,0,0.6)';
      var cf = texAroF ? texAroF.image : document.createElement('canvas');
      cf.width = cf.height = 512;
      var c = cf.getContext('2d'); c.clearRect(0, 0, 512, 512);
      c.save(); c.shadowColor = sombra; c.shadowBlur = 10;
      c.lineWidth = 7; c.strokeStyle = luz; c.beginPath(); c.arc(256, 256, 186, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2.5; c.globalAlpha = 0.7; c.beginPath(); c.arc(256, 256, 170, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      var fondo = c.createRadialGradient(256, 256, 20, 256, 256, 184);
      fondo.addColorStop(0, dig ? 'rgba(10,17,32,0.55)' : 'rgba(44,26,8,0.5)'); fondo.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = fondo; c.beginPath(); c.arc(256, 256, 168, 0, Math.PI * 2); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'alphabetic'; c.fillStyle = tinta;
      c.font = '700 40px ' + FUENTES.sans;
      if ('letterSpacing' in c) c.letterSpacing = '8px';
      c.fillText('SECCIÓN', 262, 196);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.fillStyle = luz; c.font = '600 180px ' + FUENTES.serif;
      c.fillText(String(num), 256, 352);
      c.restore();
      if (!texAroF) texAroF = texturaCanvas(cf);
      texAroF.needsUpdate = true;
      var cg = texAroG ? texAroG.image : document.createElement('canvas');
      cg.width = cg.height = 512;
      var g = cg.getContext('2d'); g.clearRect(0, 0, 512, 512);
      g.save(); g.shadowColor = luz; g.shadowBlur = 16; g.strokeStyle = luz; g.lineCap = 'round';
      g.lineWidth = 9; g.setLineDash([26, 22]); g.beginPath(); g.arc(256, 256, 222, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      g.lineWidth = 3; g.globalAlpha = 0.55; g.beginPath(); g.arc(256, 256, 196, 0, Math.PI * 2); g.stroke(); g.globalAlpha = 1;
      for (var k = 0; k < 4; k++) {                           /* cuatro marcas, como rosa de los vientos */
        var an = k * Math.PI / 2;
        g.fillStyle = luz; g.beginPath();
        g.moveTo(256 + Math.cos(an) * 244, 256 + Math.sin(an) * 244);
        g.lineTo(256 + Math.cos(an + 0.07) * 204, 256 + Math.sin(an + 0.07) * 204);
        g.lineTo(256 + Math.cos(an - 0.07) * 204, 256 + Math.sin(an - 0.07) * 204);
        g.closePath(); g.fill();
      }
      g.restore();
      if (!texAroG) texAroG = texturaCanvas(cg);
      texAroG.needsUpdate = true;
    }

    /* SELLO DE LLEGADA: al llegar a la semblanza, el círculo del piso se vuelve el mismo sello de
       "sección completa" (disco oscuro, aro del color del modo y palomita) y se estampa. */
    function dibujarLlegada() {
      if (!texAroF) return;
      var dig = texModo === 'd', luz = dig ? '#38e6d4' : '#d9a441', tinta = dig ? '#e9fffc' : '#f6ecd8';
      var cf = texAroF.image, c = cf.getContext('2d');
      c.clearRect(0, 0, 512, 512);
      c.save(); c.translate(256, 256);
      c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = 14;
      c.fillStyle = dig ? 'rgba(6,12,24,0.88)' : 'rgba(22,15,9,0.88)'; c.beginPath(); c.arc(0, 0, 184, 0, Math.PI * 2); c.fill();
      c.shadowBlur = 0;
      c.strokeStyle = luz; c.lineWidth = 12; c.beginPath(); c.arc(0, 0, 184, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 3; c.globalAlpha = 0.7; c.beginPath(); c.arc(0, 0, 164, 0, Math.PI * 2); c.stroke(); c.globalAlpha = 1;
      c.lineWidth = 30; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-62, 6); c.lineTo(-18, 50); c.lineTo(70, -40); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = tinta;
      c.font = '700 34px ' + FUENTES.sans;
      if ('letterSpacing' in c) c.letterSpacing = '7px';
      c.fillText('¡LLEGASTE!', 4, -104);
      c.fillStyle = luz; c.font = '700 28px ' + FUENTES.sans;
      c.fillText('SECCIÓN ' + aroSec, 4, 112);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.restore();
      texAroF.needsUpdate = true;
      aroClave = '';                         /* la próxima vez se vuelve a pintar el círculo con el número */
    }

    function materialInstancias(mapa) {
      var m = new THREE.MeshBasicMaterial({ map: mapa, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide,
        polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
      /* la transparencia de cada pisada viaja en el canal rojo de su "color de instancia" */
      m.onBeforeCompile = function (sh) {
        sh.vertexShader = 'varying float vAlfa;\n' + sh.vertexShader.replace('#include <begin_vertex>',
          '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.r;\n#else\n vAlfa = 1.0;\n#endif');
        sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vAlfa;');
      };
      m.customProgramCacheKey = function () { return 'mm-huellas-alfa'; };
      return m;
    }
    function preparar() {
      if (grupo) return true;
      escena = Museo.escena || document.querySelector('a-scene');
      if (!escena || !escena.object3D) return false;
      grupo = new THREE.Group(); grupo.name = 'huellas-guia';
      escena.object3D.add(grupo);
      dibujarTextura();
      var geoH = new THREE.PlaneGeometry(0.42, 0.76); geoH.rotateX(-Math.PI / 2);
      var geoP = new THREE.PlaneGeometry(0.9, 0.9); geoP.rotateX(-Math.PI / 2);
      mallaH = new THREE.InstancedMesh(geoH, materialInstancias(tex), SLOTS);
      mallaP = new THREE.InstancedMesh(geoP, materialInstancias(texPolvo), SLOTS);
      matTmp = new THREE.Matrix4(); qTmp = new THREE.Quaternion(); eTmp = new THREE.Euler(0, 0, 0, 'YXZ');
      sTmp = new THREE.Vector3(); pTmp = new THREE.Vector3(); cTmp = new THREE.Color();
      [mallaP, mallaH].forEach(function (m, n) {
        m.frustumCulled = false; m.renderOrder = 1 + n; sinRaycast(m);
        m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (var i = 0; i < SLOTS; i++) { matTmp.makeScale(0, 0, 0); m.setMatrixAt(i, matTmp); m.setColorAt(i, cTmp.setRGB(0, 0, 0)); }
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        grupo.add(m);
      });
      for (var s = SLOTS - 1; s >= 0; s--) libres.push(s);
      dibujarAro(1);
      var geoAro = new THREE.PlaneGeometry(2.4, 2.4);
      var base = { transparent: true, depthWrite: false, toneMapped: false, opacity: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 };
      aroF = sinRaycast(new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial(Object.assign({ map: texAroF }, base))));
      aroG = sinRaycast(new THREE.Mesh(geoAro, new THREE.MeshBasicMaterial(Object.assign({ map: texAroG }, base))));
      [aroF, aroG].forEach(function (a) { a.rotation.order = 'YXZ'; a.visible = false; a.renderOrder = 1; a.frustumCulled = false; grupo.add(a); });
      return true;
    }
    function ponerInstancia(m, slot, x, y, z, yaw, sx, sz, alfa) {
      eTmp.set(0, yaw, 0); qTmp.setFromEuler(eTmp);
      pTmp.set(x, y, z); sTmp.set(sx, 1, sz);
      matTmp.compose(pTmp, qTmp, sTmp);
      m.setMatrixAt(slot, matTmp);
      m.setColorAt(slot, cTmp.setRGB(alfa, alfa, alfa));
    }
    function colocarAro(t, entrada) {
      dibujarAro(aroSec);
      var r = enRuta(Math.min(0.6, ruta.L));
      aroX = campo.fx; aroZ = campo.fz; aroY = (pisoCache != null ? pisoCache : pisoY()) + 0.019;
      aroYaw = Math.atan2(-r[2], -r[3]);
      aroF.position.set(aroX, aroY, aroZ); aroG.position.set(aroX, aroY + 0.002, aroZ);
      aroF.rotation.set(-Math.PI / 2, aroYaw, 0); aroG.rotation.set(-Math.PI / 2, aroYaw + aroGiro, 0);
      if (entrada) { aroVis = false; aroFin = 0; aroSale = 0; aroF.visible = aroG.visible = false; }
    }
    /* El círculo aparece (con su animación) solo cuando ya estás muy cerca de la semblanza */
    function aroCerca(t) {
      if (aroFin) return;
      var cerca = vis && !suave && Ljug < AROCERCA, lejos = !vis || suave || Ljug > AROCERCA + 1.2;
      if (cerca && (!aroVis || aroSale)) {
        aroVis = true; aroSale = 0; aroNace = t; aroG.scale.set(0.6, 0.6, 1); aroF.scale.set(0.6, 0.6, 1);
        aroF.material.opacity = aroG.material.opacity = 0; aroF.visible = aroG.visible = true;
        if (typeof Sonido !== 'undefined' && Sonido.barrido && !quieta()) { try { Sonido.barrido(); } catch (e) {} }
      } else if (lejos && aroVis && !aroSale) aroSale = t;
    }

    /* Al empezar y cada vez que toca otra sección, un aviso dice a cuál vas y a quién conocerás.
       Dentro de la sección las huellas llevan primero a la semblanza y luego a lo demás. */
    function avisarSeccion(el) {
      var ob = el.__obra; if (!ob) return;
      var sec = ob.seccion || 1;
      if (sec === secAviso) return;
      var primera = secAviso === null;
      secAviso = sec;
      if (!primera) return;
      var retrato = ob.tipoPunto === 'personaje' || esPersonaje(ob.item);
      var nombre = '';
      if (retrato) nombre = limpiarTexto(ob.item.titulo || ob.item.nombre).replace(/\.$/, '');
      else (Museo.obras || []).some(function (o) {
        if (o.__obra && (o.__obra.seccion || 1) === sec && (o.__obra.tipoPunto === 'personaje' || esPersonaje(o.__obra.item))) { nombre = limpiarTexto(o.__obra.item.titulo || o.__obra.item.nombre).replace(/\.$/, ''); return true; }
        return false;
      });
      var titulo = (primera ? 'Tu recorrido empieza aquí · ' : 'Siguiente: ') + 'Sección ' + sec;
      var texto = retrato && nombre ? 'Sigue las huellas y las flechas flotantes: te llevan a conocer a ' + nombre + '.'
        : 'Sigue las huellas del piso' + (nombre ? ' para seguir con el archivo de ' + nombre : '') + '.';
      clearTimeout(tAviso);
      tAviso = setTimeout(function () {
        if (Museo.abierto || Museo.enPortada) { secAviso = null; return; }      /* se repite cuando vuelvas a la sala */
        mostrarAviso(texto, 5200, { titulo: titulo, icono: 'huellas' });
      }, primera ? 1400 : 700);
    }

    function apagar(llegada) {
      if (!vis) return;
      vis = false; metaEl = null; ruta = null; Ljug = Infinity;
      if (quieta()) vaciar();
      else for (var k in pisadas) if (!pisadas[k].muere) pisadas[k].muere = performance.now();   /* se desvanecen, no desaparecen de golpe */
      if (llegada && aroVis && !aroSale && !quieta()) {
        aroFin = performance.now(); dibujarLlegada();
        if (typeof Sonido !== 'undefined' && Sonido.sello) setTimeout(function () { try { Sonido.sello(); } catch (e) {} }, 120);
      }
      else { aroVis = false; if (aroF) aroF.visible = aroG.visible = false; }
      actividad(900);
    }

    /* ---------- MARCAS DE SECCIÓN ----------
       - Letrero sobre la semblanza: "SECCIÓN 2 · nombre", se ve desde lejos aunque no haya huellas.
         La sección que sigue se marca más brillante; las completas, con una palomita.
       - Sello en el piso frente a la semblanza cuando terminas la sección: al pasar se ve qué ya hiciste. */
    function frenteFijo(sc) {
      if (sc.frente && sc.frente.ver === rejVer) return sc.frente;
      var el = sc.personaje || sc.ancla; if (!el) return null;
      el.object3D.getWorldPosition(vO); el.object3D.getWorldDirection(vD); vD.y = 0;
      if (vD.lengthSq() < 1e-4) vD.set(0, 0, 1); vD.normalize();
      var ox = vO.x, oz = vO.z, nx = vD.x, nz = vD.z, mejor = -1, mp = Infinity;
      alrededor(ox, oz, 2.6, function (j, dd, ddx, ddz) {
        if (!rej.ancho[j] || dd < 0.6) return;
        var p = Math.abs(dd - 1.4) + ((ddx * nx + ddz * nz) < 0 ? 1.2 : 0) + (rej.dm[j] < 0.7 ? 0.4 : 0);
        if (p < mp) { mp = p; mejor = j; }
      });
      if (mejor < 0) return null;
      var fx = cx(mejor), fz = cz(mejor), lado = ((fx - ox) * nx + (fz - oz) * nz) < 0 ? -1 : 1;
      var cajaO = el.__obra && el.__obra.caja;              /* alto del marco tal como viene del edificio */
      sc.frente = { ver: rejVer, x: fx, z: fz, ox: ox, oz: oz, nx: nx * lado, nz: nz * lado, arriba: vO.y + (cajaO && cajaO.h ? cajaO.h / 2 : 1.0) };
      return sc.frente;
    }
    /* BANDEROLA DE SECCIÓN: letrero colgado de un brazo de hierro que sale de la pared, junto a
       la semblanza y por encima de la cabeza (como en museos y calles antiguas).
       - No estorba: va arriba y de canto respecto al cuadro, así que no tapa la foto ni el paso.
       - Se ve desde lejos por el pasillo, por los dos lados (cada cara con su propio dibujo).
       Lienzo 1024 × 614 = 2.45 m × 1.47 m (arriba el brazo y las argollas, abajo el cartel). */
    function pintarLetrero(m, sc, estado) {
      /* colgante: letrero de estación, las dos caras iguales */
      if (m.colgante) [m.cvA, m.cvB].forEach(function (cv) { dibujarEstacion(cv, sc, estado); });
      else [[m.cvA, true], [m.cvB, false]].forEach(function (par) { dibujarBanderola(par[0], sc, estado, par[1]); });
      if (m.matCadena) m.matCadena.color.set(texModo === 'd' ? '#7d93ab' : '#2a1a10');
      m.texA.needsUpdate = true; m.texB.needsUpdate = true;
    }
    /* Diseño de época (1905–1990, Valle de Teotihuacán): placa esmaltada como las de las
       estaciones del Ferrocarril Mexicano y las haciendas pulqueras, colgada de un brazo de
       hierro forjado con cadenas. Encabezado "Valle de Teotihuacán", emblema con la Pirámide
       del Sol y el número de sección, nombre del personaje, años de sus obras, avance como
       perforaciones de película, sello de goma con el estado y greca escalonada abajo.
       En Digital: la misma placa en azul marino con filos de neón turquesa y oro. */
    function aniosSeccion(sc) {
      var a = [];
      sc.obras.forEach(function (o) {
        var it = o.el.__obra && o.el.__obra.item; if (!it) return;
        (String(it.anio || '') + ' ' + String(it.vida || '')).replace(/1[89]\d\d|20\d\d/g, function (n) { a.push(+n); return n; });
      });
      if (!a.length) return '';
      var lo = Math.min.apply(null, a), hi = Math.max.apply(null, a);
      return lo === hi ? String(lo) : lo + ' – ' + hi;
    }
    /* LETRERO DE ESTACIÓN (andenes del tren de vapor del valle, 1905–1990)
       Tablero de madera con herrajes de hierro, placa esmaltada al centro y reloj de andén
       arriba (marca la hora real del valle). Lo cuelgan dos varillas de hierro con escuadras
       forjadas. Dice "ESTACIÓN" y la sección, el nombre del personaje en letras de molde,
       el valle y la época, el avance como un tren (una locomotora y un vagón por obra) y un
       boleto con el estado: "PRÓXIMA PARADA", "COMPLETA" o "POR CONOCER".
       Antiguo: madera café, esmalte crema y oro. Digital: azul marino, turquesa y oro.
       Lienzo 1024 × 480 = 3.2 m × 1.5 m. Las dos caras se dibujan iguales. */
    function horaValle() {
      try {
        var p = new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', hour: 'numeric', minute: 'numeric', hour12: false }).formatToParts(new Date()), h = 0, mi = 0;
        p.forEach(function (x) { if (x.type === 'hour') h = +x.value; if (x.type === 'minute') mi = +x.value; });
        return [h % 24, mi];
      } catch (e) { var d = new Date(); return [d.getHours(), d.getMinutes()]; }
    }
    function manecillasEstacion(c, r, hm) {
      var cx0 = r.cx0, cy0 = r.cy0, R = r.R;
      var aH = ((hm[0] % 12) + hm[1] / 60) / 12 * Math.PI * 2, aM = hm[1] / 60 * Math.PI * 2;
      c.save(); c.strokeStyle = r.manecilla; c.lineCap = 'round';
      c.lineWidth = 5; c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(cx0 + Math.sin(aH) * (R - 26), cy0 - Math.cos(aH) * (R - 26)); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(cx0 + Math.sin(aM) * (R - 12), cy0 - Math.cos(aM) * (R - 12)); c.stroke();
      c.fillStyle = r.centro; c.beginPath(); c.arc(cx0, cy0, 4.5, 0, Math.PI * 2); c.fill();
      var vidrio = c.createLinearGradient(cx0 - R, cy0 - R, cx0 + R, cy0 + R);       /* brillo del vidrio */
      vidrio.addColorStop(0, 'rgba(255,255,255,0.22)'); vidrio.addColorStop(0.45, 'rgba(255,255,255,0)');
      c.fillStyle = vidrio; c.beginPath(); c.arc(cx0, cy0, R, 0, Math.PI * 2); c.fill(); c.restore();
    }
    /* solo la hora: carátula guardada + manecillas, en un rato libre y un letrero a la vez */
    function pintarHoraLetrero(m) {
      (window.requestIdleCallback || function (f) { return setTimeout(f, 50); })(function () {
        try {
          var hm = horaValle(), ok = false;
          [m.cvA, m.cvB].forEach(function (cv) {
            var r = cv && cv.__reloj; if (!r || !cv.__snap) return;
            var c = cv.getContext('2d'); c.drawImage(cv.__snap, r.x, r.y); manecillasEstacion(c, r, hm); ok = true;
          });
          if (ok) { m.texA.needsUpdate = true; m.texB.needsUpdate = true; actividad(200); }
        } catch (e) {}
      }, { timeout: 3000 });
    }
    function dibujarEstacion(cv, sc, estado) {
      var W = 1024, H = 480;
      if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      var dig = texModo === 'd', c = cv.getContext('2d', { willReadFrequently: true })   /* en memoria normal: subirlo a la gráfica no la hace esperar */, MONO = '"Courier Prime", "Courier New", monospace';
      var brilla = estado === 'sigue', hecha = estado === 'hecha';
      var P = dig ? {
        hierro: '#6f86a0', hierroLuz: '#c4d4e4', madera: ['#0f1b31', '#081120'], veta: 'rgba(120,170,230,0.08)', borde: '#38e6d4',
        esmalte: ['#13213b', '#0a1324'], filete: '#d9b24c', banda: '#050b16', bandaTxt: '#38e6d4', tinta: '#eef5fb', sombra: 'rgba(0,0,0,0.55)',
        suave: '#8ea4bc', acento: '#d9b24c', luz: '#38e6d4', remache: '#d9b24c', carátula: '#0b1526', manecilla: '#d9b24c', marcas: '#38e6d4'
      } : {
        hierro: '#24170d', hierroLuz: '#6b4a2e', madera: ['#5b3a1f', '#341f10'], veta: 'rgba(255,214,160,0.09)', borde: '#1c120a',
        esmalte: ['#f8f0dc', '#ead8ae'], filete: '#a9762f', banda: '#3d2414', bandaTxt: '#f4ead0', tinta: '#2c2013', sombra: 'rgba(120,80,30,0.28)',
        suave: '#6b5539', acento: '#a9762f', luz: '#f0c56a', remache: '#c9932f', carátula: '#fbf5e6', manecilla: '#2c2013', marcas: '#3d2414'
      };
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.textBaseline = 'alphabetic';
      var esp = function (px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; };
      var rr = function (x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };

      /* ---------- varillas de hierro con escuadras forjadas (de aquí salen a la viga) ---------- */
      var x0 = 24, y0 = 104, w = W - 48, h = H - y0 - 10;
      [170, 854].forEach(function (x, i) {
        var s = i ? -1 : 1;
        c.strokeStyle = P.hierro; c.lineWidth = 10; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y0 + 4); c.stroke();
        c.strokeStyle = P.hierroLuz; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 2.5, 2); c.lineTo(x - 2.5, y0); c.stroke();
        c.strokeStyle = P.hierro; c.lineWidth = 6;
        c.beginPath(); c.moveTo(x, 24); c.bezierCurveTo(x + s * 40, 26, x + s * 74, 48, x + s * 86, y0); c.stroke();     /* escuadra */
        c.beginPath(); c.arc(x + s * 34, 58, 13, 0, Math.PI * 2); c.stroke();                                            /* voluta */
        c.lineWidth = 4; c.beginPath(); c.arc(x + s * 34, 58, 5, 0, Math.PI * 2); c.stroke();
        c.fillStyle = P.hierro; rr(x - 26, y0 - 10, 52, 14, 3); c.fill();                                                 /* abrazadera */
        c.fillStyle = P.remache; [-15, 15].forEach(function (d) { c.beginPath(); c.arc(x + d, y0 - 3, 3, 0, Math.PI * 2); c.fill(); });
      });

      /* ---------- tablero de madera con herrajes ---------- */
      c.save();
      c.shadowColor = brilla ? P.luz : 'rgba(0,0,0,0.5)'; c.shadowBlur = brilla ? 42 : 18; c.shadowOffsetY = brilla ? 0 : 8;
      var g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, P.madera[0]); g.addColorStop(1, P.madera[1]);
      c.fillStyle = g; rr(x0, y0, w, h, 16); c.fill();
      c.restore();
      c.save(); rr(x0, y0, w, h, 16); c.clip();                                       /* veta y moldura */
      var sd = sc.num * 7919 + 13, azar = function () { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
      c.strokeStyle = P.veta; c.lineWidth = 1.6;
      for (var v = 0; v < 30; v++) {
        var yv = y0 + azar() * h; c.beginPath(); c.moveTo(x0, yv);
        for (var xv = x0; xv <= x0 + w; xv += 48) c.lineTo(xv, yv + Math.sin(xv * 0.012 + v * 1.7) * 2.6);
        c.stroke();
      }
      var mold = c.createLinearGradient(0, y0, 0, y0 + 14); mold.addColorStop(0, 'rgba(255,255,255,0.18)'); mold.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = mold; c.fillRect(x0, y0, w, 14);
      c.restore();
      c.lineWidth = 5; c.strokeStyle = brilla ? P.luz : P.borde; rr(x0 + 2.5, y0 + 2.5, w - 5, h - 5, 14); c.stroke();
      if (dig) { c.save(); c.shadowColor = P.borde; c.shadowBlur = 16; c.lineWidth = 2; rr(x0 + 2.5, y0 + 2.5, w - 5, h - 5, 14); c.stroke(); c.restore(); }
      /* escuadras de hierro en las esquinas, con remaches */
      [[x0, y0, 1, 1], [x0 + w, y0, -1, 1], [x0, y0 + h, 1, -1], [x0 + w, y0 + h, -1, -1]].forEach(function (e) {
        var ex = e[0], ey = e[1], sx = e[2], sy = e[3];
        c.fillStyle = P.hierro; c.beginPath();
        c.moveTo(ex + sx * 6, ey + sy * 6); c.lineTo(ex + sx * 70, ey + sy * 6); c.lineTo(ex + sx * 70, ey + sy * 22);
        c.lineTo(ex + sx * 22, ey + sy * 22); c.lineTo(ex + sx * 22, ey + sy * 62); c.lineTo(ex + sx * 6, ey + sy * 62); c.closePath(); c.fill();
        c.fillStyle = P.remache;
        [[14, 14], [52, 14], [14, 46]].forEach(function (q) { c.beginPath(); c.arc(ex + sx * q[0], ey + sy * q[1], 3.4, 0, Math.PI * 2); c.fill(); });
      });

      /* ---------- placa esmaltada (esquinas hacia adentro) ---------- */
      var px = x0 + 34, py = y0 + 30, pw = w - 68, ph = h - 60, pr = 18;
      function placa(dx, dy, ww, hh, r) {
        c.beginPath();
        c.moveTo(dx + r, dy); c.lineTo(dx + ww - r, dy); c.arc(dx + ww, dy, r, Math.PI, Math.PI / 2, true);
        c.lineTo(dx + ww, dy + hh - r); c.arc(dx + ww, dy + hh, r, -Math.PI / 2, Math.PI, true);
        c.lineTo(dx + r, dy + hh); c.arc(dx, dy + hh, r, 0, -Math.PI / 2, true);
        c.lineTo(dx, dy + r); c.arc(dx, dy, r, Math.PI / 2, 0, true); c.closePath();
      }
      var ge = c.createLinearGradient(0, py, 0, py + ph); ge.addColorStop(0, P.esmalte[0]); ge.addColorStop(1, P.esmalte[1]);
      c.fillStyle = ge; placa(px, py, pw, ph, pr); c.fill();
      c.lineWidth = 2.5; c.strokeStyle = P.filete; placa(px + 10, py + 10, pw - 20, ph - 20, pr - 6); c.stroke();
      if (!dig) {                                                                     /* desgaste leve del esmalte */
        c.fillStyle = 'rgba(52,31,16,0.45)';
        for (var q = 0; q < 7; q++) { c.beginPath(); c.ellipse(px + 30 + azar() * (pw - 60), azar() < 0.5 ? py + 5 : py + ph - 5, 2 + azar() * 5, 1.5 + azar() * 2.5, 0, 0, 7); c.fill(); }
      }

      /* ---------- banda de arriba: ESTACIÓN · valle y época ---------- */
      var by = py + 16, bh = 44, anios = aniosSeccion(sc);
      c.fillStyle = P.banda; rr(px + 20, by, pw - 40, bh, 4); c.fill();
      c.fillStyle = P.bandaTxt; c.font = '700 23px ' + MONO; c.textBaseline = 'middle'; esp(7);
      c.textAlign = 'left'; c.fillText('ESTACIÓN', px + 44, by + bh / 2 + 1);
      c.font = '700 16px ' + MONO; esp(4); c.textAlign = 'right';
      c.fillText('VALLE DE TEOTIHUACÁN' + (anios ? '  ·  ' + anios : ''), px + pw - 44, by + bh / 2 + 1);
      esp(0); c.textBaseline = 'alphabetic';

      /* ---------- MEDALLÓN DE LA SECCIÓN (como el número de andén: se lee desde lejos) ---------- */
      var secs = sc.secs && sc.secs.length > 1 ? sc.secs : null;
      var mR = 104, mx = px + 34 + mR, my = (by + bh + py + ph) / 2 + 2;
      c.save();
      c.shadowColor = brilla ? P.luz : 'rgba(0,0,0,0.45)'; c.shadowBlur = brilla ? 30 : 14; c.shadowOffsetY = brilla ? 0 : 6;
      var gm = c.createLinearGradient(0, my - mR, 0, my + mR);
      gm.addColorStop(0, dig ? '#e6c25e' : '#f2c96e'); gm.addColorStop(1, dig ? '#a9822a' : '#a8721f');
      c.fillStyle = gm; c.beginPath(); c.arc(mx, my, mR, 0, Math.PI * 2); c.fill();
      c.restore();
      c.fillStyle = dig ? '#0b1526' : '#3a2414'; c.beginPath(); c.arc(mx, my, mR - 12, 0, Math.PI * 2); c.fill();   /* esmalte oscuro */
      c.strokeStyle = dig ? '#38e6d4' : P.filete; c.lineWidth = 2; c.beginPath(); c.arc(mx, my, mR - 20, 0, Math.PI * 2); c.stroke();
      c.fillStyle = dig ? '#e6c25e' : '#f2c96e';                                     /* remaches del aro */
      for (var rv = 0; rv < 12; rv++) { var ar = rv / 12 * Math.PI * 2; c.beginPath(); c.arc(mx + Math.cos(ar) * (mR - 6), my + Math.sin(ar) * (mR - 6), 2.6, 0, Math.PI * 2); c.fill(); }
      /* "SECCIÓN" en arco, arriba */
      var rot = secs ? 'SECCIONES' : 'SECCIÓN';
      c.fillStyle = dig ? '#38e6d4' : '#f2c96e'; c.font = '700 17px ' + MONO; c.textAlign = 'center'; c.textBaseline = 'middle';
      var arco = 0.21 * (rot.length - 1);
      for (var ch = 0; ch < rot.length; ch++) {
        var aa = -Math.PI / 2 - arco / 2 + ch * 0.21;
        c.save(); c.translate(mx + Math.cos(aa) * (mR - 38), my + Math.sin(aa) * (mR - 38)); c.rotate(aa + Math.PI / 2); c.fillText(rot[ch], 0, 0); c.restore();
      }
      /* el número, enorme */
      var dos = function (x) { return ('0' + x).slice(-2); };
      var numS = secs ? secs[0] + (secs[secs.length - 1] - secs[0] === 1 ? '·' : '–') + secs[secs.length - 1] : dos(sc.num);
      var tn = secs ? 70 : 96;
      c.font = '700 ' + tn + 'px ' + FUENTES.serif;
      while (c.measureText(numS).width > (mR - 22) * 1.7 && tn > 40) { tn -= 4; c.font = '700 ' + tn + 'px ' + FUENTES.serif; }
      c.textBaseline = 'alphabetic';
      c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillText(numS, mx + 2, my + tn * 0.36 + 3);
      c.fillStyle = dig ? '#f2f8ff' : '#fbf1d8'; c.fillText(numS, mx, my + tn * 0.36);
      /* pirámide escalonada al pie del número */
      c.fillStyle = dig ? '#38e6d4' : '#f2c96e';
      [[22, 4], [16, 4], [10, 4], [5, 3]].forEach(function (e, i) { c.fillRect(mx - e[0], my + mR - 34 - i * 5, e[0] * 2, e[1]); });

      /* ---------- NOMBRE, a la derecha del medallón (hasta dos renglones) ---------- */
      var gente = sc.integrantes && sc.integrantes.length > 1 ? sc.integrantes : null;
      var cx0n = mx + mR + 26, cw = px + pw - 34 - cx0n, cxm = cx0n + cw / 2;
      var nombre = (sc.evento || sc.nombre || 'Archivo personal').toUpperCase(), tam = gente ? 46 : 64, lineas;
      c.textAlign = 'center'; esp(3);
      for (; tam >= 34; tam -= 2) {
        c.font = '700 ' + tam + 'px ' + FUENTES.serif;
        lineas = envolverTexto(c, nombre, cw, 2);
        if (lineas.join(' ').length >= nombre.length - 1 && lineas.every(function (l) { return c.measureText(l).width <= cw; })) break;
      }
      var alto = tam * 1.06, top0 = by + bh + (gente ? 18 : 26);
      var yN = top0 + tam * 0.78;
      lineas.forEach(function (l, i) {
        c.fillStyle = P.sombra; c.fillText(l, cxm + 3, yN + i * alto + 3);
        c.fillStyle = brilla && dig ? P.luz : P.tinta; c.fillText(l, cxm, yN + i * alto);
      });
      esp(0);
      var yF = yN + (lineas.length - 1) * alto + 18;
      c.strokeStyle = P.filete; c.lineWidth = 2; c.fillStyle = P.filete;
      c.beginPath(); c.moveTo(cxm - 200, yF); c.lineTo(cxm - 14, yF); c.moveTo(cxm + 14, yF); c.lineTo(cxm + 200, yF); c.stroke();
      c.beginPath(); c.moveTo(cxm, yF - 6); c.lineTo(cxm + 7, yF); c.lineTo(cxm, yF + 6); c.lineTo(cxm - 7, yF); c.closePath(); c.fill();
      if (gente) {                                      /* integrantes del grupo, en el orden de sus secciones */
        var lista = gente.map(function (g) { return (nombreYApellido(g) || g).toUpperCase(); }), tl = 24;
        c.fillStyle = P.acento; esp(2);
        for (; tl > 13; tl--) { c.font = '700 ' + tl + 'px ' + FUENTES.serif; if (c.measureText(lista.join('  ·  ')).width <= cw) break; }
        c.fillText(lista.join('  ·  '), cxm, yF + 30);
        esp(0);
      }

      /* ---------- abajo: el tren del avance y el boleto (a la derecha del medallón) ---------- */
      var total = sc.obras.length, vistas = total - pendientes(sc), yR = py + ph - 22;
      var stP = !total ? 'PRÓXIMAMENTE' : hecha ? 'COMPLETA ✓' : brilla ? 'PRÓXIMA PARADA' : 'POR CONOCER';
      c.font = '700 17px ' + MONO; esp(3);
      var anchoBoleto = c.measureText(stP).width + 40; esp(2);
      var txtCuenta = (total ? Math.floor(vistas / total * 100) : 0) + ' %', anchoCuenta = c.measureText(txtCuenta).width + 14; esp(0);
      var n = total ? 10 : 0, k = Math.min(0.9, (cw - anchoBoleto - anchoCuenta - 24) / (78 + n * 36));
      c.save(); c.translate(cx0n + 8, yR); c.scale(k, k);
      c.strokeStyle = P.suave; c.lineWidth = 2.5; c.beginPath(); c.moveTo(-6, 0); c.lineTo(78 + n * 36 + 6, 0); c.stroke();   /* vía */
      for (var tq = 0; tq < 78 + n * 36; tq += 14) { c.fillStyle = P.suave; c.fillRect(tq, 1, 7, 3); }
      var oscuro = dig ? P.luz : P.tinta;
      c.fillStyle = oscuro;                                                           /* locomotora */
      rr(0, -30, 42, 20, 4); c.fill(); c.fillRect(30, -42, 22, 32); c.fillRect(8, -44, 9, 16); c.fillRect(5, -47, 15, 5);
      c.beginPath(); c.moveTo(0, -12); c.lineTo(-9, -4); c.lineTo(0, -4); c.closePath(); c.fill();
      [10, 26, 44].forEach(function (wx) { c.beginPath(); c.arc(wx, -5, 6, 0, Math.PI * 2); c.fill(); });
      c.fillStyle = dig ? 'rgba(56,230,212,0.35)' : 'rgba(107,85,57,0.35)';           /* humo que se queda atrás */
      [[0, -54, 6], [14, -62, 8], [32, -67, 10], [54, -69, 9]].forEach(function (b) { c.beginPath(); c.arc(12 + b[0], b[1], b[2], 0, Math.PI * 2); c.fill(); });
      for (var i2 = 0; i2 < n; i2++) {                                                /* diez vagones = 100 % (ya no uno por obra) */
        var wx2 = 62 + i2 * 36, lleno = i2 < (total && vistas >= total ? 10 : Math.floor(vistas / total * 10));
        c.strokeStyle = oscuro; c.lineWidth = 2.5; c.fillStyle = lleno ? (dig ? P.luz : P.acento) : 'transparent';
        rr(wx2, -30, 30, 20, 3); if (lleno) c.fill(); c.stroke();
        c.fillStyle = oscuro; c.fillRect(wx2 - 6, -18, 6, 2.5);
        [wx2 + 8, wx2 + 22].forEach(function (rx) { c.beginPath(); c.arc(rx, -5, 4.5, 0, Math.PI * 2); c.fill(); });
      }
      c.restore();
      c.fillStyle = P.suave; c.font = '700 17px ' + MONO; c.textAlign = 'left'; esp(2);
      c.fillText(txtCuenta, cx0n + 8 + (78 + n * 36) * k + 12, yR - 7);
      esp(0);
      /* boleto con el estado (orilla perforada) */
      var st = stP;
      var col = hecha ? (dig ? '#38e6d4' : '#4f7a35') : brilla ? (dig ? '#d9b24c' : '#9a3b1f') : P.suave;
      c.font = '700 17px ' + MONO; esp(3);
      var tw = anchoBoleto, tx = px + pw - 34 - tw, ty = yR - 38, th = 36;
      c.fillStyle = dig ? 'rgba(217,178,76,0.10)' : 'rgba(255,248,230,0.75)';
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx + tw, ty); c.lineTo(tx + tw, ty + th); c.lineTo(tx, ty + th);
      c.arc(tx, ty + th / 2, 6, Math.PI / 2, -Math.PI / 2, true); c.closePath(); c.fill();
      c.strokeStyle = col; c.lineWidth = 2.5; c.stroke();
      c.setLineDash([3, 5]); c.lineWidth = 1.5; c.beginPath(); c.moveTo(tx + 18, ty + 6); c.lineTo(tx + 18, ty + th - 6); c.stroke(); c.setLineDash([]);
      c.fillStyle = col; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(st, tx + 18 + (tw - 18) / 2 + 2, ty + th / 2 + 1);
      esp(0); c.textBaseline = 'alphabetic';

      /* ---------- reloj de andén (hora real del valle) ---------- */
      var cx0 = W / 2, cy0 = 62, R = 54, hm = horaValle();
      c.fillStyle = P.hierro; rr(cx0 - 10, 0, 20, 14, 2); c.fill();                  /* soporte a la barra */
      c.fillRect(cx0 - 34, y0 - 8, 68, 12);
      c.save(); c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10; c.shadowOffsetY = 4;
      c.fillStyle = P.hierro; c.beginPath(); c.arc(cx0, cy0, R + 8, 0, Math.PI * 2); c.fill(); c.restore();
      c.strokeStyle = P.remache; c.lineWidth = 3; c.beginPath(); c.arc(cx0, cy0, R + 4, 0, Math.PI * 2); c.stroke();
      c.fillStyle = P['carátula']; c.beginPath(); c.arc(cx0, cy0, R, 0, Math.PI * 2); c.fill();
      c.strokeStyle = P.marcas;
      for (var mk = 0; mk < 60; mk++) {
        var an = mk / 60 * Math.PI * 2, larga = mk % 5 === 0;
        c.lineWidth = larga ? 3 : 1; c.beginPath();
        c.moveTo(cx0 + Math.sin(an) * (R - 4), cy0 - Math.cos(an) * (R - 4));
        c.lineTo(cx0 + Math.sin(an) * (R - (larga ? 13 : 8)), cy0 - Math.cos(an) * (R - (larga ? 13 : 8))); c.stroke();
      }
      c.fillStyle = P.marcas; c.font = '700 13px ' + FUENTES.serif; c.textAlign = 'center'; c.textBaseline = 'middle';
      [['XII', 0], ['III', 3], ['VI', 6], ['IX', 9]].forEach(function (r2) { var an2 = r2[1] / 12 * Math.PI * 2; c.fillText(r2[0], cx0 + Math.sin(an2) * (R - 24), cy0 - Math.cos(an2) * (R - 24)); });
      c.textBaseline = 'alphabetic';
      /* dic. 2026: se guarda la carátula sin manecillas; cada minuto solo se pintan las manecillas encima (antes se
         redibujaban los letreros enteros, las dos caras, y daba un tirón de ~300 ms justo al cambiar el minuto) */
      /* calendario del valle: papel picado y cempasúchil, estrellas y faroles o banderines patrios */
      if (typeof S3D.SalaViva !== 'undefined') S3D.SalaViva.adornarLetrero(c, W, H, x0, y0, w, h, dig);
      /* la carátula se guarda ya con sus adornos y las manecillas van encima de todo */
      var info = { x: Math.floor(cx0 - R - 1), y: Math.floor(cy0 - R - 1), s: Math.ceil(2 * R + 2), cx0: cx0, cy0: cy0, R: R, manecilla: P.manecilla, centro: dig ? P.luz : P.remache };
      try {
        var snap = cv.__snap || (cv.__snap = document.createElement('canvas')); snap.width = snap.height = info.s;
        snap.getContext('2d').drawImage(cv, info.x, info.y, info.s, info.s, 0, 0, info.s, info.s); cv.__reloj = info;
      } catch (e) { cv.__snap = null; }
      manecillasEstacion(c, info, hm);
    }
    function dibujarBanderola(cv, sc, estado, paredIzq, colgante) {
      var dig = texModo === 'd', c = cv.getContext('2d'), W = 1024, H = 614;
      var X = function (x) { return paredIzq ? x : W - x; };
      var MONO = '"Courier Prime", "Courier New", monospace';
      var brilla = estado === 'sigue', hecha = estado === 'hecha';
      var P = dig ? {
        hierro: '#7d93ab', hierroLuz: '#c4d4e4', esmalte: ['#13213b', '#0a1324'], borde: '#38e6d4', filete: '#d9b24c', banda: '#060c18',
        bandaTxt: '#38e6d4', tinta: '#e9f1f8', suave: '#8ea4bc', acento: '#d9b24c', greca: 'rgba(56,230,212,0.55)', luz: '#38e6d4'
      } : {
        hierro: '#2a1a10', hierroLuz: '#6b4a2e', esmalte: ['#f7eed8', '#e9d8b0'], borde: '#3d2414', filete: '#a9762f', banda: '#3d2414',
        bandaTxt: '#f4ead0', tinta: '#2c2013', suave: '#6b5539', acento: '#a9762f', greca: 'rgba(61,36,20,0.7)', luz: '#f0c56a'
      };
      c.clearRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round';

      if (colgante) {
      /* ---------- herraje de estación: cadenas a la viga y cresta de hierro forjado ---------- */
      c.strokeStyle = P.hierro; c.fillStyle = P.hierro;
      [210, 814].forEach(function (x) {
        c.lineWidth = 4;
        for (var k = 0; k < 5; k++) { c.beginPath(); c.ellipse(x, 8 + k * 15, k % 2 ? 4 : 8, 9, 0, 0, 7); c.stroke(); }
        c.lineWidth = 5; c.beginPath(); c.arc(x, 88, 9, 0, 7); c.stroke();                       /* argolla */
      });
      c.lineWidth = 9; c.beginPath(); c.moveTo(150, 100); c.lineTo(874, 100); c.stroke();          /* barra sobre la placa */
      c.strokeStyle = P.hierroLuz; c.lineWidth = 2;                                                /* hierro torcido */
      for (var tb = 160; tb < 866; tb += 16) { c.beginPath(); c.moveTo(tb, 95); c.lineTo(tb + 8, 105); c.stroke(); }
      c.strokeStyle = P.hierro; c.lineWidth = 5;                                                   /* volutas desde el centro */
      [-1, 1].forEach(function (s) {
        c.beginPath(); c.moveTo(512 + s * 44, 96); c.bezierCurveTo(512 + s * 120, 96, 512 + s * 140, 62, 512 + s * 222, 70); c.stroke();
        c.beginPath(); c.arc(512 + s * 230, 78, 10, 0, Math.PI * 2); c.stroke();
        c.beginPath(); c.moveTo(512 + s * 330, 96); c.quadraticCurveTo(512 + s * 360, 70, 512 + s * 392, 82); c.stroke();
      });
      [[44, 10], [32, 10], [21, 10], [11, 9]].forEach(function (e, i) { c.fillRect(512 - e[0], 96 - (i + 1) * 10, e[0] * 2, e[1]); });   /* remate: pirámide escalonada */
      c.fillStyle = P.filete; c.beginPath(); c.arc(512, 50, 7, 0, Math.PI * 2); c.fill();          /* el sol sobre la pirámide */
      } else {
      /* ---------- brazo de hierro forjado ---------- */
      c.fillStyle = P.hierro; c.strokeStyle = P.hierro;
      c.fillRect(Math.min(X(4), X(30)), 4, 26, 98);                                          /* placa a la pared */
      c.fillStyle = P.hierroLuz; [20, 86].forEach(function (y) { c.beginPath(); c.arc(X(17), y, 4, 0, 7); c.fill(); });   /* remaches */
      c.strokeStyle = P.hierro; c.lineWidth = 10; c.beginPath(); c.moveTo(X(28), 26); c.lineTo(X(968), 26); c.stroke();   /* brazo */
      c.strokeStyle = P.hierroLuz; c.lineWidth = 2;                                           /* hierro torcido */
      for (var t = 60; t < 950; t += 16) { c.beginPath(); c.moveTo(X(t), 21); c.lineTo(X(t + 8), 31); c.stroke(); }
      c.strokeStyle = P.hierro; c.lineWidth = 6;                                              /* volutas bajo el brazo */
      c.beginPath(); c.moveTo(X(30), 92); c.bezierCurveTo(X(120), 92, X(150), 40, X(240), 30); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.arc(X(96), 66, 18, 0, Math.PI * 1.7); c.stroke();
      c.beginPath(); c.arc(X(176), 52, 12, Math.PI, Math.PI * 2.6); c.stroke();
      /* remate: pequeña pirámide escalonada */
      c.fillStyle = P.hierro;
      [[22, 8], [16, 7], [10, 6]].forEach(function (e, i) { c.fillRect(Math.min(X(968 - e[0]), X(968 + e[0])), 26 - 6 - i * 7 - e[1] + 6, e[0] * 2, e[1]); });
      /* cadenas */
      [210, 814].forEach(function (x) {
        c.strokeStyle = P.hierro; c.lineWidth = 4;
        for (var k = 0; k < 4; k++) { c.beginPath(); if (k % 2) c.ellipse(X(x), 40 + k * 17, 4, 9, 0, 0, 7); else c.ellipse(X(x), 40 + k * 17, 8, 10, 0, 0, 7); c.stroke(); }
      });
      }

      /* ---------- placa esmaltada (esquinas hacia adentro, como las de época) ---------- */
      var x0 = 48, y0 = 104, w = W - 96, h = 486, rc = 26;
      function placa(dx, dy, ww, hh, r) {
        c.beginPath();
        c.moveTo(dx + r, dy); c.lineTo(dx + ww - r, dy); c.arc(dx + ww, dy, r, Math.PI, Math.PI / 2, true);
        c.lineTo(dx + ww, dy + hh - r); c.arc(dx + ww, dy + hh, r, -Math.PI / 2, Math.PI, true);
        c.lineTo(dx + r, dy + hh); c.arc(dx, dy + hh, r, 0, -Math.PI / 2, true);
        c.lineTo(dx, dy + r); c.arc(dx, dy, r, Math.PI / 2, 0, true); c.closePath();
      }
      c.save();
      c.shadowColor = brilla ? P.luz : 'rgba(0,0,0,0.5)'; c.shadowBlur = brilla ? 44 : 20; c.shadowOffsetY = brilla ? 0 : 9;
      var g = c.createLinearGradient(0, y0, 0, y0 + h); g.addColorStop(0, P.esmalte[0]); g.addColorStop(1, P.esmalte[1]);
      c.fillStyle = g; placa(x0, y0, w, h, rc); c.fill();
      c.restore();
      /* orilla gruesa del esmalte y filete dorado */
      c.lineWidth = 14; c.strokeStyle = brilla ? P.luz : P.borde; placa(x0 + 7, y0 + 7, w - 14, h - 14, rc - 4); c.stroke();
      if (dig) { c.save(); c.shadowColor = P.borde; c.shadowBlur = 16; c.lineWidth = 3; c.strokeStyle = P.borde; placa(x0 + 7, y0 + 7, w - 14, h - 14, rc - 4); c.stroke(); c.restore(); }
      c.lineWidth = 3; c.strokeStyle = P.filete; placa(x0 + 24, y0 + 24, w - 48, h - 48, rc - 10); c.stroke();
      /* desgaste del esmalte (siempre igual para la misma sección) */
      if (!dig) {
        var s = sc.num * 9301 + 49297;
        var azar = function () { s = (s * 9301 + 49297) % 233280; return s / 233280; };
        c.fillStyle = 'rgba(42,26,16,0.55)';
        for (var q = 0; q < 9; q++) {
          var lado = q % 4, ax = lado < 2 ? x0 + 20 + azar() * (w - 40) : (lado === 2 ? x0 + 12 : x0 + w - 12), ay = lado < 2 ? (lado === 0 ? y0 + 12 : y0 + h - 12) : y0 + 20 + azar() * (h - 40);
          c.beginPath(); c.ellipse(ax, ay, 3 + azar() * 7, 2 + azar() * 4, azar() * 3, 0, 7); c.fill();
        }
      }

      /* ---------- banda de encabezado ---------- */
      var by = y0 + 38, bh = 54;
      c.fillStyle = P.banda; c.fillRect(x0 + 38, by, w - 76, bh);
      c.fillStyle = P.bandaTxt; c.font = '700 23px ' + MONO; c.textBaseline = 'middle';
      if ('letterSpacing' in c) c.letterSpacing = '5px';
      c.textAlign = 'left'; c.fillText('VALLE DE TEOTIHUACÁN', x0 + 62, by + bh / 2 + 1);
      c.textAlign = 'right'; c.fillText('MUSEO DIGITAL', x0 + w - 62, by + bh / 2 + 1);
      if ('letterSpacing' in c) c.letterSpacing = '0px';

      /* ---------- emblema: Pirámide del Sol, rayos y número ---------- */
      var ex = paredIzq ? x0 + w - 186 : x0 + 186, ey = y0 + 262, er = 112;
      c.save();
      c.shadowColor = brilla ? P.luz : 'rgba(0,0,0,0.25)'; c.shadowBlur = brilla ? 24 : 8;
      c.fillStyle = dig ? '#0d1a30' : '#3d2414'; c.beginPath(); c.arc(ex, ey, er, 0, 7); c.fill();
      c.restore();
      c.strokeStyle = P.filete; c.lineWidth = 4; c.beginPath(); c.arc(ex, ey, er - 9, 0, 7); c.stroke();
      c.lineWidth = 3;
      for (var r = 0; r < 32; r++) {                                                        /* rayos del sol */
        var an = r / 32 * Math.PI * 2, r1 = er - 20, r2 = er - (r % 2 ? 30 : 38);
        c.beginPath(); c.moveTo(ex + Math.cos(an) * r1, ey + Math.sin(an) * r1); c.lineTo(ex + Math.cos(an) * r2, ey + Math.sin(an) * r2); c.stroke();
      }
      /* pirámide escalonada al pie del emblema */
      c.save(); c.beginPath(); c.arc(ex, ey, er - 40, 0, 7); c.clip();
      c.fillStyle = dig ? 'rgba(56,230,212,0.22)' : 'rgba(227,184,102,0.28)';
      for (var tier = 0; tier < 5; tier++) { var tw = 150 - tier * 26; c.fillRect(ex - tw / 2, ey + 66 - tier * 15, tw, 13); }
      c.restore();
      c.fillStyle = dig ? (brilla ? P.luz : '#e9f1f8') : '#f4ead0';
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.font = '600 112px ' + FUENTES.serif; c.fillText(String(sc.num), ex, ey + 30);
      /* cinta "SECCIÓN" bajo el emblema */
      var cw0 = 170, cy0 = ey + er - 18;
      c.fillStyle = P.filete; c.beginPath(); c.moveTo(ex - cw0 / 2 - 14, cy0); c.lineTo(ex + cw0 / 2 + 14, cy0); c.lineTo(ex + cw0 / 2, cy0 + 19); c.lineTo(ex + cw0 / 2 + 14, cy0 + 38);
      c.lineTo(ex - cw0 / 2 - 14, cy0 + 38); c.lineTo(ex - cw0 / 2, cy0 + 19); c.closePath(); c.fill();
      c.fillStyle = dig ? '#06121a' : '#2c2013'; c.font = '700 21px ' + MONO; if ('letterSpacing' in c) c.letterSpacing = '6px';
      c.fillText('SECCIÓN', ex + 3, cy0 + 27); if ('letterSpacing' in c) c.letterSpacing = '0px';

      /* ---------- texto: años, nombre y avance ---------- */
      var tx = paredIzq ? x0 + 64 : x0 + 352, tw2 = 500;
      var anios = aniosSeccion(sc), total = sc.obras.length, vistas = total - pendientes(sc);
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      c.fillStyle = brilla ? (dig ? P.luz : '#8a5a1c') : P.acento; c.font = '700 25px ' + MONO; if ('letterSpacing' in c) c.letterSpacing = '4px';
      c.fillText(anios ? 'ÉPOCA ' + anios : 'ARCHIVO PERSONAL', tx, y0 + 152);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.fillStyle = P.tinta; c.font = '600 58px ' + FUENTES.serif;
      var nombre = sc.evento || sc.nombre || 'Archivo personal', lineas = envolverTexto(c, nombre, tw2, 2);
      if (lineas.length > 1) { c.font = '600 48px ' + FUENTES.serif; lineas = envolverTexto(c, nombre, tw2, 2); }
      lineas = lineas.map(function (l) { while (l.length > 3 && c.measureText(l).width > tw2) l = l.slice(0, -2).trim() + '…'; return l; });
      lineas.forEach(function (l, k) { c.fillText(l, tx, y0 + 222 + k * 58); });
      /* filete corto bajo el nombre */
      var yr = y0 + 222 + (lineas.length - 1) * 58 + 20;
      c.fillStyle = P.filete; c.fillRect(tx, yr, 120, 3); c.beginPath(); c.arc(tx + 132, yr + 1.5, 4, 0, 7); c.fill();
      /* avance como perforaciones de película: una por obra (llena = vista) */
      /* diez perforaciones = 100 %: cada una llena es un 10 % (ya no una por obra) */
      var pctV = total ? Math.floor(vistas / total * 100) : 0;
      var py = yr + 16, n = 10, paso = 28, llenas = total && vistas >= total ? 10 : Math.floor(pctV / 10);
      for (var i = 0; i < n; i++) {
        var vista = i < llenas;
        c.fillStyle = vista ? (dig ? P.luz : P.filete) : 'transparent';
        c.strokeStyle = dig ? 'rgba(142,164,188,0.8)' : 'rgba(61,36,20,0.6)'; c.lineWidth = 2;
        c.beginPath(); if (c.roundRect) c.roundRect(tx + i * paso, py, 20, 26, 4); else c.rect(tx + i * paso, py, 20, 26);
        if (vista) c.fill(); c.stroke();
      }
      c.fillStyle = P.suave; c.font = '600 22px ' + FUENTES.sans;
      c.fillText(pctV + ' %', tx + n * paso + 12, py + 21);

      /* ---------- sello de goma con el estado ---------- */
      var st = hecha ? 'COMPLETA ✓' : brilla ? 'TE ESPERA ›' : 'POR CONOCER';
      var tinta = hecha ? (dig ? '#38e6d4' : '#4f7a35') : brilla ? (dig ? '#d9b24c' : '#9a3b1f') : (dig ? '#8ea4bc' : '#6b5539');
      c.save();
      c.font = '700 25px ' + MONO; if ('letterSpacing' in c) c.letterSpacing = '4px';
      var sw = c.measureText(st).width + 40;
      c.translate(tx + sw / 2 + 4, y0 + h - 107); c.rotate(-0.035);           /* debajo del avance, en la columna del texto */
      c.globalAlpha = 0.88; c.strokeStyle = tinta; c.fillStyle = tinta;
      c.lineWidth = 4; c.beginPath(); if (c.roundRect) c.roundRect(-sw / 2, -23, sw, 46, 7); else c.rect(-sw / 2, -23, sw, 46); c.stroke();
      c.lineWidth = 1.5; c.beginPath(); if (c.roundRect) c.roundRect(-sw / 2 + 5, -18, sw - 10, 36, 4); else c.rect(-sw / 2 + 5, -18, sw - 10, 36); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(st, 2, 2);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.restore();

      /* ---------- greca escalonada (xicalcoliuhqui) al pie ---------- */
      var gy = y0 + h - 50, gx0 = x0 + 44, gx1 = x0 + w - 44, u = 44;
      c.save(); c.beginPath(); c.rect(gx0, gy - 26, gx1 - gx0, 30); c.clip();
      c.strokeStyle = P.greca; c.lineWidth = 4;
      for (var gxp = gx0; gxp < gx1; gxp += u) {
        c.beginPath();
        c.moveTo(gxp, gy); c.lineTo(gxp, gy - 22); c.lineTo(gxp + 16, gy - 22); c.lineTo(gxp + 16, gy - 10); c.lineTo(gxp + 8, gy - 10);
        c.moveTo(gxp + 16, gy - 22); c.lineTo(gxp + 23, gy - 22); c.lineTo(gxp + 23, gy - 15); c.lineTo(gxp + 30, gy - 15); c.lineTo(gxp + 30, gy - 8);
        c.lineTo(gxp + 37, gy - 8); c.lineTo(gxp + 37, gy); c.lineTo(gxp + u, gy);
        c.stroke();
      }
      c.restore();
    }
    function pintarSello(m, sc) {
      var dig = texModo === 'd', c = m.cvS.getContext('2d'), col = dig ? '#38e6d4' : '#d9a441';
      c.clearRect(0, 0, 256, 256);
      c.save(); c.translate(128, 128); c.rotate(-0.18);
      c.strokeStyle = col; c.fillStyle = col; c.globalAlpha = 0.9;
      c.lineWidth = 7; c.beginPath(); c.arc(0, 0, 112, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, 98, 0, Math.PI * 2); c.stroke();
      c.lineWidth = 12; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(-38, 2); c.lineTo(-10, 30); c.lineTo(42, -26); c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 22px ' + FUENTES.sans;
      if ('letterSpacing' in c) c.letterSpacing = '4px';
      c.fillText('SECCIÓN ' + sc.num, 0, -62); c.fillText('COMPLETA', 0, 70);
      c.restore();
      m.texS.needsUpdate = true;
    }
    /* Busca la pared junto al nicho de la semblanza y cuelga ahí la banderola, de canto */
    var rayoB = null;
    function rayoMuseo(x, y, z, dx, dz, lejos) {
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
      if (!o3) return null;
      rayoB = rayoB || rayoNuevo();
      rayoB.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz).normalize()); rayoB.near = 0; rayoB.far = lejos;
      try { var g = rayoB.intersectObject(o3, true); return g.length ? g[0] : null; } catch (e) { return null; }
    }
    function colocarBanderola(sc, f, m) {
      var piso = pisoCache != null ? pisoCache : pisoY(), yc = piso + 4.6;
      yc = Math.min(yc, f.arriba - 0.74);                         /* siempre por debajo del borde de arriba del cuadro */
      var px = -f.nz, pz = f.nx, mejor = null, vO = new THREE.Vector3();
      /* ¿el letrero quedaría delante de alguna foto colgada en esa misma pared? */
      function tapaFoto(wx, wz) {
        var obras = Museo.obras || [];
        for (var i = 0; i < obras.length; i++) {
          var el = obras[i]; if (!el || !el.object3D || !el.__obra) continue;
          el.object3D.getWorldPosition(vO);
          var dx = vO.x - wx, dz = vO.z - wz;
          var aLoLargo = Math.abs(dx * px + dz * pz), hastaPared = Math.abs(dx * f.nx + dz * f.nz);
          if (hastaPared > 0.8) continue;                                       /* está en otra pared */
          var caja = el.__obra.caja, mitad = (caja && caja.w ? caja.w / 2 : 0.9) + 0.35, alto = (caja && caja.h ? caja.h / 2 : 1.0) + 0.85;
          if (aLoLargo < mitad && Math.abs(vO.y - yc) < alto) return true;
        }
        return false;
      }
      function buscar(evitarFotos) {
        var elegido = null;
        [1.9, -1.9, 2.3, -2.3, 2.8, -2.8, 3.4, -3.4, 4.1, -4.1].forEach(function (k) {
          if (elegido && elegido.k * k > 0 && Math.abs(elegido.k) <= Math.abs(k)) return;
          var sx = f.ox + f.nx * 2.2 + px * k, sz = f.oz + f.nz * 2.2 + pz * k;
          var g = rayoMuseo(sx, yc, sz, -f.nx, -f.nz, 3.4);
          if (!g || g.distance < 1.2) return;                      /* sin pared, o algo estorba enfrente */
          var wx = g.point.x, wz = g.point.z;
          if (rayoMuseo(wx + f.nx * 0.08, yc, wz + f.nz * 0.08, f.nx, f.nz, 2.6)) return;   /* algo cruza donde iría el letrero */
          if (evitarFotos && tapaFoto(wx, wz)) return;             /* hay una foto ahí: se prueba el otro lado del marco */
          if (!elegido || g.distance < elegido.d - 0.3 || Math.abs(k) < Math.abs(elegido.k)) elegido = { k: k, d: g.distance, x: wx, z: wz };
        });
        return elegido;
      }
      mejor = buscar(true) || buscar(false);
      if (!mejor) return null;
      var geo = new THREE.PlaneGeometry(2.45, 1.47);
      var g = new THREE.Group();
      var base = { transparent: true, toneMapped: false, alphaTest: 0.02 };
      var caraA = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texA }, base))));
      var caraB = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texB }, base))));
      caraB.rotation.y = Math.PI;
      g.add(caraA); g.add(caraB);
      var cxB = mejor.x + f.nx * 1.25, czB = mejor.z + f.nz * 1.25;
      g.position.set(cxB, yc, czB);
      g.rotation.y = Math.atan2(px, pz);                          /* de canto: se lee a lo largo del pasillo */
      g.renderOrder = 3;
      return g;
    }
    /* LETRERO COLGANTE (como en las estaciones del tren de vapor): cuelga de las vigas con dos
       cadenas, casi al centro del pasillo por donde se entra a la sección, y de frente al camino
       que traen las huellas (de la sección anterior a la semblanza). Las dos caras son iguales.
       - Se mide la altura de las vigas (o del techo) justo arriba; el letrero queda por encima
         de la cabeza y las cadenas suben hasta ahí.
       - Si a los lados hay muros cerca, se recorre o se hace un poco más chico para no chocar.
       - Va en la puerta por la que entras a la sala de esa sección, al centro y ya adentro,
         de frente como un letrero de andén: nunca de lado ni en diagonal, y no gira. */
    var vigasCaja;
    function cajaVigas() {
      if (vigasCaja !== undefined) return vigasCaja;
      vigasCaja = null;
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'), nodo = null;
      if (o3) o3.traverse(function (o) { if (!nodo && o.name && /^vigas?/i.test(o.name)) nodo = o; });
      if (nodo) { var b = new THREE.Box3().setFromObject(nodo); if (!b.isEmpty()) vigasCaja = b; }
      return vigasCaja;
    }
    var rayoV = null, ARRIBA_V = null, DESDE_V = null;
    /* piezas sueltas del modelo (la cruz, el arco, el torito, la ofrenda…): no son techo */
    function esAdornoSuelto(o) {
      for (var q = o; q; q = q.parent) {
        var n = q.name || '';
        if (/^adorno[_\s.-]*arq/i.test(n)) return false;
        if (/^adorno[_\s.-]/i.test(n)) return true;
      }
      return false;
    }
    function techoArriba(x, y, z) {
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
      if (!o3) return null;
      rayoV = rayoV || rayoNuevo(); ARRIBA_V = ARRIBA_V || new THREE.Vector3(0, 1, 0); DESDE_V = DESDE_V || new THREE.Vector3();
      DESDE_V.set(x, y, z); rayoV.set(DESDE_V, ARRIBA_V); rayoV.near = 0.05; rayoV.far = 30;
      try {
        var g = rayoV.intersectObject(o3, true);
        for (var i = 0; i < g.length; i++) {
          var mat = Array.isArray(g[i].object.material) ? g[i].object.material[0] : g[i].object.material;
          if (mat && mat.visible === false) continue;
          if (esAdornoSuelto(g[i].object)) continue;              /* la punta de una cruz no es el techo */
          return g[i].point.y;
        }
      } catch (e) {}
      return null;
    }
    /* entrada de la sección: donde el camino desde la sección anterior entra a su zona */
    function entradaDe(sc, f) {
      var L = secciones(), k = L.indexOf(sc), prev = k > 0 ? L[k - 1] : null, fp = prev && frenteFijo(prev), dx, dz;
      if (fp) { dx = fp.x; dz = fp.z; }
      else { var j = document.getElementById('player'); if (!j) return null; dx = j.object3D.position.x; dz = j.object3D.position.z; }
      var ok = rej.ancho, a = soltar(idx(f.x, f.z), ok), b = soltar(idx(dx, dz), ok);
      if (a < 0 || b < 0 || a === b) return null;
      var d = dijkstra([a], ok, true, 400);
      if (!isFinite(d[b])) return null;
      var W = rej.W, H = rej.H, cel = [b], i = b, n = 0;
      while (d[i] > 0 && n++ < 4000) {
        var x = i % W, z = (i / W) | 0, mej = -1, md = d[i];
        for (var q = 0; q < 8; q++) {
          var v = VEC[q], nx = x + v[0], nz = z + v[1];
          if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var jj = nz * W + nx;
          if (ok[jj] && d[jj] < md) { md = d[jj]; mej = jj; }
        }
        if (mej < 0) break;
        cel.push(mej); i = mej;
      }
      if (cel.length < 4) return null;
      /* PRIMERO: la puerta por la que se entra a la sala de esta sección. Se recorre el camino
         desde la semblanza hacia atrás y la primera "puerta" que aparece es la de su sala:
         un paso angosto con muro (no vitrina) a los dos lados y libre hacia adelante y hacia atrás.
         El letrero queda en el centro de esa puerta, ya dentro de la sala, de frente a quien entra. */
      var yR = (pisoCache != null ? pisoCache : pisoY()) + 1.5;
      for (var pi = cel.length - 4; pi >= 3; pi -= 2) {
        var pc = cel[pi];
        if (d[pc] < 2.2) continue;
        var e0 = cel[pi - 3], e1 = cel[Math.min(cel.length - 1, pi + 3)];
        var ej = ejeDe(cx(e1) - cx(e0), cz(e1) - cz(e0)), qx = -ej[1], qz = ej[0], X0 = cx(pc), Z0 = cz(pc);
        var hi = rayoMuseo(X0, yR, Z0, -qx, -qz, 4.5), hd = rayoMuseo(X0, yR, Z0, qx, qz, 4.5);
        if (!hi || !hd || esVitrina(hi) || esVitrina(hd) || hi.distance + hd.distance > 6.5 || hi.distance + hd.distance < 1.2) continue;
        if (rayoMuseo(X0, yR, Z0, ej[0], ej[1], 2.2) || rayoMuseo(X0, yR, Z0, -ej[0], -ej[1], 2.2)) continue;
        var centro = (hd.distance - hi.distance) / 2, dentro = Math.min(1.6, Math.max(0.6, d[pc] - 1.8));
        return { x: X0 + qx * centro + ej[0] * dentro, z: Z0 + qz * centro + ej[1] * dentro, tx: ej[0], tz: ej[1], puerta: true,
          px: X0 + qx * centro, pz: Z0 + qz * centro };
      }
      var zd = zona(sc), total = d[b], elegido = -1;
      for (var c2 = 0; c2 < cel.length; c2++) {
        var ci = cel[c2], recorrido = total - d[ci];
        if (zd && zd[ci] <= ZONA + 1.5 && d[ci] >= 2.5 && recorrido >= 2) { elegido = c2; break; }
      }
      if (elegido < 0) {                                     /* camino corto: a media distancia, sin pasar de 6 m */
        var meta = Math.min(6, total * 0.5);
        for (c2 = 0; c2 < cel.length; c2++) if (d[cel[c2]] <= meta) { elegido = c2; break; }
      }
      if (elegido < 0) return null;
      var a0 = cel[Math.max(0, elegido - 3)], a1 = cel[Math.min(cel.length - 1, elegido + 3)];
      var ejB = ejeDe(cx(a1) - cx(a0), cz(a1) - cz(a0)), tx = ejB[0], tz = ejB[1], tl = 1;
      /* casi al centro del pasillo: la casilla más alejada de los muros, cerca del camino */
      var c0 = cel[elegido], best = c0, bd = rej.dm[c0];
      alrededor(cx(c0), cz(c0), 1.2, function (jx) { if (ok[jx] && rej.dm[jx] > bd + 0.05) { bd = rej.dm[jx]; best = jx; } });
      return { x: cx(best), z: cz(best), tx: tx / tl, tz: tz / tl };
    }
    /* el museo está trazado a escuadra: el letrero siempre queda de frente (nunca en diagonal ni de lado) */
    function ejeDe(tx, tz) { return Math.abs(tx) >= Math.abs(tz) ? [tx >= 0 ? 1 : -1, 0] : [0, tz >= 0 ? 1 : -1]; }
    function esVitrina(g) { for (var o = g && g.object; o; o = o.parent) if (o.name && /^vitrina/i.test(o.name)) return true; return false; }
    /* Desde la puerta se busca el centro de la sala: se mide de la puerta al muro de enfrente y
       de muro a muro a lo ancho, por encima de las vitrinas (justo debajo de las vigas). */
    var rayoAb = null;
    function topeAbajo(x, y, z) {
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
      if (!o3) return null;
      rayoAb = rayoAb || rayoNuevo();
      rayoAb.set(new THREE.Vector3(x, y, z), new THREE.Vector3(0, -1, 0)); rayoAb.near = 0; rayoAb.far = 12;
      try { var g = rayoAb.intersectObject(o3, true); return g.length ? g[0].point.y : null; } catch (er) { return null; }
    }
    /* LETRERO AL CENTRO, SIN ESTORBAR (letreros: "centro"): centrado a lo ancho del cuarto de la sección, hacia el
       fondo, sobre la pieza principal (el torito, la ofrenda, la cruz) y colgado arriba, junto al techo, de frente a
       quien entra. Si algo de abajo sube hasta esa altura, se recorre lo mínimo hacia la puerta. */
    function alEntrarDeSala(e) {
      var piso = pisoCache != null ? pisoCache : pisoY(), vc = cajaVigas();
      var yA = vc ? Math.max(piso + 2, vc.min.y - 0.3) : piso + 5.6;
      var fondo = 0;
      [1.2, 2.2, 3.2].some(function (a) {
        var fr = rayoMuseo(e.px + e.tx * a, yA, e.pz + e.tz * a, e.tx, e.tz, 40);
        if (fr && fr.distance > 2) { fondo = a + fr.distance; return true; }
        return false;
      });
      /* hacia el fondo: sobre la pieza principal de la sección (cerca de la mitad del cuarto) */
      var base = fondo ? Math.max(2.4, Math.min(fondo - 2.5, fondo * 0.45)) : 4;
      var cxS = e.px + e.tx * base, czS = e.pz + e.tz * base, qx = -e.tz, qz = e.tx;
      var li = rayoMuseo(cxS, yA, czS, -qx, -qz, 30), ld = rayoMuseo(cxS, yA, czS, qx, qz, 30);
      if (li && ld) { var mid = (ld.distance - li.distance) / 2; cxS += qx * mid; czS += qz * mid; }
      /* cuelga arriba, junto al techo: solo estorba si algo de abajo sube hasta ahí (el arco y la punta de una cruz);
         entonces se recorre lo mínimo hacia la puerta */
      var techoL = techoArriba(cxS, piso + 1.2, czS); if (techoL == null && vc) techoL = vc.min.y; if (techoL == null) techoL = piso + 6;
      /* sin pasar de un techo normal (en un tragaluz o una linternilla no se sube hasta arriba) */
      var arribaL = Math.min(techoL - 0.2, vc ? vc.min.y - 0.1 : techoL - 0.2, piso + 6.4);
      e.tope = arribaL;
      var bajo = arribaL - 1.5 - 0.3, yR = arribaL + 0.15;
      var libre = function (x, z) {
        for (var u = -1.6; u <= 1.61; u += 0.4) for (var w = -0.5; w <= 0.51; w += 0.25) {
          var y = topeAbajo(x + qx * u + e.tx * w, yR, z + qz * u + e.tz * w); if (y != null && y > bajo) return false;
        }
        return true;
      };
      /* ¿lo de abajo sube hasta la altura del letrero (una cruz con su arco)? Entonces el letrero no va encima ni
         delante pegado (taparía la cruz) ni detrás (la cruz lo taparía): se cuelga más cerca de la puerta, donde,
         visto desde la entrada, queda por arriba de la cruz y se ven los dos completos */
      var alto = -Infinity;
      for (var u2 = -1.6; u2 <= 1.61; u2 += 0.4) for (var w2 = -0.6; w2 <= 0.61; w2 += 0.3) {
        var yy = topeAbajo(cxS + qx * u2 + e.tx * w2, yR, czS + qz * u2 + e.tz * w2); if (yy != null && yy > alto) alto = yy;
      }
      if (alto > bajo) {
        var jug = document.getElementById('player'), cam = jug && jug.getAttribute('caminante');
        var ojo = piso + ((cam && +cam.alturaOjos) || 3.2), abajoL = arribaL - 1.5;
        var dVer = alto > ojo ? (abajoL - ojo) / (alto - ojo) * (base - 0.6) - 0.4 : base;
        base = Math.max(2.4, Math.min(base, dVer));
        var x0 = e.px + e.tx * base, z0 = e.pz + e.tz * base;
        var li2 = rayoMuseo(x0, yA, z0, -qx, -qz, 30), ld2 = rayoMuseo(x0, yA, z0, qx, qz, 30);
        if (li2 && ld2) { var mid2 = (ld2.distance - li2.distance) / 2; x0 += qx * mid2; z0 += qz * mid2; }
        cxS = x0; czS = z0;
      }
      for (var paso = 0; paso <= base - 1.6; paso += 0.4) {
        var x = cxS - e.tx * paso, z = czS - e.tz * paso;
        if (libre(x, z)) { e.x = x; e.z = z; e.antes = true; return; }
      }
      e.x = cxS; e.z = czS; e.antes = true;
    }
    function alCentroDeSala(e) {
      var piso = pisoCache != null ? pisoCache : pisoY(), vc = cajaVigas();
      var yA = vc ? Math.max(piso + 2, vc.min.y - 0.3) : piso + 5.6;           /* por encima de las vitrinas */
      /* el rayo sale ya dentro de la sala (desde la puerta chocaba con el muro sobre el arco) */
      var fondo = 0;
      [1.2, 2.2, 3.2].some(function (a) {
        var fr = rayoMuseo(e.px + e.tx * a, yA, e.pz + e.tz * a, e.tx, e.tz, 40);
        if (fr && fr.distance > 2) { fondo = a + fr.distance; return true; }
        return false;
      });
      if (!fondo) { e.x = e.px + e.tx * 5; e.z = e.pz + e.tz * 5; return; }   /* sin medida: bien adentro, lejos del arco */
      var MIN = Math.min(5, fondo * 0.45);                                    /* nunca más cerca que esto de la puerta */
      var base = Math.max(MIN, fondo / 2), cxS = e.px + e.tx * base, czS = e.pz + e.tz * base;
      var qx = -e.tz, qz = e.tx;
      var li = rayoMuseo(cxS, yA, czS, -qx, -qz, 30), ld = rayoMuseo(cxS, yA, czS, qx, qz, 30);
      if (li && ld) { var mid = (ld.distance - li.distance) / 2; cxS += qx * mid; czS += qz * mid; }
      /* que no quede encima de una vitrina alta: se mueve poco a poco hacia la puerta o hacia el fondo */
      var bajo = piso + (+CONFIG.letreroAltura || 4.9) - 1.5 - 0.15;
      var libre = function (x, z) {
        for (var u = -1.3; u <= 1.31; u += 0.65) { var y = topeAbajo(x + qx * u, yA, z + qz * u); if (y != null && y > bajo) return false; }
        return true;
      };
      var pasos = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, 3, -3];   /* primero hacia el fondo */
      for (var i = 0; i < pasos.length; i++) {
        var dist = base + pasos[i];
        if (dist < MIN || dist > fondo - 1.5) continue;               /* ni junto al arco ni pegado al muro del fondo */
        var x = cxS + e.tx * pasos[i], z = czS + e.tz * pasos[i];
        if (libre(x, z)) { e.x = x; e.z = z; return; }
      }
      e.x = cxS; e.z = czS;                                           /* mejor al centro que en el arco de la puerta */
    }
    /* VIGAS DEL EDIFICIO (objeto "vigas" del .glb): cada viga suelta es un tramo recto. El letrero de
       cada sección se cuelga de la viga de SU zona (la más cercana a sus obras), a lo largo de la viga.
       Si dos secciones caen bajo la misma viga, se reparten a lo largo de ella sin encimarse. */
    var vigasTramos;
    function tramosDeVigas() {
      if (vigasTramos !== undefined) return vigasTramos;
      vigasTramos = [];
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
      if (!o3) return vigasTramos;
      var nodos = [];
      o3.traverse(function (o) { if (o.name && /^vigas?([\s_.-]|\d|$)/i.test(o.name)) nodos.push(o); });
      var v = new THREE.Vector3(), piezas = [];
      nodos.forEach(function (nodo) {
        nodo.updateWorldMatrix(true, true);
        nodo.traverse(function (o) {
          if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
          var pos = o.geometry.attributes.position, n = pos.count, P = new Float32Array(n * 3);
          for (var i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z; }
          /* piezas sueltas: vértices unidos por triángulos (o en el mismo lugar) */
          var raiz = new Int32Array(n), clave = {};
          for (i = 0; i < n; i++) raiz[i] = i;
          var buscar = function (a) { while (raiz[a] !== a) { raiz[a] = raiz[raiz[a]]; a = raiz[a]; } return a; };
          var unir = function (a, b) { a = buscar(a); b = buscar(b); if (a !== b) raiz[a] = b; };
          for (i = 0; i < n; i++) {
            var k = Math.round(P[i * 3] * 200) + ',' + Math.round(P[i * 3 + 1] * 200) + ',' + Math.round(P[i * 3 + 2] * 200);
            if (clave[k] != null) unir(i, clave[k]); else clave[k] = i;
          }
          var ix = o.geometry.index;
          if (ix) for (i = 0; i + 2 < ix.count; i += 3) { unir(ix.getX(i), ix.getX(i + 1)); unir(ix.getX(i), ix.getX(i + 2)); }
          else for (i = 0; i + 2 < n; i += 3) { unir(i, i + 1); unir(i, i + 2); }
          var grupos = {};
          for (i = 0; i < n; i++) { var r = buscar(i); (grupos[r] || (grupos[r] = [])).push(i); }
          var esMadera = /viga|madera|wood/i.test(((Array.isArray(o.material) ? o.material[0] : o.material) || {}).name || '');
          Object.keys(grupos).forEach(function (r) {
            var l = grupos[r]; if (l.length < 3) return;
            var pts = new Float32Array(l.length * 3);
            l.forEach(function (j, q) { pts[q * 3] = P[j * 3]; pts[q * 3 + 1] = P[j * 3 + 1]; pts[q * 3 + 2] = P[j * 3 + 2]; });
            piezas.push({ P: pts, mat: Array.isArray(o.material) ? o.material[0] : o.material, madera: esMadera });
          });
        });
      });
      /* Una viga puede venir en piezas sueltas (sus costados en un material y arriba/abajo en otro):
         se juntan las piezas que están en el mismo lugar y van en la misma dirección, y luego se mide la viga. */
      function medir(pts) {
        var m = pts.length / 3, mx = 0, mz = 0, ymin = Infinity, ymax = -Infinity, j;
        for (j = 0; j < m; j++) { mx += pts[j * 3]; mz += pts[j * 3 + 2]; ymin = Math.min(ymin, pts[j * 3 + 1]); ymax = Math.max(ymax, pts[j * 3 + 1]); }
        mx /= m; mz /= m;
        var sxx = 0, sxz = 0, szz = 0;
        for (j = 0; j < m; j++) { var dx = pts[j * 3] - mx, dz = pts[j * 3 + 2] - mz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
        var ang = 0.5 * Math.atan2(2 * sxz, sxx - szz), dx0 = Math.cos(ang), dz0 = Math.sin(ang), t0 = Infinity, t1 = -Infinity, w = 0;
        for (j = 0; j < m; j++) {
          var ax = pts[j * 3] - mx, az = pts[j * 3 + 2] - mz, t = ax * dx0 + az * dz0;
          t0 = Math.min(t0, t); t1 = Math.max(t1, t); w = Math.max(w, Math.abs(-ax * dz0 + az * dx0));
        }
        return { x: mx, z: mz, dx: dx0, dz: dz0, t0: t0, t1: t1, y: ymin, ymax: ymax, ancho: w * 2 };
      }
      piezas.forEach(function (pz) { pz.m = medir(pz.P); });
      var usada = piezas.map(function () { return false; });
      for (var a = 0; a < piezas.length; a++) {
        if (usada[a]) continue;
        usada[a] = true;
        var juntas = [piezas[a]], A = piezas[a].m, cambio = true;
        while (cambio) {
          cambio = false;
          for (var b = 0; b < piezas.length; b++) {
            if (usada[b]) continue;
            var Bm = piezas[b].m;
            var cerca = juntas.some(function (q) {
              var Q = q.m, paralelo = Math.abs(Q.dx * Bm.dx + Q.dz * Bm.dz) > 0.94;
              return paralelo && Math.hypot(Q.x - Bm.x, Q.z - Bm.z) < 1.2 && Math.abs((Q.t1 - Q.t0) - (Bm.t1 - Bm.t0)) < 1.5 &&
                     Bm.y < Q.ymax + 0.3 && Q.y < Bm.ymax + 0.3;
            });
            if (cerca) { usada[b] = true; juntas.push(piezas[b]); cambio = true; }
          }
        }
        var total = 0; juntas.forEach(function (q) { total += q.P.length; });
        var todo = new Float32Array(total), off = 0;
        juntas.forEach(function (q) { todo.set(q.P, off); off += q.P.length; });
        var M = medir(todo);
        if (M.t1 - M.t0 < 2 || M.t1 - M.t0 < M.ancho * 2 * 2) continue;          /* no es una viga (pieza chica o cuadrada) */
        var mad = juntas.filter(function (q) { return q.madera; })[0] || juntas[0];
        M.mat = mad.mat;
        vigasTramos.push(M);
      }
      if (DEPURAR) console.info('[Sala 3D] Vigas para letreros: ' + vigasTramos.length);
      return vigasTramos;
    }
    /* VIGA PROPIA DE CADA SECCIÓN (salas por zonas o por temas, como la sala 3):
       la sección 2 cuelga su letrero al CENTRO de la viga de la zona 2, la 3 en la de la zona 3, etc.
       La sección 1 se queda como estaba. Devuelve { numSección: viga } */
    var vigaPropia;
    function vigasPorSeccion() {
      if (vigaPropia !== undefined) return vigaPropia;
      vigaPropia = null;
      var V = tramosDeVigas(), Z = Museo.zonasSala;
      if (!V.length || CONFIG.letrerosEnVigas === false || CONFIG.vigaPorSeccion === false) return vigaPropia;
      var porZonas = Z && sectoresDeSala(), seguida = typeof salaSecuencial === 'function' && salaSecuencial();
      if (!porZonas && !seguida) return vigaPropia;                     /* sala 1 y demás: sin cambios */
      vigaPropia = {};
      if (porZonas) {
        var porZona = {};
        V.forEach(function (vg) {
          var a = Math.atan2(vg.z - Z.cz, vg.x - Z.cx) - Z.a1, zona = ((Math.round(a / Z.paso) % Z.N) + Z.N) % Z.N + 1;
          if (!porZona[zona]) porZona[zona] = vg;
        });
        if (zonasConNombre()) {                                         /* cada sección, en la viga de la zona que lleva su nombre */
          Object.keys((Museo.sala && Museo.sala.infoSecciones) || {}).forEach(function (k) {
            var z = zonaDeSeccion(+k);
            if (z && !porZona[z]) porZona[z] = vigaGemela(z, porZona, Z);   /* su zona no tiene viga: se pone una igual a la de al lado */
            if (z && porZona[z]) vigaPropia[k] = porZona[z];
          });
        } else Object.keys(porZona).forEach(function (z) { if (+z >= 2) vigaPropia[z] = porZona[z]; });
      } else {
        /* sin zonas: las vigas en el orden en que se llega a ellas desde donde apareces → secciones 2, 3… */
        var j = document.getElementById('player'), yo = j ? j.object3D.position : { x: 0, z: 0 };
        V.slice().sort(function (a, b) { return Math.hypot(a.x - yo.x, a.z - yo.z) - Math.hypot(b.x - yo.x, b.z - yo.z); })
          .forEach(function (vg, i) { vigaPropia[i + 2] = vg; });
      }
      console.info('[Sala 3D] Letreros en viga: ' + Object.keys(vigaPropia).map(function (n) {
        var vg = vigaPropia[n]; return 'sección ' + n + ' → viga en x ' + vg.x.toFixed(1) + ', z ' + vg.z.toFixed(1);
      }).join(' · '));
      return vigaPropia;
    }
    /* VIGA GEMELA: si la zona de una sección no tiene viga en el modelo, se toma la viga de la zona más
       cercana que sí tiene, se gira alrededor del centro de la sala hasta su zona (la sala es un octágono:
       queda en el mismo lugar relativo) y se agrega una viga de madera igual, para que el letrero de la
       sección cuelgue en su lugar, como el de las demás. CONFIG.vigasGemelas = false lo apaga. */
    function vigaGemela(z, porZona, Z) {
      if (CONFIG.vigasGemelas === false) return null;
      var ref = null, refZ = 0, mejor = Infinity;
      Object.keys(porZona).forEach(function (k) {
        var vg = porZona[k]; if (!vg || vg.gemela) return;
        var d = Math.abs(+k - z); d = Math.min(d, Z.N - d);
        if (d < mejor) { mejor = d; ref = vg; refZ = +k; }
      });
      if (!ref) return null;
      var ang = (z - refZ) * Z.paso, c = Math.cos(ang), sn = Math.sin(ang);
      var rx = ref.x - Z.cx, rz = ref.z - Z.cz;
      var vg = {
        x: Z.cx + rx * c - rz * sn, z: Z.cz + rx * sn + rz * c,
        dx: ref.dx * c - ref.dz * sn, dz: ref.dx * sn + ref.dz * c,
        t0: ref.t0, t1: ref.t1, y: ref.y, ymax: ref.ymax, ancho: ref.ancho, mat: ref.mat, gemela: true
      };
      try {                                                             /* la viga de madera, igual a la original */
        var largo = vg.t1 - vg.t0, alto = Math.max(0.12, (ref.ymax != null ? ref.ymax : ref.y + 0.3) - ref.y);
        var mat = ref.mat || new THREE.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.85 });
        var viga = sinRaycast(new THREE.Mesh(new THREE.BoxGeometry(largo, alto, Math.max(0.1, vg.ancho)), mat));
        var tm = (vg.t0 + vg.t1) / 2;
        viga.position.set(vg.x + vg.dx * tm, vg.y + alto / 2, vg.z + vg.dz * tm);
        viga.rotation.y = Math.atan2(-vg.dz, vg.dx);
        viga.name = 'viga-gemela-zona-' + z;
        var esc = document.querySelector('a-scene'); if (esc && esc.object3D) esc.object3D.add(viga);
      } catch (er) { console.warn('[Sala 3D] No se pudo poner la viga de la zona ' + z + ':', er); }
      return vg;
    }
    /* reparto: cada sección (líder de su letrero) → { viga, t } */
    var repartoVigas = null, repartoN = -1;
    function vigaDeSeccion(sc) {
      var V = tramosDeVigas();
      if (!V.length || CONFIG.letrerosEnVigas === false) return null;
      var propias = vigasPorSeccion();
      if (propias && (sc.num >= 2 || zonasConNombre()) && propias[sc.num]) {
        var vp = propias[sc.num];
        return { v: vp, t: (vp.t0 + vp.t1) / 2, k: 1 };                 /* al centro de su viga */
      }
      if (!repartoVigas || repartoN !== secN) {
        repartoVigas = {}; repartoN = secN;
        var bl = bloquesLetrero(), porViga = {};
        secciones().forEach(function (s2) {
          var b = bl[s2.num]; if (b && b.lider !== s2) return;
          if (propias && (s2.num >= 2 || zonasConNombre()) && propias[s2.num]) return;   /* ya tiene su viga propia */
          /* SOLO si la viga pasa justo encima de SU sección (frente a sus obras): así cada letrero queda en su
             sección, como en el mapa, y no se juntan varios en la misma viga lejos de sus obras */
          var f2 = frenteFijo(s2), px = f2 ? f2.x : s2.cx, pz = f2 ? f2.z : s2.cz, mejor = -1, md = Infinity, mt = 0;
          V.forEach(function (vg, i) {
            var t = (px - vg.x) * vg.dx + (pz - vg.z) * vg.dz;
            if (t < vg.t0 - 0.5 || t > vg.t1 + 0.5) return;                /* la viga no llega hasta aquí */
            var d = Math.abs(-(px - vg.x) * vg.dz + (pz - vg.z) * vg.dx);
            if (d < md) { md = d; mejor = i; mt = t; }
          });
          if (mejor < 0 || md > (+CONFIG.vigaDistancia || 3.2)) return;   /* sin viga encima: se cuelga a la entrada de su sección */
          /* el letrero en viga queda a lo largo de ella; si la viga corre a lo largo del pasillo, desde el
             pasillo se vería de canto. Ahí se cuelga atravesado, al centro y de frente a quien llega. */
          try {
            var vgc = V[mejor], hx = vgc.x + vgc.dx * mt, hz = vgc.z + vgc.dz * mt, yR = (pisoCache != null ? pisoCache : pisoY()) + 1.5;
            var tramo = function (dx, dz) { var a = rayoMuseo(hx, yR, hz, dx, dz, 30), b = rayoMuseo(hx, yR, hz, -dx, -dz, 30); return (a ? a.distance : 30) + (b ? b.distance : 30); };
            var aLoLargo = tramo(vgc.dx, vgc.dz), atravesado = tramo(-vgc.dz, vgc.dx);
            if (aLoLargo > atravesado * 1.25) return;
          } catch (er) {}
          (porViga[mejor] || (porViga[mejor] = [])).push({ sc: s2, t: mt, d: md });
        });
        Object.keys(porViga).forEach(function (i) {
          var vg = V[i], orillaL = 1.75, sepL = +CONFIG.vigaSeparacion || 3.8, ok = [];
          /* cada uno en su lugar (sin repartirlos); si dos chocan, se queda el que está más cerca de su viga
             y el otro se cuelga a la entrada de su sección */
          porViga[i].sort(function (a2, b2) { return a2.d - b2.d; }).forEach(function (q) {
            q.t = Math.max(vg.t0 + orillaL, Math.min(vg.t1 - orillaL, q.t));
            if (ok.some(function (o) { return Math.abs(o.t - q.t) < sepL; })) return;
            ok.push(q);
          });
          var l = ok;
          /* si esta viga es también la viga propia de otra sección (cuyo letrero va al centro),
             el de aquí se recorre hacia su punta para que no se encimen */
          var esPropia = propias && Object.keys(propias).some(function (n) { return propias[n] === vg; });
          if (esPropia) {
            var mid = (vg.t0 + vg.t1) / 2, sep = +CONFIG.vigaSeparacion || 4, orilla = 1.75;
            l.forEach(function (q) {
              if (Math.abs(q.t - mid) >= sep) return;
              var lado = q.t < mid ? -1 : 1, t2 = mid + lado * sep;
              if (t2 < vg.t0 + orilla || t2 > vg.t1 - orilla) { lado = -lado; t2 = mid + lado * sep; }
              q.t = Math.max(vg.t0 + orilla, Math.min(vg.t1 - orilla, t2));
            });
          }
          l.forEach(function (q) { repartoVigas[q.sc.num] = { v: vg, t: q.t, k: q.k || 1 }; });
        });
      }
      return repartoVigas[sc.num] || null;
    }
    function colgarDeViga(sc, m, rv) {
      var vg = rv.v, x = vg.x + vg.dx * rv.t, z = vg.z + vg.dz * rv.t;
      var piso = pisoCache != null ? pisoCache : pisoY(), ALTO = 1.5, ANCHO = 3.2, k = Math.min(1, rv.k || 1);
      var arriba = Math.min(vg.y - 0.3, piso + (+CONFIG.letreroAltura || 4.9));
      if (arriba - ALTO * k < piso + 2.6) k = Math.max(0.5, Math.min(k, (arriba - piso - 2.6) / ALTO));
      var g = new THREE.Group(), geo = new THREE.PlaneGeometry(ANCHO, ALTO);
      var base = { transparent: true, toneMapped: false, alphaTest: 0.02 };
      var caraA = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texA }, base))));
      var caraB = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texB }, base))));
      caraB.rotation.y = Math.PI;
      g.add(caraA); g.add(caraB);
      m.matCadena = new THREE.MeshBasicMaterial({ color: texModo === 'd' ? '#7d93ab' : '#2a1a10', toneMapped: false });
      /* cadenas hasta la cara de abajo de la viga, con su abrazadera */
      var largo = (vg.y - arriba) / k + 0.02;
      [-1.069, 1.069].forEach(function (u) {
        if (largo <= 0.05) return;
        var c = sinRaycast(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, largo, 6), m.matCadena));
        c.position.set(u, ALTO / 2 + largo / 2, 0); g.add(c);
        var abr = sinRaycast(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.05, Math.max(0.12, vg.ancho / k + 0.04)), m.matCadena));
        abr.position.set(u, ALTO / 2 + largo, 0); g.add(abr);
      });
      g.scale.setScalar(k);
      g.position.set(x, arriba - ALTO * k / 2, z);
      m.yawBase = m.yaw = Math.atan2(-vg.dz, vg.dx);                     /* a lo largo de la viga: se lee al recorrer el pasillo */
      g.rotation.y = m.yaw;
      g.renderOrder = 3;
      m.colgante = true; m.enViga = true;
      m.cvA.width = m.cvB.width = 1024; m.cvA.height = m.cvB.height = 480;
      return g;
    }
    /* SALAS CON LETRERO ANTES DE LA PUERTA (sala 1): el letrero no va en las vigas; cuelga del techo
       atravesado de pared a pared, al centro, justo antes del arco por el que se entra a la sección,
       de frente a quien viene caminando. CONFIG.letreroAntesDePuerta = [1] (ids de sala) o en data.js,
       en la sala: letreros: "puerta". */
    function letreroAntesDePuerta() {
      var sala = Museo.sala || {};
      if (sala.letreros === 'puerta') return true;
      if (sala.letreros === 'vigas') return false;
      var l = CONFIG.letreroAntesDePuerta; return Array.isArray(l) && l.indexOf(+sala.id) >= 0;
    }
    /* El letrero va DENTRO de su sección (el cuarto donde están sus obras), cerca del arco por el que
       se entra, atravesado de pared a pared, al centro y de frente a quien entra. */
    function antesDePuerta(e) {
      var piso = pisoCache != null ? pisoCache : pisoY(), vc = cajaVigas();
      var yA = vc ? Math.max(piso + 2, vc.min.y - 0.3) : piso + 4.2;
      /* al centro de la sección: a la mitad del cuarto, entre el arco y el muro de enfrente */
      var dentro = 3.5;
      var fondo = rayoMuseo(e.px + e.tx * 0.8, yA, e.pz + e.tz * 0.8, e.tx, e.tz, 30);
      if (fondo) dentro = Math.max(0.9, (fondo.distance + 0.8) * (CONFIG.letreroCentroSeccion != null ? +CONFIG.letreroCentroSeccion : 0.5));
      var x = e.px + e.tx * dentro, z = e.pz + e.tz * dentro;
      centrarAtravesado(e, x, z, yA);
    }
    function centrarAtravesado(e, x, z, yA) {
      var qx = -e.tz, qz = e.tx;
      var li = rayoMuseo(x, yA, z, -qx, -qz, 20), ld = rayoMuseo(x, yA, z, qx, qz, 20);
      if (li && ld) { var mid = (ld.distance - li.distance) / 2; x += qx * mid; z += qz * mid; }
      e.x = x; e.z = z; e.antes = true;
    }
    /* sin camino calculado (p. ej. la primera sección): en el cuarto de sus obras, a lo ancho del cuarto
       y de frente a lo largo de él */
    function enSuCuarto(sc, f) {
      var piso = pisoCache != null ? pisoCache : pisoY(), vc = cajaVigas(), yA = vc ? Math.max(piso + 2, vc.min.y - 0.3) : piso + 4.2;
      var x = f ? f.x : sc.cx, z = f ? f.z : sc.cz;
      var tramo = function (dx, dz) { var a = rayoMuseo(x, yA, z, dx, dz, 30), b = rayoMuseo(x, yA, z, -dx, -dz, 30); return (a ? a.distance : 30) + (b ? b.distance : 30); };
      var largoX = tramo(1, 0), largoZ = tramo(0, 1), e = largoX >= largoZ ? { tx: 1, tz: 0 } : { tx: 0, tz: 1 };
      /* al centro del cuarto también a lo largo */
      var fa = rayoMuseo(x, yA, z, e.tx, e.tz, 30), fb = rayoMuseo(x, yA, z, -e.tx, -e.tz, 30);
      if (fa && fb) { var m2 = (fa.distance - fb.distance) / 2; x += e.tx * m2; z += e.tz * m2; }
      /* mira hacia la entrada del jugador (de donde suele venir la gente) */
      var j = document.getElementById('player');
      if (j) { var p = j.object3D.position; if ((p.x - x) * e.tx + (p.z - z) * e.tz > 0) { e.tx = -e.tx; e.tz = -e.tz; } }
      centrarAtravesado(e, x, z, yA);
      return e;
    }
    /* LETRERO AL CENTRO DE SU SECCIÓN (data.js, en la sala: letreros: "centro"): no se cuelga de la viga más
       cercana a la primera obra, sino centrado a lo ancho del cuarto de la sección, hacia el fondo (sobre la pieza
       principal) y arriba junto al techo, de frente a quien entra (ver alEntrarDeSala). */
    function letreroAlCentro() {
      var sala = Museo.sala || {};
      if (sala.letreros === 'centro') return true;
      var L = CONFIG.letreroAlCentro;
      return Array.isArray(L) && L.map(String).indexOf(String(sala.id)) >= 0;
    }
    function colocarColgante(sc, f, m) {
      var antes = letreroAntesDePuerta(), centro = !antes && letreroAlCentro();
      var rv = antes || centro ? null : vigaDeSeccion(sc);
      if (rv) { try { return colgarDeViga(sc, m, rv); } catch (er) { console.warn('[Sala 3D] Letrero en viga no disponible:', er); } }
      var e = null;
      try { e = entradaDe(sc, f); } catch (er) { e = null; }
      if (antes) {
        /* siempre sale, y siempre dentro de su sección */
        try {
          if (e && e.puerta) antesDePuerta(e);
          else e = enSuCuarto(sc, f);
        } catch (er) { if (!e) return null; }
      } else if (centro) {
        /* con puerta: al centro del cuarto, de frente a esa puerta; sin puerta: al centro del cuarto donde están sus obras */
        if (e && e.puerta) { try { alEntrarDeSala(e); } catch (er) {} }
        else { try { e = enSuCuarto(sc, { x: sc.cx, z: sc.cz }); } catch (er) { e = null; } }
        if (!e) return null;
      } else {
        if (!e) return null;
        if (e.puerta) { try { alCentroDeSala(e); } catch (er) {} }
      }
      var piso = pisoCache != null ? pisoCache : pisoY(), k = 1, ALTO = 1.5, ANCHO = 3.2;
      var vc = cajaVigas(), techo = techoArriba(e.x, piso + 5.3, e.z);
      if (techo == null) techo = techoArriba(e.x, piso + 1.2, e.z);
      if (techo == null && vc) techo = vc.min.y;
      if (techo == null) techo = piso + 6;
      var arriba = Math.min(techo - 0.25, piso + (+CONFIG.letreroAltura || 4.9));   /* más abajo: a la vista de quien entra */
      if (e.antes) arriba = Math.max(arriba, Math.min(techo - 0.2, vc ? vc.min.y - 0.1 : techo - 0.2));   /* antes del arco: arriba, junto al techo */
      if (e.tope != null) arriba = Math.min(e.tope, techo - 0.2);         /* al centro de la sección: a la altura que se midió libre */
      if (arriba - ALTO < piso + 2.6) k = Math.max(0.55, (arriba - piso - 2.6) / ALTO);   /* techo bajo: más chico */
      var px = -e.tz, pz = e.tx, yc = arriba - ALTO * k / 2, mitad = ANCHO * k / 2;
      /* muros a los lados: se recorre (o se achica) para no chocar */
      var gi = rayoMuseo(e.x, yc, e.z, -px, -pz, 6), gd = rayoMuseo(e.x, yc, e.z, px, pz, 6);
      var di = gi ? gi.distance : 6, dd = gd ? gd.distance : 6;
      if (di + dd < ANCHO * k + 0.5) { k = Math.max(0.45, (di + dd - 0.5) / ANCHO); mitad = ANCHO * k / 2; yc = arriba - ALTO * k / 2; }
      var corre = 0;
      if (di < mitad + 0.25) corre = mitad + 0.25 - di;
      else if (dd < mitad + 0.25) corre = -(mitad + 0.25 - dd);
      var x = e.x + px * corre, z = e.z + pz * corre;
      var geo = new THREE.PlaneGeometry(ANCHO, ALTO), g = new THREE.Group();
      var base = { transparent: true, toneMapped: false, alphaTest: 0.02 };
      var caraA = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texA }, base))));
      var caraB = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial(Object.assign({ map: m.texB }, base))));
      caraB.rotation.y = Math.PI;
      g.add(caraA); g.add(caraB);
      /* cadenas de verdad desde el letrero hasta la viga (en el dibujo ya van las primeras argollas) */
      m.matCadena = new THREE.MeshBasicMaterial({ color: texModo === 'd' ? '#7d93ab' : '#2a1a10', toneMapped: false });
      var yaw = Math.atan2(-e.tx, -e.tz), ux = Math.cos(yaw), uz = -Math.sin(yaw);
      [-1.069, 1.069].forEach(function (u) {
        var hy = techoArriba(x + ux * u * k, arriba - 0.05, z + uz * u * k);
        var largo = ((hy != null ? Math.min(hy, piso + 12) : techo) - arriba) / k + 0.02;
        if (largo <= 0.05) return;
        var c = sinRaycast(new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, largo, 6), m.matCadena));
        c.position.set(u, ALTO / 2 + largo / 2, 0); g.add(c);
        var gancho = sinRaycast(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.08), m.matCadena));
        gancho.position.set(u, ALTO / 2 + largo, 0); g.add(gancho);
      });
      g.scale.setScalar(k);
      g.position.set(x, yc, z);
      m.yawBase = m.yaw = yaw;                                  /* de frente a quien entra a la sala siguiendo las huellas */
      g.rotation.y = m.yaw;
      g.renderOrder = 3;
      m.colgante = true;
      m.cvA.width = m.cvB.width = 1024; m.cvA.height = m.cvB.height = 480;   /* lienzo del letrero de estación */
      return g;
    }
    /* (sin uso: el letrero queda fijo, de frente a la puerta de su sala) */
    function apuntarLetreros() {
      var mueve = false, calma = quieta();
      for (var nn in marcas) {
        var m = marcas[nn], L = m.letrero;
        if (!m.colgante || !L) continue;
        var meta = m.yawBase;
        if (vis && ruta && !suave && +nn === aroSec) {
          var p = L.position, pts = ruta.pts, mejor = Infinity, bi = -1;
          for (var i = 1; i < pts.length; i++) {
            var mx = (pts[i][0] + pts[i - 1][0]) / 2, mz = (pts[i][1] + pts[i - 1][1]) / 2, dd = (mx - p.x) * (mx - p.x) + (mz - p.z) * (mz - p.z);
            if (dd < mejor) { mejor = dd; bi = i; }
          }
          if (bi > 0 && mejor < 25) {
            var tx = pts[bi - 1][0] - pts[bi][0], tz = pts[bi - 1][1] - pts[bi][1];   /* hacia la semblanza */
            if (tx * tx + tz * tz > 1e-4) meta = Math.atan2(-tx, -tz);
          }
        }
        /* las dos caras son iguales: basta girar hasta 90° hacia el lado más corto */
        var dif = meta - m.yaw;
        dif = Math.atan2(Math.sin(dif), Math.cos(dif));
        if (dif > Math.PI / 2) dif -= Math.PI; else if (dif < -Math.PI / 2) dif += Math.PI;
        if (Math.abs(dif) < 0.002) continue;
        m.yaw += calma ? dif : dif * 0.05;
        L.rotation.y = m.yaw;
        mueve = true;
      }
      if (mueve) actividad(200);
    }
    /* GRUPOS: las secciones cuyos personajes comparten "grupo" en data.js (p. ej. el Colectivo
       Buscando Nuestras Raíces: David, Marco y Héctor en las secciones 8 y 9) llevan UN solo
       letrero, con el nombre del grupo, sus integrantes y el avance de todas sus obras. */
    var BLOQUES = null, bloquesN = -1;
    function grupoDeSec(sc) {
      for (var i = 0; i < sc.obras.length; i++) {
        var it = sc.obras[i].el.__obra && sc.obras[i].el.__obra.item;
        if (it && esPersonaje(it) && limpiarTexto(it.grupo)) return limpiarTexto(it.grupo);
      }
      return '';
    }
    function bloquesLetrero() {
      var L = secciones();
      if (BLOQUES && bloquesN === secN) return BLOQUES;
      var porNombre = {}, gente = {};
      BLOQUES = {};
      L.forEach(function (sc) {
        var g = grupoDeSec(sc);
        if (!g) { BLOQUES[sc.num] = { lider: sc, datos: sc }; return; }
        var b = porNombre[g];
        if (!b) { b = porNombre[g] = { lider: sc, datos: { num: sc.num, nombre: g, obras: [], secs: [], integrantes: [] } }; gente[g] = []; }
        BLOQUES[sc.num] = b;
        b.datos.obras = b.datos.obras.concat(sc.obras);
        if (b.datos.secs.indexOf(sc.num) < 0) b.datos.secs.push(sc.num);
        sc.obras.forEach(function (o) {
          var ob = o.el.__obra, it = ob && ob.item;
          if (it && esPersonaje(it)) gente[g].push({ s: ob.seccion || 1, o: ob.ordenPunto || 0, n: limpiarTexto(it.nombre || it.titulo).replace(/\.$/, '') });
        });
      });
      Object.keys(porNombre).forEach(function (g) {
        var d = porNombre[g].datos;
        d.secs.sort(function (a, b) { return a - b; });
        gente[g].sort(function (a, b) { return a.s - b.s || a.o - b.o; }).forEach(function (x) { if (x.n && d.integrantes.indexOf(x.n) < 0) d.integrantes.push(x.n); });
      });
      bloquesN = secN;
      return BLOQUES;
    }
    /* ------------------------------------------------------------------
       PLANO DEL RECORRIDO (en el empty "Punto_mapa" del edificio)
       Un plano de pared como los de las estaciones y museos de antes: el edificio
       visto desde arriba, la RUTA de las secciones trazada como vía de tren
       (por donde de verdad se camina, de estación en estación), cada sección como
       una estación numerada, "Usted está aquí" donde está colgado el plano y la
       lista de estaciones con el nombre de cada personaje.
       - Mide lo que mide el empty (Display Size 1: ancho = escala X × 2, alto = escala Z × 2).
       - Está orientado "hacia adelante": lo que tienes enfrente al mirarlo queda arriba.
       - Se repinta solo cuando cambia tu avance: estación vista (llena), la que sigue
         (con brillo y "PRÓXIMA") y las que faltan.
       ------------------------------------------------------------------ */
    var mapaP = null;               /* { malla, cv, tex, base, firma, n, d, w, h, ... } */
    function buscarPuntoMapa() {
      var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'), nodo = null;
      if (!o3) return null;
      o3.traverse(function (o) { if (!nodo && o.name && /^punto[\s_.-]*mapa/i.test(o.name)) nodo = o; });
      if (!nodo) {                                                        /* puede no ser hijo del modelo */
        var raiz = mm.object3D;
        raiz.traverse(function (o) { if (!nodo && o.name && /^punto[\s_.-]*mapa/i.test(o.name)) nodo = o; });
      }
      return nodo;
    }
    function caminoEntre(ax, az, bx, bz) {
      var niveles = [rej.ancho, rej.suelto, rej.niveles[3] || rej.suelto];
      for (var nv = 0; nv < niveles.length; nv++) {
        var ok = niveles[nv], a = soltar(idx(bx, bz), ok), b = soltar(idx(ax, az), ok);
        if (a < 0 || b < 0) continue;
        /* dic. 2026: se detiene al llegar (antes recorría toda la sala por cada tramo del plano: tirones de ~1 s) */
        var d = dijkstra([a], ok, true, 600, { casilla: b, extra: 0 });
        if (!isFinite(d[b])) continue;
        var W = rej.W, H = rej.H, pts = [[ax, az]], i = b, n = 0;
        while (d[i] > 0 && n++ < 6000) {
          var x = i % W, z = (i / W) | 0, mej = -1, md = d[i];
          for (var q = 0; q < 8; q++) {
            var v = VEC[q], nx = x + v[0], nz = z + v[1];
            if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
            var jj = nz * W + nx;
            if (ok[jj] && d[jj] < md) { md = d[jj]; mej = jj; }
          }
          if (mej < 0) break;
          i = mej; if (n % 3 === 0) pts.push([cx(i), cz(i)]);
        }
        pts.push([bx, bz]);
        for (var it = 0; it < 2; it++) {                                  /* curvas suaves (Chaikin) */
          var sv = [pts[0]];
          for (var k = 0; k < pts.length - 1; k++) {
            var p = pts[k], q2 = pts[k + 1];
            sv.push([p[0] * 0.75 + q2[0] * 0.25, p[1] * 0.75 + q2[1] * 0.25], [p[0] * 0.25 + q2[0] * 0.75, p[1] * 0.25 + q2[1] * 0.75]);
          }
          sv.push(pts[pts.length - 1]); pts = sv;
        }
        return pts;
      }
      return [[ax, az], [bx, bz]];
    }
    /* estaciones del recorrido, en orden (un colectivo cuenta como una sola estación) */
    function estacionesMapa() {
      var bl = bloquesLetrero(), out = [];
      secciones().forEach(function (sc) {
        var b = bl[sc.num] || { lider: sc, datos: sc };
        if (b.lider !== sc) return;
        var f = frenteFijo(sc); if (!f) return;
        var d = b.datos, secs = d.secs && d.secs.length > 1 ? d.secs : null;
        out.push({ sc: sc, datos: d, x: f.x, z: f.z, num: secs ? secs[0] + '·' + secs[secs.length - 1] : String(sc.num),
          /* si la sección tiene nombre propio en data.js (salas por temas: "Salud", "La Espiga"…), sale ese;
             si no, el del referente (como en la sala 1) */
          nombre: (d === sc ? (sc.evento || sc.nombre) : d.nombre) || 'Archivo personal', gente: d.integrantes && d.integrantes.length > 1 ? d.integrantes : null, secs: secs || [sc.num] });
      });
      return out;
    }
    function crearMapa() {
      var nodo = buscarPuntoMapa(), ps = Museo.sala && Museo.sala.plano;
      /* sin empty "Punto_mapa" en el modelo (p. ej. Museo2.glb): el plano va donde diga data.js →
         sala.plano: { x, z, y, ancho, alto, mirar } (mirar = hacia dónde ve, en grados: 0 = hacia +z del plano) */
      var sinEmpty = !nodo && ps && typeof ps === 'object' && typeof ps.x === 'number' && typeof ps.z === 'number';
      if (!nodo && !sinEmpty) { mapaP = false; return; }
      var pos = new THREE.Vector3(), q = new THREE.Quaternion(), es = new THREE.Vector3(1.5, 1.5, 1), n = new THREE.Vector3(0, 0, 1);
      if (nodo) {
        nodo.updateWorldMatrix(true, false);
        nodo.getWorldPosition(pos); nodo.getWorldQuaternion(q); nodo.getWorldScale(es);
        n.set(0, 0, 1).applyQuaternion(q); n.y = 0; if (n.lengthSq() < 1e-4) n.set(0, 0, 1); n.normalize();
      } else {
        var am = (+ps.mirar || 0) * Math.PI / 180; n.set(Math.sin(am), 0, Math.cos(am));
        pos.set(ps.x, typeof ps.y === 'number' ? ps.y : 4.5, ps.z);
      }
      var w = Math.max(0.6, Math.abs(es.x) * 2), h = Math.max(0.6, Math.abs(es.y) * 2);
      /* data.js → sala.plano: { x, y, z, ancho, alto } mueve o achica el plano sin tocar el empty
         (por ejemplo, para dejarle su muro a la recepción); lo que no se escriba se queda como en Blender */
      if (ps && typeof ps === 'object') {
        if (typeof ps.x === 'number') pos.x = ps.x; if (typeof ps.y === 'number') pos.y = ps.y; if (typeof ps.z === 'number') pos.z = ps.z;
        if (+ps.ancho > 0.6) w = +ps.ancho; if (+ps.alto > 0.6) h = +ps.alto;
      }
      /* si hay un muro detrás (a menos de 2.5 m), el plano se pega a él */
      var atras = rayoMuseo(pos.x + n.x * 0.2, pos.y, pos.z + n.z * 0.2, -n.x, -n.z, 2.7);
      if (atras && atras.distance > 0.05) pos.set(atras.point.x + n.x * 0.05, pos.y, atras.point.z + n.z * 0.05);
      var ar = w / h, LADO = ESTA_TACTIL ? 1024 : 2048, CW = ar >= 1 ? LADO : Math.round(LADO * ar), CH = ar >= 1 ? Math.round(LADO / ar) : LADO;
      var cv = document.createElement('canvas'); cv.width = CW; cv.height = CH;
      var tex = texturaCanvas(cv); tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
      var g = new THREE.Group();
      var placa = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })));
      placa.position.z = 0.045; g.add(placa);
      var matF = new THREE.MeshBasicMaterial({ color: texModo === 'd' ? '#0b1426' : '#24170d', toneMapped: false });
      var fondo = sinRaycast(new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, h + 0.14, 0.06), matF));
      fondo.position.z = 0.012; g.add(fondo);
      g.position.copy(pos);
      g.rotation.y = Math.atan2(n.x, n.z);
      g.renderOrder = 2;
      grupo.add(g);
      mapaP = { g: g, cv: cv, tex: tex, matF: matF, w: w, h: h, n: n, x: pos.x, z: pos.z, firma: '', base: null, baseVer: '' };
    }
    function pintarMapa(meta) {
      var M = mapaP, cv = M.cv, c = cv.getContext('2d'), W = cv.width, H = cv.height, s = W / 2048;
      var dig = texModo === 'd', MONO = '"Courier Prime", "Courier New", monospace';
      var P = dig ? {
        papel: ['#0f1d36', '#0a1427'], marco: '#06101f', marco2: '#38e6d4', tinta: '#e9f1f8', suave: '#8ea4bc', muro: '#5d7a9c', muroSombra: 'rgba(0,0,0,0.5)',
        reja: 'rgba(56,230,212,0.07)', via: '#38e6d4', viaBase: '#05101e', acento: '#d9b24c', hecha: '#38e6d4', pend: '#8ea4bc', banda: '#050b16', bandaTxt: '#38e6d4', aqui: '#ff6b6b'
      } : {
        papel: ['#f7eed6', '#e8d6aa'], marco: '#3a2414', marco2: '#c9932f', tinta: '#2c2013', suave: '#6b5539', muro: '#5a3f26', muroSombra: 'rgba(60,35,15,0.25)',
        reja: 'rgba(90,60,30,0.08)', via: '#9a3b1f', viaBase: '#2c2013', acento: '#a9762f', hecha: '#4f7a35', pend: '#8a7356', banda: '#3d2414', bandaTxt: '#f4ead0', aqui: '#c0392b'
      };
      var esp = function (px) { if ('letterSpacing' in c) c.letterSpacing = (px * s) + 'px'; };
      var F = function (peso, tam, fam) { return peso + ' ' + Math.round(tam * s) + 'px ' + fam; };
      var rr = function (x, y, w, h, r) { c.beginPath(); if (c.roundRect) c.roundRect(x, y, w, h, r); else c.rect(x, y, w, h); };
      c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round'; c.textBaseline = 'alphabetic';

      /* ---- papel, marco y cuadrícula ---- */
      var gp = c.createLinearGradient(0, 0, 0, H); gp.addColorStop(0, P.papel[0]); gp.addColorStop(1, P.papel[1]);
      c.fillStyle = P.marco; c.fillRect(0, 0, W, H);
      var m0 = 34 * s; c.fillStyle = gp; c.fillRect(m0, m0, W - m0 * 2, H - m0 * 2);
      c.strokeStyle = P.marco2; c.lineWidth = 4 * s; c.strokeRect(m0 + 16 * s, m0 + 16 * s, W - (m0 + 16 * s) * 2, H - (m0 + 16 * s) * 2);
      c.lineWidth = 1.5 * s; c.strokeRect(m0 + 26 * s, m0 + 26 * s, W - (m0 + 26 * s) * 2, H - (m0 + 26 * s) * 2);
      c.strokeStyle = P.reja; c.lineWidth = 1;
      for (var gx = m0; gx < W - m0; gx += 64 * s) { c.beginPath(); c.moveTo(gx, m0); c.lineTo(gx, H - m0); c.stroke(); }
      for (var gy = m0; gy < H - m0; gy += 64 * s) { c.beginPath(); c.moveTo(m0, gy); c.lineTo(W - m0, gy); c.stroke(); }
      if (!dig) {                                                         /* manchas de papel viejo */
        var sd = 4242, az = function () { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; };
        for (var mk = 0; mk < 14; mk++) {
          var rx = m0 + az() * (W - m0 * 2), ry = m0 + az() * (H - m0 * 2), rd = (60 + az() * 140) * s, gm = c.createRadialGradient(rx, ry, 0, rx, ry, rd);
          gm.addColorStop(0, 'rgba(150,110,60,0.08)'); gm.addColorStop(1, 'rgba(150,110,60,0)'); c.fillStyle = gm; c.fillRect(rx - rd, ry - rd, rd * 2, rd * 2);
        }
      }

      /* ---- encabezado ---- */
      var hx = m0 + 50 * s, hy = m0 + 50 * s, hw = W - hx * 2, hh = 190 * s;
      c.fillStyle = P.banda; rr(hx, hy, hw, hh, 10 * s); c.fill();
      c.strokeStyle = P.marco2; c.lineWidth = 3 * s; rr(hx + 10 * s, hy + 10 * s, hw - 20 * s, hh - 20 * s, 6 * s); c.stroke();
      c.fillStyle = dig ? '#38e6d4' : '#f2c96e';                          /* pirámide del Sol */
      [[60, 14], [46, 14], [32, 14], [18, 12]].forEach(function (e, i) { c.fillRect(hx + 110 * s - e[0] * s, hy + hh / 2 + 44 * s - (i + 1) * 18 * s, e[0] * 2 * s, e[1] * s); });
      c.beginPath(); c.arc(hx + 110 * s, hy + hh / 2 - 48 * s, 11 * s, 0, Math.PI * 2); c.fill();
      c.fillStyle = P.bandaTxt; c.textAlign = 'left';
      c.font = F('700', 26, MONO); esp(8); c.fillText('PLANO DEL RECORRIDO', hx + 200 * s, hy + 62 * s);
      esp(2); c.font = F('700', 70, FUENTES.serif);
      var sala = Museo.sala || {}, titulo = 'Sala ' + numeroSala(sala.id), sub = limpiarTexto(sala.nombre).replace(/\.$/, '');
      c.fillText(titulo, hx + 200 * s, hy + 138 * s);
      var tw0 = c.measureText(titulo).width;
      c.font = F('italic 500', 30, FUENTES.serif); esp(0); c.fillStyle = dig ? '#8ea4bc' : '#d8c39a';
      var subL = envolverTexto(c, sub, hw - 260 * s - tw0 - 30 * s, 2);
      subL.forEach(function (l, i) { c.fillText(l, hx + 200 * s + tw0 + 30 * s, hy + (subL.length > 1 ? 104 : 126) * s + i * 36 * s); });
      esp(0);

      var top = hy + hh + 40 * s, bot = H - m0 - 160 * s;
      /* orientación: lo que está frente a quien mira el plano queda arriba */
      var dx = -M.n.x, dz = -M.n.z, rx0 = -dz, rz0 = dx;
      var u = function (x, z) { return x * rx0 + z * rz0; }, v = function (x, z) { return -(x * dx + z * dz); };
      /* límites del edificio (por los muros) */
      var umin = Infinity, umax = -Infinity, vmin = Infinity, vmax = -Infinity, i, N = rej.N, lleno = rej.muro || rej.lleno;   /* solo la estructura */
      for (i = 0; i < N; i++) if (lleno[i]) { var ux = u(cx(i), cz(i)), vz = v(cx(i), cz(i)); if (ux < umin) umin = ux; if (ux > umax) umax = ux; if (vz < vmin) vmin = vz; if (vz > vmax) vmax = vz; }
      var est = estacionesMapa();
      est.forEach(function (e) { umin = Math.min(umin, u(e.x, e.z)); umax = Math.max(umax, u(e.x, e.z)); vmin = Math.min(vmin, v(e.x, e.z)); vmax = Math.max(vmax, v(e.x, e.z)); });
      if (!isFinite(umin)) return;
      /* acomodo: si el edificio sale ancho, el plano va arriba a todo lo ancho y las estaciones abajo
         en dos columnas; si sale alto, el plano a la izquierda y las estaciones a la derecha */
      var ancho = (umax - umin) / Math.max(1, vmax - vmin), libreW = W - (m0 + 50 * s) * 2, abajo = ancho > 1.15;
      var ax0, ax1, ay0, ay1, lx, ly, listaW, listaH, cols;
      if (abajo) {
        ax0 = m0 + 50 * s; ax1 = W - m0 - 50 * s; ay0 = top; ay1 = top + Math.min((bot - top) * 0.7, libreW / ancho + 40 * s);
        lx = ax0; ly = ay1 + 30 * s; listaW = libreW; listaH = bot - ly; cols = 2;
      } else {
        listaW = Math.max(470 * s, W * 0.3); lx = W - m0 - 50 * s - listaW; ly = top; listaH = bot - top; cols = 1;
        ax0 = m0 + 50 * s; ax1 = lx - 40 * s; ay0 = top; ay1 = bot;
      }
      var esc = Math.min((ax1 - ax0) / (umax - umin + 2), (ay1 - ay0) / (vmax - vmin + 2));
      var ox = ax0 + ((ax1 - ax0) - (umax - umin) * esc) / 2, oy = ay0 + ((ay1 - ay0) - (vmax - vmin) * esc) / 2;
      var P2 = function (x, z) { return [ox + (u(x, z) - umin) * esc, oy + (v(x, z) - vmin) * esc]; };

      /* muros (un cuadrito por casilla del plano), con sombra */
      var lado = Math.max(1.5, G * esc + 0.6);
      [[P.muroSombra, 3 * s], [P.muro, 0]].forEach(function (capa) {
        c.fillStyle = capa[0];
        for (i = 0; i < N; i++) if (lleno[i]) { var p = P2(cx(i), cz(i)); c.fillRect(p[0] - lado / 2 + capa[1], p[1] - lado / 2 + capa[1], lado, lado); }
      });

      /* ---- la vía: la ruta caminando, de estación en estación ---- */
      if (M.rutasVer !== rejVer + ':' + est.length) {
        M.rutas = [];
        for (var r = 0; r < est.length - 1; r++) M.rutas.push(caminoEntre(est[r].x, est[r].z, est[r + 1].x, est[r + 1].z));
        M.rutasVer = rejVer + ':' + est.length;
      }
      var hecho = function (e) { return !pendientes(e.datos); };
      M.rutas.forEach(function (pts, k) {
        var recorrida = hecho(est[k]) && hecho(est[k + 1]);
        var tr = function () { c.beginPath(); pts.forEach(function (p, j) { var q = P2(p[0], p[1]); if (j) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); };
        c.strokeStyle = P.viaBase; c.lineWidth = 15 * s; c.globalAlpha = recorrida ? 0.9 : 0.55; tr(); c.stroke();
        c.strokeStyle = recorrida ? P.hecha : P.via; c.lineWidth = 9 * s; tr(); c.stroke();
        c.globalAlpha = 1;
        c.strokeStyle = dig ? '#05101e' : '#f7eed6'; c.lineWidth = 3 * s; c.setLineDash([10 * s, 12 * s]); tr(); c.stroke(); c.setLineDash([]);   /* durmientes */
        /* flecha de sentido a la mitad del tramo */
        var mid = Math.floor(pts.length / 2), a = P2(pts[Math.max(0, mid - 2)][0], pts[Math.max(0, mid - 2)][1]), b = P2(pts[Math.min(pts.length - 1, mid + 2)][0], pts[Math.min(pts.length - 1, mid + 2)][1]);
        var ang = Math.atan2(b[1] - a[1], b[0] - a[0]), m = P2(pts[mid][0], pts[mid][1]);
        c.save(); c.translate(m[0], m[1]); c.rotate(ang);
        c.fillStyle = P.acento; c.strokeStyle = P.viaBase; c.lineWidth = 3 * s;
        c.beginPath(); c.moveTo(16 * s, 0); c.lineTo(-10 * s, -13 * s); c.lineTo(-4 * s, 0); c.lineTo(-10 * s, 13 * s); c.closePath(); c.stroke(); c.fill();
        c.restore();
      });

      guardarVia(M, P2, W, H, est);
      /* ---- estaciones ---- */
      M.zonas = []; M.est = est;
      est.forEach(function (e, k) {
        var p = P2(e.x, e.z), hech = hecho(e), sig = meta && e.secs.indexOf(meta.num) >= 0, R = (e.secs.length > 1 ? 40 : 34) * s;
        M.zonas.push({ k: k, x: p[0], y: p[1], r: R * 1.7 });
        if (M.hover === k) {                                              /* la que apuntas: aro y "Ir a…" */
          c.strokeStyle = P.acento; c.lineWidth = 6 * s; c.setLineDash([12 * s, 8 * s]);
          c.beginPath(); c.arc(p[0], p[1], R + 16 * s, 0, Math.PI * 2); c.stroke(); c.setLineDash([]);
        }
        if (sig) {                                                        /* la que sigue: halo */
          var gh = c.createRadialGradient(p[0], p[1], R, p[0], p[1], R * 2.6);
          gh.addColorStop(0, dig ? 'rgba(56,230,212,0.55)' : 'rgba(240,197,106,0.75)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = gh; c.beginPath(); c.arc(p[0], p[1], R * 2.6, 0, Math.PI * 2); c.fill();
        }
        c.fillStyle = P.viaBase; c.beginPath(); c.arc(p[0] + 3 * s, p[1] + 4 * s, R, 0, Math.PI * 2); c.fill();
        c.fillStyle = hech ? P.hecha : (sig ? (dig ? '#d9b24c' : '#f0c56a') : (dig ? '#0a1427' : '#fbf4e2'));
        c.beginPath(); c.arc(p[0], p[1], R, 0, Math.PI * 2); c.fill();
        c.strokeStyle = hech ? (dig ? '#e9f1f8' : '#f7eed6') : (dig && !sig ? '#8ea4bc' : P.viaBase); c.lineWidth = 5 * s; c.stroke();
        c.fillStyle = hech ? (dig ? '#04121a' : '#fbf4e2') : (sig ? '#2c2013' : P.tinta);
        c.font = F('700', e.secs.length > 1 ? 30 : 36, FUENTES.serif); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(e.num, p[0], p[1] + 2 * s); c.textBaseline = 'alphabetic';
        if (M.hover !== k && (k === 0 || k === est.length - 1)) {          /* inicio y llegada */
          c.font = F('700', 20, MONO); esp(4);
          var t = k === 0 ? 'INICIO' : 'LLEGADA', tw = c.measureText(t).width + 26 * s;
          c.fillStyle = P.banda; rr(p[0] - tw / 2, p[1] - R - 50 * s, tw, 34 * s, 6 * s); c.fill();
          c.fillStyle = P.bandaTxt; c.fillText(t, p[0] + 2 * s, p[1] - R - 26 * s); esp(0);
        }
      });

      /* ---- "estás aquí" es la persona EN VIVO (marcador aparte, ver mapaVivo); aquí solo se guarda
         cómo pasar del edificio al plano y el recuadro donde puede moverse ---- */
      M.tf = { ox: ox, oy: oy, esc: esc, umin: umin, vmin: vmin, rx0: rx0, rz0: rz0, dx: dx, dz: dz, CW: W, CH: H, ax0: ax0, ax1: ax1, ay0: ay0, ay1: ay1 };
      /* placa pequeña "EL PLANO" donde está colgado (para ubicarse al mirarlo) */
      var pl = P2(M.x, M.z);
      c.fillStyle = P.banda; c.beginPath(); c.moveTo(pl[0], pl[1] - 16 * s); c.lineTo(pl[0] + 14 * s, pl[1]); c.lineTo(pl[0], pl[1] + 16 * s); c.lineTo(pl[0] - 14 * s, pl[1]); c.closePath(); c.fill();
      c.strokeStyle = P.marco2; c.lineWidth = 3 * s; c.stroke();

      /* etiqueta de la estación apuntada: "Ir a la estación N · nombre" */
      if (M.hover != null && est[M.hover]) {
        var eh = est[M.hover], ph = P2(eh.x, eh.z), Rh = (eh.secs.length > 1 ? 40 : 34) * s;
        var nmh = limpiarTexto(eh.nombre).replace(/\.$/, '');
        c.font = F('700', 30, FUENTES.serif); var w1 = c.measureText(nmh).width;
        c.font = F('700', 18, MONO); esp(3); var t1 = (ESTA_TACTIL ? 'TOCA' : 'HAZ CLIC') + ' PARA IR A LA ESTACIÓN ' + eh.num, w2 = c.measureText(t1).width; esp(0);
        var bw = Math.max(w1, w2) + 44 * s, bh = 92 * s, bx = Math.max(ax0, Math.min(ax1 - bw, ph[0] - bw / 2)), by2 = ph[1] - Rh - bh - 26 * s;
        if (by2 < ay0) by2 = ph[1] + Rh + 26 * s;
        c.save(); c.shadowColor = 'rgba(0,0,0,0.4)'; c.shadowBlur = 18 * s; c.shadowOffsetY = 6 * s;
        c.fillStyle = P.banda; rr(bx, by2, bw, bh, 12 * s); c.fill(); c.restore();
        c.strokeStyle = P.acento; c.lineWidth = 3 * s; rr(bx + 6 * s, by2 + 6 * s, bw - 12 * s, bh - 12 * s, 8 * s); c.stroke();
        c.textAlign = 'center'; c.fillStyle = P.bandaTxt; c.font = F('700', 30, FUENTES.serif); c.fillText(nmh, bx + bw / 2, by2 + 44 * s);
        c.fillStyle = dig ? '#38e6d4' : '#f2c96e'; c.font = F('700', 18, MONO); esp(3); c.fillText(t1, bx + bw / 2 + 2 * s, by2 + 74 * s); esp(0);
        c.textAlign = 'left';
      }

      /* ---- lista de estaciones ---- */
      c.fillStyle = dig ? 'rgba(5,11,22,0.55)' : 'rgba(255,250,235,0.65)'; rr(lx, ly, listaW, listaH, 12 * s); c.fill();
      c.strokeStyle = P.marco2; c.lineWidth = 2 * s; rr(lx, ly, listaW, listaH, 12 * s); c.stroke();
      c.fillStyle = P.acento; c.font = F('700', 22, MONO); esp(6); c.textAlign = 'left';
      c.fillText('ESTACIONES · EN ESTE ORDEN', lx + 30 * s, ly + 52 * s); esp(0);
      c.fillStyle = P.acento; c.fillRect(lx + 30 * s, ly + 66 * s, listaW - 60 * s, 2 * s);
      var filas = Math.ceil(est.length / cols), colW = (listaW - (cols - 1) * 10 * s) / cols;
      var filaH = Math.min(132 * s, (listaH - 100 * s) / Math.max(1, filas)), fy, lx0 = lx;
      est.forEach(function (e, ie) {
        var col = Math.floor(ie / filas), fila = ie % filas, lx = lx0 + col * (colW + 10 * s), listaW = colW;
        fy = ly + 92 * s + fila * filaH;
        M.zonas.push({ k: ie, x0: lx + 14 * s, y0: fy + 2 * s, x1: lx + listaW - 14 * s, y1: fy + filaH - 2 * s });
        if (M.hover === ie) { c.strokeStyle = P.acento; c.lineWidth = 3 * s; rr(lx + 14 * s, fy + 4 * s, listaW - 28 * s, filaH - 8 * s, 8 * s); c.stroke(); }
        var hech = hecho(e), sig = meta && e.secs.indexOf(meta.num) >= 0, rr2 = Math.min(28 * s, filaH * 0.3), cyy = fy + filaH / 2;
        if (sig) { c.fillStyle = dig ? 'rgba(56,230,212,0.14)' : 'rgba(240,197,106,0.35)'; rr(lx + 14 * s, fy + 4 * s, listaW - 28 * s, filaH - 8 * s, 8 * s); c.fill(); }
        c.fillStyle = hech ? P.hecha : (sig ? (dig ? '#d9b24c' : '#f0c56a') : 'transparent');
        c.beginPath(); c.arc(lx + 30 * s + rr2, cyy, rr2, 0, Math.PI * 2); if (hech || sig) c.fill();
        c.strokeStyle = dig && !hech && !sig ? '#8ea4bc' : P.viaBase; c.lineWidth = 3 * s; c.stroke();
        c.fillStyle = hech ? (dig ? '#04121a' : '#fbf4e2') : (sig ? '#2c2013' : P.tinta);
        c.font = F('700', e.secs.length > 1 ? 18 : 24, FUENTES.serif); c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(e.num, lx + 30 * s + rr2, cyy + 1 * s); c.textBaseline = 'alphabetic'; c.textAlign = 'left';
        var tx = lx + 30 * s + rr2 * 2 + 18 * s, tw = lx + listaW - 24 * s - tx, nm = limpiarTexto(e.nombre).replace(/\.$/, '');
        var tn = Math.min(32 * s, filaH * 0.36);
        c.fillStyle = P.tinta; c.font = '700 ' + Math.round(tn) + 'px ' + FUENTES.serif;
        var ls = envolverTexto(c, nm, tw, 2), y0 = cyy - (ls.length > 1 ? tn * 0.55 : 0) - 4 * s;
        ls.forEach(function (l, j) { c.fillText(l, tx, y0 + j * tn * 1.05); });
        c.fillStyle = hech ? P.hecha : sig ? P.acento : P.pend; c.font = F('700', 16, MONO); esp(2);
        var vist = e.datos.obras.length - pendientes(e.datos);
        c.fillText((hech ? 'COMPLETA ✓' : sig ? 'PRÓXIMA ›' : 'POR CONOCER') + '  ·  ' + (e.datos.obras.length ? Math.floor(vist / e.datos.obras.length * 100) : 0) + ' %', tx, y0 + (ls.length - 1) * tn * 1.05 + 26 * s);
        esp(0);
      });

      /* ---- simbología ---- */
      var sy = H - m0 - 100 * s, sx = m0 + 60 * s;
      c.font = F('700', 20, MONO); esp(3); c.textAlign = 'left'; c.textBaseline = 'middle';
      var item = function (dibujo, texto) { dibujo(sx, sy); c.fillStyle = P.tinta; c.fillText(texto, sx + 50 * s, sy + 1 * s); sx += 50 * s + c.measureText(texto).width + 60 * s; };
      item(function (x, y) { c.strokeStyle = P.viaBase; c.lineWidth = 14 * s; c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x + 34 * s, y); c.stroke(); c.strokeStyle = P.via; c.lineWidth = 8 * s; c.stroke(); }, 'RUTA DEL TREN');
      item(function (x, y) { c.fillStyle = P.hecha; c.beginPath(); c.arc(x + 14 * s, y, 15 * s, 0, Math.PI * 2); c.fill(); }, 'VISTA');
      item(function (x, y) { c.fillStyle = dig ? '#d9b24c' : '#f0c56a'; c.beginPath(); c.arc(x + 14 * s, y, 15 * s, 0, Math.PI * 2); c.fill(); c.strokeStyle = P.viaBase; c.lineWidth = 3 * s; c.stroke(); }, 'PRÓXIMA');
      item(function (x, y) { c.strokeStyle = dig ? '#8ea4bc' : P.viaBase; c.lineWidth = 3 * s; c.beginPath(); c.arc(x + 14 * s, y, 15 * s, 0, Math.PI * 2); c.stroke(); }, 'POR CONOCER');
      item(function (x, y) { c.fillStyle = P.aqui; c.beginPath(); c.arc(x + 14 * s, y, 15 * s, 0, Math.PI * 2); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + 14 * s, y - 10 * s); c.lineTo(x + 22 * s, y + 7 * s); c.lineTo(x + 14 * s, y + 3 * s); c.lineTo(x + 6 * s, y + 7 * s); c.closePath(); c.fill(); }, 'TÚ, EN VIVO');
      esp(0); c.textBaseline = 'alphabetic';
      c.fillStyle = P.suave; c.font = F('italic 500', 24, FUENTES.serif); c.textAlign = 'right';
      c.fillText(M.enModal ? (ESTA_TACTIL ? 'Toca' : 'Haz clic en') + ' una estación para ir a ella' : (ESTA_TACTIL ? 'Tócalo para verlo en grande' : 'Haz clic en el plano para verlo en grande'), W - m0 - 60 * s, H - m0 - 92 * s);
      c.textAlign = 'left';
      M.tex.needsUpdate = true;
      M.matF.color.set(dig ? '#0b1426' : '#24170d');
      actividad(300);
    }
    /* ---- EL PLANO EN VIVO ----
       - "Tú": una flecha que se mueve por el plano mientras caminas y gira hacia donde miras.
       - Apuntar (mira del centro) a una estación o a su renglón la resalta; clic / toque te lleva. */
    function marcadorYo() {
      var dig = texModo === 'd', cv = M_cvYo || (M_cvYo = document.createElement('canvas')), c, k;
      cv.width = cv.height = 256; c = cv.getContext('2d'); c.clearRect(0, 0, 256, 256);
      var rojo = dig ? '#ff6b6b' : '#c0392b', borde = dig ? '#e9f1f8' : '#fbf4e2';
      var gr = c.createRadialGradient(128, 128, 30, 128, 128, 124); gr.addColorStop(0, dig ? 'rgba(255,107,107,0.45)' : 'rgba(192,57,43,0.4)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = gr; c.beginPath(); c.arc(128, 128, 124, 0, Math.PI * 2); c.fill();               /* halo */
      c.fillStyle = dig ? 'rgba(255,107,107,0.28)' : 'rgba(192,57,43,0.25)';                        /* cono de visión */
      c.beginPath(); c.moveTo(128, 128); c.arc(128, 128, 118, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.arc(131, 134, 44, 0, Math.PI * 2); c.fill();
      c.fillStyle = rojo; c.beginPath(); c.arc(128, 128, 44, 0, Math.PI * 2); c.fill();
      c.strokeStyle = borde; c.lineWidth = 8; c.stroke();
      c.fillStyle = borde; c.beginPath(); c.moveTo(128, 92); c.lineTo(152, 148); c.lineTo(128, 134); c.lineTo(104, 148); c.closePath(); c.fill();   /* flecha */
      return cv;
    }
    var M_cvYo = null, M_cvEt = null;
    function etiquetaYo() {
      var dig = texModo === 'd', cv = M_cvEt || (M_cvEt = document.createElement('canvas')), c = cv.getContext('2d');
      cv.width = 512; cv.height = 128; c.clearRect(0, 0, 512, 128);
      var rojo = dig ? '#ff6b6b' : '#c0392b';
      c.fillStyle = 'rgba(0,0,0,0.35)'; if (c.roundRect) { c.beginPath(); c.roundRect(64, 26, 388, 78, 18); c.fill(); }
      c.fillStyle = rojo; c.beginPath(); if (c.roundRect) c.roundRect(60, 20, 388, 78, 18); else c.rect(60, 20, 388, 78); c.fill();
      c.beginPath(); c.moveTo(236, 98); c.lineTo(254, 122); c.lineTo(272, 98); c.closePath(); c.fill();
      c.fillStyle = '#fff'; c.font = '700 40px "Courier Prime", "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle';
      if ('letterSpacing' in c) c.letterSpacing = '6px';
      c.fillText('ESTÁS AQUÍ', 258, 60);
      return cv;
    }
    function crearYo() {
      var M = mapaP, k = M.w / 4.42;
      M.texYo = texturaCanvas(marcadorYo()); M.texEt = texturaCanvas(etiquetaYo());
      var base = { transparent: true, depthWrite: false, toneMapped: false };
      M.yo = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(0.42 * k, 0.42 * k), new THREE.MeshBasicMaterial(Object.assign({ map: M.texYo }, base))));
      M.et = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(0.5 * k, 0.125 * k), new THREE.MeshBasicMaterial(Object.assign({ map: M.texEt }, base))));
      M.yo.renderOrder = M.et.renderOrder = 4;
      M.g.add(M.yo); M.g.add(M.et);
      M.yo.visible = M.et.visible = false;
      M.k = k;
    }
    var vMp = null, dMp = null, qMp = null;
    function mapaVivo(t, cam) {
      var M = mapaP;
      if (!M || !M.tf || !cam) return;
      if (!M.yo) crearYo();
      vMp = vMp || new THREE.Vector3(); dMp = dMp || new THREE.Vector3();
      cam.getWorldPosition(vMp); cam.getWorldDirection(dMp);
      var dist = Math.hypot(vMp.x - M.x, vMp.z - M.z), cerca = dist < 32;
      if (M.yo.visible !== cerca) { M.yo.visible = M.et.visible = cerca; actividad(200); }
      if (!cerca) { if (M.tren && M.tren.visible) { M.tren.visible = false; M.humo.forEach(function (h) { h.t0 = -1; h.m.visible = false; }); } if (M.hover != null) { M.hover = null; M.firma = ''; revisarMapa(seccionMeta()); } if (M.sobre) { M.sobre = false; mostrarPista(false); } return; }
      trenVivo(t);
      var T = M.tf;
      /* posición de la persona en el plano */
      var u = vMp.x * T.rx0 + vMp.z * T.rz0, v = -(vMp.x * T.dx + vMp.z * T.dz);
      var px = Math.max(T.ax0, Math.min(T.ax1, T.ox + (u - T.umin) * T.esc)), py = Math.max(T.ay0, Math.min(T.ay1, T.oy + (v - T.vmin) * T.esc));
      var lx = (px / T.CW - 0.5) * M.w, ly = (0.5 - py / T.CH) * M.h;
      /* hacia dónde mira */
      var du = dMp.x * T.rx0 + dMp.z * T.rz0, dv = -(dMp.x * T.dx + dMp.z * T.dz);
      var giro = Math.atan2(-dv, du) - Math.PI / 2;
      var pulso = quieta() ? 1 : 1 + Math.sin(t / 260) * 0.08;
      if (Math.abs(M.yo.position.x - lx) + Math.abs(M.yo.position.y - ly) > 0.002 || Math.abs(M.yo.rotation.z - giro) > 0.01 || !quieta()) {
        M.yo.position.set(lx, ly, 0.06); M.yo.rotation.z = giro; M.yo.scale.setScalar(pulso);
        M.et.position.set(lx, ly + 0.2 * M.k + 0.06 * M.k, 0.065);
        if (dist < 14) actividad(120);
      }
      /* apuntar con la mira del centro */
      if (t - (M.tApunta || 0) < 120) return;
      M.tApunta = t;
      /* una obra detrás del plano (otra sala, a través de la pared) no debe mostrarse */
      if (Museo.hover && Museo.mapaTapa(Museo.hover)) {
        var hT = Museo.hover; Museo.hover = null; Museo.obraTapada = hT;
        if (hT.components) for (var cn in hT.components) if (hT.components[cn] && hT.components[cn].alSalir) hT.components[cn].objetivo = 0;
        mostrarObjetivo(null);
      } else if (Museo.obraTapada && !Museo.hover && !Museo.mapaTapa(Museo.obraTapada) && Museo.obraTapada.__alEntrar) Museo.obraTapada.__alEntrar();
      var libre = !(Museo.abierto || Museo.enPortada);
      var k = libre ? zonaEnRayo(vMp, dMp) : null;
      var sobre = libre && dMp.x * M.n.x + dMp.z * M.n.z < -0.05 && rayoAlMapa(vMp, dMp) <= 11 && !Museo.hover;
      if (k !== M.hover || sobre !== !!M.sobre) {
        var cambioK = k !== M.hover;
        M.hover = k; M.sobre = sobre;
        if (cambioK) { M.firma = ''; revisarMapa(seccionMeta()); }   /* se repinta con la estación resaltada */
        document.documentElement.classList.toggle('mm-apuntando', k != null || sobre);
        mostrarPista(sobre && k == null);
        if (cambioK && k != null && typeof Sonido !== 'undefined') Sonido.ui();
      }
    }
    function zonaEnRayo(o, d) {
      var M = mapaP, g = M.g, n = M.n;
      var den = d.x * n.x + d.z * n.z + d.y * 0; if (den > -0.05) return null;          /* hay que mirarlo de frente */
      var t = ((g.position.x - o.x) * n.x + (g.position.z - o.z) * n.z) / den;
      if (t <= 0 || t > 11) return null;
      var hx = o.x + d.x * t, hy = o.y + d.y * t, hz = o.z + d.z * t;
      var ux = Math.cos(g.rotation.y), uz = -Math.sin(g.rotation.y);                     /* eje X del plano */
      var lx = (hx - g.position.x) * ux + (hz - g.position.z) * uz, ly = hy - g.position.y;
      if (Math.abs(lx) > M.w / 2 || Math.abs(ly) > M.h / 2) return null;
      var px = (lx / M.w + 0.5) * M.tf.CW, py = (0.5 - ly / M.h) * M.tf.CH, z = M.zonas || [];
      for (var i = 0; i < z.length; i++) {
        var q = z[i];
        if (q.r != null ? Math.hypot(px - q.x, py - q.y) <= q.r : (px >= q.x0 && px <= q.x1 && py >= q.y0 && py <= q.y1)) return q.k;
      }
      return null;
    }
    /* distancia de un rayo al tablero del plano (Infinity si no lo cruza) */
    function rayoAlMapa(o, d) {
      var M = mapaP; if (!M || !M.g || !M.n) return Infinity;
      var g = M.g, n = M.n, den = d.x * n.x + d.z * n.z;
      if (Math.abs(den) < 1e-4) return Infinity;
      var t = ((g.position.x - o.x) * n.x + (g.position.z - o.z) * n.z) / den;
      if (t <= 0) return Infinity;
      var hx = o.x + d.x * t, hy = o.y + d.y * t, hz = o.z + d.z * t;
      var ux = Math.cos(g.rotation.y), uz = -Math.sin(g.rotation.y);
      var lx = (hx - g.position.x) * ux + (hz - g.position.z) * uz, ly = hy - g.position.y;
      return Math.abs(lx) <= M.w / 2 + 0.12 && Math.abs(ly) <= M.h / 2 + 0.12 ? t : Infinity;
    }
    var pTp = null, oTp = null, dTp = null;
    Museo.mapaTapaRayo = function (o, d, distObra) {
      var tm = rayoAlMapa(o, d);
      return tm < distObra - 0.1;
    };
    Museo.mapaTapa = function (el) {
      if (!mapaP || !mapaP.g || !el || !el.object3D) return false;
      var esc = Museo.escena || document.querySelector('a-scene'); if (!esc || !esc.camera) return false;
      pTp = pTp || new THREE.Vector3(); oTp = oTp || new THREE.Vector3(); dTp = dTp || new THREE.Vector3();
      esc.camera.getWorldPosition(oTp); esc.camera.getWorldDirection(dTp); el.object3D.getWorldPosition(pTp);
      return rayoAlMapa(oTp, dTp) < oTp.distanceTo(pTp) - 0.1;
    };
    function irAEstacion(k) {
      var M = mapaP, e = M && M.est && M.est[k]; if (!e) return;
      var el = e.sc.personaje || (e.sc.obras[0] && e.sc.obras[0].el);
      if (!el) return;
      mostrarAviso('Te llevamos a la estación ' + e.num + (e.nombre ? ' · ' + limpiarTexto(e.nombre).replace(/\.$/, '') : '') + '.', 3200, { icono: 'pasos' });
      M.hover = null; M.firma = ''; revisarMapa(seccionMeta()); document.documentElement.classList.remove('mm-apuntando');
      irAObra(el, false);
    }
    /* clic (mouse capturado: la mira del centro) y toque en la pantalla */
    (function () {
      var rayoT = null, inicioT = null;
      window.addEventListener('mousedown', function (e) {
        if (!mapaP || (mapaP.hover == null && !mapaP.sobre) || !document.pointerLockElement || Museo.abierto || e.button !== 0) return;
        e.stopPropagation();
        if (mapaP.hover != null) irAEstacion(mapaP.hover); else abrirPlano();
      }, true);
      window.addEventListener('keydown', function (e) {
        if ((e.code === 'KeyE' || e.code === 'Enter') && mapaP && !Museo.abierto && !Museo.hover && !plano) {
          if (mapaP.hover != null) { e.preventDefault(); irAEstacion(mapaP.hover); }
          else if (mapaP.sobre) { e.preventDefault(); abrirPlano(); }
        }
      });
      document.addEventListener('touchstart', function (e) { if (e.touches.length === 1) inicioT = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }; }, { passive: true });
      document.addEventListener('touchend', function (e) {
        if (!mapaP || !mapaP.tf || !inicioT || Museo.abierto || !e.target || e.target.tagName !== 'CANVAS') return;
        var tq = e.changedTouches[0], ok = performance.now() - inicioT.t < 350 && Math.hypot(tq.clientX - inicioT.x, tq.clientY - inicioT.y) < 12;
        inicioT = null; if (!ok) return;
        var esc = Museo.escena || document.querySelector('a-scene'); if (!esc || !esc.camera) return;
        var r = e.target.getBoundingClientRect();
        rayoT = rayoT || new THREE.Raycaster();
        rayoT.setFromCamera(new THREE.Vector2((tq.clientX - r.left) / r.width * 2 - 1, -((tq.clientY - r.top) / r.height) * 2 + 1), esc.camera);
        var k = zonaEnRayo(rayoT.ray.origin, rayoT.ray.direction);
        if (k != null) irAEstacion(k);
        else if (rayoT.ray.direction.x * mapaP.n.x + rayoT.ray.direction.z * mapaP.n.z < -0.05 && rayoAlMapa(rayoT.ray.origin, rayoT.ray.direction) <= 11) abrirPlano();
      }, { passive: true });
      /* el botón "Ver obra" del teléfono también lleva a la estación que está en la mira */
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('.mt-ver');
        if (b && mapaP && (mapaP.hover != null || mapaP.sobre) && !b.classList.contains('is-listo')) { e.stopPropagation(); e.preventDefault(); if (mapaP.hover != null) irAEstacion(mapaP.hover); else abrirPlano(); }
      }, true);
    })();
    /* ---------- TREN DE VAPOR QUE RECORRE LA RUTA DEL PLANO ----------
       Sale de INICIO, se detiene un momento en cada estación y llega a LLEGADA; luego vuelve a salir.
       En la pared es una pieza aparte (no se repinta el plano): cuesta casi nada.
       Con "menos movimiento" se queda quieto en la próxima estación, sin humo. */
    var cvTren = null, cvHumo = null;
    function dibujoTren() {
      var dig = texModo === 'd', cv = cvTren || (cvTren = document.createElement('canvas')), c = cv.getContext('2d');
      cv.width = 256; cv.height = 128; c.clearRect(0, 0, 256, 128);
      var cuerpo = dig ? '#0b1a33' : '#2c2013', filo = dig ? '#38e6d4' : '#c9932f', rueda = dig ? '#d9b24c' : '#9a3b1f', luz = dig ? '#7ff3e8' : '#ffe08a';
      c.lineJoin = 'round'; c.lineCap = 'round';
      if (dig) { c.shadowColor = 'rgba(56,230,212,.8)'; c.shadowBlur = 10; }
      /* rieles bajo el tren */
      c.fillStyle = dig ? 'rgba(56,230,212,.35)' : 'rgba(44,32,19,.35)'; c.fillRect(14, 110, 228, 4);
      /* cabina (atrás, izquierda) */
      c.fillStyle = cuerpo; c.beginPath(); c.rect(30, 30, 58, 62); c.fill();
      c.fillStyle = filo; c.fillRect(24, 24, 70, 9);                                   /* techo */
      c.fillStyle = dig ? '#38e6d4' : '#f0c56a'; c.fillRect(42, 42, 32, 22);              /* ventana encendida */
      c.fillStyle = cuerpo; c.fillRect(56, 42, 4, 22);
      /* caldera */
      c.fillStyle = cuerpo; c.beginPath(); if (c.roundRect) c.roundRect(84, 46, 128, 46, 20); else c.rect(84, 46, 128, 46); c.fill();
      c.fillStyle = filo; [112, 150, 186].forEach(function (x) { c.fillRect(x, 46, 6, 46); });   /* aros dorados */
      c.beginPath(); c.arc(130, 46, 10, Math.PI, 0); c.fill();                         /* domo */
      /* chimenea con su boca */
      c.fillStyle = cuerpo; c.fillRect(186, 22, 16, 26);
      c.fillStyle = filo; c.beginPath(); c.moveTo(180, 14); c.lineTo(208, 14); c.lineTo(202, 24); c.lineTo(186, 24); c.closePath(); c.fill();
      /* farol y quitapiedras */
      c.fillStyle = luz; c.beginPath(); c.arc(216, 60, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = filo; c.beginPath(); c.moveTo(210, 92); c.lineTo(240, 106); c.lineTo(210, 106); c.closePath(); c.fill();
      /* chasis y ruedas */
      c.shadowBlur = 0;
      c.fillStyle = cuerpo; c.fillRect(26, 90, 192, 8);
      [[56, 100, 13], [104, 98, 17], [150, 98, 17], [196, 101, 11]].forEach(function (w) {
        c.fillStyle = rueda; c.beginPath(); c.arc(w[0], w[1], w[2], 0, Math.PI * 2); c.fill();
        c.fillStyle = cuerpo; c.beginPath(); c.arc(w[0], w[1], w[2] * 0.35, 0, Math.PI * 2); c.fill();
      });
      c.strokeStyle = filo; c.lineWidth = 4; c.beginPath(); c.moveTo(104, 98); c.lineTo(150, 98); c.stroke();   /* biela */
      return cv;
    }
    function dibujoHumo() {
      var dig = texModo === 'd', cv = cvHumo || (cvHumo = document.createElement('canvas')), c = cv.getContext('2d');
      cv.width = cv.height = 64; c.clearRect(0, 0, 64, 64);
      var g = c.createRadialGradient(28, 26, 4, 32, 32, 30);
      g.addColorStop(0, dig ? 'rgba(200,245,255,0.95)' : 'rgba(255,253,245,0.98)'); g.addColorStop(0.55, dig ? 'rgba(127,243,232,0.55)' : 'rgba(225,212,190,0.7)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.arc(32, 32, 31, 0, Math.PI * 2); c.fill();
      return cv;
    }
    /* la vía completa en coordenadas del plano (0..1), con las paradas */
    function guardarVia(M, P2, W, H, est) {
      var pts = [], s = [0], paradas = [0];
      (M.rutas || []).forEach(function (seg, k) {
        seg.forEach(function (p, j) {
          if (k > 0 && j === 0) return;
          var q = P2(p[0], p[1]); pts.push([q[0] / W, q[1] / H]);
          if (pts.length > 1) { var a = pts[pts.length - 2], b = pts[pts.length - 1]; s.push(s[s.length - 1] + Math.hypot((b[0] - a[0]) * W, (b[1] - a[1]) * H) / W); }
        });
        paradas.push(s[s.length - 1]);
      });
      M.via = pts.length > 1 ? { pts: pts, s: s, L: s[s.length - 1], paradas: paradas, asp: H / W } : null;
    }
    /* dónde va el tren en el instante "ms": posición (0..1), sentido y si está parado */
    function trenEn(via, ms, quieto, kFijo) {
      var VEL = 0.11, PARA = 900, i, tramos = [], tot = 0;
      if (quieto) { var sq = via.paradas[Math.max(0, Math.min(via.paradas.length - 1, kFijo || 0))]; return puntoVia(via, Math.min(via.L - 1e-4, sq + 0.001), true); }
      for (i = 0; i < via.paradas.length; i++) {
        var largo = i ? (via.paradas[i] - via.paradas[i - 1]) / VEL * 1000 : 0;
        tramos.push([tot, tot + largo, i]); tot += largo + PARA;
      }
      tot += 1600;                                                  /* pausa en LLEGADA antes de volver a salir */
      var t = ms % tot;
      for (i = 0; i < tramos.length; i++) {
        var tr = tramos[i];
        if (t < tr[0]) break;
        if (t <= tr[1] && i > 0) {
          var f = (t - tr[0]) / Math.max(1, tr[1] - tr[0]), e = f < 0.5 ? 2 * f * f : 1 - Math.pow(-2 * f + 2, 2) / 2;   /* arranca y frena suave */
          return puntoVia(via, via.paradas[i - 1] + (via.paradas[i] - via.paradas[i - 1]) * e, false);
        }
      }
      var k = 0; for (i = 0; i < tramos.length; i++) if (t >= tramos[i][1]) k = i;
      return puntoVia(via, Math.min(via.L - 1e-4, via.paradas[k] + 0.0005), true);
    }
    function puntoVia(via, d, parado) {
      var s = via.s, p = via.pts, i = 1;
      while (i < s.length - 1 && s[i] < d) i++;
      var a = p[i - 1], b = p[i], f = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]);
      return { u: a[0] + (b[0] - a[0]) * f, v: a[1] + (b[1] - a[1]) * f, dx: b[0] - a[0], parado: parado };
    }
    function crearTren() {
      var M = mapaP, k = M.k || M.w / 4.42, base = { transparent: true, depthWrite: false, toneMapped: false };
      M.texTren = texturaCanvas(dibujoTren()); M.texHumo = texturaCanvas(dibujoHumo());
      M.tren = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(0.5 * k, 0.25 * k), new THREE.MeshBasicMaterial(Object.assign({ map: M.texTren }, base))));
      M.tren.renderOrder = 3; M.g.add(M.tren);
      M.humo = [];
      for (var i = 0; i < 5; i++) {
        var h = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(0.09 * k, 0.09 * k), new THREE.MeshBasicMaterial(Object.assign({ map: M.texHumo, opacity: 0 }, base))));
        h.renderOrder = 3; h.visible = false; M.g.add(h); M.humo.push({ m: h, t0: -1 });
      }
      M.humoSig = 0; M.modoTren = texModo;
    }
    function proximaParada() {
      var M = mapaP, meta = seccionMeta(), est = M && M.est || [];
      for (var i = 0; i < est.length; i++) if (meta && est[i].secs.indexOf(meta.num) >= 0) return i;
      return 0;
    }
    var frusT = null, matT = null, esfT = null;
    function planoALaVista() {
      var esc = Museo.escena || document.querySelector('a-scene'), cam = esc && esc.camera, M = mapaP;
      if (!cam || !M) return true;
      frusT = frusT || new THREE.Frustum(); matT = matT || new THREE.Matrix4(); esfT = esfT || new THREE.Sphere();
      matT.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frusT.setFromProjectionMatrix(matT);
      M.g.getWorldPosition(esfT.center); esfT.radius = Math.max(M.w, M.h) * 0.6;
      return frusT.intersectsSphere(esfT);
    }
    function trenVivo(t) {
      var M = mapaP;
      if (!M || !M.via || CONFIG.trenEnPlano === false) { if (M && M.tren) M.tren.visible = false; return; }
      if (M.tren && t - (M.tVista || 0) > 250) { M.tVista = t; M.aLaVista = planoALaVista(); }   /* 4 veces por segundo basta */
      if (M.tren && M.aLaVista === false) return;                    /* de espaldas al plano: el tren no gasta nada */
      if (!M.tren) crearTren();
      if (M.modoTren !== texModo) { M.modoTren = texModo; dibujoTren(); dibujoHumo(); M.texTren.needsUpdate = M.texHumo.needsUpdate = true; }
      var quieto = quieta(), k = M.k || M.w / 4.42;
      var q = trenEn(M.via, t, quieto, proximaParada());
      var lx = (q.u - 0.5) * M.w, ly = (0.5 - q.v) * M.h + 0.095 * k;
      M.tren.visible = true;
      M.tren.position.set(lx, ly, 0.05);
      if (Math.abs(q.dx) > 1e-5) M.tren.scale.x = q.dx < 0 ? -1 : 1;
      var dirX = M.tren.scale.x;
      /* humo: bocanadas que salen de la chimenea, suben, crecen y se desvanecen */
      if (!quieto) {
        if (t > (M.humoSig || 0)) {
          var lib = null; for (var i = 0; i < M.humo.length; i++) if (M.humo[i].t0 < 0) { lib = M.humo[i]; break; }
          if (lib) { lib.t0 = t; lib.x = lx + dirX * 0.13 * k; lib.y = ly + 0.11 * k; lib.m.visible = true; }
          M.humoSig = t + (q.parado ? 650 : 300);
        }
      }
      M.humo.forEach(function (h) {
        if (h.t0 < 0) return;
        var f = (t - h.t0) / 1500;
        if (f >= 1 || quieto) { h.t0 = -1; h.m.visible = false; return; }
        h.m.position.set(h.x - dirX * f * 0.06 * k, h.y + f * 0.16 * k, 0.055);
        h.m.scale.setScalar(0.6 + f * 1.6);
        h.m.material.opacity = 0.85 * (1 - f) * Math.min(1, f * 6);
      });
      if (!quieto) actividad(120);
    }
    /* el mismo tren, dibujado encima del plano grande (ventana) */
    function trenEnLienzo(c, via, W, H, ms, quieto, humos) {
      if (!via || !cvTren) return;
      var q = trenEn(via, ms, quieto, proximaParada()), x = q.u * W, y = q.v * H, ancho = W * 0.1, alto = ancho / 2;
      var dir = q.dx < -1e-5 ? -1 : q.dx > 1e-5 ? 1 : (humos.dir || 1); humos.dir = dir;
      if (!quieto && ms > (humos.sig || 0)) { humos.lista.push({ t0: ms, x: x + dir * ancho * 0.3, y: y - alto * 0.9 }); humos.sig = ms + (q.parado ? 650 : 300); }
      humos.lista = humos.lista.filter(function (h) { return ms - h.t0 < 1500; });
      humos.lista.forEach(function (h) {
        var f = (ms - h.t0) / 1500, r = ancho * 0.12 * (0.6 + f * 1.6);
        c.globalAlpha = 0.85 * (1 - f) * Math.min(1, f * 6);
        c.drawImage(cvHumo, h.x - dir * f * ancho * 0.18 - r, h.y - f * ancho * 0.45 - r, r * 2, r * 2);
      });
      c.globalAlpha = 1;
      c.save(); c.translate(x, y - alto * 0.38); c.scale(dir, 1); c.drawImage(cvTren, -ancho / 2, -alto / 2, ancho, alto); c.restore();
    }
    /* ---------- PLANO EN GRANDE: vestíbulo de estación de tren dentro del museo ----------
       Plano enmarcado como pieza de museo + tablero de SALIDAS (itinerario) + boleto de andén */
    var plano = null;
    function estilosPlano() { /* sus estilos ahora están en assets/css/sala-3d-interfaz.css */ }
    function yoEnPlano(T) {
      var esc = Museo.escena || document.querySelector('a-scene'); if (!esc || !esc.camera || !T) return null;
      var o = new THREE.Vector3(), d = new THREE.Vector3();
      esc.camera.getWorldPosition(o); esc.camera.getWorldDirection(d);
      var u = o.x * T.rx0 + o.z * T.rz0, v = -(o.x * T.dx + o.z * T.dz);
      var du = d.x * T.rx0 + d.z * T.rz0, dv = -(d.x * T.dx + d.z * T.dz);
      return { x: o.x, z: o.z, px: Math.max(T.ax0, Math.min(T.ax1, T.ox + (u - T.umin) * T.esc)), py: Math.max(T.ay0, Math.min(T.ay1, T.oy + (v - T.vmin) * T.esc)), a: Math.atan2(dv, du) };
    }
    function dibujarYoPlano(c, T, s, sinEtiqueta) {
      var y = yoEnPlano(T); if (!y) return null;
      var px = y.px, py = y.py, a = y.a;
      var dig = texModo === 'd', rojo = dig ? '#ff6b6b' : '#c0392b', R = 26 * s;
      c.save(); c.translate(px, py);
      var cono = c.createRadialGradient(0, 0, R * 0.5, 0, 0, R * 4.2);
      cono.addColorStop(0, dig ? 'rgba(255,107,107,0.45)' : 'rgba(192,57,43,0.4)'); cono.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = cono; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, R * 4.2, a - 0.55, a + 0.55); c.closePath(); c.fill();
      c.fillStyle = dig ? 'rgba(255,107,107,0.22)' : 'rgba(192,57,43,0.2)'; c.beginPath(); c.arc(0, 0, R * 1.9, 0, Math.PI * 2); c.fill();
      c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10 * s; c.shadowOffsetY = 3 * s;
      c.fillStyle = rojo; c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fill(); c.shadowColor = 'transparent';
      c.strokeStyle = '#fff'; c.lineWidth = 5 * s; c.stroke();
      c.rotate(a); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(R * 0.62, 0); c.lineTo(-R * 0.42, -R * 0.46); c.lineTo(-R * 0.16, 0); c.lineTo(-R * 0.42, R * 0.46); c.closePath(); c.fill();
      c.restore();
      if (sinEtiqueta) return y;                                      /* no tapa la etiqueta de la estación señalada */
      var t = 'ESTÁS AQUÍ'; c.font = '700 ' + Math.round(20 * s) + 'px "Courier Prime","Courier New",monospace';
      if ('letterSpacing' in c) c.letterSpacing = (3 * s) + 'px';
      var tw = c.measureText(t).width + 26 * s, bx = Math.max(T.ax0, Math.min(T.ax1 - tw, px - tw / 2)), by = py - R - 52 * s;
      if (by < T.ay0) by = py + R + 16 * s;
      c.fillStyle = rojo; c.beginPath(); if (c.roundRect) c.roundRect(bx, by, tw, 34 * s, 6 * s); else c.rect(bx, by, tw, 34 * s); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, bx + tw / 2 + 1.5 * s, by + 18 * s);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      return y;
    }
    /* metros caminando desde la persona hasta cada estación (un solo cálculo al abrir) */
    function metrosA(estaciones, yo) {
      var out = estaciones.map(function () { return null; });
      if (!yo || !rej) return out;
      try {
        var ok = rej.suelto || rej.ancho, a = soltar(idx(yo.x, yo.z), ok); if (a < 0) return out;
        var d = dijkstra([a], ok, false, 400);
        estaciones.forEach(function (e, k) { var j = soltar(idx(e.x, e.z), ok); if (j >= 0 && isFinite(d[j])) out[k] = d[j]; });
      } catch (er) {}
      return out;
    }
    function relojSVG() {
      var m = '';
      for (var i = 0; i < 12; i++) { var an = i * Math.PI / 6, r1 = i % 3 ? 15 : 13.5; m += '<line x1="' + (20 + Math.sin(an) * r1).toFixed(2) + '" y1="' + (20 - Math.cos(an) * r1).toFixed(2) + '" x2="' + (20 + Math.sin(an) * 17).toFixed(2) + '" y2="' + (20 - Math.cos(an) * 17).toFixed(2) + '" stroke="#2c2013" stroke-width="' + (i % 3 ? 1 : 2) + '"/>'; }
      return '<svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19" fill="#c9932f"/><circle cx="20" cy="20" r="17.5" fill="#fbf4e2"/>' + m +
        '<line class="h" x1="20" y1="20" x2="20" y2="11" stroke="#2c2013" stroke-width="2.6" stroke-linecap="round"/><line class="m" x1="20" y1="20" x2="20" y2="6" stroke="#2c2013" stroke-width="1.7" stroke-linecap="round"/>' +
        '<line class="s" x1="20" y1="23" x2="20" y2="5" stroke="#c0392b" stroke-width="0.9"/><circle cx="20" cy="20" r="1.8" fill="#c0392b"/></svg>';
    }
    function abrirPlano() {
      if (plano || Museo.abierto || Museo.enPortada) return;
      if (!mapaP) revisarMapa(seccionMeta());
      if (!mapaP || !mapaP.cv) { mostrarAviso('Esta sala no tiene plano del recorrido.', 2600, { icono: 'mapa' }); return; }
      estilosPlano();
      var M = mapaP, foco = document.activeElement, quietos = quieta();
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      Museo.abierto = true; pausarJugador(true); mostrarObjetivo(null);
      document.documentElement.classList.remove('mm-apuntando');
      if (pista) pista.classList.remove('is-visible');
      M.sobre = false;
      if (typeof Sonido !== 'undefined' && Sonido.barrido) Sonido.barrido();
      /* el plano se vuelve a dibujar en grande (más nítido que la textura de la pared) */
      var orig = M.cv, ar = orig.width / orig.height, LADO = 2048;
      var cv = document.createElement('canvas'); cv.width = ar >= 1 ? LADO : Math.round(LADO * ar); cv.height = ar >= 1 ? Math.round(LADO / ar) : LADO;
      var lienzo = document.createElement('canvas'); lienzo.width = cv.width; lienzo.height = cv.height;
      var sala = Museo.sala || {}, nSala = numeroSala(sala.id), nombreSala = limpiarTexto(sala.nombre || 'Recorrido de la sala');
      var el = function (tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };
      var ICO = {
        menos: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
        mas: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
        todo: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
        yo: '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
        cerrar: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
        flecha: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>'
      };
      var raiz = el('div', 'pl pl--' + texModo + (quietos ? '' : ' anima'));
      raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true'); raiz.setAttribute('aria-labelledby', 'pl-tit');
      var caja = el('div', 'pl__caja'); raiz.appendChild(caja);

      /* letrero de la estación */
      var cab = el('header', 'pl__cab'); caja.appendChild(cab);
      var sello = el('div', 'pl__sello'); sello.setAttribute('aria-hidden', 'true'); sello.appendChild(el('small', '', 'SALA')); sello.appendChild(el('b', '', nSala)); cab.appendChild(sello);
      var tit = el('div', 'pl__tit');
      tit.appendChild(el('p', 'pl__eyebrow', 'Estación · Valle de Teotihuacán · 1905–1990'));
      var h = el('h2', 'pl__nombre', nombreSala); h.id = 'pl-tit'; tit.appendChild(h);
      tit.appendChild(el('p', 'pl__sub', 'Plano del recorrido · Museo Digital'));
      cab.appendChild(tit);
      var reloj = el('div', 'pl__reloj'); reloj.innerHTML = relojSVG() + '<span><small>HORA DEL VALLE</small><em style="font-style:normal"></em></span>'; cab.appendChild(reloj);
      var bCerrar = el('button', 'pl__x'); bCerrar.type = 'button'; bCerrar.setAttribute('aria-label', 'Cerrar el plano'); bCerrar.innerHTML = ICO.cerrar; cab.appendChild(bCerrar);

      /* pestañas para teléfono */
      var tabs = el('div', 'pl__tabs'); tabs.setAttribute('role', 'tablist');
      var tPlano = el('button', 'pl__tab', 'PLANO'), tSal = el('button', 'pl__tab', 'SALIDAS');
      [tPlano, tSal].forEach(function (b) { b.type = 'button'; b.setAttribute('role', 'tab'); tabs.appendChild(b); });
      caja.appendChild(tabs);

      var cuerpo = el('div', 'pl__cuerpo'); caja.appendChild(cuerpo);
      /* el plano: pieza enmarcada con cédula */
      var pieza = el('section', 'pl__pieza'); pieza.setAttribute('aria-label', 'Plano'); cuerpo.appendChild(pieza);
      var marco = el('div', 'pl__marco'); pieza.appendChild(marco);
      var capaTren = document.createElement('canvas'); capaTren.width = lienzo.width; capaTren.height = lienzo.height; capaTren.setAttribute('aria-hidden', 'true'); capaTren.style.pointerEvents = 'none';
      var vista = el('div', 'pl__vista'); vista.appendChild(lienzo); vista.appendChild(capaTren); marco.appendChild(vista);
      var herr = el('div', 'pl__herr'); marco.appendChild(herr);
      function boton(ico, etiqueta, extra) { var b = el('button', 'pl__b' + (extra ? ' ' + extra : '')); b.type = 'button'; b.innerHTML = ico; b.setAttribute('aria-label', etiqueta); b.title = etiqueta; herr.appendChild(b); return b; }
      var bYo = boton(ICO.yo, 'Dónde estoy', 'es-yo'), bMas = boton(ICO.mas, 'Acercar'), bMenos = boton(ICO.menos, 'Alejar'), bTodo = boton(ICO.todo, 'Ver el plano completo');
      var cartela = el('p', 'pl__cartela');
      cartela.appendChild(el('b', '', 'Plano del recorrido'));
      cartela.appendChild(el('span', '', 'Sala ' + nSala + ' · Museo Digital'));
      cartela.appendChild(el('i', '', ESTA_TACTIL ? 'Pellizca para acercar · toca una estación para ir' : 'Rueda para acercar · arrastra · clic en una estación para ir'));
      pieza.appendChild(cartela);

      /* tablero de salidas */
      var tab = el('aside', 'pl__tablero'); tab.setAttribute('aria-label', 'Salidas: estaciones en orden'); cuerpo.appendChild(tab);
      var tcab = el('div', 'pl__tcab'); tcab.appendChild(el('span', 'pl__foco')); tcab.appendChild(el('b', '', 'SALIDAS'));
      var tsub = el('small'); tsub.innerHTML = 'ITINERARIO<br>DE LA SALA ' + nSala; tcab.appendChild(tsub); tab.appendChild(tcab);
      var cols = el('div', 'pl__cols'); cols.setAttribute('aria-hidden', 'true');
      ['ANDÉN', 'DESTINO', 'OBRAS', 'ESTADO'].forEach(function (t, i) { var s = el('span', '', t); if (i === 3) s.style.textAlign = 'right'; cols.appendChild(s); });
      tab.appendChild(cols);
      var lista = el('ol', 'pl__filas'); tab.appendChild(lista);

      var hoverP = null, yoP = null, filas = [];
      function pintar() {
        var hov = M.hover;
        M.cv = cv; M.enModal = true; M.hover = hoverP;
        try { pintarMapa(seccionMeta()); } catch (e) { console.warn('[Sala 3D] Plano en grande:', e); }
        M.cv = orig; M.enModal = false; M.hover = hov;
        var c = lienzo.getContext('2d'); c.clearRect(0, 0, lienzo.width, lienzo.height); c.drawImage(cv, 0, 0);
        if (M.tf) yoP = dibujarYoPlano(c, M.tf, cv.width / 2048, hoverP != null) || yoP;
        filas.forEach(function (b, k) { b.classList.toggle('is-activa', k === hoverP); });
      }
      pintar();
      var zonasP = M.zonas, estP = M.est || [];
      M.firma = ''; revisarMapa(seccionMeta());                         /* el plano de la pared regresa a su tamaño */

      var meta = seccionMeta(), vistas = Progreso.cuantas(), total = Progreso.total();
      var metros = metrosA(estP, yoP), proxK = -1;
      estP.forEach(function (e, k) {
        var obras = (e.datos && e.datos.obras) || e.sc.obras || [], falta = pendientes({ obras: obras }), n = obras.length;
        var hecha = n > 0 && !falta, sigue = !!(meta && e.secs.indexOf(meta.num) >= 0), m = metros[k], aqui = m != null && m < 4;
        if (sigue && proxK < 0) proxK = k;
        var li = el('li'); li.style.setProperty('--i', k);
        var b = el('button', 'pl__fila' + (aqui ? ' es-aqui' : hecha ? ' es-hecha' : sigue ? ' es-sigue' : ''));
        b.type = 'button';
        var nm = limpiarTexto(e.nombre).replace(/\.$/, '');
        b.appendChild(el('span', 'pl__flap', e.num.length < 2 ? '0' + e.num : e.num));
        var dest = el('span', 'pl__dest'), foto = el('span', 'pl__foto');
        var item = e.sc.personaje && e.sc.personaje.__obra && e.sc.personaje.__obra.item, src = item ? miniaturaDe(item) : '';
        if (src) { var im = new Image(); im.alt = ''; im.loading = 'lazy'; im.onerror = function () { im.remove(); foto.textContent = nm.charAt(0); }; im.src = src; foto.appendChild(im); } else foto.textContent = nm.charAt(0);
        dest.appendChild(foto);
        var dt = el('span', 'pl__dtxt'); dt.appendChild(el('b', '', nm));
        var info = m == null ? (e.gente ? e.gente.length + ' integrantes' : 'Sección ' + e.secs.join(' y ')) :
          (aqui ? 'Estás en este andén' : Math.round(m) + ' m · ' + Math.max(1, Math.round(m / 1.2 / 60)) + ' min a pie');
        dt.appendChild(el('small', '', info)); dest.appendChild(dt); b.appendChild(dest);
        var ob = el('span', 'pl__obr', (n ? Math.floor((n - falta) / n * 100) : 0) + ' %'); var bar = el('i'); bar.style.setProperty('--p', (n ? Math.round((n - falta) / n * 100) : 0) + '%'); ob.appendChild(bar); b.appendChild(ob);
        var edoTxt = aqui ? 'AQUÍ' : hecha ? 'VISTA' : sigue ? 'PRÓXIMA' : 'PENDIENTE';
        b.appendChild(el('span', 'pl__edo', edoTxt));
        b.setAttribute('aria-label', 'Estación ' + e.num + ', ' + nm + '. ' + (n ? Math.floor((n - falta) / n * 100) : 0) + ' % visto. ' + edoTxt.toLowerCase() + (m != null && !aqui ? '. A ' + Math.round(m) + ' metros' : '') + '. Ir a esta estación.');
        b.addEventListener('mouseenter', function () { if (hoverP !== k) { hoverP = k; pintar(); } });
        b.addEventListener('focus', function () { if (hoverP !== k) { hoverP = k; pintar(); } });
        b.addEventListener('click', function () { ir(k); });
        b.addEventListener('keydown', function (ev) {
          if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); var f = filas[k + (ev.key === 'ArrowDown' ? 1 : -1)]; if (f) f.focus(); }
        });
        li.appendChild(b); lista.appendChild(li); filas.push(b);
      });
      lista.addEventListener('mouseleave', function () { if (hoverP != null) { hoverP = null; pintar(); } });

      /* boleto de andén: progreso y próxima parada */
      var boleto = el('div', 'pl__boleto'); tab.appendChild(boleto);
      var talon = el('div', 'pl__talon'); talon.setAttribute('aria-hidden', 'true');
      var pctB = total ? Math.floor(vistas / total * 100) : 0;
      talon.appendChild(el('small', '', 'BOLETO DE ANDÉN')); talon.appendChild(el('b', '', nSala)); talon.appendChild(el('em', '', pctB + ' %'));
      boleto.appendChild(talon);
      var bc = el('div', 'pl__bcuerpo'); boleto.appendChild(bc);
      var completo = total > 0 && vistas >= total;
      bc.appendChild(el('small', '', completo ? 'RECORRIDO COMPLETO' : 'PRÓXIMA PARADA'));
      bc.appendChild(el('strong', '', completo ? '¡Gracias por viajar con nosotros!' : proxK >= 0 ? 'Estación ' + estP[proxK].num + ' · ' + limpiarTexto(estP[proxK].nombre).replace(/\.$/, '') : 'Elige tu destino'));
      var barra = el('div', 'pl__barra'); var bi = el('i'); bi.style.setProperty('--p', (total ? Math.round(vistas / total * 100) : 0) + '%'); barra.appendChild(bi); bc.appendChild(barra);
      barra.setAttribute('role', 'img'); barra.setAttribute('aria-label', 'Llevas el ' + pctB + ' % de la sala');
      var bfila = el('div', 'pl__bfila'); bfila.appendChild(el('span', '', 'Llevas el ' + pctB + ' % de la sala'));
      if (proxK >= 0) { var bIr = el('button', 'pl__ir'); bIr.type = 'button'; bIr.innerHTML = '<span>Ir a la próxima</span>' + ICO.flecha; bIr.addEventListener('click', function () { ir(proxK); }); bfila.appendChild(bIr); }
      bc.appendChild(bfila);

      /* acercar, mover y "dónde estoy" */
      var zm = 1, minZ = 1, tx = 0, ty = 0;
      function ajustar(reset) {
        var W = vista.clientWidth, H = vista.clientHeight; if (!W || !H) return;
        minZ = Math.min(W / lienzo.width, H / lienzo.height);
        if (reset || zm < minZ) zm = minZ;
        zm = Math.min(Math.max(zm, minZ), minZ * 5);
        var w = lienzo.width * zm, hh = lienzo.height * zm;
        tx = w <= W ? (W - w) / 2 : Math.min(0, Math.max(W - w, tx));
        ty = hh <= H ? (H - hh) / 2 : Math.min(0, Math.max(H - hh, ty));
        lienzo.style.transition = capaTren.style.transition = suave && !quietos ? 'transform .45s cubic-bezier(.2,.8,.2,1)' : 'none'; suave = false;
        lienzo.style.transform = capaTren.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + zm + ')';
      }
      var suave = false;
      function zoomEn(f, cxp, cyp) {
        var W = vista.clientWidth, H = vista.clientHeight; if (cxp == null) { cxp = W / 2; cyp = H / 2; suave = true; }
        var nz = Math.min(Math.max(zm * f, minZ), minZ * 5), k = nz / zm;
        tx = cxp - (cxp - tx) * k; ty = cyp - (cyp - ty) * k; zm = nz; ajustar(false);
      }
      function centrarEn(px, py, z) {
        var W = vista.clientWidth, H = vista.clientHeight;
        zm = Math.max(zm, minZ * (z || 2.6)); tx = W / 2 - px * zm; ty = H / 2 - py * zm; suave = true; ajustar(false);
      }
      bMas.addEventListener('click', function () { zoomEn(1.4); });
      bMenos.addEventListener('click', function () { zoomEn(1 / 1.4); });
      bTodo.addEventListener('click', function () { suave = true; ajustar(true); });
      bYo.addEventListener('click', function () { if (yoP) centrarEn(yoP.px, yoP.py, 2.6); });
      vista.addEventListener('wheel', function (e) { e.preventDefault(); var r = vista.getBoundingClientRect(); zoomEn(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top); }, { passive: false });
      function zonaEn(cx0, cy0) {
        var r = lienzo.getBoundingClientRect(); if (!r.width) return null;
        var px = (cx0 - r.left) / r.width * lienzo.width, py = (cy0 - r.top) / r.height * lienzo.height, z = zonasP || [];
        for (var i = 0; i < z.length; i++) { var q = z[i]; if (q.r != null ? Math.hypot(px - q.x, py - q.y) <= q.r * 1.3 : (px >= q.x0 && px <= q.x1 && py >= q.y0 && py <= q.y1)) return q.k; }
        return null;
      }
      var punteros = {}, arr = null, pinza = null;
      vista.addEventListener('pointerdown', function (e) {
        punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
        try { vista.setPointerCapture(e.pointerId); } catch (er) {}
        var ids = Object.keys(punteros);
        if (ids.length === 1) arr = { x: e.clientX, y: e.clientY, tx: tx, ty: ty, mov: 0 };
        else if (ids.length === 2) { var a = punteros[ids[0]], b = punteros[ids[1]]; pinza = { d: Math.hypot(a.x - b.x, a.y - b.y), z: zm }; arr = null; }
      });
      vista.addEventListener('pointermove', function (e) {
        if (punteros[e.pointerId]) punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
        var ids = Object.keys(punteros);
        if (pinza && ids.length === 2) {
          var a = punteros[ids[0]], b = punteros[ids[1]], r = vista.getBoundingClientRect();
          zoomEn(pinza.z * Math.hypot(a.x - b.x, a.y - b.y) / Math.max(1, pinza.d) / zm, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); return;
        }
        if (arr && punteros[e.pointerId]) {
          var dx = e.clientX - arr.x, dy = e.clientY - arr.y; arr.mov = Math.max(arr.mov, Math.abs(dx) + Math.abs(dy));
          if (arr.mov > 6) { vista.classList.add('arrastra'); tx = arr.tx + dx; ty = arr.ty + dy; ajustar(false); }
          return;
        }
        if (e.pointerType === 'mouse') {
          var k = zonaEn(e.clientX, e.clientY);
          vista.classList.toggle('sobre', k != null);
          if (k !== hoverP) { hoverP = k; pintar(); if (k != null && filas[k]) filas[k].scrollIntoView({ block: 'nearest' }); }
        }
      });
      function soltarP(e) {
        var era = arr; delete punteros[e.pointerId];
        vista.classList.remove('arrastra');
        if (Object.keys(punteros).length < 2) pinza = null;
        if (era && era.mov <= 6 && e.type === 'pointerup') { var k = zonaEn(e.clientX, e.clientY); if (k != null) ir(k); }
        arr = null;
      }
      vista.addEventListener('pointerup', soltarP); vista.addEventListener('pointercancel', soltarP);
      vista.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && hoverP != null && !arr) { hoverP = null; pintar(); } });

      /* pestañas (teléfono) */
      function verTab(cual) {
        cuerpo.setAttribute('data-ver', cual);
        tPlano.setAttribute('aria-selected', cual === 'plano' ? 'true' : 'false'); tSal.setAttribute('aria-selected', cual === 'salidas' ? 'true' : 'false');
        if (cual === 'plano') requestAnimationFrame(function () { ajustar(true); });
      }
      tPlano.addEventListener('click', function () { verTab('plano'); });
      tSal.addEventListener('click', function () { verTab('salidas'); });
      verTab('plano');

      /* reloj de andén con la hora del Valle */
      var hora = reloj.querySelector('em'), mH = reloj.querySelector('.h'), mM = reloj.querySelector('.m'), mS = reloj.querySelector('.s');
      function tic() {
        var hv = horaValle(), sg = new Date().getSeconds();
        hora.textContent = ('0' + hv[0]).slice(-2) + ':' + ('0' + hv[1]).slice(-2);
        mH.setAttribute('transform', 'rotate(' + ((hv[0] % 12) * 30 + hv[1] * 0.5) + ' 20 20)');
        mM.setAttribute('transform', 'rotate(' + (hv[1] * 6) + ' 20 20)');
        mS.setAttribute('transform', 'rotate(' + (sg * 6) + ' 20 20)');
        mS.style.display = quietos ? 'none' : '';
      }
      tic(); var relojT = setInterval(tic, quietos ? 30000 : 1000);
      reloj.setAttribute('role', 'img'); reloj.setAttribute('aria-label', 'Hora del Valle: ' + hora.textContent);

      function ir(k) { cerrar(function () { irAEstacion(k); }); }
      function tecla(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
        var enFila = document.activeElement && document.activeElement.classList && document.activeElement.classList.contains('pl__fila');
        if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomEn(1.4); }
        else if (e.key === '-') { e.preventDefault(); zoomEn(1 / 1.4); }
        else if ((e.key === 'y' || e.key === 'Y') && yoP) { e.preventDefault(); centrarEn(yoP.px, yoP.py, 2.6); }
        else if (e.key === 'Tab') {
          var f = Array.prototype.filter.call(raiz.querySelectorAll('button'), function (b) { return b.offsetParent !== null; }); if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        } else if (!enFila && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && filas.length) { e.preventDefault(); filas[proxK >= 0 ? proxK : 0].focus(); }
        e.stopPropagation();
      }
      function cerrar(despues) {
        if (!plano) return;
        plano = null; clearInterval(relojT);
        document.removeEventListener('keydown', tecla, true); window.removeEventListener('resize', alCambiar);
        raiz.classList.remove('is-visible');
        setTimeout(function () { raiz.remove(); }, quietos ? 0 : 380);
        Museo.abierto = false; Museo.ultimoCierre = performance.now(); pausarJugador(false);
        M.sobre = false; M.hover = null; M.firma = ''; revisarMapa(seccionMeta());
        if (typeof Sonido !== 'undefined' && Sonido.cerrar) Sonido.cerrar();
        if (typeof despues === 'function') setTimeout(despues, 60);
        else if (foco && foco.focus && foco !== document.body && document.body.contains(foco)) try { foco.focus({ preventScroll: true }); } catch (er) {}
      }
      function alCambiar() { ajustar(false); }
      bCerrar.addEventListener('click', function () { cerrar(); });
      raiz.addEventListener('click', function (e) { if (e.target === raiz) cerrar(); });
      document.addEventListener('keydown', tecla, true); window.addEventListener('resize', alCambiar);
      document.body.appendChild(raiz);
      /* el tren de vapor recorre la vía también en la ventana */
      var viaP = M.via, humosP = { lista: [], sig: 0, dir: 1 }, ctxT = capaTren.getContext('2d');
      if (!cvTren) dibujoTren(); if (!cvHumo) dibujoHumo();
      function rodar(ms) {
        if (!plano || plano.raiz !== raiz) return;                 /* ventana cerrada: el tren se detiene */
        ctxT.clearRect(0, 0, capaTren.width, capaTren.height);
        try { trenEnLienzo(ctxT, viaP, capaTren.width, capaTren.height, ms || performance.now(), quietos, humosP); } catch (er) {}
        if (!quietos) requestAnimationFrame(rodar);
      }
      plano = {
        cerrar: cerrar,
        raiz: raiz,
        modo: function () { raiz.classList.remove('pl--a', 'pl--d'); raiz.classList.add('pl--' + texModo); pintar(); dibujoTren(); dibujoHumo(); if (quietos) rodar(performance.now()); }
      };
      rodar(performance.now());
      requestAnimationFrame(function () {
        ajustar(true); raiz.classList.add('is-visible'); bCerrar.focus({ preventScroll: true });
      });
    }
    /* pista junto a la mira cuando se apunta al plano */
    var pista = null;
    function mostrarPista(si) {
      if (!pista) {
        if (!si) return;
        /* estilos de .pl-pista → assets/css/sala-3d-interfaz.css */
        pista = document.createElement('div'); pista.className = 'pl-pista'; pista.setAttribute('aria-hidden', 'true');
        pista.innerHTML = plantilla(ESTA_TACTIL ? 'tpl-plano-pista-tactil' : 'tpl-plano-pista-teclado');
        document.body.appendChild(pista);
      }
      pista.classList.toggle('es-d', texModo === 'd');
      pista.classList.toggle('is-visible', !!si);
    }
    function revisarMapa(meta) {
      if (mapaP === false || !rej || !grupo) return;
      if (!mapaP) { try { crearMapa(); } catch (e) { mapaP = false; console.warn('[Sala 3D] Plano del recorrido no disponible:', e); return; } if (!mapaP) return; }
      var f = texModo + Progreso.version() + ':' + (meta ? meta.num : 0) + ':' + rejVer + ':' + secN + ':' + mapaP.hover;
      if (mapaP.yo && mapaP.modoYo !== texModo) { mapaP.modoYo = texModo; marcadorYo(); etiquetaYo(); mapaP.texYo.needsUpdate = true; mapaP.texEt.needsUpdate = true; }
      if (f === mapaP.firma) return;
      mapaP.firma = f;
      try { pintarMapa(meta); } catch (e) { console.warn('[Sala 3D] No se pudo dibujar el plano:', e); }
    }
    /* ======================================================================
       PARA QUE NADIE SE PIERDA (además de las huellas y la flecha de arriba):
       1) FLECHAS FLOTANTES: cada ~6 m del camino (y en curvas y puertas) flota una flecha
          que señala por dónde seguir; laten como señales que se encienden.
       2) FARO: columna de luz con un halo en el piso sobre la próxima parada; se ve desde lejos.
       3) ¿TE PERDISTE?: si das vueltas sin acercarte, un aviso con temporizador invita a ver
          el plano completo (tecla V).
       Optimización: las flechas son una sola pieza 3D de instancias (2 llamadas de dibujo),
       se recolocan solo cuando cambia el camino y se animan a ~30 cuadros por segundo.
       Con "menos movimiento" todo queda quieto.
       ====================================================================== */
    var faro = null, faroA = 0, vuelta = null, vueltaA = 0, tAnim = 0;
    var perdido = { el: null, mejor: Infinity, tMejor: 0, avisos: 0, ult: -1e9 }, tGuia = 0;
    function colorGuia() { return texModo === 'd' ? 0x38e6d4 : 0xf0b84a; }

    /* ---- flechas flotantes a lo largo del camino ----
       Cada ~6 m (de 4.5 a 22 m delante de ti) flota una flecha que señala por dónde seguir,
       también en las curvas y puertas. Se inclinan hacia ti para leerse desde la altura de los ojos.
       Todas son UNA sola pieza 3D (instancias): 2 llamadas de dibujo para todas. */
    var NV = 4;
    function materialAlfa(aditivo) {
      var m = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, toneMapped: false, side: aditivo ? THREE.BackSide : THREE.FrontSide, blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending });
      m.onBeforeCompile = function (sh) {      /* transparencia de cada flecha en el canal verde de su color de instancia; el rojo trae el brillo */
        sh.vertexShader = 'varying float vAlfa;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.g;\n#else\n vAlfa = 1.0;\n#endif');
        sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = diffuse;\n diffuseColor.a *= vAlfa;');
      };
      m.customProgramCacheKey = function () { return 'mm-flecha-alfa'; };
      return m;
    }
    function crearVuelta() {
      var forma = new THREE.Shape();
      forma.moveTo(-0.42, 0.09); forma.lineTo(0.12, 0.09); forma.lineTo(0.12, 0.24); forma.lineTo(0.46, 0); forma.lineTo(0.12, -0.24); forma.lineTo(0.12, -0.09); forma.lineTo(-0.42, -0.09); forma.closePath();
      var geo = new THREE.ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 1 });
      geo.translate(0, 0, -0.025); geo.rotateX(-Math.PI / 2);         /* acostada: apunta a +X */
      var cuerpo = new THREE.InstancedMesh(geo, materialAlfa(false), NV), halo = new THREE.InstancedMesh(geo, materialAlfa(true), NV);
      [halo, cuerpo].forEach(function (m, k) {
        m.frustumCulled = false; m.renderOrder = 4 + k; sinRaycast(m); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (var i = 0; i < NV; i++) { matTmp.makeScale(0, 0, 0); m.setMatrixAt(i, matTmp); m.setColorAt(i, cTmp.setRGB(0, 0, 0)); }
        m.material.color.setHex(colorGuia()); grupo.add(m);
      });
      vuelta = { cuerpo: cuerpo, halo: halo, lista: [], modo: texModo, ruta: null, eu: new THREE.Euler(0, 0, 0, 'YXZ'), q: new THREE.Quaternion(), sh: new THREE.Vector3(1.32, 1.6, 1.25) };
    }
    function buscarVueltas() {
      var lista = [], jug = vP;
      for (var d = 4.5; d <= 22.5 && lista.length < NV; d += 6) {
        var s = ruta.L - d; if (s < 2.2) break;                          /* no tapan la llegada (ahí está el faro) */
        var p = enRuta(s), a = enRuta(Math.max(0, s - 1.4));            /* rumbo un poco más adelante: en una curva ya apunta hacia donde gira */
        var dx = a[0] - p[0], dz = a[1] - p[1], l = Math.hypot(dx, dz); if (l < 1e-3) { dx = p[2]; dz = p[3]; l = 1; }
        dx /= l; dz /= l;
        var ang = Math.atan2(-dz, dx), zx = Math.sin(ang), zz = Math.cos(ang);
        var hx = jug.x - p[0], hz = jug.z - p[1];                        /* se inclina hacia ti */
        lista.push({ x: p[0], z: p[1], ang: ang, incl: (zx * hx + zz * hz) >= 0 ? 0.9 : -0.9, d: d, k: lista.length });
      }
      return lista;
    }
    function vueltaPaso(t, dt, quieto) {
      if (CONFIG.flechasGuia === false) return;
      var activa = vis && ruta && campo && !suave && Ljug > 4 && !Museo.abierto && !Museo.enPortada;
      if (!vuelta) { if (!activa) return; crearVuelta(); }
      if (activa && vuelta.ruta !== ruta) { vuelta.ruta = ruta; vuelta.lista = buscarVueltas(); }
      if (vuelta.modo !== texModo) { vuelta.modo = texModo; vuelta.cuerpo.material.color.setHex(colorGuia()); vuelta.halo.material.color.setHex(colorGuia()); }
      var antes = vueltaA;
      vueltaA += ((activa ? 1 : 0) - vueltaA) * Math.min(1, dt / 300);
      if (vueltaA < 0.01) { if (vuelta.cuerpo.visible) vuelta.cuerpo.visible = vuelta.halo.visible = false; vueltaA = 0; return; }
      vuelta.cuerpo.visible = vuelta.halo.visible = true;
      if (quieto && Math.abs(antes - vueltaA) < 0.002 && vuelta.fija === vuelta.ruta) return;      /* quieto y ya colocado */
      var py = pisoCache != null ? pisoCache : pisoY(), V = vuelta, n = V.lista.length;
      for (var i = 0; i < NV; i++) {
        if (i >= n) { matTmp.makeScale(0, 0, 0); V.cuerpo.setMatrixAt(i, matTmp); V.halo.setMatrixAt(i, matTmp); continue; }
        var f = V.lista[i];
        /* aparecen "de repente": cada una late a su ritmo, como señales que se encienden */
        var lejos = Math.min(1, Math.max(0, (23 - f.d) / 3)), latido = quieto ? 1 : 0.55 + 0.45 * Math.pow(Math.max(0, Math.sin(t / 700 - f.k * 1.3)), 2);
        var alfa = vueltaA * lejos, bob = quieto ? 0 : Math.sin(t / 520 + f.k) * 0.08;
        V.eu.set(f.incl, f.ang, 0); V.q.setFromEuler(V.eu);
        pTmp.set(f.x, py + 2.3 + bob, f.z); sTmp.set(1.7, 1.7, 1.7);
        matTmp.compose(pTmp, V.q, sTmp); V.cuerpo.setMatrixAt(i, matTmp);
        sTmp.set(1.7 * V.sh.x, 1.7 * V.sh.y, 1.7 * V.sh.z); matTmp.compose(pTmp, V.q, sTmp); V.halo.setMatrixAt(i, matTmp);
        V.cuerpo.setColorAt(i, cTmp.setRGB(1, 0.95 * alfa, 0));
        V.halo.setColorAt(i, cTmp.setRGB(1, 0.32 * alfa * latido, 0));
      }
      V.cuerpo.instanceMatrix.needsUpdate = V.halo.instanceMatrix.needsUpdate = true;
      V.cuerpo.instanceColor.needsUpdate = V.halo.instanceColor.needsUpdate = true;
      V.fija = quieto ? V.ruta : null;
      if (!quieto) actividad(120);
    }
    /* ---- 3) faro de luz con halo en el piso ---- */
    function crearFaro() {
      var cv = document.createElement('canvas'); cv.width = 4; cv.height = 128;
      var c = cv.getContext('2d'), g = c.createLinearGradient(0, 128, 0, 0);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 4, 128);
      var cv2 = document.createElement('canvas'); cv2.width = cv2.height = 128;
      var c2 = cv2.getContext('2d'), rg = c2.createRadialGradient(64, 64, 6, 64, 64, 62);
      rg.addColorStop(0, 'rgba(255,255,255,.9)'); rg.addColorStop(0.45, 'rgba(255,255,255,.32)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      c2.fillStyle = rg; c2.fillRect(0, 0, 128, 128);
      var tex = texturaCanvas(cv), texH = texturaCanvas(cv2), grupoF = new THREE.Group();
      var mat = function (map, op, lado) { return new THREE.MeshBasicMaterial({ map: map, transparent: true, opacity: op, depthWrite: false, side: lado || THREE.DoubleSide, blending: THREE.AdditiveBlending, toneMapped: false }); };
      var fuera = sinRaycast(new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.7, 5.4, 20, 1, true), mat(tex, 0.2)));
      var dentro = sinRaycast(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 5.4, 12, 1, true), mat(tex, 0.4)));
      var piso = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), mat(texH, 0.4)));
      fuera.position.y = dentro.position.y = 2.7; piso.position.y = 0.03;
      grupoF.add(piso); grupoF.add(fuera); grupoF.add(dentro);
      grupoF.visible = false; grupoF.renderOrder = 2;
      grupo.add(grupoF);
      faro = { g: grupoF, partes: [fuera, dentro, piso], base: [0.2, 0.4, 0.4], modo: '' };
    }
    function faroPaso(t, dt, quieto) {
      if (CONFIG.faroGuia === false) return;
      var quiere = vis && ruta && campo && !suave && Ljug > 3.5 && !Museo.abierto && !Museo.enPortada;
      if (!faro) { if (!quiere) return; crearFaro(); }
      faroA += ((quiere ? 1 : 0) - faroA) * Math.min(1, dt / 350);
      if (faroA < 0.01) { if (faro.g.visible) faro.g.visible = false; return; }
      faro.g.visible = true;
      if (faro.modo !== texModo) { faro.modo = texModo; faro.partes.forEach(function (p) { p.material.color.setHex(colorGuia()); }); }
      faro.g.position.set(campo.fx, pisoCache != null ? pisoCache : pisoY(), campo.fz);
      var pulso = quieto ? 1 : 0.8 + 0.2 * Math.sin(t / 620), cerca = Math.min(1, Math.max(0, (Ljug - 3.5) / 4));
      for (var i = 0; i < 3; i++) faro.partes[i].material.opacity = faro.base[i] * faroA * pulso * cerca;
      if (!quieto) actividad(120);
    }

    /* ---- 4) ¿te perdiste? ---- */
    /* mismo diseño que las demás notificaciones de la sala (ícono, título, texto y barrita de tiempo),
       con un botón para ver el plano completo (o la tecla V) */
    function ocultarPerdido() { var a = document.querySelector('.mm-aviso.es-perdido'); if (a) a.classList.remove('is-visible'); }
    function ponerBotonPerdido() {
      var aviso = document.querySelector('.mm-aviso'), txt = aviso && aviso.querySelector('.mm-aviso__txt');
      if (txt) {
        aviso.classList.add('es-perdido');
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mm-aviso__accion';
        b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M9 4v14M15 6v14" stroke="currentColor" stroke-width="1.8"/></svg><span>Ver el plano completo</span>' + (ESTA_TACTIL ? '' : '<kbd>V</kbd>');
        b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        b.addEventListener('click', function (e) { e.stopPropagation(); aviso.classList.remove('is-visible'); try { S3D.Notif.descartar('perdido'); S3D.Notif.quitar('aviso'); } catch (e2) {} abrirPlano(); });
        txt.appendChild(b);
        /* al cambiar a otro aviso, este botón ya no aplica */
        var limpiar = new MutationObserver(function () { if (!aviso.contains(b)) { aviso.classList.remove('es-perdido'); limpiar.disconnect(); } });
        limpiar.observe(aviso, { childList: true });
      }
    }
    function mostrarPerdido() {
      var sc = SEC && seccionMeta(), nom = sc && (sc.evento || sc.nombre) ? limpiarTexto(sc.evento || sc.nombre).replace(/\.$/, '') : '';
      /* en teléfono: texto corto y menos tiempo (la pantalla es chica y el aviso tapaba mucho) */
      if (ESTA_TACTIL) mostrarAviso('Sección ' + aroSec + ' a ' + Math.round(Ljug) + ' m. Sigue las huellas.', 5500,
        { titulo: '¿Te ayudamos a llegar?', icono: 'brujula', perdido: true, post: ponerBotonPerdido });
      else mostrarAviso('La sección ' + aroSec + (nom ? ' · ' + nom : '') + ' está a ' + Math.round(Ljug) + ' m caminando. Sigue las huellas y las flechas flotantes.', 7000,
        { titulo: '¿Te ayudamos a llegar?', icono: 'brujula', perdido: true, post: ponerBotonPerdido });
      /* estilos del botón "Ver el plano completo" → assets/css/sala-3d-interfaz.css */
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar('¿Te ayudamos a llegar? La sección ' + aroSec + ' está a ' + Math.round(Ljug) + ' metros. Pulsa V para ver el plano completo.');
    }
    function vigilarExtravio(t) {
      if (CONFIG.avisoExtravio === false || !vis || suave || !ruta || !campo || Museo.abierto || Museo.enPortada) return;
      var P = perdido;
      if (P.el !== campo.el) { P.el = campo.el; P.mejor = Ljug; P.tMejor = t; P.avisos = 0; ocultarPerdido(); return; }
      if (Ljug < P.mejor - 1.2) { P.mejor = Ljug; P.tMejor = t; if (Ljug < 6) ocultarPerdido(); return; }
      /* MENOS INSISTENTE: solo si de verdad das vueltas (40 s sin acercarte) o te alejas bastante; una vez
         por cada parada, a lo mucho cada 2 minutos en toda la sala, y si lo cerraste o abriste el plano,
         no vuelve en 5 minutos. Mientras miras una obra o alguna otra notificación está en pantalla, no sale. */
      var vueltas = t - ultMov < 2500 && t - P.tMejor > 40000, alejado = Ljug > P.mejor + 18;
      var N = S3D.Notif, ocupado = N && (N.visible() || N.descartado('perdido', 300000));
      if ((vueltas || alejado) && P.avisos < 1 && t - P.ult > 120000 && !ocupado && !Museo.cuadroOcupado) { P.ult = t; P.avisos++; P.tMejor = t; P.mejor = Ljug; mostrarPerdido(); }
    }
    function guiaModo() {                                          /* cambio de modo: colores nuevos al instante */
      if (vuelta) { vuelta.modo = texModo; vuelta.cuerpo.material.color.setHex(colorGuia()); vuelta.halo.material.color.setHex(colorGuia()); }
      if (faro) { faro.modo = texModo; faro.partes.forEach(function (p) { p.material.color.setHex(colorGuia()); }); }
    }
    function guiaExtra(t) {
      var dt = tGuia ? Math.min(100, t - tGuia) : 16; tGuia = t;
      var quieto = quieta();
      if (!quieto && t - tAnim < 30) return;                       /* ~30 cuadros por segundo bastan para la luz */
      dt = tAnim ? Math.min(100, t - tAnim) : dt; tAnim = t;
      try { vueltaPaso(t, dt, quieto); } catch (e) { console.warn('[Sala 3D] Flechas flotantes:', e); CONFIG.flechasGuia = false; }
      try { faroPaso(t, dt, quieto); } catch (e) {}
      try { vigilarExtravio(t); } catch (e) {}
    }
    window.addEventListener('keydown', function (e) {
      if (e.code === 'KeyV' && !Museo.abierto && !e.ctrlKey && !e.metaKey && !e.altKey && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { ocultarPerdido(); abrirPlano(); }
    });
    function marcasSecciones(t) {
      if (CONFIG.letrerosSeccion === false || !rej) return;
      var meta = seccionMeta(), firma = texModo + Progreso.version() + ':' + (meta ? meta.num : 0) + ':' + rejVer + ':' + saltVer + ':' + Math.floor(Date.now() / 60000);
      if (firma === marcasVer) return;
      marcasVer = firma;
      if (CONFIG.planoRecorrido !== false) revisarMapa(meta);           /* plano del recorrido en el empty "Punto_mapa" */
      var creado = false;                       /* un letrero nuevo por cuadro: el cálculo del camino no traba la pantalla */
      var bloques = bloquesLetrero();
      secciones().forEach(function (sc) {
        var f = frenteFijo(sc); if (!f) return;
        var bl = bloques[sc.num] || { lider: sc, datos: sc }, lider = bl.lider === sc, datos = bl.datos;
        var m = marcas[sc.num], estado = !pendientes(sc) ? 'hecha' : (meta === sc ? 'sigue' : 'pend');
        /* el letrero de un grupo (colectivo) cuenta todas sus secciones */
        var estadoL = !pendientes(datos) ? 'hecha' : (meta && (datos.secs || [datos.num]).indexOf(meta.num) >= 0 ? 'sigue' : 'pend');
        if (!m && creado) { marcasVer = ''; return; }
        if (!m) {
          creado = true;
          m = marcas[sc.num] = { estado: '' };
          m.cvA = document.createElement('canvas'); m.cvA.width = 1024; m.cvA.height = 614;
          m.cvB = document.createElement('canvas'); m.cvB.width = 1024; m.cvB.height = 614;
          m.texA = texturaCanvas(m.cvA); m.texB = texturaCanvas(m.cvB);
          m.texA.anisotropy = m.texB.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
          m.lider = lider;
          if (lider) {                                  /* las demás secciones de un grupo no llevan letrero propio */
            if (CONFIG.letreroColgante !== false) { try { m.letrero = colocarColgante(sc, f, m); } catch (e) { m.letrero = null; } }
            if (!m.letrero) { m.colgante = false; m.letrero = colocarBanderola(sc, f, m); }
            if (m.letrero) grupo.add(m.letrero);
          }
          m.cvS = document.createElement('canvas'); m.cvS.width = m.cvS.height = 256;
          m.texS = texturaCanvas(m.cvS);
          m.sello = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3), new THREE.MeshBasicMaterial({ map: m.texS, transparent: true, toneMapped: false, depthWrite: false, opacity: 0.75,
            polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
          m.sello.rotation.order = 'YXZ'; m.sello.rotation.set(-Math.PI / 2, Math.atan2(f.nx, f.nz), 0);   /* se lee de frente al llegar */
          var ys = pisoReal(f.x, f.z, (pisoCache != null ? pisoCache : pisoY()) + 2.5);
          m.sello.position.set(f.x, (ys != null ? ys : (pisoCache != null ? pisoCache : pisoY())) + 0.016, f.z);
          m.sello.visible = false;
          grupo.add(m.sello);
        }
        var base = estado + estadoL + texModo, clave = base + (m.colgante ? ':' + horaValle().join(':') : '');   /* el reloj se repinta cada minuto */
        if (m.estado !== clave) {
          var soloHora = m.base === base && m.colgante && m.cvA && m.cvA.__snap && m.cvB && m.cvB.__snap;
          m.estado = clave; m.base = base;
          if (m.lider) { if (soloHora) pintarHoraLetrero(m); else pintarLetrero(m, datos, estadoL); }
          m.sello.visible = estado === 'hecha';
          if (estado === 'hecha') pintarSello(m, sc);
        }
      });
      letrerosSinObras();
      actividad(300);
    }
    /* Secciones de data.js que todavía no tienen obras (p. ej. Comercio o Iglesia sin fotos ni placas)
       pero sí tienen su viga: su letrero se cuelga igual, con "PRÓXIMAMENTE". */
    var vacias = {};
    function letrerosSinObras() {
      var propias = vigasPorSeccion(), info = Museo.sala && Museo.sala.infoSecciones;
      if (!propias || !info) return;
      var hay = {};
      secciones().forEach(function (sc) { hay[sc.num] = true; });
      Object.keys(propias).forEach(function (k) {
        var n = +k, m = vacias[n];
        if (hay[n] || !info[n] || !limpiarTexto(info[n].nombre)) {             /* ya tiene obras (o no existe): fuera el de espera */
          if (m && m.letrero) { grupo.remove(m.letrero); m.letrero = null; }
          return;
        }
        var sc = { num: n, evento: limpiarTexto(info[n].nombre), nombre: '', obras: [], vacia: true };
        if (!m) {
          m = vacias[n] = { estado: '' };
          m.cvA = document.createElement('canvas'); m.cvB = document.createElement('canvas');
          m.cvA.width = m.cvB.width = 1024; m.cvA.height = m.cvB.height = 480;
          m.texA = texturaCanvas(m.cvA); m.texB = texturaCanvas(m.cvB);
          m.texA.anisotropy = m.texB.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
          var vp = propias[n];
          try { m.letrero = colgarDeViga(sc, m, { v: vp, t: (vp.t0 + vp.t1) / 2, k: 1 }); } catch (e) { m.letrero = null; }
          if (m.letrero) grupo.add(m.letrero);
        }
        if (!m.letrero) return;
        var clave = texModo + ':' + horaValle().join(':');
        if (m.estado !== clave) { m.estado = clave; pintarLetrero(m, sc, 'pend'); }
      });
    }

    /* ---------- cada cuadro ---------- */
    function animar(t) {
      if (vis && t - ultMov > 12000 && t - ultPulso > 14000) ultPulso = t;
      var calma = quieta(), onda = !calma && (t - ultMov < 4000 || (vis && t - ultPulso < 2600)), animando = false, cambiaH = false, cambiaP = false;
      /* un rayo al piso por cuadro (dos como máximo): la pisada se asienta a la altura real */
      for (var q = 0; q < 2 && colaPiso.length; q++) {
        var pp = colaPiso.shift();
        if (pisadas[pp.k] !== pp) continue;
        var y = pisoReal(pp.x, pp.z, vP.y - 0.3); if (y != null) pp.y = y;
      }
      /* la ola arranca en la pisada más cercana a ti y avanza al ritmo de un paso hacia la sección */
      if (onda) {
        var kTop = -1, kBot = 1e9;
        for (var kq in pisadas) if (!pisadas[kq].muere) { kTop = Math.max(kTop, pisadas[kq].k); kBot = Math.min(kBot, pisadas[kq].k); }
        if (kTop >= 0 && (!ola || t > ola.fin)) ola = { t0: t, kTop: kTop, fin: t + (kTop - kBot + 1) * OLA_PASO + 1500 };
      } else ola = null;
      for (var k in pisadas) {
        var p = pisadas[k], dt0 = t - p.nace, entra = calma ? 1 : Math.max(0, Math.min(1, dt0 / 220));
        var sale = p.muere ? (calma ? 1 : Math.min(1, (t - p.muere) / 380)) : 0;
        if (sale >= 1) { ponerInstancia(mallaH, p.slot, 0, -999, 0, 0, 0, 0, 0); ponerInstancia(mallaP, p.slot, 0, -999, 0, 0, 0, 0, 0); liberar(p); cambiaH = cambiaP = true; continue; }
        var a = p.meta * 0.92 * entra * (1 - sale);
        var pisa = -1;                                           /* ms desde que el caminante invisible la pisó */
        if (ola && !sale) {
          var since = t - (ola.t0 + (ola.kTop - p.k) * OLA_PASO);
          if (since > -90 && since < 760) {
            var pico = since < 0 ? 1 + since / 90 : 1 - since / 760;
            a = Math.min(1, a + p.meta * 0.6 * pico * entra);
            if (since >= 0) pisa = since;
          }
        }
        var esc = calma || entra >= 1 ? 1 : 1.35 - 0.35 * (1 - Math.pow(1 - entra, 3));
        if (pisa >= 0 && pisa < 260) esc *= 1 + 0.1 * (1 - pisa / 260);   /* se "aprieta" un poco al pisarla */
        if (sale) esc = 1 + sale * 0.12;
        /* NUNCA HUELLAS GIGANTES (dic. 2026): pase lo que pase con los rayos, una huella no se dibuja más de 80 cm
           arriba de tu piso, y si quedara a menos de 1.2 m de la cámara se apaga (de cerca solo se vería enorme) */
        var pisoTu = pisoY();
        if (p.y > pisoTu + 0.8 || p.y < pisoTu - 1.5) p.y = pisoCache != null ? pisoCache : pisoTu;
        if (vP && Math.hypot(p.x - vP.x, p.y - vP.y, p.z - vP.z) < 1.2) a = 0;
        var firma = a.toFixed(3) + esc.toFixed(3) + p.x + p.z + p.y + p.yaw;
        if (firma !== p.firma) { p.firma = firma; ponerInstancia(mallaH, p.slot, p.x, p.y + 0.015, p.z, p.yaw, p.lado * esc * p.tam, esc * p.tam, a); cambiaH = true; }
        /* polvo al estamparse */
        var kp = (dt0 - 160) / 600, kw = pisa >= 0 ? pisa / 520 : -1;
        if (!calma && !sale && kp > 0 && kp < 1) {
          var sp = 0.45 + kp * 0.75;
          ponerInstancia(mallaP, p.slot, p.x, p.y + 0.012, p.z, 0, sp, sp, 0.6 * (1 - kp) * p.meta); p.polvo = true; cambiaP = true;
        } else if (!calma && !sale && kw >= 0 && kw < 1) {             /* polvito (Antiguo) u ondita de luz (Digital) del paso invisible */
          var sw = 0.35 + kw * 0.6;
          ponerInstancia(mallaP, p.slot, p.x, p.y + 0.012, p.z, 0, sw, sw, 0.42 * (1 - kw) * p.meta); p.polvo = true; cambiaP = true;
        } else if (p.polvo) { ponerInstancia(mallaP, p.slot, 0, -999, 0, 0, 0, 0, 0); p.polvo = false; cambiaP = true; }
        if (entra < 1 || (sale > 0 && sale < 1) || p.polvo) animando = true;
      }
      if (cambiaH) { mallaH.instanceMatrix.needsUpdate = true; mallaH.instanceColor.needsUpdate = true; animando = true; }
      if (cambiaP) { mallaP.instanceMatrix.needsUpdate = true; mallaP.instanceColor.needsUpdate = true; }
      /* aro: aparece al terminar de dibujarse el rastro, gira y respira; al llegar se abre */
      aroCerca(t);
      if (aroVis) {
        if (aroFin) {
          /* la corona se abre y se va; el sello de llegada se estampa, se queda un momento y se desvanece */
          var dtf = t - aroFin, kf = Math.min(1, dtf / 900);
          if (dtf >= 2000) { aroVis = false; aroFin = 0; aroF.visible = aroG.visible = false; aroF.scale.set(1, 1, 1); }
          else {
            var e = 1 - Math.pow(1 - kf, 3);
            aroG.scale.set(1 + e * 0.9, 1 + e * 0.9, 1); aroG.material.opacity = 0.9 * (1 - kf);
            aroGiro += 0.02; aroG.rotation.y = aroYaw + aroGiro;
            var ke = Math.min(1, dtf / 280), eb = 1 - Math.pow(1 - ke, 3);
            var sf = 1.3 - 0.3 * eb;                     /* cae de un poco más grande, como un sello */
            aroF.scale.set(sf, sf, 1);
            aroF.material.opacity = dtf < 1450 ? 0.95 * ke : 0.95 * Math.max(0, 1 - (dtf - 1450) / 550);
            aroF.rotation.y = aroYaw + (1 - eb) * -0.18;
            animando = true;
          }
        } else if (aroSale) {
          var ks = calma ? 1 : (t - aroSale) / 350;
          if (ks >= 1) { aroVis = false; aroSale = 0; aroF.visible = aroG.visible = false; }
          else { aroF.material.opacity = 0.85 * (1 - ks); aroG.material.opacity = 0.85 * (1 - ks); animando = true; }
        } else {
          var ka = calma ? 1 : Math.max(0, Math.min(1, (t - aroNace) / 650));
          var oF = 0.85 * ka, oG = (onda ? 0.75 + 0.25 * Math.sin(t / 420) : 0.85) * ka, sa = calma ? 1 : 0.6 + 0.4 * (1 - Math.pow(1 - ka, 3));
          if (Math.abs(aroF.material.opacity - oF) > 0.01 || Math.abs(aroG.material.opacity - oG) > 0.01 || Math.abs(aroG.scale.x - sa) > 0.003) {
            aroF.material.opacity = oF; aroG.material.opacity = oG; aroG.scale.set(sa, sa, 1); aroF.scale.set(sa, sa, 1); animando = true;
          }
          if (onda) { aroGiro += 0.004; aroG.rotation.y = aroYaw + aroGiro; }
        }
      }
      if (animando || onda) actividad(200);
    }

    /* RENDIMIENTO: cuando cambian las colisiones (llega una vitrina, un cuadro…) el plano entero se
       rehacía DENTRO del cuadro (decenas de ms: tirón al caminar). Ahora se sigue usando el plano de
       antes y el nuevo se arma en un rato libre, cuando te detienes (o, a más tardar, a los 3 s). */
    var rehaciendo = false, rehacerDesde = 0;
    function rehacerPlano(sis) {
      if (rehaciendo) return;
      rehaciendo = true; rehacerDesde = performance.now();
      var ocio = window.requestIdleCallback ? function (fn) { window.requestIdleCallback(fn, { timeout: 600 }); } : function (fn) { setTimeout(fn, 120); };
      var intentar = function () {
        if (rejVer === sis.version) { rehaciendo = false; return; }
        var F = S3D.Fluidez, andando = F && typeof F.caminando === 'function' && F.caminando();
        if ((andando || Museo.cuadroOcupado) && performance.now() - rehacerDesde < 12000) { ocio(intentar); return; }   /* dic. 2026: antes 3 s; al correr se rehacía en plena carrera (tirón) */
        rehaciendo = false;
        var pyR = vP ? pisoReal(vP.x, vP.z, vP.y - 0.3) : null; if (pyR != null) pisoCache = pisoSano(pyR);
        pisoMem.clear(); rej = construir(sis); rejVer = sis.version; zonas = {}; campo = null; ultCalc = 0;
      };
      ocio(intentar);
    }

    /* PASOS MEDIBLES (dic. 2026): con ?debug=1 la pestaña Fluidez muestra cuánto tarda cada parte de las huellas
       («Huellas paso.campo», «.pisadas»…), igual que «Escena viva». Además, lo que puede esperar sale del cuadro:
       el aviso al entrar a una sección y la voz se hacen en un rato libre (al correr cruzabas secciones y
       el aviso, que mueve la página, caía en medio del dibujo). */
    var tarde = window.requestIdleCallback ? function (fn) { requestIdleCallback(fn, { timeout: 400 }); } : function (fn) { setTimeout(fn, 30); };
    var PH = {
      zonas: function (ms) { return avanzarZonas(ms); },
      piso: function (x, z, techo) { return pisoReal(x, z, techo); },
      vigilar: function (sc, t, i) { return vigilarSalida(sc, t, i); },
      campo: function (el, i) { return prepararCampo(el, i); },
      trazar: function (i0) { return trazar(i0); },
      pisadas: function (t, entrada) { return actualizarPisadas(t, entrada); },
      aro: function (t, entrada) { return colocarAro(t, entrada); },
      animar: function (t) { return animar(t); },
      marcas: function (t) { return marcasSecciones(t); },
      mapa: function (t, cam) { return mapaVivo(t, cam); },
      extra: function (t) { return guiaExtra(t); },
      aviso: function (el) { tarde(function () { try { avisarSeccion(el); } catch (e) {} }); },
      voz: function (txt) { tarde(function () { try { if (typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(txt); } catch (e) {} }); }
    };
    return {
      _perf: PH,
      paso: function (t, cam) {
        if (CONFIG.huellasGuia === false) return;
        var sis = escena || Museo.escena || document.querySelector('a-scene');
        sis = sis && sis.systems && sis.systems.colisiones;
        if (!cam || !sis || !sis.listo || !preparar()) return;
        vP = vP || new THREE.Vector3(); vO = vO || new THREE.Vector3(); vD = vD || new THREE.Vector3();
        cam.getWorldPosition(vP);
        /* las zonas de las secciones se van calculando en segundo plano (en la pantalla de carga, de prisa) */
        if (rej) { var cargaZ = document.getElementById('carga'); PH.zonas(cargaZ && !cargaZ.classList.contains('is-lista') ? 14 : 2.5); }
        if (pAnt && Math.abs(pAnt[0] - vP.x) + Math.abs(pAnt[1] - vP.z) > 0.02) ultMov = t;
        pAnt = [vP.x, vP.z];
        var apagada = !Rumbo.activo() || !(Museo.obras || []).length || Museo.abierto || Museo.enPortada || (typeof Recorrido !== 'undefined' && Recorrido.activo());
        if (apagada) {
          apagar(false);
          /* mientras ves la portada se prepara el plano: al entrar, las huellas ya están listas */
          if (Museo.enPortada && !rej && t - ultCalc > 400) {
            ultCalc = t;
            var pyP = PH.piso(vP.x, vP.z, vP.y - 0.3); if (pyP != null) pisoCache = pisoSano(pyP);
            pisoMem.clear(); rej = construir(sis); rejVer = sis.version; zonas = {}; campo = null;
          }
        }
        else if ((t - ultCalc > 140 && !Museo.cuadroOcupado) || !rej) {
          /* ~7 veces por segundo, y solo si te moviste o cambió algo */
          var py0 = null;
          if (!rej) {
            py0 = PH.piso(vP.x, vP.z, vP.y - 0.3); if (py0 != null) pisoCache = pisoSano(py0);
            pisoMem.clear(); rej = construir(sis); rejVer = sis.version; zonas = {}; campo = null;
          } else if (rejVer !== sis.version) rehacerPlano(sis);
          if (!rej) return;
          iJug = idx(vP.x, vP.z);                               /* en qué casilla estás (para saber en qué sección) */
          var sc = seccionMeta(), movido = !desde || Math.hypot(desde[0] - vP.x, desde[1] - vP.z) > 0.12;
          ultCalc = t;
          if (!sc) apagar(true);
          else {
            var i = idx(vP.x, vP.z);
            PH.vigilar(sc, t, i);
            sc = seccionMeta();                                 /* pudo cambiar si la saltaste */
            aroSec = sc ? sc.num : aroSec;
            var el = sc && sc.personaje, semblanzaVista = el && Progreso.visto(el.__obra.item);
            if (sc && !el) {                                     /* sección sin semblanza: su PRIMERA obra sin ver, en el orden de visita */
              el = primeraPendiente(sc);                         /* (antes era la más cercana: por eso a veces empezaba por una foto) */
              metaFija = el;
            }
            var enSeccion = el && dentroDeZona(sc, i) && (semblanzaVista || !sc.personaje), suaveAntes = suave;
            suave = false;
            if (enSeccion && CONFIG.huellasEnSeccion !== false && Museo.rumbo && Museo.rumbo.__obra && (Museo.rumbo.__obra.seccion || 1) === sc.num) {
              el = Museo.rumbo; suave = true;                   /* dentro de la sección: unas pocas huellas tenues a la obra que sigue */
            }
            if (suave !== suaveAntes) metaEl = null;
            if (!el || (enSeccion && !suave)) apagar(true);   /* ya llegaste: guía la flecha */
            else {
              var cambio = el !== metaEl;
              if (cambio || movido || !vis) {
                if (py0 == null && movido) { var py = PH.piso(vP.x, vP.z, vP.y - 0.3); if (py != null) pisoCache = pisoSano(py); }
                var modo = document.documentElement.getAttribute('data-mode') === 'digital' ? 'd' : 'a';
                if (modo !== texModo) dibujarTextura();
                var i0 = campo && campo.malo && campo.el === el && campo.ver === rejVer ? -1 : PH.campo(el, i);
                if (i0 === -2) { ultCalc = t - 141; }          /* calculando en pasos: se sigue en el próximo cuadro (las huellas de antes se quedan) */
                else if (i0 < 0) { apagar(false); metaEl = el; }     /* sin camino: no inventar uno a través de los muros */
                else {
                  ruta = PH.trazar(i0); Ljug = ruta.L;
                  if (Ljug < LLEGADA) { apagar(true); metaEl = el; }
                  else {
                    var entrada = cambio || !vis;
                    if (entrada) vaciar();
                    PH.pisadas(t, entrada);
                    PH.aro(t, entrada);
                    if (cambio && !suave) PH.aviso(el);
                    /* voz: cuánto falta, en tramos (30, 20, 10 y 5 m) */
                    if (cambio) tramoVoz = 0;
                    var tramo = Ljug <= 5 ? 5 : Ljug <= 10 ? 10 : Ljug <= 20 ? 20 : Ljug <= 30 ? 30 : 0;
                    if (!suave && tramo && tramo !== tramoVoz && (!tramoVoz || tramo < tramoVoz)) {
                      if (tramoVoz && S3D.A11Y.audio) PH.voz('Faltan ' + tramo + ' metros para la sección ' + aroSec + '.');
                      tramoVoz = tramo;
                    }
                    if (cambio && !suave && !entrada0 && S3D.A11Y.audio) PH.voz('Sigue las huellas del piso hacia la sección ' + aroSec + '.');
                    entrada0 = false;
                    metaEl = el; vis = true;
                  }
                }
                desde = [vP.x, vP.z];
              }
            }
          }
        }
        if (grupo) { PH.animar(t); PH.marcas(t); if (mapaP) PH.mapa(t, cam); PH.extra(t); }
      },
      /* número de la sección donde estás, si tiene obras sin ver (null si estás en un pasillo o ya la terminaste) */
      aqui: function () { var s = seccionAqui(); return s ? s.num : null; },
      /* a dónde llevan ahora las huellas (para el botón "Llévame") */
      destino: function () {
        if (vis && campo && campo.el) return campo.el;
        var sc = SEC && seccionMeta();
        return sc && sc.personaje && !Progreso.visto(sc.personaje.__obra.item) ? sc.personaje : null;
      },
      /* para el minimapa: dónde está cada sección y cómo va */
      /* las vigas del edificio (para colgar papel picado en temporada) */
      vigas: function () { try { return tramosDeVigas(); } catch (e) { return []; } },
      /* el plano de la sala por casillas (para buscar rincones libres) */
      rejilla: function () { return rej ? { rej: rej, G: G, cx: cx, cz: cz, idx: idx } : null; },
      /* dónde cuelgan los letreros de sección (el papel picado no se pone delante de ellos) */
      letreros: function () {
        var l = [];
        [marcas, typeof vacias !== 'undefined' ? vacias : {}].forEach(function (M) {
          for (var k in M) { var g = M[k] && M[k].letrero; if (g && g.parent) l.push({ x: g.position.x, y: g.position.y, z: g.position.z, r: 1.9 * (g.scale.x || 1), yaw: g.rotation.y, w: 1.6 * (g.scale.x || 1), h: 0.75 * (g.scale.x || 1) }); }
        });
        return l;
      },
      estadoSecciones: function () {
        if (!rej || !SEC) return null;
        var meta = seccionMeta();
        return secciones().map(function (sc) {
          var f = frenteFijo(sc) || { x: sc.cx, z: sc.cz };
          return { num: sc.num, x: f.x, z: f.z, nombre: sc.evento || sc.nombre, estado: !pendientes(sc) ? 'hecha' : meta === sc ? 'sigue' : 'pend' };
        });
      },
      apagar: apagar,
      /* camino caminable entre dos puntos (para el letrero «Comienza aquí» de la sala de bienvenida); null si el plano aún no está listo */
      camino: function (ax, az, bx, bz) { if (!rej) return null; try { return caminoEntre(ax, az, bx, bz); } catch (e) { return null; } },
      /* metros que faltan CAMINANDO hasta esa obra (si es a la que llevan las huellas) */
      metros: function (el) { return vis && campo && campo.el === el && isFinite(Ljug) ? Ljug + 1.4 : null; },
      marcasVersion: function () { return marcasVer; },
      /* para el minimapa: el camino de las huellas y su versión */
      ruta: function () { return vis && ruta && !suave ? ruta : null; },
      rutaVer: function () { return vis && ruta && !suave ? Math.round(Ljug * 4) + ':' + aroSec + ':' + ruta.pts.length : ''; },
      seccionDestino: function () { return aroSec; },
      plano: function () { abrirPlano(); },
      /* cambio de modo sin recargar: pisadas, aro y letreros con los colores nuevos */
      modo: function () {
        if (!grupo) return;
        dibujarTextura(); aroClave = ''; if (aroVis) dibujarAro(aroSec);
        marcasVer = ''; for (var n in marcas) marcas[n].estado = '';
        if (mapaP) mapaP.firma = '';
        try { marcasSecciones(performance.now()); } catch (e) {}          /* letreros y plano al instante, no al cuadro siguiente */
        try { guiaModo(); } catch (e) {}
        if (pista) pista.classList.toggle('es-d', texModo === 'd');
        if (plano && plano.modo) try { plano.modo(); } catch (e) {}
      },
      /* para la flecha: una sección "saltada" se deja para el final */
      saltada: function (n) { return !!saltadas[n]; },
      version: function () { return saltVer; }
    };
  })(); S3D.Huellas = Huellas;
});