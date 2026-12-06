/* escena/edificio-y-rayos.js
   EDIFICIO EN POCAS PIEZAS
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 8372–8584).
   Comparte con otros archivos: rayoNuevo, programarUnion, RayoRapido.
   Usa de otros archivos: actividad, CONFIG, DEPURAR.
*/
SalaPartes.parte('escena/edificio-y-rayos', function* (S3D) {
  'use strict';
  S3D.rayoNuevo = rayoNuevo; S3D.programarUnion = programarUnion;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR;

  /* ======================================================================
     EDIFICIO EN POCAS PIEZAS
     El modelo de Blender llega en ~175 piezas (cada vitrina es una) y cada pieza
     es un "dibujo" aparte por cuadro de pantalla. Aquí se juntan las piezas que
     comparten material en una sola (≈12 en total): la tarjeta de video trabaja
     mucho menos. Las piezas originales se quedan, invisibles para la cámara
     (capa 7), solo para los rayos que buscan piso y paredes y para los choques,
     así que todo lo demás funciona igual.
     ====================================================================== */
  var CAPA_RAYOS = 7;
  function rayoNuevo() { var r = new THREE.Raycaster(); r.layers.enable(CAPA_RAYOS); return r; }

  /* ======================================================================
     RAYOS RÁPIDOS contra el edificio
     Un rayo normal de three.js prueba TODOS los triángulos de cada pieza que toca (en la sala 1,
     decenas de miles por rayo): unos cuantos cientos de rayos congelaban la sala mientras cargaba.
     Aquí los triángulos del edificio se guardan una sola vez en un plano de casillas de 2 m (en los
     ratos libres, poco a poco) y cada rayo solo prueba los de las casillas por donde pasa.
     Mismo resultado (distancia, punto, pieza y material), cientos de veces más rápido.
     ====================================================================== */
  var RayoRapido = (function () {
    var listo = false, armando = false, T = null, piezaDe = null, matDe = null, piezas = [], celdas = null, inicio = null, grid = null, sello = null, vuelta = 1;
    function modelo() { var m = document.getElementById('museo-modelo'); return m && m.getObject3D('mesh'); }
    /* con la pantalla de carga puesta (#carga) se arma de corrido: lo de la sala sale junto con el edificio */
    function enCarga() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
    var PLAZO_CARGA = { didTimeout: false, timeRemaining: function () { return 40; } };
    function luego(fn) { if (enCarga()) { setTimeout(function () { fn(PLAZO_CARGA); }, 0); return; } if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: 250 }); else setTimeout(function () { fn(null); }, 16); }
    function preparar() {
      if (listo || armando) return;
      var o3 = modelo(); if (!o3) return;
      armando = true;
      o3.updateMatrixWorld(true);
      var fuentes = [], uniones = [];
      o3.traverse(function (o) {
        if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
        (o.userData.esUnion ? uniones : fuentes).push(o);
      });
      if (!fuentes.length) fuentes = uniones;
      var total = 0;
      fuentes.forEach(function (o) { var g = o.geometry; total += Math.floor((g.index ? g.index.count : g.attributes.position.count) / 3); });
      if (!total) { armando = false; return; }
      T = new Float32Array(total * 9); piezaDe = new Uint16Array(total); matDe = new Uint8Array(total); piezas = fuentes;
      var caja = new THREE.Box3().setFromObject(o3), C = 2;
      grid = { x0: caja.min.x - 1, z0: caja.min.z - 1, c: C, W: Math.ceil((caja.max.x - caja.min.x + 2) / C), H: Math.ceil((caja.max.z - caja.min.z + 2) / C) };
      var qi = 0, ti = 0, n = 0, V = new THREE.Vector3();
      (function trabajar(plazo) {
        var fin = performance.now() + (plazo && plazo.timeRemaining ? Math.min(8, Math.max(3, plazo.timeRemaining() - 1)) : 5);
        while (qi < fuentes.length) {
          var o = fuentes[qi], g = o.geometry, P = g.attributes.position, I = g.index, k = Math.floor((I ? I.count : P.count) / 3), grupos = g.groups || [];
          while (ti < k) {
            for (var v = 0; v < 3; v++) {
              V.fromBufferAttribute(P, I ? I.getX(ti * 3 + v) : ti * 3 + v).applyMatrix4(o.matrixWorld);
              T[n * 9 + v * 3] = V.x; T[n * 9 + v * 3 + 1] = V.y; T[n * 9 + v * 3 + 2] = V.z;
            }
            piezaDe[n] = qi;
            if (grupos.length > 1) { for (var gi = 0; gi < grupos.length; gi++) if (ti * 3 >= grupos[gi].start && ti * 3 < grupos[gi].start + grupos[gi].count) { matDe[n] = grupos[gi].materialIndex || 0; break; } }
            n++; ti++;
            if ((ti & 1023) === 0 && performance.now() > fin) { luego(trabajar); return; }
          }
          qi++; ti = 0;
        }
        indexar(n);
      })(null);
    }
    /* cada triángulo en las casillas que cubre (dos pasadas: contar y llenar) */
    function indexar(n) {
      var W = grid.W, H = grid.H, cnt = new Int32Array(W * H + 1), i;
      var rango = function (i, f) {
        var o = i * 9, x0 = Math.min(T[o], T[o + 3], T[o + 6]), x1 = Math.max(T[o], T[o + 3], T[o + 6]), z0 = Math.min(T[o + 2], T[o + 5], T[o + 8]), z1 = Math.max(T[o + 2], T[o + 5], T[o + 8]);
        var a = Math.max(0, Math.floor((x0 - grid.x0) / grid.c)), b = Math.min(W - 1, Math.floor((x1 - grid.x0) / grid.c));
        var c = Math.max(0, Math.floor((z0 - grid.z0) / grid.c)), d = Math.min(H - 1, Math.floor((z1 - grid.z0) / grid.c));
        for (var z = c; z <= d; z++) for (var x = a; x <= b; x++) f(z * W + x);
      };
      for (i = 0; i < n; i++) rango(i, function (k) { cnt[k + 1]++; });
      for (i = 0; i < W * H; i++) cnt[i + 1] += cnt[i];
      inicio = cnt; celdas = new Int32Array(cnt[W * H]);
      var pos = new Int32Array(W * H); for (i = 0; i < W * H; i++) pos[i] = cnt[i];
      for (i = 0; i < n; i++) rango(i, function (k) { celdas[pos[k]++] = i; });
      sello = new Uint32Array(n);
      listo = true; armando = false;
      if (DEPURAR) console.info('[Sala 3D] Rayos rápidos listos: ' + n + ' triángulos en ' + W + '×' + H + ' casillas.');
    }
    var res = { distance: 0, point: null, object: null, face: { materialIndex: 0 }, materialIndex: 0 };
    /* rayo desde (ox,oy,oz) en dirección (dx,dy,dz) (no hace falta normalizar), hasta "lejos".
       "saltar(pieza, material)" opcional: true = ignorar ese triángulo. Devuelve el golpe más cercano o null. */
    function lanzar(ox, oy, oz, dx, dy, dz, lejos, saltar) {
      if (!listo) return undefined;
      var l = Math.sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-9) return null;
      dx /= l; dy /= l; dz /= l;
      var ex = ox + dx * lejos, ez = oz + dz * lejos, W = grid.W, H = grid.H, c = grid.c;
      var a = Math.max(0, Math.floor((Math.min(ox, ex) - grid.x0) / c)), b = Math.min(W - 1, Math.floor((Math.max(ox, ex) - grid.x0) / c));
      var z0 = Math.max(0, Math.floor((Math.min(oz, ez) - grid.z0) / c)), z1 = Math.min(H - 1, Math.floor((Math.max(oz, ez) - grid.z0) / c));
      if (a > b || z0 > z1) return null;
      vuelta++; if (vuelta > 4e9) { vuelta = 1; sello.fill(0); }
      var mejor = lejos, mi = -1;
      for (var z = z0; z <= z1; z++) for (var x = a; x <= b; x++) {
        var k = z * W + x;
        /* celdas lejos de la línea del rayo (rayos diagonales largos): se saltan */
        if ((b > a || z1 > z0) && (b - a) * (z1 - z0) > 1) {
          var cx = grid.x0 + (x + 0.5) * c - ox, cz = grid.z0 + (z + 0.5) * c - oz, cr = Math.abs(cx * dz - cz * dx);
          if (Math.abs(dx) + Math.abs(dz) > 1e-6 && cr / Math.sqrt(dx * dx + dz * dz) > c * 0.75) continue;
        }
        for (var q = inicio[k], fin = inicio[k + 1]; q < fin; q++) {
          var i = celdas[q]; if (sello[i] === vuelta) continue; sello[i] = vuelta;
          var o = i * 9;
          var e1x = T[o + 3] - T[o], e1y = T[o + 4] - T[o + 1], e1z = T[o + 5] - T[o + 2], e2x = T[o + 6] - T[o], e2y = T[o + 7] - T[o + 1], e2z = T[o + 8] - T[o + 2];
          var px = dy * e2z - dz * e2y, py = dz * e2x - dx * e2z, pz = dx * e2y - dy * e2x, det = e1x * px + e1y * py + e1z * pz;
          if (det > -1e-9 && det < 1e-9) continue;
          var inv = 1 / det, tx = ox - T[o], ty = oy - T[o + 1], tz = oz - T[o + 2], u = (tx * px + ty * py + tz * pz) * inv;
          if (u < 0 || u > 1) continue;
          var qx = ty * e1z - tz * e1y, qy = tz * e1x - tx * e1z, qz = tx * e1y - ty * e1x, v = (dx * qx + dy * qy + dz * qz) * inv;
          if (v < 0 || u + v > 1) continue;
          var t = (e2x * qx + e2y * qy + e2z * qz) * inv;
          if (t < 0 || t >= mejor) continue;
          var pieza = piezas[piezaDe[i]], mat = Array.isArray(pieza.material) ? pieza.material[matDe[i]] || pieza.material[0] : pieza.material;
          if (mat && mat.visible === false) continue;
          if (saltar && saltar(pieza, mat)) continue;
          mejor = t; mi = i;
        }
      }
      if (mi < 0) return null;
      res = { distance: mejor, point: { x: ox + dx * mejor, y: oy + dy * mejor, z: oz + dz * mejor }, object: piezas[piezaDe[mi]], face: { materialIndex: matDe[mi] }, materialIndex: matDe[mi] };
      return res;
    }
    return { preparar: preparar, listo: function () { return listo; }, lanzar: lanzar };
  })(); S3D.RayoRapido = RayoRapido;

  /* ¿todavía se ve la pantalla de carga (#carga)? Entonces nada espera: se arma de corrido */
  function enCargaEdificio() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
  function programarUnion(escena) {
    if (CONFIG.unirEdificio === false || !escena) return;
    var col = escena.systems && escena.systems.colisiones;
    var hacer = function () { setTimeout(function () { try { unirEdificio(); } catch (e) { console.warn('[Sala 3D] No se pudo juntar el edificio:', e); } }, enCargaEdificio() ? 0 : 1200); };
    if (col && col.listo) hacer(); else escena.addEventListener('colisiones-listas', hacer, { once: true });
  }
  function unirEdificio() {
    var ent = document.getElementById('museo-modelo'), o3 = ent && ent.getObject3D('mesh');
    if (!o3 || o3.__unido) return;
    o3.__unido = true;
    o3.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(o3.matrixWorld).invert();
    var grupos = new Map();
    o3.traverse(function (o) {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.userData.esUnion || Array.isArray(o.material) || !o.material) return;
      var g = o.geometry;
      if (!g || !g.attributes || !g.attributes.position || (g.morphAttributes && Object.keys(g.morphAttributes).length)) return;
      if (g.drawRange && (g.drawRange.start !== 0 || g.drawRange.count !== Infinity)) return;
      for (var n = o; n; n = n.parent) {
        if (!n.visible) return;                                       /* piezas ocultas a propósito: se dejan */
        if (n !== o3 && n.el && n.el !== ent) return;                 /* pertenece a otra entidad */
        if (n === o3) break;
      }
      var attrs = Object.keys(g.attributes).sort();
      var clave = o.material.uuid + '|' + attrs.join(',') + '|' + (o.renderOrder || 0) + '|' + (o.frustumCulled ? 1 : 0);
      if (!grupos.has(clave)) grupos.set(clave, []);
      grupos.get(clave).push(o);
      /* dic. 2026: al juntar se pierden los nombres; se guardan en el material (las telas que se mecen los usan) */
      var ud = o.material.userData, nom = ((o.name || '') + ' ' + ((o.parent && o.parent.name) || '')).trim();
      (ud.mmMallas || (ud.mmMallas = [])).push(nom);
      if (/cortina|manta|picado|pend[oó]n|list[oó]n|bandera|lona|toldo|_ropa|ropa_/i.test(nom)) {
        var bx = new THREE.Box3().setFromObject(o);
        if (!bx.isEmpty()) { ud.mmY0 = Math.min(ud.mmY0 == null ? Infinity : ud.mmY0, bx.min.y); ud.mmY1 = Math.max(ud.mmY1 == null ? -Infinity : ud.mmY1, bx.max.y); }
      }
    });
    var unidas = 0, antes = 0, zonasHechas = 0, m4 = new THREE.Matrix4(), m3 = new THREE.Matrix3(), v = new THREE.Vector3();
    /* dic. 2026: POR ZONAS. Cada unión abarcaba el edificio entero, así que la tarjeta de video dibujaba también lo
       que queda a tus espaldas. Ahora las uniones grandes se parten en una cuadrícula de 3×3 zonas (por dónde cae
       cada triángulo) y la cámara descarta sola las zonas que no ve. Una pieza suelta muy grande (como la
       "arquitectura" de Museo3.glb) también se parte, aunque no tenga con quién unirse. */
    var cajaEdif = new THREE.Box3(), cajaTmp = new THREE.Box3();
    grupos.forEach(function (lista) {
      lista.forEach(function (o) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        cajaTmp.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld)); cajaEdif.union(cajaTmp);
      });
    });
    var ZN = CONFIG.edificioZonas == null ? 1 : Math.max(1, Math.min(5, +CONFIG.edificioZonas || 1));
    var anchoEdif = Math.max(cajaEdif.max.x - cajaEdif.min.x, cajaEdif.max.z - cajaEdif.min.z) || 1;
    function triangulos(o) { var g = o.geometry; return (g.index ? g.index.count : g.attributes.position.count) / 3; }
    function grandeSola(o) {
      if (ZN < 2 || triangulos(o) < 3000) return false;
      cajaTmp.copy(o.geometry.boundingBox).applyMatrix4(m4.multiplyMatrices(inv, o.matrixWorld));
      return Math.max(cajaTmp.max.x - cajaTmp.min.x, cajaTmp.max.z - cajaTmp.min.z) > anchoEdif * 0.4;
    }
    /* reparte los triángulos de una unión en zonas; devuelve una lista de { datos, indices } o null si no conviene */
    function partirEnZonas(datos, nombres, indices, totalV) {
      if (ZN < 2 || indices.length / 3 < 3000) return null;
      var P = datos.position.arr, nT = indices.length / 3, zona = new Uint8Array(nT), cuenta = {}, celda = anchoEdif / ZN;
      var x0 = cajaEdif.min.x, z0 = cajaEdif.min.z, minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
      for (var t = 0; t < nT; t++) {
        var a = indices[t * 3] * 3, b = indices[t * 3 + 1] * 3, c = indices[t * 3 + 2] * 3;
        var cx = (P[a] + P[b] + P[c]) / 3, cz = (P[a + 2] + P[b + 2] + P[c + 2]) / 3;
        if (cx < minX) minX = cx; if (cx > maxX) maxX = cx; if (cz < minZ) minZ = cz; if (cz > maxZ) maxZ = cz;
        var zi = Math.max(0, Math.min(ZN - 1, Math.floor((cx - x0) / celda))), zj = Math.max(0, Math.min(ZN - 1, Math.floor((cz - z0) / celda)));
        var k = zi * ZN + zj; zona[t] = k; cuenta[k] = (cuenta[k] || 0) + 1;
      }
      if (Math.max(maxX - minX, maxZ - minZ) < anchoEdif * 0.4) return null;   /* todo cae en un rincón: no vale partir */
      var claves = Object.keys(cuenta);
      if (claves.length < 2) return null;
      var mapa = new Int32Array(totalV);
      return claves.map(function (kk) {
        var k = +kk, n = cuenta[k] * 3, usados = [], idx = new Uint32Array(n), w = 0;
        mapa.fill(-1);
        for (var t = 0; t < nT; t++) {
          if (zona[t] !== k) continue;
          for (var q = 0; q < 3; q++) {
            var vi = indices[t * 3 + q];
            if (mapa[vi] < 0) { mapa[vi] = usados.length; usados.push(vi); }
            idx[w++] = mapa[vi];
          }
        }
        var d2 = {};
        nombres.forEach(function (nm) {
          var tam = datos[nm].tam, src = datos[nm].arr, arr = new Float32Array(usados.length * tam);
          for (var u = 0; u < usados.length; u++) for (var c2 = 0; c2 < tam; c2++) arr[u * tam + c2] = src[usados[u] * tam + c2];
          d2[nm] = { tam: tam, arr: arr };
        });
        return { datos: d2, indices: usados.length > 65535 ? idx : new Uint16Array(idx) };
      });
    }
    grupos.forEach(function (lista) {
      antes += lista.length;
      if (lista.length < 2 && !grandeSola(lista[0])) return;
      var mat = lista[0].material, nombres = Object.keys(lista[0].geometry.attributes);
      var totalV = 0, totalI = 0;
      lista.forEach(function (o) { var g = o.geometry; totalV += g.attributes.position.count; totalI += g.index ? g.index.count : g.attributes.position.count; });
      var datos = {};
      nombres.forEach(function (nm) { var a = lista[0].geometry.attributes[nm]; datos[nm] = { tam: a.itemSize, arr: new Float32Array(totalV * a.itemSize) }; });
      var indices = totalV > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI);
      var baseV = 0, baseI = 0;
      lista.forEach(function (o) {
        var g = o.geometry, cnt = g.attributes.position.count;
        m4.multiplyMatrices(inv, o.matrixWorld);
        m3.getNormalMatrix(m4);
        var espejo = m4.determinant() < 0;
        nombres.forEach(function (nm) {
          var a = g.attributes[nm], d = datos[nm], t = d.tam, arr = d.arr, k, o2;
          for (k = 0; k < cnt; k++) {
            o2 = (baseV + k) * t;
            if (nm === 'position') { v.set(a.getX(k), a.getY(k), a.getZ(k)).applyMatrix4(m4); arr[o2] = v.x; arr[o2 + 1] = v.y; arr[o2 + 2] = v.z; }
            else if (nm === 'normal' || (nm === 'tangent' && t >= 3)) {
              v.set(a.getX(k), a.getY(k), a.getZ(k)).applyMatrix3(m3).normalize(); arr[o2] = v.x; arr[o2 + 1] = v.y; arr[o2 + 2] = v.z;
              if (t === 4) arr[o2 + 3] = a.getW(k) * (espejo ? -1 : 1);
            } else {
              arr[o2] = a.getX(k); if (t > 1) arr[o2 + 1] = a.getY(k); if (t > 2) arr[o2 + 2] = a.getZ(k); if (t > 3) arr[o2 + 3] = a.getW(k);
            }
          }
        });
        var idx = g.index, ni = idx ? idx.count : cnt;
        for (var j = 0; j < ni; j += 3) {
          var a0 = idx ? idx.getX(j) : j, a1 = idx ? idx.getX(j + 1) : j + 1, a2 = idx ? idx.getX(j + 2) : j + 2;
          indices[baseI + j] = baseV + a0;
          indices[baseI + j + 1] = baseV + (espejo ? a2 : a1);          /* pieza reflejada: se voltean los triángulos */
          indices[baseI + j + 2] = baseV + (espejo ? a1 : a2);
        }
        baseV += cnt; baseI += ni;
      });
      var trozos = partirEnZonas(datos, nombres, indices, totalV) || [{ datos: datos, indices: indices }];
      trozos.forEach(function (tr) {
        var geo = new THREE.BufferGeometry();
        nombres.forEach(function (nm) { geo.setAttribute(nm, new THREE.BufferAttribute(tr.datos[nm].arr, tr.datos[nm].tam, false)); });
        geo.setIndex(new THREE.BufferAttribute(tr.indices, 1));
        geo.computeBoundingBox(); geo.computeBoundingSphere();
        var una = new THREE.Mesh(geo, mat);
        una.name = 'museo-unido'; una.userData.esUnion = true;
        una.renderOrder = lista[0].renderOrder || 0;
        una.frustumCulled = lista[0].frustumCulled;
        una.raycast = function () {};                                  /* los rayos usan las piezas originales */
        una.matrixAutoUpdate = false; una.updateMatrix();
        o3.add(una);
      });
      if (trozos.length > 1) zonasHechas += trozos.length;
      lista.forEach(function (o) {
        o.layers.set(CAPA_RAYOS);                                      /* la cámara ya no la dibuja; los rayos sí la ven */
        if (o.geometry && o.geometry.dispose) o.geometry.dispose();   /* libera la copia en la tarjeta de video */
      });
      unidas++;
    });
    o3.updateMatrixWorld(true);
    actividad(600);
    setTimeout(function () { RayoRapido.preparar(); }, enCargaEdificio() ? 0 : 1200);   /* los rayos rápidos se arman solos, en ratos libres */
    if (zonasHechas) console.info('[Sala 3D] Edificio por zonas: ' + zonasHechas + ' trozos (' + ZN + '×' + ZN + '), la cámara descarta los que no ve.');
    console.info('[Sala 3D] Edificio: ' + antes + ' piezas → ' + (antes - [].concat.apply([], Array.from(grupos.values()).filter(function (l) { return l.length >= 2; })).length + unidas) + ' para dibujar.');
  }
});