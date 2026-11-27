/* escena/muro-de-nombres.js
   EL MURO DE LOS NOMBRES (data.js → salas[…].muroNombres; hoy solo la sala 3).

   La zona de abajo del mapa (entre el cierre y la entrada) es el agradecimiento a las PERSONAS (vivas)
   que compartieron su memoria para esta sala: un lugar de fiesta, con el espíritu de los créditos:
     · MUEBLES DE NOMBRES hechos como las vitrinas del museo (madera oscura, campo rojo vino, marco de oro,
       lámpara de latón y macetas) con TODOS los nombres en fichas color crema: dos junto a la puerta del
       jardín (la bienvenida + el equipo de trabajo) y, en el muro de afuera, uno de tres fichas a cada lado del
       nicho. Los nombres se acomodan solos: si agregas o corriges uno en data.js, la ficha se reacomoda.
     · ÁRBOL DE LA VIDA (barro pintado, como los de Metepec) frente al nicho: ramas de colores, flores,
       hojas, palomas, un sol con «Gracias» y un MEDALLÓN POR COMUNIDAD (se ven por los dos lados).
     · TAPETE DE COLORES (como un sarape) al pie del árbol, con «Gracias por compartir su memoria».
     · CONFETI de papel de colores que cae despacio y luces que flotan (solo si estás en la zona; con
       "Menos movimiento" el confeti queda en el piso y nada se mueve; "Quitar adornos" los quita).
     · Al hacer clic o tocar un mural (o apuntarle con la mira y pulsar E) se abren los créditos de la
       sala, donde salen las mismas comunidades una por una; al apuntarle, sus nombres se iluminan.
   El paso de en medio (de un lado de la galería al otro) y el frente de la puerta del jardín quedan libres.

   data.js → salas[…].muroNombres:
     muro:    { x, z }  centro del muro del tambor (el de la puerta del jardín)
     fachada: { x, z }  centro del muro de afuera (cara de adentro)
     paso:    { desde, hasta }  franja libre (metros desde el muro del tambor)
     puerta:  mitad del ancho libre frente a la puerta del jardín (metros)
     anchoMuro, anchoFachada: opcional, ancho de la zona junto a cada muro
     retablos: opcional, cuántos retablos van en el muro de afuera (6)
     titulo, texto, grupos: [ { titulo, etiqueta, detalle, nombres: [] } ], equipo: [ { rol, nombres } ], apoyo
   Comparte con otros archivos: MuroNombres (sus zonas se suman a las de la bienvenida: nadie pone bancas,
   gente ni animales encima).
*/
SalaPartes.parte('escena/muro-de-nombres', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo;
  var hecho = false, intentos = 0, raiz = null, F = null, ultT = 0, avisado = false;

  if (window.AFRAME && !AFRAME.components['muro-nombres-vive']) AFRAME.registerComponent('muro-nombres-vive', { tick: function (t) { if (this.el.__muroTick) this.el.__muroTick(t); } });

  function conf() {
    var s = Museo && Museo.sala, d = s && s.muroNombres;
    return d && d.muro && d.fachada && typeof d.muro.x === 'number' && typeof d.fachada.x === 'number' && Array.isArray(d.grupos) && d.grupos.length ? d : null;
  }
  function escalaM() { var j = document.getElementById('player'), c = j && j.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }
  /* sin el punto final de renglón, pero conservando el de las abreviaturas («Mtz.», «G. H.») */
  function limpio(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim().replace(/([^\s.]{5,})\.$/, '$1'); }

  /* MARCO: x a lo largo del muro, z del muro del tambor (0) hacia el muro de afuera (D) */
  function marco(d) {
    var ax = d.muro.x, az = d.muro.z, fx = d.fachada.x - ax, fz = d.fachada.z - az, D = Math.hypot(fx, fz) || 1;
    fx /= D; fz /= D;
    return { ax: ax, az: az, fx: fx, fz: fz, tx: fz, tz: -fx, D: D, M: escalaM(),
             w0: (+d.anchoMuro || 13.69) / 2, w1: (+d.anchoFachada || 24.07) / 2 };
  }
  function aMundo(F, x, z) { return { x: F.ax + F.tx * x + F.fx * z, z: F.az + F.tz * x + F.fz * z }; }
  function medio(F, z) { return F.w0 + (F.w1 - F.w0) * Math.max(0, Math.min(1, z / F.D)); }

  /* ---------- los nombres de data.js ---------- */
  function grupos(d) {
    return d.grupos.map(function (g) {
      return { titulo: limpio(g && g.titulo), etiqueta: limpio(g && g.etiqueta), detalle: limpio(g && g.detalle),
               nombres: ((g && g.nombres) || []).map(limpio).filter(Boolean) };
    }).filter(function (g) { return g.nombres.length; });
  }
  function equipo(d) {
    return (d.equipo || []).map(function (e) {
      var ns = e && (e.nombres || e.nombre); ns = Array.isArray(ns) ? ns : [ns];
      return { rol: limpio(e && (e.rol || e.cargo)), nombres: ns.map(limpio).filter(Boolean) };
    }).filter(function (e) { return e.nombres.length; });
  }
  function etiquetaCorta(g) { return g.etiqueta && g.etiqueta.length <= 6 ? g.etiqueta : ''; }

  /* el reparto: el primer grupo sin etiqueta (la colaboración de investigación) va en el retablo de la
     bienvenida; los demás se reparten en los del muro de afuera para que todos tengan casi los mismos renglones */
  function reparto(d) {
    var gr = grupos(d), intro = null;
    if (gr.length && !gr[0].etiqueta) intro = gr.shift();
    var n = Math.max(1, Math.min(8, Math.round(+d.retablos || 6), gr.length || 1));
    var costo = function (g) { return 3.4 + Math.ceil(g.nombres.length / 2); };
    var cajas = []; for (var i = 0; i < n; i++) cajas.push({ g: [], c: 0 });
    gr.map(function (g, k) { return { g: g, k: k }; })
      .sort(function (a, b) { return costo(b.g) - costo(a.g); })
      .forEach(function (o) { cajas.sort(function (a, b) { return a.c - b.c; }); cajas[0].g.push(o); cajas[0].c += costo(o.g); });
    cajas.forEach(function (c) { c.g.sort(function (a, b) { return a.k - b.k; }); c.primero = c.g.length ? c.g[0].k : 99; c.g = c.g.map(function (o) { return o.g; }); });
    cajas = cajas.filter(function (c) { return c.g.length; }).sort(function (a, b) { return a.primero - b.primero; });
    return { intro: intro, fachada: cajas.map(function (c) { return c.g; }), todos: grupos(d) };
  }

  /* ---------- dónde va cada pieza (en el marco): lo usan armar() y zonas() ---------- */
  function lugares(F, d) {
    var M = F.M, D = F.D, pu = Math.max(1.2, +d.puerta || 2.25);
    var paso = d.paso && typeof d.paso.desde === 'number' ? d.paso : { desde: 3.8, hasta: 8.6 };
    var R = reparto(d), L = { paso: paso, puerta: pu, retablos: [], conjuntos: [], R: R };
    var c = 0.3 * M;                                       /* el ancho de cada columna (entre calle y calle) */
    /* junto a la puerta del jardín: la bienvenida (del lado por donde llegas) y el equipo de trabajo */
    var zT = 0.8, aT = Math.max(2.0, Math.min(3.4, medio(F, zT) - pu - 2 * c - 0.9));
    var xT = pu + 0.3 + c + aT / 2;
    var lado = +d.ladoBienvenida === -1 ? -1 : 1;
    L.retablos.push({ x: lado * xT, z: zT, ry: 0, a: aT, tipo: 'intro' });
    L.retablos.push({ x: -lado * xT, z: zT, ry: 0, a: aT, tipo: 'equipo' });
    L.conjuntos.push({ paneles: [L.retablos[0]], ry: 0, z: zT }, { paneles: [L.retablos[1]], ry: 0, z: zT });
    /* en el muro de afuera: un retablo de varias calles a cada lado del nicho; se leen de izquierda a derecha */
    var zF = D - 0.82, xi = Math.max(2.6, +d.libreNicho || 3.0), xo = medio(F, D - 1.0) - 0.55;
    var nF = R.fachada.length, porLado = Math.ceil(nF / 2);
    var aF = Math.max(1.4, Math.min(3.0, (xo - xi - c * (porLado + 1)) / porLado));
    var xs = [];
    for (var k = 0; k < porLado; k++) xs.push(xi + c + aF / 2 + k * (aF + c));
    var orden = xs.slice().reverse().concat(xs.map(function (x) { return -x; }));   /* +x (izquierda al mirarlo) → −x */
    if (nF % 2) orden.splice(porLado - 1, 1);                                      /* impar: uno menos del lado izquierdo */
    var izq = { paneles: [], ry: Math.PI, z: zF }, der = { paneles: [], ry: Math.PI, z: zF };
    R.fachada.forEach(function (g, i) {
      var p = { x: orden[i], z: zF, ry: Math.PI, a: aF, tipo: 'grupos', grupos: g };
      L.retablos.push(p); (p.x > 0 ? izq : der).paneles.push(p);
    });
    [izq, der].forEach(function (cj) { if (cj.paneles.length) L.conjuntos.push(cj); });
    L.col = c;
    /* el árbol de la vida: frente al nicho, entre el paso y el muro de afuera */
    L.arbol = { x: 0, z: Math.max(paso.hasta + 2.0, D - 2.05) };
    return L;
  }
  function zonas() {
    var d = conf(); if (!d) return [];
    var F0 = F || marco(d), q = lugares(F0, d), Lz = [];
    function z(x, zz, r) { var p = aMundo(F0, x, zz); Lz.push({ x: p.x, z: p.z, r: r }); }
    q.retablos.forEach(function (r) { var dz = r.ry ? -0.9 : 0.9; z(r.x, r.z, r.a / 2 + 0.3); z(r.x, r.z + dz, r.a / 2 + 0.2); });
    z(q.arbol.x, q.arbol.z, 2.4);
    for (var x = -9; x <= 9; x += 3) z(x, F0.D - 1.2, 1.4);            /* frente a los retablos de afuera */
    return Lz;
  }

  /* ======================================================================
     TEXTURAS
     ====================================================================== */
  function paleta(U) {
    var D = U.dig();
    return D ? { f1: '#0d1c38', f2: '#050b18', borde: '#d9b24c', borde2: '#38e6d4', cab: '#38e6d4', oro: '#d9b24c', nombre: '#e9f1f8', suave: '#9fb3c8', punto: '#38e6d4' }
             : { f1: '#fdf7ea', f2: '#efe2c4', borde: '#6b1a1e', borde2: '#e2b04a', cab: '#6e4f86', oro: '#6b1a1e', nombre: '#2e140e', suave: '#6a5560', punto: '#826399' };
  }
  /* los colores de la sala: lila (el principal, como sus muros), rojo, oro, vino, terracota y madera; sin azules */
  var BANDERAS = ['#826399', '#8f1d1d', '#e2b04a', '#b39bc0', '#a8432a', '#6b1a1e'];

  /* el panel de un retablo: se mide y se dibuja con el mismo código (dibuja = false solo mide) */
  function texRetablo(U, ret, d, R) {
    var W = 720, H = Math.round(W * ret.h / ret.a), cv = U.lienzo(W, H), x = cv.getContext('2d'), t = null;
    var MX = 58, ancho = W - MX * 2;
    function espaciado(px) { if ('letterSpacing' in x) x.letterSpacing = px + 'px'; }
    function texto(s, px, y, font, color, alin, dibuja, maxW) {
      x.font = font; x.textAlign = alin || 'center';
      if (maxW) { var w = x.measureText(s).width; if (w > maxW) { var tam = parseFloat(/(\d+(\.\d+)?)px/.exec(font)[1]) * maxW / w; x.font = font.replace(/\d+(\.\d+)?px/, tam.toFixed(1) + 'px'); } }
      if (dibuja) { x.fillStyle = color; x.fillText(s, px, y); }
    }
    function adorno(y, P, dibuja) {
      if (!dibuja) return;
      x.strokeStyle = P.oro; x.lineWidth = 2;
      x.beginPath(); x.moveTo(W / 2 - 130, y); x.lineTo(W / 2 - 18, y); x.moveTo(W / 2 + 18, y); x.lineTo(W / 2 + 130, y); x.stroke();
      x.fillStyle = P.oro; x.save(); x.translate(W / 2, y); x.rotate(Math.PI / 4); x.fillRect(-7, -7, 14, 14); x.restore();
    }
    /* nombres en dos columnas, cada uno con su rombito; si un nombre no cabe, se achica solo */
    function columnas(ns, y, f, P, dibuja) {
      var lh = f * 1.34, filas = Math.ceil(ns.length / 2), colW = (ancho - 40) / 2;
      if (dibuja) ns.forEach(function (n, i) {
        var c = i < filas ? 0 : 1, fila = c ? i - filas : i, cx = MX + c * (colW + 40), cy = y + fila * lh + f;
        x.fillStyle = P.punto; x.save(); x.translate(cx + 6, cy - f * 0.33); x.rotate(Math.PI / 4); x.fillRect(-3.5, -3.5, 7, 7); x.restore();
        texto(n, cx + 20, cy, '500 ' + f + 'px ' + U.SERIF, P.nombre, 'left', true, colW - 22);
      });
      return y + filas * lh;
    }
    function bloqueGrupo(g, y, f, P, dibuja) {
      var et = etiquetaCorta(g);
      if (et) {
        espaciado(Math.round(f * 0.28));
        texto('Centro Comunitario del Bienestar'.toUpperCase(), W / 2, y + f * 0.62, '700 ' + Math.round(f * 0.6) + 'px ' + U.SANS, P.cab, 'center', dibuja, ancho);
        espaciado(0);
        y += f * 0.95;
      }
      texto(g.titulo, W / 2, y + f * 1.45, '600 ' + Math.round(f * 1.55) + 'px ' + U.SERIF, P.oro, 'center', dibuja, ancho);
      y += f * 1.95;
      texto((!et && g.etiqueta ? g.etiqueta.charAt(0).toLowerCase() + g.etiqueta.slice(1) + ' · ' : '') + g.nombres.length + (g.nombres.length === 1 ? ' persona' : ' personas'), W / 2, y + f * 0.6, 'italic 400 ' + Math.round(f * 0.72) + 'px ' + U.SERIF, P.suave, 'center', dibuja);
      y += f * 0.9;
      adorno(y + f * 0.35, P, dibuja); y += f * 0.85;
      return columnas(g.nombres, y, f, P, dibuja) + f * 1.0;
    }
    function contenido(f, P, dibuja) {
      var y = 118;
      if (ret.tipo === 'intro') {
        var todos = R.todos, total = 0, ccb = 0;
        todos.forEach(function (g) { total += g.nombres.length; if (etiquetaCorta(g)) ccb++; });
        espaciado(Math.round(f * 0.3));
        texto(('Sala ' + ((Museo.sala && Museo.sala.id) || '') + ' · Personas participantes').toUpperCase(), W / 2, y + f * 0.7, '700 ' + Math.round(f * 0.66) + 'px ' + U.SANS, P.cab, 'center', dibuja, ancho);
        espaciado(0); y += f * 1.3;
        x.font = '600 ' + Math.round(f * 2.0) + 'px ' + U.SERIF;
        U.envolver(x, limpio(d.titulo) || 'Nuestra memoria tiene nombre', ancho).forEach(function (l) {
          texto(l, W / 2, y + f * 1.9, '600 ' + Math.round(f * 2.0) + 'px ' + U.SERIF, P.oro, 'center', dibuja, ancho); y += f * 2.3;
        });
        adorno(y + f * 0.55, P, dibuja); y += f * 1.3;
        if (limpio(d.texto)) {
          x.font = '400 ' + Math.round(f * 0.86) + 'px ' + U.SANS;
          U.envolver(x, limpio(d.texto) + '.', ancho - 20).forEach(function (l) {
            texto(l, W / 2, y + f * 0.86, '400 ' + Math.round(f * 0.86) + 'px ' + U.SANS, P.suave, 'center', dibuja); y += f * 1.25;
          });
          y += f * 0.5;
        }
        /* las cifras */
        var cifras = [[total, 'nombres'], [ccb, ccb === 1 ? 'comunidad' : 'comunidades']];
        cifras.forEach(function (c, i) {
          var cx = W / 2 + (i ? 1 : -1) * ancho / 4;
          texto(String(c[0]), cx, y + f * 2.0, '600 ' + Math.round(f * 2.3) + 'px ' + U.SERIF, P.cab, 'center', dibuja);
          espaciado(Math.round(f * 0.25));
          texto(c[1].toUpperCase(), cx, y + f * 2.85, '700 ' + Math.round(f * 0.6) + 'px ' + U.SANS, P.suave, 'center', dibuja);
          espaciado(0);
        });
        y += f * 3.8;
        if (R.intro) y = bloqueGrupo(R.intro, y, f, P, dibuja);
      } else if (ret.tipo === 'equipo') {
        espaciado(Math.round(f * 0.3));
        texto('EQUIPO DE TRABAJO', W / 2, y + f * 0.7, '700 ' + Math.round(f * 0.66) + 'px ' + U.SANS, P.cab, 'center', dibuja);
        espaciado(0); y += f * 1.3;
        texto(limpio((typeof museoData !== 'undefined' && museoData && museoData.institucion) || '') || 'Fundación Xilu Xahui y Fundación FADIS', W / 2, y + f * 1.8, '600 ' + Math.round(f * 1.9) + 'px ' + U.SERIF, P.oro, 'center', dibuja, ancho);
        y += f * 2.4; adorno(y + f * 0.3, P, dibuja); y += f * 1.2;
        equipo(d).forEach(function (e) {
          x.font = '700 ' + Math.round(f * 0.56) + 'px ' + U.SANS; espaciado(Math.round(f * 0.18));
          U.envolver(x, e.rol.toUpperCase(), ancho).forEach(function (l) {
            texto(l, W / 2, y + f * 0.6, '700 ' + Math.round(f * 0.56) + 'px ' + U.SANS, P.cab, 'center', dibuja, ancho); y += f * 0.82;
          });
          espaciado(0); y += f * 0.15;
          e.nombres.forEach(function (n) { texto(n, W / 2, y + f * 0.95, '500 ' + f + 'px ' + U.SERIF, P.nombre, 'center', dibuja, ancho); y += f * 1.28; });
          y += f * 0.55;
        });
        if (limpio(d.apoyo)) {
          adorno(y + f * 0.2, P, dibuja); y += f * 0.9;
          x.font = 'italic 400 ' + Math.round(f * 0.7) + 'px ' + U.SERIF;
          U.envolver(x, limpio(d.apoyo) + '.', ancho - 30).forEach(function (l) {
            texto(l, W / 2, y + f * 0.72, 'italic 400 ' + Math.round(f * 0.7) + 'px ' + U.SERIF, P.suave, 'center', dibuja); y += f * 1.0;
          });
        }
      } else {
        (ret.grupos || []).forEach(function (g) { y = bloqueGrupo(g, y, f, P, dibuja); });
      }
      return y;
    }
    var disp = H - 64;
    function ajuste(P) { var f = 32; while (f > 13 && contenido(f, P, false) > disp) f -= 1; return f; }
    if (ret.soloMedir) return ajuste(paleta(U));
    function pintar() {
      var P = paleta(U), D = U.dig();
      x.setTransform(1, 0, 0, 1, 0, 0);
      var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.f1); g.addColorStop(1, P.f2);
      x.fillStyle = g; x.fillRect(0, 0, W, H);
      /* brillo suave detrás del texto */
      var r = x.createRadialGradient(W / 2, H * 0.35, 20, W / 2, H * 0.4, H * 0.8);
      r.addColorStop(0, D ? 'rgba(56,230,212,.10)' : 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = r; x.fillRect(0, 0, W, H);
      /* papel picado pintado arriba */
      var nb = 11, bw = (W - 80) / nb;
      x.strokeStyle = P.oro; x.lineWidth = 2; x.beginPath(); x.moveTo(30, 34); x.lineTo(W - 30, 34); x.stroke();
      for (var i = 0; i < nb; i++) {
        var bx = 40 + i * bw + 4, by = 34, w2 = bw - 8, h2 = 44;
        x.fillStyle = D ? ['#38e6d4', '#d9b24c', '#5d7a9c'][i % 3] : BANDERAS[i % BANDERAS.length];
        x.beginPath(); x.moveTo(bx, by); x.lineTo(bx + w2, by); x.lineTo(bx + w2, by + h2 - 8);
        for (var z = 4; z >= 0; z--) x.lineTo(bx + w2 * z / 4, by + h2 - (z % 2 ? 0 : 8));
        x.closePath(); x.fill();
        x.fillStyle = P.f1; x.beginPath(); x.arc(bx + w2 / 2, by + 18, 5, 0, Math.PI * 2); x.fill();
      }
      /* marco dorado doble con esquinas */
      x.strokeStyle = P.borde; x.lineWidth = 6; x.strokeRect(22, 92, W - 44, H - 114);
      x.strokeStyle = P.borde2; x.lineWidth = 2; x.strokeRect(36, 106, W - 72, H - 142);
      [[36, 106], [W - 36, 106], [36, H - 36], [W - 36, H - 36]].forEach(function (q) {
        x.fillStyle = P.oro; x.save(); x.translate(q[0], q[1]); x.rotate(Math.PI / 4); x.fillRect(-9, -9, 18, 18); x.restore();
      });
      /* el tamaño de letra más grande con el que todo cabe (los del muro de afuera, parejos entre sí);
         si sobra lugar, el contenido queda centrado a lo alto */
      var f = ajuste(P);
      if (ret.fMax) f = Math.min(f, ret.fMax);
      var sobra = Math.max(0, (disp - contenido(f, P, false)) / 2);
      x.save(); x.translate(0, Math.min(sobra, H * 0.12)); contenido(f, P, true); x.restore();
      x.textAlign = 'left';
      if (t) t.needsUpdate = true;
    }
    pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
  }

  /* los medallones de las comunidades y el sol, en una sola textura (4 × 4) */
  function texMedallones(U, gr) {
    var S = 1536, C = 512, cv = U.lienzo(S, S), x = cv.getContext('2d'), t = null;   /* se dibuja a 2048 y se escala */
    function pintar() {
      var D = U.dig();
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, S, S); x.setTransform(S / 2048, 0, 0, S / 2048, 0, 0);
      gr.slice(0, 15).forEach(function (g, i) {
        var cx = (i % 4) * C + C / 2, cy = Math.floor(i / 4) * C + C / 2, col = D ? ['#38e6d4', '#d9b24c', '#5d7a9c'][i % 3] : BANDERAS[i % BANDERAS.length];
        x.fillStyle = col; x.beginPath(); x.arc(cx, cy, 250, 0, Math.PI * 2); x.fill();
        for (var k = 0; k < 36; k++) {                    /* puntitos de barro pintado */
          var a = k / 36 * Math.PI * 2; x.fillStyle = D ? '#0d1c38' : '#fbf3e0';
          x.beginPath(); x.arc(cx + Math.cos(a) * 226, cy + Math.sin(a) * 226, 7, 0, Math.PI * 2); x.fill();
        }
        x.fillStyle = D ? '#0d1c38' : '#fdf7ea'; x.beginPath(); x.arc(cx, cy, 200, 0, Math.PI * 2); x.fill();
        x.strokeStyle = col; x.lineWidth = 6; x.beginPath(); x.arc(cx, cy, 186, 0, Math.PI * 2); x.stroke();
        x.textAlign = 'center';
        var tinta = D ? '#e9f1f8' : '#2e140e', et = etiquetaCorta(g);
        x.fillStyle = D ? '#38e6d4' : '#8f1d1d'; x.font = '700 30px ' + U.SANS;
        if ('letterSpacing' in x) x.letterSpacing = '6px';
        if (et || g.etiqueta) x.fillText(et || 'DIF', cx, cy - 104);
        else { x.save(); x.translate(cx, cy - 116); x.rotate(Math.PI / 4); x.fillRect(-9, -9, 18, 18); x.restore(); }
        if ('letterSpacing' in x) x.letterSpacing = '0px';
        var tam = 64; x.font = '700 ' + tam + 'px ' + U.SERIF;
        var lineas = U.envolver(x, g.titulo, 330);
        while ((lineas.length > 3 || (lineas.length === 3 && tam > 54) || lineas.some(function (l) { return x.measureText(l).width > 340; })) && tam > 30) { tam -= 3; x.font = '700 ' + tam + 'px ' + U.SERIF; lineas = U.envolver(x, g.titulo, 330); }
        var y0 = cy - (lineas.length - 1) * tam * 0.55 + tam * 0.3;
        x.fillStyle = tinta; lineas.forEach(function (l, k) { x.fillText(l, cx, y0 + k * tam * 1.1); });
        x.fillStyle = D ? '#9fb3c8' : '#7a5a40'; x.font = 'italic 400 34px ' + U.SERIF;
        x.fillText(g.nombres.length + (g.nombres.length === 1 ? ' persona' : ' personas'), cx, cy + 140);
      });
      /* el sol: celda 15 */
      var sx = 3 * C + C / 2, sy = 3 * C + C / 2;
      var gs = x.createRadialGradient(sx, sy - 40, 30, sx, sy, 250);
      gs.addColorStop(0, D ? '#5ff5e6' : '#fbefc4'); gs.addColorStop(0.6, D ? '#1fb3b0' : '#e2b04a'); gs.addColorStop(1, D ? '#0e5f6a' : '#a8732a');
      x.fillStyle = gs; x.beginPath(); x.arc(sx, sy, 250, 0, Math.PI * 2); x.fill();
      x.fillStyle = D ? '#06303a' : '#6b1a1e'; x.font = 'italic 600 96px ' + U.SERIF; x.textAlign = 'center';
      x.fillText('Gracias', sx, sy + 34);
      if (t) t.needsUpdate = true;
    }
    pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
  }

  /* el tapete de colores (como un sarape) con la frase alrededor */
  function texTapete(U, frase) {
    var S = 1024, cv = U.lienzo(S, S), x = cv.getContext('2d'), t = null, c = S / 2;
    function pintar() {
      var D = U.dig(), cols = D ? ['#38e6d4', '#d9b24c', '#5d7a9c', '#13305a'] : ['#826399', '#e2b04a', '#6b1a1e', '#b39bc0', '#8f1d1d', '#efe2c4'];
      x.clearRect(0, 0, S, S);
      function anillo(r0, r1, col) { x.fillStyle = col; x.beginPath(); x.arc(c, c, r1, 0, Math.PI * 2); x.arc(c, c, r0, 0, Math.PI * 2, true); x.fill(); }
      /* franjas de sarape (anillos finos de colores) */
      var rr = 508, k = 0;
      while (rr > 410) { var w = [14, 6, 10, 4][k % 4]; anillo(rr - w, rr, cols[k % cols.length]); rr -= w; k++; }
      anillo(318, 410, D ? '#0d1c38' : '#fbf3e0');                     /* banda clara para la frase */
      anillo(304, 318, cols[0]); anillo(296, 304, cols[1]);
      for (var j = 0; j < 36; j++) {                                     /* grecas de rombos */
        var a2 = j / 36 * Math.PI * 2; x.save(); x.translate(c + Math.cos(a2) * 262, c + Math.sin(a2) * 262); x.rotate(a2);
        x.fillStyle = cols[j % cols.length]; x.beginPath(); x.moveTo(-18, 0); x.lineTo(0, -16); x.lineTo(18, 0); x.lineTo(0, 16); x.closePath(); x.fill(); x.restore();
      }
      rr = 226; k = 2;
      while (rr > 140) { var w2 = [12, 5, 8][k % 3]; anillo(rr - w2, rr, cols[k % cols.length]); rr -= w2; k++; }
      var txt = (frase || 'Gracias por compartir su memoria').toUpperCase() + '   ·   ', rep = '';
      x.font = '700 40px ' + U.SERIF; while (x.measureText(rep + txt).width < Math.PI * 2 * 356 - 10) rep += txt;
      var ancho = x.measureText(rep).width, ang = -Math.PI / 2 - (ancho / 356) / 2;
      x.fillStyle = D ? '#e9f1f8' : '#6b1a1e'; x.textAlign = 'center';
      for (var i = 0; i < rep.length; i++) {
        var wl = x.measureText(rep[i]).width; ang += wl / 2 / 356;
        x.save(); x.translate(c + Math.cos(ang) * 356, c + Math.sin(ang) * 356); x.rotate(ang + Math.PI / 2); x.fillText(rep[i], 0, 14); x.restore();
        ang += wl / 2 / 356;
      }
      if (t) t.needsUpdate = true;
    }
    pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
  }
  /* ======================================================================
     PIEZAS
     ====================================================================== */
  var V3 = function (a, b, c) { return new THREE.Vector3(a, b, c); };

  /* una maceta de barro con flores de colores */
  function maceta(L, P, x, y, z, M, n) {
    var COL = ['#826399', '#8f1d1d', '#e2b04a', '#b39bc0', '#fbf3e0'];
    L.add(new THREE.CylinderGeometry(0.075 * M, 0.055 * M, 0.13 * M, 12), U_.mat4(x, y + 0.065 * M, z), '#ac6b47', P);
    L.add(new THREE.SphereGeometry(0.07 * M, 10, 6), U_.mat4(x, y + 0.14 * M, z, 0, 1, 0.55, 1), '#57765d', P);
    for (var i = 0; i < 5; i++) {
      var a = i / 5 * Math.PI * 2 + n;
      L.add(new THREE.SphereGeometry(0.03 * M, 8, 6), U_.mat4(x + Math.cos(a) * 0.045 * M, y + 0.19 * M + (i % 2) * 0.02 * M, z + Math.sin(a) * 0.045 * M), COL[(i + n) % COL.length], P);
    }
  }
  var U_ = null;
  /* un mueble de nombres hecho como las VITRINAS del museo: cuerpo de madera oscura, un campo rojo vino hundido
     con un marco de oro alrededor de cada ficha (crema, con los nombres), pilastras de madera con un filete de
     oro entre ficha y ficha, cornisa de madera con moldura dorada, una lámpara de latón sobre cada ficha y una
     maceta con flores frente a cada pilastra */
  function conjunto(U, solido, suave, G, cj, c, M) {
    U_ = U;
    var P = U.mat4(0, 0, cj.z, cj.ry), giro = cj.ry ? -1 : 1;     /* en el marco del conjunto: x = giro · x de la zona */
    var ps = cj.paneles.map(function (p) { return { p: p, x: p.x * giro, a: p.a }; }).sort(function (u, v) { return u.x - v.x; });
    var h = ps[0].p.h, bh = 0.26 * M, yb = bh + 0.1 * M;
    var madera = '#422721', vino = '#5b1b24', oro = '#dba847', laton = '#c6994c';   /* los de Museo3.glb */
    var x0 = ps[0].x - ps[0].a / 2 - c, x1 = ps[ps.length - 1].x + ps[ps.length - 1].a / 2 + c;
    var anchoT = x1 - x0, xm = (x0 + x1) / 2, alto = h + 0.2 * M;     /* el cuerpo, de yb − 0.1M a yb + h + 0.1M */
    /* zócalo de madera con su filete de oro */
    solido.add(new THREE.BoxGeometry(anchoT + 0.08 * M, bh, 0.52 * M), U.mat4(xm, bh / 2, 0), madera, P);
    suave.add(new THREE.BoxGeometry(anchoT + 0.1 * M, 0.03 * M, 0.54 * M), U.mat4(xm, bh, 0), oro, P);
    suave.add(new THREE.BoxGeometry(anchoT + 0.1 * M, 0.025 * M, 0.02 * M), U.mat4(xm, bh * 0.35, 0.265 * M), oro, P);
    /* el cuerpo de madera */
    solido.add(new THREE.BoxGeometry(anchoT, alto, 0.16 * M), U.mat4(xm, yb - 0.1 * M + alto / 2, -0.17 * M), madera, P);
    /* pilastras de madera (orillas y entre ficha y ficha) con un filete de oro */
    var cols = [x0 + c / 2];
    ps.forEach(function (q) { cols.push(q.x + q.a / 2 + c / 2); });
    cols.forEach(function (cx, i) {
      solido.add(new THREE.BoxGeometry(c * 0.8, alto, 0.12 * M), U.mat4(cx, yb - 0.1 * M + alto / 2, -0.06 * M), madera, P);
      suave.add(new THREE.BoxGeometry(0.025 * M, alto * 0.86, 0.01 * M), U.mat4(cx, yb - 0.1 * M + alto / 2, 0.005 * M), oro, P);
      suave.add(new THREE.BoxGeometry(c * 0.9, 0.05 * M, 0.15 * M), U.mat4(cx, yb - 0.1 * M + alto - 0.03 * M, -0.05 * M), oro, P);   /* capitel */
      maceta(suave, P, cx, bh + 0.015 * M, 0.15 * M, M, i);
    });
    /* cornisa de madera con moldura dorada */
    var yc = yb + h + 0.1 * M;
    solido.add(new THREE.BoxGeometry(anchoT + 0.16 * M, 0.11 * M, 0.34 * M), U.mat4(xm, yc + 0.055 * M, -0.1 * M), madera, P);
    suave.add(new THREE.BoxGeometry(anchoT + 0.12 * M, 0.035 * M, 0.3 * M), U.mat4(xm, yc - 0.015 * M, -0.09 * M), oro, P);
    suave.add(new THREE.BoxGeometry(anchoT + 0.2 * M, 0.03 * M, 0.38 * M), U.mat4(xm, yc + 0.125 * M, -0.1 * M), oro, P);
    ps.forEach(function (q) {
      var x = q.x, a = q.a, f = 0.05 * M;
      /* el campo rojo vino, hundido */
      suave.add(new THREE.BoxGeometry(a + 0.18 * M, h + 0.16 * M, 0.02 * M), U.mat4(x, yb + h / 2, -0.085 * M), vino, P);
      /* el marco de oro de la ficha */
      suave.add(new THREE.BoxGeometry(a + 2 * f, f, 0.04 * M), U.mat4(x, yb - f / 2, -0.06 * M), oro, P);
      suave.add(new THREE.BoxGeometry(a + 2 * f, f, 0.04 * M), U.mat4(x, yb + h + f / 2, -0.06 * M), oro, P);
      [-1, 1].forEach(function (s2) { suave.add(new THREE.BoxGeometry(f, h, 0.04 * M), U.mat4(x + s2 * (a / 2 + f / 2), yb + h / 2, -0.06 * M), oro, P); });
      /* la lámpara de latón sobre la ficha (como en los cuadros del museo) */
      suave.add(new THREE.BoxGeometry(Math.min(a * 0.55, 1.2 * M), 0.04 * M, 0.06 * M), U.mat4(x, yc - 0.06 * M, 0.11 * M), laton, P);
      [-1, 1].forEach(function (s3) { suave.add(new THREE.BoxGeometry(0.015 * M, 0.015 * M, 0.2 * M), U.mat4(x + s3 * Math.min(a * 0.2, 0.4 * M), yc - 0.05 * M, 0.0), laton, P); });
      /* la ficha con los nombres */
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(a, h), new THREE.MeshBasicMaterial({ map: q.p.mapa }));
      pl.matrixAutoUpdate = false; pl.matrix.copy(P.clone().multiply(U.mat4(x, yb + h / 2, -0.066 * M)));
      pl.name = 'nocol-nombres-panel'; G.add(pl);
    });
  }

  /* el árbol de la vida (de frente hacia +z en su propio grupo) */
  function arbol(U, base, ramas, medL, G, M, gr) {
    var k = M / 2 * 0.92;                                  /* medido para M = 2: la punta queda bajo la viga del centro */
    function p(x, y) { return V3(x * k, y * k, 0); }
    function curva(pts) { return new THREE.CatmullRomCurve3(pts.map(function (q) { return p(q[0], q[1]); })); }
    var COL = ['#826399', '#8f1d1d', '#e2b04a', '#b39bc0', '#a8432a', '#6b1a1e'];
    /* base de barro y montículo */
    base.add(new THREE.CylinderGeometry(0.6 * k, 0.85 * k, 0.5 * k, 24), U.mat4(0, 0.25 * k, 0), '#ac6b47');
    base.add(new THREE.TorusGeometry(0.72 * k, 0.04 * k, 6, 28), U.mat4(0, 0.3 * k, 0, 0, 1, 1, 1, Math.PI / 2), '#e2b04a');
    base.add(new THREE.SphereGeometry(0.6 * k, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), U.mat4(0, 0.5 * k, 0, 0, 1, 0.55, 1), '#57765d');
    var tronco = curva([[0, 0.5], [0.06, 1.3], [-0.06, 2.2], [0.02, 3.2], [0, 4.3], [0, 5.2]]);
    base.add(new THREE.TubeGeometry(tronco, 40, 0.11 * k, 10, false), new THREE.Matrix4(), '#4a2418');
    var arcos = [];
    [-1, 1].forEach(function (s) {
      arcos.push({ c: curva([[0, 2.2], [s * 1.3, 2.25], [s * 2.25, 2.9], [s * 2.45, 3.9], [s * 2.05, 4.85], [s * 1.2, 5.35], [s * 0.3, 5.25]]), r: 0.075, col: COL[s > 0 ? 0 : 1] });
      arcos.push({ c: curva([[0, 3.0], [s * 0.9, 3.15], [s * 1.45, 3.7], [s * 1.3, 4.35], [s * 0.7, 4.6]]), r: 0.06, col: COL[s > 0 ? 2 : 3] });
      arcos.push({ c: curva([[0, 1.6], [s * 0.8, 1.5], [s * 1.6, 1.7], [s * 2.15, 2.15]]), r: 0.06, col: COL[s > 0 ? 4 : 5] });
    });
    arcos.forEach(function (a) { ramas.add(new THREE.TubeGeometry(a.c, 48, a.r * k, 8, false), new THREE.Matrix4(), a.col); });
    /* los medallones: el primero al centro (en el tronco), los demás por pares en las ramas */
    /* el primero (la colaboración de investigación) al centro del tronco, al frente; los demás en las ramas */
    var lugaresM = [[0, 3.72], [1.5, 2.55], [-1.5, 2.55], [2.42, 3.55], [-2.42, 3.55], [1.2, 3.95], [-1.2, 3.95], [2.25, 4.6], [-2.25, 4.6], [1.45, 5.18], [-1.45, 5.18], [0.75, 2.75], [-0.75, 2.75], [0.62, 4.85], [-0.62, 4.85]];
    var zM = 0.13 * k;                                      /* delante del tronco, de las ramas y de las flores */
    var rM = 0.36 * k, usados = [];
    gr.slice(0, 15).forEach(function (g, i) {
      var q = lugaresM[i], cx = q[0] * k, cy = q[1] * k, col = COL[i % COL.length];
      /* el medallón es una ficha gruesa: se ve por delante y por detrás (los dos con el nombre) */
      ramas.add(new THREE.CylinderGeometry(rM * 1.08, rM * 1.08, 2 * zM, 28), U.mat4(cx, cy, 0, 0, 1, 1, 1, Math.PI / 2), col);
      [-1, 1].forEach(function (lado) { ramas.add(new THREE.TorusGeometry(rM * 1.08, 0.03 * k, 6, 28), U.mat4(cx, cy, lado * zM), '#e2b04a'); });
      var cg = new THREE.CircleGeometry(rM, 32), uv = cg.attributes.uv, u0 = (i % 4) / 4, v0 = 1 - (Math.floor(i / 4) + 1) / 4;
      for (var j = 0; j < uv.count; j++) uv.setXY(j, u0 + uv.getX(j) / 4, v0 + uv.getY(j) / 4);
      medL.add(cg, U.mat4(cx, cy, zM + 0.006 * k), '#ffffff');
      medL.add(cg, U.mat4(cx, cy, -zM - 0.006 * k, Math.PI), '#ffffff');
      usados.push([cx, cy]);
    });
    /* el sol de arriba con «Gracias» */
    var sy = 5.55 * k, rs = 0.46 * k;
    var sg = new THREE.CircleGeometry(rs, 40), suv = sg.attributes.uv;
    for (var j2 = 0; j2 < suv.count; j2++) suv.setXY(j2, 0.75 + suv.getX(j2) / 4, suv.getY(j2) / 4);
    medL.add(sg, U.mat4(0, sy, 0.08 * k), '#ffffff');
    medL.add(sg, U.mat4(0, sy, -0.02 * k, Math.PI), '#ffffff');
    ramas.add(new THREE.CylinderGeometry(rs * 1.04, rs * 1.04, 0.08 * k, 32), U.mat4(0, sy, 0.03 * k, 0, 1, 1, 1, Math.PI / 2), '#c99434');
    for (var rr = 0; rr < 16; rr++) {
      var an = rr / 16 * Math.PI * 2, lr = (rr % 2 ? 0.16 : 0.24) * k;
      ramas.add(new THREE.ConeGeometry(0.07 * k, lr, 6), U.mat4(Math.cos(an) * (rs + lr / 2), sy + Math.sin(an) * (rs + lr / 2), 0.03 * k, 0, 1, 1, 1, 0, an - Math.PI / 2), rr % 2 ? '#c99434' : '#e2b04a');
    }
    usados.push([0, sy]);
    /* flores y hojas a lo largo de las ramas (donde no hay medallón) */
    var nf = 0;
    arcos.concat([{ c: tronco }]).forEach(function (a, ia) {
      for (var t = 0.1; t <= 1.0001; t += 0.11) {
        var q = a.c.getPoint(t), lejos = usados.every(function (u) { return Math.hypot(u[0] - q.x, u[1] - q.y) > rM * 1.45; });
        if (!lejos) continue;
        if ((Math.round(t * 100) + ia) % 2) {               /* flor de cinco pétalos */
          var cp = COL[(nf++) % COL.length], rp = 0.11 * k;
          for (var pp = 0; pp < 5; pp++) { var ap = pp / 5 * Math.PI * 2; ramas.add(new THREE.SphereGeometry(rp, 8, 6), U.mat4(q.x + Math.cos(ap) * rp, q.y + Math.sin(ap) * rp, 0.06 * k, 0, 1, 1, 0.45), cp); }
          ramas.add(new THREE.SphereGeometry(rp * 0.6, 8, 6), U.mat4(q.x, q.y, 0.1 * k, 0, 1, 1, 0.6), '#e2b04a');
        } else {                                             /* par de hojas */
          var tg = a.c.getTangent(t), ang = Math.atan2(tg.y, tg.x);
          [-1, 1].forEach(function (s) { ramas.add(new THREE.SphereGeometry(0.1 * k, 8, 6), U.mat4(q.x - Math.sin(ang) * s * 0.11 * k, q.y + Math.cos(ang) * s * 0.11 * k, 0.02 * k, 0, 1.9, 0.75, 0.35, 0, ang + s * 0.6), '#57765d'); });
        }
      }
    });
    /* dos palomas junto al sol */
    [-1, 1].forEach(function (s) {
      var bx = s * 1.0 * k, by = 5.75 * k;
      ramas.add(new THREE.SphereGeometry(0.14 * k, 10, 8), U.mat4(bx, by, 0.1 * k, 0, 1.25, 0.8, 0.8), '#fbf7ee');
      ramas.add(new THREE.SphereGeometry(0.08 * k, 10, 8), U.mat4(bx + s * 0.16 * k, by + 0.1 * k, 0.1 * k), '#fbf7ee');
      ramas.add(new THREE.ConeGeometry(0.025 * k, 0.07 * k, 6), U.mat4(bx + s * 0.26 * k, by + 0.1 * k, 0.1 * k, 0, 1, 1, 1, 0, -s * Math.PI / 2), '#e2b04a');
      ramas.add(new THREE.BoxGeometry(0.22 * k, 0.03 * k, 0.12 * k), U.mat4(bx - s * 0.03 * k, by + 0.1 * k, 0.1 * k, 0, 1, 1, 1, 0, s * 0.5), '#ece4d4');
      ramas.add(new THREE.ConeGeometry(0.07 * k, 0.18 * k, 6), U.mat4(bx - s * 0.2 * k, by - 0.02 * k, 0.1 * k, 0, 1, 0.5, 1, 0, s * Math.PI / 2), '#ece4d4');
    });
    /* macetitas con flores al final de las ramas de abajo y alrededor de la base */
    [[2.15, 2.15, 0], [-2.15, 2.15, 0], [0.5, 0.55, 0.4], [-0.5, 0.55, 0.4], [0.5, 0.55, -0.4], [-0.5, 0.55, -0.4]].forEach(function (v, i) {
      maceta(ramas, new THREE.Matrix4(), v[0] * k, v[1] * k, v[2] * k, 2 * k, i);
    });
  }

  /* ======================================================================
     ARMAR
     ====================================================================== */
  var piezas = null;
  function armar(modeloEl, escena) {
    var d = conf(); if (!d) return;
    var U = S3D.Despedida && S3D.Despedida.util; if (!U) { hecho = true; return; }
    var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
    F = marco(d);
    var M = F.M, q = lugares(F, d);
    var mallas = []; o3.traverse(function (o) { if (o.isMesh) mallas.push(o); });
    var rc = new THREE.Raycaster(), cen = aMundo(F, 0, F.D * 0.5);
    rc.set(V3(cen.x, 40, cen.z), V3(0, -1, 0)); rc.far = 80;
    var y0 = null; rc.intersectObjects(mallas, false).forEach(function (h) { if (h.point.y < 3 && (y0 == null || h.point.y > y0)) y0 = h.point.y; });
    if (y0 == null) y0 = 0.23;
    function techoEn(x, z) {
      var p = aMundo(F, x, z); rc.set(V3(p.x, y0 + 0.5, p.z), V3(0, 1, 0)); rc.far = 30;
      var h = rc.intersectObjects(mallas, false); return h.length ? h[0].point.y - y0 : 6;
    }

    /* los pendones del modelo que quedarían detrás de un retablo se recogen (no se asoman por los lados) */
    mallas.forEach(function (o) {
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      if (!mats.some(function (m) { return m && /pend[oó]n/i.test(m.name || ''); })) return;
      var g = o.geometry, pa = g && g.attributes.position; if (!pa) return;
      var idx = g.index, nT = idx ? idx.count / 3 : pa.count / 3, v = new THREE.Vector3(), cambio = false;
      function iv(k) { return idx ? idx.getX(k) : k; }
      for (var tI = 0; tI < nT; tI++) {
        var cx = 0, cz = 0;
        for (var c = 0; c < 3; c++) { v.fromBufferAttribute(pa, iv(tI * 3 + c)).applyMatrix4(o.matrixWorld); cx += v.x / 3; cz += v.z / 3; }
        var ex = cx - F.ax, ez = cz - F.az, lx = ex * F.tx + ez * F.tz, lz = ex * F.fx + ez * F.fz;
        var tapa = Math.abs(lx) < medio(F, lz) - 0.3 && q.retablos.some(function (rr) { var zm = rr.ry ? F.D : 0; return Math.abs(lz - zm) < 0.7 && Math.abs(lx - rr.x) < rr.a / 2 + 0.7; });
        if (!tapa) continue;
        if (idx) { var a0 = idx.getX(tI * 3); idx.setX(tI * 3 + 1, a0); idx.setX(tI * 3 + 2, a0); }
        else { var p0 = tI * 3; for (var c2 = 1; c2 < 3; c2++) pa.setXYZ(p0 + c2, pa.getX(p0), pa.getY(p0), pa.getZ(p0)); }
        cambio = true;
      }
      if (cambio) { if (idx) idx.needsUpdate = true; else pa.needsUpdate = true; }
    });

    raiz = document.createElement('a-entity');
    raiz.id = 'muro-de-los-nombres';
    raiz.setAttribute('colisionable', 'excluir: nocol, sincol');
    raiz.__muroTick = tick;
    raiz.setAttribute('muro-nombres-vive', '');
    escena.appendChild(raiz);
    var G = new THREE.Group(); G.name = 'muro-nombres';
    G.matrixAutoUpdate = false;
    G.matrix.makeBasis(V3(F.tx, 0, F.tz), V3(0, 1, 0), V3(F.fx, 0, F.fz)).setPosition(F.ax, y0, F.az);

    var matV = new THREE.MeshLambertMaterial({ vertexColors: true }); U.tinte('muebles', matV);
    var solido = new U.Lote(), suave = new U.Lote(), llamas = [];
    var matLuz = new THREE.MeshBasicMaterial({ map: U.texLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 });
    U.tinte('luces', matLuz);
    var luces = [];
    function luz(x, z, s) { var l = new THREE.Mesh(new THREE.PlaneGeometry(s, s), matLuz); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.05, z); l.name = 'nocol-nombres-luz'; G.add(l); luces.push(l); }

    /* 1) RETABLOS */
    q.retablos.forEach(function (r) {
      var techo = techoEn(r.x, r.z + (r.ry ? 0.3 : -0.3)), maxH = techo - 0.3 - (0.36 * M + 0.3 * M);
      r.h = Math.max(1.4 * M, Math.min(r.tipo === 'grupos' ? 1.9 * M : r.a * 1.12, 1.9 * M, maxH));
    });
    q.conjuntos.forEach(function (cj) { var hm = Math.min.apply(null, cj.paneles.map(function (p) { return p.h; })); cj.paneles.forEach(function (p) { p.h = hm; }); });
    /* la letra de los retablos del muro de afuera: casi del mismo tamaño en todos */
    var fMin = 99;
    q.retablos.forEach(function (r) { if (r.tipo !== 'grupos') return; r.soloMedir = true; fMin = Math.min(fMin, texRetablo(U, r, d, q.R)); r.soloMedir = false; });
    q.retablos.forEach(function (r) {
      if (r.tipo === 'grupos' && fMin < 99) r.fMax = Math.round(fMin * 1.2);
      r.mapa = texRetablo(U, r, d, q.R);
      luz(r.x, r.z + (r.ry ? -1 : 1) * 0.9 * M, r.a * 1.15);
    });
    q.conjuntos.forEach(function (cj) { conjunto(U, solido, suave, G, cj, q.col, M); });

    /* 2) ÁRBOL DE LA VIDA con un medallón por comunidad */
    var AG = new THREE.Group(); AG.name = 'nombres-arbol-grupo';
    AG.position.set(q.arbol.x, 0, q.arbol.z); AG.rotation.y = Math.PI;      /* de frente al paso */
    var baseL = new U.Lote(), ramasL = new U.Lote(), medL = new U.Lote();
    U_ = U;
    arbol(U, baseL, ramasL, medL, AG, M, q.R.todos);
    AG.add(baseL.malla(matV, 'nombres-arbol-tronco'));
    AG.add(ramasL.malla(matV, 'nocol-nombres-arbol'));
    var matMed = new THREE.MeshBasicMaterial({ map: texMedallones(U, q.R.todos), transparent: true, alphaTest: 0.05, side: THREE.FrontSide });
    AG.add(medL.malla(matMed, 'nocol-nombres-medallones'));
    G.add(AG);
    luz(q.arbol.x, q.arbol.z - 0.6, 3.4 * M / 2);

    /* 3) TAPETE DE FLORES al pie del árbol */
    var rT = Math.min(2.05 * M / 2 * 1.0, q.arbol.z - q.paso.hasta + 0.35);
    var tap = new THREE.Mesh(new THREE.PlaneGeometry(rT * 2, rT * 2), new THREE.MeshLambertMaterial({ map: texTapete(U, limpio(d.titulo)), transparent: true, alphaTest: 0.1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
    tap.rotation.x = -Math.PI / 2; tap.rotation.z = Math.PI; tap.position.set(q.arbol.x, 0.03, q.arbol.z); tap.name = 'nocol-nombres-tapete'; G.add(tap);

    /* 4) CONFETI de papel de colores que cae despacio (alrededor del árbol y frente al muro de afuera) */
    var NP = 120, petalos = [], colP = [0x826399, 0x8f1d1d, 0xe2b04a, 0xb39bc0, 0xa8432a, 0xfbf3e0];
    var gP = new THREE.PlaneGeometry(0.075 * M / 2, 0.055 * M / 2);
    var matP = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
    var inst = new THREE.InstancedMesh(gP, matP, NP); inst.name = 'nocol-nombres-petalos';
    var cc = new THREE.Color(), techoP = Math.min(5.6, techoEn(0, q.arbol.z) - 0.4);
    function nuevoPetalo(o, arriba) {
      var cercaArbol = Math.random() < 0.55;
      o.x = cercaArbol ? q.arbol.x + (Math.random() - 0.5) * 5.2 : (Math.random() - 0.5) * 2 * (medio(F, F.D - 1) - 1);
      o.z = cercaArbol ? q.arbol.z + (Math.random() - 0.6) * 3.4 : F.D - 0.8 - Math.random() * 2.6;
      o.y = arriba ? techoP - Math.random() * 0.6 : Math.random() * techoP;
      o.v = 0.25 + Math.random() * 0.25; o.f = Math.random() * 6.28; o.g = 0.6 + Math.random() * 1.2;
    }
    for (var i = 0; i < NP; i++) { var o = {}; nuevoPetalo(o, false); petalos.push(o); inst.setColorAt(i, cc.setHex(colP[i % colP.length])); }
    inst.frustumCulled = false; G.add(inst);

    /* 5) LUCIÉRNAGAS */
    var NL = 64, gL = new THREE.BufferGeometry(), posL = new Float32Array(NL * 3), colL = new Float32Array(NL * 3), lucis = [];
    for (var j = 0; j < NL; j++) {
      var enArbol = j < 34, lz = enArbol ? q.arbol.z + (Math.random() - 0.5) * 3 : (j % 2 ? F.D - 1.0 - Math.random() * 2.2 : 0.9 + Math.random() * 2.2);
      var lx = enArbol ? q.arbol.x + (Math.random() - 0.5) * 6 : (Math.random() - 0.5) * 2 * (medio(F, lz) - 1.2);
      lucis.push({ x: lx, y: 1.0 + Math.random() * 4.2, z: lz, a: 0.25 + Math.random() * 0.35, f: Math.random() * 6.28, w: 0.3 + Math.random() * 0.5 });
    }
    gL.setAttribute('position', new THREE.BufferAttribute(posL, 3)); gL.setAttribute('color', new THREE.BufferAttribute(colL, 3));
    var cvG = U.lienzo(64, 64), xg = cvG.getContext('2d'), rg = xg.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, 'rgba(255,255,230,1)'); rg.addColorStop(0.25, 'rgba(255,230,140,.8)'); rg.addColorStop(1, 'rgba(255,200,90,0)');
    xg.fillStyle = rg; xg.fillRect(0, 0, 64, 64);
    var matL = new THREE.PointsMaterial({ size: 0.16 * M / 2, map: U.texDe(cvG), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true });
    U.tinte('luces', matL);
    var puntos = new THREE.Points(gL, matL); puntos.name = 'nocol-nombres-luciernagas'; puntos.frustumCulled = false; G.add(puntos);

    G.add(solido.malla(matV, 'nombres-retablos'));
    G.add(suave.malla(matV, 'nocol-nombres-adornos'));
    raiz.setObject3D('mesh', G);
    G.updateMatrixWorld(true);
    /* "Quitar adornos": se van el confeti, las lucecitas, el tapete y las manchas de luz */
    U.adorno(inst); U.adorno(puntos); U.adorno(tap); luces.forEach(function (l) { U.adorno(l); });
    var paneles = [], blancos = [];
    G.traverse(function (o) { if (o.name === 'nocol-nombres-panel') paneles.push(o); if (o.name === 'nocol-nombres-panel' || o.name === 'nombres-retablos') blancos.push(o); });
    piezas = { petalos: petalos, inst: inst, nuevo: nuevoPetalo, lucis: lucis, puntos: puntos, llamas: llamas, techo: techoP, U: U, paneles: paneles, blancos: blancos, dentro: false };
    enlazar();
    colocar(0, true);
    U.aplicarModo();
    hecho = true;
  }

  /* ---------- vida: solo si estás en la zona ---------- */
  var mt = new THREE.Matrix4(), qt = new THREE.Quaternion(), et = new THREE.Euler(), vs = new THREE.Vector3(1, 1, 1), vp = new THREE.Vector3();
  function colocar(sg, quieto) {
    var p = piezas; if (!p) return;
    p.petalos.forEach(function (o, i) {
      var y = quieto ? 0.02 + (i % 7) * 0.002 : o.y, x = o.x + (quieto ? 0 : Math.sin(sg * o.g + o.f) * 0.25), z = o.z + (quieto ? 0 : Math.cos(sg * o.g * 0.8 + o.f) * 0.2);
      et.set(quieto ? -Math.PI / 2 : sg * o.g + o.f, quieto ? o.f : sg * 0.7 + o.f, 0); qt.setFromEuler(et);
      mt.compose(vp.set(x, y, z), qt, vs); p.inst.setMatrixAt(i, mt);
    });
    p.inst.instanceMatrix.needsUpdate = true;
    var pos = p.puntos.geometry.attributes.position, col = p.puntos.geometry.attributes.color;
    p.lucis.forEach(function (l, i) {
      pos.setXYZ(i, l.x + Math.sin(sg * l.w + l.f) * l.a * 2, l.y + Math.sin(sg * l.w * 1.3 + l.f * 2) * l.a, l.z + Math.cos(sg * l.w * 0.9 + l.f) * l.a * 2);
      var b = quieto ? 0.8 : 0.35 + 0.65 * Math.max(0, Math.sin(sg * (1.1 + l.w) + l.f * 3));
      col.setXYZ(i, b, b * 0.92, b * 0.6);
    });
    pos.needsUpdate = true; col.needsUpdate = true;
    p.llamas.forEach(function (l) { var s = quieto ? 1 : 0.85 + 0.15 * Math.sin(sg * 9 + l.f) + 0.08 * Math.sin(sg * 23 + l.f * 2); l.s.scale.y = l.b * s; });
  }
  var P = new THREE.Vector3(), quietoAntes = null;
  function tick(t) {
    if (!hecho || !F || !piezas) return;
    if (t - ultT < 33) return;
    var dt = Math.min(0.1, (t - ultT) / 1000); ultT = t;
    var j = document.getElementById('player'); if (!j) return;
    j.object3D.getWorldPosition(P);
    var dx = P.x - F.ax, dz = P.z - F.az, z = dx * F.fx + dz * F.fz, x = dx * F.tx + dz * F.tz;
    var dentro = z > -0.3 && z < F.D + 0.3 && Math.abs(x) < medio(F, z) + 0.3;
    var cerca = z > -6 && z < F.D + 4 && Math.abs(x) < medio(F, z) + 8;
    piezas.dentro = dentro;
    if (dentro && !avisado) {
      avisado = true;
      var d = conf(), tot = 0; grupos(d).forEach(function (g) { tot += g.nombres.length; });
      var tactil = window.matchMedia && matchMedia('(pointer: coarse)').matches;
      try { S3D.mostrarAviso((limpio(d.titulo) || 'El muro de los nombres') + ': ' + tot + ' personas hicieron posible esta sala. ' + (tactil ? 'Toca' : 'Haz clic en') + ' un retablo para ver todos los nombres.', 7000); } catch (e) {}
    }
    if (!dentro) apuntar(false);
    else if (t - (tick.ap || 0) > 150) { tick.ap = t; apuntar(!ocupado() && retabloEn(0, 0, true)); }
    var quieto = piezas.U.quieto();
    if (!cerca) return;
    if (quieto) { if (quietoAntes !== true) colocar(0, true); quietoAntes = true; return; }
    quietoAntes = false;
    piezas.petalos.forEach(function (o) { o.y -= o.v * dt * 1.6; if (o.y < 0.03) piezas.nuevo(o, true); });
    colocar(t / 1000, false);
  }

  /* ---------- tocar un retablo abre los créditos de la sala (con todas las comunidades) ---------- */
  var rcClic = new THREE.Raycaster(), ndc = new THREE.Vector2(), apuntado = false;
  function retabloEn(nx, ny, sinParedes) {
    if (!piezas || !piezas.blancos.length) return false;
    var esc = document.querySelector('a-scene'), cam = esc && esc.camera; if (!cam) return false;
    rcClic.setFromCamera(ndc.set(nx, ny), cam); rcClic.far = 9 * F.M / 2;
    var h = rcClic.intersectObjects(piezas.blancos, false);
    if (!h.length) return false;
    /* que no haya una pared del museo en medio */
    var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
    if (o3 && !sinParedes) { rcClic.far = h[0].distance; var pared = rcClic.intersectObject(o3, true); if (pared.length && pared[0].distance < h[0].distance - 0.05) return false; }
    return true;
  }
  function abrirNombres() {
    var Esc = S3D.Escena || window.Escena; if (Esc && Esc.creditos) Esc.creditos();
  }
  function ocupado() { return !hecho || !piezas || (Museo && (Museo.abierto || Museo.hover)) || document.querySelector('.cr'); }
  function alClic(e) {
    if (ocupado() || !piezas.dentro) return;
    /* en escritorio el primer clic solo captura el mouse (como con las obras): se abre con la mira */
    if (!document.pointerLockElement || performance.now() - (Museo.ultimoBloqueo || 0) < 450) return;
    if (retabloEn(0, 0)) abrirNombres();
  }
  var toque = null;
  function enlazar() {
    var esc = document.querySelector('a-scene'), cv = esc && esc.canvas;
    if (!cv) { setTimeout(enlazar, 600); return; }
    cv.addEventListener('click', alClic);
    cv.addEventListener('touchstart', function (e) { toque = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null; }, { passive: true });
    cv.addEventListener('touchend', function (e) {
      if (!toque || ocupado() || !piezas.dentro) { toque = null; return; }
      var t = e.changedTouches[0], dx = t.clientX - toque.x, dy = t.clientY - toque.y, rapido = performance.now() - toque.t < 350; toque = null;
      if (!rapido || dx * dx + dy * dy > 144) return;
      var rect = cv.getBoundingClientRect();
      if (retabloEn(((t.clientX - rect.left) / rect.width) * 2 - 1, -((t.clientY - rect.top) / rect.height) * 2 + 1)) abrirNombres();
    }, { passive: true });
    window.addEventListener('keydown', function (e) {
      if ((e.key === 'e' || e.key === 'E' || e.key === 'Enter') && !ocupado() && piezas.dentro && apuntado && !/input|textarea|select|button/i.test((e.target && e.target.tagName) || '')) abrirNombres();
    });
  }
  /* al apuntarle a un retablo con la mira, sus nombres se iluminan un poco */
  function apuntar(si) {
    if (si === apuntado || !piezas) return; apuntado = si;
    piezas.paneles.forEach(function (pl) { pl.material.color.setScalar(si ? 1.18 : 1); });
  }

  /* ---------- arranque: cuando el modelo y la sala están listos ---------- */
  function intentar() {
    if (hecho) return;
    if (!conf()) { if (++intentos < 120) setTimeout(intentar, 500); return; }
    var m = document.getElementById('museo-modelo'), e = m && m.sceneEl;
    if (!m || !e || !m.getObject3D('mesh') || !document.getElementById('player') || !(S3D.Despedida && S3D.Despedida.util)) { if (++intentos < 240) setTimeout(intentar, 500); return; }
    try { armar(m, e); } catch (er) { console.warn('[Muro de los nombres] No se pudo armar:', er); hecho = true; }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

  S3D.MuroNombres = { zonas: zonas, marco: function () { return F; },
    _prueba: { texRetablo: texRetablo, texMedallones: texMedallones, texTapete: texTapete, lugares: lugares, marco: marco, conf: conf } };
  /* sus zonas se suman a las de la sala de bienvenida (las leen la recepción, la vida de la sala y las bancas) */
  if (S3D.Bienvenida && S3D.Bienvenida.zonas) {
    var zonasB = S3D.Bienvenida.zonas;
    S3D.Bienvenida.zonas = function () { return (zonasB() || []).concat(zonas()); };
  } else {
    S3D.Bienvenida = S3D.Bienvenida || {};
    S3D.Bienvenida.zonas = zonas;
  }
});