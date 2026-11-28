/* escena/cedulas-de-muro.js
   CÉDULAS DE MURO: los textos grandes que van colgados en la pared, como en un museo.
     · La CONTEXTUALIZACIÓN de la sala (data.js → sala.contextualizacion), junto a la introducción.
     · La INTRODUCCIÓN DE CADA SECCIÓN (data.js → secciones[…].introduccion), al entrar a la sección.
   Cada cédula es un tablero con marco de madera, su título y el comienzo del texto. Al apuntarle con la
   mira y pulsar E (o hacer clic, o tocarla en el teléfono) se abre el texto completo en la misma hoja de
   lectura que la introducción y el cierre (con «Escuchar»). Mientras no la has leído, su marco brilla.

   CÓMO SE ESCRIBE EN data.js
       contextualizacion: { titulo: "…", texto: ["Párrafo 1", "Párrafo 2"], x: 3.3, z: 3.0, mirar: -90 }
       y en una sección:
       introduccion:      { titulo: "…", texto: ["Párrafo 1"], x: -6.8, z: 11.5, mirar: -90 }
     x, z  = un punto del piso a menos de 1 m del muro donde va la cédula (coordenadas del plano).
     mirar = hacia dónde ve la cédula, en grados (0 = hacia +z del plano, 90 = hacia +x, -90 = hacia -x,
             180 = hacia -z). La cédula se pega sola al muro que tiene detrás.
     Si en ese lugar hay una puerta, una obra o el muro no es parejo, se corre sola por el muro (hasta 4 m)
     al lugar libre más cercano. Sin "mirar", se pega al muro más cercano.
     El "titulo" es opcional (en una sección sale el nombre de la sección). Sin texto, no se cuelga nada.
   Comparte con otros archivos: Cedulas.
*/
SalaPartes.parte('escena/cedulas-de-muro', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, FUENTES = S3D.FUENTES || { serif: 'Georgia, serif', sans: 'Arial, sans-serif' };
  var ESTA_TACTIL = S3D.ESTA_TACTIL;
  var hecho = false, intentos = 0, lista = [], escenaRef = null, apuntada = null, pista = null, modoAnt = '', avisoContexto = false;
  var LS = 'focine-cedula-leida-';

  function limpiar(t) { return S3D.limpiarTexto ? S3D.limpiarTexto(t) : String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function salaId() { return (Museo.sala && Museo.sala.id) || 0; }
  function numSala() { return S3D.numeroSala ? S3D.numeroSala(salaId()) : String(salaId()); }
  function esDig() { return document.documentElement.getAttribute('data-mode') === 'digital'; }
  function leida(id) { try { return localStorage.getItem(LS + salaId() + '-' + id) === '1'; } catch (e) { return false; } }
  function marcar(id) { try { localStorage.setItem(LS + salaId() + '-' + id, '1'); } catch (e) {} }
  function escalaM() { var j = document.getElementById('player'), c = j && j.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }
  function aviso(t, ms, o) { if (S3D.mostrarAviso) S3D.mostrarAviso(t, ms, o); }

  /* ---------- los textos de data.js ---------- */
  function parrafos(d) {
    if (!d) return [];
    var t = typeof d === 'string' || Array.isArray(d) ? d : d.texto;
    return (Array.isArray(t) ? t : [t]).map(function (x) { return x ? limpiar(x) : ''; }).filter(Boolean);
  }
  function leerConfig() {
    var s = Museo.sala || {}, L = [];
    var c = s.contextualizacion;
    if (c && parrafos(c).length) L.push({ id: 'contextualizacion', etiqueta: 'Contextualización', seccion: 0,
      titulo: limpiar(c.titulo) || 'Contextualización', parrafos: parrafos(c), firma: limpiar(c.firma), lugar: c });
    var info = s.infoSecciones || {};
    Object.keys(info).sort(function (a, b) { return a - b; }).forEach(function (n) {
      var d = info[n] && info[n].introduccion;
      if (!d || !parrafos(d).length) return;
      L.push({ id: 'seccion-' + n, etiqueta: 'Sección ' + n + (info[n].nombre ? ' · ' + info[n].nombre : ''), seccion: +n,
        titulo: limpiar(d.titulo) || info[n].nombre || 'Sección ' + n, parrafos: parrafos(d), firma: limpiar(d.firma), lugar: d });
    });
    return L;
  }

  /* ---------- el dibujo del tablero ---------- */
  function paleta() {
    return esDig()
      ? { fondo: '#0d1526', fondo2: '#16233a', tinta: '#eef4fa', suave: '#9fb2c8', acento: '#38e6d4', marco: '#16233a', laton: '#d9b24c', brillo: 0x38e6d4 }
      : { fondo: '#f3e5c3', fondo2: '#e2cd9d', tinta: '#3a2614', suave: '#6b5539', acento: '#8a5a1c', marco: '#4a2e18', laton: '#c9932f', brillo: 0xf0b84a };
  }
  function envolver(c, texto, ancho) {
    var pal = String(texto).split(/\s+/), lin = [], act = '';
    pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > ancho && act) { lin.push(act); act = w; } else act = t; });
    if (act) lin.push(act);
    return lin;
  }
  function dibujar(cv, ced) {
    var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta();
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.fondo); g.addColorStop(1, P.fondo2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!esDig()) for (var i = 0; i < 320; i++) { c.fillStyle = 'rgba(80,50,20,' + (Math.random() * 0.05).toFixed(3) + ')'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    var m = W * 0.09, y = H * 0.085;
    c.strokeStyle = P.acento; c.lineWidth = 3; c.strokeRect(W * 0.035, W * 0.035, W - W * 0.07, H - W * 0.07);
    /* encabezado */
    c.fillStyle = P.acento; c.textAlign = 'left'; c.font = '700 ' + Math.round(W * 0.03) + 'px ' + FUENTES.sans;
    if ('letterSpacing' in c) c.letterSpacing = '5px';
    c.fillText(ced.etiqueta.toUpperCase().slice(0, 34), m, y);
    c.textAlign = 'right'; c.fillText('SALA ' + numSala(), W - m, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    c.lineWidth = 2; c.beginPath(); c.moveTo(m, y + 16); c.lineTo(W - m, y + 16); c.stroke();
    /* título */
    c.textAlign = 'left'; c.fillStyle = P.tinta; c.font = '600 ' + Math.round(W * 0.068) + 'px ' + FUENTES.serif;
    y += W * 0.14;
    envolver(c, ced.titulo, W - 2 * m).slice(0, 3).forEach(function (l) { c.fillText(l, m, y); y += W * 0.08; });
    /* orla */
    y += W * 0.005; c.fillStyle = P.acento;
    c.fillRect(m, y, W * 0.16, 3); c.beginPath(); c.arc(m + W * 0.2, y + 1.5, 6, 0, 7); c.fill(); c.fillRect(m + W * 0.24, y, W * 0.16, 3);
    y += W * 0.075;
    /* el comienzo del texto: lo que quepa */
    var fs = Math.round(W * 0.036), lh = fs * 1.5, tope = H - W * 0.2, corto = false;
    c.fillStyle = P.tinta; c.font = fs + 'px ' + FUENTES.serif;
    ced.parrafos.some(function (pp) {
      var lin = envolver(c, pp, W - 2 * m);
      for (var k = 0; k < lin.length; k++) {
        if (y + lh > tope) { corto = true; return true; }
        var txt = lin[k];
        if (y + 2 * lh > tope && (k < lin.length - 1)) { txt = txt.replace(/[\s,;:.]*\S*$/, '') + '…'; corto = true; }
        c.fillText(txt, m, y); y += lh;
        if (corto) return true;
      }
      y += lh * 0.45;
      return false;
    });
    /* pie: cómo leerla completa */
    c.textAlign = 'center'; c.fillStyle = P.suave; c.font = 'italic 600 ' + Math.round(W * 0.032) + 'px ' + FUENTES.serif;
    c.fillText(ESTA_TACTIL ? 'Toca la cédula para leer el texto completo' : 'Pulsa E o haz clic para leer el texto completo', W / 2, H - W * 0.09);
    if (corto) { c.fillStyle = P.acento; c.font = '700 ' + Math.round(W * 0.03) + 'px ' + FUENTES.sans; c.fillText('· · ·', W / 2, H - W * 0.15); }
  }
  function textura(cv) { var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.anisoTexto) || 4; return t; }

  /* ---------- dónde va: pegada al muro ---------- */
  function mallas(o3) { var L = []; o3.traverse(function (n) { if (n.isMesh && n.visible !== false) L.push(n); }); return L; }
  function crearArmado(o3) {
    var rc = new THREE.Raycaster(), M = mallas(o3), k = escalaM();
    var jug = document.getElementById('player'), ojos = jug ? jug.object3D.position.y : 3.2;
    function rayo(o, d, far) {
      rc.set(o, d); rc.far = far || 6;
      var h = rc.intersectObjects(M, false);
      for (var i = 0; i < h.length; i++) if (h[i].distance > 0.02) return h[i];
      return null;
    }
    function piso(x, z) {
      var h = rayo(new THREE.Vector3(x, ojos, z), new THREE.Vector3(0, -1, 0), ojos + 6);
      return h ? h.point.y : ojos - 1.6 * k;
    }
    /* estorbos: las obras colgadas (los videos ocupan más) */
    var obras = [];
    (Museo.obras || []).forEach(function (el) {
      if (!el || !el.object3D) return;
      var p = new THREE.Vector3(); el.object3D.getWorldPosition(p);
      var it = el.__obra && el.__obra.item, vid = it && (it.tipo === 'video' || (S3D.esVideo && S3D.esVideo(it)));
      obras.push({ x: p.x, z: p.z, r: vid ? 2.5 * k / 2 + 0.6 : 0.75 * k });
    });
    /* ¿cabe la cédula (ancho w, alto h) en el muro, con centro en (x, z) y viendo hacia (fx, fz)? */
    function probar(x, z, fx, fz, w, h, y0) {
      var dir = new THREE.Vector3(-fx, 0, -fz), tx = fz, tz = -fx, base = null, nor = null;
      var alturas = [y0 + 0.75 * k, y0 + 1.5 * k, y0 + 2.2 * k], lados = [-w / 2 + 0.05, 0, w / 2 - 0.05];
      for (var a = 0; a < alturas.length; a++) for (var b = 0; b < lados.length; b++) {
        var o = new THREE.Vector3(x + tx * lados[b], alturas[a], z + tz * lados[b]);
        var hit = rayo(o, dir, 3.2);
        if (!hit) return null;                                          /* puerta o hueco */
        if (base == null) base = hit.distance;
        else if (Math.abs(hit.distance - base) > 0.22) return null;      /* muro disparejo (columna, marco, nicho) */
        if (a === 1 && b === 1) {
          nor = hit.face ? hit.face.normal.clone().transformDirection(hit.object.matrixWorld) : null;
        }
      }
      var cx = x - fx * base, cz = z - fz * base;                        /* el centro sobre el muro */
      for (var i = 0; i < obras.length; i++) {
        var ob = obras[i], dd = Math.hypot(ob.x - cx, ob.z - cz);
        if ((ob.x - cx) * fx + (ob.z - cz) * fz < -0.3) continue;        /* está del otro lado del muro */
        if (dd < ob.r + w / 2) return null;                              /* taparía una obra */
      }
      /* que el muro vea de frente (normal parecida a la que se pidió) */
      if (nor) { nor.y = 0; if (nor.lengthSq() > 0.01) { nor.normalize(); if (Math.abs(nor.x * fx + nor.z * fz) < 0.8) return null; } }   /* muro en diagonal: no */
      return { x: cx, z: cz, fx: fx, fz: fz };
    }
    function ubicar(lugar, w, h) {
      var x = +lugar.x, z = +lugar.z; if (!isFinite(x) || !isFinite(z)) return null;
      var y0 = piso(x, z), caras = [];
      if (typeof lugar.mirar === 'number') { var a = lugar.mirar * Math.PI / 180; caras.push([Math.sin(a), Math.cos(a)]); }
      else {                                                             /* sin "mirar": el muro más cercano */
        var mejores = [];
        for (var i = 0; i < 16; i++) {
          var an = i / 16 * Math.PI * 2, d = new THREE.Vector3(Math.sin(an), 0, Math.cos(an));
          var hit = rayo(new THREE.Vector3(x, y0 + 1.5 * k, z), d, 4);
          if (hit) mejores.push({ d: hit.distance, f: [-d.x, -d.z] });
        }
        mejores.sort(function (p, q) { return p.d - q.d; });
        caras = mejores.slice(0, 4).map(function (m) { return m.f; });
      }
      for (var c = 0; c < caras.length; c++) {
        var fx = caras[c][0], fz = caras[c][1], tx = fz, tz = -fx;
        for (var s = 0; s <= 4.01; s += 0.25) {                          /* se corre por el muro hasta 4 m */
          var lados = s === 0 ? [0] : [s, -s];
          for (var j = 0; j < lados.length; j++) {
            var r = probar(x + tx * lados[j], z + tz * lados[j], fx, fz, w, h, y0);
            if (r) { r.y0 = y0; r.corrida = lados[j]; return r; }
          }
        }
      }
      return null;
    }
    return { ubicar: ubicar, k: k };
  }

  /* ---------- armar una cédula ---------- */
  function armar(ced, ub, k, escena) {
    var P = paleta(), w = 1.05 * k, h = 1.4 * k, g = new THREE.Group();
    var cv = document.createElement('canvas'); cv.width = 900; cv.height = 1200;
    dibujar(cv, ced);
    var tex = textura(cv);
    var marco = new THREE.MeshLambertMaterial({ color: P.marco }), laton = new THREE.MeshLambertMaterial({ color: P.laton, emissive: new THREE.Color(P.laton), emissiveIntensity: 0.25 });
    var fondo = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12 * k, h + 0.12 * k, 0.05 * k), marco);
    fondo.position.z = 0.025 * k; g.add(fondo);
    var hoja = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    hoja.position.z = 0.052 * k; g.add(hoja);
    /* filete de latón y la lamparita de arriba */
    [[0, h / 2 + 0.035 * k, w + 0.08 * k, 0.018 * k], [0, -h / 2 - 0.035 * k, w + 0.08 * k, 0.018 * k]].forEach(function (q) {
      var b = new THREE.Mesh(new THREE.BoxGeometry(q[2], q[3], 0.02 * k), laton); b.position.set(q[0], q[1], 0.055 * k); g.add(b);
    });
    var brazo = new THREE.Mesh(new THREE.BoxGeometry(0.03 * k, 0.03 * k, 0.22 * k), laton); brazo.position.set(0, h / 2 + 0.13 * k, 0.13 * k); g.add(brazo);
    var lampara = new THREE.Mesh(new THREE.CylinderGeometry(0.035 * k, 0.05 * k, 0.32 * k, 10, 1), laton);
    lampara.rotation.z = Math.PI / 2; lampara.position.set(0, h / 2 + 0.11 * k, 0.24 * k); g.add(lampara);
    /* el brillo del marco mientras no la has leído */
    var halo = new THREE.Mesh(new THREE.PlaneGeometry(w + 0.34 * k, h + 0.34 * k), new THREE.MeshBasicMaterial({ color: P.brillo, transparent: true, opacity: 0.0, depthWrite: false, toneMapped: false }));
    halo.position.z = 0.004 * k; halo.renderOrder = -1; g.add(halo);
    g.position.set(ub.x + ub.fx * 0.02, ub.y0 + 1.55 * k, ub.z + ub.fz * 0.02);
    g.rotation.y = Math.atan2(ub.fx, ub.fz);
    g.name = 'cedula-' + ced.id;
    escena.object3D.add(g);
    g.updateMatrixWorld(true);
    ced.grupo = g; ced.cv = cv; ced.tex = tex; ced.halo = halo; ced.marco = marco; ced.laton = laton;
    ced.caja = new THREE.Box3().setFromObject(fondo);
    ced.pos = { x: g.position.x, z: g.position.z };
  }
  function repintar() {
    var P = paleta();
    lista.forEach(function (c) {
      if (!c.cv) return;
      dibujar(c.cv, c); c.tex.needsUpdate = true;
      c.marco.color.set(P.marco); c.laton.color.set(P.laton); c.laton.emissive.set(P.laton); c.halo.material.color.setHex(P.brillo);
    });
  }

  /* ---------- leerla ---------- */
  function abrir(ced) {
    if (!ced || !S3D.Textos) return;
    S3D.Textos.abrir('cedula', {
      datos: { titulo: ced.titulo, parrafos: ced.parrafos, firma: ced.firma, grafica: ced.lugar && ced.lugar.grafica || null, bibliografia: ced.lugar && ced.lugar.bibliografia || null },
      etiqueta: ced.etiqueta,
      boton: 'Volver a la sala',
      alCerrar: function () { marcar(ced.id); if (S3D.actividad) S3D.actividad(400); }
    });
  }

  /* ---------- apuntarle con la mira ---------- */
  var rayoA = null, vO = null, vD = null, vH = null;
  function quien(o, d) {
    var mejor = null, dm = 9;
    lista.forEach(function (c) {
      if (!c.caja) return;
      var hit = rayoA.ray.intersectBox(c.caja, vH); if (!hit) return;
      var dist = o.distanceTo(hit);
      if (dist < dm && !(Museo.mapaTapaRayo && Museo.mapaTapaRayo(o, d, dist))) { dm = dist; mejor = c; }
    });
    return mejor;
  }
  function mostrarPista(c) {
    if (!pista) { pista = document.createElement('div'); pista.className = 'pl-pista mm-carta-pista'; pista.setAttribute('aria-hidden', 'true'); document.body.appendChild(pista); }
    if (c) pista.innerHTML = (ESTA_TACTIL ? '<kbd>☝</kbd><span>Toca para leer: ' : '<kbd>E</kbd><span>o clic · Leer: ') + String(c.titulo).replace(/</g, '&lt;') + '</span>';
    pista.classList.toggle('es-d', esDig());
    pista.classList.toggle('is-visible', !!c);
  }
  function ocupado() { return Museo.abierto || Museo.enPortada || Museo.hover || (S3D.Textos && S3D.Textos.abierto()); }
  function bucle() {
    rayoA = new THREE.Raycaster(); vO = new THREE.Vector3(); vD = new THREE.Vector3(); vH = new THREE.Vector3();
    var ultT = 0, ultE = 0;
    (function paso(t) {
      requestAnimationFrame(paso);
      var quieto = S3D.pocoMovimiento && S3D.pocoMovimiento();
      /* el brillo de las que no has leído */
      lista.forEach(function (c) {
        if (!c.halo) return;
        var op = leida(c.id) ? 0 : (quieto ? 0.35 : 0.22 + 0.18 * Math.sin(t / 480 + c.seccion));
        if (Math.abs(c.halo.material.opacity - op) > 0.01) c.halo.material.opacity = op;
      });
      if (t - ultT < 110) return;
      ultT = t;
      if (t - ultE > 1500) {
        ultE = t;
        var modo = esDig() ? 'd' : 'a'; if (modo !== modoAnt) { modoAnt = modo; repintar(); }
        /* después de leer la carta de bienvenida: la contextualización está a un lado */
        var ctx = lista.filter(function (c) { return c.id === 'contextualizacion'; })[0];
        if (ctx && !avisoContexto && !leida(ctx.id) && !ocupado()) {
          var ley = false; try { ley = localStorage.getItem('focine-carta-leida-' + salaId() + '-introduccion') === '1'; } catch (e) {}
          if (ley) { avisoContexto = true; aviso('Antes de comenzar, lee la contextualización: es la cédula que brilla en el muro de este mismo cuarto.', 6000, { titulo: 'Contextualización' }); }
        }
      }
      var cam = escenaRef && escenaRef.camera, nuevo = null;
      if (cam && !ocupado()) { cam.getWorldPosition(vO); cam.getWorldDirection(vD); rayoA.set(vO, vD); nuevo = quien(vO, vD); }
      if (nuevo !== apuntada) {
        apuntada = nuevo; mostrarPista(nuevo);
        document.documentElement.classList.toggle('mm-apunta-carta', !!nuevo);
        if (nuevo && S3D.Sonido && S3D.Sonido.ui) S3D.Sonido.ui();
      }
    })(performance.now());
  }
  function enlazar() {
    window.addEventListener('mousedown', function (e) {
      if (!apuntada || !document.pointerLockElement || ocupado() || e.button !== 0) return;
      e.stopPropagation(); abrir(apuntada);
    }, true);
    window.addEventListener('keydown', function (e) {
      if (!apuntada || ocupado()) return;
      if ((e.code === 'KeyE' || e.code === 'Enter') && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); e.stopPropagation(); abrir(apuntada); }
    }, true);
    var ini = null, rt = null;
    document.addEventListener('touchstart', function (e) { if (e.touches.length === 1) ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!ini || !escenaRef || ocupado() || !e.target || e.target.tagName !== 'CANVAS') { ini = null; return; }
      var tq = e.changedTouches[0], ok = performance.now() - ini.t < 350 && Math.hypot(tq.clientX - ini.x, tq.clientY - ini.y) < 12; ini = null; if (!ok) return;
      var r = e.target.getBoundingClientRect(); rt = rt || new THREE.Raycaster();
      rt.setFromCamera(new THREE.Vector2((tq.clientX - r.left) / r.width * 2 - 1, -((tq.clientY - r.top) / r.height) * 2 + 1), escenaRef.camera);
      var prev = rayoA; rayoA = rt; var c = quien(rt.ray.origin.clone(), rt.ray.direction.clone()); rayoA = prev;
      if (c) abrir(c);
    }, { passive: true });
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('.mt-ver');
      if (b && apuntada && !b.classList.contains('is-listo')) { e.stopPropagation(); e.preventDefault(); abrir(apuntada); }
    }, true);
  }

  /* ---------- arranque: cuando el modelo y las obras ya están colgadas ---------- */
  function intentar() {
    if (hecho) return;
    var m = document.getElementById('museo-modelo'), e = m && m.sceneEl;
    if (!Museo.sala || !m || !e || !m.getObject3D('mesh') || !document.getElementById('player') || !(Museo.obras && Museo.obras.length) || !S3D.Textos) {
      if (++intentos < 240) setTimeout(intentar, 500); return;
    }
    hecho = true;
    lista = leerConfig();
    if (!lista.length) return;
    escenaRef = e;
    try {
      var o3 = m.getObject3D('mesh'); o3.updateMatrixWorld(true);
      var A = crearArmado(o3), k = A.k;
      lista = lista.filter(function (c) {
        var ub = A.ubicar(c.lugar, 1.17 * k, 1.52 * k);
        if (!ub) { console.warn('[Cédulas] No encontré muro libre para «' + c.titulo + '» cerca de x ' + c.lugar.x + ', z ' + c.lugar.z + '. Cambia x, z o "mirar" en data.js (un punto del piso a menos de 1 m del muro).'); return false; }
        armar(c, ub, k, e);
        if (S3D.DEPURAR || Math.abs(ub.corrida) > 0.01) console.info('[Cédulas] «' + c.titulo + '» en x ' + ub.x.toFixed(2) + ', z ' + ub.z.toFixed(2) + (Math.abs(ub.corrida) > 0.01 ? ' (se corrió ' + ub.corrida.toFixed(2) + ' m por el muro para quedar en un lugar libre)' : ''));
        return true;
      });
      if (!lista.length) return;
      enlazar(); bucle();
      if (S3D.actividad) S3D.actividad(800);
    } catch (er) { console.warn('[Cédulas] No se pudieron colgar:', er); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

  /* nadie (bancas, gente, adornos) se pone delante de una cédula */
  function zonas() { return lista.filter(function (c) { return c.pos; }).map(function (c) { return { x: c.pos.x + Math.sin(c.grupo.rotation.y) * 1.0, z: c.pos.z + Math.cos(c.grupo.rotation.y) * 1.0, r: 1.6 }; }); }
  if (S3D.Bienvenida && S3D.Bienvenida.zonas) {
    var zonasB = S3D.Bienvenida.zonas;
    S3D.Bienvenida.zonas = function () { return (zonasB() || []).concat(zonas()); };
  } else { S3D.Bienvenida = S3D.Bienvenida || {}; S3D.Bienvenida.zonas = zonas; }

  S3D.Cedulas = { lista: function () { return lista; }, leer: abrir, leida: leida, zonas: zonas, _prueba: { leerConfig: leerConfig, dibujar: dibujar } };
});