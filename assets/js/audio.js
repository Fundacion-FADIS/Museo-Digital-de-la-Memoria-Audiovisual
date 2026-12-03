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

/* ======================================================================
   SONIDOS HECHOS CON CÓDIGO, LO MÁS PARECIDOS A LO REAL (dic. 2026) · FocineAudio.sintetiza
   ----------------------------------------------------------------------
   Para los sonidos que aún no tienen grabación (assets/audio/sonidos/…). No son iguales a una grabación,
   pero se acercan con las mismas ideas con que se produce cada sonido de verdad:
     · VOCES (gente, risa, tos, pregones, niños): una cuerda vocal (diente de sierra) que pasa por tres
       «formantes», los filtros que hacen que una vocal suene a «a», «e», «i», «o» o «u»; sílabas con
       consonante de aire y una melodía de frase que baja al final. Varias voces = murmullo.
     · ANIMALES (perro, gallo, burro, gato): lo mismo, con la garganta de cada uno (tono, aspereza, contorno).
     · MADERA Y BISAGRA: roce que se pega y se suelta (pulsos irregulares) por las resonancias de la madera.
     · TRUENO: el chasquido y el retumbo que rueda en varias oleadas, cada vez más grave.
     · FONDOS (iglesia, tianguis, campo, escuela, fogón, fiesta, proyector, arroyo, noche): se «graban» una vez
       con OfflineAudioContext (fuera del hilo de la sala) en un bucle de 16 s sin costura, y suenan como un solo audio.
   Todas: fn(ctx, destino, t, opciones) → duración en segundos. Sirven igual para el contexto real que para grabar.
   ====================================================================== */
