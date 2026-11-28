/* obras/recursos-3d-y-placas.js
   RECURSOS 3D COMPARTIDOS (se crean una sola vez)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 2573–2827).
   Comparte con otros archivos: texturaCanvas, crearRecursos, unirCajas, sinRaycast, conViento, crearTexturaPlaca, pintarPlaca, crearTexturaNota, pintarNota, VIENTO, NOTA.
   Usa de otros archivos: limpiarTexto, esVideo, rectRedondo, envolverTexto, CONFIG, FUENTES, ESTA_TACTIL.
   Se leen siempre al día desde S3D: PALETA, RECURSOS.
*/
SalaPartes.parte('obras/recursos-3d-y-placas', function* (S3D) {
  'use strict';
  S3D.texturaCanvas = texturaCanvas; S3D.crearRecursos = crearRecursos; S3D.unirCajas = unirCajas,
      S3D.sinRaycast = sinRaycast; S3D.conViento = conViento; S3D.crearTexturaPlaca = crearTexturaPlaca,
      S3D.pintarPlaca = pintarPlaca; S3D.crearTexturaNota = crearTexturaNota; S3D.pintarNota = pintarNota; S3D.nitidezTexto = nitidezTexto;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var limpiarTexto = S3D.limpiarTexto, esVideo = S3D.esVideo, rectRedondo = S3D.rectRedondo,
      envolverTexto = S3D.envolverTexto;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL;

  /* ======================================================================
     RECURSOS 3D COMPARTIDOS (se crean una sola vez)
     ====================================================================== */
  S3D.RECURSOS = null;

  function texturaCanvas(canvas) {
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function crearRecursos() {
    if (S3D.RECURSOS) return S3D.RECURSOS;

    // Veta de madera procedural
    var cm = document.createElement('canvas');
    cm.width = 256; cm.height = 256;
    var c = cm.getContext('2d');
    var grad = c.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#3b2215'); grad.addColorStop(0.5, '#4a2c1b'); grad.addColorStop(1, '#321c11');
    c.fillStyle = grad; c.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 70; i++) {
      c.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '20,10,5' : '110,70,40') + ',' + (0.08 + Math.random() * 0.18) + ')';
      c.lineWidth = 0.5 + Math.random() * 2;
      c.beginPath();
      var y = Math.random() * 256;
      c.moveTo(0, y);
      for (var x = 0; x <= 256; x += 32) c.lineTo(x, y + Math.sin(x * 0.03 + i) * 3 + (Math.random() - 0.5) * 2);
      c.stroke();
    }
    var texMadera = texturaCanvas(cm);
    texMadera.wrapS = texMadera.wrapT = THREE.RepeatWrapping;

    // Halo cálido (simula el foco de la lámpara sobre la pared)
    var ch = document.createElement('canvas');
    ch.width = ch.height = 256;
    c = ch.getContext('2d');
    var rad = c.createRadialGradient(128, 96, 8, 128, 128, 128);
    rad.addColorStop(0, 'rgba(255, 222, 170, 1)');
    rad.addColorStop(0.45, 'rgba(255, 200, 140, 0.45)');
    rad.addColorStop(1, 'rgba(255, 190, 120, 0)');
    c.fillStyle = rad; c.fillRect(0, 0, 256, 256);
    var texHalo = texturaCanvas(ch);

    // Sombra suave del marco sobre la pared
    var cs = document.createElement('canvas');
    cs.width = cs.height = 256;
    c = cs.getContext('2d');
    c.shadowColor = 'rgba(0,0,0,1)'; c.shadowBlur = 34;
    c.fillStyle = 'rgba(0,0,0,1)';
    rectRedondo(c, 44, 44, 168, 168, 6); c.fill();
    var texSombra = texturaCanvas(cs);

    var desfase = { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };

    S3D.RECURSOS = {
      madera: new THREE.MeshStandardMaterial({ map: texMadera, color: 0xffffff, roughness: 0.55, metalness: 0.05 }),
      oro: new THREE.MeshStandardMaterial({ color: 0xc9a14a, roughness: 0.32, metalness: 0.55, emissive: 0x3a2a08, emissiveIntensity: 0.35 }),
      paspartu: new THREE.MeshStandardMaterial({ color: 0xf1ebdf, roughness: 0.92, metalness: 0 }),
      filo: new THREE.MeshBasicMaterial({ color: 0x0d0907 }),
      laton: new THREE.MeshStandardMaterial({ color: 0xb08d4a, roughness: 0.35, metalness: 0.6, emissive: 0x2a1d06, emissiveIntensity: 0.4 }),
      bombilla: new THREE.MeshBasicMaterial({ color: 0xffe2ad, toneMapped: false }),
      texHalo: texHalo,
      sombra: new THREE.MeshBasicMaterial(Object.assign({
        map: texSombra, color: 0x000000, transparent: true, opacity: 0.5, depthWrite: false
      }, desfase)),
      desfase: desfase,
      plano: new THREE.PlaneGeometry(1, 1),
      maxAniso: 4
    };
    return S3D.RECURSOS;
  }

  // Une varias cajas en UNA geometría → un solo draw call por material
  function unirCajas(partes) {
    var geos = partes.map(function (p) {
      return new THREE.BoxGeometry(p[0], p[1], p[2]).translate(p[3], p[4], p[5]).toNonIndexed();
    });
    var total = 0;
    geos.forEach(function (g) { total += g.attributes.position.count; });
    var pos = new Float32Array(total * 3), nor = new Float32Array(total * 3), uv = new Float32Array(total * 2);
    var o = 0;
    geos.forEach(function (g) {
      pos.set(g.attributes.position.array, o * 3);
      nor.set(g.attributes.normal.array, o * 3);
      uv.set(g.attributes.uv.array, o * 2);
      o += g.attributes.position.count;
      g.dispose();
    });
    var r = new THREE.BufferGeometry();
    r.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    r.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    r.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    r.computeBoundingBox();
    r.computeBoundingSphere();
    return r;
  }

  function sinRaycast(mesh) { mesh.raycast = function () {}; return mesh; }
  /* VIENTO: un solo par de valores para todo lo que se mece con el aire (papel picado de las vigas,
     pirules del jardín). El Entorno lo pone con el viento del clima real; el movimiento lo calcula la
     tarjeta de video (cero trabajo para el procesador) y no pide dibujar más seguido. */
  var VIENTO = { uT: { value: 0 }, uF: { value: 0 } }; S3D.VIENTO = VIENTO;
  function conViento(mat, tipo) {
    if (!mat || mat.__viento) return mat;
    mat.__viento = tipo;
    var previo = mat.onBeforeCompile, k0 = mat.customProgramCacheKey;
    mat.onBeforeCompile = function (sh, r) {
      if (previo) previo.call(this, sh, r);
      sh.uniforms.uVT = VIENTO.uT; sh.uniforms.uVF = VIENTO.uF;
      var mov = tipo === 'papel'
        ? '#ifdef USE_INSTANCING\n vec3 vIp = instanceMatrix[3].xyz;\n#else\n vec3 vIp = vec3(modelMatrix[3].x, 0.0, modelMatrix[3].z);\n#endif\n' +
          ' float vH = clamp(-position.y / 1.25, 0.0, 1.0), vPh = vIp.x * 0.7 + vIp.z * 0.9;\n' +
          ' transformed.z += uVF * 0.3 * vH * (sin(uVT * 2.3 + vPh) + 0.5 * sin(uVT * 5.9 + vPh * 1.7));\n' +
          ' transformed.x += uVF * 0.05 * vH * sin(uVT * 3.1 + vPh);\n'
        : ' float vPh = modelMatrix[3].x * 0.37 + modelMatrix[3].z * 0.53, vH = max(position.y - 1.4, 0.0);\n' +
          ' float vA = uVF * 0.03 * pow(vH, 1.4);\n' +
          ' transformed.x += vA * (sin(uVT * 1.25 + vPh) + 0.35 * sin(uVT * 3.3 + vPh * 2.1 + position.z));\n' +
          ' transformed.z += vA * 0.7 * sin(uVT * 1.05 + vPh * 1.3 + position.x * 0.5);\n';
      sh.vertexShader = 'uniform float uVT;\nuniform float uVF;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + mov);
    };
    mat.customProgramCacheKey = function () { return (k0 ? k0.call(this) : '') + '|viento-' + tipo; };
    return mat;
  }

  /* ======================================================================
     PLACA GRABADA (texto en canvas: soporta acentos y ñ)
     ====================================================================== */
  function crearTexturaPlaca(item) {
    var k = CONFIG.escalaPlaca;
    var cv = document.createElement('canvas');
    cv.width = Math.round(1024 * k); cv.height = Math.round(340 * k);
    pintarPlaca(cv, item, null);
    var tex = texturaCanvas(cv);
    tex.anisotropy = S3D.RECURSOS.maxAniso;
    return tex;
  }

  /* Dibuja la placa. "letras" (número) deja el título a medio escribir, con su cursor:
     así se escribe solo, como en máquina, la primera vez que apuntas a la obra. */
  function pintarPlaca(cv, item, letras) {
    var W = 1024, H = 340, k = cv.width / W;   /* placa más alta: letra más grande */
    var c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0);   // se dibuja igual, a menor resolución
    c.clearRect(0, 0, W, H);
    c.textAlign = 'left';

    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, S3D.PALETA.placaDe); g.addColorStop(1, S3D.PALETA.placaA);
    rectRedondo(c, 6, 6, W - 12, H - 12, 22);
    c.fillStyle = g; c.fill();
    c.lineWidth = 4; c.strokeStyle = S3D.PALETA.placaBorde; c.stroke();
    rectRedondo(c, 20, 20, W - 40, H - 40, 14);
    c.lineWidth = 2; c.strokeStyle = S3D.PALETA.placaBorde2; c.stroke();

    var pad = 56;
    c.fillStyle = S3D.PALETA.titulo;
    c.font = '600 74px ' + FUENTES.serif;
    c.textBaseline = 'top';
    var lineas = envolverTexto(c, limpiarTexto(item.titulo) || 'Sin título', W - pad * 2, 2);
    var y = lineas.length === 1 ? 70 : 38;
    var quedan = letras == null ? Infinity : letras, cursor = null;
    lineas.forEach(function (l) {
      if (quedan > 0) {
        var visible = quedan >= l.length ? l : l.slice(0, quedan);
        c.fillText(visible, pad, y);
        if (letras != null) cursor = { x: pad + c.measureText(visible).width + 6, y: y };
      } else if (letras != null && !cursor) cursor = { x: pad, y: y };
      quedan -= l.length + 1;
      y += 82;
    });
    if (cursor) { c.fillStyle = S3D.PALETA.accion; c.fillRect(cursor.x, cursor.y + 4, 5, 66); }

    c.font = '500 40px ' + FUENTES.sans;
    c.fillStyle = S3D.PALETA.pie;
    var video = esVideo(item);
    var partesPie = [];
    if (limpiarTexto(item.anio)) partesPie.push(String(item.anio));
    if (video) partesPie.push('Video' + (item.__duracion ? ' ' + item.__duracion : ''));
    if (partesPie.length) c.fillText(partesPie.join('  ·  '), pad, y + 8);

    c.fillStyle = S3D.PALETA.accion;
    c.textAlign = 'right';
    var accion = ESTA_TACTIL ? 'Acércate y toca para ' : 'Acércate y haz clic para ';
    c.fillText(accion + (video ? 'verlo' : 'verla'), W - pad, y + 8);
    c.textAlign = 'left';
  }

  /* NITIDEZ SEGÚN LA DISTANCIA: de lejos la placa usa su textura ligera (escalaPlaca); al acercarte
     (unos 7 m) se vuelve a pintar a resolución completa (1024 px) con filtrado fino, y al alejarte vuelve
     a la ligera. Es la MISMA textura (cambia de tamaño), así que el efecto de «se escribe sola» y el cambio
     de modo siguen funcionando. Cuesta un repintado de unos milisegundos, una sola vez por placa. */
  function nitidezTexto(tex, item, alta) {
    var cv = tex && tex.image; if (!cv || !cv.getContext || !item) return false;
    var nota = cv.width / cv.height < 2, W = nota ? NOTA.W : 1024, H = nota ? NOTA.H : 340;
    var k = alta ? 1 : CONFIG.escalaPlaca, w = Math.round(W * k);
    if (cv.width === w) return false;
    cv.width = w; cv.height = Math.round(H * k);
    if (nota) pintarNota(cv, item); else pintarPlaca(cv, item, null);
    tex.anisotropy = alta ? (S3D.RECURSOS.anisoTexto || S3D.RECURSOS.maxAniso) : S3D.RECURSOS.maxAniso;
    tex.dispose(); tex.needsUpdate = true;        /* nuevo tamaño: la tarjeta de video la vuelve a subir */
    return true;
  }

  // Nota de semblanza que va debajo del retrato de un personaje
  var NOTA = { W: 1024, H: 620 }; S3D.NOTA = NOTA;
  function crearTexturaNota(item) {
    var k = CONFIG.escalaPlaca;
    var cv = document.createElement('canvas');
    cv.width = Math.round(NOTA.W * k); cv.height = Math.round(NOTA.H * k);
    pintarNota(cv, item);
    var tex = texturaCanvas(cv);
    tex.anisotropy = S3D.RECURSOS.maxAniso;
    return tex;
  }
  function pintarNota(cv, item) {
    var W = NOTA.W, H = NOTA.H, k = cv.width / W;
    var c = cv.getContext('2d');
    c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H); c.textAlign = 'left';

    // Papel
    var g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, S3D.PALETA.placaDe); g.addColorStop(1, S3D.PALETA.placaA);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = S3D.PALETA.placaBorde2; c.lineWidth = 3;
    c.strokeRect(24, 24, W - 48, H - 48);

    var pad = 64, y = 60;
    c.textBaseline = 'top';

    // Encabezado
    c.fillStyle = S3D.PALETA.accion;
    c.font = '600 30px ' + FUENTES.sans;
    c.fillText('SEMBLANZA', pad, y);
    c.fillRect(pad, y + 44, 70, 4);
    y += 70;

    // Nombre
    c.fillStyle = S3D.PALETA.titulo;
    c.font = '600 60px ' + FUENTES.serif;
    envolverTexto(c, limpiarTexto(item.titulo) || 'Sin nombre', W - pad * 2, 2).forEach(function (l) {
      c.fillText(l, pad, y); y += 68;
    });

    // Vida · rol
    var sub = [limpiarTexto(item.anio), limpiarTexto(item.rol)].filter(Boolean).join('  ·  ');
    if (sub) {
      c.fillStyle = S3D.PALETA.pie;
      c.font = '500 32px ' + FUENTES.sans;
      envolverTexto(c, sub, W - pad * 2, 1).forEach(function (l) { c.fillText(l, pad, y + 4); });
      y += 50;
    }

    // Extracto
    c.fillStyle = S3D.PALETA.titulo;
    c.globalAlpha = 0.85;
    c.font = '400 30px ' + FUENTES.sans;
    var libres = Math.max(1, Math.floor((H - 120 - y) / 42));
    envolverTexto(c, limpiarTexto(item.descripcion), W - pad * 2, Math.min(4, libres)).forEach(function (l) {
      c.fillText(l, pad, y + 14); y += 42;
    });
    c.globalAlpha = 1;

    // Acción
    c.fillStyle = S3D.PALETA.accion;
    c.font = '600 30px ' + FUENTES.sans;
    c.textAlign = 'right';
    c.fillText((ESTA_TACTIL ? 'Acércate y toca' : 'Acércate y haz clic') + ' para leer su semblanza  →', W - pad, H - 82);
    c.textAlign = 'left';
  }
});
