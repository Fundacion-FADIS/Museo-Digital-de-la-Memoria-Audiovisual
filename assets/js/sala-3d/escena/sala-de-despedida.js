/* escena/sala-de-despedida.js
   LA SALA DE DESPEDIDA: el cuarto del fondo, detrás de la última sección, adornado como el final.
   Parte de la sala 3D. Se configura en data.js → salas[…].despedida (solo la sala 1 por ahora).
   Usa de otros archivos: mostrarAviso, pocoMovimiento, Museo.
   Comparte con otros archivos: Despedida (sus zonas evitan que la vida de la sala ponga cosas aquí).
*/
SalaPartes.parte('escena/sala-de-despedida', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var mostrarAviso = S3D.mostrarAviso, pocoMovimiento = S3D.pocoMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo;

  /* ======================================================================
     QUÉ HAY EN EL CUARTO (puerta al este; todo se acomoda solo a sus medidas)
       · Al fondo, frente a la puerta: la RECEPCIÓN DE CIERRE con la carta de despedida
         (la arma obras/vitrina-de-las-cartas.js con data.js → cartas.cierre).
       · Una ALFOMBRA ROJA de la puerta al mostrador, con postes dorados y cordón de terciopelo.
       · Lado norte, un CINE: pantalla con «Fin», telón y cenefa rojos, tarima, una fila de
         butacas y un proyector de 35 mm con su haz de luz (los rollos giran).
       · Lado sur, el MURO DE AGRADECIMIENTOS (con los logos de la fundación y de Cultura ·
         Imcine · Focine) y un atril con el LIBRO DE VISITAS.
       · Sobre la puerta, una MARQUESINA de focos: por dentro «Gracias por su visita»; por fuera,
         en la última sección, «Despedida · Fin del recorrido» para invitar a pasar.
       · Papel picado en el techo, macetas de cempasúchil y manchas de luz en el piso.
     Sin luces reales (no cuesta rendimiento): lo que brilla es pintado.
     Cambia con el modo Antiguo / Digital del sitio (azul noche, aqua y oro viejo), sin recargar.
     Respeta "Menos movimiento" (todo quieto) y "Quitar adornos" (sin papel picado ni haces).
     Lo que estorba al caminar (postes, butacas, proyector, atril, macetas, tarima) colisiona.

     data.js → salas[…].despedida:
       x: [oeste, este], z: [norte, sur]   ← las paredes de adentro del cuarto, en el plano
       puertaZ: z del centro de la puerta (la puerta está en el muro del este)
       Opcionales: titulo, texto (muro de agradecimientos) · pantalla (la palabra de la pantalla)
     ====================================================================== */
  var Despedida = (function () {
    var hecho = false, intentos = 0, raiz = null, html = document.documentElement;
    var C = null;                 /* medidas del cuarto ya calculadas */
    var vivos = [];               /* cosas que se animan */
    var adornos = [];             /* se esconden con "Quitar adornos" */
    var avisado = false, cerca = false, ultT = 0;
    var tintes = { luces: [], tela: [], muebles: [], hilo: [] };   /* materiales que se tiñen con el modo (también los de la sala de bienvenida) */
    var reduce = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;

    function conf() { var s = Museo && Museo.sala; var d = s && s.despedida; return d && d.x && d.z && d.x.length === 2 && d.z.length === 2 ? d : null; }
    function quieto() { return (pocoMovimiento && pocoMovimiento()) || (reduce && reduce.matches) || html.classList.contains('a11y-anim-nada'); }
    function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }

    /* ---------- zonas: el cuarto entero queda para la despedida ---------- */
    function zonas() {
      var d = conf(); if (!d) return [];
      var x0 = Math.min(d.x[0], d.x[1]), x1 = Math.max(d.x[0], d.x[1]), z0 = Math.min(d.z[0], d.z[1]), z1 = Math.max(d.z[0], d.z[1]), L = [];
      for (var x = x0 + 0.8; x < x1; x += 1.5) for (var z = z0 + 0.8; z < z1; z += 1.5) L.push({ x: x, z: z, r: 1.25 });
      return L;
    }

    /* ---------- utilidades de geometría ---------- */
    var V3 = function (x, y, z) { return new THREE.Vector3(x, y, z); };
    function mat4(x, y, z, ry, sx, sy, sz, rx, rz) {
      var m = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
      return m.compose(V3(x, y, z), q, V3(sx == null ? 1 : sx, sy == null ? 1 : sy, sz == null ? 1 : sz));
    }
    function col(hex) { var c = new THREE.Color(hex); return [c.r, c.g, c.b]; }
    /* un "lote": muchas piezas de un mismo material en UNA sola malla (pocas llamadas de dibujo) */
    function Lote() { this.p = []; this.n = []; this.c = []; this.u = []; }
    Lote.prototype.add = function (geo, m, hex, padre) {
      var g = geo.index ? geo.toNonIndexed() : geo.clone();
      if (padre) m = padre.clone().multiply(m);
      g.applyMatrix4(m);
      var P = g.attributes.position.array, N = g.attributes.normal.array, c = col(hex);
      for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
      for (var j = 0; j < P.length / 3; j++) this.c.push(c[0], c[1], c[2]);
      var U = g.attributes.uv ? g.attributes.uv.array : null;
      for (var q = 0; q < P.length / 3; q++) this.u.push(U ? U[q * 2] : 0, U ? U[q * 2 + 1] : 0);
      g.dispose(); if (geo !== g) geo.dispose();
    };
    Lote.prototype.malla = function (material, nombre) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.computeBoundingSphere();
      var m = new THREE.Mesh(g, material); m.name = nombre; return m;
    };
    function texDe(cv) { var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
    function lienzo(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function rrect(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
    function envolver(x, txt, ancho) {
      var pal = String(txt).split(/\s+/), lineas = [], l = '';
      pal.forEach(function (p) { var t = l ? l + ' ' + p : p; if (x.measureText(t).width > ancho && l) { lineas.push(l); l = p; } else l = t; });
      if (l) lineas.push(l); return lineas;
    }
    function imagen(src, listo) { var im = new Image(); im.decoding = 'async'; im.onload = function () { listo(im); }; im.onerror = function () {}; im.src = src; return im; }
    /* MODO: Antiguo (café, oro, crema) o Digital (azul noche, aqua y oro viejo), como el resto del sitio.
       Cada textura se guarda su manera de repintarse; Despedida.modo() las repinta todas al cambiar. */
    function dig() { return S3D.MODO === 'digital'; }
    var repintes = [];
    function P_(a, d) { return dig() ? d : a; }
    var SERIF = 'Fraunces, Georgia, "Times New Roman", serif', SANS = 'Inter, system-ui, sans-serif', MONO = '"Courier Prime", "Courier New", monospace';

    /* ---------- texturas pintadas ---------- */
    function texAlfombra() {
      var cv = lienzo(256, 1024), x = cv.getContext('2d'), t = null;
      var mota = []; for (var i = 0; i < 2600; i++) mota.push([Math.random() * 256, Math.random() * 1024, Math.random() * 0.08]);
      function pintar() {
        var g = x.createLinearGradient(0, 0, 256, 0);
        g.addColorStop(0, P_('#5e0f16', '#0a1a33')); g.addColorStop(0.5, P_('#9b1c27', '#13305a')); g.addColorStop(1, P_('#5e0f16', '#0a1a33'));
        x.fillStyle = g; x.fillRect(0, 0, 256, 1024);
        mota.forEach(function (m) { x.fillStyle = 'rgba(0,0,0,' + m[2] + ')'; x.fillRect(m[0], m[1], 2, 2); });
        x.fillStyle = P_('#c9932f', '#38e6d4'); x.fillRect(14, 0, 8, 1024); x.fillRect(234, 0, 8, 1024);
        x.fillStyle = P_('rgba(240,197,106,.55)', 'rgba(217,178,76,.6)'); x.fillRect(28, 0, 3, 1024); x.fillRect(225, 0, 3, 1024);
        x.strokeStyle = P_('rgba(240,197,106,.28)', 'rgba(56,230,212,.3)'); x.lineWidth = 3;
        for (var y = 64; y < 1024; y += 128) { x.beginPath(); x.moveTo(128, y - 40); x.lineTo(168, y); x.lineTo(128, y + 40); x.lineTo(88, y); x.closePath(); x.stroke(); }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = texDe(cv); t.wrapT = THREE.RepeatWrapping; repintes.push(pintar); return t;
    }
    function texPantalla(palabra) {
      var cv = lienzo(1600, 900), x = cv.getContext('2d'), t = null;
      var rayas = []; for (var i = 0; i < 40; i++) rayas.push([Math.random() * 1600, (Math.random() - 0.5) * 30, Math.random() * 0.07, Math.random() * 2]);
      var grano = []; for (var k = 0; k < 900; k++) grano.push([Math.random() * 1600, Math.random() * 900, Math.random() * 0.05]);
      function pintar() {
        var D = dig(), luz = D ? '233,241,248' : '243,230,200';
        var g = x.createRadialGradient(800, 430, 80, 800, 450, 900);
        g.addColorStop(0, D ? '#12304f' : '#4a3826'); g.addColorStop(0.55, D ? '#0a1a30' : '#2a1f14'); g.addColorStop(1, D ? '#03070f' : '#0b0805');
        x.fillStyle = g; x.fillRect(0, 0, 1600, 900);
        if (D) { x.fillStyle = 'rgba(56,230,212,.05)'; for (var sl = 0; sl < 900; sl += 6) x.fillRect(0, sl, 1600, 2); }      /* líneas de pantalla */
        rayas.forEach(function (r) { x.strokeStyle = 'rgba(' + luz + ',' + r[2] + ')'; x.lineWidth = r[3]; x.beginPath(); x.moveTo(r[0], 0); x.lineTo(r[0] + r[1], 900); x.stroke(); });
        grano.forEach(function (p) { x.fillStyle = 'rgba(' + luz + ',' + p[2] + ')'; x.fillRect(p[0], p[1], 2, 2); });
        x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = D ? '#e9f1f8' : '#f3e6c8';
        x.shadowColor = D ? 'rgba(56,230,212,.55)' : 'rgba(240,197,106,.35)'; x.shadowBlur = 30;
        x.font = 'italic 300 330px ' + SERIF; x.fillText(palabra || 'Fin', 800, 520);
        x.shadowBlur = 0;
        var oro = D ? '#38e6d4' : '#c9932f';
        x.strokeStyle = oro; x.lineWidth = 3; x.beginPath(); x.moveTo(560, 590); x.lineTo(760, 590); x.moveTo(840, 590); x.lineTo(1040, 590); x.stroke();
        x.fillStyle = D ? '#d9b24c' : '#c9932f'; x.beginPath(); x.moveTo(800, 578); x.lineTo(812, 590); x.lineTo(800, 602); x.lineTo(788, 590); x.closePath(); x.fill();
        x.fillStyle = D ? '#dce8f3' : '#e8d8b4'; x.font = '400 54px ' + SERIF; x.fillText('Gracias por recorrer la sala', 800, 690);
        x.fillStyle = D ? 'rgba(56,230,212,.75)' : 'rgba(232,216,180,.7)'; x.font = '700 26px ' + MONO; x.fillText('A R C H I V O   F O C I N E   ·   S A L A   1', 800, 790);
        var v = x.createRadialGradient(800, 450, 380, 800, 450, 960); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); x.fillStyle = v; x.fillRect(0, 0, 1600, 900);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = texDe(cv); repintes.push(pintar);
      if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('italic 300 100px Fraunces'), document.fonts.load('400 40px Fraunces')]).then(pintar).catch(function () {});
      return t;
    }
    function texGracias(d) {
      /* el mismo lenguaje del sitio: cinta de cine de archivo, café oscuro, filete dorado y la placa
         blanca con los logos de Cultura · Imcine · Focine (como en el pie de página) */
      var W = 2048, H = 1152, cv = lienzo(W, H), x = cv.getContext('2d'), logoI = null, t = null;
      var titulo = d.titulo || 'Gracias por tu visita';
      var texto = d.texto || 'Esta sala se levantó gracias al diálogo generoso, la sensibilidad y el trabajo de los equipos de investigación, creación, gestión y apoyo técnico, y de las personas aliadas comunitarias que compartieron sus saberes, recuerdos y fotografías. Recordar también es un acto de cariño por el territorio.';
      var ruido = []; for (var r = 0; r < 2200; r++) ruido.push([Math.random() * W, Math.random() * H, Math.random() * 0.06]);
      function pintar() {
        var D = dig(), ORO = D ? '#38e6d4' : '#c9932f', ORO2 = D ? '#38e6d4' : '#f0c56a', NOMBRE = D ? '#d9b24c' : '#f0c56a', CREMA = D ? '#e9f1f8' : '#f4ead0';
        var LUZ = D ? '56,230,212' : '240,197,106', TXT = D ? '233,241,248' : '244,234,208';
        var g = x.createRadialGradient(W * 0.5, H * 0.35, 80, W * 0.5, H * 0.5, W * 0.75);
        g.addColorStop(0, D ? '#13294a' : '#4a2c16'); g.addColorStop(0.6, D ? '#0a1730' : '#2e1a0c'); g.addColorStop(1, D ? '#040a16' : '#170c05');
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        ruido.forEach(function (p) { x.fillStyle = 'rgba(' + TXT + ',' + p[2] + ')'; x.fillRect(p[0], p[1], 2, 2); });
        /* perforaciones de película arriba y abajo */
        x.fillStyle = D ? 'rgba(120,220,255,.18)' : 'rgba(244,234,208,.16)';
        for (var px = 70; px < W - 60; px += 58) { rrect(x, px, 34, 30, 20, 4); x.fill(); rrect(x, px, H - 54, 30, 20, 4); x.fill(); }
        /* filete dorado doble */
        x.strokeStyle = ORO; x.lineWidth = 5; rrect(x, 70, 82, W - 140, H - 164, 18); x.stroke();
        x.strokeStyle = 'rgba(' + LUZ + ',.35)'; x.lineWidth = 2; rrect(x, 88, 100, W - 176, H - 200, 12); x.stroke();
        /* esquinas */
        x.fillStyle = ORO;
        [[110, 122], [W - 110, 122], [110, H - 122], [W - 110, H - 122]].forEach(function (c) { x.beginPath(); x.moveTo(c[0], c[1] - 14); x.lineTo(c[0] + 14, c[1]); x.lineTo(c[0], c[1] + 14); x.lineTo(c[0] - 14, c[1]); x.closePath(); x.fill(); });
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        /* encabezado con el foco del proyector */
        x.font = '700 30px ' + MONO; var eti = 'S A L A   1   ·   F I N   D E L   R E C O R R I D O', we = x.measureText(eti).width;
        x.fillStyle = ORO2; x.fillText(eti, W / 2, 190);
        x.fillStyle = 'rgba(' + LUZ + ',.8)'; x.fillRect(W / 2 - we / 2 - 230, 179, 190, 2); x.fillRect(W / 2 + we / 2 + 40, 179, 190, 2);
        x.save(); x.shadowColor = ORO2; x.shadowBlur = 18; x.fillStyle = ORO2;
        x.beginPath(); x.arc(W / 2 - we / 2 - 250, 180, 9, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(W / 2 + we / 2 + 250, 180, 9, 0, Math.PI * 2); x.fill(); x.restore();
        /* título */
        x.save(); x.shadowColor = 'rgba(' + LUZ + ',.45)'; x.shadowBlur = 34; x.fillStyle = CREMA; x.font = '600 124px ' + SERIF; x.fillText(titulo, W / 2, 322); x.restore();
        /* adorno */
        x.strokeStyle = ORO; x.lineWidth = 3; x.beginPath(); x.moveTo(W / 2 - 230, 362); x.lineTo(W / 2 - 26, 362); x.moveTo(W / 2 + 26, 362); x.lineTo(W / 2 + 230, 362); x.stroke();
        x.fillStyle = NOMBRE; x.beginPath(); x.moveTo(W / 2, 348); x.lineTo(W / 2 + 14, 362); x.lineTo(W / 2, 376); x.lineTo(W / 2 - 14, 362); x.closePath(); x.fill();
        /* texto */
        x.fillStyle = 'rgba(' + TXT + ',.92)'; x.font = '400 40px ' + SERIF;
        envolver(x, texto, 1620).slice(0, 4).forEach(function (l, i) { x.fillText(l, W / 2, 440 + i * 56); });
        /* el apoyo: placa blanca iluminada y la leyenda, dentro del filete */
        x.fillStyle = ORO2; x.font = '700 24px ' + MONO; x.fillText('A G R A D E C I M I E N T O', W / 2, 702);
        var pw = 860, ph = 150, pxx = (W - pw) / 2, py = 724;
        x.save(); x.shadowColor = 'rgba(' + LUZ + ',.6)'; x.shadowBlur = 46; x.fillStyle = '#fff'; rrect(x, pxx, py, pw, ph, 20); x.fill(); x.restore();
        x.strokeStyle = 'rgba(' + LUZ + ',.85)'; x.lineWidth = 3; rrect(x, pxx, py, pw, ph, 20); x.stroke();
        if (logoI) { var iw = 760, ih = iw * logoI.height / logoI.width; if (ih > ph - 30) { ih = ph - 30; iw = ih * logoI.width / logoI.height; } x.drawImage(logoI, (W - iw) / 2, py + (ph - ih) / 2, iw, ih); }
        /* leyenda con los nombres en dorado (dos renglones, dentro del marco) */
        function renglon(partes, y) {
          x.font = '400 29px ' + SANS; var ancho = 0;
          partes.forEach(function (p) { x.font = (p[1] ? '600 ' : '400 ') + '29px ' + SANS; ancho += x.measureText(p[0]).width; });
          var cx = W / 2 - ancho / 2; x.textAlign = 'left';
          partes.forEach(function (p) { x.font = (p[1] ? '600 ' : '400 ') + '29px ' + SANS; x.fillStyle = p[1] ? NOMBRE : 'rgba(' + TXT + ',.88)'; x.fillText(p[0], cx, y); cx += x.measureText(p[0]).width; });
          x.textAlign = 'center';
        }
        renglon([['Proyecto realizado con el apoyo del '], ['Instituto Mexicano de Cinematografía (Imcine)', 1], [',']], 942);
        renglon([['a través del '], ['Programa de Fomento al Cine Mexicano (Focine)', 1], ['.']], 984);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = texDe(cv); repintes.push(pintar);
      imagen('assets/images/Logo/logos-cultura-imcine-focine.png', function (im) { logoI = im; pintar(); });
      if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('600 60px Fraunces'), document.fonts.load('400 40px Fraunces'), document.fonts.load('600 29px Inter')]).then(pintar).catch(function () {});
      return t;
    }
    function texPlaca(txt, sub) {
      var cv = lienzo(512, 128), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = dig(), g = x.createLinearGradient(0, 0, 0, 128);
        g.addColorStop(0, D ? '#e9f1f8' : '#e9c46a'); g.addColorStop(0.5, D ? '#a9bccf' : '#b8862e'); g.addColorStop(1, D ? '#6f859c' : '#8a5f22');
        x.fillStyle = g; x.fillRect(0, 0, 512, 128);
        x.strokeStyle = D ? 'rgba(12,111,105,.8)' : 'rgba(60,35,10,.6)'; x.lineWidth = 4; x.strokeRect(10, 10, 492, 108);
        x.textAlign = 'center'; x.fillStyle = D ? '#0a1427' : '#2c1a08'; x.font = 'italic 600 42px ' + SERIF; x.fillText(txt, 256, 64);
        if (sub) { x.fillStyle = D ? '#0c6f69' : '#2c1a08'; x.font = '700 18px ' + MONO; x.fillText(sub, 256, 98); }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = texDe(cv); repintes.push(pintar); return t;
    }
    function texTalavera() {
      var cv = lienzo(512, 256), x = cv.getContext('2d'), azul = '#1f3f9e';
      x.fillStyle = '#f7f3ea'; x.fillRect(0, 0, 512, 256);
      x.fillStyle = azul; x.fillRect(0, 0, 512, 22); x.fillRect(0, 234, 512, 22);
      x.fillStyle = '#e08a1e'; x.fillRect(0, 22, 512, 6); x.fillRect(0, 228, 512, 6);
      for (var i = 0; i < 8; i++) {
        var cx = 32 + i * 64, cy = 128;
        x.fillStyle = azul;
        for (var p = 0; p < 6; p++) { var a = p * Math.PI / 3; x.beginPath(); x.ellipse(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 12, 6, a, 0, Math.PI * 2); x.fill(); }
        x.fillStyle = '#e8b21e'; x.beginPath(); x.arc(cx, cy, 8, 0, Math.PI * 2); x.fill();
        x.fillStyle = azul; x.beginPath(); x.arc(cx + 32, 62, 5, 0, Math.PI * 2); x.fill(); x.beginPath(); x.arc(cx + 32, 194, 5, 0, Math.PI * 2); x.fill();
      }
      var tt = texDe(cv); tt.wrapS = THREE.RepeatWrapping; return tt;
    }
    function marquesina(texto, sub) {
      var W = 1024, H = 300, cv = lienzo(W, H), x = cv.getContext('2d'), t = null, paso = 0;
      var focos = [];
      for (var i = 0; i < 26; i++) focos.push([40 + i * (W - 80) / 25, 26]), focos.push([40 + i * (W - 80) / 25, H - 26]);
      for (var j = 1; j < 6; j++) focos.push([26, 26 + j * (H - 52) / 6]), focos.push([W - 26, 26 + j * (H - 52) / 6]);
      function pintar() {
        var D = dig();
        var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, D ? '#0d1f3c' : '#3b0b10'); g.addColorStop(1, D ? '#040a16' : '#1c0507'); x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = D ? '#38e6d4' : '#c9932f'; x.lineWidth = 6; x.strokeRect(50, 50, W - 100, H - 100);
        x.textAlign = 'center'; x.fillStyle = D ? '#e9f1f8' : '#ffe2a0'; x.shadowColor = D ? '#38e6d4' : '#f0c56a'; x.shadowBlur = 24;
        var fs = 84; x.font = '700 ' + fs + 'px ' + SERIF; while (x.measureText(texto).width > W - 170 && fs > 40) { fs -= 2; x.font = '700 ' + fs + 'px ' + SERIF; }   /* que quepa dentro del marco */
        x.fillText(texto, W / 2, sub ? 160 : 182);
        x.shadowBlur = 0;
        if (sub) { x.fillStyle = D ? '#d9b24c' : '#f0c56a'; var fsub = 26; x.font = '700 26px ' + MONO; while (x.measureText(sub).width > W - 170 && fsub > 14) { fsub--; x.font = '700 ' + fsub + 'px ' + MONO; } x.fillText(sub, W / 2, 214); }
        focos.forEach(function (f, k) {
          var on = quieto() || ((k + paso) % 3 !== 0);
          x.beginPath(); x.arc(f[0], f[1], 9, 0, Math.PI * 2);
          x.fillStyle = on ? (D ? '#c9fbff' : '#fff4c8') : (D ? '#123a52' : '#6b4a1a'); x.shadowColor = D ? '#38e6d4' : '#ffd56a'; x.shadowBlur = on ? 18 : 0; x.fill();
        });
        x.shadowBlur = 0;
        if (t) t.needsUpdate = true;
      }
      pintar(); t = texDe(cv); repintes.push(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('700 60px Fraunces').then(pintar).catch(function () {});
      return { tex: t, avanzar: function () { paso = (paso + 1) % 3; pintar(); } };
    }
    function texPapel() {
      var cv = lienzo(128, 160), x = cv.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 8, 128, 152);
      x.globalCompositeOperation = 'destination-out';
      for (var i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * 16, 160); x.lineTo(i * 16 + 8, 146); x.lineTo(i * 16 + 16, 160); x.fill(); }   /* fleco de abajo */
      x.beginPath(); x.arc(64, 70, 18, 0, Math.PI * 2); x.fill();
      for (var a = 0; a < 8; a++) { var an = a * Math.PI / 4; x.beginPath(); x.ellipse(64 + Math.cos(an) * 36, 70 + Math.sin(an) * 36, 9, 5, an, 0, Math.PI * 2); x.fill(); }
      [[20, 30], [108, 30], [20, 116], [108, 116]].forEach(function (p) { x.beginPath(); x.moveTo(p[0], p[1] - 9); x.lineTo(p[0] + 7, p[1]); x.lineTo(p[0], p[1] + 9); x.lineTo(p[0] - 7, p[1]); x.fill(); });
      return texDe(cv);
    }
    function texLuz() {
      var cv = lienzo(128, 128), x = cv.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
      g.addColorStop(0, 'rgba(255,214,140,.55)'); g.addColorStop(0.5, 'rgba(255,190,110,.18)'); g.addColorStop(1, 'rgba(255,190,110,0)');
      x.fillStyle = g; x.fillRect(0, 0, 128, 128); return texDe(cv);
    }
    function texLibro() {
      var cv = lienzo(1024, 640), x = cv.getContext('2d');
      var g = x.createLinearGradient(0, 0, 1024, 0); g.addColorStop(0, '#efe3c6'); g.addColorStop(0.47, '#f7efdb'); g.addColorStop(0.5, '#d9c9a4'); g.addColorStop(0.53, '#f7efdb'); g.addColorStop(1, '#efe3c6');
      x.fillStyle = g; x.fillRect(0, 0, 1024, 640);
      x.textAlign = 'center'; x.fillStyle = '#6b4a1a'; x.font = 'italic 600 52px ' + SERIF; x.fillText('Libro de visitas', 256, 96);
      x.fillStyle = '#8a5f22'; x.fillRect(176, 118, 160, 3);
      x.font = '400 26px ' + SERIF; x.fillStyle = '#5a4128'; x.fillText('Sala 1 · Museo Digital', 256, 160);
      x.strokeStyle = 'rgba(138,95,34,.25)'; x.lineWidth = 2;
      for (var r = 0; r < 2; r++) for (var l = 0; l < (r ? 14 : 9); l++) { var y = (r ? 70 : 220) + l * 40; x.beginPath(); x.moveTo(r ? 560 : 60, y); x.lineTo(r ? 970 : 450, y); x.stroke(); }
      x.strokeStyle = 'rgba(30,40,100,.7)'; x.lineWidth = 3;
      for (var p = 0; p < 2; p++) for (var k = 0; k < (p ? 11 : 6); k++) {
        var yy = (p ? 64 : 214) + k * 40, x0 = p ? 570 : 70, w = 180 + Math.random() * 180;
        x.beginPath(); x.moveTo(x0, yy);
        for (var s = 0; s < w; s += 7) x.lineTo(x0 + s, yy + Math.sin(s * 0.35 + k * 2) * 6 + (Math.random() - 0.5) * 3);
        x.stroke();
      }
      return texDe(cv);
    }

    /* ---------- piezas ---------- */
    function pliegues(ancho, alto, ondas, prof, vertical) {     /* tela con pliegues (telón y cenefa) */
      var g = new THREE.PlaneGeometry(ancho, alto, Math.max(8, ondas * 6), 1), P = g.attributes.position;
      for (var i = 0; i < P.count; i++) { var u = P.getX(i) / ancho + 0.5; P.setZ(i, Math.sin(u * ondas * Math.PI * 2) * prof * (vertical ? 1 : 0.8)); }
      g.computeVertexNormals(); return g;
    }
    function butaca(L, m, M) {
      var rojo = '#8e1b22', madera = '#3a2414', fierro = '#2a2a2a';
      L.add(new THREE.BoxGeometry(0.5 * M, 0.1 * M, 0.46 * M), mat4(0, 0.44 * M, -0.02 * M), rojo, m);              /* asiento */
      L.add(new THREE.BoxGeometry(0.5 * M, 0.58 * M, 0.08 * M), mat4(0, 0.78 * M, 0.24 * M, 0, 1, 1, 1, 0.16), rojo, m);   /* respaldo */
      L.add(new THREE.BoxGeometry(0.52 * M, 0.62 * M, 0.03 * M), mat4(0, 0.76 * M, 0.29 * M, 0, 1, 1, 1, 0.16), madera, m);
      [-1, 1].forEach(function (s) {
        L.add(new THREE.BoxGeometry(0.05 * M, 0.06 * M, 0.42 * M), mat4(s * 0.28 * M, 0.64 * M, 0), madera, m);   /* brazos */
        L.add(new THREE.BoxGeometry(0.05 * M, 0.62 * M, 0.06 * M), mat4(s * 0.28 * M, 0.31 * M, 0.04 * M), fierro, m);   /* patas */
      });
    }
    function proyector(L, m, M, giran) {
      var verde = '#3d4a3f', negro = '#1c1c1c', laton = '#c9932f';
      L.add(new THREE.CylinderGeometry(0.22 * M, 0.3 * M, 0.06 * M, 18), mat4(0, 0.03 * M, 0), negro, m);
      L.add(new THREE.CylinderGeometry(0.06 * M, 0.08 * M, 1.0 * M, 12), mat4(0, 0.55 * M, 0), negro, m);
      L.add(new THREE.BoxGeometry(0.26 * M, 0.32 * M, 0.5 * M), mat4(0, 1.2 * M, 0), verde, m);
      L.add(new THREE.BoxGeometry(0.28 * M, 0.04 * M, 0.52 * M), mat4(0, 1.04 * M, 0), negro, m);
      L.add(new THREE.CylinderGeometry(0.06 * M, 0.07 * M, 0.22 * M, 14), mat4(0, 1.22 * M, -0.34 * M, 0, 1, 1, 1, Math.PI / 2), negro, m);   /* lente */
      L.add(new THREE.CylinderGeometry(0.045 * M, 0.045 * M, 0.012 * M, 14), mat4(0, 1.22 * M, -0.455 * M, 0, 1, 1, 1, Math.PI / 2), laton, m);
      L.add(new THREE.BoxGeometry(0.03 * M, 0.3 * M, 0.03 * M), mat4(0, 1.5 * M, -0.12 * M), negro, m);
      L.add(new THREE.BoxGeometry(0.03 * M, 0.3 * M, 0.03 * M), mat4(0, 1.5 * M, 0.16 * M), negro, m);
      /* los dos rollos (giran: van aparte) */
      [-0.17, 0.21].forEach(function (zz) {
        var rg = new THREE.Group(); rg.position.set(0, 1.66 * M, zz * M);
        var rl = new Lote();
        rl.add(new THREE.CylinderGeometry(0.19 * M, 0.19 * M, 0.035 * M, 24), mat4(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2), '#9aa0a6');
        rl.add(new THREE.CylinderGeometry(0.15 * M, 0.15 * M, 0.04 * M, 24), mat4(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2), '#2b2118');
        for (var k = 0; k < 3; k++) rl.add(new THREE.BoxGeometry(0.02 * M, 0.3 * M, 0.045 * M), mat4(0.026 * M, 0, 0, 0, 1, 1, 1, k * Math.PI / 3, 0), '#d0d4d8');   /* rayos del rollo */
        var mesh = rl.malla(new THREE.MeshLambertMaterial({ vertexColors: true }), 'nocol-despedida-rollo');
        rg.add(mesh); giran.push(mesh);
        rg.applyMatrix4(m); giran.grupos = giran.grupos || []; giran.grupos.push(rg);
      });
    }
    function poste(L, x, y, z, M) {
      var oro = '#c9a14a';
      L.add(new THREE.CylinderGeometry(0.16 * M, 0.18 * M, 0.04 * M, 20), mat4(x, y + 0.02 * M, z), oro);
      L.add(new THREE.CylinderGeometry(0.025 * M, 0.03 * M, 0.88 * M, 10), mat4(x, y + 0.46 * M, z), oro);
      L.add(new THREE.SphereGeometry(0.055 * M, 12, 8), mat4(x, y + 0.92 * M, z), '#e3c06a');
    }
    function maceta(L, LP, x, y, z, M) {
      /* la maceta (de Talavera: va en su propio lote con textura) */
      var perfil = [[0.11, 0], [0.13, 0.02], [0.18, 0.12], [0.2, 0.24], [0.185, 0.33], [0.165, 0.37], [0.2, 0.39], [0.205, 0.42], [0.18, 0.43]].map(function (p) { return new THREE.Vector2(p[0] * M, p[1] * M); });
      LP.add(new THREE.LatheGeometry(perfil, 28), mat4(x, y, z), '#ffffff');
      L.add(new THREE.CylinderGeometry(0.175 * M, 0.175 * M, 0.02 * M, 20), mat4(x, y + 0.41 * M, z), '#3b2616');      /* tierra */
      /* hojas: alargadas, en dos verdes, saliendo hacia fuera */
      for (var h = 0; h < 14; h++) {
        var b = h * 0.9 + (h % 2) * 0.3, rr = 0.1 + (h % 3) * 0.03;
        L.add(new THREE.SphereGeometry(0.1 * M, 8, 5), mat4(x + Math.cos(b) * rr * M, y + (0.47 + (h % 4) * 0.05) * M, z + Math.sin(b) * rr * M, -b, 1.1, 0.12, 0.32, 0, 0.5), h % 2 ? '#3f6b2a' : '#5a8a3a');
      }
      /* flores de cempasúchil: un ramo en forma de domo, cada flor con su centro más oscuro */
      for (var i = 0; i < 13; i++) {
        var a = i * 2.39996, rad = 0.035 + Math.sqrt(i / 13) * 0.15, hx = x + Math.cos(a) * rad * M, hz = z + Math.sin(a) * rad * M;
        var hy = y + (0.8 - rad * 1.2 + (i % 3) * 0.025) * M;
        L.add(new THREE.CylinderGeometry(0.007 * M, 0.009 * M, hy - (y + 0.41 * M), 5), mat4((hx + x) / 2, (hy + y + 0.41 * M) / 2, (hz + z) / 2, 0, 1, 1, 1, (hz - z) / M * 0.9, -(hx - x) / M * 0.9), '#3f6b2a');
        L.add(new THREE.SphereGeometry(0.058 * M, 14, 10), mat4(hx, hy, hz, a, 1, 0.66, 1), i % 3 ? '#f28c1b' : '#f7a823');
        L.add(new THREE.SphereGeometry(0.04 * M, 12, 8), mat4(hx, hy + 0.022 * M, hz, a, 1, 0.6, 1), i % 2 ? '#e8740e' : '#f59a1b');
        L.add(new THREE.SphereGeometry(0.018 * M, 8, 6), mat4(hx, hy + 0.04 * M, hz), '#c45a06');
      }
    }
    /* el atril del libro de visitas: base torneada, tapa inclinada con tope, libro abierto, tintero y pluma */
    function atril(L, LT, G, x, y, z, M, mats) {
      var madera = '#5a3a1f', oscura = '#3a2414', laton = '#c9932f';
      L.add(new THREE.CylinderGeometry(0.2 * M, 0.23 * M, 0.04 * M, 24), mat4(x, y + 0.02 * M, z), oscura);
      L.add(new THREE.CylinderGeometry(0.15 * M, 0.18 * M, 0.04 * M, 24), mat4(x, y + 0.06 * M, z), madera);
      var perfil = [[0.06, 0], [0.07, 0.04], [0.045, 0.1], [0.04, 0.4], [0.06, 0.46], [0.04, 0.52], [0.035, 0.8], [0.055, 0.84], [0.07, 0.88]].map(function (p) { return new THREE.Vector2(p[0] * M, p[1] * M); });
      L.add(new THREE.LatheGeometry(perfil, 18), mat4(x, y + 0.08 * M, z), madera);
      L.add(new THREE.TorusGeometry(0.048 * M, 0.008 * M, 6, 18), mat4(x, y + 0.54 * M, z, 0, 1, 1, 1, Math.PI / 2), laton);
      /* la tapa: baja hacia quien lee (hacia el norte, -z) */
      var mTop = mat4(x, y + 1.0 * M, z, 0, 1, 1, 1, -0.32);
      L.add(new THREE.BoxGeometry(0.62 * M, 0.04 * M, 0.44 * M), mat4(0, 0, 0), oscura, mTop);
      L.add(new THREE.BoxGeometry(0.6 * M, 0.012 * M, 0.42 * M), mat4(0, 0.025 * M, 0), madera, mTop);
      L.add(new THREE.BoxGeometry(0.62 * M, 0.04 * M, 0.025 * M), mat4(0, 0.035 * M, -0.215 * M), laton, mTop);   /* tope */
      L.add(new THREE.BoxGeometry(0.08 * M, 0.1 * M, 0.3 * M), mat4(0, -0.06 * M, 0.04 * M), oscura, mTop);
      /* el libro: pastas de piel roja y dos páginas abombadas */
      L.add(new THREE.BoxGeometry(0.52 * M, 0.016 * M, 0.34 * M), mat4(0, 0.04 * M, 0), '#6e1a1e', mTop);
      var pg = new THREE.PlaneGeometry(0.49 * M, 0.31 * M, 28, 1), Pp = pg.attributes.position;
      for (var i = 0; i < Pp.count; i++) { var u = Pp.getX(i) / (0.49 * M) + 0.5, f = (u * 2) % 1; Pp.setZ(i, Math.sin(f * Math.PI) * 0.018 * M); }
      pg.computeVertexNormals();
      var base = new THREE.Matrix4().makeBasis(V3(-1, 0, 0), V3(0, 0, 1), V3(0, 1, 0));   /* la hoja acostada, que se lea de frente */
      var paginas = new THREE.Mesh(pg, mats.libro); paginas.name = 'nocol-despedida-libro';
      paginas.matrixAutoUpdate = false; paginas.matrix.copy(mTop.clone().multiply(mat4(0, 0.05 * M, 0)).multiply(base)); G.add(paginas);
      /* tintero y pluma */
      L.add(new THREE.CylinderGeometry(0.028 * M, 0.034 * M, 0.045 * M, 14), mat4(0.24 * M, 0.06 * M, 0.15 * M), '#1d2a52', mTop);
      L.add(new THREE.CylinderGeometry(0.018 * M, 0.018 * M, 0.012 * M, 12), mat4(0.24 * M, 0.088 * M, 0.15 * M), laton, mTop);
      L.add(new THREE.CylinderGeometry(0.004 * M, 0.004 * M, 0.2 * M, 6), mat4(0.21 * M, 0.17 * M, 0.13 * M, 0, 1, 1, 1, 0.25, 0.35), '#2b1d12', mTop);
      L.add(new THREE.SphereGeometry(0.05 * M, 8, 6), mat4(0.18 * M, 0.25 * M, 0.11 * M, 0.4, 0.25, 1.4, 0.06, 0.25, 0.35), '#f4ead0', mTop);   /* la pluma */
      /* plaquita de latón al frente */
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * M, 0.085 * M), mats.placa); pl.name = 'nocol-despedida-placa-libro';
      pl.matrixAutoUpdate = false; pl.matrix.copy(mTop.clone().multiply(mat4(0, -0.005 * M, -0.2235 * M, Math.PI))); G.add(pl);
    }

    /* ---------- armar todo ---------- */
    function armar(modeloEl, escena) {
      var d = conf(); if (!d) return;
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      var jug = document.getElementById('player'), cam = jug && jug.getAttribute('caminante');
      var k = Math.max(0.6, ((cam && +cam.alturaOjos) || 3.2) / 1.6) / 2, M = 2 * k;   /* M = un metro de verdad en la sala */
      var X0 = Math.min(d.x[0], d.x[1]), X1 = Math.max(d.x[0], d.x[1]), Z0 = Math.min(d.z[0], d.z[1]), Z1 = Math.max(d.z[0], d.z[1]);
      var XC = (X0 + X1) / 2, ZP = typeof d.puertaZ === 'number' ? d.puertaZ : (Z0 + Z1) / 2;
      /* el piso y el techo del cuarto, medidos en el modelo */
      var mallas = []; o3.traverse(function (o) { if (o.isMesh) mallas.push(o); });
      var rc = new THREE.Raycaster(); rc.set(V3(XC, 40, (Z0 + Z1) / 2), V3(0, -1, 0)); rc.far = 80;
      var y0 = null, yc = null, hs = rc.intersectObjects(mallas, false);
      hs.forEach(function (h) { if (h.point.y < 3 && (y0 == null || h.point.y > y0)) y0 = h.point.y; });   /* el piso: lo más alto por debajo de 3 */
      if (y0 == null) y0 = 0.33;
      rc.set(V3(XC, y0 + 0.5, (Z0 + Z1) / 2), V3(0, 1, 0)); rc.far = 30; hs = rc.intersectObjects(mallas, false); yc = hs.length ? hs[0].point.y : y0 + 6.6;
      C = { X0: X0, X1: X1, Z0: Z0, Z1: Z1, XC: XC, ZP: ZP, y0: y0, yc: yc, M: M };

      raiz = document.createElement('a-entity');
      raiz.id = 'sala-despedida';
      raiz.setAttribute('colisionable', 'excluir: nocol, sincol');
      raiz.setAttribute('despedida-vive', '');
      escena.appendChild(raiz);
      var G = new THREE.Group(); G.name = 'despedida';
      var matV = new THREE.MeshLambertMaterial({ vertexColors: true }); tintes.muebles.push(matV);
      var solido = new Lote(), suave = new Lote();       /* suave: cosas que no colisionan (en la pared o en el techo) */
      var giran = [];

      /* 1) ALFOMBRA ROJA de la puerta al mostrador */
      var xIni = X1 + 0.45, xFin = X0 + 2.45 * k + 0.4, largo = xIni - xFin, anchoA = 1.25 * M;
      var tA = texAlfombra(); tA.repeat.set(1, Math.max(1, Math.round(largo / (anchoA * 2))));
      var alf = new THREE.Mesh(new THREE.PlaneGeometry(anchoA, largo), new THREE.MeshLambertMaterial({ map: tA, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
      alf.rotation.set(-Math.PI / 2, 0, Math.PI / 2); alf.position.set((xIni + xFin) / 2, y0 + 0.012, ZP); alf.name = 'nocol-despedida-alfombra';
      /* noviembre 2026: sin alfombra roja (alf no se agrega) */

      /* 2) POSTES DORADOS Y CORDÓN DE TERCIOPELO a los lados de la alfombra */
      var cuerda = new Lote(), zl = anchoA / 2 + 0.2 * M;
      [-1, 1].forEach(function (s) {
        var xa = X1 - 0.75 * M, xb = xFin + 0.55 * M, xs = [xa, (xa + xb) / 2, xb], zz = ZP + s * zl;   /* tres postes parejos por lado */
        if (false) xs.forEach(function (xx) { poste(solido, xx, y0, zz, M); });   /* noviembre 2026: sin postes dorados */
        for (var i = 0; i < xs.length - 1; i++) {
          var a = V3(xs[i], y0 + 0.86 * M, zz), b = V3(xs[i + 1], y0 + 0.86 * M, zz), mid = a.clone().lerp(b, 0.5); mid.y -= 0.16 * M;
          var curva = new THREE.QuadraticBezierCurve3(a, mid, b);
          cuerda.add(new THREE.TubeGeometry(curva, 18, 0.022 * M, 6, false), new THREE.Matrix4(), '#8e1b22');
        }
      });
      /* noviembre 2026: sin cordón rojo (no se agrega) */

      /* 3) EL CINE: pantalla con «Fin», telón, cenefa, tarima, butacas y proyector */
      var anchoT = 0.62 * M, WP = Math.min(2.45 * M, (X1 - X0) - 2 * anchoT - 0.6), HP = WP * 9 / 16, yP = y0 + 0.78 * M, zP = Z0 + 0.06;
      var matP = new THREE.MeshBasicMaterial({ map: texPantalla(d.pantalla), color: 0xffffff });
      var pant = new THREE.Mesh(new THREE.PlaneGeometry(WP, HP), matP); pant.position.set(XC, yP + HP / 2, zP + 0.04); pant.name = 'nocol-despedida-pantalla'; G.add(pant);
      suave.add(new THREE.BoxGeometry(WP + 0.16 * M, HP + 0.16 * M, 0.05), mat4(XC, yP + HP / 2, zP + 0.01), '#1a120b');
      suave.add(new THREE.BoxGeometry(WP + 0.22 * M, 0.035 * M, 0.07), mat4(XC, yP + HP + 0.09 * M, zP + 0.02), '#c9932f');
      suave.add(new THREE.BoxGeometry(WP + 0.22 * M, 0.035 * M, 0.07), mat4(XC, yP - 0.09 * M, zP + 0.02), '#c9932f');
      solido.add(new THREE.BoxGeometry(WP + 0.9 * M, 0.14 * M, 0.55 * M), mat4(XC, y0 + 0.07 * M, Z0 + 0.275 * M), '#5a3a1f');   /* tarima */
      solido.add(new THREE.BoxGeometry(WP + 0.92 * M, 0.025 * M, 0.04 * M), mat4(XC, y0 + 0.13 * M, Z0 + 0.55 * M), '#c9932f');
      var matTela = new THREE.MeshLambertMaterial({ color: 0x7a1420, side: THREE.DoubleSide }); tintes.tela.push(matTela);
      var altoTelon = Math.min(yc - y0 - 0.5, yP - y0 + HP + 0.55 * M);
      [-1, 1].forEach(function (s) {
        var t = new THREE.Mesh(pliegues(anchoT, altoTelon, 4, 0.05 * M, true), matTela);
        t.position.set(XC + s * (WP / 2 + anchoT / 2 - 0.08 * M), y0 + altoTelon / 2, Z0 + 0.14 * M); t.name = 'nocol-despedida-telon'; G.add(t);
        suave.add(new THREE.CylinderGeometry(0.03 * M, 0.03 * M, 0.12 * M, 10), mat4(XC + s * (WP / 2 + 0.05 * M), y0 + 1.05 * M, Z0 + 0.2 * M, 0, 1, 1, 1, Math.PI / 2), '#c9932f');   /* alzapaño */
      });
      var cen = new THREE.Mesh(pliegues(WP + 1.5 * M, 0.42 * M, 9, 0.035 * M, false), matTela);
      cen.position.set(XC, y0 + altoTelon - 0.21 * M, Z0 + 0.2 * M); cen.name = 'nocol-despedida-cenefa'; G.add(cen);
      suave.add(new THREE.BoxGeometry(WP + 1.5 * M, 0.05 * M, 0.04 * M), mat4(XC, y0 + altoTelon - 0.43 * M, Z0 + 0.25 * M), '#c9932f');
      /* butacas: una fila mirando a la pantalla */
      var zB = Z0 + Math.min(2.6 * M, (ZP - Z0) - 2.2 * M), nB = 4;
      if (false) for (var b = 0; b < nB; b++) butaca(solido, mat4(XC + (b - (nB - 1) / 2) * 0.58 * M, y0, zB), M);   /* noviembre 2026: sin butacas */
      /* proyector detrás de las butacas, del lado de la puerta, apuntando al centro de la pantalla */
      var pxp = X1 - 0.55 * M, pzp = zB + 0.85 * M, dx = XC - pxp, dz = (zP) - pzp, yaw = Math.atan2(-dx, -dz);
      var mPro = mat4(pxp, y0, pzp, yaw);
      /* noviembre 2026: sin proyector (cámara) ni su haz de luz */
      /* el haz de luz: de la lente a las esquinas de la pantalla */
      var lente = V3(0, 1.22 * M, -0.47 * M).applyMatrix4(mPro);
      var esq = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return V3(XC + q[0] * WP / 2, yP + HP / 2 + q[1] * HP / 2, zP + 0.06); });
      var pos = [], cl = [], cA = [1, 0.86, 0.6], cB = [0.12, 0.1, 0.07];
      for (var e = 0; e < 4; e++) { var p1 = esq[e], p2 = esq[(e + 1) % 4]; pos.push(lente.x, lente.y, lente.z, p1.x, p1.y, p1.z, p2.x, p2.y, p2.z); cl.push.apply(cl, cA.concat(cB, cB)); }
      var gH = new THREE.BufferGeometry(); gH.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gH.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
      var matH = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); tintes.luces.push(matH);
      var haz = new THREE.Mesh(gH, matH); haz.name = 'nocol-despedida-haz'; haz.visible = false;

      /* 4) MURO DE AGRADECIMIENTOS (pared sur) y LIBRO DE VISITAS */
      var WG = Math.min(2.7 * M, (X1 - X0) - 1.3 * M), HG = WG * 1152 / 2048, yG = y0 + 0.78 * M, zG = Z1 - 0.07;
      /* halo cálido en la pared, como si lo alumbraran */
      var matHalo = new THREE.MeshBasicMaterial({ map: texLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.75 }); tintes.luces.push(matHalo);
      var halo = new THREE.Mesh(new THREE.PlaneGeometry(WG * 1.55, HG * 1.7), matHalo);
      halo.position.set(XC, yG + HG * 0.55, Z1 - 0.015); halo.rotation.y = Math.PI; halo.name = 'nocol-despedida-halo';   /* noviembre 2026: sin cuadro de agradecimiento */
      var cuadro = new THREE.Mesh(new THREE.PlaneGeometry(WG, HG), new THREE.MeshBasicMaterial({ map: texGracias(d), color: 0xf4f4f4 }));
      cuadro.position.set(XC, yG + HG / 2, zG); cuadro.rotation.y = Math.PI; cuadro.name = 'nocol-despedida-gracias';
      /* marco: fondo de madera oscura y moldura dorada con rosetas en las esquinas */
      var mf = 0.075 * M, oroM = '#b8862e', suaveReal = suave; suave = new Lote();   /* el marco y las lámparas del cuadro ya no se agregan */
      suave.add(new THREE.BoxGeometry(WG + 0.1 * M, HG + 0.1 * M, 0.05), mat4(XC, yG + HG / 2, Z1 - 0.03), '#24150a');
      suave.add(new THREE.BoxGeometry(WG + 2 * mf, mf, 0.08 * M), mat4(XC, yG + HG + mf / 2, Z1 - 0.04 * M), oroM);
      suave.add(new THREE.BoxGeometry(WG + 2 * mf, mf, 0.08 * M), mat4(XC, yG - mf / 2, Z1 - 0.04 * M), oroM);
      suave.add(new THREE.BoxGeometry(mf, HG, 0.08 * M), mat4(XC - WG / 2 - mf / 2, yG + HG / 2, Z1 - 0.04 * M), oroM);
      suave.add(new THREE.BoxGeometry(mf, HG, 0.08 * M), mat4(XC + WG / 2 + mf / 2, yG + HG / 2, Z1 - 0.04 * M), oroM);
      suave.add(new THREE.BoxGeometry(WG + 2 * mf + 0.02 * M, 0.018 * M, 0.09 * M), mat4(XC, yG + HG + mf, Z1 - 0.045 * M), '#e3c06a');
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { suave.add(new THREE.SphereGeometry(0.05 * M, 12, 8), mat4(XC + q[0] * (WG / 2 + mf / 2), yG + HG / 2 + q[1] * (HG / 2 + mf / 2), Z1 - 0.085 * M, 0, 1, 1, 0.5), '#e3c06a'); });
      /* dos lámparas de galería de latón, con su luz pintada */
      var tLz = texLuz(), matCono = new THREE.MeshBasicMaterial({ map: tLz, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 }); tintes.luces.push(matCono);
      [-1, 1].forEach(function (s) {
        var lx = XC + s * WG * 0.26, ly = yG + HG + mf + 0.16 * M;
        suave.add(new THREE.CylinderGeometry(0.05 * M, 0.05 * M, 0.02 * M, 14), mat4(lx, ly, Z1 - 0.01 * M, 0, 1, 1, 1, Math.PI / 2), '#c9932f');
        suave.add(new THREE.CylinderGeometry(0.012 * M, 0.012 * M, 0.26 * M, 8), mat4(lx, ly - 0.02 * M, Z1 - 0.13 * M, 0, 1, 1, 1, Math.PI / 2 - 0.35), '#c9932f');
        suave.add(new THREE.CylinderGeometry(0.06 * M, 0.06 * M, 0.5 * M, 16, 1, false, 0, Math.PI), mat4(lx, ly - 0.07 * M, Z1 - 0.25 * M, Math.PI, 1, 1, 1, 0, Math.PI / 2), '#a8761f');
        suave.add(new THREE.BoxGeometry(0.46 * M, 0.012 * M, 0.04 * M), mat4(lx, ly - 0.105 * M, Z1 - 0.25 * M), '#fff1c4');
        var cono = new THREE.Mesh(new THREE.PlaneGeometry(1.1 * M, 1.3 * M), matCono);
        cono.position.set(lx, ly - 0.55 * M, Z1 - 0.06); cono.rotation.y = Math.PI; cono.name = 'nocol-despedida-luz-lampara';
      });
      suave = suaveReal;
      /* el atril con el libro de visitas, a un lado (del lado de la puerta) */
      var xAt = X1 - 0.55 * M, zAt = Z1 - 0.72 * M;
      atril(solido, null, G, xAt, y0, zAt, M, {
        libro: new THREE.MeshLambertMaterial({ map: texLibro(), side: THREE.DoubleSide }),
        placa: new THREE.MeshBasicMaterial({ map: texPlaca('Libro de visitas', 'DEJA TU HUELLA') })
      });

      /* 5) MARQUESINAS sobre la puerta: por dentro y por fuera */
      var yM = Math.max(y0 + 4.75, y0 + 2.35 * M), hM = Math.min(1.35, yc - yM - 0.12), wM = Math.min(4.6, hM * 1024 / 300);
      var mqIn = marquesina('GRACIAS POR SU VISITA', 'MUSEO DIGITAL DE LA MEMORIA AUDIOVISUAL · SALA 1'), mqOut = marquesina('DESPEDIDA', 'FIN DEL RECORRIDO  →');
      var pIn = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({ map: mqIn.tex }));
      pIn.position.set(X1 - 0.06, yM + hM / 2, ZP); pIn.rotation.y = -Math.PI / 2; pIn.name = 'nocol-despedida-marquesina'; G.add(pIn);
      var pOut = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({ map: mqOut.tex }));
      pOut.position.set(X1 + (+d.grosorMuro || 0.4) + 0.03, yM + hM / 2, ZP); pOut.rotation.y = Math.PI / 2; pOut.name = 'nocol-despedida-marquesina-fuera'; G.add(pOut);
      suave.add(new THREE.BoxGeometry(0.06, hM + 0.08, wM + 0.08), mat4(X1 - 0.03, yM + hM / 2, ZP), '#1a0a0c');

      /* 6) PAPEL PICADO en el techo (rosa mexicano, naranja, morado, verde, amarillo, azul) */
      var colores = [0xe4007c, 0xf28c1b, 0x7b2d8e, 0x1f9d55, 0xf7c600, 0x1e6fd9], banderas = [], hilos = [];
      var yH = yc - 0.55 * M * 0.5 - 0.35;
      function guirnalda(a, b, comba) {
        var n = Math.max(4, Math.round(a.distanceTo(b) / (0.36 * M)));
        var pts = [];
        for (var i = 0; i <= 24; i++) { var t = i / 24, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * comba; pts.push(p); }
        hilos.push(pts);
        for (var j = 1; j < n; j++) { var t2 = j / n, q = a.clone().lerp(b, t2); q.y -= Math.sin(t2 * Math.PI) * comba; banderas.push({ p: q, dir: Math.atan2(b.x - a.x, b.z - a.z), fase: Math.random() * 6.28 }); }
      }
      var zN = [Z0 + 0.9 * M, Z0 + 1.9 * M, Z0 + 2.9 * M], comba = 0.18 * M;
      zN.forEach(function (z) { if (z < ZP - 1.4 * M) guirnalda(V3(X0 + 0.05, yH, z), V3(X1 - 0.05, yH, z), comba); });
      guirnalda(V3(X0 + 0.05, yH, Z1 - 0.5 * M), V3(X1 - 0.05, yH, Z1 - 0.5 * M), comba);
      [XC - (X1 - X0) * 0.22, XC + (X1 - X0) * 0.22].forEach(function (x) { guirnalda(V3(x, yH + 0.1, Z0 + 0.1), V3(x, yH + 0.1, Z1 - 0.1), 0.3 * M); });
      var gB = new THREE.PlaneGeometry(0.28 * M, 0.35 * M); gB.translate(0, -0.175 * M, 0);
      var matB = new THREE.MeshLambertMaterial({ map: texPapel(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
      var inst = new THREE.InstancedMesh(gB, matB, banderas.length); inst.name = 'nocol-despedida-papel-picado';
      var cc = new THREE.Color(), mm = new THREE.Matrix4();
      banderas.forEach(function (f, i) { mm.copy(mat4(f.p.x, f.p.y, f.p.z, f.dir + Math.PI / 2)); inst.setMatrixAt(i, mm); inst.setColorAt(i, cc.setHex(colores[i % colores.length])); });
      inst.instanceMatrix.needsUpdate = true; if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
      inst.visible = false;   /* noviembre 2026: sin papel picado */
      var lpos = []; hilos.forEach(function (pts) { for (var i = 0; i < pts.length - 1; i++) lpos.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z); });
      var gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3));
      var matHilo = new THREE.LineBasicMaterial({ color: 0xf3e6c8 }); tintes.hilo.push(matHilo);
      var lineas = new THREE.LineSegments(gL, matHilo); lineas.name = 'nocol-despedida-hilos';

      /* 7) MACETAS DE CEMPASÚCHIL en las esquinas libres */
      /* a los lados del cine (delante de la tarima) y en la esquina suroeste; la sureste es del libro de visitas */
      var potes = new Lote();
      [[X1 - 0.4 * M, Z0 + 0.9 * M], [X0 + 0.4 * M, Z0 + 0.9 * M], [X0 + 0.4 * M, Z1 - 0.4 * M]].forEach(function (q) { maceta(solido, potes, q[0], y0, q[1], M); });
      var tTal = texTalavera(); tTal.repeat.set(2, 1);
      G.add(potes.malla(new THREE.MeshLambertMaterial({ map: tTal, side: THREE.DoubleSide }), 'despedida-macetas'));

      /* 8) MANCHAS DE LUZ en el piso (frente a la pantalla, al muro y al mostrador) */
      var tL = texLuz(), matL = new THREE.MeshBasicMaterial({ map: tL, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.9 }); tintes.luces.push(matL);
      [[XC, Z0 + 1.2 * M, 2.6 * M], [XC, Z1 - 0.9 * M, 2.4 * M], [X0 + 1.8 * M, ZP, 2.6 * M], [X1 - 0.6 * M, ZP, 1.8 * M]].forEach(function (q) {
        var l = new THREE.Mesh(new THREE.PlaneGeometry(q[2], q[2]), matL); l.rotation.x = -Math.PI / 2; l.position.set(q[0], y0 + 0.02, q[1]); l.name = 'nocol-despedida-luz'; G.add(l);
      });

      G.add(solido.malla(matV, 'despedida-muebles'));
      G.add(suave.malla(matV, 'nocol-despedida-marcos'));
      raiz.setObject3D('mesh', G);

      vivos = [
        { tipo: 'rollos', m: giran },
        { tipo: 'pantalla', mat: matP }, { tipo: 'haz', mat: matH },
        { tipo: 'papel', inst: inst, b: banderas },
        { tipo: 'marquesina', a: mqIn, b: mqOut }
      ];
      /* EN VISTA: de qué pieza es cada animación (para pausarla cuando no la ves) */
      var buscarMalla = function (prueba) {
        var r = null;
        G.traverse(function (o) {
          if (r || !o.isMesh) return;
          var ms = Array.isArray(o.material) ? o.material : [o.material];
          for (var k = 0; k < ms.length; k++) if (ms[k] && prueba(ms[k])) { r = o; return; }
        });
        return r;
      };
      vivos.forEach(function (v) {
        if (v.tipo === 'rollos') v.obj = v.m[0] || null;
        else if (v.tipo === 'pantalla' || v.tipo === 'haz') { var mt = v.mat; v.obj = buscarMalla(function (m) { return m === mt; }); }
        else if (v.tipo === 'marquesina') {
          v.objA = buscarMalla(function (m) { return m.map === mqIn.tex; });
          v.objB = buscarMalla(function (m) { return m.map === mqOut.tex; });
        } else if (v.tipo === 'papel' && v.b.length) {
          /* el papel picado es una sola malla repetida: su esfera se saca de las banderas */
          var cxp = 0, cyp = 0, czp = 0, rp = 0;
          v.b.forEach(function (f) { cxp += f.p.x; cyp += f.p.y; czp += f.p.z; });
          cxp /= v.b.length; cyp /= v.b.length; czp /= v.b.length;
          v.b.forEach(function (f) { rp = Math.max(rp, Math.hypot(f.p.x - cxp, f.p.y - cyp, f.p.z - czp)); });
          v.esfera = { x: cxp, y: cyp, z: czp, r: rp + 0.6 };
        }
      });
      aplicarAdornos();
      modo();
      new MutationObserver(aplicarAdornos).observe(html, { attributes: true, attributeFilter: ['class'] });
      hecho = true;
    }
    /* repinta todo con los colores del modo de ahora (lo llama interfaz/cambio-de-modo.js) */
    function modo() {
      var D = dig();
      repintes.forEach(function (f) { try { f(); } catch (e) {} });
      tintes.tela.forEach(function (m) { m.color.setHex(D ? 0x163c6e : 0x7a1420); });       /* telón: terciopelo azul noche o rojo */
      tintes.muebles.forEach(function (m) { m.color.setHex(D ? 0xb9c9e4 : 0xffffff); });    /* muebles con luz de noche, un poco azulada */
      tintes.luces.forEach(function (m) { m.color.setHex(D ? 0x8af3ff : 0xffffff); });      /* luces: aqua o cálidas */
      tintes.hilo.forEach(function (m) { m.color.setHex(D ? 0x9fdcff : 0xf3e6c8); });
    }
    function aplicarAdornos() { var v = !sinAdornos(); adornos.forEach(function (o) { o.visible = v; }); }

    /* ---------- vida: solo cuando estás en el cuarto o frente a su puerta ---------- */
    var P = new THREE.Vector3(), mm2 = new THREE.Matrix4(), tMq = 0;
    function tick(t) {
      if (!hecho || !C) return;
      var j = document.getElementById('player'); if (!j) return;
      j.object3D.getWorldPosition(P);
      var dentro = P.x > C.X0 - 0.2 && P.x < C.X1 + 0.2 && P.z > C.Z0 - 0.2 && P.z < C.Z1 + 0.2;
      cerca = dentro || (P.x > C.X1 && P.x < C.X1 + 14 && Math.abs(P.z - C.ZP) < 9);
      if (dentro && !avisado) {
        avisado = true;
        try { mostrarAviso('Sala de despedida: el final del recorrido. La carta de despedida te espera en el mostrador.', 6000); } catch (e) {}
      }
      if (!cerca || quieto()) return;
      if (t - ultT < 33) return; ultT = t;
      var s = t / 1000, EV = S3D.EnVista;
      /* cada pieza se anima solo si la estás viendo (si no, se queda quieta hasta que voltees) */
      var seVe = function (o) { return !EV || !o || EV.objeto(o); };
      vivos.forEach(function (v) {
        if (v.tipo === 'rollos') { if (seVe(v.obj)) v.m.forEach(function (r, i) { r.rotation.x = -s * (i ? 1.6 : 2.1); }); }
        else if (v.tipo === 'pantalla') { if (seVe(v.obj)) v.mat.color.setScalar(0.92 + Math.random() * 0.08); }
        else if (v.tipo === 'haz') { if (seVe(v.obj)) v.mat.opacity = 0.27 + Math.random() * 0.07; }
        else if (v.tipo === 'papel' && v.inst.visible && dentro && (!EV || !v.esfera || EV.punto(v.esfera.x, v.esfera.y, v.esfera.z, v.esfera.r))) {
          v.b.forEach(function (f, i) { mm2.copy(mat4(f.p.x, f.p.y, f.p.z, f.dir + Math.PI / 2, 1, 1, 1, Math.sin(s * 1.3 + f.fase) * 0.22)); v.inst.setMatrixAt(i, mm2); });
          v.inst.instanceMatrix.needsUpdate = true;
        } else if (v.tipo === 'marquesina' && t - tMq > 380) {
          tMq = t;
          if (seVe(v.objA)) v.a.avanzar();                  /* repintar un letrero cuesta: solo el que se ve */
          if (seVe(v.objB)) v.b.avanzar();
        }
      });
    }
    if (window.AFRAME && !AFRAME.components['despedida-vive']) AFRAME.registerComponent('despedida-vive', { tick: function (t) { tick(t); } });

    /* ---------- arranque: cuando el modelo y la sala están listos ---------- */
    function intentar() {
      if (hecho) return;
      if (!conf()) { if (++intentos < 120) setTimeout(intentar, 500); return; }
      var m = document.getElementById('museo-modelo'), e = m && m.sceneEl;
      if (!m || !e || !m.getObject3D('mesh') || !document.getElementById('player')) { if (++intentos < 240) setTimeout(intentar, 500); return; }
      try { armar(m, e); } catch (er) { console.warn('[Despedida] No se pudo adornar la sala de despedida:', er); hecho = true; }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

    /* las piezas, para la sala de bienvenida (escena/sala-de-bienvenida.js): mismo estilo, mismos modos */
    var util = {
      V3: V3, mat4: mat4, Lote: Lote, texDe: texDe, lienzo: lienzo, rrect: rrect, envolver: envolver, imagen: imagen,
      SERIF: SERIF, SANS: SANS, MONO: MONO, dig: dig, P_: P_, quieto: quieto, sinAdornos: sinAdornos,
      texAlfombra: texAlfombra, texLuz: texLuz, texPapel: texPapel, texTalavera: texTalavera, marquesina: marquesina,
      maceta: maceta, poste: poste,
      repintar: function (f) { repintes.push(f); },
      tinte: function (tipo, m) { if (tintes[tipo]) tintes[tipo].push(m); },
      adorno: function (o) { adornos.push(o); o.visible = !sinAdornos(); },
      aplicarModo: function () { modo(); }
    };
    return { zonas: zonas, cuarto: function () { return C; }, modo: function () { if (hecho && C) modo(); else if (repintes.length) modo(); }, util: util };
  })();
  S3D.Despedida = Despedida;
});
