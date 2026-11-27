/* obras/placas-creditos-y-nombre.js
   SECCIONES SIN PERSONAJE Y PLACA DE CRÉDITOS (data.js: "nombre", "descripcion"…
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 8996–9297).
   Comparte con otros archivos: nombreEvento, participantesSala, placaDeCreditos, placaDeNombre, mapaBloques, bloqueDe, seccionesDeBloque, nombreDeBloque, textoBloque, seccionDeFicha, navegar, abrirZoom, cerrarZoom, pausarRender.
   Usa de otros archivos: datosMuseo, limpiarTexto, urlLigera, esPersonaje, numeroSala, mostrarObra, FUENTES, Museo.
   Se leen siempre al día desde S3D: MODO, DOM, cacheBloques.
*/
SalaPartes.parte('obras/placas-creditos-y-nombre', function* (S3D) {
  'use strict';
  /* si un renglón no cabe en «max» píxeles, la letra se achica lo justo (ya son dos fundaciones) */
  function caber(c, txt, max) {
    for (var k = 0; k < 3; k++) { var w = c.measureText(txt).width; if (w <= max) return; c.font = c.font.replace(/(\d+(\.\d+)?)px/, function (m, n) { return (parseFloat(n) * max / w * 0.98).toFixed(1) + 'px'; }); }
  }
  S3D.nombreEvento = nombreEvento; S3D.participantesSala = participantesSala,
      S3D.placaDeCreditos = placaDeCreditos; S3D.placaDeNombre = placaDeNombre,
      S3D.mapaBloques = mapaBloques; S3D.bloqueDe = bloqueDe; S3D.seccionesDeBloque = seccionesDeBloque,
      S3D.nombreDeBloque = nombreDeBloque; S3D.textoBloque = textoBloque,
      S3D.seccionDeFicha = seccionDeFicha; S3D.navegar = navegar; S3D.abrirZoom = abrirZoom,
      S3D.cerrarZoom = cerrarZoom; S3D.pausarRender = pausarRender;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var datosMuseo = S3D.datosMuseo, limpiarTexto = S3D.limpiarTexto, urlLigera = S3D.urlLigera,
      esPersonaje = S3D.esPersonaje, numeroSala = S3D.numeroSala, mostrarObra = S3D.mostrarObra;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var FUENTES = S3D.FUENTES, Museo = S3D.Museo;

  /* ======================================================================
     SECCIONES SIN PERSONAJE Y PLACA DE CRÉDITOS (data.js: "nombre", "descripcion",
     "participantes" en una sección)
     - nombreEvento(s): nombre de una sección que no tiene personaje (p. ej. "La Espiga");
       se usa en letreros, plano y rótulo cuando no hay referente.
     - placaDeCreditos(sala): si una sección trae "participantes", se cuelga en el lugar del
       personaje de esa sección una cédula grande de museo con los nombres y lo que hizo
       cada persona (se dibuja aquí mismo, sin archivos). Al abrirla, la ficha muestra la
       lista completa. Los mismos nombres salen en los créditos del final.
     ====================================================================== */
  function nombreEvento(s) {
    var i = Museo.sala && Museo.sala.infoSecciones && Museo.sala.infoSecciones[s];
    return i ? limpiarTexto(i.nombre) : '';
  }
  function participantesSala() {
    var l = Museo.sala && Museo.sala.participantes;
    return Array.isArray(l) ? l.filter(function (q) { return q && limpiarTexto(q.nombre); }) : [];
  }
  function placaDeCreditos(sala) {
    var n = +sala.seccionCreditos || 0;
    if (!n) return null;
    var info = (sala.infoSecciones || {})[n] || {}, gente = (Array.isArray(sala.participantes) ? sala.participantes : []).filter(function (q) { return q && limpiarTexto(q.nombre); });
    var titulo = limpiarTexto(info.nombre) || 'Personas participantes', intro = limpiarTexto(info.descripcion);
    /* las celebraciones de la sala (las otras secciones con nombre) van al pie */
    var eventos = Object.keys(sala.infoSecciones || {}).filter(function (k) { return +k !== n; }).sort(function (a, b) { return a - b; })
      .map(function (k) { return limpiarTexto(sala.infoSecciones[k].nombre); }).filter(Boolean);
    var dig = S3D.MODO === 'digital';
    var C = dig ? { f1: '#0e1830', f2: '#060b16', tinta: '#e9f1f8', suave: '#9fb3c8', acento: '#38e6d4', oro: '#d9b24c', borde: 'rgba(56,230,212,0.75)' }
                : { f1: '#f6edd5', f2: '#e6d4a8', tinta: '#2c2013', suave: '#6b5539', acento: '#a9762f', oro: '#c9932f', borde: 'rgba(169,118,47,0.9)' };
    var W = 1200, H = 1560, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), serif = FUENTES.serif, sans = FUENTES.sans;
    /* papel / panel */
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.f1); g.addColorStop(1, C.f2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!dig) {                                            /* fibra del papel */
      for (var p = 0; p < 2600; p++) { c.fillStyle = 'rgba(90,60,20,' + (0.02 + Math.random() * 0.05) + ')'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    } else {
      c.fillStyle = 'rgba(56,230,212,0.05)'; for (var yl = 0; yl < H; yl += 6) c.fillRect(0, yl, W, 2);
    }
    c.strokeStyle = C.borde; c.lineWidth = 6; c.strokeRect(38, 38, W - 76, H - 76);
    c.lineWidth = 2; c.strokeRect(56, 56, W - 112, H - 112);
    [[56, 56], [W - 56, 56], [56, H - 56], [W - 56, H - 56]].forEach(function (q) {   /* esquinas */
      c.fillStyle = C.oro; c.save(); c.translate(q[0], q[1]); c.rotate(Math.PI / 4); c.fillRect(-11, -11, 22, 22); c.restore();
    });
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    function espaciado(px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }
    function envolver(texto, ancho, maxL) {
      var pal = String(texto).split(' '), l = [], act = '';
      pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > ancho && act) { l.push(act); act = w; } else act = t; });
      if (act) l.push(act);
      if (maxL && l.length > maxL) { l = l.slice(0, maxL); l[maxL - 1] = l[maxL - 1].replace(/\s*\S*$/, '') + '…'; }
      return l;
    }
    var y = 150;
    c.fillStyle = C.acento; c.font = '700 30px ' + sans; espaciado(7);
    c.fillText(('Sala ' + numeroSala(sala.id) + (limpiarTexto(sala.lugar) ? ' · ' + limpiarTexto(sala.lugar) : '')).toUpperCase(), W / 2, y);
    espaciado(0);
    y += 100; c.fillStyle = C.tinta; c.font = '600 86px ' + serif;
    envolver(titulo, W - 220, 2).forEach(function (t) { c.fillText(t, W / 2, y); y += 96; });
    /* filete con rombo */
    y += 6; c.strokeStyle = C.oro; c.lineWidth = 3;
    c.beginPath(); c.moveTo(W / 2 - 230, y); c.lineTo(W / 2 - 22, y); c.moveTo(W / 2 + 22, y); c.lineTo(W / 2 + 230, y); c.stroke();
    c.fillStyle = C.oro; c.save(); c.translate(W / 2, y); c.rotate(Math.PI / 4); c.fillRect(-9, -9, 18, 18); c.restore();
    y += 76;
    if (intro) { c.fillStyle = C.suave; c.font = 'italic 400 34px ' + serif; envolver(intro, W - 260, 3).forEach(function (t) { c.fillText(t, W / 2, y); y += 46; }); y += 34; }
    /* la lista: 1, 2 o 3 columnas según cuántas personas sean */
    var pieY = H - 150, alto = pieY - 40 - y;
    if (!gente.length) {
      c.fillStyle = C.suave; c.font = 'italic 400 38px ' + serif;
      envolver('Pronto aparecerán aquí los nombres de quienes participaron.', W - 300).forEach(function (t, k) { c.fillText(t, W / 2, y + 120 + k * 50); });
    } else {
      var cols = gente.length <= 9 ? 1 : gente.length <= 22 ? 2 : 3, porCol = Math.ceil(gente.length / cols);
      var fila = Math.min(118, alto / porCol), fN = Math.max(26, Math.min(48, fila * 0.42)), fR = Math.max(20, Math.min(28, fila * 0.26));
      var anchoCol = (W - 200) / cols;
      gente.forEach(function (q, k) {
        var col = Math.floor(k / porCol), fl = k % porCol, cx = 100 + anchoCol * (col + 0.5), cy = y + fila * fl + fN;
        c.fillStyle = C.tinta; c.font = '600 ' + fN.toFixed(0) + 'px ' + serif;
        c.fillText(envolver(limpiarTexto(q.nombre), anchoCol - 30, 1)[0], cx, cy);
        if (limpiarTexto(q.rol)) {
          c.fillStyle = C.acento; c.font = '600 ' + fR.toFixed(0) + 'px ' + sans; espaciado(1);
          c.fillText(envolver(limpiarTexto(q.rol), anchoCol - 30, 1)[0], cx, cy + fR + 10);
          espaciado(0);
        }
      });
    }
    /* pie: las celebraciones y quién presenta */
    c.strokeStyle = C.borde; c.lineWidth = 1.5; c.beginPath(); c.moveTo(180, pieY - 40); c.lineTo(W - 180, pieY - 40); c.stroke();
    if (eventos.length) { c.fillStyle = C.tinta; c.font = 'italic 600 34px ' + serif; c.fillText(envolver(eventos.join(' · '), W - 240, 1)[0], W / 2, pieY + 8); }
    c.fillStyle = C.suave; c.font = '700 22px ' + sans; espaciado(5);
    var pieTxt = ((limpiarTexto(datosMuseo().institucion) || 'Fundación Xilu Xahui y Fundación FADIS') + ' · Museo Digital de la Memoria Audiovisual').toUpperCase();
    caber(c, pieTxt, W - 240); c.fillText(pieTxt, W / 2, pieY + 62);
    espaciado(0);
    var lista = gente.map(function (q) { return limpiarTexto(q.nombre) + (limpiarTexto(q.rol) ? ' — ' + limpiarTexto(q.rol) : ''); });
    return {
      tipo: 'imagen', punto: sala.puntoCreditos || ('personaje' + n), puntoFijo: !!sala.puntoCreditos, seccion: n, titulo: titulo, anio: '',
      url: urlLigera(cv), esCreditos: true,
      descripcion: [intro || 'Gracias a todas las personas que participaron.'].concat(lista.length ? lista : ['Pronto aparecerán aquí los nombres de quienes participaron.'])
    };
  }

  /* ======================================================================
     PLACA CON NOMBRE (data.js: "placas" en una sección)
     Para personas que todavía no tienen foto: se dibuja aquí mismo una placa
     de latón sobre madera (o de vidrio en el modo digital) con su nombre, año
     y quién fue. Ocupa un lugar de foto y, al tocarla, abre la ficha de siempre
     con el nombre, el año, quién fue y qué hizo.
     ====================================================================== */
  function placaDeNombre(item, sala) {
    var dig = S3D.MODO === 'digital';
    var W = 1200, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var c = cv.getContext('2d'), serif = FUENTES.serif, sans = FUENTES.sans;
    var nombre = limpiarTexto(item.titulo) || 'Sin nombre', anio = limpiarTexto(item.anio), rol = limpiarTexto(item.rol);
    var tema = limpiarTexto(item.tema) || nombreEvento(item.seccion) || '';
    var desc = Array.isArray(item.descripcion) ? item.descripcion[0] : String(item.descripcion || '').split(/\n+/)[0];
    desc = limpiarTexto(desc);
    function espaciado(px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }
    function envolver(texto, ancho, maxL) {
      var pal = String(texto).split(' '), l = [], act = '';
      pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > ancho && act) { l.push(act); act = w; } else act = t; });
      if (act) l.push(act);
      if (maxL && l.length > maxL) { l = l.slice(0, maxL); l[maxL - 1] = l[maxL - 1].replace(/\s*\S*$/, '') + '…'; }
      return l;
    }
    function redondo(x, y, w, h, r) {
      c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
      c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
      c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
    }
    /* colores: latón grabado (analógico) o vidrio con luz (digital) */
    var C = dig
      ? { fondo1: '#0b1426', fondo2: '#03070f', placa1: 'rgba(24,44,78,0.96)', placa2: 'rgba(8,16,34,0.96)', borde: '#38e6d4', tinta: '#eef6fb', suave: '#a9bdd1', acento: '#38e6d4', oro: '#d9b24c', luz: 'rgba(255,255,255,0)', sombra: 'rgba(56,230,212,0.55)' }
      : { fondo1: '#4a2e18', fondo2: '#24140a', placa1: '#f0d999', placa2: '#a8782f', borde: '#6b4a1c', tinta: '#2a1806', suave: '#4f3412', acento: '#5e3d12', oro: '#7a5520', luz: 'rgba(255,240,200,0.55)', sombra: 'rgba(0,0,0,0.45)' };

    /* 1. fondo: madera oscura con veta (o fondo de vidrio) */
    var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, C.fondo1); g.addColorStop(1, C.fondo2);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    if (!dig) {
      for (var v = 0; v < 70; v++) {
        var yv = Math.random() * H, amp = 6 + Math.random() * 18;
        c.strokeStyle = 'rgba(' + (Math.random() < 0.5 ? '20,10,4,' : '120,80,40,') + (0.05 + Math.random() * 0.1) + ')';
        c.lineWidth = 1 + Math.random() * 3; c.beginPath(); c.moveTo(0, yv);
        for (var xv = 0; xv <= W; xv += 60) c.lineTo(xv, yv + Math.sin(xv / (90 + v)) * amp);
        c.stroke();
      }
    } else {
      c.fillStyle = 'rgba(56,230,212,0.045)'; for (var yl = 0; yl < H; yl += 6) c.fillRect(0, yl, W, 2);
    }

    /* 2. la placa: sombra, cuerpo con brillo y bisel */
    var px = 110, py = 130, pw = W - 220, ph = H - 260;
    c.save(); c.shadowColor = C.sombra; c.shadowBlur = dig ? 60 : 40; c.shadowOffsetY = dig ? 0 : 18;
    redondo(px, py, pw, ph, 26);
    var gp = c.createLinearGradient(px, py, px + pw * 0.35, py + ph);
    if (dig) { gp.addColorStop(0, C.placa1); gp.addColorStop(1, C.placa2); }
    else { gp.addColorStop(0, '#f6e3a8'); gp.addColorStop(0.28, C.placa1); gp.addColorStop(0.55, '#c99a48'); gp.addColorStop(0.8, '#e2c27a'); gp.addColorStop(1, C.placa2); }
    c.fillStyle = gp; c.fill(); c.restore();
    if (!dig) {                                           /* cepillado del metal */
      c.save(); redondo(px, py, pw, ph, 26); c.clip();
      for (var b = 0; b < 900; b++) { var yb = py + Math.random() * ph; c.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '255,250,230,' : '90,60,20,') + (0.03 + Math.random() * 0.05) + ')'; c.fillRect(px, yb, pw, 1); }
      var brillo = c.createLinearGradient(px, py, px + pw, py + ph * 0.6);
      brillo.addColorStop(0, 'rgba(255,255,255,0)'); brillo.addColorStop(0.45, C.luz); brillo.addColorStop(0.55, 'rgba(255,255,255,0)');
      c.fillStyle = brillo; c.fillRect(px, py, pw, ph); c.restore();
    }
    c.lineWidth = 6; c.strokeStyle = C.borde; redondo(px, py, pw, ph, 26); c.stroke();
    c.lineWidth = 2; c.strokeStyle = dig ? 'rgba(56,230,212,0.45)' : 'rgba(74,48,14,0.7)'; redondo(px + 30, py + 30, pw - 60, ph - 60, 14); c.stroke();
    /* tornillos en las esquinas */
    [[px + 58, py + 58], [px + pw - 58, py + 58], [px + 58, py + ph - 58], [px + pw - 58, py + ph - 58]].forEach(function (q) {
      var gt = c.createRadialGradient(q[0] - 5, q[1] - 5, 2, q[0], q[1], 16);
      gt.addColorStop(0, dig ? '#bff8f1' : '#fff3cc'); gt.addColorStop(1, dig ? '#167f78' : '#6b4a1c');
      c.fillStyle = gt; c.beginPath(); c.arc(q[0], q[1], 15, 0, Math.PI * 2); c.fill();
      c.strokeStyle = dig ? '#062b2a' : '#3b2508'; c.lineWidth = 3; c.beginPath(); c.moveTo(q[0] - 9, q[1] + 9); c.lineTo(q[0] + 9, q[1] - 9); c.stroke();
    });

    /* texto grabado: una luz debajo y la tinta encima (en digital, un resplandor) */
    function grabar(t, x, y) {
      if (dig) { c.save(); c.shadowColor = 'rgba(56,230,212,0.55)'; c.shadowBlur = 18; c.fillText(t, x, y); c.restore(); return; }
      var tinta = c.fillStyle; c.fillStyle = 'rgba(255,244,210,0.7)'; c.fillText(t, x + 1.5, y + 2.5); c.fillStyle = tinta; c.fillText(t, x, y);
    }
    function filete(y, ancho) {
      c.strokeStyle = C.oro; c.lineWidth = 3;
      c.beginPath(); c.moveTo(W / 2 - ancho, y); c.lineTo(W / 2 - 24, y); c.moveTo(W / 2 + 24, y); c.lineTo(W / 2 + ancho, y); c.stroke();
      c.fillStyle = C.oro; c.save(); c.translate(W / 2, y); c.rotate(Math.PI / 4); c.fillRect(-10, -10, 20, 20); c.restore();
      c.beginPath(); c.arc(W / 2 - ancho - 10, y, 4, 0, Math.PI * 2); c.arc(W / 2 + ancho + 10, y, 4, 0, Math.PI * 2); c.fill();
    }
    c.textAlign = 'center'; c.textBaseline = 'alphabetic';

    /* 3. contenido */
    var y = py + 170;
    c.fillStyle = C.acento; c.font = '700 30px ' + sans; espaciado(8);
    grabar(('Sala ' + numeroSala(sala.id) + (tema ? ' · ' + tema : '')).toUpperCase(), W / 2, y);
    espaciado(0);
    y += 70; filete(y, 220);

    /* el nombre: lo más grande posible sin pasar de 3 renglones */
    var tam = 118, lineas;
    do { c.font = '600 ' + tam + 'px ' + serif; lineas = envolver(nombre, pw - 200); tam -= 6; } while (lineas.length > 3 && tam > 60);
    lineas = lineas.slice(0, 3);
    var alto = (tam + 6) * 1.12;
    var bloqueNombre = lineas.length * alto;
    y += 110 + Math.max(0, (3 - lineas.length) * alto * 0.35);
    c.fillStyle = C.tinta;
    lineas.forEach(function (t) { grabar(t, W / 2, y + (tam + 6) * 0.8); y += alto; });
    y += 30 - (bloqueNombre ? 0 : 0);

    if (anio) { c.fillStyle = C.suave; c.font = 'italic 400 58px ' + serif; grabar(anio, W / 2, y + 40); y += 100; }
    if (rol) {
      c.fillStyle = C.acento; c.font = '700 36px ' + sans; espaciado(6);
      envolver(rol.toUpperCase(), pw - 220, 2).forEach(function (t) { grabar(t, W / 2, y + 30); y += 52; });
      espaciado(0); y += 20;
    }
    y += 30; filete(y, 160); y += 80;

    if (desc) {
      c.fillStyle = C.suave; c.font = 'italic 400 36px ' + serif;
      var maxL = Math.max(1, Math.min(5, Math.floor((py + ph - 210 - y) / 50)));
      envolver(desc, pw - 260, maxL).forEach(function (t) { grabar(t, W / 2, y); y += 50; });
    }

    /* 4. pie de la placa */
    var pie = py + ph - 120;
    c.fillStyle = C.acento; c.font = '600 26px ' + sans; espaciado(4);
    grabar('TOCA PARA CONOCER SU HISTORIA', W / 2, pie);
    c.fillStyle = C.suave; c.font = '700 20px ' + sans; espaciado(5);
    var pieTxt = ((limpiarTexto(datosMuseo().institucion) || 'Fundación Xilu Xahui y Fundación FADIS') + ' · Museo Digital de la Memoria Audiovisual').toUpperCase();
    caber(c, pieTxt, W - 240); grabar(pieTxt, W / 2, pie + 44);
    espaciado(0);
    return urlLigera(cv);
  }

  function mapaBloques() {
    if (S3D.cacheBloques && S3D.cacheBloques.n === Museo.obras.length) return S3D.cacheBloques;
    var primera = {}, secs = {}, nombre = {};
    Museo.obras.forEach(function (el) {
      var o = el.__obra; if (!o || !esPersonaje(o.item)) return;
      var g = limpiarTexto(o.item.grupo); if (!g) return;
      var s = o.seccion || 1;
      if (!(g in primera) || s < primera[g]) primera[g] = s;
      secs[g] = secs[g] || [];
      if (secs[g].indexOf(s) < 0) secs[g].push(s);
    });
    var de = {}, rango = {};
    Object.keys(primera).forEach(function (g) {
      if (secs[g].length < 2) return;                 // un grupo de una sola sección no cambia nada
      var lista = secs[g].slice().sort(function (a, b) { return a - b; });
      lista.forEach(function (s) { de[s] = primera[g]; });
      rango[primera[g]] = lista; nombre[primera[g]] = g;
    });
    S3D.cacheBloques = { n: Museo.obras.length, de: de, rango: rango, nombre: nombre };
    return S3D.cacheBloques;
  }
  function bloqueDeSeccion(s) { var b = mapaBloques().de[s]; return b || s; }
  function bloqueDe(el) { return bloqueDeSeccion((el.__obra && el.__obra.seccion) || 1); }
  function seccionesDeBloque(b) { return mapaBloques().rango[b] || [b]; }
  function nombreDeBloque(b) { return mapaBloques().nombre[b] || ''; }
  function textoBloque(b) {           /* "Sección 3"  o  "Secciones 8–10" */
    var r = seccionesDeBloque(b);
    return r.length > 1 ? 'Secciones ' + r[0] + (r[r.length - 1] - r[0] === 1 ? ' y ' : '–') + r[r.length - 1] : 'Sección ' + b;
  }

  function seccionDeFicha(item) {
    if (item && item.esPieza) return Museo.items.slice();   /* piezas de una repisa: se pasa de una a otra */
    var propia = null, i;
    for (i = 0; i < Museo.obras.length; i++) if (Museo.obras[i].__obra && Museo.obras[i].__obra.item === item) { propia = Museo.obras[i]; break; }
    if (!propia) return [item];                       // obra sin lugar en la sala: se queda sola
    var n = bloqueDe(propia), prioridad = { personaje: 0, video: 1, cuadro: 2 };
    return Museo.obras.filter(function (el) { return el.__obra && bloqueDe(el) === n; })
      .sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return prioridad[x.tipoPunto] - prioridad[y.tipoPunto] || (x.seccion || 1) - (y.seccion || 1) || x.ordenPunto - y.ordenPunto;
      })
      .map(function (el) { return el.__obra.item; });
  }

  function navegar(paso) {
    var lista = seccionDeFicha(Museo.items[Museo.indice]);
    var destino = lista[lista.indexOf(Museo.items[Museo.indice]) + paso];
    var nuevo = destino ? Museo.items.indexOf(destino) : -1;
    if (nuevo < 0) return;                            // principio o fin de la sección
    cerrarZoom();
    mostrarObra(nuevo);
  }

  function abrirZoom() {
    S3D.DOM.zoomImg.src = S3D.DOM.img.src;
    S3D.DOM.zoomImg.alt = S3D.DOM.img.alt;
    S3D.DOM.zoom.classList.add('is-visible');
  }

  function cerrarZoom() {
    if (S3D.DOM) S3D.DOM.zoom.classList.remove('is-visible');
  }

  // La escena queda congelada detrás del modal: la GPU se dedica al video
  function pausarRender(pausar) {
    var escena = document.querySelector('a-scene');
    if (!escena || !escena.renderer) return;
    if (escena.systems.rendimiento) {
      escena.emit('museo-render', { pausado: pausar });
    } else if (!escena.is('vr-mode')) {
      escena.renderer.setAnimationLoop(pausar ? null : escena.render);
    }
  }
});