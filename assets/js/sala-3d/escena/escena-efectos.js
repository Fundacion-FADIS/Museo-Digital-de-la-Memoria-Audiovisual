/* escena/escena-efectos.js
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 22134–23209).
   Comparte con otros archivos: Escena.
   Usa de otros archivos: plantilla, datosMuseo, actividad, limpiarTexto, esPersonaje, idObra, esVideo, numeroSala, mostrarAviso, rayoNuevo, nombreEvento, participantesSala, irAObra, pocoMovimiento, pausarJugador, CONFIG, ESTA_TACTIL, Museo, Sonido, Vida, Progreso, Guia, Voz.
   Se leen siempre al día desde S3D: A11Y, MODO, Cartas, Textos.
*/
SalaPartes.parte('escena/escena-efectos', function* (S3D) {
  /* nombres completos de las fundaciones en los créditos */
  var FUNDACIONES = ['Fundación Xilu Xahui, Apoyo al desarrollo integral sustentable A.C.', 'Fundación para el Aprendizaje Desarrollo e Innovación Social, Fundación FADIS A.C.'];

  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, actividad = S3D.actividad,
      limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje, idObra = S3D.idObra,
      esVideo = S3D.esVideo, numeroSala = S3D.numeroSala, mostrarAviso = S3D.mostrarAviso,
      rayoNuevo = S3D.rayoNuevo, nombreEvento = S3D.nombreEvento, participantesSala = S3D.participantesSala,
      irAObra = S3D.irAObra, pocoMovimiento = S3D.pocoMovimiento, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  /* «… presenta» o «… presentan»: con dos fundaciones (Xilu Xahui y FADIS) el verbo va en plural */
  function conVerbo(n) { return n + (/(^|\s)y\s/i.test(n) ? ' presentan' : ' presenta'); }

  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido,
      Vida = S3D.Vida, Progreso = S3D.Progreso, Guia = S3D.Guia, Voz = S3D.Voz;

  var Escena = (function () {
    var html = document.documentElement;
    var reduceSis = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var esc = null, raiz = null, t0 = performance.now();
    var V1 = new THREE.Vector3(), V2 = new THREE.Vector3(), V3 = new THREE.Vector3(), VC = new THREE.Vector3();
    var Q1 = new THREE.Quaternion(), M1 = new THREE.Matrix4(), S1 = new THREE.Vector3();
    var ABAJO = new THREE.Vector3(0, -1, 0), ARRIBA = new THREE.Vector3(0, 1, 0), NRM = new THREE.Vector3();
    var E1 = new THREE.Euler(0, 0, 0, 'YXZ'), QZ = new THREE.Quaternion(), EJEZ = new THREE.Vector3(0, 0, 1);

    function activo() { return CONFIG.efectos !== false; }
    function adornos() { return activo() && !html.classList.contains('a11y-sin-adornos'); }
    function quieto() { return pocoMovimiento() || (reduceSis && !html.getAttribute('data-animaciones')) || html.classList.contains('a11y-sin-adornos'); }
    function digital() { return S3D.MODO === 'digital'; }
    function ahora() { return (performance.now() - t0) / 1000; }
    function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
    function leer(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
    function salaId() { return Museo.sala ? Museo.sala.id : 0; }
    function sinRayo(o) { o.raycast = function () {}; return o; }

    /* ---------- texturas (se dibujan una sola vez) ---------- */
    var TX = {};
    function lienzo(w, h, dibujar) {
      var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      dibujar(cv.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function tex(nombre) {
      if (TX[nombre]) return TX[nombre];
      var t;
      if (nombre === 'haz') t = lienzo(8, 128, function (c, w, h) {
        var g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0.95)'); g.addColorStop(0.35, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
      else if (nombre === 'brillo') { t = lienzo(256, 8, function (c, w) {
        var g = c.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)');
        g.addColorStop(0.53, 'rgba(255,255,255,0.35)'); g.addColorStop(0.6, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, 8);
      }); t.wrapS = THREE.ClampToEdgeWrapping; t.center.set(0.5, 0.5); t.rotation = -0.45; }
      else if (nombre === 'mancha') t = lienzo(128, 128, function (c, w) {
        var g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, w);
      });
      else if (nombre === 'linea') t = lienzo(8, 64, function (c, w, h) {
        var g = c.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.5, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, h);
      });
      else if (nombre === 'lacre') t = lienzo(128, 128, function (c) {
        /* sello de cera roja con una F en relieve y orilla irregular */
        c.translate(64, 64);
        c.beginPath();
        for (var i = 0; i <= 28; i++) { var a = i / 28 * Math.PI * 2, r = 54 + Math.sin(i * 2.7) * 3 + Math.cos(i * 1.3) * 2; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        var g = c.createRadialGradient(-14, -16, 4, 0, 0, 60); g.addColorStop(0, '#d2483c'); g.addColorStop(0.6, '#9e2a22'); g.addColorStop(1, '#6d1712');
        c.fillStyle = g; c.fill();
        c.lineWidth = 3; c.strokeStyle = 'rgba(60,8,6,0.55)'; c.beginPath(); c.arc(0, 0, 38, 0, Math.PI * 2); c.stroke();
        c.strokeStyle = 'rgba(255,190,170,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.arc(-1, -1, 40, Math.PI * 1.05, Math.PI * 1.75); c.stroke();
        c.font = '600 46px Fraunces, Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillStyle = 'rgba(55,6,4,0.55)'; c.fillText('F', 1.5, 3.5);
        c.fillStyle = 'rgba(255,200,180,0.55)'; c.fillText('F', -1, 1);
      });
      else if (nombre === 'neon') t = lienzo(128, 128, function (c) {
        c.translate(64, 64);
        c.shadowColor = '#38e6d4'; c.shadowBlur = 14; c.strokeStyle = '#7ff3e6'; c.lineWidth = 6;
        c.beginPath(); c.arc(0, 0, 44, 0, Math.PI * 2); c.stroke();
        c.lineWidth = 8; c.lineCap = 'round'; c.lineJoin = 'round';
        c.beginPath(); c.moveTo(-20, 2); c.lineTo(-5, 17); c.lineTo(22, -14); c.stroke();
      });
      else if (nombre === 'mariposa') t = lienzo(128, 96, function (c) {
        /* monarca: alas naranjas con venas negras y puntos blancos (vista desde arriba) */
        function ala(sx) {
          c.save(); c.scale(sx, 1);
          c.beginPath(); c.moveTo(4, 48); c.bezierCurveTo(30, 6, 62, 2, 60, 26); c.bezierCurveTo(58, 40, 40, 46, 6, 50);
          c.bezierCurveTo(36, 54, 52, 70, 40, 84); c.bezierCurveTo(28, 92, 12, 74, 4, 52); c.closePath();
          c.fillStyle = '#e8782a'; c.fill(); c.lineWidth = 5; c.strokeStyle = '#1b120c'; c.stroke();
          c.lineWidth = 2; c.beginPath(); c.moveTo(6, 48); c.lineTo(50, 18); c.moveTo(6, 49); c.lineTo(54, 34); c.moveTo(6, 52); c.lineTo(36, 78); c.stroke();
          c.fillStyle = '#fff'; [[52, 16], [57, 26], [44, 82], [34, 86]].forEach(function (p) { c.beginPath(); c.arc(p[0], p[1], 2, 0, 7); c.fill(); });
          c.restore();
        }
        c.translate(64, 0); ala(1); ala(-1);
        c.fillStyle = '#1b120c'; c.fillRect(-3, 36, 6, 34);
      });
      else if (nombre === 'pajaro') t = lienzo(128, 48, function (c) {
        c.fillStyle = '#1a1418';
        c.beginPath(); c.moveTo(4, 30); c.quadraticCurveTo(34, 6, 62, 26); c.quadraticCurveTo(94, 6, 124, 30); c.quadraticCurveTo(94, 18, 64, 34); c.quadraticCurveTo(34, 18, 4, 30); c.fill();
      });
      t.needsUpdate = true;
      TX[nombre] = t;
      return t;
    }

    /* ---------- piso real bajo un punto (rayo contra el edificio) ---------- */
    var rayoP = null;
    function pisoBajo(x, y, z) {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return null;
      rayoP = rayoP || rayoNuevo();
      V3.set(x, y, z); rayoP.set(V3, ABAJO); rayoP.near = 0; rayoP.far = 12;
      try { var g = rayoP.intersectObject(o3, true); return g.length ? g[0].point.y : null; } catch (e) { return null; }
    }
    function paredFrente(origen, dir, lejos) {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return lejos;
      rayoP = rayoP || rayoNuevo();
      rayoP.set(origen, dir); rayoP.near = 0.3; rayoP.far = lejos;
      try { var g = rayoP.intersectObject(o3, true); return g.length ? g[0].distance : lejos; } catch (e) { return lejos; }
    }
    function normalObra(el, salida) { return salida.set(0, 0, 1).applyQuaternion(el.object3D.getWorldQuaternion(Q1)).setY(0).normalize(); }

    /* ======================================================================
       5. REVELADO (la foto aparece como en cuarto oscuro / escaneo)
       ====================================================================== */
    var uDigital = { value: S3D.MODO === 'digital' ? 1 : 0 };
    var reveladas = null, revelando = [];
    function claveRev() { return 'focine-reveladas-sala-' + salaId(); }
    function cargarReveladas() {
      if (reveladas) return;
      reveladas = {};
      try { (JSON.parse(leer(claveRev())) || []).forEach(function (k) { reveladas[k] = 1; }); } catch (e) {}
    }
    function prepararRevelado(el, partes) {
      var mat = partes.lienzo && partes.lienzo.material;
      if (!mat || mat.userData.rev) return;
      cargarReveladas();
      var ya = !adornos() || quieto() || CONFIG.revelado === false || reveladas[idObra(el.__obra.item)];
      mat.userData.rev = { value: ya ? 1 : 0.22 };
      mat.onBeforeCompile = function (sh) {
        sh.uniforms.uRevela = mat.userData.rev; sh.uniforms.uDigital = uDigital;
        sh.fragmentShader = 'uniform float uRevela;\nuniform float uDigital;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
          '#include <map_fragment>',
          '#ifdef USE_MAP',
          'if (uRevela < 0.999) {',
          '  float fuerza = 1.0 - uRevela;',
          '  float sesgo = fuerza * 6.0;',
          '  vec2 paso = vec2(0.018) * fuerza;',
          '  vec3 borrosa = texture2D(map, vMapUv, sesgo).rgb * 0.36;',
          '  borrosa += texture2D(map, vMapUv + vec2(paso.x, paso.y), sesgo).rgb * 0.16;',
          '  borrosa += texture2D(map, vMapUv + vec2(-paso.x, paso.y), sesgo).rgb * 0.16;',
          '  borrosa += texture2D(map, vMapUv + vec2(paso.x, -paso.y), sesgo).rgb * 0.16;',
          '  borrosa += texture2D(map, vMapUv + vec2(-paso.x, -paso.y), sesgo).rgb * 0.16;',
          '  borrosa *= diffuse;',
          '  float nitido = smoothstep(0.0, 1.0, uRevela);',
          '  diffuseColor.rgb = mix(borrosa, diffuseColor.rgb, nitido * nitido);',
          '}',
          '#endif'
        ].join('\n'));
      };
      mat.customProgramCacheKey = function () { return 'mm-revela'; };
      mat.needsUpdate = true;
    }
    function revisarRevelado(comps) {
      if (!reveladas) return;
      var todo = !adornos() || quieto();
      for (var i = 0; i < comps.length; i++) {
        var c = comps[i], m = c.partes && c.partes.lienzo && c.partes.lienzo.material, u = m && m.userData.rev;
        if (!u || u.value >= 1 || c.__revelando) continue;
        if (todo) { u.value = 1; continue; }
        if (c.dist != null && c.dist < 4.8 && c.el.object3D.visible && !Museo.abierto) { c.__revelando = true; revelando.push(c); }
      }
    }
    function pasoRevelado(dt) {
      if (!revelando.length) return false;
      for (var i = revelando.length - 1; i >= 0; i--) {
        var c = revelando[i], u = c.partes.lienzo.material.userData.rev;
        u.value = Math.min(1, u.value + dt / (digital() ? 1500 : 2100));
        if (u.value >= 1) {
          revelando.splice(i, 1); c.__revelando = false;
          reveladas[idObra(c.el.__obra.item)] = 1; guardar(claveRev(), JSON.stringify(Object.keys(reveladas)));
        }
      }
      return true;
    }

    /* ======================================================================
       1 y 4. HACES DE LUZ DE LAS LÁMPARAS + BRILLO EN EL PISO
       ====================================================================== */
    var haces = [], geoHaz = null, geoMotas = null, matMotas = null, polvoT0 = -1e9;   /* polvoT0: cuándo entraste a la sección (más motas unos segundos) */
    function crearHaz() {
      if (!geoHaz) {
        geoHaz = new THREE.CylinderGeometry(0.06, 1, 1, 22, 1, true); geoHaz.translate(0, -0.5, 0);
        var n = 26, pos = new Float32Array(n * 3), fase = new Float32Array(n);
        for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 0.8; pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = Math.random(); pos[i * 3 + 2] = Math.sin(a) * r; fase[i] = Math.random() * 6.283; }
        geoMotas = new THREE.BufferGeometry(); geoMotas.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geoMotas.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
        matMotas = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color('#ffe6bf') }, uFuerza: { value: 1 } },
          vertexShader: 'attribute float fase; uniform float uT; varying float vA;\nvoid main(){ float y = fract(position.y + uT * 0.035 + fase * 0.1); vec3 p = vec3(position.x * y + sin(uT * 0.6 + fase) * 0.04, -y, position.z * y + cos(uT * 0.5 + fase) * 0.04);\n vA = (1.0 - y) * smoothstep(0.0, 0.15, y) * (0.55 + 0.45 * sin(uT * 1.7 + fase * 3.0));\n vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 26.0 / -mv.z; }',
          fragmentShader: 'uniform vec3 uColor; uniform float uFuerza; varying float vA;\nvoid main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor * (1.0 - d * 2.0) * vA * uFuerza, 1.0); }'
        });
      }
      var mat = new THREE.MeshBasicMaterial({ map: tex('haz'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      var cono = sinRayo(new THREE.Mesh(geoHaz, mat)); cono.renderOrder = 6; cono.frustumCulled = false;
      var motas = sinRayo(new THREE.Points(geoMotas, matMotas)); motas.frustumCulled = false; cono.add(motas);
      var charco = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex('mancha'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      charco.rotation.x = -Math.PI / 2; charco.renderOrder = 5; charco.frustumCulled = false;
      raiz.add(cono); raiz.add(charco);
      return { cono: cono, charco: charco, comp: null, valor: 0 };
    }
    function colorLuz() { return digital() ? '#56efe0' : (Vida.colorHalo() || '#ffe4c4'); }
    function revisarHaces(comps) {
      var max = !adornos() || CONFIG.lampara === false || CONFIG.haces === false ? 0 : (CONFIG.hacesMax || (ESTA_TACTIL ? 3 : 6));   /* un poco más: la sección donde estás luce más haces */
      var cand = [];
      if (max) for (var i = 0; i < comps.length; i++) {
        var c = comps[i];
        if (c.partes && c.partes.dim && c.partes.bombilla && c.luz > 0.08 && c.dist != null && c.dist < (c.activa ? 12 : 9) && c.el.object3D.visible) cand.push(c);
      }
      cand.sort(function (a, b) { return (a.dist - (a.activa ? 4 : 0)) - (b.dist - (b.activa ? 4 : 0)); });   /* las de tu sección primero */
      cand.length = Math.min(cand.length, max);
      while (haces.length < cand.length) haces.push(crearHaz());
      for (i = 0; i < haces.length; i++) {
        var h = haces[i], c2 = cand[i] || null;
        if (h.comp !== c2) { h.comp = c2; if (c2) colocarHaz(h, c2); }
        h.cono.visible = h.charco.visible = !!c2;
      }
    }
    function colocarHaz(h, c) {
      var p = c.partes, d = p.dim, cu = p.cuerpo;
      cu.updateWorldMatrix(true, false);
      var origen = cu.localToWorld(V1.set(0, d.lampY - 0.03, d.lampZ));
      var destino = cu.localToWorld(V2.set(0, -d.alto * 0.08, 0.07));
      var dir = VC.subVectors(destino, origen), largo = dir.length(); dir.normalize();
      h.cono.position.copy(origen);
      h.cono.quaternion.setFromUnitVectors(ABAJO, dir);
      h.cono.scale.set(d.ancho * 0.62, largo * 1.08, d.alto * 0.42);
      var mat = h.cono.material; mat.color.set(colorLuz());
      /* brillo en el piso, frente al cuadro */
      var n = normalObra(c.el, NRM), x = c.el.object3D.getWorldPosition(V1).x + n.x * 0.9, z = V1.z + n.z * 0.9;
      /* el piso se mide UNA vez por obra (rayo contra todo el edificio = caro); "sin piso" también se recuerda,
         antes se volvía a lanzar el rayo cada vez que el haz cambiaba de obra */
      if (c.el.__piso === undefined) { var pz = pisoBajo(x, V1.y, z); c.el.__piso = pz == null ? false : pz; }
      if (c.el.__piso === false) { h.charco.visible = false; h.sinPiso = true; return; }
      h.sinPiso = false;
      h.charco.position.set(x, c.el.__piso + 0.012, z);
      h.charco.rotation.set(-Math.PI / 2, 0, Math.atan2(n.x, n.z));
      h.charco.scale.set(d.ancho * 1.5, 1.5, 1);
      h.charco.material.color.set(colorLuz());
    }
    function pasoHaces(seg) {
      if (!haces.length) return;
      matMotas && (matMotas.uniforms.uT.value = seg);
      /* lo que es igual para todos los haces se lee una sola vez por cuadro (antes, una vez por haz) */
      var dig = digital(), motasVen = !quieto(), kCono = dig ? 0.1 : 0.13, kCharco = dig ? 0.22 : 0.3;
      for (var i = 0; i < haces.length; i++) {
        var h = haces[i], c = h.comp;
        var meta = c ? Math.max(0, Math.min(1, c.luz)) * (1 - Math.max(0, c.dist - (c.activa ? 9 : 6)) / 3) * Math.min(1.25, c.realce == null ? 1 : c.realce) : 0;
        h.valor += (meta - h.valor) * 0.08;
        h.cono.material.opacity = h.valor * kCono;
        h.charco.material.opacity = h.sinPiso ? 0 : h.valor * kCharco;
        if (h.cono.children[0].visible !== motasVen) h.cono.children[0].visible = motasVen;
      }
      if (matMotas && haces.length) { matMotas.uniforms.uFuerza.value = (dig ? 0.8 : 1) * (1 + 1.6 * Math.max(0, 1 - (performance.now() - polvoT0) / 4500)); matMotas.uniforms.uColor.value.set(colorLuz()); }
    }

    /* ======================================================================
       3. BARNIZ  ·  7. PROFUNDIDAD  ·  8. MARCO DE NEÓN (la obra más cercana)
       ====================================================================== */
    var brillo = null, cercana = null, prof = null, neon = null;
    function crearBrillo() {
      var t = tex('brillo').clone(); t.needsUpdate = true; t.repeat.set(0.55, 1);
      brillo = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      brillo.renderOrder = 4;
    }
    function crearNeon() {
      var g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0, 0);
      var matL = new THREE.MeshBasicMaterial({ color: '#8ff7ec', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      var matG = new THREE.MeshBasicMaterial({ map: tex('linea'), color: '#38e6d4', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
      neon = { grupo: new THREE.Group(), lados: [], matL: matL, matG: matG, p: 0, op: 0, comp: null };
      for (var i = 0; i < 4; i++) {
        var l = sinRayo(new THREE.Mesh(g, matL)), gl = sinRayo(new THREE.Mesh(g, matG));
        l.renderOrder = gl.renderOrder = 7;
        neon.grupo.add(l); neon.grupo.add(gl); neon.lados.push([l, gl]);
      }
    }
    function elegirCercana(comps) {
      var mejor = null, dMin = 3.6;
      for (var i = 0; i < comps.length; i++) { var c = comps[i]; if (c.partes && c.partes.dim && c.dist != null && c.dist < dMin && c.el.object3D.visible) { dMin = c.dist; mejor = c; } }
      return mejor;
    }
    function soltarProf() {
      if (!prof) return;
      var p = prof.partes, n = p && p.nit, maps = [p && p.lienzo && p.lienzo.material.map, n && n.baja, n && n.alta];
      maps.forEach(function (m) { if (m && !m.isVideoTexture) { m.repeat.set(1, 1); m.offset.set(0, 0); } });
      prof = null;
    }
    /* ---------- FOTOS QUE DESPIERTAN ----------
       La obra más cercana (a menos de ~2.8 m) "despierta": su lámpara sube la luz, suena algo de
       época (obturador, página o proyector) y, con animaciones completas, la cámara entra muy despacio
       a la foto. Al alejarte vuelve a quedar quieta. Con pocas animaciones solo se enciende la luz. */
    var avivada = null, avivadaT = 0, apagandose = [];
    function revisarAvivar(cand) {
      var c = cand && cand.dist != null && cand.dist < (+CONFIG.despertarDistancia || 2.8) && CONFIG.fotosDespiertan !== false ? cand : null;
      if (c === avivada) return;
      if (avivada) { avivada.despiertaMeta = 0; if (apagandose.indexOf(avivada) < 0) apagandose.push(avivada); }
      avivada = c; avivadaT = performance.now();
      if (!c) return;
      c.despiertaMeta = 1;
      var it = c.el.__obra && c.el.__obra.item, ahoraT = performance.now();
      if (it && (!c.__sonoT || ahoraT - c.__sonoT > 25000)) {
        c.__sonoT = ahoraT;
        var tipo = esVideo(it) ? 'proyector' : (it.esPlaca || it.esCreditos || esPersonaje(it) || it.tipo === 'personaje') ? 'pagina' : 'foto';
        try { Sonido.despierta(tipo); } catch (e) {}
      }
      actividad(1500);
    }
    function pasoAvivar(dt) {
      var mover = false, lista = avivada ? apagandose.concat([avivada]) : apagandose;
      for (var i = lista.length - 1; i >= 0; i--) {
        var c = lista[i]; if (!c.partes) continue;
        var meta = c.despiertaMeta || 0, d = c.despierta || 0;
        if (d === meta) continue;
        var vel = meta > d ? dt / 1100 : dt / 700;
        d = meta > d ? Math.min(meta, d + vel) : Math.max(meta, d - vel);
        if (Math.abs(d - meta) < 0.002) d = meta;
        c.despierta = d; c.aplicar(); mover = true;
      }
      apagandose = apagandose.filter(function (c) { return (c.despierta || 0) > 0 && c !== avivada; });
      return mover;
    }
    function revisarCercana(comps) {
      try { revisarAvivar(elegirCercana(comps)); } catch (e) {}
      var c = adornos() ? elegirCercana(comps) : null;
      if (c === cercana) return;
      cercana = c;
      if (brillo && brillo.parent) brillo.parent.remove(brillo);
      if (neon && neon.grupo.parent) neon.grupo.parent.remove(neon.grupo);
      if (prof && prof !== c) soltarProf();
      if (!c) return;
      var p = c.partes, l = p.lienzo;
      if (CONFIG.barniz !== false && !quieto()) {
        if (!brillo) crearBrillo();
        brillo.position.set(l.position.x, l.position.y, l.position.z + 0.004); brillo.scale.copy(l.scale);
        brillo.material.opacity = 0; p.cuerpo.add(brillo);
      }
      if (digital() && CONFIG.neon !== false) {
        if (!neon) crearNeon();
        var w = p.dim.ancho + 0.03, hh = p.dim.alto + 0.03, z = 0.1;
        var esquinas = [[-w / 2, hh / 2, 0, w], [w / 2, hh / 2, -Math.PI / 2, hh], [w / 2, -hh / 2, Math.PI, w], [-w / 2, -hh / 2, Math.PI / 2, hh]];
        neon.largo = esquinas.map(function (e) { return e[3]; });
        neon.lados.forEach(function (par, i) {
          var e = esquinas[i];
          par.forEach(function (m) { m.position.set(e[0], e[1], z); m.rotation.set(0, 0, e[2]); });
          par[0].scale.set(0.0001, 0.012, 1); par[1].scale.set(0.0001, 0.09, 1);
        });
        neon.p = quieto() ? 1 : 0; neon.op = 0; neon.comp = c;
        p.cuerpo.add(neon.grupo);
      }
    }
    function pasoCercana(dt, cam) {
      if (!cercana) return false;
      var c = cercana, anim = false;
      cam.getWorldPosition(V1); c.el.object3D.worldToLocal(V1);
      var lejania = Math.max(0.6, V1.z), ax = Math.max(-1, Math.min(1, V1.x / lejania)), ay = Math.max(-1, Math.min(1, (V1.y - 0.1) / lejania));
      if (brillo && brillo.parent) {
        var m = brillo.material, cerca = 1 - Math.min(1, Math.max(0, (c.dist - 1.2) / 2.4));
        m.opacity += ((digital() ? 0.12 : 0.09) * cerca - m.opacity) * 0.15;
        m.color.set(digital() ? '#9ef5ff' : '#fff6e2');
        m.map.offset.x = 0.5 - ax * 0.9 - 0.25;
      }
      /* 7. profundidad: la foto se asoma un poco al moverte (solo con animaciones completas) */
      var mapa = c.partes.lienzo.material.map;
      if (CONFIG.profundidad !== false && !quieto() && mapa && !mapa.isVideoTexture && c.dist < 3.2) {
        prof = c;
        /* la cámara entra muy despacio a la foto mientras la tienes cerca (unos 14 segundos) */
        var z = avivada === c && CONFIG.fotosDespiertan !== false ? Math.min(1, (performance.now() - avivadaT) / 14000) : 0;
        z = z * z * (3 - 2 * z);
        var rep = 0.94 - 0.075 * z, base = (1 - rep) / 2, deriva = Math.sin(performance.now() / 5200) * 0.006 * z;
        mapa.repeat.x += (rep - mapa.repeat.x) * 0.2; mapa.repeat.y = mapa.repeat.x;
        var ox = base - ax * 0.024 + deriva, oy = base - ay * 0.02;
        mapa.offset.x += (ox - mapa.offset.x) * 0.2; mapa.offset.y += (oy - mapa.offset.y) * 0.2;
        if (z > 0 && z < 1) anim = true;
      } else if (prof) soltarProf();
      /* 8. neón que se dibuja lado por lado */
      if (neon && neon.grupo.parent) {
        var meta = c.dist < 3.6 ? 1 : 0;
        if (neon.p < 1 && meta) { neon.p = Math.min(1, neon.p + dt / 760); anim = true; }
        neon.op += (meta - neon.op) * 0.12; if (Math.abs(meta - neon.op) > 0.01) anim = true;
        var pulso = quieto() ? 1 : 0.86 + 0.14 * Math.sin(ahora() * 2.4);
        neon.matL.opacity = 0.9 * neon.op * pulso; neon.matG.opacity = 0.42 * neon.op * pulso;
        neon.lados.forEach(function (par, i) {
          var s = Math.max(0.0001, Math.min(1, neon.p * 4 - i)) * neon.largo[i];
          par[0].scale.x = s; par[1].scale.x = s;
        });
      }
      return anim;
    }

    /* ======================================================================
       6. SELLOS DE LAS OBRAS VISTAS (una sola pieza para todas)
       ====================================================================== */
    var sellos = null, firmaSellos = '', golpes = [];
    function crearSellos(n) {
      if (sellos) { raiz.remove(sellos); sellos.geometry.dispose(); sellos.material.dispose(); }
      sellos = sinRayo(new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex(digital() ? 'neon' : 'lacre'), transparent: true, alphaTest: 0.25, depthWrite: false, toneMapped: false }), n));
      sellos.frustumCulled = false; sellos.renderOrder = 5; sellos.count = n;
      raiz.add(sellos); firmaSellos = '';
    }
    function matrizSello(c, i, extra) {
      var p = c.partes, pl = p.placa;
      if (!pl || !pl.visible || !c.el.object3D.visible || !Progreso.visto(c.el.__obra.item)) { M1.makeScale(0, 0, 0); return M1; }
      pl.updateWorldMatrix(true, false);
      pl.getWorldPosition(V1); pl.getWorldScale(S1); c.el.object3D.getWorldQuaternion(Q1);
      var s = Math.max(0.12, Math.min(0.26, S1.y * 0.62)) * (extra || 1);
      V2.set(1, 0, 0).applyQuaternion(Q1); V3.set(0, 1, 0).applyQuaternion(Q1); VC.set(0, 0, 1).applyQuaternion(Q1);
      V1.addScaledVector(V2, S1.x / 2 - s * 0.32).addScaledVector(V3, S1.y / 2 - s * 0.22).addScaledVector(VC, 0.012);
      var giro = ((i * 37) % 21 - 10) * 0.025;
      Q1.multiply(QZ.setFromAxisAngle(EJEZ, giro));
      return M1.compose(V1, Q1, S1.set(s, s, 1));
    }
    function revisarSellos(comps) {
      if (CONFIG.sellos === false || !activo()) { if (sellos) sellos.visible = false; return; }
      if (!sellos || sellos.count !== comps.length) crearSellos(comps.length);
      sellos.visible = true;
      var f = Progreso.version() + '|' + comps.length;
      for (var i = 0; i < comps.length; i++) { var c = comps[i]; f += (c.el.object3D.visible ? 1 : 0) + (c.partes && c.partes.placa && c.partes.placa.visible ? 1 : 0) + ':' + (c.el.object3D.scale.x * 10 | 0); }
      if (f === firmaSellos && !golpes.length) return;
      firmaSellos = f;
      for (i = 0; i < comps.length; i++) sellos.setMatrixAt(i, comps[i].partes ? matrizSello(comps[i], i) : M1.makeScale(0, 0, 0));
      sellos.instanceMatrix.needsUpdate = true;
    }
    function pasoSellos() {
      if (!golpes.length || !sellos || Museo.abierto) return false;
      var t = performance.now();
      for (var i = golpes.length - 1; i >= 0; i--) {
        var g = golpes[i]; if (!g.t) g.t = t;
        var k = Math.min(1, (t - g.t) / 420), s = 1 + (1 - k) * (1 - k) * 0.9;
        sellos.setMatrixAt(g.i, matrizSello(g.c, g.i, s));
        if (k >= 1) golpes.splice(i, 1);
      }
      sellos.instanceMatrix.needsUpdate = true;
      return true;
    }

    /* ======================================================================
       10. PROYECTOR COLGADO PARA LAS OBRAS DE VIDEO
       Cada video tiene su proyector colgado del techo, un poco más abajo de
       las vigas, apuntando a la pantalla. Antiguo: proyector de cine de
       época (cuerpo de lámina, dos carretes, lente de latón). Digital: un
       proyector moderno (caja delgada con luz turquesa). El haz de luz sale
       de la lente del proyector más cercano y sus carretes giran.
       ====================================================================== */
    var proyectores = [], haz = null, alturaVigas;
    function matB(color) { return new THREE.MeshBasicMaterial({ color: color, toneMapped: false }); }
    function texCarrete() {
      if (TX.carrete) return TX.carrete;
      TX.carrete = lienzo(128, 128, function (c) {
        c.translate(64, 64);
        c.fillStyle = '#b8873a'; c.beginPath(); c.arc(0, 0, 62, 0, 7); c.fill();
        c.fillStyle = '#1a120a'; c.beginPath(); c.arc(0, 0, 56, 0, 7); c.fill();
        c.fillStyle = '#3a2a18'; c.beginPath(); c.arc(0, 0, 40, 0, 7); c.fill();       /* película enrollada */
        c.fillStyle = '#b8873a';
        for (var i = 0; i < 5; i++) { c.save(); c.rotate(i / 5 * Math.PI * 2); c.fillRect(-5, 10, 10, 46); c.restore(); }   /* rayos */
        c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill();
        c.fillStyle = '#1a120a'; c.beginPath(); c.arc(0, 0, 5, 0, 7); c.fill();
      });
      return TX.carrete;
    }
    /* altura de la parte de abajo de las vigas (la pieza "vigas" del edificio) */
    function vigasY() {
      if (alturaVigas !== undefined) return alturaVigas;
      alturaVigas = null;
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh'), nodo = null;
      if (o3) o3.traverse(function (o) { if (!nodo && o.name && /^vigas?/i.test(o.name)) nodo = o; });
      if (nodo) { var b = new THREE.Box3().setFromObject(nodo); if (!b.isEmpty()) alturaVigas = b.min.y; }
      return alturaVigas;
    }
    function techoSobre(x, y, z) {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return null;
      rayoP = rayoP || rayoNuevo();
      V3.set(x, y, z); rayoP.set(V3, ARRIBA); rayoP.near = 0.2; rayoP.far = 14;
      try { var g = rayoP.intersectObject(o3, true); return g.length ? g[0].point.y : null; } catch (e) { return null; }
    }
    function armarProyector(dig) {
      var soporte = new THREE.Group(), cabeza = new THREE.Group(), carretes = [], lente = new THREE.Vector3();
      soporte.add(cabeza);
      function pieza(geo, color, x, y, z, rx, rz) { var m = sinRayo(new THREE.Mesh(geo, Array.isArray(color) ? color : matB(color))); m.position.set(x, y, z); m.rotation.set(rx || 0, 0, rz || 0); cabeza.add(m); return m; }
      function caja(w, h, d, col, x, y, z) { return pieza(new THREE.BoxGeometry(w, h, d), col, x, y, z); }
      function cil(r1, r2, h, col, x, y, z, rx, rz, seg) { return pieza(new THREE.CylinderGeometry(r1, r2, h, seg || 20), col, x, y, z, rx, rz); }
      if (!dig) {
        /* proyector de cine de época (1905–1990): lámina oscura, latón y dos carretes */
        caja(0.36, 0.3, 0.52, '#2b1e12', 0, 0, 0);
        caja(0.39, 0.035, 0.56, '#a9762f', 0, -0.165, 0);
        caja(0.37, 0.025, 0.53, '#5a3f1f', 0, 0.16, 0);
        for (var k = 0; k < 5; k++) { caja(0.004, 0.018, 0.3, '#120c06', 0.182, -0.09 + k * 0.045, -0.04); caja(0.004, 0.018, 0.3, '#120c06', -0.182, -0.09 + k * 0.045, -0.04); }
        cil(0.11, 0.11, 0.3, '#3a2a1a', 0, 0.28, -0.15);                 /* casa de la lámpara */
        cil(0.06, 0.085, 0.09, '#a9762f', 0, 0.47, -0.15);               /* chimenea */
        caja(0.022, 0.3, 0.022, '#a9762f', 0, 0.3, 0.17);                /* brazos de los carretes */
        caja(0.022, 0.24, 0.022, '#a9762f', 0, 0.27, -0.24);
        var latonLado = matB('#b8873a'), cara = new THREE.MeshBasicMaterial({ map: texCarrete(), toneMapped: false });
        [[0.46, 0.17, 0.22], [0.4, -0.24, 0.19]].forEach(function (r) {
          var giro = new THREE.Group(); giro.position.set(0, r[0], r[1]); cabeza.add(giro);
          var disco = sinRayo(new THREE.Mesh(new THREE.CylinderGeometry(r[2], r[2], 0.035, 32), [latonLado, cara, cara]));
          disco.rotation.z = Math.PI / 2; giro.add(disco); carretes.push(giro);
        });
        cil(0.075, 0.062, 0.24, '#a9762f', 0, 0.02, 0.37, Math.PI / 2);   /* lente de latón */
        cil(0.082, 0.082, 0.03, '#7d5524', 0, 0.02, 0.26, Math.PI / 2);
        cil(0.05, 0.05, 0.012, '#fff1c4', 0, 0.02, 0.492, Math.PI / 2);   /* vidrio encendido */
        lente.set(0, 0.02, 0.5);
      } else {
        /* proyector moderno: caja delgada azul marino, franja turquesa y lente de vidrio */
        caja(0.54, 0.15, 0.42, '#0d1526', 0, 0, 0);
        caja(0.545, 0.012, 0.425, '#38e6d4', 0, -0.07, 0);
        caja(0.3, 0.008, 0.26, '#16233a', -0.06, 0.078, -0.02);
        for (var j = 0; j < 6; j++) caja(0.012, 0.09, 0.004, '#05080f', -0.22 + j * 0.03, 0, 0.212);
        cil(0.09, 0.09, 0.03, '#38e6d4', 0.12, 0, 0.215, Math.PI / 2);
        cil(0.075, 0.075, 0.06, '#060a12', 0.12, 0, 0.24, Math.PI / 2);
        cil(0.058, 0.058, 0.01, '#c9fbf5', 0.12, 0, 0.272, Math.PI / 2);
        caja(0.02, 0.02, 0.004, '#d9b24c', 0.23, 0.04, 0.212);           /* luz de encendido (dorada) */
        lente.set(0.12, 0, 0.28);
      }
      return { soporte: soporte, cabeza: cabeza, carretes: carretes, lente: lente, dig: dig, varillas: null };
    }
    function medirProyector(centro, n) {
      var d = Math.max(2.2, Math.min(5, paredFrente(new THREE.Vector3().copy(centro).addScaledVector(n, 0.15), n, 9) * 0.55));
      return { d: d, techo: techoSobre(centro.x + n.x * d, centro.y, centro.z + n.z * d) };
    }
    /* RAYOS POR ADELANTADO: medir el piso bajo cada obra y el techo de cada proyector cuesta un rayo contra
       TODO el edificio (varias decenas de ms en equipos modestos). Antes se medía al caminar, la primera vez
       que una obra encendía su haz o su proyector, y eso daba tirones de 35–45 ms («Escena viva.revisar»).
       Ahora se mide todo mientras está la pantalla de carga, unas pocas obras por turno; lo que quede pendiente
       (si la carga ya se abrió) se mide en ratos libres, nunca en medio del recorrido. */
    var precalculo = null;
    function precalcular() {
      if (precalculo) return;
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      /* espera al edificio y a que todas las obras tengan ya su lugar (A-Frame les pone la posición al "cargar") */
      if (!o3 || !Museo.obras || !Museo.obras.length || Museo.obras.some(function (el) { return !el.hasLoaded; })) { setTimeout(precalcular, 400); return; }
      precalculo = Museo.obras.slice();
      try { vigasY(); } catch (e) {}
      var P = new THREE.Vector3(), N = new THREE.Vector3();
      var enCarga = function () { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); };
      (function lote(limite) {
        var t0 = performance.now();
        while (precalculo.length && performance.now() - t0 < (limite && limite.timeRemaining ? Math.max(4, limite.timeRemaining() - 1) : (enCarga() ? 40 : 6))) {
          var el = precalculo.shift();
          if (!el || !el.object3D || !el.__obra) continue;
          try {
            el.object3D.updateWorldMatrix(true, false);
            el.object3D.getWorldPosition(P); normalObra(el, N);
            if (el.__piso === undefined) { var py = pisoBajo(P.x + N.x * 0.9, P.y, P.z + N.z * 0.9); el.__piso = py == null ? false : py; }
            if (!el.__proyMed && esVideo(el.__obra.item)) el.__proyMed = medirProyector(P.clone(), N.clone());
          } catch (e) {}
        }
        if (!precalculo.length) { if (S3D.DEPURAR) console.info('[Sala 3D] Rayos de la escena viva medidos de antemano'); return; }
        if (enCarga() || !window.requestIdleCallback) setTimeout(lote, enCarga() ? 0 : 200);
        else requestIdleCallback(lote, { timeout: 3000 });
      })();
    }
    function colocarProyector(c) {
      var el = c.el, l = c.partes.lienzo; l.updateWorldMatrix(true, false);
      var n = normalObra(el, new THREE.Vector3()), centro = l.getWorldPosition(new THREE.Vector3());
      var med = el.__proyMed || medirProyector(centro, n);    /* medido de antemano mientras estaba el tren de carga */
      el.__proyMed = med;
      var d = med.d;
      var bx = centro.x + n.x * d, bz = centro.z + n.z * d;
      var techo = med.techo, vig = vigasY();
      /* "casi a la altura de las vigas, un poco más abajo" */
      var arriba = vig != null && (techo == null || vig < techo) ? vig : techo;
      if (arriba == null) arriba = centro.y + 2.6;
      var y = Math.max(centro.y + 0.5, arriba - (digital() ? 0.4 : 0.72));
      var p = armarProyector(digital());
      p.soporte.position.set(bx, y, bz);
      p.soporte.rotation.y = Math.atan2(-n.x, -n.z);
      p.cabeza.rotation.x = Math.atan2(y - centro.y, d) * 0.92;
      /* varillas de las que cuelga, hasta las vigas o el techo */
      var largo = Math.max(0.25, (techo != null ? Math.min(techo, arriba + 0.05) : arriba) - y);
      var matV = matB(digital() ? '#1b2a44' : '#3a2a18');
      [-1, 1].forEach(function (s) {
        var v = sinRayo(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, largo, 8), matV));
        v.position.set(s * (digital() ? 0.2 : 0.21), largo / 2, 0); p.soporte.add(v);
      });
      var placa = sinRayo(new THREE.Mesh(new THREE.BoxGeometry(digital() ? 0.5 : 0.52, 0.02, 0.12), matB(digital() ? '#d9b24c' : '#a9762f')));
      placa.position.set(0, largo, 0); p.soporte.add(placa);
      var yugo = sinRayo(new THREE.Mesh(new THREE.BoxGeometry(digital() ? 0.44 : 0.46, 0.025, 0.04), matV));
      yugo.position.set(0, 0.0, 0); p.soporte.add(yugo);
      raiz.add(p.soporte);
      p.comp = c; p.giro = 0;
      return p;
    }
    function crearHazProy() {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(5 * 3), 3));
      var col = new Float32Array(5 * 4); for (var i = 0; i < 5; i++) { col[i * 4] = col[i * 4 + 1] = col[i * 4 + 2] = 1; col[i * 4 + 3] = i === 0 ? 0.9 : 0.12; }
      g.setAttribute('color', new THREE.BufferAttribute(col, 4));
      g.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 1]);
      var mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
      var m = sinRayo(new THREE.Mesh(g, mat)); m.frustumCulled = false; m.renderOrder = 6;
      var foco = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: tex('mancha'), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })));
      foco.renderOrder = 6; foco.scale.set(0.34, 0.34, 1);
      raiz.add(m); raiz.add(foco);
      haz = { malla: m, foco: foco, p: null, op: 0 };
    }
    function apuntarHaz(p) {
      var l = p.comp.partes.lienzo; l.updateWorldMatrix(true, false); p.cabeza.updateWorldMatrix(true, false);
      var o = p.cabeza.localToWorld(V1.copy(p.lente)), pos = haz.malla.geometry.attributes.position;
      pos.setXYZ(0, o.x, o.y, o.z);
      [[-0.5, 0.5], [0.5, 0.5], [0.5, -0.5], [-0.5, -0.5]].forEach(function (e, k) { var w = l.localToWorld(V3.set(e[0], e[1], 0.01)); pos.setXYZ(k + 1, w.x, w.y, w.z); });
      pos.needsUpdate = true; haz.malla.geometry.computeBoundingSphere();
      haz.foco.position.copy(o);
    }
    function quitarProyectores() {
      proyectores.forEach(function (p) {
        p.soporte.traverse(function (o) { if (o.isMesh) { o.geometry.dispose(); (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mt) { mt.dispose(); }); } });
        if (p.soporte.parent) p.soporte.parent.remove(p.soporte);
        if (p.comp) p.comp.__proyector = null;
      });
      proyectores = [];
      if (haz) haz.p = null;
    }
    function revisarProyector(comps) {
      if (!adornos() || CONFIG.proyector === false) { if (proyectores.length) quitarProyectores(); if (haz) haz.p = null; return; }
      var mejor = null, dMin = 9.5;
      for (var i = 0; i < comps.length; i++) {
        var c = comps[i];
        if (!c.partes || c.dist == null || !esVideo(c.el.__obra.item)) continue;
        if (!c.__proyector && c.dist < 24) { try { c.__proyector = colocarProyector(c); proyectores.push(c.__proyector); } catch (e) { c.__proyector = false; } }
        if (c.__proyector) c.__proyector.soporte.visible = c.el.object3D.visible && c.dist < 30;
        if (c.__proyector && c.dist < dMin && c.el.object3D.visible) { dMin = c.dist; mejor = c.__proyector; }
      }
      if (!mejor) { if (haz) haz.p = null; return; }
      if (!haz) crearHazProy();
      if (haz.p !== mejor) { haz.p = mejor; apuntarHaz(mejor); }
    }
    function pasoProyector(cam, dt) {
      if (!haz) return false;
      var p = haz.p, meta = p ? 1 - Math.max(0, p.comp.dist - 7) / 2.5 : 0;
      haz.op += (meta - haz.op) * 0.08;
      var titila = quieto() ? 1 : 0.88 + 0.12 * Math.sin(ahora() * 23) * Math.sin(ahora() * 7.3);
      var col = digital() ? '#7ff3e6' : '#fff1d2';
      haz.malla.material.opacity = haz.op * (digital() ? 0.16 : 0.2) * titila; haz.malla.material.color.set(col);
      haz.foco.material.opacity = haz.op * 0.85 * titila; haz.foco.material.color.set(col);
      haz.malla.visible = haz.foco.visible = haz.op > 0.01;
      if (haz.foco.visible) haz.foco.quaternion.copy(cam.getWorldQuaternion(Q1));
      /* los carretes giran mientras proyecta */
      if (p && p.carretes.length && haz.op > 0.05 && !quieto()) p.carretes.forEach(function (g, i) { g.rotation.x += (dt || 16) / 1000 * (i ? -2.2 : 2.2) * haz.op; });
      return false;
    }

    /* ======================================================================
       14. VIDA AFUERA: mariposas (mañana y día), pájaros (atardecer), luciérnagas (noche)
       ====================================================================== */
    var afuera = null;
    function crearAfuera() {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return;
      var caja = new THREE.Box3().setFromObject(o3);
      if (caja.isEmpty()) return;
      var cx = (caja.min.x + caja.max.x) / 2, cz = (caja.min.z + caja.max.z) / 2, rad = Math.hypot(caja.max.x - caja.min.x, caja.max.z - caja.min.z) / 2;   /* la diagonal: nunca pasan por dentro de una esquina */
      var piso = caja.min.y;
      function bandada(nombre, n, tam, alto, vel, lejos) {
        var mat = new THREE.MeshBasicMaterial({ map: tex(nombre), transparent: true, alphaTest: 0.35, side: THREE.DoubleSide, toneMapped: false });
        var im = sinRayo(new THREE.InstancedMesh(new THREE.PlaneGeometry(tam, tam * (nombre === 'pajaro' ? 0.38 : 0.75)), mat, n));
        im.frustumCulled = false; raiz.add(im);
        var datos = [];
        for (var i = 0; i < n; i++) datos.push({ r: rad + lejos[0] + Math.random() * (lejos[1] - lejos[0]), a: Math.random() * 6.283, v: (vel * (0.7 + Math.random() * 0.6)) * (Math.random() < 0.5 ? -1 : 1), y: piso + alto[0] + Math.random() * (alto[1] - alto[0]), f: Math.random() * 6.283, o: Math.random() * 6.283 });
        return { im: im, datos: datos, tipo: nombre };
      }
      var poco = ESTA_TACTIL;
      afuera = { cx: cx, cz: cz, mariposas: bandada('mariposa', poco ? 6 : 12, 0.32, [1.2, 5], 0.05, [3, 16]), pajaros: bandada('pajaro', poco ? 4 : 7, 0.9, [9, 18], 0.07, [10, 40]), luces: null };
      var n = poco ? 26 : 50, pos = new Float32Array(n * 3), fase = new Float32Array(n);
      for (var i = 0; i < n; i++) { var a = Math.random() * 6.283, r = rad + 2 + Math.random() * 22; pos[i * 3] = cx + Math.cos(a) * r; pos[i * 3 + 1] = piso + 0.4 + Math.random() * 3.5; pos[i * 3 + 2] = cz + Math.sin(a) * r; fase[i] = Math.random() * 40; }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
      var mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: { value: 0 }, uColor: { value: new THREE.Color('#d8ff7a') } },
        vertexShader: 'attribute float fase; uniform float uT; varying float vA;\nvoid main(){ vec3 p = position + vec3(sin(uT * 0.4 + fase) * 0.8, sin(uT * 0.7 + fase * 1.3) * 0.35, cos(uT * 0.33 + fase) * 0.8);\n vA = smoothstep(0.55, 1.0, sin(uT * 1.1 + fase * 2.0));\n vec4 mv = modelViewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = 70.0 / -mv.z; }',
        fragmentShader: 'uniform vec3 uColor; varying float vA;\nvoid main(){ float d = length(gl_PointCoord - 0.5); if (d > 0.5) discard; gl_FragColor = vec4(uColor * pow(1.0 - d * 2.0, 2.0) * vA * 1.6, 1.0); }'
      });
      afuera.luces = sinRayo(new THREE.Points(g, mat)); afuera.luces.frustumCulled = false; raiz.add(afuera.luces);
    }
    function pasoAfuera(seg) {
      if (!afuera) return;
      var fase = Vida.fase(), ok = adornos() && CONFIG.vidaAfuera !== false && !quieto();
      var verM = ok && (fase === 'dia' || fase === 'amanecer'), verP = ok && (fase === 'atardecer' || fase === 'dia'), verL = ok && fase === 'noche';
      afuera.mariposas.im.visible = verM; afuera.pajaros.im.visible = verP; afuera.luces.visible = verL;
      if (verL) { afuera.luces.material.uniforms.uT.value = seg; afuera.luces.material.uniforms.uColor.value.set(digital() ? '#56efe0' : '#e6ff8a'); }
      [verM ? afuera.mariposas : null, verP ? afuera.pajaros : null].forEach(function (b) {
        if (!b) return;
        var esPaj = b.tipo === 'pajaro';
        b.im.material.color.set(digital() && !esPaj ? '#7ff3e6' : '#ffffff');
        for (var i = 0; i < b.datos.length; i++) {
          var d = b.datos[i], a = d.a + seg * d.v, r = d.r + Math.sin(seg * 0.2 + d.o) * 2.5;
          V1.set(afuera.cx + Math.cos(a) * r, d.y + Math.sin(seg * (esPaj ? 0.3 : 1.3) + d.f) * (esPaj ? 1.2 : 0.6), afuera.cz + Math.sin(a) * r);
          var rumbo = -a + (d.v > 0 ? 0 : Math.PI);
          Q1.setFromEuler(E1.set(esPaj ? 0 : -1.2, rumbo, 0, 'YXZ'));
          var aleteo = esPaj ? 0.75 + 0.25 * Math.abs(Math.sin(seg * 5 + d.f)) : 0.15 + 0.85 * Math.abs(Math.sin(seg * 11 + d.f));
          b.im.setMatrixAt(i, M1.compose(V1, Q1, S1.set(aleteo, 1, 1)));
        }
        b.im.instanceMatrix.needsUpdate = true;
      });
    }

    /* ======================================================================
       2. LINTERNA
       ====================================================================== */
    var capaLinterna = null, linternaOn = false;
    function linterna(si) {
      /* noviembre 2026: el RECORRIDO CON LINTERNA se quitó. Siempre queda apagado (y se borra si estaba guardado). */
      linternaOn = false; guardar('focine-linterna', '0'); html.classList.remove('mm-con-linterna');
      if (capaLinterna) { capaLinterna.remove(); capaLinterna = null; }
      return;
      linternaOn = !!si;
      guardar('focine-linterna', linternaOn ? '1' : '0');
      if (linternaOn && !capaLinterna) {
        capaLinterna = document.createElement('div'); capaLinterna.className = 'mm-linterna'; capaLinterna.setAttribute('aria-hidden', 'true');
        document.body.appendChild(capaLinterna);
        window.addEventListener('pointermove', function (e) {
          if (!linternaOn || document.pointerLockElement || ESTA_TACTIL) return;
          capaLinterna.style.setProperty('--lx', e.clientX + 'px'); capaLinterna.style.setProperty('--ly', e.clientY + 'px');
        }, { passive: true });
        document.addEventListener('pointerlockchange', function () {
          if (document.pointerLockElement && capaLinterna) { capaLinterna.style.setProperty('--lx', '50%'); capaLinterna.style.setProperty('--ly', '50%'); }
        });
      }
      html.classList.toggle('mm-con-linterna', linternaOn);
      if (typeof mostrarAviso === 'function') mostrarAviso(linternaOn ? 'Recorrido con linterna: la sala está a oscuras, descubre las obras con tu luz' : 'Se encendieron las luces de la sala', 3200, { icono: linternaOn ? 'mira' : 'estrella' });
      actividad(600);
    }

    /* ======================================================================
       12 y 13. CRÉDITOS DE "FIN" Y MARQUESINA A LA SIGUIENTE SALA
       ====================================================================== */
    function siguienteSala() {
      var d = datosMuseo(), salas = (d.salas || []).slice().sort(function (a, b) { return a.id - b.id; }), act = salaId();
      for (var i = 0; i < salas.length; i++) if (salas[i].id > act && (salas[i].elementos || []).length) return salas[i];
      return null;
    }
    function irASala(s) {
      var url = 'sala-3d.html?sala=' + s.id;
      if (window.FocineTransicion && window.FocineTransicion.ir) { try { window.FocineTransicion.ir(url); return; } catch (e) {} }
      window.location.href = url;
    }
    var creditos = null;
    /* ------------------------------------------------------------------
       CRÉDITOS DE LA SALA (como el final de una película)
       - Se abren solos al conocer todas las obras ("Fin" y "¡Muchas gracias!")
         o desde el menú › Ver créditos. Si aún faltan obras, arriba sale una
         invitación a seguir explorando con lo que falta.
       - "Con la memoria de": cada personaje en su fotograma, con su retrato, sus
         años y su labor; al tocarlo te lleva a su semblanza.
       - La Fundación con su logotipo, el equipo de trabajo y el cierre.
       - Los créditos suben solos como en el cine; se detienen al pasar el mouse,
         tocar o desplazar, y no se mueven con "pocas animaciones".
       ------------------------------------------------------------------ */
    function estilosCreditos() { /* sus estilos ahora están en assets/css/sala-3d-interfaz.css */ }
    /* data.js → sala.muroNombres (solo la sala que lo tenga, p. ej. la 3): las personas de las comunidades
       y su propio equipo de trabajo salen en SUS créditos; las demás salas quedan igual */
    function muroDeNombres() {
      var m = Museo.sala && Museo.sala.muroNombres;
      return m && Array.isArray(m.grupos) && m.grupos.length ? m : null;
    }
    function equipoDeTrabajo() {
      var mn = muroDeNombres();
      if (mn && Array.isArray(mn.equipo) && mn.equipo.length) {
        return mn.equipo.map(function (e) { return e && { cargo: e.cargo || e.rol, nombre: e.nombre || e.nombres, nota: e.nota }; })
          .filter(function (x) { return x && nombresDe(x).length; });
      }
      var d = datosMuseo(), l = Array.isArray(d.equipo) && d.equipo.length ? d.equipo : (CONFIG.equipo || []);
      return l.filter(function (x) { return x && nombresDe(x).length; });
    }
    /* "nombre" puede ser un texto o una lista de nombres (varias personas con el mismo cargo) */
    function nombresDe(x) {
      return (Array.isArray(x.nombre) ? x.nombre : [x.nombre]).map(function (n) { return limpiarTexto(n || '').replace(/\.\s*$/, ''); }).filter(Boolean);
    }
    var ICO_CR = {
      gracias: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2"/><path d="M24 12l3.5 7.4 8 1.1-5.8 5.6 1.4 8L24 30.3l-7.1 3.8 1.4-8-5.8-5.6 8-1.1z" fill="currentColor"/></svg>',
      explorar: '<svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="21" fill="none" stroke="currentColor" stroke-width="2"/><path d="M31.5 16.5l-4.5 11-11 4.5 4.5-11z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><circle cx="24" cy="24" r="2" fill="currentColor"/></svg>'
    };
    function abrirCreditos(desdeMenu) {
      desdeMenu = desdeMenu === true;
      if (creditos || (CONFIG.creditos === false && !desdeMenu)) return;
      if (Museo.abierto || Museo.enPortada) { if (!desdeMenu) setTimeout(abrirCreditos, 1500); return; }
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      estilosCreditos();
      var sala = Museo.sala || {}, foco = document.activeElement, quietos = quieto();
      var total = Progreso.total(), vistas = Progreso.cuantas(), completa = total > 0 && vistas >= total, faltan = Math.max(0, total - vistas);
      var conCuenta = !desdeMenu && !quietos;
      var el = function (tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; };

      creditos = el('div', 'cr' + (quietos ? '' : ' anima') + (conCuenta ? ' con-cuenta' : ''));
      creditos.setAttribute('role', 'dialog'); creditos.setAttribute('aria-modal', 'true');
      /* la sala con su propia paleta (data.js: paletaRecepcion, hoy la 3): los créditos también usan los colores de
         su modelo en el modo Antiguo — fondo vino y madera oscura, letras cantera, oro de los remates y lila */
      if (sala.paletaRecepcion && document.documentElement.getAttribute('data-mode') !== 'digital') {
        var pr0 = sala.paletaRecepcion, oroP = pr0.laton || '#e2b04a', papelP = pr0.papel || '#fbf3e0';
        creditos.classList.add('cr--sala');
        creditos.style.setProperty('--cr-papel', papelP);
        creditos.style.setProperty('--cr-tenue', 'rgba(243,236,224,.72)');
        creditos.style.setProperty('--cr-oro', oroP);
        creditos.style.setProperty('--cr-oro2', '#c99434');
        creditos.style.setProperty('--cr-linea', 'rgba(226,176,74,.24)');
        creditos.style.setProperty('--cr-tarj', 'rgba(130,99,153,.16)');
        creditos.style.setProperty('--cr-brillo', 'rgba(226,176,74,.38)');
        creditos.style.background = 'radial-gradient(120% 80% at 50% -10%,' + (pr0.terciopelo || '#6b1a1e') + ' 0%,' + (pr0.madera2 || '#2e140e') + ' 50%,#120a08 100%)';
      }
      creditos.setAttribute('aria-label', desdeMenu ? 'Créditos de la sala' : 'Fin de la sala: créditos');
      creditos.appendChild(el('span', 'cr__tira cr__tira--izq')).setAttribute('aria-hidden', 'true');
      creditos.appendChild(el('span', 'cr__tira cr__tira--der')).setAttribute('aria-hidden', 'true');
      if (conCuenta) {
        var cuenta = el('div', 'cr__cuenta'); cuenta.setAttribute('aria-hidden', 'true');
        cuenta.innerHTML = plantilla('tpl-cr-cuenta');
        creditos.appendChild(cuenta);
      }
      var cerrarX = el('button', 'cr__cerrar'); cerrarX.type = 'button'; cerrarX.setAttribute('aria-label', 'Cerrar los créditos'); cerrarX.setAttribute('data-c', 'seguir');
      cerrarX.innerHTML = plantilla('tpl-cr-cerrar');
      creditos.appendChild(cerrarX);

      /* ---- cabecera y aviso ---- */
      var cab = el('header', 'cr__cab');
      cab.appendChild(el('p', 'cr__ojo', conVerbo(limpiarTexto(datosMuseo().institucion) || 'Fundación Xilu Xahui y Fundación FADIS')));
      cab.appendChild(el('h2', 'cr__titulo', completa && !desdeMenu ? 'Fin' : 'Créditos'));
      cab.appendChild(el('p', 'cr__sala', 'Sala ' + numeroSala(sala.id) + ' · ' + (limpiarTexto(sala.nombre).replace(/\.$/, '') || 'Museo Digital de la Memoria Audiovisual')));
      var aviso = el('div', 'cr__aviso ' + (completa ? 'es-gracias' : 'es-falta'));
      aviso.setAttribute('role', 'status');
      aviso.innerHTML = completa ? ICO_CR.gracias : ICO_CR.explorar;
      var at = el('div');
      if (completa) {
        at.appendChild(el('b', null, '¡Muchas gracias por tu visita!'));
        at.appendChild(el('p', null, 'Conociste el 100 % de esta sala. Gracias por caminar con nosotros por la memoria del valle y por llevarla contigo.'));
      } else {
        /* el avance en porcentaje, igual que en la barra de arriba y en el mapa (hacia abajo: 100 % solo al terminar) */
        var pct = total ? Math.floor(vistas / total * 100) : 0;
        at.appendChild(el('b', null, 'Aún te espera el ' + (100 - pct) + ' % de la sala por descubrir'));
        at.appendChild(el('p', null, 'La función todavía no termina: regresa a la sala, sigue las huellas y conoce las historias que faltan. Llevas el ' + pct + ' %.'));
        var barra = el('div', 'cr__barra'); barra.setAttribute('aria-hidden', 'true');
        var relleno = el('i'); relleno.style.width = pct + '%'; barra.appendChild(relleno); at.appendChild(barra);
      }
      aviso.appendChild(at);
      cab.appendChild(aviso);

      /* ---- rollo (la cabecera va dentro: en teléfono queda todo el alto para los créditos) ---- */
      var rollo = el('div', 'cr__rollo'); rollo.tabIndex = 0; rollo.setAttribute('aria-label', 'Créditos (puedes desplazarte)');
      rollo.appendChild(cab);
      var lista = el('div', 'cr__lista'); rollo.appendChild(lista);
      var retraso = 0, sec = function (titulo) {
        var s = el('section', 'cr__sec'); s.style.animationDelay = ((conCuenta ? 3 : 0.3) + retraso) + 's'; retraso += 0.15;
        if (titulo) s.appendChild(el('h3', 'cr__h', titulo));
        lista.appendChild(s); return s;
      };

      /* PRIMERO, las dos fundaciones, cada una con su logotipo (Xilu Xahui y FADIS), con su nombre completo */
      var s3 = sec(null), logos = el('div', 'cr__logos'); logos.setAttribute('aria-hidden', 'true');
      [['assets/images/Logo/logo_xilu.png', 'X'], ['assets/images/Logo/logo_fadis.png', 'F']].forEach(function (d) {
        var logo = el('div', 'cr__logo'), lg = new Image(); lg.alt = ''; lg.decoding = 'async';
        lg.onerror = function () { lg.remove(); logo.appendChild(el('span', null, d[1])); };
        lg.src = d[0]; logo.appendChild(lg); logos.appendChild(logo);
      });
      s3.appendChild(logos);
      var pres = el('p', 'cr__presenta es-fundaciones');
      FUNDACIONES.forEach(function (f) { pres.appendChild(el('span', null, f)); });
      pres.appendChild(el('small', null, 'Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán'));
      s3.appendChild(pres);

      /* un grupo del muro de los nombres como "cuadro" de película (sus nombres, su cuenta y su nota) */
      function bloqueGrupo(g) {
          var ns = (g && Array.isArray(g.nombres) ? g.nombres : []).map(function (n) { return limpiarTexto(n || '').trim().replace(/([^\s.]{5,})\.$/, '$1'); }).filter(Boolean);
          if (!ns.length) return null;
          var cargo = (limpiarTexto(g.etiqueta) && limpiarTexto(g.etiqueta).length <= 6 ? limpiarTexto(g.etiqueta) + ' ' : '') + limpiarTexto(g.titulo);
          var bq = el('section', 'cr__bloque' + (ns.length > 3 ? ' es-grupo' : ''));
          bq.appendChild(el('h3', 'cr__bloque-cargo', cargo));
          bq.appendChild(el('span', 'cr__bloque-orn')).setAttribute('aria-hidden', 'true');
          /* el logo del grupo, si lo trae (data.js → "logo"; hoy solo el DIF Tecámac de la sala 3) */
          if (g && g.logo) {
            var lgB = el('div', 'cr__bloque-logo'), imB = new Image();
            imB.alt = limpiarTexto(g.titulo) ? 'Logotipo de ' + limpiarTexto(g.titulo).replace(/^Autoridades del\s+/i, '') : '';
            imB.decoding = 'async';
            imB.onerror = function () { lgB.remove(); };
            imB.src = g.logo; lgB.appendChild(imB); bq.appendChild(lgB);
          }
          /* quienes traen su puesto (data.js → "cargos") van primero, en su orden, con el puesto debajo;
             después, los demás nombres */
          var cg = (g && g.cargos && typeof g.cargos === 'object') ? g.cargos : {}, conCargo = [], resto = [];
          var cargoDe = function (n) { for (var k in cg) if (limpiarTexto(k).trim() === n) return limpiarTexto(cg[k]); return ''; };
          ns.forEach(function (n) { if (cargoDe(n)) conCargo.push(n); else resto.push(n); });
          if (conCargo.length) {
            var ua = el('ul', 'cr__bloque-nombres cr__autoridades');
            conCargo.forEach(function (n) {
              var li = el('li');
              li.appendChild(el('span', 'cr__aut-nombre', n));
              li.appendChild(el('span', 'cr__aut-cargo', cargoDe(n)));
              ua.appendChild(li);
            });
            bq.appendChild(ua);
          }
          if (resto.length) {
            var ul = el('ul', 'cr__bloque-nombres' + (conCargo.length ? ' cr__tras-autoridades' : ''));
            resto.forEach(function (n) { ul.appendChild(el('li', null, n)); });
            bq.appendChild(ul);
          }
          bq.appendChild(el('p', 'cr__bloque-cuenta', ns.length + (ns.length === 1 ? ' persona' : ' personas')));
          if (limpiarTexto(g.detalle)) bq.appendChild(el('p', 'cr__nota', limpiarTexto(g.detalle)));
          return bq;
      }
      /* las personas colaboradoras de investigación (data.js: el grupo «Colaboración de investigación» del
         muro de los nombres, o el que traiga primero: true): en los créditos van SIEMPRE antes del equipo */
      function esColaboracion(g) { return !!g && (g.primero === true || /colaboraci[oó]n\s+de\s+investigaci[oó]n/i.test(limpiarTexto(g.titulo) || '')); }
      var muroC = muroDeNombres(), colab = muroC ? muroC.grupos.filter(esColaboracion) : [];

      /* Colaboración de investigación: después de los logos y ANTES del equipo de trabajo */
      colab.forEach(function (g) {
        var bqC = bloqueGrupo(g); if (!bqC) return;
        var sC = sec(null);                                   /* el cuadro ya lleva su título */
        var uC = el('div', 'cr__staff'); uC.appendChild(bqC); sC.appendChild(uC);
      });

      /* Con la memoria de */
      var pr = { personaje: 0, video: 1, cuadro: 2 };
      var gente = (Museo.obras || []).filter(function (o) { return o.__obra && esPersonaje(o.__obra.item); })
        .sort(function (a, b) { return (a.__obra.seccion || 1) - (b.__obra.seccion || 1) || (S3D.prioVisita(pr, a.__obra.tipoPunto) || 0) - (S3D.prioVisita(pr, b.__obra.tipoPunto) || 0) || a.__obra.ordenPunto - b.__obra.ordenPunto; });
      var s1 = sec('Con la memoria de');
      if (gente.length) {
        s1.appendChild(el('p', 'cr__texto', 'Las personas que abrieron su archivo, su casa y sus recuerdos para que hoy podamos conocerlos.')).style.marginBottom = '22px';
        var ul = el('ul', 'cr__memoria');
        gente.forEach(function (o) {
          var it = o.__obra.item, nombre = limpiarTexto(it.nombre || it.titulo).replace(/\.$/, '');
          var li = el('li', 'cr__persona'), b = el('button'); b.type = 'button'; b.__el = o;
          b.setAttribute('aria-label', nombre + '. Ir a su semblanza');
          var fo = el('span', 'cr__foto');
          if (it.url) { var im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.draggable = false; im.onerror = function () { im.remove(); fo.appendChild(el('em', null, nombre.charAt(0))); }; im.src = it.url; fo.appendChild(im); }
          else fo.appendChild(el('em', null, nombre.charAt(0)));
          if (Progreso.visto(it)) fo.appendChild(el('span', 'cr__visto', 'VISTA'));
          b.appendChild(fo);
          b.appendChild(el('span', 'cr__nombre', nombre));
          if (limpiarTexto(it.vida || it.anio)) b.appendChild(el('span', 'cr__vida', limpiarTexto(it.vida || it.anio)));
          if (limpiarTexto(it.rol)) b.appendChild(el('span', 'cr__rol', limpiarTexto(it.rol)));
          if (limpiarTexto(it.grupo)) b.appendChild(el('span', 'cr__grupo', limpiarTexto(it.grupo)));
          li.appendChild(b); ul.appendChild(li);
        });
        s1.appendChild(ul);
      } else s1.appendChild(el('p', 'cr__grande', 'Las familias del valle'));

      /* Las personas de las comunidades (data.js: sala.muroNombres): cada comunidad es un "cuadro" de película */
      var muro = muroDeNombres();
      if (muro) {
        var sM = sec(limpiarTexto(muro.titulo) || 'Personas participantes');
        if (limpiarTexto(muro.texto)) sM.appendChild(el('p', 'cr__texto', limpiarTexto(muro.texto))).style.marginBottom = '22px';
        var uM = el('div', 'cr__staff');
        muro.grupos.forEach(function (g) {
          if (esColaboracion(g)) return;                       /* ya salió primero, arriba */
          var bq = bloqueGrupo(g); if (bq) uM.appendChild(bq);
        });
        sM.appendChild(uM);
      }

      /* Personas participantes de esta sala (data.js: "participantes" en una sección; con el muro de los
         nombres ya salen arriba y en el equipo de trabajo) */
      var partic = muro ? [] : participantesSala();
      if (partic.length) {
        var sP = sec(nombreEvento(+(Museo.sala && Museo.sala.seccionCreditos)) || 'Personas participantes');
        var uP = el('ul', 'cr__equipo');
        partic.forEach(function (x) {
          var li = el('li');
          if (limpiarTexto(x.rol)) li.appendChild(el('span', 'cr__cargo', limpiarTexto(x.rol)));
          li.appendChild(el('span', 'cr__quien', limpiarTexto(x.nombre)));
          uP.appendChild(li);
        });
        sP.appendChild(uP);
      }

      /* EQUIPO DE TRABAJO: al final, justo antes de «Con el apoyo de». Como en los créditos de cine:
         una sola tarjeta y, en cada renglón, el cargo a la izquierda y sus nombres a la derecha
         (en teléfono, el cargo arriba y los nombres abajo, centrados) */
      var equipo = equipoDeTrabajo();
      if (equipo.length) {
        var s4 = sec('Equipo de trabajo');
        s4.appendChild(el('p', 'cr__texto', 'Las personas que, con su tiempo y su cariño por el valle, hicieron posible este museo.')).style.marginBottom = '22px';
        var tj = el('section', 'cr__bloque cr__equipo-cine');
        equipo.forEach(function (x) {
          var ns = nombresDe(x); if (!ns.length) return;
          var fila = el('div', 'cr__fila' + (ns.length > 4 ? ' es-larga' : ''));
          fila.appendChild(el('h3', 'cr__fila-cargo', limpiarTexto(x.cargo) || ''));
          fila.appendChild(el('span', 'cr__fila-raya')).setAttribute('aria-hidden', 'true');
          var ul = el('ul', 'cr__fila-nombres');
          ns.forEach(function (n) { ul.appendChild(el('li', null, n)); });
          fila.appendChild(ul);
          if (limpiarTexto(x.nota)) fila.appendChild(el('p', 'cr__nota', limpiarTexto(x.nota)));
          tj.appendChild(fila);
        });
        s4.appendChild(tj);
      }

      /* Con el apoyo de (data.js: sala.muroNombres.apoyo o el general) */
      var apoyoTxt = (muro && limpiarTexto(muro.apoyo)) || limpiarTexto(datosMuseo().apoyo);   /* en todas las salas */
      var sAp = sec(null);
      if (apoyoTxt) sAp.appendChild(el('p', 'cr__texto', apoyoTxt));
      /* la pleca de Cultura, Imcine y Focine, antes de «La función continúa» */
      var pleca = el('div', 'cr__pleca'), imP = new Image();
      imP.alt = 'Cultura, Instituto Mexicano de Cinematografía (Imcine) y Focine'; imP.decoding = 'async';
      imP.onerror = function () { pleca.remove(); };
      imP.src = 'assets/images/Logo/logos-cultura-imcine-focine.png'; pleca.appendChild(imP); sAp.appendChild(pleca);

      /* Cierre */
      var s5 = sec(null);
      s5.appendChild(el('p', 'cr__fin', completa ? 'Gracias por tu visita' : 'La función continúa…'));
      s5.appendChild(el('p', 'cr__texto', completa ? 'Mantener viva la memoria también es tu función.' : 'Cada obra que falta guarda una historia del valle esperando ser contada.'));
      creditos.appendChild(rollo);

      /* ---- botones ---- */
      var pie = el('div', 'cr__pie'), sig = siguienteSala();
      var boton = function (txt, cls, accion) { var b = el('button', 'cr__btn' + (cls ? ' ' + cls : ''), txt); b.type = 'button'; b.setAttribute('data-c', accion); pie.appendChild(b); return b; };
      if (completa) {
        boton('Ver mi boleto completo', 'es-oro', 'boleto');
        if (sig) { var bs = boton('', 'es-sig', 'siguiente'); bs.appendChild(el('small', null, 'Próxima función')); bs.appendChild(el('span', null, 'Sala ' + numeroSala(sig.id) + ' · ' + limpiarTexto(sig.nombre))); }
        boton('Seguir en la sala', null, 'seguir');
      } else {
        boton('Seguir explorando', 'es-oro', 'explorar');
        boton('Ver mi boleto', null, 'boleto');
      }
      creditos.appendChild(pie);

      /* ---- los créditos suben solos (como en el cine) ---- */
      var pausa = false, raf = 0, ultimo = 0, empieza = performance.now() + (conCuenta ? 6500 : 5000), acum = rollo.scrollTop;
      var parar = function () { pausa = true; };
      ['pointerdown', 'wheel', 'touchstart', 'keydown', 'focusin'].forEach(function (n) { rollo.addEventListener(n, parar, { passive: true }); });
      rollo.addEventListener('mouseenter', function () { pausa = true; });
      rollo.addEventListener('mouseleave', function () { if (!rollo.__tocado) pausa = false; });
      rollo.addEventListener('pointerdown', function () { rollo.__tocado = true; });
      function subir(t) {
        if (!creditos) return;
        raf = requestAnimationFrame(subir);
        if (quietos || pausa || t < empieza || document.hidden) { ultimo = t; acum = rollo.scrollTop; return; }
        var dt = ultimo ? Math.min(60, t - ultimo) : 16; ultimo = t;
        acum += dt * 0.028;
        rollo.scrollTop = acum;
        if (rollo.scrollTop + rollo.clientHeight >= rollo.scrollHeight - 2) cancelAnimationFrame(raf);
      }
      raf = requestAnimationFrame(subir);

      function cerrar() {
        if (!creditos) return;
        var c = creditos; creditos = null; cancelAnimationFrame(raf);
        c.classList.remove('is-visible'); setTimeout(function () { c.remove(); }, 600);
        document.removeEventListener('keydown', tecla, true);
        if (foco && foco.focus) try { foco.focus({ preventScroll: true }); } catch (e) {}
        if (completa) marquesina();
      }
      function tecla(e) {
        if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
        if (e.key === 'Tab' && creditos) {                     /* el foco se queda dentro de los créditos */
          var f = Array.prototype.filter.call(creditos.querySelectorAll('button, [tabindex="0"]'), function (x) { return x.offsetParent !== null; });
          if (!f.length) return;
          if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
        }
        e.stopPropagation();
      }
      creditos.addEventListener('click', function (e) {
        var p = e.target.closest('.cr__persona button');
        if (p && p.__el) { var dest = p.__el; cerrar(); setTimeout(function () { irAObra(dest, true); }, 350); return; }
        var b = e.target.closest('[data-c]'); if (!b) return;
        var a = b.getAttribute('data-c');
        if (a === 'boleto') { cerrar(); setTimeout(function () { Vida.boleto(); }, 350); }
        else if (a === 'siguiente' && sig) { e.preventDefault(); irASala(sig); }
        else if (a === 'explorar') {
          cerrar();
          setTimeout(function () {
            var g = typeof Guia !== 'undefined' && Guia.objetivo();
            mostrarAviso(g && g.el ? 'Sigue las huellas y las flechas flotantes: te llevan a lo que te falta por conocer.' : 'Recorre la sala y descubre las obras que te faltan.', 4500, { titulo: '¡A seguir explorando!', icono: 'huellas' });
          }, 500);
        }
        else if (a === 'seguir') cerrar();
      });
      ['mousedown', 'touchstart', 'wheel', 'contextmenu'].forEach(function (n) { creditos.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      creditos.addEventListener('keyup', function (e) { e.stopPropagation(); });
      document.addEventListener('keydown', tecla, true);
      document.body.appendChild(creditos);
      pausarJugador(true);
      var soltarJugador = function () { if (!creditos) { if (!Museo.abierto && !Museo.enPortada) pausarJugador(false); } else setTimeout(soltarJugador, 400); };
      setTimeout(soltarJugador, 600);
      requestAnimationFrame(function () { creditos && creditos.classList.add('is-visible'); });
      setTimeout(function () { var b = creditos && creditos.querySelector('.cr__btn'); if (b) b.focus({ preventScroll: true }); }, conCuenta ? 3200 : 450);
      var nombres = gente.map(function (o) { return limpiarTexto(o.__obra.item.nombre || o.__obra.item.titulo); });
      if (S3D.A11Y.audio && typeof Voz !== 'undefined') setTimeout(function () {
        if (Voz.leyendo()) return;
        Voz.anunciar((completa ? (desdeMenu ? 'Créditos. ' : 'Fin de la sala. ') + '¡Muchas gracias por tu visita! ' : 'Créditos. Llevas el ' + (total ? Math.floor(vistas / total * 100) : 0) + ' por ciento de la sala; aún hay obras por descubrir. ') +
          (nombres.length ? 'Con la memoria de ' + nombres.join(', ') + '. ' : '') +
          FUNDACIONES.join('. ') + '. ' +
          (equipo.length ? 'Equipo de trabajo: ' + equipo.map(function (x) { return (limpiarTexto(x.cargo) ? limpiarTexto(x.cargo) + ': ' : '') + nombresDe(x).join(', '); }).join('; ') + '.' : ''));
      }, conCuenta ? 3000 : 900);
    }
    var marq = null;
    function marquesina() {
      var sig = siguienteSala();
      if (!sig || marq || CONFIG.marquesina === false || leer('focine-marquesina-cerrada-' + salaId()) === '1') return;
      marq = document.createElement('div'); marq.className = 'pp-marquesina';
      marq.innerHTML = plantilla('tpl-marquesina');
      /* dic. 2026: cartel de cine con focos, miniatura del edificio y número grande de la sala */
      var numSig = numeroSala(sig.id), nomSig = limpiarTexto(sig.nombre);
      marq.querySelector('b').textContent = nomSig;
      var numEl = marq.querySelector('.pp-marquesina__num'); if (numEl) numEl.appendChild(document.createTextNode(numSig));
      var irEl = marq.querySelector('.pp-marquesina__ir'); if (irEl) irEl.setAttribute('aria-label', 'Próxima función: Sala ' + numSig + ' · ' + nomSig + '. Entrar a la sala');
      var imgSig = marq.querySelector('.pp-marquesina__cartel img');
      if (imgSig) {
        var noche = document.documentElement.getAttribute('data-mode') === 'digital';
        imgSig.onerror = function () { imgSig.remove(); };
        imgSig.src = sig.cartel || ('assets/images/salas/cartel-sala-' + sig.id + (noche ? '-noche' : '') + '.webp');
      }
      marq.querySelector('.pp-marquesina__ir').addEventListener('click', function () { irASala(sig); });
      marq.querySelector('.pp-marquesina__x').addEventListener('click', function () { guardar('focine-marquesina-cerrada-' + salaId(), '1'); marq.classList.remove('is-visible'); setTimeout(function () { marq.remove(); }, 400); });
      document.body.appendChild(marq);
      requestAnimationFrame(function () { marq.classList.add('is-visible'); });
    }

    /* ======================================================================
       15. FOTO DEL RECUERDO
       ====================================================================== */
    var tomando = false;
    function fecha() { try { return new Date().toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return new Date().toLocaleDateString(); } }
    function foto() {
      if (!CONFIG.fotoRecuerdo || tomando || !esc || !esc.renderer || !esc.camera) return;
      tomando = true;
      var dig = digital(), sala = Museo.sala || {}, src = esc.renderer.domElement, url = null;
      try { esc.renderer.render(esc.object3D, esc.camera); url = src.toDataURL('image/jpeg', 0.92); } catch (e) { url = null; }
      if (!url) { tomando = false; mostrarAviso('Este navegador no permitió tomar la foto', 3000, { icono: 'info' }); return; }
      var flash = document.createElement('div'); flash.className = 'pp-flash'; flash.setAttribute('aria-hidden', 'true'); document.body.appendChild(flash);
      setTimeout(function () { flash.remove(); }, 700);
      var img = new Image();
      img.onload = function () {
        var W = Math.min(1600, img.width), H = Math.round(W * img.height / img.width), tira = Math.round(W * 0.045), pie = Math.round(W * 0.13);
        var cv = document.createElement('canvas'); cv.width = W + tira * 2; cv.height = H + tira * 2 + pie;
        var c = cv.getContext('2d');
        c.fillStyle = dig ? '#060a14' : '#1a120a'; c.fillRect(0, 0, cv.width, cv.height);
        /* perforaciones de película */
        c.fillStyle = dig ? 'rgba(56,230,212,0.75)' : 'rgba(255,244,222,0.85)';
        var paso = tira * 1.35, ancho = tira * 0.5, alto = tira * 0.62;
        for (var x = tira * 0.6; x < cv.width - ancho; x += paso) { c.fillRect(x, tira * 0.19, ancho, alto); c.fillRect(x, cv.height - pie - tira * 0.81, ancho, alto); }
        c.save();
        if (!dig) c.filter = 'sepia(0.25) contrast(1.04)';
        c.drawImage(img, tira, tira, W, H);
        c.restore();
        /* viñeta */
        var v = c.createRadialGradient(tira + W / 2, tira + H / 2, Math.min(W, H) * 0.35, tira + W / 2, tira + H / 2, Math.max(W, H) * 0.75);
        v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = v; c.fillRect(tira, tira, W, H);
        /* pie: cédula */
        var y0 = H + tira * 2;
        c.fillStyle = dig ? '#0a1120' : '#f4ead0'; c.fillRect(0, y0, cv.width, pie);
        c.fillStyle = dig ? '#38e6d4' : '#a9762f'; c.fillRect(0, y0, cv.width, Math.max(2, W * 0.002));
        var tinta = dig ? '#e9f1f8' : '#2c2013', suave = dig ? '#7e93aa' : '#6b5539', acento = dig ? '#38e6d4' : '#a9762f';
        c.textBaseline = 'alphabetic';
        c.fillStyle = acento; c.font = '700 ' + Math.round(pie * 0.14) + 'px "Courier Prime", "Courier New", monospace';
        c.fillText(('Recuerdo de mi visita · ' + fecha()).toUpperCase(), tira, y0 + pie * 0.3);
        c.fillStyle = tinta; var fNom = Math.round(pie * 0.3), nomMuseo = 'Museo Digital de la Memoria Audiovisual'; c.font = '600 ' + fNom + 'px Fraunces, Georgia, serif';
        while (c.measureText(nomMuseo).width > W * 0.74 && fNom > 10) { fNom--; c.font = '600 ' + fNom + 'px Fraunces, Georgia, serif'; }   /* el nombre del museo es largo: que no choque con el número de sala */
        c.fillText(nomMuseo, tira, y0 + pie * 0.66);
        c.fillStyle = suave; c.font = '500 ' + Math.round(pie * 0.15) + 'px Inter, system-ui, sans-serif';
        c.fillText('Sala ' + numeroSala(sala.id) + ' · ' + limpiarTexto(sala.nombre || ''), tira, y0 + pie * 0.88);
        c.textAlign = 'right'; c.fillStyle = suave;
        c.fillText(conVerbo(limpiarTexto(datosMuseo().institucion) || 'Fundación Xilu Xahui y Fundación FADIS'), cv.width - tira, y0 + pie * 0.88);
        c.font = 'italic 600 ' + Math.round(pie * 0.5) + 'px Fraunces, Georgia, serif'; c.fillStyle = dig ? 'rgba(56,230,212,0.25)' : 'rgba(169,118,47,0.28)';
        c.fillText(numeroSala(sala.id), cv.width - tira, y0 + pie * 0.62);
        cv.toBlob(function (blob) { tomando = false; if (blob) mostrarRecuerdo(cv.toDataURL('image/jpeg', 0.9), blob); }, 'image/jpeg', 0.9);
      };
      img.onerror = function () { tomando = false; };
      img.src = url;
    }
    function mostrarRecuerdo(datos, blob) {
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      var foco = document.activeElement, caja = document.createElement('div');
      caja.className = 'pp-recuerdo'; caja.setAttribute('role', 'dialog'); caja.setAttribute('aria-modal', 'true'); caja.setAttribute('aria-label', 'Foto del recuerdo');
      caja.innerHTML = plantilla('tpl-recuerdo');
      var nombre = 'recuerdo-museo-digital-sala-' + numeroSala(salaId()) + '.jpg';
      caja.querySelector('img').src = datos;
      var a = caja.querySelector('[data-r="bajar"]'); a.href = datos; a.setAttribute('download', nombre);
      var comp = caja.querySelector('[data-r="compartir"]'), archivo = null;
      try { archivo = new File([blob], nombre, { type: 'image/jpeg' }); } catch (e) {}
      if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) comp.hidden = false;
      function cerrar() { caja.classList.remove('is-visible'); setTimeout(function () { caja.remove(); }, 400); document.removeEventListener('keydown', tecla, true); if (foco && foco.focus) try { foco.focus({ preventScroll: true }); } catch (e) {} }
      function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); } }
      caja.addEventListener('click', function (e) {
        if (e.target === caja) { cerrar(); return; }
        var b = e.target.closest('[data-r]'); if (!b) return;
        var r = b.getAttribute('data-r');
        if (r === 'cerrar') cerrar();
        else if (r === 'compartir' && archivo) navigator.share({ files: [archivo], title: 'Mi visita al Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán' }).catch(function () {});
      });
      document.addEventListener('keydown', tecla, true);
      document.body.appendChild(caja);
      requestAnimationFrame(function () { caja.classList.add('is-visible'); });
      setTimeout(function () { var b = caja.querySelector('[data-r="bajar"]'); if (b) b.focus({ preventScroll: true }); }, 300);
    }

    /* ======================================================================
       15. LA OBRA QUE SIGUE: se nota en la pared
       La obra que toca ver en el orden del recorrido (la misma a la que llevan las huellas y la
       brújula) se marca en la sala misma:
         · un MARCO DE LUZ que respira alrededor del cuadro (dorado en Antiguo, aqua en Digital);
         · una FLECHITA con «SIGUE» que flota y sube y baja encima del cuadro.
       En maquetas y cartas solo sale la flechita, encima de la pieza. Con "menos movimiento" se queda
       quieta (sin respirar ni flotar). Se quita al abrir la ficha y cambia sola a la siguiente.
       CONFIG.marcaSiguiente = false la apaga.
       ====================================================================== */
    var marca = null;
    function texMarca(nombre) {
      if (TX[nombre]) return TX[nombre];
      var t;
      if (nombre === 'marcaHalo') t = lienzo(256, 256, function (c, w, h) {
        /* marco suave: brillo por fuera que se desvanece; el centro vacío (ahí va el cuadro) */
        var pasos = 18;
        for (var i = 0; i < pasos; i++) {
          var k = i / (pasos - 1), m = 6 + k * 34;
          c.strokeStyle = 'rgba(255,255,255,' + (0.11 * (1 - k) + 0.01) + ')'; c.lineWidth = 6;
          c.beginPath(); if (c.roundRect) c.roundRect(m, m, w - 2 * m, h - 2 * m, 18); else c.rect(m, m, w - 2 * m, h - 2 * m); c.stroke();
        }
        c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 5;
        c.beginPath(); if (c.roundRect) c.roundRect(40, 40, w - 80, h - 80, 10); else c.rect(40, 40, w - 80, h - 80); c.stroke();
      });
      else if (nombre === 'marcaPiso') t = lienzo(256, 256, function (c, w) {
        var g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,0.75)'); g.addColorStop(0.45, 'rgba(255,255,255,0.35)'); g.addColorStop(0.72, 'rgba(255,255,255,0.55)');
        g.addColorStop(0.8, 'rgba(255,255,255,0.15)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, w);
      });
      else if (nombre === 'marcaOnda') t = lienzo(256, 256, function (c, w) {
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 10; c.shadowColor = '#fff'; c.shadowBlur = 16;
        c.beginPath(); c.arc(w / 2, w / 2, w / 2 - 22, 0, Math.PI * 2); c.stroke();
      });
      else if (nombre === 'marcaMota') t = lienzo(64, 64, function (c, w) {
        var g = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,0.6)'); g.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = g; c.fillRect(0, 0, w, w);
      });
      else t = lienzo(256, 320, function (c, w) {
        /* flechita hacia abajo con «SIGUE» arriba */
        c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '800 54px Inter, system-ui, sans-serif';
        if (c.letterSpacing !== undefined) c.letterSpacing = '8px';
        c.shadowColor = 'rgba(0,0,0,0.45)'; c.shadowBlur = 10;
        c.fillText('SIGUE', w / 2 + 4, 52);
        c.beginPath(); c.moveTo(w / 2 - 78, 120); c.lineTo(w / 2, 230); c.lineTo(w / 2 + 78, 120); c.lineTo(w / 2 + 46, 120); c.lineTo(w / 2, 186); c.lineTo(w / 2 - 46, 120); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(w / 2 - 58, 196); c.lineTo(w / 2, 286); c.lineTo(w / 2 + 58, 196); c.lineTo(w / 2 + 34, 196); c.lineTo(w / 2, 248); c.lineTo(w / 2 - 34, 196); c.closePath();
        c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
      });
      TX[nombre] = t; return t;
    }
    function colorMarca() { return digital() ? '#38e6d4' : '#f2b64a'; }
    function crearMarca() {
      var base = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending };
      var halo = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial(Object.assign({ map: texMarca('marcaHalo'), color: colorMarca(), opacity: 0.7 }, base))));
      var flecha = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshBasicMaterial({ map: texMarca('marcaFlecha'), color: colorMarca(), transparent: true, depthWrite: false, toneMapped: false, opacity: 0.95 })));
      halo.renderOrder = 6; flecha.renderOrder = 8;
      var libre = new THREE.Group(); libre.add(flecha.clone());        /* para maquetas y cartas: flecha suelta en la sala */
      libre.children[0].raycast = function () {};
      /* 1. FOCO: un haz de luz que baja desde arriba sobre el cuadro, como en un museo */
      var geoFoco = new THREE.CylinderGeometry(0.06, 1, 1, 22, 1, true); geoFoco.translate(0, -0.5, 0);   /* cono abierto, punta arriba */
      var foco = sinRayo(new THREE.Mesh(geoFoco, new THREE.MeshBasicMaterial({ map: tex('haz'), color: colorMarca(), transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })));
      foco.renderOrder = 6; foco.frustumCulled = false;
      /* 2. PISO: un círculo de luz frente al cuadro y ondas que salen de él */
      var geoP = new THREE.PlaneGeometry(1, 1);
      var piso = sinRayo(new THREE.Mesh(geoP, new THREE.MeshBasicMaterial(Object.assign({ map: texMarca('marcaPiso'), color: colorMarca(), opacity: 0.6 }, base))));
      var onda = sinRayo(new THREE.Mesh(geoP, new THREE.MeshBasicMaterial(Object.assign({ map: texMarca('marcaOnda'), color: colorMarca(), opacity: 0 }, base))));
      var onda2 = sinRayo(new THREE.Mesh(geoP, onda.material.clone()));
      [piso, onda, onda2].forEach(function (m) { m.rotation.x = -Math.PI / 2; m.renderOrder = 5; m.frustumCulled = false; });
      var suelo = new THREE.Group(); suelo.add(piso); suelo.add(onda); suelo.add(onda2);
      /* 3. MOTITAS de luz que suben alrededor del marco */
      var N = 22, pos = new Float32Array(N * 3), semillas = [];
      for (var i = 0; i < N; i++) semillas.push({ x: Math.random() * 2 - 1, f: Math.random(), v: 0.18 + Math.random() * 0.22, b: Math.random() * 6.28 });
      var gm = new THREE.BufferGeometry(); gm.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var motas = sinRayo(new THREE.Points(gm, new THREE.PointsMaterial({ map: texMarca('marcaMota'), color: colorMarca(), size: 0.07, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      motas.frustumCulled = false; motas.renderOrder = 7;
      marca = { halo: halo, flecha: flecha, libre: libre, foco: foco, suelo: suelo, piso: piso, ondas: [onda, onda2], motas: motas, semillas: semillas,
                el: null, padre: null, tipo: '', y0: 0, caja: new THREE.Box3(), d: null };
    }
    function quitarMarca() {
      if (!marca) return;
      [marca.halo, marca.flecha, marca.libre, marca.foco, marca.suelo, marca.motas].forEach(function (o) { if (o.parent) o.parent.remove(o); });
      if (marca.el && marca.el.components && marca.el.components['obra-cuadro']) marca.el.components['obra-cuadro'].realceMeta = 1;   /* su lámpara vuelve a lo normal */
      marca.el = null; marca.padre = null; marca.tipo = '';
    }
    function objetivoActual() {
      if (Museo.rumbo) return Museo.rumbo;
      try { var g = Guia && Guia.objetivo && Guia.objetivo(); return g ? g.el : null; } catch (e) { return null; }
    }
    function revisarMarca() {
      if (CONFIG.marcaSiguiente === false || !activo()) { quitarMarca(); return; }
      var el = objetivoActual();
      if (!el || Museo.enPortada) { quitarMarca(); return; }
      if (!marca) crearMarca();
      var cp = el.components && el.components['obra-cuadro'], p = cp && cp.partes;
      var tipo = p && p.dim && p.cuerpo ? 'cuadro' : 'libre';
      if (marca.el === el && marca.tipo === tipo && (tipo === 'libre' || marca.padre === p.cuerpo)) return;
      quitarMarca();
      marca.el = el; marca.tipo = tipo;
      [marca.halo.material, marca.flecha.material, marca.libre.children[0].material, marca.foco.material, marca.piso.material, marca.ondas[0].material, marca.ondas[1].material, marca.motas.material]
        .forEach(function (m) { m.color.set(colorMarca()); });
      if (tipo === 'cuadro') {
        var d = p.dim;
        marca.halo.scale.set(d.ancho + 0.42, d.alto + 0.42, 1); marca.halo.position.set(0, 0, 0.016);
        marca.y0 = Math.max(d.alto / 2 + 0.34, (+d.lampY || 0) + 0.42);   /* por encima de la lámpara del cuadro, sin taparla */
        marca.flecha.position.set(0, marca.y0, 0.14);
        p.cuerpo.add(marca.halo); p.cuerpo.add(marca.flecha); marca.padre = p.cuerpo;
        marca.d = d;
        /* foco: baja desde arriba y un poco al frente, sobre el cuadro */
        var arriba = Math.max(d.alto / 2 + 1.5, (+d.lampY || 0) + 1.1);
        marca.foco.position.set(0, arriba, 0.55);
        var dir = V2.set(0, -arriba, -0.5).normalize();
        marca.foco.quaternion.setFromUnitVectors(ABAJO, dir);
        marca.foco.scale.set(d.ancho * 0.75 + 0.2, Math.hypot(arriba, 0.5) * 1.05, d.alto * 0.55 + 0.2);
        p.cuerpo.add(marca.foco);
        /* motitas alrededor del marco */
        p.cuerpo.add(marca.motas);
        /* círculo en el piso, frente al cuadro (el piso se midió de antemano mientras cargaba la sala) */
        el.object3D.updateWorldMatrix(true, false);
        var n = normalObra(el, NRM), w = el.object3D.getWorldPosition(V1);
        var py = typeof el.__piso === 'number' ? el.__piso : pisoBajo(w.x + n.x * 1.1, w.y, w.z + n.z * 1.1);
        /* no sobre una vitrina o mueble: muy por encima de donde caminas, se usa tu piso */
        var jug = document.getElementById('player'), cam0 = jug && jug.getAttribute('caminante');
        var pj = cam0 && cam0.alturaSuelo != null && !isNaN(+cam0.alturaSuelo) ? +cam0.alturaSuelo : (jug ? jug.object3D.position.y - 1.6 : null);
        if (typeof py === 'number' && pj != null && py > pj + 0.35) py = pj;
        if (typeof py === 'number') {
          marca.suelo.position.set(w.x + n.x * 1.15, py + 0.014, w.z + n.z * 1.15);
          var tam = Math.max(1.1, d.ancho * 0.9);
          marca.suelo.scale.set(tam, 1, tam);
          raiz.add(marca.suelo);
        }
        cp.realceMeta = 1.7;                                             /* su lámpara, al máximo */
      } else {
        el.object3D.updateWorldMatrix(true, true);
        marca.caja.setFromObject(el.object3D);
        if (marca.caja.isEmpty()) { el.object3D.getWorldPosition(V1); marca.caja.setFromCenterAndSize(V1, V2.set(0.5, 1.5, 0.5)); }
        marca.caja.getCenter(V1);
        marca.libre.position.set(V1.x, marca.caja.max.y + 0.4, V1.z); marca.y0 = marca.libre.position.y;
        marca.libre.scale.setScalar(1.6);
        raiz.add(marca.libre); marca.padre = raiz;
      }
    }
    function pasoMarca(cam) {
      if (!marca || !marca.el) return false;
      var el = marca.el, ver = !Museo.abierto && el.object3D.visible !== false && !(el.parentNode == null && !el.__esMaqueta && !el.__esCarta);
      var dist = Infinity;
      if (ver && cam) { cam.getWorldPosition(V1); el.object3D.getWorldPosition(V2); dist = V1.distanceTo(V2); ver = dist < 26; }
      var objs = marca.tipo === 'cuadro' ? [marca.halo, marca.flecha, marca.foco, marca.suelo, marca.motas] : [marca.libre];
      objs.forEach(function (o) { o.visible = ver; });
      if (!ver) return false;
      if (marca.tipo === 'cuadro') {
        var cpM = el.components && el.components['obra-cuadro'];
        if (cpM && cpM.realceMeta < 1.7) cpM.realceMeta = 1.7;           /* la sección no le baja la lámpara mientras es la que sigue */
      }
      var q = quieto(), t = ahora();
      var resp = q ? 1 : 0.5 + 0.5 * Math.sin(t * 2.4);                 /* respira: ~2.6 s por ciclo */
      var bob = q ? 0 : Math.sin(t * 2.2) * 0.06;
      var cerca = Math.max(0, Math.min(1, (dist - 1.2) / 3));            /* muy cerca se aparta un poco para no estorbar */
      if (marca.tipo === 'cuadro') {
        /* foco que late suave, piso con ondas que salen, motitas que suben */
        marca.foco.material.opacity = (0.09 + 0.07 * resp) * (0.5 + 0.5 * cerca);
        marca.piso.material.opacity = 0.32 + 0.28 * resp;
        marca.ondas.forEach(function (o, i) {
          var k = q ? 0.5 : ((t * 0.45 + i * 0.5) % 1);
          o.scale.set(0.5 + k * 1.1, 0.5 + k * 1.1, 1);
          o.material.opacity = q ? 0.3 : 0.7 * (1 - k) * Math.min(1, k * 4);
        });
        var d = marca.d, P = marca.motas.geometry.attributes.position, arr = P.array;
        if (d) {
          for (var i = 0; i < marca.semillas.length; i++) {
            var sm = marca.semillas[i], f = q ? sm.f : (sm.f + t * sm.v * 0.25) % 1;
            arr[i * 3] = sm.x * (d.ancho / 2 + 0.18) + Math.sin(t * 1.3 + sm.b) * 0.03;
            arr[i * 3 + 1] = -d.alto / 2 - 0.1 + f * (d.alto + 0.5);
            arr[i * 3 + 2] = 0.09 + 0.05 * Math.sin(sm.b);
          }
          P.needsUpdate = true;
          marca.motas.material.opacity = 0.75 * (0.4 + 0.6 * cerca);
        }
        marca.halo.material.opacity = (0.32 + 0.48 * resp) * (0.45 + 0.55 * cerca);
        marca.flecha.position.y = marca.y0 + bob;
        marca.flecha.material.opacity = 0.55 + 0.4 * cerca;
      } else {
        marca.libre.position.y = marca.y0 + bob;
        cam.getWorldPosition(V3);
        marca.libre.rotation.set(0, Math.atan2(V3.x - marca.libre.position.x, V3.z - marca.libre.position.z), 0);   /* siempre de frente a ti */
      }
      return !q && dist < 18;                                            /* solo pide cuadros mientras se anima y está cerca */
    }

    var PASOS = {
      revelado: function (d) { return pasoRevelado(d); }, haces: function (t) { return pasoHaces(t); }, cercana: function (d, c) { return pasoCercana(d, c); },
      avivar: function (d) { return pasoAvivar(d); }, sellos: function () { return pasoSellos(); }, proyector: function (c, d) { return pasoProyector(c, d); },
      afuera: function (t) { return pasoAfuera(t); }, marca: function (c) { return pasoMarca(c); }, mariposa: function (d, c) { return pasoMariposa(d, c); }
    };
    /* ======================================================================
       16. LA MARIPOSA GUÍA
       Una mariposa monarca (de luz aqua en modo Digital) que lleva a la gente a la obra que sigue:
         · LEJOS: vuela unos pasos DELANTE de ti siguiendo el mismo camino de las huellas (rodea los
           muros, no los atraviesa). Si te detienes, te espera revoloteando; cuando caminas, avanza.
         · CERCA: se adelanta al cuadro que toca y vuela frente a él, dibujando ochos.
         · Si te quedas quieto un rato, se POSA sobre el marco y abre y cierra las alas despacio.
         · Con "menos movimiento" no vuela: se queda posada en el cuadro que sigue.
       CONFIG.mariposaGuia = false la apaga.
       ====================================================================== */
    var mari = null;
    function crearMariposa() {
      var t = tex('mariposa');
      function ala(izq) {
        var w = 0.2, h = 0.17, g = new THREE.PlaneGeometry(w, h);
        g.translate(izq ? -w / 2 : w / 2, 0, 0);                         /* la bisagra en el cuerpo */
        var uv = g.attributes.uv;
        for (var i = 0; i < uv.count; i++) uv.setX(i, izq ? uv.getX(i) * 0.5 : 0.5 + uv.getX(i) * 0.5);   /* media textura por ala */
        g.rotateX(-Math.PI / 2);                                         /* el dibujo es visto desde arriba */
        var m = sinRayo(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, toneMapped: false, depthWrite: true })));
        m.renderOrder = 9; m.frustumCulled = false;
        return m;
      }
      var grupo = new THREE.Group(), cuerpo = new THREE.Group();
      var izq = ala(true), der = ala(false);
      /* CONTORNO DE LUZ: una copia de cada ala, un poco más grande y luminosa, detrás de la de verdad */
      function alaLuz(base) {
        var m = sinRayo(new THREE.Mesh(base.geometry, new THREE.MeshBasicMaterial({ map: t, color: colorMarca(), transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
        m.scale.set(1.28, 1, 1.28); m.renderOrder = 8; m.frustumCulled = false; m.position.y = -0.004;
        return m;
      }
      var izqL = alaLuz(izq), derL = alaLuz(der);
      izq.add(izqL); der.add(derL);
      cuerpo.add(izq); cuerpo.add(der);
      cuerpo.rotation.x = -0.35;                                          /* un poco inclinada, como vuelan */
      var brillo = sinRayo(new THREE.Mesh(new THREE.PlaneGeometry(1.0, 1.0), new THREE.MeshBasicMaterial({ map: texMarca('marcaMota'), color: colorMarca(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      brillo.renderOrder = 8; brillo.frustumCulled = false;
      grupo.add(cuerpo); grupo.add(brillo);
      grupo.visible = false;
      raiz.add(grupo);
      /* ESTELA: chispitas de luz que se quedan atrás, caen un poco y se apagan (se ve por dónde va) */
      var NE = 36, pe = new Float32Array(NE * 3), ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.BufferAttribute(pe, 3));
      for (var ie = 0; ie < NE; ie++) pe[ie * 3 + 1] = -999;
      var estela = sinRayo(new THREE.Points(ge, new THREE.PointsMaterial({ map: texMarca('marcaMota'), color: colorMarca(), size: 0.09, sizeAttenuation: true, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })));
      estela.frustumCulled = false; estela.renderOrder = 8; raiz.add(estela);
      var chispas = []; for (ie = 0; ie < NE; ie++) chispas.push({ t0: -1e9, x: 0, y: -999, z: 0, vx: 0, vz: 0 });
      mari = { grupo: grupo, cuerpo: cuerpo, izq: izq, der: der, izqL: izqL, derL: derL, brillo: brillo, estela: estela, chispas: chispas, sigChispa: 0, nChispa: 0, pos: new THREE.Vector3(), meta: new THREE.Vector3(), lista: false,
               yaw: 0, ultMov: performance.now(), camAnt: new THREE.Vector3(1e9, 0, 0), posada: 0, el: null, modo: '', llego: null, compas: [] };
      /* DOS COMPAÑERAS (más chicas): solo aparecen en el cuadro, cerca de sus esquinas de arriba. Comparten
         dibujo y materiales con la guía (no pesan casi nada) */
      for (var ic = 0; ic < 2; ic++) {
        var cg = grupo.clone(true), cc = cg.children[0];
        cg.children[1].scale.setScalar(0.7);                             /* su brillo, más discreto */
        cg.visible = false; raiz.add(cg);
        mari.compas.push({ grupo: cg, cuerpo: cc, izq: cc.children[0], der: cc.children[1], pos: new THREE.Vector3(), lista: false, yaw: 0, fase: ic * 2.4 + 0.7, lado: ic ? 1 : -1 });
      }
    }
    function colorMariposa() {
      if (!mari) return;
      var d = digital();
      [mari.izq.material, mari.der.material].forEach(function (m) { m.color.set(d ? '#9ff7ee' : '#ffffff'); m.blending = d ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true; });
      mari.brillo.material.color.set(colorMarca());
      mari.izqL.material.color.set(colorMarca()); mari.derL.material.color.set(colorMarca());
      mari.estela.material.color.set(colorMarca());
      mari.modo = d ? 'd' : 'a';
    }
    /* INDICADOR EN LA ORILLA: si la mariposa queda fuera de la pantalla (detrás de ti o a un lado), una
       mariposita en la orilla apunta hacia dónde está. Al tenerla a la vista, se quita. No se toca (no estorba). */
    var indMar = null, indVis = false, VP = new THREE.Vector3();
    var indBarraT = -1e9, indBarra = 120;
    function indicadorMariposa(cam, puede) {
      if (!puede || !cam || !mari) { if (indVis) { indVis = false; indMar.classList.remove('is-visible'); } return; }
      if (!indMar) {
        indMar = document.createElement('div'); indMar.className = 'mm-mariposa-ind'; indMar.setAttribute('aria-hidden', 'true');
        indMar.innerHTML = '<i class="mm-mariposa-ind__flecha"></i><svg viewBox="0 0 24 24" width="28" height="28"><path d="M12 6.5v12M12 8c-1.6-3.2-6.8-5.2-8.6-3.3C1.6 6.6 4 11 8.6 11.4 5.2 12.3 4 15.8 6.2 17.4 8.3 18.9 11 15.4 12 12.6M12 8c1.6-3.2 6.8-5.2 8.6-3.3 1.8 1.9-.6 6.3-5.2 6.7 3.4.9 4.6 4.4 2.4 6-2.1 1.5-4.8-2-5.8-4.8" fill="currentColor" stroke="currentColor" stroke-width=".6" stroke-linejoin="round"/></svg>';
        var st = document.createElement('style');
        st.textContent = '@keyframes mmMarLate{0%,100%{box-shadow:0 4px 14px rgba(0,0,0,.35),0 0 10px currentColor}50%{box-shadow:0 4px 14px rgba(0,0,0,.35),0 0 26px currentColor}}' +
          '.mm-mariposa-ind{position:fixed;left:0;top:0;z-index:44;width:50px;height:50px;margin:-25px 0 0 -25px;animation:mmMarLate 1.6s ease-in-out infinite;border-radius:50%;display:grid;place-items:center;pointer-events:none;' +
          'background:rgba(40,22,10,.72);color:#f2a03a;border:1.5px solid rgba(242,182,74,.8);box-shadow:0 4px 14px rgba(0,0,0,.35),0 0 14px rgba(242,182,74,.35);opacity:0;transition:opacity .35s ease;will-change:transform}' +
          '.mm-mariposa-ind.is-visible{opacity:1}' +
          '.mm-mariposa-ind__flecha{position:absolute;inset:-9px;transform:rotate(var(--ang,0deg))}' +
          '.mm-mariposa-ind__flecha::before{content:"";position:absolute;left:50%;top:0;margin-left:-8px;border:8px solid transparent;border-top:0;border-bottom:11px solid rgba(242,182,74,.95)}' +
          'html[data-mode="digital"] .mm-mariposa-ind{background:rgba(6,16,34,.78);color:#7ff3e6;border-color:rgba(56,230,212,.8);box-shadow:0 4px 14px rgba(0,0,0,.35),0 0 14px rgba(56,230,212,.4)}' +
          'html[data-mode="digital"] .mm-mariposa-ind__flecha::before{border-bottom-color:rgba(56,230,212,.95)}' +
          'html.mm-cine-activo .mm-mariposa-ind{opacity:0!important}' +
          '@media (prefers-reduced-motion: reduce){.mm-mariposa-ind{animation:none}}html.a11y-anim-nada .mm-mariposa-ind{animation:none}';
        document.head.appendChild(st); document.body.appendChild(indMar);
        /* con la ficha abierta (o la portada) el dibujo se pausa: el indicador se esconde solo */
        setInterval(function () { if (indVis && (Museo.abierto || Museo.enPortada || document.hidden)) { indVis = false; indMar.classList.remove('is-visible'); } }, 250);
      }
      VP.copy(mari.pos).project(cam);
      var detras = VP.z > 1, x = VP.x, y = VP.y;
      if (detras) { x = -x; y = -y; }
      var dentro = !detras && Math.abs(x) < 0.92 && Math.abs(y) < 0.88;
      if (dentro) { if (indVis) { indVis = false; indMar.classList.remove('is-visible'); } return; }
      /* a la orilla, en la dirección de la mariposa (sin tapar la barra de arriba ni los controles de abajo) */
      if (detras && Math.abs(x) < 0.05 && Math.abs(y) < 0.05) x = 1;
      /* la orilla de la barra de arriba se mide como mucho una vez por segundo: medirla en cada cuadro obligaba al
         navegador a recalcular la página (picos de 5–15 ms en «Escena viva.mariposa») */
      var W = window.innerWidth, H = window.innerHeight, tB = performance.now();
      /* dic. 2026: y ya no en medio del cuadro: se mide en un rato libre (ahí la página ya está calculada y medir no
         cuesta nada). Al echar a andar, la barra se esconde, la página se recalcula y esta medida pagaba ~17 ms */
      if (tB - indBarraT > 1000) {
        indBarraT = tB;
        var medirBarra = function () { var barra = document.querySelector('.mm-barra'); indBarra = barra ? barra.getBoundingClientRect().bottom + 30 : 120; };
        if (window.requestIdleCallback) requestIdleCallback(medirBarra, { timeout: 500 }); else setTimeout(medirBarra, 60);
      }
      var arriba = Math.max(70, indBarra), abajo = H - 110, izq = 34, der = W - 34;
      var cxp = W / 2, cyp = (arriba + abajo) / 2, ax = x, ay = -y;
      var kx = ax ? (ax > 0 ? (der - cxp) : (cxp - izq)) / Math.abs(ax) : Infinity, ky = ay ? (ay > 0 ? (abajo - cyp) : (cyp - arriba)) / Math.abs(ay) : Infinity;
      var k = Math.min(kx, ky), px = cxp + ax * k, py = cyp + ay * k;
      /* solo se escribe si cambió (cada escritura de estilo hace trabajar al navegador) */
      var trI = 'translate(' + Math.round(px) + 'px,' + Math.round(py) + 'px)', anI = Math.round(Math.atan2(ax, -ay) * 180 / Math.PI) + 'deg';
      if (trI !== indMar.__tr) { indMar.__tr = trI; indMar.style.transform = trI; }
      if (anI !== indMar.__an) { indMar.__an = anI; indMar.style.setProperty('--ang', anI); }
      if (!indVis) { indVis = true; indMar.classList.add('is-visible'); }
    }
    var jugadorEl = null;
    function pisoJugador() {
      var j = jugadorEl && jugadorEl.isConnected ? jugadorEl : (jugadorEl = document.getElementById('player'));
      var c = j && j.components && j.components.caminante ? j.components.caminante.data : null;
      if (c && c.alturaSuelo != null && !isNaN(+c.alturaSuelo)) return +c.alturaSuelo;
      return j ? j.object3D.position.y - 1.6 : 0;
    }
    /* punto sobre el camino de las huellas a "dist" metros de la obra (el camino va de la obra hacia ti) */
    function puntoEnRuta(r, dist) {
      var p = r.pts, s = r.s, k = 1;
      while (k < p.length - 1 && s[k] < dist) k++;
      var a = p[k - 1], b = p[k], L = s[k] - s[k - 1] || 1e-6, f = Math.max(0, Math.min(1, (dist - s[k - 1]) / L));
      return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    }
    var QM = new THREE.Quaternion(), VR = new THREE.Vector3(), VN = new THREE.Vector3(), VU = new THREE.Vector3();
    function pasoMariposa(dt, cam) {
      var el = (marca && marca.el) || objetivoActual();                  /* funciona aunque la marca de luz esté apagada */
      if (CONFIG.mariposaGuia === false || !activo() || !el || !cam || Museo.abierto || Museo.enPortada || el.object3D.visible === false) {
        if (mari) { mari.grupo.visible = false; mari.estela.visible = false; mari.lista = false; mari.compas.forEach(function (c) { c.grupo.visible = false; c.lista = false; }); }
        indicadorMariposa(null, false);
        return false;
      }
      if (!mari) crearMariposa();
      if (mari.modo !== (digital() ? 'd' : 'a')) colorMariposa();
      var seg = (dt || 16) / 1000, t = ahora(), q = quieto();
      cam.getWorldPosition(V1);
      if (mari.camAnt.distanceToSquared(V1) > 0.0004) { mari.ultMov = performance.now(); mari.camAnt.copy(V1); }
      var quietoRato = performance.now() - mari.ultMov > 9000;
      /* el cuadro: centro, hacia dónde mira y su tamaño */
      var cp = el.components && el.components['obra-cuadro'], p = cp && cp.partes, d = p && p.dim;
      var objeto = d && p.cuerpo ? p.cuerpo : el.object3D;
      objeto.updateWorldMatrix(true, false);
      objeto.getWorldPosition(V2); objeto.getWorldQuaternion(QM);
      VN.set(0, 0, 1).applyQuaternion(QM); VN.y = 0; if (VN.lengthSq() < 1e-6) VN.set(0, 0, 1); VN.normalize();
      VR.set(-VN.z, 0, VN.x);                                             /* a lo ancho del cuadro */
      var ancho = d ? d.ancho : 0.8, alto = d ? d.alto : 0.8;
      if (!d) {                                                           /* maqueta o carta: encima de la pieza */
        if (marca && marca.el === el && marca.caja && !marca.caja.isEmpty()) { marca.caja.getCenter(V2); V2.y = marca.caja.max.y; alto = 0.4; }
      }
      var dCuadro = Math.hypot(V2.x - V1.x, V2.z - V1.z);
      var ruta = typeof S3D.Huellas !== 'undefined' && S3D.Huellas.ruta ? S3D.Huellas.ruta() : null;
      /* SE QUEDA EN EL CUADRO: al llegar (a menos de 5 m) ya no vuelve a guiarte hasta que te alejes de verdad
         (más de 9 m) o cambie la obra que sigue. Si te acercas a menos de 2.5 m, se posa en el marco y se queda quieta */
      if (mari.llego !== el && dCuadro < 5) mari.llego = el;
      if (mari.llego === el && dCuadro > 9) mari.llego = null;
      var enCuadro = mari.llego === el;
      var piso = pisoJugador(), posar = q || (quietoRato && dCuadro < 7) || (enCuadro && dCuadro < 2.5), modoVuelo;
      if (posar) {
        /* posada sobre el borde de arriba del marco */
        modoVuelo = 'posada';
        mari.meta.copy(V2).addScaledVector(VN, d ? 0.07 : 0); mari.meta.y = V2.y + (d ? alto / 2 + 0.06 : 0.12);
      } else if (!enCuadro && ruta && ruta.L > 4.2 && dCuadro > 4) {
        /* lejos: unos pasos delante de ti, sobre el camino de las huellas */
        modoVuelo = 'guia';
        var pt = puntoEnRuta(ruta, Math.max(0, ruta.L - 2.6)), pt2 = puntoEnRuta(ruta, Math.max(0, ruta.L - 3.4));
        /* SIN ESTORBAR: un poco arriba de la vista y hacia un lado del camino (no en el centro de lo que miras) */
        var rx = pt2[0] - pt[0], rz = pt2[1] - pt[1], rl = Math.hypot(rx, rz) || 1, ladoX = -rz / rl, ladoZ = rx / rl;
        mari.meta.set(pt[0] + ladoX * 0.55 + Math.sin(t * 1.3) * 0.2, piso + 1.95 + Math.sin(t * 2.1) * 0.12, pt[1] + ladoZ * 0.55 + Math.cos(t * 1.1) * 0.2);
      } else {
        /* cerca: frente al cuadro, dibujando ochos */
        modoVuelo = 'cuadro';
        var o8 = Math.sin(t * 0.9), o8b = Math.sin(t * 1.8);
        mari.meta.copy(V2).addScaledVector(VN, 0.45 + 0.12 * Math.sin(t * 0.7)).addScaledVector(VR, o8 * Math.min(0.55, ancho * 0.55));
        mari.meta.y = V2.y + o8b * Math.min(0.25, alto * 0.3) + 0.05;
      }
      /* si su meta queda casi en tu cara, se aparta (nunca tapa la vista) */
      var dCam = mari.meta.distanceTo(V1);
      if (modoVuelo === 'guia' && dCam < 1.3) {                          /* (solo mientras guía: en el cuadro se queda en su lugar) */ VU.copy(mari.meta).sub(V1); if (VU.lengthSq() < 1e-6) VU.set(0, 1, 0); VU.normalize(); mari.meta.copy(V1).addScaledVector(VU, 1.3); mari.meta.y = Math.max(mari.meta.y, V1.y + 0.35); }
      if (!mari.lista || mari.el !== el && q) { mari.pos.copy(mari.meta); mari.lista = true; }   /* primera vez (o sin movimiento): aparece ahí */
      mari.el = el;
      /* vuelo suave hacia su meta (más rápido si quedó lejos) */
      var lejos = mari.pos.distanceTo(mari.meta), k = q ? 1 : 1 - Math.exp(-seg * (lejos > 6 ? 3.2 : modoVuelo === 'posada' ? 2.4 : 1.8));
      VU.copy(mari.pos);
      mari.pos.lerp(mari.meta, k);
      if (!q && modoVuelo !== 'posada') mari.pos.y += Math.sin(t * 9) * 0.006;   /* el vaivén del aleteo */
      mari.grupo.position.copy(mari.pos);
      /* hacia dónde mira: a donde va; posada, de frente a ti */
      var dx = mari.pos.x - VU.x, dz = mari.pos.z - VU.z;
      var yawMeta = modoVuelo === 'posada' ? Math.atan2(V1.x - mari.pos.x, V1.z - mari.pos.z) : (Math.abs(dx) + Math.abs(dz) > 1e-4 ? Math.atan2(dx, dz) : mari.yaw);
      var dy = yawMeta - mari.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      mari.yaw += dy * Math.min(1, seg * 5);
      mari.grupo.rotation.set(0, mari.yaw + Math.PI, 0);                  /* la cabeza del dibujo apunta hacia -z */
      /* aleteo: rápido al volar; posada, abre y cierra despacio */
      var aleteo = q ? 0.35 : modoVuelo === 'posada' && lejos < 0.08 ? 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7)) : 0.2 + 1.05 * (0.5 + 0.5 * Math.sin(t * 17));
      mari.izq.rotation.z = -aleteo; mari.der.rotation.z = aleteo;          /* las alas suben (en V) */
      mari.cuerpo.rotation.x = modoVuelo === 'posada' && lejos < 0.08 ? -0.05 : -0.35;
      /* brillo suave detrás (que se encuentre en lo oscuro), siempre de frente a la cámara */
      mari.brillo.quaternion.copy(cam.getWorldQuaternion(QM));
      var late = q ? 1 : 0.5 + 0.5 * Math.sin(t * 3.2);
      mari.brillo.material.opacity = (digital() ? 0.55 : 0.42) + 0.3 * late;
      mari.izqL.material.opacity = mari.derL.material.opacity = 0.6 + 0.35 * late;
      var dist = V1.distanceTo(mari.pos);
      mari.grupo.visible = dist < 40;
      /* estela de chispitas */
      var vuela = !q && modoVuelo !== 'posada';
      mari.estela.visible = mari.grupo.visible;
      var ahoraMs = performance.now(), arrE = mari.estela.geometry.attributes.position.array, cambioE = false;
      if (vuela && ahoraMs > mari.sigChispa) {
        mari.sigChispa = ahoraMs + 70;
        var ch = mari.chispas[mari.nChispa++ % mari.chispas.length];
        ch.t0 = ahoraMs; ch.x = mari.pos.x + (Math.random() - 0.5) * 0.12; ch.y = mari.pos.y - 0.03; ch.z = mari.pos.z + (Math.random() - 0.5) * 0.12;
        ch.vx = (Math.random() - 0.5) * 0.12; ch.vz = (Math.random() - 0.5) * 0.12;
      }
      for (var ic = 0; ic < mari.chispas.length; ic++) {
        var cc = mari.chispas[ic], vida = (ahoraMs - cc.t0) / 1300;
        if (vida >= 1 || vida < 0) { if (arrE[ic * 3 + 1] !== -999) { arrE[ic * 3 + 1] = -999; cambioE = true; } continue; }
        arrE[ic * 3] = cc.x + cc.vx * vida; arrE[ic * 3 + 1] = cc.y - 0.35 * vida * vida; arrE[ic * 3 + 2] = cc.z + cc.vz * vida; cambioE = true;
      }
      if (cambioE) mari.estela.geometry.attributes.position.needsUpdate = true;
      mari.estela.material.opacity = 0.95;
      indicadorMariposa(cam, mari.grupo.visible);
      /* compañeras: solo en un cuadro (no en maquetas), cuando la guía ya llegó */
      var conCompas = mari.grupo.visible && enCuadro && !!d && modoVuelo !== 'guia';
      mari.compas.forEach(function (c) {
        c.grupo.visible = conCompas;
        if (!conCompas) { c.lista = false; return; }
        var esquina = ancho / 2 + 0.1, posC = posar;
        VU.copy(V2).addScaledVector(VR, c.lado * esquina);
        if (posC) { VU.addScaledVector(VN, 0.06); VU.y = V2.y + alto / 2 + 0.05; }   /* posada en su esquina de arriba */
        else {
          var a = t * 1.1 + c.fase;
          VU.addScaledVector(VR, Math.cos(a) * 0.22).addScaledVector(VN, 0.25 + 0.12 * Math.sin(a * 1.3));
          VU.y = V2.y + alto / 2 - 0.05 + Math.sin(a) * 0.18;
        }
        if (!c.lista || q) { c.pos.copy(VU); c.lista = true; }
        var ax0 = c.pos.x, az0 = c.pos.z;
        c.pos.lerp(VU, q ? 1 : 1 - Math.exp(-seg * 2.2));
        c.grupo.position.copy(c.pos);
        var cdx = c.pos.x - ax0, cdz = c.pos.z - az0, cerca2 = c.pos.distanceTo(VU) < 0.06;
        var yawM = posC && cerca2 ? Math.atan2(V1.x - c.pos.x, V1.z - c.pos.z) : (Math.abs(cdx) + Math.abs(cdz) > 1e-4 ? Math.atan2(cdx, cdz) : c.yaw);
        var dyc = Math.atan2(Math.sin(yawM - c.yaw), Math.cos(yawM - c.yaw)); c.yaw += dyc * Math.min(1, seg * 5);
        c.grupo.rotation.set(0, c.yaw + Math.PI, 0);
        var alc = q ? 0.35 : posC && cerca2 ? 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 1.5 + c.fase)) : 0.2 + 1.0 * (0.5 + 0.5 * Math.sin(t * 15 + c.fase * 3));
        c.izq.rotation.z = -alc; c.der.rotation.z = alc;
        c.cuerpo.rotation.x = posC && cerca2 ? -0.05 : -0.35;
        c.grupo.children[1].quaternion.copy(mari.brillo.quaternion);
        c.grupo.scale.setScalar(1.05);
      });
      mari.grupo.scale.setScalar(1.6 * (dist > 10 ? 1 + Math.min(0.6, (dist - 10) * 0.04) : 1));   /* grande (≈65 cm de ala a ala) y de lejos un poco más */
      /* volando y cerca pide cuadros fluidos; posada no hace falta (el teléfono descansa) */
      return mari.grupo.visible && !q && modoVuelo !== 'posada' && dist < 30;
    }

    /* ======================================================================
       ARRANQUE Y CICLO
       ====================================================================== */
    function iniciar(escena) {
      if (esc) return;
      esc = escena; raiz = escena.object3D;
      if (leer('focine-linterna') === '1') setTimeout(function () { linterna(true); }, 1500);
      var hacer = function () { setTimeout(function () { try { crearAfuera(); } catch (e) { console.warn('[Sala 3D] Vida afuera no disponible:', e); } }, 2500); };
      var col = escena.systems && escena.systems.colisiones;
      if (col && col.listo) hacer(); else escena.addEventListener('colisiones-listas', hacer, { once: true });
      setTimeout(precalcular, 0);
      /* si la sala ya estaba completa, la marquesina aparece al entrar */
      var revisarCompleta = function () { if (Progreso.total() && Progreso.cuantas() >= Progreso.total()) setTimeout(marquesina, 2500); };
      var esperarEntrada = setInterval(function () { if (!Museo.enPortada && Museo.obras.length) { clearInterval(esperarEntrada); revisarCompleta(); } }, 1000);
    }
    return {
      /* al entrar a una sección: las motas de los haces se ven más durante unos segundos */
      polvoEntrada: function () { if (CONFIG.polvoSeccion !== false) polvoT0 = performance.now(); },
      /* cada cuadro que se arma */
      preparar: function (el, partes) { try { if (activo()) prepararRevelado(el, partes); } catch (e) {} },
      /* ~3 veces por segundo, con las distancias ya medidas */
      revisar: function (comps) {
        if (!esc || !activo()) return;
        try { revisarRevelado(comps); revisarHaces(comps); revisarCercana(comps); revisarSellos(comps); revisarProyector(comps); } catch (e) { console.warn('[Sala 3D] Efecto no disponible:', e); }
        try { revisarMarca(); } catch (e) { if (S3D.DEPURAR) console.warn('[Sala 3D] Marca de la obra que sigue:', e); }
      },
      _perf: PASOS,
      /* cada cuadro de pantalla: solo lo que esté activo */
      cuadro: function (dt, cam) {
        if (!esc) { var s = document.querySelector('a-scene'); if (s && s.renderer) iniciar(s); return false; }
        if (!activo() || !cam) return false;
        var seg = ahora(), anim = false;
        try {
          /* por medio de PASOS: la terminal de rendimiento (?rendimiento) mide cada uno por separado */
          if (PASOS.revelado(dt || 16)) anim = true;
          PASOS.haces(seg);
          if (PASOS.cercana(dt || 16, cam)) anim = true;
          if (PASOS.avivar(dt || 16)) anim = true;
          if (PASOS.sellos()) anim = true;
          PASOS.proyector(cam, dt);
          PASOS.afuera(seg);
          if (PASOS.marca(cam)) anim = true;
          if (PASOS.mariposa(dt, cam)) anim = true;
        } catch (e) {}
        return anim;
      },
      modo: function () {
        uDigital.value = digital() ? 1 : 0;
        if (sellos) { sellos.material.map = tex(digital() ? 'neon' : 'lacre'); sellos.material.needsUpdate = true; }
        haces.forEach(function (h) { h.cono.material.color.set(colorLuz()); h.charco.material.color.set(colorLuz()); });
        if (marca) { marca.el = null; revisarMarca(); }   /* la marca de la obra que sigue toma el color del modo nuevo */
        if (mari) colorMariposa();
        quitarProyectores();                     /* se vuelven a colgar con el diseño del modo nuevo */
        if (cercana) { var c = cercana; cercana = null; revisarCercana([c]); }
      },
      vista: function (item) {
        var i = Museo.obras.findIndex(function (el) { return el.__obra && el.__obra.item === item; });
        var c = i >= 0 && Museo.obras[i].components['obra-cuadro'];
        if (c && c.partes && !quieto()) golpes.push({ i: i, c: c, t: 0 });
        firmaSellos = '';
      },
      completa: function () {
        setTimeout(function () {
          /* con carta de despedida en su recepción: esa carta es lo último y también cuenta, así que la sala se completa
             al leerla (y los créditos ya salen al cerrarla); si aún no se lee, se invita a ella */
          if (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.hay('cierre')) { if (!(S3D.Cartas.leida && S3D.Cartas.leida('cierre'))) S3D.Cartas.avisarCierre(); return; }
          if (S3D.Textos.hay('cierre')) S3D.Textos.abrir('cierre', { boton: 'Ver los créditos', alCerrar: function () { setTimeout(abrirCreditos, 300); } });
          else abrirCreditos();
        }, 7000);
      },
      linterna: function () { return linternaOn; },
      alternarLinterna: function () { linterna(!linternaOn); },
      foto: foto,
      creditos: function () { abrirCreditos(true); }
    };
  })(); S3D.Escena = Escena;
});