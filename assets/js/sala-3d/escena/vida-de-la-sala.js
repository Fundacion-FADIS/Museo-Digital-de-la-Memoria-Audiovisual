/* escena/vida-de-la-sala.js
   VIDA DE LA SALA
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 3394–5699).
   Comparte con otros archivos: Vida.
   Usa de otros archivos: plantilla, datosMuseo, actividad, limpiarTexto, datosYouTube, datosDrive, esPersonaje, idObra, esVideo, numeroSala, rectRedondo, envolverTexto, esperarFuentes, mostrarAviso, texturaCanvas, crearRecursos, sinRaycast, pintarPlaca, rayoNuevo, pocoMovimiento, pausarJugador, CONFIG, FUENTES, ESTA_TACTIL, Museo, Sonido.
   Se leen siempre al día desde S3D: A11Y, MODO, RECURSOS, Progreso, MAQUETAS_GUIA, Indice, Menu, Voz, Entorno.
*/
SalaPartes.parte('escena/vida-de-la-sala', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, actividad = S3D.actividad,
      limpiarTexto = S3D.limpiarTexto, datosYouTube = S3D.datosYouTube, datosDrive = S3D.datosDrive,
      esPersonaje = S3D.esPersonaje, idObra = S3D.idObra, esVideo = S3D.esVideo, numeroSala = S3D.numeroSala,
      rectRedondo = S3D.rectRedondo, envolverTexto = S3D.envolverTexto, esperarFuentes = S3D.esperarFuentes,
      mostrarAviso = S3D.mostrarAviso, texturaCanvas = S3D.texturaCanvas, crearRecursos = S3D.crearRecursos,
      sinRaycast = S3D.sinRaycast, pintarPlaca = S3D.pintarPlaca, rayoNuevo = S3D.rayoNuevo,
      pocoMovimiento = S3D.pocoMovimiento, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo,
      Sonido = S3D.Sonido;

  /* ======================================================================
     VIDA DE LA SALA
     Nueve detalles que hacen que la sala se sienta habitada. Todo se dibuja
     aquí mismo (sin archivos ni servicios externos) y respeta el nivel de
     animaciones del menú de accesibilidad.
       1. Las lámparas se encienden cuando te acercas.
       2. El video más cercano "despierta" como un proyector.
       3. La luz cambia según la hora del día.
       4. Boleto de cine de la visita (tecla T o Menú).
       5. El título de la placa se escribe solo al apuntar.
       6. La frase del personaje, pintada en la pared (campo "cita").
       7. Los años de cada sección, pintados en el piso.
       8. Entrada de cine al pulsar "Explorar libremente".
       9. Cielo del valle en lugar del fondo negro.
     Cada uno se apaga desde CONFIG (arriba) sin tocar nada más.
     ====================================================================== */
  var Vida = (function () {
    var html = document.documentElement;
    var reduceSistema = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var escena = null, ola = Infinity;
    var rayos = null, vTmp = null, vTmp2 = null, qTmp = null;

    function nivelAnim() { return html.getAttribute('data-animaciones') || ''; }
    /* pocas o ninguna animación: nada parpadea ni se mueve solo */
    function calmada() { return pocoMovimiento() || (reduceSistema && !nivelAnim()); }
    /* las lámparas quedan siempre encendidas (sin animaciones o con contraste alto) */
    function fija() {
      return CONFIG.lamparasVivas === false || nivelAnim() === 'nada' || html.classList.contains('a11y-contraste-alto');
    }
    function limitar(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function azar(semilla) {                 // números repetibles (el cielo no cambia entre visitas)
      var s = semilla >>> 0;
      return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
    }

    /* ------------------------------------------------------------------
       3. LA HORA DEL DÍA
       ------------------------------------------------------------------ */
    var FASES = {
      amanecer: {
        nombre: 'Amanecer', cielo: ['#1f2c57', '#6f5f95', '#e79a8c', '#ffd9a6'], sol: 'rgba(255, 214, 160, 0.85)',
        sierra: ['#6a5676', '#3a3048'], suelo: '#1d1826', estrellas: 0.25, nubes: 'rgba(255, 196, 176, 0.32)',
        halo: '#ffe4cf', fuerza: 1, polvo: '#ffe0c8', apagado: 0.66, ambiente: 0.95, focos: 1, tinte: '#ffcf8a', mezcla: 0.3
      },
      dia: {
        nombre: 'Día', cielo: ['#2f6fb5', '#6fa8dc', '#bcdcf0', '#f3ead2'], sol: 'rgba(255, 246, 220, 0.5)',
        sierra: ['#7f95a8', '#4f6170'], suelo: '#2c3038', estrellas: 0, nubes: 'rgba(255, 255, 255, 0.5)',
        halo: '#fff3e0', fuerza: 0.85, polvo: '#fff0d6', apagado: 0.8, ambiente: 1.1, focos: 0.92, tinte: '#ffffff', mezcla: 0
      },
      atardecer: {
        nombre: 'Atardecer', cielo: ['#141a44', '#5b3577', '#d8583e', '#ffbf63'], sol: 'rgba(255, 190, 96, 0.95)',
        sierra: ['#5a2f4e', '#2a1830'], suelo: '#160f1c', estrellas: 0.35, nubes: 'rgba(255, 150, 110, 0.36)',
        halo: '#ffd9a8', fuerza: 1.05, polvo: '#ffd2a0', apagado: 0.6, ambiente: 0.94, focos: 1.05, tinte: '#ffb070', mezcla: 0.28
      },
      noche: {
        nombre: 'Noche', cielo: ['#03050d', '#080f2b', '#141c44', '#2b2a55'], sol: '',
        sierra: ['#151a38', '#090c1c'], suelo: '#05060d', estrellas: 1, nubes: '',
        halo: '#ffd59a', fuerza: 1.45, polvo: '#ffe2b4', apagado: 0.42, ambiente: 0.78, focos: 1.3, tinte: '#ffc27a', mezcla: 0.36
      }
    };
    var faseClave = '', fase = FASES.atardecer, polvoMat = null, cieloTex = null, ultimaHora = 0, cieloMalla = null, camPos = null, avisoLimite = 0;

    /* ---------- CLIMA, ESTACIÓN Y LUNA ----------
       El clima lo decide el módulo Entorno (clima real del valle o la temporada) y aquí solo se pinta:
       cielo gris con nubes, valle apagado y luz más fría. La estación cambia los colores del campo
       (verde de lluvias, dorado de otoño, jacarandas en primavera, ocre de secas). La luna sale con
       su fase de verdad (se calcula con la fecha, sin internet). */
    var climaV = { nubes: 0, lluvia: 0, niebla: 0 }, GRIS_NUBE = null, paletaCache = {};
    var ESTACIONES = {
      lluvias: { k: 0.6, campo: '#5f8f3a', llano: '#6f9a45', medio: '#3f6e2c', planta: '#4f7a45', arbol: '#3f6e26', cerro: '#5f7f4a', tierra: '#7a5a3a' },
      otono: { k: 0.45, campo: '#a59a45', llano: '#b9a24c', medio: '#6f7a35', planta: '#5d7d50', arbol: '#5a6a2c', cerro: '#7f8656' },
      primavera: { k: 0.5, kArbol: 0.62, campo: '#b7975a', llano: '#c4a565', medio: '#7a7040', planta: '#6a7a5a', arbol: '#8a6fc8', cerro: '#8f8a6a' },
      secas: { k: 0.5, campo: '#b89a62', llano: '#c8ab70', medio: '#86774a', planta: '#6f7a5e', arbol: '#61693a', cerro: '#998a68' }
    };
    function estacionActual() {
      var q = (window.location.search.match(/[?&]estacion=([a-z]+)/) || [])[1];
      if (q && ESTACIONES[q]) return q;
      if (CONFIG.estaciones === false) return '';
      var m = new Date().getMonth() + 1;
      return m >= 6 && m <= 9 ? 'lluvias' : m === 10 || m === 11 ? 'otono' : m === 3 || m === 4 ? 'primavera' : 'secas';
    }
    function hexHsl(hex) {
      var n = parseInt(hex.slice(1), 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255;
      var mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0, d = mx - mn;
      if (d) { s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h /= 6; }
      return [h, s, l];
    }
    function hslHex(h, s, l) {
      s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l));
      var f = function (n) { var k = (n + h * 12) % 12, a = s * Math.min(l, 1 - l), v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return ('0' + Math.round(v * 255).toString(16)).slice(-2); };
      return '#' + f(0) + f(8) + f(4);
    }
    /* el tono y la saturación se acercan al de la estación; la luz (claro u oscuro de la hora) casi no cambia */
    function virarTono(hex, hacia, k) {
      var a = hexHsl(hex), b = hexHsl(hacia), dh = b[0] - a[0];
      if (dh > 0.5) dh -= 1; if (dh < -0.5) dh += 1;
      if (Math.abs(dh) > 0.3) {                                       /* colores muy distintos (verde → morado): se mezclan, sin pasar por otros tonos */
        var n1 = parseInt(hex.slice(1), 16), n2 = parseInt(hacia.slice(1), 16), mix = function (sh) { return Math.round((n1 >> sh & 255) * (1 - k) + (n2 >> sh & 255) * k); };
        var m = hexHsl('#' + ((1 << 24) + (mix(16) << 16) + (mix(8) << 8) + mix(0)).toString(16).slice(1));
        return hslHex(m[0], Math.max(m[1], b[1] * k), a[2] + (m[2] - a[2]) * 0.3);
      }
      return hslHex((a[0] + dh * k + 1) % 1, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k * 0.3);
    }
    function apagarTono(hex, k) { var a = hexHsl(hex); return hslHex(a[0], a[1] * (1 - k), a[2] + (0.55 - a[2]) * k * 0.25); }
    function paletaValle() {
      var base = VALLE[faseClave] || VALLE.atardecer, e = estacionActual(), clave = (faseClave || 'atardecer') + ':' + e + ':' + Math.round(climaV.nubes * 4);
      if (paletaCache[clave]) return paletaCache[clave];
      var p = {}, E = ESTACIONES[e], hex = /^#[0-9a-f]{6}$/i;
      var luz = { dia: 1, amanecer: 0.6, atardecer: 0.35, noche: 0.15 }[faseClave] || 0.35;   /* de día se nota la estación; al atardecer y de noche manda el color de la hora */
      for (var k in base) p[k] = base[k];
      if (E) ['campo', 'llano', 'medio', 'planta', 'arbol', 'cerro', 'tierra'].forEach(function (q) {
        if (E[q] && hex.test(p[q] || '')) p[q] = virarTono(p[q], E[q], (q === 'arbol' && E.kArbol != null ? E.kArbol : E.k) * luz);
      });
      if (climaV.nubes > 0.3) Object.keys(p).forEach(function (q) { if (hex.test(p[q] || '')) p[q] = apagarTono(p[q], (climaV.nubes - 0.3) * 0.5); });
      return (paletaCache[clave] = p);
    }
    /* fase de la luna: 0 nueva, 0.25 cuarto creciente, 0.5 llena, 0.75 cuarto menguante */
    function faseLunar(fecha) {
      var q = (window.location.search.match(/[?&]luna=([0-9.]+)/) || [])[1];
      if (q) return Math.max(0, Math.min(0.999, +q));
      var dias = ((fecha || new Date()).getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000, f = (dias / 29.530588853) % 1;
      return f < 0 ? f + 1 : f;
    }
    function luzLunar() { return (1 - Math.cos(faseLunar() * 6.2832)) / 2; }
    /* EL SOL Y LA LUNA DE VERDAD: dónde están en el cielo del valle (19.7° N) con la hora y la fecha del equipo.
       az = rumbo desde el norte hacia el este; el = altura sobre el horizonte (radianes). El norte del modelo es -Z
       (CONFIG.norteGrados lo gira si el edificio está orientado de otro modo). Para probar: ?sol=17.5 (hora). */
    function posCielo(decl, Hh) {
      var lat = 19.7 * Math.PI / 180;
      var sinEl = Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(Hh), el = Math.asin(Math.max(-1, Math.min(1, sinEl)));
      var az = Math.atan2(-Math.cos(decl) * Math.sin(Hh), Math.sin(decl) * Math.cos(lat) - Math.cos(decl) * Math.sin(lat) * Math.cos(Hh));
      return { el: el, az: az + (+CONFIG.norteGrados || 0) * Math.PI / 180 };
    }
    function astros() {
      var d = new Date(), h = horaLocal() - 0.6;                                                   /* hora solar aproximada del valle */
      var q = (window.location.search.match(/[?&]sol=([0-9.]+)/) || [])[1]; if (q && horaPrueba == null) h = +q;
      var dia = Math.floor((d - new Date(d.getFullYear(), 0, 0)) / 86400000), lon = 2 * Math.PI * (284 + dia) / 365;
      var Hh = (h - 12) * 15 * Math.PI / 180, f = faseLunar();
      var sol = posCielo(23.44 * Math.PI / 180 * Math.sin(lon), Hh);
      /* la luna va "f" de vuelta adelante del sol: sale y se mete f × 24 h más tarde y sube o baja con su propia declinación */
      var luna = posCielo(25 * Math.PI / 180 * Math.sin(lon + f * 2 * Math.PI), Hh - f * 2 * Math.PI);
      luna.fase = f; luna.luz = (1 - Math.cos(f * 2 * Math.PI)) / 2;
      return { sol: sol, luna: luna };
    }
    /* dirección hacia un astro en el mundo (unitaria) */
    function haciaAstro(a, v) { var c = Math.cos(a.el); v = v || {}; v.x = Math.sin(a.az) * c; v.y = Math.sin(a.el); v.z = -Math.cos(a.az) * c; return v; }
    function dibujarLuna(c, x, y, r, f) {
      c.fillStyle = 'rgba(70, 78, 110, 0.35)'; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill();      /* la parte en sombra, apenas visible */
      var crece = f < 0.5, k = Math.cos(f * 6.2832);
      c.fillStyle = '#f2efe2'; c.beginPath();
      c.arc(x, y, r, -Math.PI / 2, Math.PI / 2, !crece);                                             /* el borde iluminado */
      c.ellipse(x, y, Math.max(0.001, r * Math.abs(k)), r, 0, Math.PI / 2, -Math.PI / 2, crece ? k > 0 : k <= 0);   /* la línea de sombra */
      c.closePath(); c.fill();
    }

    /* HORA DE PRUEBA (depuración con Mar): en horas (6.5 = 6:30); null = la hora real del equipo */
    var horaPrueba = null;
    function horaLocal() { if (horaPrueba != null) return horaPrueba; var d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }
    function claveDeHora() {
      if (horaPrueba != null) { var hp = horaPrueba; return hp >= 5.5 && hp < 8 ? 'amanecer' : hp >= 8 && hp < 17.5 ? 'dia' : hp >= 17.5 && hp < 20 ? 'atardecer' : 'noche'; }
      var forzada = (window.location.search.match(/[?&]hora=([a-zíá]+)/i) || [])[1];
      if (forzada) {
        forzada = forzada.toLowerCase().replace('í', 'i');
        if (FASES[forzada]) return forzada;
      }
      if (CONFIG.luzPorHora === false) return 'atardecer';
      var d = new Date(), h = d.getHours() + d.getMinutes() / 60;
      return h >= 5.5 && h < 8 ? 'amanecer' : h >= 8 && h < 17.5 ? 'dia' : h >= 17.5 && h < 20 ? 'atardecer' : 'noche';
    }
    function horaTexto() {
      if (horaPrueba != null) { var hh = Math.floor(horaPrueba), mm = Math.round((horaPrueba - hh) * 60); return hh + ':' + (mm < 10 ? '0' : '') + mm; }
      var d = new Date(), m = d.getMinutes();
      return d.getHours() + ':' + (m < 10 ? '0' : '') + m;
    }

    function ponerFase(forzar) {
      var clave = claveDeHora();
      if (clave === faseClave && !forzar) return;
      faseClave = clave; fase = FASES[clave];
      html.setAttribute('data-mm-hora', clave);
      if (polvoMat && S3D.MODO !== 'digital') polvoMat.color.set(fase.polvo);
      for (var i = 0; i < Museo.obras.length; i++) {
        var c = Museo.obras[i].components && Museo.obras[i].components['obra-cuadro'];
        if (c && c.partes) { c.partes.halo.material.color.set(fase.halo); c.aplicar(); }
      }
      pintarCielo();
      pintarPaisaje();
      if (ext.listo) { pintarSuelo(); pintarPlantas(); tenirExterior(); }
      ajustarLuces();
      actividad(400);
    }

    /* Las luces del edificio suben o bajan un poco según la hora (nunca se apagan) */
    /* LA HORA DEL VALLE EN LA LUZ: de mañana dorada, a mediodía clara, al atardecer naranja y de noche
       cálida (y las lámparas de los cuadros más visibles). Con contraste alto, un tema de color del menú
       o "Quitar adornos", la luz queda neutra: solo cambia su fuerza. */
    var TINTE = null, mezclaHora = 0;
    function ajustarLuces() {
      if (!escena || CONFIG.luzPorHora === false) return;
      if (typeof S3D.Entorno !== 'undefined' && S3D.Entorno.destellando && S3D.Entorno.destellando()) { setTimeout(ajustarLuces, 400); return; }   /* en medio de un relámpago no se toma su brillo como el de siempre */
      var neutra = html.classList.contains('a11y-contraste-alto') || html.classList.contains('a11y-sin-adornos') || /(^|\s)a11y-tema-/.test(html.className) || CONFIG.luzColorPorHora === false;
      TINTE = TINTE || new THREE.Color();
      TINTE.set(fase.tinte || '#ffffff');
      /* nublado: la luz de día se vuelve gris y fría; con sol, un poco más fuerte; de noche la luna llena alumbra un poco */
      var nub = climaV.nubes || 0, dia = faseClave !== 'noche', luna = !dia && CONFIG.lunaReal !== false ? luzLunar() * (1 - nub) : 0;
      if (nub > 0.2 && dia) { GRIS_NUBE = GRIS_NUBE || new THREE.Color('#aab4c0'); TINTE.lerp(GRIS_NUBE, Math.min(0.75, nub * 0.8)); }
      var mezcla = neutra ? 0 : Math.max(fase.mezcla || 0, nub > 0.2 && dia ? nub * 0.3 : 0) * (S3D.MODO === 'digital' ? 0.5 : 1);   /* en Digital, un tono más discreto */
      mezclaHora = mezcla;
      var porClima = dia ? (nub < 0.2 ? 1.05 : 1 - 0.12 * (nub - 0.2)) : 1 + 0.16 * luna;
      escena.object3D.traverse(function (o) {
        if (!o.isLight || o.userData.mmPropia) return;
        if (o.userData.mmBase == null || Math.abs(o.intensity - o.userData.mmPuesta) > 1e-4) o.userData.mmBase = o.intensity;
        var f = (o.isPointLight || o.isSpotLight) ? fase.focos : fase.ambiente * porClima;
        o.intensity = o.userData.mmPuesta = o.userData.mmBase * f;
        /* la luz que tiñe cada sección (sala-habitada.js) pone ella misma el tono de la hora encima del suyo (tinteHora):
           si aquí también se le pusiera, una de las dos borraba a la otra y el naranja del amanecer o del atardecer
           se perdía al cambiar algo del menú de accesibilidad */
        if (o.color && o.userData.mmTinteSeccion) { if (!o.userData.mmColor) o.userData.mmColor = o.color.clone(); }
        else if (o.color) {
          if (!o.userData.mmColor || !o.color.equals(o.userData.mmColorPuesto || o.color)) o.userData.mmColor = o.color.clone();
          o.color.copy(o.userData.mmColor).lerp(TINTE, mezcla);
          o.userData.mmColorPuesto = o.color.clone();
        }
        if (o.isHemisphereLight && o.groundColor) {
          if (!o.userData.mmSuelo) o.userData.mmSuelo = o.groundColor.clone();
          o.groundColor.copy(o.userData.mmSuelo).lerp(TINTE, mezcla * 0.5);
        }
      });
      actividad(300);
    }
    /* al cambiar el menú de accesibilidad o el modo, la luz se vuelve a calcular */
    var claveLuz = '';
    try {
      new MutationObserver(function () {
        if (!escena) return;
        var k = html.classList.contains('a11y-contraste-alto') + ':' + html.classList.contains('a11y-sin-adornos') + ':' + /(^|\s)a11y-tema-/.test(html.className) + ':' + html.getAttribute('data-mode');
        if (k !== claveLuz) { claveLuz = k; ajustarLuces(); }       /* solo cuando cambia algo que toca la luz */
      }).observe(html, { attributes: true, attributeFilter: ['class', 'data-mode'] });
    } catch (e) {}

    /* ------------------------------------------------------------------
       9. EL CIELO DEL VALLE
       ------------------------------------------------------------------ */
    function pintarCielo() {
      if (!escena || CONFIG.cielo === false) return;
      var cielo = escena.querySelector('a-sky');
      var W = ESTA_TACTIL ? 512 : 1024, H = W / 2, hz = H * 0.5;
      var cv = (cieloTex && cieloTex.image) || document.createElement('canvas');
      cv.width = W; cv.height = H;
      var c = cv.getContext('2d'), f = fase, r = azar(20260107), i, x;
      var nub = Math.max(0, Math.min(1, climaV.nubes || 0));

      var g = c.createLinearGradient(0, 0, 0, hz);
      g.addColorStop(0, f.cielo[0]); g.addColorStop(0.5, f.cielo[1]); g.addColorStop(0.84, f.cielo[2]); g.addColorStop(1, f.cielo[3]);
      c.fillStyle = g; c.fillRect(0, 0, W, hz + 1);

      /* estrellas (más arriba, más visibles) */
      if (f.estrellas) {
        var n = Math.round((ESTA_TACTIL ? 130 : 300) * f.estrellas * (1 - Math.min(1, nub * 1.1)));   /* las nubes tapan las estrellas */
        for (i = 0; i < n; i++) {
          var sx = r() * W, sy = (0.06 + Math.pow(r(), 1.3) * 0.84) * hz, sr = (0.5 + r() * 1.1) * (W / 1024);
          c.globalAlpha = (0.35 + r() * 0.65) * Math.min(1, f.estrellas + 0.25) * (1 - sy / hz * 0.7);
          c.fillStyle = r() < 0.2 ? '#ffe3b8' : '#ffffff';
          /* cerca del cenit la imagen se estira al envolver la esfera: se compensa para que sigan redondas */
          c.beginPath(); c.ellipse(sx, sy, Math.min(sr * 7, sr / Math.max(0.12, Math.sin(sy / hz * 1.5708))), sr, 0, 0, 6.2832); c.fill();
        }
        c.globalAlpha = 1;
      }
      /* luna (de noche) o resplandor del sol en el horizonte */
      var conAstros = CONFIG.astros !== false;
      if (faseClave === 'noche' && !conAstros) {
        /* la luna con su fase de esta noche (llena, creciente, menguante…); con luna nueva no se ve */
        var lx = W * 0.71, ly = hz * 0.36, lr = H * 0.028, fl = CONFIG.lunaReal === false ? 0.2 : faseLunar(), luz = (1 - Math.cos(fl * 6.2832)) / 2, velo = 1 - nub * 0.85;
        if (luz > 0.03 && velo > 0.08) {
          var gl = c.createRadialGradient(lx, ly, lr * 0.6, lx, ly, lr * (4 + 4 * luz));
          gl.addColorStop(0, 'rgba(210, 220, 255, ' + (0.4 * luz * velo).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(210, 220, 255, 0)');
          c.fillStyle = gl; c.fillRect(lx - lr * 8, ly - lr * 8, lr * 16, lr * 16);
          c.globalAlpha = velo; dibujarLuna(c, lx, ly, lr, fl); c.globalAlpha = 1;
        }
      } else if (f.sol) {
        c.globalAlpha = Math.max(0.15, 1 - nub * 0.85);
        c.save();
        c.translate(conAstros ? xCielo(haciaAstro(astros().sol)) * W : W * 0.5, hz); c.scale(2.3, 1);
        var gs = c.createRadialGradient(0, 0, 0, 0, 0, H * 0.34);
        gs.addColorStop(0, f.sol); gs.addColorStop(0.35, f.sol.replace(/[\d.]+\)$/, '0.3)')); gs.addColorStop(1, f.sol.replace(/[\d.]+\)$/, '0)'));
        c.fillStyle = gs; c.fillRect(-H * 0.34, -H * 0.34, H * 0.68, H * 0.34);
        c.restore();
        if (faseClave !== 'dia' && !conAstros) {
          c.fillStyle = '#fff1cf'; c.beginPath(); c.arc(W * 0.5, hz - H * 0.006, H * 0.02, 0, 6.2832); c.fill();
        }
        c.globalAlpha = 1;
      }
      /* nubes largas y suaves */
      if (f.nubes) {
        for (i = 0; i < 9; i++) {
          var nx = (0.06 + r() * 0.88) * W, ny = hz * (0.66 + r() * 0.26), nw = W * (0.04 + r() * 0.07), nh = H * (0.005 + r() * 0.009);
          c.save(); c.translate(nx, ny); c.scale(1, nh / nw);
          var gn = c.createRadialGradient(0, 0, 0, 0, 0, nw);
          gn.addColorStop(0, f.nubes); gn.addColorStop(1, f.nubes.replace(/[\d.]+\)$/, '0)'));
          c.fillStyle = gn; c.beginPath(); c.arc(0, 0, nw, 0, 6.2832); c.fill(); c.restore();
        }
      }
      /* cielo nublado (clima real o de temporada): un velo gris y masas de nubes que tapan sol, luna y estrellas */
      if (nub > 0.12) {
        var gris = faseClave === 'noche' ? '26, 30, 44' : faseClave === 'atardecer' ? '118, 92, 104' : faseClave === 'amanecer' ? '150, 138, 150' : '166, 174, 184';
        var gc = c.createLinearGradient(0, 0, 0, hz);
        gc.addColorStop(0, 'rgba(' + gris + ', ' + Math.min(0.92, 0.5 * nub + 0.3 * climaV.lluvia).toFixed(3) + ')');
        gc.addColorStop(1, 'rgba(' + gris + ', ' + Math.min(0.95, 0.75 * nub + 0.15 * climaV.lluvia).toFixed(3) + ')');
        c.fillStyle = gc; c.fillRect(0, 0, W, hz + 1);
        var rn = azar(4242), masas = Math.round(10 + 22 * nub), tono = faseClave === 'noche' ? '44, 50, 70' : climaV.lluvia > 0.2 ? '120, 126, 138' : '232, 234, 238';
        for (i = 0; i < masas; i++) {
          var mx2 = rn() * W, my2 = hz * (0.25 + rn() * 0.62), mw = W * (0.03 + rn() * 0.06) * (0.6 + nub), mh = mw * (0.22 + rn() * 0.18);
          c.save(); c.translate(mx2, my2); c.scale(1, mh / mw);
          var gm = c.createRadialGradient(0, 0, 0, 0, 0, mw);
          gm.addColorStop(0, 'rgba(' + tono + ', ' + (0.55 * nub).toFixed(3) + ')'); gm.addColorStop(1, 'rgba(' + tono + ', 0)');
          c.fillStyle = gm; c.beginPath(); c.arc(0, 0, mw, 0, 6.2832); c.fill(); c.restore();
        }
      }
      if (CONFIG.paisajeValle === false) {
      /* sierras: dos planos; la curva empata en los dos bordes de la imagen */
        var onda = function (u, fases, k) {
          var t = u * 6.2832;
          return (Math.sin(t * 2 + fases[0]) * 0.5 + Math.sin(t * 3 + fases[1]) * 0.3 + Math.sin(t * 7 + fases[2]) * 0.14 + Math.sin(t * 13 + fases[3]) * 0.06) * k;
        };
        var capa = function (color, base, alto, fases) {
          c.fillStyle = color; c.beginPath(); c.moveTo(0, hz + 2);
          for (x = 0; x <= W; x += 2) c.lineTo(x, hz - H * (base + alto * (0.5 + onda(x / W, fases, 0.5))));
          c.lineTo(W, hz + 2); c.closePath(); c.fill();
        };
        capa(f.sierra[0], 0.012, 0.05, [0.4, 2.1, 4.4, 1.2]);
        capa(f.sierra[1], 0.004, 0.026, [3.3, 0.6, 1.9, 5.1]);
        /* silueta de dos pirámides escalonadas sobre el valle */
        if (CONFIG.cieloSilueta !== false) {
          var piramide = function (u, ancho, alto, cuerpos) {
            var cx = u * W, a = ancho * W, h = alto * H, paso = h / cuerpos;
            c.fillStyle = f.sierra[1]; c.beginPath(); c.moveTo(cx - a / 2, hz + 1);
            for (var k = 0; k < cuerpos; k++) {
              var m = a / 2 * (1 - (k + 0.82) / (cuerpos + 0.5));
              c.lineTo(cx - a / 2 * (1 - k / (cuerpos + 0.5)) + (k ? 0 : 0), hz - paso * k);
              c.lineTo(cx - m, hz - paso * (k + 1));
            }
            for (k = cuerpos - 1; k >= 0; k--) {
              var m2 = a / 2 * (1 - (k + 0.82) / (cuerpos + 0.5));
              c.lineTo(cx + m2, hz - paso * (k + 1));
              c.lineTo(cx + a / 2 * (1 - k / (cuerpos + 0.5)), hz - paso * k);
            }
            c.closePath(); c.fill();
          };
          piramide(0.452, 0.098, 0.05, 5);
          piramide(0.563, 0.058, 0.032, 4);
        }
      }
      /* tierra */
      var gt = c.createLinearGradient(0, hz, 0, H);
      gt.addColorStop(0, CONFIG.paisajeValle === false ? f.sierra[1] : f.suelo); gt.addColorStop(0.25, f.suelo); gt.addColorStop(1, f.suelo);
      c.fillStyle = gt; c.fillRect(0, hz, W, H - hz);

      if (!cieloTex) { cieloTex = texturaCanvas(cv); cieloTex.generateMipmaps = false; cieloTex.minFilter = THREE.LinearFilter; }
      cieloTex.needsUpdate = true;
      escena.setAttribute('background', 'color', f.suelo);
      if (!cielo) return;
      var poner = function () {
        var malla = cielo.getObject3D('mesh');
        if (!malla || !malla.material) return;
        malla.material.map = cieloTex; malla.material.color.set(0xffffff);
        malla.material.fog = false; malla.material.toneMapped = false; malla.material.needsUpdate = true;
        /* el cielo es solo fondo: no tapa el panorama ni se recorta al alejarse del museo */
        malla.material.depthWrite = false; malla.material.depthTest = true; malla.renderOrder = 10; malla.frustumCulled = false;
        /* se dibuja al final y solo donde no hay nada delante: dentro de las salas casi no cuesta */
        cieloMalla = cielo.object3D;
        actividad(300);
      };
      poner();
      if (cielo.getAttribute('radius') != 1200) cielo.setAttribute('radius', 1200);      // siempre más lejos que el valle
      if (!cielo.__mmCielo) { cielo.__mmCielo = true; cielo.addEventListener('object3dset', poner); cielo.addEventListener('loaded', poner); setTimeout(poner, 1200); }
    }

    /* en qué parte (0 a 1, de izquierda a derecha) de la imagen del cielo queda un rumbo.
       Se lee de la esfera del cielo de verdad (su forma y si está volteada), no se supone. */
    var mapaCielo = null;
    function xCielo(dir) {
      var M = mapaCielo || { a0: 0, sentido: 1 };                    /* lo de a-sky de siempre: esfera volteada en x (scale -1 1 1) */
      if (!mapaCielo) {
        try {
          var cielo = escena && escena.querySelector('a-sky'), m = cielo && cielo.getObject3D('mesh'), g = m && m.geometry;
          if (g && g.attributes.uv) {
            var P = g.attributes.position, U = g.attributes.uv, sx = m.scale.x * (cielo.object3D.scale.x || 1), r0 = null, r1 = null;
            for (var i = 0; i < U.count && (!r0 || !r1); i++) {
              if (Math.abs(U.getY(i) - 0.5) > 0.02) continue;
              var ang = Math.atan2(P.getZ(i), P.getX(i) * sx);
              if (!r0 && U.getX(i) < 0.001) r0 = ang;
              if (!r1 && Math.abs(U.getX(i) - 0.25) < 0.01) r1 = ang;
            }
            if (r0 != null && r1 != null) { var dd = Math.atan2(Math.sin(r1 - r0), Math.cos(r1 - r0)); mapaCielo = { a0: r0, sentido: dd > 0 ? 1 : -1 }; }
          }
        } catch (e) {}
      }
      if (mapaCielo) M = mapaCielo;                                   /* ya leído de la esfera (si todavía no carga, se usa lo de siempre) */
      var a = Math.atan2(dir.z, dir.x) - M.a0, u = (M.sentido * a) / (2 * Math.PI);
      return u - Math.floor(u);
    }

    /* EL SOL Y LA LUNA EN EL CIELO: dos placas que siempre te miran, muy lejos (detrás del valle y la sierra).
       Se mueven con la hora del equipo; la luna con la fase de esta noche. Los muros y techos los tapan solos. */
    var ASTRO = { sol: null, luna: null, datos: null, t: 0, fl: -1, uSol: -1, V: null };
    function texAstro(pintar) { var cv = document.createElement('canvas'); cv.width = cv.height = 256; pintar(cv.getContext('2d')); var t = texturaCanvas(cv); t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; return t; }
    function crearAstros() {
      if (ASTRO.sol || !escena || CONFIG.astros === false) return;
      var placa = new THREE.PlaneGeometry(1, 1);
      var tSol = texAstro(function (c) {
        var g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.13, 'rgba(255,253,240,1)'); g.addColorStop(0.16, 'rgba(255,240,200,0.55)');
        g.addColorStop(0.35, 'rgba(255,225,170,0.16)'); g.addColorStop(1, 'rgba(255,210,150,0)');
        c.fillStyle = g; c.fillRect(0, 0, 256, 256);
      });
      var mSol = new THREE.MeshBasicMaterial({ map: tSol, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, toneMapped: false });
      ASTRO.sol = new THREE.Mesh(placa, mSol);
      var mLuna = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false });
      ASTRO.luna = new THREE.Mesh(placa, mLuna);
      [ASTRO.sol, ASTRO.luna].forEach(function (m, i) {
        m.name = i ? 'nocol-luna' : 'nocol-sol'; m.raycast = function () {}; m.renderOrder = 11; m.frustumCulled = false; m.visible = false;
        escena.object3D.add(m);
      });
      ASTRO.V = new THREE.Vector3();
      /* sus materiales se preparan ya (no la primera vez que salen la luna o el sol: eso daba un tirón) */
      try {
        var r = escena.renderer, cam = escena.camera;
        if (r && cam) { [ASTRO.sol, ASTRO.luna].forEach(function (m) { m.visible = true; }); if (r.compileAsync) r.compileAsync(ASTRO.sol.parent, cam).catch(function () {}); else r.compile(escena.object3D, cam); }
      } catch (e) {}
      [ASTRO.sol, ASTRO.luna].forEach(function (m) { m.visible = false; });
    }
    function pintarLuna(fl) {
      ASTRO.fl = fl;
      var vieja = ASTRO.luna.material.map;
      ASTRO.luna.material.map = texAstro(function (c) {
        var g = c.createRadialGradient(128, 128, 20, 128, 128, 128);
        g.addColorStop(0, 'rgba(205,218,255,0.30)'); g.addColorStop(0.45, 'rgba(205,218,255,0.07)'); g.addColorStop(1, 'rgba(205,218,255,0)');
        c.globalAlpha = 0.25 + 0.75 * (1 - Math.cos(fl * 6.2832)) / 2; c.fillStyle = g; c.fillRect(0, 0, 256, 256); c.globalAlpha = 1;
        dibujarLuna(c, 128, 128, 34, fl);
        /* unas manchas (los "mares") para que no se vea como un círculo plano */
        c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(150,150,140,0.22)';
        [[118, 116, 9], [138, 126, 7], [124, 142, 6], [142, 108, 5]].forEach(function (m) { c.beginPath(); c.arc(m[0], m[1], m[2], 0, 6.2832); c.fill(); });
      });
      ASTRO.luna.material.needsUpdate = true;
      if (vieja) vieja.dispose();
    }
    function revisarAstros(ahora) {
      if (!ASTRO.sol) crearAstros();
      if (!ASTRO.sol) return;
      ASTRO.datos = astros(); ASTRO.t = ahora;
      var A = ASTRO.datos, nub = Math.max(0, Math.min(1, climaV.nubes || 0)), velo = Math.max(0, 1 - nub * 0.95 - (climaV.lluvia || 0) * 0.5);
      var neutro = html.classList.contains('a11y-contraste-alto') || html.classList.contains('a11y-sin-adornos');
      var sol = A.sol, luna = A.luna, bajo = Math.max(0, Math.min(1, sol.el / 0.35));
      ASTRO.sol.visible = !neutro && conExterior() && sol.el > -0.04 && velo > 0.05;
      ASTRO.sol.material.opacity = velo;
      ASTRO.sol.material.color.setRGB(1, 0.62 + 0.38 * bajo, 0.35 + 0.6 * bajo);              /* naranja al salir y al meterse */
      ASTRO.sol.userData.tam = 0.13 + 0.05 * (1 - bajo);
      var fl = Math.round(luna.fase * 60) / 60;
      if (fl !== ASTRO.fl) pintarLuna(fl);
      ASTRO.luna.visible = !neutro && conExterior() && luna.el > -0.03 && luna.luz > 0.03 && velo > 0.05;
      ASTRO.luna.material.opacity = velo * (sol.el > 0.05 ? 0.4 : 1);                       /* de día la luna también sale, pálida */
      ASTRO.luna.userData.tam = 0.085;
      /* el brillo del horizonte sigue al sol: se vuelve a pintar el cielo si el sol ya se movió */
      var u = xCielo(haciaAstro(sol));
      if (ASTRO.uSol < 0) ASTRO.uSol = u;
      else if (Math.abs(u - ASTRO.uSol) > 0.012 && Math.abs(u - ASTRO.uSol) < 0.988) { ASTRO.uSol = u; pintarCielo(); }
    }
    function moverAstros(cam) {
      if (!ASTRO.sol || !ASTRO.datos || !camPos) return;
      var R = 1100, q = cam.getWorldQuaternion ? cam.getWorldQuaternion(ASTRO.q || (ASTRO.q = new THREE.Quaternion())) : null;
      [['sol', ASTRO.datos.sol], ['luna', ASTRO.datos.luna]].forEach(function (par) {
        var m = ASTRO[par[0]]; if (!m.visible) return;
        var d = haciaAstro(par[1], ASTRO.V);
        m.position.set(camPos.x + d.x * R, camPos.y + d.y * R, camPos.z + d.z * R);
        if (q) m.quaternion.copy(q);
        var t = R * m.userData.tam; m.scale.set(t, t, 1);
        m.updateMatrixWorld(true);
      });
    }

    /* ------------------------------------------------------------------
       EL TERRENO DE AFUERA
       Un suelo de tierra y milpa al mismo nivel que la pieza "piso" del
       edificio: sale por debajo del museo y llega hasta el panorama, así
       el piso de la sala y el campo se ven como un solo terreno. Sobre él
       van magueyes, nopales y pirules de verdad (con profundidad).
       ------------------------------------------------------------------ */
    var ext = { listo: false, limite: 130, cx: 0, cz: 0, pisoY: 0, R: 260, caja: null, piso: null, texTierra: null, texPiedra: null };
    var sueloTex = null, sueloMalla = null, plantasTex = null, plantasMalla = null, plantasVisibles = true;
    function conExterior() { return CONFIG.cielo !== false && CONFIG.paisajeValle !== false && CONFIG.sueloExterior !== false; }

    function medirEdificio() {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh'), j = document.getElementById('player');
      ext.pisoY = alturaSuelo();
      if (j) { ext.cx = j.object3D.position.x; ext.cz = j.object3D.position.z; }
      if (!o3) return;
      o3.updateMatrixWorld(true);
      var caja = new THREE.Box3().setFromObject(o3), nombre = String(CONFIG.nombrePiso || 'piso').toLowerCase(), cp = null;
      if (!caja.isEmpty() && caja.max.x - caja.min.x < 420 && caja.max.z - caja.min.z < 420) {
        ext.caja = caja; ext.cx = (caja.min.x + caja.max.x) / 2; ext.cz = (caja.min.z + caja.max.z) / 2;
        var medio = Math.sqrt(Math.pow(caja.max.x - caja.min.x, 2) + Math.pow(caja.max.z - caja.min.z, 2)) / 2;
        ext.limite = Math.max(90, Math.min(ext.R - 105, medio + 55));          // hasta dónde se puede caminar afuera
      }
      /* la pieza llamada "piso" marca la altura exacta del terreno */
      o3.traverse(function (n) {
        if (cp || !n.name || n.name.toLowerCase().indexOf(nombre) !== 0) return;
        var b = new THREE.Box3().setFromObject(n);
        if (!b.isEmpty()) cp = b;
      });
      if (cp) { ext.piso = cp; ext.pisoY = cp.max.y; }
      else console.info('[Sala 3D] No encontré una pieza llamada "' + nombre + '" en el edificio: el terreno de afuera se pone a la altura del suelo del visitante.');
    }

    /* Busca en el edificio un material por su nombre y devuelve una copia de su textura lista para repetirse.
       Así el terreno y las bardas de afuera usan las MISMAS texturas que el museo (no se descarga nada más). */
    function texturaDelMuseo(palabras, repetir) {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh'), hallada = null;
      if (!o3 || !palabras) return null;
      var lista = String(palabras).toLowerCase().split(',').map(function (t) { return t.trim(); }).filter(Boolean);
      o3.traverse(function (o) {
        if (hallada || !o.isMesh) return;
        (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mat) {
          if (hallada || !mat || !mat.map || !mat.map.image) return;
          var nombre = (mat.name || '').toLowerCase();
          if (lista.some(function (t) { return nombre.indexOf(t) !== -1; })) hallada = mat.map;
        });
      });
      if (!hallada) return null;
      try {
        var t = hallada.clone();
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repetir, repetir); t.offset.set(0, 0); t.rotation = 0;
        var rnd = escena && escena.renderer;
        t.anisotropy = rnd ? Math.min(ESTA_TACTIL ? 4 : 8, rnd.capabilities.getMaxAnisotropy()) : 4;
        t.needsUpdate = true;
        /* color promedio de la imagen: sirve para llevarla al tono de cada hora */
        var cv = document.createElement('canvas'); cv.width = cv.height = 4;
        var cx = cv.getContext('2d'); cx.drawImage(hallada.image, 0, 0, 4, 4);
        var px = cx.getImageData(0, 0, 4, 4).data, r = 0, g = 0, b = 0;
        for (var i = 0; i < 64; i += 4) { r += px[i]; g += px[i + 1]; b += px[i + 2]; }
        t.userData.medio = new THREE.Color().setRGB(r / 16 / 255, g / 16 / 255, b / 16 / 255, THREE.SRGBColorSpace);
        return t;
      } catch (e) { return null; }
    }
    /* Tiñe un material para que su textura quede, en promedio, del color pedido */
    function tenir(mat, color, fuerza) {
      if (!mat || !mat.map || !mat.map.userData.medio) return;
      var m = mat.map.userData.medio, o = new THREE.Color(color), f = fuerza || 1;
      mat.color.setRGB(Math.min(4, o.r / Math.max(0.02, m.r)) * f, Math.min(4, o.g / Math.max(0.02, m.g)) * f, Math.min(4, o.b / Math.max(0.02, m.b)) * f);
    }
    /* La tierra de afuera: el grano es la textura del museo y encima van piedritas, grietas y matas de pasto seco.
       Es una loseta que se repite sin que se note la unión. */
    function texturaTerreno(repetir) {
      var imT = imgValle('tierra');
      var origen = imT ? { image: imT, dispose: function () {} } : texturaDelMuseo(CONFIG.texturaTierra || 'rammedearth, earth, tierra, adobe, suelo', 1);   /* la tierra del valle primero */
      if (!origen) return null;
      try {
        var T = ESTA_TACTIL ? 256 : 512, k = T / 512, cv = document.createElement('canvas'); cv.width = cv.height = T;
        var c = cv.getContext('2d'), r = azar(1950), i, img = origen.image;
        c.drawImage(img, 0, 0, T / 2, T / 2); c.drawImage(img, T / 2, 0, T / 2, T / 2); c.drawImage(img, 0, T / 2, T / 2, T / 2); c.drawImage(img, T / 2, T / 2, T / 2, T / 2);
        origen.dispose();
        c.setTransform(k, 0, 0, k, 0, 0);
        var repetido = function (x, y, margen, pintar) {       // lo que toca un borde se dibuja también del otro lado
          for (var ox = -1; ox <= 1; ox++) for (var oy = -1; oy <= 1; oy++) {
            var px = x + ox * 512, py = y + oy * 512;
            if (px > -margen && px < 512 + margen && py > -margen && py < 512 + margen) pintar(px, py);
          }
        };
        for (i = 0; i < 46; i++) (function (x, y, rad, claro, a) {                    // manchas de humedad y polvo
          repetido(x, y, rad, function (px, py) {
            var g = c.createRadialGradient(px, py, 0, px, py, rad);
            g.addColorStop(0, claro ? 'rgba(255, 244, 220, ' + a + ')' : 'rgba(40, 26, 14, ' + a + ')'); g.addColorStop(1, 'rgba(0, 0, 0, 0)');
            c.fillStyle = g; c.fillRect(px - rad, py - rad, rad * 2, rad * 2);
          });
        })(r() * 512, r() * 512, 26 + r() * 70, r() < 0.45, 0.1 + r() * 0.13);
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (i = 0; i < 14; i++) (function (x, y, a) {                                 // grietas de tierra seca
          var tramos = [], n = 3 + Math.floor(r() * 4);
          for (var q = 0; q < n; q++) { a += (r() - 0.5) * 1.3; tramos.push([Math.cos(a) * (10 + r() * 18), Math.sin(a) * (10 + r() * 18)]); }
          repetido(x, y, 120, function (px, py) {
            c.strokeStyle = 'rgba(38, 24, 12, 0.26)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(px, py);
            tramos.forEach(function (t) { px += t[0]; py += t[1]; c.lineTo(px, py); }); c.stroke();
          });
        })(r() * 512, r() * 512, r() * 6.28);
        for (i = 0; i < 420; i++) (function (x, y, rx, ry, giro, tono) {               // piedritas con su sombra
          repetido(x, y, 10, function (px, py) {
            c.fillStyle = 'rgba(20, 12, 6, 0.3)'; c.beginPath(); c.ellipse(px + 1, py + 1.4, rx, ry, giro, 0, 6.2832); c.fill();
            c.fillStyle = tono; c.beginPath(); c.ellipse(px, py, rx, ry, giro, 0, 6.2832); c.fill();
          });
        })(r() * 512, r() * 512, 0.9 + r() * r() * 3.2, 0.8 + r() * r() * 2.2, r() * 3.14, ['rgba(214, 204, 188, 0.85)', 'rgba(150, 140, 126, 0.85)', 'rgba(92, 82, 72, 0.85)', 'rgba(236, 226, 206, 0.8)'][Math.floor(r() * 4)]);
        for (i = 0; i < 170; i++) (function (x, y, largo, hojas, base, tono) {          // matas de pasto seco
          var trazos = [];
          for (var q = 0; q < hojas; q++) trazos.push([base + (q / (hojas - 1) - 0.5) * 1.9 + (r() - 0.5) * 0.3, largo * (0.6 + r() * 0.4)]);
          repetido(x, y, 26, function (px, py) {
            c.strokeStyle = tono; c.lineWidth = 0.9;
            trazos.forEach(function (t) { c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.sin(t[0]) * t[1] * 0.4, py - Math.cos(t[0]) * t[1] * 0.7, px + Math.sin(t[0]) * t[1], py - Math.cos(t[0]) * t[1]); c.stroke(); });
          });
        })(r() * 512, r() * 512, 4 + r() * 6, 4 + Math.floor(r() * 4), r() * 6.28, r() < 0.6 ? 'rgba(222, 206, 150, 0.5)' : 'rgba(126, 128, 86, 0.5)');
        var t = texturaCanvas(cv);
        t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repetir, repetir);
        var rnd = escena && escena.renderer;
        t.anisotropy = rnd ? Math.min(ESTA_TACTIL ? 4 : 8, rnd.capabilities.getMaxAnisotropy()) : 4;
        var ch = document.createElement('canvas'); ch.width = ch.height = 4;
        var cx = ch.getContext('2d'); cx.drawImage(cv, 0, 0, 4, 4);
        var px = cx.getImageData(0, 0, 4, 4).data, R = 0, G = 0, B = 0;
        for (i = 0; i < 64; i += 4) { R += px[i]; G += px[i + 1]; B += px[i + 2]; }
        t.userData.medio = new THREE.Color().setRGB(R / 16 / 255, G / 16 / 255, B / 16 / 255, THREE.SRGBColorSpace);
        return t;
      } catch (e) { console.warn('[Sala 3D] No se pudo preparar la textura de tierra:', e); return null; }
    }
    function rgba(hex, a) {
      var n = parseInt(hex.slice(1), 16);
      return 'rgba(' + (n >> 16 & 255) + ', ' + (n >> 8 & 255) + ', ' + (n & 255) + ', ' + a + ')';
    }
    var baseMalla = null, bardasMalla = null, plantas3d = false;
    /* dic. 2026: SUELO MÁS NATURAL. La tierra se veía de un solo naranja saturado de cerca hasta el horizonte y con un
       corte contra el panorama. En el mismo material (unas operaciones por píxel, sin texturas ni piezas nuevas):
         · menos saturación (la textura del museo teñida quedaba muy encendida)
         · variación grande de tono, como un terreno de verdad (dos escalas de "ruido" según el lugar)
         · manchas de pasto seco o verde según la estación
         · neblina de distancia: a lo lejos se funde con el color del horizonte del panorama (sin corte) */
    var U_SUELO = { uBruma: { value: new THREE.Color('#b4b29a') }, uPasto: { value: new THREE.Vector3(0.94, 1.0, 0.82) },
      uSat: { value: 0.7 }, uCerca: { value: 30 }, uLejos: { value: 240 }, uNiebla: { value: 0.82 } };
    function sueloNatural(mat) {
      if (!mat || CONFIG.sueloNatural === false) return mat;
      mat.onBeforeCompile = function (sh) {
        Object.keys(U_SUELO).forEach(function (k) { sh.uniforms[k] = U_SUELO[k]; });
        sh.vertexShader = 'varying vec3 vMundoS;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vMundoS = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = ['varying vec3 vMundoS;', 'uniform vec3 uBruma, uPasto;', 'uniform float uSat, uCerca, uLejos, uNiebla;',
          'float hashS(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
          'float ruidoS(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
          '  return mix(mix(hashS(i), hashS(i + vec2(1.0, 0.0)), f.x), mix(hashS(i + vec2(0.0, 1.0)), hashS(i + vec2(1.0, 1.0)), f.x), f.y); }'
        ].join('\n') + '\n' + sh.fragmentShader.replace('#include <map_fragment>', ['#include <map_fragment>',
          '  {',
          '    vec2 w = vMundoS.xz;',
          '    float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));',
          '    diffuseColor.rgb = mix(vec3(lum), diffuseColor.rgb, uSat);',                          /* menos encendido */
          '    float n = ruidoS(w * 0.017) * 0.6 + ruidoS(w * 0.071) * 0.4;',
          '    diffuseColor.rgb *= 0.86 + 0.26 * n;',                                                 /* terreno que no es parejo */
          '    float pasto = smoothstep(0.52, 0.82, ruidoS(w * 0.012 + 17.3));',
          '    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uPasto, pasto * 0.55);',    /* manchas de pasto */
          '    float d = distance(w, cameraPosition.xz);',
          '    diffuseColor.rgb = mix(diffuseColor.rgb, uBruma, smoothstep(uCerca, uLejos, d) * uNiebla);',   /* aire del valle */
          '  }'].join('\n'));
      };
      mat.customProgramCacheKey = function () { return 'suelo-natural-1'; };
      mat.needsUpdate = true;
      return mat;
    }
    /* el color del aire a lo lejos = el del horizonte del panorama; el pasto, según la estación */
    function ponerBruma(p) {
      try {
        var a = new THREE.Color(p.llano || '#b4b29a'), b = new THREE.Color(p.lejos || '#a3b8cb');
        U_SUELO.uBruma.value.copy(a.lerp(b, 0.45));
        var e = estacionActual();
        U_SUELO.uPasto.value.set.apply(U_SUELO.uPasto.value, e === 'lluvias' ? [0.78, 1.04, 0.7] : e === 'otono' ? [0.95, 1.0, 0.76] : [1.02, 0.98, 0.84]);
        U_SUELO.uLejos.value = Math.max(120, ext.R * 0.92); U_SUELO.uCerca.value = Math.min(40, ext.R * 0.12);
        U_SUELO.uNiebla.value = faseClave === 'noche' ? 0.6 : 0.82;
      } catch (e2) {}
    }
    function tenirExterior() {
      var p = paletaValle();
      ponerBruma(p);
      if (baseMalla) tenir(baseMalla.material, p.tierra, 1);
      if (bardasMalla) tenir(bardasMalla.material, p.barda, 1);
      if (plantas3d && plantasMalla) plantasMalla.material.color.set(TINTE_PLANTAS[faseClave] || '#ffffff');
    }

    function pintarSuelo() {
      if (!conExterior()) return;
      var T = ESTA_TACTIL ? 512 : 1024, Rd = ext.R + 6, esc = T / (Rd * 2);       // píxeles por metro
      var cv = (sueloTex && sueloTex.image) || document.createElement('canvas');
      cv.width = cv.height = T;
      var c = cv.getContext('2d'), p = paletaValle(), r = azar(1905), i, n;
      var m = T / 2;
      var g = c.createRadialGradient(m, m, 0, m, m, m);
      c.clearRect(0, 0, T, T);
      if (ext.texTierra) {
        /* cerca del museo se ve la textura de tierra del propio edificio; a lo lejos se funde con el color del llano */
        g.addColorStop(0, rgba(p.tierra, 0)); g.addColorStop(0.2, rgba(p.tierra, 0)); g.addColorStop(0.42, rgba(p.campo, 0.35));
        g.addColorStop(0.7, rgba(p.campo, 0.78)); g.addColorStop(0.92, rgba(p.llano, 0.97)); g.addColorStop(1, p.llano);
      } else {
        g.addColorStop(0, p.tierra); g.addColorStop(0.2, p.tierra); g.addColorStop(0.5, p.campo); g.addColorStop(1, p.llano);
      }
      c.fillStyle = g; c.fillRect(0, 0, T, T);
      /* manchas de tierra y pasto seco */
      for (i = 0; i < 260; i++) {
        var a = r() * 6.2832, d = Math.sqrt(r()) * m, rr = (3 + r() * 14) * esc;
        c.globalAlpha = 0.05 + r() * 0.07; c.fillStyle = r() < 0.5 ? p.frente : p.llano;
        c.beginPath(); c.ellipse(m + Math.cos(a) * d, m + Math.sin(a) * d, rr * (1 + r()), rr * 0.6, r() * 3.14, 0, 6.2832); c.fill();
      }
      /* milpas: grupos de surcos */
      c.strokeStyle = p.frente; c.lineWidth = Math.max(0.6, esc * 0.5);
      for (i = 0; i < 22; i++) {
        var a2 = r() * 6.2832, d2 = (58 + r() * (ext.R - 80)) * esc, largo = (34 + r() * 60) * esc, surcos = 9 + Math.floor(r() * 12), paso = 2.6 * esc;
        c.save(); c.translate(m + Math.cos(a2) * d2, m + Math.sin(a2) * d2); c.rotate(r() * 3.1416);
        c.globalAlpha = 0.07 + r() * 0.07;
        c.beginPath();
        for (n = 0; n < surcos; n++) { c.moveTo(-largo / 2, (n - surcos / 2) * paso); c.lineTo(largo / 2, (n - surcos / 2) * paso); }
        c.stroke(); c.restore();
      }
      /* un camino de tierra que sale del edificio y se pierde en el valle */
      c.globalAlpha = 0.34; c.strokeStyle = p.camino; c.lineCap = 'round';
      for (i = 0; i < 2; i++) {
        var a3 = 0.9 + i * 3.3, x1 = m + Math.cos(a3) * 20 * esc, y1 = m + Math.sin(a3) * 20 * esc;
        c.lineWidth = 5 * esc;
        c.beginPath(); c.moveTo(x1, y1);
        c.bezierCurveTo(m + Math.cos(a3 + 0.5) * 90 * esc, m + Math.sin(a3 + 0.5) * 90 * esc, m + Math.cos(a3 - 0.3) * 170 * esc, m + Math.sin(a3 - 0.3) * 170 * esc, m + Math.cos(a3 + 0.15) * m, m + Math.sin(a3 + 0.15) * m);
        c.stroke();
      }
      c.globalAlpha = 1;
      /* sombra suave alrededor del edificio: lo asienta en el terreno */
      var hu = ext.piso || ext.caja;
      if (hu) {
        var sx = m + (hu.min.x - ext.cx) * esc, sy = m + (hu.min.z - ext.cz) * esc, sw = (hu.max.x - hu.min.x) * esc, sh = (hu.max.z - hu.min.z) * esc;
        c.save(); c.shadowColor = 'rgba(0, 0, 0, 0.3)'; c.shadowBlur = 12 * esc; c.fillStyle = ext.texTierra ? 'rgba(0, 0, 0, 0.1)' : p.tierra;
        c.fillRect(sx, sy, sw, sh); c.restore();
      }
      if (!sueloTex) {
        sueloTex = texturaCanvas(cv);
        var rnd = escena && escena.renderer;
        sueloTex.anisotropy = rnd ? Math.min(ESTA_TACTIL ? 4 : 8, rnd.capabilities.getMaxAnisotropy()) : 4;    // se ve muy de canto: sin esto se emborrona
      }
      sueloTex.needsUpdate = true;
    }

    /* --- plantas del valle (se usan en el panorama pintado y en las de verdad) --- */
    function plMaguey(c, r, px, py, s, color, quiote, brillo) {
      c.fillStyle = color; c.strokeStyle = color;
      var nervios = [];
      for (var n = 0; n < 9; n++) {
        var ang = (-78 + n * 19.5 + (r() - 0.5) * 9) * Math.PI / 180, largo = s * (0.62 + r() * 0.38) * (1 - Math.abs(n - 4) * 0.045);
        var tx = px + Math.sin(ang) * largo, ty = py - Math.cos(ang) * largo * 0.92, g = s * 0.11;
        c.beginPath(); c.moveTo(px - g, py); c.quadraticCurveTo(px + Math.sin(ang) * largo * 0.45 - g, py - Math.cos(ang) * largo * 0.6, tx, ty);
        c.quadraticCurveTo(px + Math.sin(ang) * largo * 0.45 + g, py - Math.cos(ang) * largo * 0.5, px + g, py); c.closePath(); c.fill();
        nervios.push([px + Math.sin(ang) * largo * 0.45, py - Math.cos(ang) * largo * 0.56, tx, ty]);
      }
      if (brillo) {                         // una línea de luz por penca: deja de verse plano
        c.save(); c.strokeStyle = brillo; c.globalAlpha = 0.55; c.lineWidth = Math.max(0.8, s * 0.035); c.lineCap = 'round';
        nervios.forEach(function (q) { c.beginPath(); c.moveTo(px, py - s * 0.06); c.quadraticCurveTo(q[0], q[1], q[2], q[3]); c.stroke(); });
        c.restore(); c.strokeStyle = color;
      }
      if (quiote) {                         // el quiote: la flor alta del maguey
        c.lineWidth = Math.max(0.7, s * 0.06);
        c.beginPath(); c.moveTo(px, py - s * 0.5); c.lineTo(px + s * 0.08, py - s * 2.5); c.stroke();
        for (var m = 0; m < 5; m++) {
          var qy = py - s * (1.75 + m * 0.17), lado = m % 2 ? 1 : -1, ql = s * (0.34 - m * 0.045);
          c.beginPath(); c.moveTo(px + s * 0.06, qy); c.lineTo(px + s * 0.06 + lado * ql, qy - s * 0.07); c.stroke();
          c.beginPath(); c.ellipse(px + s * 0.06 + lado * ql, qy - s * 0.1, s * 0.1, s * 0.055, 0, 0, 6.2832); c.fill();
        }
      }
    }
    function plNopal(c, px, py, s, color, brillo) {
      c.fillStyle = color;
      var pencas = [[0, -0.42, 0.26, 0.42, 0], [-0.3, -1, 0.2, 0.32, -0.5], [0.28, -1.05, 0.2, 0.34, 0.45], [0.02, -1.25, 0.17, 0.28, 0.05], [-0.5, -1.5, 0.14, 0.22, -0.7], [0.5, -1.62, 0.14, 0.22, 0.6]];
      for (var n = 0; n < pencas.length; n++) { var q = pencas[n]; c.beginPath(); c.ellipse(px + q[0] * s, py + q[1] * s, q[2] * s, q[3] * s, q[4], 0, 6.2832); c.fill(); }
      if (brillo) {
        c.save(); c.fillStyle = brillo; c.globalAlpha = 0.4;
        for (n = 0; n < pencas.length; n++) { q = pencas[n]; c.beginPath(); c.ellipse(px + (q[0] - 0.05) * s, py + (q[1] - 0.05) * s, q[2] * s * 0.62, q[3] * s * 0.66, q[4], 0, 6.2832); c.fill(); }
        c.restore();
      }
    }
    function plPirul(c, r, px, py, s, color, brillo) {
      c.fillStyle = color; c.fillRect(px - s * 0.07, py - s * 0.55, s * 0.14, s * 0.55);
      for (var n = 0; n < 5; n++) { c.beginPath(); c.ellipse(px + (r() - 0.5) * s * 0.7, py - s * (0.55 + r() * 0.4), s * (0.3 + r() * 0.16), s * (0.22 + r() * 0.1), 0, 0, 6.2832); c.fill(); }
      if (brillo) {
        c.save(); c.fillStyle = brillo; c.globalAlpha = 0.3;
        for (var k = 0; k < 9; k++) { c.beginPath(); c.ellipse(px + (r() - 0.56) * s * 0.9, py - s * (0.72 + r() * 0.42), s * (0.1 + r() * 0.1), s * (0.06 + r() * 0.05), 0, 0, 6.2832); c.fill(); }
        c.restore();
      }
    }

    /* Cuatro recortes en una sola imagen: maguey, maguey con quiote, nopal y pirul */
    var CELDA = { w: 128, h: 192 };
    function pintarPlantas() {
      if (!conExterior() || CONFIG.vegetacion === false || CONFIG.plantas3d !== false) return;      // con plantas 3D no hace falta esta imagen
      var k = ESTA_TACTIL ? 1 : 2, cv = (plantasTex && plantasTex.image) || document.createElement('canvas');
      cv.width = CELDA.w * 4 * k; cv.height = CELDA.h * k;
      var c = cv.getContext('2d'), p = paletaValle(), r = azar(88);
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, CELDA.w * 4, CELDA.h);
      c.lineCap = 'round';
      var base = CELDA.h - 3;
      var celda = function (n, pintar) {            // cada recorte se queda dentro de su casilla
        c.save(); c.beginPath(); c.rect(n * CELDA.w + 2, 0, CELDA.w - 4, CELDA.h); c.clip(); pintar(n * CELDA.w + CELDA.w / 2); c.restore();
      };
      celda(0, function (x) { plMaguey(c, r, x, base, 56, p.planta, false, p.brillo); });
      celda(1, function (x) { plMaguey(c, r, x - 4, base, 50, p.planta, true, p.brillo); });
      celda(2, function (x) { plNopal(c, x, base, 56, p.planta, p.brillo); });
      celda(3, function (x) { plPirul(c, r, x, base, 72, p.arbol, p.brillo); c.fillStyle = p.frente; c.fillRect(x - 4, base - 40, 8, 40); });
      /* la parte baja, un poco más oscura: da volumen */
      c.globalCompositeOperation = 'source-atop';
      var g = c.createLinearGradient(0, CELDA.h * 0.45, 0, CELDA.h);
      g.addColorStop(0, 'rgba(0, 0, 0, 0)'); g.addColorStop(1, 'rgba(0, 0, 0, 0.3)');
      c.fillStyle = g; c.fillRect(0, 0, CELDA.w * 4, CELDA.h);
      c.globalCompositeOperation = 'source-over';
      if (!plantasTex) { plantasTex = texturaCanvas(cv); plantasTex.anisotropy = 4; }
      plantasTex.needsUpdate = true;
    }

    /* Coloca terreno, plantas y panorama cuando el edificio ya está armado */
    function armarExterior() {
      if (!escena || !ext.listo) return;
      if (paisajeTex && !imgPaisaje.tierra && CONFIG.paisajeConTextura !== false) { try { pintarPaisaje(); } catch (e) {} }   /* ya hay edificio: el panorama toma sus texturas */
      var y = ext.pisoY - 0.05, R = ext.R;
      if (paisajeTex && paisajeMalla === null && CONFIG.cielo !== false && CONFIG.paisajeValle !== false) {
        var PW = 2048, PH = 256, PHZ = 170, alto = 6.2832 * R * PH / PW, metro = alto / PH;
        paisajeMalla = sinRaycast(new THREE.Mesh(new THREE.CylinderGeometry(R, R, alto, 72, 1, true), new THREE.MeshBasicMaterial({
          map: paisajeTex, transparent: true, side: THREE.BackSide, depthWrite: false, fog: false, toneMapped: false
        })));
        /* la orilla del llano pintado toca el terreno; el horizonte queda a la altura de los ojos */
        var filaSuelo = conExterior() ? PHZ + 4 : PHZ + (document.getElementById('player') ? (document.getElementById('player').object3D.position.y - ext.pisoY) / metro : 4);
        paisajeMalla.position.set(ext.cx, y - alto / 2 + filaSuelo * metro, ext.cz);
        paisajeMalla.renderOrder = -1;
        paisajeMalla.matrixAutoUpdate = false; paisajeMalla.updateMatrix();
        escena.object3D.add(paisajeMalla);
      }
      if (!conExterior()) return;
      if (ext.texTierra && !baseMalla) {
        /* capa de abajo: la tierra, con la textura del museo repetida */
        baseMalla = sinRaycast(new THREE.Mesh(new THREE.CircleGeometry(R + 6, 64), sueloNatural(new THREE.MeshBasicMaterial({ map: ext.texTierra, fog: false, toneMapped: false,
          polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 }))));        /* empujada hacia atrás: nunca se asoma sobre el piso */
        baseMalla.rotation.x = -Math.PI / 2;
        baseMalla.position.set(ext.cx, y - 0.04, ext.cz);
        baseMalla.matrixAutoUpdate = false; baseMalla.updateMatrix();
        escena.object3D.add(baseMalla);
      }
      if (sueloTex && !sueloMalla) {
        sueloMalla = sinRaycast(new THREE.Mesh(new THREE.CircleGeometry(R + 6, 64), sueloNatural(new THREE.MeshBasicMaterial(Object.assign({ map: sueloTex, fog: false, toneMapped: false },
          ext.texTierra ? { transparent: true, depthWrite: false } : {})))));
        sueloMalla.rotation.x = -Math.PI / 2;
        sueloMalla.position.set(ext.cx, y, ext.cz);        /* siempre 5 cm por debajo del piso del museo */
        sueloMalla.matrixAutoUpdate = false; sueloMalla.updateMatrix();
        escena.object3D.add(sueloMalla);
      }
      armarBardas(y);
      tenirExterior();
      if (ext.sinPlantas) { actividad(300); return; }
      if (!plantasMalla && CONFIG.vegetacion !== false && CONFIG.plantas3d !== false) {
        plantasMalla = armarPlantas3D(y);
        plantas3d = true;
        escena.object3D.add(plantasMalla); plantasMalla.visible = plantasVisibles;
        tenirExterior();
      }
      if (plantasTex && !plantasMalla && CONFIG.vegetacion !== false) {
        var r = azar(1990), pos = [], uv = [], col = [], idx = [], nv = 0;
        /* tipo: [celda, ancho en metros] — el museo está hecho a escala grande, las plantas también */
        var TIPOS = [[0, 7.5], [1, 9.5], [2, 6], [3, 21]];
        var libre = function (x, z) {
          var b = ext.caja; if (!b) return true;
          return x < b.min.x - 9 || x > b.max.x + 9 || z < b.min.z - 9 || z > b.max.z + 9;
        };
        var planta = function (x, z, tipo, escala) {
          if (!libre(x, z)) return;
          var t = TIPOS[tipo], w = t[1] * escala, h = w * CELDA.h / CELDA.w, u0 = t[0] / 4, u1 = u0 + 0.25;
          var d = Math.sqrt((x - ext.cx) * (x - ext.cx) + (z - ext.cz) * (z - ext.cz)), tono = 0.74 + 0.26 * Math.min(1, d / 190);
          if (r() < 0.5) { var cambio = u0; u0 = u1; u1 = cambio; }      // la mitad, en espejo: no se ven repetidas
          pos.push(x, y, z, x, y, z, x, y + h, z, x, y + h, z);
          uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
          for (var e = 0; e < 4; e++) col.push(tono, tono, tono);
          idx.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4;
          sembradas.push(x, z, w / 2);
        };
        var total = ESTA_TACTIL ? 90 : 170, i, n;
        for (i = 0; i < total; i++) {
          var a1 = r() * 6.2832, d1 = 30 + Math.pow(r(), 0.75) * (R - 55), suerte = r();
          planta(ext.cx + Math.cos(a1) * d1, ext.cz + Math.sin(a1) * d1, suerte < 0.6 ? 0 : suerte < 0.72 ? 1 : suerte < 0.93 ? 2 : 3, 0.75 + r() * 0.5);
        }
        /* hileras de magueyes: los linderos de las parcelas (junto a las bardas de piedra) */
        var linderos = trazarLinderos();
        linderos.forEach(function (l) {
          var pasos = Math.floor(l.largo / 9);
          for (n = 0; n < pasos; n++) planta(l.x + l.dx * (n * 9 + 4) - l.dz * 3.4, l.z + l.dz * (n * 9 + 4) + l.dx * 3.4, 0, 0.7 + r() * 0.25);
        });
        var geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
        geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
        geo.setIndex(idx);
        plantasMalla = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
          map: plantasTex, alphaTest: 0.45, side: THREE.DoubleSide, vertexColors: true, fog: false, toneMapped: false
        })));
        plantasMalla.frustumCulled = false;
        plantasMalla.matrixAutoUpdate = false; plantasMalla.updateMatrix();
        escena.object3D.add(plantasMalla); plantasMalla.visible = plantasVisibles;
        var jug = document.getElementById('player');
        mirarPlantas(jug ? jug.object3D.position.x : ext.cx, jug ? jug.object3D.position.z : ext.cz, true);
      }
      actividad(500);
    }
    /* ------------------------------------------------------------------
       VEGETACIÓN EN 3D
       Magueyes, nopales y pirules con volumen de verdad, hechos de pocas
       caras (estilo "low poly") para que combinen con el museo sin pesar:
       todas las plantas son UNA sola pieza que se dibuja de un golpe, sin
       texturas y sin luces (la luz y la sombra van pintadas en cada cara).
       ------------------------------------------------------------------ */
    var TINTE_PLANTAS = { amanecer: '#8f7a96', dia: '#ffffff', atardecer: '#7a4460', noche: '#232a4e' };
    var texPlantas = null;
    /* dic. 2026: TEXTURAS DEL VALLE (assets/images/texturas-valle/): corteza de pirul, penca de maguey, nopal, follaje y
       tierra, hechas para el paisaje (las del edificio son de muros y pisos: el tronco salía con tablas de madera).
       Se piden al empezar (unos 250 KB en total) y tienen prioridad; si alguna no llega, se usa la del modelo. */
    var DIR_VALLE = 'assets/images/texturas-valle/', MEDIOS_VALLE = {"corteza": [0.3992, 0.3392, 0.2872], "maguey": [0.4302, 0.5694, 0.5127], "nopal": [0.3707, 0.5338, 0.2562], "follaje": [0.2502, 0.339, 0.163], "tierra": [0.6365, 0.5295, 0.4059]};
    var imgsValle = {};
    if (CONFIG.texturasValle !== false) Object.keys(MEDIOS_VALLE).forEach(function (k) {
      var arch = { corteza: 'corteza-pirul', maguey: 'penca-maguey', nopal: 'nopal', follaje: 'follaje-pirul', tierra: 'tierra-valle' }[k];
      var im = new Image(); im.decoding = 'async'; im.src = DIR_VALLE + arch + '.webp'; imgsValle[k] = im;
    });
    function imgValle(k) { var im = imgsValle[k]; return im && im.complete && im.naturalWidth > 0 ? im : null; }
    function texturaValle(k) {
      var im = imgValle(k); if (!im) return null;
      var t = new THREE.Texture(im); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
      var rnd = escena && escena.renderer; t.anisotropy = rnd ? Math.min(ESTA_TACTIL ? 4 : 8, rnd.capabilities.getMaxAnisotropy()) : 4;
      t.needsUpdate = true;
      var m = MEDIOS_VALLE[k]; t.userData.medio = new THREE.Color().setRGB(m[0], m[1], m[2], THREE.SRGBColorSpace);
      return t;
    }
    /* Material de las plantas: el color de cada cara (con su luz y la estación) por el DETALLE de la textura del museo,
       proyectada desde los tres ejes (no hace falta desdoblar nada) y escogida por la parte: penca, nopal, tronco u hoja.
       Una sola muestra de textura por eje y píxel: casi no cuesta. */
    function materialPlantas(TX) {
      var mat = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false });
      if (CONFIG.plantasConTextura === false || !TX || !(TX.maguey || TX.nopal || TX.corteza || TX.follaje)) return mat;
      var vacia = TX.maguey || TX.nopal || TX.corteza || TX.follaje;
      var medio = function (t) { var m = t && t.userData.medio; return m ? new THREE.Vector3(Math.max(0.04, m.r), Math.max(0.04, m.g), Math.max(0.04, m.b)) : new THREE.Vector3(1, 1, 1); };
      var U = {
        tMag: { value: TX.maguey || vacia }, tNop: { value: TX.nopal || TX.maguey || vacia }, tCor: { value: TX.corteza || vacia }, tFol: { value: TX.follaje || vacia },
        mMag: { value: medio(TX.maguey || vacia) }, mNop: { value: medio(TX.nopal || TX.maguey || vacia) }, mCor: { value: medio(TX.corteza || vacia) }, mFol: { value: medio(TX.follaje || vacia) },
        hay: { value: new THREE.Vector4(TX.maguey ? 1 : 0, (TX.nopal || TX.maguey) ? 1 : 0, TX.corteza ? 1 : 0, TX.follaje ? 1 : 0) }
      };
      mat.onBeforeCompile = function (sh) {
        Object.keys(U).forEach(function (k) { sh.uniforms[k] = U[k]; });
        sh.vertexShader = 'attribute float aTipo;\nvarying float vTipo;\nvarying vec3 vMundoP;\n' +
          sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vTipo = aTipo; vMundoP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
        sh.fragmentShader = ['varying float vTipo;', 'varying vec3 vMundoP;', 'uniform sampler2D tMag, tNop, tCor, tFol;', 'uniform vec3 mMag, mNop, mCor, mFol;', 'uniform vec4 hay;',
          'vec3 tri(sampler2D t, vec3 p, vec3 w, float e) { return texture2D(t, p.zy * e).rgb * w.x + texture2D(t, p.xz * e).rgb * w.y + texture2D(t, p.xy * e).rgb * w.z; }'
        ].join('\n') + '\n' + sh.fragmentShader.replace('#include <color_fragment>', ['#include <color_fragment>',
          '  {',
          '    vec3 nn = normalize(cross(dFdx(vMundoP), dFdy(vMundoP))); vec3 w = pow(abs(nn), vec3(4.0)); w /= (w.x + w.y + w.z + 1e-4);',
          '    float tp = floor(vTipo + 0.5); vec3 det = vec3(1.0);',
          '    if (tp < 0.5 && hay.x > 0.5) det = tri(tMag, vMundoP, w, 0.42) / mMag;',          /* penca de maguey: la textura a lo largo */
          '    else if (tp < 1.5 && hay.y > 0.5) det = tri(tNop, vMundoP, w, 0.55) / mNop;',
          '    else if (tp < 2.5 && hay.z > 0.5) det = tri(tCor, vMundoP, w, 0.35) / mCor;',
          '    else if (tp < 3.5 && hay.w > 0.5) det = tri(tFol, vMundoP, w, 0.22) / mFol;',
          '    diffuseColor.rgb *= clamp(det, vec3(0.45), vec3(1.7));',
          '  }'].join('\n'));
      };
      mat.extensions = { derivatives: true };
      mat.customProgramCacheKey = function () { return 'plantas-textura-1'; };
      return mat;
    }
    /* LAS PLANTAS NO SE ATRAVIESAN: cada maguey, nopal y tronco de pirul cercano lleva un cuerpo invisible (un prisma de
       8 lados) en el MISMO sistema de colisiones que te detiene ante muros y vitrinas. Solo las que están donde
       puedes caminar; se procesan de a poco (el sistema reparte el trabajo por cuadro). */
    var cuerpoPlantas = null;
    function registrarChoques(lista, y) {
      try {
        if (CONFIG.plantasChocan === false || !lista.length || !escena || !escena.systems) return;
        var S = escena.systems.colisiones; if (!S || !S.crearCuerpo) return;
        if (cuerpoPlantas != null) { try { S.quitarCuerpo(cuerpoPlantas); } catch (e) {} cuerpoPlantas = null; }
        var pos = [], LADOS = 8, lim = (ext.limite || 130) + 12;
        lista.forEach(function (q) {
          if (Math.hypot(q.x - ext.cx, q.z - ext.cz) > lim) return;               /* fuera de donde se camina: no hace falta */
          var y0 = y - 0.5, y1 = y + Math.max(2.2, q.alto);
          for (var i = 0; i < LADOS; i++) {
            var a0 = i * 6.2832 / LADOS, a1 = (i + 1) * 6.2832 / LADOS;
            var x0 = q.x + Math.cos(a0) * q.r, z0 = q.z + Math.sin(a0) * q.r, x1 = q.x + Math.cos(a1) * q.r, z1 = q.z + Math.sin(a1) * q.r;
            pos.push(x0, y0, z0, x1, y0, z1, x1, y1, z1, x0, y0, z0, x1, y1, z1, x0, y1, z0);
          }
        });
        if (!pos.length) return;
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        var m = new THREE.Mesh(g); m.updateMatrixWorld(true);
        cuerpoPlantas = S.crearCuerpo(escena, { noMapa: true });            /* chocan, pero no salen en los mapas */
        S.encolar(cuerpoPlantas, m, y - 1, y + 40);
        if (S3D.DEPURAR) console.info('[Sala 3D] Plantas que no se atraviesan: ' + (pos.length / 18 / LADOS) + ' cuerpos');
      } catch (e) { if (S3D.DEPURAR) console.warn('[Sala 3D] choques de plantas', e); }
    }
    function armarPlantas3D(y) {
      var r = azar(1990), P = [], C = [], T = [], SOL = [0.47, 0.81, 0.34], tipoAct = 0, choques = [];
      var color = function (hex) { var k = new THREE.Color(hex); return [k.r, k.g, k.b]; };
      /* dic. 2026: LAS TEXTURAS DE TU EDIFICIO. Cada parte busca en el modelo de la sala una textura que le quede
         (maguey/agave, nopal, corteza/madera, follaje/hiedra/pasto). Su color promedio acerca el tono de la planta
         al de esa textura y el material dibuja encima su detalle (ver materialPlantas). Sin textura: como antes. */
      var TX = texPlantas = texPlantas || {
        maguey: texturaValle('maguey') || texturaDelMuseo('maguey, agave, nopal, pasto, hiedra', 1),
        nopal: texturaValle('nopal') || texturaDelMuseo('nopal, maguey, agave, pasto, hiedra', 1),
        corteza: texturaValle('corteza') || texturaDelMuseo('corteza, madera_int, madera, nogal, wood, oak, vigas', 1),
        follaje: texturaValle('follaje') || texturaDelMuseo('follaje, hojas, hiedra, bugambilia, planta_colgante, pasto', 1)
      };
      var haciaTex = function (col, tex, k) {
        if (!tex || !tex.userData.medio) return col;
        var m = tex.userData.medio, l0 = 0.3 * col[0] + 0.59 * col[1] + 0.11 * col[2], l1 = 0.3 * m.r + 0.59 * m.g + 0.11 * m.b || 0.01, e = l0 / l1;
        return [col[0] + (m.r * e - col[0]) * k, col[1] + (m.g * e - col[1]) * k, col[2] + (m.b * e - col[2]) * k];   /* su tono, con la luz de la planta */
      };
      var VERDE_MAGUEY = color('#6f9a86'), VERDE_MAGUEY2 = color('#86ad92'), VERDE_NOPAL = color('#6f9c5c'), VERDE_NOPAL2 = color('#8bb26a');
      var TUNA = color('#b8455c'), TRONCO = color('#6a5340'), HOJA = color('#6d8f3c'), HOJA2 = color('#86a44a'), QUIOTE = color('#8f9a66'), FLOR = color('#cdc56a');
      /* la estación: verde intenso en lluvias, follaje seco en secas y jacarandas moradas en primavera */
      var EST = estacionActual();
      if (EST === 'lluvias') { HOJA = color('#4f8a32'); HOJA2 = color('#69a043'); VERDE_NOPAL = color('#5f9a4c'); VERDE_NOPAL2 = color('#7fb25e'); }
      else if (EST === 'secas') { HOJA = color('#6f8240'); HOJA2 = color('#86924e'); }
      else if (EST === 'otono') { HOJA = color('#6a8a38'); HOJA2 = color('#8f9c42'); }
      var JACA = color('#8a6fc8'), JACA2 = color('#a88fe0');
      VERDE_MAGUEY = haciaTex(VERDE_MAGUEY, TX.maguey, 0.8); VERDE_MAGUEY2 = haciaTex(VERDE_MAGUEY2, TX.maguey, 0.8);
      VERDE_NOPAL = haciaTex(VERDE_NOPAL, TX.nopal, 0.7); VERDE_NOPAL2 = haciaTex(VERDE_NOPAL2, TX.nopal, 0.7);
      TRONCO = haciaTex(TRONCO, TX.corteza, 0.85);
      if (EST !== 'primavera') { HOJA = haciaTex(HOJA, TX.follaje, 0.45); HOJA2 = haciaTex(HOJA2, TX.follaje, 0.45); }
      var esJacaranda = function (x, z) { if (EST !== 'primavera') return false; var h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453; return h - Math.floor(h) < 0.45; };
      /* Una cara. "centro" (si se da) orienta la cara hacia afuera del cuerpo; sin él la cara es una hoja que se ve por los dos lados.
         y0/alto oscurecen un poco la parte baja de la planta (sombra propia). */
      var cara = function (a, b, c, col, centro, y0, alto) {
        var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1, d;
        nx /= l; ny /= l; nz /= l;
        if (centro) {
          if (nx * ((a[0] + b[0] + c[0]) / 3 - centro[0]) + ny * ((a[1] + b[1] + c[1]) / 3 - centro[1]) + nz * ((a[2] + b[2] + c[2]) / 3 - centro[2]) < 0) { nx = -nx; ny = -ny; nz = -nz; }
          d = Math.max(0, nx * SOL[0] + ny * SOL[1] + nz * SOL[2]);
        } else {
          if (ny < 0) { nx = -nx; ny = -ny; nz = -nz; }
          d = Math.abs(nx * SOL[0] + ny * SOL[1] + nz * SOL[2]);
        }
        var luz = 0.5 + 0.55 * d, pts = [a, b, c];
        for (var i = 0; i < 3; i++) {
          var q = pts[i], ao = alto ? 0.66 + 0.34 * Math.min(1, Math.max(0, (q[1] - y0) / alto)) : 1, k = luz * ao;
          P.push(q[0], q[1], q[2]); C.push(col[0] * k, col[1] * k, col[2] * k); T.push(col === TUNA || col === FLOR || col === JACA || col === JACA2 ? 4 : tipoAct);
        }
      };

      /* --- maguey: roseta de pencas dobladas en "V", con punta --- */
      var maguey = function (x, z, s, lejos, quiote) {
        tipoAct = 0;
        var n = lejos ? 8 : 12, i, t, giro = r() * 6.28, alto = s * 0.95;
        for (i = 0; i < n; i++) {
          var dentro = i % 3 === 2, a = giro + i * 6.2832 / n + (r() - 0.5) * 0.25;
          var elev = dentro ? 1.05 + r() * 0.25 : 0.42 + r() * 0.3, largo = s * (dentro ? 0.78 : 1) * (0.85 + r() * 0.3);
          var dx = Math.cos(a), dz = Math.sin(a), ch = Math.cos(elev) * largo, sv = Math.sin(elev) * largo, caida = largo * (dentro ? 0.1 : 0.26);
          var w0 = s * 0.15, tramos = lejos ? 2 : 3, previo = null, col = dentro ? VERDE_MAGUEY2 : VERDE_MAGUEY;
          for (var j = 0; j <= tramos; j++) {
            t = j / tramos;
            var cx = x + dx * (s * 0.08 + ch * t), cy = y + s * 0.05 + sv * t - caida * t * t, cz = z + dz * (s * 0.08 + ch * t), w = w0 * (1 - Math.pow(t, 1.6)) * (j === 0 ? 0.8 : 1);
            var sec = [[cx - dz * w, cy + w * 0.45, cz + dx * w], [cx, cy, cz], [cx + dz * w, cy + w * 0.45, cz - dx * w]];
            if (previo) {
              if (j === tramos) { cara(previo[0], previo[1], sec[1], col, null, y, alto); cara(previo[1], previo[2], sec[1], col, null, y, alto); }
              else if (lejos) { cara(previo[0], previo[2], sec[2], col, null, y, alto); cara(previo[0], sec[2], sec[0], col, null, y, alto); }
              else {
                cara(previo[0], previo[1], sec[1], col, null, y, alto); cara(previo[0], sec[1], sec[0], col, null, y, alto);
                cara(previo[1], previo[2], sec[2], col, null, y, alto); cara(previo[1], sec[2], sec[1], col, null, y, alto);
              }
            }
            previo = sec;
          }
        }
        if (quiote) {                         // el quiote: tallo alto con racimos de flor
          tipoAct = 2;
          var h = s * 3.4, g = s * 0.07, ix = (r() - 0.5) * s * 0.3, iz = (r() - 0.5) * s * 0.3, base = [x, y + s * 0.3, z], punta = [x + ix, y + h, z + iz], c0 = [x, y + h / 2, z];
          for (i = 0; i < 4; i++) {
            var a0 = i * 1.5708, a1 = a0 + 1.5708;
            cara([base[0] + Math.cos(a0) * g, base[1], base[2] + Math.sin(a0) * g], [base[0] + Math.cos(a1) * g, base[1], base[2] + Math.sin(a1) * g], punta, QUIOTE, c0);
          }
          for (i = 0; i < 6; i++) {
            var f = 0.56 + i * 0.075, ar = i * 2.4 + giro, br = s * (0.62 - i * 0.07), hy = y + h * f;
            var bx = x + ix * f, bz = z + iz * f, ex = bx + Math.cos(ar) * br, ez = bz + Math.sin(ar) * br, ey = hy + s * 0.16, rr = s * (0.2 - i * 0.015);
            cara([bx, hy - g, bz], [bx, hy + g, bz], [ex, ey, ez], QUIOTE, null);
            var cen = [ex, ey, ez];                                   // racimo: un rombo de 8 caras
            var ejes = [[rr, 0, 0], [0, 0, rr], [-rr, 0, 0], [0, 0, -rr]], arriba = [ex, ey + rr * 0.6, ez], abajo = [ex, ey - rr * 0.45, ez];
            for (var e = 0; e < 4; e++) {
              var p1 = [ex + ejes[e][0], ey, ez + ejes[e][2]], p2 = [ex + ejes[(e + 1) % 4][0], ey, ez + ejes[(e + 1) % 4][2]];
              cara(p1, p2, arriba, FLOR, cen); if (!lejos) cara(p1, p2, abajo, FLOR, cen);
            }
          }
        }
      };

      /* --- nopal: pencas ovaladas y gruesas, unas sobre otras, con tunas --- */
      var nopal = function (x, z, s, lejos) {
        tipoAct = 1;
        var lados = lejos ? 6 : 8, alto = s * 2.4;
        var penca = function (bx, by, bz, rx, ry, rumbo, ladeo, col) {
          /* plano de la penca: "u" a lo ancho, "v" hacia arriba (ladeada), "g" es el grueso */
          var ux = Math.cos(rumbo), uz = Math.sin(rumbo), vx = ux * Math.sin(ladeo), vy = Math.cos(ladeo), vz = uz * Math.sin(ladeo);
          var gx = -uz, gz = ux, gr = rx * 0.4, cx = bx + vx * ry, cy = by + vy * ry, cz = bz + vz * ry, cen = [cx, cy, cz];
          var frente = [cx + gx * gr, cy, cz + gz * gr], atras = [cx - gx * gr, cy, cz - gz * gr], borde = [];
          for (var i = 0; i < lados; i++) { var a = i * 6.2832 / lados, co = Math.cos(a) * rx, si = Math.sin(a) * ry; borde.push([cx + ux * co + vx * si, cy + vy * si, cz + uz * co + vz * si]); }
          for (i = 0; i < lados; i++) {
            var mat = 0.9 + r() * 0.2, c2 = [col[0] * mat, col[1] * mat, col[2] * mat];          // cada cara, un tono apenas distinto
            cara(borde[i], borde[(i + 1) % lados], frente, c2, cen, y, alto); cara(borde[i], borde[(i + 1) % lados], atras, c2, cen, y, alto);
          }
          return { tope: [cx + vx * ry * 0.92, cy + vy * ry * 0.92, cz + vz * ry * 0.92], lado: function (k) { var a = 1.5708 + k; return [cx + ux * Math.cos(a) * rx * 0.9 + vx * Math.sin(a) * ry * 0.9, cy + vy * Math.sin(a) * ry * 0.9, cz + uz * Math.cos(a) * rx * 0.9 + vz * Math.sin(a) * ry * 0.9]; }, rx: rx, ry: ry, rumbo: rumbo };
        };
        var tuna = function (p, t) {
          var cen = [p[0], p[1] + t, p[2]], ej = [[t * 0.7, 0, 0], [0, 0, t * 0.7], [-t * 0.7, 0, 0], [0, 0, -t * 0.7]], arr = [p[0], p[1] + t * 2, p[2]];
          for (var e = 0; e < 4; e++) cara([cen[0] + ej[e][0], cen[1], cen[2] + ej[e][2]], [cen[0] + ej[(e + 1) % 4][0], cen[1], cen[2] + ej[(e + 1) % 4][2]], arr, TUNA, cen);
          for (e = 0; e < 4; e++) cara([cen[0] + ej[e][0], cen[1], cen[2] + ej[e][2]], [cen[0] + ej[(e + 1) % 4][0], cen[1], cen[2] + ej[(e + 1) % 4][2]], p, TUNA, cen);
        };
        var rumbo = r() * 6.28, tronco = penca(x, y - s * 0.05, z, s * 0.34, s * 0.52, rumbo, (r() - 0.5) * 0.2, VERDE_NOPAL), nivel = [tronco], sig, i, k;
        for (var piso = 0; piso < (lejos ? 1 : 2); piso++) {
          sig = [];
          for (i = 0; i < nivel.length; i++) {
            var hijos = piso === 0 ? 2 + (r() < 0.5 ? 1 : 0) : (r() < 0.75 ? 1 + (r() < 0.4 ? 1 : 0) : 0);
            for (k = 0; k < hijos; k++) {
              var desvio = (k - (hijos - 1) / 2) * 0.95 + (r() - 0.5) * 0.3, pb = nivel[i].lado(desvio), esc = 0.68 + r() * 0.2;
              var h = penca(pb[0], pb[1] - nivel[i].ry * 0.1, pb[2], nivel[i].rx * esc, nivel[i].ry * esc, nivel[i].rumbo + (r() - 0.5) * 1.5, -desvio * 0.55, piso ? VERDE_NOPAL2 : VERDE_NOPAL);
              sig.push(h);
              if (!lejos && r() < 0.45) tuna(h.tope, s * 0.075);
            }
          }
          nivel = sig;
        }
      };

      /* --- pirul: tronco torcido y copa de varias masas de follaje que cuelgan --- */
      var ICO = (function () {
        var t = 1.618, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]];
        var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
        return { v: v.map(function (p) { var l = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]); return [p[0] / l, p[1] / l, p[2] / l]; }), f: f };
      })();
      var masa = function (cx, cy, cz, rx, ry, rz, col, y0, alto) {
        var pts = ICO.v.map(function (p) { var j = 0.82 + r() * 0.36; return [cx + p[0] * rx * j, cy + p[1] * ry * j, cz + p[2] * rz * j]; }), cen = [cx, cy, cz];
        for (var i = 0; i < 20; i++) cara(pts[ICO.f[i][0]], pts[ICO.f[i][1]], pts[ICO.f[i][2]], col, cen, y0, alto);
      };
      var pirul = function (x, z, s, lejos) {
        tipoAct = 2;
        var lados = lejos ? 4 : 6, h = s * 0.5, rx = s * 0.055, inclina = [(r() - 0.5) * s * 0.16, (r() - 0.5) * s * 0.16], i, j, anillos = [];
        for (j = 0; j <= 2; j++) {
          var t = j / 2, rad = rx * (1 - t * 0.45), ox = x + inclina[0] * t * t, oz = z + inclina[1] * t * t, an = [];
          for (i = 0; i < lados; i++) an.push([ox + Math.cos(i * 6.2832 / lados) * rad, y + h * t, oz + Math.sin(i * 6.2832 / lados) * rad]);
          anillos.push({ p: an, c: [ox, y + h * t, oz] });
        }
        for (j = 0; j < 2; j++) for (i = 0; i < lados; i++) {
          var a = anillos[j].p[i], b = anillos[j].p[(i + 1) % lados], c2 = anillos[j + 1].p[(i + 1) % lados], d = anillos[j + 1].p[i], cen = anillos[j].c;
          cara(a, b, c2, TRONCO, [cen[0], (a[1] + d[1]) / 2, cen[2]]); cara(a, c2, d, TRONCO, [cen[0], (a[1] + d[1]) / 2, cen[2]]);
        }
        tipoAct = 3;
        choques.push({ x: x, z: z, r: Math.max(0.9, s * 0.075), alto: s * 0.5 });   /* el tronco se toca; la copa queda arriba */
        var tx = x + inclina[0], tz = z + inclina[1], copa = y + h, n = lejos ? 3 : 6, jac = esJacaranda(x, z);
        masa(tx, copa + s * 0.2, tz, s * 0.3, s * 0.24, s * 0.3, jac ? JACA2 : HOJA2, copa - s * 0.15, s * 0.6);
        for (i = 0; i < n; i++) {
          var ang = i * 6.2832 / n + r() * 0.6, dist = s * (0.22 + r() * 0.12);
          masa(tx + Math.cos(ang) * dist, copa + s * (0.02 + r() * 0.12), tz + Math.sin(ang) * dist, s * (0.2 + r() * 0.07), s * (0.22 + r() * 0.08), s * (0.2 + r() * 0.07), r() < 0.5 ? (jac ? JACA : HOJA) : (jac ? JACA2 : HOJA2), copa - s * 0.15, s * 0.6);
        }
      };

      var libre = function (x, z) {
        var b = ext.caja; if (!b) return true;
        return x < b.min.x - 9 || x > b.max.x + 9 || z < b.min.z - 9 || z > b.max.z + 9;
      };
      var planta = function (x, z, tipo, escala) {
        if (!libre(x, z)) return;
        var d = Math.sqrt((x - ext.cx) * (x - ext.cx) + (z - ext.cz) * (z - ext.cz)), lejos = ESTA_TACTIL ? d > 95 : d > 150;
        if (tipo === 0) { maguey(x, z, 3.3 * escala, lejos, false); choques.push({ x: x, z: z, r: 3.3 * escala * 0.62, alto: 3.3 * escala }); }
        else if (tipo === 1) { maguey(x, z, 3.1 * escala, lejos, true); choques.push({ x: x, z: z, r: 3.1 * escala * 0.62, alto: 3.1 * escala }); }
        else if (tipo === 2) { nopal(x, z, 2.3 * escala, lejos); choques.push({ x: x, z: z, r: 2.3 * escala * 0.5, alto: 2.3 * escala * 2 }); }
        else pirul(x, z, 17 * escala, lejos);
      };
      var total = ESTA_TACTIL ? 95 : 170, i, n;
      for (i = 0; i < total; i++) {
        var a1 = r() * 6.2832, d1 = 30 + Math.pow(r(), 0.75) * (ext.R - 55), suerte = r();
        planta(ext.cx + Math.cos(a1) * d1, ext.cz + Math.sin(a1) * d1, suerte < 0.58 ? 0 : suerte < 0.7 ? 1 : suerte < 0.91 ? 2 : 3, 0.75 + r() * 0.5);
      }
      /* hileras de magueyes: los linderos de las parcelas (junto a las bardas de piedra) */
      trazarLinderos().forEach(function (l) {
        var pasos = Math.floor(l.largo / 9);
        for (n = 0; n < pasos; n++) planta(l.x + l.dx * (n * 9 + 4) - l.dz * 4.2, l.z + l.dz * (n * 9 + 4) + l.dx * 4.2, 0, 0.7 + r() * 0.25);
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
      geo.setAttribute('aTipo', new THREE.Float32BufferAttribute(T, 1));
      geo.computeBoundingSphere();
      var malla = sinRaycast(new THREE.Mesh(geo, materialPlantas(TX)));
      malla.matrixAutoUpdate = false; malla.updateMatrix();
      malla.userData.caras = P.length / 9;
      registrarChoques(choques, y);
      return malla;
    }

    /* Linderos de las parcelas: por ahí van las bardas de piedra y las hileras de magueyes */
    var linderosHechos = null;
    function trazarLinderos() {
      if (linderosHechos) return linderosHechos;
      var r = azar(1921), lista = [], b = ext.caja;
      var libre = function (x, z) { return !b || x < b.min.x - 14 || x > b.max.x + 14 || z < b.min.z - 14 || z > b.max.z + 14; };
      var agregar = function (x, z, rumbo, largo) {
        var dx = Math.cos(rumbo), dz = Math.sin(rumbo);
        for (var t = 0; t <= largo; t += 6) if (!libre(x + dx * t, z + dz * t)) return null;
        var l = { x: x, z: z, dx: dx, dz: dz, largo: largo }; lista.push(l); return l;
      };
      for (var i = 0; i < 9; i++) {
        var a = (i + r() * 0.8) * 0.7, d = 48 + r() * 125, rumbo = a + 1.5708 + (r() - 0.5) * 0.6, largo = 42 + r() * 55;
        var l = agregar(ext.cx + Math.cos(a) * d, ext.cz + Math.sin(a) * d, rumbo, largo);
        if (l && r() < 0.45) agregar(l.x + l.dx * largo, l.z + l.dz * largo, rumbo + 1.5708, 22 + r() * 34);     // esquina de parcela
      }
      linderosHechos = lista;
      return lista;
    }
    /* Bardas bajas de piedra (tecorrales) con la misma piedra de los muros del museo */
    function armarBardas(y) {
      if (bardasMalla || !ext.texPiedra || CONFIG.bardasDePiedra === false) return;
      var pos = [], uv = [], col = [], idx = [], nv = 0, ALTO = 1.9, GRUESO = 1.1, LOSA = 4.5;
      var cara = function (p, anchoU, altoV, tono) {            // p: 4 esquinas en orden; UV en metros para que la piedra no se estire
        for (var k = 0; k < 4; k++) { pos.push(p[k][0], p[k][1], p[k][2]); col.push(tono, tono, tono); }
        uv.push(0, 0, anchoU / LOSA, 0, anchoU / LOSA, altoV / LOSA, 0, altoV / LOSA);
        idx.push(nv, nv + 1, nv + 2, nv, nv + 2, nv + 3); nv += 4;
      };
      trazarLinderos().forEach(function (l) {
        var nx = -l.dz * GRUESO / 2, nz = l.dx * GRUESO / 2, x0 = l.x, z0 = l.z, x1 = l.x + l.dx * l.largo, z1 = l.z + l.dz * l.largo, t = y + ALTO;
        var A = [x0 - nx, z0 - nz], B = [x1 - nx, z1 - nz], C = [x1 + nx, z1 + nz], D = [x0 + nx, z0 + nz];
        cara([[A[0], y, A[1]], [B[0], y, B[1]], [B[0], t, B[1]], [A[0], t, A[1]]], l.largo, ALTO, 0.78);
        cara([[C[0], y, C[1]], [D[0], y, D[1]], [D[0], t, D[1]], [C[0], t, C[1]]], l.largo, ALTO, 0.6);
        cara([[A[0], t, A[1]], [B[0], t, B[1]], [C[0], t, C[1]], [D[0], t, D[1]]], l.largo, GRUESO, 1.08);
        cara([[D[0], y, D[1]], [A[0], y, A[1]], [A[0], t, A[1]], [D[0], t, D[1]]], GRUESO, ALTO, 0.68);
        cara([[B[0], y, B[1]], [C[0], y, C[1]], [C[0], t, C[1]], [B[0], t, B[1]]], GRUESO, ALTO, 0.68);
      });
      if (!nv) return;
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      bardasMalla = sinRaycast(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: ext.texPiedra, vertexColors: true, side: THREE.DoubleSide, fog: false, toneMapped: false })));
      bardasMalla.matrixAutoUpdate = false; bardasMalla.updateMatrix();
      escena.object3D.add(bardasMalla);
    }
    /* Cada planta es un recorte plano que siempre da la cara al visitante (se reacomodan al caminar) */
    var sembradas = [], miraX = 1e9, miraZ = 1e9;
    function mirarPlantas(px, pz, forzar) {
      if (!plantasMalla || plantas3d) return;
      if (!forzar && Math.abs(px - miraX) + Math.abs(pz - miraZ) < 2.5) return;
      miraX = px; miraZ = pz;
      var at = plantasMalla.geometry.attributes.position, a = at.array;
      for (var i = 0, n = sembradas.length / 3; i < n; i++) {
        var x = sembradas[i * 3], z = sembradas[i * 3 + 1], m = sembradas[i * 3 + 2];
        var dx = px - x, dz = pz - z, l = Math.sqrt(dx * dx + dz * dz) || 1, ox = -dz / l * m, oz = dx / l * m, o = i * 12;
        a[o] = x - ox; a[o + 2] = z - oz; a[o + 3] = x + ox; a[o + 5] = z + oz;
        a[o + 6] = x + ox; a[o + 8] = z + oz; a[o + 9] = x - ox; a[o + 11] = z - oz;
      }
      at.needsUpdate = true;
    }
    /* ------------------------------------------------------------------
       EDIFICIO MÁS LIGERO
       En teléfono las texturas del museo se reducen a la mitad de lado (4 veces menos
       memoria de video) y se quitan los mapas de brillo/sombra fina, que en pantalla
       chica casi no se notan. Si un equipo va muy justo (la sala ya bajó la resolución
       al mínimo), también se quita el relieve de los materiales, una sola vez.
       ------------------------------------------------------------------ */
    var aligerado = 0;                  // 0 = original · 1 = ligero · 2 = mínimo
    function aligerarModelo(nivel) {
      if (CONFIG.modeloLigero === false || nivel <= aligerado) return;
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return;
      aligerado = nivel;
      var lado = +CONFIG.texturaEdificioTelefono || 512, mats = new Set(), fuentes = new Map(), quitadas = [], enUso = new Set();
      o3.traverse(function (o) { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (x) { if (x) mats.add(x); }); });
      mats.forEach(function (mat) {
        var cambio = false;
        if ((ESTA_TACTIL || nivel >= 2) && !mat.metalness && (mat.aoMap || mat.roughnessMap || mat.metalnessMap)) {      // los metales conservan sus mapas (los necesitan)
          quitadas.push(mat.aoMap, mat.roughnessMap, mat.metalnessMap);
          mat.aoMap = mat.roughnessMap = mat.metalnessMap = null; mat.roughness = Math.min(mat.roughness, 0.9); cambio = true;
        }
        if (nivel >= 2 && mat.normalMap) { quitadas.push(mat.normalMap); mat.normalMap = null; cambio = true; }
        if (cambio) mat.needsUpdate = true;
        ['map', 'normalMap', 'aoMap', 'roughnessMap', 'metalnessMap', 'emissiveMap'].forEach(function (k) {
          var t = mat[k];
          if (t && t.isTexture) enUso.add(t);
          if (t && t.isTexture && t.source && t.image) { if (!fuentes.has(t.source)) fuentes.set(t.source, []); if (fuentes.get(t.source).indexOf(t) < 0) fuentes.get(t.source).push(t); }
        });
      });
      /* lo que ya no usa ningún material se borra de la tarjeta de video */
      quitadas.forEach(function (t) { if (t && t.isTexture && !enUso.has(t)) { t.dispose(); enUso.add(t); } });
      if (!ESTA_TACTIL && nivel < 2) lado = +CONFIG.texturaEdificioPC || 1024;
      fuentes.forEach(function (texturas, fuente) {
        var img = fuente.data, w = img && (img.width || 0), h = img && (img.height || 0);
        if (!w || !h || Math.max(w, h) <= lado) return;
        try {
          var k = lado / Math.max(w, h), cv = document.createElement('canvas');
          cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
          cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
          texturas.forEach(function (t) { t.dispose(); });           // suelta la versión grande de la tarjeta de video
          fuente.data = cv; fuente.needsUpdate = true;
          texturas.forEach(function (t) { t.needsUpdate = true; });
          if (img.close) img.close();
        } catch (e) {}
      });
      actividad(600);
    }

    /* El exterior se arma por partes, con una pausa entre cada una: así no hay un tirón al entrar */
    function prepararExterior() {
      var pasos = [
        function () { aligerarModelo(1); medirEdificio(); },
        function () { if (CONFIG.texturasDelMuseo !== false) ext.texTierra = texturaTerreno((ext.R + 6) * 2 / 7); },     // la loseta de tierra se repite cada 7 m
        function () { if (CONFIG.texturasDelMuseo !== false) ext.texPiedra = texturaDelMuseo(CONFIG.texturaPiedra || 'stonebricks, stone, rock, piedra', 1); },
        function () { ext.listo = true; pintarSuelo(); pintarPlantas(); },
        function () { ext.sinPlantas = true; armarExterior(); },
        function () { ext.sinPlantas = false; armarExterior(); }
      ];
      var sigue = function () {
        var paso = pasos.shift();
        if (!paso) return;
        try { paso(); } catch (e) { console.warn('[Sala 3D] Terreno de afuera: un paso no se pudo completar:', e); }
        setTimeout(sigue, 40);
      };
      sigue();
    }

    /* ------------------------------------------------------------------
       EL VALLE DE TEOTIHUACÁN, 1905 – 1990 (panorama dibujado en el horizonte)
       Cerro Gordo al norte con las pirámides de la Luna y del Sol delante,
       la sierra de Patlachique al sur, un pueblo con su iglesia, una hacienda,
       el tren de vapor con sus postes de telégrafo, y magueyes, nopales y
       pirules en primer plano. Es una ilustración, no una fotografía.
       ------------------------------------------------------------------ */
    var VALLE = {
      amanecer: { lejos: '#93809f', cerro: '#735d80', piedra: '#94727a', llano: '#5f4a5c', medio: '#423348', frente: '#271e2d', humo: 'rgba(255, 225, 205, 0.55)', luz: '#ffd08a', tierra: '#5b4350', campo: '#5c4a58', camino: '#8f7a86', planta: '#33293b', arbol: '#2b2233', barda: '#5a4a5c', brillo: '#6f5c7c', muro: '#5e5060', zocalo: '#33293a', teja: '#6e3f48', hierro: '#221a28' },
      dia: { lejos: '#a3b8cb', cerro: '#82977f', piedra: '#b9a680', llano: '#bba869', medio: '#6f7a45', frente: '#3d4829', humo: 'rgba(255, 255, 255, 0.7)', luz: '', tierra: '#9a7650', campo: '#ab9c60', camino: '#d8c79a', planta: '#5d7d63', arbol: '#55692f', barda: '#8d867b', brillo: '#a9c79c', muro: '#d8d1c2', zocalo: '#57524c', teja: '#b0542f', hierro: '#2a2623' },
      atardecer: { lejos: '#8a4563', cerro: '#5f2e50', piedra: '#733646', llano: '#45213c', medio: '#2d1731', frente: '#170c1c', humo: 'rgba(255, 170, 120, 0.5)', luz: '#ffc56b', tierra: '#40222f', campo: '#42213a', camino: '#7a4a55', planta: '#1d1024', arbol: '#170c1c', barda: '#4a2a3c', brillo: '#55304a', muro: '#2c1728', zocalo: '#170c1c', teja: '#3d1826', hierro: '#120812' },
      noche: { lejos: '#161d40', cerro: '#101634', piedra: '#151a3a', llano: '#0c1025', medio: '#080a1a', frente: '#04050d', humo: 'rgba(150, 160, 210, 0.22)', luz: '#ffc56b', tierra: '#0b0e20', campo: '#0b0f23', camino: '#1b2140', planta: '#05060f', arbol: '#04050d', barda: '#0d1022', brillo: '#0f1430', muro: '#0b0d1c', zocalo: '#05060d', teja: '#0e0b18', hierro: '#03040a' }
    };
    var paisajeTex = null, paisajeMalla = null, imgPaisaje = {};
    /* dic. 2026: el panorama con las texturas del edificio (tierra y pasto de la sala), para que no se vea dibujado */
    function patronPaisaje(c, tipo, escala) {
      if (CONFIG.paisajeConTextura === false) return null;
      if (!imgPaisaje[tipo]) {
        var propia = tipo === 'tierra' ? imgValle('tierra') : (estacionActual() === 'lluvias' ? imgValle('follaje') : imgValle('tierra'));
        if (propia) { imgPaisaje[tipo] = propia; }
      }
      if (!imgPaisaje[tipo]) {
        var t = tipo === 'tierra' ? texturaDelMuseo('rammedearth, tierra, apisonada, earth, adobe, piso_patio, cantera', 1)
                                  : texturaDelMuseo('pasto, follaje, hojas, hiedra, maguey, agave', 1);
        if (!t || !t.image) return null;
        imgPaisaje[tipo] = t.image;
      }
      try {
        var pt = c.createPattern(imgPaisaje[tipo], 'repeat');
        if (pt && pt.setTransform && window.DOMMatrix) pt.setTransform(new DOMMatrix([escala, 0, 0, escala, 0, 0]));
        return pt;
      } catch (e) { return null; }
    }
    function texturizar(c, pat, alfa, x, y, w, h) {                  /* sobre lo último que se trazó (o un rectángulo) */
      if (!pat) return;
      c.save(); if (w == null) c.clip(); c.globalCompositeOperation = 'overlay'; c.globalAlpha = alfa; c.fillStyle = pat;
      if (w == null) c.fillRect(0, 0, 4096, 1024); else c.fillRect(x, y, w, h);
      c.restore();
    }
    function pintarPaisaje() {
      if (!escena || CONFIG.cielo === false || CONFIG.paisajeValle === false) return;
      var W = 2048, H = 256, hz = 170, k = ESTA_TACTIL ? 1 : 2;
      var cv = (paisajeTex && paisajeTex.image) || document.createElement('canvas');
      cv.width = W * k; cv.height = H * k;
      var c = cv.getContext('2d'), p = paletaValle(), r = azar(19051990), i, x;
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, W, H);
      c.lineCap = 'round'; c.lineJoin = 'round';

      /* distancia más corta entre dos puntos del panorama (da la vuelta completa) */
      var vuelta = function (a, b) { var d = Math.abs(a - b); return d > W / 2 ? W - d : d; };
      var monte = function (px, centro, ancho, alto) { var d = vuelta(px, centro) / ancho; return d >= 1 ? 0 : alto * Math.pow(Math.cos(d * 1.5708), 1.7); };
      var patT = patronPaisaje(c, 'tierra', 0.09), patP = patronPaisaje(c, 'pasto', 0.07);
      var relieve = function (color, fn, pat, alfa) {
        c.fillStyle = color; c.beginPath(); c.moveTo(0, hz + 2);
        for (x = 0; x <= W; x += 2) c.lineTo(x, hz - fn(x));
        c.lineTo(W, hz + 2); c.closePath(); c.fill();
        texturizar(c, pat, alfa || 0);                                  /* el cerro con la tierra del museo: textura real, no dibujo */
      };
      var ola = function (px, a, b, d, e) { var t = px / W * 6.2832; return Math.sin(t * 3 + a) * 0.5 + Math.sin(t * 5 + b) * 0.3 + Math.sin(t * 11 + d) * 0.14 + Math.sin(t * 23 + e) * 0.06; };

      /* 1. sierras lejanas */
      relieve(p.lejos, function (px) { return 9 + 8 * (0.5 + ola(px, 0.4, 2.1, 4.4, 1.2) * 0.5) + monte(px, 300, 260, 12) + monte(px, 1700, 300, 10); }, patT, 0.18);
      /* 2. Cerro Gordo (norte) y sierra de Patlachique (sur, del otro lado del panorama) */
      relieve(p.cerro, function (px) {
        var gordo = monte(px, 1040, 330, 50) + monte(px, 930, 150, 9) + monte(px, 1190, 170, 13);
        if (gordo > 0) gordo += ola(px * 3, 1.1, 0.3, 2.2, 4) * 1.6;
        var patla = monte(px, 20, 300, 24) + monte(px, 1900, 190, 15) + monte(px, 170, 130, 13);
        if (patla > 0) patla += ola(px * 4, 2.2, 1.3, 0.2, 3) * 2.2;
        return Math.max(0, gordo, patla) + 2;
      }, patT, 0.42);
      /* 3. el llano del valle */
      var gl = c.createLinearGradient(0, hz - 3, 0, H);
      gl.addColorStop(0, p.llano); gl.addColorStop(0.3, p.medio); gl.addColorStop(0.72, p.frente); gl.addColorStop(1, fase.suelo);
      c.fillStyle = gl; c.fillRect(0, hz - 3, W, H - hz + 3);
      texturizar(c, patP, 0.38, 0, hz - 3, W, H - hz + 3);              /* el llano con el pasto o la tierra de la sala */
      /* surcos de milpa */
      c.strokeStyle = p.frente; c.lineWidth = 0.6;
      for (i = 0; i < 26; i++) {
        var sy = hz + 4 + Math.pow(r(), 1.4) * 24, sx = r() * (W - 200) + 40, sl = 50 + r() * 150;
        c.globalAlpha = 0.16 + r() * 0.14;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + sl, sy + (r() - 0.5) * 1.5); c.stroke();
      }
      c.globalAlpha = 1;

      /* 3b. dic. 2026: aire del valle sobre la orilla del llano: el mismo tono con que se funde el suelo de verdad,
         así la unión entre el terreno y el panorama no se nota */
      try {
        var cb = new THREE.Color(p.llano || '#b4b29a').lerp(new THREE.Color(p.lejos || '#a3b8cb'), 0.45), velo = 'rgba(' + Math.round(cb.r * 255) + ',' + Math.round(cb.g * 255) + ',' + Math.round(cb.b * 255) + ',';
        var gv = c.createLinearGradient(0, hz - 26, 0, H);
        gv.addColorStop(0, velo + '0)'); gv.addColorStop(0.12, velo + '0.3)'); gv.addColorStop(0.26, velo + '0.8)'); gv.addColorStop(1, velo + '0.9)');   /* la orilla que se ve (fila del horizonte + 4) queda casi igual que el suelo lejano */
        c.fillStyle = gv; c.fillRect(0, hz - 26, W, H - hz + 26);
      } catch (e) {}
      /* 4. pirámides de la Luna y del Sol, al pie de Cerro Gordo */
      var piramide = function (cx, ancho, alto, cuerpos, adosada) {
        var paso = alto / cuerpos, base = hz - 2, n;
        c.fillStyle = p.piedra; c.beginPath(); c.moveTo(cx - ancho / 2, base);
        for (n = 0; n < cuerpos; n++) {
          c.lineTo(cx - ancho / 2 * (1 - n / (cuerpos + 0.6)), base - paso * n);
          c.lineTo(cx - ancho / 2 * (1 - (n + 0.8) / (cuerpos + 0.6)), base - paso * (n + 1));
        }
        for (n = cuerpos - 1; n >= 0; n--) {
          c.lineTo(cx + ancho / 2 * (1 - (n + 0.8) / (cuerpos + 0.6)), base - paso * (n + 1));
          c.lineTo(cx + ancho / 2 * (1 - n / (cuerpos + 0.6)), base - paso * n);
        }
        c.closePath(); c.fill();
        if (adosada) c.fillRect(cx - ancho * 0.16, base - alto * 0.3, ancho * 0.32, alto * 0.3);
        /* escalinata y lado en sombra */
        c.fillStyle = 'rgba(255, 255, 255, 0.13)'; c.fillRect(cx - ancho * 0.035, base - alto, ancho * 0.07, alto);
        c.fillStyle = 'rgba(0, 0, 0, 0.16)'; c.beginPath();
        c.moveTo(cx + ancho * 0.035, base - alto); c.lineTo(cx + ancho / 2 * (1 - (cuerpos - 0.2) / (cuerpos + 0.6)), base - alto);
        c.lineTo(cx + ancho / 2, base); c.lineTo(cx + ancho * 0.035, base); c.closePath(); c.fill();
      };
      if (CONFIG.cieloSilueta !== false) {
        piramide(1010, 74, 23, 4, true);        // Luna
        piramide(1118, 120, 35, 5, false);      // Sol
      }

      /* piezas pequeñas */
      var pirul = function (px, py, s, color) { plPirul(c, r, px, py, s, color); };
      var luces = [];
      /* construcciones al estilo del museo: muro encalado, rodapié de piedra y techo de teja de barro */
      var muro = function (px, py, ancho, alto, teja) {
        c.fillStyle = p.muro; c.fillRect(px, py - alto, ancho, alto);
        c.fillStyle = p.zocalo; c.fillRect(px, py - Math.min(1.6, alto * 0.24), ancho, Math.min(1.6, alto * 0.24));
        if (teja) { c.fillStyle = p.teja; c.fillRect(px - 0.8, py - alto - 1.3, ancho + 1.6, 1.7); }
      };
      var hueco = function (px, py, ancho, alto) {                // puerta o ventana con arco
        c.fillStyle = p.hierro; c.fillRect(px, py - alto, ancho, alto);
        c.beginPath(); c.arc(px + ancho / 2, py - alto, ancho / 2, Math.PI, 0); c.fill();
      };
      var casa = function (px, ancho, alto) {
        muro(px, hz + 1, ancho, alto, true);
        if (ancho > 12) hueco(px + ancho * 0.42, hz + 1, 1.5, alto * 0.42);
        if (r() < 0.6) luces.push([px + ancho * (0.3 + r() * 0.4), hz + 1 - alto * 0.5]);
      };
      /* 5. el pueblo con su iglesia */
      var pueblo = 590;
      for (i = 0; i < 13; i++) casa(pueblo - 90 + i * 15 + r() * 6, 9 + r() * 10, 4 + r() * 4);
      muro(pueblo, hz + 1, 30, 13, true);                                          // nave
      c.fillStyle = p.teja; c.beginPath(); c.arc(pueblo + 21, hz - 13, 6.5, Math.PI, 0); c.fill();   // cúpula de barro
      c.fillStyle = p.muro; c.fillRect(pueblo + 20.2, hz - 23, 1.6, 4);             // linterna
      muro(pueblo - 8, hz + 1, 8, 26, false);                                       // torre
      c.fillStyle = p.zocalo; c.fillRect(pueblo - 8.6, hz - 17.5, 9.2, 0.9); c.fillRect(pueblo - 8.6, hz - 25.4, 9.2, 0.9);   // cornisas
      hueco(pueblo - 5.1, hz - 19, 2.2, 3.2);                                       // campanario
      c.fillStyle = p.teja; c.beginPath(); c.moveTo(pueblo - 9, hz - 25); c.lineTo(pueblo - 4, hz - 32); c.lineTo(pueblo + 1, hz - 25); c.closePath(); c.fill();
      c.fillStyle = p.hierro; c.fillRect(pueblo - 4.5, hz - 37, 1, 6); c.fillRect(pueblo - 6, hz - 35.5, 4, 1);   // cruz
      hueco(pueblo + 8, hz + 1, 3, 5);                                              // portón
      luces.push([pueblo - 4, hz - 13]);
      for (i = 0; i < 7; i++) pirul(pueblo - 110 + r() * 260, hz + 2, 8 + r() * 6, p.arbol);

      /* 6. la hacienda pulquera: barda, arcos y torreón */
      var hac = 1560;
      muro(hac, hz + 1, 96, 9, true); muro(hac + 30, hz - 8, 40, 5, true);
      muro(hac - 7, hz + 1, 9, 18, false);
      c.fillStyle = p.teja; c.fillRect(hac - 8.5, hz - 19, 12, 2.5);
      for (i = 0; i < 6; i++) hueco(hac + 33.9 + i * 6, hz + 1, 4.2, 3);            // portal de arcos
      luces.push([hac + 12, hz - 4], [hac + 82, hz - 4], [hac - 2.5, hz - 12]);
      for (i = 0; i < 5; i++) pirul(hac - 40 + r() * 190, hz + 2, 9 + r() * 6, p.arbol);

      /* 7. la vía, los postes del telégrafo y el tren de vapor */
      var via = hz + 5, tren = 1330;
      c.strokeStyle = p.hierro; c.lineWidth = 0.9; c.globalAlpha = 0.8;
      c.beginPath(); c.moveTo(1190, via); c.lineTo(2010, via); c.stroke();
      c.lineWidth = 0.7;
      for (x = 1200; x < 2010; x += 38) {
        c.beginPath(); c.moveTo(x, via); c.lineTo(x, via - 9); c.moveTo(x - 2.4, via - 7.6); c.lineTo(x + 2.4, via - 7.6); c.stroke();
      }
      c.lineWidth = 0.35; c.beginPath();
      for (x = 1200; x < 1972; x += 38) { c.moveTo(x, via - 7.6); c.quadraticCurveTo(x + 19, via - 5.6, x + 38, via - 7.6); }
      c.stroke(); c.globalAlpha = 1;
      c.fillStyle = p.hierro;
      for (i = 0; i < 4; i++) c.fillRect(tren - 20 - i * 19, via - 6.5, 17, 5.5);   // vagones
      c.fillRect(tren, via - 6, 20, 5);                                             // caldera
      c.fillRect(tren - 1, via - 9.5, 7, 8.5);                                      // cabina
      c.fillRect(tren + 15, via - 10.5, 2.4, 5); c.fillRect(tren + 14.2, via - 11.5, 4, 1.4);   // chimenea
      c.beginPath(); c.arc(tren + 9.5, via - 6.5, 1.6, Math.PI, 0); c.fill();       // domo
      c.beginPath(); c.moveTo(tren + 20, via - 1); c.lineTo(tren + 24, via - 1); c.lineTo(tren + 20, via - 4); c.closePath(); c.fill();   // trompa
      c.fillStyle = p.humo;
      for (i = 0; i < 9; i++) {                                                     // humo que se queda atrás
        c.globalAlpha = 0.9 - i * 0.09;
        c.beginPath(); c.arc(tren + 16 - i * 9 - i * i * 0.5, via - 14 - i * 2.6 + Math.sin(i * 1.7) * 1.4, 2.2 + i * 1.15, 0, 6.2832); c.fill();
      }
      c.globalAlpha = 1;
      if (p.luz) luces.push([tren + 22.5, via - 4.5]);

      /* luces de quinqué en ventanas (al amanecer, al atardecer y de noche) */
      if (p.luz) {
        luces.forEach(function (l) {
          var gh = c.createRadialGradient(l[0], l[1], 0, l[0], l[1], 5);
          gh.addColorStop(0, 'rgba(255, 190, 100, 0.55)'); gh.addColorStop(1, 'rgba(255, 190, 100, 0)');
          c.fillStyle = gh; c.fillRect(l[0] - 5, l[1] - 5, 10, 10);
          c.fillStyle = p.luz; c.fillRect(l[0] - 0.7, l[1] - 0.8, 1.4, 1.6);
        });
      }

      /* 8. primer plano pintado: solo si no hay terreno de verdad (ahí las plantas son piezas con profundidad) */
      if (!conExterior()) {
      var mezcla = function (t) { return t > 0.5 ? p.frente : p.medio; };
      var maguey = function (px, py, s, color, quiote) { plMaguey(c, r, px, py, s, color, quiote); };
      var nopal = function (px, py, s, color) { plNopal(c, px, py, s, color); };
      var plantas = [];
      for (i = 0; i < 74; i++) plantas.push({ x: 24 + r() * (W - 48), t: Math.pow(r(), 1.5), tipo: r() });
      plantas.sort(function (a, b) { return a.t - b.t; });
      plantas.forEach(function (pl) {
        var py = hz + 12 + pl.t * 46, s = 7 + pl.t * 24, color = mezcla(pl.t);
        if (pl.tipo < 0.66) maguey(pl.x, py, s, color, r() < 0.2);
        else if (pl.tipo < 0.86) nopal(pl.x, py, s * 0.62, color);
        else pirul(pl.x, py, s * 1.5, color);
      });
      /* hileras de magueyes: las "melgas" que marcaban los linderos */
      for (i = 0; i < 3; i++) {
        var hx = 140 + i * 690 + r() * 120, hy = hz + 9 + i * 1.5;
        for (x = 0; x < 15; x++) maguey(hx + x * 11, hy + x * 0.25, 5.4, p.medio, false);
      }
      }
      /* el borde de abajo se funde con el suelo del cielo */
      var gb = c.createLinearGradient(0, H - 34, 0, H);
      gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, fase.suelo);
      c.fillStyle = gb; c.fillRect(0, H - 34, W, 34);
      /* con nubes, lluvia o niebla las sierras se pierden un poco en la bruma */
      var velo2 = Math.min(0.6, (climaV.nubes > 0.25 ? (climaV.nubes - 0.25) * 0.4 : 0) + climaV.lluvia * 0.2 + climaV.niebla * 0.45);
      if (velo2 > 0.02) {
        c.save(); c.globalCompositeOperation = 'source-atop';
        c.fillStyle = faseClave === 'noche' ? 'rgba(30, 34, 50, ' + velo2.toFixed(3) + ')' : 'rgba(176, 182, 190, ' + velo2.toFixed(3) + ')';
        c.fillRect(0, 0, W, H); c.restore();
      }

      if (!paisajeTex) {
        paisajeTex = texturaCanvas(cv);
        paisajeTex.wrapS = THREE.RepeatWrapping; paisajeTex.repeat.x = -1;      // se ve por dentro: sin esto saldría en espejo
        paisajeTex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
      }
      paisajeTex.needsUpdate = true;
      armarExterior();
      actividad(300);
    }

    /* ------------------------------------------------------------------
       1. LÁMPARAS QUE SE ENCIENDEN AL ACERCARTE
       ------------------------------------------------------------------ */
    var ENCIENDE = 14, APAGA = 16.5;       // metros (con margen para que no titile en el borde)
    function lampara(d, comp) {
      if (fija()) return 1;
      return (comp.luzMeta ? d < APAGA : d < ENCIENDE) && d < ola ? 1 : 0;
    }
    function refrescarLamparas() {
      for (var i = 0; i < Museo.obras.length; i++) {
        var c = Museo.obras[i].components && Museo.obras[i].components['obra-cuadro'];
        if (c && c.dist != null) c.luzMeta = lampara(c.dist, c);
      }
    }
    /* Avanza la luz de una lámpara hacia su meta. Al encender titila un instante, como un foco viejo. */
    function pasoLuz(c, meta, dt) {
      var l = c.luz;
      if (fija()) return meta;
      if (meta > l) {
        if (c.encT === 0) c.chispa = l < 0.05 && !calmada() && nivelAnim() !== 'media';
        c.encT += dt;
        var t = c.encT - c.retardo;
        if (t < 0) return l;
        if (!c.chispa) { l += dt / 520; if (l >= 1) { l = 1; c.encT = 0; } return l; }
        if (t < 70) return 0.55;
        if (t < 150) return 0.12;
        if (t < 230) return 0.8;
        if (t < 320) return 0.38;
        var k = (t - 320) / 430;
        if (k >= 1) { c.encT = 0; return 1; }
        return 0.38 + 0.62 * (1 - (1 - k) * (1 - k));
      }
      c.encT = 0;
      l -= dt / 1100;
      return l < meta ? meta : l;
    }
    var BOMB_OFF = [0.2, 0.15, 0.09], BOMB_ON = [1, 0.886, 0.678];
    function pintarLuz(c) {
      var p = c.partes, v = c.valor, l = c.luz, ap = fase.apagado, dsp = c.despierta || 0, b = (ap + (1 - ap) * l) * (1 + 0.14 * dsp);
      /* "foto que despierta": al acercarte la lámpara sube su luz (halo más fuerte y la foto más clara) */
      p.halo.material.opacity = Math.max(l, dsp) * (0.2 + 0.6 * Math.max(v, 0.55 * dsp)) * fase.fuerza * (c.realce == null ? 1 : c.realce) * (1 + 0.7 * dsp);
      p.halo.visible = p.halo.material.opacity > 0.004;      /* lámpara apagada: el halo no se manda a dibujar */
      if (p.lienzo) p.lienzo.material.color.setScalar(b * (c.proy == null ? 1 : c.proy));
      if (p.bombilla) p.bombilla.material.color.setRGB(
        BOMB_OFF[0] + (BOMB_ON[0] - BOMB_OFF[0]) * l, BOMB_OFF[1] + (BOMB_ON[1] - BOMB_OFF[1]) * l, BOMB_OFF[2] + (BOMB_ON[2] - BOMB_OFF[2]) * l);
      var pl = p.placa;
      if (pl && pl.material && pl.material.color) pl.material.color.setScalar((0.5 + 0.5 * b) * (1 + 0.3 * v));
      if (p.cita) p.cita.material.opacity = 0.2 + 0.8 * l;
    }

    /* ------------------------------------------------------------------
       Rayos contra el edificio (para saber dónde hay pared o piso libre)
       ------------------------------------------------------------------ */
    function rayo(origen, dir, lejos) {
      var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
      if (!o3) return null;
      if (!rayos) rayos = rayoNuevo();
      rayos.set(origen, dir); rayos.near = 0; rayos.far = lejos;
      var golpes;
      try { golpes = rayos.intersectObject(o3, true); } catch (e) { return null; }
      for (var i = 0; i < golpes.length; i++) {
        var ob = golpes[i].object, mat = Array.isArray(ob.material) ? ob.material[0] : ob.material, visible = true;
        for (var n = ob; n; n = n.parent) if (n.visible === false) { visible = false; break; }
        if (visible && mat && mat.visible !== false && !(mat.transparent && mat.opacity < 0.3)) return golpes[i];
      }
      return null;
    }
    /* ¿La superficie es clara u oscura? Así el texto pintado encima siempre se lee. */
    function tintaPara(golpe) {
      if (CONFIG.tintaPared === 'clara' || CONFIG.tintaPared === 'oscura') return CONFIG.tintaPared;
      if (!golpe) return 'clara';
      try {
        var mat = Array.isArray(golpe.object.material) ? golpe.object.material[0] : golpe.object.material;
        var r = 1, g = 1, b = 1;
        if (mat.color) { r = mat.color.r; g = mat.color.g; b = mat.color.b; }
        var img = mat.map && mat.map.image;
        if (img && golpe.uv && (img.width || img.videoWidth)) {
          var u = golpe.uv.x - Math.floor(golpe.uv.x), v = golpe.uv.y - Math.floor(golpe.uv.y);
          if (mat.map.flipY) v = 1 - v;
          var cv = document.createElement('canvas'); cv.width = cv.height = 1;
          var c = cv.getContext('2d');
          c.drawImage(img, Math.min(img.width - 1, Math.floor(u * img.width)), Math.min(img.height - 1, Math.floor(v * img.height)), 1, 1, 0, 0, 1, 1);
          var px = c.getImageData(0, 0, 1, 1).data;
          r *= Math.pow(px[0] / 255, 2.2); g *= Math.pow(px[1] / 255, 2.2); b *= Math.pow(px[2] / 255, 2.2);
        }
        return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 0.2 ? 'oscura' : 'clara';
      } catch (e) { return 'clara'; }
    }
    function coloresTinta(tinta) {
      var dig = S3D.MODO === 'digital';
      return tinta === 'oscura'
        ? { texto: dig ? '#0d1526' : '#2c2013', acento: dig ? '#0b7f76' : '#8a5a1c', sombra: 'rgba(255, 255, 255, 0.28)' }
        : { texto: dig ? '#e9f1f8' : '#f6ead0', acento: dig ? '#38e6d4' : '#e3b866', sombra: 'rgba(0, 0, 0, 0.6)' };
    }

    /* ------------------------------------------------------------------
       6. LA FRASE DEL PERSONAJE EN LA PARED
       ------------------------------------------------------------------ */
    var citas = [];
    function pintarCita(ci, n) {
      var W = 1024, H = 768, k = ci.k, cv = ci.cv, c = cv.getContext('2d');
      c.setTransform(k, 0, 0, k, 0, 0);
      c.clearRect(0, 0, W, H);
      var col = coloresTinta(ci.tinta), der = ci.lado < 0, pad = 40, x0 = der ? W - pad : pad;
      c.textBaseline = 'alphabetic'; c.textAlign = der ? 'right' : 'left';
      c.shadowColor = col.sombra; c.shadowBlur = ci.tinta === 'oscura' ? 5 : 12; c.shadowOffsetY = ci.tinta === 'oscura' ? 0 : 2;

      /* el tamaño de letra se ajusta al largo de la frase */
      var tam = 104, lineas;
      for (; tam >= 38; tam -= 6) {
        c.font = 'italic 500 ' + tam + 'px ' + FUENTES.serif;
        lineas = envolverTexto(c, ci.texto, W - pad * 2, 12);
        if (lineas.length * tam * 1.22 <= H - 250) break;
      }
      var alto = tam * 1.22, yTxt = 130 + Math.max(0, (H - 250 - lineas.length * alto) / 2);

      c.fillStyle = col.acento;
      c.font = '600 230px ' + FUENTES.serif;
      c.fillText('“', x0 + (der ? 8 : -10), yTxt + 70);

      c.font = 'italic 500 ' + tam + 'px ' + FUENTES.serif;
      c.fillStyle = col.texto;
      var quedan = n == null ? 1e9 : n, y = yTxt + alto + 18, completo = true;
      for (var i = 0; i < lineas.length; i++) {
        var palabras = lineas[i].split(' ');
        if (quedan < palabras.length) { completo = false; }
        var visible = palabras.slice(0, Math.max(0, quedan)).join(' ');
        quedan -= palabras.length;
        if (visible) {
          if (der) {            /* alineada a la derecha: cada renglón empieza donde empezará completo */
            var inicio = x0 - c.measureText(lineas[i]).width;
            c.textAlign = 'left'; c.fillText(visible, inicio, y); c.textAlign = 'right';
          } else c.fillText(visible, x0, y);
        }
        y += alto;
      }
      if (completo && ci.autor) {
        c.fillStyle = col.acento;
        c.fillRect(der ? x0 - 84 : x0, y - alto + 26, 84, 4);
        c.font = '600 34px ' + FUENTES.sans;
        if ('letterSpacing' in c) c.letterSpacing = '4px';
        c.fillText(envolverTexto(c, ci.autor.toUpperCase(), W - pad * 2, 1)[0] || '', x0, y - alto + 82);
        if ('letterSpacing' in c) c.letterSpacing = '0px';
      }
      c.shadowColor = 'transparent';
      ci.tex.needsUpdate = true;
      return completo;
    }

    function ponerCita(el, item, dim) {
      var texto = limpiarTexto(item.cita);
      if (!texto || CONFIG.citaEnPared === false || !el.parentNode) return;
      var comp = el.components['obra-cuadro'];
      if (!comp || !comp.partes || comp.partes.cita) return;
      texto = texto.replace(/^["“”«»'\s]+|["“”«»'\s]+$/g, '');
      var A = el.object3D, pos = A.position, q = A.quaternion, inv = q.clone().invert();
      var normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q), derecha = new THREE.Vector3(1, 0, 0).applyQuaternion(q);
      var mitad = dim.mitad, hueco = { '1': 9, '-1': 9 }, v = new THREE.Vector3();

      /* espacio libre a cada lado: lo limitan las otras obras de la misma pared */
      Museo.obras.forEach(function (otra) {
        if (otra === el || !otra.__obra) return;
        v.copy(otra.object3D.position).sub(pos).applyQuaternion(inv);
        if (Math.abs(v.z) > 1.5 || Math.abs(v.y) > 3.6) return;
        var caja = otra.__obra.caja, medio = caja ? caja.w / 2 : (CONFIG.anchoMax / 2 + 0.45);
        var s = v.x >= 0 ? '1' : '-1', libre = Math.abs(v.x) - medio - mitad;
        if (libre < hueco[s]) hueco[s] = libre;
      });

      /* ...y que de verdad haya pared ahí (no una esquina ni una puerta) */
      var atras = normal.clone().negate(), origen = new THREE.Vector3();
      var centro = rayo(origen.copy(pos).addScaledVector(normal, 0.7), atras, 1.6);
      var deseado = limitar(dim.alto * 1.05, 1.6, 3.2), mejor = null;
      [hueco['1'] >= hueco['-1'] ? 1 : -1, hueco['1'] >= hueco['-1'] ? -1 : 1].forEach(function (lado) {
        if (mejor) return;
        var ancho = Math.min(deseado, hueco[String(lado)] - 0.55);
        if (ancho < 1.2) return;
        var golpe = centro, x1 = mitad + 0.3, x2 = x1 + ancho;
        if (centro) {
          var puntos = [x1, (x1 + x2) / 2, x2 + 0.1];
          for (var i = 0; i < puntos.length; i++) {
            for (var j = -1; j <= 1; j += 2) {
              origen.copy(pos).addScaledVector(derecha, lado * puntos[i]).addScaledVector(normal, 0.7);
              origen.y += j * ancho * 0.3;
              golpe = rayo(origen, atras, 1.6);
              if (!golpe || Math.abs(golpe.distance - centro.distance) > 0.12) return;
            }
          }
        }
        mejor = { lado: lado, ancho: ancho, golpe: golpe };
      });
      if (!mejor) { console.info('[Sala 3D] La frase de "' + (limpiarTexto(item.titulo) || '') + '" no cabe en la pared junto al retrato; se muestra solo en su ficha.'); return; }

      var k = ESTA_TACTIL ? 0.6 : 1;
      var cv = document.createElement('canvas'); cv.width = Math.round(1024 * k); cv.height = Math.round(768 * k);
      var tex = texturaCanvas(cv);
      tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
      var malla = sinRaycast(new THREE.Mesh(crearRecursos().plano, new THREE.MeshBasicMaterial(Object.assign({
        map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.2
      }, S3D.RECURSOS.desfase))));
      malla.scale.set(mejor.ancho, mejor.ancho * 0.75, 1);
      malla.position.set(mejor.lado * (mitad + 0.3 + mejor.ancho / 2), 0, 0.016);
      malla.renderOrder = 1;
      var ci = {
        el: el, comp: comp, malla: malla, tex: tex, cv: cv, k: k, texto: texto, autor: limpiarTexto(item.nombre || item.titulo),
        lado: mejor.lado, tinta: tintaPara(mejor.golpe), total: texto.split(' ').length, n: 0, acum: 0, estado: 'espera'
      };
      if (calmada()) { pintarCita(ci, null); ci.estado = 'lista'; }
      else malla.visible = false;
      A.add(malla);
      comp.partes.cita = malla;
      comp.partes.extras = (comp.partes.extras || []).concat([malla]);
      citas.push(ci);
      comp.aplicar();
      actividad(300);
    }

    /* ------------------------------------------------------------------
       7. LOS AÑOS DE CADA SECCIÓN, EN EL PISO
       ------------------------------------------------------------------ */
    var marcas = [];
    function alturaSuelo() {
      var j = document.getElementById('player'), c = j && j.getAttribute('caminante');
      if (c && c.alturaSuelo != null && !isNaN(+c.alturaSuelo)) return +c.alturaSuelo;
      return j ? j.object3D.position.y - 1.6 : 0;
    }
    function pintarMarca(cv, k, anios, rotulo, tinta) {
      var W = 1024, H = 384, c = cv.getContext('2d');
      c.setTransform(k, 0, 0, k, 0, 0); c.clearRect(0, 0, W, H);
      var col = coloresTinta(tinta);
      c.textAlign = 'center'; c.textBaseline = 'alphabetic';
      c.shadowColor = col.sombra; c.shadowBlur = tinta === 'oscura' ? 4 : 10;
      c.fillStyle = col.texto;
      var tam = 190;
      for (; tam > 90; tam -= 10) { c.font = '600 ' + tam + 'px ' + FUENTES.serif; if (c.measureText(anios).width <= W - 120) break; }
      c.fillText(anios, W / 2, 214);
      var mitadTxt = c.measureText(anios).width / 2;
      c.fillStyle = col.acento;
      c.fillRect(W / 2 - mitadTxt, 250, mitadTxt * 2, 4);
      c.beginPath(); c.arc(W / 2, 252, 9, 0, 6.2832); c.fill();
      if (rotulo) {
        c.font = '600 34px ' + FUENTES.sans;
        if ('letterSpacing' in c) c.letterSpacing = '6px';
        var lin = envolverTexto(c, rotulo.toUpperCase(), W - 80, 1);
        c.fillText(lin[0] || '', W / 2, 318);
        if ('letterSpacing' in c) c.letterSpacing = '0px';
      }
      c.shadowColor = 'transparent';
    }
    function piso(colocadas) {
      marcas.forEach(function (m) { if (m.malla.parent) m.malla.parent.remove(m.malla); m.malla.material.map.dispose(); m.malla.material.dispose(); });
      marcas = [];
      if (CONFIG.aniosEnPiso === false || !colocadas || !colocadas.length) return;
      var secciones = {}, orden = [];
      colocadas.forEach(function (co) {
        var s = (co.punto && co.punto.seccion) || 1;
        if (!secciones[s]) { secciones[s] = { n: s, anios: [], ancla: null, primero: co, nombre: '' }; orden.push(s); }
        var sec = secciones[s];
        if (esPersonaje(co.item)) { if (!sec.ancla) { sec.ancla = co; sec.nombre = limpiarTexto(co.item.nombre || co.item.titulo); } return; }
        /* los años son los de las fotografías (el de un video suele ser el de su grabación, no el de la historia) */
        var encontrados = (String(co.item.anio || '').match(/\b(1[5-9]\d\d|20\d\d)\b/g) || []).map(Number);
        if (esVideo(co.item)) sec.aniosVideo = (sec.aniosVideo || []).concat(encontrados);
        else sec.anios = sec.anios.concat(encontrados);
      });
      var listo = function () {
        var contenedor = document.getElementById('elementos-exhibicion');
        if (!contenedor) return;
        var y0 = alturaSuelo(), k = ESTA_TACTIL ? 0.5 : 1, abajo = new THREE.Vector3(0, -1, 0);
        orden.forEach(function (s) {
          var sec = secciones[s];
          if (!sec.anios.length) sec.anios = sec.aniosVideo || [];
          if (!sec.anios.length) return;
          var co = sec.ancla || sec.primero, p = co.punto.position, q = co.punto.quaternion;
          var normal = new THREE.Vector3(0, 0, 1).applyQuaternion(q); normal.y = 0;
          if (normal.lengthSq() < 0.01) return;
          normal.normalize();
          /* a media distancia entre la pared y lo que haya enfrente (máx. 2.8 m) */
          var desde = new THREE.Vector3(p.x, y0 + 1.2, p.z).addScaledVector(normal, 0.35);
          var enfrente = rayo(desde, normal, 9), lejos = 2.8;
          if (enfrente && enfrente.distance < 5.2) lejos = Math.max(1.3, (enfrente.distance + 0.35) / 2);
          var centro = new THREE.Vector3(p.x, y0, p.z).addScaledVector(normal, lejos);
          var suelo = rayo(new THREE.Vector3(centro.x, y0 + 2, centro.z), abajo, 5);
          if (suelo) centro.y = suelo.point.y;
          var min = Math.min.apply(null, sec.anios), max = Math.max.apply(null, sec.anios);
          var rotulo = orden.length > 1 ? 'Sección ' + s + (sec.nombre ? ' · ' + sec.nombre : '') : sec.nombre;
          var cv = document.createElement('canvas'); cv.width = Math.round(1024 * k); cv.height = Math.round(384 * k);
          pintarMarca(cv, k, min === max ? String(min) : min + ' — ' + max, rotulo, tintaPara(suelo));
          var tex = texturaCanvas(cv);
          tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
          var malla = sinRaycast(new THREE.Mesh(crearRecursos().plano, new THREE.MeshBasicMaterial({
            map: tex, transparent: true, depthWrite: false, toneMapped: false, opacity: 0.42,
            polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
          })));
          var ancho = 3.4;
          malla.scale.set(ancho, ancho * 384 / 1024, 1);
          malla.rotation.order = 'YXZ';
          malla.rotation.set(-Math.PI / 2, Math.atan2(normal.x, normal.z), 0);
          malla.position.copy(centro); malla.position.y += 0.02;
          malla.renderOrder = 1;
          contenedor.object3D.add(malla);
          marcas.push({ malla: malla, meta: 0.42, pos: centro });
        });
        actividad(400);
      };
      /* las letras necesitan la tipografía; el piso, que el edificio ya esté armado */
      esperarFuentes().then(function () { setTimeout(listo, 350); });
    }

    /* ------------------------------------------------------------------
       5. LA PLACA SE ESCRIBE SOLA
       ------------------------------------------------------------------ */
    var escritura = null;
    function terminarEscritura() {
      if (!escritura) return;
      var e = escritura; escritura = null;
      try { pintarPlaca(e.cv, e.item, null); e.tex.needsUpdate = true; } catch (x) {}
      actividad(200);
    }
    function escribir(el) {
      if (CONFIG.placaSeEscribe === false || calmada() || !el || el.__escrita || !el.__obra) return;
      var item = el.__obra.item, comp = el.components['obra-cuadro'];
      if (esPersonaje(item) || !comp || !comp.partes || !comp.partes.placa || comp.luz < 0.5) return;
      var tex = comp.partes.placa.material.map;
      if (!tex || !tex.image || !tex.image.getContext) return;
      terminarEscritura();
      el.__escrita = true;
      var total = (limpiarTexto(item.titulo) || 'Sin título').length;
      escritura = { cv: tex.image, tex: tex, item: item, total: total, n: 0, acum: 0, paso: limitar(1100 / total, 24, 62), comp: comp };
      pintarPlaca(escritura.cv, item, 0); tex.needsUpdate = true;
      actividad(200);
    }

    /* ------------------------------------------------------------------
       2. VIDEOS QUE "DESPIERTAN"
       ------------------------------------------------------------------ */
    var V = null, DURA_VISTA = 5000, dirCam = null;
    function puedeVistaPrevia(item) {
      if (CONFIG.vistaPreviaVideo === false || datosYouTube(item.url) || datosDrive(item.url) || !item.url) return false;
      var red = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
      if (red && (red.saveData || /(^|-)(2g|3g)$/.test(red.effectiveType || ''))) return false;   // datos limitados: no se descarga nada
      return true;
    }
    function destello(t) {                       // brillo irregular, como un proyector que arranca
      var b = Math.floor(t / 58), s = Math.sin(b * 12.9898) * 43758.5453;
      return 0.4 + (s - Math.floor(s)) * 0.85;
    }
    function soltarVideo() {
      if (!V) return;
      var v = V; V = null;
      if (v.lienzo && v.lienzo.material) { v.lienzo.material.map = v.mapa; v.lienzo.material.needsUpdate = true; }
      if (v.comp) { v.comp.proy = 1; if (v.comp.partes) v.comp.aplicar(); }
      if (v.tex) v.tex.dispose();
      if (v.vid) { try { v.vid.pause(); v.vid.removeAttribute('src'); v.vid.load(); } catch (e) {} }
      actividad(300);
    }
    function despertar(el, comp) {
      var item = el.__obra.item, ahora = performance.now();
      el.__rearmar = false; el.__despertoT = ahora;
      V = { el: el, comp: comp, lienzo: comp.partes.lienzo, mapa: comp.partes.lienzo.material.map, fase: nivelAnim() === 'media' ? 'espera' : 'arranque', t: 0, vid: null, tex: null, lista: false, falla: false };
      if (!puedeVistaPrevia(item)) { V.falla = true; return; }
      var estado = V, vid = document.createElement('video');
      vid.muted = true; vid.defaultMuted = true; vid.playsInline = true; vid.setAttribute('playsinline', ''); vid.setAttribute('muted', '');
      vid.crossOrigin = 'anonymous'; vid.preload = 'auto'; vid.loop = true;
      vid.addEventListener('error', function () { estado.falla = true; });
      vid.addEventListener('loadedmetadata', function () {
        try { vid.currentTime = Math.min(2, (vid.duration || 1) * 0.1); } catch (e) {}     // el mismo instante que la miniatura
        var p = vid.play();
        if (p && p.catch) p.catch(function () { estado.falla = true; });
      });
      vid.addEventListener('playing', function () { estado.lista = true; });
      vid.src = item.url;
      V.vid = vid;
    }
    function aVideo() {
      var vid = V.vid, va0 = (vid.videoWidth || 16) / (vid.videoHeight || 9), ancho = ESTA_TACTIL ? 320 : 480;
      var cv = document.createElement('canvas'); cv.width = ancho; cv.height = Math.max(2, Math.round(ancho / va0));
      V.cv = cv; V.cx = cv.getContext('2d'); V.copia = 0;
      try { V.cx.drawImage(vid, 0, 0, cv.width, cv.height); } catch (e) {}
      var tex = texturaCanvas(cv);
      tex.generateMipmaps = false; tex.minFilter = THREE.LinearFilter;
      /* el video llena el lienzo sin deformarse */
      var a = V.lienzo.scale.x / V.lienzo.scale.y, va = (vid.videoWidth || 16) / (vid.videoHeight || 9);
      if (va > a) { tex.repeat.x = a / va; tex.offset.x = (1 - a / va) / 2; }
      else { tex.repeat.y = va / a; tex.offset.y = (1 - va / a) / 2; }
      V.tex = tex; V.lienzo.material.map = tex; V.lienzo.material.needsUpdate = true;
      V.fase = 'viendo'; V.t = 0;
    }
    function pasoVideo(dt) {
      if (!V) return false;
      if (!V.comp.partes || Museo.abierto || Museo.enPortada || document.hidden) { soltarVideo(); return true; }
      V.t += dt;
      var p = 1, t = V.t;
      if (V.fase === 'arranque') {
        p = destello(t);
        if (t > 620) { V.t = 0; if (V.lista && V.vid.videoWidth) aVideo(); else V.fase = V.falla ? 'pulso' : 'espera'; }
      } else if (V.fase === 'espera') {
        p = 1 + Math.sin(t * 0.012) * 0.05;
        if (V.lista && V.vid && V.vid.videoWidth) aVideo();
        else if (V.falla || t > 3200) { V.fase = 'pulso'; V.t = 0; }
      } else if (V.fase === 'viendo') {
        p = 1.03 + (destello(t * 0.6) - 0.82) * 0.07;
        V.copia += dt;
        if (V.copia >= 66 && V.cx) {                 // ~15 cuadros por segundo, a 480 px: muy poco trabajo
          V.copia = 0;
          try { V.cx.drawImage(V.vid, 0, 0, V.cv.width, V.cv.height); V.tex.needsUpdate = true; } catch (e) { V.falla = true; }
        }
        if (V.falla || t > DURA_VISTA) { V.fase = 'baja'; V.t = 0; }
      } else if (V.fase === 'baja') {
        p = 1 - Math.min(1, t / 320) * 0.8;
        if (t > 320) { V.lienzo.material.map = V.mapa; V.lienzo.material.needsUpdate = true; V.fase = 'sube'; V.t = 0; }
      } else if (V.fase === 'sube') {
        p = 0.2 + Math.min(1, t / 380) * 0.8;
        if (t > 380) { soltarVideo(); return true; }
      } else {                                    /* sin vista previa (YouTube, datos limitados): solo respira */
        p = 1 + Math.sin(t * 0.0075) * 0.1 * Math.max(0, 1 - t / 1700);
        if (t > 1700) { soltarVideo(); return true; }
      }
      V.comp.proy = p; V.comp.aplicar();
      return true;
    }
    function buscarVideo(pos, cam) {
      if (CONFIG.videosDespiertan === false || calmada()) { if (V) soltarVideo(); return; }
      if (Museo.abierto || Museo.enPortada || document.hidden || Museo.enEntrada) return;
      if (!dirCam) dirCam = new THREE.Vector3();
      cam.getWorldDirection(dirCam);
      var mejor = null, mejorD = 8.5, ahora = performance.now();
      for (var i = 0; i < Museo.obras.length; i++) {
        var el = Museo.obras[i], o = el.__obra;
        if (!o || !esVideo(o.item)) continue;
        var c = el.components && el.components['obra-cuadro'];
        if (!c || !c.partes || c.dist == null) continue;
        if (c.dist > 12) el.__rearmar = true;
        if (c.dist >= mejorD || c.luz < 0.9) continue;
        var p = el.object3D.position, dx = p.x - pos.x, dy = p.y - pos.y, dz = p.z - pos.z;
        if ((dx * dirCam.x + dy * dirCam.y + dz * dirCam.z) / (c.dist || 1) < 0.4) continue;       // hay que tenerlo enfrente
        mejor = el; mejorD = c.dist;
      }
      if (V) { if (V.comp.dist > 11) soltarVideo(); return; }
      if (!mejor || mejor.__rearmar === false || ahora - (mejor.__despertoT || -1e9) < 20000) return;
      despertar(mejor, mejor.components['obra-cuadro']);
      actividad(400);
    }

    /* ------------------------------------------------------------------
       Latido: lo llama el sistema de obras (una vez por cuadro dibujado y ~3 veces por segundo)
       ------------------------------------------------------------------ */
    /* El cielo acompaña al visitante (siempre queda igual de lejos) y el paseo por el campo tiene un límite:
       más allá se vería el borde del panorama. */
    var jugadorEl = null, justoDesde = 0;
    function acompanar() {
      var cam = escena && escena.camera, j = jugadorEl || (jugadorEl = document.getElementById('player'));
      if (!cam) return;
      if (ext.listo && j && conExterior()) {
        var limite = ext.limite, px = j.object3D.position.x - ext.cx, pz = j.object3D.position.z - ext.cz, d = Math.sqrt(px * px + pz * pz);
        if (d > limite) {
          j.object3D.position.x = ext.cx + px / d * limite; j.object3D.position.z = ext.cz + pz / d * limite;
          var ahora = performance.now();
          if (ahora - avisoLimite > 9000 && !Museo.abierto) { avisoLimite = ahora; mostrarAviso('Hasta aquí llega el paseo por el campo. El museo queda a tu espalda.', 3600); }
        }
      }
      if (cieloMalla) {
        if (!camPos) camPos = new THREE.Vector3();
        cam.getWorldPosition(camPos);
        if (cieloMalla.position.x !== camPos.x || cieloMalla.position.z !== camPos.z) { cieloMalla.position.set(camPos.x, 0, camPos.z); cieloMalla.updateMatrixWorld(true); }
        var ahoraA = performance.now();
        if (ahoraA - ASTRO.t > 20000) { try { revisarAstros(ahoraA); } catch (eA) { ASTRO.t = ahoraA; } }
        moverAstros(cam);
      }
    }
    function cuadro(dt) {
      var vivo = false, i;
      dt = dt || 16;
      acompanar();
      if (V && pasoVideo(dt)) vivo = true;
      var e = escritura, obraE = e && e.comp && e.comp.el && e.comp.el.object3D;
      /* la placa se escribe mientras la ves: si volteas, la máquina espera y sigue al regresar */
      if (e && obraE && S3D.EnVista && !S3D.EnVista.objeto(obraE)) e = null;
      if (e) {
        e.acum += dt;
        if (e.acum >= e.paso) {
          var avanza = Math.max(1, Math.floor(e.acum / e.paso));
          e.acum -= avanza * e.paso; e.n += avanza;
          if (e.n >= e.total || !e.comp.partes) terminarEscritura();
          else { pintarPlaca(e.cv, e.item, e.n); e.tex.needsUpdate = true; }   /* (sin el sonido de máquina de escribir, dic. 2026) */
        }
        vivo = true;
      }
      for (i = 0; i < citas.length; i++) {
        var ci = citas[i];
        if (ci.estado !== 'saliendo') continue;
        ci.acum += dt;
        if (ci.acum >= 90) {
          ci.acum = 0; ci.n++;
          if (pintarCita(ci, ci.n) || ci.n > ci.total) ci.estado = 'lista';
        }
        vivo = true;
      }
      for (i = 0; i < marcas.length; i++) {
        var m = marcas[i], op = m.malla.material.opacity;
        if (op === m.meta || !m.malla.visible) continue;
        op += (m.meta - op) * Math.min(1, dt * 0.006);
        if (Math.abs(m.meta - op) < 0.01) op = m.meta;
        m.malla.material.opacity = op;
        vivo = true;
      }
      return vivo;
    }
    function tick(pos, cam) {
      var i, ahora = performance.now();
      buscarVideo(pos, cam);
      mirarPlantas(pos.x, pos.z, false);
      for (i = 0; i < citas.length; i++) {
        var ci = citas[i];
        if (!ci.comp.partes) { citas.splice(i--, 1); continue; }
        if (ci.estado === 'espera' && ci.comp.dist != null && ci.comp.dist < 11 && ci.comp.luz > 0.6 && !Museo.enPortada) {
          ci.estado = 'saliendo'; ci.n = 0; ci.acum = 0;
          pintarCita(ci, 0); ci.malla.visible = true; actividad(300);
        }
      }
      for (i = 0; i < marcas.length; i++) {
        var m = marcas[i], dx = m.pos.x - pos.x, dz = m.pos.z - pos.z, d2 = dx * dx + dz * dz;
        var ver = d2 < 30 * 30;
        if (m.malla.visible !== ver) m.malla.visible = ver;
        var meta = d2 < 64 ? 0.95 : 0.42;
        if (meta !== m.meta) { m.meta = meta; if (calmada()) m.malla.material.opacity = meta; actividad(300); }
      }
      if (ahora - ultimaHora > 60000) { ultimaHora = ahora; ponerFase(false); }
      /* equipo muy justo (la sala ya bajó la resolución casi al mínimo): se aligera el edificio una vez */
      if (aligerado < 2 && escena) {
        var rend = escena.systems && escena.systems.rendimiento;
        if (rend && rend.escala <= 0.72) { justoDesde = justoDesde || ahora; if (ahora - justoDesde > 6000) aligerarModelo(2); }
        else justoDesde = 0;
      }
    }

    /* ------------------------------------------------------------------
       8. ENTRADA DE CINE
       ------------------------------------------------------------------ */
    function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }

    /* lo que hay dentro de la sala, en una línea: estaciones (salas por temas) o personas (salas de personajes) */
    function programaSala() {
      var sala = Museo.sala || {}, info = sala.infoSecciones || {}, secs = [], vistas = {}, personas = [], obras = 0;
      (Museo.obras || []).forEach(function (el) {
        var o = el && el.__obra; if (!o) return;
        obras++;
        var n = o.seccion || 1;
        if (!vistas[n]) { vistas[n] = true; secs.push(n); }
        if (o.tipoPunto === 'personaje' || esPersonaje(o.item)) { var nom = limpiarTexto(o.item.nombre || o.item.titulo); if (nom && personas.indexOf(nom) < 0) personas.push(nom); }
      });
      secs.sort(function (a, b) { return a - b; });
      var temas = [];
      secs.forEach(function (n) {
        var i = info[n]; if (!i || (Array.isArray(i.participantes) && i.participantes.length)) return;   /* la placa de créditos no es una estación */
        var t = limpiarTexto(i.nombre); if (t && temas.indexOf(t) < 0) temas.push(t);
      });
      var mq = typeof S3D.MAQUETAS_GUIA !== 'undefined' ? S3D.MAQUETAS_GUIA.length : 0;
      function lista(xs, max) { var SEP = '\u00a0· ';   /* el punto se queda pegado a la palabra anterior: ningún renglón empieza con «·» */
        return xs.length <= max ? xs.slice(0, -1).join(SEP) + (xs.length > 1 ? ' y ' : '') + xs[xs.length - 1] : xs.slice(0, max - 1).join(SEP) + ' y ' + (xs.length - max + 1) + ' más'; }
      var r = { ojo: 'En esta sala', lista: '', pie: '' };
      if (temas.length >= personas.length && temas.length) {
        r.ojo = temas.length === 1 ? 'En esta sala · 1 estación' : 'En esta sala · ' + temas.length + ' estaciones';
        r.lista = lista(temas, 5);
      } else if (personas.length) {
        r.ojo = personas.length === 1 ? 'En esta sala conocerás a' : 'En esta sala conocerás a ' + personas.length + ' personas';
        r.lista = lista(personas, 3);
      } else r.lista = limpiarTexto(sala.nombre) || 'Recorre la sala a tu ritmo';
      var pie = [];
      if (mq) pie.push(mq === 1 ? 'con maqueta' : 'con maquetas');   /* sin cifras de obras */
      if (limpiarTexto(sala.epoca)) pie.push(limpiarTexto(sala.epoca));
      pie.push(fase.nombre + ' en el valle');
      r.pie = pie.join(' · ');
      return r;
    }

    function entrada(accion) {
      ola = Infinity;
      var esc = Museo.escena || escena || document.querySelector('a-scene'), cam = esc && esc.camera, camEl = cam && cam.el;
      if (accion !== 'libre' || CONFIG.entradaCine === false || calmada() || nivelAnim() === 'media' || S3D.A11Y.ceguera ||
          !html.classList.contains('mm-dinamica') || !cam || !cam.isPerspectiveCamera || !camEl || (esc.is && esc.is('vr-mode'))) {
        refrescarLamparas();
        return false;
      }
      estilos();
      var sala = Museo.sala || {};
      var cine = document.createElement('div');
      cine.className = 'mm-cine'; cine.setAttribute('aria-hidden', 'true');
      cine.innerHTML = plantilla('tpl-cine');
      /* PROGRAMA DE MANO. Cada parte de la entrada dice algo distinto:
           portada  → QUÉ sala es (número, nombre, descripción)
           telón    → la función empieza (sin texto)
           franjas  → QUÉ HAY ADENTRO: las estaciones o las personas de ESTA sala y cuántas obras guarda
         Así no se repite lo de la portada, ni la primera parada (la dice la flecha guía de la barra),
         ni cómo caminar (lo dice el botón "Explorar libremente"). Se arma solo con data.js, para cualquier sala. */
      cine.classList.add('es-programa');
      var progr = programaSala();
      cine.querySelector('small').textContent = progr.ojo;
      cine.querySelector('strong').textContent = progr.lista;
      cine.querySelector('em').textContent = progr.pie;
      document.body.appendChild(cine);
      requestAnimationFrame(function () { cine.classList.add('is-visible'); });

      var base = cam.fov, extra = ESTA_TACTIL ? 9 : 13, DUR = 2700, t0 = 0, saltar = false, atras = 1.5;
      var dir = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), origen = new THREE.Vector3();
      var jugador = document.getElementById('player');
      /* la cámara empieza un paso atrás; si hay una pared detrás, retrocede menos */
      cam.getWorldDirection(dir); dir.y = 0;
      if (dir.lengthSq() > 1e-6) {
        dir.normalize().negate(); cam.getWorldPosition(origen);
        var golpe = rayo(origen, dir, 2.8);
        if (golpe) atras = Math.max(0, Math.min(atras, golpe.distance - 1));
      } else atras = 0;

      var alSaltar = function () { saltar = true; };
      var escuchar = setTimeout(function () {
        window.addEventListener('keydown', alSaltar, true); window.addEventListener('pointerdown', alSaltar, true);
      }, 450);
      var cerrarCine = function () {
        clearTimeout(escuchar);
        window.removeEventListener('keydown', alSaltar, true); window.removeEventListener('pointerdown', alSaltar, true);
        cine.classList.add('is-saliendo'); cine.classList.remove('is-visible');
        html.classList.remove('mm-cine-activo');
        setTimeout(function () { if (cine.parentNode) cine.parentNode.removeChild(cine); }, 1000);
      };
      /* si el telón se abre al mismo tiempo, las franjas esperan a que se abra y se quedan un poco más para leerse */
      var huboTelon = !!document.querySelector('.pp-telon');
      ola = 0; Museo.enEntrada = true;
      html.classList.add('mm-cine-activo');
      refrescarLamparas();
      function paso(t) {
        if (!t0) t0 = t;
        if (!huboTelon && document.querySelector('.pp-telon')) huboTelon = true;
        var k = Math.min(1, (t - t0) / DUR);
        if (saltar || Museo.abierto || Museo.enPortada) k = 1;
        var e = 1 - Math.pow(1 - k, 3);
        cam.fov = base + extra * (1 - e);
        cam.updateProjectionMatrix();
        cam.getWorldDirection(dir); dir.y = 0;
        if (dir.lengthSq() > 1e-6 && jugador) {
          dir.normalize();
          jugador.object3D.getWorldQuaternion(q); q.invert();
          v.copy(dir).multiplyScalar(-atras * (1 - e)).applyQuaternion(q);
          camEl.object3D.position.set(v.x, 0.24 * (1 - e), v.z);
        }
        ola = k >= 1 ? Infinity : 2 + 16 * Math.min(1, (t - t0) / 1900);
        refrescarLamparas();
        actividad(180);
        if (k < 1) { requestAnimationFrame(paso); return; }
        cam.fov = base; cam.updateProjectionMatrix();
        camEl.object3D.position.set(0, 0, 0);
        Museo.enEntrada = false; ola = Infinity;
        refrescarLamparas();
        if (huboTelon && !saltar && !Museo.abierto && !Museo.enPortada) {
          var cerrarYa = function () { clearTimeout(tCierre); window.removeEventListener('keydown', cerrarYa, true); window.removeEventListener('pointerdown', cerrarYa, true); cerrarCine(); };
          var tCierre = setTimeout(cerrarYa, 1500);
          window.addEventListener('keydown', cerrarYa, true); window.addEventListener('pointerdown', cerrarYa, true);
        } else cerrarCine();
      }
      requestAnimationFrame(paso);
      return true;
    }

    /* ------------------------------------------------------------------
       4. BOLETO DE CINE DE LA VISITA
       ------------------------------------------------------------------ */
    var Boleto = (function () {
      var velo = null, panel = null, cv = null, nota = null, abierto = false, focoPrevio = null, animando = {}, raf = 0;
      var BW = 1400, BH = 640, CORTE = 1050;

      function clave() { return 'focine-boleto-sala-' + (Museo.sala ? Museo.sala.id : 0); }
      function leer() {
        var d = null;
        try { d = JSON.parse(localStorage.getItem(clave())); } catch (e) {}
        if (!d || typeof d !== 'object') d = {};
        if (!d.inicio) d.inicio = Date.now();
        if (!Array.isArray(d.perforadas)) d.perforadas = [];
        return d;
      }
      function guardar(d) { try { localStorage.setItem(clave(), JSON.stringify(d)); } catch (e) {} }
      function obrasEnOrden() {
        var P = { personaje: 0, video: 1, cuadro: 2 };
        return Museo.obras.filter(function (el) { return el.__obra; }).sort(function (a, b) {
          var x = a.__obra, y = b.__obra;
          return (x.seccion || 1) - (y.seccion || 1) || P[x.tipoPunto] - P[y.tipoPunto] || x.ordenPunto - y.ordenPunto;
        });
      }
      function colores() {
        var cs = getComputedStyle(html), g = function (n, d) { return (cs.getPropertyValue(n) || '').trim() || d; };
        return {
          papel: g('--mm-obsidiana', '#f4ead0'), papel2: g('--mm-carbon', '#ece0c4'), tinta: g('--mm-hueso', '#2c2013'),
          suave: g('--mm-niebla', '#6b5539'), acento: g('--mm-ocre', '#a9762f'), acento2: g('--mm-tezontle', '#c9932f')
        };
      }
      function fechaLarga(ms) {
        var M = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
        var d = new Date(ms);
        return d.getDate() + ' de ' + M[d.getMonth()] + ' de ' + d.getFullYear();
      }
      function folio(ms) {
        var d = new Date(ms), z = function (n) { return (n < 10 ? '0' : '') + n; };
        return d.getFullYear() + z(d.getMonth() + 1) + z(d.getDate()) + '-' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '-' + z(d.getHours()) + z(d.getMinutes());
      }
      function espaciado(c, px) { if ('letterSpacing' in c) c.letterSpacing = px + 'px'; }

      /* Lugar de cada perforación (se reparte en uno, dos o tres renglones) */
      function rejilla(obras) {
        var x0 = 70, ancho = CORTE - 140, y0 = 326, alto = 184, n = obras.length, r = 7, cols, filas, pasoX;
        /* el menor número de renglones en el que las perforaciones no quedan diminutas */
        for (filas = 1; filas <= 6; filas++) {
          cols = Math.ceil(n / filas);
          r = Math.min(26, Math.floor((ancho / cols) / 2.62), Math.floor((alto + 16) / filas - 16) / 2);
          if (r >= 15 || filas === 6) break;
        }
        r = Math.max(5, r);
        pasoX = r * 2.62;
        var lugares = [], pasoY = r * 2 + 16, altoTotal = filas * pasoY - 16, porFila = Math.ceil(n / filas);
        pasoX = Math.min(pasoX * 1.35, (ancho - r * 2) / Math.max(1, porFila - 1));
        if (porFila === 1) pasoX = 0;
        for (var i = 0; i < n; i++) {
          var f = Math.floor(i / porFila), col = i % porFila;
          lugares.push({ x: x0 + r + col * pasoX, y: y0 + (alto - altoTotal) / 2 + r + f * pasoY, r: r });
        }
        return lugares;
      }

      function dibujar() {
        if (!cv) return;
        var c = cv.getContext('2d'), col = colores(), d = leer(), obras = obrasEnOrden();
        var sala = Museo.sala || {}, total = obras.length, vistas = 0, i;
        var W = BW, H = BH, R = 30, M = 26;
        c.setTransform(1, 0, 0, 1, 0, 0);
        c.clearRect(0, 0, W, H);
        c.globalCompositeOperation = 'source-over';

        /* papel con dos muescas donde se desprende el talón */
        c.beginPath();
        c.moveTo(R, 0); c.lineTo(CORTE - M, 0); c.arc(CORTE, 0, M, Math.PI, 0, true); c.lineTo(W - R, 0);
        c.quadraticCurveTo(W, 0, W, R); c.lineTo(W, H - R); c.quadraticCurveTo(W, H, W - R, H);
        c.lineTo(CORTE + M, H); c.arc(CORTE, H, M, 0, Math.PI, true); c.lineTo(R, H);
        c.quadraticCurveTo(0, H, 0, H - R); c.lineTo(0, R); c.quadraticCurveTo(0, 0, R, 0); c.closePath();
        var g = c.createLinearGradient(0, 0, 0, H);        /* vertical: la imagen guardada pesa mucho menos */
        g.addColorStop(0, col.papel); g.addColorStop(1, col.papel2);
        c.fillStyle = g; c.fill();
        c.save(); c.clip();
        /* grano del papel y franja de color */
        var r = azar(77);
        c.fillStyle = col.tinta;
        for (i = 0; i < 260; i++) { c.globalAlpha = 0.025 + r() * 0.035; c.fillRect(Math.round(r() * W), Math.round(r() * H), 2 + Math.round(r() * 2), 2); }
        c.globalAlpha = 1;
        var franja = c.createLinearGradient(0, 0, CORTE, 0);
        franja.addColorStop(0, col.acento); franja.addColorStop(1, col.acento2);
        c.fillStyle = franja; c.fillRect(0, 0, W, 14);
        c.fillRect(0, H - 14, W, 14);
        c.restore();
        /* doble filete */
        c.strokeStyle = col.tinta; c.globalAlpha = 0.5; c.lineWidth = 2;
        rectRedondo(c, 34, 36, CORTE - 68, H - 72, 14); c.stroke();
        rectRedondo(c, CORTE + 34, 36, W - CORTE - 68, H - 72, 14); c.stroke();
        c.globalAlpha = 0.22; c.lineWidth = 1;
        rectRedondo(c, 44, 46, CORTE - 88, H - 92, 9); c.stroke();
        c.globalAlpha = 1;
        /* línea de corte */
        c.setLineDash([5, 11]); c.lineWidth = 3; c.strokeStyle = col.tinta; c.globalAlpha = 0.45;
        c.beginPath(); c.moveTo(CORTE, M + 12); c.lineTo(CORTE, H - M - 12); c.stroke();
        c.setLineDash([]); c.globalAlpha = 1;

        /* ---- cuerpo del boleto ---- */
        var x = 70;
        c.textBaseline = 'alphabetic'; c.textAlign = 'left';
        c.fillStyle = col.acento; c.font = '700 22px ' + FUENTES.sans; espaciado(c, 5);
        c.fillText((limpiarTexto(datosMuseo().institucion) || 'Museo virtual').toUpperCase().slice(0, 52), x, 100);
        espaciado(c, 0);
        c.fillStyle = col.tinta; c.font = '600 64px ' + FUENTES.serif;
        var lin = envolverTexto(c, limpiarTexto(sala.nombre) || 'Sala', CORTE - 140, 2), y = lin.length > 1 ? 168 : 190;
        lin.forEach(function (l) { c.fillText(l, x, y); y += 70; });
        c.fillStyle = col.suave; c.font = '500 24px ' + FUENTES.sans; espaciado(c, 3);
        c.fillText('BOLETO DE VISITA  ·  SE PERFORA CON CADA OBRA', x, lin.length > 1 ? 304 : 290);
        espaciado(c, 0);

        var completa = total > 0 && obras.every(function (el) { return S3D.Progreso.visto(el.__obra.item); });
        /* ---- sello de sala completa ---- */
        if (total && completa) {
          c.save();
          c.translate(CORTE - 168, 428); c.rotate(-0.21);
          c.strokeStyle = col.acento; c.fillStyle = col.acento; c.globalAlpha = 0.88;
          c.lineWidth = 5; c.beginPath(); c.arc(0, 0, 92, 0, 6.2832); c.stroke();
          c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 80, 0, 6.2832); c.stroke();
          c.textAlign = 'center'; c.font = '700 30px ' + FUENTES.sans; espaciado(c, 4);
          c.fillText('SALA', 2, -8); c.fillText('COMPLETA', 2, 30); espaciado(c, 0);
          c.font = '600 22px ' + FUENTES.sans; c.fillText('★  ★  ★', 0, -44);
          c.restore();
        }
        /* ---- perforaciones ---- */
        var lugares = rejilla(obras), secAnt = null, huecos = [];
        for (i = 0; i < total; i++) {
          var o = obras[i].__obra, L = lugares[i], id = idObra(o.item), visto = S3D.Progreso.visto(o.item);
          var k = visto ? (animando[id] == null ? 1 : animando[id]) : 0;
          if (visto) vistas++;
          var personaje = o.tipoPunto === 'personaje' || esPersonaje(o.item);
          if (secAnt !== null && (o.seccion || 1) !== secAnt && L.r > 9) {     // marca de cambio de sección
            c.fillStyle = col.acento; c.globalAlpha = 0.75;
            c.fillRect(L.x - L.r - Math.max(4, L.r * 0.31) - 1, L.y - L.r * 0.7, 2, L.r * 1.4); c.globalAlpha = 1;
          }
          secAnt = o.seccion || 1;
          c.lineWidth = personaje ? 3.2 : 2;
          c.strokeStyle = personaje ? col.acento : col.tinta;
          c.globalAlpha = personaje ? 0.95 : 0.5;
          c.beginPath(); c.arc(L.x, L.y, L.r - 1.5, 0, 6.2832); c.stroke();
          c.globalAlpha = 1;
          if (k <= 0 && L.r >= 13) {
            c.fillStyle = col.suave; c.globalAlpha = 0.7; c.textAlign = 'center';
            c.font = '600 ' + Math.round(L.r * 0.82) + 'px ' + FUENTES.sans;
            c.fillText(String(i + 1), L.x, L.y + L.r * 0.3); c.globalAlpha = 1; c.textAlign = 'left';
          }
          if (k > 0) huecos.push({ x: L.x, y: L.y, r: (L.r - 3.5) * Math.min(1, k) });
        }
        /* sello por cada sección completa: una línea bajo sus perforaciones y "SECCIÓN N ✓" */
        var grupos = {};
        for (i = 0; i < total; i++) {
          var sn = obras[i].__obra.seccion || 1, Lg = lugares[i];
          var gq = grupos[sn] = grupos[sn] || { n: sn, completa: true, filas: {} };
          if (!S3D.Progreso.visto(obras[i].__obra.item)) gq.completa = false;
          var fy = Math.round(Lg.y), fq = gq.filas[fy] = gq.filas[fy] || { x0: Infinity, x1: -Infinity, y: Lg.y, r: Lg.r };
          fq.x0 = Math.min(fq.x0, Lg.x - Lg.r); fq.x1 = Math.max(fq.x1, Lg.x + Lg.r);
        }
        Object.keys(grupos).forEach(function (kq) {
          var gq = grupos[kq]; if (!gq.completa || Object.keys(grupos).length < 2) return;
          var ys = Object.keys(gq.filas).map(Number).sort(function (a, b) { return a - b; }), fq = gq.filas[ys[ys.length - 1]];
          var yl = fq.y + fq.r + 7;
          c.strokeStyle = col.acento; c.fillStyle = col.acento; c.lineWidth = 2.5; c.globalAlpha = 0.85;
          c.beginPath(); c.moveTo(fq.x0, yl - 4); c.lineTo(fq.x0, yl); c.lineTo(fq.x1, yl); c.lineTo(fq.x1, yl - 4); c.stroke();
          c.textAlign = 'center'; c.font = '700 ' + (fq.x1 - fq.x0 > 120 ? 15 : 13) + 'px ' + FUENTES.sans; espaciado(c, 2);
          c.fillText((fq.x1 - fq.x0 > 120 ? 'SECCIÓN ' : 'S') + gq.n + ' ✓', (fq.x0 + fq.x1) / 2, yl + 17);
          espaciado(c, 0); c.globalAlpha = 1; c.textAlign = 'left';
        });
        /* sombra interior y agujero de verdad (la imagen guardada queda perforada) */
        huecos.forEach(function (h) {
          c.fillStyle = 'rgba(0, 0, 0, 0.28)'; c.beginPath(); c.arc(h.x, h.y + 1.5, h.r + 1.5, 0, 6.2832); c.fill();
        });
        c.globalCompositeOperation = 'destination-out';
        c.fillStyle = '#000';
        huecos.forEach(function (h) { c.beginPath(); c.arc(h.x, h.y, h.r, 0, 6.2832); c.fill(); });
        c.globalCompositeOperation = 'source-over';

        /* ---- pie ---- */
        c.fillStyle = col.tinta; c.font = '600 38px ' + FUENTES.serif; c.textAlign = 'left';
        c.fillText((total ? Math.floor(vistas / total * 100) : 0) + ' % de la sala conocida', x, H - 76);
        c.fillStyle = col.suave; c.font = '500 24px ' + FUENTES.sans; c.textAlign = 'right';
        c.fillText(fechaLarga(d.inicio), CORTE - 70, H - 78);

        /* ---- talón ---- */
        var tx = (CORTE + W) / 2;
        c.textAlign = 'center';
        c.fillStyle = col.acento; c.font = '700 20px ' + FUENTES.sans; espaciado(c, 6);
        c.fillText('SALA', tx + 3, 108);
        espaciado(c, 0);
        c.fillStyle = col.tinta; c.font = '600 168px ' + FUENTES.serif;
        c.fillText(numeroSala(sala.id), tx, 262);
        c.fillStyle = col.suave; c.font = '500 22px ' + FUENTES.sans; espaciado(c, 3);
        c.fillText('ADMITE UNA VISITA', tx + 2, 312);
        espaciado(c, 0);
        /* código de barras decorativo, distinto en cada boleto */
        var texto = folio(d.inicio), rb = azar(parseInt(texto.replace(/\D/g, '').slice(-9), 10) || 7), bx = CORTE + 74, fin = W - 74;
        c.fillStyle = col.tinta;
        while (bx < fin) { var bw = 2 + Math.floor(rb() * 4) * 2; if (bx + bw > fin) break; c.fillRect(bx, 392, bw, 96); bx += bw + 3 + Math.floor(rb() * 3) * 2; }
        c.font = '500 21px ui-monospace, "SF Mono", Menlo, Consolas, monospace';
        c.fillText('N.º ' + texto, tx, 528);
        c.fillStyle = col.suave; c.font = '500 20px ' + FUENTES.sans;
        c.fillText(horaVisita(d.inicio), tx, H - 76);

        cv.setAttribute('aria-label', 'Boleto de la sala ' + numeroSala(sala.id) + ', ' + (limpiarTexto(sala.nombre) || '') + '. ' + (total ? Math.floor(vistas / total * 100) : 0) + ' % de la sala conocida.' + (total && vistas >= total ? ' Sala completa.' : ''));
        return { vistas: vistas, total: total, lugares: lugares, obras: obras };
      }
      function horaVisita(ms) {
        var d = new Date(ms), m = d.getMinutes();
        return 'Visita iniciada a las ' + d.getHours() + ':' + (m < 10 ? '0' : '') + m;
      }

      /* Las obras conocidas desde la última vez se perforan una por una */
      function perforarNuevas() {
        var d = leer(), obras = obrasEnOrden(), nuevas = [];
        obras.forEach(function (el) {
          var id = idObra(el.__obra.item);
          if (S3D.Progreso.visto(el.__obra.item) && d.perforadas.indexOf(id) < 0) nuevas.push(id);
        });
        d.perforadas = obras.filter(function (el) { return S3D.Progreso.visto(el.__obra.item); }).map(function (el) { return idObra(el.__obra.item); });
        guardar(d);
        if (!nuevas.length || calmada()) { animando = {}; return dibujar(); }
        animando = {};
        nuevas.forEach(function (id) { animando[id] = 0; });
        var info = dibujar(), t0 = 0, sonadas = {};
        cancelAnimationFrame(raf);
        var cada = Math.min(170, 1500 / nuevas.length);
        var paso = function (t) {
          if (!abierto) { animando = {}; return; }
          if (!t0) t0 = t + 520;                       // espera a que el boleto termine de entrar
          var vivo = false;
          nuevas.forEach(function (id, i) {
            var k = (t - t0 - i * cada) / 230;
            if (k < 1) vivo = true;
            if (k > 0 && !sonadas[id]) { sonadas[id] = true; Sonido.ui(); confeti(info, id); }
            animando[id] = k <= 0 ? 0 : (k >= 1 ? 1 : 1 - Math.pow(1 - k, 3) + Math.sin(k * 3.1416) * 0.18);
          });
          dibujar();
          if (vivo) raf = requestAnimationFrame(paso); else animando = {};
        };
        raf = requestAnimationFrame(paso);
        return info;
      }
      /* el papelito que salta al perforar */
      function confeti(info, id) {
        if (!info || !cv || !cv.parentNode) return;
        for (var i = 0; i < info.obras.length; i++) {
          if (idObra(info.obras[i].__obra.item) !== id) continue;
          var L = info.lugares[i], caja = cv.getBoundingClientRect(), k = caja.width / BW, col = colores();
          var p = document.createElement('span');
          p.className = 'mm-boleto__confeti';
          p.style.left = (L.x * k - 4) + 'px'; p.style.top = (L.y * k - 4) + 'px';
          p.style.background = col.papel;
          p.style.setProperty('--dx', Math.round((Math.random() - 0.5) * 60) + 'px');
          cv.parentNode.appendChild(p);
          setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
          return;
        }
      }

      function nombreArchivo() { return 'boleto-sala-' + numeroSala(Museo.sala ? Museo.sala.id : 0) + '.png'; }
      function comoArchivo(listo) {
        animando = {}; cancelAnimationFrame(raf); dibujar();
        try {
          cv.toBlob(function (blob) { listo(blob); }, 'image/png');
        } catch (e) { listo(null); }
      }
      function decir(t) { if (nota) nota.textContent = t; if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar(t); }
      function guardarImagen() {
        comoArchivo(function (blob) {
          if (!blob) { decir('No se pudo crear la imagen en este navegador.'); return; }
          var url = URL.createObjectURL(blob), a = document.createElement('a');
          a.href = url; a.download = nombreArchivo();
          document.body.appendChild(a); a.click(); a.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
          decir('Imagen guardada como ' + nombreArchivo() + '.');
        });
      }
      function compartir() {
        comoArchivo(function (blob) {
          if (!blob) { decir('No se pudo crear la imagen en este navegador.'); return; }
          var archivo;
          try { archivo = new File([blob], nombreArchivo(), { type: 'image/png' }); } catch (e) { archivo = null; }
          var sala = Museo.sala || {}, n = S3D.Progreso.cuantas(), t = S3D.Progreso.total();
          var texto = 'Conocí el ' + (t ? Math.floor(n / t * 100) : 0) + ' % de la sala «' + (limpiarTexto(sala.nombre) || '') + '» — ' + (limpiarTexto(datosMuseo().institucion) || 'Museo virtual');
          if (archivo && navigator.canShare && navigator.canShare({ files: [archivo] })) {
            navigator.share({ files: [archivo], title: 'Mi boleto de la visita', text: texto }).catch(function () {});
          } else guardarImagen();
        });
      }
      function puedeCompartir() {
        try { return !!(navigator.share && navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); }
        catch (e) { return false; }
      }

      function crear() {
        estilos();
        velo = document.createElement('div');
        velo.className = 'mm-boleto-velo';
        velo.addEventListener('click', cerrar);
        document.body.appendChild(velo);
        panel = document.createElement('section');
        panel.className = 'mm-boleto';
        panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-modal', 'true'); panel.setAttribute('aria-labelledby', 'mm-boleto-t');
        panel.innerHTML = '<header class="mm-boleto__cab"><div><p></p><h2 id="mm-boleto-t">Tu boleto de la visita</h2></div>' +
          '<button type="button" class="mm-boleto__cerrar" aria-label="Cerrar el boleto"><svg width="16" height="16" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3l12 12M15 3L3 15" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></header>' +
          '<div class="mm-boleto__papel"><canvas role="img" width="' + BW + '" height="' + BH + '"></canvas></div>' +
          '<p class="mm-boleto__nota" role="status"></p>' +
          '<div class="mm-boleto__acciones">' +
            '<button type="button" class="is-principal" data-b="guardar"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7 10.5l5 5 5-5M5 20h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Guardar imagen</button>' +
            (puedeCompartir() ? '<button type="button" data-b="compartir"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="6" cy="12" r="2.6" fill="currentColor"/><circle cx="18" cy="6" r="2.6" fill="currentColor"/><circle cx="18" cy="18" r="2.6" fill="currentColor"/><path d="M8.2 10.9l7.6-3.8M8.2 13.1l7.6 3.8" stroke="currentColor" stroke-width="1.9"/></svg>Compartir</button>' : '') +
            '<button type="button" data-b="cerrar">Seguir en la sala</button>' +
          '</div>';
        document.body.appendChild(panel);
        cv = panel.querySelector('canvas'); nota = panel.querySelector('.mm-boleto__nota');
        panel.querySelector('.mm-boleto__cab p').textContent = 'Sala ' + numeroSala(Museo.sala ? Museo.sala.id : 0);
        panel.addEventListener('click', function (e) {
          var b = e.target.closest('[data-b], .mm-boleto__cerrar');
          if (!b) return;
          var que = b.getAttribute('data-b');
          Sonido.ui();
          if (que === 'guardar') guardarImagen(); else if (que === 'compartir') compartir(); else cerrar();
        });
        panel.addEventListener('keydown', function (e) {
          if (e.key === 'Escape' || e.code === 'KeyT') { e.preventDefault(); cerrar(); }
          else if (e.key === 'Tab') {
            var f = panel.querySelectorAll('button'), pri = f[0], ult = f[f.length - 1];
            if (e.shiftKey && document.activeElement === pri) { e.preventDefault(); ult.focus(); }
            else if (!e.shiftKey && document.activeElement === ult) { e.preventDefault(); pri.focus(); }
          }
          e.stopPropagation();
        });
        panel.addEventListener('keyup', function (e) { e.stopPropagation(); });
        ['mousedown', 'touchstart', 'wheel', 'contextmenu'].forEach(function (n) { panel.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true }); });
      }
      function abrir() {
        if (abierto || Museo.abierto || Museo.enPortada || !Museo.obras.length) return;
        if (!panel) crear();
        abierto = true;
        focoPrevio = document.activeElement;
        if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
        pausarJugador(true);
        if (cv.width !== BW) { cv.width = BW; cv.height = BH; }
        var info = perforarNuevas() || { vistas: 0, total: 0 };
        var falta = info.total - info.vistas;
        var texto = !info.total ? '' : falta <= 0 ? '¡Boleto completo! Conociste el 100 % de esta sala.'
          : info.vistas === 0 ? 'Se perfora con cada obra que conoces. Todavía no abres ninguna ficha.'
          : 'Se perfora con cada obra que conoces. Llevas el ' + Math.floor(info.vistas / info.total * 100) + ' % de la sala.';
        nota.textContent = texto;
        requestAnimationFrame(function () {
          if (!abierto) return;
          velo.classList.add('is-visible'); panel.classList.add('is-visible');
          setTimeout(function () { if (abierto) panel.querySelector('[data-b="guardar"]').focus({ preventScroll: true }); }, 90);
        });
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined') S3D.Voz.anunciar('Tu boleto de la visita. ' + texto + ' Puedes guardar la imagen. Escape para cerrar.');
      }
      function cerrar() {
        if (!abierto) return;
        abierto = false;
        cancelAnimationFrame(raf); animando = {};
        velo.classList.remove('is-visible'); panel.classList.remove('is-visible');
        if (!Museo.abierto && !Museo.enPortada && !(typeof S3D.Menu !== 'undefined' && S3D.Menu.abierto()) && !(typeof S3D.Indice !== 'undefined' && S3D.Indice.abierto())) pausarJugador(false);
        if (panel.contains(document.activeElement)) document.activeElement.blur();
        if (focoPrevio && focoPrevio.focus && focoPrevio !== document.body && document.body.contains(focoPrevio)) focoPrevio.focus({ preventScroll: true });
        setTimeout(function () { if (!abierto && cv) { cv.width = cv.height = 1; } }, 600);     // libera la memoria del dibujo
      }
      window.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && abierto) { e.stopPropagation(); cerrar(); }
      }, true);
      return { abrir: abrir, cerrar: cerrar, abierto: function () { return abierto; }, alternar: function () { if (abierto) cerrar(); else abrir(); } };
    })();

    /* ------------------------------------------------------------------ */
    function iniciar(esc) {
      escena = esc;
      /* la cámara alcanza todo el valle aunque el visitante salga del museo (la nitidez de cerca no cambia) */
      var camEl = esc.querySelector('[camera]');
      if (camEl && CONFIG.cielo !== false) camEl.setAttribute('camera', 'far', 1500);
      estilos();
      ponerFase(true);
      ultimaHora = performance.now();
      var modelo = document.getElementById('museo-modelo');
      var luces = function () { setTimeout(ajustarLuces, 700); setTimeout(ajustarLuces, 3200); setTimeout(function () { try { prepararExterior(); } catch (e) { console.warn('[Sala 3D] Terreno de afuera no disponible:', e); } }, 250); };
      if (modelo) { if (modelo.getObject3D('mesh')) luces(); else modelo.addEventListener('model-loaded', luces, { once: true }); }
      else luces();
      document.addEventListener('focine-animaciones', function () {
        if (calmada()) { terminarEscritura(); soltarVideo(); citas.forEach(function (ci) { if (ci.estado !== 'lista') { pintarCita(ci, null); ci.malla.visible = true; ci.estado = 'lista'; } }); }
        refrescarLamparas(); actividad(600);
      });
      document.addEventListener('focine-a11y', function () { refrescarLamparas(); actividad(400); });
      document.addEventListener('visibilitychange', function () { if (document.hidden) soltarVideo(); else { ultimaHora = 0; } });
    }

    return {
      iniciar: iniciar,
      portada: function () { ola = (fija() || calmada()) ? Infinity : 0; },
      entrada: entrada,
      lampara: lampara, pasoLuz: pasoLuz, pintarLuz: pintarLuz,
      colorHalo: function () { return fase.halo; },
      colorPolvo: function () { return fase.polvo; },
      polvo: function (mat) { polvoMat = mat; if (S3D.MODO !== 'digital') mat.color.set(fase.polvo); },
      modo: function () {
        if (polvoMat) polvoMat.color.set(S3D.MODO === 'digital' ? '#7fe9df' : fase.polvo);
        citas.forEach(function (ci) { if (ci.estado === 'lista') { try { pintarCita(ci, null); ci.tex.needsUpdate = true; } catch (e) {} } });
        terminarEscritura();
      },
      cuadro: cuadro, tick: tick,
      escribir: escribir,
      cita: function (el, item, dim) { setTimeout(function () { try { ponerCita(el, item, dim); } catch (e) { console.warn('[Sala 3D] Frase en la pared no disponible:', e); } }, 500); },
      piso: function (colocadas) { try { piso(colocadas); } catch (e) { console.warn('[Sala 3D] Años en el piso no disponibles:', e); } },
      boleto: function () { Boleto.alternar(); },
      boletoAbierto: function () { return Boleto.abierto(); },
      fase: function () { return faseClave; },
      /* dic. 2026: la hora (real, o la de prueba de ?debug=1) en horas con decimales: la usan las rutinas de la gente */
      hora: function () { return horaLocal(); },
      /* dic. 2026: lo usa el Entorno para las sombras reales del sol (dónde está el terreno y qué proyecta sombra) */
      exterior: function () {
        return { listo: !!(ext.listo && (sueloMalla || baseMalla)), cx: ext.cx, cz: ext.cz, caja: ext.caja,
          sueloY: sueloMalla ? sueloMalla.position.y : baseMalla ? baseMalla.position.y + 0.04 : ext.pisoY - 0.05,
          plantas: plantasMalla, bardas: bardasMalla };
      },
      /* calidad baja o "Quitar plantas de afuera": magueyes, nopales y pirules dejan de dibujarse */
      verPlantas: function (si) { plantasVisibles = si !== false; if (plantasMalla) plantasMalla.visible = plantasVisibles; },
      /* lo usa el Entorno: clima (repinta cielo, valle y luz solo si cambió), estación, luna y terreno de afuera */
      clima: function (cv) {
        var n = { nubes: Math.max(0, Math.min(1, +cv.nubes || 0)), lluvia: Math.max(0, Math.min(1, +cv.lluvia || 0)), niebla: Math.max(0, Math.min(1, +cv.niebla || 0)) };
        if (Math.abs(n.nubes - climaV.nubes) < 0.08 && Math.abs(n.lluvia - climaV.lluvia) < 0.08 && Math.abs(n.niebla - climaV.niebla) < 0.1) return false;
        climaV = n; paletaCache = {};
        if (escena && faseClave) ponerFase(true);
        return true;
      },
      estacion: estacionActual,
      faseLunar: faseLunar,
      /* DEPURACIÓN: poner otra hora (en horas, 18.5 = 6:30 pm) o null para volver a la real. Cambia en vivo la luz,
         el cielo, el sol, la luna y la luz que entra por puertas y ventanas. Devuelve la parte del día. */
      probarHora: function (h) {
        horaPrueba = h == null || !isFinite(+h) ? null : ((+h % 24) + 24) % 24;
        ponerFase(true);
        ASTRO.t = 0; ASTRO.uSol = -1;                                   /* el sol y la luna se recolocan en el siguiente cuadro */
        try { if (S3D.Entorno && S3D.Entorno.refrescarLuz) S3D.Entorno.refrescarLuz(); } catch (e) {}
        return faseClave;
      },
      horaPrueba: function () { return horaPrueba; },
      horaTexto: horaTexto,
      /* el tono de la hora para la luz general (color y cuánto se mezcla; 0 = neutra) */
      tinteHora: function () { return { color: TINTE, mezcla: TINTE ? mezclaHora : 0 }; },
      /* dónde están el sol y la luna ahora (los usa el Entorno para la luz que entra por puertas y ventanas) */
      astros: astros,
      haciaAstro: haciaAstro,
      exterior: function () { return ext; }
    };
  })(); S3D.Vida = Vida;
});
