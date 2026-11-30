/* ======================================================================
   SALA 3D · VENTANAS DECORADAS EN LAS PAREDES EXTERIORES
   Archivo: assets/js/sala-3d-ventanas.js   (se carga en sala-3d.html, después de sala-3d-motor.js)

   Qué hace, solo y con cualquier modelo (Museo.glb, Museo2.glb, Museo3.glb o uno nuevo):
     1) Lee las paredes del edificio y encuentra los HUECOS (ventanas rectas, en arco,
        redondas y puertas) que hay en las paredes EXTERIORES, las que marcan dónde
        termina la estructura. Los pasos entre salas no se tocan. Si el edificio
        tiene cúpula (como Museo3.glb), también viste las ventanas entre sus costillas.
     2) Mide cada hueco (ancho, alto, forma del arco y grosor del muro).
     3) Pone en cada uno una ventana con diseño, pintada con código (sin imágenes):
          recta  → vitral floral (azul, verde y ocre, con red de plomo y marco de madera)
          arco   → abanico de vitral arriba + celosía de hierro forjado con estrellas
          puerta → puerta de madera tallada con rejilla de hierro y herrajes dorados
     Lo detectado se guarda en el navegador: la segunda visita ya no recalcula.

   Los COLORES salen del museo: se leen los colores y texturas de sus materiales y se arma
   una paleta que combina (armonia) o contrasta (contraste) con ellos.
   El VIDRIO es translúcido (se ve el exterior); el plomo, el hierro y la madera son opacos.

   Ajustes (opcionales) en el <a-entity id="museo-modelo">, por ejemplo:
     ventanas-decoradas="estilo: celosia; brillo: 0.7; puertas: false"
     · estilo: auto | vitral | celosia      · brillo: 0 a 1 (luz del vitral)
     · paleta: armonia (tonos que combinan con el museo) | contraste (complementarios) | fija (la de la lámina)
     · opacidad: 0 a 1 (0.3 = vidrio translúcido: se ve el exterior; 1 = opaco)
     · puertas: true/false                  · puertasSolidas: true/false
     · profundidad: 0 (afuera) a 1 (adentro) · calidad: auto | alta | baja
     · cupula: true/false                   · depurar: true  → lista en consola y cajas de colores en cada hueco
   Si en Blender quieres que un hueco NO lleve ventana, nombra la pared con "sinventana"
   o agrega esa palabra a "excluir".
   ====================================================================== */
