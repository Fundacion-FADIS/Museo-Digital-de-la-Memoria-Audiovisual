/* nucleo/gama-fluidez.js
   FLUIDEZ (GAMA): la sala se ajusta sola a cada equipo, del más viejo al más nuevo
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 18136–18432).
   Comparte con otros archivos: Gama.
   Usa de otros archivos: actividad, mostrarAviso, CONFIG, ESTA_TACTIL, Museo, Vida.
*/
SalaPartes.parte('nucleo/gama-fluidez', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, mostrarAviso = S3D.mostrarAviso;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Vida = S3D.Vida;

  /* ======================================================================
     FLUIDEZ (GAMA): la sala se ajusta sola a cada equipo, del más viejo al más nuevo
     ----------------------------------------------------------------------
     Tres calidades. Cada una decide qué tan lejos se dibuja, cuántos efectos hay y a qué
     resolución se pinta la pantalla:
       alta  → todo, a la resolución completa de la pantalla
       media → sin brillo ni movimiento dentro de las fotos, menos haces de luz y polvo,
               cuadros y detalles a un poco menos distancia, resolución un poco menor
       baja  → lo esencial que se ve bien: sin haces, polvo, visitantes, plantas de afuera,
               mariposas ni brillos; menos distancia y menos resolución
     AUTOMÁTICA (lo normal):
       · Al entrar elige por el equipo: memoria, núcleos, tarjeta de video (dedicada, integrada,
         modesta o sin tarjeta), píxeles de la pantalla, ahorro de datos y si es teléfono.
         Si este mismo equipo ya visitó la sala, empieza en la calidad donde le fue fluido.
       · Mide de verdad: a cuántos Hz va la pantalla (30, 60, 120, 144…) y, cada segundo, la
         mediana de los cuadros y los tirones. La meta es la pantalla, hasta 60 (un equipo en
         ahorro de batería, limitado a 30, no se castiga). No cuenta el reposo, la portada, la carga
         ni la pestaña oculta.
       · Lenta (menos del 80 % de la meta unos segundos, ya con la resolución baja) o trabándose
         (más del 15 % de tirones): baja de calidad; si va a menos de la mitad, baja dos de un jalón.
       · Holgada (medio minuto en la meta, sin tirones y con resolución completa): prueba subir.
         Si al subir se atora, regresa y lo recuerda: en este equipo ya no lo vuelve a intentar.
       · Lo que funcionó se recuerda para la visita y para la próxima vez (por equipo).
       · Para revisar: en la consola, focineFluidez() dice qué midió y por qué eligió.
     MENÚ DE ACCESIBILIDAD → pestaña "Fluidez" (solo en la sala):
       · Calidad: Automática, Alta, Media o Baja (fija).
       · Quitar partes una por una: plantas de afuera, haces/bruma/polvo, visitantes,
         brillos de las fotos, lluvia y clima, animales.
       · Ver cuadros por segundo (un recuadro pequeño abajo, al centro).
     Para probar: ?gama=alta | media | baja en el link.
     ====================================================================== */
  var Gama = (function () {
    var ORDEN = ['baja', 'media', 'alta'], nivel = null, oyentes = [], forzada = null, modo = 'auto', equipo = null;
    try { forzada = (window.location.search.match(/[?&]gama=(alta|media|baja)\b/) || [])[1] || null; } catch (e) {}
    /* qué apaga cada calidad y cada interruptor del menú (claves de CONFIG; se leen en vivo) */
    var CLAVES = {
      /* dic. 2026: en BAJA también se apagan las manchas de sol, la bruma, los animales, la gente de época y la lluvia
         que se ve (el sonido de la lluvia se queda): en gráficas integradas viejas eran lo que más trababa */
      haces: ['luces', 'baja'], polvoSeccion: ['luces', 'baja'], manchasSol: ['luces', 'baja'], bruma: ['luces', 'baja'], sombrasNubes: ['luces', 'media', 'baja'], sombrasSol: ['luces', 'baja'],
      barniz: ['brillos', 'media', 'baja'], profundidad: ['brillos', 'media', 'baja'], neon: ['brillos', 'baja'], revelado: ['brillos', 'baja'],
      visitantesEpoca: ['visitantes', 'baja'], sombraVisitante: ['visitantes', 'baja'],
      golondrinas: ['animales', 'baja'], gato: ['animales', 'baja'], vidaAfuera: ['animales', 'baja'],
      genteEpoca: ['visitantes', 'baja'], gentePasa: ['visitantes', 'baja'], animalesSala: ['animales', 'baja'], vientoMueve: ['baja'],
      climaActivo: ['clima'], lluviaVisible: ['clima', 'baja'], lluviaSonido: ['clima'], relampagos: ['clima', 'baja']
    };
    var FACTOR = {          /* distancias y cupos: se multiplican por esto */
      distanciaVisible: { alta: 1, media: 0.85, baja: 0.65 },
      distanciaDetalle: { alta: 1, media: 0.8, baja: 0.5 },
      distanciaPlaca: { alta: 1, media: 0.85, baja: 0.65 },
      nitidasMax: { alta: 1, media: 0.75, baja: 0.4 },
      texturaMax: { alta: 1, media: 0.8, baja: 0.6 }      /* dic. 2026: foto nítida más chica en media/baja: subirla a la tarjeta cuesta menos */
    };
    var RESOLUCION = { alta: 1, media: 0.85, baja: 0.65 }, POLVO = { alta: 1, media: 0.5, baja: 0 }, HACES = { alta: 0, media: 3, baja: 0 };
    var BASE = {};
    Object.keys(CLAVES).forEach(function (k) { BASE[k] = CONFIG[k]; });
    Object.keys(FACTOR).forEach(function (k) { BASE[k] = CONFIG[k]; });
    var alivio = 0;
    var quitar = { luces: false, brillos: false, visitantes: false, animales: false, clima: false, plantas: false }, verFps = false;

    /* ---------- el equipo: memoria, núcleos, tarjeta de video, pantalla y ahorro de datos ---------- */
    var tarjetaTxt = '', debil = false;
    try { var rD = JSON.parse(localStorage.getItem('focine-gama-equipo-v2') || 'null'); if (rD && rD.debil) debil = true; } catch (e) {}
    function tarjetaDe(gl) {
      try {
        var t = String(gl.getParameter(gl.RENDERER) || '');
        if (/webkit webgl|mozilla|^$/i.test(t)) { var info = gl.getExtension('WEBGL_debug_renderer_info'); if (info) t = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) || t); }
        return t;
      } catch (e) { return ''; }
    }
    function porEquipo(gl) {
      var pts = 0, mem = +navigator.deviceMemory || 0, nuc = +navigator.hardwareConcurrency || 0;
      /* dic. 2026: 4 GB ya es poco para la sala (la gráfica integrada usa la misma memoria) */
      if (mem && mem <= 4) pts += 2;
      if (nuc && nuc <= 2) pts += 2; else if (nuc && nuc <= 4) pts += 1;
      if (ESTA_TACTIL) pts += 1;
      try { if (navigator.connection && navigator.connection.saveData) pts += 1; } catch (e) {}
      var px = (screen.width || 1280) * (screen.height || 720) * Math.pow(Math.min(window.devicePixelRatio || 1, 2), 2);
      if (px > 7e6) pts += 1;                                              /* pantallas 4K: muchos píxeles que pintar */
      if (gl) {
        var t = tarjetaDe(gl); tarjetaTxt = t;
        if (/swiftshader|llvmpipe|software|basic render/i.test(t)) pts += 4;                      /* sin tarjeta de video de verdad */
        /* dic. 2026: las Intel HD / UHD de 4.ª a 9.ª generación (HD 4xx–6xx, UHD 6xx: casi todas las laptops de
           2015–2020, como la del i5-7300U con HD 620) rinden la mitad que una Radeon Vega: son «modestas» */
        else if (/mali-[234]\d\d|mali-t[678]|mali-g(31|51|52|57)\b|adreno[^0-9]*[2-5]\d\d\b|powervr|\bgma\b|intel\(r\) hd graphics( [2-5]\d{3})?\s*$|hd graphics( p)?\s*\d{3,4}\b|uhd graphics\b(?!\s*7\d\d)|intel\(r\) hd graphics\b(?! \d)|iris\(r\)? (graphics )?[45]\d\d\b|iris plus graphics( 6\d\d)?\b|radeon r[2-7]\b/i.test(t)) pts += 2;   /* modestas */
        else if (/intel|uhd|iris|radeon\(tm\) graphics|radeon graphics|vega \d|adreno[^0-9]*6\d\d|mali-g/i.test(t)) pts += 1;              /* integradas */
        else if (/rtx|gtx|geforce|quadro|radeon (rx|pro)|apple m\d|arc\(tm\)|arc a\d|adreno[^0-9]*7\d\d/i.test(t)) pts -= 1;              /* dedicadas */
        try { if ((gl.getParameter(gl.MAX_TEXTURE_SIZE) || 0) < 4096) pts += 1; } catch (e) {}
      }
      debil = pts >= 5;                                                    /* muy justo (4 GB y gráfica modesta…): baja «ligerísima» */
      var n = pts >= 3 ? 'baja' : pts >= 2 ? 'media' : 'alta';
      if (ESTA_TACTIL && n === 'alta') n = 'media';                        /* en teléfono se empieza prudente: sube sola si va holgado */
      return n;
    }
    /* lo que aprendió de ESTE equipo en visitas anteriores (en qué calidad va fluido) */
    var LS_EQ = 'focine-gama-equipo-v2';
    function huellaEquipo() { return [tarjetaTxt, navigator.hardwareConcurrency || 0, navigator.deviceMemory || 0, (screen.width || 0) + 'x' + (screen.height || 0), window.devicePixelRatio || 1].join('|'); }
    /* UNA SOLA VEZ: lo que el teléfono recordaba de visitas anteriores se midió mal (contaba los 30 cuadros
       elegidos como lentitud) y lo dejó en calidad y resolución bajas. Se olvida para que empiece bien. */
    try {
      if (ESTA_TACTIL && localStorage.getItem('focine-medicion-telefono') !== '2') {
        localStorage.removeItem(LS_EQ); localStorage.removeItem('focine-escala-sala');
        try { sessionStorage.removeItem('focine-gama'); } catch (e) {}
        localStorage.setItem('focine-medicion-telefono', '2');
      }
    } catch (e) {}
    function recuerdo(nuevo) {
      try {
        var r = JSON.parse(localStorage.getItem(LS_EQ) || 'null');
        if (nuevo === undefined) return r && r.h === huellaEquipo() && Date.now() - (r.t || 0) < 45 * 864e5 ? r : null;
        var base = r && r.h === huellaEquipo() ? r : {};
        localStorage.setItem(LS_EQ, JSON.stringify(Object.assign(base, nuevo, { h: huellaEquipo(), t: Date.now() })));
      } catch (e) { return null; }
    }
    function sesion(k, v) { try { if (v === undefined) return sessionStorage.getItem(k) || ''; sessionStorage.setItem(k, v); } catch (e) { return ''; } }
    function valido(n) { return ORDEN.indexOf(n) >= 0; }
    /* la calidad que se pide: link > menú de accesibilidad > CONFIG > automática */
    function pedida() {
      if (forzada) return forzada;
      if (window.FOCINE_MODO_SEGURO) return 'baja';                    /* dic. 2026: modo seguro, siempre baja (aunque el menú diga otra) */
      if (modo !== 'auto' && valido(modo)) return modo;
      if (CONFIG.gama && valido(CONFIG.gama)) return CONFIG.gama;
      return '';
    }
    function inicial() {
      var p = pedida(); if (p) return p;
      var g = sesion('focine-gama'); if (valido(g)) return g;          /* lo que ya se ajustó en esta visita */
      var r = recuerdo(); if (r && valido(r.nivel)) return r.nivel;    /* lo que aprendió de este equipo antes */
      return equipo || porEquipo(null);
    }
    function avisar() { oyentes.forEach(function (f) { try { f(nivel); } catch (e) {} }); }

    /* ---------- aplicar: CONFIG, resolución, polvo, plantas ---------- */
    var escena = null;
    function aplicar() {
      var n = nivel || 'alta';
      Object.keys(CLAVES).forEach(function (k) {
        var apaga = CLAVES[k].some(function (m) { return m === n || quitar[m]; });
        CONFIG[k] = BASE[k] === false ? false : !apaga;
      });
      var alv = pedida() ? [1, 0.8, 0.65, 0.5][alivio] : 1;               /* alivio de la calidad fija */
      Object.keys(FACTOR).forEach(function (k) {
        if (typeof BASE[k] !== 'number') return;
        CONFIG[k] = k === 'nitidasMax' ? Math.max(2, Math.round(BASE[k] * FACTOR[k][n] * alv)) : k === 'texturaMax' ? Math.round(BASE[k] * FACTOR[k][n]) : BASE[k] * FACTOR[k][n] * alv;
      });
      CONFIG.hacesMax = HACES[n] || null;
      var r = escena && escena.systems && escena.systems.rendimiento;
      if (r && r.dprBase) {
        if (r.__dprOriginal == null) r.__dprOriginal = r.dprBase;
        /* en el teléfono la resolución ya es la mínima legible: la calidad baja quita efectos, no nitidez */
        var dpr = r.movil ? r.__dprOriginal : Math.max(debil && n === 'baja' ? 0.5 : (alv < 1 ? 0.5 : 0.6), r.__dprOriginal * RESOLUCION[n] * (debil && n === 'baja' ? 0.85 : 1) * (alv < 1 ? [1, 0.9, 0.8, 0.72][alivio] : 1));
        try { window.S3D_GAMA_NIVEL = n; } catch (e) {}
        if (Math.abs(dpr - r.dprBase) > 0.01) { r.dprBase = dpr; try { r.aplicar(); } catch (e) {} }
      }
      try { if (typeof Vida !== 'undefined' && Vida.verPlantas) Vida.verPlantas(!(n === 'baja' || quitar.plantas)); } catch (e) {}
      if (typeof actividad === 'function') actividad(600);
    }
    function poner(n, porQue) {
      if (!valido(n) || n === nivel) return false;
      var antes = nivel; nivel = n;
      if (!pedida()) sesion('focine-gama', n);
      aplicar(); avisar();
      cambioT = performance.now();
      if (antes && porQue && typeof mostrarAviso === 'function' && performance.now() - avisoT > 45000) {
        avisoT = performance.now();
        mostrarAviso(porQue === 'baja' ? 'La sala se ajustó a tu equipo para ir fluida: ahora en calidad ' + n + '.' : 'Tu equipo va holgado: la sala sube a calidad ' + n + '.',
          4500, { titulo: 'Fluidez', icono: 'info', etiqueta: 'Rendimiento' });
      }
      console.info('[Sala 3D] Calidad ' + n + (porQue ? ' (automática: ' + (motivo || (porQue === 'baja' ? 'iba lenta' : 'va holgada')) + ' · ' + Math.round(ultimoFps) + ' cps de ' + meta() + ', pantalla ' + hz + ' Hz)' : '') + (tarjetaTxt ? ' · ' + tarjetaTxt : ''));
      return true;
    }

    /* ---------- medir de verdad ----------
       Cada cuadro guarda su tiempo (sin contar el reposo, la pestaña oculta ni los tirones de carga).
       · La PANTALLA: se mide cuando la sala está quieta (en reposo no se dibuja nada, así que el ritmo
         que queda es el de la pantalla, no el de la tarjeta de video): 30, 60, 75, 120, 144 Hz… La meta
         es esa, hasta 60: un equipo limitado a 30 por el ahorro de batería no se castiga por ir a 30,
         y uno lento que apenas llega a 30 sí se ajusta (su pantalla sigue siendo de 60).
       · Cada segundo: la MEDIANA (no el promedio: un tirón suelto no la mueve) y los TIRONES
         (cuadros que tardan casi el doble de lo normal, que es lo que se siente como "se traba"). */
    var HZ = [30, 48, 50, 60, 72, 75, 90, 100, 120, 144, 165, 240];
    var reposo = [], seg = [], muestras = [], cambioT = 0, avisoT = -1e9, subidaT = -1e9, enSalaT = 0, sinSubir = false, ultimoFps = 0, ultimoTir = 0;
    var hz = 60, hzVotos = {}, hzLista = [], quietoT = 0, estableT = 0, motivo = '';
    function cuadro(dt) {
      if (!dt || document.hidden) return;
      if (dt > 250) { quietoT = performance.now(); return; }              /* una pausa larga (carga, otra ventana): no cuenta */
      var r = escena && escena.systems && escena.systems.rendimiento;
      if (r && r.topeElegido && r.topeElegido() > 0 && r.enReposo) return;   /* teléfono: quieto se dibuja lento a propósito; no sirve para medir la pantalla */
      if (r && r.enReposo) { reposo.push(dt); if (reposo.length > 400) reposo.splice(0, reposo.length - 400); return; }   /* en reposo no se dibuja: ahí se ve el ritmo real de la pantalla */
      seg.push(dt);
    }
    function mediana(a) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); var m = b.length >> 1; return b.length % 2 ? b[m] : (b[m - 1] + b[m]) / 2; }
    function medirHz() {
      if (reposo.length < 90) return;
      var b = reposo.slice(-240).sort(function (x, y) { return x - y; }), rapido = b[Math.floor(b.length * 0.1)];
      if (!rapido) return;
      var f = 1000 / rapido, cerca = HZ.reduce(function (a, h) { return Math.abs(h - f) < Math.abs(a - f) ? h : a; }, 60);
      if (Math.abs(cerca - f) / cerca > 0.12) return;                     /* no se parece a ninguna pantalla: se espera */
      /* votos de las últimas mediciones (no de toda la visita): si la pantalla cambia de ritmo —por ejemplo,
         conectas el cargador y el navegador deja de limitarla a 30— se adopta el nuevo en unos segundos */
      hzLista.push(cerca); if (hzLista.length > 6) hzLista.shift();
      hzVotos = {}; hzLista.forEach(function (h) { hzVotos[h] = (hzVotos[h] || 0) + 1; });
      var mejor = hz; Object.keys(hzVotos).forEach(function (k) { if (hzVotos[k] > (hzVotos[mejor] || 0)) mejor = +k; });
      if (mejor !== hz && hzVotos[mejor] >= 3) {
        hz = mejor;
        var r = escena && escena.systems && escena.systems.rendimiento, T = meta();
        if (r && r.data) { r.data.fpsMinimo = Math.round(T * 0.87); r.data.fpsHolgado = Math.round(T * 0.96); }   /* la resolución también se mide contra la pantalla real */
      }
    }
    function meta() {
      /* en teléfono la sala elige ir a 30 al moverte (para no calentarlo): esa es la meta, no 60.
         Antes contaba cada cuadro de 30 como tirón (marcaba 100 %) y bajaba la calidad sin necesidad */
      var r = escena && escena.systems && escena.systems.rendimiento, c = r && r.topeElegido ? r.topeElegido() : 0;
      return c > 0 ? Math.min(60, hz, c) : Math.min(60, hz);
    }
    function vigilar() {
      var ahora = performance.now(), T = meta();
      if (seg.length >= 8) {
        var med = mediana(seg), lim = 1000 / T * 1.7, tir = seg.filter(function (d) { return d > lim; }).length / seg.length;
        ultimoFps = Math.min(1000 / med, hz); ultimoTir = tir;
        muestras.push({ fps: ultimoFps, tir: tir }); if (muestras.length > 60) muestras.shift();
      }
      seg.length = 0;
      medirHz();
      pintarEstado();
      /* mientras la sala carga (o se ve la portada) no se juzga: cargar fotos siempre baja los cuadros por segundo */
      if (Museo.enPortada || !(Museo.obras || []).length) { enSalaT = 0; muestras.length = 0; return; }
      if (!enSalaT) { enSalaT = ahora; muestras.length = 0; return; }
      if (ahora - enSalaT < 15000 || ahora - quietoT < 3000) { muestras.length = 0; return; }
      /* dic. 2026: CALIDAD FIJA CON ALIVIO. Si elegiste una calidad y aun así va lenta, se conservan sus efectos pero se
         dibuja menos lejos y con un poco menos de resolución (3 escalones); cuando vuelve a ir holgada, se regresa. */
      if (pedida() && !Museo.abierto && !document.hidden && muestras.length >= 6 && ahora - cambioT >= 8000) {
        var uF = muestras.slice(-6), fF = mediana(uF.map(function (m) { return m.fps; })), tF = uF.reduce(function (a, m) { return a + m.tir; }, 0) / uF.length;
        if ((fF < T * 0.78 || tF > 0.15) && alivio < 3) {
          alivio++; cambioT = ahora; muestras.length = 0; aplicar();
          console.info('[Sala 3D] Calidad fija con alivio ' + alivio + '/3 (va a ' + Math.round(fF) + ' cps): menos distancia y resolución');
          if (alivio === 1 && typeof mostrarAviso === 'function' && ahora - avisoT > 45000) { avisoT = ahora; mostrarAviso('Para ir fluida, la sala dibuja un poco menos lejos (tu calidad elegida se conserva).', 4500, { titulo: 'Fluidez', icono: 'info', etiqueta: 'Rendimiento' }); }
        } else if (alivio > 0 && muestras.length >= 30 && ahora - cambioT > 40000 && !(S3D.Fluidez && S3D.Fluidez.caminando && S3D.Fluidez.caminando()) && muestras.slice(-30).every(function (m) { return m.fps >= T * 0.95 && m.tir < 0.03; })) {   /* se regresa solo estando quieto */
          alivio--; cambioT = ahora; muestras.length = 0; aplicar();
        }
      }
      if (pedida() || Museo.abierto || document.hidden || muestras.length < 6) return;
      if (ahora - cambioT < 10000) return;                                /* después de un cambio, se deja asentar */
      var r = escena && escena.systems && escena.systems.rendimiento, escala = r ? r.escala : 1;
      var ult = muestras.slice(-6), fpsM = mediana(ult.map(function (m) { return m.fps; })), tirM = ult.reduce(function (a, m) { return a + m.tir; }, 0) / ult.length;
      var i = ORDEN.indexOf(nivel);
      /* lenta: primero baja la resolución el motor; si ya la bajó y sigue lenta (o se traba seguido), baja la calidad.
         Muy lenta (menos de la mitad de la meta) en alta: baja dos de un jalón */
      var muy = fpsM < T * 0.5, lenta = muy || (fpsM < T * 0.8 && (escala <= 0.8 || fpsM < T * 0.65)) || tirM > 0.15;
      if (nivel !== 'baja' && lenta) {
        if (ahora - subidaT < 25000) { sinSubir = true; recuerdo({ tope: ORDEN[Math.max(0, i - 1)] }); }   /* acababa de subir y no aguantó */
        motivo = muy ? 'muy lenta' : tirM > 0.15 ? 'se trababa' : 'iba lenta';
        muestras.length = 0;
        poner(ORDEN[Math.max(0, i - (muy && i === 2 ? 2 : 1))], 'baja');
        recuerdo({ nivel: nivel, debil: debil });
        return;
      }
      /* dic. 2026: YA EN BAJA y aún lenta → «ligerísima»: menos resolución (hasta 50 %) y se recuerda para este equipo */
      if (nivel === 'baja' && lenta && !debil) {
        debil = true; motivo = 'ligerísima'; muestras.length = 0; cambioT = ahora;
        aplicar(); recuerdo({ nivel: 'baja', debil: true });
        console.info('[Sala 3D] Calidad baja ligerísima (resolución hasta 50 %): el equipo seguía lento en baja');
        return;
      }
      /* estable un minuto: se recuerda para la próxima visita */
      if (ahora - cambioT > 60000 && ahora - estableT > 60000) { estableT = ahora; recuerdo({ nivel: nivel }); }
      /* holgada: medio minuto a la meta, sin tirones y con la resolución completa → prueba subir */
      var tope = (recuerdo() || {}).tope;
      var parejo = S3D.Fluidez && S3D.Fluidez.estado ? S3D.Fluidez.estado().ritmoParejo : false;   /* a 30 parejos los cuadros se saltan a propósito: no es holgura */
      /* TELÉFONO FRESCO: en teléfono no sube sola de «media» a «alta» (se calentaba); quien quiera, la elige en el menú */
      if (!parejo && nivel !== 'alta' && !sinSubir && !(ESTA_TACTIL && nivel === 'media') && !(tope && ORDEN.indexOf(tope) <= i) && muestras.length >= 30 && escala >= 0.99 && ahora - cambioT > 30000) {
        var todas = muestras.slice(-30).every(function (m) { return m.fps >= T * 0.94 && m.tir < 0.03; });
        if (todas) { muestras.length = 0; subidaT = ahora; motivo = 'va holgada'; poner(ORDEN[i + 1], 'sube'); }
      }
    }
    document.addEventListener('visibilitychange', function () { seg.length = 0; quietoT = performance.now(); });

    /* ---------- lo que se ve: recuadro de cuadros por segundo y la línea del menú ---------- */
    var caja = null;
    function textoEstado(html) {
      var fps = Math.round(ultimoFps), auto = !pedida();
      var b = function (t) { return html ? '<b>' + t + '</b>' : t; };
      return (fps ? 'Va a ' + b(fps) + ' de ' + meta() + ' cuadros por segundo' + (ultimoTir > 0.02 ? ' (' + Math.round(ultimoTir * 100) + '% tirones)' : '') : 'Midiendo…') + ' · calidad ' + b(nivel || '…') + (auto ? ' (automática)' : ' (fija)') +
        (html && auto && nivel !== 'alta' ? '. Sube sola cuando tu equipo va holgado.' : '');
    }
    function pintarEstado() {
      var p = document.querySelector('.a11y-panel.open .a11y-fluidez-estado');
      if (p) p.innerHTML = textoEstado(true);
      if (!verFps) { if (caja) caja.hidden = true; return; }
      if (!caja) {
        caja = document.createElement('div'); caja.className = 'mm-fps'; caja.setAttribute('aria-hidden', 'true');
        document.body.appendChild(caja);
        var st = document.createElement('style');
        st.textContent = '.mm-fps { position: fixed; left: 50%; bottom: calc(env(safe-area-inset-bottom, 0px) + 12px); transform: translateX(-50%); z-index: 55; pointer-events: none;' +
          ' padding: 4px 10px; border-radius: 999px; font: 600 11.5px/1.3 var(--mm-sans, system-ui, sans-serif); background: var(--aviso-fondo, var(--mm-panel-fuerte, rgba(20,16,12,.85)));' +
          ' color: var(--aviso-tinta, var(--mm-hueso, #f4ead0)); border: 1px solid color-mix(in srgb, var(--cumple, var(--mm-ocre, #c9932f)) 50%, transparent); }' +
          ' .mm-fps b { color: var(--cumple, var(--mm-ocre, #c9932f)); } .mm-fps[hidden] { display: none; }';
        document.head.appendChild(st);
      }
      caja.hidden = false; caja.innerHTML = textoEstado(true).replace(/\. Sube.*$/, '');
    }

    /* ---------- el menú de accesibilidad ---------- */
    function usarA11y(e) {
      if (!e) return;
      var antes = JSON.stringify(quitar) + modo;
      modo = valido(e.calidad) ? e.calidad : 'auto';
      quitar.clima = !!e.quitarClima; quitar.animales = !!e.quitarAnimales; quitar.visitantes = !!e.quitarVisitantes;
      quitar.luces = !!e.quitarLuces; quitar.brillos = !!e.quitarBrillos; quitar.plantas = !!e.quitarPlantas;
      verFps = !!e.verFps;
      if (JSON.stringify(quitar) + modo === antes) { pintarEstado(); return; }
      var p = pedida();
      if (p && p !== nivel) poner(p);                                   /* elegiste una calidad fija */
      else if (!p && !nivel) poner(inicial());
      else { aplicar(); avisar(); }
      if (alivio) { alivio = 0; aplicar(); }
      if (!p) { sinSubir = false; muestras.length = 0; cambioT = performance.now(); }   /* vuelves a automática: mide desde cero */
      pintarEstado();
    }
    document.addEventListener('focine-a11y', function (ev) { if (ev && ev.detail && ev.detail.estado) usarA11y(ev.detail.estado); });
    document.addEventListener('focine-a11y-panel', function () { setTimeout(pintarEstado, 50); });

    /* BATERÍA BAJA: con menos del 20 % y sin cargar, la sala pasa sola a calidad baja (calienta menos y la batería
       dura más). Si la persona eligió una calidad en el menú, se respeta. Funciona donde el navegador lo permite
       (Chrome en Android sí; Safari en iPhone no lo informa). */
    var porBateria = false;
    function vigilarBateria() {
      if (!navigator.getBattery) return;
      navigator.getBattery().then(function (b) {
        function revisar() {
          var baja = !b.charging && b.level <= 0.2;
          if (baja && !porBateria && !pedida() && nivel !== 'baja') {
            porBateria = true; motivo = 'batería baja'; poner('baja', 'baja');
          } else if (!baja && porBateria) {
            porBateria = false;                                          /* ya cargó: la calidad automática vuelve a subir sola si va holgada */
            sinSubir = false; muestras.length = 0; cambioT = performance.now();
          }
        }
        revisar();
        b.addEventListener('levelchange', revisar); b.addEventListener('chargingchange', revisar);
      }).catch(function () {});
    }

    var G = {
      nivel: function () { return nivel || (nivel = inicial()); },
      iniciar: function (esc) {
        if (escena) return;
        escena = esc;
        try { if (esc.renderer) equipo = porEquipo(esc.renderer.getContext()); } catch (e) {}
        try { var e0 = window.FocineA11y && FocineA11y.estado && FocineA11y.estado(); if (e0) { modo = valido(e0.calidad) ? e0.calidad : 'auto'; usarA11y(e0); } } catch (e) {}
        nivel = null; poner(inicial());
        setInterval(vigilar, 1000);
        vigilarBateria();
      },
      cuadro: cuadro,
      /* con la tarjeta de video a la mano se afina (solo puede bajar) */
      afinar: function (gl) {
        equipo = porEquipo(gl);
        if (!nivel) { nivel = inicial(); return; }
        if (!pedida() && !valido(sesion('focine-gama')) && !(recuerdo() || {}).nivel && ORDEN.indexOf(equipo) < ORDEN.indexOf(nivel)) poner(equipo);
      },
      bajar: function () { if (pedida() || G.nivel() === 'baja') return false; return poner(ORDEN[ORDEN.indexOf(nivel) - 1], 'baja'); },
      alMenos: function (n) { return ORDEN.indexOf(G.nivel()) >= ORDEN.indexOf(n); },
      alCambiar: function (f) { oyentes.push(f); },
      polvo: function () { return quitar.luces ? 0 : POLVO[G.nivel()]; },
      fps: function () { return ultimoFps; },
      /* para revisar: qué midió y por qué eligió */
      info: function () { return { nivel: nivel, fps: Math.round(ultimoFps), meta: meta(), pantallaHz: hz, tirones: Math.round(ultimoTir * 100) + '%', tarjeta: tarjetaTxt, automatica: !pedida(), alivio: alivio, recuerdo: recuerdo(), sinSubir: sinSubir }; }
    };
    try { window.focineFluidez = function () { var x = G.info(); if (console.table) console.table(x); else console.log(x); return x; }; } catch (e) {}
    return G;
  })(); S3D.Gama = Gama;
});