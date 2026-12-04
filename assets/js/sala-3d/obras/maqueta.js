/* obras/maqueta.js
   MAQUETA EN EL EMPTY "Punto_maqueta" DEL EDIFICIO
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 24394–29046).
   Comparte con otros archivos: Maqueta.
   Usa de otros archivos: actividad, limpiarTexto, urlLigera, numeroSala, mostrarObjetivo, mostrarAviso, conViento, claveNombre, sinAcentos, placaDeNombre, pausarRender, pocoMovimiento, pausarJugador, abrirModal, CONFIG, DEPURAR, FUENTES, ESTA_TACTIL, Museo, Sonido, ICONOS_AVISO, ETIQUETAS_AVISO, Notif, Progreso, MAQUETAS_GUIA, Guia, Voz.
   Se leen siempre al día desde S3D: A11Y, MODO, RECURSOS.
*/
SalaPartes.parte('obras/maqueta', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto, urlLigera = S3D.urlLigera,
      numeroSala = S3D.numeroSala, mostrarObjetivo = S3D.mostrarObjetivo, mostrarAviso = S3D.mostrarAviso,
      conViento = S3D.conViento, claveNombre = S3D.claveNombre, sinAcentos = S3D.sinAcentos,
      placaDeNombre = S3D.placaDeNombre, pausarRender = S3D.pausarRender,
      pocoMovimiento = S3D.pocoMovimiento, pausarJugador = S3D.pausarJugador, abrirModal = S3D.abrirModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL,
      Museo = S3D.Museo, Sonido = S3D.Sonido, ICONOS_AVISO = S3D.ICONOS_AVISO,
      ETIQUETAS_AVISO = S3D.ETIQUETAS_AVISO, Notif = S3D.Notif, Progreso = S3D.Progreso,
      MAQUETAS_GUIA = S3D.MAQUETAS_GUIA, Guia = S3D.Guia, Voz = S3D.Voz;

  /* ======================================================================
     MAQUETA EN EL EMPTY "Punto_maqueta" DEL EDIFICIO
     Si el .glb de la sala trae un empty llamado "Punto_maqueta" y la sala tiene
     "maqueta" en data.js, aquí se arma una maqueta 3D hecha con código (no hace
     falta ningún archivo). Usa el empty igual que los cuadros: Display Size 1 =
     cubo de -1 a 1, así que mide 2 × su escala. La maqueta se acomoda sola en
     ese espacio: toma el ancho y el largo del empty, se asienta sobre la vitrina
     que haya debajo y no pasa de su altura.

     Temas disponibles (data.js → maqueta: { tema: "salud", … }):
       · "actualidad": el pueblo del valle HOY (avenida pavimentada, postes de luz, casas de block con tinaco,
         autos, la combi y motos) con las mismas cuatro áreas como son ahora: DOCTORAS Y ENFERMERAS en el
         centro de salud con su ambulancia, EMPRESARIAS Y COMERCIANTES en la plaza de locales y el tianguis,
         MAESTRAS DE PRIMARIA Y SECUNDARIA en los honores a la bandera, y COORDINADORAS Y
         CATEQUISTAS en la parroquia preparando la fiesta patronal. De noche, la enfermera entra a su turno.
       · "salud": un pueblo del Valle de Teotihuacán (1905–1990) con su calle principal, la
         plaza con la capilla, el tianguis (yerbera y ollera), el pozo y niños jugando. En sus
         solares, cada una con su letrero pintado a mano, están la PARTERA, la SOBADORA, la
         HUESERA: las tres destacan (más grandes, con canas y un
         anillo de luz dorada a sus pies) y visten como entonces (enagua con orilla bordada,
         blusa de manta, rebozo con rayas y barbas, trenzas con listones, pies descalzos).
       · "comercio": otro pueblo del valle con la vía y la estación del tren, y las seis formas en que
         las mujeres vendían, cada una con su letrero: la TIENDA de abarrotes, la vendedora del TREN,
         la TIENDITA en casa, el TRUEQUE, el TIANGUIS y el MOLINO de nixtamal. El tren entra, se para
         en la estación y sigue; de noche la atolera sale con su farol a esperar el tren.
       · "iglesia": un pueblo grande alrededor de su parroquia (hecha a partir de la Parroquia de la Santa
         Cruz de Tecámac: fachada crema, portada de cantera rosa, torre de tres cuerpos), con la nave en
         corte para ver las BANCAS DE MADERA, el atrio con su cruz atrial y sus cipreses, la plaza con su
         kiosco, la CATEQUISTA en el atrio, la CATEQUESIS EN LOS HOGARES (de casa en casa y en casa de una vecina) y las
         SEÑORAS DEL ROSARIO con la Virgen peregrina.
       · "educacion": el pueblo donde se aprendía: EN CASA (la mamá enseña a leer bajo la ramada), la
         MAESTRA DE SECUNDARIA (con sus alumnos en la cancha de la secundaria de los años 60–80), la
         MAESTRA DE PRIMARIA (la clase dentro del salón, con los niños sentados en sus bancas) y la
         MAESTRA RURAL que llega de pueblo en pueblo con su burro cargado de libros.
     Varias maquetas en una sala: data.js → maquetas: [ { tema: "salud", … }, { tema: "comercio", … } ]
     La 1.ª va en el empty "Punto_maqueta", la 2.ª en "Punto_maqueta2" (o "Punto_maqueta.001", como
     lo nombra Blender al duplicarlo), etc. O se escribe el nombre exacto: { punto: "Punto_maqueta_comercio" }.
     Lo que no se mueve se junta en UNA sola pieza (un solo dibujo para la tarjeta de video);
     aparte van las piezas con vida (gente que camina, sanadoras trabajando, animales, pájaros,
     ropa al viento, la campana), el humo, el fuego, la pelota, los anillos, los letreros y la cédula.
     Al acercarse sale un aviso y con "Ver de cerca" (o la tecla Z) se abre la maqueta en grande.
     ====================================================================== */
  var Maqueta = (function () {
    /* ---------- números al azar, pero siempre los mismos (la maqueta no cambia entre visitas) ---------- */
    var semilla = 7;
    function azar() { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
    function entre(a, b) { return a + (b - a) * azar(); }

    /* ---------- matrices sencillas (columna mayor, como THREE) ---------- */
    function identidad() { return [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; }
    function multiplicar(a, b) {
      var r = new Array(16);
      for (var c = 0; c < 4; c++) for (var f = 0; f < 4; f++) {
        r[c * 4 + f] = a[f] * b[c * 4] + a[4 + f] * b[c * 4 + 1] + a[8 + f] * b[c * 4 + 2] + a[12 + f] * b[c * 4 + 3];
      }
      return r;
    }
    function aplicar(m, x, y, z) {
      return [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];
    }


    /* CARAS ENCIMADAS ("z-fighting"): dos caras en el mismo plano y mirando al mismo lado parpadean
       porque la tarjeta de video no sabe cuál va enfrente. Aquí se encuentran y la que se dibujó después
       (la que va encima: un camino sobre la tierra, una mancha sobre un muro) se separa un pelito hacia
       afuera. No cambia nada a la vista; solo deja de parpadear. Devuelve cuántas caras movió. */
    function desempalmar(pos, eps) {
      eps = eps || 0.0025;
      var n = pos.length / 9, cubetas = {}, movidas = 0, Q = 0.004;
      for (var t = 0; t < n; t++) {
        var i = t * 9;
        var ax = pos[i], ay = pos[i + 1], az = pos[i + 2], ux = pos[i + 3] - ax, uy = pos[i + 4] - ay, uz = pos[i + 5] - az, vx = pos[i + 6] - ax, vy = pos[i + 7] - ay, vz = pos[i + 8] - az;
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (!(L > 1e-10)) continue;
        nx /= L; ny /= L; nz /= L;
        var d = nx * ax + ny * ay + nz * az, kn = Math.round(nx * 60) + ',' + Math.round(ny * 60) + ',' + Math.round(nz * 60), kd = Math.round(d / Q);
        /* ejes del plano para comparar en 2D */
        var ex, ey, ez; if (Math.abs(ny) < 0.9) { ex = -nz; ey = 0; ez = nx; } else { ex = 1; ey = 0; ez = 0; }
        var el = Math.sqrt(ex * ex + ey * ey + ez * ez); ex /= el; ey /= el; ez /= el;
        var fx = ny * ez - nz * ey, fy = nz * ex - nx * ez, fz = nx * ey - ny * ex;
        var p2 = [];
        for (var k = 0; k < 3; k++) { var px = pos[i + k * 3], py = pos[i + k * 3 + 1], pz = pos[i + k * 3 + 2]; p2.push(px * ex + py * ey + pz * ez, px * fx + py * fy + pz * fz); }
        var cap = 0;
        for (var dd = -1; dd <= 1; dd++) {
          var lista = cubetas[kn + '|' + (kd + dd)]; if (!lista) continue;
          for (var j = 0; j < lista.length; j++) { var o = lista[j]; if (Math.abs(o.d - d) < Q * 1.5 && o.capa >= cap && encimados(p2, o.p2)) cap = o.capa + 1; }
        }
        if (cap) {
          var sube = cap * eps;
          for (var k2 = 0; k2 < 3; k2++) { pos[i + k2 * 3] += nx * sube; pos[i + k2 * 3 + 1] += ny * sube; pos[i + k2 * 3 + 2] += nz * sube; }
          movidas++;
        }
        var clave = kn + '|' + kd; (cubetas[clave] || (cubetas[clave] = [])).push({ d: d, p2: p2, capa: cap });
      }
      return movidas;
    }
    /* ¿se enciman de verdad dos triángulos en 2D? (no basta con tocarse en una orilla) */
    function encimados(a, b) {
      if (Math.max(a[0], a[2], a[4]) <= Math.min(b[0], b[2], b[4]) + 1e-5 || Math.max(b[0], b[2], b[4]) <= Math.min(a[0], a[2], a[4]) + 1e-5 ||
          Math.max(a[1], a[3], a[5]) <= Math.min(b[1], b[3], b[5]) + 1e-5 || Math.max(b[1], b[3], b[5]) <= Math.min(a[1], a[3], a[5]) + 1e-5) return false;
      var tris = [a, b];
      for (var q = 0; q < 2; q++) {
        var T = tris[q];
        for (var e = 0; e < 3; e++) {
          var x1 = T[e * 2], y1 = T[e * 2 + 1], x2 = T[((e + 1) % 3) * 2], y2 = T[((e + 1) % 3) * 2 + 1], axx = -(y2 - y1), ayy = x2 - x1, l = Math.sqrt(axx * axx + ayy * ayy);
          if (l < 1e-12) continue; axx /= l; ayy /= l;
          var minA = Infinity, maxA = -Infinity, minB = Infinity, maxB = -Infinity;
          for (var k = 0; k < 3; k++) { var pa = a[k * 2] * axx + a[k * 2 + 1] * ayy, pb = b[k * 2] * axx + b[k * 2 + 1] * ayy; if (pa < minA) minA = pa; if (pa > maxA) maxA = pa; if (pb < minB) minB = pb; if (pb > maxB) maxB = pb; }
          if (maxA <= minB + 1e-5 || maxB <= minA + 1e-5) return false;
        }
      }
      return true;
    }

    /* ---------- constructor: guarda triángulos con su color ---------- */
    function Constructor() {
      this.pos = []; this.col = []; this.pila = []; this.m = identidad();
    }
    Constructor.prototype = {
      guardar: function () { this.pila.push(this.m.slice()); return this; },
      soltar: function () { this.m = this.pila.pop(); return this; },
      mover: function (x, y, z) { this.m = multiplicar(this.m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]); return this; },
      escalar: function (x, y, z) { this.m = multiplicar(this.m, [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]); return this; },
      girarY: function (a) { var c = Math.cos(a), s = Math.sin(a); this.m = multiplicar(this.m, [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); return this; },
      girarX: function (a) { var c = Math.cos(a), s = Math.sin(a); this.m = multiplicar(this.m, [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); return this; },
      girarZ: function (a) { var c = Math.cos(a), s = Math.sin(a); this.m = multiplicar(this.m, [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); return this; },
      /* un triángulo; "centro" sirve para voltearlo hacia afuera si quedó al revés */
      tri: function (a, b, c, color, centro) {
        var A = aplicar(this.m, a[0], a[1], a[2]), B = aplicar(this.m, b[0], b[1], b[2]), C = aplicar(this.m, c[0], c[1], c[2]);
        if (centro) {
          var O = aplicar(this.m, centro[0], centro[1], centro[2]);
          var ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
          var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          var gx = (A[0] + B[0] + C[0]) / 3 - O[0], gy = (A[1] + B[1] + C[1]) / 3 - O[1], gz = (A[2] + B[2] + C[2]) / 3 - O[2];
          if (nx * gx + ny * gy + nz * gz < 0) { var t = B; B = C; C = t; }
        }
        /* cada cara con un tono apenas distinto: se ve pintada a mano */
        var k = 1 + (azar() - 0.5) * 0.09;
        this.pos.push(A[0], A[1], A[2], B[0], B[1], B[2], C[0], C[1], C[2]);
        for (var i = 0; i < 3; i++) this.col.push(Math.min(1, color[0] * k), Math.min(1, color[1] * k), Math.min(1, color[2] * k));
      },
      cuad: function (a, b, c, d, color, centro) { this.tri(a, b, c, color, centro); this.tri(a, c, d, color, centro); },
      /* caja centrada en el origen */
      caja: function (w, h, d, color) {
        var x = w / 2, y = h / 2, z = d / 2, o = [0, 0, 0];
        var v = [[-x, -y, -z], [x, -y, -z], [x, y, -z], [-x, y, -z], [-x, -y, z], [x, -y, z], [x, y, z], [-x, y, z]];
        var caras = [[0, 1, 2, 3], [5, 4, 7, 6], [4, 0, 3, 7], [1, 5, 6, 2], [3, 2, 6, 7], [4, 5, 1, 0]];
        for (var i = 0; i < 6; i++) { var f = caras[i]; this.cuad(v[f[0]], v[f[1]], v[f[2]], v[f[3]], color, o); }
        return this;
      },
      /* cilindro o cono (rArriba 0) a lo largo de Y, centrado */
      cilindro: function (rArriba, rAbajo, h, lados, color, sinTapas) {
        var y0 = -h / 2, y1 = h / 2, o = [0, 0, 0];
        for (var i = 0; i < lados; i++) {
          var a0 = i / lados * Math.PI * 2, a1 = (i + 1) / lados * Math.PI * 2;
          var c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
          var b0 = [c0 * rAbajo, y0, s0 * rAbajo], b1 = [c1 * rAbajo, y0, s1 * rAbajo];
          var t0 = [c0 * rArriba, y1, s0 * rArriba], t1 = [c1 * rArriba, y1, s1 * rArriba];
          if (rArriba > 0) this.cuad(b0, b1, t1, t0, color, o); else this.tri(b0, b1, [0, y1, 0], color, o);
          if (!sinTapas) {
            this.tri([0, y0, 0], b1, b0, color, [0, y1, 0]);
            if (rArriba > 0) this.tri([0, y1, 0], t0, t1, color, [0, y0, 0]);
          }
        }
        return this;
      },
      /* esfera de pocas caras; "media" = solo la mitad de arriba (cúpula) */
      esfera: function (r, lados, anillos, color, media) {
        var o = [0, 0, 0], fin = media ? anillos / 2 : anillos;
        for (var j = 0; j < fin; j++) {
          var p0 = Math.PI / 2 - j / anillos * Math.PI, p1 = Math.PI / 2 - (j + 1) / anillos * Math.PI;
          for (var i = 0; i < lados; i++) {
            var a0 = i / lados * Math.PI * 2, a1 = (i + 1) / lados * Math.PI * 2;
            var P = function (p, a) { return [Math.cos(p) * Math.cos(a) * r, Math.sin(p) * r, Math.cos(p) * Math.sin(a) * r]; };
            var A = P(p0, a0), B = P(p0, a1), C = P(p1, a1), D = P(p1, a0);
            if (j === 0) this.tri(A, C, D, color, o);
            else if (j === anillos - 1) this.tri(A, B, C, color, o);
            else this.cuad(A, B, C, D, color, o);
          }
        }
        if (media) for (var k = 0; k < lados; k++) {
          var q0 = k / lados * Math.PI * 2, q1 = (k + 1) / lados * Math.PI * 2;
          this.tri([0, 0, 0], [Math.cos(q1) * r, 0, Math.sin(q1) * r], [Math.cos(q0) * r, 0, Math.sin(q0) * r], color, [0, r, 0]);
        }
        return this;
      },
      /* techo de dos aguas: base w × d, cumbrera a lo largo de X, altura h (la base en y = 0) */
      dosAguas: function (w, h, d, color, colorTapa) {
        var x = w / 2, z = d / 2, o = [0, h / 3, 0];
        this.cuad([-x, 0, z], [x, 0, z], [x, h, 0], [-x, h, 0], color, o);
        this.cuad([x, 0, -z], [-x, 0, -z], [-x, h, 0], [x, h, 0], color, o);
        this.tri([-x, 0, -z], [-x, 0, z], [-x, h, 0], colorTapa || color, o);
        this.tri([x, 0, z], [x, 0, -z], [x, h, 0], colorTapa || color, o);
        this.cuad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], colorTapa || color, o);
        return this;
      },
      /* techo de cuatro aguas (pirámide) con base w × d */
      piramide: function (w, h, d, color) {
        var x = w / 2, z = d / 2, o = [0, h / 4, 0], t = [0, h, 0];
        this.tri([-x, 0, z], [x, 0, z], t, color, o); this.tri([x, 0, z], [x, 0, -z], t, color, o);
        this.tri([x, 0, -z], [-x, 0, -z], t, color, o); this.tri([-x, 0, -z], [-x, 0, z], t, color, o);
        this.cuad([-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z], color, o);
        return this;
      },
      /* atajos: una figura en (x, y, z) con giro en Y */
      en: function (x, y, z, giro, dibujar) { this.guardar().mover(x, y, z); if (giro) this.girarY(giro); dibujar.call(this); return this.soltar(); }
    };

    function hex(h) { h = parseInt(h.slice(1), 16); return [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255]; }
    var P = {
      tierra: hex('#b48d5c'), camino: hex('#d4b483'), pasto: hex('#7f8c4a'), pastoSeco: hex('#9a9055'),
      madera: hex('#6e4527'), maderaOsc: hex('#47291a'), adobe: hex('#b98a5b'), adobeOsc: hex('#9a6f47'),
      cal: hex('#efe6d2'), azul: hex('#3c6aa0'), rosa: hex('#c7697c'), teja: hex('#a54e2b'), tejaOsc: hex('#86391f'),
      piedra: hex('#958b7c'), piedraOsc: hex('#6d655a'), zacate: hex('#cba65a'), maguey: hex('#7c9d8b'), magueyOsc: hex('#5f8270'),
      nopal: hex('#5f8f3e'), pirul: hex('#6f8a3c'), pirulOsc: hex('#4c6630'), tronco: hex('#5b4130'),
      piel: hex('#8b5b3b'), pelo: hex('#1c1511'), blusa: hex('#f2ede1'), barro: hex('#a95c35'), barroOsc: hex('#7c3f22'),
      petate: hex('#c9a96b'), negro: hex('#1a1714'), lienzo: hex('#f6f3ea'), hierba: hex('#6f9a48'), ruda: hex('#8aa08a'),
      florAm: hex('#e9c23c'), florBl: hex('#f4f1e6'), florMo: hex('#9b6fb0'), piramide: hex('#a19583'), piramideOsc: hex('#857a69'),
      cerro: hex('#8a8a5a'), gallina: hex('#e8dccb'), cresta: hex('#c0392b'), perro: hex('#8b6a45'), cubeta: hex('#7d8a92'),
      vidrioAm: hex('#c98a2e'), vidrioVe: hex('#4f7f5a'), vidrioAz: hex('#4e6f9a'), carbon: hex('#2b2522'),
      canas: hex('#b9b3aa'), burro: hex('#7d7268'), burroClaro: hex('#cfc6b8'), guajolote: hex('#3a2e2a'), guajoloteCola: hex('#5a4234'),
      bronce: hex('#9a7a3a'), jicara: hex('#7a4b26'), zacateOsc: hex('#a8873f'), sabila: hex('#6f9a74'), sabilaClaro: hex('#93b88f'),
      romero: hex('#55705a'), laja: hex('#a59c8c'), ocre: hex('#d6a35a'), verdeBanda: hex('#4f7d5a'), rojo: hex('#b23a2e'),
      raiz: hex('#8a5a30'), semilla: hex('#5a3a22'), aceite: hex('#c9a24a'), huevo: hex('#f4efe2'),
      faldaPartera: hex('#24304f'), plaza: hex('#c8ad84'), rayaRebozo: hex('#d8cdb4'), sarape: hex('#8e3a2c'), sarapeRaya: hex('#d9b04a'), rebozoPartera: hex('#b0312b'),
      faldas: [hex('#2d3e66'), hex('#7a2f2a'), hex('#3e5b3b'), hex('#4a3a5a'), hex('#5a3a22')],
      rebozos: [hex('#4b6079'), hex('#6c4f7b'), hex('#8b3c3c'), hex('#3f6f6a'), hex('#6b5a3a')]
    };

    /* ================== PIEZAS ================== */

    /* Mujer del valle: enagua larga, blusa, rebozo, trenzas.
       op: { pose: 'pie' | 'rodillas' | 'acostada', falda, rebozo, blusa, embarazada, delantal, bebe, escala,
             brazos: 'abajo' | 'frente' | 'arriba' | 'cantaro' | 'bebe', cabezaRebozo } */
    function mujer(K, op) {
      op = op || {};
      if (op.accion && !op.__rig) { armarRig(K, op, mujer); return; }
      var falda = op.falda || P.faldas[0], rebozo = op.rebozo || P.rebozos[0], blusa = op.blusa || P.blusa;
      K.guardar();
      if (op.escala) K.escalar(op.escala, op.escala, op.escala);
      if (op.inclina) K.girarX(op.inclina);            /* se inclina sobre su trabajo (metate, tina, comal) */
      if (op.pose === 'acostada') { K.mover(0, 0.13, 0).girarX(-Math.PI / 2); }
      var rod = op.pose === 'rodillas', sen = op.pose === 'sentada', asi = op.asiento != null ? op.asiento : 0.14;
      var baseT = rod ? 0.17 : (sen ? asi + 0.035 : 0.33);   /* dónde empieza el torso */
      /* enagua */
      if (sen) {                                        /* sentada: cadera sobre el asiento, regazo al frente y la enagua hasta el piso */
        K.en(0, asi + 0.022, 0, 0, function () { this.cilindro(0.09, 0.095, 0.044, 9, falda); });
        K.en(0, asi + 0.035, 0.085, 0, function () { this.caja(0.18, 0.07, 0.19, falda); });
        K.en(0, (asi + 0.07) / 2, 0.2, 0, function () { this.escalar(1, 1, 0.6).cilindro(0.095, 0.115, asi + 0.07, 9, falda); });
        K.en(0, 0.012, 0.2, 0, function () { this.escalar(1, 1, 0.6).cilindro(0.118, 0.12, 0.024, 9, op.orilla || P.rebozos[2]); });
        [-1, 1].forEach(function (l) { K.en(l * 0.04, 0.008, 0.27, 0, function () { this.caja(0.035, 0.016, 0.05, P.piel); }); });
      } else if (rod) K.en(0, 0.07, 0.02, 0, function () { this.escalar(1, 1, 1.25).cilindro(0.1, 0.15, 0.14, 9, falda); });
      else {
        K.en(0, 0.165, 0, 0, function () { this.cilindro(0.085, 0.14, 0.33, 9, falda); });
        K.en(0, 0.03, 0, 0, function () { this.cilindro(0.136, 0.144, 0.035, 9, op.orilla || P.rebozos[2]); });     /* orilla bordada de la enagua */
        [-1, 1].forEach(function (l) { K.en(l * 0.04, 0.008, 0.13, 0, function () { this.caja(0.035, 0.016, 0.06, P.piel); }); });   /* pies descalzos */
      }
      if (op.delantal && !sen) {                        /* delantal blanco con orilla bordada */
        if (rod) K.en(0, 0.09, 0.12, 0, function () { this.girarX(-0.5).caja(0.15, 0.14, 0.012, P.lienzo); });
        else {
          K.en(0, 0.19, 0.105, 0, function () { this.girarX(-0.16).caja(0.15, 0.28, 0.012, P.lienzo); });
          K.en(0, 0.06, 0.125, 0, function () { this.girarX(-0.16).caja(0.152, 0.025, 0.014, P.rebozos[2]); });
        }
      }
      /* ceñidor */
      K.en(0, baseT, 0, 0, function () { this.cilindro(0.088, 0.088, 0.025, 9, P.rebozos[2]); });
      /* torso con blusa */
      K.en(0, baseT + 0.09, 0, 0, function () { this.cilindro(0.07, 0.083, 0.17, 9, blusa); });
      if (op.embarazada) K.en(0, baseT + 0.03, 0.06, 0, function () { this.escalar(1, 0.95, 1).esfera(0.085, 9, 7, blusa); });
      /* rebozo sobre los hombros (y colgando por la espalda) */
      K.en(0, baseT + 0.15, 0, 0, function () { this.cilindro(0.078, 0.095, 0.07, 9, rebozo); });
      K.en(0, baseT + 0.07, -0.075, 0, function () { this.girarX(0.12).caja(0.13, 0.16, 0.018, rebozo); });
      [0.1, 0.05].forEach(function (y) { K.en(0, baseT + y, -0.085, 0, function () { this.girarX(0.12).caja(0.132, 0.007, 0.008, P.rayaRebozo); }); });   /* rayas del rebozo */
      K.en(0, baseT - 0.02, -0.065, 0, function () { this.girarX(0.12).caja(0.12, 0.03, 0.008, rebozo); });                                          /* barbas */
      /* brazos */
      var brazos = op.brazos || 'abajo';
      [-1, 1].forEach(function (lado) {
        if (op.accion && (!op.accion.lados || op.accion.lados.indexOf(lado) >= 0)) {   /* este brazo se mueve aparte (hace la actividad) */
          var hm = aplicar(K.m, lado * 0.09, baseT + 0.15, 0), sc = Math.sqrt(K.m[0] * K.m[0] + K.m[1] * K.m[1] + K.m[2] * K.m[2]);
          (K.__brazos || (K.__brazos = [])).push({ p: hm, giro: Math.atan2(K.m[8], K.m[10]), esc: sc, lado: lado, manga: brazos === 'cantaro' && lado < 0 ? blusa : rebozo, accion: op.accion });
          return;
        }
        K.guardar().mover(lado * 0.09, baseT + 0.15, 0);
        if (brazos === 'frente') K.girarX(-1.05).girarZ(lado * 0.15);
        else if (brazos === 'bebe') K.girarX(-1.3).girarZ(lado * 0.45);
        else if (brazos === 'arriba') K.girarZ(lado * (lado < 0 ? 2.5 : 0.25)).girarX(lado < 0 ? -0.5 : -0.9);
        else if (brazos === 'cantaro') K.girarZ(lado * 2.75);
        else K.girarZ(lado * 0.18);
        K.mover(0, -0.075, 0).cilindro(0.023, 0.026, 0.15, 6, lado < 0 && brazos === 'cantaro' ? blusa : rebozo);
        K.mover(0, -0.085, 0).esfera(0.022, 6, 4, P.piel);
        if (op.manojo && lado < 0) K.mover(0, -0.035, 0).escalar(1, 1.5, 1).esfera(0.035, 6, 4, P.hierba);   /* manojo de hierbas en la mano */
        K.soltar();
      });
      if (brazos === 'bebe' || op.bebe) K.en(0, baseT + 0.1, 0.12, 0, function () {   /* recién nacido envuelto en su lienzo */
        this.girarZ(Math.PI / 2 - 0.25).escalar(1, 1, 0.8).cilindro(0.04, 0.045, 0.16, 8, P.lienzo);
        this.mover(0, 0.09, 0).esfera(0.036, 7, 5, P.piel);
      });
      if (brazos === 'cantaro') K.en(-0.05, baseT + 0.39, 0, 0, function () {        /* cántaro en la cabeza */
        this.esfera(0.07, 9, 7, P.barro); this.mover(0, 0.075, 0).cilindro(0.025, 0.035, 0.05, 8, P.barroOsc);
      });
      /* cabeza, cabello y trenzas */
      var hc = baseT + 0.255;
      K.en(0, hc, 0, 0, function () { this.esfera(0.058, 9, 7, P.piel); });
      K.en(0, hc + 0.004, -0.006, 0, function () { this.girarX(-0.62).escalar(1.06, 1.04, 1.06).esfera(0.06, 9, 7, op.canas ? P.canas : P.pelo, true); });   /* cabello partido, la frente al aire */
      K.en(0, hc - 0.005, -0.058, 0, function () { this.esfera(0.026, 7, 5, op.canas ? P.canas : P.pelo); });                                                  /* chongo */
      [-1, 1].forEach(function (lado) {
        K.en(lado * 0.032, hc - 0.085, -0.04, 0, function () { this.girarX(0.18).cilindro(0.012, 0.016, 0.13, 5, op.canas ? P.canas : P.pelo); });
        K.en(lado * 0.034, hc - 0.155, -0.05, 0, function () { this.esfera(0.012, 5, 3, P.rebozos[2]); });                   /* listones de las trenzas */
      });
      if (op.cabezaRebozo) K.en(0, hc + 0.02, -0.01, 0, function () { this.escalar(1.12, 1.1, 1.15).esfera(0.062, 9, 7, rebozo, true); });
      K.soltar();
    }

    /* Hombre de campo: camisa y calzón de manta, faja roja y sombrero de palma.
       op: { pose: 'pie' | 'sentado', brazos: 'abajo' | 'frente' | 'extendido' | 'sombrero', faja } */
    function hombre(K, op) {
      op = op || {};
      var sent = op.pose === 'sentado', baseT = sent ? (op.asiento != null ? op.asiento + 0.034 : 0.219) : 0.3, manta = P.blusa;   /* sentado: el muslo descansa sobre el asiento (0.185) */
      K.guardar();
      if (op.escala) K.escalar(op.escala, op.escala, op.escala);
      if (sent) {
        [-1, 1].forEach(function (l) {
          K.en(l * 0.042, baseT, 0.07, 0, function () { this.girarX(Math.PI / 2).cilindro(0.032, 0.034, 0.15, 6, manta); });
          K.en(l * 0.042, baseT / 2, 0.14, 0, function () { this.cilindro(0.028, 0.03, baseT, 6, manta); });
          K.en(l * 0.042, 0.01, 0.16, 0, function () { this.caja(0.04, 0.02, 0.08, P.maderaOsc); });    /* huaraches */
        });
      } else {
        [-1, 1].forEach(function (l) {
          K.en(l * 0.04, baseT / 2, 0, 0, function () { this.cilindro(0.03, 0.033, baseT, 6, manta); });
          K.en(l * 0.04, 0.01, 0.02, 0, function () { this.caja(0.04, 0.02, 0.08, P.maderaOsc); });
        });
      }
      K.en(0, baseT + 0.01, 0, 0, function () { this.cilindro(0.083, 0.083, 0.03, 9, op.faja || P.rebozos[2]); });
      K.en(0, baseT + 0.11, 0, 0, function () { this.cilindro(0.072, 0.082, 0.19, 9, manta); });
      if (op.sarape) {                                 /* sarape de lana terciado al hombro */
        K.en(0, baseT + 0.16, 0, 0, function () { this.girarZ(0.35).cilindro(0.09, 0.095, 0.05, 9, P.sarape); });
        K.en(0.02, baseT + 0.05, -0.08, 0, function () { this.girarX(0.1).caja(0.15, 0.2, 0.015, P.sarape); });
        [0.0, 0.07].forEach(function (y) { K.en(0.02, baseT + y, -0.089, 0, function () { this.girarX(0.1).caja(0.152, 0.018, 0.01, P.sarapeRaya); }); });
      }
      var brazos = op.brazos || 'abajo';
      [-1, 1].forEach(function (lado) {
        K.guardar().mover(lado * 0.09, baseT + 0.18, 0);
        if (brazos === 'frente') K.girarX(-1.0).girarZ(lado * 0.12);
        else if (brazos === 'extendido' && lado > 0) K.girarX(-1.5);
        else if (brazos === 'sombrero' && lado > 0) K.girarX(-0.6).girarZ(2.5);
        else K.girarZ(lado * 0.15);
        K.mover(0, -0.08, 0).cilindro(0.024, 0.027, 0.16, 6, manta);
        K.mover(0, -0.09, 0).esfera(0.022, 6, 4, P.piel);
        K.soltar();
      });
      var hc = baseT + 0.27;
      K.en(0, hc, 0, 0, function () { this.esfera(0.056, 9, 7, P.piel); });
      K.en(0, hc + 0.008, -0.006, 0, function () { this.girarX(-0.4).esfera(0.058, 9, 7, P.pelo, true); });
      K.en(0, hc + 0.03, 0, 0, function () { this.cilindro(0.14, 0.14, 0.01, 12, P.zacate); this.mover(0, 0.045, 0).cilindro(0.035, 0.055, 0.08, 9, P.zacate); });
      K.soltar();
    }

    /* Niña o niño pequeño; brazos: 'arriba' para jugar */
    function infante(K, ropa, brazos, asiento, apoyo) {
      if (asiento != null) { infanteSentado(K, ropa, brazos, asiento, apoyo || 0); return; }
      K.en(0, 0.1, 0, 0, function () { this.cilindro(0.05, 0.07, 0.2, 8, ropa || P.blusa); });
      K.en(0, 0.235, 0, 0, function () { this.esfera(0.045, 8, 6, P.piel); });
      K.en(0, 0.247, -0.006, 0, function () { this.esfera(0.047, 8, 6, P.pelo, true); });
      [-1, 1].forEach(function (l) {
        K.en(l * 0.055, 0.17, 0, 0, function () { this.girarZ(l * (brazos === 'arriba' ? 2.4 : 0.2)).mover(0, -0.05, 0).cilindro(0.016, 0.018, 0.1, 5, ropa || P.blusa); });
      });
    }

    /* niña o niño SENTADO: las sentaderas sobre el asiento (a la altura "a"), los muslos hacia el frente (+Z)
       y las piernas hasta el piso o hasta "apoyo" (el reclinatorio). Con a muy bajo (petate) se sienta en el suelo. */
    function infanteSentado(K, ropa, brazos, a, apoyo) {
      var c = ropa || P.blusa, suelo = a < 0.06;
      K.en(0, a + 0.075, 0, 0, function () { this.cilindro(0.045, 0.058, 0.15, 8, c); });
      K.en(0, a + 0.198, 0, 0, function () { this.esfera(0.045, 8, 6, P.piel); });
      K.en(0, a + 0.21, -0.006, 0, function () { this.esfera(0.047, 8, 6, P.pelo, true); });
      [-1, 1].forEach(function (l) {
        var lm = suelo ? 0.15 : 0.1;
        K.en(l * 0.03, a + 0.021, lm / 2, 0, function () { this.girarX(Math.PI / 2).cilindro(0.021, 0.021, lm, 6, c); });
        if (suelo) K.en(l * 0.03, a + 0.02, lm + 0.012, 0, function () { this.caja(0.032, 0.03, 0.03, P.piel); });
        else {
          var hp = a + 0.02 - apoyo;
          K.en(l * 0.03, apoyo + hp / 2, 0.1, 0, function () { this.cilindro(0.018, 0.019, hp, 6, P.piel); });
          K.en(l * 0.03, apoyo + 0.008, 0.115, 0, function () { this.caja(0.03, 0.016, 0.05, P.piel); });
        }
        K.en(l * 0.055, a + 0.14, 0, 0, function () {
          if (brazos === 'frente') this.girarX(-1.1); else if (brazos === 'arriba') this.girarZ(l * 2.4); else this.girarZ(l * 0.2);
          this.mover(0, -0.05, 0).cilindro(0.016, 0.018, 0.1, 5, c);
        });
      });
    }

    function burro(K, sinCarga) {
      var g = P.burro, gc = P.burroClaro;
      K.en(0, 0.27, 0, 0, function () { this.caja(0.13, 0.13, 0.32, g); });
      [[-0.045, -0.12], [0.045, -0.12], [-0.045, 0.12], [0.045, 0.12]].forEach(function (q) {
        K.en(q[0], 0.11, q[1], 0, function () { this.cilindro(0.017, 0.02, 0.22, 5, g); });
      });
      K.en(0, 0.37, 0.18, 0, function () { this.girarX(0.7).caja(0.07, 0.16, 0.08, g); });
      K.en(0, 0.43, 0.26, 0, function () { this.girarX(0.35).caja(0.07, 0.07, 0.15, g); this.mover(0, -0.01, 0.07).caja(0.06, 0.05, 0.03, gc); });
      [-1, 1].forEach(function (l) { K.en(l * 0.022, 0.5, 0.21, 0, function () { this.girarZ(l * 0.25).caja(0.018, 0.09, 0.025, g); }); });
      K.en(0, 0.27, -0.17, 0, function () { this.girarX(0.35).mover(0, -0.05, 0).cilindro(0.006, 0.01, 0.12, 4, g); });
      if (sinCarga) return;
      /* carga de leña a los lados */
      [-1, 1].forEach(function (l) {
        for (var i = 0; i < 3; i++) K.en(l * 0.095, 0.3 + i * 0.03, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.016, 0.016, 0.3, 5, P.tronco); });
      });
      K.en(0, 0.345, 0, 0, function () { this.caja(0.16, 0.012, 0.18, P.petate); });
    }

    function guajolote(K) {
      K.en(0, 0.07, 0, 0, function () { this.escalar(1, 0.9, 1.25).esfera(0.055, 8, 6, P.guajolote); });
      K.en(0, 0.1, -0.06, 0, function () { this.girarX(-0.35).escalar(1, 1, 0.15).esfera(0.085, 10, 6, P.guajoloteCola, true); });
      K.en(0, 0.13, 0.055, 0, function () { this.cilindro(0.012, 0.016, 0.07, 5, P.guajolote); this.mover(0, 0.04, 0.005).esfera(0.017, 6, 4, P.cresta); });
      [-1, 1].forEach(function (l) { K.en(l * 0.02, 0.02, 0, 0, function () { this.cilindro(0.005, 0.005, 0.04, 3, P.florAm); }); });
    }

    /* casa del pueblo; op: { w, d, h, muro, banda, techo: 'teja' | 'terrado', puerta (x en la fachada) } */
    function casaPueblo(K, op) {
      var w = op.w || 1.6, d = op.d || 1.2, h = op.h || 0.95, muro = op.muro || P.cal;
      K.en(0, h / 2, 0, 0, function () { this.caja(w, h, d, muro); });
      if (op.banda) K.en(0, 0.13, 0, 0, function () { this.caja(w + 0.02, 0.26, d + 0.02, op.banda); });
      var px = op.puerta || 0;
      var hP = Math.min(0.76, h - 0.08);                 /* la puerta, de la altura de una persona y un poco más */
      K.en(px, hP / 2, d / 2 + 0.005, 0, function () { this.caja(0.34, hP, 0.03, P.madera); });
      K.en(px, hP + 0.025, d / 2 + 0.01, 0, function () { this.caja(0.42, 0.05, 0.04, P.maderaOsc); });
      if (w > 1.2) {
        var vx = px + (px > 0 ? -0.55 : 0.55);
        K.en(vx, 0.55, d / 2 + 0.005, 0, function () { this.caja(0.24, 0.22, 0.03, P.negro); this.mover(0, 0, 0.015).caja(0.03, 0.24, 0.02, P.madera); });
        /* de noche esta ventana se enciende (luz de quinqué adentro) */
        if (K.luces) K.luces.push({ p: aplicar(K.m, vx, 0.55, d / 2 + 0.024), n: aplicar(K.m, vx, 0.55, d / 2 + 1.024), w: 0.22, h: 0.2 });
      }
      /* y la rendija de la puerta */
      if (K.luces) K.luces.push({ p: aplicar(K.m, px, hP / 2, d / 2 + 0.024), n: aplicar(K.m, px, hP / 2, d / 2 + 1.024), w: 0.3, h: hP - 0.04, puerta: true });
      if (op.techo === 'teja') {
        K.en(0, h, 0, 0, function () { this.dosAguas(w + 0.2, 0.38, d + 0.24, P.teja, muro); });
        K.en(0, h + 0.385, 0, 0, function () { this.caja(w + 0.22, 0.035, 0.07, P.tejaOsc); });                  /* caballete */
        K.en(0, h + 0.005, d / 2 + 0.12, 0, function () { this.caja(w + 0.22, 0.03, 0.03, P.tejaOsc); });          /* alero */
      } else {
        K.en(0, h + 0.035, 0, 0, function () { this.caja(w + 0.1, 0.07, d + 0.1, P.adobeOsc); });
        K.en(0, h + 0.1, d / 2 + 0.03, 0, function () { this.caja(w + 0.1, 0.1, 0.05, muro); });
        K.en(0, h + 0.1, -d / 2 - 0.03, 0, function () { this.caja(w + 0.1, 0.1, 0.05, muro); });
        K.en(-w / 2 + 0.25, h, d / 2 + 0.12, 0, function () { this.caja(0.05, 0.04, 0.24, P.barro); });   /* gárgola */
      }
    }


    /* pan dulce y salado para la tiendita */
    function panPieza(K, tipo) {
      var c = [hex('#d9a35a'), hex('#c98a3f'), hex('#e2b874')][tipo % 3];
      K.escalar(1.35, 1.35, 1.35);                       /* que se vea bien desde la calle */
      if (tipo % 3 === 0) { K.escalar(1, 0.55, 1).esfera(0.028, 7, 4, c); K.mover(0, 0.012, 0).escalar(0.95, 0.6, 0.95).esfera(0.028, 7, 3, [hex('#f1e6cf'), hex('#e9a7b4'), hex('#6b4228')][Math.floor(tipo / 3) % 3], true); }   /* concha */
      else if (tipo % 3 === 1) K.escalar(1.8, 0.75, 1).esfera(0.018, 6, 4, c);                     /* bolillo */
      else K.girarX(Math.PI / 2).cilindro(0.012, 0.022, 0.05, 6, c);                                    /* cuerno */
    }
    /* la casa de la tiendita: muros de adobe con una ventana que sí está abierta y el cuarto por dentro (fachada hacia +Z) */
    function casaVentanaPan(K) {
      var w = 2.3, d = 1.0, h = 0.95, g = 0.08, vx0 = -0.6, vx1 = 0.2, vy0 = 0.32, vy1 = 0.76;
      var pared = function (x0, x1, y0, y1, z0, z1, color) { K.en((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, 0, function () { this.caja(x1 - x0, y1 - y0, z1 - z0, color); }); };
      var zf = d / 2;
      pared(-w / 2, w / 2, 0, h, -zf, -zf + g, P.cal);                         /* muro de atrás */
      pared(-w / 2, -w / 2 + g, 0, h, -zf, zf, P.cal); pared(w / 2 - g, w / 2, 0, h, -zf, zf, P.cal);   /* los lados */
      pared(-w / 2, vx0, 0, h, zf - g, zf, P.cal); pared(vx1, w / 2, 0, h, zf - g, zf, P.cal);             /* el frente, con el hueco */
      pared(vx0, vx1, 0, vy0, zf - g, zf, P.cal); pared(vx0, vx1, vy1, h, zf - g, zf, P.cal);
      /* el zoclo de almagre, solo por fuera (adentro se ve el cuarto) */
      pared(-w / 2 - 0.006, w / 2 + 0.006, 0, 0.26, zf, zf + 0.006, PC.almagre); pared(-w / 2 - 0.006, w / 2 + 0.006, 0, 0.26, -zf - 0.006, -zf, PC.almagre);
      pared(-w / 2 - 0.006, -w / 2, 0, 0.26, -zf, zf, PC.almagre); pared(w / 2, w / 2 + 0.006, 0, 0.26, -zf, zf, PC.almagre);
      K.en(0, 0.008, 0, 0, function () { this.caja(w - 2 * g, 0.016, d - 2 * g, hex('#a8875e')); });     /* piso de tierra apisonada */
      K.en(0, h + 0.035, 0, 0, function () { this.caja(w + 0.1, 0.07, d + 0.1, P.adobeOsc); });          /* el terrado */
      K.en(0, h + 0.1, zf + 0.03, 0, function () { this.caja(w + 0.1, 0.1, 0.05, P.cal); });
      K.en(-w / 2 + 0.25, h, zf + 0.12, 0, function () { this.caja(0.05, 0.04, 0.24, P.barro); });
      /* la puerta */
      var hP = 0.76;
      K.en(0.75, hP / 2, zf + 0.005, 0, function () { this.caja(0.34, hP, 0.03, P.madera); });
      K.en(0.75, hP + 0.025, zf + 0.01, 0, function () { this.caja(0.42, 0.05, 0.04, P.maderaOsc); });
      /* el marco de la ventana, sus postigos abiertos y el alféizar con la charola de pan */
      K.en((vx0 + vx1) / 2, vy1 + 0.02, zf + 0.012, 0, function () { this.caja(vx1 - vx0 + 0.08, 0.04, 0.03, P.maderaOsc); });
      [vx0 - 0.02, vx1 + 0.02].forEach(function (x, k) { K.en(x, (vy0 + vy1) / 2, zf + 0.012, 0, function () { this.caja(0.04, vy1 - vy0 + 0.04, 0.03, P.maderaOsc); }); K.en(x + (k ? 0.19 : -0.19), (vy0 + vy1) / 2, zf + 0.03, 0, function () { this.caja(0.34, vy1 - vy0 - 0.04, 0.02, P.madera); }); });
      K.en((vx0 + vx1) / 2, vy0 - 0.01, zf + 0.02, 0, function () { this.caja(vx1 - vx0 + 0.12, 0.03, 0.2, P.madera); });   /* alféizar */
      K.en((vx0 + vx1) / 2, vy0 + 0.012, zf + 0.04, 0, function () {                                 /* la charola con el pan */
        this.caja(0.5, 0.012, 0.14, hex('#b9b2a2'));
        for (var p = 0; p < 10; p++) this.en(-0.21 + (p % 5) * 0.105, 0.016, p < 5 ? -0.035 : 0.035, entre(0, 3), function () { panPieza(this, p); });
      });
      K.en((vx0 + vx1) / 2 + 0.24, 0.016, zf - g - 0.1, 0, function () { canasta(this, PC.pan); });   /* el canasto con más pan, adentro */
      /* por dentro: repisas con pan, la mesa con el canasto y la estufa de leña con su horno */
      K.en(-0.2, 0, -zf + g + 0.08, 0, function () {
        [0.3, 0.5, 0.7].forEach(function (y, k) {
          this.en(0, y, 0, 0, function () { this.caja(0.8, 0.02, 0.14, P.madera); });
          for (var p = 0; p < 6; p++) this.en(-0.33 + p * 0.13, y + 0.015, 0, entre(0, 3), function () { panPieza(this, p + k * 2); });
        }, this);
        [-0.4, 0.4].forEach(function (x) { this.en(x, 0.4, 0, 0, function () { this.caja(0.03, 0.8, 0.14, P.maderaOsc); }); }, this);
      });
      K.en(0.62, 0, -0.1, 0, function () { mesita(this, 0.4, 0.3); this.en(0, 0.24, 0, 0, function () { canasta(this, PC.pan); }); });
      K.en(-0.85, 0, -0.18, 0, function () { this.en(0, 0.17, 0, 0, function () { this.caja(0.3, 0.34, 0.36, P.adobeOsc); }); this.en(0, 0.2, 0.181, 0, function () { this.escalar(1, 0.8, 1).cilindro(0.08, 0.08, 0.004, 10, P.negro, true); }); });   /* el horno de pan */
      if (K.luces) K.luces.push({ p: aplicar(K.m, (vx0 + vx1) / 2, (vy0 + vy1) / 2 + 0.04, -zf + g + 0.002), n: aplicar(K.m, (vx0 + vx1) / 2, (vy0 + vy1) / 2 + 0.04, -zf + g + 1.002), w: 0.7, h: 0.4 });
    }

    /* capilla del pueblo con su torre y campana (fachada hacia +Z) */
    function capilla(K, sinCampana) {
      K.en(0, 0.55, 0, 0, function () { this.caja(1.5, 1.1, 2.4, P.cal); });
      K.en(0, 1.14, 0, 0, function () { this.caja(1.6, 0.08, 2.5, P.adobeOsc); });
      K.en(0, 1.1, 1.22, 0, function () { this.caja(1.6, 0.04, 0.06, P.cal); });
      K.en(0, 1.3, 1.22, 0, function () { this.caja(0.9, 0.36, 0.08, P.cal); });               /* remate de la fachada */
      K.en(0, 1.52, 1.22, 0, function () { this.caja(0.36, 0.1, 0.08, P.cal); });
      K.en(0, 1.66, 1.22, 0, function () { this.caja(0.03, 0.22, 0.03, P.maderaOsc); this.mover(0, 0.04, 0).caja(0.13, 0.03, 0.03, P.maderaOsc); });
      K.en(0, 0.36, 1.205, 0, function () { this.caja(0.42, 0.72, 0.03, P.maderaOsc); });     /* portón */
      K.en(0, 0.72, 1.21, 0, function () { this.girarX(Math.PI / 2).cilindro(0.21, 0.21, 0.03, 10, P.maderaOsc); });
      K.en(0, 1.0, 1.22, 0, function () { this.girarX(Math.PI / 2).cilindro(0.08, 0.08, 0.02, 10, P.negro); });   /* ventana coral */
      K.en(0, 0.04, 1.2, 0, function () { this.caja(1.62, 0.08, 0.06, P.rosa); });
      /* torre */
      K.en(-0.95, 0, 0.95, 0, function () {
        this.en(0, 0.65, 0, 0, function () { this.caja(0.55, 1.3, 0.55, P.cal); });
        this.en(0, 1.33, 0, 0, function () { this.caja(0.6, 0.06, 0.6, P.adobeOsc); });
        this.en(0, 1.52, 0, 0, function () { this.caja(0.48, 0.32, 0.48, P.cal); });
        [[0, 0.245, 0], [0, -0.245, 0], [0.245, 0, 1], [-0.245, 0, 1]].forEach(function (q) {
          this.en(q[0], 1.5, q[1], q[2] ? Math.PI / 2 : 0, function () { this.caja(0.2, 0.24, 0.02, P.negro); });
        }, this);
        if (!sinCampana) this.en(0, 1.47, 0, 0, function () { this.esfera(0.07, 8, 6, P.bronce); });                /* campana */
        this.en(0, 1.69, 0, 0, function () { this.esfera(0.25, 10, 8, P.cal, true); });
        this.en(0, 1.97, 0, 0, function () { this.caja(0.025, 0.12, 0.025, P.maderaOsc); this.mover(0, 0.02, 0).caja(0.08, 0.02, 0.02, P.maderaOsc); });
      });
    }

    function banco(K, color) {
      K.en(0, 0.17, 0, 0, function () { this.caja(0.2, 0.025, 0.14, color || P.madera); });
      [[-0.08, -0.05], [0.08, -0.05], [-0.08, 0.05], [0.08, 0.05]].forEach(function (q) { K.en(q[0], 0.08, q[1], 0, function () { this.caja(0.02, 0.16, 0.02, P.maderaOsc); }); });
    }
    function mesita(K, w, d) {
      w = w || 0.42; d = d || 0.3;
      K.en(0, 0.22, 0, 0, function () { this.caja(w, 0.03, d, P.madera); });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.en(q[0] * (w / 2 - 0.03), 0.105, q[1] * (d / 2 - 0.03), 0, function () { this.caja(0.03, 0.21, 0.03, P.maderaOsc); }); });
    }
    function frasco(K, color) { K.cilindro(0.022, 0.024, 0.07, 6, color); K.guardar().mover(0, 0.045, 0).cilindro(0.008, 0.01, 0.02, 5, P.madera).soltar(); }
    function molcajete(K) {
      K.en(0, 0.045, 0, 0, function () { this.cilindro(0.07, 0.045, 0.05, 9, P.piedraOsc); });
      [0, 2.1, 4.2].forEach(function (a) { K.en(Math.cos(a) * 0.035, 0.012, Math.sin(a) * 0.035, 0, function () { this.cilindro(0.012, 0.014, 0.025, 4, P.piedraOsc); }); });
      K.en(0.02, 0.085, 0, 0, function () { this.girarZ(0.5).cilindro(0.014, 0.02, 0.07, 5, P.piedra); });
    }
    function jicara(K, lleno) {
      K.guardar().girarX(Math.PI).esfera(0.045, 8, 6, P.jicara, true).soltar();
      if (lleno) K.en(0, -0.005, 0, 0, function () { this.cilindro(0.04, 0.04, 0.008, 8, lleno); });
    }
    function canasta(K, contenido) {
      K.en(0, 0.05, 0, 0, function () { this.cilindro(0.08, 0.06, 0.1, 9, P.zacate); });
      K.en(0, 0.1, 0, 0, function () { this.cilindro(0.082, 0.082, 0.012, 9, P.zacateOsc); });
      if (contenido) K.en(0, 0.11, 0, 0, function () { this.escalar(1, 0.45, 1).esfera(0.07, 7, 4, contenido); });
      K.en(0, 0.16, 0, 0, function () { this.girarX(Math.PI / 2).escalar(1, 1, 1).cilindro(0.07, 0.07, 0.01, 10, P.zacateOsc, true); });
    }
    function sabila(K, tam) {
      tam = tam || 1;
      K.guardar().escalar(tam, tam, tam);
      for (var i = 0; i < 9; i++) {
        var a = i / 9 * Math.PI * 2 + entre(-0.2, 0.2), inc = entre(0.15, 0.6);
        K.guardar().girarY(a).girarZ(-inc).mover(0, 0.09, 0).escalar(1, 1, 0.45).cilindro(0, 0.03, 0.18, 4, i % 2 ? P.sabila : P.sabilaClaro).soltar();
      }
      K.soltar();
    }
    /* manojo de hierbas colgado a secar (cabeza abajo) */
    function manojo(K, color) {
      K.en(0, -0.005, 0, 0, function () { this.cilindro(0.004, 0.004, 0.04, 3, P.zacate); });
      K.en(0, -0.05, 0, 0, function () { this.cilindro(0.008, 0.035, 0.08, 6, color); });
      K.en(0, -0.095, 0, 0, function () { this.escalar(1, 0.6, 1).esfera(0.035, 6, 4, color); });
    }
    function tina(K) {
      K.en(0, 0.05, 0, 0, function () { this.cilindro(0.16, 0.13, 0.1, 12, P.cubeta); });
      K.en(0, 0.095, 0, 0, function () { this.cilindro(0.15, 0.15, 0.01, 12, hex('#9fb3bd')); });
    }
    function anafre(K) {                              /* brasero de barro con carbón encendido */
      K.en(0, 0.05, 0, 0, function () { this.cilindro(0.07, 0.05, 0.1, 8, P.barroOsc); });
      K.en(0, 0.105, 0, 0, function () { this.cilindro(0.06, 0.06, 0.012, 8, P.carbon); });
    }
    /* letrero de madera con dos postes (el texto se pinta aparte, en crear) */
    function postesLetrero(K, ancho, alto) {
      [-1, 1].forEach(function (l) { K.en(l * ancho / 2, alto / 2, 0, 0, function () { this.cilindro(0.03, 0.035, alto, 6, P.madera); }); });
      K.en(0, alto - 0.02, 0, 0, function () { this.caja(ancho + 0.14, 0.05, 0.06, P.maderaOsc); });
    }

    function maguey(K, tam) {
      tam = tam || 1;
      K.guardar().escalar(tam, tam, tam);
      var n = 11;
      for (var i = 0; i < n; i++) {
        var a = i / n * Math.PI * 2 + entre(-0.2, 0.2), inc = entre(0.45, 1.1), largo = entre(0.38, 0.55);
        K.guardar().girarY(a).girarZ(-inc).mover(0, largo / 2, 0).escalar(1, 1, 0.35)
          .cilindro(0, 0.045, largo, 4, i % 2 ? P.maguey : P.magueyOsc).soltar();
      }
      K.mover(0, 0.12, 0).cilindro(0, 0.05, 0.3, 4, P.maguey);
      K.soltar();
    }

    function nopal(K, tam) {
      tam = tam || 1;
      K.guardar().escalar(tam, tam, tam);
      var pencas = [[0, 0.12, 0, 0, 0], [0.07, 0.29, 0, -0.5, 0.3], [-0.08, 0.27, 0.01, 0.6, -0.2], [0.03, 0.43, 0, 0.1, 1.2]];
      pencas.forEach(function (q) {
        K.guardar().mover(q[0], q[1], q[2]).girarY(q[4]).girarZ(q[3]).escalar(0.085, 0.12, 0.022).esfera(1, 8, 6, P.nopal).soltar();
      });
      K.soltar();
    }

    /* pirul (árbol típico del valle): tronco torcido y follaje que cuelga */
    function pirul(K, tam) {
      K.guardar().escalar(tam, tam, tam);
      K.en(0, 0.3, 0, 0, function () { this.girarZ(0.08).cilindro(0.045, 0.075, 0.6, 7, P.tronco); });
      K.en(0.05, 0.62, 0, 0, function () { this.girarZ(-0.5).cilindro(0.03, 0.045, 0.3, 6, P.tronco); });
      var matas = [];
      for (var i = 0; i < 34; i++) {                      /* follaje fino */
        var a = entre(0, Math.PI * 2), r = entre(0.05, 0.42), y = entre(0.62, 0.96) - r * 0.25, rs = entre(0.08, 0.13);
        matas.push([Math.cos(a) * r, y, Math.sin(a) * r, rs]);
        K.en(Math.cos(a) * r, y, Math.sin(a) * r, 0, function () {
          this.escalar(1, 1.5, 1).esfera(rs, 6, 4, azar() < 0.55 ? P.pirul : P.pirulOsc);
        });
      }
      /* ramas que cuelgan, como lloviendo: cada una nace de una mata del follaje (ninguna queda en el aire) */
      matas.sort(function (p, q) { return (q[0] * q[0] + q[2] * q[2]) - (p[0] * p[0] + p[2] * p[2]); });
      for (var j = 0; j < 22; j++) {
        var mt = matas[j % matas.length], lg = entre(0.28, 0.45);
        K.en(mt[0], mt[1] - lg / 2, mt[2], 0, function () { this.cilindro(0.045, 0.012, lg, 5, azar() < 0.5 ? P.pirul : P.pirulOsc); });
      }
      K.soltar();
    }

    function planta(K, color, flor, alto) {
      alto = alto || 0.1;
      K.en(0, alto / 2, 0, 0, function () { this.escalar(1, 1.3, 1).esfera(alto * 0.6, 6, 4, color); });
      if (flor) for (var i = 0; i < 3; i++) K.en(entre(-0.03, 0.03), alto + 0.01, entre(-0.03, 0.03), 0, function () { this.esfera(0.014, 5, 3, flor); });
    }

    function maceta(K, planta1, flor) {
      K.en(0, 0.04, 0, 0, function () { this.cilindro(0.045, 0.032, 0.08, 8, P.barro); });
      K.en(0, 0.083, 0, 0, function () { this.cilindro(0.05, 0.05, 0.012, 8, P.barroOsc); });
      K.guardar().mover(0, 0.08, 0); planta(K, planta1, flor, 0.09); K.soltar();
    }

    function olla(K, r, color) {
      K.en(0, r, 0, 0, function () { this.escalar(1, 0.85, 1).esfera(r, 9, 7, color || P.barro); });
      K.en(0, r * 1.75, 0, 0, function () { this.cilindro(r * 0.55, r * 0.45, r * 0.3, 8, P.barroOsc); });
    }

    /* barda baja de piedra entre dos puntos (a lo largo de X en su sistema) */
    function barda(K, largo) {
      var n = Math.max(2, Math.round(largo / 0.16));
      for (var i = 0; i < n; i++) {
        var x = -largo / 2 + (i + 0.5) * largo / n;
        var hb = entre(0.1, 0.12), ht = entre(0.08, 0.11);       /* la de arriba se asienta sobre la de abajo */
        [[hb / 2, hb], [hb - 0.004 + ht / 2, ht]].forEach(function (q) {
          K.en(x + entre(-0.02, 0.02), q[0], entre(-0.015, 0.015), entre(-0.3, 0.3), function () {
            this.caja(largo / n * entre(0.9, 1.05), q[1], entre(0.13, 0.17), azar() < 0.5 ? P.piedra : P.piedraOsc);
          });
        });
      }
    }

    function gallina(K) {
      K.en(0, 0.05, 0, 0, function () { this.escalar(1, 0.85, 1.3).esfera(0.04, 7, 5, P.gallina); });
      K.en(0, 0.095, 0.04, 0, function () { this.esfera(0.022, 6, 4, P.gallina); });
      K.en(0, 0.12, 0.04, 0, function () { this.caja(0.008, 0.016, 0.02, P.cresta); });
      K.en(0, 0.065, -0.05, 0, function () { this.girarX(-0.6).caja(0.035, 0.045, 0.012, P.gallina); });
    }

    function perro(K) {
      K.en(0, 0.08, 0, 0, function () { this.caja(0.07, 0.06, 0.16, P.perro); });
      K.en(0, 0.12, 0.09, 0, function () { this.caja(0.055, 0.055, 0.06, P.perro); });
      [[-0.025, -0.06], [0.025, -0.06], [-0.025, 0.06], [0.025, 0.06]].forEach(function (q) {
        K.en(q[0], 0.025, q[1], 0, function () { this.caja(0.018, 0.05, 0.018, P.perro); });
      });
      K.en(0, 0.12, -0.09, 0, function () { this.girarX(0.8).caja(0.012, 0.012, 0.07, P.perro); });
    }

    /* ================== EL PUEBLO DE LAS PARTERAS, SOBADORAS Y HUESERAS (1905–1990) ==================
       Un pueblo del valle visto desde arriba: calle principal, dos calles de lado y la plaza
       con su capilla y su tianguis. Repartidas por el pueblo, cada una en su solar y con su
       letrero pintado a mano en la entrada, están las mujeres que cuidaban la salud:
         · la PARTERA, con el recién nacido en brazos (un campesino llega a buscarla),
         · la SOBADORA, bajo la ramada, sobando a una embarazada,
         · la HUESERA, acomodando el brazo de un campesino,
         · la SANADORA, haciendo una limpia con hierbas y copal,
         · junto al temazcal, la recién parida con su bebé (la partera la lleva a bañarse).
       Todas destacan: son un poco más grandes, llevan canas y un anillo de luz dorada a sus pies.
       Medidas de diseño: base de 10.4 × 17.4 (una puerta mide ~0.6; una mujer ~0.62). */

    /* barda de piedra entre dos puntos del suelo */
    function tramo(K, xa, za, xb, zb) {
      var dx = xb - xa, dz = zb - za, l = Math.sqrt(dx * dx + dz * dz);
      if (l < 0.1) return;
      K.en((xa + xb) / 2, 0, (za + zb) / 2, -Math.atan2(dz, dx), function () { barda(this, l); });
    }

    /* PIEZAS CON VIDA: se dibujan aparte (no se juntan con el resto) para poder moverlas.
       tipo: 'camina' (va y viene por una ruta), 'respira', 'arrulla', 'soba', 'limpia', 'muele',
             'salta', 'picotea', 'deambula', 'mece', 'vuela', 'mariposa', 'sube', 'campana' */
    function movil(anim, tipo, x, z, giro, dibujar, extra) {
      var K2 = new Constructor();
      dibujar.call(K2, K2);
      var m = { tipo: tipo, x: x, y: 0, z: z, giro: giro || 0, fase: azar() * 6.283, pos: K2.pos, col: K2.col };
      if (extra) for (var k in extra) m[k] = extra[k];
      anim.moviles.push(m);
      if (K2.__rigs) soltarRigs(anim, K2.__rigs, m);      /* las que trabajan: su cuerpo y sus brazos se mueven juntos */
      return m;
    }
    /* BRAZOS QUE TRABAJAN: cada brazo es una pieza aparte que gira desde el hombro, así se ve que de verdad
       soban, muelen, tallan, palmean las tortillas, limpian o le dan vuelta a la manivela.
       base: el movil donde va la figura (o null si la figura es fija y sus medidas ya son las de la maqueta). */
    var HERR = {
      metlapil: function () { this.mover(-0.1, -0.012, 0.0).girarZ(Math.PI / 2).cilindro(0.022, 0.022, 0.24, 6, P.piedra); },   /* la mano del metate, entre las dos manos */
      trapo: function () { this.mover(0, -0.018, 0).caja(0.07, 0.012, 0.055, P.lienzo); },
      tortilla: function () { this.mover(-0.045, -0.005, 0.01).girarZ(Math.PI / 2).cilindro(0.045, 0.045, 0.006, 10, hex('#e9d9a6'), true); },
      cucurucho: function () { this.mover(0, -0.03, 0.01).cilindro(0.022, 0.004, 0.06, 6, hex('#d8c7a0')); },
      hierbas: function () { this.mover(0, -0.03, 0).escalar(1, 1.6, 1).esfera(0.03, 6, 4, P.hierba); },
      gis: function () { this.mover(0, -0.02, 0).cilindro(0.005, 0.005, 0.03, 4, PE.gis); },
      libro: function () { this.mover(0, -0.02, 0.02).girarX(-0.5); libro(this, PE.libro[0]); },
      rosario: function () { this.mover(-0.03, -0.03, 0.01).girarX(Math.PI / 2).cilindro(0.028, 0.028, 0.004, 10, P.negro, true); this.mover(0, 0, 0.035).caja(0.004, 0.004, 0.02, P.bronce); },
      pluma: function () { this.mover(0, -0.02, 0.01).girarX(0.5).cilindro(0.004, 0.004, 0.05, 4, P.negro); }
    };
    /* cada actividad: cómo se mueven los brazos (bx/ax: hacia el frente, bz/az: hacia los lados, w: ritmo)
       y cómo acompaña el CUERPO (inc: se inclina, ci: cuánto va y viene la inclinación, gy: cuánto voltea,
       bo: brinquito, dc: desfase del cuerpo respecto a los brazos). Todo bien marcado para que se lea de lejos. */
    var ACCIONES = {
      sobar:    { bx: -1.0, ax: 0.32, bz: 0.12, az: 0.3, w: 2.0, des: Math.PI, inc: 0.12, ci: 0.1, gy: 0.05, dc: 0 },
      tallar:   { bx: -0.6, ax: 0.5, bz: 0.08, az: 0.0, w: 2.4, des: 0, inc: 0.1, ci: 0.22, gy: 0, dc: Math.PI },
      tortear:  { bx: -1.15, ax: 0.12, bz: -0.42, az: 0.3, w: 6.5, des: 0, inc: 0.05, ci: 0.04, gy: 0.06, bo: 0.004, dc: 0 },
      limpiar:  { bx: -0.9, ax: 0.4, bz: 0.2, az: 0.4, w: 2.2, des: 1.6, inc: 0.12, ci: 0.08, gy: 0.18, dc: 0 },
      manivela: { bx: -1.1, ax: 0.48, bz: 0.15, az: 0.35, w: 2.4, des: 0, inc: 0.06, ci: 0.1, gy: 0.06, dc: Math.PI },
      cortar:   { bx: -0.7, ax: 0.55, bz: 0.15, az: 0.0, w: 3.2, des: Math.PI, inc: 0.2, ci: 0.15, gy: 0.05, dc: Math.PI },
      despachar:{ bx: -0.85, ax: 0.6, bz: 0.15, az: 0.12, w: 1.1, des: Math.PI, inc: 0.04, ci: 0.06, gy: 0.38, dc: 0.6 },
      explicar: { bx: -0.95, ax: 0.6, bz: 0.35, az: 0.35, w: 1.1, des: 2.2, inc: 0, ci: 0.05, gy: 0.28, dc: 0.4 },
      rezar:    { bx: -1.0, ax: 0.06, bz: -0.28, az: 0.03, w: 0.7, des: 0, inc: 0.08, ci: 0.14, gy: 0, dc: 0 },
      teclear:  { bx: -1.05, ax: 0.14, bz: -0.25, az: 0.06, w: 5.5, des: 0, inc: 0.04, ci: 0.03, gy: 0.04, dc: 0 },
      mostrar:  { bx: -1.15, ax: 0.3, bz: 0.05, az: 0.1, w: 0.6, des: 0, inc: 0.06, ci: 0.05, gy: 0.42, dc: 0 }
    };
    /* una figura que trabaja se arma aparte: el cuerpo es una pieza y cada brazo otra, colgada de su hombro */
    function armarRig(K, op, dibujar) {
      var sc = Math.sqrt(K.m[0] * K.m[0] + K.m[1] * K.m[1] + K.m[2] * K.m[2]);
      var Kb = new Constructor(); Kb.escalar(sc, sc, sc);
      var op2 = {}; for (var k in op) op2[k] = op[k]; op2.__rig = true;
      dibujar(Kb, op2);
      (K.__rigs || (K.__rigs = [])).push({ m: K.m.slice(), sc: sc, pos: Kb.pos, col: Kb.col, brazos: Kb.__brazos || [], accion: op.accion });
    }
    function soltarRigs(anim, lista, base) {
      lista.forEach(function (rg) {
        var A = typeof rg.accion === 'string' ? { tipo: rg.accion } : rg.accion, D = ACCIONES[A.tipo] || ACCIONES.sobar;
        var x = rg.m[12], y = rg.m[13], z = rg.m[14], giro = Math.atan2(rg.m[8], rg.m[10]);
        if (base) { var c = Math.cos(base.giro), s = Math.sin(base.giro); x = base.x + rg.m[12] * c + rg.m[14] * s; z = base.z - rg.m[12] * s + rg.m[14] * c; y = (base.y || 0) + rg.m[13]; giro += base.giro; }
        else y -= 0.06;                                    /* la figura fija ya trae el suelo de la maqueta */
        var fase = A.fase != null ? A.fase : azar() * 6.283, w = A.w || D.w;
        var cuerpo = { tipo: 'trabaja', x: x, y: y, z: z, giro: giro, fase: fase, pos: rg.pos, col: rg.col, w: w, inc: A.inc != null ? A.inc : D.inc, ci: A.ci != null ? A.ci : D.ci, gy: A.gy != null ? A.gy : D.gy, bo: D.bo || 0, dc: D.dc || 0, noche: base && base.noche };
        anim.moviles.push(cuerpo);
        rg.brazos.forEach(function (b) {
          var lado = b.lado, e = b.esc;
          movil(anim, 'brazo', x, z, giro, function () {
            this.escalar(e, e, e);
            this.mover(0, -0.075, 0).cilindro(0.023, 0.026, 0.15, 6, b.manga);
            this.mover(0, -0.085, 0).esfera(0.022, 6, 4, P.piel);
            if (A.herramienta && (A.mano || 1) === lado) A.herramienta.call(this);
          }, { y: y, padre: cuerpo, off: b.p, bx: A.bx != null ? A.bx : D.bx, ax: A.ax != null ? A.ax : D.ax, bz: lado * (A.bz != null ? A.bz : D.bz), az: lado * (A.az != null ? A.az : D.az), w: w,
               fase: fase + (lado < 0 ? D.des : 0), noche: base && base.noche });
        });
      });
    }

    /* sanadora que destaca: más grande, con canas, su anillo de luz y su ficha en la vista de cerca */
    function sanadora(K, anim, x, z, giro, op) {
      op.escala = op.escala || 1.15;
      op.canas = op.canas !== false;
      var y0 = op.y || 0;                                  /* sobre algo (el andén de la estación) */
      if (!y0) K.en(x, 0, z, 0, function () { this.cilindro(0.3, 0.32, 0.026, 16, P.laja); });     /* piso de laja */
      movil(anim, op.mov || 'respira', x, z, giro, op.figura || function () { mujer(this, op); }, y0 ? { y: y0 } : null);   /* op.figura: otra figura (las mujeres de hoy) */
      anim.destello.push([x, 0.04 + y0, z]);
      if (op.info) anim.puntos.push({ titulo: op.info[0], texto: op.info[1], corto: op.info[2] || '', x: x, y: 0.55 + y0, z: z });
    }

    /* letrero de la entrada (postes en la maqueta; la tabla pintada se dibuja aparte) */
    function letrero(K, anim, x, z, giro, texto, sub) {
      K.en(x, 0, z, giro, function () { postesLetrero(this, 1.0, 0.98); this.en(0, 0.82, 0, 0, function () { this.caja(0.92, 0.24, 0.03, P.maderaOsc); }); });
      anim.letreros.push({ x: x, y: 0.82, z: z, giro: giro, ancho: 0.92, alto: 0.24, texto: texto, sub: sub });
    }

    function puebloSalud(K, anim) {
      var Y = 0.06;
      /* base de madera con filete de latón y terreno */
      K.en(0, -0.16, 0, 0, function () { this.caja(10.4, 0.32, 17.4, P.maderaOsc); });
      K.en(0, -0.005, 0, 0, function () { this.caja(10.5, 0.03, 17.5, hex('#b8913e')); });
      K.en(0, Y / 2, 0, 0, function () { this.caja(10, Y, 17, P.tierra); });
      for (var i = 0; i < 50; i++) {
        K.en(entre(-4.8, 4.8), Y, entre(-8.2, 8.2), entre(0, 3), function () {
          this.escalar(entre(0.18, 0.45), 0.025, entre(0.18, 0.45)).esfera(1, 7, 4, azar() < 0.5 ? P.pasto : P.pastoSeco, true);
        });
      }
      /* calles y plaza */
      K.en(0, Y + 0.004, 0, 0, function () { this.caja(1.0, 0.012, 17, P.camino); });            /* calle principal */
      K.en(0, Y + 0.005, -3.6, 0, function () { this.caja(10, 0.012, 0.8, P.camino); });          /* calle de atrás */
      K.en(0, Y + 0.005, 3.8, 0, function () { this.caja(10, 0.012, 0.8, P.camino); });           /* calle de adelante */
      K.en(2.7, Y + 0.006, 0.1, 0, function () { this.caja(4.4, 0.014, 6.6, P.plaza); });         /* plaza */

      K.guardar().mover(0, Y, 0);

      /* ================= LA PLAZA: capilla, tianguis, pozo y niños ================= */
      K.en(3.6, 0, -1.75, 0, function () { capilla(this, true); });
      movil(anim, 'campana', 2.65, -0.8, 0, function () {
        this.en(0, 0.0, 0, 0, function () { this.caja(0.03, 0.03, 0.2, P.maderaOsc); });
        this.en(0, -0.08, 0, 0, function () { this.esfera(0.07, 8, 6, P.bronce); });
      }, { y: 1.56 });
      K.en(1.25, 0, -2.5, 0, function () { pirul(this, 1.15); });
      /* puesto de la yerbera: manojos, raíces y semillas */
      K.en(1.75, 0, 0.9, 0, function () {
        [[-0.32, -0.22], [0.32, -0.22], [-0.32, 0.22], [0.32, 0.22]].forEach(function (q) { this.en(q[0], 0.33, q[1], 0, function () { this.cilindro(0.015, 0.018, 0.66, 5, P.madera); }); }, this);
        for (var r = 0; r < 6; r++) this.en(-0.3 + r * 0.12, 0.68, 0, 0, function () { this.girarX(0.12).caja(0.12, 0.012, 0.56, r % 2 ? P.lienzo : P.rebozos[2]); });
        mesita(this, 0.6, 0.38);
        [P.hierba, P.ruda, P.romero, P.hierba, P.florAm, P.ruda].forEach(function (c, k) { this.en(-0.24 + k * 0.095, 0.25, entre(-0.08, 0.08), 0, function () { this.girarZ(Math.PI / 2).cilindro(0.018, 0.03, 0.11, 6, c); }); }, this);
        [-0.25, 0, 0.25].forEach(function (x, k) { this.en(x, 0.62, 0.1, 0, function () { manojo(this, [P.hierba, P.florAm, P.romero][k]); }); }, this);
        this.en(0, 0.01, 0.42, 0, function () { this.caja(0.6, 0.01, 0.3, P.petate); });
        [[-0.2, P.raiz], [0, P.semilla], [0.2, P.florAm]].forEach(function (q) { this.en(q[0], 0.015, 0.42, 0, function () { jicara(this, q[1]); }); }, this);
        this.en(0, 0, -0.38, 0, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[4], rebozo: P.rebozos[0], cabezaRebozo: true, accion: { tipo: 'despachar', lados: [1], herramienta: HERR.hierbas } }); });
        this.en(0.5, 0, 0.65, Math.PI + 0.5, function () { mujer(this, { falda: P.faldas[2], rebozo: P.rebozos[1], brazos: 'frente' }); });
        this.en(0.7, 0, 0.45, 0, function () { canasta(this, P.hierba); });
      });
      /* puesto de la ollera */
      K.en(3.9, 0, 1.3, 0, function () {
        this.en(0, 0.006, 0, 0, function () { this.caja(0.8, 0.01, 0.5, P.petate); });
        [[-0.28, 0.08, 0], [-0.08, 0.1, 1], [0.13, 0.07, 0], [0.3, 0.09, 1]].forEach(function (q) { this.en(q[0], 0, -0.05, 0, function () { olla(this, q[1], q[2] ? P.barroOsc : P.barro); }); }, this);
        [-0.2, 0.05, 0.28].forEach(function (x) { this.en(x, 0.012, 0.16, 0, function () { this.cilindro(0.07, 0.05, 0.03, 9, P.barro); }); }, this);   /* cazuelas */
        this.en(0, 0, 0.42, Math.PI, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[3], accion: { tipo: 'despachar', lados: [-1], bx: -1.0, fase: 2 } }); });
      });
      /* pozo del pueblo: dos mujeres platican con sus cántaros */
      K.en(4.3, 0, -0.05, 0, function () {
        this.en(0, 0.16, 0, 0, function () { this.cilindro(0.28, 0.3, 0.32, 12, P.piedra); });
        this.en(0, 0.325, 0, 0, function () { this.cilindro(0.2, 0.2, 0.012, 12, hex('#2f4a5a')); });
        [-0.26, 0.26].forEach(function (x) { this.en(x, 0.5, 0, 0, function () { this.cilindro(0.025, 0.03, 0.68, 6, P.madera); }); }, this);
        this.en(0, 0.82, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.025, 0.025, 0.6, 6, P.maderaOsc); });
      });
      movil(anim, 'sube', 4.3, -0.05, 0, function () {
        this.cilindro(0.06, 0.045, 0.09, 8, P.cubeta);
        this.en(0, 0.22, 0, 0, function () { this.cilindro(0.004, 0.004, 0.36, 3, P.zacate); });
      }, { y: 0.45 });
      K.en(3.65, 0, 0.1, Math.PI / 2, function () { mujer(this, { brazos: 'cantaro', falda: P.faldas[0], rebozo: P.rebozos[1] }); });
      K.en(3.85, 0, 0.5, Math.PI - 0.4, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[4], cabezaRebozo: true }); });
      K.en(4.0, 0, 0.65, 0, function () { olla(this, 0.07); });
      /* niños jugando a la pelota (la pelota rebota sola) y un abuelo en su banca */
      movil(anim, 'salta', 1.3, 2.7, Math.PI / 2, function () { infante(this, P.azul, 'arriba'); });
      movil(anim, 'salta', 2.6, 2.6, -Math.PI / 2, function () { infante(this, P.rojo, 'arriba'); });
      movil(anim, 'salta', 1.95, 3.05, Math.PI, function () { infante(this, P.rosa, 'arriba'); });
      anim.pelota.push({ a: [1.4, 0.05, 2.7], b: [2.5, 0.05, 2.6], alto: 0.45 });
      K.en(4.4, 0, 2.6, 0, function () {
        this.en(0, 0.17, 0, 0, function () { this.caja(0.5, 0.03, 0.16, P.madera); });
        [-0.2, 0.2].forEach(function (x) { this.en(x, 0.085, 0, 0, function () { this.caja(0.04, 0.17, 0.14, P.maderaOsc); }); }, this);
      });
      K.en(4.4, 0, 2.55, Math.PI, function () { hombre(this, { pose: 'sentado', sarape: true }); });

      /* ================= ATRÁS A LA DERECHA: casas del pueblo y corral ================= */
      K.en(1.75, 0, -7.4, 0, function () { casaPueblo(this, { w: 1.9, d: 1.3, h: 0.95, muro: P.ocre, banda: P.adobeOsc, techo: 'terrado', puerta: 0.4 }); });
      K.en(3.85, 0, -7.55, 0, function () { casaPueblo(this, { w: 1.6, d: 1.2, h: 0.85, muro: P.adobe, techo: 'teja', puerta: -0.3 }); });
      K.en(1.5, 0, -5.15, 0, function () { casaPueblo(this, { w: 1.3, d: 1.0, h: 0.8, muro: P.cal, banda: P.rosa, techo: 'teja', puerta: 0.1 }); });
      anim.humo.push([2.3, 1.15, -7.6]); anim.humo.push([4.2, 1.25, -7.55]);
      K.en(3.75, 0, -5.2, 0, function () {                                                        /* corral de varas con el burro */
        [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5], [0, -0.5], [0, 0.5]].forEach(function (q) { this.en(q[0], 0.22, q[1], 0, function () { this.cilindro(0.02, 0.025, 0.44, 5, P.madera); }); }, this);
        [0.15, 0.32].forEach(function (y) {
          this.en(0, y, -0.5, 0, function () { this.caja(1.2, 0.025, 0.025, P.madera); });
          this.en(0, y, 0.5, 0, function () { this.caja(1.2, 0.025, 0.025, P.madera); });
          this.en(-0.6, y, 0, 0, function () { this.caja(0.025, 0.025, 1.0, P.madera); });
          this.en(0.6, y, 0, 0, function () { this.caja(0.025, 0.025, 1.0, P.madera); });
        }, this);
        this.en(0, 0, 0, 0.4, function () { burro(this, true); });
        this.en(0.35, 0.03, -0.3, 0, function () { this.escalar(1, 0.5, 1).esfera(0.12, 7, 4, P.zacate); });   /* pastura */
      });
      K.en(4.6, 0, -8.15, 0, function () { pirul(this, 1.1); });
      K.en(0.85, 0, -8.2, 0, function () { maguey(this, 0.9); });

      /* ================= TEMAZCAL (atrás a la izquierda) ================= */
      tramo(K, -4.8, -8.4, -0.6, -8.4); tramo(K, -4.8, -8.4, -4.8, -4.05); tramo(K, -0.6, -8.4, -0.6, -4.05);
      tramo(K, -4.8, -4.05, -2.6, -4.05); tramo(K, -1.5, -4.05, -0.6, -4.05);
      K.en(-3.5, 0, -7.55, 0, function () { casaPueblo(this, { w: 1.8, d: 1.1, h: 0.85, muro: P.adobe, techo: 'teja', puerta: 0.3 }); });
      K.en(-1.6, 0, -6.4, 0, function () {
        this.escalar(1, 0.85, 1).esfera(0.7, 14, 10, P.adobe, true);
      });
      K.en(-1.6, 0, -6.4, 0, function () {
        this.en(0, 0.17, 0.66, 0, function () { this.caja(0.34, 0.34, 0.1, P.adobeOsc); });
        this.en(0, 0.15, 0.72, 0, function () { this.caja(0.24, 0.26, 0.04, P.negro); });          /* puerta baja */
        this.en(0.68, 0.15, 0, 0, function () { this.caja(0.3, 0.3, 0.34, P.adobeOsc); });          /* hornilla */
        this.en(0.84, 0.12, 0, 0, function () { this.caja(0.02, 0.14, 0.16, P.carbon); });
        for (var l = 0; l < 5; l++) this.en(1.05, 0.03, -0.25 + l * 0.11, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.025, 0.025, 0.32, 5, P.tronco); });
        this.en(0, 0.008, 0.98, 0, function () { this.caja(0.5, 0.012, 0.32, P.petate); });
        [[-0.28, 0.95], [-0.36, 1.02]].forEach(function (q) { this.en(q[0], 0.02, q[1], 0.3, function () { this.girarZ(Math.PI / 2).cilindro(0.01, 0.03, 0.2, 5, P.hierba); }); }, this);
        for (var pc = 0; pc < 5; pc++) this.en(0.5 + entre(-0.04, 0.04), 0.3, -0.12 + pc * 0.05, 0, function () { this.esfera(0.03, 5, 4, P.piedraOsc); });
        this.en(0.4, 0, 0.85, 0, function () { olla(this, 0.07, P.barroOsc); });
        this.en(0.62, 0, 0.75, 0, function () { jicara(this, hex('#6e8f4a')); });
      });
      anim.fuego.push([-1.6 + 0.86, 0.12, -6.4]);
      anim.humo.push([-1.6 + 0.68, 0.33, -6.4]);
      /* la recién parida con su bebé, a la puerta del temazcal (la partera la trae a bañarse) */
      movil(anim, 'arrulla', -2.35, -5.2, 0.6, function () { mujer(this, { brazos: 'bebe', falda: P.faldas[3], rebozo: P.rebozos[3], cabezaRebozo: true }); });
      K.en(-3.0, 0, -5.6, 0, function () { canasta(this, P.hierba); });
      K.en(-4.3, 0, -5.0, 0, function () { nopal(this, 1.1); });
      K.en(-4.3, 0, -6.4, 0, function () { maguey(this, 0.9); });

      /* ================= SOBADORA (en medio, a la izquierda) ================= */
      tramo(K, -4.8, -3.2, -0.6, -3.2); tramo(K, -4.8, -3.2, -4.8, 0.1);
      tramo(K, -0.6, -3.2, -0.6, -1.55); tramo(K, -0.6, -0.55, -0.6, 0.1); tramo(K, -4.8, 0.1, -0.6, 0.1);
      K.en(-3.3, 0, -2.55, 0, function () { casaPueblo(this, { w: 2.2, d: 1.0, h: 0.95, muro: P.cal, banda: P.azul, techo: 'terrado', puerta: 0.5 }); });
      K.en(-3.0, 0, -1.25, 0, function () {
        [[-1.1, -0.45], [1.1, -0.45], [-1.1, 0.45], [1.1, 0.45]].forEach(function (q) { this.en(q[0], 0.45, q[1], 0, function () { this.cilindro(0.032, 0.04, 0.9, 6, P.madera); }); }, this);
        this.en(0, 0.92, -0.45, 0, function () { this.caja(2.35, 0.05, 0.06, P.maderaOsc); });
        this.en(0, 0.92, 0.45, 0, function () { this.caja(2.35, 0.05, 0.06, P.maderaOsc); });
        for (var v = 0; v < 7; v++) this.en(-1.05 + v * 0.35, 0.96, 0, 0, function () { this.caja(0.05, 0.04, 1.05, P.madera); });
        this.en(0, 0.99, 0, 0, function () { this.caja(2.4, 0.02, 1.1, P.zacate); });
        [P.hierba, P.ruda, P.romero, P.florAm, P.hierba, P.florBl, P.ruda, P.romero, P.florMo].forEach(function (c, k) { this.en(-1.0 + k * 0.25, 0.89, 0.45, 0, function () { manojo(this, c); }); }, this);
        this.en(-0.3, 0.01, 0.0, 0, function () { this.caja(0.9, 0.012, 0.5, P.petate); });
        for (var t = 0; t < 6; t++) this.en(-0.71 + t * 0.165, 0.018, 0.0, 0, function () { this.caja(0.015, 0.004, 0.5, P.zacate); });
        this.en(-0.3, 0.02, 0.0, -Math.PI / 2, function () { mujer(this, { pose: 'acostada', embarazada: true, falda: P.faldas[1], rebozo: P.rebozos[1] }); });
        this.en(0.3, 0, -0.25, 0, function () { jicara(this, P.aceite); });
        this.en(-0.95, 0, -0.25, 0, function () { anafre(this); });
        this.en(0.75, 0, -0.15, 0, function () { mesita(this, 0.36, 0.26); this.en(-0.08, 0.27, 0, 0, function () { frasco(this, P.vidrioAm); }); this.en(0.06, 0.27, 0.04, 0, function () { frasco(this, P.vidrioVe); }); this.en(0.08, 0.25, -0.07, 0, function () { this.escalar(1, 0.4, 1).esfera(0.05, 6, 4, P.hierba); }); });
      });
      anim.fuego.push([-3.0 - 0.95, 0.12, -1.25 - 0.25, 0.4]);
      sanadora(K, anim, -3.3, -0.85, Math.PI, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[0], cabezaRebozo: true, accion: { tipo: 'sobar', bx: -1.15 },
        info: ['La sobadora', 'A través del tacto y la observación, las mujeres que se dedicaban a sobar atendían a personas que acudían a ellas en busca de alivio, utilizaban sus manos, rebozos y plantas medicinales, como árnica, ruda, romero y pirul. Mediante la palpación, exploraban la temperatura de la piel, la posición de los huesos, los tendones y la tensión muscular; también buscaban identificar lo que localmente se conocía como alteraciones del cuajo, relacionadas con los empachos. Estas prácticas formaban parte de los saberes populares de atención y cuidado presentes en la comunidad.', 'Sobadas y embarazo'] });
      K.en(-1.3, 0, -0.5, 0, function () { olla(this, 0.09); });
      for (var m = 0; m < 4; m++) K.en(-4.4 + m * 0.24, 0, -1.95, 0, function () { maceta(this, m % 2 ? P.hierba : P.ruda, [P.florAm, P.florBl, P.florMo][m % 3]); });
      letrero(K, anim, -0.62, -1.05, Math.PI / 2, 'SOBADORAS', '');

      /* ================= SANADORA (en medio, a la izquierda, adelante) ================= */
      tramo(K, -4.8, 0.1, -4.8, 3.4); tramo(K, -0.6, 0.1, -0.6, 1.4); tramo(K, -0.6, 2.4, -0.6, 3.4); tramo(K, -4.8, 3.4, -0.6, 3.4);
      K.en(-3.55, 0, 0.85, 0, function () { casaPueblo(this, { w: 1.9, d: 1.0, h: 0.85, muro: P.ocre, banda: P.verdeBanda, techo: 'teja', puerta: 0.4 }); });
      /* huerto medicinal */
      K.en(-3.55, 0, 2.55, 0, function () {
        this.en(0, 0.03, 0, 0, function () { this.caja(1.9, 0.05, 1.0, P.adobeOsc); });
        [-0.95, 0.95].forEach(function (x) { this.en(x, 0.06, 0, 0, function () { this.caja(0.05, 0.09, 1.04, P.piedraOsc); }); }, this);
        [-0.5, 0.5].forEach(function (z) { this.en(0, 0.06, z, 0, function () { this.caja(1.94, 0.09, 0.05, P.piedraOsc); }); }, this);
        var hil = [[P.ruda, null], [P.hierba, P.florBl], [P.romero, P.florMo]];
        for (var h = 0; h < 3; h++) for (var p = 0; p < 6; p++) this.en(-0.75 + p * 0.3, 0.055, -0.3 + h * 0.3, 0, function () { planta(this, hil[h][0], hil[h][1], entre(0.08, 0.13)); });
        this.en(1.25, 0.0, -0.2, 0, function () { sabila(this, 1); });
        this.en(1.25, 0.0, 0.2, 0, function () { sabila(this, 0.8); });
      });
      /* altarcito con su santo y veladoras */
      K.en(-1.25, 0, 0.55, 0, function () {
        mesita(this, 0.4, 0.26);
        this.en(0, 0.33, -0.06, 0, function () { this.caja(0.08, 0.2, 0.03, P.rebozos[1]); this.mover(0, 0.12, 0).esfera(0.03, 6, 4, P.piel); });
        [-0.13, 0.13].forEach(function (x) { this.en(x, 0.27, 0.05, 0, function () { this.cilindro(0.015, 0.015, 0.06, 6, P.lienzo); }); }, this);
        [-0.06, 0.07].forEach(function (x) { this.en(x, 0.25, 0.08, 0, function () { this.esfera(0.02, 5, 3, P.florAm); }); }, this);
      });
      anim.fuego.push([-1.38, 0.3, 0.6, 0.18]); anim.fuego.push([-1.12, 0.3, 0.6, 0.18]);   /* veladoras */
      /* una vecina corta hierbas de su huerto (de ahí salen el aceite de la sobadora y las pomadas de la huesera) */
      movil(anim, 'atenta', -1.85, 1.75, 0.6, function () { mujer(this, { brazos: 'frente', falda: P.faldas[3], rebozo: P.rebozos[2], accion: { tipo: 'cortar', herramienta: HERR.hierbas } }); });
      K.en(-2.25, 0, 1.6, 0, function () { canasta(this, P.ruda); });
      K.en(-1.6, 0, 2.05, Math.PI + 0.6, function () { infante(this, P.florMo); });
      /* LA CURANDERA (Salud · Curanderas): hace una limpia con su manojo de hierbas a una vecina, junto al altarcito */
      sanadora(K, anim, -2.0, 1.2, Math.PI / 2, { brazos: 'frente', falda: P.faldas[2], rebozo: P.rebozos[2], cabezaRebozo: true, accion: { tipo: 'limpiar', herramienta: HERR.hierbas },
        info: ['La curandera', 'Con amplios conocimientos de medicina tradicional, las curanderas atendían a quienes acudían a ellas por malestares como susto, mal de ojo, mollera sumida, cuajo y empacho. También realizaban limpias y recurrían a plantas de la región, como manzanilla, ajenjo, estafiate, romero, ruda, pirul, epazote y toronjil.', 'Limpias y remedios'] });
      movil(anim, 'respira', -1.38, 1.2, -Math.PI / 2, function () { mujer(this, { falda: P.faldas[1], rebozo: P.rebozos[4], cabezaRebozo: true }); });   /* a quien le hacen la limpia */
      letrero(K, anim, -0.62, 1.9, Math.PI / 2, 'CURANDERAS', '');

      /* ================= PARTERA (adelante a la izquierda) ================= */
      tramo(K, -4.8, 4.3, -0.6, 4.3); tramo(K, -4.8, 4.3, -4.8, 8.4); tramo(K, -4.8, 8.4, -0.6, 8.4);
      tramo(K, -0.6, 4.3, -0.6, 5.5); tramo(K, -0.6, 6.6, -0.6, 8.4);
      K.en(-3.2, 0, 5.0, 0, function () {
        casaPueblo(this, { w: 2.3, d: 1.1, h: 1.0, muro: P.cal, banda: P.azul, techo: 'terrado', puerta: 0.5 });
        this.en(0.8, 1.25, 0, 0, function () { this.caja(0.035, 0.36, 0.035, P.madera); this.mover(0, 0.07, 0).caja(0.2, 0.035, 0.035, P.madera); this.en(0, 0, 0.03, 0, function () { this.esfera(0.03, 5, 3, P.florAm); }); });   /* cruz de mayo */
        this.en(-0.5, 1.085, -0.15, 0, function () { this.caja(0.7, 0.01, 0.5, P.petate); });
        for (var hz = 0; hz < 6; hz++) this.en(-0.75 + (hz % 3) * 0.25, 1.1, -0.28 + Math.floor(hz / 3) * 0.25, 0, function () { this.escalar(1, 0.3, 1.6).esfera(0.05, 6, 4, hz % 2 ? P.hierba : P.florAm); });
      });
      for (var mp = 0; mp < 5; mp++) K.en(-4.4 + mp * 0.24, 0, 5.7, 0, function () { maceta(this, mp % 2 ? P.hierba : P.ruda, [P.florAm, P.florBl, P.florMo][mp % 3]); });
      /* tendedero con lienzos y pañales */
      K.en(-3.2, 0, 7.6, 0, function () {
        [-1.1, 1.1].forEach(function (x) { this.en(x, 0.42, 0, 0, function () { this.cilindro(0.025, 0.03, 0.84, 6, P.madera); }); }, this);
        this.en(0, 0.8, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.004, 0.004, 2.2, 3, P.zacate); });
      });
      [[-0.8, 0.24, P.lienzo], [-0.5, 0.12, P.lienzo], [-0.28, 0.12, P.lienzo], [0, 0.22, P.rebozos[0]], [0.3, 0.24, P.lienzo], [0.6, 0.12, P.florMo], [0.85, 0.18, P.lienzo]].forEach(function (q) {
        movil(anim, 'mece', -3.2 + q[0], 7.6, 0, function () { this.mover(0, -q[1] / 2, 0).caja(q[1] > 0.15 ? 0.22 : 0.13, q[1], 0.008, q[2]); }, { y: 0.8 });
      });
      K.en(-2.0, 0, 6.9, 0, function () { tina(this); });
      movil(anim, 'atenta', -2.0, 7.22, Math.PI, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[1], inclina: 0.4, accion: { tipo: 'tallar', bx: -0.85, herramienta: HERR.trapo } }); });   /* lavando los lienzos: talla en la tina */
      K.en(-4.3, 0, 8.0, 0, function () { maguey(this, 0.9); });
      /* LA PARTERA sale con el recién nacido en brazos; el campesino llega a buscarla */
      sanadora(K, anim, -1.35, 6.05, Math.PI / 2, { brazos: 'bebe', escala: 1.2, falda: P.faldaPartera, rebozo: P.rebozoPartera, delantal: true, mov: 'arrulla',
        info: ['La partera', 'A partir de conocimientos transmitidos de generación en generación, las parteras acompañaban durante el embarazo y el nacimiento de las nuevas vidas. Realizaban masajes en el vientre para acomodar al bebé y atendían los partos, ya fuera en sus propias casas o trasladándose hasta los hogares de quienes solicitaban su acompañamiento. Después del nacimiento, recomendaban acudir al temazcal y realizar baños con distintas plantas medicinales, como parte de los cuidados destinados a la recuperación del cuerpo.', 'Partos y recién nacidos'] });
      K.en(-1.55, 0, 6.3, 0.3, function () {
        this.en(0, 0.07, 0, 0, function () { this.caja(0.12, 0.13, 0.06, P.rebozoPartera); });
        this.en(0, 0.07, 0.032, 0, function () { this.caja(0.1, 0.02, 0.005, P.lienzo); });
      });
      K.en(0.05, 0, 6.05, -Math.PI / 2, function () { hombre(this, { brazos: 'sombrero' }); });
      letrero(K, anim, -0.62, 6.05, Math.PI / 2, 'PARTERAS', '');

      /* ================= HUESERA (adelante a la derecha) ================= */
      tramo(K, 0.6, 4.3, 4.8, 4.3); tramo(K, 4.8, 4.3, 4.8, 8.4); tramo(K, 0.6, 8.4, 4.8, 8.4);
      tramo(K, 0.6, 4.3, 0.6, 5.1); tramo(K, 0.6, 6.1, 0.6, 8.4);
      K.en(3.3, 0, 7.6, Math.PI, function () { casaPueblo(this, { w: 2.2, d: 1.1, h: 0.9, muro: P.adobe, banda: P.adobeOsc, techo: 'teja', puerta: 0.4 }); });
      /* cocina de humo con su fogón, y la nuera moliendo en el metate */
      K.en(4.15, 0, 5.3, 0, function () {
        this.en(0.3, 0.38, 0, 0, function () { this.caja(0.07, 0.76, 1.1, P.adobe); });
        this.en(-0.2, 0.38, -0.52, 0, function () { this.caja(1.0, 0.76, 0.07, P.adobe); });
        this.en(-0.2, 0.38, 0.52, 0, function () { this.caja(1.0, 0.76, 0.07, P.adobe); });
        [[-0.68, -0.52], [-0.68, 0.52]].forEach(function (q) { this.en(q[0], 0.4, q[1], 0, function () { this.cilindro(0.03, 0.035, 0.8, 6, P.madera); }); }, this);
        this.en(-0.2, 0.76, 0, 0, function () { this.piramide(1.35, 0.55, 1.35, P.zacate); });
        this.en(-0.05, 0, 0, 0, function () {
          [0, 2.1, 4.2].forEach(function (a) { this.en(Math.cos(a) * 0.11, 0.05, Math.sin(a) * 0.11, a, function () { this.caja(0.08, 0.1, 0.08, P.piedraOsc); }); }, this);
          this.en(0, 0.105, 0, 0, function () { this.cilindro(0.15, 0.15, 0.012, 12, P.carbon); });
          this.en(0.04, 0.12, 0.04, 0, function () { this.cilindro(0.045, 0.045, 0.006, 8, hex('#e8d9a8')); });
        });
        this.en(0.15, 0, 0.35, 0, function () { olla(this, 0.08); });
        this.en(0.15, 0, -0.35, 0, function () { olla(this, 0.1, P.barroOsc); });
        this.en(-0.5, 0, -0.3, 0, function () { molcajete(this); });
      });
      anim.fuego.push([4.1, 0.05, 5.3]);
      anim.humo.push([3.95, 1.25, 5.3]);
      K.en(3.15, 0, 5.75, 0, function () {
        this.en(0, 0.06, 0, 0, function () {
          this.girarX(0.18).caja(0.3, 0.04, 0.2, P.piedraOsc);
          [[-0.11, -0.07], [0.11, -0.07], [0, 0.07]].forEach(function (q) { this.en(q[0], -0.04, q[1], 0, function () { this.caja(0.04, 0.06, 0.04, P.piedraOsc); }); }, this);
        });
        this.en(0.24, 0, 0.1, 0, function () { jicara(this, hex('#e9d27a')); });
      });
      movil(anim, 'atenta', 3.15, 5.47, 0, function () { mujer(this, { pose: 'rodillas', inclina: 0.45, brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[3], accion: { tipo: 'tallar', bx: -0.7, ax: 0.25, herramienta: HERR.metlapil } }); });   /* muele en el metate: la mano va y viene */
      /* LA HUESERA acomoda el brazo del campesino; tablillas, vendas y pomada en la mesa */
      K.en(1.55, 0, 5.6, Math.PI / 2, function () { banco(this); hombre(this, { pose: 'sentado', brazos: 'extendido' }); });
      sanadora(K, anim, 1.95, 5.7, -Math.PI / 2 - 0.2, { brazos: 'frente', falda: P.faldas[4], rebozo: P.rebozos[3], delantal: true, accion: { tipo: 'sobar', bx: -0.8 },
        info: ['La huesera', 'Las hueseras utilizaban el tacto para identificar fracturas, fisuras y huesos zafados. Su tratamiento consistía en acomodar la parte afectada e inmovilizarla, poniendo en práctica conocimientos tradicionales sobre el cuerpo y la atención de lesiones.', 'Huesos y torceduras'] });
      K.en(1.85, 0, 6.25, 0, function () {
        mesita(this, 0.36, 0.26);
        [[-0.1, 0.02], [-0.06, 0.04], [-0.02, 0.06]].forEach(function (q) { this.en(q[0], 0.245, q[1] - 0.06, 0, function () { this.caja(0.03, 0.01, 0.16, P.madera); }); }, this);
        [0.06, 0.12].forEach(function (x) { this.en(x, 0.26, 0.05, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.022, 0.022, 0.05, 8, P.lienzo); }); }, this);
        this.en(0.1, 0.25, -0.06, 0, function () { this.cilindro(0.03, 0.03, 0.03, 8, P.barro); });
      });
      K.en(1.2, 0, 6.3, 0.4, function () { mujer(this, { falda: P.faldas[2], rebozo: P.rebozos[4], cabezaRebozo: true }); });   /* la esposa espera */
      [[2.55, 6.76], [2.82, 6.76], [3.6, 6.6]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.25, rz: 0.2 }); });
      movil(anim, 'picotea', 4.2, 6.6, 0, function () { guajolote(this); }, { rx: 0.2, rz: 0.3 });
      K.en(4.4, 0, 8.0, 0, function () { nopal(this, 1.1); });
      letrero(K, anim, 0.62, 5.6, -Math.PI / 2, 'HUESERAS', '');

      /* ================= LA VIDA EN LAS CALLES (todos caminan, van y vienen) ================= */
      movil(anim, 'camina', 0, -7.5, 0, function () {                                             /* el arriero con su burro */
        burro(this); this.en(-0.3, 0, 0.22, 0, function () { hombre(this, { brazos: 'frente' }); });
      }, { ruta: [[0.05, -7.6], [0.05, -4.2]], vel: 0.22 });
      movil(anim, 'camina', 0.2, 2.2, 0, function () { mujer(this, { brazos: 'cantaro', falda: P.faldas[0], rebozo: P.rebozos[3] }); },
        { ruta: [[0.25, 1.6], [0.25, 8.0]], vel: 0.3 });
      movil(anim, 'camina', -2.8, 3.8, 0, function () { hombre(this, { sarape: true }); }, { ruta: [[-4.6, 3.75], [-0.72, 3.83], [-0.25, 3.2], [-0.25, -2.6]], vel: 0.32 });
      movil(anim, 'camina', -3.3, -3.55, 0, function () { mujer(this, { falda: P.faldas[2], rebozo: P.rebozos[1], brazos: 'bebe' }); },
        { ruta: [[-4.6, -3.55], [-0.85, -3.55]], vel: 0.26 });
      movil(anim, 'camina', 3.0, -3.6, 0, function () {                                           /* madre e hijo */
        mujer(this, { falda: P.faldas[4], rebozo: P.rebozos[0], cabezaRebozo: true }); this.en(0.22, 0, -0.05, 0, function () { infante(this, P.azul); });
      }, { ruta: [[0.9, -3.6], [4.7, -3.6]], vel: 0.25 });
      movil(anim, 'camina', 1.0, -0.5, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[2], brazos: 'frente' }); this.en(0.0, 0, 0.16, 0, function () { canasta(this, P.florAm); }); },
        { ruta: [[0.9, -0.6], [2.9, 0.2], [3.3, 2.0], [1.1, 1.9]], vel: 0.24 });
      movil(anim, 'camina', 0.3, 7.8, 0, function () { mujer(this, { falda: P.faldas[1], rebozo: P.rebozos[4] }); }, { ruta: [[-0.2, 8.0], [-0.2, 4.6]], vel: 0.28 });
      movil(anim, 'deambula', -0.1, -1.6, 0, function () { perro(this); }, { rx: 0.25, rz: 1.1, vel: 0.35 });
      /* DE NOCHE (solo con «Noche» en la vista de cerca): el esposo llegó con su farol por la partera,
         que sale con su maletín y su rebozo rumbo a un parto al otro lado del pueblo */
      movil(anim, 'camina', -1.0, 5.9, 0, function () {
        mujer(this, { escala: 1.15, canas: true, falda: P.faldaPartera, rebozo: P.rebozoPartera, brazos: 'frente', delantal: true, cabezaRebozo: true });
        this.en(0, 0.34, 0.19, 0, function () { this.caja(0.15, 0.1, 0.07, P.negro); this.mover(0, 0.065, 0).caja(0.07, 0.03, 0.012, P.negro); });   /* maletín */
        this.en(0.02, 0, 0.5, 0, function () {
          hombre(this, { brazos: 'frente' });
          this.en(0.07, 0.4, 0.17, 0, function () {                                                 /* farol de hojalata */
            this.caja(0.07, 0.008, 0.07, P.negro); this.mover(0, 0.1, 0).caja(0.07, 0.008, 0.07, P.negro);
            [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { this.en(q[0] * 0.032, -0.05, q[1] * 0.032, 0, function () { this.caja(0.008, 0.1, 0.008, P.negro); }); }, this);
            this.mover(0, 0.03, 0).cilindro(0.003, 0.003, 0.06, 4, P.negro);
          });
        });
      }, { ruta: [[-0.93, 6.05], [-0.45, 6.05], [-0.3, 5.8], [-0.3, -3.6], [-0.71, -3.65], [-3.4, -3.55]], vel: 0.2, noche: true, farol: [0.09, 0.45, 0.67] });
      [[0.25, -1.2], [-0.2, 4.6], [-2.61, -6.65], [-3.95, 1.72]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.2, rz: 0.25 }); });
      /* pájaros que dan vueltas sobre el pueblo */
      [[0, -2, 3.2, 2.3, 0.22], [1.5, 1, 2.4, 2.45, -0.28], [-1.5, 3, 2.8, 2.2, 0.25]].forEach(function (q) {
        movil(anim, 'vuela', q[0], q[1], 0, function () {
          this.caja(0.04, 0.025, 0.11, P.negro);
          [-1, 1].forEach(function (l) { this.en(l * 0.075, 0.015, 0, 0, function () { this.girarZ(l * 0.4).caja(0.14, 0.006, 0.05, P.negro); }); }, this);
        }, { radio: q[2], y: q[3], vel: q[4] });
      });
      /* mariposas sobre el huerto */
      [[-3.8, 2.5, P.florAm], [-3.2, 2.7, P.lienzo], [-3.5, 2.3, P.florMo]].forEach(function (q) {
        movil(anim, 'mariposa', q[0], q[1], 0, function () { [-1, 1].forEach(function (l) { this.en(l * 0.022, 0, 0, 0, function () { this.girarZ(l * 0.5).caja(0.04, 0.004, 0.035, q[2]); }); }, this); }, { y: 0.35 });
      });

      K.soltar();
      return { alto: 2.1, ancho: 10.5, largo: 17.5, suelo: Y, telon: 'teotihuacan' };
    }


    /* ================== EL PUEBLO DE LAS MUJERES QUE VENDÍAN (Valle de Teotihuacán, 1905–1990) ==================
       Un pueblo del valle como se veía en el siglo XX, visto desde arriba: casas de adobe encaladas
       con techo de terrado y su pretil, zoclo de almagre, solares cercados con órganos y bardas de
       piedra, magueyes de pulque, pirules, calles de tierra, la vía del Ferrocarril Mexicano con su
       estación, su marquesina de lámina y su tanque de agua para las locomotoras de vapor, y al
       fondo, pintados en el telón como en los dioramas de museo, el Cerro Gordo y el paisaje del valle.
       Repartidas por el pueblo, cada una con su letrero pintado a mano, están las seis formas en que
       las mujeres comerciaban:
         · la TIENDA de abarrotes de LAS PIPINAS (dos mujeres), con mostrador, báscula, costales y estantes,
         · el TREN: en el andén las vendedoras esperan el tren con tamales, gorditas y atole,
         · la TIENDITA EN CASA: una ventanita abierta a la calle con dulces, pan y refrescos,
         · el TRUEQUE: dos mujeres cambian maíz por loza y pulque sobre un petate, sin dinero,
         · el TIANGUIS: los puestos con sus toldos de manta, la marchanta y la tortillera,
         · el MOLINO de nixtamal, donde las mujeres hacen fila con sus cubetas de maíz cocido.
       La que representa a cada una destaca como en la maqueta de Salud: un poco más grande, con
       canas y un anillo de luz dorada a sus pies. El tren entra, se detiene en la estación y sigue.
       De noche: se encienden las casas y la atolera sale con su farol rumbo al tren de la noche.
       Medidas de diseño: base de 10.4 × 17.4 (igual que la de Salud) y el telón al fondo. */
    var PC = {
      fierro: hex('#2f3032'), fierroClaro: hex('#6c6f72'), lamina: hex('#8d969b'), laminaOx: hex('#8a6a50'), motor: hex('#3f5a3a'),
      toldos: [hex('#ece3cd'), hex('#e2d4b4'), hex('#d6c39b'), hex('#c4875a'), hex('#efe8d8'), hex('#b8a678')],
      naranja: hex('#e3892f'), jitomate: hex('#c8352b'), chile: hex('#3a7a2e'), chileRojo: hex('#9b2a20'), aguacate: hex('#3d5a2a'),
      maiz: hex('#e6c24f'), frijol: hex('#4a2c22'), costal: hex('#cdb68a'), refresco: hex('#5a3a22'), tapa: hex('#c9b04a'),
      vagon: hex('#6e2a22'), vagon2: hex('#2f4a3a'), dorado: hex('#c9a14a'), pan: hex('#d39a52'), flor: hex('#e05a8a'),
      masa: hex('#ece2bf'), almagre: hex('#8e3424'), organo: hex('#5d8a4f'), organoOsc: hex('#46703c'), camion: hex('#4d5f3f'),
      llanta: hex('#1f1d1b'), pulque: hex('#efeadb'), duela: hex('#7a5233'), aro: hex('#4a4744'),
      dulce: [hex('#e05a8a'), hex('#f2c94c'), hex('#6fb0d9'), hex('#f08a3c'), hex('#9b6fb0')]
    };
    function costal(K, grano) {
      K.en(0, 0.085, 0, 0, function () { this.escalar(1, 1, 0.85).cilindro(0.07, 0.085, 0.17, 8, PC.costal); });
      K.en(0, 0.175, 0, 0, function () { this.cilindro(0.075, 0.068, 0.02, 8, PC.costal); });
      K.en(0, 0.18, 0, 0, function () { this.escalar(1, 0.35, 0.85).esfera(0.066, 7, 4, grano || PC.maiz, true); });
    }
    function montonFruta(K, color, r) {                 /* frutas apiladas en pirámide */
      r = r || 0.028;
      [[0, 0, 0], [r * 1.9, 0, 0], [-r * 1.9, 0, 0], [0, 0, r * 1.9], [0, 0, -r * 1.9], [r * 0.95, r * 1.5, r * 0.95], [-r * 0.95, r * 1.5, -r * 0.95], [0, r * 2.8, 0]].forEach(function (q) {
        K.en(q[0], r + q[1], q[2], 0, function () { this.esfera(r, 6, 4, color); });
      });
    }
    function toldo(K, w, d, color) {                   /* puesto del tianguis: cuatro varas y una manta inclinada */
      [[-1, -1, 0.86], [1, -1, 0.86], [-1, 1, 0.72], [1, 1, 0.72]].forEach(function (q) {
        K.en(q[0] * w / 2, q[2] / 2, q[1] * d / 2, 0, function () { this.cilindro(0.014, 0.017, q[2], 5, P.madera); });
      });
      K.en(0, 0.8, 0, 0, function () { this.girarX(0.2).caja(w + 0.12, 0.012, d + 0.14, color); });
      K.en(0, 0.8, 0, 0, function () { this.girarX(0.2).mover(0, 0.008, 0).caja(w + 0.13, 0.004, 0.05, PC.almagre); });
    }
    function estante(K, w, h) {                         /* estante de tienda con frascos, cajas y botellas */
      K.en(0, h / 2, 0, 0, function () { this.caja(w, h, 0.03, P.maderaOsc); });
      for (var r = 0; r < 3; r++) {
        var y = 0.12 + r * (h - 0.16) / 2.5;
        K.en(0, y, 0.08, 0, function () { this.caja(w, 0.02, 0.16, P.madera); });
        for (var i = 0; i < 6; i++) {
          var x = -w / 2 + 0.08 + i * (w - 0.16) / 5, tipo = (i + r) % 3;
          K.en(x, y + 0.01, 0.08, 0, function () {
            if (tipo === 0) { this.mover(0, 0.035, 0); frasco(this, [P.vidrioAm, P.vidrioVe, P.vidrioAz][r % 3]); }
            else if (tipo === 1) this.mover(0, 0.04, 0).caja(0.06, 0.08, 0.06, PC.dulce[(i + r) % 5]);
            else { this.mover(0, 0.05, 0).cilindro(0.014, 0.017, 0.1, 6, PC.refresco); this.mover(0, 0.055, 0).cilindro(0.008, 0.008, 0.012, 5, PC.tapa); }
          });
        }
      }
    }
    function bascula(K) {
      K.en(0, 0.02, 0, 0, function () { this.caja(0.1, 0.04, 0.08, PC.fierro); });
      K.en(0, 0.07, 0, 0, function () { this.cilindro(0.008, 0.008, 0.07, 5, PC.fierroClaro); });
      K.en(0, 0.11, 0, 0, function () { this.cilindro(0.065, 0.05, 0.016, 10, PC.dorado); });
      K.en(0.05, 0.05, 0.042, 0, function () { this.caja(0.03, 0.03, 0.004, P.lienzo); });
    }
    function comal(K) {                                 /* anafre con comal y tortillas */
      anafre(K);
      K.en(0, 0.118, 0, 0, function () { this.cilindro(0.11, 0.11, 0.008, 12, P.negro); });
      for (var i = 0; i < 3; i++) K.en(-0.035 + i * 0.035, 0.125, 0, 0, function () { this.cilindro(0.032, 0.032, 0.004, 9, PC.masa); });
    }
    function castana(K) {                               /* barril de pulque (castaña) con sus aros */
      K.en(0, 0, 0, 0, function () { this.girarZ(Math.PI / 2).escalar(1, 1, 1).cilindro(0.07, 0.07, 0.2, 10, PC.duela); });
      [-0.07, 0, 0.07].forEach(function (x) { K.en(x, 0, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.074, 0.074, 0.015, 10, PC.aro); }); });
    }
    /* cerca de órganos (el cactus alto con que se cercaban los solares del valle), de (xa,za) a (xb,zb) */
    function organos(K, xa, za, xb, zb, bajo) {
      var dx = xb - xa, dz = zb - za, l = Math.sqrt(dx * dx + dz * dz), n = Math.max(2, Math.round(l / 0.085));
      for (var i = 0; i <= n; i++) {
        var f = i / n, h = entre(0.42, 0.72) * (bajo ? 0.5 : 1);          /* los del frente, más bajos: no tapan la maqueta */
        K.en(xa + dx * f + entre(-0.01, 0.01), h / 2, za + dz * f + entre(-0.01, 0.01), 0, function () { this.cilindro(0.032, 0.036, h, 6, azar() < 0.5 ? PC.organo : PC.organoOsc); });
      }
    }
    function magueyal(K, x0, z0, filas, cols, paso) {   /* surcos de magueyes de pulque */
      for (var f = 0; f < filas; f++) for (var c = 0; c < cols; c++) K.en(x0 + c * paso + (f % 2) * paso / 2, 0, z0 + f * paso * 0.85, entre(0, 3), function () { maguey(this, entre(0.55, 0.75)); });
    }
    function locomotora(K) {                           /* locomotora de vapor, mirando hacia +Z */
      K.en(0, 0.16, 0, 0, function () { this.caja(0.4, 0.07, 1.02, PC.fierro); });
      K.en(0, 0.36, 0.1, 0, function () { this.girarX(Math.PI / 2).cilindro(0.165, 0.165, 0.66, 12, PC.fierro); });
      K.en(0, 0.36, 0.44, 0, function () { this.girarX(Math.PI / 2).cilindro(0.15, 0.15, 0.03, 12, PC.fierroClaro); });
      K.en(0, 0.42, 0.465, 0, function () { this.esfera(0.05, 7, 5, P.florAm); });                       /* faro */
      K.en(0, 0.6, 0.3, 0, function () { this.cilindro(0.06, 0.05, 0.2, 8, PC.fierro); this.mover(0, 0.11, 0).cilindro(0.09, 0.055, 0.06, 8, PC.fierro); });   /* chimenea */
      K.en(0, 0.52, 0.02, 0, function () { this.esfera(0.07, 8, 6, PC.dorado, true); });                   /* domo */
      K.en(0, 0.42, -0.33, 0, function () { this.caja(0.42, 0.44, 0.34, PC.vagon); });                   /* cabina */
      K.en(0, 0.66, -0.33, 0, function () { this.caja(0.48, 0.04, 0.4, PC.fierro); });
      [-1, 1].forEach(function (l) { K.en(l * 0.211, 0.5, -0.33, 0, function () { this.caja(0.01, 0.14, 0.16, P.negro); }); });
      K.en(0, 0.1, 0.56, 0, function () { this.girarX(-0.6).caja(0.38, 0.03, 0.18, PC.fierroClaro); });   /* quitapiedras */
      [-1, 1].forEach(function (l) {
        [0.3, 0.0, -0.3].forEach(function (z) { K.en(l * 0.2, 0.11, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.11, 0.11, 0.04, 10, P.rojo); }); });
        K.en(l * 0.225, 0.11, 0, 0, function () { this.caja(0.012, 0.02, 0.62, PC.fierroClaro); });       /* biela */
      });
    }
    function vagon(K, color) {                          /* vagón de pasajeros de madera */
      K.en(0, 0.16, 0, 0, function () { this.caja(0.42, 0.06, 0.96, PC.fierro); });
      K.en(0, 0.42, 0, 0, function () { this.caja(0.5, 0.42, 0.95, color); });
      K.en(0, 0.3, 0, 0, function () { this.caja(0.505, 0.02, 0.955, PC.dorado); });                    /* filete */
      K.en(0, 0.655, 0, 0, function () { this.caja(0.56, 0.05, 1.0, PC.fierroClaro); });
      K.en(0, 0.69, 0, 0, function () { this.caja(0.3, 0.04, 0.96, PC.fierroClaro); });                  /* linternilla del techo */
      [-1, 1].forEach(function (l) {
        for (var w = 0; w < 4; w++) K.en(l * 0.252, 0.47, -0.33 + w * 0.22, 0, function () { this.caja(0.01, 0.13, 0.13, P.negro); });
        [0.32, -0.32].forEach(function (z) { K.en(l * 0.2, 0.09, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.085, 0.085, 0.04, 9, PC.fierro); }); });
      });
      [-1, 1].forEach(function (e) { K.en(0, 0.22, e * 0.5, 0, function () { this.caja(0.46, 0.03, 0.08, PC.fierro); }); });   /* plataformas */
    }
    function tanqueAgua(K) {                           /* tanque elevado para las locomotoras de vapor */
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { K.en(q[0] * 0.22, 0.45, q[1] * 0.22, 0, function () { this.cilindro(0.025, 0.03, 0.9, 6, P.maderaOsc); }); });
      [0.3, 0.6].forEach(function (y) { K.en(0, y, 0.22, 0, function () { this.caja(0.46, 0.02, 0.02, P.maderaOsc); }); K.en(0, y, -0.22, 0, function () { this.caja(0.46, 0.02, 0.02, P.maderaOsc); }); });
      K.en(0, 1.12, 0, 0, function () { this.cilindro(0.3, 0.3, 0.44, 14, PC.fierroClaro); });
      [0.95, 1.12, 1.29].forEach(function (y) { K.en(0, y, 0, 0, function () { this.cilindro(0.305, 0.305, 0.02, 14, PC.fierro); }); });
      K.en(0, 1.36, 0, 0, function () { this.cilindro(0.06, 0.32, 0.1, 14, PC.fierro); });
      K.en(-0.33, 1.0, 0, 0, function () { this.girarZ(-0.6).cilindro(0.025, 0.025, 0.36, 6, PC.fierro); });   /* el brazo que llena la locomotora */
    }
    function camion(K) {                               /* camión de redilas (años 40–60), mirando hacia +Z */
      K.en(0, 0.16, 0, 0, function () { this.caja(0.42, 0.06, 1.3, PC.fierro); });
      K.en(0, 0.26, 0.5, 0, function () { this.caja(0.34, 0.16, 0.34, PC.camion); });                   /* cofre */
      K.en(0, 0.25, 0.68, 0, function () { this.caja(0.3, 0.14, 0.02, PC.fierroClaro); });               /* parrilla */
      [-1, 1].forEach(function (l) { K.en(l * 0.2, 0.25, 0.55, 0, function () { this.escalar(1, 0.6, 1.4).esfera(0.08, 7, 4, PC.camion, true); }); });   /* salpicaderas */
      K.en(0, 0.42, 0.2, 0, function () { this.caja(0.42, 0.32, 0.3, PC.camion); });                    /* cabina */
      K.en(0, 0.5, 0.355, 0, function () { this.caja(0.36, 0.12, 0.01, P.negro); });                     /* parabrisas */
      [-1, 1].forEach(function (l) { K.en(l * 0.211, 0.5, 0.2, 0, function () { this.caja(0.01, 0.11, 0.18, P.negro); }); });
      K.en(0, 0.22, -0.32, 0, function () { this.caja(0.5, 0.04, 0.76, P.madera); });                   /* plataforma */
      [-1, 1].forEach(function (l) {
        for (var r = 0; r < 3; r++) K.en(l * 0.245, 0.29 + r * 0.07, -0.32, 0, function () { this.caja(0.02, 0.035, 0.76, P.madera); });   /* redilas */
        [[0.5], [-0.45]].forEach(function (q) { K.en(l * 0.21, 0.1, q[0], 0, function () { this.girarZ(Math.PI / 2).cilindro(0.1, 0.1, 0.07, 10, PC.llanta); }); });
      });
      for (var r2 = 0; r2 < 3; r2++) K.en(0, 0.29 + r2 * 0.07, -0.69, 0, function () { this.caja(0.5, 0.035, 0.02, P.madera); });
      for (var c = 0; c < 4; c++) K.en(-0.12 + (c % 2) * 0.24, 0.3, -0.5 + Math.floor(c / 2) * 0.28, 0, function () { this.caja(0.2, 0.12, 0.2, P.madera); });   /* rejas de refrescos */
    }
    function carreta(K) {                               /* carreta de madera con dos ruedas grandes */
      K.en(0, 0.3, 0, 0, function () { this.caja(0.5, 0.04, 0.8, P.madera); });
      [-1, 1].forEach(function (l) {
        K.en(l * 0.25, 0.4, 0, 0, function () { this.caja(0.02, 0.16, 0.8, P.madera); });
        K.en(l * 0.31, 0.24, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.24, 0.24, 0.035, 12, P.maderaOsc, true); });
        K.en(l * 0.31, 0.24, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.04, 0.04, 0.06, 6, P.madera); });
      });
      K.en(0, 0.26, 0.65, 0, function () { this.girarX(0.2).caja(0.04, 0.03, 0.6, P.madera); });          /* lanza */
      [-0.1, 0.12].forEach(function (z) { K.en(0, 0.32, z, 0, function () { costal(this, PC.maiz); }); });
    }

    function puebloComercio(K, anim) {
      var Y = 0.06;
      /* base de madera con filete de latón y terreno */
      K.en(0, -0.16, 0, 0, function () { this.caja(10.4, 0.32, 17.4, P.maderaOsc); });
      K.en(0, -0.005, 0, 0, function () { this.caja(10.5, 0.03, 17.5, hex('#b8913e')); });
      K.en(0, Y / 2, 0, 0, function () { this.caja(10, Y, 17, P.tierra); });
      for (var i = 0; i < 40; i++) {
        K.en(entre(-3.9, 4.8), Y, entre(-8.2, 8.2), entre(0, 3), function () {
          this.escalar(entre(0.18, 0.45), 0.025, entre(0.18, 0.45)).esfera(1, 7, 4, azar() < 0.4 ? P.pasto : P.pastoSeco, true);
        });
      }
      /* calles de tierra, plaza y la vía */
      K.en(0, Y + 0.004, 0, 0, function () { this.caja(1.0, 0.012, 17, P.camino); });                    /* calle principal */
      K.en(0.55, Y + 0.005, -3.6, 0, function () { this.caja(8.9, 0.012, 0.8, P.camino); });               /* calle de atrás */
      K.en(0.55, Y + 0.005, 3.8, 0, function () { this.caja(8.9, 0.012, 0.8, P.camino); });                /* calle de adelante */
      K.en(2.85, Y + 0.006, 0.1, 0, function () { this.caja(3.9, 0.014, 6.4, P.plaza); });                /* plaza del tianguis */
      K.en(-4.35, Y + 0.01, 0, 0, function () { this.caja(0.85, 0.02, 16.9, P.piedraOsc); });              /* balasto de la vía */
      for (var hu = 0; hu < 14; hu++) K.en(entre(-0.35, 0.35), Y + 0.011, -7.8 + hu * 1.2 + entre(-0.3, 0.3), 0, function () { this.caja(0.04, 0.004, entre(0.4, 0.9), P.adobeOsc); });   /* huellas de carreta */

      K.guardar().mover(0, Y, 0);

      /* ================= AL FONDO: el magueyal (el valle era tierra de pulque) ================= */
      magueyal(K, -3.3, -8.25, 1, 5, 0.62);
      magueyal(K, 1.0, -8.25, 1, 6, 0.62);

      /* ================= LA VÍA DEL FERROCARRIL MEXICANO Y LA ESTACIÓN (a la izquierda) ================= */
      [-0.22, 0.22].forEach(function (x) { K.en(-4.35 + x, 0.035, 0, 0, function () { this.caja(0.035, 0.035, 16.8, PC.fierroClaro); }); });
      for (var dm = 0; dm < 52; dm++) K.en(-4.35, 0.022, -8.2 + dm * 0.322, 0, function () { this.caja(0.64, 0.024, 0.08, P.maderaOsc); });
      for (var pt = 0; pt < 7; pt++) K.en(-3.85, 0, -7.5 + pt * 2.5, 0, function () {                   /* postes del telégrafo */
        this.en(0, 0.78, 0, 0, function () { this.cilindro(0.02, 0.027, 1.56, 5, P.madera); });
        this.en(0, 1.5, 0, 0, function () { this.caja(0.24, 0.025, 0.025, P.madera); });
        [-0.1, 0.1].forEach(function (x) { this.en(x, 1.525, 0, 0, function () { this.cilindro(0.01, 0.012, 0.025, 5, P.lienzo); }); }, this);   /* aisladores */
      });
      [-0.1, 0.1].forEach(function (x) { K.en(-3.85 + x, 1.54, 0, 0, function () { this.caja(0.005, 0.005, 15.1, P.negro); }); });   /* los hilos, más altos que el tren */
      K.en(-3.67, 0.04, 0, 0, function () { this.caja(0.55, 0.08, 4.8, P.piedra); });                    /* andén de piedra */
      K.en(-3.4, 0.09, 0, 0, function () { this.caja(0.03, 0.02, 4.8, P.cal); });
      /* el edificio de la estación: muros ocre, zoclo de almagre, techo de lámina a dos aguas */
      K.en(-2.92, 0, -0.4, 0, function () {
        this.en(0, 0.5, 0, 0, function () { this.caja(0.95, 1.0, 2.0, P.ocre); });
        this.en(0, 0.12, 0, 0, function () { this.caja(0.97, 0.24, 2.02, PC.almagre); });
        this.en(0, 1.0, 0, 0, function () { this.girarY(Math.PI / 2).dosAguas(2.2, 0.32, 1.25, PC.laminaOx, P.ocre); });
        [-0.6, 0.0, 0.6].forEach(function (z, k) {
          this.en(-0.48, k === 1 ? 0.32 : 0.55, z, 0, function () { this.caja(0.03, k === 1 ? 0.62 : 0.26, k === 1 ? 0.3 : 0.22, P.maderaOsc); });   /* puerta y ventanas al andén */
          this.en(-0.495, k === 1 ? 0.66 : 0.71, z, 0, function () { this.caja(0.02, 0.05, k === 1 ? 0.38 : 0.3, P.cal); });                         /* cerramientos */
        }, this);
      });
      [[-3.413, 0.15, -1.0], [-3.413, 0.15, 0.2], [-3.413, 0.32, -0.4]].forEach(function (q, k) {   /* (luz de las ventanas de la estación) */
        if (K.luces) K.luces.push({ p: aplicar(K.m, q[0] - 0.02, k === 2 ? 0.32 : 0.55, q[2]), n: aplicar(K.m, q[0] - 1.02, k === 2 ? 0.32 : 0.55, q[2]), w: k === 2 ? 0.28 : 0.2, h: k === 2 ? 0.58 : 0.24, puerta: k === 2 });
      });
      /* la marquesina de lámina sobre el andén */
      for (var mq = 0; mq < 5; mq++) K.en(-3.46, 0.08, -2.0 + mq * 0.9, 0, function () { this.mover(0, 0.4, 0).cilindro(0.018, 0.022, 0.8, 6, P.maderaOsc); });
      K.en(-3.55, 0.9, -0.2, 0, function () { this.girarZ(0.18).caja(0.55, 0.025, 4.0, PC.laminaOx); });   /* sin pasar sobre la vía */
      K.en(-3.82, 0.87, -0.2, 0, function () { this.caja(0.02, 0.05, 4.0, PC.almagre); });
      K.en(-3.55, 0.08, -2.15, 0, function () {                                                         /* la campana de la estación */
        this.en(0, 0.4, 0, 0, function () { this.cilindro(0.02, 0.025, 0.8, 5, P.maderaOsc); });
        this.en(0.06, 0.75, 0, 0, function () { this.esfera(0.045, 7, 5, P.bronce); });
      });
      K.en(-3.55, 0.08, 1.95, 0, function () { this.en(0, 0.17, 0, 0, function () { this.caja(0.16, 0.03, 0.5, P.madera); }); [-0.2, 0.2].forEach(function (z) { this.en(0, 0.085, z, 0, function () { this.caja(0.14, 0.17, 0.04, P.maderaOsc); }); }, this); });   /* banca */
      K.en(-3.45, 0, -5.6, 0, function () { this.escalar(1.5, 1.5, 1.5); tanqueAgua(this); });   /* más alto que el tren */
      /* LA VENDEDORA DEL TREN, con su canasta de tamales, y sus compañeras con el atole y el comal */
      sanadora(K, anim, -3.68, 0.7, -Math.PI / 2, { y: 0.08, brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[2], delantal: true, accion: { tipo: 'despachar', lados: [1], bx: -1.45, ax: 0.3, w: 1.1, herramienta: function () { this.mover(0, -0.03, 0.01).escalar(1.6, 0.8, 1).esfera(0.022, 6, 4, hex('#e2c98a')); } },   /* le alza un tamal a la ventanilla del tren */
        info: ['La vendedora del tren', 'Al paso del tren, las mujeres se reunían con canastas y diversos utensilios para ofrecer alimentos a las personas viajeras. Vendían tamales, huaraches, gorditas, tortillas, fruta, además de productos como huevo, queso y leche. Esta actividad formaba parte de la vida cotidiana alrededor del ferrocarril y representaba una oportunidad para el comercio local, al atender las necesidades de quienes transitaban por el espacio.', 'Venta en la estación'] });
      K.en(-3.55, 0.08, 1.05, 0, function () { canasta(this, P.huevo); });
      movil(anim, 'respira', -3.62, -0.6, -Math.PI / 2, function () { mujer(this, { brazos: 'cantaro', falda: P.faldas[3], rebozo: P.rebozos[1] }); }, { y: 0.08 });
      K.en(-3.55, 0.08, -1.3, 0, function () { comal(this); });
      anim.fuego.push([-3.55, 0.2, -1.3]); anim.humo.push([-3.55, 0.35, -1.3]);
      K.en(-3.56, 0.08, -1.5, 0, function () { mujer(this, { pose: 'rodillas', inclina: 0.15, brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[4], accion: { tipo: 'tortear', herramienta: HERR.tortilla } }); });   /* echa gorditas en el comal */
      K.en(-3.55, 0.08, 1.55, 0, function () { olla(this, 0.08, P.barroOsc); });
      letrero(K, anim, -2.95, 2.85, 0, 'ESTACIÓN', 'San Juan Teotihuacán');
      /* EL TREN: entra, se detiene en la estación y sigue; luego regresa de reversa */
      movil(anim, 'tren', -4.35, 0, 0, function () {
        this.escalar(1.6, 1.6, 1.6);                                              /* a la escala de las personas */
        this.en(0, 0, 1.15, 0, function () { locomotora(this); });
        this.en(0, 0, 0, 0, function () { vagon(this, PC.vagon); });
        this.en(0, 0, -1.12, 0, function () { vagon(this, PC.vagon2); });
      }, { y: 0.05, tren: { z0: -5.6, zS: 0.2, z1: 5.6 }, ciclo: 64 });

      /* ================= LA TIENDA DE ABARROTES DE LAS PIPINAS (atrás a la izquierda) ================= */
      tramo(K, -3.3, -7.7, -0.65, -7.7);
      K.en(-1.5, 0, -5.45, 0, function () { casaPueblo(this, { w: 1.8, d: 1.1, h: 1.0, muro: P.cal, banda: PC.almagre, techo: 'terrado', puerta: -0.45 }); });
      rotulo(anim, -0.585, 0.66, -5.45, Math.PI / 2, 0.95, 0.26, 'LAS PIPINAS', 'Abarrotes y semillas');
      K.en(-1.5, 0, -4.55, 0, function () {                                                             /* portal con su tejabán */
        [[-0.85, 0.32], [0.85, 0.32], [0, 0.32]].forEach(function (q) { this.en(q[0], 0.45, q[1], 0, function () { this.cilindro(0.025, 0.03, 0.9, 6, P.madera); }); }, this);
        this.en(0, 0.9, 0.32, 0, function () { this.caja(1.8, 0.05, 0.05, P.maderaOsc); });
        this.en(0, 0.92, 0, 0, function () { this.girarX(0.15).caja(1.9, 0.03, 0.8, P.teja); });
        this.en(0, 0, -0.28, 0, function () { estante(this, 1.3, 0.75); });
        this.en(0, 0.16, 0.12, 0, function () { this.caja(1.2, 0.32, 0.22, P.madera); this.mover(0, 0.17, 0).caja(1.24, 0.025, 0.26, P.maderaOsc); });   /* mostrador */
        this.en(-0.35, 0.345, 0.12, 0, function () { bascula(this); });
        this.en(0.3, 0.345, 0.12, 0, function () { this.cilindro(0.02, 0.025, 0.05, 8, P.lienzo); this.mover(0, 0.05, 0).escalar(1, 1.6, 1).esfera(0.012, 6, 4, P.florAm); });   /* quinqué */
        this.en(0.48, 0.345, 0.1, 0.2, function () { this.caja(0.1, 0.012, 0.075, P.lienzo); });        /* la libreta de lo fiado */
        this.en(-0.62, 0.345, 0.12, 0, function () { this.cilindro(0.045, 0.045, 0.07, 9, P.vidrioAm); });   /* el frasco de los dulces de a centavo */
      });
      anim.fuego.push([-1.2, 0.41, -4.43, 0.3]);
      [[-2.15, -4.0, PC.maiz], [-1.95, -3.95, PC.frijol], [-1.0, -3.98, P.semilla], [-0.82, -4.05, PC.maiz]].forEach(function (q) { K.en(q[0], 0, q[1], 0, function () { costal(this, q[2]); }); });
      sanadora(K, anim, -1.5, -4.6, 0, { brazos: 'frente', falda: P.faldas[4], rebozo: P.rebozos[0], delantal: true, accion: { tipo: 'despachar', lados: [1], herramienta: HERR.cucurucho },   /* entrega el cucurucho de azúcar */
        info: ['Las Pipinas', 'Las Pipinas era el apodo con el que se conocía a una de las primeras tiendas de Ozumbilla, llamada así por las mujeres que se encargaban de atenderla. En ella se despachaban productos básicos para la vida cotidiana, como maíz, frijol, azúcar y otros artículos de primera necesidad.', 'Tienda de abarrotes'] });
      movil(anim, 'atenta', -1.02, -4.6, Math.PI - 0.15, function () { mujer(this, { brazos: 'frente', falda: P.faldas[3], rebozo: P.rebozos[1], delantal: true, canas: true, accion: { tipo: 'despachar', lados: [-1], bx: -1.75, ax: 0.25, w: 1.1 } }); });   /* la otra Pipina baja un frasco del estante */
      K.en(-1.25, 0, -3.95, Math.PI, function () { mujer(this, { falda: P.faldas[2], rebozo: P.rebozos[3], cabezaRebozo: true, brazos: 'frente' }); });
      K.en(-1.05, 0, -3.75, 0, function () { canasta(this, P.pan); });
      letrero(K, anim, -0.42, -6.4, Math.PI / 2, 'TIENDITAS', 'Las Pipinas');
      K.en(-2.55, 0, -7.0, 0, function () { casaPueblo(this, { w: 1.3, d: 0.9, h: 0.85, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: 0.2 }); });
      anim.humo.push([-2.95, 1.0, -7.0]);
      /* el camión de redilas que trae los refrescos */
      K.en(0.45, 0, -2.3, 0, function () { this.escalar(1.5, 1.5, 1.5); camion(this); });          /* a la escala de las personas */

      /* ================= EL MOLINO DE NIXTAMAL (atrás a la derecha) ================= */
      K.en(2.6, 0, -7.0, 0, function () { casaPueblo(this, { w: 2.4, d: 1.2, h: 1.05, muro: P.cal, banda: PC.almagre, techo: 'terrado', puerta: -0.6 }); });
      rotulo(anim, 1.385, 0.7, -7.0, -Math.PI / 2, 1.0, 0.3, 'MOLINO', 'de nixtamal');
      K.en(2.6, 0, -5.35, 0, function () {                                                              /* tejabán de madera y teja */
        [[-1.15, -0.62], [1.15, -0.62], [-1.15, 0.62], [1.15, 0.62]].forEach(function (q) { this.en(q[0], 0.48, q[1], 0, function () { this.cilindro(0.028, 0.034, 0.96, 6, P.madera); }); }, this);
        [-0.62, 0.62].forEach(function (z) { this.en(0, 0.95, z, 0, function () { this.caja(2.4, 0.04, 0.05, P.maderaOsc); }); }, this);
        this.en(0, 0.99, 0, 0, function () { this.girarX(0.1).caja(2.5, 0.03, 1.45, P.teja); });
      });
      /* EL MOLINO DE MANO: de fierro colado, atornillado a la orilla de la mesa con su prensa.
         Arriba la tolva donde se echa el nixtamal; la molinera le da vuelta a la manivela y la masa
         sale por enfrente a la cazuela. Junto, el metate para repasar la masa. */
      var MESA = 0.3, MX = 2.27, MZ = -4.9, EM = 1.6;
      K.en(2.45, 0, -5.05, 0, function () {
        this.en(0, MESA - 0.0175, 0, 0, function () { this.caja(0.4, 0.035, 0.62, P.madera); });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { this.en(q[0] * 0.16, (MESA - 0.035) / 2, q[1] * 0.27, 0, function () { this.caja(0.035, MESA - 0.035, 0.035, P.maderaOsc); }); }, this);
        [-0.27, 0.27].forEach(function (z) { this.en(0, 0.07, z, 0, function () { this.caja(0.33, 0.025, 0.025, P.maderaOsc); }); }, this);   /* travesaños */
        this.en(0.07, MESA, -0.18, 0, function () { canasta(this, PC.maiz); });                    /* el nixtamal que trajo la vecina */
        this.en(0.1, MESA, 0.17, 0, function () { jicara(this, PC.masa); });
        this.en(-0.14, MESA, 0.0, 0, function () { this.mover(0, 0.016, 0).cilindro(0.055, 0.038, 0.032, 10, P.barro); this.mover(0, 0.02, 0).escalar(1, 0.4, 1).esfera(0.045, 8, 4, PC.masa, true); });   /* la cazuela de la masa */
      });
      K.en(MX, MESA, MZ, 0, function () {
        this.escalar(EM, EM, EM);
        this.en(0, 0.02, 0, 0, function () { this.caja(0.05, 0.04, 0.06, PC.fierro); });              /* el pie */
        this.en(0, 0.055, 0, 0, function () { this.caja(0.032, 0.04, 0.035, PC.fierro); });
        this.en(0, 0.095, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.04, 0.04, 0.085, 12, PC.fierro); });   /* el cuerpo */
        [0.036, -0.03].forEach(function (z) { this.en(0, 0.095, z, 0, function () { this.girarX(Math.PI / 2).cilindro(0.044, 0.044, 0.012, 12, PC.fierroClaro); }); }, this);
        this.en(0, 0.095, -0.05, 0, function () { this.girarX(Math.PI / 2).cilindro(0.032, 0.032, 0.012, 12, PC.fierro); });   /* la tapa de la boca */
        this.en(0, 0.072, -0.058, 0, function () { this.caja(0.022, 0.016, 0.02, PC.fierro); });     /* por aquí sale la masa */
        this.en(0, 0.142, 0, 0, function () { this.cilindro(0.022, 0.026, 0.03, 10, PC.fierro); });
        this.en(0, 0.18, 0, 0, function () { this.cilindro(0.052, 0.022, 0.06, 12, PC.fierro, true); });    /* la tolva (abierta: se ve el nixtamal) */
        this.en(0, 0.212, 0, 0, function () { this.cilindro(0.055, 0.055, 0.008, 12, PC.fierroClaro, true); });
        this.en(0, 0.196, 0, 0, function () { this.escalar(1, 0.4, 1).esfera(0.044, 8, 4, PC.maiz, true); });
        /* la prensa: baja por fuera de la mesa y aprieta por debajo con su tornillo */
        this.en(-0.032, -0.045, 0, 0, function () { this.caja(0.014, 0.1, 0.022, PC.fierro); });
        this.en(-0.012, -0.092, 0, 0, function () { this.caja(0.045, 0.012, 0.022, PC.fierro); });
        this.en(0.004, -0.06, 0, 0, function () { this.cilindro(0.006, 0.006, 0.07, 6, PC.fierroClaro); });
        this.en(0.004, -0.1, 0, 0, function () { this.caja(0.04, 0.008, 0.008, PC.fierroClaro); });
      });
      /* la manivela con su mango de madera: da vueltas */
      movil(anim, 'manivela', MX, MZ + 0.052 * EM, 0, function () {
        this.escalar(EM, EM, EM);
        this.girarX(Math.PI / 2).cilindro(0.012, 0.012, 0.016, 8, PC.fierro).girarX(-Math.PI / 2);
        this.en(0, 0.038, 0.006, 0, function () { this.caja(0.012, 0.08, 0.01, PC.fierro); });
        this.en(0, 0.076, 0.03, 0, function () { this.girarX(Math.PI / 2).cilindro(0.011, 0.012, 0.05, 8, P.madera); });
      }, { y: MESA + 0.095 * EM, fase: 0 });
      /* el metate, para repasar la masa, y la hija que muele */
      K.en(2.55, 0, -5.62, 0, function () {
        this.en(0, 0.06, 0, 0, function () {
          this.girarX(0.18).caja(0.3, 0.04, 0.2, P.piedraOsc);
          [[-0.11, -0.07], [0.11, -0.07], [0, 0.07]].forEach(function (q) { this.en(q[0], -0.04, q[1], 0, function () { this.caja(0.04, 0.06, 0.04, P.piedraOsc); }); }, this);
        });
      });
      movil(anim, 'atenta', 2.55, -5.92, 0, function () { mujer(this, { pose: 'rodillas', inclina: 0.45, brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[2], accion: { tipo: 'tallar', bx: -0.7, ax: 0.25, herramienta: HERR.metlapil } }); });   /* muele en el metate */
      sanadora(K, anim, 2.1, -5.05, Math.PI / 2, { brazos: 'frente', falda: P.faldas[3], rebozo: P.rebozos[1], delantal: true, accion: { tipo: 'manivela', lados: [-1], fase: Math.PI, w: 2.4 },   /* le da vuelta a la manivela, al compás */
        info: ['La molinera', 'Con molinos manuales, sujetos a la mesa y accionados mediante una manivela, o con ayuda del metate, las mujeres molían principalmente maíz para preparar nixtamal y obtener la masa con la que elaboraban tortillas. También procesaban, en menor medida, granos y semillas como trigo, frijol y café para uso doméstico. Este trabajo formaba parte de las labores cotidianas que sostenían la alimentación y las prácticas gastronómicas de la región.', 'Molino de nixtamal'] });
      [[3.0, -4.4, 0], [3.45, -4.3, 2], [3.9, -4.35, 4]].forEach(function (q, k) {                       /* la fila con sus cubetas de nixtamal */
        K.en(q[0], 0, q[1], -Math.PI / 2 + 0.2, function () { mujer(this, { brazos: k === 1 ? 'cantaro' : 'frente', falda: P.faldas[q[2]], rebozo: P.rebozos[k + 1], cabezaRebozo: k !== 1 }); });
        if (k !== 1) K.en(q[0] - 0.12, 0, q[1] + 0.16, 0, function () { this.cilindro(0.06, 0.05, 0.1, 9, P.cubeta); this.mover(0, 0.05, 0).escalar(1, 0.3, 1).esfera(0.055, 7, 4, PC.maiz, true); });
      });
      movil(anim, 'camina', -0.25, -2.5, 0, function () { mujer(this, { brazos: 'cantaro', falda: P.faldas[2], rebozo: P.rebozos[0] }); }, { ruta: [[-0.25, 2.8], [-0.25, -3.6], [1.2, -4.0]], vel: 0.26 });
      letrero(K, anim, 0.62, -5.4, -Math.PI / 2, 'MOLIENDA', 'en la vida cotidiana');
      organos(K, 4.85, -7.6, 4.85, -4.3);

      /* ================= EL TIANGUIS (la plaza, en medio a la derecha) ================= */
      var PUESTOS = [
        [1.6, -1.55, 0, function () { montonFruta(this, PC.naranja); this.en(0.18, 0, 0.02, 0, function () { montonFruta(this, PC.jitomate, 0.024); }); this.en(-0.18, 0, 0, 0, function () { montonFruta(this, PC.aguacate, 0.026); }); }],
        [2.8, -1.55, 1, function () { [[-0.15, PC.chile], [0, PC.chileRojo], [0.15, PC.chile]].forEach(function (q) { this.en(q[0], 0, 0, 0, function () { for (var c = 0; c < 7; c++) this.en(entre(-0.025, 0.025), 0.012 + (c % 3) * 0.007, entre(-0.025, 0.025), entre(0, 3), function () { this.escalar(0.5, 0.5, 1.6).esfera(0.018, 5, 3, q[1]); });   /* montoncito de chiles, uno sobre otro */ }); }, this); }],
        [4.0, -1.55, 3, function () { [[-0.18, 0.07, 0], [0.0, 0.09, 1], [0.18, 0.06, 0]].forEach(function (q) { this.en(q[0], 0, 0, 0, function () { olla(this, q[1], q[2] ? P.barroOsc : P.barro); }); }, this); }],
        [1.6, 1.75, 2, function () { [-0.14, 0.0, 0.14].forEach(function (x, k) { this.en(x, 0, 0, 0, function () { this.cilindro(0.05, 0.04, 0.1, 8, P.cubeta); for (var f = 0; f < 6; f++) this.en(entre(-0.03, 0.03), 0.12 + entre(0, 0.05), entre(-0.03, 0.03), 0, function () { this.esfera(0.02, 5, 3, [PC.flor, P.florAm, P.florBl][k]); }); }); }, this); }],
        [2.8, 1.75, 4, function () { this.en(-0.12, 0, 0, 0, function () { canasta(this, PC.pan); }); this.en(0.12, 0, 0, 0, function () { canasta(this, PC.masa); }); }],
        [4.0, 1.75, 5, function () { this.en(-0.12, 0, 0, 0, function () { costal(this, PC.frijol); }); this.en(0.12, 0, 0, 0, function () { costal(this, PC.maiz); }); }]
      ];
      PUESTOS.forEach(function (q, k) {
        var adelante = q[1] < 0 ? 1 : -1;                                                             /* el puesto mira al pasillo del medio */
        K.en(q[0], 0, q[1], 0, function () {
          toldo(this, 0.9, 0.7, PC.toldos[q[2]]);
          this.en(0, 0.006, 0.12 * adelante, 0, function () { this.caja(0.8, 0.01, 0.42, P.petate); });
          for (var tp = 0; tp < 5; tp++) this.en(-0.32 + tp * 0.16, 0.012, 0.12 * adelante, 0, function () { this.caja(0.01, 0.004, 0.4, P.zacate); });
          this.en(0, 0.01, 0.12 * adelante, 0, q[3]);
        });
        if (k !== 4) K.en(q[0] + 0.25, 0, q[1] - 0.18 * adelante, adelante > 0 ? 0 : Math.PI, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[k % 5], rebozo: P.rebozos[(k + 2) % 5], cabezaRebozo: k % 2 === 0, accion: { tipo: 'despachar', lados: [k % 2 ? -1 : 1], bx: -1.0, fase: k * 1.3 } }); });   /* acomoda y despacha su mercancía */
      });
      /* LA MARCHANTA del puesto del pan y la masa, y la tortillera con su comal */
      sanadora(K, anim, 2.8, 2.05, Math.PI, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[2], delantal: true, accion: { tipo: 'despachar', lados: [1], herramienta: HERR.cucurucho },
        info: ['La marchanta del tianguis', 'Los días de tianguis, numerosas mujeres instalaban sus puestos para ofrecer los productos, entre ellos se encontraban chiles, jitomates, nopales, flores, pan, tortillas o piloncillo. Además de representar una oportunidad para obtener ingresos, dándole vida al tianguis como un espacio de intercambio y encuentro entre la población que ahí residía.', 'Puesto en el tianguis'] });
      K.en(3.3, 0, 2.4, 0, function () { comal(this); });
      anim.fuego.push([3.3, 0.12, 2.4]); anim.humo.push([3.3, 0.25, 2.4]);
      movil(anim, 'atenta', 3.55, 2.4, -Math.PI / 2, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[2], rebozo: P.rebozos[0], inclina: 0.15, accion: { tipo: 'tortear', herramienta: HERR.tortilla } }); });   /* palmea las tortillas */
      /* la gente que compra en el pasillo */
      movil(anim, 'camina', 1.2, 0.1, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[4], brazos: 'frente' }); this.en(0, 0, 0.16, 0, function () { canasta(this, PC.naranja); }); }, { ruta: [[1.15, 0.1], [4.5, 0.1]], vel: 0.2 });
      movil(anim, 'camina', 4.2, 0.35, 0, function () { mujer(this, { falda: P.faldas[1], rebozo: P.rebozos[3], cabezaRebozo: true, brazos: 'bebe' }); }, { ruta: [[4.5, 0.4], [1.2, 0.4]], vel: 0.17 });
      movil(anim, 'camina', 2.2, -0.25, 0, function () { hombre(this, { sarape: true }); }, { ruta: [[1.3, -0.25], [4.4, -0.25]], vel: 0.22 });
      K.en(4.6, 0, -2.6, 0, function () { pirul(this, 1.1); });
      K.en(4.55, 0, 3.0, 0, function () { this.en(0, 0.17, 0, 0, function () { this.caja(0.16, 0.03, 0.5, P.madera); }); [-0.2, 0.2].forEach(function (z) { this.en(0, 0.085, z, 0, function () { this.caja(0.14, 0.17, 0.04, P.maderaOsc); }); }, this); });
      K.en(4.55, 0, 2.95, -Math.PI / 2, function () { hombre(this, { pose: 'sentado' }); });
      letrero(K, anim, 0.62, 0.9, -Math.PI / 2, 'COMERCIO', 'en el tianguis');

      /* ================= LA TIENDITA EN CASA (adelante a la izquierda) ================= */
      /* la casa con su VENTANA ABIERTA a la calle: por dentro se ve el cuarto con sus repisas de pan, y
         en el alféizar la charola con las piezas que se venden */
      K.en(-2.25, 0, 6.2, Math.PI / 2, function () { casaVentanaPan(this); });
      rotulo(anim, -1.735, 0.85, 6.4, Math.PI / 2, 0.66, 0.14, 'SE VENDE PAN', '');
      sanadora(K, anim, -2.12, 6.4, Math.PI / 2, { brazos: 'frente', falda: P.faldas[2], rebozo: P.rebozos[4], delantal: true, mov: 'respira', y: 0.012,
        info: ['La tiendita en casa', 'En algunas viviendas, las mujeres encontraron una forma de generar ingresos mediante la venta de productos. Desde sus hogares ofrecían pan, pulque y otros artículos que respondían a las necesidades de la comunidad. Esta práctica era recurrente en los pueblos y convertía los espacios domésticos en pequeños puntos de comercio.', 'Pan desde la ventana'] });
      K.en(-1.36, 0, 6.32, -Math.PI / 2, function () { mujer(this, { falda: P.faldas[0], rebozo: P.rebozos[2], cabezaRebozo: true, brazos: 'frente' }); });   /* una vecina que compra */
      K.en(-1.4, 0, 6.72, -Math.PI / 2 - 0.3, function () { infante(this, P.florMo); });
      letrero(K, anim, -0.62, 7.35, Math.PI / 2, 'VENTA', 'desde el hogar');
      movil(anim, 'salta', -3.1, 4.65, Math.PI / 2, function () { infante(this, P.rojo, 'arriba'); });
      movil(anim, 'salta', -2.1, 4.7, -Math.PI / 2, function () { infante(this, P.verdeBanda, 'arriba'); });
      anim.pelota.push({ a: [-3.0, 0.05, 4.65], b: [-2.2, 0.05, 4.7], alto: 0.4 });
      organos(K, -3.85, 8.25, -0.75, 8.25, true);
      K.en(-3.4, 0, 7.75, 0, function () { nopal(this, 1.0); });
      K.en(-3.3, 0, 5.3, 0, function () {                                                               /* tendedero */
        [-0.5, 0.5].forEach(function (z) { this.en(0, 0.38, z, 0, function () { this.cilindro(0.02, 0.025, 0.76, 6, P.madera); }); }, this);
        this.en(0, 0.74, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.004, 0.004, 1.0, 3, P.zacate); });
      });
      [[-0.32, 0.22, P.lienzo], [-0.05, 0.14, P.rebozos[2]], [0.25, 0.2, P.lienzo]].forEach(function (q) {
        movil(anim, 'mece', -3.3, 5.3 + q[0], Math.PI / 2, function () { this.mover(0, -q[1] / 2, 0).caja(0.2, q[1], 0.008, q[2]); }, { y: 0.74 });
      });

      /* ================= EL TRUEQUE (adelante a la derecha) ================= */
      K.en(3.7, 0, 7.4, 0, function () { pirul(this, 1.2); });
      K.en(2.55, 0, 6.0, 0, function () {
        this.en(0, 0.006, 0, 0, function () { this.caja(1.2, 0.012, 0.8, P.petate); });
        for (var tp = 0; tp < 7; tp++) this.en(-0.5 + tp * 0.167, 0.014, 0, 0, function () { this.caja(0.012, 0.004, 0.78, P.zacate); });
        this.en(-0.32, 0, -0.18, 0, function () { costal(this, PC.maiz); });                            /* de este lado: maíz y frijol */
        this.en(-0.3, 0, 0.16, 0, function () { canasta(this, PC.frijol); });
        this.en(-0.1, 0.012, 0.0, 0, function () { this.escalar(1, 0.4, 1).esfera(0.09, 8, 4, PC.maiz, true); });   /* el montoncito que se mide */
        this.en(-0.12, 0.012, -0.2, 0, function () { this.caja(0.1, 0.06, 0.1, P.madera); });          /* el cuartillo para medir */
        this.en(0.3, 0, -0.2, 0, function () { olla(this, 0.07); });                                     /* del otro: loza, pulque y fruta */
        this.en(0.33, 0, 0.02, 0, function () { olla(this, 0.055, P.barroOsc); });
        this.en(0.15, 0.012, 0.22, 0, function () { this.cilindro(0.07, 0.05, 0.03, 9, P.barro); });
        this.en(0.32, 0.012, 0.25, 0, function () { montonFruta(this, PC.naranja, 0.022); });
        this.en(0.12, 0, -0.05, 0, function () { this.cilindro(0.035, 0.03, 0.09, 8, P.barro); this.mover(0, 0.046, 0).cilindro(0.03, 0.03, 0.004, 8, PC.pulque); });   /* jarro de pulque */
        this.en(-0.1, 0.012, 0.25, 0, function () { jicara(this, PC.maiz); });
      });
      sanadora(K, anim, 1.95, 6.0, Math.PI / 2, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[4], rebozo: P.rebozos[3], cabezaRebozo: true, accion: { tipo: 'despachar', lados: [1], bx: -1.1 },
        info: ['El trueque', 'En la vida cotidiana de la zona, algunas mujeres recurrían al intercambio para conseguir productos necesarios para la alimentación y el sostenimiento de sus familias. Sin utilizar dinero, conseguían alimentos y otros artículos, como maíz, frijol, tortillas, huevo, quelites, pulque, fruta y azúcar.', 'Cambiar sin dinero'] });
      movil(anim, 'atenta', 3.15, 6.0, -Math.PI / 2, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[0], accion: { tipo: 'despachar', lados: [-1], bx: -1.1, fase: 1.2 } }); });   /* recibe lo que le cambian */
      K.en(4.15, 0, 5.4, 0.3, function () { burro(this, true); [-1, 1].forEach(function (l) { this.en(l * 0.12, 0.3, 0, 0, function () { castana(this); }); }, this); });   /* el burro con las castañas de pulque */
      K.en(1.6, 0, 7.55, -0.3, function () { carreta(this); });
      letrero(K, anim, 0.62, 5.5, -Math.PI / 2, 'INTERCAMBIO', 'por trueque');
      organos(K, 0.75, 8.25, 4.85, 8.25, true); organos(K, 4.85, 4.4, 4.85, 8.25);
      [[2.4, 7.0], [2.8, 7.2]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.25, rz: 0.2 }); });
      movil(anim, 'picotea', 3.2, 7.0, 0, function () { guajolote(this); }, { rx: 0.2, rz: 0.25 });

      /* ================= LA VIDA EN LAS CALLES ================= */
      movil(anim, 'camina', 0, -6.5, 0, function () {                                             /* el arriero trae costales al pueblo */
        burro(this, true); this.en(0, 0.33, 0, 0, function () { [-1, 1].forEach(function (l) { this.en(l * 0.1, 0, 0, 0, function () { costal(this, PC.maiz); }); }, this); });
        this.en(-0.3, 0, 0.22, 0, function () { hombre(this, { brazos: 'frente' }); });
      }, { ruta: [[0.15, -7.6], [0.15, -4.3]], vel: 0.2 });
      movil(anim, 'camina', -0.2, 4.6, 0, function () { mujer(this, { falda: P.faldas[0], rebozo: P.rebozos[1] }); this.en(0.0, 0, 0.16, 0, function () { canasta(this, PC.jitomate); }); }, { ruta: [[-0.2, 8.0], [-0.2, 4.4], [1.2, 3.75], [4.6, 3.75]], vel: 0.24 });
      movil(anim, 'camina', -2.5, -3.6, 0, function () { mujer(this, { falda: P.faldas[4], rebozo: P.rebozos[2], cabezaRebozo: true }); this.en(0.2, 0, -0.05, 0, function () { infante(this, P.azul); }); }, { ruta: [[-3.3, -3.45], [-0.77, -3.38]], vel: 0.22 });
      movil(anim, 'deambula', 0.15, 2.0, 0, function () { perro(this); }, { rx: 0.25, rz: 1.0, vel: 0.33 });
      [[-0.3, -1.4], [-2.06, 2.33], [1.0, 4.8]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.2, rz: 0.25 }); });
      K.en(-1.7, 0, 2.2, 0, function () { casaPueblo(this, { w: 1.3, d: 0.95, h: 0.85, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: 0.2 }); });
      anim.humo.push([-2.1, 1.0, 2.2]);
      tramo(K, -3.2, 1.55, -0.7, 1.55); tramo(K, -3.2, 3.2, -1.2, 3.2);
      K.en(-2.2, 0, -2.6, 0, function () { maguey(this, 0.9); });
      K.en(-1.4, 0, -1.8, 0, function () { nopal(this, 0.9); });
      /* DE NOCHE (solo con «Noche» en la vista de cerca): la atolera sale con su farol y su olla
         de atole rumbo a la estación, a esperar el tren de la noche */
      movil(anim, 'camina', -0.3, 6.4, 0, function () {
        mujer(this, { escala: 1.15, canas: true, falda: P.faldas[1], rebozo: P.rebozos[2], brazos: 'cantaro', delantal: true });
        this.en(0.12, 0.3, 0.14, 0, function () {                                                      /* farol de hojalata */
          this.caja(0.07, 0.008, 0.07, P.negro); this.mover(0, 0.1, 0).caja(0.07, 0.008, 0.07, P.negro);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { this.en(q[0] * 0.032, -0.05, q[1] * 0.032, 0, function () { this.caja(0.008, 0.1, 0.008, P.negro); }); }, this);
        });
      }, { ruta: [[-0.3, 6.4], [-0.3, 3.8], [-3.2, 3.8], [-3.64, 2.63]], vel: 0.2, noche: true, farol: [0.12, 0.35, 0.14] });
      /* pájaros */
      [[0, -2, 3.2, 2.3, 0.22], [1.5, 2, 2.4, 2.45, -0.28]].forEach(function (q) {
        movil(anim, 'vuela', q[0], q[1], 0, function () {
          this.caja(0.04, 0.025, 0.11, P.negro);
          [-1, 1].forEach(function (l) { this.en(l * 0.075, 0.015, 0, 0, function () { this.girarZ(l * 0.4).caja(0.14, 0.006, 0.05, P.negro); }); }, this);
        }, { radio: q[2], y: q[3], vel: q[4] });
      });

      /* en la lista de la vista de cerca van en el orden de la sección: tienda, tren, tiendita, trueque, tianguis y molino */
      var ORDEN = ['Las Pipinas', 'La vendedora del tren', 'La tiendita en casa', 'El trueque', 'La marchanta del tianguis', 'La molinera'];
      anim.puntos.sort(function (a, b) { return ORDEN.indexOf(a.titulo) - ORDEN.indexOf(b.titulo); });

      K.soltar();
      /* fondo: el telón pintado con el paisaje del valle (se arma en crear) */
      return { alto: 2.25, ancho: 10.5, largo: 17.5, suelo: Y, telon: 'teotihuacan' };
    }

    /* TELÓN: el valle de Teotihuacán pintado a mano: cielo, nubes, la sierra, el Cerro Gordo con la
       Pirámide de la Luna a sus pies, la Pirámide del Sol, milpas, pirules y magueyes. Abajo se funde
       con la tierra de la maqueta. */
    function pintarTelon() {
      var W = 2048, H = 488, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var c = cv.getContext('2d'), al = function (a, b) { return a + Math.random() * (b - a); };
      var cielo = c.createLinearGradient(0, 0, 0, H * 0.72);
      cielo.addColorStop(0, '#7fa8cf'); cielo.addColorStop(0.55, '#b9cfe0'); cielo.addColorStop(1, '#efe2c4');
      c.fillStyle = cielo; c.fillRect(0, 0, W, H);
      for (var n = 0; n < 9; n++) {                                     /* nubes de pincel */
        var nx = al(0, W), ny = al(30, 150), nw = al(120, 300);
        for (var k = 0; k < 6; k++) { c.fillStyle = 'rgba(255,255,255,' + al(0.25, 0.5) + ')'; c.beginPath(); c.ellipse(nx + al(-nw / 2, nw / 2), ny + al(-12, 12), al(40, 90), al(14, 28), 0, 0, Math.PI * 2); c.fill(); }
      }
      function cordillera(base, alto, color, paso) {
        c.fillStyle = color; c.beginPath(); c.moveTo(0, H);
        var y = base;
        for (var x = 0; x <= W; x += paso) { y = Math.max(base - alto, Math.min(base, y + al(-alto / 4, alto / 4))); c.lineTo(x, y); }
        c.lineTo(W, H); c.closePath(); c.fill();
      }
      cordillera(H * 0.5, 60, '#a9b3bf', 40);                           /* la sierra lejana */
      cordillera(H * 0.55, 40, '#9aa591', 32);
      /* el Cerro Gordo */
      c.fillStyle = '#7f8463'; c.beginPath(); c.moveTo(W * 0.08, H * 0.6);
      c.bezierCurveTo(W * 0.18, H * 0.38, W * 0.26, H * 0.2, W * 0.34, H * 0.21);
      c.bezierCurveTo(W * 0.42, H * 0.22, W * 0.5, H * 0.4, W * 0.6, H * 0.6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(60,62,40,0.25)'; c.beginPath(); c.moveTo(W * 0.34, H * 0.21); c.bezierCurveTo(W * 0.42, H * 0.22, W * 0.5, H * 0.4, W * 0.6, H * 0.6); c.lineTo(W * 0.38, H * 0.6); c.closePath(); c.fill();
      /* la llanura con sus milpas y sembradíos */
      var campo = c.createLinearGradient(0, H * 0.58, 0, H);
      campo.addColorStop(0, '#a49a64'); campo.addColorStop(1, '#b48d5c');
      c.fillStyle = campo; c.fillRect(0, H * 0.6, W, H * 0.4);
      for (var s2 = 0; s2 < 14; s2++) { c.fillStyle = ['rgba(110,130,60,0.35)', 'rgba(200,170,90,0.3)', 'rgba(140,110,60,0.25)'][s2 % 3]; c.beginPath(); var sx = al(0, W), sy = al(H * 0.62, H * 0.78); c.ellipse(sx, sy, al(90, 240), al(5, 12), 0, 0, Math.PI * 2); c.fill(); }
      for (var pr = 0; pr < 22; pr++) {                                  /* pirules */
        var px = al(0, W), py = al(H * 0.6, H * 0.74), pt = al(10, 22);
        c.fillStyle = '#5b4130'; c.fillRect(px - 1.5, py - pt * 0.4, 3, pt * 0.6);
        c.fillStyle = pr % 2 ? '#5f7a36' : '#4c6630'; c.beginPath(); c.ellipse(px, py - pt * 0.6, pt * 0.9, pt * 0.6, 0, 0, Math.PI * 2); c.fill();
      }
      for (var mg = 0; mg < 70; mg++) {                                  /* magueyes en surcos */
        var mx = (mg % 35) * (W / 35) + al(-10, 10) + (mg < 35 ? 0 : W / 70), my = mg < 35 ? H * 0.8 : H * 0.88, mt = mg < 35 ? 10 : 14;
        c.strokeStyle = mg % 2 ? '#6f8f7d' : '#5c7d6a'; c.lineWidth = 2.4;
        for (var h = 0; h < 7; h++) { var ang = -Math.PI / 2 + (h - 3) * 0.32; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + Math.cos(ang) * mt, my + Math.sin(ang) * mt); c.stroke(); }
      }
      var funde = c.createLinearGradient(0, H * 0.86, 0, H);            /* se funde con la tierra de la maqueta */
      funde.addColorStop(0, 'rgba(180,141,92,0)'); funde.addColorStop(1, 'rgba(180,141,92,1)');
      c.fillStyle = funde; c.fillRect(0, H * 0.86, W, H * 0.14);
      c.fillStyle = 'rgba(60,40,20,0.55)'; c.font = 'italic 600 20px ' + FUENTES.serif; c.textAlign = 'right';
      c.fillText('Valle de Teotihuacán', W - 24, H - 18);
      return cv;
    }

    /* rótulo pintado sobre un muro encalado ("LAS PIPINAS", "MOLINO"…), sin postes */
    function rotulo(anim, x, y, z, giro, ancho, alto, texto, sub) {
      anim.letreros.push({ x: x, y: y, z: z, giro: giro, ancho: ancho, alto: alto, texto: texto, sub: sub, pintado: true });
    }

    /* ================== EL PUEBLO DONDE SE APRENDÍA (Valle de Teotihuacán, 1905–1990) ==================
       Un pueblo del valle con sus casas de adobe, calles de tierra, magueyes y órganos, y al fondo el
       telón con el paisaje del valle. Cuatro formas en que las mujeres enseñaban y aprendían,
       cada una con su letrero pintado a mano y su mujer destacada (más grande, anillo de luz dorada):
         · EN CASA: bajo la ramada del patio, la mamá enseña a leer a sus hijos con la cartilla, y
           ellos escriben en sus pizarras; junto, el fogón.
         · LA MAESTRA DE SECUNDARIA: junto a la escuela secundaria (años 60–80, de concreto y ventanales,
           con su cancha), explica con su libro a las muchachas y muchachos.
         · LA MAESTRA DE PRIMARIA: en la Escuela Rural Federal, dentro del salón (en corte, sin techo) da la
           clase frente al pizarrón, con los niños sentados en sus bancas binarias.
         · DE PUEBLO EN PUEBLO: por el camino llega la maestra rural con su burro cargado de libros, y
           los niños corren a recibirla; a lo lejos va otra, a pie, con su maleta.
       De noche: la maestra sale con su farol a la escuela, donde los adultos aprenden a leer.
       Medidas de diseño: base de 10.4 × 17.4 (igual que las otras) y el telón al fondo. */
    var PE = {
      verde: hex('#2e6b45'), blanco: hex('#f2efe6'), rojo: hex('#b8262e'), pizarra: hex('#22302a'), gis: hex('#ece9df'),
      ladrillo: hex('#a8573a'), concreto: hex('#bdb7aa'), cristal: hex('#5d7387'), cancha: hex('#b9b2a2'), aro: hex('#d2632a'),
      marino: hex('#23314f'), libro: [hex('#7a2f2a'), hex('#2f4f6f'), hex('#3e5b3b'), hex('#8a6a2a')], hoja: hex('#f3ecd8'), regadera: hex('#7d8a92')
    };
    function libro(K, color) { K.en(0, 0.008, 0, 0, function () { this.caja(0.05, 0.016, 0.07, color); }); K.en(0.003, 0.008, 0, 0, function () { this.caja(0.046, 0.012, 0.072, PE.hoja); }); }
    function pizarraMano(K) { K.en(0, 0.004, 0, 0, function () { this.caja(0.09, 0.008, 0.065, P.madera); }); K.en(0, 0.009, 0, 0, function () { this.caja(0.076, 0.004, 0.052, PE.pizarra); }); }
    /* banca binaria (pupitre para dos, como los de las escuelas rurales), mirando hacia +Z */
    function bancaBinaria(K) {
      K.en(0, 0.2, 0.06, 0, function () { this.girarX(0.18).caja(0.36, 0.018, 0.13, P.madera); });     /* el pupitre inclinado */
      K.en(0, 0.115, -0.06, 0, function () { this.caja(0.36, 0.018, 0.09, P.madera); });               /* el asiento */
      [-0.16, 0.16].forEach(function (x) {
        K.en(x, 0.1, 0, 0, function () { this.caja(0.018, 0.2, 0.22, P.maderaOsc); });
        K.en(x, 0.012, 0, 0, function () { this.caja(0.024, 0.024, 0.24, P.maderaOsc); });
      });
    }
    /* pizarrón en su caballete, mirando hacia +Z, con letras de gis */
    function pizarron(K) {
      [-0.27, 0.27].forEach(function (x) { K.en(x, 0.36, -0.03, 0, function () { this.girarX(-0.12).caja(0.03, 0.74, 0.03, P.madera); }); });
      K.en(0, 0.34, -0.12, 0, function () { this.girarX(0.35).caja(0.025, 0.66, 0.025, P.madera); });
      K.en(0, 0.5, 0, 0, function () { this.girarX(-0.12).caja(0.62, 0.42, 0.02, P.madera); });
      K.en(0, 0.5, 0.012, 0, function () { this.girarX(-0.12).caja(0.56, 0.36, 0.006, PE.pizarra); });
      K.en(0, 0.28, 0.035, 0, function () { this.caja(0.56, 0.015, 0.04, P.madera); });               /* el canal del gis */
      /* "a e i o u" y una línea de escritura, en trazos de gis */
      [[-0.2, 0.6], [-0.1, 0.6], [0.0, 0.6], [0.1, 0.6], [0.2, 0.6]].forEach(function (q, k) {
        K.en(q[0], q[1], 0.022, 0, function () { this.girarX(-0.12); if (k % 2) this.caja(0.012, 0.06, 0.004, PE.gis); else this.caja(0.05, 0.05, 0.004, PE.gis); });
      });
      K.en(0, 0.46, 0.026, 0, function () { this.girarX(-0.12).caja(0.42, 0.01, 0.004, PE.gis); });
      K.en(-0.05, 0.4, 0.03, 0, function () { this.girarX(-0.12).caja(0.32, 0.01, 0.004, PE.gis); });
    }
    function astaBandera(K) {
      K.en(0, 0.04, 0, 0, function () { this.caja(0.24, 0.08, 0.24, P.piedra); });
      K.en(0, 0.1, 0, 0, function () { this.caja(0.16, 0.05, 0.16, P.cal); });
      K.en(0, 0.75, 0, 0, function () { this.cilindro(0.012, 0.018, 1.4, 6, PE.blanco); });
      K.en(0, 1.47, 0, 0, function () { this.esfera(0.025, 6, 4, PC.dorado); });
    }
    function canastaBasquet(K) {                        /* poste, tablero y aro, mirando hacia +Z */
      K.en(0, 0.5, -0.12, 0, function () { this.cilindro(0.02, 0.025, 1.0, 6, PC.fierroClaro); });
      K.en(0, 0.92, -0.04, 0, function () { this.caja(0.04, 0.03, 0.18, PC.fierroClaro); });
      K.en(0, 0.98, 0.04, 0, function () { this.caja(0.34, 0.22, 0.02, PE.blanco); });
      K.en(0, 0.96, 0.052, 0, function () { this.caja(0.12, 0.09, 0.004, PE.rojo); });
      K.en(0, 0.9, 0.105, 0, function () { this.cilindro(0.06, 0.06, 0.01, 12, PE.aro, true); });   /* el aro, pegado al tablero */
    }
    function escuelaSecundaria(K) {                     /* edificio escolar de concreto (años 60–80), fachada hacia +Z */
      var w = 3.4, d = 1.0, h = 1.0;
      K.en(0, 0.1, 0, 0, function () { this.caja(w + 0.06, 0.2, d + 0.06, PE.ladrillo); });          /* zoclo de ladrillo */
      K.en(0, 0.55, 0, 0, function () { this.caja(w, h - 0.1, d, PE.blanco); });
      for (var c = 0; c <= 6; c++) K.en(-w / 2 + c * w / 6, h / 2, d / 2 + 0.02, 0, function () { this.caja(0.06, h, 0.05, PE.concreto); });   /* columnas */
      for (var v = 0; v < 6; v++) {
        var x = -w / 2 + (v + 0.5) * w / 6;
        if (v === 2) { K.en(x, 0.32, d / 2 + 0.01, 0, function () { this.caja(0.3, 0.56, 0.02, PE.verde); }); continue; }   /* la puerta */
        K.en(x, 0.6, d / 2 + 0.008, 0, function () { this.caja(0.42, 0.42, 0.02, PE.cristal); });
        K.en(x, 0.6, d / 2 + 0.02, 0, function () { this.caja(0.012, 0.42, 0.012, PE.concreto); this.caja(0.42, 0.012, 0.012, PE.concreto); });
        if (K.luces) K.luces.push({ p: aplicar(K.m, x, 0.6, d / 2 + 0.025), n: aplicar(K.m, x, 0.6, d / 2 + 1.025), w: 0.4, h: 0.4 });
      }
      K.en(0, h + 0.04, 0.06, 0, function () { this.caja(w + 0.3, 0.08, d + 0.3, PE.concreto); });       /* losa con volado */
      K.en(0, 0.37, d / 2 + 0.03, 0, function () { this.caja(w, 0.03, 0.04, PE.concreto); });            /* repisón */
    }
    function regadera(K) {
      K.en(0, 0.04, 0, 0, function () { this.cilindro(0.03, 0.035, 0.08, 8, PE.regadera); });
      K.en(0.05, 0.06, 0, 0, function () { this.girarZ(-0.9).cilindro(0.006, 0.01, 0.08, 5, PE.regadera); });
    }

    function puebloEducacion(K, anim) {
      var Y = 0.06;
      K.en(0, -0.16, 0, 0, function () { this.caja(10.4, 0.32, 17.4, P.maderaOsc); });
      K.en(0, -0.005, 0, 0, function () { this.caja(10.5, 0.03, 17.5, hex('#b8913e')); });
      K.en(0, Y / 2, 0, 0, function () { this.caja(10, Y, 17, P.tierra); });
      for (var i = 0; i < 44; i++) {
        K.en(entre(-4.8, 4.8), Y, entre(-8.2, 8.2), entre(0, 3), function () {
          this.escalar(entre(0.18, 0.45), 0.025, entre(0.18, 0.45)).esfera(1, 7, 4, azar() < 0.4 ? P.pasto : P.pastoSeco, true);
        });
      }
      K.en(0, Y + 0.004, 0, 0, function () { this.caja(1.0, 0.012, 17, P.camino); });                   /* calle principal */
      K.en(0, Y + 0.005, 0.6, 0, function () { this.caja(10, 0.012, 0.8, P.camino); });                  /* calle de en medio */
      K.en(-2.7, Y + 0.006, -3.85, 0, function () { this.caja(3.9, 0.014, 3.3, P.plaza); });             /* patio de la escuela rural */
      K.en(2.8, Y + 0.008, -3.95, 0, function () { this.caja(2.8, 0.016, 1.9, PE.cancha); });            /* cancha de la secundaria */
      /* el camino a los otros pueblos: sale de la calle y se va por la esquina */
      var CAM = [[1.0, 1.0], [2.0, 2.8], [2.8, 4.6], [3.5, 6.4], [4.3, 7.8], [4.95, 8.45]];
      for (var cs = 1; cs < CAM.length; cs++) (function (a, b) {
        var dx = b[0] - a[0], dz = b[1] - a[1], l = Math.sqrt(dx * dx + dz * dz);
        K.en((a[0] + b[0]) / 2, Y + 0.007, (a[1] + b[1]) / 2, Math.atan2(dx, dz), function () { this.caja(0.62, 0.012, l + 0.3, P.camino); });
      })(CAM[cs - 1], CAM[cs]);
      for (var hu = 0; hu < 12; hu++) K.en(entre(-0.35, 0.35), Y + 0.011, -7.8 + hu * 1.35 + entre(-0.3, 0.3), 0, function () { this.caja(0.04, 0.004, entre(0.4, 0.9), P.adobeOsc); });

      K.guardar().mover(0, Y, 0);
      magueyal(K, -4.5, -8.25, 1, 7, 0.62);
      magueyal(K, 1.0, -8.25, 1, 6, 0.62);

      /* ================= LA ESCUELA RURAL FEDERAL (atrás a la izquierda) ================= */
      K.en(-2.7, 0, -6.65, 0, function () { casaPueblo(this, { w: 3.4, d: 1.1, h: 1.0, muro: P.cal, banda: PC.almagre, techo: 'terrado', puerta: 0.8 }); });
      K.en(-2.7, 0, -5.82, 0, function () {                                                             /* el corredor con sus pilares */
        for (var pc = 0; pc < 5; pc++) this.en(-1.6 + pc * 0.8, 0.43, 0.22, 0, function () { this.caja(0.07, 0.86, 0.07, P.cal); this.en(0, -0.36, 0, 0, function () { this.caja(0.09, 0.14, 0.09, PC.almagre); }); });
        this.en(0, 0.9, 0.0, 0, function () { this.girarX(0.12).caja(3.5, 0.03, 0.62, P.teja); });
        this.en(0, 0.86, 0.26, 0, function () { this.caja(3.4, 0.08, 0.04, P.maderaOsc); });
      });
      rotulo(anim, -2.7, 0.86, -5.535, 0, 2.1, 0.17, 'ESCUELA RURAL FEDERAL', '');
      K.en(-0.75, 0, -5.55, 0, function () {                                                            /* la campana */
        [-0.14, 0.14].forEach(function (x) { this.en(x, 0.42, 0, 0, function () { this.cilindro(0.018, 0.022, 0.84, 5, P.madera); }); }, this);
        this.en(0, 0.84, 0, 0, function () { this.caja(0.36, 0.035, 0.035, P.maderaOsc); });
      });
      movil(anim, 'campana', -0.75, -5.55, 0, function () { this.en(0, -0.07, 0, 0, function () { this.esfera(0.06, 8, 6, P.bronce); }); }, { y: 0.82 });
      K.en(-1.25, 0, -4.9, 0, function () { astaBandera(this); });
      movil(anim, 'ondea', -1.25, -4.9, 0, function () {                                          /* la bandera, que ondea */
        [[0.065, PE.verde], [0.195, PE.blanco], [0.325, PE.rojo]].forEach(function (q) { this.en(q[0], -0.09, 0, 0, function () { this.caja(0.13, 0.18, 0.006, q[1]); }); }, this);
        this.en(0.195, -0.09, 0.004, 0, function () { this.esfera(0.02, 6, 4, P.madera); });
      }, { y: 1.4 });
      var SAYO = [P.azul, P.rojo, P.florMo, P.verdeBanda, P.rosa, P.blusa];
      /* EL SALÓN DE CLASES (en corte, sin techo, para ver adentro): la maestra frente al pizarrón y los niños
         sentados en sus bancas binarias, cada quien con su pizarra y su libro */
      K.en(-3.1, 0, -4.05, 0, function () {
        var MW = 1.3, MD = 1.0, MH = 0.62, GR = 0.07;
        this.en(0, 0.006, 0, 0, function () { this.caja(MW * 2 - 0.1, 0.012, MD * 2 - 0.1, hex('#b9a27c')); });                  /* piso de cemento pulido */
        var muro = function (x, z, w, d) { this.en(x, MH / 2, z, 0, function () { this.caja(w, MH, d, P.cal); }); this.en(x, 0.11, z, 0, function () { this.caja(w + 0.004, 0.22, d + 0.004, PC.almagre); }); this.en(x, MH + 0.012, z, 0, function () { this.caja(w + 0.02, 0.024, d + 0.02, P.adobeOsc); }); };
        muro.call(this, -MW, 0, GR, MD * 2);                                 /* el muro del pizarrón */
        muro.call(this, 0, -MD, MW * 2 + GR, GR);                            /* el de atrás */
        muro.call(this, 0, MD, MW * 2 + GR, GR);                             /* el de enfrente, con ventanas */
        muro.call(this, MW, -0.6, GR, 0.8); muro.call(this, MW, 0.6, GR, 0.8);   /* el del patio, con la puerta en medio */
        [-0.6, 0.4].forEach(function (x) { this.en(x, 0.45, MD + 0.036, 0, function () { this.caja(0.42, 0.26, 0.006, P.negro); this.en(0, 0, 0.004, 0, function () { this.caja(0.02, 0.26, 0.004, P.madera); }); }); this.en(x, 0.45, MD - 0.036, 0, function () { this.caja(0.42, 0.26, 0.006, hex('#3a4a55')); }); }, this);
        this.en(-MW + 0.045, 0.43, 0, 0, function () { this.caja(0.02, 0.34, 0.9, P.madera); this.mover(0.004, 0, 0).caja(0.02, 0.3, 0.86, PE.pizarra);   /* el pizarrón en el muro */
          [[-0.25, 0.08], [0.05, 0.08], [-0.15, -0.04], [0.15, -0.04], [-0.05, -0.12]].forEach(function (q) { this.en(0.012, q[1], q[0], 0, function () { this.caja(0.003, 0.012, 0.18, PE.gis); }); }, this); });
        this.en(-0.95, 0, -0.62, 0.15, function () { mesita(this, 0.4, 0.26); this.en(-0.08, 0.24, 0, 0, function () { libro(this, PE.libro[0]); }); this.en(0.08, 0.24, 0.02, 0.4, function () { libro(this, PE.libro[1]); }); });   /* el escritorio */
        for (var fb = 0; fb < 3; fb++) for (var cb = 0; cb < 2; cb++) (function (x, z, k) {
          this.en(x, 0.012, z, -Math.PI / 2, function () {
            bancaBinaria(this);
            this.en(-0.08, 0.215, 0.07, 0, function () { pizarraMano(this); }); this.en(0.09, 0.215, 0.06, 0.3, function () { libro(this, PE.libro[k % 4]); });
            [-0.085, 0.085].forEach(function (u, j) { this.en(u, 0, -0.066, 0, function () { infante(this, SAYO[(k * 2 + j) % SAYO.length], 'frente', 0.124); }); }, this);   /* sentados en su banca */
          });
        }).call(this, -0.25 + fb * 0.5, -0.42 + cb * 0.8, fb * 2 + cb);
      });
      sanadora(K, anim, -4.05, -3.85, Math.PI / 2, { brazos: 'arriba', falda: PE.marino, rebozo: P.rebozos[1], blusa: PE.blanco, y: 0.012, accion: { tipo: 'explicar', lados: [1], herramienta: HERR.gis },
        info: ['La maestra de primaria', 'Las primeras maestras llegaron para impartir la educación primaria. Su labor consistía en acompañar a las niñeces en sus procesos de aprendizaje, contribuyendo a acercar los contenidos educativos de la época.', 'En el salón de clases'] });
      K.en(-4.05, 0.012, -3.85, 0, function () { this.cilindro(0.26, 0.28, 0.012, 16, P.laja); });
      /* la huerta escolar: surcos, plantitas y un niño con la regadera */
      K.en(-3.5, 0, -1.65, 0, function () {
        this.en(0, 0.02, 0, 0, function () { this.caja(1.6, 0.04, 0.9, P.adobeOsc); });
        for (var su = 0; su < 4; su++) this.en(0, 0.05, -0.33 + su * 0.22, 0, function () { this.caja(1.5, 0.04, 0.08, P.tierra); for (var pl = 0; pl < 7; pl++) this.en(-0.66 + pl * 0.22, 0.04, 0, 0, function () { planta(this, P.hierba, su % 2 ? P.florAm : null, 0.07); }); });
        [-0.82, 0.82].forEach(function (x) { this.en(x, 0.12, 0, 0, function () { this.caja(0.03, 0.24, 0.94, P.madera); }); }, this);
      });
      K.en(-2.55, 0, -1.6, -Math.PI / 2, function () { infante(this, P.azul); this.en(-0.06, 0.06, 0.06, 0, function () { regadera(this); }); });
      tramo(K, -4.75, -5.35, -4.75, -1.05); tramo(K, -4.75, -1.05, -1.4, -1.05);
      letrero(K, anim, -0.62, -3.6, Math.PI / 2, 'MAESTRAS', 'de primaria');

      /* ================= LA SECUNDARIA (atrás a la derecha; ya de los años 60 a 80) ================= */
      K.en(2.8, 0, -6.75, 0, function () { escuelaSecundaria(this); });
      rotulo(anim, 2.8, 0.905, -6.2, 0, 1.3, 0.16, 'ESCUELA SECUNDARIA', '');
      [1.62, 3.98].forEach(function (x, k) { K.en(x, 0, -3.95, k ? -Math.PI / 2 : Math.PI / 2, function () { canastaBasquet(this); }); });
      K.en(2.8, 0.009, -3.95, 0, function () {                                                          /* las rayas de la cancha */
        this.caja(2.6, 0.003, 0.02, PE.blanco); this.en(0, 0, 0, 0, function () { this.cilindro(0.25, 0.25, 0.003, 16, PE.blanco, true); });
        [-0.88, 0.88].forEach(function (z) { this.en(0, 0, z, 0, function () { this.caja(2.6, 0.003, 0.02, PE.blanco); }); }, this);
        [-1.3, 1.3].forEach(function (x) { this.en(x, 0, 0, 0, function () { this.caja(0.02, 0.003, 1.78, PE.blanco); }); }, this);
      });
      movil(anim, 'salta', 2.35, -3.75, Math.PI / 2, function () { mujer(this, { escala: 0.82, falda: PE.marino, blusa: PE.blanco, rebozo: PE.marino, brazos: 'arriba' }); });
      movil(anim, 'salta', 3.3, -4.15, -Math.PI / 2, function () { mujer(this, { escala: 0.82, falda: PE.marino, blusa: PE.blanco, rebozo: PE.marino, brazos: 'arriba' }); });
      movil(anim, 'salta', 3.0, -3.5, -Math.PI / 2, function () { hombre(this, { escala: 0.82, brazos: 'frente' }); });
      anim.pelota.push({ a: [2.45, 0.08, -3.75], b: [3.2, 0.08, -4.1], alto: 0.5 });
      sanadora(K, anim, 1.35, -4.75, Math.PI / 2 + 0.3, { canas: false, brazos: 'frente', falda: hex('#4a4f58'), blusa: PE.blanco, rebozo: PE.marino, accion: { tipo: 'explicar', lados: [1], herramienta: HERR.libro },   /* la maestra de la secundaria, con sus alumnos en la cancha */
        info: ['La maestra de secundaria', 'Para muchas mujeres de la región, concluir los estudios básicos representaba un desafío y un privilegio. La falta de instituciones educativas, los roles y estereotipos de género que limitaban su acceso a la educación.', 'La escuela secundaria'] });
      K.en(4.55, 0, -5.4, 0, function () { pirul(this, 1.05); });
      letrero(K, anim, 0.62, -5.1, -Math.PI / 2, 'SECUNDARIA', 'El acceso de las mujeres');
      organos(K, 4.85, -7.4, 4.85, -2.8);

      /* ================= EN EL MEDIO: casas del pueblo ================= */
      K.en(-2.6, 0, -0.4, 0, function () { casaPueblo(this, { w: 1.5, d: 0.85, h: 0.85, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: -0.3 }); });
      K.en(2.6, 0, -1.0, 0, function () { casaPueblo(this, { w: 1.7, d: 0.95, h: 0.85, muro: P.cal, banda: PC.almagre, techo: 'terrado', puerta: 0.4 }); });
      K.en(4.4, 0, -1.3, 0, function () { maguey(this, 0.85); });
      anim.humo.push([-3.0, 1.0, -0.4]);

      /* ================= EN CASA (adelante a la izquierda) ================= */
      K.en(-2.9, 0, 2.15, 0, function () { casaPueblo(this, { w: 2.6, d: 1.1, h: 0.95, muro: P.cal, banda: PC.almagre, techo: 'terrado', puerta: 0.5 }); });
      K.en(-2.8, 0, 4.0, 0, function () {                                                               /* la ramada del patio */
        [[-0.85, -0.6], [0.85, -0.6], [-0.85, 0.6], [0.85, 0.6]].forEach(function (q) { this.en(q[0], 0.42, q[1], 0, function () { this.cilindro(0.025, 0.03, 0.84, 6, P.madera); }); }, this);
        for (var vr = 0; vr < 6; vr++) this.en(-0.8 + vr * 0.32, 0.86, 0, 0, function () { this.caja(0.04, 0.035, 1.3, P.madera); });
        this.en(0, 0.89, 0, 0, function () { this.caja(1.85, 0.02, 1.35, P.zacate); });
        this.en(0, 0.006, 0, 0, function () { this.caja(1.1, 0.012, 0.8, P.petate); });
        for (var tp = 0; tp < 6; tp++) this.en(-0.45 + tp * 0.18, 0.014, 0, 0, function () { this.caja(0.012, 0.004, 0.78, P.zacate); });
      });
      sanadora(K, anim, -3.25, 4.0, Math.PI / 2, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[3], cabezaRebozo: true, accion: { tipo: 'mostrar', herramienta: HERR.libro },   /* les enseña la cartilla */
        info: ['Aprender en casa', 'Ante la ausencia de escuelas en algunas comunidades, las mujeres abrieron las puertas de sus casas para convertirlas en espacios de aprendizaje. Allí compartían conocimientos y acompañaban la educación de las niñeces en los niveles preescolar y primaria, acercando oportunidades de enseñanza a sus localidades.', 'Educación en casa'] });
      [[-2.65, 3.75, P.azul], [-2.6, 4.25, P.florMo], [-2.35, 4.0, P.rojo]].forEach(function (q, k) {
        K.en(q[0], 0, q[1], -Math.PI / 2 + (k - 1) * 0.3, function () { infante(this, q[2], 'frente', 0.012); });   /* sentados en el petate */
        K.en(q[0] - 0.08, 0.01, q[1], 0, function () { pizarraMano(this); });
      });
      K.en(-2.25, 0, 4.55, 0, function () { for (var g = 0; g < 9; g++) this.en(entre(-0.05, 0.05), 0.006, entre(-0.05, 0.05), 0, function () { this.esfera(0.008, 4, 3, PC.maiz); }); });   /* granos de maíz para contar */
      K.en(-1.55, 0, 3.05, 0, function () { comal(this); this.en(0.2, 0, 0.05, 0, function () { olla(this, 0.07); }); });
      anim.fuego.push([-1.55, 0.12, 3.05]); anim.humo.push([-1.55, 0.25, 3.05]);
      movil(anim, 'atenta', -1.55, 3.35, Math.PI, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[4], rebozo: P.rebozos[0], canas: true, accion: { tipo: 'tortear', herramienta: HERR.tortilla } }); });   /* la abuela echa las tortillas */
      K.en(-4.3, 0, 5.6, 0, function () {
        [-0.5, 0.5].forEach(function (z) { this.en(0, 0.38, z, 0, function () { this.cilindro(0.02, 0.025, 0.76, 6, P.madera); }); }, this);
        this.en(0, 0.74, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.004, 0.004, 1.0, 3, P.zacate); });
      });
      [[-0.32, 0.22, P.lienzo], [-0.05, 0.14, P.rebozos[2]], [0.25, 0.2, P.lienzo]].forEach(function (q) {
        movil(anim, 'mece', -4.3, 5.6 + q[0], Math.PI / 2, function () { this.mover(0, -q[1] / 2, 0).caja(0.2, q[1], 0.008, q[2]); }, { y: 0.74 });
      });
      K.en(-1.9, 0, 6.8, 0, function () { this.en(0, 0, 0, 0, function () { infante(this, P.verdeBanda); }); this.en(0.12, 0.003, 0.05, 0, function () { this.caja(0.18, 0.003, 0.004, P.adobeOsc); this.en(0.02, 0, 0.05, 0.6, function () { this.caja(0.12, 0.003, 0.004, P.adobeOsc); }); }); });   /* escribe en la tierra */
      [[-3.9, 7.25, 0.06, 0.07], [-1.3, 7.6, 0.2, 0.25]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: q[2], rz: q[3] }); });
      organos(K, -4.85, 8.25, -0.75, 8.25, true); organos(K, -4.85, 1.4, -4.85, 8.25);
      K.en(-1.0, 0, 7.9, 0, function () { nopal(this, 0.95); });
      /* la milpa de la casa: maíz, con su espiga y sus elotes */
      for (var mf = 0; mf < 4; mf++) for (var mc = 0; mc < 7; mc++) K.en(-4.35 + mc * 0.3 + (mf % 2) * 0.12, 0, 6.55 + mf * 0.42, entre(0, 3), function () {
        var hM = entre(0.5, 0.68);
        this.en(0, hM / 2, 0, 0, function () { this.cilindro(0.008, 0.012, hM, 4, P.hierba); });
        for (var hj = 0; hj < 4; hj++) this.en(0, 0.12 + hj * 0.11, 0, hj * 1.7, function () { this.girarZ(0.9).mover(0, 0.07, 0).escalar(1, 1, 0.25).cilindro(0, 0.018, 0.16, 3, hj % 2 ? P.hierba : P.pastoSeco); });
        this.en(0, hM + 0.04, 0, 0, function () { this.cilindro(0, 0.012, 0.09, 3, P.zacate); });
        this.en(0.02, hM * 0.55, 0, 0, function () { this.girarZ(-0.35).cilindro(0.013, 0.016, 0.07, 5, P.ruda); });
      });
      letrero(K, anim, -0.62, 5.1, Math.PI / 2, 'LA ENSEÑANZA', 'en el hogar');

      /* ================= DE PUEBLO EN PUEBLO (adelante a la derecha) ================= */
      K.en(1.7, 0, 3.5, 0, function () {                                                                /* poste con las tablas de los caminos */
        this.en(0, 0.45, 0, 0, function () { this.cilindro(0.025, 0.03, 0.9, 6, P.madera); });
        this.en(0.18, 0.78, 0, 0, function () { this.caja(0.4, 0.09, 0.02, P.madera); });
        this.en(-0.16, 0.64, 0, 0.5, function () { this.caja(0.36, 0.08, 0.02, P.madera); });
      });
      rotulo(anim, 1.88, 0.78, 3.515, 0, 0.36, 0.07, 'OTROS PUEBLOS →', '');
      sanadora(K, anim, 2.55, 4.9, Math.PI + 0.45, { brazos: 'frente', falda: P.faldas[2], rebozo: P.rebozos[0], blusa: PE.blanco, accion: { tipo: 'explicar', lados: [1], herramienta: HERR.libro },   /* saluda a los niños con su libro */
        info: ['La maestra de pueblo en pueblo', 'Con el propósito de acercar la educación a las localidades más alejadas, algunas maestras recorrían grandes distancias para impartir clases en distintos pueblos de la región. Con los recursos disponibles, asumían la necesaria responsabilidad de facilitar la enseñanza en comunidades que tenían un acceso limitado a los derechos educativos.', 'Maestras rurales'] });
      K.en(3.05, 0, 5.45, Math.PI + 0.45, function () {                                          /* su burro con el cajón de libros y la maleta */
        burro(this, true);
        this.en(0, 0.36, 0, 0, function () { this.caja(0.22, 0.12, 0.2, P.madera); [0, 1].forEach(function (k) { this.en(-0.05 + k * 0.1, 0.07, 0, 0, function () { libro(this, PE.libro[k]); }); }, this); });
        this.en(0.14, 0.3, -0.05, 0, function () { this.caja(0.06, 0.12, 0.16, P.negro); });
      });
      movil(anim, 'salta', 2.2, 4.25, Math.PI * 0.75, function () { infante(this, P.rojo, 'arriba'); });
      movil(anim, 'salta', 2.6, 4.2, Math.PI * 0.9, function () { infante(this, P.azul, 'arriba'); });
      movil(anim, 'camina', 4.0, 7.4, 0, function () {                                             /* a lo lejos, otra maestra se va al siguiente pueblo */
        mujer(this, { falda: PE.marino, rebozo: P.rebozos[4], blusa: PE.blanco, cabezaRebozo: true });
        this.en(0.13, 0.1, 0.02, 0, function () { this.caja(0.05, 0.12, 0.16, P.negro); });
      }, { ruta: [[3.5, 6.4], [4.3, 7.8], [4.75, 8.3]], vel: 0.12 });
      [[3.9, 5.7], [4.4, 6.6], [2.1, 6.4], [1.6, 7.6], [3.4, 8.0]].forEach(function (q, k) { K.en(q[0], 0, q[1], entre(0, 3), function () { if (k % 2) maguey(this, 0.75); else nopal(this, 0.9); }); });
      K.en(1.2, 0, 7.4, 0, function () { pirul(this, 1.1); });
      letrero(K, anim, 0.62, 4.6, -Math.PI / 2, 'MAESTRAS', 'itinerantes o viajeras');
      organos(K, 4.85, 1.4, 4.85, 6.6);

      /* ================= LA VIDA EN LAS CALLES ================= */
      movil(anim, 'camina', -0.2, 6.0, 0, function () { infante(this, P.azul); this.en(0.06, 0.12, 0.05, 0, function () { libro(this, PE.libro[1]); }); this.en(0.18, 0, 0, 0, function () { infante(this, P.rosa); }); }, { ruta: [[-0.2, 8.0], [-0.15, -3.2], [-1.0, -3.6]], vel: 0.2 });
      movil(anim, 'camina', 0.25, -1.5, 0, function () { mujer(this, { escala: 0.82, falda: PE.marino, blusa: PE.blanco, rebozo: PE.marino }); this.en(0.1, 0.25, 0.08, 0, function () { libro(this, PE.libro[3]); }); }, { ruta: [[0.25, 7.5], [0.25, -3.3], [1.0, -4.6]], vel: 0.18 });
      movil(anim, 'camina', 2.0, 0.6, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[2], brazos: 'cantaro' }); }, { ruta: [[4.6, 0.55], [0.8, 0.55]], vel: 0.2 });
      movil(anim, 'deambula', 0.1, 1.6, 0, function () { perro(this); }, { rx: 0.25, rz: 1.0, vel: 0.33 });
      [[-0.3, -1.6], [1.3, -0.4]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.2, rz: 0.25 }); });
      /* DE NOCHE (solo con «Noche» en la vista de cerca): la maestra va con su farol a la escuela,
         donde de noche aprenden a leer los adultos que trabajan en el campo de día */
      movil(anim, 'camina', -0.3, 5.6, 0, function () {
        mujer(this, { escala: 1.15, canas: true, falda: PE.marino, rebozo: P.rebozos[1], blusa: PE.blanco, brazos: 'frente', cabezaRebozo: true });
        this.en(-0.1, 0.3, 0.14, 0, function () { libro(this, PE.libro[0]); });
        this.en(0.12, 0.3, 0.14, 0, function () {
          this.caja(0.07, 0.008, 0.07, P.negro); this.mover(0, 0.1, 0).caja(0.07, 0.008, 0.07, P.negro);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { this.en(q[0] * 0.032, -0.05, q[1] * 0.032, 0, function () { this.caja(0.008, 0.1, 0.008, P.negro); }); }, this);
        });
      }, { ruta: [[-0.3, 5.6], [-0.34, -2.87], [-1.4, -3.3]], vel: 0.2, noche: true, farol: [0.12, 0.35, 0.14] });
      [[0, -2, 3.0, 2.3, 0.22], [1.5, 2, 2.4, 2.45, -0.28]].forEach(function (q) {
        movil(anim, 'vuela', q[0], q[1], 0, function () {
          this.caja(0.04, 0.025, 0.11, P.negro);
          [-1, 1].forEach(function (l) { this.en(l * 0.075, 0.015, 0, 0, function () { this.girarZ(l * 0.4).caja(0.14, 0.006, 0.05, P.negro); }); }, this);
        }, { radio: q[2], y: q[3], vel: q[4] });
      });

      var ORDEN = ['Aprender en casa', 'La maestra de secundaria', 'La maestra de primaria', 'La maestra de pueblo en pueblo'];
      anim.puntos.sort(function (a, b) { return ORDEN.indexOf(a.titulo) - ORDEN.indexOf(b.titulo); });
      K.soltar();
      return { alto: 2.1, ancho: 10.5, largo: 17.5, suelo: Y, telon: 'teotihuacan' };
    }

    /* ================== EL PUEBLO DE LA PARROQUIA (Valle de Teotihuacán, 1905–1990) ==================
       Un pueblo grande del valle alrededor de su parroquia, hecha a partir de la Parroquia de la
       Santa Cruz de Tecámac: fachada encalada color crema, portada de cantera rosa con su puerta de
       madera en arco, pilastras, ventana octagonal con vitral, nicho con la cruz, jarrones, remate con
       volutas y la cruz de fierro; a la izquierda la torre de tres cuerpos con su campana y cupulín.
       La nave va "en corte" (sin techo, como en las maquetas de arquitectura) para ver por dentro las
       BANCAS DE MADERA, el retablo dorado y a las señoras rezando.
       Enfrente: el atrio con su barda, su portón, la cruz atrial y los cipreses; después la plaza con
       su kiosco, jardín y globero; alrededor, manzanas de casas y la casa cural.
       Las mujeres, cada una con su letrero y destacada (más grande, anillo de luz dorada):
         · CATECISMO EN EL ATRIO: la catequista enseña la doctrina a los niños en bancas de madera,
         · LA CATEQUESIS EN LOS HOGARES (una sola ficha): la catequista toca a la puerta de una casa con su catecismo,
           y, enfrente, en el patio de una vecina que presta su casa se da el catecismo,
         · LAS SEÑORAS DEL ROSARIO: rezan frente al altar de una casa y llevan a la Virgen peregrina
           de casa en casa,
         · LAS BANCAS DE MADERA: dentro del templo, la señora que cuida y limpia las bancas.
       De noche: las señoras salen con su farol y sus velas a rezar el rosario a la siguiente casa.
       Medidas de diseño: base de 10.4 × 17.4 (igual que las otras) y el telón al fondo. */
    var PI2 = {
      crema: hex('#efe3c8'), cremaOsc: hex('#ddcdaa'), cantera: hex('#b98472'), canteraOsc: hex('#9a6a5a'), almagre: hex('#a5452f'),
      puerta: hex('#7a3f22'), vitral: hex('#3c5d8a'), oro: hex('#c9a14a'), piso: hex('#cfc4ae'), cipres: hex('#2f5a34'), cipresOsc: hex('#25482a'),
      kiosco: hex('#3f6b55'), globos: [hex('#d9452b'), hex('#f2c94c'), hex('#4e8fd1'), hex('#7bbf5a'), hex('#d96aa8')], virgen: hex('#3d6aa8'), mantel: hex('#f6f2e8')
    };
    function cipres(K, h) {
      K.en(0, 0.06, 0, 0, function () { this.cilindro(0.03, 0.035, 0.12, 5, P.tronco); });
      K.en(0, 0.08 + h / 2, 0, 0, function () { this.cilindro(0, 0.13, h, 7, PI2.cipres); });
      K.en(0, 0.08 + h * 0.3, 0, 0, function () { this.cilindro(0.06, 0.135, h * 0.5, 7, PI2.cipresOsc); });
    }
    /* banca de madera de iglesia, mirando hacia -Z (hacia el altar): asiento, respaldo y reclinatorio */
    function bancaIglesia(K, largo) {
      largo = largo || 0.62;
      K.en(0, 0.11, 0, 0, function () { this.caja(largo, 0.02, 0.12, P.madera); });
      K.en(0, 0.21, 0.06, 0, function () { this.girarX(-0.12).caja(largo, 0.15, 0.02, P.madera); });
      K.en(0, 0.03, -0.1, 0, function () { this.caja(largo, 0.02, 0.05, P.maderaOsc); });
      [-1, 1].forEach(function (l) { K.en(l * largo / 2, 0.13, 0, 0, function () { this.caja(0.025, 0.26, 0.16, P.maderaOsc); }); });
    }
    /* LA PARROQUIA: fachada hacia +Z con el frente en z = 0; la nave va hacia -Z */
    function parroquia(K) {
      var W = 1.95, L = 4.4, H = 1.55;
      /* la nave en corte: muros, cornisa, contrafuertes y ventanas */
      K.en(-W / 2 + 0.07, H / 2, -L / 2, 0, function () { this.caja(0.14, H, L, PI2.crema); });
      K.en(W / 2 - 0.07, H / 2, -L / 2, 0, function () { this.caja(0.14, H, L, PI2.crema); });
      K.en(0, H / 2, -L + 0.07, 0, function () { this.caja(W, H, 0.14, PI2.crema); });
      [-1, 1].forEach(function (l) { K.en(l * (W / 2 - 0.07), H + 0.03, -L / 2, 0, function () { this.caja(0.2, 0.06, L, PI2.cantera); }); });
      K.en(0, H + 0.03, -L + 0.07, 0, function () { this.caja(W + 0.06, 0.06, 0.2, PI2.cantera); });
      /* rodapié: solo por fuera de los muros (antes era una caja entera que tapaba el piso de la nave) */
      [-1, 1].forEach(function (l) { K.en(l * W / 2, 0.07, -L / 2, 0, function () { this.caja(0.16, 0.14, L + 0.04, PI2.cremaOsc); }); });
      K.en(0, 0.07, -L, 0, function () { this.caja(W + 0.16, 0.14, 0.16, PI2.cremaOsc); });
      [-1.2, -2.4, -3.6].forEach(function (z) {
        K.en(W / 2 + 0.08, 0.62, z, 0, function () { this.caja(0.18, 1.24, 0.22, PI2.crema); this.en(0.0, 0.66, 0, 0, function () { this.girarZ(0.5).caja(0.12, 0.2, 0.22, PI2.cremaOsc); }); });
        K.en(W / 2 + 0.005, 1.05, z + 0.6, 0, function () { this.caja(0.02, 0.3, 0.16, P.negro); this.en(0, 0.17, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.08, 0.08, 0.021, 8, P.negro); }); });
      });
      [-1.7, -2.9, -4.0].forEach(function (z) { K.en(-W / 2 - 0.08, 0.62, z, 0, function () { this.caja(0.18, 1.24, 0.22, PI2.crema); }); });
      /* por dentro: piso de losa, altar, retablo dorado y las bancas de madera */
      K.en(0, 0.012, -L / 2, 0, function () { this.caja(W - 0.28, 0.02, L - 0.28, PI2.piso); });
      for (var lz = 0; lz < 11; lz++) K.en(0, 0.023, -0.3 - lz * 0.37, 0, function () { this.caja(W - 0.3, 0.002, 0.012, PI2.cremaOsc); });
      K.en(0, 0.05, -L + 0.48, 0, function () { this.caja(1.3, 0.08, 0.5, PI2.cantera); });                    /* el presbiterio */
      K.en(0, 0.2, -L + 0.45, 0, function () { this.caja(0.56, 0.24, 0.2, PI2.cremaOsc); this.mover(0, 0.125, 0.005).caja(0.6, 0.012, 0.22, PI2.mantel); this.en(0, -0.05, 0.103, 0, function () { this.caja(0.58, 0.14, 0.004, PI2.mantel); }); });
      K.en(0, 0.78, -L + 0.17, 0, function () {                                                               /* retablo */
        this.caja(1.3, 1.26, 0.06, PI2.oro);
        [-0.5, -0.17, 0.17, 0.5].forEach(function (x) { this.en(x, 0, 0.04, 0, function () { this.cilindro(0.03, 0.035, 1.2, 6, PI2.oro); }); }, this);
        [-0.34, 0.34].forEach(function (x) { this.en(x, 0.12, 0.035, 0, function () { this.caja(0.18, 0.32, 0.02, PI2.canteraOsc); this.en(0, -0.04, 0.012, 0, function () { this.escalar(1, 1.8, 1).esfera(0.035, 6, 4, PI2.virgen); }); }); }, this);
        this.en(0, 0.18, 0.04, 0, function () { this.caja(0.03, 0.44, 0.02, P.maderaOsc); this.mover(0, 0.1, 0.005).caja(0.24, 0.03, 0.02, P.maderaOsc); });   /* la Santa Cruz */
        this.en(0, 0.66, 0, 0, function () { this.caja(0.7, 0.1, 0.06, PI2.oro); });
      });
      [-0.18, -0.06, 0.06, 0.18].forEach(function (x) { K.en(x, 0.35, -L + 0.4, 0, function () { this.cilindro(0.012, 0.014, 0.1, 6, PI2.mantel); }); });
      for (var fb = 0; fb < 7; fb++) [-0.42, 0.42].forEach(function (x) { K.en(x, 0.02, -0.75 - fb * 0.42, 0, function () { bancaIglesia(this, 0.6); }); });
      /* LA FACHADA */
      K.en(0, H / 2 + 0.04, -0.08, 0, function () { this.caja(W, H + 0.08, 0.16, PI2.crema); });
      K.en(0, 1.66, -0.08, 0, function () { this.caja(1.45, 0.14, 0.16, PI2.crema); });                      /* el remate, con su curva */
      K.en(0, 1.79, -0.08, 0, function () { this.caja(1.0, 0.12, 0.16, PI2.crema); });
      K.en(0, 1.9, -0.08, 0, function () { this.caja(0.56, 0.12, 0.16, PI2.crema); });
      [-1, 1].forEach(function (l) {
        K.en(l * 0.73, 1.6, -0.08, 0, function () { this.girarX(Math.PI / 2).cilindro(0.11, 0.11, 0.16, 10, PI2.crema); });   /* volutas */
        K.en(l * 0.5, 1.73, -0.08, 0, function () { this.girarX(Math.PI / 2).cilindro(0.08, 0.08, 0.16, 10, PI2.crema); });
        K.en(l * 0.28, 1.86, -0.08, 0, function () { this.girarX(Math.PI / 2).cilindro(0.07, 0.07, 0.16, 10, PI2.crema); });
      });
      K.en(0, 1.97, -0.08, 0, function () { this.caja(0.6, 0.03, 0.2, PI2.cantera); });
      K.en(0, 2.12, -0.08, 0, function () { this.caja(0.025, 0.26, 0.025, PC.fierro); this.mover(0, 0.05, 0).caja(0.14, 0.025, 0.025, PC.fierro); });   /* cruz de fierro */
      K.en(W / 2 - 0.06, 1.68, -0.1, 0, function () { this.cilindro(0.065, 0.075, 0.18, 8, PI2.crema); this.mover(0, 0.16, 0).cilindro(0, 0.08, 0.16, 8, PI2.cantera); });   /* garita de la esquina */
      /* la portada de cantera */
      K.en(0, 0, 0.02, 0, function () {
        this.en(0, 0.03, 0, 0, function () { this.caja(1.1, 0.06, 0.14, PI2.canteraOsc); });                    /* la grada */
        [-1, 1].forEach(function (l) {
          this.en(l * 0.36, 0.42, 0, 0, function () { this.caja(0.12, 0.78, 0.07, PI2.cantera); });
          this.en(l * 0.36, 0.1, 0.005, 0, function () { this.caja(0.15, 0.16, 0.08, PI2.canteraOsc); });
          this.en(l * 0.34, 1.02, 0, 0, function () { this.caja(0.1, 0.38, 0.06, PI2.cantera); });
          this.en(l * 0.36, 1.27, 0.0, 0, function () { this.cilindro(0.035, 0.03, 0.08, 6, PI2.cantera); this.mover(0, 0.08, 0).esfera(0.045, 7, 5, PI2.cantera); this.mover(0, 0.06, 0).cilindro(0, 0.02, 0.05, 5, PI2.cantera); });   /* jarrones */
          this.en(l * 0.15, 1.33, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.05, 0.05, 0.05, 8, PI2.cantera); });
        }, this);
        this.en(0, 0.52, -0.012, 0, function () { this.girarX(Math.PI / 2).cilindro(0.26, 0.26, 0.05, 16, PI2.cantera); });   /* arco */
        this.en(0, 0.27, 0.005, 0, function () { this.caja(0.42, 0.54, 0.03, PI2.puerta); });                    /* la puerta de madera */
        this.en(0, 0.54, 0.005, 0, function () { this.girarX(Math.PI / 2).cilindro(0.21, 0.21, 0.03, 14, PI2.puerta); });
        this.en(0, 0.38, 0.022, 0, function () { this.caja(0.008, 0.66, 0.006, P.maderaOsc); });
        [0.15, 0.36].forEach(function (y) { this.en(0, y, 0.022, 0, function () { this.caja(0.38, 0.008, 0.006, P.maderaOsc); }); }, this);
        this.en(0, 0.81, 0.01, 0, function () { this.caja(0.95, 0.06, 0.09, PI2.cantera); });                    /* cornisa */
        this.en(0, 1.03, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.14, 0.14, 0.05, 8, PI2.cantera); });   /* ventana octagonal */
        this.en(0, 1.03, 0.012, 0, function () { this.girarX(Math.PI / 2).cilindro(0.095, 0.095, 0.05, 8, PI2.vitral); });
        this.en(0, 1.03, 0.04, 0, function () { this.caja(0.02, 0.11, 0.008, PI2.oro); this.caja(0.08, 0.02, 0.008, PI2.oro); });
        this.en(0, 1.24, 0.01, 0, function () { this.caja(0.85, 0.05, 0.08, PI2.cantera); });
        this.en(0, 1.42, 0, 0, function () { this.caja(0.22, 0.26, 0.06, PI2.cantera); this.en(0, 0, 0.02, 0, function () { this.caja(0.15, 0.19, 0.04, PI2.canteraOsc); }); this.en(0, 0.0, 0.045, 0, function () { this.caja(0.025, 0.13, 0.01, PI2.crema); this.caja(0.09, 0.025, 0.01, PI2.crema); }); });   /* nicho con la cruz */
      });
      /* LA TORRE (a la izquierda) */
      K.en(-W / 2 - 0.3, 0, -0.32, 0, function () {
        this.en(0, 0.83, 0, 0, function () { this.caja(0.62, 1.66, 0.62, PI2.crema); });
        [0.95, 1.5].forEach(function (y) { this.en(0, y, 0, 0, function () { this.caja(0.64, 0.035, 0.64, PI2.almagre); }); }, this);
        this.en(0, 1.69, 0, 0, function () { this.caja(0.7, 0.06, 0.7, PI2.almagre); });
        this.en(0, 1.95, 0, 0, function () { this.caja(0.52, 0.46, 0.52, PI2.crema); });                       /* el campanario */
        [[0, 0.261, 0], [0, -0.261, 0], [0.261, 0, 1], [-0.261, 0, 1]].forEach(function (q) {
          this.en(q[0], 1.92, q[1], q[2] ? Math.PI / 2 : 0, function () {
            this.caja(0.24, 0.26, 0.006, P.negro); this.en(0, 0.13, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.12, 0.12, 0.006, 10, P.negro); });
            this.en(0, 0.0, 0.004, 0, function () { this.caja(0.3, 0.02, 0.006, PI2.almagre); });
            [-1, 1].forEach(function (l) { this.en(l * 0.16, 0.04, 0.004, 0, function () { this.caja(0.03, 0.34, 0.006, PI2.almagre); }); }, this);
          });
        }, this);
        this.en(0, 2.2, 0, 0, function () { this.caja(0.6, 0.05, 0.6, PI2.almagre); });
        this.en(0, 2.36, 0, 0, function () { this.caja(0.38, 0.28, 0.38, PI2.crema); });
        [[0, 0.191, 0], [0, -0.191, 0], [0.191, 0, 1], [-0.191, 0, 1]].forEach(function (q) { this.en(q[0], 2.36, q[1], q[2] ? Math.PI / 2 : 0, function () { this.caja(0.12, 0.16, 0.004, P.negro); }); }, this);
        this.en(0, 2.52, 0, 0, function () { this.caja(0.44, 0.04, 0.44, PI2.almagre); });
        this.en(0, 2.54, 0, 0, function () { this.esfera(0.19, 10, 8, PI2.crema, true); });
        this.en(0, 2.76, 0, 0, function () { this.cilindro(0.04, 0.05, 0.08, 6, PI2.crema); this.mover(0, 0.12, 0).caja(0.02, 0.16, 0.02, PC.fierro); this.mover(0, 0.03, 0).caja(0.09, 0.02, 0.02, PC.fierro); });
      });
    }
    function kiosco(K) {
      K.en(0, 0.09, 0, 0, function () { this.cilindro(0.75, 0.78, 0.18, 8, P.cal); });
      K.en(0, 0.185, 0, 0, function () { this.cilindro(0.76, 0.76, 0.012, 8, PI2.piso); });
      K.en(0, 0.05, 0.8, 0, function () { this.caja(0.4, 0.1, 0.12, P.cal); });                                 /* escalones */
      for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2 + Math.PI / 8; K.en(Math.cos(a) * 0.68, 0.55, Math.sin(a) * 0.68, 0, function () { this.cilindro(0.018, 0.02, 0.74, 6, PI2.kiosco); }); }
      K.en(0, 0.33, 0, 0, function () { this.girarY(Math.PI / 8).cilindro(0.69, 0.69, 0.02, 8, PI2.kiosco, true); });   /* barandal */
      K.en(0, 0.95, 0, 0, function () { this.girarY(Math.PI / 8).cilindro(0.86, 0.86, 0.06, 8, PI2.kiosco); });
      K.en(0, 1.17, 0, 0, function () { this.girarY(Math.PI / 8).cilindro(0, 0.88, 0.38, 8, PI2.kiosco); });
      K.en(0, 1.4, 0, 0, function () { this.esfera(0.05, 6, 4, PC.dorado); });
    }
    function altarCasa(K) {                             /* altarcito en la puerta de una casa: mantel, la Virgen, flores y velas */
      K.en(0, 0.13, 0, 0, function () { this.caja(0.4, 0.26, 0.24, P.madera); });
      K.en(0, 0.27, 0, 0, function () { this.caja(0.44, 0.02, 0.28, PI2.mantel); });
      K.en(0, 0.19, 0.12, 0, function () { this.caja(0.42, 0.14, 0.004, PI2.mantel); });
      K.en(0, 0.36, -0.06, 0, function () { this.caja(0.16, 0.2, 0.08, P.madera); this.en(0, 0, 0.03, 0, function () { this.escalar(1, 1.9, 0.8).esfera(0.04, 7, 5, PI2.virgen); this.mover(0, 0.035, 0.0).esfera(0.022, 6, 4, P.piel); }); });   /* nicho con la Virgen */
      [-0.15, 0.15].forEach(function (x) { K.en(x, 0.28, 0, 0, function () { this.cilindro(0.025, 0.02, 0.06, 6, P.vidrioVe); for (var f = 0; f < 4; f++) this.en(entre(-0.015, 0.015), 0.04 + entre(0, 0.02), entre(-0.015, 0.015), 0, function () { this.esfera(0.016, 5, 3, f % 2 ? P.florBl : P.florAm); }); }); });
      [-0.06, 0.06].forEach(function (x) { K.en(x, 0.31, 0.08, 0, function () { this.cilindro(0.01, 0.012, 0.07, 6, PI2.mantel); }); });
    }

    function puebloIglesia(K, anim) {
      var Y = 0.06;
      K.en(0, -0.16, 0, 0, function () { this.caja(10.4, 0.32, 17.4, P.maderaOsc); });
      K.en(0, -0.005, 0, 0, function () { this.caja(10.5, 0.03, 17.5, hex('#b8913e')); });
      K.en(0, Y / 2, 0, 0, function () { this.caja(10, Y, 17, P.tierra); });
      for (var i = 0; i < 36; i++) {
        K.en(entre(-4.8, 4.8), Y, entre(-8.2, 8.2), entre(0, 3), function () {
          this.escalar(entre(0.18, 0.4), 0.025, entre(0.18, 0.4)).esfera(1, 7, 4, azar() < 0.4 ? P.pasto : P.pastoSeco, true);
        });
      }
      /* calles: dos de lado, dos de en medio y la principal hacia el frente; el atrio y la plaza */
      [-2.7, 2.7].forEach(function (x) { K.en(x, Y + 0.004, -3.95, 0, function () { this.caja(0.7, 0.012, 9.1, P.camino); }); });
      K.en(0, Y + 0.005, 0.2, 0, function () { this.caja(10, 0.012, 0.8, P.camino); });
      K.en(0, Y + 0.005, 4.6, 0, function () { this.caja(10, 0.012, 0.8, P.camino); });
      K.en(0, Y + 0.004, 6.75, 0, function () { this.caja(1.0, 0.012, 3.5, P.camino); });
      K.en(0, Y + 0.006, -1.9, 0, function () { this.caja(4.5, 0.014, 3.3, P.plaza); });                 /* atrio */
      K.en(0, Y + 0.008, -1.9, 0, function () { this.caja(0.7, 0.012, 3.2, P.laja); });                  /* la calzada del atrio */
      K.en(0, Y + 0.006, 2.4, 0, function () { this.caja(4.4, 0.014, 3.2, P.plaza); });                  /* la plaza */
      K.en(0, Y + 0.008, 2.4, 0, function () { this.caja(4.3, 0.012, 0.45, P.laja); this.caja(0.45, 0.012, 3.1, P.laja); });

      K.guardar().mover(0, Y, 0);
      magueyal(K, -4.6, -8.3, 1, 3, 0.6);
      magueyal(K, 3.3, -8.3, 1, 3, 0.6);

      /* ================= LA PARROQUIA ================= */
      K.en(0, 0, -3.62, 0, function () { parroquia(this); });
      movil(anim, 'campana', -1.275, -3.94, 0, function () { this.en(0, -0.08, 0, 0, function () { this.esfera(0.085, 8, 6, P.bronce); }); }, { y: 2.06 });
      anim.fuego.push([-0.18, 0.47, -7.6, 0.22]); anim.fuego.push([0.18, 0.47, -7.6, 0.22]);           /* velas del altar */
      /* señoras rezando en las bancas */
      [[-0.42, -4.79, 1], [0.42, -5.21, 3], [-0.42, -5.63, 0], [0.42, -6.47, 4]].forEach(function (q) {   /* sentadas en su banca, mirando al altar */
        K.en(q[0] + entre(-0.12, 0.12), 0.0, q[1] - 0.025, Math.PI, function () { mujer(this, { pose: 'sentada', asiento: 0.14, brazos: 'frente', falda: P.faldas[q[2]], rebozo: P.rebozos[q[2]], cabezaRebozo: true }); });
      });
      /* LA QUE CUIDA LAS BANCAS: limpia con su trapo; la escoba recargada */
      sanadora(K, anim, 0.0, -5.95, Math.PI / 2, { brazos: 'frente', falda: P.faldas[2], rebozo: P.rebozos[4], delantal: true, cabezaRebozo: true, accion: { tipo: 'limpiar', lados: [1], bx: -1.05, herramienta: HERR.trapo },
        info: ['Las bancas de madera', 'Las mujeres desempeñaban un papel importante en el mantenimiento de los espacios de fe y devoción. Mediante labores de limpieza, cuidado y organización, se encargaban de conservar los recintos religiosos y hacer posible el desarrollo de las actividades eclesiásticas.', 'El cuidado del templo'] });
      K.en(0.22, 0, -6.2, 0, function () { this.en(0, 0.3, 0, 0, function () { this.girarZ(0.25).cilindro(0.008, 0.008, 0.5, 4, P.madera); }); this.en(0.06, 0.06, 0, 0, function () { this.girarZ(0.25).cilindro(0.05, 0.02, 0.12, 6, P.zacate); }); });

      /* ================= EL ATRIO: barda, portón, cruz atrial, cipreses y el catecismo ================= */
      tramo(K, -2.25, -3.5, -2.25, -0.3); tramo(K, 2.25, -3.5, 2.25, -0.3);
      tramo(K, -2.25, -0.3, -0.5, -0.3); tramo(K, 0.5, -0.3, 2.25, -0.3);
      K.en(0, 0, -0.3, 0, function () {                                                                /* el portón del atrio */
        [-1, 1].forEach(function (l) { this.en(l * 0.48, 0.38, 0, 0, function () { this.caja(0.14, 0.76, 0.16, PI2.crema); this.mover(0, 0.42, 0).esfera(0.06, 6, 4, PI2.cantera); }); }, this);
        this.en(0, 0.8, 0, 0, function () { this.caja(1.1, 0.08, 0.16, PI2.cantera); });
        this.en(0, 0.92, 0, 0, function () { this.caja(0.02, 0.16, 0.02, PC.fierro); this.mover(0, 0.03, 0).caja(0.08, 0.02, 0.02, PC.fierro); });
      });
      K.en(0, 0, -1.2, 0, function () {                                                                /* la cruz atrial */
        this.en(0, 0.05, 0, 0, function () { this.caja(0.42, 0.1, 0.42, PI2.canteraOsc); });
        this.en(0, 0.15, 0, 0, function () { this.caja(0.3, 0.1, 0.3, PI2.cantera); });
        this.en(0, 0.5, 0, 0, function () { this.caja(0.07, 0.6, 0.07, PI2.cantera); });
        this.en(0, 0.66, 0, 0, function () { this.caja(0.32, 0.07, 0.07, PI2.cantera); });
      });
      [-3.15, -2.45, -0.75].forEach(function (z) { [-0.6, 0.6].forEach(function (x) { K.en(x, 0, z, 0, function () { cipres(this, 1.05); }); }); });
      [[-1.85, -3.1], [1.85, -3.1]].forEach(function (q) { K.en(q[0], 0, q[1], 0, function () { cipres(this, 0.9); }); });
      /* CATECISMO EN EL ATRIO: la catequista y los niños en sus bancas de madera */
      sanadora(K, anim, -1.95, -1.85, Math.PI / 2, { brazos: 'frente', falda: P.faldas[0], rebozo: P.rebozos[1], delantal: false, accion: { tipo: 'explicar', lados: [1], herramienta: HERR.libro },   /* enseña con el catecismo en la mano */
        info: ['La catequista de la parroquia', 'En los espacios parroquiales, las catequistas enseñaban la fe católica a las niñeces que se preparaban para recibir los sacramentos. Durante estas actividades, compartían conocimientos sobre las oraciones y los mandamientos, contribuyendo a la formación religiosa de las generaciones más jóvenes.', 'Catecismo en el atrio'] });
      var NIN = [P.azul, P.rojo, P.florMo, P.verdeBanda, P.rosa, P.blusa, P.azul, P.rojo];
      [[-1.42, -2.2], [-1.42, -1.5], [-0.98, -2.2], [-0.98, -1.5]].forEach(function (q, k) {
        K.en(q[0], 0, q[1], Math.PI / 2, function () {
          bancaIglesia(this, 0.5);
          [-0.12, 0.12].forEach(function (u, j) { this.en(u, 0, -0.012, Math.PI, function () { infante(this, NIN[(k * 2 + j) % NIN.length], 'frente', 0.12, 0.04); }); }, this);   /* sentados */
        });
      });
      letrero(K, anim, -1.45, -0.12, 0, 'CATEQUISTAS', '');
      letrero(K, anim, 1.45, -0.12, 0, 'PARROQUIA', 'de la Santa Cruz');
      letrero(K, anim, 1.6, -2.05, -Math.PI / 2, 'CUIDADO', 'de la parroquia');
      /* señoras que llegan a misa */
      movil(anim, 'camina', 0.2, -1.0, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[0], cabezaRebozo: true }); this.en(0.02, 0, -0.24, 0, function () { mujer(this, { falda: P.faldas[1], rebozo: P.rebozos[2], cabezaRebozo: true, canas: true }); }); }, { ruta: [[0.0, 1.0], [0.0, -0.4], [0.33, -0.8], [0.33, -1.6], [0.15, -2.05], [0.15, -3.3]], vel: 0.15 });
      [[-1.95, -0.69], [1.4, -0.9]].forEach(function (q) { movil(anim, 'picotea', q[0], q[1], 0, function () { gallina(this); }, { rx: 0.15, rz: 0.2 }); });
      /* las palomas que dan vueltas a la torre */
      [[-1.3, -3.9, 0.8, 2.9, 0.3], [-1.3, -3.9, 1.2, 3.1, -0.24]].forEach(function (q) {
        movil(anim, 'vuela', q[0], q[1], 0, function () {
          this.caja(0.035, 0.025, 0.09, P.florBl);
          [-1, 1].forEach(function (l) { this.en(l * 0.065, 0.015, 0, 0, function () { this.girarZ(l * 0.4).caja(0.12, 0.006, 0.045, P.florBl); }); }, this);
        }, { radio: q[2], y: q[3], vel: q[4] });
      });

      /* ================= LA CASA CURAL Y LAS MANZANAS DE ATRÁS ================= */
      K.en(4.0, 0, -5.6, -Math.PI / 2, function () { casaPueblo(this, { w: 3.0, d: 1.0, h: 1.0, muro: PI2.crema, banda: PI2.almagre, techo: 'terrado', puerta: 0.0 }); });
      K.en(3.3, 0, -5.6, 0, function () {                                                                  /* portal de arcos de la casa cural */
        for (var ar = 0; ar < 4; ar++) this.en(0, 0.38, -1.2 + ar * 0.8, 0, function () { this.caja(0.1, 0.76, 0.1, PI2.cantera); });
        this.en(0, 0.86, 0, 0, function () { this.caja(0.12, 0.2, 2.5, PI2.crema); });
        for (var ac = 0; ac < 3; ac++) this.en(0, 0.76, -0.8 + ac * 0.8, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.35, 0.35, 0.1, 12, PI2.cantera, true); });
        this.en(0.25, 0.97, 0, 0, function () { this.caja(0.6, 0.04, 2.6, PI2.cremaOsc); });
      });
      [[-4.0, -7.3], [-4.0, -5.6], [-4.0, -3.9], [-4.0, -2.2]].forEach(function (q, k) {
        K.en(q[0], 0, q[1], Math.PI / 2, function () { casaPueblo(this, { w: 1.4, d: 0.95, h: 0.85 + (k % 2) * 0.1, muro: [P.cal, P.adobe, P.ocre, P.cal][k], banda: [PI2.almagre, P.adobeOsc, PI2.almagre, P.azul][k], techo: k === 1 ? 'teja' : 'terrado', puerta: 0.2 }); });
      });
      K.en(4.0, 0, -2.5, -Math.PI / 2, function () { casaPueblo(this, { w: 1.6, d: 0.95, h: 0.9, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: -0.3 }); });
      K.en(4.0, 0, -1.0, -Math.PI / 2, function () { casaPueblo(this, { w: 1.1, d: 0.9, h: 0.85, muro: P.cal, banda: P.verdeBanda, techo: 'terrado', puerta: 0.1 }); });
      anim.humo.push([-4.3, 0.95, -7.3]); anim.humo.push([4.3, 1.0, -2.5]);

      /* ================= LA PLAZA CON SU KIOSCO ================= */
      K.en(0, 0, 2.4, 0, function () { kiosco(this); });
      [[-1.6, 1.25], [1.6, 1.25], [-1.6, 3.55], [1.6, 3.55]].forEach(function (q) {
        K.en(q[0], 0, q[1], 0, function () { this.en(0, 0.03, 0, 0, function () { this.cilindro(0.32, 0.34, 0.06, 10, P.piedra); }); pirul(this, 0.9); });
      });
      [[-1.0, 1.0, 0], [1.0, 1.0, 0], [-1.0, 3.8, Math.PI], [1.0, 3.8, Math.PI]].forEach(function (q) { K.en(q[0], 0, q[1], q[2], function () { banco(this, PI2.kiosco); this.en(0.2, 0, 0, 0, function () { banco(this, PI2.kiosco); }); }); });
      K.en(-1.0, 0, 3.81, Math.PI, function () { hombre(this, { pose: 'sentado', sarape: true }); });   /* sobre el banco */
      K.en(0.62, 0, 1.05, 0, function () { mujer(this, { falda: P.faldas[4], rebozo: P.rebozos[3], cabezaRebozo: true, canas: true }); });
      movil(anim, 'mece', 1.55, 2.4, 0, function () {                                                 /* el globero */
        hombre(this, { brazos: 'frente' });
        this.en(0.12, 0.3, 0.12, 0, function () { this.cilindro(0.006, 0.006, 0.5, 4, P.madera); });
        PI2.globos.forEach(function (c, k) { this.en(0.12 + Math.cos(k * 1.3) * 0.08, 0.62 + (k % 2) * 0.06, 0.12 + Math.sin(k * 1.3) * 0.08, 0, function () { this.escalar(1, 1.2, 1).esfera(0.05, 6, 4, c); }); }, this);
      });
      movil(anim, 'salta', -0.5, 3.4, 0.4, function () { infante(this, P.rojo, 'arriba'); });
      movil(anim, 'salta', 0.5, 3.45, -0.4, function () { infante(this, P.azul, 'arriba'); });
      anim.pelota.push({ a: [-0.4, 0.05, 3.45], b: [0.4, 0.05, 3.5], alto: 0.35 });
      [[-3.9, 1.6, 0.3, P.cal, PI2.almagre], [3.9, 1.6, -0.3, P.ocre, PI2.almagre], [3.9, 3.3, 0.3, P.cal, P.azul]].forEach(function (q, k) {
        K.en(q[0], 0, q[1], q[0] < 0 ? Math.PI / 2 : -Math.PI / 2, function () { casaPueblo(this, { w: 1.4, d: 0.95, h: 0.9, muro: q[3], banda: q[4], techo: k === 2 ? 'teja' : 'terrado', puerta: q[2] }); });
      });

      /* ================= LAS SEÑORAS DEL ROSARIO (a la izquierda de la plaza) ================= */
      K.en(-3.95, 0, 3.3, Math.PI / 2, function () { casaPueblo(this, { w: 1.5, d: 0.95, h: 0.9, muro: P.cal, banda: P.azul, techo: 'terrado', puerta: 0.0 }); });
      K.en(-3.2, 0, 3.3, Math.PI / 2, function () { altarCasa(this); });
      anim.fuego.push([-3.12, 0.38, 3.24, 0.18]); anim.fuego.push([-3.12, 0.38, 3.36, 0.18]);
      sanadora(K, anim, -2.85, 2.95, -Math.PI / 2 - 0.3, { brazos: 'frente', falda: P.faldas[1], rebozo: P.rebozos[0], cabezaRebozo: true, accion: { tipo: 'rezar', herramienta: HERR.rosario },   /* reza el rosario, cuenta por cuenta */
        info: ['Las señoras del rosario', 'Algunas mujeres recorrían las comunidades para realizar rosarios en los hogares. Eran conocidas y buscadas por las familias, que recurrían a ellas para acompañar momentos de enfermedad, pedir por el bienestar de sus seres queridos, agradecer algún favor o realizar rezos por el fallecimiento de una persona.', 'Rezo de casa en casa'] });
      [[-2.6, 3.35, 2], [-2.55, 3.7, 3], [-2.85, 3.75, 4]].forEach(function (q) { K.en(q[0], 0, q[1], -Math.PI / 2, function () { mujer(this, { pose: 'rodillas', brazos: 'frente', falda: P.faldas[q[2]], rebozo: P.rebozos[q[2]], cabezaRebozo: true , accion: { tipo: 'rezar', fase: q[2] } }); }); });
      letrero(K, anim, -2.45, 1.45, Math.PI / 2, 'REZOS', 'en el hogar');
      /* la Virgen peregrina va de casa en casa: tres señoras la llevan en su nicho */
      movil(anim, 'camina', 2.0, 4.6, 0, function () {
        mujer(this, { falda: P.faldas[2], rebozo: P.rebozos[1], cabezaRebozo: true, brazos: 'frente' });
        this.en(0, 0.38, 0.17, 0, function () { this.caja(0.14, 0.22, 0.09, P.madera); this.en(0, 0, 0.03, 0, function () { this.escalar(1, 1.9, 0.8).esfera(0.04, 7, 5, PI2.virgen); }); });
        this.en(-0.2, 0, -0.25, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[4], cabezaRebozo: true, canas: true }); });
        this.en(0.2, 0, -0.3, 0, function () { mujer(this, { falda: P.faldas[0], rebozo: P.rebozos[3], cabezaRebozo: true }); });
      }, { ruta: [[4.4, 4.6], [-4.3, 4.6]], vel: 0.12 });

      /* ================= LA CATEQUISTA DE CASA EN CASA (adelante a la izquierda) ================= */
      K.en(-1.65, 0, 6.0, Math.PI / 2, function () { casaPueblo(this, { w: 1.5, d: 1.0, h: 0.9, muro: P.ocre, banda: PI2.almagre, techo: 'terrado', puerta: 0.0 }); });
      K.en(-1.65, 0, 7.7, Math.PI / 2, function () { casaPueblo(this, { w: 1.3, d: 1.0, h: 0.85, muro: P.cal, banda: P.verdeBanda, techo: 'teja', puerta: 0.1 }); });
      K.en(-3.6, 0, 6.6, 0, function () { casaPueblo(this, { w: 1.5, d: 1.0, h: 0.85, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: 0.2 }); });
      sanadora(K, anim, -0.78, 6.0, -Math.PI / 2, { brazos: 'frente', falda: PE.marino, rebozo: P.rebozos[2], blusa: PE.blanco, accion: { tipo: 'explicar', lados: [1], herramienta: HERR.libro },   /* platica con la familia, catecismo en mano */
        info: ['La catequesis en los hogares', 'Además de las iglesias, algunas mujeres habilitaban espacios en sus casas para enseñar la fe católica. Allí recibían a quienes se preparaban para sus sacramentos y les compartían oraciones y mandamientos, extendiendo la enseñanza religiosa a los espacios familiares y comunitarios.', 'De casa en casa y en casa de una vecina'] });
      K.en(-1.03, 0, 6.0, Math.PI / 2, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[1] }); });
      K.en(-1.0, 0, 6.32, Math.PI / 2 - 0.3, function () { infante(this, P.rojo); });
      K.en(-1.02, 0, 5.72, Math.PI / 2 + 0.3, function () { infante(this, P.florMo); });
      letrero(K, anim, -0.62, 7.25, Math.PI / 2, 'CATEQUESIS', 'en el hogar');
      movil(anim, 'camina', 2.0, 4.85, 0, function () { mujer(this, { falda: PE.marino, rebozo: P.rebozos[0], blusa: PE.blanco }); this.en(0.1, 0.3, 0.12, 0, function () { libro(this, PE.libro[2]); }); }, { ruta: [[-4.3, 4.85], [4.3, 4.85]], vel: 0.16 });
      K.en(-3.4, 0, 8.0, 0, function () { nopal(this, 0.95); });

      /* ================= LA QUE PRESTABA SU CASA (adelante a la derecha) ================= */
      K.en(3.05, 0, 7.55, Math.PI, function () { casaPueblo(this, { w: 2.2, d: 1.0, h: 0.95, muro: P.cal, banda: PI2.almagre, techo: 'terrado', puerta: 0.4 }); });
      K.en(4.4, 0, 5.75, -Math.PI / 2, function () { casaPueblo(this, { w: 1.2, d: 0.8, h: 0.85, muro: P.adobe, banda: P.adobeOsc, techo: 'terrado', puerta: 0.0 }); });
      tramo(K, 0.75, 5.2, 3.85, 5.2); tramo(K, 0.75, 5.2, 0.75, 5.6); tramo(K, 0.75, 6.6, 0.75, 7.0);
      K.en(2.6, 0, 6.1, 0, function () { this.caja(1.3, 0.012, 0.9, P.petate); for (var tp = 0; tp < 7; tp++) this.en(-0.54 + tp * 0.18, 0.008, 0, 0, function () { this.caja(0.012, 0.004, 0.88, P.zacate); }); });
      movil(anim, 'atenta', 1.85, 6.1, Math.PI / 2, function () { mujer(this, { brazos: 'arriba', falda: P.faldas[4], rebozo: P.rebozos[3], delantal: true, canas: true, accion: { tipo: 'explicar', lados: [1] } }); });   /* la vecina que presta su casa (parte de la misma ficha) */
      [[2.35, 5.85], [2.35, 6.35], [2.9, 5.85], [2.9, 6.35]].forEach(function (q, k) {
        if (k < 2) K.en(q[0] + 0.12, 0.012, q[1], Math.PI / 2, function () { bancaIglesia(this, 0.4); this.en(0, 0, -0.012, Math.PI, function () { infante(this, NIN[k + 2], 'frente', 0.12, 0.04); }); });   /* en la banca */
        else K.en(q[0] + 0.1, 0, q[1], -Math.PI / 2, function () { infante(this, NIN[k + 2], 'frente', 0.012); });                 /* en el petate */
      });
      K.en(3.18, 0, 6.1, -Math.PI / 2, function () { infante(this, P.verdeBanda, 'frente', 0.012); });
      K.en(3.6, 0, 6.5, 0, function () { maceta(this, P.hierba, P.florAm); this.en(0.2, 0, 0.1, 0, function () { maceta(this, P.ruda, P.florMo); }); });
      letrero(K, anim, 0.62, 6.1, -Math.PI / 2, 'CATEQUESIS', 'en el hogar');
      K.en(1.4, 0, 8.0, 0, function () { maguey(this, 0.8); });

      /* ================= LA VIDA EN LAS CALLES ================= */
      movil(anim, 'camina', 0.15, 7.6, 0, function () { burro(this); this.en(-0.3, 0, 0.22, 0, function () { hombre(this, { brazos: 'frente' }); }); }, { ruta: [[0.15, 8.2], [0.15, 5.2]], vel: 0.15 });
      movil(anim, 'deambula', -2.7, -5.0, 0, function () { perro(this); }, { rx: 0.15, rz: 1.2, vel: 0.3 });
      /* DE NOCHE: las señoras salen con su farol y sus velas a rezar el rosario a la siguiente casa */
      movil(anim, 'camina', -2.6, 4.4, 0, function () {
        mujer(this, { escala: 1.15, canas: true, falda: P.faldas[1], rebozo: P.rebozos[0], brazos: 'frente', cabezaRebozo: true });
        this.en(0.12, 0.3, 0.14, 0, function () {
          this.caja(0.07, 0.008, 0.07, P.negro); this.mover(0, 0.1, 0).caja(0.07, 0.008, 0.07, P.negro);
          [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { this.en(q[0] * 0.032, -0.05, q[1] * 0.032, 0, function () { this.caja(0.008, 0.1, 0.008, P.negro); }); }, this);
        });
        this.en(-0.22, 0, -0.25, 0, function () { mujer(this, { falda: P.faldas[3], rebozo: P.rebozos[2], cabezaRebozo: true, brazos: 'frente' }); this.en(0, 0.36, 0.17, 0, function () { this.cilindro(0.01, 0.012, 0.07, 6, PI2.mantel); }); });
      }, { ruta: [[-2.6, 4.4], [-0.3, 4.4], [-0.3, 5.6], [-0.25, 6.0]], vel: 0.18, noche: true, farol: [0.12, 0.35, 0.14] });

      var ORDEN = ['La catequista de la parroquia', 'La catequesis en los hogares', 'Las señoras del rosario', 'Las bancas de madera'];
      anim.puntos.sort(function (a, b) { return ORDEN.indexOf(a.titulo) - ORDEN.indexOf(b.titulo); });
      K.soltar();
      return { alto: 3.05, ancho: 10.5, largo: 17.5, suelo: Y, telon: 'teotihuacan' };
    }

    /* ================== EL VALLE HOY: LAS MUJERES DEL VALLE EN LA ACTUALIDAD ==================
       La plaza de un pueblo del valle hoy: al centro el jardín con su kiosco, jardineras y farolas; alrededor la
       calle y, del otro lado, los edificios mirando a la plaza. Las DIEZ áreas de la sección "Actualidad",
       cada una con su mujer destacada (más grande, sobre su laja y con su anillo de luz):
         · MUJERES EN LA SALUD: el centro de salud y la ambulancia (la médica, la enfermera y la mamá),
         · LÍDERES PASTORALES: el atrio de la parroquia, con la catequista y los niños,
         · DOCENTES: la escuela y una clase al aire libre con pantalla y tableta,
         · EMPRENDEDORAS Y COMERCIANTES: los locales y la mesa lista para vender en línea con el celular,
         · PROFESIONISTAS: el despacho (ingeniera y abogada) y el paradero de la combi,
         · CIENTÍFICAS E INVESTIGADORAS: el centro de investigación con paneles solares, el aerogenerador y la feria de ciencias,
         · ARTISTAS: la casa de cultura, con la pintora, la bordadora y las artesanías (y música en el kiosco),
         · PRESIDENTAS, SENADORAS Y LEGISLADORAS: el palacio municipal; la presidenta con su banda en el templete,
         · PROMOTORAS CULTURALES: el círculo de lectura en la plaza y la biblioteca que viaja,
         · ACTIVISTAS: la colectiva en la plaza, con su manta y sus pancartas.
       De noche: se encienden las ventanas y las farolas, y la enfermera llega a su turno nocturno. */
    var PH = {
      asfalto: hex('#4a4a4c'), raya: hex('#e9c23c'), banqueta: hex('#c9c3b6'), guarnicion: hex('#e6e1d6'), concreto: hex('#b9b3a6'),
      block: hex('#9c9488'), varilla: hex('#6b5f55'), tinaco: hex('#1f1f21'), cristal: hex('#4f6c86'), herreria: hex('#2a2a2c'),
      casas: [hex('#7fbf9f'), hex('#e48aa3'), hex('#f2c14e'), hex('#f08a4b'), hex('#8fb3dd'), hex('#c7a0d8'), hex('#efe6d2')],
      blanco: hex('#f4f2ee'), verdeSalud: hex('#2e7d5b'), rojo: hex('#c8262e'), azulAmb: hex('#2f6db5'),
      lonas: [hex('#d6336c'), hex('#2f6db5'), hex('#3e9b5a'), hex('#f08a1c'), hex('#7a3fb0'), hex('#e9c23c')],
      autos: [hex('#b8262e'), hex('#2e5a8a'), hex('#d9d6cf'), hex('#3a3a3c'), hex('#7a8a3a')], combi: hex('#3e8e5a'),
      piel: [hex('#8b5b3b'), hex('#a46f4a'), hex('#6e4429')], pelo: hex('#1c1511'), mezclilla: hex('#3b5674'), negro: hex('#1d1d1f'),
      filipina: hex('#4f9fbf'), toga: hex('#1a1a2a'), ficus: hex('#4e7a34'), ficusOsc: hex('#3b5f28'),
      morado: hex('#6a2c91'), magenta: hex('#c2185b'), panel: hex('#1d3360'), amarillo: hex('#f2b705'), naranjaObra: hex('#f26b1d'),
      terracota: hex('#c8673f'), cantera: hex('#e3d3ad'), almagre: hex('#9a3b2a'), pasto: hex('#6f9a45')
    };
    /* mujer de hoy: pantalón o falda, blusa, cabello; op.ropa: 'casual' | 'bata' (doctora) | 'filipina' (enfermera) |
       'toga' (graduada) | 'traje' (empresaria); op.mano: 'carpeta' | 'tableta' | 'celular' | 'micro' | 'bolsa' */
    function mujerHoy(K, op) {
      op = op || {};
      if (op.accion && !op.__rig) { armarRig(K, op, mujerHoy); return; }
      var piel = op.piel || PH.piel[0], blusa = op.blusa || PH.casas[4], abajo = op.pantalon || PH.mezclilla;
      if (op.ropa === 'filipina') { blusa = PH.filipina; abajo = PH.filipina; }
      if (op.ropa === 'traje') { blusa = op.blusa || hex('#2b2f3a'); abajo = op.pantalon || hex('#2b2f3a'); }
      K.guardar(); if (op.escala) K.escalar(op.escala, op.escala, op.escala);
      if (op.ropa === 'toga') {
        K.en(0, 0.26, 0, 0, function () { this.cilindro(0.08, 0.13, 0.5, 9, PH.toga); });
      } else if (op.falda) {
        K.en(0, 0.22, 0, 0, function () { this.cilindro(0.08, 0.11, 0.2, 9, op.falda); });
        [-1, 1].forEach(function (l) { K.en(l * 0.035, 0.07, 0, 0, function () { this.cilindro(0.022, 0.026, 0.12, 6, piel); }); });
      } else {
        [-1, 1].forEach(function (l) { K.en(l * 0.037, 0.17, 0, 0, function () { this.cilindro(0.03, 0.033, 0.28, 6, abajo); }); });
        K.en(0, 0.32, 0, 0, function () { this.cilindro(0.075, 0.072, 0.05, 9, abajo); });
      }
      [-1, 1].forEach(function (l) { K.en(l * 0.037, 0.015, 0.02, 0, function () { this.caja(0.04, 0.03, 0.08, op.zapato || PH.negro); }); });
      K.en(0, 0.43, 0, 0, function () { this.cilindro(0.066, 0.078, 0.2, 9, op.ropa === 'toga' ? PH.toga : blusa); });
      if (op.ropa === 'bata') {                                                                     /* bata blanca, abierta */
        K.en(0, 0.38, 0, 0, function () { this.cilindro(0.084, 0.11, 0.34, 9, PH.blanco, true); });
        K.en(0, 0.38, 0.105, 0, function () { this.caja(0.03, 0.32, 0.01, blusa); });
        K.en(0, 0.5, 0.075, 0, function () { this.girarX(0.3).cilindro(0.045, 0.045, 0.008, 10, PH.negro, true); });   /* estetoscopio */
      }
      if (op.ropa === 'traje') K.en(0, 0.47, 0.072, 0, function () { this.caja(0.04, 0.1, 0.01, op.camisa || PH.blanco); });
      var brazos = op.brazos || 'abajo', manga = op.ropa === 'bata' ? PH.blanco : op.ropa === 'toga' ? PH.toga : blusa;
      [-1, 1].forEach(function (lado) {
        if (op.accion && (!op.accion.lados || op.accion.lados.indexOf(lado) >= 0)) {
          var sc = Math.sqrt(K.m[0] * K.m[0] + K.m[1] * K.m[1] + K.m[2] * K.m[2]);
          (K.__brazos || (K.__brazos = [])).push({ p: aplicar(K.m, lado * 0.088, 0.51, 0), giro: Math.atan2(K.m[8], K.m[10]), esc: sc, lado: lado, manga: manga, accion: op.accion });
          return;
        }
        K.guardar().mover(lado * 0.088, 0.51, 0);
        if (brazos === 'frente' || (op.mano && lado > 0)) K.girarX(-1.0).girarZ(lado * 0.15);
        else if (brazos === 'arriba' && lado < 0) K.girarZ(-2.6);
        else if (op.mano === 'celular' && lado < 0) K.girarX(-0.4).girarZ(-2.4);
        else K.girarZ(lado * 0.16);
        K.mover(0, -0.075, 0).cilindro(0.022, 0.025, 0.15, 6, manga);
        K.mover(0, -0.085, 0).esfera(0.02, 6, 4, piel);
        K.soltar();
      });
      if (op.mano === 'carpeta') K.en(0.09, 0.36, 0.13, 0, function () { this.girarX(-0.6).caja(0.08, 0.1, 0.008, hex('#b8873a')); });
      if (op.mano === 'tableta') K.en(0.03, 0.4, 0.15, 0, function () { this.girarX(-0.9).caja(0.12, 0.085, 0.008, PH.negro); });
      if (op.mano === 'micro') K.en(0.09, 0.46, 0.16, 0, function () { this.cilindro(0.008, 0.012, 0.06, 5, PH.negro); this.mover(0, 0.04, 0).esfera(0.015, 6, 4, PH.negro); });
      if (op.mano === 'bolsa') K.en(0.11, 0.31, 0.0, 0, function () { this.caja(0.03, 0.07, 0.09, op.bolsa || hex('#7a2f2a')); this.en(0, 0.045, 0, 0, function () { this.caja(0.006, 0.03, 0.05, hex('#3a2a20')); }); });   /* la bolsa, colgada de la mano */
      if (op.mano === 'megafono') K.en(0.09, 0.47, 0.17, 0, function () { this.girarX(Math.PI / 2).cilindro(0.04, 0.013, 0.1, 9, PH.blanco); this.en(0, -0.06, 0, 0, function () { this.cilindro(0.012, 0.012, 0.03, 5, PH.negro); }); });
      if (op.mano === 'matraz') K.en(0.09, 0.38, 0.15, 0, function () { this.cilindro(0.01, 0.032, 0.05, 9, hex('#7fd3c8')); this.mover(0, 0.04, 0).cilindro(0.009, 0.009, 0.035, 6, PH.blanco); });
      if (op.mano === 'libro') K.en(0.07, 0.42, 0.15, 0, function () { this.girarX(-1.0).caja(0.11, 0.14, 0.016, op.libro || hex('#c0392b')); this.en(0, 0, 0.009, 0, function () { this.caja(0.1, 0.13, 0.004, PH.blanco); }); });
      if (op.mano === 'planos') K.en(0.09, 0.38, 0.15, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.016, 0.016, 0.2, 7, hex('#3b6fb6')); });
      if (op.mano === 'guitarra') K.en(0.0, 0.36, 0.1, 0, function () { this.girarZ(0.9).escalar(1, 1.25, 0.45).esfera(0.06, 9, 6, hex('#a8642a')); this.en(0.1, 0.07, 0, 0, function () { this.girarZ(0.9 - Math.PI / 2).caja(0.018, 0.2, 0.012, P.maderaOsc); }); });
      if (op.mano === 'pancarta') K.en(0.09, 0.42, 0.14, 0, function () { this.en(0, 0.16, 0, 0, function () { this.cilindro(0.006, 0.006, 0.5, 4, P.madera); }); this.en(0, 0.43, 0.006, 0, function () { this.caja(0.2, 0.14, 0.01, op.cartel || PH.morado); this.en(0, 0, 0.006, 0, function () { this.caja(0.14, 0.02, 0.003, PH.blanco); this.mover(0, -0.035, 0).caja(0.1, 0.015, 0.003, PH.blanco); }); }); });
      if (op.chaleco) [-1, 1].forEach(function (l) { K.en(l * 0.045, 0.43, 0.06, 0, function () { this.caja(0.04, 0.19, 0.03, op.chaleco); this.en(0, -0.03, 0.016, 0, function () { this.caja(0.04, 0.012, 0.003, PH.blanco); }); }); });   /* chaleco de obra con su reflejante */
      if (op.banda) K.en(0, 0.43, 0.074, 0, function () {                                        /* la banda tricolor: rojo, blanco y verde, con el escudo dorado al centro */
        this.girarZ(0.62);
        [hex('#ce1126'), PH.blanco, hex('#006847')].forEach(function (col, i) { this.en((i - 1) * 0.016, 0, 0, 0, function () { this.caja(0.016, 0.27, 0.012, col); }); }, this);
        this.en(0, -0.02, 0.008, 0, function () { this.girarX(Math.PI / 2).cilindro(0.024, 0.024, 0.008, 12, PC.dorado); this.en(0, 0.005, 0, 0, function () { this.cilindro(0.013, 0.013, 0.004, 10, hex('#b8862b')); }); });
      });
      var hc = 0.585;
      K.en(0, hc, 0, 0, function () { this.esfera(0.056, 9, 7, piel); });
      var pelo = op.canas ? P.canas : PH.pelo;
      K.en(0, hc + 0.006, -0.006, 0, function () { this.girarX(-0.55).escalar(1.06, 1.04, 1.06).esfera(0.058, 9, 7, pelo, true); });
      if (op.pelo === 'cola') K.en(0, hc + 0.0, -0.075, 0, function () { this.girarX(0.5).cilindro(0.012, 0.022, 0.1, 6, pelo); });
      else if (op.pelo === 'chongo') K.en(0, hc + 0.03, -0.05, 0, function () { this.esfera(0.028, 7, 5, pelo); });
      else if (op.pelo !== 'corto') K.en(0, hc - 0.05, -0.035, 0, function () { this.caja(0.1, 0.11, 0.03, pelo); });
      if (op.ropa === 'filipina') K.en(0, hc + 0.035, 0, 0, function () { this.escalar(1.1, 0.5, 1.1).esfera(0.058, 9, 5, PH.filipina, true); });   /* gorro */
      if (op.ropa === 'toga') { K.en(0, hc + 0.06, 0, 0.4, function () { this.caja(0.15, 0.012, 0.15, PH.toga); }); K.en(0.06, hc + 0.03, 0.05, 0, function () { this.cilindro(0.004, 0.004, 0.05, 3, P.florAm); }); }
      if (op.casco) K.en(0, hc + 0.02, 0, 0, function () { this.escalar(1.12, 0.72, 1.18).esfera(0.06, 10, 5, op.casco, true); this.en(0, -0.004, 0.06, 0, function () { this.caja(0.1, 0.008, 0.035, op.casco); }); });   /* casco de obra */
      K.soltar();
    }
    function hombreHoy(K, op) {
      op = op || {};
      K.guardar(); if (op.escala) K.escalar(op.escala, op.escala, op.escala);
      [-1, 1].forEach(function (l) { K.en(l * 0.04, 0.17, 0, 0, function () { this.cilindro(0.032, 0.034, 0.3, 6, op.pantalon || PH.mezclilla); }); K.en(l * 0.04, 0.015, 0.02, 0, function () { this.caja(0.045, 0.03, 0.085, PH.negro); }); });
      K.en(0, 0.44, 0, 0, function () { this.cilindro(0.074, 0.08, 0.24, 9, op.camisa || PH.casas[6]); });
      [-1, 1].forEach(function (l) { K.guardar().mover(l * 0.092, 0.53, 0).girarZ(l * 0.15).mover(0, -0.08, 0).cilindro(0.024, 0.027, 0.16, 6, op.camisa || PH.casas[6]).mover(0, -0.09, 0).esfera(0.021, 6, 4, PH.piel[1]).soltar(); });
      K.en(0, 0.61, 0, 0, function () { this.esfera(0.056, 9, 7, PH.piel[1]); });
      K.en(0, 0.618, -0.005, 0, function () { this.girarX(-0.4).esfera(0.058, 9, 7, PH.pelo, true); });
      if (op.gorra) K.en(0, 0.65, 0.01, 0, function () { this.escalar(1, 0.5, 1).esfera(0.06, 8, 5, op.gorra, true); this.mover(0, 0, 0.06).caja(0.08, 0.008, 0.05, op.gorra); });
      K.soltar();
    }
    /* MEDIDAS DE HOY, a la escala de las personas (una mujer mide 0.65 ≈ 1.55 m, así que 1 = 2.4 m):
       piso de casa 1.0 (2.4 m), puerta 0.85 (2 m), auto 1.5 × 0.68 (3.6 × 1.6 m), combi 1.9, ambulancia 2.0,
       poste de luz 2.2, avenida de dos carriles 2.0 de ancho con banquetas de 0.45. */
    function casaHoy(K, op) {
      var w = op.w || 1.3, d = op.d || 1.0, pisos = op.pisos || 2, hp = 1.0, h = pisos * hp, color = op.color || PH.casas[0];
      K.en(0, h / 2, 0, 0, function () { this.caja(w, h, d, color); });
      K.en(0, h + 0.03, 0, 0, function () { this.caja(w + 0.06, 0.06, d + 0.06, PH.concreto); });
      if (op.block) K.en(0, h + hp * 0.45, -d / 4, 0, function () { this.caja(w * 0.55, hp * 0.9, d / 2, PH.block); });   /* el cuarto de arriba, en obra negra */
      for (var p = 0; p < pisos; p++) {
        var y = p * hp;
        if (p === 0 && op.garage) {
          K.en(-w / 4, y + 0.43, d / 2 + 0.006, 0, function () { this.caja(w * 0.46, 0.86, 0.012, PH.herreria); for (var r = 0; r < 10; r++) this.en(0, -0.38 + r * 0.085, 0.008, 0, function () { this.caja(w * 0.46, 0.01, 0.004, PH.block); }); });   /* zaguán */
          K.en(w / 4 + 0.05, y + 0.425, d / 2 + 0.006, 0, function () { this.caja(0.36, 0.85, 0.012, PH.herreria); });
        } else if (p === 0) K.en(w / 4, y + 0.425, d / 2 + 0.006, 0, function () { this.caja(0.36, 0.85, 0.012, op.puerta || hex('#6b3f22')); this.en(0.12, 0, 0.01, 0, function () { this.esfera(0.015, 5, 3, PH.herreria); }); });
        var xs = p === 0 ? [-w / 4] : [-w / 4, w / 4];
        if (p === 0 && op.garage) xs = [];
        xs.forEach(function (x) {
          K.en(x, y + 0.6, d / 2 + 0.006, 0, function () { this.caja(0.46, 0.4, 0.012, PH.cristal); [-0.115, 0, 0.115].forEach(function (u) { this.en(u, 0, 0.008, 0, function () { this.caja(0.01, 0.4, 0.004, PH.herreria); }); }, this); this.en(0, 0, 0.008, 0, function () { this.caja(0.46, 0.01, 0.004, PH.herreria); }); });
          if (K.luces) K.luces.push({ p: aplicar(K.m, x, y + 0.6, d / 2 + 0.016), n: aplicar(K.m, x, y + 0.6, d / 2 + 1.016), w: 0.44, h: 0.38 });
        });
      }
      if (op.tinaco !== false) K.en(w / 2 - 0.28, h + 0.06, -d / 2 + 0.28, 0, function () { this.mover(0, 0.06, 0).caja(0.36, 0.12, 0.36, PH.concreto); this.mover(0, 0.26, 0).cilindro(0.15, 0.16, 0.42, 12, PH.tinaco); this.mover(0, 0.23, 0).cilindro(0.06, 0.15, 0.04, 12, PH.tinaco); });
      if (op.varillas !== false) [[-1, -1], [1, -1], [-1, 1]].forEach(function (q) { K.en(q[0] * (w / 2 - 0.04), h + 0.2, q[1] * (d / 2 - 0.04), 0, function () { this.cilindro(0.007, 0.007, 0.28, 3, PH.varilla); }); });
      if (op.antena) K.en(-w / 2 + 0.25, h + 0.06, 0, 0.6, function () { this.en(0, 0.06, 0, 0, function () { this.cilindro(0.012, 0.015, 0.12, 5, PH.herreria); }); this.mover(0, 0.12, 0).girarX(-0.5).escalar(1, 0.3, 1).esfera(0.13, 8, 4, PH.blanco, true); });   /* la antena en su mástil */
    }
    /* auto compacto (mira hacia +Z) */
    function autoHoy(K, color) {
      K.en(0, 0.2, 0, 0, function () { this.caja(0.68, 0.24, 1.5, color); });
      K.en(0, 0.41, -0.1, 0, function () { this.caja(0.6, 0.2, 0.78, PH.cristal); this.mover(0, 0.105, 0).caja(0.58, 0.02, 0.66, color); });
      [-1, 1].forEach(function (l) { [0.48, -0.48].forEach(function (z) { K.en(l * 0.32, 0.12, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.12, 0.12, 0.1, 12, PH.negro); }); }); });
      [-0.22, 0.22].forEach(function (x) { K.en(x, 0.24, 0.751, 0, function () { this.caja(0.12, 0.06, 0.006, hex('#f4ecc0')); }); K.en(x, 0.24, -0.751, 0, function () { this.caja(0.12, 0.05, 0.006, PH.rojo); }); });
    }
    function ambulancia(K) {
      K.en(0, 0.52, -0.2, 0, function () { this.caja(0.8, 0.78, 1.5, PH.blanco); });
      K.en(0, 0.34, 0.72, 0, function () { this.caja(0.76, 0.42, 0.56, PH.blanco); });
      K.en(0, 0.66, 0.6, 0, function () { this.caja(0.72, 0.24, 0.3, PH.cristal); });
      K.en(0, 0.42, -0.2, 0, function () { this.caja(0.805, 0.1, 1.5, PH.rojo); });
      K.en(0, 0.93, 0.4, 0, function () { this.caja(0.5, 0.06, 0.12, PH.rojo); this.en(0.13, 0, 0, 0, function () { this.caja(0.2, 0.061, 0.121, PH.azulAmb); }); });
      [-1, 1].forEach(function (l) { K.en(l * 0.402, 0.66, -0.3, 0, function () { this.caja(0.004, 0.22, 0.07, PH.rojo); this.caja(0.004, 0.07, 0.22, PH.rojo); }); });
      [-1, 1].forEach(function (l) { [0.62, -0.62].forEach(function (z) { K.en(l * 0.37, 0.13, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.13, 0.13, 0.1, 12, PH.negro); }); }); });
    }
    function combi(K) {
      K.en(0, 0.34, 0, 0, function () { this.caja(0.78, 0.38, 1.9, PH.combi); });
      K.en(0, 0.68, -0.03, 0, function () { this.caja(0.78, 0.3, 1.84, PH.blanco); });
      [-1, 1].forEach(function (l) { for (var w = 0; w < 5; w++) K.en(l * 0.392, 0.69, -0.68 + w * 0.32, 0, function () { this.caja(0.004, 0.18, 0.26, PH.cristal); }); });
      K.en(0, 0.68, 0.911, 0, function () { this.caja(0.66, 0.22, 0.006, PH.cristal); });
      K.en(0, 0.86, 0.9, 0, function () { this.caja(0.6, 0.08, 0.02, PH.herreria); });
      [-1, 1].forEach(function (l) { [0.62, -0.62].forEach(function (z) { K.en(l * 0.36, 0.13, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.13, 0.13, 0.1, 12, PH.negro); }); }); });
    }
    /* moto estacionada en su pata (sin nadie encima) */
    function moto(K, color) {
      K.girarZ(0.08);
      [0.3, -0.3].forEach(function (z) { K.en(0, 0.12, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.12, 0.12, 0.05, 12, PH.negro); }); });
      K.en(0, 0.26, 0, 0, function () { this.caja(0.12, 0.14, 0.5, color); });
      K.en(0, 0.35, -0.08, 0, function () { this.caja(0.13, 0.04, 0.28, PH.negro); });
      K.en(0, 0.4, 0.28, 0, function () { this.girarX(-0.3).cilindro(0.012, 0.012, 0.3, 4, PH.herreria); this.mover(0, 0.14, 0).caja(0.34, 0.02, 0.02, PH.negro); });
    }
    function poste(K, lado) {                            /* poste de luz con su lámpara hacia la calle */
      K.en(0, 1.1, 0, 0, function () { this.cilindro(0.025, 0.04, 2.2, 6, PH.concreto); });
      K.en(lado * 0.25, 2.14, 0, 0, function () { this.caja(0.5, 0.025, 0.025, PH.concreto); });
      K.en(lado * 0.5, 2.11, 0, 0, function () { this.caja(0.2, 0.05, 0.1, PH.herreria); });
      K.en(0, 2.0, 0, 0, function () { this.caja(0.28, 0.02, 0.02, PH.herreria); });
      if (K.luces) K.luces.push({ p: aplicar(K.m, lado * 0.5, 2.082, 0), n: aplicar(K.m, lado * 0.5, 1.082, 0), w: 0.16, h: 0.08 });
    }
    function ficus(K, tam) {
      K.guardar().escalar(tam, tam, tam);
      K.en(0, 0.25, 0, 0, function () { this.cilindro(0.03, 0.045, 0.5, 6, P.tronco); });
      for (var i = 0; i < 9; i++) K.en(entre(-0.18, 0.18), entre(0.55, 0.8), entre(-0.18, 0.18), 0, function () { this.esfera(entre(0.14, 0.2), 7, 5, azar() < 0.5 ? PH.ficus : PH.ficusOsc); });
      K.soltar();
    }
    function arcotecho(K, w, d, alto) {                  /* techumbre curva de lámina sobre la cancha (las escuelas de hoy) */
      var R = w / 2 / Math.sin(1.1), y0 = alto - R * Math.cos(1.1);
      [-1, 1].forEach(function (l) { for (var c = 0; c < 4; c++) K.en(l * w / 2, alto / 2, -d / 2 + c * d / 3, 0, function () { this.caja(0.06, alto, 0.06, PH.herreria); }); });
      for (var k = 0; k < 14; k++) {
        var a = -1.1 + (k + 0.5) * 2.2 / 14;
        K.en(Math.sin(a) * R, y0 + Math.cos(a) * R, 0, 0, function () { this.girarZ(-a).caja(2 * R * Math.sin(1.1 / 14) + 0.01, 0.02, d + 0.1, k % 2 ? hex('#c9cdd2') : hex('#b7bcc2')); });
      }
    }
    /* estudiante de uniforme: primaria (más chica) o secundaria */
    function estudiante(K, nivel, nina, k) {
      var esc = nivel === 'primaria' ? 0.78 : 0.9, sec = nivel !== 'primaria';
      if (nina) mujerHoy(K, { escala: esc, blusa: PH.blanco, falda: sec ? hex('#5a5f66') : hex('#25325a'), pelo: k % 2 ? 'cola' : 'chongo', piel: PH.piel[k % 3] });
      else hombreHoy(K, { escala: esc, camisa: PH.blanco, pantalon: sec ? hex('#5a5f66') : hex('#25325a') });
    }
    /* la bandera de México: verde, blanco y rojo con el escudo (se dibuja desde el asta hacia +X) */
    function banderaMx(K, ancho) {
      var a = ancho, h = ancho * 0.57, t = a / 3;
      K.en(t / 2, 0, 0, 0, function () { this.caja(t, h, 0.008, hex('#006847')); });
      K.en(t * 1.5, 0, 0, 0, function () { this.caja(t, h, 0.008, PH.blanco); this.en(0, 0, 0.006, 0, function () { this.girarX(Math.PI / 2).cilindro(t * 0.22, t * 0.22, 0.004, 10, hex('#8a5a2a'), true); }); this.en(0, 0, -0.006, 0, function () { this.girarX(Math.PI / 2).cilindro(t * 0.22, t * 0.22, 0.004, 10, hex('#8a5a2a'), true); }); });
      K.en(t * 2.5, 0, 0, 0, function () { this.caja(t, h, 0.008, hex('#ce1126')); });
    }

    /* LAS DIEZ ÁREAS DE HOY: [título de la ficha, texto, etiqueta corta]. Son los mismos textos de las placas
       de la sección "Actualidad" en data.js; si cambias uno aquí, cámbialo también allá. */
    var AREAS_HOY = [
      ['Mujeres en la salud', 'Desde la investigación y el desarrollo tecnológico hasta la atención clínica y hospitalaria, su labor salva vidas y genera conocimiento. Gracias a una apertura formativa sin precedentes, hoy las mujeres lideran equipos médicos y proyectos de innovación, encabezando las ciencias.', 'Salud'],
      ['Emprendedoras y comerciantes', 'En la actualidad, las mujeres tienen una participación cada vez más visible en la actividad económica a través de negocios y empresas de distintos tamaños. Algunas ofrecen sus productos y servicios por internet y utilizan las redes sociales para llegar a más clientela; otras están al frente de tiendas, establecimientos comerciales y empresas consolidadas. En estos espacios, no solo generan ingresos, sino que también toman decisiones, dirigen equipos de trabajo y desarrollan proyectos propios.', 'Comercio'],
      ['Docentes', 'En las escuelas de todos los niveles, las maestras y profesoras siguen siendo clave para guiar a las nuevas generaciones, pero hoy su forma de enseñar ha cambiado por completo. Se han adaptado a la tecnología dejando atrás el uso exclusivo del cuaderno o las visitas a la biblioteca, dando paso a tareas digitales y plataformas en línea. Además, han renovado sus métodos para ofrecer clases mucho más dinámicas y participativas. Junto con ello, cuidan el bienestar emocional del alumnado y crean espacios seguros e inclusivos donde todas las personas sean respetadas, preparando a quienes estudian para resolver problemas reales y aportar a su comunidad.', 'Educación'],
      ['Líderes pastorales', 'A través de la catequesis, la organización interna y las mayordomías comunitarias, las mujeres son el pilar que sostiene la fe, las tradiciones y la historia de sus pueblos en las iglesias, parroquias y templos. Con su trabajo diario, transforman espacios donde antes solo mandaban unos pocos, demostrando su habilidad para organizar, guiar con valores y mantener unida a la gente en el centro de la vida de sus iglesias.', 'Iglesia'],
      ['Presidentas, senadoras y legisladoras', 'Las mujeres participan en la vida política y en las decisiones que marcan el rumbo del país y sus localidades. Como presidentas de una nación o alcaldesas, encabezan gobiernos, dirigen administraciones, establecen prioridades y definen acciones para atender las necesidades de la población. Desde otros espacios, como el Senado y los congresos, participan en la elaboración de leyes, la discusión de asuntos públicos y la vigilancia de las decisiones gubernamentales.', 'Política'],
      ['Activistas', 'Organizadas en colectivos y grupos comunitarios, las activistas alzan la voz para defender los derechos humanos, exigir justicia y frenar la violencia de género. Su labor diaria consiste en visibilizar problemáticas sociales, acompañar a víctimas, y manifestarse en las calles y espacios públicos. A través de esta lucha constante, impulsan cambios en las leyes y en la mentalidad de la sociedad para lograr que todas las personas puedan vivir con igualdad, seguridad y respeto.', 'Activismo'],
      ['Artistas', 'A través de la creación artesanal, el tejido, el bordado, el tallado, la pintura, la música, la literatura, la fotografía, el cine y el teatro, las mujeres expresan la identidad, las emociones y las vivencias de su época y de sus raíces. Su trabajo artístico y manual se comparte en plazas públicas, ferias locales, talleres comunitarios, galerías, calles, escenarios y espacios digitales, manteniendo vivas las tradiciones, fortaleciendo el orgullo de sus pueblos, logrando así, nuevas formas de ver el mundo para reflexionar sobre nuestra sociedad.', 'Arte'],
      ['Promotoras culturales', 'Actualmente, estas mujeres creativas, solidarias y muy trabajadoras usan el arte, las tradiciones, las artesanías, las lenguas originarias y las redes sociales como herramientas para acercar y difundir la cultura entre su gente. En lugar de esperar a que el público vaya a los museos o teatros, ellas salen a los espacios públicos como plazas, parques y escuelas para organizar talleres, círculos de lectura y actividades comunitarias. Apoyándose en grupos vecinales, abren espacios seguros de encuentro y paz donde todas las personas, especialmente infancias y juventudes, pueden aprender, expresarse y mantener vivas las raíces de sus pueblos.\n\nSonia Balderas Arrieta proviene de una familia numerosa originaria del pueblo de Huitzila, donde creció en un entorno lleno de libros, música y valores comunitarios que impulsaron su gusto por la lectura y su preparación académica. Egresada de la Universidad Nacional Autónoma de México (UNAM) en las licenciaturas de Filosofía y Bibliotecología y Estudios de la Información, lleva con orgullo y compromiso su vocación como bibliotecóloga, escritora y gestora cultural.\n\nSonia se dedica a rescatar, preservar y difundir la memoria histórica de su comunidad, labor que inició en 1995 con el hallazgo del Archivo Histórico de Huitzila y que consolidó junto a otras mujeres mediante exposiciones fotográficas, compilaciones de historia oral y la coautoría del libro Huitzila: Moxpan Moyotla. Además, impulsa el fomento a la lectura entre niñas, niños y jóvenes a través de salas de lectura y bibliotecas universitarias para fortalecer la identidad y el pensamiento libre de las nuevas generaciones.', 'Cultura'],   /* dic. 2026: con Sonia Balderas */
      ['Profesionistas', 'Son mujeres preparadas, trabajadoras y perseverantes que destacan en todo tipo de carreras y ámbitos laborales como ingenieras, abogadas, contadoras, biólogas, arquitectas, diseñadoras y especialistas en distintas áreas. A lo largo de sus trayectorias profesionales, muchas de ellas organizan sus tiempos y recorren largas distancias para llegar a sus espacios de trabajo. Sus conocimientos, experiencias y aportaciones enriquecen la vida laboral e impulsan el desarrollo de sus comunidades.', 'Profesiones'],
      ['Científicas e investigadoras', 'Por medio de proyectos y convocatorias de investigación, desarrollan ciencia, tecnología e innovación en laboratorios, universidades y organizaciones civiles. Su labor va mucho más allá de la teoría, crean soluciones prácticas para resolver problemas reales de su entorno, como: ayudar a cuidar el agua, reducir la contaminación y desarrollar energías limpias; buscan formas de prevenir y atender enfermedades que afectan a la población; y diseñan herramientas tecnológicas, software y sistemas digitales que facilitan la vida diaria y mejoran la educación o el trabajo. Además, comparten sus conocimientos para despertar el interés científico en niñeces y juventudes, abriendo caminos para el avance tecnológico y el bienestar de sus comunidades.', 'Ciencia']
    ];

    /* edificio de hoy (mira hacia +Z): w de frente, d de fondo; pisos de hp de alto, ventanas de cristal,
       puerta (op.puerta = x de la puerta, null = sin puerta), zoclo de color y losa */
    function edificioHoy(K, op) {
      var w = op.w, d = op.d, pisos = op.pisos || 1, hp = op.hp || 1.0, h = pisos * hp, color = op.color || PH.blanco;
      var nv = op.ventanas || Math.max(2, Math.round(w / 0.62)), px = op.puerta === undefined ? 0 : op.puerta;
      K.en(0, h / 2, 0, 0, function () { this.caja(w, h, d, color); });
      K.en(0, 0.06, 0, 0, function () { this.caja(w + 0.02, 0.12, d + 0.02, op.zoclo || PH.concreto); });
      if (pisos > 1) for (var e = 1; e < pisos; e++) K.en(0, e * hp, 0, 0, function () { this.caja(w + 0.03, 0.06, d + 0.03, op.franja || PH.concreto); });
      K.en(0, h + 0.03, 0, 0, function () { this.caja(w + 0.08, 0.06, d + 0.08, op.losa || PH.concreto); });
      for (var p = 0; p < pisos; p++) for (var v = 0; v < nv; v++) {
        var x = -w / 2 + (v + 0.5) * w / nv, y = p * hp + hp * 0.58, vw = Math.min(0.5, w / nv - 0.12);
        if (p === 0 && px !== null && Math.abs(x - px) < w / nv * 0.6) continue;
        K.en(x, y, d / 2 + 0.006, 0, function () { this.caja(vw, hp * 0.42, 0.012, PH.cristal); this.en(0, 0, 0.008, 0, function () { this.caja(0.01, hp * 0.42, 0.004, PH.herreria); }); });
        if (K.luces) K.luces.push({ p: aplicar(K.m, x, y, d / 2 + 0.016), n: aplicar(K.m, x, y, d / 2 + 1.016), w: vw - 0.02, h: hp * 0.4 });
      }
      if (px !== null) {
        K.en(px, 0.43, d / 2 + 0.006, 0, function () { this.caja(0.42, 0.86, 0.012, op.colorPuerta || PH.cristal); this.en(0, 0, 0.008, 0, function () { this.caja(0.012, 0.86, 0.004, PH.herreria); }); });
        if (K.luces) K.luces.push({ p: aplicar(K.m, px, 0.43, d / 2 + 0.016), n: aplicar(K.m, px, 0.43, d / 2 + 1.016), w: 0.4, h: 0.84, puerta: true });
      }
    }
    /* caballete con su lienzo pintado (el lienzo mira hacia +Z) */
    function caballete(K) {
      [-0.1, 0.1].forEach(function (x) { K.en(x, 0.3, 0.03, 0, function () { this.girarX(-0.1).cilindro(0.008, 0.01, 0.62, 4, P.madera); }); });
      K.en(0, 0.28, -0.1, 0, function () { this.girarX(0.35).cilindro(0.008, 0.01, 0.58, 4, P.madera); });
      K.en(0, 0.3, 0.06, 0, function () { this.caja(0.28, 0.02, 0.04, P.madera); });
      K.en(0, 0.44, 0.05, 0, function () {
        this.girarX(-0.1).caja(0.3, 0.24, 0.012, PH.blanco);
        [[-0.07, 0.04, PH.morado, 0.05], [0.06, -0.03, PH.casas[2], 0.06], [0.02, 0.06, PH.casas[4], 0.035], [-0.08, -0.06, PH.verdeSalud, 0.04]].forEach(function (q) { this.en(q[0], q[1], 0.008, 0, function () { this.girarX(Math.PI / 2).cilindro(q[3], q[3], 0.004, 9, q[2]); }); }, this);
      });
    }
    /* tripié con el celular y su aro de luz (para vender en línea); el celular mira hacia +Z */
    function tripie(K) {
      [0, 2.09, 4.19].forEach(function (a) { K.en(Math.sin(a) * 0.05, 0.22, Math.cos(a) * 0.05, 0, function () { this.girarX(Math.cos(a) * 0.22).girarZ(-Math.sin(a) * 0.22).cilindro(0.005, 0.006, 0.44, 4, PH.negro); }); });
      K.en(0, 0.5, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.07, 0.07, 0.01, 14, hex('#fff6dc'), true); this.en(0, 0, 0.008, 0, function () { this.caja(0.04, 0.075, 0.008, PH.negro); }); });
    }
    /* pantalla con su atril para los discursos */
    function atril(K) {
      K.en(0, 0.18, 0, 0, function () { this.caja(0.16, 0.36, 0.1, P.maderaOsc); });
      K.en(0, 0.37, 0.01, 0, function () { this.girarX(-0.35).caja(0.2, 0.02, 0.14, P.madera); });
      K.en(0, 0.42, 0.03, 0, function () { this.girarX(-0.5).cilindro(0.004, 0.004, 0.08, 3, PH.negro); });
    }

    function puebloActualidad(K, anim) {
      /* DISEÑO: la PLAZA DEL PUEBLO. Al centro el jardín con su kiosco; alrededor, la calle que le da la vuelta
         y, del otro lado de la calle, los edificios del pueblo mirando a la plaza, cada uno con su escena en la
         banqueta y su mujer destacada. Todo se apoya en su superficie: calle (0), banquetas y plaza (S),
         jardineras (J) y templete (S + 0.18); nada queda en el aire.
              fondo:      SALUD          ·  PARROQUIA (líderes pastorales)  ·  ESCUELA (docentes)
              izquierda:  COMERCIO · PROFESIONISTAS · CIENCIA      derecha:  ARTE (casa de cultura) · PALACIO · biblioteca
              plaza:      kiosco con música · PROMOTORAS (círculo de lectura) · ACTIVISTAS (con su manta)
              al frente:  jardines, casas y la calle que sale del pueblo */
      var Y = 0.06, S = 0.03, J = 0.09, A = AREAS_HOY;
      var BL = -4.5, BR = 4.5, FL = -3.65, FR = 3.65;        /* centro de los edificios de los lados y línea de las mujeres */
      K.en(0, -0.16, 0, 0, function () { this.caja(10.4, 0.32, 17.4, P.maderaOsc); });
      K.en(0, -0.005, 0, 0, function () { this.caja(10.5, 0.03, 17.5, hex('#b8913e')); });
      K.en(0, Y / 2, 0, 0, function () { this.caja(10, Y, 17, PH.asfalto); });          /* todo el piso es calle; encima van las losas */
      K.guardar().mover(0, Y, 0);

      /* ---------- losas: manzanas, banquetas y la plaza (de 0 a S, con su guarnición) ---------- */
      function losa(x0, x1, z0, z1, color, borde) {
        var w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        K.en(cx, S / 2, cz, 0, function () { this.caja(w, S, d, borde || PH.guarnicion); });
        K.en(cx, S + 0.001, cz, 0, function () { this.caja(w - 0.08, 0.002, d - 0.08, color || PH.banqueta); });
      }
      losa(-5, 5, -8.5, -4.6);                                   /* manzana del fondo */
      losa(-5, -3.25, -4.6, 4.6); losa(3.25, 5, -4.6, 4.6);     /* manzanas de los lados */
      losa(-5, -0.5, 4.6, 8.5); losa(0.5, 5, 4.6, 8.5);         /* manzanas del frente */
      losa(-2.45, 2.45, -3.8, 3.8, hex('#e2d6bd'), hex('#c9b994'));   /* la plaza, de cantera clara */
      /* pasos de cebra en las cuatro entradas a la plaza */
      [[0, 4.2, 0], [0, -4.2, 0], [-2.85, 0, 1], [2.85, 0, 1]].forEach(function (q) {
        for (var c = 0; c < 5; c++) K.en(q[0] + (q[2] ? 0 : -0.48 + c * 0.24), 0.001, q[1] + (q[2] ? -0.48 + c * 0.24 : 0), 0, function () { this.caja(q[2] ? 0.6 : 0.12, 0.002, q[2] ? 0.12 : 0.6, PH.guarnicion); });
      });
      for (var rz = 0; rz < 5; rz++) K.en(0, 0.001, 5.2 + rz * 0.7, 0, function () { this.caja(0.04, 0.002, 0.35, PH.raya); });   /* la calle que sale del pueblo */
      /* jardines del frente */
      [[-4.95, -0.6], [0.6, 4.95]].forEach(function (q) { K.en((q[0] + q[1]) / 2, S + 0.005, 6.8, 0, function () { this.caja(q[1] - q[0], 0.01, 3.3, PH.pasto); }); });

      /* ---------- utilidades ---------- */
      function piso(x, z, y) { K.en(x, (y || S) + 0.006, z, 0, function () { this.cilindro(0.3, 0.32, 0.012, 16, P.laja); }); }   /* la laja de la mujer destacada, sobre su piso */
      function jardinera(x, z, w, d, arbol) {
        K.en(x, J / 2, z, 0, function () { this.caja(w, J, d, PH.cantera); });
        K.en(x, J + 0.001, z, 0, function () { this.caja(w - 0.08, 0.004, d - 0.08, PH.pasto); });
        if (arbol) K.en(x, J, z, 0, function () { ficus(this, arbol); });
      }
      function farola(x, z) {
        K.en(x, S, z, 0, function () {
          this.en(0, 0.04, 0, 0, function () { this.cilindro(0.045, 0.055, 0.08, 8, PH.herreria); });
          this.en(0, 0.5, 0, 0, function () { this.cilindro(0.014, 0.018, 0.84, 6, PH.herreria); });
          this.en(0, 0.95, 0, 0, function () { this.esfera(0.055, 8, 6, hex('#fff2c8')); });
          this.en(0, 1.0, 0, 0, function () { this.cilindro(0.01, 0.06, 0.04, 8, PH.herreria); });
        });
        if (K.luces) K.luces.push({ p: aplicar(K.m, x, S + 0.95, z), n: aplicar(K.m, x, S - 0.05, z), w: 0.1, h: 0.1 });
      }
      function asta(x, z) {
        K.en(x, S, z, 0, function () { this.en(0, 0.04, 0, 0, function () { this.caja(0.2, 0.08, 0.2, PH.concreto); }); this.en(0, 1.2, 0, 0, function () { this.cilindro(0.014, 0.02, 2.32, 6, PH.blanco); }); this.en(0, 2.37, 0, 0, function () { this.esfera(0.028, 6, 4, P.florAm); }); });
        movil(anim, 'ondea', x, z, 0, function () { this.en(0.0, 2.05, 0, 0, function () { banderaMx(this, 0.55); }); }, { y: S });
      }

      /* ================= LA PLAZA: jardineras, farolas y el kiosco con música ================= */
      K.en(0, S, -1.7, 0, function () { kiosco(this); });
      K.en(0.28, S + 0.191, -1.95, 0, function () { mujerHoy(this, { blusa: PH.casas[0], falda: P.faldas[2], mano: 'guitarra', brazos: 'frente', pelo: 'suelto', piel: PH.piel[2] }); });   /* la música en el kiosco */
      K.en(-0.3, S + 0.191, -1.9, 0, function () { mujerHoy(this, { blusa: PH.blanco, pantalon: hex('#2b2f3a'), mano: 'libro', libro: PH.toga, pelo: 'chongo', piel: PH.piel[0] }); });   /* la poeta lee sus versos */
      jardinera(-1.75, -3.05, 1.0, 1.1, 1.25); jardinera(1.75, -3.05, 1.0, 1.1, 1.25);
      jardinera(-1.95, 0.0, 0.7, 1.0, 1.0);
      [[-2.3, -3.65], [2.3, -3.65], [-2.3, 3.65], [2.3, 3.65]].forEach(function (q) { farola(q[0], q[1]); });
      [[-0.95, -0.3, Math.PI], [0.95, -0.3, Math.PI]].forEach(function (q) { K.en(q[0], S, q[1], q[2], function () { banco(this, P.madera); }); });

      /* ================= LÍDERES PASTORALES: la parroquia, al fondo de la plaza ================= */
      var IX = 0.15, IZ = -5.6, IE = 0.65;
      K.en(IX, S, IZ, 0, function () { this.escalar(IE, IE, IE); parroquia(this); });
      movil(anim, 'campana', IX - 1.275 * IE, IZ - 0.32 * IE, 0, function () { this.en(0, -0.052, 0, 0, function () { this.esfera(0.055, 8, 6, P.bronce); }); }, { y: S + 2.06 * IE });
      anim.fuego.push([IX - 0.18 * IE, S + 0.47 * IE, IZ - 3.98 * IE, 0.14]); anim.fuego.push([IX + 0.18 * IE, S + 0.47 * IE, IZ - 3.98 * IE, 0.14]);
      sanadora(K, anim, 1.0, -5.05, 0, { canas: false, mov: 'respira', y: S, info: A[3], figura: function () { mujerHoy(this, { escala: 1.12, blusa: PH.casas[1], pantalon: hex('#2b2f3a'), mano: 'carpeta', pelo: 'chongo', piel: PH.piel[1], accion: { tipo: 'explicar', lados: [-1] } }); } });
      piso(1.0, -5.05);
      K.en(-0.8, S, -5.05, Math.PI / 2, function () { mujerHoy(this, { blusa: PH.blanco, falda: hex('#2b2f3a'), mano: 'libro', pelo: 'cola', piel: PH.piel[2], accion: { tipo: 'explicar', lados: [-1], fase: 0.8 } }); });   /* la catequista */
      [[-0.38, -4.85, 0], [-0.38, -5.25, 1]].forEach(function (q) { K.en(q[0], S, q[1], -Math.PI / 2, function () { estudiante(this, 'primaria', q[2] === 0, q[2]); }); });

      /* ================= MUJERES EN LA SALUD: el centro de salud (fondo, izquierda) ================= */
      K.en(-3.5, S, -6.25, 0, function () {
        this.en(0, 0.6, 0, 0, function () { this.caja(2.8, 1.2, 1.3, PH.blanco); });
        this.en(0, 1.12, 0, 0, function () { this.caja(2.82, 0.12, 1.32, PH.verdeSalud); });
        this.en(0, 1.21, 0, 0, function () { this.caja(2.9, 0.06, 1.4, PH.concreto); });
        this.en(0, 0.06, 0, 0, function () { this.caja(2.84, 0.12, 1.34, PH.verdeSalud); });
        [-1.05, -0.35].forEach(function (x) { this.en(x, 0.62, 0.656, 0, function () { this.caja(0.5, 0.42, 0.012, PH.cristal); }); if (this.luces) this.luces.push({ p: aplicar(this.m, x, 0.62, 0.666), n: aplicar(this.m, x, 0.62, 1.666), w: 0.48, h: 0.4 }); }, this);
        this.en(0.9, 0.44, 0.657, 0, function () { this.caja(0.6, 0.88, 0.012, PH.cristal); this.en(0, 0, 0.008, 0, function () { this.caja(0.012, 0.88, 0.004, PH.herreria); }); });
        this.en(0.9, 0.98, 0.9, 0, function () { this.caja(0.9, 0.05, 0.5, PH.concreto); });                  /* marquesina, apoyada en dos columnas */
        [0.5, 1.3].forEach(function (x) { this.en(x, 0.48, 1.1, 0, function () { this.cilindro(0.025, 0.025, 0.96, 8, PH.blanco); }); }, this);
        this.en(-1.25, 0.62, 0.656, 0, function () { this.caja(0.24, 0.24, 0.01, PH.blanco); this.en(0, 0, 0.006, 0, function () { this.caja(0.07, 0.19, 0.004, PH.verdeSalud); this.caja(0.19, 0.07, 0.004, PH.verdeSalud); }); });   /* la cruz verde */
      });
      rotulo(anim, -3.85, 1.0, -5.59, 0, 1.5, 0.15, 'CENTRO DE SALUD', '');
      K.en(-1.55, S, -7.35, 0, function () { ambulancia(this); });
      sanadora(K, anim, -3.55, -5.05, 0, { canas: false, mov: 'respira', y: S, info: A[0], figura: function () { mujerHoy(this, { escala: 1.12, ropa: 'bata', blusa: PH.casas[4], pantalon: hex('#2b2f3a'), mano: 'tableta', pelo: 'cola', piel: PH.piel[0], accion: { tipo: 'teclear', lados: [-1], bz: -0.3 } }); } });
      piso(-3.55, -5.05);
      K.en(-2.75, S, -5.1, Math.PI / 2, function () { mujerHoy(this, { ropa: 'filipina', brazos: 'frente', pelo: 'chongo', piel: PH.piel[2], accion: { tipo: 'explicar', lados: [1], ax: 0.18 } }); });   /* la enfermera */
      K.en(-2.3, S, -5.1, -Math.PI / 2, function () { mujerHoy(this, { blusa: PH.casas[2], falda: P.faldas[1], mano: 'bolsa', piel: PH.piel[1], canas: true, pelo: 'chongo' }); this.en(-0.04, 0.4, 0.12, 0, function () { this.girarZ(Math.PI / 2 - 0.3).cilindro(0.035, 0.04, 0.13, 8, P.lienzo); }); });   /* la mamá con su bebé */

      /* ================= DOCENTES: la escuela (fondo, derecha); la clase con pantalla al aire libre ================= */
      K.en(3.5, S, -6.2, 0, function () {
        edificioHoy(this, { w: 2.9, d: 1.2, pisos: 1, hp: 1.1, color: PH.casas[6], zoclo: hex('#b8562e'), losa: hex('#b8562e'), puerta: 0.95, ventanas: 4 });
      });
      rotulo(anim, 3.3, 0.97, -5.59, 0, 1.5, 0.14, 'ESCUELA PRIMARIA', '');
      asta(2.25, -5.3);
      K.en(4.62, S, -5.1, -Math.PI / 2, function () {                                               /* la pantalla, en su base */
        [-0.2, 0.2].forEach(function (x) { this.en(x, 0.3, 0, 0, function () { this.caja(0.03, 0.6, 0.03, PH.herreria); }); this.en(x, 0.015, 0, 0, function () { this.caja(0.05, 0.03, 0.22, PH.herreria); }); }, this);
        this.en(0, 0.62, 0, 0, function () { this.caja(0.56, 0.34, 0.03, PH.negro); this.en(0, 0, 0.016, 0, function () { this.caja(0.52, 0.3, 0.004, hex('#3d7fc4')); }); });
      });
      sanadora(K, anim, 4.15, -5.1, -Math.PI / 2, { canas: false, mov: 'respira', y: S, info: A[2], figura: function () { mujerHoy(this, { escala: 1.12, ropa: 'traje', blusa: hex('#7a2f4a'), pantalon: hex('#2b2f3a'), mano: 'tableta', pelo: 'suelto', piel: PH.piel[1], accion: { tipo: 'explicar', lados: [-1] } }); } });
      piso(4.15, -5.1);
      for (var fila = 0; fila < 2; fila++) for (var col = 0; col < 3; col++) K.en(2.95 + col * 0.3, S, -5.3 + fila * 0.42, Math.PI / 2, function () { estudiante(this, 'primaria', (fila + col) % 2 === 0, fila * 3 + col); });

      /* ================= EMPRENDEDORAS Y COMERCIANTES (izquierda, al fondo) ================= */
      [['ESTÉTICA', PH.lonas[0]], ['BOUTIQUE', PH.lonas[4]], ['CAFETERÍA', PH.lonas[3]]].forEach(function (q, k) {
        var z = -3.85 + k * 0.85;
        K.en(BL, S, z, Math.PI / 2, function () {
          this.en(0, 0.65, 0, 0, function () { this.caja(0.82, 1.3, 1.0, PH.casas[6]); });
          this.en(0, 1.33, 0, 0, function () { this.caja(0.86, 0.06, 1.04, PH.concreto); });
          this.en(0, 0.45, 0.505, 0, function () { this.caja(0.66, 0.86, 0.01, hex('#3a3026')); });
          this.en(0, 0.92, 0.507, 0, function () { this.caja(0.66, 0.1, 0.012, PH.herreria); });
          this.en(0, 1.06, 0.62, 0, function () { this.girarX(0.3).caja(0.78, 0.014, 0.24, q[1]); });
          if (this.luces) this.luces.push({ p: aplicar(this.m, 0, 0.45, 0.515), n: aplicar(this.m, 0, 0.45, 1.515), w: 0.64, h: 0.84 });
        });
        rotulo(anim, -3.99, 1.2, z, Math.PI / 2, 0.66, 0.12, q[0], '');
      });
      sanadora(K, anim, FL, -3.35, Math.PI / 2, { canas: false, mov: 'respira', y: S, info: A[1], figura: function () { mujerHoy(this, { escala: 1.12, ropa: 'traje', blusa: hex('#1f3d5c'), camisa: PH.casas[1], mano: 'tableta', pelo: 'suelto', piel: PH.piel[0], accion: { tipo: 'teclear', lados: [-1], bz: -0.25 } }); } });
      piso(FL, -3.35);
      K.en(-3.6, S, -2.6, Math.PI / 2, function () { mesita(this, 0.46, 0.28); for (var pr = 0; pr < 4; pr++) this.en(-0.15 + pr * 0.1, 0.255, 0, 0, function () { this.caja(0.07, 0.06, 0.07, PH.lonas[pr % 6]); }); });
      K.en(-3.42, S, -3.35, -Math.PI / 2, function () { tripie(this); });

      /* ================= PROFESIONISTAS (izquierda, en medio) ================= */
      K.en(BL, S, 0, Math.PI / 2, function () { edificioHoy(this, { w: 2.6, d: 1.0, pisos: 2, color: hex('#cfd6dc'), franja: hex('#5b6b7a'), zoclo: hex('#5b6b7a'), puerta: 0.6 }); });
      rotulo(anim, -3.99, 1.0, 0, Math.PI / 2, 1.5, 0.14, 'DESPACHO PROFESIONAL', '');
      sanadora(K, anim, FL, -0.35, Math.PI / 2, { canas: false, mov: 'respira', y: S, info: A[8], figura: function () { mujerHoy(this, { escala: 1.12, blusa: PH.blanco, pantalon: PH.mezclilla, chaleco: PH.naranjaObra, casco: PH.amarillo, mano: 'planos', pelo: 'cola', piel: PH.piel[1], accion: { tipo: 'explicar', lados: [-1] } }); } });
      piso(FL, -0.35);
      K.en(-3.6, S, 0.35, Math.PI / 2, function () {
        mesita(this, 0.46, 0.3);
        this.en(0, 0.237, 0, 0, function () { this.caja(0.4, 0.004, 0.26, hex('#3b6fb6')); for (var lp = 0; lp < 4; lp++) this.en(-0.12 + lp * 0.08, 0.003, 0, 0, function () { this.caja(0.004, 0.002, 0.2, PH.blanco); }); });
      });
      K.en(-3.6, S, 0.95, Math.PI, function () { mujerHoy(this, { ropa: 'traje', blusa: hex('#3a3a3c'), mano: 'carpeta', pelo: 'chongo', piel: PH.piel[2], accion: { tipo: 'explicar', lados: [-1], fase: 2 } }); });   /* la abogada */
      K.en(-3.62, S, 1.5, 0, function () {                                                         /* el paradero de la combi */
        this.en(-0.22, 0.45, 0, 0, function () { this.caja(0.03, 0.9, 0.03, PH.herreria); });
        this.en(-0.1, 0.9, 0, 0, function () { this.caja(0.32, 0.025, 0.4, PH.verdeSalud); });
        this.en(-0.22, 0.5, 0, 0, function () { this.caja(0.012, 0.6, 0.36, PH.cristal); });
      });
      K.en(-3.5, S, 1.5, Math.PI / 2, function () { mujerHoy(this, { ropa: 'traje', blusa: hex('#5a2e46'), mano: 'bolsa', pelo: 'chongo', piel: PH.piel[1] }); });   /* sale temprano: su trabajo queda lejos */

      /* ================= CIENTÍFICAS E INVESTIGADORAS (izquierda, al frente) ================= */
      K.en(BL, S, 3.0, Math.PI / 2, function () {
        edificioHoy(this, { w: 2.6, d: 1.0, pisos: 1, hp: 1.2, color: PH.blanco, zoclo: hex('#2f6db5'), losa: hex('#2f6db5'), puerta: 0.6 });
        var techo = 1.26;
        for (var sp = 0; sp < 4; sp++) this.en(-0.9 + sp * 0.6, 0, 0, 0, function () {   /* paneles solares, cada uno en su soporte */
          this.en(0, techo + 0.14, 0, 0, function () { this.girarX(-0.4).caja(0.5, 0.02, 0.55, PH.panel); });
          this.en(0, techo + 0.115, 0.25, 0, function () { this.caja(0.04, 0.23, 0.03, PH.herreria); });
          this.en(0, techo + 0.02, -0.25, 0, function () { this.caja(0.04, 0.04, 0.03, PH.herreria); });
        });
      });
      rotulo(anim, -3.99, 0.98, 3.0, Math.PI / 2, 1.6, 0.14, 'CENTRO DE INVESTIGACIÓN', '');
      K.en(-4.6, S, 4.95, 0, function () { this.en(0, 0.98, 0, 0, function () { this.cilindro(0.025, 0.045, 1.96, 7, PH.blanco); }); this.en(-0.03, 1.96, 0, 0, function () { this.caja(0.16, 0.08, 0.08, PH.blanco); }); });   /* el aerogenerador */
      movil(anim, 'manivela', -4.5, 4.95, Math.PI / 2, function () {
        this.esfera(0.035, 7, 5, PH.blanco);
        [0, 2.094, 4.189].forEach(function (a) { this.en(0, 0, 0, 0, function () { this.girarZ(a).mover(0, 0.19, 0).caja(0.045, 0.36, 0.012, PH.blanco); }); }, this);
      }, { y: S + 1.96 });
      sanadora(K, anim, FL, 2.65, Math.PI / 2, { canas: false, mov: 'respira', y: S, info: A[9], figura: function () { mujerHoy(this, { escala: 1.12, ropa: 'bata', blusa: PH.casas[5], pantalon: hex('#2b2f3a'), mano: 'matraz', pelo: 'chongo', piel: PH.piel[2], accion: { tipo: 'explicar', lados: [-1] } }); } });
      piso(FL, 2.65);
      K.en(-3.6, S, 3.35, Math.PI / 2, function () {                                               /* la mesa de la feria de ciencias */
        mesita(this, 0.5, 0.3);
        this.en(0, 0.235, 0, 0, function () { this.caja(0.48, 0.008, 0.28, PH.blanco); });
        this.en(-0.13, 0.239, 0, 0, function () { this.en(0, 0.008, 0, 0, function () { this.caja(0.07, 0.016, 0.06, PH.negro); }); this.en(-0.02, 0.07, 0, 0, function () { this.girarZ(0.3).cilindro(0.012, 0.012, 0.12, 5, PH.negro); }); this.en(0.01, 0.12, 0, 0, function () { this.cilindro(0.014, 0.014, 0.05, 6, PH.herreria); }); });
        [[0.06, '#7fd3c8'], [0.15, '#e9c23c']].forEach(function (q) { this.en(q[0], 0.262, 0.02, 0, function () { this.cilindro(0.008, 0.026, 0.045, 8, hex(q[1])); this.mover(0, 0.037, 0).cilindro(0.007, 0.007, 0.03, 5, PH.blanco); }); }, this);
      });
      K.en(-3.36, S, 3.35, -Math.PI / 2, function () { estudiante(this, 'primaria', true, 0); });   /* una niña se asoma al microscopio */

      /* ================= ARTISTAS: la casa de cultura (derecha, al fondo) ================= */
      K.en(BR, S, -3.0, -Math.PI / 2, function () {
        this.en(0, 0.7, 0, 0, function () { this.caja(2.6, 1.4, 1.0, PH.terracota); });
        this.en(0, 1.43, 0, 0, function () { this.caja(2.68, 0.06, 1.08, PH.cantera); });
        this.en(0, 0.06, 0, 0, function () { this.caja(2.62, 0.12, 1.02, PH.cantera); });
        [-0.8, 0, 0.8].forEach(function (x) {
          this.en(x, 0.38, 0.503, 0, function () { this.caja(0.4, 0.6, 0.012, hex('#3a2418')); this.en(0, 0.3, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.2, 0.2, 0.012, 12, hex('#3a2418')); }); });
          this.en(x, 0.38, 0.5, 0, function () { this.caja(0.48, 0.68, 0.006, PH.cantera); this.en(0, 0.3, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.24, 0.24, 0.006, 12, PH.cantera); }); });
          if (this.luces) this.luces.push({ p: aplicar(this.m, x, 0.4, 0.52), n: aplicar(this.m, x, 0.4, 1.52), w: 0.38, h: 0.58, puerta: x === 0 });
        }, this);
        [-1.15, 1.15].forEach(function (x) { this.en(x, 0.95, 0.505, 0, function () { this.caja(0.14, 0.46, 0.008, x < 0 ? PH.morado : PH.casas[2]); }); }, this);   /* pendones pegados al muro */
      });
      rotulo(anim, 3.99, 1.2, -3.0, -Math.PI / 2, 1.4, 0.15, 'CASA DE CULTURA', '');
      sanadora(K, anim, FR, -3.4, -Math.PI / 2, { canas: false, mov: 'respira', y: S, info: A[6], figura: function () { mujerHoy(this, { escala: 1.12, blusa: PH.casas[2], falda: P.faldas[3], pelo: 'chongo', piel: PH.piel[1], accion: { tipo: 'limpiar', lados: [1], herramienta: HERR.pluma } }); } });
      piso(FR, -3.4);
      K.en(3.36, S, -3.4, Math.PI / 2, function () { caballete(this); });
      K.en(3.68, S, -2.45, -Math.PI / 2, function () {                                              /* la bordadora, sentada con su bastidor */
        banco(this, P.madera);
        mujer(this, { pose: 'sentada', asiento: 0.185, blusa: PH.blanco, falda: P.faldas[0], rebozo: P.rebozos[1], canas: true });
        this.en(0, 0.33, 0.15, 0, function () { this.girarX(-1.1).cilindro(0.06, 0.06, 0.012, 14, P.madera, true); this.en(0, 0.007, 0, 0, function () { this.cilindro(0.055, 0.055, 0.003, 14, PH.blanco); }); });
      });
      K.en(3.62, S, -4.1, -Math.PI / 2, function () {
        mesita(this, 0.5, 0.3);
        [-0.17, -0.04].forEach(function (x, i) { this.en(x, 0.235, 0, 0, function () { olla(this, 0.045 + i * 0.01); }); }, this);
        for (var tx = 0; tx < 3; tx++) this.en(0.07 + tx * 0.06, 0.245, 0, 0, function () { this.caja(0.05, 0.02, 0.22, PH.lonas[(tx + 2) % 6]); });
      });

      /* ================= PRESIDENTAS, SENADORAS Y LEGISLADORAS: el palacio municipal (derecha, en medio) ================= */
      K.en(BR, S, 0, -Math.PI / 2, function () {
        edificioHoy(this, { w: 2.6, d: 1.0, pisos: 2, color: PH.cantera, franja: PH.almagre, zoclo: PH.almagre, losa: PH.almagre, puerta: 0, colorPuerta: hex('#5a3418') });
        this.en(0, 1.04, 0.62, 0, function () { this.caja(1.0, 0.04, 0.24, PH.cantera); this.en(0, 0.12, 0.11, 0, function () { this.caja(1.0, 0.2, 0.012, PH.herreria); }); });   /* el balcón */
        [-0.45, 0.45].forEach(function (x) { this.en(x, 0.98, 0.7, 0, function () { this.girarX(0.6).caja(0.04, 0.2, 0.04, PH.cantera); }); }, this);   /* sus ménsulas */
        this.en(0, 2.24, 0.0, 0, function () { this.caja(0.5, 0.36, 0.3, PH.cantera); this.en(0, 0.02, 0.152, 0, function () { this.girarX(Math.PI / 2).cilindro(0.12, 0.12, 0.012, 14, PH.blanco); this.en(0, 0.008, 0, 0, function () { this.caja(0.008, 0.004, 0.09, PH.negro); this.caja(0.06, 0.004, 0.008, PH.negro); }); }); });   /* el reloj */
      });
      rotulo(anim, 3.99, 1.78, 0, -Math.PI / 2, 1.5, 0.14, 'PALACIO MUNICIPAL', '');
      asta(3.62, 1.5);
      K.en(3.62, S + 0.09, 0, 0, function () { this.caja(0.66, 0.18, 1.0, PH.almagre); this.en(0, 0.091, 0, 0, function () { this.caja(0.62, 0.004, 0.96, hex('#7a2a20')); }); });   /* el templete */
      K.en(3.38, S + 0.18, 0.05, -Math.PI / 2, function () { atril(this); });
      sanadora(K, anim, 3.72, 0.05, -Math.PI / 2, { canas: false, mov: 'respira', y: S + 0.18, info: A[4], figura: function () { mujerHoy(this, { escala: 1.12, ropa: 'traje', blusa: hex('#7a2f4a'), camisa: PH.blanco, banda: true, mano: 'micro', pelo: 'suelto', piel: PH.piel[1], accion: { tipo: 'explicar', lados: [-1] } }); } });
      K.en(3.75, S + 0.18, -0.38, -Math.PI / 2, function () { mujerHoy(this, { ropa: 'traje', blusa: hex('#1f3d5c'), mano: 'carpeta', pelo: 'cola', piel: PH.piel[0] }); });   /* la legisladora */
      [[2.25, -0.45, 0], [2.25, 0.45, 2]].forEach(function (q) { K.en(q[0], S, q[1], Math.PI / 2, function () { mujerHoy(this, { blusa: PH.casas[q[2] + 1], pantalon: PH.mezclilla, piel: PH.piel[q[2]], pelo: 'cola' }); }); });   /* la gente que escucha, en la orilla de la plaza */

      /* la biblioteca (derecha, al frente) */
      K.en(BR, S, 3.0, -Math.PI / 2, function () { edificioHoy(this, { w: 2.6, d: 1.0, pisos: 1, hp: 1.2, color: hex('#c7b3d6'), zoclo: hex('#6a4c86'), losa: hex('#6a4c86'), puerta: 0 }); });
      rotulo(anim, 3.99, 0.98, 3.0, -Math.PI / 2, 1.4, 0.14, 'BIBLIOTECA PÚBLICA', '');
      K.en(3.7, S, 2.3, -Math.PI / 2, function () { banco(this, P.madera); });

      /* ================= PROMOTORAS CULTURALES: el círculo de lectura en la plaza ================= */
      K.en(-1.2, S + 0.002, 2.6, 0, function () { this.cilindro(0.55, 0.55, 0.004, 18, P.petate); });
      sanadora(K, anim, -1.2, 1.75, 0, { canas: false, mov: 'respira', y: S, info: A[7], figura: function () { mujerHoy(this, { escala: 1.12, blusa: PH.casas[5], falda: P.faldas[4], mano: 'libro', pelo: 'chongo', piel: PH.piel[0], accion: { tipo: 'mostrar', lados: [-1] } }); } });
      piso(-1.2, 1.75);
      [[-1.62, 2.45, 0], [-1.42, 2.85, 1], [-0.98, 2.85, 2], [-0.78, 2.45, 3], [-1.2, 2.3, 4]].forEach(function (q) {
        var giro = Math.atan2(-1.2 - q[0], 1.75 - q[1]);
        K.en(q[0], S + 0.004, q[1], giro, function () { infante(this, PH.lonas[q[2] % 6], 'abajo', 0.0); });
      });
      K.en(-2.05, S, 1.75, Math.PI / 2, function () { estante(this, 0.5, 0.6); });                  /* la biblioteca que viaja */

      /* ================= ACTIVISTAS: la colectiva en la plaza, con su manta ================= */
      [[0.68, 0], [1.72, 1]].forEach(function (q) { K.en(q[0], S, 2.45, 0, function () { mujerHoy(this, { blusa: PH.blanco, pantalon: PH.mezclilla, brazos: 'frente', pelo: q[1] ? 'chongo' : 'cola', piel: PH.piel[q[1] * 2] }); }); });
      [0.74, 1.66].forEach(function (x) { K.en(x, S + 0.5, 2.6, 0, function () { this.cilindro(0.008, 0.008, 0.34, 4, P.madera); }); });   /* los palos de la manta */
      K.en(1.2, S + 0.52, 2.6, 0, function () { this.caja(0.92, 0.3, 0.015, PH.morado); });
      rotulo(anim, 1.2, S + 0.52, 2.609, 0, 0.88, 0.26, 'IGUALDAD, JUSTICIA Y RESPETO', '');
      [[0.8, 0], [1.2, 1], [1.6, 2]].forEach(function (q) {
        K.en(q[0], S, 1.95, 0, function () { mujerHoy(this, { blusa: [PH.morado, PH.verdeSalud, PH.magenta][q[1]], pantalon: q[1] % 2 ? PH.mezclilla : hex('#2b2f3a'), mano: 'pancarta', cartel: [PH.verdeSalud, PH.morado, PH.verdeSalud][q[1]], pelo: q[1] % 2 ? 'cola' : 'suelto', piel: PH.piel[q[1] % 3] }); });
      });
      sanadora(K, anim, 1.2, 3.25, 0, { canas: false, mov: 'respira', y: S, info: A[5], figura: function () { mujerHoy(this, { escala: 1.12, blusa: PH.morado, pantalon: PH.mezclilla, mano: 'megafono', pelo: 'suelto', piel: PH.piel[1], accion: { tipo: 'explicar', lados: [-1] } }); } });
      piso(1.2, 3.25);

      /* ================= al frente: jardines y casas ================= */
      K.en(-4.3, S, 6.2, Math.PI / 2, function () { casaHoy(this, { w: 1.2, d: 1.0, pisos: 2, color: PH.casas[0], antena: true }); });
      K.en(-4.3, S, 7.6, Math.PI / 2, function () { casaHoy(this, { w: 1.1, d: 1.0, pisos: 1, color: PH.casas[1], varillas: false }); });
      K.en(4.3, S, 6.9, -Math.PI / 2, function () { casaHoy(this, { w: 1.4, d: 1.0, pisos: 2, color: PH.casas[2], garage: true }); });
      [[-2.4, 6.0, 1.2], [-1.4, 7.6, 1.05], [2.0, 6.1, 1.15], [1.6, 7.8, 1.25], [3.0, 8.0, 0.95]].forEach(function (q) { K.en(q[0], S + 0.01, q[1], 0, function () { ficus(this, q[2]); }); });
      K.en(-2.0, S, 4.95, 0, function () { banco(this, P.madera); }); K.en(2.4, S, 4.95, 0, function () { banco(this, P.madera); });

      /* ================= la vida en la calle (poca, para que no distraiga) ================= */
      movil(anim, 'camina', -2.85, 0, 0, function () { autoHoy(this, PH.autos[1]); }, { ruta: [[-2.85, 4.2], [-2.85, -4.2], [2.85, -4.2], [2.85, 4.2]], vel: 0.45 });
      movil(anim, 'camina', 0, 7, 0, function () { combi(this); }, { ruta: [[0, 7.6], [0, 5.6]], vel: 0.18 });
      movil(anim, 'camina', -3, 4.85, 0, function () { mujerHoy(this, { blusa: PH.casas[0], pantalon: PH.mezclilla, mano: 'celular', piel: PH.piel[2], pelo: 'cola' }); }, { ruta: [[-3.0, 4.75], [-0.75, 4.75]], vel: 0.12, y: S });
      /* DE NOCHE: la enfermera llega a su turno nocturno en el centro de salud, alumbrándose con su lámpara */
      movil(anim, 'camina', 0, 7.4, 0, function () {
        mujerHoy(this, { escala: 1.12, ropa: 'filipina', brazos: 'frente', pelo: 'chongo', piel: PH.piel[0] });
        this.en(0.12, 0.38, 0.17, 0, function () { this.cilindro(0.018, 0.02, 0.07, 8, PH.herreria); });
      }, { ruta: [[0, 8.2], [0, 4.25], [-2.85, 4.25], [-2.85, -4.25], [-2.6, -4.45]], vel: 0.2, noche: true, farol: [0.12, 0.4, 0.22] });

      var ORDEN = A.map(function (q) { return q[0]; });
      anim.puntos.sort(function (a, b) { return ORDEN.indexOf(a.titulo) - ORDEN.indexOf(b.titulo); });
      K.soltar();
      return { alto: 3.25, ancho: 10.5, largo: 17.5, suelo: Y, telon: 'teotihuacan' };
    }

    var TEMAS = { salud: puebloSalud, comercio: puebloComercio, educacion: puebloEducacion, iglesia: puebloIglesia, actualidad: puebloActualidad };
    /* NOMBRES Y DIBUJITOS de cada mujer destacada en la vista de cerca: el nombre corto y bonito va en la
       lista y en la etiqueta sobre la maqueta; el título completo queda arriba de su ficha.
       "vista" = desde dónde se mira (para las que están dentro de un edificio) */
    var PUNTOS_BONITOS = {
      'La partera': { nombre: 'Parteras', corto: '', ico: 'bebe' },
      'La sobadora': { nombre: 'Sobadoras', corto: '', ico: 'manos' },
      'La huesera': { nombre: 'Hueseras', corto: '', ico: 'hueso' },
      'Las Pipinas': { nombre: 'Tienditas', corto: '', ico: 'tienda' },
      'La vendedora del tren': { nombre: 'Venta en el tren', corto: '', ico: 'tren' },
      'La tiendita en casa': { nombre: 'Venta desde el hogar', corto: '', ico: 'ventana' },
      'El trueque': { nombre: 'Intercambio por trueque', corto: '', ico: 'trueque' },
      'La marchanta del tianguis': { nombre: 'Comercio en el tianguis', corto: '', ico: 'toldo' },
      'La molinera': { nombre: 'Molienda en la vida cotidiana', corto: '', ico: 'molino' },
      'Aprender en casa': { nombre: 'La enseñanza en el hogar', corto: '', ico: 'casa' },
      'La maestra de secundaria': { nombre: 'El acceso de las mujeres a la educación secundaria', corto: '', ico: 'libro' },
      'La maestra de primaria': { nombre: 'Maestras de primaria', corto: '', ico: 'pizarron' },
      'La maestra de pueblo en pueblo': { nombre: 'Las maestras itinerantes o viajeras', corto: '', ico: 'camino' },
      'La catequista de la parroquia': { nombre: 'Catequistas', corto: '', ico: 'cruz' },
      'La catequesis en los hogares': { nombre: 'Catequesis en el hogar', corto: '', ico: 'casa' },
      'Las señoras del rosario': { nombre: 'Espiritualidad compartida', corto: '', ico: 'rosario' },
      'Las bancas de madera': { nombre: 'Cuidado de la parroquia', corto: '', ico: 'banca', vista: { el: 1.08, dist: 3.4, az: 0.45 } },
      /* Actualidad: el nombre es el título de cada área (AREAS_HOY) */
      'Mujeres en la salud': { nombre: 'Mujeres en la salud', corto: 'Salud', ico: 'estetoscopio' },
      'Emprendedoras y comerciantes': { nombre: 'Emprendedoras y comerciantes', corto: 'Comercio', ico: 'tienda' },
      'Docentes': { nombre: 'Docentes', corto: 'Educación', ico: 'pizarron' },
      'Líderes pastorales': { nombre: 'Líderes pastorales', corto: 'Iglesia', ico: 'comunidad' },
      'Presidentas, senadoras y legisladoras': { nombre: 'Presidentas, senadoras y legisladoras', corto: 'Política', ico: 'capitolio' },
      'Activistas': { nombre: 'Activistas', corto: 'Activismo', ico: 'megafono' },
      'Artistas': { nombre: 'Artistas', corto: 'Arte', ico: 'paleta' },
      'Promotoras culturales': { nombre: 'Promotoras culturales', corto: 'Cultura', ico: 'libro' },
      'Profesionistas': { nombre: 'Profesionistas', corto: 'Profesiones', ico: 'casco' },
      'Científicas e investigadoras': { nombre: 'Científicas e investigadoras', corto: 'Ciencia', ico: 'matraz' }
    };
    var ICO_PUNTO = {
      manos: '<path d="M8 13V6a1.5 1.5 0 0 1 3 0v6M11 11V4.5a1.5 1.5 0 0 1 3 0V11M14 11V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.5a5 5 0 0 1-4-2l-3-4a1.5 1.5 0 0 1 2.4-1.8L8 14"/>',
      bebe: '<circle cx="12" cy="7" r="3"/><path d="M7 21c0-5 2-9 5-9s5 4 5 9z"/>',
      hueso: '<path d="M8.5 8.5l7 7"/><circle cx="6.5" cy="8" r="1.8"/><circle cx="8" cy="6.5" r="1.8"/><circle cx="16" cy="17.5" r="1.8"/><circle cx="17.5" cy="16" r="1.8"/>',
      tienda: '<path d="M3 10l2-5h14l2 5z"/><path d="M5 10v10h14V10"/><path d="M10 20v-5h4v5"/>',
      tren: '<rect x="6" y="3" width="12" height="12" rx="2"/><path d="M6 9h12"/><circle cx="9" cy="12" r=".8"/><circle cx="15" cy="12" r=".8"/><path d="M8 18l-2 3M16 18l2 3"/>',
      ventana: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M12 4v16M4 12h16"/>',
      trueque: '<path d="M4 9h15l-3-3"/><path d="M20 15H5l3 3"/>',
      toldo: '<path d="M3 9l2-5h14l2 5z"/><path d="M5 9v11M19 9v11M8 15h8"/>',
      molino: '<path d="M7 3h10l-3 6h-4z"/><rect x="9" y="9" width="6" height="7" rx="1"/><path d="M15 12h4v-3M10 20h4"/>',
      casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
      libro: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
      pizarron: '<rect x="3" y="4" width="18" height="11" rx="1"/><path d="M7 8h5M7 11h8M8 20l2-5M16 20l-2-5"/>',
      camino: '<circle cx="6" cy="18.5" r="2"/><circle cx="18" cy="5.5" r="2"/><path d="M6 16.5V10a3 3 0 0 1 3-3h4M18 7.5V14a3 3 0 0 1-3 3h-4"/>',
      cruz: '<path d="M12 3v18M6.5 8.5h11"/>',
      puerta: '<path d="M6 21V8a6 6 0 0 1 12 0v13z"/><path d="M14.5 14h.01"/><path d="M3 21h18"/>',
      rosario: '<circle cx="12" cy="10" r="6" stroke-dasharray="1.5 2.2"/><path d="M12 16v5M10 19h4"/>',
      banca: '<path d="M4 7h16v4H4z"/><path d="M3 12h18M5 12v7M19 12v7M5 16h14"/>',
      estetoscopio: '<path d="M6 3v6a4 4 0 0 0 8 0V3"/><path d="M10 13v2a5 5 0 0 0 10 0v-2"/><circle cx="20" cy="11" r="2"/>',
      maletin: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
      birrete: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>',
      comunidad: '<circle cx="12" cy="7" r="3"/><circle cx="5" cy="10" r="2"/><circle cx="19" cy="10" r="2"/><path d="M7 20v-3a5 5 0 0 1 10 0v3M2 19v-2a3 3 0 0 1 3-3M22 19v-2a3 3 0 0 0-3-3"/>',
      capitolio: '<path d="M3 21h18M5 21V11M9.5 21V11M14.5 21V11M19 21V11M3 11h18L12 4z"/>',
      megafono: '<path d="M3 10v4h3l9 5V5L6 10z"/><path d="M18 9a4 4 0 0 1 0 6M7 14l1 5h2"/>',
      paleta: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-.9 2-2s-1-1.6-1-2.6 1-1.4 2-1.4h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
      casco: '<path d="M2 18h20"/><path d="M4.5 18a7.5 7.5 0 0 1 15 0"/><path d="M10 10.8V6h4v4.8"/>',
      matraz: '<path d="M9 3h6M10 3v6L4.6 18.8A1.5 1.5 0 0 0 5.9 21h12.2a1.5 1.5 0 0 0 1.3-2.2L14 9V3"/><path d="M7 15h10"/>'
    };
    function icoPunto(nombre) { var p = ICO_PUNTO[nombre]; return p ? '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>' : ''; }

    /* lo que dice cada maqueta en su aviso y en la vista de cerca */
    var TEXTOS = {
      actualidad: {
        aviso: 'para verla cobrar vida, girarla y conocer a las mujeres de Tecámac hoy en diez áreas: la salud, el comercio, la docencia, la vida parroquial, la política, el activismo, el arte, la promoción cultural, las profesiones y la ciencia.',
        lista: 'LAS MUJERES HOY', listaAria: 'Las mujeres de Tecámac hoy, en diez áreas', cuenta: 'Las diez áreas, hoy',
        enLista: 'En la lista están: Mujeres en la salud, Emprendedoras y comerciantes, Docentes, Líderes pastorales, Presidentas, senadoras y legisladoras, Activistas, Artistas, Promotoras culturales, Profesionistas y Científicas e investigadoras.',
        noche: { eti: 'DE NOCHE · EL TURNO NOCTURNO', titulo: 'La enfermera entra a su turno',
          texto: 'Ya anocheció en el pueblo. Se encienden los postes de la avenida y las ventanas de las casas. La enfermera llega con su lámpara al centro de salud para cubrir el turno de la noche: la atención no se detiene.',
          mira: [-2.7, 0.3, -4.6] }
      },
      salud: {
        aviso: 'para verla cobrar vida, girarla y conocer los oficios tradicionales de salud: la partería, la sobada y la huesería.',
        lista: 'SALUD', listaAria: 'Salud', cuenta: 'Salud',
        enLista: 'En la lista están: Sobadoras, Parteras y Hueseras.',
        noche: { eti: 'DE NOCHE · CAMINO A UN PARTO', titulo: 'La partera sale de noche',
          texto: 'Ya oscureció en el pueblo. El esposo llegó con su farol a buscar a la partera: hay un parto en una casa del otro lado del pueblo. Ella toma su maletín y su rebozo y sale con él por la calle, a la luz del farol; en las casas se ven los quinqués encendidos.',
          mira: [-0.6, 0.3, 1.4] }
      },
      iglesia: {
        aviso: 'para verla cobrar vida, girarla, asomarte dentro de la parroquia y conocer la participación de las mujeres en la vida parroquial: la catequesis, el rezo del rosario y el cuidado del templo.',
        lista: 'CATEQUISTAS', listaAria: 'Catequistas', cuenta: 'Catequistas',
        enLista: 'En la lista están: Catequistas, Catequesis en el hogar, Espiritualidad compartida y Cuidado de la parroquia.',
        noche: { eti: 'DE NOCHE · EL ROSARIO', titulo: 'El rosario de casa en casa',
          texto: 'Ya anocheció en el pueblo. Las señoras salen con su farol y sus velas a rezar el rosario a la siguiente casa, donde la Virgen peregrina las espera en su altar. En la parroquia arden las velas del altar.',
          mira: [-1.4, 0.3, 4.6] }
      },
      educacion: {
        aviso: 'para verla cobrar vida, girarla y conocer cómo se aprendía en el valle: en casa, con la maestra de secundaria, con la maestra de primaria en su salón y con las que iban de pueblo en pueblo.',
        lista: 'EDUCACIÓN', listaAria: 'Educación', cuenta: 'Educación',
        enLista: 'En la lista están: La enseñanza en el hogar, El acceso de las mujeres a la educación secundaria, Maestras de primaria y Las maestras itinerantes o viajeras.',
        noche: { eti: 'DE NOCHE · LA ESCUELA DE ADULTOS', titulo: 'La maestra va a la clase de noche',
          texto: 'Ya anocheció en el pueblo. La maestra sale con su farol y sus libros rumbo a la escuela: de noche aprenden a leer y a escribir los adultos que trabajan en el campo durante el día. En las casas se prenden los quinqués.',
          mira: [-0.8, 0.3, 0.6] }
      },
      comercio: {
        aviso: 'para verla cobrar vida, girarla y conocer el trabajo de las mujeres en el comercio: la tienda, la estación del ferrocarril, la venta en casa, el trueque, el tianguis y el molino.',
        lista: 'COMERCIO', listaAria: 'Comercio', cuenta: 'Comercio',
        enLista: 'En la lista están: Tienditas, Venta en el tren, Venta desde el hogar, Intercambio por trueque, Comercio en el tianguis y Molienda en la vida cotidiana.',
        noche: { eti: 'DE NOCHE · EL TREN DE LA NOCHE', titulo: 'La atolera sale a la estación',
          texto: 'Ya anocheció en el pueblo. En las tiendas se prenden los quinqués y la atolera sale con su farol y su olla de atole rumbo a la estación: el tren de la noche trae pasajeros con frío y con hambre, y ella los espera con atole y tamales calientes.',
          mira: [-2.0, 0.3, 3.6] }
      }
    };

    /* ---------- cédula (letrero de latón al pie de la maqueta) ---------- */
    function cedula(conf, sala) {
      var dig = S3D.MODO === 'digital', W = 1400, H = 360, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
      var c = cv.getContext('2d'), serif = FUENTES.serif, sans = FUENTES.sans;
      var g = c.createLinearGradient(0, 0, W, H);
      if (dig) { g.addColorStop(0, '#13233f'); g.addColorStop(1, '#070d1a'); }
      else { g.addColorStop(0, '#f2dc9e'); g.addColorStop(0.5, '#c99a48'); g.addColorStop(1, '#e4c37c'); }
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = dig ? '#38e6d4' : '#5e3d12'; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28);
      c.lineWidth = 2; c.strokeRect(30, 30, W - 60, H - 60);
      c.textAlign = 'center';
      var tinta = dig ? '#eef6fb' : '#2a1806', acento = dig ? '#38e6d4' : '#5e3d12';
      c.fillStyle = acento; c.font = '700 30px ' + sans; if ('letterSpacing' in c) c.letterSpacing = '7px';
      c.fillText(('Sala ' + numeroSala(sala.id) + ' · Pieza principal' + (limpiarTexto(conf.lugar) ? ' · ' + limpiarTexto(conf.lugar) : '')).toUpperCase(), W / 2, 92);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.fillStyle = tinta; c.font = '600 74px ' + serif;
      c.fillText(limpiarTexto(conf.titulo) || 'Maqueta', W / 2, 180, W - 120);
      c.fillStyle = dig ? '#a9bdd1' : '#4f3412'; c.font = 'italic 400 34px ' + serif;
      var texto = limpiarTexto(conf.texto) || '', pal = texto.split(' '), lin = [], act = '';
      pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > W - 200 && act) { lin.push(act); act = w; } else act = t; });
      if (act) lin.push(act);
      lin.slice(0, 2).forEach(function (t, i) { c.fillText(t, W / 2, 240 + i * 44); });
      var tex = new THREE.CanvasTexture(cv);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = 4;
      return { tex: tex, ratio: W / H };
    }

    /* ---------- dónde va: el empty y lo que hay debajo ---------- */
    /* el empty de la maqueta n.º "num" (1 = Punto_maqueta, 2 = Punto_maqueta2…) o el que diga "punto" en data.js */
    function buscarEmpty(obj3D, num, nombre) {
      var hallado = null, clave = nombre ? claveNombre(nombre) : '';
      if (clave && clave.indexOf('punto') !== 0) clave = 'punto' + clave;
      obj3D.traverse(function (n) {
        if (hallado || n.isMesh) return;
        var nom = claveNombre((n.userData && n.userData.name) || n.name || '');
        if (clave) { if (nom === clave) hallado = n; return; }
        if (nom.indexOf('puntomaqueta') !== 0) return;
        /* "Punto_maqueta" = 1, "Punto_maqueta2" = 2; y si se duplicó en Blender, "Punto_maqueta.001" = 2 */
        var cola = nom.slice(12), k = !cola ? 1 : cola.charAt(0) === '0' ? (parseInt(cola, 10) || 0) + 1 : parseInt(cola, 10) || 1;
        if (k === (num || 1)) hallado = n;
      });
      return hallado;
    }

    /* ======================================================================
       AVISO Y VISTA DE CERCA
       - El aviso es una notificación más de la sala: sale con mostrarAviso() (mismo diseño,
         cola de avisos y "Tiempo para leer los avisos") y trae su botón "Ver de cerca" (o la tecla Z),
         igual que el aviso "¿Te ayudamos a llegar?" trae el suyo.
       - La vista de cerca usa el mismo diseño que el plano en grande (clases .pl…): cabecera con
         sello, marco dorado (o aqua en Digital), tablero con la lista de sanadoras y boleto con la
         ficha. Así le llegan solos el modo Antiguo/Digital, el modo oscuro, las letras elegidas
         (OpenDyslexic, sin serifa, con serifa), los filtros de color, el contraste alto, el tamaño
         del cursor, "Quitar adornos" y los niveles de animación.
       - Con "Leer en voz alta" se anuncian el aviso y la ficha de cada sanadora.
       ====================================================================== */
    var ESTILO_VISTA = [
      /* lo poco que el plano no trae: el lienzo 3D, las etiquetas flotantes y el texto de la ficha */
      '.mq-cerca .pl__vista canvas{position:absolute;inset:0;width:100%;height:100%;transform:none}',
      '.mq-cerca .pl__vista{background:var(--tablero)}',
      '.mq-pines{position:absolute;inset:0;pointer-events:none;z-index:1}',
      '.mq-pin{position:absolute;left:0;top:0;pointer-events:auto;display:inline-flex;align-items:center;gap:6px;padding:5px 10px 5px 6px;border-radius:999px;border:2px solid var(--oro);background:var(--tablero);color:var(--tabTxt);font:700 12px/1 Inter,system-ui,sans-serif;white-space:nowrap;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.45)}',
      '.mq-pin::after{content:"";position:absolute;left:50%;bottom:-7px;width:10px;height:10px;background:var(--tablero);border-right:2px solid var(--oro);border-bottom:2px solid var(--oro);transform:translateX(-50%) rotate(45deg)}',
      '.mq-pin b{display:grid;place-items:center;width:18px;height:18px;border-radius:50%;background:var(--oro);color:var(--tablero);font:700 10px/1 "Courier Prime","Courier New",monospace}',
      '.mq-pin.is-activa{background:var(--oro2);color:#1d1209}.mq-pin.is-activa::after{background:var(--oro2)}',
      '.mq-cerca .pl__foto.mq-ico{display:grid;place-items:center}.mq-cerca .pl__foto.mq-ico svg{width:58%;height:58%}',
      '.mq-cerca .pl__dtxt b{white-space:normal;line-height:1.15}',
      '.mq-pin:focus-visible{outline:3px solid var(--oro2);outline-offset:2px}',
      /* los nombres se esconden mientras la maqueta se mueve y aparecen suaves cuando se queda quieta */
      '.mq-pines{transition:opacity .22s ease}',
      '.mq-pines.mq-pines--ocultos{opacity:0;visibility:hidden;transition:none}',
      '.mq-pin.es-compacto{padding:4px}.mq-pin.es-compacto span{display:none}',
      '.mq-pin.es-compacto:hover span,.mq-pin.es-compacto:focus-visible span{display:inline}',
      'html.a11y-anim-nada .mq-pines,html.a11y-anim-nada .mq-pines.mq-pines--ocultos{transition:none}',
      '.mq-cerca .pl__bcuerpo p{margin:6px 0 10px;font:500 13.5px/1.5 Inter,system-ui,sans-serif}',
      /* TABLERO DE LA MAQUETA: TODAS las personas de la lista se ven siempre (filas compactas) y la ficha
         ocupa solo el espacio que sobra; si su texto no cabe, se desliza DENTRO de la ficha, con un
         desvanecido abajo y el aviso "Desliza para leer más". La lista nunca queda tapada. */
      '.mq-cerca .pl__tablero{display:flex;flex-direction:column;min-height:0}',
      '.mq-cerca .pl__tcab{flex:0 0 auto;padding:10px 14px 8px}',
      '.mq-cerca .pl__cols{flex:0 0 auto;grid-template-columns:32px minmax(0,1fr) 26px 64px;gap:8px;padding:5px 14px}',
      '.mq-cerca .pl__filas{flex:0 1 auto;min-height:72px;max-height:none;padding:2px 8px 4px}',
      '.mq-cerca .pl__fila{grid-template-columns:32px minmax(0,1fr) 26px 64px;gap:8px;padding:4px 6px}',
      '.mq-cerca .pl__flap{height:27px;font-size:14px}',
      '.mq-cerca .pl__dest{gap:8px}.mq-cerca .pl__foto{width:27px;height:27px;font-size:11px}',
      '.mq-cerca .pl__dtxt{gap:1px}.mq-cerca .pl__dtxt b{font-size:13.5px}.mq-cerca .pl__dtxt small{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '.mq-cerca .pl__obr svg{width:16px;height:16px}.mq-cerca .pl__edo{padding:4px 6px;font-size:9px}',
      '.mq-cerca .pl__boleto{flex:1 1 0;min-height:150px;margin:8px 10px 10px;grid-template-columns:52px minmax(0,1fr);grid-template-rows:minmax(0,1fr);overflow:hidden}',
      '.mq-cerca .pl__boleto::before,.mq-cerca .pl__boleto::after{left:46px}',
      '.mq-cerca .pl__talon{padding:10px 2px}.mq-cerca .pl__talon b{font-size:19px}',
      '.mq-cerca .pl__bcuerpo{display:flex;flex-direction:column;min-height:0;padding:9px 12px 9px 14px}',
      '.mq-cerca .pl__bcuerpo small,.mq-cerca .pl__bcuerpo strong,.mq-cerca .pl__bfila{flex:0 0 auto}',
      '.mq-cerca .pl__bcuerpo p{flex:1 1 0;min-height:2.8em;overflow-y:auto;overscroll-behavior:contain;margin:5px -4px 7px 0;padding:0 10px 2px 0;line-height:1.55;text-wrap:pretty;scrollbar-width:thin;scrollbar-color:rgba(138,95,34,.55) transparent}',
      '.mq-cerca .pl__bcuerpo p::-webkit-scrollbar{width:6px}.mq-cerca .pl__bcuerpo p::-webkit-scrollbar-button{display:none;height:0}.mq-cerca .pl__bcuerpo p::-webkit-scrollbar-thumb{background:rgba(138,95,34,.5);border-radius:3px}.mq-cerca .pl__bcuerpo p::-webkit-scrollbar-track{background:transparent}',
      '.pl--d.mq-cerca .pl__bcuerpo p,.pl--d .mq-cerca .pl__bcuerpo p{scrollbar-color:rgba(12,111,105,.55) transparent}',
      '.mq-cerca .pl__bcuerpo p.mq-mas{-webkit-mask-image:linear-gradient(180deg,#000 calc(100% - 2.2em),transparent);mask-image:linear-gradient(180deg,#000 calc(100% - 2.2em),transparent)}',
      '.mq-cerca .pl__bcuerpo p:focus-visible{outline:2px solid #8a5f22;outline-offset:3px;border-radius:3px}',
      '.mq-cerca .pl__bfila{padding-top:7px;border-top:1px dashed rgba(44,32,19,.22)}',
      '.mq-cerca .mq-leer{display:none;font:700 10px/1 "Courier Prime","Courier New",monospace;letter-spacing:.12em;color:#8a5f22;white-space:nowrap}',
      '.mq-cerca .pl__boleto.con-mas .mq-leer{display:inline}.mq-cerca .pl__boleto.con-mas .pl__bfila>span:not(.mq-leer){display:none}',
      'html.a11y-sin-adornos .mq-cerca .pl__bcuerpo p.mq-mas{-webkit-mask-image:none;mask-image:none}',
      /* modo Digital: los detalles nuevos de la ficha en aqua oscuro, como el resto de la ficha */
      '.pl--d.mq-cerca .mq-leer{color:#0c6f69}.pl--d.mq-cerca .pl__bcuerpo p:focus-visible{outline-color:#0c6f69}.pl--d.mq-cerca .pl__bfila{border-top-color:rgba(10,20,39,.22)}',
      '.pl--d.mq-cerca .pl__bcuerpo p::-webkit-scrollbar-thumb{background:rgba(12,111,105,.5)}',
      /* pantallas bajitas: se quitan los encabezados de columnas y luego la línea chica de cada persona */
      '@media (max-height:780px){.mq-cerca .pl__cols{display:none}.mq-cerca .pl__tcab{padding:8px 14px 6px}}',
      '@media (max-height:640px){.mq-cerca .pl__dtxt small{display:none}.mq-cerca .pl__fila{padding:3px 6px}.mq-cerca .pl__flap{height:23px;font-size:12px}.mq-cerca .pl__foto{width:23px;height:23px}.mq-cerca .pl__boleto{min-height:120px}}',
      '.mq-cerca .pl__bcuerpo strong{white-space:normal}',
      '.mq-cerca .pl__b[aria-pressed="true"]{background:var(--oro2);color:#1d1209}',
      '.mq-cerca .pl__fila .pl__obr svg{margin:0 auto;color:var(--oro2)}',
      'html.a11y-contraste-alto .mq-pin{border-width:3px;box-shadow:none}',
      'html.a11y-contraste-alto .mq-cerca .pl__bcuerpo p{font-weight:600}',
      'html.a11y-espaciado .mq-cerca .pl__bcuerpo p{line-height:1.9;letter-spacing:.03em;word-spacing:.14em}',
      'html.a11y-resaltado .mq-cerca .pl__bcuerpo p{background:color-mix(in srgb,var(--oro) 14%,transparent);padding:4px 6px;border-radius:4px}',
      'html:is(.a11y-zoom,.a11y-texto-2,.a11y-texto-3) .mq-cerca .pl__bcuerpo p{font-size:15.5px}',
      'html:is(.a11y-zoom,.a11y-texto-2,.a11y-texto-3) .mq-pin{font-size:14px}',
      'html.a11y-sin-adornos .mq-pin{box-shadow:none}',
      /* LISTA LARGA (más de 5): la lista ocupa a lo más la mitad del tablero y se desliza; la ficha nunca baja de
         unas cinco líneas de texto, así la descripción se lee cómoda aunque haya muchas categorías */
      '.mq-cerca .pl__tablero.mq-larga .pl__filas{flex:1 1 0;min-height:96px;max-height:46%;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}',
      '.mq-cerca .pl__tablero.mq-larga .pl__fila{padding:3px 6px}.mq-cerca .pl__tablero.mq-larga .pl__flap{height:24px;font-size:13px}.mq-cerca .pl__tablero.mq-larga .pl__foto{width:24px;height:24px}',
      '.mq-cerca .pl__tablero.mq-larga .pl__dtxt small{display:none}',
      '.mq-cerca .pl__tablero.mq-larga .pl__boleto{flex:1.4 1 0;min-height:clamp(170px,52%,320px)}',
      '.mq-cerca .pl__tablero.mq-larga .pl__bcuerpo p{min-height:5.2em}',
      '@media (max-height:640px){.mq-cerca .pl__tablero.mq-larga .pl__boleto{min-height:150px}.mq-cerca .pl__tablero.mq-larga .pl__bcuerpo p{min-height:3.2em}}',
      '@media (max-height:520px){.mq-cerca .pl__boleto{display:grid}}'
    ].join('\n');

    var ICO_MQ = {
      luna: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/></svg>',
      sol: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      lupa: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M15.5 15.5 21 21M10.5 7.5v6M7.5 10.5h6" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
      menos: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
      mas: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>',
      todo: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>',
      girar: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v4.5h-4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      cerrar: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>',
      flecha: '<svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      ojo: '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="3" fill="currentColor"/></svg>'
    };

    /* menos movimiento: el ajuste "Animaciones" del sitio (pocas o nada) o el del sistema */
    function maquetaQuieta() {
      var h = document.documentElement;
      if (h.classList.contains('a11y-anim-max')) return false;
      return pocoMovimiento() || h.classList.contains('a11y-anim-nada') || h.classList.contains('a11y-anim-pocas') ||
        !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches && !h.getAttribute('data-animaciones'));
    }
    function hablar(texto) {
      try { if (S3D.A11Y && S3D.A11Y.audio && typeof Voz !== 'undefined' && Voz && Voz.anunciar) Voz.anunciar(texto); } catch (e) {}
    }

    function vistaDeCerca(ent, raiz, conf, sala, medidas, anim) {
      if (!document.getElementById('mq-estilos')) {
        var st = document.createElement('style'); st.id = 'mq-estilos'; st.textContent = ESTILO_VISTA; document.head.appendChild(st);
      }
      ICONOS_AVISO.lupa = ICO_MQ.lupa; ETIQUETAS_AVISO.lupa = 'Maqueta';
      var titulo = limpiarTexto(conf.titulo) || 'Maqueta', nSala = numeroSala(sala.id), TX = anim.textos || TEXTOS.salud, idTit = 'mq-tit-' + (ent.id || 'maqueta');
      var el = function (tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

      /* ---------- el aviso (una notificación más de la sala) ---------- */
      var cerca = false, abierta = false, ultimoAviso = -1e9, centro = new THREE.Vector3(), jugador = document.getElementById('player');
      var radio = Math.max(medidas.ancho, medidas.largo) * raiz.scale.x / 2 + 3.2;
      function ponerBoton() {
        var aviso = document.querySelector('.mm-aviso'), txt = aviso && aviso.querySelector('.mm-aviso__txt');
        if (!txt) return;
        aviso.classList.add('es-maqueta');
        var b = document.createElement('button'); b.type = 'button'; b.className = 'mm-aviso__accion';
        b.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">' + ICO_MQ.lupa + '</svg><span>Ver de cerca</span>' + (ESTA_TACTIL ? '' : '<kbd>Z</kbd>');
        b.addEventListener('mousedown', function (e) { e.stopPropagation(); });
        b.addEventListener('click', function (e) { e.stopPropagation(); aviso.classList.remove('is-visible'); abrir(); });
        txt.appendChild(b);
        var limpiar = new MutationObserver(function () { if (!aviso.contains(b)) { aviso.classList.remove('es-maqueta'); limpiar.disconnect(); } });
        limpiar.observe(aviso, { childList: true });
      }
      function avisar() {
        ultimoAviso = performance.now();
        mostrarAviso((ESTA_TACTIL ? 'Toca la maqueta o «Ver de cerca»' : 'Haz clic en la maqueta, pulsa Z o «Ver de cerca»') + ' ' + TX.aviso, 9000,
          { titulo: titulo, icono: 'lupa', etiqueta: 'Pieza principal · Sala ' + nSala, post: ponerBoton });
        hablar('Maqueta: ' + titulo + '. Pulsa Z para verla de cerca.');
      }
      function revisar() {
        if (abierta || !jugador || !jugador.object3D) return;
        raiz.getWorldPosition(centro);
        var p = jugador.object3D.position, dx = p.x - centro.x, dz = p.z - centro.z;
        var ahora = Math.sqrt(dx * dx + dz * dz) < radio;
        if (ahora === cerca) return;
        cerca = ahora;
        if (cerca && !Museo.abierto && !Museo.enPortada && performance.now() - ultimoAviso > 25000) avisar();
        if (!cerca && document.querySelector('.mm-aviso.es-maqueta.is-visible')) Notif.quitar('aviso');
      }
      setInterval(revisar, 300);

      /* ABRIR CON UN TOQUE (o un clic): tocar la maqueta abre «Ver de cerca», en teléfono y en computadora.
         Antes en teléfono solo se podía con el botón del aviso, que sale una vez al acercarte; si se perdía,
         no había cómo abrirla. Un toque corto y quieto cuenta; arrastrar para girar la vista no. */
      (function abrirAlTocar() {
        var esc = document.querySelector('a-scene'), rayoT = null, caja = new THREE.Box3(), toque = null, ndc = new THREE.Vector2();
        function tocaLaMaqueta(cx, cy) {
          if (abierta || Museo.abierto || Museo.enPortada || !esc || !esc.camera || !esc.canvas || !raiz.parent) return false;
          var r = esc.canvas.getBoundingClientRect();
          if (document.pointerLockElement) ndc.set(0, 0);                  /* mouse capturado: lo que está en la mira */
          else ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
          rayoT = rayoT || new THREE.Raycaster();
          rayoT.setFromCamera(ndc, esc.camera);
          caja.setFromObject(raiz);
          if (caja.isEmpty()) return false;
          var punto = rayoT.ray.intersectBox(caja, new THREE.Vector3());
          if (!punto) return false;
          var dist = punto.distanceTo(rayoT.ray.origin);
          return dist < Math.max(14, radio * 2);                           /* no desde la otra punta de la sala */
        }
        function intentar(cx, cy) {
          if (!tocaLaMaqueta(cx, cy)) return;
          var av = document.querySelector('.mm-aviso.es-maqueta.is-visible'); if (av) av.classList.remove('is-visible');
          abrir();
        }
        function enganchar() {
          if (!esc) esc = document.querySelector('a-scene');
          var cv = esc && esc.canvas;
          if (!cv) { setTimeout(enganchar, 500); return; }
          cv.addEventListener('touchstart', function (e) {
            if (e.touches.length !== 1) { toque = null; return; }
            var t = e.touches[0]; toque = { x: t.clientX, y: t.clientY, t: performance.now() };
          }, { passive: true });
          cv.addEventListener('touchmove', function (e) {
            if (!toque) return; var t = e.touches[0];
            if (Math.hypot(t.clientX - toque.x, t.clientY - toque.y) > 12) toque = null;   /* está girando la vista */
          }, { passive: true });
          cv.addEventListener('touchend', function (e) {
            if (!toque || performance.now() - toque.t > 450) { toque = null; return; }
            var t = e.changedTouches[0], x = t.clientX, y = t.clientY; toque = null;
            intentar(x, y);
          }, { passive: true });
          /* computadora: clic sin arrastrar */
          var abajo = null;
          cv.addEventListener('mousedown', function (e) { abajo = { x: e.clientX, y: e.clientY, t: performance.now() }; });
          cv.addEventListener('mouseup', function (e) {
            if (!abajo || ESTA_TACTIL) { abajo = null; return; }
            var quieto = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 6 && performance.now() - abajo.t < 450; abajo = null;
            if (quieto) intentar(e.clientX, e.clientY);
          });
        }
        enganchar();
      })();
      document.addEventListener('keydown', function (e) {
        if (e.code !== 'KeyZ' || abierta || !cerca || Museo.abierto || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        e.preventDefault(); abrir();
      });

      /* ---------- la vista de cerca (diseño del plano en grande) ---------- */
      var capa, cuerpoEl, vistaEl, lienzo, pinesEl, render, escenaZ, camara, cuadro = 0, previo = null, foco = null, quietos = false;
      var pines = [], filas = [], bGirar, boleto = {}, actual = null;
      var conTelon = !!medidas.__telon, AZ_MAX = 1.7, sentidoGiro = 1;
      function envolverAz(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
      var orb = { az: 0.7, el: 0.62, dist: 15, obj: new THREE.Vector3(0, 0.3, 0) }, meta = { az: 0.7, el: 0.62, dist: 15, obj: new THREE.Vector3(0, 0.3, 0) };
      var giraSolo = false, tmp = new THREE.Vector3(), pinesOcultos = true, ultimoMov = 0;
      function esconderPines() { pinesOcultos = true; ultimoMov = performance.now(); if (pinesEl) pinesEl.classList.add('mq-pines--ocultos'); }   /* al instante, sin esperar al siguiente cuadro */
      var noche = false, bNoche = null, hemiZ = null, solZ = null, estrellas = null, lucesZ = [], farolZ = null;
      function modo() { var h = document.documentElement; return h.getAttribute('data-mode') === 'digital' || h.classList.contains('a11y-dark') ? 'd' : 'a'; }

      function construir() {
        capa = el('div', 'pl mq-cerca');
        capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-labelledby', idTit);
        var caja = el('div', 'pl__caja'); capa.appendChild(caja);
        /* cabecera */
        var cab = el('header', 'pl__cab'); caja.appendChild(cab);
        var sello = el('div', 'pl__sello'); sello.setAttribute('aria-hidden', 'true'); sello.appendChild(el('small', '', 'SALA')); sello.appendChild(el('b', '', nSala)); cab.appendChild(sello);
        var tit = el('div', 'pl__tit');
        tit.appendChild(el('p', 'pl__eyebrow', 'Maqueta' + (limpiarTexto(conf.lugar) ? ' · ' + limpiarTexto(conf.lugar) : '')));
        var h = el('h2', 'pl__nombre', titulo); h.id = idTit; tit.appendChild(h);
        tit.appendChild(el('p', 'pl__sub', 'Vista de cerca · Museo Digital'));
        cab.appendChild(tit);
        var bCerrar = el('button', 'pl__x'); bCerrar.type = 'button'; bCerrar.setAttribute('aria-label', 'Cerrar la vista de cerca'); bCerrar.innerHTML = ICO_MQ.cerrar; cab.appendChild(bCerrar);
        bCerrar.addEventListener('click', cerrar);
        /* pestañas (solo en teléfono, como el plano) */
        var tabs = el('div', 'pl__tabs'); tabs.setAttribute('role', 'tablist'); caja.appendChild(tabs);
        var tMaq = el('button', 'pl__tab', 'MAQUETA'), tSan = el('button', 'pl__tab', TX.lista);
        [tMaq, tSan].forEach(function (t, i) {
          t.type = 'button'; t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', i === 0 ? 'true' : 'false'); tabs.appendChild(t);
          t.addEventListener('click', function () { verPestana(i === 0 ? 'plano' : 'salidas'); });
        });
        function verPestana(v) { cuerpoEl.setAttribute('data-ver', v); tMaq.setAttribute('aria-selected', v === 'plano'); tSan.setAttribute('aria-selected', v === 'salidas'); if (v === 'plano') requestAnimationFrame(tamano); }
        capa.__verPestana = verPestana;
        /* cuerpo: la maqueta en su marco y el tablero de sanadoras */
        cuerpoEl = el('div', 'pl__cuerpo'); cuerpoEl.setAttribute('data-ver', 'plano'); caja.appendChild(cuerpoEl);
        var pieza = el('section', 'pl__pieza'); pieza.setAttribute('aria-label', 'Maqueta en 3D'); cuerpoEl.appendChild(pieza);
        var marco = el('div', 'pl__marco'); pieza.appendChild(marco);
        vistaEl = el('div', 'pl__vista'); marco.appendChild(vistaEl);
        lienzo = el('canvas'); lienzo.setAttribute('role', 'img');
        lienzo.setAttribute('aria-label', 'Maqueta en 3D: ' + (limpiarTexto(conf.texto) || titulo) + ' Arrastra para girarla; rueda, pellizco o los botones para acercarte.');
        vistaEl.appendChild(lienzo);
        pinesEl = el('div', 'mq-pines'); vistaEl.appendChild(pinesEl);
        var herr = el('div', 'pl__herr'); marco.appendChild(herr);
        function boton(ico, etiqueta, accion) { var b = el('button', 'pl__b'); b.type = 'button'; b.innerHTML = ico; b.setAttribute('aria-label', etiqueta); b.title = etiqueta; b.addEventListener('click', accion); herr.appendChild(b); return b; }
        boton(ICO_MQ.mas, 'Acercar', function () { meta.dist = Math.max(2.2, meta.dist * 0.72); });
        boton(ICO_MQ.menos, 'Alejar', function () { meta.dist = Math.min(28, meta.dist / 0.72); });
        boton(ICO_MQ.todo, 'Ver todo el pueblo', function () { irA(null); });
        bGirar = boton(ICO_MQ.girar, 'Girar sola', function () { giraSolo = !giraSolo; bGirar.setAttribute('aria-pressed', giraSolo); });
        if (ent.__noche) {
          bNoche = boton(ICO_MQ.luna, 'Noche en el pueblo (N)', function () { ponerNoche(!noche); });
          bNoche.setAttribute('aria-pressed', 'false');
        }
        var cartela = el('p', 'pl__cartela');
        cartela.appendChild(el('b', '', 'Maqueta del pueblo'));
        cartela.appendChild(el('span', '', 'Sala ' + nSala + ' · Museo Digital'));
        cartela.appendChild(el('i', '', ESTA_TACTIL ? 'Arrastra para girar · pellizca para acercar · toca a una de ellas · luna = noche' : 'Arrastra para girar · rueda para acercar · flechas y + / − · N = noche'));
        pieza.appendChild(cartela);
        /* tablero: las sanadoras como "salidas" */
        var tab = el('aside', 'pl__tablero'); tab.setAttribute('aria-label', TX.listaAria); cuerpoEl.appendChild(tab);
        if (anim.puntos.length > 5) tab.classList.add('mq-larga');   /* lista larga: la ficha conserva su espacio y la lista se desliza */
        var tcab = el('div', 'pl__tcab'); tcab.appendChild(el('span', 'pl__foco')); tcab.appendChild(el('b', '', TX.lista));
        var tsub = el('small'); tsub.innerHTML = 'QUIÉN ERA<br>Y QUÉ HACÍA'; tcab.appendChild(tsub); tab.appendChild(tcab);
        var cols = el('div', 'pl__cols'); cols.setAttribute('aria-hidden', 'true');
        ['Nº', 'QUIÉN', 'VER', 'ESTADO'].forEach(function (t, i) { var s = el('span', '', t); if (i === 3) s.style.textAlign = 'right'; cols.appendChild(s); });
        tab.appendChild(cols);
        var lista = el('ol', 'pl__filas'); tab.appendChild(lista);
        anim.puntos.forEach(function (q, k) {
          var li = el('li'); li.style.setProperty('--i', k);
          var b = el('button', 'pl__fila'); b.type = 'button';
          b.setAttribute('aria-label', q.nombre + ': ver en la maqueta y leer su ficha');
          b.appendChild(el('span', 'pl__flap', (k < 9 ? '0' : '') + (k + 1)));
          var dest = el('span', 'pl__dest'), foto = el('span', 'pl__foto');
          if (q.ico && ICO_PUNTO[q.ico]) { foto.innerHTML = icoPunto(q.ico); foto.classList.add('mq-ico'); }
          else foto.textContent = q.nombre.replace(/^(la|las|el|los)\s+/i, '').charAt(0).toUpperCase();
          dest.appendChild(foto);
          var dt = el('span', 'pl__dtxt'); dt.appendChild(el('b', '', q.nombre)); dt.title = q.nombre; if (q.corto) dt.appendChild(el('small', '', q.corto));   /* sin subtítulo: solo el nombre */ dest.appendChild(dt); b.appendChild(dest);
          var ob = el('span', 'pl__obr'); ob.innerHTML = ICO_MQ.ojo; b.appendChild(ob);
          b.appendChild(el('span', 'pl__edo', 'VER'));
          b.addEventListener('click', function () { irA(k); if (cuerpoEl.getAttribute('data-ver') === 'salidas') verPestana('plano'); });
          li.appendChild(b); lista.appendChild(li); filas.push(b);
          var pin = el('button', 'mq-pin'); pin.type = 'button'; pin.setAttribute('aria-label', q.nombre);
          pin.innerHTML = '<b>' + (k + 1) + '</b><span></span>'; pin.querySelector('span').textContent = q.nombre;
          pin.addEventListener('click', function () { irA(k); });
          pinesEl.appendChild(pin); pines.push(pin);
        });
        /* boleto: la ficha de quien elijas */
        var bol = el('div', 'pl__boleto'); bol.setAttribute('aria-live', 'polite'); tab.appendChild(bol);
        var talon = el('div', 'pl__talon'); talon.setAttribute('aria-hidden', 'true');
        boleto.num = el('b', '', '—'); talon.appendChild(el('small', '', 'FICHA')); talon.appendChild(boleto.num); talon.appendChild(boleto.em = el('em', '', 'SALA ' + nSala)); bol.appendChild(talon);
        var bc = el('div', 'pl__bcuerpo'); bol.appendChild(bc);
        bc.appendChild(boleto.eti = el('small', '', 'TODO EL PUEBLO'));
        bc.appendChild(boleto.nom = el('strong', '', titulo));
        bc.appendChild(boleto.txt = el('p', '', limpiarTexto(conf.texto) || ''));
        boleto.txt.style.whiteSpace = 'pre-line';   /* dic. 2026: respeta los párrafos (\n\n) de una ficha larga, como la de Promotoras culturales */
        var bfila = el('div', 'pl__bfila'); boleto.cuenta = el('span', '', TX.cuenta); bfila.appendChild(boleto.cuenta);
        var bSig = el('button', 'pl__ir'); bSig.type = 'button'; bSig.innerHTML = '<span>Siguiente</span>' + ICO_MQ.flecha;
        bSig.addEventListener('click', function () { irA(actual == null ? 0 : (actual + 1) % anim.puntos.length); });
        boleto.caja = bol; boleto.txt.addEventListener('scroll', function () { revisarTexto(false); }, { passive: true });
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { revisarTexto(false); });   /* con la letra ya cargada, el texto puede medir distinto */
        bfila.appendChild(bSig); bc.appendChild(bfila);
        boleto.leer = el('span', 'mq-leer', 'DESLIZA PARA LEER MÁS ↓'); boleto.leer.setAttribute('aria-hidden', 'true'); bfila.insertBefore(boleto.leer, bSig);   /* va antes de "Siguiente" (ya está en la fila) */
        /* girar arrastrando, acercar con rueda o pellizco (como el plano) */
        var punteros = {}, pinza = 0;
        vistaEl.addEventListener('pointerdown', function (e) {
          if (e.target.closest('.mq-pin')) return;
          punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
          try { vistaEl.setPointerCapture(e.pointerId); } catch (er) {}
          vistaEl.classList.add('arrastra'); giraSolo = false; bGirar.setAttribute('aria-pressed', 'false'); esconderPines();
          var ids = Object.keys(punteros); if (ids.length === 2) { var a = punteros[ids[0]], c = punteros[ids[1]]; pinza = Math.hypot(a.x - c.x, a.y - c.y); }
        });
        vistaEl.addEventListener('pointermove', function (e) {
          var p = punteros[e.pointerId]; if (!p) return;
          var ids = Object.keys(punteros);
          if (ids.length === 2) {
            punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
            var a = punteros[ids[0]], c = punteros[ids[1]], d = Math.hypot(a.x - c.x, a.y - c.y);
            if (pinza) meta.dist = Math.min(28, Math.max(2.2, meta.dist * pinza / Math.max(1, d)));
            pinza = d; return;
          }
          meta.az -= (e.clientX - p.x) * 0.008; meta.el = Math.min(1.45, Math.max(0.12, meta.el + (e.clientY - p.y) * 0.006));
          p.x = e.clientX; p.y = e.clientY;
        });
        function soltar(e) { delete punteros[e.pointerId]; pinza = 0; if (!Object.keys(punteros).length) vistaEl.classList.remove('arrastra'); }
        vistaEl.addEventListener('pointerup', soltar); vistaEl.addEventListener('pointercancel', soltar);
        vistaEl.addEventListener('wheel', function (e) { e.preventDefault(); esconderPines(); meta.dist = Math.min(28, Math.max(2.2, meta.dist * (e.deltaY < 0 ? 1 / 1.15 : 1.15))); }, { passive: false });
        capa.style.display = 'none';
        document.body.appendChild(capa);
      }

      /* DÍA Y NOCHE: el pueblo se oscurece, se encienden ventanas, fogones y veladoras, y el esposo
         llega con su farol por la partera, que sale rumbo a un parto */
      var TXT_NOCHE = TX.noche.texto;
      function ponerNoche(on, callado) {
        noche = !!on;
        try { ent.__noche(noche); } catch (e) {}
        if (hemiZ) { hemiZ.intensity = noche ? 0.32 : 2.2; hemiZ.color.set(noche ? 0x6f86c8 : 0xfff1dc); hemiZ.groundColor.set(noche ? 0x0e1220 : 0x4a3a28); }
        if (solZ) { solZ.intensity = noche ? 0.45 : 2.4; solZ.color.set(noche ? 0xa9bcff : 0xffffff); }
        if (estrellas) estrellas.visible = noche;
        lucesZ.forEach(function (l) { l.intensity = noche ? l.userData.fuerza : 0; });
        if (escenaZ) escenaZ.background = new THREE.Color(noche ? 0x070b16 : (modo() === 'd' ? 0x0a1427 : 0xf7f0dc));
        if (bNoche) {
          bNoche.setAttribute('aria-pressed', noche ? 'true' : 'false');
          bNoche.innerHTML = noche ? ICO_MQ.sol : ICO_MQ.luna;
          bNoche.setAttribute('aria-label', noche ? 'Volver al día (N)' : 'Noche en el pueblo (N)'); bNoche.title = bNoche.getAttribute('aria-label');
        }
        if (capa) capa.classList.toggle('es-noche', noche);
        if (actual == null && boleto.nom) {
          boleto.eti.textContent = noche ? TX.noche.eti : 'TODO EL PUEBLO';
          boleto.nom.textContent = noche ? TX.noche.titulo : titulo;
          boleto.txt.textContent = noche ? TXT_NOCHE : (limpiarTexto(conf.texto) || ''); revisarTexto(true);
        }
        if (noche && !quietos) { meta.obj.set(TX.noche.mira[0], TX.noche.mira[1], TX.noche.mira[2]); meta.dist = 9; meta.el = 0.5; }     /* se acerca a la calle por donde van */
        if (!callado) hablar(noche ? 'Noche en el pueblo. ' + TXT_NOCHE : 'De día otra vez en el pueblo.');
      }

      function irA(k) {
        esconderPines();
        actual = k;
        filas.forEach(function (b, i) { b.classList.toggle('is-activa', i === k); b.classList.toggle('es-sigue', i === k); b.querySelector('.pl__edo').textContent = i === k ? 'AQUÍ' : 'VER'; });
        if (k != null && filas[k]) { var lf = filas[k].closest('.pl__filas') || filas[k].parentNode, fr = filas[k];   /* la elegida siempre a la vista en la lista */
          var arriba = fr.offsetTop - lf.offsetTop, abajo = arriba + fr.offsetHeight;
          if (arriba < lf.scrollTop) lf.scrollTop = arriba - 4; else if (abajo > lf.scrollTop + lf.clientHeight) lf.scrollTop = abajo - lf.clientHeight + 4; }
        pines.forEach(function (p, i) { p.classList.toggle('is-activa', i === k); });
        if (k == null) {
          meta.obj.set(0, 0.3, 0); meta.dist = 15; meta.el = 0.62;
          boleto.num.textContent = '—'; boleto.eti.textContent = 'TODO EL PUEBLO'; boleto.nom.textContent = titulo; boleto.txt.textContent = limpiarTexto(conf.texto) || ''; glosarioEn(boleto.txt); revisarTexto(true);
          return;
        }
        var q = anim.puntos[k];
        meta.obj.set(q.x, medidas.suelo + 0.35, q.z); meta.dist = 2.6; meta.el = 0.42;
        if (q.vista) { meta.el = q.vista.el; meta.dist = q.vista.dist; if (q.vista.az != null) meta.az = q.vista.az; }   /* adentro de un edificio: desde arriba */
        else if (conTelon) meta.az = Math.max(-AZ_MAX, Math.min(AZ_MAX, envolverAz(meta.az)));
        giraSolo = false; if (bGirar) bGirar.setAttribute('aria-pressed', 'false');
        boleto.num.textContent = (k < 9 ? '0' : '') + (k + 1);
        boleto.eti.textContent = ((limpiarTexto(conf.lugar) ? limpiarTexto(conf.lugar) + ' · ' : '') + (q.corto || 'Valle de Teotihuacán')).toUpperCase();
        boleto.nom.textContent = q.nombre; boleto.txt.textContent = q.texto; glosarioEn(boleto.txt); revisarTexto(true);
        hablar(q.nombre + (q.corto ? ', ' + q.corto : '') + '. ' + q.texto);
      }

      /* palabras del glosario (data.js → glosario) en la ficha de la vista de cerca: se tocan y dan su definición */
      function glosarioEn(p) { try { if (S3D.Conexiones && S3D.Conexiones.glosario) S3D.Conexiones.glosario(p); } catch (e) {} }

      /* ¿El texto de la ficha cabe? Si no, se puede deslizar (con el teclado también: recibe el foco)
         y se ve el desvanecido abajo hasta llegar al final. Al cambiar de persona vuelve al inicio. */
      function revisarTexto(alInicio) {
        var p = boleto.txt; if (!p) return;
        if (alInicio) p.scrollTop = 0;
        var sobra = p.scrollHeight - p.clientHeight > 2;
        if (sobra) { p.tabIndex = 0; p.setAttribute('aria-label', 'Texto de la ficha (se puede desplazar)'); }
        else { p.removeAttribute('tabindex'); p.removeAttribute('aria-label'); }
        p.classList.toggle('mq-mas', sobra && p.scrollTop + p.clientHeight < p.scrollHeight - 4);
        if (boleto.caja) boleto.caja.classList.toggle('con-mas', sobra && p.scrollTop < 8);
      }

      function tamano() {
        if (!render || !lienzo.parentNode) return;
        esconderPines();                                                  /* cambió el tamaño: se vuelven a acomodar los nombres */
        revisarTexto(false);
        var r = vistaEl.getBoundingClientRect(); if (!r.width || !r.height) return;
        render.setSize(r.width, r.height, false);
        camara.aspect = r.width / r.height; camara.updateProjectionMatrix();
      }

      function dibujar() {
        if (!abierta) return;
        cuadro = requestAnimationFrame(dibujar);
        if (giraSolo && !quietos) {
          meta.az += 0.0025 * sentidoGiro;
          if (conTelon && Math.abs(meta.az) > AZ_MAX - 0.1) sentidoGiro = meta.az > 0 ? -1 : 1;   /* con telón va y viene, siempre de frente */
        }
        if (conTelon) meta.az = Math.max(-AZ_MAX, Math.min(AZ_MAX, meta.az));
        var k = quietos ? 1 : 0.12;                        /* sin animaciones: la cámara salta, no vuela */
        orb.az += (meta.az - orb.az) * k; orb.el += (meta.el - orb.el) * k; orb.dist += (meta.dist - orb.dist) * k; orb.obj.lerp(meta.obj, k);
        var ce = Math.cos(orb.el);
        camara.position.set(orb.obj.x + orb.dist * ce * Math.sin(orb.az), orb.obj.y + orb.dist * Math.sin(orb.el), orb.obj.z + orb.dist * ce * Math.cos(orb.az));
        camara.lookAt(orb.obj);
        if (ent.__vida) ent.__vida(performance.now(), true);    /* la sala está en pausa: la maqueta se anima desde aquí */
        if (noche && farolZ && ent.__farol) { var fp = ent.__farol(); if (fp) farolZ.position.copy(fp); }
        render.render(escenaZ, camara);
        /* NOMBRES SOBRE LA MAQUETA: mientras se mueve (girar, arrastrar, acercar, ir a otra mujer) se esconden;
           cuando se queda quieta un momento vuelven a salir, acomodados para que no se encimen */
        var mueve = giraSolo || vistaEl.classList.contains('arrastra') ||
          Math.abs(meta.az - orb.az) + Math.abs(meta.el - orb.el) > 0.002 || Math.abs(meta.dist - orb.dist) > orb.dist * 0.002 || orb.obj.distanceTo(meta.obj) > 0.004;
        var ahora = performance.now();
        if (mueve) { if (!pinesOcultos || !pinesEl.classList.contains('mq-pines--ocultos')) esconderPines(); ultimoMov = ahora; return; }
        if (!pinesOcultos || ahora - ultimoMov < 260) return;
        pinesOcultos = false;
        var r = vistaEl.getBoundingClientRect(), puestos = [];
        anim.puntos.map(function (q, i) {
          tmp.set(q.x, medidas.suelo + q.y + 0.35, q.z).project(camara);
          return { i: i, x: (tmp.x + 1) / 2 * r.width, y: (1 - tmp.y) / 2 * r.height, z: tmp.z, vis: tmp.z < 1 && Math.abs(tmp.x) < 1.05 && Math.abs(tmp.y) < 1.05 };
        }).sort(function (a, b) { return (a.i === actual ? -1 : b.i === actual ? 1 : 0) || a.z - b.z; })   /* primero la elegida y luego las de adelante */
          .forEach(function (o) {
            var pin = pines[o.i];
            pin.style.display = o.vis ? '' : 'none';
            if (!o.vis) return;
            pin.style.transform = 'translate(' + o.x + 'px,' + o.y + 'px) translate(-50%,calc(-100% - 8px))';
            pin.classList.remove('es-compacto');
            var w = pin.offsetWidth || 120, h = pin.offsetHeight || 26, caja = { l: o.x - w / 2, r: o.x + w / 2, t: o.y - h - 8, b: o.y - 8 };
            var choca = puestos.some(function (c) { return caja.l < c.r + 4 && caja.r > c.l - 4 && caja.t < c.b + 2 && caja.b > c.t - 2; });
            if (choca) { pin.classList.add('es-compacto'); w = pin.offsetWidth || 26; caja.l = o.x - w / 2; caja.r = o.x + w / 2; }   /* si no cabe su nombre, queda solo su número */
            puestos.push(caja);
          });
        pinesEl.classList.remove('mq-pines--ocultos');
      }

      function tecla(e) {
        if (!abierta) return;
        if (e.key === 'Escape' || e.code === 'KeyZ') { e.preventDefault(); e.stopImmediatePropagation(); cerrar(); return; }
        if (/^(\+|=|-|Arrow(Left|Right|Up|Down))$/.test(e.key)) esconderPines();
        if (e.key === '+' || e.key === '=') meta.dist = Math.max(2.2, meta.dist * 0.8);
        else if (e.key === '-') meta.dist = Math.min(28, meta.dist / 0.8);
        else if (e.key === 'ArrowLeft') meta.az += 0.15;
        else if (e.key === 'ArrowRight') meta.az -= 0.15;
        else if (e.key === 'ArrowUp') meta.el = Math.min(1.45, meta.el + 0.08);
        else if (e.key === 'ArrowDown') meta.el = Math.max(0.12, meta.el - 0.08);
        else if ((e.key === 'n' || e.key === 'N') && bNoche) ponerNoche(!noche);
        else if (e.key === 'Tab') {                        /* el foco no sale de la vista */
          var f = Array.prototype.filter.call(capa.querySelectorAll('button'), function (b) { return b.offsetParent !== null; });
          var pri = f[0], ult = f[f.length - 1];
          if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
          else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
          e.stopImmediatePropagation(); return;
        } else { e.stopImmediatePropagation(); return; }   /* las demás teclas no mueven la sala */
        e.preventDefault(); e.stopImmediatePropagation();
      }

      function abrir() {
        if (abierta || Museo.abierto) return;
        try {
          if (!capa) construir();
          if (!render) render = new THREE.WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
          render.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
          if ('useLegacyLights' in render) render.useLegacyLights = false;
          if (THREE.SRGBColorSpace && 'outputColorSpace' in render) render.outputColorSpace = THREE.SRGBColorSpace;
          if (!escenaZ) {
            escenaZ = new THREE.Scene();
            hemiZ = new THREE.HemisphereLight(0xfff1dc, 0x4a3a28, 2.2); escenaZ.add(hemiZ);
            var sol = new THREE.DirectionalLight(0xffffff, 2.4); sol.position.set(6, 12, 8); escenaZ.add(sol); solZ = sol;
            camara = new THREE.PerspectiveCamera(42, 1, 0.05, 200);
            /* luces de noche: siempre las mismas (apagadas de día), así cambiar a noche no vuelve a preparar nada */
            if (ent.__lucesNoche) {
              ent.__lucesNoche().slice(0, 6).forEach(function (p) {
                var l = new THREE.PointLight(0xff9a3c, 0, 3.2, 1.6); l.userData.fuerza = 2.6; l.position.set(p.x, p.y + 0.12, p.z); escenaZ.add(l); lucesZ.push(l);
              });
              farolZ = new THREE.PointLight(0xffc46b, 0, 2.6, 1.6); farolZ.userData.fuerza = 2.2; escenaZ.add(farolZ); lucesZ.push(farolZ);
              /* cielo con estrellas */
              var ep = [];
              for (var se = 0; se < 420; se++) { var az = Math.random() * Math.PI * 2, el2 = 0.12 + Math.random() * 1.35, rr = 60; ep.push(Math.cos(el2) * Math.cos(az) * rr, Math.sin(el2) * rr, Math.cos(el2) * Math.sin(az) * rr); }
              var ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ep), 3));
              estrellas = new THREE.Points(ge, new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.6, sizeAttenuation: false, transparent: true, opacity: 0.85, depthWrite: false }));
              estrellas.visible = false; escenaZ.add(estrellas);
            }
          }
        } catch (e) { console.warn('[Maqueta] No se pudo abrir la vista de cerca:', e); return; }
        abierta = true; quietos = maquetaQuieta();
        if (ent.__item && !Progreso.visto(ent.__item)) {                  /* verla de cerca cuenta como obra vista */
          try { Progreso.marcar(ent.__item); } catch (e) {}
          raiz.traverse(function (o) { if (o.userData && o.userData.mat) o.userData.mat.opacity = 0.25; });
        }
        var d = modo();
        capa.className = 'pl mq-cerca pl--' + d + (quietos ? '' : ' anima');
        escenaZ.background = new THREE.Color(d === 'd' ? 0x0a1427 : 0xf7f0dc);
        if (noche) ponerNoche(false, true);
        giraSolo = false; bGirar.setAttribute('aria-pressed', 'false');   /* abre quieta, con los nombres a la vista ("Girar sola" la pone a girar) */
        pinesOcultos = true; ultimoMov = 0; if (pinesEl) pinesEl.classList.add('mq-pines--ocultos');
        foco = document.activeElement;
        if (document.querySelector('.mm-aviso.es-maqueta.is-visible')) Notif.quitar('aviso');
        /* la maqueta pasa a la vista de cerca (con su tamaño de diseño) y regresa al cerrar */
        previo = { p: raiz.position.clone(), q: raiz.quaternion.clone(), s: raiz.scale.clone() };
        escenaZ.add(raiz); raiz.position.set(0, 0, 0); raiz.quaternion.identity(); raiz.scale.setScalar(1);
        Museo.abierto = true;
        if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
        pausarJugador(true); pausarRender(true); mostrarObjetivo(null);
        try { if (typeof Sonido !== 'undefined' && Sonido.barrido) Sonido.barrido(); } catch (e) {}
        document.addEventListener('keydown', tecla, true); window.addEventListener('resize', tamano);
        capa.__verPestana('plano');
        capa.style.display = '';
        requestAnimationFrame(function () { capa.classList.add('is-visible'); tamano(); });
        irA(null); orb.dist = quietos ? 15 : 24; orb.az = quietos ? meta.az : meta.az - 0.6;
        dibujar();
        hablar('Vista de cerca de la maqueta: ' + titulo + '. ' + (limpiarTexto(conf.texto) || '') + ' ' + TX.enLista + ' Escape para cerrar.');
        setTimeout(function () { var b = capa.querySelector('.pl__x'); if (b) b.focus({ preventScroll: true }); }, 60);
      }

      function cerrar() {
        if (!abierta) return;
        abierta = false; cancelAnimationFrame(cuadro);
        if (noche) { try { ponerNoche(false, true); } catch (e) {} }        /* en la sala la maqueta vuelve a ser de día */
        document.removeEventListener('keydown', tecla, true); window.removeEventListener('resize', tamano);
        ent.object3D.add(raiz); raiz.position.copy(previo.p); raiz.quaternion.copy(previo.q); raiz.scale.copy(previo.s);
        /* el dibujante de la vista se queda listo para la próxima vez (abrir de nuevo no traba) */
        capa.classList.remove('is-visible');
        setTimeout(function () { if (!abierta) capa.style.display = 'none'; }, quietos ? 0 : 360);
        Museo.abierto = false; Museo.ultimoCierre = performance.now();
        pausarRender(false); pausarJugador(false);
        if (typeof Sonido !== 'undefined' && Sonido.cerrar) { try { Sonido.cerrar(); } catch (e) {} }
        if (foco && foco.focus && foco !== document.body && document.body.contains(foco)) try { foco.focus({ preventScroll: true }); } catch (e) {}
        ultimoAviso = performance.now(); cerca = true;   /* no vuelve a avisar enseguida */
        if (ent.__item && typeof Guia !== 'undefined' && Guia.alCerrarFicha) { try { Guia.alCerrarFicha(ent.__item); } catch (e) {} }   /* "¡sección completa!" si con la maqueta se terminó */
      }

      return { abrir: abrir, cerrar: cerrar };
    }

    /* ======================================================================
       OBJETOS DE LA SECCIÓN (empties "Punto_objeto", "Punto_objeto2"… del .glb)
       Bodegón de objetos de época (Valle de Teotihuacán, 1905–1990) sobre una repisa de madera,
       del tamaño del empty (Display Size 1: ancho = escala X × 2, alto = escala Y × 2, fondo = escala Z × 2).
       data.js, en la sala:  objetos: [ { tema: "partera", titulo, texto }, { tema: "huesera", … } ]
       El 1.º va en Punto_objeto, el 2.º en Punto_objeto2, etc. Cada pieza lleva su nombre en el
       faldón de la repisa y, al acercarte, sale un aviso con lo que ves (mismo diseño de avisos).
       ====================================================================== */
    var C_OBJ = {
      peltre: hex('#f1eee6'), peltreAzul: hex('#2f4f86'), agua: hex('#9db7c6'), metal: hex('#a3abb0'), metalOsc: hex('#5d6469'),
      vidrio: hex('#d9e6e4'), vidrioClaro: hex('#eef4f2'), cuero: hex('#1e1a17'), cueroLuz: hex('#3a322c'), laton: hex('#b8913f'),
      carrizo: hex('#cdb47a'), carrizoOsc: hex('#a88f57'), manta: hex('#f3eee0'), hilo: hex('#e9e2cf'), cera: hex('#efe3c4'),
      llama: hex('#ffcf5a'), pomadaVerde: hex('#3f7a52'), pomadaAm: hex('#b8752a'), arnica: hex('#e2b13c'), cerillo: hex('#c23b2c')
    };
    /* PARTERA: quinqué, palangana y jarra de peltre, olla con agua, maletín, tijeras sobre manta,
       hilo para el ombligo, alcohol, velas y el rebozo para "mantear" */
    function bodegonPartera(K) {
      var L = [];
      /* quinqué (lámpara de petróleo): la luz de los partos de noche */
      K.en(-0.64, 0, -0.04, 0, function () {
        this.en(0, 0.015, 0, 0, function () { this.cilindro(0.062, 0.07, 0.03, 16, C_OBJ.laton); });
        this.en(0, 0.04, 0, 0, function () { this.cilindro(0.03, 0.026, 0.02, 12, C_OBJ.laton); });
        this.en(0, 0.085, 0, 0, function () { this.escalar(1, 0.8, 1).esfera(0.058, 16, 10, C_OBJ.vidrio); });
        this.en(0, 0.13, 0, 0, function () { this.cilindro(0.035, 0.04, 0.03, 14, C_OBJ.laton); });
        this.en(0, 0.16, 0, 0, function () { this.escalar(1, 1.3, 1).esfera(0.042, 14, 8, C_OBJ.vidrioClaro); });
        this.en(0, 0.235, 0, 0, function () { this.cilindro(0.025, 0.033, 0.09, 14, C_OBJ.vidrioClaro); });
        this.en(0, 0.17, 0, 0, function () { this.escalar(1, 1.8, 1).esfera(0.012, 8, 6, C_OBJ.llama); });
        this.en(0.05, 0.13, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.008, 0.008, 0.03, 8, C_OBJ.laton); });
      });
      L.push(pieza(K, { x: -0.64, n: 'Quinqué' }));
      /* olla de barro con agua (al fondo) y jícara */
      K.en(-0.43, 0, -0.13, 0, function () {
        this.en(0, 0.085, 0, 0, function () { this.escalar(1, 0.82, 1).esfera(0.1, 16, 12, P.barro); });
        this.en(0, 0.17, 0, 0, function () { this.cilindro(0.06, 0.05, 0.035, 14, P.barroOsc); });
        this.en(0, 0.188, 0, 0, function () { this.cilindro(0.055, 0.055, 0.004, 14, C_OBJ.agua); });
        [-1, 1].forEach(function (l) { K.en(l * 0.095, 0.12, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.016, 0.016, 0.012, 8, P.barroOsc); }); });
      });
      L.push(pieza(K, { x: -0.43, n: 'Olla de barro' }));
      /* palangana y jarra de peltre: agua tibia para lavar a la madre y al recién nacido */
      K.en(-0.22, 0, 0.07, 0, function () {
        this.en(0, 0.035, 0, 0, function () { this.cilindro(0.15, 0.095, 0.07, 22, C_OBJ.peltre, true); });
        this.en(0, 0.072, 0, 0, function () { this.cilindro(0.158, 0.152, 0.008, 22, C_OBJ.peltreAzul, true); });
        this.en(0, 0.045, 0, 0, function () { this.cilindro(0.128, 0.128, 0.003, 22, C_OBJ.agua); });
        this.en(0, 0.002, 0, 0, function () { this.cilindro(0.097, 0.097, 0.004, 22, C_OBJ.peltreAzul); });
      });
      K.en(-0.25, 0, -0.12, 0.4, function () {
        this.en(0, 0.09, 0, 0, function () { this.cilindro(0.045, 0.062, 0.18, 18, C_OBJ.peltre); });
        this.en(0, 0.19, 0, 0, function () { this.cilindro(0.05, 0.045, 0.02, 18, C_OBJ.peltreAzul); });
        this.en(0.045, 0.192, 0, 0, function () { this.girarZ(-0.6).caja(0.04, 0.012, 0.03, C_OBJ.peltre); });
        this.en(-0.062, 0.165, 0, 0, function () { this.caja(0.03, 0.012, 0.014, C_OBJ.peltreAzul); });
        this.en(-0.074, 0.12, 0, 0, function () { this.caja(0.012, 0.09, 0.014, C_OBJ.peltreAzul); });
        this.en(-0.064, 0.072, 0, 0, function () { this.girarZ(0.6).caja(0.028, 0.012, 0.014, C_OBJ.peltreAzul); });
      });
      L.push(pieza(K, { x: -0.23, n: 'Palangana y jarra' }));
      /* maletín de partera (los de las parteras capacitadas por Salubridad, años 60–80) */
      K.en(0.03, 0, -0.06, -0.12, function () {
        this.en(0, 0.075, 0, 0, function () { this.caja(0.3, 0.15, 0.15, C_OBJ.cuero); });
        this.en(0, 0.15, 0, 0, function () { this.girarZ(Math.PI / 2).escalar(1, 1, 0.98).cilindro(0.075, 0.075, 0.3, 16, C_OBJ.cuero, false); });
        this.en(0, 0.152, 0, 0, function () { this.caja(0.31, 0.012, 0.155, C_OBJ.cueroLuz); });
        this.en(0, 0.15, 0.078, 0, function () { this.caja(0.05, 0.03, 0.008, C_OBJ.laton); });
        [-0.06, 0.06].forEach(function (u) { K.en(u, 0.245, 0, 0, function () { this.caja(0.014, 0.05, 0.02, C_OBJ.cuero); }); });
        this.en(0, 0.27, 0, 0, function () { this.caja(0.135, 0.014, 0.022, C_OBJ.cuero); });
        [-1, 1].forEach(function (l) { K.en(l * 0.15, 0.09, 0, 0, function () { this.caja(0.008, 0.12, 0.16, C_OBJ.cueroLuz); }); });
      });
      L.push(pieza(K, { x: 0.03, n: 'Maletín de partera' }));
      /* manta blanca doblada con tijeras y carrete de hilo (para cortar y amarrar el ombligo) */
      K.en(0.26, 0, 0.1, 0.15, function () {
        this.en(0, 0.006, 0, 0, function () { this.caja(0.22, 0.012, 0.15, C_OBJ.manta); });
        this.en(0, 0.016, 0, 0, function () { this.caja(0.2, 0.008, 0.13, C_OBJ.manta); });
        [-0.2, 0.2].forEach(function (a, i) {
          K.en(0.0, 0.023 + i * 0.004, 0, a, function () {
            this.en(0.05, 0, 0, 0, function () { this.escalar(1, 0.35, 1).girarZ(-Math.PI / 2).cilindro(0.004, 0.014, 0.1, 8, C_OBJ.metal); });
            this.en(-0.045, 0, 0, 0, function () { this.cilindro(0.022, 0.022, 0.005, 16, C_OBJ.metalOsc); });
            this.en(-0.045, 0.003, 0, 0, function () { this.cilindro(0.013, 0.013, 0.005, 14, C_OBJ.manta); });
            this.en(-0.012, 0, 0, 0, function () { this.caja(0.04, 0.005, 0.01, C_OBJ.metalOsc); });
          });
        });
        this.en(-0.02, 0.031, 0, 0, function () { this.cilindro(0.006, 0.006, 0.004, 8, C_OBJ.metalOsc); });
        this.en(0.065, 0.04, -0.04, 0, function () { this.cilindro(0.016, 0.016, 0.03, 12, C_OBJ.hilo); });
        [-1, 1].forEach(function (l) { K.en(0.065, 0.04 + l * 0.016, -0.04, 0, function () { this.cilindro(0.022, 0.022, 0.005, 12, P.madera); }); });
      });
      L.push(pieza(K, { x: 0.27, n: 'Tijeras e hilo' }));
      /* frasco de alcohol y velas */
      K.en(0.42, 0, -0.11, 0, function () {
        this.en(0, 0.06, 0, 0, function () { this.cilindro(0.032, 0.034, 0.12, 14, C_OBJ.vidrio); });
        this.en(0, 0.135, 0, 0, function () { this.cilindro(0.013, 0.02, 0.03, 10, C_OBJ.vidrio); });
        this.en(0, 0.155, 0, 0, function () { this.cilindro(0.015, 0.015, 0.014, 10, P.rojo); });
        this.en(0, 0.06, 0.033, 0, function () { this.caja(0.04, 0.05, 0.003, C_OBJ.manta); });
        [[0.07, 0.03], [0.1, -0.02]].forEach(function (v, i) {
          K.en(v[0], 0, v[1], 0, function () {
            this.en(0, 0.004, 0, 0, function () { this.cilindro(0.022, 0.024, 0.008, 12, P.barroOsc); });
            this.en(0, 0.06 - i * 0.012, 0, 0, function () { this.cilindro(0.011, 0.012, 0.11 - i * 0.024, 10, C_OBJ.cera); });
            this.en(0, 0.125 - i * 0.024, 0, 0, function () { this.escalar(1, 1.9, 1).esfera(0.008, 8, 5, C_OBJ.llama); });
          });
        });
      });
      L.push(pieza(K, { x: 0.45, n: 'Alcohol y velas' }));
      /* rebozo doblado, con rayas y flecos: con él se "manteaba" y se acomodaba al bebé */
      K.en(0.62, 0, 0.02, -0.08, function () {
        for (var c = 0; c < 4; c++) this.en(0, 0.012 + c * 0.022, 0, 0, function () { this.caja(0.24 - c * 0.004, 0.022, 0.2 - c * 0.006, c % 2 ? P.rebozoPartera : hex('#9c2924')); });
        for (var r = -2; r <= 2; r++) this.en(r * 0.045, 0.089, 0, 0, function () { this.caja(0.008, 0.002, 0.19, P.rayaRebozo); });
        for (var f = 0; f < 10; f++) this.en(-0.11 + f * 0.024, 0.04, 0.103, 0, function () { this.caja(0.006, 0.07, 0.006, P.rayaRebozo); });
      });
      L.push(pieza(K, { x: 0.62, n: 'Rebozo' }));
      return L;
    }
    /* SOBADORA Y HUESERA: molcajete con árnica, pomadas y aceite, tablillas de carrizo y vendas,
       ventosas con vela y cerillos, manojo de hierbas, huevo en jícara y sábila */
    function bodegonHuesera(K) {
      var L = [];
      /* molcajete de piedra con flores de árnica */
      K.en(-0.62, 0, 0.02, 0, function () {
        this.en(0, 0.06, 0, 0, function () { this.cilindro(0.12, 0.085, 0.07, 16, P.piedraOsc); });
        this.en(0, 0.094, 0, 0, function () { this.cilindro(0.1, 0.1, 0.004, 16, hex('#4a4239')); });
        [0, 2.1, 4.2].forEach(function (a) { K.en(Math.cos(a) * 0.06, 0.013, Math.sin(a) * 0.06, 0, function () { this.cilindro(0.02, 0.024, 0.026, 6, P.piedraOsc); }); });
        for (var i = 0; i < 7; i++) { var a = i * 0.9; K.en(Math.cos(a) * 0.05, 0.1, Math.sin(a) * 0.05, 0, function () { this.escalar(1, 0.5, 1).esfera(0.017, 8, 5, i % 2 ? C_OBJ.arnica : P.hierba); }); }
        this.en(0.06, 0.13, 0.02, 0, function () { this.girarZ(0.55).cilindro(0.02, 0.028, 0.1, 10, P.piedra); });
      });
      L.push(pieza(K, { x: -0.62, n: 'Molcajete con árnica' }));
      /* pomadas y aceite para sobar */
      K.en(-0.38, 0, -0.06, 0, function () {
        [[-0.05, 0.04, C_OBJ.pomadaVerde], [0.04, 0.05, C_OBJ.pomadaAm], [-0.01, -0.05, C_OBJ.manta]].forEach(function (v) {
          K.en(v[0], 0, v[1], 0, function () {
            this.en(0, 0.028, 0, 0, function () { this.cilindro(0.038, 0.04, 0.056, 14, v[2]); });
            this.en(0, 0.062, 0, 0, function () { this.cilindro(0.041, 0.041, 0.014, 14, C_OBJ.metal); });
          });
        });
        this.en(0.05, 0, -0.07, 0, function () {
          this.en(0, 0.07, 0, 0, function () { this.cilindro(0.03, 0.033, 0.14, 14, P.aceite); });
          this.en(0, 0.16, 0, 0, function () { this.cilindro(0.011, 0.024, 0.04, 10, P.aceite); });
          this.en(0, 0.186, 0, 0, function () { this.cilindro(0.012, 0.012, 0.014, 8, P.madera); });
        });
      });
      L.push(pieza(K, { x: -0.38, n: 'Pomadas y aceite' }));
      /* tablillas de carrizo y vendas de manta (para entablillar un hueso) */
      K.en(-0.1, 0, 0.04, 0.1, function () {
        for (var t = 0; t < 6; t++) this.en(-0.06 + t * 0.024, 0.006, 0, 0, function () { this.girarX(Math.PI / 2).cilindro(0.009, 0.009, 0.3, 7, t % 2 ? C_OBJ.carrizo : C_OBJ.carrizoOsc); });
        [-0.08, 0.08].forEach(function (z) { K.en(0, 0.008, z, 0, function () { this.caja(0.16, 0.02, 0.012, C_OBJ.hilo); }); });
        [[0.11, -0.06], [0.12, 0.04]].forEach(function (v) { K.en(v[0], 0.036, v[1], 0, function () { this.girarZ(Math.PI / 2).cilindro(0.036, 0.036, 0.075, 16, C_OBJ.manta); }); });
        this.en(0.12, 0.004, 0.11, 0, function () { this.caja(0.06, 0.004, 0.1, C_OBJ.manta); });
      });
      L.push(pieza(K, { x: -0.07, n: 'Tablillas y vendas' }));
      /* ventosas: vasitos de vidrio que se pegaban con el calor de una vela */
      K.en(0.19, 0, -0.04, 0, function () {
        [[-0.05, 0.03], [0.02, 0.06], [0.0, -0.04]].forEach(function (v) {
          K.en(v[0], 0.032, v[1], 0, function () { this.girarX(Math.PI).cilindro(0.028, 0.034, 0.064, 16, C_OBJ.vidrio); });
        });
        this.en(0.08, 0, -0.02, 0, function () {
          this.en(0, 0.004, 0, 0, function () { this.cilindro(0.022, 0.024, 0.008, 12, C_OBJ.metalOsc); });
          this.en(0, 0.045, 0, 0, function () { this.cilindro(0.011, 0.012, 0.075, 10, C_OBJ.cera); });
          this.en(0, 0.092, 0, 0, function () { this.escalar(1, 1.9, 1).esfera(0.008, 8, 5, C_OBJ.llama); });
        });
        this.en(0.07, 0.008, 0.07, 0.3, function () { this.caja(0.055, 0.016, 0.035, C_OBJ.cerillo); this.en(0, 0.009, 0, 0, function () { this.caja(0.045, 0.002, 0.025, P.florAm); }); });
      });
      L.push(pieza(K, { x: 0.2, n: 'Ventosas y vela' }));
      /* manojo de hierbas (ruda, romero, pirul) atado, y huevo en jícara para la limpia */
      K.en(0.43, 0, 0.0, 0.5, function () {
        for (var h = 0; h < 9; h++) {
          var u = (h - 4) * 0.012, col = [P.ruda, P.romero, P.pirul][h % 3];
          this.en(u, 0.012, 0, 0, function () { this.girarX(Math.PI / 2).girarZ(u * 2).cilindro(0.004, 0.004, 0.22, 4, P.raiz); });
          for (var k = 0; k < 4; k++) this.en(u + (k - 1.5) * 0.008, 0.016, -0.05 - k * 0.022, 0, function () { this.escalar(1, 0.45, 1.6).esfera(0.02, 6, 4, col); });
        }
        this.en(0, 0.014, 0.06, 0, function () { this.caja(0.12, 0.024, 0.014, P.zacate); });
      });
      K.en(0.47, 0, -0.14, 0, function () {
        this.en(0, 0.045, 0, 0, function () { this.girarX(Math.PI).esfera(0.06, 16, 10, P.jicara, true); });
        this.en(0, 0.06, 0, 0, function () { this.escalar(0.8, 1, 0.8).esfera(0.026, 12, 8, P.huevo); });
      });
      L.push(pieza(K, { x: 0.45, n: 'Hierbas y huevo' }));
      /* sábila en maceta de barro */
      K.en(0.65, 0, -0.07, 0, function () {
        this.en(0, 0.045, 0, 0, function () { this.cilindro(0.065, 0.048, 0.09, 16, P.barro); });
        this.en(0, 0.094, 0, 0, function () { this.cilindro(0.07, 0.07, 0.014, 16, P.barroOsc); });
        this.en(0, 0.1, 0, 0, function () { this.cilindro(0.06, 0.06, 0.004, 14, P.tierra); });
        for (var i = 0; i < 10; i++) {
          var a = i / 10 * Math.PI * 2 + (i % 2) * 0.3, inc = 0.18 + (i % 3) * 0.17;
          this.guardar().mover(0, 0.1, 0).girarY(a).girarZ(-inc).mover(0, 0.1, 0).escalar(1, 1, 0.4).cilindro(0, 0.026, 0.2, 5, i % 2 ? P.sabila : P.sabilaClaro).soltar();
        }
      });
      L.push(pieza(K, { x: 0.65, n: 'Sábila' }));
      return L;
    }
    /* cada pieza recuerda qué triángulos son suyos (para tocarla y para su foto en la ficha) */
    function pieza(K, p) { p.desde = K.__ultPieza || 0; p.hasta = K.pos.length; K.__ultPieza = K.pos.length; return p; }
    var BODEGONES = { partera: bodegonPartera, huesera: bodegonHuesera, sobadora: bodegonHuesera };
    var DEF_OBJETOS = {
      partera: { titulo: 'Lo que llevaba la partera', texto: 'Con estas cosas atendía los partos en las casas del valle, muchas veces de noche y a la luz del quinqué.' },
      huesera: { titulo: 'Lo que usaban la sobadora y la huesera', texto: 'Para sobar, acomodar huesos y curar torceduras: pomadas, hierbas, tablillas de carrizo y vendas.' }
    };
    function buscarObjetos(obj3D) {
      var l = [];
      obj3D.traverse(function (n) {
        if (n.isMesh) return;
        var nom = claveNombre((n.userData && n.userData.name) || n.name || '');
        if (nom.indexOf('puntoobjeto') === 0) l.push({ n: n, num: parseInt(nom.slice(11), 10) || 1 });
      });
      return l.sort(function (a, b) { return a.num - b.num; }).map(function (x) { return x.n; });
    }
    /* faldón de la repisa: el nombre de cada pieza debajo de ella */
    function faldon(lista, W, conf) {
      var dig = S3D.MODO === 'digital', CW = 2048, CH = Math.round(CW * 0.075 / W), cv = document.createElement('canvas');
      CH = Math.max(96, Math.min(160, CH)); cv.width = CW; cv.height = CH;
      var c = cv.getContext('2d');
      var g = c.createLinearGradient(0, 0, 0, CH);
      if (dig) { g.addColorStop(0, '#13233f'); g.addColorStop(1, '#070d1a'); } else { g.addColorStop(0, '#e9cf8e'); g.addColorStop(0.5, '#c79a4a'); g.addColorStop(1, '#a87b35'); }
      c.fillStyle = g; c.fillRect(0, 0, CW, CH);
      c.strokeStyle = dig ? '#38e6d4' : '#5a3c17'; c.lineWidth = 4; c.strokeRect(6, 6, CW - 12, CH - 12);
      c.textAlign = 'center'; c.textBaseline = 'middle';
      var tinta = dig ? '#eef6fb' : '#2b1a08', fz = Math.round(CH * 0.36);
      lista.forEach(function (o, i) {
        var x = (o.x / W + 0.5) * CW;
        c.fillStyle = dig ? '#38e6d4' : '#5a3c17';
        c.font = '700 ' + Math.round(fz * 0.7) + 'px "Courier Prime","Courier New",monospace';
        c.fillText(String(i + 1), x, CH * 0.27);
        c.fillStyle = tinta; c.font = '600 ' + fz + 'px ' + FUENTES.serif;
        c.fillText(o.n, x, CH * 0.64, CW / lista.length - 20);
      });
      var tex = new THREE.CanvasTexture(cv);
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
      return tex;
    }
    /* ---------- FICHAS DE LAS PIEZAS ----------
       Para qué servía cada objeto. "cita" va solo cuando es un dicho popular conocido; los testimonios
       reales se escriben en data.js: objetos[n].piezas = { "Quinqué": { descripcion, cita, fuente } } */
    var FICHAS_PIEZAS = {
      'Quinqué': { d: ['Lámpara de petróleo con depósito de latón y bombilla de vidrio.', 'Muchos partos llegaban de noche y en casas sin luz eléctrica: a la luz del quinqué la partera atendía a la madre y revisaba al recién nacido.'] },
      'Olla de barro': { d: ['Olla de barro para calentar agua en el fogón.', 'El agua tibia servía para lavar a la madre, dar el primer baño al bebé y preparar tés de hierbas, como el de manzanilla.'] },
      'Palangana y jarra': { d: ['Palangana y jarra de peltre esmaltado, comunes en las casas del valle durante el siglo XX.', 'Con ellas la partera se lavaba las manos antes y después del parto y bañaba al recién nacido.'] },
      'Maletín de partera': { d: ['En el maletín guardaba lo que necesitaba para ir de casa en casa: tijeras, hilo, alcohol, algodón y lienzos limpios.', 'En las últimas décadas del periodo, algunas parteras que tomaron cursos con las instituciones de salud recibieron un maletín con material básico.'] },
      'Tijeras e hilo': { d: ['Tijeras para cortar el cordón umbilical e hilo para amarrarlo.', 'Antes de usarlas se hervían, se pasaban por alcohol o por la llama: de eso dependía que el ombligo sanara bien.'] },
      'Alcohol y velas': { d: ['El alcohol limpiaba las manos y las tijeras.', 'Las velas daban luz y acompañaban los rezos con que muchas familias recibían a la criatura.'] },
      'Rebozo': { d: ['Prenda inseparable de las mujeres del valle.', 'La partera lo usaba para «mantear»: mecer a la embarazada sobre el rebozo para acomodar al bebé. Después del parto servía para fajar a la madre y cargar al recién nacido.'], cita: 'Cada niño trae su torta bajo el brazo.', fuente: 'Dicho popular' },
      'Molcajete con árnica': { d: ['Molcajete de piedra volcánica para moler hierbas.', 'Con la flor de árnica se preparaban pomadas, lavados y fomentos para golpes, moretones e inflamación.'] },
      'Pomadas y aceite': { d: ['Pomadas hechas en casa con sebo o manteca y hierbas, y aceite para que las manos se deslizaran.', 'Con ellas la sobadora trabajaba músculos, torceduras y dolores de espalda.'] },
      'Tablillas y vendas': { d: ['Tablillas de carrizo y vendas de manta.', 'Después de acomodar un hueso o una torcedura, la huesera lo inmovilizaba con las tablillas atadas con vendas mientras sanaba.'], cita: 'Más sabe el diablo por viejo que por diablo.', fuente: 'Dicho popular' },
      'Ventosas y vela': { d: ['Vasos de vidrio que se calentaban con la flama de una vela.', 'Al ponerlos sobre la espalda, el vacío «jalaba» la piel: se usaban contra dolores, enfriamientos y «aires».'] },
      'Hierbas y huevo': { d: ['Manojos de ruda, pirul, albahaca o romero y un huevo en una jícara.', 'Se pasaban por el cuerpo en la «limpia» para quitar el susto, el mal de ojo o el mal aire.'] },
      'Sábila': { d: ['Maceta de sábila, que muchas casas tenían a la mano.', 'Su gel fresco se ponía en quemaduras, raspones y golpes.'] }
    };
    var MAT_TOQUE = null, TOCABLES = [];
    function cajaDe(pos, a, b) {
      if (!(b > a)) return null;
      var x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
      for (var i = a; i < b; i += 3) {
        var x = pos[i], y = pos[i + 1], z = pos[i + 2];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z;
      }
      return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, z: (z0 + z1) / 2, w: x1 - x0, h: y1 - y0, d: z1 - z0 };
    }
    function fichaDePieza(pz, tema, conf, dTema, col, pos) {
      MAT_TOQUE = MAT_TOQUE || new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.16, depthWrite: false, toneMapped: false });
      var base = FICHAS_PIEZAS[pz.n] || {}, propia = (conf.piezas && conf.piezas[pz.n]) || {};
      var desc = propia.descripcion || base.d || [];
      return {
        tipo: 'imagen', esPieza: true, titulo: pz.n, anio: '1905–1990',
        rol: tema === 'partera' ? 'Lo usaba la partera' : 'Lo usaban la sobadora y la huesera',
        tema: 'Salud', lugar: 'Valle de Teotihuacán',
        descripcion: Array.isArray(desc) ? desc.slice() : [desc],
        cita: propia.cita || base.cita || '', fuenteCita: propia.fuente || base.fuente || '',
        fuente: propia.fuenteFicha || '',
        __id: 'pieza-' + tema + '-' + pz.n, __geo: { pos: pos, col: col, a: pz.desde, b: pz.hasta }, url: ''
      };
    }
    /* foto de la pieza para su ficha: se dibuja la pieza sola con el motor de la sala, en un lienzo aparte */
    function fotoDePieza(it) {
      if (it.url) return it.url;
      try {
        var esc = Museo.escena || document.querySelector('a-scene'), r = esc && esc.renderer, g = it.__geo;
        if (!r || !g) throw new Error('sin motor');
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(g.pos.slice(g.a, g.b)), 3));
        geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.col.slice(g.a, g.b)), 3));
        geo.computeVertexNormals(); geo.computeBoundingSphere();
        var bs = geo.boundingSphere, malla = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
        var sc = new THREE.Scene();
        /* el lienzo aparte no pasa por la conversión de color de la pantalla: los colores van tal cual y
           la luz se calcula para que la pieza se vea con sus colores (con luces físicas o clásicas) */
        var kL = (r.useLegacyLights === false || r.physicallyCorrectLights) ? Math.PI : 1;
        sc.add(new THREE.HemisphereLight(0xfff4e2, 0x8a7460, 0.62 * kL));
        var sol = new THREE.DirectionalLight(0xffffff, 0.55 * kL); sol.position.set(1.2, 2, 2.4); sc.add(sol);
        sc.add(malla);
        var S = 1024, cam = new THREE.PerspectiveCamera(28, 1, 0.01, 50), dist = bs.radius / Math.sin(14 * Math.PI / 180) * 1.08;
        cam.position.set(bs.center.x + dist * 0.25, bs.center.y + dist * 0.38, bs.center.z + dist * 0.89); cam.lookAt(bs.center);
        var rt = new THREE.WebGLRenderTarget(S, S);                 /* grande y luego se achica: bordes suaves */
        var antes = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
        r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(sc, cam);
        var px = new Uint8Array(S * S * 4); r.readRenderTargetPixels(rt, 0, 0, S, S, px);
        r.setRenderTarget(antes); r.setClearColor(cc, ca);
        rt.dispose(); geo.dispose(); malla.material.dispose();
        /* lienzo con papel de cédula y la pieza encima */
        var cv = document.createElement('canvas'); cv.width = 900; cv.height = 900;
        var c = cv.getContext('2d'), dig = S3D.MODO === 'digital';
        var gr = c.createRadialGradient(450, 420, 60, 450, 450, 640);
        gr.addColorStop(0, dig ? '#16264a' : '#fbf4e2'); gr.addColorStop(1, dig ? '#070d1c' : '#e3cf9f');
        c.fillStyle = gr; c.fillRect(0, 0, 900, 900);
        c.strokeStyle = dig ? 'rgba(56,230,212,0.6)' : 'rgba(169,118,47,0.75)'; c.lineWidth = 6; c.strokeRect(30, 30, 840, 840);
        var tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
        var tc = tmp.getContext('2d'), img = tc.createImageData(S, S);
        for (var y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);   /* viene de cabeza */
        tc.putImageData(img, 0, 0);
        c.save(); c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.ellipse(450, 760, 260, 34, 0, 0, Math.PI * 2); c.fill(); c.restore();
        c.drawImage(tmp, 90, 70, 720, 720);
        c.fillStyle = dig ? '#38e6d4' : '#6b5539'; c.font = '700 26px ' + FUENTES.sans; c.textAlign = 'center';
        if ('letterSpacing' in c) c.letterSpacing = '6px';
        c.fillText('OBJETO DE ÉPOCA · ' + limpiarTexto(it.titulo).toUpperCase(), 450, 845);
        it.url = urlLigera(cv);
      } catch (e) {
        try { it.esPlaca = true; it.url = placaDeNombre(it, Museo.sala); it.esPlaca = false; } catch (er) { it.url = ''; }
      }
      return it.url;
    }
    /* la mira y los toques sobre las piezas */
    var Explorar = (function () {
      var listo = false, escena = null, ray = null, ndc = null, apunta = null, propio = false, golpes = [];
      var LIM = 9.5;
      function bajo(x, y) {
        if (!TOCABLES.length || !escena || !escena.camera) return null;
        ray = ray || new THREE.Raycaster(); ndc = ndc || new THREE.Vector2();
        ndc.set(x, y); ray.setFromCamera(ndc, escena.camera); ray.far = LIM;
        golpes.length = 0; ray.intersectObjects(TOCABLES, false, golpes);
        return golpes.length ? golpes[0].object : null;
      }
      function marcar(m) {
        if (apunta === m) return;
        if (apunta) apunta.visible = false;
        apunta = m;
        if (m) m.visible = true;
        if (m && !Museo.hover) {
          var d = m.userData.pieza, it = d.lista[d.k];
          propio = true; mostrarObjetivo({ __obra: { item: it } });
          if (S3D.A11Y.audio && typeof Voz !== 'undefined' && !Voz.leyendo()) Voz.anunciar(it.titulo + '. Pulsa E para conocerla.');
        } else if (!m && propio && !Museo.hover) { propio = false; mostrarObjetivo(null); }
        actividad(300);
      }
      function abrir(m) {
        if (!m || Museo.abierto) return;
        if (performance.now() - (Museo.ultimoCierre || 0) < 350) return;
        var d = m.userData.pieza;
        d.lista.forEach(fotoDePieza);
        marcar(null);
        Museo.itemsSala = Museo.itemsSala || Museo.items;          /* se devuelven al cerrar la ficha */
        Museo.items = d.lista;
        abrirModal(d.lista[d.k]);
      }
      function iniciar(esc) {
        if (listo) return; listo = true; escena = esc;
        /* la mira (centro de la pantalla) revisa las piezas unas 7 veces por segundo */
        setInterval(function () {
          if (Museo.abierto || Museo.enPortada || document.hidden) { if (apunta) marcar(null); return; }
          if (!ESTA_TACTIL && !document.pointerLockElement) { if (apunta) marcar(null); return; }
          marcar(Museo.hover ? null : bajo(0, 0));
        }, 140);
        window.addEventListener('keydown', function (e) {
          if (Museo.abierto || Museo.hover || (e.code !== 'KeyE' && e.code !== 'Enter')) return;
          if (apunta) { e.preventDefault(); abrir(apunta); }
        });
        var cv = esc.canvas;
        if (cv) {
          cv.addEventListener('mousedown', function () {
            if (Museo.abierto || Museo.hover || !document.pointerLockElement) return;
            if (performance.now() - (Museo.ultimoBloqueo || 0) < 450) return;
            var m = bajo(0, 0); if (m) abrir(m);
          });
          var ini = null;
          cv.addEventListener('touchstart', function (e) { ini = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null; }, { passive: true });
          cv.addEventListener('touchend', function (e) {
            if (!ini || Museo.abierto) return;
            var t = e.changedTouches[0], dx = t.clientX - ini.x, dy = t.clientY - ini.y, rapido = performance.now() - ini.t < 350; ini = null;
            if (!rapido || dx * dx + dy * dy > 144) return;
            var rc = cv.getBoundingClientRect(), m = bajo(((t.clientX - rc.left) / rc.width) * 2 - 1, -((t.clientY - rc.top) / rc.height) * 2 + 1);
            if (m) abrir(m);
          }, { passive: true });
        }
      }
      return { iniciar: iniciar };
    })();
    function crearObjetos(modeloEl, sala) {
      var lista = sala && sala.objetos;
      if (!Array.isArray(lista) || !lista.length || !modeloEl) return;
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      o3.updateMatrixWorld(true);
      var puntos = buscarObjetos(o3);
      if (!puntos.length) { console.warn('[Objetos] La sala tiene "objetos" en data.js pero el modelo no trae empties "Punto_objeto".'); return; }
      var WD = 1.5, DD = 0.44, HD = 0.44, REP = 0.03;          /* medidas del bodegón (metros reales) */
      var grupos = [];
      lista.forEach(function (conf, i) {
        var punto = puntos[i]; if (!punto || !conf || conf.mostrar === false) return;
        var tema = String(conf.tema || '').toLowerCase(), dibujar = BODEGONES[tema];
        if (!dibujar) { console.warn('[Objetos] No conozco «' + conf.tema + '». Temas: ' + Object.keys(BODEGONES).join(', ')); return; }
        var pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3();
        punto.getWorldPosition(pos); punto.getWorldQuaternion(quat); punto.getWorldScale(esc);
        var ancho = Math.abs(esc.x) * 2, alto = Math.abs(esc.y) * 2, fondo = Math.abs(esc.z) * 2;
        /* el tablero va inclinado: lo que mide de alto y lo que sale de la pared depende del ángulo */
        var inc0 = (conf.inclinacion != null ? +conf.inclinacion : (CONFIG.objetosInclinacion != null ? +CONFIG.objetosInclinacion : 70)) * Math.PI / 180;
        var altoT = DD * Math.sin(inc0) + (HD + REP + 0.2) * Math.cos(inc0), salida = (HD + REP) * Math.sin(inc0) + DD * Math.cos(inc0) + 0.06;
        var s = Math.min(ancho / WD, alto / altoT, fondo / salida) * (conf.escala || 1);
        if (!(s > 0)) return;
        semilla = 11 + i;
        var K = new Constructor();
        /* repisa: tablón, ménsulas a la pared y faldón (el faldón lleva los nombres) */
        K.en(0, -REP / 2, 0, 0, function () { this.caja(WD + 0.04, REP, DD + 0.02, P.madera); });
        K.en(0, -REP - 0.002, DD / 2 - 0.004, 0, function () { this.caja(WD + 0.04, 0.004, 0.006, P.maderaOsc); });
        /* ménsulas cortas y al centro: en la pared hay cuadros a los dos lados, abajo de la repisa,
           y así no les tapan la parte de arriba */
        [-0.15, 0.15].forEach(function (x) {
          K.en(x, -REP - 0.05, -DD / 2 + 0.015, 0, function () { this.caja(0.03, 0.1, 0.03, P.maderaOsc); });
          K.en(x, -REP - 0.035, -DD / 2 + 0.07, 0, function () { this.girarX(0.9).caja(0.025, 0.13, 0.025, P.maderaOsc); });
        });
        /* listón contra la pared (de él se atornilla la repisa) */
        K.en(0, 0.03, -DD / 2 + 0.008, 0, function () { this.caja(WD + 0.04, 0.06, 0.016, P.maderaOsc); });
        K.__ultPieza = K.pos.length;                       /* lo de antes es la repisa: no es de ninguna pieza */
        var piezas = dibujar(K);
        desempalmar(K.pos, 0.0008);                        /* sin caras que parpadeen */
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K.pos), 3));
        var col = new Float32Array(K.col);
        if (THREE.ColorManagement && THREE.ColorManagement.enabled) for (var q = 0; q < col.length; q++) { var cc = col[q]; col[q] = cc <= 0.04045 ? cc / 12.92 : Math.pow((cc + 0.055) / 1.055, 2.4); }
        geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
        geo.computeVertexNormals(); geo.computeBoundingSphere();
        var raiz = new THREE.Group();
        raiz.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
        try {
          var FA = 0.075, tf = faldon(piezas, WD, conf);
          var pl = new THREE.Mesh(new THREE.PlaneGeometry(WD + 0.04, FA), new THREE.MeshBasicMaterial({ map: tf, toneMapped: false }));
          pl.position.set(0, -FA / 2 + 0.001, DD / 2 + 0.0125);
          raiz.add(pl);
          var tabla = new THREE.Mesh(new THREE.BoxGeometry(WD + 0.05, FA + 0.008, 0.012), new THREE.MeshLambertMaterial({ color: 0x47291a }));
          tabla.position.set(0, -FA / 2 + 0.001, DD / 2 + 0.005);
          raiz.add(tabla);
        } catch (e) { console.warn('[Objetos] Sin faldón:', e); }
        /* EN LA PARED, como tablero inclinado (igual que los cuadros): los cuadros ocupan la altura de la
           vista, así que los objetos van arriba de ellos, en el empty, y el tablero se inclina hacia la
           sala para que desde abajo se vea el frente de cada pieza y se lean sus nombres.
           - Se busca el muro a cada lado del empty: ese lado es la espalda del tablero.
           - Inclinación: data.js "inclinacion" (grados) o CONFIG.objetosInclinacion (70 = casi de pie). */
        raiz.position.copy(pos);
        raiz.quaternion.copy(quat);
        raiz.scale.setScalar(s);
        var frente = new THREE.Vector3(0, 0, 1).applyQuaternion(quat); frente.y = 0;
        if (frente.lengthSq() < 1e-4) frente.set(0, 0, 1);
        frente.normalize();
        var espalda = null;
        try {
          var yR = pos.y, alcance = fondo + 2.5;
          var muro = function (dir) {
            var rc = new THREE.Raycaster(new THREE.Vector3(pos.x, yR, pos.z), dir, 0, alcance);
            if (rc.layers) rc.layers.enableAll();
            var g = rc.intersectObject(o3, true).filter(function (h) { return h.object && h.object.isMesh && h.object.visible !== false && !/vitrina|viga|techo/i.test(h.object.name || ''); });
            return g.length ? g[0] : null;
          };
          var atras = muro(frente.clone().negate()), adelante = muro(frente.clone());
          espalda = atras;
          if (adelante && (!atras || adelante.distance < atras.distance)) { espalda = adelante; frente.negate(); raiz.rotateY(Math.PI); }
        } catch (e) { console.warn('[Objetos] No se pudo medir la pared:', e); }
        var incl = conf.inclinacion != null ? +conf.inclinacion : (CONFIG.objetosInclinacion != null ? +CONFIG.objetosInclinacion : 70);
        if (incl) raiz.rotateX(incl * Math.PI / 180);
        /* se mide lo armado: la espalda contra la pared y centrado en la altura del empty */
        raiz.updateMatrixWorld(true);
        var pv = new THREE.Vector3(), atrasMin = Infinity, yMin = Infinity, yMax = -Infinity;
        raiz.traverse(function (o) {
          if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
          var pa = o.geometry.attributes.position;
          for (var vi = 0; vi < pa.count; vi++) {
            pv.fromBufferAttribute(pa, vi).applyMatrix4(o.matrixWorld);
            var dd = (pv.x - pos.x) * frente.x + (pv.z - pos.z) * frente.z;
            if (dd < atrasMin) atrasMin = dd;
            if (pv.y < yMin) yMin = pv.y; if (pv.y > yMax) yMax = pv.y;
          }
        });
        if (isFinite(yMin)) raiz.position.y += pos.y - (yMin + yMax) / 2;
        if (isFinite(atrasMin)) {
          var muroD = espalda ? -espalda.distance : -fondo / 2;          /* dónde está la pared (o el fondo del empty) */
          var corre = muroD + 0.015 - atrasMin;
          raiz.position.x += frente.x * corre; raiz.position.z += frente.z * corre;
        }
        raiz.traverse(function (o) { if (o.isMesh) o.raycast = function () {}; o.updateMatrix(); o.matrixAutoUpdate = false; });
        /* PIEZAS QUE SE PUEDEN TOCAR: una caja invisible por pieza (la mira la detecta) y su ficha */
        try {
          var dTema = DEF_OBJETOS[tema === 'sobadora' ? 'huesera' : tema] || {};
          var fichas = piezas.map(function (pz) { return fichaDePieza(pz, tema, conf, dTema, K.col, K.pos); });   /* colores tal cual (sRGB): la foto sale sin convertir */
          piezas.forEach(function (pz, k) {
            var b = cajaDe(K.pos, pz.desde, pz.hasta); if (!b) return;
            var m = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.03, b.h + 0.03, b.d + 0.03), MAT_TOQUE);
            m.position.set(b.x, b.y, b.z); m.visible = false; m.updateMatrix(); m.matrixAutoUpdate = false;
            m.userData.pieza = { lista: fichas, k: k };
            raiz.add(m); TOCABLES.push(m);
          });
        } catch (e) { console.warn('[Objetos] Las piezas no se podrán tocar:', e); }
        var ent = document.createElement('a-entity');
        ent.id = 'objetos-' + (i + 1);
        ent.setAttribute('sin-colision', '');
        modeloEl.sceneEl.appendChild(ent);
        var poner = function () { ent.setObject3D('mesh', raiz); actividad(600); };
        if (ent.hasLoaded) poner(); else ent.addEventListener('loaded', poner, { once: true });
        var d = DEF_OBJETOS[tema === 'sobadora' ? 'huesera' : tema] || {};
        grupos.push({ x: pos.x, z: pos.z, titulo: limpiarTexto(conf.titulo) || d.titulo, texto: limpiarTexto(conf.texto) || d.texto, piezas: piezas, visto: false });
        if (DEPURAR) console.log('[Objetos] «' + tema + '» en ' + punto.name + ': ' + ancho.toFixed(2) + ' × ' + fondo.toFixed(2) + ' m, alto ' + alto.toFixed(2) + ' m, escala ' + s.toFixed(2) + ', ' + (K.pos.length / 9) + ' triángulos.');
      });
      if (!grupos.length) return;
      try { Explorar.iniciar(modeloEl.sceneEl); } catch (e) { console.warn('[Objetos] Sin exploración de piezas:', e); }
      /* aviso al acercarte (una vez por visita; se reactiva al alejarte) */
      var cam = new THREE.Vector3();
      setInterval(function () {
        if (document.hidden || Museo.abierto) return;
        var c = modeloEl.sceneEl && modeloEl.sceneEl.camera; if (!c) return;
        c.getWorldPosition(cam);
        grupos.forEach(function (g) {
          var dd = Math.hypot(cam.x - g.x, cam.z - g.z);
          if (dd > 11) g.visto = false;
          else if (dd < 6 && !g.visto) {
            g.visto = true;
            mostrarAviso((g.texto ? g.texto + ' ' : '') + 'En la repisa: ' + g.piezas.map(function (p, k) { return (k + 1) + '. ' + p.n; }).join(' · ') + '. ' +
              (ESTA_TACTIL ? 'Toca una pieza para conocerla.' : 'Apunta a una pieza y pulsa E o haz clic para conocerla.'), 10000, { titulo: g.titulo, icono: 'mira' });
          }
        });
      }, 800);
      return grupos;
    }

    /* data.js: "maquetas: [ {…}, {…} ]" (la 1.ª en Punto_maqueta, la 2.ª en Punto_maqueta2…)
       o, como antes, una sola "maqueta: {…}" */
    function crear(modeloEl, sala) {
      if (!sala || !modeloEl) return;
      var lista = Array.isArray(sala.maquetas) ? sala.maquetas : Array.isArray(sala.maqueta) ? sala.maqueta : sala.maqueta ? [sala.maqueta] : [];
      var hechas = [];
      lista.forEach(function (conf, i) {
        try { var e = crearUna(modeloEl, sala, conf, i); if (e) hechas.push(e); }
        catch (er) { console.warn('[Maqueta] No se pudo armar la maqueta ' + (i + 1) + ':', er); }
      });
      return hechas[0];
    }
    function crearUna(modeloEl, sala, conf, num) {
      if (!conf || conf.mostrar === false) return;
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      var nomTema = String(conf.tema || 'salud').toLowerCase(), tema = TEMAS[nomTema];
      if (!tema) { console.warn('[Maqueta] No conozco el tema «' + conf.tema + '». Temas: ' + Object.keys(TEMAS).join(', ')); return; }
      o3.updateMatrixWorld(true);
      var nomEmpty = conf.punto || ('Punto_maqueta' + (num ? num + 1 : ''));
      var punto = buscarEmpty(o3, num + 1, conf.punto);
      if (!punto) { console.warn('[Maqueta] La maqueta «' + nomTema + '» necesita un empty "' + nomEmpty + '" en el modelo (en su zona, sobre su vitrina).'); return; }

      var pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3();
      punto.getWorldPosition(pos); punto.getWorldQuaternion(quat); punto.getWorldScale(esc);
      /* tamaño del empty (Display Size 1 → 2 × escala) */
      var ancho = Math.abs(esc.x) * 2, largo = Math.abs(esc.z) * 2, techo = pos.y + Math.abs(esc.y);
      /* se asienta sobre lo que haya debajo (la vitrina); si no hay nada, en la base del empty */
      var base = pos.y - Math.abs(esc.y);
      try {
        var r = new THREE.Raycaster(new THREE.Vector3(pos.x, techo + 0.05, pos.z), new THREE.Vector3(0, -1, 0), 0, techo - base + 0.1);
        if (r.layers) r.layers.enableAll();
        var golpes = r.intersectObject(o3, true).filter(function (h) { return h.object && h.object.isMesh && !h.object.userData.esUnion; });
        if (golpes.length) base = Math.max(base, golpes[0].point.y);
      } catch (e) {}
      var alto = Math.max(0.2, techo - base);

      semilla = 7 + num * 13;                              /* la 1.ª queda igual que siempre */
      var K = new Constructor(), anim = { humo: [], fuego: [], destello: [], pelota: [], letreros: [], moviles: [], puntos: [], textos: TEXTOS[nomTema] };
      K.luces = [];                                       /* ventanas y puertas que se encienden de noche */
      var nocheMq = false;
      var medidas = tema(K, anim);
      if (K.__rigs) { soltarRigs(anim, K.__rigs, null); K.__rigs = null; }
      anim.puntos.forEach(function (q) { var b = PUNTOS_BONITOS[q.titulo]; if (b) { q.nombre = b.nombre; q.ico = b.ico; q.vista = b.vista; if (b.corto != null) q.corto = b.corto; } if (!q.nombre) q.nombre = q.titulo; });
      var s = Math.min(ancho / medidas.ancho, largo / medidas.largo, alto / medidas.alto) * (conf.escala || 1);
      if (!(s > 0)) return;

      var nEncimadas = desempalmar(K.pos);                 /* sin caras que parpadeen */
      anim.moviles.forEach(function (m) { if (m.pos && m.pos.length) desempalmar(m.pos); });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K.pos), 3));
      /* los colores se escribieron como en pantalla (sRGB); si la sala maneja color lineal, se convierten */
      function aLineal(arr) {
        if (THREE.ColorManagement && THREE.ColorManagement.enabled) for (var i = 0; i < arr.length; i++) { var c = arr[i]; arr[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
        return arr;
      }
      geo.setAttribute('color', new THREE.BufferAttribute(aLineal(new Float32Array(K.col)), 3));
      geo.computeVertexNormals();                       /* triángulos sueltos → caras planas, como de maqueta */
      geo.computeBoundingSphere();
      /* MATERIAL: Lambert (luz difusa) en vez de Standard (PBR): para una maqueta de colores planos se ve
         igual y a la tarjeta de video le cuesta mucho menos por cada punto de la pantalla */
      var mat = new THREE.MeshLambertMaterial({ vertexColors: true });
      var malla = new THREE.Mesh(geo, mat);
      malla.name = 'maqueta-' + (conf.tema || 'salud');

      var raiz = new THREE.Group();
      raiz.add(malla);
      /* la base de madera mide 0.32 hacia abajo: se sube para que quede sobre la vitrina */
      raiz.position.set(pos.x, base + 0.32 * s + 0.002, pos.z);
      raiz.quaternion.copy(quat);
      raiz.scale.setScalar(s);
      if (conf.giro) raiz.rotateY(conf.giro * Math.PI / 180);

      /* RENDIMIENTO: lo que se repite (llamas, anillos, humo) va en UNA malla "instanciada" por tipo y
         todas las piezas con vida van juntas en UNA sola malla que se mueve en la tarjeta de video.
         Aquí cada cosa es un "títere" (posición, giro, tamaño) que no se dibuja; al final de cada cuadro
         volcar() pasa esos valores a las mallas reales. */
      function titere() { var o = new THREE.Object3D(); o.rotation.order = 'YXZ'; return o; }
      function instanciada(geoI, matI, lista) {
        if (!lista.length) return null;
        var im = new THREE.InstancedMesh(geoI, matI, lista.length);
        im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
        im.frustumCulled = false;                          /* las instancias se mueven: la caja de la malla base no sirve */
        raiz.add(im); return im;
      }

      /* fuego (brillo propio) */
      var llamas = [];
      anim.fuego.forEach(function (f) {
        var m = titere(); m.position.set(f[0], medidas.suelo + f[1] + 0.07 * (f[3] || 1), f[2]);
        if (f[3]) m.scale.setScalar(f[3]);
        llamas.push(m);
      });
      var imLlamas = instanciada(new THREE.ConeGeometry(0.05, 0.14, 6), new THREE.MeshBasicMaterial({ color: 0xff8a2a }), llamas);
      /* anillo de luz dorada a los pies de cada sanadora (para que destaque) */
      var anillos = [];
      var matAnillo = new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, opacity: 0.5, depthWrite: false, side: THREE.DoubleSide });
      anim.destello.forEach(function (d) {
        var an = titere(); an.rotation.x = -Math.PI / 2; an.position.set(d[0], medidas.suelo + d[1], d[2]);
        anillos.push(an);
      });
      var imAnillos = instanciada(new THREE.RingGeometry(0.36, 0.44, 32), matAnillo, anillos);
      /* la pelota de los niños (una sola malla) */
      var pelotas = [];
      anim.pelota.forEach(function (q) {
        var pe = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshLambertMaterial({ color: 0xd9452b }));
        pe.userData = q; pe.position.set(q.a[0], medidas.suelo + q.a[1], q.a[2]);
        raiz.add(pe); pelotas.push(pe);
      });
      /* humo: dos mallas instanciadas (humo y copal); se desvanece encogiéndose */
      var bocanadas = [], bocCopal = [];
      anim.humo.forEach(function (h, i) {
        for (var k = 0; k < 3; k++) {
          var mh = titere();
          mh.userData = { x: h[0], y: medidas.suelo + h[1], z: h[2], fase: k / 3 + i * 0.13, sube: h[3] === 'copal' ? 0.6 : 1.1, copal: h[3] === 'copal' };
          bocanadas.push(mh);
        }
      });
      var geoHumo = new THREE.SphereGeometry(0.07, 7, 5);
      var humoN = bocanadas.filter(function (b) { return !b.userData.copal; }), humoC = bocanadas.filter(function (b) { return b.userData.copal; });
      var imHumo = instanciada(geoHumo, new THREE.MeshBasicMaterial({ color: 0xd9d4cc, transparent: true, opacity: 0.32, depthWrite: false }), humoN);
      var imCopal = instanciada(geoHumo, new THREE.MeshBasicMaterial({ color: 0xf2efe8, transparent: true, opacity: 0.32, depthWrite: false }), humoC);

      /* ---------- piezas con vida: TODAS en una sola malla ----------
         Cada vértice sabe a qué pieza pertenece (mqId) y la tarjeta de video lo mueve con la posición,
         el giro y el tamaño de su pieza (dos vec4 por pieza). Antes: una malla (un dibujo) por pieza. */
      var moviles = [], totalV = 0;
      /* tope de la tarjeta de video: cada pieza con vida usa 2 "uniformes"; en equipos muy modestos se quitan
         primero los adornos (pájaros, mariposas, animalitos) para que nunca falle la maqueta entera */
      try {
        var rnd = modeloEl.sceneEl && modeloEl.sceneEl.renderer, maxU = rnd && rnd.capabilities && rnd.capabilities.maxVertexUniforms;
        if (maxU) {
          var cabe = Math.floor((maxU - 90) / 2), sobran = anim.moviles.filter(function (m) { return m.pos && m.pos.length; }).length - cabe;
          ['mariposa', 'vuela', 'picotea', 'deambula', 'mece', 'salta', 'sube', 'respira'].forEach(function (tq) {
            if (sobran <= 0) return;
            anim.moviles.forEach(function (m) { if (sobran > 0 && m.tipo === tq && m.pos && m.pos.length) { m.pos = []; sobran--; } });
          });
        }
      } catch (e) {}
      anim.moviles.forEach(function (m) {
        if (!m.pos.length) return;
        var me = titere();
        me.position.set(m.x, medidas.suelo + (m.y || 0), m.z);
        me.rotation.y = m.giro || 0;
        me.userData = m; m.idx = moviles.length;
        if (m.noche) me.scale.set(0.0001, 0.0001, 1);       /* solo sale de noche */
        if (m.ruta) {                                    /* largo de la ruta para ir y venir */
          var L = 0; m.tramos = [];
          for (var i = 1; i < m.ruta.length; i++) { var dx = m.ruta[i][0] - m.ruta[i - 1][0], dz = m.ruta[i][1] - m.ruta[i - 1][1], l = Math.sqrt(dx * dx + dz * dz); m.tramos.push(l); L += l; }
          m.largo = L;
        }
        totalV += m.pos.length / 3; moviles.push(me);
      });
      var mqA = [], mqB = [], mallaVida = null;
      if (moviles.length) {
        var pV = new Float32Array(totalV * 3), cV = new Float32Array(totalV * 3), iV = new Float32Array(totalV), o = 0;
        moviles.forEach(function (me) {
          var m = me.userData, n = m.pos.length / 3;
          pV.set(m.pos, o * 3); cV.set(m.col, o * 3);
          for (var k = 0; k < n; k++) iV[o + k] = m.idx;
          o += n; m.pos = m.col = null;                  /* ya no hacen falta: se libera la memoria */
          mqA.push(new THREE.Vector4()); mqB.push(new THREE.Vector4(0, 0, 1, 1));
        });
        var gV = new THREE.BufferGeometry();
        gV.setAttribute('position', new THREE.BufferAttribute(pV, 3));
        gV.setAttribute('color', new THREE.BufferAttribute(aLineal(cV), 3));
        gV.setAttribute('mqId', new THREE.BufferAttribute(iV, 1));
        gV.computeVertexNormals();
        gV.boundingSphere = geo.boundingSphere.clone(); gV.boundingSphere.radius *= 1.35;   /* cubre también a los pájaros */
        var matV = new THREE.MeshLambertMaterial({ vertexColors: true });
        var N = moviles.length;
        matV.onBeforeCompile = function (sh) {
          sh.uniforms.mqA = { value: mqA }; sh.uniforms.mqB = { value: mqB };
          sh.vertexShader = 'attribute float mqId;\nuniform vec4 mqA[' + N + '];\nuniform vec4 mqB[' + N + '];\n' +
            'vec3 mqGira(vec3 v, vec4 a, vec4 b) {\n' +
            '  float c = cos(b.y), s = sin(b.y); v = vec3(v.x * c - v.y * s, v.x * s + v.y * c, v.z);\n' +       /* Z */
            '  c = cos(b.x); s = sin(b.x); v = vec3(v.x, v.y * c - v.z * s, v.y * s + v.z * c);\n' +               /* X */
            '  c = cos(a.w); s = sin(a.w); return vec3(v.x * c + v.z * s, v.y, -v.x * s + v.z * c);\n}\n' +       /* Y */
            sh.vertexShader
              .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  int mqI = int(mqId + 0.5); vec4 mqa = mqA[mqI]; vec4 mqb = mqB[mqI];\n  objectNormal = normalize(mqGira(objectNormal / vec3(max(abs(mqb.z), 0.05), max(abs(mqb.w), 0.05), 1.0), mqa, mqb));')
              .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = mqGira(transformed * vec3(mqb.z, mqb.w, 1.0), mqa, mqb) + mqa.xyz;');
        };
        matV.customProgramCacheKey = function () { return 'maqueta-vida-' + N; };
        mallaVida = new THREE.Mesh(gV, matV);
        mallaVida.name = 'maqueta-vida';
        raiz.add(mallaVida);
      }
      /* pasa los títeres a las mallas reales (una vez por cuadro animado) */
      function volcar() {
        for (var i = 0; i < moviles.length; i++) {
          var me = moviles[i], p = me.position, r = me.rotation, e = me.scale;
          mqA[i].set(p.x, p.y, p.z, r.y); mqB[i].set(r.x, r.z, e.x, e.y);
        }
        function pasar(im, lista) { if (!im) return; for (var k = 0; k < lista.length; k++) { lista[k].updateMatrix(); im.setMatrixAt(k, lista[k].matrix); } im.instanceMatrix.needsUpdate = true; }
        pasar(imLlamas, llamas); pasar(imAnillos, anillos); pasar(imHumo, humoN); pasar(imCopal, humoC);
      }
      function sobreRuta(m, d) {                         /* punto y rumbo a "d" unidades del inicio */
        var r = m.ruta;
        for (var i = 0; i < m.tramos.length; i++) {
          if (d <= m.tramos[i] || i === m.tramos.length - 1) {
            var f = m.tramos[i] ? Math.min(1, d / m.tramos[i]) : 0, a = r[i], b = r[i + 1];
            sobreRuta.x = a[0] + (b[0] - a[0]) * f; sobreRuta.z = a[1] + (b[1] - a[1]) * f; sobreRuta.rumbo = Math.atan2(b[0] - a[0], b[1] - a[1]);
            return sobreRuta;                            /* sin crear objetos nuevos en cada cuadro */
          }
          d -= m.tramos[i];
        }
        sobreRuta.x = r[0][0]; sobreRuta.z = r[0][1]; sobreRuta.rumbo = 0;
        return sobreRuta;
      }
      function animarMovil(me, t) {
        var m = me.userData, f = m.fase, suelo = medidas.suelo + (m.y || 0);
        switch (m.tipo) {
          case 'camina': {
            var v = m.vel || 0.3, d = (t * v + f * m.largo) % (2 * m.largo), vuelta = d > m.largo;
            var p = sobreRuta(m, vuelta ? 2 * m.largo - d : d), paso = t * v * 22 + f;
            me.position.set(p.x, suelo + Math.abs(Math.sin(paso)) * 0.018, p.z);
            me.rotation.y = p.rumbo + (vuelta ? Math.PI : 0);
            me.rotation.z = Math.sin(paso) * 0.04;
            break;
          }
          case 'respira': me.scale.y = 1 + Math.sin(t * 1.6 + f) * 0.018; me.rotation.y = m.giro + Math.sin(t * 0.45 + f) * 0.12; break;
          case 'arrulla': me.rotation.z = Math.sin(t * 2.0 + f) * 0.07; me.rotation.y = m.giro + Math.sin(t * 0.5 + f) * 0.15; break;
          case 'soba': me.rotation.x = (0.5 + 0.5 * Math.sin(t * 2.4 + f)) * 0.14; break;
          case 'limpia': me.rotation.y = m.giro + Math.sin(t * 1.8 + f) * 0.38; me.rotation.x = Math.sin(t * 3.6 + f) * 0.04; break;
          case 'muele': me.rotation.x = (0.5 + 0.5 * Math.sin(t * 3.2 + f)) * 0.16; break;
          case 'salta': me.position.y = suelo + Math.abs(Math.sin(t * 3.1 + f)) * 0.07; break;
          case 'picotea': {
            var a = t * 0.35 + f, rx = m.rx || 0.2, rz = m.rz || 0.2;
            var x = m.x + Math.sin(a) * rx, z = m.z + Math.sin(a * 1.3 + 1) * rz;
            me.rotation.y = Math.atan2(Math.cos(a) * rx, Math.cos(a * 1.3 + 1) * 1.3 * rz);
            me.position.set(x, suelo, z);
            me.rotation.x = Math.pow(Math.max(0, Math.sin(t * 3.7 + f * 3)), 6) * 0.6;   /* picotazo */
            break;
          }
          case 'deambula': {
            var b = t * (m.vel || 0.3) + f, ex = m.rx || 0.3, ez = m.rz || 0.6;
            me.position.set(m.x + Math.sin(b) * ex, suelo + Math.abs(Math.sin(t * 9)) * 0.008, m.z + Math.sin(b * 0.7) * ez);
            me.rotation.y = Math.atan2(Math.cos(b) * ex, Math.cos(b * 0.7) * 0.7 * ez);
            break;
          }
          case 'mece': me.rotation.x = Math.sin(t * 1.7 + f) * 0.2 + Math.sin(t * 4.1 + f) * 0.05; break;
          case 'vuela': {
            var c = t * (m.vel || 0.25) + f, rr = m.radio || 2.5, sentido = (m.vel || 0.25) > 0 ? 1 : -1;
            me.position.set(m.x + Math.cos(c) * rr, suelo + Math.sin(t * 1.5 + f) * 0.12, m.z + Math.sin(c) * rr);
            me.rotation.y = Math.atan2(-Math.sin(c), Math.cos(c)) * 1 + (sentido > 0 ? 0 : Math.PI);
            me.rotation.z = -sentido * 0.3 + Math.sin(t * 10 + f) * 0.12;
            me.scale.x = 0.7 + 0.3 * Math.abs(Math.sin(t * 9 + f));       /* aleteo */
            break;
          }
          case 'mariposa':
            me.position.set(m.x + Math.sin(t * 0.9 + f) * 0.45, suelo + Math.sin(t * 2.3 + f) * 0.1, m.z + Math.sin(t * 0.7 + f * 2) * 0.35);
            me.rotation.y = t * 0.9 + f; me.scale.x = 0.25 + 0.75 * Math.abs(Math.sin(t * 16 + f));
            break;
          case 'sube': me.position.y = suelo + (0.5 + 0.5 * Math.sin(t * 0.7 + f)) * 0.2; break;
          case 'campana': me.rotation.x = Math.sin(t * 2.6) * 0.45 * Math.pow(Math.max(0, Math.sin(t * 0.22 + f)), 2); break;
          case 'manivela': me.rotation.z = -(t * 2.4 + f); break;          /* la manivela del molino de mano */
          case 'trabaja': {                                 /* el cuerpo de quien trabaja: se inclina, voltea y vuelve, al ritmo de sus brazos */
            var pc = t * (m.w || 2) + f + (m.dc || 0);
            me.rotation.x = (m.inc || 0) + (m.ci || 0) * Math.sin(pc);
            me.rotation.y = m.giro + (m.gy || 0) * Math.sin(pc * 0.5);
            me.position.y = suelo + (m.bo || 0) * Math.abs(Math.sin(pc));
            break;
          }
          case 'brazo': {                                   /* un brazo que trabaja: sale del hombro del cuerpo y lo sigue */
            var ph = t * (m.w || 3) + f, ax = m.bx + m.ax * Math.sin(ph), az = m.bz + m.az * Math.cos(ph);
            if (m.padre && m.padre.idx != null) {
              var pm = moviles[m.padre.idx], pr = pm.rotation, o = m.off;
              var cz = Math.cos(pr.z), sz = Math.sin(pr.z), x1 = o[0] * cz - o[1] * sz, y1 = o[0] * sz + o[1] * cz, z1 = o[2];
              var cx = Math.cos(pr.x), sx = Math.sin(pr.x), y2 = y1 * cx - z1 * sx, z2 = y1 * sx + z1 * cx;
              var cy = Math.cos(pr.y), sy = Math.sin(pr.y);
              me.position.set(pm.position.x + x1 * cy + z2 * sy, pm.position.y + y2, pm.position.z - x1 * sy + z2 * cy);
              me.rotation.y = pr.y; ax += pr.x; az += pr.z;
              if (pm.scale.x < 0.01) { me.scale.set(0.0001, 0.0001, 1); } else if (me.scale.x < 0.01) me.scale.set(1, 1, 1);
            }
            me.rotation.x = ax; me.rotation.z = az; break;
          }
          case 'atenta': me.scale.y = 1 + Math.sin(t * 1.4 + f) * 0.006; break;   /* respira sin moverse del lugar (sus brazos trabajan) */
          case 'ondea': me.rotation.y = m.giro + Math.sin(t * 1.7 + f) * 0.32 + Math.sin(t * 4.3 + f) * 0.06; break;   /* la bandera con el viento */
          case 'tren': {                                   /* llega, se detiene en la estación, sigue; luego regresa de reversa */
            var T = m.tren, TR = m.__tramos || (m.__tramos = [[T.z0, T.zS, 3], [T.zS, T.zS, 2.2], [T.zS, T.z1, 3], [T.z1, T.z1, 1.2], [T.z1, T.zS, 3], [T.zS, T.zS, 2.2], [T.zS, T.z0, 3], [T.z0, T.z0, 1.2]]);
            var tot = m.__tot || (m.__tot = TR.reduce(function (a, q) { return a + q[2]; }, 0)), u = ((t / (m.ciclo || 60) + f / 6.283) % 1) * tot;
            for (var ti = 0; ti < TR.length; ti++) {
              if (u <= TR[ti][2] || ti === TR.length - 1) { var pq = Math.min(1, u / TR[ti][2]), e = pq * pq * (3 - 2 * pq); me.position.set(m.x, suelo, TR[ti][0] + (TR[ti][1] - TR[ti][0]) * e); break; }
              u -= TR[ti][2];
            }
            break;
          }
        }
        if (m.noche) { var kn = nocheMq ? 1 : 0.0001; me.scale.x = kn; me.scale.y = kn; }
      }
      /* letreros pintados a mano ("PARTERA", "HUESERA"…): todos en UNA textura y UNA malla */
      if (anim.letreros.length) try {
        var AL = 1024, HS = 268, atlas = document.createElement('canvas');
        atlas.width = AL; atlas.height = HS * anim.letreros.length;
        var cL = atlas.getContext('2d');
        var posL = [], uvL = [], norL = [];
        anim.letreros.forEach(function (q, i) {
          var y0 = i * HS, WL = AL, HL = HS;
          cL.save(); cL.translate(0, y0);
          var fx = (q.ancho / q.alto) / (WL / HL);       /* el letrero puede ser más largo o más alto que la tira: el texto se compensa */
          var conTexto = function (dibuja) { cL.save(); if (fx > 1.05) { cL.translate(WL / 2, 0); cL.scale(1 / fx, 1); cL.translate(-WL / 2, 0); } else if (fx < 0.95) { cL.translate(0, HL / 2); cL.scale(1, fx); cL.translate(0, -HL / 2); } dibuja(fx > 1.05 ? fx : 1); cL.restore(); };
          if (q.pintado) {                                 /* rótulo pintado a mano sobre la cal, como los de las tiendas del valle */
            cL.fillStyle = '#efe6d2'; cL.fillRect(0, 0, WL, HL);
            for (var mc = 0; mc < 40; mc++) { cL.fillStyle = 'rgba(120,95,60,' + (0.04 + Math.random() * 0.06) + ')'; cL.fillRect(Math.random() * WL, Math.random() * HL, 6 + Math.random() * 30, 2 + Math.random() * 8); }
            cL.strokeStyle = '#8e3424'; cL.lineWidth = 6; cL.strokeRect(10, 10, WL - 20, HL - 20);
            conTexto(function (k) {
              cL.textAlign = 'center'; cL.fillStyle = '#8e3424';
              cL.font = '800 ' + Math.round(HL * (q.sub ? 0.48 : 0.62)) + 'px ' + FUENTES.serif;
              cL.fillText(q.texto, WL / 2, HL * (q.sub ? 0.56 : 0.72), (WL - 50) * k);
              if (q.sub) { cL.fillStyle = '#2f4a6a'; cL.font = 'italic 700 ' + Math.round(HL * 0.24) + 'px ' + FUENTES.serif; cL.fillText(q.sub, WL / 2, HL * 0.86, (WL - 80) * k); }
            });
          } else {
          var gL = cL.createLinearGradient(0, 0, 0, HL); gL.addColorStop(0, '#7a4f2c'); gL.addColorStop(1, '#5a3820');
          cL.fillStyle = gL; cL.fillRect(0, 0, WL, HL);
          for (var v = 0; v < 26; v++) { cL.strokeStyle = 'rgba(30,15,5,' + (0.1 + Math.random() * 0.15) + ')'; cL.lineWidth = 2; cL.beginPath(); var yv = Math.random() * HL; cL.moveTo(0, yv); cL.bezierCurveTo(WL * 0.3, yv + 8, WL * 0.6, yv - 8, WL, yv + 4); cL.stroke(); }
          cL.strokeStyle = '#e9dcc0'; cL.lineWidth = 8; cL.strokeRect(14, 14, WL - 28, HL - 28);
          cL.textAlign = 'center'; cL.fillStyle = '#f3ead6';
          cL.font = '800 ' + Math.round(HL * (q.sub ? 0.46 : 0.6)) + 'px ' + FUENTES.serif;
          cL.fillText(q.texto, WL / 2, HL * (q.sub ? 0.56 : 0.7), WL - 60);
          if (q.sub) { cL.fillStyle = '#e8c76a'; cL.font = 'italic 600 ' + Math.round(HL * 0.2) + 'px ' + FUENTES.serif; cL.fillText(q.sub, WL / 2, HL * 0.84, WL - 80); }
          }
          cL.restore();
          /* su rectángulo en la maqueta: frente a la tabla de madera (que ya va en la pieza fija) */
          var gq = q.giro || 0, c = Math.cos(gq), sn = Math.sin(gq), w = q.ancho / 2, h = q.alto / 2;
          var cx = q.x + sn * 0.017, cy = medidas.suelo + q.y, cz = q.z + c * 0.017;
          var v0 = 1 - (i + 1) * HS / atlas.height, v1 = 1 - i * HS / atlas.height;
          function P(lx, ly) { return [cx + c * lx, cy + ly, cz - sn * lx]; }
          var A = P(-w, -h), B = P(w, -h), C = P(w, h), D = P(-w, h);
          [A, B, C, A, C, D].forEach(function (p) { posL.push(p[0], p[1], p[2]); norL.push(sn, 0, c); });
          uvL.push(0, v0, 1, v0, 1, v1, 0, v0, 1, v1, 0, v1);
        });
        var tL = new THREE.CanvasTexture(atlas); if ('colorSpace' in tL && THREE.SRGBColorSpace) tL.colorSpace = THREE.SRGBColorSpace;
        tL.anisotropy = 4;
        var gL2 = new THREE.BufferGeometry();
        gL2.setAttribute('position', new THREE.BufferAttribute(new Float32Array(posL), 3));
        gL2.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(norL), 3));
        gL2.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvL), 2));
        raiz.add(new THREE.Mesh(gL2, new THREE.MeshLambertMaterial({ map: tL })));
      } catch (e) { console.warn('[Maqueta] Letreros no disponibles:', e); }
      volcar();                                          /* posiciones de arranque (aunque la maqueta se quede quieta) */

      /* ---------- TELÓN PINTADO AL FONDO (como en los dioramas de museo) ---------- */
      if (medidas.telon && conf.telon !== false) try {
        var altoT = Math.min(2.5, alto / s - 0.15);                  /* cabe en la altura del empty; si no hay, no se pone */
        if (altoT > 0.8) {
          medidas.__telon = true;
          var cvT = pintarTelon(medidas.telon), tT = new THREE.CanvasTexture(cvT);
          if ('colorSpace' in tT && THREE.SRGBColorSpace) tT.colorSpace = THREE.SRGBColorSpace;
          tT.anisotropy = 4;
          var gT = new THREE.PlaneGeometry(medidas.ancho, altoT), zT = -medidas.largo / 2 + 0.02;
          var lienzoT = new THREE.Mesh(gT, new THREE.MeshLambertMaterial({ map: tT }));
          lienzoT.position.set(0, altoT / 2, zT); lienzoT.name = 'maqueta-telon'; raiz.add(lienzoT);
          var dorsoT = new THREE.Mesh(new THREE.BoxGeometry(medidas.ancho + 0.12, altoT + 0.1, 0.05), new THREE.MeshLambertMaterial({ color: 0x47291a }));
          dorsoT.position.set(0, altoT / 2, zT - 0.035); raiz.add(dorsoT);
          var marcoT = new THREE.Mesh(new THREE.BoxGeometry(medidas.ancho + 0.2, 0.08, 0.12), new THREE.MeshLambertMaterial({ color: 0xb8913e }));
          marcoT.position.set(0, altoT + 0.04, zT - 0.02); raiz.add(marcoT);
        }
      } catch (e) { console.warn('[Maqueta] Sin telón:', e); }

      /* ---------- NOCHE: ventanas encendidas y el farol del esposo (apagados de día) ---------- */
      var ventanasNoche = null, farolNoche = null, halo = null, nocturnos = moviles.filter(function (me) { return me.userData.noche; });
      try {
        if (K.luces.length) {
          var pv = [], cv2 = [];
          K.luces.forEach(function (l) {
            var nx = l.n[0] - l.p[0], nz = l.n[2] - l.p[2], ln = Math.hypot(nx, nz) || 1; nx /= ln; nz /= ln;
            var tx = nz, tz = -nx, w = l.w / 2, h = l.h / 2, y = l.p[1];          /* la pieza fija ya está en su lugar */
            var Q = function (a, b) { return [l.p[0] + tx * a, y + b, l.p[2] + tz * a]; };
            var A = Q(-w, -h), B = Q(w, -h), C = Q(w, h), D = Q(-w, h);
            [A, B, C, A, C, D].forEach(function (q) { pv.push(q[0], q[1], q[2]); });
            var cc = l.puerta ? [1.0, 0.62, 0.25] : [1.0, 0.78, 0.38];
            for (var k = 0; k < 6; k++) cv2.push(cc[0], cc[1], cc[2]);
          });
          var gN = new THREE.BufferGeometry();
          gN.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pv), 3));
          gN.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cv2), 3));
          ventanasNoche = new THREE.Mesh(gN, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 }));
          ventanasNoche.visible = false; ventanasNoche.name = 'maqueta-ventanas';
          raiz.add(ventanasNoche);
        }
        if (nocturnos.length) {
          farolNoche = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd27a, toneMapped: false }));
          halo = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffb347, transparent: true, opacity: 0.28, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
          farolNoche.add(halo); farolNoche.visible = false; raiz.add(farolNoche);
        }
      } catch (e) { console.warn('[Maqueta] Sin noche:', e); }
      function moverFarol() {
        if (!farolNoche || !nocturnos.length) return;
        var me = nocturnos[0], f = me.userData.farol || [0, 0.4, 0.5], c = Math.cos(me.rotation.y), sn = Math.sin(me.rotation.y);
        farolNoche.position.set(me.position.x + c * f[0] + sn * f[2], me.position.y + f[1], me.position.z - sn * f[0] + c * f[2]);
        var k = 0.85 + Math.sin(performance.now() / 90) * 0.06 + Math.sin(performance.now() / 37) * 0.04;   /* la flama tiembla */
        if (halo) halo.scale.setScalar(k);
      }

      /* cédula: en el lado largo que mira hacia el centro del edificio */
      try {
        var cj = cedula(conf, sala);
        var caja = new THREE.Box3().setFromObject(o3), centro = caja.getCenter(new THREE.Vector3());
        var haciaCentro = centro.sub(pos); haciaCentro.y = 0;
        var invQ = quat.clone().invert(); haciaCentro.applyQuaternion(invQ);
        var lado = Math.abs(haciaCentro.x) * largo > Math.abs(haciaCentro.z) * ancho ? 'x' : 'z';
        var signo = (lado === 'x' ? haciaCentro.x : haciaCentro.z) >= 0 ? 1 : -1;
        /* atril de latón colgado del borde de la base: baja hacia afuera 20° y mira hacia arriba,
           así se lee bien desde donde está la gente (más arriba que la maqueta) */
        var L = 0.8, inc = 20 * Math.PI / 180, anchoC = L * cj.ratio;
        var atril = new THREE.Group();
        var mitad = lado === 'x' ? medidas.ancho / 2 : medidas.largo / 2;
        atril.rotation.y = lado === 'x' ? (signo > 0 ? Math.PI / 2 : -Math.PI / 2) : (signo > 0 ? 0 : Math.PI);
        atril.position.set(lado === 'x' ? signo * mitad : 0, 0, lado === 'z' ? signo * mitad : 0);
        var placa = new THREE.Mesh(new THREE.PlaneGeometry(anchoC, L), new THREE.MeshLambertMaterial({ map: cj.tex }));
        placa.rotation.x = -(Math.PI / 2 - inc);
        placa.position.set(0, -Math.sin(inc) * L / 2 + 0.012, Math.cos(inc) * L / 2);
        var marco = new THREE.Mesh(new THREE.BoxGeometry(anchoC + 0.08, 0.04, L + 0.06), new THREE.MeshLambertMaterial({ color: 0x47291a }));
        marco.rotation.x = inc;
        marco.position.set(0, -Math.sin(inc) * L / 2 - 0.012, Math.cos(inc) * L / 2);
        atril.add(marco); atril.add(placa);
        raiz.add(atril);
      } catch (e) { console.warn('[Maqueta] Sin cédula:', e); }

      /* PIEZA PRINCIPAL: una franja de luz dorada al pie de la base (más intensa mientras no la has visto) */
      var luzPrincipal = null;
      try {
        var mLuz = new THREE.MeshBasicMaterial({ color: 0xffcf6a, transparent: true, opacity: 0.6, toneMapped: false, depthWrite: false });
        luzPrincipal = new THREE.Group();
        var aw = medidas.ancho / 2 + 0.06, al = medidas.largo / 2 + 0.06, gr = 0.07;
        [[0, al, medidas.ancho + 0.24, gr], [0, -al, medidas.ancho + 0.24, gr], [aw, 0, gr, medidas.largo + 0.12], [-aw, 0, gr, medidas.largo + 0.12]].forEach(function (q) {
          var m = new THREE.Mesh(new THREE.BoxGeometry(q[2], 0.035, q[3]), mLuz); m.position.set(q[0], -0.3, q[1]); luzPrincipal.add(m);
        });
        luzPrincipal.userData.mat = mLuz; raiz.add(luzPrincipal);
      } catch (e) { luzPrincipal = null; }

      var ent = document.createElement('a-entity');
      ent.id = num ? 'maqueta-' + (num + 1) : 'maqueta';
      /* su sección (por su "lugar") y su ancla para la guía, las huellas, el plano y el recorrido */
      try {
        var secN = 0, infoS = (Museo.sala && Museo.sala.infoSecciones) || {}, lugarN = sinAcentos(conf.lugar || '');
        Object.keys(infoS).forEach(function (k) { if (!secN && lugarN && infoS[k] && sinAcentos(infoS[k].nombre || '') === lugarN) secN = +k; });
        if (secN) {
          var itemMq = { __id: 'maqueta:' + (num + 1), titulo: limpiarTexto(conf.titulo) || 'Maqueta', tipo: 'maqueta', esMaqueta: true, seccion: secN, lugar: conf.lugar, descripcion: limpiarTexto(conf.texto) || '',
            __abrir: function () { if (ent.__vista) ent.__vista.abrir(); } };
          var ancla = new THREE.Object3D(), cen = new THREE.Box3().setFromObject(o3).getCenter(new THREE.Vector3()), dirC = cen.sub(pos); dirC.y = 0;
          if (dirC.lengthSq() < 1e-4) dirC.set(0, 0, 1); dirC.normalize();
          ancla.position.set(pos.x, base, pos.z); ancla.lookAt(pos.x + dirC.x, base, pos.z + dirC.z); ancla.updateMatrixWorld(true);
          var mqEl = { __esMaqueta: true, object3D: ancla, dataset: {}, __obra: { item: itemMq, indice: -1, punto: nomEmpty, caja: { h: 2.4 }, seccion: secN, tipoPunto: 'maqueta', ordenPunto: -1 } };
          ent.__item = itemMq; ent.__ancla = mqEl;
          MAQUETAS_GUIA.push(mqEl);
          Progreso.agregar([itemMq]);
          if (Progreso.visto(itemMq) && luzPrincipal) luzPrincipal.userData.mat.opacity = 0.25;
        }
      } catch (e) { console.warn('[Maqueta] No se pudo sumar al recorrido:', e); }
      ent.setAttribute('sin-colision', '');
      modeloEl.sceneEl.appendChild(ent);
      var poner = function () {
        ent.setObject3D('mesh', raiz);
        try { ent.__vista = vistaDeCerca(ent, raiz, conf, sala, medidas, anim); } catch (e) { console.warn('[Maqueta] Sin aviso ni vista de cerca:', e); }
        var t0 = performance.now();
        ent.__tick = function () {
          var t = (performance.now() - t0) / 1000;
          llamas.forEach(function (m, i) { var b = m.userData.base || (m.userData.base = m.scale.x), k = 0.8 + Math.sin(t * 11 + i * 2) * 0.15 + Math.sin(t * 23 + i) * 0.08; m.scale.set(b, b * k, b); });
          var pA = 0.5 + 0.5 * Math.sin(t * 2.2); matAnillo.opacity = 0.25 + 0.45 * pA;
          anillos.forEach(function (m) { m.scale.setScalar(1 + 0.12 * pA); });
          for (var mv = 0; mv < moviles.length; mv++) animarMovil(moviles[mv], t);
          pelotas.forEach(function (m) { var u = m.userData, f = (t * 0.55) % 2, ida = f < 1 ? f : 2 - f; m.position.set(u.a[0] + (u.b[0] - u.a[0]) * ida, medidas.suelo + u.a[1] + Math.sin(ida * Math.PI) * u.alto + 0.03, u.a[2] + (u.b[2] - u.a[2]) * ida); });
          bocanadas.forEach(function (m) {
            var u = m.userData, f = (t * 0.22 + u.fase) % 1;
            m.position.set(u.x + Math.sin((t + u.fase * 7) * 0.9) * 0.08 * f, u.y + f * u.sube, u.z + Math.cos((t + u.fase * 5) * 0.7) * 0.06 * f);
            m.scale.setScalar(Math.max(0.001, (0.6 + f * 1.8) * Math.min(1, f * 6) * (1 - f * f)));
          });
          if (nocheMq) moverFarol();
          volcar();
        };
        /* DÍA Y NOCHE (botón «Noche» de la vista de cerca) */
        ent.__noche = function (on) {
          nocheMq = !!on;
          if (ventanasNoche) ventanasNoche.visible = nocheMq;
          if (farolNoche) farolNoche.visible = nocheMq;
          nocturnos.forEach(function (me) {
            var k = nocheMq ? 1 : 0.0001; me.scale.x = k; me.scale.y = k;
            if (nocheMq && maquetaQuieta() && me.userData.ruta) {          /* sin animaciones: se queda a medio camino */
              var p = sobreRuta(me.userData, me.userData.largo * 0.45);
              me.position.set(p.x, medidas.suelo, p.z); me.rotation.y = p.rumbo;
            }
          });
          if (nocheMq) moverFarol();
          volcar();
        };
        /* luces para la vista de cerca: fogones y veladoras (fijas) y el farol (se mueve) */
        ent.__lucesNoche = function () { return llamas.map(function (m) { return m.position.clone(); }); };
        ent.__farol = function () { return farolNoche ? farolNoche.position : null; };
        /* RENDIMIENTO: lo que no se mueve no recalcula su posición en cada cuadro y nada de la
           maqueta entra en los rayos de la sala (piso, paredes, mira): son ~48 mil triángulos */
        raiz.traverse(function (o) {
          if (o.isMesh) o.raycast = function () {};
          if (o !== raiz && o !== farolNoche && o !== halo && !o.userData.tipo && moviles.indexOf(o) < 0 && llamas.indexOf(o) < 0 && anillos.indexOf(o) < 0 && pelotas.indexOf(o) < 0 && bocanadas.indexOf(o) < 0) { o.updateMatrix(); o.matrixAutoUpdate = false; }
        });
        /* La vida de la maqueta va en el mismo cuadro que el motor (componente "maqueta-vida"):
           solo se anima si estás cerca y la tienes a la vista, a ~30 cuadros por segundo, y se queda
           quieta con "Animaciones: pocas o nada" (o menos movimiento en el sistema). */
        var quieta = maquetaQuieta(), revisado = 0, ultimo = 0, frustum = new THREE.Frustum(), mpv = new THREE.Matrix4(), esfera = new THREE.Sphere();
        var radioM = Math.max(medidas.ancho, medidas.largo) / 2 + 1;
        ent.__vida = function (ahora, forzar) {
          if (ahora - revisado > 500) { revisado = ahora; quieta = maquetaQuieta(); }
          if (quieta || ahora - ultimo < 32) return;
          if (!forzar) {
            var cam = ent.sceneEl && ent.sceneEl.camera; if (!cam) return;
            raiz.getWorldPosition(esfera.center); esfera.radius = radioM * raiz.scale.x;
            var cp = cam.getWorldPosition(mpv.__v || (mpv.__v = new THREE.Vector3()));
            if (cp.distanceTo(esfera.center) > (+CONFIG.maquetaDistancia || 18) + esfera.radius) return;   /* lejos: no se anima */
            mpv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frustum.setFromProjectionMatrix(mpv);
            if (!frustum.intersectsSphere(esfera)) return;                                                   /* no la ves: no se anima */
          }
          ultimo = ahora; ent.__tick();
        };
        /* dic. 2026: LEJOS NO SE DIBUJA. Cada maqueta suma ~40 mil triángulos y unas 13 llamadas de dibujo; con las
           cinco a la vista la tarjeta de video daba tirones de 40–100 ms. Más allá de cierta distancia (alta 26 m,
           media 19 m, baja 14 m; CONFIG.maquetaVerHasta para fijarla) no se dibuja: desde ahí ya casi no se distingue.
           Se revisa 2–3 veces por segundo (casi nada de trabajo) y al abrir una ficha o «Ver de cerca» se queda visible. */
        var vCam = new THREE.Vector3(), vCen = new THREE.Vector3(), dibujada = false, testigos = [];
        /* nunca se oculta una maqueta que la tarjeta de video todavía no ha dibujado: si se ocultaba antes, la primera
           vez que aparecía había que preparar de golpe sus materiales y piezas (tirones de ~200 ms) */
        raiz.traverse(function (o) {
          if (!o.isMesh || testigos.length >= 6) return;
          var antes = o.onBeforeRender;
          o.onBeforeRender = function () { dibujada = true; if (antes) return antes.apply(this, arguments); };
          testigos.push(o);
        });
        if (!testigos.length) dibujada = true;
        setInterval(function () {
          if (document.hidden || !raiz.parent) return;
          if (!dibujada && raiz.visible) return;
          var cam = ent.sceneEl && ent.sceneEl.camera; if (!cam) return;
          var ver = true;
          if (!Museo.abierto) {
            var G = S3D.Gama, lim = +CONFIG.maquetaVerHasta || (G && G.alMenos ? (G.alMenos('alta') ? 26 : G.alMenos('media') ? 19 : 14) : 22);
            raiz.getWorldPosition(vCen); cam.getWorldPosition(vCam);
            ver = vCam.distanceTo(vCen) < lim + radioM * raiz.scale.x;
          }
          if (raiz.visible !== ver) { raiz.visible = ver; try { if (typeof actividad === 'function') actividad(120); } catch (e) {} }
        }, 400);
        /* En la sala la maqueta se queda QUIETA: no se registra nada que corra en cada cuadro (cero trabajo).
           Cobra vida solo al abrir "Ver de cerca" (o en la sala si CONFIG.maquetaVivaEnSala es true). */
        if (CONFIG.maquetaVivaEnSala === true) {
          if (!AFRAME.components['maqueta-vida']) AFRAME.registerComponent('maqueta-vida', { tick: function (t) { if (this.el.__vida) this.el.__vida(t); } });
          ent.setAttribute('maqueta-vida', '');
        }
      };
      if (ent.hasLoaded) poner(); else ent.addEventListener('loaded', poner, { once: true });
      if (DEPURAR) console.log('[Maqueta] «' + nomTema + '» en ' + (punto.name || nomEmpty) + ': ' + ancho.toFixed(2) + ' × ' + largo.toFixed(2) + ' m, alto disponible ' + alto.toFixed(2) + ' m, escala ' + s.toFixed(3) + ', ' + (K.pos.length / 9) + ' triángulos fijos y ' + moviles.length + ' piezas con vida.');
      return ent;
    }

    /* ======================================================================
       JARDÍN DEL VALLE (empties "vegetacion", "vegetacion2"… y "arbol" del .glb)
       Las plantas que se veían en el Valle de Teotihuacán y Tecámac entre 1905 y 1990, en 3D:
         · MUROS DE ÓRGANOS (cercas vivas de Pachycereus marginatus, con sus costillas y sus puntas),
         · MAGUEYES pulqueros (algunos con su QUIOTE en flor), NOPALES con tunas, BIZNAGAS en flor,
           IZOTES (palma de flor blanca), SÁBILA, CEMPASÚCHIL, MIRASOLES, DALIAS, zacate y tezontle,
         · y en el empty "arbol" un PIRUL, el árbol de estos lados: tronco torcido, ramas colgantes
           y racimos de frutitos rosados.
       Cómo se acomoda:
         · Se toma el tamaño del empty (Display Size 1): ancho = escala X × 2, fondo = escala Y × 2 de
           Blender; la ALTURA de las plantas es la escala Z de Blender, medida desde el piso hacia
           arriba, así que nada atraviesa el piso ni se sale del empty.
         · Si el empty está dentro de una jardinera con borde, se rellena de tierra hasta abajo del borde.
       Ligero: todo el jardín de cada empty es UNA sola pieza (una llamada de dibujo, sin texturas,
       sin luces ni sombras propias, no se mueve y la mira no lo toca). CONFIG.jardin = false lo quita.
       ====================================================================== */
    var PJ = {
      organo: hex('#4f7d3e'), organoSurco: hex('#3a6230'), organoPunta: hex('#9aa486'), organoBase: hex('#8b8170'), organoFlor: hex('#c8476a'),
      maguey: hex('#6f9a88'), magueyClaro: hex('#86ad9a'), magueyOsc: hex('#56806f'), magueySeco: hex('#b39a5e'), espina: hex('#3a2a1e'),
      quiote: hex('#8a7a4a'), quioteFlor: hex('#e3b52c'),
      nopal: hex('#5f9140'), nopalClaro: hex('#78a650'), nopalViejo: hex('#8c8566'), tuna: [hex('#c2335a'), hex('#a42746'), hex('#d4a23a'), hex('#9dbb4a')],
      biznaga: hex('#5d7f4a'), biznagaSurco: hex('#46663a'), biznagaLana: hex('#d8cfae'), biznagaFlor: [hex('#f0c43a'), hex('#d8467a')],
      izote: hex('#5e7f45'), izoteSeco: hex('#a08a5c'), izoteTronco: hex('#7a6a55'), izoteFlor: hex('#f2ecd6'),
      sabila: hex('#8fb28a'), sabilaOsc: hex('#73966f'),
      hoja: hex('#4a7a34'), hojaOsc: hex('#3a6129'), tallo: hex('#5d8a3e'),
      cempa: [hex('#f08a1c'), hex('#f2a516'), hex('#e8761a')], mirasol: [hex('#e36aa6'), hex('#f2eef0'), hex('#b4407e'), hex('#f0a6c8')], centro: hex('#e9c23c'),
      dalia: [hex('#b8263e'), hex('#8e3a8a'), hex('#e0567a'), hex('#f0b030')],
      zacate: hex('#9a9a52'), zacateVerde: hex('#7f9a48'), tezontle: [hex('#7a3b2a'), hex('#5e3328'), hex('#8a4a32')], basalto: hex('#55524d'),
      tierra: hex('#6b4a32'), tierraOsc: hex('#563a26'),
      pirulTronco: hex('#5e4a3c'), pirulTroncoOsc: hex('#4a3a2f'), pirul: [hex('#6f8a3c'), hex('#5b7a32'), hex('#82a04a'), hex('#4c6630')], pirulFruto: [hex('#d0587a'), hex('#c2405e'), hex('#e07a90')]
    };

    /* columna con costillas (órgano y biznaga): anillos en estrella, con su punta redondeada */
    function columnaCostillas(K, h, r, cost, colCresta, colSurco, colPunta, segs, inclina, colTope) {
      var n = cost * 2, anillos = [];
      var punto = function (k, y, rr) { var a = k / n * Math.PI * 2, rad = (k % 2 ? rr * 0.74 : rr); return [Math.cos(a) * rad + inclina * (y / h) * (y / h), y, Math.sin(a) * rad]; };
      for (var i = 0; i <= segs; i++) {
        var y = i / segs * h, rr = r * (1 - 0.06 * i / segs);
        var an = []; for (var k = 0; k < n; k++) an.push(punto(k, y, rr)); anillos.push(an);
      }
      var cupula = [[h + r * 0.3, 0.78], [h + r * 0.55, 0.42]];      /* la punta se cierra en dos anillos */
      cupula.forEach(function (q) { var an = []; for (var k = 0; k < n; k++) an.push(punto(k, q[0], r * q[1] * 0.94)); anillos.push(an); });
      for (var j = 0; j < anillos.length - 1; j++) {
        var punta = j >= segs;
        for (var k2 = 0; k2 < n; k2++) {
          var a0 = anillos[j][k2], a1 = anillos[j][(k2 + 1) % n], b1 = anillos[j + 1][(k2 + 1) % n], b0 = anillos[j + 1][k2];
          K.cuad(a0, a1, b1, b0, punta ? (colTope ? (k2 % 2 ? colSurco : colCresta) : colPunta) : (k2 % 2 ? colSurco : colCresta));
        }
      }
      var ult = anillos[anillos.length - 1], tope = [inclina, h + r * 0.68, 0];
      for (var k3 = 0; k3 < n; k3++) K.tri(ult[k3], ult[(k3 + 1) % n], tope, colTope || colPunta);
    }
    /* un órgano: columna con costillas, la base leñosa y, a veces, flores rosas en la punta */
    function tono(c, k) { return [Math.min(1, c[0] * k), Math.min(1, c[1] * k), Math.min(1, c[2] * k * 0.97)]; }
    function organoJ(K, h, r, flor) {
      var k = entre(0.86, 1.12);                                      /* cada columna con su verde */
      K.en(0, 0.06, 0, 0, function () { this.cilindro(r * 0.9, r * 1.02, 0.12, 7, PJ.organoBase, true); });
      columnaCostillas(K, h - r * 0.68, r, 6, tono(PJ.organo, k), tono(PJ.organoSurco, k), PJ.organoPunta, 3, entre(-0.04, 0.04));
      if (flor) for (var f = 0; f < 3; f++) { var a = entre(0, 6.28); K.en(Math.cos(a) * r * 0.9, h - r * entre(1.2, 3), Math.sin(a) * r * 0.9, 0, function () { this.esfera(0.028, 5, 3, PJ.organoFlor); }); }
    }
    /* el muro de órganos: cerca viva, columnas pegadas unas a otras a lo largo de X */
    function muroOrganos(K, largo, hMax) {
      var x = -largo / 2;
      while (x < largo / 2) {
        var r = entre(0.085, 0.11), joven = azar() < 0.12;
        var h = joven ? hMax * entre(0.25, 0.45) : hMax * entre(0.72, 1);
        K.en(x + r, 0, entre(-0.03, 0.03), 0, function () { organoJ(this, h, r, !joven && azar() < 0.18); });
        if (!joven && azar() < 0.1) K.en(x + r, 0, (azar() < 0.5 ? -1 : 1) * r * 1.6, 0, function () { organoJ(this, h * entre(0.35, 0.6), r * 0.85, false); });   /* hijuelo al pie */
        x += r * 2 + entre(0.0, 0.025);
      }
    }
    /* grupo de órganos (candelabro), del alto que haya */
    function organosGrupo(K, radio, hMax) {
      var n = 5 + Math.floor(azar() * 3);
      for (var i = 0; i < n; i++) {
        var a = i / n * 6.28 + entre(-0.3, 0.3), d = i === 0 ? 0 : radio * entre(0.35, 0.75), r = entre(0.085, 0.11);
        K.en(Math.cos(a) * d, 0, Math.sin(a) * d, 0, function () { organoJ(this, hMax * (i === 0 ? 1 : entre(0.45, 0.9)), r, azar() < 0.3); });
      }
    }
    /* hoja de maguey: carnosa, en V, que se arquea hacia afuera, con su espina en la punta */
    function hojaMaguey(K, largo, ancho, elev, col) {
      var segs = 3, x = 0, y = 0, e = elev, pts = [];
      for (var i = 0; i <= segs; i++) {
        var t = i / segs, w = ancho * (i === 0 ? 0.65 : (1 - Math.pow(t, 1.4)) * (0.9 + 0.3 * (1 - t)));
        pts.push({ x: x, y: y, w: w, hundido: w * 0.35 });
        x += Math.cos(e) * largo / segs; y += Math.sin(e) * largo / segs; e -= 0.22;
      }
      for (var j = 0; j < segs; j++) {
        var p = pts[j], q = pts[j + 1];
        var L0 = [p.x, p.y, -p.w], M0 = [p.x, p.y - p.hundido, 0], R0 = [p.x, p.y, p.w];
        var L1 = [q.x, q.y, -q.w], M1 = [q.x, q.y - q.hundido, 0], R1 = [q.x, q.y, q.w];
        K.cuad(L0, M0, M1, L1, col); K.cuad(M0, R0, R1, M1, col);
      }
      var u = pts[segs], ep = [u.x + Math.cos(e) * largo * 0.06, u.y + Math.sin(e) * largo * 0.06, 0];
      K.tri([u.x, u.y, -0.004], [u.x, u.y, 0.004], ep, PJ.espina);
    }
    /* maguey pulquero: tres vueltas de hojas; con "quiote" (el tallo de flores) si se le da altura */
    function magueyJ(K, R, quiote) {
      var vueltas = [[11, 1.0, 0.3, 1.0], [8, 0.82, 0.75, 0.85], [6, 0.58, 1.15, 0.7]];
      vueltas.forEach(function (v, iv) {
        for (var i = 0; i < v[0]; i++) {
          var a = i / v[0] * Math.PI * 2 + iv * 0.4 + entre(-0.12, 0.12), col = quiote && iv === 0 && azar() < 0.6 ? PJ.magueySeco : (azar() < 0.4 ? PJ.magueyClaro : (azar() < 0.5 ? PJ.maguey : PJ.magueyOsc));
          K.guardar().mover(0, 0.02 + iv * R * 0.04, 0).girarY(a);
          hojaMaguey(K, R * v[1] * entre(0.9, 1.05), R * 0.11 * v[3], v[2] + entre(-0.1, 0.1), col);
          K.soltar();
        }
      });
      K.en(0, R * 0.12, 0, 0, function () { this.cilindro(R * 0.05, R * 0.1, R * 0.24, 6, PJ.magueyOsc); });
      if (quiote) {                                                   /* el quiote: tallo alto con ramas de flores amarillas */
        var hq = quiote;
        K.en(0, hq / 2, 0, 0, function () { this.cilindro(0.035, 0.07, hq, 6, PJ.quiote, true); });
        var nr = Math.max(4, Math.round(hq * 2.4));
        for (var b = 0; b < nr; b++) {
          var t = 0.5 + 0.45 * b / nr, yb = hq * t, lr = 0.32 * (1 - t) + 0.12, ab = b * 2.4;
          K.guardar().mover(0, yb, 0).girarY(ab).girarZ(-1.05).mover(0, lr / 2, 0).cilindro(0.012, 0.018, lr, 4, PJ.quiote, true).soltar();
          K.en(Math.cos(-ab) * lr * 0.87, yb + lr * 0.55, Math.sin(-ab) * lr * 0.87, 0, function () { this.escalar(1.3, 0.8, 1.3).esfera(0.07, 6, 4, PJ.quioteFlor); });
        }
        K.en(0, hq + 0.04, 0, 0, function () { this.escalar(1, 1.3, 1).esfera(0.06, 6, 4, PJ.quioteFlor); });
      }
    }
    /* nopal: pencas que salen de las pencas; si es alto, con su tronco viejo; tunas en las orillas */
    function nopalJ(K, alto, plano) {
      var conTronco = alto > 1.1, yIni = 0;
      if (conTronco) {
        var ht = alto * 0.35;
        K.en(0, ht / 2, 0, 0, function () { this.cilindro(0.06, 0.09, ht, 6, PJ.nopalViejo); });
        yIni = ht;
      }
      var pencas = 0, MAX = Math.min(26, Math.round(alto * 14) + 4);
      function penca(x, y, z, ang, giro, nivel) {
        if (pencas >= MAX) return;
        pencas++;
        var pl = 0.15 + azar() * 0.05, ph = pl * entre(1.25, 1.5);
        var cx = x + Math.sin(ang) * ph * Math.cos(giro), cy = y + Math.cos(ang) * ph, cz = z + Math.sin(ang) * ph * Math.sin(giro);
        if (cy + ph > alto) return;
        K.guardar().mover(cx, cy, cz).girarY(-giro).girarZ(-ang).escalar(pl, ph, 0.035).esfera(1, 7, 4, azar() < 0.5 ? PJ.nopal : PJ.nopalClaro).soltar();
        var tx = cx + Math.sin(ang) * ph * Math.cos(giro), ty = cy + Math.cos(ang) * ph, tz = cz + Math.sin(ang) * ph * Math.sin(giro);
        var hijos = nivel > 4 ? 0 : (azar() < 0.5 ? 2 : 1);
        if (hijos === 0 || ty + 0.3 > alto) {                           /* penca de la punta: tunas */
          if (azar() < 0.55) for (var t = 0; t < 3; t++) { var d = (t - 1) * pl * 0.55; K.en(tx + Math.cos(giro) * d * Math.cos(ang), ty - Math.abs(d) * 0.4, tz + Math.sin(giro) * d * Math.cos(ang), 0, function () { this.escalar(0.8, 1, 0.8).esfera(0.04, 5, 3, PJ.tuna[Math.floor(azar() * PJ.tuna.length)]); }); }
          return;
        }
        for (var hI = 0; hI < hijos; hI++) {
          var nuevoGiro = plano ? (azar() < 0.5 ? 0 : Math.PI) : giro + entre(-0.9, 0.9);
          penca(tx, ty - ph * 0.1, tz, (hijos === 1 ? 0 : (hI ? 0.55 : -0.55)) + entre(-0.25, 0.25), nuevoGiro, nivel + 1);
        }
      }
      var bases = conTronco ? 3 : 2;
      for (var b = 0; b < bases; b++) penca(0, yIni, 0, entre(-0.5, 0.5), plano ? (b % 2 ? Math.PI : 0) : b / bases * 6.28 + entre(-0.4, 0.4), 0);
    }
    /* biznaga: bola con costillas, lana en la punta y corona de flores */
    function biznagaJ(K, r) {
      columnaCostillas(K, r * 0.9, r, 11, PJ.biznaga, PJ.biznagaSurco, PJ.biznagaLana, 2, 0, PJ.biznagaLana);   /* lana solo en la coronilla */
      var cf = PJ.biznagaFlor[Math.floor(azar() * PJ.biznagaFlor.length)];
      for (var f = 0; f < 6; f++) { var a = f / 6 * 6.28; K.en(Math.cos(a) * r * 0.35, r * 1.36, Math.sin(a) * r * 0.35, 0, function () { this.escalar(1, 0.6, 1).esfera(r * 0.14, 5, 3, cf); }); }
    }
    /* izote (palma): tronco con faldón de hojas secas y una corona de hojas como espadas; flor blanca */
    function izoteJ(K, alto) {
      var cabezas = alto > 2.6 ? 3 : (alto > 1.8 ? 2 : 1), hTronco = alto * 0.6;
      K.en(0, hTronco * 0.35, 0, 0, function () { this.cilindro(0.15, 0.24, hTronco * 0.7, 7, PJ.izoteTronco); });
      for (var c = 0; c < cabezas; c++) {
        var a = c / cabezas * 6.28 + 0.4, lado = cabezas === 1 ? 0 : 0.28, hC = hTronco * (cabezas === 1 ? 1 : entre(0.8, 1));
        var cx = Math.cos(a) * lado, cz = Math.sin(a) * lado, hojaL = Math.min(0.85, alto * 0.22);
        K.guardar().mover(0, hTronco * 0.68, 0).girarY(-a).girarZ(-Math.atan2(lado, hC * 0.32)).mover(0, hC * 0.16, 0).cilindro(0.07, 0.1, hC * 0.34, 6, PJ.izoteTronco).soltar();
        K.en(cx, hC - hojaL * 0.22, cz, 0, function () { this.cilindro(hojaL * 0.17, 0.085, hojaL * 0.45, 8, PJ.izoteTronco, true); });   /* faldón seco */
        for (var i = 0; i < 30; i++) {
          var ah = i / 30 * 6.28 + entre(-0.1, 0.1), el = i % 3 === 0 ? entre(-0.25, 0.2) : (i % 3 === 1 ? entre(0.3, 0.7) : entre(0.8, 1.4)), L = hojaL * entre(0.8, 1.05);
          K.guardar().mover(cx, hC, cz).girarY(ah);
          var ex = Math.cos(el) * L, ey = Math.sin(el) * L;
          K.cuad([0, 0, -0.03], [0, 0, 0.03], [ex * 0.5, ey * 0.5, 0.028], [ex * 0.5, ey * 0.5, -0.028], el < 0 ? PJ.izoteSeco : PJ.izote); K.cuad([ex * 0.5, ey * 0.5, -0.028], [ex * 0.5, ey * 0.5, 0.028], [ex, ey, 0.002], [ex, ey, -0.002], el < 0 ? PJ.izoteSeco : PJ.izote);
          K.soltar();
        }
        if (c === 0 && alto - hC > 0.6) {                               /* la vara con sus flores blancas */
          var hv = Math.min(1.1, alto - hC - 0.1);
          K.en(cx, hC + hv / 2, cz, 0, function () { this.cilindro(0.012, 0.02, hv, 4, PJ.quiote, true); });
          for (var fl = 0; fl < 9; fl++) K.en(cx + entre(-0.1, 0.1), hC + hv * (0.45 + fl * 0.06), cz + entre(-0.1, 0.1), 0, function () { this.esfera(0.05, 5, 3, PJ.izoteFlor); });
        }
      }
    }
    function sabilaJ(K, R) {
      for (var i = 0; i < 12; i++) {
        var a = i / 12 * 6.28 + entre(-0.15, 0.15);
        K.guardar().girarY(a); hojaMaguey(K, R * entre(0.8, 1), R * 0.12, (i % 2 ? 0.7 : 1.05) + entre(-0.1, 0.1), i % 3 ? PJ.sabila : PJ.sabilaOsc); K.soltar();
      }
    }
    function cempasuchilJ(K, r, alto) {
      for (var i = 0; i < 6; i++) K.en(entre(-r, r) * 0.7, alto * entre(0.3, 0.6), entre(-r, r) * 0.7, 0, function () { this.escalar(1, 0.8, 1).esfera(r * 0.45, 6, 4, azar() < 0.5 ? PJ.hoja : PJ.hojaOsc); });
      for (var f = 0; f < 9; f++) K.en(entre(-r, r) * 0.85, alto * entre(0.8, 1) - 0.035, entre(-r, r) * 0.85, 0, function () { this.esfera(0.035, 6, 4, PJ.cempa[f % 3]); });
    }
    function mirasolJ(K, r, alto) {
      for (var i = 0; i < 9; i++) {
        var x = entre(-r, r), z = entre(-r, r), h = alto * entre(0.6, 1) - 0.03, col = PJ.mirasol[Math.floor(azar() * PJ.mirasol.length)];
        K.en(x, h / 2, z, 0, function () { this.cilindro(0.004, 0.006, h, 3, PJ.tallo, true); });
        K.guardar().mover(x, h, z).girarY(entre(0, 6.28)).girarX(entre(-0.5, 0.5));
        for (var p = 0; p < 8; p++) { var a0 = p / 8 * 6.28, a1 = (p + 1) / 8 * 6.28, rp = p % 2 ? 0.04 : 0.05; K.tri([0, 0, 0], [Math.cos(a0) * rp, 0, Math.sin(a0) * rp], [Math.cos(a1) * rp, 0, Math.sin(a1) * rp], col); }
        K.en(0, 0.006, 0, 0, function () { this.cilindro(0.012, 0.012, 0.012, 5, PJ.centro); });
        K.soltar();
      }
    }
    function daliaJ(K, r, alto) {
      for (var i = 0; i < 5; i++) K.en(entre(-r, r) * 0.6, alto * entre(0.3, 0.6), entre(-r, r) * 0.6, 0, function () { this.escalar(1, 1.1, 1).esfera(r * 0.5, 6, 4, azar() < 0.5 ? PJ.hoja : PJ.hojaOsc); });
      var col = PJ.dalia[Math.floor(azar() * PJ.dalia.length)];
      for (var f = 0; f < 5; f++) {
        var x = entre(-r, r) * 0.8, z = entre(-r, r) * 0.8, h = alto * entre(0.8, 1) - 0.05;
        K.en(x, h, z, entre(0, 6), function () { this.girarX(entre(-0.4, 0.4)).escalar(1, 0.5, 1).esfera(0.06, 8, 4, col); this.mover(0, 0.03, 0).esfera(0.022, 5, 3, PJ.centro); });
      }
    }
    function zacateJ(K, alto) {
      for (var i = 0; i < 7; i++) {
        var a = i / 7 * 6.28 + entre(-0.3, 0.3), el = entre(0.9, 1.4), L = alto * entre(0.7, 1);
        K.guardar().girarY(a); K.tri([0, 0, -0.012], [0, 0, 0.012], [Math.cos(el) * L, Math.sin(el) * L, 0], azar() < 0.5 ? PJ.zacate : PJ.zacateVerde); K.soltar();
      }
    }
    function piedraJ(K, r, tezontle) {
      K.guardar().mover(0, r * 0.25, 0).girarY(entre(0, 6)).escalar(entre(0.9, 1.3), entre(0.5, 0.8), entre(0.8, 1.1)).esfera(r, 5, 4, tezontle ? PJ.tezontle[Math.floor(azar() * 3)] : PJ.basalto).soltar();
    }
    /* PIRUL: tronco grueso y torcido, ramas que se abren y follaje que cuelga como cortina, con racimos rosados */
    function pirulJ(K, alto, radio) {
      var hT = Math.min(alto * 0.32, 2.4), rT = Math.min(0.42, 0.06 + alto * 0.045);
      for (var rz = 0; rz < 5; rz++) { var ar = rz / 5 * 6.28 + 0.3; segmento(K, [Math.cos(ar) * rT * 0.5, rT * 0.45, Math.sin(ar) * rT * 0.5], [Math.cos(ar) * rT * 1.9, rT * 0.08, Math.sin(ar) * rT * 1.9], rT * 0.38, rT * 0.1, 5, PJ.pirulTroncoOsc); }   /* raíces que salen de la tierra */
      var x = 0, z = 0, y = 0, segs = 4;
      for (var s = 0; s < segs; s++) {                                 /* tronco que se tuerce */
        var nx = x + entre(-0.12, 0.12), nz = z + entre(-0.12, 0.12), ny = y + hT / segs, r0 = rT * (1 - s * 0.08), r1 = rT * (1 - (s + 1) * 0.08);
        segmento(K, [x, y, z], [nx, ny, nz], r0, r1, 7, s % 2 ? PJ.pirulTronco : PJ.pirulTroncoOsc);
        x = nx; y = ny; z = nz;
      }
      /* la copa: una cúpula ancha y redonda (como la del pirul) y su orilla que cuelga */
      var cC = hT + (alto - hT) * 0.42, rcl = radio * 0.24, hc = alto - cC - rcl * 0.75, rx = radio - rcl * 1.05, puntas = [];
      function rama(p, dir, largo, grosor, nivel) {
        var fin = [p[0] + dir[0] * largo, p[1] + dir[1] * largo, p[2] + dir[2] * largo];
        var lim = Math.hypot(fin[0], fin[2]);
        if (lim > rx * 0.85) { var f = rx * 0.85 / lim; fin[0] *= f; fin[2] *= f; }
        fin[1] = Math.min(fin[1], cC + hc * 0.55);
        segmento(K, p, fin, grosor, grosor * 0.62, nivel < 1 ? 6 : 4, PJ.pirulTronco);
        if (nivel >= 2) { puntas.push(fin); return; }
        var n = nivel === 0 ? 3 : 2;
        for (var i = 0; i < n; i++) {
          var a = Math.atan2(dir[2], dir[0]) + entre(-0.9, 0.9), sube = entre(0.2, 0.6);
          var d = [Math.cos(a) * (1 - sube * 0.5), sube, Math.sin(a) * (1 - sube * 0.5)], m = Math.hypot(d[0], d[1], d[2]);
          rama(fin, [d[0] / m, d[1] / m, d[2] / m], largo * entre(0.6, 0.8), grosor * 0.62, nivel + 1);
        }
      }
      for (var b = 0; b < 4; b++) {
        var ab = b / 4 * 6.28 + entre(-0.3, 0.3), el = entre(0.6, 0.95);
        rama([x, y, z], [Math.cos(ab) * Math.cos(el), Math.sin(el), Math.sin(ab) * Math.cos(el)], (cC - hT) * 0.9 + radio * 0.2, rT * 0.6, 0);
      }
      var verde = function (i) { return PJ.pirul[i % PJ.pirul.length]; };
      /* follaje en la cúpula: anillos de matas de afuera hacia arriba */
      var anillos = [[0.0, 11, 1.0], [0.42, 9, 0.92], [0.75, 6, 0.8], [0.95, 2, 0.6]], nm = 0;
      anillos.forEach(function (an) {
        var phi = an[0] * Math.PI / 2;
        for (var i = 0; i < an[1]; i++) {
          var t = (i + entre(-0.25, 0.25)) / an[1] * 6.28 + an[0] * 2, rr = rx * Math.cos(phi) * entre(0.88, 1.02);
          var px = Math.cos(t) * rr, pz = Math.sin(t) * rr, py = cC + hc * Math.sin(phi) * entre(0.92, 1.0), r = rcl * an[2] * entre(0.85, 1.15);
          K.en(px, py, pz, entre(0, 6), function () { this.escalar(1.1, 0.72, 1.1).esfera(r, 8, 5, verde(nm++)); });
        }
      });
      /* matas de adentro, en la punta de cada rama (rellenan la copa por debajo) */
      puntas.forEach(function (p, i) { K.en(p[0], p[1], p[2], entre(0, 6), function () { this.escalar(1.2, 0.7, 1.2).esfera(rcl * 0.8, 7, 4, verde(i + 1)); }); });
      /* la orilla de ramitas que cuelgan como cortina, con racimos rosados */
      var nCol = 26;
      for (var c = 0; c < nCol; c++) {
        var ac = (c + entre(-0.3, 0.3)) / nCol * 6.28, dc = rx * entre(0.92, 1.12), lc = (cC - hT) * entre(0.45, 0.8);
        var cx = Math.cos(ac) * dc, cz = Math.sin(ac) * dc, lim = Math.hypot(cx, cz);
        if (lim > radio * 0.96) { cx *= radio * 0.96 / lim; cz *= radio * 0.96 / lim; }
        var cy = cC - lc * 0.35;
        K.en(cx, cy, cz, 0, function () { this.girarX(entre(-0.12, 0.12)).escalar(0.2, 0.62, 0.2).esfera(lc * 0.75, 5, 4, verde(c + 2)); });
        if (azar() < 0.4) for (var f = 0; f < 4; f++) K.en(cx + entre(-0.07, 0.07), cy - lc * 0.25 - f * 0.07, cz + entre(-0.07, 0.07), 0, function () { this.esfera(0.04, 4, 3, PJ.pirulFruto[f % 3]); });
      }
    }
    /* tramo de rama o tronco entre dos puntos */
    function segmento(K, a, b, r0, r1, lados, color) {
      var dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = Math.hypot(dx, dy, dz);
      if (L < 1e-4) return;
      var giroY = Math.atan2(dz, dx), incl = Math.acos(Math.max(-1, Math.min(1, dy / L)));
      K.guardar().mover(a[0], a[1], a[2]).girarY(-giroY).girarZ(-incl).mover(0, L / 2, 0).cilindro(r1, r0, L * 1.04, lados, color, true).soltar();
    }

    /* lo que va en una jardinera larga: muro de órganos al centro y plantas bajas a los lados */
    function jardinLargo(K, hx, hz, hm) {
      var orilla = 0.12, conMuro = hm >= 1.0;
      if (conMuro) K.en(0, 0, 0, 0, function () { muroOrganos(this, hx * 2 - orilla * 2, Math.min(hm, 4.5)); });
      var filas = conMuro ? [hz * 0.58, -hz * 0.58] : [hz * 0.42, -hz * 0.42];
      var alcanceZ = conMuro ? hz - 0.2 : hz * 0.55, bajo = Math.min(hm, conMuro ? 1.1 : hm);
      filas.forEach(function (zf, iF) {
        var x = -hx + orilla + 0.15 + iF * 0.3, k = iF * 3;
        while (x < hx - orilla - 0.15) {
          var tipo = (k + Math.floor(azar() * 2)) % 8, rr = Math.max(0.12, Math.min(alcanceZ * 0.9, 0.42)), paso = 0.5;
          K.guardar().mover(x, 0, zf + entre(-0.05, 0.05));
          if (tipo === 0 || tipo === 4) { var R = Math.min(rr, bajo / 0.62); magueyJ(K, R, 0); paso = R * 1.9; }
          else if (tipo === 1 && bajo > 0.5) { nopalJ(K, Math.min(bajo, 1.0), true); paso = 0.55; }
          else if (tipo === 2) { var rb = Math.min(0.17, rr * 0.6, bajo / 1.45); biznagaJ(K, rb); K.en(rb * 1.6, 0, rb * 0.3, 0, function () { biznagaJ(this, rb * 0.6); }); paso = rb * 3.4; }
          else if (tipo === 3) { cempasuchilJ(K, Math.min(0.16, rr * 0.6), Math.min(0.45, bajo)); paso = 0.38; }
          else if (tipo === 5) { mirasolJ(K, Math.min(0.17, rr * 0.6), Math.min(0.9, bajo)); paso = 0.42; }
          else if (tipo === 6) { sabilaJ(K, Math.min(0.24, rr * 0.7, bajo / 0.8)); paso = 0.42; }
          else { daliaJ(K, Math.min(0.15, rr * 0.55), Math.min(0.75, bajo)); paso = 0.38; }
          if (azar() < 0.5) K.en(paso * 0.5, 0, (iF ? 1 : -1) * entre(0, 0.1), 0, function () { zacateJ(this, Math.min(0.28, bajo)); });
          if (azar() < 0.35) K.en(paso * 0.5, 0, (iF ? -1 : 1) * entre(0.05, 0.15), 0, function () { piedraJ(this, entre(0.05, 0.09), azar() < 0.7); });
          K.soltar();
          x += paso + entre(0.03, 0.1); k++;
        }
      });
    }
    /* lo que va en una jardinera cuadrada: una planta grande según la altura que haya, y compañía al pie */
    function jardinCuadro(K, hx, hz, hm, n) {
      var rr = Math.min(hx, hz) - 0.08;
      if (hm >= 3) {
        if (n % 2 === 0) izoteJ(K, hm * 0.97);
        else if (rr >= 0.75) magueyJ(K, Math.min(rr * 0.85, 0.95), hm * 0.97);   /* maguey con su quiote (si cabe un maguey grande) */
        else organosGrupo(K, rr * 0.75, Math.min(hm * 0.95, 4.5));
      } else if (hm >= 1.6) nopalJ(K, hm * 0.95, false);
      else if (hm >= 1.0) organosGrupo(K, rr * 0.75, hm * 0.95);
      else {
        magueyJ(K, Math.min(rr * 0.75, hm / 0.65), 0);
      }
      /* al pie, en las esquinas: biznagas, flores, zacate y tezontle */
      var esq = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
      esq.forEach(function (q, i) {
        var x = q[0] * (hx - 0.16), z = q[1] * (hz - 0.16), b = Math.min(hm, 0.5);
        K.guardar().mover(x, 0, z);
        if (i === 0) biznagaJ(K, Math.min(0.12, b / 1.45));
        else if (i === 1) cempasuchilJ(K, 0.1, Math.min(0.4, b));
        else if (i === 2) zacateJ(K, Math.min(0.3, b));
        else piedraJ(K, 0.08, true);
        K.soltar();
      });
    }


    /* MAPA DE ALTURAS del edificio alrededor de los empties: cada celda guarda las superficies que miran
       hacia arriba (pisos, fondos y bordes de las jardineras). Sirve para llenar de tierra cada jardinera
       justo hasta sus muros, aunque sea más grande que el empty o tenga forma de octágono. */
    function mapaAlturas(o3, lista, E) {
      var c = 0.075 * E, x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, p = new THREE.Vector3(), sc = new THREE.Vector3();
      lista.forEach(function (it) {
        it.n.getWorldPosition(p); it.n.getWorldScale(sc);
        var r = Math.max(Math.abs(sc.x), Math.abs(sc.z)) * 1.5 + 2 * E;
        x0 = Math.min(x0, p.x - r); x1 = Math.max(x1, p.x + r); z0 = Math.min(z0, p.z - r); z1 = Math.max(z1, p.z + r);
      });
      var nx = Math.ceil((x1 - x0) / c), nz = Math.ceil((z1 - z0) / c), CAP = 4;
      if (!(nx > 0 && nz > 0) || nx * nz > 4e6) return null;
      var alt = new Float32Array(nx * nz * CAP), cnt = new Uint8Array(nx * nz);
      o3.traverse(function (m) {
        if (!m.isMesh || m.visible === false || !m.geometry || (m.userData && m.userData.esUnion) || /vitrina|viga|techo/i.test(m.name || '')) return;   /* las piezas unidas repiten a las originales */
        var g = m.geometry, P = g.attributes && g.attributes.position; if (!P) return;
        var A = P.array, st = P.itemSize || 3, I = g.index ? g.index.array : null, n = I ? I.length : P.count, e = m.matrixWorld.elements, V = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
        for (var t = 0; t + 2 < n; t += 3) {
          for (var k = 0; k < 3; k++) {
            var i = (I ? I[t + k] : t + k) * st, x = A[i], y = A[i + 1], z = A[i + 2];
            V[k][0] = e[0] * x + e[4] * y + e[8] * z + e[12]; V[k][1] = e[1] * x + e[5] * y + e[9] * z + e[13]; V[k][2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          }
          var ux = V[1][0] - V[0][0], uy = V[1][1] - V[0][1], uz = V[1][2] - V[0][2], vx = V[2][0] - V[0][0], vy = V[2][1] - V[0][1], vz = V[2][2] - V[0][2];
          var Nx = uy * vz - uz * vy, Ny = uz * vx - ux * vz, Nz = ux * vy - uy * vx, L = Math.sqrt(Nx * Nx + Ny * Ny + Nz * Nz);
          if (!(L > 0) || Math.abs(Ny) / L < 0.5) continue;                          /* solo lo que mira hacia arriba (o abajo) */
          var bx0 = Math.max(0, Math.floor((Math.min(V[0][0], V[1][0], V[2][0]) - x0) / c)), bx1 = Math.min(nx - 1, Math.floor((Math.max(V[0][0], V[1][0], V[2][0]) - x0) / c));
          var bz0 = Math.max(0, Math.floor((Math.min(V[0][2], V[1][2], V[2][2]) - z0) / c)), bz1 = Math.min(nz - 1, Math.floor((Math.max(V[0][2], V[1][2], V[2][2]) - z0) / c));
          if (bx0 > bx1 || bz0 > bz1) continue;
          var d = (V[1][2] - V[2][2]) * (V[0][0] - V[2][0]) + (V[2][0] - V[1][0]) * (V[0][2] - V[2][2]);
          if (Math.abs(d) < 1e-12) continue;
          for (var iz = bz0; iz <= bz1; iz++) for (var ix = bx0; ix <= bx1; ix++) {
            var px = x0 + (ix + 0.5) * c, pz = z0 + (iz + 0.5) * c;
            var a = ((V[1][2] - V[2][2]) * (px - V[2][0]) + (V[2][0] - V[1][0]) * (pz - V[2][2])) / d, b = ((V[2][2] - V[0][2]) * (px - V[2][0]) + (V[0][0] - V[2][0]) * (pz - V[2][2])) / d;
            if (a < -1e-6 || b < -1e-6 || a + b > 1 + 1e-6) continue;
            var h = a * V[0][1] + b * V[1][1] + (1 - a - b) * V[2][1], ce = iz * nx + ix;
            if (cnt[ce] < CAP) alt[ce * CAP + cnt[ce]++] = h;
            else { var mn = 0; for (var q = 1; q < CAP; q++) if (alt[ce * CAP + q] < alt[ce * CAP + mn]) mn = q; if (h > alt[ce * CAP + mn]) alt[ce * CAP + mn] = h; }
          }
        }
      });
      return { c: c, x0: x0, z0: z0, nx: nx, nz: nz, CAP: CAP, alt: alt, cnt: cnt };
    }
    /* lo más alto de la celda por debajo de "tope" (null si no hay nada) */
    function alturaCelda(M, ce, tope) {
      var mejor = null;
      for (var q = 0; q < M.cnt[ce]; q++) { var h = M.alt[ce * M.CAP + q]; if (h <= tope && (mejor === null || h > mejor)) mejor = h; }
      return mejor;
    }
    /* desde el centro del empty se recorre el fondo de la jardinera hasta sus muros y se marca para la tierra */
    function llenarJardinera(M, TIERRA, pos, y0, ySuelo, hx, hz, cos, sin, E) {
      if (ySuelo - y0 < 0.03 * E) return false;                                   /* sin borde: no hay jardinera que llenar */
      var tope = y0 + 1.6 * E, tol = 0.06 * E, ext = 1.5 * E;
      var ix = Math.floor((pos.x - M.x0) / M.c), iz = Math.floor((pos.z - M.z0) / M.c);
      if (ix < 0 || iz < 0 || ix >= M.nx || iz >= M.nz) return false;
      var es = function (ce) { var h = alturaCelda(M, ce, tope); return h !== null && Math.abs(h - y0) < tol; };
      if (!es(iz * M.nx + ix)) return false;
      var visto = {}, cola = [iz * M.nx + ix], n = 0; visto[cola[0]] = 1;
      while (cola.length && n < 60000) {
        var ce = cola.pop(), cx = ce % M.nx, cz = (ce - cx) / M.nx; n++;
        TIERRA[ce] = Math.max(TIERRA[ce] || -Infinity, ySuelo);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
          var jx = cx + d[0], jz = cz + d[1]; if (jx < 0 || jz < 0 || jx >= M.nx || jz >= M.nz) return;
          var cj = jz * M.nx + jx; if (visto[cj]) return; visto[cj] = 1;
          var wx = M.x0 + (jx + 0.5) * M.c - pos.x, wz = M.z0 + (jz + 0.5) * M.c - pos.z;
          var lx = wx * cos - wz * sin, lz = wx * sin + wz * cos;                      /* a las medidas del empty */
          if (Math.abs(lx) > hx + ext || Math.abs(lz) > hz + ext) return;
          if (es(cj)) cola.push(cj);
        });
      }
      return n > 3;
    }
    /* la tierra: tiras por renglón de celdas; se ensancha una celda hacia los muros para que no quede ni una rendija */
    function tierraEnCeldas(K, M, TIERRA) {
      var D = {}, k;
      for (k in TIERRA) D[k] = TIERRA[k];
      for (k in TIERRA) {
        var ce = +k, cx = ce % M.nx, cz = (ce - cx) / M.nx;
        for (var dz = -1; dz <= 1; dz++) for (var dx = -1; dx <= 1; dx++) {
          var jx = cx + dx, jz = cz + dz; if (jx < 0 || jz < 0 || jx >= M.nx || jz >= M.nz) continue;
          var cj = jz * M.nx + jx; if (TIERRA[cj] !== undefined) continue;
          /* solo debajo del borde (que la tape) y sin llegar a su cara de afuera: la celda y sus vecinas tienen que ser borde o tierra */
          var tapa = function (cc) { if (TIERRA[cc] !== undefined) return true; var hb = alturaCelda(M, cc, TIERRA[ce] + 20 * M.c); return hb !== null && hb > TIERRA[ce] + 0.005; };
          var ok = tapa(cj);
          for (var vz = -1; ok && vz <= 1; vz++) for (var vx = -1; ok && vx <= 1; vx++) { var kx = jx + vx, kz = jz + vz; ok = kx >= 0 && kz >= 0 && kx < M.nx && kz < M.nz && tapa(kz * M.nx + kx); }
          if (ok) D[cj] = Math.max(D[cj] === undefined ? -Infinity : D[cj], TIERRA[ce]);
        }
      }
      var n = 0;
      for (var iz = 0; iz < M.nz; iz++) {
        var ix = 0;
        while (ix < M.nx) {
          var ce0 = iz * M.nx + ix, y = D[ce0];
          if (y === undefined) { ix++; continue; }
          var fin = ix; while (fin + 1 < M.nx && D[iz * M.nx + fin + 1] === y) fin++;
          var xa = M.x0 + ix * M.c, xb = M.x0 + (fin + 1) * M.c, za = M.z0 + iz * M.c, zb = za + M.c;
          K.cuad([xa, y, za], [xa, y, zb], [xb, y, zb], [xb, y, za], PJ.tierra);
          n++; ix = fin + 1;
        }
      }
      return n;
    }

    function crearJardin(modeloEl) {
      if (CONFIG.jardin === false || !modeloEl) return;
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      o3.updateMatrixWorld(true);
      var lista = [];
      o3.traverse(function (n) {
        if (n.isMesh) return;
        var nom = claveNombre((n.userData && n.userData.name) || n.name || '');
        if (nom.indexOf('vegetacion') === 0) lista.push({ n: n, arbol: false, num: parseInt(nom.slice(10), 10) || 1 });
        else if (nom.indexOf('arbol') === 0) lista.push({ n: n, arbol: true, num: parseInt(nom.slice(5), 10) || 1 });
      });
      if (!lista.length) return;
      var jug = document.getElementById('player'), cj = jug && jug.getAttribute('caminante');
      var E = Math.max(0.6, ((cj && +cj.alturaOjos) || 3.2) / 1.6);       /* escala del museo (metros de la sala por metro real) */
      var MAT = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      var rc = new THREE.Raycaster(), abajo = new THREE.Vector3(0, -1, 0), total = 0, nCuadro = 0, camas = [], llenarCamas = false;
      var MAPA = null;
      try { MAPA = mapaAlturas(o3, lista, E); } catch (e) { console.warn('[Jardín] Sin mapa de las jardineras:', e); }
      var TIERRA = {};                                                   /* celda → altura de la tierra */
      var POLIS_TIERRA = [];                                             /* la tierra de la jardinera del árbol: su contorno real */
      if (rc.layers) rc.layers.enableAll();
      var pisoEn = function (x, y, z) {                                 /* lo más alto del edificio debajo de (x, y, z) */
        rc.set(new THREE.Vector3(x, y, z), abajo); rc.far = 6 * E;
        var g = rc.intersectObject(o3, true).filter(function (h) { return h.object && h.object.isMesh && h.object.visible !== false && !(h.object.userData && h.object.userData.esUnion) && !/vitrina|viga|techo/i.test(h.object.name || ''); });
        return g.length ? g[0].point.y : null;
      };
      lista.sort(function (a, b) { return (a.arbol - b.arbol) || (a.num - b.num); });
      lista.forEach(function (it, idx) {
        try {
          var pos = new THREE.Vector3(), quat = new THREE.Quaternion(), esc = new THREE.Vector3();
          it.n.getWorldPosition(pos); it.n.getWorldQuaternion(quat); it.n.getWorldScale(esc);
          var hx = Math.abs(esc.x), hz = Math.abs(esc.z), alto = Math.abs(esc.y);           /* medio ancho, medio fondo y alto (en la sala) */
          if (!(hx > 0 && hz > 0 && alto > 0)) return;
          /* el giro del empty, solo alrededor de Y (las plantas siempre crecen hacia arriba) */
          var fr = new THREE.Vector3(1, 0, 0).applyQuaternion(quat); var giro = Math.atan2(-fr.z, fr.x);
          var cos = Math.cos(giro), sin = Math.sin(giro), aMundo = function (lx, lz) { return [pos.x + lx * cos + lz * sin, pos.z - lx * sin + lz * cos]; };
          /* el piso: donde está el empty (o lo que haya justo debajo, si quedó un poquito enterrado o flotando) */
          var y0 = pos.y, pc = pisoEn(pos.x, pos.y + 0.5 * E, pos.z);
          if (pc != null && Math.abs(pc - pos.y) < 0.5 * E) y0 = pc;
          /* ¿jardinera con borde? se mira el borde por fuera de cada lado y se rellena de tierra por debajo de él */
          var bordes = [];
          [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) {           /* se camina hacia afuera hasta topar con el borde */
            for (var d = 0.1 * E; d <= 1.2 * E; d += 0.15 * E) {
              var w = aMundo(q[0] * (hx + d), q[1] * (hz + d)), yb = pisoEn(w[0], y0 + 2 * E, w[1]);
              if (yb != null && yb > y0 + 0.08 * E && yb < y0 + 1.6 * E) { bordes.push(yb); return; }
              if (yb != null && yb < y0 - 0.08 * E) return;                  /* ya se salió de la jardinera */
            }
          });
          var ySuelo = y0 + 0.02 * E;
          if (bordes.length >= 2) ySuelo = Math.max(ySuelo, Math.min.apply(null, bordes) - 0.08 * E);
          /* TIERRA DE LAS JARDINERAS (la del árbol y todas las que tienen borde): sigue EXACTAMENTE el contorno de
             adentro de su muro, sin huecos. SIN RAYOS (no traba la página): desde el centro se camina sobre el mapa de
             alturas (MAPA, casillas de 7.5 cm reales) en 128 direcciones hasta topar con el remate del murete (lo que
             queda más alto que la tierra). Postes, astillas o el pasto del fondo no cuentan: los postes son verticales
             (no están en el mapa) y el pasto queda abajo de la tierra. Cada dirección se compara con sus vecinas
             (mediana) para que nada la acorte, y la orilla entra unos centímetros en el murete para no dejar rendijas. */
          var poliArbol = null;
          if (MAPA && (it.arbol || bordes.length >= 2)) {
            var NR = 128, dist = [], altosB = [], paso = MAPA.c * 0.5, lejos = Math.sqrt(hx * hx + hz * hz) + 1.5 * E, topeM = y0 + 1.6 * E;
            for (var ra = 0; ra < NR; ra++) {
              var an = (ra + 0.37) / NR * Math.PI * 2, ddx = Math.cos(an), ddz = Math.sin(an), dd = null;
              for (var r = 0.3 * E; r <= lejos; r += paso) {
                var gx = Math.floor((pos.x + ddx * r - MAPA.x0) / MAPA.c), gz = Math.floor((pos.z + ddz * r - MAPA.z0) / MAPA.c);
                if (gx < 0 || gz < 0 || gx >= MAPA.nx || gz >= MAPA.nz) break;
                var hB = alturaCelda(MAPA, gz * MAPA.nx + gx, topeM);
                if (hB !== null && hB > y0 + 0.3 * E) { dd = r; altosB.push(hB); break; }          /* el murete: claramente más alto que el fondo (el pasto queda abajo) */
              }
              dist.push(dd);
            }
            var buenos = dist.filter(function (v) { return v != null; });
            if (buenos.length >= NR * 0.5 || it.arbol) {                         /* la del árbol SIEMPRE con su contorno (nunca la losa de respaldo) */
              var rect = function (ddx, ddz) {                                      /* la orilla del empty en esa dirección */
                var lx = ddx * cos - ddz * sin, lz = ddx * sin + ddz * cos;
                return Math.min(Math.abs(lx) > 1e-6 ? hx / Math.abs(lx) : Infinity, Math.abs(lz) > 1e-6 ? hz / Math.abs(lz) : Infinity);
              };
              var med = dist.map(function (dv, ia) {
                var v = []; for (var k = -6; k <= 6; k++) { var w = dist[(ia + k + NR) % NR]; if (w != null) v.push(w); }
                v.sort(function (p, q) { return p - q; }); return v.length ? v[Math.floor(v.length / 2)] : null;
              });
              var dist2 = dist.map(function (dv, ia) {
                if (dv != null) return (med[ia] != null && dv < med[ia] * 0.85) ? med[ia] : dv;   /* nada la acorta */
                if (med[ia] != null) return med[ia];
                var aa = (ia + 0.37) / NR * Math.PI * 2; return rect(Math.cos(aa), Math.sin(aa));  /* una abertura: hasta la orilla del empty */
              });
              if (altosB.length >= 8) { altosB.sort(function (p, q) { return p - q; }); ySuelo = Math.max(y0 + 0.02 * E, altosB[Math.floor(altosB.length * 0.2)] - 0.08 * E); }
              poliArbol = { y: ySuelo, pts: dist2.map(function (dv, ia) { var aa = (ia + 0.37) / NR * Math.PI * 2, rr = dv + 0.06 * E; return [pos.x + Math.cos(aa) * rr, pos.z + Math.sin(aa) * rr]; }), cx: pos.x, cz: pos.z };
              POLIS_TIERRA.push(poliArbol);
            }
          }
          var tope = y0 + alto;                                                    /* lo alto del empty (escala Z de Blender, desde el piso) */
          rc.set(new THREE.Vector3(pos.x, ySuelo + 0.1 * E, pos.z), new THREE.Vector3(0, 1, 0)); rc.far = alto + E;
          var arriba = rc.intersectObject(o3, true).filter(function (h) { return h.object && h.object.isMesh && h.object.visible !== false; });
          if (arriba.length) tope = Math.min(tope, arriba[0].point.y - 0.3 * E);   /* sin tocar el techo ni las vigas */
          var hm = (tope - ySuelo) / E;                                            /* alto disponible en metros reales */
          if (hm < 0.15) return;
          var K = new Constructor(); semilla = 101 + idx * 17;
          var hxm = hx / E, hzm = hz / E, tierraAlto = (ySuelo - y0) / E;
          /* la tierra llena TODA la jardinera (se arma aparte, abajo); si no se encuentra la jardinera, una capa del tamaño del empty */
          llenarCamas = poliArbol ? true : (!!MAPA && llenarJardinera(MAPA, TIERRA, pos, y0, ySuelo, hx, hz, cos, sin, E));
          K.__tierra = function () { K.en(0, tierraAlto / 2, 0, 0, function () { if (it.arbol) this.cilindro(Math.min(hxm, hzm), Math.min(hxm, hzm), Math.max(0.02, tierraAlto), 16, PJ.tierra); else this.caja(hxm * 2 * 0.99, Math.max(0.02, tierraAlto), hzm * 2 * 0.99, PJ.tierra); }); };
          for (var t = 0; t < Math.round(hxm * hzm * 6) + 2; t++) K.en(entre(-hxm, hxm) * 0.85, tierraAlto + 0.004, entre(-hzm, hzm) * 0.85, entre(0, 3), function () { this.escalar(entre(0.06, 0.14), 0.015, entre(0.06, 0.14)).esfera(1, 6, 2, PJ.tierraOsc, true); });
          K.guardar().mover(0, tierraAlto, 0);
          if (it.arbol) {
            var rCopa = Math.min(hxm, hzm) * 0.95;
            pirulJ(K, hm * 0.98, rCopa);
            for (var z2 = 0; z2 < 14; z2++) { var a2 = z2 / 14 * 6.28, d2 = rCopa * entre(0.35, 0.85); K.en(Math.cos(a2) * d2, 0, Math.sin(a2) * d2, 0, function () { if (azar() < 0.6) zacateJ(this, Math.min(0.35, hm)); else piedraJ(this, entre(0.07, 0.14), azar() < 0.6); }); }
            for (var m2 = 0; m2 < 4; m2++) { var a3 = m2 / 4 * 6.28 + 0.8, d3 = rCopa * 0.7; K.en(Math.cos(a3) * d3, 0, Math.sin(a3) * d3, 0, function () { magueyJ(this, Math.min(0.4, rCopa * 0.18), 0); }); }
          } else if (Math.max(hxm, hzm) / Math.min(hxm, hzm) > 2.2) {
            if (hzm > hxm) K.girarY(Math.PI / 2);                            /* lo largo siempre a lo largo de X */
            jardinLargo(K, Math.max(hxm, hzm), Math.min(hxm, hzm), hm);
          } else jardinCuadro(K, hxm, hzm, hm, nCuadro++);
          K.soltar();
          if (!K.pos.length) return;
          if (!llenarCamas) K.__tierra();
          for (var yq = 1; yq < K.pos.length; yq += 3) if (K.pos[yq] < 0.002) K.pos[yq] = 0.002;   /* nada por debajo del piso */
          desempalmar(K.pos, 0.002);
          var geo = new THREE.BufferGeometry();
          geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K.pos), 3));
          var col = new Float32Array(K.col);
          if (THREE.ColorManagement && THREE.ColorManagement.enabled) for (var q = 0; q < col.length; q++) { var cc = col[q]; col[q] = cc <= 0.04045 ? cc / 12.92 : Math.pow((cc + 0.055) / 1.055, 2.4); }
          geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
          geo.computeVertexNormals(); geo.computeBoundingSphere();
          /* el pirul se mece con el viento (el tronco queda firme: solo la copa); órganos y magueyes no */
          if (it.arbol && typeof conViento === 'function' && !MAT.__arbol) { MAT.__arbol = conViento(MAT.clone(), 'arbol'); }
          var malla = new THREE.Mesh(geo, it.arbol && MAT.__arbol ? MAT.__arbol : MAT);
          malla.name = 'jardin-' + (it.n.name || idx);
          malla.position.set(pos.x, y0, pos.z); malla.rotation.y = giro; malla.scale.setScalar(E);
          malla.raycast = function () {};
          malla.updateMatrix(); malla.matrixAutoUpdate = false;
          var ent = document.createElement('a-entity');
          ent.id = 'jardin-' + (idx + 1);
          ent.setAttribute('sin-colision', '');
          modeloEl.sceneEl.appendChild(ent);
          var poner = function () { ent.setObject3D('mesh', malla); actividad(400); };
          if (ent.hasLoaded) poner(); else ent.addEventListener('loaded', poner, { once: true });
          total += K.pos.length / 9;
          if (DEPURAR) console.log('[Jardín] ' + it.n.name + ': ' + (hx * 2).toFixed(1) + ' × ' + (hz * 2).toFixed(1) + ', alto ' + hm.toFixed(2) + ' m reales, ' + (K.pos.length / 9) + ' triángulos.');
        } catch (e) { console.warn('[Jardín] No se pudo plantar ' + (it.n && it.n.name) + ':', e); }
      });
      /* la tierra de todas las jardineras, en una sola pieza que las llena de orilla a orilla */
      try {
        var KT = new Constructor(); semilla = 97;
        var hay = MAPA ? tierraEnCeldas(KT, MAPA, TIERRA) : 0;
        POLIS_TIERRA.forEach(function (pl) {
          var n = pl.pts.length, c = [pl.cx, pl.y, pl.cz], abajo = [pl.cx, pl.y - 1, pl.cz];
          for (var ip = 0; ip < n; ip++) {
            var p0 = pl.pts[ip], p1 = pl.pts[(ip + 1) % n];
            KT.tri(c, [p0[0], pl.y, p0[1]], [p1[0], pl.y, p1[1]], PJ.tierra, abajo);
          }
          hay++;
        });
        if (hay) {
          var gT = new THREE.BufferGeometry();
          gT.setAttribute('position', new THREE.BufferAttribute(new Float32Array(KT.pos), 3));
          var cT = new Float32Array(KT.col);
          if (THREE.ColorManagement && THREE.ColorManagement.enabled) for (var qt = 0; qt < cT.length; qt++) { var ct = cT[qt]; cT[qt] = ct <= 0.04045 ? ct / 12.92 : Math.pow((ct + 0.055) / 1.055, 2.4); }
          gT.setAttribute('color', new THREE.BufferAttribute(cT, 3));
          gT.computeVertexNormals(); gT.computeBoundingSphere();
          var mT = new THREE.Mesh(gT, new THREE.MeshLambertMaterial({ vertexColors: true }));
          mT.name = 'jardin-tierra'; mT.raycast = function () {}; mT.updateMatrix(); mT.matrixAutoUpdate = false;
          var eT = document.createElement('a-entity'); eT.id = 'jardin-tierra'; eT.setAttribute('sin-colision', '');
          modeloEl.sceneEl.appendChild(eT);
          var ponT = function () { eT.setObject3D('mesh', mT); actividad(400); };
          if (eT.hasLoaded) ponT(); else eT.addEventListener('loaded', ponT, { once: true });
          total += KT.pos.length / 9;
        }
      } catch (e) { console.warn('[Jardín] No se pudo poner la tierra:', e); }
      if (DEPURAR) console.log('[Jardín] ' + lista.length + ' jardineras, ' + total + ' triángulos en total.');
    }

    return { crear: crear, objetos: crearObjetos, jardin: crearJardin, _Constructor: Constructor, _desempalmar: desempalmar, _soltarBrazos: function (anim, K) { if (K.__rigs) { soltarRigs(anim, K.__rigs, null); K.__rigs = null; } }, _temas: TEMAS, _bodegones: BODEGONES, _jardin: { largo: jardinLargo, cuadro: jardinCuadro, pirul: pirulJ } };
  })(); S3D.Maqueta = Maqueta;
});