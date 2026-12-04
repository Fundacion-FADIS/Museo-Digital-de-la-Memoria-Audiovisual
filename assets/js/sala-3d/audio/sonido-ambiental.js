/* audio/sonido-ambiental.js
   SIN TRONIDOS: un volumen que va a empezar desde silencio arranca YA en silencio.
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 1550–2111).
   Comparte con otros archivos: Sonido.
   Usa de otros archivos: CONFIG.
   Se leen siempre al día desde S3D: Vida, Gama.
*/
SalaPartes.parte('audio/sonido-ambiental', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG;

  /* ======================================================================
     SIN TRONIDOS: un volumen que va a empezar desde silencio arranca YA en silencio.
     Las piezas de volumen nacen en 1 (el máximo). Si una nota se programa justo en el borde de un
     bloque de audio (cada 128 muestras), el navegador deja pasar ese 1 un instante antes de aplicar la
     entrada suave: un chasquido de hasta -2 dB en un sonido de -50 dB, que en la bocina suena a trueno.
     Se arregla en un solo lugar: la PRIMERA vez que a un volumen se le pide empezar casi en cero, se
     pone en cero desde ese momento. Nada más cambia (ni un volumen que ya suena, ni las frecuencias).
     ====================================================================== */
  (function sinTronidos() {
    var P = window.AudioParam && AudioParam.prototype; if (!P || P.__focineSinTrueno) return; P.__focineSinTrueno = true;
    var orig = P.setValueAtTime, vistos = typeof WeakSet === 'function' ? new WeakSet() : null;
    if (!orig || !vistos) return;
    P.setValueAtTime = function (v, t) {
      if (!vistos.has(this)) {
        vistos.add(this);
        try { if (this.defaultValue === 1 && Math.abs(v) < 0.01 && this.value === 1) this.value = v; } catch (e) {}
      }
      return orig.apply(this, arguments);
    };
  })();

  /* ======================================================================
     SONIDO AMBIENTAL (sintetizado, sin archivos): murmullo de sala,
     pasos al caminar, un tono suave al acercarte a una obra y sonidos de
     interfaz. Se activa con el primer clic (regla de los navegadores).
     Tecla M o botón de bocina para silenciar; la preferencia se guarda.
     ====================================================================== */
  var Sonido = (function () {
    var ctx = null, maestro = null, ambiente = null, ruido = null;
    var paisajeT = 0, eco = null, ecoSal = null, suave = null, vientoF = null, vientoG = null, horaCampana = -1, ultCampana = 0, ultTecolote = 0, ultRafaga = 0;
    /* ADMINISTRADOR CENTRAL (audio.js): un solo motor para todo el sitio, con canales, primer plano y tope de voces.
       La sala se conecta así: ambiente → canal "ambiente", radios de época → canal "musica",
       pasos, avisos y golpes → canal "sfx". Si audio.js no está, la sala arma su propio motor como antes. */
    var FA = window.FocineAudio && window.FocineAudio.contexto ? window.FocineAudio : null;
    var puertaAmb = null, puertaMus = null;
    function puertas(v, seg) {          /* el botón de sonido de la sala y "Silenciar sonidos" abren o cierran las tres salidas */
      [maestro, puertaAmb, puertaMus].forEach(function (g) { if (g && ctx) g.gain.setTargetAtTime(v, ctx.currentTime, seg || 0.1); });
    }
    var activo = true;
    try {
      /* una sola vez: devuelve el sonido a quien quedó en silencio por la tecla M al escribir (error ya corregido) */
      if (!localStorage.getItem('focine-museo-sonido-rev')) { localStorage.removeItem('focine-museo-sonido'); localStorage.setItem('focine-museo-sonido-rev', '2'); }
      activo = localStorage.getItem('focine-museo-sonido') !== 'off';
    } catch (e) {}

    /* la sala suena si su bocina está encendida y "Silenciar sonidos" (sección Sonido del menú) está apagado; los dos van juntos */
    var MOVIL_S = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
    function suena() { return activo && !document.documentElement.classList.contains('a11y-silencio'); }
    document.addEventListener('focine-a11y', function () {
      /* quien había apagado la bocina antes de este cambio: su elección pasa a "Silenciar sonidos" del menú */
      if (!activo && window.FocineA11y && window.FocineA11y.poner) {
        activo = true;
        try { localStorage.setItem('focine-museo-sonido', 'on'); } catch (e) {}
        if (!window.FocineA11y.estado().silencio) { window.FocineA11y.poner('silencio', true); return; }
      }
      if (maestro && ctx) puertas(suena() ? 1 : 0, 0.1);
      actualizarBoton();
    });

    function crearRuido() {
      if (FA && ctx === FA.contexto() && FA.ruido) return FA.ruido('cafe');   /* el mismo ruido para todo el sitio (pool) */
      var n = ctx.sampleRate * 2, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0), ult = 0;
      for (var i = 0; i < n; i++) {           // ruido café: grave y suave
        var b = Math.random() * 2 - 1;
        ult = (ult + 0.02 * b) / 1.02;
        d[i] = ult * 3.5;
      }
      return buf;
    }
    function iniciar() {
      if (ctx) { if (FA) FA.desbloquear(); else if (ctx.state === 'suspended') ctx.resume(); return; }
      if (FA && FA.contexto()) {
        /* con el administrador: su contexto único, su cadena de seguridad y sus canales */
        ctx = FA.contexto(); FA.desbloquear();
        maestro = ctx.createGain(); maestro.gain.value = suena() ? 1 : 0; maestro.connect(FA.canal('sfx'));
        puertaAmb = ctx.createGain(); puertaAmb.gain.value = suena() ? 1 : 0; puertaAmb.connect(FA.canal('ambiente'));
        puertaMus = ctx.createGain(); puertaMus.gain.value = suena() ? 1 : 0; puertaMus.connect(FA.canal('musica'));
        document.addEventListener('focine-audio-voz', function () { aplicarPlano(); });
      } else {
      if (!(window.AudioContext || window.webkitAudioContext)) return;
      /* "playback": la tarjeta de sonido trabaja con un búfer más amplio. Mientras la sala 3D ocupa el
         procesador, el audio ya no se queda sin datos (eso era lo que lo hacía cortarse y tronar) */
      var CA = window.AudioContext || window.webkitAudioContext;
      try { ctx = new CA({ latencyHint: 'playback' }); } catch (e) { ctx = new CA(); }
      maestro = ctx.createGain(); maestro.gain.value = suena() ? 1 : 0;
      /* CADENA DE SEGURIDAD (las bocinas nunca se saturan):
         1) compresor suave que empareja,  2) limitador de pared a −3 dB (nada pasa de ahí),
         3) un margen de volumen y  4) un recorte redondeado de último recurso (si algo llegara al tope,
         se redondea en vez de "reventar"). */
      try {
        var tope = ctx.createDynamicsCompressor(); tope.threshold.value = -16; tope.knee.value = 10; tope.ratio.value = 4; tope.attack.value = 0.005; tope.release.value = 0.3;
        var muro = ctx.createDynamicsCompressor(); muro.threshold.value = -4; muro.knee.value = 0; muro.ratio.value = 20; muro.attack.value = 0.001; muro.release.value = 0.12;
        var margen = ctx.createGain(); margen.gain.value = 0.85;
        var redondo = ctx.createWaveShaper(), N = 2048, curva = new Float32Array(N);
        for (var ci = 0; ci < N; ci++) { var xc = ci / (N - 1) * 2 - 1; curva[ci] = Math.abs(xc) < 0.7 ? xc : Math.sign(xc) * (0.7 + 0.3 * Math.tanh((Math.abs(xc) - 0.7) / 0.3)); }
        redondo.curve = curva; redondo.oversample = '2x';
        maestro.connect(tope); tope.connect(muro); muro.connect(margen); margen.connect(redondo); redondo.connect(ctx.destination);
      } catch (e) { maestro.connect(ctx.destination); }
      /* al volver a la pestaña o tras un tirón, el reloj de audio pudo seguir: no se dejan escapar sonidos amontonados */
      document.addEventListener('visibilitychange', function () {
        if (!ctx) return;
        if (document.hidden) { try { ctx.suspend(); } catch (e) {} }
        else if (suena()) { try { ctx.resume(); } catch (e) {} }
      });
      }
      ruido = crearRuido();
      iniciarPaisaje();
      actualizarBoton();
    }

    /* ------------------------------------------------------------------
       PAISAJE SONORO DEL VALLE (como en el index, más cuidado):
       se oye MUY bajito y cambia con la hora real del visitante, igual que la luz de la sala:
         · amanecer (5:30–8): coro de pajaritos y una tórtola
         · día (8–17:30): pajaritos de vez en cuando, tórtolas, una ráfaga de viento entre las hojas
         · atardecer (17:30–20): pocos pájaros, tórtolas y el viento que sube
         · noche (20–5:30): grillos y, muy de vez en cuando, un tecolote
       Al cambiar la hora, una campana lejana de iglesia da las campanadas (1 a 12).
       Todo pasa por un eco suave de sala y se reparte a izquierda y derecha.
       ------------------------------------------------------------------ */
    function volAmbiente() { var v = CONFIG.volumenAmbiente; return 0.9 * (v == null ? 1 : Math.max(0, +v || 0)); }
    function momento() {
      try { if (typeof S3D.Vida !== 'undefined' && S3D.Vida.fase) { var f = S3D.Vida.fase(); if (f) return f; } } catch (e) {}
      var d = new Date(), h = d.getHours() + d.getMinutes() / 60;
      return h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 20 ? 'atardecer' : 'noche';
    }
    function impulsoSala(dur, caida, canales) {       /* reverberación cálida (se calcula una vez) */
      dur = dur || 1.6; caida = caida || 3.2; canales = canales || 2;
      var n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(canales, n, ctx.sampleRate);
      for (var c = 0; c < canales; c++) {
        var d = b.getChannelData(c), lp = 0;
        for (var i = 0; i < n; i++) { lp = lp * 0.6 + (Math.random() * 2 - 1) * 0.4; d[i] = lp * Math.pow(1 - i / n, caida); }
      }
      return b;
    }
    /* ECO SEGÚN EL CUARTO: el eco es una "entrada" que se reparte en tres reverberaciones
       (pasillo corto, sala y salón grande). El Entorno mide el cuarto donde estás y las mezcla.
       En equipos de gama baja solo hay una (la de sala) y cambia cuánto se oye. */
    function crearEco() {
      eco = ctx.createGain(); ecoSal = [];
      var una = MOVIL_S || (typeof S3D.Gama !== 'undefined' && S3D.Gama.nivel && S3D.Gama.nivel() === 'baja');
      /* TELÉFONO: tres reverberaciones de hasta 3.2 s eran lo que más trabajo le daba al audio (y el audio sin
         tiempo truena). Ahí queda UNA, corta (0.9 s) y en mono: casi nada de trabajo, el eco se sigue oyendo. */
      [[0.55, 2.6, 0], [MOVIL_S ? 0.9 : 1.6, 3.2, 0.55], [3.2, 2.2, 0]].forEach(function (q, i) {
        if (una && i !== 1) return;
        var cv = ctx.createConvolver(), g = ctx.createGain();
        if (MOVIL_S) { try { cv.channelCount = 1; cv.channelCountMode = 'explicit'; } catch (e) {} }
        cv.buffer = impulsoSala(q[0], q[1], MOVIL_S ? 1 : 2); g.gain.value = q[2];
        eco.connect(cv); cv.connect(g); g.connect(ambiente); ecoSal[i] = g;
      });
    }
    function acustica(tam, abierto) {
      if (!ctx || !ecoSal || CONFIG.ecoPorCuarto === false) return;
      var t = ctx.currentTime, s = Math.max(0, Math.min(1, tam || 0)), seco = abierto ? 0.22 : 1;
      var g = [0.62 * (1 - s), 0.12 + 0.48 * (1 - Math.abs(2 * s - 1)), 0.62 * s];
      if (!ecoSal[0] && !ecoSal[2]) g[1] = 0.3 + 0.45 * s;
      for (var i = 0; i < 3; i++) if (ecoSal[i]) ecoSal[i].gain.setTargetAtTime(g[i] * seco, t, 0.9);
    }
    function lazo(buf, inicio) { var f = ctx.createBufferSource(); f.buffer = buf; f.loop = true; f.start(ctx.currentTime, inicio || 0); return f; }
    function respirar(param, frec, cuanto) {   /* un LFO lento que hace "respirar" un volumen o un filtro */
      var o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = frec; g.gain.value = cuanto;
      o.connect(g); g.connect(param); o.start(); return o;
    }
    function iniciarPaisaje() {
      ambiente = ctx.createGain(); ambiente.gain.value = 0.0001; ambiente.connect(puertaAmb || maestro);
      try { crearEco(); } catch (e) { eco = null; ecoSal = null; }
      /* BUS SUAVE para los sonidos de la sala viva: nada pica ni sobresalta */
      if (MOVIL_S) {
        /* teléfono: sin compresor aquí (la salida ya tiene su limitador); solo el redondeo de agudos */
        var redondoM = ctx.createBiquadFilter(); redondoM.type = 'highshelf'; redondoM.frequency.value = 5000; redondoM.gain.value = -4; redondoM.connect(ambiente);
        suave = ctx.createGain(); suave.gain.value = 0.7; suave.connect(redondoM);
      } else try {
        var comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -18; comp.knee.value = 14; comp.ratio.value = 2;   /* ligera: deja que lo lejano se oiga lejano */ comp.attack.value = 0.012; comp.release.value = 0.35;
        var calido = ctx.createBiquadFilter(); calido.type = 'lowshelf'; calido.frequency.value = 220; calido.gain.value = 2;
        var redondo = ctx.createBiquadFilter(); redondo.type = 'highshelf'; redondo.frequency.value = 5000; redondo.gain.value = -4;
        comp.connect(calido); calido.connect(redondo); redondo.connect(ambiente);
        var ganancia = ctx.createGain(); ganancia.gain.value = 0.75; ganancia.connect(comp);
        suave = ganancia;
      } catch (e) { suave = null; }
      /* aire de la sala: casi imperceptible, solo da "cuerpo" al silencio */
      if (!MOVIL_S) {                                    /* (en el teléfono no se oiría: está bajo los 240 Hz) */
        var aire = lazo(ruido), fa = ctx.createBiquadFilter(), ga = ctx.createGain();
        fa.type = 'lowpass'; fa.frequency.value = 240; ga.gain.value = 0.006;
        aire.connect(fa); fa.connect(ga); ga.connect(ambiente); respirar(ga.gain, 0.05, 0.0025);
      }
      /* viento afuera, entrando por las ventanas */
      var vi = lazo(ruido, 0.9); vientoF = ctx.createBiquadFilter(); vientoG = ctx.createGain();
      vientoF.type = 'bandpass'; vientoF.frequency.value = 420; vientoF.Q.value = 0.6; vientoG.gain.value = 0.009;
      vi.connect(vientoF); vientoF.connect(vientoG); vientoG.connect(ambiente);
      respirar(vientoG.gain, 0.07, 0.004); respirar(vientoF.frequency, 0.031, 90);
      ambiente.gain.setValueAtTime(0.0001, ctx.currentTime);
      ambiente.gain.exponentialRampToValueAtTime(Math.max(0.0001, volAmbiente()), ctx.currentTime + 4);
      var d = new Date(); horaCampana = d.getHours();
      clearTimeout(paisajeT); paisajeT = setTimeout(evento, 1500);
    }
    /* salida de cada sonido: un lugar a la izquierda/derecha, un poco de eco */
    function voz(pan, humedo) {
      var g = ctx.createGain(); g.gain.value = 1.6;              /* los animalitos se distinguen sobre el aire, sin sobresaltar */
      if (ctx.createStereoPanner) { var p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); g.connect(p); p.connect(ambiente); }
      else g.connect(ambiente);
      if (eco && humedo) { var w = ctx.createGain(); w.gain.value = humedo; g.connect(w); w.connect(eco); }
      return g;
    }
    function azar(a, b) { return a + Math.random() * (b - a); }
    function envolvente(g, t, pico, ataque, fin) {
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + fin);
    }
    /* pajaritos: tres "especies" para que no suene repetido */
    function pajaro(retraso) {
      if (FA && !FA.cupo('ambiente', 1)) return;
      var t = ctx.currentTime + (retraso || 0), out = voz(azar(-0.9, 0.9), 0.35), tipo = Math.random(), vol = azar(0.0105, 0.019);   /* antes casi no se oían */
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain();
      o.type = 'sine'; o2.type = 'sine'; g2.gain.value = 0.18; g.gain.value = 0.0001;
      o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
      var fin;
      if (tipo < 0.45) {                                   /* trino: chips rápidos que suben */
        var n = 3 + Math.floor(Math.random() * 4), base = azar(2700, 3900), paso = azar(0.075, 0.11);
        for (var k = 0; k < n; k++) {
          var t0 = t + k * paso, f0 = base * (1 + k * 0.02);
          o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f0 * 1.32, t0 + paso * 0.6);
          o2.frequency.setValueAtTime(f0 * 2, t0); o2.frequency.exponentialRampToValueAtTime(f0 * 2.64, t0 + paso * 0.6);
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + paso * 0.75);
        }
        fin = t + n * paso + 0.05;
      } else if (tipo < 0.75) {                            /* llamado de dos notas: "fi-yuu" */
        var a = azar(3300, 4100);
        o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(a * 1.08, t + 0.12);
        o.frequency.setValueAtTime(a * 0.86, t + 0.2); o.frequency.exponentialRampToValueAtTime(a * 0.68, t + 0.42);
        o2.frequency.setValueAtTime(a * 2, t); o2.frequency.setValueAtTime(a * 1.72, t + 0.2);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(vol * 0.2, t + 0.15);
        g.gain.exponentialRampToValueAtTime(vol * 0.9, t + 0.23); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
        fin = t + 0.5;
      } else {                                             /* gorjeo: nota que tiembla */
        var b = azar(2900, 3600), dur = azar(0.45, 0.8), vib = ctx.createOscillator(), vg = ctx.createGain();
        vib.frequency.value = azar(22, 34); vg.gain.value = b * 0.09; vib.connect(vg); vg.connect(o.frequency);
        o.frequency.setValueAtTime(b, t); o.frequency.linearRampToValueAtTime(b * azar(0.9, 1.15), t + dur);
        o2.frequency.setValueAtTime(b * 2, t);
        envolvente(g, t, vol * 0.8, 0.06, dur);
        vib.start(t); vib.stop(t + dur + 0.05);
        fin = t + dur + 0.05;
      }
      o.start(t); o2.start(t); o.stop(fin); o2.stop(fin);
    }
    function tortola() {                               /* tórtola: "cuu-cuuu" grave y lejana */
      var t = ctx.currentTime, out = voz(azar(-0.7, 0.7), 0.5), base = azar(470, 560);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.connect(out);
      [[0, 0.32], [0.48, 0.62]].forEach(function (nota, i) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t0 = t + nota[0];
        o.type = 'sine'; o.frequency.setValueAtTime(base * (i ? 0.94 : 1.06), t0); o.frequency.exponentialRampToValueAtTime(base * (i ? 0.86 : 0.97), t0 + nota[1]);
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.017, t0 + 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t0 + nota[1]);
        o.connect(g); g.connect(lp); o.start(t0); o.stop(t0 + nota[1] + 0.05);
      });
    }
    function grillos() {                               /* uno o dos grillos, cri-cri-cri */
      var cuantos = Math.random() < 0.2 ? 2 : 1;          /* casi siempre uno solo */
      for (var c = 0; c < cuantos; c++) {
        var t = ctx.currentTime + c * azar(0.15, 0.5), out = voz(azar(-0.8, 0.8), 0.25), o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = azar(4200, 4800); g.gain.value = 0.0001;
        var grupos = 2 + Math.floor(Math.random() * 2), vol = azar(0.008, 0.014);   /* más cortos y más bajitos */
        for (var k = 0; k < grupos; k++) for (var j = 0; j < 3; j++) {
          var t0 = t + k * 0.42 + j * 0.055;
          g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.04);
        }
        o.connect(g); g.connect(out); o.start(t); o.stop(t + grupos * 0.42 + 0.1);
      }
    }
    function tecolote() {                              /* tecolote lejano: "hu… hu-huu" */
      var t = ctx.currentTime, out = voz(azar(-0.6, 0.6), 0.9);
      [[0, 0.3], [0.7, 0.18], [0.95, 0.42]].forEach(function (n) {
        var o = ctx.createOscillator(), g = ctx.createGain(), t0 = t + n[0];
        o.type = 'sine'; o.frequency.setValueAtTime(390, t0); o.frequency.exponentialRampToValueAtTime(350, t0 + n[1]);
        envolvente(g, t0, 0.0155, 0.06, n[1]); o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + n[1] + 0.05);
      });
    }
    function rafaga() {                                /* el viento sube un momento entre las hojas */
      if (!vientoG) return;
      var t = ctx.currentTime, d = azar(3, 5);
      vientoG.gain.cancelScheduledValues(t); vientoG.gain.setValueAtTime(vientoG.gain.value, t);
      vientoG.gain.linearRampToValueAtTime(0.045, t + d * 0.4); vientoG.gain.linearRampToValueAtTime(0.009, t + d);
      var hojas = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain(), out = voz(azar(-0.6, 0.6), 0.2);
      hojas.buffer = ruido; hp.type = 'highpass'; hp.frequency.value = 2400;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.01, t + d * 0.45); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      hojas.connect(hp); hp.connect(g); g.connect(out); hojas.start(t, Math.random(), d + 0.1);
    }
    function campana(veces) {                          /* campana de iglesia lejana: da la hora */
      var vel = 2.6;
      for (var k = 0; k < veces; k++) (function (k) {
        var t = ctx.currentTime + 0.3 + k * vel, out = voz(-0.35, 1.2), lp = ctx.createBiquadFilter();
        lp.type = 'lowpass'; lp.frequency.value = 1700; lp.connect(out);
        [[1, 0.0103], [2, 0.0052], [2.4, 0.0043], [3, 0.003], [4.2, 0.0017]].forEach(function (pz) {
          var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = 311 * pz[0];
          envolvente(g, t, pz[1], 0.01, 4.2 / Math.sqrt(pz[0])); o.connect(g); g.connect(lp); o.start(t); o.stop(t + 4.5);
        });
      })(k);
    }
    function evento() {
      clearTimeout(paisajeT);
      var espera = 6000;                                   /* en silencio o en otra pestaña: solo revisa de vez en cuando */
      try {
        if (ctx && ctx.state === 'running' && suena() && !document.hidden && volAmbiente() > 0) {
          var m = momento(), r = Math.random(), ahora = Date.now(), d = new Date(), aves = turno('pajaro', 1.6, 0);
          /* al cambiar la hora: las campanadas de la iglesia (una vez) */
          if (d.getHours() !== horaCampana) {
            horaCampana = d.getHours();
            if (d.getMinutes() < 5 && ahora - ultCampana > 60000) { var vc = horaCampana % 12 || 12; ultCampana = ahora; turno('evento', vc * 2.6 + 3, 2); campana(vc); }
          }
          if (m === 'noche') {
            /* grillos de vez en cuando, no sin parar: a veces cantan, a veces hay un rato de silencio */
            if (!hablaAlguien() && r < 0.5) grillos();
            if (ahora - ultTecolote > 70000 && r > 0.88 && turno('evento', 1.6, 1)) { ultTecolote = ahora; tecolote(); }
            espera = r < 0.3 ? azar(14000, 26000) : azar(5000, 11000);
          } else if (m === 'amanecer') {
            if (aves) { pajaro(); if (r < 0.6) pajaro(azar(0.2, 0.9)); if (r < 0.25) pajaro(azar(0.9, 1.6)); if (r > 0.92) tortola(); }
            espera = azar(900, 2400);
          } else if (m === 'dia') {
            if (aves) { if (r < 0.62) pajaro(); else if (r < 0.78) tortola(); if (r < 0.2) pajaro(azar(0.3, 0.8)); }
            espera = azar(2200, 5200);
          } else {                                       /* atardecer */
            if (aves) { if (r < 0.4) pajaro(); else if (r < 0.65) tortola(); }
            espera = azar(3000, 6500);
          }
          if (m !== 'noche' && ahora - ultRafaga > 25000 && Math.random() < 0.18 && !hablaAlguien()) { ultRafaga = ahora; rafaga(); }
        }
      } catch (e) {}
      paisajeT = setTimeout(evento, espera);
    }
    function listo() { return ctx && activo && ctx.state === 'running'; }
    // Paso sobre piso de loseta: golpe grave del talón + roce del zapato.
    // (Antes usaba solo un filtro sobre ruido grave y quedaba casi inaudible.)
    var ruidoBlanco = null, pie = 0, superficie = 'piedra';
    function blanco() {
      if (!ruidoBlanco) {
        var n = Math.floor(ctx.sampleRate * 0.3);
        ruidoBlanco = ctx.createBuffer(1, n, ctx.sampleRate);
        var d = ruidoBlanco.getChannelData(0);
        for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      }
      return ruidoBlanco;
    }
    /* un golpe de ruido filtrado (para pasos, obturador, páginas…) */
    function golpeRuido(t, vol, ataque, caida, filtros, destino) {
      if (FA && !FA.cupo('sfx', ataque + caida)) return;                 /* tope de voces: mejor callar uno que entrecortar todos */
      var src = ctx.createBufferSource(); src.buffer = blanco();
      var nodo = src;
      filtros.forEach(function (f) { var bq = ctx.createBiquadFilter(); bq.type = f[0]; bq.frequency.value = f[1]; if (f[2]) bq.Q.value = f[2]; nodo.connect(bq); nodo = bq; });
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + ataque);
      g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida);
      nodo.connect(g); g.connect(destino || maestro);
      src.start(t, Math.random() * 0.15, ataque + caida + 0.02);
    }
    function golpeTono(t, f0, f1, vol, dur, tipo, destino) {
      if (FA && !FA.cupo('sfx', dur)) return;
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo || 'sine';
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur * 0.8);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + Math.min(0.008, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(destino || maestro);
      o.start(t); o.stop(t + dur + 0.02);
    }
    /* PASOS SEGÚN EL PISO (lo detecta el módulo Suelo con un rayo hacia abajo):
         madera → golpe hueco que resuena y, de vez en cuando, un rechinido
         piedra → taconeo seco y corto, con un poco de eco
         tierra → crujido suave de tierra suelta, sin golpe de tacón */
    function paso(intensidad) {
      if (!listo()) return;
      var vol = Math.max(0, CONFIG.volumenPasos) * (intensidad || 1);
      if (!vol) return;
      vol *= superficie === 'madera' ? 0.65 : superficie === 'tierra' ? 1.5 : 0.9;   /* la madera retumbaba y la tierra casi no se oía */
      var t = ctx.currentTime + 0.005;
      pie = 1 - pie;                                   // izquierdo / derecho suenan un poco distinto
      var tono = (pie ? 1 : 0.9) * (0.94 + Math.random() * 0.12);
      if (superficie === 'madera') {
        golpeTono(t, 150 * tono, 68, 0.6 * vol, 0.16);
        golpeRuido(t, 0.3 * vol, 0.004, 0.11, [['bandpass', 640 * tono, 2.2]]);
        golpeRuido(t + 0.012, 0.07 * vol, 0.003, 0.045, [['bandpass', 1600, 0.8], ['lowpass', 2600]]);
        if (Math.random() < 0.04) golpeTono(t + 0.05, 260 + Math.random() * 40, 220, 0.03 * vol, 0.22, 'sine');   /* tabla que cruje, de vez en cuando */
        if (eco) golpeRuido(t + 0.004, 0.07 * vol, 0.003, 0.08, [['bandpass', 700, 1]], eco);
      } else if (superficie === 'tierra') {
        for (var k = 0; k < 3; k++) golpeRuido(t + k * 0.022 + Math.random() * 0.01, (0.22 - k * 0.05) * vol, 0.006, 0.07 + k * 0.02, [['lowpass', 900 * tono], ['highpass', 120]]);
        golpeTono(t, 80 * tono, 45, 0.18 * vol, 0.1);
        if (eco) golpeRuido(t + 0.004, 0.04 * vol, 0.006, 0.06, [['lowpass', 900]], eco);
      } else {
        // piedra / baldosa: talón grave corto + chasquido de la suela
        golpeTono(t, 115 * tono, 50, 0.5 * vol, 0.11);
        golpeRuido(t, 0.28 * vol, 0.003, 0.06, [['highpass', 700], ['lowpass', 2600 * tono]]);
        if (eco) golpeRuido(t + 0.004, 0.08 * vol, 0.003, 0.06, [['highpass', 1200]], eco);
      }
    }
    /* sonido de época al "despertar" una foto: obturador de cámara, página que se pasa o proyector */
    function despierta(tipo) {
      if (!listo()) return;
      var t = ctx.currentTime + 0.01, v = 0.07 * (CONFIG.volumenDespertar == null ? 1 : +CONFIG.volumenDespertar), dest = suave || maestro;
      if (!v) return;
      v *= tipo === 'pagina' ? 2 : tipo === 'proyector' ? 1.4 : 3.5;   /* parejos entre sí y audibles */
      hacerHueco(0.7, 700);
      if (tipo === 'pagina') {                       /* una hoja que se pasa: aire suave */
        golpeRuido(t, 0.45 * v, 0.08, 0.26, [['bandpass', 1800, 0.6], ['lowpass', 3800]], dest);
        golpeRuido(t + 0.18, 0.28 * v, 0.05, 0.18, [['bandpass', 2400, 0.7], ['lowpass', 4200]], dest);
      } else if (tipo === 'proyector') {             /* el proyector arranca: el carrete gira despacio y toma vuelo */
        for (var i = 0; i < 12; i++) golpeRuido(t + i * (0.07 - i * 0.003), (0.12 + 0.12 * Math.min(1, i / 5)) * v, 0.004, 0.03, [['bandpass', 1100, 1.2], ['lowpass', 2400]], dest);
        golpeTono(t, 70, 66, 0.12 * v, 0.9, 'sine', dest);
      } else {                                       /* obturador de cámara antigua: dos "clic" de madera y metal */
        golpeRuido(t, 0.5 * v, 0.003, 0.035, [['bandpass', 2200, 1.1], ['lowpass', 4200]], dest);
        golpeTono(t, 1400, 900, 0.06 * v, 0.05, 'sine', dest);
        golpeRuido(t + 0.09, 0.38 * v, 0.003, 0.045, [['bandpass', 1800, 1.1], ['lowpass', 3600]], dest);
        golpeTono(t + 0.09, 1100, 760, 0.05 * v, 0.06, 'sine', dest);
      }
      if (eco) golpeRuido(t + 0.01, 0.08 * v, 0.006, 0.1, [['bandpass', 1600, 0.8]], eco);
    }
    function tono(frecs, vol, dur) {
      if (!listo()) return;
      vol *= CONFIG.volumenAvisos == null ? 1 : Math.max(0, +CONFIG.volumenAvisos || 0);
      if (!vol) return;
      var t = ctx.currentTime;
      hacerHueco(0.55, 1100 + dur * 300);
      frecs.forEach(function (f, i) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        g.gain.setValueAtTime(0, t + i * 0.06);
        g.gain.linearRampToValueAtTime(vol, t + i * 0.06 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.06 + dur);
        o.connect(g); g.connect(maestro);
        o.start(t + i * 0.06); o.stop(t + i * 0.06 + dur + 0.05);
      });
    }
    function barrido() {                      // "whoosh" al abrir una ficha o cambiar de obra
      if (!listo()) return;
      var t = ctx.currentTime;
      var src = ctx.createBufferSource(); src.buffer = ruido;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.8;
      f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(2400, t + 0.35);
      var g = ctx.createGain();
      var va = CONFIG.volumenAvisos == null ? 1 : Math.max(0, +CONFIG.volumenAvisos || 0); if (!va) return;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.126 * va, t + 0.1); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      src.connect(f); f.connect(g); g.connect(maestro);
      src.start(t, 0, 0.5);
    }
    /* La bocina de la barra y la tecla M manejan el MISMO interruptor que "Silenciar sonidos" de la
       sección Sonido del menú de accesibilidad: cambiar uno cambia el otro. Si el menú aún no carga,
       la bocina funciona sola como antes. */
    function alternar() {
      iniciar();
      var A = window.FocineA11y;
      if (A && A.poner && A.estado) {
        if (!activo) { activo = true; try { localStorage.setItem('focine-museo-sonido', 'on'); } catch (e) {} }
        var mudo = !!A.estado().silencio;
        A.poner('silencio', !mudo);              /* avisa con "focine-a11y": se abren o cierran las salidas y se pinta el botón */
        if (maestro) puertas(suena() ? 1 : 0, 0.1);
        actualizarBoton();
        if (suena()) tono([660, 880], 0.05, 0.6);
        return;
      }
      activo = !activo;
      try { localStorage.setItem('focine-museo-sonido', activo ? 'on' : 'off'); } catch (e) {}
      if (maestro) puertas(suena() ? 1 : 0, 0.1);
      actualizarBoton();
      if (suena()) tono([660, 880], 0.05, 0.6);
    }
    function actualizarBoton() {
      var b = document.querySelector('.mm-sonido');
      if (!b) return;
      var on = suena();
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.setAttribute('aria-label', on ? 'Silenciar sonidos' : 'Activar sonidos');
      b.classList.toggle('is-mudo', !on);
    }
    /* ==================================================================
       LA MEZCLA: que todo se oiga, sin encimarse
         1. PRIMER PLANO: cuando habla el lector, suena un testimonio o un video, el ambiente se hace a
            un lado (queda bajito, no se apaga); con la ficha abierta, solo baja a menos de la mitad.
         2. HUECO: los avisos cortos (las notas al acercarte, el clic de la foto) abren un hueco
            de un segundo en el ambiente para que se distingan.
         3. TURNOS: los sonidos protagonistas (campanas, voces, crujidos, el gato, cohetes, la banda…)
            esperan su turno: nunca suenan dos a la vez, y entre uno y otro queda un respiro.
            Los pájaros tampoco se pisan entre ellos. El trueno no espera: la tormenta manda.
       ================================================================== */
    var motivos = {}, hueco = 1, huecoT = 0, ocupado = {}, protagonista = 0, planoFirma = '';
    function hablaAlguien() { return !!((FA && FA.hablando()) || motivos.voz || motivos.testimonio || motivos.video || motivos.embebido); }
    /* con el administrador, la voz ya baja el canal de ambiente (al instante, con fundido): aquí solo queda la ficha abierta */
    function factorPlano() { return FA ? (motivos.ficha ? 0.4 : 1) : (hablaAlguien() ? 0.14 : motivos.ficha ? 0.4 : 1); }
    function aplicarPlano() {
      if (ambiente && ctx) ambiente.gain.setTargetAtTime(Math.max(0.0001, volAmbiente() * factorPlano() * hueco), ctx.currentTime, hueco < 1 ? 0.08 : 0.35);
    }
    function atenuar(si, motivo) { motivos[motivo || 'ficha'] = !!si; if (FA && motivo === 'embebido') FA.hablar(!!si, 'embebido'); aplicarPlano(); }
    function hacerHueco(prof, ms) {
      if (FA) { FA.hueco(prof, ms); return; }                            /* hueco suave del administrador: sin bombeo */
      hueco = prof; aplicarPlano(); clearTimeout(huecoT);
      huecoT = setTimeout(function () { hueco = 1; aplicarPlano(); }, ms);
    }
    /* grupo: 'evento' (protagonistas), 'pajaro', etc.  prio: 0 = de fondo, 1 = protagonista, 2 = no espera */
    function turno(grupo, dur, prio) {
      if (!ctx) return false;
      var t = ctx.currentTime; prio = prio == null ? 1 : prio;
      if (prio < 2 && hablaAlguien()) return false;              /* mientras alguien habla, nada interrumpe */
      if (prio < 2 && t < (ocupado[grupo] || 0)) return false;
      if (prio === 1 && t < protagonista) return false;
      ocupado[grupo] = Math.max(ocupado[grupo] || 0, t + dur);
      if (prio >= 1) protagonista = Math.max(protagonista, t + dur + 0.9);
      return true;
    }
    /* quién habla: el lector, un audio o un video de la ficha (los videos mudos de las texturas no cuentan) */
    setInterval(function () {
      if (!ctx || FA) return;                                            /* con el administrador se sabe por eventos, no por sondeo */
      var voz = false, au = false, vi = false;
      try { voz = !!(window.speechSynthesis && speechSynthesis.speaking && !speechSynthesis.paused); } catch (e) {}
      var L = document.getElementsByTagName('audio'), i;
      for (i = 0; i < L.length; i++) if (!L[i].paused && !L[i].muted && L[i].volume > 0) au = true;
      L = document.getElementsByTagName('video');
      for (i = 0; i < L.length; i++) if (!L[i].paused && !L[i].muted && L[i].volume > 0) vi = true;
      var f = voz + ':' + au + ':' + vi;
      if (f === planoFirma) return;
      planoFirma = f; motivos.voz = voz; motivos.testimonio = au; motivos.video = vi; aplicarPlano();
    }, 300);
    // Pestaña oculta o minimizada: el sintetizador se detiene (no gasta procesador ni batería). Con el administrador, lo hace él
    document.addEventListener('visibilitychange', function () {
      if (!ctx || FA) return;
      try {
        if (document.hidden) { if (ctx.state === 'running') ctx.suspend(); }
        else if (ctx.state === 'suspended') ctx.resume();
      } catch (e) {}
    });
    function sonoteca(grupo, lista) {   /* BIBLIOTECA DE SONIDOS (solo ?debug=1): el panel de depuración → 🔊 Sonidos los lista y los toca */
      if (!/[?&]debug=1\b/.test(location.search)) return;
      var S = window.SONOTECA = window.SONOTECA || [];
      lista.forEach(function (x) { x.grupo = grupo; for (var i = 0; i < S.length; i++) if (S[i].id === x.id) { S[i] = x; return; } S.push(x); });
    }
    sonoteca('Ambiente del lugar (sonido-ambiental.js)', [
      { id: 'amb-lazo', nombre: 'Viento y aire de fondo («lazo», continuo; aquí más fuerte para oírlo)', tocar: function () {
        var vi = lazo(ruido, 0.9), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = 0.6; g.gain.value = 0.0001;
        var ai = lazo(ruido), fa = ctx.createBiquadFilter(), ga = ctx.createGain(); fa.type = 'lowpass'; fa.frequency.value = 240; ga.gain.value = 0.04;
        vi.connect(f); f.connect(g); ai.connect(fa); fa.connect(ga); ga.connect(g); g.connect(ambiente || maestro); g.gain.setTargetAtTime(0.08, ctx.currentTime, 0.4);
        var lfo = respirar(f.frequency, 0.15, 90);
        var fin = function () { try { g.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.3); setTimeout(function () { try { vi.stop(); ai.stop(); lfo.stop(); g.disconnect(); } catch (e) {} }, 1200); } catch (e) {} };
        var t = setTimeout(fin, 12000); return { parar: function () { clearTimeout(t); fin(); } };
      } },
      { id: 'amb-pajaro', nombre: 'Pájaro', tocar: function () { pajaro(0); } },
      { id: 'amb-tortola', nombre: 'Tórtola', tocar: function () { tortola(); } },
      { id: 'amb-grillos', nombre: 'Grillos', tocar: function () { grillos(); } },
      { id: 'amb-tecolote', nombre: 'Tecolote', tocar: function () { tecolote(); } },
      { id: 'amb-rafaga', nombre: 'Ráfaga de viento', tocar: function () { rafaga(); } },
      { id: 'amb-campana', nombre: 'Campanadas (3)', tocar: function () { campana(3); } },
      { id: 'pasos-tuyos', nombre: 'Tus pasos (según el piso donde estás)', tocar: function () { paso(1); setTimeout(function () { paso(0.9); }, 420); setTimeout(function () { paso(1); }, 840); } },
      { id: 'desp-pagina', nombre: 'Despertar: hoja que se pasa', tocar: function () { despierta('pagina'); } },
      { id: 'desp-proyector', nombre: 'Despertar: proyector que arranca', tocar: function () { despierta('proyector'); } },
      { id: 'desp-otro', nombre: 'Despertar: otro', tocar: function () { despierta('otro'); } }
    ]);
    return {
      iniciar: iniciar, paso: paso, barrido: barrido, alternar: alternar, atenuar: atenuar, despierta: despierta, acustica: acustica,
      turno: turno, hablaAlguien: hablaAlguien,
      /* el piso bajo tus pies (madera, piedra o tierra): cambia el sonido de los pasos */
      superficie: function (t) { if (t) superficie = t; return superficie; },
      /* para los sonidos de la sala habitada (radio de cada sección, foco): solo si el sonido está activo */
      nucleo: function () { return suena() && listo() ? { ctx: ctx, maestro: maestro, destino: ambiente || maestro, suave: suave || ambiente || maestro, musica: puertaMus, ruido: ruido, eco: eco } : null; },
      actualizarBoton: actualizarBoton,
      acercarse: function () { tono([523.25, 783.99, 1046.5], 0.017, 1.4); },
      /* al entrar a una sección nueva: tres notas suaves y graves, más calladas que "acercarse" */
      seccion: function () { tono([392, 587.33, 880], 0.0165, 1.8); },
      /* al salir de una sección completa: acorde ascendente, un poco más lleno */
      sello: function () { tono([523.25, 659.25, 783.99, 1046.5], 0.0135, 2.4); },
      /* al pisar una huella: crujido de tierra (Antiguo) o un destello electrónico (Digital), muy suaves */
      huella: function (digital) {
        if (!listo()) return;
        var va = CONFIG.volumenAvisos == null ? 1 : Math.max(0, +CONFIG.volumenAvisos || 0); if (!va) return;   /* dic. 2026: también sigue el volumen de los avisos */
        var t = ctx.currentTime;
        if (digital) {
          var o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'sine'; o.frequency.setValueAtTime(1480, t); o.frequency.exponentialRampToValueAtTime(1980, t + 0.06);
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.018 * va), t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
          o.connect(g); g.connect(maestro); o.start(t); o.stop(t + 0.18);
        } else {
          var src = ctx.createBufferSource(); src.buffer = ruido;
          var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 1.2; f.frequency.value = 900 + Math.random() * 500;
          var g2 = ctx.createGain();
          g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(Math.max(0.0002, 0.32 * va), t + 0.008); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
          src.connect(f); f.connect(g2); g2.connect(maestro); src.start(t, Math.random() * 1.5, 0.15);
        }
      },
      ui: function () { tono([880], 0.03, 0.25); },
      tecla: function () {                    // golpecito de máquina de escribir: QUITADO (dic. 2026); se deja mudo por si alguien lo llama
        return;
        if (!listo()) return;
        var t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = ruido;
        var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2.5; f.frequency.value = 2600 + Math.random() * 900;
        var g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.05, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0008, t + 0.035);   /* entra en 3 ms: sin chasquido */
        src.connect(f); f.connect(g); g.connect(maestro);
        src.start(t, Math.random(), 0.05);
      },
      cerrar: function () { tono([660, 494], 0.022, 0.22); },          // dos notas que bajan
      favorita: function () { tono([659.25, 987.77], 0.035, 0.5); },   // dos notas que suben
      vista: function () { tono([783.99, 1046.5, 1318.5], 0.028, 0.7); } // obra nueva conocida
    };
  })(); S3D.Sonido = Sonido;
  /* avisos e interfaz: se toman solos de lo que Sonido ofrece (si se agrega otro aviso a la lista, aparece) */
  (function () {
    if (!/[?&]debug=1\b/.test(location.search)) return;
    var N = { acercarse: 'Cerca de una obra', seccion: 'Sección nueva', sello: 'Sección completa', barrido: 'Barrido (abrir ficha)', ui: 'Clic de interfaz',
              cerrar: 'Cerrar', favorita: 'Favorita', vista: 'Obra vista' };
    var S = window.SONOTECA = window.SONOTECA || [];
    Object.keys(N).forEach(function (k) { if (typeof Sonido[k] === 'function') S.push({ id: 'aviso-' + k, grupo: 'Avisos e interfaz (sonido-ambiental.js)', nombre: N[k], tocar: function () { Sonido[k](); } }); });
    S.push({ id: 'aviso-huella-a', grupo: 'Avisos e interfaz (sonido-ambiental.js)', nombre: 'Huella (Antiguo)', tocar: function () { Sonido.huella(false); } });
    S.push({ id: 'aviso-huella-d', grupo: 'Avisos e interfaz (sonido-ambiental.js)', nombre: 'Huella (Digital)', tocar: function () { Sonido.huella(true); } });
  })();
});
