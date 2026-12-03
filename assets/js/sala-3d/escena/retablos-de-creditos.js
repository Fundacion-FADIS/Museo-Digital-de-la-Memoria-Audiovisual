/* escena/retablos-de-creditos.js
   RETABLOS DE LOS CRÉDITOS (data.js → salas[…].muroNombres.retablos; hoy la sala 2).
   Los nombres de los créditos de la sala en vitrinas grandes arrimadas a los muros: mueble de madera con dos
   puertitas, caja de vidrio con la hoja de nombres (campo rojo vino, marco dorado, fichas color crema),
   cornisa con copete, barra de luz de latón y dos macetitas de cempasúchil arriba.
   Cada retablo muestra un grupo (o una parte del equipo de trabajo) y los nombres se acomodan solos en una o
   dos columnas: si agregas o corriges un nombre en data.js, el retablo se redibuja. Al tocarlo (o apuntarle con
   la mira y pulsar E / hacer clic) se abren los créditos de la sala.

   data.js → salas[…].muroNombres:
     grupos: [ { titulo, nombres: [] } ], equipo: [ { rol, nombres: [] } ], apoyo   (los mismos de los créditos)
     retablos: [ { x, z, mirar, muestra } ]
        x, z   = un punto del piso a menos de 1 m del muro donde va (coordenadas del plano)
        mirar  = hacia dónde ve el retablo, en grados (0 = hacia +z del plano, 90 = hacia +x, -90 = hacia -x, 180 = hacia -z)
        muestra = qué lleva: "grupo:0" (el 1.er grupo), "grupo:1", "equipo:0-2" (los cargos 1 a 3 del equipo),
                  "equipo:3-6" (los cargos 4 a 7, y al final el «Con el apoyo de»)
     La vitrina se arrima sola al muro que tiene detrás; si ahí hay una puerta u otra cosa, se corre por el muro.
     adornos: [ { tipo: "maqueta" | "mesa" | "banca" | "maguey" | "farol", x, z, mirar } ]   (lo que acompaña a las vitrinas; ver construirAdornos)
   (Sin "muro" ni "fachada", el muro de los nombres de la sala 3 no se arma en esa sala: solo estos retablos.)
   Comparte con otros archivos: Retablos.
*/
SalaPartes.parte('escena/retablos-de-creditos', function* (S3D) {
  'use strict';
  yield;
  yield;
  var Museo = S3D.Museo, ESTA_TACTIL = S3D.ESTA_TACTIL;
  var hecho = false, intentos = 0, lista = [], escenaRef = null, apuntada = null, pista = null, modoAnt = '';

  function limpio(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim().replace(/([^\s.]{4,})\.$/, '$1'); }
  function esDig() { return document.documentElement.getAttribute('data-mode') === 'digital'; }
  function escalaM() { var j = document.getElementById('player'), c = j && j.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }
  function fuentes() { var F = S3D.FUENTES || {}; return { serif: F.serif || 'Georgia, serif', sans: F.sans || 'Arial, sans-serif' }; }

  /* ---------- qué lleva cada retablo ---------- */
  function contenido(d, muestra) {
    var m = /^(grupo|equipo)\s*:\s*(\d+)(?:\s*-\s*(\d+))?$/i.exec(String(muestra || '').trim());
    if (!m) return null;
    var a = +m[2], b = m[3] != null ? +m[3] : a;
    if (m[1].toLowerCase() === 'grupo') {
      var g = (d.grupos || [])[a]; if (!g) return null;
      return { titulo: limpio(g.titulo), sub: limpio(g.etiqueta || g.detalle), bloques: [{ cargo: '', nombres: (g.nombres || []).map(limpio).filter(Boolean) }] };
    }
    var eq = (d.equipo || []).slice(a, b + 1).map(function (e) {
      var ns = Array.isArray(e.nombres || e.nombre) ? (e.nombres || e.nombre) : [e.nombres || e.nombre];
      return { cargo: limpio(e.rol || e.cargo), nombres: ns.map(limpio).filter(Boolean) };
    }).filter(function (x) { return x.nombres.length; });
    if (!eq.length) return null;
    var ultimo = b >= (d.equipo || []).length - 1;
    return { titulo: 'Equipo de trabajo', sub: a === 0 ? 'Fundación Xilu Xahui y Fundación FADIS' : '', bloques: eq,
             apoyo: ultimo ? limpio(d.apoyo || (S3D.datosMuseo && S3D.datosMuseo().apoyo) || '') : '' };
  }

  /* ---------- el dibujo ---------- */
  function paleta() {
    return esDig()
      ? { campo: '#101b30', campo2: '#16243d', oro: '#d9b24c', ficha: '#1c2c45', tinta: '#eef4fa', suave: '#9fb2c8', marco: '#0d1526', titulo: '#38e6d4' }
      : { campo: '#5b1b24', campo2: '#4a141c', oro: '#dba847', ficha: '#f4ead3', tinta: '#3a1a10', suave: '#e9cf8e', marco: '#2b1915', titulo: '#f3d98b' };
  }
  function envolver(c, texto, ancho) {
    var pal = String(texto).split(/\s+/), lin = [], act = '';
    pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > ancho && act) { lin.push(act); act = w; } else act = t; });
    if (act) lin.push(act);
    return lin;
  }
  function dibujar(cv, r) {
    var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta(), F = fuentes(), C = r.contenido;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.campo); g.addColorStop(1, P.campo2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    c.strokeStyle = P.oro; c.lineWidth = 10; c.strokeRect(18, 18, W - 36, H - 36);
    c.lineWidth = 3; c.strokeRect(40, 40, W - 80, H - 80);
    /* esquinas doradas */
    c.fillStyle = P.oro; [[40, 40], [W - 40, 40], [40, H - 40], [W - 40, H - 40]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 13, 0, 7); c.fill(); });
    var y = 120, m = 90;
    c.textAlign = 'center'; c.fillStyle = P.suave; c.font = '700 26px ' + F.sans;
    if ('letterSpacing' in c) c.letterSpacing = '6px';
    c.fillText('CRÉDITOS DE LA SALA', W / 2, y);
    if ('letterSpacing' in c) c.letterSpacing = '0px';
    y += 70; c.fillStyle = P.titulo; c.font = '600 66px ' + F.serif;
    envolver(c, C.titulo, W - 2 * m).slice(0, 2).forEach(function (l) { c.fillText(l, W / 2, y); y += 72; });
    if (C.sub) { c.fillStyle = P.suave; c.font = 'italic 32px ' + F.serif; c.fillText(C.sub, W / 2, y - 14); y += 30; }
    c.fillStyle = P.oro; c.fillRect(W / 2 - 160, y, 120, 3); c.beginPath(); c.arc(W / 2, y + 1.5, 8, 0, 7); c.fill(); c.fillRect(W / 2 + 40, y, 120, 3);
    y += 40;
    /* los nombres: en fichas crema, en una o dos columnas según cuántos sean */
    var total = 0; C.bloques.forEach(function (b) { total += b.nombres.length + (b.cargo ? 1.4 : 0); });
    var abajo = H - (C.apoyo ? 230 : 120), dispo = abajo - y;
    var dos = C.bloques.length === 1 && C.bloques[0].nombres.length > 8;
    var filas = dos ? Math.ceil(C.bloques[0].nombres.length / 2) : total;
    var alto = Math.max(34, Math.min(filas <= 6 ? 96 : 70, dispo / Math.max(1, filas))), fs = Math.round(Math.min(filas <= 6 ? 42 : 34, alto * 0.5));
    /* centrado a lo alto: lo que ocupan los nombres (y los cargos) dentro del espacio que queda */
    var usado = dos ? filas * alto : 0;
    if (!dos) C.bloques.forEach(function (b) { usado += (b.cargo ? alto * (b.cargo.length > 46 ? 1.25 : 0.95) : 0) + b.nombres.length * alto + alto * 0.3; });
    y += Math.max(0, (dispo - usado) / 2);
    function ficha(x, yy, w, texto) {
      c.fillStyle = P.ficha; c.fillRect(x, yy, w, alto - 8);
      c.strokeStyle = P.oro; c.lineWidth = 2; c.strokeRect(x, yy, w, alto - 8);
      c.fillStyle = P.tinta; c.font = '600 ' + fs + 'px ' + F.serif; c.textAlign = 'center';
      var t = texto; while (c.measureText(t).width > w - 20 && t.length > 4) t = t.slice(0, -2) + '…';
      c.fillText(t, x + w / 2, yy + (alto - 8) / 2 + fs * 0.36);
    }
    if (dos) {
      var ns = C.bloques[0].nombres, mitad = Math.ceil(ns.length / 2), wC = (W - 2 * m - 24) / 2;
      ns.forEach(function (n, i) { var col = i < mitad ? 0 : 1, fila = i < mitad ? i : i - mitad; ficha(m + col * (wC + 24), y + fila * alto, wC, n); });
    } else {
      C.bloques.forEach(function (b) {
        if (b.cargo) {
          c.fillStyle = P.suave; c.font = '700 ' + Math.round(fs * 0.72) + 'px ' + F.sans; c.textAlign = 'center';
          envolver(c, b.cargo.toUpperCase(), W - 2 * m).slice(0, 2).forEach(function (l, k) { c.fillText(l, W / 2, y + alto * 0.55 + k * fs * 0.8); });
          y += alto * (b.cargo.length > 46 ? 1.25 : 0.95);
        }
        b.nombres.forEach(function (n) { ficha(m + 40, y, W - 2 * m - 80, n); y += alto; });
        y += alto * 0.3;
      });
    }
    if (C.apoyo) {
      c.textAlign = 'center'; c.fillStyle = P.suave; c.font = '700 22px ' + F.sans;
      c.font = 'italic 26px ' + F.serif;
      envolver(c, C.apoyo, W - 2 * m - 40).slice(0, 3).forEach(function (l, k) { c.fillText(l, W / 2, H - 150 + k * 32); });
    }
    c.textAlign = 'center'; c.fillStyle = P.suave; c.font = 'italic 24px ' + F.serif;
    c.fillText(ESTA_TACTIL ? 'Toca para ver los créditos completos' : 'Haz clic o pulsa E para ver los créditos completos', W / 2, H - 62);
  }

  /* ---------- pegado al muro ---------- */
  function armado(o3) {
    var rc = new THREE.Raycaster(), M = [], k = escalaM();
    o3.traverse(function (n) { if (n.isMesh && n.visible !== false) M.push(n); });
    var jug = document.getElementById('player'), ojos = jug ? jug.object3D.position.y : 3.2;
    function rayo(o, d, far) { rc.set(o, d); rc.far = far || 6; var h = rc.intersectObjects(M, false); for (var i = 0; i < h.length; i++) if (h[i].distance > 0.02) return h[i]; return null; }
    function piso(x, z) { var h = rayo(new THREE.Vector3(x, ojos, z), new THREE.Vector3(0, -1, 0), ojos + 6); return h ? h.point.y : ojos - 1.6 * k; }
    function probar(x, z, fx, fz, w, y0) {
      var dir = new THREE.Vector3(-fx, 0, -fz), tx = fz, tz = -fx, base = null, lejos = 0;
      var alturas = [y0 + 0.2 * k, y0 + 0.9 * k, y0 + 1.6 * k, y0 + 2.4 * k], lados = [-w / 2 + 0.05, -w / 4, 0, w / 4, w / 2 - 0.05];
      for (var a = 0; a < alturas.length; a++) for (var b = 0; b < lados.length; b++) {
        var hit = rayo(new THREE.Vector3(x + tx * lados[b], alturas[a], z + tz * lados[b]), dir, 3.2);
        if (!hit) return null;
        base = base == null ? hit.distance : Math.min(base, hit.distance); lejos = Math.max(lejos, hit.distance);
        if (lejos - base > 0.25) return null;
      }
      return { x: x - fx * base, z: z - fz * base, fx: fx, fz: fz };
    }
    function ubicar(l, w) {
      var x = +l.x, z = +l.z; if (!isFinite(x) || !isFinite(z)) return null;
      var y0 = piso(x, z), a = (+l.mirar || 0) * Math.PI / 180, fx = Math.sin(a), fz = Math.cos(a), tx = fz, tz = -fx;
      for (var s = 0; s <= 4.01; s += 0.25) {
        var L = s === 0 ? [0] : [s, -s];
        for (var j = 0; j < L.length; j++) { var r = probar(x + tx * L[j], z + tz * L[j], fx, fz, w, y0); if (r) { r.y0 = y0; return r; } }
      }
      return null;
    }
    function techo(x, z, y0) { var h = rayo(new THREE.Vector3(x, y0 + 0.5, z), new THREE.Vector3(0, 1, 0), 12); return h ? h.point.y : y0 + 3.1 * k; }
    return { ubicar: ubicar, k: k, piso: piso, techo: techo };
  }
  /* brillo del vidrio: una franja diagonal muy tenue */
  var texBrillo = null;
  function brillo() {
    if (texBrillo) return texBrillo;
    var cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; var c = cv.getContext('2d');
    var gr = c.createLinearGradient(0, 256, 256, 0);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.34, 'rgba(255,255,255,0)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.55)');
    gr.addColorStop(0.46, 'rgba(255,255,255,0)'); gr.addColorStop(0.56, 'rgba(255,255,255,0)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.3)'); gr.addColorStop(0.64, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = gr; c.fillRect(0, 0, 256, 256);
    texBrillo = new THREE.CanvasTexture(cv); return texBrillo;
  }
  /* medidas de la vitrina (en unidades k; k = 2 con los ojos a 3.2) */
  function medidas(k) {
    var w = 1.4 * k, h = w * 1410 / 1024;
    return { w: w, h: h, W: w + 0.24 * k, D: 0.42 * k, hb: 0.42 * k, Hc: h + 0.16 * k, th: 0.12 * k };
  }

  /* ---------- lo que acompaña a las vitrinas (data.js → muroNombres.adornos) ----------
     { tipo: "maqueta", x, z, mirar, titulo, lugar, modelo }   maqueta sobre su mueble con placa al frente: modelo "santa-ana" (el pueblo con
                                       sus tres celebraciones y el cerro al fondo) o "cerro" (solo el Cerro de Paula; acepta norte)
                                       (norte = giro de la flecha N en grados; -20 = la cima al nor-noroeste, como se ve desde Santa Ana)
     { tipo: "mesa", x, z }            mesa redonda con mantel bordado, el libro de visitas abierto, florero y veladoras, sobre un petate redondo
     { tipo: "banca", x, z, mirar }    banca de madera con respaldo; «mirar» = hacia dónde ve quien se sienta
     { tipo: "maguey", x, z }          maguey en una olla grande de barro
     { tipo: "farol", x, z }           farol de hojalata colgado del techo                                                       */
  var adornosHechos = [];
  function lienzo(w, h, pintar) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; pintar(cv.getContext('2d'), w, h); var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  var texturas = {};
  function texPetate() {
    return texturas.petate || (texturas.petate = lienzo(512, 512, function (c, W, H) {
      c.fillStyle = '#c9a66b'; c.fillRect(0, 0, W, H);
      for (var y = 0; y < H; y += 8) for (var x = 0; x < W; x += 8) {   /* tejido de palma en diagonal */
        var a = ((x + y) / 8) % 4 < 2; c.fillStyle = a ? 'rgba(120,84,36,0.28)' : 'rgba(255,240,200,0.22)'; c.fillRect(x, y, 8, a ? 3 : 8); }
      var cx = W / 2, cy = H / 2;
      [[0.49, '#7a2a1a', 0.035], [0.44, '#c0392b', 0.02], [0.405, '#1f6f5c', 0.016], [0.25, '#c0392b', 0.012]].forEach(function (b) {
        c.strokeStyle = b[1]; c.lineWidth = b[2] * W; c.beginPath(); c.arc(cx, cy, b[0] * W - b[2] * W / 2, 0, Math.PI * 2); c.stroke(); });
    }));
  }
  function texMantel() {
    if (texturas.mantel) return texturas.mantel;
    texturas.mantel = lienzo(512, 128, function (c, W, H) {
      c.fillStyle = '#f6f1e6'; c.fillRect(0, 0, W, H);
      var col = ['#c0392b', '#e67e22', '#8e44ad', '#1f6f5c', '#d81b60'];
      for (var i = 0; i < 16; i++) {   /* flores bordadas en la orilla */
        var x = (i + 0.5) * W / 16, y = H * 0.62; c.fillStyle = col[i % col.length];
        for (var p = 0; p < 6; p++) { var a = p * Math.PI / 3; c.beginPath(); c.arc(x + Math.cos(a) * 7, y + Math.sin(a) * 7, 5, 0, 7); c.fill(); }
        c.fillStyle = '#f1c40f'; c.beginPath(); c.arc(x, y, 4, 0, 7); c.fill();
        c.strokeStyle = '#2e7d32'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 14, y + 14); c.quadraticCurveTo(x - 6, y + 4, x, y + 10); c.stroke();
      }
      c.fillStyle = '#c0392b'; c.fillRect(0, H - 8, W, 4);
    });
    texturas.mantel.wrapS = THREE.RepeatWrapping; texturas.mantel.repeat.set(2, 1);
    return texturas.mantel;
  }
  function texLibro() {
    return texturas.libro || (texturas.libro = lienzo(512, 256, function (c, W, H) {
      c.fillStyle = '#f7efdc'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(W / 2 - 3, 0, 6, H);
      c.fillStyle = '#6d1a24'; c.textAlign = 'center'; c.font = 'italic 26px ' + fuentes().serif; c.fillText('Libro de visitas', W / 4, 40);
      c.font = '15px ' + fuentes().serif; c.fillText('Santa Ana Tlachiahualpa', W / 4, 64);
      c.strokeStyle = 'rgba(40,40,90,0.55)'; c.lineWidth = 1.6;
      for (var i = 0; i < 9; i++) {   /* renglones con firmas */
        var y = 96 + i * 17, x0 = W / 2 + 24; if (y > H - 14) break;
        c.beginPath(); c.moveTo(x0, y); for (var x = x0; x < W - 24 - (i % 3) * 30; x += 6) c.lineTo(x, y + Math.sin(x * 0.4 + i) * 2.5); c.stroke();
        if (i < 6) { var y2 = 90 + i * 17; c.beginPath(); c.moveTo(24, y2); for (var x2 = 24; x2 < W / 2 - 30 - (i % 2) * 40; x2 += 6) c.lineTo(x2, y2 + Math.sin(x2 * 0.5 + i * 2) * 2.5); c.stroke(); }
      }
    }));
  }

  /* ---------- maqueta del Cerro de Paula (Santa Ana Tlachiahualpa) ----------
     Lo que se sabe del cerro y se respeta en la maqueta:
       · cima a unos 2,600 m s. n. m. (2,637 m según el modelo de elevación de PeakVisor; 19.791 N, 98.917 O);
       · Santa Ana Tlachiahualpa está a su pie, al sureste (a ~2,416 m), a unos 2.5 km de la cima; San Francisco
         de Paula queda al noroeste (detrás del cerro, fuera de la maqueta);
       · el cerro se levanta ~220 m sobre el pueblo y ~300 m sobre el valle: es un cono ancho y bajo de laderas
         redondeadas y cima amplia y redonda (como domo); ocupa casi toda la maqueta y el pueblo, los árboles y las plantas van a
         escala chica para que se sienta su tamaño (el alto va exagerado, como en las maquetas de relieve);
       · ladera alta con matorral cerrado y arbolitos oscuros; a media falda una franja de tierra clara; abajo
         hileras de nopal y maguey con eucaliptos sueltos; al pie, campos de avena, nopaleras y pirules (fotos
         de Santa Ana).
     Se mira desde el pueblo, como en las fotos: el frente de la maqueta es el lado de Santa Ana y la rosa de los
     vientos del frente marca el norte. */
  /* placa grabada de las maquetas: marco doble con remaches, título que se ajusta al ancho y subtítulo */
  function texPlaca(titulo, sub) {
    var t = lienzo(1024, 220, function (c, W, H) {
      var P = paleta(), gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P.campo2 || P.campo); gr.addColorStop(1, P.campo); c.fillStyle = gr; c.fillRect(0, 0, W, H);
      c.strokeStyle = P.oro; c.lineWidth = 8; c.strokeRect(12, 12, W - 24, H - 24); c.lineWidth = 2; c.strokeRect(28, 28, W - 56, H - 56);
      c.fillStyle = P.oro; [[28, 28], [W - 28, 28], [28, H - 28], [W - 28, H - 28]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 7, 0, 7); c.fill(); });
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      var fs = 72; c.font = '600 ' + fs + 'px ' + fuentes().serif; while (c.measureText(titulo).width > W - 120 && fs > 40) { fs -= 2; c.font = '600 ' + fs + 'px ' + fuentes().serif; }
      c.fillStyle = P.titulo || P.oro; c.fillText(titulo, W / 2, 112);
      c.strokeStyle = P.oro; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 170, 134); c.lineTo(W / 2 + 170, 134); c.stroke();
      var fs2 = 32; c.font = 'italic ' + fs2 + 'px ' + fuentes().serif; while (c.measureText(sub).width > W - 120 && fs2 > 20) { fs2 -= 1; c.font = 'italic ' + fs2 + 'px ' + fuentes().serif; }
      c.fillStyle = P.suave || P.oro; c.fillText(sub, W / 2, 178);
    });
    t.anisotropy = 8; t.generateMipmaps = true; return t;
  }
  function texRosa() {
    return texturas.rosa || (texturas.rosa = lienzo(256, 256, function (c, W, H) {
      c.clearRect(0, 0, W, H); var cx = W / 2, cy = H / 2;
      c.fillStyle = 'rgba(244,234,211,0.95)'; c.beginPath(); c.arc(cx, cy, 120, 0, 7); c.fill();
      c.strokeStyle = '#8a6a2a'; c.lineWidth = 5; c.beginPath(); c.arc(cx, cy, 116, 0, 7); c.stroke();
      [0, 90, 180, 270].forEach(function (a) {
        c.save(); c.translate(cx, cy); c.rotate(a * Math.PI / 180);
        c.fillStyle = a === 0 ? '#6d1a24' : '#3a2a1a'; c.beginPath(); c.moveTo(0, -92); c.lineTo(16, 0); c.lineTo(-16, 0); c.closePath(); c.fill(); c.restore();
      });
      c.fillStyle = '#6d1a24'; c.font = '700 40px ' + fuentes().serif; c.textAlign = 'center'; c.fillText('N', cx, 44);
    }));
  }
  function maquetaCerro(g, k, madera, laton, a) {
    var semilla = 11; function azar() { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
    var Lx = 2.3 * k, Lz = 1.7 * k, hb = 0.74 * k, suelo = 0.05 * k, H = 0.46 * k, nx = 136, nz = 104;
    var y0 = hb + suelo, CX = 0.08 * k, CZ = -0.32 * k, R = 1.25 * k;
    var e = 0.6 * k;   /* escala de los detalles (casas, árboles, plantas): chicos para que el cerro se vea grande */
    /* forma de domo, como en las fotos: base ancha, laderas que se van redondeando y cima amplia y redonda
       (no de cono); un hombro largo y bajo hacia la izquierda y el lado derecho un poco más empinado */
    function domo(r) { if (r >= 1) return 0; return 0.82 * Math.pow(1 - r * r, 1.35) + 0.18 * Math.pow(1 - r, 2); }
    function perfil(r) { return domo(r); }
    function ruido(x, z) {
      return Math.sin(x * 5.3 / k + 1.3) * Math.sin(z * 4.7 / k + 0.7) * 0.6 + Math.sin(x * 11.7 / k + z * 3.1 / k) * 0.3 + Math.sin(x * 23 / k - z * 19 / k) * 0.12;
    }
    function alto(x, z) {
      var dx = x - CX, dz = z - CZ, an = Math.atan2(dz, dx);
      var Rx = R * (1 - 0.1 * Math.cos(an)) * (1 + 0.04 * Math.sin(an * 3 + 2)), Rz = R * 0.78 * (1 + 0.05 * Math.sin(an * 2 + 0.6));   /* más ancho que hondo; derecha más empinada */
      var r = Math.hypot(dx / Rx, dz / Rz), m = domo(r);
      var hombro = domo(Math.hypot((x + 0.78 * k) / (0.72 * k), (z + 0.28 * k) / (0.5 * k))) * 0.42;   /* hombro largo de la izquierda (primera foto) */
      var loma2 = domo(Math.hypot((x - 0.98 * k) / (0.45 * k), (z + 0.55 * k) / (0.4 * k))) * 0.14;
      var base = Math.max(m, hombro, loma2) + Math.min(m, hombro) * 0.25;
      var llano = Math.max(0, -z / Lz) * 0.035;                                         /* el valle sube un poco hacia el cerro */
      var canada = -0.03 * Math.exp(-Math.pow((an + 1.0) * 3, 2)) * Math.sin(Math.min(1, r) * Math.PI);   /* cañadita en la ladera */
      return H * (base + llano + canada + ruido(x, z) * 0.012 * Math.min(1, base * 5));
    }
    function hS(x, z) { return alto(x, z) / H; }
    function pueblo(x, z) { return x > 0.6 * k && z > 0.66 * k; }
    function nopalera(x, z) { return x > 0.3 * k && z > 0.5 * k && z < 0.64 * k; }
    var pos = [], col = [], idx = [], cc = new THREE.Color();
    function color(x, z, s) {
      var n = ruido(x * 3, z * 3), frente = (z - CZ) > -0.15 * k;
      if (s > 0.5) cc.set(n > 0.25 ? '#2c3a1c' : (n < -0.3 ? '#4a5530' : '#3a4826'));             /* matorral cerrado de la cima */
      else if (s > 0.42) cc.set(n > 0.1 ? '#3f4b29' : '#56603a');
      else if (s > 0.35 && frente) cc.set(n > 0.3 ? '#a68d5e' : '#bba277');                      /* franja de tierra clara */
      else if (s < 0.2 && pueblo(x, z)) cc.set(n > 0 ? '#a89474' : '#9c8868');                  /* calles de tierra del pueblo */
      else if (s < 0.24 && nopalera(x, z)) cc.set('#7b6b4b');                                    /* tierra de la nopalera */
      else if (s > 0.12) {
        if (frente || x > 0) cc.set(Math.sin(alto(x, z) / k * 240) > 0.1 ? '#8c7b56' : '#6e7442');  /* hileras de nopal y maguey: surcos de tierra y verde olivo (nada azulado, que no parezca agua) */
        else cc.set(n > 0 ? '#5d6a3d' : '#6f7a48');                                                /* pastizal con matas */
      }
      else if (s > 0.1) cc.set(n > 0 ? '#76844a' : '#8a9152');                                   /* pasto verde al pie */
      else if (z > 0.1 * k) cc.set(n > 0.3 ? '#b8924a' : (n < -0.3 ? '#d8b86e' : '#c9a45a'));   /* avena dorada */
      else cc.set(n > 0.2 ? '#8a8a55' : (n < -0.2 ? '#a39a62' : '#958f5a'));                     /* llano al pie del cerro */
      cc.offsetHSL(0, 0, (azar() - 0.5) * 0.035);
      return cc;
    }
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) {
      var x = -Lx / 2 + Lx * i / nx, z = -Lz / 2 + Lz * j / nz, h = alto(x, z);
      pos.push(x, y0 + h, z); var c = color(x, z, h / H); col.push(c.r, c.g, c.b);
    }
    for (var j2 = 0; j2 < nz; j2++) for (var i2 = 0; i2 < nx; i2++) { var p = j2 * (nx + 1) + i2; idx.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
    /* orillas cortadas: capas de tierra hasta la base (tepetate claro abajo, tierra oscura arriba) */
    function orilla(puntos) {
      puntos.forEach(function (q, t) {
        var h = alto(q[0], q[1]), b = pos.length / 3, capas = [[y0 + h, '#5a3e26'], [y0 + h * 0.55 - 0.01 * k, '#7a5a3a'], [hb + 0.02 * k, '#b49a74'], [hb, '#a88e68']];
        capas.forEach(function (cp) { pos.push(q[0], Math.min(cp[0], y0 + h), q[1]); cc.set(cp[1]); col.push(cc.r, cc.g, cc.b); });
        if (t < puntos.length - 1) for (var e = 0; e < 3; e++) { var v = b + e; idx.push(v, v + 1, v + 4, v + 4, v + 1, v + 5); }
      });
    }
    var A1 = [], B1 = [], C1 = [], D1 = [];
    for (var u = 0; u <= nx; u++) { A1.push([-Lx / 2 + Lx * u / nx, Lz / 2]); B1.push([Lx / 2 - Lx * u / nx, -Lz / 2]); }
    for (var w = 0; w <= nz; w++) { C1.push([Lx / 2, Lz / 2 - Lz * w / nz]); D1.push([-Lx / 2, -Lz / 2 + Lz * w / nz]); }
    [A1, B1, C1, D1].forEach(orilla);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    var terreno = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); terreno.name = 'sincol_creditos_maqueta'; g.add(terreno);
    /* mueble */
    function caja(w, h, d, m, x, y, z) { var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.name = 'sincol_creditos'; g.add(o); return o; }
    var oscura = new THREE.MeshLambertMaterial({ color: '#2a1810' });
    caja(Lx + 0.14 * k, 0.07 * k, Lz + 0.14 * k, oscura, 0, 0.035 * k, 0);
    caja(Lx + 0.06 * k, hb - 0.11 * k, Lz + 0.06 * k, madera, 0, 0.07 * k + (hb - 0.11 * k) / 2, 0);
    caja(Lx + 0.12 * k, 0.04 * k, Lz + 0.12 * k, oscura, 0, hb - 0.02 * k, 0);
    caja(Lx + 0.13 * k, 0.018 * k, Lz + 0.13 * k, laton, 0, hb - 0.045 * k, 0);
    [-1, 1].forEach(function (u) { [-1, 1].forEach(function (v) { caja(0.08 * k, hb - 0.1 * k, 0.08 * k, oscura, u * (Lx / 2 + 0.02 * k), hb / 2, v * (Lz / 2 + 0.02 * k)); }); });
    var frenteM = Lz / 2 + 0.03 * k;
    caja(0.98 * k, 0.235 * k, 0.014 * k, laton, 0, hb * 0.58, frenteM + 0.007 * k);
    var placa = new THREE.Mesh(new THREE.PlaneGeometry(0.94 * k, 0.202 * k), new THREE.MeshBasicMaterial({ map: texPlaca(a.titulo || 'Cerro de Paula', a.lugar || 'Santa Ana Tlachiahualpa · cima a unos 2,600 m s. n. m.'), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    placa.position.set(0, hb * 0.58, frenteM + 0.018 * k); placa.name = 'sincol_creditos'; g.add(placa);
    /* rosa de los vientos al frente, junto a la placa: se mira desde Santa Ana hacia la cima, que queda al
       nor-noroeste (~20° al oeste del norte), así que la flecha N se inclina 20° a la derecha */
    var rosa = new THREE.Mesh(new THREE.CircleGeometry(0.085 * k, 32), new THREE.MeshBasicMaterial({ map: texRosa(), transparent: true, toneMapped: false }));
    rosa.rotation.z = (a.norte != null ? +a.norte : -20) * Math.PI / 180;
    rosa.position.set(-0.72 * k, hb * 0.58, Lz / 2 + 0.036 * k); rosa.name = 'sincol_creditos'; g.add(rosa);
    var aro = new THREE.Mesh(new THREE.CylinderGeometry(0.095 * k, 0.095 * k, 0.012 * k, 32), laton); aro.rotation.x = Math.PI / 2; aro.position.set(-0.72 * k, hb * 0.58, Lz / 2 + 0.03 * k - 0.006 * k); aro.name = 'sincol_creditos'; g.add(aro);
    /* piezas repetidas (instancias) */
    var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), Pv = new THREE.Vector3();
    function grupo(geoI, colorI, lista) {
      if (!lista.length) return;
      var im = new THREE.InstancedMesh(geoI, new THREE.MeshLambertMaterial({ color: colorI }), lista.length); im.name = 'sincol_creditos_maqueta';
      lista.forEach(function (o, n) { Pv.set(o[0], o[1], o[2]); E.set(o[6] || 0, o[3] || 0, o[7] || 0); Q.setFromEuler(E); S.set(o[4], o[5], o[8] == null ? o[4] : o[8]); M4.compose(Pv, Q, S); im.setMatrixAt(n, M4); });
      im.instanceMatrix.needsUpdate = true; g.add(im);
    }
    function sobre(x, z) { return y0 + alto(x, z); }
    function dentro(x, z, m) { m = m == null ? 0.03 * k : m; return Math.abs(x) < Lx / 2 - m && Math.abs(z) < Lz / 2 - m; }
    /* matorral: muy cerrado arriba, más ralo hacia abajo */
    var bola = new THREE.IcosahedronGeometry(1, 1), m1 = [], m2 = [], m3 = [];
    for (var n1 = 0; n1 < 6000 && m1.length + m2.length + m3.length < 1900; n1++) {
      var mx = (azar() - 0.5) * Lx, mz = (azar() - 0.5) * Lz, s1 = hS(mx, mz);
      if (!dentro(mx, mz) || pueblo(mx, mz) || nopalera(mx, mz)) continue;
      var dens = s1 > 0.48 ? 1 : s1 > 0.42 ? 0.6 : s1 > 0.12 && (mz - CZ) < -0.15 * k && mx < 0 ? 0.35 : s1 > 0.12 ? 0.05 : 0.012;
      if (azar() > dens) continue;
      var r1 = (0.01 + azar() * 0.014) * e * (s1 > 0.42 ? 1 : 0.8), q = azar();
      (q < 0.45 ? m1 : q < 0.85 ? m2 : m3).push([mx, sobre(mx, mz) + r1 * 0.45, mz, azar() * 6, r1, r1 * 0.75]);
    }
    grupo(bola, '#223016', m1); grupo(bola, '#34431f', m2); grupo(bola, '#4f5a2f', m3);
    /* hileras de magueyes y nopales siguiendo la curva del cerro en la falda del frente */
    var roseta = new THREE.ConeGeometry(1, 1, 7), penca = new THREE.SphereGeometry(1, 8, 6), mag = [], np1 = [], np2 = [];
    for (var anil = 0.13; anil < 0.35; anil += 0.022) {
      for (var ang = -Math.PI * 0.05; ang < Math.PI * 1.05; ang += 0.009) {
        /* busca a lo largo del rayo el punto con esa altura relativa */
        var lo = 0, hi = 1.6 * k, dx = Math.cos(ang), dz = Math.sin(ang);
        for (var it = 0; it < 18; it++) { var md = (lo + hi) / 2; if (hS(CX + dx * md, CZ + dz * md) > anil) lo = md; else hi = md; }
        var px = CX + dx * lo + (azar() - 0.5) * 0.006 * k, pz = CZ + dz * lo;
        if (!dentro(px, pz, 0.05 * k) || azar() < 0.4) continue;
        var py = sobre(px, pz);
        if (anil < 0.24 && ang > 0.2 && ang < 2.2) {   /* nopal en la parte baja del frente (foto de las nopaleras) */
          for (var pp = 0; pp < 3; pp++) { var aa = azar() * 6.28; (azar() < 0.5 ? np1 : np2).push([px + Math.cos(aa) * 0.004 * e, py + (0.012 + pp * 0.008) * e, pz + Math.sin(aa) * 0.004 * e, aa, 0.009 * e, 0.012 * e, (azar() - 0.5) * 0.5, (azar() - 0.5) * 0.6, 0.0025 * e]); }
        } else mag.push([px, py + 0.007 * e, pz, azar() * 6, 0.012 * e, 0.016 * e]);
      }
    }
    grupo(roseta, '#7f8f58', mag);
    /* nopalera del frente: plantas grandes de varias pencas */
    for (var nz2 = 0.52 * k; nz2 < 0.63 * k; nz2 += 0.03 * k) for (var nx2 = 0.33 * k; nx2 < Lx / 2 - 0.04 * k; nx2 += 0.032 * k) {
      var bx = nx2 + (azar() - 0.5) * 0.01 * k, bz = nz2 + (azar() - 0.5) * 0.008 * k, by = sobre(bx, bz);
      for (var p3 = 0; p3 < 7; p3++) {
        var niv = p3 < 3 ? 0 : p3 < 6 ? 1 : 2, a3 = azar() * 6.28, sep = (0.004 + niv * 0.007) * e;
        (azar() < 0.5 ? np1 : np2).push([bx + Math.cos(a3) * sep, by + (0.018 + niv * 0.022) * e, bz + Math.sin(a3) * sep, a3, 0.013 * e, 0.018 * e, (azar() - 0.5) * 0.5, (azar() - 0.5) * 0.8, 0.0035 * e]);
      }
    }
    grupo(penca, '#66843f', np1); grupo(penca, '#84a052', np2);
    /* avena dorada */
    var espiga = new THREE.ConeGeometry(1, 1, 5), av = [];
    for (var n3 = 0; n3 < 6000 && av.length < 700; n3++) {
      var ax = (azar() - 0.5) * Lx, az = 0.1 * k + azar() * (Lz / 2 - 0.1 * k);
      if (!dentro(ax, az) || pueblo(ax, az) || nopalera(ax, az) || hS(ax, az) > 0.1) continue;
      av.push([ax, sobre(ax, az) + 0.008 * e, az, azar() * 6, 0.005 * e, 0.018 * e + azar() * 0.008 * e, (azar() - 0.5) * 0.3]);
    }
    grupo(espiga, '#d8b766', av);
    /* cerca de piedra entre el campo y el llano */
    var piedra = new THREE.DodecahedronGeometry(1, 0), cerca = [];
    for (var ca = Math.PI * 0.5; ca < Math.PI * 1.05; ca += 0.006) {   /* sigue la curva de nivel del pie del cerro, del frente hacia la izquierda */
      var lo2 = 0, hi2 = 2 * k, ux = Math.cos(ca), uz = Math.sin(ca);
      for (var it2 = 0; it2 < 18; it2++) { var md2 = (lo2 + hi2) / 2; if (hS(CX + ux * md2, CZ + uz * md2) > 0.1) lo2 = md2; else hi2 = md2; }
      var qx = CX + ux * lo2, qz = CZ + uz * lo2;
      if (!dentro(qx, qz, 0.04 * k)) continue;
      for (var cy = 0; cy < 2; cy++) cerca.push([qx, sobre(qx, qz) + (0.005 + cy * 0.009) * e, qz, azar() * 6, 0.008 * e, 0.006 * e, azar(), azar()]);
    }
    grupo(piedra, '#8d867a', cerca);
    /* el pie del pueblo de Santa Ana: casitas de azotea plana, de colores, con tinaco */
    var muros = ['#efe6d6', '#e8c9a0', '#d98c6a', '#f1dcb0', '#c9b8a6', '#e7a0a0', '#b9d0c8'], casas = {};
    for (var hz = 0.69 * k; hz < Lz / 2 - 0.03 * k; hz += 0.036 * k) for (var hx = 0.63 * k; hx < Lx / 2 - 0.03 * k; hx += 0.039 * k) {
      if (azar() < 0.4 || (Math.abs(hx - 0.86 * k) < 0.018 * k)) continue;   /* lotes vacíos y la calle principal */
      var cw = (0.03 + azar() * 0.02) * e, cd = (0.03 + azar() * 0.015) * e, ch = (0.018 + (azar() < 0.3 ? 0.016 : 0)) * e;
      var ex = hx + (azar() - 0.5) * 0.012 * k, ez = hz + (azar() - 0.5) * 0.01 * k, ey = sobre(ex, ez), cm = muros[Math.floor(azar() * muros.length)];
      (casas[cm] = casas[cm] || []).push([ex, ey + ch / 2, ez, (azar() - 0.5) * 0.15, cw, ch, 0, 0, cd]);
      if (azar() < 0.6) (casas['#2b2b2b'] = casas['#2b2b2b'] || []).push([ex + cw * 0.25, ey + ch + 0.004 * e, ez - cd * 0.2, 0, 0.005 * e, 0.008 * e, 0, 0, 0.005 * e]);
    }
    var cubo = new THREE.BoxGeometry(1, 1, 1);
    Object.keys(casas).forEach(function (cm) { grupo(cubo, cm, casas[cm]); });
    /* árboles: eucaliptos en la falda, encinos y palos dulces en el cerro, pirules en el llano */
    var tronco = new THREE.MeshLambertMaterial({ color: '#5a4636' }), copaE = new THREE.MeshLambertMaterial({ color: '#5a7350' }), copaP = new THREE.MeshLambertMaterial({ color: '#3d5236' }), copaO = new THREE.MeshLambertMaterial({ color: '#2b3d22' });
    function arbol(x, z, tipo, t) {
      if (!dentro(x, z, 0.05 * k)) return; var y = sobre(x, z), e = (t || 1) * k * 0.6;
      var alto2 = tipo === 'euc' ? 0.12 * e : tipo === 'pirul' ? 0.06 * e : 0.035 * e;
      var tr = new THREE.Mesh(new THREE.CylinderGeometry(0.003 * e, 0.005 * e, alto2, 6), tronco); tr.position.set(x, y + alto2 / 2, z); tr.name = 'sincol_creditos_maqueta'; g.add(tr);
      var nb = tipo === 'euc' ? 4 : tipo === 'pirul' ? 6 : 3;
      for (var b = 0; b < nb; b++) {
        var cp = new THREE.Mesh(bola, tipo === 'euc' ? copaE : tipo === 'pirul' ? copaP : copaO), rr = tipo === 'pirul' ? 0.028 * e : tipo === 'euc' ? 0.02 * e : 0.02 * e;
        var an = b * 2.4 + azar(), di = b ? rr * 0.7 : 0;
        if (tipo === 'euc') cp.position.set(x + Math.cos(an) * rr * 0.35, y + alto2 * (0.55 + b * 0.14), z + Math.sin(an) * rr * 0.35);
        else cp.position.set(x + Math.cos(an) * di, y + alto2 + (tipo === 'pirul' ? -b * 0.007 * e : 0.004 * e), z + Math.sin(an) * di);
        cp.scale.set(rr, tipo === 'pirul' ? rr * 1.15 : rr * 0.85, rr); cp.name = 'sincol_creditos_maqueta'; g.add(cp);
      }
    }
    [[-0.5, 0.12], [-0.36, 0.2], [-0.18, 0.26], [0.1, 0.25], [0.32, 0.18], [0.55, 0.06], [0.7, -0.02], [-0.66, 0.05], [0.42, 0.13]].forEach(function (q) { arbol(q[0] * k, q[1] * k, 'euc', 0.9 + azar() * 0.3); });
    for (var t4 = 0; t4 < 40; t4++) { var ox = (azar() - 0.5) * Lx, oz = (azar() - 0.5) * Lz; if (hS(ox, oz) > 0.3 && hS(ox, oz) < 0.9) arbol(ox, oz, 'encino', 0.8 + azar() * 0.5); }
    [[-1.0, 0.76], [-0.55, 0.8], [0.2, 0.78], [-1.04, 0.5], [1.02, 0.45], [-0.2, 0.72], [0.45, 0.76]].forEach(function (q) { arbol(q[0] * k, q[1] * k, 'pirul', 0.9 + azar() * 0.3); });
    return { ancho: Lx + 0.14 * k, fondo: Lz + 0.14 * k, alto: y0 + H };
  }
  /* ---------- maqueta del pueblo de Santa Ana Tlachiahualpa con sus tres celebraciones ----------
     Escala de maqueta (~1:35): toda la maqueta es el pueblo, con sus calles, sus casas y la milpa de la orilla,
     y tres escenas en lugares distintos,
     como las cuentan las fotos y los textos de la sala (data.js):
       · El Torito: la danza del torito pinto en el atrio de la iglesia de Santa Ana (junto a la plaza: la danza
         va de la plaza al atrio), con el torito, los arrieros,
         el mariscal de campo y el caporal, y la gente mirando (la danza recorre de la plaza al atrio);
       · Día de Muertos: la ofrenda en el kiosco de la plaza principal, con la gente cantando con sus velas;
       · La Preciosa Sangre de Cristo: el recorrido por la calle, con la cruz adornada en sus andas cargada por
         cuatro hombres, la música adelante y la gente detrás con flores y velas.
     El acomodo del pueblo es ilustrativo (no es un plano), y la iglesia es genérica. */
  function texLetrero(texto) {
    return lienzo(512, 128, function (c, W, H) {
      var P = paleta(); c.fillStyle = P.campo || '#5b1b24'; c.fillRect(0, 0, W, H);
      c.strokeStyle = P.oro; c.lineWidth = 6; c.strokeRect(8, 8, W - 16, H - 16);
      c.fillStyle = P.oro; c.textAlign = 'center'; c.font = '600 ' + (texto.length > 22 ? 34 : 46) + 'px ' + fuentes().serif; c.fillText(texto, W / 2, H / 2 + 14);
    });
  }
  function maquetaSantaAna(g, k, madera, laton, a) {
    var semilla = 23; function azar() { semilla = (semilla * 16807) % 2147483647; return (semilla - 1) / 2147483646; }
    function elige(l) { return l[Math.floor(azar() * l.length)]; }
    var Lx = 2.3 * k, Lz = 1.7 * k, hb = 0.74 * k, suelo = 0.05 * k, nx = 140, nz = 104, y0 = hb + suelo;
    /* ----- dónde va cada cosa (coordenadas de la maqueta; +z = el frente, hacia quien mira) ----- */
    /* Como es Santa Ana: la iglesia al centro del pueblo con su atrio, y enfrente la plaza con el kiosco;
       alrededor, manzanas de casas grises de block y la calle por donde pasa el recorrido de la Preciosa Sangre. */
    var IG = { x0: -0.33 * k, x1: 0.33 * k, z0: -0.48 * k, z1: 0.24 * k };         /* iglesia y atrio (al centro) */
    var PL = { x0: -0.34 * k, x1: 0.34 * k, z0: 0.32 * k, z1: 0.8 * k };           /* plaza principal con el kiosco (enfrente) */
    var CA = { x: 0.72 * k, w: 0.09 * k, z0: -Lz / 2, z1: Lz / 2 };               /* calle del recorrido */
    var calleAtras = { z: -0.53 * k, w: 0.07 * k }, calleFrente = { z: 0.28 * k, w: 0.07 * k }, calleFondo = { z: -9 * k, w: 0 };
    var laterales = [-0.4 * k, 0.4 * k], anchoLat = 0.07 * k;                    /* calles a los lados de la iglesia y la plaza */
    function en(R, x, z) { return x > R.x0 && x < R.x1 && z > R.z0 && z < R.z1; }
    /* ----- terreno: el pueblo en el llano (sin el cerro: toda la maqueta es Santa Ana) ----- */
    function domo(r) { if (r >= 1) return 0; return 0.82 * Math.pow(1 - r * r, 1.35) + 0.18 * Math.pow(1 - r, 2); }
    function cerro() { return 0; }
    var HC = 0.46 * k;   /* lo más alto: la cruz del campanario */
    function alto(x, z) { var c = cerro(x, z); return HC * c + (c > 0.02 ? 0.004 * k * Math.sin(x * 17 / k) * Math.sin(z * 13 / k) : 0); }
    function ruido(x, z) { return Math.sin(x * 37 / k + 1.3) * Math.sin(z * 29 / k + 0.7) + 0.5 * Math.sin(x * 71 / k + z * 53 / k); }
    var cc = new THREE.Color();
    function color(x, z) {
      var s = cerro(x, z), n = ruido(x, z);
      if (s > 0.5) return cc.set(n > 0.4 ? '#2c3a1c' : (n < -0.4 ? '#4a5530' : '#3a4826'));
      if (s > 0.4) return cc.set(n > 0 ? '#3f4b29' : '#56603a');
      if (s > 0.32) return cc.set(n > 0.3 ? '#a68d5e' : '#bba277');
      if (s > 0.1) return cc.set(Math.sin(s * 150) > 0.1 ? '#8c7b56' : '#6e7442');
      if (en(IG, x, z) && z > IG.z1 - 0.29 * k) return cc.set(n > 0.5 ? '#c9b58f' : '#d3c19c');                 /* atrio */
      if (en(IG, x, z)) return cc.set(n > 0.3 ? '#b8a684' : '#c2b08c');                                         /* terreno de la iglesia */
      if (en(PL, x, z)) return cc.set((Math.floor(x / (0.03 * k)) + Math.floor(z / (0.03 * k))) % 2 ? '#cbb99b' : '#c3b090');   /* plaza enlosada */
      if (Math.abs(x - CA.x) < CA.w / 2 && z > CA.z0) return cc.set(n > 0 ? '#8f8a80' : '#99948a');            /* calle del recorrido */
      if (Math.abs(z - calleAtras.z) < calleAtras.w / 2 || Math.abs(z - calleFrente.z) < calleFrente.w / 2 || laterales.some(function (lx) { return Math.abs(x - lx) < anchoLat / 2; })) return cc.set(n > 0 ? '#8f8a80' : '#99948a');   /* calles con pavimento */
      return cc.set(n > 0.2 ? '#9c8a68' : '#a69270');                                               /* solares */
    }
    var pos = [], col = [], idx = [];
    for (var j = 0; j <= nz; j++) for (var i = 0; i <= nx; i++) {
      var x = -Lx / 2 + Lx * i / nx, z = -Lz / 2 + Lz * j / nz;
      pos.push(x, y0 + alto(x, z), z); var c = color(x, z); c.offsetHSL(0, 0, (azar() - 0.5) * 0.03); col.push(c.r, c.g, c.b);
    }
    for (var j2 = 0; j2 < nz; j2++) for (var i2 = 0; i2 < nx; i2++) { var p = j2 * (nx + 1) + i2; idx.push(p, p + nx + 1, p + 1, p + 1, p + nx + 1, p + nx + 2); }
    function orilla(puntos) {
      puntos.forEach(function (q, t) {
        var h = alto(q[0], q[1]), b = pos.length / 3, capas = [[y0 + h, '#5a3e26'], [y0 + h * 0.55 - 0.01 * k, '#7a5a3a'], [hb + 0.02 * k, '#b49a74'], [hb, '#a88e68']];
        capas.forEach(function (cp) { pos.push(q[0], Math.min(cp[0], y0 + h), q[1]); cc.set(cp[1]); col.push(cc.r, cc.g, cc.b); });
        if (t < puntos.length - 1) for (var e2 = 0; e2 < 3; e2++) { var v = b + e2; idx.push(v, v + 1, v + 4, v + 4, v + 1, v + 5); }
      });
    }
    var A1 = [], B1 = [], C1 = [], D1 = [];
    for (var u = 0; u <= nx; u++) { A1.push([-Lx / 2 + Lx * u / nx, Lz / 2]); B1.push([Lx / 2 - Lx * u / nx, -Lz / 2]); }
    for (var w = 0; w <= nz; w++) { C1.push([Lx / 2, Lz / 2 - Lz * w / nz]); D1.push([-Lx / 2, -Lz / 2 + Lz * w / nz]); }
    [A1, B1, C1, D1].forEach(orilla);
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx); geo.computeVertexNormals();
    var terreno = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); terreno.name = 'sincol_creditos_maqueta'; g.add(terreno);
    /* ----- mueble y placa ----- */
    function caja(w2, h2, d2, m, x2, y2, z2) { var o = new THREE.Mesh(new THREE.BoxGeometry(w2, h2, d2), m); o.position.set(x2, y2, z2); o.name = 'sincol_creditos'; g.add(o); return o; }
    var oscura = new THREE.MeshLambertMaterial({ color: '#2a1810' });
    caja(Lx + 0.14 * k, 0.07 * k, Lz + 0.14 * k, oscura, 0, 0.035 * k, 0);
    caja(Lx + 0.06 * k, hb - 0.11 * k, Lz + 0.06 * k, madera, 0, 0.07 * k + (hb - 0.11 * k) / 2, 0);
    caja(Lx + 0.12 * k, 0.04 * k, Lz + 0.12 * k, oscura, 0, hb - 0.02 * k, 0);
    caja(Lx + 0.13 * k, 0.018 * k, Lz + 0.13 * k, laton, 0, hb - 0.045 * k, 0);
    [-1, 1].forEach(function (u2) { [-1, 1].forEach(function (v2) { caja(0.08 * k, hb - 0.1 * k, 0.08 * k, oscura, u2 * (Lx / 2 + 0.02 * k), hb / 2, v2 * (Lz / 2 + 0.02 * k)); }); });
    /* placa: el marco de latón sale del mueble y la placa va un poco delante, para que no se peleen las texturas */
    var frenteM = Lz / 2 + 0.03 * k;
    caja(0.98 * k, 0.235 * k, 0.014 * k, laton, 0, hb * 0.58, frenteM + 0.007 * k);
    var placa = new THREE.Mesh(new THREE.PlaneGeometry(0.94 * k, 0.202 * k), new THREE.MeshBasicMaterial({ map: texPlaca(a.titulo || 'Santa Ana Tlachiahualpa', a.lugar || 'La Danza del Torito Pinto · Día de Muertos · La Preciosa Sangre de Cristo'), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    placa.position.set(0, hb * 0.58, frenteM + 0.018 * k); placa.name = 'sincol_creditos'; g.add(placa);

    /* ----- piezas repetidas: todo se junta por forma y color en mallas de instancias ----- */
    var G = { cubo: new THREE.BoxGeometry(1, 1, 1), bola: new THREE.IcosahedronGeometry(1, 1), cil: new THREE.CylinderGeometry(1, 1, 1, 10), cil8: new THREE.CylinderGeometry(1, 1, 1, 8), cono: new THREE.ConeGeometry(1, 1, 10), cono8: new THREE.ConeGeometry(1, 1, 8) };
    var lotes = {};
    function pon(forma, colorP, x2, y2, z2, sx, sy, sz, ry, rx, rz) { var key = forma + '|' + colorP; (lotes[key] = lotes[key] || []).push([x2, y2, z2, sx, sy, sz, ry || 0, rx || 0, rz || 0]); }
    function piso(x2, z2) { return y0 + alto(x2, z2); }
    var U = 0.001 * k;   /* un «milímetro» de maqueta, para medir las figuras */
    /* gira un punto (lx, lz) alrededor de (x, z) según ry */
    function gira(x2, z2, ry, lx, lz) { var c2 = Math.cos(ry), s2 = Math.sin(ry); return [x2 + lx * c2 + lz * s2, z2 - lx * s2 + lz * c2]; }
    var PIEL = ['#c68e65', '#a8714e', '#8d5a3b', '#d9a47c', '#b57c56'], PELO = ['#1e1610', '#2a1e16', '#3a2a1e', '#d8d2c8'];
    var ROPA = ['#c0392b', '#2e6e9e', '#f2efe6', '#7d3c98', '#e67e22', '#1f6f5c', '#d81b60', '#5d4037', '#f1c40f', '#34495e', '#9e9e9e'];
    var PANT = ['#2b2f3a', '#3b3b3b', '#4a3b2a', '#1f2a44', '#6b6b6b'];
    /* una persona: tipo 'h' (pantalón) o 'm' (falda); o = { ropa, pant, sombrero, rebozo, vela, flores, brazos: 'arriba' | 'carga' } */
    function persona(x2, z2, ry, o) {
      o = o || {}; var y = piso(x2, z2), ropa = o.ropa || elige(ROPA), piel = elige(PIEL), m = o.tipo === 'm';
      if (m) pon('cono', o.falda || elige(['#5d2a6e', '#1f3a5f', '#7b241c', '#2e4d3a', '#4a3b2a', '#8e5a2a']), x2, y + 13 * U, z2, 11 * U, 27 * U, 11 * U, ry);
      else { var pl = gira(x2, z2, ry, -3.2 * U, 0), pr = gira(x2, z2, ry, 3.2 * U, 0), pc = o.pant || elige(PANT); pon('cubo', pc, pl[0], y + 12.5 * U, pl[1], 5 * U, 25 * U, 6 * U, ry); pon('cubo', pc, pr[0], y + 12.5 * U, pr[1], 5 * U, 25 * U, 6 * U, ry); }
      pon('cubo', ropa, x2, y + 34 * U, z2, 15 * U, 19 * U, 9 * U, ry);
      if (o.rebozo) pon('cubo', o.rebozo, x2, y + 38 * U, z2, 17 * U, 11 * U, 10.5 * U, ry);
      [-1, 1].forEach(function (s3) {
        var pb = gira(x2, z2, ry, s3 * 10 * U, (o.brazos === 'carga' ? 0 : o.brazos === 'adelante' ? 4 * U : 0));
        if (o.brazos === 'arriba' || o.brazos === 'carga') pon('cubo', ropa, pb[0], y + 47 * U, pb[1], 4 * U, 16 * U, 4.5 * U, ry, 0, -s3 * 0.15);
        else pon('cubo', ropa, pb[0], y + 34 * U, pb[1], 4 * U, 18 * U, 4.5 * U, ry, o.brazos === 'adelante' ? -0.7 : 0, 0);
      });
      pon('bola', piel, x2, y + 50 * U, z2, 5.5 * U, 6 * U, 5.5 * U);
      if (o.sombrero) { pon('cil', o.sombrero, x2, y + 56 * U, z2, 11 * U, 1.5 * U, 11 * U); pon('cil', o.sombrero, x2, y + 59 * U, z2, 5 * U, 6 * U, 5 * U); }
      else pon('bola', m ? elige(PELO.slice(0, 3)) : elige(PELO), x2, y + 52.5 * U, z2, 5.8 * U, 4 * U, 5.8 * U);
      if (m && !o.sombrero) { var tr = gira(x2, z2, ry, 0, -5 * U); pon('bola', '#1e1610', tr[0], y + 46 * U, tr[1], 2.5 * U, 7 * U, 2.5 * U); }   /* trenza */
      var mano = gira(x2, z2, ry, 7 * U, 8 * U);
      if (o.vela) { pon('cil8', '#f6f0e0', mano[0], y + 34 * U, mano[1], 1.6 * U, 12 * U, 1.6 * U); pon('luz', '#ffd27a', mano[0], y + 42 * U, mano[1], 1.8 * U, 3.5 * U, 1.8 * U); }
      if (o.flores) { pon('cil8', '#3f6b2a', mano[0], y + 36 * U, mano[1], 0.8 * U, 12 * U, 0.8 * U); for (var f2 = 0; f2 < 4; f2++) pon('bola', o.flores, mano[0] + (azar() - 0.5) * 5 * U, y + 43 * U + azar() * 3 * U, mano[1] + (azar() - 0.5) * 5 * U, 2.6 * U, 2.6 * U, 2.6 * U); }
      if (o.instrumento) { pon('cil8', '#d9b24c', mano[0], y + 40 * U, mano[1], 2.2 * U, 12 * U, 2.2 * U, 0, 1.2); pon('cono8', '#d9b24c', mano[0], y + 44 * U, mano[1] + 6 * U, 4 * U, 5 * U, 4 * U, 0, 1.57); }
    }
    /* una casa de azotea plana con su puerta y su ventana hacia la calle (frente = +z local) */
    function casa(x2, z2, w2, d2, h2, ry, colorC) {
      var y = piso(x2, z2); pon('cubo', colorC, x2, y + h2 / 2, z2, w2, h2, d2, ry);
      pon('cubo', elige(['#c7c5be', '#bdbbb4', '#d0cec7']), x2, y + h2 + 2 * U, z2, w2 + 2 * U, 4 * U, d2 + 2 * U, ry);   /* azotea de concreto con su pretil */
      var pu = gira(x2, z2, ry, -w2 * 0.2, d2 / 2 + 0.6 * U); pon('cubo', elige(['#5d3a1e', '#2e4d6e', '#6e2e2e', '#3d3d3d']), pu[0], y + 13 * U, pu[1], 12 * U, 26 * U, 1.5 * U, ry);
      var ve = gira(x2, z2, ry, w2 * 0.22, d2 / 2 + 0.6 * U); pon('cubo', '#3a4a58', ve[0], y + h2 * 0.55, ve[1], 14 * U, 12 * U, 1.5 * U, ry);
      if (azar() < 0.55) { var ti = gira(x2, z2, ry, w2 * 0.3, -d2 * 0.25); pon('cil', '#2b2b2b', ti[0], y + h2 + 9 * U, ti[1], 6 * U, 12 * U, 6 * U); }
    }
    /* casas grises de block, como las de Santa Ana: unas con aplanado y otras con el block a la vista */
    var COLORES = ['#9c9b96', '#a9a8a2', '#8e8f8b', '#b5b3ac', '#a19d95', '#979a98', '#bcbab3', '#8a8782'];
    /* árboles redondos (fresnos y pirules) */
    function arbolito(x2, z2, t) { var y = piso(x2, z2), e2 = (t || 1) * k; pon('cil8', '#5a4636', x2, y + 0.03 * e2, z2, 0.004 * e2, 0.06 * e2, 0.004 * e2); for (var b2 = 0; b2 < 4; b2++) pon('bola', b2 % 2 ? '#3d5a30' : '#4d6b3a', x2 + (azar() - 0.5) * 0.02 * e2, y + 0.075 * e2 + azar() * 0.015 * e2, z2 + (azar() - 0.5) * 0.02 * e2, 0.026 * e2, 0.024 * e2, 0.026 * e2); }
    function casaG(x2, z2, w2, d2, ry) {
      var dos = azar() < 0.3, h2 = (dos ? 0.125 : 0.072 + azar() * 0.014) * k;
      casa(x2, z2, w2, d2, h2, ry, elige(COLORES));
      var y = piso(x2, z2);
      if (azar() < 0.3) for (var vr = 0; vr < 3; vr++) { var vp = gira(x2, z2, ry, (vr - 1) * w2 * 0.35, -d2 * 0.4); pon('cubo', '#5a4a3e', vp[0], y + h2 + 12 * U, vp[1], 1.2 * U, 22 * U, 1.2 * U); }   /* varillas para el otro piso */
      if (dos && azar() < 0.6) { var bc = gira(x2, z2, ry, 0, d2 / 2 + 6 * U); pon('cubo', '#7d7f7c', bc[0], y + h2 * 0.52, bc[1], w2 * 0.8, 3 * U, 12 * U, ry); }   /* volado del balcón */
    }
    /* una manzana: casas en las cuatro orillas viendo a la calle; adentro, patios con árboles */
    function manzana(x0, x1, z0, z1, frentes) {
      var d2 = 0.085 * k, ocup = [];
      function tramo(a0, a1, cb) { for (var t = a0; t < a1 - 0.05 * k; ) { var w2 = (0.065 + azar() * 0.045) * k; if (t + w2 > a1) w2 = a1 - t; if (w2 < 0.05 * k) break; if (azar() > 0.08) cb(t + w2 / 2, w2 - 3 * U); t += w2; } }
      if (frentes.indexOf('s') >= 0) tramo(x0, x1, function (c, w2) { casaG(c, z1 - d2 / 2, w2, d2, 0); });
      if (frentes.indexOf('n') >= 0) tramo(x0, x1, function (c, w2) { casaG(c, z0 + d2 / 2, w2, d2, Math.PI); });
      var za = z0 + (frentes.indexOf('n') >= 0 ? d2 : 0), zb = z1 - (frentes.indexOf('s') >= 0 ? d2 : 0);
      if (frentes.indexOf('e') >= 0) tramo(za, zb, function (c, w2) { casaG(x1 - d2 / 2, c, w2, d2, Math.PI / 2); });
      if (frentes.indexOf('o') >= 0) tramo(za, zb, function (c, w2) { casaG(x0 + d2 / 2, c, w2, d2, -Math.PI / 2); });
      var ix0 = x0 + (frentes.indexOf('o') >= 0 ? d2 : 0) + 0.02 * k, ix1 = x1 - (frentes.indexOf('e') >= 0 ? d2 : 0) - 0.02 * k;
      for (var iz = za + 0.04 * k; iz < zb - 0.03 * k; iz += 0.09 * k) for (var ix = ix0 + 0.03 * k; ix < ix1 - 0.02 * k; ix += 0.1 * k) {
        var r = azar();
        if (r < 0.45) casaG(ix + (azar() - 0.5) * 0.02 * k, iz, (0.05 + azar() * 0.03) * k, 0.06 * k, elige([0, Math.PI]));   /* cuartos de adentro */
        else if (r < 0.7) arbolito(ix, iz, 0.75 + azar() * 0.2);
      }
    }
    var mx0 = -Lx / 2 + 0.03 * k, mx1 = Lx / 2 - 0.03 * k, mz0 = -Lz / 2 + 0.03 * k, mz1 = Lz / 2 - 0.03 * k;
    var Lo = laterales[0] - anchoLat / 2 - 0.01 * k, Le = laterales[1] + anchoLat / 2 + 0.01 * k, Ci = CA.x - CA.w / 2 - 0.01 * k, Cd = CA.x + CA.w / 2 + 0.01 * k;
    var franjas = [[calleFrente.z + calleFrente.w / 2 + 0.01 * k, mz1, 'n'], [calleAtras.z + calleAtras.w / 2 + 0.01 * k, calleFrente.z - calleFrente.w / 2 - 0.01 * k, 'ns'], [mz0, calleAtras.z - calleAtras.w / 2 - 0.01 * k, 's']];
    franjas.forEach(function (f) {
      manzana(mx0, Lo, f[0], f[1], f[2] + 'e');          /* izquierda */
      manzana(Le, Ci, f[0], f[1], f[2] + 'eo');          /* entre la calle lateral y la del recorrido */
      manzana(Cd, mx1, f[0], f[1], f[2] + 'o');          /* a la derecha de la calle del recorrido */
    });
    manzana(Lo + 0.08 * k, Le - 0.08 * k, mz0, calleAtras.z - calleAtras.w / 2 - 0.01 * k, 's');   /* detrás de la iglesia */

    /* ===== 1) EL TORITO: la danza del torito pinto en el atrio de la iglesia ===== */
    var cxI = (IG.x0 + IG.x1) / 2, czI = IG.z1 - 0.5 * k, yI = piso(cxI, czI);
    pon('cubo', '#eadcc0', cxI, yI + 0.08 * k, czI - 0.02 * k, 0.24 * k, 0.16 * k, 0.4 * k);                 /* nave encalada */
    pon('cubo', '#c9a27a', cxI, yI + 0.165 * k, czI - 0.02 * k, 0.25 * k, 0.012 * k, 0.41 * k);              /* cornisa */
    pon('cubo', '#c99f73', cxI, yI + 0.12 * k, czI + 0.19 * k, 0.29 * k, 0.24 * k, 0.03 * k);                /* fachada de cantera */
    pon('cubo', '#b38a62', cxI, yI + 0.25 * k, czI + 0.19 * k, 0.12 * k, 0.04 * k, 0.03 * k);                /* remate */
    pon('cubo', '#3a2a1e', cxI, yI + 0.04 * k, czI + 0.206 * k, 0.05 * k, 0.08 * k, 0.004 * k);              /* portón */
    pon('cil', '#3a2a1e', cxI, yI + 0.08 * k, czI + 0.206 * k, 0.025 * k, 0.004 * k, 0.025 * k, 0, Math.PI / 2);
    pon('cil8', '#3a4a58', cxI, yI + 0.16 * k, czI + 0.206 * k, 0.016 * k, 0.004 * k, 0.016 * k, 0, Math.PI / 2);   /* ventana coral */
    var tx = cxI + 0.125 * k;                                                                                  /* campanario */
    pon('cubo', '#c99f73', tx, yI + 0.16 * k, czI + 0.17 * k, 0.07 * k, 0.32 * k, 0.07 * k);
    pon('cubo', '#e3d2b0', tx, yI + 0.35 * k, czI + 0.17 * k, 0.06 * k, 0.07 * k, 0.06 * k);
    pon('cubo', '#3a2a1e', tx, yI + 0.35 * k, czI + 0.2005 * k, 0.025 * k, 0.045 * k, 0.002 * k);
    pon('cubo', '#3a2a1e', tx + 0.0305 * k, yI + 0.35 * k, czI + 0.17 * k, 0.002 * k, 0.045 * k, 0.025 * k);
    pon('bola', '#d9b24c', tx, yI + 0.35 * k, czI + 0.17 * k, 0.01 * k, 0.012 * k, 0.01 * k);               /* campana */
    pon('bola', '#e3d2b0', tx, yI + 0.39 * k, czI + 0.17 * k, 0.032 * k, 0.03 * k, 0.032 * k);
    pon('cubo', '#5a4636', tx, yI + 0.43 * k, czI + 0.17 * k, 0.003 * k, 0.03 * k, 0.003 * k); pon('cubo', '#5a4636', tx, yI + 0.437 * k, czI + 0.17 * k, 0.016 * k, 0.003 * k, 0.003 * k);
    pon('cil', '#e3d2b0', cxI, yI + 0.18 * k, czI - 0.13 * k, 0.06 * k, 0.04 * k, 0.06 * k);                 /* cúpula */
    pon('bola', '#d9a441', cxI, yI + 0.2 * k, czI - 0.13 * k, 0.058 * k, 0.05 * k, 0.058 * k);
    pon('cubo', '#5a4636', cxI, yI + 0.27 * k, czI - 0.13 * k, 0.003 * k, 0.03 * k, 0.003 * k); pon('cubo', '#5a4636', cxI, yI + 0.277 * k, czI - 0.13 * k, 0.016 * k, 0.003 * k, 0.003 * k);
    /* barda del atrio con su portada */
    var za0 = czI + 0.21 * k, za1 = IG.z1 - 0.01 * k;
    function barda(xa, za, xb, zb) { var L = Math.hypot(xb - xa, zb - za), ang = Math.atan2(xb - xa, zb - za); pon('cubo', '#e8dcc3', (xa + xb) / 2, piso(xa, za) + 0.013 * k, (za + zb) / 2, 0.01 * k, 0.026 * k, L, ang); pon('cubo', '#c9a27a', (xa + xb) / 2, piso(xa, za) + 0.028 * k, (za + zb) / 2, 0.013 * k, 0.005 * k, L + 0.004 * k, ang); }
    barda(IG.x0 + 0.02 * k, za0, IG.x0 + 0.02 * k, za1); barda(IG.x1 - 0.01 * k, za0, IG.x1 - 0.01 * k, za1);
    barda(IG.x0 + 0.02 * k, za1, cxI - 0.05 * k, za1); barda(cxI + 0.05 * k, za1, IG.x1 - 0.01 * k, za1);
    [-1, 1].forEach(function (s3) { pon('cubo', '#c99f73', cxI + s3 * 0.05 * k, piso(cxI, za1) + 0.035 * k, za1, 0.016 * k, 0.07 * k, 0.016 * k); });
    pon('cubo', '#c99f73', cxI, piso(cxI, za1) + 0.075 * k, za1, 0.116 * k, 0.014 * k, 0.016 * k);
    pon('cubo', '#5a4636', cxI, piso(cxI, za1) + 0.095 * k, za1, 0.003 * k, 0.025 * k, 0.003 * k);
    arbolito(IG.x0 + 0.06 * k, za0 + 0.04 * k, 0.9); arbolito(IG.x1 - 0.05 * k, za0 + 0.04 * k, 0.85);
    /* la danza: el torito pinto al centro, los arrieros, el mariscal de campo y el caporal alrededor */
    var dx0 = cxI, dz0 = (za0 + za1) / 2 + 0.01 * k, yT = piso(dx0, dz0), ryT = 0.5;
    var tc = gira(dx0, dz0, ryT, 0, 0);
    pon('cubo', '#2b2f3a', tc[0] - 3 * U, yT + 12 * U, tc[1], 5 * U, 24 * U, 6 * U, ryT); pon('cubo', '#2b2f3a', tc[0] + 3 * U, yT + 12 * U, tc[1], 5 * U, 24 * U, 6 * U, ryT);
    pon('cubo', '#f4efe4', tc[0], yT + 36 * U, tc[1], 22 * U, 20 * U, 46 * U, ryT);                          /* cuerpo del torito (armazón) */
    [[8, 40, 10], [-8, 33, -6], [9, 30, -14], [-7, 42, 14], [0, 46, -2], [-9, 37, 3]].forEach(function (m2) { var pm = gira(tc[0], tc[1], ryT, m2[0] * 1.2 * U, m2[2] * U); pon('bola', '#1c1c1c', pm[0], yT + m2[1] * U, pm[1], 6 * U, 5 * U, 7 * U); });   /* manchas: pinto */
    var fr = gira(tc[0], tc[1], ryT, 0, 27 * U);
    pon('cubo', '#f4efe4', fr[0], yT + 44 * U, fr[1], 13 * U, 13 * U, 14 * U, ryT); pon('cubo', '#1c1c1c', fr[0], yT + 40 * U, gira(tc[0], tc[1], ryT, 0, 34 * U)[1], 9 * U, 6 * U, 2 * U, ryT);
    [-1, 1].forEach(function (s3) { var cu = gira(tc[0], tc[1], ryT, s3 * 8 * U, 27 * U); pon('cono8', '#efe6c8', cu[0], yT + 54 * U, cu[1], 2 * U, 12 * U, 2 * U, ryT, 0, -s3 * 0.6); });
    pon('cubo', '#c0392b', tc[0], yT + 25 * U, tc[1], 23 * U, 6 * U, 47 * U, ryT);                          /* faldón con fleco */
    pon('cubo', '#f1c40f', tc[0], yT + 22 * U, tc[1], 23.5 * U, 2 * U, 47.5 * U, ryT);
    var cola = gira(tc[0], tc[1], ryT, 0, -25 * U); pon('cubo', '#1c1c1c', cola[0], yT + 38 * U, cola[1], 2 * U, 14 * U, 2 * U, ryT, 0.4);
    var danz = [
      { r: 0.07, a: 0.2, o: { sombrero: '#d9c08a', ropa: '#c0392b', rebozo: '#f1c40f', pant: '#2b2f3a', brazos: 'arriba' } },          /* arrieros con sarape */
      { r: 0.075, a: 1.4, o: { sombrero: '#d9c08a', ropa: '#1f6f5c', rebozo: '#e67e22', pant: '#2b2f3a' } },
      { r: 0.07, a: 2.6, o: { sombrero: '#3a2a1e', ropa: '#7d3c98', rebozo: '#d4af37', pant: '#1f2a44', brazos: 'arriba' } },           /* mariscal de campo con capa */
      { r: 0.08, a: 3.7, o: { sombrero: '#d9c08a', ropa: '#2e6e9e', rebozo: '#f2efe6', pant: '#4a3b2a', brazos: 'adelante' } },         /* caporal */
      { r: 0.075, a: 4.8, o: { sombrero: '#d9c08a', ropa: '#d81b60', rebozo: '#1f6f5c', pant: '#2b2f3a' } },
      { r: 0.08, a: 5.7, o: { sombrero: '#d9c08a', ropa: '#e67e22', rebozo: '#c0392b', pant: '#2b2f3a', brazos: 'arriba' } }
    ];
    danz.forEach(function (d2) { var pd = [dx0 + Math.cos(d2.a) * d2.r * k, dz0 + Math.sin(d2.a) * d2.r * k * 0.8]; persona(pd[0], pd[1], Math.atan2(dx0 - pd[0], dz0 - pd[1]), d2.o); });
    /* la gente del pueblo mirando junto a la barda y la música del torito */
    for (var gI = 0; gI < 22; gI++) {
      var t3 = gI / 22, px, pz;
      if (t3 < 0.35) { px = IG.x0 + 0.045 * k; pz = za0 + 0.03 * k + t3 / 0.35 * (za1 - za0 - 0.06 * k); }
      else if (t3 < 0.7) { px = IG.x1 - 0.04 * k; pz = za0 + 0.03 * k + (t3 - 0.35) / 0.35 * (za1 - za0 - 0.06 * k); }
      else { px = IG.x0 + 0.08 * k + (t3 - 0.7) / 0.3 * (IG.x1 - IG.x0 - 0.16 * k); pz = za1 - 0.03 * k; if (Math.abs(px - cxI) < 0.06 * k) continue; }
      persona(px + (azar() - 0.5) * 0.01 * k, pz, Math.atan2(dx0 - px, dz0 - pz), { tipo: azar() < 0.55 ? 'm' : 'h', rebozo: azar() < 0.4 ? elige(['#2e4d6e', '#5d2a6e', '#3d3d3d', '#7b241c']) : null, sombrero: azar() < 0.25 ? '#d9c08a' : null });
    }
    for (var mI = 0; mI < 3; mI++) persona(dx0 - 0.03 * k + mI * 0.03 * k, czI + 0.235 * k, 0, { ropa: '#f2efe6', pant: '#f2efe6', sombrero: '#d9c08a', brazos: 'adelante', instrumento: mI !== 1 });   /* la música, en la puerta del templo */

    /* ===== 2) DÍA DE MUERTOS: la ofrenda en el kiosco de la plaza principal ===== */
    var kx = (PL.x0 + PL.x1) / 2, kz = (PL.z0 + PL.z1) / 2 + 0.01 * k, yk = piso(kx, kz), rk = 0.095 * k;
    pon('cil8', '#d8cdb8', kx, yk + 0.012 * k, kz, rk, 0.024 * k, rk, Math.PI / 8);
    pon('cil8', '#c9a27a', kx, yk + 0.025 * k, kz, rk + 0.004 * k, 0.004 * k, rk + 0.004 * k, Math.PI / 8);
    pon('cubo', '#d8cdb8', kx, yk + 0.006 * k, kz + rk + 0.015 * k, 0.05 * k, 0.012 * k, 0.03 * k);          /* escalones */
    for (var pk = 0; pk < 8; pk++) { var ak = pk * Math.PI / 4 + Math.PI / 8; pon('cil8', '#f2efe6', kx + Math.cos(ak) * (rk - 0.008 * k), yk + 0.027 * k + 0.05 * k, kz + Math.sin(ak) * (rk - 0.008 * k), 0.0035 * k, 0.1 * k, 0.0035 * k); }
    pon('cono8', '#3f7a4e', kx, yk + 0.155 * k, kz, rk + 0.03 * k, 0.06 * k, rk + 0.03 * k, Math.PI / 8);    /* techo verde */
    pon('cil8', '#f2efe6', kx, yk + 0.126 * k, kz, rk + 0.03 * k, 0.006 * k, rk + 0.03 * k, Math.PI / 8);
    pon('bola', '#d9b24c', kx, yk + 0.19 * k, kz, 0.008 * k, 0.012 * k, 0.008 * k);
    /* la ofrenda: tres escalones con mantel, cempasúchil, velas, pan, fruta y el arco de flor */
    var yo = yk + 0.027 * k, oz = kz - 0.02 * k;
    [[0.11, 0.014, 0.06], [0.085, 0.028, 0.04], [0.058, 0.042, 0.022]].forEach(function (n2, ni) {
      pon('cubo', '#f6f1e6', kx, yo + n2[1] / 2, oz - ni * 0.012 * k, n2[0] * k, n2[1] * k, n2[2] * k);
      pon('cubo', elige(['#d81b60', '#7d3c98', '#e67e22']), kx, yo + n2[1] * k - 0.002 * k, oz - ni * 0.012 * k + n2[2] * k / 2 + 0.001 * k, n2[0] * k, 0.004 * k, 0.002 * k);   /* papel picado de la orilla */
      for (var f3 = 0; f3 < 7; f3++) { var fx3 = kx + (f3 / 6 - 0.5) * (n2[0] - 0.01) * k; pon('bola', f3 % 2 ? '#f28a0c' : '#f6b21b', fx3, yo + n2[1] * k + 0.004 * k, oz - ni * 0.012 * k + n2[2] * k / 2 - 0.004 * k, 0.0045 * k, 0.0045 * k, 0.0045 * k); }
      for (var v3 = 0; v3 < 3; v3++) { var vx = kx + (v3 - 1) * n2[0] * k * 0.35; pon('cil8', '#f6f0e0', vx, yo + n2[1] * k + 0.006 * k, oz - ni * 0.012 * k - 0.004 * k, 0.002 * k, 0.012 * k, 0.002 * k); pon('luz', '#ffd27a', vx, yo + n2[1] * k + 0.015 * k, oz - ni * 0.012 * k - 0.004 * k, 0.0025 * k, 0.004 * k, 0.0025 * k); }
    });
    pon('bola', '#c98a3a', kx - 0.025 * k, yo + 0.047 * k, oz - 0.03 * k, 0.008 * k, 0.005 * k, 0.008 * k); pon('bola', '#c98a3a', kx + 0.025 * k, yo + 0.047 * k, oz - 0.03 * k, 0.008 * k, 0.005 * k, 0.008 * k);   /* pan de muerto */
    pon('bola', '#f2efe6', kx, yo + 0.05 * k, oz - 0.03 * k, 0.006 * k, 0.006 * k, 0.006 * k);                                                                                                         /* calaverita */
    for (var ar = 0; ar <= 16; ar++) { var aa2 = Math.PI * ar / 16; pon('bola', ar % 2 ? '#f28a0c' : '#e0590b', kx + Math.cos(aa2) * 0.05 * k, yo + 0.02 * k + Math.sin(aa2) * 0.07 * k, oz - 0.045 * k, 0.006 * k, 0.006 * k, 0.006 * k); }
    for (var pe = 0; pe < 30; pe++) { var ap = azar() * 6.28, rp = rk * (0.4 + azar() * 0.5); pon('bola', '#f28a0c', kx + Math.cos(ap) * rp, yo + 0.001 * k, kz + 0.03 * k + Math.sin(ap) * rp * 0.5, 0.003 * k, 0.0008 * k, 0.003 * k); }   /* pétalos */
    /* la techumbre en arco que alberga el kiosco: bóveda de lámina sobre columnas, abierta al frente y atrás
       (el eje va hacia la placa, así el kiosco y la ofrenda se ven por la boca del arco) */
    (function () {
      var W = 0.25 * k, h = 0.075 * k, R = (W * W + h * h) / (2 * h), t0 = Math.asin(W / R), yTop = yk + 0.3 * k, largo = 0.44 * k, N = 18;
      for (var i = 0; i < N; i++) {
        var t = -t0 + (i + 0.5) * (2 * t0 / N), ax = kx + R * Math.sin(t), ay = yTop - R * (1 - Math.cos(t));
        pon('cubo', i % 2 ? '#b7bfc2' : '#aab3b7', ax, ay, kz, 2 * R * Math.sin(t0 / N) * 1.06, 0.006 * k, largo, 0, 0, -t);       /* láminas */
      }
      [-1, -0.5, 0, 0.5, 1].forEach(function (f) {                                                                                     /* arcos (costillas) */
        var zc = kz + f * (largo / 2 - 0.006 * k);
        for (var i = 0; i < N; i++) {
          var t = -t0 + (i + 0.5) * (2 * t0 / N), ax = kx + (R - 0.007 * k) * Math.sin(t), ay = yTop - 0.007 * k - R * (1 - Math.cos(t));
          pon('cubo', '#5f6b70', ax, ay, zc, 2 * R * Math.sin(t0 / N) * 1.08, 0.008 * k, 0.008 * k, 0, 0, -t);
        }
        [-1, 1].forEach(function (sx) {                                                                                                /* columnas */
          var cx2 = kx + sx * W, ys = yTop - h, yb = piso(cx2, zc);
          pon('cil8', '#e8e2d4', cx2, (yb + ys) / 2, zc, 0.007 * k, ys - yb, 0.007 * k);
          pon('cubo', '#d8cdb8', cx2, yb + 0.006 * k, zc, 0.02 * k, 0.012 * k, 0.02 * k);
        });
      });
      [-1, 1].forEach(function (sx) { pon('cubo', '#5f6b70', kx + sx * W, yTop - h - 0.004 * k, kz, 0.01 * k, 0.01 * k, largo); });  /* vigas de apoyo */
    })();
    /* papel picado de colores del kiosco a las esquinas de la plaza */
    var esquinas = [[PL.x0 + 0.03 * k, PL.z0 + 0.03 * k], [PL.x1 - 0.03 * k, PL.z0 + 0.03 * k], [PL.x0 + 0.03 * k, PL.z1 - 0.03 * k], [PL.x1 - 0.03 * k, PL.z1 - 0.03 * k]];
    esquinas.forEach(function (q) {
      var yq = piso(q[0], q[1]); pon('cil8', '#5a4636', q[0], yq + 0.06 * k, q[1], 0.002 * k, 0.12 * k, 0.002 * k);
      var n3 = 12; for (var b3 = 1; b3 < n3; b3++) { var t4 = b3 / n3, bx = kx + (q[0] - kx) * t4, bz = kz + (q[1] - kz) * t4, by = (yk + 0.13 * k) * (1 - t4) + (yq + 0.118 * k) * t4 - Math.sin(t4 * Math.PI) * 0.025 * k; pon('cubo', elige(['#d81b60', '#f1c40f', '#7d3c98', '#e67e22', '#1f9e89', '#2e6e9e']), bx, by - 0.006 * k, bz, 0.014 * k, 0.012 * k, 0.0008 * k, Math.atan2(q[0] - kx, q[1] - kz) + Math.PI / 2); }
    });
    /* jardineras, bancas y laureles de la plaza */
    esquinas.forEach(function (q, qi) { var mx = (q[0] + kx) / 2 + (qi % 2 ? 0.05 : -0.05) * k, mz = (q[1] + kz) / 2 + (qi < 2 ? -0.04 : 0.04) * k; pon('cubo', '#4d6b3a', mx, piso(mx, mz) + 0.004 * k, mz, 0.09 * k, 0.008 * k, 0.06 * k); arbolito(mx, mz, 1); });
    /* la gente cantando frente a la ofrenda con sus velas (la noche del 1 de noviembre) */
    for (var gk = 0; gk < 18; gk++) {
      var fila2 = Math.floor(gk / 7), ang3 = -0.9 + (gk % 7) / 6 * 1.8, rr3 = rk + 0.05 * k + fila2 * 0.03 * k;
      var gx = kx + Math.sin(ang3) * rr3, gz = kz + Math.cos(ang3) * rr3;
      persona(gx, gz, Math.atan2(kx - gx, kz - gz), { tipo: azar() < 0.6 ? 'm' : 'h', rebozo: azar() < 0.6 ? elige(['#2e4d6e', '#5d2a6e', '#3d3d3d', '#7b241c', '#1f3a5f']) : null, vela: azar() < 0.8, sombrero: azar() < 0.15 ? '#d9c08a' : null });
    }
    persona(kx + 0.02 * k, kz + rk - 0.005 * k, Math.PI, { ropa: '#3d3d3d', pant: '#2b2f3a', brazos: 'adelante' });   /* el rezandero del rosario */

    /* ===== 3) LA PRECIOSA SANGRE DE CRISTO: el recorrido por la calle con la cruz en sus andas ===== */
    var rx0 = CA.x, rz0 = 0.3 * k, yr = piso(rx0, rz0), ryR = Math.PI;   /* van calle arriba, hacia el cerro */
    var largoA = 0.13 * k, anchoA = 0.045 * k, yA = yr + 0.048 * k;
    pon('cubo', '#5a3a22', rx0, yA, rz0, anchoA, 0.006 * k, largoA);                                          /* andas */
    [-1, 1].forEach(function (s3) { pon('cubo', '#5a3a22', rx0 + s3 * anchoA * 0.35, yA - 0.002 * k, rz0, 0.006 * k, 0.006 * k, largoA + 0.09 * k); });   /* varas para cargar */
    pon('cubo', '#c0392b', rx0, yA - 0.008 * k, rz0, anchoA + 0.002 * k, 0.01 * k, largoA + 0.002 * k);        /* faldón */
    var yC = yA + 0.003 * k;
    pon('cubo', '#4a2e1a', rx0, yC + 0.06 * k, rz0, 0.007 * k, 0.12 * k, 0.007 * k);                          /* la cruz */
    pon('cubo', '#4a2e1a', rx0, yC + 0.095 * k, rz0, 0.06 * k, 0.007 * k, 0.007 * k);
    pon('cubo', '#e8d2b8', rx0, yC + 0.075 * k, rz0 + 0.006 * k, 0.008 * k, 0.03 * k, 0.005 * k);             /* el Cristo */
    pon('cubo', '#e8d2b8', rx0, yC + 0.094 * k, rz0 + 0.006 * k, 0.05 * k, 0.004 * k, 0.004 * k);
    pon('bola', '#e8d2b8', rx0, yC + 0.096 * k + 0.004 * k, rz0 + 0.007 * k, 0.005 * k, 0.005 * k, 0.005 * k);
    pon('cubo', '#f2efe6', rx0, yC + 0.064 * k, rz0 + 0.0065 * k, 0.01 * k, 0.007 * k, 0.005 * k);
    pon('bola', '#9e1b1b', rx0, yC + 0.08 * k, rz0 + 0.0085 * k, 0.002 * k, 0.003 * k, 0.001 * k);
    for (var ac = 0; ac <= 22; ac++) {                                                                            /* arco de follaje con trigo, mazorcas y flores */
      var aA = Math.PI * ac / 22, axx = rx0 + Math.cos(aA) * 0.045 * k, ayy = yC + 0.01 * k + Math.sin(aA) * 0.12 * k;
      pon('bola', ac % 3 ? '#2f5d2a' : '#3f7a35', axx, ayy, rz0 - 0.004 * k, 0.009 * k, 0.009 * k, 0.007 * k);
      if (ac % 4 === 1) pon('cono8', '#d8b55a', axx, ayy + 0.006 * k, rz0 + 0.004 * k, 0.003 * k, 0.016 * k, 0.003 * k);
      if (ac % 4 === 3) pon('cil8', '#e0b43a', axx, ayy, rz0 + 0.004 * k, 0.004 * k, 0.012 * k, 0.004 * k, 0, 0, aA);
      if (ac % 2 === 0) pon('bola', elige(['#f2efe6', '#d81b60', '#c0392b', '#f28a0c']), axx, ayy, rz0 + 0.006 * k, 0.004 * k, 0.004 * k, 0.004 * k);
    }
    for (var fl = 0; fl < 10; fl++) pon('bola', elige(['#f2efe6', '#d81b60', '#c0392b', '#f1c40f']), rx0 + (azar() - 0.5) * anchoA, yA + 0.005 * k, rz0 + (azar() - 0.5) * largoA, 0.005 * k, 0.004 * k, 0.005 * k);
    /* los cuatro cargadores, de camisa blanca, con las varas al hombro */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { persona(rx0 + q[0] * anchoA * 0.35, rz0 + q[1] * (largoA / 2 + 0.03 * k), ryR, { ropa: '#f6f3ea', pant: '#2b2f3a', brazos: 'carga' }); });
    /* adelante: el estandarte y la banda de música */
    var ze = rz0 - largoA / 2 - 0.09 * k;
    persona(rx0, ze, ryR, { ropa: '#f6f3ea', pant: '#2b2f3a', brazos: 'arriba' });
    pon('cil8', '#5a4636', rx0 + 0.008 * k, piso(rx0, ze) + 0.06 * k, ze, 0.0015 * k, 0.12 * k, 0.0015 * k);
    pon('cubo', '#9e1b1b', rx0 + 0.008 * k, piso(rx0, ze) + 0.1 * k, ze - 0.004 * k, 0.035 * k, 0.045 * k, 0.002 * k);
    pon('cubo', '#d9b24c', rx0 + 0.008 * k, piso(rx0, ze) + 0.1 * k, ze - 0.0055 * k, 0.012 * k, 0.012 * k, 0.001 * k);
    for (var bm = 0; bm < 6; bm++) { var bxm = rx0 + ((bm % 3) - 1) * 0.024 * k, bzm = ze - 0.05 * k - Math.floor(bm / 3) * 0.03 * k; persona(bxm, bzm, ryR, { ropa: '#f2efe6', pant: '#2b2f3a', sombrero: '#d9c08a', instrumento: true, brazos: 'adelante' }); }
    /* atrás: la gente del pueblo en filas, con flores y velas */
    for (var fp = 0; fp < 26; fp++) {
      var col2 = fp % 2, fil = Math.floor(fp / 2), fx2 = rx0 + (col2 ? 1 : -1) * 0.022 * k + (azar() - 0.5) * 0.006 * k, fz2 = rz0 + largoA / 2 + 0.07 * k + fil * 0.03 * k;
      if (fz2 > Lz / 2 - 0.03 * k) break;
      var mujer = azar() < 0.6;
      persona(fx2, fz2, ryR, { tipo: mujer ? 'm' : 'h', rebozo: mujer ? elige(['#2e4d6e', '#5d2a6e', '#3d3d3d', '#7b241c', '#1f3a5f']) : null, sombrero: !mujer && azar() < 0.4 ? '#d9c08a' : null, flores: azar() < 0.45 ? elige(['#f2efe6', '#d81b60', '#c0392b']) : null, vela: azar() < 0.35, brazos: 'adelante' });
    }
    /* papel picado cruzando la calle */
    for (var pc2 = 0; pc2 < 5; pc2++) {
      var zp = rz0 - 0.2 * k + pc2 * 0.11 * k, ya = piso(CA.x, zp) + 0.12 * k;
      for (var bp = 0; bp < 7; bp++) { var tp = (bp + 0.5) / 7; pon('cubo', elige(['#d81b60', '#f1c40f', '#7d3c98', '#e67e22', '#1f9e89', '#f2efe6']), CA.x - CA.w / 2 - 0.02 * k + tp * (CA.w + 0.04 * k), ya - Math.sin(tp * Math.PI) * 0.012 * k, zp, 0.014 * k, 0.012 * k, 0.0008 * k); }
    }


    /* ----- letreritos de cada celebración ----- */
    function letrero(texto, x2, z2) {
      var y = piso(x2, z2); pon('cil8', '#3a2a1e', x2 - 0.035 * k, y + 0.025 * k, z2, 0.0025 * k, 0.05 * k, 0.0025 * k); pon('cil8', '#3a2a1e', x2 + 0.035 * k, y + 0.025 * k, z2, 0.0025 * k, 0.05 * k, 0.0025 * k);
      var l2 = new THREE.Mesh(new THREE.PlaneGeometry(0.11 * k, 0.0275 * k), new THREE.MeshBasicMaterial({ map: texLetrero(texto), toneMapped: false, side: THREE.DoubleSide }));
      l2.position.set(x2, y + 0.058 * k, z2); l2.rotation.x = -0.35; l2.name = 'sincol_creditos'; g.add(l2);
    }
    letrero('La Danza del Torito Pinto', cxI, IG.z1 + 0.035 * k);
    letrero('Día de Muertos', kx, PL.z1 + 0.035 * k);
    letrero('La Preciosa Sangre de Cristo', CA.x - 0.12 * k, calleFrente.z + 0.005 * k);

    /* ----- se arman las mallas de instancias ----- */
    var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), Pv = new THREE.Vector3();
    Object.keys(lotes).forEach(function (key) {
      var forma = key.split('|')[0], colorL = key.split('|')[1], lista = lotes[key];
      var mat = forma === 'luz' ? new THREE.MeshBasicMaterial({ color: colorL, toneMapped: false }) : new THREE.MeshLambertMaterial({ color: colorL });
      var im = new THREE.InstancedMesh(forma === 'luz' ? G.bola : G[forma], mat, lista.length); im.name = 'sincol_creditos_maqueta';
      lista.forEach(function (o, n5) { Pv.set(o[0], o[1], o[2]); E.set(o[7], o[6], o[8], 'YXZ'); Q.setFromEuler(E); S.set(o[3], o[4], o[5]); M4.compose(Pv, Q, S); im.setMatrixAt(n5, M4); });
      im.instanceMatrix.needsUpdate = true; g.add(im);
    });
    return { ancho: Lx + 0.14 * k, fondo: Lz + 0.14 * k, alto: y0 + HC };
  }
  function construirAdornos(lst, A, G) {
    var k = A.k, P = paleta();
    var madera = new THREE.MeshLambertMaterial({ color: P.marco }), clara = new THREE.MeshLambertMaterial({ color: '#8a5a32' });
    var barro = new THREE.MeshLambertMaterial({ color: '#a0522d' }), flor = new THREE.MeshLambertMaterial({ color: '#f28a0c' }), hoja = new THREE.MeshLambertMaterial({ color: '#2f6b3a' });
    var maguey = new THREE.MeshLambertMaterial({ color: '#6f9a7d' }), hojalata = new THREE.MeshLambertMaterial({ color: '#b9b2a2' });
    var luz = new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.9, toneMapped: false }), invisible = new THREE.MeshBasicMaterial({ visible: false });
    var esf = new THREE.SphereGeometry(1, 10, 8);
    lst.forEach(function (a) {
      var x = +a.x, z = +a.z; if (!isFinite(x) || !isFinite(z)) return;
      var y0 = A.piso(x, z), g = new THREE.Group(), radio = 1;
      g.position.set(x, y0, z); g.rotation.y = (+a.mirar || 0) * Math.PI / 180;
      function pieza(geo, mat, px, py, pz, nombre) { var o = new THREE.Mesh(geo, mat); o.position.set(px, py, pz); o.name = nombre || 'sincol_creditos'; g.add(o); return o; }
      function tope(w, h, d, px, pz) { pieza(new THREE.BoxGeometry(w, h, d), invisible, px || 0, h / 2, pz || 0, 'creditos_tope'); }
      if (a.tipo === 'maqueta') {
        var latonM = new THREE.MeshLambertMaterial({ color: P.oro, emissive: new THREE.Color(P.oro), emissiveIntensity: 0.2 });
        var mq = a.modelo === 'cerro' ? maquetaCerro(g, k, madera, latonM, a) : maquetaSantaAna(g, k, madera, latonM, a);
        tope(mq.ancho, mq.alto, mq.fondo); radio = Math.hypot(mq.ancho, mq.fondo) / 2 + 0.5 * k;
      } else if (a.tipo === 'mesa') {
        var pet = pieza(new THREE.CylinderGeometry(1.15 * k, 1.15 * k, 0.008 * k, 48), new THREE.MeshLambertMaterial({ map: texPetate(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 0, 0.006 * k, 0);
        pet.rotation.y = 0.3;
        var hT = 0.76 * k;
        pieza(new THREE.CylinderGeometry(0.28 * k, 0.32 * k, 0.04 * k, 24), madera, 0, 0.02 * k, 0);
        pieza(new THREE.CylinderGeometry(0.06 * k, 0.08 * k, hT - 0.06 * k, 12), madera, 0, hT / 2, 0);
        pieza(new THREE.CylinderGeometry(0.56 * k, 0.56 * k, 0.04 * k, 32), madera, 0, hT - 0.02 * k, 0);
        pieza(new THREE.CylinderGeometry(0.6 * k, 0.6 * k, 0.006 * k, 32), new THREE.MeshLambertMaterial({ color: '#f6f1e6' }), 0, hT + 0.004 * k, 0);
        var falda = pieza(new THREE.CylinderGeometry(0.6 * k, 0.64 * k, 0.24 * k, 32, 1, true), new THREE.MeshLambertMaterial({ map: texMantel(), side: THREE.DoubleSide }), 0, hT + 0.007 * k - 0.12 * k, 0);
        /* libro abierto: pasta guinda y dos hojas un poco levantadas al centro */
        var yL = hT + 0.008 * k;
        pieza(new THREE.BoxGeometry(0.5 * k, 0.012 * k, 0.34 * k), new THREE.MeshLambertMaterial({ color: '#6d1a24' }), 0, yL + 0.006 * k, 0.02 * k);
        var pag = new THREE.MeshLambertMaterial({ map: texLibro() });
        [-1, 1].forEach(function (u) {
          var geo = new THREE.BoxGeometry(0.235 * k, 0.02 * k, 0.32 * k);
          var o = pieza(geo, [null, null, pag, null, null, null].map(function (m) { return m || new THREE.MeshLambertMaterial({ color: '#efe4c8' }); }), u * 0.118 * k, yL + 0.024 * k, 0.02 * k);
          o.rotation.z = -u * 0.06;
          var uv = geo.attributes.uv; /* cada hoja muestra su mitad de la página */
          for (var i = 8; i < 12; i++) uv.setX(i, uv.getX(i) * 0.5 + (u > 0 ? 0.5 : 0));
        });
        var pluma = pieza(new THREE.CylinderGeometry(0.006 * k, 0.004 * k, 0.2 * k, 8), new THREE.MeshLambertMaterial({ color: '#222' }), 0.14 * k, yL + 0.045 * k, 0.2 * k); pluma.rotation.z = Math.PI / 2; pluma.rotation.y = 0.5;
        /* florero de barro con cempasúchil */
        var fx = -0.36 * k, fz = -0.22 * k;
        pieza(new THREE.CylinderGeometry(0.05 * k, 0.07 * k, 0.2 * k, 14), barro, fx, hT + 0.1 * k, fz);
        for (var j = 0; j < 9; j++) { var aa = j * 2.4, rr = j ? 0.045 * k : 0; var fl = pieza(esf, flor, fx + Math.cos(aa) * rr, hT + 0.25 * k + (j ? 0 : 0.03 * k), fz + Math.sin(aa) * rr); fl.scale.setScalar(0.035 * k); }
        for (var jj = 0; jj < 4; jj++) { var hh = pieza(esf, hoja, fx + Math.cos(jj * 1.6) * 0.07 * k, hT + 0.2 * k, fz + Math.sin(jj * 1.6) * 0.07 * k); hh.scale.set(0.04 * k, 0.012 * k, 0.025 * k); hh.rotation.y = jj * 1.6; }
        /* dos veladoras */
        [[0.36 * k, -0.18 * k], [0.28 * k, -0.32 * k]].forEach(function (p) {
          pieza(new THREE.CylinderGeometry(0.035 * k, 0.035 * k, 0.09 * k, 12), new THREE.MeshLambertMaterial({ color: '#f3ead7', transparent: true, opacity: 0.85 }), p[0], hT + 0.045 * k, p[1]);
          var ll = pieza(esf, luz, p[0], hT + 0.11 * k, p[1]); ll.scale.set(0.012 * k, 0.025 * k, 0.012 * k);
        });
        tope(1.2 * k, hT + 0.02 * k, 1.2 * k); radio = 1.4 * k;
      } else if (a.tipo === 'banca') {
        var L = (+a.largo || 1.4) * k, hS = 0.45 * k, dS = 0.4 * k;
        pieza(new THREE.BoxGeometry(L, 0.06 * k, dS), clara, 0, hS - 0.03 * k, 0);
        [-1, 1].forEach(function (u) {
          pieza(new THREE.BoxGeometry(0.07 * k, hS - 0.06 * k, dS * 0.85), madera, u * (L / 2 - 0.15 * k), (hS - 0.06 * k) / 2, 0);
          pieza(new THREE.BoxGeometry(0.06 * k, 0.5 * k, 0.06 * k), madera, u * (L / 2 - 0.15 * k), hS + 0.2 * k, -dS / 2 + 0.03 * k);
        });
        pieza(new THREE.BoxGeometry(L - 0.1 * k, 0.04 * k, dS * 0.7), madera, 0, 0.12 * k, 0);
        pieza(new THREE.BoxGeometry(L, 0.16 * k, 0.04 * k), clara, 0, hS + 0.33 * k, -dS / 2 + 0.03 * k);
        pieza(new THREE.BoxGeometry(L * 0.96, 0.07 * k, 0.035 * k), clara, 0, hS + 0.14 * k, -dS / 2 + 0.03 * k);
        tope(L, hS + 0.45 * k, dS); radio = L / 2 + 0.3 * k;
      } else if (a.tipo === 'maguey') {
        var hO = 0.5 * k;
        pieza(new THREE.CylinderGeometry(0.27 * k, 0.19 * k, hO, 18), barro, 0, hO / 2, 0);
        pieza(new THREE.CylinderGeometry(0.3 * k, 0.29 * k, 0.06 * k, 18), barro, 0, hO - 0.01 * k, 0);
        pieza(new THREE.CylinderGeometry(0.276 * k, 0.262 * k, 0.05 * k, 18), new THREE.MeshLambertMaterial({ color: '#efe6d2' }), 0, hO * 0.62, 0);   /* franja pintada */
        pieza(new THREE.CylinderGeometry(0.26 * k, 0.26 * k, 0.01 * k, 18), new THREE.MeshLambertMaterial({ color: '#4a3020' }), 0, hO + 0.01 * k, 0);
        var pencas = 15;
        for (var p = 0; p < pencas; p++) {
          var an = p * 2.39996, ex = 0.25 + (p % 5) * 0.12, larg = (0.45 + (p % 3) * 0.1) * k * (p < 5 ? 0.8 : 1);
          var pv = new THREE.Group(); pv.position.set(0, hO, 0); pv.rotation.y = an; g.add(pv);
          var pe = new THREE.Mesh(new THREE.ConeGeometry(0.06 * k, larg, 4), maguey); pe.name = 'sincol_creditos';
          pe.scale.z = 0.35; pe.position.set(0, larg / 2 * Math.cos(ex), larg / 2 * Math.sin(ex)); pe.rotation.x = ex; pv.add(pe);
        }
        tope(0.6 * k, hO + 0.3 * k, 0.6 * k); radio = 0.7 * k;
      } else if (a.tipo === 'vitrina') {
        /* VITRINA DE MUSEO con piezas en miniatura de las secciones de la sala.
           data.js: { tipo: "vitrina", tema: "torito" | "ofrenda" | "rosario" | "sangre", x, z, mirar, titulo?, subtitulo? }
           Mueble con zoclo, tablero rehundido y cornisa; placa grabada al frente; caja de vidrio con postes de latón,
           fondo de tela, luz cálida arriba y su charco de luz en el piso; las piezas van sobre peanas. */
        var wV = 1.1 * k, dV = 0.62 * k, hM = 0.92 * k, hC = 0.7 * k;
        var oro = new THREE.MeshLambertMaterial({ color: P.oro, emissive: new THREE.Color(P.oro), emissiveIntensity: 0.25 });
        var oscV = new THREE.MeshLambertMaterial({ color: P.marco }); oscV.color.multiplyScalar(0.72);
        var cacheM = {}, M = function (c, em) { var key = c + (em || ''); return cacheM[key] || (cacheM[key] = new THREE.MeshLambertMaterial(em ? { color: c, emissive: new THREE.Color(c), emissiveIntensity: em } : { color: c })); };
        var TEMAS = {
          torito:  { t: 'La Danza del Torito Pinto', s: 'Sala 2 · Sección 1', tela: '#5b1b24' },
          ofrenda: { t: 'Día de Muertos · La ofrenda', s: 'Sala 2 · Sección 2', tela: '#3e2346' },
          rosario: { t: 'Día de Muertos · Letanía y rosario', s: 'Sala 2 · Sección 2', tela: '#2c2a44' },
          sangre:  { t: 'La Preciosa Sangre de Cristo', s: 'Sala 2 · Sección 3', tela: '#4a1018' }
        };
        var tema = TEMAS[a.tema] ? a.tema : 'torito', T0 = TEMAS[tema];
        /* --- mueble --- */
        pieza(new THREE.BoxGeometry(wV + 0.08 * k, 0.08 * k, dV + 0.08 * k), oscV, 0, 0.04 * k, 0);
        pieza(new THREE.BoxGeometry(wV + 0.1 * k, 0.018 * k, dV + 0.1 * k), oro, 0, 0.089 * k, 0);
        pieza(new THREE.BoxGeometry(wV, hM - 0.16 * k, dV), madera, 0, 0.098 * k + (hM - 0.16 * k) / 2, 0);
        pieza(new THREE.BoxGeometry(wV - 0.14 * k, hM - 0.34 * k, 0.02 * k), oscV, 0, 0.1 * k + (hM - 0.16 * k) / 2, dV / 2 + 0.006 * k);   /* tablero rehundido */
        [[wV - 0.14 * k, 0.012 * k, 0, (hM - 0.34 * k) / 2], [wV - 0.14 * k, 0.012 * k, 0, -(hM - 0.34 * k) / 2], [0.012 * k, hM - 0.34 * k, (wV - 0.14 * k) / 2, 0], [0.012 * k, hM - 0.34 * k, -(wV - 0.14 * k) / 2, 0]].forEach(function (q) {
          pieza(new THREE.BoxGeometry(q[0], q[1], 0.012 * k), oro, q[2], 0.1 * k + (hM - 0.16 * k) / 2 + q[3], dV / 2 + 0.018 * k);   /* filete de latón del tablero */
        });
        pieza(new THREE.BoxGeometry(wV + 0.06 * k, 0.05 * k, dV + 0.06 * k), madera, 0, hM - 0.06 * k, 0);           /* cornisa */
        pieza(new THREE.BoxGeometry(wV + 0.07 * k, 0.014 * k, dV + 0.07 * k), oro, 0, hM - 0.03 * k, 0);
        pieza(new THREE.BoxGeometry(wV + 0.02 * k, 0.025 * k, dV + 0.02 * k), oscV, 0, hM - 0.012 * k, 0);
        /* --- placa grabada --- */
        var texPl = lienzo(1024, 300, function (c, W, H) {
          var gr = c.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, P.campo2 || P.campo); gr.addColorStop(1, P.campo); c.fillStyle = gr; c.fillRect(0, 0, W, H);
          c.strokeStyle = P.oro; c.lineWidth = 8; c.strokeRect(14, 14, W - 28, H - 28); c.lineWidth = 2; c.strokeRect(30, 30, W - 60, H - 60);
          c.fillStyle = P.oro; [[30, 30], [W - 30, 30], [30, H - 30], [W - 30, H - 30]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 7, 0, 7); c.fill(); });
          c.textAlign = 'center'; c.fillStyle = P.suave; c.font = '600 34px ' + fuentes().sans;
          var sub = String(a.subtitulo || T0.s).toUpperCase(); if ('letterSpacing' in c) c.letterSpacing = '6px'; c.fillText(sub, W / 2, 96); if ('letterSpacing' in c) c.letterSpacing = '0px';
          c.strokeStyle = P.oro; c.lineWidth = 2; c.beginPath(); c.moveTo(W / 2 - 150, 122); c.lineTo(W / 2 + 150, 122); c.stroke();
          var tit = a.titulo || T0.t, fs = 76; c.font = '600 ' + fs + 'px ' + fuentes().serif;
          while (c.measureText(tit).width > W - 120 && fs > 40) { fs -= 2; c.font = '600 ' + fs + 'px ' + fuentes().serif; }
          c.fillStyle = P.titulo; c.fillText(tit, W / 2, 205 + (76 - fs) * 0.25);
        });
        var placaV = new THREE.Mesh(new THREE.PlaneGeometry(0.74 * k, 0.217 * k), new THREE.MeshBasicMaterial({ map: texPl, toneMapped: false }));
        pieza(new THREE.BoxGeometry(0.77 * k, 0.245 * k, 0.012 * k), oro, 0, hM * 0.56, dV / 2 + 0.022 * k);
        placaV.position.set(0, hM * 0.56, dV / 2 + 0.029 * k); placaV.name = 'sincol_creditos'; g.add(placaV);
        /* --- caja de vidrio --- */
        var yV = hM, y1 = yV + 0.02 * k;
        var texTela = lienzo(256, 256, function (c, W, H) {
          c.fillStyle = T0.tela; c.fillRect(0, 0, W, H);
          var gr = c.createRadialGradient(W / 2, H * 0.35, 10, W / 2, H * 0.5, W * 0.75); gr.addColorStop(0, 'rgba(255,230,180,0.28)'); gr.addColorStop(1, 'rgba(0,0,0,0.35)');
          c.fillStyle = gr; c.fillRect(0, 0, W, H);
          for (var i = 0; i < W; i += 4) { c.fillStyle = 'rgba(255,255,255,' + (i % 8 ? 0.02 : 0.04) + ')'; c.fillRect(i, 0, 2, H); }   /* veta del terciopelo */
        });
        var tela = new THREE.MeshLambertMaterial({ map: texTela });
        pieza(new THREE.BoxGeometry(wV - 0.02 * k, 0.02 * k, dV - 0.02 * k), tela, 0, yV + 0.01 * k, 0);                       /* piso */
        pieza(new THREE.BoxGeometry(wV - 0.06 * k, hC - 0.04 * k, 0.012 * k), tela, 0, yV + hC / 2, -dV / 2 + 0.03 * k);       /* fondo */
        [-1, 1].forEach(function (u) { [-1, 1].forEach(function (w2) { pieza(new THREE.BoxGeometry(0.022 * k, hC, 0.022 * k), oro, u * (wV / 2 - 0.012 * k), yV + hC / 2, w2 * (dV / 2 - 0.012 * k)); }); });
        pieza(new THREE.BoxGeometry(wV + 0.02 * k, 0.045 * k, dV + 0.02 * k), madera, 0, yV + hC + 0.022 * k, 0);
        pieza(new THREE.BoxGeometry(wV + 0.03 * k, 0.012 * k, dV + 0.03 * k), oro, 0, yV + hC + 0.002 * k, 0);
        var vidV = new THREE.MeshBasicMaterial({ color: '#e3f1f7', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide });
        [[wV - 0.03 * k, hC, 0, yV + hC / 2, dV / 2 - 0.012 * k, 0, 0], [dV - 0.03 * k, hC, wV / 2 - 0.012 * k, yV + hC / 2, 0, Math.PI / 2, 0], [dV - 0.03 * k, hC, -wV / 2 + 0.012 * k, yV + hC / 2, 0, Math.PI / 2, 0]].forEach(function (q) {
          var vv = new THREE.Mesh(new THREE.PlaneGeometry(q[0], q[1]), vidV); vv.position.set(q[2], q[3], q[4]); vv.rotation.y = q[5]; vv.renderOrder = 2; vv.name = 'sincol_creditos_vidrio'; g.add(vv);
        });
        /* reflejo diagonal del vidrio, apenas visible: le da el brillo de vitrina de museo */
        var brilloV = new THREE.Mesh(new THREE.PlaneGeometry(0.08 * k, hC * 1.15), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }));
        brilloV.position.set(-wV * 0.28, yV + hC / 2, dV / 2 - 0.01 * k); brilloV.rotation.z = -0.5; brilloV.renderOrder = 3; brilloV.name = 'sincol_creditos_vidrio'; g.add(brilloV);
        /* luz cálida: tira encendida bajo la tapa y su charco de luz en el piso */
        var tira = pieza(new THREE.BoxGeometry(wV - 0.16 * k, 0.01 * k, 0.025 * k), luz, 0, yV + hC - 0.012 * k, dV / 2 - 0.09 * k); tira.material = new THREE.MeshBasicMaterial({ color: '#fff0cc', toneMapped: false });
        var texCharco = texturas.charco || (texturas.charco = lienzo(256, 256, function (c, W, H) { var gr = c.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2); gr.addColorStop(0, 'rgba(255,214,150,0.55)'); gr.addColorStop(1, 'rgba(255,214,150,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, H); }));
        var charco = new THREE.Mesh(new THREE.PlaneGeometry(wV * 0.95, dV * 0.95), new THREE.MeshBasicMaterial({ map: texCharco, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
        charco.rotation.x = -Math.PI / 2; charco.position.set(0, y1 + 0.002 * k, 0); charco.renderOrder = 1; charco.name = 'sincol_creditos'; g.add(charco);
        var fondoLuz = new THREE.Mesh(new THREE.PlaneGeometry(wV * 0.9, hC * 0.9), charco.material); fondoLuz.position.set(0, yV + hC * 0.55, -dV / 2 + 0.04 * k); fondoLuz.name = 'sincol_creditos'; g.add(fondoLuz);
        /* --- utilidades para las piezas --- */
        var bolaG = new THREE.SphereGeometry(1, 16, 12);
        function bola(mat, px, py, pz, sx, sy, sz) { var o = pieza(bolaG, mat, px, py, pz); o.scale.set(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz); return o; }
        function cil(mat, px, py, pz, r0, r1, h, seg) { return pieza(new THREE.CylinderGeometry(r0, r1, h, seg || 16), mat, px, py, pz); }
        function caja(mat, px, py, pz, w, h, d) { return pieza(new THREE.BoxGeometry(w, h, d), mat, px, py, pz); }
        function peana(px, pz, r, h) { h = h || 0.05 * k; cil(madera, px, y1 + h / 2, pz, r, r * 1.06, h, 28); cil(oro, px, y1 + h - 0.004 * k, pz, r + 0.004 * k, r + 0.004 * k, 0.008 * k, 28); return y1 + h; }
        function vela(px, py, pz, h, r, col) {   /* vela encendida con flama y halo */
          cil(M(col || '#f4efe4'), px, py + h / 2, pz, r, r, h, 12);
          bola(M('#ffcf70', 0.9), px, py + h + 0.018 * k, pz, r * 0.45, r * 1.1, r * 0.45);
          var halo = new THREE.Mesh(new THREE.PlaneGeometry(r * 6, r * 6), charco.material); halo.position.set(px, py + h + 0.018 * k, pz + 0.002 * k); halo.name = 'sincol_creditos'; g.add(halo);
        }
        function flor(mat, px, py, pz, r) { bola(mat, px, py, pz, r, r * 0.78, r); bola(M('#f6c453'), px, py + r * 0.55, pz, r * 0.3); }
        function cempa(px, py, pz, r) { bola(M('#f28a0c'), px, py, pz, r, r * 0.82, r); bola(M('#ffb13b'), px, py + r * 0.35, pz, r * 0.7, r * 0.5, r * 0.7); }
        function papelPicado(y, z, ancho, n) {
          var cols = ['#c75b7a', '#e0a030', '#4f6d9a', '#3f8a5e', '#c0392b', '#8e5aa8'];
          var hilo = cil(M('#e8dcc0'), 0, y + 0.004 * k, z, 0.0015 * k, 0.0015 * k, ancho, 4); hilo.rotation.z = Math.PI / 2;
          for (var i = 0; i < n; i++) { var px = -ancho / 2 + (i + 0.5) * ancho / n; caja(M(cols[i % cols.length]), px, y - 0.04 * k - Math.sin((i + 0.5) / n * Math.PI) * 0.012 * k, z, ancho / n * 0.86, 0.075 * k, 0.002 * k); }
        }
        if (tema === 'torito') {
          /* EL TORITO PINTO: es un disfraz. Un armazón de carrizo forrado y pintado a manchas de colores que el danzante
             se carga en la espalda con sus tirantes; de la orilla cuelga una faldilla de tela que le tapa el cuerpo.
             Aquí se exhibe montado en su soporte de madera (como se guarda), con sarape en el lomo, corona de flores
             entre los cuernos y listones; a un lado, el sombrero del danzante con sus listones */
          var yt = peana(-0.1 * k, 0, 0.24 * k, 0.04 * k), bx = -0.12 * k, by = yt + 0.33 * k;
          var piel = M('#f1e7d0');
          /* soporte: base, poste y horquilla donde descansa el armazón */
          cil(madera, bx + 0.02 * k, yt + 0.01 * k, 0, 0.07 * k, 0.08 * k, 0.02 * k, 20);
          cil(madera, bx + 0.02 * k, yt + 0.15 * k, 0, 0.011 * k, 0.013 * k, 0.28 * k, 10);
          var horq = cil(madera, bx + 0.02 * k, by - 0.075 * k, 0, 0.008 * k, 0.008 * k, 0.2 * k, 8); horq.rotation.z = Math.PI / 2;
          /* faldilla de tela que cuelga alrededor del armazón (tapa al que lo carga), con su franja y fleco */
          var falda = pieza(new THREE.CylinderGeometry(1, 1.12, 1, 28, 1, true), new THREE.MeshLambertMaterial({ color: '#7b241c', side: THREE.DoubleSide }), bx + 0.01 * k, by - 0.115 * k, 0);
          falda.scale.set(0.175 * k, 0.15 * k, 0.085 * k);
          var franja = pieza(new THREE.CylinderGeometry(1, 1.02, 1, 28, 1, true), new THREE.MeshLambertMaterial({ color: '#e0a030', side: THREE.DoubleSide }), bx + 0.01 * k, by - 0.17 * k, 0);
          franja.scale.set(0.19 * k, 0.018 * k, 0.096 * k);
          var fleco = pieza(new THREE.CylinderGeometry(1, 1.03, 1, 28, 1, true), new THREE.MeshLambertMaterial({ color: '#f1e7d0', side: THREE.DoubleSide }), bx + 0.01 * k, by - 0.198 * k, 0);
          fleco.scale.set(0.197 * k, 0.012 * k, 0.098 * k);
          /* tirantes de cargar (se asoman por debajo) */
          [-1, 1].forEach(function (u) { var ti = pieza(new THREE.TorusGeometry(0.035 * k, 0.005 * k, 6, 20, Math.PI), M('#5a3a22'), bx + u * 0.05 * k, by - 0.06 * k, 0); ti.rotation.z = Math.PI; ti.rotation.y = Math.PI / 2; });
          bola(piel, bx, by, 0, 0.19 * k, 0.095 * k, 0.09 * k);                                  /* cuerpo */
          bola(piel, bx + 0.12 * k, by + 0.03 * k, 0, 0.09 * k, 0.085 * k, 0.085 * k);            /* lomo alto */
          var manchas = [['#b5483a', -0.08, 0.06, 0.6], ['#4f6d9a', 0.02, 0.07, 0.9], ['#e0a030', -0.15, 0.03, -0.7], ['#3f8a5e', 0.08, 0.02, -0.9], ['#c75b7a', -0.02, -0.02, 1.2], ['#b5483a', 0.1, 0.06, -0.4], ['#4f6d9a', -0.13, -0.01, 1.0]];
          manchas.forEach(function (m) { var ang = m[3]; bola(M(m[0]), bx + m[1] * k, by + m[2] * k * 0.9, Math.sin(ang) * 0.088 * k, 0.034 * k, 0.026 * k, 0.012 * k).rotation.y = ang * 0.6; });
          /* sarape en el lomo, a rayas */
          ['#b5483a', '#e0a030', '#3f8a5e', '#4f6d9a', '#b5483a'].forEach(function (cS, i) {
            caja(M(cS), bx - 0.04 * k + i * 0.022 * k, by + 0.088 * k, 0, 0.022 * k, 0.008 * k, 0.17 * k);
            [-1, 1].forEach(function (u) { caja(M(cS), bx - 0.04 * k + i * 0.022 * k, by + 0.05 * k, u * 0.09 * k, 0.022 * k, 0.07 * k, 0.006 * k); });
          });
          /* cabeza, hocico, ojos, orejas y cuernos */
          var hx = bx + 0.23 * k, hy = by + 0.06 * k;
          bola(piel, hx, hy, 0, 0.065 * k, 0.06 * k, 0.058 * k);
          bola(M('#e3b7a6'), hx + 0.055 * k, hy - 0.022 * k, 0, 0.04 * k, 0.034 * k, 0.04 * k);
          [-1, 1].forEach(function (u) {
            bola(M('#1d1a1a'), hx + 0.04 * k, hy + 0.018 * k, u * 0.045 * k, 0.009 * k);
            bola(M('#2b2020'), hx + 0.09 * k, hy - 0.02 * k, u * 0.014 * k, 0.006 * k);
            bola(piel, hx - 0.015 * k, hy + 0.03 * k, u * 0.065 * k, 0.025 * k, 0.012 * k, 0.018 * k);
            var cu = pieza(new THREE.ConeGeometry(0.013 * k, 0.09 * k, 10), M('#efe3c6'), hx - 0.005 * k, hy + 0.075 * k, u * 0.05 * k); cu.rotation.x = u * 0.75; cu.rotation.z = 0.15;
            var pu = pieza(new THREE.ConeGeometry(0.007 * k, 0.025 * k, 8), M('#3a2a1e'), hx - 0.013 * k, hy + 0.105 * k, u * 0.078 * k); pu.rotation.x = u * 0.75; pu.rotation.z = 0.15;
            [0, 1].forEach(function (j) { var li = caja(M(j ? '#c75b7a' : '#4f6d9a'), hx - 0.01 * k, hy - 0.01 * k - j * 0.01 * k, u * (0.072 + j * 0.008) * k, 0.008 * k, 0.11 * k, 0.003 * k); li.rotation.z = 0.12 + j * 0.1; });
          });
          ['#c75b7a', '#e0a030', '#f4efe4', '#b5483a', '#e0a030'].forEach(function (cF, i) { flor(M(cF), hx - 0.01 * k, hy + 0.068 * k, (-0.032 + i * 0.016) * k, 0.014 * k); });   /* corona de flores */
          var cola = cil(piel, bx - 0.21 * k, by - 0.03 * k, 0, 0.005 * k, 0.008 * k, 0.15 * k, 6); cola.rotation.z = -0.35;
          bola(M('#3a2a1e'), bx - 0.235 * k, by - 0.105 * k, 0, 0.014 * k, 0.026 * k, 0.014 * k);
          /* sombrero del danzante con listones */
          var ys2 = peana(0.33 * k, 0.06 * k, 0.12 * k, 0.12 * k), palma = M('#d8bf86');
          cil(palma, 0.33 * k, ys2 + 0.005 * k, 0.06 * k, 0.15 * k, 0.15 * k, 0.008 * k, 32);
          var ala2 = pieza(new THREE.TorusGeometry(0.15 * k, 0.008 * k, 8, 40), palma, 0.33 * k, ys2 + 0.012 * k, 0.06 * k); ala2.rotation.x = Math.PI / 2;
          cil(palma, 0.33 * k, ys2 + 0.05 * k, 0.06 * k, 0.05 * k, 0.065 * k, 0.085 * k, 24);
          bola(palma, 0.33 * k, ys2 + 0.093 * k, 0.06 * k, 0.05 * k, 0.02 * k, 0.05 * k);
          cil(M('#7b241c'), 0.33 * k, ys2 + 0.022 * k, 0.06 * k, 0.067 * k, 0.067 * k, 0.018 * k, 24);
          ['#b5483a', '#e0a030', '#3f8a5e', '#4f6d9a'].forEach(function (cL, i) { var li2 = caja(M(cL), 0.33 * k + (i - 1.5) * 0.02 * k, ys2 - 0.05 * k, 0.06 * k + 0.15 * k, 0.012 * k, 0.11 * k, 0.003 * k); li2.rotation.z = (i - 1.5) * 0.08; });
          papelPicado(yV + hC - 0.04 * k, -dV / 2 + 0.06 * k, wV - 0.12 * k, 9);
        } else if (tema === 'ofrenda') {
          /* DÍA DE MUERTOS · LA OFRENDA: altar de tres niveles con mantel blanco calado, arco de cempasúchil,
             calaveritas, pan de muerto, fruta, veladoras y el camino de pétalos */
          var mantel = M('#f6f1e6'), orlas = ['#c75b7a', '#e0a030', '#8e5aa8'];
          var niveles = [[0.7, 0.34, 0.08, -0.06], [0.52, 0.24, 0.08, -0.11], [0.34, 0.15, 0.08, -0.155]], yN = y1;
          var tops = [];
          niveles.forEach(function (n, i) {
            caja(mantel, 0, yN + n[2] / 2, n[3] * k, n[0] * k, n[2] * k, n[1] * k);
            caja(M(orlas[i]), 0, yN + n[2] - 0.014 * k, n[3] * k + n[1] * k / 2 + 0.002 * k, n[0] * k + 0.004 * k, 0.012 * k, 0.003 * k);   /* orla de papel */
            yN += n[2] * k; tops.push(yN);
          });
          /* arco de cempasúchil */
          var arcoR = 0.3 * k, arcoY = tops[2] + 0.02 * k;
          var arcoO = pieza(new THREE.TorusGeometry(arcoR, 0.012 * k, 8, 48, Math.PI), M('#3f6b3a'), 0, arcoY, -0.2 * k);
          for (var ia = 0; ia <= 18; ia++) { var aA = ia / 18 * Math.PI; cempa(Math.cos(aA) * arcoR, arcoY + Math.sin(aA) * arcoR, -0.2 * k, 0.02 * k); }
          /* nivel de arriba: la cruz y dos veladoras */
          caja(M('#5a3a22'), 0, tops[2] + 0.06 * k, -0.17 * k, 0.012 * k, 0.12 * k, 0.012 * k); caja(M('#5a3a22'), 0, tops[2] + 0.085 * k, -0.17 * k, 0.06 * k, 0.012 * k, 0.012 * k);
          [-1, 1].forEach(function (u) { vela(u * 0.1 * k, tops[2], -0.15 * k, 0.05 * k, 0.012 * k); });
          /* nivel de en medio: calaveritas de azúcar */
          [-0.15, 0, 0.15].forEach(function (cx, i) {
            var cz = -0.07 * k;
            bola(M('#f7f2e8'), cx * k, tops[1] + 0.035 * k, cz, 0.034 * k, 0.032 * k, 0.03 * k);
            caja(M('#f7f2e8'), cx * k, tops[1] + 0.012 * k, cz + 0.01 * k, 0.04 * k, 0.022 * k, 0.03 * k);
            [-1, 1].forEach(function (u) { bola(M(['#2f6b9a', '#3f8a5e', '#8e5aa8'][i]), cx * k + u * 0.013 * k, tops[1] + 0.04 * k, cz + 0.026 * k, 0.009 * k, 0.01 * k, 0.004 * k); });
            bola(M('#c75b7a'), cx * k, tops[1] + 0.058 * k, cz + 0.02 * k, 0.012 * k, 0.006 * k, 0.004 * k);
          });
          /* nivel de abajo: pan de muerto, fruta, floreros y veladoras */
          function pan(px, pz, r) {
            bola(M('#c47f35'), px, tops[0] + r * 0.35, pz, r, r * 0.6, r);
            bola(M('#e9c98f'), px, tops[0] + r * 0.62, pz, r * 0.92, r * 0.25, r * 0.92);
            [0, 1].forEach(function (j) { var hu = cil(M('#b06e2b'), px, tops[0] + r * 0.82, pz, r * 0.12, r * 0.12, r * 1.7, 6); hu.rotation.z = Math.PI / 2; hu.rotation.y = j * Math.PI / 2 + 0.6; });
            bola(M('#b06e2b'), px, tops[0] + r * 0.95, pz, r * 0.2);
          }
          pan(-0.22 * k, 0.02 * k, 0.055 * k); pan(0.22 * k, 0.02 * k, 0.055 * k);
          [['#f08c1c', -0.06, 0.06], ['#f08c1c', -0.035, 0.075], ['#d9b03a', 0.05, 0.07], ['#7fa33a', 0.07, 0.05]].forEach(function (f) { bola(M(f[0]), f[1] * k, tops[0] + 0.018 * k, f[2] * k, 0.018 * k); });
          [-1, 1].forEach(function (u) {
            cil(M('#a0522d'), u * 0.31 * k, tops[0] + 0.035 * k, -0.06 * k, 0.025 * k, 0.018 * k, 0.07 * k, 14);
            for (var j = 0; j < 7; j++) cempa(u * 0.31 * k + Math.cos(j * 0.9) * 0.022 * k * (j ? 1 : 0), tops[0] + 0.085 * k + (j ? 0 : 0.015 * k), -0.06 * k + Math.sin(j * 0.9) * 0.022 * k * (j ? 1 : 0), 0.016 * k);
            vela(u * 0.12 * k, tops[0], 0.07 * k, 0.04 * k, 0.012 * k);
          });
          /* camino de pétalos al frente */
          for (var pp = 0; pp < 12; pp++) bola(M(pp % 3 ? '#f28a0c' : '#c75b7a'), (-0.25 + pp * 0.045) * k, y1 + 0.003 * k, (0.22 + Math.sin(pp) * 0.012) * k, 0.012 * k, 0.003 * k, 0.012 * k);
          papelPicado(yV + hC - 0.04 * k, -dV / 2 + 0.05 * k, wV - 0.12 * k, 9);
        } else if (tema === 'rosario') {
          /* DÍA DE MUERTOS · LETANÍA Y ROSARIO: el rosario tendido sobre el terciopelo, el libro de rezos en su atril,
             dos candeleros con velas encendidas y un ramo de flor de nube con cempasúchil */
          var yAt = peana(-0.12 * k, -0.08 * k, 0.17 * k, 0.04 * k);
          var at = caja(madera, -0.12 * k, yAt + 0.07 * k, -0.08 * k, 0.22 * k, 0.012 * k, 0.16 * k); at.rotation.x = 0.55;   /* atril */
          caja(madera, -0.12 * k, yAt + 0.035 * k, -0.1 * k, 0.02 * k, 0.07 * k, 0.02 * k);
          [-1, 1].forEach(function (u) {   /* libro abierto */
            var hj = caja(M('#f3ead3'), -0.12 * k + u * 0.05 * k, yAt + 0.082 * k, -0.075 * k, 0.095 * k, 0.008 * k, 0.13 * k); hj.rotation.x = 0.55; hj.rotation.z = -u * 0.06;
          });
          var lomo = caja(M('#6d1a24'), -0.12 * k, yAt + 0.074 * k, -0.08 * k, 0.21 * k, 0.006 * k, 0.15 * k); lomo.rotation.x = 0.55;
          var cinta = caja(M('#b5483a'), -0.12 * k, yAt + 0.05 * k, -0.01 * k, 0.006 * k, 0.07 * k, 0.002 * k); cinta.rotation.x = 0.2;
          /* el rosario: cuentas en un óvalo, la cruz al frente */
          var cuenta = M('#5a2a32'), cuentaG = M('#c9a227', 0.2);
          for (var ib = 0; ib < 46; ib++) {
            var tb = ib / 46 * Math.PI * 2, rx = 0.16 * k, rz = 0.08 * k;
            bola(ib % 10 === 0 ? cuentaG : cuenta, 0.18 * k + Math.cos(tb) * rx, y1 + 0.008 * k, 0.02 * k + Math.sin(tb) * rz, ib % 10 === 0 ? 0.01 * k : 0.007 * k);
          }
          for (var ic = 0; ic < 5; ic++) bola(cuenta, 0.18 * k, y1 + 0.008 * k, 0.02 * k + 0.08 * k + (ic + 1) * 0.016 * k, 0.007 * k);
          caja(cuentaG, 0.18 * k, y1 + 0.006 * k, 0.02 * k + 0.2 * k, 0.012 * k, 0.006 * k, 0.05 * k);
          caja(cuentaG, 0.18 * k, y1 + 0.006 * k, 0.02 * k + 0.19 * k, 0.034 * k, 0.006 * k, 0.012 * k);
          /* candeleros de latón con vela */
          [-0.42, 0.42].forEach(function (cx) {
            cil(oro, cx * k, y1 + 0.006 * k, -0.12 * k, 0.04 * k, 0.045 * k, 0.012 * k, 18);
            cil(oro, cx * k, y1 + 0.08 * k, -0.12 * k, 0.008 * k, 0.012 * k, 0.15 * k, 10);
            cil(oro, cx * k, y1 + 0.16 * k, -0.12 * k, 0.025 * k, 0.012 * k, 0.015 * k, 14);
            vela(cx * k, y1 + 0.168 * k, -0.12 * k, 0.13 * k, 0.012 * k);
          });
          /* ramo: flor de nube y cempasúchil en jarrito */
          var yJ = peana(0.22 * k, -0.15 * k, 0.07 * k, 0.03 * k);
          cil(M('#a0522d'), 0.22 * k, yJ + 0.045 * k, -0.15 * k, 0.03 * k, 0.04 * k, 0.09 * k, 16);
          cil(M('#efe6d2'), 0.22 * k, yJ + 0.06 * k, -0.15 * k, 0.034 * k, 0.037 * k, 0.012 * k, 16);
          for (var jn = 0; jn < 22; jn++) { var an2 = jn * 2.4, rr2 = Math.sqrt(jn / 22) * 0.07 * k; bola(M(jn % 4 ? '#f7f4ee' : '#f28a0c'), 0.22 * k + Math.cos(an2) * rr2, yJ + 0.12 * k + (0.07 * k - rr2) * 0.6, -0.15 * k + Math.sin(an2) * rr2 * 0.8, jn % 4 ? 0.011 * k : 0.018 * k); }
          papelPicado(yV + hC - 0.04 * k, -dV / 2 + 0.05 * k, wV - 0.12 * k, 9);
        } else {
          /* LA PRECIOSA SANGRE DE CRISTO: la cruz sobre su calvario de cantera con el paño rojo y la corona de espinas,
             el cirio adornado, el estandarte de la procesión y flores rojas y blancas */
          var cantera = M('#c9b79a'), yCal = y1;
          [[0.36, 0.2], [0.27, 0.15], [0.18, 0.1]].forEach(function (q) { caja(cantera, -0.05 * k, yCal + 0.025 * k, -0.08 * k, q[0] * k, 0.05 * k, q[1] * k); yCal += 0.05 * k; });
          var cruzM = M('#5a3a22');
          caja(cruzM, -0.05 * k, yCal + 0.24 * k, -0.08 * k, 0.03 * k, 0.48 * k, 0.026 * k);
          caja(cruzM, -0.05 * k, yCal + 0.36 * k, -0.08 * k, 0.26 * k, 0.03 * k, 0.026 * k);
          [[-0.18, 0.36], [0.08, 0.36], [-0.05, 0.49]].forEach(function (q) { caja(oro, q[0] * k, yCal + q[1] * k, -0.08 * k, 0.034 * k, 0.034 * k, 0.03 * k); });   /* remates de latón */
          var rojo = M('#9b1d2a');
          caja(rojo, -0.05 * k, yCal + 0.345 * k, -0.06 * k, 0.24 * k, 0.03 * k, 0.012 * k);
          [-1, 1].forEach(function (u) {
            var pa2 = caja(rojo, -0.05 * k + u * 0.1 * k, yCal + 0.25 * k, -0.058 * k, 0.045 * k, 0.18 * k, 0.008 * k); pa2.rotation.z = u * 0.08;
            caja(oro, -0.05 * k + u * 0.107 * k, yCal + 0.158 * k, -0.056 * k, 0.047 * k, 0.012 * k, 0.009 * k);   /* fleco dorado */
          });
          var corona = pieza(new THREE.TorusGeometry(0.035 * k, 0.006 * k, 6, 18), M('#6b5236'), -0.05 * k, yCal + 0.36 * k, -0.05 * k);
          for (var e2 = 0; e2 < 10; e2++) { var ae = e2 / 10 * Math.PI * 2, es = pieza(new THREE.ConeGeometry(0.003 * k, 0.016 * k, 4), M('#6b5236'), -0.05 * k + Math.cos(ae) * 0.035 * k, yCal + 0.36 * k + Math.sin(ae) * 0.035 * k, -0.05 * k); es.rotation.z = ae - Math.PI / 2; }
          /* cirio adornado */
          var yCi = peana(0.3 * k, 0.02 * k, 0.065 * k, 0.03 * k);
          cil(oro, 0.3 * k, yCi + 0.03 * k, 0.02 * k, 0.03 * k, 0.04 * k, 0.06 * k, 16);
          cil(M('#f6f1e6'), 0.3 * k, yCi + 0.06 * k + 0.17 * k, 0.02 * k, 0.024 * k, 0.026 * k, 0.34 * k, 18);
          [0.12, 0.22].forEach(function (yy, i) { cil(i ? oro : rojo, 0.3 * k, yCi + 0.06 * k + yy * k, 0.02 * k, 0.0265 * k, 0.0265 * k, 0.018 * k, 18); });
          caja(rojo, 0.3 * k, yCi + 0.06 * k + 0.17 * k, 0.02 * k + 0.026 * k, 0.03 * k, 0.006 * k, 0.002 * k);
          caja(rojo, 0.3 * k, yCi + 0.06 * k + 0.17 * k, 0.02 * k + 0.026 * k, 0.006 * k, 0.04 * k, 0.002 * k);
          vela(0.3 * k, yCi + 0.4 * k, 0.02 * k, 0.001 * k, 0.012 * k);
          /* estandarte de la procesión */
          var ex = -0.4 * k, ez = -0.14 * k;
          cil(oro, ex, y1 + 0.01 * k, ez, 0.04 * k, 0.045 * k, 0.02 * k, 16);
          cil(madera, ex, y1 + 0.29 * k, ez, 0.006 * k, 0.006 * k, 0.56 * k, 8);
          var trav = cil(oro, ex, y1 + 0.53 * k, ez, 0.005 * k, 0.005 * k, 0.17 * k, 8); trav.rotation.z = Math.PI / 2;
          bola(oro, ex, y1 + 0.575 * k, ez, 0.014 * k);
          caja(rojo, ex, y1 + 0.43 * k, ez + 0.005 * k, 0.15 * k, 0.19 * k, 0.004 * k);
          var picoE = pieza(new THREE.ConeGeometry(0.075 * k, 0.05 * k, 3), rojo, ex, y1 + 0.31 * k, ez + 0.005 * k); picoE.rotation.z = Math.PI; picoE.scale.z = 0.06;
          caja(oro, ex, y1 + 0.45 * k, ez + 0.009 * k, 0.014 * k, 0.09 * k, 0.002 * k); caja(oro, ex, y1 + 0.47 * k, ez + 0.009 * k, 0.06 * k, 0.014 * k, 0.002 * k);
          [-1, 1].forEach(function (u) { cil(oro, ex + u * 0.08 * k, y1 + 0.49 * k, ez, 0.002 * k, 0.002 * k, 0.07 * k, 4); bola(oro, ex + u * 0.08 * k, y1 + 0.45 * k, ez, 0.008 * k, 0.014 * k, 0.008 * k); });
          /* flores rojas y blancas al pie del calvario */
          [[-0.26, 0.1], [-0.2, 0.15], [0.1, 0.13], [0.16, 0.08], [-0.13, 0.17], [0.04, 0.18]].forEach(function (q, i) { bola(M('#3f6b3a'), q[0] * k, y1 + 0.01 * k, q[1] * k, 0.03 * k, 0.01 * k, 0.02 * k); flor(M(i % 2 ? '#f4efe4' : '#b5283a'), q[0] * k, y1 + 0.026 * k, q[1] * k, 0.02 * k); });
        }
        tope(wV + 0.1 * k, hM + hC + 0.06 * k, dV + 0.1 * k); radio = 0.85 * k;
      } else if (a.tipo === 'farol') {
        var yt = A.techo(x, z, y0) - y0, yF = Math.min(yt - 0.3 * k, 2.25 * k);
        pieza(new THREE.CylinderGeometry(0.008 * k, 0.008 * k, yt - yF, 6), hojalata, 0, (yt + yF) / 2, 0);
        pieza(new THREE.ConeGeometry(0.17 * k, 0.12 * k, 6), hojalata, 0, yF - 0.04 * k, 0);
        pieza(new THREE.CylinderGeometry(0.13 * k, 0.11 * k, 0.3 * k, 6, 1, true), luz, 0, yF - 0.25 * k, 0).material = new THREE.MeshBasicMaterial({ color: '#ffcf70', transparent: true, opacity: 0.75, side: THREE.DoubleSide, toneMapped: false });
        for (var q = 0; q < 6; q++) { var aq = q * Math.PI / 3 + Math.PI / 6; pieza(new THREE.BoxGeometry(0.012 * k, 0.32 * k, 0.012 * k), hojalata, Math.cos(aq) * 0.12 * k, yF - 0.25 * k, Math.sin(aq) * 0.12 * k); }
        pieza(new THREE.CylinderGeometry(0.12 * k, 0.08 * k, 0.05 * k, 6), hojalata, 0, yF - 0.42 * k, 0);
        var nuc = pieza(esf, luz, 0, yF - 0.25 * k, 0); nuc.scale.set(0.04 * k, 0.07 * k, 0.04 * k);
        radio = 0;
      } else return;
      G.add(g); g.updateMatrixWorld(true);
      if (radio) adornosHechos.push({ x: x, z: z, r: radio });
    });
  }
  function armar(r, ub, k, G) {
    var P = paleta(), M = medidas(k), w = M.w, h = M.h, W = M.W, D = M.D, hb = M.hb, Hc = M.Hc, th = M.th, g = new THREE.Group();
    function caja(ancho, alto, fondo, mat, x, y, z, nombre) { var o = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), mat); o.position.set(x, y, z); o.name = nombre || 'sincol_creditos'; g.add(o); return o; }
    var cv = document.createElement('canvas'); cv.width = 1024; cv.height = 1410; dibujar(cv, r);
    var tex = new THREE.CanvasTexture(cv); if ('colorSpace' in tex && THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    var madera = new THREE.MeshLambertMaterial({ color: P.marco }), laton = new THREE.MeshLambertMaterial({ color: P.oro, emissive: new THREE.Color(P.oro), emissiveIntensity: 0.25 });
    var oscura = new THREE.MeshLambertMaterial({ color: P.marco }); oscura.color.multiplyScalar(0.7);
    /* mueble de abajo: zócalo, cuerpo con dos puertitas y filo de latón */
    caja(W + 0.06 * k, 0.06 * k, D + 0.06 * k, oscura, 0, 0.03 * k, D / 2);
    caja(W, hb - 0.06 * k, D, madera, 0, 0.06 * k + (hb - 0.06 * k) / 2, D / 2);
    [-1, 1].forEach(function (u) {
      caja(W / 2 - 0.12 * k, hb - 0.2 * k, 0.02 * k, oscura, u * W / 4, hb / 2 + 0.01 * k, D + 0.01 * k);
      caja(0.1 * k, 0.025 * k, 0.03 * k, laton, u * 0.08 * k, hb / 2 + 0.01 * k, D + 0.03 * k);
    });
    /* filo de latón: sobresale un poco por arriba y por los lados para no empalmarse con la tapa del mueble */
    caja(W + 0.03 * k, 0.04 * k, D + 0.03 * k, laton, 0, hb - 0.012 * k, D / 2);
    /* la caja de vidrio: fondo de madera con la hoja de nombres, cuatro postes, vidrio al frente y a los lados */
    caja(W, Hc, 0.05 * k, madera, 0, hb + Hc / 2, 0.025 * k);
    var hoja = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
    hoja.position.set(0, hb + 0.08 * k + h / 2, 0.053 * k); hoja.name = 'sincol_creditos_hoja'; g.add(hoja);
    [-1, 1].forEach(function (u) { [0.03 * k, D - 0.03 * k].forEach(function (z) { caja(0.06 * k, Hc, 0.06 * k, madera, u * (W / 2 - 0.03 * k), hb + Hc / 2, z); }); });
    var vidrio = new THREE.MeshBasicMaterial({ color: '#d8ecf5', map: brillo(), transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
    var frente = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.12 * k, Hc), vidrio); frente.position.set(0, hb + Hc / 2, D - 0.03 * k); frente.name = 'sincol_creditos_vidrio'; frente.renderOrder = 2; g.add(frente);
    [-1, 1].forEach(function (u) { var l = new THREE.Mesh(new THREE.PlaneGeometry(D - 0.12 * k, Hc), vidrio); l.rotation.y = Math.PI / 2; l.position.set(u * (W / 2 - 0.03 * k), hb + Hc / 2, D / 2); l.name = 'sincol_creditos_vidrio'; l.renderOrder = 2; g.add(l); });
    /* cornisa con moldura, copete al frente y una barra de luz por dentro */
    var yT = hb + Hc;
    caja(W + 0.08 * k, th, D + 0.08 * k, madera, 0, yT + th / 2, D / 2);
    caja(W + 0.16 * k, 0.04 * k, D + 0.14 * k, oscura, 0, yT + th + 0.02 * k, D / 2);
    caja(W + 0.1 * k, 0.025 * k, 0.02 * k, laton, 0, yT + 0.02 * k, D + 0.05 * k);
    caja(w * 0.42, 0.16 * k, 0.05 * k, madera, 0, yT + th + 0.12 * k, D * 0.7);
    var medalla = new THREE.Mesh(new THREE.CylinderGeometry(0.07 * k, 0.07 * k, 0.03 * k, 20), laton); medalla.rotation.x = Math.PI / 2; medalla.position.set(0, yT + th + 0.12 * k, D * 0.7 + 0.035 * k); medalla.name = 'sincol_creditos'; g.add(medalla);
    caja(w * 0.9, 0.03 * k, 0.04 * k, laton, 0, yT - 0.04 * k, D * 0.55);
    /* dos macetitas de cempasúchil sobre la cornisa */
    var barro = new THREE.MeshLambertMaterial({ color: '#9a4a22' }), flor = new THREE.MeshLambertMaterial({ color: '#f28a0c' }), esf = new THREE.SphereGeometry(1, 8, 6), yP = yT + th + 0.04 * k;
    [-1, 1].forEach(function (u) {
      var cx = u * (W / 2 - 0.1 * k), o = new THREE.Mesh(esf, barro); o.scale.set(0.07 * k, 0.06 * k, 0.07 * k); o.position.set(cx, yP + 0.05 * k, D / 2); o.name = 'sincol_creditos'; g.add(o);
      for (var j = 0; j < 7; j++) { var f = new THREE.Mesh(esf, flor); f.scale.setScalar(0.03 * k); f.position.set(cx + (Math.random() - 0.5) * 0.1 * k, yP + 0.11 * k + Math.random() * 0.05 * k, D / 2 + (Math.random() - 0.5) * 0.1 * k); f.name = 'sincol_creditos'; g.add(f); }
    });
    /* para chocar: un solo bloque con el tamaño del mueble (invisible) */
    var tope = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08 * k, yT + th, D + 0.06 * k), new THREE.MeshBasicMaterial({ visible: false }));
    tope.position.set(0, (yT + th) / 2, D / 2); tope.name = 'creditos_tope'; g.add(tope);
    g.position.set(ub.x + ub.fx * 0.02, ub.y0, ub.z + ub.fz * 0.02);
    g.rotation.y = Math.atan2(ub.fx, ub.fz);
    G.add(g); g.updateMatrixWorld(true);
    r.grupo = g; r.cv = cv; r.tex = tex; r.madera = madera; r.oscura = oscura; r.laton = laton; r.D = D;
    r.caja = new THREE.Box3().setFromObject(frente).union(new THREE.Box3().setFromObject(hoja));
  }
  function repintar() {
    var P = paleta();
    lista.forEach(function (r) { if (!r.cv) return; dibujar(r.cv, r); r.tex.needsUpdate = true; r.madera.color.set(P.marco); r.oscura.color.set(P.marco).multiplyScalar(0.7); r.laton.color.set(P.oro); r.laton.emissive.set(P.oro); });
  }

  /* ---------- apuntar, tocar y abrir los créditos ---------- */
  function abrir() { if (S3D.Escena && S3D.Escena.creditos) S3D.Escena.creditos(); }
  function ocupado() { return Museo.abierto || Museo.enPortada || Museo.hover || (S3D.Textos && S3D.Textos.abierto()); }
  function quien(ray) {
    var mejor = null, dm = 10, v = new THREE.Vector3();
    lista.forEach(function (r) { if (!r.caja) return; var p = ray.intersectBox(r.caja, v); if (!p) return; var d = ray.origin.distanceTo(p); if (d < dm) { dm = d; mejor = r; } });
    return mejor;
  }
  function mostrarPista(r) {
    if (!pista) { pista = document.createElement('div'); pista.className = 'pl-pista mm-carta-pista'; pista.setAttribute('aria-hidden', 'true'); document.body.appendChild(pista); }
    if (r) pista.innerHTML = (ESTA_TACTIL ? '<kbd>☝</kbd><span>Toca para ver los créditos' : '<kbd>E</kbd><span>o clic · Ver los créditos') + '</span>';
    pista.classList.toggle('es-d', esDig()); pista.classList.toggle('is-visible', !!r);
  }
  function bucle() {
    var rc = new THREE.Raycaster(), o = new THREE.Vector3(), d = new THREE.Vector3(), ult = 0, ultM = 0;
    (function paso(t) {
      requestAnimationFrame(paso);
      if (t - ult < 120) return; ult = t;
      if (t - ultM > 1500) { ultM = t; var md = esDig() ? 'd' : 'a'; if (md !== modoAnt) { modoAnt = md; repintar(); } }
      var cam = escenaRef && escenaRef.camera, nuevo = null;
      if (cam && !ocupado()) { cam.getWorldPosition(o); cam.getWorldDirection(d); rc.set(o, d); nuevo = quien(rc.ray); }
      if (nuevo !== apuntada) { apuntada = nuevo; mostrarPista(nuevo); }
    })(performance.now());
    window.addEventListener('mousedown', function (e) { if (!apuntada || !document.pointerLockElement || ocupado() || e.button !== 0) return; e.stopPropagation(); abrir(); }, true);
    window.addEventListener('keydown', function (e) {
      if (!apuntada || ocupado()) return;
      if ((e.code === 'KeyE' || e.code === 'Enter') && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); e.stopPropagation(); abrir(); }
    }, true);
    var ini = null, rt = new THREE.Raycaster();
    document.addEventListener('touchstart', function (e) { if (e.touches.length === 1) ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (!ini || !escenaRef || ocupado() || !e.target || e.target.tagName !== 'CANVAS') { ini = null; return; }
      var q = e.changedTouches[0], ok = performance.now() - ini.t < 350 && Math.hypot(q.clientX - ini.x, q.clientY - ini.y) < 12; ini = null; if (!ok) return;
      var b = e.target.getBoundingClientRect();
      rt.setFromCamera(new THREE.Vector2((q.clientX - b.left) / b.width * 2 - 1, -((q.clientY - b.top) / b.height) * 2 + 1), escenaRef.camera);
      if (quien(rt.ray)) abrir();
    }, { passive: true });
  }


  /* ---------- FUNDIR LO QUE NO SE MUEVE (dic. 2026) ----------
     Cada vitrina y cada adorno se armaba con decenas de piezas sueltas (tablas, postes, flores, casitas y árboles
     de las maquetas…): unas 420 llamadas de dibujo por cuadro solo aquí, el grupo que más pesaba en la tarjeta de
     video. Nada de eso se mueve después, así que dentro de CADA vitrina/adorno las piezas con el mismo material
     se juntan en una sola malla (≈ 7 por vitrina). Se hace por vitrina y no por sala para que la cámara siga
     ocultando las que no ve. Los materiales son los mismos objetos: el cambio Antiguo/Digital sigue funcionando.
     No se tocan: los topes invisibles para chocar, las mallas con instancias y lo que tenga «nofundir» en el nombre. */
  function fundir(grupo) {
    grupo.updateMatrixWorld(true);
    var inv = new THREE.Matrix4().copy(grupo.matrixWorld).invert(), lotes = {}, quitar = [], antes = 0;
    var firma = function (g) { return Object.keys(g.attributes).sort().map(function (k) { var a = g.attributes[k]; return k + a.itemSize + (a.isInterleavedBufferAttribute ? 'i' : ''); }).join(','); };
    grupo.traverse(function (o) {
      if (!o.isMesh || !o.visible || o.isInstancedMesh || o.isSkinnedMesh || !o.geometry || !o.geometry.attributes.position) return;
      if (Array.isArray(o.material) || !o.material || o.material.visible === false || /tope|nofundir/.test(o.name) || o.geometry.morphAttributes && Object.keys(o.geometry.morphAttributes).length) return;
      var f = firma(o.geometry); if (/i/.test(f.replace(/[a-z]+\d/g, ''))) return;      /* atributos intercalados: se dejan */
      var g0 = o.geometry; if (Object.keys(g0.attributes).some(function (k2) { return !(g0.attributes[k2].array instanceof Float32Array); })) return;
      antes++;
      var clave = o.material.uuid + '|' + f + '|' + (o.renderOrder || 0) + '|' + (o.name.indexOf('_vidrio') >= 0 ? 'v' : '');
      (lotes[clave] = lotes[clave] || []).push(o);
    });
    var hechas = 0, m = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
    Object.keys(lotes).forEach(function (k) {
      var L = lotes[k]; if (L.length < 2) return;
      var attrs = Object.keys(L[0].geometry.attributes), total = 0, totalI = 0;
      L.forEach(function (o) { var g = o.geometry; total += g.attributes.position.count; totalI += g.index ? g.index.count : g.attributes.position.count; });
      var datos = {}; attrs.forEach(function (a) { datos[a] = new Float32Array(total * L[0].geometry.attributes[a].itemSize); });
      var idx = total > 65535 ? new Uint32Array(totalI) : new Uint16Array(totalI), base = 0, bi = 0;
      L.forEach(function (o) {
        var g = o.geometry, n = g.attributes.position.count;
        o.updateMatrixWorld(true); m.multiplyMatrices(inv, o.matrixWorld); nm.getNormalMatrix(m);
        attrs.forEach(function (a) {
          var src = g.attributes[a], sz = src.itemSize, dst = datos[a];
          for (var i = 0; i < n; i++) {
            if (a === 'position') { v.fromBufferAttribute(src, i).applyMatrix4(m); dst[(base + i) * 3] = v.x; dst[(base + i) * 3 + 1] = v.y; dst[(base + i) * 3 + 2] = v.z; }
            else if (a === 'normal') { v.fromBufferAttribute(src, i).applyMatrix3(nm).normalize(); dst[(base + i) * 3] = v.x; dst[(base + i) * 3 + 1] = v.y; dst[(base + i) * 3 + 2] = v.z; }
            else for (var c = 0; c < sz; c++) dst[(base + i) * sz + c] = src.array[i * sz + c];
          }
        });
        if (g.index) for (var j = 0; j < g.index.count; j++) idx[bi++] = g.index.array[j] + base;
        else for (var j2 = 0; j2 < n; j2++) idx[bi++] = base + j2;
        base += n;
      });
      var geo = new THREE.BufferGeometry();
      attrs.forEach(function (a) { geo.setAttribute(a, new THREE.BufferAttribute(datos[a], L[0].geometry.attributes[a].itemSize)); });
      geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingBox(); geo.computeBoundingSphere();
      var una = new THREE.Mesh(geo, L[0].material);
      una.name = (L[0].name.indexOf('_vidrio') >= 0 ? 'sincol_creditos_vidrio' : 'sincol_creditos') + '_fundido'; una.renderOrder = L[0].renderOrder || 0;
      una.matrixAutoUpdate = false; una.updateMatrix();
      grupo.add(una); hechas++;
      L.forEach(function (o) { quitar.push(o); });
    });
    var geos = [];
    quitar.forEach(function (o) { if (o.parent) o.parent.remove(o); if (geos.indexOf(o.geometry) < 0) geos.push(o.geometry); });
    /* las geometrías que ya nadie usa se sueltan (algunas, como la esfera de las flores, se comparten) */
    geos.forEach(function (g) { var usada = false; grupo.traverse(function (o) { if (o.geometry === g) usada = true; }); if (!usada) g.dispose(); });
    return { antes: antes, despues: antes - quitar.length + hechas };
  }

  /* ---------- arranque ---------- */
  function intentar() {
    if (hecho) return;
    var m = document.getElementById('museo-modelo'), e = m && m.sceneEl;
    if (!Museo.sala || !m || !e || !m.getObject3D('mesh') || !document.getElementById('player')) { if (++intentos < 240) setTimeout(intentar, 500); return; }
    hecho = true;
    var d = Museo.sala.muroNombres;
    if (!d || !Array.isArray(d.retablos) || !d.retablos.length) return;
    escenaRef = e;
    try {
      var o3 = m.getObject3D('mesh'); o3.updateMatrixWorld(true);
      var A = armado(o3), k = A.k, Md = medidas(k);
      var raiz = document.createElement('a-entity'); raiz.id = 'vitrinas-de-creditos';
      raiz.setAttribute('colisionable', 'excluir: nocol, sincol'); e.appendChild(raiz);
      var G = new THREE.Group(); G.name = 'creditos-vitrinas';
      d.retablos.forEach(function (l) {
        var C = contenido(d, l.muestra); if (!C) { console.warn('[Retablos] «' + l.muestra + '» no tiene nombres en data.js.'); return; }
        var r = { contenido: C, lugar: l };
        var ub = A.ubicar(l, Md.W + 0.16 * k);
        if (!ub) { console.warn('[Retablos] No encontré muro libre para «' + C.titulo + '» cerca de x ' + l.x + ', z ' + l.z + '.'); return; }
        armar(r, ub, k, G); lista.push(r);
      });
      if (Array.isArray(d.adornos)) construirAdornos(d.adornos, A, G);
      /* r.caja (para apuntar) ya se midió en armar(); desde aquí las piezas pueden fundirse */
      var cuenta = { antes: 0, despues: 0 };
      G.children.slice().forEach(function (g) { try { var c = fundir(g); cuenta.antes += c.antes; cuenta.despues += c.despues; } catch (e2) { console.warn('[Retablos] No se pudo fundir una vitrina:', e2); } });
      if (S3D.DEPURAR) console.info('[Retablos] piezas dibujadas: ' + cuenta.antes + ' → ' + cuenta.despues);
      if (lista.length || adornosHechos.length) { var poner = function () { raiz.setObject3D('mesh', G); }; if (raiz.hasLoaded) poner(); else raiz.addEventListener('loaded', poner); }
      if (lista.length) bucle();
    } catch (er) { console.warn('[Retablos] No se pudieron colgar:', er); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

  /* nadie (bancas, gente, adornos) se pone delante de un retablo */
  function zonas() { return lista.filter(function (r) { return r.grupo; }).map(function (r) { var g = r.grupo; var dd = (r.D || 0) + 1.0; return { x: g.position.x + Math.sin(g.rotation.y) * dd, z: g.position.z + Math.cos(g.rotation.y) * dd, r: 2.0 }; }).concat(adornosHechos); }
  if (S3D.Bienvenida && S3D.Bienvenida.zonas) { var zb = S3D.Bienvenida.zonas; S3D.Bienvenida.zonas = function () { return (zb() || []).concat(zonas()); }; }
  else { S3D.Bienvenida = S3D.Bienvenida || {}; S3D.Bienvenida.zonas = zonas; }
  S3D.Retablos = { lista: function () { return lista; }, zonas: zonas, fundir: fundir, _prueba: { contenido: contenido, dibujar: dibujar, armar: armar, medidas: medidas, adornos: construirAdornos } };
});