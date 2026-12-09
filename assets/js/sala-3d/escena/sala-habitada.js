/* escena/sala-habitada.js
   ESCENA VIVA: efectos gráficos de la sala
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 15647–16466).
   Comparte con otros archivos: Habitada.
   Usa de otros archivos: esPersonaje, texturaCanvas, sinRaycast, rayoNuevo, pocoMovimiento, CONFIG, ESTA_TACTIL, Museo, Sonido.
*/
SalaPartes.parte('escena/sala-habitada', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var esPersonaje = S3D.esPersonaje, texturaCanvas = S3D.texturaCanvas, sinRaycast = S3D.sinRaycast,
      rayoNuevo = S3D.rayoNuevo, pocoMovimiento = S3D.pocoMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido;

  /* ======================================================================
     ESCENA VIVA: efectos gráficos de la sala
     1. Haces de luz de las lámparas (con polvo flotando) según la hora
     2. Recorrido con linterna (tecla K o el menú)
     3. Brillo de barniz que se mueve sobre la foto al caminar
     4. Brillo de la lámpara reflejado en el piso encerado
     5. Fotos que se enfocan (de borrosas a nítidas) la primera vez que te acercas
     6. Sello de lacre (Antiguo) / marca de neón (Digital) en las obras vistas
     7. Profundidad: la foto se mueve un poco dentro del marco al acercarte
     8. Marcos de neón que se dibujan solos (modo Digital)
     9. Claqueta de cine al entrar a una sección (ver mostrarRotulo)
    10. Proyector colgado cerca de las vigas en cada video (antiguo / moderno)
    11. Telón de terciopelo al entrar (en el bloque de diseño, al final)
    12. Créditos de "FIN" al conocer todas las obras
    13. Marquesina "Próxima función" hacia la siguiente sala
    14. Vida afuera: mariposas, pájaros o luciérnagas según la hora
    15. Foto del recuerdo (apagada: CONFIG.fotoRecuerdo)
    Rendimiento: todo usa piezas recicladas (unas pocas a la vez, solo las
    obras cercanas), texturas dibujadas una sola vez y nada pide dibujar
    a toda velocidad salvo mientras dura una animación corta.
    Respeta "Menos movimiento", los niveles de animación y "Quitar adornos".
    ====================================================================== */
  /* ======================================================================
     SALA HABITADA: cinco detalles para que la sala se sienta viva.
       1. VISITANTES DE OTRA ÉPOCA: seis personas EN 3D hechas con código, con la ropa a color
          de la época (sólidas en Antiguo; holograma translúcido con velo aqua en Digital), paradas frente a la foto o el video de un
          Punto_cuadro / Punto_video y mirándola, con su sombra en el piso. Se desvanecen al acercarte, como
          un recuerdo, y nunca tapan la obra que quieres ver.
       2. CADA SECCIÓN CON SU VOZ Y SU LUZ: junto a la semblanza suena un "radio de
          época" (melodía propia de cada sección, con crujido de disco en Antiguo y
          sintetizador suave en Digital) que se oye al acercarte y del lado donde está;
          la luz general toma un tono distinto en cada sección.
       3. TU SOMBRA en el piso, suave, siguiéndote.
       4. FOCO DE TEATRO: si te quedas unos segundos frente a una obra, lo demás baja
          un poco y la obra queda como en escenario.
       5. (El polvo que se arremolina al caminar vive en iniciarAtmosfera.)
     OPTIMIZACIÓN:
       · Visitantes: unos cientos de triángulos por persona, sin texturas; una llamada de
         dibujo por tipo de persona que esté a la vista (las demás no se dibujan) y una
         para todas las sombras; máximo 4 a la vez (3 en teléfono), solo las cercanas.
       · Sombra: un plano con una textura de 64 px.
       · Foco: es una capa de la página (CSS), no le cuesta nada al 3D.
       · Radio: solo suena el de la sección más cercana y solo si estás cerca;
         lejos no existe ningún nodo de sonido trabajando.
       · Nada pide dibujar a toda velocidad si no te mueves (salvo fundidos cortos).
     Respeta: sonido apagado, "Silenciar sonidos", "Quitar adornos", "Animaciones:
     pocas / nada", movimiento reducido del sistema y contraste alto.
     Cada parte se apaga en CONFIG: visitantesEpoca, radioSecciones, luzPorSeccion,
     sombraVisitante, focoTeatro.
     ====================================================================== */
  var Habitada = (function () {
    var html = document.documentElement;
    var reduceSis = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var escena = null, raiz = null, jugador = null, listo = false, modo = '';
    var V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), M1 = new THREE.Matrix4(), Q1 = new THREE.Quaternion(), S1 = new THREE.Vector3();
    var E1 = new THREE.Euler(0, 0, 0, 'YXZ'), C1 = new THREE.Color();
    var K = 2;                                  /* escala del museo (alturaOjos / 1.6) */
    var rayo = null, ABAJO = new THREE.Vector3(0, -1, 0);
    function activo(nombre) { return CONFIG[nombre] !== false; }
    function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }
    function quieto() { return pocoMovimiento() || reduceSis; }
    function digital() { return html.getAttribute('data-mode') === 'digital'; }
    function modelo() { var m = document.getElementById('museo-modelo'); return m && m.getObject3D('mesh'); }
    /* RAYOS BARATOS: en lugar de probar todo el edificio, solo las piezas originales del modelo
       (no las grandes piezas "unidas" para dibujar) cuya caja toca el rayo. Las cajas se
       calculan una vez (y se refrescan cada pocos segundos por si el edificio se reacomodó). */
    var piezas = null, piezasT = 0, golpes = [], CAJA = new THREE.Vector3();
    function lasPiezas() {
      var ahora = performance.now();
      if (piezas && ahora - piezasT < 8000) return piezas;
      var o3 = modelo(); if (!o3) return [];
      piezasT = ahora;
      var L = [];
      o3.updateMatrixWorld(true);
      o3.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.userData.esUnion || !o.geometry) return;
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        L.push({ m: o, caja: o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld) });
      });
      piezas = L;
      return L;
    }
    function golpeValido(h) {
      var mat = Array.isArray(h.object.material) ? h.object.material[0] : h.object.material;
      return !(mat && mat.visible === false);
    }
    /* altura real del piso bajo un punto (rayo hacia abajo) */
    /* dic. 2026: el piso también con el RAYO RÁPIDO (rejilla de triángulos): probar pieza por pieza el edificio entero
       tardaba ~40 ms en la sala 3 y daba tirones. Mientras la rejilla se arma, se espera (undefined = «todavía no»);
       solo si no llega en 20 s se usa el camino lento. */
    var rrDesde = 0;
    function rapidoONada() {
      var RR = S3D.RayoRapido;
      if (RR && RR.listo && RR.listo()) return RR;
      if (RR && RR.preparar) RR.preparar();
      rrDesde = rrDesde || performance.now();
      return performance.now() - rrDesde < 20000 ? undefined : null;
    }
    function piso(x, z, desde) {
      var RR = rapidoONada();
      if (RR === undefined) return undefined;
      if (RR) { var hp = RR.lanzar(x, desde, z, 0, -1, 0, 12 * K); if (hp !== undefined) return hp ? hp.point.y : null; }
      var P = lasPiezas(); if (!P.length) return null;
      rayo = rayo || rayoNuevo(); rayo.layers.enableAll();
      V1.set(x, desde, z); rayo.set(V1, ABAJO); rayo.near = 0; rayo.far = 12 * K;
      var mejor = Infinity, y = null;
      for (var i = 0; i < P.length; i++) {
        var c = P[i].caja;
        if (x < c.min.x || x > c.max.x || z < c.min.z || z > c.max.z || c.min.y > desde) continue;
        golpes.length = 0;
        try { P[i].m.raycast(rayo, golpes); } catch (e) { continue; }
        for (var k = 0; k < golpes.length; k++) if (golpes[k].distance < mejor && golpeValido(golpes[k])) { mejor = golpes[k].distance; y = golpes[k].point.y; }
      }
      return y;
    }
    /* ¿hay muro entre dos puntos (a la altura del pecho)? */
    function muroEntre(ax, az, bx, bz, y) {
      /* RENDIMIENTO: si el rayo rápido del edificio (rejilla de triángulos) ya está listo, se usa ese:
         es decenas de veces más barato que preguntarle a cada pieza del modelo */
      var RR = rapidoONada();
      if (RR === undefined) return undefined;
      if (RR) {
        var lx = bx - ax, lz = bz - az, LL = Math.hypot(lx, lz); if (LL < 1e-3) return false;
        var h = RR.lanzar(ax, y, az, lx, 0, lz, LL);
        if (h !== undefined) return !!h;
      }
      var P = lasPiezas(); if (!P.length) return true;
      rayo = rayo || rayoNuevo(); rayo.layers.enableAll();
      var dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz); if (L < 1e-3) return false;
      V1.set(ax, y, az); V2.set(dx / L, 0, dz / L); rayo.set(V1, V2); rayo.near = 0; rayo.far = L;
      for (var i = 0; i < P.length; i++) {
        if (!rayo.ray.intersectBox(P[i].caja, CAJA) || CAJA.distanceTo(V1) > L) continue;
        golpes.length = 0;
        try { P[i].m.raycast(rayo, golpes); } catch (e) { continue; }
        for (var k = 0; k < golpes.length; k++) if (golpes[k].distance <= L && golpeValido(golpes[k])) return true;
      }
      return false;
    }
    /* Los rayos se hacen en los ratos libres del navegador (entre cuadros), nunca en medio de uno:
       así medir el piso o un muro no provoca tirones aunque el teléfono sea lento. Uno a la vez. */
    var ocioCola = [], ocioCorre = false;
    function enOcio(clave, fn) {
      if (ocioCola.some(function (q) { return q.clave === clave; })) return;
      ocioCola.push({ clave: clave, fn: fn });
      if (ocioCorre) return;
      ocioCorre = true;
      var pedir = window.requestIdleCallback ? function (f) { window.requestIdleCallback(f, { timeout: 1200 }); } : function (f) { setTimeout(f, 60); };
      var uno = function (dl) {
        /* si el rato libre ya casi se acaba, se espera al siguiente (así un rayo largo no se come el cuadro) */
        if (dl && dl.timeRemaining && !dl.didTimeout && dl.timeRemaining() < 8) { pedir(uno); return; }
        var q = ocioCola.shift();
        if (q) { try { q.fn(); } catch (e) {} }
        if (ocioCola.length) pedir(uno); else ocioCorre = false;
      };
      pedir(uno);
    }
    function azar(n) { var x = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }

    /* ------------------------------------------------------------------
       1. VISITANTES DE OTRA ÉPOCA
       ------------------------------------------------------------------ */
    var vis = { malla: null, mallas: [], material: null, sombras: null, lugares: null, activos: [], ultX: 1e9, ultZ: 1e9, anima: false };
    /* ------------------------------------------------------------------
       PERSONAS EN 3D, hechas con código (sin archivos que descargar).
       Cada figura se arma con formas suaves (cabeza, torso torneado, hombros, brazos con
       codo y mano, piernas con rodilla, sombrero, rebozo, bastón…) y se junta en UNA sola
       geometría. Estilo "escultura de museo" sin cara:
         · Antiguo: a todo color (manta, rebozo, palma, mezclilla…), sólida, con brillo cálido en la orilla.
         · Digital: holograma a color con velo aqua, translúcido y limpio (solo se ve su cara exterior, no
           sus piezas por dentro), orilla de luz y líneas de barrido.
       Medidas en metros para una persona de ~1.70 m, mirando hacia +Z, pies en y = 0.
       Cada parte lleva su color (ver PALETAS: piel, ropa, sombrero, cabello, zapatos…),
       los mismos de la gente de la vida cotidiana; sin texturas, todo va en la geometría.
       ------------------------------------------------------------------ */
    var NFIG = 6, MAXV = ESTA_TACTIL ? 8 : 16, SEG = ESTA_TACTIL ? 7 : 10;     /* MAXV = cupo de las mallas; cuántos se ven a la vez lo decide la calidad (limiteVis) */
    /* dic. 2026: CUÁNTOS VISITANTES A LA VEZ según la fluidez: alta 16 · media 9 · baja 4 (en celular 8 · 5 · 3).
       Siempre los más cercanos; los demás siguen en el museo y aparecen al acercarte. */
    function limiteVis() {
      var G = S3D.Gama, n = !G ? 'media' : G.alMenos('alta') ? 'alta' : G.alMenos('media') ? 'media' : 'baja';
      var t = ESTA_TACTIL ? { alta: 8, media: 5, baja: 3 } : { alta: 16, media: 9, baja: 4 };
      var m = +CONFIG.visitantesMax; return Math.max(1, Math.min(MAXV, m > 0 ? Math.min(m, t[n]) : t[n]));
    }
    var TONO = { piel: 'piel', ropa: 'ropa', ropa2: 'ropa2', oscuro: 'oscuro', claro: 'claro' };
    /* LOS COLORES DE CADA PERSONA (los mismos de la gente de la época: manta, rebozo, palma, mezclilla…).
       Cada parte nombra su color; lo que no esté en la lista usa el de "ropa". */
    var PIEL = '#9a6a48', PIEL2 = '#86583a', PELO = '#1d1612', ZAPATO = '#2a1f19', HUARACHE = '#7a5032', PALMA = '#d9c18a', MANTA = '#efe8d8', MANTA2 = '#ddd3bd';
    var PALETAS = [
      { piel: PIEL2, ropa: '#4a3b30', ropa2: '#3b3a3f', oscuro: '#2a221d', claro: '#d8cdb4', cabello: PELO, zapato: ZAPATO, sombrero: '#3b302a', cinta: '#7a2f28' },   /* señor de traje */
      { piel: PIEL, ropa: '#f2ece0', ropa2: '#2f3d5e', oscuro: PELO, claro: '#8a3b30', cabello: PELO, zapato: ZAPATO, liston: '#c0436e' },                             /* señora de rebozo */
      { piel: PIEL, ropa: MANTA, ropa2: '#3d4a63', oscuro: PELO, claro: MANTA, cabello: PELO, zapato: ZAPATO, sombrero: '#6b5a44', tirantes: '#5a3d27' },             /* niño de tirantes */
      { piel: PIEL2, ropa: MANTA, ropa2: MANTA2, oscuro: '#5c3c24', claro: '#7a4a3a', cabello: '#b8b1a6', zapato: HUARACHE, sombrero: PALMA, baston: '#5c3c24' },      /* abuelo de jorongo */
      { piel: PIEL, ropa: '#c46a5a', ropa2: '#b65a4c', oscuro: PELO, claro: '#f3efe4', cabello: PELO, zapato: '#3a2a22', cinto: '#2a211c', bolsa: '#5a3d27' },        /* joven de los 50 */
      { piel: PIEL2, ropa: MANTA2, ropa2: PALMA, oscuro: PELO, claro: MANTA, cabello: PELO, zapato: HUARACHE, sombrero: PALMA, morral: '#a8863f' }                    /* campesino */
    ];
    var CACHE_COL = {};
    var RASGOS = { ojos: '#1b130f', blanco: '#e9e0d2', labios: '#7a3f33' };
    function colorParte(tipo, k) {
      var P = PALETAS[tipo] || PALETAS[0], hex = RASGOS[k] || (k === 'ceja' ? P.cabello : null) || P[k] || P.ropa, c = CACHE_COL[hex];
      if (!c) { var cc = new THREE.Color(hex); c = CACHE_COL[hex] = [cc.r, cc.g, cc.b]; }
      return c;
    }
    /* dic. 2026: cada figura se arma en dos versiones: CERCA (más caras redondas, nariz, mentón, pulgares, flecos,
       pliegues, botones) y LEJOS (sencilla, menos caras). Cada vértice sabe a qué parte pertenece (0 cuerpo · 1 cabeza ·
       2 brazo que saluda · 3 el otro brazo) y alrededor de qué punto gira: así respiran, voltean y saludan en la tarjeta
       de video, sin volver a armar nada. */
    function armarFigura(tipo, detalle) {
      var SEG = detalle ? (ESTA_TACTIL ? 9 : 12) : (ESTA_TACTIL ? 6 : 7);      /* (tapa al SEG de afuera dentro de esta función) */
      var CAT = { ropa: 1, ropa2: 2, claro: 3, oscuro: 4, sombrero: 5, cinta: 5, tirantes: 5, bolsa: 5, morral: 5, liston: 5, cinto: 5, baston: 5 };
      var pos = [], nor = [], ton = [], cat = [], par = [], piv = [], esTipo = tipo, NM = new THREE.Matrix3(), PV = new THREE.Vector3(), NV = new THREE.Vector3();
      var PARTE = { p: 0, x: 0, y: 0, z: 0 };
      function parte(p, x, y, z) { PARTE.p = p; PARTE.x = x || 0; PARTE.y = y || 0; PARTE.z = z || 0; }
      function poner(geo, m, tono) {
        var g = geo.index ? geo.toNonIndexed() : geo;            /* conserva las normales suaves de cada forma */
        var p = g.attributes.position, n = g.attributes.normal;
        NM.getNormalMatrix(m);
        for (var i = 0; i < p.count; i++) {
          PV.fromBufferAttribute(p, i).applyMatrix4(m); NV.fromBufferAttribute(n, i).applyMatrix3(NM).normalize();
          var cp = colorParte(esTipo, tono); pos.push(PV.x, PV.y, PV.z); nor.push(NV.x, NV.y, NV.z); ton.push(cp[0], cp[1], cp[2]);
          par.push(PARTE.p); piv.push(PARTE.x, PARTE.y, PARTE.z); cat.push(CAT[tono] || 0);
        }
        g.dispose(); if (g !== geo) geo.dispose();
      }
      function mat(x, y, z, sx, sy, sz, rx, ry, rz) {
        return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
      }
      function ovalo(r, x, y, z, sx, sy, sz, tono, rx, ry, rz) {
        var n = r < 0.03 ? 6 : (r < 0.06 ? Math.max(6, SEG - 3) : SEG);           /* piezas chicas, menos caras */
        poner(new THREE.SphereGeometry(r, n, Math.max(4, Math.round(n * 0.6))), mat(x, y, z, sx, sy, sz, rx, ry, rz), tono);
      }
      /* cápsula de a hasta b */
      function capsula(r, a, b, tono) {
        var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
        var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        poner(new THREE.CapsuleGeometry(r, Math.max(0.001, L), r < 0.02 ? 1 : 2, r < 0.02 ? 5 : SEG - 2), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), tono);
      }
      /* tramo que se adelgaza (muslo → rodilla, brazo → muñeca) */
      function tramo(r1, r2, a, b, tono) {
        var A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]), d = B.clone().sub(A), L = d.length();
        var q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
        poner(new THREE.CylinderGeometry(r2, r1, L, SEG - 1, 1, true), new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)), tono);
        if (!tramo.sinTapa) ovalo(r1, a[0], a[1], a[2], 1, 1, 1, tono);
        ovalo(r2, b[0], b[1], b[2], 1, 1, 1, tono);
      }
      /* pieza torneada: perfil [[radio, altura]...]; sz < 1 la aplana de adelante hacia atrás.
         Si se inclina (rx), gira alrededor de la altura "giro" (no de los pies) */
      function torno(perfil, sz, tono, dz, rx, giro) {
        var y0 = giro || 0;
        var pts = perfil.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1] - y0); });
        poner(new THREE.LatheGeometry(pts, SEG + 2), mat(0, y0, dz || 0, 1, 1, sz, rx), tono);
      }
      function disco(r, h, x, y, z, tono, rx, rz, r2) { poner(new THREE.CylinderGeometry(r2 || r, r, h, SEG + 8, 1), mat(x, y, z, 1, 1, 1, rx, 0, rz), tono); }
      function caja(w, h, d, x, y, z, tono, rx, ry) { poner(new THREE.BoxGeometry(w, h, d), mat(x, y, z, 1, 1, 1, rx, ry), tono); }

      /* piezas del cuerpo */
      function piernas(sep, cadera, grosor, tono, tonoZapato, zapato) {
        var g = grosor || 1;
        for (var s = -1; s <= 1; s += 2) {
          tramo(0.07 * g, 0.054 * g, [s * sep, cadera, 0], [s * sep * 1.04, cadera * 0.54, 0.018], tono);
          tramo.sinTapa = true;
          tramo(0.054 * g, 0.042 * g, [s * sep * 1.04, cadera * 0.54, 0.018], [s * sep * 1.08, 0.085, 0], tono);
          tramo.sinTapa = false;
          ovalo(0.048, s * sep * 1.08, 0.04, 0.045, 1.05, 0.72, zapato || 2.3, tonoZapato || 'zapato');
        }
      }
      function brazo(s, hombro, codo, mano, tono, rArriba, rAbajo) {
        ovalo((rArriba || 0.055) * 1.02, hombro[0], hombro[1], hombro[2], 1, 1, 1, tono);
        tramo.sinTapa = true;
        tramo(rArriba || 0.055, (rAbajo || 0.046) * 1.04, hombro, codo, tono);
        tramo((rAbajo || 0.046) * 1.04, (rAbajo || 0.046) * 0.78, codo, mano, tono);
        tramo.sinTapa = false;
        var d = new THREE.Vector3(mano[0] - codo[0], mano[1] - codo[1], mano[2] - codo[2]).normalize();
        ovalo(0.04, mano[0] + d.x * 0.045, mano[1] + d.y * 0.045, mano[2] + d.z * 0.045, 0.8, 1.25, 0.55, TONO.piel);
        if (detalle) ovalo(0.016, mano[0] + d.x * 0.03 - s * 0.02, mano[1] + d.y * 0.03, mano[2] + d.z * 0.03 + 0.022, 0.8, 1.4, 0.8, TONO.piel);   /* pulgar */
      }
      function cabeza(y, z, inclina, cabello) {
        var zc = z || 0, ti = inclina || 0, ci = Math.cos(ti), si = Math.sin(ti);
        /* un punto de la cara (dy arriba, dz al frente desde el centro de la cabeza), girado con la inclinación */
        function enCara(dx, dy, dz) { return [dx, y + dy * ci - dz * si, zc + dy * si + dz * ci]; }
        capsula(0.044, [0, y - 0.17, zc * 0.5], [0, y - 0.07, zc * 0.8], TONO.piel);                /* cuello */
        ovalo(0.098, 0, y, zc, 0.9, 1.1, 1, TONO.piel, ti);
        var o1 = enCara(-0.088, -0.008, -0.004), o2 = enCara(0.088, -0.008, -0.004);
        ovalo(0.018, o1[0], o1[1], o1[2], 0.55, 1.2, 1, TONO.piel); ovalo(0.018, o2[0], o2[1], o2[2], 0.55, 1.2, 1, TONO.piel);   /* orejas */
        /* dic. 2026: el cabello es un casquete ARRIBA Y ATRÁS (antes era casi una esfera entera sobre la cabeza y solo dejaba
           asomar el centro de la cara: parecía máscara) */
        if (cabello !== false) { var cb = enCara(0, 0.03, -0.032); ovalo(0.1, cb[0], cb[1], cb[2], 0.95, 0.96, 0.9, 'cabello', ti - 0.2); }
        /* RASGOS de escultura amable: ojos almendrados con un brillo, cejas, nariz, boca y mentón. Todos siguen la
           inclinación de la cabeza (el niño mira hacia arriba). De lejos solo ojos y cejas. */
        for (var lado = -1; lado <= 1; lado += 2) {
          var oj = enCara(lado * 0.031, 0.012, 0.0885);
          ovalo(0.0125, oj[0], oj[1], oj[2], 1.35, 0.78, 0.55, 'ojos', ti);
          if (detalle) { var br = enCara(lado * 0.027, 0.016, 0.0938); ovalo(0.0032, br[0], br[1], br[2], 1, 1, 0.6, 'blanco'); }   /* brillo del ojo */
          var c1 = enCara(lado * 0.016, 0.034, 0.0905), c2 = enCara(lado * 0.047, 0.037, 0.0765);
          capsula(detalle ? 0.0045 : 0.006, c1, c2, 'ceja');
        }
        if (detalle) {
          var na = enCara(0, -0.01, 0.093); ovalo(0.015, na[0], na[1], na[2], 0.72, 1.25, 1.05, TONO.piel, ti);       /* nariz */
          var bo = enCara(0, -0.047, 0.0865); ovalo(0.017, bo[0], bo[1], bo[2], 1.45, 0.32, 0.45, 'labios', ti);      /* boca */
          var me = enCara(0, -0.075, 0.05); ovalo(0.027, me[0], me[1], me[2], 1.2, 0.7, 0.8, TONO.piel, ti);      /* mentón */
        }
      }

      var D = detalle;
      if (tipo === 0) {              /* señor de traje y sombrero de fieltro, manos atrás */
        piernas(0.092, 0.9, 1, TONO.ropa2);
        torno([[0, 0.82], [0.172, 0.83], [0.19, 0.96], [0.188, 1.12], [0.205, 1.3], [0.215, 1.38], [0.19, 1.44], [0.12, 1.48], [0.05, 1.5], [0, 1.5]], 0.6, TONO.ropa);   /* saco */
        if (D) for (var b0 = 0; b0 < 3; b0++) ovalo(0.011, 0, 1.05 + b0 * 0.11, 0.118 - b0 * 0.004, 1, 1, 0.5, 'oscuro');   /* botones */
        parte(3.25, -0.2, 1.39, -0.01); brazo(-1, [-0.2, 1.39, -0.01], [-0.215, 1.13, -0.07], [-0.06, 0.99, -0.15], TONO.ropa);   /* manos atrás (al caminar se sueltan) */
        parte(2.25, 0.2, 1.39, -0.01);  brazo(1, [0.2, 1.39, -0.01], [0.215, 1.13, -0.07], [0.06, 0.99, -0.15], TONO.ropa);
        parte(4, -0.2, 1.39, -0.01); brazo(-1, [-0.2, 1.39, -0.01], [-0.218, 1.13, 0.0], [-0.208, 0.89, 0.04], TONO.ropa);      /* brazos sueltos para caminar */
        parte(4, 0.2, 1.39, -0.01);  brazo(1, [0.2, 1.39, -0.01], [0.218, 1.13, 0.0], [0.208, 0.89, 0.04], TONO.ropa);
        parte(1, 0, 1.47, 0);
        cabeza(1.64);
        disco(0.19, 0.012, 0, 1.722, 0, 'sombrero', 0, 0, 0.188);                            /* ala */
        torno([[0, 1.72], [0.098, 1.72], [0.095, 1.78], [0.084, 1.82], [0.05, 1.836], [0, 1.83]], 0.9, 'sombrero');   /* copa */
        disco(0.0985, 0.024, 0, 1.736, 0, 'cinta');                                         /* cinta */
        parte(0);
      } else if (tipo === 1) {       /* señora con rebozo de flecos y trenza */
        parte(0.5);                                                                           /* falda hasta el piso: las piernas no se abren */
        for (var s1 = -1; s1 <= 1; s1 += 2) ovalo(0.045, s1 * 0.075, 0.04, 0.05, 1, 0.7, 1.9, 'zapato');
        torno([[0, 0.025], [0.3, 0.025], [0.29, 0.12], [0.26, 0.32], [0.21, 0.62], [0.165, 0.88], [0.135, 0.98], [0, 0.99]], 0.82, TONO.ropa2);   /* falda amplia */
        torno([[0, 0.95], [0.138, 0.96], [0.148, 1.16], [0.165, 1.34], [0.11, 1.44], [0, 1.46]], 0.64, TONO.ropa);
        torno([[0, 1.0], [0.252, 1.0], [0.272, 1.1], [0.262, 1.26], [0.225, 1.37], [0.15, 1.45], [0.07, 1.49], [0, 1.495]], 0.68, TONO.claro);   /* rebozo */
        if (D) {
          for (var f = -6; f <= 6; f++) { var an = f / 6 * 1.35, rr = 0.262; capsula(0.007, [Math.sin(an) * rr, 1.0, -Math.cos(an) * rr * 0.68], [Math.sin(an) * rr * 1.02, 0.95, -Math.cos(an) * rr * 0.7], TONO.claro); }   /* flecos */
          for (var pl = -2; pl <= 2; pl++) { var ap = pl / 2 * 1.1; capsula(0.009, [Math.sin(ap) * 0.268, 1.04, -Math.cos(ap) * 0.268 * 0.68], [Math.sin(ap) * 0.255, 1.3, -Math.cos(ap) * 0.255 * 0.68], TONO.claro); }   /* pliegues del rebozo */
          for (var pf = -3; pf <= 3; pf++) { var af = pf / 3 * 2.4; capsula(0.012, [Math.sin(af) * 0.292, 0.06, Math.cos(af) * 0.292 * 0.82], [Math.sin(af) * 0.215, 0.6, Math.cos(af) * 0.215 * 0.82], TONO.ropa2); }   /* pliegues de la falda */
        }
        parte(3.5, -0.19, 1.36, 0.02); brazo(-1, [-0.19, 1.36, 0.02], [-0.22, 1.12, 0.07], [-0.1, 1.05, 0.17], TONO.claro, 0.055, 0.05);   /* brazos bajo el rebozo, al frente */
        parte(2.5, 0.19, 1.36, 0.02);  brazo(1, [0.19, 1.36, 0.02], [0.22, 1.12, 0.07], [0.1, 1.05, 0.17], TONO.claro, 0.055, 0.05);
        parte(1, 0, 1.43, 0);
        cabeza(1.6, 0, 0, false);
        ovalo(0.102, 0, 1.632, -0.036, 0.97, 0.98, 0.9, 'cabello', -0.2);                     /* cabello recogido (arriba y atrás) */
        for (var t = 0; t < (D ? 8 : 4); t++) { var tt = D ? t : t * 2; ovalo(D ? 0.026 : 0.03, (tt % 2 ? 0.006 : -0.006), 1.53 - tt * 0.052, -0.118 - tt * 0.004, 1.15, D ? 1.35 : 2.2, 1, 'cabello'); }   /* trenza */
        ovalo(0.026, 0, 1.11, -0.15, 1.6, 0.7, 0.8, 'liston');                               /* listón */
        parte(0);
      } else if (tipo === 2) {       /* niño de tirantes y gorra que señala la foto */
        piernas(0.068, 0.6, 0.78, TONO.ropa2, TONO.oscuro, 1.9);
        torno([[0, 0.55], [0.13, 0.56], [0.136, 0.7], [0.14, 0.86], [0.11, 0.92], [0.05, 0.95], [0, 0.95]], 0.66, TONO.ropa);
        capsula(0.012, [-0.075, 0.58, -0.088], [-0.072, 0.9, -0.08], 'tirantes'); capsula(0.012, [0.075, 0.58, -0.088], [0.072, 0.9, -0.08], 'tirantes');   /* tirantes */
        if (D) { capsula(0.012, [-0.075, 0.58, 0.088], [-0.072, 0.9, 0.08], 'tirantes'); capsula(0.012, [0.075, 0.58, 0.088], [0.072, 0.9, 0.08], 'tirantes'); }
        parte(3, -0.145, 0.88, 0); brazo(-1, [-0.145, 0.88, 0], [-0.165, 0.7, 0.02], [-0.155, 0.54, 0.04], TONO.ropa, 0.042, 0.036);
        parte(2.25, 0.145, 0.88, 0);  brazo(1, [0.145, 0.88, 0], [0.18, 1.04, 0.12], [0.2, 1.2, 0.26], TONO.ropa, 0.042, 0.036);   /* señala */
        parte(4, 0.145, 0.88, 0);  brazo(1, [0.145, 0.88, 0], [0.165, 0.7, 0.02], [0.155, 0.54, 0.04], TONO.ropa, 0.042, 0.036);   /* suelto, para caminar */
        parte(1, 0, 0.9, 0.005);
        cabeza(1.065, 0.01, -0.28);                                                             /* mira hacia arriba, a la foto */
        torno([[0, 1.1], [0.098, 1.1], [0.094, 1.14], [0.07, 1.175], [0, 1.185]], 1, 'sombrero', 0.01, -0.28, 1.065);   /* gorra */
        caja(0.13, 0.012, 0.085, 0, 1.151, 0.078, 'sombrero', -0.28);                           /* visera */
        parte(0);
      } else if (tipo === 3) {       /* abuelo con sombrero de palma y bastón, un poco encorvado */
        piernas(0.09, 0.86, 1, TONO.ropa2);
        torno([[0, 0.8], [0.17, 0.81], [0.185, 1.0], [0.198, 1.2], [0.205, 1.32], [0.16, 1.41], [0.07, 1.46], [0, 1.47]], 0.64, TONO.ropa, 0, 0.14, 0.82);   /* espalda encorvada */
        torno([[0, 1.02], [0.226, 1.02], [0.24, 1.16], [0.228, 1.3], [0.165, 1.4], [0.06, 1.45], [0, 1.45]], 0.7, TONO.claro, 0, 0.14, 0.82);   /* jorongo */
        if (D) for (var fj = -5; fj <= 5; fj++) { var aj = fj / 5 * 1.5; capsula(0.006, [Math.sin(aj) * 0.226, 1.02, Math.cos(aj) * 0.226 * 0.7 + 0.02], [Math.sin(aj) * 0.23, 0.97, Math.cos(aj) * 0.23 * 0.7 + 0.025], TONO.claro); }   /* flecos del jorongo */
        parte(3, -0.2, 1.31, 0.06); brazo(-1, [-0.2, 1.31, 0.06], [-0.225, 1.06, 0.08], [-0.21, 0.84, 0.11], TONO.claro);
        parte(2.5, 0.2, 1.31, 0.06);  brazo(1, [0.2, 1.31, 0.06], [0.245, 1.08, 0.13], [0.255, 0.9, 0.21], TONO.claro);
        capsula(0.015, [0.262, 0.92, 0.24], [0.29, 0.02, 0.28], 'baston');                 /* bastón (en la mano que saluda: lo levanta) */
        capsula(0.02, [0.24, 0.94, 0.235], [0.3, 0.94, 0.245], 'baston');
        parte(1, 0, 1.39, 0.1);
        cabeza(1.555, 0.12, 0.06);
        disco(0.27, 0.014, 0, 1.655, 0.12, 'sombrero', 0.12, 0, 0.265);                          /* ala ancha de palma */
        torno([[0, 1.655], [0.1, 1.655], [0.09, 1.72], [0.06, 1.77], [0, 1.785]], 1, 'sombrero', 0.12, 0.12, 1.655);
        if (D) disco(0.101, 0.02, 0, 1.672, 0.12, 'oscuro', 0.12);                               /* toquilla */
        parte(0);
      } else if (tipo === 4) {       /* joven de vestido de los 50, peinado de ondas y bolsa */
        for (var s4 = -1; s4 <= 1; s4 += 2) {
          tramo(0.05, 0.036, [s4 * 0.07, 0.6, 0], [s4 * 0.074, 0.09, 0.005], TONO.piel);
          ovalo(0.042, s4 * 0.075, 0.035, 0.04, 1, 0.75, 1.9, 'zapato');
        }
        parte(0.5);
        torno([[0, 0.48], [0.31, 0.48], [0.3, 0.53], [0.27, 0.64], [0.2, 0.83], [0.135, 0.97], [0, 0.98]], 0.8, TONO.ropa2);   /* falda acampanada */
        if (D) for (var p4 = -4; p4 <= 4; p4++) { var a4 = p4 / 4 * 2.6; capsula(0.01, [Math.sin(a4) * 0.305, 0.5, Math.cos(a4) * 0.305 * 0.8], [Math.sin(a4) * 0.15, 0.94, Math.cos(a4) * 0.15 * 0.8], TONO.ropa2); }   /* pliegues */
        parte(0);
        torno([[0, 0.95], [0.122, 0.96], [0.13, 1.08], [0.155, 1.3], [0.15, 1.38], [0.1, 1.44], [0, 1.45]], 0.62, TONO.ropa);
        disco(0.128, 0.03, 0, 0.975, 0, 'cinto');                                          /* cinturón */
        parte(3, -0.165, 1.37, 0); brazo(-1, [-0.165, 1.37, 0], [-0.19, 1.12, 0.01], [-0.18, 0.91, 0.04], TONO.ropa, 0.044, 0.038);
        parte(2.5, 0.165, 1.37, 0);  brazo(1, [0.165, 1.37, 0], [0.2, 1.16, 0.05], [0.13, 1.07, 0.15], TONO.ropa, 0.044, 0.038);
        caja(0.17, 0.12, 0.065, 0.225, 1.04, 0.09, 'bolsa', 0, 0.3);                       /* bolsa en el brazo */
        capsula(0.008, [0.17, 1.12, 0.06], [0.26, 1.13, 0.11], 'bolsa');
        parte(1, 0, 1.41, 0);
        cabeza(1.58, 0, 0, false);
        ovalo(0.105, 0, 1.612, -0.034, 0.99, 0.98, 0.9, 'cabello', -0.2);
        ovalo(0.058, -0.082, 1.525, -0.03, 1, 0.85, 1, 'cabello'); ovalo(0.058, 0.082, 1.525, -0.03, 1, 0.85, 1, 'cabello'); ovalo(0.068, 0, 1.51, -0.065, 1.35, 0.8, 1, 'cabello');   /* ondas */
        parte(0);
      } else {                       /* campesino con sombrero ancho, camisa de manta y morral */
        piernas(0.094, 0.9, 1, TONO.ropa, TONO.oscuro, 1.9);
        torno([[0, 0.82], [0.172, 0.83], [0.186, 1.0], [0.198, 1.2], [0.21, 1.34], [0.19, 1.43], [0.12, 1.48], [0.05, 1.5], [0, 1.5]], 0.6, TONO.claro);
        if (D) { for (var b5 = 0; b5 < 3; b5++) ovalo(0.009, 0, 1.16 + b5 * 0.09, 0.122, 1, 1, 0.5, 'oscuro'); disco(0.13, 0.03, 0, 0.88, 0, 'oscuro'); }   /* botones y faja */
        caja(0.2, 0.18, 0.07, 0.21, 0.92, -0.06, 'morral', 0, 0.15);                        /* morral */
        capsula(0.011, [-0.17, 1.42, -0.105], [0.22, 1.0, -0.105], 'morral');               /* correa cruzada */
        parte(3, -0.2, 1.39, 0); brazo(-1, [-0.2, 1.39, 0], [-0.222, 1.12, 0.01], [-0.212, 0.88, 0.05], TONO.claro);
        parte(2, 0.2, 1.39, 0);  brazo(1, [0.2, 1.39, 0], [0.222, 1.12, 0.01], [0.212, 0.88, 0.05], TONO.claro);
        parte(1, 0, 1.47, 0);
        cabeza(1.64);
        disco(0.3, 0.014, 0, 1.726, 0, 'sombrero', -0.05, 0, 0.296);                          /* sombrero ancho */
        torno([[0, 1.72], [0.1, 1.72], [0.092, 1.8], [0.07, 1.87], [0.03, 1.9], [0, 1.9]], 1, 'sombrero');
        if (D) disco(0.1, 0.022, 0, 1.738, 0, 'oscuro');                                    /* toquilla */
        parte(0);
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      g.setAttribute('aCol', new THREE.Float32BufferAttribute(ton, 3));
      g.setAttribute('aParte', new THREE.Float32BufferAttribute(par, 1));
      g.setAttribute('aTono', new THREE.Float32BufferAttribute(cat, 1));        /* 0 piel/pelo/zapato · 1–4 ropa · 5 sombrero y accesorios */
      g.setAttribute('aPiv', new THREE.Float32BufferAttribute(piv, 3));
      /* por persona (instancia): x = giro de la cabeza · y = su fase · z = brazo (+ saluda, − señala) · w = armado del holograma */
      var anim = new THREE.InstancedBufferAttribute(new Float32Array(MAXV * 4), 4); anim.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('aAnim', anim);
      /* dic. 2026: x = fase del paso · y = cuánto camina (0 = parado): piernas y brazos se mueven al ir de una foto a otra */
      var paso = new THREE.InstancedBufferAttribute(new Float32Array(MAXV * 3), 3); paso.setUsage(THREE.DynamicDrawUsage);   /* + z = altura de la cadera */
      g.setAttribute('aPaso', paso);
      g.computeBoundingSphere();
      return g;
    }
    /* Un solo material para las 6 figuras (un solo programa en la tarjeta de video).
       Por persona: r del color de instancia = transparencia. */
    /* ROPA SEGÚN LA ÉPOCA DE LA SECCIÓN (dic. 2026): 3 épocas × 5 colores (ropa, ropa 2, claro, oscuro, sombrero y
       accesorios). La piel, el cabello y los zapatos no cambian. Se mezcla con el color propio de cada figura (no
       quedan todos iguales). Época 0 = los colores de siempre. */
    var EPOCAS = [
      ['#3a3330', '#4b4038', '#e8e0cc', '#2a211c', '#6b5a44'],      /* 1: años 10–30: sobrios, manta, café y negro */
      ['#2f4a6e', '#b8483e', '#f1e6c9', '#33302c', '#c9a24a'],      /* 2: años 40–60: azul marino, rojo, crema, palma */
      ['#c4732e', '#3f5f8a', '#d8b44a', '#5a4a2e', '#6e7b3a']       /* 3: años 70 en adelante: naranja, mezclilla, mostaza, olivo */
    ];
    var PAL = []; EPOCAS.forEach(function (e) { e.forEach(function (h) { PAL.push(new THREE.Color(h)); }); });
    var uniVis = { uOrilla: { value: new THREE.Color() }, uFuerza: { value: 0.5 }, uLuzPropia: { value: 0.15 }, uDig: { value: 0 },
      uT: { value: 0 }, uMov: { value: 1 }, uPal: { value: PAL } };
    /* MOVIMIENTO EN LA TARJETA DE VIDEO (dic. 2026), igual en el color y en el molde de profundidad:
       respiran (el pecho), cambian el peso de una pierna a otra, la cabeza mira a los lados o hacia ti, el brazo saluda
       (+) o señala la foto (−) y, en Digital, el holograma tiene un pequeño corte de señal de vez en cuando.
       uMov = 0 con «Animaciones: pocas/nada»: solo queda el giro de la cabeza, suave. */
    var VIS_VERT = [
      'attribute float aParte;', 'attribute vec3 aPiv;', 'attribute vec4 aAnim;', 'attribute vec3 aPaso;',
      'uniform float uT;', 'uniform float uMov;', 'uniform float uDig;',
      'varying float vArmado;', 'varying float vFase;', 'varying float vAlturaO;',
      'mat3 vRotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }',
      'mat3 vRotX(float a) { float c = cos(a), s = sin(a); return mat3(1.0, 0.0, 0.0, 0.0, c, s, 0.0, -s, c); }',
      'mat3 vRotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0.0, -s, c, 0.0, 0.0, 0.0, 1.0); }',
      'vec3 vAnimar(vec3 p, inout vec3 n) {',
      '  float ph = aAnim.y * 6.2831, resp = sin(uT * 1.55 + ph) * uMov;',
      /* CAMINAR (dic. 2026): la pierna gira desde la cadera y la rodilla se dobla cuando la pierna va atrás; los brazos
         sueltos se mecen al revés que las piernas. Las poses (manos atrás, señalar) se sueltan al caminar y vuelven al parar */
      '  float sw = sin(aPaso.x), pas = aPaso.y, cad0 = aPaso.z > 0.1 ? aPaso.z : 0.9, lado = sign(p.x + 0.0001), suelta = smoothstep(0.06, 0.2, pas), fr = fract(aParte + 0.001);',
      '  if (aParte < 0.9) { float pecho = smoothstep(0.95, 1.28, p.y) * (1.0 - smoothstep(1.42, 1.56, p.y)); p.xz *= 1.0 + 0.014 * resp * pecho;',
      '    if (pas > 0.001 && aParte < 0.25) {',
      '      float w = 1.0 - smoothstep(cad0 * 0.87, cad0 * 1.04, p.y), ang = pas * 0.4 * sw * lado;',
      '      float rod = cad0 * 0.53, kw = 1.0 - smoothstep(rod - 0.03, rod + 0.05, p.y), dobla = pas * 0.55 * max(0.0, -sw * lado);',
      '      vec3 kn = vec3(lado * 0.09, rod, 0.0); mat3 Rk = vRotX(-dobla * kw); p = Rk * (p - kn) + kn; n = Rk * n;',
      '      vec3 cad = vec3(lado * 0.09, cad0, 0.0); mat3 R = vRotX(ang * w); p = R * (p - cad) + cad; n = R * n; } }',
      '  else if (aParte < 1.9) {',
      '    float yaw = aAnim.x + 0.08 * sin(uT * 0.37 + ph) * uMov;',
      '    float soloCab = step(1.5, aAnim.z), saludoCab = soloCab > 0.5 ? aAnim.z - 2.0 : max(aAnim.z, 0.0);',
      '    float nod = 0.035 * sin(uT * 0.61 + ph * 1.3) * uMov + saludoCab * 0.12 * sin(uT * 5.5) * uMov;',
      '    mat3 R = vRotY(yaw) * vRotX(nod); p = R * (p - aPiv) + aPiv; n = R * n;',
      '  } else if (aParte < 3.9) {',
      '    float sa = sign(aPiv.x + 0.0001), mece = fr < 0.1 ? 1.0 : 0.0;',      /* x.0 se mece · x.25 se suelta al caminar · x.5 no se mece */
      '    mat3 R = vRotX(-pas * 0.36 * sw * sa * mece);',
      '    if (aParte < 2.9) { float k = abs(aAnim.z) * (1.0 - step(1.5, aAnim.z)), ola = aAnim.z > 0.0 ? 0.32 * k * sin(uT * 8.5) * uMov : 0.0;',
      '      R = vRotZ((0.22 * k + ola) * sa) * vRotX(-2.25 * k) * R; }',
      '    p = R * (p - aPiv) + aPiv; n = R * n;',
      '    if (fr > 0.2 && fr < 0.3) p = aPiv + (p - aPiv) * (1.0 - suelta);',
      '  } else {',                                                                   /* brazos sueltos: solo al caminar */
      '    mat3 R = vRotX(-pas * 0.36 * sw * sign(aPiv.x + 0.0001)); p = R * (p - aPiv) + aPiv; n = R * n;',
      '    p = aPiv + (p - aPiv) * suelta;',
      '  }',
      '  p.y += pas * 0.018 * abs(cos(aPaso.x));',
      '  p.x += 0.011 * sin(uT * 0.43 + ph) * uMov * p.y;',                         /* cambio de peso, desde los pies */
      '  p.y += 0.005 * resp * smoothstep(0.8, 1.5, p.y);',
      '  float corte = uDig * uMov * step(0.93, fract(sin(floor(uT * 1.7) + ph * 7.0) * 999.0)) * step(0.82, fract(sin(floor(p.y * 9.0) + floor(uT * 14.0)) * 43758.5));',
      '  p.x += corte * 0.035;',                                                     /* señal que se corta: una franja se corre */
      '  vArmado = aAnim.w; vFase = aAnim.y; vAlturaO = position.y;',
      '  return p; }'
    ].join('\n');
    var VIS_FRAG = [
      'uniform float uT;', 'uniform float uMov;', 'uniform float uDig;', 'varying float vArmado;', 'varying float vFase;', 'varying float vAlturaO;',
      'float vArmadoLim() { return vArmado * 2.15; }'
    ].join('\n');
    /* en Digital el holograma se arma de abajo hacia arriba: lo que está más alto que la línea no se dibuja */
    var VIS_RECORTE = ' if (uDig > 0.5 && vAlturaO > vArmadoLim()) discard;\n';
    function colorearVisitantes() {
      var dig = digital();
      uniVis.uOrilla.value.set(dig ? '#c8fff8' : '#ffd99a');
      uniVis.uFuerza.value = dig ? 1.0 : 0.3;
      uniVis.uLuzPropia.value = dig ? 0.45 : 0.12;
      uniVis.uDig.value = dig ? 1 : 0;
      /* los colores de la ropa vienen de cada figura: Antiguo los deja tal cual (un poco cálidos, como foto
         iluminada a mano); Digital les pone un velo aqua de holograma, sin perder el color */
      if (vis.material) vis.material.color.set(dig ? '#b8f2ea' : '#fff6ea');
    }
    function materialVisitantes() {
      var m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: true });
      m.onBeforeCompile = function (sh) {
        Object.keys(uniVis).forEach(function (k) { sh.uniforms[k] = uniVis[k]; });
        sh.vertexShader = 'attribute vec3 aCol;\nattribute float aTono;\nuniform vec3 uPal[15];\nvarying vec3 vCol;\nvarying float vAlfa;\nvarying float vAltura;\nvarying vec3 vNormalV;\n' + VIS_VERT + '\n' + sh.vertexShader
          .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n vec3 mmP = vAnimar(position, objectNormal);')
          .replace('#include <begin_vertex>', 'vec3 transformed = mmP;\n vCol = aCol;\n vAltura = position.y;\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.r;\n' +
            ' float mmEra = floor(instanceColor.g * 3.0 + 0.5);\n' +
            ' if (mmEra > 0.5 && aTono > 0.5) { int ix = int((mmEra - 1.0) * 5.0 + aTono - 0.5); vCol = mix(aCol, uPal[ix], 0.72); }\n' +
            '#else\n vAlfa = 1.0;\n#endif')
          .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\n vNormalV = normalize(transformedNormal);');
        sh.fragmentShader = 'uniform vec3 uOrilla;\nuniform float uFuerza;\nuniform float uLuzPropia;\n' + VIS_FRAG + '\nvarying vec3 vCol;\nvarying float vAlfa;\nvarying float vAltura;\nvarying vec3 vNormalV;\n' + sh.fragmentShader
          .replace('#include <color_fragment>', VIS_RECORTE + 'diffuseColor.rgb *= vCol;')
          .replace('#include <opaque_fragment>',
            ' float orilla = pow(1.0 - abs(dot(normalize(vNormalV), normalize(vViewPosition))), 2.0);\n' +
            ' float pies = smoothstep(0.0, 0.45, vAltura);\n' +                                   /* hacia los pies se apaga un poco */
            ' outgoingLight += diffuseColor.rgb * uLuzPropia + uOrilla * orilla * uFuerza * (1.0 + uDig * 0.8 * orilla);\n' +
            ' outgoingLight *= mix(0.72, 1.0, pies);\n' +
            /* Digital: líneas finas que SUBEN, una banda de luz que recorre el cuerpo, la orilla de la línea de armado
               encendida y un parpadeo raro (nunca rítmico) */
            ' float lineas = 0.74 + 0.26 * step(0.45, fract(vAltura * 26.0 - uT * 0.9 * uMov));\n' +
            ' float banda = pow(1.0 - abs(fract(vAltura * 0.42 - uT * 0.28 * uMov) * 2.0 - 1.0), 14.0);\n' +
            ' float borde = (1.0 - smoothstep(0.0, 0.07, vArmadoLim() - vAltura)) * step(vArmado, 0.999);\n' +
            ' float parpadeo = 1.0 - 0.4 * uMov * step(0.986, fract(sin(floor(uT * 11.0) + vFase * 77.0) * 43758.5));\n' +
            ' outgoingLight += uDig * uOrilla * (banda * 0.55 + borde * 1.6);\n' +
            ' float barrido = mix(1.0, lineas * parpadeo, uDig);\n' +
            ' float grano = mix(0.93 + 0.07 * fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453), 1.0, uDig);\n' +
            ' outgoingLight *= grano;\n' +
            ' diffuseColor.a = vAlfa * barrido * mix(1.0, (0.4 + 0.6 * orilla) * mix(0.55, 1.0, pies) + borde, uDig);\n' +
            '#include <opaque_fragment>');
      };
      m.customProgramCacheKey = function () { return 'mm-visitantes-3d-vivos'; };
      return m;
    }
    /* Pasada previa SOLO de profundidad (no pinta nada): así de cada figura se ve únicamente
       su superficie de afuera, sin brazos ni piernas "por dentro" cuando es translúcida. */
    function materialProfundidad() {
      var m = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: true, transparent: true });
      m.onBeforeCompile = function (sh) {
        ['uT', 'uMov', 'uDig'].forEach(function (k) { sh.uniforms[k] = uniVis[k]; });
        sh.vertexShader = VIS_VERT + '\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 mmN = vec3(0.0, 1.0, 0.0);\n vec3 transformed = vAnimar(position, mmN);');
        sh.fragmentShader = VIS_FRAG + '\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n' + VIS_RECORTE);
      };
      m.customProgramCacheKey = function () { return 'mm-visitantes-molde-vivo'; };
      return m;
    }
    function crearMallaVisitantes() {
      colorearVisitantes();
      vis.material = materialVisitantes();
      colorearVisitantes();
      vis.mallas = []; vis.profundas = [];
      var prof = materialProfundidad();
      /* 2 × NFIG mallas: las primeras NFIG son la versión CERCA (con detalle) y las siguientes la versión LEJOS.
         Una malla sin nadie no se dibuja: en pantalla nunca hay más llamadas de dibujo que personas a la vista. */
      for (var f = 0; f < NFIG * 2; f++) {
        var geo = armarFigura(f % NFIG, f < NFIG);
        var malla = new THREE.InstancedMesh(geo, vis.material, MAXV);
        malla.frustumCulled = false; malla.renderOrder = 3; sinRaycast(malla);
        malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (var i = 0; i < MAXV; i++) malla.setColorAt(i, C1.setRGB(0, 0, 0));
        malla.count = 0; malla.visible = false;                /* sin nadie de este tipo: no se dibuja */
        /* su "molde" de profundidad: misma figura y mismas posiciones (comparten la lista de matrices) */
        var molde = new THREE.InstancedMesh(geo, prof, MAXV);
        molde.instanceMatrix = malla.instanceMatrix;
        molde.frustumCulled = false; molde.renderOrder = 2; sinRaycast(molde);
        molde.count = 0; molde.visible = false;
        raiz.add(molde); raiz.add(malla);
        vis.mallas.push(malla); vis.profundas.push(molde);
      }
      vis.malla = vis.mallas[0];
      try { crearProyectores(); } catch (e) { console.warn('[Sala 3D] Proyectores de hologramas no disponibles:', e); }
      try { crearFaroles(); } catch (e) { console.warn('[Sala 3D] Faroles no disponibles:', e); }
      document.addEventListener('mm-trueno', function (ev) { if (!ev.detail || !ev.detail.lejos) { vis.sobreT = performance.now(); vis.anima = true; } });
      /* sombra suave de cada visitante en el piso (otra sola llamada de dibujo para todas) */
      var cs = document.createElement('canvas'); cs.width = cs.height = 64;
      var cc = cs.getContext('2d'), gs = cc.createRadialGradient(32, 32, 1, 32, 32, 31);
      gs.addColorStop(0, 'rgba(0,0,0,0.7)'); gs.addColorStop(0.5, 'rgba(0,0,0,0.35)'); gs.addColorStop(1, 'rgba(0,0,0,0)');
      cc.fillStyle = gs; cc.fillRect(0, 0, 64, 64);
      var geoS = new THREE.PlaneGeometry(1, 1); geoS.rotateX(-Math.PI / 2);
      var ms = new THREE.MeshBasicMaterial({ map: texturaCanvas(cs), transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
      ms.onBeforeCompile = function (sh) {
        sh.vertexShader = 'varying float vAlfa;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.r;\n#else\n vAlfa = 1.0;\n#endif');
        sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.a *= vAlfa;');
      };
      ms.customProgramCacheKey = function () { return 'mm-visitantes-sombra'; };
      var sombras = new THREE.InstancedMesh(geoS, ms, MAXV);
      sombras.frustumCulled = false; sombras.renderOrder = 1; sinRaycast(sombras);
      sombras.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (var j = 0; j < MAXV; j++) { M1.makeScale(0, 0, 0); sombras.setMatrixAt(j, M1); sombras.setColorAt(j, C1.setRGB(0, 0, 0)); }
      sombras.instanceMatrix.needsUpdate = true; sombras.instanceColor.needsUpdate = true;
      raiz.add(sombras);
      vis.sombras = sombras;
    }
    /* PROYECTOR DE CADA HOLOGRAMA (solo Digital): un disco de luz en el piso que gira despacio y un cono muy tenue
       hacia arriba. Todos los discos son una sola llamada de dibujo y todos los conos otra; en Antiguo no se dibujan. */
    var uniProy = { uT: uniVis.uT };
    function crearProyectores() {
      var cv = document.createElement('canvas'); cv.width = cv.height = 128;
      var c = cv.getContext('2d'), g = c.createRadialGradient(64, 64, 4, 64, 64, 62);
      g.addColorStop(0, 'rgba(255,255,255,0.55)'); g.addColorStop(0.45, 'rgba(255,255,255,0.12)'); g.addColorStop(0.8, 'rgba(255,255,255,0.5)');
      g.addColorStop(0.86, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 128, 128);
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 3;                                  /* marcas que giran */
      for (var i = 0; i < 12; i++) { var a = i / 12 * 6.2832; c.beginPath(); c.arc(64, 64, 54, a, a + 0.22); c.stroke(); }
      var texD = texturaCanvas(cv);
      var cv2 = document.createElement('canvas'); cv2.width = 4; cv2.height = 64;
      var c2 = cv2.getContext('2d'), g2 = c2.createLinearGradient(0, 64, 0, 0);
      g2.addColorStop(0, 'rgba(255,255,255,0.9)'); g2.addColorStop(0.35, 'rgba(255,255,255,0.25)'); g2.addColorStop(1, 'rgba(255,255,255,0)');
      c2.fillStyle = g2; c2.fillRect(0, 0, 4, 64);
      var texC = texturaCanvas(cv2);
      function matProy(tex, gira) {
        var m = new THREE.MeshBasicMaterial({ map: tex, color: 0x7ff3e6, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, fog: false });
        m.onBeforeCompile = function (sh) {
          sh.uniforms.uT = uniProy.uT;
          sh.vertexShader = 'varying float vAlfa;\nuniform float uT;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n' +
            (gira ? '#ifdef USE_MAP\n { float a = uT * 0.35; vec2 q = vMapUv - 0.5; vMapUv = vec2(q.x * cos(a) - q.y * sin(a), q.x * sin(a) + q.y * cos(a)) + 0.5; }\n#endif\n' : ''))
            .replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.r;\n#else\n vAlfa = 1.0;\n#endif');
          sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vAlfa;');
        };
        m.customProgramCacheKey = function () { return gira ? 'mm-proyector-disco' : 'mm-proyector-cono'; };
        return m;
      }
      var geoD = new THREE.CircleGeometry(0.5, 40); geoD.rotateX(-Math.PI / 2);
      var geoC = new THREE.CylinderGeometry(0.3, 0.42, 1.9, 28, 1, true); geoC.translate(0, 0.95, 0);
      vis.discos = new THREE.InstancedMesh(geoD, matProy(texD, true), MAXV);
      vis.conos = new THREE.InstancedMesh(geoC, matProy(texC, false), MAXV);
      [vis.discos, vis.conos].forEach(function (im, k) {
        im.frustumCulled = false; im.renderOrder = k ? 4 : 1; sinRaycast(im); im.count = 0; im.visible = false;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (var j = 0; j < MAXV; j++) im.setColorAt(j, C1.setRGB(0, 0, 0));
        raiz.add(im);
      });
    }
    /* FAROL DE NOCHE (dic. 2026): una lámpara de mano encendida y su resplandor. Todos los faroles = 2 llamadas de dibujo,
       y solo de noche. No es una luz de verdad (no cuesta): el brillo está pintado. */
    function crearFaroles() {
      var g = new THREE.BufferGeometry(), partes = [new THREE.CylinderGeometry(0.045, 0.05, 0.12, 8), new THREE.ConeGeometry(0.06, 0.05, 8), new THREE.TorusGeometry(0.03, 0.006, 4, 10)];
      partes[1].translate(0, 0.085, 0); partes[2].translate(0, 0.13, 0);
      var pos = [], nor = [];
      partes.forEach(function (p) { var q = p.toNonIndexed(); pos.push.apply(pos, q.attributes.position.array); nor.push.apply(nor, q.attributes.normal.array); });
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      var mf = new THREE.MeshBasicMaterial({ color: 0xffc46a, toneMapped: false, fog: false });
      var gh = new THREE.SphereGeometry(0.22, 12, 8);
      var mh = new THREE.MeshBasicMaterial({ color: 0xffa64a, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false });
      mh.onBeforeCompile = function (sh) {
        sh.vertexShader = 'varying float vAlfa;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n#ifdef USE_INSTANCING_COLOR\n vAlfa = instanceColor.r;\n#else\n vAlfa = 1.0;\n#endif');
        sh.fragmentShader = 'varying float vAlfa;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.a *= vAlfa;');
      };
      mh.customProgramCacheKey = function () { return 'mm-farol-halo'; };
      vis.faroles = new THREE.InstancedMesh(g, mf, MAXV); vis.halos = new THREE.InstancedMesh(gh, mh, MAXV);
      [vis.faroles, vis.halos].forEach(function (im, k) {
        im.frustumCulled = false; im.renderOrder = k ? 5 : 3; sinRaycast(im); im.count = 0; im.visible = false;
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        for (var j = 0; j < MAXV; j++) im.setColorAt(j, C1.setRGB(0, 0, 0));
        raiz.add(im);
      });
    }
    /* Lugares posibles: 1 o 2 por sección, frente a fotos y videos (Punto_cuadro / Punto_video);
       la semblanza se deja libre (ahí está el radio y es a donde llevan las huellas) */
    /* ÉPOCA DE UNA SECCIÓN: la que dice data.js (epoca: 1950 / "años 50") o, si no, la mediana de los años de sus obras.
       1 = hasta 1937 · 2 = 1938–1965 · 3 = desde 1966 · 0 = no se sabe (colores de siempre) */
    function anioDe(v) {
      var t = String(v == null ? '' : v), m = t.match(/1[89]\d\d|20\d\d/);
      if (m) return +m[0];
      m = t.match(/(?:años|anos|decada|década)\s*(\d0)\b/i) || t.match(/^\s*(\d0)\s*$/);
      return m ? 1900 + (+m[1]) : 0;
    }
    function epocaDe(s, obras) {
      var sala = Museo.sala || {}, e = sala.epocas && sala.epocas[s], y = anioDe(e);
      if (!y) {
        var ys = obras.map(function (o) { var it = o.el.__obra && o.el.__obra.item; return it ? anioDe(it.anio) : 0; }).filter(Boolean).sort();
        if (ys.length) y = ys[Math.floor(ys.length / 2)];
      }
      return !y ? 0 : y < 1938 ? 1 : y < 1966 ? 2 : 3;
    }
    /* quiénes van según la época: así no se ve una joven de los 50 en la sección de 1920 */
    var FIG_EPOCA = [[0, 1, 2, 3, 4, 5], [0, 1, 3, 5, 2], [4, 0, 1, 2, 5], [4, 2, 0, 5, 1]], ADULTOS = [0, 1, 3, 4, 5], MAMAS = [1, 4];
    /* LA HORA CAMBIA CUÁNTA GENTE HAY (dic. 2026): de noche, poca y con farol; en la tarde, más parejas platicando */
    function franja() {
      var h = 12; try { h = S3D.Vida && S3D.Vida.hora ? S3D.Vida.hora() : new Date().getHours(); } catch (e) {}
      return h >= 20.5 || h < 6 ? 'noche' : h >= 17 ? 'tarde' : 'dia';
    }
    function lugaresVisitantes() {
      var nObras = (Museo.obras || []).length, fr = franja();
      if (vis.lugares && vis.lugaresN === nObras && vis.lugaresFr === fr) return vis.lugares;
      var porSec = {}, lista = [];
      (Museo.obras || []).forEach(function (el, i) {
        if (!el || !el.__obra || !el.object3D) return;
        var s = el.__obra.seccion || 1;
        (porSec[s] = porSec[s] || []).push({ el: el, i: i, retrato: el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item) });
      });
      var nuevo = function (o, s, fig, lado, ep) {
        var l = { n: lista.length, el: o.el, fig: fig, lado: lado, epoca: ep, seccion: +s, ok: null, x: 0, z: 0, y: 0, yaw0: 0, a: 0, meta: 0, slot: -1 };
        lista.push(l); return l;
      };
      /* dic. 2026: QUE ESTÉN TODOS. Cada sección lleva primero un GRUPO, alternando entre secciones: dos personas
         platicando frente a la foto (dos señoras, señor y señora, el abuelo con el campesino, la joven con la señora) y
         la mamá con su hijo de la mano. Luego visitantes solos, rotando las seis figuras (señor de traje, señora de rebozo,
         niño, abuelo, joven, campesino) para que en el museo aparezcan todas. De noche, uno por sección. */
      var PLATICAS = [[1, 1], [0, 1], [3, 5], [4, 1], [5, 0], [1, 4], [0, 3]], kGrupo = 0, kSolo = 0;
      Object.keys(porSec).sort(function (a, b) { return +a - +b; }).forEach(function (s, si) {
        var todas = porSec[s], obras = todas.filter(function (o) { return !o.retrato; });
        if (!obras.length) obras = todas;
        var ep = CONFIG.ropaPorEpoca === false ? 0 : epocaDe(+s, todas), figs = FIG_EPOCA[ep];
        if (fr === 'noche' && azar(+s * 2.7) < 0.5) return;
        /* cuántos por sección (dic. 2026): hasta 6 personas en las secciones grandes: G = grupo de dos, S = solo */
        var plan = fr === 'noche' ? ['S'] : obras.length >= 9 ? ['G', 'S', 'G', 'S'] : obras.length >= 6 ? ['G', 'S', 'S', 'S'] : obras.length >= 4 ? ['G', 'S', 'S'] : obras.length >= 2 ? ['G', 'S'] : ['G'];
        var cuantos = Math.min(plan.length, obras.length);
        var conGrupo = CONFIG.visitantesEnGrupo !== false && fr !== 'noche' && lista.length < 140;
        var usadas = [];
        var tomarObra = function (q) {                    /* obras repartidas a lo largo de la sección, sin repetir */
          for (var t = 0; t < obras.length; t++) {
            var o = obras[(Math.floor((q + 0.5) * obras.length / cuantos) + t) % obras.length];
            if (usadas.indexOf(o) < 0) { usadas.push(o); return o; }
          }
          return null;
        };
        for (var q = 0; q < cuantos; q++) {
          var o = tomarObra(q); if (!o) break;
          var lado = azar(o.i + 0.5) - 0.5;
          if (plan[q] === 'G' && conGrupo) {
            var g = kGrupo++;
            if (g % 2 === 1 && ep !== 3) {
              /* LA MAMÁ CON SU HIJO de la mano frente a la foto */
              var mama = nuevo(o, s, MAMAS[Math.floor(g / 2) % MAMAS.length], lado - 0.12, ep);
              var hijo = nuevo(o, s, 2, lado + 0.2, ep);
              mama.rol = 'mama'; hijo.rol = 'hijo'; mama.pareja = hijo; hijo.pareja = mama;
            } else {
              /* DOS PERSONAS PLATICANDO mientras ven la foto */
              var par = PLATICAS[Math.floor(g / 2) % PLATICAS.length];
              var p1 = nuevo(o, s, par[0], lado - 0.33, ep), p2 = nuevo(o, s, par[1], lado + 0.33, ep);
              p1.rol = p2.rol = 'platica'; p1.pareja = p2; p2.pareja = p1; p1.habla0 = 0; p2.habla0 = 1;
            }
          } else {
            nuevo(o, s, [0, 1, 2, 3, 4, 5][kSolo % 6], lado, ep); kSolo++;     /* las seis figuras, por turno */
          }
        }
        void figs; void si;
      });
      /* las parejas guardan su lugar juntos: se reacomodan al medir (asentar) */
      vis.lugares = lista; vis.lugaresN = nObras; vis.lugaresFr = fr;
      vis.activos = []; vis.anima = true;
      return lista;
    }
    /* La primera vez que hace falta: dónde se para (frente a la obra, un poco de lado) y si cabe ahí */
    function asentar(L, ojos, suelo) {
      if (L.ok !== null) return L.ok;
      if (!L.pidiendo) { L.pidiendo = true; enOcio('lugar' + L.n, function () { medirLugar(L, ojos, suelo); }); }
      return false;
    }
    function medirLugar(L, ojos, suelo) {
      var o = L.el.object3D;
      o.getWorldPosition(V1); var ox = V1.x, oz = V1.z, oy = V1.y;
      o.getWorldDirection(V2); V2.y = 0; if (V2.lengthSq() < 1e-4) { L.ok = false; return false; }
      V2.normalize();
      /* parado frente a la foto, a la distancia a la que uno la miraría, apenas corrido a un lado */
      var frente = (L.fig === 2 ? 1.25 : 1.55) * K, lado = 0.85 * K * L.lado;
      L.x = ox + V2.x * frente - V2.z * lado; L.z = oz + V2.z * frente + V2.x * lado;
      L.yaw0 = Math.atan2(L.x - ox, L.z - oz);           /* de espaldas al cuarto y con la vista puesta en el centro de la foto */
      var y = piso(L.x, L.z, ojos);                      /* desde la altura de los ojos (debajo del techo y las lámparas) */
      if (y === undefined) { L.pidiendo = false; return false; }   /* los rayos rápidos aún no están: se mide después */
      if (y == null || Math.abs(y - suelo) > 0.3 * K) { L.ok = false; return false; }   /* mismo piso que tú (dic. 2026: más estricto: nunca sobre la tierra de una jardinera) */
      L.y = y + 0.01;
      var mu = muroEntre(ox + V2.x * 0.2 * K, oz + V2.z * 0.2 * K, L.x, L.z, y + 1.1 * K);   /* no detrás de un muro */
      if (mu === undefined) { L.pidiendo = false; return false; }
      L.ok = !mu;
      return L.ok;
    }
    function alfaPorDistancia(d) {
      var cerca0 = 1.0 * K, cerca1 = 1.9 * K, lejos1 = 19 * K, lejos0 = 22 * K;   /* dic. 2026: se ven más lejos (salas largas con gente) */   /* al acercarte mucho a la foto ya se fueron (dic. 2026: un poco más cerca, para verlos reaccionar) */
      if (d <= cerca0 || d >= lejos0) return 0;
      if (d < cerca1) return (d - cerca0) / (cerca1 - cerca0);
      if (d > lejos1) return 1 - (d - lejos1) / (lejos0 - lejos1);
      return 1;
    }
    function revisarVisitantes(pj) {
      if (!vis.malla) return;
      var apagado = !activo('visitantesEpoca') || sinAdornos() || Museo.enPortada;
      var L = lugaresVisitantes(), cand = [];
      if (!apagado) for (var i = 0; i < L.length; i++) {
        var l = L[i], el = l.el;
        if (!el.object3D.visible || el.__fuera) { l.meta = 0; continue; }
        if (sombraY == null || !asentar(l, pj.y, sombraY)) continue;
        if (l.pareja && l.pareja.ok === false && !l.pareja.reintento) { var P2 = l.pareja; P2.reintento = true; P2.lado = 2 * l.lado - P2.lado; P2.ok = null; P2.pidiendo = false; }   /* su lugar no cabía: del otro lado */
        if (l.pareja && (l.pareja.ok === false || (l.pareja.ok === null && sombraY != null && !asentar(l.pareja, pj.y, sombraY)))) { l.meta = 0; if (l.a > 0.01) cand.push(l); continue; }   /* el grupo sale junto o no sale */
        var d = Math.hypot(l.x - pj.x, l.z - pj.z);
        if (l.a < 0.05 && !l.anda && !l.salto && ocupadoEntorno(l.x, l.z, 1.3 * K)) { l.meta = 0; l.d = d; if (l.a > 0.01) cand.push(l); continue; }   /* ahí ya hay alguien viendo la foto */
        l.metaMax = (digital() ? 0.75 : 1) * (html.classList.contains('a11y-contraste-alto') ? 0.6 : 1);
        l.meta = alfaPorDistancia(d) * l.metaMax;    /* Antiguo: escultura sólida; Digital: holograma */
        l.d = d;
        if (l.meta > 0 || l.a > 0.01) cand.push(l);
      }
      else L.forEach(function (l) { l.meta = 0; });
      /* solo las más cercanas ocupan un lugar (una pareja cuenta junta: si uno entra, el otro también) */
      cand.sort(function (a, b) { return a.d - b.d; });
      var orden = [];
      cand.forEach(function (l) { if (orden.indexOf(l) < 0) { orden.push(l); if (l.pareja && cand.indexOf(l.pareja) >= 0 && orden.indexOf(l.pareja) < 0) orden.push(l.pareja); } });
      var LIM = limiteVis();
      /* que no se encimen: si su lugar queda pegado al de alguien que ya se ve (y no es su pareja), espera su turno */
      var vistos = [];
      orden = orden.filter(function (l) {
        if (l.anda || l.salto || l.a > 0.05) { vistos.push(l); return true; }
        var pegado = vistos.some(function (o) { return o !== l.pareja && Math.hypot(o.x - l.x, o.z - l.z) < 1.15 * K; });
        if (pegado) { l.meta = 0; return false; }
        vistos.push(l); return true;
      });
      if (orden.length > LIM && orden[LIM - 1].pareja === orden[LIM]) orden.splice(LIM - 1, 1);   /* no dejar a uno sin su pareja */
      cand = orden;
      var usados = {};
      cand.slice(0, LIM).forEach(function (l) { if (l.slot >= 0) usados[l.slot] = l; });
      cand.slice(0, LIM).forEach(function (l) {
        if (l.slot >= 0) return;
        for (var s = 0; s < MAXV; s++) if (!usados[s]) { l.slot = s; usados[s] = l; l.a = 0; break; }
      });
      L.forEach(function (l) { if (l.slot >= 0 && usados[l.slot] !== l) { l.slot = -1; l.a = 0; } });
      L.forEach(function (l) { if (l.slot < 0 && (l.anda || l.salto)) { [l, l.pareja].forEach(function (q) { if (q && (q.anda || q.salto)) { if (q.destino) llegar(q); q.salto = null; q.anda = null; q.ampPaso = 0; } }); } });   /* se dejó de ver a medio camino: ya llegó */
      vis.activos = L.filter(function (l) { return l.slot >= 0; });
      try { if (!apagado) acercarVisitantes(pj, orden.filter(function (l) { return l.meta > 0; }).length, LIM); } catch (e) {}
      vis.anima = true;
    }
    /* QUÉ HACE CADA PERSONA (dic. 2026), sin costo: solo se calculan unos números por persona a la vista.
         · Te mira: si estás a menos de ~6 m, voltea el cuerpo un poco y la cabeza el resto (como sobre el hombro).
         · Te saluda la primera vez que te acercas (el señor de traje y el niño solo inclinan la cabeza; el abuelo alza el bastón).
         · De vez en cuando señala la foto que está viendo.
         · Mientras «recuerda» en voz alta (globo), te mira y señala la foto.
       Respeta «Animaciones: pocas / nada» (sin saludo agitado ni respiración: solo voltean, suave). */
    var SALUDA = [0, 1, 0, 0.55, 1, 1], SENALA = [0, 0.75, 0, 0.5, 0.8, 0.8];
    function angulo(a) { return Math.atan2(Math.sin(a), Math.cos(a)); }
    function animarPersona(l, pj, ahora, dt, dig) {
      if (l.anda) { l.cab = (l.cab || 0) * 0.9; l.brazo = (l.brazo || 0) * 0.9; l.cuerpo = 0; return true; }
      var yawBase = l.yaw0 + Math.PI, dx = pj.x - l.x, dz = pj.z - l.z, d = Math.hypot(dx, dz);
      var ang = angulo(Math.atan2(dx, dz) - yawBase), habla = l.hablaHasta && ahora < l.hablaHasta;
      /* dic. 2026: TE MIRAN A RATOS, como la gente de verdad: al saludarte unos 3 s, luego de vez en cuando una
         mirada corta (1.5–3 s) y vuelven a la foto. Si estás detrás de ellos no voltean (se veía raro). Cada quien
         es distinto: el niño casi no despega la vista de la foto; la señora y la joven voltean más. */
      var CURIOSO = [0.5, 0.9, 0.3, 0.7, 0.9, 0.6], cur = CURIOSO[l.fig % NFIG];
      var deFrente = Math.abs(ang) < 1.7, cerca = d < 5.6 * K;
      if (!l.saludo && d < 4.6 * K && deFrente && l.a > 0.5) { l.saludo = ahora; l.miraHasta = ahora + 3200; l.miraSig = ahora + 9000 + Math.random() * 10000; }
      if (cerca && deFrente && l.saludo && ahora > (l.miraSig || 0) && ahora > (l.miraHasta || 0)) {
        if (Math.random() < cur) l.miraHasta = ahora + 1500 + Math.random() * 1600;
        l.miraSig = ahora + 10000 + Math.random() * 14000;
      }
      var interes = habla || (cerca && deFrente && ahora < (l.miraHasta || 0));
      var metaCuerpo = 0, metaCab = 0, gesto = null;
      /* EN GRUPO (dic. 2026): la pareja platica entre sí (se voltean un poco uno al otro, se turnan para hablar: quien
         habla mueve la mano, quien escucha asiente) y a ratos miran la foto; la mamá a veces voltea a ver a su niño */
      var P = l.pareja, conPareja = P && P.ok && P.a > 0.1 && P.slot >= 0;
      if (conPareja) {
        var angP = angulo(Math.atan2(P.x - l.x, P.z - l.z) - yawBase);
        if (l.rol === 'platica') {
          l.giroFijo = Math.max(-1.0, Math.min(1.0, angP * 0.55));
          var ciclo = (uniVis.uT.value + (l.seccion || 0) * 1.7) % 16, alaFoto = ciclo > 12.5;
          if (!alaFoto) { metaCab = Math.max(-1.0, Math.min(1.0, angP - l.giroFijo)); var turno = Math.floor(ciclo / 3.1) % 2; gesto = turno === l.habla0 ? 0.24 : 2.45; }
        } else if (l.rol === 'mama') {
          l.giroFijo = 0;
          if ((uniVis.uT.value + l.n) % 11 > 8.6) metaCab = Math.max(-0.9, Math.min(0.9, angP));
        }
      } else l.giroFijo = 0;
      if (interes) { metaCuerpo = Math.max(-0.3, Math.min(0.3, ang * 0.25)); metaCab = Math.max(-1.0, Math.min(1.0, ang - metaCuerpo)); gesto = null; }
      metaCuerpo += l.giroFijo || 0;
      var brazo = 0, fig = l.fig % NFIG;
      if (l.saludo && ahora - l.saludo < 2400) {
        var ts = (ahora - l.saludo) / 2400, curva = Math.sin(Math.min(1, ts * 1.25) * Math.PI);
        brazo = SALUDA[fig] ? SALUDA[fig] * curva : 2 + curva;           /* 2 + k: solo inclina la cabeza (señor de traje, niño) */
      }
      else if (habla) { var th = 1 - (l.hablaHasta - ahora) / 6000; if (th > 0.25 && th < 0.75) brazo = -SENALA[fig] * Math.sin((th - 0.25) * 2 * Math.PI); }
      else if (!interes && SENALA[fig]) {
        if (!l.senalaT) l.senalaT = ahora + 6000 + azar(l.n * 3.1) * 12000;
        if (ahora > l.senalaT) {
          var tp = (ahora - l.senalaT) / 2600;
          if (tp >= 1) l.senalaT = ahora + 14000 + Math.random() * 12000; else brazo = -SENALA[fig] * Math.sin(tp * Math.PI);
        }
      }
      if (gesto != null && !(l.saludo && ahora - l.saludo < 2400)) brazo = gesto;
      /* ¡un trueno! un brinquito y se encogen de hombros un momento */
      if (vis.sobreT && ahora - vis.sobreT < 900 && (l.d || 0) < 14 * K) brazo = -0.4 * Math.sin((ahora - vis.sobreT) / 900 * Math.PI);
      if (quieto()) brazo = 0;
      if (brazo >= 1.5) { l.brazo = brazo; brazo = -99; }                  /* el saludo de cabeza no se suaviza: va directo */
      var k1 = Math.min(1, dt / 650), k2 = Math.min(1, dt / 380), k3 = Math.min(1, dt / 220);
      l.cuerpo = (l.cuerpo || 0) + (metaCuerpo - (l.cuerpo || 0)) * k1;
      l.cab = (l.cab || 0) + (metaCab - (l.cab || 0)) * k2;
      if (brazo === -99) return true;
      if ((l.brazo || 0) >= 1.5) l.brazo = 0;                                 /* terminó el saludo de cabeza */
      l.brazo = (l.brazo || 0) + (brazo - (l.brazo || 0)) * k3;
      return Math.abs(metaCuerpo - l.cuerpo) > 0.004 || Math.abs(metaCab - l.cab) > 0.004 || Math.abs(brazo - l.brazo) > 0.004 || brazo !== 0;
    }
    /* ------------------------------------------------------------------
       DE FOTO EN FOTO (dic. 2026): cada visitante que va solo se queda un rato viendo su foto y luego pasa a la
       SIGUIENTE de su sección, en el orden del recorrido. Unas veces camina (por un camino que nunca atraviesa
       vitrinas ni muros: esperan si les estorbas) y otras, en Digital, el holograma se desarma y se vuelve a armar
       frente a la siguiente foto. Nunca se para donde ya hay alguien (otro visitante o la gente que pasea).
       Calidad alta y media; en baja se quedan en su foto (como antes).
       ------------------------------------------------------------------ */
    var CADERA = [0.9, 0.9, 0.6, 0.86, 0.6, 0.9];        /* altura de la cadera de cada figura (el niño es más bajito; la joven: piernas bajo la falda) */
    function ocupadoEntorno(x, z, r) { try { var M = S3D.Movimiento; return !!(M && M.ocupado(x, z, r)); } catch (e) { return false; } }
    function puedeRecorrer() {
      if (CONFIG.hologramasRecorren === false || quieto()) return false;
      var G = S3D.Gama; return !G || G.alMenos('media');
    }
    function lugarTomado(x, z, yo) {
      return (vis.lugares || []).some(function (o) {
        if (o === yo || o === yo.pareja || !o.ok) return false;
        if (Math.hypot(o.x - x, o.z - z) < 1.5 * K) return true;
        return !!(o.destino && Math.hypot(o.destino.x - x, o.destino.z - z) < 1.5 * K);
      }) || ocupadoEntorno(x, z, 1.4 * K);
    }
    function siguienteFoto(l) {
      var mias = (Museo.obras || []).map(function (el, i) { return { el: el, i: i }; }).filter(function (o) {
        return o.el && o.el.__obra && o.el.object3D && o.el.object3D.visible && !o.el.__fuera && (o.el.__obra.seccion || 1) === l.seccion;
      });
      if (mias.length < 2) return null;
      var k = mias.findIndex(function (o) { return o.el === l.el; }), lista = [];
      for (var q = 1; q < mias.length; q++) lista.push(mias[(k + q + mias.length) % mias.length]);
      return lista;
    }
    function planearSalto(l, pj) {
      var lista = siguienteFoto(l); if (!lista) { l.hasta = performance.now() + 30000; return; }
      l.planeando = true;
      var ojos = pj.y, suelo = sombraY, intento = 0;
      var probar = function () {
        l.planeando = false;
        var t0 = performance.now();
        while (intento < Math.min(4, lista.length) && performance.now() - t0 < 8) {
          var o = lista[intento++], T = { n: l.n, el: o.el, fig: l.fig, lado: l.lado, ok: null };
          if (vis.lugares.some(function (x) { return x !== l && x !== l.pareja && x.el === o.el; })) continue;
          if (medirLugar(T, ojos, suelo) !== true) continue;
          if (lugarTomado(T.x, T.z, l)) continue;
          /* EN GRUPO: su compañero(a) también necesita su lugar junto a la misma foto */
          var P = l.pareja, T2 = null;
          if (P) {
            T2 = { n: P.n, el: o.el, fig: P.fig, lado: P.lado, ok: null };
            if (medirLugar(T2, ojos, suelo) !== true || lugarTomado(T2.x, T2.z, l)) { T2.lado = 2 * l.lado - P.lado; T2.ok = null; if (medirLugar(T2, ojos, suelo) !== true || lugarTomado(T2.x, T2.z, l)) continue; }
          }
          var dist = Math.hypot(T.x - l.x, T.z - l.z), ruta = null, ruta2 = null;
          var camina = !digital() || azar(l.n * 3.7 + performance.now() * 0.001) < 0.55;
          if (camina && dist < 26 * K && S3D.RutaSegura) {
            ruta = S3D.RutaSegura(l.x, l.z, T.x, T.z);
            if (ruta && !ruta.pendiente && P) ruta2 = S3D.RutaSegura(P.x, P.z, T2.x, T2.z);
            if ((ruta && ruta.pendiente) || (ruta2 && ruta2.pendiente)) { l.hasta = performance.now() + 2500; return; }   /* el mapa de esa zona aún se prepara: al rato */
          }
          var juntos = [[l, T, ruta]]; if (P) juntos.push([P, T2, ruta2]);
          var todosCaminan = juntos.every(function (j) { return j[2] && j[2].largo < 34 * K; });
          juntos.forEach(function (j, ix) {
            var q = j[0]; q.destino = j[1];
            if (todosCaminan) { q.anda = { ruta: j[2], s: ix ? -0.5 * K : 0, espera: 0 }; q.yawAnda = q.yaw0 + Math.PI; }   /* el segundo arranca un pasito después */
            else { q.anda = null; q.salto = { fase: 'sale', t: performance.now() }; }
          });
          return;
        }
        l.hasta = performance.now() + 25000;                     /* nada libre: lo intenta más tarde */
      };
      enOcio('salto' + l.n, probar);
    }
    function llegar(l) {
      var T = l.destino; if (!T) return;
      l.el = T.el; l.x = T.x; l.z = T.z; l.y = T.y; l.yaw0 = T.yaw0; l.ok = true;
      l.destino = null; l.anda = null; l.cuerpo = 0; l.ampPaso = 0; l.senalaT = 0;
      l.hasta = performance.now() + 14000 + azar(l.n + performance.now() * 0.01) * 14000;
    }
    function estorbaVisitante(l, x, z, pj) {
      if (Math.hypot(pj.x - x, pj.z - z) < 0.95 * K) return true;
      if ((vis.activos || []).some(function (o) { return o !== l && o !== l.pareja && o.a > 0.2 && Math.hypot(o.x - x, o.z - z) < 0.75 * K; })) return true;
      if (l.pareja && l.anda && l.pareja.anda && l.anda.s < 0 === false && l.pareja.anda.s > l.anda.s && Math.hypot(l.pareja.x - x, l.pareja.z - z) < 0.6 * K) return true;   /* va detrás de su compañero: no lo pisa */
      return ocupadoEntorno(x, z, 0.7 * K) && !l.anda.ignorar;   /* (a su propio compañero lo deja pasar: ver arriba) */
    }
    function recorrer(l, pj, ahora, dt) {
      if (!puedeRecorrer()) { if (l.anda || l.salto) { if (l.destino) llegar(l); l.salto = null; } return false; }
      var guia = !l.pareja || l.rol === 'mama' || (l.rol === 'platica' && l.habla0 === 0);   /* en grupo, uno decide cuándo pasar a la siguiente */
      if (l.salto) {                                               /* Digital: se desarma… y se vuelve a armar en la siguiente foto */
        var compa = l.pareja && l.pareja.salto && l.pareja.salto.fase === 'sale' && l.pareja.a >= 0.02;   /* el grupo se rearma junto */
        if (l.salto.fase === 'sale' && l.a < 0.02 && !compa) { llegar(l); l.salto = { fase: 'entra', t: ahora }; }
        else if (l.salto.fase === 'entra' && ahora - l.salto.t > 1600) l.salto = null;
        return true;
      }
      if (l.anda) {
        var A = l.anda, r = A.ruta, sP = dt / 1000;
        if (A.s < 0) { A.s += 0.8 * K * sP; return true; }                     /* espera un instante y arranca detrás */
        var qa = S3D.PuntoRuta(r, Math.min(r.largo, A.s + 0.75 * K));
        var bloq = estorbaVisitante(l, qa.x, qa.z, pj);
        A.espera = bloq ? A.espera + sP : 0;
        A.k = (A.k || 0) + ((bloq ? 0 : 1) - (A.k || 0)) * Math.min(1, sP * 4);
        var fg = l.fig % NFIG, zancada = (fg === 2 ? 1.0 : 1.45) * K;          /* dos pasos (un ciclo) ≈ 1.45 m: los pies no patinan */
        var v = (fg === 2 ? 0.7 : 0.8) * K * A.k * sP; A.s += v;
        l.fasePaso = (l.fasePaso || 0) + v / zancada * Math.PI * 2; l.ampPaso = A.k;
        var q = S3D.PuntoRuta(r, Math.min(r.largo, A.s));
        l.x = q.x; l.z = q.z;
        var dy = angulo(q.yaw - l.yawAnda); l.yawAnda += dy * Math.min(1, sP * 4);
        if (A.s >= r.largo - 0.05 * K) {                           /* llegó: voltea hacia la foto */
          llegar(l);
        } else if (A.espera > 5) {                                 /* alguien no se quita: en Digital se "salta"; en Antiguo vuelve a buscar */
          A.espera = 0;
          if (digital()) { [l, l.pareja].forEach(function (q) { if (q && q.anda) { q.anda = null; q.ampPaso = 0; q.salto = { fase: 'sale', t: ahora }; } }); }
          else A.ignorar = true;
        }
        return true;
      }
      if (guia && l.a > 0.6 && !l.planeando && !(l.pareja && (l.pareja.anda || l.pareja.salto || l.pareja.a < 0.6))) {
        if (!l.hasta) l.hasta = ahora + 12000 + azar(l.n * 1.9) * 16000;
        else if (ahora > l.hasta && !(l.hablaHasta && ahora < l.hablaHasta)) planearSalto(l, pj);
      }
      return false;
    }
    /* ------------------------------------------------------------------
       QUE SIEMPRE HAYA GENTE CERCA (dic. 2026): si en las secciones donde andas hay menos visitantes de los que tu
       calidad permite (alta 16 · media 9 · baja 4), algunos de los que están en secciones lejanas (donde nadie los ve)
       se pasan a fotos libres cerca de ti. Aparecen donde no estás mirando o a buena distancia (en Digital se arman),
       y desde ahí siguen su recorrido de foto en foto en esa sección.
       ------------------------------------------------------------------ */
    var acercarT = 0;
    function acercarVisitantes(pj, visibles, lim) {
      if (CONFIG.visitantesSeAcercan === false || visibles >= lim || quieto()) return;
      var ahora = performance.now(); if (ahora < acercarT) return;
      acercarT = ahora + 2500;
      var L = vis.lugares || [];
      var lejanos = L.filter(function (l) { return l.ok && l.slot < 0 && l.a < 0.01 && !l.anda && !l.salto && !l.destino && Math.hypot(l.x - pj.x, l.z - pj.z) > 26 * K && (!l.pareja || (l.pareja.slot < 0 && l.pareja.a < 0.01 && !l.pareja.anda && l.rol !== 'hijo' && !(l.rol === 'platica' && l.habla0 === 1))); });
      if (!lejanos.length) return;
      var ocupadas = new Set(L.map(function (l) { return l.el; }));
      var obras = (Museo.obras || []).filter(function (el) {
        if (!el || !el.__obra || !el.object3D || !el.object3D.visible || el.__fuera || ocupadas.has(el)) return false;
        if (el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item)) return false;
        el.object3D.getWorldPosition(V1);
        var dx = V1.x - pj.x, dz = V1.z - pj.z, d = Math.hypot(dx, dz);
        if (d < 4 * K || d > 17 * K) return false;
        var mirando = (dx * efx.dir.x + dz * efx.dir.z) / d > 0.45;
        return !(mirando && d < 9 * K);                    /* no aparece en tus narices: atrás de ti, a un lado o lejos */
      });
      if (!obras.length) return;
      var l = lejanos[Math.floor(Math.random() * lejanos.length)], el = obras[Math.floor(Math.random() * obras.length)];
      enOcio('acercar', function () {
        if (l.slot >= 0 || l.a > 0.01) return;
        var T = { n: l.n, el: el, fig: l.fig, lado: l.lado, ok: null };
        if (medirLugar(T, pj.y, sombraY) !== true || lugarTomado(T.x, T.z, l)) return;
        var P = l.pareja, T2 = null;
        if (P) {
          T2 = { n: P.n, el: el, fig: P.fig, lado: P.lado, ok: null };
          if (medirLugar(T2, pj.y, sombraY) !== true || lugarTomado(T2.x, T2.z, l)) return;
        }
        [[l, T], [P, T2]].forEach(function (j) {
          var q = j[0], t = j[1]; if (!q) return;
          q.el = t.el; q.x = t.x; q.z = t.z; q.y = t.y; q.yaw0 = t.yaw0; q.ok = true; q.seccion = (t.el.__obra.seccion || q.seccion);
          q.saludo = 0; q.hasta = performance.now() + 15000 + Math.random() * 15000; q.a = 0;
        });
        vis.anima = true;
      });
    }
    function cuadroVisitantes(pj, dt, movido) {
      if (!vis.mallas.length || !vis.anima) return false;        /* nadie a la vista: no se recalcula nada aunque camines */
      var sigue = false, esc = 1.62 * K * 1.05 / 1.7, cuenta = [], tenue = [], ns = 0, np = 0, nf = 0, dig = digital(), ahora = performance.now();
      var noche = false; try { noche = CONFIG.farolDeNoche !== false && S3D.Vida && S3D.Vida.fase && S3D.Vida.fase() === 'noche'; } catch (e) {}
      if (vis.sobreT && ahora - vis.sobreT < 1000) sigue = true;
      for (var c0 = 0; c0 < vis.mallas.length; c0++) cuenta.push(0);
      var mov = quieto() ? 0 : 1;
      uniVis.uMov.value = mov;
      if (mov) uniVis.uT.value += dt / 1000;
      vis.activos.forEach(function (l) {
        if (recorrer(l, pj, ahora, dt)) sigue = true;
        var paso = quieto() ? 1 : Math.min(1, dt / (l.salto ? 450 : 600)), metaEf = l.meta * (l.salto && l.salto.fase === 'sale' ? 0 : 1);
        var a = l.a + (metaEf - l.a) * paso;
        if (Math.abs(a - metaEf) < 0.004) a = metaEf; else sigue = true;
        l.a = a;
        if (a <= 0.003) return;
        if (animarPersona(l, pj, ahora, dt, dig)) sigue = true;
        /* cerca (menos de ~7 m): la versión con detalle; lejos, la sencilla */
        var lejos = (l.d || 0) > 7 * K ? NFIG : 0, f = (l.fig % NFIG) + lejos;
        var m = vis.mallas[f], i = cuenta[f]++;
        /* Digital: el holograma se ARMA de abajo hacia arriba (y se desarma al irse) con su brillo fijo;
           Antiguo: la escultura aparece con transparencia, como antes */
        var armado = dig ? Math.max(0, Math.min(1, a / Math.max(0.05, l.metaMax || 0.75))) : 1;
        var alfa = dig ? (a > 0.003 ? (l.metaMax || 0.75) : 0) : a;
        if (alfa < 0.995) tenue[f] = true;
        E1.set(0, l.anda ? l.yawAnda : l.yaw0 + Math.PI + (l.cuerpo || 0), 0); Q1.setFromEuler(E1); V1.set(l.x, l.y, l.z); S1.set(esc, esc, esc);
        if (mov && vis.sobreT && ahora - vis.sobreT < 450) V1.y += 0.045 * K * Math.sin((ahora - vis.sobreT) / 450 * Math.PI);   /* brinquito */
        M1.compose(V1, Q1, S1); m.setMatrixAt(i, M1); m.setColorAt(i, C1.setRGB(alfa, (l.epoca || 0) / 3, 0));
        /* de noche, la mitad de los adultos lleva farol (en la mano que no saluda) */
        if (vis.faroles && noche && l.n % 2 === 0 && (l.fig % NFIG) !== 2 && l.rol !== 'hijo') {
          V2.set(-0.26, 0.93, 0.12).applyMatrix4(M1);
          M1.compose(V2, Q1, S1); vis.faroles.setMatrixAt(nf, M1); vis.faroles.setColorAt(nf, C1.setRGB(alfa, 0, 0));
          S1.multiplyScalar(1); vis.halos.setMatrixAt(nf, M1); vis.halos.setColorAt(nf, C1.setRGB(alfa * (0.8 + 0.2 * Math.sin(uniVis.uT.value * 9 + l.n)), 0, 0)); nf++;
        }
        var an = m.geometry.attributes.aAnim; an.setXYZW(i, l.cab || 0, azar(l.n + 0.37), l.brazo || 0, armado); an.needsUpdate = true;
        var apz = m.geometry.attributes.aPaso; if (apz) { var fg = l.fig % NFIG; apz.setXYZ(i, l.fasePaso || 0, quieto() ? 0 : (l.ampPaso || 0) * (fg === 4 ? 0.6 : 1), CADERA[fg]); apz.needsUpdate = true; }
        if (vis.sombras) {
          E1.set(0, l.yaw0, 0); Q1.setFromEuler(E1); V1.set(l.x, l.y + 0.004, l.z); S1.set(1.0 * K, 1, 0.62 * K);
          M1.compose(V1, Q1, S1); vis.sombras.setMatrixAt(ns, M1);
          vis.sombras.setColorAt(ns, C1.setRGB(a * (dig ? 0.3 : 0.65), 0, 0)); ns++;
        }
        if (dig && vis.discos) {
          var ap = Math.min(1, a / 0.3) * 0.9;
          V1.set(l.x, l.y + 0.012, l.z); Q1.identity(); S1.set(K, K, K); M1.compose(V1, Q1, S1);
          vis.discos.setMatrixAt(np, M1); vis.discos.setColorAt(np, C1.setRGB(ap, 0, 0));
          S1.set(K * 1.02, K * 1.05, K * 1.02); M1.compose(V1, Q1, S1);
          vis.conos.setMatrixAt(np, M1); vis.conos.setColorAt(np, C1.setRGB(ap * 0.16 * (0.55 + 0.45 * armado), 0, 0));
          var hs = efx.holo[np] || (efx.holo[np] = {}); hs.x = l.x; hs.y = l.y; hs.z = l.z; hs.ap = ap; hs.arm = armado; np++;
        }
        if (dig || l.a > 0.003) sigue = sigue || (mov && (l.d || 0) < 16 * K);       /* respiran y el holograma corre: se sigue animando */
      });
      vis.mallas.forEach(function (m, f) {
        m.count = cuenta[f]; m.visible = cuenta[f] > 0;
        var molde = vis.profundas[f]; if (molde) { molde.count = cuenta[f]; molde.visible = m.visible && (dig || !!tenue[f]); }   /* el molde solo hace falta si se ve a través (holograma o mientras aparece) */
        if (m.visible) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; }
      });
      if (vis.sombras) {
        vis.sombras.count = ns; vis.sombras.visible = ns > 0;
        if (ns) { vis.sombras.instanceMatrix.needsUpdate = true; vis.sombras.instanceColor.needsUpdate = true; }
      }
      if (vis.faroles) {
        [vis.faroles, vis.halos].forEach(function (im) { im.count = nf; im.visible = nf > 0; if (nf) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; } });
        if (nf) sigue = sigue || mov === 1;
      }
      if (vis.discos) {
        var hay = dig && np > 0 && CONFIG.proyectoresHolograma !== false;
        [vis.discos, vis.conos].forEach(function (im) {
          im.count = np; im.visible = hay;
          if (hay) { im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; }
        });
      }
      if (efx.nivel || (efx.chispas && efx.chispas.visible)) { if (cuadroChispas(dig && CONFIG.proyectoresHolograma !== false ? np : 0, dt)) sigue = sigue || mov === 1; }
      vis.anima = sigue;
      return sigue;
    }

    /* ------------------------------------------------------------------
       2. CADA SECCIÓN CON SU VOZ (radio de época) Y SU LUZ
       ------------------------------------------------------------------ */
    var secs = null, secActual = null, tinte = { luz: null, base: null, meta: null, k: 1 };
    var TINTES_A = ['#fff0d2', '#ffe2c8', '#f3eedc', '#ffe6b4', '#f8e2d4', '#fbe9c4'];
    var TINTES_D = ['#d4f4ff', '#dae2ff', '#d2fff2', '#e4dcff', '#d4eaff', '#dcfff9'];
    function secciones() {
      if (secs && secs.n === (Museo.obras || []).length) return secs.lista;
      var m = {}, lista = [];
      (Museo.obras || []).forEach(function (el) {
        if (!el || !el.__obra || !el.object3D) return;
        var n = el.__obra.seccion || 1, s = m[n];
        if (!s) { s = m[n] = { num: n, obras: [], voz: null }; lista.push(s); }
        el.object3D.getWorldPosition(V1);
        s.obras.push({ x: V1.x, z: V1.z, el: el });
        if (!s.voz && (el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item))) s.voz = { x: V1.x, z: V1.z, el: el };
      });
      lista.forEach(function (s) { if (!s.voz) s.voz = s.obras[0]; });
      lista.sort(function (a, b) { return a.num - b.num; });
      secs = { n: (Museo.obras || []).length, lista: lista };
      return lista;
    }
    /* en qué sección estás: la de la obra más cercana (con margen para no parpadear en la orilla) */
    function seccionDe(pj) {
      var L = secciones(), mejor = null, md = Infinity;
      L.forEach(function (s) { s.obras.forEach(function (o) { var d = Math.hypot(o.x - pj.x, o.z - pj.z); if (d < md) { md = d; mejor = s; } }); });
      if (md > 7.5 * K) return null;
      if (secActual && mejor !== secActual && md > 3.2 * K) return secActual;
      return mejor;
    }
    function revisarLuz(sec) {
      if (!tinte.luz) {
        escena.object3D.traverse(function (o) { if (!tinte.luz && (o.isAmbientLight || o.isHemisphereLight)) tinte.luz = o; });
        if (!tinte.luz) return;
        /* su color ORIGINAL (sin el tono de la hora, que la Vida de la sala guarda en mmColor) */
        tinte.base = (tinte.luz.userData.mmColor || tinte.luz.color).clone(); tinte.meta = tinte.base.clone(); tinte.desde = tinte.luz.color.clone();
        tinte.luz.userData.mmTinteSeccion = true;          /* desde ahora el color de esta luz lo pone solo esta parte */
      }
      var meta = tinte.base.clone();
      if (sec && activo('luzPorSeccion') && !html.classList.contains('a11y-contraste-alto')) {
        var T = digital() ? TINTES_D : TINTES_A;
        meta.multiply(C1.set(T[(sec.num - 1) % T.length]));
      }
      /* encima, el tono de la hora (dorado al amanecer, naranja al atardecer…): así nunca se borran uno al otro */
      try { var H = S3D.Vida && S3D.Vida.tinteHora && S3D.Vida.tinteHora(); if (H && H.color && H.mezcla > 0) meta.lerp(H.color, H.mezcla); } catch (e) {}
      if (!meta.equals(tinte.meta)) { tinte.meta = meta; tinte.desde = tinte.luz.color.clone(); tinte.k = 0; }
    }
    function cuadroLuz(dt) {
      if (!tinte.luz || tinte.k >= 1) return false;
      tinte.k = quieto() ? 1 : Math.min(1, tinte.k + dt / 1400);
      var e = tinte.k * tinte.k * (3 - 2 * tinte.k);
      tinte.luz.color.copy(tinte.desde).lerp(tinte.meta, e);
      return tinte.k < 1;
    }

    /* Radio de época: un solo aparato de sonido, que se "muda" a la sección más cercana */
    var radio = { nodo: null, sec: null, pieza: null, t0: 0, ev: 0, proxima: 0, fuente: null, lista: null, grabando: false, token: 0, enVivo: false, finPieza: 0, crujido: null, vol: 0, tMuro: 0, muro: false, muroSec: null, muroK: 1, muroVotos: 0 };
    /* COMPOSITOR (dic. 2026): antes cada sección repetía SIEMPRE la misma frase de 12–16 notas. Ahora compone
       piezas completas al estilo de la música de Minecraft (lentas, notas sueltas, acordes que respiran):
         · cada sección tiene su repertorio: la pieza 1, 2, 3… de una sección son distintas entre sí y de las de
           otras secciones (se arman con una semilla: sección + número de pieza + modo + hora), y nunca se acaban;
         · forma A A' B A: un motivo que vuelve con variaciones, un puente distinto y un final en la tónica;
         · escalas y tempo según la hora del valle (data-mm-hora): más luminosa de día, más tranquila de noche;
         · instrumentos según el modo: Antiguo = piano viejo, cajita de música o guitarra (con crujido de disco);
           Digital = colchón suave, campanitas o sintetizador;
         · entre pieza y pieza, un SILENCIO de 35 a 90 s (CONFIG.musicaSilencio = [mín, máx]) con solo el ambiente:
           la música aparece, se va y vuelve distinta, y así no cansa.
       Todo se sintetiza en el navegador: no hay archivos de audio ni datos que descargar. */
    function semilla(n) { var a = n >>> 0; return function () { a = (a + 0x6D2B79F5) | 0; var t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
    var MODOS_M = { mayor: [0, 2, 4, 5, 7, 9, 11], lidio: [0, 2, 4, 6, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], dorico: [0, 2, 3, 5, 7, 9, 10], eolio: [0, 2, 3, 5, 7, 8, 10] };
    var PROGS_M = [[0, 5, 3, 4], [0, 3, 0, 4], [5, 3, 0, 4], [0, 4, 5, 3], [0, 2, 3, 0], [3, 0, 4, 0], [0, 5, 1, 4], [5, 4, 3, 4], [0, 3, 5, 4]];
    var RITMOS_4 = [[4], [2, 2], [3, 1], [1, 1, 2], [2, 1, 1], [1.5, 0.5, 2], [1, 2, 1], [2, 1.5, 0.5]];
    var RITMOS_3 = [[3], [2, 1], [1, 1, 1], [1, 2], [1.5, 0.5, 1]];
    var cuentaPiezas = {};
    function horaValle() { return document.documentElement.getAttribute('data-mm-hora') || 'dia'; }
    /* MÚSICA SEGÚN LA HORA Y EL CLIMA (dic. 2026). Las piezas de siempre ("Tarde de sol") quedan para el día después
       de las 12. Las demás horas y climas tienen su propio estilo: otros instrumentos, otro tempo, otras escalas y
       otra textura. La hora es la misma que pinta la luz de la sala (data-mm-hora y la hora de prueba de Mar);
       el clima, el mismo que hace llover en la sala (el real del valle, la temporada o el de prueba).
       Para probar: ?musica=manana | tarde | atardecer | noche | madrugada | amanecer | lluvia | tormenta | niebla */
    /* dic. 2026: todos con los MISMOS instrumentos de las piezas de siempre (piano viejo, cajita y guitarra en Antiguo;
       colchón, campanitas y sintetizador en Digital) y la misma manera de componer; cambia el carácter: tempo,
       escalas, cuánto respira la melodía, el registro y un detalle propio (gotas de cajita, campanas, destellos). */
    var FIESTA_M = {};
    var ESTILOS = {
      manana:    { nombre: 'Mañana en el valle',     modos: ['mayor', 'lidio', 'mixo'], bpm: [76, 88], antiguo: ['cajita', 'guitarra', 'piano'], digital: ['campana', 'sinte', 'campana'], compases: [8, 12, 16], vals: 0.4, respiro: 0.12, quebrado: 0.7 },
      tarde:     { nombre: 'Tarde de sol' },             /* las de siempre (componer original) */
      amanecer:  { nombre: 'Amanecer',               modos: ['mayor', 'lidio'], bpm: [60, 70], antiguo: ['piano', 'cajita', 'piano'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.3, respiro: 0.18, quebrado: 0.6, destellos: 0.25 },
      atardecer: { nombre: 'Atardecer de campanas',  modos: ['dorico', 'mixo', 'mayor'], bpm: [58, 68], antiguo: ['guitarra', 'piano', 'piano'], digital: ['colchon', 'campana'], compases: [12, 16], vals: 0.35, respiro: 0.16, quebrado: 0.6, campanas: true },
      noche:     { nombre: 'Noche de luciérnagas',   modos: ['eolio', 'dorico', 'mayor'], bpm: [50, 60], antiguo: ['piano', 'piano', 'cajita'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.3, respiro: 0.24, quebrado: 0.5, destellos: 0.35 },
      madrugada: { nombre: 'Madrugada',              modos: ['eolio', 'dorico'], bpm: [46, 54], antiguo: ['piano', 'cajita'], digital: ['colchon', 'colchon', 'campana'], compases: [8, 12], vals: 0.2, respiro: 0.32, quebrado: 0.35 },
      lluvia:    { nombre: 'Lluvia sobre el tejado', modos: ['eolio', 'dorico', 'mayor'], bpm: [56, 66], antiguo: ['piano', 'guitarra', 'piano'], digital: ['campana', 'colchon'], compases: [8, 12], vals: 0.25, respiro: 0.2, quebrado: 0.65, gotas: true },
      tormenta:  { nombre: 'Tormenta en el valle',   modos: ['eolio', 'dorico'], bpm: [52, 60], antiguo: ['piano'], digital: ['colchon', 'sinte'], compases: [8, 12], vals: 0.15, respiro: 0.22, quebrado: 0.45, grave: true },
      niebla:    { nombre: 'Niebla en el cerro',     modos: ['lidio', 'dorico', 'mayor'], bpm: [48, 56], antiguo: ['piano', 'cajita'], digital: ['colchon'], compases: [8, 12], vals: 0.2, respiro: 0.3, quebrado: 0.3 }
    };
    /* DÍAS DE FIESTA (dic. 2026). En las fechas del calendario el radio toca la música de la fiesta con la MISMA
       manera de siempre (piano viejo, cajita o guitarra en Antiguo; colchón, campanitas o sintetizador en Digital;
       misma forma A A' B A y mismos silencios). Cambia el carácter: cada fecha tiene dos o tres estilos propios que
       se turnan pieza a pieza. Detalles nuevos, igual de suaves: terceras (la melodía se dobla una tercera abajo,
       dulce y muy mexicano), paso (acompañamiento de vals «um-pa-pa») y progresiones propias (I–V de ranchera).
       CONFIG.musicaFiestas = false lo apaga. Probar: ?fiesta=guadalupe, ?temporada=posadas o ?musica=f_muertos1 */
    var RANCH = [[0, 0, 4, 4], [0, 3, 4, 0], [0, 4, 4, 0], [0, 0, 3, 4]], NAVI = [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 0, 4], [3, 4, 0, 0]];
    [
      ['muertos', 'por Día de Muertos', [
        { nombre: 'Velas en la ofrenda', modos: ['eolio', 'dorico'], bpm: [54, 62], antiguo: ['cajita', 'piano', 'guitarra'], digital: ['campana', 'colchon'], compases: [12, 16], vals: 0.6, respiro: 0.2, quebrado: 0.6, campanas: true },
        { nombre: 'Camino de cempasúchil', modos: ['dorico', 'eolio'], bpm: [60, 68], antiguo: ['guitarra', 'piano'], digital: ['campana', 'sinte'], compases: [8, 12], vals: 0.5, respiro: 0.16, quebrado: 0.7, terceras: 0.4, gotas: true },
        { nombre: 'Noche de ánimas', modos: ['eolio'], bpm: [48, 54], antiguo: ['piano', 'cajita'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.3, respiro: 0.26, quebrado: 0.4, destellos: 0.4, grave: true }]],
      ['patrias', 'por las fiestas patrias', [
        { nombre: 'Tarde de feria', modos: ['mayor', 'mixo'], bpm: [76, 88], antiguo: ['guitarra', 'piano'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.7, respiro: 0.12, quebrado: 0.5, paso: 0.7, terceras: 0.5, progs: RANCH },
        { nombre: 'Banderitas en el valle', modos: ['mayor'], bpm: [70, 80], antiguo: ['cajita', 'piano'], digital: ['campana', 'sinte'], compases: [8, 12], vals: 0.4, respiro: 0.14, quebrado: 0.6, campanas: true, destellos: 0.3 },
        { nombre: 'Serenata del quince', modos: ['mayor', 'mixo'], bpm: [64, 72], antiguo: ['guitarra'], digital: ['colchon', 'campana'], compases: [12, 16], vals: 0.85, respiro: 0.16, quebrado: 0.7, terceras: 0.6, progs: RANCH }]],
      ['independencia', 'por la Independencia', [
        { nombre: 'Campanas de Dolores', modos: ['mayor', 'mixo'], bpm: [66, 74], antiguo: ['piano', 'cajita'], digital: ['campana'], compases: [12, 16], vals: 0.3, respiro: 0.15, quebrado: 0.55, campanas: true },
        { nombre: 'Tarde de feria', modos: ['mayor', 'mixo'], bpm: [76, 88], antiguo: ['guitarra', 'piano'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.7, respiro: 0.12, quebrado: 0.5, paso: 0.7, terceras: 0.5, progs: RANCH },
        { nombre: 'Serenata del quince', modos: ['mayor', 'mixo'], bpm: [64, 72], antiguo: ['guitarra'], digital: ['colchon', 'campana'], compases: [12, 16], vals: 0.85, respiro: 0.16, quebrado: 0.7, terceras: 0.6, progs: RANCH }]],
      ['posadas', 'por las posadas', [
        { nombre: 'Luz de piñatas', modos: ['mayor'], bpm: [72, 84], antiguo: ['cajita', 'piano'], digital: ['campana', 'sinte'], compases: [8, 12], vals: 0.4, respiro: 0.12, quebrado: 0.6, gotas: true, progs: NAVI },
        { nombre: 'Velitas de posada', modos: ['mayor', 'lidio'], bpm: [60, 68], antiguo: ['piano', 'cajita'], digital: ['colchon', 'campana'], compases: [12, 16], vals: 0.5, respiro: 0.18, quebrado: 0.55, terceras: 0.5, campanas: true, progs: NAVI },
        { nombre: 'Ponche caliente', modos: ['mixo', 'mayor'], bpm: [66, 74], antiguo: ['guitarra', 'piano'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.6, respiro: 0.14, quebrado: 0.6, paso: 0.6, terceras: 0.3 }]],
      ['navidad', 'por Navidad', [
        { nombre: 'Noche de nacimiento', modos: ['mayor', 'lidio'], bpm: [52, 60], antiguo: ['cajita', 'piano'], digital: ['campana', 'colchon'], compases: [12, 16], vals: 0.5, respiro: 0.2, quebrado: 0.6, campanas: true, destellos: 0.5, progs: NAVI },
        { nombre: 'Estrella de Belén', modos: ['lidio', 'mayor'], bpm: [58, 66], antiguo: ['cajita', 'piano'], digital: ['campana', 'colchon'], compases: [8, 12], vals: 0.3, respiro: 0.18, quebrado: 0.65, gotas: true, destellos: 0.35 },
        { nombre: 'Arrullo', modos: ['mayor'], bpm: [54, 62], antiguo: ['guitarra', 'cajita'], digital: ['colchon'], compases: [12, 16], vals: 0.9, respiro: 0.18, quebrado: 0.8, terceras: 0.4, progs: NAVI }]],
      ['reyes', 'por el Día de Reyes', [
        { nombre: 'Camino de los Reyes', modos: ['dorico', 'mixo'], bpm: [62, 70], antiguo: ['piano', 'guitarra'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.3, respiro: 0.16, quebrado: 0.55, campanas: true },
        { nombre: 'Rosca de Reyes', modos: ['mayor'], bpm: [70, 80], antiguo: ['cajita', 'piano'], digital: ['campana'], compases: [8, 12], vals: 0.5, respiro: 0.12, quebrado: 0.6, gotas: true, terceras: 0.4 }]],
      ['guadalupe', 'por la Virgen de Guadalupe', [
        { nombre: 'Mañanitas del cerro', modos: ['mayor'], bpm: [62, 70], antiguo: ['guitarra', 'piano'], digital: ['colchon', 'campana'], compases: [12, 16], vals: 0.8, respiro: 0.15, quebrado: 0.65, terceras: 0.6, campanas: true, progs: RANCH },
        { nombre: 'Rosas del Tepeyac', modos: ['lidio', 'mayor'], bpm: [54, 62], antiguo: ['cajita', 'piano'], digital: ['campana', 'colchon'], compases: [8, 12], vals: 0.4, respiro: 0.2, quebrado: 0.6, destellos: 0.5 },
        { nombre: 'Velas de peregrinos', modos: ['dorico', 'mayor'], bpm: [56, 64], antiguo: ['piano'], digital: ['colchon'], compases: [12, 16], vals: 0.3, respiro: 0.24, quebrado: 0.45, campanas: true }]],
      ['anionuevo', 'por Año Nuevo', [
        { nombre: 'Últimas campanadas', modos: ['mayor', 'lidio'], bpm: [60, 68], antiguo: ['piano', 'cajita'], digital: ['campana'], compases: [12, 16], vals: 0.3, respiro: 0.16, quebrado: 0.55, campanas: true },
        { nombre: 'Brindis de medianoche', modos: ['mayor'], bpm: [72, 84], antiguo: ['guitarra', 'piano', 'cajita'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.5, respiro: 0.12, quebrado: 0.5, paso: 0.5, terceras: 0.5, destellos: 0.35 },
        { nombre: 'Año que comienza', modos: ['lidio'], bpm: [56, 64], antiguo: ['piano'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.25, respiro: 0.2, quebrado: 0.4, gotas: true }]],
      ['mujer', 'por el Día de la Mujer', [
        { nombre: 'Flores para ellas', modos: ['lidio', 'mayor'], bpm: [60, 70], antiguo: ['cajita', 'piano'], digital: ['campana', 'colchon'], compases: [8, 12], vals: 0.4, respiro: 0.16, quebrado: 0.6, gotas: true },
        { nombre: 'Vals de las abuelas', modos: ['mayor'], bpm: [66, 76], antiguo: ['guitarra', 'piano'], digital: ['colchon', 'sinte'], compases: [12, 16], vals: 0.9, respiro: 0.14, quebrado: 0.6, paso: 0.6, terceras: 0.5 }]],
      ['agricultura', 'por el Día de la Agricultura', [
        { nombre: 'Milpa al sol', modos: ['mixo', 'mayor'], bpm: [70, 80], antiguo: ['guitarra', 'cajita'], digital: ['sinte', 'campana'], compases: [8, 12], vals: 0.4, respiro: 0.14, quebrado: 0.6, terceras: 0.4, gotas: true },
        { nombre: 'Lluvia para la siembra', modos: ['dorico', 'mayor'], bpm: [58, 66], antiguo: ['piano', 'guitarra'], digital: ['campana', 'colchon'], compases: [8, 12], vals: 0.25, respiro: 0.2, quebrado: 0.65, gotas: true },
        { nombre: 'Cosecha', modos: ['mayor'], bpm: [72, 82], antiguo: ['guitarra', 'cajita'], digital: ['sinte'], compases: [12, 16], vals: 0.6, respiro: 0.12, quebrado: 0.5, paso: 0.6, progs: RANCH }]],
      ['cine', 'por el Día del Cine', [
        { nombre: 'Función de matiné', modos: ['mayor', 'mixo'], bpm: [78, 92], antiguo: ['piano'], digital: ['sinte'], compases: [12, 16], vals: 0.3, respiro: 0.1, quebrado: 0.4, paso: 0.7 },
        { nombre: 'Luces de la sala', modos: ['lidio'], bpm: [56, 64], antiguo: ['piano', 'cajita'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.3, respiro: 0.2, quebrado: 0.6, destellos: 0.5 },
        { nombre: 'Película muda', modos: ['dorico', 'mayor'], bpm: [66, 76], antiguo: ['piano'], digital: ['sinte', 'campana'], compases: [8, 12], vals: 0.2, respiro: 0.14, quebrado: 0.8 }]],
      ['revolucion', 'por la Revolución', [
        { nombre: 'Corrido del valle', modos: ['mayor', 'mixo'], bpm: [72, 82], antiguo: ['guitarra'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.8, respiro: 0.12, quebrado: 0.55, paso: 0.7, terceras: 0.6, progs: RANCH },
        { nombre: 'Caminos de tren', modos: ['dorico', 'eolio'], bpm: [64, 72], antiguo: ['guitarra', 'piano'], digital: ['sinte', 'colchon'], compases: [8, 12], vals: 0.3, respiro: 0.15, quebrado: 0.7 },
        { nombre: 'Adelitas', modos: ['mayor'], bpm: [68, 78], antiguo: ['cajita', 'guitarra'], digital: ['campana'], compases: [12, 16], vals: 0.6, respiro: 0.14, quebrado: 0.6, terceras: 0.5 }]],
      ['gestor', 'por el Día del Gestor Cultural', [
        { nombre: 'Taller de cultura', modos: ['mayor', 'lidio'], bpm: [66, 76], antiguo: ['cajita', 'piano'], digital: ['campana', 'sinte'], compases: [8, 12], vals: 0.4, respiro: 0.14, quebrado: 0.6, gotas: true },
        { nombre: 'Manos que crean', modos: ['mixo', 'mayor'], bpm: [62, 70], antiguo: ['guitarra', 'piano'], digital: ['colchon'], compases: [12, 16], vals: 0.5, respiro: 0.16, quebrado: 0.6, terceras: 0.4 }]],
      ['patrimonio', 'por el Día del Patrimonio', [
        { nombre: 'Piedras del valle', modos: ['dorico', 'eolio'], bpm: [52, 60], antiguo: ['piano', 'guitarra'], digital: ['colchon', 'campana'], compases: [8, 12], vals: 0.2, respiro: 0.22, quebrado: 0.5, campanas: true, grave: true },
        { nombre: 'Sol de Teotihuacán', modos: ['lidio', 'mixo'], bpm: [60, 68], antiguo: ['cajita', 'piano'], digital: ['campana'], compases: [8, 12], vals: 0.3, respiro: 0.18, quebrado: 0.6, destellos: 0.5 }]],
      ['celebracion', 'por la celebración de hoy', [
        { nombre: 'Fiesta en el valle', modos: ['mayor'], bpm: [72, 82], antiguo: ['cajita', 'guitarra'], digital: ['sinte', 'campana'], compases: [12, 16], vals: 0.6, respiro: 0.12, quebrado: 0.55, paso: 0.6, terceras: 0.5 },
        { nombre: 'Confeti', modos: ['lidio', 'mayor'], bpm: [70, 78], antiguo: ['cajita'], digital: ['campana'], compases: [8, 12], vals: 0.4, respiro: 0.14, quebrado: 0.6, gotas: true, destellos: 0.35 }]]
    ].forEach(function (F) {
      FIESTA_M[F[0]] = F[2].map(function (E, i) { var k = 'f_' + F[0] + (i + 1); E.fiesta = F[0]; E.por = F[1]; ESTILOS[k] = E; return k; });
    });
    /* qué fiesta es hoy (la del día manda sobre la temporada) y qué estilo toca: se turnan sin repetir seguido */
    function fiestaHoy() {
      if (CONFIG.musicaFiestas === false) return null;
      try { var C = S3D.Entorno && S3D.Entorno.fiesta && S3D.Entorno.fiesta(); if (!C) return null; return FIESTA_M[C.dia] ? C.dia : FIESTA_M[C.tempo] ? C.tempo : null; } catch (e) { return null; }
    }
    var turnoFiesta = { k: null, i: 0 };
    function estiloFiesta(avanza) {
      var k = fiestaHoy(); if (!k) return null;
      var L = FIESTA_M[k];
      if (turnoFiesta.k !== k) { turnoFiesta.k = k; turnoFiesta.i = Math.floor(Math.random() * L.length); }
      else if (avanza) turnoFiesta.i = (turnoFiesta.i + 1 + (L.length > 2 && Math.random() < 0.4 ? 1 : 0)) % L.length;
      return L[turnoFiesta.i];
    }
    function horaNumero() {
      try { var hp = S3D.Vida && S3D.Vida.horaPrueba && S3D.Vida.horaPrueba(); if (hp != null) return +hp; } catch (e) {}
      var d = new Date(); return d.getHours() + d.getMinutes() / 60;
    }
    function estiloMusica(avanza) {
      var f = (location.search.match(/[?&]musica=([a-z_ñ0-9]+)/i) || [])[1];
      if (f) { f = f.toLowerCase().replace('ñ', 'n'); if (ESTILOS[f]) return f; }
      var fi = estiloFiesta(avanza); if (fi) return fi;                         /* día de fiesta: su música, con el estilo de siempre */
      if (CONFIG.musicaPorClima !== false) {
        try {
          var c = S3D.Entorno && S3D.Entorno.clima && S3D.Entorno.clima();
          if (c) { if (c.tormenta) return 'tormenta'; if (c.lluvia > 0.25) return 'lluvia'; if (c.niebla > 0.35) return 'niebla'; }
        } catch (e) {}
      }
      if (CONFIG.musicaPorHora === false) return 'tarde';
      var clave = horaValle(), h = horaNumero();
      if (clave === 'amanecer') return 'amanecer';
      if (clave === 'atardecer') return 'atardecer';
      if (clave === 'noche') return h >= 0 && h < 5.5 ? 'madrugada' : 'noche';
      return h >= 5 && h < 12 ? 'manana' : 'tarde';
    }
    /* los estilos nuevos: la misma receta que las de siempre (forma A A' B A, acorde quebrado o tendido, motivo que
       vuelve, final en la tónica), con los ingredientes de cada hora o clima */
    function componerEstilo(num, idx, dig, clave) {
      var E = ESTILOS[clave];
      var R = semilla(num * 7919 + idx * 104729 + (dig ? 31337 : 0) + (5 + Object.keys(ESTILOS).indexOf(clave)) * 977);
      function uno(a) { return a[Math.floor(R() * a.length)]; }
      var modo = uno(E.modos), esc = MODOS_M[modo], tonica = uno([-5, -3, -2, 0, 2, 3, 5]);
      var tres = !dig && R() < E.vals, tiempos = tres ? 3 : 4;
      var bpm = E.bpm[0] + Math.floor(R() * (E.bpm[1] - E.bpm[0] + 1)) - (dig ? 3 : 0);
      var prog = uno(E.progs || PROGS_M), compases = uno(E.compases);
      var instr = uno(dig ? E.digital : E.antiguo);
      function grado(g, oct) { var n = esc.length, o = Math.floor(g / n); g = ((g % n) + n) % n; return tonica + esc[g] + 12 * (o + (oct || 0)); }
      var ev = [], ritmoM = uno(tres ? RITMOS_3 : RITMOS_4), motivo = [], g = uno([0, 2, 4]), gm = 4;
      for (var i = 0; i < ritmoM.length; i++) { motivo.push(g); g += uno([-2, -1, 1, 1, 2, 0]); }
      var R2 = semilla(num * 31 + idx * 977 + 4242);                                 /* los detalles, aparte, sin mover lo demás */
      for (var c = 0; c < compases; c++) {
        var t0 = c * tiempos, ac = prog[c % prog.length], acorde = [ac, ac + 2, ac + 4], parte = Math.floor(c / 4) % 4;
        ev.push({ t: t0, s: grado(ac, E.grave ? -2 : -1), d: tiempos * 0.95, v: E.grave ? 0.6 : 0.55, k: 'bajo' });
        if (E.paso && R2() < E.paso) {                                               /* «um-pa-pa»: el acorde corto en los tiempos débiles */
          for (var pb = 1; pb < tiempos; pb++) acorde.forEach(function (x, j) { ev.push({ t: t0 + pb + j * 0.03, s: grado(x, 0), d: 0.6, v: 0.17, k: 'acorde' }); });
        } else if (R() < E.quebrado) {
          [0, tres ? 1 : 1.5, tres ? 2 : 3].forEach(function (b, j) { if (R() < 0.8) ev.push({ t: t0 + b, s: grado(acorde[j % 3], 0), d: tiempos - b, v: 0.32, k: 'acorde' }); });
        } else acorde.forEach(function (x, j) { ev.push({ t: t0 + j * 0.07, s: grado(x, 0), d: tiempos, v: 0.25, k: 'acorde' }); });
        /* detalles de cada estilo, muy suaves y con el mismo timbre de cajita o campanita de siempre */
        if (E.campanas && c % 4 === 0) ev.push({ t: t0, s: grado(0, 1), d: tiempos, v: 0.3, k: 'brillo' }, { t: t0 + 2, s: grado(4, 1), d: tiempos, v: 0.2, k: 'brillo' });
        if (E.gotas) for (var gg = 0; gg < 2; gg++) if (R2() < 0.45) ev.push({ t: t0 + Math.floor(R2() * tiempos * 2) / 2, s: grado([7, 9, 11, 14][Math.floor(R2() * 4)], 0), d: 0.5, v: 0.22, k: 'brillo' });
        if (E.destellos && R2() < E.destellos) ev.push({ t: t0 + tiempos - 1, s: grado([9, 11, 14][Math.floor(R2() * 3)], 0), d: 1, v: 0.2, k: 'brillo' });
        if (c % 4 === 3 && R() < 0.3) continue;
        var ritmo = parte === 2 ? uno(tres ? RITMOS_3 : RITMOS_4) : ritmoM, tt = t0;
        for (var k = 0; k < ritmo.length; k++) {
          var dur = ritmo[k];
          if (R() < E.respiro) { tt += dur; continue; }
          var meta = parte !== 2 && k < motivo.length ? ac + motivo[k] + (parte === 1 ? uno([0, 0, 1, -1]) : 0) : gm + uno([-2, -1, 1, 2, 0]);
          if (k === 0) {
            var mejor = meta, md = 99;
            acorde.concat(acorde.map(function (x) { return x + 7; })).forEach(function (x) { var dd = Math.abs(x - meta); if (dd < md) { md = dd; mejor = x; } });
            meta = mejor;
          }
          gm = Math.max(3, Math.min(13, meta));
          ev.push({ t: tt, s: grado(gm, 0), d: dur, v: 0.75, k: 'mel' });
          if (E.terceras && R2() < E.terceras) ev.push({ t: tt + 0.02, s: grado(gm - 2, 0), d: dur, v: 0.4, k: 'mel' });   /* segunda voz en terceras */
          if (instr === 'cajita' && dur >= 1 && R() < 0.25) ev.push({ t: tt + dur / 2, s: grado(gm + 2, 0), d: dur / 2, v: 0.4, k: 'mel' });
          tt += dur;
        }
      }
      var tf = compases * tiempos;
      ev.push({ t: tf, s: grado(0, -1), d: tiempos * 2, v: 0.5, k: 'bajo' }, { t: tf, s: grado(0, 0), d: tiempos * 2, v: 0.3, k: 'acorde' }, { t: tf, s: grado(R() < 0.5 ? 7 : 9, 0), d: tiempos * 2, v: 0.6, k: 'mel' });
      ev.sort(function (a, b) { return a.t - b.t; });
      return { ev: ev, beat: 60 / bpm, largo: (tf + tiempos * 2) * 60 / bpm + 2.5, instr: instr, dig: dig, modo: modo, estilo: clave, nombre: E.nombre };
    }
    /* MÚSICA QUE SUENA A FIESTA (dic. 2026). Mismos instrumentos y mismo sonido de siempre (piano viejo, cajita,
       guitarra · colchón, campanitas, sintetizador), pero con la MANERA de tocar de cada fiesta: el compás, el
       acompañamiento, los ritmos de la melodía, la armonía y los detalles que hacen que suene a esa fecha:
         son (sesquialtera 6/8–3/4 de feria y mariachi) · ranchera (vals «um-pa-pa» con la melodía en terceras) ·
         polka norteña (2/4) · villancico (6/8 con campanitas) · arrullo (cuna en 6/8, arpegios) · llorona y sandunga
         (vals lento en menor con suspiros, de Muertos) · procesión (coral lento con campana) · danzón (cinquillo) ·
         campanas (repiques) · marcha (llamado de trompeta y paso de banda) · penta (pentatónica con tambor, de danza
         de concheros) · cine (piano de cine mudo, sincopado) · bolero (trío romántico).
       Las piezas tienen forma de canción: frase que pregunta y frase que contesta repitiendo el comienzo, un puente
       más alto, introducción y, en las alegres, el remate «tan-tan» del final. */
    var RECETAS = {
      son: { compas: 6, beat: [0.17, 0.2], modos: ['mayor'], progs: [[0, 3, 4, 4], [0, 4, 0, 4], [0, 0, 4, 4], [0, 3, 0, 4]], cierre: [[0, 3, 4, 0], [3, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 1], [3, 2], [5, 1]], [[0, 1], [1, 1], [2, 1], [3, 3]], [[0, 2], [2, 2], [4, 2]], [[0, 3], [3, 1], [4, 1], [5, 1]]], acomp: 'son', terceras: 0.8, remate: true },
      ranchera: { compas: 3, beat: [0.3, 0.36], modos: ['mayor'], progs: [[0, 0, 4, 4], [0, 0, 0, 4], [0, 3, 4, 4]], cierre: [[4, 4, 0, 0], [3, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 1]], [[0, 1], [1, 1], [2, 1]], [[0, 3]], [[0, 1.5], [1.5, 0.5], [2, 1]]], acomp: 'vals', terceras: 0.85, remate: true },
      sandunga: { compas: 3, beat: [0.36, 0.42], modos: ['eolio'], menor: true, progs: [[0, 3, 4, 0], [0, 0, 4, 4], [0, 5, 3, 4]], cierre: [[3, 4, 0, 0], [4, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 3]], [[0, 1], [1, 1], [2, 1]]], acomp: 'vals', terceras: 0.7, suspiro: true },
      llorona: { compas: 3, beat: [0.42, 0.5], modos: ['eolio'], menor: true, progs: [[0, 3, 4, 0], [0, 5, 3, 4], [0, 3, 0, 4], [0, 6, 5, 4]], cierre: [[3, 4, 0, 0], [5, 3, 4, 0]],
        ritmos: [[[0, 2], [2, 1]], [[0, 1.5], [1.5, 0.5], [2, 1]], [[0, 3]], [[0, 1], [1, 1], [2, 1]]], acomp: 'arpegio', terceras: 0.4, suspiro: true },
      polka: { compas: 2, beat: [0.26, 0.3], modos: ['mayor'], cpa: 2, progs: [[0, 0, 4, 4], [0, 4, 4, 0]], cierre: [[4, 4, 0, 0]],
        ritmos: [[[0, 0.5], [0.5, 0.5], [1, 0.5], [1.5, 0.5]], [[0, 0.5], [0.5, 0.5], [1, 1]], [[0, 1], [1, 1]], [[0, 0.75], [0.75, 0.25], [1, 1]]], acomp: 'polka', terceras: 0.8, remate: true },
      villancico: { compas: 6, beat: [0.22, 0.26], modos: ['mayor'], progs: [[0, 3, 4, 0], [0, 0, 3, 4], [0, 5, 3, 4]], cierre: [[0, 3, 4, 0], [3, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 1], [3, 2], [5, 1]], [[0, 3], [3, 2], [5, 1]], [[0, 1], [1, 1], [2, 1], [3, 3]]], acomp: 'villancico', terceras: 0.35, campanitas: true },
      arrullo: { compas: 6, beat: [0.3, 0.34], modos: ['mayor'], progs: [[0, 3, 0, 4], [0, 5, 3, 4]], cierre: [[0, 3, 4, 0]],
        ritmos: [[[0, 3], [3, 3]], [[0, 2], [2, 1], [3, 3]], [[0, 1], [1, 1], [2, 1], [3, 3]]], acomp: 'arpegio', terceras: 0.3 },
      procesion: { compas: 4, beat: [0.6, 0.7], modos: ['dorico', 'eolio'], menor: true, intro: 1, progs: [[0, 0, 6, 0], [0, 3, 0, 4], [0, 6, 3, 0]], cierre: [[3, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 2]], [[0, 1], [1, 1], [2, 2]], [[0, 4]], [[0, 3], [3, 1]]], acomp: 'coral', terceras: 0.2, toque: true },
      danzon: { compas: 4, beat: [0.28, 0.32], modos: ['mayor'], progs: [[0, 1, 4, 0], [0, 5, 1, 4], [0, 3, 1, 4]], cierre: [[1, 4, 0, 0]],
        ritmos: [[[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 1], [1, 1], [2, 1], [3, 1]], [[0, 3], [3, 1]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 2]]], acomp: 'danzon', terceras: 0.3 },
      campanas: { compas: 4, beat: [0.42, 0.5], modos: ['mayor', 'mixo'], progs: [[0, 3, 4, 0], [0, 4, 3, 0], [0, 5, 3, 4]], cierre: [[3, 4, 0, 0]],
        ritmos: [[[0, 2], [2, 2]], [[0, 1], [1, 1], [2, 2]], [[0, 3], [3, 1]]], acomp: 'coral', terceras: 0.3, repique: true },
      marcha: { compas: 2, beat: [0.27, 0.31], modos: ['mayor'], cpa: 2, progs: [[0, 0, 4, 4], [0, 3, 4, 0], [0, 4, 0, 4]], cierre: [[0, 4, 0, 0], [3, 4, 0, 0]],
        ritmos: [[[0, 0.75], [0.75, 0.25], [1, 1]], [[0, 0.5], [0.5, 0.5], [1, 1]], [[0, 1], [1, 1]], [[0, 0.75], [0.75, 0.25], [1, 0.5], [1.5, 0.5]]], acomp: 'marcha', terceras: 0.6, llamado: true, remate: true },
      penta: { compas: 4, beat: [0.36, 0.42], modos: ['eolio'], menor: true, penta: true, progs: [[0, 0, 0, 0], [0, 0, 6, 0], [0, 6, 0, 0]], cierre: [[6, 6, 0, 0]],
        ritmos: [[[0, 1], [1, 1], [2, 2]], [[0, 0.5], [0.5, 0.5], [1, 1], [2, 2]], [[0, 2], [2, 1], [3, 1]]], acomp: 'tambor', terceras: 0 },
      cine: { compas: 4, beat: [0.27, 0.31], modos: ['mayor'], progs: [[0, 5, 1, 4], [0, 3, 0, 4], [0, 0, 1, 4]], cierre: [[1, 4, 0, 0]],
        ritmos: [[[0, 0.5], [0.5, 1], [1.5, 0.5], [2, 1], [3, 1]], [[0, 1], [1, 0.5], [1.5, 1], [2.5, 0.5], [3, 1]], [[0, 1], [1, 1], [2, 2]]], acomp: 'stride', terceras: 0.2, remate: true },
      bolero: { compas: 4, beat: [0.58, 0.66], modos: ['mayor'], progs: [[0, 5, 1, 4], [0, 3, 4, 0], [0, 1, 4, 0]], cierre: [[1, 4, 0, 0], [3, 4, 0, 0]],
        ritmos: [[[0, 1.5], [1.5, 0.5], [2, 2]], [[0, 3], [3, 1]], [[0, 1], [1, 1], [2, 2]]], acomp: 'bolero', terceras: 0.7 }
    };
    /* cuál le toca a cada estilo de cada fecha (mismo orden que arriba) */
    var RECETA_DE = { muertos: ['llorona', 'sandunga', 'procesion'], patrias: ['son', 'marcha', 'ranchera'], independencia: ['campanas', 'son', 'ranchera'],
      posadas: ['polka', 'villancico', 'son'], navidad: ['campanas', 'villancico', 'arrullo'], reyes: ['procesion', 'villancico'], guadalupe: ['ranchera', 'bolero', 'penta'],
      anionuevo: ['campanas', 'danzon', 'bolero'], mujer: ['bolero', 'ranchera'], agricultura: ['son', 'penta', 'polka'], cine: ['cine', 'bolero', 'cine'],
      revolucion: ['ranchera', 'polka', 'marcha'], gestor: ['son', 'bolero'], patrimonio: ['procesion', 'penta'], celebracion: ['son', 'polka'] };
    /* VOLUMEN PAREJO (dic. 2026): las fiestas tocan más notas a la vez (terceras, acompañamiento más denso, dos bajos
       por compás) y sonaban 2–6 dB más fuerte que la música de siempre. Cada receta se baja lo que medía de más, para
       que un día de fiesta suene al mismo volumen que un día normal. */
    var AJUSTE_VOL = { marcha: 0.50, polka: 0.53, villancico: 0.60, son: 0.61, llorona: 0.67, ranchera: 0.68, arrullo: 0.71,
      penta: 0.73, sandunga: 0.73, danzon: 0.77, cine: 0.77, campanas: 0.78, bolero: 0.81, procesion: 0.94 };
    Object.keys(FIESTA_M).forEach(function (f) { FIESTA_M[f].forEach(function (k, i) { var r = (RECETA_DE[f] || [])[i]; if (r && RECETAS[r]) ESTILOS[k].receta = r; }); });
    function componerFiesta(num, idx, dig, clave) {
      var E = ESTILOS[clave], Rc = RECETAS[E.receta];
      var R = semilla(num * 7919 + idx * 104729 + (dig ? 31337 : 0) + (11 + Object.keys(ESTILOS).indexOf(clave)) * 977);
      function uno(a) { return a[Math.floor(R() * a.length)]; }
      function lim(x, a, b) { return x < a ? a : x > b ? b : x; }
      var modo = uno(Rc.modos), esc = MODOS_M[modo] || MODOS_M.mayor, tonica = uno([-5, -3, -2, 0, 2, 3, 5]), menor = !!Rc.menor;
      var P = Rc.compas, beat = Rc.beat[0] + R() * (Rc.beat[1] - Rc.beat[0]) + (dig ? 0.015 : 0), instr = uno(dig ? E.digital : E.antiguo), PEN = [0, 3, 5, 7, 10];
      var L = Rc.penta ? 5 : 7, FU = { 2: [0, 1], 3: [0], 4: [0, 2], 6: [0, 3] }[P], cpa = Rc.cpa || 1, H = 4 * cpa;
      function grado(g, oct, ac) { var k = ((g % 7) + 7) % 7, s = tonica + esc[k] + 12 * (Math.floor(g / 7) + (oct || 0)); if (menor && ac != null && ((ac % 7) + 7) % 7 === 4 && k === 6) s++; return s; }
      function mel(g, ac) { if (Rc.penta) { var k = ((g % 5) + 5) % 5; return tonica + PEN[k] + 12 * Math.floor(g / 5); } return grado(g, 0, ac); }
      function pcs(a) { var o = {}; [0, 2, 4].concat(a.s ? [6] : []).forEach(function (d) { o[((grado(a.g + d, 0, a.g) % 12) + 12) % 12] = 1; }); return o; }
      function del(g, a) { return !!pcs(a)[((mel(g, a.g) % 12) + 12) % 12]; }
      function cerca(g, a, dir) { for (var d = 0; d < 5; d++) { var op = dir > 0 ? [d, -d] : [-d, d]; for (var j = 0; j < 2; j++) if (del(g + op[j], a)) return g + op[j]; } return g; }
      function acordes(ante, cons) {
        var A = []; ante.concat(cons).forEach(function (g) { for (var k = 0; k < cpa; k++) A.push({ g: g }); });
        A.forEach(function (a, i) { var sg = A[i + 1] || { g: 0 }; if (a.g === 4 && sg.g !== 4) a.s = true; });
        return A;
      }
      /* una frase: antecedente que queda en suspenso + consecuente que repite su comienzo y cierra */
      function frase(ac, memo, alto) {
        var notas = [], plan = H === 4 ? ['r1', 'r2', 'r1', 'c'] : ['r1', 'r2', 'r1', 'r3', 'r1', 'r2', 'r3', 'c'], k;
        if (!memo.r1) { memo.r1 = uno(Rc.ritmos); memo.r2 = uno(Rc.ritmos); memo.r3 = uno(Rc.ritmos); memo.base = (Rc.penta ? 4 : 6) + (alto ? 2 : 0) + (R() < 0.4 ? 1 : 0); memo.semi = Rc.penta ? 3 : uno([5, 8, 8]); }
        var curA = H === 4 ? [0, 1, 2] : [0, 1, 1, 2, 3, 2, 1], curB = H === 4 ? [0, 1, -1] : [0, 1, 1, 2, 1, 0, -1];
        var lo = Rc.penta ? 2 : 3, hi = (Rc.penta ? 8 : 11) + (alto ? 1 : 0), base = memo.base, prev = base;
        for (var mitad = 0; mitad < 2; mitad++) for (var j = 0; j < H; j++) {
          var bi = mitad * H + j, a = ac[bi], ult = j === H - 1;
          if (mitad === 1 && j < H / 2) {
            notas.filter(function (n) { return n.b === j; }).forEach(function (n) { var g = n.g; if (n.fu && !del(g, a)) g = cerca(g, a, 1); notas.push({ b: bi, s: n.s, d: n.d, g: g, fu: n.fu }); prev = g; });
            continue;
          }
          var rit = ult ? (mitad ? [[0, P]] : [[0, P - (P === 2 ? 0.5 : 1)], [P - (P === 2 ? 0.5 : 1), P === 2 ? 0.5 : 1]]) : memo[plan[j]];
          var obj = ult ? (mitad ? (Math.abs(prev - L) < Math.abs(prev - 2 * L) ? L : 2 * L) : memo.semi) : base + (mitad ? curB : curA)[j];
          var cl = 'p' + (ult ? mitad : plan[j]), pasos = memo[cl];
          if (!pasos || pasos.length !== rit.length - 1) { pasos = []; for (k = 1; k < rit.length; k++) pasos.push(uno([-1, -1, 1, 1, 1, -2, 2, 2, -3])); memo[cl] = pasos; }
          var g = ult ? cerca(obj, a, obj - prev) : cerca(prev + lim(obj - prev, -3, 3), a, obj - prev), g0 = g;
          for (k = 0; k < rit.length; k++) {
            if (k > 0) g = ult ? g0 + (base >= g0 ? 1 : -1) : g + pasos[k - 1];
            var fu = k === 0 || (FU.indexOf(rit[k][0]) >= 0 && rit[k][1] >= 1);
            while (g > hi) g -= 2; while (g < lo) g += 2;
            if (fu && !del(g, a)) g = cerca(g, a, k ? pasos[k - 1] || 1 : 1);
            notas.push({ b: bi, s: rit[k][0], d: rit[k][1], g: g, fu: fu, cad: ult && k === 0 });
            prev = g;
          }
        }
        return notas;
      }
      var barra = P, nF = lim(Math.round(48 / (2 * H * P * beat)), 2, 4);
      var forma = nF === 2 ? ['A', 'A'] : nF === 3 ? ['A', 'B', 'A'] : ['A', 'A', 'B', 'A'];
      var SA = { ac: acordes(uno(Rc.progs), uno(Rc.cierre)), m: {} }, SB = { ac: acordes(uno(Rc.progs), uno(Rc.cierre)), m: {} };
      if (forma.indexOf('B') >= 0) { SB.ac[SB.ac.length - 1] = { g: 4, s: true }; if (cpa > 1) SB.ac[SB.ac.length - 2] = { g: 4, s: true }; }
      SA.n = frase(SA.ac, SA.m, false); SB.n = frase(SB.ac, SB.m, true);
      var ev = [], t = 0, comp = [], intro = Rc.intro == null ? 2 : Rc.intro, k, i;
      for (k = 0; k < intro; k++) { comp.push({ t: t, a: intro > 1 && k === intro - 1 ? { g: 4, s: true } : { g: 0 } }); t += barra; }
      if (Rc.llamado && intro >= 2) [0, 2, 4, 7].forEach(function (g, j) { ev.push({ t: j * P / 4, s: grado(g + 4, 0), d: P / 4, v: 0.7, k: 'mel' }, { t: j * P / 4 + 0.02, s: grado(g + 2, 0), d: P / 4, v: 0.38, k: 'mel' }); });
      var terc = Math.max(Rc.terceras || 0, E.terceras || 0);
      forma.forEach(function (nom, fi) {
        var S = nom === 'B' ? SB : SA, t0 = t, ultima = fi === forma.length - 1;
        S.ac.forEach(function (a, bi) { comp.push({ t: t0 + bi * barra, a: a }); });
        S.n.forEach(function (n) {
          var a = S.ac[n.b], tt = t0 + n.b * barra + n.s, d = n.d;
          if (ultima && n.b === S.ac.length - 1 && n.s > 0) return;           /* el final: una nota larga */
          if (ultima && n.b === S.ac.length - 1) d = Rc.remate ? P : P * 2;
          var v = n.fu ? 0.8 : 0.68;
          if (Rc.suspiro && d >= 2 && !ultima && R() < 0.7) {                  /* suspiro: la nota de arriba que se resuelve */
            ev.push({ t: tt, s: mel(n.g + 1, a.g), d: 0.5, v: v, k: 'mel' }); ev.push({ t: tt + 0.5, s: mel(n.g, a.g), d: d - 0.5, v: v * 0.85, k: 'mel' });
          } else ev.push({ t: tt, s: mel(n.g, a.g), d: d, v: v, k: 'mel' });
          if (terc && R() < terc) { var g2 = n.g - 2; if (n.fu && !del(g2, a) && del(n.g - 5, a)) g2 = n.g - 5; ev.push({ t: tt + 0.02, s: mel(g2, a.g), d: d, v: 0.4, k: 'mel' }); }
        });
        t += S.ac.length * barra;
      });
      var tf = t;
      /* acompañamiento, compás por compás */
      function bajo(a, o, tt, d, v) { ev.push({ t: tt, s: grado(a.g + (o || 0), -1, a.g), d: d, v: v || 0.55, k: 'bajo' }); }
      function acorde(a, tt, d, v, n) { var L3 = [a.g, a.g + 2, a.g + 4].concat(a.s ? [a.g + 6] : []).slice(0, n || 4); L3.forEach(function (x, j) { ev.push({ t: tt + j * 0.025, s: grado(x, 0, a.g), d: d, v: v, k: 'acorde' }); }); }
      function arpegio(a, t0, paso, nb, v) { var sq = [0, 4, 7, 9, 7, 4, 7, 9]; for (var q = 0; q < nb; q++) ev.push({ t: t0 + q * paso, s: grado(a.g + sq[q % sq.length], -1, a.g), d: paso * 2, v: q ? v : v * 1.4, k: 'acorde' }); }
      comp.forEach(function (c, ci) {
        var a = c.a, t0 = c.t, par = ci % 2 === 1;
        switch (Rc.acomp) {
          case 'son':
            if (!par) { bajo(a, 0, t0, 2.7); bajo(a, 4, t0 + 3, 2.7, 0.48); [0, 1, 2, 3, 4, 5].forEach(function (q) { var f = q === 0 || q === 3; acorde(a, t0 + q, f ? 0.9 : 0.45, f ? 0.26 : 0.12, f ? 3 : 2); }); }
            else { bajo(a, 0, t0, 1.8); bajo(a, 2, t0 + 2, 1.8, 0.45); bajo(a, 4, t0 + 4, 1.8, 0.48); [0, 2, 4].forEach(function (q) { acorde(a, t0 + q, 0.9, 0.24, 3); }); [1, 3, 5].forEach(function (q) { acorde(a, t0 + q, 0.4, 0.1, 2); }); }
            break;
          case 'vals': bajo(a, par ? 4 : 0, t0, 1.5); acorde(a, t0 + 1, 0.7, 0.22, 3); acorde(a, t0 + 2, 0.7, 0.2, 3); break;
          case 'polka': bajo(a, 0, t0, 0.8); bajo(a, 4, t0 + 1, 0.8, 0.48); acorde(a, t0 + 0.5, 0.4, 0.22, 3); acorde(a, t0 + 1.5, 0.4, 0.2, 3); break;
          case 'villancico': bajo(a, 0, t0, 2.8); bajo(a, 4, t0 + 3, 2.8, 0.45); acorde(a, t0, 2.8, 0.18, 3); acorde(a, t0 + 3, 2.8, 0.15, 3); break;
          case 'arpegio': bajo(a, 0, t0, P * 0.95, 0.5); arpegio(a, t0, P === 6 ? 1 : 0.5, 6, 0.2); break;
          case 'coral': bajo(a, 0, t0, P * 0.95, 0.5); acorde(a, t0, P * 0.95, 0.2, 3); break;
          case 'danzon': bajo(a, 0, t0, 1.4); bajo(a, 4, t0 + 2, 0.9, 0.45); (par ? [1, 3] : [0, 1, 1.5, 2.5, 3]).forEach(function (q) { acorde(a, t0 + q, 0.35, par ? 0.2 : 0.15, 3); }); break;
          case 'marcha': bajo(a, 0, t0, 0.8); bajo(a, 4, t0 + 1, 0.8, 0.48); acorde(a, t0 + 0.5, 0.3, 0.2, 3); acorde(a, t0 + 1.5, 0.3, 0.2, 3); break;
          case 'tambor':                                                     /* tambor de danza con el bajo, y la quinta tendida */
            [[0, 0.6], [1, 0.35], [1.5, 0.3], [2, 0.55], [3, 0.35]].forEach(function (q) { ev.push({ t: t0 + q[0], s: grado(0, -2), d: 0.35, v: q[1], k: 'bajo' }); });
            ev.push({ t: t0, s: grado(0, 0), d: P * 0.95, v: 0.14, k: 'acorde' }, { t: t0 + 0.03, s: grado(4, 0), d: P * 0.95, v: 0.12, k: 'acorde' });
            break;
          case 'stride': bajo(a, 0, t0, 0.9); acorde(a, t0 + 1, 0.45, 0.22, 3); bajo(a, 4, t0 + 2, 0.9, 0.48); acorde(a, t0 + 3, 0.45, 0.2, 3); break;
          case 'bolero': bajo(a, 0, t0, 1.5); bajo(a, 4, t0 + 2, 1.5, 0.45); acorde(a, t0 + 1, 0.4, 0.2, 3); acorde(a, t0 + 1.5, 0.4, 0.14, 3); acorde(a, t0 + 3, 0.5, 0.2, 3); break;
        }
        /* los detalles de la fecha, con la cajita o la campanita de siempre */
        if (Rc.campanitas && ci % 2 === 0) ev.push({ t: t0, s: grado(7, 0), d: P, v: 0.26, k: 'brillo' }, { t: t0 + P / 2, s: grado(11, 0), d: P, v: 0.18, k: 'brillo' });
        if ((Rc.toque || E.campanas) && ci % 2 === 0 && Rc.acomp !== 'son') ev.push({ t: t0, s: grado(0, -1), d: P, v: 0.3, k: 'brillo' });
        if (Rc.repique && ci % 4 === 3) for (i = 0; i < 8; i++) ev.push({ t: t0 + i * P / 8, s: grado(14 - i, 0), d: 0.6, v: 0.16, k: 'brillo' });
        if (E.destellos && R() < E.destellos * 0.5) ev.push({ t: t0 + P - 1, s: grado(uno([9, 11, 14]), 0), d: 1, v: 0.18, k: 'brillo' });
      });
      /* el final: remate «tan-tan» (dominante y tónica) en las alegres, acorde largo en las tranquilas */
      var fin;
      if (Rc.remate) {
        var h2 = tf + (P === 6 ? 1.5 : 1);
        bajo({ g: 4 }, 0, tf, 0.5, 0.6); acorde({ g: 4, s: true }, tf, 0.45, 0.28, 4); ev.push({ t: tf, s: mel(Rc.penta ? 3 : 4, 4), d: 0.45, v: 0.75, k: 'mel' });
        bajo({ g: 0 }, 0, h2, 0.8, 0.65); acorde({ g: 0 }, h2, 0.8, 0.3, 3); ev.push({ t: h2, s: mel(L, 0), d: 0.8, v: 0.85, k: 'mel' }, { t: h2 + 0.02, s: mel(L - 3, 0), d: 0.8, v: 0.4, k: 'mel' });
        fin = h2 + 1;
      } else {
        bajo({ g: 0 }, 0, tf, P * 2, 0.5); acorde({ g: 0 }, tf, P * 2, 0.24, 3);
        if (Rc.toque || Rc.campanitas || Rc.repique) ev.push({ t: tf, s: grado(7, 0), d: P * 2, v: 0.28, k: 'brillo' });
        fin = tf + P * 2;
      }
      ev.sort(function (a, b) { return a.t - b.t; });
      return { ev: ev, beat: beat, largo: fin * beat + 2.5, instr: instr, dig: dig, modo: modo, estilo: clave, nombre: E.nombre, gan: AJUSTE_VOL[E.receta] || 1 };
    }
    function componer(num, idx, dig, hora) {
      if (ESTILOS[hora] && ESTILOS[hora].receta && RECETAS[ESTILOS[hora].receta]) return componerFiesta(num, idx, dig, hora);   /* días de fiesta: suena a la fiesta */
      if (ESTILOS[hora] && hora !== 'tarde') return componerEstilo(num, idx, dig, hora);
      if (hora === 'tarde') hora = 'dia';
      var R = semilla(num * 7919 + idx * 104729 + (dig ? 31337 : 0) + ({ amanecer: 1, dia: 2, atardecer: 3, noche: 4 }[hora] || 0) * 977);
      function uno(a) { return a[Math.floor(R() * a.length)]; }
      var modo = hora === 'noche' ? uno(['eolio', 'dorico', 'mayor']) : hora === 'atardecer' ? uno(['dorico', 'mixo', 'mayor'])
        : hora === 'amanecer' ? uno(['mayor', 'lidio', 'mixo']) : uno(['mayor', 'lidio', 'mixo', 'dorico']);
      var esc = MODOS_M[modo], tonica = uno([-5, -3, -2, 0, 2, 3, 5]);
      var tres = !dig && R() < 0.3, tiempos = tres ? 3 : 4;                        /* en Antiguo, a veces un vals */
      var bpm = (hora === 'noche' ? 54 : hora === 'dia' ? 72 : 63) + Math.floor(R() * 14) - (dig ? 4 : 0);
      var prog = uno(PROGS_M), compases = uno([8, 12, 12, 16]);
      var instr = dig ? uno(['colchon', 'campana', 'sinte']) : uno(['piano', 'piano', 'cajita', 'guitarra']);
      function grado(g, oct) { var n = esc.length, o = Math.floor(g / n); g = ((g % n) + n) % n; return tonica + esc[g] + 12 * (o + (oct || 0)); }
      var ev = [], ritmoM = uno(tres ? RITMOS_3 : RITMOS_4), motivo = [], g = uno([0, 2, 4]), gm = 4;
      for (var i = 0; i < ritmoM.length; i++) { motivo.push(g); g += uno([-2, -1, 1, 1, 2, 0]); }
      for (var c = 0; c < compases; c++) {
        var t0 = c * tiempos, ac = prog[c % prog.length], acorde = [ac, ac + 2, ac + 4], parte = Math.floor(c / 4) % 4;   /* A A' B A */
        ev.push({ t: t0, s: grado(ac, -1), d: tiempos * 0.95, v: 0.55, k: 'bajo' });
        if (R() < 0.55) {                                                            /* acorde quebrado */
          [0, tres ? 1 : 1.5, tres ? 2 : 3].forEach(function (b, j) { if (R() < 0.8) ev.push({ t: t0 + b, s: grado(acorde[j % 3], 0), d: tiempos - b, v: 0.32, k: 'acorde' }); });
        } else acorde.forEach(function (x, j) { ev.push({ t: t0 + j * 0.07, s: grado(x, 0), d: tiempos, v: 0.25, k: 'acorde' }); });
        if (c % 4 === 3 && R() < 0.3) continue;                                      /* la melodía respira */
        var ritmo = parte === 2 ? uno(tres ? RITMOS_3 : RITMOS_4) : ritmoM, tt = t0;
        for (var k = 0; k < ritmo.length; k++) {
          var dur = ritmo[k];
          if (R() < 0.16) { tt += dur; continue; }
          var meta = parte !== 2 && k < motivo.length ? ac + motivo[k] + (parte === 1 ? uno([0, 0, 1, -1]) : 0) : gm + uno([-2, -1, 1, 2, 0]);
          if (k === 0) {                                                               /* en el tiempo fuerte, una nota del acorde */
            var mejor = meta, md = 99;
            acorde.concat(acorde.map(function (x) { return x + 7; })).forEach(function (x) { var dd = Math.abs(x - meta); if (dd < md) { md = dd; mejor = x; } });
            meta = mejor;
          }
          gm = Math.max(3, Math.min(13, meta));
          ev.push({ t: tt, s: grado(gm, 0), d: dur, v: 0.75, k: 'mel' });
          if (instr === 'cajita' && dur >= 1 && R() < 0.25) ev.push({ t: tt + dur / 2, s: grado(gm + 2, 0), d: dur / 2, v: 0.4, k: 'mel' });   /* adorno */
          tt += dur;
        }
      }
      var tf = compases * tiempos;                                                   /* final en la tónica */
      ev.push({ t: tf, s: grado(0, -1), d: tiempos * 2, v: 0.5, k: 'bajo' }, { t: tf, s: grado(0, 0), d: tiempos * 2, v: 0.3, k: 'acorde' }, { t: tf, s: grado(R() < 0.5 ? 7 : 9, 0), d: tiempos * 2, v: 0.6, k: 'mel' });
      ev.sort(function (a, b) { return a.t - b.t; });
      return { ev: ev, beat: 60 / bpm, largo: (tf + tiempos * 2) * 60 / bpm + 2.5, instr: instr, dig: dig, modo: modo, estilo: 'tarde', nombre: ESTILOS.tarde.nombre };
    }
    /* una nota con el instrumento de la pieza (unos pocos osciladores; se apagan solos) */
    function tocar(r, t, semis, durS, vol, instr, tipo) {
      var ctx = r.ctx, f = 261.63 * Math.pow(2, semis / 12), fin;
      function voz(tipoO, fr, v, ataque, caida) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = tipoO; o.frequency.setValueAtTime(fr, t);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t + ataque);
        g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
        o.connect(g); g.connect(r.entrada); o.start(t); o.stop(t + ataque + caida + 0.05);
        return o;
      }
      if (tipo === 'brillo') {                                                    /* los detalles: la cajita o la campanita de siempre, bajito */
        if (instr === 'colchon' || instr === 'campana' || instr === 'sinte') { voz('sine', f * 2, vol * 0.8, 0.005, 2.6); voz('sine', f * 2 * 2.76, vol * 0.18, 0.004, 1.1); }
        else { voz('sine', f * 2, vol * 0.9, 0.004, 1.3); voz('sine', f * 6.01, vol * 0.12, 0.003, 0.35); }
        return;
      }
      if (tipo === 'bajo') { voz(instr === 'colchon' ? 'sine' : 'triangle', f, vol, instr === 'colchon' ? 0.3 : 0.02, Math.min(4, durS * 1.1 + 0.4)); return; }
      if (instr === 'piano') {
        var o1 = voz('triangle', f, vol, 0.008, Math.min(3.2, durS * 1.3 + 0.7));
        voz('sine', f * 2.003, vol * 0.28, 0.008, Math.min(1.6, durS * 0.7 + 0.3));
        o1.frequency.setValueAtTime(f * 1.003, t + 0.35);                           /* el disco "llora" un poquito */
      } else if (instr === 'cajita') {
        voz('sine', f * 2, vol * 0.9, 0.004, 1.3); voz('sine', f * 6.01, vol * 0.12, 0.003, 0.35);
      } else if (instr === 'guitarra') {
        voz('triangle', f, vol, 0.004, Math.min(1.8, durS * 0.8 + 0.5)); voz('sine', f * 3.01, vol * 0.1, 0.003, 0.4);
      } else if (instr === 'colchon') {
        fin = Math.min(5, durS + 1.4);
        voz('sine', f, vol * 0.8, Math.min(0.7, durS * 0.4), fin); voz('sine', f * 1.006, vol * 0.5, Math.min(0.8, durS * 0.45), fin);
      } else if (instr === 'campana') {
        voz('sine', f * 2, vol * 0.8, 0.005, 2.6); voz('sine', f * 2 * 2.76, vol * 0.18, 0.004, 1.1);
      } else {                                                                     /* sinte */
        voz('triangle', f, vol * 0.8, 0.06, Math.min(3, durS * 1.4)); voz('sine', f * 2, vol * 0.2, 0.1, Math.min(2.4, durS * 1.2));
      }
    }
    function silencioMusica() {
      var c = CONFIG.musicaSilencio, a = c && c.length === 2 ? +c[0] : 6, b = c && c.length === 2 ? +c[1] : 16;
      return a + Math.random() * Math.max(0, b - a);
    }
    function siguientePieza(sec) {
      var k = cuentaPiezas[sec.num] || 0; cuentaPiezas[sec.num] = k + 1;
      return componer(sec.num, k, radio.modo, estiloMusica(true));
    }
    /* se menciona qué música suena cuando cambia (por la hora o por el clima); una vez por cambio, aviso corto */
    var estiloDicho = null;
    function mencionar(p) {
      if (!p || !p.estilo || p.estilo === estiloDicho) return;
      var antes = estiloDicho; estiloDicho = p.estilo;
      if (CONFIG.avisoMusica === false || Museo.enPortada || Museo.abierto) return;
      var porQue = { lluvia: 'porque llueve en el valle', tormenta: 'porque hay tormenta en el valle', niebla: 'porque hay niebla en el valle',
        manana: 'para la mañana', tarde: 'para la tarde', amanecer: 'para el amanecer', atardecer: 'para el atardecer', noche: 'para la noche', madrugada: 'para la madrugada' }[p.estilo] || (ESTILOS[p.estilo] && ESTILOS[p.estilo].por) || '';
      try {
        var av = S3D.mostrarAviso;
        if (typeof av === 'function') av('♪ Ahora suena «' + p.nombre + '»' + (porQue ? ', ' + porQue : '') + '.', 4200, { titulo: antes ? 'Cambió la música' : 'Música de la sala', icono: 'info', etiqueta: 'Música', prio: 1 });
      } catch (e) {}
    }
    function empezarPieza(t) {
      var sec = radio.sec; if (!sec) return;
      radio.pieza = siguientePieza(sec); radio.t0 = t; radio.ev = 0;
    }
    /* PIEZA GRABADA (dic. 2026): tocar nota por nota creaba 2–3 nodos de audio por nota, cientos por minuto; al
       limpiarlos, el navegador hacía pausas (recolección de basura) que se sentían como tirones en cualquier parte
       (el mapa, la mariposa, los avisos…). Ahora cada pieza se GRABA de una vez con OfflineAudioContext (el
       navegador la produce en su propio hilo, no en el de la sala) y suena como UN solo audio. La siguiente se graba
       durante el silencio. 22 050 Hz en una sola pista: es un radio, y así ocupa poco (≈ 3–8 MB mientras suena). */
    var OFFLINE = window.OfflineAudioContext || window.webkitOfflineAudioContext || null;
    function grabarPieza(p, vigente) {
      if (!OFFLINE) return null;
      var sr = 22050, off;
      try { off = new OFFLINE(1, Math.ceil((p.largo + 0.2) * sr), sr); } catch (e) { return null; }
      var g = off.createGain(); g.gain.value = 1; g.connect(off.destination);
      var fr = { ctx: off, entrada: g }, base = (p.dig ? 0.05 : 0.065) * (p.gan || 1);
      /* POR TANDAS (dic. 2026): una pieza de fiesta trae ~475 notas (las de siempre ~60) y crear sus nodos de un
         jalón tardaba 40–57 ms («rato libre armar» en Fluidez). Ahora se crean unas cuantas en cada rato libre del
         navegador (máximo ~4 ms seguidos) y, cuando están todas, se graba. Si cambiaste de sección o de modo a
         la mitad (vigente() da falso), se deja. */
      var ev = p.ev, i = 0;
      return new Promise(function (ok, no) {
        function tanda(dl) {
          if (vigente && !vigente()) { no(new Error('pieza descartada')); return; }
          var hasta = performance.now() + 4;
          try {
            while (i < ev.length) {
              var e = ev[i++];
              tocar(fr, 0.05 + e.t * p.beat, e.s, e.d * p.beat, base * e.v, p.instr, e.k);
              if ((i & 7) === 0 && (performance.now() > hasta || (dl && !dl.didTimeout && dl.timeRemaining() < 1))) break;
            }
          } catch (x) { no(x); return; }
          if (i < ev.length) { if (window.requestIdleCallback) requestIdleCallback(tanda, { timeout: 250 }); else setTimeout(tanda, 16); return; }
          try {
            var pr = off.startRendering();
            if (pr && pr.then) pr.then(ok, no);
            else off.oncomplete = function (r) { ok(r.renderedBuffer); };
          } catch (x) { no(x); }
        }
        tanda(null);
      });
    }
    function pararFuente(r) {
      var f = radio.fuente; radio.fuente = null;
      if (!f) return;
      try { f.onended = null; f.stop(r ? r.ctx.currentTime + 0.05 : 0); } catch (e) {}
      setTimeout(function () { try { f.disconnect(); } catch (e) {} }, 200);
    }
    function olvidarSiguiente() { radio.lista = null; radio.token++; radio.grabando = false; }
    function armarRadio(n) {
      if (radio.nodo) return radio.nodo;
      var ctx = n.ctx, entrada = ctx.createGain(), filtro = ctx.createBiquadFilter(), salida = ctx.createGain(), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
      filtro.type = 'bandpass'; filtro.frequency.value = 1200; filtro.Q.value = 0.32;   /* dic. 2026: más abierto (Q 0.6 la dejaba delgada y se perdía bajo los demás sonidos) */
      salida.gain.value = 0;
      entrada.connect(filtro);
      if (pan) { filtro.connect(pan); pan.connect(salida); } else filtro.connect(salida);
      salida.connect(n.musica || n.destino);                               /* canal de música del administrador */
      if (n.eco) { var ge = ctx.createGain(); ge.gain.value = 0.25; salida.connect(ge); ge.connect(n.eco); }
      radio.nodo = { ctx: ctx, entrada: entrada, filtro: filtro, salida: salida, pan: pan, ruido: n.ruido };
      return radio.nodo;
    }
    function crujidoOn(r, si) {
      var cuanto = CONFIG.volumenEstatica == null ? 0.3 : Math.max(0, +CONFIG.volumenEstatica || 0);
      if (si && !cuanto) si = false;                 /* volumen 0: sin estática */
      if (si && !radio.crujido && r.ruido) {
        var src = r.ctx.createBufferSource(); src.buffer = r.ruido; src.loop = true;
        var hp = r.ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600;
        var g = r.ctx.createGain(), t0 = r.ctx.currentTime; g.gain.setValueAtTime(0.0001, t0); g.gain.setTargetAtTime(0.18 * cuanto, t0, 0.08);   /* entra con fundido */
        src.connect(hp); hp.connect(g); g.connect(r.entrada); src.start();
        radio.crujido = src; radio.crujidoG = g;
      } else if (!si && radio.crujido) {
        /* la estática se apagaba de golpe: un tronido. Ahora se desvanece y luego se detiene */
        var cs = radio.crujido, cg = radio.crujidoG, t1 = r.ctx.currentTime; radio.crujido = null; radio.crujidoG = null;
        try { cg.gain.cancelScheduledValues(t1); cg.gain.setValueAtTime(cg.gain.value, t1); cg.gain.setTargetAtTime(0.0001, t1, 0.05); cs.stop(t1 + 0.4); } catch (e) { try { cs.stop(); } catch (e2) {} }
        setTimeout(function () { try { cs.disconnect(); cg.disconnect(); } catch (e) {} }, 600);
      }
    }
    var MOVIL_AUDIO = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
    /* se programan las notas de los próximos 0.6 s (2.5 s en teléfonos); solo corre mientras el radio se oye.
       Al terminar una pieza viene un silencio y luego otra pieza nueva de la misma sección. */
    function programar() {
      var r = radio.nodo; if (!r || !radio.sec) return;
      if (!OFFLINE || radio.enVivo) return programarVivo(r);
      var ahora = r.ctx.currentTime;
      /* la que sigue se graba con tiempo (durante la pieza actual o el silencio) */
      if (!radio.lista && !radio.grabando) {
        /* se arma en un rato libre del navegador (armarla cuesta unos ms; grabarla ya corre en otro hilo) */
        var sec = radio.sec, tok = ++radio.token;
        radio.grabando = true;
        var armar = function () {
          if (tok !== radio.token) return;
          var p = siguientePieza(sec), pr = grabarPieza(p, function () { return tok === radio.token; });
          if (!pr) { radio.grabando = false; radio.enVivo = true; return; }
          pr.then(function (buf) {
            if (tok !== radio.token) return;                               /* cambiaste de sección o de modo: ya no sirve */
            radio.grabando = false; radio.lista = { buf: buf, p: p };
          }, function () { if (tok === radio.token) { radio.grabando = false; radio.enVivo = true; } });
        };
        if (window.requestIdleCallback) requestIdleCallback(armar, { timeout: 900 }); else setTimeout(armar, 60);
      }
      if (!radio.pieza && radio.lista && ahora >= radio.proxima) {
        var L = radio.lista; radio.lista = null;
        var src = r.ctx.createBufferSource(); src.buffer = L.buf; src.connect(r.entrada);
        var t0 = ahora + 0.08; src.start(t0);
        src.onended = function () { try { src.disconnect(); } catch (e) {} if (radio.fuente === src) radio.fuente = null; };
        radio.fuente = src; radio.pieza = L.p; radio.finPieza = t0 + L.buf.duration;
        mencionar(L.p);
      }
      if (radio.pieza && ahora > radio.finPieza) { radio.pieza = null; radio.fuente = null; radio.proxima = ahora + silencioMusica(); }
    }
    /* respaldo (navegadores sin OfflineAudioContext): nota por nota, como antes */
    function programarVivo(r) {
      var ctx = r.ctx, ahora = ctx.currentTime, hasta = ahora + (MOVIL_AUDIO ? 2.5 : 0.6);
      if (!radio.pieza) {
        if (ahora < radio.proxima) return;
        empezarPieza(ahora + 0.15);
        if (!radio.pieza) return;
        mencionar(radio.pieza);
      }
      var p = radio.pieza, base = (p.dig ? 0.05 : 0.065) * (p.gan || 1);
      while (radio.ev < p.ev.length) {
        var e = p.ev[radio.ev], te = radio.t0 + e.t * p.beat;
        if (te > hasta) break;
        if (te >= ahora - 0.05) tocar(r, Math.max(te, ahora), e.s, e.d * p.beat, base * e.v, p.instr, e.k);
        radio.ev++;
      }
      if (radio.ev >= p.ev.length && ahora > radio.t0 + p.largo) { radio.pieza = null; radio.proxima = ahora + silencioMusica(); }
    }
    /* BIBLIOTECA DE SONIDOS (solo ?debug=1): una pieza de muestra de cada instrumento, y «siguiente pieza ya» */
    if (/[?&]debug=1\b/.test(location.search)) (function () {
      var muestra = null;
      function oirPieza(p) {
        var n = Sonido.nucleo ? Sonido.nucleo() : null; if (!n) return null;
        var pr = grabarPieza(p); if (!pr) return null;
        var ctx = n.ctx, f = ctx.createBiquadFilter(), g = ctx.createGain(), vivo = true, src = null;
        f.type = p.dig ? 'lowpass' : 'bandpass'; f.frequency.value = p.dig ? 2600 : 1200; f.Q.value = p.dig ? 0.5 : 0.32;
        g.gain.value = 1.6; f.connect(g); g.connect(n.musica || n.destino);
        pr.then(function (buf) { if (!vivo) return; src = ctx.createBufferSource(); src.buffer = buf; src.connect(f); src.start(ctx.currentTime + 0.05); src.onended = function () { try { g.disconnect(); } catch (e) {} }; });
        var h = { parar: function () { vivo = false; try { if (src) src.stop(); } catch (e) {} try { g.disconnect(); } catch (e) {} } };
        if (muestra) muestra.parar(); muestra = h;
        return h;
      }
      function registrar() {
        var S = window.SONOTECA = window.SONOTECA || [], vistos = {};
        [false, true].forEach(function (dig) {
          for (var k = 0; k < 120; k++) {
            var p = componer(1 + (k % 3), 900 + k, dig, horaValle()), clave = (dig ? 'd' : 'a') + p.instr;
            if (vistos[clave]) continue; vistos[clave] = 1;
            (function (num, idx, d, instr) {
              S.push({ id: 'mus-' + clave, grupo: 'Música · radio de época (sala-habitada.js)', nombre: (d ? 'Digital' : 'Antiguo') + ' · ' + instr + ' (pieza de muestra)',
                tocar: function () { return oirPieza(componer(num, idx, d, horaValle())); } });
            })(1 + (k % 3), 900 + k, dig, p.instr);
          }
        });
        Object.keys(ESTILOS).forEach(function (e) {
          [false, true].forEach(function (d) {
            var Ef = ESTILOS[e];
            S.push({ id: 'mus-est-' + e + (d ? '-d' : '-a'), grupo: Ef.fiesta ? 'Música de días festivos (sala-habitada.js)' : 'Música por hora y clima (sala-habitada.js)',
              nombre: (Ef.fiesta ? Ef.por.replace(/^por (el |la |las |los )?/, '').replace(/^./, function (x) { return x.toUpperCase(); }) + ' · ' : '') + Ef.nombre + (Ef.receta ? ' (' + Ef.receta + ')' : '') + ' · ' + (d ? 'Digital' : 'Antiguo'),
              tocar: function () { return oirPieza(componer(1 + Math.floor(Math.random() * 4), Math.floor(Math.random() * 50), d, e)); } });
          });
        });
        S.push({ id: 'mus-crujido', grupo: 'Música · radio de época (sala-habitada.js)', nombre: 'Crujido del disco (8 s)', tocar: function () {
          var n = Sonido.nucleo ? Sonido.nucleo() : null; if (!n || !n.ruido) return; var ctx = n.ctx, src = ctx.createBufferSource(); src.buffer = n.ruido; src.loop = true;
          var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 2600; var g = ctx.createGain(); g.gain.value = 0.0001; src.connect(hp); hp.connect(g); g.connect(n.musica || n.destino); src.start();
          g.gain.setTargetAtTime(0.12, ctx.currentTime, 0.08);
          var fin = function () { try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.1); setTimeout(function () { try { src.stop(); g.disconnect(); } catch (e) {} }, 600); } catch (e) {} };
          var t = setTimeout(fin, 8000); return { parar: function () { clearTimeout(t); fin(); } };
        } });
        S.push({ id: 'hab-foco', grupo: 'Sala habitada (sala-habitada.js)', nombre: 'Foco de teatro que se enciende', tocar: function () { sonarFoco(); } });
        S.push({ id: 'mus-siguiente', grupo: 'Música · radio de época (sala-habitada.js)', nombre: '⏭ Pasar ya a la siguiente pieza del radio',
          tocar: function () { pararFuente(radio.nodo); radio.pieza = null; radio.proxima = 0; } });
      }
      setTimeout(function () { if (window.requestIdleCallback) requestIdleCallback(registrar, { timeout: 3000 }); else registrar(); }, 4000);
    })();
    var reloj = null;
    function revisarRadio(pj) {
      var n = Sonido.nucleo ? Sonido.nucleo() : null;
      var L = secciones(), cerca = null, dc = Infinity;
      /* (antes se callaba al abrir una ficha; ahora solo baja: el administrador de audio lo agacha si la ficha tiene voz o video) */
      if (n && activo('radioSecciones') && !Museo.enPortada) L.forEach(function (s) {
        var d = Math.hypot(s.voz.x - pj.x, s.voz.z - pj.z);
        if (d < dc) { dc = d; cerca = s; }
      });
      var oye = cerca ? Math.max(0, Math.min(1, 1 - (dc - 2.5 * K) / (5 * K))) : 0;
      /* SONIDO SIEMPRE: el radio de la sección más cercana nunca se calla del todo; lejos queda bajito */
      var pisoR = CONFIG.pisoRadio == null ? 0.3 : Math.max(0, Math.min(1, +CONFIG.pisoRadio || 0));
      if (cerca && pisoR) oye = Math.max(oye, Math.sqrt(pisoR));
      if (cerca && Museo.abierto) oye *= 0.85;
      if (oye > 0) {                              /* detrás de un muro se oye apagado (se revisa como mucho 1 vez por segundo) */
        var ahora = performance.now();
        if (ahora - radio.tMuro > 1000 || radio.muroSec !== cerca) {
          if (radio.muroSec !== cerca) radio.muroVotos = 0;
          radio.tMuro = ahora; radio.muroSec = cerca;
          var ax = pj.x, az = pj.z, ay = pj.y + 1.4 * K, sc = cerca;
          enOcio('muro', function () {
            if (radio.muroSec !== sc) return;
            /* SIN CORTES: antes UN solo rayo decidía; entre columnas y arcos a veces chocaba y a veces no, y la música
               se iba y volvía. Ahora son tres rayos (centro y a los lados) y manda la mayoría; además el cambio
               se confirma en dos revisiones seguidas antes de aplicarse */
            var lx = sc.voz.x - ax, lz = sc.voz.z - az, L = Math.hypot(lx, lz) || 1, nx = -lz / L * 0.6 * K, nz = lx / L * 0.6 * K, golpes = 0;
            if (muroEntre(ax, az, sc.voz.x, sc.voz.z, ay)) golpes++;
            if (muroEntre(ax + nx, az + nz, sc.voz.x + nx, sc.voz.z + nz, ay)) golpes++;
            if (muroEntre(ax - nx, az - nz, sc.voz.x - nx, sc.voz.z - nz, ay)) golpes++;
            var hay = golpes >= 2;
            if (hay === radio.muro) { radio.muroVotos = 0; return; }
            if (++radio.muroVotos >= 2) { radio.muro = hay; radio.muroVotos = 0; }
          });
        }
        /* el muro apaga un poco (no a un tercio) y el cambio es gradual, nunca de golpe */
        var metaMuro = radio.muro ? 0.85 : 1;   /* dic. 2026: la música es de toda la sala; el muro apenas la apaga */
        radio.muroK += (metaMuro - radio.muroK) * 0.35;
        oye *= radio.muroK;
        if (cerca && pisoR) oye = Math.max(oye, Math.sqrt(pisoR) * 0.8);   /* el piso de "sonido siempre" se respeta también tras un muro */
      }
      if (!n) {                                   /* sonido apagado: el radio se calla y deja de programar notas */
        if (reloj) { clearInterval(reloj); reloj = null; radio.pieza = null; radio.sec = null; pararFuente(radio.nodo); olvidarSiguiente(); }
        if (radio.nodo) { var sg = radio.nodo.salida.gain, ts = radio.nodo.ctx.currentTime; sg.cancelScheduledValues(ts); sg.setValueAtTime(sg.value, ts); sg.setTargetAtTime(0, ts, 0.03); crujidoOn(radio.nodo, false); }   /* se calla con fundido, no de golpe */
        return;
      }
      if (!radio.nodo && oye <= 0) return;
      var r = armarRadio(n);
      var volM = CONFIG.volumenMusica == null ? 2.2 : Math.max(0, +CONFIG.volumenMusica || 0);   /* la música se oía muy bajita */
      var t = r.ctx.currentTime, vol = oye * oye * 0.9 * volM;
      /* de qué lado está (izquierda / derecha según hacia dónde miras) */
      if (r.pan && cerca && Museo.escena && Museo.escena.camera) {
        Museo.escena.camera.getWorldDirection(V1);
        var dx = cerca.voz.x - pj.x, dz = cerca.voz.z - pj.z, L2 = Math.hypot(dx, dz) || 1;
        var lado = (V1.z * dx - V1.x * dz) / L2;                                   /* producto cruz: + derecha */
        var cuanto = Math.max(0, Math.min(1, 1 - (dc - 2.5 * K) / (5 * K))) * 0.6;   /* lejos: al centro, como banda sonora */
        r.pan.pan.setTargetAtTime(Math.max(-0.6, Math.min(0.6, -lado * cuanto)), t, 0.4);
      }
      r.salida.gain.setTargetAtTime(vol, t, 0.5);
      Museo.__radioOye = radio.pieza ? oye : 0;  /* el sonido de la sección baja cuando el radio suena cerca (en el silencio, no) */
      var dig = digital();
      if (oye > 0 && cerca) {
        if (radio.sec && radio.sec !== cerca && radio.modo === dig) {
          /* MÚSICA CONTINUA (dic. 2026): al pasar a otra sección la pieza que suena NO se corta (antes se callaba y
             empezaba otra); termina sola y la que sigue ya es de la sección nueva. Si estaba en silencio, empieza pronto. */
          radio.sec = cerca; olvidarSiguiente();
          if (!radio.pieza) radio.proxima = Math.min(radio.proxima, r.ctx.currentTime + 2.5);
        } else if (radio.sec !== cerca || radio.modo !== dig) {
          radio.sec = cerca; radio.modo = dig; radio.pieza = null; radio.proxima = r.ctx.currentTime + 1.2;   /* pieza nueva de esa sección en un momento */
          pararFuente(r); olvidarSiguiente();
          /* cambiar el tipo de filtro con sonido pasando truena: se baja un instante, se cambia y vuelve */
          (function (rr, d, v) {
            var ta = rr.ctx.currentTime; rr.salida.gain.cancelScheduledValues(ta); rr.salida.gain.setValueAtTime(rr.salida.gain.value, ta); rr.salida.gain.setTargetAtTime(0, ta, 0.015);
            setTimeout(function () {
              var tb = rr.ctx.currentTime; rr.filtro.type = d ? 'lowpass' : 'bandpass'; rr.filtro.frequency.setValueAtTime(d ? 2600 : 1200, tb); rr.filtro.Q.setValueAtTime(d ? 0.5 : 0.32, tb);
              rr.salida.gain.setTargetAtTime(v, tb, 0.08);
            }, 90);
          })(r, dig, vol);
        }
        crujidoOn(r, !dig && !!radio.pieza);             /* el disco cruje solo mientras suena una pieza (en el silencio, nada) */
        if (!reloj) { programar(); reloj = setInterval(programar, OFFLINE && !radio.enVivo ? 450 : 200); }
      } else if (reloj) {
        /* ya no se oye: se apaga todo (ningún nodo trabajando de lejos) */
        clearInterval(reloj); reloj = null; radio.pieza = null; radio.sec = null; pararFuente(r); olvidarSiguiente();
        setTimeout(function () { if (!reloj) crujidoOn(r, false); }, 1500);
      }
    }

    /* ------------------------------------------------------------------
       3. TU SOMBRA
       ------------------------------------------------------------------ */
    var sombra = null, sombraY = null, pisos = new Map();
    function crearSombra() {
      var cv = document.createElement('canvas'); cv.width = cv.height = 64;
      var c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 2, 32, 32, 31);
      g.addColorStop(0, 'rgba(0,0,0,0.75)'); g.addColorStop(0.45, 'rgba(0,0,0,0.42)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.fillRect(0, 0, 64, 64);
      var geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
      sombra = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: texturaCanvas(cv), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.38,
        polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })));
      sombra.renderOrder = 1; sombra.frustumCulled = false; sombra.visible = false; sombra.tRayo = 0;
      sombra.scale.set(1.25 * K, 1, 1.05 * K);
      raiz.add(sombra);
    }
    function revisarSombra(pj) {
      if (!sombra) return;
      var si = activo('sombraVisitante') && !Museo.enPortada;
      /* la altura del piso bajo ti (la usan también los visitantes): un rayo solo cada medio paso */
      /* se guarda por casillas (una vez medida, una casilla no vuelve a costar nada) y se mide
         como mucho un rayo por segundo aunque camines rápido */
      var cel = Math.round(pj.x / (1.5 * K)) + ':' + Math.round(pj.z / (1.5 * K));
      if (pisos.has(cel)) sombraY = pisos.get(cel);
      else if (performance.now() - sombra.tRayo > 1000) {
        sombra.tRayo = performance.now();
        var x = pj.x, z = pj.z, yo = pj.y;
        enOcio('piso', function () {
          var y = piso(x, z, yo);
          if (y != null) { sombraY = y; if (pisos.size > 600) pisos.clear(); pisos.set(cel, y); }
        });
      }
      sombra.visible = si && sombraY != null;
      sombra.material.opacity = digital() ? 0.32 : 0.38;
    }
    function cuadroSombra(pj, cam) {
      if (!sombra || !sombra.visible) return;
      cam.getWorldDirection(V1);
      sombra.position.set(pj.x - V1.x * 0.12 * K, sombraY + 0.012, pj.z - V1.z * 0.12 * K);   /* un poco atrás de los pies */
      sombra.rotation.y = Math.atan2(V1.x, V1.z);
    }

    /* ------------------------------------------------------------------
       4. FOCO DE TEATRO
       ------------------------------------------------------------------ */
    var foco = { capa: null, el: null, desde: 0, on: false, fx: -1, fy: -1, quietoDesde: 0 };
    function crearFoco() {
      foco.capa = document.createElement('div');
      foco.capa.className = 'mm-foco'; foco.capa.setAttribute('aria-hidden', 'true');
      document.body.appendChild(foco.capa);
    }
    function sonarFoco() {
      var n = Sonido.nucleo ? Sonido.nucleo() : null; if (!n) return;
      var ctx = n.ctx, t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = n.ruido;
      var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      src.connect(f); f.connect(g); g.connect(n.maestro); src.start(t, Math.random(), 0.14);       /* "clac" del reflector */
      var o = ctx.createOscillator(), go = ctx.createGain(); o.type = 'sine'; o.frequency.value = 110;   /* zumbido que se apaga */
      go.gain.setValueAtTime(0.0001, t + 0.05); go.gain.exponentialRampToValueAtTime(0.012, t + 0.12); go.gain.exponentialRampToValueAtTime(0.0001, t + 1.2);
      o.connect(go); go.connect(n.maestro); o.start(t + 0.05); o.stop(t + 1.3);
    }
    function revisarFoco(t, movido) {
      if (!foco.capa) return;
      var puede = activo('focoTeatro') && !quieto() && !sinAdornos() && !Museo.abierto && !Museo.enPortada && !Museo.enEntrada &&
        !html.classList.contains('mm-con-linterna') && !!(Museo.hover && Museo.hover.components && Museo.hover.components['obra-cuadro']);
      var el = puede ? Museo.hover : null;
      if (movido || el !== foco.el) {            /* te moviste o miras otra cosa: el foco se va y la cuenta empieza de nuevo */
        foco.el = el; foco.quietoDesde = t;
        if (foco.on) apagarFoco();
        return;
      }
      if (el && !foco.on && t - foco.quietoDesde > 2200) {
        foco.on = true; foco.fx = foco.fy = -1;
        moverFoco();
        foco.capa.classList.add('is-on');
        html.classList.add('mm-en-foco');
        sonarFoco();
      }
    }
    function apagarFoco() { foco.on = false; foco.capa.classList.remove('is-on'); html.classList.remove('mm-en-foco'); }
    function moverFoco() {
      if (!foco.on || !foco.el || !Museo.escena || !Museo.escena.camera) return;
      foco.el.object3D.getWorldPosition(V1); V1.project(Museo.escena.camera);
      var x = (V1.x * 0.5 + 0.5) * 100, y = (-V1.y * 0.5 + 0.5) * 100;
      if (Math.abs(x - foco.fx) > 0.3 || Math.abs(y - foco.fy) > 0.3) {
        foco.fx = x; foco.fy = y;
        foco.capa.style.setProperty('--fx', x.toFixed(1) + '%'); foco.capa.style.setProperty('--fy', y.toFixed(1) + '%');
      }
    }

    /* ------------------------------------------------------------------ */
    var pj = new THREE.Vector3(), ultX = 1e9, ultZ = 1e9, ultYaw = 1e9, ultRev = { x: 1e9, z: 1e9 };
    /* ------------------------------------------------------------------
       EFECTOS DE HOLOGRAMA (dic. 2026), solo en modo Digital:
       · chispas que suben dentro del cono de cada proyector y un zumbido suave cuando estás cerca;
       · LA FOTO COBRA VIDA: al detenerte frente a un retrato, la persona sale del cuadro hecha de partículas,
         dice una frase y regresa; en fotos de fiestas, bodas, mercados, procesiones… salen 2 o 3 siluetas que se mecen.
       Calidad alta: todo · media: menos partículas · baja: nada (lo de siempre). Todo es una o dos llamadas de dibujo.
       ------------------------------------------------------------------ */
    var efx = { nivel: 0, chispas: null, holo: [], foto: null, cool: 0, usadas: {}, dir: new THREE.Vector3(0, 0, -1), zumbido: null };
    var RE_ESCENA = /feria|boda|mercado|fiesta|baile|procesi|danza|desfile|kermes|carnaval|tianguis|peregrin|celebra/i;
    var RE_PERSONA = /retrato|señor|senor|señora|senora|\bdon\b|doña|dona\b|niñ|joven|muchach|abuel|mujer|hombre|familia|maestr|campesin|novia|novio|madre|padre|herman|retratad/i;
    function nivelEfx() {
      if (!digital() || quieto() || sinAdornos() || CONFIG.efectosHolograma === false) return 0;
      var G = S3D.Gama; if (!G) return 1;
      return G.alMenos('alta') ? 2 : G.alMenos('media') ? 1 : 0;
    }
    function texPunto() {
      var cv = document.createElement('canvas'); cv.width = cv.height = 32;
      var c = cv.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = g; c.fillRect(0, 0, 32, 32); return texturaCanvas(cv);
    }
    function nubePuntos(n, tam, nombre) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage));
      g.setDrawRange(0, 0);
      efx.tex = efx.tex || texPunto();
      var m = new THREE.Points(g, new THREE.PointsMaterial({ size: tam, map: efx.tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false, sizeAttenuation: true }));
      m.frustumCulled = false; m.renderOrder = 5; m.name = nombre; sinRaycast(m); m.visible = false; raiz.add(m);
      return m;
    }
    /* chispas en los conos: se llama al final de cuadroVisitantes con los proyectores encendidos */
    function cuadroChispas(np, dt) {
      var nv = efx.nivel, por = nv === 2 ? 10 : nv === 1 ? 5 : 0;
      if (!por || !np || CONFIG.particulasHolograma === false) { if (efx.chispas) efx.chispas.visible = false; return false; }
      if (!efx.chispas) efx.chispas = nubePuntos(MAXV * 10, 0.05 * K, 'holograma-chispas');
      var P = efx.chispas.geometry.attributes.position.array, C = efx.chispas.geometry.attributes.color.array, t = uniVis.uT.value, k = 0;
      for (var j = 0; j < np; j++) {
        var h = efx.holo[j]; if (!h || h.ap < 0.02) continue;
        for (var q = 0; q < por; q++) {
          var s1 = azar(j * 31 + q * 7.3), s2 = azar(j * 17 + q * 3.1 + 5), s3 = azar(q * 11.7 + j);
          var ph = (s1 + t * (0.18 + 0.12 * s2)) % 1, y = ph * 1.85 * K, r = (0.1 + 0.25 * s3) * K * (1 - ph * 0.25), a = s2 * 6.2832 + t * (0.5 + s1);
          /* mientras el holograma se arma, una franja brillante sube con él */
          var arma = h.arm < 1 ? Math.max(0, 1 - Math.abs(ph - h.arm) * 6) * 1.5 : 0;
          var b = h.ap * (Math.sin(ph * Math.PI) * 0.55 + arma) * (0.6 + 0.4 * Math.sin(t * 7 + q));
          P[k * 3] = h.x + Math.cos(a) * r; P[k * 3 + 1] = h.y + y; P[k * 3 + 2] = h.z + Math.sin(a) * r;
          C[k * 3] = 0.45 * b; C[k * 3 + 1] = 0.95 * b; C[k * 3 + 2] = 0.9 * b; k++;
        }
      }
      var G = efx.chispas.geometry; G.setDrawRange(0, k); G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true;
      efx.chispas.visible = k > 0;
      return k > 0;
    }
    /* zumbido suave cerca de los hologramas (dos osciladores muy bajos, filtrados) */
    function revisarZumbido(p) {
      var dmin = Infinity;
      if (efx.nivel && CONFIG.zumbidoHolograma !== false) (vis.activos || []).forEach(function (l) { if (l.a > 0.3) { var d = Math.hypot(l.x - p.x, l.z - p.z); if (d < dmin) dmin = d; } });
      var meta = dmin < 5 * K ? 0.014 * (1 - dmin / (5 * K)) : 0;
      var n = Sonido.nucleo ? Sonido.nucleo() : null;
      if (!n || !n.ctx || n.ctx.state !== 'running') return;
      if (!efx.zumbido) {
        if (!meta) return;
        var ctx = n.ctx, g = ctx.createGain(), f = ctx.createBiquadFilter(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), lfo = ctx.createOscillator(), lg = ctx.createGain();
        g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.7;
        o1.type = 'sine'; o1.frequency.value = 110; o2.type = 'triangle'; o2.frequency.value = 220.7;
        lfo.frequency.value = 0.31; lg.gain.value = 18; lfo.connect(lg); lg.connect(f.frequency);
        o1.connect(f); o2.connect(f); f.connect(g); g.connect(n.destino || ctx.destination);
        o1.start(); o2.start(); lfo.start();
        efx.zumbido = { g: g, o: [o1, o2, lfo], ctx: ctx, mudo: 0 };
      }
      var Z = efx.zumbido; Z.g.gain.setTargetAtTime(meta, Z.ctx.currentTime, 0.4);
      if (!meta) { if (!Z.mudo) Z.mudo = performance.now(); else if (performance.now() - Z.mudo > 8000) { Z.o.forEach(function (o) { try { o.stop(); } catch (e) {} }); try { Z.g.disconnect(); } catch (e) {} efx.zumbido = null; } }
      else Z.mudo = 0;
    }
    /* ---- la foto cobra vida ---- */
    function silueta(n, alto, out, x0) {
      /* puntos sobre la silueta de una persona de pie (en metros; y desde el piso) */
      var k = 0, h = alto / 1.65, guard = 0;
      while (k < n && guard++ < n * 30) {
        var x = (Math.random() - 0.5) * 0.6, y = Math.random() * 1.7, ok = false;
        if (Math.hypot(x, (y - 1.55) * 0.9) < 0.11) ok = true;                                   /* cabeza */
        else if (y > 0.85 && y < 1.42 && Math.abs(x) < 0.17 + (y - 0.85) * 0.09) ok = true;      /* torso */
        else if (y > 0.82 && y < 1.38 && Math.abs(Math.abs(x) - 0.25) < 0.04) ok = true;         /* brazos */
        else if (y < 0.86 && Math.abs(Math.abs(x) - 0.085) < 0.065) ok = true;                   /* piernas */
        if (ok) { out.push([x * h + x0, y * h]); k++; }
      }
    }
    function textoObra(it) { return String((it && (it.titulo || it.nombre)) || '') + ' ' + String((it && (it.descripcion || it.desc || it.texto)) || ''); }
    function buscarFoto(p) {
      var mejor = null, obras = Museo.obras || [];
      for (var i = 0; i < obras.length; i++) {
        var el = obras[i], O = el && el.__obra; if (!O || !el.object3D || efx.usadas[O.indice]) continue;
        if (O.tipoReal && !/cuadro|foto|marco|pared/i.test(O.tipoReal)) continue;
        el.object3D.getWorldPosition(V1);
        var dx = V1.x - p.x, dz = V1.z - p.z, d = Math.hypot(dx, dz);
        if (d > 3.4 * K || d < 1.1 * K) continue;
        if ((dx * efx.dir.x + dz * efx.dir.z) / d < 0.82) continue;                    /* la estás viendo */
        var txt = textoObra(O.item), modo = RE_ESCENA.test(txt) ? 'escena' : RE_PERSONA.test(txt) ? 'persona' : '';
        if (!modo) continue;
        if (!mejor || d < mejor.d) mejor = { el: el, O: O, d: d, modo: modo };
      }
      return mejor;
    }
    function lanzarFoto(c, p) {
      var el = c.el, caja = new THREE.Box3().setFromObject(el.object3D); if (caja.isEmpty()) return false;
      var cen = caja.getCenter(new THREE.Vector3()), n = new THREE.Vector3();
      el.object3D.getWorldDirection(n); n.y = 0; if (n.lengthSq() < 1e-4) return false; n.normalize();
      if ((p.x - cen.x) * n.x + (p.z - cen.z) * n.z < 0) n.negate();               /* hacia ti */
      var rx = n.z, rz = -n.x, tam = caja.getSize(new THREE.Vector3()), ancho = Math.max(0.3 * K, Math.abs(tam.x * rx) + Math.abs(tam.z * rz)), alto = Math.max(0.3 * K, tam.y);
      var bx = cen.x + n.x * 1.25 * K, bz = cen.z + n.z * 1.25 * K, suelo = p.y;
      if (muroEntre(cen.x, cen.z, bx, bz, suelo + 1.0 * K) || muroEntre(bx, bz, p.x, p.z, suelo + 1.0 * K)) return false;   /* nada en medio */
      var nv = efx.nivel, N = c.modo === 'escena' ? (nv === 2 ? 420 : 210) : (nv === 2 ? 320 : 160);
      if (!efx.foto) efx.foto = { pts: nubePuntos(420, 0.045 * K, 'foto-que-revive') };
      var F = efx.foto, dest = [];
      if (c.modo === 'escena') { var alts = [1.62, 1.1, 1.55]; [-0.72, 0, 0.72].forEach(function (x0, i) { silueta(Math.floor(N / 3), alts[i], dest, x0); }); }
      else silueta(N, 1.62, dest, 0);
      F.src = []; F.dst = []; F.fase = 0; F.t = 0; F.modo = c.modo; F.n = dest.length; F.dicho = false; F.obra = c.O;
      for (var i = 0; i < dest.length; i++) {
        var u = Math.random() - 0.5, v = Math.random() - 0.5;
        F.src.push([cen.x + rx * u * ancho, cen.y + v * alto, cen.z + rz * u * ancho]);
        var d = dest[i]; F.dst.push([bx + rx * d[0] * K, suelo + d[1] * K, bz + rz * d[0] * K, d[0]]);
      }
      F.cen = cen; F.base = { x: bx, y: suelo, z: bz }; F.rx = rx; F.rz = rz; F.pts.visible = true;
      efx.usadas[c.O.indice] = 1; efx.cool = performance.now() + (nv === 2 ? 70000 : 120000);
      return true;
    }
    function cuadroFoto(dt) {
      var F = efx.foto; if (!F || !F.pts.visible) return false;
      F.t += dt / 1000;
      var IDA = 1.6, QUIETO = F.modo === 'escena' ? 6 : 5, VUELTA = 1.4, T = F.t, t = uniVis.uT.value;
      var P = F.pts.geometry.attributes.position.array, C = F.pts.geometry.attributes.color.array;
      if (T > IDA && !F.dicho) {
        F.dicho = true;
        var it = F.obra && F.obra.item, anio = anioDe((it && (it.anio || it.fecha || it.year)) || textoObra(it)), tit = String((it && (it.titulo || it.nombre)) || '').trim();
        var txt = F.modo === 'escena' ? ('Así se vivía' + (tit ? ': ' + tit : '') + (anio ? ', ' + anio : '') + '.')
          : (['Esta foto guarda un pedacito de mi vida.', 'Me tomaron esta foto' + (anio ? ' en ' + anio : ' hace mucho') + '. ¿Me reconoces?', 'Aquí sigo, en la memoria del valle.'][Math.floor(Math.random() * 3)]);
        try { var SV = S3D.SalaViva; if (SV && SV.decir) SV.decir({ x: F.base.x, y: F.base.y, z: F.base.z, a: 1 }, txt, F.modo === 'escena' ? 'La foto revive' : 'Desde la foto', 1.9); } catch (e) {}
      }
      for (var i = 0; i < F.n; i++) {
        var s = F.src[i], d = F.dst[i], r = azar(i * 1.37), u, x, y, z, b;
        var sway = F.modo === 'escena' ? Math.sin(t * 1.4 + Math.floor((d[3] + 1.2) / 0.72) * 1.7) * 0.06 * K * (d[1] - F.base.y) / (1.6 * K) : 0;
        var dx = d[0] + sway * (F.rx || 0), dz2 = d[2] + sway * (F.rz || 0);
        if (T < IDA) {                                                        /* salen del cuadro en remolino */
          u = Math.min(1, Math.max(0, (T - r * 0.5) / (IDA - 0.5))); u = u * u * (3 - 2 * u);
          var arco = Math.sin(u * Math.PI) * 0.35 * K, gi = (1 - u) * 6.2832 * r;
          x = s[0] + (dx - s[0]) * u + Math.cos(gi + t) * arco * 0.4; y = s[1] + (d[1] - s[1]) * u + arco * 0.5; z = s[2] + (dz2 - s[2]) * u + Math.sin(gi + t) * arco * 0.4;
          b = 0.35 + 0.65 * u;
        } else if (T < IDA + QUIETO) {                                        /* la persona (o la escena) frente a ti */
          var tw = Math.sin(t * 9 + i) * 0.006 * K;
          x = dx + tw; y = d[1] + Math.sin(t * 2 + i * 0.3) * 0.004 * K; z = dz2 + tw;
          b = 0.8 + 0.2 * Math.sin(t * 6 + i * 2.1);
        } else {                                                              /* y regresan a la foto */
          u = Math.min(1, Math.max(0, (T - IDA - QUIETO - r * 0.4) / (VUELTA - 0.4))); u = u * u;
          x = dx + (s[0] - dx) * u; y = d[1] + (s[1] - d[1]) * u + Math.sin(u * Math.PI) * 0.25 * K; z = dz2 + (s[2] - dz2) * u;
          b = 1 - u * 0.8;
        }
        P[i * 3] = x; P[i * 3 + 1] = y; P[i * 3 + 2] = z;
        C[i * 3] = 0.5 * b; C[i * 3 + 1] = 0.95 * b; C[i * 3 + 2] = 0.95 * b;
      }
      var G = F.pts.geometry; G.setDrawRange(0, F.n); G.attributes.position.needsUpdate = true; G.attributes.color.needsUpdate = true;
      if (T > IDA + QUIETO + VUELTA) { F.pts.visible = false; G.setDrawRange(0, 0); }
      return true;
    }
    function revisarEfx(p) {
      efx.nivel = nivelEfx();
      try { revisarZumbido(p); } catch (e) {}
      if (!efx.nivel) { if (efx.foto) efx.foto.pts.visible = false; if (efx.chispas) efx.chispas.visible = false; return; }
      if (CONFIG.holoDelCuadro === false || (efx.foto && efx.foto.pts.visible) || performance.now() < efx.cool || Museo.abierto || Museo.enPortada) return;
      var c = buscarFoto(p); if (!c) return;
      if (c.modo === 'escena' && CONFIG.holoEscena === false) return;
      if (!efx.mira || efx.mira.el !== c.el) { efx.mira = { el: c.el, t: performance.now() }; return; }
      if (performance.now() - efx.mira.t < 1600) return;                 /* te detuviste a verla un momento */
      efx.mira = null;
      if (lanzarFoto(c, p)) vis.anima = true;
    }
    function posJugador() {
      if (!jugador) return null;
      jugador.object3D.getWorldPosition(pj);
      return pj;
    }
    return {
      iniciar: function (esc) {
        if (listo) return;
        escena = esc; jugador = document.getElementById('player');
        if (!escena || !escena.object3D || !jugador) return;
        var c = jugador.getAttribute('caminante');
        K = Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6);
        raiz = new THREE.Group(); raiz.name = 'sala-habitada'; escena.object3D.add(raiz);
        try { crearMallaVisitantes(); } catch (e) { console.warn('[Sala 3D] Visitantes no disponibles:', e); }
        try { crearSombra(); } catch (e) {}
        try { crearFoco(); } catch (e) {}
        modo = digital() ? 'd' : 'a';
        listo = true;
      },
      /* cada cuadro: solo trabaja si te moviste o si algo se está fundiendo */
      cuadro: function (dt, cam) {
        if (!listo || !cam) return false;
        var p = posJugador(); if (!p) return false;
        var movido = Math.abs(p.x - ultX) > 0.005 || Math.abs(p.z - ultZ) > 0.005;
        if (movido) { ultX = p.x; ultZ = p.z; }
        var anima = false;
        if (cuadroVisitantes(p, dt || 16, movido)) anima = true;
        if (cuadroLuz(dt || 16)) anima = true;
        cam.getWorldDirection(efx.dir);
        if (efx.foto && efx.foto.pts.visible && cuadroFoto(dt || 16)) anima = true;
        cuadroSombra(p, cam);
        if (foco.on) {
          cam.getWorldDirection(V2); var yaw = Math.atan2(V2.x, V2.z) + V2.y;
          if (Math.abs(yaw - ultYaw) > 0.002) { ultYaw = yaw; moverFoco(); }
        }
        return anima;
      },
      /* para "un visitante recuerda": quiénes se ven ahora (posición, transparencia, obra que miran) */
      /* qué música toca ahora (estilo por hora y clima) y la lista de estilos */
      musica: function () { var e = estiloMusica(); return { estilo: e, nombre: ESTILOS[e].nombre, sonando: radio.pieza ? radio.pieza.nombre : null }; },
      estilosMusica: function () { return Object.keys(ESTILOS).map(function (k) { return { id: k, nombre: ESTILOS[k].nombre }; }); },
      visitantes: function () { return (vis.activos || []).filter(function (l) { return l.a > 0.55 && l.ok && !l.anda; }); },
      /* dic. 2026: ¿se para (o va a pararse) un visitante cerca de ahí? · dónde están los que se ven ahora */
      ocupado: function (x, z, r) { return (vis.lugares || []).some(function (l) { return (l.ok && Math.hypot(l.x - x, l.z - z) < (r || 1.5 * K)) || (l.destino && Math.hypot(l.destino.x - x, l.destino.z - z) < (r || 1.5 * K)); }); },
      posiciones: function () { return (vis.activos || []).filter(function (l) { return l.a > 0.2; }).map(function (l) { return { x: l.x, z: l.z }; }); },
      /* dic. 2026: mientras recuerda en voz alta, te mira y señala la foto (ms: cuánto dura el globo) */
      hablar: function (l, ms) { if (l) { l.hablaHasta = performance.now() + (ms || 6000); vis.anima = true; } },
      /* ¿hay muro entre dos puntos? (para que los globos de diálogo no se vean a través de las paredes) */
      muroEntre: function (ax, az, bx, bz, y) { return listo ? !!muroEntre(ax, az, bx, bz, y) : false; },
      escala: function () { return K; },
      /* unas 3 veces por segundo */
      revisar: function (t) {
        if (!listo) return;
        var p = posJugador(); if (!p) return;
        var m = digital() ? 'd' : 'a';
        if (m !== modo) { modo = m; try { colorearVisitantes(); } catch (e) {} radio.sec = null; }
        var movido = Math.hypot(p.x - ultRev.x, p.z - ultRev.z) > 0.04 * K;
        ultRev.x = p.x; ultRev.z = p.z;
        try { revisarSombra(p); } catch (e) {}
        try { revisarVisitantes(p); } catch (e) {}
        var s = seccionDe(p);
        if (s !== secActual) secActual = s;
        try { revisarLuz(secActual); } catch (e) {}
        try { revisarRadio(p); } catch (e) {}
        try { revisarFoco(t, movido); } catch (e) {}
        try { revisarEfx(p); } catch (e) {}
      }
    };
  })(); S3D.Habitada = Habitada;
});