(function () {
  'use strict';
  var GLOBAL = typeof window !== 'undefined' ? window : globalThis;

  /* ======================================================================
     1) DETECTOR DE HUECOS (no usa THREE: también corre aparte en un Worker)
        · junta las caras verticales del modelo en muros (planos);
        · "pinta" cada muro en una cuadrícula de 5 cm y busca los vacíos cerrados;
        · se queda con los que dan hacia afuera (rayos desde la pared que rodea
          al hueco salen sin chocar con nada).
     ====================================================================== */
  function fabricaDetector(root) {
    function detectar(T, op) {
      op = op || {};
      var RES = op.resolucion || 0.05;          /* tamaño de casilla (m) */
      var MIN_LADO = op.minLado || 0.35;        /* hueco más chico que se acepta (m) */
      var MAX_ANCHO = op.maxAncho || 6;         /* hueco más ancho que se acepta (m) */
      var TOL_ANG = op.tolAngulo || 1.5;        /* grados para juntar caras en un mismo muro */
      var TOL_D = op.tolPlano || 0.04;          /* m para juntar caras en un mismo muro */
      var n = (T.length / 9) | 0, i;

      /* 1) caras verticales: normal horizontal, ángulo y distancia al origen */
      var caras = [];
      for (i = 0; i < n; i++) {
        var o = i * 9;
        var ax = T[o + 3] - T[o], ay = T[o + 4] - T[o + 1], az = T[o + 5] - T[o + 2];
        var bx = T[o + 6] - T[o], by = T[o + 7] - T[o + 1], bz = T[o + 8] - T[o + 2];
        var nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
        var L = Math.sqrt(nx * nx + ny * ny + nz * nz);
        if (L < 1e-6) continue;
        nx /= L; ny /= L; nz /= L;
        if (Math.abs(ny) > 0.08) continue;
        var h = Math.sqrt(nx * nx + nz * nz); nx /= h; nz /= h;
        var ang = Math.atan2(nz, nx) * 180 / Math.PI; if (ang < 0) ang += 360;
        var cx = (T[o] + T[o + 3] + T[o + 6]) / 3, cz = (T[o + 2] + T[o + 5] + T[o + 8]) / 3;
        caras.push({ i: i, ang: ang, d: nx * cx + nz * cz, area: L / 2 });
      }

      /* 2) agrupar en muros (planos): primero por ángulo, luego por distancia */
      caras.sort(function (a, b) { return a.ang - b.ang; });
      var gruposAng = [], g = null;
      caras.forEach(function (c) {
        if (!g || c.ang - g.ult > TOL_ANG) { g = { caras: [], ult: c.ang }; gruposAng.push(g); }
        g.caras.push(c); g.ult = c.ang;
      });
      if (gruposAng.length > 1) {                     /* el ángulo da la vuelta en 360 */
        var pri = gruposAng[0], ulti = gruposAng[gruposAng.length - 1];
        if (pri.caras[0].ang + 360 - ulti.ult <= TOL_ANG) {
          pri.caras.forEach(function (c) { c.ang += 360; });
          ulti.caras = ulti.caras.concat(pri.caras); gruposAng.shift();
        }
      }
      var planos = [];
      gruposAng.forEach(function (ga) {
        var s = 0, w = 0;
        ga.caras.forEach(function (c) { s += c.ang * c.area; w += c.area; });
        var a = (s / w) * Math.PI / 180, Nx = Math.cos(a), Nz = Math.sin(a);
        ga.caras.forEach(function (c) {
          var o = c.i * 9;
          c.d = Nx * (T[o] + T[o + 3] + T[o + 6]) / 3 + Nz * (T[o + 2] + T[o + 5] + T[o + 8]) / 3;
        });
        ga.caras.sort(function (x, y) { return x.d - y.d; });
        var p = null;
        ga.caras.forEach(function (c) {
          if (!p || c.d - p.ult > TOL_D) { p = { nx: Nx, nz: Nz, caras: [], ult: c.d, area: 0, sd: 0 }; planos.push(p); }
          p.caras.push(c.i); p.ult = c.d; p.area += c.area; p.sd += c.d * c.area;
        });
      });

      /* 3) cada muro se "pinta" en una cuadrícula (u = a lo largo, v = altura) y se buscan huecos cerrados */
      var huecos = [];
      planos.forEach(function (p) {
        if (p.area < (op.areaMinMuro || 3)) return;
        p.d = p.sd / p.area;
        var ux = -p.nz, uz = p.nx;                    /* eje a lo largo del muro */
        var U = [], V = [], uMin = 1e9, uMax = -1e9, vMin = 1e9, vMax = -1e9;
        p.caras.forEach(function (ti) {
          var o = ti * 9;
          for (var k = 0; k < 3; k++) {
            var uu = T[o + k * 3] * ux + T[o + k * 3 + 2] * uz, vv = T[o + k * 3 + 1];
            U.push(uu); V.push(vv);
            if (uu < uMin) uMin = uu; if (uu > uMax) uMax = uu; if (vv < vMin) vMin = vv; if (vv > vMax) vMax = vv;
          }
        });
        var W = Math.ceil((uMax - uMin) / RES) + 2, H = Math.ceil((vMax - vMin) / RES) + 2;
        if (W < 8 || H < 8 || W * H > 6e6) return;
        var u0 = uMin - RES, v0 = vMin - RES;
        var lleno = new Uint8Array(W * H), tol = RES * 0.6;
        for (var t = 0; t < U.length; t += 3) rasterizar(U, V, t, u0, v0, RES, W, H, lleno, tol);

        /* vacío conectado con el borde izq./der./arriba = fuera del muro; lo que queda abajo puede ser puerta */
        var marca = new Int32Array(W * H), pila = [], x, y, idx;
        function sembrar(x, y) { var k = y * W + x; if (!lleno[k] && !marca[k]) { marca[k] = -1; pila.push(k); } }
        for (x = 0; x < W; x++) sembrar(x, H - 1);
        for (y = 0; y < H; y++) { sembrar(0, y); sembrar(W - 1, y); }
        while (pila.length) {
          idx = pila.pop(); x = idx % W; y = (idx / W) | 0;
          if (x > 0) sembrar(x - 1, y); if (x < W - 1) sembrar(x + 1, y);
          if (y > 0) sembrar(x, y - 1); if (y < H - 1) sembrar(x, y + 1);
        }
        var comp = 0;
        for (idx = 0; idx < W * H; idx++) {
          if (lleno[idx] || marca[idx]) continue;
          comp++;
          var celdas = [], x0 = 1e9, x1 = -1, y0 = 1e9, y1 = -1, tocaPiso = false;
          marca[idx] = comp; pila.push(idx);
          while (pila.length) {
            var k = pila.pop(); celdas.push(k);
            x = k % W; y = (k / W) | 0;
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
            if (y === 0) tocaPiso = true;
            var vec = [k - 1, k + 1, k - W, k + W];
            for (var q = 0; q < 4; q++) {
              var m = vec[q];
              if (m < 0 || m >= W * H) continue;
              if ((q === 0 && x === 0) || (q === 1 && x === W - 1)) continue;
              if (!lleno[m] && !marca[m]) { marca[m] = comp; pila.push(m); }
            }
          }
          var ancho = (x1 - x0 + 1) * RES, alto = (y1 - y0 + 1) * RES;
          if (ancho < MIN_LADO || alto < MIN_LADO || ancho > MAX_ANCHO) continue;
          if (celdas.length * RES * RES < 0.6 * ancho * alto * 0.7) continue;     /* forma muy irregular: no es ventana */
          if (tocaPiso && (alto > 0.85 * (vMax - vMin) || alto < 1.6)) continue;
          /* perfil: izquierda/derecha por renglón (en fracción del ancho) */
          var filas = y1 - y0 + 1, izq = new Float32Array(filas).fill(1), der = new Float32Array(filas).fill(0);
          celdas.forEach(function (k) {
            var fx = ((k % W) - x0 + 0.5) / (x1 - x0 + 1), fy = ((k / W) | 0) - y0;
            if (fx - 0.5 / (x1 - x0 + 1) < izq[fy]) izq[fy] = fx - 0.5 / (x1 - x0 + 1);
            if (fx + 0.5 / (x1 - x0 + 1) > der[fy]) der[fy] = fx + 0.5 / (x1 - x0 + 1);
          });
          var N = 24, perfil = [];
          for (var r = 0; r < N; r++) {
            var fy2 = Math.min(filas - 1, Math.round((r + 0.5) / N * filas - 0.5));
            perfil.push([Math.max(0, +izq[fy2].toFixed(3)), Math.min(1, +der[fy2].toFixed(3))]);
          }
          var tipo = clasificar(perfil, ancho, alto, tocaPiso);
          var uc = u0 + (x0 + x1 + 1) / 2 * RES, vc = v0 + (y0 + y1 + 1) / 2 * RES;
          huecos.push({
            tipo: tipo.tipo, arranque: tipo.arranque,
            ancho: +ancho.toFixed(3), alto: +alto.toFixed(3),
            normal: [p.nx, 0, p.nz],
            centro: [p.nx * p.d + ux * uc, vc, p.nz * p.d + uz * uc],
            perfil: perfil, plano: planos.indexOf(p)
          });
        }
      });

      /* 4) quedarse con los de paredes EXTERIORES: hacia un lado del hueco no hay nada (afuera) y hacia el otro sí (la sala).
            Se prueban los dos sentidos por si en Blender la cara quedó con la normal al revés. */
      var indice = indicePorAltura(T, n);
      /* Se lanzan rayos desde la pared que RODEA al hueco (izquierda, derecha y arriba), no por el hueco:
         así un hueco interior alineado con una ventana de afuera no se confunde con uno exterior. */
      function libresHacia(hc, s) {
        var nx = hc.normal[0] * s, nz = hc.normal[2] * s, ux = -hc.normal[2], uz = hc.normal[0], libres = 0;
        [[-0.5, 0, -0.3, 0], [0.5, 0, 0.3, 0], [0, 0.5, 0, 0.3]].forEach(function (pr) {
          var du = pr[0] * hc.ancho + pr[2], dv = pr[1] * hc.alto + pr[3];
          var ox = hc.centro[0] + ux * du + nx * 0.03, oz = hc.centro[2] + uz * du + nz * 0.03, oy = hc.centro[1] + dv;
          if (!rayo(T, indice, ox, oy, oz, nx, 0, nz, op.alcance || 80, 0.2).length) libres++;   /* lo que esté a <20 cm son molduras */
        });
        return libres;
      }
      var fuera = huecos.filter(function (hc) {
        if (libresHacia(hc, 1) >= 2) return true;
        if (libresHacia(hc, -1) >= 2) { hc.normal = [-hc.normal[0], 0, -hc.normal[2]]; hc.perfil = hc.perfil.map(function (f) { return [+(1 - f[1]).toFixed(3), +(1 - f[0]).toFixed(3)]; }); return true; }
        return false;
      });
      /* el mismo hueco sale en la cara de afuera y en la de adentro: queda el de más afuera */
      fuera.sort(function (a, b) { return (b.centro[0] * b.normal[0] + b.centro[2] * b.normal[2]) - (a.centro[0] * a.normal[0] + a.centro[2] * a.normal[2]); });
      var unicos = [];
      fuera.forEach(function (hc) {
        var dup = unicos.some(function (u) {
          if (u.normal[0] * hc.normal[0] + u.normal[2] * hc.normal[2] < 0.97) return false;
          var dx = u.centro[0] - hc.centro[0], dy = u.centro[1] - hc.centro[1], dz = u.centro[2] - hc.centro[2];
          var prof = Math.abs(dx * u.normal[0] + dz * u.normal[2]), lat = Math.sqrt(Math.max(0, dx * dx + dz * dz - prof * prof));
          return prof < 2 && lat < 0.5 * Math.max(u.ancho, hc.ancho) && Math.abs(dy) < 0.5 * Math.max(u.alto, hc.alto);
        });
        if (!dup) unicos.push(hc);
      });
      fuera = unicos;

      /* 5) grosor del muro: rayo hacia adentro junto al hueco */
      fuera.forEach(function (hc) {
        var nx = hc.normal[0], nz = hc.normal[2], ux = -nz, uz = nx, medidas = [];
        [[-0.5, 0], [0.5, 0], [0, 0.5]].forEach(function (pr) {
          var du = pr[0] ? pr[0] * hc.ancho + Math.sign(pr[0]) * 0.12 : 0, dv = pr[1] ? pr[1] * hc.alto + 0.12 : 0;
          var ox = hc.centro[0] + ux * du + nx * 0.5, oz = hc.centro[2] + uz * du + nz * 0.5, oy = hc.centro[1] + dv;
          var ts = rayo(T, indice, ox, oy, oz, -nx, 0, -nz, 3);
          if (ts.length >= 2 && Math.abs(ts[0] - 0.5) < 0.1) {
            for (var k = 1; k < ts.length; k++) { var g2 = ts[k] - ts[0]; if (g2 > 0.04) { if (g2 < 2) medidas.push(g2); break; } }
          }
        });
        medidas.sort(function (a, b) { return a - b; });
        hc.grosor = medidas.length ? +medidas[(medidas.length / 2) | 0].toFixed(3) : (op.grosorPorDefecto || 0.3);
      });

      /* 6) ventanas de la cúpula (si el edificio tiene una) */
      if (op.cupula !== false) fuera = fuera.concat(cupula(T, n, op, fuera));
      return fuera;
    }

    function clasificar(perfil, ancho, alto, tocaPiso) {
      var N = perfil.length, anchos = perfil.map(function (f) { return f[1] - f[0]; });
      var max = Math.max.apply(null, anchos), arriba = anchos[N - 1], abajo = anchos[0];
      var arranque = 1;
      for (var r = N - 1; r >= 0; r--) if (anchos[r] >= 0.93 * max) { arranque = (r + 1) / N; break; }
      var subida = (1 - arranque) * alto;
      if (tocaPiso) return { tipo: 'puerta', arranque: subida > 0.12 * ancho ? +arranque.toFixed(3) : 1 };
      if (abajo < 0.75 * max && arriba < 0.75 * max) return { tipo: 'redonda', arranque: 0.5 };
      if (arriba < 0.8 * max && subida > 0.12 * ancho) return { tipo: 'arco', arranque: +arranque.toFixed(3) };
      return { tipo: 'recta', arranque: 1 };
    }

    /* cuadrícula 2D: celda llena si el triángulo la toca (con un poco de tolerancia para no dejar rendijas) */
    function rasterizar(U, V, t, u0, v0, R, W, H, lleno, tol) {
      var ax = (U[t] - u0) / R, ay = (V[t] - v0) / R, bx = (U[t + 1] - u0) / R, by = (V[t + 1] - v0) / R, cx = (U[t + 2] - u0) / R, cy = (V[t + 2] - v0) / R;
      var ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(ar) < 1e-9) return;
      if (ar < 0) { var sx = bx, sy = by; bx = cx; by = cy; cx = sx; cy = sy; }
      var e = tol / R;
      var xa = Math.max(0, Math.floor(Math.min(ax, bx, cx) - e)), xb = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx) + e));
      var ya = Math.max(0, Math.floor(Math.min(ay, by, cy) - e)), yb = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy) + e));
      var E = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]].map(function (s) {
        var dx = s[2] - s[0], dy = s[3] - s[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
        return [s[0], s[1], dx / l, dy / l];
      });
      for (var y = ya; y <= yb; y++) for (var x = xa; x <= xb; x++) {
        var px = x + 0.5, py = y + 0.5, ok = true;
        for (var k = 0; k < 3 && ok; k++) { var s2 = E[k]; if (s2[2] * (py - s2[1]) - s2[3] * (px - s2[0]) < -e) ok = false; }
        if (ok) lleno[y * W + x] = 1;
      }
    }

    /* índice simple por franjas de altura para que los rayos horizontales prueben pocos triángulos */
    function indicePorAltura(T, n) {
      var F = 0.5, mapa = {};
      for (var i = 0; i < n; i++) {
        var o = i * 9, y0 = Math.min(T[o + 1], T[o + 4], T[o + 7]), y1 = Math.max(T[o + 1], T[o + 4], T[o + 7]);
        for (var b = Math.floor(y0 / F); b <= Math.floor(y1 / F); b++) (mapa[b] || (mapa[b] = [])).push(i);
      }
      return { F: F, mapa: mapa };
    }

    /* rayo contra triángulos (ambas caras); devuelve las distancias ordenadas */
    function rayo(T, ind, ox, oy, oz, dx, dy, dz, tMax, tMin) {
      tMin = tMin || 1e-4;
      var lista = ind.mapa[Math.floor(oy / ind.F)] || [], ts = [];
      for (var j = 0; j < lista.length; j++) {
        var o = lista[j] * 9;
        var e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2];
        var e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
        var px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x;
        var det = e1x * px + e1y * py + e1z * pz;
        if (Math.abs(det) < 1e-9) continue;
        var inv = 1 / det, sx = ox - T[o], sy = oy - T[o + 1], sz = oz - T[o + 2];
        var uu = (sx * px + sy * py + sz * pz) * inv; if (uu < 0 || uu > 1) continue;
        var qx = sy * e1z - sz * e1y, qy = sz * e1x - sx * e1z, qz = sx * e1y - sy * e1x;
        var vv = (dx * qx + dy * qy + dz * qz) * inv; if (vv < 0 || uu + vv > 1) continue;
        var t = (e2x * qx + e2y * qy + e2z * qz) * inv;
        if (t > tMin && t < tMax) ts.push(t);
      }
      return ts.sort(function (a, b) { return a - b; });
    }

    /* ---------- CÚPULA: huecos en una superficie redonda (entre costillas) ----------
       Se busca una parte del techo que dé la vuelta completa alrededor de un eje vertical
       con casi el mismo radio (eso es una cúpula o un tambor). Se "desenrolla" en
       (ángulo, altura) y se buscan los vacíos cerrados igual que en los muros. */
    function cupula(T, n, op, previos) {
      var RES = op.resolucion || 0.05, i, o, k;
      var yMin = 1e9, yMax = -1e9;
      for (i = 1; i < T.length; i += 3) { if (T[i] < yMin) yMin = T[i]; if (T[i] > yMax) yMax = T[i]; }
      var corte = yMax - 0.25 * (yMax - yMin), x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (i = 0; i < T.length; i += 3) if (T[i + 1] > corte) {
        if (T[i] < x0) x0 = T[i]; if (T[i] > x1) x1 = T[i]; if (T[i + 2] < z0) z0 = T[i + 2]; if (T[i + 2] > z1) z1 = T[i + 2];
      }
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      /* franjas de 0.5 m desde arriba: ¿dan la vuelta completa con radio parecido? */
      var F = 0.5, nb = Math.ceil((yMax - yMin) / F) + 1, radios = [], sect = [];
      for (k = 0; k < nb; k++) { radios.push([]); sect.push(0); }
      var ang = new Float32Array(n), rad = new Float32Array(n), cyT = new Float32Array(n);
      for (i = 0; i < n; i++) {
        o = i * 9;
        var mx = (T[o] + T[o + 3] + T[o + 6]) / 3 - cx, my = (T[o + 1] + T[o + 4] + T[o + 7]) / 3, mz = (T[o + 2] + T[o + 5] + T[o + 8]) / 3 - cz;
        rad[i] = Math.sqrt(mx * mx + mz * mz); ang[i] = Math.atan2(mz, mx); cyT[i] = my;
        if (rad[i] > 1) radios[Math.floor((yMax - my) / F)].push(i);
      }
      var simetrica = [], rMed = [];
      for (k = 0; k < nb; k++) {
        var L = radios[k];
        if (L.length < 12) { simetrica.push(null); rMed.push(0); continue; }
        var rs = L.map(function (t) { return rad[t]; }).sort(function (a, b) { return a - b; });
        var med = rs[(rs.length / 2) | 0], p10 = rs[(rs.length * 0.1) | 0], p90 = rs[(rs.length * 0.9) | 0];
        var cub = new Uint8Array(36), c = 0;
        L.forEach(function (t) { if (rad[t] > med * 0.6 && rad[t] < med * 1.4) cub[Math.min(35, Math.floor((ang[t] + Math.PI) / (Math.PI * 2) * 36))] = 1; });
        for (var s = 0; s < 36; s++) c += cub[s];
        simetrica.push(c >= 32 && (p90 - p10) / med < 0.35); rMed.push(med);
      }
      /* desde arriba, la franja simétrica más larga con radio de cúpula (> 3 m) */
      var ini = -1, fin = -1, huecoFr = 0;
      for (k = 0; k < nb; k++) {
        if (simetrica[k] === true && rMed[k] > 3) { if (ini < 0) ini = k; fin = k; huecoFr = 0; }
        else if (ini >= 0) { if (simetrica[k] === null && ++huecoFr <= 2) continue; break; }
      }
      if (ini < 0 || (fin - ini + 1) * F < (op.altoMinCupula || 3)) return [];
      var yA = yMax - (fin + 1) * F, yB = yMax - ini * F;
      var lista = [], rr = [];
      for (k = ini; k <= fin; k++) { radios[k].forEach(function (t) { lista.push(t); }); if (rMed[k]) rr.push(rMed[k]); }
      rr.sort(function (a, b) { return a - b; });
      var rRef = rr[rr.length - 1];                                   /* radio mayor: la cuadrícula no pierde detalle */
      var W = Math.ceil(Math.PI * 2 * rRef / RES), H = Math.ceil((yB - yA) / RES) + 2;
      if (W * H > 8e6) return [];
      var lleno = new Uint8Array(W * H), U = [0, 0, 0], V = [0, 0, 0], tol = RES * 0.6;
      lista.forEach(function (t) {
        if (rad[t] < 0.3 * rRef) return;
        var oo = t * 9, a0 = null;
        for (var v = 0; v < 3; v++) {
          var a = Math.atan2(T[oo + v * 3 + 2] - cz, T[oo + v * 3] - cx);
          if (a0 === null) a0 = a; else { while (a - a0 > Math.PI) a -= Math.PI * 2; while (a - a0 < -Math.PI) a += Math.PI * 2; }
          U[v] = (a + Math.PI) * rRef; V[v] = T[oo + v * 3 + 1];
        }
        if (Math.max(U[0], U[1], U[2]) - Math.min(U[0], U[1], U[2]) > W * RES * 0.25) return;
        rasterizarEnvuelto(U, V, -RES, yA - RES, RES, W, H, lleno, tol);
      });
      /* vacíos cerrados (el eje x da la vuelta) */
      var marca = new Int32Array(W * H), pila = [], x, y, idx;
      function sembrar(k2) { if (!lleno[k2] && !marca[k2]) { marca[k2] = -1; pila.push(k2); } }
      for (x = 0; x < W; x++) { sembrar(x); sembrar((H - 1) * W + x); }
      function vecinos(k2, fn) { var xx = k2 % W, yy = (k2 / W) | 0; fn(yy * W + (xx + 1) % W); fn(yy * W + (xx + W - 1) % W); if (yy > 0) fn(k2 - W); if (yy < H - 1) fn(k2 + W); }
      while (pila.length) vecinos(pila.pop(), sembrar);
      var res = [], comp = 0;
      for (idx = 0; idx < W * H; idx++) {
        if (lleno[idx] || marca[idx]) continue;
        comp++; marca[idx] = comp; pila.push(idx);
        var celdas = 0, ys0 = 1e9, ys1 = -1, xs = [];
        while (pila.length) {
          var q = pila.pop(); celdas++;
          y = (q / W) | 0; xs.push(q % W);
          if (y < ys0) ys0 = y; if (y > ys1) ys1 = y;
          vecinos(q, function (m) { if (!lleno[m] && !marca[m]) { marca[m] = comp; pila.push(m); } });
        }
        /* rango de x con la vuelta: el hueco más grande entre columnas ocupadas marca el corte */
        xs.sort(function (a, b) { return a - b; });
        var xa = xs[0], xb = xs[xs.length - 1], salto = W - xb + xa;     /* el salto "de la vuelta" */
        for (k = 1; k < xs.length; k++) if (xs[k] - xs[k - 1] > salto) { salto = xs[k] - xs[k - 1]; xa = xs[k]; xb = xs[k - 1] + W; }
        var anchoU = (xb - xa + 1) * RES, alto = (ys1 - ys0 + 1) * RES;
        if (anchoU < (op.minLado || 0.35) || alto < (op.minLado || 0.35) || anchoU > (op.maxAncho || 6)) continue;
        if (celdas * RES * RES < 0.45 * anchoU * alto) continue;
        var tA = (xa * RES - RES) / rRef - Math.PI, tB = ((xb + 1) * RES - RES) / rRef - Math.PI;
        var y0 = yA - RES + ys0 * RES, y1 = yA - RES + (ys1 + 1) * RES;
        /* radio de la superficie alrededor del hueco (a media cáscara): recta r = a + b·y */
        var sy = 0, sr = 0, syy = 0, syr = 0, cnt = 0, tm = (tA + tB) / 2, dt = (tB - tA) / 2 + 0.05;
        lista.forEach(function (t) {
          if (cyT[t] < y0 - 0.4 || cyT[t] > y1 + 0.4 || rad[t] < 0.6 * rRef) return;
          var da = ang[t] - tm; while (da > Math.PI) da -= Math.PI * 2; while (da < -Math.PI) da += Math.PI * 2;
          if (Math.abs(da) > dt * 1.6) return;
          sy += cyT[t]; sr += rad[t]; syy += cyT[t] * cyT[t]; syr += cyT[t] * rad[t]; cnt++;
        });
        if (cnt < 4) continue;
        var den = cnt * syy - sy * sy, b = Math.abs(den) > 1e-6 ? (cnt * syr - sy * sr) / den : 0, a2 = (sr - b * sy) / cnt;
        var r0 = a2 + b * y0, r1 = a2 + b * y1;
        function punto(t, yy, r) { return [cx + Math.cos(t) * r, yy, cz + Math.sin(t) * r]; }
        /* vista desde afuera: la derecha es el ángulo menor */
        var esq = [punto(tB, y0, r0), punto(tA, y0, r0), punto(tA, y1, r1), punto(tB, y1, r1)];
        var cxm = (esq[0][0] + esq[1][0] + esq[2][0] + esq[3][0]) / 4, czm = (esq[0][2] + esq[1][2] + esq[2][2] + esq[3][2]) / 4, cym = (y0 + y1) / 2;
        var dup = previos.some(function (p) {
          var dx = p.centro[0] - cxm, dy = p.centro[1] - cym, dz = p.centro[2] - czm;
          return Math.sqrt(dx * dx + dy * dy + dz * dz) < 0.5 * Math.max(p.ancho, p.alto) + 0.5;
        });
        if (dup) continue;
        var rm = (r0 + r1) / 2, ancho = 2 * rm * Math.sin((tB - tA) / 2), inclinado = Math.sqrt((y1 - y0) * (y1 - y0) + (r1 - r0) * (r1 - r0));
        res.push({
          tipo: 'recta', arranque: 1, cupula: true,
          ancho: +ancho.toFixed(3), alto: +inclinado.toFixed(3), grosor: 0,
          normal: [Math.cos(tm), 0, Math.sin(tm)],
          centro: [+cxm.toFixed(4), +cym.toFixed(4), +czm.toFixed(4)],
          esquinas: esq.map(function (e) { return e.map(function (v) { return +v.toFixed(4); }); })
        });
      }
      return res;
    }

    function rasterizarEnvuelto(U, V, u0, v0, R, W, H, lleno, tol) {
      var ax = (U[0] - u0) / R, ay = (V[0] - v0) / R, bx = (U[1] - u0) / R, by = (V[1] - v0) / R, cx = (U[2] - u0) / R, cy = (V[2] - v0) / R;
      var ar = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
      if (Math.abs(ar) < 1e-9) return;
      if (ar < 0) { var sx = bx, sy = by; bx = cx; by = cy; cx = sx; cy = sy; }
      var e = tol / R;
      var xa = Math.floor(Math.min(ax, bx, cx) - e), xb = Math.ceil(Math.max(ax, bx, cx) + e);
      var ya = Math.max(0, Math.floor(Math.min(ay, by, cy) - e)), yb = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy) + e));
      var E = [[ax, ay, bx, by], [bx, by, cx, cy], [cx, cy, ax, ay]].map(function (s) {
        var dx = s[2] - s[0], dy = s[3] - s[1], l = Math.sqrt(dx * dx + dy * dy) || 1;
        return [s[0], s[1], dx / l, dy / l];
      });
      for (var y = ya; y <= yb; y++) for (var x = xa; x <= xb; x++) {
        var px = x + 0.5, py = y + 0.5, ok = true;
        for (var k = 0; k < 3 && ok; k++) { var s2 = E[k]; if (s2[2] * (py - s2[1]) - s2[3] * (px - s2[0]) < -e) ok = false; }
        if (ok) lleno[y * W + (((x % W) + W) % W)] = 1;
      }
    }
    root.VentanasDetector = { detectar: detectar };
  }
  fabricaDetector(GLOBAL);
  if (typeof module !== 'undefined' && module.exports) module.exports = GLOBAL.VentanasDetector;
  if (typeof AFRAME === 'undefined') return;

  /* ======================================================================
     2) DISEÑOS (se pintan con canvas, no hay imágenes que descargar)
        Inspirados en la lámina "Ventanas superiores / Arcos inferiores y puertas":
        · recta   → vitral floral: paneles con flor y hojas, vidrio azul, verde y ocre,
                    con su red de plomo y marco de madera.
        · arco    → abanico de vitral arriba (rayos de sol) y celosía de hierro forjado
                    con estrellas de 8 puntas abajo, en dos hojas.
        · puerta  → puerta de madera tallada de dos hojas, rejilla de hierro arriba,
                    tableros abajo y herrajes dorados (abanico si es de arco).
        · redonda → rosetón.
     ====================================================================== */
  /* Paleta fija de la lámina (paleta: fija). Con "armonia" o "contraste" se arma una nueva
     a partir de los colores y texturas del museo (ver armarPaleta más abajo).
     Los nombres son "lugares" del diseño: azul = vidrio principal, verde = vidrio 2,
     ocre = vidrio de acento, crema/ambar = vidrio claro, madera = marcos, oro = herrajes. */
  var COL_FIJA = {
    azul: '#1f4a7d', azulClaro: '#3f74a8', verde: '#4c7a48', verdeClaro: '#7ea65c',
    ocre: '#c9973a', ocreClaro: '#e3bf62', crema: '#eadcae', ambar: '#d8b36a',
    plomo: '#1c1916', hierro: '#16130f', madera: '#4a2f1c', maderaClara: '#7a5131', oro: '#d6ad4a'
  };
  var COL = COL_FIJA;

  /* ---------- paleta que combina o contrasta con el museo ---------- */
  function aHsl(r, g, b) {
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
    if (d > 1e-6) {
      s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
      h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60;
    }
    return { h: h, s: s, l: l };
  }
  function hsl(h, s, l) {
    h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, r = 0, g = 0, b = 0;
    if (h < 60) { r = c; g = x; } else if (h < 120) { r = x; g = c; } else if (h < 180) { g = c; b = x; }
    else if (h < 240) { g = x; b = c; } else if (h < 300) { r = x; b = c; } else { r = c; b = x; }
    return '#' + [r, g, b].map(function (v) { var t = Math.round((v + m) * 255).toString(16); return t.length < 2 ? '0' + t : t; }).join('');
  }
  function limitar(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* muestras: [{ r, g, b (0..1, sRGB), peso }] — un color promedio por material, pesado por su área */
  function armarPaleta(muestras, modo) {
    if (modo === 'fija' || !muestras || !muestras.length) return COL_FIJA;
    var total = 0, M = muestras.map(function (m) { var c = aHsl(m.r, m.g, m.b); c.peso = m.peso; total += m.peso; return c; });
    M.forEach(function (c) { c.fr = c.peso / (total || 1); });
    /* tonos con color (no grises), agrupados de 30 en 30 grados */
    var bins = new Float32Array(12), sumS = new Float32Array(12);
    M.forEach(function (c) { if (c.s > 0.1 && c.l > 0.08 && c.l < 0.92) { var k = Math.floor(c.h / 30) % 12; bins[k] += c.fr * c.s; sumS[k] += c.fr * c.s * c.s; } });
    var k1 = 0, k2 = -1, i;
    for (i = 1; i < 12; i++) if (bins[i] > bins[k1]) k1 = i;
    var hayColor = bins[k1] > 0.01;
    function tonoDe(k) {                      /* tono promedio (circular) del grupo */
      var x = 0, y = 0;
      M.forEach(function (c) { if (c.s > 0.1 && Math.floor(c.h / 30) % 12 === k) { var w = c.fr * c.s; x += Math.cos(c.h * Math.PI / 180) * w; y += Math.sin(c.h * Math.PI / 180) * w; } });
      return Math.atan2(y, x) * 180 / Math.PI;
    }
    var base = hayColor ? tonoDe(k1) : 30, sBase = hayColor ? sumS[k1] / bins[k1] : 0.2;
    for (i = 0; i < 12; i++) {
      var dist = Math.min(Math.abs(i - k1), 12 - Math.abs(i - k1));
      if (dist >= 2 && bins[i] >= 0.25 * bins[k1] && (k2 < 0 || bins[i] > bins[k2])) k2 = i;
    }
    var segundo = k2 >= 0 ? tonoDe(k2) : null;
    /* el muro más claro (para el vidrio claro) y la madera más oscura (para los marcos) */
    var claro = null, oscuro = null;
    M.forEach(function (c) {
      if (c.fr < 0.05) return;
      if (!claro || c.l > claro.l) claro = c;
      if (c.s > 0.1 && c.l < 0.45 && (!oscuro || c.l < oscuro.l)) oscuro = c;
    });
    var hMad = oscuro ? oscuro.h : base, sMad = oscuro ? limitar(oscuro.s, 0.25, 0.5) : 0.35, lMad = oscuro ? limitar(oscuro.l * 0.8, 0.13, 0.22) : 0.18;
    var P = {
      madera: hsl(hMad, sMad, lMad), maderaClara: hsl(hMad, sMad, lMad + 0.13),
      plomo: hsl(hMad, 0.15, 0.09), hierro: hsl(hMad, 0.12, 0.07)
    };
    var g1, g2, g3, S;
    if (modo === 'contraste') {
      /* colores complementarios del museo + un acento de su propio tono para amarrar */
      S = limitar(sBase * 1.4, 0.42, 0.7);
      g1 = base + 180; g2 = segundo != null ? segundo + 180 : base + 150; g3 = base;
      P.crema = hsl(base + 180, 0.25, 0.85); P.ambar = hsl(base + 180, 0.3, 0.72);
      P.oro = hsl(42, 0.65, 0.58);
    } else {
      /* armonía: tonos vecinos a los del museo (análogos) y su segundo color si lo tiene */
      S = limitar(sBase * 1.2, 0.38, 0.6);
      g1 = base; g2 = segundo != null ? segundo : base + 35; g3 = base - 28;
      var hClaro = claro && claro.s > 0.08 ? claro.h : base;
      P.crema = hsl(hClaro, limitar(claro ? claro.s : 0.2, 0.15, 0.35), 0.85); P.ambar = hsl(base, 0.42, 0.7);
      P.oro = hsl((base + 42) / 2, 0.6, 0.58);
    }
    P.azul = hsl(g1, S, 0.32); P.azulClaro = hsl(g1, S - 0.05, 0.52);
    P.verde = hsl(g2, S, 0.34); P.verdeClaro = hsl(g2, S - 0.05, 0.54);
    P.ocre = hsl(g3, S + 0.1, 0.5); P.ocreClaro = hsl(g3, S + 0.05, 0.66);
    return P;
  }

  function azar(semilla) {   /* números "al azar" pero siempre iguales para el mismo diseño */
    var a = semilla >>> 0;
    return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  /* contorno del hueco dentro del lienzo (con un margen hacia adentro) */
  function contorno(ctx, f, W, H, m) {
    ctx.beginPath();
    if (f.tipo === 'redonda') { ctx.ellipse(W / 2, H / 2, W / 2 - m, H / 2 - m, 0, 0, Math.PI * 2); return; }
    var ys = arranqueY(f, H);
    if (ys <= m + 1) { ctx.rect(m, m, W - 2 * m, H - 2 * m); return; }
    ctx.moveTo(m, H - m); ctx.lineTo(m, ys);
    ctx.ellipse(W / 2, ys, W / 2 - m, Math.max(1, ys - m), 0, Math.PI, Math.PI * 2);
    ctx.lineTo(W - m, H - m); ctx.closePath();
  }
  function arranqueY(f, H) { return (f.tipo === 'arco' || f.tipo === 'puerta') && f.arranque < 0.97 ? H * (1 - f.arranque) : 0; }

  /* Opacidad del vidrio (0 = no se ve, 1 = opaco). Plomo, hierro y madera siempre opacos.
     El vidrio REEMPLAZA lo que había debajo (no se encima), así cada pieza tiene la misma transparencia. */
  var ALFA_VIDRIO = 1;
  function vidrioRuta(ctx, color) {
    ctx.save(); ctx.clip();
    ctx.clearRect(-2, -2, ctx.canvas.width + 4, ctx.canvas.height + 4);
    ctx.globalAlpha = ALFA_VIDRIO; ctx.fillStyle = color;
    ctx.fillRect(-2, -2, ctx.canvas.width + 4, ctx.canvas.height + 4);
    ctx.restore();
  }
  /* vidrio: color con vetas suaves para que no se vea plano (las vetas no cambian la transparencia) */
  function vidrio(ctx, color, x, y, w, h, r) {
    ctx.beginPath(); ctx.rect(x, y, w, h); vidrioRuta(ctx, color);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.globalCompositeOperation = 'source-atop';
    for (var i = 0; i < 5; i++) {
      var gx = x + r() * w, gy = y + r() * h, gr = Math.max(w, h) * (0.3 + r() * 0.5);
      var g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      var claro = r() > 0.5;
      g.addColorStop(0, claro ? 'rgba(255,255,235,0.22)' : 'rgba(0,0,20,0.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    }
    ctx.restore();
  }
  function plomo(ctx, ancho) { ctx.strokeStyle = COL.plomo; ctx.lineWidth = ancho; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke(); }
  function llenar(ctx, color, lw) { vidrioRuta(ctx, color); if (lw) plomo(ctx, lw); }

  /* --- vitral floral (estilo de la lámina: flor central, hojas verdes, arco ocre, fondo azul) --- */
  function panelFloral(ctx, x, y, w, h, lw, r) {
    var b = Math.min(w, h) * 0.085;               /* cenefa del panel */
    vidrio(ctx, COL.ocre, x, y, w, h, r);
    /* cenefa en cuadritos azul/verde */
    var n = Math.max(3, Math.round(w / (b * 1.7))), m = Math.max(3, Math.round(h / (b * 1.7))), k;
    for (k = 0; k < n; k++) {
      var cx = x + (k + 0.5) * w / n;
      if (k % 2 === 0) { ctx.beginPath(); ctx.rect(cx - b * 0.3, y + b * 0.2, b * 0.6, b * 0.6); ctx.rect(cx - b * 0.3, y + h - b * 0.8, b * 0.6, b * 0.6); vidrioRuta(ctx, COL.azulClaro); }
    }
    for (k = 0; k < m; k++) {
      var cy = y + (k + 0.5) * h / m;
      if (k % 2 === 0) { ctx.beginPath(); ctx.rect(x + b * 0.2, cy - b * 0.3, b * 0.6, b * 0.6); ctx.rect(x + w - b * 0.8, cy - b * 0.3, b * 0.6, b * 0.6); vidrioRuta(ctx, COL.verdeClaro); }
    }
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.rect(x + b, y + b, w - 2 * b, h - 2 * b); plomo(ctx, lw);
    var ix = x + b, iy = y + b, iw = w - 2 * b, ih = h - 2 * b, cx0 = ix + iw / 2, base = iy + ih;
    vidrio(ctx, COL.azul, ix, iy, iw, ih, r);
    ctx.save(); ctx.beginPath(); ctx.rect(ix, iy, iw, ih); ctx.clip();
    /* arco ocre apuntado (ogiva) */
    function ogiva(e) {
      var l = ix + iw * e, rr = ix + iw * (1 - e), t = iy + ih * (0.04 + e * 0.6);
      ctx.beginPath(); ctx.moveTo(l, base + lw); ctx.lineTo(l, iy + ih * 0.5);
      ctx.bezierCurveTo(l, iy + ih * 0.22, cx0 - iw * 0.12, t + ih * 0.05, cx0, t);
      ctx.bezierCurveTo(cx0 + iw * 0.12, t + ih * 0.05, rr, iy + ih * 0.22, rr, iy + ih * 0.5);
      ctx.lineTo(rr, base + lw); ctx.closePath();
    }
    ogiva(0.06); llenar(ctx, COL.ocreClaro, lw);
    ogiva(0.15); llenar(ctx, COL.azulClaro, lw);
    /* hojas grandes (verde) y chicas (verde claro), en espejo */
    for (var lado = -1; lado <= 1; lado += 2) {
      ctx.beginPath(); ctx.moveTo(cx0, base);
      ctx.bezierCurveTo(cx0 + lado * iw * 0.5, base - ih * 0.1, cx0 + lado * iw * 0.46, iy + ih * 0.42, cx0 + lado * iw * 0.16, iy + ih * 0.34);
      ctx.bezierCurveTo(cx0 + lado * iw * 0.3, iy + ih * 0.55, cx0 + lado * iw * 0.14, base - ih * 0.16, cx0, base);
      llenar(ctx, COL.verde, lw);
      ctx.beginPath(); ctx.moveTo(cx0, base - ih * 0.05);
      ctx.bezierCurveTo(cx0 + lado * iw * 0.3, base - ih * 0.2, cx0 + lado * iw * 0.26, iy + ih * 0.5, cx0 + lado * iw * 0.06, iy + ih * 0.42);
      ctx.bezierCurveTo(cx0 + lado * iw * 0.14, iy + ih * 0.6, cx0 + lado * iw * 0.06, base - ih * 0.2, cx0, base - ih * 0.05);
      llenar(ctx, COL.verdeClaro, lw);
    }
    /* botón de la flor */
    ctx.beginPath(); ctx.moveTo(cx0, base - ih * 0.08);
    ctx.bezierCurveTo(cx0 - iw * 0.16, base - ih * 0.3, cx0 - iw * 0.1, iy + ih * 0.3, cx0, iy + ih * 0.2);
    ctx.bezierCurveTo(cx0 + iw * 0.1, iy + ih * 0.3, cx0 + iw * 0.16, base - ih * 0.3, cx0, base - ih * 0.08);
    llenar(ctx, COL.ocre, lw);
    ctx.beginPath(); ctx.moveTo(cx0, base - ih * 0.18);
    ctx.bezierCurveTo(cx0 - iw * 0.07, base - ih * 0.35, cx0 - iw * 0.04, iy + ih * 0.38, cx0, iy + ih * 0.32);
    ctx.bezierCurveTo(cx0 + iw * 0.04, iy + ih * 0.38, cx0 + iw * 0.07, base - ih * 0.35, cx0, base - ih * 0.18);
    llenar(ctx, COL.azul, lw);
    /* tallo y cáliz */
    ctx.beginPath(); ctx.ellipse(cx0, base - ih * 0.06, iw * 0.1, ih * 0.045, 0, 0, Math.PI * 2); llenar(ctx, COL.ocreClaro, lw);
    ctx.restore();
    ctx.beginPath(); ctx.rect(ix, iy, iw, ih); plomo(ctx, lw);
  }

  function disenoRecta(ctx, f, W, H, ppm, r) {
    var marco = Math.max(3, 0.07 * ppm), lw = Math.max(1.5, 0.016 * ppm), barra = marco * 0.75;
    ctx.save(); contorno(ctx, f, W, H, 0); ctx.clip();
    ctx.fillStyle = COL.madera; ctx.fillRect(0, 0, W, H);
    var cols = f.ancho >= 2.2 ? 2 : 1;
    var rows = Math.max(1, Math.min(3, Math.round(f.alto / (f.ancho / cols) * 0.9)));
    var x0 = marco, y0 = marco, aw = W - 2 * marco, ah = H - 2 * marco;
    var pw = (aw - barra * (cols - 1)) / cols, ph = (ah - barra * (rows - 1)) / rows;
    for (var c = 0; c < cols; c++) for (var k = 0; k < rows; k++)
      panelFloral(ctx, x0 + c * (pw + barra), y0 + k * (ph + barra), pw, ph, lw, r);
    marcoMadera(ctx, f, W, H, marco);
    ctx.restore();
  }

  /* --- marco de madera con filete (luz y sombra) siguiendo el contorno --- */
  function marcoMadera(ctx, f, W, H, marco) {
    contorno(ctx, f, W, H, marco * 0.5); ctx.strokeStyle = COL.maderaClara; ctx.lineWidth = marco * 0.25; ctx.stroke();
    contorno(ctx, f, W, H, marco); ctx.strokeStyle = COL.plomo; ctx.lineWidth = Math.max(1.5, marco * 0.15); ctx.stroke();
  }

  /* --- abanico de vitral (rayos de sol) dentro del medio punto --- */
  function abanico(ctx, cx, cy, rx, ry, lw, r, madera) {
    var N = Math.max(7, Math.round(rx / ry * 9)) | 1, i;
    ctx.save(); ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, Math.PI, Math.PI * 2); ctx.closePath(); ctx.clip();
    vidrio(ctx, madera ? COL.maderaClara : COL.crema, cx - rx, cy - ry, rx * 2, ry, r);
    for (i = 0; i < N; i++) {
      var a0 = Math.PI + i * Math.PI / N, a1 = a0 + Math.PI / N;
      ctx.beginPath(); ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a0) * rx * 1.1, cy + Math.sin(a0) * ry * 1.1);
      ctx.lineTo(cx + Math.cos(a1) * rx * 1.1, cy + Math.sin(a1) * ry * 1.1); ctx.closePath();
      vidrioRuta(ctx, madera ? (i % 2 ? COL.madera : COL.maderaClara) : (i % 2 ? COL.azul : COL.azulClaro)); plomo(ctx, lw);
    }
    /* anillo exterior ocre en segmentos */
    var anillo = 0.16;
    for (i = 0; i < N * 2; i++) {
      var b0 = Math.PI + i * Math.PI / (N * 2), b1 = b0 + Math.PI / (N * 2);
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, b0, b1);
      ctx.ellipse(cx, cy, rx * (1 - anillo), ry * (1 - anillo), 0, b1, b0, true); ctx.closePath();
      vidrioRuta(ctx, i % 2 ? COL.ocre : COL.verde); plomo(ctx, lw);
    }
    /* centro: medio sol */
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.26, ry * 0.3, 0, Math.PI, Math.PI * 2); ctx.closePath(); llenar(ctx, COL.ocreClaro, lw);
    ctx.beginPath(); ctx.ellipse(cx, cy, rx * 0.13, ry * 0.15, 0, Math.PI, Math.PI * 2); ctx.closePath(); llenar(ctx, madera ? COL.oro : COL.verde, lw);
    ctx.restore();
  }

  /* --- celosía de hierro forjado: estrellas de 8 puntas entrelazadas (motivo islámico) --- */
  function celosia(ctx, x, y, w, h, lw, r, fondo) {
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    vidrio(ctx, fondo || COL.ambar, x, y, w, h, r);
    var cols = Math.max(2, Math.round(w / (Math.min(w, h) / 2.2))), s = w / cols, filas = Math.ceil(h / s) + 1;
    var oy = y + (h - (filas - 1) * s) / 2 - s / 2, hierro = Math.max(1.2, s * 0.035), i, j;
    for (j = 0; j < filas; j++) for (i = 0; i < cols; i++) {
      var cx = x + (i + 0.5) * s, cy = oy + (j + 0.5) * s, R = s * 0.42;
      /* estrella = dos cuadrados girados; adentro, vidrio de color */
      ctx.beginPath();
      for (var p = 0; p < 16; p++) {
        var ang = p * Math.PI / 8 - Math.PI / 2, rad = p % 2 ? R * 0.68 : R;
        var px = cx + Math.cos(ang) * rad, py = cy + Math.sin(ang) * rad;
        if (p) ctx.lineTo(px, py); else ctx.moveTo(px, py);
      }
      ctx.closePath(); vidrioRuta(ctx, (i + j) % 2 ? COL.azul : COL.verde);
      ctx.strokeStyle = COL.hierro; ctx.lineWidth = hierro; ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, cy, R * 0.28, 0, Math.PI * 2); vidrioRuta(ctx, COL.ocreClaro); ctx.stroke();
      /* lazos que unen las estrellas */
      ctx.beginPath();
      ctx.moveTo(cx + R, cy); ctx.lineTo(cx + s - R, cy);
      ctx.moveTo(cx, cy + R); ctx.lineTo(cx, cy + s - R);
      ctx.moveTo(cx + R * 0.7, cy + R * 0.7); ctx.lineTo(cx + s / 2, cy + s / 2); ctx.lineTo(cx + s - R * 0.7, cy + R * 0.7);
      ctx.moveTo(cx + s / 2, cy + s / 2); ctx.lineTo(cx + R * 0.7, cy + s - R * 0.7);
      ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + s / 2, cy + s / 2, s * 0.06, 0, Math.PI * 2); ctx.fillStyle = COL.ocre; ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.beginPath(); ctx.rect(x, y, w, h); ctx.strokeStyle = COL.hierro; ctx.lineWidth = hierro * 1.6; ctx.stroke();
    void lw;
  }

  function disenoArco(ctx, f, W, H, ppm, r) {
    var marco = Math.max(3, 0.08 * ppm), lw = Math.max(1.5, 0.016 * ppm), ys = arranqueY(f, H);
    ctx.save(); contorno(ctx, f, W, H, 0); ctx.clip();
    ctx.fillStyle = COL.madera; ctx.fillRect(0, 0, W, H);
    var travesano = marco * 0.8;
    if (ys > marco) abanico(ctx, W / 2, ys - travesano / 2, W / 2 - marco, ys - travesano / 2 - marco, lw, r, false);
    var y0 = Math.max(marco, ys + travesano / 2), hojas = f.ancho > 1.1 ? 2 : 1, parteal = marco * 0.7;
    var hw = (W - 2 * marco - parteal * (hojas - 1)) / hojas, hh = H - marco - y0;
    for (var k = 0; k < hojas; k++) {
      var hx = marco + k * (hw + parteal);
      /* cada hoja: franja de vitral arriba, celosía grande, zoclo de vitral abajo */
      var fr = Math.min(hh * 0.12, hw * 0.3);
      bandaVitral(ctx, hx, y0, hw, fr, lw, r);
      celosia(ctx, hx, y0 + fr, hw, hh - fr * 2, lw, r);
      bandaVitral(ctx, hx, y0 + hh - fr, hw, fr, lw, r);
    }
    if (ys > marco) { ctx.fillStyle = COL.madera; ctx.fillRect(0, ys - travesano / 2, W, travesano); }
    marcoMadera(ctx, f, W, H, marco);
    ctx.restore();
  }

  function bandaVitral(ctx, x, y, w, h, lw, r) {
    var n = Math.max(3, Math.round(w / h * 1.5)), cw = w / n;
    for (var i = 0; i < n; i++) {
      vidrio(ctx, i % 2 ? COL.ocre : COL.verde, x + i * cw, y, cw, h, r);
      ctx.beginPath(); ctx.moveTo(x + i * cw + cw / 2, y + h * 0.15); ctx.lineTo(x + i * cw + cw * 0.85, y + h / 2);
      ctx.lineTo(x + i * cw + cw / 2, y + h * 0.85); ctx.lineTo(x + i * cw + cw * 0.15, y + h / 2); ctx.closePath();
      llenar(ctx, i % 2 ? COL.azulClaro : COL.ocreClaro, lw);
      ctx.beginPath(); ctx.rect(x + i * cw, y, cw, h); plomo(ctx, lw);
    }
  }

  /* --- puerta de madera tallada --- */
  function tablero(ctx, x, y, w, h, u) {
    var g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#8a5d38'); g.addColorStop(1, '#3b2414');
    ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = COL.maderaClara; ctx.fillRect(x + u, y + u, w - 2 * u, h - 2 * u);
    /* rosetón tallado */
    var cx = x + w / 2, cy = y + h / 2, R = Math.min(w, h) * 0.28;
    for (var p = 0; p < 8; p++) {
      ctx.beginPath(); ctx.ellipse(cx + Math.cos(p * Math.PI / 4) * R * 0.5, cy + Math.sin(p * Math.PI / 4) * R * 0.5, R * 0.5, R * 0.2, p * Math.PI / 4, 0, Math.PI * 2);
      ctx.fillStyle = p % 2 ? '#5d3a20' : '#94643c'; ctx.fill();
    }
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.22, 0, Math.PI * 2); ctx.fillStyle = COL.oro; ctx.fill();
    ctx.strokeStyle = '#2a190d'; ctx.lineWidth = Math.max(1, u * 0.3); ctx.strokeRect(x + u, y + u, w - 2 * u, h - 2 * u);
  }

  function disenoPuerta(ctx, f, W, H, ppm, r) {
    var marco = Math.max(4, 0.1 * ppm), lw = Math.max(1.5, 0.016 * ppm), ys = arranqueY(f, H);
    ctx.save(); contorno(ctx, f, W, H, 0); ctx.clip();
    ctx.fillStyle = COL.madera; ctx.fillRect(0, 0, W, H);
    /* vetas de la madera */
    for (var v = 0; v < W; v += Math.max(2, ppm * 0.05)) { ctx.fillStyle = 'rgba(0,0,0,' + (0.05 + r() * 0.08) + ')'; ctx.fillRect(v, 0, Math.max(1, ppm * 0.012), H); }
    if (ys > marco) abanico(ctx, W / 2, ys, W / 2 - marco, ys - marco, lw, r, false);
    var y0 = Math.max(marco, ys + marco * 0.5), hojas = f.ancho > 1.2 ? 2 : 1, junta = marco * 0.4;
    var hw = (W - 2 * marco - junta * (hojas - 1)) / hojas, hh = H - y0, u = marco * 0.35;
    for (var k = 0; k < hojas; k++) {
      var hx = marco + k * (hw + junta), alto1 = hh * 0.36, alto2 = hh * 0.06;
      ctx.fillStyle = '#3a2413'; ctx.fillRect(hx, y0, hw, hh);
      celosia(ctx, hx + u, y0 + u, hw - 2 * u, alto1, lw, r, '#20324a');
      ctx.fillStyle = COL.maderaClara; ctx.fillRect(hx + u, y0 + alto1 + u * 2, hw - 2 * u, alto2);
      for (var p = 0; p < 4; p++) { ctx.beginPath(); ctx.arc(hx + hw * (0.2 + p * 0.2), y0 + alto1 + u * 2 + alto2 / 2, alto2 * 0.25, 0, Math.PI * 2); ctx.fillStyle = COL.oro; ctx.fill(); }
      var yT = y0 + alto1 + alto2 + u * 4, th = (hh - (yT - y0) - u * 2) / 2 - u;
      tablero(ctx, hx + u, yT, hw - 2 * u, th, u);
      tablero(ctx, hx + u, yT + th + u * 2, hw - 2 * u, th, u);
      /* clavos */
      for (var c = 0; c < 6; c++) for (var s = 0; s < 2; s++) { ctx.beginPath(); ctx.arc(hx + (s ? hw - u / 2 : u / 2), y0 + hh * (0.1 + c * 0.16), u * 0.3, 0, Math.PI * 2); ctx.fillStyle = COL.oro; ctx.fill(); }
    }
    /* jaladeras doradas al centro */
    if (hojas === 2) for (var lado = -1; lado <= 1; lado += 2) {
      ctx.beginPath(); ctx.arc(W / 2 + lado * marco * 0.9, y0 + hh * 0.52, marco * 0.45, 0, Math.PI * 2);
      ctx.strokeStyle = COL.oro; ctx.lineWidth = marco * 0.18; ctx.stroke();
      ctx.beginPath(); ctx.arc(W / 2 + lado * marco * 0.9, y0 + hh * 0.52 - marco * 0.45, marco * 0.16, 0, Math.PI * 2); ctx.fillStyle = COL.oro; ctx.fill();
    }
    marcoMadera(ctx, f, W, H, marco);
    ctx.restore();
  }

  function disenoRedonda(ctx, f, W, H, ppm, r) {
    var lw = Math.max(1.5, 0.016 * ppm), marco = Math.max(3, 0.07 * ppm), cx = W / 2, cy = H / 2, N = 12;
    ctx.save(); contorno(ctx, f, W, H, 0); ctx.clip();
    ctx.fillStyle = COL.madera; ctx.fillRect(0, 0, W, H);
    for (var anillo = 3; anillo >= 1; anillo--) {
      var e = anillo / 3;
      for (var i = 0; i < N; i++) {
        var a0 = i * Math.PI * 2 / N, a1 = a0 + Math.PI * 2 / N;
        ctx.beginPath(); ctx.moveTo(cx, cy);
        ctx.ellipse(cx, cy, (W / 2 - marco) * e, (H / 2 - marco) * e, 0, a0, a1); ctx.closePath();
        vidrioRuta(ctx, [COL.azul, COL.verde, COL.ocre][(i + anillo) % 3]); plomo(ctx, lw);
      }
    }
    ctx.beginPath(); ctx.ellipse(cx, cy, W * 0.08, H * 0.08, 0, 0, Math.PI * 2); llenar(ctx, COL.ocreClaro, lw);
    marcoMadera(ctx, f, W, H, marco);
    ctx.restore(); void r;
  }

  /* CÚPULA: vidrio claro casi transparente (se ve el cielo), con un esmerilado blanco muy leve
     en la orilla, una cruceta delgada y marco blanco. No usa la paleta del museo: así nunca
     sale rosa con las paredes lila. */
  function disenoCielo(ctx, f, W, H, ppm) {
    ctx.clearRect(0, 0, W, H);
    var m = Math.max(2, Math.round(0.07 * ppm)), l = Math.max(1, Math.round(0.025 * ppm));
    /* vidrio: casi transparente al centro, un poco más blanco (esmerilado) hacia la orilla */
    var g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.15, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(255,255,255,0.06)');
    g.addColorStop(1, 'rgba(250,251,255,0.22)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* un reflejo diagonal suave, para que se note que hay vidrio */
    var r = ctx.createLinearGradient(0, 0, W, H);
    r.addColorStop(0.30, 'rgba(255,255,255,0)'); r.addColorStop(0.42, 'rgba(255,255,255,0.12)'); r.addColorStop(0.50, 'rgba(255,255,255,0)');
    ctx.fillStyle = r; ctx.fillRect(0, 0, W, H);
    /* cruceta delgada y marco blancos (opacos) */
    ctx.globalAlpha = 1; ctx.fillStyle = '#f2efe8';
    ctx.fillRect(Math.round(W / 2 - l / 2), 0, l, H);
    if (H > W * 1.3) ctx.fillRect(0, Math.round(H / 2 - l / 2), W, l);
    ctx.fillRect(0, 0, W, m); ctx.fillRect(0, H - m, W, m); ctx.fillRect(0, 0, m, H); ctx.fillRect(W - m, 0, m, H);
  }

  var DISENOS = { recta: disenoRecta, arco: disenoArco, puerta: disenoPuerta, redonda: disenoRedonda, cielo: disenoCielo };

  /* pinta un diseño en un canvas del tamaño justo (máx. "lado" px en el lado largo) */
  function pintar(f, estilo, lado, alfa, paleta) {
    COL = paleta || COL_FIJA;
    ALFA_VIDRIO = alfa == null ? 1 : Math.max(0, Math.min(1, alfa));
    var ppm = lado / Math.max(f.ancho, f.alto);
    var W = Math.max(16, Math.round(f.ancho * ppm)), H = Math.max(16, Math.round(f.alto * ppm));
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var ctx = cv.getContext('2d'), sem = Math.round(f.ancho * 100) * 7919 + Math.round(f.alto * 100) * 104729;
    (DISENOS[estilo] || DISENOS.recta)(ctx, f, W, H, ppm, azar(sem));
    return cv;
  }

  /* ======================================================================
     3) ARMADO EN LA ESCENA
        Cada ventana es un rectángulo (2 triángulos) metido a media pared,
        con su diseño como textura y recorte por transparencia (alphaTest: no
        hace falta ordenar transparencias y cuesta casi nada).
        Las ventanas que comparten diseño y medida se juntan en UNA sola pieza
        (un solo dibujo por cuadro), igual que hace la sala con el edificio.
     ====================================================================== */
  function claveDe(h, estilo, lado, alfa, firma) {
    /* medidas redondeadas a 25 cm: ventanas casi iguales comparten diseño y pieza (la diferencia no se nota) */
    return [estilo, h.tipo, Math.round(h.ancho * 4), Math.round(h.alto * 4), Math.round((h.arranque || 1) * 10), lado, alfa, firma].join('|');
  }

  function construir(THREE, huecos, d, paleta) {
    var firma = paleta ? [paleta.azul, paleta.verde, paleta.ocre, paleta.madera].join('') : 'fija';
    var grupoVentanas = new THREE.Group(), grupoPuertas = new THREE.Group();
    grupoVentanas.name = 'nocol_ventanas'; grupoPuertas.name = 'puertas_decoradas';
    var lado = d.calidad === 'alta' ? 1024 : d.calidad === 'baja' ? 256 :
      ((navigator.deviceMemory && navigator.deviceMemory <= 4) || /Android|iPhone|iPad/i.test(navigator.userAgent) ? 512 : 1024);
    var lotes = {};
    huecos.forEach(function (h) {
      if (h.tipo === 'puerta' && !d.puertas) return;
      /* huecos que se dejan libres (p. ej. el arco central del pórtico, donde ya está la puerta tallada del modelo) */
      if ((d.libres || []).some(function (q) { var v = String(q).trim().split(/\s+/).map(Number); return Math.hypot(h.centro[0] - v[0], h.centro[2] - v[1]) < (v[2] || 2.5); })) return;
      var estilo = h.tipo === 'puerta' ? 'puerta' : h.cupula && d.cupulaClara !== false ? 'cielo' : d.estilo === 'vitral' ? 'recta' : d.estilo === 'celosia' ? 'arco' : h.tipo;
      var m = d.margen;
      var f = { tipo: h.tipo, ancho: h.ancho + 2 * m, alto: h.alto + 2 * m, arranque: h.arranque };
      if (h.tipo === 'arco' || h.tipo === 'puerta') f.arranque = Math.min(1, (h.arranque * h.alto + m) / f.alto);
      var k = claveDe(f, estilo, lado, d.opacidad, firma);
      var lote = lotes[k] || (lotes[k] = { f: f, estilo: estilo, puerta: h.tipo === 'puerta', cielo: estilo === 'cielo', pos: [], nor: [], uv: [], idx: [], hojas: [], luces: [] });
      var nx = h.normal[0], nz = h.normal[2];
      var rx = nz, rz = -nx;                                          /* "derecha" vista desde afuera */
      var prof = h.tipo === 'puerta' ? Math.min(h.grosor * 0.5, 0.25) : h.grosor * d.profundidad;
      var cx = h.centro[0] - nx * prof, cy = h.centro[1], cz = h.centro[2] - nz * prof;
      var a = f.ancho / 2, b = f.alto / 2, base = lote.pos.length / 3, UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
      /* PUERTAS: dos hojas que giran en sus bisagras (las abre escena/puerta-recompensa.js al completar la sala) */
      if (h.tipo === 'puerta' && !h.esquinas) { lote.hojas.push({ cx: cx, cy: cy, cz: cz, rx: rx, rz: rz, nx: nx, nz: nz, a: a, b: b, piso: h.centro[1] - h.alto / 2 }); return; }
      if (h.esquinas) {
        /* ventana de cúpula: 4 esquinas ya medidas (inclinada como la cúpula), un poco agrandada */
        var E = h.esquinas, mx = 0, my = 0, mz = 0;
        E.forEach(function (e) { mx += e[0] / 4; my += e[1] / 4; mz += e[2] / 4; });
        var e1 = [E[1][0] - E[0][0], E[1][1] - E[0][1], E[1][2] - E[0][2]], e2 = [E[3][0] - E[0][0], E[3][1] - E[0][1], E[3][2] - E[0][2]];
        var N = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], ln = Math.sqrt(N[0] * N[0] + N[1] * N[1] + N[2] * N[2]) || 1;
        E.forEach(function (e, q) {
          var dx = e[0] - mx, dy = e[1] - my, dz = e[2] - mz, l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1, k2 = 1 + m * 1.4 / l;
          lote.pos.push(mx + dx * k2, my + dy * k2, mz + dz * k2);
          lote.nor.push(N[0] / ln, N[1] / ln, N[2] / ln); lote.uv.push(UV[q][0], UV[q][1]);
        });
      } else {
        /* para la luz del sol que entra por esta ventana (escena/entorno-vivo.js proyecta el dibujo en el piso) */
        if (h.tipo !== 'puerta' && estilo !== 'cielo') lote.luces.push({ cx: cx, cy: cy, cz: cz, nx: nx, nz: nz, rx: rx, rz: rz, a: a, b: b, grosor: h.grosor || 0 });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q, j) {
          lote.pos.push(cx + rx * a * q[0], cy + b * q[1], cz + rz * a * q[0]);
          lote.nor.push(nx, 0, nz); lote.uv.push(UV[j][0], UV[j][1]);
        });
      }
      lote.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });

    var piezas = 0, luces = [];
    Object.keys(lotes).forEach(function (k) {
      var L = lotes[k];
      var tex = new THREE.CanvasTexture(pintar(L.f, L.estilo, lado, d.opacidad, paleta));
      if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace;
      else if (THREE.sRGBEncoding) tex.encoding = THREE.sRGBEncoding;
      tex.anisotropy = 4;
      L.luces.forEach(function (v) { v.tex = tex; luces.push(v); });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(L.pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(L.nor, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(L.uv, 2));
      geo.setIndex(L.idx);
      geo.computeBoundingSphere();
      var claro = !!L.cielo;                    /* vidrio claro de la cúpula: siempre translúcido */
      var mat = new THREE.MeshStandardMaterial({
        map: tex, side: THREE.DoubleSide,
        transparent: claro || d.opacidad < 1, alphaTest: claro || d.opacidad < 1 ? 0.01 : 0.5,
        depthWrite: !(claro || d.opacidad < 1),  /* vidrio translúcido: se ve el exterior a través */
        roughness: L.puerta ? 0.75 : 0.3, metalness: L.puerta ? 0.05 : 0.1,
        emissive: new THREE.Color(0xffffff), emissiveMap: tex,
        emissiveIntensity: L.puerta ? d.brilloPuertas : claro ? 0.25 : d.brillo   /* el vidrio "brilla" como si le diera el sol por detrás */
      });
      if (L.pos.length) {
        var malla = new THREE.Mesh(geo, mat);
        malla.name = (L.puerta ? 'puerta_' : 'nocol_ventana_') + L.estilo;
        malla.userData.ventana = true;
        (L.puerta ? grupoPuertas : grupoVentanas).add(malla);
        piezas++;
      }
      /* cada puerta: un grupo «puerta_decorada_…_sincol» con sus dos hojas «puerta_hoja_a / _b». Cada hoja
         tiene su bisagra en la orilla del vano y userData.abre = cuánto gira (hacia adentro del edificio).
         No colisionan: mientras está cerrada, puerta-recompensa.js pone su pared invisible. */
      (L.hojas || []).forEach(function (H, i) {
        var gp = new THREE.Group(); gp.name = 'puerta_decorada_' + i + '_sincol';
        gp.userData.afuera = [H.nx, 0, H.nz];
        [['a', 1], ['b', -1]].forEach(function (lh) {
          var s = lh[1], hx = H.cx - s * H.rx * H.a, hz = H.cz - s * H.rz * H.a;     /* la bisagra: orilla izquierda (a) o derecha (b) */
          var pos = [], uv = [];
          [[0, -1], [1, -1], [1, 1], [0, 1]].forEach(function (q) {
            pos.push(s * H.rx * H.a * q[0], H.b * q[1], s * H.rz * H.a * q[0]);
            uv.push(s > 0 ? q[0] * 0.5 : 1 - q[0] * 0.5, (q[1] + 1) / 2);
          });
          var gh = new THREE.BufferGeometry();
          gh.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
          gh.setAttribute('normal', new THREE.Float32BufferAttribute([H.nx, 0, H.nz, H.nx, 0, H.nz, H.nx, 0, H.nz, H.nx, 0, H.nz], 3));
          gh.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
          gh.setIndex(s > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
          gh.computeBoundingSphere();
          var hoja = new THREE.Mesh(gh, mat);
          hoja.name = 'puerta_hoja_' + lh[0];
          hoja.position.set(hx, H.cy, hz);
          /* hacia dónde gira: hacia adentro (contrario a la normal, que mira hacia afuera) */
          var vx = s * H.rx, vz = s * H.rz, signo = -(vz * H.nx - vx * H.nz) > 0 ? 1 : -1;
          hoja.userData.abre = signo * 1.6755;          /* 96°, como la puerta tallada de la sala 3 */
          hoja.userData.piso = H.piso;
          hoja.userData.ventana = true;
          gp.add(hoja);
        });
        grupoPuertas.add(gp);
        piezas++;
      });
    });
    grupoVentanas.userData.luces = luces;
    return { ventanas: grupoVentanas, puertas: grupoPuertas, piezas: piezas, luces: luces };
  }

  /* triángulos del edificio en coordenadas de mundo (las piezas originales, no las ya juntadas) */
  function fuentesDe(raiz, excluir) {
    raiz.updateMatrixWorld(true);
    var fuentes = [], uniones = [];
    raiz.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (o.userData && o.userData.ventana) return;
      for (var p = o; p && p !== raiz.parent; p = p.parent) {
        var nm = (p.name || '').toLowerCase();
        for (var e = 0; e < excluir.length; e++) if (excluir[e] && nm.indexOf(excluir[e]) >= 0) return;
      }
      (o.userData && o.userData.esUnion ? uniones : fuentes).push(o);
    });
    return fuentes.length ? fuentes : uniones;
  }

  function triangulosDe(raiz, excluir, THREE) {
    var fuentes = fuentesDe(raiz, excluir), total = 0;
    fuentes.forEach(function (o) { var g = o.geometry; total += Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3); });
    var T = new Float32Array(total * 9), V = new THREE.Vector3(), n = 0;
    fuentes.forEach(function (o) {
      var g = o.geometry, P = g.attributes.position, I = g.index, k = Math.floor((I ? I.count : P.count) / 3);
      for (var t = 0; t < k; t++) for (var v = 0; v < 3; v++) {
        V.fromBufferAttribute(P, I ? I.getX(t * 3 + v) : t * 3 + v).applyMatrix4(o.matrixWorld);
        T[n++] = V.x; T[n++] = V.y; T[n++] = V.z;
      }
    });
    return T;
  }

  /* Colores del museo: un promedio por material (su color × el promedio de su textura),
     pesado por cuánta superficie cubre. Así la paleta sale de lo que de verdad se ve. */
  function coloresDelMuseo(raiz, excluir, THREE) {
    var porMat = new Map(), cv = document.createElement('canvas'), ctx;
    cv.width = cv.height = 8;
    try { ctx = cv.getContext('2d', { willReadFrequently: true }); } catch (e) { ctx = null; }
    var A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    fuentesDe(raiz, excluir).forEach(function (o) {
      var g = o.geometry, P = g.attributes.position, I = g.index, n = Math.floor((I ? I.count : P.count) / 3);
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      var grupos = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: n * 3, materialIndex: 0 }];
      grupos.forEach(function (gr) {
        var m = mats[gr.materialIndex || 0]; if (!m) return;
        var area = 0, paso = Math.max(1, Math.floor(gr.count / 3 / 400));       /* con 400 triángulos basta */
        for (var t = gr.start / 3; t < (gr.start + gr.count) / 3 && t < n; t += paso) {
          A.fromBufferAttribute(P, I ? I.getX(t * 3) : t * 3).applyMatrix4(o.matrixWorld);
          B.fromBufferAttribute(P, I ? I.getX(t * 3 + 1) : t * 3 + 1).applyMatrix4(o.matrixWorld);
          C.fromBufferAttribute(P, I ? I.getX(t * 3 + 2) : t * 3 + 2).applyMatrix4(o.matrixWorld);
          area += B.sub(A).cross(C.sub(A)).length() / 2 * paso;
        }
        porMat.set(m, (porMat.get(m) || 0) + area);
      });
    });
    var muestras = [];
    porMat.forEach(function (area, m) {
      if (area < 0.5 || !m.color) return;
      var hex = m.color.getHexString(), r = parseInt(hex.substr(0, 2), 16) / 255, gg = parseInt(hex.substr(2, 2), 16) / 255, b = parseInt(hex.substr(4, 2), 16) / 255;
      var img = m.map && m.map.image;
      if (ctx && img && (img.width || img.videoWidth)) {
        try {
          ctx.clearRect(0, 0, 8, 8); ctx.drawImage(img, 0, 0, 8, 8);
          var dt = ctx.getImageData(0, 0, 8, 8).data, sr = 0, sg = 0, sb = 0;
          for (var k = 0; k < dt.length; k += 4) { sr += dt[k]; sg += dt[k + 1]; sb += dt[k + 2]; }
          r *= sr / 64 / 255; gg *= sg / 64 / 255; b *= sb / 64 / 255;
        } catch (e) { /* textura que no se puede leer: queda solo el color del material */ }
      }
      muestras.push({ r: r, g: gg, b: b, peso: area });
    });
    return muestras;
  }

  /* huella del modelo para guardar lo detectado y no recalcular en cada visita */
  function huella(T) {
    var s = 0, paso = Math.max(1, Math.floor(T.length / 4000));
    for (var i = 0; i < T.length; i += paso) s = (s * 31 + Math.round(T[i] * 100)) | 0;
    return T.length + ':' + s;
  }

  /* la detección corre en un "trabajador" aparte para no congelar la sala; si no se puede, en ratos libres */
  function detectarAparte(T, op, listo) {
    try {
      var codigo = '(' + fabricaDetector.toString() + ')(self);' +
        'self.onmessage=function(e){self.postMessage(self.VentanasDetector.detectar(e.data.T,e.data.op));};';
      var url = URL.createObjectURL(new Blob([codigo], { type: 'application/javascript' }));
      var w = new Worker(url), hecho = false;
      var plan = function () {
        if (hecho) return; hecho = true; try { w.terminate(); } catch (e) {}
        URL.revokeObjectURL(url);
        enRatoLibre(function () { listo(GLOBAL.VentanasDetector.detectar(T, op)); });
      };
      w.onmessage = function (e) { if (hecho) return; hecho = true; w.terminate(); URL.revokeObjectURL(url); listo(e.data); };
      w.onerror = plan;
      w.postMessage({ T: T, op: op });
    } catch (e) {
      enRatoLibre(function () { listo(GLOBAL.VentanasDetector.detectar(T, op)); });
    }
  }
  function enRatoLibre(fn) { if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 2000 }); else setTimeout(fn, 200); }

  var VERSION_DETECTOR = 'v1';

  AFRAME.registerComponent('ventanas-decoradas', {
    schema: {
      activo:         { default: true },
      estilo:         { default: 'auto', oneOf: ['auto', 'vitral', 'celosia'] },  /* auto: recta → vitral floral, arco → abanico + celosía */
      puertas:        { default: true },     /* también vestir los huecos que llegan al piso */
      cupula:         { default: true },     /* también las ventanas de la cúpula */
      cupulaClara:    { default: true },     /* cúpula con vidrio claro y marco blanco (se ve el cielo); false = vitral de colores */
      puertasSolidas: { default: true },     /* que las puertas no se puedan atravesar */
      profundidad:    { default: 0.5 },      /* 0 = al ras de afuera, 0.5 = a media pared, 1 = al ras de adentro */
      margen:         { default: 0.03 },     /* m que la ventana se mete en la pared para no dejar rendijas */
      paleta:         { default: 'armonia', oneOf: ['armonia', 'contraste', 'fija'] },  /* colores según el museo */
      opacidad:       { default: 0.3 },      /* vidrio: 0 = no se ve, 0.3 = translúcido (se ve afuera), 1 = opaco */
      brillo:         { default: 0.35 },     /* qué tanto se ilumina el vitral */
      brilloPuertas:  { default: 0.06 },
      calidad:        { default: 'auto', oneOf: ['auto', 'alta', 'baja'] },
      libres:         { type: 'array', default: ['-10.32 14.96 2.5'] },   /* "x z radio": huecos sin vitral. Por defecto, el arco central del pórtico (puerta tallada) */
      excluir:        { type: 'array', default: ['sinventana', 'vitrina', 'nocol', 'sincol', 'cuadro', 'adorno', 'mueble', 'pasto', 'luz_', 'lampara'] },
      guardar:        { default: true },     /* recordar los huecos en el navegador */
      depurar:        { default: false }     /* lista en consola + cajas de colores sobre cada hueco */
    },

    init: function () {
      var self = this;
      this.alCargar = function (e) { if (e.target === self.el) self.programar(); };
      this.el.addEventListener('model-loaded', this.alCargar);
      if (this.el.getObject3D('mesh')) this.programar();
    },

    update: function (antes) {
      if (antes && Object.keys(antes).length && this.el.getObject3D('mesh')) this.programar();
    },

    remove: function () {
      this.el.removeEventListener('model-loaded', this.alCargar);
      this.quitar();
    },

    programar: function () {
      var self = this;
      clearTimeout(this.timer);
      /* se espera un poco: primero que la sala termine de abrir y de juntar sus piezas */
      this.timer = setTimeout(function () { enRatoLibre(function () { self.armar(); }); }, 1200);
    },

    armar: function () {
      var self = this, d = this.data, THREE = AFRAME.THREE || window.THREE;
      var malla = this.el.getObject3D('mesh');
      this.quitar(); this.terminado = false;
      if (!d.activo) { this.terminado = true; return; }
      if (!malla) return;
      var T = triangulosDe(malla, d.excluir, THREE);
      if (!T.length) { this.terminado = true; return; }
      var muestras = [];
      if (d.paleta !== 'fija') { try { muestras = coloresDelMuseo(malla, d.excluir, THREE); } catch (e) { muestras = []; } }
      this.paleta = armarPaleta(muestras, d.paleta);
      if (d.depurar) console.log('[ventanas] paleta ' + d.paleta + ':', this.paleta);
      var clave = 'focine-ventanas:' + VERSION_DETECTOR + ':' + (window.FOCINE_MODELO || '') + ':' + (d.cupula ? 'c' : '') + ':' + huella(T);
      var guardado = null;
      if (d.guardar) { try { guardado = JSON.parse(localStorage.getItem(clave) || 'null'); } catch (e) {} }
      var t0 = performance.now();
      var poner = function (huecos) {
        if (!self.el.parentNode) return;
        if (d.guardar && !guardado) { try { localStorage.setItem(clave, JSON.stringify(huecos)); } catch (e) {} }
        self.huecos = huecos;
        self.ponerEnEscena(huecos, THREE);
        if (d.depurar) {
          console.log('[ventanas] ' + huecos.length + ' huecos en paredes exteriores (' + Math.round(performance.now() - t0) + ' ms' + (guardado ? ', guardados' : '') + ')');
          console.table(huecos.map(function (h) { return { tipo: h.tipo, ancho: h.ancho, alto: h.alto, grosor: h.grosor, x: +h.centro[0].toFixed(2), y: +h.centro[1].toFixed(2), z: +h.centro[2].toFixed(2) }; }));
        }
        self.el.emit('ventanas-listas', { huecos: huecos });
      };
      if (guardado) poner(guardado);
      else detectarAparte(T, { cupula: d.cupula }, poner);
    },

    ponerEnEscena: function (huecos, THREE) {
      var d = this.data, escena = this.el.sceneEl, r = construir(THREE, huecos, d, this.paleta);
      var ev = document.createElement('a-entity');
      ev.setAttribute('id', 'ventanas-museo');
      ev.setAttribute('sin-colision', '');
      escena.appendChild(ev);
      var poner = function (ent, grupo) {
        if (ent.hasLoaded) ent.setObject3D('mesh', grupo);
        else ent.addEventListener('loaded', function () { ent.setObject3D('mesh', grupo); }, { once: true });
      };
      poner(ev, r.ventanas);
      this.entidades = [ev]; this.luces = r.luces; this.terminado = true;
      try { window.dispatchEvent(new CustomEvent('ventanas-listas')); } catch (e) {}
      if (r.puertas.children.length) {
        var ep = document.createElement('a-entity');
        ep.setAttribute('id', 'puertas-museo');
        if (d.puertasSolidas && AFRAME.components.colisionable) ep.setAttribute('colisionable', 'alturaMax: 4');
        else ep.setAttribute('sin-colision', '');
        escena.appendChild(ep);
        poner(ep, r.puertas);
        this.entidades.push(ep);
      }
      if (d.depurar) {
        var cajas = new THREE.Group();
        huecos.forEach(function (h) {
          var g = new THREE.BoxGeometry(h.ancho, h.alto, 0.05), c = { recta: 0x3399ff, arco: 0xff3333, puerta: 0x33cc33, redonda: 0xcc33cc }[h.tipo];
          var m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: c, wireframe: true }));
          m.position.set(h.centro[0], h.centro[1], h.centro[2]);
          m.rotation.y = Math.atan2(h.normal[0], h.normal[2]);
          cajas.add(m);
        });
        r.ventanas.add(cajas);
      }
    },

    quitar: function () {
      (this.entidades || []).forEach(function (e) {
        var g = e.getObject3D('mesh');
        if (g) g.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
        });
        if (e.parentNode) e.parentNode.removeChild(e);
      });
      this.entidades = []; this.luces = [];
      try { window.dispatchEvent(new CustomEvent('ventanas-listas')); } catch (e) {}
    }
  });

  /* Se pone solo en el edificio: basta con cargar este archivo en sala-3d.html */
  function enganchar() {
    var m = document.getElementById('museo-modelo');
    if (m && !m.hasAttribute('ventanas-decoradas')) m.setAttribute('ventanas-decoradas', '');
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enganchar);
  else enganchar();

  /* Para probar desde la consola: VentanasMuseo.huecos(), VentanasMuseo.rehacer('estilo: celosia') */
  window.VentanasMuseo = {
    huecos: function () { var m = document.getElementById('museo-modelo'); var c = m && m.components['ventanas-decoradas']; return c ? c.huecos : null; },
    rehacer: function (cambios) {
      var m = document.getElementById('museo-modelo'); if (!m) return;
      if (cambios) m.setAttribute('ventanas-decoradas', cambios); else m.components['ventanas-decoradas'].armar();
    },
    /* ventanas por donde entra la luz (centro, normal hacia afuera, derecha, medio ancho y medio alto, y su dibujo) */
    /* ¿ya se pusieron las ventanas (o se sabe que esta sala no lleva)? — la luz del sol las espera mientras carga */
    listas: function () { var m = document.getElementById('museo-modelo'); var c = m && m.components['ventanas-decoradas']; return !m || !c || !!c.terminado; },
    luces: function () { var m = document.getElementById('museo-modelo'); var c = m && m.components['ventanas-decoradas']; return (c && c.luces) || []; },
    paleta: function () { var m = document.getElementById('museo-modelo'); var c = m && m.components['ventanas-decoradas']; return c ? c.paleta : null; },
    _interno: { construir: construir, pintar: pintar, armarPaleta: armarPaleta },
    olvidar: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('focine-ventanas:') === 0) localStorage.removeItem(k); }); }
  };
})();