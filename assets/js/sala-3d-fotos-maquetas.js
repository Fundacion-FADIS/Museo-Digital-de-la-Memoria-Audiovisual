/* ==========================================================================
   SALA 3D · FOTOS DE LAS MAQUETAS (sala 3, Participación histórica de las mujeres)
   Archivo: assets/js/sala-3d-fotos-maquetas.js

   SOLO: en cuanto se arman las maquetas, este archivo las fotografía desde dos ángulos
   (Salud, Comercio, Educación e Iglesia; Actualidad no) y pone esas fotos en sus cuadros
   y en su ficha. No hay que descargar ni copiar nada:
       maqueta-salud-1 → cuadro13   maqueta-salud-2 → cuadro14
       maqueta-comercio-1 → cuadro31   …-2 → cuadro32
       maqueta-educacion-1 → cuadro57   …-2 → cuadro58
       maqueta-iglesia-1 → cuadro59   …-2 → cuadro60
   (los puntos los decide data.js: "foto: …/Maquetas/maqueta-salud-1.webp").
   Si algún día pones los archivos .webp en assets/images/Imagenes/Sala 3/Maquetas/,
   se usan esos y aquí no se toma ninguna foto.

   GUARDAR LAS FOTOS COMO ARCHIVOS (opcional): abre  sala-3d.html?fotos-maquetas , entra a
   la sala 3 y pulsa el botón dorado "Tomar fotos de las maquetas": se descargan las 8.
   Desde la consola también:  FotosMaquetas.tomar()
   ========================================================================== */
