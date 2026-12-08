/* escena/entorno-vivo.js
   ENTORNO VIVO (todas las salas)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 18433–22133).
   Comparte con otros archivos: Entorno.
   Usa de otros archivos: datosMuseo, actividad, mostrarAviso, texturaCanvas, sinRaycast, rayoNuevo, CONFIG, DEPURAR, FUENTES, Museo, Sonido, Recorrido, VIENTO, Vida, Fluidez, RayoRapido, Huellas, Indice, Menu, SalaViva, Gama.
   Se leen siempre al día desde S3D: MODO, Cartas, Maqueta.
*/
SalaPartes.parte('escena/entorno-vivo', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var datosMuseo = S3D.datosMuseo, actividad = S3D.actividad, mostrarAviso = S3D.mostrarAviso,
      texturaCanvas = S3D.texturaCanvas, sinRaycast = S3D.sinRaycast, rayoNuevo = S3D.rayoNuevo;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, FUENTES = S3D.FUENTES, Museo = S3D.Museo,
      Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, VIENTO = S3D.VIENTO, Vida = S3D.Vida,
      Fluidez = S3D.Fluidez, RayoRapido = S3D.RayoRapido, Huellas = S3D.Huellas, Indice = S3D.Indice,
      Menu = S3D.Menu, SalaViva = S3D.SalaViva, Gama = S3D.Gama;

  /* ======================================================================
     ENTORNO VIVO (todas las salas)
       1. CLIMA REAL DEL VALLE: si allá llueve, aquí también: lluvia que se ve por los arcos y
          suena en el techo de teja, y con tormenta relámpagos y truenos; con sol la luz entra
          más fuerte y con nubes el cielo y la luz se vuelven grises. Se pregunta a Open-Meteo
          (gratis, sin llave, solo por el valle: nada de quien visita). Sin internet se usa la
          temporada (lluvias por la tarde de junio a septiembre, mañanas con neblina en invierno).
          Para probar: ?clima=lluvia | tormenta | nublado | niebla | despejado
       2. LUNA CON SU FASE REAL (se pinta en el cielo de Vida; ?luna=0.5 la fuerza) y ESTRELLAS
          FUGACES de vez en cuando en las noches despejadas.
       3. EL VALLE CAMBIA CON LAS ESTACIONES (colores en Vida; ?estacion=lluvias|otono|primavera|secas).
       4. MANCHAS DE SOL que entran por puertas y arcos y avanzan con la hora (con la posición real
          del sol en el valle), y SOMBRAS DE NUBES que pasan despacio por el patio y el campo.
       5. BRUMA DE LA MAÑANA, muy baja, que entra por los arcos y se va con el día (y con niebla).
       6. SOMBRAS DE CONTACTO al pie de muros, vitrinas, caballetes y bases (nada "flota").
       7. GOLONDRINAS con su nido en las vigas: entran y salen por los arcos de día, duermen de noche.
       8. EL GATO DE LA CASA: duerme en un rincón, levanta la cabeza y ronronea si te acercas.
       9. SONIDOS DEL EDIFICIO en su lugar: tic-tac de los relojes, crujido de vigas, puertas que rechinan.
      10. ECO SEGÚN EL CUARTO (pasillo, sala o salón grande; casi seco al aire libre).
      11. BANCAS PARA SENTARTE: la vista baja, todo se calma y la sala sigue viva alrededor.
     Cómo sabe dónde hay cielo abierto: lee UNA vez los triángulos del techo del modelo y arma un
     plano del techo por casillas (sin rayos), en los ratos libres del navegador.
     Nada de esto se mete en vitrinas, cuadros ni paredes: gato y bancas usan los mismos rincones
     libres que revisan muros, vitrinas, cuadros, maqueta y repisas; las golondrinas vuelan por
     arriba de los cuadros y comprueban que su camino no cruce muros.
     Rendimiento: ver Gama. Cada parte se apaga en CONFIG.
     Respeta: Antiguo / Digital, "Quitar adornos", animaciones pocas / nada, contraste alto,
     el sonido de la sala y "Silenciar sonidos".
     ====================================================================== */
  var Entorno = (function () {
    var html = document.documentElement;
    var reduceSis = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var escena = null, jugador = null, raiz = null, listo = false, K = 2, PISO = 0, t0 = performance.now();
    var V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), V4 = new THREE.Vector3();
    var M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), S1 = new THREE.Vector3(), E1 = new THREE.Euler(0, 0, 0, 'YXZ');
    var ARRIBA = new THREE.Vector3(0, 1, 0);

    /* 2 = animaciones completas, 1 = pocas, 0 = ninguna */
    function anim() {
      var n = html.getAttribute('data-animaciones') || '';
      if (n === 'nada') return 0;
      if (n === 'pocas' || (reduceSis && !n)) return 1;
      return 2;
    }
    function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }
    function digital() { return S3D.MODO === 'digital'; }
    function fase() { try { return (Vida.fase && Vida.fase()) || 'dia'; } catch (e) { return 'dia'; } }
    function on(n) { return CONFIG[n] !== false; }
    function seg() { return (performance.now() - t0) / 1000; }
    function modelo() { var m = document.getElementById('museo-modelo'); return m && m.getObject3D('mesh'); }
    function pos() { return jugador ? jugador.object3D.position : null; }
    function camara() { return escena && escena.camera; }
    function col(hex) { var c = new THREE.Color(hex); return [c.r, c.g, c.b]; }
    function suave(a, b, t) { t = Math.max(0, Math.min(1, (t - a) / (b - a))); return t * t * (3 - 2 * t); }
    function hash(n) { var h = Math.sin(n * 127.1 + 311.7) * 43758.5453; return h - Math.floor(h); }
    /* MIENTRAS SE VE LA PANTALLA DE CARGA (#carga): todo lo de la sala (bancas, gato, vitrola,
       máquina de coser, la señora que barre, el perro…) se arma de corrido, sin esperar ratos libres,
       para que aparezca junto con el edificio y no después. La pantalla de carga (sala-3d-carga.js)
       espera el aviso "focine-rincones" antes de abrirse. */
    function enCarga() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
    var PLAZO_CARGA = { didTimeout: false, timeRemaining: function () { return 40; } };
    function luego(fn) {
      if (enCarga()) { setTimeout(function () { fn(PLAZO_CARGA); }, 0); return; }
      if (window.requestIdleCallback) window.requestIdleCallback(function (d) { fn(d); }, { timeout: 300 });
      else setTimeout(function () { fn(null); }, 24);
    }
    /* SIN TIRONES: lo pesado de una sola vez (armar un rincón, una tanda de animales, reacomodar)
       solo corre cuando de verdad hay holgura: el navegador dice que le sobran 6 ms o más en este
       cuadro (o, donde no lo dice, como Safari, los últimos cuadros salieron rápidos) y no estás
       caminando ni girando la vista. Si no hay holgura, se espera; tras 10 intentos corre igual. */
    var ritmo = [16, 16, 16, 16], ritmoI = 0;
    function holgura(d) {
      if (d && d.timeRemaining && !d.didTimeout) return d.timeRemaining() >= 6;
      var m = 0; for (var i = 0; i < ritmo.length; i++) m = Math.max(m, ritmo[i]);
      return m < 24;                                                 /* los últimos 4 cuadros, todos a más de ~42 por segundo */
    }
    function enCalma(fn, intento) {
      intento = intento || 0;
      if (enCarga()) { try { fn(); } catch (e) { if (DEPURAR) console.warn('[Sala 3D] en calma', e); } return; }   /* detrás de la pantalla de carga no hay tirón que evitar */
      luego(function (d) {
        var quieto = !(typeof Fluidez !== 'undefined' && Fluidez.caminando && Fluidez.caminando());
        if ((holgura(d) && quieto && !document.hidden) || intento >= 10) { try { fn(); } catch (e) { if (DEPURAR) console.warn('[Sala 3D] en calma', e); } }
        else setTimeout(function () { enCalma(fn, intento + 1); }, 250 + intento * 60);
      });
    }
    function nombreDe(o) { var t = ''; for (var n = o; n && t.length < 240; n = n.parent) t += ' ' + (n.name || ''); return t.toLowerCase(); }
    function malla(Kc, mat) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(Kc.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Kc.col, 3));
      g.computeVertexNormals(); g.computeBoundingSphere();
      return sinRaycast(new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ vertexColors: true })));
    }
    /* un rayo contra el edificio (solo para unas pocas preguntas: dintel de una puerta, camino de un ave) */
    var rayoE = null;
    function rayo(x, y, z, dx, dy, dz, lejos) {
      if (RayoRapido.listo()) return RayoRapido.lanzar(x, y, z, dx, dy, dz, lejos);
      var o3 = modelo(); if (!o3) return null;
      rayoE = rayoE || rayoNuevo(); rayoE.layers.enableAll();
      V1.set(x, y, z); V2.set(dx, dy, dz).normalize(); rayoE.set(V1, V2); rayoE.near = 0; rayoE.far = lejos;
      var g; try { g = rayoE.intersectObject(o3, true); } catch (e) { return null; }
      for (var i = 0; i < g.length; i++) {
        var m = Array.isArray(g[i].object.material) ? g[i].object.material[0] : g[i].object.material;
        if (m && m.visible === false) continue;
        return g[i];
      }
      return null;
    }
    /* el plano de caminar de la sala (muros y vitrinas a la altura de una persona) */
    var rejC = null, rejT = -1e9;
    function rej() {
      var ahora = performance.now();
      if (rejC && ahora - rejT < 3000) return rejC;
      var R = Huellas.rejilla && Huellas.rejilla(); rejC = R && R.rej ? R : null; rejT = ahora;
      return rejC;
    }
    function libreEn(x, z) { var R = rej(); if (!R) return true; var i = R.idx(x, z); return i >= 0 && !R.rej.lleno[i]; }
    /* cuánto se puede avanzar desde un punto en una dirección antes de topar con muro (plano de caminar) */
    function hastaMuro(x, z, dx, dz, max) {
      var R = rej(); if (!R) return max;
      for (var s = R.G; s <= max; s += R.G) { var i = R.idx(x + dx * s, z + dz * s); if (i < 0 || R.rej.lleno[i]) return s - R.G * 0.5; }
      return max;
    }

    /* ==================================================================
       PLANO DEL TECHO: dónde hay techo, a qué altura, y la altura del piso
       ================================================================== */
    var mapa = null, mapaPend = false;
    function armarMapa(alTerminar) {
      var o3 = modelo(); if (!o3 || mapaPend) return;
      mapaPend = true;
      o3.updateMatrixWorld(true);
      var caja = new THREE.Box3().setFromObject(o3);
      if (caja.isEmpty() || caja.max.x - caja.min.x > 600 || caja.max.z - caja.min.z > 600) { mapaPend = false; return; }
      var meta = Gama.nivel() === 'alta' ? 9000 : Gama.nivel() === 'media' ? 6000 : 3500;
      var ancho = caja.max.x - caja.min.x + 2, largo = caja.max.z - caja.min.z + 2;
      var c = Math.max(0.5, Math.min(2.5, Math.sqrt(ancho * largo / meta)));
      var W = Math.ceil(ancho / c), H = Math.ceil(largo / c), N = W * H;
      var m = { x0: caja.min.x - 1, z0: caja.min.z - 1, c: c, W: W, H: H, N: N, caja: caja,
        techo: new Uint8Array(N), techoY: new Float32Array(N).fill(Infinity), suelo: new Float32Array(N).fill(NaN) };
      var fuentes = [], uniones = [];
      o3.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
        (o.userData.esUnion ? uniones : fuentes).push(o);
      });
      if (!fuentes.length) fuentes = uniones;
      var yCab = PISO + 1.25 * K, ys0 = PISO - 1.2 * K, ys1 = PISO + 0.45 * K;
      var qi = 0, ti = 0, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), esViga = false;
      function trabajar(plazo) {
        var fin = performance.now() + (plazo && plazo.timeRemaining ? Math.min(10, Math.max(3, plazo.timeRemaining() - 1)) : 6);
        while (qi < fuentes.length) {
          var o = fuentes[qi], g = o.geometry, P = g.attributes.position, I = g.index, n = Math.floor((I ? I.count : P.count) / 3);
          if (ti === 0) esViga = /viga/.test(nombreDe(o));
          while (ti < n) {
            var a = I ? I.getX(ti * 3) : ti * 3, b = I ? I.getX(ti * 3 + 1) : ti * 3 + 1, cc = I ? I.getX(ti * 3 + 2) : ti * 3 + 2;
            A.fromBufferAttribute(P, a).applyMatrix4(o.matrixWorld);
            B.fromBufferAttribute(P, b).applyMatrix4(o.matrixWorld);
            C.fromBufferAttribute(P, cc).applyMatrix4(o.matrixWorld);
            rasterizar(m, A, B, C, esViga, yCab, ys0, ys1);
            ti++;
            if ((ti & 511) === 0 && performance.now() > fin) { luego(trabajar); return; }
          }
          qi++; ti = 0;
        }
        terminarMapa(m);
        mapa = m; mapaPend = false;
        if (alTerminar) alTerminar();
      }
      luego(trabajar);
    }
    function rasterizar(m, A, B, C, esViga, yCab, ys0, ys1) {
      var ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (l < 1e-10) return;
      var horiz = Math.abs(ny) / l;
      if (horiz < 0.3) return;                                            /* paredes: ni techo ni piso */
      var ymin = Math.min(A.y, B.y, C.y), ymax = Math.max(A.y, B.y, C.y);
      var esTecho = !esViga && ymin > yCab, esSuelo = horiz > 0.7 && ymax >= ys0 && ymax <= ys1;
      if (!esTecho && !esSuelo) return;
      var ix0 = Math.max(0, Math.floor((Math.min(A.x, B.x, C.x) - m.x0) / m.c)), ix1 = Math.min(m.W - 1, Math.floor((Math.max(A.x, B.x, C.x) - m.x0) / m.c));
      var iz0 = Math.max(0, Math.floor((Math.min(A.z, B.z, C.z) - m.z0) / m.c)), iz1 = Math.min(m.H - 1, Math.floor((Math.max(A.z, B.z, C.z) - m.z0) / m.c));
      if (ix0 > ix1 || iz0 > iz1) return;
      var d = (B.z - C.z) * (A.x - C.x) + (C.x - B.x) * (A.z - C.z), ym = (A.y + B.y + C.y) / 3;
      var marcar = function (i, y) {
        if (esTecho) { m.techo[i] = 1; if (y < m.techoY[i]) m.techoY[i] = y; }
        if (esSuelo && !(m.suelo[i] >= y)) m.suelo[i] = y;
      };
      /* la casilla del centro del triángulo siempre (las tejas son triángulos chiquitos) */
      var cx = Math.floor(((A.x + B.x + C.x) / 3 - m.x0) / m.c), cz = Math.floor(((A.z + B.z + C.z) / 3 - m.z0) / m.c);
      if (cx >= 0 && cz >= 0 && cx < m.W && cz < m.H) marcar(cz * m.W + cx, ym);
      if (Math.abs(d) < 1e-10 || (ix0 === ix1 && iz0 === iz1)) return;
      for (var iz = iz0; iz <= iz1; iz++) for (var ix = ix0; ix <= ix1; ix++) {
        var px = m.x0 + (ix + 0.5) * m.c, pz = m.z0 + (iz + 0.5) * m.c;
        var w1 = ((B.z - C.z) * (px - C.x) + (C.x - B.x) * (pz - C.z)) / d, w2 = ((C.z - A.z) * (px - C.x) + (A.x - C.x) * (pz - C.z)) / d, w3 = 1 - w1 - w2;
        if (w1 < -0.02 || w2 < -0.02 || w3 < -0.02) continue;
        marcar(iz * m.W + ix, A.y * w1 + B.y * w2 + C.y * w3);
      }
    }
    function terminarMapa(m) {
      var W = m.W, H = m.H, N = m.N, ab = new Uint8Array(N), i, x, z;
      for (i = 0; i < N; i++) ab[i] = m.techo[i] ? 0 : 1;
      /* huecos de una casilla en el techo (entre tejas): se cierran */
      for (i = 0; i < N; i++) {
        if (!ab[i]) continue;
        x = i % W; z = (i / W) | 0;
        var tapados = (x > 0 && !ab[i - 1] ? 1 : 0) + (x < W - 1 && !ab[i + 1] ? 1 : 0) + (z > 0 && !ab[i - W] ? 1 : 0) + (z < H - 1 && !ab[i + W] ? 1 : 0);
        if (tapados >= 3) ab[i] = 2;
      }
      for (i = 0; i < N; i++) if (ab[i] === 2) { ab[i] = 0; m.techo[i] = 1; }
      /* qué tan lejos de cielo abierto está cada casilla (para que la bruma "entre" por los arcos) */
      var dist = new Float32Array(N), cola = new Int32Array(N), a = 0, b = 0;
      for (i = 0; i < N; i++) { dist[i] = ab[i] ? 0 : Infinity; if (ab[i]) cola[b++] = i; }
      while (a < b) {
        var j = cola[a++], dn = dist[j] + m.c; x = j % W; z = (j / W) | 0;
        if (x > 0 && dist[j - 1] > dn) { dist[j - 1] = dn; cola[b++] = j - 1; }
        if (x < W - 1 && dist[j + 1] > dn) { dist[j + 1] = dn; cola[b++] = j + 1; }
        if (z > 0 && dist[j - W] > dn) { dist[j - W] = dn; cola[b++] = j - W; }
        if (z < H - 1 && dist[j + W] > dn) { dist[j + W] = dn; cola[b++] = j + W; }
      }
      m.abierto = ab; m.dist = dist;
      var alturas = [];
      for (i = 0; i < N; i++) if (m.techo[i] && isFinite(m.techoY[i])) alturas.push(m.techoY[i]);
      alturas.sort(function (p, q) { return p - q; });
      m.techoMax = alturas.length ? alturas[Math.floor(alturas.length * 0.85)] : PISO + 4 * K;   /* el techo "de casi todo" (un objeto muy alto no cuenta) */
      /* textura de una sola vez: R = cielo abierto, G = hasta dónde entra la bruma */
      var datos = new Uint8Array(N * 4), alcance = 3.5 * K;
      for (i = 0; i < N; i++) {
        datos[i * 4] = ab[i] ? 255 : 0;
        datos[i * 4 + 1] = Math.round(255 * Math.max(0, 1 - dist[i] / alcance));
        datos[i * 4 + 3] = 255;
      }
      var t = new THREE.DataTexture(datos, W, H, THREE.RGBAFormat);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false;
      t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      m.tex = t;
      m.uMin = new THREE.Vector2(m.x0, m.z0); m.uTam = new THREE.Vector2(W * m.c, H * m.c);
    }
    function celda(x, z) {
      if (!mapa) return -1;
      var ix = Math.floor((x - mapa.x0) / mapa.c), iz = Math.floor((z - mapa.z0) / mapa.c);
      return ix < 0 || iz < 0 || ix >= mapa.W || iz >= mapa.H ? -1 : iz * mapa.W + ix;
    }
    function abierto(x, z) { var i = celda(x, z); return i < 0 ? true : !!mapa.abierto[i]; }
    function sueloExt() { try { var e = Vida.exterior && Vida.exterior(); if (e && e.listo) return e.pisoY - 0.05; } catch (er) {} return PISO; }
    function sueloEn(x, z) {
      var i = celda(x, z);
      if (i < 0) return sueloExt();
      var y = mapa.suelo[i];
      return isNaN(y) ? (mapa.abierto[i] ? sueloExt() : PISO) : y;
    }
    function distAbierto(x, z) { var i = celda(x, z); return i < 0 ? 0 : mapa.dist[i]; }
    /* ¿la sala va holgada? (si el motor ya bajó la resolución, lo opcional se quita primero) */
    function holgada() { var r = escena && escena.systems && escena.systems.rendimiento; return !r || r.escala >= 0.8; }
    function techoEn(x, z) { var i = celda(x, z); return i >= 0 && isFinite(mapa.techoY[i]) ? mapa.techoY[i] : PISO + 3 * K; }
    /* las puertas y arcos por donde se pasa de cielo abierto a techado (de una casilla del plano) */
    var bordes = null;
    function bordesAbiertos() {
      if (bordes || !mapa || !rej()) return bordes || [];
      var L = [], W = mapa.W, H = mapa.H, c = mapa.c, R = rej(), D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var iz = 0; iz < H; iz++) for (var ix = 0; ix < W; ix++) {
        var i = iz * W + ix; if (mapa.abierto[i]) continue;
        var cx = mapa.x0 + (ix + 0.5) * c, cz = mapa.z0 + (iz + 0.5) * c;
        if (!libreEn(cx, cz)) continue;
        for (var k = 0; k < 4; k++) {
          var dx = D[k][0], dz = D[k][1], ux = ix - dx, uz = iz - dz;      /* la casilla de donde viene la luz o el ave */
          if (ux < 0 || uz < 0 || ux >= W || uz >= H || !mapa.abierto[uz * W + ux]) continue;
          var ex = cx - dx * c / 2, ez = cz - dz * c / 2;
          if (!libreEn(ex, ez) || !libreEn(cx - dx * c, cz - dz * c)) continue;   /* se puede pasar: es puerta o arco, no ventana */
          L.push({ i: i, x: ex, z: ez, dx: dx, dz: dz, cx: cx, cz: cz });
        }
      }
      bordes = L;
      return L;
    }
    /* ¿este punto está entre dos jambas (muro a los dos lados, cerca)? = estoy pasando por una puerta o un arco */
    function entreJambas(x, z, px, pz) {
      var lim = 1.8 * K;
      return hastaMuro(x, z, px, pz, lim) < lim && hastaMuro(x, z, -px, -pz, lim) < lim;
    }
    /* Las puertas y arcos reales del edificio: desde cada orilla del techo se camina hacia adentro;
       si se pasa entre dos jambas antes de toparse con un muro, ahí hay una puerta. Las orillas que
       solo dan a una pared (el alero de afuera) no cuentan. */
    var puertasCache = null;
    function puertas() {
      if (puertasCache) return puertasCache;
      var B = bordesAbiertos(), J = [], R = rej(); if (!R) return [];
      B.forEach(function (b) {
        for (var s = 0; s <= 3 * K; s += R.G) {
          var x = b.x + b.dx * s, z = b.z + b.dz * s;
          if (!libreEn(x, z)) return;
          if (entreJambas(x, z, -b.dz, b.dx)) { J.push({ x: x, z: z, dx: b.dx, dz: b.dz }); return; }
        }
      });
      var P = [];
      J.forEach(function (j) {
        var p = null;
        for (var k = 0; k < P.length; k++) if (P[k].dx === j.dx && P[k].dz === j.dz && Math.hypot(P[k].x - j.x, P[k].z - j.z) < 2 * K) { p = P[k]; break; }
        if (!p) { p = { dx: j.dx, dz: j.dz, sx: 0, sz: 0, n: 0, x: j.x, z: j.z }; P.push(p); }
        p.sx += j.x; p.sz += j.z; p.n++; p.x = p.sx / p.n; p.z = p.sz / p.n;
      });
      puertasCache = P.map(function (p) {
        var px = -p.dz, pz = p.dx, ancho = hastaMuro(p.x, p.z, px, pz, 3 * K) + hastaMuro(p.x, p.z, -px, -pz, 3 * K);
        return { x: p.x, z: p.z, ox: -p.dx, oz: -p.dz, ancho: ancho };
      });
      return puertasCache;
    }

    /* ==================================================================
       1. CLIMA REAL DEL VALLE (o el de la temporada)
       ================================================================== */
    var clima = { estado: 'despejado', nubes: 0.08, lluvia: 0, niebla: 0, tormenta: false, viento: 2, fuente: '' };
    var climaPuesto = false, avisoLluvia = false;
    function hecho(estado, nubes, lluvia, niebla, tormenta, viento) {
      return { estado: estado, nubes: nubes, lluvia: lluvia || 0, niebla: niebla || 0, tormenta: !!tormenta, viento: viento == null ? 2 : viento };
    }
    function climaFijo(q) {
      return q === 'tormenta' ? hecho('tormenta', 1, 0.9, 0.1, true, 7)
        : q === 'lluvia' ? hecho('lluvia', 0.9, 0.6, 0.05, false, 4)
        : q === 'llovizna' ? hecho('lluvia', 0.8, 0.25, 0.1, false, 3)
        : q === 'nublado' ? hecho('nublado', 0.85, 0, 0, false, 3)
        : q === 'parcial' ? hecho('parcial', 0.45, 0, 0, false, 3)
        : q === 'niebla' ? hecho('niebla', 0.7, 0, 0.8, false, 1)
        : hecho('despejado', 0.06, 0, 0, false, 2);
    }
    /* códigos del servicio meteorológico (WMO) → lo que se ve en la sala */
    function deCodigo(code, nubes, precip, viento) {
      var n = isFinite(nubes) ? Math.max(0, Math.min(1, nubes / 100)) : null, v = isFinite(viento) ? viento / 3.6 : 2;
      if (code >= 95) return hecho('tormenta', 1, 0.9, 0.1, true, Math.max(v, 6));
      if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
        var l = code === 65 || code === 67 || code === 82 ? 0.95 : code === 63 || code === 81 ? 0.65 : 0.4;
        if (isFinite(precip) && precip > 0) l = Math.max(l, Math.min(1, 0.3 + precip / 6));
        return hecho('lluvia', Math.max(0.8, n || 0), l, 0.05, false, v);
      }
      if (code >= 51 && code <= 57) return hecho('lluvia', Math.max(0.75, n || 0), 0.25, 0.15, false, v);
      if ((code >= 71 && code <= 77) || code === 85 || code === 86) return hecho('lluvia', 0.9, 0.3, 0.2, false, v);
      if (code === 45 || code === 48) return hecho('niebla', Math.max(0.6, n || 0), 0, 0.8, false, v);
      var nn = n != null ? n : code === 3 ? 0.9 : code === 2 ? 0.5 : code === 1 ? 0.25 : 0.05;
      return hecho(nn > 0.7 ? 'nublado' : nn > 0.3 ? 'parcial' : 'despejado', nn, 0, 0, false, v);
    }
    /* sin internet: el clima típico de la temporada (el mismo para todo el día, cambia de un día a otro) */
    function climaPorTemporada() {
      var d = new Date(), m = d.getMonth() + 1, h = d.getHours(), r = hash(Math.floor(d.getTime() / 86400000));
      if (m >= 6 && m <= 9) {
        if (h >= 15 && h <= 22 && r < 0.62) return r < 0.18 ? climaFijo('tormenta') : r < 0.45 ? climaFijo('lluvia') : climaFijo('llovizna');
        return r < 0.5 ? climaFijo('parcial') : climaFijo('nublado');
      }
      if ((m === 5 || m === 10) && h >= 16 && h <= 21 && r < 0.3) return climaFijo('llovizna');
      if ((m === 12 || m === 1 || m === 2) && h >= 5 && h < 9 && r < 0.4) return climaFijo('niebla');
      return r < 0.3 ? climaFijo('parcial') : climaFijo('despejado');
    }
    function pedirClima() {
      if (CONFIG.climaActivo === false) { ponerClima(climaFijo('despejado'), 'menu'); return; }
      var q = (window.location.search.match(/[?&]clima=([a-z]+)/) || [])[1];
      if (q) { ponerClima(climaFijo(q), 'link'); return; }
      if (!on('climaReal') || !window.fetch) { ponerClima(climaPorTemporada(), 'temporada'); return; }
      var g = null;
      try { g = JSON.parse(localStorage.getItem('focine-clima') || 'null'); } catch (e) {}
      if (g && g.c && Date.now() - g.t < 20 * 60000) { ponerClima(g.c, 'real'); return; }
      var respaldo = setTimeout(function () { if (!climaPuesto) ponerClima(climaPorTemporada(), 'temporada'); }, 2500);
      var ctl = window.AbortController ? new AbortController() : null, corte = setTimeout(function () { if (ctl) ctl.abort(); }, 7000);
      var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + (+CONFIG.climaLat || 19.69) + '&longitude=' + (+CONFIG.climaLon || -98.86) +
        '&current=weather_code,cloud_cover,precipitation,wind_speed_10m&timezone=America%2FMexico_City';
      fetch(url, { signal: ctl ? ctl.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          clearTimeout(corte); clearTimeout(respaldo);
          var cu = j && j.current;
          if (!cu) { if (!climaPuesto) ponerClima(climaPorTemporada(), 'temporada'); return; }
          var c = deCodigo(+cu.weather_code, +cu.cloud_cover, +cu.precipitation, +cu.wind_speed_10m);
          try { localStorage.setItem('focine-clima', JSON.stringify({ t: Date.now(), c: c })); } catch (e) {}
          ponerClima(c, 'real');
        })
        .catch(function () { clearTimeout(corte); clearTimeout(respaldo); if (!climaPuesto) ponerClima(climaPorTemporada(), 'temporada'); });
    }
    function ponerClima(c, fuente) {
      var antes = clima.estado;
      clima = { estado: c.estado, nubes: +c.nubes || 0, lluvia: +c.lluvia || 0, niebla: +c.niebla || 0, tormenta: !!c.tormenta, viento: +c.viento || 2, fuente: fuente };
      climaPuesto = true;
      try { Vida.clima({ nubes: clima.nubes, lluvia: clima.lluvia, niebla: clima.niebla }); } catch (e) {}
      if (lluvia) sembrarLluvia(true);
      solT = 0;                                                          /* las manchas de sol se recalculan */
      if (DEPURAR) console.info('[Sala 3D] Clima (' + fuente + '): ' + clima.estado + ' · nubes ' + Math.round(clima.nubes * 100) + '% · lluvia ' + Math.round(clima.lluvia * 100) + '%');
      /* aviso corto, una vez por visita, cuando de verdad llueve en el valle */
      if (fuente === 'real' && clima.lluvia > 0.2 && antes !== clima.estado && !avisoLluvia && typeof mostrarAviso === 'function') {
        avisoLluvia = true;
        setTimeout(function () {
          if (Museo.enPortada) return;
          mostrarAviso(clima.tormenta ? 'Ahora mismo hay tormenta en el Valle de Teotihuacán, y la sala lo siente: escucha la lluvia en el techo.'
            : 'Ahora mismo llueve en el Valle de Teotihuacán; por eso también llueve en la sala.', 6500, { titulo: 'El clima del valle', icono: 'info', etiqueta: 'Clima real' });
        }, 6000);
      }
    }

    /* ---------- la lluvia que se ve (solo donde hay cielo abierto: patios, afuera, al pie de los arcos) ---------- */
    var lluvia = null;
    function crearLluvia() {
      var n = Gama.nivel() === 'alta' ? 1400 : Gama.nivel() === 'media' ? 750 : 320;
      var g = new THREE.BufferGeometry(), P = new Float32Array(n * 6), A = new Float32Array(n * 4);
      for (var i = 0; i < n; i++) {
        var f = Math.random();
        A[i * 4] = f; A[i * 4 + 1] = 0; A[i * 4 + 2] = f; A[i * 4 + 3] = 1;
        P[i * 6 + 1] = P[i * 6 + 4] = -1e4;
      }
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('aGota', new THREE.BufferAttribute(A, 2));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1e6);
      var mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false,
        uniforms: { uT: { value: 0 }, uAlto: { value: 9 * K }, uVel: { value: 8.5 * K }, uLargo: { value: 0.32 * K }, uViento: { value: new THREE.Vector2() }, uColor: { value: new THREE.Color() }, uOpac: { value: 0.4 } },
        vertexShader: [
          'attribute vec2 aGota;',
          'uniform float uT, uAlto, uVel, uLargo;',
          'uniform vec2 uViento;',
          'varying float vA;',
          'void main() {',
          '  float caida = fract(aGota.x + uT * uVel / uAlto);',
          '  float h = (1.0 - caida) * uAlto + aGota.y * uLargo;',
          '  vec3 p = position;',
          '  p.y += h;',
          '  p.xz += uViento * h * 0.06;',
          '  vA = mix(0.9, 0.0, aGota.y) * smoothstep(0.0, 0.12, caida) * (1.0 - smoothstep(0.9, 1.0, caida));',
          '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
          '}'].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor;', 'uniform float uOpac;', 'varying float vA;',
          'void main() { gl_FragColor = vec4(uColor, vA * uOpac); }'].join('\n')
      });
      var l = sinRaycast(new THREE.LineSegments(g, mat));
      l.frustumCulled = false; l.renderOrder = 4; l.visible = false;
      raiz.add(l);
      lluvia = { malla: l, n: n, ux: 1e9, uz: 1e9, sembradas: false };
    }
    /* cada gota cae en una columna de cielo abierto cerca de ti; las que quedan lejos se mudan */
    function sembrarLluvia(todas) {
      var p = pos(); if (!lluvia || !p) return;
      var R = 16 * K, P = lluvia.malla.geometry.attributes.position.array, cambio = false;
      for (var i = 0; i < lluvia.n; i++) {
        var o = i * 6, x = P[o], z = P[o + 2];
        if (!todas && P[o + 1] > -1e3 && Math.hypot(x - p.x, z - p.z) < R) continue;
        var ok = false;
        for (var k = 0; k < 4 && !ok; k++) {
          var a = Math.random() * 6.2832, r = Math.sqrt(Math.random()) * R;
          x = p.x + Math.cos(a) * r; z = p.z + Math.sin(a) * r; ok = abierto(x, z);
        }
        var y = ok ? sueloEn(x, z) : -1e4;
        P[o] = P[o + 3] = x; P[o + 1] = P[o + 4] = y; P[o + 2] = P[o + 5] = z;
        cambio = true;
      }
      if (cambio) lluvia.malla.geometry.attributes.position.needsUpdate = true;
      lluvia.ux = p.x; lluvia.uz = p.z; lluvia.sembradas = true;
    }
    function revisarLluvia() {
      if (!lluvia) return;
      var ver = clima.lluvia > 0.05 && anim() > 0 && !sinAdornos() && on('lluviaVisible') && !!mapa;
      lluvia.malla.visible = ver;
      if (!ver) return;
      var p = pos();
      if (!lluvia.sembradas) sembrarLluvia(true);
      else if (p && Math.hypot(p.x - lluvia.ux, p.z - lluvia.uz) > 2.5 * K) sembrarLluvia(false);
      var u = lluvia.malla.material.uniforms, f = fase(), dig = digital();
      u.uColor.value.set(dig ? '#7ff3e6' : f === 'noche' ? '#7d89a8' : f === 'atardecer' ? '#d9c2b6' : '#c9d5e2');
      u.uOpac.value = (dig ? 0.42 : 0.3) + 0.3 * clima.lluvia;
      var dir = (seg() * 0.01) % 6.2832;
      u.uViento.value.set(Math.cos(dir) * clima.viento * 0.12, Math.sin(dir) * clima.viento * 0.12);
      var activas = Math.round(lluvia.n * Math.max(0.3, Math.min(1, clima.lluvia)) * (anim() === 1 ? 0.5 : 1));
      lluvia.malla.geometry.setDrawRange(0, activas * 2);
    }

    /* ---------- cómo suena: en el techo de teja (amortiguada) o al aire libre, con goteras y truenos ---------- */
    var sonLluvia = null, blancoBuf = null;
    function ruidoBlanco(ctx) {
      if (window.FocineAudio && FocineAudio.ruido && ctx === FocineAudio.contexto()) return FocineAudio.ruido('blanco');   /* pool compartido */
      if (blancoBuf && blancoBuf.sampleRate === ctx.sampleRate) return blancoBuf;
      var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
      for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      return (blancoBuf = b);
    }
    function panDe(x, z) {
      var cam = camara(); if (!cam) return 0;
      cam.getWorldPosition(V3); cam.getWorldDirection(V4);
      var dx = x - V3.x, dz = z - V3.z, l = Math.hypot(dx, dz) || 1;
      /* a la derecha de la vista: (−dirZ, dirX) */
      return Math.max(-1, Math.min(1, (dx * -V4.z + dz * V4.x) / l));
    }
    /* salida de un sonido: del lado de donde viene, por el bus suave y con un poco del eco del cuarto */
    /* volumen de todos los sonidos del entorno: bajito, para que se sientan parte del lugar */
    /* tipo: 'reloj', 'vigas', 'puertas', 'gato', 'golondrinas', 'lluvia' o 'truenos' → CONFIG.volumenReloj, etc. */
    var VOL_DE = { reloj: 'volumenReloj', vigas: 'volumenVigas', puertas: 'volumenPuertas', gato: 'volumenGato', golondrinas: 'volumenGolondrinas', lluvia: 'volumenLluvia', truenos: 'volumenTruenos' };
    function numVol(v) { return v == null ? 1 : Math.max(0, +v || 0); }
    function turnoDe(g, d, p) { return !Sonido.turno || Sonido.turno(g, d, p); }   /* espera su turno en la mezcla */
    function volEntorno(tipo) { return 0.8 * numVol(CONFIG.volumenEntorno) * (tipo && VOL_DE[tipo] ? numVol(CONFIG[VOL_DE[tipo]]) : 1); }
    /* SIN SATURAR EL AUDIO: antes cada sonido suelto (crujido, puerta, pájaro, gota…) armaba una cadena nueva que
       nunca se soltaba; en una visita larga se juntaban miles y el sonido se entrecortaba o se iba. Ahora las cadenas
       se reusan: los sonidos del mismo tipo, del mismo lado y a la misma distancia comparten una sola */
    var cadenas = {}, nCadenas = 0;
    function salida(n, pan, eco, lejos, tipo) {
      if (GRABANDO && n.ctx === GRABANDO.ctx) return GRABANDO.entrada(pan, eco, lejos, tipo);   /* se está grabando: todo a la grabación */
      var destC = n.suave || n.destino;
      var clave = (tipo || '') + '|' + Math.round((pan || 0) * 5) + '|' + (eco == null ? 'd' : Math.round(eco * 10)) + '|' + Math.round(Math.min(1, lejos || 0) * 10);
      var mapa = destC && (destC.__cadenas || (destC.__cadenas = {}));
      if (mapa && mapa[clave] && mapa[clave].ctx === n.ctx) {
        var ng = mapa[clave].nivel.gain, nv = volEntorno(tipo);
        if (Math.abs(ng.value - nv) > 0.001) ng.setTargetAtTime(nv, n.ctx.currentTime, 0.05);   /* si cambió el volumen: con fundido, sin salto */
        return mapa[clave].g;
      }
      var hecha = salidaNueva(n, Math.round((pan || 0) * 5) / 5, eco, Math.round(Math.min(1, lejos || 0) * 10) / 10, tipo);
      if (mapa) mapa[clave] = hecha;
      return hecha.g;
    }
    function salidaNueva(n, pan, eco, lejos, tipo) {
      var ctx = n.ctx, g = ctx.createGain(), nivel = ctx.createGain(), dest = n.suave || n.destino, nodo = nivel;
      nivel.gain.value = volEntorno(tipo); g.connect(nivel);
      /* el aire se come los agudos con la distancia (lejos: 0 = aquí, 1 = muy lejos) */
      if (lejos > 0.05) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.4; f.frequency.value = 12000 * Math.pow(0.15, Math.min(1, lejos)); nivel.connect(f); nodo = f; }
      if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, (pan || 0) * 0.8)); nodo.connect(p); p.connect(dest); }
      else nodo.connect(dest);
      if (n.eco && eco !== 0) { var w = ctx.createGain(); w.gain.value = (eco == null ? 0.25 : eco) * (1 + 1.2 * (lejos || 0)); nivel.connect(w); w.connect(n.eco); }
      nCadenas++;
      return { g: g, nivel: nivel, ctx: ctx };
    }
    /* salida desde un punto del cuarto: del lado correcto, con su distancia */
    function desde(n, x, z, eco, alcance, tipo) {
      if (GRABANDO && n.ctx === GRABANDO.ctx) { if (!GRABANDO.params) GRABANDO.params = { desde: true, eco: eco, alcance: alcance, tipo: tipo }; return GRABANDO.entrada(0, eco, 0, tipo); }
      var p = pos(), d = p ? Math.hypot(x - p.x, z - p.z) : 0;
      return salida(n, panDe(x, z), eco, Math.min(1, d / ((alcance || 14) * K)), tipo);
    }
    /* impulso corto de ruido blanco filtrado (gotas, clics, chispas) */
    function clic(n, t, dest, vol, frec, Q, dur, sinCupo) {
      /* sinCupo: la lluvia es ambiente, no ocupa los lugares del canal de efectos (si no, con lluvia fuerte
         los pasos, puertas y objetos ya no tenían lugar y "se dejaban de oír") */
      if (!sinCupo && window.FocineAudio && n.ctx === FocineAudio.contexto() && !FocineAudio.cupo('sfx', dur)) return;
      var ctx = n.ctx, s = ctx.createBufferSource(); s.buffer = ruidoBlanco(ctx);
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = frec; bp.Q.value = Q;
      var e = ctx.createGain(); e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + (LLUVIA_MOVIL ? Math.min(0.004, dur * 0.4) : 0.0015)); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);   /* teléfono: entra en 4 ms, la bocina ya no «chasquea» */
      s.connect(bp); bp.connect(e); e.connect(dest); s.start(t, Math.random() * 1.5, dur + 0.02);
      s.onended = function () { try { s.disconnect(); bp.disconnect(); e.disconnect(); } catch (x) {} };   /* se suelta al terminar */
    }
    /* fricción real (madera que cruje, bisagra): muchos micro-golpes seguidos que hacen sonar el cuerpo */
    function friccion(n, t, dest, dur, tasa0, tasa1, vol, cuerpos) {
      if (window.FocineAudio && n.ctx === FocineAudio.contexto() && !FocineAudio.cupo('sfx', dur)) return;
      var ctx = n.ctx, ent = ctx.createGain();
      cuerpos.forEach(function (c) { var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = c[0] * (0.95 + Math.random() * 0.1); bp.Q.value = c[1]; var gg = ctx.createGain(); gg.gain.value = c[2]; ent.connect(bp); bp.connect(gg); gg.connect(dest); });
      /* los micro-golpes, escritos en UNA grabación corta (una sola pieza de sonido, no 440) */
      var tt = t, k = 0, sr = ctx.sampleRate, N = Math.ceil((dur + 0.02) * sr), buf = ctx.createBuffer(1, N, sr), dd = buf.getChannelData(0), L4 = Math.max(1, Math.round(0.004 * sr));
      while (tt < t + dur && k < 220) {
        var x = (tt - t) / dur, tasa = tasa0 + (tasa1 - tasa0) * x, a = Math.sin(Math.PI * Math.min(1, x * 1.1)) * (0.5 + Math.random() * 0.5), i0 = Math.round((tt - t) * sr), amp = vol * a;
        for (var j = 0; j < L4 && i0 + j < N; j++) dd[i0 + j] += (Math.random() * 2 - 1) * amp * Math.sin(Math.PI * j / L4);   /* cada micro-golpe entra y sale redondo: sin chasquido */
        tt += (1 / tasa) * (0.7 + Math.random() * 0.65); k++;
      }
      var s = ctx.createBufferSource(); s.buffer = buf; s.connect(ent); s.start(t);
      s.onended = function () { try { s.disconnect(); ent.disconnect(); } catch (e) {} };
    }
    /* LLUVIA SIN TRABAR NADA (sobre todo en teléfonos):
       antes cada gota se creaba al momento (fuentes, filtros y osciladores nuevos cada 170 ms) y, cuando el
       teléfono se ocupaba con el 3D, esas gotas llegaban a destiempo y trababan la música y los demás sonidos.
       Ahora la lluvia se «graba» UNA vez (siseo, cuerpo grave, gotas y gotas gordas) en dos pistas que se
       repiten sin costura: el motor de sonido solo reproduce dos grabaciones, como cualquier ambiente. */
    var LLUVIA_GRAB = null, grabandoLluvia = false;
    function grabarLluvia(ctx) {
      if (LLUVIA_GRAB && LLUVIA_GRAB.ctx === ctx) return LLUVIA_GRAB;
      var sr = ctx.sampleRate;
      function pista(seg, llenar) {
        var F = Math.round(0.25 * sr), N = Math.round(seg * sr), M = N + F;
        var L = new Float32Array(M), R = new Float32Array(M);
        llenar(L, R, M, sr);
        /* costura: el final se funde sobre el principio */
        for (var k = 0; k < F; k++) { var a = k / F; L[k] = L[k] * a + L[N + k] * (1 - a); R[k] = R[k] * a + R[N + k] * (1 - a); }
        var b = ctx.createBuffer(2, N, sr); b.getChannelData(0).set(L.subarray(0, N)); b.getChannelData(1).set(R.subarray(0, N));
        return b;
      }
      /* 1) siseo + cuerpo grave (el agua sobre la teja), un poco distinto en cada oído */
      var fondo = pista(7.3, function (L, R, M, sr) {
        var hpL = 0, hpR = 0, lpL = 0, lpR = 0, xL = 0, xR = 0, br = 0, cuerpo = 0;
        var aHP = Math.exp(-2 * Math.PI * 260 / sr), aLP = 1 - Math.exp(-2 * Math.PI * 2600 / sr), aC = 1 - Math.exp(-2 * Math.PI * 300 / sr);
        for (var i = 0; i < M; i++) {
          var wL = Math.random() * 2 - 1, wR = Math.random() * 2 - 1;
          hpL = aHP * (hpL + wL - xL); xL = wL; hpR = aHP * (hpR + wR - xR); xR = wR;           /* quita lo grave */
          lpL += aLP * (hpL - lpL); lpR += aLP * (hpR - lpR);                                  /* sin agudos que cansen */
          br = (br + 0.02 * (Math.random() * 2 - 1)) / 1.02; cuerpo += aC * (br * 3.2 - cuerpo);  /* ruido café, grave */
          L[i] = lpL * 0.32 + cuerpo * 0.45; R[i] = lpR * 0.32 + cuerpo * 0.45;
        }
      });
      /* 2) gotas sobre la teja y, de vez en cuando, una gota gorda que cae a un charco */
      var gotas = pista(5.1, function (L, R, M, sr) {
        var n = Math.round(M / sr * 14);
        for (var g = 0; g < n; g++) {
          var i0 = Math.floor(Math.random() * (M - sr * 0.08)), dur = Math.round((0.012 + Math.random() * 0.02) * sr), vol = 0.18 + Math.random() * 0.32;
          var f = 1800 + Math.random() * 4500, w = 2 * Math.PI * f / sr, r = Math.exp(-1 / (dur * 0.35)), y1 = 0, y2 = 0, c = 2 * r * Math.cos(w);
          var pan = Math.random(), gl = Math.sqrt(1 - pan), gr = Math.sqrt(pan);
          for (var k = 0; k < dur; k++) {                                                       /* golpecito: ruido que hace sonar un resonador */
            var ex = k < sr * 0.002 ? (Math.random() * 2 - 1) * Math.sin(Math.PI * k / (sr * 0.002)) : 0, y = ex + c * y1 - r * r * y2; y2 = y1; y1 = y;
            var v = y * vol * 0.06 * Math.exp(-k / (dur * 0.4)); L[i0 + k] += v * gl; R[i0 + k] += v * gr;
          }
        }
        var gordas = Math.max(1, Math.round(M / sr * 0.25));
        for (var q = 0; q < gordas; q++) {
          var j0 = Math.floor(Math.random() * (M - sr * 0.1)), f0 = 900 + Math.random() * 700, ph = 0, d = Math.round(0.06 * sr), p2 = Math.random() < 0.5 ? 0.3 : 0.7;
          for (var m = 0; m < d; m++) {
            var tt = m / sr, fr = f0 * Math.pow(2.2, Math.min(1, tt / 0.02)); ph += 2 * Math.PI * fr / sr;
            var env = Math.min(1, tt / 0.003) * Math.exp(-tt / 0.018), vv = Math.sin(ph) * env * 0.09;
            L[j0 + m] += vv * Math.sqrt(1 - p2); R[j0 + m] += vv * Math.sqrt(p2);
          }
        }
      });
      LLUVIA_GRAB = { ctx: ctx, fondo: fondo, gotas: gotas };
      return LLUVIA_GRAB;
    }
    /* EN TELÉFONOS la lluvia se mezcla para que no sature: la bocina del celular no da graves (solo gastaban
       volumen y la hacían tronar) y el ruido de la lluvia ocupa justo las frecuencias de la música y las voces.
       Por eso ahí: sin graves (corte a 200 Hz), un hueco suave en 2.2 kHz para que lo demás se oiga claro,
       y más bajita. Son dos filtros nativos: no cuestan nada al procesador. */
    var LLUVIA_MOVIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    function crearSonLluvia(n) {
      var ctx = n.ctx, o = { ctx: ctx, cant: 0, fuentes: [] }, dest = n.suave || n.destino, grab = grabarLluvia(ctx);
      o.lp = ctx.createBiquadFilter(); o.lp.type = 'lowpass'; o.lp.frequency.value = 1200; o.lp.Q.value = 0.4;   /* bajo techo, apagada */
      o.g = ctx.createGain(); o.g.gain.value = 0.0001;
      o.lp.connect(o.g);   /* teléfono: sin filtros extra (la salida ya corta los graves); menos trabajo = sin tronidos */
      o.g.connect(dest);
      var s1 = ctx.createBufferSource(); s1.buffer = grab.fondo; s1.loop = true;
      var s2 = ctx.createBufferSource(); s2.buffer = grab.gotas; s2.loop = true;
      o.gGotas = ctx.createGain(); o.gGotas.gain.value = 0.6;
      s1.connect(o.lp); s2.connect(o.gGotas); o.gGotas.connect(o.lp);
      s1.start(ctx.currentTime, Math.random() * 5); s2.start(ctx.currentTime, Math.random() * 4);
      if (n.eco) { var w = ctx.createGain(); w.gain.value = 0.18; o.g.connect(w); w.connect(n.eco); o.eco = w; }
      o.fuentes.push(s1, s2);
      o.reloj = null;
      return o;
    }
    function apagarSonLluvia() {
      if (!sonLluvia) return;
      var o = sonLluvia; sonLluvia = null;
      if (o.reloj) clearInterval(o.reloj);
      try { o.g.gain.setTargetAtTime(0.0001, o.ctx.currentTime, 0.6); } catch (e) {}
      setTimeout(function () {
        o.fuentes.forEach(function (f) { try { f.stop(); f.disconnect(); } catch (e) {} }); try { o.g.disconnect(); if (o.eco) o.eco.disconnect(); o.lp.disconnect(); } catch (e) {}
        /* las salidas de las gotas son compartidas (se reusan): no se desconectan */
      }, 3000);
    }
    function revisarSonLluvia() {
      var n = Sonido.nucleo && Sonido.nucleo();
      /* con margen: si la lluvia ronda el límite, no se prende y apaga a cada rato (cada arranque era un tronido) */
      if (!n || clima.lluvia < (sonLluvia ? 0.03 : 0.07) || !on('lluviaSonido')) { apagarSonLluvia(); return; }
      if (sonLluvia && sonLluvia.ctx !== n.ctx) apagarSonLluvia();
      if (!sonLluvia) {
        /* la grabación se prepara cuando el teléfono está desocupado (una sola vez); la lluvia empieza en la siguiente revisión */
        if (!LLUVIA_GRAB || LLUVIA_GRAB.ctx !== n.ctx) {
          if (!grabandoLluvia) {
            grabandoLluvia = true;
            var hacer = function () { try { grabarLluvia(n.ctx); } catch (e) {} grabandoLluvia = false; };
            if (window.requestIdleCallback) requestIdleCallback(hacer, { timeout: 2500 }); else setTimeout(hacer, 60);
          }
          return;
        }
        sonLluvia = crearSonLluvia(n);
      }
      var p = pos(), techo = p && mapa ? !abierto(p.x, p.z) : true, t = n.ctx.currentTime;
      sonLluvia.cant = clima.lluvia;
      sonLluvia.g.gain.setTargetAtTime((0.008 + 0.019 * clima.lluvia) * volEntorno('lluvia') / 0.8 * (LLUVIA_MOVIL ? 0.6 : 1), t, 1.5);   /* más bajito: arrulla, no tapa (en el teléfono, aún más) */
      sonLluvia.lp.frequency.setTargetAtTime(techo ? 1200 : 3400, t, 0.8);
      if (sonLluvia.gGotas) sonLluvia.gGotas.gain.setTargetAtTime((0.25 + 0.75 * Math.min(1, clima.lluvia)) * (LLUVIA_MOVIL ? 0.6 : 1), t, 1.5);   /* más lluvia, más gotas (los golpecitos son picos: en el teléfono, más suaves) */
    }
    function trueno(lejos) {
      try { document.dispatchEvent(new CustomEvent('mm-trueno', { detail: { lejos: !!lejos } })); } catch (e) {}   /* la gente se sobresalta */
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n) return;
      /* (antes el trueno apartaba 4–5 s a todos los demás sonidos; ahora suena encima y nadie se calla) */
      var ctx = n.ctx, t = ctx.currentTime + 0.02, pan = Math.random() * 1.2 - 0.6, g = salida(n, pan, 0.7, lejos ? 0.6 : 0.25, 'truenos'), vol = lejos ? 0.1 : 0.19;   /* eran lo más fuerte de todo */
      if (LLUVIA_MOVIL) vol *= 0.55;                                    /* en el teléfono el retumbo grave solo saturaba la bocina */
      /* cerca: el chasquido inicial, seco */
      if (!lejos) clic(n, t, g, vol * 0.5, 900, 0.5, 0.25);
      /* el retumbo: varias oleadas graves, cada una más lenta y más baja (el eco de los cerros) */
      var olas = LLUVIA_MOVIL ? 2 : 3 + Math.floor(Math.random() * 3), tt = t + (lejos ? 0.1 : 0.05), subeF = LLUVIA_MOVIL ? 1.8 : 1;   /* teléfono: 2 oleadas y un poco más arriba (lo muy grave la bocina no lo da) */
      for (var i = 0; i < olas; i++) {
        var s = ctx.createBufferSource(); s.buffer = n.ruido;
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime((lejos ? 160 : 280) * subeF / (1 + i * 0.3), tt); lp.frequency.exponentialRampToValueAtTime(60 * subeF, tt + 2.5);
        var e = ctx.createGain(), v = vol * Math.pow(0.7, i) * (0.7 + Math.random() * 0.4), sube = 0.15 + Math.random() * 0.35, dura = 1.2 + i * 0.6 + Math.random();
        e.gain.setValueAtTime(0.0001, tt); e.gain.exponentialRampToValueAtTime(v, tt + sube); e.gain.setTargetAtTime(0.0001, tt + sube, dura / 3);
        s.connect(lp); lp.connect(e); e.connect(g); s.start(tt, Math.random()); s.stop(tt + dura + 1.5);
        tt += 0.4 + Math.random() * 0.9;
      }
    }

    /* ---------- relámpagos: la luz general de la sala parpadea un instante (no más de dos destellos) ---------- */
    var proxRayo = 0, luzRayo = null, destello = false;
    function buscarLuzRayo() {
      if (luzRayo) return luzRayo;
      var mejor = null;
      escena.object3D.traverse(function (o) { if (!mejor && o.isLight && (o.isAmbientLight || o.isHemisphereLight)) mejor = o; });
      if (!mejor) escena.object3D.traverse(function (o) { if (!mejor && o.isLight && o.isDirectionalLight) mejor = o; });
      return (luzRayo = mejor);
    }
    function relampago() {
      var l = buscarLuzRayo(); if (!l) return;
      var base = l.intensity, subir = Math.max(0.6, base * 1.4) * (digital() ? 0.8 : 1);
      destello = true;
      [[0, 1], [70, 0], [150, 0.65], [250, 0]].forEach(function (q) {
        setTimeout(function () { l.intensity = base + subir * q[1]; actividad(160); if (q[0] === 250) { l.intensity = base; destello = false; } }, q[0]);
      });
    }
    function revisarTormenta() {
      if (!clima.tormenta) return;
      var ahora = performance.now();
      if (ahora < proxRayo) return;
      proxRayo = ahora + (10 + Math.random() * 24) * 1000;
      var verLuz = anim() === 2 && !html.classList.contains('a11y-contraste-alto') && on('relampagos') && !Museo.abierto;
      if (verLuz) relampago();
      var lejos = Math.random() < 0.5;
      setTimeout(function () { trueno(lejos); }, (verLuz ? 500 : 0) + (lejos ? 1500 + Math.random() * 2500 : 300 + Math.random() * 800));
    }

    /* ==================================================================
       2. ESTRELLAS FUGACES (la luna con su fase la pinta Vida en el cielo)
       ================================================================== */
    var fugaz = null, proxFugaz = 0;
    function crearFugaz() {
      var cv = document.createElement('canvas'); cv.width = 128; cv.height = 16;
      var c = cv.getContext('2d'), g = c.createLinearGradient(0, 0, 128, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.8, 'rgba(255,246,226,0.7)'); g.addColorStop(1, 'rgba(255,255,255,1)');
      var g2 = c.createLinearGradient(0, 0, 0, 16); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(0.5, 'rgba(0,0,0,1)'); g2.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 16);
      c.globalCompositeOperation = 'destination-in'; c.fillStyle = g2; c.fillRect(0, 0, 128, 16);
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
      geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
      geo.setIndex([0, 1, 2, 0, 2, 3]);
      var mat = new THREE.MeshBasicMaterial({ map: texturaCanvas(cv), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false, side: THREE.DoubleSide });
      var m = sinRaycast(new THREE.Mesh(geo, mat));
      m.frustumCulled = false; m.visible = false; m.renderOrder = -1;
      raiz.add(m);
      fugaz = { malla: m, t: -1, p0: new THREE.Vector3(), v: new THREE.Vector3(), dur: 0.9, D: 380 };
    }
    function revisarFugaz() {
      var ok = on('estrellasFugaces') && fase() === 'noche' && clima.nubes < 0.45 && clima.lluvia < 0.05 && anim() === 2 && !sinAdornos();
      if (!ok || (fugaz && fugaz.t >= 0)) return;
      var ahora = performance.now();
      if (!proxFugaz) { proxFugaz = ahora + (12 + Math.random() * 25) * 1000; return; }
      if (ahora < proxFugaz) return;
      proxFugaz = ahora + (25 + Math.random() * 50) * 1000;
      if (!fugaz) crearFugaz();
      var cam = camara(); if (!cam) return;
      cam.getWorldPosition(V1); cam.getWorldDirection(V2);
      /* por donde estás mirando, más o menos (si no, nadie la vería) */
      var az = Math.atan2(V2.x, V2.z) + (Math.random() - 0.5) * 1.4, el = (24 + Math.random() * 28) * Math.PI / 180, D = fugaz.D;
      var dir = V3.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
      fugaz.p0.copy(V1).addScaledVector(dir, D);
      var lado = V4.crossVectors(ARRIBA, dir).normalize().multiplyScalar(Math.random() < 0.5 ? 1 : -1);
      fugaz.v.copy(lado).multiplyScalar(0.9).add(V2.set(0, -0.45, 0)).normalize().multiplyScalar(D * 0.38);
      fugaz.t = 0; fugaz.dur = 0.7 + Math.random() * 0.5; fugaz.malla.visible = true;
    }
    function pasoFugaz(dt) {
      if (!fugaz || fugaz.t < 0) return false;
      fugaz.t += dt / 1000;
      var u = fugaz.t / fugaz.dur, cam = camara();
      if (u >= 1 || !cam) { fugaz.t = -1; fugaz.malla.visible = false; return false; }
      var cabeza = V1.copy(fugaz.p0).addScaledVector(fugaz.v, fugaz.t), dirV = V2.copy(fugaz.v).normalize();
      var largo = fugaz.D * 0.13 * Math.sin(Math.PI * Math.min(1, u * 1.2)), cola = V3.copy(cabeza).addScaledVector(dirV, -largo);
      cam.getWorldPosition(V4);
      var hacia = V4.sub(cabeza).normalize(), lado = hacia.cross(dirV).normalize().multiplyScalar(fugaz.D * 0.0022);
      var P = fugaz.malla.geometry.attributes.position;
      P.setXYZ(0, cola.x - lado.x, cola.y - lado.y, cola.z - lado.z);
      P.setXYZ(1, cabeza.x - lado.x, cabeza.y - lado.y, cabeza.z - lado.z);
      P.setXYZ(2, cabeza.x + lado.x, cabeza.y + lado.y, cabeza.z + lado.z);
      P.setXYZ(3, cola.x + lado.x, cola.y + lado.y, cola.z + lado.z);
      P.needsUpdate = true;
      fugaz.malla.material.opacity = Math.sin(Math.PI * u);
      fugaz.malla.material.color.set(digital() ? '#9ef5ff' : '#fff6e6');
      return true;
    }

    /* ==================================================================
       RUIDO SUAVE (una textura de 128 px que se repite): nubes y bruma.
       La misma tabla se lee aquí para que las manchas de sol se apaguen cuando pasa una nube.
       ================================================================== */
    var ruido = null;
    function crearRuido() {
      if (ruido) return ruido;
      var N = 128, d = new Float32Array(N * N), sem = 9, rnd = function () { sem = (sem * 16807) % 2147483647; return (sem - 1) / 2147483646; };
      [[8, 0.55], [16, 0.28], [32, 0.17]].forEach(function (o) {
        var g = o[0], amp = o[1], tabla = new Float32Array(g * g), x, y;
        for (x = 0; x < g * g; x++) tabla[x] = rnd();
        for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
          var fx = x / N * g, fy = y / N * g, x0 = fx | 0, y0 = fy | 0, tx = fx - x0, ty = fy - y0;
          tx = tx * tx * (3 - 2 * tx); ty = ty * ty * (3 - 2 * ty);
          var a = tabla[(y0 % g) * g + x0 % g], b = tabla[(y0 % g) * g + (x0 + 1) % g], c = tabla[((y0 + 1) % g) * g + x0 % g], e = tabla[((y0 + 1) % g) * g + (x0 + 1) % g];
          d[y * N + x] += amp * (a + (b - a) * tx + (c - a) * ty + (a - b - c + e) * tx * ty);
        }
      });
      var cv = document.createElement('canvas'); cv.width = cv.height = N;
      var c2 = cv.getContext('2d'), img = c2.createImageData(N, N);
      for (var i = 0; i < N * N; i++) { var v = Math.round(Math.max(0, Math.min(1, d[i])) * 255); img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v; img.data[i * 4 + 3] = 255; }
      c2.putImageData(img, 0, 0);
      var t = new THREE.CanvasTexture(cv);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter;
      ruido = { tex: t, d: d, N: N };
      return ruido;
    }
    function ruidoEn(u, v) {
      var N = ruido.N, x = (u - Math.floor(u)) * N, y = (v - Math.floor(v)) * N, x0 = Math.floor(x) % N, y0 = Math.floor(y) % N, x1 = (x0 + 1) % N, y1 = (y0 + 1) % N, tx = x - Math.floor(x), ty = y - Math.floor(y), d = ruido.d;
      return (d[y0 * N + x0] * (1 - tx) + d[y0 * N + x1] * tx) * (1 - ty) + (d[y1 * N + x0] * (1 - tx) + d[y1 * N + x1] * tx) * ty;
    }

    /* ==================================================================
       4b. SOMBRAS DE NUBES: pasan despacio por el patio y el campo (bajo techo no)
       ================================================================== */
    var nubes = null;
    var GLSL_MASCARA = [
      'uniform sampler2D uMask;', 'uniform vec2 uMin, uTam;',
      'vec4 mascara(vec2 w) { vec2 m = (w - uMin) / uTam; if (m.x < 0.0 || m.y < 0.0 || m.x > 1.0 || m.y > 1.0) return vec4(1.0); return texture2D(uMask, m); }'].join('\n');
    function escNubes() { return 1 / (46 * K); }
    function vientoNubes(t) { return [t * 0.0035, t * 0.0021]; }
    function crearNubes() {
      if (!mapa) return;
      var e = null; try { e = Vida.exterior && Vida.exterior(); } catch (er) {}
      var cx = e && e.listo ? e.cx : mapa.x0 + mapa.uTam.x / 2, cz = e && e.listo ? e.cz : mapa.z0 + mapa.uTam.y / 2;
      var R = e && e.listo ? Math.min(e.R, 260) : Math.max(mapa.uTam.x, mapa.uTam.y) / 2 + 40;
      var geo = new THREE.PlaneGeometry(R * 2, R * 2); geo.rotateX(-Math.PI / 2);
      var mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, fog: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
        uniforms: { uRuido: { value: crearRuido().tex }, uMask: { value: mapa.tex }, uMin: { value: mapa.uMin }, uTam: { value: mapa.uTam }, uT: { value: 0 }, uEsc: { value: escNubes() }, uFuerza: { value: 0 }, uColor: { value: new THREE.Color('#1a2030') } },
        vertexShader: ['varying vec2 vW;', 'void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n'),
        fragmentShader: [
          'uniform sampler2D uRuido;', 'uniform float uT, uEsc, uFuerza;', 'uniform vec3 uColor;', 'varying vec2 vW;', GLSL_MASCARA,
          'void main() {',
          '  vec2 p = vW * uEsc + vec2(uT * 0.0035, uT * 0.0021);',
          '  float n = texture2D(uRuido, p).r * 0.65 + texture2D(uRuido, p * 2.13 + 0.37).r * 0.35;',
          '  float a = smoothstep(0.52, 0.72, n) * uFuerza * mascara(vW).r;',
          '  if (a < 0.004) discard;',
          '  gl_FragColor = vec4(uColor, a);',
          '}'].join('\n')
      });
      var m = sinRaycast(new THREE.Mesh(geo, mat));
      m.position.set(cx, sueloExt() + 0.065, cz); m.renderOrder = 2; m.visible = false;
      m.matrixAutoUpdate = false; m.updateMatrix();
      raiz.add(m);
      nubes = { malla: m };
    }
    /* cuánto tapa una nube en este punto (0 a 1), igual que se ve en el piso */
    function sombraNubeEn(x, z, t) {
      if (!ruido) return 0;
      var e = escNubes(), w = vientoNubes(t), u = x * e + w[0], v = z * e + w[1];
      var n = ruidoEn(u, v) * 0.65 + ruidoEn(u * 2.13 + 0.37, v * 2.13 + 0.37) * 0.35;
      return suave(0.52, 0.72, n);
    }
    function fuerzaNubes() {
      var f = fase();
      if (f === 'noche' || clima.lluvia > 0.05 || clima.niebla > 0.5) return 0;
      if (clima.nubes < 0.12 || clima.nubes > 0.9) return 0;          /* despejado: no hay nubes; cerrado: ya todo está gris */
      return (f === 'dia' ? 0.3 : 0.18) * (1 - Math.abs(clima.nubes - 0.5) * 0.9);
    }
    function revisarNubes() {
      if (!nubes) return;
      var p = pos(), cerca = p && mapa ? distAbierto(p.x, p.z) < 8 * K : true;
      var fu = on('sombrasNubes') && Gama.alMenos('alta') && holgada() && cerca && !sinAdornos() ? fuerzaNubes() : 0;
      nubes.malla.visible = fu > 0.01;
      nubes.malla.material.uniforms.uFuerza.value = fu;
      nubes.malla.material.uniforms.uColor.value.set(digital() ? '#001a24' : '#1a2030');
    }

    /* ==================================================================
       4a. MANCHAS DE SOL: la luz que entra por las puertas y arcos y cae en el piso
       ================================================================== */
    var solT = 0, solClave = '';
    /* posición del sol en el valle (latitud 19.7° N) a la hora y en el día del año de quien visita */
    /* el sol (o, de noche, la luna) de verdad, con la hora del equipo: lo calcula la Vida de la sala (el mismo del cielo) */
    function astroActivo() {
      var A = null; try { A = Vida.astros && Vida.astros(); } catch (e) {}
      if (!A) A = { sol: solAhora() };
      if (A.sol.el > 0.06) return { tipo: 'sol', el: A.sol.el, az: A.sol.az };
      if (A.luna && A.luna.el > 0.1 && A.luna.luz > 0.2 && CONFIG.lunaReal !== false) return { tipo: 'luna', el: A.luna.el, az: A.luna.az, luz: A.luna.luz };
      return null;
    }
    function solAhora() {
      var d = new Date(), h = d.getHours() + d.getMinutes() / 60 - 0.6;    /* hora solar aproximada */
      var q = (window.location.search.match(/[?&]sol=([0-9.]+)/) || [])[1]; if (q) h = +q;
      var inicio = new Date(d.getFullYear(), 0, 0), dia = Math.floor((d - inicio) / 86400000);
      var lat = 19.7 * Math.PI / 180, decl = 23.44 * Math.PI / 180 * Math.sin(2 * Math.PI * (284 + dia) / 365), Hh = (h - 12) * 15 * Math.PI / 180;
      var sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(Hh), el = Math.asin(Math.max(-1, Math.min(1, sinEl)));
      var az = Math.atan2(-Math.cos(decl) * Math.sin(Hh), Math.sin(decl) * Math.cos(lat) - Math.cos(decl) * Math.sin(lat) * Math.cos(Hh));
      az += (+CONFIG.norteGrados || 0) * Math.PI / 180;               /* por si el modelo no tiene el norte hacia -Z */
      return { el: el, az: az };
    }
    /* LUZ DE SOL POR LAS PUERTAS (se calcula en la tarjeta de video, no con cuadritos):
         · la mancha en el piso tiene la forma REAL del hueco: el ancho entre las jambas y el largo que
           deja el dintel según la altura del sol (más larga en la mañana y la tarde, corta al mediodía);
         · orillas suaves que se difuminan más lejos de la puerta (penumbra, como la luz de verdad);
         · las columnas, muros y vitrinas que se cruzan dejan su sombra dentro de la luz;
         · la luz ilumina el piso (lo multiplica): se sigue viendo la piedra o el barro, sin mancha blanca;
         · un haz muy tenue en el aire, del hueco al piso (solo si el equipo va holgado).
       Todo en DOS dibujos para toda la sala (pisos y haces), y la forma se arma una vez cada pocos minutos. */
    /* (con ?sol=8 … ?sol=19 en el link se prueba cualquier hora; de noche, si hay luna arriba, entra luz de luna azulada) */
    var manchas = null, matPiso = null, matHaz = null, solU = null, occ = null, huecos = null, trabajoSol = 0;
    function uniformesSol() {
      return solU || (solU = {
        uSol: { value: new THREE.Vector3(0, 1, 1) }, uColor: { value: new THREE.Color(0, 0, 0) }, uColorH: { value: new THREE.Color(0, 0, 0) },
        uK: { value: K }, uCap: { value: 9 * K }, uDens: { value: 0 }, uSuave: { value: 1 }, uOcc: { value: null }, uOMin: { value: new THREE.Vector2() }, uOTam: { value: new THREE.Vector2(1, 1) }, uHayOcc: { value: 0 }
      });
    }
    var GLSL_HUECO = [
      'uniform vec3 uSol;', 'uniform float uK, uSuave;',
      'varying vec4 vP;', 'varying vec4 vD;',
      /* coordenadas del hueco: u = de lado a lado, s = cuánto avanzó la luz en el piso, v = altura a la que pasó por el hueco */
      'vec3 enHueco(vec3 X) { vec2 n = vP.zw, T = vec2(-n.y, n.x), L = uSol.xy; float Ln = max(dot(L, n), 0.05);',
      '  vec2 rel = X.xz - vP.xy; float s = dot(rel, n) / Ln; return vec3(dot(rel - L * s, T), s, X.y - vD.w + s * uSol.z); }',
      'vec3 dirHueco(vec3 R) { vec2 n = vP.zw, T = vec2(-n.y, n.x), L = uSol.xy; float Ln = max(dot(L, n), 0.05);',
      '  float s = dot(R.xz, n) / Ln; return vec3(dot(R.xz - L * s, T), s, R.y + s * uSol.z); }'].join('\n');
    var VERT_SOL = ['attribute vec4 aPuerta;', 'attribute vec4 aDim;', 'varying vec4 vP;', 'varying vec4 vD;', 'varying vec3 vW;',
      'void main() { vP = aPuerta; vD = aDim; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n');
    function materialesSol() {
      if (matPiso) return;
      var u = uniformesSol();
      matPiso = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT_SOL, transparent: true, depthWrite: false, fog: false,
        /* el piso se multiplica por (1 + luz): se aclara con el color del sol y conserva su textura */
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
        fragmentShader: [GLSL_HUECO, 'uniform vec3 uColor;', 'uniform sampler2D uOcc;', 'uniform vec2 uOMin, uOTam;', 'uniform float uHayOcc;', 'varying vec3 vW;',
          'float estorbo(vec2 w) { vec2 m = (w - uOMin) / uOTam; if (m.x < 0.0 || m.y < 0.0 || m.x > 1.0 || m.y > 1.0) return 0.0; return texture2D(uOcc, m).r; }',
          'void main() {',
          '  vec3 h = enHueco(vW); float mitad = vD.x * 0.5, s = h.y, v = s * uSol.z;',
          '  float pen = (uK * 0.03 + length(vec2(s, v)) * 0.055) * uSuave;',               /* penumbra: crece con la distancia al borde que hace la sombra */
          '  float a = smoothstep(-pen, pen, mitad - abs(h.x)) * smoothstep(-pen, pen, vD.y - v);',
          '  a *= smoothstep(-0.04 * uK, 0.22 * uK, s) * (1.0 - smoothstep(vD.z * 0.7, vD.z, s));',
          '  if (a < 0.004) discard;',
          '  if (uHayOcc > 0.5) {',                                                          /* columnas y muros entre el piso y la puerta */
          '    vec2 L = uSol.xy; float vis = 1.0, hasta = max(0.0, s - 0.45 * uK);',
          '    for (int i = 0; i < 10; i++) {',
          '      float b = 0.18 * uK + hasta * (float(i) + 0.5) / 10.0;',
          '      if (b > hasta || b * uSol.z > 2.3 * uK) break;',                             /* la luz ya va más alta que una persona */
          '      vis = min(vis, 1.0 - estorbo(vW.xz - L * b));',
          '    }',
          '    a *= vis;',
          '  }',
          '  if (a < 0.004) discard;',
          '  gl_FragColor = vec4(uColor * a, 1.0);',
          '}'].join('\n')
      });
      matHaz = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT_SOL, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        fragmentShader: [GLSL_HUECO, 'uniform vec3 uColorH;', 'uniform float uDens;', 'varying vec3 vW;',
          'void tramo(float f0, float f1, float lo, float hi, inout float t0, inout float t1) {',
          '  if (abs(f1) < 1e-5) { if (f0 < lo || f0 > hi) { t0 = 1.0; t1 = 0.0; } return; }',
          '  float a = (lo - f0) / f1, b = (hi - f0) / f1; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); }',
          'void main() {',
          '  vec3 O = cameraPosition, R = vW - O, o = enHueco(O), r = dirHueco(R);',
          '  float yO = O.y - vD.w;',
          '  bool dentro = abs(o.x) <= vD.x * 0.5 && o.y >= 0.0 && o.y <= vD.z && o.z >= 0.0 && o.z <= vD.y && yO >= 0.0;',
          '  if (!gl_FrontFacing && !dentro) discard;',                                        /* desde afuera: la cara de enfrente basta */
          '  float t0 = 0.0, t1 = gl_FrontFacing ? 1e4 : 1.0;',
          '  tramo(o.x, r.x, -vD.x * 0.5, vD.x * 0.5, t0, t1); tramo(o.z, r.z, 0.0, vD.y, t0, t1);',
          '  tramo(o.y, r.y, 0.0, vD.z, t0, t1); tramo(yO, R.y, 0.0, 1e4, t0, t1);',
          '  float grueso = max(0.0, t1 - t0) * length(R);',                                   /* cuánto aire con luz cruza la mirada */
          '  float a = (1.0 - exp(-grueso * uDens)) * smoothstep(0.0, 1.2 * uK, t0 * length(R) + 0.35 * uK);',
          '  a *= smoothstep(0.0, 0.7 * uK, vD.z - enHueco(O + R * mix(t0, t1, 0.5)).y);',         /* dic. 2026: se desvanece al llegar al muro o al piso */
          '  if (a < 0.003) discard;',
          '  gl_FragColor = vec4(uColorH * a, 1.0);',
          '}'].join('\n')
      });
    }
    /* VENTANAS: el dibujo del vitral o de la celosía se proyecta en el piso con el color de cada vidrio;
       el plomo y el hierro dejan su sombra; más lejos de la ventana, el dibujo se ve más suave (como la luz real) */
    /* aLuz = (dirección de la luz en el piso x, z; pendiente; fuerza) — sol directo o, si el sol no le pega, la luz del cielo */
    var VERT_VENT = ['attribute vec4 aPuerta;', 'attribute vec4 aDim;', 'attribute vec4 aLuz;', 'attribute float aFin;', 'varying vec4 vP;', 'varying vec4 vD;', 'varying vec4 vL;', 'varying vec3 vW;', 'varying float vFin;',
      'void main() { vP = aPuerta; vD = aDim; vL = aLuz; vFin = aFin; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n');
    var GLSL_VENT = [
      'uniform float uK, uCap, uGrueso, uSuave;', 'uniform sampler2D uVid;', 'varying vec4 vP;', 'varying vec4 vD;', 'varying vec4 vL;', 'varying vec3 vW;', 'varying float vFin;',
      /* x = de lado a lado en la ventana, y = altura del cruce con la ventana, z = cuánto avanzó la luz adentro */
      'vec3 enVent(vec3 X) { vec2 n = vP.zw, T = vec2(-n.y, n.x), L = vL.xy; float Ln = max(dot(L, n), 0.05);',
      '  vec2 rel = X.xz - vP.xy; float s = dot(rel, n) / Ln; return vec3(dot(rel - L * s, T), X.y + s * vL.z, s); }',
      'vec3 dirVent(vec3 R) { vec2 n = vP.zw, T = vec2(-n.y, n.x), L = vL.xy; float Ln = max(dot(L, n), 0.05);',
      '  float s = dot(R.xz, n) / Ln; return vec3(dot(R.xz - L * s, T), R.y + s * vL.z, s); }',
      /* lo que deja pasar el vidrio: su color (más intenso); lo opaco (plomo, hierro, madera) casi nada; lo hueco, todo */
      'vec3 pasa(vec3 h, float borroso) {',
      '  vec2 uv = clamp(vec2(h.x / vD.x * 0.5 + 0.5, (h.y - vD.z) / vD.y * 0.5 + 0.5), 0.002, 0.998);',
      '  vec4 c = texture2D(uVid, uv, borroso);',
      '  vec3 vidrio = min(vec3(1.0), c.rgb * 1.75) * (0.55 + 0.45 * smoothstep(0.08, 0.35, dot(c.rgb, vec3(0.33))));',
      '  return mix(vec3(1.0), vidrio, clamp(c.a * 2.5, 0.0, 1.0)); }'].join('\n');
    function materialVentana(tex) {
      var b = uniformesSol(), u = {}; Object.keys(b).forEach(function (k) { u[k] = b[k]; }); u.uVid = { value: tex }; u.uGrueso = { value: 0.7 * K };
      var piso = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT_VENT, transparent: true, depthWrite: false, fog: false,
        blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.DstColorFactor, blendDst: THREE.OneFactor,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3,
        fragmentShader: [GLSL_VENT, 'uniform vec3 uColor;', 'uniform sampler2D uOcc;', 'uniform vec2 uOMin, uOTam;', 'uniform float uHayOcc;',
          'float estorbo(vec2 w) { vec2 m = (w - uOMin) / uOTam; if (m.x < 0.0 || m.y < 0.0 || m.x > 1.0 || m.y > 1.0) return 0.0; return texture2D(uOcc, m).r; }',
          'void main() {',
          '  vec3 h = enVent(vW); float s = h.z;',
          '  float pen = (uK * 0.02 + length(vec2(s, h.y - vD.w)) * 0.03) * uSuave;',
          '  float a = smoothstep(-pen, pen, vD.x - abs(h.x)) * smoothstep(-pen, pen, vD.y - abs(h.y - vD.z));',   /* fuera del vano: el muro tapa */
          '  a *= smoothstep(0.0, 0.3 * uK, s) * (1.0 - smoothstep(uCap * 0.7, uCap, s));',
          '  if (a < 0.004) discard;',
          '  if (uHayOcc > 0.5) {',
          '    vec2 L = vL.xy; float vis = 1.0, hasta = max(0.0, s - uGrueso);',            /* el muro de la ventana y su pretil no cuentan */
          '    for (int i = 0; i < 8; i++) {',
          '      float bb = 0.18 * uK + hasta * (float(i) + 0.5) / 8.0;',
          '      if (bb > hasta || bb * vL.z > 2.3 * uK) break;',
          '      vis = min(vis, 1.0 - estorbo(vW.xz - L * bb));',
          '    }',
          '    a *= vis;',
          '  }',
          '  if (a < 0.004) discard;',
          '  gl_FragColor = vec4(uColor * pasa(h, clamp(log2(1.0 + s / uK * 0.9) + (uSuave - 1.0) * 1.5, 0.0, 5.0)) * a * vL.w, 1.0);',
          '}'].join('\n')
      });
      var haz = new THREE.ShaderMaterial({
        uniforms: u, vertexShader: VERT_VENT, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
        fragmentShader: [GLSL_VENT, 'uniform vec3 uColorH;', 'uniform float uDens;',
          'void tramo(float f0, float f1, float lo, float hi, inout float t0, inout float t1) {',
          '  if (abs(f1) < 1e-5) { if (f0 < lo || f0 > hi) { t0 = 1.0; t1 = 0.0; } return; }',
          '  float a = (lo - f0) / f1, b = (hi - f0) / f1; t0 = max(t0, min(a, b)); t1 = min(t1, max(a, b)); }',
          'void main() {',
          '  vec3 O = cameraPosition, R = vW - O, o = enVent(O), r = dirVent(R);',
          '  float yO = O.y - vD.w;',
          /* dic. 2026: el haz llega solo hasta el muro con que choca (vFin), no 9 m: antes su brillo "seguía" detrás de la
             pared y se pintaba sobre ella como una franja plana */
          '  float finV = vFin > 0.0 ? min(uCap, vFin) : uCap;',
          '  bool dentro = abs(o.x) <= vD.x && abs(o.y - vD.z) <= vD.y && o.z >= 0.0 && o.z <= finV && yO >= 0.0;',
          '  if (!gl_FrontFacing && !dentro) discard;',
          '  float t0 = 0.0, t1 = gl_FrontFacing ? 1e4 : 1.0;',
          '  tramo(o.x, r.x, -vD.x, vD.x, t0, t1); tramo(o.y, r.y, vD.z - vD.y, vD.z + vD.y, t0, t1);',
          '  tramo(o.z, r.z, 0.0, finV, t0, t1); tramo(yO, R.y, 0.0, 1e4, t0, t1);',
          '  float grueso = max(0.0, t1 - t0) * length(R);',
          '  if (grueso < 0.01) discard;',
          '  vec3 suma = vec3(0.0);',                                                          /* los rayos de colores: el dibujo del vitral a lo largo de la mirada */
          '  for (int i = 0; i < 5; i++) { float t = mix(t0, t1, (float(i) + 0.5) / 5.0); suma += pasa(enVent(O + R * t), 2.0); }',
          '  float a = (1.0 - exp(-grueso * uDens)) * smoothstep(0.0, 1.2 * uK, t0 * length(R) + 0.35 * uK);',
          '  float sMed = enVent(O + R * mix(t0, t1, 0.5)).z;',                                  /* se desvanece al llegar a la pared (como la luz real), sin corte */
          '  a *= smoothstep(0.0, 0.7 * uK, finV - sMed);',
          '  if (a < 0.003) discard;',
          '  gl_FragColor = vec4(uColorH * suma * 0.2 * a * vL.w * vL.w, 1.0);',
          '}'].join('\n')
      });
      return { piso: piso, haz: haz };
    }
    var matsVent = [];                                                               /* [{ tex, piso, haz }] */
    function matsDe(tex) {
      for (var i = 0; i < matsVent.length; i++) if (matsVent[i].tex === tex) return matsVent[i];
      var m = materialVentana(tex); m.tex = tex; matsVent.push(m); return m;
    }
    function ventanasLuz() {
      var L = []; try { L = (window.VentanasMuseo && VentanasMuseo.luces && VentanasMuseo.luces()) || []; } catch (e) {}
      return L.filter(function (v) { return v && v.tex && v.a > 0.1 && v.b > 0.1; });
    }
    try { window.addEventListener('ventanas-listas', function () { matsVent.forEach(function (m) { m.piso.dispose(); m.haz.dispose(); }); matsVent = []; solT = 0; solClave = ''; if (listo) try { revisarManchas(); } catch (e) {} }); } catch (e) {}

    /* el plano de caminar, como imagen suave: 1 = columna o muro, 0 = libre (para las sombras dentro de la luz) */
    function prepararEstorbos() {
      var R = rej(), u = uniformesSol();
      if (!R) { u.uHayOcc.value = 0; return; }
      if (occ && occ.R === R.rej) return;
      if (occ) occ.tex.dispose();
      var r = R.rej, N = r.W * r.H, d = new Uint8Array(N * 4), suave = R.G * 0.85;
      for (var i = 0; i < N; i++) { var e = Math.max(0, 1 - r.dm[i] / suave); d[i * 4] = Math.round(255 * e); d[i * 4 + 3] = 255; }
      var t = new THREE.DataTexture(d, r.W, r.H, THREE.RGBAFormat);
      t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.needsUpdate = true;
      occ = { R: r, tex: t };
      u.uOcc.value = t; u.uOMin.value.set(r.x0, r.z0); u.uOTam.value.set(r.W * R.G, r.H * R.G); u.uHayOcc.value = 1;
    }
    /* cada puerta medida de verdad (una vez): centro entre las jambas, ancho y altura del dintel, con rayos contra el edificio */
    function medirHuecos(alTerminar) {
      var P = puertas(), L = [], i = 0, yo = trabajoSol;
      (function tanda(plazo) {
        if (yo !== trabajoSol) return;
        var fin = performance.now() + (plazo && plazo.timeRemaining ? Math.min(6, Math.max(2, plazo.timeRemaining() - 1)) : 4);
        while (i < P.length) {
          var p = P[i++], nx = -p.ox, nz = -p.oz, tx = -nz, tz = nx, y = sueloEn(p.x, p.z), yM = y + 1.1 * K;
          var hI = rayo(p.x, yM, p.z, -tx, 0, -tz, 4 * K), hD = rayo(p.x, yM, p.z, tx, 0, tz, 4 * K);
          var a = hI ? hI.distance : p.ancho / 2, b = hD ? hD.distance : p.ancho / 2;
          var cx = p.x + tx * (b - a) / 2, cz = p.z + tz * (b - a) / 2, w = Math.min(8 * K, a + b);
          if (w > 0.35 * K) {
            var hT = rayo(cx, y + 0.5 * K, cz, 0, 1, 0, 9 * K);
            var alto = hT ? hT.point.y - y : Math.max(1.2 * K, techoEn(cx, cz) - y);
            L.push({ x: cx, z: cz, nx: nx, nz: nz, w: w, h: Math.max(1.1 * K, Math.min(7 * K, alto)), y: y });
          }
          if (performance.now() > fin) { luego(tanda); return; }
        }
        huecos = L; alTerminar();
      })(null);
    }
    /* LA LUZ SE ARMA MIENTRAS PASA EL TREN: si todavía falta el plano de la sala o las ventanas, se vuelve a
       intentar en un momento (no en 2 minutos); la pantalla de carga espera el aviso "focine-luz". */
    var luzAvisada = false, esperaLuzDesde = 0;
    function avisarLuz() {
      if (luzAvisada) return; luzAvisada = true;
      try { document.dispatchEvent(new CustomEvent('focine-luz')); } catch (e) {}
    }
    function ventanasListas() {
      try { var V = window.VentanasMuseo; return !V || !V.listas || V.listas(); } catch (e) { return true; }
    }
    function armarManchas() {
      if (!on('manchasSol')) { quitarManchas(); avisarLuz(); return true; }
      var sol = astroActivo();
      apuntarLuces(sol);
      if (!sol) { quitarManchas(); avisarLuz(); return true; }
      if (!esperaLuzDesde) esperaLuzDesde = performance.now();
      var paciencia = performance.now() - esperaLuzDesde < 20000;                  /* no esperar para siempre */
      if (!mapa || !rej()) { if (!paciencia) avisarLuz(); return false; }
      if (!ventanasListas() && paciencia) return false;
      ++trabajoSol;
      if (!huecos || (!huecos.length && enCarga())) { medirHuecos(function () { ponerManchas(sol); avisarLuz(); }); return true; }
      ponerManchas(sol); avisarLuz();
      return true;
    }
    function quitarManchas() {
      if (!manchas) return;
      [manchas.piso, manchas.haz].concat(manchas.vent || []).forEach(function (m) { if (m) { raiz.remove(m); m.geometry.dispose(); } });
      manchas = null;
    }
    /* las 6 caras de un prisma de 8 puntas (0-3 un extremo, 4-7 el otro), todas hacia afuera */
    function caras(HP, HI, b0) {
      var mx = 0, my = 0, mz = 0; for (var k = b0; k < b0 + 8; k++) { mx += HP[k * 3] / 8; my += HP[k * 3 + 1] / 8; mz += HP[k * 3 + 2] / 8; }
      var tri = function (a, b, d) {
        a += b0; b += b0; d += b0;
        var A = [HP[a * 3], HP[a * 3 + 1], HP[a * 3 + 2]], B = [HP[b * 3] - A[0], HP[b * 3 + 1] - A[1], HP[b * 3 + 2] - A[2]], D = [HP[d * 3] - A[0], HP[d * 3 + 1] - A[1], HP[d * 3 + 2] - A[2]];
        var n = [B[1] * D[2] - B[2] * D[1], B[2] * D[0] - B[0] * D[2], B[0] * D[1] - B[1] * D[0]];
        if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-10) return;
        if (n[0] * (A[0] - mx) + n[1] * (A[1] - my) + n[2] * (A[2] - mz) < 0) HI.push(a, d, b); else HI.push(a, b, d);
      };
      var quad = function (a, b, c2, d) { tri(a, b, c2); tri(a, c2, d); };
      quad(0, 1, 2, 3); quad(4, 5, 6, 7);
      for (var e = 0; e < 4; e++) { var f = (e + 1) % 4; quad(e, f, f + 4, e + 4); }
    }
    /* la luz general del edificio (la direccional) llega desde donde está el sol o la luna: las caras que miran
       hacia él se aclaran y las otras quedan en sombra, y eso cambia con la hora */
    var lucesDir = null;
    function apuntarLuces(a) {
      if (!escena || CONFIG.luzSigueSol === false) return;
      if (!lucesDir) {
        lucesDir = [];
        escena.object3D.traverse(function (o) {
          if (!o.isDirectionalLight || o.userData.mmPropia) return;
          o.updateMatrixWorld(true);
          var w = new THREE.Vector3(); o.getWorldPosition(w);
          lucesDir.push({ l: o, p0: o.position.clone(), base: w.clone().sub(o.position), largo: Math.max(1, w.length()) });
        });
      }
      lucesDir.forEach(function (d) {
        var o = d.l;
        if (!a) { o.position.copy(d.p0); }
        else {
          var c = Math.cos(a.el), x = Math.sin(a.az) * c, z = -Math.cos(a.az) * c, y = Math.max(0.35, Math.sin(a.el)), hz = Math.hypot(x, z) || 1, hh = Math.sqrt(1 - y * y);
          o.position.set(x / hz * hh * d.largo - d.base.x, y * d.largo - d.base.y, z / hz * hh * d.largo - d.base.z);
        }
        o.updateMatrixWorld(true);
      });
      try { ajustarSombraSol(a); } catch (e) { if (DEPURAR) console.warn('[Entorno] sombras del sol', e); }
    }

    /* ==================================================================
       SOMBRAS REALES DEL SOL (dic. 2026)
       El edificio, los árboles, magueyes, nopales y bardas proyectan su sombra de verdad sobre el terreno y los
       patios descubiertos, y la sombra se mueve con la hora. Adentro de las salas la luz no cambia.
       Rendimiento:
         · la sombra se CALCULA UNA VEZ y se vuelve a calcular solo cuando el sol avanza (~cada 2 min), cuando se
           arma el exterior o cada 4 min; no en cada cuadro (shadowMap.autoUpdate = false).
         · en cada cuadro solo la leen el terreno y los patios (una capa «atrapa-sombras» por pieza); el resto de
           los materiales no la toca.
         · solo en computadoras con tarjeta de video dedicada, en calidad alta o media. En calidad baja la capa se
           esconde (CONFIG.sombrasSol lo apaga la gama). En celular, gráficas integradas y modo seguro no existe.
         · se decide al arrancar (antes de preparar los sombreadores), para no recompilar nada con la sala abierta.
       ================================================================== */
    var sombraSol = null;      /* null = sin decidir · false = no en este equipo · { … } = activa */
    var NO_PROYECTA = /luz|haz|vidrio|cristal|agua|resplandor|charco|cielo|humo|flama|vitral|farol_luz|ventila|estrellado/i;
    var ES_PATIO = /patio|banqueta|empedrado|guijarro|pasto|cesped|jardin|glorieta/i;
    var SOMBRAS_FORZADAS = /[?&]sombras=1\b/.test(location.search);       /* para probarlas en cualquier equipo */
    function porQueNoSombras() {
      if (/[?&]sombras=0\b/.test(location.search)) return 'apagadas con ?sombras=0';
      if (CONFIG.sombrasSol === false) return 'apagadas en CONFIG (sombrasSol) o por «Quitar luces»';
      if (SOMBRAS_FORZADAS) return '';
      if (window.FOCINE_MODO_SEGURO) return 'modo seguro';
      if (S3D.ESTA_TACTIL) return 'celular o tableta';
      if (window.FOCINE_GPU_INTEGRADA || window.FOCINE_EQUIPO_MODESTO) return 'gráfica integrada o equipo modesto (' + (window.FOCINE_TARJETA || 'tarjeta sin nombre') + ')';
      if (Gama.nivel && Gama.nivel() === 'baja') return 'calidad baja';
      return '';
    }
    function sombrasSolPosibles() { return !porQueNoSombras(); }
    function luzDelSol() {
      var l = null;
      if (escena) escena.object3D.traverse(function (o) { if (!l && o.isDirectionalLight && !o.userData.mmPropia) l = o; });
      return l;
    }
    function prepararSombraSol() {
      if (sombraSol !== null || !escena || !escena.renderer) return;
      var motivo = porQueNoSombras();
      if (motivo) { sombraSol = false; console.info('[Sala 3D] Sombras del sol: no en este equipo — ' + motivo + '. Para probarlas: ?sombras=1'); return; }
      var luz = luzDelSol(), mod = modelo();
      if (!luz || !mod) return;                                        /* se vuelve a intentar en la siguiente revisión */
      mod.updateMatrixWorld(true);
      var caja = new THREE.Box3().setFromObject(mod);
      if (caja.isEmpty()) return;
      var alta = Gama.nivel && Gama.nivel() === 'alta', r = escena.renderer;
      var medio = Math.max(caja.max.x - caja.min.x, caja.max.z - caja.min.z) / 2 + 14 * K;
      var centro = new THREE.Vector3((caja.min.x + caja.max.x) / 2, caja.min.y, (caja.min.z + caja.max.z) / 2);
      r.shadowMap.enabled = true;
      r.shadowMap.type = alta ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      r.shadowMap.autoUpdate = false;
      r.shadowMap.needsUpdate = true;
      luz.castShadow = true;
      var n = alta ? 2048 : 1024;
      luz.shadow.mapSize.set(n, n);
      luz.shadow.bias = -0.0005; luz.shadow.normalBias = 0.02 * K; luz.shadow.radius = alta ? 3 : 2;
      var D = medio * 2 + 30 * K, cam = luz.shadow.camera;
      cam.left = -medio; cam.right = medio; cam.top = medio; cam.bottom = -medio;
      cam.near = Math.max(0.5, D - medio * 1.6); cam.far = D + medio * 1.6 + (caja.max.y - caja.min.y);
      cam.updateProjectionMatrix();
      if (!luz.target.parent) escena.object3D.add(luz.target);
      sombraSol = { luz: luz, centro: centro, D: D, medio: medio, dir: new THREE.Vector3(), atrapa: [], terreno: false, patiosFirma: '', plantas: null,
        mat: null, ultimaVez: 0, forzar: [performance.now() + 4000, performance.now() + 15000], capas: new THREE.Layers() };
      console.info('[Sala 3D] Sombras del sol: activas (' + n + ' px, ' + (alta ? 'suaves' : 'normales') + ').');
      ajustarSombraSol(astroActivo());
      if (DEPURAR) console.info('[Sala 3D] Sombras del sol: ' + n + ' px, ' + (alta ? 'suaves' : 'normales') + ', área de ' + Math.round(medio * 2 / K) + ' m');
    }
    function matAtrapa() {
      if (!sombraSol.mat) sombraSol.mat = new THREE.ShadowMaterial({ color: 0x1a2236, opacity: 0.4, depthWrite: false, fog: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
      return sombraSol.mat;
    }
    function atrapa(m) { m.receiveShadow = true; m.castShadow = false; m.renderOrder = 1; sinRaycast(m); sombraSol.atrapa.push(m); return m; }
    /* las capas que reciben la sombra: el terreno (bajo el piso del museo queda tapado por el propio piso) y los patios */
    function completarSombraSol() {
      if (!sombraSol) return;
      var E = null; try { E = Vida.exterior && Vida.exterior(); } catch (e) {}
      if (!sombraSol.terreno && E && E.listo) {
        sombraSol.terreno = true;
        var g = new THREE.CircleGeometry(sombraSol.medio * 1.05, 72); g.rotateX(-Math.PI / 2);
        var t = atrapa(new THREE.Mesh(g, matAtrapa())); t.userData.mmAtrapa = true;
        t.position.set(sombraSol.centro.x, E.sueloY + 0.012 * K, sombraSol.centro.z); t.matrixAutoUpdate = false; t.updateMatrix();
        raiz.add(t);
        sombraSol.plantas = E.plantas || null;
        [E.plantas, E.bardas].forEach(function (m) { if (m) m.castShadow = true; });
        sombraSol.forzar.push(performance.now() + 500);
      }
      /* EL EDIFICIO CAMBIA DE PIEZAS: al terminar de cargar se junta en pocas piezas ('museo-unido') y las originales
         pasan a otra capa (solo las ven los rayos). Por eso quién proyecta sombra y los patios se revisan cada vez que
         cambian las piezas que la cámara dibuja; si no, la sombra salía de piezas que ya no existen (no se veía nada). */
      var mod = modelo(); if (!mod) return;
      var vistas = [], capas = sombraSol.capas;
      mod.traverse(function (o) { if (o.isMesh && !o.userData.mmAtrapa && o.layers.test(capas)) vistas.push(o); });
      var firma = vistas.length + ':' + (vistas[0] ? vistas[0].uuid : '') + ':' + (vistas.length ? vistas[vistas.length - 1].uuid : '');
      if (firma === sombraSol.patiosFirma) return;
      sombraSol.patiosFirma = firma;
      /* quién proyecta: el edificio que se dibuja (menos luces, vidrios, agua) */
      vistas.forEach(function (o) {
        var mt = Array.isArray(o.material) ? o.material[0] : o.material;
        o.castShadow = !(mt && (NO_PROYECTA.test(mt.name || '') || (mt.transparent && mt.opacity < 0.6)));
        o.receiveShadow = false;
      });
      /* atrapa-sombras de los patios: se quitan los viejos y se ponen sobre las piezas actuales */
      sombraSol.atrapa = sombraSol.atrapa.filter(function (m) {
        if (!m.userData.mmPatio) return true;
        if (m.parent) m.parent.remove(m); return false;
      });
      var patios = 0;
      vistas.forEach(function (o) {
        if (o.isInstancedMesh || Array.isArray(o.material) || !o.material || !ES_PATIO.test(o.material.name || '')) return;
        var c = atrapa(new THREE.Mesh(o.geometry, matAtrapa()));
        c.userData.mmAtrapa = true; c.userData.mmPatio = true; c.frustumCulled = o.frustumCulled;
        o.add(c); patios++;
      });
      sombraSol.forzar.push(performance.now() + 300);
      if (DEPURAR) console.info('[Sala 3D] Sombras del sol: ' + vistas.filter(function (o) { return o.castShadow; }).length + ' piezas proyectan, ' + patios + ' patios reciben.');
    }
    function ajustarSombraSol(a) {
      if (!sombraSol || !sombraSol.luz) return;
      var S = sombraSol, luz = S.luz, r = escena.renderer;
      /* apuntarLuces deja la luz mirando al origen; se pasa la misma dirección al centro del edificio */
      var P = S.tmpP || (S.tmpP = new THREE.Vector3()), Q = S.tmpQ || (S.tmpQ = new THREE.Vector3());
      luz.getWorldPosition(P);
      if (P.lengthSq() < 1e-6) return;
      var dir = P.normalize();
      Q.copy(S.centro).addScaledVector(dir, S.D);
      if (luz.parent) luz.parent.worldToLocal(Q);
      luz.position.copy(Q); luz.updateMatrixWorld(true);
      /* el blanco de la luz puede ser hijo de su entidad (A-Frame lo pone así): se pasa el centro a sus coordenadas */
      luz.target.position.copy(S.centro);
      if (luz.target.parent) { luz.target.parent.updateMatrixWorld(true); luz.target.parent.worldToLocal(luz.target.position); }
      luz.target.updateMatrixWorld(true);
      var ahora = performance.now(), cambio = S.dir.lengthSq() === 0 || S.dir.angleTo(dir) > 0.006;
      if (cambio || ahora - S.ultimaVez > 240000) { S.dir.copy(dir); S.ultimaVez = ahora; if (r) r.shadowMap.needsUpdate = true; }
      tonoSombraSol(a);
    }
    function tonoSombraSol(a) {
      var S = sombraSol; if (!S || !S.mat) return;
      if (a === undefined) a = astroActivo();
      var activa = CONFIG.sombrasSol !== false && !!a, op = 0;
      if (activa) {
        op = a.tipo === 'luna' ? 0.16 * Math.min(1, a.luz || 0.5) : 0.44 * (0.55 + 0.45 * suave(0.05, 0.4, a.el));   /* sol bajo: sombra larga y más tenue */
        op *= 1 - 0.75 * Math.min(1, clima.nubes || 0);                                                          /* nublado: casi no hay sombra */
        op *= 1 - 0.5 * Math.min(1, clima.lluvia || 0);
      }
      var colr = digital() ? 0x041a24 : a && a.tipo === 'luna' ? 0x0e1530 : fase() === 'atardecer' || fase() === 'amanecer' ? 0x2a1c2c : 0x1a2236;
      S.mat.opacity = op; S.mat.color.setHex(colr);
      var ver = op > 0.02;
      S.atrapa.forEach(function (m) { m.visible = ver; });
    }
    function revisarSombraSol() {
      if (sombraSol === null) { prepararSombraSol(); return; }
      if (!sombraSol) return;
      completarSombraSol();
      tonoSombraSol();
      var ahora = performance.now(), r = escena.renderer;
      /* recalcular cuando se armó algo nuevo afuera (plantas que aparecen al acercarse, por ejemplo) */
      if (sombraSol.plantas && sombraSol.plantas.visible !== sombraSol.plantasVis) { sombraSol.plantasVis = sombraSol.plantas.visible; sombraSol.forzar.push(ahora); }
      sombraSol.forzar = sombraSol.forzar.filter(function (t) { if (t <= ahora) { if (r && CONFIG.sombrasSol !== false) r.shadowMap.needsUpdate = true; return false; } return true; });
    }
    /* dic. 2026: LA LUZ NO ATRAVIESA MUROS. Antes el haz iba de la ventana al piso en línea recta aunque hubiera un muro
       en medio, y se veía cruzar al cuarto de junto. Ahora cada esquina lanza un rayo contra el edificio (rayo rápido,
       solo al calcular el sol, cada ~2 min: no cuesta en cada cuadro) y el haz termina donde choca.
       Devuelve hasta dónde llega (en metros sobre el piso, como "d") y si terminó en el piso o en un muro. */
    function alcanceLuz(x, y, z, dx, dz, tE, dMax, salto, yF) {
      if (!RayoRapido.listo()) return { d: dMax, piso: true };
      var largo = Math.sqrt(1 + tE * tE), d0 = Math.min(salto, dMax * 0.5);
      var h = RayoRapido.lanzar(x + dx * d0, y - tE * d0, z + dz * d0, dx / largo, -tE / largo, dz / largo, (dMax - d0) * largo + 0.05 * K);
      if (!h) return { d: dMax, piso: true };
      var d = d0 + h.distance / largo;
      return { d: Math.min(dMax, d), piso: h.point.y < yF + 0.3 * K };
    }
    function ponerManchas(sol) {
      quitarManchas();
      if (!RayoRapido.listo()) { RayoRapido.preparar(); setTimeout(function () { solClave = ''; solT = 0; }, 4000); }   /* se vuelve a calcular ya con muros */
      var lx = -Math.sin(sol.az), lz = Math.cos(sol.az), tanEl = Math.tan(sol.el), cap = 9 * K;
      var PP = [], PA = [], PD = [], HP = [], HA = [], HD = [], HI = [];
      (huecos || []).forEach(function (q) {
        var Ln = lx * q.nx + lz * q.nz; if (Ln < 0.15) return;                      /* el sol no entra por este lado */
        var tx = -q.nz, tz = q.nx, Lc = Math.min(cap, q.h / tanEl), mw = q.w / 2, mg = 0.9 * K;
        var sal = 0.6 * K / Math.max(Ln, 0.15), alPiso = 0;
        [-mw * 0.9, 0, mw * 0.9].forEach(function (u) {
          var a = alcanceLuz(q.x + tx * u, q.y + q.h * 0.98, q.z + tz * u, lx, lz, tanEl, Lc, sal, q.y);
          Lc = Math.min(Lc, a.d); if (a.piso) alPiso++;
        });
        if (Lc < 0.3 * K) return;
        var pa = [q.x, q.z, q.nx, q.nz], dim = [q.w, q.h, Lc, q.y];
        var pt = function (u, s, y) { return [q.x + tx * u + lx * s, y, q.z + tz * u + lz * s]; };
        /* mancha en el piso: el paralelogramo de la luz con margen para la penumbra */
        var yP = q.y + 0.012 * K, c = [pt(-mw - mg, -0.15 * K, yP), pt(mw + mg, -0.15 * K, yP), pt(mw + mg, Lc + mg * (alPiso >= 2 ? 1 : 0), yP), pt(-mw - mg, Lc + mg * (alPiso >= 2 ? 1 : 0), yP)];
        if (alPiso >= 1) [0, 1, 2, 0, 2, 3].forEach(function (k) { PP.push(c[k][0], c[k][1], c[k][2]); PA.push.apply(PA, pa); PD.push.apply(PD, dim); });   /* si choca con un muro antes, no hay mancha del otro lado */
        /* haz en el aire: prisma del hueco hasta el piso */
        var b0 = HP.length / 3, hF = Math.max(0, q.h - tanEl * Lc), y0 = q.y + 0.02 * K;
        [-mw, mw].forEach(function (u) { [[0, y0], [0, q.y + q.h], [Lc, q.y + hF], [Lc, y0]].forEach(function (cs) { var v = pt(u, cs[0], cs[1]); HP.push(v[0], v[1], v[2]); HA.push.apply(HA, pa); HD.push.apply(HD, dim); }); });
        caras(HP, HI, b0);
      });
      /* ventanas: un dibujo (una pieza en el piso y otra de haces) por cada diseño de vitral */
      var porTex = {}, V = ventanasLuz();
      V.forEach(function (w) {
        var nx = -w.nx, nz = -w.nz, Ln = lx * nx + lz * nz;                       /* la normal de la ventana mira afuera */
        /* con sol directo, su dirección; si el sol no le pega (o es de noche con luna por el otro lado), la luz del
           cielo: entra derecho y desde arriba, más suave, pero el dibujo del vitral se ve igual en el piso */
        var dx = lx, dz = lz, tE = tanEl, fuerza = 1;
        if (Ln < 0.15) { if (sol.tipo !== 'sol') return; dx = nx; dz = nz; tE = 1.3; fuerza = 0.42; }
        var yF = sueloEn(w.cx + nx * 0.8 * K, w.cz + nz * 0.8 * K);
        if (w.cy + w.b < yF + 0.2 * K) return;
        var g = porTex[w.tex.uuid] || (porTex[w.tex.uuid] = { tex: w.tex, grueso: 0, PP: [], PA: [], PD: [], PL: [], HP: [], HA: [], HD: [], HL: [], HI: [], HF: [] });
        g.grueso = Math.max(g.grueso, (w.grosor || 0.35 * K) + 0.35 * K);
        var pa = [w.cx, w.cz, nx, nz], dim = [w.a, w.b, w.cy, yF], luz = [dx, dz, tE, fuerza];
        /* las 4 esquinas de la ventana y dónde cae su luz en el piso */
        var finV = 0, alPisoV = 0, salV = ((w.grosor || 0.35 * K) + 0.25 * K) / Math.max(dx * nx + dz * nz, 0.15);
        var E = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) {
          var x = w.cx + w.rx * w.a * q[0], y = w.cy + w.b * q[1], z = w.cz + w.rz * w.a * q[0];
          var alto = Math.max(0, y - yF), d = Math.min(cap, alto / tE);
          /* el rayo sale un poco hacia el centro de la ventana: en la orilla exacta rozaría el marco o el muro de al lado */
          var xi = w.cx + w.rx * w.a * q[0] * 0.85, yi = w.cy + w.b * q[1] * 0.85, zi = w.cz + w.rz * w.a * q[0] * 0.85;
          var a = alcanceLuz(xi, yi, zi, dx, dz, tE, d, salV, yF); d = a.d; if (a.piso) alPisoV++;   /* termina en el muro con que choque */
          finV = Math.max(finV, d);
          return { w: [x, Math.max(y, yF), z], f: [x + dx * d, Math.max(yF, y - d * tE), z + dz * d] };
        });
        if (alPisoV === 0 && Math.max.apply(null, E.map(function (e) { return Math.hypot(e.f[0] - e.w[0], e.f[2] - e.w[2]); })) < 0.4 * K) return;   /* la tapa un muro pegado */
        var mx = 0, mz = 0; E.forEach(function (e) { mx += e.f[0] / 4; mz += e.f[2] / 4; });
        var yP = yF + 0.012 * K, mg = 0.7 * K;
        var C = E.map(function (e) { var dx = e.f[0] - mx, dz = e.f[2] - mz, l = Math.hypot(dx, dz) || 1; return [e.f[0] + dx / l * mg, yP, e.f[2] + dz / l * mg]; });
        if (alPisoV >= 2) [0, 1, 2, 0, 2, 3].forEach(function (k) { g.PP.push(C[k][0], C[k][1], C[k][2]); g.PA.push.apply(g.PA, pa); g.PD.push.apply(g.PD, dim); g.PL.push.apply(g.PL, luz); });   /* mancha solo si la luz sí llega al piso */
        if (fuerza < 1) return;                                                       /* la luz del cielo no hace haz en el aire */
        var b0 = g.HP.length / 3;
        E.forEach(function (e) { g.HP.push(e.w[0], e.w[1], e.w[2]); g.HA.push.apply(g.HA, pa); g.HD.push.apply(g.HD, dim); g.HL.push.apply(g.HL, luz); g.HF.push(finV + 0.05 * K); });
        E.forEach(function (e) { g.HP.push(e.f[0], e.f[1] + 0.02 * K, e.f[2]); g.HA.push.apply(g.HA, pa); g.HD.push.apply(g.HD, dim); g.HL.push.apply(g.HL, luz); g.HF.push(finV + 0.05 * K); });
        caras(g.HP, g.HI, b0);
      });
      if (!PP.length && !Object.keys(porTex).length) return;
      materialesSol(); prepararEstorbos();
      var u = uniformesSol(); u.uSol.value.set(lx, lz, tanEl); u.uK.value = K; u.uCap.value = cap;
      var hacer = function (P, A, D, I, mat, orden, Lz, Fz) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
        g.setAttribute('aPuerta', new THREE.Float32BufferAttribute(A, 4));
        g.setAttribute('aDim', new THREE.Float32BufferAttribute(D, 4));
        if (Lz) g.setAttribute('aLuz', new THREE.Float32BufferAttribute(Lz, 4));
        if (Lz) g.setAttribute('aFin', new THREE.Float32BufferAttribute(Fz && Fz.length ? Fz : new Array(P.length / 3).fill(0), 1));   /* 0 = sin límite (la mancha del piso no lo usa) */
        if (I) g.setIndex(I);
        g.computeBoundingSphere();
        var m = sinRaycast(new THREE.Mesh(g, mat)); m.renderOrder = orden; m.matrixAutoUpdate = false; m.frustumCulled = true;
        raiz.add(m); return m;
      };
      manchas = { astro: sol.tipo, luz: sol.luz || 0, piso: PP.length ? hacer(PP, PA, PD, null, matPiso, 2) : null, haz: HI.length ? hacer(HP, HA, HD, HI, matHaz, 6) : null, vent: [], hazV: [] };
      Object.keys(porTex).forEach(function (k) {
        var g = porTex[k], M = matsDe(g.tex);
        M.piso.uniforms.uGrueso.value = g.grueso;
        if (g.PP.length) manchas.vent.push(hacer(g.PP, g.PA, g.PD, null, M.piso, 2, g.PL));
        if (g.HI.length) { var h = hacer(g.HP, g.HA, g.HD, g.HI, M.haz, 6, g.HL, g.HF); manchas.vent.push(h); manchas.hazV.push(h); }
      });
      revisarManchas(true);
      /* detrás del tren: los sombreadores se preparan ya, así al voltear a una ventana no hay tirón */
      if (enCarga()) setTimeout(function () { try { precompilar(); } catch (e) {} }, 0);
      else if (!manchas.compilado) { manchas.compilado = true; luego(function () { try { precompilar(); } catch (e) {} }); }
    }
    function revisarManchas(soloColor) {
      var ahora = performance.now(), f = fase(), clave = f + ':' + clima.estado;
      if (!soloColor && (clave !== solClave || ahora - solT > 120000)) {                /* el sol avanza: cada 2 minutos */
        solClave = clave; solT = ahora;
        if (!armarManchas()) { solClave = ''; }                                          /* faltaba algo: se reintenta en medio segundo */
      }
      if (!manchas) return;
      var luna = manchas.astro === 'luna';
      var base = luna ? 0.11 * manchas.luz : f === 'amanecer' ? 0.3 : f === 'atardecer' ? 0.32 : f === 'dia' ? 0.24 : 0.2;
      var cielo = clima.lluvia > 0.05 ? 0 : 1 - 0.85 * Math.min(1, clima.nubes);
      var p = pos(), nube = p ? 1 - sombraNubeEn(p.x, p.z, tNubes) * (fuerzaNubes() > 0 ? 0.55 : 0) : 1;
      /* CALIDAD: alta = todo (luz fuerte, haces y sombras de columnas); media = más tenue y suave, haces apenas;
         baja = muy suave y difuminada, sin haces ni sombras de columnas (también es lo más ligero) */
      var nivelG = Gama.alMenos('alta') ? 'alta' : Gama.alMenos('media') ? 'media' : 'baja';
      var porNivel = nivelG === 'alta' ? 1 : nivelG === 'media' ? 0.55 : 0.3;
      /* dic. 2026: en Digital la luz del sol es la misma que en Antiguo (color e intensidad reales); antes era aqua y más
         tenue, y no coincidía con el sol de afuera ni se veía real */
      var k = base * cielo * nube * porNivel, ver = k > 0.004 && on('manchasSol');
      if (manchas.piso) manchas.piso.visible = ver;
      var verHaz = ver && on('haces') && nivelG !== 'baja' && holgada() && !sinAdornos();
      manchas.vent.forEach(function (m) { m.visible = manchas.hazV.indexOf(m) >= 0 ? verHaz : ver; });
      var col = luna ? '#b9cbff' : f === 'amanecer' ? '#ffcf8a' : f === 'atardecer' ? '#ff9f55' : '#fff1d0', u = uniformesSol();
      u.uColor.value.set(col).multiplyScalar(k * 4.6);                                  /* el piso se aclara ~2 veces con sol de día, como la luz de verdad */
      u.uColorH.value.set(col).multiplyScalar(0.7);
      u.uDens.value = 0.5 * (k / porNivel) / K * (nivelG === 'alta' ? 1 : 0.3);        /* media: el haz apenas se nota */
      u.uSuave.value = nivelG === 'alta' ? 1 : nivelG === 'media' ? 1.8 : 2.6;
      u.uHayOcc.value = occ && nivelG !== 'baja' ? 1 : 0;
      if (manchas.haz) manchas.haz.visible = verHaz;
    }

    /* ==================================================================
       5. BRUMA DE LA MAÑANA: muy baja, entra por los arcos y se va con el día
       ================================================================== */
    var bruma = null;
    function crearBruma() {
      if (!mapa) return;
      var capas = Gama.nivel() === 'alta' ? 2 : 1, alturas = [0.15, 0.5], L = [];
      var geo = new THREE.PlaneGeometry(44 * K, 44 * K); geo.rotateX(-Math.PI / 2);
      for (var i = 0; i < capas; i++) {
        var mat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, fog: false,
          uniforms: { uRuido: { value: crearRuido().tex }, uMask: { value: mapa.tex }, uMin: { value: mapa.uMin }, uTam: { value: mapa.uTam }, uT: { value: 0 }, uEsc: { value: 1 / (14 * K) }, uDens: { value: 0 }, uCapa: { value: i }, uColor: { value: new THREE.Color('#ece6e2') } },
          vertexShader: ['varying vec2 vW;', 'varying vec2 vUv;', 'void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }'].join('\n'),
          fragmentShader: [
            'uniform sampler2D uRuido;', 'uniform float uT, uEsc, uDens, uCapa;', 'uniform vec3 uColor;', 'varying vec2 vW;', 'varying vec2 vUv;', GLSL_MASCARA,
            'void main() {',
            '  vec2 p = vW * uEsc + vec2(uT * 0.006, uT * 0.004) + uCapa * 0.31;',
            '  float n = texture2D(uRuido, p).r * 0.6 + texture2D(uRuido, p * 2.7 + 0.5).r * 0.4;',
            '  float orilla = 1.0 - smoothstep(0.32, 0.5, length(vUv - 0.5));',
            '  float a = smoothstep(0.3, 0.8, n) * uDens * mascara(vW).g * orilla;',
            '  if (a < 0.004) discard;',
            '  gl_FragColor = vec4(uColor, a);',
            '}'].join('\n')
        });
        var m = sinRaycast(new THREE.Mesh(geo, mat));
        m.renderOrder = 5; m.visible = false; m.userData.alto = alturas[i] * K;
        raiz.add(m); L.push(m);
      }
      bruma = { capas: L, ux: 1e9, uz: 1e9 };
    }
    function densidadBruma() {
      if (!on('bruma') || sinAdornos()) return 0;
      var f = fase(), d = new Date(), h = d.getHours() + d.getMinutes() / 60, dens = 0;
      var q = (window.location.search.match(/[?&]bruma=([0-9.]+)/) || [])[1]; if (q) return Math.min(1, +q);
      if (f === 'amanecer') dens = 0.5;
      else if (f === 'dia' && h >= 8 && h < 9.5) dens = 0.5 * (9.5 - h) / 1.5;      /* se va despacio con el sol */
      if (clima.niebla) dens = Math.max(dens, clima.niebla * (f === 'noche' ? 0.55 : 0.9));
      if (clima.lluvia > 0.3) dens = Math.max(dens, 0.16);
      return dens;
    }
    function revisarBruma() {
      if (!bruma) return;
      var dens = densidadBruma(), p = pos(), f = fase();
      if (dens > 0 && p && mapa && distAbierto(p.x, p.z) > 7 * K) dens = 0;          /* lejos de todo arco no se alcanza a ver: ni se dibuja */
      var col = digital() ? '#b8fff6' : f === 'amanecer' ? '#f1e2dc' : f === 'atardecer' ? '#e8cfc0' : f === 'noche' ? '#7f8aa8' : '#e9edf0';
      var mover = p && Math.hypot(p.x - bruma.ux, p.z - bruma.uz) > 4 * K;
      if (mover) { bruma.ux = Math.round(p.x / (4 * K)) * 4 * K; bruma.uz = Math.round(p.z / (4 * K)) * 4 * K; }
      var holga = holgada();
      bruma.capas.forEach(function (m, i) {
        m.visible = dens > 0.01 && (i === 0 || holga);                   /* si la sala va justa, una sola capa */
        if (!m.visible) return;
        var u = m.material.uniforms;
        u.uDens.value = dens * (1 - i * 0.22) * (digital() ? 0.7 : 1); u.uColor.value.set(col);
        if (mover || m.position.y === 0) {
          var yb = sueloEn(bruma.ux, bruma.uz);
          m.position.set(bruma.ux, yb + m.userData.alto, bruma.uz); m.updateMatrix();
        }
      });
    }

    /* ==================================================================
       6. SOMBRAS DE CONTACTO: oscurecen apenas el piso al pie de muros, vitrinas y bases
       (una sola imagen sobre todo el piso, sacada del plano de caminar: una sola llamada de dibujo)
       ================================================================== */
    var contacto = null;
    function armarContacto() {
      var R = rej(); if (!R || !on('sombrasContacto')) return false;
      var r = R.rej, W = r.W, H = r.H, G = R.G;
      if (W * H > 1200000) return false;
      var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      /* dic. 2026, más fina: caída suave (curva en S, como la luz rebotada de verdad), un poco más de alcance y dos
         pasadas de desenfoque para quitar el escalonado de las casillas. Se calcula UNA vez: no cuesta al caminar. */
      var c = cv.getContext('2d'), img = c.createImageData(W, H), d = img.data, alcance = 0.62 * K, max = 0.42, piso0 = mapa ? sueloEn(pos().x, pos().z) : PISO;
      var A = new Float32Array(W * H), B = new Float32Array(W * H), vale = new Uint8Array(W * H);
      for (var iz = 0; iz < H; iz++) for (var ix = 0; ix < W; ix++) {
        var i = iz * W + ix, a;
        if (r.lleno[i]) a = max;
        else { var t = Math.max(0, 1 - r.dm[i] / alcance); t = t * t * (3 - 2 * t); a = Math.pow(t, 1.35) * max; }
        vale[i] = 1;
        if (a > 0.004 && mapa) {                                            /* solo en el piso principal (nunca flota sobre un desnivel) */
          var ys = sueloEn(r.x0 + (ix + 0.5) * G, r.z0 + (iz + 0.5) * G);
          if (Math.abs(ys - piso0) > 0.08 * K) { a = 0; vale[i] = 0; }
        }
        A[i] = a;
      }
      for (var pasada = 0; pasada < 2; pasada++) {
        for (iz = 0; iz < H; iz++) for (ix = 0; ix < W; ix++) {           /* horizontal */
          i = iz * W + ix; var sum = A[i] * 2, cnt = 2;
          if (ix > 0) { sum += A[i - 1]; cnt++; } if (ix < W - 1) { sum += A[i + 1]; cnt++; }
          B[i] = sum / cnt;
        }
        for (iz = 0; iz < H; iz++) for (ix = 0; ix < W; ix++) {           /* vertical */
          i = iz * W + ix; sum = B[i] * 2; cnt = 2;
          if (iz > 0) { sum += B[i - W]; cnt++; } if (iz < H - 1) { sum += B[i + W]; cnt++; }
          A[i] = vale[i] ? (r.lleno[i] ? max : sum / cnt) : 0;
        }
      }
      for (i = 0; i < W * H; i++) d[i * 4 + 3] = Math.round(Math.min(1, A[i]) * 255);
      contacto = { cv: cv, img: img, W: W, H: H, piso: piso0, modo: '' };
      var tex = new THREE.CanvasTexture(cv); tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false; tex.colorSpace = THREE.SRGBColorSpace;
      contacto.tex = tex; pintarContacto();
      /* RENDIMIENTO: en vez de un plano sobre todo el piso (la tarjeta pintaba toda la pantalla de más),
         solo franjas donde de verdad hay sombra: unas cuantas tiras junto a muros y vitrinas */
      var P = [], UV = [], y = piso0 + 0.006 * K, anchoT = W * G, altoT = H * G;
      for (iz = 0; iz < H; iz++) {
        var ini = -1;
        for (ix = 0; ix <= W; ix++) {
          var con = ix < W && (d[(iz * W + ix) * 4 + 3] > 2 || (ix > 0 && d[(iz * W + ix - 1) * 4 + 3] > 2) || (ix < W - 1 && d[(iz * W + ix + 1) * 4 + 3] > 2) ||
            (iz > 0 && d[((iz - 1) * W + ix) * 4 + 3] > 2) || (iz < H - 1 && d[((iz + 1) * W + ix) * 4 + 3] > 2));
          if (con && ini < 0) ini = ix;
          if (!con && ini >= 0) {
            var xa = r.x0 + ini * G, xb = r.x0 + ix * G, za = r.z0 + iz * G, zb = za + G;
            var ua = ini * G / anchoT, ub = ix * G / anchoT, va = 1 - iz * G / altoT, vb = 1 - (iz + 1) * G / altoT;
            P.push(xa, y, za, xa, y, zb, xb, y, zb, xa, y, za, xb, y, zb, xb, y, za);
            UV.push(ua, va, ua, vb, ub, vb, ua, va, ub, vb, ub, va);
            ini = -1;
          }
        }
      }
      if (!P.length) return false;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
      geo.computeBoundingSphere();
      var mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false, fog: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -4 });
      var m = sinRaycast(new THREE.Mesh(geo, mat));
      m.renderOrder = 1; m.matrixAutoUpdate = false;
      raiz.add(m);
      contacto.malla = m; contacto.tex = tex;
      return true;
    }
    /* la sombra de contacto sigue a la luz: marcada con sol de mediodía, más tenue con nubes, lluvia o de noche
       (solo cambia la opacidad del material: no se vuelve a pintar nada) */
    function tonoContacto() {
      if (!contacto || !contacto.malla) return;
      var f = fase(), op = f === 'noche' ? 0.72 : f === 'amanecer' || f === 'atardecer' ? 0.85 : 1;
      op *= 1 - 0.18 * Math.min(1, clima.nubes || 0) - 0.08 * Math.min(1, clima.lluvia || 0);
      contacto.malla.material.opacity = Math.max(0.5, op);
    }
    function pintarContacto() {
      if (!contacto) return;
      var modo = digital() ? 'd' : 'a';
      if (contacto.modo === modo) return;
      contacto.modo = modo;
      var rgb = digital() ? [0, 18, 26] : [26, 16, 8], d = contacto.img.data;
      for (var i = 0; i < d.length; i += 4) { d[i] = rgb[0]; d[i + 1] = rgb[1]; d[i + 2] = rgb[2]; }
      contacto.cv.getContext('2d').putImageData(contacto.img, 0, 0);
      if (contacto.tex) contacto.tex.needsUpdate = true;
    }
    /* sombra redonda y suave para lo que pone el entorno (bancas, gato) */
    var texMancha = null;
    function manchaSombra(w, l, x, y, z, yaw) {
      if (!texMancha) {
        var cv = document.createElement('canvas'); cv.width = cv.height = 64;
        var c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
        g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(0.55, 'rgba(0,0,0,0.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g; c.fillRect(0, 0, 64, 64);
        texMancha = texturaCanvas(cv);
      }
      var geo = new THREE.PlaneGeometry(w, l); geo.rotateX(-Math.PI / 2);
      var m = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texMancha, transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 })));
      m.position.set(x, y + 0.008 * K, z); m.rotation.y = yaw || 0; m.renderOrder = 1;
      m.matrixAutoUpdate = false; m.updateMatrix();
      return m;
    }

    /* ==================================================================
       7. GOLONDRINAS: su nido de lodo en una viga cerca de una puerta. De día salen por el arco,
       dan vueltas arriba del edificio y regresan; de noche (o con lluvia fuerte) duermen.
       Vuelan por arriba de los cuadros y su camino se revisa contra los muros.
       ================================================================== */
    var aves = null, uniAve = { uT: { value: 0 } };
    function topesCuadros() {
      return (Museo.obras || []).map(function (el) {
        if (!el || !el.object3D) return null;
        el.object3D.getWorldPosition(V1);
        var c = el.__obra && el.__obra.caja, h = c && c.h ? c.h : (CONFIG.altoMax || 1.6) + 0.7;
        return { x: V1.x, z: V1.z, top: V1.y + h / 2 };
      }).filter(Boolean);
    }
    function frenteACuadro(a, b, topes) {
      for (var k = 0; k <= 8; k++) {
        var u = k / 8, x = a.x + (b.x - a.x) * u, y = a.y + (b.y - a.y) * u, z = a.z + (b.z - a.z) * u;
        for (var i = 0; i < topes.length; i++) if (Math.hypot(x - topes[i].x, z - topes[i].z) < 2.2 * K && y < topes[i].top + 0.3 * K) return true;
      }
      return false;
    }
    function choca(a, b) {
      var dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, L = Math.sqrt(dx * dx + dy * dy + dz * dz);
      return L > 0.01 && !!rayo(a.x, a.y, a.z, dx, dy, dz, L);
    }
    function caminoAve(c, topes) {
      var p = c.p, h = rayo(p.x, PISO + 1.0 * K, p.z, 0, 1, 0, 12 * K), dintel = h ? h.point.y : PISO + 3 * K;
      var yPuerta = Math.min(dintel - 0.35 * K, c.y - 0.1 * K);
      if (yPuerta < PISO + 1.4 * K) return null;                        /* puerta muy baja: pasarían a la altura de la gente */
      var A = new THREE.Vector3(c.x, c.y - 0.12 * K, c.z);
      var B = new THREE.Vector3(p.x - p.ox * 0.9 * K, yPuerta, p.z - p.oz * 0.9 * K);
      var C = new THREE.Vector3(p.x + p.ox * 0.9 * K, yPuerta + 0.1 * K, p.z + p.oz * 0.9 * K);
      var alto = Math.max(mapa.techoMax + 2.2 * K, yPuerta + 3 * K);
      var D = new THREE.Vector3(p.x + p.ox * 6 * K, alto, p.z + p.oz * 6 * K);
      if (choca(A, B) || choca(B, C) || frenteACuadro(A, B, topes) || frenteACuadro(B, C, topes)) return null;
      var medio = A.clone().lerp(B, 0.5); medio.y = Math.max(medio.y, Math.min(A.y, B.y + 0.6 * K));
      return { curva: new THREE.CatmullRomCurve3([A, medio, B, C, D], false, 'centripetal'), cx: D.x + p.ox * 5 * K, cz: D.z + p.oz * 5 * K, cy: alto, r: 5 * K, ox: p.ox, oz: p.oz, bob: 0.4 * K };
    }
    /* Salas cerradas (sin puerta al aire libre): las golondrinas dan vueltas dentro del salón más amplio,
       por arriba de los cuadros y por debajo de las vigas, sin acercarse a los muros. */
    function caminoInterior(c, topes) {
      var R = rej(); if (!R) return null;
      var r = R.rej, mejor = -1, dmMax = 0;
      for (var i = 0; i < r.N; i += 3) {
        if (r.lleno[i] || r.dm[i] <= dmMax) continue;
        var x = R.cx(i), z = R.cz(i);
        if (Math.hypot(x - c.x, z - c.z) > 12 * K || abierto(x, z)) continue;
        dmMax = r.dm[i]; mejor = i;
      }
      if (mejor < 0) return null;
      var cx = R.cx(mejor), cz = R.cz(mejor), radio = Math.min(dmMax - 0.9 * K, 5 * K);
      if (radio < 1.8 * K) return null;
      var techo = techoEn(cx, cz), alto = Math.min(c.y - 0.3 * K, techo - 0.6 * K), piso = Math.max.apply(null, topes.filter(function (t) { return Math.hypot(t.x - cx, t.z - cz) < radio + 2.5 * K; }).map(function (t) { return t.top; }).concat([PISO + 1.6 * K])) + 0.35 * K;
      if (alto < piso) return null;                                    /* no hay lugar entre los cuadros y el techo */
      var y = (alto + piso) / 2;
      var A = new THREE.Vector3(c.x, c.y - 0.12 * K, c.z), ang = Math.atan2(c.z - cz, c.x - cx);
      var D = new THREE.Vector3(cx + Math.cos(ang) * radio, y, cz + Math.sin(ang) * radio);
      var medio = A.clone().lerp(D, 0.5); medio.y = Math.max(medio.y, y);
      if (choca(A, medio) || choca(medio, D) || frenteACuadro(A, D, topes)) return null;
      /* la vuelta entera tampoco toca muros */
      for (var k = 0; k < 12; k++) {
        var a1 = k / 12 * 6.2832, a2 = (k + 1) / 12 * 6.2832;
        if (choca(new THREE.Vector3(cx + Math.cos(a1) * radio, y, cz + Math.sin(a1) * radio), new THREE.Vector3(cx + Math.cos(a2) * radio, y, cz + Math.sin(a2) * radio))) return null;
      }
      return { curva: new THREE.CatmullRomCurve3([A, medio, D], false, 'centripetal'), cx: cx, cz: cz, cy: y, r: radio, ox: Math.cos(ang), oz: Math.sin(ang), interior: true, bob: Math.min(0.4 * K, (alto - piso) / 2) };
    }
    function geoAve() {
      var Kc = new S3D.Maqueta._Constructor(), lomo = col('#1c2a44'), pecho = col('#efe6d6'), cuello = col('#a5452e');
      Kc.guardar().escalar(0.1, 0.085, 0.3).esfera(1, 6, 4, lomo).soltar();
      Kc.guardar().mover(0, -0.03, 0.02).escalar(0.085, 0.055, 0.22).esfera(1, 6, 4, pecho).soltar();
      Kc.en(0, 0.02, 0.28, 0, function () { this.esfera(0.07, 6, 4, lomo); });
      Kc.en(0, -0.02, 0.33, 0, function () { this.esfera(0.035, 5, 3, cuello); });
      [-1, 1].forEach(function (s) {
        Kc.tri([s * 0.07, 0.02, 0.12], [s * 0.6, 0, -0.1], [s * 0.07, 0.02, -0.08], lomo);
        Kc.tri([s * 0.07, 0.02, -0.08], [s * 0.6, 0, -0.1], [s * 0.48, 0, -0.18], lomo);
        Kc.tri([0, 0, -0.24], [s * 0.13, 0, -0.62], [s * 0.035, 0, -0.3], lomo);       /* cola en tijera */
      });
      var g = new THREE.BufferGeometry(), P = Kc.pos, ala = new Float32Array(P.length / 3);
      for (var i = 0; i < ala.length; i++) { var x = Math.abs(P[i * 3]), z = P[i * 3 + 2]; ala[i] = z < -0.2 ? 0 : Math.max(0, (x - 0.07) / 0.53); }
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Kc.col, 3));
      g.setAttribute('aAla', new THREE.BufferAttribute(ala, 1));
      g.computeVertexNormals(); g.computeBoundingSphere();
      return g;
    }
    function armarAves() {
      if (aves || !on('golondrinas') || !mapa || !Huellas.vigas) return;
      var V = Huellas.vigas() || [], P = puertas(); if (!V.length) return;
      var cuantos = Gama.nivel() === 'alta' ? 3 : Gama.nivel() === 'media' ? 2 : 1, cand = [], topes = topesCuadros();
      V.forEach(function (vg, vi) {
        if (vg.t1 - vg.t0 < 2 * K) return;
        [vg.t0 + 0.6 * K, vg.t1 - 0.6 * K].forEach(function (t) {
          var nx = vg.x + vg.dx * t, nz = vg.z + vg.dz * t;
          if (abierto(nx, nz)) return;                                  /* el nido va bajo techo */
          var mejor = null, dmin = 16 * K;
          P.forEach(function (p) { var d = Math.hypot(p.x - nx, p.z - nz); if (d < dmin && d > 2 * K && p.ancho >= 0.9 * K) { dmin = d; mejor = p; } });
          cand.push({ vi: vi, x: nx, y: vg.y - 0.05 * K, z: nz, p: mejor, d: mejor ? dmin : 99 * K });
        });
      });
      cand.sort(function (a, b) { return a.d - b.d; });
      var nidos = [], pruebas = 0;
      for (var i = 0; i < cand.length && nidos.length < cuantos && pruebas < 24; i++) {
        var c = cand[i];
        if (nidos.some(function (n) { return n.vi === c.vi || Math.hypot(n.x - c.x, n.z - c.z) < 8 * K; })) continue;
        pruebas++;
        var cam = (c.p && caminoAve(c, topes)) || caminoInterior(c, topes);
        if (cam) { c.cam = cam; nidos.push(c); }
      }
      if (!nidos.length) return;
      /* los nidos de lodo (una sola pieza) */
      var Kc = new S3D.Maqueta._Constructor(), barro = col('#7a5a3c'), barro2 = col('#5f4430');
      nidos.forEach(function (n) {
        Kc.guardar().mover(n.x, n.y - 0.07 * K, n.z).escalar(K, K, K);
        Kc.guardar().escalar(1, 0.62, 1).esfera(0.1, 8, 6, barro).soltar();
        for (var k = 0; k < 6; k++) { var a = k / 6 * 6.2832; Kc.en(Math.cos(a) * 0.085, -0.01 + (k % 2) * 0.02, Math.sin(a) * 0.085, 0, function () { this.esfera(0.028, 5, 3, barro2); }); }
        Kc.soltar();
      });
      var nidoMalla = malla(Kc); nidoMalla.matrixAutoUpdate = false; raiz.add(nidoMalla);
      /* las aves: una sola pieza repetida; las alas aletean en la tarjeta de video */
      var n = nidos.length * 2, geo = geoAve(), iAla = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2);
      iAla.setUsage(THREE.DynamicDrawUsage); geo.setAttribute('iAla', iAla);
      var mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      mat.onBeforeCompile = function (sh) {
        sh.uniforms.uT = uniAve.uT;
        sh.vertexShader = 'attribute float aAla;\nattribute vec2 iAla;\nuniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed.y += aAla * iAla.y * sin(uT * 19.0 + iAla.x);');
      };
      mat.customProgramCacheKey = function () { return 'mm-golondrina'; };
      var im = sinRaycast(new THREE.InstancedMesh(geo, mat, n));
      im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.frustumCulled = false;
      raiz.add(im);
      var lista = [];
      nidos.forEach(function (nd, k) {
        nd.largo = nd.cam.curva.getLength();
        var fin = nd.cam.curva.points[nd.cam.curva.points.length - 1];
        nd.ang0 = Math.atan2(fin.z - nd.cam.cz, fin.x - nd.cam.cx);
        for (var j = 0; j < 2; j++) lista.push({ nido: nd, j: j, estado: 'nido', t: 3 + Math.random() * 10 + j * 4, u: 0, ang: 0, giro: Math.random() < 0.5 ? 1 : -1, fase: Math.random() * 6.28 });
      });
      aves = { malla: im, nidos: nidos, lista: lista, iAla: iAla, nidoMalla: nidoMalla, quietas: false };
      pasoAves(16, seg(), true);
    }
    function poseAve(b, s) {
      var nd = b.nido, cam = nd.cam, amp = 0, esc = 0.26 * K;
      if (b.estado === 'nido') {
        var lado = b.j ? 0.06 * K : -0.06 * K;
        V1.set(nd.x - cam.oz * lado, nd.y - 0.02 * K, nd.z + cam.ox * lado);
        V2.set(V1.x + cam.ox, V1.y, V1.z + cam.oz);
        esc = 0.2 * K;
      } else if (b.estado === 'gira') {
        V1.set(cam.cx + Math.cos(b.ang) * cam.r, cam.cy + Math.sin(b.ang * 2 + b.fase) * cam.bob, cam.cz + Math.sin(b.ang) * cam.r);
        V2.set(cam.cx + Math.cos(b.ang + 0.2 * b.giro) * cam.r, V1.y, cam.cz + Math.sin(b.ang + 0.2 * b.giro) * cam.r);
        amp = 0.18 + 0.22 * Math.max(0, Math.sin(s * 0.9 + b.fase));       /* aletea y planea */
      } else {
        var u = Math.max(0, Math.min(1, b.u)), e = u * u * (3 - 2 * u);
        cam.curva.getPointAt(e, V1); cam.curva.getTangentAt(e, V2);
        if (b.estado === 'entra') V2.negate();
        V2.add(V1);
        amp = 0.45;
      }
      var k = aves.lista.indexOf(b);
      Q1.setFromRotationMatrix(M1.lookAt(V2, V1, ARRIBA));
      aves.malla.setMatrixAt(k, M1.compose(V1, Q1, S1.set(esc, esc, esc)));
      aves.iAla.setXY(k, b.fase, amp);
    }
    function pasoAves(dt, s, forzar) {
      if (!aves) return false;
      var ver = on('golondrinas') && !sinAdornos();
      aves.malla.visible = aves.nidoMalla.visible = ver;
      if (!ver) return false;
      uniAve.uT.value = anim() ? s : 0;
      var duerme = fase() === 'noche' || clima.lluvia > 0.4 || anim() === 0, quietas = true, seg1 = dt / 1000, vel = 6 * K;
      for (var i = 0; i < aves.lista.length; i++) {
        var b = aves.lista[i], nd = b.nido;
        if (b.estado === 'nido') {
          if (!duerme) { b.t -= seg1; if (b.t <= 0) { b.estado = 'sale'; b.u = 0; b.dur = nd.largo / vel; trinar(nd.x, nd.z); } }
        } else if (b.estado === 'sale') {
          b.u += seg1 / b.dur;
          if (b.u >= 1) { b.estado = 'gira'; b.ang = nd.ang0; b.t = duerme ? 0 : 5 + Math.random() * 8; b.recorrido = 0; }
        } else if (b.estado === 'gira') {
          var da = seg1 * vel / nd.cam.r; b.ang += da * b.giro; b.recorrido += da; b.t -= seg1;
          if ((b.t <= 0 || duerme) && b.recorrido > 1.5) {
            var dif = Math.atan2(Math.sin(b.ang - nd.ang0), Math.cos(b.ang - nd.ang0));
            if (Math.abs(dif) < 0.25) { b.estado = 'entra'; b.u = 1; b.dur = nd.largo / vel; }
          }
        } else if (b.estado === 'entra') {
          b.u -= seg1 / b.dur;
          if (b.u <= 0) { b.estado = 'nido'; b.t = (anim() === 1 ? 30 : 10) + Math.random() * 16; trinar(nd.x, nd.z); }
        }
        if (b.estado !== 'nido') quietas = false;
      }
      if (quietas && aves.quietas && !forzar) return false;                 /* todas en su nido: nada que mover */
      aves.quietas = quietas;
      for (var k = 0; k < aves.lista.length; k++) poseAve(aves.lista[k], s);
      aves.malla.instanceMatrix.needsUpdate = true; aves.iAla.needsUpdate = true;
      return false;
    }
    function revisarAves() { /* las aves se mueven en pasoAves; aquí no hay nada más que revisar */ }
    function trinar(x, z) {
      var n = Sonido.nucleo && Sonido.nucleo(), p = pos(); if (!n || !p || !on('sonidosEdificio')) return;
      var d = Math.hypot(x - p.x, z - p.z); if (d > 14 * K || !turnoDe('pajaro', 0.9, 0)) return;
      var ctx = n.ctx, t = ctx.currentTime + 0.02, vol = 0.095 * Math.pow(1 - d / (14 * K), 1.2), g = desde(n, x, z, 0.3, 14, 'golondrinas'), k = 6 + Math.floor(Math.random() * 8);
      /* la golondrina "platica": notitas cortas, quebradas, que suben y bajan sin orden */
      var o = ctx.createOscillator(), e = ctx.createGain(), fm = ctx.createOscillator(), fmG = ctx.createGain();
      o.type = 'sine'; fm.frequency.value = 90 + Math.random() * 60; fmG.gain.value = 260; fm.connect(fmG); fmG.connect(o.frequency);
      e.gain.value = 0.0001; o.connect(e); e.connect(g);
      var tt = t;
      for (var i = 0; i < k; i++) {
        var f0 = 2800 + Math.random() * 2400, dur = 0.03 + Math.random() * 0.05;
        o.frequency.setValueAtTime(f0, tt); o.frequency.linearRampToValueAtTime(f0 * (0.8 + Math.random() * 0.5), tt + dur);
        e.gain.setValueAtTime(0.0001, tt); e.gain.exponentialRampToValueAtTime(vol * (0.5 + Math.random() * 0.5), tt + 0.006); e.gain.exponentialRampToValueAtTime(0.0001, tt + dur);
        tt += dur + 0.01 + Math.random() * 0.05;
      }
      o.start(t); fm.start(t); o.stop(tt + 0.05); fm.stop(tt + 0.05);
    }

    /* ==================================================================
       8. EL GATO DE LA CASA: duerme hecho bolita en un rincón libre. Si te acercas levanta la
       cabeza, te mira y ronronea; de vez en cuando, cuando no lo ves, cambia de rincón.
       ================================================================== */
    var gato = null, ronron = null;
    /* dic. 2026: EL GATO, mejorado. Gato atigrado hecho rosca: orejas con su parte rosa, cachetes, hocico blanco,
       bigotes, ojos verdes con la pupila de rendija y la cola enroscada con la punta que se mueve.
       · Dormido: cabeza recargada, ojos cerrados, respira lento y a ratos le tiembla una oreja; la punta de la cola
         apenas se mece.
       · Si te acercas: abre los ojos poco a poco, levanta la cabeza y te sigue con la mirada; las orejas giran hacia
         ti; parpadea; si estás muy cerca te hace el «parpadeo lento» (cariño de gato); a veces bosteza al despertar;
         la punta de la cola se mueve más. */
    function armarGato(lugares) {
      if (gato || !lugares.length) return;
      var pelo = col('#b97a43'), raya = col('#7c4b25'), blanco = col('#eee3d0'), nariz = col('#c98476'), rosa = col('#d9a090');
      var Kc = new S3D.Maqueta._Constructor(), k;
      Kc.guardar().mover(0, 0.09, 0).escalar(0.16, 0.105, 0.23).esfera(1, 10, 7, pelo).soltar();                     /* cuerpo en rosca */
      Kc.guardar().mover(-0.055, 0.1, -0.08).escalar(0.125, 0.1, 0.125).esfera(1, 8, 6, pelo).soltar();               /* cadera */
      [-0.13, -0.06, 0.01, 0.08].forEach(function (z, i) { Kc.guardar().mover(0, 0.104 - i * 0.002, z).escalar(0.163, 0.094, 0.026).esfera(1, 8, 4, raya, true).soltar(); });   /* rayas */
      Kc.guardar().mover(0.02, 0.07, 0.17).escalar(0.09, 0.066, 0.06).esfera(1, 7, 5, blanco).soltar();               /* pecho blanco */
      [-0.04, 0.045].forEach(function (x) { Kc.guardar().mover(x, 0.024, 0.205).escalar(0.031, 0.023, 0.058).esfera(1, 6, 4, blanco).soltar(); });   /* patitas recogidas */
      /* cola enroscada alrededor (la base); la punta va aparte para que se mueva */
      var pts = [];
      for (k = 0; k <= 7; k++) { var a = -1.9 + k * 0.42; pts.push([Math.sin(a) * 0.2, 0.035 + k * 0.003, Math.cos(a) * 0.23]); }
      for (k = 0; k < 5; k++) {
        var p0 = pts[k], p1 = pts[k + 1], dx = p1[0] - p0[0], dz = p1[2] - p0[2], l = Math.hypot(dx, dz);
        Kc.guardar().mover((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, (p0[2] + p1[2]) / 2).girarY(Math.atan2(dx, dz)).girarX(Math.PI / 2)
          .cilindro(0.026 - k * 0.0015, 0.027 - k * 0.0015, l + 0.012, 6, k % 2 ? raya : pelo).soltar();
      }
      var cuerpo = malla(Kc);
      /* punta de la cola: dos tramos, con su pivote al final de la base */
      var Kt = new S3D.Maqueta._Constructor(), b0 = pts[5];
      for (k = 5; k < 7; k++) {
        var q0 = pts[k], q1 = pts[k + 1], ddx = q1[0] - q0[0], ddz = q1[2] - q0[2], ll = Math.hypot(ddx, ddz);
        Kt.guardar().mover((q0[0] + q1[0]) / 2 - b0[0], (q0[1] + q1[1]) / 2 - b0[1], (q0[2] + q1[2]) / 2 - b0[2]).girarY(Math.atan2(ddx, ddz)).girarX(Math.PI / 2)
          .cilindro(0.019 - (k - 5) * 0.003, 0.02 - (k - 5) * 0.003, ll + 0.012, 6, k === 6 ? raya : pelo).soltar();
      }
      var colaP = new THREE.Group(); colaP.position.set(b0[0], b0[1], b0[2]); colaP.add(malla(Kt));
      /* cabeza */
      var Kh = new S3D.Maqueta._Constructor();
      Kh.guardar().escalar(1.05, 0.92, 0.95).esfera(0.072, 10, 7, pelo).soltar();
      [-1, 1].forEach(function (sd) { Kh.guardar().mover(sd * 0.036, -0.02, 0.035).esfera(0.032, 6, 5, pelo).soltar(); });   /* cachetes */
      Kh.en(0, -0.026, 0.056, 0, function () { this.escalar(1, 0.65, 0.78).esfera(0.035, 7, 5, blanco); });              /* hocico */
      Kh.en(0, -0.006, 0.077, 0, function () { this.escalar(1.2, 0.8, 0.8).esfera(0.009, 5, 3, nariz); });
      [-0.012, 0, 0.012].forEach(function (x) { Kh.guardar().mover(x, 0.05, 0.04).escalar(0.006, 0.022, 0.01).esfera(1, 4, 3, raya).soltar(); });   /* la «M» de la frente */
      [-1, 1].forEach(function (sd) {                                                                                     /* bigotes */
        [0.004, -0.006].forEach(function (dy, j) {
          var ax = sd * 0.026, ay = -0.022 + dy, az = 0.07, bx = sd * 0.1, by = ay + (j ? -0.012 : 0.006), bz = 0.075;
          var L = Math.hypot(bx - ax, by - ay, bz - az);
          Kh.guardar().mover((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2).girarY(Math.atan2(bx - ax, bz - az)).girarX(Math.PI / 2 - Math.asin((by - ay) / L))
            .cilindro(0.0014, 0.0014, L, 3, blanco).soltar();
        });
      });
      var cabeza = malla(Kh), piv = new THREE.Group(), g = new THREE.Group();
      piv.add(cabeza);
      /* orejas (cada una gira sola) */
      var orejas = [-1, 1].map(function (sd) {
        var Ko = new S3D.Maqueta._Constructor();
        Ko.guardar().mover(0, 0.025, 0).cilindro(0, 0.029, 0.056, 4, pelo).soltar();
        Ko.guardar().mover(0, 0.022, 0.009).escalar(1, 1, 0.5).cilindro(0, 0.019, 0.04, 4, rosa).soltar();
        var o = new THREE.Group(); o.position.set(sd * 0.042, 0.05, -0.005); o.rotation.z = -sd * 0.32; o.add(malla(Ko)); o.userData.lado = sd; piv.add(o);
        return o;
      });
      /* ojos (se cierran escalándolos en alto): verde con la pupila de rendija */
      var ojos = [-1, 1].map(function (sd) {
        var Ke = new S3D.Maqueta._Constructor();
        Ke.guardar().escalar(1, 0.72, 0.5).esfera(0.0135, 7, 5, col('#a9b84a')).soltar();
        Ke.guardar().mover(0, 0, 0.0055).escalar(0.28, 0.9, 0.5).esfera(0.0125, 5, 4, col('#151210')).soltar();
        Ke.guardar().mover(0.004, 0.004, 0.008).esfera(0.0025, 4, 3, col('#f4efe6')).soltar();
        var e = new THREE.Group(); e.position.set(sd * 0.028, 0.012, 0.062); e.rotation.z = sd * 0.12; e.add(malla(Ke)); piv.add(e);
        return e;
      });
      /* boca para el bostezo (escondida) */
      var Kb = new S3D.Maqueta._Constructor();
      Kb.guardar().escalar(1, 1, 0.6).esfera(0.02, 6, 4, col('#7a3a3a')).soltar();
      Kb.guardar().mover(0, -0.006, 0.004).escalar(1, 0.5, 0.6).esfera(0.014, 5, 3, col('#d98a8a')).soltar();          /* lengüita */
      var boca = new THREE.Group(); boca.position.set(0, -0.042, 0.06); boca.scale.set(1, 0.001, 1); boca.add(malla(Kb)); piv.add(boca);
      piv.position.set(0.055, 0.118, 0.17); piv.rotation.x = 0.42;
      g.add(cuerpo); g.add(piv); g.add(colaP); g.scale.setScalar(K);
      var sombra = manchaSombra(0.62 * K, 0.7 * K, 0, 0, 0, 0);
      raiz.add(g); raiz.add(sombra);
      gato = { g: g, cuerpo: cuerpo, piv: piv, orejas: orejas, ojos: ojos, boca: boca, cola: colaP, sombra: sombra, lugares: lugares, i: -1,
        mudar: performance.now() + (240 + Math.random() * 180) * 1000, cerca: false, maullo: 0,
        abre: 0, parpadeo: 0, sigParp: 0, oreja: -1, tOreja: 0, sigOreja: performance.now() + 4000, bosteza: 0, despierto: false };
      ponerGato(Math.floor(Math.random() * lugares.length));
    }
    function ponerGato(i) {
      var L = gato.lugares[i]; gato.i = i;
      gato.g.position.set(L.x, L.y, L.z); gato.g.rotation.y = L.yaw + 0.7;
      gato.sombra.position.set(L.x, L.y + 0.008 * K, L.z); gato.sombra.rotation.y = L.yaw + 0.7; gato.sombra.updateMatrix();
      actividad(300);
    }
    function pasoGato(dt) {
      if (!gato) return false;
      var ver = on('gato') && !sinAdornos();
      gato.g.visible = gato.sombra.visible = ver;
      if (!ver) return false;
      var p = pos(); if (!p) return false;
      var G = gato, d = Math.hypot(p.x - G.g.position.x, p.z - G.g.position.z), A = anim(), ahora = performance.now(), t = seg();
      if (d > 30 * K) return false;
      var s = Math.min(dt, 100) / 1000, k = A ? 1 - Math.exp(-dt / 380) : 1;
      var cerca = d < 3.4 * K, muyCerca = d < 1.7 * K;
      /* despertar: abre los ojos poco a poco; al despertar a veces bosteza */
      if (cerca && !G.despierto) { G.despierto = true; if (A && Math.random() < 0.45) G.bosteza = ahora + 700; }
      if (!cerca && d > 4.2 * K) G.despierto = false;
      var rx = 0.42, ry = -0.15, rz = 0;
      if (G.despierto) {
        V1.copy(p); G.g.worldToLocal(V1);
        ry = Math.max(-0.9, Math.min(0.9, Math.atan2(V1.x - G.piv.position.x, V1.z - G.piv.position.z)));
        rx = -0.12; rz = Math.sin(t * 0.7) * 0.06;                                     /* ladea un poquito la cabeza */
      }
      /* bostezo: echa la cabeza atrás, cierra los ojos y abre la boca */
      var bz = 0;
      if (G.bosteza && ahora > G.bosteza) { var u = (ahora - G.bosteza) / 1600; if (u >= 1) G.bosteza = 0; else bz = Math.sin(Math.min(1, u * 1.3) * Math.PI); }
      rx -= 0.35 * bz;
      G.piv.rotation.x += (rx - G.piv.rotation.x) * k; G.piv.rotation.y += (ry - G.piv.rotation.y) * k; G.piv.rotation.z += (rz - G.piv.rotation.z) * k;
      G.boca.scale.y = Math.max(0.001, bz * 1.1);
      /* ojos: abiertos despierto (con parpadeos y el parpadeo lento si estás muy cerca), cerrados dormido */
      var abrirMeta = G.despierto ? 1 : 0.06;
      G.abre += (abrirMeta - G.abre) * (A ? 1 - Math.exp(-dt / (G.despierto ? 500 : 900)) : 1);
      var cierre = 0;
      if (G.despierto && A) {
        if (!G.sigParp) G.sigParp = ahora + 2500 + Math.random() * 3500;
        if (ahora > G.sigParp && !G.parpadeo) { G.parpadeo = ahora; G.lento = muyCerca && Math.random() < 0.6; }
        if (G.parpadeo) {
          var dur = G.lento ? 1700 : 180, x = (ahora - G.parpadeo) / dur;
          if (x >= 1) { G.parpadeo = 0; G.sigParp = ahora + 2500 + Math.random() * 4000; }
          else cierre = G.lento ? (x < 0.35 ? x / 0.35 : x < 0.6 ? 0.92 : 1 - (x - 0.6) / 0.4) * 0.92 : Math.sin(x * Math.PI);
        }
      }
      var ab = Math.max(0.05, G.abre * (1 - cierre) * (1 - 0.95 * bz));
      G.ojos.forEach(function (e) { e.scale.y = ab; });
      /* orejas: hacia ti si estás cerca; dormido, a ratos le tiembla una */
      G.orejas.forEach(function (o, i) {
        var sd = o.userData.lado, gy = G.despierto ? Math.max(-0.5, Math.min(0.5, (ry - G.piv.rotation.y) * 2 + ry * 0.4)) : 0, tw = 0;
        if (G.oreja === i) { var xo = (ahora - G.tOreja) / 260; if (xo >= 1) G.oreja = -1; else tw = Math.sin(xo * Math.PI * 2) * 0.45; }
        o.rotation.y += (gy - o.rotation.y) * k; o.rotation.z = -sd * 0.32 + tw * sd;
      });
      if (A && ahora > G.sigOreja) { G.oreja = Math.random() < 0.5 ? 0 : 1; G.tOreja = ahora; G.sigOreja = ahora + (G.despierto ? 3000 : 5000) + Math.random() * 6000; }
      /* punta de la cola: apenas se mece dormido, se mueve más despierto */
      G.cola.rotation.y = A ? Math.sin(t * (G.despierto ? 2.6 : 0.9)) * (G.despierto ? 0.5 : 0.18) + (G.despierto ? Math.sin(t * 7.3) * 0.08 : 0) : 0;
      G.cola.rotation.x = A && G.despierto ? -0.15 - 0.12 * Math.max(0, Math.sin(t * 1.3)) : 0;
      /* respira: dormido más lento y hondo */
      G.cuerpo.scale.y = A ? 1 + (G.despierto ? 0.02 : 0.032) * Math.sin(t * (G.despierto ? 1.6 : 1.0)) : 1;
      return (A && d < 12 * K) || Math.abs(G.abre - abrirMeta) > 0.01;   /* de cerca se anima; de lejos no pide cuadros */
    }
    function revisarGato(p) {
      if (!gato || !gato.g.visible) { paraRonron(); return; }
      var d = Math.hypot(p.x - gato.g.position.x, p.z - gato.g.position.z), ahora = performance.now();
      var n = Sonido.nucleo && Sonido.nucleo();
      if (n && d < 2.6 * K && on('sonidosEdificio')) {
        if (!ronron || ronron.ctx !== n.ctx) { paraRonron(); ronron = crearRonron(n); }
        var v = 0.15 * Math.pow(1 - d / (2.6 * K), 1.3) * volEntorno('gato') / 0.8, t = n.ctx.currentTime;
        ronron.g.gain.setTargetAtTime(v * 0.5, t, 0.4); ronron.lfoG.gain.setTargetAtTime(v * 0.5, t, 0.4);
        if (ronron.pan) ronron.pan.pan.setTargetAtTime(panDe(gato.g.position.x, gato.g.position.z), t, 0.3);
      } else paraRonron();
      /* un maullido suave al llegar, de vez en cuando */
      var cerca = d < 3.4 * K;
      if (cerca && !gato.cerca && ahora - gato.maullo > 120000 && Math.random() < 0.35) { gato.maullo = ahora; maullar(gato.g.position.x, gato.g.position.z); }
      gato.cerca = cerca;
      /* cambia de rincón cuando estás lejos y no lo estás viendo */
      if (ahora > gato.mudar && d > 15 * K && gato.lugares.length > 1) {
        var cam = camara();
        if (cam) {
          cam.getWorldPosition(V1); cam.getWorldDirection(V2);
          V3.copy(gato.g.position).sub(V1).normalize();
          if (V3.dot(V2) < 0.3) {
            var j = (gato.i + 1 + Math.floor(Math.random() * (gato.lugares.length - 1))) % gato.lugares.length, L = gato.lugares[j];
            V3.set(L.x, L.y, L.z).sub(V1);
            if (V3.length() > 15 * K && V3.normalize().dot(V2) < 0.3) ponerGato(j);
          }
        }
        gato.mudar = ahora + (240 + Math.random() * 180) * 1000;
      }
    }
    function crearRonron(n) {
      var ctx = n.ctx, s = ctx.createBufferSource(); s.buffer = n.ruido; s.loop = true; s.start(ctx.currentTime, Math.random());
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 120; bp.Q.value = 1.1;
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240;
      var g = ctx.createGain(); g.gain.value = 0;
      var lfo = ctx.createOscillator(), lfoG = ctx.createGain(); lfo.type = 'sine'; lfo.frequency.value = 24; lfoG.gain.value = 0; lfo.connect(lfoG); lfoG.connect(g.gain); lfo.start();
      var r = { ctx: ctx, s: s, lfo: lfo, g: g, lfoG: lfoG, pan: null };
      /* respira: al inhalar el ronroneo baja un poco y cambia de tono (unas 1.3 s por respiración) */
      var resp = ctx.createGain(), rl = ctx.createOscillator(), rlG = ctx.createGain(); resp.gain.value = 0.7; rl.frequency.value = 0.38; rlG.gain.value = 0.3; rl.connect(rlG); rlG.connect(resp.gain); rl.start();
      var tono = ctx.createGain(); tono.gain.value = 9; rl.connect(tono); tono.connect(lfo.frequency);
      r.rl = rl;
      s.connect(bp); bp.connect(lp); lp.connect(resp); resp.connect(g);
      var dest = n.suave || n.destino;
      if (ctx.createStereoPanner) { r.pan = ctx.createStereoPanner(); g.connect(r.pan); r.pan.connect(dest); } else g.connect(dest);
      return r;
    }
    function paraRonron() {
      if (!ronron) return;
      var r = ronron; ronron = null;
      try { r.g.gain.setTargetAtTime(0, r.ctx.currentTime, 0.3); r.lfoG.gain.setTargetAtTime(0, r.ctx.currentTime, 0.3); } catch (e) {}
      setTimeout(function () { try { r.s.stop(); r.lfo.stop(); if (r.rl) r.rl.stop(); r.g.disconnect(); } catch (e) {} }, 1500);
    }
    function maullar(x, z) {
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n || !on('sonidosEdificio') || !turnoDe('evento', 1, 1)) return;
      var ctx = n.ctx, t = ctx.currentTime + 0.05, dur = 0.55 + Math.random() * 0.25, o = ctx.createOscillator(), e = ctx.createGain(), g = desde(n, x, z, 0.25, 8, 'gato');
      var f0 = 520 + Math.random() * 120;
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * 0.9, t); o.frequency.linearRampToValueAtTime(f0 * 1.25, t + dur * 0.35); o.frequency.linearRampToValueAtTime(f0 * 0.8, t + dur);
      var vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 5.5; vg.gain.value = f0 * 0.015; vib.connect(vg); vg.connect(o.frequency);
      /* la boca se abre y se cierra: "mi" (formantes altos) → "a" (abierta) → "u" (cerrada) */
      [[[1000, 1700, 800], 5, 1], [[2600, 2200, 1300], 7, 0.5], [[3800, 3400, 2800], 8, 0.18]].forEach(function (F) {
        var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = F[1];
        bp.frequency.setValueAtTime(F[0][0], t); bp.frequency.linearRampToValueAtTime(F[0][1], t + dur * 0.4); bp.frequency.linearRampToValueAtTime(F[0][2], t + dur);
        var fg = ctx.createGain(); fg.gain.value = F[2]; o.connect(bp); bp.connect(fg); fg.connect(e);
      });
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.06, t + 0.06); e.gain.setValueAtTime(0.054, t + dur * 0.7); e.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      e.connect(g); o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
    }

    /* ==================================================================
       9. SONIDOS DEL EDIFICIO (cada uno se oye del lado de donde viene)
       ================================================================== */
    var tic = 0, proxCruje = 0, puertaAnt = '', puertaT = 0, ultPos = null;
    function hashTexto(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; }
    function revisarEdificio(p) {
      var n = Sonido.nucleo && Sonido.nucleo();
      if (!n || !on('sonidosEdificio')) { ultPos = null; return; }
      var ctx = n.ctx, t = ctx.currentTime + 0.01, ahora = performance.now();
      /* tic-tac del reloj del letrero bajo el que pasas */
      var L = Huellas.letreros ? Huellas.letreros() : [], mejor = null, dm = 4.5 * K;
      for (var i = 0; i < L.length; i++) { var d = Math.hypot(L[i].x - p.x, L[i].z - p.z); if (d < dm) { dm = d; mejor = L[i]; } }
      if (mejor) {
        tic = 1 - tic;
        /* tic-tac de reloj de péndulo: un "toc" de madera, redondo */
        var vol = 0.4 * Math.pow(1 - dm / (4.5 * K), 1.4), g = desde(n, mejor.x, mejor.z, 0.3, 6, 'reloj');
        clic(n, t, g, vol, tic ? 3400 : 2700, 6, 0.012);                 /* el escape: "tic" metálico, un poco distinto del "tac" */
        clic(n, t + 0.004, g, vol * 0.6, tic ? 820 : 700, 3, 0.04);      /* y la caja de madera que lo amplifica */
      }
      /* de vez en cuando cruje una viga cercana */
      if (!proxCruje) proxCruje = ahora + (20 + Math.random() * 30) * 1000;
      if (ahora > proxCruje) {
        proxCruje = ahora + (35 + Math.random() * 45) * 1000;
        var V = Huellas.vigas ? Huellas.vigas() : [], vb = null, db = 10 * K, bx = 0, bz = 0;
        V.forEach(function (vg) {
          var tt = Math.max(vg.t0, Math.min(vg.t1, (p.x - vg.x) * vg.dx + (p.z - vg.z) * vg.dz)), x = vg.x + vg.dx * tt, z = vg.z + vg.dz * tt, dd = Math.hypot(x - p.x, z - p.z);
          if (dd < db) { db = dd; vb = vg; bx = x; bz = z; }
        });
        if (vb) crujir(n, bx, bz, 0.022 * (1 - db / (12 * K)));
      }
      /* puertas que rechinan: al cruzar un paso angosto entre dos cuartos (siempre las mismas) */
      if (ultPos) {
        var mx = p.x - ultPos.x, mz = p.z - ultPos.z, ml = Math.hypot(mx, mz);
        if (ml > 0.15 * K) {
          mx /= ml; mz /= ml;
          var px2 = -mz, pz2 = mx, ancho = hastaMuro(p.x, p.z, px2, pz2, 3 * K) + hastaMuro(p.x, p.z, -px2, -pz2, 3 * K);
          var umbral = false;
          if (ancho < 1.9 * K) {
            var ax = p.x + mx * 1.4 * K, az = p.z + mz * 1.4 * K, bx2 = p.x - mx * 1.4 * K, bz2 = p.z - mz * 1.4 * K;
            var a1 = hastaMuro(ax, az, px2, pz2, 3 * K) + hastaMuro(ax, az, -px2, -pz2, 3 * K), a2 = hastaMuro(bx2, bz2, px2, pz2, 3 * K) + hastaMuro(bx2, bz2, -px2, -pz2, 3 * K);
            umbral = Math.max(a1, a2) > 2.8 * K;
          }
          var clave = umbral ? Math.round(p.x / (1.5 * K)) + ':' + Math.round(p.z / (1.5 * K)) : '';
          if (umbral && clave !== puertaAnt && hashTexto(clave + (Museo.sala && Museo.sala.id)) < 0.3 && ahora - puertaT > 40000) { puertaT = ahora; rechinar(n, p.x, p.z); }
          puertaAnt = clave;
          ultPos = { x: p.x, z: p.z };
        }
      } else ultPos = { x: p.x, z: p.z };
    }
    function crujir(n, x, z, vol) {
      if (vol <= 0.002 || !turnoDe('evento', 1.3, 1)) return;
      var t = n.ctx.currentTime + 0.02, g = desde(n, x, z, 0.5, 12, 'vigas'), dur = 0.5 + Math.random() * 0.8;
      /* la madera se tensa: golpecitos lentos que se aceleran y se sueltan */
      friccion(n, t, g, dur, 25 + Math.random() * 20, 70 + Math.random() * 50, vol * 27, [[240, 5, 1], [610, 6, 0.6], [1350, 7, 0.25]]);
    }
    function rechinar(n, x, z) {
      if (!turnoDe('evento', 1.2, 1)) return;
      var t = n.ctx.currentTime + 0.02, g = desde(n, x, z, 0.45, 8, 'puertas'), dur = 0.7 + Math.random() * 0.5;
      /* la bisagra: fricción muy rápida (cientos por segundo) que suena casi como una nota que tiembla */
      friccion(n, t, g, dur, 160 + Math.random() * 60, 230 + Math.random() * 80, 0.22, [[1100, 9, 1], [2300, 10, 0.5], [3500, 10, 0.2]]);
    }

    /* ==================================================================
       10. ECO SEGÚN EL CUARTO (se mide en el plano de caminar: cero rayos)
       ================================================================== */
    var acu = { x: 1e9, z: 1e9, t: 0 };
    function revisarAcustica(p) {
      if (!on('ecoPorCuarto') || !Sonido.acustica || !rej()) return;
      var ahora = performance.now();
      if (Math.hypot(p.x - acu.x, p.z - acu.z) < K && ahora - acu.t < 5000) return;
      acu.x = p.x; acu.z = p.z; acu.t = ahora;
      var suma = 0;
      for (var k = 0; k < 8; k++) { var a = k / 8 * 6.2832; suma += hastaMuro(p.x, p.z, Math.cos(a), Math.sin(a), 16 * K); }
      var D = suma / 8, tam = Math.max(0, Math.min(1, (D / K - 1.2) / 5));
      if (mapa && techoEn(p.x, p.z) - PISO > 4 * K) tam = Math.min(1, tam + 0.2);
      Sonido.acustica(tam, mapa ? abierto(p.x, p.z) : false);
    }

    /* ==================================================================
       11. BANCAS PARA SENTARTE
       ================================================================== */
    var bancas = [], sentado = null, chip = null, cercana = null, yaSento = false, camEl = null, vista = { de: 0, a: 0, t: 1 };
    /* jardin = true: lugares junto a las jardineras del árbol y la vegetación (todos sirven);
       si no, rincones de las secciones (una de cada dos, como en un museo) */
    var bancasMallas = [];
    function armarBancas(lugares, jardin) {
      var max = Gama.nivel() === 'alta' ? 6 : Gama.nivel() === 'media' ? 5 : 4, desde = bancas.length;
      var Kc = new S3D.Maqueta._Constructor(), mad = col('#7a5233'), mad2 = col('#5c3c24');
      lugares.forEach(function (L, i) {
        if (bancas.length >= max || (!jardin && i % 2)) return;
        if (bancas.some(function (b) { return Math.hypot(b.x - L.x, b.z - L.z) < (jardin ? 5 : 6) * K; })) return;
        Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
        Kc.en(0, 0.45, 0.02, 0, function () { this.caja(1.5, 0.05, 0.4, mad); });
        [-0.66, 0.66].forEach(function (x) {
          [-0.14, 0.17].forEach(function (z) { Kc.en(x, 0.215, z, 0, function () { this.caja(0.06, 0.43, 0.06, mad2); }); });
          Kc.en(x, 0.1, 0.015, 0, function () { this.caja(0.04, 0.04, 0.3, mad2); });
          Kc.en(x, 0.68, -0.16, 0, function () { this.caja(0.06, 0.46, 0.05, mad2); });
        });
        Kc.en(0, 0.12, 0.015, 0, function () { this.caja(1.3, 0.04, 0.04, mad2); });
        Kc.en(0, 0.78, -0.165, 0, function () { this.caja(1.5, 0.12, 0.035, mad); });
        Kc.en(0, 0.6, -0.165, 0, function () { this.caja(1.5, 0.08, 0.035, mad); });
        Kc.soltar();
        bancas.push({ x: L.x, z: L.z, y: L.y, yaw: L.yaw, fx: Math.sin(L.yaw), fz: Math.cos(L.yaw), L: L, jardin: !!jardin });
      });
      if (bancas.length === desde) return;
      var m = malla(Kc); m.matrixAutoUpdate = false; m.name = 'bancas'; raiz.add(m); bancasMallas.push(m);
      /* sus sombras: una sola pieza para todas */
      var SP = [], SU = [];
      bancas.slice(desde).forEach(function (b) {
        var hx = Math.cos(b.yaw) * 0.875 * K, hz = -Math.sin(b.yaw) * 0.875 * K, dx = b.fx * 0.3 * K, dz = b.fz * 0.3 * K, y = b.y + 0.008 * K;
        var c1 = [b.x - hx - dx, y, b.z - hz - dz], c2 = [b.x + hx - dx, y, b.z + hz - dz], c3 = [b.x + hx + dx, y, b.z + hz + dz], c4 = [b.x - hx + dx, y, b.z - hz + dz];
        SP.push.apply(SP, c1.concat(c2, c3, c1, c3, c4)); SU.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
      });
      var gs = new THREE.BufferGeometry(); gs.setAttribute('position', new THREE.Float32BufferAttribute(SP, 3)); gs.setAttribute('uv', new THREE.Float32BufferAttribute(SU, 2)); gs.computeBoundingSphere();
      manchaSombra(1, 1, 0, 0, 0, 0);
      var ms = sinRaycast(new THREE.Mesh(gs, new THREE.MeshBasicMaterial({ map: texMancha, transparent: true, depthWrite: false, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -5 })));
      ms.renderOrder = 1; ms.matrixAutoUpdate = false; raiz.add(ms); bancasMallas.push(ms);
      if (DEPURAR) console.info('[Sala 3D] Bancas: ' + bancas.length + (jardin ? ' (junto al jardín)' : ''));
    }
    /* los botones de abajo (sentarse, usar un objeto) se suben sobre el aviso o la tarjeta de obra que esté a la vista */
    function sobreAvisos(el) {
      var tope = window.innerHeight, hay = false;
      ['.mm-objetivo.is-visible', '.mm-aviso.is-visible'].forEach(function (sel) {
        var e = document.querySelector(sel); if (!e || e === el) return;
        var r = e.getBoundingClientRect(); if (r.height && r.top < tope) { tope = r.top; hay = true; }
      });
      var b = hay ? Math.max(96, Math.round(window.innerHeight - tope + 12)) + 'px' : '';
      if (el.style.bottom !== b) el.style.bottom = b;
    }
    function estilosChip() {
      if (document.getElementById('mm-sentarse-estilos')) return;
      var st = document.createElement('style'); st.id = 'mm-sentarse-estilos';
      st.textContent = [
        '.mm-sentarse { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 96px); z-index: 56; transform: translate(-50%, 8px);',
        '  display: inline-flex; align-items: center; gap: .55em; padding: .62em 1.05em; border-radius: 999px; cursor: pointer; max-width: calc(100vw - 32px); box-sizing: border-box;',
        '  border: 1px solid color-mix(in srgb, var(--cumple, var(--mm-ocre)) 55%, transparent); background: var(--aviso-fondo, var(--mm-panel-fuerte)); color: var(--aviso-tinta, var(--mm-hueso));',
        '  font: 600 .95rem/1.2 var(--mm-sans, system-ui, sans-serif); box-shadow: 0 10px 26px var(--aviso-sombra, rgba(0,0,0,.3));',
        '  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); opacity: 0; transition: opacity .3s ease, transform .3s ease; }',
        '.mm-sentarse[hidden] { display: none; }',
        '.mm-sentarse.is-visible { opacity: 1; transform: translate(-50%, 0); }',
        '.mm-sentarse svg { width: 1.25em; height: 1.25em; flex: none; color: var(--cumple, var(--mm-ocre)); }',
        '.mm-sentarse kbd { font: 700 .72rem/1 var(--mm-sans, system-ui, sans-serif); padding: .25em .5em; border-radius: 6px; border: 1px solid currentColor; opacity: .75; }',
        '.mm-sentarse:focus-visible { outline: 3px solid var(--cumple, var(--mm-ocre)); outline-offset: 3px; }',
        '@media (pointer: coarse) { .mm-sentarse kbd { display: none; } .mm-sentarse { padding: .8em 1.2em; } }',
        'html[data-mode="digital"] .mm-sentarse { box-shadow: 0 0 22px color-mix(in srgb, var(--mm-ocre) 30%, transparent); }',
        'html.a11y-anim-nada .mm-sentarse, html[data-animaciones="nada"] .mm-sentarse { transition: none; }',
        'html.a11y-grosor .mm-sentarse { font-weight: 800; }',
        /* sentado: lo que guía el paso se aparta para mirar con calma */
        'html.mm-sentado .mm-mapa, html.mm-sentado .mm-rumbo { opacity: .22 !important; transition: opacity .8s ease; }',
        'html.mm-sentado.a11y-anim-nada .mm-mapa, html.mm-sentado[data-animaciones="nada"] .mm-mapa { transition: none; }'
      ].join('\n');
      document.head.appendChild(st);
    }
    function crearChip() {
      estilosChip();
      chip = document.createElement('button'); chip.type = 'button'; chip.className = 'mm-sentarse'; chip.hidden = true;
      chip.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 11.5h16M6 11.5V19M18 11.5V19M6.5 11.5V6.5h11v5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="mm-sentarse__txt"></span><kbd>E</kbd>';
      chip.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (sentado) levantarse(); else if (cercana) sentarse(cercana); });
      document.body.appendChild(chip);
    }
    function mostrarChip(si, tipo) {
      if (!chip) { if (!si) return; crearChip(); }
      if (!si) { if (!chip.hidden) { chip.classList.remove('is-visible'); chip.hidden = true; } return; }
      if (chip.dataset.tipo !== tipo) {
        chip.dataset.tipo = tipo;
        chip.querySelector('.mm-sentarse__txt').textContent = tipo === 'levantarse' ? 'Levantarte' : 'Sentarte en la banca';
        chip.setAttribute('aria-label', tipo === 'levantarse' ? 'Levantarte de la banca (tecla E)' : 'Sentarte en la banca a mirar la sala con calma (tecla E)');
      }
      /* nunca encima del panel de "Obra cercana" ni de un aviso */
      sobreAvisos(chip);
      if (chip.hidden) { chip.hidden = false; requestAnimationFrame(function () { if (chip && !chip.hidden) chip.classList.add('is-visible'); }); }
    }
    function bloqueado() {
      return Museo.abierto || Museo.enPortada || (typeof Menu !== 'undefined' && Menu.abierto && Menu.abierto()) || (typeof Indice !== 'undefined' && Indice.abierto && Indice.abierto());
    }
    function revisarBancas(p) {
      if (!bancas.length) return;
      if (sentado) {
        if (typeof Recorrido !== 'undefined' && Recorrido.activo && Recorrido.activo()) { levantarse(); return; }
        mostrarChip(!bloqueado(), 'levantarse'); return;
      }
      var mejor = null, dm = 1.9 * K;
      if (!bloqueado()) bancas.forEach(function (b) { var d = Math.hypot(p.x - b.x, p.z - b.z); if (d < dm) { dm = d; mejor = b; } });
      cercana = mejor;
      mostrarChip(!!mejor, 'sentarse');
    }
    function bajarVista(y) {
      camEl = camEl || (escena.camera && escena.camera.el);
      if (!camEl) return;
      vista.de = camEl.object3D.position.y; vista.a = y; vista.t = anim() ? 0 : 1;
      if (!anim()) camEl.object3D.position.y = y;
    }
    function pasoVista(dt) {
      if (vista.t >= 1 || !camEl) return false;
      vista.t = Math.min(1, vista.t + dt / 750);
      var e = vista.t * vista.t * (3 - 2 * vista.t);
      camEl.object3D.position.y = vista.de + (vista.a - vista.de) * e;
      return true;
    }
    function sentarse(b) {
      if (sentado || !jugador || !b) return;
      var c = jugador.getAttribute('caminante') || {};
      sentado = { b: b, vel: c.velocidad, cor: c.correr };
      jugador.setAttribute('caminante', { velocidad: 0, correr: 0 });
      jugador.object3D.position.x = b.x + b.fx * 0.05 * K; jugador.object3D.position.z = b.z + b.fz * 0.05 * K;
      camEl = escena.camera && escena.camera.el;
      var lc = camEl && camEl.components['look-controls'];
      if (lc && lc.yawObject) { lc.yawObject.rotation.y = Math.atan2(-b.fx, -b.fz); if (lc.pitchObject) lc.pitchObject.rotation.x = -0.04; }
      bajarVista(-0.42 * K);
      html.classList.add('mm-sentado');
      mostrarChip(true, 'levantarse');
      if (!yaSento && typeof mostrarAviso === 'function') {
        yaSento = true;
        mostrarAviso('Te sentaste. Mira la sala con calma: todo sigue vivo a tu alrededor. Para seguir, pulsa E, toca «Levantarte» o empieza a caminar.', 6000, { titulo: 'Un descanso', icono: 'pasos', etiqueta: 'Banca' });
      }
      actividad(900);
    }
    function levantarse() {
      if (!sentado) return;
      var s = sentado; sentado = null;
      jugador.setAttribute('caminante', { velocidad: s.vel || 5, correr: s.cor || 10 });
      var nx = s.b.x + s.b.fx * 0.95 * K, nz = s.b.z + s.b.fz * 0.95 * K;
      if (libreEn(nx, nz)) { jugador.object3D.position.x = nx; jugador.object3D.position.z = nz; }
      bajarVista(0);
      html.classList.remove('mm-sentado');
      mostrarChip(false);
      actividad(900);
    }
    function teclas() {
      window.addEventListener('keydown', function (e) {
        if (!listo || e.repeat) return;
        var t = e.target;
        if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ''))) return;
        if (sentado) {
          if (e.code === 'KeyE' && !Museo.hover && !Museo.abierto) { e.preventDefault(); levantarse(); }
          else if (/^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code) && !Museo.abierto) levantarse();
          return;
        }
        if (e.code === 'KeyE' && cercana && chip && !chip.hidden && !Museo.hover && !Museo.abierto) { e.preventDefault(); sentarse(cercana); }
      });
    }

    /* ==================================================================
       12–22. VIDA COTIDIANA: la sala habitada por la gente y las cosas de la época
       ------------------------------------------------------------------
       12. GENTE DE LA ÉPOCA haciendo sus cosas (a tamaño real, en 3D, con color):
           una señora que barre, un señor que lee el periódico en una banca, dos niños que juegan
           canicas y trompo, y el panadero que cruza la sala con su canasta (de puerta a puerta).
       13. OFRENDA en Día de Muertos (28 oct – 2 nov), NACIMIENTO en posadas y MESA PATRIA en
           septiembre: una sola, bien puesta en un rincón libre (no se riega por la sala).
       14. VELADORAS Y QUINQUÉS: la llama tiembla; de noche alumbran la pared.
       15. COSAS "RECIÉN DEJADAS": café de olla humeando, rebozo en la silla, sombrero colgado,
           costal de maíz abierto.
       16. CALENDARIO DE LA CASA con la fecha de hoy y una efeméride ("efemerides" en data.js).
       17. ANIMALES: perro dormido junto a una puerta (levanta la cabeza si te acercas), gallinas
           que picotean en el patio y un burro amarrado afuera.
       18. OBJETOS QUE SUENAN: vitrola y máquina de coser de pedal (tecla E o el botón).
       19. VIENTO: el papel picado y los pirules se mecen con el viento real (ver VIENTO).
       20. A LO LEJOS: el silbato del afilador, el camotero de noche, el tren de vapor, perros,
           gallos al amanecer y una banda de pueblo en días de fiesta.
       21. OTROS VISITANTES: pasos en otro cuarto, un murmullo, una tos o una risa de niño.
       22. GENTE QUE PASA AFUERA, por la calle: una señora con su cántaro, un campesino con su burro.
       DÓNDE: los mismos rincones libres de las bancas y el gato (pegados al muro, nunca frente
       a una obra, una vitrina o una maqueta), con 2 rincones más por sección; el panadero va
       por el centro de los pasillos y espera si estás en su camino; lo de afuera se revisa
       contra el edificio, el jardín y las plantas.
       FLUIDEZ: cada figura es UNA pieza (una llamada de dibujo) y se mueve en la tarjeta de video;
       las llamas, los brillos y el vapor son 3 piezas para toda la sala. Solo se pide dibujar más
       seguido si una figura que se mueve está cerca y a la vista. En calidad baja la gente se
       queda quieta (en su pose), no hay panadero ni gente afuera, y con "Animaciones: pocas /
       nada" todo queda quieto. "Quitar adornos" lo esconde. Los sonidos son muy bajitos, de
       uno en uno, esperan su turno y no suenan si una ficha está hablando.
       ================================================================== */
    var cot = { raiz: null, figuras: [], lugares: [], objetos: [], llamas: null, brillos: null, vapor: null, uLuz: null, chip: null, cercano: null,
      calendario: null, vendedor: null, afuera: null, gallinas: [], perro: null, escoba: null, tPueblo: 0, tVisit: 0, tAfuera: 0, ocupados: [], hecho: false, version: 0 };
    var PAL = null;
    function pal() {
      if (PAL) return PAL;
      PAL = { piel: col('#9a6a48'), piel2: col('#86583a'), pelo: col('#1d1612'), canas: col('#b8b1a6'), manta: col('#efe8d8'), manta2: col('#ddd3bd'),
        pantalon: col('#3b3a3f'), mezclilla: col('#3d4a63'), cafe: col('#5a3d27'), zapato: col('#2a1f19'), huarache: col('#7a5032'),
        palma: col('#d9c18a'), palma2: col('#bfa36a'), fieltro: col('#3b302a'), falda: col('#2f3d5e'), falda2: col('#6e2e2a'), falda3: col('#3f5a3a'),
        blusa: col('#f2ece0'), rebozo: col('#5b4b6b'), rebozo2: col('#8a3b30'), raya: col('#d8cdb4'), mandil: col('#c9d6df'), faja: col('#a3392c'),
        madera: col('#7a5233'), madera2: col('#5c3c24'), madera3: col('#9b7246'), varas: col('#c8a35a'), varas2: col('#a8863f'),
        barro: col('#a95c35'), barro2: col('#7c3f22'), papel: col('#ece6d6'), tinta: col('#55524d'), laton: col('#b8913e'), fierro: col('#232120'),
        negro: col('#141210'), oro: col('#c9a23f'), mantel: col('#f4efe2'), flor: col('#f39a1d'), flor2: col('#e86d0e'), morado: col('#7b2d8f'),
        rosa: col('#c0436e'), cera: col('#f2ead6'), pan: col('#c98a45'), pan2: col('#e2b77a'), azucar: col('#f6f1e6'), maiz: col('#e9c45a'),
        costal: col('#b9a27a'), verde: col('#4f7a35'), heno: col('#7c8a4a'), rojo: col('#b8322a'), blanco: col('#f3efe4'), verdeB: col('#1f7a3f'),
        perro: col('#8b6a45'), perro2: col('#c9a67a'), gallina: col('#e8dccb'), gallina2: col('#9a5a32'), cresta: col('#c0392b'), pico: col('#d9a23a'),
        burro: col('#7d7268'), burro2: col('#cfc6b8'), burro3: col('#3a3430'), lena: col('#7b5a3a'), canica: [col('#4e6f9a'), col('#c98a2e'), col('#4f7f5a'), col('#b23a2e'), col('#e8e4dc')],
        vidrio: col('#d8e4e0'), gris: col('#8d8a84') };
      return PAL;
    }
    function hueso(Kc, a, b, r1, r2, c, n, aplana) {
      var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1e-4;
      Kc.guardar().mover((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2).girarY(Math.atan2(dx, dz)).girarX(Math.atan2(Math.sqrt(dx * dx + dz * dz), dy));
      if (aplana) Kc.escalar(1, 1, aplana);
      Kc.cilindro(r2, r1, L, n || 7, c).soltar();
    }
    function bola(Kc, p, r, c, sx, sy, sz, n) {
      Kc.guardar().mover(p[0], p[1], p[2]).escalar(sx || 1, sy || 1, sz || 1).esfera(r, n || 8, n ? Math.max(4, Math.round(n * 0.7)) : 6, c).soltar();
    }
    function cupula(Kc, p, r, c, inclina, sx, sy, sz) {     /* media esfera (cabello, copa del sombrero) */
      Kc.guardar().mover(p[0], p[1], p[2]).girarX(inclina || 0).escalar(sx || 1, sy || 1, sz || 1).esfera(r, 9, 6, c, true).soltar();
    }
    function brazo(Kc, Kmano, S, E, H, c, r, piel) {
      bola(Kc, S, (r || 0.055) * 1.05, c, 1, 1, 1, 6);
      hueso(Kc, S, E, r || 0.055, (r || 0.055) * 0.85, c, 7);
      bola(Kmano || Kc, E, (r || 0.055) * 0.85, c, 1, 1, 1, 6);
      hueso(Kmano || Kc, E, H, (r || 0.055) * 0.85, (r || 0.055) * 0.7, c, 7);
      bola(Kmano || Kc, H, (r || 0.055) * 0.78, piel || pal().piel, 0.85, 1.15, 0.7, 6);
    }

    /* ---------- material de las figuras: cada parte gira sobre su coyuntura (en la tarjeta de video) ---------- */
    var FIG_DECL = [
      'attribute float aParte;',
      'uniform float uFT;', 'uniform float uFW;', 'uniform float uFBob;',
      'uniform vec4 uPiv[8];', 'uniform vec4 uAmp[8];', 'uniform vec3 uOff[8];', 'uniform vec3 uFr[8];',
      'mat3 fRot(vec3 e) { float cx = cos(e.x), sx = sin(e.x), cy = cos(e.y), sy = sin(e.y), cz = cos(e.z), sz = sin(e.z);',
      '  return mat3(cy, 0.0, -sy, 0.0, 1.0, 0.0, sy, 0.0, cy) * mat3(1.0, 0.0, 0.0, 0.0, cx, sx, 0.0, -sx, cx) * mat3(cz, sz, 0.0, -sz, cz, 0.0, 0.0, 0.0, 1.0); }',
      'vec3 fAng(int i) { vec3 f = uFr[i]; vec4 a = uAmp[i]; float s = sin(uFT * uFW * f.x + a.w);',
      '  if (f.y > 0.5) s = pow(max(s, 0.0), f.y);',
      '  vec3 r = uOff[i] + a.xyz * s;',
      '  if (f.z > 0.0) r.y += f.z * uFT; else r.x -= f.z * uFT;',
      '  return r; }'
    ].join('\n');
    function materialFigura(u) {
      var m = new THREE.MeshLambertMaterial({ vertexColors: true });
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uFT = u.t; sh.uniforms.uFW = u.w; sh.uniforms.uFBob = u.bob;
        sh.uniforms.uPiv = u.piv; sh.uniforms.uAmp = u.amp; sh.uniforms.uOff = u.off; sh.uniforms.uFr = u.fr;
        sh.vertexShader = FIG_DECL + '\n' + sh.vertexShader
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' +
            ' int fI = int(aParte + 0.5); vec4 fPv = uPiv[fI]; mat3 fR = fRot(fAng(fI));\n' +
            ' bool fHay = fPv.w > -0.5; int fP = int(max(fPv.w, 0.0) + 0.5); vec3 fPp = uPiv[fP].xyz; mat3 fRp = mat3(1.0);\n' +
            ' if (fHay) fRp = fRot(fAng(fP));\n' +
            ' objectNormal = fRp * (fR * objectNormal);')
          .replace('#include <begin_vertex>',
            'vec3 transformed = fR * (position - fPv.xyz) + fPv.xyz;\n' +
            ' if (fHay) transformed = fRp * (transformed - fPp) + fPp;\n' +
            ' transformed.y -= uFBob * abs(sin(uFT * uFW));');
      };
      m.customProgramCacheKey = function () { return 'mm-figura-viva'; };
      return m;
    }
    /* figura: 8 partes (0 fija · 1 tronco · 2 cabeza · 3 brazo izq. · 4 brazo der. · 5 y 6 piernas · 7 pieza que gira) */
    function nuevaFig() { var P = []; for (var i = 0; i < 8; i++) P.push(new S3D.Maqueta._Constructor()); return { P: P, piv: [], amp: [], off: [], fr: [], w: 1, bob: 0 }; }
    function cerrarFig(F, nombre) {
      var pos = [], cl = [], parte = [];
      F.P.forEach(function (Kc, i) {
        for (var k = 0; k < Kc.pos.length; k += 3) { pos.push(Kc.pos[k], Kc.pos[k + 1], Kc.pos[k + 2]); cl.push(Kc.col[k], Kc.col[k + 1], Kc.col[k + 2]); parte.push(i); }
      });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      g.setAttribute('aParte', new THREE.Float32BufferAttribute(parte, 1));
      g.computeVertexNormals(); g.computeBoundingSphere(); g.boundingSphere.radius *= 1.35;
      var u = { t: { value: Math.random() * 40 }, w: { value: F.w }, bob: { value: F.bob }, piv: { value: [] }, amp: { value: [] }, off: { value: [] }, fr: { value: [] } };
      for (var i = 0; i < 8; i++) {
        var pv = F.piv[i] || [0, 0, 0, -1], a = F.amp[i] || [0, 0, 0, 0], o = F.off[i] || [0, 0, 0], f = F.fr[i] || [1, 0, 0];
        u.piv.value.push(new THREE.Vector4(pv[0], pv[1], pv[2], pv[3] == null ? -1 : pv[3]));
        u.amp.value.push(new THREE.Vector4(a[0], a[1], a[2], a[3] || 0));
        u.off.value.push(new THREE.Vector3(o[0], o[1], o[2]));
        u.fr.value.push(new THREE.Vector3(f[0], f[1] || 0, f[2] || 0));
      }
      var m = sinRaycast(new THREE.Mesh(g, materialFigura(u)));
      m.name = 'cotidiano-' + nombre; m.matrixAutoUpdate = false;
      m.userData.u = u; m.userData.base = u.amp.value.map(function (v) { return v.clone(); }); m.userData.giro0 = u.fr.value.map(function (v) { return v.z; });
      return m;
    }

    /* ---------- cuerpos ---------- */
    function cabezaDe(Kc, cuello, c, op) {
      op = op || {}; var Pc = pal(), r = op.r || 0.098, y = c[1], z = c[2];
      hueso(Kc, cuello, [c[0], y - r * 0.85, z - r * 0.2], 0.045 * (op.esc || 1), 0.042 * (op.esc || 1), op.piel || Pc.piel, 6);
      bola(Kc, c, r, op.piel || Pc.piel, 0.88, 1.08, 0.98, 9);
      bola(Kc, [c[0], y - r * 0.1, z + r * 1.0], r * 0.17, op.piel || Pc.piel, 1, 1, 1, 5);                        /* nariz */
      bola(Kc, [c[0] - r * 0.86, y - r * 0.05, z - r * 0.05], r * 0.2, op.piel || Pc.piel, 0.5, 1.1, 0.9, 5);
      bola(Kc, [c[0] + r * 0.86, y - r * 0.05, z - r * 0.05], r * 0.2, op.piel || Pc.piel, 0.5, 1.1, 0.9, 5);
      cupula(Kc, [c[0], y + r * 0.08, z - r * 0.06], r * 1.05, op.pelo || Pc.pelo, -0.55, 0.92, 1.0, 1.02);   /* cabello: arriba y atrás, la cara libre */
      /* dic. 2026: CARA como la de los hologramas: ojos almendrados con su brillo, cejas, boca y mentón */
      if (op.sinCara) return;
      var ojo = RASGO.ojo, ceja = op.pelo || Pc.pelo;
      for (var ld = -1; ld <= 1; ld += 2) {
        bola(Kc, [c[0] + ld * r * 0.32, y + r * 0.12, z + r * 0.86], r * 0.128, ojo, 1.35, 0.78, 0.55, 6);
        bola(Kc, [c[0] + ld * r * 0.28, y + r * 0.165, z + r * 0.935], r * 0.034, RASGO.blanco, 1, 1, 0.6, 4);      /* brillo */
        hueso(Kc, [c[0] + ld * r * 0.16, y + r * 0.35, z + r * 0.89], [c[0] + ld * r * 0.48, y + r * 0.38, z + r * 0.76], r * 0.05, r * 0.045, ceja, 4);
      }
      bola(Kc, [c[0], y - r * 0.48, z + r * 0.86], r * 0.17, RASGO.labios, 1.45, 0.32, 0.45, 6);                 /* boca */
      bola(Kc, [c[0], y - r * 0.76, z + r * 0.5], r * 0.27, op.piel || Pc.piel, 1.2, 0.7, 0.8, 6);              /* mentón */
    }
    var RASGO = { ojo: col('#1b130f'), blanco: col('#e9e0d2'), labios: col('#7a3f33') };
    function sombreroPalma(Kc, y, z, ancho, c) {
      var Pc = pal();
      Kc.en(0, y, z, 0, function () { this.cilindro(ancho, ancho, 0.014, 16, c || Pc.palma); });
      Kc.en(0, y + 0.06, z, 0, function () { this.cilindro(0.075, 0.098, 0.11, 12, c || Pc.palma); });
      Kc.en(0, y + 0.02, z, 0, function () { this.cilindro(0.1, 0.1, 0.022, 12, Pc.palma2); });
    }
    /* señora de pie (falda larga, blusa, trenza) */
    function mujerPie(F, op) {
      var Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
      a.guardar().mover(0, 0.49, 0).escalar(1, 1, 0.85).cilindro(0.155, 0.28, 0.9, 14, op.falda || Pc.falda).soltar();
      if (op.pies !== false) [-0.08, 0.08].forEach(function (x) { bola(a, [x, 0.035, 0.2], 0.045, Pc.huarache, 1, 0.6, 1.6, 6); });
      if (op.mandil) a.guardar().mover(0, 0.62, 0.012).escalar(0.62, 1, 0.9).cilindro(0.172, 0.262, 0.52, 14, Pc.mandil, true).soltar();   /* mandil: pegado a la falda, al frente */
      t.guardar().mover(0, 1.16, 0).escalar(1, 1, 0.7).cilindro(0.17, 0.15, 0.46, 12, op.blusa || Pc.blusa).soltar();
      t.guardar().mover(0, 0.95, 0).escalar(1, 1, 0.86).cilindro(0.162, 0.162, 0.05, 12, Pc.faja).soltar();
      bola(t, [0, 1.37, 0], 0.19, op.blusa || Pc.blusa, 1, 0.42, 0.7, 10);
      if (op.rebozo) { bola(t, [0, 1.345, -0.01], 0.2, op.rebozo, 1.04, 0.5, 0.78, 10); t.en(0, 1.12, -0.13, 0, function () { this.caja(0.16, 0.42, 0.02, op.rebozo); }); }
      cabezaDe(h, [0, 1.38, 0], [0, 1.575, 0.015]);
      for (var i = 0; i < 6; i++) bola(h, [i % 2 ? 0.006 : -0.006, 1.5 - i * 0.05, -0.1 - i * 0.004], 0.025, Pc.pelo, 1.1, 1.3, 1, 5);   /* trenza */
      bola(h, [0, 1.2, -0.125], 0.022, Pc.faja, 1.6, 0.7, 0.8, 5);
      F.piv[1] = [0, 0.93, 0, -1]; F.piv[2] = [0, 1.45, 0.0, 1];
    }
    /* hombre de pie (pantalón, camisa de manta, sombrero) con piernas que pueden caminar */
    function hombrePie(F, op) {
      var Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
      bola(a, [0, 0.92, 0], 0.165, op.pantalon || Pc.pantalon, 1, 0.55, 0.75, 9);
      [-1, 1].forEach(function (s) {
        var L = F.P[s < 0 ? 5 : 6], x = s * 0.09;
        hueso(L, [x, 0.92, 0], [x * 1.04, 0.49, 0.015], 0.068, 0.055, op.pantalon || Pc.pantalon, 7);
        bola(L, [x * 1.04, 0.49, 0.015], 0.056, op.pantalon || Pc.pantalon, 1, 1, 1, 6);
        hueso(L, [x * 1.04, 0.49, 0.015], [x * 1.06, 0.08, 0], 0.055, 0.044, op.pantalon || Pc.pantalon, 7);
        bola(L, [x * 1.06, 0.045, 0.05], 0.05, op.zapato || Pc.huarache, 1, 0.6, 1.8, 6);
      });
      t.guardar().mover(0, 1.16, 0).escalar(1, 1, 0.68).cilindro(0.185, 0.165, 0.5, 12, op.camisa || Pc.manta).soltar();
      t.guardar().mover(0, 0.93, 0).escalar(1, 1, 0.8).cilindro(0.17, 0.17, 0.05, 12, op.faja || Pc.faja).soltar();
      bola(t, [0, 1.4, 0], 0.2, op.camisa || Pc.manta, 1, 0.42, 0.68, 10);
      cabezaDe(h, [0, 1.42, 0], [0, 1.6, 0.015]);
      if (!op.sinSombrero) sombreroPalma(h, 1.69, 0.0, op.ala || 0.25);
      F.piv[1] = [0, 0.92, 0, -1]; F.piv[2] = [0, 1.47, 0, 1];
      F.piv[5] = [-0.09, 0.92, 0, -1]; F.piv[6] = [0.09, 0.92, 0, -1];
    }
    /* caminar: piernas de compás y el cuerpo baja un poco al dar el paso (los pies nunca se hunden) */
    function caminata(F, amp) {
      F.amp[5] = [amp, 0, 0, 0]; F.amp[6] = [amp, 0, 0, Math.PI];
      F.bob = 0.57 * (1 - Math.cos(amp)); F.w = 4.0;
      F.amp[1] = [0, 0.05, 0, Math.PI];
    }

    /* a quién le toca barrer: se alterna en cada visita (señora, señor, señora…); una sola vez por carga.
       Cada sala lleva su propio turno, así en cada una se ven los dos. En la sala 3 empieza el señor. */
    var turnoBarreVal = null;
    function turnoBarre() {
      if (turnoBarreVal != null) return turnoBarreVal;
      var idSala = (Museo.sala && Museo.sala.id) || 0, empiezaSenor = String(idSala) === '3' ? 1 : 0;
      try {
        var clave = 'mm-barre-turno-' + idSala;
        var n = parseInt(localStorage.getItem(clave) || '0', 10) || 0;
        turnoBarreVal = (n + empiezaSenor) % 2 === 1;
        localStorage.setItem(clave, String(n + 1));
      } catch (e) { turnoBarreVal = Math.random() < 0.5; }
      return turnoBarreVal;
    }

    var TIPOS_FIG = {
      /* RECEPCIÓN DE LA SALA (las cartas): señorita de los años 1910-1920 detrás del mostrador:
         blusa blanca de cuello alto con moño de listón y camafeo, mangas de jamón, falda larga oscura,
         pelo esponjado con chongo y una flor. Las manos sobre el libro de visitas y la pluma en la
         derecha: escribe y, de vez en cuando, levanta la vista para saludar a quien llega. */
      recepcionista: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
        var falda = col('#3b2633'), blusa = Pc.blusa, negro = Pc.negro;
        a.guardar().mover(0, 0.49, 0).escalar(1, 1, 0.85).cilindro(0.15, 0.25, 0.9, 14, falda).soltar();
        [-0.07, 0.07].forEach(function (x) { bola(a, [x, 0.035, 0.17], 0.042, Pc.zapato, 1, 0.6, 1.6, 6); });     /* botines */
        t.guardar().mover(0, 1.15, 0).escalar(1, 1, 0.7).cilindro(0.165, 0.145, 0.44, 12, blusa).soltar();
        t.guardar().mover(0, 0.95, 0).escalar(1, 1, 0.86).cilindro(0.153, 0.153, 0.06, 12, negro).soltar();       /* cinturón */
        t.en(0, 0.95, 0.13, 0, function () { this.caja(0.05, 0.045, 0.02, Pc.oro); });                           /* hebilla */
        bola(t, [0, 1.36, 0], 0.185, blusa, 1, 0.42, 0.7, 10);
        [-1, 1].forEach(function (s) { bola(t, [s * 0.175, 1.335, 0.01], 0.078, blusa, 1, 1, 1, 7); });        /* mangas de jamón */
        t.en(0, 1.41, 0.012, 0, function () { this.cilindro(0.05, 0.057, 0.075, 10, blusa); });                 /* cuello alto */
        [-1, 1].forEach(function (s) { bola(t, [s * 0.028, 1.375, 0.105], 0.024, negro, 1.4, 0.8, 0.6, 5); }); /* moño de listón */
        bola(t, [0, 1.375, 0.11], 0.012, negro, 1, 1, 1, 4);
        bola(t, [0, 1.27, 0.112], 0.03, Pc.oro, 0.85, 1.12, 0.4, 7);                                              /* camafeo */
        bola(t, [0, 1.27, 0.12], 0.02, Pc.cera, 0.85, 1.12, 0.4, 6);
        for (var b = 0; b < 3; b++) bola(t, [0, 1.17 - b * 0.06, 0.103], 0.009, Pc.cera, 1, 1, 0.6, 4);       /* botones */
        cabezaDe(h, [0, 1.42, 0.012], [0, 1.6, 0.02]);
        bola(h, [0, 1.69, -0.005], 0.1, Pc.pelo, 1.04, 0.42, 0.98, 8);                                         /* pelo esponjado */
        bola(h, [0, 1.665, -0.08], 0.062, Pc.pelo, 1.15, 0.85, 1, 7);                                          /* chongo */
        bola(h, [0.07, 1.7, -0.06], 0.024, Pc.rosa, 1, 1, 1, 5);                                                /* flor en el pelo */
        brazo(F.P[3], null, [-0.175, 1.335, 0.02], [-0.21, 1.11, 0.12], [-0.11, 1.045, 0.32], blusa, 0.046);
        brazo(F.P[4], null, [0.175, 1.335, 0.02], [0.22, 1.11, 0.11], [0.12, 1.045, 0.31], blusa, 0.046);
        hueso(F.P[4], [0.12, 1.04, 0.3], [0.165, 1.13, 0.4], 0.006, 0.004, negro, 5);                          /* pluma */
        F.piv[1] = [0, 0.93, 0, -1]; F.piv[2] = [0, 1.43, 0.012, 1]; F.piv[3] = [-0.175, 1.335, 0.02, 1]; F.piv[4] = [0.175, 1.335, 0.02, 1];
        F.amp[1] = [0.012, 0, 0, 0];
        F.off[2] = [0.26, 0, 0]; F.amp[2] = [-0.3, 0.06, 0, 0]; F.fr[2] = [0.24, 3];                           /* escribe… y levanta la vista */
        F.amp[3] = [0.01, 0, 0, 0];
        F.amp[4] = [0.025, 0.035, 0, 0]; F.fr[4] = [2.6];
        F.w = 1.4;
        return F;
      },
      /* DESPEDIDA (carta de cierre): el archivista de la casa, de los años 1920-1940: camisa blanca con
         ligas en las mangas, chaleco con leontina de reloj, moño negro, bigote y visera verde de
         contador. Una mano en el mostrador y en la otra la carta sellada que te entrega. */
      archivista: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
        var chaleco = col('#4b3a2c'), pant = col('#2c2a2d'), camisa = Pc.blusa, negro = Pc.negro, visera = col('#2f7a52');
        bola(a, [0, 0.92, 0], 0.16, pant, 1, 0.55, 0.75, 9);
        [-1, 1].forEach(function (s) {
          var x = s * 0.09;
          hueso(a, [x, 0.92, 0], [x * 1.04, 0.49, 0.015], 0.066, 0.054, pant, 7);
          bola(a, [x * 1.04, 0.49, 0.015], 0.054, pant, 1, 1, 1, 6);
          hueso(a, [x * 1.04, 0.49, 0.015], [x * 1.06, 0.08, 0], 0.054, 0.044, pant, 7);
          bola(a, [x * 1.06, 0.045, 0.05], 0.05, Pc.zapato, 1, 0.6, 1.8, 6);
        });
        t.guardar().mover(0, 1.16, 0).escalar(1, 1, 0.68).cilindro(0.18, 0.16, 0.5, 12, camisa).soltar();
        t.guardar().mover(0, 1.1, 0.004).escalar(1, 1, 0.7).cilindro(0.187, 0.168, 0.4, 12, chaleco).soltar();   /* chaleco */
        [-1, 1].forEach(function (s) { hueso(t, [s * 0.03, 1.29, 0.128], [s * 0.12, 1.39, 0.08], 0.022, 0.018, chaleco, 5); });   /* solapas */
        for (var b = 0; b < 4; b++) bola(t, [0, 1.25 - b * 0.07, 0.13], 0.011, Pc.oro, 1, 1, 0.6, 4);           /* botones */
        hueso(t, [0, 1.11, 0.13], [0.06, 1.075, 0.128], 0.005, 0.005, Pc.oro, 4);                              /* leontina */
        hueso(t, [0.06, 1.075, 0.128], [0.125, 1.1, 0.112], 0.005, 0.005, Pc.oro, 4);
        bola(t, [0, 1.4, 0], 0.2, camisa, 1, 0.42, 0.68, 10);
        t.en(0, 1.43, 0.01, 0, function () { this.cilindro(0.055, 0.06, 0.06, 10, camisa); });                 /* cuello */
        [-1, 1].forEach(function (s) { bola(t, [s * 0.03, 1.405, 0.07], 0.026, negro, 1.3, 0.75, 0.6, 5); }); /* moño */
        bola(t, [0, 1.405, 0.075], 0.013, negro, 1, 1, 1, 4);
        cabezaDe(h, [0, 1.43, 0.01], [0, 1.61, 0.015]);
        bola(h, [0, 1.578, 0.1], 0.028, Pc.pelo, 2.0, 0.5, 0.7, 5);                                              /* bigote */
        h.en(0, 1.668, 0.015, 0, function () { this.cilindro(0.095, 0.095, 0.022, 14, negro, true); });       /* visera de contador */
        h.guardar().mover(0, 1.662, 0.135).girarX(0.35).caja(0.2, 0.01, 0.12, visera).soltar();
        brazo(F.P[3], null, [-0.19, 1.36, 0.02], [-0.23, 1.12, 0.12], [-0.13, 1.05, 0.33], camisa, 0.05);
        brazo(F.P[4], null, [0.19, 1.36, 0.02], [0.25, 1.14, 0.15], [0.17, 1.13, 0.42], camisa, 0.05);
        bola(F.P[3], [-0.21, 1.24, 0.07], 0.057, negro, 1, 0.3, 1, 6);                                          /* ligas */
        bola(F.P[4], [0.22, 1.25, 0.085], 0.057, negro, 1, 0.3, 1, 6);
        F.P[4].guardar().mover(0.17, 1.17, 0.45).girarX(-0.25).caja(0.2, 0.13, 0.012, Pc.papel).soltar();       /* la carta sellada */
        bola(F.P[4], [0.17, 1.17, 0.458], 0.02, Pc.rojo, 1, 1, 0.4, 6);
        F.piv[1] = [0, 0.92, 0, -1]; F.piv[2] = [0, 1.47, 0, 1]; F.piv[3] = [-0.19, 1.36, 0.02, 1]; F.piv[4] = [0.19, 1.36, 0.02, 1];
        F.amp[1] = [0.012, 0, 0, 0];
        F.off[2] = [0.04, 0, 0]; F.amp[2] = [0.12, 0.1, 0, 0]; F.fr[2] = [0.3, 2];
        F.amp[4] = [-0.05, 0, 0, 0]; F.fr[4] = [0.5];
        F.w = 1.2;
        return F;
      },
      /* quien barre con escoba de varas: el brazo y la escoba van y vienen sobre el piso.
         Se turnan una señora y un señor (una visita barre ella, la siguiente él): el quehacer es de todos. */
      barre: function (op) {
        var F = nuevaFig(), Pc = pal(), hombre = op && op.hombre != null ? !!op.hombre : turnoBarre();
        var ropa = hombre ? Pc.manta : Pc.blusa, dy = hombre ? 0.02 : 0;
        if (hombre) hombrePie(F, { ala: 0.23 }); else mujerPie(F, { falda: Pc.falda2, rebozo: null });
        brazo(F.P[3], null, [-0.185, 1.36 + dy, 0.02], [-0.17, 1.12, 0.19], [-0.03, 1.0, 0.36], ropa, 0.05);
        brazo(F.P[4], null, [0.185, 1.36 + dy, 0.02], [0.2, 1.1, 0.17], [0.07, 0.86, 0.42], ropa, 0.05);
        hueso(F.P[4], [-0.13, 1.14, 0.3], [0.6, 0.11, 0.74], 0.014, 0.014, Pc.madera3, 6);                     /* palo */
        F.P[4].en(0.62, 0.068, 0.76, 0, function () { this.cilindro(0.028, 0.11, 0.12, 9, Pc.varas); });        /* varas, sobre el piso */
        F.P[4].en(0.616, 0.116, 0.755, 0, function () { this.cilindro(0.03, 0.03, 0.02, 9, Pc.faja); });          /* amarre */
        [[0.35, 0.95], [0.5, 1.02], [0.25, 1.05]].forEach(function (p, i) { bola(F.P[0], [p[0], 0.012, p[1]], 0.05 - i * 0.008, i % 2 ? Pc.varas2 : Pc.cafe, 1, 0.22, 1, 6); });   /* basurita */
        F.piv[3] = [0, 1.37, 0.03, 1]; F.piv[4] = [0, 1.37, 0.03, 1];
        F.amp[1] = [0, 0.08, 0, 0]; F.amp[3] = [0, 0.3, 0, 0]; F.amp[4] = [0, 0.3, 0, 0];
        F.off[2] = [0.38, 0, 0]; F.amp[2] = [0, 0.06, 0, 0.5];
        F.w = 5.0;
        return F;
      },
      /* señor sentado leyendo el periódico (sobre la banca: asiento a 0.475) */
      lee: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
        bola(a, [0, 0.56, -0.02], 0.16, Pc.pantalon, 1, 0.5, 0.8, 9);
        [-1, 1].forEach(function (s) {
          hueso(a, [s * 0.09, 0.552, -0.02], [s * 0.1, 0.54, 0.38], 0.072, 0.06, Pc.pantalon, 7);
          bola(a, [s * 0.1, 0.54, 0.38], 0.06, Pc.pantalon, 1, 1, 1, 6);
          hueso(a, [s * 0.1, 0.54, 0.38], [s * 0.11, 0.08, 0.42], 0.058, 0.045, Pc.pantalon, 7);
          bola(a, [s * 0.11, 0.045, 0.47], 0.05, Pc.zapato, 1, 0.65, 1.9, 6);
        });
        t.guardar().mover(0, 0.8, -0.02).escalar(1, 1, 0.68).cilindro(0.17, 0.158, 0.48, 12, Pc.manta).soltar();
        t.guardar().mover(0, 0.84, -0.02).escalar(1, 1, 0.7).cilindro(0.175, 0.165, 0.3, 12, Pc.cafe, true).soltar();   /* chaleco */
        bola(t, [0, 1.02, -0.02], 0.19, Pc.manta, 1, 0.42, 0.68, 10);
        [-1, 1].forEach(function (s) {                                                                              /* el periódico abierto, en V */
          t.en(s * 0.13, 0.92, 0.3, s * 0.3, function () {
            this.caja(0.27, 0.4, 0.004, Pc.papel);
            this.en(0, 0.15, 0.003, 0, function () { this.caja(0.22, 0.05, 0.002, Pc.tinta); });
            for (var l = 0; l < 6; l++) this.en(0, 0.08 - l * 0.045, 0.003, 0, function () { this.caja(0.22, 0.012, 0.002, Pc.gris); });
          });
        });
        cabezaDe(h, [0, 1.03, -0.01], [0, 1.2, 0.01]);
        h.en(0, 1.285, 0.0, 0, function () { this.cilindro(0.2, 0.2, 0.012, 16, Pc.fieltro); });
        h.en(0, 1.34, 0.0, 0, function () { this.cilindro(0.082, 0.095, 0.1, 12, Pc.fieltro); });
        h.en(0, 1.302, 0.0, 0, function () { this.cilindro(0.097, 0.097, 0.02, 12, Pc.negro); });
        brazo(F.P[3], null, [-0.19, 1.0, -0.02], [-0.27, 0.73, 0.05], [-0.25, 0.9, 0.255], Pc.manta, 0.052);
        brazo(F.P[4], null, [0.19, 1.0, -0.02], [0.27, 0.73, 0.05], [0.25, 0.9, 0.255], Pc.manta, 0.052);
        F.piv[1] = [0, 0.55, -0.02, -1]; F.piv[2] = [0, 1.04, -0.01, 1]; F.piv[3] = [-0.19, 1.0, -0.02, 1]; F.piv[4] = [0.19, 1.0, -0.02, 1];
        F.amp[1] = [0.012, 0, 0, 0]; F.off[2] = [0.3, 0, 0]; F.amp[2] = [0.03, 0.1, 0, 0]; F.fr[2] = [0.35];
        F.amp[3] = [0.02, 0, 0, 0]; F.amp[4] = [0.02, 0, 0, 0];
        F.w = 1.6;
        return F;
      },
      /* niño hincado que tira canicas (el brazo da el tiro) */
      canicas: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
        [-1, 1].forEach(function (s) {
          var x = s * 0.08;
          hueso(a, [x, 0.055, 0.1], [x, 0.045, -0.24], 0.042, 0.035, Pc.mezclilla, 6);
          bola(a, [x, 0.055, 0.1], 0.046, Pc.mezclilla, 1, 1, 1, 6);
          bola(a, [x, 0.04, -0.28], 0.034, Pc.huarache, 1, 0.75, 1.5, 6);
          hueso(a, [x, 0.06, 0.1], [x, 0.2, -0.18], 0.05, 0.062, Pc.mezclilla, 7);
        });
        bola(a, [0, 0.21, -0.2], 0.11, Pc.mezclilla, 1, 0.62, 0.85, 8);
        hueso(t, [0, 0.2, -0.19], [0, 0.43, 0.09], 0.12, 0.105, Pc.manta, 10, 0.75);
        bola(t, [0, 0.42, 0.075], 0.13, Pc.manta, 1, 0.5, 0.78, 8);
        cabezaDe(h, [0, 0.43, 0.09], [0, 0.52, 0.17], { r: 0.098, esc: 0.8 });
        brazo(F.P[3], null, [-0.12, 0.41, 0.07], [-0.17, 0.24, 0.15], [-0.15, 0.05, 0.24], Pc.manta, 0.038);
        bola(t, [0.12, 0.41, 0.07], 0.04, Pc.manta, 1, 1, 1, 6);
        hueso(t, [0.12, 0.41, 0.07], [0.15, 0.25, 0.2], 0.038, 0.033, Pc.manta, 7);
        bola(F.P[4], [0.15, 0.25, 0.2], 0.033, Pc.manta, 1, 1, 1, 6);
        hueso(F.P[4], [0.15, 0.25, 0.2], [0.11, 0.075, 0.3], 0.033, 0.027, Pc.piel, 7);
        bola(F.P[4], [0.11, 0.055, 0.315], 0.03, Pc.piel, 0.9, 0.8, 1, 6);
        /* el ruedo de gis y las canicas */
        for (var r = 0; r < 18; r++) { var an = r / 18 * Math.PI * 2; a.en(0.1 + Math.cos(an) * 0.22, 0.003, 0.58 + Math.sin(an) * 0.22, -an, function () { this.caja(0.012, 0.006, 0.075, Pc.blanco); }); }
        [[0.05, 0.55], [0.14, 0.62], [0.2, 0.5], [0.02, 0.68], [0.12, 0.42]].forEach(function (p, i) { bola(a, [p[0], 0.012, p[1]], 0.012, Pc.canica[i % 5], 1, 1, 1, 6); });
        F.piv[1] = [0, 0.2, -0.19, -1]; F.piv[2] = [0, 0.43, 0.09, 1]; F.piv[4] = [0.15, 0.25, 0.2, -1];
        F.off[2] = [0.25, 0, 0]; F.amp[2] = [0.04, 0.12, 0, 0.6]; F.fr[2] = [0.4];
        F.amp[4] = [-0.32, 0.12, 0, 0]; F.fr[4] = [1, 5, 0];
        F.amp[1] = [0.02, 0, 0, 0]; F.fr[1] = [0.5];
        F.w = 3.6;
        return F;
      },
      /* niña que bailó su trompo: el trompo gira y cabecea, ella mueve el cordel */
      trompo: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], t = F.P[1], h = F.P[2];
        [-1, 1].forEach(function (s) { hueso(a, [s * 0.05, 0.36, 0], [s * 0.055, 0.06, 0.01], 0.035, 0.03, Pc.piel2, 6); bola(a, [s * 0.056, 0.035, 0.04], 0.034, Pc.huarache, 1, 0.65, 1.6, 6); });
        a.guardar().mover(0, 0.5, 0).escalar(1, 1, 0.88).cilindro(0.11, 0.2, 0.3, 12, Pc.rosa).soltar();
        t.guardar().mover(0, 0.77, 0).escalar(1, 1, 0.72).cilindro(0.11, 0.1, 0.3, 10, Pc.blusa).soltar();
        bola(t, [0, 0.9, 0], 0.125, Pc.blusa, 1, 0.42, 0.72, 8);
        cabezaDe(h, [0, 0.92, 0], [0, 1.06, 0.02], { r: 0.095, esc: 0.8 });
        [-1, 1].forEach(function (s) { for (var i = 0; i < 4; i++) bola(h, [s * 0.065, 1.0 - i * 0.045, -0.07 - i * 0.004], 0.02, Pc.pelo, 1, 1.3, 1, 5); bola(h, [s * 0.066, 0.82, -0.085], 0.018, Pc.faja, 1.4, 0.7, 0.8, 5); });
        brazo(F.P[3], null, [-0.12, 0.89, 0], [-0.14, 0.72, 0.0], [-0.13, 0.56, 0.04], Pc.blusa, 0.036);
        brazo(F.P[4], null, [0.12, 0.89, 0], [0.15, 0.72, 0.06], [0.16, 0.58, 0.16], Pc.blusa, 0.036);
        hueso(F.P[4], [0.16, 0.56, 0.17], [0.19, 0.34, 0.22], 0.004, 0.004, Pc.varas2, 4);                      /* el cordel */
        /* el trompo: la punta en el piso (ahí gira) */
        var X = 0.06, Z = 0.44, T = F.P[7];
        T.en(X, 0.008, Z, 0, function () { this.cilindro(0.006, 0, 0.016, 6, Pc.gris); });
        T.en(X, 0.045, Z, 0, function () { this.cilindro(0.04, 0.008, 0.06, 12, Pc.madera3); });
        T.en(X, 0.06, Z, 0, function () { this.cilindro(0.035, 0.031, 0.007, 12, Pc.falda); });
        T.en(X, 0.04, Z, 0, function () { this.cilindro(0.025, 0.02, 0.006, 12, Pc.rojo); });
        T.en(X, 0.085, Z, 0, function () { this.cilindro(0.012, 0.04, 0.02, 12, Pc.rojo); });
        T.en(X + 0.03, 0.08, Z, 0, function () { this.caja(0.012, 0.012, 0.012, Pc.oro); });                  /* una marca: se ve girar */
        F.piv[1] = [0, 0.62, 0, -1]; F.piv[2] = [0, 0.93, 0, 1]; F.piv[4] = [0.12, 0.89, 0, 1]; F.piv[7] = [X, 0, Z, -1];
        F.off[2] = [0.42, 0, 0]; F.amp[2] = [0, 0.05, 0, 0]; F.fr[2] = [0.5];
        F.amp[4] = [0.25, 0, 0.05, 0]; F.fr[4] = [0.7];
        F.amp[7] = [0.06, 0, 0.03, 0]; F.fr[7] = [0.8, 0, 9];
        F.w = 2.4;
        return F;
      },
      /* el panadero que cruza con su canasta al hombro */
      panadero: function () {
        var F = nuevaFig(), Pc = pal();
        hombrePie(F, { camisa: Pc.manta, ala: 0.24 });
        brazo(F.P[3], null, [-0.2, 1.38, 0], [-0.47, 1.29, 0.04], [-0.54, 1.56, 0.02], Pc.manta, 0.055);
        F.P[3].en(-0.32, 1.535, 0, 0, function () { this.cilindro(0.21, 0.15, 0.18, 14, Pc.varas); });
        F.P[3].en(-0.32, 1.625, 0, 0, function () { this.cilindro(0.215, 0.215, 0.02, 14, Pc.varas2); });
        [[-0.32, 0], [-0.4, 0.07], [-0.24, -0.06], [-0.38, -0.08], [-0.25, 0.08]].forEach(function (p, i) { bola(F.P[3], [p[0], 1.64, p[1]], 0.06, i % 2 ? Pc.pan2 : Pc.pan, 1, 0.55, 1, 7); });
        brazo(F.P[4], null, [0.2, 1.38, 0], [0.215, 1.12, 0.01], [0.21, 0.88, 0.05], Pc.manta, 0.055);
        F.piv[3] = [-0.2, 1.38, 0, 1]; F.piv[4] = [0.2, 1.38, 0, 1];
        caminata(F, 0.36); F.amp[4] = [0.32, 0, 0, Math.PI];
        return F;
      },
      /* dic. 2026: VISITANTES QUE PASEAN (hombre y mujer), NIÑO QUE CORRE / ALUMNO y la MAESTRA: caminan con braceo */
      paseaH: function (op) {
        op = op || {}; var F = nuevaFig(), Pc = pal(), camisa = op.camisa ? col(op.camisa) : Pc.manta;
        hombrePie(F, { camisa: camisa, ala: op.ala || 0.22, pantalon: op.pantalon ? col(op.pantalon) : Pc.pantalon });
        brazo(F.P[3], null, [-0.2, 1.38, 0], [-0.215, 1.12, 0.01], [-0.21, 0.88, 0.05], camisa, 0.055);
        brazo(F.P[4], null, [0.2, 1.38, 0], [0.215, 1.12, 0.01], [0.21, 0.88, 0.05], camisa, 0.055);
        F.piv[3] = [-0.2, 1.38, 0, 1]; F.piv[4] = [0.2, 1.38, 0, 1];
        caminata(F, 0.34); F.amp[3] = [0.3, 0, 0, Math.PI]; F.amp[4] = [0.3, 0, 0, 0];
        return F;
      },
      paseaM: function (op) {
        op = op || {}; var F = nuevaFig(), Pc = pal(), blusa = op.blusa ? col(op.blusa) : Pc.blusa;
        mujerPie(F, { falda: op.falda ? col(op.falda) : Pc.falda3, blusa: blusa, rebozo: op.sinRebozo ? null : Pc.rebozo });
        brazo(F.P[3], null, [-0.185, 1.36, 0.02], [-0.2, 1.1, 0.02], [-0.19, 0.86, 0.06], blusa, 0.05);
        brazo(F.P[4], null, [0.185, 1.36, 0.02], [0.2, 1.1, 0.02], [0.19, 0.86, 0.06], blusa, 0.05);
        F.piv[0] = [0, 0.94, 0, -1]; F.piv[3] = [-0.185, 1.36, 0.02, 1]; F.piv[4] = [0.185, 1.36, 0.02, 1];
        F.amp[0] = [0.02, 0, 0.03, 0]; F.amp[3] = [0.26, 0, 0, Math.PI]; F.amp[4] = [0.26, 0, 0, 0]; F.amp[1] = [0, 0.05, 0, 0];
        F.w = 4.0; F.bob = 0.012;
        return F;
      },
      /* dic. 2026: NIÑA que juega: vestido con falda corta (las piernas se ven al correr), trenzas con moño */
      ninaCorre: function (op) {
        op = op || {}; var F = nuevaFig(), Pc = pal(), vest = col(op.vestido || '#c0436e');
        hombrePie(F, { camisa: vest, faja: vest, pantalon: Pc.piel, zapato: col(op.zapato || '#3a2a22'), sinSombrero: true });
        F.P[1].guardar().mover(0, 0.8, 0).escalar(1, 1, 0.85).cilindro(0.165, 0.27, 0.32, 12, vest).soltar();     /* falda */
        var h = F.P[2], pelo = Pc.pelo, mono = col(op.mono || '#f2c14e');
        [-1, 1].forEach(function (sd) {
          hueso(h, [sd * 0.075, 1.6, -0.08], [sd * 0.1, 1.38, -0.09], 0.028, 0.022, pelo, 5);                       /* trenza */
          bola(h, [sd * 0.1, 1.37, -0.09], 0.026, mono, 1, 1, 1, 5);                                               /* moño */
        });
        brazo(F.P[3], null, [-0.2, 1.38, 0], [-0.22, 1.13, 0.05], [-0.2, 0.92, 0.12], vest, 0.05);
        brazo(F.P[4], null, [0.2, 1.38, 0], [0.22, 1.13, 0.05], [0.2, 0.92, 0.12], vest, 0.05);
        F.piv[3] = [-0.2, 1.38, 0, 1]; F.piv[4] = [0.2, 1.38, 0, 1];
        caminata(F, 0.55); F.amp[3] = [0.6, 0, 0, Math.PI]; F.amp[4] = [0.6, 0, 0, 0];
        return F;
      },
      ninoCorre: function (op) {
        op = op || {}; var F = nuevaFig(), Pc = pal(), camisa = op.camisa ? col(op.camisa) : Pc.manta;
        hombrePie(F, { camisa: camisa, ala: 0.16, pantalon: op.pantalon ? col(op.pantalon) : Pc.pantalon });
        brazo(F.P[3], null, [-0.2, 1.38, 0], [-0.22, 1.13, 0.05], [-0.2, 0.92, 0.12], camisa, 0.055);
        brazo(F.P[4], null, [0.2, 1.38, 0], [0.22, 1.13, 0.05], [0.2, 0.92, 0.12], camisa, 0.055);
        F.piv[3] = [-0.2, 1.38, 0, 1]; F.piv[4] = [0.2, 1.38, 0, 1];
        caminata(F, op.corre ? 0.55 : 0.34); F.amp[3] = [op.corre ? 0.6 : 0.3, 0, 0, Math.PI]; F.amp[4] = [op.corre ? 0.6 : 0.3, 0, 0, 0];
        return F;
      },
      /* señora con su cántaro en la cabeza (afuera, por la calle) */
      cantaro: function () {
        var F = nuevaFig(), Pc = pal();
        mujerPie(F, { falda: Pc.falda3, rebozo: Pc.rebozo, pies: false });
        brazo(F.P[3], null, [-0.185, 1.36, 0.02], [-0.33, 1.6, 0.03], [-0.185, 1.84, 0.02], Pc.blusa, 0.05);
        F.P[2].en(0, 1.69, 0.0, 0, function () { this.cilindro(0.07, 0.07, 0.025, 10, Pc.raya); });
        bola(F.P[2], [0, 1.86, 0], 0.15, Pc.barro, 1, 1.05, 1, 10);
        F.P[2].en(0, 2.03, 0, 0, function () { this.cilindro(0.05, 0.065, 0.08, 10, Pc.barro); });
        F.P[2].en(0, 2.075, 0, 0, function () { this.cilindro(0.062, 0.05, 0.02, 10, Pc.barro2); });
        brazo(F.P[4], null, [0.185, 1.36, 0.02], [0.2, 1.1, 0.02], [0.19, 0.86, 0.06], Pc.blusa, 0.05);
        F.piv[0] = [0, 0.94, 0, -1]; F.piv[3] = [-0.185, 1.36, 0.02, 1]; F.piv[4] = [0.185, 1.36, 0.02, 1];
        F.amp[0] = [0.02, 0, 0.03, 0]; F.amp[4] = [0.3, 0, 0, Math.PI]; F.amp[1] = [0, 0.05, 0, 0];
        F.w = 4.0; F.bob = 0.012;
        return F;
      },
      /* campesino que arrea (camina junto a su burro) */
      arriero: function () {
        var F = nuevaFig(), Pc = pal();
        hombrePie(F, { camisa: Pc.manta2, ala: 0.28, pantalon: Pc.manta });
        brazo(F.P[3], null, [-0.2, 1.38, 0], [-0.215, 1.12, 0.01], [-0.21, 0.88, 0.05], Pc.manta2, 0.055);
        brazo(F.P[4], null, [0.2, 1.38, 0], [0.22, 1.13, 0.06], [0.2, 0.95, 0.24], Pc.manta2, 0.055);
        hueso(F.P[4], [0.2, 0.96, 0.27], [0.24, 1.55, 0.62], 0.01, 0.007, Pc.madera3, 5);                        /* la vara */
        F.piv[3] = [-0.2, 1.38, 0, 1]; F.piv[4] = [0.2, 1.38, 0, 1];
        caminata(F, 0.34); F.amp[3] = [0.3, 0, 0, Math.PI];
        return F;
      },
      /* burro (cargado de leña si camina; amarrado a un poste si espera afuera) */
      burro: function (op) {
        op = op || {};
        var F = nuevaFig(), Pc = pal(), a = F.P[0], h = F.P[2];
        bola(a, [0, 0.88, 0], 0.26, Pc.burro, 0.92, 1.0, 2.0, 10);
        bola(a, [0, 0.8, 0.02], 0.22, Pc.burro2, 0.9, 0.8, 1.9, 8);
        bola(a, [0, 1.0, -0.36], 0.2, Pc.burro, 1, 0.9, 1.1, 8);
        bola(a, [0, 1.02, 0.34], 0.2, Pc.burro, 1, 0.95, 1.05, 8);
        var piernas = [[-0.12, 0.38, 3], [0.12, 0.38, 4], [-0.12, -0.38, 5], [0.12, -0.38, 6]];
        piernas.forEach(function (q) {
          var L = F.P[q[2]];
          hueso(L, [q[0], 0.82, q[1]], [q[0], 0.4, q[1] + 0.01], 0.06, 0.042, Pc.burro, 7);
          hueso(L, [q[0], 0.4, q[1] + 0.01], [q[0], 0.07, q[1]], 0.04, 0.035, Pc.burro2, 6);
          L.en(q[0], op.camina ? 0.038 : 0.035, q[1] + 0.01, 0, function () { this.cilindro(0.042, 0.048, 0.07, 8, Pc.burro3); });   /* caminando, los cascos nunca se hunden al dar el paso */
          F.piv[q[2]] = [q[0], 0.82, q[1], -1];
        });
        hueso(h, [0, 1.0, 0.42], [0, 1.24, 0.66], 0.14, 0.09, Pc.burro, 9, 0.8);
        h.en(0, 1.28, 0.53, 0, function () { this.caja(0.03, 0.12, 0.3, Pc.burro3); });                         /* crin */
        h.guardar().mover(0, 1.2, 0.8).girarX(0.75).escalar(0.78, 0.82, 1.55).esfera(0.12, 9, 6, Pc.burro).soltar();
        bola(h, [0, 1.07, 0.93], 0.075, Pc.burro2, 0.95, 0.8, 1.05, 7);
        [-1, 1].forEach(function (s) {
          hueso(h, [s * 0.05, 1.31, 0.73], [s * 0.09, 1.5, 0.66], 0.03, 0.012, Pc.burro, 6);
          bola(h, [s * 0.07, 1.22, 0.86], 0.014, Pc.negro, 1, 1, 1, 4);
        });
        h.guardar().mover(0, 1.16, 0.86).girarX(0.75).escalar(1, 1, 1).cilindro(0.1, 0.1, 0.025, 10, Pc.cafe, true).soltar();   /* jáquima */
        hueso(F.P[7], [0, 0.98, -0.5], [0, 0.6, -0.58], 0.024, 0.018, Pc.burro, 5);
        bola(F.P[7], [0, 0.56, -0.585], 0.035, Pc.burro3, 1, 1.6, 1, 5);
        if (op.carga) {
          a.en(0, 1.13, 0, 0, function () { this.caja(0.5, 0.04, 0.55, Pc.petate || Pc.varas); });
          [-1, 1].forEach(function (s) { for (var k = 0; k < 5; k++) hueso(a, [s * (0.3 + (k % 2) * 0.04), 0.98 + (k >> 1) * 0.07, -0.35], [s * (0.3 + (k % 2) * 0.04), 0.98 + (k >> 1) * 0.07, 0.35], 0.04, 0.04, k % 2 ? Pc.lena : Pc.madera2, 6); a.en(s * 0.28, 1.05, 0, 0, function () { this.caja(0.04, 0.24, 0.05, Pc.cafe); }); });
        }
        F.piv[2] = [0, 1.02, 0.42, -1]; F.piv[7] = [0, 0.98, -0.5, -1];
        F.amp[7] = [0, 0, 0.45, 0]; F.fr[7] = [1.2];
        if (op.camina) {
          F.amp[3] = [0.3, 0, 0, 0]; F.amp[6] = [0.3, 0, 0, 0]; F.amp[4] = [0.3, 0, 0, Math.PI]; F.amp[5] = [0.3, 0, 0, Math.PI];
          F.amp[2] = [0.05, 0, 0, 0]; F.fr[2] = [2]; F.bob = 0; F.w = 4.0;
        } else { F.amp[2] = [0.04, 0.05, 0, 0]; F.fr[2] = [0.3]; F.w = 1.4; }
        return F;
      },
      /* gallina: el cuerpo y la cabeza bajan a picotear */
      gallina: function (op) {
        var F = nuevaFig(), Pc = pal(), c = op && op.cafe ? Pc.gallina2 : Pc.gallina, t = F.P[1], h = F.P[2];
        [-1, 1].forEach(function (s) { hueso(F.P[0], [s * 0.04, 0.13, 0], [s * 0.04, 0.012, 0.012], 0.009, 0.008, Pc.pico, 4); bola(F.P[0], [s * 0.04, 0.008, 0.03], 0.02, Pc.pico, 0.8, 0.3, 1.4, 5); });
        bola(t, [0, 0.2, 0], 0.11, c, 1, 0.95, 1.35, 9);
        hueso(t, [0, 0.23, -0.11], [0, 0.34, -0.19], 0.06, 0.02, c, 7, 0.45);
        [-1, 1].forEach(function (s) { bola(t, [s * 0.09, 0.21, -0.01], 0.07, c, 0.35, 0.75, 1.3, 7); });
        hueso(h, [0, 0.25, 0.1], [0, 0.32, 0.13], 0.04, 0.035, c, 6);
        bola(h, [0, 0.33, 0.14], 0.045, c, 0.9, 1, 1.1, 7);
        bola(h, [0, 0.38, 0.14], 0.02, Pc.cresta, 0.5, 1, 1.6, 5);
        bola(h, [0, 0.3, 0.17], 0.012, Pc.cresta, 0.7, 1.4, 0.7, 4);
        hueso(h, [0, 0.33, 0.18], [0, 0.322, 0.212], 0.012, 0.003, Pc.pico, 5);
        [-1, 1].forEach(function (s) { bola(h, [s * 0.035, 0.34, 0.155], 0.007, Pc.negro, 1, 1, 1, 4); });
        F.piv[1] = [0, 0.12, 0, -1]; F.piv[2] = [0, 0.24, 0.1, 1];
        F.amp[1] = [0.5, 0, 0, 0]; F.fr[1] = [1, 4, 0]; F.amp[2] = [1.2, 0.2, 0, 0]; F.fr[2] = [1, 4, 0];
        F.w = 2.8;
        return F;
      },
      /* perro dormido: levanta la cabeza si te acercas */
      /* dic. 2026: EL PERRO ECHADO, con el mismo diseño que el perro de pie: echado como esfinge, patas delanteras
         estiradas al frente, traseras dobladas a los lados, cola enroscada en el piso. Descansa con la cabeza sobre las
         patas; si te acercas, levanta la cabeza y menea la cola */
      perro: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], h = F.P[2], cola = F.P[7];
        bola(a, [0, 0.15, -0.02], 0.115, Pc.perro, 1.05, 0.85, 2.25, 10);                       /* lomo */
        bola(a, [0, 0.14, 0.15], 0.102, Pc.perro2, 0.95, 0.92, 1.0, 9);                         /* pecho */
        bola(a, [0.02, 0.15, -0.2], 0.1, Pc.perro, 1.15, 0.88, 1.0, 8);                         /* cadera (un poco de lado) */
        hueso(a, [0, 0.17, 0.19], [0, 0.25, 0.28], 0.058, 0.048, Pc.perro, 7);                  /* cuello */
        [-1, 1].forEach(function (sd) {
          hueso(a, [sd * 0.06, 0.06, 0.17], [sd * 0.065, 0.034, 0.38], 0.032, 0.026, Pc.perro, 6);   /* pata delantera estirada */
          bola(a, [sd * 0.065, 0.03, 0.405], 0.03, Pc.perro2, 1, 0.7, 1.45, 6);
          bola(a, [sd * 0.1, 0.12, -0.18], 0.07, Pc.perro, 0.7, 1.0, 1.3, 7);                     /* muslo doblado */
          hueso(a, [sd * 0.125, 0.045, -0.27], [sd * 0.115, 0.033, -0.09], 0.026, 0.023, Pc.perro, 6);   /* pata trasera recogida */
          bola(a, [sd * 0.11, 0.026, -0.065], 0.029, Pc.perro2, 1, 0.7, 1.45, 6);
        });
        /* cabeza (la misma del perro de pie) */
        bola(h, [0, 0.31, 0.36], 0.068, Pc.perro, 0.95, 0.86, 1.0, 9);
        hueso(h, [0, 0.292, 0.4], [0, 0.27, 0.5], 0.04, 0.03, Pc.perro2, 7);
        bola(h, [0, 0.274, 0.515], 0.017, Pc.negro, 1.1, 0.85, 0.9, 5);
        bola(h, [0, 0.248, 0.465], 0.02, Pc.perro2, 1.1, 0.5, 1.4, 5);
        [-1, 1].forEach(function (sd) {
          bola(h, [sd * 0.034, 0.325, 0.415], 0.012, Pc.negro, 1, 1, 0.7, 5);
          bola(h, [sd * 0.031, 0.329, 0.424], 0.004, col('#f4efe6'), 1, 1, 1, 4);
          hueso(h, [sd * 0.045, 0.355, 0.34], [sd * 0.062, 0.435, 0.325], 0.026, 0.006, Pc.cafe, 5);
        });
        /* cola enroscada en el piso */
        var cp = [[0, 0.12, -0.29], [0.07, 0.06, -0.34], [0.15, 0.04, -0.3], [0.2, 0.035, -0.2], [0.21, 0.032, -0.1]];
        for (var i = 0; i < 4; i++) hueso(cola, cp[i], cp[i + 1], 0.026 - i * 0.004, 0.022 - i * 0.004, Pc.perro, 5);
        F.piv[2] = [0, 0.2, 0.24, -1]; F.piv[7] = [0, 0.12, -0.29, -1];
        F.off[2] = [0.42, 0, 0];                                                                 /* descansa: cabeza sobre las patas */
        F.amp[2] = [0.02, 0, 0, 0]; F.fr[2] = [0.5];                                            /* respira */
        F.w = 1.2;
        return F;
      },
      /* dic. 2026: EL PERRO DE PIE (el mismo perro, para cuando camina): cuatro patas que van al trote en diagonal
         (delantera izquierda con trasera derecha), cabeza que se mece y la cola que menea */
      perroAnda: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], h = F.P[2], cola = F.P[7];
        /* cuerpo de perro mestizo: pecho hondo, panza recogida, lomo recto y cadera */
        bola(a, [0, 0.43, -0.01], 0.115, Pc.perro, 1.0, 0.92, 2.25, 10);                         /* lomo */
        bola(a, [0, 0.39, 0.15], 0.112, Pc.perro2, 0.95, 1.08, 1.0, 9);                          /* pecho */
        bola(a, [0, 0.37, -0.04], 0.085, Pc.perro2, 0.9, 0.75, 1.7, 8);                          /* panza recogida */
        bola(a, [0, 0.43, -0.19], 0.1, Pc.perro, 1.0, 0.95, 1.05, 8);                            /* cadera */
        hueso(a, [0, 0.46, 0.2], [0, 0.56, 0.31], 0.062, 0.05, Pc.perro, 7);                     /* cuello */
        /* patas delanteras: rectas, con su codo y su pata */
        [[3, -0.06], [4, 0.06]].forEach(function (q) {
          var L = F.P[q[0]], x = q[1], z = 0.17;
          hueso(L, [x, 0.4, z], [x, 0.21, z + 0.01], 0.037, 0.03, Pc.perro, 6);
          hueso(L, [x, 0.21, z + 0.01], [x, 0.045, z + 0.02], 0.028, 0.023, Pc.perro, 6);
          bola(L, [x, 0.03, z + 0.045], 0.029, Pc.perro2, 1, 0.7, 1.45, 6);
          F.piv[q[0]] = [x, 0.4, z, -1];
        });
        /* patas traseras: muslo grueso, corvejón hacia atrás y pata */
        [[5, -0.065], [6, 0.065]].forEach(function (q) {
          var L = F.P[q[0]], x = q[1], z = -0.2;
          hueso(L, [x, 0.43, z], [x, 0.25, z - 0.07], 0.052, 0.034, Pc.perro, 7);
          hueso(L, [x, 0.25, z - 0.07], [x, 0.12, z - 0.1], 0.03, 0.025, Pc.perro, 6);
          hueso(L, [x, 0.12, z - 0.1], [x, 0.04, z - 0.07], 0.024, 0.022, Pc.perro, 6);
          bola(L, [x, 0.03, z - 0.045], 0.029, Pc.perro2, 1, 0.7, 1.45, 6);
          F.piv[q[0]] = [x, 0.43, z, -1];
        });
        /* cabeza: cráneo, hocico largo, nariz negra, ojos con brillo y orejas paradas */
        bola(h, [0, 0.61, 0.36], 0.068, Pc.perro, 0.95, 0.86, 1.0, 9);
        hueso(h, [0, 0.592, 0.4], [0, 0.57, 0.5], 0.04, 0.03, Pc.perro2, 7);
        bola(h, [0, 0.574, 0.515], 0.017, Pc.negro, 1.1, 0.85, 0.9, 5);
        bola(h, [0, 0.548, 0.465], 0.02, Pc.perro2, 1.1, 0.5, 1.4, 5);                          /* mandíbula */
        [-1, 1].forEach(function (sd) {
          bola(h, [sd * 0.034, 0.625, 0.415], 0.012, Pc.negro, 1, 1, 0.7, 5);                    /* ojo */
          bola(h, [sd * 0.031, 0.629, 0.424], 0.004, col('#f4efe6'), 1, 1, 1, 4);                  /* brillo */
          hueso(h, [sd * 0.045, 0.655, 0.34], [sd * 0.062, 0.735, 0.325], 0.026, 0.006, Pc.cafe, 5);   /* oreja */
        });
        /* cola curva hacia arriba */
        var cp = [[0, 0.46, -0.28], [0, 0.51, -0.35], [0, 0.57, -0.38], [0, 0.62, -0.36], [0, 0.65, -0.32]];
        for (var i = 0; i < 4; i++) hueso(cola, cp[i], cp[i + 1], 0.026 - i * 0.004, 0.022 - i * 0.004, Pc.perro, 5);
        F.piv[2] = [0, 0.5, 0.27, -1]; F.piv[1] = [0, 0.4, 0, -1]; F.piv[7] = [0, 0.46, -0.28, -1];
        var A = 0.48;
        F.amp[3] = [A, 0, 0, 0]; F.amp[6] = [A, 0, 0, 0]; F.amp[4] = [A, 0, 0, Math.PI]; F.amp[5] = [A, 0, 0, Math.PI];   /* trote en diagonal */
        F.amp[2] = [0.045, 0, 0, 0.6]; F.fr[2] = [2];                                             /* la cabeza sube y baja con el paso */
        F.w = 5.0; F.bob = 0.014;
        return F;
      },
      /* vitrola de manivela sobre su mesita: el disco gira mientras suena */
      vitrola: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], d = F.P[7];
        mesita(a, 0.56, 0.42, 0.62, Pc.madera);
        a.en(0, 0.68, 0, 0, function () { this.caja(0.34, 0.12, 0.34, Pc.madera2); });
        a.en(0, 0.68, 0.172, 0, function () { this.caja(0.26, 0.06, 0.006, Pc.madera3); });
        a.en(0.18, 0.69, 0.05, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.008, 0.008, 0.06, 5, Pc.laton).soltar(); });
        a.en(0.215, 0.69, 0.05, 0, function () { this.caja(0.01, 0.07, 0.012, Pc.laton); });
        a.en(0.215, 0.66, 0.05, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.012, 0.012, 0.04, 6, Pc.madera3).soltar(); });
        d.en(0, 0.746, -0.01, 0, function () { this.cilindro(0.13, 0.13, 0.012, 18, Pc.negro); });
        d.en(0, 0.753, -0.01, 0, function () { this.cilindro(0.04, 0.04, 0.003, 12, Pc.rojo); });
        d.en(0.07, 0.754, -0.01, 0, function () { this.caja(0.012, 0.003, 0.012, Pc.oro); });
        a.en(0.13, 0.765, -0.12, 0, function () { this.cilindro(0.016, 0.02, 0.05, 8, Pc.laton); });
        hueso(a, [0.13, 0.79, -0.12], [0.03, 0.768, 0.06], 0.008, 0.007, Pc.laton, 5);                            /* el brazo de la aguja */
        hueso(a, [0.03, 0.768, 0.06], [0.03, 0.753, 0.062], 0.004, 0.002, Pc.gris, 4);
        hueso(a, [0.13, 0.79, -0.12], [0.06, 0.97, -0.01], 0.02, 0.035, Pc.laton, 8);                            /* la bocina */
        a.guardar().mover(0.04, 1.06, 0.07).girarX(0.85).girarZ(0.25).cilindro(0.2, 0.035, 0.24, 14, Pc.laton, true).soltar();
        a.guardar().mover(0.04, 1.06, 0.07).girarX(0.85).girarZ(0.25).cilindro(0.196, 0.032, 0.236, 14, Pc.madera2, true).soltar();
        F.piv[7] = [0, 0.74, -0.01, -1]; F.fr[7] = [1, 0, 0];
        F.w = 1;
        return F;
      },
      /* máquina de coser de pedal: el pedal mece, la rueda gira */
      coser: function () {
        var F = nuevaFig(), Pc = pal(), a = F.P[0], w = F.P[7], p = F.P[3], v = F.P[6];
        [-0.36, 0.36].forEach(function (x) {
          a.en(x, 0.38, 0, 0, function () { this.caja(0.04, 0.72, 0.06, Pc.fierro); });
          a.en(x, 0.03, 0, 0, function () { this.caja(0.05, 0.06, 0.4, Pc.fierro); });
          a.en(x, 0.7, 0, 0, function () { this.caja(0.05, 0.04, 0.36, Pc.fierro); });
        });
        a.en(0, 0.12, -0.05, 0, function () { this.caja(0.72, 0.03, 0.03, Pc.fierro); });
        a.en(0, 0.745, 0, 0, function () { this.caja(0.86, 0.03, 0.44, Pc.madera); });
        a.en(-0.2, 0.615, 0.0, 0, function () { this.caja(0.3, 0.23, 0.38, Pc.madera2); });                         /* cajones */
        a.en(-0.2, 0.615, 0.191, 0, function () { this.caja(0.04, 0.02, 0.006, Pc.oro); });
        /* la cabeza de la máquina */
        a.en(0.06, 0.82, -0.04, 0, function () { this.caja(0.34, 0.12, 0.1, Pc.negro); });
        a.en(0.2, 0.92, -0.04, 0, function () { this.caja(0.08, 0.2, 0.09, Pc.negro); });
        a.en(-0.09, 0.98, -0.04, 0, function () { this.caja(0.06, 0.1, 0.08, Pc.negro); });
        a.en(0.05, 1.0, -0.04, 0, function () { this.caja(0.34, 0.07, 0.08, Pc.negro); });
        a.en(-0.09, 0.9, -0.04, 0, function () { this.caja(0.012, 0.06, 0.012, Pc.gris); });
        a.en(0.05, 1.0, 0.0, 0, function () { this.caja(0.22, 0.012, 0.004, Pc.oro); });
        a.en(0.0, 0.762, 0.06, 0, function () { this.caja(0.34, 0.006, 0.18, Pc.manta); });                      /* la tela que se cose */
        v.guardar().mover(0.26, 0.96, -0.04).girarZ(Math.PI / 2).cilindro(0.05, 0.05, 0.03, 12, Pc.negro).soltar();   /* volante de la mano */
        v.en(0.276, 0.96, -0.01, 0, function () { this.caja(0.004, 0.012, 0.03, Pc.oro); });
        /* la rueda grande y el pedal */
        w.guardar().mover(0.3, 0.38, 0).girarZ(Math.PI / 2).cilindro(0.2, 0.2, 0.02, 18, Pc.fierro, true).soltar();
        w.guardar().mover(0.3, 0.38, 0).girarZ(Math.PI / 2).cilindro(0.17, 0.17, 0.024, 18, Pc.fierro, true).soltar();
        [0, 1, 2].forEach(function (k) { w.guardar().mover(0.3, 0.38, 0).girarX(k * Math.PI / 3).caja(0.012, 0.34, 0.012, Pc.fierro).soltar(); });
        hueso(a, [0.3, 0.38, 0], [0.24, 0.95, -0.04], 0.004, 0.004, Pc.cafe, 4);                                   /* banda */
        p.en(0, 0.09, 0.05, 0, function () { this.caja(0.5, 0.02, 0.24, Pc.fierro); });
        F.piv[7] = [0.3, 0.38, 0, -1]; F.piv[6] = [0.26, 0.96, -0.04, -1]; F.piv[3] = [0, 0.08, 0.05, -1];
        F.fr[7] = [1, 0, 0]; F.fr[6] = [1, 0, 0]; F.amp[3] = [0, 0, 0, 0];
        F.w = 9;
        return F;
      }
    };
    function mesita(Kc, w, d, h, c) {
      Kc.en(0, h - 0.015, 0, 0, function () { this.caja(w, 0.03, d, c); });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { Kc.en(q[0] * (w / 2 - 0.04), (h - 0.03) / 2, q[1] * (d / 2 - 0.04), 0, function () { this.caja(0.04, h - 0.03, 0.04, pal().madera2); }); });
      Kc.en(0, h - 0.06, 0, 0, function () { this.caja(w - 0.08, 0.05, d - 0.08, pal().madera2); });
    }
    function silla(Kc, x, z, giro, c) {
      Kc.en(x, 0, z, giro, function () {
        this.en(0, 0.44, 0, 0, function () { this.caja(0.4, 0.04, 0.38, c); });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var alto = q[1] < 0 ? 0.92 : 0.42; this.en(q[0] * 0.17, alto / 2, q[1] * 0.16, 0, function () { this.caja(0.035, alto, 0.035, pal().madera2); }); }, this);
        this.en(0, 0.86, -0.16, 0, function () { this.caja(0.36, 0.07, 0.03, c); });
        this.en(0, 0.66, -0.16, 0, function () { this.caja(0.36, 0.05, 0.025, c); });
        [-0.17, 0.17].forEach(function (x) { this.en(x, 0.16, 0, 0, function () { this.caja(0.025, 0.025, 0.3, pal().madera2); }); }, this);   /* travesaños, de pata a pata */
      });
    }

    /* ---------- lo que no se mueve: una sola pieza para toda la sala ---------- */
    function aMundo(L, x, y, z) { var c = Math.cos(L.yaw), s = Math.sin(L.yaw); return [L.x + (x * c + z * s) * K, L.y + y * K, L.z + (-x * s + z * c) * K]; }
    var LUCES = [], VAPORES = [];
    function llama(L, x, y, z, tam, soloNoche, pared) { var p = aMundo(L, x, y, z); LUCES.push({ p: p, t: (tam || 0.03) * K, noche: soloNoche ? 1 : 0, pared: pared != null ? aMundo(L, x, y + 0.08, pared) : null, yaw: L.yaw }); }
    function vapor(L, x, y, z, tipo) { VAPORES.push({ p: aMundo(L, x, y, z), tipo: tipo || 0 }); }
    function cosasMesa(Kc, L) {
      var Pc = pal();
      Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
      Kc.en(-0.15, 0, -0.08, 0, function () { mesita(this, 0.7, 0.44, 0.76, Pc.madera); });
      Kc.en(-0.15, 0.762, -0.08, 0, function () { this.caja(0.62, 0.004, 0.38, Pc.mantel); });
      /* jarrito de café de olla, humeando */
      Kc.en(0.02, 0.8, 0.0, 0, function () { this.cilindro(0.04, 0.032, 0.07, 10, Pc.barro); });
      Kc.en(0.02, 0.836, 0.0, 0, function () { this.cilindro(0.036, 0.036, 0.003, 10, Pc.cafe); });
      hueso(Kc, [0.06, 0.82, 0], [0.075, 0.79, 0], 0.008, 0.008, Pc.barro, 4);
      vapor(L, 0.02, 0.84, 0.0, 0);
      /* pan dulce en su plato */
      Kc.en(-0.12, 0.768, 0.02, 0, function () { this.cilindro(0.085, 0.07, 0.012, 14, Pc.barro2); });
      bola(Kc, [-0.14, 0.785, 0.01], 0.045, Pc.pan, 1, 0.55, 1, 7); bola(Kc, [-0.09, 0.785, 0.04], 0.04, Pc.pan2, 1, 0.5, 1, 7);
      Kc.guardar().mover(-0.14, 0.808, 0.01).escalar(1, 0.3, 1).esfera(0.04, 7, 4, Pc.azucar, true).soltar();
      /* periódico doblado */
      Kc.en(-0.33, 0.768, 0.05, 0.3, function () { this.caja(0.2, 0.008, 0.28, Pc.papel); this.en(0, 0.005, -0.06, 0, function () { this.caja(0.16, 0.002, 0.04, Pc.tinta); }); });
      /* quinqué (de noche se enciende) */
      Kc.en(-0.36, 0.785, -0.2, 0, function () { this.cilindro(0.05, 0.06, 0.04, 10, Pc.laton); });
      Kc.en(-0.36, 0.83, -0.2, 0, function () { this.cilindro(0.04, 0.05, 0.05, 10, Pc.vidrio); });
      Kc.en(-0.36, 0.86, -0.2, 0, function () { this.cilindro(0.03, 0.03, 0.012, 10, Pc.laton); });
      Kc.en(-0.36, 0.94, -0.2, 0, function () { this.cilindro(0.022, 0.03, 0.14, 10, Pc.vidrio, true); });
      llama(L, -0.36, 0.87, -0.2, 0.035, true, -0.34);
      /* silla con el rebozo colgado */
      silla(Kc, 0.42, 0.02, -Math.PI / 2, Pc.madera3);
      Kc.guardar().mover(0.42 + 0.16, 0, 0.02).girarY(-Math.PI / 2);
      Kc.en(0, 0.9, 0.0, 0, function () { this.caja(0.4, 0.035, 0.06, Pc.rebozo2); });
      Kc.en(0, 0.72, 0.035, 0, function () { this.caja(0.34, 0.34, 0.012, Pc.rebozo2); });
      Kc.en(0, 0.75, -0.035, 0, function () { this.caja(0.3, 0.28, 0.012, Pc.rebozo2); });
      for (var f = 0; f < 9; f++) Kc.en(-0.15 + f * 0.0375, 0.52, 0.035, 0, function () { this.caja(0.006, 0.09, 0.006, Pc.raya); });
      [0.64, 0.79].forEach(function (y) { Kc.en(0, y, 0.0425, 0, function () { this.caja(0.34, 0.018, 0.003, Pc.raya); }); });
      Kc.soltar();
      /* costal de maíz abierto */
      bola(Kc, [-0.62, 0.2, 0.18], 0.16, Pc.costal, 1, 1.3, 1, 9);
      Kc.en(-0.62, 0.4, 0.18, 0, function () { this.cilindro(0.11, 0.13, 0.04, 10, Pc.costal, true); });
      Kc.en(-0.62, 0.385, 0.18, 0, function () { this.cilindro(0.11, 0.11, 0.01, 10, Pc.maiz); });
      for (var m = 0; m < 9; m++) Kc.en(-0.48 + (m % 3) * 0.04, 0.006, 0.26 + Math.floor(m / 3) * 0.035, m, function () { this.caja(0.016, 0.012, 0.02, Pc.maiz); });
      /* el sombrero colgado en su clavo */
      Kc.en(0.45, 1.55, -0.335, 0, function () { this.guardar().girarX(Math.PI / 2).cilindro(0.006, 0.006, 0.05, 5, Pc.fierro).soltar(); });
      Kc.guardar().mover(0.45, 1.46, -0.3).girarX(1.35);
      Kc.en(0, 0, 0, 0, function () { this.cilindro(0.21, 0.21, 0.012, 16, Pc.palma); });
      Kc.en(0, 0.055, 0, 0, function () { this.cilindro(0.075, 0.095, 0.1, 12, Pc.palma); });
      Kc.en(0, 0.012, 0, 0, function () { this.cilindro(0.097, 0.097, 0.018, 12, Pc.palma2); });
      Kc.soltar();
      Kc.soltar();
    }
    /* la ofrenda (Día de Muertos), el nacimiento (posadas) o la mesa patria (septiembre) */
    function cosasOfrenda(Kc, L, k) {
      var Pc = pal();
      Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
      if (k === 'muertos') {
        /* tres escalones con su mantel */
        [[0.5, 1.2, 0.52, -0.06], [0.3, 1.0, 0.3, -0.17], [0.3, 0.76, 0.16, -0.24]].forEach(function (e, i) {
          var y0 = i === 0 ? 0 : (i === 1 ? 0.5 : 0.8), alto = e[0];
          Kc.en(0, y0 + alto / 2, e[3], 0, function () { this.caja(e[1], alto, e[2], Pc.madera2); });
          Kc.en(0, y0 + alto + 0.004, e[3], 0, function () { this.caja(e[1] + 0.03, 0.008, e[2] + 0.03, Pc.mantel); });
          Kc.en(0, y0 + alto - 0.04, e[3] + e[2] / 2 + 0.016, 0, function () { this.caja(e[1] + 0.03, 0.08, 0.004, Pc.mantel); });
          for (var b = 0; b < 7; b++) Kc.en(-e[1] / 2 + 0.1 + b * (e[1] - 0.2) / 6, y0 + alto - 0.1, e[3] + e[2] / 2 + 0.019, 0, function () { this.caja(0.1, 0.06, 0.003, [Pc.flor, Pc.rosa, Pc.morado, Pc.verdeB][b % 4]); });   /* papel picado del mantel */
        });
        /* flores de cempasúchil en sus jarrones de barro */
        [[-0.7, 0.12], [0.7, 0.12]].forEach(function (p) {
          Kc.en(p[0], 0.13, p[1], 0, function () { this.cilindro(0.08, 0.06, 0.26, 10, Pc.barro); });
          for (var i = 0; i < 7; i++) { var an = i / 7 * Math.PI * 2, hh = 0.3 + (i % 3) * 0.06, fx = p[0] + Math.cos(an) * 0.05, fz = p[1] + Math.sin(an) * 0.05; hueso(Kc, [p[0], 0.26, p[1]], [fx, 0.26 + hh, fz], 0.006, 0.005, Pc.verde, 4); bola(Kc, [fx, 0.28 + hh, fz], 0.05, i % 2 ? Pc.flor : Pc.flor2, 1, 0.75, 1, 7); }
        });
        /* arco de flores sobre dos carrizos */
        [-0.66, 0.66].forEach(function (x) { hueso(Kc, [x, 0, -0.27], [x, 1.62, -0.27], 0.012, 0.012, Pc.varas, 5); });
        for (var a = 0; a <= 16; a++) { var u = a / 16, ax = -0.66 + 1.32 * u, ay = 1.62 + Math.sin(u * Math.PI) * 0.22; bola(Kc, [ax, ay, -0.27], 0.045, a % 2 ? Pc.flor : Pc.flor2, 1, 1, 0.8, 6); }
        for (var b2 = 0; b2 <= 6; b2++) bola(Kc, [-0.66, 0.25 + b2 * 0.22, -0.27], 0.04, Pc.flor, 1, 1, 0.8, 6), bola(Kc, [0.66, 0.25 + b2 * 0.22, -0.27], 0.04, Pc.flor, 1, 1, 0.8, 6);
        /* pan de muerto, calaveritas, agua, retratos, veladoras y copal */
        [[-0.32, 0.12], [0.3, 0.1]].forEach(function (p) { bola(Kc, [p[0], 0.54, p[1]], 0.09, Pc.pan, 1, 0.5, 1, 9); for (var h2 = 0; h2 < 4; h2++) Kc.en(p[0], 0.575, p[1], h2 * 0.8, function () { this.caja(0.13, 0.018, 0.022, Pc.pan2); }); bola(Kc, [p[0], 0.595, p[1]], 0.022, Pc.pan2, 1, 1, 1, 5); });
        [[-0.1, 0.12], [0.06, 0.15], [0.18, 0.06]].forEach(function (p, i) { bola(Kc, [p[0], 0.535, p[1]], 0.035, Pc.azucar, 1, 0.95, 1, 7); bola(Kc, [p[0] - 0.012, 0.54, p[1] + 0.03], 0.009, [Pc.rosa, Pc.verdeB, Pc.morado][i], 1, 1, 0.5, 4); bola(Kc, [p[0] + 0.012, 0.54, p[1] + 0.03], 0.009, [Pc.rosa, Pc.verdeB, Pc.morado][i], 1, 1, 0.5, 4); });
        Kc.en(0.45, 0.56, 0.0, 0, function () { this.cilindro(0.035, 0.03, 0.12, 10, Pc.vidrio); });
        [[-0.25, -0.24], [0.0, -0.26], [0.25, -0.24]].forEach(function (p, i) {
          Kc.en(p[0], 1.21, p[1] - 0.04, 0, function () { this.guardar().girarX(-0.18).caja(0.16, 0.2, 0.012, Pc.madera2).soltar(); this.guardar().girarX(-0.18).mover(0, 0, 0.007).caja(0.12, 0.16, 0.003, i === 1 ? Pc.gris : Pc.papel).soltar(); });
        });
        [-0.45, -0.2, 0.2, 0.45].forEach(function (x, i) { var y = i % 3 === 0 ? 0.5 : 0.8, z = i % 3 === 0 ? 0.05 : -0.1; Kc.en(x, y + 0.05, z, 0, function () { this.cilindro(0.032, 0.032, 0.1, 9, Pc.cera); }); llama(L, x, y + 0.1, z, 0.03, false, -0.33); });
        [-0.3, 0.3].forEach(function (x) { Kc.en(x, 1.198, -0.24, 0, function () { this.cilindro(0.02, 0.02, 0.18, 8, Pc.cera); }); llama(L, x, 1.288, -0.24, 0.026, false, -0.33); });
        Kc.en(0.12, 0.05, 0.38, 0, function () { this.cilindro(0.07, 0.04, 0.1, 10, Pc.barro); });              /* sahumerio de copal */
        Kc.en(0.12, 0.105, 0.38, 0, function () { this.cilindro(0.06, 0.06, 0.01, 10, Pc.carbon || Pc.negro); });
        vapor(L, 0.12, 0.11, 0.38, 1);
        for (var pt = 0; pt < 14; pt++) bola(Kc, [-0.25 + (pt % 7) * 0.08, 0.004, 0.52 + Math.floor(pt / 7) * 0.1 + (pt % 2) * 0.02], 0.025, pt % 3 ? Pc.flor : Pc.flor2, 1, 0.22, 1, 5);   /* camino de pétalos */
        /* papel picado en la pared, de clavo a clavo (solo si la pared es lisa) */
        if (L.pared) [-0.7, 0.7].forEach(function (x) { Kc.en(x, 1.95, -0.335, 0, function () { this.guardar().girarX(Math.PI / 2).cilindro(0.005, 0.005, 0.03, 4, Pc.fierro).soltar(); }); });
        if (L.pared) Kc.en(0, 1.95, -0.33, 0, function () { this.caja(1.42, 0.004, 0.004, Pc.cafe); });
        if (L.pared) for (var q = 0; q < 7; q++) Kc.en(-0.6 + q * 0.2, 1.84, -0.327, 0, function () { this.caja(0.17, 0.21, 0.003, [Pc.flor, Pc.rosa, Pc.morado, Pc.verdeB, Pc.amarillo || Pc.maiz][q % 5]); });
      } else if (k === 'posadas') {
        mesitaLarga(Kc, 1.3, 0.5, 0.62);
        Kc.en(0, 0.632, -0.03, 0, function () { this.caja(1.26, 0.025, 0.46, Pc.heno); });
        /* el portal: cuatro postes y un techito de palma */
        [[-0.3, -0.22], [0.3, -0.22], [-0.3, 0.05], [0.3, 0.05]].forEach(function (p) { hueso(Kc, [p[0], 0.645, p[1]], [p[0], 0.98, p[1]], 0.012, 0.012, Pc.madera3, 5); });
        Kc.guardar().mover(0, 0.98, -0.085).dosAguas(0.72, 0.12, 0.4, Pc.palma, Pc.palma2).soltar();
        /* José, María, el pesebre, el buey y la mula (figuras de barro) */
        var figurita = function (x, z, c, alto) { Kc.en(x, 0.645 + alto * 0.45, z, 0, function () { this.cilindro(0.03, 0.05, alto * 0.9, 8, c); }); bola(Kc, [x, 0.645 + alto * 0.98, z], 0.028, Pc.piel, 1, 1.1, 1, 6); };
        figurita(-0.16, -0.06, Pc.falda, 0.2); figurita(0.16, -0.06, Pc.cafe, 0.23);
        Kc.en(0, 0.67, -0.04, 0, function () { this.caja(0.12, 0.05, 0.07, Pc.madera3); }); bola(Kc, [0, 0.705, -0.04], 0.03, Pc.blanco, 1.4, 0.6, 1, 6);
        bola(Kc, [-0.12, 0.7, -0.17], 0.05, Pc.burro, 1.6, 1, 1, 6); bola(Kc, [0.12, 0.7, -0.17], 0.05, Pc.cafe, 1.6, 1, 1, 6);
        /* pastores y borreguitos */
        [-0.5, -0.4, 0.42, 0.52].forEach(function (x, i) { if (i % 2) bola(Kc, [x, 0.672, 0.12], 0.035, Pc.blanco, 1.3, 0.9, 1, 6); else figurita(x, 0.1, Pc.manta2, 0.16); });
        [-0.55, 0.55].forEach(function (x) { Kc.en(x, 0.68, -0.15, 0, function () { this.cilindro(0.03, 0.03, 0.07, 8, Pc.cera); }); llama(L, x, 0.715, -0.15, 0.025, false, -0.33); });
        /* la piñata de estrella, colgada de su horca de madera (sobre el piso, junto a la mesa) */
        hueso(Kc, [0.72, 0, 0.0], [0.72, 1.85, 0.0], 0.025, 0.02, Pc.madera2, 6);
        Kc.en(0.72, 0.02, 0, 0, function () { this.caja(0.3, 0.04, 0.3, Pc.madera2); });
        hueso(Kc, [0.72, 1.83, 0.0], [0.72, 1.83, 0.42], 0.018, 0.018, Pc.madera2, 6);
        hueso(Kc, [0.72, 1.83, 0.4], [0.72, 1.55, 0.4], 0.004, 0.004, Pc.varas2, 4);
        bola(Kc, [0.72, 1.45, 0.4], 0.1, Pc.barro, 1, 1, 1, 9);
        [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].forEach(function (d, i) { hueso(Kc, [0.72 + d[0] * 0.08, 1.45 + d[1] * 0.08, 0.4 + d[2] * 0.08], [0.72 + d[0] * 0.24, 1.45 + d[1] * 0.24, 0.4 + d[2] * 0.24], 0.05, 0.004, [Pc.rojo, Pc.maiz, Pc.verdeB, Pc.rosa, Pc.morado, Pc.flor][i], 6); });
      } else if (k === 'patrias') {
        mesitaLarga(Kc, 1.1, 0.45, 0.74);
        Kc.en(0, 0.745, 0.0, 0, function () { this.caja(1.06, 0.004, 0.41, Pc.mantel); });
        [Pc.verdeB, Pc.blanco, Pc.rojo].forEach(function (c, i) { Kc.en(-0.37 + i * 0.37, 0.69, 0.225, 0, function () { this.caja(0.36, 0.1, 0.004, c); }); });
        Kc.en(0, 0.86, -0.05, 0, function () { this.cilindro(0.07, 0.055, 0.22, 10, Pc.barro); });
        for (var bd = 0; bd < 5; bd++) { var bx = (bd - 2) * 0.04, by = 1.25 + (bd % 2) * 0.05; hueso(Kc, [bx * 0.3, 0.96, -0.05], [bx, by, -0.05 + (bd % 3 - 1) * 0.03], 0.004, 0.004, Pc.madera3, 4); [Pc.verdeB, Pc.blanco, Pc.rojo].forEach(function (c, i) { Kc.en(bx + 0.025 + i * 0.03, by - 0.03, -0.05 + (bd % 3 - 1) * 0.03, 0, function () { this.caja(0.03, 0.05, 0.003, c); }); }); }
        [[-0.38, 0.0], [0.38, 0.0]].forEach(function (p) { bola(Kc, [p[0], 0.82, p[1]], 0.07, Pc.maiz, 0.6, 1.4, 0.6, 7); hueso(Kc, [p[0], 0.76, p[1]], [p[0] + 0.05, 0.9, p[1] + 0.03], 0.03, 0.01, Pc.verde, 5); });   /* elotes */
        if (L.pared) [-0.7, 0.7].forEach(function (x) { Kc.en(x, 1.9, -0.335, 0, function () { this.guardar().girarX(Math.PI / 2).cilindro(0.005, 0.005, 0.03, 4, Pc.fierro).soltar(); }); });
        if (L.pared) Kc.en(0, 1.9, -0.33, 0, function () { this.caja(1.42, 0.004, 0.004, Pc.cafe); });
        if (L.pared) for (var q2 = 0; q2 < 7; q2++) Kc.en(-0.6 + q2 * 0.2, 1.79, -0.327, 0, function () { this.caja(0.17, 0.21, 0.003, [Pc.verdeB, Pc.blanco, Pc.rojo][q2 % 3]); });
      }
      Kc.soltar();
    }
    function mesitaLarga(Kc, w, d, h) { Kc.en(0, 0, -0.06, 0, function () { mesita(this, w, d, h, pal().madera); }); }
    function cosasVitrola(Kc, L) {
      var Pc = pal();
      Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
      Kc.en(0.56, 0.12, 0.02, 0.2, function () {                                                                  /* cajón con discos */
        this.caja(0.34, 0.24, 0.3, Pc.madera3);
        for (var i = 0; i < 6; i++) this.en(-0.12 + i * 0.045, 0.2, 0, 0, function () { this.caja(0.008, 0.3, 0.27, i % 2 ? Pc.negro : Pc.papel); });
      });
      Kc.soltar();
    }
    function cosasCoser(Kc, L) {
      var Pc = pal();
      Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
      silla(Kc, -0.02, 0.44, Math.PI, Pc.madera3);
      Kc.en(0.62, 0.08, 0.12, 0, function () { this.cilindro(0.15, 0.12, 0.16, 12, Pc.varas); });              /* canasta de costura */
      bola(Kc, [0.6, 0.17, 0.1], 0.05, Pc.rojo, 1, 0.6, 1, 6); bola(Kc, [0.66, 0.17, 0.15], 0.04, Pc.blanco, 1, 0.6, 1, 6);
      Kc.soltar();
    }

    /* ---------- calendario de la casa ---------- */
    var MESES = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SEPTIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
    var DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
    var TEMPORADA_MES = [
      'En enero, con las heladas, el campo descansa: es tiempo de componer cercas, aperos y herramientas.',
      'Febrero es de secas y ventarrones; se preparan las tierras para la siembra.',
      'En marzo se barbecha la tierra y se espera que lleguen las primeras lluvias.',
      'En abril, con las primeras aguas, empieza la siembra del maíz de temporal.',
      'El 3 de mayo, día de la Santa Cruz, se adornan las cruces de las obras y de los cerros.',
      'En junio llegan las lluvias de verano y la milpa empieza a crecer.',
      'En julio se escarda la milpa y se juntan quelites y hongos de temporada.',
      'En agosto la milpa está alta: es tiempo de elotes.',
      'Septiembre es de fiestas patrias: papel picado tricolor y elotes en el comal.',
      'En octubre empieza la pizca del maíz y las familias preparan su ofrenda.',
      'En noviembre se termina la cosecha y el maíz se guarda en la troje.',
      'Diciembre es de posadas, piñatas y ponche de frutas con los vecinos.'
    ];
    function efemerideDe(d) {
      var L = (datosMuseo().efemerides || []), clave = ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
      for (var i = 0; i < L.length; i++) if (L[i] && String(L[i].fecha || '').trim() === clave && L[i].texto) return { texto: String(L[i].texto), anio: L[i].anio || '' };
      var k = (SalaViva.temporada && SalaViva.temporada()) || '';
      if (k === 'muertos') return { texto: 'Del 31 de octubre al 2 de noviembre las familias del valle reciben a sus difuntos con ofrenda, cempasúchil, velas, pan y copal.', tradicion: true };
      return { texto: TEMPORADA_MES[d.getMonth()], tradicion: true };
    }
    function pintarCalendario(c, cv) {
      var d = new Date(), x = cv.getContext('2d'), W = cv.width, H = cv.height, ef = efemerideDe(d);
      x.fillStyle = '#efe6d0'; x.fillRect(0, 0, W, H);
      /* la lámina: el valle con sus pirámides, magueyes y el cielo */
      var g = x.createLinearGradient(0, 0, 0, H * 0.42); g.addColorStop(0, '#8fb3c9'); g.addColorStop(1, '#f1d7a6');
      x.fillStyle = g; x.fillRect(12, 12, W - 24, H * 0.4);
      x.fillStyle = '#8c7a62';
      x.beginPath(); x.moveTo(30, H * 0.36); x.lineTo(92, H * 0.2); x.lineTo(150, H * 0.36); x.fill();
      x.fillStyle = '#9b876b'; x.beginPath(); x.moveTo(140, H * 0.37); x.lineTo(186, H * 0.25); x.lineTo(232, H * 0.37); x.fill();
      x.fillStyle = '#7d8c4e'; x.fillRect(12, H * 0.36, W - 24, H * 0.06);
      x.strokeStyle = '#5f8270'; x.lineWidth = 3;
      for (var m = 0; m < 5; m++) { var mx = 30 + m * 46, my = H * 0.41; for (var h = -3; h <= 3; h++) { x.beginPath(); x.moveTo(mx, my); x.lineTo(mx + h * 5, my - 18 + Math.abs(h) * 3); x.stroke(); } }
      x.strokeStyle = '#6b4a2a'; x.lineWidth = 3; x.strokeRect(12, 12, W - 24, H * 0.4);
      /* el mes, el número grande y el día */
      x.fillStyle = '#7b2418'; x.textAlign = 'center';
      x.font = '700 30px ' + (FUENTES.serif || 'serif'); x.fillText(MESES[d.getMonth()], W / 2, H * 0.5);
      x.fillStyle = '#2a1d14'; x.font = '700 120px ' + (FUENTES.serif || 'serif'); x.fillText(String(d.getDate()), W / 2, H * 0.73);
      x.fillStyle = '#5a3d27'; x.font = 'italic 26px ' + (FUENTES.serif || 'serif'); x.fillText(DIAS[d.getDay()], W / 2, H * 0.8);
      /* la efeméride o la tradición del mes */
      x.fillStyle = '#3a2a1e'; x.font = '18px ' + (FUENTES.sans || 'sans-serif');
      var pal2 = (ef.anio ? ef.anio + ': ' : '') + ef.texto, lineas = [], lin = '';
      pal2.split(/\s+/).forEach(function (w) { var p = lin ? lin + ' ' + w : w; if (x.measureText(p).width > W - 40) { lineas.push(lin); lin = w; } else lin = p; });
      if (lin) lineas.push(lin);
      lineas.slice(0, 4).forEach(function (l, i) { x.fillText(l, W / 2, H * 0.855 + i * 21); });
      c.texto = pal2; c.dia = d.getDate();
    }
    function armarCalendario(L, Kc) {
      var Pc = pal();
      if (Kc) {
        Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
        Kc.en(-0.15, 1.42, -0.3445, 0, function () { this.caja(0.31, 0.48, 0.006, Pc.cafe); });
        Kc.en(-0.15, 1.685, -0.335, 0, function () { this.guardar().girarX(Math.PI / 2).cilindro(0.005, 0.005, 0.035, 5, Pc.fierro).soltar(); });
        hueso(Kc, [-0.15, 1.685, -0.33], [-0.2, 1.645, -0.336], 0.002, 0.002, Pc.varas2, 3); hueso(Kc, [-0.15, 1.685, -0.33], [-0.1, 1.645, -0.336], 0.002, 0.002, Pc.varas2, 3);
        Kc.soltar();
      }
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 400;
      var c = { cv: cv }; pintarCalendario(c, cv);
      var tex = texturaCanvas(cv);
      var m = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(0.3 * K, 0.47 * K), new THREE.MeshLambertMaterial({ map: tex, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
      var p = aMundo(L, -0.15, 1.42, -0.338);
      m.position.set(p[0], p[1], p[2]); m.rotation.y = L.yaw; m.matrixAutoUpdate = false; m.updateMatrix();
      cot.raiz.add(m);
      c.malla = m; c.tex = tex; c.x = p[0]; c.z = p[2]; c.visto = false;
      cot.calendario = c;
    }

    /* ---------- llamas, brillos y vapor: 3 piezas para toda la sala ---------- */
    function armarLuces() {
      if (!LUCES.length) return;
      var P = [], B = [], F = [], N = [], T = [], gP = [], gU = [], gF = [], gN = [], gA = [];
      LUCES.forEach(function (l, i) {
        var fase = i * 2.39, cono = new THREE.ConeGeometry(l.t * 0.42, l.t * 1.6, 7, 1).toNonIndexed(), q = cono.attributes.position;
        for (var k = 0; k < q.count; k++) { P.push(l.p[0] + q.getX(k), l.p[1] + l.t * 0.8 + q.getY(k), l.p[2] + q.getZ(k)); B.push(l.p[0], l.p[1], l.p[2]); F.push(fase); N.push(l.noche); T.push(l.t); }
        cono.dispose();
        /* halo (dos planos cruzados) y, si hay muro detrás, su luz en la pared */
        function quad(cx, cy, cz, ax, az, w, h, alfa) {
          var esq = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
          esq.forEach(function (e) { gP.push(cx + ax * e[0] * w, cy + e[1] * h, cz + az * e[0] * w); gU.push(e[0], e[1]); gF.push(fase); gN.push(l.noche); gA.push(alfa); });
        }
        var hy = l.p[1] + l.t * 0.9;
        quad(l.p[0], hy, l.p[2], 1, 0, l.t * 2.6, l.t * 2.6, 0.55);
        quad(l.p[0], hy, l.p[2], 0, 1, l.t * 2.6, l.t * 2.6, 0.55);
        if (l.pared) {
          var c = Math.cos(l.yaw), s = Math.sin(l.yaw), nx = Math.sin(l.yaw), nz = Math.cos(l.yaw);
          quad(l.pared[0] + nx * 0.006 * K, l.pared[1], l.pared[2] + nz * 0.006 * K, c, -s, 0.55 * K, 0.5 * K, -1);
        }
      });
      cot.uLuz = { uT: { value: 0 }, uNoche: { value: 0.3 } };
      var gl = new THREE.BufferGeometry();
      gl.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); gl.setAttribute('aBase', new THREE.Float32BufferAttribute(B, 3));
      gl.setAttribute('aFase', new THREE.Float32BufferAttribute(F, 1)); gl.setAttribute('aNoche', new THREE.Float32BufferAttribute(N, 1)); gl.setAttribute('aTam', new THREE.Float32BufferAttribute(T, 1));
      gl.computeBoundingSphere();
      var ml = new THREE.ShaderMaterial({
        uniforms: cot.uLuz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute vec3 aBase; attribute float aFase; attribute float aNoche; attribute float aTam; uniform float uT; uniform float uNoche; varying float vH; varying float vA;\n' +
          'void main() { vec3 p = position; float h = p.y - aBase.y; vH = clamp(h / (aTam * 1.6), 0.0, 1.0);\n' +
          ' float f = 1.0 + 0.16 * sin(uT * 11.0 + aFase) + 0.08 * sin(uT * 23.0 + aFase * 1.7);\n' +
          ' p.y = aBase.y + h * f; p.x += sin(uT * 7.0 + aFase) * h * 0.14; p.z += cos(uT * 6.0 + aFase) * h * 0.1;\n' +
          ' vA = mix(1.0, step(0.45, uNoche), aNoche);\n' +
          ' gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }',
        fragmentShader: 'varying float vH; varying float vA; void main() { vec3 c = mix(vec3(1.0, 0.55, 0.12), vec3(1.0, 0.93, 0.62), smoothstep(0.0, 0.5, vH));\n' +
          ' c = mix(c, vec3(1.0, 0.45, 0.1), smoothstep(0.6, 1.0, vH)); float a = (1.0 - smoothstep(0.55, 1.0, vH)) * 0.95 * vA; if (a < 0.01) discard; gl_FragColor = vec4(c, a); }'
      });
      cot.llamas = sinRaycast(new THREE.Mesh(gl, ml)); cot.llamas.renderOrder = 4; cot.llamas.matrixAutoUpdate = false;
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(gP, 3)); gg.setAttribute('aUv', new THREE.Float32BufferAttribute(gU, 2));
      gg.setAttribute('aFase', new THREE.Float32BufferAttribute(gF, 1)); gg.setAttribute('aNoche', new THREE.Float32BufferAttribute(gN, 1)); gg.setAttribute('aAlfa', new THREE.Float32BufferAttribute(gA, 1));
      gg.computeBoundingSphere();
      var mg = new THREE.ShaderMaterial({
        uniforms: cot.uLuz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'attribute vec2 aUv; attribute float aFase; attribute float aNoche; attribute float aAlfa; uniform float uT; uniform float uNoche; varying vec2 vU; varying float vA;\n' +
          'void main() { vU = aUv; float f = 0.85 + 0.1 * sin(uT * 9.0 + aFase) + 0.05 * sin(uT * 21.0 + aFase * 2.3);\n' +
          ' float pared = step(aAlfa, 0.0); float noche = mix(1.0, step(0.45, uNoche), aNoche);\n' +
          ' vA = f * noche * mix(abs(aAlfa) * mix(0.25, 1.0, uNoche), 0.32 * smoothstep(0.3, 1.0, uNoche), pared);\n' +
          ' gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'varying vec2 vU; varying float vA; void main() { float d = length(vU); float a = pow(max(0.0, 1.0 - d), 2.2) * vA; if (a < 0.004) discard; gl_FragColor = vec4(1.0, 0.68, 0.32, a); }'
      });
      cot.brillos = sinRaycast(new THREE.Mesh(gg, mg)); cot.brillos.renderOrder = 3; cot.brillos.matrixAutoUpdate = false;
      cot.raiz.add(cot.llamas); cot.raiz.add(cot.brillos);
    }
    function armarVapor() {
      if (!VAPORES.length) return;
      var P = [], E = [], S = [], Tp = [];
      VAPORES.forEach(function (v, i) {
        for (var k = 0; k < 5; k++) {
          var sem = (i * 5 + k) * 0.2 + k * 0.137;
          [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]].forEach(function (e) { P.push(v.p[0], v.p[1], v.p[2]); E.push(e[0], e[1]); S.push(sem); Tp.push(v.tipo); });
        }
      });
      cot.uVapor = { uT: { value: 0 }, uK: { value: K } };
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aEsq', new THREE.Float32BufferAttribute(E, 2));
      g.setAttribute('aSem', new THREE.Float32BufferAttribute(S, 1)); g.setAttribute('aTipo', new THREE.Float32BufferAttribute(Tp, 1));
      g.computeBoundingSphere(); g.boundingSphere.radius += 1.2 * K;
      var m = new THREE.ShaderMaterial({
        uniforms: cot.uVapor, transparent: true, depthWrite: false,
        vertexShader: 'attribute vec2 aEsq; attribute float aSem; attribute float aTipo; uniform float uT; uniform float uK; varying vec2 vE; varying float vA; varying float vTipo;\n' +
          'void main() { float vel = mix(0.16, 0.1, aTipo); float vida = fract(uT * vel + aSem); vec3 c = position;\n' +
          ' float alto = mix(0.28, 0.75, aTipo) * uK; c.y += vida * alto; c.x += sin(vida * 5.0 + aSem * 9.0) * 0.03 * uK * (0.5 + aTipo); c.z += cos(vida * 4.0 + aSem * 7.0) * 0.02 * uK;\n' +
          ' float tam = mix(0.025, 0.07, aTipo) * uK * (0.6 + vida * 1.6);\n' +
          ' vec4 mv = modelViewMatrix * vec4(c, 1.0); mv.xy += aEsq * tam; vE = aEsq; vTipo = aTipo;\n' +
          ' vA = sin(vida * 3.14159) * mix(0.32, 0.24, aTipo); gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'varying vec2 vE; varying float vA; varying float vTipo; void main() { float a = pow(max(0.0, 1.0 - length(vE)), 1.6) * vA; if (a < 0.004) discard; gl_FragColor = vec4(mix(vec3(0.97, 0.96, 0.93), vec3(0.78, 0.76, 0.74), vTipo), a); }'
      });
      cot.vapor = sinRaycast(new THREE.Mesh(g, m)); cot.vapor.renderOrder = 4; cot.vapor.matrixAutoUpdate = false;
      cot.raiz.add(cot.vapor);
    }

    /* ---------- poner una figura en el mundo ---------- */
    function ponerFig(tipo, x, y, z, yaw, op) {
      var F = TIPOS_FIG[tipo](op), m = cerrarFig(F, tipo);
      m.position.set(x, y, z); m.rotation.y = yaw; m.scale.setScalar(K); m.updateMatrix();
      var sombra = null;
      if (!(op && op.sinSombra)) {
        var tam = { barre: [0.75, 0.7], lee: [0.6, 0.75], canicas: [0.5, 0.75], trompo: [0.45, 0.45], panadero: [0.65, 0.5], cantaro: [0.65, 0.55], arriero: [0.65, 0.5], burro: [0.75, 1.5], gallina: [0.3, 0.38], perro: [0.5, 0.95], perroAnda: [0.45, 0.9], vitrola: [0.7, 0.6], coser: [1.0, 0.6] }[tipo] || [0.6, 0.6];
        sombra = manchaSombra(tam[0] * K, tam[1] * K, x, y, z, yaw);
        cot.raiz.add(sombra);
      }
      cot.raiz.add(m);
      var f = { m: m, u: m.userData.u, tipo: tipo, sombra: sombra, x: x, z: z, y: y, yaw: yaw, mueve: tipo !== 'vitrola' && tipo !== 'coser', vista: true };
      /* dic. 2026: los que CAMINAN de un lugar a otro mueven las piernas según lo que avanzan, no según el reloj:
         si se detienen, las piernas se detienen; si van más rápido, dan pasos más rápidos. Así nunca caminan en
         el mismo lugar ni patinan (antes las figuras de afuera avanzaban su paso DOS veces por cuadro) */
      if (ANDAN[tipo]) f.anda = ANDAN[tipo] * K;
      /* dic. 2026: los que tienen cabeza con coyuntura voltean a verte cuando estás cerca; los que no caminan, respiran */
      var U = f.u;
      if (U && U.piv.value[2] && U.piv.value[2].w >= 0 && U.piv.value[2].y > 0.2) { f.cab = 0; f.cab0 = U.off.value[2].y; }
      if (!f.anda && U && U.piv.value[1] && U.piv.value[1].y > 0.3 && U.w.value === 1) {
        var a1 = U.amp.value[1];
        if (Math.abs(a1.x) + Math.abs(a1.y) + Math.abs(a1.z) < 1e-4) { a1.x = 0.011; U.fr.value[1].x = 1.05; }
      }
      cot.figuras.push(f);
      return f;
    }
    /* la cabeza hacia ti (como mucho ~60° a cada lado), suave; con «Animaciones: nada» no se mueve */
    var sobreT = 0;
    document.addEventListener('mm-trueno', function (ev) { if (!ev.detail || !ev.detail.lejos) sobreT = performance.now(); });
    /* ¡un trueno cerca!: un brinquito de quien esté cerca y a la vista */
    function sobresalto(f, p) {
      var t = performance.now() - sobreT;
      if (t > 520 || !p || f.anda || Math.hypot(f.x - p.x, f.z - p.z) > 14 * K) { if (f.brinco) { f.brinco = 0; f.m.position.y = f.y; f.m.updateMatrix(); } return false; }
      f.brinco = 0.04 * K * Math.sin(t / 520 * Math.PI); f.m.position.y = f.y + f.brinco; f.m.updateMatrix();
      return true;
    }
    function mirarte(f, p, s, A) {
      if (f.cab == null || !p) return false;
      var meta = 0, ahora = performance.now();
      if (A) {
        var dx = p.x - f.x, dz = p.z - f.z, d = Math.hypot(dx, dz);
        if (d < 5.2 * K) {
          var ang = Math.atan2(dx, dz) - f.yaw; ang = Math.atan2(Math.sin(ang), Math.cos(ang));
          /* dic. 2026: miran A RATOS (al llegar tú, unos 3 s; luego una mirada corta cada 10–25 s), nunca fijo, y no
             voltean si estás detrás de ellos */
          if (Math.abs(ang) < 1.6) {
            if (!f.vioT) { f.vioT = ahora; f.miraHasta = ahora + 2800; f.miraSig = ahora + 10000 + Math.random() * 12000; }
            else if (ahora > (f.miraSig || 0) && ahora > (f.miraHasta || 0)) { if (Math.random() < 0.6) f.miraHasta = ahora + 1400 + Math.random() * 1500; f.miraSig = ahora + 10000 + Math.random() * 15000; }
            if (ahora < (f.miraHasta || 0)) meta = Math.max(-1.0, Math.min(1.0, ang));
          }
        } else if (d > 9 * K) f.vioT = 0;                                   /* te fuiste lejos: al volver, otra vez te ve llegar */
      }
      if (Math.abs(meta - f.cab) < 0.003) return false;
      f.cab += (meta - f.cab) * Math.min(1, s * 3);
      f.u.off.value[2].y = f.cab0 + f.cab;
      return true;
    }
    /* metros por segundo a los que su animación de paso se ve natural (a esa velocidad, un segundo de reloj de paso) */
    var ANDAN = { panadero: 0.9, cantaro: 0.75, arriero: 0.8, burro: 0.8, paseaH: 0.75, paseaM: 0.72, ninoCorre: 1.1, ninaCorre: 1.1, perroAnda: 0.62 };
    function moverFig(f, x, z, yaw) {
      if (f.anda && f.m.visible) {
        var dd = Math.hypot(x - f.x, z - f.z);
        if (dd < 1.5 * K) f.u.t.value += dd / f.anda;           /* un salto grande (aparecer en su puerta) no cuenta como paso */
      }
      f.x = x; f.z = z; if (yaw != null) f.yaw = yaw;
      f.m.position.set(x, f.y, z); f.m.rotation.y = f.yaw; f.m.updateMatrix();
      if (f.sombra) { f.sombra.position.set(x, f.y + 0.008 * K, z); f.sombra.rotation.y = f.yaw; f.sombra.updateMatrix(); }
    }

    /* ---------- dónde: puertas, patio, afuera ---------- */
    /* el piso de verdad (el del modelo, bajo donde apareces): el "alturaSuelo" del caminante puede no
       coincidir con el piso del GLB; las figuras de adentro siempre se paran en el piso real */
    var pisoCache = null;
    function pisoReal() {
      if (pisoCache != null) return pisoCache;
      var p = pos(); if (!p) return PISO;
      var h = rayo(p.x, p.y, p.z, 0, -1, 0, 8 * K);
      if (h && h.point.y < p.y - 0.5 * K) pisoCache = h.point.y;
      return pisoCache != null ? pisoCache : PISO;
    }
    function pisoEn(x, z) { var y0 = pisoReal(), h = rayo(x, y0 + 1.5 * K, z, 0, -1, 0, 3 * K); return h ? h.point.y : null; }
    /* LUGARES FIJOS (data.js → en la sala: vida: { barre: { x, z, mirar }, ninos, vitrola, coser, mesa,
       perro, gato: [ {…}, {…} ], panadero: [[x, z], [x, z], …] }). Para salas con muchas obras, donde la
       búsqueda automática no encuentra rincones: cada quien va donde se dice, adentro del edificio.
       Cada punto se revisa: si cae encima de algo o muy pegado, se corre a la casilla libre más cercana;
       se pega al muro de atrás (como los rincones automáticos) y se para en el piso real del modelo. */
    function vidaFija() { var v = Museo.sala && Museo.sala.vida; return v && typeof v === 'object' ? v : null; }
    function lugarFijo(q) {
      if (!q || typeof q.x !== 'number' || typeof q.z !== 'number') return null;
      var R = rej(), x = q.x, z = q.z;
      if (R) {
        var i0 = R.idx(x, z);
        if (i0 < 0 || R.rej.lleno[i0] || R.rej.dm[i0] < 0.3 * K) {
          var mejor = null, md = Infinity, G = R.G;
          for (var dz = -2.5 * K; dz <= 2.5 * K; dz += G) for (var dx = -2.5 * K; dx <= 2.5 * K; dx += G) {
            var j = R.idx(x + dx, z + dz); if (j < 0 || R.rej.lleno[j] || R.rej.dm[j] < 0.4 * K) continue;
            var d = dx * dx + dz * dz; if (d < md) { md = d; mejor = [x + dx, z + dz]; }
          }
          if (!mejor) return null;
          x = mejor[0]; z = mejor[1];
        }
      }
      var yaw = (typeof q.mirar === 'number' ? q.mirar : 0) * Math.PI / 180, wx = -Math.sin(yaw), wz = -Math.cos(yaw);
      var y = pisoEn(x, z); if (y == null) y = pisoReal();
      if (q.pegar !== false) {                                             /* contra el muro de atrás */
        var hm = rayo(x, y + 0.9 * K, z, wx, 0, wz, 3 * K);
        if (hm && hm.distance > 0.35 * K) {
          var nx = hm.point.x - wx * 0.32 * K, nz = hm.point.z - wz * 0.32 * K, jn = R ? R.idx(nx, nz) : -1;
          if (!R || (jn >= 0 && !R.rej.lleno[jn])) { x = nx; z = nz; var y2 = pisoEn(x, z); if (y2 != null) y = y2; }   /* si ahí hay zoclo o algo, se queda donde estaba */
        }
      }
      var hp = rayo(x, y + 1.9 * K, z, wx, 0, wz, 1.2 * K);
      return { x: x, y: y, z: z, yaw: yaw, wx: wx, wz: wz, seccion: 0, fijo: true, huella: 'rincon',
        pared: hp ? { x: hp.point.x - wx * 0.025 * K, y: y + 1.9 * K, z: hp.point.z - wz * 0.025 * K, yaw: yaw } : null };
    }
    /* PLAN B: cuando ya no quedan rincones junto a los muros (una sala llena de vitrinas y cuadros),
       un espacio libre del piso: bajo techo, a la altura del piso real, alcanzable, sin tocar vitrinas
       ni muebles, sin estar delante de un cuadro, del plano o de una recepción, y lejos de lo ya puesto.
       Prefiere los lugares cerca de un muro (no a media pasada) y a media distancia de donde apareces. */
    function lugarDeRepuesto(radio) {
      var R = rej(), p = pos(); if (!R || !p) return null;
      var S = sala3d(), Z = null; try { Z = S && S.zonas ? S.zonas(K) : null; } catch (e) { Z = null; }
      var rj = R.rej, N = rj.N, cand = [], y0 = pisoReal(), alc = null;
      try { alc = S && S.alcanzables ? S.alcanzables(R, p) : null; } catch (e) { alc = null; }
      for (var k = 0; k < N; k += 2) {
        if (rj.lleno[k] || rj.dm[k] < radio || (alc && !alc[k])) continue;
        var x = R.cx(k), z = R.cz(k), d = Math.hypot(x - p.x, z - p.z);
        if (d < 3 * K) continue;
        cand.push([Math.abs(rj.dm[k] - radio - 0.4 * K) * 2 + Math.abs(d - 9 * K) * 0.15 + Math.random() * 0.6 * K, x, z]);
      }
      cand.sort(function (a, b) { return a[0] - b[0]; });
      for (var i = 0, pruebas = 0; i < cand.length && pruebas < 160; i++) {
        var cx = cand[i][1], cz = cand[i][2];
        if (mapa && abierto(cx, cz)) continue;
        if (!dentroYLibre(cx, cz, 0.6 * K) || !libreDeOcupados(cx, cz, radio + 0.4 * K) || !lejosDeObras(cx, cz, 2.2 * K)) continue;
        if (Z && S.libreDe && !S.libreDe(Z, cx, cz, K, false)) continue;
        pruebas++;
        if (!adentro(cx, cz)) continue;
        var y = pisoEn(cx, cz); if (y == null || Math.abs(y - y0) > 0.35 * K) continue;
        if (!lugarSuelto(cx, y, cz, Math.min(radio, 0.8 * K))) continue;
        var yaw = Math.atan2(p.x - cx, p.z - cz);
        return { x: cx, y: y, z: cz, yaw: yaw, wx: -Math.sin(yaw), wz: -Math.cos(yaw), seccion: 0, repuesto: true, pared: null };
      }
      return null;
    }
    function lejosDeObras(x, z, d) {
      return !(Museo.obras || []).some(function (el) { if (!el || !el.object3D) return false; el.object3D.getWorldPosition(V1); return Math.hypot(V1.x - x, V1.z - z) < d; });
    }
    function lugarSuelto(x, y, z, r) {
      var S = SalaViva._calendario && SalaViva._calendario._sala3d;
      try { return !S || !S.puntoLibre || S.puntoLibre(x, y, z, r, K); } catch (e) { return true; }
    }
    /* dentro del edificio (bajo techo) y sin tocar las recepciones de las cartas */
    function zonasRecepcion() { try { return (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.zonas) ? S3D.Cartas.zonas() : []; } catch (e) { return []; } }
    /* ¿de verdad está DENTRO del edificio? techo encima (no muy alto) y muros alrededor: de 8 direcciones,
       al menos 6 chocan con un muro cerca. Afuera, bajo un alero o junto a la fachada, casi todas se van lejos. */
    function adentro(x, z) {
      var y = pisoReal() + 1.2 * K;
      if (mapa && abierto(x, z)) return false;
      var t = rayo(x, y, z, 0, 1, 0, 6 * K); if (!t) return false;
      var muros = 0;
      for (var a = 0; a < 8; a++) { if (rayo(x, y, z, Math.cos(a * 0.785), 0, Math.sin(a * 0.785), 22 * K)) muros++; if (muros >= 6) return true; if (a - muros > 2) return false; }
      return muros >= 6;
    }
    function dentroYLibre(x, z, margen) {
      if (mapa && abierto(x, z)) return false;
      return !zonasRecepcion().some(function (q) { return Math.hypot(q.x - x, q.z - z) < q.r + (margen || 0); });
    }
    /* la vitrola: en el mismo cuarto que la recepción de inicio, en un rincón libre */
    function lugarVitrola() {
      try {
        var S = SalaViva._calendario && SalaViva._calendario._sala3d, F = (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.frente) ? S3D.Cartas.frente('introduccion') : null;
        if (!S || !S.lugarCerca || !F) return null;
        return S.lugarCerca(K, F, 12 * K, cot.ocupados.map(function (o) { return { x: o.x, z: o.z, r: (o.r || 0) + 0.8 * K }; }));
      } catch (e) { if (DEPURAR) console.warn('[Vida] vitrola', e); return null; }
    }
    function libreDeOcupados(x, z, d) { return !cot.ocupados.some(function (o) { return Math.hypot(o.x - x, o.z - z) < d + (o.r || 0); }); }
    var cajasJardin = null;
    function enJardin(x, z, margen) {
      if (!cajasJardin) {
        cajasJardin = [];
        escena.object3D.traverse(function (o) { if (o.isMesh && /^jardin-/.test(o.name || '')) { var b = new THREE.Box3().setFromObject(o); if (!b.isEmpty()) cajasJardin.push(b); } });
      }
      var m = margen || 0;
      return cajasJardin.some(function (b) { return x > b.min.x - m && x < b.max.x + m && z > b.min.z - m && z < b.max.z + m; });
    }
    function cajaEdificio() { return mapa && mapa.caja; }
    function afueraValido(x, z, r) {
      if (CONFIG.sueloExterior === false || !mapa) return false;
      var b = cajaEdificio(); if (!b) return false;
      if (x < b.min.x - 8 || x > b.max.x + 8 || z < b.min.z - 8 || z > b.max.z + 8) return false;   /* antes de las plantas y bardas de afuera */
      if (!abierto(x, z) || enJardin(x, z, (r || 0.6 * K) + 0.3 * K)) return false;
      if (rayo(x, PISO + 3 * K, z, 0, -1, 0, 6 * K) && Math.abs(rayo(x, PISO + 3 * K, z, 0, -1, 0, 6 * K).point.y - PISO) > 0.3 * K) return false;   /* algo encima del suelo */
      for (var a = 0; a < 8; a++) { var dx = Math.cos(a * 0.785), dz = Math.sin(a * 0.785); if (rayo(x, PISO + 0.5 * K, z, dx, 0, dz, r || 0.6 * K)) return false; if (rayo(x, PISO + 1.3 * K, z, dx, 0, dz, r || 0.6 * K)) return false; }
      return true;
    }
    function caminoAfuera(a, b) { var dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); return L < 0.01 || (!rayo(a[0], PISO + 0.6 * K, a[1], dx, 0, dz, L) && !rayo(a[0], PISO + 1.4 * K, a[1], dx, 0, dz, L)); }

    /* dic. 2026: ¿CHOCARÍA AQUÍ UNA PERSONA? Con el mismo sistema de colisiones que detiene al visitante (muros, vitrinas,
       maquetas, retablos… todo lo "colisionable"), cortando los triángulos cercanos a la altura de rodilla, cintura y
       hombro. Así el panadero camina solo por donde hay espacio y nunca atraviesa nada. */
    var sisCol = null;
    function colisiones() {
      if (sisCol && sisCol.tri && sisCol.nTri) return sisCol;
      var e = document.querySelector('a-scene'); sisCol = e && e.systems && e.systems.colisiones || null;
      return sisCol && sisCol.tri && sisCol.nTri ? sisCol : null;
    }
    /* lo ya revisado se guarda: recalcular el camino no vuelve a revisar toda la sala (solo la zona donde se topó) */
    var memoChoque = new Int8Array(0);
    function olvidarChoques(x, z, radio) {
      var R = rej(); if (!R || memoChoque.length !== R.rej.N) return;
      for (var i = 0; i < memoChoque.length; i++) if (Math.hypot(R.cx(i) - x, R.cz(i) - z) < radio) memoChoque[i] = 0;
    }
    function chocaEn(x, z, y0, r) {
      var S = colisiones(); if (!S) return false;
      var n = S.recolectar(x, z, r + 0.2 * K), T = S.tri, C = S.cand, r2 = r * r, alturas = [0.4 * K, 0.95 * K, 1.5 * K];
      for (var i = 0; i < n; i++) {
        var o = C[i] * 9;
        for (var hq = 0; hq < 3; hq++) {
          var y = y0 + alturas[hq], px = [], pz = [];
          for (var e2 = 0; e2 < 3; e2++) {
            var a = o + e2 * 3, b = o + ((e2 + 1) % 3) * 3, ya = T[a + 1] - y, yb = T[b + 1] - y;
            if ((ya < 0) === (yb < 0) || ya === yb) continue;
            var f = ya / (ya - yb); px.push(T[a] + (T[b] - T[a]) * f); pz.push(T[a + 2] + (T[b + 2] - T[a + 2]) * f);
          }
          if (px.length < 2) continue;
          var sx = px[1] - px[0], sz = pz[1] - pz[0], L2 = sx * sx + sz * sz, t = L2 > 1e-9 ? ((x - px[0]) * sx + (z - pz[0]) * sz) / L2 : 0;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          var qx = px[0] + sx * t - x, qz = pz[0] + sz * t - z;
          if (qx * qx + qz * qz < r2) return true;
        }
      }
      return false;
    }
    /* ---------- el panadero: de puerta a puerta por el centro de los pasillos ---------- */
    /* dic. 2026: el camino de puerta a puerta se calcula UNA vez y se guarda (lo usan el panadero y el grupo de escuela).
       Antes el grupo de escuela lo recalculaba cada vez que salía: ~1 s de tirón («intervalo @entorno-vivo.js») */
    var rutaPanCache = null;
    function rutaPanadero(rehacer) {
      var R0 = rej(), firma = R0 ? R0.rej.N + ':' + (colisiones() ? 1 : 0) : '';
      if (!rehacer && rutaPanCache && rutaPanCache.firma === firma) return rutaPanCache.r;      /* también si salió vacío: no se recalcula a cada rato */
      var r = rutaPanaderoCalc();
      rutaPanCache = { firma: firma, r: r };
      return r;
    }
    function rutaPanaderoCalc() {
      var VFr = vidaFija();
      if (VFr && Array.isArray(VFr.panadero) && VFr.panadero.length >= 2) {   /* el camino que dice la sala */
        var pts = VFr.panadero.filter(function (q) { return Array.isArray(q) && isFinite(q[0]) && isFinite(q[1]); }).map(function (q) { return [+q[0], +q[1]]; });
        if (pts.length >= 2) {
          var lg = 0; for (var q2 = 1; q2 < pts.length; q2++) lg += Math.hypot(pts[q2][0] - pts[q2 - 1][0], pts[q2][1] - pts[q2 - 1][1]);
          return { pts: pts, largo: lg, ida: true, puertaA: { x: pts[0][0], z: pts[0][1] }, puertaB: { x: pts[pts.length - 1][0], z: pts[pts.length - 1][1] }, fija: true };
        }
      }
      var R = rej(); if (!R) return null;
      var rj = R.rej, W = rj.W, H = rj.H, N = rj.N, G = R.G, P = puertas();
      if (!P.length) return null;
      /* cerca de una obra cuesta más (para no pasar pegado a quien la ve): se marca de una vez alrededor de cada obra */
      var cercaObra = new Uint8Array(N), rad = Math.ceil(2.0 * K / G);
      (Museo.obras || []).forEach(function (el) {
        if (!el || !el.object3D) return; el.object3D.getWorldPosition(V1);
        var c0 = R.idx(V1.x, V1.z); if (c0 < 0) return; var x0 = c0 % W, z0 = (c0 / W) | 0;
        for (var dz = -rad; dz <= rad; dz++) for (var dx = -rad; dx <= rad; dx++) { var xx = x0 + dx, zz = z0 + dz; if (xx >= 0 && zz >= 0 && xx < W && zz < H && dx * dx + dz * dz <= rad * rad) cercaObra[zz * W + xx] = 1; }
      });
      var costo = new Float32Array(N), hayCol = !!colisiones();
      for (var i = 0; i < N; i++) {
        if (rj.lleno[i] || rj.dm[i] < 0.75 * K) { costo[i] = -1; continue; }
        var x = R.cx(i), z = R.cz(i), c = 1 + Math.max(0, 1.6 * K - rj.dm[i]) / K * 2;
        if (!libreDeOcupados(x, z, 1.1 * K) || (mapa && abierto(x, z))) { costo[i] = -1; continue; }   /* por dentro del edificio */
        if (hayCol) {                                                                                  /* sin colisiones listas no se guarda nada (se revisa después) */
          if (memoChoque.length !== N) { memoChoque = new Int8Array(N); MOV.alto = new Float32Array(N); }   /* 0 = sin revisar, 1 = libre, 2 = choca */
          if (!memoChoque[i]) { memoChoque[i] = 0; pasoLibre(i, R, 0.01); }                         /* (guarda también la altura del piso) */
          if (memoChoque[i] === 2) { costo[i] = -1; continue; }
        }                                         /* vitrinas, maquetas, muros */
        if (cercaObra[i]) c += 5;
        costo[i] = c;
      }
      function adentro(p) {
        for (var s = 0.8 * K; s <= 3 * K; s += G) { var ii = R.idx(p.x - p.ox * s, p.z - p.oz * s); if (ii >= 0 && costo[ii] > 0) return ii; }
        return -1;
      }
      var ext = P.map(function (p) { return { p: p, i: adentro(p) }; }).filter(function (e) { return e.i >= 0; });
      if (!ext.length) return null;
      function dijkstra(ini) {
        var dist = new Float32Array(N).fill(Infinity), prev = new Int32Array(N).fill(-1), heap = [[0, ini]]; dist[ini] = 0;
        while (heap.length) {
          var top = heap[0], last = heap.pop();
          if (heap.length) { heap[0] = last; var k = 0; for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; var t = heap[k]; heap[k] = heap[m]; heap[m] = t; k = m; } }
          var d = top[0], u = top[1]; if (d > dist[u]) continue;
          var ux = u % W, uz = (u / W) | 0;
          for (var q = 0; q < 8; q++) {
            var nx = ux + [1, -1, 0, 0, 1, 1, -1, -1][q], nz = uz + [0, 0, 1, -1, 1, -1, 1, -1][q];
            if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
            var v = nz * W + nx; if (costo[v] < 0) continue;
            if (q >= 4 && (costo[uz * W + nx] < 0 || costo[nz * W + ux] < 0)) continue;
            var nd = d + costo[v] * (q >= 4 ? 1.414 : 1);
            if (nd < dist[v]) { dist[v] = nd; prev[v] = u; heap.push([nd, v]); var k2 = heap.length - 1; while (k2 > 0) { var pa = (k2 - 1) >> 1; if (heap[pa][0] <= heap[k2][0]) break; var t2 = heap[pa]; heap[pa] = heap[k2]; heap[k2] = t2; k2 = pa; } }
          }
        }
        return { dist: dist, prev: prev };
      }
      var A = ext[0], D = dijkstra(A.i), B = null, mejor = 0;
      ext.forEach(function (e) { if (e !== A && isFinite(D.dist[e.i]) && D.dist[e.i] > mejor) { mejor = D.dist[e.i]; B = e; } });
      var fin = B ? B.i : -1;
      if (!B) { for (var j = 0; j < N; j++) if (isFinite(D.dist[j]) && D.dist[j] > mejor && rj.dm[j] > 1.2 * K) { mejor = D.dist[j]; fin = j; } }
      if (fin < 0 || mejor < 12) return null;
      var celdas = []; for (var c2 = fin; c2 >= 0; c2 = D.prev[c2]) celdas.push(c2);
      celdas.reverse();
      /* se jala la cuerda: tramos rectos mientras no se acerque a nada */
      function claro(a, b) {
        var ax = R.cx(a), az = R.cz(a), bx = R.cx(b), bz = R.cz(b), L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / (G * 0.5));
        for (var s = 1; s < n; s++) { var px2 = ax + (bx - ax) * s / n, pz2 = az + (bz - az) * s / n, ii = R.idx(px2, pz2); if (ii < 0 || costo[ii] < 0 || costo[ii] > 4) return false; if (s % 2 === 0 && chocaEn(px2, pz2, PISO, 0.45 * K)) return false; }
        return true;
      }
      var pts = [celdas[0]], k3 = 0;
      while (k3 < celdas.length - 1) { var mj = k3 + 1; for (var t3 = Math.min(celdas.length - 1, k3 + 60); t3 > k3 + 1; t3--) if (claro(celdas[k3], celdas[t3])) { mj = t3; break; } pts.push(celdas[mj]); k3 = mj; }
      var ruta = pts.map(function (ci) { return [R.cx(ci), R.cz(ci)]; });
      /* aparece y desaparece en el umbral de la puerta, del lado de adentro: nunca camina por fuera */
      ruta.unshift([A.p.x - A.p.ox * 0.25 * K, A.p.z - A.p.oz * 0.25 * K]);
      if (B) ruta.push([B.p.x - B.p.ox * 0.25 * K, B.p.z - B.p.oz * 0.25 * K]);
      var largo = 0; for (var r2 = 1; r2 < ruta.length; r2++) largo += Math.hypot(ruta[r2][0] - ruta[r2 - 1][0], ruta[r2][1] - ruta[r2 - 1][1]);
      return { pts: ruta, largo: largo, ida: !!B, puertaA: A.p, puertaB: B ? B.p : A.p };
    }
    function puntoRuta(r, s) {
      var acc = 0;
      for (var i = 1; i < r.pts.length; i++) {
        var a = r.pts[i - 1], b = r.pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (acc + L >= s || i === r.pts.length - 1) { var u = L > 0 ? Math.min(1, (s - acc) / L) : 0; return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, yaw: Math.atan2(b[0] - a[0], b[1] - a[1]) }; }
        acc += L;
      }
      var e = r.pts[r.pts.length - 1]; return { x: e[0], z: e[1], yaw: 0 };
    }

    /* ---------- armar todo (una sola vez, en ratos libres) ---------- */
    function armarCotidiano(principales, usados, extra, fin) {
      if (cot.hecho) { if (fin) fin(null); return; } cot.hecho = true;
      cot.raiz = new THREE.Group(); cot.raiz.name = 'vida-cotidiana'; raiz.add(cot.raiz);
      LUCES = []; VAPORES = [];
      (usados || []).forEach(function (q) { cot.ocupados.push({ x: q.x, z: q.z, r: 1.2 * K }); });
      zonasRecepcion().forEach(function (q) { cot.ocupados.push({ x: q.x, z: q.z, r: q.r }); });
      extra = (extra || []).filter(function (q) { return dentroYLibre(q.x, q.z, 0.9 * K); });
      principales = (principales || []).filter(function (q) { return dentroYLibre(q.x, q.z, 0.9 * K); });
      var libres = principales.filter(function (q) { return !cot.ocupados.some(function (o) { return Math.hypot(o.x - q.x, o.z - q.z) < 2.5 * K; }); });
      /* el gato se queda con un rincón de los de antes; lo demás es para la vida cotidiana */
      var pool = extra.sort(function (a, b) { return (a.seccion || 0) - (b.seccion || 0); }).concat(libres.slice(1));
      var Kc = new S3D.Maqueta._Constructor(), fiesta = (SalaViva.temporada && SalaViva.temporada()) || '';
      var orden = [];
      if (on('ofrendaTemporada') && /^(muertos|posadas|patrias)$/.test(fiesta)) orden.push('ofrenda');
      if (on('genteEpoca')) orden.push('barre');
      if (on('cosasDejadas') || on('calendarioPared')) orden.push('mesa');
      /* la vitrola y la máquina de coser ya no se ponen (se quitaron de la sala) */
      if (on('genteEpoca')) orden.push('ninos');
      /* una sala puede quitar piezas de la vida cotidiana: data.js → sala.sinVida: ["mesa", "barre", "ninos", "ofrenda"] */
      var sinVida = (Museo.sala && Museo.sala.sinVida) || [];
      orden = orden.filter(function (t) { return sinVida.indexOf(t) < 0; });
      var usadosPool = [], faltaron = [];
      function unLugar(tipo) {
        var VFc = vidaFija(), L = VFc && VFc[tipo] ? lugarFijo(VFc[tipo]) : null;   /* el lugar que dice la sala */
        if (!L && tipo === 'vitrola') L = lugarVitrola();                  /* la vitrola, junto a la recepción de inicio */
        if (!L) for (var i = 0; i < pool.length; i++) if (usadosPool.indexOf(i) < 0 && libreDeOcupados(pool[i].x, pool[i].z, 0.9 * K)) { L = pool[i]; usadosPool.push(i); break; }
        if (!L && /^(barre|ninos|vitrola|coser)$/.test(tipo)) L = lugarDeRepuesto(tipo === 'ninos' ? 1.1 * K : 0.9 * K);   /* plan B */
        if (!L) { faltaron.push(tipo); return; }
        cot.lugares.push({ L: L, tipo: tipo });
        cot.ocupados.push({ x: L.x, z: L.z, r: 1.1 * K });
        if (tipo === 'ofrenda') cosasOfrenda(Kc, L, fiesta);
        else if (tipo === 'barre') { var p = aMundo(L, 0.25, 0, 0.0); ponerFig('barre', p[0], L.y, p[2], L.yaw - Math.PI / 2); }
        else if (tipo === 'mesa') { if (on('cosasDejadas')) cosasMesa(Kc, L); else Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K).en(-0.15, 0, -0.08, 0, function () { mesita(this, 0.7, 0.44, 0.76, pal().madera); }).soltar(); if (on('calendarioPared') && L.pared) armarCalendario(L, Kc); }
        else if (tipo === 'vitrola') { var pv = aMundo(L, 0, 0, -0.1); var fv = ponerFig('vitrola', pv[0], L.y, pv[2], L.yaw); cosasVitrola(Kc, L); cot.objetos.push({ f: fv, tipo: 'vitrola', x: pv[0], z: pv[2], sonando: false }); }
        else if (tipo === 'ninos') {
          var pn = aMundo(L, -0.3, 0, -0.05), pt = aMundo(L, 0.4, 0, -0.05);
          ponerFig('canicas', pn[0], L.y, pn[2], L.yaw + 0.35);
          ponerFig('trompo', pt[0], L.y, pt[2], L.yaw - 0.35);
        }
        else if (tipo === 'coser') { var pc = aMundo(L, 0, 0, -0.1); var fc = ponerFig('coser', pc[0], L.y, pc[2], L.yaw); cosasCoser(Kc, L); cot.objetos.push({ f: fc, tipo: 'coser', x: pc[0], z: pc[2], sonando: false }); }
      }
      /* un rincón por rato libre (y nunca mientras caminas): así armar la sala no da tirones */
      var cola = orden.slice(), version = cot.version;
      (function siguienteLugar() {
        if (cot.version !== version) return;                           /* se deshizo mientras tanto (se reacomodó) */
        if (!cola.length) { try { cerrar(); } catch (e) { console.warn('[Sala 3D] Vida cotidiana:', e); if (fin) fin(null); } return; }
        enCalma(function () {
          if (cot.version !== version) return;
          try { unLugar(cola.shift()); } catch (e) { if (DEPURAR) console.warn('[Vida] lugar', e); }
          actividad(200);
          setTimeout(siguienteLugar, enCarga() ? 0 : 60);
        });
      })();
      function cerrar() {
      var paraGato = libres.filter(function (q) { return !cot.lugares.some(function (l) { return l.L === q; }); });
      paraGato.forEach(function (q) { cot.ocupados.push({ x: q.x, z: q.z, r: 0.9 * K }); });
      /* el señor que lee: en la primera banca, en una orilla (la otra queda para ti) */
      if (on('genteEpoca') && bancas.length) {
        var b = bancas[0], pl = aMundo(b, 0.48, 0, 0.0);
        ponerFig('lee', pl[0], b.y, pl[2], b.yaw);
        b.ocupada = true;
      }
      /* lo fijo: una sola pieza */
      if (Kc.pos.length) {
        try { if (S3D.Maqueta._desempalmar) S3D.Maqueta._desempalmar(Kc.pos, 0.002 * K); } catch (e) {}
        var mf = malla(Kc); mf.matrixAutoUpdate = false; mf.name = 'cotidiano-cosas'; cot.raiz.add(mf); cot.fijo = mf;
      }
      if (on('velasNoche')) armarLuces();
      armarVapor();
      /* lo demás se arma en ratos libres separados (uno por tanda), para que la entrada nunca dé un tirón,
         ni en el equipo más modesto: primero los animales, luego el panadero y al final la gente de afuera */
      var tandas = [];
      if (on('animalesSala')) {
        tandas.push(function () { try { armarPerro(); } catch (e) { if (DEPURAR) console.warn('[Vida] perro', e); } });
        tandas.push(function () { try { armarGallinas(); } catch (e) { if (DEPURAR) console.warn('[Vida] gallinas', e); } try { armarBurro(); } catch (e) { if (DEPURAR) console.warn('[Vida] burro', e); } });
      }
      /* el panadero y la gente de afuera (no en calidad baja) */
      tandas.push(function () { if (on('genteEpoca') && Gama.alMenos('media')) { try { armarPanadero(); } catch (e) { if (DEPURAR) console.warn('[Vida] panadero', e); } } });
      tandas.push(function () { if (on('gentePasa') && Gama.alMenos('media')) { try { armarAfuera(); } catch (e) { if (DEPURAR) console.warn('[Vida] afuera', e); } } });
      /* con la pantalla de carga puesta: perro, gallinas, burro, panadero y gente de afuera se arman
         ya mismo, antes de avisar que la sala está lista (así aparecen junto con el edificio) */
      if (enCarga()) {
        while (tandas.length) { try { tandas.shift()(); } catch (e) { if (DEPURAR) console.warn('[Vida] tanda', e); } }
      }
      (function siguiente() {
        var t = tandas.shift();
        if (!t) {
          console.info('[Sala 3D] Vida cotidiana: ' + (cot.lugares.map(function (l) { return l.tipo + (l.L.repuesto ? ' (plan B)' : ''); }).join(', ') || 'ningún lugar') + ' · ' + cot.figuras.length + ' figuras' + (cot.perro ? ' · perro' : '') + (cot.vendedor ? ' · panadero' : '') + (faltaron.length ? ' · sin lugar: ' + faltaron.join(', ') : '') + ' · piso ' + pisoReal().toFixed(2));
          setTimeout(function () { luego(function () { try { precompilar(); } catch (e) {} }); }, 400);
          return;
        }
        setTimeout(function () { enCalma(function () { if (cot.version !== version) return; t(); actividad(300); siguiente(); }); }, enCarga() ? 0 : 350);
      })();
      actividad(400);
      if (fin) fin(paraGato);
      }
    }
    function armarPerro() {
      var VFp = vidaFija();
      if (VFp && VFp.perro) {
        var qf = lugarFijo(VFp.perro);
        if (qf) { cot.perro = ponerFig('perro', qf.x, qf.y, qf.z, qf.yaw); cot.perro.alzar = 0; cot.ocupados.push({ x: qf.x, z: qf.z, r: 0.7 * K }); return; }
      }
      var P = puertas();
      var cand = [];
      P.forEach(function (p) {
        var px = -p.oz, pz = p.ox, lado = Math.max(0.9 * K, p.ancho / 2 + 0.55 * K);
        [1, -1].forEach(function (s) {
          [[-1.0, 'dentro'], [1.4, 'fuera']].forEach(function (q) {
            var x = p.x + p.ox * q[0] * K + px * s * lado, z = p.z + p.oz * q[0] * K + pz * s * lado;
            if (q[1] === 'dentro') cand.push({ x: x, z: z, yaw: Math.atan2(px * s, pz * s), dentro: true });   /* solo adentro del edificio */
          });
        });
      });
      for (var i = 0; i < cand.length; i++) {
        var c = cand[i], ok;
        if (!lejosDeObras(c.x, c.z, 2.6 * K) || !libreDeOcupados(c.x, c.z, 1.2 * K) || !dentroYLibre(c.x, c.z, 0.6 * K) || !adentro(c.x, c.z)) continue;
        if (c.dentro) { ok = [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]].every(function (d) { return libreEn(c.x + d[0] * K, c.z + d[1] * K); }) && lugarSuelto(c.x, pisoReal(), c.z, 0.5 * K); }
        else ok = afueraValido(c.x, c.z, 0.55 * K);
        if (!ok) continue;
        var y = c.dentro ? pisoEn(c.x, c.z) : PISO; if (y == null) continue;
        cot.perro = ponerFig('perro', c.x, y, c.z, c.yaw);
        cot.perro.alzar = 0;
        cot.ocupados.push({ x: c.x, z: c.z, r: 0.7 * K });
        return;
      }
      var q = lugarDeRepuesto(0.8 * K);                                      /* sin puerta libre: en un espacio libre de adentro */
      if (q) { cot.perro = ponerFig('perro', q.x, q.y, q.z, q.yaw + Math.PI / 2); cot.perro.alzar = 0; cot.ocupados.push({ x: q.x, z: q.z, r: 0.7 * K }); }
    }
    function armarGallinas() {
      var R = rej(), casa = null;
      if (R && mapa) {
        var rj = R.rej, lista = [];
        for (var i = 0; i < rj.N; i += 2) {
          if (rj.lleno[i] || rj.dm[i] < 1.4 * K) continue;
          var x = R.cx(i), z = R.cz(i);
          if (!abierto(x, z) || enJardin(x, z, 1.0 * K) || !lejosDeObras(x, z, 3.6 * K) || !libreDeOcupados(x, z, 2.2 * K)) continue;
          lista.push({ x: x, z: z, dm: rj.dm[i] });
        }
        /* el más holgado que además esté lejos de vitrinas (se revisan solo los primeros) */
        lista.sort(function (a, b) { return b.dm - a.dm; });
        for (var q = 0; q < lista.length && q < 12 && !casa; q++) {
          var c = lista[q], rr = Math.min(1.4 * K, c.dm - 0.5 * K);
          if (lugarSuelto(c.x, PISO, c.z, rr)) casa = { x: c.x, z: c.z, dentro: true, r: rr };
        }
      }
      if (!casa) {
        var P = puertas();
        for (var k = 0; k < P.length && !casa; k++) { var p = P[k], x2 = p.x + p.ox * 3.2 * K, z2 = p.z + p.oz * 3.2 * K; if (afueraValido(x2, z2, 1.6 * K) && libreDeOcupados(x2, z2, 2 * K)) casa = { x: x2, z: z2, dentro: false, r: 1.0 * K }; }
      }
      if (!casa) return;
      var y = casa.dentro ? pisoEn(casa.x, casa.z) : PISO; if (y == null) return;
      for (var g = 0; g < 3; g++) {
        var a = g * 2.1 + 0.4, x3 = casa.x + Math.cos(a) * casa.r * 0.5, z3 = casa.z + Math.sin(a) * casa.r * 0.5;
        var f = ponerFig('gallina', x3, y, z3, Math.random() * 6.28, { cafe: g === 1 });
        f.casa = casa; f.meta = null; f.espera = performance.now() + 2000 + Math.random() * 6000;
        cot.gallinas.push(f);
      }
      cot.ocupados.push({ x: casa.x, z: casa.z, r: casa.r + 0.4 * K });
    }
    function armarBurro() {
      var P = puertas(); if (!P.length || CONFIG.sueloExterior === false) return;
      for (var k = P.length - 1; k >= 0; k--) {
        var p = P[k], px = -p.oz, pz = p.ox;
        for (var s = 1; s >= -1; s -= 2) {
          var x = p.x + p.ox * 2.8 * K + px * s * 1.6 * K, z = p.z + p.oz * 2.8 * K + pz * s * 1.6 * K;
          if (!afueraValido(x, z, 1.0 * K) || !libreDeOcupados(x, z, 1.4 * K)) continue;
          var yaw = Math.atan2(px * s, pz * s);
          var f = ponerFig('burro', x, PISO, z, yaw, {});
          /* el poste y la reata, frente a su cabeza */
          var hx = Math.sin(yaw), hz = Math.cos(yaw), cx = Math.cos(yaw), cz = -Math.sin(yaw);
          var postX = x + hx * 1.3 * K + cx * 0.42 * K, postZ = z + hz * 1.3 * K + cz * 0.42 * K;
          if (!afueraValido(postX, postZ, 0.25 * K)) { postX = x + hx * 1.3 * K; postZ = z + hz * 1.3 * K; }
          var Kc = new S3D.Maqueta._Constructor(), Pc = pal();
          hueso(Kc, [postX, PISO, postZ], [postX, PISO + 1.15 * K, postZ], 0.06 * K, 0.05 * K, Pc.madera2, 7);
          var bx = x + hx * 0.95 * K, bz = z + hz * 0.95 * K, by = PISO + 1.12 * K;
          var mx = (bx + postX) / 2, mz = (bz + postZ) / 2;
          hueso(Kc, [bx, by, bz], [mx, PISO + 0.82 * K, mz], 0.008 * K, 0.008 * K, Pc.varas2, 4);
          hueso(Kc, [mx, PISO + 0.82 * K, mz], [postX, PISO + 0.95 * K, postZ], 0.008 * K, 0.008 * K, Pc.varas2, 4);
          bola(Kc, [postX, PISO + 0.95 * K, postZ], 0.065 * K, Pc.varas2, 1, 0.4, 1, 7);
          for (var z2 = 0; z2 < 4; z2++) bola(Kc, [x + hx * (0.9 + z2 * 0.06) * K + cx * (z2 - 1.5) * 0.08 * K, PISO + 0.02 * K, z + hz * (0.9 + z2 * 0.06) * K + cz * (z2 - 1.5) * 0.08 * K], 0.07 * K, Pc.varas, 1, 0.3, 1, 6);   /* zacate */
          var m = malla(Kc); m.matrixAutoUpdate = false; cot.raiz.add(m);
          cot.ocupados.push({ x: x, z: z, r: 1.4 * K });
          cot.burro = f;
          return;
        }
      }
    }
    function armarPanadero() {
      var r = rutaPanadero(); if (!r) return;
      var y = pisoEn(r.pts[1][0], r.pts[1][1]); if (y == null) y = pisoReal();
      var f = ponerFig('panadero', r.pts[0][0], y, r.pts[0][1], 0);
      f.ruta = r; f.s = 0; f.dir = 1; f.estado = 'espera'; f.espera = performance.now() + 25000 + Math.random() * 30000; f.vel = 0.9 * K; f.paso = 1;
      f.m.visible = false; if (f.sombra) f.sombra.visible = false;
      f.rehacer = true;                                                   /* su primera salida recalcula el camino ya con vitrinas y maquetas */
      cot.vendedor = f;
    }
    function armarAfuera() {
      var P = puertas(), lineas = [];
      P.forEach(function (p) {
        var px = -p.oz, pz = p.ox, cx = p.x + p.ox * 3.4 * K, cz = p.z + p.oz * 3.4 * K, ok = [];
        for (var t = -8; t <= 8; t++) { var x = cx + px * t * K, z = cz + pz * t * K; ok.push(afueraValido(x, z, 1.0 * K) && libreDeOcupados(x, z, 1.6 * K)); }
        var ini = -1, mejor = null;
        for (var i = 0; i <= ok.length; i++) {
          if (i < ok.length && ok[i]) { if (ini < 0) ini = i; continue; }
          if (ini >= 0 && (!mejor || i - ini > mejor[1] - mejor[0])) mejor = [ini, i - 1];
          ini = -1;
        }
        if (!mejor || mejor[1] - mejor[0] < 7) return;
        var a = [cx + px * (mejor[0] - 8) * K, cz + pz * (mejor[0] - 8) * K], b = [cx + px * (mejor[1] - 8) * K, cz + pz * (mejor[1] - 8) * K];
        if (!caminoAfuera(a, b)) return;
        lineas.push({ a: a, b: b, puerta: p });
      });
      if (!lineas.length) return;
      cot.afuera = { lineas: lineas.slice(0, 2), figs: { cantaro: ponerFig('cantaro', 0, PISO, 0, 0), arriero: ponerFig('arriero', 0, PISO, 0, 0), burro: ponerFig('burro', 0, PISO, 0, 0, { carga: true, camina: true }) }, va: null };
      Object.keys(cot.afuera.figs).forEach(function (k) { var f = cot.afuera.figs[k]; f.m.visible = false; if (f.sombra) f.sombra.visible = false; f.fuera = true; });
      cot.tAfuera = performance.now() + 30000 + Math.random() * 30000;
    }

    /* ---------- cada medio segundo ---------- */
    function animan() { return anim() === 2 && Gama.alMenos('media') && !Museo.enPortada; }
    /* ==================================================================
       MOVIMIENTO DEL MUSEO (dic. 2026): gente que pasea de obra en obra, niños que juegan, un grupo de escuela,
       gente sentada en las bancas, el perro que te sigue unos pasos, palomas, mariposas y siluetas que pasan
       por fuera de las ventanas.
       · NUNCA ATRAVIESAN NADA: cada camino se busca sobre el plano de caminar (sin muros, con espacio libre alrededor)
         y cada casilla se revisa contra el MISMO sistema de choques que detiene al visitante (muros, vitrinas,
         maquetas, retablos, plantas). Si algo les estorba (tú, otra persona) esperan; si sigue estorbando, buscan otro
         destino. Nunca se quedan atorados: tras unos segundos sin poder avanzar, se van por otro lado.
       · CALIDAD: alta = todo · media = un paseante, gente en las bancas, palomas, mariposas y telas (menos cantidad) ·
         baja = nada de esto (lo de siempre). Con «Animaciones: pocas/nada» nadie se mueve.
       · RENDIMIENTO: las personas usan las mismas figuras animadas en la tarjeta de video; palomas y mariposas son una
         sola llamada de dibujo cada grupo; lo que está lejos (más de ~30 m) no se dibuja ni se calcula.
       ================================================================== */
    var MOV = { hecho: false, paseantes: [], ninos: null, escuela: null, sentados: [], perro: null, palomas: null, mariposas: null, silueta: null, poi: null, tEscuela: 0, tSil: 0 };
    function nivelMov() {
      if (CONFIG.museoEnMovimiento === false || !animan() || sinAdornos()) return 0;
      if (!colisiones()) return 0;                         /* hasta que el museo sepa dónde están muros y vitrinas, nadie se mueve */
      return Gama.alMenos('alta') ? 2 : Gama.alMenos('media') ? 1 : 0;
    }
    /* ¿puede pararse una persona aquí? plano libre + espacio alrededor + sin chocar con nada (con memoria) */
    function pasoLibre(i, R, r) {
      var rj = R.rej;
      if (i < 0 || rj.lleno[i] || rj.dm[i] < (r || 0.55) * K) return false;
      if (memoChoque.length !== rj.N) { memoChoque = new Int8Array(rj.N); MOV.alto = new Float32Array(rj.N); }
      if (!memoChoque[i]) {
        if (!colisiones()) return false;
        var cxI = R.cx(i), czI = R.cz(i);
        /* dic. 2026: se guarda la ALTURA DEL PISO de cada casilla: al buscar caminos no se puede pasar a una casilla
           mucho más alta o más baja (la tierra de una jardinera, el borde de un patio hundido); escalones bajos sí */
        var yP = pisoEn(cxI, czI);
        MOV.alto[i] = yP == null ? NaN : yP;
        memoChoque[i] = yP == null || chocaEn(cxI, czI, PISO, 0.5 * K) || enJardin(cxI, czI, 0.3 * K) ? 2 : 1;
      }
      return memoChoque[i] === 1;
    }
    /* CAMINO ENTRE DOS PUNTOS (A* sobre el plano; se queda adentro salvo que se pida el patio) */
    /* dic. 2026: LA BÚSQUEDA SE REANUDA. Un camino largo (de una sala al patio) no cabe en unos milisegundos; antes se
       volvía a empezar cada vez y nunca terminaba (por eso los niños se quedaban quietos). Ahora cada búsqueda guarda
       dónde se quedó y sigue en la siguiente llamada (~4 ms cada vez) hasta encontrar el camino. */
    var BUSQ = new Map(), PRES = { enCuadro: false, fin: 0 };   /* en cada cuadro, entre todos, máx. ~5 ms buscando caminos */
    function rutaEntre(ax, az, bx, bz, op) {
      op = op || {};
      var R = rej(); if (!R) return null;
      var rj = R.rej, W = rj.W, H = rj.H, N = rj.N, ia = R.idx(ax, az), ib = R.idx(bx, bz);
      var ok = function (i) { if (!pasoLibre(i, R, op.r)) return false; if (!op.patio && mapa && abierto(R.cx(i), R.cz(i))) return false; if (op.filtro && !op.filtro(i)) return false; return true; };
      if (ia < 0 || ib < 0) return null;
      var clave = ia + ':' + ib + ':' + (op.patio ? 1 : 0) + ':' + (op.r || 0) + ':' + N, t0 = performance.now(), S = BUSQ.get(clave);
      if (!S) {
        if (!ok(ia) || !ok(ib)) return null;
        if (BUSQ.size > 10) { var vieja = BUSQ.keys().next().value; BUSQ.delete(vieja); }
        S = { g: new Float32Array(N).fill(Infinity), prev: new Int32Array(N).fill(-1), hI: [ia], hD: [0], exp: 0, fin: false, t: t0 };
        S.g[ia] = 0; BUSQ.set(clave, S);
      }
      S.t = t0;
      var limite = PRES.enCuadro ? Math.min(PRES.fin, t0 + 4) : t0 + 4;
      if (PRES.enCuadro && t0 >= PRES.fin) return { pendiente: true };
      var g = S.g, prev = S.prev, hI = S.hI, hD = S.hD, bxI = ib % W, bzI = (ib / W) | 0;
      var DX = [1, -1, 0, 0, 1, 1, -1, -1], DZ = [0, 0, 1, -1, 1, -1, 1, -1];
      var sacar = function () {
        var top = hI[0], li = hI.pop(), ld = hD.pop();
        if (hI.length) {
          hI[0] = li; hD[0] = ld; var k = 0, n = hI.length;
          for (;;) { var l = 2 * k + 1, r = l + 1, m = k; if (l < n && hD[l] < hD[m]) m = l; if (r < n && hD[r] < hD[m]) m = r; if (m === k) break;
            var ti = hI[m], td = hD[m]; hI[m] = hI[k]; hD[m] = hD[k]; hI[k] = ti; hD[k] = td; k = m; }
        }
        return top;
      };
      var meter = function (v, d) {
        hI.push(v); hD.push(d); var k = hI.length - 1;
        while (k > 0) { var pa = (k - 1) >> 1; if (hD[pa] <= hD[k]) break; var ti = hI[pa], td = hD[pa]; hI[pa] = hI[k]; hD[pa] = hD[k]; hI[k] = ti; hD[k] = td; k = pa; }
      };
      while (!S.fin && hI.length) {
        if ((S.exp & 31) === 0 && performance.now() > limite) return { pendiente: true };   /* sigue en la próxima llamada */
        if (++S.exp > 60000) { BUSQ.delete(clave); return null; }
        var u = sacar(); if (u === ib) { S.fin = true; break; }
        var ux = u % W, uz = (u / W) | 0, gu = g[u];
        for (var q = 0; q < 8; q++) {
          var nx = ux + DX[q], nz = uz + DZ[q]; if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
          var v = nz * W + nx; if (!ok(v)) continue;
          if (q >= 4 && (!ok(uz * W + nx) || !ok(nz * W + ux))) continue;      /* no cortar esquinas */
          if (!(Math.abs(MOV.alto[v] - MOV.alto[u]) < 0.22 * K)) continue;    /* ni subir a una jardinera ni bajar un desnivel */
          var c = (q >= 4 ? 1.414 : 1) * (1 + Math.max(0, 1.2 * K - rj.dm[v]) / K);   /* mejor por el centro de los pasillos */
          var ng = gu + c;
          if (ng < g[v]) { g[v] = ng; prev[v] = u; meter(v, ng + Math.hypot(nx - bxI, nz - bzI)); }
        }
      }
      if (!S.fin) { BUSQ.delete(clave); return null; }
      if (performance.now() > limite) return { pendiente: true };                       /* el armado del camino, en la siguiente */
      BUSQ.delete(clave);
      var celdas = []; for (var c2 = ib; c2 >= 0; c2 = prev[c2]) { celdas.push(c2); if (c2 === ia) break; }
      celdas.reverse();
      /* jalar la cuerda: tramos rectos solo si todo el tramo está libre */
      var claro = function (a, b) {
        var x0 = R.cx(a), z0 = R.cz(a), x1 = R.cx(b), z1 = R.cz(b), L = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.ceil(L / (R.G * 0.5)));
        var antes = a;
        for (var s2 = 1; s2 < n; s2++) {
          var ci = R.idx(x0 + (x1 - x0) * s2 / n, z0 + (z1 - z0) * s2 / n);
          if (!ok(ci) || !(Math.abs(MOV.alto[ci] - MOV.alto[antes]) < 0.22 * K)) return false;
          antes = ci;
        }
        return Math.abs(MOV.alto[b] - MOV.alto[antes]) < 0.22 * K;
      };
      var pts = [celdas[0]], i0 = 0;
      while (i0 < celdas.length - 1) { var mj = i0 + 1; for (var t3 = Math.min(celdas.length - 1, i0 + 24); t3 > i0 + 1; t3--) if (claro(celdas[i0], celdas[t3])) { mj = t3; break; } pts.push(celdas[mj]); i0 = mj; }
      var ruta = pts.map(function (ci) { return [R.cx(ci), R.cz(ci)]; });
      var largo = 0; for (var r2 = 1; r2 < ruta.length; r2++) largo += Math.hypot(ruta[r2][0] - ruta[r2 - 1][0], ruta[r2][1] - ruta[r2 - 1][1]);
      return largo > 0.2 * K ? { pts: ruta, largo: largo } : null;
    }
    /* búsquedas que nadie volvió a pedir (alguien cambió de idea): se tiran */
    function limpiarBusquedas() { var ah = performance.now(); BUSQ.forEach(function (S, k) { if (ah - S.t > 8000) BUSQ.delete(k); }); }
    /* dónde se para alguien a ver cada obra (frente a ella, en un lugar libre) */
    /* dónde se para alguien a ver cada obra (frente a ella, en un lugar libre). dic. 2026: se calcula DE A POCO
       (máx. ~3 ms por vez, cada obra una sola vez): antes se recalculaba todo cada que llegaba una zona y daba tirones */
    function puntosDeObras() {
      var R = rej(); if (!R) return MOV.poi || [];
      if (!MOV.poiHecho) MOV.poiHecho = new WeakMap();
      MOV.poi = MOV.poi || [];
      var obras = Museo.obras || [], t0 = performance.now();
      for (var k = 0; k < obras.length; k++) {
        var el = obras[k];
        if (!el || !el.object3D || MOV.poiHecho.has(el)) continue;
        if (performance.now() - t0 > 3) break;
        MOV.poiHecho.set(el, 1);
        el.object3D.getWorldPosition(V1); el.object3D.getWorldDirection(V2); V2.y = 0; if (V2.lengthSq() < 1e-4) continue; V2.normalize();
        /* dic. 2026: SIEMPRE DE FRENTE a la foto (el mismo frente que usan los hologramas), nunca detrás: antes, si el
           frente no cabía, se probaba atrás y quedaban en una jardinera o del lado donde no se ve la foto.
           Además: en el mismo piso que tú (no sobre la tierra de una jardinera) y sin nada entre ellos y la foto */
        var hecho = false, y0 = pisoReal();
        for (var d = 1.5; d <= 2.4 && !hecho; d += 0.3) for (var ld = 0; ld <= 2 && !hecho; ld++) {
          var lat = ld === 0 ? 0 : (ld === 1 ? 0.6 : -0.6) * K;
          var x = V1.x + V2.x * d * K - V2.z * lat, z = V1.z + V2.z * d * K + V2.x * lat, i = R.idx(x, z);
          if (!pasoLibre(i, R) || (mapa && abierto(x, z)) || enJardin(x, z, 0.4 * K)) continue;
          var ys = pisoEn(x, z); if (ys == null || Math.abs(ys - y0) > 0.25 * K) continue;
          var L0 = Math.hypot(x - V1.x, z - V1.z);
          if (rayo(V1.x, y0 + 1.1 * K, V1.z, x - V1.x, 0, z - V1.z, L0)) continue;           /* algo en medio (muro, mampara) */
          MOV.poi.push({ el: el, x: x, z: z, ox: V1.x, oz: V1.z, sec: (el.__obra && el.__obra.seccion) || 0 }); hecho = true;
        }
      }
      return MOV.poi;
    }
    function figuraMov(tipo, op, x, z, yaw, escala) {
      var f = ponerFig(tipo, x, PISO, z, yaw || 0, op);
      f.fuera = true;                                      /* la maneja esta parte (no el reparto de siempre) */
      if (escala) { f.m.scale.setScalar(K * escala); f.m.updateMatrix(); if (f.sombra) { f.sombra.scale.setScalar(escala); f.sombra.updateMatrix(); } if (f.anda) f.anda *= escala; }   /* piernas cortas: pasos cortos (si no, parece que patinan) */
      return f;
    }
    function verFig(f, si) { if (f.m.visible !== si) { f.m.visible = si; if (f.sombra) f.sombra.visible = si; } }
    /* ==================================================================
       AGENTES (dic. 2026 · refactor del movimiento de la gente que camina: paseantes, el de paso, niños y escuela).
       Por qué se atoraban y se "teletransportaban" (lo que había antes):
         1. Velocidad de golpe: cada quien pasaba de 0 a su velocidad (o a 0) casi en un cuadro, y cualquier cosa
            cerca de su frente (otra persona, un holograma, tú) lo frenaba en seco → camina-para-camina («trabado»).
         2. Dos que se estorbaban se esperaban MUTUAMENTE hasta que uno se rendía → se quedaban congelados.
         3. Los que van detrás se colocaban a una distancia fija sobre el rastro del primero; al empezar un camino nuevo
            o al terminar el juego de las traes ese punto cambiaba de golpe → brincaban (teletransporte).
         4. El camino empezaba en el centro de la casilla, no donde estaba la persona → un saltito al arrancar.
         5. El paso de la animación usaba la misma zancada aunque caminaran despacito → parecía que patinaban.
         6. Todos compartían velocidades y pausas → se veían clonados; y los niños elegían destinos en todo el plano.
       Cómo es ahora:
         · Cada persona es un AGENTE con su propia máquina de estados, personalidad (un poco más rápida o lenta),
           pausas propias y el reloj de su paso desfasado: nadie va sincronizado.
         · Movimiento por tiempo (dt ya viene limitado a 100 ms): acelera y frena con límites, frena antes de llegar
           (sin parones), y gira con velocidad angular limitada y suavizada mirando un poco adelante del camino.
         · Siempre SOBRE un camino validado (nunca atraviesa muros, vitrinas ni jardineras); el camino empieza
           exactamente donde está la persona.
         · Evasión: frena con suavidad según qué tan cerca esté lo que tiene enfrente en su carril. Si dos se
           encuentran, CEDE el de número mayor (el otro pasa); si algo no se quita en ~3 s, busca otro destino.
         · Los que van detrás (niños, alumnos) avanzan POR EL RASTRO del primero con su propia velocidad: aceleran si
           se quedan atrás y frenan si se acercan. Nunca saltan, y como pisan por donde ya pasó, nunca cruzan nada.
         · El paso de la animación va con lo que realmente avanzó y la zancada se acorta cuando van despacio.
         · Los niños solo andan dentro de una ZONA alrededor del edificio (puntos de recorrido cerca de la estructura);
           sus caminos no pueden salir de ella.
       ================================================================== */
    var AG = { lista: [], n: 0, holos: [], tHolos: 0 };
    var PERFIL = {
      paseo:   { vel: 0.62, acel: 0.8, frena: 1.6, giro: 2.4, radio: 0.38, ref: 0.62 },
      dePaso:  { vel: 0.88, acel: 1.0, frena: 1.8, giro: 2.8, radio: 0.38, ref: 0.85 },
      maestra: { vel: 0.58, acel: 0.8, frena: 1.6, giro: 2.4, radio: 0.38, ref: 0.6 },
      alumno:  { vel: 0.75, acel: 1.4, frena: 2.6, giro: 4.0, radio: 0.28, ref: 0.6 },
      nino:    { vel: 1.45, velAdentro: 0.5, acel: 2.4, frena: 3.6, giro: 5.0, radio: 0.28, ref: 1.45 }
    };
    function agente(f, perfil) {
      var a = { id: ++AG.n, f: f, P: PERFIL[perfil], tipo: perfil, x: f.x, z: f.z, yaw: f.yaw || 0, v: 0, ruta: null, s: 0,
        estado: 'quieto', hasta: 0, espera: 0, activo: false, carac: 0.86 + Math.random() * 0.28 };
      f.anda0 = f.anda || 0.8 * K;
      f.u.t.value = Math.random() * 20;                         /* el paso de cada quien empieza en otro momento */
      AG.lista.push(a);
      return a;
    }
    function angDif(a, b) { return Math.atan2(Math.sin(b - a), Math.cos(b - a)); }
    /* giro suave: se acerca al rumbo deseado amortiguado y con velocidad angular máxima (nunca gira de golpe) */
    function girar(a, meta, s, mult) {
      var d = angDif(a.yaw, meta), max = a.P.giro * (mult || 1) * s, paso = d * (1 - Math.exp(-6 * s));
      a.yaw += paso > max ? max : paso < -max ? -max : paso;
    }
    /* velocidad con aceleración y frenado limitados */
    function velHacia(a, meta, s) {
      var dv = meta - a.v, lim = (dv > 0 ? a.P.acel : a.P.frena) * K * s;
      a.v += dv > lim ? lim : dv < -lim ? -lim : dv;
      if (a.v < 0) a.v = 0;
    }
    /* posición, giro y paso de la animación. La zancada se acorta al ir despacio (así los pies no patinan) */
    function aplicar(a) {
      var f = a.f, k = Math.min(1, a.v / (a.P.ref * K));
      f.anda = f.anda0 * (0.45 + 0.55 * k);
      escalarPaso(f, k < 0.04 ? 0 : 0.35 + 0.65 * k);
      moverFig(f, a.x, a.z, a.yaw);
    }
    /* ¿qué tan libre está su carril? 1 = libre · 0 = hay que parar. Frena según la distancia (no en seco) */
    function libreDelante(a, p, ignorar) {
      var fx = Math.sin(a.yaw), fz = Math.cos(a.yaw), peor = 1, R0 = a.P.radio * K;
      function ver(x, z, r) {
        var dx = x - a.x, dz = z - a.z, ad = dx * fx + dz * fz; if (ad <= 0 || ad > 2.2 * K) return;
        if (Math.abs(dx * fz - dz * fx) > R0 + r) return;          /* no está en su carril */
        var hueco = ad - (R0 + r), f = hueco <= 0.05 * K ? 0 : Math.min(1, hueco / (1.0 * K));
        if (f < peor) peor = f;
      }
      if (p) ver(p.x, p.z, 0.3 * K);
      for (var i = 0; i < AG.lista.length; i++) {
        var b = AG.lista[i];
        if (b === a || !b.activo || (ignorar && ignorar(b))) continue;
        if (b.id > a.id && b.v > 0.05 * K) continue;               /* al cruzarse, pasa primero el de número menor */
        ver(b.x, b.z, b.P.radio * K);
      }
      for (var j = 0; j < AG.holos.length; j++) ver(AG.holos[j].x, AG.holos[j].z, 0.3 * K);
      return peor;
    }
    /* camino desde DONDE ESTÁ (sin saltito al arrancar). null = no hay · {pendiente} = se sigue calculando */
    function rutaDesde(a, x, z, op) {
      var r = rutaEntre(a.x, a.z, x, z, op);
      if (!r || r.pendiente) return r;
      var p0 = r.pts[0];
      if (Math.hypot(p0[0] - a.x, p0[1] - a.z) > 0.01 * K) { r.pts.unshift([a.x, a.z]); r.largo += Math.hypot(p0[0] - a.x, p0[1] - a.z); }
      return r;
    }
    /* avanza sobre su camino; true cuando ya llegó (y frenó) */
    function seguirRuta(a, s, p, velMeta, ignorar) {
      var r = a.ruta, libre = libreDelante(a, p, ignorar), falta = r.largo - a.s;
      var meta = Math.min(velMeta * a.carac * libre, Math.sqrt(2 * a.P.frena * K * Math.max(0, falta)) + 0.03 * K);
      velHacia(a, meta, s);
      a.espera = libre < 0.12 ? a.espera + s : Math.max(0, a.espera - 2 * s);
      a.s = Math.min(r.largo, a.s + a.v * s);
      var q = puntoRuta(r, a.s), m = puntoRuta(r, Math.min(r.largo, a.s + 0.7 * K));   /* mira un poco adelante: gira antes de la esquina */
      a.x = q.x; a.z = q.z;
      if (Math.hypot(m.x - q.x, m.z - q.z) > 0.04 * K) girar(a, Math.atan2(m.x - q.x, m.z - q.z), s);
      return a.s >= r.largo - 0.01 * K;
    }
    function frenarQuieto(a, s, yawMeta, giroMult) {
      velHacia(a, 0, s);
      if (yawMeta != null) girar(a, yawMeta, s, giroMult || 0.6);
    }
    /* RASTRO: el camino que va dejando el primero de un grupo; los demás avanzan por él */
    function rastroNuevo(pts) {
      var R = { x: [], z: [], d: [], base: 0 };
      pts.forEach(function (q) { rastroMeter(R, q[0], q[1], true); });
      return R;
    }
    function rastroMeter(R, x, z, forzar) {
      var n = R.x.length;
      if (n) { var L = Math.hypot(x - R.x[n - 1], z - R.z[n - 1]); if (!forzar && L < 0.08 * K) return; R.d.push(R.d[n - 1] + L); }
      else R.d.push(0);
      R.x.push(x); R.z.push(z);
    }
    function rastroLargo(R) { return R.d.length ? R.d[R.d.length - 1] : 0; }
    function rastroEn(R, d) {
      var D = R.d, n = D.length; if (!n) return null;
      if (d <= D[0]) return { x: R.x[0], z: R.z[0], i: 0 };
      if (d >= D[n - 1]) return { x: R.x[n - 1], z: R.z[n - 1], i: n - 1 };
      var lo = 0, hi = n - 1; while (hi - lo > 1) { var md = (lo + hi) >> 1; if (D[md] <= d) lo = md; else hi = md; }
      var u = (d - D[lo]) / Math.max(1e-6, D[hi] - D[lo]);
      return { x: R.x[lo] + (R.x[hi] - R.x[lo]) * u, z: R.z[lo] + (R.z[hi] - R.z[lo]) * u, i: lo };
    }
    function rastroRecortar(R, desde) {                             /* tira lo que ya nadie va a pisar */
      var k = 0; while (k < R.d.length - 2 && R.d[k + 1] < desde) k++;
      if (k > 32) { R.x.splice(0, k); R.z.splice(0, k); R.d.splice(0, k); }
    }
    /* los que van detrás: cada uno con su distancia y su propia velocidad sobre el rastro */
    function seguirRastro(a, R, hueco, s, p, vMax, grupo) {
      var largo = rastroLargo(R), meta = largo - hueco;
      if (a.sr == null) a.sr = Math.max(0, meta);
      var err = meta - a.sr;
      var libre = libreDelante(a, p, function (b) { return grupo.indexOf(b) >= 0; });
      velHacia(a, Math.max(0, Math.min(vMax * 1.2, err * 2.0)) * libre, s);
      a.sr = Math.min(Math.max(a.sr, a.sr + a.v * s), Math.max(a.sr, meta));     /* nunca alcanza ni rebasa al de adelante */
      var q = rastroEn(R, a.sr), m = rastroEn(R, a.sr + 0.5 * K);
      if (!q) return;
      a.x = q.x; a.z = q.z;
      if (m && Math.hypot(m.x - q.x, m.z - q.z) > 0.04 * K) girar(a, Math.atan2(m.x - q.x, m.z - q.z), s);
    }
    function verAgente(a, p) {
      var d = p ? Math.hypot(p.x - a.x, p.z - a.z) : 0, si = a.activo && (a.f.m.visible ? d < 32 * K : d < 28 * K) && !a.oculto;
      verFig(a.f, si);
      return si;
    }

    /* ---------- 1. PASEANTES: cada uno a su ritmo, de obra en obra; el «de paso» cruza sin detenerse ---------- */
    var ROPA_PASEO = [{ t: 'paseaM', op: { falda: '#3d4a63', blusa: '#efe6d2' } }, { t: 'paseaH', op: { camisa: '#d9cdb0', pantalon: '#3b3a3f', ala: 0.2 } },
      { t: 'paseaM', op: { falda: '#7a2f28', blusa: '#f3efe4', sinRebozo: true } }, { t: 'paseaH', op: { camisa: '#8a6a48', pantalon: '#4a3b30', ala: 0.24 } },
      { t: 'paseaH', op: { camisa: '#efe8d8', pantalon: '#3d4a63', ala: 0.18 } }, { t: 'paseaM', op: { falda: '#2f3d5e', blusa: '#d9cdb0' } }];
    var N_PASEO = 5;                                       /* 4 que se detienen en las obras + 1 «de paso» */
    function armarPaseantes(n) {
      var P = puntosDeObras(); if (P.length < 3) return;
      for (var i = MOV.paseantes.length; i < n; i++) {
        var libres = P.filter(function (q) { return !ocupadoHabitada(q.x, q.z, 1.6 * K) && !MOV.paseantes.some(function (o) { return Math.hypot(o.x - q.x, o.z - q.z) < 2 * K; }); });
        if (!libres.length) return;
        var q = libres[Math.floor(Math.random() * libres.length)], tr = ROPA_PASEO[i % ROPA_PASEO.length], dePaso = i === N_PASEO - 1;
        var f = figuraMov(tr.t, tr.op, q.x, q.z, Math.atan2(q.ox - q.x, q.oz - q.z));
        verFig(f, false);
        var a = agente(f, dePaso ? 'dePaso' : 'paseo');
        a.estado = 'mirar'; a.aqui = q; a.vistos = [q]; a.dePaso = dePaso;
        a.hasta = performance.now() + (dePaso ? 400 : 1500 + Math.random() * 9000);
        a.mirada = 0;                                       /* mira la obra con pequeños cambios (no estatua) */
        MOV.paseantes.push(a);
        return;                                             /* uno por vez: armar una figura cuesta (así no da tirones) */
      }
    }
    function candidatosObra(a) {
      var P = puntosDeObras();
      var cand = P.filter(function (q) {
        var d = Math.hypot(q.x - a.x, q.z - a.z);
        if (a.dePaso ? (d < 9 * K || d > 32 * K) : (d < 3 * K || d > 18 * K)) return false;
        if (a.vistos.indexOf(q) >= 0 || ocupadoHabitada(q.x, q.z, 1.6 * K)) return false;
        return !MOV.paseantes.some(function (o) { return o !== a && ((o.aqui && Math.hypot(o.aqui.x - q.x, o.aqui.z - q.z) < 1.5 * K) || (o.destino && Math.hypot(o.destino.x - q.x, o.destino.z - q.z) < 1.5 * K)); });
      }).sort(function (u, v) { return Math.hypot(u.x - a.x, u.z - a.z) - Math.hypot(v.x - a.x, v.z - a.z); });
      cand = a.dePaso ? cand.slice(-5).reverse() : cand.slice(0, 5);
      /* un poco de azar: no todos eligen la más cercana */
      if (!a.dePaso && cand.length > 1 && Math.random() < 0.45) cand.push(cand.shift());
      return cand;
    }
    function pasoPaseante(a, s, p, ahora) {
      var f = a.f;
      if (a.estado === 'mirar') {
        frenarQuieto(a, s, a.dePaso ? null : Math.atan2(a.aqui.ox - a.x, a.aqui.oz - a.z) + Math.sin(ahora / 2300 + a.id) * 0.18, 0.5);
        if (ahora > a.hasta) { a.estado = 'planear'; a.cand = candidatosObra(a); a.ci = 0; }
      } else if (a.estado === 'planear') {
        frenarQuieto(a, s, null);
        var q = a.cand && a.cand[a.ci];
        if (!q) { a.estado = 'mirar'; a.hasta = ahora + 4000 + Math.random() * 4000; return; }
        var r = rutaDesde(a, q.x, q.z);
        if (r && r.pendiente) return;                       /* sigue calculando en el próximo cuadro */
        if (!r) { a.ci++; return; }
        a.ruta = r; a.s = 0; a.destino = q; a.estado = 'ir'; a.espera = 0;
        a.vistos.push(q); if (a.vistos.length > 8) a.vistos.shift();
      } else if (a.estado === 'ir') {
        if (seguirRuta(a, s, p, a.P.vel)) {
          a.estado = 'mirar'; a.aqui = a.destino; a.destino = null; a.ruta = null;
          a.hasta = ahora + (a.dePaso ? 200 + Math.random() * 600 : (6000 + Math.random() * 10000) * a.carac);
        } else if (a.espera > 3) {                          /* algo no se quita: otra obra */
          a.estado = 'planear'; a.cand = candidatosObra(a).filter(function (c) { return c !== a.destino; }); a.ci = 0;
          a.aqui = { x: a.x, z: a.z, ox: a.x + Math.sin(a.yaw), oz: a.z + Math.cos(a.yaw) }; a.destino = null;
        }
      }
    }

    /* ---------- 2. NIÑOS Y NIÑAS JUGANDO: grupitos independientes dentro de la zona del edificio ---------- */
    var ROPA_NINOS = [
      [{ t: 'ninoCorre', op: { camisa: '#e8dfc8', pantalon: '#3d4a63' } }, { t: 'ninaCorre', op: { vestido: '#c0436e', mono: '#f2c14e' } }, { t: 'ninoCorre', op: { camisa: '#c46a5a', pantalon: '#4a3b30' } }],
      [{ t: 'ninaCorre', op: { vestido: '#2f6e8a', mono: '#f7f3e8' } }, { t: 'ninaCorre', op: { vestido: '#e07a3f', mono: '#7a2f28' } }],
      [{ t: 'ninoCorre', op: { camisa: '#f2f2ea', pantalon: '#2f3d5e' } }, { t: 'ninaCorre', op: { vestido: '#7a8a3f', mono: '#c0436e' } }, { t: 'ninoCorre', op: { camisa: '#d9cdb0', pantalon: '#3b3a3f' } }]
    ];
    /* ZONA de los niños: un margen alrededor del edificio (≈1.7 m). Sus caminos y destinos no pueden salir de ahí */
    var MARGEN_NINOS = 3.4;
    function enZonaNinos(x, z) {
      var b = cajaEdificio(); if (!b) return true;
      var m = MARGEN_NINOS * K;
      return x > b.min.x - m && x < b.max.x + m && z > b.min.z - m && z < b.max.z + m;
    }
    function libreNino(x, z, R) {
      if (!enZonaNinos(x, z)) return false;
      if (!pasoLibre(R.idx(x, z), R, 0.45)) return false;
      return !(mapa && abierto(x, z) && enJardin(x, z, 0.3 * K));
    }
    function filtroNinos(R) { return function (i) { return libreNino(R.cx(i), R.cz(i), R); }; }
    /* PUNTOS DE RECORRIDO: lugares del patio cerca del edificio y algunas obras; se juntan de a poco */
    function puntosNinos(R) {
      MOV.ptsNinos = MOV.ptsNinos || [];
      var L = MOV.ptsNinos, t0 = performance.now();
      if (L.length < 30) {
        for (var t = 0; t < 40 && performance.now() - t0 < 2; t++) {
          var i = Math.floor(Math.random() * R.rej.N), x = R.cx(i), z = R.cz(i);
          if (!(mapa && abierto(x, z)) || !libreNino(x, z, R)) continue;
          if (L.some(function (q) { return Math.hypot(q.x - x, q.z - z) < 3 * K; })) continue;
          L.push({ x: x, z: z, adentro: false });
        }
      }
      var obras = puntosDeObras().filter(function (q) { return enZonaNinos(q.x, q.z); });
      return L.concat(obras.slice(0, 40).map(function (q) { return { x: q.x, z: q.z, adentro: true, ox: q.ox, oz: q.oz }; }));
    }
    function destinoNinos(G, R) {
      var P = puntosNinos(R), L = G.lider;
      var otros = MOV.ninos.filter(function (o) { return o !== G && o.destino; }).map(function (o) { return o.destino; });
      var cand = P.filter(function (q) {
        var d = Math.hypot(q.x - L.x, q.z - L.z);
        if (d < 5 * K || d > 24 * K) return false;
        if (G.recientes.some(function (r) { return Math.hypot(r.x - q.x, r.z - q.z) < 2 * K; })) return false;
        if (otros.some(function (o) { return Math.hypot(o.x - q.x, o.z - q.z) < 4 * K; })) return false;   /* cada grupito por su lado */
        return q.adentro ? Math.random() < G.ganasAdentro : true;
      });
      return cand.length ? cand[Math.floor(Math.random() * cand.length)] : null;
    }
    function armarNinos(nGrupos) {
      var R = rej(); if (!R) return;
      MOV.ninos = MOV.ninos || [];
      var p = pos(), t0 = performance.now();
      while (MOV.ninos.length < nGrupos && performance.now() - t0 < 3) {
        var ropa = ROPA_NINOS[MOV.ninos.length % ROPA_NINOS.length], hueco = 0.95 * K, ini = null;
        /* arranque: en el patio, lejos de ti, con espacio en línea recta para todo el grupito (nadie encimado) */
        for (var t = 0; t < 50 && !ini && performance.now() - t0 < 3; t++) {
          var i = Math.floor(Math.random() * R.rej.N), x = R.cx(i), z = R.cz(i);
          if (mapa && !abierto(x, z) && Math.random() < 0.85) continue;
          if (p && Math.hypot(p.x - x, p.z - z) < 16 * K) continue;
          if (!libreNino(x, z, R)) continue;
          var ang = Math.random() * 6.2832, dx = Math.sin(ang), dz = Math.cos(ang), ok = true;
          for (var k = 1; k <= ropa.length * 2 && ok; k++) if (!libreNino(x - dx * hueco * k * 0.5, z - dz * hueco * k * 0.5, R)) ok = false;
          if (ok) ini = { x: x, z: z, dx: dx, dz: dz };
        }
        if (!ini) return;
        var pts = [];
        for (var k2 = ropa.length - 1; k2 >= 0; k2--) pts.push([ini.x - ini.dx * hueco * k2, ini.z - ini.dz * hueco * k2]);
        var ags = ropa.map(function (r, k3) {
          var pt = pts[ropa.length - 1 - k3], f = figuraMov(r.t, r.op, pt[0], pt[1], ang, 0.56 + Math.random() * 0.08);
          verFig(f, false);
          var a = agente(f, 'nino'); a.yaw = ang; a.carac = 0.9 + Math.random() * 0.25;
          a.hueco = k3 * (0.8 + Math.random() * 0.35) * K;            /* cada quien a su distancia */
          return a;
        });
        var rs = rastroNuevo(pts);
        ags.forEach(function (a, k4) { if (k4) a.sr = rastroLargo(rs) - a.hueco; });
        MOV.ninos.push({ lider: ags[0], seg: ags.slice(1), ags: ags, figs: ags.map(function (a) { return a.f; }), rastro: rs,
          estado: 'pausa', hasta: performance.now() + 1000 + Math.random() * 4000, destino: null, recientes: [],
          ganasAdentro: 0.15 + Math.random() * 0.25, gusto: 0.45 + Math.random() * 0.4, activo: false });
        return;                                             /* un grupito por vez (armar sus figuras cuesta) */
      }
    }
    /* el juego de las traes: una vuelta (o dos) en un lugar amplio; es un camino más, así que los demás lo siguen */
    function rondaRuta(G, R) {
      var L = G.lider, rr = (0.85 + Math.random() * 0.4) * K, dir = Math.random() < 0.5 ? 1 : -1;
      var a0 = L.yaw - dir * Math.PI / 2, cx = L.x - Math.sin(a0) * rr, cz = L.z - Math.cos(a0) * rr;
      var ic = R.idx(cx, cz); if (ic < 0 || R.rej.dm[ic] < rr + 0.7 * K || !libreNino(cx, cz, R)) return null;
      var pts = [], vueltas = 1 + Math.floor(Math.random() * 2), n = 20 * vueltas;
      for (var k = 0; k <= n; k++) {
        var an = a0 + dir * (k / 20) * 6.2832, x = cx + Math.sin(an) * rr, z = cz + Math.cos(an) * rr;
        if (!libreNino(x, z, R) || !libreNino(cx + Math.sin(an) * rr * 0.5, cz + Math.cos(an) * rr * 0.5, R)) return null;
        pts.push([x, z]);
      }
      pts[0] = [L.x, L.z];
      var largo = 0; for (var q = 1; q < pts.length; q++) largo += Math.hypot(pts[q][0] - pts[q - 1][0], pts[q][1] - pts[q - 1][1]);
      return { pts: pts, largo: largo };
    }
    function pasoNinos(G, s, p, ahora) {
      var L = G.lider, R = rej(), afuera = !!(mapa && abierto(L.x, L.z));
      var vMax = (afuera ? L.P.vel : L.P.velAdentro) * L.carac * (G.jugando ? 1.12 : 1);
      if (G.estado === 'pausa') {
        frenarQuieto(L, s, G.mira != null ? Math.atan2(G.mira.x - L.x, G.mira.z - L.z) : null);
        if (ahora > G.hasta) G.estado = 'pensar';
      } else if (G.estado === 'pensar') {
        frenarQuieto(L, s, null);
        if (!R) return;
        var d = G.busca || destinoNinos(G, R);
        if (!d) { G.estado = 'pausa'; G.hasta = ahora + 1500; return; }
        G.busca = d;
        var r = rutaDesde(L, d.x, d.z, { patio: true, r: 0.45, filtro: filtroNinos(R) });
        if (r && r.pendiente) { if (++G.intentos > 600) { G.busca = null; G.intentos = 0; } return; }
        G.busca = null; G.intentos = 0;
        if (!r) { G.recientes.push(d); if (G.recientes.length > 5) G.recientes.shift(); return; }
        L.ruta = r; L.s = 0; L.espera = 0; G.destino = d; G.jugando = false; G.estado = 'ir';
      } else if (G.estado === 'ir') {
        var llego = seguirRuta(L, s, p, vMax, function (b) { return G.ags.indexOf(b) >= 0; });
        if (llego) {
          L.ruta = null;
          if (G.jugando) { G.jugando = false; G.estado = 'pausa'; G.mira = null; G.hasta = ahora + 600 + Math.random() * 1800; }
          else {
            G.recientes.push(G.destino); if (G.recientes.length > 5) G.recientes.shift();
            var rd = !G.destino.adentro && R && Math.random() < G.gusto ? rondaRuta(G, R) : null;
            if (rd) { L.ruta = rd; L.s = 0; G.jugando = true; }                   /* ¡a las traes! */
            else if (G.destino.adentro) { G.estado = 'pausa'; G.mira = { x: G.destino.ox, z: G.destino.oz }; G.hasta = ahora + 2500 + Math.random() * 3500; }   /* adentro: ven la foto, tranquilos */
            else { G.estado = 'pausa'; G.mira = null; G.hasta = ahora + 400 + Math.random() * 2200; }
          }
        } else if (L.espera > 3) { G.estado = 'pensar'; G.jugando = false; L.ruta = null; }
      }
      rastroMeter(G.rastro, L.x, L.z);
      /* los de atrás: por el rastro, cada quien con su distancia (que cambia un poco al jugar: se acercan y se alejan) */
      var minSr = Infinity;
      G.seg.forEach(function (a, k) {
        var hueco = a.hueco * (G.jugando ? 0.85 + 0.25 * Math.sin(ahora / 700 + a.id * 2.1) : afuera ? 1 : 1.1);
        seguirRastro(a, G.rastro, hueco, s, p, vMax, G.ags);
        if (a.sr < minSr) minSr = a.sr;
      });
      if (isFinite(minSr)) rastroRecortar(G.rastro, minSr - 1.5 * K);
    }

    /* ---------- 3. UN GRUPO DE ESCUELA: la maestra y cuatro alumnos en fila, de puerta a puerta (solo alta, de 8 a 14 h) ---------- */
    function lanzarEscuela(p) {
      var ahora0 = performance.now();
      if (!MOV.escPar) {
        var Pz = puertas(), R = rej(); if (!R || Pz.length < 2) { MOV.tEscuela = ahora0 + 300000; return; }
        var adentro = function (q) { for (var d = 1.2 * K; d <= 3 * K; d += R.G) { var x = q.x - q.ox * d, z = q.z - q.oz * d; if (pasoLibre(R.idx(x, z), R) && !(mapa && abierto(x, z))) return { x: x, z: z }; } return null; };
        var ins = Pz.map(adentro).filter(Boolean), mejor = null, md = 0;
        for (var a1 = 0; a1 < ins.length; a1++) for (var b1 = a1 + 1; b1 < ins.length; b1++) { var dd = Math.hypot(ins[a1].x - ins[b1].x, ins[a1].z - ins[b1].z); if (dd > md) { md = dd; mejor = Math.random() < 0.5 ? [ins[a1], ins[b1]] : [ins[b1], ins[a1]]; } }
        if (!mejor || md < 10 * K) { MOV.tEscuela = ahora0 + 300000; return; }
        MOV.escPar = mejor; MOV.escInt = 0;
      }
      if (!MOV.escuela) {
        var maestra = agente(figuraMov('paseaM', { falda: '#2a2f3e', blusa: '#f3efe4', sinRebozo: true }, MOV.escPar[0].x, MOV.escPar[0].z, 0), 'maestra');
        var uni = [['#f2f2ea', '#2f3d5e'], ['#f2f2ea', '#3b3a3f'], ['#f2f2ea', '#2f3d5e'], ['#f2f2ea', '#3b3a3f']];
        var alumnos = uni.map(function (u, k) { var a = agente(figuraMov(k % 2 ? 'ninaCorre' : 'ninoCorre', k % 2 ? { vestido: '#2f3d5e', mono: '#f2f2ea' } : { camisa: u[0], pantalon: u[1] }, MOV.escPar[0].x, MOV.escPar[0].z, 0, 0.58 + (k % 2) * 0.03), 'alumno'); a.hueco = (k + 1) * 0.95 * K; return a; });
        MOV.escuela = { lider: maestra, seg: alumnos, ags: [maestra].concat(alumnos), figs: [maestra.f].concat(alumnos.map(function (a) { return a.f; })), va: false };
        MOV.escuela.ags.forEach(function (a) { a.oculto = true; });
      }
      var E = MOV.escuela, L = E.lider;
      L.x = MOV.escPar[0].x; L.z = MOV.escPar[0].z;
      var r = rutaDesde(L, MOV.escPar[1].x, MOV.escPar[1].z);
      if (r && r.pendiente) { MOV.tEscuela = ahora0 + 100; if (++MOV.escInt > 300) { MOV.escPar = null; MOV.tEscuela = ahora0 + 120000; } return; }
      var ini = MOV.escPar; MOV.escPar = null;
      if (!r || r.largo < 14 * K) { MOV.tEscuela = ahora0 + 180000; return; }
      L.ruta = r; L.s = 0; L.v = 0; L.yaw = Math.atan2(r.pts[1][0] - r.pts[0][0], r.pts[1][1] - r.pts[0][1]); L.oculto = false;
      E.rastro = rastroNuevo([[ini[0].x, ini[0].z]]);
      E.seg.forEach(function (a) { a.x = ini[0].x; a.z = ini[0].z; a.sr = null; a.v = 0; a.yaw = L.yaw; a.oculto = true; });
      E.va = true;
    }
    function pasoEscuela(E, s, p, ahora) {
      var L = E.lider;
      var llego = seguirRuta(L, s, p, L.P.vel, function (b) { return E.ags.indexOf(b) >= 0; });
      rastroMeter(E.rastro, L.x, L.z);
      var largo = rastroLargo(E.rastro);
      E.seg.forEach(function (a) {
        if (a.oculto && largo >= a.hueco) a.oculto = false;           /* van saliendo de la puerta uno tras otro */
        if (!a.oculto) seguirRastro(a, E.rastro, a.hueco, s, p, L.P.vel * 1.15, E.ags);
      });
      var ultimo = E.seg[E.seg.length - 1];
      if ((llego && ultimo.sr != null && ultimo.sr >= largo - ultimo.hueco - 0.1 * K) || L.espera > 8) {   /* llegaron (o no los dejan pasar): salen por la puerta */
        E.va = false; E.ags.forEach(function (a) { a.oculto = true; verFig(a.f, false); });
        MOV.tEscuela = ahora + 180000 + Math.random() * 120000;
      }
    }

    /* ---------- RONDA DE AFUERA (dic. 2026): el panadero y la señora del cántaro caminan SOLO POR AFUERA, en una vuelta
       completa alrededor de todo el edificio (o de ida y vuelta, si el edificio no deja dar la vuelta). Nunca entran y
       nunca desaparecen a media calle: siguen caminando, se paran un rato (el panadero pregona) y siguen.
       El camino se busca por casillas del patio/calle a la misma altura (sin jardineras ni muros), de a poco. ---------- */
    PERFIL.ronda = { vel: 0.72, acel: 0.8, frena: 1.6, giro: 2.4, radio: 0.38, ref: 0.72 };
    function filtroAfuera(R) {
      var b = cajaEdificio();
      return function (i) {
        var x = R.cx(i), z = R.cz(i);
        if (!(mapa && abierto(x, z))) return false;
        if (enJardin(x, z, 0.4 * K)) return false;
        if (!b) return true;
        var dx = Math.max(b.min.x - x, 0, x - b.max.x), dz = Math.max(b.min.z - z, 0, z - b.max.z), d = Math.hypot(dx, dz);
        return d > 0.6 * K && d < 10 * K;                                   /* cerca del edificio, pero afuera */
      };
    }
    function puntoAfuera(R, x, z) {                                       /* la casilla libre de afuera más cercana a (x, z) */
      var F = filtroAfuera(R);
      for (var r = 0; r <= 4 * K; r += R.G) for (var a = 0; a < 12; a++) {
        var an = a / 12 * 6.2832, xx = x + Math.sin(an) * r, zz = z + Math.cos(an) * r, i = R.idx(xx, zz);
        if (i >= 0 && pasoLibre(i, R, 0.5) && F(i)) return [R.cx(i), R.cz(i)];
        if (!r) break;
      }
      return null;
    }
    function prepararRonda() {
      var RD = MOV.ronda || (MOV.ronda = { estado: 'puntos' }), R = rej(), b = cajaEdificio();
      if (!R || !b || !mapa || RD.estado === 'lista' || RD.estado === 'nada') return;
      if (RD.estado === 'puntos') {
        var m = 3.2 * K, x0 = b.min.x - m, x1 = b.max.x + m, z0 = b.min.z - m, z1 = b.max.z + m, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
        var base = [[x0, z0], [xm, z0], [x1, z0], [x1, zm], [x1, z1], [xm, z1], [x0, z1], [x0, zm]];
        RD.wp = base.map(function (q) { return puntoAfuera(R, q[0], q[1]); }).filter(Boolean);
        if (RD.wp.length < 2) { RD.estado = 'nada'; return; }
        RD.tramos = []; RD.k = 0; RD.estado = 'tramos';
      }
      if (RD.estado === 'tramos') {
        var n = RD.wp.length, a = RD.wp[RD.k], c = RD.wp[(RD.k + 1) % n];
        var r = rutaEntre(a[0], a[1], c[0], c[1], { patio: true, r: 0.5, filtro: filtroAfuera(R) });
        if (r && r.pendiente) return;
        RD.tramos.push(r || null); RD.k++;
        if (RD.k < n) return;
        /* juntar: si todos los tramos salieron, es una vuelta cerrada; si no, el tramo seguido más largo (ida y vuelta) */
        var cerrada = RD.tramos.every(Boolean), mejor = [], cur = [];
        if (cerrada) mejor = RD.tramos.slice();
        else {
          var dob = RD.tramos.concat(RD.tramos);
          dob.forEach(function (t) { if (t) { cur.push(t); if (cur.length > mejor.length) mejor = cur.slice(); } else cur = []; });
          if (mejor.length > n) mejor = mejor.slice(0, n - 1);
        }
        if (!mejor.length) { RD.estado = 'nada'; return; }
        var pts = [];
        mejor.forEach(function (t) { t.pts.forEach(function (q, i) { if (i === 0 && pts.length) return; pts.push(q); }); });
        var largo = 0; for (var i = 1; i < pts.length; i++) largo += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
        if (largo < 12 * K) { RD.estado = 'nada'; return; }
        RD.ruta = { pts: pts, largo: largo }; RD.cerrada = cerrada; RD.estado = 'lista';
        console.info('[Sala 3D] Ronda de afuera: ' + (cerrada ? 'vuelta completa' : 'ida y vuelta') + ' de ' + (largo / K).toFixed(0) + ' m');
      }
    }
    function puntoRonda(RD, s) {
      var L = RD.ruta.largo;
      if (RD.cerrada) { s = ((s % L) + L) % L; } else s = Math.max(0, Math.min(L, s));
      return puntoRuta(RD.ruta, s);
    }
    function armarRonda() {
      var RD = MOV.ronda; if (!RD || RD.estado !== 'lista' || MOV.rondaAg) return;
      MOV.rondaAg = [];
      var L = RD.ruta.largo;
      if (cot.vendedor) {
        var v = cot.vendedor; v.estado = 'ronda'; v.m.visible = false; if (v.sombra) v.sombra.visible = false;
        var a = agente(v, 'ronda'); a.quien = 'panadero'; a.s = Math.random() * L; a.dir = 1; a.carac = 1.0;
        MOV.rondaAg.push(a);
      }
      if (cot.afuera && cot.afuera.va && cot.afuera.va.quien === 'cantaro') { cot.afuera.va = null; cot.tAfuera = performance.now() + 30000; }   /* deja su paseíto corto de antes */
      if (cot.afuera && cot.afuera.figs && cot.afuera.figs.cantaro) {
        var c = cot.afuera.figs.cantaro, b2 = agente(c, 'ronda'); b2.quien = 'cantaro'; b2.s = (MOV.rondaAg.length ? MOV.rondaAg[0].s + L / 2 : Math.random() * L); b2.dir = -1; b2.carac = 0.82;
        MOV.rondaAg.push(b2);
      }
      MOV.rondaAg.forEach(function (a) { var q = puntoRonda(RD, a.s); a.x = q.x; a.z = q.z; a.yaw = q.yaw + (a.dir < 0 ? Math.PI : 0); a.f.y = pisoEn(q.x, q.z) || a.f.y; a.hasta = performance.now() + 15000 + Math.random() * 20000; a.estado = 'anda'; });
    }
    function pasoRonda(a, s, p, ahora) {
      var RD = MOV.ronda, L = RD.ruta.largo;
      if (a.estado === 'pausa') {
        velHacia(a, 0, s);
        if (a.quien === 'panadero' && p && !a.dijo && Math.hypot(a.x - p.x, a.z - p.z) < 6 * K && S3D.SalaViva && S3D.SalaViva.decir && CONFIG.panaderoHabla !== false) {
          var PREGON = ['¡Pan calientito! ¡Pan!', '¡Hay conchas, bolillos y cuernitos!', '¡El pan de hoy, recién salido del horno!', 'Buenas… ¿va a querer pan?', '¡Lleve su pan para el cafecito!'];
          a.f.a = 1; a.f.x = a.x; a.f.z = a.z;
          if (S3D.SalaViva.decir(a.f, PREGON[Math.floor(Math.random() * PREGON.length)], 'El panadero', 2.05)) a.dijo = true;
        }
        if (ahora > a.hasta) { a.estado = 'anda'; a.hasta = ahora + 18000 + Math.random() * 25000; a.dijo = false; }
        return;
      }
      if (a.estado === 'vuelta') {                                          /* (ida y vuelta) al final da media vuelta */
        velHacia(a, 0, s); girar(a, a.yawVuelta, s, 1.2);
        if (Math.abs(angDif(a.yaw, a.yawVuelta)) < 0.08) a.estado = 'anda';
        return;
      }
      var libre = libreDelante(a, p), meta = a.P.vel * a.carac * libre;
      if (!RD.cerrada) { var falta = a.dir > 0 ? L - a.s : a.s; meta = Math.min(meta, Math.sqrt(2 * a.P.frena * K * Math.max(0, falta)) + 0.03 * K); }
      velHacia(a, meta, s);
      a.s += a.dir * a.v * s;
      if (!RD.cerrada && (a.s <= 0.02 * K || a.s >= L - 0.02 * K)) { a.s = Math.max(0, Math.min(L, a.s)); a.dir = -a.dir; a.estado = 'vuelta'; a.yawVuelta = a.yaw + Math.PI; return; }
      var q = puntoRonda(RD, a.s), m = puntoRonda(RD, a.s + a.dir * 0.7 * K);
      a.x = q.x; a.z = q.z;
      if (Math.hypot(m.x - q.x, m.z - q.z) > 0.04 * K) girar(a, Math.atan2(m.x - q.x, m.z - q.z), s);
      /* la altura del piso de afuera cambia (banqueta, tierra): la va siguiendo, suave */
      if (!a.tPiso || ahora - a.tPiso > 250) { a.tPiso = ahora; var y = pisoEn(a.x, a.z); if (y != null) a.yPiso = y; }
      if (a.yPiso != null) a.f.y += (a.yPiso - a.f.y) * Math.min(1, s * 6);
      /* de vez en cuando se detiene un rato (el panadero a pregonar, la señora a descansar el cántaro) */
      if (ahora > a.hasta && a.v > 0.3 * K) { a.estado = 'pausa'; a.hasta = ahora + (a.quien === 'panadero' ? 5000 + Math.random() * 4000 : 3000 + Math.random() * 3000); }
    }

    /* ---------- el paso de todos los agentes (cada cuadro) ---------- */
    function cuadroAgentes(s, p, ahora) {
      if (ahora - AG.tHolos > 150) {                                   /* dónde están los hologramas (unas veces por segundo basta) */
        AG.tHolos = ahora;
        try { var H = S3D.Habitada; AG.holos = H && H.posiciones ? H.posiciones() : []; } catch (e) { AG.holos = []; }
      }
      var pedir = false;
      MOV.paseantes.forEach(function (a) { if (!a.activo) return; pasoPaseante(a, s, p, ahora); if (verAgente(a, p)) { aplicar(a); pedir = true; } });
      (MOV.ninos || []).forEach(function (G) {
        G.ags.forEach(function (a) { a.activo = G.activo; });
        if (!G.activo) { G.ags.forEach(function (a) { verAgente(a, p); }); return; }
        pasoNinos(G, s, p, ahora);
        G.ags.forEach(function (a) { if (verAgente(a, p)) { aplicar(a); pedir = true; } });
      });
      /* la ronda de afuera: activos según su hora, el clima y la calidad; si dejan de tocarle, se van cuando no los ves */
      (MOV.rondaAg || []).forEach(function (a) {
        var toca = MOV.rondaPermite && MOV.rondaPermite[a.quien];
        if (!toca && a.activo && a.f.m.visible && p && Math.hypot(a.x - p.x, a.z - p.z) < 26 * K) toca = true;   /* no desaparece frente a ti */
        a.activo = !!toca;
        if (!a.activo) { verFig(a.f, false); return; }
        pasoRonda(a, s, p, ahora);
        if (verAgente(a, p)) { aplicar(a); pedir = true; }
      });
      var E = MOV.escuela;
      if (E) {
        E.ags.forEach(function (a) { a.activo = E.va; });
        if (E.va) { pasoEscuela(E, s, p, ahora); E.ags.forEach(function (a) { if (verAgente(a, p)) { aplicar(a); pedir = true; } }); }
        else E.ags.forEach(function (a) { verFig(a.f, false); });
      }
      return pedir;
    }

    /* ---------- 4. GENTE SENTADA EN LAS BANCAS (lee el periódico); si te sientas junto, te saluda con la cabeza ---------- */
    function armarSentados(n) {
      bancas.filter(function (b) { return !b.ocupada; }).slice(0, n).forEach(function (b) {
        var pl = aMundo(b, -0.48, 0, 0.0);                  /* en una orilla, como el señor que lee (la otra mitad queda para ti) */
        var f = ponerFig('lee', pl[0], b.y, pl[2], b.yaw);
        f.fuera = true; b.ocupada = f;
        MOV.sentados.push({ f: f, b: b });
      });
    }
    function cuadroSentados(s, p, cerca) {
      var pedir = false;
      MOV.sentados.forEach(function (st) {
        verFig(st.f, cerca(st.f));
        var junto = sentado && sentado.b === st.b, u = st.f.u.off.value[2];
        if (st.base == null) st.base = u.x;
        if (junto && !st.saludo) { st.saludo = performance.now(); }
        if (!junto) st.saludo = 0;
        var t = st.saludo ? (performance.now() - st.saludo) / 1400 : 2;
        var meta = t < 1 ? st.base - 0.35 * Math.sin(t * Math.PI) : st.base;          /* inclina la cabeza y vuelve a su periódico */
        if (Math.abs(u.x - meta) > 0.002) { u.x += (meta - u.x) * Math.min(1, s * 8); pedir = true; }
      });
      return pedir;
    }

    /* ---------- 5. EL PERRO TE SIGUE UNOS PASOS (solo alta) y vuelve a su lugar ---------- */
    /* dic. 2026: el perro SE LEVANTA, camina al trote y, de regreso en su lugar, SE VUELVE A ECHAR.
       Echado es una figura y parado otra: al cambiar, la de pie aparece "estirándose" (sube de agachada a de pie)
       y al echarse baja igual antes de volver a la figura echada. Avanza con aceleración y giro suaves y cada paso
       se revisa en el plano (no cruza muros, vitrinas ni jardineras). */
    /* lo que hace aunque esté parado: menea la cola (más contento si te sigue), te voltea a ver y jadea */
    function vidaPerro(M, f, p, s, ahora) {
      var u = f.u.off.value, t = ahora / 1000, feliz = M.sigue ? 1 : 0.45;
      u[7].y = Math.sin(t * (M.sigue ? 13 : 8)) * 0.55 * feliz;                    /* cola */
      u[7].x = -0.15 * feliz;
      var dx = p.x - M.x, dz = p.z - M.z, rel = Math.atan2(Math.sin(Math.atan2(dx, dz) - M.yaw), Math.cos(Math.atan2(dx, dz) - M.yaw));
      var mira = Math.abs(rel) < 2.2 && Math.hypot(dx, dz) < 6 * K ? Math.max(-0.6, Math.min(0.6, rel)) : 0;
      u[2].y += (mira - u[2].y) * Math.min(1, s * 5);                                /* te voltea a ver */
      u[2].x = Math.sin(t * 9) * 0.025 * (M.v < 0.1 * K ? 1 : 0);                    /* jadea quieto */
      u[1].x = Math.sin(t * 9) * 0.01;                                               /* respira */
    }
    function cuadroPerro(s, p, ahora) {
      var pr = cot.perro; if (!pr || !p) return false;
      if (!MOV.perro) MOV.perro = { casa: { x: pr.x, z: pr.z, yaw: pr.yaw, y: pr.y }, sigue: 0, est: 'echado', x: pr.x, z: pr.z, yaw: pr.yaw, v: 0, k: 0 };
      var M = MOV.perro;
      if (M.est === 'echado' && !pr.m.visible) return false;
      var dC = Math.hypot(p.x - M.casa.x, p.z - M.casa.z), dP = Math.hypot(p.x - M.x, p.z - M.z);
      if (M.est === 'echado') {
        if (dC < 3.5 * K && dC > 1.6 * K && (!M.ultimo || ahora - M.ultimo > 40000)) {
          M.ultimo = ahora; M.sigue = ahora; M.est = 'levanta'; M.k = 0;
          if (!M.f) { M.f = ponerFig('perroAnda', M.casa.x, M.casa.y, M.casa.z, M.casa.yaw); M.f.fuera = true; M.f.m.rotation.order = 'YXZ'; }   /* (el cabeceo, sobre su propio eje)
          M.x = M.casa.x; M.z = M.casa.z; M.yaw = M.casa.yaw; M.v = 0;
          M.f.m.scale.setScalar(K);
          var u0 = M.f.u.off.value; u0[3].x = u0[4].x = -1.45; u0[5].x = u0[6].x = -1.3;   /* arranca en la misma postura que el echado */
          moverFig(M.f, M.x, M.z, M.yaw); M.f.m.position.y = M.casa.y - 0.28 * K; M.f.m.updateMatrix();
          verFig(pr, false); verFig(M.f, true);
        } else return false;
      }
      var f = M.f, R = rej();
      vidaPerro(M, f, p, s, ahora);
      if (M.est === 'levanta' || M.est === 'echa') {
        /* dic. 2026: PARARSE Y ECHARSE COMO UN PERRO, con las coyunturas del perro de pie:
           al pararse, primero estira las patas delanteras y levanta el pecho, luego empuja con las traseras y sube la
           cadera (y se sacude un poquito); al echarse, baja el pecho estirando las delanteras al frente y después
           dobla las traseras y baja la cadera. Empieza y termina en la misma postura que el perro echado. */
        var dur = M.est === 'levanta' ? 1.15 : 1.35;
        M.k = Math.min(1, M.k + s / dur);
        var suave = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
        var hf, hr;                                                  /* qué tan arriba va el frente y la cadera (0 echado · 1 de pie) */
        if (M.est === 'levanta') { hf = suave(0, 0.55, M.k); hr = suave(0.38, 1, M.k); }
        else { hf = 1 - suave(0, 0.55, M.k); hr = 1 - suave(0.4, 1, M.k); }
        var u = f.u.off.value, baja = 0.28;
        u[3].x = u[4].x = -1.45 * (1 - hf);                          /* delanteras: estiradas al frente → derechas */
        u[5].x = u[6].x = -1.3 * (1 - hr);                           /* traseras: dobladas bajo el cuerpo → derechas */
        var cabeceo = Math.atan2((hr - hf) * baja, 0.4);             /* frente arriba antes que la cadera (o al revés) */
        var sacude = M.est === 'levanta' && M.k > 0.85 ? Math.sin((M.k - 0.85) / 0.15 * Math.PI * 3) * 0.08 * (1 - M.k) / 0.15 : 0;
        escalarPaso(f, 0);
        f.m.position.y = M.casa.y - baja * K * (1 - (hf + hr) / 2);
        f.m.rotation.x = cabeceo; f.m.rotation.z = sacude;
        f.m.updateMatrix();
        if (f.sombra) { var ss = 0.85 + 0.15 * (hf + hr) / 2; f.sombra.scale.set(ss, 1, ss); f.sombra.updateMatrix(); }
        if (M.k >= 1) {
          u[3].x = u[4].x = u[5].x = u[6].x = 0; f.m.rotation.x = 0; f.m.rotation.z = 0; f.m.position.y = M.casa.y; f.m.updateMatrix();
          if (M.est === 'levanta') M.est = 'anda';
          else {
            M.est = 'echado'; verFig(f, false);
            pr.u.off.value[2].x = 0;                                 /* queda con la cabeza en alto (luego la recarga si te vas) */
            moverFig(pr, M.casa.x, M.casa.z, M.casa.yaw); verFig(pr, true); return true;
          }
        }
        return true;
      }
      /* anda: te sigue unos segundos, luego regresa a su lugar */
      var deCasa = Math.hypot(M.x - M.casa.x, M.z - M.casa.z), meta;
      if (M.sigue && ahora - M.sigue < 7000 && deCasa < 3 * K) meta = dP > 1.3 * K ? { x: p.x, z: p.z } : null;
      else { M.sigue = 0; meta = M.casa; }
      var vMeta = 0, yawMeta = M.yaw;
      if (meta) {
        var dx = meta.x - M.x, dz = meta.z - M.z, d = Math.hypot(dx, dz);
        if (d > 0.04 * K) { yawMeta = Math.atan2(dx, dz); vMeta = Math.min(1.35 * K, Math.sqrt(2 * 3 * K * d)); }   /* frena al llegar */
        else if (meta === M.casa) { yawMeta = M.casa.yaw; }
      }
      var dg = Math.atan2(Math.sin(yawMeta - M.yaw), Math.cos(yawMeta - M.yaw));
      M.yaw += Math.max(-5 * s, Math.min(5 * s, dg * (1 - Math.exp(-8 * s))));
      if (Math.abs(dg) > 1.2) vMeta *= 0.3;                     /* gira antes de arrancar */
      var dv = vMeta - M.v; M.v += Math.max(-4 * K * s, Math.min(3 * K * s, dv));
      if (M.v > 0.001) {
        var nx = M.x + Math.sin(M.yaw) * M.v * s, nz = M.z + Math.cos(M.yaw) * M.v * s;
        if (R && !pasoLibre(R.idx(nx, nz), R, 0.3)) { M.v = 0; M.sigue = 0; }   /* algo enfrente: ya no sigue, regresa */
        else { M.x = nx; M.z = nz; }
      }
      f.anda = f.anda0 || (f.anda0 = f.anda);
      escalarPaso(f, Math.min(1, M.v / (1.0 * K)));
      moverFig(f, M.x, M.z, M.yaw);
      /* llegó a su lugar, ya de frente como estaba: se echa */
      if (!M.sigue && Math.hypot(M.x - M.casa.x, M.z - M.casa.z) < 0.05 * K && M.v < 0.05 * K && Math.abs(Math.atan2(Math.sin(M.casa.yaw - M.yaw), Math.cos(M.casa.yaw - M.yaw))) < 0.1) {
        M.x = M.casa.x; M.z = M.casa.z; M.yaw = M.casa.yaw; moverFig(f, M.x, M.z, M.yaw); M.est = 'echa'; M.k = 0;
      }
      return true;
    }

    /* ---------- 6. PALOMAS: picotean en el patio y salen volando si te acercas (una sola llamada de dibujo) ---------- */
    function geoUnir(lista) {
      var pos = [], nor = [];
      lista.forEach(function (g) { g = g.index ? g.toNonIndexed() : g; pos.push.apply(pos, g.attributes.position.array); nor.push.apply(nor, g.attributes.normal.array); });
      var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      return G;
    }
    function geoAlas(ancho, largo) {
      var a = ancho, l = largo, P = [0, 0, l * 0.35, -a, 0, l * 0.1, -a * 0.75, 0, -l * 0.5, 0, 0, l * 0.35, -a * 0.75, 0, -l * 0.5, 0, 0, -l * 0.3,
        0, 0, l * 0.35, a * 0.75, 0, -l * 0.5, a, 0, l * 0.1, 0, 0, l * 0.35, 0, 0, -l * 0.3, a * 0.75, 0, -l * 0.5];
      var G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); G.computeVertexNormals(); return G;
    }
    /* dic. 2026: PALOMAS DE VERDAD.
       · Cuerpo de paloma: pecho abultado, cabeza chica con pico, cuello tornasol (verde y morado), ojo, cola en abanico
         con su franja oscura, patas rosadas y alas grises con las dos barras oscuras y las puntas negras. Cada ala gira
         desde el hombro: plegadas sobre el lomo en el suelo y aleteando de verdad al volar.
       · En el suelo caminan a pasitos (no brincos) moviendo la cabeza adelante y atrás, y picotean.
       · Solo bajan donde hay CIELO ABIERTO arriba y espacio alrededor (lejos de muros, aleros, árboles y macetas).
       · Al espantarse despegan hacia arriba por ese hueco de cielo (así nunca atraviesan nada), suben más alto que el
         techo, dan vueltas juntas un rato como parvada y luego se alejan hasta perderse de vista. */
    function geoColor(partes) {
      var pos = [], nor = [], col = [];
      partes.forEach(function (pt) {
        var g = pt.g.index ? pt.g.toNonIndexed() : pt.g, n = g.attributes.position.count, c = new THREE.Color(pt.c);
        pos.push.apply(pos, g.attributes.position.array); nor.push.apply(nor, g.attributes.normal.array);
        for (var i = 0; i < n; i++) col.push(c.r, c.g, c.b);
      });
      var G = new THREE.BufferGeometry();
      G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      return G;
    }
    function esfera(r, x, y, z, sx, sy, sz, seg) { var g = new THREE.SphereGeometry(r, seg || 8, Math.max(4, (seg || 8) - 2)); g.scale(sx || 1, sy || 1, sz || 1); g.translate(x, y, z); return g; }
    function cuerpoPaloma() {
      var cola = new THREE.CylinderGeometry(0.075, 0.03, 0.17, 6, 1); cola.scale(1, 1, 0.22); cola.rotateX(Math.PI / 2 + 0.25); cola.translate(0, 0.115, -0.2);
      var banda = new THREE.CylinderGeometry(0.078, 0.074, 0.035, 6, 1); banda.scale(1, 1, 0.26); banda.rotateX(Math.PI / 2 + 0.25); banda.translate(0, 0.095, -0.275);
      var pico = new THREE.ConeGeometry(0.012, 0.045, 5); pico.rotateX(Math.PI / 2); pico.translate(0, 0.235, 0.215);
      var partes = [
        { g: esfera(0.1, 0, 0.12, 0, 0.82, 0.78, 1.35, 10), c: '#8f96a3' },                 /* cuerpo */
        { g: esfera(0.085, 0, 0.14, 0.07, 0.9, 0.9, 0.9, 9), c: '#7f8794' },               /* pecho */
        { g: esfera(0.058, 0, 0.19, 0.11, 0.9, 1.05, 0.95, 8), c: '#5e7f6e' },             /* cuello tornasol (verde) */
        { g: esfera(0.05, 0, 0.17, 0.13, 1.0, 0.7, 0.8, 7), c: '#7a5f86' },                /* … y morado */
        { g: esfera(0.048, 0, 0.235, 0.165, 0.9, 0.9, 1.05, 8), c: '#6c7381' },            /* cabeza */
        { g: pico, c: '#d9cdb8' },
        { g: esfera(0.011, 0.033, 0.248, 0.185, 1, 1, 1, 5), c: '#c2571f' },              /* ojos */
        { g: esfera(0.011, -0.033, 0.248, 0.185, 1, 1, 1, 5), c: '#c2571f' },
        { g: cola, c: '#7b828f' }, { g: banda, c: '#34373e' },
        { g: esfera(0.014, 0.03, 0.03, 0.02, 1, 2.2, 1, 5), c: '#c86e6e' },               /* patas */
        { g: esfera(0.014, -0.03, 0.03, 0.02, 1, 2.2, 1, 5), c: '#c86e6e' }
      ];
      return geoColor(partes);
    }
    /* un ala, con el hombro en el origen y extendida hacia +x (la izquierda se refleja) */
    function alaPaloma(lado) {
      var S = new THREE.Shape();
      S.moveTo(0, 0.05); S.quadraticCurveTo(0.12, 0.08, 0.27, 0.0); S.lineTo(0.3, -0.05); S.quadraticCurveTo(0.17, -0.09, 0, -0.07); S.lineTo(0, 0.05);
      var g = new THREE.ShapeGeometry(S, 5); g.rotateX(Math.PI / 2);                     /* plana en XZ: x hacia afuera, z hacia el pico */
      var pos = g.attributes.position, col = [], gris = new THREE.Color('#9aa1ad'), barra = new THREE.Color('#4b4f58'), punta = new THREE.Color('#3a3d44');
      for (var i = 0; i < pos.count; i++) {
        var x = pos.getX(i), z = pos.getZ(i), c = gris;
        if (x > 0.22) c = punta; else if (x > 0.06 && x < 0.16 && (Math.abs(z + 0.02) < 0.012 || Math.abs(z + 0.045) < 0.01)) c = barra;
        col.push(c.r, c.g, c.b);
        if (lado < 0) pos.setX(i, -x);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
      return g;
    }
    var M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), E1 = new THREE.Euler(), S1 = new THREE.Vector3(), P1 = new THREE.Vector3(), HOMBRO = new THREE.Vector3();
    function armarPalomas(n) {
      var mc = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true }), ma = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide });
      var cu = sinRaycast(new THREE.InstancedMesh(cuerpoPaloma(), mc, n));
      var aD = sinRaycast(new THREE.InstancedMesh(alaPaloma(1), ma, n)), aI = sinRaycast(new THREE.InstancedMesh(alaPaloma(-1), ma, n));
      cu.name = 'museo-palomas'; aD.name = 'museo-palomas-ala-d'; aI.name = 'museo-palomas-ala-i';
      var tonos = ['#ffffff', '#e6e6ea', '#f4f0ea', '#d8dbe2', '#c9b9a8', '#ffffff', '#eeeeee', '#d0d4dc'];   /* cada una un poco distinta (una café) */
      for (var i = 0; i < n; i++) { var c = new THREE.Color(tonos[i % tonos.length]); cu.setColorAt(i, c); aD.setColorAt(i, c); aI.setColorAt(i, c); }
      [cu, aD, aI].forEach(function (m) { m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.count = 0; cot.raiz.add(m); });
      MOV.palomas = { cu: cu, aD: aD, aI: aI, n: n, aves: [], lugares: [], tLug: 0 };
    }
    function sueloPaloma(x, z) {
      var y = pisoEn(x, z); if (y == null) return null;
      var y0 = pisoReal(); return y > y0 + 0.6 * K ? null : y;
    }
    function quienEspanta(x, z, r) {
      var mejor = null, md = r;
      for (var i = 0; i < AG.lista.length; i++) { var a = AG.lista[i]; if (!a.activo || !a.f.m.visible) continue; var d = Math.hypot(a.x - x, a.z - z); if (d < md) { md = d; mejor = a; } }
      for (var j = 0; j < cot.figuras.length; j++) { var f = cot.figuras[j]; if (!f.anda || !f.m.visible) continue; var d2 = Math.hypot(f.x - x, f.z - z); if (d2 < md) { md = d2; mejor = f; } }
      return mejor;
    }
    function alturaVuelo() { var b = cajaEdificio(); return (b ? b.max.y : pisoReal() + 6 * K) + 3 * K; }
    /* lugar para bajar: patio con cielo abierto arriba (hasta más alto que el techo) y nada pegado alrededor */
    function lugaresPalomas(P) {
      var b = cajaEdificio(); if (!b) return;
      var R = rej(), techo = alturaVuelo(), t0 = performance.now();
      for (var t = 0; t < 10 && P.lugares.length < 12 && performance.now() - t0 < 3; t++) {
        var x = b.min.x - 5 * K + Math.random() * (b.max.x - b.min.x + 10 * K), z = b.min.z - 5 * K + Math.random() * (b.max.z - b.min.z + 10 * K);
        if (!afueraValido(x, z, 0.7 * K) || enJardin(x, z, 0.8 * K)) continue;
        if (R) { var ic = R.idx(x, z); if (ic >= 0 && (R.rej.lleno[ic] || R.rej.dm[ic] < 1.3 * K)) continue; }    /* lejos de muros y bardas */
        var y = sueloPaloma(x, z); if (y == null) continue;
        if (rayo(x, y + 0.3 * K, z, 0, 1, 0, techo - y + 2 * K)) continue;                                         /* sin alero ni árbol encima */
        var libre = true;
        for (var q = 0; q < 6 && libre; q++) { var an = q / 6 * 6.2832; if (rayo(x, y + 0.25 * K, z, Math.sin(an), 0, Math.cos(an), 0.9 * K)) libre = false; }
        if (!libre) continue;
        if (P.lugares.some(function (L) { return Math.hypot(L.x - x, L.z - z) < 2.5 * K; })) continue;
        P.lugares.push({ x: x, z: z, y: y });
      }
    }
    function volar(P, a, de, ahora) {
      if (a.est === 'despega' || a.est === 'ronda' || a.est === 'seva' || a.est === 'llega') return;
      a.est = 'despega'; a.tv = 0; a.y0 = a.y; a.yC = alturaVuelo() + (Math.random() - 0.5) * 1.5 * K;
      var huye = de ? Math.atan2(a.x - de.x, a.z - de.z) : Math.random() * 6.28;
      /* la parvada da vueltas sobre el lugar; cada una a su radio y su ritmo */
      a.cr = (2.6 + Math.random() * 2.4) * K; a.dir = P.dirParvada || (P.dirParvada = Math.random() < 0.5 ? 1 : -1);
      a.cx = a.x + Math.sin(huye) * a.cr; a.cz = a.z + Math.cos(huye) * a.cr; a.ca = Math.atan2(a.x - a.cx, a.z - a.cz);
      a.w = 0; a.tRonda = 5 + Math.random() * 5; a.yaw = huye;
      /* que la vuelta allá arriba no pase por un árbol alto o una torre: se revisa y, si estorba, más alto o más cerrada */
      for (var t = 0; t < 3; t++) {
        var choca = false;
        for (var q = 0; q < 12 && !choca; q++) {
          var a1 = q / 12 * 6.2832, a2 = (q + 1) / 12 * 6.2832, x1 = a.cx + Math.sin(a1) * a.cr, z1 = a.cz + Math.cos(a1) * a.cr, x2 = a.cx + Math.sin(a2) * a.cr, z2 = a.cz + Math.cos(a2) * a.cr;
          var L = Math.hypot(x2 - x1, z2 - z1); if (rayo(x1, a.yC, z1, x2 - x1, 0, z2 - z1, L)) choca = true;
        }
        if (!choca) break;
        a.yC += 2.5 * K; a.cr *= 0.8; a.cx = a.x + Math.sin(huye) * a.cr; a.cz = a.z + Math.cos(huye) * a.cr; a.ca = Math.atan2(a.x - a.cx, a.z - a.cz);
      }
      if (rayo(a.x, a.y + 0.3 * K, a.z, 0, 1, 0, a.yC - a.y)) a.yC = a.y + 2 * K;   /* (por si cambió algo arriba: no sube a través) */
      /* las que están cerca también se van (un instante después) */
      P.aves.forEach(function (b) { if (b !== a && b.est === 'suelo' && Math.hypot(b.x - a.x, b.z - a.z) < 3 * K && !b.tarde) b.tarde = ahora + 120 + Math.random() * 450; });
    }
    function cuadroPalomas(s, p, ahora, cuantas, ver) {
      var P = MOV.palomas; if (!P) return false;
      if (P.lugares.length < 3) { if (ahora > P.tLug) { lugaresPalomas(P); P.tLug = ahora + 1500; } return false; }
      while (P.aves.length < cuantas) P.aves.push({ est: 'fuera', vuelve: ahora + Math.random() * 4000, fase: Math.random() * 10 });
      var k = 0, mov = false, techoAlto = alturaVuelo();
      P.aves.forEach(function (a, i) {
        if (i >= cuantas || !ver) return;
        if (a.est === 'fuera') {
          if (ahora < a.vuelve) return;
          /* dic. 2026: REGRESAN VOLANDO. De preferencia a donde estaban; llegan desde lejos por encima del techo,
             bajan derecho por su hueco de cielo, aletean para frenar y se posan (nunca aparecen de la nada) */
          var L = a.L && P.lugares.indexOf(a.L) >= 0 && Math.random() < 0.75 ? a.L : P.lugares[Math.floor(Math.random() * P.lugares.length)];
          if ((p && Math.hypot(L.x - p.x, L.z - p.z) < 7 * K) || quienEspanta(L.x, L.z, 3 * K)) { a.vuelve = ahora + 3000; return; }
          var tx = L.x + (Math.random() - 0.5) * 0.8 * K, tz = L.z + (Math.random() - 0.5) * 0.8 * K, ty = sueloPaloma(tx, tz);
          if (ty == null || Math.abs(ty - L.y) > 0.3 * K) { tx = L.x; tz = L.z; ty = L.y; }
          var b = cajaEdificio(), cx0 = b ? (b.min.x + b.max.x) / 2 : tx, cz0 = b ? (b.min.z + b.max.z) / 2 : tz;
          var ang = Math.atan2(tx - cx0, tz - cz0) + (Math.random() - 0.5) * 1.2, lejos = 34 * K, alto = alturaVuelo() + Math.random() * 1.5 * K;
          /* el tramo por lo alto no debe cruzar nada (árbol alto, torre): si estorba, más alto */
          for (var t2 = 0; t2 < 3 && rayo(tx + Math.sin(ang) * lejos, alto, tz + Math.cos(ang) * lejos, -Math.sin(ang), 0, -Math.cos(ang), lejos); t2++) alto += 2.5 * K;
          if (rayo(tx, ty + 0.3 * K, tz, 0, 1, 0, alto - ty)) { a.vuelve = ahora + 5000; return; }   /* su hueco de cielo ya no está libre */
          a.L = L; a.est = 'llega'; a.dest = { x: tx, z: tz, y: ty };
          a.x = tx + Math.sin(ang) * lejos; a.z = tz + Math.cos(ang) * lejos; a.y = alto;
          a.yaw = ang + Math.PI; a.tv = 0; a.esc = 0; a.pliegue = 0; a.meta = null; a.tarde = 0; a.alabeo = 0;
        }
        if (a.est === 'llega') {                            /* por lo alto hacia su lugar (aparece pequeñita, a lo lejos) */
          a.tv += s; a.esc = Math.min(1, a.tv / 1.5);
          var dx0 = a.dest.x - a.x, dz0 = a.dest.z - a.z, dh = Math.hypot(dx0, dz0);
          girarHacia(a, Math.atan2(dx0, dz0), s, 3);
          var vh = Math.min(dh, (dh > 4 * K ? 3.4 : 1.2 + dh / (4 * K) * 2.2) * K * s);   /* frena al acercarse */
          if (dh > 1e-4) { a.x += dx0 / dh * vh; a.z += dz0 / dh * vh; }
          if (p && Math.hypot(a.dest.x - p.x, a.dest.z - p.z) < 5 * K) { a.est = 'seva'; a.tv = 2.2; a.cx = a.dest.x; a.cz = a.dest.z; a.cr = dh + 1; a.ca = Math.atan2(a.x - a.cx, a.z - a.cz); a.w = 1; a.dir = 1; }   /* llegaste tú: mejor se va */
          else if (dh < 0.08 * K) { a.est = 'baja'; a.x = a.dest.x; a.z = a.dest.z; a.tv = 0; }
        }
        if (a.est === 'baja') {                             /* baja derecho por su hueco de cielo, frenando con las alas */
          a.tv += s;
          var falta = a.y - a.dest.y, vb = Math.max(0.5 * K, Math.min(2.6 * K, falta * 1.3));
          a.y = Math.max(a.dest.y, a.y - vb * s);
          if ((p && Math.hypot(a.x - p.x, a.z - p.z) < 3 * K) || quienEspanta(a.x, a.z, 2.2 * K)) { a.est = 'suelo'; volar(P, a, p, ahora); }   /* alguien se acercó: se vuelve a ir */
          else if (falta <= 0.01 * K) { a.est = 'suelo'; a.y = a.dest.y; a.t = 0; a.alabeo = 0; }   /* se posa y pliega las alas */
        }
        if (a.est === 'suelo') {
          a.t += s;
          var dP = p ? Math.hypot(a.x - p.x, a.z - p.z) : 99 * K, otro = dP < 3 * K ? null : quienEspanta(a.x, a.z, 2.2 * K);
          if (dP < 3 * K || otro || MOV.susto > ahora || (a.tarde && ahora > a.tarde)) volar(P, a, dP < 3 * K ? p : otro, ahora);
          else {
            /* camina a pasitos alrededor de su lugar (sin alejarse de su hueco de cielo) */
            if (!a.meta && a.t > 1.5 + (i % 3) * 0.7) {
              a.t = 0;
              var an = Math.random() * 6.28, r = Math.random() * 0.7 * K, nx = a.L.x + Math.sin(an) * r, nz = a.L.z + Math.cos(an) * r, ny = sueloPaloma(nx, nz);
              if (ny != null && Math.abs(ny - a.y) < 0.2 * K) a.meta = { x: nx, z: nz, y: ny };
            }
            if (a.meta) {
              var dx = a.meta.x - a.x, dz = a.meta.z - a.z, d = Math.hypot(dx, dz);
              girarHacia(a, Math.atan2(dx, dz), s, 6);
              if (d < 0.02 * K) a.meta = null;
              else { var v = Math.min(d, 0.32 * K * s); a.x += dx / d * v; a.z += dz / d * v; a.y += (a.meta.y - a.y) * Math.min(1, s * 6); a.paso = (a.paso || 0) + v / (0.05 * K); }
            }
          }
        }
        if (a.est === 'despega') {                          /* sube por su hueco de cielo, casi derecho */
          a.tv += s; a.pliegue = Math.max(0, a.pliegue - s * 5);
          var subir = (2.2 + a.tv * 2.4) * K * s; a.y = Math.min(a.yC, a.y + subir);
          if (a.y > techoAlto - 2.5 * K) a.w = Math.min(1, a.w + s * 0.8);   /* ya por encima del techo: empieza a girar */
          if (a.y >= a.yC - 0.05 * K) { a.est = 'ronda'; a.tv = 0; }
        }
        if (a.est === 'despega' || a.est === 'ronda' || a.est === 'seva') {
          if (a.est === 'ronda') { a.tv += s; a.w = Math.min(1, a.w + s * 0.8); if (a.tv > a.tRonda) { a.est = 'seva'; a.tv = 0; } }
          var vAng = a.w * (3.2 * K / a.cr) * a.dir;            /* ~1.6 m/s alrededor */
          a.ca += vAng * s;
          if (a.est === 'seva') {                           /* se aleja del edificio, subiendo, hasta perderse */
            a.tv += s; a.cr += (2.5 + a.tv * 2.5) * K * s; a.y += 0.9 * K * s;
            a.esc = Math.max(0, 1 - Math.max(0, a.tv - 2.2) / 1.6);
            if (a.esc <= 0) { a.est = 'fuera'; a.vuelve = ahora + 25000 + Math.random() * 30000; return; }
          }
          var nx2 = a.cx + Math.sin(a.ca) * a.cr, nz2 = a.cz + Math.cos(a.ca) * a.cr;
          if (a.w > 0.02) { var tx = nx2 - a.x, tz = nz2 - a.z; if (Math.hypot(tx, tz) > 1e-4) girarHacia(a, Math.atan2(tx, tz), s, 4); a.x += (nx2 - a.x) * Math.min(1, s * 3 * a.w); a.z += (nz2 - a.z) * Math.min(1, s * 3 * a.w); }
          a.alabeo = -vAng * 0.35;
        }
        /* ---- dibujar: cuerpo y las dos alas desde sus hombros ---- */
        var enSuelo = a.est === 'suelo';
        var cabeceo = enSuelo ? (a.meta ? Math.sin(a.paso * 3.1) * 0.12 : Math.max(0, Math.sin(a.t * 5.5 + a.fase)) * 0.42) : (a.est === 'despega' ? -0.5 : a.est === 'baja' ? -0.45 : -0.08);
        E1.set(cabeceo, a.yaw, enSuelo ? 0 : (a.alabeo || 0), 'YXZ'); Q1.setFromEuler(E1);
        P1.set(a.x, a.y, a.z); S1.setScalar(K * 1.08 * (0.92 + (i % 3) * 0.06) * (a.esc == null ? 1 : a.esc));
        M4.compose(P1, Q1, S1); P.cu.setMatrixAt(k, M4);
        /* ala: plegada sobre el lomo (en el suelo) o aleteando (al volar, más rápido al despegar) */
        var planea = (a.est === 'ronda' || a.est === 'llega') && Math.sin(ahora / 900 + a.fase) > 0.55;
        var fr = a.est === 'despega' || a.est === 'baja' ? 16 : 10, aleteo = enSuelo ? 0 : Math.sin(ahora / 1000 * fr + a.fase) * (planea ? 0.15 : 0.95);
        var pl = a.pliegue == null ? 1 : a.pliegue;
        [[P.aD, 1], [P.aI, -1]].forEach(function (w) {
          var ld = w[1];
          E1.set(0, ld * 1.32 * pl, ld * (aleteo * (1 - pl) + 0.12 * pl), 'YZX'); Q2.setFromEuler(E1);
          HOMBRO.set(ld * 0.045, 0.175, 0.04);
          M5.compose(HOMBRO, Q2, S1.set(1, 1, 1)); M5.premultiply(M4);
          w[0].setMatrixAt(k, M5);
        });
        if (!enSuelo) a.pliegue = Math.max(0, (a.pliegue || 0) - s * 5); else a.pliegue = Math.min(1, (a.pliegue == null ? 1 : a.pliegue) + s * 3);
        k++; mov = true;
      });
      P.cu.count = P.aD.count = P.aI.count = k;
      if (mov) { P.cu.instanceMatrix.needsUpdate = true; P.aD.instanceMatrix.needsUpdate = true; P.aI.instanceMatrix.needsUpdate = true; }
      return mov;
    }
    function girarHacia(a, meta, s, vel) { var d = Math.atan2(Math.sin(meta - a.yaw), Math.cos(meta - a.yaw)), mx = vel * s; a.yaw += d > mx ? mx : d < -mx ? -mx : d * (1 - Math.exp(-8 * s)); }

    /* ---------- 7. MARIPOSAS sobre los jardines (de día, sin lluvia) ---------- */
    function armarMariposas(n) {
      enJardin(0, 0, 0);
      var anclas = (cajasJardin || []).map(function (b) { return { x: (b.min.x + b.max.x) / 2, z: (b.min.z + b.max.z) / 2, y: b.max.y, rx: Math.max(0.4 * K, (b.max.x - b.min.x) / 2), rz: Math.max(0.4 * K, (b.max.z - b.min.z) / 2) }; });
      if (!anclas.length) return;
      var m = sinRaycast(new THREE.InstancedMesh(geoAlas(0.09, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide }), n));
      m.name = 'museo-mariposas'; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      var tonos = ['#f2c14e', '#f7f3e8', '#e07a3f', '#9cc5e8', '#f2c14e', '#d9604c'];
      var M = [];
      for (var i = 0; i < n; i++) { m.setColorAt(i, new THREE.Color(tonos[i % tonos.length])); M.push({ a: anclas[i % anclas.length], f: Math.random() * 10, w: 0.35 + Math.random() * 0.3 }); }
      m.count = 0; cot.raiz.add(m);
      MOV.mariposas = { m: m, M: M };
    }
    function cuadroMariposas(s, p, cuantas, ver) {
      var B = MOV.mariposas; if (!B) return false;
      if (!ver) { B.m.count = 0; return false; }
      var k = 0;
      B.M.forEach(function (b, i) {
        if (i >= cuantas) return;
        if (p && Math.hypot(b.a.x - p.x, b.a.z - p.z) > 25 * K) return;
        b.f += s; var t = b.f * b.w;
        var x = b.a.x + Math.sin(t * 1.3 + i) * b.a.rx * 0.9, z = b.a.z + Math.sin(t * 0.9 + i * 2.1) * b.a.rz * 0.9;
        var y = b.a.y + (0.35 + 0.25 * Math.sin(t * 2.3 + i)) * K;
        var yaw = Math.atan2(Math.cos(t * 1.3 + i) * 1.3 * b.a.rx, Math.cos(t * 0.9 + i * 2.1) * 0.9 * b.a.rz);
        E1.set(0, yaw, 0); Q1.setFromEuler(E1); P1.set(x, y, z);
        S1.set(K * (0.12 + 0.88 * Math.abs(Math.cos(b.f * 17 + i))), K, K);
        M4.compose(P1, Q1, S1); B.m.setMatrixAt(k++, M4);
      });
      B.m.count = k; if (k) B.m.instanceMatrix.needsUpdate = true;
      return k > 0;
    }

    /* ---------- 8. SILUETAS que pasan por fuera de las ventanas (solo alta, de día, cuando estás adentro viendo) ---------- */
    function ventanasAfuera() {
      if (MOV.vent) return MOV.vent;
      var H = null; try { H = window.VentanasMuseo && VentanasMuseo.huecos(); } catch (e) {}
      if (!H || !H.length) return null;
      var mod = document.getElementById('museo-modelo'); if (!mod || !mod.object3D) return null;
      mod.object3D.updateMatrixWorld(true);
      var L = [];
      H.forEach(function (h) {
        if (h.tipo === 'puerta' || h.alto < 0.5) return;
        var c = new THREE.Vector3().fromArray(h.centro), n = new THREE.Vector3().fromArray(h.normal);
        mod.object3D.localToWorld(c); n.transformDirection(mod.object3D.matrixWorld); n.y = 0; if (n.lengthSq() < 1e-4) return; n.normalize();
        var dist = 2.2 * K, sg = 0;
        if (abierto(c.x + n.x * dist, c.z + n.z * dist) && !abierto(c.x - n.x * dist, c.z - n.z * dist)) sg = 1;
        else if (abierto(c.x - n.x * dist, c.z - n.z * dist) && !abierto(c.x + n.x * dist, c.z + n.z * dist)) sg = -1;
        if (!sg) return;
        n.multiplyScalar(sg);
        var ux = -n.z, uz = n.x, ok = true, L0 = 2.6 * K;
        for (var t = -1; t <= 1 && ok; t += 0.5) { var x = c.x + n.x * dist + ux * L0 * t, z = c.z + n.z * dist + uz * L0 * t; if (!abierto(x, z) || enJardin(x, z, 0.2 * K)) ok = false; }
        if (ok) L.push({ c: c, n: n, ux: ux, uz: uz, dist: dist, L: L0 });
      });
      MOV.vent = L; return L;
    }
    function armarSilueta() {
      var S = new THREE.Shape();
      S.moveTo(-0.2, 0); S.lineTo(-0.17, 0.85); S.lineTo(-0.23, 1.35); S.quadraticCurveTo(0, 1.5, 0.23, 1.35); S.lineTo(0.17, 0.85); S.lineTo(0.2, 0); S.lineTo(-0.2, 0);
      var cab = new THREE.Shape(); cab.absarc(0, 1.6, 0.12, 0, Math.PI * 2, false);
      var g = new THREE.ShapeGeometry([S, cab], 6);
      var m = sinRaycast(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x1b1712, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
      m.name = 'museo-silueta-ventana'; m.visible = false; m.renderOrder = 2; cot.raiz.add(m);
      MOV.silueta = { m: m, activo: null };
    }
    function cuadroSilueta(s, p, ahora, puede, cam) {
      var Sl = MOV.silueta; if (!Sl) return false;
      if (!Sl.activo) {
        Sl.m.visible = false;
        if (!puede || ahora < MOV.tSil || !p || !cam) return false;
        MOV.tSil = ahora + 4000;
        var V = ventanasAfuera(); if (!V || !V.length || (mapa && abierto(p.x, p.z))) return false;
        var mejor = null;
        V.forEach(function (v) {
          var dx = v.c.x - p.x, dz = v.c.z - p.z, d = Math.hypot(dx, dz);
          if (d < 3 * K || d > 14 * K) return;
          if ((dx * V4.x + dz * V4.z) / d < 0.75) return;                 /* tienes que estar viendo hacia esa ventana */
          if (dx * v.n.x + dz * v.n.z < 0) return;                         /* y estar del lado de adentro */
          if (!mejor || d < mejor.d) mejor = { v: v, d: d };
        });
        if (!mejor) return false;
        Sl.activo = { v: mejor.v, t: 0, dir: Math.random() < 0.5 ? 1 : -1, dur: 5 + Math.random() * 2 };
        MOV.tSil = ahora + 40000 + Math.random() * 40000;
        Sl.m.scale.setScalar(K * (0.95 + Math.random() * 0.12));
      }
      var A = Sl.activo, v = A.v; A.t += s;
      var u = (A.t / A.dur) * 2 - 1, fd = Math.min(1, (1 - Math.abs(u)) * 5);
      var x = v.c.x + v.n.x * v.dist + v.ux * v.L * u * A.dir, z = v.c.z + v.n.z * v.dist + v.uz * v.L * u * A.dir;
      Sl.m.position.set(x, PISO + Math.abs(Math.sin(A.t * 6)) * 0.025 * K, z);
      Sl.m.rotation.set(0, Math.atan2(v.n.x, v.n.z), 0);
      Sl.m.material.opacity = 0.72 * fd; Sl.m.visible = true;
      if (A.t >= A.dur) { Sl.activo = null; Sl.m.visible = false; }
      return true;
    }

    /* ---------- 9. TELAS que se mecen con el viento (cortinas, papel picado, mantas, pendones del modelo) ---------- */
    var TELA_RE = /cortina|manta|papel.?picado|picado|pendon|pend[oó]n|liston|list[oó]n|bandera|lona|toldo|_ropa|ropa_/i;
    function prepararTelas() {
      if (MOV.telas) return;
      MOV.telas = { uA: { value: 0 }, n: 0 };
      var mod = document.getElementById('museo-modelo'); if (!mod || !mod.object3D) return;
      var porMat = new Map(), otros = new Set();
      mod.object3D.updateMatrixWorld(true);
      mod.object3D.traverse(function (o) {
        if (!o.isMesh || !o.material) return;
        var mats = Array.isArray(o.material) ? o.material : [o.material];
        if (o.isInstancedMesh || mats.length > 1) { mats.forEach(function (m) { otros.add(m); }); return; }
        var mat = mats[0], ud = mat.userData;
        /* el edificio ya juntado guarda en el material los nombres de sus piezas: se mueve solo si TODAS son telas
           (por nombre de la pieza; el nombre del material no basta: «Manta_mamparas» es la tela de una mampara rígida) */
        var noms = ud.mmMallas && ud.mmMallas.length ? ud.mmMallas : [((o.name || '') + ' ' + ((o.parent && o.parent.name) || '')).trim()];
        if (!noms.every(function (n) { return TELA_RE.test(n); })) { otros.add(mat); return; }
        var y0 = ud.mmY0, y1 = ud.mmY1;
        if (y0 == null || !isFinite(y0)) { var bx = new THREE.Box3().setFromObject(o); if (bx.isEmpty()) return; y0 = bx.min.y; y1 = bx.max.y; }
        var e = porMat.get(mat) || { y0: Infinity, y1: -Infinity };
        e.y0 = Math.min(e.y0, y0); e.y1 = Math.max(e.y1, y1); porMat.set(mat, e);
      });
      otros.forEach(function (m) { porMat.delete(m); });        /* un material que también usa un muro no se toca (se movería el muro) */
      porMat.forEach(function (e, mat) {
        if (mat.userData.telaMovida) return; mat.userData.telaMovida = true;
        var uY = { value: new THREE.Vector2(e.y0, Math.max(e.y1, e.y0 + 1e-3)) }, prev = mat.onBeforeCompile;
        mat.onBeforeCompile = function (sh, r) {
          if (prev) prev.call(this, sh, r);
          sh.uniforms.uTelaT = VIENTO.uT; sh.uniforms.uTelaF = VIENTO.uF; sh.uniforms.uTelaA = MOV.telas.uA; sh.uniforms.uTelaY = uY;
          sh.vertexShader = 'uniform float uTelaT, uTelaF, uTelaA; uniform vec2 uTelaY;\n' + sh.vertexShader.replace('#include <begin_vertex>',
            '#include <begin_vertex>\n  { float wyT = (modelMatrix * vec4(position, 1.0)).y; float hT = clamp((uTelaY.y - wyT) / (uTelaY.y - uTelaY.x), 0.0, 1.0); hT *= hT;\n' +
            '    float fT = uTelaA * (0.35 + 0.65 * uTelaF) * (uTelaY.y - uTelaY.x);\n' +
            '    transformed.x += sin(uTelaT * 1.7 + position.y * 3.1 + position.z * 1.3) * 0.045 * fT * hT;\n' +
            '    transformed.z += sin(uTelaT * 2.3 + position.x * 2.7) * 0.03 * fT * hT; }');
        };
        var k0 = mat.customProgramCacheKey ? mat.customProgramCacheKey.bind(mat) : null;
        mat.customProgramCacheKey = function () { return (k0 ? k0() : '') + '|tela'; };
        mat.needsUpdate = true; MOV.telas.n++;
      });
      if (MOV.telas.n) console.info('[Sala 3D] Telas que se mecen: ' + MOV.telas.n + ' material(es)');
    }

    /* ---------- reparto según la calidad y el momento ---------- */
    function armarMov() {
      if (MOV.hecho || !rej() || !(Museo.obras || []).length || !cot.raiz) return;
      MOV.hecho = true;
      try { armarPaseantes(N_PASEO); } catch (e) { console.warn('[Sala 3D] paseantes', e); }
      try { armarPalomas(8); } catch (e) { console.warn('[Sala 3D] palomas', e); }
      try { armarMariposas(6); } catch (e) { console.warn('[Sala 3D] mariposas', e); }
      try { armarSilueta(); } catch (e) { console.warn('[Sala 3D] silueta', e); }
      try { prepararTelas(); } catch (e) { console.warn('[Sala 3D] telas', e); }
      MOV.listoNinos = false;
      console.info('[Sala 3D] Museo en movimiento: ' + MOV.paseantes.length + ' paseantes · ' + MOV.sentados.length + ' en bancas · ' + puntosDeObras().length + ' lugares para ver obras');
    }
    /* revisa de a poco (unas cientos de casillas cada vez) contra los choques, para que buscar un camino nunca dé tirones */
    function calentarChoques() {
      var R = rej(); if (!R || !colisiones()) return;
      var rj = R.rej; if (memoChoque.length !== rj.N) { memoChoque = new Int8Array(rj.N); MOV.alto = new Float32Array(rj.N); MOV.memoI = 0; }
      var i = MOV.memoI || 0, hechas = 0, t0 = performance.now();
      while (i < rj.N && hechas < 250 && performance.now() - t0 < 3) {
        if (!memoChoque[i] && !rj.lleno[i] && rj.dm[i] >= 0.45 * K) { pasoLibre(i, R); hechas++; }   /* adentro y afuera (los niños andan por el patio) */
        i++;
      }
      MOV.memoI = i;
    }
    /* dic. 2026: además se calienta en los ratos libres del navegador (sin quitarle tiempo a los cuadros) */
    function calentarEnOcio() {
      if (MOV.ocioCal || typeof requestIdleCallback !== 'function') return;
      MOV.ocioCal = true;
      var paso = function (dl) {
        var R = rej();
        if (!R || !colisiones() || !nivelMov()) { MOV.ocioCal = false; return; }
        var rj = R.rej; if (memoChoque.length !== rj.N) { memoChoque = new Int8Array(rj.N); MOV.alto = new Float32Array(rj.N); MOV.memoI = 0; }
        var i = MOV.memoI || 0, t0 = performance.now();
        while (i < rj.N && dl.timeRemaining() > 2 && performance.now() - t0 < 2.5) {   /* poquito cada vez (~2.5 ms) */ if (!memoChoque[i] && !rj.lleno[i] && rj.dm[i] >= 0.45 * K) pasoLibre(i, R); i++; }
        MOV.memoI = i;
        if (i < rj.N) setTimeout(function () { requestIdleCallback(paso, { timeout: 3000 }); }, 120); else MOV.ocioCal = false;   /* con pausas entre ratos */
      };
      requestIdleCallback(paso, { timeout: 2000 });
    }
    function revisarMov(p) {
      var n = nivelMov(); MOV.nivel = n;
      limpiarBusquedas();
      if (n && (MOV.memoI || 0) < ((rej() || {}).rej || {}).N) try { calentarChoques(); calentarEnOcio(); } catch (e) {}
      if (n && !MOV.hecho) armarMov();
      if (!MOV.hecho) return;
      /* ronda de afuera: se prepara de a poco; luego el panadero y la señora del cántaro ya solo andan por ahí */
      if (on('genteEpoca') || on('gentePasa')) { try { prepararRonda(); armarRonda(); } catch (e) { if (DEPURAR) console.warn('[Sala 3D] ronda', e); } }
      if (MOV.rondaAg) {
        var hR = horaVida(), porHora = CONFIG.rutinasPorHora !== false, llueve = (clima.lluvia || 0) > 0.2, puede = Gama.alMenos('media') && animan();
        MOV.rondaPermite = {
          panadero: puede && on('genteEpoca') && !llueve && (!porHora || tocaPanadero()),
          cantaro: puede && on('gentePasa') && !llueve && (!porHora || (hR >= 6 && hR < 11.5))
        };
      }
      var gruposNinos = !on('ninosJuegan') || n === 0 ? 0 : n === 2 ? 3 : 1;
      if (gruposNinos && (!MOV.ninos || MOV.ninos.length < gruposNinos) && (MOV.intNinos = (MOV.intNinos || 0) + 1) < 200) { try { armarNinos(gruposNinos); } catch (e) {} }   /* de a poco (máx. ~3 ms cada vez) */
      if (n && MOV.paseantes.length < N_PASEO) try { armarPaseantes(N_PASEO); } catch (e) {}          /* las obras llegan por zonas */
      if (n && MOV.sentados.length < 2 && bancas.length) try { armarSentados(2 - MOV.sentados.length); } catch (e) {}
      var fs = fase(), noche = fs === 'noche', lluvia = clima.tormenta || clima.lluvia > 0.3, h = horaVida();
      MOV.cuantos = {
        paseantes: !on('paseantes') ? 0 : n === 2 ? (noche ? 2 : N_PASEO) : n === 1 ? 2 : 0,   /* alta: 4 + 1 de paso · media: 2 */
        ninos: !on('ninosJuegan') || noche ? 0 : n === 2 ? (lluvia ? 1 : 3) : n === 1 ? (lluvia ? 0 : 1) : 0,   /* grupitos: alta 3 · media 1 */
        sentados: !on('gentePorBancas') ? 0 : n === 2 ? 2 : n === 1 ? 1 : 0,
        perro: n === 2 && on('perroSigue'),
        palomas: !on('palomas') || noche || lluvia ? 0 : n === 2 ? 8 : n === 1 ? 4 : 0,
        mariposas: !on('mariposas') || noche || lluvia ? 0 : n === 2 ? 6 : n === 1 ? 3 : 0,
        silueta: n === 2 && on('siluetasVentanas') && !noche && !lluvia,
        telas: !on('telasMueven') ? 0 : n === 2 ? 1 : n === 1 ? 0.5 : 0
      };
      var C = MOV.cuantos;
      MOV.paseantes.forEach(function (a, i) { a.activo = i < C.paseantes; if (!a.activo) verFig(a.f, false); });
      MOV.sentados.forEach(function (st, i) { st.fuera = i >= C.sentados || (st.b.jardin && (lluvia || noche)); if (st.fuera) verFig(st.f, false); });
      if (MOV.ninos) MOV.ninos.forEach(function (G, gi) { G.activo = gi < C.ninos; if (!G.activo) G.figs.forEach(function (f) { verFig(f, false); }); });
      if (MOV.telas) MOV.telas.uA.value = animan() ? C.telas : 0;
      if (!C.palomas && MOV.palomas) { MOV.palomas.cu.count = MOV.palomas.aD.count = MOV.palomas.aI.count = 0; }
      if (!C.mariposas && MOV.mariposas) MOV.mariposas.m.count = 0;
      if (!C.silueta && MOV.silueta) { MOV.silueta.activo = null; MOV.silueta.m.visible = false; }
      if (!C.perro && MOV.perro && cot.perro && MOV.perro.est !== 'echado') {   /* sin permiso para moverse: de vuelta echado en su lugar */
        var Mp = MOV.perro; Mp.sigue = 0; Mp.est = 'echado'; if (Mp.f) { verFig(Mp.f, false); Mp.f.m.scale.setScalar(K); Mp.f.m.updateMatrix(); }
        moverFig(cot.perro, Mp.casa.x, Mp.casa.z, Mp.casa.yaw); verFig(cot.perro, true);
      }
      /* el grupo de escuela: entre semana o no, de 8 a 14 h, de vez en cuando */
      if (n === 2 && on('grupoEscuela') && h >= 8 && h < 14 && !noche && (!MOV.escuela || !MOV.escuela.va) && performance.now() > MOV.tEscuela && p && Math.hypot(p.x, p.z) >= 0) {
        if (!MOV.tEscuela) MOV.tEscuela = performance.now() + 60000;
        else try { lanzarEscuela(p); } catch (e) { MOV.tEscuela = performance.now() + 120000; }
      }
      if (n !== 2 && MOV.escuela && MOV.escuela.va) { MOV.escuela.va = false; MOV.escuela.figs.forEach(function (f) { verFig(f, false); }); }
    }
    function cuadroMov(s, p, cam) {
      if (!MOV.hecho || !MOV.nivel || !MOV.cuantos) return false;
      PRES.enCuadro = true; PRES.fin = performance.now() + 5;
      try { return cuadroMovDentro(s, p, cam); } finally { PRES.enCuadro = false; }
    }
    function cuadroMovDentro(s, p, cam) {
      var C = MOV.cuantos, ahora = performance.now(), pedir = false, lejos = 30 * K;
      var cerca = function (f) { return !p || Math.hypot(p.x - f.x, p.z - f.z) < lejos; };
      if (cuadroAgentes(s, p, ahora)) pedir = true;
      if (MOV.sentados.length) { var vs = MOV.sentados.filter(function (st) { return !st.fuera; }); var gs = MOV.sentados; MOV.sentados = vs; try { if (cuadroSentados(s, p, cerca)) pedir = true; } finally { MOV.sentados = gs; } }
      if (C.perro && cuadroPerro(s, p, ahora)) pedir = true;
      var afueraCerca = !!(p && cajaEdificio());
      if (C.palomas && cuadroPalomas(s, p, ahora, C.palomas, afueraCerca)) pedir = true;
      if (C.mariposas && cuadroMariposas(s, p, C.mariposas, true)) pedir = true;
      if (cuadroSilueta(s, p, ahora, C.silueta, cam)) pedir = true;
      return pedir;
    }
    try { document.addEventListener('mm-trueno', function () { MOV.susto = performance.now() + 600; }); } catch (e) {}
    /* dic. 2026: para los visitantes-holograma de la sala: el mismo buscador de caminos (nunca atraviesa vitrinas) y
       dónde hay alguien de aquí parado o caminando (para no encimarse en la misma foto) */
    S3D.RutaSegura = function (ax, az, bx, bz) { try { return colisiones() ? rutaEntre(ax, az, bx, bz) : null; } catch (e) { return null; } };
    S3D.PuntoRuta = function (r, s) { return puntoRuta(r, s); };
    S3D.Movimiento = {
      ocupado: function (x, z, r) {
        var lista = [];
        AG.lista.forEach(function (a) { if (!a.activo) return; lista.push(a); if (a.destino) lista.push(a.destino); if (a.aqui && a.estado !== 'ir') lista.push(a.aqui); });
        return lista.some(function (q) { return Math.hypot(q.x - x, q.z - z) < (r || 1.3 * K) + (q.rr || 0); });
      }
    };
    function ocupadoHabitada(x, z, r) { try { var H = S3D.Habitada; return !!(H && H.ocupado && H.ocupado(x, z, r)); } catch (e) { return false; } }

    function revisarCotidiano(p) {
      if (!cot.raiz) return;
      var ocultar = sinAdornos() || Museo.enPortada;
      cot.raiz.visible = !ocultar;
      if (ocultar) { mostrarChipObj(null); pararEscoba(); return; }
      try { PE.movimiento(p); } catch (e) { console.warn('[Sala 3D] movimiento', e); }
      var ahora = performance.now(), lejos = 30 * K, fiesta = fase();
      cot.figuras.forEach(function (f) {
        if (f.fuera || f === cot.vendedor) return;
        if (f === cot.perro && MOV.perro && MOV.perro.est !== 'echado') return;    /* anda parado: la figura echada queda oculta */
        var ver = Math.hypot(p.x - f.x, p.z - f.z) < lejos && (f.tipo === 'gallina' || f.tipo === 'perro' || f.tipo === 'burro' ? on('animalesSala') : (f.tipo === 'vitrola' || f.tipo === 'coser' ? on('objetosSuenan') : on('genteEpoca')));
        if (f.m.visible !== ver) { f.m.visible = ver; if (f.sombra) f.sombra.visible = ver; actividad(200); }
      });
      if (cot.fijo) cot.fijo.visible = true;
      if (cot.uLuz) {
        var n = fiesta === 'noche' ? 1 : (fiesta === 'atardecer' || fiesta === 'amanecer') ? 0.62 : 0.15;
        if (clima.tormenta || clima.lluvia > 0.5) n = Math.min(1, n + 0.35);
        cot.uLuz.uNoche.value += (n - cot.uLuz.uNoche.value) * 0.3;
        cot.llamas.visible = cot.brillos.visible = on('velasNoche');
      }
      /* el perro levanta la cabeza si te acercas */
      if (cot.perro) cot.perro.alzarMeta = Math.hypot(p.x - cot.perro.x, p.z - cot.perro.z) < 3.2 * K ? 1 : 0;
      /* el calendario: aviso la primera vez que te acercas; se repinta si cambia el día */
      if (cot.calendario) {
        var c = cot.calendario;
        if (new Date().getDate() !== c.dia) { pintarCalendario(c, c.cv); c.tex.needsUpdate = true; actividad(200); }
      }
      revisarObjetos(p);
      revisarEscoba(p);
      try { revisarPueblo(); } catch (e) { if (DEPURAR) console.warn('[Vida] pueblo', e); }
      try { revisarVisitantesLejos(); } catch (e) {}
      if (cot.afuera && ahora > cot.tAfuera && !cot.afuera.va && on('gentePasa') && Gama.alMenos('media') && animan()) lanzarAfuera(p);
      if (cot.vendedor) revisarPanadero(p, ahora);
      /* con "Animaciones: pocas o nada" (o menos movimiento del sistema) nadie cruza caminando */
      if (!Gama.alMenos('media') || !on('genteEpoca') || !animan()) { var v = cot.vendedor; if (v && v.estado === 'camina') { v.estado = 'espera'; v.espera = ahora + 60000; v.m.visible = false; if (v.sombra) v.sombra.visible = false; } }
      if ((!Gama.alMenos('media') || !on('gentePasa') || !animan()) && cot.afuera && cot.afuera.va) { cot.afuera.va.s = cot.afuera.va.L; }
    }
    /* el viento real mueve el papel picado y los pirules (con animaciones completas; con "pocas", apenas) */
    function revisarViento() {
      var vmeta = !on('vientoMueve') || sinAdornos() ? 0 : anim() === 2 ? Math.min(0.8, 0.12 + (clima.viento || 2) / 10) : anim() === 1 ? 0.06 : 0;
      VIENTO.uF.value += (vmeta - VIENTO.uF.value) * 0.2;
    }
    /* RUTINAS SEGÚN LA HORA (dic. 2026): el panadero sale en la mañana (6–12) y al caer la tarde (17–19:30); la señora
       del cántaro va por agua temprano (6–11:30); el arriero con su burro pasa de 9 a 18:30; de noche nadie camina afuera.
       Con lluvia nadie sale a la calle. La hora es la real (o la de prueba con ?debug=1). */
    function horaVida() { try { return S3D.Vida && S3D.Vida.hora ? S3D.Vida.hora() : new Date().getHours(); } catch (e) { return 12; } }
    function tocaPanadero() { if (CONFIG.rutinasPorHora === false) return true; var h = horaVida(); return (h >= 6 && h < 12) || (h >= 17 && h < 19.5); }
    function quienAfuera() {
      var sinCantaro = !!(MOV.rondaAg && MOV.rondaAg.some(function (a) { return a.quien === 'cantaro'; }));   /* ella ya anda en la ronda */
      if (CONFIG.rutinasPorHora === false) return sinCantaro || Math.random() >= 0.55 ? 'arriero' : 'cantaro';
      var h = horaVida(), cant = h >= 6 && h < 11.5 && !sinCantaro, arr = h >= 9 && h < 18.5;
      if ((clima.lluvia || 0) > 0.2) return null;                         /* llueve: nadie sale */
      return cant && arr ? (Math.random() < 0.5 ? 'cantaro' : 'arriero') : cant ? 'cantaro' : arr ? 'arriero' : null;
    }
    function revisarPanadero(p, ahora) {
      var f = cot.vendedor;
      if (f.estado === 'ronda') return;                                   /* (anda en la ronda de afuera) */
      if (f.estado === 'espera' && ahora > f.espera && !tocaPanadero()) { f.espera = ahora + 60000; return; }   /* no es su hora */
      if (f.estado === 'espera' && ahora > f.espera && on('genteEpoca') && Gama.alMenos('media') && animan()) {
        /* sale por la puerta de un lado solo si no estás parado ahí mismo */
        /* si se topó con algo, antes de volver a salir recalcula su camino (ya con todo lo colisionable) */
        /* dic. 2026: el camino nuevo se busca DE A POCO entre sus dos puertas (antes era el cálculo grande de una vez:
           ~1 s de tirón cada vez que el panadero se topaba con algo). Mientras tanto espera adentro de su puerta */
        if (f.rehacer && !f.m.visible) {
          var pa = f.ruta.pts[0], pb = f.ruta.pts[f.ruta.pts.length - 1], nr = rutaEntre(pa[0], pa[1], pb[0], pb[1]);
          if (nr && nr.pendiente) { f.espera = ahora + 150; return; }
          f.rehacer = false;
          if (nr) { var vieja = f.ruta; f.ruta = { pts: nr.pts, largo: nr.largo, ida: vieja.ida, puertaA: vieja.puertaA, puertaB: vieja.puertaB }; f.dir = 1; }
        }
        var de = f.dir > 0 ? f.ruta.pts[0] : f.ruta.pts[f.ruta.pts.length - 1];
        /* ya está a la vista (pausa al fondo): sigue aunque estés cerca. Si va a aparecer en su puerta, no enfrente de ti */
        if (f.visibleEspera || Math.hypot(p.x - de[0], p.z - de[1]) > 4 * K) { f.visibleEspera = false; f.estado = 'camina'; if (!f.m.visible) f.s = f.dir > 0 ? 0 : f.ruta.largo; f.m.visible = true; if (f.sombra) f.sombra.visible = true; actividad(300); }
        else f.espera = ahora + 8000;
      }
    }
    function lanzarAfuera(p) {
      var A = cot.afuera, mejor = null, dm = 1e9;
      A.lineas.forEach(function (l) { var d = Math.hypot(p.x - l.puerta.x, p.z - l.puerta.z); if (d < dm) { dm = d; mejor = l; } });
      if (!mejor || dm > 22 * K) { cot.tAfuera = performance.now() + 15000; return; }
      var quien = quienAfuera(), dir = Math.random() < 0.5 ? 1 : -1;
      if (!quien) { cot.tAfuera = performance.now() + 60000; return; }
      A.va = { l: mejor, quien: quien, dir: dir, s: 0, L: Math.hypot(mejor.b[0] - mejor.a[0], mejor.b[1] - mejor.a[1]), vel: (quien === 'cantaro' ? 0.75 : 0.8) * K };
      var figs = quien === 'cantaro' ? [A.figs.cantaro] : [A.figs.arriero, A.figs.burro];
      figs.forEach(function (f) { f.m.visible = true; if (f.sombra) f.sombra.visible = true; });
      actividad(300);
    }

    /* ---------- cada cuadro: solo el reloj de las figuras y quien camina ---------- */
    function cuadroCotidiano(dt, cam) {
      if (!cot.raiz || !cot.raiz.visible) return false;
      var A = animan(), s = Math.min(dt, 100) / 1000, pedir = false, p = pos();   /* al volver de otra pestaña dt es enorme: nadie se teletransporta */
      if (cot.uLuz && A) cot.uLuz.uT.value += s;
      if (cot.uVapor && A) cot.uVapor.uT.value += s;
      if (cam && p) { cam.getWorldDirection(V4); }
      var EV = S3D.EnVista;
      for (var i = 0; i < cot.figuras.length; i++) {
        var f = cot.figuras[i];
        if (!f.m.visible) continue;
        if (A && f.mueve) {
          if (EV && !EV.objeto(f.m, 60 * K)) continue;        /* no la ves (o está muy lejos): se queda quieta hasta que voltees */
          if (!f.anda) f.u.t.value += s;                       /* los que caminan llevan el paso en moverFig */
          if (mirarte(f, p, s, A)) pedir = true;
          if (sobreT && sobresalto(f, p)) pedir = true;
          if (!pedir && p) {
            var dx = f.x - p.x, dz = f.z - p.z, d = Math.hypot(dx, dz);
            if (d < 11 * K && (dx * V4.x + dz * V4.z) / (d || 1) > 0.35) pedir = true;   /* cerca y a la vista: que se vea fluido */
          }
        }
      }
      if (FI.raiz) { try { if (cuadroFiestas(s, p)) pedir = true; } catch (e) {} }
      /* dic. 2026: el museo en movimiento (paseantes, niños, escuela, bancas, palomas, mariposas, siluetas) */
      if (A) { try { if (cuadroMov(s, p, cam)) pedir = true; } catch (e) { if (!MOV.err) { MOV.err = 1; console.warn('[Sala 3D] movimiento', e); } } }
      /* el perro */
      if (cot.perro && cot.perro.m.visible) {
        /* dic. 2026: si te acercas levanta la cabeza (de sobre sus patas) y menea la cola, echado */
        var pr = cot.perro, alza = pr.alzarMeta || 0, meta = alza ? 0 : 0.42, o = pr.u.off.value[2], oc = pr.u.off.value[7];
        if (Math.abs(o.x - meta) > 0.002) { o.x += (meta - o.x) * Math.min(1, s * (A ? 2.5 : 30)); pedir = true; }
        var colaMeta = alza && A ? Math.sin(performance.now() / 1000 * 9) * 0.35 : 0;
        if (Math.abs(oc.y - colaMeta) > 0.002) { oc.y += (colaMeta - oc.y) * Math.min(1, s * 12); pedir = true; }
      }
      /* el panadero */
      var v = cot.vendedor;
      if (v && v.estado === 'camina' && p) {
        var ad = puntoRuta(v.ruta, v.s + v.dir * 1.0 * K), parar = Math.hypot(ad.x - p.x, ad.z - p.z) < 1.1 * K || Math.hypot(v.x - p.x, v.z - p.z) < 0.9 * K;
        /* algo le estorba enfrente (una vitrina que llegó después de calcular su camino): se da la vuelta y, la próxima
           vez que salga, recalcula el camino con eso ya en cuenta. Revisa ~4 veces por segundo: casi nada de trabajo */
        v.miraT = (v.miraT || 0) + s;
        if (v.miraT > 0.25) {
          v.miraT = 0;
          var ad2 = puntoRuta(v.ruta, Math.max(0, Math.min(v.ruta.largo, v.s + v.dir * 0.7 * K)));
          if (chocaEn(ad2.x, ad2.z, PISO, 0.32 * K)) { v.dir = -v.dir; v.rehacer = true; v.bloqueo = 0; olvidarChoques(ad2.x, ad2.z, 4 * K); }
          /* dic. 2026: SE APARTA. Si estás en su camino, se hace a un lado (al lado contrario de donde estás) y sigue,
             más despacio; solo si ese lado está ocupado se detiene y espera como antes */
          v.ladoMeta = 0;
          var qa = puntoRuta(v.ruta, Math.max(0, Math.min(v.ruta.largo, v.s))), yawR = v.dir > 0 ? qa.yaw : qa.yaw + Math.PI;
          var fx = Math.sin(yawR), fz = Math.cos(yawR), nx = Math.cos(yawR), nz = -Math.sin(yawR);
          var rx = p.x - qa.x, rz = p.z - qa.z, adelante = rx * fx + rz * fz, deLado = rx * nx + rz * nz;
          if (adelante > -0.3 * K && adelante < 2.2 * K && Math.abs(deLado) < 0.9 * K) {
            var L = (deLado > 0 ? -1 : 1) * 0.62 * K;
            if (!chocaEn(qa.x + fx * 0.8 * K + nx * L, qa.z + fz * 0.8 * K + nz * L, PISO, 0.3 * K)) v.ladoMeta = L;
          }
          /* ¡Pan calientito! cuando pasa cerca y lo estás viendo (una vez por pasada, como mucho cada minuto) */
          var dP = Math.hypot(v.x - p.x, v.z - p.z);
          if (dP < 6 * K && dP > 1.6 * K && (!v.dijoT || performance.now() - v.dijoT > 60000) && S3D.SalaViva && S3D.SalaViva.decir && CONFIG.panaderoHabla !== false) {
            var cam2 = camara();
            if (cam2) { V3.set(v.x, v.y + 1.8 * K, v.z).project(cam2);
              if (V3.z < 1 && Math.abs(V3.x) < 0.8 && Math.abs(V3.y) < 0.9) {
                var PREGON = ['¡Pan calientito! ¡Pan!', '¡Hay conchas, bolillos y cuernitos!', '¡El pan de hoy, recién salido del horno!', 'Buenas… ¿va a querer pan?', '¡Lleve su pan para el cafecito!'];
                v.a = 1;
                if (S3D.SalaViva.decir(v, PREGON[Math.floor(Math.random() * PREGON.length)], 'El panadero', 2.05)) v.dijoT = performance.now();
              } }
          }
        }
        v.lado = (v.lado || 0) + ((v.ladoMeta || 0) - (v.lado || 0)) * Math.min(1, s * 2.5);
        if (v.ladoMeta) parar = false;
        /* si te quedas parado en su camino, espera un poco y luego da la vuelta (antes se quedaba quieto para siempre) */
        v.bloqueo = parar ? (v.bloqueo || 0) + s : 0;
        if (v.bloqueo > 5) { v.dir = -v.dir; v.bloqueo = 0; parar = false; }
        var metaPaso = parar ? 0 : (v.ladoMeta ? 0.65 : 1); v.paso += (metaPaso - v.paso) * Math.min(1, s * 4);
        if (A) escalarPaso(v, v.paso);
        v.s += v.dir * v.vel * s * v.paso;
        var q = puntoRuta(v.ruta, Math.max(0, Math.min(v.ruta.largo, v.s))), yaw = v.dir > 0 ? q.yaw : q.yaw + Math.PI;
        var dy = Math.atan2(Math.sin(yaw - v.yaw), Math.cos(yaw - v.yaw));
        var nlx = Math.cos(yaw), nlz = -Math.sin(yaw), ld = v.lado || 0;
        moverFig(v, q.x + nlx * ld, q.z + nlz * ld, v.yaw + dy * Math.min(1, s * 3.5));   /* giros más suaves (antes ×5) */
        if ((v.dir > 0 && v.s >= v.ruta.largo) || (v.dir < 0 && v.s <= 0)) {
          var alFondo = !v.ruta.ida && v.dir > 0;                         /* llegó al fondo y regresa por donde vino */
          v.estado = 'espera'; v.espera = performance.now() + (alFondo ? 3000 + Math.random() * 4000 : 50000 + Math.random() * 70000);   /* al fondo: pausa corta, no 1–2 min parado */
          v.visibleEspera = alFondo;
          if (v.ruta.ida) { v.m.visible = false; if (v.sombra) v.sombra.visible = false; }   /* salió por la otra puerta */
          v.dir = -v.dir;
          if (!v.ruta.ida && v.dir > 0) { v.m.visible = false; if (v.sombra) v.sombra.visible = false; }   /* regresó a su puerta */
        }
        if (v.m.visible && Math.hypot(v.x - p.x, v.z - p.z) < 16 * K) pedir = true;
      }
      /* afuera */
      var a = cot.afuera && cot.afuera.va;
      if (a) {
        a.s += a.vel * s * ((clima.lluvia || 0) > 0.2 ? 1.7 : 1);          /* lo agarró la lluvia: apresura el paso */
        var u = a.dir > 0 ? a.s / a.L : 1 - a.s / a.L, l = a.l, x = l.a[0] + (l.b[0] - l.a[0]) * u, z = l.a[1] + (l.b[1] - l.a[1]) * u;
        var yw = Math.atan2((l.b[0] - l.a[0]) * a.dir, (l.b[1] - l.a[1]) * a.dir), lx = Math.cos(yw), lz = -Math.sin(yw);
        var suaveYaw = function (f) { var dg = Math.atan2(Math.sin(yw - f.yaw), Math.cos(yw - f.yaw)); return Math.abs(dg) > 2.6 ? yw : f.yaw + dg * Math.min(1, s * 3); };
        if (a.quien === 'cantaro') moverFig(cot.afuera.figs.cantaro, x, z, suaveYaw(cot.afuera.figs.cantaro));
        else {
          moverFig(cot.afuera.figs.burro, x, z, suaveYaw(cot.afuera.figs.burro));
          moverFig(cot.afuera.figs.arriero, x + lx * 0.75 * K - Math.sin(yw) * 0.5 * K, z + lz * 0.75 * K - Math.cos(yw) * 0.5 * K, suaveYaw(cot.afuera.figs.arriero));
        }
        if (a.s >= a.L) {
          ['cantaro', 'arriero', 'burro'].forEach(function (k) { var f = cot.afuera.figs[k]; f.m.visible = false; if (f.sombra) f.sombra.visible = false; });
          cot.afuera.va = null; cot.tAfuera = performance.now() + 40000 + Math.random() * 50000;
        }
        if (p && Math.hypot(x - p.x, z - p.z) < 22 * K) pedir = true;
      }
      /* las gallinas caminan un poquito entre picotazo y picotazo */
      if (cot.gallinas.length && A && p) {
        var ahora = performance.now();
        cot.gallinas.forEach(function (g) {
          if (!g.m.visible || Math.hypot(g.x - p.x, g.z - p.z) > 20 * K) return;
          if (!g.meta && ahora > g.espera) {
            var an = Math.random() * 6.28, rr = Math.random() * g.casa.r, mx = g.casa.x + Math.cos(an) * rr, mz = g.casa.z + Math.sin(an) * rr;
            var ok = g.casa.dentro ? libreEn(mx, mz) : afueraValido(mx, mz, 0.3 * K);
            if (ok && !cot.gallinas.some(function (o) { return o !== g && Math.hypot(o.x - mx, o.z - mz) < 0.5 * K; })) g.meta = [mx, mz]; else g.espera = ahora + 1500;
          }
          if (g.meta) {
            var gx = g.meta[0] - g.x, gz = g.meta[1] - g.z, gd = Math.hypot(gx, gz), paso = 0.35 * K * s;
            if (gd < paso) { moverFig(g, g.meta[0], g.meta[1]); g.meta = null; g.espera = ahora + 3000 + Math.random() * 7000; }
            else { var gy = Math.atan2(gx, gz), dg = Math.atan2(Math.sin(gy - g.yaw), Math.cos(gy - g.yaw)); moverFig(g, g.x + gx / gd * paso, g.z + gz / gd * paso, g.yaw + dg * Math.min(1, s * 6)); }
            pedir = true;
          }
        });
      }
      return pedir && !Museo.abierto;
    }
    /* al detenerse, piernas y brazos dejan de balancearse (sin brincos) */
    function escalarPaso(f, k) {
      var u = f.u, base = f.m.userData.base;
      [3, 4, 5, 6].forEach(function (i) { u.amp.value[i].x = base[i].x * k; });
      u.bob.value = (TIPOS_BOB[f.tipo] || 0) * k;          /* (sin valor: 0; antes daba NaN y la figura desaparecía) */
    }
    var TIPOS_BOB = { panadero: 0.57 * (1 - Math.cos(0.36)), paseaH: 0.57 * (1 - Math.cos(0.34)), paseaM: 0.012, ninoCorre: 0.57 * (1 - Math.cos(0.45)), ninaCorre: 0.57 * (1 - Math.cos(0.45)), perroAnda: 0.014 };

    /* ---------- objetos que suenan ---------- */
    var chipObj = null;
    var TEXTO_OBJ = {
      vitrola: { boton: 'Escuchar la vitrola', titulo: 'La vitrola', texto: 'Antes de que hubiera radio en cada casa, algunas familias del valle tenían una vitrola de manivela: se le daba cuerda, se ponía el disco y la música salía por la bocina. Los vecinos se juntaban a escucharla.' },
      coser: { boton: 'Usar la máquina de coser', titulo: 'La máquina de pedal', texto: 'Con la máquina de coser de pedal se hacía y remendaba la ropa de la familia. Muchas mujeres del valle cosían también por encargo para ayudar al gasto de la casa.' },
      calendario: { boton: 'Leer el calendario', titulo: 'El calendario de la casa' }
    };
    function mostrarChipObj(o) {
      if (!o) { if (chipObj && !chipObj.hidden) { chipObj.classList.remove('is-visible'); chipObj.hidden = true; } return; }
      if (!chipObj) {
        estilosChip();
        chipObj = document.createElement('button'); chipObj.type = 'button'; chipObj.className = 'mm-sentarse mm-objeto-vivo'; chipObj.hidden = true;
        chipObj.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18V6l10-2v12M9 18a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0zM19 16a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="mm-sentarse__txt"></span><kbd>E</kbd>';
        chipObj.addEventListener('click', function (e) { e.preventDefault(); e.stopPropagation(); if (cot.cercano) usarObjeto(cot.cercano); });
        document.body.appendChild(chipObj);
      }
      var T = TEXTO_OBJ[o.tipo];
      if (chipObj.dataset.tipo !== o.tipo) { chipObj.dataset.tipo = o.tipo; chipObj.querySelector('.mm-sentarse__txt').textContent = T.boton; chipObj.setAttribute('aria-label', T.boton + ' (tecla E)'); }
      sobreAvisos(chipObj);
      if (chipObj.hidden) { chipObj.hidden = false; requestAnimationFrame(function () { if (chipObj && !chipObj.hidden) chipObj.classList.add('is-visible'); }); }
    }
    function revisarObjetos(p) {
      var lista = cot.objetos.slice();
      if (cot.calendario) lista.push({ tipo: 'calendario', x: cot.calendario.x, z: cot.calendario.z });
      var mejor = null, dm = 1.9 * K;
      if (!bloqueado() && !sentado && !cercana) lista.forEach(function (o) { if (o.f && !o.f.m.visible) return; var d = Math.hypot(p.x - o.x, p.z - o.z); if (d < dm) { dm = d; mejor = o; } });
      cot.cercano = mejor;
      mostrarChipObj(mejor);
      /* el calendario se lee solo la primera vez que te acercas */
      if (mejor && mejor.tipo === 'calendario' && !cot.calendario.visto) { cot.calendario.visto = true; usarObjeto(mejor); }
    }
    function usarObjeto(o) {
      var T = TEXTO_OBJ[o.tipo];
      if (o.tipo === 'calendario') {
        var d = new Date();
        if (typeof mostrarAviso === 'function') mostrarAviso('Hoy es ' + DIAS[d.getDay()].toLowerCase() + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()].toLowerCase() + '. ' + cot.calendario.texto, 9000, { titulo: T.titulo, icono: 'info', etiqueta: 'En la pared' });
        return;
      }
      if (o.sonando) return;
      o.sonando = true;
      if (typeof mostrarAviso === 'function') mostrarAviso(T.texto, 8000, { titulo: T.titulo, icono: 'campana', etiqueta: 'Objeto de la época' });
      var dur = 0;
      try { dur = o.tipo === 'vitrola' ? sonVitrola(o) : sonCoser(o); } catch (e) { dur = 0; }
      dur = dur || (o.tipo === 'vitrola' ? 12 : 6);
      var fr = o.f.u.fr.value, giro = o.tipo === 'vitrola' ? 8.2 : -11;
      if (anim()) { fr[7].z = giro; if (o.tipo === 'coser') { fr[6].z = -14; o.f.u.amp.value[3].x = 0.16; o.f.u.fr.value[3].x = 1; } }
      o.f.u.t.value = 0;
      o.f.mueve = true;
      var fin = performance.now() + dur * 1000;
      (function pedir() { if (performance.now() < fin) { actividad(300); setTimeout(pedir, 250); } })();
      setTimeout(function () { var uu = o.f.u, tt = uu.t.value; [7, 6].forEach(function (i) { var z = fr[i].z; if (z > 0) uu.off.value[i].y = (uu.off.value[i].y + z * tt) % 6.2832; else if (z < 0) uu.off.value[i].x = (uu.off.value[i].x - z * tt) % 6.2832; }); fr[7].z = 0; fr[6].z = 0; o.f.u.amp.value[3].x = 0; o.f.mueve = false; o.sonando = false; actividad(300); }, dur * 1000);
    }
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'KeyE' || e.repeat || !cot.cercano || cercana || sentado || Museo.hover || Museo.abierto) return;
      var t = e.target; if (t && (t.isContentEditable || /^(input|textarea|select)$/i.test(t.tagName || ''))) return;
      e.preventDefault(); usarObjeto(cot.cercano);
    });

    /* ---------- sonidos ----------
       SONIDOS GRABADOS (para que las bocinas nunca truenen): la banda, la vitrola o la máquina de coser
       se arman con cientos de piezas de sonido (notas, golpes, filtros). Si se arman en vivo, el
       procesador de audio tiene que calcular todas a la vez cada 3 milisegundos y en un teléfono no
       alcanza: se queda sin datos y la bocina truena. Por eso cada sonido se GRABA una sola vez en un
       rato libre (fuera de tiempo real, sin sonar) y luego se toca esa grabación con UNA sola pieza.
       El lado, la distancia, el eco y el volumen se ponen al tocarla, como antes. Se guardan 1 o 2
       versiones de cada uno (para que no suenen siempre igual), a 16 kHz (son sonidos lejanos): ~5 MB en total. */
    var GRABANDO = null, GRAB = {}, colaGrab = [], grabandoAhora = false;
    /* 16 kHz alcanzan: son sonidos lejanos o de época (el filtro de distancia ya les quita los agudos); Safari viejo pide 22 kHz */
    var GRAB_HZ = window.OfflineAudioContext ? 16000 : 22050;
    var GRAB_FALLA = 0;                                                  /* si el navegador no puede grabar, todo suena en vivo como antes */
    function grabar(nombre, gen, dur, canales, fin) {
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC || GRAB_FALLA > 2) { fin(null); return; }
      var oc = null, hz = [GRAB_HZ, 22050, 44100];
      for (var h = 0; h < hz.length && !oc; h++) { try { oc = new OAC(canales || 1, Math.ceil(hz[h] * dur), hz[h]); GRAB_HZ = hz[h]; } catch (e) { oc = null; } }
      if (!oc) { GRAB_FALLA = 9; fin(null); return; }
      var hecho = false, fin0 = fin; fin = function (r) { if (hecho) return; hecho = true; if (!r) GRAB_FALLA++; fin0(r); };
      setTimeout(function () { fin(null); }, 15000);                      /* nunca se queda esperando */
      var ent = oc.createGain(); ent.connect(oc.destination);
      var info = { ctx: oc, params: null, entrada: null };
      info.entrada = function (pan, eco, lejos, tipo) {
        if (!info.params) info.params = { pan: pan, eco: eco, lejos: lejos, tipo: tipo };
        if ((canales || 1) > 1 && oc.createStereoPanner) { var pn = oc.createStereoPanner(); pn.pan.value = Math.max(-1, Math.min(1, (pan || 0) * 0.8)); pn.connect(ent); return pn; }
        return ent;
      };
      var nf = { ctx: oc, suave: ent, destino: ent, eco: null, maestro: ent };
      GRABANDO = info;
      try { gen(nf, { x: 0, z: 0 }); } catch (e) { GRABANDO = null; if (DEPURAR) console.warn('[Sonido] no se pudo grabar ' + nombre, e); fin(null); return; }
      GRABANDO = null;
      var listo = function (buf) { fin(buf ? { buf: buf, params: info.params || {}, canales: canales || 1 } : null); };
      try {
        var pr = oc.startRendering();
        if (pr && pr.then) pr.then(listo, function () { fin(null); });
        else oc.oncomplete = function (e) { listo(e.renderedBuffer); };
      } catch (e) { fin(null); }
    }
    /* qué se graba: [nombre, generador, duración (s), versiones, canales] */
    function catalogoGrab() {
      return [
                        /* primero lo que se toca a mano */
        /* (el afilador se quitó por el momento, dic. 2026) */ ['camotero', sonCamotero, 5.2, 1, 1], ['tren', sonTren, 7.6, 1, 1], ['perros', sonPerros, 6.5, 1, 2],
        ['gallo', sonGallo, 2.6, 1, 1], ['banda', sonBanda, 9.4, 1, 1], ['pasos', sonPasos, 7.4, 2, 1], ['murmullo', sonMurmullo, 8.5, 1, 1],
        ['tos', sonTos, 1.2, 2, 1], ['risa', sonRisa, 1.8, 2, 1]
      ];
    }
    function grabarUna(item, fin) {
      var c = GRAB[item[0]] || (GRAB[item[0]] = []);
      if (c.length >= item[3]) { fin(); return; }
      grabar(item[0], item[1], item[2], item[4], function (r) { if (r) c.push(r); fin(); });
    }
    /* todas, de a una por rato libre (nunca mientras caminas) */
    function prepararGrabados() {
      if (grabandoAhora) return;
      colaGrab = [];
      catalogoGrab().forEach(function (it) { for (var v = 0; v < it[3]; v++) colaGrab.push(it); });
      grabandoAhora = true;
      (function sig() {
        var it = colaGrab.shift();
        if (!it) { grabandoAhora = false; return; }
        enCalma(function () { grabarUna(it, function () { setTimeout(sig, 120); }); });
      })();
    }
    function sonoteca(grupo, lista) {   /* BIBLIOTECA DE SONIDOS (solo ?debug=1): el panel de depuración → 🔊 Sonidos los lista y los toca */
      if (!/[?&]debug=1\b/.test(location.search)) return;
      var S = window.SONOTECA = window.SONOTECA || [];
      lista.forEach(function (x) { x.grupo = grupo; for (var i = 0; i < S.length; i++) if (S[i].id === x.id) { S[i] = x; return; } S.push(x); });
    }
    function nucleoS() { return Sonido.nucleo && Sonido.nucleo(); }
    function frente() { var j = document.getElementById('player'), p = j && j.object3D ? j.object3D.position : { x: 0, z: 0 }; return { x: p.x + 2, z: p.z + 2 }; }
    var NOMBRE_COT = { afilador: 'Afilador', camotero: 'Camotero', tren: 'Tren', perros: 'Perros', gallo: 'Gallo', banda: 'Banda', pasos: 'Pasos de gente', murmullo: 'Murmullo de gente', tos: 'Tos', risa: 'Risa' };
    sonoteca('Vida cotidiana del valle (entorno-vivo.js)', catalogoGrab().map(function (it) {
      return { id: 'cot-' + it[0], nombre: NOMBRE_COT[it[0]] || it[0], tocar: function () { var n = nucleoS(); if (n) tocarGrabado(n, it[0]); } };
    }).concat([
      { id: 'obj-coser', nombre: 'Máquina de coser', tocar: function () { var n = nucleoS(); if (n) tocarGrabado(n, 'coser', frente()); } }
    ]));
    sonoteca('Edificio y clima (entorno-vivo.js)', [
      { id: 'edi-crujir', nombre: 'Crujido de vigas', tocar: function () { var n = nucleoS(), f = frente(); if (n) crujir(n, f.x, f.z, 0.6); } },
      { id: 'edi-rechinar', nombre: 'Puerta que rechina', tocar: function () { var n = nucleoS(), f = frente(); if (n) rechinar(n, f.x, f.z); } },
      { id: 'edi-trinar', nombre: 'Golondrinas del nido («trinar»)', tocar: function () { var p = pos(); if (p) trinar(p.x + 1, p.z + 1); } },
      { id: 'edi-maullar', nombre: 'Gato que maúlla', tocar: function () { var p = pos(); if (p) maullar(p.x + 1, p.z + 1); } },
      { id: 'edi-ronron', nombre: 'Gato que ronronea (10 s)', tocar: function () {
        var n = nucleoS(); if (!n) return; var r = crearRonron(n), t0 = n.ctx.currentTime; r.g.gain.setTargetAtTime(0.03, t0, 0.4); r.lfoG.gain.setTargetAtTime(0.03, t0, 0.4);
        var fin = function () { try { r.g.gain.setTargetAtTime(0, r.ctx.currentTime, 0.3); r.lfoG.gain.setTargetAtTime(0, r.ctx.currentTime, 0.3); setTimeout(function () { try { r.s.stop(); r.lfo.stop(); if (r.rl) r.rl.stop(); r.g.disconnect(); } catch (e) {} }, 1500); } catch (e) {} };
        var t = setTimeout(fin, 10000); return { parar: function () { clearTimeout(t); fin(); } };
      } },
      { id: 'edi-escoba', nombre: 'Escoba de quien barre (10 s)', tocar: function () {
        var n = nucleoS(); if (!n) return; var ctx = n.ctx, t = ctx.currentTime, src = ruidoFuente(ctx, t, t + 11), bp = filtro(ctx, 'bandpass', 3000, 0.9), hp = filtro(ctx, 'highpass', 1200, 0.7);
        var g = ctx.createGain(), mod = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(); g.gain.value = 0.0001; mod.gain.value = 0.5; lg.gain.value = 0.5; lfo.frequency.value = 0.9;
        lfo.connect(lg); lg.connect(mod.gain); lfo.start(t); src.connect(hp); hp.connect(bp); bp.connect(mod); mod.connect(g); g.connect(n.suave || n.destino); g.gain.setTargetAtTime(0.03, t, 0.3);
        var fin = function () { try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.2); setTimeout(function () { try { src.stop(); lfo.stop(); g.disconnect(); } catch (e) {} }, 800); } catch (e) {} };
        var tt = setTimeout(fin, 10000); return { parar: function () { clearTimeout(tt); fin(); } };
      } },
      { id: 'edi-tictac', nombre: 'Tic-tac del reloj del letrero (6 s)', tocar: function () {
        var n = nucleoS(); if (!n) return; var k = 0, f = frente(), g = desde(n, f.x, f.z, 0.3, 6, 'reloj');
        var iv = setInterval(function () { var t = n.ctx.currentTime + 0.01; k = 1 - k; clic(n, t, g, 0.4, k ? 3400 : 2700, 6, 0.012); clic(n, t + 0.004, g, 0.24, k ? 820 : 700, 3, 0.04); }, 1000);
        var t2 = setTimeout(function () { clearInterval(iv); }, 6000); return { parar: function () { clearInterval(iv); clearTimeout(t2); } };
      } },
      { id: 'cli-lluvia-sola', nombre: 'Lluvia (sonido directo, 12 s)', tocar: function () {
        var n = nucleoS(); if (!n) return; var o = crearSonLluvia(n); o.g.gain.setTargetAtTime(0.5, o.ctx.currentTime, 0.6);
        var fin = function () { try { o.g.gain.setTargetAtTime(0.0001, o.ctx.currentTime, 0.5); setTimeout(function () { o.fuentes.forEach(function (s) { try { s.stop(); s.disconnect(); } catch (e) {} }); try { o.g.disconnect(); if (o.eco) o.eco.disconnect(); o.lp.disconnect(); } catch (e) {} }, 2500); } catch (e) {} };
        var t = setTimeout(fin, 12000); return { parar: function () { clearTimeout(t); fin(); } };
      } },
      { id: 'cli-trueno', nombre: 'Trueno cercano', tocar: function () { trueno(false); } },
      { id: 'cli-trueno-l', nombre: 'Trueno lejano', tocar: function () { trueno(true); } },
      { id: 'cli-lluvia', nombre: 'Lluvia con clima de prueba (12 s, luego vuelve el clima real)', tocar: function () { if (!Entorno.probarClima) return; Entorno.probarClima('lluvia'); var t = setTimeout(function () { Entorno.probarClima(null); }, 12000); return { parar: function () { clearTimeout(t); Entorno.probarClima(null); } }; } }
    ]);
    /* tocar una grabación: una sola pieza, con su lado, su distancia, su eco y su volumen */
    function tocarGrabado(n, nombre, o) {
      var c = GRAB[nombre];
      if (!c || !c.length) {
        /* aún no está grabado: se graba ya; si en 0.7 s no está listo (teléfono lento, o el navegador no
           sabe grabar), suena EN VIVO como antes: el sonido nunca se pierde */
        var it = catalogoGrab().filter(function (q) { return q[0] === nombre; })[0]; if (!it) return 0;
        var ya = false;
        var enVivo = function () { if (ya) return; ya = true; try { var nn = Sonido.nucleo && Sonido.nucleo(); if (nn) it[1](nn, o || { x: 0, z: 0 }); } catch (e) { if (DEPURAR) console.warn('[Sonido] en vivo', nombre, e); } };
        var t = setTimeout(enVivo, 700);
        grabarUna(it, function () {
          if (ya) return;
          var cc = GRAB[nombre];
          if (cc && cc.length) { ya = true; clearTimeout(t); if (Sonido.nucleo && Sonido.nucleo()) tocarGrabado(Sonido.nucleo(), nombre, o); }
          else { clearTimeout(t); enVivo(); }
        });
        return it[2];
      }
      var g = c[Math.floor(Math.random() * c.length)], P = g.params || {}, ctx = n.ctx;
      var d = P.desde && o ? desde(n, o.x, o.z, P.eco, P.alcance, P.tipo) : salida(n, g.canales > 1 ? 0 : ladoAzar(), P.eco, P.lejos, P.tipo);
      var s = ctx.createBufferSource(); s.buffer = g.buf; s.connect(d);
      s.onended = function () { try { s.disconnect(); } catch (e) {} };   /* la salida "d" es compartida: no se desconecta */
      s.start(ctx.currentTime + 0.03);
      return g.buf.duration;
    }
    VOL_DE.pueblo = 'volumenPueblo'; VOL_DE.visitantes = 'volumenVisitantes'; VOL_DE.objetos = 'volumenObjetos';
    function env(g, t, a, s, r, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + a); g.gain.setValueAtTime(Math.max(0.0002, v), t + a + s); g.gain.exponentialRampToValueAtTime(0.0001, t + a + s + r); }
    function osc(ctx, tipo, f, t, fin) { var o = ctx.createOscillator(); o.type = tipo; o.frequency.setValueAtTime(f, t); o.start(t); o.stop(fin); return o; }
    /* se llamaba «ruido», igual que la textura de ruido de arriba (var ruido): esa la tapaba y fallaba cada sonido de la vida cotidiana */
    function ruidoFuente(ctx, t, fin) { var s = ctx.createBufferSource(); s.buffer = ruidoBlanco(ctx); s.loop = true; s.start(t, Math.random() * 1.5); s.stop(fin); return s; }
    function filtro(ctx, tipo, f, q) { var b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q || 0.7; return b; }
    function ladoAzar() { return Math.random() * 1.6 - 0.8; }
    /* el afilador: su flauta de pan, sube y baja (dos veces) */
    function sonAfilador(n) {
      var ctx = n.ctx, d = salida(n, ladoAzar(), 0.45, 0.6, 'pueblo'), base = 900 * Math.pow(2, Math.random() * 0.25), esc = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16, 17, 19];
      var seq = esc.concat(esc.slice(0, -1).reverse()), paso = 0.048, dur = seq.length * paso;
      [0, dur + 1.1].forEach(function (t0) {
        var t = ctx.currentTime + 0.1 + t0, o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'triangle';
        seq.forEach(function (sm, i) { o.frequency.setValueAtTime(base * Math.pow(2, sm / 12), t + i * paso); });
        env(e, t, 0.02, dur - 0.08, 0.12, 0.05);
        var r = ruidoFuente(ctx, t, t + dur + 0.2), bp = filtro(ctx, 'bandpass', 3200, 1.2), eg = ctx.createGain(); env(eg, t, 0.02, dur - 0.08, 0.12, 0.012);
        o.connect(e); e.connect(d); r.connect(bp); bp.connect(eg); eg.connect(d);
        o.start(t); o.stop(t + dur + 0.25);
      });
      return dur * 2 + 1.5;
    }
    /* el camotero: el silbido de vapor del carrito, de noche */
    function sonCamotero(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, dur = 2.6 + Math.random() * 1.4, d = salida(n, ladoAzar(), 0.5, 0.62, 'pueblo'), f = 1900 + Math.random() * 400;
      var o = osc(ctx, 'sine', f, t, t + dur + 0.8), vib = osc(ctx, 'sine', 5.5, t, t + dur + 0.8), vg = ctx.createGain(); vg.gain.value = f * 0.008; vib.connect(vg); vg.connect(o.frequency);
      o.frequency.linearRampToValueAtTime(f * 0.97, t + dur);
      var e = ctx.createGain(); env(e, t, 0.25, dur - 0.25, 0.6, 0.03);
      var r = ruidoFuente(ctx, t, t + dur + 0.8), bp = filtro(ctx, 'bandpass', f, 5), eg = ctx.createGain(); env(eg, t, 0.2, dur - 0.2, 0.6, 0.03);
      o.connect(e); e.connect(d); r.connect(bp); bp.connect(eg); eg.connect(d);
      return dur + 1;
    }
    /* el tren de vapor que pasa a lo lejos: su silbato (largo, corto, largo) y el resoplido */
    function sonTren(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = salida(n, ladoAzar(), 0.6, 0.88, 'pueblo'), lp = filtro(ctx, 'lowpass', 1600, 0.5); lp.connect(d);
      var pat = [[0, 1.7], [2.0, 0.55], [2.85, 2.2]], fin = t + 5.4;
      [311, 370, 466].forEach(function (f) {
        var o = osc(ctx, 'sawtooth', f * (0.995 + Math.random() * 0.01), t, fin), e = ctx.createGain(); e.gain.value = 0.0001;
        pat.forEach(function (q) { var a = t + q[0]; e.gain.setValueAtTime(0.0001, a); e.gain.exponentialRampToValueAtTime(0.012, a + 0.12); e.gain.setValueAtTime(0.012, a + q[1] - 0.15); e.gain.exponentialRampToValueAtTime(0.0001, a + q[1]); });
        o.connect(e); e.connect(lp);
      });
      for (var k = 0; k < 26; k++) { var tt = t + 0.4 + k * 0.27; clic(n, tt, d, 0.012 * Math.sin(Math.PI * k / 26), 260, 0.8, 0.12); }
      return 7.5;
    }
    function ladrido(n, t, d, f0, v) {
      var ctx = n.ctx, o = osc(ctx, 'sawtooth', f0, t, t + 0.2), e = ctx.createGain(); o.frequency.exponentialRampToValueAtTime(f0 * 0.72, t + 0.13);
      var b1 = filtro(ctx, 'bandpass', 1000, 1.4), b2 = filtro(ctx, 'bandpass', 2300, 3); env(e, t, 0.012, 0.03, 0.11, v);
      o.connect(b1); o.connect(b2); b1.connect(e); b2.connect(e); e.connect(d);
      clic(n, t, d, v * 0.6, 1400, 0.8, 0.08);
    }
    /* perros que se contestan de un lado y del otro */
    function sonPerros(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, lado = ladoAzar(), d1 = salida(n, lado, 0.5, 0.6, 'pueblo'), d2 = salida(n, -lado, 0.6, 0.78, 'pueblo'), f1 = 380 + Math.random() * 120, f2 = 520 + Math.random() * 120;
      var k = 3 + Math.floor(Math.random() * 3), tt = t;
      for (var i = 0; i < k; i++) { ladrido(n, tt, d1, f1 * (0.96 + Math.random() * 0.08), 0.045); tt += 0.32 + Math.random() * 0.2; }
      tt += 1.4 + Math.random() * 1.5;
      for (var j = 0; j < 2 + Math.floor(Math.random() * 2); j++) { ladrido(n, tt, d2, f2, 0.035); tt += 0.28 + Math.random() * 0.15; }
      return tt - t + 0.5;
    }
    /* el gallo al amanecer */
    function sonGallo(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = salida(n, ladoAzar(), 0.45, 0.6, 'pueblo'), o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sawtooth';
      var seg = [[620, 0.12], [700, 0.12], [650, 0.16], [930, 0.75], [700, 0.25]], tt = t;
      var fAnt = seg[0][0];
      seg.forEach(function (q) { o.frequency.setValueAtTime(fAnt, tt); o.frequency.linearRampToValueAtTime(q[0], tt + 0.04); fAnt = q[0]; tt += q[1]; });
      var vib = osc(ctx, 'sine', 7, t, tt + 0.1), vg = ctx.createGain(); vg.gain.value = 18; vib.connect(vg); vg.connect(o.frequency);
      e.gain.setValueAtTime(0.0001, t); e.gain.exponentialRampToValueAtTime(0.03, t + 0.05);
      e.gain.setValueAtTime(0.03, t + 0.36); e.gain.exponentialRampToValueAtTime(0.012, t + 0.42); e.gain.exponentialRampToValueAtTime(0.034, t + 0.5);
      e.gain.setValueAtTime(0.03, tt - 0.3); e.gain.exponentialRampToValueAtTime(0.0001, tt);
      var b1 = filtro(ctx, 'bandpass', 1400, 3), b2 = filtro(ctx, 'bandpass', 2700, 4), g2 = ctx.createGain(); g2.gain.value = 0.5;
      o.connect(b1); o.connect(b2); b1.connect(e); b2.connect(g2); g2.connect(e); e.connect(d);
      o.start(t); o.stop(tt + 0.1);
      return tt - t + 0.4;
    }
    /* una banda de pueblo a lo lejos (días de fiesta y domingos en la tarde) */
    function sonBanda(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.15, d = salida(n, ladoAzar(), 0.65, 0.9, 'pueblo'), lp = filtro(ctx, 'lowpass', 1100, 0.5); lp.connect(d);
      var b = 0.5, NT = function (m) { return 440 * Math.pow(2, (m - 69) / 12); };
      var acordes = [[43, [59, 62, 67]], [43, [59, 62, 67]], [50, [57, 62, 66]], [50, [57, 62, 66]], [48, [60, 64, 67]], [50, [57, 62, 66]], [43, [59, 62, 67]], [43, [59, 62, 67]]];
      var mel = [[71, 74, 79, 74], [71, 69, 67, 71], [69, 78, 81, 78], [74, 72, 71, 69], [76, 79, 76, 72], [74, 78, 81, 78], [79, 74, 71, 74], [67, 0, 0, 0]];
      acordes.forEach(function (ac, i) {
        var t0 = t + i * 2 * b;
        [0, 1].forEach(function (k) {                                                     /* tuba: tónica y quinta */
          var tt = t0 + k * b, f = NT(ac[0] + (k ? 7 : 0)) / 2, o = osc(ctx, 'sawtooth', f, tt, tt + b * 0.8), lpT = filtro(ctx, 'lowpass', 320, 0.8), e = ctx.createGain();
          env(e, tt, 0.02, b * 0.45, 0.2, 0.03); o.connect(lpT); lpT.connect(e); e.connect(lp);
          ac[1].forEach(function (m) { var o2 = osc(ctx, 'triangle', NT(m), tt + b / 2, tt + b * 0.9), e2 = ctx.createGain(); env(e2, tt + b / 2, 0.01, 0.08, 0.12, 0.008); o2.connect(e2); e2.connect(lp); });   /* el "pa" */
          clic(n, tt + b / 2, lp, 0.01, 5200, 0.7, 0.07);
        });
        mel[i].forEach(function (m, j) {
          if (!m) return;
          var tt = t0 + j * b / 2, o = osc(ctx, 'sawtooth', NT(m), tt, tt + b * 0.55), bp = filtro(ctx, 'bandpass', 1300, 0.9), e = ctx.createGain();
          env(e, tt, 0.02, b * 0.3, 0.12, 0.014); o.connect(bp); bp.connect(e); e.connect(lp);
        });
      });
      return acordes.length * 2 * b + 1;
    }
    /* pasos de otro visitante en otro cuarto (se acercan o se alejan) */
    function sonPasos(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = salida(n, ladoAzar(), 0.75, 0.55, 'visitantes'), k = 7 + Math.floor(Math.random() * 5), sube = Math.random() < 0.5, f0 = 450 + Math.random() * 250;
      for (var i = 0; i < k; i++) {
        var tt = t + i * (0.52 + Math.random() * 0.06), u = i / (k - 1), v = 0.028 * (sube ? 0.35 + 0.65 * u : 1 - 0.65 * u);
        clic(n, tt, d, v, f0, 1.1, 0.07);
        var o = osc(ctx, 'sine', 95, tt, tt + 0.1), e = ctx.createGain(); env(e, tt, 0.004, 0.01, 0.06, v * 0.7); o.connect(e); e.connect(d);
      }
      return k * 0.55 + 0.5;
    }
    /* un murmullo de dos personas platicando (no se entiende lo que dicen) */
    var VOCALES = [[730, 1090], [530, 1840], [270, 2290], [570, 840], [300, 870], [660, 1720], [440, 1020]];
    function voz(n, t, d, f0, dur, v) {
      var ctx = n.ctx, o = ctx.createOscillator(), e = ctx.createGain(), b1 = filtro(ctx, 'bandpass', 600, 6), b2 = filtro(ctx, 'bandpass', 1500, 8), g2 = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); g2.gain.value = 0.45;
      e.gain.setValueAtTime(0.0001, t);
      var tt = t;
      while (tt < t + dur) {
        var sil = 0.11 + Math.random() * 0.12, vc = VOCALES[Math.floor(Math.random() * VOCALES.length)], hueco = Math.random() < 0.15;
        o.frequency.linearRampToValueAtTime(f0 * (0.88 + Math.random() * 0.3), tt + sil);
        b1.frequency.linearRampToValueAtTime(vc[0], tt + 0.04); b2.frequency.linearRampToValueAtTime(vc[1], tt + 0.04);
        e.gain.linearRampToValueAtTime(hueco ? 0.0002 : v, tt + 0.03); e.gain.linearRampToValueAtTime(v * 0.25, tt + sil);
        tt += sil + (hueco ? 0.2 : 0);
      }
      e.gain.linearRampToValueAtTime(0.0001, tt + 0.1);
      o.connect(b1); o.connect(b2); b1.connect(e); b2.connect(g2); g2.connect(e); e.connect(d);
      o.start(t); o.stop(tt + 0.2);
      return tt - t;
    }
    function sonMurmullo(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, lado = ladoAzar(), d = salida(n, lado, 0.7, 0.78, 'visitantes'), v = 0.03;
      var a = voz(n, t, d, 130 + Math.random() * 30, 2 + Math.random(), v);
      var b = voz(n, t + a + 0.3, d, 200 + Math.random() * 40, 1.6 + Math.random(), v * 0.9);
      var c = voz(n, t + a + b + 0.6, d, 135, 1.2 + Math.random(), v);
      return a + b + c + 1.2;
    }
    function sonTos(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = salida(n, ladoAzar(), 0.7, 0.6, 'visitantes');
      [0, 0.26].forEach(function (dt, i) {
        var tt = t + dt, r = ruidoFuente(ctx, tt, tt + 0.3), bp = filtro(ctx, 'bandpass', 900 - i * 120, 0.9), e = ctx.createGain(); env(e, tt, 0.012, 0.03, 0.17, 0.05 * (1 - i * 0.35));
        r.connect(bp); bp.connect(e); e.connect(d);
        var o = osc(ctx, 'sawtooth', 170, tt, tt + 0.12), e2 = ctx.createGain(), lpv = filtro(ctx, 'lowpass', 900, 0.7); env(e2, tt, 0.01, 0.02, 0.07, 0.012); o.connect(lpv); lpv.connect(e2); e2.connect(d);
      });
      return 1;
    }
    function sonRisa(n) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = salida(n, ladoAzar(), 0.65, 0.66, 'visitantes'), f = 430 + Math.random() * 60, k = 4 + Math.floor(Math.random() * 3);
      for (var i = 0; i < k; i++) {
        var tt = t + i * 0.17, o = osc(ctx, 'sawtooth', f * (1 - i * 0.03), tt, tt + 0.13), e = ctx.createGain(), b1 = filtro(ctx, 'bandpass', 900, 4), b2 = filtro(ctx, 'bandpass', 1400, 5);
        o.frequency.linearRampToValueAtTime(f * (0.93 - i * 0.03), tt + 0.11);
        env(e, tt, 0.015, 0.05, 0.05, 0.022 * (1 - i * 0.1)); o.connect(b1); o.connect(b2); b1.connect(e); b2.connect(e); e.connect(d);
        var r = ruidoFuente(ctx, tt, tt + 0.1), hp = filtro(ctx, 'highpass', 2500, 0.7), eg = ctx.createGain(); env(eg, tt, 0.01, 0.02, 0.05, 0.005); r.connect(hp); hp.connect(eg); eg.connect(d);
      }
      return k * 0.17 + 0.6;
    }
    /* SUBTÍTULOS DE SONIDO: con "Subtítulos" encendido (perfil para sordera), lo que suena a lo lejos se escribe */
    var SUBT_SON = {
      afilador: 'A lo lejos: el silbato del afilador', camotero: 'A lo lejos: el silbido del carrito del camotero', tren: 'A lo lejos: pasa el tren de vapor',
      perros: 'A lo lejos: unos perros se contestan', gallo: 'A lo lejos: canta un gallo', banda: 'A lo lejos: toca una banda de pueblo',
      pasos: 'Pasos de otro visitante en otro cuarto', murmullo: 'Dos visitantes platican en otro cuarto', tos: 'Alguien tose en otro cuarto', risa: 'Un niño se ríe en otro cuarto',
      vitrola: 'Suena un vals en la vitrola', coser: 'Traquetea la máquina de coser'
    };
    function subtituloSonido(nombre) {
      if (!document.documentElement.classList.contains('a11y-subtitulos') || !SUBT_SON[nombre] || typeof mostrarAviso !== 'function') return;
      mostrarAviso('♪ ' + SUBT_SON[nombre], 4200, { etiqueta: 'Sonido', icono: 'campana', prio: 2 });
    }
    function NOMBRE_SON(fn) {
      return fn === sonAfilador ? 'afilador' : fn === sonCamotero ? 'camotero' : fn === sonTren ? 'tren' : fn === sonPerros ? 'perros' : fn === sonGallo ? 'gallo' :
        fn === sonBanda ? 'banda' : fn === sonPasos ? 'pasos' : fn === sonMurmullo ? 'murmullo' : fn === sonTos ? 'tos' : 'risa';
    }
    function revisarPueblo() {
      var ahora = performance.now();
      if (!cot.tPueblo) { cot.tPueblo = ahora + 45000 + Math.random() * 35000; return; }
      if (ahora < cot.tPueblo) return;
      cot.tPueblo = ahora + 85000 + Math.random() * 95000;
      if (!on('sonidosPueblo') || Museo.abierto || Museo.enPortada) return;
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n) return;
      var f = fase(), k = (SalaViva.temporada && SalaViva.temporada()) || '', hoy = new Date(), fiesta = !!k || (hoy.getDay() === 0 && hoy.getHours() >= 12 && hoy.getHours() < 19);
      var op = [];
      if (f === 'amanecer') op.push([sonGallo, 4], [sonTren, 1]);
      else if (f === 'dia') op.push([sonTren, 1.2], [sonPerros, 0.6]);   /* (sin el afilador, dic. 2026) */
      else if (f === 'atardecer') op.push([sonCamotero, 2], [sonPerros, 1], [sonTren, 1]);
      else op.push([sonCamotero, 3], [sonPerros, 2], [sonTren, 0.8]);
      if (fiesta && f !== 'noche' && !(S3D.MusicaFiesta && S3D.MusicaFiesta.manda())) op.push([sonBanda, 2.5]);   /* en fiesta ya suena la música de la fiesta */
      var tot = op.reduce(function (a, b) { return a + b[1]; }, 0), r = Math.random() * tot, fn = op[0][0];
      for (var i = 0; i < op.length; i++) { r -= op[i][1]; if (r <= 0) { fn = op[i][0]; break; } }
      var dur = fn === sonBanda ? 9 : fn === sonTren ? 7.5 : 4;
      if (!turnoDe('lejano', dur, 0)) { cot.tPueblo = ahora + 20000; return; }
      tocarGrabado(n, NOMBRE_SON(fn)); subtituloSonido(NOMBRE_SON(fn));
    }
    function revisarVisitantesLejos() {
      var ahora = performance.now();
      if (!cot.tVisit) { cot.tVisit = ahora + 30000 + Math.random() * 30000; return; }
      if (ahora < cot.tVisit) return;
      cot.tVisit = ahora + 55000 + Math.random() * 75000;
      if (!on('murmulloVisitantes') || Museo.abierto || Museo.enPortada) return;
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n) return;
      var f = fase(), op = f === 'noche' ? [[sonPasos, 1]] : [[sonPasos, 3], [sonMurmullo, 3], [sonTos, 1], [sonRisa, f === 'dia' ? 1 : 0.3]];
      var tot = op.reduce(function (a, b) { return a + b[1]; }, 0), r = Math.random() * tot, fn = op[0][0];
      for (var i = 0; i < op.length; i++) { r -= op[i][1]; if (r <= 0) { fn = op[i][0]; break; } }
      if (!turnoDe('visitantes', 6, 0)) { cot.tVisit = ahora + 15000; return; }
      tocarGrabado(n, NOMBRE_SON(fn)); subtituloSonido(NOMBRE_SON(fn));
    }
    /* la escoba sobre el piso, al compás del brazo (solo cerca de la señora) */
    function revisarEscoba(p) {
      var f = null; cot.figuras.forEach(function (q) { if (q.tipo === 'barre' && q.m.visible) f = q; });
      var n = Sonido.nucleo && Sonido.nucleo();
      if (!f || !n || !animan() || !on('sonidosEdificio')) { pararEscoba(); return; }
      var d = Math.hypot(p.x - f.x, p.z - f.z);
      if (d > 7 * K) { pararEscoba(); return; }
      var ctx = n.ctx, t = ctx.currentTime, v = 0.03 * Math.pow(1 - d / (7 * K), 1.4);
      if (!cot.escoba || cot.escoba.ctx !== ctx) {
        pararEscoba();
        var w = f.u.w.value, src = ruidoFuente(ctx, t, t + 3600), bp = filtro(ctx, 'bandpass', 3000, 0.9), hp = filtro(ctx, 'highpass', 1200, 0.7);
        var g = ctx.createGain(), mod = ctx.createGain(), lfo = ctx.createOscillator(), lg = ctx.createGain(), dest = desde(n, f.x, f.z, 0.2, 8);
        g.gain.value = 0.0001; mod.gain.value = 0.5; lg.gain.value = 0.5; lfo.frequency.value = w / Math.PI;      /* un golpe por cada pasada (ida y vuelta) */
        /* que el sonido caiga cuando la escoba va más rápido sobre el piso */
        var per = Math.PI / w, T0 = f.u.t.value, retraso = (((-(Math.PI / 2 + 2 * w * T0) / (2 * w)) % per) + per) % per;
        lfo.connect(lg); lg.connect(mod.gain); lfo.start(t + retraso);
        src.connect(hp); hp.connect(bp); bp.connect(mod); mod.connect(g); g.connect(dest);
        cot.escoba = { ctx: ctx, src: src, lfo: lfo, g: g, dest: dest };
      }
      cot.escoba.g.gain.setTargetAtTime(v, t, 0.4);
    }
    function pararEscoba() {
      var e = cot.escoba; if (!e) return; cot.escoba = null;
      try { e.g.gain.setTargetAtTime(0.0001, e.ctx.currentTime, 0.2); } catch (er) {}
      setTimeout(function () { try { e.src.stop(); e.lfo.stop(); e.g.disconnect(); } catch (er) {} }, 900);
    }
    /* la vitrola: un vals de la época (melodía original), con su crujido de disco y su bocina */
    function sonVitrola(o) {
      return 0;                                                          /* la vitrola se quitó (dic. 2026) */
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n || !turnoDe('objeto', 14, 2)) return 14;
      tocarGrabado(n, 'vitrola', o);
      return 14;
    }
    function genVitrola(n, o) {
      var ctx = n.ctx, t = ctx.currentTime + 0.2, d = desde(n, o.x, o.z, 0.3, 10, 'objetos');
      var bocina = filtro(ctx, 'bandpass', 1300, 0.6), lp = filtro(ctx, 'lowpass', 3600, 0.5), hp = filtro(ctx, 'highpass', 260, 0.7), master = ctx.createGain();
      master.gain.setValueAtTime(0.0001, t); master.gain.exponentialRampToValueAtTime(1, t + 0.4); master.gain.setValueAtTime(1, t + 12.6); master.gain.exponentialRampToValueAtTime(0.0001, t + 13.6);
      hp.connect(bocina); bocina.connect(lp); lp.connect(master); master.connect(d);
      var wow = osc(ctx, 'sine', 0.55, t, t + 14), wg = ctx.createGain(); wg.gain.value = 3;
      var NT = function (m) { return 440 * Math.pow(2, (m - 69) / 12); }, b = 0.42;
      var acordes = [[48, [64, 67, 72]], [48, [64, 67, 72]], [43, [62, 65, 71]], [43, [62, 65, 71]], [43, [62, 65, 71]], [43, [62, 65, 71]], [48, [64, 67, 72]], [48, [64, 67, 72]], [53, [65, 69, 72]], [53, [65, 69, 72]], [48, [64, 67, 72]], [43, [62, 65, 71]]];
      var mel = [[76, 0, 79], [84, 83, 81], [79, 0, 77], [74, 0, 77], [81, 79, 77], [76, 0, 74], [76, 0, 79], [84, 0, 88], [86, 84, 81], [77, 0, 81], [79, 76, 72], [74, 0, 0]];
      acordes.forEach(function (ac, i) {
        var t0 = t + i * 3 * b;
        var ob = osc(ctx, 'triangle', NT(ac[0]), t0, t0 + b), eb = ctx.createGain(); env(eb, t0, 0.01, b * 0.4, 0.3, 0.05); ob.connect(eb); eb.connect(hp); wg.connect(ob.frequency);
        [1, 2].forEach(function (k) { ac[1].forEach(function (m) { var oc = osc(ctx, 'triangle', NT(m), t0 + k * b, t0 + k * b + b * 0.6), ec = ctx.createGain(); env(ec, t0 + k * b, 0.01, 0.06, 0.18, 0.012); oc.connect(ec); ec.connect(hp); }); });
        mel[i].forEach(function (m, j) {
          if (!m) return;
          var tt = t0 + j * b, largo = mel[i][j + 1] === 0 ? b * 2 : b, om = osc(ctx, 'sawtooth', NT(m), tt, tt + largo), em = ctx.createGain();
          env(em, tt, 0.03, largo * 0.6, largo * 0.35, 0.022); om.connect(em); em.connect(hp); wg.connect(om.frequency);
        });
      });
      wow.connect(wg);
      /* el crujido del disco (ya dentro de la grabación) */
      for (var tc = t; tc < t + 13.4; tc += 0.2) { var kc = 2 + Math.floor(Math.random() * 4); for (var ic = 0; ic < kc; ic++) clic(n, tc + Math.random() * 0.2, d, 0.004 + Math.random() * 0.006, 2500 + Math.random() * 3000, 1, 0.006); }
      var sis = ruidoFuente(ctx, t, t + 13.8), sbp = filtro(ctx, 'bandpass', 4200, 0.7), sg = ctx.createGain(); env(sg, t, 0.3, 12.6, 0.8, 0.004); sis.connect(sbp); sbp.connect(sg); sg.connect(d);
      return 14;
    }
    /* la máquina de coser: el traqueteo de la aguja y el pedal */
    function sonCoser(o) {
      var n = Sonido.nucleo && Sonido.nucleo(); if (!n || !turnoDe('objeto', 7, 2)) return 7;
      tocarGrabado(n, 'coser', o);
      return 6.9;
    }
    function genCoser(n, o) {
      var ctx = n.ctx, t = ctx.currentTime + 0.1, d = desde(n, o.x, o.z, 0.25, 8, 'objetos'), dur = 6.5, tt = t, k = 0;
      while (tt < t + dur && k < 90) {
        var u = (tt - t) / dur, ritmo = 5 + 6 * Math.sin(Math.PI * Math.min(1, u * 1.15));
        clic(n, tt, d, 0.02, 2600, 2, 0.02); clic(n, tt + 0.035, d, 0.012, 900, 1.5, 0.03);
        if (k % 4 === 0) { var ob = osc(ctx, 'sine', 70, tt, tt + 0.12), eb = ctx.createGain(); env(eb, tt, 0.005, 0.02, 0.08, 0.025); ob.connect(eb); eb.connect(d); }
        tt += 1 / ritmo; k++;
      }
      return dur + 0.4;
    }

    /* ==================================================================
       GAMA: si la sala va lenta mucho rato, el entorno se aligera solo
       ================================================================== */
    /* "Quitar lluvia y clima" del menú: cielo despejado y sin sonido de lluvia; al volver a encenderlo, el clima de verdad */
    var climaQuitado = false;
    function revisarClimaMenu() {
      var fuera = CONFIG.climaActivo === false;
      if (fuera === climaQuitado) return;
      climaQuitado = fuera;
      if (fuera) ponerClima(climaFijo('despejado'), 'menu'); else pedirClima();
    }
    var lento = 0;
    function vigilarGama() {
      var r = escena.systems && escena.systems.rendimiento;
      if (!r || r.enReposo || document.hidden || Museo.abierto) { lento = Math.max(0, lento - 1); return; }
      if (r.escala <= ((r.data && r.data.escalaMin) || 0.6) + 0.001) lento++; else lento = Math.max(0, lento - 1);
      if (lento >= 20) { lento = 0; Gama.bajar(); }                     /* unos diez segundos seguidos a la resolución más baja */
    }
    function rehacerPorGama() {
      if (lluvia) { raiz.remove(lluvia.malla); lluvia.malla.geometry.dispose(); lluvia.malla.material.dispose(); lluvia = null; try { crearLluvia(); } catch (e) {} }
      if (bruma) {
        var g = bruma.capas[0] && bruma.capas[0].geometry;
        bruma.capas.forEach(function (m) { raiz.remove(m); m.material.dispose(); });
        if (g) g.dispose();
        bruma = null; try { crearBruma(); } catch (e) {}
      }
    }

    /* ==================================================================
       CICLO
       ================================================================== */
    var tNubes = 0;
    function cuadro(dt, cam) {
      if (!listo) return false;
      var A = anim(), s = seg(), mueve = false;
      dt = dt || 16;
      ritmo[ritmoI++ & 3] = dt;                                      /* para saber si hay holgura (ver enCalma) */
      if (A) tNubes = s;
      if (lluvia && lluvia.malla.visible) lluvia.malla.material.uniforms.uT.value = s;
      if (nubes && nubes.malla.visible) nubes.malla.material.uniforms.uT.value = tNubes;
      if (bruma) for (var i = 0; i < bruma.capas.length; i++) if (bruma.capas[i].visible) bruma.capas[i].material.uniforms.uT.value = tNubes;
      if (pasoFugaz(dt)) mueve = true;
      pasoAves(dt, s);
      if (pasoGato(dt)) mueve = true;
      if (pasoVista(dt)) mueve = true;
      VIENTO.uT.value += dt / 1000;
      try { if (cuadroCotidiano(dt, cam)) mueve = true; } catch (e) { if (DEPURAR) console.warn('[Vida cotidiana]', e); }
      if (sentado && !Museo.abierto) {
        var cm = jugador.components && jugador.components.caminante;
        if (cm && cm.joy && cm.joy.m > 0.45) levantarse();                  /* el joystick del teléfono también te pone de pie */
      }
      return mueve;
    }
    /* ==================================================================
       FIESTAS EN LA SALA (dic. 2026). Además del papel picado y la mesita de temporada, cada fecha de TU calendario
       (las 12 celebraciones y las 3 temporadas de la portada) pone sus cosas propias en la ENTRADA PRINCIPAL, por
       afuera y a los lados de la puerta (nunca en el paso):
         · Día de Muertos (28 oct – 2 nov): camino de pétalos de cempasúchil desde la puerta, macetas de cempasúchil
           y una mesita con calaveritas y veladoras que se encienden de noche.
         · Fiestas patrias (septiembre): dos banderas a los lados de la puerta y un puesto de elotes con su anafre;
           la noche del 15 y del 16, cohetes en el cielo.
         · Fiestas decembrinas (12 dic – 6 ene): una serie de faroles de papel y luces de colores que cruza por encima
           de la entrada (se encienden de noche) y una olla de ponche en su brasero; el 24 y 25 en la noche, cohetes.
         · Guadalupe (12 dic): un altarcito con su estampa pintada, rosas y veladoras.
         · Año Nuevo (1 ene): cohetes en la noche y un estandarte. · Reyes (6 ene): mesita con la rosca y el chocolate.
         · Día de la Mujer (8 mar): macetas de flores moradas y un cartel de homenaje.
         · Agricultura (2 jul): costales de maíz, canasta de mazorcas de colores y una yunta con su arado.
         · Cine mexicano (15 ago): alfombra roja, marquesina con focos que parpadean y un proyector antiguo.
         · Gestor cultural, Patrimonio y Revolución: su estandarte; la Revolución además, una banca con sombreros
           y cananas.
       Calidad: alta = todo (con cohetes) · media = todo menos los cohetes · baja = nada nuevo (como antes).
       Todo es fijo (una malla) salvo los focos y los cohetes; los demás (gente, niños, recorrido) no lo atraviesan.
       Se apaga con «Quitar adornos» o CONFIG.fiestasEnSala = false. Para verlo sin esperar la fecha:
       sala-3d.html?fiesta=muertos (o guadalupe, cine, …) o ?temporada=posadas.
       ================================================================== */
    var FI = { hecho: false, intentos: 0 };
    try { document.addEventListener('focine-adornos', function () { FI.adornosListos = true; }); } catch (e) {}
    function clavesFiesta() {
      var q = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1] || '';
      if (q === 'ninguna' || CONFIG.calendarioValle === false) return null;
      var d = new Date(), m = d.getMonth() + 1, dia = d.getDate(), tempo = '';
      if (/^(muertos|posadas|patrias)$/.test(q)) tempo = q;
      else if (!q || q === 'fiesta') {
        if ((m === 10 && dia >= 28) || (m === 11 && dia <= 2)) tempo = 'muertos';
        else if ((m === 12 && dia >= 12) || (m === 1 && dia <= 6)) tempo = 'posadas';
        else if (m === 9) tempo = 'patrias';
      }
      var F = window.FOCINE_FIESTA, k = F && F.tema ? F.tema.k : '';
      if (k === 'muertos') tempo = 'muertos'; else if (k === 'independencia') tempo = 'patrias'; else if (k === 'navidad') tempo = 'posadas';
      /* cohetes: Año Nuevo, la noche del 15 y 16 de septiembre, y la de Nochebuena y Navidad */
      var cohetes = k === 'anionuevo' || k === 'independencia' || k === 'navidad' || (m === 9 && (dia === 15 || dia === 16)) || (m === 12 && (dia === 24 || dia === 25)) || (m === 1 && dia === 1);
      if (!tempo && !k) return null;
      return { tempo: tempo, dia: k, cohetes: cohetes };
    }
    function puertaPrincipal() {
      var P = puertas(); if (!P.length) return null;
      var p = pos();
      return P.slice().sort(function (a, b) { return (b.ancho - a.ancho) || (p ? Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z) : 0); })[0];
    }
    /* un lugar libre de afuera junto a la puerta: lado (−1 izquierda / +1 derecha), qué tan lejos del marco y hacia afuera */
    function lugarFiesta(D, lado, lejos, afuera, r) {
      /* dic. 2026: más flexible. A un lado de la puerta, fuera del paso: primero por afuera; si no cabe, por dentro.
         Basta con piso libre y parejo (el mismo plano por donde camina la gente) y espacio alrededor */
      var R = rej(), px = -D.oz, pz = D.ox;
      for (var sentido = 1; sentido >= -1; sentido -= 2) {
        var y0 = pisoEn(D.x + D.ox * 1.2 * K * sentido, D.z + D.oz * 1.2 * K * sentido);
        for (var t = 0; t < 12; t++) {
          var lat = (D.ancho / 2 + (lejos + (t % 6) * 0.35) * K) * (lado || 1), out = (afuera + Math.floor(t / 6) * 0.6) * K * sentido;
          if (!lado) lat = 0;
          var x = D.x + D.ox * out + px * lat, z = D.z + D.oz * out + pz * lat;
          if (R) { var i = R.idx(x, z); if (i < 0 || R.rej.lleno[i] || R.rej.dm[i] < r * 0.8 * K) continue; }
          if (enJardin(x, z, r * K)) continue;
          var y = pisoEn(x, z); if (y == null || (y0 != null && Math.abs(y - y0) > 0.35 * K)) continue;
          var libre = true;
          for (var a = 0; a < 8 && libre; a++) { var an = a / 8 * 6.2832; if (rayo(x, y + 0.5 * K, z, Math.sin(an), 0, Math.cos(an), r * 0.8 * K)) libre = false; }
          if (!libre || FI.puestos.some(function (q) { return Math.hypot(q.x - x, q.z - z) < (q.r + r) * K; })) continue;
          var L = { x: x, y: y, z: z, yaw: Math.atan2(D.ox * sentido, D.oz * sentido), r: r };
          FI.puestos.push(L);
          return L;
        }
        if (!lado) break;
      }
      return null;
    }
    /* ---------- piezas (en metros, mirando hacia +z = hacia quien llega) ---------- */
    function focoEn(L, x, y, z, c, parpadea, noche) { var p = aMundo(L, x, y, z); FI.focos.push({ p: p, c: new THREE.Color(c), b: parpadea || 0, n: noche ? 1 : 0, f: Math.random() * 6 }); }
    function cartel(texto, sub, fondo, tinta) {
      var cv = document.createElement('canvas'); cv.width = 512; cv.height = 256;
      var c = cv.getContext('2d'); c.fillStyle = fondo; c.fillRect(0, 0, 512, 256);
      c.strokeStyle = tinta; c.lineWidth = 10; c.strokeRect(14, 14, 484, 228);
      c.fillStyle = tinta; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = 'bold 44px Georgia, serif'; var t = String(texto); if (c.measureText(t).width > 460) c.font = 'bold 34px Georgia, serif';
      c.fillText(t, 256, sub ? 104 : 128);
      if (sub) { c.font = '26px Georgia, serif'; c.fillText(String(sub), 256, 172); }
      var tx = new THREE.CanvasTexture(cv); if ('colorSpace' in tx) tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
      return tx;
    }
    function placa(L, tex, w, h, x, y, z) {
      var m = sinRaycast(new THREE.Mesh(new THREE.PlaneGeometry(w * K, h * K), new THREE.MeshLambertMaterial({ map: tex })));
      var p = aMundo(L, x, y, z); m.position.set(p[0], p[1], p[2]); m.rotation.y = L.yaw; m.name = 'nocol-fiesta-cartel';
      FI.raiz.add(m); FI.cosas.push(m);
    }
    function poste(Kc, x, z, h, c) { hueso(Kc, [x, 0, z], [x, h, z], 0.035, 0.03, c, 6); Kc.en(x, 0.02, z, 0, function () { this.caja(0.22, 0.04, 0.22, c); }); }
    var PIEZA = {
      bandera: function (Kc, L, Pc) {
        poste(Kc, 0, 0, 2.6, Pc.fierro);
        bola(Kc, [0, 2.62, 0], 0.04, Pc.oro, 1, 1, 1, 6);
        [Pc.verdeB, Pc.blanco, Pc.rojo].forEach(function (c, i) {                       /* verde, blanco y rojo */
          Kc.en(0.12 + i * 0.27 + 0.135, 2.15, 0, 0, function () { this.guardar().girarY(0.08 * Math.sin(i)).caja(0.27, 0.62, 0.012, c).soltar(); });
        });
        bola(Kc, [0.525, 2.16, 0.012], 0.055, Pc.cafe, 1, 1, 0.3, 7);                     /* el escudo, sencillo */
      },
      elotes: function (Kc, L, Pc) {
        Kc.en(0, 0.45, 0, 0, function () { this.caja(1.0, 0.7, 0.55, Pc.madera); });
        [-0.42, 0.42].forEach(function (x) { Kc.en(x, 0.13, 0.3, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.13, 0.13, 0.05, 12, Pc.negro).soltar(); }); });
        Kc.en(-0.2, 0.83, 0, 0, function () { this.cilindro(0.16, 0.13, 0.08, 12, Pc.fierro); });      /* el comal */
        for (var i = 0; i < 4; i++) Kc.en(-0.28 + i * 0.05, 0.89, 0, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.025, 0.028, 0.2, 7, Pc.maiz).soltar(); });
        Kc.en(0.25, 0.9, 0, 0, function () { this.cilindro(0.12, 0.1, 0.22, 10, Pc.barro); });          /* olla de esquites */
        hueso(Kc, [0.45, 0.8, -0.2], [0.45, 2.0, -0.2], 0.02, 0.02, Pc.madera2, 5);
        Kc.en(0.45, 2.05, -0.2, 0, function () { this.cilindro(0, 0.75, 0.3, 8, Pc.rojo); });          /* sombrilla */
        focoEn(L, -0.2, 0.8, 0.12, '#ff7a2a', 0.6, false);                                              /* las brasas */
        Kc.en(0, 1.0, 0.29, 0, function () { this.caja(0.6, 0.18, 0.01, Pc.maiz); });
      },
      macetasCempa: function (Kc, L, Pc) {
        [[-0.35, 0], [0.35, 0.05], [0, -0.3]].forEach(function (q, j) {
          Kc.en(q[0], 0.18, q[1], 0, function () { this.cilindro(0.2, 0.15, 0.36, 12, Pc.barro); });
          for (var i = 0; i < 9; i++) { var an = i / 9 * 6.2832, rr = 0.1 + (i % 2) * 0.05; bola(Kc, [q[0] + Math.cos(an) * rr, 0.48 + (i % 3) * 0.05, q[1] + Math.sin(an) * rr], 0.065, i % 3 ? Pc.flor : Pc.flor2, 1, 0.8, 1, 7); }
          bola(Kc, [q[0], 0.55, q[1]], 0.07, Pc.flor2, 1, 0.8, 1, 7);
        });
      },
      veladoras: function (Kc, L, Pc) {
        mesita(Kc, 0.8, 0.45, 0.62, Pc.madera);
        Kc.en(0, 0.63, 0, 0, function () { this.caja(0.84, 0.01, 0.49, Pc.morado); });
        [[-0.25, 0.05], [0, 0.1], [0.24, 0.02]].forEach(function (q) { bola(Kc, [q[0], 0.68, q[1]], 0.05, Pc.azucar, 1, 0.95, 1, 7); bola(Kc, [q[0] - 0.017, 0.69, q[1] + 0.043], 0.011, Pc.negro, 1, 1, 0.6, 4); bola(Kc, [q[0] + 0.017, 0.69, q[1] + 0.043], 0.011, Pc.negro, 1, 1, 0.6, 4); });
        [-0.33, -0.12, 0.12, 0.33].forEach(function (x, i) { Kc.en(x, 0.68, -0.14, 0, function () { this.cilindro(0.03, 0.03, 0.1, 8, Pc.cera); }); focoEn(L, x, 0.76, -0.14, '#ffc04a', 0.35, true); });
      },
      faroles: function (Kc, L, Pc) {                     /* dos postes y una serie que cruza por encima de la entrada */
        var a = FI.D, w = a.falsa ? 0.75 : (a.ancho / 2 + 1.0 * K) / K;   /* de un lado al otro de la puerta (en metros); en un rincón, cortita */
        poste(Kc, -w, 0, 2.6, Pc.madera2); poste(Kc, w, 0, 2.6, Pc.madera2);
        var n = Math.max(6, Math.round(w * 3)), cols = ['#c0392b', '#2f8a4f', '#e9b949', '#7b2d8f', '#e8741a'];
        for (var i = 0; i <= n * 2; i++) {
          var u = i / (n * 2), x = -w + 2 * w * u, y = 2.5 - Math.sin(u * Math.PI) * 0.35;
          if (i % 2 === 0) hueso(Kc, [x, y, 0], [x + w / n, 2.5 - Math.sin((i + 1) / (n * 2) * Math.PI) * 0.35, 0], 0.005, 0.005, Pc.negro, 3);
          if (i % 2 === 1) {                                                         /* farol de papel con su luz */
            var c = col(cols[i % cols.length]);
            Kc.en(x, y - 0.14, 0, 0, function () { this.cilindro(0.075, 0.075, 0.16, 8, c); });
            focoEn(L, x, y - 0.14, 0, cols[i % cols.length], 0.15, true);
          } else focoEn(L, x, y - 0.03, 0, cols[(i / 2) % cols.length], 0.9, true);  /* foquitos de colores */
        }
      },
      ponche: function (Kc, L, Pc) {
        Kc.en(0, 0.22, 0, 0, function () { this.cilindro(0.28, 0.24, 0.44, 10, Pc.barro2); });           /* brasero */
        Kc.en(0, 0.62, 0, 0, function () { this.cilindro(0.3, 0.22, 0.36, 12, Pc.barro); });             /* olla de ponche */
        Kc.en(0, 0.8, 0, 0, function () { this.cilindro(0.27, 0.27, 0.01, 12, col('#a84a1e')); });
        for (var i = 0; i < 5; i++) bola(Kc, [-0.12 + i * 0.06, 0.81, (i % 2) * 0.06 - 0.03], 0.03, i % 2 ? Pc.maiz : col('#c0392b'), 1, 0.6, 1, 5);   /* tejocotes y guayabas */
        hueso(Kc, [0.18, 0.78, 0], [0.34, 1.05, 0.05], 0.012, 0.012, Pc.madera3, 4);                     /* cucharón */
        focoEn(L, 0, 0.42, 0.25, '#ff6a1a', 0.5, false);
      },
      altarGuadalupe: function (Kc, L, Pc) {
        mesita(Kc, 0.9, 0.5, 0.75, Pc.madera);
        Kc.en(0, 0.76, 0, 0, function () { this.caja(0.94, 0.01, 0.54, Pc.mantel); });
        Kc.en(0, 1.15, -0.2, 0, function () { this.caja(0.42, 0.66, 0.03, Pc.oro); });                 /* marco */
        for (var i = 0; i < 12; i++) { var an = i / 12 * 6.2832; hueso(Kc, [0, 1.15, -0.18], [Math.sin(an) * 0.22, 1.15 + Math.cos(an) * 0.3, -0.18], 0.006, 0.003, Pc.oro, 3); }   /* resplandor */
        [[-0.32, 0.05], [0.32, 0.05], [-0.18, 0.12], [0.18, 0.12]].forEach(function (q) {
          Kc.en(q[0], 0.86, q[1], 0, function () { this.cilindro(0.05, 0.04, 0.18, 8, col('#cfe4f0')); });
          for (var r = 0; r < 4; r++) bola(Kc, [q[0] + (r - 1.5) * 0.025, 1.0 + (r % 2) * 0.03, q[1]], 0.03, col(r % 2 ? '#b31b34' : '#d43a4f'), 1, 0.9, 1, 6);   /* rosas */
        });
        [-0.08, 0.08].forEach(function (x) { Kc.en(x, 0.81, 0.18, 0, function () { this.cilindro(0.035, 0.035, 0.1, 8, col('#c0392b')); }); focoEn(L, x, 0.9, 0.18, '#ffc04a', 0.35, false); });
        FI.alPintar.push(function () {                                                    /* la estampa, pintada (estilizada) */
          var cv = document.createElement('canvas'); cv.width = 256; cv.height = 384; var c = cv.getContext('2d');
          var g = c.createRadialGradient(128, 190, 20, 128, 190, 190); g.addColorStop(0, '#ffe9a8'); g.addColorStop(1, '#d9902a'); c.fillStyle = g; c.fillRect(0, 0, 256, 384);
          c.fillStyle = '#2f6f5e'; c.beginPath(); c.moveTo(128, 70); c.quadraticCurveTo(50, 120, 70, 330); c.lineTo(186, 330); c.quadraticCurveTo(206, 120, 128, 70); c.fill();   /* manto */
          c.fillStyle = '#c0436e'; c.beginPath(); c.moveTo(128, 120); c.quadraticCurveTo(95, 200, 100, 320); c.lineTo(156, 320); c.quadraticCurveTo(161, 200, 128, 120); c.fill(); /* túnica */
          c.fillStyle = '#f3e3c4'; for (var s = 0; s < 18; s++) { c.beginPath(); c.arc(80 + (s * 37) % 100, 140 + (s * 53) % 170, 3, 0, 7); c.fill(); }   /* estrellas */
          c.fillStyle = '#b07a52'; c.beginPath(); c.arc(128, 100, 18, 0, 7); c.fill();
          c.fillStyle = '#1f3d2a'; c.beginPath(); c.ellipse(128, 345, 60, 14, 0, 0, 7); c.fill();       /* la luna */
          var tx = new THREE.CanvasTexture(cv); if ('colorSpace' in tx) tx.colorSpace = THREE.SRGBColorSpace;
          placa(L, tx, 0.36, 0.58, 0, 1.15, -0.183);
        });
      },
      estandarte: function (Kc, L, Pc, op) {
        poste(Kc, -0.5, 0, 2.3, Pc.madera2); poste(Kc, 0.5, 0, 2.3, Pc.madera2);
        hueso(Kc, [-0.5, 2.2, 0], [0.5, 2.2, 0], 0.02, 0.02, Pc.madera2, 5);
        var colF = op.col || ['#c9932f', '#8a2b2b'];
        FI.alPintar.push(function () { placa(L, cartel(op.t, op.s, colF[0], colF[1]), 0.95, 0.5, 0, 1.92, 0.01); });
        Kc.en(0, 1.92, -0.005, 0, function () { this.caja(0.97, 0.52, 0.01, Pc.madera3); });
      },
      rosca: function (Kc, L, Pc) {
        mesita(Kc, 0.9, 0.55, 0.72, Pc.madera);
        Kc.en(0, 0.73, 0, 0, function () { this.caja(0.94, 0.01, 0.59, Pc.mantel); });
        for (var i = 0; i < 18; i++) { var an = i / 18 * 6.2832; bola(Kc, [Math.cos(an) * 0.2, 0.77, Math.sin(an) * 0.14], 0.06, Pc.pan, 1, 0.6, 1, 6);
          if (i % 3 === 0) bola(Kc, [Math.cos(an) * 0.2, 0.81, Math.sin(an) * 0.14], 0.025, col(['#2f8a4f', '#c0392b', '#e9b949'][i % 9 / 3 | 0]), 1.6, 0.5, 0.6, 5); }   /* ate */
        Kc.en(0.36, 0.82, 0.12, 0, function () { this.cilindro(0.06, 0.05, 0.18, 10, Pc.barro); });   /* jarro de chocolate */
        [-0.3, -0.2].forEach(function (x) { Kc.en(x, 0.77, 0.18, 0, function () { this.cilindro(0.035, 0.03, 0.08, 8, Pc.barro2); }); });
      },
      floresMoradas: function (Kc, L, Pc) {
        [[-0.3, 0], [0.3, 0]].forEach(function (q) {
          Kc.en(q[0], 0.2, q[1], 0, function () { this.cilindro(0.18, 0.14, 0.4, 12, Pc.barro); });
          for (var i = 0; i < 10; i++) { var an = i / 10 * 6.2832, rr = 0.08 + (i % 2) * 0.06; hueso(Kc, [q[0], 0.4, q[1]], [q[0] + Math.cos(an) * rr, 0.62 + (i % 3) * 0.06, q[1] + Math.sin(an) * rr], 0.008, 0.006, Pc.verde, 3); bola(Kc, [q[0] + Math.cos(an) * rr, 0.64 + (i % 3) * 0.06, q[1] + Math.sin(an) * rr], 0.045, i % 3 ? Pc.morado : col('#b45bc9'), 1, 0.8, 1, 6); }
        });
      },
      cartelMujer: function (Kc, L, Pc) {
        PIEZA.estandarte(Kc, L, Pc, { t: '8 de marzo', s: 'Memoria y reconocimiento a las mujeres del valle', col: ['#f1e6f4', '#6a2d7f'] });
      },
      costales: function (Kc, L, Pc) {
        [[-0.3, 0, 0], [0.12, 0.05, 0.3], [-0.1, -0.25, -0.2]].forEach(function (q) { bola(Kc, [q[0], 0.3, q[1]], 0.22, Pc.costal, 0.9, 1.4, 0.8, 8); bola(Kc, [q[0], 0.62, q[1]], 0.09, Pc.costal, 0.9, 0.6, 0.8, 6); });
        Kc.en(0.42, 0.12, 0.1, 0, function () { this.cilindro(0.24, 0.18, 0.24, 12, Pc.varas2); });     /* canasta */
        var cm = ['#e9c45a', '#7b2d8f', '#c0392b', '#2b2b6b', '#f3efe4'];
        for (var i = 0; i < 8; i++) Kc.en(0.42 + (i % 4 - 1.5) * 0.08, 0.27, 0.1 + ((i / 4) | 0) * 0.08 - 0.04, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.032, 0.035, 0.2, 7, col(cm[i % cm.length])).soltar(); });   /* mazorcas de colores */
      },
      yunta: function (Kc, L, Pc) {
        Kc.en(0, 0.75, 0.3, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.05, 0.05, 1.3, 8, Pc.madera2).soltar(); });   /* yugo */
        [-0.4, 0.4].forEach(function (x) { hueso(Kc, [x, 0.75, 0.3], [x, 0.55, 0.3], 0.025, 0.025, Pc.madera2, 5); });
        hueso(Kc, [0, 0.72, 0.3], [0, 0.35, -0.9], 0.035, 0.03, Pc.madera, 6);                         /* timón */
        hueso(Kc, [0, 0.35, -0.9], [0, 0.03, -0.75], 0.04, 0.02, Pc.fierro, 5);                         /* reja del arado */
        hueso(Kc, [0, 0.4, -0.95], [0.15, 0.95, -1.25], 0.025, 0.02, Pc.madera, 5);                     /* mancera */
      },
      marquesina: function (Kc, L, Pc) {
        poste(Kc, -0.6, 0, 2.5, Pc.negro); poste(Kc, 0.6, 0, 2.5, Pc.negro);
        Kc.en(0, 2.05, 0, 0, function () { this.caja(1.5, 0.7, 0.1, col('#8a2b2b')); });
        for (var i = 0; i < 14; i++) { var x = -0.7 + (i % 7) * 0.233, y = i < 7 ? 2.39 : 1.71; focoEn(L, x, y, 0.07, '#ffd27a', 1, false); }
        for (var j = 0; j < 2; j++) focoEn(L, j ? 0.74 : -0.74, 2.05, 0.07, '#ffd27a', 1, false);
        FI.alPintar.push(function () { placa(L, cartel('HOY · DÍA DEL CINE', 'La memoria del valle en pantalla', '#1d1a17', '#f2c14e'), 1.3, 0.55, 0, 2.05, 0.056); });
      },
      proyector: function (Kc, L, Pc) {
        [[-0.25, -0.15], [0.25, -0.15], [0, 0.25]].forEach(function (q) { hueso(Kc, [0, 1.05, 0], [q[0], 0, q[1]], 0.018, 0.015, Pc.fierro, 4); });   /* tripié */
        Kc.en(0, 1.18, 0, 0, function () { this.caja(0.3, 0.24, 0.42, Pc.negro); });
        [-0.12, 0.12].forEach(function (z) { Kc.en(0, 1.45, z, 0, function () { this.guardar().girarZ(Math.PI / 2).cilindro(0.14, 0.14, 0.04, 14, Pc.fierro).soltar(); }); });   /* las dos bobinas */
        Kc.en(0, 1.18, 0.25, 0, function () { this.guardar().girarX(Math.PI / 2).cilindro(0.05, 0.06, 0.1, 10, Pc.laton).soltar(); });   /* lente */
        focoEn(L, 0, 1.18, 0.31, '#fff2c2', 0.2, false);
      },
      bancaRevolucion: function (Kc, L, Pc) {
        Kc.en(0, 0.42, 0, 0, function () { this.caja(1.3, 0.06, 0.38, Pc.madera); });
        [-0.55, 0.55].forEach(function (x) { Kc.en(x, 0.2, 0, 0, function () { this.caja(0.08, 0.4, 0.34, Pc.madera2); }); });
        [-0.32, 0.3].forEach(function (x, i) {                                            /* sombreros de ala ancha */
          Kc.en(x, 0.47, 0, 0, function () { this.cilindro(0.26, 0.26, 0.015, 16, i ? Pc.palma : Pc.fieltro); });
          Kc.en(x, 0.55, 0, 0, function () { this.cilindro(0.07, 0.1, 0.16, 12, i ? Pc.palma2 : Pc.fieltro); });
        });
        for (var c2 = 0; c2 < 2; c2++) {                                                  /* cananas cruzadas */
          var z0 = c2 ? -0.08 : 0.1;
          hueso(Kc, [-0.05, 0.46, z0], [0.15, 0.46, z0 - 0.02], 0.02, 0.02, Pc.cafe, 5);
          for (var b = 0; b < 6; b++) Kc.en(-0.04 + b * 0.035, 0.49, z0 - 0.003 * b, 0, function () { this.cilindro(0.006, 0.006, 0.05, 5, Pc.laton); });
        }
      }
    };
    /* el camino de pétalos (Muertos) o la alfombra roja (Cine): desde la puerta hacia afuera */
    function caminoFiesta(D, tipo) {
      var R = rej(), pts = [];
      for (var d = 0.6 * K; d <= 7 * K; d += 0.25 * K) {
        var x = D.x + D.ox * d, z = D.z + D.oz * d;
        if (R && !pasoLibre(R.idx(x, z), R, 0.3)) break;
        var y = pisoEn(x, z); if (y == null) break;
        pts.push([x, y, z]);
      }
      if (pts.length < 4) return;
      var px = -D.oz, pz = D.ox;
      if (tipo === 'alfombra') {
        var w = Math.min(D.ancho * 0.6, 1.3 * K), pos = [], idx = [];
        pts.forEach(function (q, i) { pos.push(q[0] - px * w / 2, q[1] + 0.012 * K, q[2] - pz * w / 2, q[0] + px * w / 2, q[1] + 0.012 * K, q[2] + pz * w / 2); if (i) idx.push(2 * i - 2, 2 * i - 1, 2 * i, 2 * i - 1, 2 * i + 1, 2 * i); });
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        var m = sinRaycast(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x9a1f24, side: THREE.DoubleSide }))); m.name = 'nocol-fiesta-alfombra';
        FI.raiz.add(m); FI.cosas.push(m);
        return;
      }
      var n = Math.min(260, pts.length * 14), geo = new THREE.CircleGeometry(0.035 * K, 6); geo.rotateX(-Math.PI / 2);
      var inst = sinRaycast(new THREE.InstancedMesh(geo, new THREE.MeshLambertMaterial({ color: 0xffffff }), n)); inst.name = 'nocol-fiesta-petalos';
      var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3(1, 1, 1), C = new THREE.Color(), ancho = Math.min(D.ancho * 0.45, 0.9 * K);
      for (var i = 0; i < n; i++) {
        var q = pts[Math.floor(Math.random() * pts.length)], l = (Math.random() - 0.5) * ancho * (0.6 + Math.random() * 0.5);
        V.set(q[0] + px * l + (Math.random() - 0.5) * 0.1 * K, q[1] + 0.006 * K + Math.random() * 0.004 * K, q[2] + pz * l + (Math.random() - 0.5) * 0.1 * K);
        Q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.random() * 6.28); S.setScalar(0.7 + Math.random() * 0.6);
        M.compose(V, Q, S); inst.setMatrixAt(i, M); inst.setColorAt(i, C.set(Math.random() < 0.75 ? '#f39a1d' : (Math.random() < 0.5 ? '#e86d0e' : '#7b2d8f')));
      }
      FI.raiz.add(inst); FI.cosas.push(inst);
    }
    /* ---------- más piezas para adentro ---------- */
    PIEZA.velasPiso = function (Kc, L, Pc) {                                 /* círculo de veladoras con pétalos (Muertos) */
      for (var i = 0; i < 7; i++) { var an = i / 7 * 6.2832, x = Math.cos(an) * 0.32, z = Math.sin(an) * 0.32;
        Kc.en(x, 0.06, z, 0, function () { this.cilindro(0.04, 0.04, 0.12, 8, i % 2 ? Pc.cera : col('#c0436e')); }); focoEn(L, x, 0.14, z, '#ffc04a', 0.4, false); }
      for (var p = 0; p < 24; p++) { var a2 = Math.random() * 6.28, r = Math.random() * 0.3; bola(Kc, [Math.cos(a2) * r, 0.01, Math.sin(a2) * r], 0.03, p % 4 ? Pc.flor : Pc.morado, 1, 0.3, 1, 5); }
      bola(Kc, [0, 0.1, 0], 0.09, Pc.azucar, 1, 0.95, 1, 8); bola(Kc, [-0.03, 0.11, 0.08], 0.018, Pc.negro, 1, 1, 0.5, 4); bola(Kc, [0.03, 0.11, 0.08], 0.018, Pc.negro, 1, 1, 0.5, 4);
    };
    PIEZA.nochebuenas = function (Kc, L, Pc) {                              /* macetas de nochebuena (diciembre) */
      [[-0.28, 0], [0.28, 0.04]].forEach(function (q) {
        Kc.en(q[0], 0.17, q[1], 0, function () { this.cilindro(0.17, 0.13, 0.34, 12, Pc.barro); });
        for (var i = 0; i < 12; i++) { var an = i / 12 * 6.2832, rr = 0.07 + (i % 3) * 0.05, y = 0.42 + (i % 2) * 0.06;
          bola(Kc, [q[0] + Math.cos(an) * rr, y, q[1] + Math.sin(an) * rr], 0.07, i % 4 === 3 ? Pc.verde : col('#b3172b'), 1.3, 0.35, 0.8, 5); }
        bola(Kc, [q[0], 0.5, q[1]], 0.025, Pc.maiz, 1, 1, 1, 5);
      });
    };
    PIEZA.pinataPie = function (Kc, L, Pc) {                                /* piñata de siete picos en su horca (al centro) */
      Kc.en(0, 0.03, 0, 0, function () { this.caja(0.45, 0.06, 0.45, Pc.madera2); });
      hueso(Kc, [0, 0, 0], [0, 2.1, 0], 0.03, 0.025, Pc.madera2, 6); hueso(Kc, [0, 2.08, 0], [0.55, 2.08, 0], 0.022, 0.02, Pc.madera2, 5);
      hueso(Kc, [0.55, 2.08, 0], [0.55, 1.8, 0], 0.004, 0.004, Pc.varas2, 3);
      bola(Kc, [0.55, 1.62, 0], 0.15, Pc.barro, 1, 1, 1, 10);
      var cs = ['#c0392b', '#e9b949', '#2f8a4f', '#7b2d8f', '#e8741a', '#2b5f9e', '#c0436e'];
      [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0.7, -0.7, 0.7]].forEach(function (d, i) {
        var c = col(cs[i]), b = [0.55 + d[0] * 0.13, 1.62 + d[1] * 0.13, d[2] * 0.13], t = [0.55 + d[0] * 0.38, 1.62 + d[1] * 0.38, d[2] * 0.38];
        hueso(Kc, b, t, 0.07, 0.012, c, 6);
        hueso(Kc, t, [t[0], t[1] - 0.18, t[2]], 0.012, 0.004, col(cs[(i + 2) % 7]), 3);   /* las tiras */
      });
    };
    PIEZA.floresRojas = function (Kc, L, Pc) {                              /* rosas en cubetas (Guadalupe) */
      [[-0.22, 0], [0.22, 0], [0, -0.22]].forEach(function (q) {
        Kc.en(q[0], 0.15, q[1], 0, function () { this.cilindro(0.13, 0.11, 0.3, 10, col('#8a8f96')); });
        for (var i = 0; i < 9; i++) { var an = i / 9 * 6.2832, rr = 0.04 + (i % 2) * 0.05; hueso(Kc, [q[0], 0.3, q[1]], [q[0] + Math.cos(an) * rr, 0.55 + (i % 3) * 0.05, q[1] + Math.sin(an) * rr], 0.006, 0.005, Pc.verde, 3);
          bola(Kc, [q[0] + Math.cos(an) * rr, 0.57 + (i % 3) * 0.05, q[1] + Math.sin(an) * rr], 0.035, col(i % 3 ? '#b31b34' : '#d43a4f'), 1, 0.85, 1, 6); }
      });
    };
    PIEZA.campanaPie = function (Kc, L, Pc) {                               /* la campana del Grito en su marco */
      [-0.4, 0.4].forEach(function (x) { hueso(Kc, [x, 0, 0], [x, 1.6, 0], 0.035, 0.03, Pc.madera2, 6); });
      hueso(Kc, [-0.45, 1.58, 0], [0.45, 1.58, 0], 0.04, 0.04, Pc.madera2, 6);
      Kc.en(0, 1.32, 0, 0, function () { this.cilindro(0.1, 0.24, 0.36, 14, Pc.laton); });
      bola(Kc, [0, 1.14, 0], 0.035, Pc.fierro, 1, 1, 1, 6);
      [Pc.verdeB, Pc.blanco, Pc.rojo].forEach(function (c, i) { hueso(Kc, [-0.4 + i * 0.02, 1.5 - i * 0.05, 0.03], [-0.25 + i * 0.03, 1.0 - i * 0.05, 0.03], 0.03, 0.02, c, 4); });   /* listones */
    };
    PIEZA.juguetes = function (Kc, L, Pc) {                                 /* juguetes de madera (Reyes) */
      Kc.en(0, 0.18, 0, 0, function () { this.caja(0.7, 0.36, 0.4, Pc.madera3); });
      Kc.en(-0.18, 0.45, 0, 0, function () { this.cilindro(0.07, 0.0, 0.14, 10, col('#c0392b')); });                     /* trompo */
      bola(Kc, [-0.18, 0.54, 0], 0.07, col('#e9b949'), 1, 0.6, 1, 8);
      hueso(Kc, [0.12, 0.42, 0], [0.3, 0.42, 0], 0.05, 0.05, Pc.madera, 6); bola(Kc, [0.33, 0.5, 0], 0.06, Pc.madera, 1.2, 1, 0.8, 6);   /* caballito */
      [0.14, 0.28].forEach(function (x) { hueso(Kc, [x, 0.42, 0], [x, 0.36, 0], 0.015, 0.015, Pc.madera2, 4); });
      bola(Kc, [0.05, 0.42, 0.12], 0.05, col('#2b5f9e'), 1, 1, 1, 8);                                                     /* pelota */
    };
    PIEZA.butacas = function (Kc, L, Pc) {                                  /* dos butacas de cine antiguas */
      [-0.3, 0.3].forEach(function (x) {
        Kc.en(x, 0.42, 0, 0, function () { this.caja(0.5, 0.08, 0.45, col('#8a1f24')); });
        Kc.en(x, 0.72, -0.21, 0, function () { this.guardar().girarX(-0.12).caja(0.5, 0.55, 0.08, col('#8a1f24')).soltar(); });
        [-0.26, 0.26].forEach(function (dx) { Kc.en(x + dx, 0.32, 0, 0, function () { this.caja(0.04, 0.64, 0.45, Pc.fierro); }); });
      });
    };
    PIEZA.magueyMaceta = function (Kc, L, Pc) {
      Kc.en(0, 0.2, 0, 0, function () { this.cilindro(0.26, 0.2, 0.4, 12, Pc.barro); });
      for (var i = 0; i < 11; i++) { var an = i / 11 * 6.2832, inc = 0.5 + (i % 3) * 0.2;
        hueso(Kc, [0, 0.4, 0], [Math.cos(an) * 0.45 * Math.cos(inc - 0.3), 0.4 + 0.55 * Math.sin(inc), Math.sin(an) * 0.45 * Math.cos(inc - 0.3)], 0.05, 0.006, col('#6f9a7e'), 4); }
    };
    PIEZA.piramide = function (Kc, L, Pc) {                                 /* maquetita de la Pirámide del Sol (Patrimonio) */
      mesita(Kc, 0.7, 0.55, 0.7, Pc.madera);
      for (var i = 0; i < 5; i++) { var w = 0.5 - i * 0.09; Kc.en(0, 0.73 + i * 0.05, 0, 0, function () { this.caja(w, 0.05, w, col(i % 2 ? '#b8915e' : '#a47e4e')); }); }
    };
    /* qué se pone en cada fecha: en los rincones junto al muro (pared) y unas pocas al centro de los cuartos grandes */
    var ADENTRO = {
      muertos: { pared: ['macetasCempa', 'veladoras'], centro: ['velasPiso'] },
      patrias: { pared: ['bandera', 'elotes'], centro: ['campanaPie'] },
      posadas: { pared: ['nochebuenas', 'ponche', 'faroles'], centro: ['pinataPie'] },
      guadalupe: { pared: ['altarGuadalupe', 'floresRojas'], centro: [] },
      anionuevo: { pared: ['estandarte'], centro: [] },
      reyes: { pared: ['rosca', 'juguetes'], centro: [] },
      mujer: { pared: ['floresMoradas', 'cartelMujer'], centro: [] },
      agricultura: { pared: ['costales', 'magueyMaceta'], centro: ['yunta'] },
      cine: { pared: ['marquesina', 'proyector', 'butacas'], centro: [] },
      gestor: { pared: ['estandarte'], centro: [] },
      patrimonio: { pared: ['estandarte', 'piramide'], centro: [] },
      revolucion: { pared: ['estandarte', 'bancaRevolucion'], centro: [] }
    };
    var EST = { anionuevo: ['¡Feliz Año Nuevo!', 'Desde el Valle de Teotihuacán', ['#1d1a17', '#e9b949']], gestor: ['Día del Gestor Cultural', 'Gracias a quienes sostienen la cultura', ['#f4ead2', '#2f6e6a']],
      patrimonio: ['Patrimonio Mundial', 'Cuidemos la memoria del valle', ['#f4ead2', '#3e6f8f']], revolucion: ['20 de noviembre', 'Día de la Revolución Mexicana', ['#f4ead2', '#1f5a3a']] };
    /* lugares al centro de los cuartos grandes: lejos de muros, de obras y de todo lo puesto, bien separados */
    function centrosLibres(cuantos, usados) {
      var R = rej(); if (!R || !cuantos) return [];
      var rj = R.rej, obras = puntosDeObras(), sal = [], cand = [];
      for (var i = 0; i < rj.N; i += 3) {
        if (rj.lleno[i] || rj.dm[i] < 2.4 * K) continue;
        var x = R.cx(i), z = R.cz(i);
        if (mapa && abierto(x, z)) continue;                                   /* solo adentro */
        cand.push(i);
      }
      var lejosDe = function (x, z, L, d) { return L.every(function (q) { return Math.hypot(q.x - x, q.z - z) > d; }); };
      var obrasXZ = obras.map(function (o) { return { x: o.ox, z: o.oz }; }).concat(obras.map(function (o) { return { x: o.x, z: o.z }; }));
      cand.sort(function () { return Math.random() - 0.5; });
      for (var k = 0; k < cand.length && sal.length < cuantos; k++) {
        var c = cand[k], x2 = R.cx(c), z2 = R.cz(c);
        if (!lejosDe(x2, z2, obrasXZ, 3.2 * K) || !lejosDe(x2, z2, usados, 4.5 * K) || !lejosDe(x2, z2, sal, 9 * K)) continue;
        if (!pasoLibre(c, R, 0.9)) continue;
        var y = pisoEn(x2, z2); if (y == null) continue;
        sal.push({ x: x2, y: y, z: z2, yaw: Math.random() * 6.28, r: 0.7, centro: true });
      }
      return sal;
    }
    function armarFiestas() {
      if (FI.hecho) return;
      var C = clavesFiesta(); if (!C) { FI.hecho = true; console.info('[Sala 3D] Fiestas en la sala: hoy no hay fecha del calendario (pruébalo con ?fiesta=cine o ?temporada=posadas)'); return; }
      if (!Gama.alMenos('media') || sinAdornos()) return;                     /* en baja: nada nuevo */
      if (FI.esperaRincones) return;
      if (++FI.intentos > 90) { FI.hecho = true; console.info('[Sala 3D] Fiestas en la sala: no se pudieron poner (' + (FI.porque || 'sin datos del edificio') + ')'); return; }
      if (!rej() || !colisiones()) { FI.porque = 'el plano del museo aún no está listo'; return; }
      var S = sala3d(); if (!S || !S.lugaresPoco) { FI.porque = 'el buscador de rincones no está listo'; return; }
      if (!FI.adornosListos && S3D.AdornosSecciones && FI.intentos < 40) { FI.porque = 'esperando a los adornos de las secciones'; return; }   /* primero ellos, para no encimarse */
      /* qué piezas tocan (la fecha del día primero, luego la temporada) */
      var pared = [], centro = [];
      [C.dia, C.tempo].forEach(function (k) { var A = ADENTRO[k]; if (!A) return; A.pared.forEach(function (n) { if (pared.indexOf(n) < 0) pared.push(n); }); A.centro.forEach(function (n) { if (centro.indexOf(n) < 0) centro.push(n); }); });
      if (!pared.length && !centro.length && !C.cohetes) { FI.hecho = true; return; }
      FI.esperaRincones = true;
      /* TODO EL MUSEO: rincones libres junto al muro en cada sección (nunca frente a cuadros, vitrinas ni en el paso)
         y además en los espacios vacíos de todo el edificio */
      var previos = rinconesUsados(), metaG = CONFIG.rinconesVida, alta = Gama.alMenos('alta');
      try { if (S3D.AdornosSecciones && S3D.AdornosSecciones.usados) previos = previos.concat(S3D.AdornosSecciones.usados()); } catch (e) {}
      CONFIG.rinconesVida = alta ? 22 : 12;
      try {
        S.lugaresPoco(K, previos, function (L) {
          L = (L || []).filter(function (q) { return q && !(mapa && abierto(q.x, q.z)) && !enJardin(q.x, q.z, 0.6 * K); });   /* nada afuera */
          var porSec = {}, pool = [];
          L.forEach(function (q) { if (q.seccion) (porSec[q.seccion] = porSec[q.seccion] || []).push(q); else pool.push(q); });
          var porSeccion = alta ? 2 : 1, items = [], ip = 0, usados = previos.slice();
          var meter = function (q) { var y = q.y != null ? q.y : pisoEn(q.x, q.z); if (y == null) return; var n = pared[ip++ % pared.length]; items.push({ n: n, L: { x: q.x, y: y, z: q.z, yaw: q.yaw || 0, r: 0.6 } }); usados.push({ x: q.x, z: q.z }); };
          if (pared.length) {
            Object.keys(porSec).sort(function (a, b) { return +a - +b; }).forEach(function (s) { porSec[s].slice(0, porSeccion).forEach(meter); });
            var extra = Math.min(pool.length, alta ? 10 : 5);                       /* recepción, pasillos y cuartos sin sección: unas cuantas */
            pool.slice(0, extra).forEach(meter);
          }
          var Ce = centrosLibres(centro.length ? (alta ? 3 : 2) : 0, usados);
          Ce.forEach(function (q, i) { items.push({ n: centro[i % centro.length], L: q }); });
          construirFiestas(C, items);
        });
      } finally { CONFIG.rinconesVida = metaG; }
    }
    function construirFiestas(C, items) {
      if (FI.hecho) return;
      FI.hecho = true; FI.C = C; FI.focos = []; FI.alPintar = []; FI.cosas = [];
      FI.puestos = items.map(function (it) { return it.L; });
      FI.raiz = new THREE.Group(); FI.raiz.name = 'fiestas-en-la-sala';
      var Kc = new S3D.Maqueta._Constructor(), Pc = pal(), puestas = 0, cuenta = {};
      items.forEach(function (it) {
        var L = it.L, op = {};
        if (it.n === 'estandarte') { var e = EST[C.dia] || ['Celebramos', '', ['#f4ead2', '#5c3c24']]; op = { t: e[0], s: e[1], col: e[2] }; }
        FI.D = { x: L.x, z: L.z, ox: Math.sin(L.yaw), oz: Math.cos(L.yaw), ancho: 1.6 * K, falsa: true };   /* (para la serie de faroles, cortita) */
        Kc.guardar().mover(L.x, L.y, L.z).girarY(L.yaw).escalar(K, K, K);
        try { PIEZA[it.n](Kc, L, Pc, op); puestas++; cuenta[it.n] = (cuenta[it.n] || 0) + 1; } catch (e) { if (DEPURAR) console.warn('[Fiestas]', it.n, e); }
        Kc.soltar();
      });
      if (Kc.pos && Kc.pos.length) { var mm = malla(Kc); mm.name = 'fiesta-piezas'; FI.raiz.add(mm); FI.cosas.push(mm); FI.solido = mm; }
      FI.alPintar.forEach(function (f) { try { f(); } catch (e) {} });
      if (FI.focos.length) {
        var gF = new THREE.SphereGeometry(0.03 * K, 6, 4), iF = sinRaycast(new THREE.InstancedMesh(gF, new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), FI.focos.length));
        iF.name = 'nocol-fiesta-focos'; iF.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        var M4f = new THREE.Matrix4();
        FI.focos.forEach(function (f, i) { M4f.makeTranslation(f.p[0], f.p[1], f.p[2]); iF.setMatrixAt(i, M4f); iF.setColorAt(i, f.c); });
        FI.raiz.add(iF); FI.cosas.push(iF); FI.iFocos = iF;
      }
      var b = cajaEdificio();
      FI.D = { x: b ? (b.min.x + b.max.x) / 2 : 0, z: b ? (b.min.z + b.max.z) / 2 : 0, ox: 0, oz: 1, ancho: 2 * K };   /* (centro del edificio, para los cohetes) */
      /* que nadie la atraviese: tú chocas con ella y la gente que camina la rodea */
      var ent = document.createElement('a-entity'); ent.id = 'fiestas-en-la-sala';
      escena.appendChild(ent);
      var listo = function () {
        ent.object3D.add(FI.raiz);
        var y0 = pisoReal();
        if (FI.solido) ent.setAttribute('colisionable', 'excluir: nocol, sincol; alturaMin: ' + (y0 + 0.1).toFixed(2) + '; alturaMax: ' + (y0 + 1.8 * K).toFixed(2));
        var olvidar = function () { FI.puestos.forEach(function (q) { olvidarChoques(q.x, q.z, (q.r + 0.8) * K); }); try { BUSQ.clear(); } catch (e) {} };
        setTimeout(olvidar, 1500); setTimeout(olvidar, 5000);
      };
      if (ent.hasLoaded) listo(); else ent.addEventListener('loaded', listo);
      if (C.cohetes && Gama.alMenos('alta')) prepararCohetes();
      actividad(400);
      console.info('[Sala 3D] Fiestas en la sala: ' + [C.tempo, C.dia].filter(Boolean).join(' + ') + ' · ' + puestas + ' piezas por todo el museo (' +
        Object.keys(cuenta).map(function (k) { return k + ' ' + cuenta[k]; }).join(', ') + ')' + (C.cohetes ? ' · cohetes de noche' : ''));
    }
    /* ---------- cohetes: estallidos de colores sobre el edificio, solo de noche (calidad alta) ---------- */
    function prepararCohetes() {
      var N = 900, g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(N * 3), 3).setUsage(THREE.DynamicDrawUsage));
      var m = sinRaycast(new THREE.Points(g, new THREE.PointsMaterial({ size: 0.16 * K, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })));
      m.frustumCulled = false; m.name = 'nocol-fiesta-cohetes'; FI.raiz.add(m);
      FI.cohetes = { m: m, N: N, P: [], sig: 0 };
    }
    var COL_COHETE = ['#ffd24a', '#ff4a6a', '#4ad8ff', '#7cff6a', '#ff9a2a', '#d07aff', '#ffffff'];
    function cuadroFiestas(s, p) {
      if (!FI.raiz) return false;
      var ver = !sinAdornos() && Gama.alMenos('media'); FI.raiz.visible = ver;
      if (!ver || !p) return false;
      var noche = fase() === 'noche', ahora = performance.now(), t = ahora / 1000, pedir = false;
      var cerca = true;                                                       /* (las piezas están por todo el museo) */
      if (FI.iFocos && cerca && animan()) {
        var C2 = new THREE.Color();
        FI.focos.forEach(function (f, i) {
          var luz = f.n && !noche ? 0.35 : 1;                                    /* de día casi apagados */
          var bl = f.b ? 1 - f.b * (0.5 + 0.5 * Math.sin(t * (2 + f.b * 4) + f.f)) * 0.55 : 1;
          C2.copy(f.c).multiplyScalar(luz * bl); FI.iFocos.setColorAt(i, C2);
        });
        FI.iFocos.instanceColor.needsUpdate = true; pedir = true;
      }
      var CO = FI.cohetes;
      if (CO) {
        var activo = noche && animan() && Math.hypot(p.x - FI.D.x, p.z - FI.D.z) < 80 * K;
        CO.m.visible = activo || CO.P.length > 0;
        if (activo && ahora > CO.sig && CO.P.length < CO.N - 90) {             /* un estallido nuevo */
          CO.sig = ahora + 700 + Math.random() * 1500;
          var b = cajaEdificio(), cx = b ? (b.min.x + b.max.x) / 2 : FI.D.x, cz = b ? (b.min.z + b.max.z) / 2 : FI.D.z, top = b ? b.max.y : PISO + 8 * K;
          var X = cx + (Math.random() - 0.5) * 16 * K, Z = cz + (Math.random() - 0.5) * 16 * K, Y = top + (8 + Math.random() * 7) * K, c = new THREE.Color(COL_COHETE[Math.floor(Math.random() * COL_COHETE.length)]);
          for (var k = 0; k < 80; k++) {
            var u = Math.random() * 2 - 1, th = Math.random() * 6.2832, r = Math.sqrt(1 - u * u), v = (3 + Math.random() * 1.5) * K;
            CO.P.push({ x: X, y: Y, z: Z, vx: r * Math.cos(th) * v, vy: u * v + 0.8 * K, vz: r * Math.sin(th) * v, t: 0, vida: 1.6 + Math.random() * 0.9, c: c });
          }
          tronidoCohete(X, Z);
        }
        if (CO.P.length) {
          var P = CO.m.geometry.attributes.position.array, Cc = CO.m.geometry.attributes.color.array, n = 0;
          CO.P = CO.P.filter(function (q) { q.t += s; return q.t < q.vida; });
          CO.P.forEach(function (q) {
            q.vy -= 2.2 * K * s; q.vx *= (1 - 1.2 * s); q.vz *= (1 - 1.2 * s); q.vy *= (1 - 0.8 * s);
            q.x += q.vx * s; q.y += q.vy * s; q.z += q.vz * s;
            var a = 1 - q.t / q.vida, br = a * a * (0.7 + 0.3 * Math.sin(q.t * 40 + q.x));
            P[n * 3] = q.x; P[n * 3 + 1] = q.y; P[n * 3 + 2] = q.z; Cc[n * 3] = q.c.r * br; Cc[n * 3 + 1] = q.c.g * br; Cc[n * 3 + 2] = q.c.b * br; n++;
          });
          CO.m.geometry.setDrawRange(0, n); CO.m.geometry.attributes.position.needsUpdate = true; CO.m.geometry.attributes.color.needsUpdate = true;
          pedir = true;
        }
      }
      return pedir;
    }
    function tronidoCohete(x, z) {                                              /* un «¡pum!» lejano */
      try {
        var n = Sonido.nucleo && Sonido.nucleo(); if (!n || !n.ctx || !n.ruido || n.ctx.state !== 'running' || CONFIG.sonidosEdificio === false) return;
        var ctx = n.ctx, p = pos(), d = p ? Math.hypot(p.x - x, p.z - z) / K : 20, t = ctx.currentTime + 0.25 + d / 340;
        var src = ctx.createBufferSource(); src.buffer = n.ruido; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 380;
        var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09 * Math.min(1, 25 / Math.max(5, d)), t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
        src.connect(lp); lp.connect(g); g.connect(n.destino || ctx.destination); src.start(t, Math.random()); src.stop(t + 1);
      } catch (e) {}
    }

    /* ==================================================================
       MÚSICA DE FIESTA (dic. 2026 · v2). En las fechas de tu calendario la música de la sala ES la de la fiesta:
       el radio de época y la banda lejana se callan y suenan solo estas piezas (S3D.MusicaFiesta.manda()).
       Cada fecha tiene SU música (tres estilos propios cada una) y cada pieza se compone al momento: tonalidad,
       tempo, acordes, melodía y quién la lleva cambian cada vez, así que nunca suena igual.
         · Cómo suena bonito: los instrumentos no son tonos sueltos. Las cuerdas pulsadas (guitarra, requinto,
           vihuela, jarana, bajo sexto, guitarrón, arpa…) se modelan como cuerdas reales (Karplus-Strong); la marimba,
           las campanas y el piano con sus parciales; violines, trompetas, flauta, clarinete y acordeón con su timbre,
           vibrato, ataque y portamento. Se tocan con sus ritmos (sesquialtera del son, vals ranchero, bolero, danzón,
           polka norteña…), con segundas voces en terceras (como el mariachi), rellenos, introducción y remate.
         · Todo se GRABA de una vez con OfflineAudioContext (en su propio hilo, con reverberación de sala) y suena
           como un solo audio: nada de cientos de nodos vivos ni tirones. La preparación se reparte en ratos libres.
         · Va por el canal «Música» del mezclador. CONFIG.musicaFiestas = false la apaga; CONFIG.volumenFiesta (1)
           la sube o baja; CONFIG.silencioFiesta = [mín, máx] s entre pieza y pieza (10–24).
         · Modo debug (?debug=1): panel → 🔊 Sonidos → «Música de fiesta» (cada estilo de cada fecha, una al azar
           y «siguiente») e «Instrumentos de la música de fiesta» (cada instrumento por separado).
       ================================================================== */
    var MusicaFiesta = (function () {
      var R = Math.random;
      function az(a, b) { return a + R() * (b - a); }
      function el(L) { return L[Math.floor(R() * L.length)]; }
      function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
      function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
      var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;

      /* ---------- 1. INSTRUMENTOS ----------
         k: cuerda (pulsada) · modal (golpeada con parciales) · piano · perc (sin altura) · arco · metal · flauta ·
         clar · lengueta · tuba · pad (sostenidas). centro: dónde le gusta tocar la melodía; lo: piso del bajo. */
      var INST = {
        violin: { k: 'arco', centro: 74, vol: 0.5, pan: 0.22, eq: [['peaking', 320, 1.2, 3], ['peaking', 2900, 1.4, 4], ['highshelf', 6500, 0, -9]], rev: 0.42, vib: [5.6, 0.0065, 0.14], seccion: 1 },
        cello: { k: 'arco', centro: 50, lo: 36, vol: 0.45, pan: -0.12, eq: [['lowpass', 2600, 0.7]], rev: 0.4, vib: [4.9, 0.005, 0.2] },
        trompeta: { k: 'metal', centro: 69, vol: 0.46, pan: -0.22, eq: [['peaking', 1400, 1, 3], ['highshelf', 5500, 0, -7]], rev: 0.36, vib: [5.8, 0.0045, 0.22] },
        flauta: { k: 'flauta', centro: 79, vol: 0.5, pan: 0.16, eq: [['highshelf', 7000, 0, -4]], rev: 0.48, vib: [5.1, 0.0035, 0.1] },
        clarinete: { k: 'clar', centro: 66, vol: 0.45, pan: 0.26, eq: [['lowpass', 4200, 0.7]], rev: 0.36, vib: [5, 0.0015, 0.3] },
        acordeon: { k: 'lengueta', centro: 68, vol: 0.4, pan: 0.1, eq: [['peaking', 1200, 0.8, 3], ['lowpass', 5200, 0.7]], rev: 0.3 },
        tuba: { k: 'tuba', centro: 40, lo: 34, vol: 0.62, pan: 0, eq: [['lowpass', 1000, 0.7]], rev: 0.25 },
        cuerdas: { k: 'pad', centro: 60, vol: 0.3, pan: 0, eq: [['lowpass', 2200, 0.7]], rev: 0.65 },
        guitarra: { k: 'cuerda', centro: 64, lo: 40, vol: 0.52, pan: -0.3, eq: [['peaking', 110, 1, 4], ['peaking', 2400, 1, 2]], rev: 0.36, P: { dur: 2.4, t60: 3, brillo: 0.5, pos: 0.18 } },
        requinto: { k: 'cuerda', centro: 72, lo: 52, vol: 0.62, pan: 0.14, eq: [['peaking', 2800, 1, 3]], rev: 0.42, P: { dur: 2, t60: 2.4, brillo: 0.8, pos: 0.12, s: 0.45 } },
        vihuela: { k: 'cuerda', centro: 66, lo: 52, vol: 0.46, pan: 0.36, eq: [['highpass', 190, 0.7], ['peaking', 3000, 1, 3]], rev: 0.26, P: { dur: 0.9, t60: 0.7, brillo: 0.9, pos: 0.1 } },
        jarana: { k: 'cuerda', centro: 66, lo: 52, vol: 0.46, pan: 0.32, eq: [['highpass', 170, 0.7]], rev: 0.3, P: { dur: 1.2, t60: 1.1, brillo: 0.85, pos: 0.14, coro: 1 } },
        concha: { k: 'cuerda', centro: 66, lo: 52, vol: 0.42, pan: 0.3, eq: [['highpass', 220, 0.7]], rev: 0.4, P: { dur: 1, t60: 0.9, brillo: 0.95, pos: 0.1, coro: 1 } },
        bajosexto: { k: 'cuerda', centro: 57, lo: 40, vol: 0.5, pan: -0.26, eq: [['peaking', 150, 1, 3]], rev: 0.3, P: { dur: 2.2, t60: 2.4, brillo: 0.65, pos: 0.16, coro: 1, octava: 1 } },
        guitarron: { k: 'cuerda', centro: 40, lo: 36, vol: 0.9, pan: -0.1, eq: [['lowpass', 1700, 0.7], ['peaking', 90, 1, 4]], rev: 0.2, P: { dur: 2, t60: 1.7, brillo: 0.38, pos: 0.2 } },
        bajo: { k: 'cuerda', centro: 40, lo: 36, vol: 0.85, pan: 0, eq: [['lowpass', 1300, 0.7]], rev: 0.22, P: { dur: 1.6, t60: 1.1, brillo: 0.25, pos: 0.25 } },
        quinta: { k: 'cuerda', centro: 45, lo: 40, vol: 0.75, pan: -0.15, eq: [['lowpass', 2300, 0.7]], rev: 0.26, P: { dur: 1.8, t60: 1.5, brillo: 0.45, pos: 0.18 } },
        arpa: { k: 'cuerda', centro: 71, lo: 41, vol: 0.55, pan: -0.12, eq: [['peaking', 180, 1, 2]], rev: 0.52, P: { dur: 3, t60: 3.4, brillo: 0.6, pos: 0.3 } },
        marimba: { k: 'modal', centro: 74, lo: 55, vol: 0.6, pan: 0.1, eq: [], rev: 0.42, M: 'marimba' },
        marimbaB: { k: 'modal', centro: 50, lo: 43, vol: 0.72, pan: -0.15, eq: [['lowpass', 2500, 0.7]], rev: 0.36, M: 'marimbaB' },
        celesta: { k: 'modal', centro: 79, lo: 72, vol: 0.4, pan: 0.2, eq: [], rev: 0.56, M: 'celesta' },
        campanita: { k: 'modal', centro: 86, lo: 79, vol: 0.3, pan: 0.25, eq: [], rev: 0.56, M: 'glock' },
        campana: { k: 'modal', centro: 55, lo: 50, vol: 0.34, pan: -0.2, eq: [], rev: 0.62, M: 'campana' },
        timbal: { k: 'modal', centro: 45, lo: 41, vol: 0.5, pan: 0, eq: [], rev: 0.4, M: 'timbal' },
        piano: { k: 'piano', centro: 72, lo: 36, vol: 0.55, pan: 0, eq: [], rev: 0.4, D: 1.2 },
        pianoViejo: { k: 'piano', centro: 72, lo: 36, vol: 0.55, pan: 0, eq: [['peaking', 900, 0.8, 3], ['highshelf', 4500, 0, -6]], rev: 0.26, D: 7 },
        bombo: { k: 'perc', vol: 0.7, pan: 0, eq: [], rev: 0.25 }, platillo: { k: 'perc', vol: 0.35, pan: 0.2, eq: [], rev: 0.35 },
        tarola: { k: 'perc', vol: 0.45, pan: -0.1, eq: [], rev: 0.3 }, sonaja: { k: 'perc', vol: 0.32, pan: 0.3, eq: [], rev: 0.35 },
        maraca: { k: 'perc', vol: 0.3, pan: 0.35, eq: [], rev: 0.3 }, guiro: { k: 'perc', vol: 0.35, pan: -0.3, eq: [], rev: 0.3 },
        bongoA: { k: 'perc', vol: 0.4, pan: 0.25, eq: [], rev: 0.3 }, bongoB: { k: 'perc', vol: 0.42, pan: 0.2, eq: [], rev: 0.3 },
        huehuetl: { k: 'perc', vol: 0.75, pan: 0, eq: [], rev: 0.4 }, ayoyote: { k: 'perc', vol: 0.3, pan: -0.25, eq: [], rev: 0.35 },
        zapateado: { k: 'perc', vol: 0.45, pan: 0, eq: [['lowpass', 2500, 0.7]], rev: 0.3 }
      };
      /* la segunda voz (terceras) es el mismo instrumento del otro lado */
      ['trompeta', 'violin', 'requinto', 'acordeon', 'clarinete', 'flauta', 'marimba'].forEach(function (k) {
        var o = {}; for (var c in INST[k]) o[c] = INST[k][c];
        o.pan = -INST[k].pan * 0.9; o.vol = INST[k].vol * 0.85; o.base = k; INST[k + '2'] = o;
      });
      var NOMBRE_I = { violin: 'Violines', cello: 'Violonchelo', trompeta: 'Trompetas', flauta: 'Flauta', clarinete: 'Clarinete', acordeon: 'Acordeón', tuba: 'Tuba',
        cuerdas: 'Cuerdas de fondo', guitarra: 'Guitarra', requinto: 'Requinto', vihuela: 'Vihuela', jarana: 'Jarana', concha: 'Concha de concheros', bajosexto: 'Bajo sexto',
        guitarron: 'Guitarrón', bajo: 'Contrabajo', quinta: 'Quinta huapanguera', arpa: 'Arpa', marimba: 'Marimba', marimbaB: 'Marimba grave', celesta: 'Celesta',
        campanita: 'Campanitas', campana: 'Campana de iglesia', timbal: 'Timbal', piano: 'Piano', pianoViejo: 'Piano viejo (cine mudo)', bombo: 'Bombo', platillo: 'Platillo',
        tarola: 'Tarola', sonaja: 'Sonajas', maraca: 'Maracas', guiro: 'Güiro', bongoA: 'Bongó agudo', bongoB: 'Bongó grave', huehuetl: 'Huéhuetl', ayoyote: 'Ayoyotes', zapateado: 'Zapateado' };

      /* ---------- 2. MUESTRAS hechas aquí mismo (cuerdas, marimba, campanas, piano, percusión) ---------- */
      var BANCO = {}, nBanco = 0;
      function muestra(nombre, m, sr) {
        var k = nombre + ':' + m + ':' + sr; if (BANCO[k]) return BANCO[k];
        if (nBanco > 150) { BANCO = {}; nBanco = 0; }                       /* tope de memoria (~40 MB) */
        var I = INST[nombre], x = I.k === 'cuerda' ? cuerda(m, sr, I.P) : I.k === 'modal' ? modal(m, sr, I.M) : I.k === 'piano' ? piano(m, sr, I.D) : perc(nombre, sr);
        var pk = 0, i; for (i = 0; i < x.length; i++) { var a = x[i] < 0 ? -x[i] : x[i]; if (a > pk) pk = a; }
        if (pk > 0) { pk = 1 / pk; for (i = 0; i < x.length; i++) x[i] *= pk; }
        nBanco++; return (BANCO[k] = x);
      }
      /* cuerda pulsada: Karplus-Strong con afinación fina (pasa-todo), posición del dedo y brillo */
      function unaCuerda(out, f, sr, t60, P, amp) {
        var S = P.s == null ? 0.5 : P.s, per = sr / f, L = Math.floor(per - S - 0.1), fr = per - S - L;
        if (L < 2) { L = 2; fr = 0.5; }
        var c = (1 - fr) / (1 + fr), buf = new Float32Array(L), i, y = 0, a = 0.12 + 0.85 * P.brillo;
        for (i = 0; i < L; i++) { y += a * ((R() * 2 - 1) - y); buf[i] = y; }
        var pp = Math.max(1, Math.round(L * (P.pos || 0.15))), tmp = buf.slice(), mu = 0;
        for (i = 0; i < L; i++) { buf[i] = tmp[i] - 0.85 * tmp[(i + pp) % L]; mu += buf[i]; }
        mu /= L; for (i = 0; i < L; i++) buf[i] -= mu;
        var g = Math.pow(10, -3 / (t60 * f)), prev = 0, apx = 0, apy = 0, idx = 0, N = out.length;
        for (i = 0; i < N; i++) {
          var x = buf[idx], lp = (1 - S) * x + S * prev; prev = x;
          var ap = c * lp + apx - c * apy; apx = lp; apy = ap;
          buf[idx] = ap * g; out[i] += x * amp;
          if (++idx >= L) idx = 0;
        }
      }
      function cuerda(m, sr, P) {
        var f = hz(m), t60 = lim(P.t60 * Math.pow(220 / f, 0.3), 0.25, 7), dur = Math.min(P.dur, t60 * 1.15 + 0.08);
        var N = Math.max(64, Math.floor(sr * dur)), out = new Float32Array(N), i;
        unaCuerda(out, f, sr, t60, P, 1);
        if (P.coro) unaCuerda(out, f * 1.0018, sr, t60 * 0.92, P, 0.75);    /* cuerdas dobles: un poco desafinadas, como en la jarana */
        if (P.octava && m < 55) unaCuerda(out, f * 2.003, sr, t60 * 0.7, P, 0.45);   /* órdenes en octava del bajo sexto */
        var A = Math.floor(sr * 0.0015); for (i = 0; i < A && i < N; i++) out[i] *= i / A;
        return out;
      }
      /* golpeadas: suma de parciales que se apagan cada uno a su ritmo (marimba 1:4:10, campanas inarmónicas) */
      var MODOS = {
        marimba: function (f) { var t = lim(1.25 * Math.pow(330 / f, 0.6), 0.3, 2.4); return { dur: Math.min(2.4, t + 0.2), p: [[1, 1, t], [3.93, 0.34, t * 0.22], [9.21, 0.1, t * 0.09]], ruido: 0.08 }; },
        marimbaB: function (f) { var t = lim(1.5 * Math.pow(330 / f, 0.5), 0.5, 2.6); return { dur: Math.min(2.6, t + 0.2), p: [[1, 1, t], [3.93, 0.16, t * 0.2], [9.21, 0.03, t * 0.08]], ruido: 0.04 }; },
        celesta: function (f) { var t = lim(2.2 * Math.pow(523 / f, 0.35), 0.6, 3); return { dur: t + 0.2, p: [[1, 1, t], [2, 0.1, t * 0.4], [3, 0.05, t * 0.2], [4.1, 0.03, t * 0.15]], ruido: 0.02 }; },
        glock: function (f) { var t = lim(2.6 * Math.pow(1046 / f, 0.3), 0.8, 3.2); return { dur: t + 0.2, p: [[1, 1, t], [2.76, 0.35, t * 0.35], [5.4, 0.15, t * 0.18], [8.93, 0.07, t * 0.1]], ruido: 0.03 }; },
        campana: function () { return { dur: 5.5, p: [[0.5, 0.4, 6], [1, 0.55, 4.6], [1.19, 0.42, 3.6], [1.5, 0.28, 3], [2, 0.7, 3.2], [2.52, 0.22, 2], [3.01, 0.2, 1.6], [4.08, 0.12, 1.1], [5.3, 0.06, 0.7]], ruido: 0.05 }; },
        timbal: function () { return { dur: 2.2, p: [[1, 1, 1.4], [1.5, 0.45, 0.9], [1.98, 0.3, 0.7], [2.44, 0.18, 0.45], [2.9, 0.1, 0.3]], ruido: 0.25 }; }
      };
      /* un parcial senoidal que se apaga (con un segundo apagado opcional: golpe rápido + resonancia larga) */
      function parcial(out, fr, sr, amp, t60, amp2, t602) {
        var w = 2 * Math.PI * fr / sr, k2 = 2 * Math.cos(w), a = 0, b = Math.sin(w), e = amp, d = Math.pow(10, -3 / (t60 * sr)), N = out.length;
        var e2 = amp2 || 0, d2 = t602 ? Math.pow(10, -3 / (t602 * sr)) : 0;
        for (var i = 0; i < N; i++) { out[i] += (e + e2) * a; e *= d; e2 *= d2; var nx = k2 * b - a; a = b; b = nx; if (e + e2 < 1e-5) break; }
      }
      function modal(m, sr, tipo) {
        var f = hz(m), D = MODOS[tipo](f), N = Math.floor(sr * D.dur), out = new Float32Array(N), i;
        D.p.forEach(function (q) { var fr = f * q[0]; if (fr < sr * 0.42) parcial(out, fr, sr, q[1], q[2]); });
        var nR = Math.floor(sr * 0.006), y = 0;
        for (i = 0; i < nR && i < N; i++) { y += 0.3 * ((R() * 2 - 1) - y); out[i] += D.ruido * y * Math.pow(1 - i / nR, 2); }
        var A = Math.floor(sr * 0.001); for (i = 0; i < A && i < N; i++) out[i] *= i / A;
        return out;
      }
      /* piano: parciales con inarmonía y dos cuerdas por nota que baten (el viejo, más desafinado) */
      function piano(m, sr, cents) {
        var f = hz(m), dur = lim(2.3 * Math.pow(262 / f, 0.25), 1, 2.8), N = Math.floor(sr * dur), out = new Float32Array(N), i;
        var B = 0.00012 * Math.pow(2, (m - 48) / 18), nP = Math.min(8, Math.floor(sr * 0.4 / f)), tL = lim(5.5 * Math.pow(262 / f, 0.7), 0.8, 9);
        for (var n = 1; n <= nP; n++) {
          var fn = f * n * Math.sqrt(1 + B * n * n), amp = Math.pow(n, -1.25) * (0.55 + 0.45 * Math.abs(Math.sin(Math.PI * n / 7.3))) * (n > 1 ? 0.85 : 1);
          var tl = tL / Math.pow(n, 0.6), tr = 0.35 / Math.pow(n, 0.3);
          for (var sg = -1; sg <= 1; sg += 2) {
            var fc = fn * (1 + sg * cents * 0.000578);
            if (fc < sr * 0.42) parcial(out, fc, sr, 0.18 * amp, tl, 0.32 * amp, tr);
          }
        }
        var nR = Math.floor(sr * 0.004), y = 0;
        for (i = 0; i < nR && i < N; i++) { y += 0.2 * ((R() * 2 - 1) - y); out[i] += 0.05 * y; }
        var A = Math.floor(sr * 0.002); for (i = 0; i < A && i < N; i++) out[i] *= i / A;
        return out;
      }
      function perc(nombre, sr) {
        var dur = { bombo: 0.8, platillo: 1.6, tarola: 0.45, sonaja: 0.4, maraca: 0.14, guiro: 0.24, bongoA: 0.3, bongoB: 0.35, huehuetl: 1.3, ayoyote: 0.16, zapateado: 0.16 }[nombre] || 0.3;
        var N = Math.floor(sr * dur), x = new Float32Array(N), i, j, q;
        function ruido() { return R() * 2 - 1; }
        function caida(c) { return Math.exp(-c / sr); }                     /* apagados multiplicativos: nada de exp() por muestra */
        /* tono que cae de f0 a f1 (parche de tambor) */
        function tono(f0, f1, cae, a) { var ph = 0, e = a, de = caida(cae), gl = 1, dg = caida(30); for (j = 0; j < N && e > 1e-4; j++) { ph += 2 * Math.PI * (f1 + (f0 - f1) * gl) / sr; if (ph > 6.2831853) ph -= 6.2831853; gl *= dg; x[j] += e * Math.sin(ph); e *= de; } }
        /* ruido filtrado: lp (0–1, 1 = brillante) o pasa-altos */
        function soplo(a, cae, lp, alto, desde, ataque) { var e = a, de = caida(cae), y = 0, p1 = 0, o = desde || 0, at = ataque ? Math.floor(ataque * sr) : 0; for (j = o; j < N && e > 1e-4; j++) { var r = ruido(), v; if (alto) { v = r - p1; p1 = r; } else { y += lp * (r - y); v = y; } x[j] += e * v * (at && j - o < at ? (j - o) / at : 1); e *= de; } }
        /* parcial metálico (seno por recurrencia) */
        function metal(fq, a, cae, desde) { if (fq >= sr * 0.42) return; var w = 2 * Math.PI * fq / sr, k2 = 2 * Math.cos(w), ph = R() * 6, s0 = Math.sin(ph), s1 = Math.sin(ph + w), e = a, de = caida(cae); for (j = desde || 0; j < N && e > 1e-4; j++) { x[j] += e * s0; var nx = k2 * s1 - s0; s0 = s1; s1 = nx; e *= de; } }
        switch (nombre) {
          case 'bombo': tono(95, 52, 5.5, 1); soplo(0.5, 30, 0.08); break;
          case 'platillo': soplo(0.6, 3.2, 0, true, 0, 0.0025); [3150, 4380, 5890, 7220].forEach(function (fq) { metal(fq, 0.05, 4); }); break;
          case 'tarola': tono(200, 185, 28, 0.6); soplo(0.7, 16, 0, true); break;
          case 'sonaja': [0, 0.012, 0.026].forEach(function (d0, k) { var o = Math.floor(d0 * sr); [5600, 6650, 7720, 8810, 10100].forEach(function (fq) { metal(fq, 0.16 / (k + 1), 18, o); }); }); soplo(0.25, 30, 0, true); break;
          case 'maraca': soplo(1, 45, 0, true, 0, 0.004); break;
          case 'guiro': for (q = 0; q < 12; q++) { var o2 = Math.floor(q * 0.017 * sr), l2 = Math.floor(0.003 * sr), amp = Math.sin(Math.PI * (q + 0.5) / 12), p1 = 0; for (i = 0; i < l2 && o2 + i < N; i++) { var r = ruido(); x[o2 + i] += amp * (r - p1) * (1 - i / l2); p1 = r; } } break;
          case 'bongoA': tono(440, 390, 14, 1); soplo(0.3, 60, 0, true); break;
          case 'bongoB': tono(320, 272, 11, 1); soplo(0.25, 60, 0, true); break;
          case 'huehuetl': tono(82, 63, 3.8, 1); tono(150, 128, 7, 0.25); soplo(0.5, 18, 0.06); break;
          case 'ayoyote': for (q = 0; q < 40; q++) { var o3 = Math.floor(R() * 0.09 * sr), l3 = Math.floor(0.001 * sr) + 2, a3 = az(0.3, 1), p3 = 0; for (i = 0; i < l3 && o3 + i < N; i++) { var r3 = ruido(); x[o3 + i] += a3 * (r3 - p3); p3 = r3; } } break;
          default: soplo(0.8, 40, 0.25); tono(125, 125, 45, 0.6);            /* zapateado: tacón sobre la tarima */
        }
        return x;
      }
      /* ---------- 3. TEORÍA: escalas, acordes, ritmos ---------- */
      var ESC7 = { mayor: [0, 2, 4, 5, 7, 9, 11], menor: [0, 2, 3, 5, 7, 8, 10], dorico: [0, 2, 3, 5, 7, 9, 10] };
      function escala(raiz, modo, penta) {
        var E = ESC7[modo] || ESC7.mayor, PE = penta ? (modo === 'mayor' ? [0, 2, 4, 7, 9] : [0, 3, 5, 7, 10]) : null, Z = { raiz: raiz, modo: modo, L: PE ? 5 : 7 };
        Z.g7 = function (g, a) {
          var k = ((g % 7) + 7) % 7, m = raiz + E[k] + 12 * Math.floor(g / 7);
          if (a) { if (modo !== 'mayor' && a.g % 7 === 4 && k === 6) m++; if (a.dd && k === 3) m++; }   /* sensible en la dominante; II7 (dominante de la dominante) */
          return m;
        };
        Z.mel = function (g, a) { if (!PE) return Z.g7(g, a); var k = ((g % 5) + 5) % 5; return raiz + PE[k] + 12 * Math.floor(g / 5); };
        Z.pcs = function (a) { var s = {}; [0, 2, 4].concat(a.s ? [6] : []).forEach(function (o) { s[((Z.g7(a.g + o, a) % 12) + 12) % 12] = 1; }); return s; };
        Z.del = function (g, a) { return !!Z.pcs(a)[((Z.mel(g, a) % 12) + 12) % 12]; };
        Z.cerca = function (g, a, dir) { for (var d = 0; d < 5; d++) { var o = dir > 0 ? [d, -d] : [-d, d]; for (var j = 0; j < 2; j++) if (Z.del(g + o[j], a)) return g + o[j]; } return g; };
        return Z;
      }
      var ARM = {
        mayor: { ante: [[0, 3, 0, 4], [0, 0, 3, 4], [0, 5, 1, 4], [0, 3, 1, 4], [0, 4, 0, 4], [0, 5, 3, 4]], cons: [[0, 3, 4, 0], [0, 5, 4, 0], [3, 4, 0, 0], [0, 1, 4, 0], [5, 3, 4, 0]],
          bAnte: [[3, 3, 0, 0], [3, 0, 3, 4], [5, 5, 3, 4], [3, 4, 0, 5], [5, 2, 3, 4]], bCons: [[3, 4, 0, 0], [0, 3, 4, 0], [3, 0, 4, 0]] },
        menor: { ante: [[0, 3, 0, 4], [0, 5, 3, 4], [0, 6, 5, 4], [0, 3, 6, 4]], cons: [[0, 3, 4, 0], [5, 3, 4, 0], [3, 4, 0, 0], [0, 6, 4, 0]],
          bAnte: [[2, 2, 6, 6], [2, 6, 2, 4], [5, 2, 3, 4], [5, 5, 2, 4]], bCons: [[3, 4, 0, 0], [5, 3, 4, 0]] },
        ranchera: { ante: [[0, 0, 4, 4], [0, 0, 0, 4]], cons: [[4, 4, 0, 0], [4, 4, 4, 0]], bAnte: [[3, 3, 0, 0], [0, 0, 3, 3]], bCons: [[4, 4, 0, 0], [0, 4, 0, 0]] },
        son: { ante: [[0, 3, 4, 4], [0, 4, 0, 4], [0, 0, 4, 4], [0, 3, 0, 4]], cons: [[0, 3, 4, 0], [3, 4, 0, 0], [4, 4, 0, 0]], bAnte: [[3, 3, 0, 0], [3, 0, 4, 0]], bCons: [[4, 4, 0, 0], [3, 4, 0, 0]] },
        danzon: { ante: [[0, 1, 4, 0], [0, 5, 1, 4], [0, 3, 1, 4]], cons: [[1, 4, 0, 0], [3, 4, 0, 0], [0, 1, 4, 0]], bAnte: [[5, 1, 4, 0], [3, 3, 0, 5], [5, 5, 1, 4]], bCons: [[1, 4, 0, 0]] },
        drone: { ante: [[0, 0, 0, 0], [0, 0, 6, 0], [0, 6, 0, 0]], cons: [[0, 6, 0, 0], [0, 0, 0, 0]], bAnte: [[5, 5, 6, 6], [3, 3, 0, 0]], bCons: [[6, 6, 0, 0]] }
      };
      /* ritmos de un compás: [inicio, duración] en pulsos (6 = seis por ocho, contado en corcheas) */
      var RIT = {
        2: [[[0, 0.5], [0.5, 0.5], [1, 1]], [[0, 1], [1, 1]], [[0, 0.75], [0.75, 0.25], [1, 1]], [[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5]], [[0, 1.5], [1.5, 0.5]], [[0, 1], [1, 0.5], [1.5, 0.5]]],
        3: [[[0, 1], [1, 1], [2, 1]], [[0, 2], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 1], [1, 2]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 1]], [[0, 2], [2, 0.5], [2.5, 0.5]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1]]],
        4: [[[0, 1], [1, 1], [2, 2]], [[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 2], [2, 1], [3, 1]], [[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 2]], [[0, 1], [1, 0.5], [1.5, 0.5], [2, 1], [3, 1]], [[0, 1.5], [1.5, 0.5], [2, 1], [3, 1]]],
        6: [[[0, 2], [2, 1], [3, 2], [5, 1]], [[0, 1], [1, 1], [2, 1], [3, 3]], [[0, 2], [2, 1], [3, 3]], [[0, 3], [3, 1], [4, 1], [5, 1]], [[0, 1], [1, 1], [2, 1], [3, 2], [5, 1]], [[0, 2], [2, 2], [4, 2]], [[0, 1], [1, 1], [2, 1], [3, 1], [4, 1], [5, 1]]]
      };
      var SINC = { 4: [[[0, 0.5], [0.5, 1], [1.5, 0.5], [2, 1], [3, 1]], [[0, 1], [1, 0.5], [1.5, 1], [2.5, 0.5], [3, 1]]], 2: [[[0, 0.25], [0.25, 0.5], [0.75, 0.25], [1, 1]]] };
      var CAD = { 2: [[[0, 2]], [[0, 1.5], [1.5, 0.5]]], 3: [[[0, 3]], [[0, 2], [2, 1]]], 4: [[[0, 4]], [[0, 3], [3, 1]], [[0, 2], [2, 2]]], 6: [[[0, 6]], [[0, 3], [3, 3]], [[0, 5], [5, 1]]] };
      var FUERTE = { 2: [0, 1], 3: [0], 4: [0, 2], 6: [0, 3] };

      /* ---------- 4. LOS ESTILOS: tres por fecha ---------- */
      var VAR = {
        marimbaAnimas: { nombre: 'Son de marimba para las ánimas', P: 3, pulso: [0.34, 0.4], modo: 'menor', tonos: [57, 59, 62], turnos: [['marimba']], terceras: { marimba: 1 }, tremolo: true, patron: 'marimba', acomp: { bajo: 'marimbaB', chord: 'marimba' }, remate: 'sostenido' },
        valsOfrenda: { nombre: 'Vals de la ofrenda', P: 3, pulso: [0.4, 0.46], modo: 'menor', tonos: [57, 62, 64], turnos: [['violin'], ['requinto'], ['violin'], ['violin']], terceras: { requinto: 1 }, relleno: 'requinto', portamento: 0.5, patron: 'vals', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        procesion: { nombre: 'Procesión de veladoras', P: 4, pulso: [0.6, 0.7], modo: 'menor', tonos: [57, 62], turnos: [['flauta'], ['violin'], ['flauta']], patron: 'procesion', acomp: { arpegio: 'guitarra' }, intro: 1, remate: 'campana', cuerdasFondo: true },
        sonJalisciense: { nombre: 'Son jalisciense', P: 6, pulso: [0.17, 0.2], tonos: [60, 62, 65, 67], armonia: 'son', turnos: [['trompeta'], ['violin'], ['trompeta'], ['violin', 'trompeta']], terceras: { trompeta: 1, violin: 1 }, relleno: 'violin', llamado: true, patron: 'sesquialtera', acomp: { rasgueo: 'vihuela', guitarra: 'guitarra', bajo: 'guitarron' }, remate: 'mariachi' },
        rancheraValseada: { nombre: 'Ranchera valseada', P: 3, pulso: [0.32, 0.38], tonos: [60, 62, 65, 67], armonia: 'ranchera', turnos: [['violin'], ['trompeta'], ['violin'], ['violin', 'trompeta']], terceras: { trompeta: 1, violin: 1 }, relleno: 'trompeta', portamento: 0.5, patron: 'valsRanchera', acomp: { rasgueo: 'vihuela', guitarra: 'guitarra', bajo: 'guitarron' }, remate: 'mariachi' },
        marchaBanda: { nombre: 'Marcha de la banda del pueblo', P: 2, pulso: [0.26, 0.3], tonos: [58, 63, 65], turnos: [['trompeta'], ['clarinete'], ['trompeta'], ['trompeta', 'clarinete']], terceras: { trompeta: 1, clarinete: 1 }, patron: 'marcha', acomp: { bajo: 'tuba', armonia: 'clarinete' }, remate: 'mariachi' },
        fanfarriaGrito: { nombre: 'Fanfarria del Grito', P: 4, pulso: [0.42, 0.48], tonos: [60, 62, 65], turnos: [['trompeta'], ['trompeta', 'violin'], ['trompeta']], terceras: { trompeta: 1 }, llamado: true, patron: 'fanfarria', acomp: { bajo: 'tuba' }, remate: 'campana', cuerdasFondo: true },
        cantoPosada: { nombre: 'Canto de posada', P: 2, pulso: [0.36, 0.42], tonos: [62, 64, 67], turnos: [['flauta'], ['violin'], ['flauta'], ['violin', 'flauta']], terceras: { violin: 1 }, patron: 'posada', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        villancicoCampanitas: { nombre: 'Villancico de campanitas', P: 3, pulso: [0.34, 0.4], tonos: [60, 65, 67], turnos: [['campanita'], ['flauta'], ['campanita', 'flauta']], relleno: 'celesta', patron: 'villancico', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'campana' },
        pinata: { nombre: 'Rompiendo la piñata', P: 2, pulso: [0.23, 0.27], tonos: [60, 62, 65, 67], armonia: 'ranchera', turnos: [['acordeon'], ['trompeta'], ['acordeon'], ['acordeon', 'trompeta']], terceras: { acordeon: 1, trompeta: 1 }, patron: 'polka', acomp: { rasgueo: 'guitarra', bajo: 'bajo', perc: 'sonaja' }, remate: 'mariachi' },
        nochePaz: { nombre: 'Noche de paz (tradicional, 1818)', trad: 'nochePaz', pulso: [0.34, 0.39], tonos: [60, 62, 65], turnos: [['flauta'], ['violin', 'celesta']], patron: 'arpegio', paso: 1, acomp: { arpegio: 'arpa' }, cuerdasFondo: true, remate: 'campana', veces: 2 },
        arrullo: { nombre: 'Arrullo del niño', P: 6, pulso: [0.26, 0.3], tonos: [60, 62, 65], turnos: [['flauta'], ['celesta'], ['flauta', 'celesta']], patron: 'arpegio', acomp: { arpegio: 'arpa' }, cuerdasFondo: true, remate: 'sostenido' },
        llegadaReyes: { nombre: 'Llegada de los tres reyes', P: 4, pulso: [0.48, 0.54], modo: 'menor', tonos: [57, 62], turnos: [['clarinete'], ['trompeta'], ['flauta', 'clarinete']], terceras: { trompeta: 1 }, patron: 'fanfarria', acomp: { bajo: 'tuba' }, remate: 'campana' },
        serenataRequinto: { nombre: 'Serenata de requinto', P: 4, pulso: [0.6, 0.68], tonos: [60, 62, 64, 65], turnos: [['requinto']], terceras: { requinto: 1 }, patron: 'bolero', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        alabanza: { nombre: 'Alabanza a la Morenita', P: 3, pulso: [0.4, 0.46], tonos: [60, 62, 65], turnos: [['violin'], ['violin'], ['trompeta'], ['violin', 'trompeta']], terceras: { violin: 1, trompeta: 1 }, portamento: 0.45, patron: 'valsRanchera', acomp: { rasgueo: 'vihuela', guitarra: 'guitarra', bajo: 'guitarron' }, remate: 'mariachi' },
        concheros: { nombre: 'Danza de concheros', P: 4, pulso: [0.33, 0.37], modo: 'menor', penta: true, armonia: 'drone', tonos: [57, 62], turnos: [['flauta']], patron: 'concheros', acomp: { rasgueo: 'concha' }, remate: 'tambor', saltos: [-1, 1, -1, 1, 2, -2] },
        auld: { nombre: 'Auld Lang Syne (tradicional)', trad: 'auld', pulso: [0.55, 0.62], tonos: [60, 62, 65], turnos: [['trompeta'], ['violin', 'campanita']], terceras: { trompeta: 1 }, patron: 'arpegio', acomp: { arpegio: 'piano' }, cuerdasFondo: true, remate: 'campana', veces: 2 },
        fanfarriaMedianoche: { nombre: 'Fanfarria de medianoche', P: 4, pulso: [0.42, 0.47], tonos: [60, 62, 65], turnos: [['trompeta'], ['campanita', 'trompeta'], ['trompeta']], terceras: { trompeta: 1 }, llamado: true, patron: 'fanfarria', acomp: { bajo: 'tuba' }, remate: 'campana' },
        danzonAnio: { nombre: 'Danzón de fin de año', P: 4, pulso: [0.29, 0.33], tonos: [60, 65, 67], armonia: 'danzon', turnos: [['clarinete'], ['violin'], ['flauta'], ['clarinete', 'violin']], ritSinc: true, patron: 'danzon', acomp: { piano: 'piano', bajo: 'bajo' }, remate: 'sostenido' },
        valsMujer: { nombre: 'Vals para ellas', P: 3, pulso: [0.32, 0.37], tonos: [60, 62, 64, 67], turnos: [['violin'], ['piano'], ['violin'], ['violin']], relleno: 'piano', portamento: 0.4, patron: 'vals', acomp: { rasgueo: 'piano', bajo: 'piano', centro: 62 }, remate: 'sostenido' },
        floresMarzo: { nombre: 'Flores de marzo', P: 6, pulso: [0.24, 0.28], tonos: [62, 65, 67], turnos: [['flauta'], ['violin'], ['flauta', 'violin']], terceras: { violin: 1 }, patron: 'arpegio', acomp: { arpegio: 'arpa' }, remate: 'sostenido' },
        boleroAbuelas: { nombre: 'Bolero de las abuelas', P: 4, pulso: [0.6, 0.68], tonos: [60, 62, 65], turnos: [['requinto'], ['violin'], ['requinto']], terceras: { requinto: 1 }, relleno: 'requinto', patron: 'bolero', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        sonHuasteco: { nombre: 'Son huasteco', P: 6, pulso: [0.17, 0.2], tonos: [62, 64, 67], armonia: 'son', turnos: [['violin']], adornos: 0.35, portamento: 0.3, patron: 'sesquialtera', acomp: { rasgueo: 'jarana', bajo: 'quinta', perc: 'zapateado' }, remate: 'mariachi' },
        sonJarocho: { nombre: 'Son jarocho', P: 6, pulso: [0.15, 0.17], tonos: [62, 64, 67, 69], armonia: 'son', turnos: [['arpa'], ['requinto'], ['arpa']], acentos: [[0, 2, 3, 5], [0, 2, 4]], patron: 'sesquialtera', acomp: { rasgueo: 'jarana', bajo: 'arpa', perc: 'zapateado' }, remate: 'mariachi' },
        pirekua: { nombre: 'Pirekua de la milpa', P: 3, pulso: [0.38, 0.44], modo: 'menor', tonos: [57, 62, 64], turnos: [['violin'], ['requinto'], ['violin']], terceras: { violin: 1, requinto: 1 }, patron: 'vals', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        pianoMudo: { nombre: 'Piano de cine mudo', P: 4, pulso: [0.27, 0.31], tonos: [60, 63, 65, 67], ritSinc: true, turnos: [['pianoViejo']], patron: 'stride', acomp: { piano: 'pianoViejo' }, remate: 'mariachi' },
        valsFuncion: { nombre: 'Vals de la función', P: 3, pulso: [0.3, 0.35], tonos: [60, 62, 65], turnos: [['violin'], ['pianoViejo'], ['violin']], patron: 'vals', acomp: { rasgueo: 'pianoViejo', bajo: 'pianoViejo', centro: 62 }, remate: 'sostenido' },
        persecucion: { nombre: 'Persecución en la pantalla', P: 2, pulso: [0.2, 0.22], modo: 'menor', tonos: [57, 62, 64], turnos: [['pianoViejo']], patron: 'stride', acomp: { piano: 'pianoViejo' }, remate: 'mariachi' },
        cucaracha: { nombre: 'La cucaracha (tradicional)', trad: 'cucaracha', pulso: [0.2, 0.23], tonos: [60, 62, 65], turnos: [['acordeon'], ['trompeta'], ['acordeon', 'trompeta']], terceras: { acordeon: 1, trompeta: 1 }, patron: 'valsRanchera', acomp: { rasgueo: 'bajosexto', bajo: 'bajo' }, remate: 'mariachi', veces: 3 },
        corridoNorteno: { nombre: 'Corrido norteño', P: 2, pulso: [0.25, 0.29], tonos: [60, 62, 65, 67], armonia: 'ranchera', turnos: [['acordeon']], terceras: { acordeon: 1 }, patron: 'polka', acomp: { rasgueo: 'bajosexto', bajo: 'bajo' }, remate: 'mariachi' },
        marchaBola: { nombre: 'Marcha de la bola', P: 2, pulso: [0.27, 0.3], modo: 'menor', tonos: [57, 62], turnos: [['trompeta'], ['clarinete'], ['trompeta', 'clarinete']], terceras: { trompeta: 1, clarinete: 1 }, patron: 'marcha', acomp: { bajo: 'tuba', armonia: 'clarinete' }, remate: 'mariachi' },
        marimbaTranquila: { nombre: 'Marimba tranquila', P: 3, pulso: [0.36, 0.42], tonos: [60, 65, 67], turnos: [['marimba']], terceras: { marimba: 1 }, tremolo: true, patron: 'marimba', acomp: { bajo: 'marimbaB', chord: 'marimba' }, remate: 'sostenido' },
        trioCuerdas: { nombre: 'Trío de cuerdas', P: 4, pulso: [0.58, 0.66], tonos: [60, 62, 64], turnos: [['requinto']], terceras: { requinto: 1 }, patron: 'bolero', acomp: { rasgueo: 'guitarra', bajo: 'bajo' }, remate: 'sostenido' },
        sonMarimba: { nombre: 'Son de marimba alegre', P: 6, pulso: [0.17, 0.2], tonos: [60, 62, 65], armonia: 'son', turnos: [['marimba']], terceras: { marimba: 1 }, tremolo: true, patron: 'marimba', acomp: { bajo: 'marimbaB', chord: 'marimba' }, remate: 'mariachi' },
        flautaHuehuetl: { nombre: 'Flauta y huéhuetl', P: 4, pulso: [0.42, 0.48], modo: 'menor', penta: true, armonia: 'drone', tonos: [57, 62], turnos: [['flauta']], patron: 'concheros', acomp: {}, remate: 'tambor', saltos: [-1, 1, -1, 1, 2, -2] },
        marimbaValle: { nombre: 'Marimba del valle', P: 3, pulso: [0.38, 0.44], modo: 'menor', tonos: [57, 59, 62], turnos: [['marimba']], terceras: { marimba: 1 }, tremolo: true, patron: 'marimba', acomp: { bajo: 'marimbaB', chord: 'marimba' }, remate: 'sostenido' },
        arpaValle: { nombre: 'Arpa del valle', P: 6, pulso: [0.24, 0.28], tonos: [60, 62, 65], turnos: [['arpa'], ['flauta'], ['arpa']], patron: 'arpegio', acomp: { arpegio: 'arpa' }, remate: 'sostenido' }
      };
      var FIESTA = {
        muertos: ['marimbaAnimas', 'valsOfrenda', 'procesion'], patrias: ['sonJalisciense', 'rancheraValseada', 'marchaBanda'],
        independencia: ['sonJalisciense', 'fanfarriaGrito', 'marchaBanda'], posadas: ['cantoPosada', 'villancicoCampanitas', 'pinata'],
        navidad: ['nochePaz', 'villancicoCampanitas', 'arrullo'], reyes: ['llegadaReyes', 'arrullo', 'villancicoCampanitas'],
        guadalupe: ['serenataRequinto', 'alabanza', 'concheros'], anionuevo: ['auld', 'fanfarriaMedianoche', 'danzonAnio'],
        mujer: ['valsMujer', 'floresMarzo', 'boleroAbuelas'], agricultura: ['sonHuasteco', 'sonJarocho', 'pirekua'],
        cine: ['pianoMudo', 'valsFuncion', 'persecucion'], revolucion: ['cucaracha', 'corridoNorteno', 'marchaBola'],
        gestor: ['marimbaTranquila', 'trioCuerdas', 'sonMarimba'], patrimonio: ['flautaHuehuetl', 'marimbaValle', 'arpaValle'],
        celebracion: ['rancheraValseada', 'sonMarimba', 'pinata']
      };
      var NOMBRE_F = { muertos: 'Día de Muertos', patrias: 'Fiestas patrias', independencia: 'Independencia', posadas: 'Posadas', navidad: 'Navidad', reyes: 'Día de Reyes',
        guadalupe: 'Virgen de Guadalupe', anionuevo: 'Año Nuevo', mujer: 'Día de la Mujer', agricultura: 'Día de la Agricultura', cine: 'Día del Cine', revolucion: 'Revolución',
        gestor: 'Día del Gestor Cultural', patrimonio: 'Día del Patrimonio', celebracion: 'Celebración' };
      /* melodías tradicionales de dominio público: [nota MIDI (−1 = silencio), duración en pulsos] */
      var TRAD = {
        nochePaz: { raiz: 60, ton: 'C', P: 3, ana: 0, ac: 'CCCCGGCCFFCCFFCCGGCCCGCC', mel: [[67, 1.5], [69, 0.5], [67, 1], [64, 3], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [74, 2], [74, 1], [71, 3], [72, 2], [72, 1], [67, 3],
          [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3], [69, 2], [69, 1], [72, 1.5], [71, 0.5], [69, 1], [67, 1.5], [69, 0.5], [67, 1], [64, 3],
          [74, 2], [74, 1], [77, 1.5], [74, 0.5], [71, 1], [72, 3], [76, 3], [72, 1.5], [67, 0.5], [64, 1], [67, 1.5], [65, 0.5], [62, 1], [60, 6]] },
        cucaracha: { raiz: 65, ton: 'F', P: 3, ana: 0, ac: 'FFFFCCCCCCCCCCFF', mel: [[60, 1], [60, 1], [60, 1], [65, 1.5], [69, 1.5], [60, 1], [60, 1], [60, 1], [65, 1.5], [69, 1.5],
          [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 3], [-1, 3], [60, 1], [60, 1], [60, 1], [64, 1.5], [67, 1.5], [60, 1], [60, 1], [60, 1], [64, 1.5], [67, 1.5],
          [72, 1], [74, 1], [72, 1], [70, 1], [69, 1], [67, 1], [65, 3], [-1, 3]] },
        auld: { raiz: 60, ton: 'C', P: 4, ana: 1, ac: 'CGCFCGFC', mel: [[55, 1], [60, 1.5], [60, 0.5], [60, 1], [64, 1], [62, 1.5], [60, 0.5], [62, 1], [64, 1], [60, 1.5], [60, 0.5], [64, 1], [67, 1], [69, 3], [69, 1],
          [67, 1.5], [64, 0.5], [64, 1], [60, 1], [62, 1.5], [60, 0.5], [62, 1], [64, 1], [60, 1.5], [57, 0.5], [57, 1], [55, 1], [60, 4]] }
      };

      /* ---------- 5. EL COMPOSITOR ---------- */
      function acordes(V, modo, cpa, ante, cons) {
        var L = [];
        ante.concat(cons).forEach(function (g) { for (var k = 0; k < cpa; k++) L.push({ g: g }); });
        for (var i = 0; i < L.length; i++) {
          var sg = L[i + 1] || { g: 0 };
          if (L[i].g === 4 && sg.g !== 4 && V.septima !== false) L[i].s = true;
          if (L[i].g === 1 && sg.g === 4 && modo === 'mayor' && R() < 0.45) L[i].dd = true;
        }
        return L;
      }
      /* una frase = antecedente (acaba en suspenso) + consecuente que repite su comienzo y cierra (período) */
      function hacerFrase(Z, V, P, ac, H, memo, alto) {
        var RP = RIT[P].concat(V.ritSinc && SINC[P] ? SINC[P] : []), notas = [], L = Z.L, k;
        if (!memo.r1) { memo.r1 = el(RP); memo.r2 = el(RP); memo.r3 = el(RP); memo.cadA = el(CAD[P]); memo.cadB = el(CAD[P]); memo.base = (alto ? 4 : 2) + (R() < 0.4 ? 1 : 0); memo.semi = el([1, 4, 4]); }
        var plan = H === 4 ? ['r1', 'r2', 'r1', 'c'] : ['r1', 'r2', 'r1', 'r3', 'r1', 'r2', 'r3', 'c'];
        var curA = H === 4 ? [0, 1, 2] : [0, 1, 1, 2, 3, 2, 1], curB = H === 4 ? [0, 1, -1] : [0, 1, 1, 2, 1, 0, -1];
        var lo = -2, hi = 8 + (alto ? 2 : 0), base = memo.base, prev = base;
        for (var mitad = 0; mitad < 2; mitad++) {
          for (var j = 0; j < H; j++) {
            var bi = mitad * H + j, a = ac[bi], ult = j === H - 1;
            if (mitad === 1 && j < H / 2) {
              notas.filter(function (n) { return n.b === j; }).forEach(function (n) {
                var g = n.g; if (n.fuerte && !Z.del(g, a)) g = Z.cerca(g, a, 1);
                notas.push({ b: bi, s: n.s, d: n.d, g: g, fuerte: n.fuerte }); prev = g;
              });
              continue;
            }
            var rit, obj, clave = ult ? (mitad ? 'pc' : 'pa') : plan[j];
            if (ult) { rit = mitad === 0 ? memo.cadA : memo.cadB; obj = mitad === 0 ? memo.semi : (Math.abs(prev - L) < Math.abs(prev) ? L : 0); }
            else { rit = memo[plan[j]]; obj = base + (mitad ? curB : curA)[j]; }
            var pasos = memo['p_' + clave];
            if (!pasos || pasos.length !== rit.length - 1) { pasos = []; for (k = 1; k < rit.length; k++) pasos.push(el(V.saltos || [-1, -1, 1, 1, 1, -2, 2, 2, -3])); memo['p_' + clave] = pasos; }
            var g = ult ? Z.cerca(obj, a, obj - prev) : Z.cerca(prev + lim(obj - prev, -3, 3), a, obj - prev), g0 = g;
            for (k = 0; k < rit.length; k++) {
              if (k > 0) g = ult ? g0 + (base >= g0 ? 1 : -1) * k : g + pasos[k - 1];
              var s0 = rit[k][0], d0 = rit[k][1], fu = k === 0 || (FUERTE[P].indexOf(s0) >= 0 && d0 >= 1);
              while (g > hi) g -= 2; while (g < lo) g += 2;
              if (fu && !Z.del(g, a)) g = Z.cerca(g, a, k ? pasos[k - 1] : 1);
              notas.push({ b: bi, s: s0, d: d0, g: g, fuerte: fu, cad: ult && k === 0 });
              prev = g;
            }
          }
        }
        return notas;
      }
      function finalizar(Sx, Z, P, sost) {
        var u = Sx.ac.length - 1, L = Sx.notas.filter(function (n) { return n.b !== u; }), prev = L.length ? L[L.length - 1].g : 0;
        L.push({ b: u, s: 0, d: sost ? P * 2 : P, g: Math.abs(prev - Z.L) < Math.abs(prev) ? Z.L : 0, fuerte: true, cad: true });
        return L;
      }
      function componer(V) {
        if (V.trad) return componerTrad(V);
        var P = V.P, p = az(V.pulso[0], V.pulso[1]), raiz = el(V.tonos), modo = V.modo || 'mayor', Z = escala(raiz, modo, V.penta);
        var cpa = V.cpa || (P === 2 ? 2 : 1), H = 4 * cpa, barra = P * p, k;
        var nF = lim(Math.round(44 / (2 * H * barra)), 2, 4);
        var forma = nF === 2 ? ['A', 'A2'] : nF === 3 ? ['A', 'B', 'A2'] : ['A', 'A2', 'B', 'A2'];
        var pool = ARM[V.armonia || (modo === 'mayor' ? 'mayor' : 'menor')];
        var SA = { ac: acordes(V, modo, cpa, el(pool.ante), el(pool.cons)), memo: {} }, SB = { ac: acordes(V, modo, cpa, el(pool.bAnte), el(pool.bCons)), memo: {} };
        if (forma.indexOf('B') >= 0) { var u = SB.ac.length - 1; for (k = 0; k < cpa; k++) SB.ac[u - k] = { g: 4, s: true }; }   /* el puente regresa por la dominante */
        SA.notas = hacerFrase(Z, V, P, SA.ac, H, SA.memo, false);
        SB.notas = hacerFrase(Z, V, P, SB.ac, H, SB.memo, true);
        var t = 0.35, comp = [], mel = [], intro = V.intro == null ? 2 : V.intro, sost = V.remate !== 'mariachi';
        for (k = 0; k < intro; k++) { comp.push({ t: t, a: intro > 1 && k === intro - 1 ? { g: 4, s: true } : { g: 0 } }); t += barra; }
        if (V.llamado && intro >= 2 && !V.penta) {                          /* el llamado de las trompetas sobre la introducción */
          [[0, 0], [0.25, 2], [0.5, 4], [0.75, 7]].forEach(function (q) { mel.push({ t: comp[0].t + q[0] * P * p, d: 0.24 * P * p, g: q[1], a: comp[0].a, fuerte: !q[0], leads: V.turnos[0] }); });
          [[0, 8], [1 / 3, 6], [2 / 3, 4]].forEach(function (q) { mel.push({ t: comp[1].t + q[0] * P * p, d: 0.3 * P * p, g: q[1], a: comp[1].a, fuerte: !q[0], leads: V.turnos[0] }); });
        }
        forma.forEach(function (nom, fi) {
          var Sx = nom === 'B' ? SB : SA, leads = V.turnos[fi % V.turnos.length], t0 = t;
          var nts = fi === forma.length - 1 ? finalizar(Sx, Z, P, sost) : Sx.notas;
          Sx.ac.forEach(function (a, bi) { comp.push({ t: t0 + bi * barra, a: a }); });
          nts.forEach(function (n) { mel.push({ t: t0 + n.b * barra + n.s * p, d: n.d * p, g: n.g, a: Sx.ac[n.b], fuerte: n.fuerte, cad: n.cad, leads: leads }); });
          t += Sx.ac.length * barra;
        });
        return { V: V, Z: Z, P: P, p: p, barra: barra, raiz: raiz, modo: modo, compases: comp, mel: mel, fin: t };
      }
      function gradoDe(Z, m) { for (var g = -14; g <= 21; g++) if (Z.mel(g) === m) return g; return null; }
      function componerTrad(V) {
        var T = TRAD[V.trad], P = T.P, p = az(V.pulso[0], V.pulso[1]), raiz = el(V.tonos), sh = raiz - T.raiz, Z = escala(raiz, 'mayor');
        var barra = P * p, t = 0.35, comp = [], mel = [], LET = 'CDEFGAB', ti = LET.indexOf(T.ton), veces = V.veces || 2, sost = V.remate !== 'mariachi';
        var acs = T.ac.split('').map(function (l) { return { g: (LET.indexOf(l) - ti + 7) % 7 }; });
        acs.forEach(function (a, i) { var sg = acs[i + 1] || acs[0]; if (a.g === 4 && sg.g !== 4) a.s = true; });
        comp.push({ t: t, a: { g: 0 } }); t += barra; comp.push({ t: t, a: { g: 4, s: true } }); t += barra;
        for (var vez = 0; vez < veces; vez++) {
          var leads = V.turnos[vez % V.turnos.length], t0 = t, x = -(T.ana || 0);
          T.mel.forEach(function (q, k) {
            var st = x; x += q[1];
            if (q[0] < 0) return;
            var d = q[1];
            if (k === T.mel.length - 1) d = vez < veces - 1 ? Math.max(0.5, d - (T.ana || 0) - 0.25) : d + (sost ? P : 0);
            var bi = Math.max(0, Math.floor(st / P + 1e-6)), a = acs[Math.min(bi, acs.length - 1)], m = q[0] + sh;
            mel.push({ t: t0 + st * p, d: d * p, m: m, g: gradoDe(Z, m), a: a, fuerte: Math.abs(st - Math.round(st / P) * P) < 0.01, cad: q[1] >= P * 0.99, leads: leads });
          });
          acs.forEach(function (a, i) { comp.push({ t: t0 + i * barra, a: a }); });
          t += acs.length * barra;
        }
        return { V: V, Z: Z, P: P, p: p, barra: barra, raiz: raiz, modo: 'mayor', compases: comp, mel: mel, fin: t };
      }

      /* ---------- 6. EL ARREGLO: quién toca qué ---------- */
      function pon(S, i, m, t, d, v, ap) { S.push({ i: i, m: m, t: t + az(-0.004, 0.004), d: d, v: v * az(0.9, 1.05), ap: !!ap && d != null }); }
      function golpe(S, i, t, v) { S.push({ i: i, m: 0, t: t + az(-0.003, 0.003), v: v * az(0.85, 1.1) }); }
      function rasgueo(S, i, L, t, v, abajo, d, esp) {
        var I = INST[i] || {}; if (!L || !L.length) return;
        var N = abajo ? L : L.slice(Math.max(0, L.length - 3)).reverse();
        esp = esp || (I.k === 'piano' ? 0.004 : I.k === 'modal' ? 0.008 : abajo ? 0.012 : 0.008);
        var vv = v * 1.7 / Math.sqrt(N.length) * (abajo ? 1 : 0.7);
        N.forEach(function (m, k) { pon(S, i, m, t + k * esp, d, vv * (1 - k * 0.05), d != null); });
      }
      function voicing(Z, a, centro, n) { var pc = Z.pcs(a), L = []; for (var m = centro - 6; m < centro + 7 && L.length < (n || 4); m++) if (pc[((m % 12) + 12) % 12]) L.push(m); return L; }
      function barX(Pz, c, i) {
        var Z = Pz.Z;
        return { t: c.t, p: Pz.p, P: Pz.P, a: c.a, i: i, barra: Pz.barra,
          voz: function (centro, n) { return voicing(Z, c.a, centro, n); },
          bajo: function (ins, o) { var I = INST[ins] || {}, lo = I.lo != null ? I.lo : 36, m = Z.g7(c.a.g + (o || 0), c.a); return lo + (((m - lo) % 12) + 12) % 12; } };
      }
      function arpegiar(S, X, ins, V, vf) {
        var r = X.bajo(ins, 0), t3 = X.bajo(ins, 2), t5 = X.bajo(ins, 4);
        while (t3 <= r) t3 += 12; while (t5 <= r) t5 += 12;
        var seq = X.P === 4 ? [r, t5, r + 12, t3 + 12, t5 + 12, t3 + 12, r + 12, t5] : [r, t5, r + 12, t3 + 12, r + 12, t5];
        var paso = V.paso ? V.paso * X.p : X.P === 6 ? X.p : X.p / 2, nb = Math.round(X.barra / paso);
        for (var k = 0; k < nb; k++) { var ix = (X.i * nb + k) % seq.length; pon(S, ins, seq[ix], X.t + k * paso, null, (k === 0 ? 0.55 : 0.3) * (vf || 1)); }
      }
      var PATRON = {
        vals: function (S, X, A) {
          var b = A.bajo || 'bajo', ins = A.rasgueo || 'guitarra', vz = X.voz(A.centro || 60);
          pon(S, b, X.bajo(b, X.i % 2 ? 4 : 0), X.t, X.p * 1.8, 0.8, true);
          rasgueo(S, ins, vz, X.t + X.p, 0.42, true, X.p * 0.6); rasgueo(S, ins, vz, X.t + 2 * X.p, 0.36, true, X.p * 0.6);
        },
        valsRanchera: function (S, X, A) {
          var b = A.bajo || 'guitarron', p = X.p, t = X.t, vh = A.rasgueo || 'vihuela', vz = X.voz(64);
          pon(S, b, X.bajo(b, X.i % 2 ? 4 : 0), t, p * 1.4, 0.95, true);
          rasgueo(S, vh, vz, t + p, 0.46, true, p * 0.4); rasgueo(S, vh, vz, t + 2 * p, 0.42, true, p * 0.4);
          if (A.guitarra) { var vg = X.voz(57); rasgueo(S, A.guitarra, vg, t + p, 0.3, true, p * 0.5); rasgueo(S, A.guitarra, vg, t + 2 * p, 0.27, true, p * 0.5); }
        },
        sesquialtera: function (S, X, A, V) {
          var p = X.p, t = X.t, par = X.i % 2 === 1, b = A.bajo || 'guitarron', k;
          var acc = V.acentos ? V.acentos[par ? 1 : 0] : par ? [0, 2, 4] : [0, 3];
          var r = X.bajo(b, 0), q = X.bajo(b, 4), te = X.bajo(b, 2);
          if (par) { pon(S, b, r, t, p * 1.8, 0.9, true); pon(S, b, te, t + 2 * p, p * 1.8, 0.7, true); pon(S, b, q, t + 4 * p, p * 1.8, 0.75, true); }
          else { pon(S, b, r, t, p * 2.7, 0.95, true); pon(S, b, q, t + 3 * p, p * 2.7, 0.8, true); }
          var vz = X.voz(64), vh = A.rasgueo || 'vihuela';
          for (k = 0; k < 6; k++) { var fu = acc.indexOf(k) >= 0; rasgueo(S, vh, vz, t + k * p, fu ? 0.5 : 0.2, fu || k % 2 === 0, p * 0.75); }
          if (A.guitarra) { var vg = X.voz(57); acc.forEach(function (k2) { rasgueo(S, A.guitarra, vg, t + k2 * p, 0.3, true, p * 1.2); }); }
          if (A.perc === 'zapateado') acc.forEach(function (k2, j) { golpe(S, 'zapateado', t + k2 * p, j ? 0.18 : 0.26); });
        },
        marimba: function (S, X, A) {
          var b = A.bajo || 'marimbaB', ch = A.chord || 'marimba', p = X.p, t = X.t, vz = X.voz(62, 3);
          pon(S, b, X.bajo(b, X.i % 2 ? 4 : 0), t, null, 0.8);
          if (X.P === 6) pon(S, b, X.bajo(b, 4), t + 3 * p, null, 0.65);
          (X.P === 3 ? [1, 2] : X.P === 6 ? [1, 2, 4, 5] : [1, 2, 3]).forEach(function (k) { rasgueo(S, ch, vz, t + k * p, 0.26, true, null, 0.007); });
        },
        stride: function (S, X, A) {
          var pi = A.piano || 'piano', p = X.p, t = X.t, vz = X.voz(60, 3), r = X.bajo(pi, 0), q = X.bajo(pi, 4);
          if (X.P === 4) { pon(S, pi, r, t, p * 0.9, 0.6, true); rasgueo(S, pi, vz, t + p, 0.34, true, p * 0.5); pon(S, pi, q, t + 2 * p, p * 0.9, 0.52, true); rasgueo(S, pi, vz, t + 3 * p, 0.32, true, p * 0.5); }
          else { pon(S, pi, X.i % 2 ? q : r, t, p * 0.8, 0.6, true); rasgueo(S, pi, vz, t + p, 0.34, true, p * 0.45); }
        },
        marcha: function (S, X, A) {
          var tu = A.bajo || 'tuba', p = X.p, t = X.t, ar = A.armonia || 'clarinete', vz = X.voz(65, 3);
          pon(S, tu, X.bajo(tu, 0), t, p * 0.8, 0.9); pon(S, tu, X.bajo(tu, 4), t + p, p * 0.8, 0.75);
          [0.5, 1.5].forEach(function (k) { vz.forEach(function (m) { pon(S, ar, m, t + k * p, p * 0.32, 0.17); }); });
          golpe(S, 'bombo', t, 0.5); golpe(S, 'platillo', t + p, 0.12);
          if ((X.i + 1) % 8 === 0) for (var k = 0; k < 12; k++) golpe(S, 'tarola', t + k * X.barra / 12, 0.06 + 0.2 * k / 12);
        },
        polka: function (S, X, A) {
          var b = A.bajo || 'bajo', p = X.p, t = X.t, rs = A.rasgueo || 'bajosexto', vz = X.voz(57);
          pon(S, b, X.bajo(b, 0), t, p * 0.7, 0.85, true); pon(S, b, X.bajo(b, 4), t + p, p * 0.7, 0.75, true);
          rasgueo(S, rs, vz, t + 0.5 * p, 0.42, true, p * 0.35); rasgueo(S, rs, vz, t + 1.5 * p, 0.38, true, p * 0.35);
          if (A.perc === 'sonaja') { golpe(S, 'sonaja', t + 0.5 * p, 0.14); golpe(S, 'sonaja', t + 1.5 * p, 0.14); }
        },
        posada: function (S, X, A) {
          var b = A.bajo || 'bajo', p = X.p, t = X.t, g = A.rasgueo || 'guitarra', vz = X.voz(58);
          pon(S, b, X.bajo(b, 0), t, p * 0.9, 0.8, true); pon(S, b, X.bajo(b, 4), t + p, p * 0.9, 0.7, true);
          rasgueo(S, g, vz, t, 0.4, true, p * 0.8); rasgueo(S, g, vz, t + p, 0.34, true, p * 0.45); rasgueo(S, g, vz, t + 1.5 * p, 0.22, false, p * 0.4);
          golpe(S, 'sonaja', t + 0.5 * p, 0.16); golpe(S, 'sonaja', t + 1.5 * p, 0.16);
        },
        villancico: function (S, X, A) {
          var b = A.bajo || 'bajo', p = X.p, t = X.t, g = A.rasgueo || 'guitarra', vz = X.voz(58);
          pon(S, b, X.bajo(b, X.i % 2 ? 4 : 0), t, p * 1.6, 0.75, true);
          rasgueo(S, g, vz, t + p, 0.34, true, p * 0.6); rasgueo(S, g, vz, t + 2 * p, 0.3, true, p * 0.6);
          golpe(S, 'sonaja', t, 0.14); golpe(S, 'sonaja', t + p, 0.1); golpe(S, 'sonaja', t + 2 * p, 0.1);
        },
        arpegio: function (S, X, A, V) { arpegiar(S, X, A.arpegio || 'arpa', V); },
        procesion: function (S, X, A, V) {
          if (X.i % 2 === 0) pon(S, 'campana', X.bajo('campana', 0), X.t, null, 0.4);
          pon(S, 'cello', X.bajo('cello', 0), X.t, X.barra * 0.97, 0.35);
          arpegiar(S, X, A.arpegio || 'guitarra', V, 0.6);
        },
        bolero: function (S, X, A) {
          var b = A.bajo || 'bajo', p = X.p, t = X.t, g = A.rasgueo || 'guitarra', vz = X.voz(58), k;
          pon(S, b, X.bajo(b, 0), t, p * 1.7, 0.75, true); pon(S, b, X.bajo(b, 4), t + 2 * p, p * 1.7, 0.65, true);
          rasgueo(S, g, vz, t + p, 0.34, true, p * 0.45); rasgueo(S, g, vz, t + 1.5 * p, 0.24, false, p * 0.45); rasgueo(S, g, vz, t + 3 * p, 0.32, true, p * 0.6);
          for (k = 0; k < 8; k++) { golpe(S, 'maraca', t + k * p / 2, k % 2 ? 0.07 : 0.11); golpe(S, k === 2 || k === 6 ? 'bongoB' : 'bongoA', t + k * p / 2, k % 2 ? 0.06 : 0.09); }
        },
        danzon: function (S, X, A) {
          var b = A.bajo || 'bajo', p = X.p, t = X.t, pi = A.piano || 'piano', vz = X.voz(62, 3);
          pon(S, b, X.bajo(b, 0), t, p * 1.4, 0.75, true); pon(S, b, X.bajo(b, 4), t + 2 * p, p * 0.9, 0.6, true);
          rasgueo(S, pi, vz, t + p, 0.3, true, p * 0.4); rasgueo(S, pi, vz, t + 3 * p, 0.28, true, p * 0.4);
          (X.i % 2 === 0 ? [0, 1, 1.5, 2.5, 3] : [0, 1, 2, 3]).forEach(function (k) { golpe(S, 'guiro', t + k * p, 0.14); });   /* el cinquillo */
          if (X.i % 2 === 1) { golpe(S, 'bongoB', t + 3 * p, 0.18); golpe(S, 'bongoA', t + 3.5 * p, 0.15); }
        },
        concheros: function (S, X, A) {
          var p = X.p, t = X.t, k;
          [[0, 0.55], [1, 0.32], [1.5, 0.26], [2, 0.48], [3, 0.32]].forEach(function (q) { golpe(S, 'huehuetl', t + q[0] * p, q[1]); });
          for (k = 0; k < 8; k++) golpe(S, 'ayoyote', t + k * p / 2, k % 2 ? 0.1 : 0.18);
          if (A.rasgueo) { var r = X.bajo(A.rasgueo, 0), vz = [r, r + 7, r + 12]; rasgueo(S, A.rasgueo, vz, t, 0.22, true, null); rasgueo(S, A.rasgueo, vz, t + 2 * p, 0.17, true, null); }
        },
        fanfarria: function (S, X, A) {
          var tu = A.bajo || 'tuba', p = X.p, t = X.t;
          pon(S, tu, X.bajo(tu, 0), t, p * 1.5, 0.8); pon(S, tu, X.bajo(tu, 4), t + 2 * p, p * 1.5, 0.65);
          pon(S, 'timbal', X.bajo('timbal', 0), t, null, 0.45); pon(S, 'timbal', X.bajo('timbal', 4), t + 2 * p, null, 0.3);
          if (X.i % 4 === 0) X.voz(84, 3).forEach(function (m) { pon(S, 'campanita', m, t, null, 0.18); });
          if (X.i % 8 === 7) for (var k = 0; k < 14; k++) golpe(S, 'tarola', t + 2 * p + k * 2 * p / 14, 0.05 + 0.15 * k / 14);
        }
      };
      function arreglar(Pz) {
        var V = Pz.V, S = [], A = V.acomp || {}, P = Pz.P, p = Pz.p, Z = Pz.Z, ultimo = {}, suma = 0, n0 = 0;
        Pz.mel.forEach(function (n) { suma += n.m != null ? n.m : Z.mel(n.g, n.a); n0++; });
        var medio = n0 ? suma / n0 : Pz.raiz + 4, OCT = {};
        function oct(ins) { if (OCT[ins] == null) { var I = INST[ins]; OCT[ins] = 12 * Math.round((I.centro - medio) / 12); } return OCT[ins]; }
        Pz.oct = oct;
        /* melodía (y su segunda voz) */
        Pz.mel.forEach(function (n) {
          n.leads.forEach(function (ins, li) {
            var I = INST[ins]; if (!I) return;
            var m = (n.m != null ? n.m : Z.mel(n.g, n.a)) + oct(ins), v = (n.fuerte ? 0.95 : 0.8) * az(0.92, 1.05) * (li ? 0.8 : 1), t = n.t + az(-0.006, 0.006);
            var sp = { i: ins, m: m, t: t, d: n.d * (I.k === 'metal' ? 0.86 : 0.97), v: v };
            var pr = ultimo[ins];
            if (pr && I.k === 'arco' && t - pr.fin < 0.06 && m !== pr.m && Math.abs(pr.m - m) <= 5 && R() < (V.portamento || 0.3)) sp.prev = pr.m;
            if (n.g != null && (I.k === 'arco' || I.k === 'flauta') && V.adornos && n.d >= p && R() < V.adornos) sp.gr = Z.mel(n.g + 1, n.a) + oct(ins);
            ultimo[ins] = { m: m, fin: t + n.d };
            if (I.k === 'cuerda' || I.k === 'piano') { sp.ap = true; sp.d = n.d + 0.05; }
            var lista = [sp];
            if (V.terceras && V.terceras[ins] && n.g != null && INST[ins + '2']) {
              var g2 = n.g - 2; if (n.fuerte && !Z.del(g2, n.a) && Z.del(n.g - 5, n.a)) g2 = n.g - 5;
              lista.push({ i: ins + '2', m: Z.mel(g2, n.a) + oct(ins), t: t + 0.004, d: sp.d, v: v * 0.62, ap: sp.ap });
            }
            lista.forEach(function (s) {
              if (I.k === 'modal' && V.tremolo && n.d >= 1.5 * p) {             /* trémolo de marimba en las notas largas */
                for (var tt = s.t, k = 0; tt < s.t + n.d - 0.03; tt += az(0.062, 0.074), k++) S.push({ i: s.i, m: s.m, t: tt, v: s.v * (k ? az(0.5, 0.68) : 1) });
              } else S.push(s);
            });
          });
          /* relleno: otro instrumento contesta en la nota larga del final de cada media frase */
          if (V.relleno && n.cad && n.g != null && n.d >= p * (P === 2 ? 1.5 : 2) && n.leads.indexOf(V.relleno) < 0) {
            var st = P === 6 ? p : p / 2, t1 = n.t + (P === 6 ? 3 : P === 4 ? 2 : 1) * p, g0 = Z.cerca(n.g - 2, n.a, -1), gs = [g0], kk;
            for (kk = 1; kk < 4; kk++) { var gx = gs[kk - 1] + 1, tope = 0; while (!Z.del(gx, n.a) && tope++ < 6) gx++; gs.push(gx); }
            for (kk = 0; kk < 4; kk++) if (t1 + kk * st < n.t + n.d - 0.05) pon(S, V.relleno, Z.mel(gs[kk], n.a) + oct(V.relleno), t1 + kk * st, st * 0.95, 0.5, INST[V.relleno].k === 'cuerda');
          }
        });
        /* acompañamiento compás por compás */
        var pat = PATRON[V.patron] || PATRON.vals;
        Pz.compases.forEach(function (c, i) { pat(S, barX(Pz, c, i), A, V); });
        if (V.cuerdasFondo) {                                                 /* colchón de cuerdas, un acorde largo por cambio */
          var ini = null;
          Pz.compases.forEach(function (c, i) {
            var sg = Pz.compases[i + 1]; if (!ini) ini = c;
            if (!sg || sg.a.g !== c.a.g || !!sg.a.s !== !!c.a.s) { var X = barX(Pz, ini, 0), d = c.t + Pz.barra - ini.t; X.voz(60, 3).forEach(function (m) { pon(S, 'cuerdas', m, ini.t, d, 0.15); }); ini = null; }
          });
        }
        remate(S, Pz);
        return S;
      }
      function remate(S, Pz) {
        var V = Pz.V, A = V.acomp || {}, p = Pz.p, t = Pz.fin, tipo = V.remate || 'sostenido', Z = Pz.Z;
        var cuerdas = [A.rasgueo, A.guitarra, A.chord, A.piano].filter(Boolean), bj = A.bajo;
        var last = Pz.mel.length ? Pz.mel[Pz.mel.length - 1] : null, leads = last ? last.leads : [];
        if (tipo === 'mariachi') {                                            /* el «tan-tan» final: dominante y tónica */
          var h2 = t + p * (Pz.P === 6 ? 1.5 : 1);
          [[t, { g: 4, s: true }, 0.75, 4], [h2, { g: 0 }, 0.9, Z.L]].forEach(function (h) {
            var X = barX(Pz, { t: h[0], a: h[1] }, 0);
            cuerdas.forEach(function (c) { rasgueo(S, c, X.voz(INST[c].k === 'modal' ? 62 : 60), h[0], h[2] * 0.6, true, INST[c].k === 'modal' ? null : p * 0.45); });
            if (A.arpegio) rasgueo(S, A.arpegio, X.voz(60), h[0], h[2] * 0.5, true, p * 0.6);
            if (bj) pon(S, bj, X.bajo(bj, 0), h[0], p * 0.5, h[2], true);
            if (A.armonia) X.voz(65, 3).forEach(function (m) { pon(S, A.armonia, m, h[0], p * 0.4, 0.2); });
            leads.forEach(function (ins) {
              var I = INST[ins]; if (!I) return;
              pon(S, ins, Z.mel(h[3], h[1]) + Pz.oct(ins), h[0], p * 0.45, 0.85, I.k === 'cuerda' || I.k === 'piano');
              if (V.terceras && V.terceras[ins] && INST[ins + '2']) pon(S, ins + '2', Z.mel(h[3] - 2, h[1]) + Pz.oct(ins), h[0], p * 0.45, 0.55, I.k === 'cuerda' || I.k === 'piano');
            });
            if (V.patron === 'marcha') { golpe(S, 'bombo', h[0], 0.55); golpe(S, 'platillo', h[0], 0.25); }
            if (A.perc === 'zapateado') golpe(S, 'zapateado', h[0], 0.3);
          });
          Pz.dur = h2 + 3.2;
        } else if (tipo === 'tambor') {
          [[0, 0.55], [0.5, 0.42], [1, 0.62]].forEach(function (q) { golpe(S, 'huehuetl', t + q[0] * p, q[1]); });
          for (var k = 0; k < 6; k++) golpe(S, 'ayoyote', t + k * p / 3, 0.16);
          Pz.dur = t + p * 2 + 2.8;
        } else {
          var X = barX(Pz, { t: t, a: { g: 0 } }, 0);
          cuerdas.forEach(function (c) { rasgueo(S, c, X.voz(INST[c].k === 'modal' ? 62 : 60), t, 0.45, true, null, 0.03); });
          if (A.arpegio) rasgueo(S, A.arpegio, X.voz(60), t, 0.45, true, null, 0.05);
          if (bj) pon(S, bj, X.bajo(bj, 0), t, Pz.barra * 1.5, 0.7, true);
          if (V.patron === 'procesion') pon(S, 'cello', X.bajo('cello', 0), t, Pz.barra * 2, 0.35);
          if (V.cuerdasFondo) X.voz(60, 3).forEach(function (m) { pon(S, 'cuerdas', m, t, Pz.barra * 2, 0.16); });
          if (tipo === 'campana') pon(S, Pz.P >= 4 ? 'campana' : 'campanita', Pz.P >= 4 ? X.bajo('campana', 0) : X.bajo('campanita', 0), t, null, 0.35);
          Pz.dur = t + Pz.barra * 2 + 3;
        }
        Pz.dur = Math.min(Pz.dur, 95);
      }

      /* ---------- 7. LA GRABACIÓN (OfflineAudioContext, en su propio hilo) ---------- */
      function ondas(c) {
        function W(amps) { var re = new Float32Array(amps.length + 1), im = new Float32Array(amps.length + 1); amps.forEach(function (a, i) { im[i + 1] = a; }); return c.createPeriodicWave(re, im); }
        var arco = [], metal = [], clar = [], len = [], i;
        for (i = 1; i <= 24; i++) { arco.push((1 / i) * (i % 2 ? 1 : 0.85)); len.push(Math.abs(Math.sin(Math.PI * i * 0.3)) / Math.pow(i, 0.85)); }
        for (i = 1; i <= 20; i++) metal.push(Math.pow(i, -0.75) * (i < 4 ? 0.7 + 0.1 * i : 1));
        for (i = 1; i <= 15; i++) clar.push(i % 2 ? 1 / i : 0.08 / i);
        return { arco: W(arco), metal: W(metal), flauta: W([1, 0.32, 0.12, 0.05, 0.02]), clar: W(clar), lengueta: W(len), tuba: W([1, 0.6, 0.35, 0.2, 0.1, 0.05]) };
      }
      /* reverberación de sala: se hace UNA vez por calidad y se reusa; se normaliza aquí (normalize = false ahorra
         el cálculo que el navegador haría en el hilo de la sala con cada grabación) */
      var IMP = {};
      function impulso(c, sr, seg) {
        if (IMP[sr]) return IMP[sr];
        var N = Math.floor(sr * seg), b = c.createBuffer(2, N, sr), pre = Math.floor(sr * 0.012), pot = 0;
        for (var ch = 0; ch < 2; ch++) {
          var d = b.getChannelData(ch), y = 0, i;
          for (i = pre; i < N; i++) { var k = 0.85 - 0.7 * (i / N); y += k * ((R() * 2 - 1) - y); d[i] = y * Math.exp(-(i - pre) / sr * 3); }
          [0.011, 0.019, 0.027, 0.037, 0.049].forEach(function (q, j) { var ix = pre + Math.floor((q + ch * 0.003) * sr); if (ix < N) d[ix] += 0.5 * Math.pow(0.8, j) * (j % 2 ? -1 : 1); });
          for (i = 0; i < N; i++) pot += d[i] * d[i];
        }
        var k = 0.00125893 * (44100 / sr) / Math.max(0.000125, Math.sqrt(pot / (2 * N)));   /* la misma escala que pondría el navegador */
        for (ch = 0; ch < 2; ch++) { var dd = b.getChannelData(ch); for (i = 0; i < N; i++) dd[i] *= k; }
        return (IMP[sr] = b);
      }
      var RUIDO = {};
      function armarCtx(Pz, sr) {
        var N = Math.ceil(sr * Pz.dur), c = new OAC(2, N, sr), J = { ctx: c, sr: sr, buses: {}, bufs: {}, ligero: sr < 30000 };
        J.W = ondas(c);
        if (!RUIDO[sr]) { RUIDO[sr] = c.createBuffer(1, sr * 2, sr); var rd = RUIDO[sr].getChannelData(0); for (var i = 0; i < rd.length; i++) rd[i] = R() * 2 - 1; }
        J.ruido = RUIDO[sr];
        var comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.01; comp.release.value = 0.25; comp.connect(c.destination);
        J.seco = c.createGain(); J.seco.gain.value = 0.8; J.seco.connect(comp);
        var cv = c.createConvolver(); cv.normalize = false; var rg = c.createGain(); rg.gain.value = 0.55; cv.connect(rg); rg.connect(comp); J.rev = cv;
        J.ponerSala = function () { impulso(c, sr, 1.8); };                  /* en su propio rato: hacer el eco cuesta unos ms */
        J.ponerEco = function () { cv.buffer = impulso(c, sr, 1.8); };
        J.buf = function (base, mk) { var k = base + ':' + mk; if (J.bufs[k]) return J.bufs[k]; var x = muestra(base, mk, sr), b = c.createBuffer(1, x.length, sr); b.getChannelData(0).set(x); return (J.bufs[k] = b); };
        return J;
      }
      function bus(J, nombre, I) {
        if (J.buses[nombre]) return J.buses[nombre];
        var c = J.ctx, g = c.createGain(), u = g; g.gain.value = I.vol;
        (I.eq || []).forEach(function (e) { var f = c.createBiquadFilter(); f.type = e[0]; f.frequency.value = Math.min(e[1], J.sr * 0.45); if (e[2]) f.Q.value = e[2]; if (e[3] != null) f.gain.value = e[3]; u.connect(f); u = f; });
        if (c.createStereoPanner && I.pan) { var pn = c.createStereoPanner(); pn.pan.value = I.pan; u.connect(pn); u = pn; }
        u.connect(J.seco);
        if (I.rev) { var s = c.createGain(); s.gain.value = I.rev; u.connect(s); s.connect(J.rev); }
        return (J.buses[nombre] = g);
      }
      function pegar(J, b, buf, t, v, d, rate) {
        var c = J.ctx, src = c.createBufferSource(), g = c.createGain(), largo = buf.duration / rate;
        src.buffer = buf; if (rate !== 1) src.playbackRate.value = rate;
        g.gain.value = v; src.connect(g); g.connect(b); src.start(t);
        if (d != null && d < largo) { g.gain.setValueAtTime(v, t + d); g.gain.setTargetAtTime(0, t + d, 0.04); src.stop(t + d + 0.3); }
      }
      function sostenida(J, b, I, s) {
        var c = J.ctx, k = I.k, t = s.t, d = Math.max(0.06, s.d || 0.3), f = hz(s.m), fin = t + d, i;
        var det = k === 'arco' && I.seccion ? (J.ligero ? [-5, 5] : [-6, 0, 6]) : k === 'lengueta' ? [-7, 7] : k === 'pad' ? [-8, 8] : [0];
        var ola = { arco: 'arco', metal: 'metal', flauta: 'flauta', clar: 'clar', lengueta: 'lengueta', tuba: 'tuba', pad: 'arco' }[k];
        var A0 = { arco: 0.07, metal: 0.025, flauta: 0.045, clar: 0.03, lengueta: 0.03, tuba: 0.04, pad: 0.45 }[k], Rr = { arco: 0.09, metal: 0.05, flauta: 0.06, clar: 0.05, lengueta: 0.05, tuba: 0.08, pad: 0.6 }[k];
        var A = Math.min(A0, d * 0.5), nv = s.v / Math.sqrt(det.length), g = c.createGain(), dst = g;
        g.gain.setValueAtTime(0, t); g.connect(b);
        if (k === 'metal') { g.gain.linearRampToValueAtTime(nv * 1.15, t + A); g.gain.setTargetAtTime(nv * 0.85, t + A, 0.08); }
        else { g.gain.linearRampToValueAtTime(nv, t + A); if (k === 'arco' && d > 0.8) { g.gain.setTargetAtTime(nv * 0.8, t + A, 0.15); g.gain.setTargetAtTime(nv, t + d * 0.55, d * 0.25); } }
        g.gain.setTargetAtTime(0, fin, Rr / 3);
        if (k === 'metal' || k === 'tuba') {                                  /* el metal se abre al soplar */
          var lp = c.createBiquadFilter(), top = Math.min(J.sr * 0.45, f * (k === 'metal' ? 7 : 3.5)), sus = Math.min(J.sr * 0.45, f * (k === 'metal' ? 4.2 : 2.2));
          lp.type = 'lowpass'; lp.Q.value = 0.8;
          lp.frequency.setValueAtTime(f * 1.3, t); lp.frequency.setTargetAtTime(top, t, 0.018); lp.frequency.setTargetAtTime(sus, t + 0.07, 0.12); lp.frequency.setTargetAtTime(f * 1.5, fin, 0.05);
          lp.connect(g); dst = lp;
        }
        var oscs = [];
        for (i = 0; i < det.length; i++) {
          var o = c.createOscillator(), F = o.frequency; o.setPeriodicWave(J.W[ola]); o.detune.value = det[i];
          if (s.gr) { F.setValueAtTime(hz(s.gr), t); F.setValueAtTime(f, t + 0.06); }
          else if (s.prev) { F.setValueAtTime(hz(s.prev), t); F.setTargetAtTime(f, t, 0.03); }
          else if (k === 'metal') { F.setValueAtTime(f * 0.985, t); F.setTargetAtTime(f, t, 0.025); }
          else F.setValueAtTime(f, t);
          o.connect(dst); o.start(t); o.stop(fin + Rr + 0.3); oscs.push(o);
        }
        var vb = I.vib;
        if (vb && d > 0.25) {
          var lfo = c.createOscillator(), lg = c.createGain();
          lfo.frequency.value = vb[0] * az(0.94, 1.06); lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + vb[2]); lg.gain.linearRampToValueAtTime(f * vb[1], t + vb[2] + 0.25);
          lfo.connect(lg); oscs.forEach(function (o2) { lg.connect(o2.frequency); }); lfo.start(t); lfo.stop(fin + 0.4);
        }
        if (k === 'flauta') {                                                 /* soplo: aire al empezar y un poco siempre */
          var ns = c.createBufferSource(), bp = c.createBiquadFilter(), ng = c.createGain();
          ns.buffer = J.ruido; ns.loop = true; bp.type = 'bandpass'; bp.frequency.value = Math.min(J.sr * 0.45, f * 2); bp.Q.value = 1.2;
          ng.gain.setValueAtTime(0, t); ng.gain.linearRampToValueAtTime(s.v * 0.5, t + 0.015); ng.gain.setTargetAtTime(s.v * 0.07, t + 0.02, 0.04); ng.gain.setTargetAtTime(0, fin, 0.03);
          ns.connect(bp); bp.connect(ng); ng.connect(b); ns.start(t, R() * 1.5); ns.stop(fin + 0.3);
        }
      }
      function sonar(J, s) {
        var I = INST[s.i]; if (!I || !(s.t >= 0)) return;
        var b = bus(J, s.i, I);
        if (I.k === 'perc') return pegar(J, b, J.buf(s.i, 0), s.t, s.v, null, 1);
        if (I.k === 'cuerda' || I.k === 'modal' || I.k === 'piano') { var mk = s.m - (((s.m % 2) + 2) % 2); return pegar(J, b, J.buf(I.base || s.i, mk), s.t, s.v, s.ap ? s.d : null, Math.pow(2, (s.m - mk) / 12)); }
        sostenida(J, b, I, s);
      }
      function enRato(fn) { if (window.requestIdleCallback) requestIdleCallback(fn, { timeout: 300 }); else setTimeout(fn, 30); }
      function medir(buf) {
        var s = 0, n = 0, pk = 0;
        for (var ch = 0; ch < buf.numberOfChannels; ch++) { var d = buf.getChannelData(ch); for (var i = 0; i < d.length; i += 5) { var x = d[i]; s += x * x; n++; if (x > pk) pk = x; else if (-x > pk) pk = -x; } }
        var rms = Math.sqrt(s / Math.max(1, n)) || 1e-4, g = 0.075 / rms;
        if (pk * g > 0.7) g = 0.7 / pk;
        return lim(g, 0.05, 12);
      }
      /* fabricar() → { Pz, S }. Se prepara en ratos libres (≤ 4 ms cada uno) y se graba fuera del hilo de la sala */
      function preparar(fabricar, nombre, listo) {
        if (!OAC) return null;
        var W = { cancelado: false }, Pz, S, alta = !S3D.Gama || !S3D.Gama.alMenos || S3D.Gama.alMenos('alta'), sr = alta ? 32000 : 24000;
        try { var F = fabricar(); Pz = F.Pz; S = F.S; } catch (e) { if (DEPURAR) console.warn('[Música de fiesta]', e); return null; }
        var faltan = [], vistos = {};
        S.forEach(function (s) {
          var I = INST[s.i]; if (!I) return;
          var base = I.base || s.i, mk = I.k === 'perc' ? 0 : s.m - (((s.m % 2) + 2) % 2), c = base + ':' + mk;
          if (I.k !== 'perc' && I.k !== 'cuerda' && I.k !== 'modal' && I.k !== 'piano') return;
          if (!vistos[c]) { vistos[c] = 1; faltan.push([base, mk]); }
        });
        var i = 0, j = 0, fase = 0, J = null;
        function paso() {
          if (W.cancelado) return;
          var t0 = performance.now();
          try {
            if (fase === 0) { while (i < faltan.length && performance.now() - t0 < 4) { muestra(faltan[i][0], faltan[i][1], sr); i++; } if (i >= faltan.length) fase = 1; }
            else if (fase === 1) { J = armarCtx(Pz, sr); fase = 1.5; }
            else if (fase === 1.5) { J.ponerSala(); fase = 1.7; }
            else if (fase === 1.7) { J.ponerEco(); fase = 2; }
            else if (fase === 2) { while (j < S.length && performance.now() - t0 < 4) sonar(J, S[j++]); if (j >= S.length) fase = 3; }
            if (fase === 3) {
              fase = 4; W.t3 = performance.now();
              var hecho = function (buf) { if (W.cancelado || !buf) return; listo({ buffer: buf, gain: medir(buf), nombre: nombre, pieza: Pz, tGrabar: performance.now() - W.t3 }); };
              J.ctx.oncomplete = function (e) { hecho(e.renderedBuffer); };
              var pr = J.ctx.startRendering();
              if (pr && pr.then) { J.ctx.oncomplete = null; pr.then(hecho, function (e) { if (DEPURAR) console.warn('[Música de fiesta] grabar', e); W.fallo = true; }); }
              return;
            }
          } catch (e) { if (DEPURAR) console.warn('[Música de fiesta]', e); W.fallo = true; return; }
          enRato(paso);
        }
        enRato(paso);
        return W;
      }
      function pieza(id) { var V = VAR[id]; return function () { var Pz = componer(V); return { Pz: Pz, S: arreglar(Pz) }; }; }
      var NOTA = ['Do', 'Do♯', 'Re', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
      function tonoDe(Pz) { return Pz && Pz.raiz != null ? NOTA[((Pz.raiz % 12) + 12) % 12] + (Pz.modo === 'mayor' ? ' mayor' : ' menor') : ''; }

      /* ---------- 8. CUÁNDO SUENA ---------- */
      var MF = { sig: 0, sonando: null, lista: null, trabajo: null, orden: {}, ultimo: {}, cache: null, tc: 0, forzado: null, avisoT: 0, arranco: false, falla: 0 };
      function claveActual() {
        var ahora = performance.now();
        if (MF.tc && ahora - MF.tc < 5000) return MF.cache;
        MF.tc = ahora; var C = null; try { C = clavesFiesta(); } catch (e) {}
        return (MF.cache = C ? (FIESTA[C.dia] ? C.dia : FIESTA[C.tempo] ? C.tempo : null) : null);
      }
      function manda() {
        if (MF.forzado) return true;
        if (CONFIG.musicaFiestas === false || sinAdornos() || !OAC) return false;
        return !!claveActual();
      }
      function siguienteId(k) {
        var L = MF.orden[k];
        if (!L || !L.length) {
          L = FIESTA[k].slice(); for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)), x = L[i]; L[i] = L[j]; L[j] = x; }
          if (L.length > 1 && L[L.length - 1] === MF.ultimo[k]) L.unshift(L.pop());   /* nunca la misma dos veces seguidas */
          MF.orden[k] = L;
        }
        var id = L.pop(); MF.ultimo[k] = id; return id;
      }
      function silencio() { var c = CONFIG.silencioFiesta, a = c && c.length === 2 ? +c[0] : 10, b = c && c.length === 2 ? +c[1] : 24; return (a + R() * Math.max(0, b - a)) * 1000; }
      function volumen() { return CONFIG.volumenFiesta == null ? 1 : Math.max(0, +CONFIG.volumenFiesta || 0); }
      function sonarYa(n, L, salida) {
        var c = n.ctx, src = c.createBufferSource(), g = salida || c.createGain(), t = c.currentTime + 0.05, v = L.gain * volumen();
        if (!salida) g.connect(n.musica || n.destino);
        src.buffer = L.buffer; g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.25);
        src.connect(g); src.start(t);
        var S = { src: src, g: g, ctx: c, fin: performance.now() + L.buffer.duration * 1000 + 300, nombre: L.nombre, tono: tonoDe(L.pieza) };
        src.onended = function () { S.fin = 0; try { if (!salida) g.disconnect(); } catch (e) {} };
        return S;
      }
      function callar(rapido) {
        var S = MF.sonando; if (!S) return; MF.sonando = null;
        try {
          var c = S.ctx, g = S.g.gain; g.cancelScheduledValues(c.currentTime); g.setValueAtTime(g.value, c.currentTime); g.setTargetAtTime(0, c.currentTime, rapido ? 0.12 : 0.6);
          setTimeout(function () { try { S.src.stop(); } catch (e) {} try { S.g.disconnect(); } catch (e) {} }, rapido ? 900 : 3200);
        } catch (e) {}
      }
      function avisar(L, k) {
        if (CONFIG.avisoMusica === false || Museo.abierto || Museo.enPortada) return;
        var ahora = performance.now(); if (MF.avisoK === k && ahora - MF.avisoT < 150000) return;
        MF.avisoT = ahora; MF.avisoK = k;
        try { var av = S3D.mostrarAviso; if (typeof av === 'function') av('♪ Suena «' + L.nombre + '» por ' + NOMBRE_F[k] + '.', 4200, { titulo: 'Música de fiesta', icono: 'info', etiqueta: 'Música', prio: 1 }); } catch (e) {}
      }
      function revisar() {
        if (MF.forzado) return;
        var ahora = performance.now();
        if (!manda()) { if (MF.sonando) callar(); if (MF.trabajo) { MF.trabajo.cancelado = true; MF.trabajo = null; } MF.lista = null; return; }
        var k = claveActual(), n = nucleoS();
        if (!n || document.hidden || Museo.enPortada) { if (MF.sonando) callar(true); MF.sig = Math.max(MF.sig, ahora + 3000); return; }
        if (!MF.arranco) { MF.arranco = true; MF.sig = ahora + 5000; }
        if (MF.sonando) { if (ahora < MF.sonando.fin) return; MF.sonando = null; MF.sig = ahora + silencio(); }
        if (MF.lista && MF.lista.clave !== k) MF.lista = null;
        if (MF.trabajo && MF.trabajo.fallo) { MF.trabajo = null; MF.falla = ahora; }
        if (!MF.lista && !MF.trabajo && ahora - MF.falla > 30000) {
          var id = siguienteId(k), W = preparar(pieza(id), VAR[id].nombre, function (L) { if (MF.trabajo !== W) return; MF.trabajo = null; L.clave = k; MF.lista = L; });
          MF.trabajo = W; if (!W) MF.falla = ahora;
        }
        if (MF.lista && ahora >= MF.sig && n.ctx.state === 'running') { MF.sonando = sonarYa(n, MF.lista); avisar(MF.lista, k); MF.lista = null; }
      }
      /* prueba (modo debug): suena ya, aunque hoy no sea fiesta; mientras, el radio de época se calla */
      function probar(fabricar, nombre) {
        var n = nucleoS(); if (!n) return null;
        var c = n.ctx, salida = c.createGain(); salida.gain.value = 0; salida.connect(n.musica || n.destino);
        callar(true);
        var H = { vivo: true, S: null };
        function soltar() { if (MF.forzado === H) { MF.forzado = null; MF.sig = performance.now() + 8000; } }
        var W = preparar(fabricar, nombre, function (L) {
          if (!H.vivo) return;
          H.S = sonarYa(n, L, salida); H.nombre = L.nombre; H.tono = tonoDe(L.pieza);
          H.S.src.onended = function () { H.vivo = false; soltar(); try { salida.disconnect(); } catch (e) {} };
          if (DEPURAR) console.info('[Música de fiesta] ♪ ' + L.nombre + (H.tono ? ' · ' + H.tono : '') + ' · ' + L.buffer.duration.toFixed(1) + ' s');
        });
        if (!W) { try { salida.disconnect(); } catch (e) {} return null; }
        if (MF.forzado && MF.forzado.parar) MF.forzado.parar();
        MF.forzado = H;
        H.parar = function () { H.vivo = false; W.cancelado = true; if (H.S) try { H.S.src.stop(); } catch (e) {} try { salida.disconnect(); } catch (e) {} soltar(); };
        setTimeout(function () { if (H.vivo && !H.S) H.parar(); }, 45000);
        return H;
      }
      function muestraInstrumento(ins) {
        return function () {
          var I = INST[ins], S = [], t = 0.3, k;
          if (I.k === 'perc') { for (k = 0; k < 6; k++) S.push({ i: ins, m: 0, t: t + k * 0.42, v: 0.5 + 0.1 * (k % 2) }); }
          else {
            var c = 60 + 12 * Math.round(((I.lo != null && I.centro < 52 ? I.lo + 7 : I.centro) - 60) / 12), esc = [0, 4, 7, 12, 7, 4, 0];
            esc.forEach(function (o, j) { S.push({ i: ins, m: c + o, t: t + j * 0.34, d: 0.32, v: 0.8, ap: I.k === 'cuerda' || I.k === 'piano' }); });
            if (I.k === 'cuerda' || I.k === 'piano' || I.k === 'modal' || I.k === 'pad') [0, 4, 7, 12].forEach(function (o, j) { S.push({ i: ins, m: c + o, t: t + 2.6 + j * 0.02, d: I.k === 'pad' ? 1.6 : null, v: 0.45 }); });
          }
          return { Pz: { dur: 5.5 }, S: S };
        };
      }
      function estado() {
        if (MF.forzado) return 'Prueba: ' + (MF.forzado.nombre || 'preparando…');
        if (MF.sonando) return 'Suena «' + MF.sonando.nombre + '» (' + MF.sonando.tono + ')';
        var k = claveActual();
        if (!k) return 'Hoy no hay fiesta: suena la música de siempre';
        if (CONFIG.musicaFiestas === false) return 'Apagada (CONFIG.musicaFiestas = false)';
        return NOMBRE_F[k] + ': ' + (MF.trabajo ? 'preparando la siguiente pieza…' : MF.lista ? 'lista la siguiente («' + MF.lista.nombre + '»)' : 'en silencio entre piezas');
      }
      /* biblioteca del modo debug */
      var lista = [];
      Object.keys(FIESTA).forEach(function (k) {
        lista.push({ id: 'fiesta-' + k + '-azar', nombre: NOMBRE_F[k] + ' · una al azar', tocar: function () { var id = siguienteId(k); return probar(pieza(id), VAR[id].nombre); } });
        FIESTA[k].forEach(function (id) { lista.push({ id: 'fiesta-' + k + '-' + id, nombre: NOMBRE_F[k] + ' · ' + VAR[id].nombre, tocar: function () { return probar(pieza(id), VAR[id].nombre); } }); });
      });
      lista.push({ id: 'fiesta-siguiente', nombre: '⏭ Pasar ya a la siguiente pieza de fiesta (si hoy es fiesta)', tocar: function () { callar(true); MF.sig = 0; } });
      sonoteca('Música de fiesta (entorno-vivo.js)', lista);
      sonoteca('Instrumentos de la música de fiesta (entorno-vivo.js)', Object.keys(INST).filter(function (k) { return !INST[k].base; }).map(function (ins) {
        return { id: 'fiesta-inst-' + ins, nombre: NOMBRE_I[ins] || ins, tocar: function () { return probar(muestraInstrumento(ins), NOMBRE_I[ins] || ins); } };
      }));
      return {
        revisar: revisar, manda: manda, estado: estado, fiestas: function () { return Object.keys(FIESTA); },
        estilos: function (k) { return (FIESTA[k] || []).map(function (id) { return VAR[id].nombre; }); },
        /* panel de depuración → «Pruebas»: probarMusicaFiesta('muertos') (o cualquier fecha); sin nada, la de hoy o una al azar */
        probarMusicaFiesta: function (k) { k = FIESTA[k] ? k : (claveActual() || el(Object.keys(FIESTA))); var id = siguienteId(k); return probar(pieza(id), VAR[id].nombre); },
        pararMusicaFiesta: function () { if (MF.forzado && MF.forzado.parar) MF.forzado.parar(); callar(true); },
        _componer: componer, _arreglar: arreglar, _preparar: preparar, _pieza: pieza, _instr: muestraInstrumento, _VAR: VAR, _FIESTA: FIESTA, _INST: INST, _muestra: muestra
      };
    })();
    S3D.MusicaFiesta = MusicaFiesta;
    /* dic. 2026: cada paso de la revisión por separado, para que «🚀 Fluidez» diga cuál tarda (Entorno revisar.xxx) */
    var PE = {
      clima: function () { revisarClimaMenu(); }, lluvia: function () { revisarLluvia(); revisarSonLluvia(); revisarTormenta(); },
      cielo: function () { revisarFugaz(); revisarNubes(); revisarManchas(); revisarBruma(); },
      sombras: function () { pintarContacto(); tonoContacto(); revisarSombraSol(); },
      gato: function (p) { revisarGato(p); }, edificio: function (p) { revisarEdificio(p); }, acustica: function (p) { revisarAcustica(p); },
      bancas: function (p) { revisarBancas(p); }, viento: function () { revisarViento(); },
      cotidiano: function (p) { revisarCotidiano(p); }, movimiento: function (p) { revisarMov(p); }, lugares: function () { vigilarLugares(); },
      fiestas: function () { if (CONFIG.fiestasEnSala === true && !FI.hecho && rinc.listos) armarFiestas(); try { MusicaFiesta.revisar(); } catch (e) { if (DEPURAR) console.warn('[Música de fiesta]', e); } }   /* adornos de fiesta: apagados (solo papel picado) · música: sí */
    };
    function revisar() {
      if (!listo) return;
      var p = pos(); if (!p) return;
      ['clima', 'lluvia', 'cielo', 'sombras', 'gato', 'edificio', 'acustica', 'bancas', 'viento', 'cotidiano', 'lugares', 'fiestas'].forEach(function (k) {
        try { PE[k](p); } catch (e) { if (DEPURAR) console.warn('[Entorno] ' + k, e); }
      });
    }
    function esperarPlano() {
      /* se revisa seguido mientras está la pantalla de carga (así lo de la sala sale junto con el
         edificio) y cada 1.5 s después; los plazos son los mismos de antes, medidos en tiempo */
      var t0 = performance.now();
      (function revisarPlano() {
        var ms = performance.now() - t0;
        if (ms > 150000) return;
        var otra = function () { setTimeout(revisarPlano, enCarga() ? 120 : 1500); };
        if (!rej() || !(Museo.obras || []).length || (!mapa && ms < 36000)) { otra(); return; }   /* espera también el plano del techo (no más de medio minuto) */
        if (!RayoRapido.listo() && ms < 60000) { RayoRapido.preparar(); otra(); return; }   /* y los rayos rápidos: así nada congela la carga */
        var ya = enCarga();
        luego(function () { try { armarContacto(); } catch (e) { console.warn('[Sala 3D] Sombras de contacto no disponibles:', e); } });
        setTimeout(function () { luego(function () { try { armarAves(); } catch (e) { console.warn('[Sala 3D] Golondrinas no disponibles:', e); } }); }, ya ? 0 : 2000);
        setTimeout(function () { enCalma(function () { try { armarRincones(); } catch (e) { console.warn('[Sala 3D] Gato y bancas no disponibles:', e); } }); }, ya ? 0 : 4000);
        setTimeout(function () { luego(function () { try { precompilar(); } catch (e) {} }); }, ya ? 300 : 6500);
      })();
    }
    function precompilar() {
      var r = escena && escena.renderer, cam = camara(); if (!r || !cam || !raiz) return;
      var ocultos = [];
      raiz.traverse(function (o) { if (o !== raiz && !o.visible) { ocultos.push(o); o.visible = true; } });
      try {
        if (!r.compileAsync) { ocultos.forEach(function (o) { o.visible = false; }); return; }
        var pr = r.compileAsync(raiz, cam, escena.object3D); if (pr && pr.catch) pr.catch(function () {});
      } catch (e) {}
      ocultos.forEach(function (o) { o.visible = false; });           /* la lista de materiales ya se tomó: se vuelven a esconder al instante */
    }
    /* BANCAS, VIDA COTIDIANA Y GATO: dónde va cada cosa.
       Todo se busca en ratos libres (lugaresPoco / jardinPoco del módulo de lugares), en este orden:
         1. los rincones de las secciones,
         2. las bancas en los pasillos del jardín (con la espalda en la jardinera del árbol y de la
            vegetación); si no hubiera jardín, en rincones como antes,
         3. rincones extra para la vida cotidiana (sin repetir los de las bancas),
         4. el gato, en los rincones que sobren.
       Luego se vigila: si aparece una vitrina nueva (o se mueve), se revisa cada lugar y lo que ya
       no cabe se vuelve a acomodar en otro espacio libre (ver vigilarLugares). */
    var rinc = { corriendo: false, version: 0, firma: null, tFirma: 0, pendiente: false, listos: false };
    /* qué rincones ya están ocupados (bancas, vida cotidiana y gato): los adornos de las secciones
       (escena/adornos-de-secciones.js) buscan los suyos aparte, sin encimarse */
    function rinconesUsados() {
      var u = [];
      bancas.forEach(function (b) { u.push({ x: b.x, z: b.z }); });
      cot.lugares.forEach(function (l) { if (l.L) u.push({ x: l.L.x, z: l.L.z }); });
      if (gato && gato.lugares) gato.lugares.forEach(function (l) { u.push({ x: l.x, z: l.z }); });
      if (FI.puestos) FI.puestos.forEach(function (l) { u.push({ x: l.x, z: l.z }); });   /* (las piezas de las fiestas) */
      return u;
    }
    function avisarRincones() {
      rinc.listos = true;
      try { document.dispatchEvent(new CustomEvent('focine-rincones', { detail: { listos: true } })); } catch (e) {}
    }
    function sala3d() { return SalaViva._calendario && SalaViva._calendario._sala3d; }
    function armarRincones() {
      var vida = ['genteEpoca', 'cosasDejadas', 'objetosSuenan', 'ofrendaTemporada', 'animalesSala', 'calendarioPared', 'gentePasa'].some(on);
      if (!on('bancas') && !on('gato') && !vida) { avisarRincones(); return; }   /* nada que poner: la carga no se queda esperando */
      var S = sala3d(); if (!S || !S.lugaresPoco) return;
      if (rinc.corriendo) return;
      /* primero se acomodan las recepciones de las cartas (así nada queda encima de ellas ni enfrente) */
      if (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.esperando && S3D.Cartas.esperando() && (rinc.esperas = (rinc.esperas || 0) + 1) < 75) { setTimeout(armarRincones, 200); return; }
      var VF = vidaFija();
      if (VF) {                                                           /* la sala dice dónde va cada quien */
        rinc.corriendo = true;
        var verF = ++rinc.version;
        try { rinc.firma = S.firmaVitrinas(); } catch (e) { rinc.firma = null; }
        var finF = function () {
          if (verF !== rinc.version) return;
          try { if (on('gato') && !gato) { var LG = [].concat(VF.gato || []).map(lugarFijo).filter(Boolean); if (LG.length) armarGato(LG); } } catch (e) { console.warn('[Sala 3D] Gato:', e); }
          rinc.corriendo = false;
          avisarRincones();
          if (on('sonidosPueblo') || on('murmulloVisitantes') || on('objetosSuenan')) setTimeout(prepararGrabados, 3000);
        };
        var vidaF = function () { try { armarCotidiano([], bancas, [], finF); } catch (e) { console.warn('[Sala 3D] Vida cotidiana no disponible:', e); finF(); } };
        if (on('bancas') && S.jardinPoco) { try { S.jardinPoco(K, Gama.nivel() === 'alta' ? 6 : 5, function (J) { if (verF !== rinc.version) return; try { if (J && J.length) armarBancas(J, true); } catch (e) {} vidaF(); }); } catch (e) { vidaF(); } }
        else vidaF();
        return;
      }
      rinc.corriendo = true;
      var ver = ++rinc.version;
      try { rinc.firma = S.firmaVitrinas(); } catch (e) { rinc.firma = null; }
      S.lugaresPoco(K, null, function (L) {
        if (ver !== rinc.version) return;
        L = L.filter(function (q) { return dentroYLibre(q.x, q.z, 0.9 * K) && adentro(q.x, q.z); });
        var maxB = Gama.nivel() === 'alta' ? 6 : Gama.nivel() === 'media' ? 5 : 4;
        function seguir(J) {
          if (ver !== rinc.version) return;
          if (on('bancas')) {
            if (J && J.length) armarBancas(J, true);
            if (bancas.length < 2 && L.length) armarBancas(L, false);    /* sin jardín (u otra sala): en rincones */
          }
          var libres = L.filter(function (q) { return !bancas.some(function (b) { return Math.hypot(b.x - q.x, b.z - q.z) < 3 * K; }); });
          function fin(paraGato) {
            if (ver !== rinc.version) return;
            if (paraGato) libres = paraGato;
            if (on('gato') && !libres.length) { var qg = lugarDeRepuesto(0.6 * K); if (qg) libres = [qg]; }      /* plan B */
            if (on('gato') && libres.length) { if (gato) gato.lugares = libres; else armarGato(libres); }
            rinc.corriendo = false;
            avisarRincones();
            if (on('sonidosPueblo') || on('murmulloVisitantes') || on('objetosSuenan')) setTimeout(prepararGrabados, 3000);   /* los sonidos, grabados con calma (vitrola y máquina de coser primero) */
            if (DEPURAR) console.info('[Sala 3D] Lugares: ' + L.length + ' rincones · ' + bancas.length + ' bancas (' + bancas.filter(function (b) { return b.jardin; }).length + ' en el jardín) · vida: ' + cot.lugares.map(function (l) { return l.tipo; }).join(', '));
          }
          if (vida) S.lugaresPoco(K, L.concat(bancas), function (extra) {
            if (ver !== rinc.version) return;
            extra = (extra || []).filter(function (q) { return dentroYLibre(q.x, q.z, 0.9 * K) && adentro(q.x, q.z); });
            try { armarCotidiano(L, bancas, extra, fin); } catch (e) { console.warn('[Sala 3D] Vida cotidiana no disponible:', e); fin(null); }
          });
          else fin(null);
        }
        if (on('bancas')) S.jardinPoco(K, maxB, seguir); else seguir([]);
      });
    }
    /* deshacer bancas y vida cotidiana (para volver a acomodarlas): libera todo lo de la tarjeta de video */
    function soltarMalla(o) {
      o.traverse(function (n) {
        if (n.geometry) n.geometry.dispose();                         /* los materiales se comparten (sombras, figuras): se quedan */
      });
    }
    function deshacerRincones() {
      bancasMallas.forEach(function (m) { raiz.remove(m); soltarMalla(m); });
      bancasMallas = []; bancas.length = 0; cercana = null;
      try { mostrarChip(false); } catch (e) {}
      if (cot.raiz) {
        try { mostrarChipObj(null); } catch (e) {}
        try { pararEscoba(); } catch (e) {}
        if (cot.calendario && cot.calendario.tex) cot.calendario.tex.dispose();
        raiz.remove(cot.raiz); soltarMalla(cot.raiz);
      }
      var v = cot.version + 1;
      ['raiz', 'llamas', 'brillos', 'vapor', 'uLuz', 'uVapor', 'cercano', 'calendario', 'vendedor', 'afuera', 'perro', 'burro', 'escoba', 'fijo'].forEach(function (k) { cot[k] = null; });
      cot.figuras = []; cot.lugares = []; cot.objetos = []; cot.gallinas = []; cot.ocupados = []; cot.hecho = false; cot.version = v;
      LUCES = []; VAPORES = [];
      rinc.corriendo = false; rinc.version++; rinc.listos = false;
      try { document.dispatchEvent(new CustomEvent('focine-rincones', { detail: { listos: false } })); } catch (e) {}
      actividad(300);
    }
    /* VIGILAR: cada pocos segundos (en un rato libre) se compara la "firma" de las vitrinas.
       Si cambió, se revisa cada banca y cada rincón con la prueba completa de su huella; si algo ya
       no cabe, se vuelve a acomodar todo en espacios libres. Se espera a que no estés sentado ni
       usando la vitrola, y a que estés lejos de lo que se va a mover (así no lo ves brincar). */
    function vigilarLugares() {
      var S = sala3d(); if (!S || !S.firmaVitrinas || rinc.corriendo) return;
      var ahora = performance.now();
      if (ahora - rinc.tFirma < (rinc.pendiente ? 2500 : 4000)) return;
      rinc.tFirma = ahora;
      luego(function () {
        var f; try { f = S.firmaVitrinas(); } catch (e) { return; }
        if (!rinc.pendiente && f === rinc.firma) return;
        rinc.firma = f;
        /* ¿qué ya no cabe? */
        var malos = [];
        bancas.forEach(function (b) { if (b.L && !S.sigueLibre(b.L, K)) malos.push(b); });
        cot.lugares.forEach(function (l) { if (!l.L.fijo && !S.sigueLibre(l.L, K)) malos.push(l.L); });
        if (gato && gato.lugares) {
          var aqui = gato.lugares[gato.i], quedan = gato.lugares.filter(function (q) { return q.fijo || S.sigueLibre(q, K); });
          if (quedan.length) { gato.lugares = quedan; if (quedan.indexOf(aqui) < 0) { gato.i = 0; gato.mudar = 0; } }   /* se cambia de rincón en cuanto no lo veas */
        }
        if (!malos.length) { rinc.pendiente = false; return; }
        var p = pos(), cerca = p && malos.some(function (q) { return Math.hypot(q.x - p.x, q.z - p.z) < 9 * K; });
        if (sentado || cerca || cot.objetos.some(function (o) { return o.sonando; })) { rinc.pendiente = true; return; }   /* luego, cuando no se note */
        rinc.pendiente = false;
        if (DEPURAR) console.info('[Sala 3D] Vitrinas nuevas o movidas: se reacomodan ' + malos.length + ' lugar(es)');
        enCalma(function () { deshacerRincones(); setTimeout(function () { enCalma(armarRincones); }, 300); });
      });
    }
    function iniciar(esc) {
      if (listo || !esc) return;
      escena = esc; jugador = document.getElementById('player');
      if (!jugador || !window.THREE) return;
      var c = jugador.getAttribute('caminante') || {};
      K = Math.max(0.6, (+c.alturaOjos || 3.2) / 1.6); PISO = +c.alturaSuelo || 0;
      raiz = new THREE.Group(); raiz.name = 'entorno-vivo'; escena.object3D.add(raiz);
      listo = true;
      try { prepararSombraSol(); } catch (e) {}                  /* lo antes posible: antes de preparar los sombreadores */
      try { if (escena.renderer) Gama.afinar(escena.renderer.getContext()); } catch (e) {}
      pedirClima();
      setInterval(pedirClima, 20 * 60000);
      var armar = function () {
        armarMapa(function () {
          try { crearLluvia(); } catch (e) { console.warn('[Sala 3D] Lluvia no disponible:', e); }
          try { if (Gama.alMenos('alta')) crearNubes(); } catch (e) { console.warn('[Sala 3D] Sombras de nubes no disponibles:', e); }
          try { crearBruma(); } catch (e) { console.warn('[Sala 3D] Bruma no disponible:', e); }
          try { solClave = ''; revisarManchas(); } catch (e) { if (DEPURAR) console.warn('[Sala 3D] luz del sol', e); }
          if (DEPURAR) console.info('[Sala 3D] Entorno vivo: plano del techo ' + mapa.W + '×' + mapa.H + ' casillas de ' + mapa.c.toFixed(2) + ' m · gama ' + Gama.nivel());
        });
        esperarPlano();
      };
      var col2 = escena.systems && escena.systems.colisiones, empezar = function () { setTimeout(armar, enCarga() ? 60 : 3500); };   /* en la carga: justo después de juntar el edificio */
      if (col2 && col2.listo) empezar(); else escena.addEventListener('colisiones-listas', empezar, { once: true });
      setInterval(function () { if (!document.hidden) try { revisar(); } catch (e) { if (DEPURAR) console.warn('[Entorno]', e); } }, 500);
      teclas();
      Gama.alCambiar(function () { rehacerPorGama(); if (nubes && !Gama.alMenos('alta')) nubes.malla.visible = false; setTimeout(function () { luego(precompilar); }, 500); });
    }

    return {
      _perf: PE,
      iniciar: iniciar,
      cuadro: cuadro,
      destellando: function () { return destello; },
      clima: function () { return clima; },
      /* DEPURACIÓN: poner un clima (despejado, parcial, nublado, llovizna, lluvia, tormenta, niebla) o null para el real */
      probarClima: function (nombre) {
        if (!nombre) { climaPuesto = false; try { localStorage.removeItem('focine-clima'); } catch (e) {} pedirClima(); return 'real'; }
        ponerClima(climaFijo(nombre), 'prueba');
        return clima.estado;
      },
      /* la luz de puertas y ventanas se vuelve a armar ya (al cambiar la hora de prueba) */
      refrescarLuz: function () { solClave = ''; solT = 0; try { revisarManchas(); } catch (e) {} },
      sentado: function () { return !!sentado; },
      rinconesUsados: rinconesUsados,
      rinconesListos: function () { return !!rinc.listos && !rinc.corriendo; },
      levantarse: levantarse,
      _sol: solAhora, _clima: deCodigo, _temporada: climaPorTemporada,
      /* una figura de la gente de la época, suelta (la usa la recepción de las cartas: Entorno.figura): malla animada, sin escalar */
      figura: function (tipo, op) { if (!TIPOS_FIG[tipo]) return null; var m = cerrarFig(TIPOS_FIG[tipo](op || {}), tipo); m.matrixAutoUpdate = true; return m; }
    };
  })(); S3D.Entorno = Entorno;
});