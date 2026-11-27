/* audio/voz-lector.js
   VOZ — lector robusto (mismo motor que el sitio)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 14380–14388 y 14792–14976).
   Comparte con otros archivos: Voz.
   Se leen siempre al día desde S3D: DOM.
*/
SalaPartes.parte('audio/voz-lector', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */

  /* ======================================================================
     VOZ — lector robusto (mismo motor que el sitio)
     - Elige la voz en español más natural del navegador y usa la misma
       voz y velocidad que la persona eligió en el sitio ("focine-lector").
     - Habla frase por frase (Chrome corta textos largos) con un vigilante
       que sigue adelante si el navegador "se traba".
     - Resalta y sigue lo que lee. Pausa, continuar, anterior y siguiente.
     - Avisos cortos en la sala: qué obra tienes enfrente, al entrar, etc.
     ====================================================================== */

  var Voz = (function () {
    var synth = window.speechSynthesis;
    var PREF = 'focine-lector';
    var prefs = { rate: 1, voz: '', vol: 1 };
    try { var g = JSON.parse(localStorage.getItem(PREF)); if (g) { prefs.rate = +g.rate || 1; prefs.voz = g.voz || ''; prefs.vol = (g.vol == null || isNaN(+g.vol)) ? 1 : +g.vol; } } catch (e) {}
    /* velocidad y volumen cambiados desde el menú de accesibilidad */
    document.addEventListener('focine-lector-prefs', function (e) {
      var d = e.detail || {};
      if (d.rate) prefs.rate = +d.rate;
      if (d.vol != null) prefs.vol = +d.vol;
      if (typeof S3D.DOM !== 'undefined' && S3D.DOM && S3D.DOM.lectorVel) S3D.DOM.lectorVel.value = String(prefs.rate);
    });
    var voces = [];
    var cola = [], pos = 0, seg = [], opts = {}, activo = false, pausa = false, gen = 0;
    var vigil = null, espera = null, resaltado = null, ref = null;
    var hablo = false;   /* true cuando el navegador ya dejó hablar en esta página */
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var MESES = { ene: 'enero', feb: 'febrero', mar: 'marzo', abr: 'abril', may: 'mayo', jun: 'junio', jul: 'julio', ago: 'agosto', sep: 'septiembre', oct: 'octubre', nov: 'noviembre', dic: 'diciembre' };

    function puntuar(v) {
      var n = v.name.toLowerCase(), s = 0;
      if (/natural|neural|online/.test(n)) s += 60;
      if (/premium|enhanced|mejorada/.test(n)) s += 45;
      if (/google/.test(n)) s += 30;
      if (/^es-mx/i.test(v.lang)) s += 25; else if (/^es-us/i.test(v.lang)) s += 20; else if (/^es-419/i.test(v.lang)) s += 18; else if (/^es-es/i.test(v.lang)) s += 8;
      if (!v.localService) s += 5;
      return s;
    }
    function cargarVoces() {
      if (!synth) return;
      voces = (synth.getVoices() || []).filter(function (v) { return /^es(\b|[-_])/i.test(v.lang); })
        .sort(function (a, b) { return puntuar(b) - puntuar(a); });
    }
    function voz() {
      if (prefs.voz) for (var i = 0; i < voces.length; i++) if (voces[i].name === prefs.voz) return voces[i];
      return voces[0] || null;
    }
    if (synth) {
      cargarVoces();
      if (synth.addEventListener) synth.addEventListener('voiceschanged', cargarVoces);
      var n = 0, t = setInterval(function () { cargarVoces(); if (voces.length || ++n > 20) clearInterval(t); }, 250);
      synth.cancel();
      window.addEventListener('pagehide', function () { synth.cancel(); });
    }

    function hablar(t) {
      return String(t)
        .replace(/(\d{4})\s*[–—-]\s*(\d{4})/g, 'de $1 a $2')
        .replace(/\bn\.\s*(\d{4})/g, 'nacido en $1')
        .replace(/\bp\.\s?ej\./gi, 'por ejemplo').replace(/\bej\./gi, 'por ejemplo').replace(/\betc\./gi, 'etcétera')
        .replace(/\bSra\./g, 'señora').replace(/\bSr\./g, 'señor').replace(/\bDra\./g, 'doctora').replace(/\bDr\./g, 'doctor')
        .replace(/\bLic\./g, 'licenciado').replace(/\bIng\./g, 'ingeniero').replace(/\bProf\./g, 'profesor')
        .replace(/\bnúm\./gi, 'número').replace(/\baprox\./gi, 'aproximadamente').replace(/\bpág\./gi, 'página')
        .replace(/\bEdo\.\s?Méx\./gi, 'Estado de México').replace(/\bS\.\s?XX\b/g, 'siglo veinte')
        .replace(/(\d{1,2})\s+(ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)\b\.?/gi, function (m, d, mes) { return d + ' de ' + MESES[mes.toLowerCase()]; })
        .replace(/\bsiglo XX\b/gi, 'siglo veinte').replace(/\bsiglo XIX\b/gi, 'siglo diecinueve').replace(/\bsiglo XXI\b/gi, 'siglo veintiuno')
        .replace(/\bSala 0(\d)\b/g, 'Sala $1')
        .replace(/[←-⇿☀-➿✦️]|[\uD83C-\uDBFF][\uDC00-\uDFFF]/g, ' ')
        .replace(/\s*·\s*/g, ', ').replace(/\s*[—–]\s*/g, ', ')
        .replace(/["“”«»]/g, '').replace(/\s+/g, ' ').trim();
    }
    function frases(t) {
      var out = [];
      (t.match(/[^.!?…]+[.!?…]+["')\]]*|[^.!?…]+$/g) || [t]).forEach(function (f) {
        f = f.trim();
        while (f.length > 220) {
          var c = f.lastIndexOf(', ', 200); if (c < 80) c = f.lastIndexOf(' ', 200); if (c < 40) c = 200;
          out.push(f.slice(0, c + 1).trim()); f = f.slice(c + 1).trim();
        }
        if (f) out.push(f);
      });
      return out;
    }

    function avisar(fin) {
      if (!opts.alCambiar) return;
      opts.alCambiar({ leyendo: activo, pausa: pausa, fin: !!fin, pct: cola.length ? Math.round(pos / cola.length * 100) : 0 });
    }
    function quitarResaltado() { if (resaltado) resaltado.classList.remove('mm-leyendo'); resaltado = null; }
    function resaltar(el) {
      if (!el || el === resaltado) return;
      quitarResaltado();
      resaltado = el;
      el.classList.add('mm-leyendo');
      var c = opts.contenedor;
      if (c && c.contains(el)) {
        var rc = c.getBoundingClientRect(), re = el.getBoundingClientRect();
        if (re.top < rc.top + 40 || re.bottom > rc.bottom - 60) {
          c.scrollTo({ top: c.scrollTop + (re.top - rc.top) - rc.height * 0.3, behavior: reduce ? 'auto' : 'smooth' });
        }
      }
    }

    function decir() {
      clearTimeout(vigil); clearTimeout(espera);
      if (!activo) return;
      if (pos >= cola.length) { terminar(true); return; }
      var item = cola[pos], g = ++gen, hecho = false;
      if (seg[item.s]) resaltar(seg[item.s].el);
      avisar();
      var u = new SpeechSynthesisUtterance(item.t);
      var v = voz();
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
      u.rate = opts.rapido ? Math.min(1.6, prefs.rate * 1.05) : prefs.rate;
      u.volume = prefs.vol;
      ref = u;
      var sig = function () {
        if (hecho || g !== gen || !activo) return;
        hecho = true; clearTimeout(vigil);
        pos++;
        espera = setTimeout(decir, item.ultima ? 260 : 40);
      };
      u.onstart = function () { hablo = true; };
      u.onend = sig;
      u.onerror = function (e) {
        if (g !== gen) return;
        if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
        if (e && e.error === 'not-allowed') { activo = false; var f = opts.alTerminar; terminar(false); if (f) f(false); return; }
        sig();
      };
      var ms = Math.max(3500, item.t.length * 85 / prefs.rate + 2500);
      (function vigilar() {
        vigil = setTimeout(function () {
          if (g !== gen || hecho) return;
          if (synth.speaking && !synth.paused) { vigilar(); return; }
          sig();
        }, ms);
      })();
      synth.speak(u);
    }
    function cortar() { gen++; clearTimeout(vigil); clearTimeout(espera); if (synth) synth.cancel(); }
    function terminar(fin) {
      var cb = fin ? opts.alTerminar : null;
      activo = false; pausa = false; quitarResaltado(); avisar(fin); cola = []; seg = []; pos = 0;
      if (cb) setTimeout(function () { cb(true); }, 120);
    }

    return {
      prefs: prefs,
      disponible: function () { return !!synth; },
      yaHablo: function () { return hablo; },
      leyendo: function () { return activo; },
      enPausa: function () { return pausa; },
      /* lista = [{ el, texto }] ; o = { desde, contenedor, alCambiar, rapido } */
      leer: function (lista, o) {
        if (!synth) return;
        cortar(); quitarResaltado();
        opts = o || {}; seg = lista || []; cola = [];
        seg.forEach(function (sgm, i) {
          var fr = frases(hablar(sgm.texto));
          fr.forEach(function (f, k) { cola.push({ t: f, s: i, ultima: k === fr.length - 1 }); });
        });
        pos = 0;
        var desde = opts.desde || 0;
        for (var j = 0; j < cola.length; j++) if (cola[j].s >= desde) { pos = j; break; }
        activo = true; pausa = false;
        setTimeout(decir, 60);
      },
      /* aviso corto que no resalta nada */
      anunciar: function (texto, o) {
        if (!synth || activo) return;
        this.leer([{ el: null, texto: texto }], o || { rapido: true });
      },
      /* como anunciar, pero interrumpe lo que se esté diciendo */
      decirYa: function (texto, o) {
        if (!synth) return;
        this.leer([{ el: null, texto: texto }], o || {});
      },
      pausar: function () { if (!activo) return; cortar(); activo = false; pausa = true; avisar(); },
      reanudar: function () { if (!pausa || !cola.length) return; pausa = false; activo = true; setTimeout(decir, 60); },
      detener: function () { cortar(); terminar(false); },
      saltar: function (dir) {
        if (!cola.length) return;
        var sActual = cola[Math.min(pos, cola.length - 1)].s, objetivo = Math.max(0, Math.min(seg.length - 1, sActual + dir));
        for (var i = 0; i < cola.length; i++) if (cola[i].s === objetivo) { pos = i; break; }
        cortar();
        activo = true; pausa = false; setTimeout(decir, 60);
      },
      velocidad: function (r) {
        prefs.rate = r;
        try { var g2 = JSON.parse(localStorage.getItem(PREF)) || {}; g2.rate = r; localStorage.setItem(PREF, JSON.stringify(g2)); } catch (e) {}
        if (activo) { cortar(); setTimeout(decir, 60); }
      }
    };
  })(); S3D.Voz = Voz;
});
