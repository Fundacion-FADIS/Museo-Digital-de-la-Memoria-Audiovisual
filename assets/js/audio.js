/* ============================================================
   audio.js — Archivo FOCINE
   ADMINISTRADOR CENTRAL DE SONIDO (window.FocineAudio)
   Va en el <head> de las páginas que suenan (index, salas, sala-3d), ANTES de sus scripts.

   POR QUÉ EXISTE (lo que fallaba):
     · Cada parte creaba su propio motor de sonido (AudioContext). En un teléfono, abrir un segundo
       motor puede CORTAR al primero: "un sonido nuevo interrumpe a otro".
     · Cuando alguien habla (lector, testimonio, video) lo demás bajaba tarde (se revisaba cada 300 ms)
       y los avisos cortos hundían el ambiente de golpe (bombeo que se oye como cortes).
     · En iPhone, tras una llamada o al cambiar de app el sonido quedaba "interrumpido" y mudo.
     · No había tope de voces: en un teléfono ocupado con el 3D, el audio se quedaba sin datos.

   CÓMO ESTÁ ARMADO:
     UN solo AudioContext para todo ("playback": búfer amplio, no se entrecorta).
     CINCO CANALES, cada uno con su volumen y su tope de voces:
        musica   → melodías de fondo (radios de época)
        ambiente → paisaje, sonidos de cada sección, vida cotidiana
        sfx      → efectos (pasos, puertas, objetos, golpes)
        ui       → avisos de interfaz (notas, clac del proyector)
        voz      → voces y testimonios (lo que manda)
     Canales → BUS MAESTRO → compresor suave → limitador de pared → margen → recorte redondeado → bocinas.
     PRIMER PLANO (ducking): mientras suena algo de la voz (canal "voz", un <audio>/<video> de la página
       o el lector en voz alta), música, ambiente y efectos bajan SUAVE (ataque 0.25 s, regreso 0.9 s).
       Se entera al instante por los eventos play/pause/ended (no por sondeo).
     HUECO SUAVE: un aviso corto abre un hueco discreto (−3 dB) en el ambiente; varios seguidos no "bombean".

   USO (desde cualquier script):
     var A = window.FocineAudio;
     A.contexto()                         → el AudioContext compartido (o null si el navegador no tiene)
     A.canal('ambiente')                  → nodo de entrada del canal (conecta ahí tus nodos)
     A.reproducir({ buffer, canal: 'sfx', vol: 0.5, loop: false, pan: 0, fadeIn: 0.02, prioridad: 1,
                    escena: 'sala', grupo: 'pasos', maxGrupo: 4, retraso: 0, inicio: 0 })
         → voz con: detener(fade), pausar(fade), reanudar(fade), reiniciar(), volumen(v, seg), viva()
     A.cargar(url)  → Promise<AudioBuffer> (se descarga y decodifica UNA vez; las demás veces sale del pool)
     A.ruido('blanco' | 'cafe')           → búfer de ruido compartido (se calcula una vez)
     A.cupo(canal, segundos)              → true si hay lugar para un sonido más en ese canal (tope de voces)
     A.hueco(prof, ms)                    → abre un hueco suave en el ambiente para un aviso corto
     A.hablar(true|false, motivo)         → avisa que una voz empieza/termina (baja lo demás)
     A.hablando()                         → true mientras habla alguien
     A.volumen(canal, v, seg)             → volumen de un canal; A.silenciar(true|false)
     A.liberar(escena)                    → detiene con fundido y suelta todo lo de esa escena/vista
     A.alDesbloquear(fn)                  → corre fn cuando el navegador ya permite sonar
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineAudio) return;
  var html = document.documentElement;
  var CA = window.AudioContext || window.webkitAudioContext;

  /* ---------- 0. SIN TRONIDOS: un volumen que va a empezar desde silencio arranca ya en silencio
     (si una nota cae justo en el borde de un bloque de audio, el navegador dejaba pasar el volumen
     máximo un instante: un chasquido de hasta −2 dB). Se arregla una sola vez para todo el sitio. ---------- */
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

  /* ---------- 1. CONFIGURACIÓN DE CANALES ---------- */
  var CANALES = {
    musica:   { vol: 1, max: 12, duck: 0.22 },
    ambiente: { vol: 1, max: 40, duck: 0.18 },
    sfx:      { vol: 1, max: 24, duck: 0.55 },
    ui:       { vol: 1, max: 8,  duck: 1 },
    voz:      { vol: 1, max: 4,  duck: 1 }
  };
  var ATAQUE = 0.25, REGRESO = 0.9;
  /* TELÉFONOS: el procesador también mueve la sala 3D. Con menos voces a la vez y una cadena de salida
     más ligera, el audio ya no se queda sin datos (eso lo hacía trabarse y callarse en celulares). */
  var MOVIL = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent || '');
  if (MOVIL) { CANALES.musica.max = 6; CANALES.ambiente.max = 10; CANALES.sfx.max = 8; CANALES.ui.max = 4; }
  var ANDROID = /Android/i.test(navigator.userAgent || '');

  var ctx = null, maestro = null, silencio = false, buses = {}, duckers = {}, huecoG = null;
  var voces = [], escenas = {}, activos = {}, motivos = {}, alDesb = [], quiereSonar = false;

  function leerSilencio() { return html.classList.contains('a11y-silencio'); }

  /* ---------- 2. EL CONTEXTO ÚNICO ---------- */
  function contexto() {
    if (ctx) return ctx;
    if (!CA) return null;
    /* TELÉFONO ANDROID: motor a 32 kHz y con búfer amplio (0.12 s). Cada sonido cuesta un tercio menos al
       procesador y el audio tiene más colchón mientras el 3D trabaja: cuando el audio se queda sin datos
       es cuando las bocinas truenan (chasquidos y golpes). La bocina del teléfono no da más de 12–14 kHz,
       así que no se pierde nada que se oiga. (En iPhone se deja la frecuencia del sistema: cambiarla allá
       puede causar justo el ruido que se quiere evitar.) */
    var opc = MOVIL ? (ANDROID ? [{ latencyHint: 0.12, sampleRate: 32000 }, { latencyHint: 'playback', sampleRate: 32000 }, { latencyHint: 'playback' }] : [{ latencyHint: 'playback' }]) : [{ latencyHint: 'playback' }];
    for (var io = 0; io < opc.length && !ctx; io++) { try { ctx = new CA(opc[io]); } catch (e) { ctx = null; } }
    if (!ctx) { try { ctx = new CA(); } catch (e2) { return null; } }
    /* bus maestro y cadena de seguridad (las bocinas nunca se saturan) */
    maestro = ctx.createGain(); maestro.gain.value = silencio || leerSilencio() ? 0 : 1;
    if (MOVIL) {
      /* TELÉFONO: SALIDA MÍNIMA (3 nodos nativos). Antes había 6 nodos aquí y otros compresores en el camino:
         todo eso se calcula 30 000 veces por segundo y, junto con el 3D, el teléfono no alcanzaba (tronidos y lag).
         1) corte de graves bajo 150 Hz: la bocina del celular no los da; solo la hacían golpear;
         2) UN limitador con rodilla suave (ataque 3 ms, con su propia anticipación): nada pasa del tope;
         3) volumen final con margen. */
      try {
        var hpM = ctx.createBiquadFilter(); hpM.type = 'highpass'; hpM.frequency.value = 150; hpM.Q.value = 0.707;
        var lim = ctx.createDynamicsCompressor(); lim.threshold.value = -8; lim.knee.value = 4; lim.ratio.value = 10; lim.attack.value = 0.003; lim.release.value = 0.25;
        var mg = ctx.createGain(); mg.gain.value = 0.78;
        maestro.connect(hpM); hpM.connect(lim); lim.connect(mg); mg.connect(ctx.destination);
      } catch (e) { try { var mg2 = ctx.createGain(); mg2.gain.value = 0.6; maestro.connect(mg2); mg2.connect(ctx.destination); } catch (e2) { maestro.connect(ctx.destination); } }
    } else try {
      var tope = ctx.createDynamicsCompressor(); tope.threshold.value = -16; tope.knee.value = 10; tope.ratio.value = 4; tope.attack.value = 0.005; tope.release.value = 0.3;
      var muro = ctx.createDynamicsCompressor(); muro.threshold.value = -4; muro.knee.value = 0; muro.ratio.value = 20; muro.attack.value = 0.001; muro.release.value = 0.12;
      var margen = ctx.createGain(); margen.gain.value = 0.85;
      var redondo = ctx.createWaveShaper(), N = 2048, curva = new Float32Array(N);
      for (var i = 0; i < N; i++) { var x = i / (N - 1) * 2 - 1; curva[i] = Math.abs(x) < 0.7 ? x : (x < 0 ? -1 : 1) * (0.7 + 0.3 * Math.tanh((Math.abs(x) - 0.7) / 0.3)); }
      redondo.curve = curva; redondo.oversample = '2x';
      maestro.connect(tope); tope.connect(muro); muro.connect(margen); margen.connect(redondo); redondo.connect(ctx.destination);
    } catch (e) { maestro.connect(ctx.destination); }
    /* canales: entrada → (hueco, solo ambiente) → ducking → volumen → maestro */
    Object.keys(CANALES).forEach(function (k) {
      var entrada = ctx.createGain(), duck = ctx.createGain(), vol = ctx.createGain();
      vol.gain.value = CANALES[k].vol;
      var nodo = entrada;
      if (k === 'ambiente') { huecoG = ctx.createGain(); entrada.connect(huecoG); nodo = huecoG; }
      nodo.connect(duck); duck.connect(vol); vol.connect(maestro);
      if (MOVIL && k === 'ambiente') entrada.gain.value = 0.75;        /* teléfono: el ambiente (lluvia, viento, pájaros) deja aire a lo demás */
      buses[k] = { entrada: entrada, vol: vol }; duckers[k] = duck;
    });
    if (ctx.state !== 'running') maestro.gain.value = 0;               /* arranca callado y sube con fundido al poder sonar */
    ctx.onstatechange = revisarEstado;
    quiereSonar = true;                                                 /* el primer toque del visitante lo abre */
    vigilarMedios();
    return ctx;
  }
  function canal(nombre) { if (!contexto()) return null; return (buses[nombre] || buses.sfx).entrada; }

  /* ---------- 3. DESBLOQUEO (reglas de reproducción automática) e INTERRUPCIONES ---------- */
  function puedeSonar() { return !!ctx && ctx.state === 'running'; }
  function desbloquear() {
    if (!contexto()) return;
    quiereSonar = true;
    if (ctx.state !== 'running' && !document.hidden) {
      try {
        /* iOS: una muestra en silencio dentro del gesto termina de abrir el sonido */
        var b = ctx.createBuffer(1, 1, ctx.sampleRate), s = ctx.createBufferSource(); s.buffer = b; s.connect(ctx.destination); s.start(0);
        var p = ctx.resume(); if (p && p.then) p.then(avisarDesbloqueo, function () {});
      } catch (e) {}
    } else avisarDesbloqueo();
  }
  function avisarDesbloqueo() { if (!puedeSonar()) return; var L = alDesb; alDesb = []; L.forEach(function (f) { try { f(ctx); } catch (e) {} }); }
  function alDesbloquear(fn) { if (puedeSonar()) { try { fn(ctx); } catch (e) {} } else alDesb.push(fn); }
  ['pointerdown', 'keydown', 'touchend', 'click'].forEach(function (ev) {
    document.addEventListener(ev, function () { if (ctx && ctx.state !== 'running' && !document.hidden && quiereSonar) desbloquear(); }, { capture: true, passive: true });
  });
  /* iPhone: "interrupted" (llamada, alarma, otra app). Se reanuda al volver o con el siguiente toque */
  function revisarEstado() {
    if (!ctx) return;
    /* SIN GOLPE AL VOLVER: si el sistema pausa el audio (llamada, notificación, video, bloqueo), al reanudar
       la onda seguía donde se quedó a todo volumen: un «pop». Ahora se calla al pausarse y vuelve con fundido. */
    if (ctx.state === 'running') { ponerMaestro(0.12); avisarDesbloqueo(); }
    else { try { maestro.gain.cancelScheduledValues(0); maestro.gain.value = 0; } catch (e) {} }
    if (ctx.state === 'interrupted' && !document.hidden) setTimeout(function () { if (ctx.state !== 'running' && !document.hidden) try { ctx.resume(); } catch (e) {} }, 400);
    try { document.dispatchEvent(new CustomEvent('focine-audio-estado', { detail: { estado: ctx.state } })); } catch (e) {}
  }
  /* pestaña oculta: fundido corto y se suspende (no gasta batería); al volver, se reanuda */
  document.addEventListener('visibilitychange', function () {
    if (!ctx) return;
    if (document.hidden) {
      try { maestro.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } catch (e) {}
      setTimeout(function () { if (document.hidden && ctx.state === 'running') try { ctx.suspend(); } catch (e) {} }, 150);
    } else {
      if (quiereSonar && ctx.state !== 'running') try { ctx.resume(); } catch (e) {}
      ponerMaestro(0.15);
    }
  });
  /* VIGILANTE (sobre todo en iPhone): al reproducir un video o un audio de una ficha, al recibir una notificación
     o al bloquear y desbloquear, el sistema pausa el sonido del museo y a veces no lo devuelve. Si el museo ya
     había empezado a sonar y la página está a la vista, se reanuda solo. */
  var yaSono = false;
  document.addEventListener('focine-audio-estado', function (e) { if (e.detail && e.detail.estado === 'running') yaSono = true; });
  function reanudarSiHaceFalta() {
    if (!ctx || !quiereSonar || !yaSono || document.hidden) return;
    if (ctx.state !== 'running') { try { var p = ctx.resume(); if (p && p.then) p.then(function () { ponerMaestro(0.2); }, function () {}); } catch (e) {} }
  }
  setInterval(reanudarSiHaceFalta, 2500);
  addEventListener('pageshow', function () { setTimeout(reanudarSiHaceFalta, 300); });
  addEventListener('focus', function () { setTimeout(reanudarSiHaceFalta, 200); });
  ['pause', 'ended'].forEach(function (ev) {
    document.addEventListener(ev, function (e) { if (e.target && /^(VIDEO|AUDIO)$/.test(e.target.tagName)) setTimeout(reanudarSiHaceFalta, 350); }, true);
  });

  /* al irse de la página: se suelta todo (libera la tarjeta de sonido en el teléfono) */
  addEventListener('pagehide', function (e) { if (e.persisted) return; liberarTodo(); try { if (ctx && ctx.close) ctx.close(); } catch (x) {} ctx = null; });

  /* ---------- 4. VOLÚMENES, SILENCIO Y ACCESIBILIDAD ---------- */
  function ponerMaestro(seg) {
    if (!ctx || !maestro) return;
    var v = silencio || leerSilencio() || document.hidden ? 0 : 1;
    maestro.gain.cancelScheduledValues(ctx.currentTime);
    maestro.gain.setTargetAtTime(v, ctx.currentTime, seg == null ? 0.08 : seg);
  }
  function volumen(nombre, v, seg) {
    if (!(nombre in CANALES)) return;
    CANALES[nombre].vol = Math.max(0, +v || 0);
    if (ctx && buses[nombre]) buses[nombre].vol.gain.setTargetAtTime(CANALES[nombre].vol, ctx.currentTime, seg == null ? 0.1 : seg);
  }
  function silenciar(si) { silencio = !!si; ponerMaestro(0.08); }
  document.addEventListener('focine-a11y', function () { ponerMaestro(0.1); });   /* "Silenciar sonidos" del menú */

  /* ---------- 5. PRIMER PLANO (ducking por prioridad) ---------- */
  function hablando() { for (var k in motivos) if (motivos[k]) return true; return false; }
  function aplicarDuck() {
    if (!ctx) return;
    var h = hablando(), t = ctx.currentTime;
    Object.keys(duckers).forEach(function (k) {
      var meta = h ? CANALES[k].duck : 1, g = duckers[k].gain;
      g.cancelScheduledValues(t); g.setValueAtTime(g.value, t);
      g.setTargetAtTime(meta, t, (h ? ATAQUE : REGRESO) / 3);
    });
    try { document.dispatchEvent(new CustomEvent('focine-audio-voz', { detail: { hablando: h } })); } catch (e) {}
  }
  function hablar(si, motivo) { motivo = motivo || 'voz'; if (!!motivos[motivo] === !!si) return; motivos[motivo] = !!si; aplicarDuck(); }
  /* <audio> y <video> de la página: se sabe al instante por sus eventos (no por sondeo) */
  var medios = typeof WeakSet === 'function' ? new WeakSet() : null, sonandoMedios = 0;
  function cuentaMedios() {
    var n = 0, L = document.querySelectorAll('audio, video');
    for (var i = 0; i < L.length; i++) { var m = L[i]; if (!m.paused && !m.ended && !m.muted && m.volume > 0 && m.readyState > 2 && !m.hasAttribute('data-sin-primer-plano')) n++; }
    sonandoMedios = n; hablar(n > 0, 'medios');
  }
  function vigilarMedios() {
    if (vigilarMedios.listo) return; vigilarMedios.listo = true;
    ['play', 'playing', 'pause', 'ended', 'volumechange', 'emptied'].forEach(function (ev) {
      document.addEventListener(ev, function (e) { if (e.target && /^(AUDIO|VIDEO)$/.test(e.target.tagName)) setTimeout(cuentaMedios, 0); }, true);
    });
    /* el lector en voz alta (no tiene eventos globales): una revisión ligera */
    setInterval(function () {
      var v = false; try { v = !!(window.speechSynthesis && speechSynthesis.speaking && !speechSynthesis.paused); } catch (e) {}
      hablar(v, 'lector');
    }, 250);
  }

  /* HUECO SUAVE para avisos cortos: −3 dB en el ambiente; si llegan varios seguidos se queda abajo
     (no sube y baja a cada uno: eso era el "bombeo" que se oía como cortes) */
  var huecoHasta = 0, huecoT = 0;
  function hueco(prof, ms) {
    if (!ctx || !huecoG) return;
    var t = ctx.currentTime, g = huecoG.gain, meta = Math.max(0.6, Math.min(1, prof == null ? 0.72 : 0.5 + (prof * 0.4)));
    var hasta = performance.now() + (ms || 900);
    if (hasta > huecoHasta) huecoHasta = hasta;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.setTargetAtTime(meta, t, 0.06);
    clearTimeout(huecoT);
    huecoT = setTimeout(function () { if (!ctx) return; var t2 = ctx.currentTime; huecoG.gain.cancelScheduledValues(t2); huecoG.gain.setValueAtTime(huecoG.gain.value, t2); huecoG.gain.setTargetAtTime(1, t2, 0.25); }, Math.max(0, huecoHasta - performance.now()));
  }

  /* ---------- 6. TOPE DE VOCES (polifonía) ---------- */
  /* cupo(): para los sonidos que se arman con nodos propios (pasos, golpes, pájaros…): si el canal ya
     tiene su tope de voces sonando, el nuevo no entra (mejor callar uno que entrecortar todos) */
  function cupo(nombre, seg) {
    var c = CANALES[nombre] || CANALES.sfx, L = activos[nombre] || (activos[nombre] = []), ahora = performance.now();
    while (L.length && L[0] <= ahora) L.shift();
    if (L.length >= c.max) return false;
    var fin = ahora + Math.max(30, (seg || 0.5) * 1000), i = L.length;
    while (i > 0 && L[i - 1] > fin) i--;
    L.splice(i, 0, fin);
    return true;
  }

  /* ---------- 7. POOL: búferes que se reutilizan ---------- */
  var pool = {}, cargando = {}, ruidos = {};
  function cargar(url) {
    if (pool[url]) return Promise.resolve(pool[url]);
    if (cargando[url]) return cargando[url];
    if (!contexto()) return Promise.reject(new Error('sin audio'));
    cargando[url] = fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(function (ab) { return new Promise(function (ok, no) { var p = ctx.decodeAudioData(ab, ok, no); if (p && p.then) p.then(ok, no); }); })
      .then(function (buf) { pool[url] = buf; delete cargando[url]; return buf; }, function (e) { delete cargando[url]; throw e; });
    return cargando[url];
  }
  function soltarBufer(url) { delete pool[url]; }
  function ruido(tipo) {
    if (!contexto()) return null;
    tipo = tipo === 'cafe' ? 'cafe' : 'blanco';
    var b = ruidos[tipo]; if (b && b.sampleRate === ctx.sampleRate) return b;
    var n = ctx.sampleRate * 2, d, ult = 0;
    b = ctx.createBuffer(1, n, ctx.sampleRate); d = b.getChannelData(0);
    for (var i = 0; i < n; i++) { var r = Math.random() * 2 - 1; if (tipo === 'cafe') { ult = (ult + 0.02 * r) / 1.02; d[i] = ult * 3.5; } else d[i] = r; }
    return (ruidos[tipo] = b);
  }
  /* un golpe de ruido que se apaga (clac de proyector, tic…): se calcula una vez por duración */
  var golpes = {};
  function golpe(dur) {
    if (!contexto()) return null;
    var k = Math.round(dur * 1000); if (golpes[k] && golpes[k].sampleRate === ctx.sampleRate) return golpes[k];
    var n = Math.max(2, Math.floor(ctx.sampleRate * dur)), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), ent = Math.max(1, Math.round(ctx.sampleRate * 0.002));
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * Math.min(1, i / ent);   /* entra en 2 ms: sin golpe seco */
    return (golpes[k] = b);
  }

  /* ---------- 8. REPRODUCIR: una voz con fundidos, pausa, reinicio y prioridad ---------- */
  var idVoz = 0;
  function reproducir(op) {
    op = op || {};
    if (!contexto() || !op.buffer) return null;
    var nombre = op.canal in CANALES ? op.canal : 'sfx', c = CANALES[nombre];
    /* tope del canal y del grupo: si no hay lugar, se apaga con fundido la voz más vieja de menor prioridad */
    var mias = voces.filter(function (v) { return v.canal === nombre && v.viva() && !v.muriendo; });   /* las que ya se apagan no cuentan */
    var delGrupo = op.grupo ? mias.filter(function (v) { return v.grupo === op.grupo; }) : [];
    function robar(lista) {
      var victima = null;
      lista.forEach(function (v) { if (!victima || v.prioridad < victima.prioridad || (v.prioridad === victima.prioridad && v.t0 < victima.t0)) victima = v; });
      if (victima && victima.prioridad <= (op.prioridad || 1)) { victima.detener(0.05); return true; }   /* fundido de 50 ms: sin clic */
      return false;
    }
    if (op.grupo && op.maxGrupo && delGrupo.length >= op.maxGrupo && !robar(delGrupo)) return null;
    if (mias.length >= c.max && !robar(mias)) return null;

    var t = ctx.currentTime + (op.retraso || 0), salida = ctx.createGain(), panner = null, fuente = null;
    var vol = op.vol == null ? 1 : op.vol, fadeIn = op.fadeIn == null ? 0.012 : op.fadeIn;
    salida.gain.setValueAtTime(0.0001, t);
    if (fadeIn > 0) salida.gain.setTargetAtTime(vol, t, fadeIn / 3); else salida.gain.setValueAtTime(vol, t);
    var destino = buses[nombre].entrada;
    if (op.pan && ctx.createStereoPanner) { panner = ctx.createStereoPanner(); panner.pan.value = Math.max(-1, Math.min(1, op.pan)); salida.connect(panner); panner.connect(destino); }
    else salida.connect(destino);
    if (op.envio) try { var ge = ctx.createGain(); ge.gain.value = op.envio[1]; salida.connect(ge); ge.connect(op.envio[0]); } catch (e) {}

    var v = { id: ++idVoz, canal: nombre, grupo: op.grupo || '', escena: op.escena || '', prioridad: op.prioridad || 1, t0: t, vivo: true, pausado: false, offset: op.inicio || 0, inicioCtx: t };
    function arrancar(desde, cuando) {
      fuente = ctx.createBufferSource(); fuente.buffer = op.buffer; fuente.loop = !!op.loop;
      if (op.velocidad) fuente.playbackRate.value = op.velocidad;
      fuente.connect(salida);
      fuente.onended = function () { if (!v.pausado && !op.loop) cerrar(); };
      v.inicioCtx = cuando; v.offset = desde;
      fuente.start(cuando, desde % op.buffer.duration);
    }
    function cerrar() {
      if (!v.vivo) return; v.vivo = false;
      try { fuente && fuente.disconnect(); } catch (e) {}
      try { salida.disconnect(); if (panner) panner.disconnect(); } catch (e) {}
      var i = voces.indexOf(v); if (i >= 0) voces.splice(i, 1);
      if (v.escena && escenas[v.escena]) { var j = escenas[v.escena].indexOf(v); if (j >= 0) escenas[v.escena].splice(j, 1); }
      if (nombre === 'voz' || v.prioridad >= 3) revisarPrioridad();
      if (op.alTerminar) try { op.alTerminar(); } catch (e) {}
    }
    v.viva = function () { return v.vivo; };
    v.volumen = function (nv, seg) { if (!v.vivo) return; vol = nv; salida.gain.setTargetAtTime(nv, ctx.currentTime, (seg == null ? 0.05 : seg) / 3); };
    v.detener = function (fade) {
      if (!v.vivo || v.muriendo) return;
      v.muriendo = true;
      var f = fade == null ? 0.04 : fade, ahora = ctx.currentTime;
      salida.gain.cancelScheduledValues(ahora); salida.gain.setValueAtTime(salida.gain.value, ahora); salida.gain.setTargetAtTime(0.0001, ahora, Math.max(0.005, f / 3));   /* fundido: nunca un clic */
      try { fuente && fuente.stop(ahora + f + 0.02); } catch (e) {}
      setTimeout(cerrar, (f + 0.08) * 1000);
    };
    v.pausar = function (fade) {
      if (!v.vivo || v.pausado) return;
      var f = fade == null ? 0.06 : fade, ahora = ctx.currentTime;
      v.offset = v.offset + Math.max(0, ahora - v.inicioCtx) * (op.velocidad || 1); v.pausado = true;
      salida.gain.cancelScheduledValues(ahora); salida.gain.setValueAtTime(salida.gain.value, ahora); salida.gain.setTargetAtTime(0.0001, ahora, f / 3);
      var fu = fuente; setTimeout(function () { try { fu.onended = null; fu.stop(); fu.disconnect(); } catch (e) {} }, (f + 0.05) * 1000);
    };
    v.reanudar = function (fade) {
      if (!v.vivo || !v.pausado) return;
      var f = fade == null ? 0.08 : fade, ahora = ctx.currentTime; v.pausado = false;
      arrancar(v.offset, ahora);
      salida.gain.cancelScheduledValues(ahora); salida.gain.setValueAtTime(0.0001, ahora); salida.gain.setTargetAtTime(vol, ahora, f / 3);
    };
    v.reiniciar = function () {
      if (!v.vivo) return;
      var ahora = ctx.currentTime, fu = fuente;
      salida.gain.cancelScheduledValues(ahora); salida.gain.setValueAtTime(salida.gain.value, ahora); salida.gain.setTargetAtTime(0.0001, ahora, 0.01);
      setTimeout(function () {
        try { fu.onended = null; fu.stop(); fu.disconnect(); } catch (e) {}
        if (!v.vivo) return; v.pausado = false; var t2 = ctx.currentTime; arrancar(0, t2);
        salida.gain.cancelScheduledValues(t2); salida.gain.setValueAtTime(0.0001, t2); salida.gain.setTargetAtTime(vol, t2, fadeIn / 3 || 0.004);
      }, 45);
    };
    arrancar(v.offset, t);
    voces.push(v);
    if (v.escena) (escenas[v.escena] = escenas[v.escena] || []).push(v);
    if (nombre === 'voz' || v.prioridad >= 3) revisarPrioridad();
    return v;
  }
  /* una voz de prioridad 3 o más (o del canal voz) baja lo demás mientras suena */
  function revisarPrioridad() { hablar(voces.some(function (v) { return v.vivo && !v.muriendo && !v.pausado && (v.canal === 'voz' || v.prioridad >= 3); }), 'voces'); }

  /* para nodos armados a mano: se desconectan solos al terminar la fuente (no se acumulan) */
  function alTerminar(fuente, nodos) {
    if (!fuente) return;
    var prev = fuente.onended;
    fuente.onended = function (e) { if (prev) try { prev.call(fuente, e); } catch (x) {} (nodos || []).forEach(function (n) { try { n.disconnect(); } catch (x) {} }); try { fuente.disconnect(); } catch (x) {} };
  }

  /* ---------- 9. LIBERAR (al cambiar de vista o al salir) ---------- */
  function liberar(escena, fade) {
    var L = (escenas[escena] || []).slice();
    L.forEach(function (v) { v.detener(fade == null ? 0.25 : fade); });
    delete escenas[escena];
    return L.length;
  }
  function liberarTodo(fade) { voces.slice().forEach(function (v) { v.detener(fade == null ? 0.05 : fade); }); escenas = {}; }

  /* ---------- 9 bis. GRABACIONES REALES (dic. 2026) ----------
     Lo que con código no se puede imitar bien (perros, gallo, gente, truenos, el fondo de cada sección…) suena con
     una GRABACIÓN de verdad: basta poner el archivo en  assets/audio/sonidos/<nombre>.mp3  (los nombres están en el
     panel de depuración → 🔊 Sonidos → Biblioteca, y en assets/audio/sonidos/LEEME.txt). Si el archivo no está, cada
     sonido decide: o usa su versión hecha con código, o se queda callado (para no sonar a algo que no es).
     Se carga solo cuando hace falta (la primera vez que suena) y se guarda para las siguientes. */
  var REAL_DIR = 'assets/audio/sonidos/', reales = {};
  function realUrl(id) { return REAL_DIR + id + '.mp3'; }
  function realPromesa(id) {
    var r = reales[id] || (reales[id] = { estado: '?' });
    if (r.prom) return r.prom;
    if (!contexto()) return Promise.resolve(null);
    r.estado = 'cargando';
    r.prom = cargar(realUrl(id)).then(function (b) { r.estado = 'si'; r.buf = b; return b; }, function () { r.estado = 'no'; return null; });
    return r.prom;
  }
  /* el búfer si ya está; si no, empieza a cargarlo y devuelve null */
  function real(id) { var r = reales[id]; if (r && r.buf) return r.buf; if (!r || !r.prom) realPromesa(id); return null; }
  function realEstado(id) { return (reales[id] || {}).estado || '?'; }
  /* ¿existe el archivo? (sin descargarlo: para el panel de depuración) */
  function existeReal(id) {
    var r = reales[id] || (reales[id] = { estado: '?' });
    if (r.estado === 'si' || r.estado === 'no') return Promise.resolve(r.estado === 'si');
    if (!r.head) r.head = fetch(realUrl(id), { method: 'HEAD', cache: 'no-store' }).then(function (x) { if (!x.ok && r.estado === '?') r.estado = 'no'; return x.ok; }, function () { return false; });
    return r.head;
  }

  /* ---------- 10. PARA PROBAR Y MEDIR ---------- */
  function estado() {
    var porCanal = {}; Object.keys(CANALES).forEach(function (k) { porCanal[k] = voces.filter(function (v) { return v.canal === k && v.vivo && !v.muriendo; }).length; });
    return { contexto: ctx ? ctx.state : 'sin crear', frecuencia: ctx ? ctx.sampleRate : 0, voces: voces.length, porCanal: porCanal, hablando: hablando(), motivos: JSON.parse(JSON.stringify(motivos)), pool: Object.keys(pool).length };
  }

  window.FocineAudio = {
    movil: MOVIL,                          // true en teléfonos y tabletas: los módulos usan su versión ligera
    contexto: contexto, canal: canal, maestro: function () { contexto(); return maestro; },
    desbloquear: desbloquear, alDesbloquear: alDesbloquear, puedeSonar: puedeSonar,
    reproducir: reproducir, cargar: cargar, soltarBufer: soltarBufer, ruido: ruido, golpe: golpe,
    cupo: cupo, hueco: hueco, hablar: hablar, hablando: hablando,
    volumen: volumen, silenciar: silenciar, liberar: liberar, liberarTodo: liberarTodo, alTerminar: alTerminar,
    estado: estado, CANALES: CANALES,
    real: real, realPromesa: realPromesa, realEstado: realEstado, existeReal: existeReal, realUrl: realUrl
  };
})();
