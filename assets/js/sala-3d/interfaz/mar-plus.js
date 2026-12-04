/* ======================================================================
   interfaz/mar-plus.js
   MAR PLUS · funciones extra de Mar, la mariposa guía (noviembre 2026)
   ----------------------------------------------------------------------
   Se carga sola desde tutorial-videojuego.js (en la portada, en Salas y en
   cada sala) y se conecta con window.Mar.extender(). Todo funciona dentro
   del navegador: no usa internet ni manda nada a la Fundación.

   1. RECORRIDO GUIADO COMPLETO (dentro de las salas)
      activa / desactiva · pausa · avance automático · siguiente · anterior
      repite esta parada · salta esta sección · ¿en qué parada voy?
      recorrido corto · recorrido completo · recorrido sobre <tema>
      más lento / más rápido (o «cada 20 segundos») · retomar donde te quedaste
   2. ÓRDENES NUEVAS
      huellas y flecha de rumbo (encender / apagar) · cierra la ficha, los juegos,
      la lista o todo · lee la ficha · deja de leer / pausa / sigue leyendo /
      lee más lento · guarda o quita de favoritas · mis favoritas · comparte esta
      obra · llévame a la obra más cercana que no he visto
   3. FÁCIL DE USAR
      botones rápidos según el momento · «¿qué puedo decirte?» · Alt + M para
      hablarle · «confírmame en voz» · modo manos libres («Mar, siguiente obra»)
   4. MAR TOMA LA INICIATIVA (sin estorbar)
      ofrece ayuda si llevas rato sin moverte · avisa de una fiesta próxima en la
      portada · «no me interrumpas» / «puedes sugerirme cosas»
   5. ACCESIBILIDAD
      ¿qué hay a mi alrededor? (con izquierda, derecha, al frente y metros)
      describe esta foto (usa la descripción de data.js y la puede leer en voz alta)
   6. APRENDER Y JUGAR
      trivia de 3 preguntas · dato curioso · búsqueda del tesoro (con pistas y
      «me rindo») · insignias
   7. CONTENIDO
      obras por década («fotos de los años 50») · fiestas al calendario del
      celular (.ics) · resumen de mi visita (copiar o compartir)
   MÓDULOS EXTRA (se cargan solos al final): mar-experiencias.js (narradora, línea del
      tiempo, paisaje sonoro, emociones, modo explorador) y mar-compartida.js (visita en
      grupo y a distancia). Se conectan con window.MarPlus.regla / .botones / .vocabulario.
   8. EQUIPO
      «exporta las preguntas sin respuesta» descarga un .txt
      Con ?debug=1: mar-depuracion.js («modo depuración»: completar la sala, hora y clima de prueba)
   Pruebas: abre cualquier página con ?probar-mar (casos «mas:…» en mar-pruebas.js).
   ====================================================================== */
