/* ============================================================
   LECTOR EN VOZ ALTA — Archivo FOCINE
   Lee la página completa de arriba hacia abajo con la mejor voz
   en español disponible en el navegador.

   · Se activa con la tarjeta "Lector de pantalla" del panel de
     accesibilidad (o con el perfil "Ceguera"). No modifica app.js:
     escucha la clase "a11y-audio-hint" que app.js pone en <html>.
   · Divide el texto en frases cortas para que el navegador no corte
     la lectura (Chrome se detiene con textos largos).
   · Resalta y sigue el bloque que va leyendo.
   · Clic en cualquier párrafo = leer desde ahí.
   · Para que algo NO se lea:  data-lector="omitir"
   · Para leer algo oculto (ej. listas plegadas): data-lector="incluir"
   ============================================================ */
(function () {
  'use strict';

  var synth = window.speechSynthesis;
  var html = document.documentElement;
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PREF_KEY = 'focine-lector';

  /* ---------- Qué no se lee nunca ---------- */
  var OMITIR = [
    'script', 'style', 'noscript', 'template', 'canvas', 'svg', 'audio', 'video', 'iframe',
    'button', 'input', 'select', 'textarea',
    '[aria-hidden="true"]', '[data-lector="omitir"]',
    '.a11y-launcher', '.a11y-panel', '.lector-bar', '.skip-link', '.scroll-cue',
    '.modal-overlay', '#meshCanvas', '.fb',
    /* la maqueta 3D, el mapa y la mini maqueta no se leen (son dibujos) */
    '.hero-panel', '.pp-mapa', '.pp-valle-tiempo', '.pp-regreso', '.pp-secreto-aviso'
  ].join(',');

  /* ============================================================
     GUION DE LA PORTADA (solo en index.html)
     1) Lee la portada (título, texto y cifras), sin la maqueta 3D.
     2) Pregunta si quieres seguir escuchando.
     3) Si dices que sí, lee solo estas partes, en este orden.
     Para cambiar qué se lee, edita la lista PARTE_2.
     ============================================================ */
  var PARTE_1 = ['.hero-grid > div:first-child'];
  var PARTE_2 = ['#fundacion', '#archivo', '#recorrer', '#salas', '.cta-band', '.pp-fin', '.site-footer'];
  var PREGUNTA = '¿Quieres seguir escuchando el resto de la página? Elige Sí para continuar o No para terminar.';
  function hayGuion() { return !!document.querySelector('.hero-grid') && !!document.getElementById('recorrer'); }

  /* Contenido plegado que sí debe leerse aunque esté oculto */
  var INCLUIR_OCULTO = '[data-lector="incluir"], .territory__more';

  var BLOQUE = /^(block|flex|grid|list-item|table|table-row|table-cell|table-row-group|table-header-group|table-footer-group|flow-root|table-caption)$/;
  var TITULO = /^H[1-6]$/;

  /* ---------- Preferencias ---------- */
  var prefs = { rate: 1, voz: '', vol: 1 };
  try { var p = JSON.parse(localStorage.getItem(PREF_KEY)); if (p) { prefs.rate = +p.rate || 1; prefs.voz = p.voz || ''; prefs.vol = (p.vol == null || isNaN(+p.vol)) ? 1 : +p.vol; } } catch (e) { }
  function guardarPrefs() { try { localStorage.setItem(PREF_KEY, JSON.stringify(prefs)); } catch (e) { } }

  /* ============================================================
     1. EXTRAER EL TEXTO DE LA PÁGINA, EN ORDEN
     ============================================================ */
  function oculto(el) {
    if (el.matches && el.matches(INCLUIR_OCULTO)) return false;
    if (el.hidden) return true;
    var cs = getComputedStyle(el);
    return cs.display === 'none' || cs.visibility === 'hidden';
  }
  function omitido(el) { return el.matches && el.matches(OMITIR); }
  function esBloque(el) {
    if (TITULO.test(el.tagName) || el.tagName === 'P' || el.tagName === 'LI') return true;
    return BLOQUE.test(getComputedStyle(el).display);
  }
  function tieneBloques(el) {
    for (var i = 0; i < el.children.length; i++) {
      var c = el.children[i];
      if (omitido(c) || oculto(c)) continue;
      if (esBloque(c) || tieneBloques(c)) return true;
    }
    return false;
  }

  /* Texto de un elemento "hoja": junta el texto, el alt de imágenes y las etiquetas */
  function textoDe(el) {
    var partes = [];
    (function rec(n) {
      for (var i = 0; i < n.childNodes.length; i++) {
        var c = n.childNodes[i];
        if (c.nodeType === 3) { partes.push(c.nodeValue); continue; }
        if (c.nodeType !== 1) continue;
        if (c.tagName === 'BR') { partes.push('. '); continue; }
        if (c.tagName === 'IMG') { var alt = c.getAttribute('alt'); if (alt) partes.push(' ' + alt + '. '); continue; }
        if (omitido(c) || oculto(c)) continue;
        var antes = partes.length;
        rec(c);
        /* enlaces o elementos sin texto visible pero con etiqueta accesible */
        if (partes.length === antes && c.getAttribute('aria-label')) partes.push(' ' + c.getAttribute('aria-label') + ' ');
        var d = getComputedStyle(c).display;
        if ((d === 'inline-block' || d === 'inline-flex') && !c.classList.contains('pp-palabra') && !c.classList.contains('pp-lugar')) partes.push(', ');   /* las palabras animadas del título no llevan pausa */
      }
    })(el);
    return limpiar(partes.join(' '));
  }

  function limpiar(t) {
    return String(t)
      .replace(/[←-⇿☀-➿️]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, ' ') /* flechas y emojis */
      .replace(/\s*,\s*(,\s*)+/g, ', ')
      .replace(/\s+/g, ' ')
      .replace(/\s+([,.;:])/g, '$1')
      .replace(/^[,\s]+|[,\s]+$/g, '')
      .trim();
  }

  /* Recorre el documento y arma la lista de bloques en orden de lectura */
  function recolectar(raiz) {
    var bloques = [];
    function agregar(el, texto, tipo) {
      if (!texto || !/[\wáéíóúñ0-9]/i.test(texto)) return;
      var ult = bloques[bloques.length - 1];
      if (ult && ult.texto === texto) return; /* evita repetir */
      bloques.push({ el: el, texto: texto, tipo: tipo });
    }
    function anunciarZona(el) {
      if (el.tagName === 'NAV' && !el.closest('main')) agregar(el, 'Menú: ', 'zona');
      if (el.tagName === 'FOOTER') agregar(el, 'Pie de página.', 'zona');
    }
    (function rec(el) {
      if (omitido(el) || oculto(el)) return;
      anunciarZona(el);

      if (!tieneBloques(el)) {
        agregar(el, textoDe(el), TITULO.test(el.tagName) ? 'titulo' : 'texto');
        return;
      }

      /* Grupos de elementos cortos (etiquetas, listas de pueblos, menú): se leen juntos */
      var hijos = Array.prototype.filter.call(el.children, function (c) { return !omitido(c) && !oculto(c); });
      var cortos = hijos.length >= 2 && hijos.every(function (c) {
        if (TITULO.test(c.tagName) || c.tagName === 'P' || tieneBloques(c)) return false;
        var t = textoDe(c);
        return t.length > 0 && t.length <= 60;
      });
      if (cortos) {
        var lista = hijos.map(textoDe).filter(Boolean);
        var frase;
        if (lista.every(function (t) { return t.length <= 7; })) frase = lista.join(' ');          /* "2 feb", "Semana Santa" */
        else if (lista.length === 2) frase = lista.join('. ');                                        /* título + subtítulo */
        else { var ultima = lista.pop(); frase = lista.join(', ') + ' y ' + ultima; }               /* listas */
        var ult = bloques[bloques.length - 1];
        if (ult && ult.tipo === 'zona' && ult.texto === 'Menú: ') { ult.texto = 'Menú: ' + frase + '.'; ult.el = el; ult.tipo = 'texto'; }
        else agregar(el, frase + '.', 'lista');
        return;
      }

      /* Texto suelto directamente dentro de un contenedor con bloques */
      for (var i = 0; i < el.childNodes.length; i++) {
        var c = el.childNodes[i];
        if (c.nodeType === 3) { agregar(el, limpiar(c.nodeValue), 'texto'); continue; }
        if (c.nodeType !== 1) continue;
        if (!esBloque(c) && !tieneBloques(c)) {
          if (omitido(c) || oculto(c)) continue;
          agregar(c, textoDe(c), 'texto');
        } else {
          rec(c);
        }
      }
    })(raiz || document.body);
    return bloques;
  }

  /* ============================================================
     2. PREPARAR EL TEXTO PARA QUE SUENE NATURAL
     ============================================================ */
  var MESES = { ene: 'enero', feb: 'febrero', mar: 'marzo', abr: 'abril', may: 'mayo', jun: 'junio', jul: 'julio', ago: 'agosto', sep: 'septiembre', oct: 'octubre', nov: 'noviembre', dic: 'diciembre' };
  var ROMANOS = { I: 'uno', II: 'dos', III: 'tres', IV: 'cuatro', V: 'cinco', VI: 'seis', VII: 'siete', VIII: 'ocho', IX: 'nueve', X: 'diez' };
  function hablar(t) {
    return t
      .replace(/(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\s*[–—-]\s*(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\s+(\d{4})/gi,
        function (m, d1, m1, d2, m2, y) { return 'del ' + d1 + ' de ' + MESES[m1.toLowerCase()] + ' al ' + d2 + ' de ' + MESES[m2.toLowerCase()] + ' de ' + y; })
      .replace(/(\d{4})\s*[–—-]\s*(\d{4})/g, 'de $1 a $2')
      .replace(/©\s*/g, '')
      .replace(/(\d{1,2})\s*[–—-]\s*(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\b/gi, function (m, a, b, mes) { return 'del ' + a + ' al ' + b + ' de ' + MESES[mes.toLowerCase()]; })
      .replace(/\bSala 0(\d)\b/g, 'Sala $1')
      .replace(/\bSala (X|IX|VIII|VII|VI|V|IV|III|II|I)\b/g, function (m, r) { return 'Sala ' + ROMANOS[r]; })
      .replace(/\bsiglo XX\b/gi, 'siglo veinte').replace(/\bsiglo XIX\b/gi, 'siglo diecinueve').replace(/\bsiglo XXI\b/gi, 'siglo veintiuno')
      .replace(/(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\b\.?/gi, function (m, d, mes) { return d + ' de ' + MESES[mes.toLowerCase()]; })
      .replace(/\bp\.\s?ej\./gi, 'por ejemplo').replace(/\bej\./gi, 'por ejemplo').replace(/\betc\./gi, 'etcétera')
      .replace(/\bSra\./g, 'señora').replace(/\bSr\./g, 'señor').replace(/\bDra\./g, 'doctora').replace(/\bDr\./g, 'doctor')
      .replace(/\bLic\./g, 'licenciado').replace(/\bIng\./g, 'ingeniero').replace(/\bProf\./g, 'profesor')
      .replace(/\bnúm\./gi, 'número').replace(/\baprox\./gi, 'aproximadamente').replace(/\bpág\./gi, 'página')
      .replace(/\bEdo\.\s?Méx\./gi, 'Estado de México').replace(/\bS\.\s?XX\b/g, 'siglo veinte')
      .replace(/\bA\.C\./g, 'A. C.')
      .replace(/\s*·\s*/g, ', ')
      .replace(/\s*[—–]\s*/g, ', ')
      .replace(/["“”«»]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /* Divide en frases cortas (≈ 200 caracteres máx.) */
  function frases(t) {
    var out = [];
    var trozos = t.match(/[^.!?…]+[.!?…]+["')\]]*|[^.!?…]+$/g) || [t];
    trozos.forEach(function (f) {
      f = f.trim();
      if (!f) return;
      while (f.length > 220) {
        var corte = f.lastIndexOf(', ', 200);
        if (corte < 80) corte = f.lastIndexOf(' ', 200);
        if (corte < 40) corte = 200;
        out.push(f.slice(0, corte + 1).trim());
        f = f.slice(corte + 1).trim();
      }
      if (f) out.push(f);
    });
    return out;
  }

  /* ============================================================
     3. VOCES: elige la más natural en español
     ============================================================ */
  var voces = [];
  function puntuar(v) {
    var n = v.name.toLowerCase(), s = 0;
    if (/natural|neural|online/.test(n)) s += 60;
    if (/premium|enhanced|mejorada/.test(n)) s += 45;
    if (/google/.test(n)) s += 30;
    if (/paulina|sabina|dalia|jorge|monica|mónica|helena|elvira|alvaro|álvaro|lupe|penélope|mia/.test(n)) s += 10;
    if (/^es-mx/i.test(v.lang)) s += 25; else if (/^es-us/i.test(v.lang)) s += 20; else if (/^es-419/i.test(v.lang)) s += 18; else if (/^es-es/i.test(v.lang)) s += 8;
    if (!v.localService) s += 5;
    return s;
  }
  function cargarVoces() {
    if (!synth) return;
    var todas = synth.getVoices() || [];
    voces = todas.filter(function (v) { return /^es(\b|[-_])/i.test(v.lang); })
      .sort(function (a, b) { return puntuar(b) - puntuar(a); });
    pintarVoces();
  }
  function vozActual() {
    if (prefs.voz) { for (var i = 0; i < voces.length; i++) if (voces[i].name === prefs.voz) return voces[i]; }
    return voces[0] || null;
  }

  /* ============================================================
     4. MOTOR DE LECTURA (robusto: frase por frase, con vigilante)
     ============================================================ */
  var bloques = [];
  var cola = [];        /* [{texto, b: indiceBloque}] */
  var pos = 0;          /* frase actual */
  var leyendo = false;
  var generacion = 0;   /* invalida eventos de lecturas canceladas */
  var vigilante = null;
  var pausaTimer = null;
  var utterActual = null; /* referencia viva: evita que el navegador la descarte */

  /* bloques de una parte de la página; el cartel de "Fin" es un adorno oculto para lectores de pantalla, aquí sí se lee */
  function bloquesDe(sel) {
    var raiz = document.querySelector(sel);
    if (!raiz) return [];
    if (raiz.classList.contains('pp-fin')) {
      var t = Array.prototype.map.call(raiz.querySelectorAll('.pp-fin__t, .pp-fin__sub'), function (x) { return x.textContent.trim(); }).filter(Boolean).join('. ');
      return t ? [{ el: raiz, texto: limpiar(t) + '.', tipo: 'texto' }] : [];
    }
    if (oculto(raiz)) return [];
    return recolectar(raiz);
  }
  function agregarBloques(lista) {
    lista.forEach(function (b) {
      var i = bloques.length; bloques.push(b);
      frases(hablar(b.texto)).forEach(function (f) { cola.push({ texto: f, b: i, ultima: false, tipo: b.tipo }); });
      if (cola.length) cola[cola.length - 1].ultima = true;
    });
  }
  function construirCola(desdeEl) {
    bloques = []; cola = []; pos = 0;
    if (hayGuion()) {
      PARTE_1.forEach(function (sel) { agregarBloques(bloquesDe(sel)); });
      var iP = bloques.length; bloques.push({ el: null, texto: PREGUNTA, tipo: 'pregunta' });
      cola.push({ texto: PREGUNTA, b: iP, ultima: true, tipo: 'pregunta' });
      PARTE_2.forEach(function (sel) { agregarBloques(bloquesDe(sel)); });
    } else {
      agregarBloques(recolectar(document.body));
    }
    if (desdeEl) {
      var hallado = false;
      for (var i = 0; i < cola.length; i++) {
        var el = bloques[cola[i].b].el;
        if (el && (el === desdeEl || el.contains(desdeEl) || desdeEl.contains(el))) { pos = i; hallado = true; break; }
      }
      /* si tocas un párrafo de una parte que el guion no lee (mapa, línea del tiempo, fiestas...), se lee esa parte */
      if (!hallado && hayGuion()) {
        var zona = desdeEl.closest('main > section, .cta-band, footer');
        if (zona && !zona.matches('.hero')) {
          bloques = []; cola = []; pos = 0;
          agregarBloques(recolectar(zona));
          for (var j = 0; j < cola.length; j++) { var e2 = bloques[cola[j].b].el; if (e2 && (e2 === desdeEl || e2.contains(desdeEl) || desdeEl.contains(e2))) { pos = j; break; } }
        }
      }
    }
  }

  function decir() {
    clearTimeout(vigilante); clearTimeout(pausaTimer);
    if (!leyendo) return;
    if (pos >= cola.length) { terminar(true); return; }

    var item = cola[pos];
    var gen = ++generacion;
    if (item.tipo === 'pregunta') { preguntar(item, gen); return; }
    resaltar(item.b);
    actualizarBarra();

    var u = new SpeechSynthesisUtterance(item.texto);
    var v = vozActual();
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'es-MX'; }
    u.rate = prefs.rate;
    u.pitch = 1;
    u.volume = prefs.vol;
    utterActual = u;

    var terminado = false;
    function siguiente() {
      if (terminado || gen !== generacion || !leyendo) return;
      terminado = true;
      clearTimeout(vigilante);
      var pausa = item.ultima ? (item.tipo === 'titulo' ? 420 : 220) : 40;
      pos++;
      pausaTimer = setTimeout(decir, pausa);
    }
    u.onend = siguiente;
    u.onstart = function () { esperandoArranque = false; };
    u.onerror = function (e) {
      if (gen !== generacion) return;
      if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
      if (e && e.error === 'not-allowed') { pedirToque(); return; }   /* el navegador pide un toque antes de hablar */
      siguiente(); /* un error en una frase no detiene la lectura */
    };

    /* Vigilante: si el navegador "se olvida" de avisar que terminó, seguimos */
    var estimado = Math.max(3500, (item.texto.length * 85) / prefs.rate + 2500);
    (function vigilar() {
      vigilante = setTimeout(function () {
        if (gen !== generacion || terminado) return;
        if (synth.speaking && !synth.paused) { vigilar(); return; }
        if (esperandoArranque) { pedirToque(); return; }   /* al llegar de otra página no sonó nada: el navegador está esperando un toque */
        siguiente();
      }, estimado);
    })();

    synth.speak(u);
  }

  /* ---------- La pregunta "¿seguir escuchando?" ---------- */
  var esperando = false;
  function preguntar(item, gen) {
    quitarResaltado();
    esperando = true;
    mostrarPregunta(true);
    actualizarBarra();
    var u = new SpeechSynthesisUtterance(item.texto), v = vozActual();
    if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'es-MX'; }
    u.rate = prefs.rate; u.volume = prefs.vol; utterActual = u;
    synth.speak(u);
    /* la lectura se detiene aquí hasta que la persona responda */
    leyendo = false;
    actualizarBarra();
    var si = barra && barra.querySelector('[data-a="si"]'); if (si) setTimeout(function () { si.focus(); }, 50);
  }
  function responder(seguir) {
    if (!esperando) return;
    esperando = false; mostrarPregunta(false);
    synth.cancel();
    if (seguir) { pos++; leyendo = true; actualizarBarra(); setTimeout(decir, 120); }
    else {
      terminar(false); actualizarBarra('Lectura terminada');
      var u = new SpeechSynthesisUtterance('Listo. Puedes tocar cualquier párrafo para escucharlo.'), v = vozActual();
      if (v) { u.voice = v; u.lang = v.lang; } else { u.lang = 'es-MX'; }
      u.rate = prefs.rate; u.volume = prefs.vol; synth.speak(u);
    }
  }
  function mostrarPregunta(si) {
    crearBarra();
    var q = barra.querySelector('.lector-pregunta');
    if (q) { q.hidden = !si; barra.classList.toggle('is-pregunta', si); }
  }

  function iniciar(desdeEl) {
    if (!synth) { mensaje('Tu navegador no permite la lectura en voz alta. Prueba con Chrome, Edge o Safari.'); return; }
    if (esperando && !desdeEl) { responder(true); return; }
    if (esperando) { esperando = false; mostrarPregunta(false); }
    synth.cancel();
    if (!cola.length || desdeEl || pos >= cola.length) construirCola(desdeEl);
    leyendo = true;
    mostrarBarra();
    actualizarBarra();
    setTimeout(decir, 60); /* tras cancel(), algunos navegadores necesitan un respiro */
  }
  function pausar() {
    leyendo = false;
    generacion++;
    clearTimeout(vigilante); clearTimeout(pausaTimer);
    synth.cancel();
    actualizarBarra();
  }
  function detener() {
    esperando = false; if (barra) mostrarPregunta(false);
    pausar();
    pos = 0; cola = []; bloques = [];
    quitarResaltado();
    actualizarBarra();
  }
  function terminar(fin) {
    leyendo = false;
    quitarResaltado();
    pos = 0; cola = [];
    actualizarBarra(fin ? 'Lectura terminada' : '');
  }
  function saltar(dir) {
    if (!cola.length) construirCola();
    /* salta al inicio del bloque anterior/siguiente */
    var bActual = cola[Math.min(pos, cola.length - 1)].b;
    var objetivo = bActual + dir;
    if (dir < 0 && cola[pos] && pos > 0 && cola[pos - 1].b === bActual) objetivo = bActual; /* reinicia el bloque actual */
    objetivo = Math.max(0, Math.min(objetivo, bloques.length - 1));
    for (var i = 0; i < cola.length; i++) if (cola[i].b === objetivo) { pos = i; break; }
    var estabaLeyendo = leyendo;
    pausar();
    if (estabaLeyendo) { leyendo = true; setTimeout(decir, 60); }
    else { resaltar(cola[pos].b); actualizarBarra(); }
  }

  /* ---------- Resaltado y seguimiento ---------- */
  var resaltado = null;
  function resaltar(i) {
    var el = bloques[i] && bloques[i].el;
    if (!el || el === resaltado || !el.classList) return;
    quitarResaltado();
    resaltado = el;
    el.classList.add('lector-activo');
    var r = el.getBoundingClientRect();
    var margenArriba = 90, margenAbajo = 120;
    if (r.top < margenArriba || r.bottom > window.innerHeight - margenAbajo) {
      el.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' });
    }
    /* si está dentro de un carrusel horizontal (línea del tiempo), lo trae a la vista */
    var carrusel = el.closest('.timeline-scroller');
    if (carrusel) {
      var tarjeta = el.closest('.timeline-card') || el;
      carrusel.scrollTo({ left: tarjeta.offsetLeft - carrusel.offsetLeft - 8, behavior: reduceMotion ? 'auto' : 'smooth' });
    }
  }
  function quitarResaltado() {
    if (resaltado) resaltado.classList.remove('lector-activo');
    resaltado = null;
  }

  /* ============================================================
     5. BARRA DE CONTROL
     ============================================================ */
  var barra, btnPlay, txtEstado, txtSeccion, progreso, selVoz, selVel;
  var ICON = {
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    prev: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h2v14H6zM20 5v14L9 12z"/></svg>',
    next: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16 5h2v14h-2zM4 5v14l11-7z"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="1.5"/></svg>',
    close: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>'
  };

  function crearBarra() {
    if (barra) return;
    barra = document.createElement('div');
    barra.className = 'lector-bar';
    barra.setAttribute('role', 'region');
    barra.setAttribute('aria-label', 'Lector en voz alta');
    barra.hidden = true;
    barra.innerHTML =
      '<div class="lector-progress" aria-hidden="true"><span></span></div>' +
      '<div class="lector-main">' +
      '<div class="lector-info">' +
      '<span class="lector-onda" aria-hidden="true"><i></i><i></i><i></i><i></i></span>' +
      '<div><strong class="lector-estado" aria-live="polite">Lector en voz alta</strong>' +
      '<span class="lector-seccion"></span></div>' +
      '</div>' +
      '<div class="lector-ctrls">' +
      '<button type="button" class="lector-btn" data-a="prev" aria-label="Párrafo anterior">' + ICON.prev + '</button>' +
      '<button type="button" class="lector-btn lector-btn--play" data-a="play" aria-label="Reproducir">' + ICON.play + '</button>' +
      '<button type="button" class="lector-btn" data-a="next" aria-label="Párrafo siguiente">' + ICON.next + '</button>' +
      '<button type="button" class="lector-btn" data-a="stop" aria-label="Detener y volver al inicio">' + ICON.stop + '</button>' +
      '</div>' +
      '<div class="lector-opts">' +
      '<label><span>Velocidad</span><select class="lector-vel">' +
      [0.8, 0.9, 1, 1.15, 1.3, 1.5].map(function (r) { return '<option value="' + r + '">' + (r === 1 ? 'Normal' : r + '×') + '</option>'; }).join('') +
      '</select></label>' +
      '<label><span>Voz</span><select class="lector-voz"></select></label>' +
      '</div>' +
      '<button type="button" class="lector-btn lector-btn--close" data-a="close" aria-label="Cerrar lector">' + ICON.close + '</button>' +
      '</div>' +
      '<div class="lector-pregunta" role="group" aria-label="¿Seguir escuchando?" hidden>' +
      '<span class="lector-pregunta__t">¿Quieres seguir escuchando el resto de la página?</span>' +
      '<button type="button" class="lector-pregunta__si" data-a="si">Sí, seguir</button>' +
      '<button type="button" class="lector-pregunta__no" data-a="no">No, terminar</button>' +
      '</div>';
    if (!document.getElementById('lectorPreguntaCss')) {
      var st = document.createElement('style'); st.id = 'lectorPreguntaCss';
      st.textContent = '.lector-pregunta{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:10px 14px 12px;border-top:1px solid var(--line,rgba(0,0,0,.15))}' +
        '.lector-pregunta[hidden]{display:none}' +
        '.lector-pregunta__t{flex:1 1 220px;font:600 14px/1.35 var(--font-body,system-ui,sans-serif);color:var(--ink-0,#2c2013)}' +
        '.lector-pregunta button{height:38px;padding:0 18px;border-radius:999px;font:700 14px/1 var(--font-body,system-ui,sans-serif);cursor:pointer}' +
        '.lector-pregunta__si{border:0;background:var(--accent-0,#a9762f);color:var(--bg-1,#f4ead0)}' +
        'html[data-mode="digital"] .lector-pregunta__si{color:#06121a}' +
        '.lector-pregunta__no{border:1px solid var(--card-border,rgba(0,0,0,.25));background:transparent;color:var(--ink-0,#2c2013)}' +
        '.lector-pregunta button:focus-visible{outline:3px solid var(--accent-0,#a9762f);outline-offset:2px}';
      (document.head || html).appendChild(st);
    }
    document.body.appendChild(barra);

    btnPlay = barra.querySelector('[data-a="play"]');
    txtEstado = barra.querySelector('.lector-estado');
    txtSeccion = barra.querySelector('.lector-seccion');
    progreso = barra.querySelector('.lector-progress span');
    selVoz = barra.querySelector('.lector-voz');
    selVel = barra.querySelector('.lector-vel');
    selVel.value = String(prefs.rate);
    if (!selVel.value) selVel.value = '1';

    barra.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]'); if (!b) return;
      var a = b.dataset.a;
      if (a === 'play') { if (leyendo) pausar(); else iniciar(); }
      if (a === 'prev') saltar(-1);
      if (a === 'next') saltar(1);
      if (a === 'stop') detener();
      if (a === 'close') apagarDesdeBarra();
      if (a === 'si') responder(true);
      if (a === 'no') responder(false);
    });
    barra.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.stopPropagation(); pausar(); } });
    selVel.addEventListener('change', function () {
      prefs.rate = +selVel.value; guardarPrefs();
      if (leyendo) { pausar(); leyendo = true; setTimeout(decir, 60); }
    });
    selVoz.addEventListener('change', function () {
      prefs.voz = selVoz.value; guardarPrefs();
      if (leyendo) { pausar(); leyendo = true; setTimeout(decir, 60); }
    });
    pintarVoces();
  }

  var PAISES = {
    MX: 'México', US: 'Estados Unidos', ES: 'España', AR: 'Argentina', BO: 'Bolivia', CL: 'Chile', CO: 'Colombia',
    CR: 'Costa Rica', CU: 'Cuba', DO: 'República Dominicana', EC: 'Ecuador', SV: 'El Salvador', GQ: 'Guinea Ecuatorial',
    GT: 'Guatemala', HN: 'Honduras', NI: 'Nicaragua', PA: 'Panamá', PE: 'Perú', PR: 'Puerto Rico', PY: 'Paraguay',
    UY: 'Uruguay', VE: 'Venezuela', '419': 'Latinoamérica'
  };
  var ORDEN_PAIS = ['MX', 'US', '419', 'ES'];

  function pintarVoces() {
    if (!selVoz) return;
    if (!voces.length) {
      selVoz.innerHTML = '<option value="">Predeterminada</option>';
      return;
    }
    var actual = vozActual();
    /* la ★ solo distingue cuando hay voces de distinta calidad */
    var calidades = voces.map(function (v) { return puntuar(v) >= 60; });
    var marcar = calidades.some(Boolean) && !calidades.every(Boolean);

    var grupos = {};
    voces.forEach(function (v) {
      var cod = (v.lang.split(/[-_]/)[1] || '').toUpperCase();
      (grupos[cod] = grupos[cod] || []).push(v);
    });
    var codigos = Object.keys(grupos).sort(function (a, b) {
      var ia = ORDEN_PAIS.indexOf(a), ib = ORDEN_PAIS.indexOf(b);
      if (ia < 0) ia = 99; if (ib < 0) ib = 99;
      if (ia !== ib) return ia - ib;
      return (PAISES[a] || a).localeCompare(PAISES[b] || b, 'es');
    });

    function opcion(v) {
      var nombre = v.name.replace(/Microsoft |Google |\s*\(.*?\)|Online|Natural|-\s*Spanish.*$/gi, '').replace(/\s+-\s*$/, '').trim() || v.name;
      return '<option value="' + v.name.replace(/"/g, '&quot;') + '"' + (actual && actual.name === v.name ? ' selected' : '') + '>' +
        nombre + ' (' + ((v.lang.split(/[-_]/)[1] || 'ES').toUpperCase()) + ')' + (marcar && puntuar(v) >= 60 ? ' ★' : '') + '</option>';
    }
    selVoz.innerHTML = codigos.map(function (c) {
      var lista = grupos[c].map(opcion).join('');
      return codigos.length > 1 ? '<optgroup label="' + (PAISES[c] || (c || 'Español')) + '">' + lista + '</optgroup>' : lista;
    }).join('');
  }

  function seccionDe(i) {
    for (var k = i; k >= 0; k--) if (bloques[k] && bloques[k].tipo === 'titulo') return bloques[k].texto;
    if (bloques[i] && bloques[i].tipo === 'pregunta') return '';
    return '';
  }

  function actualizarBarra(estadoFinal) {
    if (!barra) return;
    btnPlay.innerHTML = leyendo ? ICON.pause : ICON.play;
    btnPlay.setAttribute('aria-label', leyendo ? 'Pausar' : (pos > 0 ? 'Continuar' : 'Reproducir'));
    barra.classList.toggle('is-playing', leyendo);
    var total = cola.length;
    var pct = total ? Math.round((pos / total) * 100) : 0;
    progreso.style.width = pct + '%';
    if (estadoFinal) { txtEstado.textContent = estadoFinal; txtSeccion.textContent = 'Pulsa reproducir para escuchar de nuevo'; return; }
    if (esperando) { txtEstado.textContent = '¿Seguir escuchando?'; txtSeccion.textContent = 'Elige Sí o No'; btnPlay.setAttribute('aria-label', 'Sí, seguir escuchando'); return; }
    if (leyendo) {
      txtEstado.textContent = 'Leyendo la página · ' + pct + '%';
      txtSeccion.textContent = cola[pos] ? seccionDe(cola[pos].b) : '';
    } else if (pos > 0 && total) {
      txtEstado.textContent = 'En pausa · ' + pct + '%';
      txtSeccion.textContent = 'Pulsa reproducir para continuar';
    } else {
      txtEstado.textContent = 'Lector en voz alta';
      txtSeccion.textContent = 'Pulsa reproducir o haz clic en un párrafo';
    }
  }
  function mensaje(t) { crearBarra(); mostrarBarra(); txtEstado.textContent = t; txtSeccion.textContent = ''; }
  function mostrarBarra() { crearBarra(); barra.hidden = false; html.classList.add('lector-on'); requestAnimationFrame(function () { barra.classList.add('is-visible'); }); }
  function ocultarBarra() { if (!barra) return; barra.classList.remove('is-visible'); barra.hidden = true; html.classList.remove('lector-on'); }

  /* ============================================================
     6. CONEXIÓN CON EL PANEL DE ACCESIBILIDAD
     ============================================================ */
  var tarjeta = document.getElementById('cardAudio');
  var activo = html.classList.contains('a11y-audio-hint');
  var apagandoDesdeBarra = false;
  var seguirTrasConfigurar = false;

  /* Configurador con voz (bienvenida.js): mientras está abierto, este lector se calla; al cerrarlo, sigue donde iba */
  document.addEventListener('focine-configurador', function (e) {
    var d = e.detail || {};
    if (d.abierto) { if (leyendo) { pausar(); seguirTrasConfigurar = true; } return; }
    if (seguirTrasConfigurar && html.classList.contains('a11y-audio-hint')) { mostrarBarra(); setTimeout(function () { iniciar(); }, 250); }
    seguirTrasConfigurar = false;
  });

  function apagarDesdeBarra() {
    detener();
    ocultarBarra();
    /* deja la tarjeta del panel en "apagado" para que todo quede sincronizado */
    if (html.classList.contains('a11y-audio-hint') && tarjeta) { apagandoDesdeBarra = true; tarjeta.click(); apagandoDesdeBarra = false; }
  }

  new MutationObserver(function () {
    var ahora = html.classList.contains('a11y-audio-hint');
    if (ahora === activo) return;
    activo = ahora;
    if (ahora && html.classList.contains('fb-abierto')) { seguirTrasConfigurar = true; return; }   /* se activó en el configurador con voz: empieza al cerrarlo */
    if (ahora) { mostrarBarra(); iniciar(); }         /* el usuario lo activó: empieza a leer desde arriba */
    else if (!apagandoDesdeBarra) { detener(); ocultarBarra(); }
  }).observe(html, { attributes: true, attributeFilter: ['class'] });

  /* Velocidad y volumen cambiados desde el menú de accesibilidad (pestaña Leer) */
  document.addEventListener('focine-lector-prefs', function (e) {
    var d = e.detail || {};
    if (d.rate) prefs.rate = +d.rate;
    if (d.vol != null) prefs.vol = +d.vol;
    if (selVel) { selVel.value = String(prefs.rate); if (!selVel.value) selVel.selectedIndex = -1; }
    if (leyendo) { pausar(); leyendo = true; setTimeout(decir, 60); }
  });

  /* Si ya venía activado de otra página: muestra la barra lista */
  if (activo) { mostrarBarra(); actualizarBarra(); }

  /* ============================================================
     SEGUIR LEYENDO AL CAMBIAR DE PÁGINA
     Si el lector estaba leyendo cuando la persona abrió otra página,
     la página nueva sigue leyendo sola desde el principio.
     Si el navegador no deja hablar sin un toque (Chrome y Edge a veces),
     la barra lo pide: con tocar cualquier parte, sigue.
     ============================================================ */
  var CLAVE_SIGUE = 'focine-lector-sigue';
  var esperandoArranque = false, toqueArmado = false;
  function marcarSigue() {
    try { if (leyendo || esperando) sessionStorage.setItem(CLAVE_SIGUE, String(Date.now())); else sessionStorage.removeItem(CLAVE_SIGUE); } catch (e) { }
  }
  function tomarSigue() {
    var t = 0;
    try { t = +sessionStorage.getItem(CLAVE_SIGUE) || 0; sessionStorage.removeItem(CLAVE_SIGUE); } catch (e) { }
    return t && (Date.now() - t) < 120000;   /* solo si se acaba de cambiar de página */
  }
  function pedirToque() {
    esperandoArranque = false;
    leyendo = false; generacion++;
    clearTimeout(vigilante); clearTimeout(pausaTimer);
    try { synth.cancel(); } catch (e) { }
    mostrarBarra(); actualizarBarra();
    txtEstado.textContent = 'Toca la pantalla para seguir escuchando';
    txtSeccion.textContent = 'Tu navegador pide un toque antes de hablar';
    if (toqueArmado) return;
    toqueArmado = true;
    function alTocar(e) {
      if (e.type === 'keydown' && (e.key === 'Tab' || e.key === 'Shift' || e.key === 'Alt' || e.key === 'Control' || e.key === 'Meta')) return;
      quitar();
      if (e.target && e.target.closest && e.target.closest('.lector-bar, .a11y-panel, .a11y-launcher')) return;   /* esos botones hacen lo suyo */
      if (!html.classList.contains('lector-on') || leyendo) return;
      iniciar();
    }
    function quitar() { toqueArmado = false; document.removeEventListener('click', alTocar, true); document.removeEventListener('keydown', alTocar, true); document.removeEventListener('touchend', alTocar, true); }
    document.addEventListener('click', alTocar, true);
    document.addEventListener('keydown', alTocar, true);
    document.addEventListener('touchend', alTocar, true);
  }
  function seguirAlLlegar() {
    if (!synth || !html.classList.contains('a11y-audio-hint')) return;
    mostrarBarra();
    var espera = 0;
    (function intentar() {
      /* espera a que el navegador cargue las voces (máximo ~1.5 s) */
      if (!voces.length && ++espera < 6) { setTimeout(intentar, 250); return; }
      if (leyendo) return;
      esperandoArranque = true;
      iniciar();
    })();
  }
  if (activo && tomarSigue()) setTimeout(seguirAlLlegar, 300);

  /* Si se vuelve con el botón Atrás y el navegador guardó la página, retoma donde iba */
  window.addEventListener('pageshow', function (e) {
    if (e.persisted && activo && tomarSigue()) setTimeout(seguirAlLlegar, 300);
  });

  /* Clic en un párrafo = leer desde ahí (solo con el lector activo) */
  document.addEventListener('click', function (e) {
    if (!html.classList.contains('lector-on')) return;
    if (e.target.closest('a, button, input, select, textarea, label, .lector-bar, .a11y-panel, .a11y-launcher, .modal-overlay, .fb')) return;
    var el = e.target.closest('p, li, h1, h2, h3, h4, h5, h6, dt, dd, blockquote, figcaption, .tag, span');
    if (!el || !el.textContent.trim()) return;
    iniciar(el);
  });

  /* Atajo: Alt + L reproduce o pausa */
  document.addEventListener('keydown', function (e) {
    if (e.altKey && !e.ctrlKey && !e.metaKey && (e.key === 'l' || e.key === 'L')) {
      e.preventDefault();
      if (!html.classList.contains('lector-on')) { mostrarBarra(); iniciar(); return; }
      if (leyendo) pausar(); else iniciar();
    }
  });

  /* Si el contenido cambia (filtros de salas, listas que se abren) se vuelve a leer la página al reanudar */
  var cambiosTimer;
  new MutationObserver(function (m) {
    if (leyendo) return;
    var relevante = m.some(function (r) { return !(r.target.closest && r.target.closest('.lector-bar')); });
    if (!relevante) return;
    clearTimeout(cambiosTimer);
    cambiosTimer = setTimeout(function () { if (!leyendo && pos === 0) { cola = []; } }, 200);
  }).observe(document.body, { childList: true, subtree: true });

  /* Al salir de la página: anota si iba leyendo (para seguir en la siguiente) y se calla (Chrome seguiría hablando) */
  window.addEventListener('pagehide', function () {
    marcarSigue();
    if (leyendo) { leyendo = false; generacion++; clearTimeout(vigilante); clearTimeout(pausaTimer); }
    if (synth) synth.cancel();
  });

  /* ---------- Voces (llegan tarde en algunos navegadores) ---------- */
  if (synth) {
    cargarVoces();
    if ('onvoiceschanged' in synth) synth.addEventListener ? synth.addEventListener('voiceschanged', cargarVoces) : (synth.onvoiceschanged = cargarVoces);
    var intentos = 0;
    var poll = setInterval(function () { cargarVoces(); if (voces.length || ++intentos > 20) clearInterval(poll); }, 250);
    synth.cancel(); /* limpia lecturas que hayan quedado de otra página */
  }

  /* API pública por si quieres un botón propio: FocineLector.leer(), .pausar(), .detener() */
  window.FocineLector = { leer: function (el) { iniciar(el); }, pausar: pausar, detener: detener, bloques: function () { construirCola(); return bloques.map(function (b) { return b.texto; }); }, _frases: function () { construirCola(); return cola.map(function (c) { return c.texto; }); } };
})();