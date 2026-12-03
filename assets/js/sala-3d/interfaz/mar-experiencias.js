/* ======================================================================
   interfaz/mar-experiencias.js
   EXPERIENCIAS DE MAR (noviembre 2026) · se carga sola desde mar-plus.js
   ----------------------------------------------------------------------
   6. MAR NARRADORA      «cuéntame la historia de las parteras»: une varias obras
                         en un relato (principio, desarrollo y final), te lleva de
                         una a otra y narra cada capítulo en voz alta.
   7. LÍNEA DEL TIEMPO   «llévame por los años»: recorre la sala de la obra más
                         antigua a la más reciente, con el año en grande.
   8. PAISAJE SONORO     «activa el paisaje sonoro»: frente a cada obra suena su
                         ambiente (fiesta, campo, iglesia, agua, noche, escuela…),
                         sintetizado en el navegador, sin archivos de audio.
   9. MAR CON EMOCIONES  la mariposa aplaude, salta, escucha y se duerme.
                         Respeta «menos movimiento».
   10. MODO EXPLORADOR   misiones por sala, pasaporte con sellos y diploma (PNG).
   Además: «me llamo Ana» (el nombre se usa en el diploma y en la visita en grupo).
   ====================================================================== */
(function () {
  'use strict';
  var MP = window.MarPlus;
  if (!MP || !MP.regla || window.MarExperiencias) return;
  var M = MP.M, X = MP.X, S3D = MP.S3D || {}, SITIO = MP.SITIO, u = MP.u, esc = M.esc, regla = MP.regla, Aviso = u.Aviso;

  MP.vocabulario('reconoces reconocer historias cuentame narrame narra relatame historia historias capitulo linea tiempo cronologico decadas antigua reciente paisaje sonoro sonidos ' +
    'ambiente suena explorador exploradora misiones mision retos pasaporte sellos sello diploma certificado constancia llamo nombre');
  MP.INSIGNIAS.push(['narradora', '📖', 'Escucha historias', 'Escucha una historia de Mar hasta el final'],
    ['tiempo', '🕰️', 'Viaje en el tiempo', 'Recorre la línea del tiempo de una sala'],
    ['sello', '🛂', 'Primer sello', 'Completa las misiones de una sala']);

  function hoyLocal() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function nombre() { return u.ls('mar-nombre') || ''; }

  /* ---------- obras de la sala actual (sin repetir) ---------- */
  function obrasSala() {
    var vis = [], out = [];
    (u.Mu().obras || []).forEach(function (el) {
      var it = el.__obra && el.__obra.item;
      if (it && vis.indexOf(it) < 0 && (it.nombre || it.titulo)) { vis.push(it); out.push({ el: el, it: it, tit: u.tituloDe(it), anio: it.anio }); }
    });
    return out;
  }
  function anio(o) { return u.anioDe({ anio: o.anio !== undefined ? o.anio : (o.it && o.it.anio) }); }
  function porTema(lista, t) {
    var toks = M.normalizar(t).split(' ').filter(function (w) { return w.length >= 4 && !u.STOP_T.test(w); });
    if (!toks.length) return [];
    var min = Math.max(1, Math.ceil(toks.length / 2));
    return lista.filter(function (o) {
      var tx = ' ' + M.normalizar(u.textoItem(o.it)) + ' ', c = 0;
      toks.forEach(function (w) { if (tx.indexOf(' ' + w) !== -1) c++; });
      return c >= min;
    });
  }
  function cronologico(l) {
    return l.map(function (o, i) { return { o: o, i: i, y: anio(o) }; })
      .sort(function (a, b) { return (a.y || 9999) - (b.y || 9999) || a.i - b.i; }).map(function (x) { return x.o; });
  }

  /* ---------- voz propia para narrar (con aviso al terminar) ---------- */
  var vozNarra = null;
  function narrar(texto, alTerminar) {
    if (!window.speechSynthesis || !texto) { if (alTerminar) alTerminar(); return; }
    try { if (S3D.Voz) S3D.Voz.detener(); } catch (e) {}
    speechSynthesis.cancel();
    var ut = new SpeechSynthesisUtterance(texto); ut.lang = 'es-MX';
    try { ut.rate = (S3D.Voz && S3D.Voz.prefs && S3D.Voz.prefs.rate) || 1; } catch (e) {}
    var vs = speechSynthesis.getVoices().filter(function (v) { return /^es/i.test(v.lang); });
    if (vs.length) ut.voice = vs.filter(function (v) { return /MX|419|US/i.test(v.lang); })[0] || vs[0];
    var fin = false; ut.onend = function () { if (fin) return; fin = true; if (vozNarra === ut && alTerminar) alTerminar(); };
    vozNarra = ut; speechSynthesis.speak(ut);
  }
  function callarNarracion() { vozNarra = null; try { speechSynthesis.cancel(); } catch (e) {} }

  /* ====================================================================
     6. MAR NARRADORA
     ==================================================================== */
  function temaHistoria(q) {
    var m = q.match(/\b(?:cuentame|narrame|narra|cuenta|relatame|relata|platicame|quiero escuchar)\b.*?\bhistoria (?:de|sobre|del|de la|de los|de las|acerca de) (.+)$/);
    if (!m) return '';
    var t = m[1].replace(/^(el|la|los|las) /, '').trim();
    return /^(el museo|museo|la fundacion|fundacion|fadis|mar|ti|tu vida)$/.test(t) ? '' : t;
  }
  function capitulos(lista) {
    var prev = 0;
    return lista.slice(0, 7).map(function (o, i, arr) {
      var y = anio(o), tit = o.tit, inicio;
      if (i === 0) inicio = 'Nuestra historia empieza' + (y ? ' en ' + y : '') + ' con «' + tit + '».';
      else if (i === arr.length - 1) inicio = (y && prev && y - prev >= 10 ? 'Pasaron ' + (y - prev) + ' años. ' : '') + 'Y para cerrar, «' + tit + '».';
      else if (y && prev && y - prev >= 10) inicio = 'Pasaron ' + (y - prev) + ' años. En ' + y + ', «' + tit + '».';
      else inicio = ['Después llega «' + tit + '».', 'La historia sigue con «' + tit + '».', 'Ahora mira «' + tit + '».'][i % 3];
      if (y) prev = y;
      var txt = u.textoDe(o.it.descripcion || o.it.semblanza).replace(/\s+/g, ' ').trim();
      return { o: o, titulo: inicio, cuerpo: txt };
    });
  }
  var HIST = null;   /* { nombre, caps, ultimo } */
  regla('historia', function (q) {
    var t = temaHistoria(q); if (!t) return false;
    return porTema(SITIO ? X.obras() : obrasSala(), t).length >= 2 || porTema(X.obras(), t).length >= 2;
  }, historiaRun, true);
  function historiaRun(q) {
    var t = temaHistoria(q), R = u.R(), enSala = !SITIO && R ? cronologico(porTema(obrasSala(), t)) : [];
    if (enSala.length >= 2) {
      var caps = capitulos(enSala), nom = 'Historia: ' + u.capital(t);
      HIST = { nombre: nom, caps: caps, ultimo: -1 };
      if (R.activo()) R.salir();
      M.llamar(S3D.Sonido, 'iniciar');
      R.iniciar(0, { nombre: nom, descripcion: 'Mar te cuenta una historia en ' + caps.length + ' capítulos.', els: caps.map(function (c) { return c.o.el; }) });
      return { r: '<p>📖 Te voy a contar <strong>la historia de ' + esc(t) + '</strong> en ' + caps.length + ' capítulos. Te llevo a cada obra y te la narro.</p>' +
        '<p>Dime «siguiente» para avanzar o «sal del recorrido» para terminar.</p>', orden: true, cerrarLuego: true, deshacer: function () { R.salir(); } };
    }
    /* en la portada o en otra sala: la historia completa por escrito, con botón para escucharla */
    var l = cronologico(porTema(X.obras(), t)), cs = capitulos(l);
    var html = '<p>📖 <strong>La historia de ' + esc(t) + '</strong></p>' + u.largo(cs.map(function (c) { return '<p><strong>' + esc(c.titulo) + '</strong> ' + esc(c.cuerpo) + '</p>'; }).join(''), 9);
    var salas = []; l.forEach(function (o) { if (salas.indexOf(o.sala) < 0) salas.push(o.sala); });
    return { r: html, acciones: [{ txt: '🔊 Escuchar la historia', fn: function () { narrar(cs.map(function (c) { return c.titulo + ' ' + c.cuerpo; }).join(' ')); } }]
      .concat(salas.slice(0, 2).map(function (s) { return { txt: 'Vivirla en la Sala ' + M.romano(s), fn: function () { M.cerrar(); M.irA_pagina('sala-3d.html?sala=' + s); } }; })) };
  }

  /* «Historias»: Mar propone los temas que tienen suficientes obras (en la sala o, en la portada, en todo el museo) */
  var TEMAS_HIST = [['las parteras', 'partera'], ['las fiestas', 'fiesta'], ['la escuela', 'escuela'], ['el campo', 'campo'], ['las iglesias', 'iglesia'],
    ['las familias', 'familia'], ['el agua', 'agua'], ['la música', 'musica'], ['el mercado', 'mercado'], ['el pulque', 'pulque'], ['los oficios', 'oficio'], ['el cine', 'cine']];
  regla('historias', function (q) { return /^(historias|cuentame historias|que historias (hay|tienes|me cuentas|conoces)|historias de (la sala|esta sala|el museo)|quiero (una historia|historias))$/.test(q); }, function () {
    var lista = SITIO ? X.obras() : obrasSala();
    var temas = TEMAS_HIST.map(function (t) { return [t[0], t[1], porTema(lista, t[1]).length]; }).filter(function (t) { return t[2] >= 2; })
      .sort(function (a, b) { return b[2] - a[2]; }).slice(0, 5);
    if (!temas.length) return { r: '<p>📖 En esta sala todavía no tengo historias armadas. Pregúntame por un tema, por ejemplo «cuéntame la historia de las fiestas».</p>' };
    return { r: '<p>📖 Te puedo contar estas historias' + (SITIO ? ' del museo' : ' de esta sala') + '. ' + (SITIO ? 'Te las cuento por escrito y en voz alta.' : 'Te llevo a cada obra y te la narro.') + ' ¿Cuál quieres?</p>',
      opciones: temas.map(function (t) { return { txt: u.capital(t[0]) + ' (' + t[2] + ' obras)', fn: function () { return historiaRun('cuentame la historia de ' + t[1]); } }; }) };
  }, true);

  /* «¿Lo reconoces?»: abre directo el juego de retratos de la sala (para mayores, sin prisa y sin puntaje) */
  regla('reconoces', function (q) { return /\b(lo|la|los|las) reconoces\b|\breconoces a alguien\b|\bjuego de reconocer\b|^reconocer personas$/.test(q); }, function () {
    if (SITIO || !S3D.Juegos || !S3D.Juegos.jugar) return u.soloSala();
    M.cerrar();
    var ok = false; try { ok = S3D.Juegos.jugar('quien'); } catch (e) { ok = false; }
    return ok ? { r: '<p>👀 Te abrí los retratos de la sala. Míralos con calma y recuerda quién es cada persona.</p>', noGuardar: true }
      : { r: '<p>Por aquí todavía no hay suficientes retratos. Conoce a más personas de la sala y vuelve a pedírmelo.</p>' };
  }, true);

  /* cuando el recorrido llega a una parada de la historia, Mar narra ese capítulo */
  function alParada() {
    var R = u.R(); if (!R) return;
    var e = R.estado();
    if (!e) { if (HIST) { HIST = null; callarNarracion(); } if (LT) { LT = null; quitarAnio(); } return; }
    if (HIST && e.ruta === HIST.nombre && e.paso - 1 !== HIST.ultimo) {
      var i = e.paso - 1, c = HIST.caps[i]; HIST.ultimo = i; if (!c) return;
      var ultimo = i === HIST.caps.length - 1;
      var mostrar = function () {
        if (M.abierto() || M.fichaAbierta()) { setTimeout(mostrar, 1200); return; }
        Aviso.mostrar('<p>📖 <strong>Capítulo ' + (i + 1) + ' de ' + HIST.caps.length + '.</strong> ' + esc(c.titulo) + '</p>', ultimo ?
          [['Terminar la historia', function () { R.salir(); }]] : [['Siguiente capítulo ▶', function () { R.siguiente(); }], ['Terminar', function () { R.salir(); }]], 30000);
        narrar(c.titulo + ' ' + c.cuerpo + (ultimo ? ' Fin de la historia. Gracias por escucharla.' : ' Cuando quieras, di siguiente.'), function () {
          if (ultimo) { u.ganar('narradora'); Emo.poner('aplaude', 1800); }
        });
      };
      setTimeout(mostrar, 700);
    }
    if (LT && e.ruta === LT.nombre && e.paso - 1 !== LT.ultimo) {
      LT.ultimo = e.paso - 1;
      var y = anio({ it: e.item }), dec = y ? Math.floor(y / 10) * 10 : 0, cambio = dec && dec !== LT.dec;
      LT.dec = dec || LT.dec;
      mostrarAnio(y, cambio ? 'Entramos a los años ' + String(dec).slice(2) : '');
      if (M.leerAuto() || (S3D.A11Y && S3D.A11Y.audio)) narrar((y ? 'Año ' + y + '. ' : '') + (cambio ? 'Entramos a los años ' + String(dec).slice(2) + '. ' : '') + e.titulo);
      if (e.paso === e.total) setTimeout(function () { u.ganar('tiempo'); }, 2500);
    }
  }
  document.addEventListener('focine-recorrido', function () { setTimeout(alParada, 60); });

  /* ====================================================================
     7. LÍNEA DEL TIEMPO
     ==================================================================== */
  var LT = null, elAnio = null, tAnio = null;
  function mostrarAnio(y, sub) {
    if (!elAnio) { elAnio = document.createElement('div'); elAnio.className = 'mar-anio'; elAnio.setAttribute('aria-hidden', 'true'); document.body.appendChild(elAnio); }
    elAnio.innerHTML = '<strong>' + (y || '¿?') + '</strong>' + (sub ? '<span>' + esc(sub) + '</span>' : '');
    elAnio.classList.remove('is-visible'); void elAnio.offsetWidth; elAnio.classList.add('is-visible');
    clearTimeout(tAnio); tAnio = setTimeout(function () { if (elAnio) elAnio.classList.remove('is-visible'); }, 3800 * u.factor());
  }
  function quitarAnio() { if (elAnio) elAnio.classList.remove('is-visible'); }
  regla('linea-tiempo', function (q) {
    return /\b(linea del tiempo|linea de tiempo|llevame por los anos|recorrido por los anos|por orden de fecha|orden cronologico|de la mas antigua a la mas (nueva|reciente)|viaje en el tiempo|viajar en el tiempo|por decadas|recorrido por decadas)\b/.test(q) && !u.esOff(q);
  }, function () {
    var R = u.R();
    if (!R) {
      var dec = {};
      X.obras().forEach(function (o) { var y = anio(o); if (!y) return; var d = Math.floor(y / 10) * 10; (dec[d] = dec[d] || []).push(o); });
      var ks = Object.keys(dec).sort();
      if (!ks.length) return { r: '<p>Las obras todavía no tienen años registrados.</p>' };
      return { r: '<p>🕰️ <strong>Línea del tiempo del museo</strong></p><ul style="margin:4px 0 0;padding-left:16px">' + ks.map(function (d) {
          return '<li><strong>Años ' + String(d).slice(2) + '</strong> (' + d + '): ' + dec[d].length + ' obra' + (dec[d].length === 1 ? '' : 's') + ' — p. ej. «' + esc(u.corto(dec[d][0].tit, 40)) + '»</li>';
        }).join('') + '</ul><p>Dentro de una sala dime «llévame por los años» y te la recorro.</p>',
        acciones: ks.slice(0, 4).map(function (d) { return { txt: 'Años ' + String(d).slice(2), fn: function () { M.preguntar('obras de los años ' + String(d).slice(2)); } }; }) };
    }
    var l = obrasSala().filter(function (o) { return anio(o); });
    if (l.length < 3) return { r: '<p>En esta sala casi ninguna obra tiene año, así que no puedo armar la línea del tiempo. Prueba en otra sala.</p>' };
    l = cronologico(l);
    if (R.activo()) R.salir();
    LT = { nombre: 'Línea del tiempo', ultimo: -1, dec: 0 };
    M.llamar(S3D.Sonido, 'iniciar');
    R.iniciar(0, { nombre: LT.nombre, descripcion: 'De la obra más antigua a la más reciente.', els: l.map(function (o) { return o.el; }) });
    return { r: '<p>🕰️ ¡Viajemos en el tiempo! Vamos de <strong>' + anio(l[0]) + '</strong> a <strong>' + anio(l[l.length - 1]) + '</strong> en ' + l.length + ' paradas.</p>',
      orden: true, cerrarLuego: true, deshacer: function () { R.salir(); } };
  }, true);

  /* ====================================================================
     8. PAISAJE SONORO (sintetizado con Web Audio, sin archivos)
     ==================================================================== */
  var TEMAS_SON = [
    ['fiesta', 'Fiesta', /\b(fiesta|fiestas|feria|carnaval|procesion|celebracion|danza|danzantes|baile|patronal|cohete|cohetes|mayordom\w*|chinelo\w*|jaripeo)\b/],
    ['iglesia', 'Campanas', /\b(iglesia|templo|parroquia|capilla|santo|santa|virgen|misa|convento|campana|campanas|religios\w*)\b/],
    ['agua', 'Agua', /\b(agua|rio|lluvia|laguna|lago|jaguey|pozo|presa|manantial|canal|lavadero)\b/],
    ['noche', 'Noche', /\b(noche|velada|nocturn\w*|luna|velorio)\b/],
    ['escuela', 'Escuela', /\b(escuela|aula|alumnos|alumnas|graduacion|primaria|secundaria|maestro|maestra|salon de clases|ninos|ninas)\b/],
    ['mercado', 'Plaza y mercado', /\b(mercado|tianguis|plaza|tienda|comercio|vendedor\w*|calle|kiosco|quiosco)\b/],
    ['campo', 'Campo', /\b(campo|milpa|siembra|cosecha|maiz|campesin\w*|agricult\w*|nopal\w*|maguey\w*|cerro|tierra|parcela|ganado|pulque|tlachiquero)\b/]
  ];
  function temaSonido(it) {
    if (!it) return null;
    var tx = ' ' + M.normalizar(u.textoItem(it)) + ' ';
    for (var i = 0; i < TEMAS_SON.length; i++) if (TEMAS_SON[i][2].test(tx)) return TEMAS_SON[i];
    return null;
  }
  var PS = {
    on: false, actual: '', capa: null, t: null, chip: null, ruidoBuf: null,
    nucleo: function () { try { return S3D.Sonido && S3D.Sonido.nucleo ? S3D.Sonido.nucleo() : null; } catch (e) { return null; } },
    ruido: function (ctx) {
      if (this.ruidoBuf && this.ruidoBuf.sampleRate === ctx.sampleRate) return this.ruidoBuf;
      var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), ult = 0;
      for (var i = 0; i < n; i++) { var w = Math.random() * 2 - 1; ult = (ult + 0.02 * w) / 1.02; d[i] = (w * 0.5 + ult * 3.5) * 0.5; }
      return (this.ruidoBuf = b);
    },
    /* una capa = un ambiente; devuelve { salida, parar } */
    crear: function (tema) {
      var nu = this.nucleo(); if (!nu) return null;
      var ctx = nu.ctx, out = ctx.createGain(), self = this, timers = [], fuentes = [];
      out.gain.value = 0.0001; out.connect(nu.suave || nu.destino || nu.maestro);
      out.gain.setTargetAtTime(0.9, ctx.currentTime, 0.8);
      function lazo(freq, tipo, q, vol, lfo) {
        var s = ctx.createBufferSource(); s.buffer = self.ruido(ctx); s.loop = true; s.start(ctx.currentTime, Math.random() * 1.5);
        var f = ctx.createBiquadFilter(); f.type = tipo; f.frequency.value = freq; f.Q.value = q;
        var g = ctx.createGain(); g.gain.value = vol;
        s.connect(f); f.connect(g); g.connect(out); fuentes.push(s);
        if (lfo) { var o = ctx.createOscillator(), og = ctx.createGain(); o.frequency.value = lfo; og.gain.value = vol * 0.6; o.connect(og); og.connect(g.gain); o.start(); fuentes.push(o); }
      }
      function cada(min, max, fn) { var go = function () { try { fn(ctx.currentTime); } catch (e) {} timers.push(setTimeout(go, (min + Math.random() * (max - min)) * 1000)); }; timers.push(setTimeout(go, 400 + Math.random() * 1500)); }
      function tono(f0, f1, dur, vol, tipo, t) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.type = tipo || 'sine';
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
      }
      function estallido(t, vol) {
        var s = ctx.createBufferSource(); s.buffer = self.ruido(ctx);
        var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400;
        var g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.6);
        s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.7);
      }
      function pajaro(t) { var n = 2 + Math.floor(Math.random() * 3), b = 2600 + Math.random() * 1400; for (var i = 0; i < n; i++) tono(b, b * 1.45, 0.07, 0.018, 'sine', t + i * 0.12); }
      function campana(t) { [1, 2.76, 5.4].forEach(function (k, i) { tono(392 * k, 392 * k * 0.998, 3.2 - i, 0.028 / (i + 1), 'sine', t); }); }
      function grillo(t) { for (var i = 0; i < 3; i++) tono(4400, 4300, 0.05, 0.01, 'triangle', t + i * 0.09); }
      var k = tema[0];
      /* dic. 2026: los ambientes hechos con código sonaban a «aire» y no a lo que dicen. Ahora suena la grabación real
         assets/audio/sonidos/paisaje-<ambiente>.mp3 en bucle; sin ella, ese ambiente se queda callado. */
      var FAp = window.FocineAudio, vivoP = true, kP = k;
      function enBucleP(b, v) {
        if (!b || !vivoP) return;
        var x = ctx.createBufferSource(); x.buffer = b; x.loop = true; var gx = ctx.createGain(); gx.gain.value = v; x.connect(gx); gx.connect(out);
        x.start(ctx.currentTime, Math.random() * b.duration); fuentes.push(x);
      }
      /* sin grabación: el mismo ambiente hecho con código «a lo real» (audio.js → sintetiza), en bucle, y sus sonidos sueltos */
      function sinteticoP() {
        var S = FAp && FAp.sintetiza; if (!S || !vivoP) return;
        S.cama(kP).then(function (b) { enBucleP(b, 0.9); });
        S.eventos(kP).forEach(function (e) { cada(e.a, e.b, function (t) { if (vivoP) e.fn(ctx, out, t); }); });
      }
      if (FAp && FAp.realPromesa) FAp.realPromesa('paisaje-' + k).then(function (b) { if (b) enBucleP(b, 0.7); else sinteticoP(); });
      else sinteticoP();
      if (window.MAR_PAISAJE_CON_CODIGO !== true) k = '(' + k + ')';      /* la versión de código queda apagada */
      if (k === 'campo') { lazo(450, 'lowpass', 0.5, 0.05, 0.07); cada(1.2, 4, pajaro); }
      else if (k === 'fiesta') { lazo(600, 'bandpass', 0.8, 0.045, 0.25); cada(4, 9, function (t) { tono(1400, 3200, 0.7, 0.012, 'sine', t); estallido(t + 0.75, 0.12); }); }
      else if (k === 'iglesia') { lazo(380, 'lowpass', 0.5, 0.03, 0.05); cada(6, 11, campana); }
      else if (k === 'agua') { lazo(1300, 'bandpass', 0.6, 0.05, 0.15); lazo(3500, 'highpass', 0.5, 0.012); cada(3, 7, pajaro); }
      else if (k === 'noche') { lazo(300, 'lowpass', 0.5, 0.025, 0.05); cada(0.7, 2.2, grillo); }
      else if (k === 'escuela') { lazo(900, 'bandpass', 1.2, 0.035, 0.4); cada(9, 16, function (t) { tono(880, 870, 0.9, 0.012, 'triangle', t); }); }
      else if (k === 'mercado') { lazo(520, 'bandpass', 0.9, 0.05, 0.3); lazo(1800, 'bandpass', 1.5, 0.012, 0.6); }
      return {
        parar: function () {
          vivoP = false; timers.forEach(clearTimeout);
          try { out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.5); } catch (e) {}
          setTimeout(function () { fuentes.forEach(function (f) { try { f.stop(); } catch (e) {} }); try { out.disconnect(); } catch (e) {} }, 2500);
        }
      };
    },
    revisar: function () {
      if (!this.on) return;
      var m = u.Mu(), it = m.abierto && m.items ? m.items[m.indice] : null;
      if (!it) { var el = X.cercana(4.5); it = el && el.__obra ? el.__obra.item : null; }
      var tema = temaSonido(it), k = tema ? tema[0] : '';
      if (!this.nucleo()) k = '';                                  /* sonido de la sala apagado */
      if (k === this.actual) return;
      if (this.capa) { this.capa.parar(); this.capa = null; }
      this.actual = k;
      if (tema && k) this.capa = this.crear(tema);
      this.pintar(tema && k ? tema[1] : '');
    },
    pintar: function (nom) {
      if (!this.chip) return;
      if (nom) this.chip.texto(nom, 'Paisaje sonoro: ambiente ' + nom.toLowerCase());
      else if (this.nucleo()) this.chip.texto('Acércate a una obra', 'Paisaje sonoro encendido: acércate a una obra para escuchar su ambiente');
      else this.chip.texto('Sonido apagado', 'Paisaje sonoro: el sonido de la sala está apagado');
    },
    encender: function () {
      var self = this; this.on = true; u.ls('mar-paisaje', '1');
      M.llamar(S3D.Sonido, 'iniciar');
      if (!this.chip) this.chip = u.chip({ ico: 'audio', cerrar: 'Apagar paisaje sonoro', alCerrar: function () { self.apagar(); }, alTocar: function () { M.preguntar('que suena'); } });
      this.pintar('');
      clearInterval(this.t); this.t = setInterval(function () { self.revisar(); }, 1500); this.revisar();
    },
    apagar: function () {
      this.on = false; u.ls('mar-paisaje', null); clearInterval(this.t);
      if (this.capa) { this.capa.parar(); this.capa = null; }
      this.actual = ''; if (this.chip) { this.chip.quitar(); this.chip = null; }
    }
  };
  regla('paisaje-off', function (q) { return /\b(paisaje sonoro|paisajes sonoros|sonidos de las fotos|sonido de las obras|sonidos de las obras|ambiente de las fotos)\b/.test(q) && u.esOff(q); }, function () {
    if (SITIO) return u.soloSala();
    if (!PS.on) return { r: '<p>El paisaje sonoro no está encendido.</p>', orden: true };
    PS.apagar();
    return u.listo('Apagué el paisaje sonoro de las obras.', function () { PS.encender(); });
  }, true);
  regla('paisaje-on', function (q) { return /\b(paisaje sonoro|paisajes sonoros|sonidos de las fotos|sonido de las obras|sonidos de las obras|ambiente de las fotos)\b/.test(q) && !u.esPregunta(q) && !u.esOff(q); }, function () {
    if (SITIO) return u.soloSala();
    if (PS.on) return { r: '<p>El paisaje sonoro ya está encendido 🎧.</p>', orden: true };
    PS.encender();
    var aviso = PS.nucleo() ? '' : ' Ojo: el sonido de la sala está apagado; enciéndelo con la bocina para escucharlo.';
    return u.listo('Encendí el <strong>paisaje sonoro</strong> 🎧: frente a cada obra escucharás su ambiente (fiesta, campo, campanas, agua, noche, escuela o plaza).' + aviso, function () { PS.apagar(); });
  }, true);
  regla('que-suena', function (q) { return /^(que suena|que se escucha|que es ese sonido|que estoy escuchando)$/.test(q); }, function () {
    if (!PS.on) return { r: '<p>El paisaje sonoro está apagado. Dime «activa el paisaje sonoro» para escuchar el ambiente de cada obra.</p>' };
    var t = TEMAS_SON.filter(function (x) { return x[0] === PS.actual; })[0];
    return { r: t ? '<p>🎧 Es el ambiente <strong>' + t[1].toLowerCase() + '</strong> de la obra que tienes enfrente. Lo genera tu navegador para que sientas la escena.</p>' : '<p>Ahora no suena ningún ambiente: acércate a una obra.</p>' };
  }, true);

  /* ====================================================================
     9. MAR CON EMOCIONES
     ==================================================================== */
  var Emo = {
    t: {},
    orbe: function () { return M.orbe(); },
    poner: function (tipo, ms) {
      var o = this.orbe(); if (!o) return;
      o.classList.add('mar-emo--' + tipo);
      clearTimeout(this.t[tipo]);
      if (ms) { var self = this; this.t[tipo] = setTimeout(function () { o.classList.remove('mar-emo--' + tipo); }, ms); }
    },
    quitar: function (tipo) { var o = this.orbe(); if (o) o.classList.remove('mar-emo--' + tipo); }
  };
  /* aplaude cuando hay un logro (trivia, insignias, tesoro) */
  var sLogroOrig = M.sLogro;
  M.sLogro = function () { try { sLogroOrig(); } catch (e) {} Emo.poner('aplaude', 1700); };
  document.addEventListener('mar-panel', function () { Emo.quitar('duerme'); Emo.poner('feliz', 900); });
  /* escucha cuando el micrófono o manos libres están activos */
  setInterval(function () {
    var p = M.panel(), mic = p && p.querySelector('.mona-mic[aria-pressed="true"], .mona-mic.is-escuchando, .mona-mic.is-activo');
    if (mic || (MP.manosLibres && MP.manosLibres.activo)) Emo.poner('escucha'); else Emo.quitar('escucha');
  }, 500);
  /* se duerme tras 2 min y medio sin que hagas nada; despierta en cuanto te mueves */
  var ultimaAct = Date.now(), dormida = false;
  ['pointerdown', 'keydown', 'wheel', 'touchstart', 'mousemove'].forEach(function (n) {
    window.addEventListener(n, function () {
      ultimaAct = Date.now();
      if (dormida) { dormida = false; Emo.quitar('duerme'); Emo.poner('despierta', 900); }
    }, { passive: true, capture: true });
  });
  setInterval(function () {
    if (!dormida && Date.now() - ultimaAct > 150000 && !M.abierto()) { dormida = true; Emo.poner('duerme'); }
  }, 5000);
  function ponerZzz() {
    var o = M.orbe(); if (!o) return setTimeout(ponerZzz, 1500);
    if (!o.querySelector('.mar-zzz')) { var z = document.createElement('span'); z.className = 'mar-zzz'; z.setAttribute('aria-hidden', 'true'); z.textContent = 'z'; o.appendChild(z); }
  }
  ponerZzz();

  /* ====================================================================
     10. MODO EXPLORADOR: misiones, pasaporte y diploma
     ==================================================================== */
  var TEMAS_RETO = [
    ['fiestas', /\b(fiesta|fiestas|feria|carnaval|procesion|celebracion|danza|baile|patronal)\b/],
    ['la escuela', /\b(escuela|aula|alumn\w*|graduacion|primaria|secundaria|maestr\w*)\b/],
    ['el campo', /\b(campo|milpa|siembra|cosecha|maiz|campesin\w*|agricult\w*|nopal\w*|maguey\w*|tierra)\b/],
    ['iglesias y templos', /\b(iglesia|templo|parroquia|capilla|santo|virgen|misa)\b/],
    ['familias', /\b(familia|familias|boda|bautizo|hijos|abuel\w*|madre|padre)\b/],
    ['el agua', /\b(agua|rio|lluvia|laguna|jaguey|pozo|presa)\b/],
    ['la música', /\b(musica|banda|musico\w*|cancion\w*|guitarra|orquesta)\b/],
    ['el comercio', /\b(mercado|tianguis|tienda|venta|comercio)\b/]
  ];
  function explorador() { return u.ls('mar-explorador') === '1'; }
  function salaId() { var m = u.Mu(); return m.sala ? m.sala.id : X.salaActual(); }
  function retosDeSala() {
    var l = obrasSala(); if (!l.length) return [];
    var out = [], mejor = null;
    TEMAS_RETO.forEach(function (t) {
      var ms = l.filter(function (o) { return t[1].test(' ' + M.normalizar(u.textoItem(o.it)) + ' '); });
      if (ms.length >= 2 && (!mejor || ms.length > mejor.ms.length)) mejor = { t: t, ms: ms };
    });
    if (mejor) {
      var n = Math.min(3, mejor.ms.length);
      out.push({ id: 'tema', txt: 'Encuentra ' + n + ' obras sobre ' + mejor.t[0], meta: n, hecho: function () { return mejor.ms.filter(function (o) { return X.visto(o.it); }).length; } });
    }
    var pers = l.filter(function (o) { return o.it.tipo === 'personaje'; });
    if (pers.length) out.push({ id: 'persona', txt: 'Conoce a una persona: abre una semblanza', meta: 1, hecho: function () { return pers.some(function (o) { return X.visto(o.it); }) ? 1 : 0; } });
    var conAnio = cronologico(l.filter(function (o) { return anio(o); }));
    if (conAnio.length >= 3) { var vieja = conAnio[0]; out.push({ id: 'antigua', txt: 'Encuentra la obra más antigua de la sala (es de ' + anio(vieja) + ')', meta: 1, hecho: function () { return X.visto(vieja.it) ? 1 : 0; } }); }
    out.push({ id: 'trivia', txt: 'Acierta 2 preguntas en una trivia de esta sala', meta: 1, hecho: function () { return u.ls('mar-trivia-ok-sala-' + salaId()) ? 1 : 0; } });
    if (out.length < 4) { var P = S3D.Progreso, tot = P ? P.total() : 0, mitad = Math.ceil(tot / 2); if (tot) out.push({ id: 'mitad', txt: 'Mira la mitad de las obras de la sala (' + mitad + ')', meta: mitad, hecho: function () { return Math.min(mitad, P.cuantas()); } }); }
    return out.slice(0, 4);
  }
  function sellos() { try { return JSON.parse(u.ls('mar-sellos') || '{}') || {}; } catch (e) { return {}; } }
  function hechos() { try { return JSON.parse(u.ls('mar-retos-sala-' + salaId()) || '{}') || {}; } catch (e) { return {}; } }
  function listaRetos() {
    return retosDeSala().map(function (r) { var h = Math.min(r.meta, r.hecho()); return '<li>' + (h >= r.meta ? '✅' : '⬜') + ' ' + esc(r.txt) + (r.meta > 1 ? ' <span style="opacity:.7">(' + h + '/' + r.meta + ')</span>' : '') + '</li>'; }).join('');
  }
  document.addEventListener('mar-trivia', function (e) { var d = e.detail || {}; if (!SITIO && d.aciertos >= 2) u.ls('mar-trivia-ok-sala-' + salaId(), '1'); });
  if (!SITIO) {
    setInterval(function () {
      if (!explorador()) return;
      var rs = retosDeSala(); if (!rs.length) return;
      var h = hechos(), nuevo = null, todos = true;
      rs.forEach(function (r) { var ok = r.hecho() >= r.meta; if (ok && !h[r.id]) { h[r.id] = 1; nuevo = r; } if (!ok) todos = false; });
      if (nuevo) {
        u.ls('mar-retos-sala-' + salaId(), JSON.stringify(h));
        Emo.poner('aplaude', 1700);
        try { M.sLogro(); } catch (e) {}
        if (!Aviso.mostrar('<p>✅ <strong>¡Misión cumplida!</strong> ' + esc(nuevo.txt) + '</p>', [['Mis misiones', function () { M.preguntar('mis misiones'); }]], 9000))
          M.mostrar({ r: '<p>✅ <strong>¡Misión cumplida!</strong> ' + esc(nuevo.txt) + '</p>' });
      }
      var s = sellos(), id = salaId();
      if (todos && id && !s[id]) {
        s[id] = hoyLocal(); u.ls('mar-sellos', JSON.stringify(s));
        setTimeout(function () {
          Emo.poner('feliz', 1200);
          if (!Aviso.mostrar('<p>🛂 <strong>¡Ganaste el sello de la Sala ' + M.romano(id) + '!</strong> Ya está en tu pasaporte.</p>', [['Ver mi pasaporte', function () { M.preguntar('mi pasaporte'); }], ['Mi diploma', function () { M.preguntar('mi diploma'); }]], 12000))
            M.mostrar({ r: '<p>🛂 <strong>¡Ganaste el sello de la Sala ' + M.romano(id) + '!</strong></p>' });
          setTimeout(function () { u.ganar('sello'); }, 3000);
        }, 2500);
      }
    }, 2500);
  }
  regla('pasaporte', function (q) { return /\b(mi pasaporte|mis sellos|pasaporte del museo|ver pasaporte|ver mi pasaporte)\b/.test(q); }, function () {
    var s = sellos(), salas = M.salasDelMuseo().filter(function (x) { return x.abierta !== false; }), n = 0;
    var html = salas.map(function (x) { var t = !!s[x.id]; if (t) n++; return '<li>' + (t ? '🛂' : '🔒') + ' Sala ' + M.romano(x.id) + ' · ' + esc(u.corto(x.nombre, 40)) + (t ? ' <span style="opacity:.7">(' + s[x.id] + ')</span>' : '') + '</li>'; }).join('');
    return { r: '<p>🛂 <strong>Pasaporte de ' + esc(nombre() || 'exploración') + '</strong>: ' + n + ' de ' + salas.length + ' sellos.</p><ul style="margin:4px 0 0;padding-left:16px;list-style:none">' + html + '</ul>' +
      (explorador() ? '' : '<p>Activa el <strong>modo explorador</strong> para ganar sellos cumpliendo misiones en cada sala.</p>'),
      acciones: [{ txt: explorador() ? 'Mis misiones' : 'Activar modo explorador', fn: function () { M.preguntar(explorador() ? 'mis misiones' : 'activa el modo explorador'); } }, { txt: 'Mi diploma', fn: function () { M.preguntar('mi diploma'); } }] };
  }, true);
  regla('misiones', function (q) { return /\b(mis misiones|mis retos|que misiones|misiones de esta sala|retos de la sala|retos de esta sala|cuales son mis misiones)\b/.test(q); }, function () {
    if (SITIO) return { r: '<p>Las misiones están dentro de cada sala. Entra a una y pregúntame «mis misiones».</p>', ir: [['Ver las salas', 'salas.html']] };
    if (!explorador()) return { r: '<p>Primero activa el <strong>modo explorador</strong>.</p>', opciones: [{ txt: 'Activar modo explorador', fn: function () { return activarExplorador(); } }] };
    var l = listaRetos();
    return { r: '<p>🧭 <strong>Misiones de la Sala ' + M.romano(salaId()) + '</strong>' + (sellos()[salaId()] ? ' (¡ya tienes su sello 🛂!)' : '') + ':</p><ul style="margin:4px 0 0;padding-left:16px;list-style:none">' + l + '</ul>',
      acciones: [{ txt: 'Juguemos trivia', fn: function () { M.preguntar('juguemos trivia'); } }, { txt: '¿Qué hay a mi alrededor?', fn: function () { M.preguntar('que hay a mi alrededor'); } }] };
  }, true);
  function activarExplorador() {
    u.ls('mar-explorador', '1'); Emo.poner('feliz', 1000); MP.refrescarBotones();
    var hola = nombre() ? '¡Bienvenida/o, exploradora o explorador ' + esc(nombre()) + '!' : '¡Bienvenida/o al modo explorador!';
    if (SITIO) return { r: '<p>🧭 ' + hola + ' En cada sala te daré <strong>misiones</strong>; al cumplirlas ganas un <strong>sello</strong> en tu pasaporte, y al final puedes descargar tu <strong>diploma</strong>.</p>' + (nombre() ? '' : '<p>Dime «me llamo …» para poner tu nombre en el diploma.</p>'), ir: [['Ver las salas', 'salas.html']] };
    return { r: '<p>🧭 ' + hola + ' Cumple estas misiones para ganar el <strong>sello de la Sala ' + M.romano(salaId()) + '</strong>:</p><ul style="margin:4px 0 0;padding-left:16px;list-style:none">' + listaRetos() + '</ul>' +
      (nombre() ? '' : '<p>Dime «me llamo …» para poner tu nombre en el diploma.</p>') };
  }
  regla('explorador-off', function (q) { return /\b(modo explorador|modo exploradora|modo aventura|las misiones)\b/.test(q) && u.esOff(q); }, function () {
    u.ls('mar-explorador', null); MP.refrescarBotones();
    return { r: '<p>✅ Apagué el modo explorador. Tus sellos y misiones se quedan guardados.</p>' };
  }, true);
  regla('explorador-on', function (q) { return /\b(modo explorador|modo exploradora|modo aventura|quiero ser explorador|quiero ser exploradora|soy explorador|soy exploradora|quiero misiones|dame misiones|juego de misiones)\b/.test(q) && !u.esPregunta(q) && !u.esOff(q); }, function () { return activarExplorador(); }, true);

  /* nombre (para el diploma y la visita en grupo) */
  regla('nombre', function (q) { return /^(me llamo|mi nombre es|llamame) [a-zñ]{2,}( [a-zñ]{2,}){0,2}$/.test(q); }, function (q, txt) {
    var m = String(txt || q).trim().match(/(?:me llamo|mi nombre es|ll[aá]mame)\s+(.{2,40})$/i);
    var n = (m ? m[1] : '').replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ ]/g, '').trim().split(/\s+/).slice(0, 3).map(u.capital).join(' ');
    if (!n) return null;
    u.ls('mar-nombre', n);
    try { document.dispatchEvent(new CustomEvent('mar-nombre', { detail: { nombre: n } })); } catch (e) {}
    Emo.poner('feliz', 900);
    return { r: '<p>¡Mucho gusto, <strong>' + esc(n) + '</strong>! 🦋 Usaré tu nombre en tu diploma y, si haces una visita en grupo, para que los demás sepan quién eres. Se guarda solo en este dispositivo; dime «olvida mi nombre» para borrarlo.</p>' };
  }, true);
  regla('olvida-nombre', function (q) { return /\b(olvida|borra) mi nombre\b/.test(q); }, function () {
    u.ls('mar-nombre', null); return { r: '<p>✅ Listo, olvidé tu nombre.</p>' };
  }, true);

  /* diploma en PNG (se dibuja en el navegador) */
  function dibujarDiploma() {
    var W = 1600, H = 1130, c = document.createElement('canvas'); c.width = W; c.height = H;
    var g = c.getContext('2d'), s = sellos(), salas = M.salasDelMuseo().filter(function (x) { return x.abierta !== false; });
    var ins = Object.keys(MP.insignias()).length, nom = nombre() || 'Exploradora o explorador del museo';
    g.fillStyle = '#f7efdf'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#b8862b'; g.lineWidth = 14; g.strokeRect(40, 40, W - 80, H - 80);
    g.strokeStyle = '#d9b36a'; g.lineWidth = 3; g.strokeRect(68, 68, W - 136, H - 136);
    /* mariposa */
    g.save(); g.translate(W / 2, 205); g.scale(2.6, 2.6); g.translate(-32, -28);
    g.fillStyle = '#e8892a'; g.strokeStyle = '#3a2410'; g.lineWidth = 1.6;
    g.fill(new Path2D('M31 27C24 9 8 4 5 13c-3 9 7 15 19 16C12 32 9 44 16 47c7 3 13-8 15-16Z')); g.stroke(new Path2D('M31 27C24 9 8 4 5 13c-3 9 7 15 19 16C12 32 9 44 16 47c7 3 13-8 15-16Z'));
    g.fillStyle = '#c96a14';
    g.fill(new Path2D('M33 27C40 9 56 4 59 13c3 9-7 15-19 16 12 3 15 15 8 18-7 3-13-8-15-16Z')); g.stroke(new Path2D('M33 27C40 9 56 4 59 13c3 9-7 15-19 16 12 3 15 15 8 18-7 3-13-8-15-16Z'));
    g.restore();
    g.textAlign = 'center'; g.fillStyle = '#3a2410';
    g.font = '600 34px Georgia, "Times New Roman", serif'; g.fillText('MUSEO DIGITAL DE LA MEMORIA AUDIOVISUAL DEL VALLE DE TEOTIHUACÁN', W / 2, 330);
    g.font = 'italic 700 82px Georgia, "Times New Roman", serif'; g.fillStyle = '#8a4b0f'; g.fillText('Diploma de exploración', W / 2, 430);
    g.font = '30px Georgia, "Times New Roman", serif'; g.fillStyle = '#3a2410'; g.fillText('Mar, la mariposa guía, reconoce a', W / 2, 505);
    g.font = '700 ' + (nom.length > 24 ? 62 : 76) + 'px Georgia, "Times New Roman", serif'; g.fillText(nom, W / 2, 600);
    g.strokeStyle = '#b8862b'; g.lineWidth = 2; g.beginPath(); g.moveTo(W / 2 - 420, 625); g.lineTo(W / 2 + 420, 625); g.stroke();
    var nS = salas.filter(function (x) { return s[x.id]; }).length;
    g.font = '30px Georgia, "Times New Roman", serif';
    g.fillText('por recorrer y cuidar la memoria de nuestro valle: ' + nS + ' sello' + (nS === 1 ? '' : 's') + ' de ' + salas.length + ' salas y ' + ins + ' insignia' + (ins === 1 ? '' : 's') + '.', W / 2, 690);
    /* sellos */
    var r = 56, gap = 34, total = salas.length * (2 * r) + (salas.length - 1) * gap, x0 = W / 2 - total / 2 + r;
    salas.forEach(function (x, i) {
      var cx = x0 + i * (2 * r + gap), cy = 820, ok = !!s[x.id];
      g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fillStyle = ok ? '#c96a14' : '#efe3cb'; g.fill();
      g.lineWidth = 4; g.strokeStyle = ok ? '#8a4b0f' : '#d9c7a3'; g.setLineDash(ok ? [] : [8, 8]); g.stroke(); g.setLineDash([]);
      g.fillStyle = ok ? '#fff7e8' : '#bfae8c'; g.font = '700 40px Georgia, serif'; g.fillText(M.romano(x.id), cx, cy + 14);
    });
    var hoy = new Date(), MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
    g.fillStyle = '#3a2410'; g.font = '26px Georgia, serif';
    g.fillText('Valle de Teotihuacán, ' + hoy.getDate() + ' de ' + MES[hoy.getMonth()] + ' de ' + hoy.getFullYear(), W / 2, 960);
    g.font = 'italic 24px Georgia, serif'; g.fillStyle = '#7a5a2e'; g.fillText('Fundación FADIS · Museo Digital de la Memoria Audiovisual', W / 2, 1000);
    return c;
  }
  regla('diploma', function (q) { return /\b(diploma|certificado|constancia)\b/.test(q) && !u.esPregunta(q); }, function () {
    var c; try { c = dibujarDiploma(); } catch (e) { return { r: '<p>No pude dibujar el diploma en este navegador.</p>' }; }
    var url = c.toDataURL('image/png');
    var bajar = function () { var a = document.createElement('a'); a.href = url; a.download = 'diploma-museo-memoria-audiovisual.png'; document.body.appendChild(a); a.click(); a.remove(); };
    bajar();
    var acc = [{ txt: 'Descargar otra vez', fn: bajar }];
    if (navigator.share && navigator.canShare) acc.push({ txt: 'Compartir', fn: function () { c.toBlob(function (b) { var f = new File([b], 'diploma-museo.png', { type: 'image/png' }); if (navigator.canShare({ files: [f] })) navigator.share({ files: [f], title: 'Mi diploma del museo' }).catch(function () {}); }); } });
    Emo.poner('aplaude', 1500);
    return { r: '<p>🎓 ¡Aquí está tu diploma' + (nombre() ? ', ' + esc(nombre()) : '') + '! Ya se descargó.</p>' +
      '<img src="' + url + '" alt="Diploma de exploración del museo' + (nombre() ? ' para ' + esc(nombre()) : '') + ', con los sellos de las salas" style="width:100%;border-radius:8px;margin-top:6px">' +
      (nombre() ? '' : '<p style="opacity:.8">Para poner tu nombre dime «me llamo …» y vuelve a pedirlo.</p>'), acciones: acc };
  }, true);

  /* botones rápidos del modo explorador (en la sala, sin ficha ni recorrido) */
  MP.botones(function (ctx) {
    if (!explorador() || (ctx !== 'sala' && ctx !== 'sitio')) return null;
    return { id: 'explorador', botones: ctx === 'sitio' ? [['🛂 Mi pasaporte', 'mi pasaporte'], ['🎓 Mi diploma', 'mi diploma'], ['Juguemos trivia'], ['¿Qué puedo decirte?']] :
      [['🧭 Mis misiones', 'mis misiones'], ['🛂 Mi pasaporte', 'mi pasaporte'], ['🔍 Búsqueda del tesoro', 'búsqueda del tesoro'], ['Juguemos trivia'], ['🎓 Mi diploma', 'mi diploma']] };
  });

  /* ====================================================================
     ESTILOS
     ==================================================================== */
  var st = document.createElement('style'); st.id = 'mar-experiencias-estilos';
  st.textContent = [
    '.mar-anio{position:fixed;left:50%;top:14%;transform:translate(-50%,-10px);z-index:2147481000;pointer-events:none;text-align:center;opacity:0;transition:opacity .5s,transform .5s;',
    'font-family:Georgia,"Times New Roman",serif;color:#fff7e8;text-shadow:0 4px 24px rgba(0,0,0,.65)}',
    '.mar-anio strong{display:block;font-size:clamp(56px,10vw,120px);line-height:1;letter-spacing:.02em}',
    '.mar-anio span{display:block;margin-top:6px;font:600 clamp(15px,2vw,20px)/1.2 var(--mo-fuente);color:var(--mo-acento)}',
    '.mar-anio.is-visible{opacity:1;transform:translate(-50%,0)}',
    /* emociones de la mariposa */
    '.mona-orb.mar-emo--aplaude svg{animation:mar-aplaude .42s ease-in-out 4 !important}',
    '@keyframes mar-aplaude{50%{transform:scaleX(.5) scaleY(1.1)}}',
    '.mona-orb.mar-emo--feliz svg,.mona-orb.mar-emo--despierta svg{animation:mar-salta .7s cubic-bezier(.3,1.6,.5,1) 1 !important}',
    '@keyframes mar-salta{40%{transform:translateY(-9px) rotate(-8deg) scale(1.08)}}',
    '.mona-orb.mar-emo--escucha{animation:mar-escucha 1.5s ease-out infinite}',
    '.mona-orb.mar-emo--escucha svg{transform:rotate(-10deg) scale(1.06);transition:transform .3s}',
    '@keyframes mar-escucha{0%{box-shadow:0 0 0 0 var(--mo-acento)}100%{box-shadow:0 0 0 14px transparent}}',
    '.mona-orb.mar-emo--duerme svg{animation:mar-duerme 4s ease-in-out infinite !important;opacity:.6}',
    '@keyframes mar-duerme{50%{transform:rotate(14deg) scale(.92)}}',
    '.mar-zzz{display:none;position:absolute;right:-2px;top:-8px;font:700 13px/1 var(--mo-fuente);color:var(--mo-acento);pointer-events:none}',
    '.mona-orb.mar-emo--duerme .mar-zzz{display:block;animation:mar-zzz 2.4s ease-in infinite}',
    '@keyframes mar-zzz{0%{opacity:0;transform:translate(0,4px) scale(.7)}40%{opacity:1}100%{opacity:0;transform:translate(8px,-14px) scale(1.2)}}',
    '@media (prefers-reduced-motion: reduce){.mona-orb[class*="mar-emo--"],.mona-orb[class*="mar-emo--"] svg,.mona-orb .mar-zzz{animation:none !important}.mar-anio{transition:none}}',
    'html.a11y-anim-nada .mona-orb[class*="mar-emo--"],html.a11y-sin-movimiento .mona-orb[class*="mar-emo--"],html.a11y-anim-nada .mona-orb[class*="mar-emo--"] svg,html.a11y-sin-movimiento .mona-orb[class*="mar-emo--"] svg,html.a11y-anim-nada .mona-orb .mar-zzz,html.a11y-sin-movimiento .mona-orb .mar-zzz{animation:none !important}',
    'html.a11y-anim-nada .mar-anio,html.a11y-sin-movimiento .mar-anio{transition:none}'
  ].join('\n');
  document.head.appendChild(st);

  /* a niñas, niños y adolescentes Mar les ofrece el modo explorador una vez (a los demás no: lo pueden pedir) */
  if (!SITIO && u.edad() === 'joven' && !explorador() && u.ls('mar-explorador-ofrecido') !== '1') {
    var quietoEn = 0, ofertaT = setInterval(function () {
      var m = u.Mu();
      if (!m.sala || m.enPortada || M.abierto() || M.fichaAbierta() || document.querySelector('.mm-cine, .pp-telon')) { quietoEn = 0; return; }
      if (!quietoEn) { quietoEn = Date.now(); return; }
      if (Date.now() - quietoEn < 20000) return;
      clearInterval(ofertaT);
      if (explorador()) return;
      u.ls('mar-explorador-ofrecido', '1');
      Aviso.mostrar('<p>🧭 ¿Quieres ser <strong>explorador o exploradora</strong>? Cumple misiones en la sala, gana sellos en tu pasaporte y llévate tu diploma.</p>', [
        ['¡Sí, quiero misiones!', function () { M.preguntar('activa el modo explorador'); }],
        ['Ahora no', function () {}]
      ], 20000);
    }, 2000);
  }

  /* arranque: el paisaje sonoro sigue encendido si lo dejaste así */
  if (!SITIO && u.ls('mar-paisaje') === '1') setTimeout(function () { PS.encender(); }, 2500);
  /* BIBLIOTECA DE SONIDOS (solo ?debug=1): un paisaje de cada ambiente. Los ambientes se leen de PS.crear,
     así que uno nuevo (otro «k === '…'») aparece solo. */
  if (!SITIO && /[?&]debug=1\b/.test(location.search)) {
    var ambientes = []; String(PS.crear).replace(/k === '([a-z]+)'/g, function (_, k) { if (ambientes.indexOf(k) < 0) ambientes.push(k); });
    ambientes.forEach(function (k) {
      (window.SONOTECA = window.SONOTECA || []).push({ id: 'paisaje-' + k, grupo: 'Paisaje sonoro de Mar (mar-experiencias.js)', nombre: 'Ambiente «' + k + '» (15 s)', tocar: function () {
        var c = PS.crear([k, k]); if (!c) return;
        var t = setTimeout(function () { c.parar(); }, 15000);
        return { parar: function () { clearTimeout(t); c.parar(); } };
      } });
    });
  }

  window.MarExperiencias = { paisaje: PS, emociones: Emo, narrar: narrar, retos: retosDeSala, diploma: dibujarDiploma };
})();
