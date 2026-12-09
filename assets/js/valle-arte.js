/* ==========================================================================
   VALLE ARTE · lo que comparten la portada (index.html) y la página de salas (salas.html)
   · Escenas del valle con el tren de la pantalla de carga (FocineArte.tira / FocineArte.pie)
   · Luz de época al bajar y luz de la hora del valle, con papel envejecido o rejilla digital
   · Noche de cine (tecla C): se oscurece todo menos la sección que estás viendo
   Va antes de portada-wow.js y de salas-pro.js. Estilos en assets/css/valle-arte.css.
   Respeta Antiguo/Digital, los niveles de animación y la calidad (fluidez.js).
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;
  function digital() { return html.getAttribute('data-mode') === 'digital'; }
  var S = function () { return window.FocineSonidoPortada || null; };

  /* ===== ESCENAS DEL VALLE (siluetas entre secciones y horizonte del pie) =====
     Piezas dibujadas a mano en SVG: iglesias con torres y cúpula, quiosco, casas de adobe, pirules,
     eucaliptos, magueyes con quiote, nopales, hacienda, estación, postes del telégrafo y cerros.
     Abajo corre la vía, y por ella pasa el mismo tren de la pantalla de carga. */
  var Esc = (function () {
    function n(v) { return Math.round(v * 10) / 10; }
    function R(x, y, w, h, c) { return '<rect x="' + n(x) + '" y="' + n(y) + '" width="' + n(w) + '" height="' + n(h) + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
    function P(d, c) { return '<path d="' + d + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
    function C(x, y, r, c) { return '<circle cx="' + n(x) + '" cy="' + n(y) + '" r="' + n(r) + '"' + (c ? ' class="' + c + '"' : '') + '/>'; }
    function arco(x, B, w, h, c) { var r = w / 2; return P('M' + n(x) + ' ' + n(B) + 'V' + n(B - h + r) + 'A' + n(r) + ' ' + n(r) + ' 0 0 1 ' + n(x + w) + ' ' + n(B - h + r) + 'V' + n(B) + 'Z', c || 'd'); }
    function cruz(cx, y, s) { return R(cx - 0.5 * s, y - 7 * s, 1 * s, 7 * s) + R(cx - 2 * s, y - 5.5 * s, 4 * s, 1 * s); }
    /* iglesia de frente: fachada con frontón y puerta en arco, una o dos torres con campanario y cúpula detrás */
    function iglesia(cx, B, s, dos) {
      var o = '';
      o += R(cx - 7 * s, B - 46 * s, 14 * s, 10 * s) + P('M' + n(cx - 8 * s) + ' ' + n(B - 46 * s) + 'A' + n(8 * s) + ' ' + n(8 * s) + ' 0 0 1 ' + n(cx + 8 * s) + ' ' + n(B - 46 * s) + 'Z') + R(cx - 1.4 * s, B - 59 * s, 2.8 * s, 6 * s) + cruz(cx, B - 59 * s, s);
      o += R(cx - 15 * s, B - 30 * s, 30 * s, 30 * s) + P('M' + n(cx - 16 * s) + ' ' + n(B - 30 * s) + 'L' + n(cx) + ' ' + n(B - 40 * s) + 'L' + n(cx + 16 * s) + ' ' + n(B - 30 * s) + 'Z');
      o += arco(cx - 4.5 * s, B, 9 * s, 15 * s) + C(cx, B - 23 * s, 2.6 * s, 'd') + R(cx - 15 * s, B - 31 * s, 30 * s, 1.2 * s, 'd');
      (dos ? [cx - 27 * s, cx + 16 * s] : [cx + 16 * s]).forEach(function (t) {
        o += R(t, B - 44 * s, 11 * s, 44 * s) + R(t - 0.8 * s, B - 44.8 * s, 12.6 * s, 1.6 * s) + R(t + 1 * s, B - 54 * s, 9 * s, 10 * s);
        o += arco(t + 3 * s, B - 46 * s, 5 * s, 7 * s) + P('M' + n(t + 0.5 * s) + ' ' + n(B - 54 * s) + 'A' + n(5 * s) + ' ' + n(5 * s) + ' 0 0 1 ' + n(t + 10.5 * s) + ' ' + n(B - 54 * s) + 'Z') + cruz(t + 5.5 * s, B - 59 * s, s * 0.8);
        o += arco(t + 3.5 * s, B - 26 * s, 4 * s, 7 * s);
      });
      return o;
    }
    function quiosco(cx, B, s) {
      var o = R(cx - 13 * s, B - 3 * s, 26 * s, 3 * s);
      for (var i = 0; i < 5; i++) o += R(cx - 11 * s + i * 5.25 * s, B - 15 * s, 1.3 * s, 12 * s);
      o += P('M' + n(cx - 15 * s) + ' ' + n(B - 14 * s) + 'Q' + n(cx) + ' ' + n(B - 30 * s) + ' ' + n(cx + 15 * s) + ' ' + n(B - 14 * s) + 'Z') + R(cx - 0.6 * s, B - 28 * s, 1.2 * s, 5 * s) + C(cx, B - 28.5 * s, 1.4 * s);
      return o;
    }
    /* casa de adobe: con techo de teja (dos aguas) o azotea con pretil; puerta y ventana */
    function casa(x, B, w, h, teja) {
      var o = R(x, B - h, w, h);
      if (teja) o += P('M' + n(x - 2) + ' ' + n(B - h) + 'L' + n(x + w / 2) + ' ' + n(B - h - h * 0.45) + 'L' + n(x + w + 2) + ' ' + n(B - h) + 'Z');
      else o += R(x - 1, B - h - 2, w + 2, 2) + R(x + w * 0.7, B - h - 4, w * 0.2, 2);
      o += R(x + w * 0.18, B - h * 0.55, w * 0.18, h * 0.55, 'd') + R(x + w * 0.55, B - h * 0.72, w * 0.22, h * 0.26, 'd');
      return o;
    }
    function pirul(cx, B, s) {
      var o = P('M' + n(cx - 1.4 * s) + ' ' + n(B) + 'L' + n(cx - 0.6 * s) + ' ' + n(B - 12 * s) + 'L' + n(cx + 0.8 * s) + ' ' + n(B - 12 * s) + 'L' + n(cx + 1.6 * s) + ' ' + n(B) + 'Z');
      [[-7, -15, 7], [6, -16, 7.5], [-1, -22, 8.5], [-11, -11, 4.5], [11, -12, 4.5]].forEach(function (q) { o += C(cx + q[0] * s, B + q[1] * s, q[2] * s); });
      o += P('M' + n(cx - 13 * s) + ' ' + n(B - 10 * s) + 'q' + n(-1 * s) + ' ' + n(4 * s) + ' 0 ' + n(7 * s) + 'M' + n(cx + 13 * s) + ' ' + n(B - 11 * s) + 'q' + n(1 * s) + ' ' + n(4 * s) + ' 0 ' + n(7 * s), 'rama');
      return o;
    }
    function eucalipto(cx, B, s) {
      return R(cx - 1 * s, B - 26 * s, 2 * s, 26 * s) + '<ellipse cx="' + n(cx) + '" cy="' + n(B - 30 * s) + '" rx="' + n(6 * s) + '" ry="' + n(15 * s) + '"/>' + '<ellipse cx="' + n(cx + 3 * s) + '" cy="' + n(B - 22 * s) + '" rx="' + n(4 * s) + '" ry="' + n(8 * s) + '"/>';
    }
    /* maguey pulquero: pencas curvas en roseta; a veces con su quiote florecido */
    function maguey(cx, B, s, quiote) {
      var o = '';
      [-78, -52, -28, -8, 12, 34, 58, 80].forEach(function (a, i) {
        var r = a * Math.PI / 180, L = (19 - Math.abs(a) / 10) * s * (i % 2 ? 1 : 0.88), tx = cx + Math.sin(r) * L, ty = B - Math.cos(r) * L, w = 2.2 * s;
        o += P('M' + n(cx - w) + ' ' + n(B) + 'Q' + n(cx + Math.sin(r) * L * 0.45 - w) + ' ' + n(B - Math.cos(r) * L * 0.62) + ' ' + n(tx) + ' ' + n(ty) + 'Q' + n(cx + Math.sin(r) * L * 0.45 + w) + ' ' + n(B - Math.cos(r) * L * 0.5) + ' ' + n(cx + w) + ' ' + n(B) + 'Z');
      });
      if (quiote) { o += R(cx - 0.8 * s, B - 52 * s, 1.6 * s, 50 * s); [[-4, -50], [4, -46], [-4, -42], [4, -38]].forEach(function (q) { o += R(cx + (q[0] > 0 ? 0 : q[0]) * s, B + q[1] * s, 4 * s, 1 * s) + C(cx + q[0] * s, B + q[1] * s - 1 * s, 2 * s); }); }
      return o;
    }
    function nopal(cx, B, s) {
      return '<ellipse cx="' + n(cx) + '" cy="' + n(B - 6 * s) + '" rx="' + n(4 * s) + '" ry="' + n(6.5 * s) + '"/>' +
        '<ellipse cx="' + n(cx - 5 * s) + '" cy="' + n(B - 15 * s) + '" rx="' + n(3.4 * s) + '" ry="' + n(5.4 * s) + '" transform="rotate(-24 ' + n(cx - 5 * s) + ' ' + n(B - 15 * s) + ')"/>' +
        '<ellipse cx="' + n(cx + 4.5 * s) + '" cy="' + n(B - 16 * s) + '" rx="' + n(3.4 * s) + '" ry="' + n(5.4 * s) + '" transform="rotate(22 ' + n(cx + 4.5 * s) + ' ' + n(B - 16 * s) + ')"/>' +
        '<ellipse cx="' + n(cx + 7 * s) + '" cy="' + n(B - 25 * s) + '" rx="' + n(2.6 * s) + '" ry="' + n(4.2 * s) + '" transform="rotate(30 ' + n(cx + 7 * s) + ' ' + n(B - 25 * s) + ')"/>';
    }
    /* casco de hacienda: barda almenada, portón en arco, casa grande, capilla con espadaña, tinacal y chimenea */
    function hacienda(cx, B, s) {
      var o = R(cx - 70 * s, B - 14 * s, 140 * s, 14 * s);
      for (var x = cx - 70 * s; x < cx + 70 * s; x += 9 * s) o += R(x, B - 17 * s, 4.5 * s, 3 * s);
      o += R(cx - 64 * s, B - 30 * s, 42 * s, 30 * s) + P('M' + n(cx - 66 * s) + ' ' + n(B - 30 * s) + 'L' + n(cx - 43 * s) + ' ' + n(B - 38 * s) + 'L' + n(cx - 20 * s) + ' ' + n(B - 30 * s) + 'Z');
      for (var k = 0; k < 4; k++) o += arco(cx - 60 * s + k * 9.5 * s, B - 18 * s, 5 * s, 8 * s);
      o += R(cx - 12 * s, B - 26 * s, 24 * s, 26 * s) + P('M' + n(cx - 13 * s) + ' ' + n(B - 26 * s) + 'Q' + n(cx) + ' ' + n(B - 36 * s) + ' ' + n(cx + 13 * s) + ' ' + n(B - 26 * s) + 'Z') + arco(cx - 7 * s, B, 14 * s, 18 * s);
      o += R(cx + 4 * s, B - 44 * s, 8 * s, 10 * s) + arco(cx + 6 * s, B - 36 * s, 4 * s, 6 * s) + cruz(cx + 8 * s, B - 44 * s, 0.8 * s);
      o += R(cx + 20 * s, B - 20 * s, 44 * s, 20 * s) + P('M' + n(cx + 18 * s) + ' ' + n(B - 20 * s) + 'L' + n(cx + 42 * s) + ' ' + n(B - 28 * s) + 'L' + n(cx + 66 * s) + ' ' + n(B - 20 * s) + 'Z');
      for (var v = 0; v < 4; v++) o += R(cx + 25 * s + v * 10 * s, B - 15 * s, 4 * s, 5 * s, 'd');
      o += R(cx + 56 * s, B - 52 * s, 6 * s, 52 * s) + R(cx + 54.5 * s, B - 54 * s, 9 * s, 3 * s);
      return o;
    }
    function estacion(cx, B, s) {
      var o = R(cx - 34 * s, B - 22 * s, 68 * s, 22 * s) + P('M' + n(cx - 38 * s) + ' ' + n(B - 22 * s) + 'L' + n(cx) + ' ' + n(B - 34 * s) + 'L' + n(cx + 38 * s) + ' ' + n(B - 22 * s) + 'Z');
      o += C(cx, B - 27 * s, 3.4 * s, 'd') + R(cx - 44 * s, B - 4 * s, 88 * s, 4 * s);
      for (var i = 0; i < 5; i++) o += arco(cx - 29 * s + i * 12 * s, B - 4 * s, 6 * s, 12 * s);
      o += R(cx + 40 * s, B - 30 * s, 1.4 * s, 26 * s) + R(cx + 36 * s, B - 32 * s, 10 * s, 5 * s, 'd');
      return o;
    }
    function postes(B, W, x0, x1, paso) {
      var o = '', xs = [];
      for (var x = x0; x <= x1; x += paso) { xs.push(x); o += R(x, B - 38, 1.8, 38, 'd') + R(x - 6, B - 36, 13.8, 1.5, 'd') + C(x - 5, B - 37, 1, 'd') + C(x + 6.8, B - 37, 1, 'd'); }
      var hilo = '';
      for (var k = 0; k < xs.length - 1; k++) hilo += 'M' + (xs[k] - 5) + ' ' + (B - 37) + 'Q' + ((xs[k] + xs[k + 1]) / 2) + ' ' + (B - 30) + ' ' + (xs[k + 1] - 5) + ' ' + (B - 37) + 'M' + (xs[k] + 7) + ' ' + (B - 37) + 'Q' + ((xs[k] + xs[k + 1]) / 2 + 2) + ' ' + (B - 31) + ' ' + (xs[k + 1] + 7) + ' ' + (B - 37);
      return o + '<path d="' + hilo + '" class="hilo"/>';
    }
    function cerros(B, W, alto, sem) {
      var d = 'M0 ' + B, pts = 9, az = sem || 3;
      for (var i = 0; i <= pts; i++) { az = (az * 9301 + 49297) % 233280; var x = i * W / pts, y = B - alto * (0.45 + (az / 233280) * 0.55); d += (i ? 'S' + n(x - W / pts / 2) + ' ' + n(y) + ' ' : 'L') + n(x) + ' ' + n(y); }
      return P(d + 'L' + W + ' ' + B + 'Z', 'f');
    }
    function via(B, W) {
      var o = R(0, B, W, 2.4, 'd');
      for (var x = 3; x < W; x += 16) o += R(x, B + 2.4, 9, 2.6, 'f');
      return o + R(0, B + 5, W, 1.4, 'd');
    }
    /* el tren de la pantalla de carga (transicion.js), en pequeño, con humo */
    function tren(B, sc) {
      var ruedas = ['30,122,12', '76,122,12', '110,122,12', '156,122,12', '210,122,12', '248,122,12', '312,116,19', '362,116,19', '412,116,19', '462,124,11'].map(function (w) {
        var p = w.split(',').map(Number); return '<g class="t-rueda"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/><path d="M' + (p[0] - p[2] + 3) + ' ' + p[1] + 'h' + (p[2] * 2 - 6) + 'M' + p[0] + ' ' + (p[1] - p[2] + 3) + 'v' + (p[2] * 2 - 6) + '" stroke-width="1.6"/></g>';
      }).join('');
      return '<g class="pp-esc-tren"><g transform="translate(0 ' + n(B + 1.5 - 135 * sc) + ') scale(' + sc + ')">' +
        '<g class="t-humo"><circle cx="444" cy="4" r="13"/><circle cx="416" cy="-12" r="17"/><circle cx="380" cy="-22" r="20"/><circle cx="338" cy="-28" r="16"/></g>' +
        '<rect x="6" y="46" width="170" height="70" rx="6" class="t-c"/><rect x="2" y="38" width="178" height="12" rx="5" class="t-c2"/><rect x="6" y="98" width="170" height="5" class="t-a"/>' +
        '<g class="t-o"><rect x="18" y="58" width="22" height="26" rx="3"/><rect x="50" y="58" width="22" height="26" rx="3"/><rect x="82" y="58" width="22" height="26" rx="3"/><rect x="114" y="58" width="22" height="26" rx="3"/><rect x="146" y="58" width="20" height="26" rx="3"/></g>' +
        '<rect x="176" y="96" width="14" height="6" class="t-c"/><path d="M190 64h78v52h-78z" class="t-c"/><path d="M188 58h82v10h-82z" class="t-c2"/><path d="M194 58q36-16 72 0z" class="t-c2"/><rect x="190" y="98" width="78" height="5" class="t-a"/>' +
        '<rect x="268" y="96" width="12" height="6" class="t-c"/><path d="M280 34h58v82h-58z" class="t-c"/><path d="M274 26h70l-4 10h-62z" class="t-c2"/><rect x="292" y="46" width="34" height="28" rx="3" class="t-o"/>' +
        '<rect x="338" y="58" width="150" height="46" rx="20" class="t-c"/><rect x="338" y="58" width="150" height="16" rx="8" class="t-c2"/><path d="M370 58v46M410 58v46M450 58v46" class="t-al"/>' +
        '<path d="M384 58v-14q0-8 10-8t10 8v14z" class="t-c"/><path d="M436 58l-6-30h-4v-8h36v8h-4l-6 30z" class="t-c"/><rect x="424" y="16" width="40" height="6" rx="2" class="t-a"/>' +
        '<circle cx="492" cy="70" r="10" class="t-c"/><circle cx="494" cy="70" r="6" class="t-o"/><path d="M486 104h18l26 14h-50z" class="t-a"/><rect x="338" y="100" width="150" height="5" class="t-a"/>' +
        '<g class="t-ruedas">' + ruedas + '</g><rect x="304" y="112" width="116" height="6" rx="3" class="t-o"/></g></g>';
    }
    var B = 62, W = 1200;
    var ESC = {
      /* Tecámac: casas, la parroquia de dos torres, el quiosco y pirules; al fondo, la capilla de un pueblo */
      torres: function () {
        return cerros(B, W, 26, 7) + iglesia(1040, B - 4, 0.42, false) +
          casa(40, B, 34, 16, true) + casa(80, B, 26, 12, false) + pirul(130, B, 1) + casa(160, B, 40, 18, true) + casa(208, B, 24, 13, false) +
          iglesia(300, B, 1, true) + quiosco(388, B, 1) + pirul(430, B, 1.1) + casa(460, B, 38, 15, true) + casa(504, B, 28, 12, false) + casa(540, B, 34, 17, true) +
          pirul(610, B, 0.9) + casa(640, B, 26, 12, true) + eucalipto(700, B, 1) + casa(730, B, 44, 16, false) + casa(782, B, 28, 13, true) + pirul(850, B, 1.1) +
          maguey(900, B, 0.9) + maguey(930, B, 0.8, true) + casa(960, B, 30, 13, true) + nopal(1110, B, 0.9) + pirul(1160, B, 1);
      },
      /* la estación, los postes del telégrafo y los eucaliptos a la orilla de la vía */
      via: function () {
        return cerros(B, W, 22, 11) + postes(B, W, 30, 1180, 115) + eucalipto(120, B, 1.1) + eucalipto(150, B, 0.9) + estacion(330, B, 1) +
          pirul(470, B, 0.9) + eucalipto(660, B, 1.2) + eucalipto(690, B, 1) + casa(760, B, 30, 14, true) + nopal(820, B, 0.9) + eucalipto(980, B, 1.1) + maguey(1060, B, 0.8) + pirul(1120, B, 1);
      },
      /* el casco de la hacienda pulquera y su magueyal */
      hacienda: function () {
        var o = cerros(B, W, 24, 23);
        for (var i = 0; i < 9; i++) o += maguey(40 + i * 30, B, 0.75 + (i % 3) * 0.08, i === 4);
        o += hacienda(520, B, 1) + pirul(650, B, 1);
        for (var j = 0; j < 12; j++) o += maguey(700 + j * 38, B, 0.7 + (j % 2) * 0.12, j === 3 || j === 9);
        return o;
      },
      /* magueyal con quiotes, nopales y un jacal */
      maguey: function () {
        var o = cerros(B, W, 20, 31);
        for (var i = 0; i < 30; i++) { var x = 18 + i * 40 + (i % 3) * 5; if (i === 13) { o += casa(x - 10, B, 30, 14, true); continue; } o += i % 5 === 2 ? nopal(x, B, 0.9) : maguey(x, B, 0.72 + (i % 4) * 0.07, i % 7 === 3); }
        return o;
      },
      /* los cerros del valle, con una capilla en lo alto */
      cerros: function () {
        var o = cerros(B, W, 36, 47) + P('M300 ' + B + 'Q420 18 560 ' + B + 'Z') + iglesia(430, B - 36, 0.34, false);
        o += pirul(120, B, 1) + nopal(190, B, 0.8) + maguey(640, B, 0.8) + maguey(670, B, 0.7, true) + pirul(760, B, 0.9) + casa(820, B, 30, 13, true) + eucalipto(900, B, 1) + nopal(1010, B, 0.9) + pirul(1100, B, 1.1);
        return o;
      }
    };
    return {
      tira: function (tipo) {
        return '<svg viewBox="0 0 ' + W + ' 72" preserveAspectRatio="xMidYMax slice" focusable="false">' + ESC[tipo]() + via(B, W) + tren(B, 0.27) + '</svg>';
      },
      /* el pie: Tecámac a la izquierda, la vía con postes al centro y Temascalapa a la derecha */
      pie: function () {
        var b = 86, o = cerros(b, W, 30, 59);
        o += casa(20, b, 30, 14, true) + pirul(70, b, 1) + casa(96, b, 36, 17, true) + iglesia(190, b, 1.05, true) + quiosco(270, b, 1) + casa(300, b, 32, 14, false) + pirul(355, b, 1.1) + casa(382, b, 28, 13, true);
        o += postes(b, W, 450, 760, 100) + eucalipto(480, b, 1.1) + eucalipto(720, b, 1) + nopal(610, b, 0.9);
        for (var i = 0; i < 6; i++) o += maguey(790 + i * 26, b, 0.8, i === 2);
        o += hacienda(1010, b, 0.62) + iglesia(1145, b, 0.95, false);
        return '<svg viewBox="0 0 ' + W + ' 96" preserveAspectRatio="xMidYMax slice" focusable="false">' + o + via(b, W) + tren(b, 0.3) + '</svg>';
      }
    };
  })();

  window.FocineArte = { tira: Esc.tira, pie: Esc.pie };

  function alListo(fn) { if (document.body) fn(); else document.addEventListener('DOMContentLoaded', fn); }

  /* 1 + 5. LUZ DE ÉPOCA Y DE HORA: una capa fija y casi transparente.
     Al bajar, el tono va del sepia de 1905 a la plata de los años 50 y al cálido de los 80;
     la luz entra por el oriente al amanecer y por el poniente al atardecer. */
  alListo(function luz() {
    var capa = document.createElement('div');
    capa.className = 'pp-luz-epoca'; capa.setAttribute('aria-hidden', 'true');
    capa.innerHTML = '<i class="pp-escaner"></i>';     /* la barra del escáner (solo Digital) */
    document.body.appendChild(capa);
    var A = [[138, 92, 34], [96, 104, 112], [176, 96, 52]], Dg = [[30, 120, 150], [60, 70, 150], [120, 60, 140]];
    var raf = 0, ultimo = -1;
    function mezcla(p, L) { var k = p < 0.5 ? 0 : 1, t = p < 0.5 ? p * 2 : (p - 0.5) * 2; return L[k].map(function (c, i) { return Math.round(c + (L[k + 1][i] - c) * t); }); }
    function pintar() {
      raf = 0;
      var max = (window.FocineFluidez ? FocineFluidez.altoPagina() : document.documentElement.scrollHeight) - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, (window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : (window.scrollY || 0)) / max)) : 0;
      if (Math.abs(p - ultimo) < 0.01) return; ultimo = p;
      var c = mezcla(p, digital() ? Dg : A);
      capa.style.setProperty('--pp-epoca-c', c.join(','));
      capa.setAttribute('data-decada', String(1905 + Math.round(p * 8.5) * 10).slice(0, 3) + '0');
    }
    /* dic. 2026: la capa de luz cubre toda la pantalla y cambia de color con transición; cambiarla en cada cuadro al bajar
       la repintaba completa todo el tiempo. Ahora el tono de la época cambia cuando dejas de bajar (con la misma
       transición suave): se ve igual y el scroll queda libre. */
    var pedirLuz = function () { if (!raf) raf = requestAnimationFrame(pintar); };
    if (window.FocineFluidez && FocineFluidez.alDetenerse) FocineFluidez.alDetenerse(pedirLuz, 160);
    else addEventListener('scroll', pedirLuz, { passive: true });
    new MutationObserver(function () { ultimo = -1; pintar(); }).observe(html, { attributes: true, attributeFilter: ['data-mode'] });
    pintar();
  });

  /* 29. NOCHE DE CINE: se oscurece todo menos la sección que estás viendo (tecla C) */
  alListo(function nocheDeCine() {
    var velo = document.createElement('div'); velo.className = 'pp-cine-velo'; velo.setAttribute('aria-hidden', 'true');
    document.body.appendChild(velo);
    var b = document.createElement('button');
    b.type = 'button'; b.className = 'pp-cine-btn'; b.setAttribute('aria-pressed', 'false');
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16v11H4z"/><path d="M4 7l3-3M10 7l3-3M16 7l3-3"/></svg><span>Noche de cine</span>';
    b.title = 'Noche de cine (tecla C)';
    document.body.appendChild(b);
    /* lo que se puede enfocar: cada bloque del contenido principal (sección, artículo o caja) y el pie;
       así funciona en la portada, en las salas y en las páginas de texto */
    var secs = [], foco = null;
    function bloques() {
      secs = Array.prototype.filter.call(document.querySelectorAll('main > *, body > .pp-fin, .cta-band, .site-footer'), function (e) {
        return !/^(SCRIPT|STYLE|TEMPLATE)$/.test(e.tagName) && e.offsetHeight > 30 && getComputedStyle(e).position !== 'fixed';
      });
    }
    function enfocar() {
      if (!secs.length) bloques();
      var mitad = innerHeight * 0.45, mejor = null;
      secs.forEach(function (s) { var r = s.getBoundingClientRect(); if (r.top <= mitad && r.bottom >= mitad) mejor = s; });
      if (mejor !== foco) { if (foco) foco.classList.remove('pp-en-foco'); foco = mejor; if (foco) foco.classList.add('pp-en-foco'); }
    }
    var raf = 0;
    function alBajar() { if (!raf && html.classList.contains('pp-cine')) raf = requestAnimationFrame(function () { raf = 0; enfocar(); }); }
    function poner(on) {
      html.classList.toggle('pp-cine', on); b.setAttribute('aria-pressed', String(on));
      b.querySelector('span').textContent = on ? 'Encender la luz' : 'Noche de cine';
      if (on) { bloques(); enfocar(); } else if (foco) { foco.classList.remove('pp-en-foco'); foco = null; }
      var s = S(); if (s) s.proyector();
    }
    b.addEventListener('click', function () { poner(!html.classList.contains('pp-cine')); });
    addEventListener('scroll', alBajar, { passive: true });
    addEventListener('scroll', function () { var v = (window.FocineFluidez && FocineFluidez.posY ? FocineFluidez.posY() : (window.scrollY || 0)) > 240; if (b.classList.contains('is-visible') !== v) b.classList.toggle('is-visible', v); }, { passive: true });
    document.addEventListener('keydown', function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey || /input|textarea|select/i.test((e.target.tagName || '')) || e.target.isContentEditable) return;
      if (e.key === 'c' || e.key === 'C') { poner(!html.classList.contains('pp-cine')); }
      else if (e.key === 'Escape' && html.classList.contains('pp-cine')) poner(false);
    });
  });

  /* ===== AVANCE POR SALA y SELLO «SALA COMPLETA» (portada y página de salas) ===== */
  var ROM = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  function datos() { return (typeof museoData !== 'undefined' && museoData) || window.museoData || null; }
  function quieto() {
    var a = window.FocineAnimaciones && FocineAnimaciones.nivel ? FocineAnimaciones.nivel() : '';
    return a === 'nada' || a === 'pocas' || html.classList.contains('fx-baja') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  /* Avance de la persona en cada sala abierta (lo guarda la sala 3D en este navegador).
     Lo usan el cierre, el sello de «Sala completa» y la postal final. No se muestran números de obras. */
  function leerLS(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function totalSala(s) {
    var t = 0; try { t = parseInt(localStorage.getItem('focine-total-sala-' + s.id), 10) || 0; } catch (e) { }
    if (t) return t;
    (s.elementos || []).forEach(function (e) { if (e && e.url) t++; });
    return t + (Array.isArray(s.maquetas) ? s.maquetas.length : 0);
  }
  function avanceSalas() {
    var d = datos(); if (!d || !Array.isArray(d.salas)) return [];
    return d.salas.filter(function (s) { return totalSala(s) > 0; }).sort(function (x, y) { return +x.id - +y.id; }).map(function (s) {
      var v = leerLS('focine-vistas-sala-' + s.id), pos = leerLS('focine-pos-sala-' + s.id), tot = totalSala(s), nv = Array.isArray(v) ? v.length : 0;
      return { s: s, n: +s.id, pc: nv ? Math.max(1, Math.min(100, Math.round(nv / Math.max(tot, nv) * 100))) : 0, t: pos && pos.t ? pos.t : 0, entro: !!(nv || (pos && pos.t)) };
    });
  }
  window.FocineAvance = window.FocineAvance || {
    salas: avanceSalas,
    completo: function () { var a = avanceSalas(); return a.length > 0 && a.every(function (x) { return x.pc >= 100; }); }
  };

  /* 1b. Sello «Sala completa»: aparece UNA sola vez en la portada al volver de completar una sala */
  alListo(function logro() {
    var CLAVE = 'focine-logros', vistos = leerLS(CLAVE) || [];
    if (!Array.isArray(vistos)) vistos = [];
    function revisar() {
      var a = avanceSalas(); if (!a.length) return;
      var nuevas = a.filter(function (x) { return x.pc >= 100 && vistos.indexOf(x.n) < 0; });
      if (!nuevas.length) return;
      nuevas.forEach(function (x) { vistos.push(x.n); });
      try { localStorage.setItem(CLAVE, JSON.stringify(vistos)); } catch (e) { }
      var todas = a.every(function (x) { return x.pc >= 100; });
      var nums = nuevas.map(function (x) { return ROM[x.n - 1] || x.n; });
      var titulo = todas ? '¡Recorriste todo el museo!' : (nums.length === 1 ? 'Sala ' + nums[0] + ' completa' : 'Salas ' + nums.slice(0, -1).join(', ') + ' y ' + nums[nums.length - 1] + ' completas');
      var texto = todas ? 'Viste cada sala de principio a fin. Llévate tu postal del recorrido.'
        : (nuevas.length === 1 && nuevas[0].s.nombre ? String(nuevas[0].s.nombre).replace(/\.$/, '') + '. ' : '') + 'La viste completa. ¡Gracias por recorrerla!';
      var el = document.createElement('div');
      el.className = 'pp-logro' + (todas ? ' es-todas' : '');
      el.setAttribute('role', 'status');
      el.innerHTML = '<div class="pp-logro__sello" aria-hidden="true"><svg viewBox="0 0 120 120"><defs><path id="ppLogroArco" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs>' +
        '<circle cx="60" cy="60" r="56" class="pp-logro__o"/><circle cx="60" cy="60" r="34" class="pp-logro__i"/>' +
        '<text class="pp-logro__arco"><textPath href="#ppLogroArco">MUSEO DIGITAL · ' + (todas ? 'COMPLETO' : 'SALA COMPLETA') + ' · </textPath></text>' +
        '<text x="60" y="' + (todas ? 70 : 71) + '" text-anchor="middle" class="pp-logro__n">' + (todas ? '★' : nums[nums.length - 1]) + '</text></svg></div>' +
        '<div class="pp-logro__txt"><b>' + titulo + '</b><span>' + texto + '</span>' +
        (todas ? (window.FocinePostal ? '<button type="button" class="pp-logro__postal">Guardar mi postal</button>' : '<a class="pp-logro__postal" href="index.html#inicio">Guardar mi postal en el inicio</a>') : '') + '</div>' +
        '<button type="button" class="pp-logro__x" aria-label="Cerrar aviso">×</button>';
      document.body.appendChild(el);
      var dura = todas ? 16000 : 9000, auto = 0, vigia = 0;
      var quitar = function () { clearTimeout(auto); clearInterval(vigia); el.classList.remove('is-visible'); setTimeout(function () { el.remove(); }, 500); };
      auto = setTimeout(quitar, dura);
      /* si se abre una ventana (la bienvenida, por ejemplo) el sello se aparta y regresa completo cuando se cierra */
      var oculto = false;
      vigia = setInterval(function () {
        var v = hayVentana();
        if (v && !oculto) { oculto = true; clearTimeout(auto); el.classList.remove('is-visible'); el.setAttribute('aria-hidden', 'true'); }
        else if (!v && oculto) { oculto = false; el.removeAttribute('aria-hidden'); el.classList.add('is-visible'); auto = setTimeout(quitar, dura); }
      }, 600);
      el.querySelector('.pp-logro__x').addEventListener('click', function () { quitar(); });
      var bp = el.querySelector('.pp-logro__postal');
      if (bp && bp.tagName === 'BUTTON') bp.addEventListener('click', function () { quitar(); if (window.FocinePostal) window.FocinePostal('final'); });
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('is-visible'); if (quieto()) el.classList.add('es-quieto'); }); });
    }
    /* se espera a que pase la intro de la portada y a que no haya ninguna ventana abierta (bienvenida, avisos…) */
    var intentos = 0;
    function hayVentana() {
      return Array.prototype.some.call(document.querySelectorAll('[role="dialog"][aria-modal="true"], .fb'), function (d) {
        if (d.hidden || !d.getClientRects().length) return false;     /* (las ventanas fijas no tienen offsetParent) */
        /* se revisa también lo que la contiene: hay ventanas que se ocultan desde su fondo */
        if (d.checkVisibility) return d.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true, opacityProperty: true, visibilityProperty: true });
        for (var e = d; e && e !== document.body; e = e.parentElement) { var cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05) return false; }
        return true;
      });
    }
    function cuandoSePueda() { if (hayVentana() && intentos++ < 120) { setTimeout(cuandoSePueda, 1500); return; } revisar(); }
    function luego() { setTimeout(cuandoSePueda, 2600); }
    if (document.readyState === 'complete') luego(); else addEventListener('load', luego);
    addEventListener('pageshow', function (e) { if (e.persisted) luego(); });
  });


  /* ===== HORIZONTE EN EL PIE de cualquier página que cargue este archivo (si la página no lo puso ya) ===== */
  alListo(function horizonte() {
    var pie = document.querySelector('.site-footer'); if (!pie || pie.querySelector('.pp-horizonte')) return;
    var h = document.createElement('div'); h.className = 'pp-horizonte'; h.setAttribute('aria-hidden', 'true');
    h.innerHTML = Esc.pie(); pie.insertBefore(h, pie.firstChild);
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { es.forEach(function (e) { h.classList.toggle('is-anda', e.isIntersecting); }); }, { rootMargin: '120px 0px' }).observe(h);
    else h.classList.add('is-anda');
  });
})();