(function () {
  'use strict';
  if (!window.Mar || typeof window.Mar.extender !== 'function' || window.MarPlus) return;

  var REGLAS = [];
  /* primero: true → la regla se revisa antes que todas (para frases más específicas de los módulos extra) */
  function regla(id, si, run, primero) { var r = { id: id, si: si, run: run }; if (primero) REGLAS.unshift(r); else REGLAS.push(r); }
  var modulo = {
    /* palabras que el corrector de Mar no debe «arreglar» */
    vocabulario: 'dato datos curioso curiosos curiosa curiosidad sorprendeme interesante resumen visita manos libres favoritas favoritos favorita guardadas guardala ' +
      'respuesta exporta exportar descarga descargar decada recuerdame recordatorio calendario agenda agendar agendala insignias insignia logros medallas ' +
      'trivia quiz preguntame examiname ronda tesoro busqueda pista rindo huellas pisadas huellitas flecha rumbo brujula ficha cierra cierrala cerrar comparte compartir ' +
      'compartela enlace link alrededor describe describeme describir parada paradas recorrido guiado guiada tour corto completo ruta automatico avance pausa pausala ' +
      'reanuda reanudar retoma retomar seccion salta saltate brinca brincate repite interrumpas interrumpir sugerir sugerirme sugiereme sugerencias sugieras confirma confirmame confirmes escuchame leyendo lectura ' +
      'callate lento lenta despacio rapido rapida cercana pendiente veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa desactiva desactivalo',
    clasificar: function (q, txt) {
      for (var i = 0; i < REGLAS.length; i++) {
        var r = REGLAS[i], ok = false;
        try { ok = !!r.si(q, txt); } catch (e) { ok = false; }
        if (ok) return { id: r.id, run: (function (rr) { return function () { return rr.run(q, txt); }; })(r) };
      }
      return null;
    }
  };
  var M = window.Mar.extender(modulo);
  var S3D = M.S3D || {}, SITIO = M.SITIO, X = M.X, esc = M.esc;

  /* ====================================================================
     UTILIDADES
     ==================================================================== */
  function Mu() { return S3D.Museo || window.Museo || {}; }
  function R() { return !SITIO && S3D.Recorrido ? S3D.Recorrido : null; }
  function recActivo() { var r = R(); try { return !!(r && r.activo()); } catch (e) { return false; } }
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  function ss(k, v) {
    try {
      if (v === undefined) return sessionStorage.getItem(k);
      if (v === null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v);
    } catch (e) {}
    return null;
  }
  function plano(html) {
    var d = document.createElement('div'); d.innerHTML = html;
    d.querySelectorAll('.mona-msj__acciones, .mar-mas').forEach(function (x) { x.remove(); });
    return d.textContent.replace(/[🦋✅🎉↶🏆🏅🎯🔍📖⭐💛🧭🎙️💡🧠📅🤫❌]/g, '').replace(/\s+/g, ' ').trim();
  }
  function textoDe(v) { return Array.isArray(v) ? v.join(' ') : String(v || ''); }
  function tituloDe(it) { return String((it && (it.nombre || it.titulo)) || 'Obra sin título').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function corto(t, n) { t = String(t); return t.length > n ? t.slice(0, n - 1).replace(/\s+\S*$/, '') + '…' : t; }
  function textoItem(it) { return ['titulo', 'nombre', 'descripcion', 'semblanza', 'rol', 'grupo', 'lugar', 'origen', 'anio', 'vida', 'alt'].map(function (k) { return textoDe(it && it[k]); }).join(' '); }
  function azar(l) { return l[Math.floor(Math.random() * l.length)]; }
  function barajar(l) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = l[i]; l[i] = l[j]; l[j] = t; } return l; }
  function capital(t) { t = String(t || ''); return t.charAt(0).toUpperCase() + t.slice(1); }
  function listo(txt, deshacer, opciones) { return M.listo(txt, deshacer, opciones); }
  function soloSala() {
    return { r: '<p>Eso funciona <strong>dentro de las salas</strong>. Entra a una y pídemelo ahí 🦋.</p>', ir: [['Ver las salas', 'salas.html']] };
  }
  function obraEl(it) { return X.elDeItem(it); }
  function irAObra(el) { if (el && S3D.irAObra) { M.cerrar(); try { S3D.irAObra(el, true); } catch (e) {} } }
  /* la obra de la que se habla: la de la ficha abierta o, si no hay, la más cercana */
  function itemActual() {
    var m = Mu();
    if (m.abierto && m.items && m.items[m.indice]) return m.items[m.indice];
    var el = X.cercana(7);
    return el && el.__obra ? el.__obra.item : null;
  }
  function sinObraCerca() { return { r: '<p>No tienes ninguna obra cerca. Acércate a una foto o pídeme «llévame a la siguiente obra».</p>' }; }
  function vozSala() { return !SITIO && S3D.Voz && S3D.Voz.disponible && S3D.Voz.disponible() ? S3D.Voz : null; }
  /* columna de indicadores abajo a la izquierda (manos libres, paisaje sonoro, visita compartida) */
  function chips() {
    var c = document.getElementById('mar-chips');
    if (!c) {
      c = document.createElement('div'); c.id = 'mar-chips'; c.className = 'mar-chips';
      c.setAttribute('role', 'region'); c.setAttribute('aria-label', 'Funciones de Mar activas');
      document.body.appendChild(c);
      window.addEventListener('resize', acomodarChips);
      setInterval(acomodarChips, 1000);
    }
    return c;
  }
  /* Los indicadores buscan un hueco libre abajo, entre los botones que ya hay (accesibilidad,
     mariposa, joystick, «Ver obra»…), para no tapar nada. Si abajo no cabe, suben a la siguiente franja. */
  var OBSTACULOS = '.a11y-launcher, .mona-orb, .mona-pill, .mt-joy, .mt-ver, .mt-mira, .mm-mapa, .mm-toque, .mar-aviso';
  function acomodarChips() {
    var c = document.getElementById('mar-chips'); if (!c) return;
    c.hidden = !c.children.length; if (c.hidden) return;
    var W = window.innerWidth, H = window.innerHeight, alto = Math.max(40, c.offsetHeight || 40), sep = 10;
    var obs = [];
    Array.prototype.forEach.call(document.querySelectorAll(OBSTACULOS), function (e) {
      if (c.contains(e)) return;
      var r = e.getBoundingClientRect();
      if (r.width && r.height && getComputedStyle(e).visibility !== 'hidden' && r.bottom > 0 && r.top < H) obs.push(r);
    });
    var necesita = Math.min(W - 24, Math.max(150, c.scrollWidth || 150));
    for (var fondo = 14; fondo < H * 0.6; fondo += 6) {
      var top = H - fondo - alto, bot = H - fondo, libres = [[12, W - 12]];
      obs.forEach(function (r) {
        if (r.bottom + 4 < top || r.top - 4 > bot) return;
        var a = r.left - sep, b = r.right + sep, nuevos = [];
        libres.forEach(function (g) { if (b <= g[0] || a >= g[1]) nuevos.push(g); else { if (a > g[0]) nuevos.push([g[0], a]); if (b < g[1]) nuevos.push([b, g[1]]); } });
        libres = nuevos;
      });
      var mejor = null;
      libres.forEach(function (g) { if (!mejor || g[1] - g[0] > mejor[1] - mejor[0]) mejor = g; });
      if (mejor && (mejor[1] - mejor[0] >= necesita || mejor[1] - mejor[0] >= 210)) {
        var ancho = mejor[1] - mejor[0];
        c.style.bottom = 'calc(' + fondo + 'px + env(safe-area-inset-bottom, 0px))';
        c.style.left = (mejor[0] + Math.max(0, (ancho - necesita) / 2)) + 'px';
        c.style.maxWidth = ancho + 'px';
        return;
      }
    }
  }
  var ICONOS = {
    audio: '<path d="M4 14v-2a8 8 0 0 1 16 0v2"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>',
    grupo: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>'
  };
  /* Un indicador: ícono · texto (que se puede tocar) · botón para apagar */
  function chip(op) {
    var el = document.createElement('div');
    el.className = 'mar-chip' + (op.clase ? ' ' + op.clase : ''); el.setAttribute('role', 'status');
    el.innerHTML = '<span class="mar-chip__ico" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONOS[op.ico] || '') + '</svg></span>' +
      '<button type="button" class="mar-chip__txt"></button>' +
      '<button type="button" class="mar-chip__x" aria-label="' + esc(op.cerrar || 'Apagar') + '" title="' + esc(op.cerrar || 'Apagar') + '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button>';
    var txt = el.querySelector('.mar-chip__txt');
    txt.addEventListener('click', function () { M.sClick(); if (op.alTocar) op.alTocar(); else M.abrirChat(); });
    el.querySelector('.mar-chip__x').addEventListener('click', function () { M.sClick(); if (op.alCerrar) op.alCerrar(); });
    chips().appendChild(el);
    var api = {
      el: el,
      texto: function (t, titulo) { txt.textContent = t; txt.title = titulo || t; txt.setAttribute('aria-label', titulo || t); setTimeout(acomodarChips, 0); return api; },
      quitar: function () { el.remove(); setTimeout(acomodarChips, 0); }
    };
    api.texto(op.texto || '', op.titulo);
    return api;
  }
  /* «Leer más»: el texto completo queda en el mensaje (así lo lee la voz y el lector de pantalla),
     pero se muestran pocas líneas hasta que tocas «Leer más». */
  function largo(html, lineas) {
    return '<div class="mar-largo" style="--l:' + (lineas || 5) + '">' + html + '</div><button type="button" class="mar-mas" aria-expanded="false">Leer más</button>';
  }
  /* el botón solo aparece si de verdad hay más texto escondido */
  setInterval(function () {
    Array.prototype.forEach.call(document.querySelectorAll('.mar-largo:not([data-medido])'), function (l) {
      if (!l.offsetParent || !l.clientHeight) return;                     /* aún no se ve: se mide después */
      l.setAttribute('data-medido', '');
      var b = l.nextElementSibling;
      if (b && b.classList.contains('mar-mas') && l.scrollHeight <= l.clientHeight + 2) { b.hidden = true; l.classList.add('is-abierto'); }
    });
  }, 500);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.mar-mas'); if (!b) return;
    var t = b.previousElementSibling; if (!t || !t.classList.contains('mar-largo')) return;
    var abierto = t.classList.toggle('is-abierto');
    b.setAttribute('aria-expanded', String(abierto)); b.textContent = abierto ? 'Leer menos' : 'Leer más';
  });
  function hoyLocal() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function factor() { try { return S3D.factorTiempo ? S3D.factorTiempo() : 1; } catch (e) { return 1; } }

  /* palabras de las órdenes */
  var PREG = /^(que es|que son|que significa|como funciona|como funcionan|como se usa|como uso|como activo|como quito|como pongo|como apago|para que sirve|para que sirven|explicame|que hace|que hacen|hay)\b/;
  function esPregunta(q) { return PREG.test(q); }
  var ON = /\b(activa|activar|activalo|activala|activame|enciende|encender|enciendelo|prende|prender|prendelo|pon|ponme|ponlo|ponla|poner|inicia|iniciar|iniciame|empieza|empezar|empecemos|comienza|comenzar|abre|abrir|quiero|hazme|haz|dame|arranca|arrancar|muestra|muestrame|vamos|llevame|regresa|vuelve a poner)\b/;
  var OFF_F = /\b(desactiva|desactivar|desactivalo|desactivala|apaga|apagar|apagalo|apagala|quita|quitar|quitalo|quitala|quitame|termina|terminar|terminalo|sal|salir|salte|salgo|salirme|salgamos|cierra|cerrar|cancela|cancelar|cancelalo|deten|detener|detenlo|acaba|acabar|finaliza|finalizar|ya no|oculta|ocultar|ocultalo|esconde|esconder|no quiero)\b/;
  function esOff(q) { return OFF_F.test(q) || (/\b(para|parar|paralo|sin)\b/.test(q) && !ON.test(q)); }
  var RX_GUIADO = /\b(recorrido guiado|recorrido guiada|visita guiada|visita con guia|tour|modo guiado|guiado|guiada|recorrido automatico)\b/;

  /* ====================================================================
     1. RECORRIDO GUIADO
     ==================================================================== */
  function controlesRec() {
    var r = R(); if (!r) return [];
    var ops = [
      { txt: 'Siguiente', fn: function () { r.siguiente(); return paradaTxt('Siguiente parada'); } },
      { txt: 'Anterior', fn: function () { r.anterior(); return paradaTxt('Parada anterior'); } }
    ];
    ops.push(r.autoActivo()
      ? { txt: 'Pausa', fn: function () { r.auto(false); return listo('Pausé el avance automático. Avanzas tú con «siguiente».'); } }
      : { txt: 'Avance automático', fn: function () { r.auto(true); return listo('Activé el avance automático.'); } });
    ops.push({ txt: 'Salir del recorrido', fn: function () { r.salir(); return listo('Salí del recorrido guiado.', function () { r.retomar(); }); } });
    return ops;
  }
  function paradaTxt(pre) {
    var r = R(), e = r && r.estado();
    return listo(pre + (e ? ': <strong>' + esc(e.titulo) + '</strong> (' + e.paso + ' de ' + e.total + ')' : '') + '.');
  }
  function activarRec(q) {
    var r = R(); if (!r) return soloSala();
    q = q || '';
    if (r.activo()) {
      var e = r.estado();
      return { r: '<p>Ya estás en el recorrido guiado' + (e ? ' (parada <strong>' + e.paso + ' de ' + e.total + '</strong>)' : '') + '.</p>', orden: true, opciones: controlesRec() };
    }
    M.llamar(S3D.Sonido, 'iniciar');
    var desde0 = /\b(principio|inicio|cero|de nuevo|nuevo|desde el comienzo|otra vez)\b/.test(q);
    var ultima = /\b(donde me quede|donde quede|ultima parada|retoma|retomar|reanuda|reanudar|continua|continuar)\b/.test(q);
    if (desde0) r.iniciar(0); else if (ultima && r.posGuardada()) r.retomar(); else r.continuar();
    var e2 = r.estado();
    return { r: '<p>✅ Empecé el recorrido guiado' + (e2 ? ' en la parada <strong>' + e2.paso + ' de ' + e2.total + '</strong>' : '') + '.</p>' +
        '<p>Dime «siguiente», «anterior», «pausa» o «sal del recorrido» cuando quieras.</p>',
      orden: true, deshacer: function () { r.salir(); }, cerrarLuego: true };
  }
  function haySoloRec(q) { return RX_GUIADO.test(q) || (recActivo() && /\b(recorrido|visita|tour)\b/.test(q)); }

  regla('rec-estado', function (q) {
    return /\b(en que parada|que parada|en cual parada|donde voy|cuantas paradas|cuanto (me )?falta del (recorrido|tour)|en que obra voy|como voy en el (recorrido|tour)|que numero de parada)\b/.test(q);
  }, function () {
    if (SITIO) return soloSala();
    var r = R(), e = r.estado();
    if (!e) return { r: '<p>Ahora no estás en el recorrido guiado.</p>', opciones: [{ txt: 'Activar el recorrido guiado', fn: function () { return activarRec(''); } }] };
    var faltan = e.total - e.paso;
    return { r: '<p>🧭 Vas en la parada <strong>' + e.paso + ' de ' + e.total + '</strong>' + (e.ruta ? ' de «' + esc(e.ruta) + '»' : '') + ': <strong>' + esc(e.titulo) + '</strong>.</p>' +
        '<p>' + (e.seccion ? esc(e.seccion) + ' · obra ' + e.posSec + ' de ' + e.totalSec + '. ' : '') +
        (faltan ? 'Te faltan ' + faltan + (faltan === 1 ? ' parada.' : ' paradas.') : '¡Es la última parada!') + ' ' +
        (e.auto ? 'El avance automático está activado (cada ' + e.segundos + ' segundos).' : 'Avanzas tú, con «siguiente».') + '</p>',
      opciones: controlesRec() };
  });

  regla('rec-corto', function (q) {
    return !esPregunta(q) && /\b(recorrido|visita|tour)( guiad[oa])? (corto|corta|rapido|rapida|breve|express|resumido|resumida)\b|\btengo poco tiempo\b|\blo mas importante de la sala\b/.test(q);
  }, function () {
    var r = R(); if (!r) return soloSala();
    if (r.activo()) r.salir();
    M.llamar(S3D.Sonido, 'iniciar');
    var n = r.corto();
    return { r: '<p>✅ Empecé el <strong>recorrido corto</strong>: ' + n + ' obras clave, una por sección.</p>', orden: true, deshacer: function () { r.salir(); }, cerrarLuego: true };
  });

  regla('rec-completo', function (q) {
    return !esPregunta(q) && /\b(recorrido|visita|tour)( guiad[oa])? (completo|completa|entero|entera|largo|larga|desde el principio)\b/.test(q) && !esOff(q);
  }, function () {
    var r = R(); if (!r) return soloSala();
    if (r.activo()) r.salir();
    M.llamar(S3D.Sonido, 'iniciar');
    r.iniciar(0);
    var e = r.estado();
    return { r: '<p>✅ Empecé el recorrido completo desde la primera parada' + (e ? ' (son ' + e.total + ')' : '') + '.</p>', orden: true, deshacer: function () { r.salir(); }, cerrarLuego: true };
  });

  regla('rec-velocidad', function (q) {
    var tema = RX_GUIADO.test(q) || /\b(avance|paradas|recorrido)\b/.test(q);
    return tema && /\b(mas lento|mas lenta|mas despacio|mas tiempo|mas rapido|mas rapida|menos tiempo|mas aprisa|velocidad|cada \d+ segundos)\b/.test(q) &&
      !/\b(camin\w*|gir\w*|camara|voz|lee|lectura|habla\w*)\b/.test(q);
  }, function (q) {
    var r = R(); if (!r) return soloSala();
    var antes = r.velocidad(), m = q.match(/cada (\d+) segundos/), nuevo;
    if (m) nuevo = +m[1] * 1000;
    else if (/\b(mas rapido|mas rapida|menos tiempo|mas aprisa)\b/.test(q)) nuevo = antes - 5000;
    else nuevo = antes + 5000;
    var ms = r.velocidad(nuevo);
    return listo('Ahora el avance automático pasa a la siguiente obra cada <strong>' + Math.round(ms / 1000) + ' segundos</strong>' +
      (r.activo() && r.autoActivo() ? '.' : ' cuando lo actives.'), function () { r.velocidad(antes); },
      r.activo() && !r.autoActivo() ? [{ txt: 'Activar el avance automático', fn: function () { r.auto(true); return listo('Activé el avance automático.'); } }] : null);
  });

  regla('rec-pausa', function (q) {
    return (recActivo() || RX_GUIADO.test(q)) && !esPregunta(q) &&
      /\b(pausa|pausalo|pausala|pausar|espera|esperame|no avances|deja de avanzar|deten el avance|para el avance|quita el avance automatico|desactiva el avance automatico|apaga el avance automatico|sin avance automatico)\b/.test(q) &&
      !/\b(lectura|leer|voz|video|musica|cancion)\b/.test(q);
  }, function () {
    var r = R(); if (!r) return soloSala();
    if (!r.activo()) return { r: '<p>No hay un recorrido guiado en marcha.</p>', opciones: [{ txt: 'Activar el recorrido guiado', fn: function () { return activarRec(''); } }] };
    if (!r.autoActivo()) return { r: '<p>El recorrido ya está en pausa: solo avanza cuando dices «siguiente».</p>', orden: true, opciones: controlesRec() };
    r.auto(false);
    return listo('Pausé el avance automático. Tú decides cuándo seguir: dime «siguiente».', function () { r.auto(true); });
  });

  regla('rec-auto', function (q) {
    if (esPregunta(q)) return false;
    if (/\b(avance automatico|avanza solo|avanzar solo|que avance solo|sigue solo|avanza sola|que avance sola)\b/.test(q)) return true;
    if (/\b(reanuda|reanudar|continua|continuar|sigue con|retoma|retomar) (el |la |mi )?(recorrido|tour|visita)\b/.test(q)) return true;
    return recActivo() && /^(reanuda|reanudalo|reanudar|play)$/.test(q);
  }, function (q) {
    var r = R(); if (!r) return soloSala();
    if (!r.activo()) return activarRec('retoma');
    if (r.autoActivo()) return { r: '<p>El avance automático ya está activado: cada ' + Math.round(r.velocidad() * factor() / 1000) + ' segundos pasamos a la siguiente obra.</p>', orden: true, opciones: controlesRec() };
    r.auto(true);
    return listo('Activé el avance automático: cada <strong>' + Math.round(r.velocidad() * factor() / 1000) + ' segundos</strong> pasamos a la siguiente obra. Espera si abres una ficha o si te estoy leyendo.', function () { r.auto(false); });
  });

  function temaDe(q) {
    var m = q.match(/\b(?:recorrido|visita|ruta|tour)(?: guiad[oa])? (?:de|sobre|por|del|de la|de los|de las|con|acerca de|solo de) (.+)$/) ||
            q.match(/\b(?:llevame|guiame|pasame|paseame) (?:solo )?por (?:todo lo de |todas las obras de |las obras de |lo de |todo lo que hay de |las fotos de )?(.+)$/);
    if (!m) return '';
    var t = m[1].replace(/^(el|la|los|las|un|una|lo|la sala de) /, '').trim();
    if (!t || /^(la sala|las salas|el museo|aqui|favor|todo|toda la sala|corto|corta|completo|completa|guiado|guiada)$/.test(t)) return '';
    return t;
  }
  var STOP_T = /^(para|como|esta|este|estos|estas|todo|toda|todas|todos|sobre|desde|hasta|donde|cuando|porque|tambien|obras|fotos|sala|salas|cosas)$/;
  regla('rec-tema', function (q) { return !esPregunta(q) && !!temaDe(q); }, function (q) {
    var t = temaDe(q);
    var toks = t.split(' ').filter(function (w) { return w.length >= 4 && !STOP_T.test(w); });
    if (!toks.length) toks = [t];
    var r = R();
    if (!r) {
      var ob = X.buscarObras(t), res = ob.length ? X.respObras(ob, t) : null;
      var base = '<p>Las rutas por tema se hacen <strong>dentro de las salas</strong>.' + (ob.length ? ' Esto encontré sobre «' + esc(t) + '»:' : '') + '</p>';
      return res ? { r: base + res.r, acciones: res.acciones } : { r: base, ir: [['Ver las salas', 'salas.html']] };
    }
    if (r.activo()) r.salir();
    var minimo = Math.max(1, Math.ceil(toks.length / 2));
    var n = r.porTema('Ruta: ' + capital(t), function (it) {
      var tx = ' ' + M.normalizar(textoItem(it)) + ' ', c = 0;
      toks.forEach(function (w) { if (tx.indexOf(' ' + w) !== -1) c++; });
      return c >= minimo;
    });
    if (n < 2) {
      var ob2 = X.buscarObras(t), res2 = ob2.length ? X.respObras(ob2, t) : null;
      return { r: '<p>No encontré suficientes obras sobre «' + esc(t) + '» en esta sala para armar una ruta.' + (res2 ? ' Esto es lo más parecido:' : '') + '</p>' + (res2 ? res2.r : ''), acciones: res2 ? res2.acciones : null };
    }
    M.llamar(S3D.Sonido, 'iniciar');
    return { r: '<p>✅ Armé la ruta <strong>«' + esc(capital(t)) + '»</strong> con ' + n + ' obras. ¡Vamos!</p>', orden: true, deshacer: function () { r.salir(); }, cerrarLuego: true };
  });

  regla('rec-desactivar', function (q) { return haySoloRec(q) && esOff(q) && !esPregunta(q); }, function () {
    var r = R(); if (!r) return soloSala();
    if (!r.activo()) return { r: '<p>El recorrido guiado no está activo.</p>', orden: true, opciones: [{ txt: 'Activarlo', fn: function () { return activarRec(''); } }] };
    r.salir();
    return listo('Salí del recorrido guiado. Ya puedes caminar libremente; si lo vuelves a activar, te ofrezco seguir donde te quedaste.', function () { r.retomar(); });
  });

  regla('rec-activar', function (q) { return RX_GUIADO.test(q) && !esPregunta(q) && (ON.test(q) || /^(recorrido guiado|visita guiada|tour|modo guiado)$/.test(q)); }, function (q) { return activarRec(q); });

  regla('rec-seccion', function (q) {
    return recActivo() && /\b(salta|saltate|brinca|brincate|siguiente|otra|pasa a la siguiente|cambia de|cambiame de) (esta |la |de )?seccion\b/.test(q);
  }, function () {
    var r = R();
    if (r.siguienteSeccion()) { var e = r.estado(); return listo('Pasé a la siguiente sección' + (e && e.seccion ? ': <strong>' + esc(e.seccion) + '</strong>' : '') + '.'); }
    return { r: '<p>Ya estás en la última sección del recorrido.</p>', orden: true };
  });

  regla('rec-repite', function (q) {
    return recActivo() && /\b(repite|repetir|repitela|otra vez|de nuevo|vuelve a)\b/.test(q) && /\b(parada|obra|esta|aqui|esto|llevarme|colocarme)\b/.test(q) && !/\b(lee|leer|leela)\b/.test(q);
  }, function () { var r = R(); r.repetir(); return listo('Te volví a colocar frente a la obra.'); });

  regla('rec-sig', function (q) {
    return recActivo() && !/\bseccion\b/.test(q) &&
      (/^(siguiente|la siguiente|adelante|avanza|sigue|continua|otra|la que sigue|proxima|la proxima|pasale|next|siguiente por favor)$/.test(q) ||
       /\b(siguiente|proxima) (obra|parada|foto|fotografia)\b|\bla que sigue\b|\bpasa a la siguiente\b/.test(q));
  }, function () {
    var r = R(), e0 = r.estado();
    if (e0 && e0.paso >= e0.total) return { r: '<p>Esta es la última parada del recorrido 🎉.</p>', opciones: [{ txt: 'Empezar de nuevo', fn: function () { r.iniciar(0); return listo('Volví a la primera parada.'); } }, { txt: 'Salir del recorrido', fn: function () { r.salir(); return listo('Salí del recorrido guiado.'); } }] };
    r.siguiente(); return paradaTxt('Siguiente parada');
  });

  regla('rec-ant', function (q) {
    return recActivo() && (/\b(anterior|atras|regresa|regresame|retrocede|la de antes|la pasada)\b/.test(q) || /^vuelve$/.test(q)) && !/\b(pagina|portada|inicio|salas|musica|volumen)\b/.test(q);
  }, function () { var r = R(); r.anterior(); return paradaTxt('Parada anterior'); });

  /* ====================================================================
     2. ÓRDENES NUEVAS
     ==================================================================== */
  /* --- huellas del piso --- */
  function huellasOn() { return !(S3D.CONFIG && S3D.CONFIG.huellasGuia === false); }
  function ponHuellas(si) {
    if (!S3D.CONFIG) return false;
    S3D.CONFIG.huellasGuia = !!si; ls('focine-huellas', si ? 'on' : 'off');
    if (!si && S3D.Huellas && S3D.Huellas.apagar) { try { S3D.Huellas.apagar(false); } catch (e) {} }
    if (si && S3D.Rumbo && !S3D.Rumbo.activo()) S3D.Rumbo.poner(true);
    return true;
  }
  regla('huellas', function (q) { return /\b(huellas|pisadas|huellitas|pasos del piso)\b/.test(q) && !esPregunta(q) && (ON.test(q) || esOff(q)); }, function (q) {
    if (SITIO || !S3D.CONFIG) return soloSala();
    var off = esOff(q), antes = huellasOn();
    if (antes === !off) return { r: '<p>Las huellas del piso ya están ' + (off ? 'apagadas' : 'encendidas') + '.</p>', orden: true };
    ponHuellas(!off);
    return listo(off ? 'Apagué las huellas del piso. La flecha de rumbo te sigue indicando el camino.' : 'Encendí las huellas del piso: síguelas hasta la siguiente obra.', function () { ponHuellas(antes); });
  });

  /* --- flecha de rumbo (brújula) --- */
  regla('flecha', function (q) {
    return /\b(flecha de rumbo|flecha guia|flecha de la guia|la flecha|brujula|rumbo|indicador de camino)\b/.test(q) &&
      !/\b(mouse|raton|puntero|cursor|teclado|tecla|teclas|grande|grandes|pequena|chica|tamano)\b/.test(q) && !esPregunta(q) && (ON.test(q) || esOff(q));
  }, function (q) {
    if (SITIO || !S3D.Rumbo) return soloSala();
    var off = esOff(q), antes = S3D.Rumbo.activo();
    if (antes === !off) return { r: '<p>La flecha de rumbo ya está ' + (off ? 'apagada' : 'encendida') + '.</p>', orden: true };
    S3D.Rumbo.poner(!off);
    return listo(off ? 'Apagué la flecha de rumbo (y con ella las huellas). Puedes explorar a tu aire.' : 'Encendí la flecha de rumbo: te señala la siguiente obra y a cuántos metros está.', function () { S3D.Rumbo.poner(antes); });
  });

  /* --- cerrar ventanas --- */
  regla('cerrar-todo', function (q) { return /\b(cierra|cerrar|quita|quitame) (todo|todas las ventanas|todos los paneles|las ventanas|todo lo abierto)\b/.test(q); }, function () {
    if (!SITIO) {
      try { if (S3D.cerrarModal) S3D.cerrarModal(); } catch (e) {}
      ['Juegos', 'Indice', 'Menu'].forEach(function (k) { M.llamar(S3D[k], 'cerrar'); });
      M.llamar(S3D.Visitas, 'cerrarRutas');
      try { if (S3D.Voz) S3D.Voz.detener(); } catch (e) {}
    }
    try { if (window.FocineA11y && typeof window.FocineA11y.cerrar === 'function') window.FocineA11y.cerrar(); } catch (e) {}
    return { r: '<p>✅ Cerré todo. Aquí sigo si me necesitas 🦋.</p>', orden: true, cerrarLuego: true };
  });
  function reglaCerrar(id, rx, nombre, abierto, cerrarFn) {
    regla(id, function (q) { return rx.test(q) && !/\bfavorit/.test(q); }, function () {
      if (SITIO) return soloSala();
      if (!abierto()) return { r: '<p>' + capital(nombre) + ' no está abierta.</p>', orden: true };
      cerrarFn();
      return { r: '<p>✅ Cerré ' + nombre + '.</p>', orden: true };
    });
  }
  reglaCerrar('cerrar-ficha', /\b(cierra|cerrar|cierrala|quita|quitala|sal de|salir de|salte de) (la |esta )?(ficha|obra|foto|fotografia|ventana de la obra)\b/, 'la ficha',
    function () { return M.fichaAbierta(); }, function () { try { S3D.cerrarModal(); } catch (e) {} });
  reglaCerrar('cerrar-juegos', /\b(cierra|cerrar|quita|sal de|salir de) (los |el )?(juegos|juego)\b/, 'la ventana de juegos',
    function () { try { return S3D.Juegos.abierto(); } catch (e) { return false; } }, function () { M.llamar(S3D.Juegos, 'cerrar'); });
  reglaCerrar('cerrar-lista', /\b(cierra|cerrar|quita) (la )?(lista de obras|lista|indice)\b/, 'la lista de obras',
    function () { try { return S3D.Indice.abierto(); } catch (e) { return false; } }, function () { M.llamar(S3D.Indice, 'cerrar'); });

  /* --- leer y controlar la voz --- */
  regla('leer-ficha', function (q) {
    return !SITIO && /\b(lee|leeme|leer|lea|leela|leemela)\b/.test(q) && /\b(ficha|obra|descripcion|foto|fotografia|esto|esta|semblanza)\b/.test(q) && !/\b(no|deja|para|ya no|mas lento|mas rapido|mas despacio)\b/.test(q);
  }, function () {
    var it = itemActual(); if (!it) return sinObraCerca();
    if (M.fichaAbierta()) { try { S3D.leerFicha(it); } catch (e) {} }
    else {
      try { S3D.abrirModal(it); } catch (e) {}
      if (!(S3D.A11Y && S3D.A11Y.audio)) setTimeout(function () { try { S3D.leerFicha(it); } catch (e) {} }, 700);
    }
    return { r: '<p>🔊 Te leo <strong>' + esc(tituloDe(it)) + '</strong>. Dime «deja de leer» o «pausa la lectura» cuando quieras.</p>', cerrarLuego: true, noGuardar: true };
  });
  regla('voz-parar', function (q) {
    return /\b(deja de leer|para de leer|ya no leas|no leas|callate|deja de hablar|ya no hables|deten la lectura|para la lectura|detener la lectura|detén la lectura|silencio por favor|calla|shh|shhh)\b/.test(q);
  }, function () {
    try { if (S3D.Voz) S3D.Voz.detener(); } catch (e) {}
    M.callarVoz();
    return { r: '<p>🤫 Listo, dejé de leer.</p>', noGuardar: true };
  });
  regla('voz-pausa', function (q) { return !SITIO && /\b(pausa|pausar|deten|espera) (la )?(lectura|voz)\b/.test(q); }, function () {
    var v = vozSala(); if (!v || !v.leyendo()) return { r: '<p>Ahora no estoy leyendo nada.</p>', noGuardar: true };
    v.pausar(); return { r: '<p>⏸ Pausé la lectura. Dime «sigue leyendo» para continuar.</p>', noGuardar: true };
  });
  regla('voz-sigue', function (q) { return !SITIO && /\b(sigue|continua|reanuda) (leyendo|la lectura|con la lectura)\b/.test(q); }, function () {
    var v = vozSala(); if (!v || !v.enPausa()) return { r: '<p>No hay ninguna lectura en pausa.</p>', noGuardar: true };
    v.reanudar(); return { r: '<p>▶ Sigo leyendo.</p>', noGuardar: true };
  });
  regla('voz-velocidad', function (q) {
    return !SITIO && (/\b(lee|leas|leer|habla|hables|voz|lectura)\b/.test(q) && /\b(mas lento|mas lenta|mas despacio|mas rapido|mas rapida|mas aprisa|velocidad normal)\b/.test(q));
  }, function (q) {
    var v = vozSala(); if (!v) return { r: '<p>Tu navegador no tiene voz para leer en voz alta.</p>' };
    var antes = (v.prefs && v.prefs.rate) || 1, nuevo;
    if (/normal/.test(q)) nuevo = 1;
    else if (/\b(mas rapido|mas rapida|mas aprisa)\b/.test(q)) nuevo = Math.min(1.6, antes + 0.15);
    else nuevo = Math.max(0.6, antes - 0.15);
    nuevo = Math.round(nuevo * 100) / 100;
    v.velocidad(nuevo);
    return listo('Ahora leo ' + (nuevo < 1 ? 'más despacio' : nuevo > 1 ? 'más rápido' : 'a velocidad normal') + ' (' + Math.round(nuevo * 100) + ' %).', function () { v.velocidad(antes); });
  });

  /* --- favoritas --- */
  function Fav() { return S3D.Favoritas || null; }
  function alternarFav(it) {
    var m = Mu(), b = document.querySelector('.mm-ficha-fav');
    if (m.abierto && m.items && m.items[m.indice] === it && b) b.click();
    else Fav().alternar(it);
    M.llamar(S3D.Indice, 'refrescar');
  }
  regla('fav-quitar', function (q) { return /\b(quita|quitala|quitar|borra|borrala|elimina|eliminala|saca|sacala)\b/.test(q) && /\bfavorit/.test(q); }, function () {
    if (SITIO || !Fav()) return soloSala();
    var it = itemActual(); if (!it) return sinObraCerca();
    if (!Fav().es(it)) return { r: '<p><strong>' + esc(tituloDe(it)) + '</strong> no está en tus favoritas.</p>', orden: true };
    alternarFav(it);
    return listo('Quité <strong>' + esc(tituloDe(it)) + '</strong> de tus favoritas.', function () { alternarFav(it); });
  });
  regla('fav-guardar', function (q) {
    return (/\b(guarda|guardala|guardalo|guardar|agrega|agregala|anade|anadela|marca|marcala|pon|ponla|mete|metela)\b/.test(q) && /\bfavorit/.test(q)) ||
      /\bme gusta (esta|esto|mucho esta|esta obra|esta foto)\b/.test(q) || /^(guardala|guarda esta obra|guarda esta|guarda esta foto)$/.test(q);
  }, function () {
    if (SITIO || !Fav()) return soloSala();
    var it = itemActual(); if (!it) return sinObraCerca();
    if (Fav().es(it)) return { r: '<p><strong>' + esc(tituloDe(it)) + '</strong> ya está en tus favoritas 💛.</p>', orden: true };
    alternarFav(it);
    return listo('Guardé <strong>' + esc(tituloDe(it)) + '</strong> en tus favoritas 💛. Las encuentras en la lista de obras, filtro «Favoritas».', function () { alternarFav(it); });
  });
  function favsDeSala() {
    var F = Fav(), vis = [], out = [];
    if (!F) return out;
    (Mu().obras || []).forEach(function (el) {
      var it = el.__obra && el.__obra.item;
      if (it && vis.indexOf(it) < 0) { vis.push(it); if (F.es(it)) out.push(el); }
    });
    return out;
  }
  regla('fav-lista', function (q) { return /\b(mis favoritas|mis obras favoritas|mis guardadas|obras guardadas|que guarde|cuales guarde|ver favoritas|ver mis favoritas|lista de favoritas|mis favoritos)\b/.test(q); }, function () {
    if (SITIO) {
      var html = '', ir = [];
      M.salasDelMuseo().forEach(function (s) {
        var n = 0; try { n = (JSON.parse(ls('focine-favs-sala-' + s.id) || '[]') || []).length; } catch (e) {}
        if (n) { html += '<li>Sala ' + M.romano(s.id) + ' · ' + esc(s.nombre) + ': <strong>' + n + '</strong></li>'; ir.push(['Ir a la sala ' + M.romano(s.id), 'sala-3d.html?sala=' + s.id]); }
      });
      if (!html) return { r: '<p>Todavía no guardas favoritas. Dentro de una sala, abre una obra y toca el corazón, o dime «guarda esta obra».</p>', ir: [['Ver las salas', 'salas.html']] };
      return { r: '<p>💛 Tus favoritas por sala:</p><ul style="margin:4px 0 0;padding-left:16px">' + html + '</ul>', ir: ir.slice(0, 3) };
    }
    var l = favsDeSala();
    if (!l.length) return { r: '<p>Todavía no guardas favoritas en esta sala. Frente a una obra dime «guarda esta obra» o toca el corazón de su ficha.</p>' };
    return { r: '<p>💛 Tienes <strong>' + l.length + '</strong> favorita' + (l.length === 1 ? '' : 's') + ' en esta sala:</p><ul style="margin:4px 0 0;padding-left:16px">' +
        l.slice(0, 6).map(function (el) { return '<li>' + esc(tituloDe(el.__obra.item)) + '</li>'; }).join('') + '</ul>',
      acciones: l.slice(0, 3).map(function (el) { return { txt: 'Llévame a «' + corto(tituloDe(el.__obra.item), 24) + '»', fn: function () { irAObra(el); } }; })
        .concat([{ txt: 'Abrir la lista de obras', fn: function () { M.cerrar(); M.llamar(S3D.Indice, 'abrir'); } }]) };
  });

  /* --- compartir --- */
  function copiar(t) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t); } catch (e) {}
    return new Promise(function (ok, mal) {
      try { var a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;left:-9999px'; document.body.appendChild(a); a.select(); var b = document.execCommand('copy'); a.remove(); if (b) ok(); else mal(); } catch (e) { mal(e); }
    });
  }
  function compartirTexto(titulo, texto, url) {
    if (M.ESTA_TACTIL && navigator.share) { navigator.share({ title: titulo, text: texto, url: url }).catch(function () {}); return 'share'; }
    copiar(url ? texto + ' ' + url : texto).catch(function () {});
    return 'copia';
  }
  regla('compartir', function (q) { return !/^(como|donde|puedo|se puede|cuando)\b/.test(q) && /\b(comparte|compartir|compartela|compartelo|comparteme|pasame el enlace|copia el enlace|dame el enlace|el link|enlace de esta|enlace de la obra|mandale esta obra)\b/.test(q); }, function () {
    if (SITIO) {
      var u = location.href.split('#')[0], modo = compartirTexto(document.title, 'Te comparto el Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán', u);
      return { r: modo === 'share' ? '<p>✅ Abrí el menú para compartir el museo.</p>' : '<p>✅ Copié el enlace del museo. Pégalo donde quieras:</p><p style="word-break:break-all;opacity:.8">' + esc(u) + '</p>', orden: true };
    }
    var it = itemActual(); if (!it) return sinObraCerca();
    var b = document.querySelector('.mm-ficha-comp');
    if (M.fichaAbierta() && b) { b.click(); return { r: '<p>✅ Listo: ' + (M.ESTA_TACTIL && navigator.share ? 'abrí el menú para compartir' : 'copié el enlace de') + ' <strong>' + esc(tituloDe(it)) + '</strong>.</p>', orden: true }; }
    var m = Mu(), n = (m.todos || []).indexOf(it) + 1;
    var url = location.href.split('#')[0].split('?')[0] + '?sala=' + (m.sala ? m.sala.id : 1) + (n > 0 ? '&obra=' + n : '');
    var modo2 = compartirTexto(tituloDe(it), tituloDe(it) + ' — Museo Digital de la Memoria Audiovisual', url);
    return { r: modo2 === 'share' ? '<p>✅ Abrí el menú para compartir <strong>' + esc(tituloDe(it)) + '</strong>.</p>' :
      '<p>✅ Copié el enlace de <strong>' + esc(tituloDe(it)) + '</strong>. Pégalo donde quieras:</p><p style="word-break:break-all;opacity:.8">' + esc(url) + '</p>', orden: true };
  });

  /* --- la obra más cercana que no has visto --- */
  regla('cercana-pendiente', function (q) {
    return (/\b(mas cercana|mas cerca|cerca de aqui|cerquita)\b/.test(q) && /\b(no he visto|me falta|me faltan|pendiente|sin ver|que no conozco|nueva)\b/.test(q)) || /\bobra (mas )?cercana\b/.test(q);
  }, function () {
    if (SITIO) return soloSala();
    var el = null; try { el = S3D.pendienteCercana ? S3D.pendienteCercana() : null; } catch (e) {}
    if (!el) return { r: '<p>🎉 No encontré obras pendientes cerca: ¡parece que ya las viste todas!</p>' };
    irAObra(el);
    return { r: '<p>✅ Te llevé a <strong>' + esc(tituloDe(el.__obra && el.__obra.item)) + '</strong>.</p>', orden: true, noGuardar: true };
  });

  /* ====================================================================
     3. FÁCIL DE USAR
     ==================================================================== */
  var HAY_VOZ = !!(window.SpeechRecognition || window.webkitSpeechRecognition);
  regla('ayuda', function (q) {
    return /^(ayuda|que puedo decirte|que te puedo decir|que puedo pedirte|que te puedo pedir|que ordenes entiendes|que ordenes|comandos|que sabes hacer|que puedes hacer|que mas puedes hacer|que mas sabes hacer|como te uso|como te hablo|menu de ordenes|lista de ordenes|que te digo)$/.test(q) ||
      /\b(que puedo decirte|que puedes hacer|que sabes hacer|lista de ordenes|que ordenes entiendes)\b/.test(q);
  }, function () {
    var g = function (t, l) { return '<p style="margin:8px 0 2px"><strong>' + t + '</strong></p><p style="margin:0;opacity:.85">' + l.map(function (x) { return '«' + x + '»'; }).join(' · ') + '</p>'; };
    var html = '<p>Puedes escribirme o dictarme cosas como estas:</p>';
    if (!SITIO) {
      html += g('🧭 Recorrido guiado', ['activa el recorrido guiado', 'siguiente', 'anterior', 'pausa', 'avance automático', '¿en qué parada voy?', 'recorrido corto', 'recorrido sobre las fiestas', 'sal del recorrido']) +
        g('🚶 Moverte', ['llévame a la siguiente obra', 'la más cercana que no he visto', '¿qué hay a mi alrededor?', 'apaga las huellas', 'quita la flecha']) +
        g('🖼️ Las obras', ['¿qué es esto?', 'lee la ficha', 'describe esta foto', 'guarda esta obra en favoritas', 'mis favoritas', 'comparte esta obra', 'cierra la ficha']) +
        g('✨ Experiencias', ['cuéntame la historia de las parteras', 'historias', 'llévame por los años'].concat(edad() === 'joven' ? ['activa el modo explorador', 'mis misiones', 'mi diploma'] : edad() === 'mayor' ? ['¿lo reconoces?'] : [])) +
        g('👥 Visita compartida', ['crea una visita en grupo', 'unirme a la visita K7Q2M', 'mira esto', 'dile al grupo que…', 'trivia para el grupo', 'deja de seguir']);
    } else {
      html += g('🏛️ El museo', ['¿qué salas hay?', 'llévame a la sala 1', '¿cuál es la próxima fiesta?', 'agrega la Navidad a mi calendario', 'fotos de los años 50']);
      html += g('✨ Experiencias', ['cuéntame la historia de las parteras', 'historias', 'línea del tiempo'].concat(edad() === 'joven' ? ['activa el modo explorador', 'mi pasaporte'] : []).concat(['me llamo Ana']));
    }
    html += g('🔊 Voz y lectura', ['quiero que me lea', 'deja de leer', 'lee más lento', 'confírmame en voz', 'activa manos libres']) +
      g('👁️ Ver mejor', ['pon la letra más grande', 'activa el modo oscuro', 'quita las animaciones', 'me mareo']) +
      g('🎲 Jugar y aprender', ['juguemos trivia', 'dato curioso'].concat(SITIO ? [] : ['búsqueda del tesoro']).concat(edad() === 'joven' ? ['mis insignias'] : [])) +
      g('📋 Tu visita', ['resumen de mi visita', 'no me interrumpas']);
    if (HAY_VOZ && !M.ESTA_TACTIL) html += '<p style="margin-top:8px;opacity:.8">Atajo: <kbd>Alt</kbd> + <kbd>M</kbd> para hablarme con el micrófono.</p>';
    var ej = edad() === 'joven' ? (SITIO ? ['Activa el modo explorador', 'Juguemos trivia', 'Dato curioso'] : ['Activa el modo explorador', 'Búsqueda del tesoro', 'Juguemos trivia'])
      : edad() === 'mayor' ? (SITIO ? ['¿Qué salas hay?', 'Historias', 'Resumen de mi visita'] : ['Léeme la ficha', 'Activa el recorrido guiado', '¿Lo reconoces?'])
      : (SITIO ? ['¿Qué salas hay?', 'Historias', 'Juguemos trivia', 'Resumen de mi visita'] : ['Activa el recorrido guiado', 'Historias', '¿Qué hay a mi alrededor?', 'Juguemos trivia']);
    return { r: html, acciones: ej.map(function (t) { return { txt: t, fn: function () { M.preguntar(t); } }; }) };
  });

  regla('confirma-off', function (q) { return /\b(no|ya no|deja de|sin)\b.*\bconfirm/.test(q); }, function () {
    ls('mar-confirma', null);
    return { r: '<p>✅ Listo, ya no confirmo en voz cada cambio.</p>' };
  });
  regla('confirma-on', function (q) { return /\b(confirma|confirmame|avisame|dime)\b.*\b(en voz|con voz|en voz alta|hablando)\b/.test(q); }, function () {
    ls('mar-confirma', '1');
    M.hablar('Listo. Te diré en voz alta cada cambio que haga.');
    return { r: '<p>✅ Listo: te diré <strong>en voz alta</strong> cada cambio que haga. Para quitarlo: «ya no confirmes en voz».</p>' };
  });

  /* --- manos libres: di «Mar» y tu pregunta --- */
  var ML = {
    activo: false, rec: null, armado: 0, pausaHasta: 0, ind: null,
    C: window.SpeechRecognition || window.webkitSpeechRecognition || null,
    encender: function () {
      if (!this.C) return false;
      this.activo = true; ss('mar-manos', '1'); this.indicador(true); this.iniciar(); return true;
    },
    apagar: function () {
      this.activo = false; ss('mar-manos', null);
      try { if (this.rec) this.rec.abort(); } catch (e) {}
      this.rec = null; this.indicador(false);
    },
    pausar: function (ms) { this.pausaHasta = Date.now() + ms; try { if (this.rec) this.rec.abort(); } catch (e) {} },
    iniciar: function () {
      var self = this;
      if (!this.activo || this.rec || document.hidden) return;
      if (Date.now() < this.pausaHasta) { setTimeout(function () { self.iniciar(); }, this.pausaHasta - Date.now() + 80); return; }
      var r; try { r = new this.C(); } catch (e) { return; }
      r.lang = 'es-MX'; r.continuous = true; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = function (e) { for (var i = e.resultIndex; i < e.results.length; i++) if (e.results[i].isFinal) self.oir(e.results[i][0].transcript); };
      r.onerror = function (e) {
        if (e && (e.error === 'not-allowed' || e.error === 'service-not-allowed')) {
          self.apagar();
          M.mostrar({ r: '<p>No tengo permiso para usar el micrófono, así que apagué el modo manos libres. Revisa el candado junto a la dirección de la página.</p>' });
        }
      };
      r.onend = function () { self.rec = null; if (self.activo) setTimeout(function () { self.iniciar(); }, 400); };
      this.rec = r;
      try { r.start(); } catch (e) { this.rec = null; }
    },
    oir: function (t) {
      if (window.speechSynthesis && window.speechSynthesis.speaking) return;      /* no escucharse a sí misma */
      var n = M.normalizar(t).trim();
      var m = n.match(/^(?:oye |hola )?(?:mar|mariposa)\b(.*)$/);
      if (m) {
        var resto = String(t).replace(/^\s*(oye\s+|hola\s+)?(mar|mariposa)[\s,.:;!¡¿?]*/i, '').trim();
        if (!resto) { this.armado = Date.now(); M.abrirChat(); M.hablar('¿Sí? Te escucho.'); return; }
        this.enviar(resto); return;
      }
      if (this.armado && Date.now() - this.armado < 8000) { this.armado = 0; this.enviar(String(t).trim()); }
    },
    enviar: function (txt) { M.preguntar(txt); ganar('voz'); },
    indicador: function (si) {
      var self = this;
      if (si && !this.ind) this.ind = chip({ ico: 'mic', clase: 'mar-chip--oye', texto: 'Di «Mar…»', titulo: 'Manos libres activo: di «Mar» y lo que necesites', cerrar: 'Apagar manos libres', alCerrar: function () { self.apagar(); } });
      else if (!si && this.ind) { this.ind.quitar(); this.ind = null; }
    }
  };
  document.addEventListener('visibilitychange', function () { if (!document.hidden && ML.activo) ML.iniciar(); });
  /* si tocan el micrófono del chat, manos libres se hace a un lado un momento (dos micrófonos no pueden oír a la vez) */
  document.addEventListener('click', function (e) { if (ML.activo && e.target && e.target.closest && e.target.closest('.mona-mic')) ML.pausar(12000); }, true);

  regla('manos-off', function (q) { return /\b(manos libres|escuchame siempre|modo voz)\b/.test(q) && esOff(q); }, function () {
    if (!ML.activo) return { r: '<p>El modo manos libres no está activo.</p>' };
    ML.apagar();
    return { r: '<p>✅ Apagué el modo manos libres. El micrófono ya no está escuchando.</p>' };
  });
  regla('manos-on', function (q) { return /\b(manos libres|escuchame siempre|escuchame todo el tiempo|modo voz)\b/.test(q) && !esPregunta(q); }, function () {
    if (!ML.C) return { r: '<p>Tu navegador no permite usar el micrófono para hablarme. Prueba con Chrome o Edge.</p>' };
    if (ML.activo) return { r: '<p>El modo manos libres ya está activo: di «Mar» y lo que necesites.</p>' };
    ML.encender();
    return { r: '<p>✅ Activé el <strong>modo manos libres</strong>. Di «Mar» y lo que necesites, por ejemplo: «Mar, siguiente obra» o «Mar, ¿qué hay a mi alrededor?».</p>' +
      '<p style="opacity:.75;font-size:.9em">Mientras esté activo, tu navegador escucha el micrófono para reconocer tu voz (en Chrome y Edge lo hace con el servicio de voz de Google o Microsoft). El museo no graba ni guarda el audio. Para apagarlo: «Mar, apaga manos libres» o el botón «Apagar».</p>' };
  });

  /* Alt + M: hablarle a Mar */
  window.addEventListener('keydown', function (e) {
    if (!(e.altKey && e.code === 'KeyM')) return;
    e.preventDefault();
    M.abrirChat();
    setTimeout(function () {
      var p = M.panel(); if (!p) return;
      var b = p.querySelector('.mona-mic');
      if (b && b.getAttribute('aria-pressed') !== 'true') b.click();
      else { var inp = p.querySelector('.mona-form input'); if (inp) inp.focus(); }
    }, 260);
  }, true);

  /* ====================================================================
     4. MAR TOMA LA INICIATIVA (sin estorbar)
     ==================================================================== */
  function quieta() { return ls('mar-quieta') === '1'; }
  regla('quieta-on', function (q) { return /\b(no me interrumpas|deja de sugerir|no me sugieras|no me des sugerencias|no me molestes|deja de molestar|ya no me sugieras|no me hables si no te hablo)\b/.test(q); }, function () {
    ls('mar-quieta', '1'); Aviso.quitar();
    return { r: '<p>✅ Entendido: no te interrumpo. Solo hablo cuando me toques. Para que vuelva a sugerirte cosas: «puedes sugerirme cosas».</p>' };
  });
  regla('quieta-off', function (q) { return /\b(puedes sugerirme|dame sugerencias|vuelve a sugerir|sugiereme cosas|avisame cosas|puedes interrumpirme|ya puedes sugerir)\b/.test(q); }, function () {
    ls('mar-quieta', null);
    return { r: '<p>✅ Listo: de vez en cuando te sugeriré algo útil, sin estorbar.</p>' };
  });

  /* LA BURBUJA DE MAR COMO UN PENSAMIENTO (dic. 2026)
     Sale del círculo de Mar: tres burbujitas suben desde la mariposa (de la más chica a la más
     grande) y luego se abre la nube con el mensaje. MarNube.colocar(el) la acomoda sobre el
     círculo, a la vista y sin salirse de la pantalla; también la usa la burbuja del celular. */
  var Nube = {
    colocar: function (el) {
      if (!el || !el.parentNode) return;
      Array.prototype.forEach.call(el.querySelectorAll('.mar-pensar'), function (p) { p.remove(); });
      var orb = M.orbe ? M.orbe() : null;
      if (!orb || !orb.offsetParent) orb = document.querySelector('.mona-orb.is-visible');
      var rc = orb && orb.offsetParent ? orb.getBoundingClientRect() : null;
      if (!rc || !rc.width) { el.classList.add('mar-nube--sola'); return; }
      el.classList.remove('mar-nube--sola');
      var vw = window.innerWidth;
      el.style.right = 'auto'; el.style.bottom = 'auto';
      var caja = el.querySelector('.mar-aviso__nube') || el, bw = caja.offsetWidth, bh = caja.offsetHeight;   /* se mide la nube, no el contenedor */
      var ox = rc.left + rc.width / 2, oy = rc.top + 2;
      var hueco = 54;                                   /* espacio para las burbujitas */
      var left = Math.min(vw - bw - 10, Math.max(10, ox - bw + 64));
      var top = Math.max(10, oy - hueco - bh);
      el.style.left = Math.round(left) + 'px'; el.style.top = Math.round(top) + 'px';
      var ax = Math.min(bw - 34, Math.max(34, ox - left - 22)), ay = bh - 4;   /* de la nube… */
      var bx = ox - left, by = oy - top;                                      /* …al círculo */
      [[0.3, 16], [0.6, 11], [0.86, 7]].forEach(function (d, i) {
        var sp = document.createElement('span'); sp.className = 'mar-pensar mar-pensar--' + (i + 1); sp.setAttribute('aria-hidden', 'true');
        sp.style.width = sp.style.height = d[1] + 'px';
        sp.style.left = Math.round(ax + (bx - ax) * d[0] - d[1] / 2) + 'px';
        sp.style.top = Math.round(ay + (by - ay) * d[0] - d[1] / 2) + 'px';
        el.appendChild(sp);
      });
      el.style.setProperty('--mar-ox', Math.round(ax) + 'px');
    }
  };
  window.MarNube = Nube;

  var Aviso = {
    el: null, t: null,
    mostrar: function (html, botones, ms) {
      if (M.abierto()) return false;
      this.quitar();
      var el = document.createElement('div'); el.className = 'mar-aviso'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite');
      var txt = String(html).replace(/(<p>)\s*🦋\s*/, '$1');
      el.innerHTML = '<div class="mar-aviso__nube"><button type="button" class="mar-aviso__x" aria-label="Cerrar">×</button>' +
        '<p class="mar-aviso__quien"><span class="mar-aviso__ala" aria-hidden="true">🦋</span>Mar · tu guía</p>' +
        '<div class="mar-aviso__txt">' + txt + '</div><div class="mar-aviso__btns"></div></div>';
      var cont = el.querySelector('.mar-aviso__btns'), self = this;
      (botones || []).forEach(function (b) {
        var x = document.createElement('button'); x.type = 'button'; x.textContent = b[0];
        x.addEventListener('click', function () { M.sClick(); self.quitar(); try { b[1](); } catch (e) {} });
        cont.appendChild(x);
      });
      el.querySelector('.mar-aviso__x').addEventListener('click', function () { self.quitar(); });
      document.body.appendChild(el); this.el = el;
      Nube.colocar(el);
      /* se vuelve a medir en el cuadro siguiente (letras ya cargadas) antes de mostrarla */
      requestAnimationFrame(function () { if (self.el !== el) return; Nube.colocar(el); el.classList.add('is-visible'); });
      if (M.leerAuto()) M.hablar(plano(html));
      this.t = setTimeout(function () { self.quitar(); }, (ms || 15000) * factor());
      return true;
    },
    quitar: function () { clearTimeout(this.t); if (this.el) { this.el.remove(); this.el = null; } }
  };
  window.addEventListener('resize', function () { if (Aviso.el) Nube.colocar(Aviso.el); }, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && Aviso.el) Aviso.quitar(); });
  document.addEventListener('mar-panel', function () { Aviso.quitar(); });

  /* en la sala: si llevas rato sin moverte ni girar, Mar ofrece ayuda (máx. 3 veces y con 4 min de espacio) */
  function direccion() {
    try { var c = document.querySelector('[camera]'), cam = c.getObject3D('camera'), v = new THREE.Vector3(); cam.getWorldDirection(v); return v; } catch (e) { return null; }
  }
  if (!SITIO) {
    var ultP = null, ultD = null, quietoDesde = Date.now(), ofrecidas = 0, ultOferta = 0;
    setInterval(function () {
      if (document.hidden) return;
      var p = X.posCam(), d = direccion(); if (!p) return;
      var movio = !ultP || Math.abs(p.x - ultP.x) + Math.abs(p.z - ultP.z) > 0.3 || (d && ultD && Math.abs(d.x - ultD.x) + Math.abs(d.z - ultD.z) > 0.12);
      ultP = { x: p.x, z: p.z }; if (d) ultD = { x: d.x, z: d.z };
      var m = Mu();
      if (movio || quieta() || M.abierto() || M.fichaAbierta() || recActivo() || M.enPortada() || m.enPortada) { quietoDesde = Date.now(); return; }
      if (Date.now() - quietoDesde > 75000 && ofrecidas < 3 && Date.now() - ultOferta > 240000) {
        ofrecidas++; ultOferta = Date.now(); quietoDesde = Date.now();
        Aviso.mostrar('<p>🦋 ¿Te ayudo? Puedo llevarte a la siguiente obra o guiarte por toda la sala.</p>', [
          ['Llévame a la siguiente obra', function () { M.llamar(S3D.Rumbo, 'llevar'); }],
          ['Recorrido guiado', function () { M.preguntar('activa el recorrido guiado'); }],
          ['No me interrumpas', function () { ls('mar-quieta', '1'); }]
        ]);
      }
    }, 5000);
  }

  /* en la portada: aviso de una fiesta cercana (una vez al día, si faltan 7 días o menos) */
  if (SITIO && M.PAGINA === 'inicio') {
    var intentos = 0, hoy = hoyLocal();
    var vigilarFiesta = setInterval(function () {
      intentos++;
      if (intentos > 40 || quieta() || ls('mar-fiesta-aviso') === hoy) { clearInterval(vigilarFiesta); return; }
      var orb = M.orbe(); if (!orb || !orb.offsetParent || M.abierto()) return;
      clearInterval(vigilarFiesta);
      var prox = proximaFiesta(); if (!prox || prox.n > 7) return;
      ls('mar-fiesta-aviso', hoy);
      Aviso.mostrar('<p>📅 ' + (prox.n === 0 ? '¡Hoy es <strong>' + esc(prox.f[0]) + '</strong>!' : prox.n === 1 ? 'Mañana es <strong>' + esc(prox.f[0]) + '</strong>.' : 'Faltan <strong>' + prox.n + ' días</strong> para <strong>' + esc(prox.f[0]) + '</strong> (' + X.fechaF(prox.f) + ').') + '</p>', [
        ['Agregar a mi calendario', function () { descargarIcs(prox.f); }],
        ['Ver las fiestas', function () { M.preguntar('¿Cuál es la próxima fiesta?'); }]
      ], 14000);
    }, 1500);
  }

  /* ====================================================================
     5. ACCESIBILIDAD: alrededor y describir
     ==================================================================== */
  function lado(cam, dir, v) {
    if (!dir) return '';
    var dx = v.x - cam.x, dz = v.z - cam.z, fx = dir.x, fz = dir.z;
    var s = fz * dx - fx * dz, c = fx * dx + fz * dz, a = Math.atan2(s, c) * 180 / Math.PI;
    if (Math.abs(a) < 35) return 'Al frente';
    if (Math.abs(a) > 145) return 'Detrás de ti';
    return a > 0 ? 'A tu izquierda' : 'A tu derecha';
  }
  function cercanas(maxM) {
    var p = X.posCam(), out = [], vistos = [];
    if (!p || !window.THREE) return out;
    var v = new THREE.Vector3();
    (Mu().obras || []).forEach(function (el) {
      if (!el.__obra || !el.object3D) return;
      var it = el.__obra.item; if (!it || vistos.indexOf(it) >= 0) return;
      el.object3D.getWorldPosition(v);
      var d = Math.sqrt((v.x - p.x) * (v.x - p.x) + (v.z - p.z) * (v.z - p.z));
      if (d <= maxM) { vistos.push(it); out.push({ el: el, it: it, d: d, x: v.x, z: v.z }); }
    });
    out.sort(function (a, b) { return a.d - b.d; });
    return out;
  }
  regla('alrededor', function (q) {
    return /\b(alrededor|a mi lado|cerca de mi|por aqui cerca|aqui cerca|a mis lados)\b/.test(q) && /\b(que hay|describe|describeme|dime|que tengo|que veo|que esta|cuentame|hay)\b/.test(q) ||
      /\bdescribe (el lugar|la sala|donde estoy)\b|\bdonde estoy parado\b|\bque hay cerca\b/.test(q);
  }, function () {
    if (SITIO) return soloSala();
    var p = X.posCam(), dir = direccion(), l = cercanas(12).slice(0, 6);
    if (!l.length) return { r: '<p>No hay obras a menos de 12 metros de ti. Pídeme «llévame a la siguiente obra» o «activa el recorrido guiado».</p>' };
    var sec = ''; try { sec = S3D.textoBloque && S3D.bloqueDe ? S3D.textoBloque(S3D.bloqueDe(l[0].el)) : ''; } catch (e) { sec = ''; }
    var html = '<p>' + (sec ? 'Estás en <strong>' + esc(sec.toLowerCase().replace(/^s/, 'la s')) + '</strong>. ' : '') + 'A tu alrededor:</p><ul style="margin:4px 0 0;padding-left:16px">' +
      l.map(function (o) {
        return '<li><strong>' + lado(p, dir, o) + '</strong>, a ' + Math.max(1, Math.round(o.d)) + ' m: ' + esc(corto(tituloDe(o.it), 60)) +
          ' <span style="opacity:.7">(' + X.tipoTxt(o.it) + (X.visto(o.it) ? ', ya la viste' : '') + ')</span></li>';
      }).join('') + '</ul>';
    return { r: html, acciones: l.slice(0, 3).map(function (o) { return { txt: 'Llévame a «' + corto(tituloDe(o.it), 22) + '»', fn: function () { irAObra(o.el); } }; }) };
  });
  regla('describir', function (q) {
    return !SITIO && /\b(describe|describeme|describir|describemela|como es|que se ve en|que aparece en|que muestra|que hay en)\b/.test(q) && /\b(foto|fotografia|imagen|obra|cuadro|esto|esta|video)\b/.test(q) && !/\balrededor\b/.test(q);
  }, function () {
    var it = itemActual(); if (!it) return sinObraCerca();
    var alt = textoDe(it.alt || it.audiodescripcion).trim(), desc = textoDe(it.descripcion || it.semblanza).replace(/\s+/g, ' ').trim();
    if (!alt && !desc) return { r: '<p>Esta obra todavía no tiene descripción. Ábrela para ver su ficha.</p>', acciones: [{ txt: 'Abrir la obra', fn: function () { M.cerrar(); try { S3D.abrirModal(it); } catch (e) {} } }] };
    var html = '<p><strong>' + esc(tituloDe(it)) + '</strong> · <span style="opacity:.75">' + X.tipoTxt(it) + (it.anio ? ', ' + esc(it.anio) : '') + '</span></p>' +
      largo((alt ? '<p><strong>Lo que se ve:</strong> ' + esc(alt) + '</p>' : '') + (desc ? '<p>' + esc(desc) + '</p>' : ''), 8);
    return { r: html, acciones: [
      { txt: '🔊 Léemelo', fn: function () { M.hablar(plano(html)); } },
      { txt: 'Abrir la obra', fn: function () { M.cerrar(); try { S3D.abrirModal(it); } catch (e) {} } }
    ] };
  });

  /* ====================================================================
     6. APRENDER Y JUGAR: trivia, dato curioso, tesoro, insignias
     ==================================================================== */
  var INSIGNIAS = [
    ['trivia', '🧠', 'Primera trivia', 'Contesta una ronda de trivia'],
    ['perfecta', '🏆', 'Trivia perfecta', 'Acierta las 3 preguntas de una ronda'],
    ['tesoro', '🔍', 'Cazatesoros', 'Encuentra un tesoro escondido'],
    ['curiosa', '💡', 'Mente curiosa', 'Pide 5 datos curiosos'],
    ['sala', '⭐', 'Sala completa', 'Mira todas las obras de una sala'],
    ['guiado', '🧭', 'Guía experta', 'Llega a la última parada del recorrido guiado'],
    ['voz', '🎙️', 'Manos libres', 'Pídele algo a Mar solo con tu voz']
  ];
  function misInsignias() { try { return JSON.parse(ls('mar-insignias') || '{}') || {}; } catch (e) { return {}; } }
  function ganar(id) {
    var g = misInsignias(); if (g[id]) return;
    g[id] = hoyLocal(); ls('mar-insignias', JSON.stringify(g));
    var d = INSIGNIAS.filter(function (x) { return x[0] === id; })[0]; if (!d) return;
    M.sLogro();
    if (!Aviso.mostrar('<p>🏅 ¡Nueva insignia! <strong>' + d[1] + ' ' + d[2] + '</strong></p>', [['Ver mis insignias', function () { M.preguntar('mis insignias'); }]], 9000)) {
      setTimeout(function () { M.mostrar({ r: '<p>🏅 ¡Ganaste la insignia <strong>' + d[1] + ' ' + d[2] + '</strong>!</p>' }); }, 1600);
    }
  }
  regla('insignias', function (q) { return /\b(mis insignias|mis logros|mis medallas|mis premios|que insignias|insignias|logros)\b/.test(q); }, function () {
    var g = misInsignias(), n = 0;
    var html = INSIGNIAS.map(function (x) { var t = !!g[x[0]]; if (t) n++; return '<li style="opacity:' + (t ? 1 : 0.55) + '">' + (t ? x[1] : '🔒') + ' <strong>' + x[2] + '</strong> — ' + x[3] + (t ? ' ✓' : '') + '</li>'; }).join('');
    return { r: '<p>Llevas <strong>' + n + ' de ' + INSIGNIAS.length + '</strong> insignias:</p><ul style="margin:4px 0 0;padding-left:16px;list-style:none">' + html + '</ul>' +
      '<p style="opacity:.75;font-size:.9em">Se guardan solo en este dispositivo.</p>' };
  });

  /* Con qué obras juega Mar (trivia, dato curioso):
     en la sala, si aún no has visto ninguna obra → solo las de tu sección; si ya exploraste → las que ya
     viste más las de tu sección; si eso no alcanza → toda la sala. En la portada: todo el museo. */
  var ALCANCE = 'sala';
  function seccionAqui() {
    if (SITIO || !S3D.bloqueDe) return null;
    var el = X.cercana(1e6); return el ? S3D.bloqueDe(el) : null;
  }
  function poolObras() {
    var todas = X.obras(), sala = X.salaActual();
    var l = todas.filter(function (o) { return o.tit && (!sala || o.sala === sala); });
    ALCANCE = sala ? 'sala' : 'museo';
    var sec = seccionAqui();
    if (sala && sec != null) {
      var sub = l.filter(function (o) { var el = X.elDeItem(o.it); return el && (X.visto(o.it) || S3D.bloqueDe(el) === sec); });
      if (sub.length >= 4) { ALCANCE = l.some(function (o) { return X.visto(o.it); }) ? 'vistas' : 'seccion'; return sub; }
    }
    return l.length >= 4 ? l : todas.filter(function (o) { return o.tit; });
  }
  function anioDe(o) { var m = String(o.anio || '').match(/\b(1[89]\d\d|20[0-2]\d)\b/); return m ? +m[1] : 0; }
  var TIPOS = { personaje: 'Una persona (semblanza)', foto: 'Una fotografía', cuadro: 'Una fotografía', video: 'Un video', carta: 'Una carta', maqueta: 'Una maqueta' };
  function hacerPreguntas() {
    var pool = barajar(poolObras()), qs = [], usados = [], salas = M.salasDelMuseo().filter(function (s) { return s.abierta; });
    var gens = barajar(['anio', 'tipo', 'rol', 'sala', 'anio', 'tipo']);
    gens.forEach(function (g) {
      if (qs.length >= 3) return;
      for (var i = 0; i < pool.length; i++) {
        var o = pool[i]; if (usados.indexOf(o) >= 0) continue;
        var q = null, tit = '«' + corto(o.tit, 60) + '»';
        if (g === 'anio' && anioDe(o)) {
          var y = anioDe(o), ops = [y], otros = barajar(pool.map(anioDe).filter(function (a) { return a && Math.abs(a - y) >= 4; }));
          otros.forEach(function (a) { if (ops.length < 3 && ops.indexOf(a) < 0) ops.push(a); });
          var k = 1; while (ops.length < 3) { var c = y + (k % 2 ? 1 : -1) * (6 + 5 * k); if (ops.indexOf(c) < 0 && c < 2026) ops.push(c); k++; }
          q = { t: '¿De qué año es ' + tit + '?', ops: barajar(ops.map(String)), ok: String(y) };
        } else if (g === 'tipo' && TIPOS[o.it.tipo]) {
          var bueno = TIPOS[o.it.tipo], resto = barajar(['Una fotografía', 'Un video', 'Una persona (semblanza)', 'Una carta', 'Una maqueta'].filter(function (x) { return x !== bueno; })).slice(0, 2);
          q = { t: '¿Qué es ' + tit + ' en el museo?', ops: barajar([bueno].concat(resto)), ok: bueno };
        } else if (g === 'rol' && o.it.rol && String(o.it.rol).length < 80) {
          var rol = String(o.it.rol).trim(), roles = barajar(pool.filter(function (x) { return x.it.rol && String(x.it.rol).length < 80 && String(x.it.rol).trim() !== rol; }).map(function (x) { return String(x.it.rol).trim(); }));
          var opsR = [rol]; roles.forEach(function (r) { if (opsR.length < 3 && opsR.indexOf(r) < 0) opsR.push(r); });
          if (opsR.length === 3) q = { t: '¿Quién fue ' + tit + '?', ops: barajar(opsR), ok: rol };
        } else if (g === 'sala' && SITIO && salas.length >= 3) {
          var sb = salas.filter(function (s) { return s.id === o.sala; })[0];
          if (sb) {
            var nom = function (s) { return 'Sala ' + M.romano(s.id) + ': ' + corto(s.nombre, 40); };
            var opsS = [nom(sb)].concat(barajar(salas.filter(function (s) { return s.id !== sb.id; })).slice(0, 2).map(nom));
            q = { t: '¿En qué sala está ' + tit + '?', ops: barajar(opsS), ok: nom(sb) };
          }
        }
        if (q) { q.o = o; qs.push(q); usados.push(o); break; }
      }
    });
    return qs;
  }
  function pasoTrivia(T) {
    var q = T.qs[T.i];
    return { r: '<p><strong>Pregunta ' + (T.i + 1) + ' de ' + T.qs.length + '.</strong> ' + esc(q.t) + '</p>',
      opciones: q.ops.map(function (op) { return { txt: op, fn: function () { return contestar(T, op); } }; }) };
  }
  function contestar(T, op) {
    var q = T.qs[T.i], bien = op === q.ok;
    if (bien) { T.aciertos++; M.sLogro(); }
    var fb = bien ? '<p>✅ ¡Correcto!</p>' : '<p>❌ Casi. La respuesta era <strong>' + esc(q.ok) + '</strong>.</p>';
    T.i++;
    if (T.i < T.qs.length) { var sig = pasoTrivia(T); sig.r = fb + sig.r; return sig; }
    var tot = T.qs.length, msg = T.aciertos === tot ? '🏆 ¡Perfecto! Acertaste las ' + tot + '.' : T.aciertos ? '🎉 Acertaste <strong>' + T.aciertos + ' de ' + tot + '</strong>. ¡Bien hecho!' : 'Esta vez no salió, pero ya aprendiste ' + tot + ' cosas nuevas del museo 💛.';
    try { document.dispatchEvent(new CustomEvent('mar-trivia', { detail: { aciertos: T.aciertos, total: tot, sala: X.salaActual() } })); } catch (e) {}
    setTimeout(function () { ganar('trivia'); if (T.aciertos === tot) setTimeout(function () { ganar('perfecta'); }, 2500); }, 900);
    var ult = q.o;
    return { r: fb + '<p>' + msg + '</p>', opciones: [{ txt: 'Otra ronda', fn: function () { return iniciarTrivia(); } }],
      acciones: ult ? [X.accionObra(ult)] : null };
  }
  function iniciarTrivia() {
    var qs = hacerPreguntas();
    if (qs.length < 2) return { r: '<p>Todavía no tengo suficientes datos de las obras para armar una trivia. ¡Pronto!</p>' };
    var T = { qs: qs, i: 0, aciertos: 0 }, p = pasoTrivia(T);
    p.r = '<p>🧠 ¡Juguemos! Te hago ' + qs.length + ' preguntas sobre las obras' + ({ seccion: ' de esta sección', vistas: ' que ya viste y las de esta sección', sala: ' de esta sala', museo: ' del museo' })[ALCANCE] + '.</p>' + p.r;
    return p;
  }
  regla('trivia', function (q) { return /\b(trivia|preguntame algo|hazme preguntas|hazme una pregunta|hazme unas preguntas|quiz|ponme a prueba|examiname|jugar a las preguntas|juego de preguntas|preguntas del museo|otra ronda)\b/.test(q); }, function () { return iniciarTrivia(); });

  regla('dato', function (q) { return /\b(dato curioso|datos curiosos|otro dato|cuentame algo|sorprendeme|algo interesante|cuentame una historia|una historia|algo curioso|sabias que)\b/.test(q); }, function () {
    var l = poolObras().filter(function (o) { return textoDe(o.it.descripcion || o.it.semblanza).length > 80; });
    if (!l.length) return null;
    var o = azar(l), n = (+(ls('mar-datos') || 0)) + 1; ls('mar-datos', String(n));
    if (n >= 5) setTimeout(function () { ganar('curiosa'); }, 1500);
    var dTxt = textoDe(o.it.descripcion || o.it.semblanza).replace(/\s+/g, ' ').trim();
    return { r: '<p>💡 ¿Sabías que…?</p>' + largo('<p><strong>' + esc(o.tit) + '</strong>' + (o.anio ? ' <span style="opacity:.7">(' + esc(o.anio) + ')</span>' : '') + ': ' + esc(dTxt) + '</p>', 6),
      acciones: [X.accionObra(o), { txt: 'Otro dato', fn: function () { M.preguntar('otro dato curioso'); } }] };
  });

  /* búsqueda del tesoro (en la sala) */
  var TES = null;
  function pistaTexto(it) {
    var d = textoDe(it.descripcion || it.semblanza).replace(/\s+/g, ' ').trim(), pal = M.normalizar(tituloDe(it)).split(' ').filter(function (w) { return w.length > 3; });
    d = d.split(' ').map(function (w) { return pal.indexOf(M.normalizar(w).replace(/[^a-z0-9]/g, '')) >= 0 ? '▢▢▢' : w; }).join(' ');
    return corto(d, 130);
  }
  function darPista() {
    if (!TES) return { r: '<p>No hay ningún tesoro escondido ahora. Dime «búsqueda del tesoro» para empezar.</p>' };
    TES.pistas++;
    var p = X.posCam(), v = new THREE.Vector3(), txt;
    TES.el.object3D.getWorldPosition(v);
    if (TES.pistas === 2) txt = 'Está en la <strong>sección ' + (TES.el.__obra.seccion || 1) + '</strong>' + (p ? ', a unos ' + Math.round(Math.sqrt((v.x - p.x) * (v.x - p.x) + (v.z - p.z) * (v.z - p.z))) + ' metros de ti' : '') + '.';
    else txt = (p ? lado(p, direccion(), v) : 'Muy cerca') + ', a unos ' + (p ? Math.round(Math.sqrt((v.x - p.x) * (v.x - p.x) + (v.z - p.z) * (v.z - p.z))) : '?') + ' metros. ¡Ya casi!';
    return { r: '<p>🔍 Pista ' + TES.pistas + ': ' + txt + '</p>', opciones: [{ txt: 'Me rindo', fn: function () { return rendirse(); } }] };
  }
  regla('tesoro-pista', function (q) { return !!TES && /\b(otra pista|dame una pista|una pista|pista|ayudame a encontrar|no encuentro el tesoro)\b/.test(q); }, function () { return darPista(); });
  function rendirse() {
    if (!TES) return { r: '<p>No hay ningún tesoro escondido ahora.</p>' };
    var t = TES; TES = null;
    setTimeout(function () { irAObra(t.el); }, 900);
    return { r: '<p>¡No pasa nada! El tesoro era <strong>' + esc(tituloDe(t.it)) + '</strong>. Te llevo ahí 🦋.</p>' };
  }
  regla('tesoro-rindo', function (q) { return !!TES && /\b(me rindo|ya no se|no lo encuentro|dime donde esta|rindo|ya me canse)\b/.test(q); }, function () { return rendirse(); });
  regla('tesoro', function (q) { return /\b(busqueda del tesoro|caza del tesoro|cazar tesoros|juguemos a buscar|reto de buscar|buscar el tesoro|juego del tesoro|tesoro escondido|un tesoro)\b/.test(q); }, function () {
    if (SITIO) return soloSala();
    var l = (Mu().obras || []).filter(function (el) {
      var o = el.__obra; return o && o.item && /^(cuadro|video|personaje)$/.test(o.tipoPunto || '') && (o.item.nombre || o.item.titulo) && !X.visto(o.item);
    });
    /* si aún no has explorado nada, el tesoro se esconde en tu sección; si ya exploraste, en toda la sala */
    var P0 = S3D.Progreso, sec0 = seccionAqui();
    if (P0 && !P0.cuantas() && sec0 != null) { var enSec = l.filter(function (el) { return S3D.bloqueDe(el) === sec0; }); if (enSec.length) l = enSec; }
    if (!l.length) return { r: '<p>🎉 Ya viste todas las obras de esta sala: no queda ningún tesoro escondido. ¡Prueba en otra sala!</p>' };
    var el = azar(l), it = el.__obra.item;
    TES = { el: el, it: it, pistas: 1 };
    var tipo = (TIPOS[it.tipo] || 'Una obra').toLowerCase(), pista = pistaTexto(it);
    return { r: '<p>🔍 <strong>¡Búsqueda del tesoro!</strong> Escondí una obra que aún no has visto. Encuéntrala y ábrela.</p>' +
        '<p>Busca <strong>' + esc(tipo.replace(/^una persona \(semblanza\)/, 'el retrato de una persona')) + '</strong>' + (it.anio ? ' de <strong>' + esc(it.anio) + '</strong>' : '') + '.' +
        (pista ? ' Su ficha dice: <em>«' + esc(pista) + '»</em>' : '') + '</p><p style="opacity:.75">Pídeme «otra pista» si te atoras.</p>',
      opciones: [{ txt: 'Otra pista', fn: function () { return darPista(); } }, { txt: 'Me rindo', fn: function () { return rendirse(); } }] };
  });
  if (!SITIO) {
    setInterval(function () {
      if (TES && X.visto(TES.it)) {
        var t = TES; TES = null;
        setTimeout(function () {
          if (!Aviso.mostrar('<p>🔍 ¡Encontraste el tesoro! <strong>' + esc(tituloDe(t.it)) + '</strong> 🎉</p>', [['Otro tesoro', function () { M.preguntar('busqueda del tesoro'); }]], 10000))
            M.mostrar({ r: '<p>🔍 ¡Encontraste el tesoro! <strong>' + esc(tituloDe(t.it)) + '</strong> 🎉</p>' });
          M.sLogro(); setTimeout(function () { ganar('tesoro'); }, 2500);
        }, 1200);
      }
      try { var P = S3D.Progreso; if (P && P.total() > 0 && P.cuantas() >= P.total()) ganar('sala'); } catch (e) {}
    }, 2000);
    document.addEventListener('focine-recorrido', function (e) { var d = e.detail || {}; if (d.activo && d.total > 3 && d.paso === d.total) setTimeout(function () { ganar('guiado'); }, 2500); });
  }

  /* ====================================================================
     7. CONTENIDO: décadas, calendario, resumen de la visita
     ==================================================================== */
  var DEC_P = { veinte: 20, treinta: 30, cuarenta: 40, cincuenta: 50, sesenta: 60, setenta: 70, ochenta: 80, noventa: 90 };
  function decadaDe(q) {
    var m = q.match(/\b(?:anos|decada)(?: de)?(?: los)? (?:19)?([2-9]0)s?\b/) || q.match(/\blos (?:anos )?(?:19)?([2-9]0)s\b/);
    if (m) return 1900 + (+m[1]);
    var m2 = q.match(/\b(?:anos|decada de los|los) (veinte|treinta|cuarenta|cincuenta|sesenta|setenta|ochenta|noventa)s?\b/);
    return m2 ? 1900 + DEC_P[m2[1]] : 0;
  }
  regla('decada', function (q) { return !/\btengo\b/.test(q) && decadaDe(q) > 0; }, function (q) {
    var d = decadaDe(q), sala = X.salaActual();
    var l = X.obras().filter(function (o) { var y = anioDe(o); return y >= d && y < d + 10; });
    if (!l.length) return { r: '<p>No encontré obras de los años <strong>' + String(d).slice(2) + '</strong> en el museo.</p>' };
    l.sort(function (a, b) { return (b.sala === sala) - (a.sala === sala); });
    var res = X.respObras(l.slice(0, 5), q);
    res.r = '<p>Obras de los años <strong>' + String(d).slice(2) + '</strong> (' + d + '–' + (d + 9) + '): encontré <strong>' + l.length + '</strong>' + (l.length > 5 ? '; estas son algunas' : '') + '.</p>' + res.r.replace('<p>Encontré esto en el museo:</p>', '');
    return res;
  });

  function proximaFiesta(nombreQ) {
    var F = X.FIESTAS || [], mejor = null;
    if (nombreQ) F.forEach(function (f) { (f[5] || []).forEach(function (k) { if ((' ' + nombreQ + ' ').indexOf(' ' + k) !== -1) mejor = { f: f, n: X.diasA(f) }; }); });
    if (mejor) return mejor;
    F.forEach(function (f) { var n = X.diasA(f); if (!mejor || n < mejor.n) mejor = { f: f, n: n }; });
    return mejor;
  }
  function descargarIcs(f) {
    var hoy = new Date(), n = X.diasA(f), ini = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + n);
    var dur = f[3] ? Math.round((new Date(ini.getFullYear(), f[3] - 1, f[4]) - new Date(ini.getFullYear(), f[1] - 1, f[2])) / 864e5) + 1 : 1;
    var fin = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + Math.max(1, dur));
    var fmt = function (d) { return d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0'); };
    var uid = 'focine-' + M.normalizar(f[0]).replace(/\s+/g, '-') + '@museo-memoria-audiovisual';
    var ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fundacion FADIS//Museo Digital//ES', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + uid,
      'DTSTAMP:' + fmt(hoy) + 'T000000Z', 'DTSTART;VALUE=DATE:' + fmt(ini), 'DTEND;VALUE=DATE:' + fmt(fin), 'RRULE:FREQ=YEARLY',
      'SUMMARY:' + f[0], 'DESCRIPTION:Fiesta del Valle de Teotihuacán · Museo Digital de la Memoria Audiovisual', 'BEGIN:VALARM', 'ACTION:DISPLAY',
      'DESCRIPTION:Mañana: ' + f[0], 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
    try {
      var b = new Blob([ics], { type: 'text/calendar;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = M.normalizar(f[0]).replace(/\s+/g, '-') + '.ics';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      return true;
    } catch (e) { return false; }
  }
  regla('calendario', function (q) {
    return (/\b(recordatorio|recuerdame|agendar|agendala|agendalo)\b/.test(q) ||
        (/\b(calendario|agenda)\b/.test(q) && /\b(agrega|agregala|agregalo|agregar|pon|ponla|ponme|guarda|guardala|anade|anadela|mete|metela|descarga|descargar|a mi)\b/.test(q))) &&
      (/\b(fiesta|fiestas|celebracion|dia|navidad|nochebuena|posadas|muertos|ofrenda|independencia|grito|reyes|rosca|guadalupe|virgen|ano nuevo|revolucion|patrimonio|cine|mujer|agricultura|gestor|proxima)\b/.test(q));
  }, function (q) {
    var p = proximaFiesta(q); if (!p) return null;
    var ok = descargarIcs(p.f);
    return { r: ok ? '<p>📅 Descargué el recordatorio de <strong>' + esc(p.f[0]) + '</strong> (' + X.fechaF(p.f) + '). Ábrelo para agregarlo a tu calendario: se repite cada año y te avisa un día antes.</p>'
        : '<p>No pude crear el recordatorio en este navegador. Anota la fecha: <strong>' + esc(p.f[0]) + '</strong>, ' + X.fechaF(p.f) + '.</p>',
      acciones: ok ? [{ txt: 'Descargar otra vez', fn: function () { descargarIcs(p.f); } }] : null };
  });

  if (!ss('mar-inicio')) ss('mar-inicio', String(Date.now()));
  regla('resumen', function (q) { return /\b(resumen de (mi|la) visita|como me fue en mi visita|como me fue|que he visto|cuanto he visto|mi avance general|resumen de lo que vi|lo que he visto|resumen de mi recorrido)\b/.test(q); }, function () {
    var min = Math.max(1, Math.round((Date.now() - (+ss('mar-inicio') || Date.now())) / 60000));
    var nIns = Object.keys(misInsignias()).length, lineas = [], html;
    if (!SITIO) {
      var P = S3D.Progreso, vistas = P ? P.cuantas() : 0, total = P ? P.total() : 0, favs = favsDeSala(), sn = Mu().sala ? (Mu().sala.nombre || ('Sala ' + Mu().sala.id)) : 'esta sala';
      lineas.push('Mi visita al Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán');
      lineas.push('Sala: ' + String(sn).replace(/\s+/g, ' ').trim());
      lineas.push('Obras vistas: ' + vistas + (total ? ' de ' + total : ''));
      if (favs.length) lineas.push('Favoritas: ' + favs.slice(0, 5).map(function (el) { return tituloDe(el.__obra.item); }).join('; '));
      html = '<p>📋 <strong>Tu visita</strong></p><ul style="margin:4px 0 0;padding-left:16px">' +
        '<li>Obras vistas en esta sala: <strong>' + vistas + (total ? ' de ' + total : '') + '</strong>' + (total ? ' (' + Math.round(vistas * 100 / total) + ' %)' : '') + '</li>' +
        '<li>Favoritas: <strong>' + favs.length + '</strong>' + (favs.length ? ' — ' + favs.slice(0, 3).map(function (el) { return esc(corto(tituloDe(el.__obra.item), 40)); }).join(', ') : '') + '</li>';
    } else {
      var totV = 0, totF = 0, det = [];
      M.salasDelMuseo().forEach(function (s) {
        var v = 0, f = 0;
        try { v = (JSON.parse(ls('focine-vistas-sala-' + s.id) || '[]') || []).length; } catch (e) {}
        try { f = (JSON.parse(ls('focine-favs-sala-' + s.id) || '[]') || []).length; } catch (e) {}
        totV += v; totF += f; if (v) det.push('Sala ' + M.romano(s.id) + ': ' + v + ' obras');
      });
      lineas.push('Mi visita al Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán');
      lineas.push('Obras vistas: ' + totV + (det.length ? ' (' + det.join(', ') + ')' : ''));
      if (totF) lineas.push('Favoritas guardadas: ' + totF);
      html = '<p>📋 <strong>Tu visita</strong></p><ul style="margin:4px 0 0;padding-left:16px">' +
        '<li>Obras vistas: <strong>' + totV + '</strong>' + (det.length ? ' — ' + esc(det.join(', ')) : '') + '</li>' +
        '<li>Favoritas guardadas: <strong>' + totF + '</strong></li>';
    }
    html += '<li>Tiempo en esta visita: <strong>' + min + ' min</strong></li><li>Insignias: <strong>' + nIns + ' de ' + INSIGNIAS.length + '</strong></li></ul>';
    lineas.push('Insignias: ' + nIns + ' de ' + INSIGNIAS.length);
    var texto = lineas.join('\n'), url = location.origin + location.pathname.replace(/[^/]*$/, '');
    var acc = [{ txt: 'Copiar resumen', fn: function () { copiar(texto + '\n' + url).then(function () { M.mostrar({ r: '<p>✅ Copié el resumen.</p>', noGuardar: true }); }, function () {}); } }];
    if (navigator.share) acc.push({ txt: 'Compartir', fn: function () { navigator.share({ title: 'Mi visita al museo', text: texto, url: url }).catch(function () {}); } });
    return { r: html, acciones: acc };
  });

  /* ====================================================================
     8. EQUIPO: exportar las preguntas sin respuesta
     ==================================================================== */
  regla('exportar', function (q) { return /\b(exporta|exportar|descarga|descargar|copia|copiar|bajar|baja) (las |mis |todas las )?preguntas sin respuesta\b/.test(q); }, function () {
    var l = X.sinRespuesta() || [];
    if (!l.length) return { r: '<p>No hay preguntas sin respuesta guardadas en este dispositivo.</p>' };
    var txt = 'Preguntas que Mar no supo contestar (' + hoyLocal() + ')\n\n' + l.map(function (x) { return '- ' + (typeof x === 'string' ? x : (x.t || x.q || x.texto || JSON.stringify(x))); }).join('\n');
    try {
      var b = new Blob([txt], { type: 'text/plain;charset=utf-8' }), a = document.createElement('a');
      a.href = URL.createObjectURL(b); a.download = 'mar-preguntas-sin-respuesta.txt'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
    } catch (e) {}
    return { r: '<p>✅ Descargué <strong>' + l.length + '</strong> pregunta' + (l.length === 1 ? '' : 's') + ' sin respuesta en un archivo de texto. Mándalo al equipo del museo para enseñarme nuevas respuestas.</p>' };
  });

  /* ====================================================================
     BOTONES RÁPIDOS: cambian según lo que estás haciendo
     ==================================================================== */
  function contexto() {
    if (SITIO) return 'sitio';
    if (M.fichaAbierta()) return 'ficha';
    if (recActivo()) return 'rec' + (R().autoActivo() ? '-auto' : '');
    return 'sala' + (TES ? '-tesoro' : '');
  }
  /* grupo de edad del cuestionario de bienvenida: niños (y adolescentes), adultos, mayores */
  function edad() { var e = M.etapa ? M.etapa() : ''; return e === 'nino' || e === 'adolescente' ? 'joven' : e === 'mayor' ? 'mayor' : 'adulto'; }
  function botonesDe(c) {
    var ed = edad(), explora = ls('mar-explorador') === '1';
    if (c === 'sitio') {
      if (ed === 'joven') return [['🧭 Modo explorador', explora ? 'mi pasaporte' : 'activa el modo explorador'], ['🧠 Trivia', 'juguemos trivia'], ['💡 Dato curioso', 'dato curioso'], ['¿Qué salas hay?'], ['¿Qué puedo decirte?']];
      if (ed === 'mayor') return [['¿Qué salas hay?'], ['📖 Historias', 'historias'], ['¿Cuál es la próxima fiesta?'], ['¿Qué puedo decirte?']];
      return [['¿Qué salas hay?'], ['📖 Historias', 'historias'], ['¿Cuál es la próxima fiesta?'], ['Juguemos trivia'], ['¿Qué puedo decirte?']];
    }
    if (c === 'ficha') return [['🔊 Léeme la ficha', 'lee la ficha'], ['Describe la foto', 'describe esta foto'], ['💛 Guardar', 'guarda esta obra en favoritas'], ['Compartir', 'comparte esta obra'], ['Cerrar la ficha', 'cierra la ficha']];
    if (c.indexOf('rec') === 0) return [['Siguiente ▶', 'siguiente parada'], ['◀ Anterior', 'parada anterior'], c === 'rec-auto' ? ['⏸ Pausa', 'pausa el recorrido'] : ['▶ Avance automático', 'activa el avance automático'], ['¿En qué parada voy?'], ['Salir del recorrido', 'sal del recorrido guiado']];
    if (c === 'sala-tesoro') return [['🔍 Otra pista', 'dame otra pista'], ['Me rindo'], ['¿Qué hay a mi alrededor?'], ['¿Qué puedo decirte?']];
    if (ed === 'joven') return [['🧭 Misiones', explora ? 'mis misiones' : 'activa el modo explorador'], ['🔍 Tesoro', 'búsqueda del tesoro'], ['🧠 Trivia', 'juguemos trivia'], ['¿Qué hay a mi alrededor?'], ['¿Qué puedo decirte?']];
    if (ed === 'mayor') return [['🔊 Léeme la ficha', 'lee la ficha'], ['🧭 Recorrido guiado', 'activa el recorrido guiado'], ['👀 ¿Lo reconoces?', 'lo reconoces'], ['¿Qué hay a mi alrededor?'], ['¿Qué puedo decirte?']];
    return [['🧭 Recorrido guiado', 'activa el recorrido guiado'], ['📖 Historias', 'historias'], ['¿Qué hay a mi alrededor?'], ['¿Qué me falta?'], ['¿Qué puedo decirte?']];
  }
  var barraCtx = '', EXTRA_BOTONES = [];
  function pintarRapidos() {
    var p = M.panel(); if (!p) return;
    var sug = p.querySelector('[data-r="sug"]'); if (!sug) return;
    var bar = p.querySelector('.mar-rapidos');
    if (!bar) {
      bar = document.createElement('div'); bar.className = 'mar-rapidos'; bar.setAttribute('role', 'toolbar'); bar.setAttribute('aria-label', 'Acciones rápidas');
      sug.parentNode.insertBefore(bar, sug); barraCtx = '';
    }
    bar.hidden = sug.hidden;
    var extra = null; try { extra = EXTRA_BOTONES.length ? EXTRA_BOTONES.map(function (f) { return f(contexto()); }).filter(Boolean)[0] : null; } catch (e) { extra = null; }
    var c = contexto() + (extra ? '|' + extra.id : '') + '|' + edad() + (ls('mar-explorador') === '1' ? '|x' : ''); if (c === barraCtx) return;
    barraCtx = c; bar.innerHTML = '';
    (extra ? extra.botones : botonesDe(contexto())).forEach(function (b) {
      var x = document.createElement('button'); x.type = 'button'; x.textContent = b[0];
      x.addEventListener('click', function () { M.preguntar(b[1] || b[0].replace(/^[^\wÁÉÍÓÚÑ¿¡]+/, '')); });
      bar.appendChild(x);
    });
  }
  document.addEventListener('mar-panel', function () { setTimeout(pintarRapidos, 50); });
  document.addEventListener('focine-recorrido', function () { if (M.abierto()) pintarRapidos(); });
  setInterval(function () { if (M.abierto()) pintarRapidos(); }, 1200);

  /* ====================================================================
     ESTILOS
     ==================================================================== */
  var st = document.createElement('style');
  st.id = 'mar-plus-estilos';
  st.textContent = [
    '.mar-rapidos{display:flex;flex:0 0 auto;gap:6px;overflow-x:auto;padding:8px 14px 0;scrollbar-width:none}',
    '.mar-rapidos::-webkit-scrollbar{display:none}',
    '.mar-rapidos[hidden]{display:none}',
    '.mar-rapidos button{flex:0 0 auto;font:600 12.5px/1.2 var(--mo-fuente);padding:7px 11px;border-radius:999px;cursor:pointer;white-space:nowrap;background:var(--mo-suave);color:var(--mo-texto);border:1px solid var(--mo-borde)}',
    '.mar-rapidos button:hover,.mar-rapidos button:focus-visible{background:var(--mo-acento);color:var(--mo-sobre-acento);outline:none}',
    '.mona.mona--e-mayor .mar-rapidos button{font-size:14px;padding:9px 14px;min-height:40px}',
    '.mar-aviso{position:fixed;right:22px;bottom:90px;z-index:2147482000;width:min(330px,calc(100vw - 24px));font:14px/1.45 var(--mo-fuente);color:var(--mo-texto);pointer-events:none}',
    '.mar-aviso>*{pointer-events:auto}',
    '.mar-aviso__nube{position:relative;padding:14px 38px 14px 16px;border-radius:26px;',
    'background:radial-gradient(120% 90% at 14% 0%,color-mix(in srgb,var(--mo-acento) 24%,transparent),transparent 58%),linear-gradient(165deg,var(--mo-panel-2),var(--mo-panel));',
    'border:2px solid color-mix(in srgb,var(--mo-acento) 75%,transparent);',
    'box-shadow:0 0 0 5px color-mix(in srgb,var(--mo-acento) 12%,transparent),0 18px 44px rgba(0,0,0,.5),0 0 30px color-mix(in srgb,var(--mo-acento) 32%,transparent);',
    'opacity:0;transform:scale(.2);transform-origin:var(--mar-ox,85%) calc(100% + 40px)}',
    '.mar-aviso.is-visible .mar-aviso__nube{animation:marNubeSale .55s cubic-bezier(.2,1.35,.4,1) .3s forwards}',
    '@keyframes marNubeSale{0%{opacity:0;transform:scale(.2)}45%{opacity:1}100%{opacity:1;transform:none}}',
    '.mar-nube--sola .mar-aviso__nube{transform-origin:85% 100%}',
    '.mar-aviso p{margin:0}',
    '.mar-aviso__quien{display:flex;align-items:center;gap:7px;margin:0 0 6px!important;font:800 10.5px/1 var(--mo-fuente);letter-spacing:.18em;text-transform:uppercase;color:var(--mo-acento)}',
    '.mar-aviso__ala{display:inline-block;font-size:15px;letter-spacing:0;animation:marAla 1.4s ease-in-out infinite}',
    '@keyframes marAla{50%{transform:scaleX(.55) rotate(-8deg)}}',
    '.mar-aviso__txt{font-size:15px;line-height:1.45}',
    '.mar-aviso__x{position:absolute;top:8px;right:10px;width:26px;height:26px;border-radius:50%;background:color-mix(in srgb,var(--mo-texto) 8%,transparent);border:0;color:var(--mo-texto-2);font-size:18px;line-height:1;cursor:pointer;padding:0}',
    '.mar-aviso__x:hover,.mar-aviso__x:focus-visible{background:var(--mo-suave);color:var(--mo-texto);outline:none}',
    '.mar-aviso__btns{display:flex;flex-wrap:wrap;gap:7px;margin-top:12px}',
    '.mar-aviso__btns button{font:700 12.5px/1.2 var(--mo-fuente);padding:8px 13px;border-radius:999px;cursor:pointer;background:var(--mo-suave);color:var(--mo-texto);border:1px solid var(--mo-borde);transition:transform .15s,box-shadow .15s,background .15s}',
    '.mar-aviso__btns button:first-child{background:linear-gradient(180deg,var(--mo-brillo),var(--mo-acento));color:var(--mo-sobre-acento);border-color:transparent;box-shadow:0 5px 16px color-mix(in srgb,var(--mo-acento) 45%,transparent),inset 0 1px 0 rgba(255,255,255,.45)}',
    '.mar-aviso__btns button:hover,.mar-aviso__btns button:focus-visible{transform:translateY(-1px);outline:none;box-shadow:0 0 0 3px var(--mo-borde)}',
    '.mar-aviso__btns button:first-child:hover,.mar-aviso__btns button:first-child:focus-visible{box-shadow:0 7px 20px color-mix(in srgb,var(--mo-acento) 60%,transparent),0 0 0 3px var(--mo-borde)}',
    '.mar-pensar{position:absolute;z-index:-1;border-radius:50%;pointer-events:none;opacity:0;transform:scale(0);',
    'background:radial-gradient(circle at 35% 30%,color-mix(in srgb,var(--mo-acento) 35%,var(--mo-panel-2)),var(--mo-panel) 70%);border:2px solid var(--mo-acento);box-shadow:0 0 0 2px color-mix(in srgb,var(--mo-acento) 18%,transparent),0 0 12px color-mix(in srgb,var(--mo-acento) 65%,transparent)}',
    '.mar-aviso.is-visible>.mar-pensar,.mar-burbuja>.mar-pensar{animation:marPensar .3s cubic-bezier(.2,1.6,.4,1) forwards,marFlota 2.4s ease-in-out .9s infinite}',
    '.mar-pensar--3{animation-delay:0s,.9s!important}.mar-pensar--2{animation-delay:.1s,1.1s!important}.mar-pensar--1{animation-delay:.2s,1.3s!important}',
    '@keyframes marPensar{to{opacity:1;transform:none}}',
    '@keyframes marFlota{50%{translate:0 -3px}}',
    '.mar-burbuja.mar-nube{border-radius:24px!important}',
    'html:is(.a11y-anim-pocas,.a11y-anim-nada) .mar-aviso__nube,html:is(.a11y-anim-pocas,.a11y-anim-nada) .mar-pensar{animation:none!important;opacity:1;transform:none}',
    'html:is(.a11y-anim-pocas,.a11y-anim-nada) .mar-aviso__ala{animation:none}',
    '@media (prefers-reduced-motion:reduce){html:not(.a11y-anim-max) .mar-aviso__nube,html:not(.a11y-anim-max) .mar-pensar{animation:none!important;opacity:1;transform:none}html:not(.a11y-anim-max) .mar-aviso__ala{animation:none}}',
    '.mar-chips{position:fixed;left:50%;bottom:16px;z-index:2147481500;display:flex;flex-wrap:wrap-reverse;align-items:center;gap:6px;pointer-events:none;max-width:calc(100vw - 24px)}',
    '.mar-chips[hidden]{display:none}',
    '.mar-chips>*{pointer-events:auto}',
    '.mar-chip{display:inline-flex;align-items:center;gap:2px;height:38px;padding:3px 3px 3px 3px;border-radius:19px;min-width:0;max-width:100%;',
    'background:color-mix(in srgb,var(--mo-panel) 92%,transparent);color:var(--mo-texto);border:1px solid var(--mo-borde);',
    'box-shadow:0 6px 18px rgba(0,0,0,.35);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);font:600 12.5px/1 var(--mo-fuente)}',
    '.mar-chip__ico{flex:0 0 30px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:var(--mo-acento);color:var(--mo-sobre-acento)}',
    '.mar-chip__ico svg{width:16px;height:16px}',
    '.mar-chip__txt{min-width:0;max-width:170px;padding:0 6px 0 7px;height:30px;border:0;background:none;color:inherit;font:inherit;cursor:pointer;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;border-radius:15px}',
    '.mar-chip__txt:hover,.mar-chip__txt:focus-visible{background:var(--mo-suave);outline:none}',
    '.mar-chip__x{flex:0 0 30px;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;border:0;background:var(--mo-suave);color:var(--mo-texto-2);cursor:pointer}',
    '.mar-chip__x svg{width:13px;height:13px}',
    '.mar-chip__x:hover,.mar-chip__x:focus-visible{background:var(--mo-acento);color:var(--mo-sobre-acento);outline:none}',
    '.mar-chip--oye .mar-chip__ico{animation:mar-oye 1.4s ease-in-out infinite}',
    '@media (max-width:480px){.mar-chip{height:36px}.mar-chip__txt{max-width:120px;font-size:12px}}',
    'html.a11y-boton-grande .mar-chip{height:46px;border-radius:23px}html.a11y-boton-grande .mar-chip__ico,html.a11y-boton-grande .mar-chip__x{flex-basis:38px;width:38px;height:38px}html.a11y-boton-grande .mar-chip__txt{height:38px;font-size:14px}',
    '.mar-largo{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:var(--l,5);overflow:hidden}',
    '.mar-largo.is-abierto{display:block;-webkit-line-clamp:unset}',
    '.mar-largo p{margin:0 0 6px}',
    '.mar-mas{margin-top:4px;padding:4px 10px;border-radius:999px;border:1px solid var(--mo-borde);background:var(--mo-suave);color:var(--mo-texto);font:600 12px/1.2 var(--mo-fuente);cursor:pointer}',
    '.mar-mas:hover,.mar-mas:focus-visible{background:var(--mo-acento);color:var(--mo-sobre-acento);outline:none}',
    /* la entrada de cine o el telón van primero: nada de Mar se dibuja encima */
    'html.mm-cine-activo :is(.mar-chips,.mar-aviso,.mar-anio),html.mm-h-telon body :is(.mar-chips,.mar-aviso,.mar-anio),html.mm-en-portada :is(.mar-chips,.mar-aviso){visibility:hidden!important}',
    '.mar-manos{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 12px;border-radius:999px;',
    'background:var(--mo-panel);color:var(--mo-texto);border:1px solid var(--mo-borde);font:600 13px/1.2 var(--mo-fuente);box-shadow:0 8px 24px rgba(0,0,0,.4)}',
    '.mar-manos button{font:600 12px/1 var(--mo-fuente);padding:6px 10px;border-radius:999px;cursor:pointer;background:var(--mo-acento);color:var(--mo-sobre-acento);border:0}',
    '.mar-manos span:first-child{animation:mar-oye 1.4s ease-in-out infinite}',
    '@keyframes mar-oye{50%{opacity:.35}}',
    '@media (prefers-reduced-motion: reduce){.mar-aviso{transition:none}.mar-manos span:first-child,.mar-chip--oye .mar-chip__ico{animation:none}}',
    'html.a11y-anim-nada .mar-aviso,html.a11y-sin-movimiento .mar-aviso{transition:none}html.a11y-anim-nada .mar-manos span:first-child,html.a11y-sin-movimiento .mar-manos span:first-child,html.a11y-anim-nada .mar-chip--oye .mar-chip__ico,html.a11y-sin-movimiento .mar-chip--oye .mar-chip__ico{animation:none}'
  ].join('\n');
  document.head.appendChild(st);

  /* ====================================================================
     ARRANQUE
     ==================================================================== */
  /* preferencia guardada de las huellas */
  try { var hp = ls('focine-huellas'); if (S3D.CONFIG && hp === 'off') S3D.CONFIG.huellasGuia = false; else if (S3D.CONFIG && hp === 'on') S3D.CONFIG.huellasGuia = true; } catch (e) {}
  /* manos libres sigue activo al cambiar de página (solo en esta pestaña) */
  if (ss('mar-manos') === '1' && ML.C) setTimeout(function () { ML.encender(); }, 1500);

  window.MarPlus = { version: '1.1', reglas: REGLAS.map(function (r) { return r.id; }), aviso: Aviso, manosLibres: ML, insignias: misInsignias,
    /* ---- para los módulos extra (mar-compartida.js, mar-experiencias.js) ---- */
    regla: function (id, si, run, primero) { regla(id, si, run, primero); window.MarPlus.reglas = REGLAS.map(function (r) { return r.id; }); },
    vocabulario: function (palabras) { modulo.vocabulario += ' ' + palabras; try { X.vocabReset(); } catch (e) {} },
    botones: function (fn, primero) { if (primero) EXTRA_BOTONES.unshift(fn); else EXTRA_BOTONES.push(fn); barraCtx = ''; },
    refrescarBotones: function () { barraCtx = ''; if (M.abierto()) pintarRapidos(); },
    INSIGNIAS: INSIGNIAS,
    M: M, X: X, S3D: S3D, SITIO: SITIO,
    u: { edad: edad, Mu: Mu, R: R, recActivo: recActivo, ls: ls, ss: ss, plano: plano, textoDe: textoDe, tituloDe: tituloDe, corto: corto, textoItem: textoItem,
      azar: azar, barajar: barajar, capital: capital, listo: listo, soloSala: soloSala, irAObra: irAObra, itemActual: itemActual,
      esPregunta: esPregunta, esOff: esOff, ON: ON, copiar: copiar, compartirTexto: compartirTexto, ganar: ganar, poolObras: poolObras, anioDe: anioDe,
      cercanas: cercanas, direccion: direccion, lado: lado, factor: factor, chips: chips, chip: chip, acomodarChips: acomodarChips, largo: largo, hacerPreguntas: hacerPreguntas, Aviso: Aviso, STOP_T: STOP_T }
  };
  /* módulos extra: se cargan después de Mar plus */
  /* mar-depuracion.js (completar la sala, cambiar la hora y el clima) SOLO con ?debug=1: en una visita normal ni se descarga */
  ['mar-experiencias.js', 'mar-compartida.js'].concat(/[?&]debug=1\b/.test(location.search) ? ['mar-depuracion.js'] : []).forEach(function (f) {
    var sc = document.createElement('script'); sc.src = 'assets/js/sala-3d/interfaz/' + f; sc.defer = true; document.head.appendChild(sc);
  });
})();