(function () {
  'use strict';

  var ANCHO = 1600, ALTO = 1200;                 /* tamaño de cada foto (px), 4:3 como los cuadros */
  var CARPETA_SUGERIDA = 'assets/images/Imagenes/Sala 3/Maquetas/';
  /* dos vistas por maqueta: giro alrededor (grados, 0 = de frente), altura (grados) y distancia (1 = toda la maqueta) */
  var VISTAS = [
    { giro: -32, alto: 34, dist: 1.0, mirar: [0, 0] },        /* 1: vista general */
    { giro: 30, alto: 20, dist: 0.62, mirar: [0.12, 0.08] }   /* 2: más de cerca, desde el otro lado */
  ];

  function sinAcentos(t) { return String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
  function esperar(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  function maquetas() {
    return Array.prototype.filter.call(document.querySelectorAll('a-entity[id^="maqueta"]'), function (e) {
      return e.__item && e.getObject3D && e.getObject3D('mesh');
    });
  }

  /* la franja de luz dorada al pie (marca de "pieza principal") no sale en la foto */
  function ocultarAyudas(raiz) {
    var ocultos = [];
    raiz.traverse(function (o) {
      var m = o.material;
      if (o.isMesh && o.visible && m && m.isMeshBasicMaterial && m.toneMapped === false && m.color && m.color.getHex() === 0xffcf6a) {
        o.visible = false; ocultos.push(o);
      }
    });
    return function () { ocultos.forEach(function (o) { o.visible = true; }); };
  }

  function foto(escena, ent, vista) {
    var THREE = AFRAME.THREE, R = escena.renderer, raiz = ent.getObject3D('mesh');
    var caja = new THREE.Box3().setFromObject(raiz), centro = caja.getCenter(new THREE.Vector3()), tam = caja.getSize(new THREE.Vector3());
    /* de frente = hacia el centro de la sala (como la mira el visitante) */
    var frente = new THREE.Vector3(0, 0, 1);
    if (ent.__ancla && ent.__ancla.object3D) ent.__ancla.object3D.getWorldDirection(frente);
    frente.y = 0; if (frente.lengthSq() < 1e-6) frente.set(0, 0, 1); frente.normalize();
    var lado = new THREE.Vector3(-frente.z, 0, frente.x);
    var mirar = centro.clone().addScaledVector(lado, vista.mirar[0] * tam.x).add(new THREE.Vector3(0, vista.mirar[1] * tam.y, 0));
    var cam = new THREE.PerspectiveCamera(38, ANCHO / ALTO, 0.02, 400);
    var radio = Math.max(tam.x, tam.z) * 0.5 + tam.y * 0.15;
    var d = radio / Math.tan(THREE.MathUtils.degToRad(38 / 2)) * 1.08 * vista.dist;
    var g = THREE.MathUtils.degToRad(vista.giro), a = THREE.MathUtils.degToRad(vista.alto);
    var dir = frente.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), g);
    cam.position.copy(mirar).addScaledVector(dir, d * Math.cos(a)).add(new THREE.Vector3(0, d * Math.sin(a), 0));
    cam.lookAt(mirar);
    if (escena.camera) cam.layers.mask = escena.camera.layers.mask;
    cam.updateMatrixWorld(true);

    var mostrar = ocultarAyudas(raiz);
    try {
      R.render(escena.object3D, cam);
      return R.domElement.toDataURL('image/webp', 0.88);   /* se lee en el mismo instante en que se dibujó */
    } finally { mostrar(); }
  }
  /* el lienzo se pone del tamaño de la foto solo mientras se toman, y regresa como estaba */
  function conTamano(escena, fn) {
    var R = escena.renderer, antes = R.getSize(new AFRAME.THREE.Vector2()), ratio = R.getPixelRatio();
    R.setPixelRatio(1); R.setSize(ANCHO, ALTO, false);
    try { return fn(); } finally { R.setPixelRatio(ratio); R.setSize(antes.x, antes.y, false); }
  }

  function descargar(url, nombre) {
    var a = document.createElement('a');
    a.href = url; a.download = nombre;
    document.body.appendChild(a); a.click(); a.remove();
  }

  var trabajando = false;
  async function tomar() {
    if (trabajando) return;
    var escena = document.querySelector('a-scene');
    if (!escena || !escena.renderer || typeof AFRAME === 'undefined') { aviso('La sala todavía no está lista.'); return; }
    var lista = maquetas().filter(function (e) { return sinAcentos(e.__item.lugar) !== 'actualidad'; });
    if (!lista.length) { aviso('No hay maquetas: entra a la sala 3 y espera a que se armen.'); return; }
    trabajando = true;
    var hechas = 0;
    try {
      for (var i = 0; i < lista.length; i++) {
        var ent = lista[i], nombre = sinAcentos(ent.__item.lugar).replace(/[^a-z0-9]+/g, '-') || ('maqueta-' + (i + 1));
        for (var v = 0; v < VISTAS.length; v++) {
          aviso('Tomando ' + ent.__item.lugar + ' (' + (v + 1) + ' de 2)…');
          await esperar(250);
          descargar(conTamano(escena, function () { return foto(escena, ent, VISTAS[v]); }), 'maqueta-' + nombre + '-' + (v + 1) + '.webp');
          hechas++;
          await esperar(500);                          /* pausa entre descargas: el navegador no las bloquea */
        }
      }
      aviso('Listo: ' + hechas + ' fotos descargadas. Cópialas a ' + CARPETA_SUGERIDA, 7000);
      console.info('[Fotos de maquetas] ' + hechas + ' fotos. Carpeta en el proyecto: ' + CARPETA_SUGERIDA);
    } catch (e) {
      console.error('[Fotos de maquetas]', e);
      aviso('No se pudieron tomar las fotos (mira la consola).', 6000);
    } finally { trabajando = false; }
  }

  /* ---------- botón y aviso (solo con ?fotos-maquetas) ---------- */
  var cajaAviso = null, tAviso = 0;
  function aviso(t, ms) {
    if (!cajaAviso) return console.info('[Fotos de maquetas] ' + t);
    cajaAviso.textContent = t; cajaAviso.hidden = false;
    clearTimeout(tAviso); if (ms) tAviso = setTimeout(function () { cajaAviso.hidden = true; }, ms);
  }
  function boton() {
    var css = document.createElement('style');
    css.textContent =
      '.fmq{position:fixed;left:18px;bottom:18px;z-index:2147483000;display:grid;gap:8px;max-width:min(360px,calc(100vw - 36px));font:500 14px/1.4 var(--mm-sans,Inter,system-ui,sans-serif)}' +
      '.fmq button{display:inline-flex;align-items:center;gap:10px;padding:12px 18px;border:0;border-radius:999px;cursor:pointer;font:600 14px/1 var(--mm-sans,Inter,system-ui,sans-serif);' +
      'color:var(--mm-sobre-acento,#fff);background:linear-gradient(90deg,var(--mm-ocre,#b8741a),var(--mm-tezontle,#9a3b22));box-shadow:0 12px 26px -12px rgba(0,0,0,.6)}' +
      '.fmq button:focus-visible{outline:3px solid var(--mm-ocre,#b8741a);outline-offset:3px}' +
      '.fmq p{margin:0;padding:10px 14px;border-radius:12px;color:var(--mm-hueso,#2c2013);background:var(--mm-obsidiana,#f4ead0);border-left:2px solid var(--mm-ocre,#b8741a);box-shadow:0 10px 24px -14px rgba(0,0,0,.5)}';
    document.head.appendChild(css);
    var c = document.createElement('div'); c.className = 'fmq';
    var b = document.createElement('button'); b.type = 'button';
    b.innerHTML = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>Tomar fotos de las maquetas';
    b.addEventListener('click', tomar);
    cajaAviso = document.createElement('p'); cajaAviso.hidden = true; cajaAviso.setAttribute('role', 'status');
    c.appendChild(cajaAviso); c.appendChild(b);
    document.body.appendChild(c);
  }


  /* ======================================================================
     AUTOMÁTICO: las fotos se toman solas y van a sus cuadros y a su ficha
     ====================================================================== */
  var RE_FOTO = /Maquetas\/maqueta-([a-z]+)-(\d)\.webp$/i;
  function S3D() { return window.SalaPartes && window.SalaPartes.comun; }
  function existe(url) {
    return fetch(url, { method: 'HEAD', cache: 'no-store' }).then(function (r) { return r.ok; }).catch(function () { return false; });
  }
  /* las obras de la sala que esperan foto de maqueta (las de data.js) */
  function obrasPendientes() {
    var M = S3D() && S3D().Museo, vistos = [], out = [];
    [M && M.todos, M && M.items].forEach(function (lista) {
      (lista || []).forEach(function (it) {
        if (it && typeof it.url === 'string' && RE_FOTO.test(it.url) && vistos.indexOf(it) < 0) { vistos.push(it); out.push(it); }
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('a-entity'), function (el) {
      var it = el.__carga && el.__carga.item;
      if (it && typeof it.url === 'string' && RE_FOTO.test(it.url) && vistos.indexOf(it) < 0) { vistos.push(it); out.push(it); }
    });
    return out;
  }
  /* pone la foto en el marco que ya está colgado (si todavía no se cuelga, la toma al colgarse) */
  function ponerEnMarco(item, urlNueva, urlVieja) {
    var s3d = S3D();
    Array.prototype.forEach.call(document.querySelectorAll('a-entity'), function (el) {
      var C = el.__carga; if (!C || C.item !== item) return;
      var cp = el.components && el.components['obra-cuadro'], p = cp && cp.partes;
      if (!p || !p.lienzo || !s3d || !s3d.cargarTextura) return;
      s3d.cargarTextura(urlNueva, s3d.CONFIG && s3d.CONFIG.texturaBaja).then(function (r) {
        var l = p.lienzo; if (!l || !l.material) return;
        var vieja = l.material.map;
        l.material.map = r.tex; l.material.needsUpdate = true;
        if (p.nit) { p.nit.baja = r.tex; p.nit.alta = null; p.nit.url = urlNueva; p.nit.dormida = false; p.nit.fallo = 0; }
        if (p.texturas) p.texturas[0] = r.tex;
        if (vieja && vieja !== r.tex && vieja.userData && vieja.userData.fuente && s3d.liberarTextura) { try { s3d.liberarTextura(vieja); } catch (e) {} }
      });
    });
    void urlVieja;
  }

  var ocupado = false, existeCache = {};
  function existeUnaVez(url) { return existeCache[url] || (existeCache[url] = existe(url)); }
  /* toma las fotos que falten de las maquetas que ya estén armadas; devuelve cuántas quedan pendientes */
  function automatico() {
    var escena = document.querySelector('a-scene');
    var obras = obrasPendientes();
    if (!escena || !escena.renderer || !obras.length || ocupado) return Promise.resolve(obras.length);
    var porTema = {};
    maquetas().forEach(function (e) {
      var k = sinAcentos(e.__item.lugar).replace(/[^a-z0-9]+/g, '');
      if (k !== 'actualidad') porTema[k] = e;
    });
    ocupado = true;
    return Promise.all(obras.map(function (it) { return existeUnaVez(it.url).then(function (ok) { return ok ? null : it; }); })).then(function (faltan) {
      faltan = faltan.filter(function (it) { if (!it) return false; var m = RE_FOTO.exec(it.url); return m && porTema[m[1].toLowerCase()]; });
      if (!faltan.length) { ocupado = false; return obrasPendientes().length; }
      return new Promise(function (listo) {
        var tomar = function () {
          var fotos = [];
          try {
            fotos = conTamano(escena, function () {
              return faltan.map(function (it) {
                var m = RE_FOTO.exec(it.url), ent = porTema[m[1].toLowerCase()], v = Math.max(0, Math.min(VISTAS.length - 1, (+m[2] || 1) - 1));
                return { it: it, url: foto(escena, ent, VISTAS[v]) };
              });
            });
          } catch (e) { console.warn('[Fotos de maquetas] No se pudieron tomar:', e); }
          Promise.all(fotos.map(function (f) {
            return fetch(f.url).then(function (r) { return r.blob(); }).then(function (b) {
              var vieja = f.it.url, nueva = URL.createObjectURL(b);
              f.it.url = nueva;                                /* la ficha y el marco ya usan la foto tomada */
              f.it.fotoDeMaqueta = true;
              ponerEnMarco(f.it, nueva, vieja);
            });
          })).then(function () {
            if (fotos.length) console.info('[Fotos de maquetas] ' + fotos.length + ' foto(s) tomadas de las maquetas y puestas en sus cuadros.');
            ocupado = false; listo(obrasPendientes().length);
          });
        };
        if (window.requestIdleCallback) requestIdleCallback(tomar, { timeout: 1500 }); else setTimeout(tomar, 200);
      });
    });
  }
  /* espera a que las maquetas terminen de armarse (que su número deje de cambiar) y toma las fotos;
     si alguna maqueta llega después, vuelve a intentar con esa */
  (function vigilar() {
    var intentos = 0, antes = -1, quieto = 0;
    var t = setInterval(function () {
      intentos++;
      var n = maquetas().length;
      if (n && n === antes) quieto++; else quieto = 0;
      antes = n;
      if (intentos > 300) { clearInterval(t); return; }           /* 5 minutos: esta sala no tiene maquetas */
      if (quieto >= 3 && !ocupado) {
        automatico().then(function (pendientes) {
          if (!pendientes) clearInterval(t);
          else {
            /* las que tienen archivo real ya no cuentan como pendientes */
            Promise.all(obrasPendientes().map(function (it) { return existeUnaVez(it.url); })).then(function (oks) {
              if (oks.every(Boolean)) clearInterval(t);
            });
          }
        });
      }
    }, 1000);
  })();

  window.FotosMaquetas = { tomar: tomar, automatico: automatico };
  if (/[?&]fotos-maquetas\b/.test(location.search)) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boton); else boton();
  }
})();