(function () {
  'use strict';
  var FA = window.FocineAudio; if (!FA) return;
  function azar(a, b) { return a + Math.random() * (b - a); }
  function elige(L) { return L[Math.floor(Math.random() * L.length)]; }
  var blancos = new WeakMap(), cafes = new WeakMap();
  function blanco(ctx) {
    var b = blancos.get(ctx); if (b) return b;
    var n = Math.floor(ctx.sampleRate * 2), d; b = ctx.createBuffer(1, n, ctx.sampleRate); d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    blancos.set(ctx, b); return b;
  }
  function cafe(ctx) {                                     /* ruido café: grave, para retumbos y cuartos */
    var b = cafes.get(ctx); if (b) return b;
    var n = Math.floor(ctx.sampleRate * 3), d, u = 0; b = ctx.createBuffer(1, n, ctx.sampleRate); d = b.getChannelData(0);
    for (var i = 0; i < n; i++) { u = (u + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = u * 3.5; }
    cafes.set(ctx, b); return b;
  }
  function ruido(ctx, t, dur, tipo) { var s = ctx.createBufferSource(); s.buffer = tipo === 'cafe' ? cafe(ctx) : blanco(ctx); s.loop = true; s.start(t, Math.random() * 1.5); s.stop(t + dur); return s; }
  function filtro(ctx, tipo, f, q) { var b = ctx.createBiquadFilter(); b.type = tipo; b.frequency.value = f; b.Q.value = q == null ? 0.7 : q; return b; }
  function ganancia(ctx, v, dest) { var g = ctx.createGain(); g.gain.value = v; if (dest) g.connect(dest); return g; }
  function golpe(g, t, ataque, pico, caida) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, pico), t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + caida); }
  /* curva al azar suave (para tono o volumen que «tiembla» como en la realidad) */
  function curva(n, min, max, suave) { var c = new Float32Array(n), v = azar(min, max); for (var i = 0; i < n; i++) { v += (azar(min, max) - v) * (suave || 0.35); c[i] = v; } return c; }

  /* ---------- 1. LA VOZ ---------- */
  var VOC = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [300, 2290, 3010], o: [570, 840, 2410], u: [320, 870, 2240] };
  var CONS = { s: [5200, 2.5], t: [3800, 1.5], k: [2200, 1.2], h: [1600, 0.8], ch: [3200, 2], f: [6000, 1] };
  /* silabas: [{ t, dur, v, f0, f1, amp, c }]   op: { escala (formantes: 1 hombre, 1.17 mujer, 1.3 niño), vol, aspera } */
  function voz(ctx, dest, silabas, op) {
    op = op || {}; if (!silabas.length) return 0;
    var esc = op.escala || 1, t0 = Math.max(0, silabas[0].t - 0.06), ult = silabas[silabas.length - 1], tf = ult.t + ult.dur + 0.1;
    var out = ganancia(ctx, op.vol == null ? 1 : op.vol, dest), cuerdas = ganancia(ctx, 0, null);
    var o = ctx.createOscillator(); o.type = 'sawtooth'; o.connect(cuerdas);
    if (op.aspera) {                                       /* voz ronca: la cuerda vibra irregular */
      var am = ctx.createOscillator(), amG = ganancia(ctx, op.aspera, null); am.type = 'square'; am.frequency.value = op.asperaHz || 55;
      am.connect(amG); amG.connect(cuerdas.gain); am.start(t0); am.stop(tf);
    }
    var F = [0, 1, 2].map(function (k) {
      var b = filtro(ctx, 'bandpass', VOC.a[k] * esc, [5, 8, 10][k]), g = ganancia(ctx, [2.2, 1.5, 0.9][k], out);
      cuerdas.connect(b); b.connect(g); return b;
    });
    var aire = ruido(ctx, t0, tf - t0), aF = filtro(ctx, 'bandpass', 2500, 1.2), aG = ganancia(ctx, 0, out); aire.connect(aF); aF.connect(aG);
    silabas.forEach(function (s) {
      var a = s.t, b = s.t + s.dur, V = VOC[s.v] || VOC.a, amp = s.amp == null ? 1 : s.amp, sube = Math.min(0.03, s.dur * 0.25);
      o.frequency.setValueAtTime(s.f0, a); o.frequency.linearRampToValueAtTime(s.f1 || s.f0, b);
      F.forEach(function (bq, k) { bq.frequency.setTargetAtTime(V[k] * esc * (k ? azar(0.96, 1.04) : 1), a, 0.022); });
      cuerdas.gain.setValueAtTime(0, a); cuerdas.gain.linearRampToValueAtTime(amp, a + sube); cuerdas.gain.setValueAtTime(amp * 0.85, Math.max(a + sube, b - 0.04)); cuerdas.gain.linearRampToValueAtTime(0, b);
      if (s.c && CONS[s.c]) {                              /* la consonante: un soplo antes de la vocal */
        var C = CONS[s.c], dc = Math.min(s.c === 'h' ? 0.06 : 0.045, Math.max(0.001, a - t0));
        aF.frequency.setValueAtTime(C[0], a - dc); aF.Q.setValueAtTime(C[1], a - dc);
        aG.gain.setValueAtTime(0, a - dc); aG.gain.linearRampToValueAtTime(amp * (s.c === 'h' ? 0.9 : 0.6), a - dc * 0.4); aG.gain.linearRampToValueAtTime(0, a + (s.c === 'h' ? 0.04 : 0.01));
      }
      if (s.soplo) { aF.frequency.setValueAtTime(1800, a); aG.gain.setValueAtTime(0, a); aG.gain.linearRampToValueAtTime(amp * s.soplo, a + 0.02); aG.gain.linearRampToValueAtTime(0, b); }
    });
    o.start(t0); o.stop(tf);
    return tf - silabas[0].t;
  }
  /* una frase cualquiera de alguien que platica (sin palabras que se entiendan) */
  function frase(t, base, op) {
    op = op || {};
    var n = Math.floor(azar(op.min || 3, op.max || 10)), L = [], tt = t, rapido = op.rapido || 1, alto = azar(1.12, 1.28);
    for (var i = 0; i < n; i++) {
      var dur = azar(0.11, 0.23) / rapido, k = i / Math.max(1, n - 1), f = base * (alto - (alto - 0.86) * k) * azar(0.95, 1.06);
      if (op.monotono) f = base * azar(0.98, 1.02);
      L.push({ t: tt, dur: dur, v: elige(['a', 'e', 'o', 'a', 'i', 'e', 'u']), f0: f, f1: f * azar(0.94, 1.04), amp: azar(0.55, 1) * (i === 0 || Math.random() < 0.25 ? 1 : 0.8), c: Math.random() < 0.6 ? elige(['s', 't', 'k', 'h', 'ch']) : null });
      tt += dur + (Math.random() < 0.12 ? azar(0.05, 0.15) : 0);
    }
    return L;
  }
  function persona(tipo) {
    if (tipo === 'nino') return { f: azar(250, 330), esc: 1.32 };
    if (tipo === 'mujer' || (tipo !== 'hombre' && Math.random() < 0.5)) return { f: azar(185, 245), esc: 1.17 };
    return { f: azar(100, 140), esc: 1 };
  }
  /* murmullo: varias personas platicando a la vez */
  function murmullo(ctx, dest, t, op) {
    op = op || {};
    var dur = op.dur || 8, voces = op.voces || 6, lp = filtro(ctx, 'lowpass', op.corte || 2600, 0.5); lp.connect(dest);
    for (var v = 0; v < voces; v++) {
      var P = persona(op.ninos ? 'nino' : null), tt = t + azar(0, 1.2), L = [];
      while (tt < t + dur - 0.5) {
        var fr = frase(tt, P.f, { rapido: op.ninos ? 1.25 : 1, monotono: op.rezo, min: op.rezo ? 6 : 3, max: op.rezo ? 14 : 10 });
        L = L.concat(fr); var u = fr[fr.length - 1]; tt = u.t + u.dur + azar(op.rezo ? 0.25 : 0.3, op.rezo ? 0.6 : 1.4);
      }
      L = L.filter(function (s) { return s.t + s.dur < t + dur; });
      voz(ctx, lp, L, { escala: P.esc, vol: (op.vol == null ? 0.5 : op.vol) / Math.sqrt(voces) * azar(0.6, 1) });
    }
    return dur;
  }
  /* risa: «ja ja ja» que baja; una, dos o tres personas */
  function risa(ctx, dest, t, op) {
    op = op || {};
    var gente = op.gente || (1 + Math.floor(Math.random() * 3)), fin = 0;
    for (var p = 0; p < gente; p++) {
      var P = persona(op.ninos ? 'nino' : null), n = Math.floor(azar(4, 8)), tt = t + p * azar(0.05, 0.35), L = [], b = P.f * azar(1.2, 1.4);
      for (var i = 0; i < n; i++) {
        var d = azar(0.1, 0.14), f = b * (1 - 0.35 * i / n);
        L.push({ t: tt, dur: d, v: Math.random() < 0.8 ? 'a' : 'e', f0: f * 1.05, f1: f * 0.92, amp: 1 - 0.5 * i / n, c: 'h' });
        tt += d + azar(0.04, 0.07);
      }
      voz(ctx, dest, L, { escala: P.esc, vol: (op.vol || 0.5) / Math.sqrt(gente) }); fin = Math.max(fin, tt - t + 0.1);
    }
    return fin;
  }
  /* tos: una toma de aire y dos o tres golpes de tos */
  function tos(ctx, dest, t, op) {
    op = op || {};
    var P = persona(op.quien), vol = op.vol || 0.6, inh = ruido(ctx, t, 0.4), iF = filtro(ctx, 'highpass', 1400), iG = ganancia(ctx, 0, dest);
    inh.connect(iF); iF.connect(iG); iG.gain.setValueAtTime(0, t); iG.gain.linearRampToValueAtTime(0.06 * vol, t + 0.25); iG.gain.linearRampToValueAtTime(0, t + 0.33);
    var n = 2 + Math.floor(Math.random() * 2), tt = t + 0.38;
    for (var i = 0; i < n; i++) {
      var k = 1 - i * 0.28, s = ruido(ctx, tt, 0.3), g = ganancia(ctx, 0, dest);
      [[azar(500, 700), 1.4, 1], [azar(1200, 1600), 2, 0.6], [2700, 2, 0.25]].forEach(function (q) { var b = filtro(ctx, 'bandpass', q[0], q[1]), gg = ganancia(ctx, q[2], g); s.connect(b); b.connect(gg); });
      golpe(g, tt, 0.004, 1.1 * vol * k, 0.16);
      voz(ctx, dest, [{ t: tt + 0.005, dur: 0.09, v: 'a', f0: P.f * 1.1, f1: P.f * 0.8, amp: 0.7 * k }], { escala: P.esc, vol: 0.35 * vol, aspera: 0.6 });
      tt += azar(0.22, 0.3);
    }
    return tt - t + 0.2;
  }
  /* pregón de tianguis: alguien que ofrece en voz alta, cantadito */
  function pregon(ctx, dest, t, op) {
    op = op || {};
    var P = persona(op.quien || (Math.random() < 0.6 ? 'hombre' : 'mujer')), b = P.f * 1.35, L = [], tt = t;
    var melodias = [[1.25, 1.12, 1.0, 0.92], [1.0, 1.25, 1.12, 0.9], [1.3, 1.3, 1.1, 0.95, 0.85]], veces = 1 + Math.floor(Math.random() * 2);
    for (var r = 0; r < veces; r++) {
      var m = elige(melodias);
      m.forEach(function (k, i) {
        var largo = i === m.length - 1, d = largo ? azar(0.45, 0.7) : azar(0.16, 0.24);
        L.push({ t: tt, dur: d, v: largo ? elige(['e', 'a', 'o']) : elige(['e', 'a', 'o', 'i']), f0: b * k, f1: b * k * (largo ? 0.9 : 1), amp: 1, c: i % 2 ? null : elige(['ch', 'k', 't', null]) });
        tt += d + 0.02;
      });
      tt += azar(0.4, 0.8);
    }
    return voz(ctx, dest, L, { escala: P.esc, vol: op.vol || 0.5, aspera: 0.15 });
  }

  /* ---------- 2. ANIMALES ---------- */
  function ladrido(ctx, dest, t, op) {                    /* un «guau»: golpe de garganta que cae de tono, áspero */
    op = op || {};
    var f = op.f || azar(380, 560), vol = op.vol || 0.6, d = azar(0.15, 0.22);
    var o = ctx.createOscillator(), c = ganancia(ctx, 0, null); o.type = 'sawtooth'; o.connect(c);
    o.frequency.setValueAtTime(f * 0.9, t); o.frequency.linearRampToValueAtTime(f * 1.08, t + 0.02); o.frequency.exponentialRampToValueAtTime(f * 0.62, t + d);
    var am = ctx.createOscillator(), amG = ganancia(ctx, 0.45, c.gain); am.type = 'square'; am.frequency.value = azar(45, 70); am.connect(amG);
    var out = ganancia(ctx, 0, dest);
    [[[480, 900, 420], 4, 1.8], [[1300, 1500, 1000], 6, 1.1], [[2600, 2400, 2000], 7, 0.45]].forEach(function (q) {
      var b = filtro(ctx, 'bandpass', q[0][0], q[1]); b.frequency.setValueAtTime(q[0][0], t); b.frequency.linearRampToValueAtTime(q[0][1], t + 0.03); b.frequency.linearRampToValueAtTime(q[0][2], t + d);
      var g = ganancia(ctx, q[2], out); c.connect(b); b.connect(g);
    });
    var r = ruido(ctx, t, d + 0.05), rf = filtro(ctx, 'bandpass', 1100, 0.9), rg = ganancia(ctx, 0.5, out); r.connect(rf); rf.connect(rg);
    c.gain.setValueAtTime(0, t); c.gain.linearRampToValueAtTime(1, t + 0.008); c.gain.exponentialRampToValueAtTime(0.0001, t + d);
    golpe(out, t, 0.006, vol, d);
    o.start(t); am.start(t); o.stop(t + d + 0.05); am.stop(t + d + 0.05);
    return d;
  }
  function perros(ctx, dest, t, op) {                     /* uno ladra unas veces y otro, más lejos, le contesta */
    op = op || {};
    var lejos = ganancia(ctx, 0.45, null), lp = filtro(ctx, 'lowpass', 1400); lejos.connect(lp); lp.connect(dest);
    var tt = t, f1 = azar(400, 520), n = 2 + Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) { ladrido(ctx, dest, tt, { f: f1 * azar(0.96, 1.04), vol: (op.vol || 0.6) * azar(0.8, 1) }); tt += azar(0.26, 0.42); }
    tt += azar(0.6, 1.4); var f2 = azar(300, 420), m = 1 + Math.floor(Math.random() * 3);
    for (var j = 0; j < m; j++) { ladrido(ctx, lejos, tt, { f: f2 * azar(0.96, 1.04), vol: (op.vol || 0.6) }); tt += azar(0.3, 0.5); }
    if (Math.random() < 0.6) { tt += azar(0.4, 1); for (var k = 0; k < 2; k++) { ladrido(ctx, dest, tt, { f: f1, vol: (op.vol || 0.6) * 0.8 }); tt += 0.32; } }
    return tt - t + 0.3;
  }
  function gallo(ctx, dest, t, op) {                       /* «ki-ki-ri-kíííí»: tres notas cortas y una larga, áspera */
    op = op || {};
    var b = azar(470, 560), vol = op.vol || 0.5, notas = [[0.12, 1.0, 1.02, 'i'], [0.1, 1.1, 1.1, 'i'], [0.13, 1.17, 1.15, 'e']], tt = t + 0.02;
    var o = ctx.createOscillator(), sub = ctx.createOscillator(), c = ganancia(ctx, 0, null), sg = ganancia(ctx, 0.35, c); o.type = 'sawtooth'; sub.type = 'square';
    o.connect(c); sub.connect(sg);
    var am = ctx.createOscillator(), amG = ganancia(ctx, 0.55, c.gain); am.type = 'square'; am.frequency.value = azar(65, 85); am.connect(amG);
    var out = ganancia(ctx, 0, dest), F = [[900, 6, 1.6], [1900, 8, 1.2], [3100, 9, 0.6]].map(function (q) { var bq = filtro(ctx, 'bandpass', q[0], q[1]), g = ganancia(ctx, q[2], out); c.connect(bq); bq.connect(g); return bq; });
    function nota(d, k0, k1, vocal, largo) {
      o.frequency.setValueAtTime(b * k0, tt); sub.frequency.setValueAtTime(b * k0 / 2, tt);
      if (largo) {
        o.frequency.linearRampToValueAtTime(b * 1.32, tt + 0.28); o.frequency.setValueAtTime(b * 1.32, tt + d * 0.6); o.frequency.exponentialRampToValueAtTime(b * 0.95, tt + d);
        sub.frequency.linearRampToValueAtTime(b * 0.66, tt + 0.28); sub.frequency.exponentialRampToValueAtTime(b * 0.47, tt + d);
        F[0].frequency.setTargetAtTime(1000, tt, 0.05); F[1].frequency.setTargetAtTime(1700, tt, 0.05); F[0].frequency.setTargetAtTime(700, tt + d * 0.7, 0.08); F[1].frequency.setTargetAtTime(1150, tt + d * 0.7, 0.08);
      } else { o.frequency.linearRampToValueAtTime(b * k1, tt + d); F[0].frequency.setTargetAtTime(vocal === 'i' ? 620 : 800, tt, 0.02); F[1].frequency.setTargetAtTime(vocal === 'i' ? 2300 : 2000, tt, 0.02); }
      c.gain.setValueAtTime(0, tt); c.gain.linearRampToValueAtTime(1, tt + 0.015); c.gain.setValueAtTime(1, tt + d - 0.03); c.gain.linearRampToValueAtTime(0, tt + d);
      var k = ruido(ctx, tt - 0.03, 0.05), kf = filtro(ctx, 'bandpass', 2600, 1.5), kg = ganancia(ctx, 0, out); k.connect(kf); kf.connect(kg); golpe(kg, tt - 0.025, 0.004, 0.5, 0.03);
      tt += d + 0.035;
    }
    notas.forEach(function (n) { nota(n[0], n[1], n[2], n[3]); });
    nota(azar(0.8, 1.0), 1.22, 1.32, 'a', true);
    golpe(out, t, 0.02, vol, tt - t + 0.1);
    o.start(t); sub.start(t); am.start(t); o.stop(tt + 0.15); sub.stop(tt + 0.15); am.stop(tt + 0.15);
    return tt - t + 0.2;
  }
  function burro(ctx, dest, t, op) {                       /* rebuzno: «i-aa, i-aa»: aspira chillando, exhala grave */
    op = op || {};
    var L = [], tt = t, n = 3 + Math.floor(Math.random() * 3), b = azar(150, 190);
    for (var i = 0; i < n; i++) {
      var k = 1 - i * 0.12;
      L.push({ t: tt, dur: 0.28, v: 'i', f0: b * 4.6, f1: b * 5.4, amp: 0.55 * k, soplo: 0.7 }); tt += 0.3;
      L.push({ t: tt, dur: 0.42, v: 'a', f0: b * 1.3, f1: b * 0.95, amp: 1 * k, c: 'h' }); tt += 0.46;
    }
    return voz(ctx, dest, L, { escala: 0.9, vol: op.vol || 0.5, aspera: 0.6, asperaHz: 40 });
  }
  function maullido(ctx, dest, t, op) {                    /* «miau»: sube y baja, de «i» a «a» a «u» */
    op = op || {};
    var d = azar(0.6, 0.95), f = azar(560, 720), o = ctx.createOscillator(), c = ganancia(ctx, 0, null), out = ganancia(ctx, op.vol || 0.5, dest);
    o.type = 'sawtooth'; o.connect(c);
    o.frequency.setValueAtTime(f * 0.85, t); o.frequency.linearRampToValueAtTime(f * 1.25, t + d * 0.35); o.frequency.linearRampToValueAtTime(f * 1.15, t + d * 0.55); o.frequency.exponentialRampToValueAtTime(f * 0.7, t + d);
    var vib = ctx.createOscillator(), vg = ganancia(ctx, f * 0.02, o.frequency); vib.frequency.value = 6; vib.connect(vg);
    [[[500, 1000, 450], 6, 1.8], [[2400, 1500, 900], 8, 1.2], [[3300, 2900, 2500], 9, 0.4]].forEach(function (q) {
      var b = filtro(ctx, 'bandpass', q[0][0], q[1]); b.frequency.setValueAtTime(q[0][0], t); b.frequency.linearRampToValueAtTime(q[0][1], t + d * 0.4); b.frequency.linearRampToValueAtTime(q[0][2], t + d);
      var g = ganancia(ctx, q[2], out); c.connect(b); b.connect(g);
    });
    var r = ruido(ctx, t, d), rf = filtro(ctx, 'bandpass', 3000, 1), rg = ganancia(ctx, 0.12, out); r.connect(rf); rf.connect(rg);
    c.gain.setValueAtTime(0, t); c.gain.linearRampToValueAtTime(1, t + 0.06); c.gain.setValueAtTime(0.9, t + d * 0.75); c.gain.linearRampToValueAtTime(0, t + d);
    o.start(t); vib.start(t); o.stop(t + d + 0.05); vib.stop(t + d + 0.05);
    return d;
  }
  /* ronroneo continuo: devuelve { g (volumen), parar } */
  function ronroneo(ctx, dest) {
    var t = ctx.currentTime, s = ctx.createBufferSource(); s.buffer = cafe(ctx); s.loop = true;
    var lp = filtro(ctx, 'lowpass', 420, 0.8), bpF = filtro(ctx, 'bandpass', 140, 1.2), mod = ganancia(ctx, 0.5, null), g = ganancia(ctx, 0, dest);
    var pul = ctx.createOscillator(), pg = ganancia(ctx, 0.5, mod.gain); pul.type = 'square'; pul.frequency.value = 26; pul.connect(pg);   /* los golpecitos de la laringe */
    var resp = ctx.createOscillator(), rg = ganancia(ctx, 4, pul.frequency); resp.frequency.value = 0.42; resp.connect(rg);                 /* inhala y exhala */
    var rv = ganancia(ctx, 0.25, mod.gain); resp.connect(rv);
    s.connect(lp); lp.connect(bpF); bpF.connect(mod); mod.connect(g);
    s.start(t); pul.start(t); resp.start(t);
    return { g: g, parar: function () { try { var c = ctx.currentTime; g.gain.setTargetAtTime(0, c, 0.3); setTimeout(function () { try { s.stop(); pul.stop(); resp.stop(); g.disconnect(); } catch (e) {} }, 1500); } catch (e) {} } };
  }
  function pajaro(ctx, dest, t, op) {
    op = op || {};
    var n = 2 + Math.floor(Math.random() * 5), b = azar(2600, 4600), tt = t, tipo = Math.floor(Math.random() * 3);
    for (var i = 0; i < n; i++) {
      var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest), d = tipo === 0 ? azar(0.05, 0.09) : tipo === 1 ? azar(0.1, 0.16) : 0.04;
      o.type = 'sine'; var f = b * azar(0.9, 1.15);
      if (tipo === 0) { o.frequency.setValueAtTime(f * 1.3, tt); o.frequency.exponentialRampToValueAtTime(f * 0.8, tt + d); }
      else if (tipo === 1) { o.frequency.setValueAtTime(f * 0.8, tt); o.frequency.exponentialRampToValueAtTime(f * 1.25, tt + d * 0.6); o.frequency.exponentialRampToValueAtTime(f, tt + d); }
      else { o.frequency.setValueAtTime(f, tt); }
      var fm = ctx.createOscillator(), fg = ganancia(ctx, f * 0.06, o.frequency); fm.frequency.value = azar(30, 80); fm.connect(fg);
      o.connect(g); golpe(g, tt, 0.006, (op.vol || 0.12) * azar(0.6, 1), d);
      o.start(tt); fm.start(tt); o.stop(tt + d + 0.03); fm.stop(tt + d + 0.03);
      tt += d + (tipo === 2 ? 0.035 : azar(0.04, 0.12));
    }
    return tt - t;
  }
  function grillos(ctx, dest, t, op) {
    op = op || {};
    var dur = op.dur || 6, k = op.cuantos || 3;
    for (var j = 0; j < k; j++) {
      var f = azar(4200, 5000), per = azar(0.45, 0.85), pulsos = 3 + Math.floor(Math.random() * 2), v = (op.vol || 0.05) * azar(0.4, 1), tt = t + azar(0, per);
      var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest); o.type = 'sine'; o.frequency.value = f; o.connect(g);
      while (tt < t + dur) { for (var p = 0; p < pulsos; p++) { var a = tt + p * 0.032; g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.004); g.gain.linearRampToValueAtTime(0, a + 0.018); } tt += per * azar(0.95, 1.05); }
      o.start(t); o.stop(t + dur);
    }
    return dur;
  }

  /* ---------- 3. COSAS ---------- */
  /* roce que se pega y se suelta: madera que cruje, bisagra que rechina */
  function roce(ctx, dest, t, op) {
    var d = op.dur, o = ctx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueCurveAtTime(curva(48, op.fmin, op.fmax, op.suave || 0.3), t, d);
    var jit = ruido(ctx, t, d), jF = filtro(ctx, 'lowpass', 60), jG = ganancia(ctx, (op.fmin + op.fmax) * 0.06, o.frequency); jit.connect(jF); jF.connect(jG);
    var c = ganancia(ctx, 0, null), out = ganancia(ctx, op.vol || 0.5, dest); o.connect(c);
    op.res.forEach(function (q) { var b = filtro(ctx, 'bandpass', q[0] * azar(0.95, 1.05), q[1]), g = ganancia(ctx, q[2], out); c.connect(b); b.connect(g); });
    var cv = curva(32, 0.35, 1, 0.5); cv[0] = 0; cv[cv.length - 1] = 0; c.gain.setValueCurveAtTime(cv, t, d);
    o.start(t); o.stop(t + d + 0.02);
    return d;
  }
  function crujido(ctx, dest, t, op) { op = op || {}; return roce(ctx, dest, t, { dur: azar(0.7, 1.5), fmin: 16, fmax: 70, suave: 0.25, vol: op.vol || 0.6, res: [[190, 4, 1.4], [430, 6, 1], [980, 8, 0.5], [2100, 8, 0.18]] }); }
  function rechinido(ctx, dest, t, op) {
    op = op || {};
    var d = azar(0.9, 1.5);
    roce(ctx, dest, t, { dur: d, fmin: 260, fmax: 820, suave: 0.18, vol: op.vol || 0.35, res: [[1150, 12, 1.2], [2350, 12, 0.7], [3500, 12, 0.3]] });
    roce(ctx, dest, t + d * 0.1, { dur: d * 0.8, fmin: 30, fmax: 60, suave: 0.3, vol: (op.vol || 0.35) * 0.6, res: [[220, 5, 1], [520, 6, 0.5]] });   /* la hoja de madera que gime */
    var k = ctx.createOscillator(), kg = ganancia(ctx, 0, dest); k.type = 'sine'; k.frequency.setValueAtTime(95, t + d); k.frequency.exponentialRampToValueAtTime(50, t + d + 0.25);   /* tope */
    k.connect(kg); golpe(kg, t + d, 0.008, (op.vol || 0.35) * 0.8, 0.3); k.start(t + d); k.stop(t + d + 0.4);
    return d + 0.4;
  }
  function trueno(ctx, dest, t, op) {
    op = op || {};
    var lejos = !!op.lejos, vol = op.vol || 0.7, dur = lejos ? azar(5, 8) : azar(4.5, 7);
    if (!lejos) {                                          /* el chasquido del rayo cerca */
      var c = ruido(ctx, t, 0.6), cf = filtro(ctx, 'lowpass', 9000, 0.5), cg = ganancia(ctx, 0, dest); c.connect(cf); cf.connect(cg);
      cf.frequency.setValueAtTime(9000, t); cf.frequency.exponentialRampToValueAtTime(900, t + 0.5); golpe(cg, t, 0.003, vol * 0.9, 0.45);
      var m = ruido(ctx, t + 0.05, 1.6), mf = filtro(ctx, 'bandpass', 650, 0.6), mg = ganancia(ctx, 0, dest); m.connect(mf); mf.connect(mg);   /* el «desgarre» */
      var cm = curva(40, 0, 1, 0.6); cm[0] = 0; cm[39] = 0; for (var i = 0; i < 40; i++) cm[i] *= vol * 0.5 * (1 - i / 40); mg.gain.setValueCurveAtTime(cm, t + 0.05, 1.5);
    }
    /* el retumbo: ruido grave que rueda en oleadas, cada vez más grave */
    var r = ruido(ctx, t, dur + 0.2, 'cafe'), lp = filtro(ctx, 'lowpass', lejos ? 160 : 300, 0.7), lp2 = filtro(ctx, 'lowpass', lejos ? 260 : 600, 0.5), g = ganancia(ctx, 0, dest);
    r.connect(lp); lp.connect(lp2); lp2.connect(g); lp.frequency.setValueAtTime(lejos ? 160 : 320, t); lp.frequency.exponentialRampToValueAtTime(lejos ? 90 : 120, t + dur);
    var N = 160, cv = new Float32Array(N), olas = 3 + Math.floor(Math.random() * 4);
    for (var o = 0; o < olas; o++) {
      var c0 = (o === 0 ? azar(0.02, lejos ? 0.25 : 0.08) : azar(0.1, 0.85)) * N, ancho = azar(0.06, 0.2) * N, alto = (o === 0 ? 1 : azar(0.4, 0.9));
      for (var k = 0; k < N; k++) { var x = (k - c0) / ancho; cv[k] += alto * (x < 0 ? Math.exp(-x * x * (lejos ? 1.5 : 8)) : Math.exp(-x * 1.2)); }
    }
    var tiembla = curva(N, 0.65, 1, 0.5), mx = 0;
    for (var j = 0; j < N; j++) { cv[j] *= tiembla[j] * (1 - j / N * 0.5); if (cv[j] > mx) mx = cv[j]; }
    for (var q = 0; q < N; q++) cv[q] = cv[q] / (mx || 1) * vol * (lejos ? 1.4 : 1.8);
    cv[0] = 0; cv[N - 1] = 0; g.gain.setValueCurveAtTime(cv, t, dur);
    return dur;
  }
  function campana(ctx, dest, t, op) {                     /* campana grande de iglesia: parciales que no son armónicos */
    op = op || {};
    var f = op.f || azar(190, 260), vol = op.vol || 0.35, P = [[0.5, 0.45, 1.6], [1, 1, 1], [1.183, 0.55, 0.8], [1.506, 0.45, 0.7], [2, 0.4, 0.55], [2.514, 0.22, 0.45], [2.662, 0.18, 0.4], [3.011, 0.14, 0.35], [4.166, 0.08, 0.25]];
    var out = ganancia(ctx, vol, dest), larga = op.larga || 5;
    P.forEach(function (p) { var o = ctx.createOscillator(), g = ganancia(ctx, 0, out); o.type = 'sine'; o.frequency.value = f * p[0] * azar(0.998, 1.002); o.connect(g); golpe(g, t, 0.004, p[1] * 0.3, larga * p[2]); o.start(t); o.stop(t + larga * p[2] + 0.1); });
    var s = ruido(ctx, t, 0.05), sf = filtro(ctx, 'bandpass', 3500, 1), sg = ganancia(ctx, 0, out); s.connect(sf); sf.connect(sg); golpe(sg, t, 0.002, 0.25, 0.04);
    return larga * 1.6;
  }
  function campanaEscuela(ctx, dest, t, op) {              /* campana de mano que se agita */
    op = op || {};
    var d = op.dur || 2.5, tt = t, k = 0;
    while (tt < t + d) { [[1, 1, 0.7], [2.0, 0.4, 0.4], [2.76, 0.35, 0.3], [5.4, 0.12, 0.15]].forEach(function (p) { var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest); o.frequency.value = 1180 * p[0]; o.connect(g); golpe(g, tt, 0.002, p[1] * (op.vol || 0.12) * (k % 2 ? 0.75 : 1), p[2]); o.start(tt); o.stop(tt + p[2] + 0.05); }); tt += azar(0.1, 0.14); k++; }
    return d + 0.7;
  }
  function cohete(ctx, dest, t, op) {                      /* cohete de fiesta: «fiuuuu… ¡PUM!» y su eco en los cerros */
    op = op || {};
    var vol = op.vol || 0.6, sube = Math.random() < 0.7 ? azar(0.8, 1.3) : 0, tt = t;
    if (sube) {
      var s = ruido(ctx, t, sube + 0.05), sf = filtro(ctx, 'bandpass', 900, 14), sg = ganancia(ctx, 0, dest); s.connect(sf); sf.connect(sg);
      sf.frequency.setValueAtTime(900, t); sf.frequency.exponentialRampToValueAtTime(azar(2800, 3600), t + sube);
      sg.gain.setValueAtTime(0, t); sg.gain.linearRampToValueAtTime(vol * 0.6, t + 0.1); sg.gain.linearRampToValueAtTime(vol * 0.3, t + sube);
      tt = t + sube + 0.05;
    }
    [[0, 1, 4000], [azar(0.35, 0.5), 0.35, 1500], [azar(0.9, 1.3), 0.18, 900], [azar(1.6, 2.2), 0.08, 600]].forEach(function (e, i) {
      var a = tt + e[0], b = ruido(ctx, a, 0.8), bf = filtro(ctx, 'lowpass', e[2], 0.6), bg = ganancia(ctx, 0, dest); b.connect(bf); bf.connect(bg);
      bf.frequency.setValueAtTime(e[2], a); bf.frequency.exponentialRampToValueAtTime(e[2] * 0.15, a + 0.5); golpe(bg, a, 0.002, vol * e[1], i ? 0.6 : 0.4);
      if (!i) { var k = ctx.createOscillator(), kg = ganancia(ctx, 0, dest); k.frequency.setValueAtTime(70, a); k.frequency.exponentialRampToValueAtTime(35, a + 0.3); k.connect(kg); golpe(kg, a, 0.003, vol * 0.8, 0.35); k.start(a); k.stop(a + 0.4); }
    });
    return tt - t + 2.6;
  }
  function monedas(ctx, dest, t, op) {
    op = op || {};
    var n = 2 + Math.floor(Math.random() * 4), tt = t;
    for (var i = 0; i < n; i++) { [azar(3200, 4200), azar(5600, 6800), azar(8000, 9000)].forEach(function (f, k) { var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest); o.frequency.value = f; o.connect(g); golpe(g, tt, 0.001, (op.vol || 0.06) / (k + 1), azar(0.08, 0.2)); o.start(tt); o.stop(tt + 0.25); }); tt += azar(0.05, 0.16); }
    return tt - t + 0.2;
  }
  function pasos(ctx, dest, t, op) {                       /* pasos en piso de piedra, con eco */
    op = op || {};
    var n = op.n || 6, tt = t, per = azar(0.5, 0.62); op.vol = (op.vol || 0.25) * 3;   /* los pasos se perdían: más presentes */
    for (var i = 0; i < n; i++) {
      [[0, 1], [0.11, 0.3], [0.26, 0.14]].forEach(function (e) {
        var a = tt + e[0], s = ruido(ctx, a, 0.08), f = filtro(ctx, 'bandpass', azar(500, 900), 1.2), g = ganancia(ctx, 0, dest); s.connect(f); f.connect(g); golpe(g, a, 0.002, (op.vol || 0.25) * e[1], 0.05);
      });
      tt += per * azar(0.95, 1.05);
    }
    return tt - t + 0.4;
  }
  /* banda de pueblo a lo lejos: tuba, acompañamiento, melodía de trompetas y clarinetes, tarola y bombo */
  function banda(ctx, dest, t, op) {
    op = op || {};
    var bpm = azar(108, 124), negra = 60 / bpm, compases = op.compases || 8, vol = op.vol || 0.35, out = ganancia(ctx, vol, dest);
    var NT = function (m) { return 440 * Math.pow(2, (m - 69) / 12); }, raiz = elige([53, 55, 58, 60]);   /* fa, sol, si bemol o do */
    var I = [0, 4, 7], V7 = [7, 11, 14, 17], prog = [I, I, V7, V7, V7, V7, I, I];
    function metal(a, d, m, v, tipo) {
      var o = ctx.createOscillator(), lp = filtro(ctx, 'lowpass', 600, 1.5), g = ganancia(ctx, 0, out); o.type = tipo || 'sawtooth'; o.frequency.value = NT(m); o.connect(lp); lp.connect(g);
      lp.frequency.setValueAtTime(500, a); lp.frequency.exponentialRampToValueAtTime(tipo === 'square' ? 2200 : 2800, a + 0.04); lp.frequency.exponentialRampToValueAtTime(1200, a + d);
      g.gain.setValueAtTime(0, a); g.gain.linearRampToValueAtTime(v, a + 0.02); g.gain.setValueAtTime(v * 0.8, a + d * 0.7); g.gain.linearRampToValueAtTime(0, a + d);
      var vib = ctx.createOscillator(), vg = ganancia(ctx, NT(m) * 0.006, o.frequency); vib.frequency.value = 5.5; vib.connect(vg);
      o.start(a); vib.start(a); o.stop(a + d + 0.02); vib.stop(a + d + 0.02);
    }
    var mel = 7, tt = t;
    for (var c = 0; c < compases; c++) {
      var ac = prog[c % prog.length], a0 = tt;
      metal(a0, negra * 0.7, raiz - 24 + ac[0], 0.55);                         /* tuba: tónica… */
      metal(a0 + negra, negra * 0.7, raiz - 24 + (ac === I ? 7 : 2), 0.5);     /* …y quinta */
      [0.5, 1.5].forEach(function (off) { ac.slice(0, 3).forEach(function (n) { metal(a0 + off * negra, negra * 0.35, raiz + n - 12, 0.1, 'square'); }); });   /* «pa» del acompañamiento */
      var ritmo = elige([[0.5, 0.5, 0.5, 0.5], [1, 0.5, 0.5], [0.5, 0.5, 1], [1, 1]]), x = 0;
      ritmo.forEach(function (r, i) {
        var esc = [0, 2, 4, 5, 7, 9, 11, 12, 14, 16], fuerte = i === 0, objetivo = fuerte ? elige(ac) % 12 + (Math.random() < 0.5 ? 12 : 0) : esc[Math.floor(Math.random() * esc.length)];
        mel += Math.max(-3, Math.min(3, objetivo - mel)); mel = Math.max(0, Math.min(16, mel));
        metal(a0 + x * negra, r * negra * 0.9, raiz + mel, 0.22); metal(a0 + x * negra, r * negra * 0.9, raiz + mel + 12, 0.08, 'square');   /* trompeta y clarinete */
        x += r;
      });
      var bo = ctx.createOscillator(), bg = ganancia(ctx, 0, out); bo.frequency.setValueAtTime(75, a0); bo.frequency.exponentialRampToValueAtTime(42, a0 + 0.25); bo.connect(bg); golpe(bg, a0, 0.004, 0.9, 0.3); bo.start(a0); bo.stop(a0 + 0.35);
      [0.5, 1.5].forEach(function (off) { var a = a0 + off * negra, s = ruido(ctx, a, 0.15), sf = filtro(ctx, 'bandpass', 1900, 0.8), sg = ganancia(ctx, 0, out); s.connect(sf); sf.connect(sg); golpe(sg, a, 0.002, 0.35, 0.1); });
      if (c % 2 === 0) { var p = ruido(ctx, a0, 0.9), pf = filtro(ctx, 'highpass', 5000), pg = ganancia(ctx, 0, out); p.connect(pf); pf.connect(pg); golpe(pg, a0, 0.003, 0.12, 0.7); }
      tt += 2 * negra;
    }
    return tt - t + 0.5;
  }
  /* ---------- 4. FONDOS (cada uno es la «capa» que se graba en bucle) ---------- */
  function viento(ctx, dest, t, dur, v) {
    var r = ruido(ctx, t, dur), f = filtro(ctx, 'bandpass', 420, 0.6), g = ganancia(ctx, 0, dest); r.connect(f); f.connect(g);
    f.frequency.setValueCurveAtTime(curva(24, 280, 700, 0.3), t, dur); var cv = curva(24, v * 0.4, v, 0.3); g.gain.setValueCurveAtTime(cv, t, dur);
  }
  function cuarto(ctx, dest, t, dur, v, corte) { var r = ruido(ctx, t, dur, 'cafe'), f = filtro(ctx, 'lowpass', corte || 180), g = ganancia(ctx, v, dest); r.connect(f); f.connect(g); }
  function fuego(ctx, dest, t, dur, op) {
    op = op || {};
    cuarto(ctx, dest, t, dur, 0.25, 500);
    var tt = t;
    while (tt < t + dur) {                                 /* chasquidos de la leña */
      var s = ruido(ctx, tt, 0.03), f = filtro(ctx, 'bandpass', azar(1500, 6000), 2), g = ganancia(ctx, 0, dest); s.connect(f); f.connect(g);
      golpe(g, tt, 0.001, Math.pow(Math.random(), 2.5) * 0.5 + 0.02, azar(0.004, 0.02));
      if (Math.random() < 0.06) { var p = ruido(ctx, tt, 0.06), pf = filtro(ctx, 'bandpass', azar(500, 900), 2), pg = ganancia(ctx, 0, dest); p.connect(pf); pf.connect(pg); golpe(pg, tt, 0.002, 0.5, 0.05); }
      tt += -Math.log(1 - Math.random()) / (op.densidad || 14);
    }
  }
  function hervor(ctx, dest, t, dur) {                     /* burbujas de una olla */
    var tt = t;
    while (tt < t + dur) { var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest), f = azar(250, 600); o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f * azar(1.4, 2.2), tt + 0.03); o.connect(g); golpe(g, tt, 0.003, azar(0.01, 0.05), 0.03); o.start(tt); o.stop(tt + 0.05); tt += -Math.log(1 - Math.random()) / 9; }
  }
  function arroyo(ctx, dest, t, dur) {
    cuarto(ctx, dest, t, dur, 0.15, 1200);
    var tt = t;
    while (tt < t + dur) { var o = ctx.createOscillator(), g = ganancia(ctx, 0, dest), f = azar(350, 1600); o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f * azar(1.2, 1.7), tt + azar(0.01, 0.04)); o.connect(g); golpe(g, tt, 0.003, azar(0.008, 0.035), azar(0.01, 0.04)); o.start(tt); o.stop(tt + 0.06); tt += -Math.log(1 - Math.random()) / 45; }
  }
  function proyector(ctx, dest, t, dur) {
    var r = ruido(ctx, t, dur), f = filtro(ctx, 'bandpass', 1600, 1.2), am = ganancia(ctx, 0.2, dest); r.connect(f); f.connect(am);
    var l = ctx.createOscillator(), lg = ganancia(ctx, 0.18, am.gain); l.type = 'square'; l.frequency.value = 24; l.connect(lg); l.start(t); l.stop(t + dur);
    var m = ctx.createOscillator(), mg = ganancia(ctx, 0.025, dest); m.frequency.value = 120; m.connect(mg); m.start(t); m.stop(t + dur);
    var v = ruido(ctx, t, dur), vf = filtro(ctx, 'lowpass', 2500), vg = ganancia(ctx, 0.03, dest); v.connect(vf); vf.connect(vg);
  }
  /* qué lleva cada fondo (lo continuo) y qué suena de vez en cuando encima (eventos, en vivo) */
  var CAMAS = {
    iglesia: function (c, d, t, L) { cuarto(c, d, t, L, 0.35, 140); murmullo(c, d, t, { dur: L, voces: 5, rezo: true, corte: 900, vol: 0.35 }); },
    tianguis: function (c, d, t, L) { cuarto(c, d, t, L, 0.12, 700); murmullo(c, d, t, { dur: L, voces: 10, corte: 3000, vol: 0.6 }); },
    campo: function (c, d, t, L) { viento(c, d, t, L, 0.35); for (var i = 0; i < 6; i++) pajaro(c, d, t + azar(0, L - 1), { vol: 0.05 }); },
    escuela: function (c, d, t, L) { cuarto(c, d, t, L, 0.1, 500); murmullo(c, d, t, { dur: L, voces: 12, ninos: true, corte: 3200, vol: 0.6 }); },
    salud: function (c, d, t, L) { fuego(c, d, t, L); hervor(c, d, t, L); },
    fiesta: function (c, d, t, L) { murmullo(c, d, t, { dur: L, voces: 10, corte: 2600, vol: 0.5 }); var lp = filtro(c, 'lowpass', 1500); lp.connect(d); banda(c, lp, t + 0.5, { compases: 7, vol: 0.18 }); },
    archivo: function (c, d, t, L) { proyector(c, d, t, L); },
    noche: function (c, d, t, L) { viento(c, d, t, L, 0.12); grillos(c, d, t, { dur: L, cuantos: 5, vol: 0.05 }); },
    agua: function (c, d, t, L) { arroyo(c, d, t, L); }
  };
  CAMAS.mercado = CAMAS.tianguis;
  var EVENTOS = {
    iglesia: [{ a: 22, b: 45, eco: 0.8, fn: function (c, d, t) { return campana(c, d, t, { vol: 0.3 }); } }, { a: 14, b: 30, eco: 0.7, fn: function (c, d, t) { return pasos(c, d, t, { vol: 0.12 }); } }, { a: 30, b: 70, eco: 0.7, fn: function (c, d, t) { return tos(c, d, t, { vol: 0.25 }); } }],
    tianguis: [{ a: 7, b: 15, eco: 0.3, fn: function (c, d, t) { return pregon(c, d, t, { vol: 0.35 }); } }, { a: 6, b: 14, eco: 0.2, fn: function (c, d, t) { return monedas(c, d, t, { vol: 0.05 }); } }, { a: 18, b: 40, eco: 0.3, fn: function (c, d, t) { return risa(c, d, t, { vol: 0.25 }); } }],
    campo: [{ a: 4, b: 10, eco: 0.3, fn: function (c, d, t) { return pajaro(c, d, t, { vol: 0.1 }); } }, { a: 25, b: 60, eco: 0.5, fn: function (c, d, t) { return gallo(c, d, t, { vol: 0.2 }); } }, { a: 40, b: 90, eco: 0.5, fn: function (c, d, t) { return burro(c, d, t, { vol: 0.2 }); } }, { a: 30, b: 70, eco: 0.6, fn: function (c, d, t) { return perros(c, d, t, { vol: 0.15 }); } }],
    escuela: [{ a: 9, b: 20, eco: 0.3, fn: function (c, d, t) { return risa(c, d, t, { ninos: true, vol: 0.25 }); } }, { a: 60, b: 120, eco: 0.5, fn: function (c, d, t) { return campanaEscuela(c, d, t, { vol: 0.08 }); } }],
    salud: [{ a: 15, b: 30, eco: 0.3, fn: function (c, d, t) { return monedas(c, d, t, { vol: 0.03 }); } }, { a: 40, b: 80, eco: 0.4, fn: function (c, d, t) { return tos(c, d, t, { vol: 0.2 }); } }],
    fiesta: [{ a: 8, b: 20, eco: 0.9, fn: function (c, d, t) { return cohete(c, d, t, { vol: 0.35 }); } }, { a: 15, b: 30, eco: 0.3, fn: function (c, d, t) { return risa(c, d, t, { vol: 0.25 }); } }],
    archivo: [],
    noche: [{ a: 30, b: 70, eco: 0.8, fn: function (c, d, t) { return perros(c, d, t, { vol: 0.1 }); } }],
    agua: [{ a: 5, b: 12, eco: 0.3, fn: function (c, d, t) { return pajaro(c, d, t, { vol: 0.09 }); } }]
  };
  EVENTOS.mercado = EVENTOS.tianguis;
  /* el fondo se graba una vez (16 s, mono, 22 kHz) y empata su final con su principio */
  var camasHechas = {};
  function cama(nombre) {
    if (!CAMAS[nombre]) return Promise.resolve(null);
    if (camasHechas[nombre]) return camasHechas[nombre];
    var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext; if (!OAC) return Promise.resolve(null);
    camasHechas[nombre] = new Promise(function (ok) {
      var hacer = function () {
        var sr = 22050, L = 16, X = 1.5, oc;
        try { oc = new OAC(1, Math.ceil(sr * (L + X)), sr); } catch (e) { ok(null); return; }
        try { CAMAS[nombre](oc, oc.destination, 0.1, L + X - 0.1); } catch (e) { if (window.console) console.warn('[Sonidos] fondo ' + nombre, e); ok(null); return; }
        var p = oc.startRendering(), listo = function (buf) {
          try {
            var d = buf.getChannelData(0), n = Math.floor(sr * L), x = Math.floor(sr * X);
            var b2 = oc.createBuffer(1, n, sr), o = b2.getChannelData(0);
            for (var i = 0; i < n; i++) o[i] = d[i];
            for (var j = 0; j < x; j++) { var k = j / x; o[j] = d[j] * Math.sin(k * Math.PI / 2) + d[n + j] * Math.cos(k * Math.PI / 2); }   /* sin costura */
            var mx = 0; for (var q = 0; q < n; q += 7) mx = Math.max(mx, Math.abs(o[q]));
            if (mx > 0.9) for (var w = 0; w < n; w++) o[w] *= 0.9 / mx;
            ok(b2);
          } catch (e) { ok(buf); }
        };
        if (p && p.then) p.then(listo, function () { ok(null); }); else oc.oncomplete = function (e) { listo(e.renderedBuffer); };
      };
      if (window.requestIdleCallback) requestIdleCallback(hacer, { timeout: 2000 }); else setTimeout(hacer, 50);
    });
    return camasHechas[nombre];
  }
  FA.sintetiza = {
    voz: voz, murmullo: murmullo, risa: risa, tos: tos, pregon: pregon,
    ladrido: ladrido, perros: perros, gallo: gallo, burro: burro, maullido: maullido, ronroneo: ronroneo, pajaro: pajaro, grillos: grillos,
    crujido: crujido, rechinido: rechinido, trueno: trueno, campana: campana, campanaEscuela: campanaEscuela, cohete: cohete, monedas: monedas, pasos: pasos, banda: banda,
    cama: cama, eventos: function (nombre) { return EVENTOS[nombre] || []; }, camas: function () { return Object.keys(CAMAS); }
  };
})();
