/* escena/sala-viva.js
   LA SALA VIVA (para todas las salas)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 16467–18135).
   Comparte con otros archivos: SalaViva.
   Usa de otros archivos: actividad, limpiarTexto, esPersonaje, esAudio, esVideo, factorTiempo, mostrarAviso, sinRaycast, conViento, rayoNuevo, CONFIG, DEPURAR, Museo, Sonido, Vida, RayoRapido, Huellas, Voz, Habitada.
   Se leen siempre al día desde S3D: A11Y, MODO, Cartas, Maqueta.
*/
SalaPartes.parte('escena/sala-viva', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      esAudio = S3D.esAudio, esVideo = S3D.esVideo, factorTiempo = S3D.factorTiempo,
      mostrarAviso = S3D.mostrarAviso, sinRaycast = S3D.sinRaycast, conViento = S3D.conViento,
      rayoNuevo = S3D.rayoNuevo;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, Museo = S3D.Museo, Sonido = S3D.Sonido, Vida = S3D.Vida,
      RayoRapido = S3D.RayoRapido, Huellas = S3D.Huellas, Voz = S3D.Voz, Habitada = S3D.Habitada;

  /* ======================================================================
     LA SALA VIVA (para todas las salas)
       1. SUELO: un rayo hacia abajo cada medio segundo dice qué pisas (madera, piedra o
          tierra) y los pasos suenan distinto. Se reconoce por el nombre del material del
          .glb (madera, wood, piso… / piedra, tile, stone… / tierra, earth, pasto…) o por su
          color. CONFIG.pisos: { "NombreDelMaterial": "madera" } lo fuerza.
       2. SONIDO DE CADA SECCIÓN: un fondo muy bajito según el tema de la sección (se lee de su
          nombre, su descripción y sus obras): campanas en la iglesia, murmullo y pregones en
          el tianguis, gallos y burros en el campo, salón de clases, fogón y hierbas en salud,
          cohetes en la fiesta y, si no hay tema, el proyector del archivo. Sube al acercarte,
          baja al alejarte y se apaga con el sonido de la sala o "Silenciar sonidos".
       3. CALENDARIO DEL VALLE: del 28 de octubre al 2 de noviembre (Día de Muertos), del 12 de
          diciembre al 6 de enero (posadas) y en septiembre (fiestas patrias) los letreros de
          estación se adornan solos (papel picado, cempasúchil y velas; estrellas y faroles;
          banderines tricolor) y un aviso cuenta la tradición. ?temporada=muertos|posadas|patrias
          lo fuerza para probar; ?temporada=ninguna lo quita. "Quitar adornos" lo apaga.
       4. UN VISITANTE RECUERDA: de vez en cuando, uno de los visitantes de otra época que mira
          una obra dice una frase corta sobre ella, en un globo con el diseño de los avisos
          (y con voz si tienes "Leer en voz alta").
     ====================================================================== */
  var SalaViva = (function () {
    var html = document.documentElement, escena = null, jugador = null, listo = false;
    var V = new THREE.Vector3(), ABAJO = new THREE.Vector3(0, -1, 0);
    function sinAdornos() { return html.classList.contains('a11y-sin-adornos'); }
    function contrasteAlto() { return html.classList.contains('a11y-contraste-alto'); }
    function escala() { var c = jugador && jugador.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }
    function pos() { if (!jugador) return null; jugador.object3D.getWorldPosition(V); return V; }

    /* ------------------------------------------------------------------ 1. SUELO */
    var Suelo = (function () {
      var rayo = null, cache = {}, ult = { x: 1e9, z: 1e9 }, lienzo = null;
      function porNombre(n) {
        n = String(n || '').toLowerCase();
        var forzado = CONFIG.pisos && (CONFIG.pisos[n] || CONFIG.pisos[n.replace(/\.\d+$/, '')]);
        if (forzado) return forzado;
        if (/madera|wood|oak|roble|parquet|veneer|duela|tabla|piso/.test(n)) return 'madera';
        if (/tierra|earth|dirt|soil|pasto|grass|cesped|césped|rammed|arena|sand|ground/.test(n)) return 'tierra';
        if (/piedra|stone|tile|baldosa|laja|marmol|mármol|concret|cement|brick|ladrillo|terracot|adoqu|cantera/.test(n)) return 'piedra';
        return '';
      }
      function porColor(mat) {
        try {
          var img = mat.map && mat.map.image, r = 0.6, g = 0.6, b = 0.6;
          if (img && (img.width || img.videoWidth)) {
            lienzo = lienzo || document.createElement('canvas'); lienzo.width = lienzo.height = 8;
            var c = lienzo.getContext('2d', { willReadFrequently: true }); c.drawImage(img, 0, 0, 8, 8);
            var d = c.getImageData(0, 0, 8, 8).data, n = 0; r = g = b = 0;
            for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
            r /= n * 255; g /= n * 255; b /= n * 255;
          } else if (mat.color) { r = mat.color.r; g = mat.color.g; b = mat.color.b; }
          var mx = Math.max(r, g, b), mn = Math.min(r, g, b), sat = mx ? (mx - mn) / mx : 0;
          if (g > r && g > b && sat > 0.2) return 'tierra';                 /* verde: pasto */
          if (r > g && g > b && sat > 0.25) return mx < 0.55 ? 'madera' : 'tierra';   /* café: madera o tierra */
          return 'piedra';
        } catch (e) { return 'piedra'; }
      }
      function tipoDe(mat) {
        if (!mat) return 'piedra';
        if (cache[mat.uuid]) return cache[mat.uuid];
        var t = porNombre(mat.name) || porColor(mat);
        cache[mat.uuid] = t;
        return t;
      }
      var memoria = new Map();
      function revisar() {
        var p = pos(); if (!p) return;
        if (Math.hypot(p.x - ult.x, p.z - ult.z) < 0.25) return;
        ult.x = p.x; ult.z = p.z;
        /* RENDIMIENTO: lo que hay bajo cada casilla de 1.2 m se pregunta una sola vez */
        var clave = Math.round(p.x / 1.2) + ':' + Math.round(p.z / 1.2), ya = memoria.get(clave);
        if (ya) { Sonido.superficie(ya); return; }
        if (RayoRapido.listo()) {
          var hs = RayoRapido.lanzar(p.x, p.y + 0.5, p.z, 0, -1, 0, 40, function (o) { for (var n = o; n; n = n.parent) if (n.name && /vitrina/i.test(n.name)) return true; return /viga|techo/i.test(o.name || ''); });
          if (hs) { var mr = Array.isArray(hs.object.material) ? hs.object.material[hs.materialIndex] || hs.object.material[0] : hs.object.material, tr = tipoDe(mr); memoria.set(clave, tr); Sonido.superficie(tr); }
          return;
        }
        RayoRapido.preparar();
        var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'); if (!o3) return;
        rayo = rayo || rayoNuevo();
        rayo.set(V.set(p.x, p.y + 0.5, p.z), ABAJO); rayo.near = 0; rayo.far = 40;
        var g; try { g = rayo.intersectObject(o3, true); } catch (e) { return; }
        for (var i = 0; i < g.length; i++) {
          var m = Array.isArray(g[i].object.material) ? g[i].object.material[g[i].face && g[i].face.materialIndex || 0] : g[i].object.material;
          if (!m || m.visible === false) continue;
          if (/vitrina|viga|techo/i.test(g[i].object.name || '')) continue;
          var tp = tipoDe(m);
          if (memoria.size > 6000) memoria.clear();
          memoria.set(clave, tp);
          Sonido.superficie(tp);
          return;
        }
      }
      return { revisar: revisar };
    })();

    /* ------------------------------------------------------------------ 2. SONIDO DE CADA SECCIÓN */
    var Ambiente = (function () {
      var REGLAS = [
        ['iglesia', /iglesia|templo|capilla|parroquia|religios|mayordom|santo|santa |virgen|misa|campana|cofrad|cristian|fe\b/g],
        ['tianguis', /comerci|tianguis|mercado|tienda|venta|vend[ií]a|negocio|plaza|pulque|arriero|econom/g],
        ['campo', /faena|campo|cosecha|agr[ií]col|maguey|milpa|ganad|burro|campesin|siembra|jag[uü]ey|cerro|terreno|tierra|rancho|hacienda/g],
        ['escuela', /educa|escuela|maestr|profesor|alumn|aula|ense[ñn]|lectura|libro|biblioteca|estudi/g],
        ['salud', /salud|partera|parto|curander|sobador|huesera|m[eé]dic|sanador|temazcal|hierba|enfermer|cuidad/g],
        ['fiesta', /fiesta|celebra|danza|muertos|espiga|torito|carnaval|m[uú]sica|banda|cohete|feria|patronal/g]
      ];
      var temas = {}, temasN = -1, secs = null, secsN = -1, motor = null, temaActual = '', secActual = 0, temaPendiente = '', temaDesde = 0;
      function textoSemblanza(x) { return Array.isArray(x) ? x.join(' ') : String(x || ''); }
      function secciones() {
        var n = (Museo.obras || []).length;
        if (secs && secsN === n) return secs;
        var m = {};
        (Museo.obras || []).forEach(function (el) {
          if (!el || !el.__obra || !el.object3D) return;
          var s = el.__obra.seccion || 1, q = m[s] || (m[s] = { num: s, x: 0, z: 0, n: 0, r: 0, obras: [] });
          el.object3D.getWorldPosition(V); q.x += V.x; q.z += V.z; q.n++; q.obras.push({ x: V.x, z: V.z, it: el.__obra.item });
        });
        secs = Object.keys(m).map(function (k) {
          var q = m[k]; q.x /= q.n; q.z /= q.n;
          q.obras.forEach(function (o) { q.r = Math.max(q.r, Math.hypot(o.x - q.x, o.z - q.z)); });
          return q;
        });
        secsN = n; temas = {};
        return secs;
      }
      function temaDe(q) {
        if (temas[q.num] != null) return temas[q.num];
        var info = Museo.sala && Museo.sala.infoSecciones && Museo.sala.infoSecciones[q.num], txt = '';
        if (info) txt += ' ' + (info.nombre || '') + ' ' + (info.nombre || '') + ' ' + (info.descripcion || '');   /* el nombre pesa doble */
        q.obras.forEach(function (o) { var it = o.it || {}; txt += ' ' + (it.titulo || '') + ' ' + (it.rol || '') + ' ' + (it.tema || '') + ' ' + textoSemblanza(it.semblanza).slice(0, 500) + ' ' + textoSemblanza(it.descripcion).slice(0, 160); });
        txt = txt.toLowerCase();
        var mejor = 'archivo', max = 0;
        REGLAS.forEach(function (r) { var k = (txt.match(r[1]) || []).length; if (k > max) { max = k; mejor = r[0]; } });
        var forzado = Museo.sala && Museo.sala.sonidos && Museo.sala.sonidos[q.num];   /* data.js: sonidos: { 2: "iglesia" } */
        temas[q.num] = forzado || mejor;
        return temas[q.num];
      }
      /* ---------- el sonido de cada sección (solo uno a la vez) ---------- */
      /* SONIDO DE CADA SECCIÓN, REAL E INMERSIVO: nada de melodías inventadas. Cada tema es el ambiente
         que de verdad se oiría en ese lugar, bajito y con distancia:
           iglesia  → la nave grande y callada, un rezo apenas audible y la campana de bronce afuera
           tianguis → el gentío que platica, monedas, cajas de madera, un pregón lejano y algún perro
           campo    → viento con ráfagas, pájaros de distintas especies (grillos de noche), cencerros y cascos
           escuela  → el salón: murmullo de niños, gis en el pizarrón, sillas, hojas y la campana de mano
           salud    → el fogón que chisporrotea, la olla que hierve y los pájaros del patio
           fiesta   → la fiesta del pueblo a lo lejos: gente, banda muy lejana y cohetes con su eco en los cerros
           archivo  → el proyector (su traqueteo de 24 cuadros), su motor, hojas y una máquina de escribir
         El sonido sale DEL LADO de la sección (izquierda/derecha según hacia dónde miras), se apaga
         en los agudos y gana eco al alejarte, como en la vida real. */
      function blancoDe(ctx) {
        if (window.FocineAudio && FocineAudio.ruido && ctx === FocineAudio.contexto()) return FocineAudio.ruido('blanco');
        if (ctx.__mmBlanco) return ctx.__mmBlanco;
        var N = Math.floor(ctx.sampleRate * 1.5), b = ctx.createBuffer(1, N, ctx.sampleRate), d = b.getChannelData(0);
        for (var i = 0; i < N; i++) d[i] = Math.random() * 2 - 1;
        return (ctx.__mmBlanco = b);
      }
      function crearMotor(tema, n) {
        var ctx = n.ctx, sal = ctx.createGain(), fuentes = [], timers = [], vivo = true, BL = blancoDe(ctx);
        /* cadena de distancia: aire (quita agudos con la distancia) → lado (paneo) → bus */
        var aire = ctx.createBiquadFilter(); aire.type = 'lowpass'; aire.frequency.value = 9000; aire.Q.value = 0.5;
        var lado = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        sal.gain.value = 0.0001; sal.connect(aire);
        if (lado) { aire.connect(lado); lado.connect(n.suave || n.destino); } else aire.connect(n.suave || n.destino);
        var envio = ctx.createGain(); envio.gain.value = 0.5;
        if (n.eco) { sal.connect(envio); envio.connect(n.eco); }
        function azar(a, b) { return a + Math.random() * (b - a); }
        function elige(L) { return L[Math.floor(Math.random() * L.length)]; }
        /* salida de un sonido: seco + su parte de eco (lo lejano lleva más) */
        function salida(eco, corte) {
          var g = ctx.createGain(), dest = sal;
          if (corte) { var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = corte; f.Q.value = 0.4; f.connect(sal); dest = f; }
          g.connect(dest);
          if (n.eco && eco) { var w = ctx.createGain(); w.gain.value = eco; g.connect(w); w.connect(n.eco); }
          return g;
        }
        function capa(filtros, vol, blanco) {         /* ruido continuo filtrado */
          var src = ctx.createBufferSource(); src.buffer = blanco ? BL : n.ruido; src.loop = true; src.start(ctx.currentTime, Math.random());
          var nodo = src; filtros.forEach(function (f) { var bq = ctx.createBiquadFilter(); bq.type = f[0]; bq.frequency.value = f[1]; bq.Q.value = f[2] || 0.7; nodo.connect(bq); nodo = bq; });
          var g = ctx.createGain(); g.gain.value = vol; nodo.connect(g); g.connect(sal); fuentes.push(src);
          return g;
        }
        function vaiven(g, base, min, max, cada) {    /* un volumen que va y viene al azar (ráfagas, gente) */
          timers.push(setInterval(function () { if (vivo) g.gain.setTargetAtTime(base * azar(min, max), ctx.currentTime, cada / 1000 * 0.6); }, cada));
        }
        function env(g, t, vol, ataque, dur) {
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + ataque); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        }
        /* --- piezas de sonido real --- */
        function golpe(t, vol, frec, Q, dur, eco, corte) {   /* un impulso de ruido filtrado: madera, gis, hoja, chispa */
          var src = ctx.createBufferSource(); src.buffer = BL;
          var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = frec; bp.Q.value = Q || 1;
          var g = ctx.createGain(); env(g, t, vol, 0.002, dur);
          src.connect(bp); bp.connect(g); g.connect(salida(eco == null ? 0.3 : eco, corte)); src.start(t, Math.random(), dur + 0.03);
        }
        function sordo(t, vol, frec, dur, eco) {             /* golpe grave: caja, casco, pisada */
          var src = ctx.createBufferSource(); src.buffer = n.ruido;
          var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = frec;
          var g = ctx.createGain(); env(g, t, vol, 0.004, dur);
          src.connect(lp); lp.connect(g); g.connect(salida(eco == null ? 0.3 : eco)); src.start(t, Math.random(), dur + 0.05);
        }
        /* fricción de verdad (madera que cruje, silla que se arrastra, bisagra): muchos micro-golpes
           seguidos, cada vez más juntos o más separados, que hacen resonar el cuerpo del objeto */
        function friccion(t, dur, tasa0, tasa1, vol, cuerpos, eco) {
          if (window.FocineAudio && ctx === FocineAudio.contexto() && !FocineAudio.cupo('ambiente', dur)) return;
          var ent = ctx.createGain(), out = salida(eco == null ? 0.4 : eco);
          cuerpos.forEach(function (c) { var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = c[0] * azar(0.95, 1.05); bp.Q.value = c[1]; var gg = ctx.createGain(); gg.gain.value = c[2]; ent.connect(bp); bp.connect(gg); gg.connect(out); });
          /* los micro-golpes se escriben en UNA grabación corta (antes era una pieza de sonido por golpe:
             hasta 320 a la vez, y en teléfonos eso hacía tronar la bocina) */
          var tt = t, fin = t + dur, k = 0, sr = ctx.sampleRate, N = Math.ceil((dur + 0.02) * sr), buf = ctx.createBuffer(1, N, sr), dd = buf.getChannelData(0), L4 = Math.max(1, Math.round(0.004 * sr));
          while (tt < fin && k < 160) {
            var x = (tt - t) / dur, tasa = tasa0 + (tasa1 - tasa0) * x, a = Math.sin(Math.PI * Math.min(1, x * 1.15)) * azar(0.5, 1), i0 = Math.round((tt - t) * sr), amp = vol * a;
            for (var j = 0; j < L4 && i0 + j < N; j++) dd[i0 + j] += (Math.random() * 2 - 1) * amp;
            tt += (1 / tasa) * azar(0.7, 1.35); k++;
          }
          var s = ctx.createBufferSource(); s.buffer = buf; s.connect(ent); s.start(t);
          s.onended = function () { try { s.disconnect(); ent.disconnect(); } catch (e) {} };
        }
        /* metal real: parciales que NO son armónicos (campana, cencerro, moneda) + el golpe del badajo */
        function metal(t, f, parciales, vol, eco, corte) {
          var out = salida(eco == null ? 0.5 : eco, corte);
          parciales.forEach(function (p) {
            var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = f * p[0] * azar(0.998, 1.002);
            env(g, t, vol * p[1], 0.002, p[2]); o.connect(g); g.connect(out); o.start(t); o.stop(t + p[2] + 0.05);
          });
          golpe(t, vol * 0.5, f * 3, 2, 0.015, eco, corte);
        }
        var CAMPANA = [[0.5, 0.45, 9], [1, 1, 7], [1.19, 0.45, 5], [1.5, 0.3, 4], [2, 0.32, 3.2], [2.51, 0.12, 2.2], [2.66, 0.1, 1.8], [4.07, 0.05, 1.1]];
        var CENCERRO = [[1, 1, 0.5], [1.48, 0.6, 0.35], [2.12, 0.4, 0.25], [2.94, 0.25, 0.18], [3.6, 0.12, 0.12]];
        var MONEDA = [[1, 1, 0.35], [2.76, 0.5, 0.22], [5.4, 0.25, 0.12]];
        /* voz lejana sin palabras (pregón, gallo, perro): una fuente de cuerdas vocales y sus resonancias */
        function voz(t, f0, curva, formantes, dur, vol, eco, corte) {
          var o = ctx.createOscillator(), g = ctx.createGain(), out = salida(eco == null ? 0.7 : eco, corte || 1600);
          o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * curva[0], t);
          for (var i = 1; i < curva.length; i++) o.frequency.linearRampToValueAtTime(f0 * curva[i], t + dur * i / (curva.length - 1));
          var vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = azar(4.5, 6); vg.gain.value = f0 * 0.012; vib.connect(vg); vg.connect(o.frequency);
          formantes.forEach(function (F) { var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = F[2] || 6; bp.frequency.setValueAtTime(F[0], t); bp.frequency.linearRampToValueAtTime(F[1], t + dur); var fg = ctx.createGain(); fg.gain.value = F[3] || 1; o.connect(bp); bp.connect(fg); fg.connect(g); });
          g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + Math.min(0.08, dur * 0.2)); g.gain.setValueAtTime(vol * 0.85, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
          g.connect(out); o.start(t); vib.start(t); o.stop(t + dur + 0.05); vib.stop(t + dur + 0.05);
        }
        /* pájaros de verdad: tres cantos distintos (silbido que sube, trino rápido y "fí-o") */
        function pajaro(t, vol, corte) {
          var out = salida(0.35, corte || 7000), o = ctx.createOscillator(), g = ctx.createGain(), especie = Math.random();
          o.type = 'sine'; g.gain.value = 0.0001; o.connect(g); g.connect(out);
          var tt = t;
          if (especie < 0.35) {                       /* silbido que sube con un temblor */
            var f = azar(2200, 3000), k = 1 + Math.floor(Math.random() * 3), vib = ctx.createOscillator(), vg = ctx.createGain();
            vib.frequency.value = azar(28, 40); vg.gain.value = f * 0.03; vib.connect(vg); vg.connect(o.frequency); vib.start(t); vib.stop(t + k * 0.5 + 0.3);
            for (var i = 0; i < k; i++) {
              o.frequency.setValueAtTime(f, tt); o.frequency.exponentialRampToValueAtTime(f * azar(1.25, 1.5), tt + 0.28);
              g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(vol, tt + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.32);
              tt += azar(0.4, 0.55);
            }
          } else if (especie < 0.7) {                 /* trino: muchas notitas rápidas que caen */
            var f2 = azar(3600, 5200), k2 = 8 + Math.floor(Math.random() * 10), r = azar(13, 19);
            for (var j = 0; j < k2; j++) {
              var a = vol * (0.6 + 0.4 * Math.sin(Math.PI * j / k2));
              o.frequency.setValueAtTime(f2, tt); o.frequency.exponentialRampToValueAtTime(f2 * 0.62, tt + 0.028);
              g.gain.setValueAtTime(0.0001, tt); g.gain.exponentialRampToValueAtTime(a, tt + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, tt + 0.035);
              tt += 1 / r; f2 *= azar(0.985, 1.005);
            }
          } else {                                    /* "fí-o": dos notas limpias */
            var f3 = azar(2800, 3600);
            [[0, f3, f3 * 1.05, 0.16], [0.24, f3 * 0.8, f3 * 0.74, 0.22]].forEach(function (q) {
              o.frequency.setValueAtTime(q[1], t + q[0]); o.frequency.linearRampToValueAtTime(q[2], t + q[0] + q[3]);
              g.gain.setValueAtTime(0.0001, t + q[0]); g.gain.exponentialRampToValueAtTime(vol, t + q[0] + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + q[0] + q[3]);
            });
            tt = t + 0.5;
          }
          o.start(t); o.stop(tt + 0.1);
        }
        function grillos(vol) {                       /* de noche: un coro de grillos (chirridos que pulsan) */
          var o = ctx.createOscillator(), am = ctx.createOscillator(), amG = ctx.createGain(), g1 = ctx.createGain(), g2 = ctx.createGain(), pul = ctx.createOscillator(), pulG = ctx.createGain();
          o.type = 'sine'; o.frequency.value = azar(4300, 4700);
          am.type = 'sine'; am.frequency.value = 32; amG.gain.value = 0.5; g1.gain.value = 0.5;          /* el "rrr" de las alas */
          pul.type = 'square'; pul.frequency.value = azar(2.2, 2.8); pulG.gain.value = 0.5; g2.gain.value = 0.5;   /* cri-cri: prendido y apagado */
          var mezcla = ctx.createGain(); mezcla.gain.value = vol;
          am.connect(amG); amG.connect(g1.gain); pul.connect(pulG); pulG.connect(g2.gain);
          o.connect(g1); g1.connect(g2); g2.connect(mezcla); mezcla.connect(salida(0.4, 6000));
          o.start(); am.start(); pul.start(); fuentes.push(o, am, pul);
          return mezcla;
        }
        function hoja(t, vol) {                       /* una página que se pasa: un siseo que sube y baja */
          var src = ctx.createBufferSource(); src.buffer = BL;
          var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.8; bp.frequency.setValueAtTime(1800, t); bp.frequency.linearRampToValueAtTime(4200, t + 0.12); bp.frequency.linearRampToValueAtTime(2600, t + 0.32);
          var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.08); g.gain.exponentialRampToValueAtTime(vol * 0.4, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.36);
          src.connect(bp); bp.connect(g); g.connect(salida(0.25)); src.start(t, Math.random(), 0.4);
          golpe(t + 0.3, vol * 0.5, 900, 1.2, 0.03, 0.25);   /* y se asienta */
        }
        var EVENTOS = [];
        /* cada tema medido para que todos se oigan igual de presentes (unos 6 dB más bajo que antes) */
        var PAREJO = { iglesia: 3.2, tianguis: 7.1, campo: 5.3, escuela: 15.7, salud: 3.9, fiesta: 12.2, archivo: 6.7 }[tema] || 4;
        /* dur: si se da, el sonido es protagonista y espera su turno (grupo y prioridad opcionales) */
        function cada(a, b, fn, dur, grupo, prio) { EVENTOS.push({ a: a, b: b, fn: fn, dur: dur, grupo: grupo || 'evento', prio: prio == null ? 1 : prio, sig: ctx.currentTime + azar(a * 0.3, b * 0.6) }); }
        function noche() { var f = Vida.fase && Vida.fase(); return f === 'noche'; }
        switch (tema) {
          case 'iglesia': {
            capa([['lowpass', 160]], 0.16);                                  /* la nave: aire grave y quieto */
            var rezo = capa([['bandpass', 260, 1.2], ['lowpass', 900]], 0.05), rezo2 = capa([['bandpass', 600, 1.6], ['lowpass', 1100]], 0.022);
            vaiven(rezo, 0.05, 0.3, 1, 1400); vaiven(rezo2, 0.022, 0.2, 1, 1100);   /* un rezo bajito que va y viene */
            cada(40, 80, function (t) {                                       /* la campana de bronce, afuera */
              var f = elige([196, 220, 174.6]), k = 1 + Math.floor(Math.random() * 3);
              for (var i = 0; i < k; i++) metal(t + i * 3.1, f, CAMPANA, 0.05, 1, 1800);
            }, 9);
            cada(30, 60, function (t) { friccion(t, azar(0.3, 0.6), 60, 35, 0.05, [[320, 4, 1], [780, 5, 0.5]], 0.7); }, 1);   /* una banca que cruje */
            cada(25, 55, function (t) { for (var i = 0; i < 3; i++) sordo(t + i * azar(0.5, 0.7), 0.05, 260, 0.08, 0.8); });   /* pasos lejanos en la piedra */
            break;
          }
          case 'tianguis': {
            /* el gentío: varias bandas de voces que suben y bajan a ritmo de sílabas */
            [[220, 1, 0.12, 260], [480, 1.4, 0.09, 210], [950, 1.6, 0.05, 170], [1800, 1.8, 0.018, 140]].forEach(function (b) {
              var g = capa([['bandpass', b[0], b[1]], ['lowpass', 2200]], b[2]); vaiven(g, b[2], 0.4, 1.1, b[3]);
            });
            cada(5, 12, function (t) { var f = azar(2500, 3400), k = 1 + Math.floor(Math.random() * 3); for (var i = 0; i < k; i++) metal(t + i * azar(0.06, 0.14), f * azar(0.9, 1.1), MONEDA, 0.0025, 0.3); });   /* monedas */
            cada(8, 18, function (t) { sordo(t, 0.03, 380, 0.12, 0.35); golpe(t, 0.006, 700, 3, 0.05, 0.35); });   /* una caja de madera que se asienta */
            cada(20, 40, function (t) {                                      /* un pregón a lo lejos (sin palabras, se pierde entre la gente) */
              var f0 = azar(170, 230);
              voz(t, f0, [1, 1.25, 1.3, 1.1], [[700, 900, 5, 1], [1150, 1300, 6, 0.6]], 0.6, 0.02, 0.8, 1300);
              voz(t + 0.75, f0, [1.2, 1.35, 0.9], [[650, 500, 5, 1], [1100, 900, 6, 0.6]], 0.9, 0.018, 0.8, 1300);
            }, 1.8);
            cada(45, 90, function (t) { for (var i = 0; i < 2; i++) voz(t + i * 0.32, azar(320, 380), [1.3, 1, 0.7], [[900, 600, 4, 1], [1500, 1100, 5, 0.5]], 0.15, 0.016, 0.9, 1800); }, 0.9);   /* un perro lejos */
            break;
          }
          case 'campo': {
            var v1 = capa([['bandpass', 350, 0.5], ['lowpass', 900]], 0.14), v2 = capa([['bandpass', 900, 0.7], ['lowpass', 2200]], 0.03, true);
            vaiven(v1, 0.14, 0.3, 1.2, 2600); vaiven(v2, 0.03, 0.1, 1.2, 1900);   /* viento con ráfagas */
            /* los grillos de la noche cantan a ratos (unos segundos) y luego callan un buen rato: no un zumbido constante */
            var gr = grillos(0), grCanta = false, grCambio = 0;
            timers.push(setInterval(function () {
              if (!vivo) return;
              var ahoraG = ctx.currentTime;
              if (!noche()) { grCanta = false; gr.gain.setTargetAtTime(0, ahoraG, 1.5); return; }
              if (ahoraG >= grCambio) { grCanta = !grCanta; grCambio = ahoraG + (grCanta ? azar(4, 8) : azar(16, 34)); }
              gr.gain.setTargetAtTime(grCanta ? 0.0032 : 0, ahoraG, grCanta ? 1.2 : 2);
            }, 1000));
            cada(4, 11, function (t) { if (!noche()) pajaro(t, 0.014); }, 1.2, 'pajaro', 0);
            cada(14, 30, function (t) {                                      /* una vaca que camina: su cencerro, irregular */
              var f = azar(560, 700), k = 2 + Math.floor(Math.random() * 3);
              for (var i = 0; i < k; i++) metal(t + i * azar(0.35, 0.7), f, CENCERRO, 0.018 * azar(0.6, 1), 0.5, 4000);
            }, 2.2);
            cada(30, 60, function (t) {                                      /* un burro que pasa: el paso de cuatro tiempos sobre la tierra */
              for (var i = 0; i < 10; i++) { var tt = t + i * 0.29 + (i % 2) * 0.05; sordo(tt, 0.05 * (1 - Math.abs(i - 5) / 7), 300, 0.07, 0.25); golpe(tt, 0.006, 1100, 1, 0.04, 0.2); }
            }, 3.2);
            cada(60, 120, function (t) { if (!noche()) voz(t, 420, [1, 1.1, 1.45, 1.4, 0.9], [[900, 1300, 5, 1], [2000, 2600, 6, 0.4]], 1.1, 0.008, 1, 1800); }, 1.4);   /* un gallo muy lejano */
            break;
          }
          case 'escuela': {
            [[300, 1, 0.07, 230], [700, 1.4, 0.05, 180], [1500, 1.8, 0.02, 150]].forEach(function (b) {
              var g = capa([['bandpass', b[0] * 1.3, b[1]], ['lowpass', 2400]], b[2]); vaiven(g, b[2], 0.3, 1.1, b[3]);   /* niños platicando */
            });
            cada(10, 22, function (t) {                                      /* el gis en el pizarrón: trazos cortos */
              var k = 2 + Math.floor(Math.random() * 4), tt = t;
              for (var i = 0; i < k; i++) { var d = azar(0.12, 0.35); friccion(tt, d, 110, 70, 0.012, [[2600, 3, 1], [1300, 4, 0.5]], 0.25); sordo(tt, 0.012, 900, 0.03, 0.2); tt += d + azar(0.08, 0.25); }
            }, 1.8, 'gis', 0);
            cada(18, 40, function (t) { friccion(t, azar(0.25, 0.5), 140, 90, 0.03, [[380, 3, 1], [900, 4, 0.6]], 0.35); }, 0.7);   /* una silla que se arrastra */
            cada(9, 20, function (t) { hoja(t, 0.012); });
            cada(70, 120, function (t) { for (var i = 0; i < 8; i++) metal(t + i * 0.14, 1450, CENCERRO, 0.01, 0.8, 5000); }, 1.6);   /* la campana de mano, afuera */
            break;
          }
          case 'salud': {
            capa([['lowpass', 220]], 0.12);                                  /* el fuego, grave */
            capa([['bandpass', 1400, 0.8]], 0.008, true);                    /* su siseo */
            cada(0.08, 0.5, function (t) {                                   /* chispas: chasquidos secos, a veces en racimo */
              var k = Math.random() < 0.2 ? 2 + Math.floor(Math.random() * 4) : 1;
              for (var i = 0; i < k; i++) golpe(t + i * azar(0.01, 0.04), azar(0.004, 0.03), azar(1500, 4500), 0.8, azar(0.004, 0.012), 0.12);
            });
            cada(0.25, 0.9, function (t) {                                   /* la olla: burbujas que revientan */
              var o = ctx.createOscillator(), g = ctx.createGain(), f = azar(300, 650); o.type = 'sine';
              o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 2.2, t + 0.04);
              env(g, t, azar(0.004, 0.012), 0.003, 0.05); o.connect(g); g.connect(salida(0.15)); o.start(t); o.stop(t + 0.07);
            });
            cada(8, 18, function (t) { if (!noche()) pajaro(t, 0.008, 3500); }, 1.2, 'pajaro', 0);   /* afuera, tras la pared */
            break;
          }
          case 'fiesta': {
            [[300, 1, 0.07, 280], [700, 1.3, 0.04, 220]].forEach(function (b) { var g = capa([['bandpass', b[0], b[1]], ['lowpass', 1500]], b[2]); vaiven(g, b[2], 0.4, 1.1, b[3]); });
            cada(14, 26, function (t) {                                      /* la banda del pueblo, muy lejos (casi solo se oyen la tuba y el bombo) */
              if ((Museo.__radioOye || 0) > 0.15) return;                   /* el radio está tocando: la banda espera */
              if (S3D.MusicaFiesta && S3D.MusicaFiesta.manda()) return;       /* día de fiesta: suena solo la música de la fiesta */
              var raiz = elige([116.5, 130.8]), compas = 0.45, k = 8 + Math.floor(Math.random() * 8), out = salida(1, 650);
              for (var i = 0; i < k; i++) {
                var tt = t + i * compas, f = i % 2 ? raiz * 1.5 : raiz, o = ctx.createOscillator(), g = ctx.createGain();
                o.type = 'sawtooth'; o.frequency.value = f; env(g, tt, 0.012, 0.02, compas * 0.55); o.connect(g); g.connect(out); o.start(tt); o.stop(tt + compas);
                if (i % 2 === 0) sordo(tt, 0.03, 110, 0.15, 1);
              }
            }, 6);
            cada(30, 60, function (t) {                                      /* un cohete: sube silbando, truena y el eco rebota en los cerros */
              var s = ctx.createBufferSource(); s.buffer = BL; var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 8;
              bp.frequency.setValueAtTime(1200, t); bp.frequency.exponentialRampToValueAtTime(2600, t + 0.9);
              var g = ctx.createGain(); env(g, t, 0.002, 0.2, 0.95); s.connect(bp); bp.connect(g); g.connect(salida(0.8, 4000)); s.start(t, Math.random(), 1);
              [[1.0, 0.03], [1.7, 0.012], [2.6, 0.006]].forEach(function (q) { sordo(t + q[0], q[1], 160, 1.2, 1); });
            }, 3.5);
            break;
          }
          default: {                                                         /* archivo */
            /* el proyector: el traqueteo de 24 cuadros por segundo, su motor y el ventilador */
            var gp = capa([['bandpass', 1600, 1.2], ['lowpass', 3000]], 0, true), l = ctx.createOscillator(), lg = ctx.createGain();
            l.type = 'square'; l.frequency.value = 24; lg.gain.value = 0.006; l.connect(lg); lg.connect(gp.gain); l.start(); fuentes.push(l);
            var mo = ctx.createOscillator(), mg = ctx.createGain(); mo.type = 'sine'; mo.frequency.value = 120; mg.gain.value = 0.004; mo.connect(mg); mg.connect(sal); mo.start(); fuentes.push(mo);
            capa([['lowpass', 500]], 0.05);
            cada(14, 28, function (t) { hoja(t, 0.014); });
            if (false) cada(25, 50, function (t) {                           /* (la máquina de escribir se quitó, dic. 2026) */
              var k = 10 + Math.floor(Math.random() * 25), tt = t;
              for (var i = 0; i < k; i++) { golpe(tt, 0.014 * azar(0.6, 1), azar(1800, 2600), 2, 0.012, 0.5, 4000); sordo(tt, 0.02, 250, 0.03, 0.5); tt += azar(0.09, 0.22) + (Math.random() < 0.12 ? 0.4 : 0); }
              if (Math.random() < 0.5) { metal(tt + 0.1, 2900, MONEDA, 0.008, 0.5); friccion(tt + 0.25, 0.35, 70, 50, 0.02, [[600, 4, 1]], 0.5); }   /* fin de renglón: "tin" y el carro que regresa */
            }, 4);
          }
        }
        timers.push(setInterval(function () {
          if (!vivo || document.hidden) return; var t = ctx.currentTime, disparos = 0;
          EVENTOS.forEach(function (e) {
            if (t < e.sig) return;
            /* un sonido que se quedó atrasado (la pestaña estuvo oculta o hubo un tirón) se reprograma sin sonar,
               y en cada vuelta suena uno a la vez: nunca se amontonan y saturan las bocinas */
            if (t - e.sig > 2.5 || disparos >= 1) { e.sig = t + azar(e.a * 0.3, e.a); return; }
            disparos++;
            if (e.dur && Sonido.turno && !Sonido.turno(e.grupo, e.dur, e.prio)) { e.sig = t + azar(1.5, 4); return; }   /* no es su turno: lo intenta en un ratito */
            try { e.fn(t + 0.05); } catch (er) {} e.sig = t + azar(e.a, e.b);
          });
        }, 110));
        return {
          tema: tema,
          volumen: function (v) { sal.gain.setTargetAtTime(Math.max(0.0001, v * PAREJO), ctx.currentTime, 0.9); },
          /* dónde está: lado (−1 izquierda … 1 derecha) y qué tan lejos (0 = adentro, 1 = en el borde del alcance) */
          lugar: function (pan, lejos) {
            var t = ctx.currentTime;
            if (lado) lado.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan)), t, 0.25);
            aire.frequency.setTargetAtTime(9000 * Math.pow(0.18, lejos), t, 0.4);   /* lejos: se pierden los agudos */
            envio.gain.setTargetAtTime(0.4 + 0.6 * lejos, t, 0.6);                   /* y se oye más el eco */
          },
          parar: function () {
            vivo = false; timers.forEach(clearInterval);
            sal.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8);
            setTimeout(function () { fuentes.forEach(function (f) { try { f.stop(); } catch (e) {} }); try { sal.disconnect(); envio.disconnect(); if (lado) lado.disconnect(); aire.disconnect(); } catch (e) {} }, 4500);
          }
        };
      }
      var DIR = new THREE.Vector3();
      function revisar() {
        var n = Sonido.nucleo && Sonido.nucleo();
        /* dic. 2026: el FONDO DE CADA SECCIÓN se quitó por el momento (CONFIG.sonidoSecciones = true lo regresa) */
        if (!n || CONFIG.sonidoSecciones !== true || Museo.enPortada) { if (motor) { motor.parar(); motor = null; temaActual = ''; } return; }
        var p = pos(); if (!p) return;
        var L = secciones(); if (!L.length) return;
        var K = escala(), mejor = null, dm = Infinity;
        L.forEach(function (q) { var d = Math.hypot(p.x - q.x, p.z - q.z) - q.r; if (d < dm) { dm = d; mejor = q; } });
        /* la sección que ya sonaba se conserva hasta que otra quede claramente más cerca (no cambia de un lado a otro en la puerta) */
        if (secActual && mejor && mejor.num !== secActual) {
          var act = null; L.forEach(function (q) { if (q.num === secActual) act = q; });
          if (act) { var da = Math.hypot(p.x - act.x, p.z - act.z) - act.r; if (da < dm + 1.5 * K) { mejor = act; dm = da; } }
        }
        var alcance = 6 * K, vol = mejor ? Math.max(0, Math.min(1, 1 - dm / alcance)) : 0;
        /* SONIDO SIEMPRE: lejos de todas las secciones ya no hay silencio; se queda un piso bajito de la más cercana */
        var piso = CONFIG.pisoSonidoSecciones == null ? 0.35 : Math.max(0, Math.min(1, +CONFIG.pisoSonidoSecciones || 0));
        if (mejor && piso) vol = Math.max(vol, Math.sqrt(piso));
        /* más bajito que antes: es fondo, no protagonista */
        vol = vol * vol * 0.055 * (CONFIG.volumenSecciones == null ? 1 : +CONFIG.volumenSecciones);
        vol *= 1 - 0.55 * Math.max(0, Math.min(1, Museo.__radioOye || 0));   /* junto al radio, el ambiente se hace a un lado */
        var tema = mejor && vol > 0.0004 ? temaDe(mejor) : '';
        /* SIN CORTES: el sonido de una sección ya no se apaga y vuelve a empezar desde silencio cada vez que
           pisas la orilla con otra; cambia solo si llevas un rato (2.5 s) del lado de la nueva */
        var ahoraT = performance.now();
        if (tema !== temaActual && temaActual && tema) {
          if (temaPendiente !== tema) { temaPendiente = tema; temaDesde = ahoraT; }
          if (ahoraT - temaDesde < 2500) tema = temaActual;
        } else temaPendiente = '';
        if (tema !== temaActual) {
          if (motor) motor.parar();
          motor = tema ? crearMotor(tema, n) : null; temaActual = tema; temaPendiente = '';
        }
        if (motor) {
          motor.volumen(vol);
          /* de qué lado viene: adentro de la sección te rodea; afuera, llega desde donde está */
          var cam = escena && escena.camera, pan = 0;
          if (cam) {
            cam.getWorldDirection(DIR);
            var dx = mejor.x - p.x, dz = mejor.z - p.z, l = Math.hypot(dx, dz) || 1;
            pan = (dx * -DIR.z + dz * DIR.x) / l * 0.7 * Math.max(0, Math.min(1, (dm + 0.5 * K) / (2 * K)));
          }
          motor.lugar(pan, Math.max(0, Math.min(1, dm / alcance)));
        }
        secActual = mejor ? mejor.num : 0;
      }
      return { revisar: revisar, tema: function () { return temaActual; } };
    })();

    /* ------------------------------------------------------------------ 3. CALENDARIO DEL VALLE */
    var Calendario = (function () {
      /* LAS FECHAS: las mismas del sitio. Primero la fiesta del día del calendario de fiestas del valle
         (las celebraciones que se comparten en toda la región), y si no hay, la temporada: Día de Muertos
         (28 oct – 2 nov), fiestas decembrinas (12 dic – 6 ene) y fiestas patrias (septiembre). */
      var DATOS = {
        muertos: { titulo: 'Día de Muertos en el valle', icono: 'flor',
          texto: 'Del 28 de octubre al 2 de noviembre las familias del valle ponen su ofrenda con cempasúchil, velas, papel picado, copal, pan y la comida favorita de sus difuntos, para recibirlos de vuelta en casa. Por eso la sala también se adornó.' },
        posadas: { titulo: 'Fiestas decembrinas', icono: 'estrella',
          texto: 'Del 12 de diciembre al 6 de enero se viven en todo el valle la Virgen de Guadalupe, las posadas, la Navidad, el Año Nuevo y el Día de Reyes: velas, nacimientos, ponche y reuniones en familia. Por eso la sala también se adornó.' },
        patrias: { titulo: 'Fiestas patrias', icono: 'campana',
          texto: 'En septiembre los pueblos del valle se visten de verde, blanco y rojo: la noche del 15 se da el Grito en la plaza y el 16 se celebra el inicio de la Independencia con desfiles, música y antojitos.' }
      };
      var info = null;
      function calcular() {
        if (info) return info;
        var q = (location.search.match(/[?&]temporada=([a-z]+)/) || [])[1], f = window.FOCINE_FIESTA || null;
        if (q === 'ninguna') return (info = { k: '' });
        if (q && DATOS[q]) return (info = { k: q });
        if (f && f.tema && f.tema.base && DATOS[f.tema.base] && (!q || q === 'fiesta')) return (info = { k: f.tema.base });   /* Muertos, Independencia y Navidad usan su temporada */
        if (f && (!q || q === 'fiesta')) return (info = { k: 'fiesta', fiesta: f });
        var d = new Date(), m = d.getMonth() + 1, dia = d.getDate();
        if ((m === 10 && dia >= 28) || (m === 11 && dia <= 2)) return (info = { k: 'muertos' });
        if ((m === 12 && dia >= 12) || (m === 1 && dia <= 6)) return (info = { k: 'posadas' });
        if (m === 9) return (info = { k: 'patrias' });
        return (info = { k: '' });
      }
      function clave() { return calcular().k; }
      function activo() { return !!clave() && CONFIG.calendarioValle !== false && !sinAdornos(); }
      /* ---------- colores de cada fecha: los de la fiesta, iguales en Antiguo y Digital (solo el borde cambia con contraste alto) ---------- */
      function colores(dig) {
        var hc = contrasteAlto(), k = clave(), borde = hc ? (dig ? '#ffffff' : '#1a120a') : '';
        if (k === 'muertos') return { band: ['#e8741a', '#c0436e', '#7b2d8f', '#e9b949', '#2f9c95'], flor: '#f39a1d', centro: '#b8500a', vela: '#f4ead2', llama: '#ffcf5a', borde: borde, motivos: ['calavera', 'flor', 'rombo', 'vela'] };
        if (k === 'posadas') return { band: ['#c0392b', '#2f8a4f', '#e9b949', '#f4ead2'], flor: '#c0392b', centro: '#e9b949', vela: '#f4ead2', llama: '#ffcf5a', borde: borde, motivos: ['estrella', 'rombo', 'estrella', 'flor'] };
        if (k === 'patrias') return { band: ['#1f7a3f', '#f3efe4', '#b8322a'], flor: '#1f7a3f', centro: '#b8322a', vela: '#f3efe4', llama: '#ffcf5a', borde: borde || 'rgba(40,25,10,0.35)', motivos: ['liso', 'liso', 'liso'] };
        if (k === 'equinoccio') return { band: ['#f2b632', '#e8741a', '#f7e7b0', '#c9932f'], flor: '#f2b632', centro: '#e8741a', vela: '#fff3c4', llama: '#ffcf5a', borde: borde, motivos: ['sol', 'rombo', 'sol'] };
        var f = calcular().fiesta, col = (f && f.tema && f.tema.col) || ['#c9932f', '#c0436e', '#3f8a57'];
        var mot = ((f && f.tema && f.tema.motivos) || ['rombo', 'flor', 'estrella']).map(function (m) { return /calavera|flor|rombo|estrella|sol|vela/.test(m) ? m : (/campana|castillo|cohete|corona/.test(m) ? 'estrella' : 'rombo'); });
        return { band: col.concat(['#f4ead2']), flor: col[0], centro: col[1] || col[0], vela: '#f4ead2', llama: '#ffcf5a', borde: borde, motivos: mot };
      }
      function datos() {
        var k = clave();
        if (k !== 'fiesta') return DATOS[k];
        var f = calcular().fiesta;
        return { titulo: f.nombre, icono: 'campana', texto: (f.desc ? f.desc + ' ' : '') + 'Hoy se celebra ' + (/internacional/i.test(f.lugar || '') ? 'en todo el mundo' : 'en todo el valle y en todo México') + ', y la sala se adornó para celebrarlo.' };
      }
      /* ---------- recortes del papel picado (se calan sobre la banderita) ---------- */
      function recorte(c, m, s) {
        if (m === 'liso') return;
        var color = c.__colorBandera || '#000';
        c.save(); c.scale(s, s); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000';
        if (m === 'calavera') {
          c.beginPath(); c.arc(0, 14, 7.5, 0, 7); c.fill(); c.fillRect(-4.5, 18, 9, 6);
        } else if (m === 'flor') {
          for (var a = 0; a < 6; a++) { var an = a / 6 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(an) * 5, 15 + Math.sin(an) * 5, 3.2, 0, 7); c.fill(); }
        } else if (m === 'estrella') {
          c.beginPath();
          for (var i = 0; i < 10; i++) { var r = i % 2 ? 3.6 : 8.5, ang = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(Math.cos(ang) * r, 15 + Math.sin(ang) * r); }
          c.closePath(); c.fill();
        } else if (m === 'sol') {
          c.beginPath(); c.arc(0, 15, 4.2, 0, 7); c.fill();
          for (var j = 0; j < 8; j++) { var aj = j / 8 * Math.PI * 2; c.fillRect(Math.cos(aj) * 7 - 1.2, 15 + Math.sin(aj) * 7 - 1.2, 2.4, 2.4); }
        } else if (m === 'vela') {
          c.fillRect(-2.5, 13, 5, 10); c.beginPath(); c.moveTo(0, 5); c.quadraticCurveTo(3.5, 10, 0, 12); c.quadraticCurveTo(-3.5, 10, 0, 5); c.fill();
        } else {
          c.beginPath(); c.moveTo(0, 7); c.lineTo(6, 14); c.lineTo(0, 21); c.lineTo(-6, 14); c.closePath(); c.fill();
        }
        c.beginPath(); c.arc(-7, 5.5, 1.8, 0, 7); c.arc(7, 5.5, 1.8, 0, 7); c.fill();
        if (m === 'calavera') {                                        /* ojos, nariz y dientes de la calavera */
          c.globalCompositeOperation = 'source-over'; c.fillStyle = color;
          c.beginPath(); c.arc(-2.8, 13.5, 2, 0, 7); c.fill(); c.beginPath(); c.arc(2.8, 13.5, 2, 0, 7); c.fill();
          c.beginPath(); c.moveTo(0, 15.5); c.lineTo(1.2, 17.5); c.lineTo(-1.2, 17.5); c.closePath(); c.fill();
          c.fillRect(-2.6, 19.5, 1, 4.5); c.fillRect(-0.5, 19.5, 1, 4.5); c.fillRect(1.6, 19.5, 1, 4.5);
        }
        c.restore();
      }
      function formaBandera(c, w, h) {
        c.beginPath(); c.moveTo(-w / 2, 0); c.lineTo(w / 2, 0); c.lineTo(w / 2, h - h * 0.19);
        for (var k = 0; k < 5; k++) { var xx = w / 2 - (k + 0.5) * (w / 5); c.lineTo(xx, h - (k % 2 ? h * 0.19 : 0)); }
        c.lineTo(-w / 2, h - h * 0.19); c.closePath();
      }
      /* ---------- sobre el letrero de estación (lienzo 1024 × 480) ---------- */
      function banderita(c, x, y, ang, col, borde, dig, motivo) {
        c.save(); c.translate(x, y); c.rotate(ang);
        var w = 26, h = 32;
        formaBandera(c, w, h);
        if (dig) { c.shadowColor = col; c.shadowBlur = 10; }
        c.fillStyle = col; c.fill(); c.shadowBlur = 0;
        c.__colorBandera = col; recorte(c, motivo, 1);
        if (borde) { formaBandera(c, w, h); c.strokeStyle = borde; c.lineWidth = 1.6; c.stroke(); }
        c.restore();
      }
      function guirnalda(c, a, b, y, comba, col, dig) {
        c.save();
        c.strokeStyle = dig ? 'rgba(220,240,255,0.7)' : 'rgba(60,40,20,0.75)'; c.lineWidth = 2;
        c.beginPath(); c.moveTo(a, y); c.quadraticCurveTo((a + b) / 2, y + comba * 2, b, y); c.stroke();
        var n = Math.max(3, Math.floor((b - a) / 32));
        for (var i = 0; i < n; i++) {
          var u = (i + 0.5) / n, x = a + (b - a) * u, yy = y + comba * 4 * u * (1 - u), ang = (u - 0.5) * 0.25;
          banderita(c, x, yy, ang, col.band[i % col.band.length], col.borde, dig, col.motivos[i % col.motivos.length]);
        }
        c.restore();
      }
      function flor(c, x, y, r, col) {
        c.save(); c.fillStyle = col.flor;
        for (var a = 0; a < 12; a++) { var an = a / 12 * Math.PI * 2; c.beginPath(); c.ellipse(x + Math.cos(an) * r * 0.55, y + Math.sin(an) * r * 0.55, r * 0.42, r * 0.3, an, 0, 7); c.fill(); }
        c.fillStyle = col.centro; c.beginPath(); c.arc(x, y, r * 0.3, 0, 7); c.fill();
        if (col.borde) { c.strokeStyle = col.borde; c.lineWidth = 1.2; c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); }
        c.restore();
      }
      function vela(c, x, y, col) {
        c.save();
        c.fillStyle = col.vela; c.fillRect(x - 6, y - 30, 12, 30);
        if (col.borde) { c.strokeStyle = col.borde; c.lineWidth = 1.4; c.strokeRect(x - 6, y - 30, 12, 30); }
        var g = c.createRadialGradient(x, y - 40, 1, x, y - 40, 22); g.addColorStop(0, 'rgba(255,214,120,0.9)'); g.addColorStop(1, 'rgba(255,214,120,0)');
        c.fillStyle = g; c.fillRect(x - 22, y - 62, 44, 44);
        c.fillStyle = col.llama; c.beginPath(); c.moveTo(x, y - 50); c.quadraticCurveTo(x + 7, y - 38, x, y - 32); c.quadraticCurveTo(x - 7, y - 38, x, y - 50); c.fill();
        c.restore();
      }
      function estrella(c, x, y, r, col) {
        c.save(); c.translate(x, y);
        for (var i = 0; i < 7; i++) {                                    /* piñata de siete picos */
          var an = i / 7 * Math.PI * 2 - Math.PI / 2;
          c.fillStyle = col.band[i % col.band.length];
          c.beginPath(); c.moveTo(Math.cos(an - 0.22) * r * 0.42, Math.sin(an - 0.22) * r * 0.42); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); c.lineTo(Math.cos(an + 0.22) * r * 0.42, Math.sin(an + 0.22) * r * 0.42); c.closePath(); c.fill();
        }
        c.fillStyle = col.flor; c.beginPath(); c.arc(0, 0, r * 0.45, 0, 7); c.fill();
        if (col.borde) { c.strokeStyle = col.borde; c.lineWidth = 1.4; c.stroke(); }
        c.restore();
      }
      function sol(c, x, y, r, col) {
        c.save(); c.translate(x, y); c.fillStyle = col.band[1];
        for (var i = 0; i < 12; i++) { var an = i / 12 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(an - 0.13) * r * 0.6, Math.sin(an - 0.13) * r * 0.6); c.lineTo(Math.cos(an) * r, Math.sin(an) * r); c.lineTo(Math.cos(an + 0.13) * r * 0.6, Math.sin(an + 0.13) * r * 0.6); c.fill(); }
        c.fillStyle = col.band[0]; c.beginPath(); c.arc(0, 0, r * 0.55, 0, 7); c.fill();
        if (col.borde) { c.strokeStyle = col.borde; c.lineWidth = 1.4; c.stroke(); }
        c.restore();
      }
      function mono(c, x, y, col) {                                      /* moño tricolor con listones */
        c.save();
        [[-1, col.band[0]], [1, col.band[2]]].forEach(function (q) {
          c.fillStyle = q[1]; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + q[0] * 26, y - 22, x + q[0] * 30, y + 2); c.quadraticCurveTo(x + q[0] * 18, y + 8, x, y); c.fill();
          c.beginPath(); c.moveTo(x, y); c.lineTo(x + q[0] * 12, y + 34); c.lineTo(x + q[0] * 4, y + 30); c.closePath(); c.fill();
        });
        c.fillStyle = col.band[1]; c.beginPath(); c.arc(x, y, 7, 0, 7); c.fill();
        if (col.borde) { c.strokeStyle = col.borde; c.lineWidth = 1.2; c.stroke(); }
        c.restore();
      }
      function adornar(c, W, H, x0, y0, w, h, dig) {
        if (CONFIG.adornosLetreros !== true) return;                     /* solo el papel picado de las vigas */
        if (!activo()) return;
        var col = colores(dig), k = clave();
        /* guirnaldas de un fierro al otro, sin tapar el reloj del centro */
        guirnalda(c, 182, W / 2 - 84, 30, 10, col, dig);
        guirnalda(c, W / 2 + 84, W - 182, 30, 10, col, dig);
        var yb = y0 + h - 10;
        if (k === 'muertos') {
          [[x0 + 36, 1], [x0 + w - 36, -1]].forEach(function (q) {
            flor(c, q[0], yb - 6, 17, col); flor(c, q[0] + q[1] * 30, yb - 2, 13, col); flor(c, q[0] + q[1] * 8, yb - 34, 12, col);
            vela(c, q[0] + q[1] * 58, yb + 4, col);
          });
        } else if (k === 'posadas') {
          estrella(c, x0 + 40, yb - 22, 30, col); estrella(c, x0 + w - 40, yb - 22, 30, col);
          vela(c, x0 + 92, yb + 4, col); vela(c, x0 + w - 92, yb + 4, col);
        } else if (k === 'patrias') {
          mono(c, x0 + 46, y0 + 20, col); mono(c, x0 + w - 46, y0 + 20, col);
        } else if (k === 'equinoccio') {
          sol(c, x0 + 42, yb - 22, 28, col); sol(c, x0 + w - 42, yb - 22, 28, col);
        } else {                                                         /* fiesta del pueblo: flores de sus colores */
          [[x0 + 36, 1], [x0 + w - 36, -1]].forEach(function (q) { flor(c, q[0], yb - 6, 16, col); flor(c, q[0] + q[1] * 28, yb - 2, 12, { flor: col.band[1], centro: col.band[0], borde: col.borde }); });
          estrella(c, x0 + 40, y0 + 34, 22, col); estrella(c, x0 + w - 40, y0 + 34, 22, col);
        }
      }

      /* ======================================================================
         LA SALA ADORNADA EN 3D (todas las salas y todas las secciones)
           · Papel picado colgado a lo largo de cada viga del edificio (de los dos lados).
           · Una guirnalda chica arriba de cada cuadro de cada sección.
           · Al pie de cada sección, en el piso: ofrenda con cempasúchil y veladoras (Muertos),
             nochebuenas y velas (posadas), bandera y macetas (patrias), girasoles (equinoccio)
             o macetas con flores del color de la fiesta del pueblo.
         Rendimiento: las banderitas son UNA malla repetida por diseño (≤ 6 dibujos), los hilos
         una sola línea, las ofrendas UNA malla de colores y las llamitas otra repetida.
         Nada entra en los rayos ni en los choques. "Quitar adornos" lo esconde todo.
         ====================================================================== */
      var Sala3D = (function () {
        var grupo = null, firma = '', ultimoN = -1;
        function rayoPiso(x, y, z) {
          if (RayoRapido.listo()) { var hr = RayoRapido.lanzar(x, y, z, 0, -1, 0, 30, function (o) { for (var n = o; n; n = n.parent) if (n.name && /vitrina/i.test(n.name)) return true; return /viga|techo/i.test(o.name || ''); }); return hr ? hr.point.y : null; }
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'); if (!o3) return null;
          var r = rayoNuevo(); r.set(new THREE.Vector3(x, y, z), ABAJO); r.near = 0; r.far = 30;
          var g; try { g = r.intersectObject(o3, true); } catch (e) { return null; }
          for (var i = 0; i < g.length; i++) {
            var m = Array.isArray(g[i].object.material) ? g[i].object.material[0] : g[i].object.material;
            if (m && m.visible === false) continue;
            if (/viga|techo|vitrina/i.test(g[i].object.name || '') || /vitrina/i.test((g[i].object.parent && g[i].object.parent.name) || '')) continue;
            return g[i].point.y;
          }
          return null;
        }
        var rayoH = null;
        function muroDelante(P, D, lejos) {
          if (RayoRapido.listo()) return !!RayoRapido.lanzar(P.x + D.x * 0.05, P.y, P.z + D.z * 0.05, D.x, D.y, D.z, lejos);
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'); if (!o3) return false;
          rayoH = rayoH || rayoNuevo(); rayoH.set(new THREE.Vector3(P.x + D.x * 0.05, P.y, P.z + D.z * 0.05), D); rayoH.near = 0; rayoH.far = lejos;
          try { return rayoH.intersectObject(o3, true).some(function (g) { var m = Array.isArray(g.object.material) ? g.object.material[0] : g.object.material; return !(m && m.visible === false); }); } catch (e) { return false; }
        }
        function atlas(dig, col) {
          var CW = 128, CH = 160, N = 6, cv = document.createElement('canvas'); cv.width = CW * N; cv.height = CH;
          var c = cv.getContext('2d');
          for (var i = 0; i < N; i++) {
            var color = col.band[i % col.band.length], mot = col.motivos[i % col.motivos.length];
            c.save(); c.translate(CW * i + CW / 2, 6);
            c.save(); c.scale(CW / 30, CW / 30); formaBandera(c, 28, 34); c.restore();
            c.fillStyle = color; c.fill();
            c.__colorBandera = color; recorte(c, mot, CW / 30);
            c.restore();
          }
          var t = new THREE.CanvasTexture(cv);
          if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          return { tex: t, N: N };
        }
        /* ---------- puntos donde va cada banderita ---------- */
        /* papel picado a lo largo de cada viga, de los dos lados, PERO solo donde hay aire: si junto a la viga
           hay muro, vitrina u otra cosa, ese tramo se brinca (nada atraviesa paredes) */
        function hilosVigas(K, hilos) {
          var V2 = (typeof Huellas !== 'undefined' && Huellas.vigas) ? Huellas.vigas() : [];
          var RJ = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null;
          /* ¿ese punto cae dentro (o pegado) a un muro? (plano de la sala: lo que estorba a la altura de una persona) */
          function enMuro(x, z) {
            if (!RJ || !RJ.rej) return false;
            var r = RJ.G * 0.9;
            for (var ox = -1; ox <= 1; ox++) for (var oz = -1; oz <= 1; oz++) { var ii = RJ.idx(x + ox * r, z + oz * r); if (ii >= 0 && RJ.rej.lleno[ii]) return true; }
            return false;
          }
          V2.forEach(function (vg) {
            var largo = vg.t1 - vg.t0; if (largo < 1.5) return;
            var nx = -vg.dz, nz = vg.dx, lado = vg.ancho / 2 + 0.06 * K, paso = 0.5 * K, comba = Math.min(0.45 * K, largo * 0.05);
            [-1, 1].forEach(function (s) {
              var ts = [];
              for (var t = vg.t0 + 0.2 * K; t <= vg.t1 - 0.2 * K + 1e-6; t += paso) ts.push(t);
              var ok = ts.map(function (t) {
                /* se prueba justo donde cuelga la banderita (a su altura y con su tamaño): si ahí hay muro,
                   vitrina u otra cosa (no la viga), no va; si hay aire, sí. Así sale completo donde cabe. */
                var cx0 = vg.x + vg.dx * t, cz0 = vg.z + vg.dz * t, hx = cx0 + nx * lado * s, hz = cz0 + nz * lado * s;
                var yb = vg.y - 0.03 * K - comba * 0.6 - 0.12 * K, corto = 0.14 * K;
                var choca = function (h) { return h && !/viga/i.test(h.object.name || ''); };
                if (choca(golpeHorizontal(hx, yb, hz, vg.dx, vg.dz, paso * 0.55)) || choca(golpeHorizontal(hx, yb, hz, -vg.dx, -vg.dz, paso * 0.55))) return false;
                if (choca(golpeHorizontal(hx, yb, hz, nx * s, nz * s, corto))) return false;
                if (choca(golpeHorizontal(cx0 + nx * (vg.ancho / 2 + 0.01) * s, yb, cz0 + nz * (vg.ancho / 2 + 0.01) * s, nx * s, nz * s, 0.08 * K + corto))) return false;
                return true;
              });
              /* tramos seguidos donde todo está libre */
              var ini = -1;
              for (var i = 0; i <= ts.length; i++) {
                if (i < ts.length && ok[i]) { if (ini < 0) ini = i; continue; }
                if (ini >= 0 && i - ini >= 3) {
                  var a = ts[ini], b = ts[i - 1], L = b - a;
                  hilos.push({ ax: vg.x + vg.dx * a + nx * lado * s, az: vg.z + vg.dz * a + nz * lado * s, bx: vg.x + vg.dx * b + nx * lado * s, bz: vg.z + vg.dz * b + nz * lado * s, y: vg.y - 0.03 * K, comba: Math.min(comba, L * 0.06), tam: 0.2 * K });
                }
                ini = -1;
              }
            });
          });
        }
        function hilosCuadros(K, hilos, ofrendas) {
          var porSec = {}, P = new THREE.Vector3(), D = new THREE.Vector3();
          (Museo.obras || []).forEach(function (el) {
            if (!el || !el.__obra || !el.object3D) return;
            el.object3D.getWorldPosition(P); el.object3D.getWorldDirection(D); D.y = 0; if (D.lengthSq() < 1e-4) return; D.normalize();
            if (muroDelante(P, D, 0.7 * K)) D.negate();                    /* el frente es el lado del pasillo, no el de la pared */
            var caja = el.__obra.caja, w = caja && caja.w ? caja.w : (CONFIG.anchoMax || 1.6) + 0.6, h = caja && caja.h ? caja.h : (CONFIG.altoMax || 1.6) + 0.7;
            var tx = D.z, tz = -D.x, fx = P.x + D.x * 0.18 * K, fz = P.z + D.z * 0.18 * K, top = P.y + h / 2 + 0.12 * K;
            hilos.push({ ax: fx - tx * w * 0.48, az: fz - tz * w * 0.48, bx: fx + tx * w * 0.48, bz: fz + tz * w * 0.48, y: top, comba: 0.1 * K, tam: 0.12 * K });
            var s = el.__obra.seccion || 1, q = porSec[s];
            var ret = el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item);
            if (!q || (ret && !q.ret)) porSec[s] = { x: P.x, y: P.y, z: P.z, dx: D.x, dz: D.z, w: w, h: h, ret: ret };
          });
          Object.keys(porSec).forEach(function (s) {
            var q = porSec[s], px = q.x + q.dx * 0.55 * K, pz = q.z + q.dz * 0.55 * K;
            var y = rayoPiso(px, q.y, pz); if (y == null || q.y - y > 4 * K) return;
            ofrendas.push({ x: px, y: y, z: pz, yaw: Math.atan2(q.dx, q.dz), w: Math.min(q.w, 1.8 * K) });
          });
        }
        /* ---------- las ofrendas del piso (con el constructor de la maqueta) ---------- */
        function pieza(Kc, of, K, col, llamas) {
          var Kk = K, kk = clave();
          function hex(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
          var barro = hex('#a95c35'), verde = hex('#4f7a35'), cera = hex('#f2ead6'), madera = hex('#6e4527');
          Kc.guardar().mover(of.x, of.y, of.z).girarY(of.yaw).escalar(Kk, Kk, Kk);
          function maceta(x, z, florCol, centro, alto) {
            Kc.en(x, 0.09, z, 0, function () { this.cilindro(0.1, 0.075, 0.18, 10, barro); });
            for (var i = 0; i < 5; i++) {
              var a = i / 5 * Math.PI * 2, rx = x + Math.cos(a) * 0.05, rz = z + Math.sin(a) * 0.05, hh = (alto || 0.32) + (i % 2) * 0.05;
              Kc.en(rx, 0.18 + hh / 2, rz, 0, function () { this.cilindro(0.008, 0.008, hh, 4, verde); });
              Kc.en(rx, 0.2 + hh, rz, 0, function () { this.escalar(1, 0.75, 1).esfera(0.055, 8, 5, florCol); });
              if (centro) Kc.en(rx, 0.235 + hh, rz, 0, function () { this.esfera(0.02, 5, 3, centro); });
            }
          }
          function veladora(x, z) {
            Kc.en(x, 0.05, z, 0, function () { this.cilindro(0.035, 0.035, 0.1, 8, cera); });
            llamas.push([x, z]);
          }
          var a = of.w / Kk * 0.45;
          if (kk === 'muertos') {
            Kc.en(0, 0.012, 0.02, 0, function () { this.caja(a * 2 + 0.1, 0.02, 0.36, hex('#c9a96b')); });   /* petate */
            maceta(-a, 0, hex(col.flor), hex(col.centro)); maceta(a, 0, hex(col.flor), hex(col.centro));
            for (var p = 0; p < 9; p++) Kc.en(-a * 0.6 + p * a * 0.15, 0.03, 0.15 + (p % 2) * 0.04, 0, function () { this.esfera(0.03, 6, 4, hex(col.flor)); });   /* pétalos */
            [-a * 0.55, -a * 0.18, a * 0.18, a * 0.55].forEach(function (x) { veladora(x, 0.02); });
            Kc.en(0, 0.04, -0.08, 0, function () { this.escalar(1, 0.55, 1).esfera(0.08, 8, 6, hex('#c88a3e')); });   /* pan de muerto */
          } else if (kk === 'posadas') {
            maceta(-a, 0, hex('#c0392b'), hex('#e9b949'), 0.26); maceta(a, 0, hex('#c0392b'), hex('#e9b949'), 0.26);   /* nochebuenas */
            veladora(-a * 0.4, 0.05); veladora(a * 0.4, 0.05);
          } else if (kk === 'patrias') {
            Kc.en(-a, 0.6, 0, 0, function () { this.cilindro(0.012, 0.012, 1.2, 6, madera); });
            [hex(col.band[0]), hex(col.band[1]), hex(col.band[2])].forEach(function (cc, i) { Kc.en(-a + 0.08 + i * 0.16, 1.05, 0, 0, function () { this.caja(0.16, 0.28, 0.01, cc); }); });
            maceta(a, 0, hex(col.band[0]), hex(col.band[2]), 0.24);
          } else if (kk === 'equinoccio') {
            maceta(-a, 0, hex('#f2b632'), hex('#5a3a22'), 0.42); maceta(a, 0, hex('#f2b632'), hex('#5a3a22'), 0.42);   /* girasoles */
          } else {
            maceta(-a, 0, hex(col.band[0]), hex(col.band[1] || col.band[0])); maceta(a, 0, hex(col.band[1] || col.band[0]), hex(col.band[0]));
            veladora(0, 0.05);
          }
          llamas.forEach(function (l) { if (l.length === 2) { var c0 = Math.cos(of.yaw), s0 = Math.sin(of.yaw); l.push(of.x + (c0 * l[0] + s0 * l[1]) * Kk, of.y + 0.13 * Kk, of.z + (-s0 * l[0] + c0 * l[1]) * Kk, Kk); } });
          Kc.soltar();
        }
        /* ======================================================================
           ADORNOS DE PISO Y PARED EN LUGARES LIBRES
           Se buscan rincones junto a los muros por donde se camina (en el plano de la sala) y se
           descartan los que estén:
             · junto a una vitrina (el muro de al lado se mide con un rayo y no puede ser vitrina),
             · cerca de un cuadro o frente a él (donde se para la gente a verlo), aunque esté vacío,
             · cerca de la maqueta, las repisas de objetos, el plano o el lugar donde apareces,
             · en un pasillo angosto (no se estorba el paso) o muy cerca de otro adorno.
           En cada lugar va un arreglo de piso (3D) y, en la pared de atrás, un adorno de papel.
           ====================================================================== */
        var rayoL = null;
        function golpeHorizontal(x, y, z, dx, dz, lejos) {
          if (RayoRapido.listo()) return RayoRapido.lanzar(x, y, z, dx, 0, dz, lejos);
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'); if (!o3) return null;
          rayoL = rayoL || rayoNuevo(); rayoL.set(new THREE.Vector3(x, y, z), new THREE.Vector3(dx, 0, dz).normalize()); rayoL.near = 0; rayoL.far = lejos;
          var g; try { g = rayoL.intersectObject(o3, true); } catch (e) { return null; }
          for (var i = 0; i < g.length; i++) {
            var m = Array.isArray(g[i].object.material) ? g[i].object.material[0] : g[i].object.material;
            if (m && m.visible === false) continue;
            return g[i];
          }
          return null;
        }
        /* ¿hay techo arriba? (si no, es el patio o afuera del edificio: ahí no se adorna) */
        var rayoU = null, ARRIBA_U = new THREE.Vector3(0, 1, 0);
        function bajoTecho(x, y, z, K) {
          if (RayoRapido.listo()) return !!RayoRapido.lanzar(x, y, z, 0, 1, 0, 25 * K);
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'); if (!o3) return true;
          rayoU = rayoU || rayoNuevo(); rayoU.set(new THREE.Vector3(x, y, z), ARRIBA_U); rayoU.near = 0; rayoU.far = 25 * K;
          try { return rayoU.intersectObject(o3, true).length > 0; } catch (e) { return true; }
        }
        function esVitrinaObj(o) { for (var n = o; n; n = n.parent) if (n.name && /vitrina|cube/i.test(n.name)) return true; return false; }
        /* lo que no se debe tapar: cuadros (también los vacíos), maqueta, repisas, plano y el lugar donde apareces */
        function zonasProhibidas(K) {
          var Z = [], P = new THREE.Vector3(), Qt = new THREE.Quaternion(), D = new THREE.Vector3();
          (Museo.puntos || []).forEach(function (p) {
            if (!p || !p.position) return;
            D.set(0, 0, 1).applyQuaternion(p.quaternion || Qt); D.y = 0; if (D.lengthSq() < 1e-4) D.set(0, 0, 1); D.normalize();
            if (muroDelante(p.position, D, 0.7 * K)) D.negate();
            var w = p.caja && p.caja.w ? p.caja.w : (CONFIG.anchoMax || 1.6) + 0.6;
            Z.push({ tipo: 'cuadro', x: p.position.x, z: p.position.z, dx: D.x, dz: D.z, w: w });
          });
          (Museo.obras || []).forEach(function (el) {                    /* por si una obra no tiene empty propio */
            if (!el || !el.object3D) return;
            el.object3D.getWorldPosition(P); el.object3D.getWorldDirection(D); D.y = 0; if (D.lengthSq() < 1e-4) return; D.normalize();
            if (muroDelante(P, D, 0.7 * K)) D.negate();
            var c = el.__obra && el.__obra.caja, w = c && c.w ? c.w : (CONFIG.anchoMax || 1.6) + 0.6;
            Z.push({ tipo: 'cuadro', x: P.x, z: P.z, dx: D.x, dz: D.z, w: w });
          });
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
          if (o3) o3.traverse(function (o) {
            if (!o.name || !/punto[\s_.-]*(mapa|maqueta|objeto|aparicion)/i.test(o.name)) return;
            o.getWorldPosition(P); var es = new THREE.Vector3(); o.getWorldScale(es);
            Z.push({ tipo: 'zona', x: P.x, z: P.z, r: Math.max(Math.abs(es.x), Math.abs(es.z)) * 1.2 + 1.6 * K });
          });
          ['maqueta', 'maqueta-2', 'maqueta-3'].concat([1, 2, 3, 4, 5, 6].map(function (i) { return 'objetos-' + i; })).forEach(function (id) {
            var e = document.getElementById(id); if (!e || !e.object3D) return;
            var b = new THREE.Box3().setFromObject(e.object3D); if (b.isEmpty()) return;
            var c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
            Z.push({ tipo: 'zona', x: c.x, z: c.z, r: Math.max(s.x, s.z) / 2 + 1.2 * K });
          });
          var j = document.getElementById('player');
          if (j) { j.object3D.getWorldPosition(P); Z.push({ tipo: 'zona', x: P.x, z: P.z, r: 2.6 * K }); }
          /* las recepciones de las cartas: el mueble y el lugar donde se para quien lee */
          if (typeof S3D.Cartas !== 'undefined' && S3D.Cartas.zonas) S3D.Cartas.zonas().forEach(function (q) { Z.push({ tipo: 'zona', x: q.x, z: q.z, r: q.r }); });
          return Z;
        }
        function libreDe(Z, x, z, K, estricto) {
          var m = estricto === 'min', f = estricto === false;
          var cerca = m ? 0.35 : f ? 0.55 : 1.1, ver = m ? 2.0 : f ? 2.8 : 4.2, ancho = m ? 0.3 : f ? 0.45 : 0.9, junto = m ? 0.9 : f ? 1.15 : 1.7;
          for (var i = 0; i < Z.length; i++) {
            var q = Z[i], vx = x - q.x, vz = z - q.z, d = Math.hypot(vx, vz);
            if (q.tipo === 'zona') { if (d < q.r) return false; continue; }
            if (d < Math.max(junto * K, q.w / 2 + cerca * K)) return false;   /* junto al cuadro */
            var frente = vx * q.dx + vz * q.dz, lado = Math.abs(-vx * q.dz + vz * q.dx);
            if (frente > -0.3 * K && frente < ver * K && lado < q.w / 2 + ancho * K) return false;   /* donde se para la gente a verlo */
          }
          return true;
        }
        /* ¿cabe el arreglo aquí sin tocar nada? rayos a los lados y al frente a tres alturas */
        function cabeArreglo(x, y, z, wx, wz, mitad, frente, K) {
          var lx = -wz, lz = wx, alturas = [0.25 * K, 0.9 * K, 1.75 * K];
          for (var i = 0; i < alturas.length; i++) {
            var yy = y + alturas[i];
            if (golpeHorizontal(x, yy, z, lx, lz, mitad)) return false;
            if (golpeHorizontal(x, yy, z, -lx, -lz, mitad)) return false;
            if (golpeHorizontal(x, yy, z, -wx, -wz, frente)) return false;
          }
          return true;
        }
        /* el adorno de pared: el muro tiene que ser parejo (y no vitrina) en todo el ancho del adorno */
        function paredPareja(x, y, z, wx, wz, d0, K) {
          var lx = -wz, lz = wx;
          for (var k = -1; k <= 1; k++) {
            var h = golpeHorizontal(x + lx * k * 0.5 * K, y, z + lz * k * 0.5 * K, wx, wz, d0 + 0.6 * K);
            if (!h || esVitrinaObj(h.object) || Math.abs(h.distance - d0) > 0.18 * K) return null;
            if (k === 0) var centro = h;
          }
          return centro;
        }
        /* ======================================================================
           LUGARES SEGUROS para todo lo que se pone en la sala (bancas, gato, ofrenda, mesa,
           vitrola, máquina de coser, niños, adornos…). Un lugar solo se acepta si su HUELLA
           completa (el rectángulo que ocupa el objeto, más un margen) pasa TODAS estas pruebas:
             1. REJILLA: ninguna casilla de la huella toca un muro, una vitrina o una jardinera
                (la rejilla de choques de la sala, a la altura de una persona).
             2. VITRINAS: la huella, con 45 cm de margen, no se cruza con ninguna vitrina ni base
                de maqueta. Se usa la forma REAL de cada vitrina (girada como esté en Blender), no
                una caja que la envuelva, así no se pierden los espacios libres junto a una diagonal.
             3. RAYOS: rayos a lo ancho y a lo largo de la huella, a tres alturas (tobillo, cintura
                y hombro): si alguno pega en algo, el objeto atravesaría la pared y no va.
             4. PISO: el piso es parejo bajo las cuatro esquinas y el centro (sin escalón ni hueco).
             5. PASO: delante del objeto queda espacio para caminar (no tapa un pasillo).
             6. OBRAS: nunca junto a un cuadro, delante de él, ni cerca de la maqueta, el plano,
                las repisas o el lugar donde apareces.
           La búsqueda se hace EN RATOS LIBRES del navegador, unos milisegundos a la vez, para que
           la sala nunca dé un tirón mientras busca (lugaresPoco / jardinPoco).
           Si después aparece una vitrina nueva (o se mueve), firmaVitrinas() cambia y la sala
           revisa otra vez cada lugar: lo que ya no cabe se pasa a otro espacio libre.
           ====================================================================== */
        /* --- las vitrinas, con su forma real en el plano --- */
        var vitCache = { firma: null, cajas: [], t: 0 }, VB = new THREE.Box3(), VP = new THREE.Vector3();
        function cascoConvexo(P) {
          P.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
          function cruz(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
          var lo = [], hi = [], i;
          for (i = 0; i < P.length; i++) { while (lo.length >= 2 && cruz(lo[lo.length - 2], lo[lo.length - 1], P[i]) <= 0) lo.pop(); lo.push(P[i]); }
          for (i = P.length - 1; i >= 0; i--) { while (hi.length >= 2 && cruz(hi[hi.length - 2], hi[hi.length - 1], P[i]) <= 0) hi.pop(); hi.push(P[i]); }
          lo.pop(); hi.pop(); return lo.concat(hi);
        }
        function piezasVitrina() {
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh'), L = [];
          if (!o3) return L;
          o3.traverse(function (o) { if (o.isMesh && !o.userData.esUnion && o.geometry && esVitrinaObj(o)) L.push(o); });
          /* vitrinas que se agreguen desde el código (cualquier objeto de la escena con "vitrina" en el nombre) */
          var esc = mm.sceneEl && mm.sceneEl.object3D;
          if (esc) esc.children.forEach(function (c) { if (c !== o3 && c.name && /vitrina/i.test(c.name)) c.traverse(function (o) { if (o.isMesh && o.geometry && !/sincol|nocol|cotidiano-/i.test(o.name || '')) L.push(o); }); });   /* lo que se mueve o no estorba (figura, halo, tapete) no cuenta */
          return L;
        }
        /* una "firma" barata de las vitrinas: cambia si aparece, se quita o se mueve alguna */
        function firmaVitrinas() {
          var L = piezasVitrina(), f = L.length * 1000003;
          L.forEach(function (o) { var e = o.matrixWorld.elements; f += Math.round(e[12] * 10) * 7 + Math.round(e[14] * 10) * 13 + Math.round((e[0] + e[8]) * 100); });
          return L.length + ':' + f;
        }
        function cajasVitrinas() {
          var ahora = performance.now();
          if (vitCache.firma && ahora - vitCache.t < 2500) return vitCache.cajas;
          var L = piezasVitrina(), firma = firmaVitrinas();
          vitCache.t = ahora;
          if (firma === vitCache.firma) return vitCache.cajas;
          var cajas = [];
          L.forEach(function (o) {
            var g = o.geometry; if (!g.boundingBox) g.computeBoundingBox();
            var b = g.boundingBox; if (!b || b.isEmpty()) return;
            o.updateWorldMatrix(true, false);
            var pts = [], y0 = Infinity, y1 = -Infinity;
            for (var k = 0; k < 8; k++) {
              VP.set(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z).applyMatrix4(o.matrixWorld);
              pts.push([VP.x, VP.z]); if (VP.y < y0) y0 = VP.y; if (VP.y > y1) y1 = VP.y;
            }
            cajas.push({ poli: cascoConvexo(pts), y0: y0, y1: y1, nombre: o.name || '' });
          });
          vitCache = { firma: firma, cajas: cajas, t: ahora };
          return cajas;
        }
        /* ¿se cruzan dos polígonos convexos? (ejes separadores) */
        function chocan(A, B) {
          var polis = [A, B];
          for (var p = 0; p < 2; p++) {
            var P = polis[p];
            for (var i = 0; i < P.length; i++) {
              var a = P[i], b = P[(i + 1) % P.length], nx = a[1] - b[1], nz = b[0] - a[0];
              var mA = Infinity, MA = -Infinity, mB = Infinity, MB = -Infinity, k, d;
              for (k = 0; k < A.length; k++) { d = A[k][0] * nx + A[k][1] * nz; if (d < mA) mA = d; if (d > MA) MA = d; }
              for (k = 0; k < B.length; k++) { d = B[k][0] * nx + B[k][1] * nz; if (d < mB) mB = d; if (d > MB) MB = d; }
              if (MA < mB || MB < mA) return false;
            }
          }
          return true;
        }
        /* el rectángulo de una huella en el mundo: lado ±ancho/2, de "atras" (hacia el muro) a "frente" */
        function rect(bx, bz, wx, wz, mitad, atras, frente) {
          var fx = -wx, fz = -wz, lx = -wz, lz = wx;
          return [[-mitad, -atras], [mitad, -atras], [mitad, frente], [-mitad, frente]].map(function (c) { return [bx + lx * c[0] + fx * c[1], bz + lz * c[0] + fz * c[1]]; });
        }
        function tocaVitrina(poli, y, alto) {
          var C = cajasVitrinas();
          for (var i = 0; i < C.length; i++) { if (C[i].y1 < y || C[i].y0 > y + alto) continue; if (chocan(poli, C[i].poli)) return C[i]; }
          return null;
        }
        /* HUELLAS (en metros de la sala × K): lo que mide cada cosa con su margen */
        var HUELLAS = {
          rincon: { ancho: 1.8, atras: 0.3, frente: 0.95, alto: 1.9, margen: 0.45, paso: 1.0 },
          banca: { ancho: 1.8, atras: 0.3, frente: 0.55, alto: 1.0, margen: 0.4, paso: 1.2 }
        };
        /* la prueba completa de un lugar (bx, bz: centro; wx, wz: hacia el muro de atrás) */
        function huellaLibre(bx, y, bz, wx, wz, K, H) {
          H = H || HUELLAS.rincon;
          var mitad = H.ancho / 2 * K, atras = H.atras * K, frente = H.frente * K, m = H.margen * K, fx = -wx, fz = -wz, lx = -wz, lz = wx;
          /* 2. vitrinas (lo más barato primero) */
          if (tocaVitrina(rect(bx, bz, wx, wz, mitad + m, atras, frente + m), y, H.alto * K)) return false;
          /* 1. rejilla: casillas dentro de la huella (sin la franja pegada al muro de atrás) */
          var RJ = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null;
          if (RJ && RJ.rej) {
            var paso = RJ.G * 0.8;
            for (var u = -mitad; u <= mitad + 1e-6; u += paso) for (var v = -atras * 0.4; v <= frente + 1e-6; v += paso) {
              var ii = RJ.idx(bx + lx * u + fx * v, bz + lz * u + fz * v);
              if (ii < 0 || RJ.rej.lleno[ii]) return false;
            }
            /* 5. paso: delante tiene que quedar por dónde caminar */
            var libres = 0, total = 0;
            for (var u2 = -mitad * 0.9; u2 <= mitad * 0.9 + 1e-6; u2 += paso) for (var v2 = frente + 0.15 * K; v2 <= frente + H.paso * K; v2 += paso) {
              var jj = RJ.idx(bx + lx * u2 + fx * v2, bz + lz * u2 + fz * v2); total++;
              if (jj >= 0 && !RJ.rej.lleno[jj] && RJ.rej.dm[jj] >= 0.2 * K) libres++;
            }
            if (total && libres / total < 0.8) return false;
          }
          /* 3. rayos a tres alturas: a lo ancho (en tres líneas) y a lo largo (en tres carriles) */
          var alturas = [0.12 * K, Math.min(0.8, H.alto * 0.5) * K, Math.max(0.3, H.alto * 0.9) * K];
          for (var a = 0; a < alturas.length; a++) {
            var yy = y + alturas[a];
            var lineas = [-atras * 0.3, frente * 0.5, frente];
            for (var l = 0; l < lineas.length; l++) {
              var ox = bx + fx * lineas[l], oz = bz + fz * lineas[l];
              if (golpeHorizontal(ox, yy, oz, lx, lz, mitad)) return false;
              if (golpeHorizontal(ox, yy, oz, -lx, -lz, mitad)) return false;
            }
            var carriles = [-mitad * 0.92, 0, mitad * 0.92];
            for (var c = 0; c < carriles.length; c++) {
              var sx = bx + lx * carriles[c] - fx * atras * 0.3, sz = bz + lz * carriles[c] - fz * atras * 0.3;
              if (golpeHorizontal(sx, yy, sz, fx, fz, frente + atras * 0.3 + 0.1 * K)) return false;
            }
          }
          /* 4. piso parejo */
          var esq = [[-mitad * 0.9, -atras * 0.5], [mitad * 0.9, -atras * 0.5], [mitad * 0.9, frente * 0.9], [-mitad * 0.9, frente * 0.9]];
          for (var q = 0; q < esq.length; q++) {
            var py = rayoPiso(bx + lx * esq[q][0] + fx * esq[q][1], y + 1.2 * K, bz + lz * esq[q][0] + fz * esq[q][1]);
            if (py == null || Math.abs(py - y) > 0.06 * K) return false;
          }
          return true;
        }

        /* --- la búsqueda de rincones, por pasos (para hacerla en ratos libres) --- */
        function alcanzables(R, P) {
          var rej = R.rej, W = rej.W, H = rej.H, N = rej.N, dm = rej.dm, G = R.G;
          var ini = R.idx(P.x, P.z); if (ini < 0) return null;
          var visto = new Uint8Array(N), cola = new Int32Array(N), a = 0, b = 0, minDm = G * 0.9;
          if (dm[ini] < minDm) { for (var r = 1; r < 6 && dm[ini] < minDm; r++) { var c2 = ini + r; if (c2 < N && dm[c2] >= minDm) ini = c2; } }
          visto[ini] = 1; cola[b++] = ini;
          while (a < b) {
            var i = cola[a++], x = i % W, zz = (i / W) | 0;
            for (var q = 0; q < 4; q++) {
              var nx = x + (q === 0 ? 1 : q === 1 ? -1 : 0), nz = zz + (q === 2 ? 1 : q === 3 ? -1 : 0);
              if (nx < 0 || nz < 0 || nx >= W || nz >= H) continue;
              var jj = nz * W + nx; if (visto[jj] || dm[jj] < minDm) continue;
              visto[jj] = 1; cola[b++] = jj;
            }
          }
          return visto;
        }
        var DIR16 = []; for (var t16 = 0; t16 < 16; t16++) DIR16.push([Math.cos(t16 / 16 * Math.PI * 2), Math.sin(t16 / 16 * Math.PI * 2)]);
        /* el muro más cercano a una casilla (dirección y distancia), mirando en 16 direcciones */
        function muroCercano(R, x0, z0, lejos) {
          var mejor = -1, dmin = Infinity, rej = R.rej;
          DIR16.forEach(function (d, di) {
            for (var s = R.G; s <= lejos; s += R.G * 0.7) {
              var ii = R.idx(x0 + d[0] * s, z0 + d[1] * s); if (ii < 0) break;
              if (rej.lleno[ii]) { if (s < dmin) { dmin = s; mejor = di; } break; }
            }
          });
          return mejor < 0 ? null : { wx: DIR16[mejor][0], wz: DIR16[mejor][1], d: dmin };
        }
        /* asentar un lugar con la espalda pegada al muro: mide el muro de verdad (rayo) y endereza
           el objeto con dos rayos a los lados (así queda paralelo a la pared, no chueco) */
        function asentarEnMuro(x0, y, z0, wx, wz, K, mitad, fondo, pared) {
          var h1 = golpeHorizontal(x0, y + 0.6 * K, z0, wx, wz, 1.6 * K); if (!h1 || esVitrinaObj(h1.object)) return null;
          if (pared) {
            var lx = -wz, lz = wx, d = mitad * 0.8;
            var ha = golpeHorizontal(x0 + lx * d, y + 0.6 * K, z0 + lz * d, wx, wz, h1.distance + 0.8 * K);
            var hb = golpeHorizontal(x0 - lx * d, y + 0.6 * K, z0 - lz * d, wx, wz, h1.distance + 0.8 * K);
            if (!ha || !hb || esVitrinaObj(ha.object) || esVitrinaObj(hb.object)) return null;
            if (Math.abs(ha.distance - h1.distance) > 0.3 * K || Math.abs(hb.distance - h1.distance) > 0.3 * K) return null;   /* esquina o muro quebrado */
            /* la normal del muro con los dos puntos de los lados */
            var ex = ha.point.x - hb.point.x, ez = ha.point.z - hb.point.z, el = Math.hypot(ex, ez);
            if (el > 1e-3) {
              var nx = -ez / el, nz = ex / el;
              if (nx * wx + nz * wz < 0) { nx = -nx; nz = -nz; }
              if (nx * wx + nz * wz > 0.85) { wx = nx; wz = nz; }
            }
            h1 = golpeHorizontal(x0, y + 0.6 * K, z0, wx, wz, 1.6 * K); if (!h1 || esVitrinaObj(h1.object)) return null;
          }
          var centro = fondo + 0.05 * K, mover = h1.distance - centro;
          return { x: x0 + wx * mover, z: z0 + wz * mover, wx: wx, wz: wz, muro: h1 };
        }
        function buscador(K, previos) {
          var R = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null;
          var nada = { paso: function () { return true; }, lugares: function () { return []; } };
          if (!R || !R.rej) return nada;
          var rej = R.rej, G = R.G, N = rej.N, dm = rej.dm;
          var j = document.getElementById('player'), P = new THREE.Vector3(); if (!j) return nada;
          j.object3D.getWorldPosition(P);
          var visto = alcanzables(R, P); if (!visto) return nada;   /* lo que se alcanza caminando: nada se cuela afuera del edificio */
          var cand = [];
          for (var k = 0; k < N; k++) if (visto[k] && dm[k] >= 0.35 * K && dm[k] <= 0.75 * K) cand.push(k);
          var secs = {}, Pq = new THREE.Vector3();
          (Museo.obras || []).forEach(function (el) {
            if (!el || !el.__obra || !el.object3D) return;
            var s = el.__obra.seccion || 1, q = secs[s] || (secs[s] = { num: s, x: 0, z: 0, n: 0, r: 0, pts: [] });
            el.object3D.getWorldPosition(Pq); q.x += Pq.x; q.z += Pq.z; q.n++; q.pts.push([Pq.x, Pq.z]);
          });
          var L = Object.keys(secs).map(function (k2) { var q = secs[k2]; q.x /= q.n; q.z /= q.n; q.pts.forEach(function (p) { q.r = Math.max(q.r, Math.hypot(p[0] - q.x, p[1] - q.z)); }); return q; })
            .sort(function (u, v) { return u.num - v.num; });
          var Z = null, elegidos = (previos || []).map(function (q) { return { x: q.x, z: q.z, viejo: true }; }), separa = 3.2 * K, pruebas = 0, maxPruebas = (+CONFIG.adornosPruebas || 260) * (previos ? 1.6 : 1);
          function probar(ci, estricto) {
            var x0 = R.cx(ci), z0 = R.cz(ci);
            if (elegidos.some(function (e) { return Math.hypot(e.x - x0, e.z - z0) < (estricto === 'min' ? 2.2 * K : separa); })) return null;
            if (!libreDe(Z, x0, z0, K, estricto)) return null;
            var mc = muroCercano(R, x0, z0, 1.4 * K); if (!mc) return null;
            var hondo = R.idx(x0 - mc.wx * 2.2 * K, z0 - mc.wz * 2.2 * K);
            if (hondo < 0 || dm[hondo] < 0.7 * K) return null;              /* no en un pasillo angosto */
            if (++pruebas > maxPruebas) return null;
            var y = rayoPiso(x0, (P.y || 0) + 1.5 * K, z0); if (y == null) return null;
            if (!bajoTecho(x0, y + 0.5 * K, z0, K)) return null;
            var H = HUELLAS.rincon, a = asentarEnMuro(x0, y, z0, mc.wx, mc.wz, K, H.ancho / 2 * K, H.atras * K, true); if (!a) return null;
            if (!libreDe(Z, a.x, a.z, K, estricto)) return null;
            if (!cabeArreglo(a.x, y, a.z, a.wx, a.wz, 0.78 * K, 0.6 * K, K)) return null;
            if (!huellaLibre(a.x, y, a.z, a.wx, a.wz, K, H)) return null;
            var pared = paredPareja(a.x, y + 1.9 * K, a.z, a.wx, a.wz, H.atras * K + 0.05 * K, K);
            return { x: a.x, z: a.z, y: y, wx: a.wx, wz: a.wz, yaw: Math.atan2(-a.wx, -a.wz), desplazado: true, huella: 'rincon',
              pared: pared ? { x: pared.point.x - a.wx * 0.025 * K, y: y + 1.9 * K, z: pared.point.z - a.wz * 0.025 * K, yaw: Math.atan2(-a.wx, -a.wz) } : null };
          }
          /* el recorrido de antes (sección por sección; primero con todo el espacio, luego más pegado),
             pero partido en pasos: cada llamada a paso() trabaja hasta que se le acaba el tiempo */
          var qi = 0, ei = 0, n = 0, propios = 0, cerca = null, cuantos = 0, NIV = [true, false, 'min'];
          function entrarSeccion() {
            var q = L[qi]; cuantos = previos ? 2 : (q.n >= 8 && q.r > 4 * K ? 2 : 1); propios = 0; ei = 0; n = 0;
            var alcance = q.r + 3.5 * K;
            cerca = cand.filter(function (ci) { return Math.hypot(R.cx(ci) - q.x, R.cz(ci) - q.z) <= alcance; })
              .sort(function (u, v) { return Math.hypot(R.cx(u) - q.x, R.cz(u) - q.z) - Math.hypot(R.cx(v) - q.x, R.cz(v) - q.z); });
          }
          /* SEGUNDA VUELTA (para la vida cotidiana): si junto a las obras no hubo suficientes rincones,
             se buscan en TODO el edificio, en los espacios vacíos, bien repartidos (separados ~5 m) y
             empezando por los más cercanos al recorrido */
          var meta = previos ? (+CONFIG.rinconesVida || 8) : 0, gi = 0, global = null, pruebasG = 0, globalMin = false;
          function nuevos() { return elegidos.filter(function (q) { return !q.viejo; }).length; }
          function armarGlobal() {
            var ox = P.x, oz = P.z;
            global = cand.filter(function (ci, k) { return k % 3 === 0; }).sort(function (u, v) { return Math.hypot(R.cx(u) - ox, R.cz(u) - oz) - Math.hypot(R.cx(v) - ox, R.cz(v) - oz); });
          }
          return {
            paso: function (basta) {
              if (!Z) { Z = zonasProhibidas(K); if (basta && basta()) return false; }
              while (qi < L.length) {
                if (!cerca) entrarSeccion();
                if (ei >= NIV.length || propios >= cuantos) { qi++; cerca = null; continue; }
                if (NIV[ei] === 'min' && propios) { ei++; continue; }
                if (n >= cerca.length) { ei++; n = 0; continue; }
                var lug = probar(cerca[n], NIV[ei]); n += 2;
                if (lug) { lug.seccion = L[qi].num; elegidos.push(lug); propios++; }
                if (basta && basta()) return false;
              }
              if (meta && nuevos() < meta) {
                if (!global) { armarGlobal(); separa = 5 * K; pruebas = 0; maxPruebas = 900; }
                while (gi < global.length && nuevos() < meta && pruebas <= maxPruebas) {
                  var lg = probar(global[gi++], false);
                  if (lg) { lg.seccion = 0; elegidos.push(lg); }
                  if (basta && basta()) return false;
                }
                /* TERCERA VUELTA (salas llenas de vitrinas): si aún faltan, con la medida mínima que sigue
                   respetando cuadros, vitrinas y el paso (más pegado, más cerca uno de otro) */
                if (nuevos() < meta && !globalMin) { globalMin = true; gi = 0; separa = 3.4 * K; pruebas = 0; maxPruebas = 900; }
                while (globalMin && gi < global.length && nuevos() < meta && pruebas <= maxPruebas) {
                  var lm = probar(global[gi++], 'min');
                  if (lm) { lm.seccion = 0; elegidos.push(lm); }
                  if (basta && basta()) return false;
                }
              }
              return true;
            },
            lugares: function () { return elegidos.filter(function (q) { return !q.viejo; }); }
          };
        }
        /* previos: lugares ya ocupados (bancas, gato); con ellos se buscan hasta 2 rincones MÁS por sección
           para la vida cotidiana, sin mover los de antes */
        function lugaresLibres(K, previos) {
          var b = buscador(K, previos); b.paso(null); return b.lugares();
        }
        /* lo mismo, en ratos libres: nunca más de ~5 ms seguidos */
        /* mientras se ve la pantalla de carga (#carga) se busca de corrido, en tandas de ~30 ms:
           así las bancas, el gato y la vida cotidiana aparecen junto con el edificio */
        function enCargaSala() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
        function enRatos(b, fin) {
          var pedirLibre = window.requestIdleCallback ? function (f) { window.requestIdleCallback(f, { timeout: 600 }); } : function (f) { setTimeout(function () { f(null); }, 30); };
          var pedir = function (f) { if (enCargaSala()) setTimeout(function () { f(null); }, 0); else pedirLibre(f); };
          (function uno(d) {
            var t0 = performance.now(), carga = enCargaSala(), basta = function () { return carga ? performance.now() - t0 > 30 : d && d.timeRemaining ? d.timeRemaining() < 3 || performance.now() - t0 > 8 : performance.now() - t0 > 5; };
            var listo = false;
            try { listo = b.paso(basta); } catch (e) { listo = true; if (DEPURAR) console.warn('[Lugares]', e); }
            if (listo) { try { fin(b.lugares()); } catch (e2) { console.warn('[Lugares]', e2); } } else pedir(uno);
          })(null);
        }
        function lugaresPoco(K, previos, fin) { enRatos(buscador(K, previos), fin); }

        /* --- BANCAS EN LOS PASILLOS DEL JARDÍN: con la espalda en la jardinera del árbol o de la
               vegetación (empties "arbol" y "vegetacion" del modelo), mirando al pasillo --- */
        function buscadorJardin(K, max) {
          var R = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null;
          var nada = { paso: function () { return true; }, lugares: function () { return []; } };
          var mm = document.getElementById('museo-modelo'), o3 = mm && mm.getObject3D('mesh');
          if (!R || !R.rej || !o3) return nada;
          var rej = R.rej, dm = rej.dm, N = rej.N;
          var j = document.getElementById('player'), P = new THREE.Vector3(); if (!j) return nada;
          j.object3D.getWorldPosition(P);
          var visto = alcanzables(R, P); if (!visto) return nada;
          /* las jardineras */
          var jard = [], Pv = new THREE.Vector3();
          o3.traverse(function (o) {
            if (!o.name || o.isMesh || !/^(vegetacion|arbol)/i.test(o.name)) return;
            o.getWorldPosition(Pv); jard.push({ x: Pv.x, z: Pv.z, arbol: /^arbol/i.test(o.name), n: 0, nombre: o.name });
          });
          if (!jard.length) return nada;
          var yRef = rayoPiso(P.x, P.y + 0.5 * K, P.z); if (yRef == null) yRef = P.y - 1.6 * K;
          function jardinDe(x, z) { var m = null, d = Infinity; jard.forEach(function (g) { var e = Math.hypot(g.x - x, g.z - z); if (e < d) { d = e; m = g; } }); return d < 7 * K ? m : null; }
          /* casillas del pasillo pegadas a un muro, cuyo muro es de jardinera: del otro lado del muro
             hay tierra que no se alcanza caminando (la jardinera) y un empty del jardín cerca */
          var cand = [], kk = 0, listos = false;
          function escanear(basta) {
          for (; kk < N; kk++) {
            var k = kk;
            if ((kk & 255) === 0 && kk && basta && basta()) return false;
            if (!visto[k] || dm[k] < 0.35 * K || dm[k] > 0.7 * K) continue;
            var x0 = R.cx(k), z0 = R.cz(k), mc = muroCercano(R, x0, z0, 1.2 * K); if (!mc) continue;
            /* cruzar el muro: la primera casilla libre del otro lado */
            /* cruzar el muro (aunque sea hueco o de dos caras): el primer tramo libre de al menos 0.8 m;
               si ese tramo se camina, es un muro divisorio; si no, es la tierra de una jardinera */
            var otro = -1, corrido = 0, inicio = -1, seCamina = false;
            for (var s = mc.d; s <= mc.d + 4 * K; s += R.G * 0.6) {
              var ii = R.idx(x0 + mc.wx * s, z0 + mc.wz * s); if (ii < 0) break;
              if (rej.lleno[ii]) { corrido = 0; inicio = -1; seCamina = false; continue; }
              if (inicio < 0) inicio = ii;
              if (visto[ii]) seCamina = true;
              corrido += R.G * 0.6;
              if (corrido >= 0.8 * K) { otro = inicio; break; }
            }
            if (otro < 0 || seCamina) continue;                             /* no hay jardinera detrás: muro divisorio o exterior */
            var g = jardinDe(R.cx(otro), R.cz(otro)); if (!g) continue;
            /* que el pasillo de enfrente sea ancho (la banca no lo estorba) */
            var fr = R.idx(x0 - mc.wx * 1.6 * K, z0 - mc.wz * 1.6 * K);
            if (fr < 0 || !visto[fr] || dm[fr] < 0.5 * K) continue;
            cand.push({ i: k, x: x0, z: z0, wx: mc.wx, wz: mc.wz, g: g, d: Math.hypot(g.x - x0, g.z - z0) });
          }
          /* primero el árbol, luego cada jardinera; dentro de cada una, de la más cercana a su empty */
          cand.sort(function (a, b) { return (b.g.arbol - a.g.arbol) || (a.d - b.d); });
          listos = true; return true;
          }
          var Z = null, elegidos = [], ci = 0, pruebas = 0, porJardin = function (g) { return g.arbol ? 2 : 1; };
          function probar(c) {
            if (c.g.n >= porJardin(c.g)) return null;
            if (elegidos.some(function (e) { return Math.hypot(e.x - c.x, e.z - c.z) < 5.5 * K; })) return null;
            if (!libreDe(Z, c.x, c.z, K, false)) return null;
            if (++pruebas > 600) return null;
            var y = rayoPiso(c.x, yRef + 1.5 * K, c.z); if (y == null || Math.abs(y - yRef) > 0.5 * K) return null;   /* mismo piso que el de la sala */
            var H = HUELLAS.banca, a = asentarEnMuro(c.x, y, c.z, c.wx, c.wz, K, H.ancho / 2 * K, H.atras * K, true); if (!a) return null;
            if (!libreDe(Z, a.x, a.z, K, false)) return null;
            if (!huellaLibre(a.x, y, a.z, a.wx, a.wz, K, H)) return null;
            return { x: a.x, z: a.z, y: y, wx: a.wx, wz: a.wz, yaw: Math.atan2(-a.wx, -a.wz), desplazado: true, huella: 'banca', jardin: c.g.nombre };
          }
          return {
            paso: function (basta) {
              if (!listos) { if (!escanear(basta)) return false; if (basta && basta()) return false; }
              if (!Z) { Z = zonasProhibidas(K); if (basta && basta()) return false; }
              while (ci < cand.length && elegidos.length < max) {
                var c = cand[ci]; ci += 2;
                var lug = probar(c);
                if (lug) { elegidos.push(lug); c.g.n++; }
                if (basta && basta()) return false;
              }
              return true;
            },
            lugares: function () { return elegidos; }
          };
        }
        function jardinPoco(K, max, fin) { enRatos(buscadorJardin(K, max), fin); }
        /* un punto suelto (perro, gallinas): libre de vitrinas y de muros en un radio r */
        function puntoLibre(x, y, z, r, K) {
          if (tocaVitrina([[x - r - 0.4 * K, z - r - 0.4 * K], [x + r + 0.4 * K, z - r - 0.4 * K], [x + r + 0.4 * K, z + r + 0.4 * K], [x - r - 0.4 * K, z + r + 0.4 * K]], y, 1.2 * K)) return false;
          var RJ = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null;
          if (RJ && RJ.rej) for (var u = -r; u <= r + 1e-6; u += RJ.G * 0.8) for (var v = -r; v <= r + 1e-6; v += RJ.G * 0.8) { var ii = RJ.idx(x + u, z + v); if (ii >= 0 && RJ.rej.lleno[ii]) return false; }
          return true;
        }
        /* un rincón libre CERCA de un punto y en el mismo cuarto (se ve desde ahí, sin muro de por medio):
           con las mismas pruebas que los demás rincones (muro atrás, piso parejo, paso al frente, sin tapar
           cuadros, plano, vitrinas ni recepciones). Lo usa la vitrola, que va junto a la recepción de inicio. */
        function lugarCerca(K, P, radio, otros) {
          var R = (typeof Huellas !== 'undefined' && Huellas.rejilla) ? Huellas.rejilla() : null; if (!R || !R.rej) return null;
          var rej = R.rej, dm = rej.dm, Z = zonasProhibidas(K), cand = [];
          for (var k = 0; k < rej.N; k++) {
            if (rej.lleno[k] || dm[k] < 0.35 * K || dm[k] > 0.75 * K) continue;
            var d = Math.hypot(R.cx(k) - P.x, R.cz(k) - P.z); if (d <= radio && d > 1.2 * K) cand.push([d, k]);
          }
          cand.sort(function (a, b) { return a[0] - b[0]; });
          for (var i = 0, pruebas = 0; i < cand.length && pruebas < 240; i++) {
            var x0 = R.cx(cand[i][1]), z0 = R.cz(cand[i][1]);
            if (otros && otros.some(function (o) { return Math.hypot(o.x - x0, o.z - z0) < o.r; })) continue;
            if (!libreDe(Z, x0, z0, K, false)) continue;
            var mc = muroCercano(R, x0, z0, 1.4 * K); if (!mc) continue;
            pruebas++;
            var y = rayoPiso(x0, P.y + 1.5 * K, z0); if (y == null || Math.abs(y - P.y) > 0.3 * K) continue;
            var vx = x0 - P.x, vz = z0 - P.z, vd = Math.hypot(vx, vz);
            if (golpeHorizontal(P.x, y + 1.2 * K, P.z, vx / vd, vz / vd, vd)) continue;                 /* mismo cuarto */
            if (!bajoTecho(x0, y + 0.5 * K, z0, K)) continue;
            var H = HUELLAS.rincon, a = asentarEnMuro(x0, y, z0, mc.wx, mc.wz, K, H.ancho / 2 * K, H.atras * K, true); if (!a) continue;
            if (!libreDe(Z, a.x, a.z, K, false)) continue;
            if (!cabeArreglo(a.x, y, a.z, a.wx, a.wz, 0.78 * K, 0.6 * K, K)) continue;
            if (!huellaLibre(a.x, y, a.z, a.wx, a.wz, K, H)) continue;
            return { x: a.x, z: a.z, y: y, wx: a.wx, wz: a.wz, yaw: Math.atan2(-a.wx, -a.wz), desplazado: true, huella: 'rincon', seccion: 0, pared: null };
          }
          return null;
        }
        /* ¿sigue cabiendo algo que ya se puso? (para cuando aparece una vitrina nueva) */
        function sigueLibre(L, K) {
          if (!L || L.wx == null) return true;
          vitCache.t = 0;                                                 /* revisar con las vitrinas de este momento */
          return huellaLibre(L.x, L.y, L.z, L.wx, L.wz, K, HUELLAS[L.huella] || HUELLAS.rincon);
        }
        /* ---------- arreglos de piso (3D) ---------- */
        function piezaPiso(Kc, L, K, col, variante, llamas) {
          var kk = clave(), dig = S3D.MODO === 'digital';
          function hex(h) { var n = parseInt(String(h).slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
          var barro = hex('#a95c35'), verde = hex('#4f7a35'), cera = hex('#f2ead6'), madera = hex('#6e4527'), manta = hex('#f4efe2'), petate = hex('#c9a96b');
          /* el arreglo se recorre un poco hacia la pared (el centro del lugar queda al frente) */
          var bx = L.desplazado ? L.x : L.x + L.wx * 0.18 * K, bz = L.desplazado ? L.z : L.z + L.wz * 0.18 * K, locales = [];
          Kc.guardar().mover(bx, L.y, bz).girarY(L.yaw).escalar(K, K, K);
          function maceta(x, z, flor, centro, alto, n) {
            Kc.en(x, 0.09, z, 0, function () { this.cilindro(0.1, 0.075, 0.18, 10, barro); });
            Kc.en(x, 0.18, z, 0, function () { this.cilindro(0.104, 0.104, 0.02, 10, hex('#7c3f22')); });
            for (var i = 0; i < (n || 5); i++) {
              var a = i / (n || 5) * Math.PI * 2, rx = x + Math.cos(a) * 0.05, rz = z + Math.sin(a) * 0.05, hh = (alto || 0.32) + (i % 2) * 0.05;
              Kc.en(rx, 0.18 + hh / 2, rz, 0, function () { this.cilindro(0.008, 0.008, hh, 4, verde); });
              Kc.en(rx, 0.2 + hh, rz, 0, function () { this.escalar(1, 0.75, 1).esfera(0.055, 8, 5, flor); });
              if (centro) Kc.en(rx, 0.235 + hh, rz, 0, function () { this.esfera(0.02, 5, 3, centro); });
            }
          }
          function veladora(x, y, z) { Kc.en(x, y + 0.05, z, 0, function () { this.cilindro(0.035, 0.035, 0.1, 8, cera); }); locales.push([x, y + 0.13, z]); }
          function nochebuena(x, z) {
            Kc.en(x, 0.09, z, 0, function () { this.cilindro(0.1, 0.075, 0.18, 10, barro); });
            for (var i = 0; i < 7; i++) { var a = i / 7 * Math.PI * 2; Kc.en(x + Math.cos(a) * 0.07, 0.3, z + Math.sin(a) * 0.07, -a, function () { this.girarX(0.5).caja(0.07, 0.01, 0.14, hex('#c0392b')); }); }
            Kc.en(x, 0.31, z, 0, function () { this.esfera(0.025, 6, 4, hex('#e9b949')); });
          }
          if (kk === 'muertos') {
            if (variante % 2 === 0) {                                    /* ofrenda de tres escalones con mantel */
              [[0.9, 0.22, 0.5, 0], [0.7, 0.22, 0.36, 0.22], [0.5, 0.22, 0.22, 0.44]].forEach(function (e, i) {
                Kc.en(0, e[3] + e[1] / 2, -0.05 - i * 0.07, 0, function () { this.caja(e[0], e[1], e[2], manta); });
                Kc.en(0, e[3] + e[1] - 0.005, -0.05 - i * 0.07 + e[2] / 2 + 0.005, 0, function () { this.caja(e[0] + 0.01, 0.06, 0.01, hex(col.band[i % col.band.length])); });   /* papel picado del mantel */
              });
              [-0.32, -0.1, 0.12, 0.32].forEach(function (x) { veladora(x, 0.22, 0.12); });
              Kc.en(-0.12, 0.47, -0.12, 0, function () { this.escalar(1, 0.55, 1).esfera(0.07, 8, 6, hex('#c88a3e')); });   /* pan de muerto */
              Kc.en(0.13, 0.48, -0.12, 0, function () { this.esfera(0.06, 8, 6, hex('#f6f1e6')); });                       /* calaverita de azúcar */
              Kc.en(0.11, 0.49, -0.07, 0, function () { this.esfera(0.014, 4, 3, hex(col.band[1])); });
              Kc.en(0.15, 0.49, -0.07, 0, function () { this.esfera(0.014, 4, 3, hex(col.band[1])); });
              Kc.en(0, 0.75, -0.2, 0, function () { this.cilindro(0.06, 0.05, 0.08, 8, barro); });                          /* sahumerio */
              maceta(-0.6, 0.05, hex(col.flor), hex(col.centro)); maceta(0.6, 0.05, hex(col.flor), hex(col.centro));
              for (var p = 0; p < 10; p++) Kc.en(-0.25 + p * 0.055, 0.012, 0.42 + (p % 2) * 0.05, 0, function () { this.escalar(1, 0.4, 1).esfera(0.03, 6, 3, hex(col.flor)); });   /* camino de pétalos */
            } else {                                                     /* petate con flores y velas */
              Kc.en(0, 0.01, 0.05, 0, function () { this.caja(1.0, 0.02, 0.5, petate); });
              maceta(-0.32, 0, hex(col.flor), hex(col.centro)); maceta(0.32, 0, hex(col.flor), hex(col.centro), 0.4);
              [-0.12, 0.04, 0.18].forEach(function (x, i) { veladora(x, 0.02, 0.15 - i * 0.02); });
              Kc.en(0.02, 0.06, -0.12, 0, function () { this.cilindro(0.09, 0.07, 0.1, 10, barro); });   /* cazuela de mole */
              Kc.en(0.02, 0.11, -0.12, 0, function () { this.cilindro(0.08, 0.08, 0.01, 10, hex('#5a2618')); });
            }
          } else if (kk === 'posadas') {
            if (variante % 2 === 0) {
              nochebuena(-0.35, 0); nochebuena(0, -0.08); nochebuena(0.35, 0);
              veladora(-0.18, 0, 0.18); veladora(0.18, 0, 0.18);
            } else {                                                     /* piñata de siete picos en su poste y faroles */
              Kc.en(0, 0.9, -0.1, 0, function () { this.cilindro(0.015, 0.02, 1.8, 6, madera); });
              Kc.en(0, 1.55, -0.1, 0, function () { this.esfera(0.15, 10, 8, hex(col.band[2])); });
              for (var s = 0; s < 7; s++) { var an = s / 7 * Math.PI * 2; Kc.guardar().mover(Math.cos(an) * 0.15, 1.55 + Math.sin(an) * 0.15, -0.1).girarZ(an - Math.PI / 2).mover(0, 0.12, 0).cilindro(0, 0.05, 0.22, 6, hex(col.band[s % col.band.length])).soltar(); }
              nochebuena(-0.35, 0.05); nochebuena(0.35, 0.05);
            }
          } else if (kk === 'patrias') {
            Kc.en(-0.25, 0.9, -0.05, 0, function () { this.cilindro(0.015, 0.02, 1.8, 6, madera); });
            [hex(col.band[0]), hex(col.band[1]), hex(col.band[2])].forEach(function (c, i) { Kc.en(-0.25 + 0.1 + i * 0.2, 1.55, -0.05, 0, function () { this.caja(0.2, 0.36, 0.012, c); }); });
            Kc.en(-0.25, 1.82, -0.05, 0, function () { this.esfera(0.03, 6, 4, hex('#c9932f')); });
            maceta(0.3, 0.02, hex(col.band[0]), hex(col.band[2]), 0.24); maceta(0.3, 0.02, hex(col.band[2]), hex(col.band[1]), 0.34, 3);
            if (variante % 2) {                                          /* sombrero de charro junto a la maceta */
              Kc.en(0.05, 0.03, 0.2, 0, function () { this.cilindro(0.22, 0.22, 0.02, 16, hex('#c9a96b')); });
              Kc.en(0.05, 0.1, 0.2, 0, function () { this.cilindro(0.06, 0.08, 0.14, 12, hex('#c9a96b')); });
            }
          } else if (kk === 'equinoccio') {
            maceta(-0.3, 0, hex('#f2b632'), hex('#5a3a22'), 0.55); maceta(0.3, 0, hex('#f2b632'), hex('#5a3a22'), 0.45);
            Kc.en(0, 0.02, 0.1, 0, function () { this.cilindro(0.2, 0.22, 0.04, 16, hex('#a19583')); });   /* sol de piedra */
          } else {
            maceta(-0.32, 0, hex(col.band[0]), hex(col.band[1] || col.band[0])); maceta(0.32, 0, hex(col.band[1] || col.band[0]), hex(col.band[0]));
            Kc.en(0, 0.01, 0.1, 0, function () { this.caja(0.6, 0.02, 0.3, petate); });
            veladora(0, 0.02, 0.12);
          }
          Kc.soltar();
          var c0 = Math.cos(L.yaw), s0 = Math.sin(L.yaw);
          locales.forEach(function (l) { llamas.push([bx + (c0 * l[0] + s0 * l[2]) * K, L.y + l[1] * K, bz + (-s0 * l[0] + c0 * l[2]) * K, K]); });
        }
        /* ---------- adornos de pared (papel recortado, en un solo lienzo) ---------- */
        function atlasPared(dig, col) {
          var CW = 256, N = 2, cv = document.createElement('canvas'); cv.width = CW * N; cv.height = CW;
          var c = cv.getContext('2d'), kk = clave();
          for (var i = 0; i < N; i++) {
            c.save(); c.translate(CW * i + CW / 2, CW / 2);
            if (kk === 'muertos' && i === 0) {                           /* corona de cempasúchil */
              for (var a = 0; a < 22; a++) { var an = a / 22 * Math.PI * 2; flor(c, Math.cos(an) * 86, Math.sin(an) * 86, 20, col); }
              c.fillStyle = col.band[2]; c.fillRect(-10, -60, 20, 120); c.fillRect(-42, -30, 84, 20);
            } else if (kk === 'muertos' || (kk === 'fiesta' && i === 1)) {   /* tira vertical de papel picado */
              for (var b = 0; b < 3; b++) { c.save(); c.translate(0, -118 + b * 80); c.scale(2.4, 2.4); formaBandera(c, 26, 32); c.fillStyle = col.band[(b + 1) % col.band.length]; c.fill(); c.__colorBandera = col.band[(b + 1) % col.band.length]; recorte(c, col.motivos[b % col.motivos.length], 1); c.restore(); }
            } else if (kk === 'posadas' && i === 0) {                    /* corona de pino con moño */
              for (var p = 0; p < 30; p++) { var ap = p / 30 * Math.PI * 2; c.fillStyle = p % 2 ? '#2f6a45' : '#3f8a57'; c.beginPath(); c.ellipse(Math.cos(ap) * 84, Math.sin(ap) * 84, 26, 13, ap + 1.2, 0, 7); c.fill(); }
              for (var e2 = 0; e2 < 6; e2++) { var ae = e2 / 6 * Math.PI * 2 + 0.3; c.fillStyle = '#c0392b'; c.beginPath(); c.arc(Math.cos(ae) * 84, Math.sin(ae) * 84, 9, 0, 7); c.fill(); }
              c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(0, 86); c.lineTo(-40, 64); c.lineTo(-40, 108); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 86); c.lineTo(40, 64); c.lineTo(40, 108); c.closePath(); c.fill();
            } else if (kk === 'posadas' || kk === 'fiesta') {            /* estrella de papel */
              estrella(c, 0, 0, 110, col);
            } else if (kk === 'patrias') {                               /* abanico tricolor */
              for (var r = 3; r >= 1; r--) { c.fillStyle = col.band[3 - r]; c.beginPath(); c.arc(0, 0, r * 38, 0, Math.PI * 2); c.fill(); }
              c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 3;
              for (var f = 0; f < 24; f++) { var af = f / 24 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(af) * 114, Math.sin(af) * 114); c.stroke(); }
              if (i === 1) { c.fillStyle = col.band[0]; c.fillRect(-14, 100, 12, 22); c.fillStyle = col.band[2]; c.fillRect(2, 100, 12, 22); }
            } else {                                                     /* equinoccio: sol de papel */
              sol(c, 0, 0, 112, col);
            }
            c.restore();
          }
          var t = new THREE.CanvasTexture(cv);
          if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 4;
          return { tex: t, N: N };
        }
        function quitar() { if (grupo && grupo.parent) grupo.parent.remove(grupo); grupo = null; }
        function construir() {
          var esc = escena || document.querySelector('a-scene'); if (!esc || !esc.object3D) return;
          var dig = S3D.MODO === 'digital', col = colores(dig), K = escala(), hilos = [], ofrendas = [];
          if (!(Museo.sala && Museo.sala.sinPapelPicado)) { try { hilosVigas(K, hilos); } catch (e) {} }   /* data.js: sinPapelPicado: true lo quita en esa sala */
          /* solo en las vigas: nada sobre los cuadros ni en el piso de las secciones
             (CONFIG.adornosCuadros = true vuelve a poner guirnaldas en los cuadros y ofrendas al pie) */
          if (CONFIG.adornosCuadros === true) { try { hilosCuadros(K, hilos, ofrendas); } catch (e) {} }
          /* arreglos de piso y adornos de pared en rincones libres (lejos de vitrinas, cuadros y demás) */
          var lugares = [];
          if (CONFIG.adornosPisoPared === true) { try { lugares = lugaresLibres(K); } catch (e) { console.warn('[Sala 3D] Sin adornos de piso:', e); } }
          if (!hilos.length && !ofrendas.length && !lugares.length) return;
          quitar();
          grupo = new THREE.Group(); grupo.name = 'adornos-temporada';
          /* banderitas */
          var A = atlas(dig, col), porDiseno = [], lineas = [], n = 0;
          var carteles = (typeof Huellas !== 'undefined' && Huellas.letreros) ? Huellas.letreros() : [];
          /* solo se quita la banderita que de verdad toparía con un letrero (en su plano y a su altura) */
          function tapaCartel(x, z, y) {
            for (var c = 0; c < carteles.length; c++) {
              var q = carteles[c], dx = x - q.x, dz = z - q.z, cy = Math.cos(q.yaw || 0), sy = Math.sin(q.yaw || 0);
              var u = dx * cy - dz * sy, nrm = dx * sy + dz * cy;
              if (Math.abs(u) < q.w + 0.15 * K && Math.abs(nrm) < 0.3 * K && y > q.y - q.h - 0.3 * K && y - 0.3 * K < q.y + q.h + 2.5 * K) return true;
            }
            return false;
          }
          for (var d = 0; d < A.N; d++) porDiseno.push([]);
          hilos.forEach(function (h) {
            var L = Math.hypot(h.bx - h.ax, h.bz - h.az), cuantas = Math.max(2, Math.floor(L / (h.tam * 1.25))), yaw = Math.atan2(-(h.bz - h.az), h.bx - h.ax);   /* la banderita a lo largo del hilo */
            var ant = null;
            for (var i = 0; i <= 16; i++) {                               /* el hilo, en tramos */
              var u = i / 16, p = [h.ax + (h.bx - h.ax) * u, h.y - h.comba * 4 * u * (1 - u), h.az + (h.bz - h.az) * u];
              if (ant) lineas.push(ant[0], ant[1], ant[2], p[0], p[1], p[2]); ant = p;
            }
            for (var j = 0; j < cuantas; j++) {
              var uu = (j + 0.5) / cuantas, x = h.ax + (h.bx - h.ax) * uu, z = h.az + (h.bz - h.az) * uu, y = h.y - h.comba * 4 * uu * (1 - uu);
              if (tapaCartel(x, z, y)) continue;                          /* no atraviesa un letrero de sección */
              porDiseno[(n++) % A.N].push({ x: x, y: y, z: z, yaw: yaw, s: h.tam, giro: (Math.sin(n * 12.9898) * 0.5) * 0.35 });
            }
          });
          var geo = new THREE.PlaneGeometry(1, 1.25); geo.translate(0, -0.625, 0);
          var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = new THREE.Vector3(), Pp = new THREE.Vector3();
          porDiseno.forEach(function (lista, d) {
            if (!lista.length) return;
            var tex = A.tex.clone(); tex.needsUpdate = true; tex.repeat.set(1 / A.N, 1); tex.offset.set(d / A.N, 0);
            var mat = dig ? new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide, toneMapped: false })
                          : new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.DoubleSide });
            conViento(mat, 'papel');                                   /* se mece con el aire (VIENTO.uF = 0 lo deja quieto) */
            var im = new THREE.InstancedMesh(geo, mat, lista.length);
            lista.forEach(function (b, i) { E.set(b.giro, b.yaw, 0); Q.setFromEuler(E); M.compose(Pp.set(b.x, b.y, b.z), Q, S.set(b.s, b.s, b.s)); im.setMatrixAt(i, M); });
            im.instanceMatrix.needsUpdate = true; im.frustumCulled = false; sinRaycast(im);
            grupo.add(im);
          });
          if (lineas.length) {
            var gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.BufferAttribute(new Float32Array(lineas), 3));
            var hilo = new THREE.LineSegments(gl, new THREE.LineBasicMaterial({ color: dig ? 0xbfe9ff : 0x4a3520, transparent: true, opacity: dig ? 0.6 : 0.8 }));
            sinRaycast(hilo); hilo.frustumCulled = false; grupo.add(hilo);
          }
          /* adornos de pared: papel recortado pegado al muro, arriba de cada arreglo de piso */
          var enPared = lugares.filter(function (L) { return L.pared; });
          if (enPared.length) {
            var AP = atlasPared(dig, col), geoP = new THREE.PlaneGeometry(1, 1);
            for (var dp = 0; dp < AP.N; dp++) {
              var lista = enPared.filter(function (L, i) { return i % AP.N === dp; }); if (!lista.length) continue;
              var tp = AP.tex.clone(); tp.needsUpdate = true; tp.repeat.set(1 / AP.N, 1); tp.offset.set(dp / AP.N, 0);
              var mp = dig ? new THREE.MeshBasicMaterial({ map: tp, alphaTest: 0.4, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
                           : new THREE.MeshLambertMaterial({ map: tp, alphaTest: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
              var ip = new THREE.InstancedMesh(geoP, mp, lista.length);
              lista.forEach(function (L, i) { E.set(0, L.pared.yaw, 0); Q.setFromEuler(E); M.compose(Pp.set(L.pared.x, L.pared.y, L.pared.z), Q, S.set(0.95 * K, 0.95 * K, 1)); ip.setMatrixAt(i, M); });
              ip.instanceMatrix.needsUpdate = true; ip.frustumCulled = false; sinRaycast(ip); grupo.add(ip);
            }
          }
          /* ofrendas y arreglos de piso */
          if ((ofrendas.length || lugares.length) && S3D.Maqueta && S3D.Maqueta._Constructor) {
            var Kc = new S3D.Maqueta._Constructor(), llamas = [];
            ofrendas.forEach(function (of) { var l = []; pieza(Kc, of, K, col, l); l.forEach(function (q) { if (q.length > 2) llamas.push(q); }); });
            lugares.forEach(function (L, i) { try { piezaPiso(Kc, L, K, col, i, llamas); } catch (e) {} });
            var go = new THREE.BufferGeometry();
            go.setAttribute('position', new THREE.BufferAttribute(new Float32Array(Kc.pos), 3));
            var cc = new Float32Array(Kc.col);
            if (THREE.ColorManagement && THREE.ColorManagement.enabled) for (var q = 0; q < cc.length; q++) { var v = cc[q]; cc[q] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }
            go.setAttribute('color', new THREE.BufferAttribute(cc, 3)); go.computeVertexNormals(); go.computeBoundingSphere();
            var mo = new THREE.Mesh(go, new THREE.MeshLambertMaterial({ vertexColors: true })); sinRaycast(mo); grupo.add(mo);
            if (llamas.length) {
              var fl = new THREE.InstancedMesh(new THREE.ConeGeometry(0.022, 0.07, 6), new THREE.MeshBasicMaterial({ color: 0xffb347, toneMapped: false }), llamas.length);
              llamas.forEach(function (l, i) { M.compose(Pp.set(l[2], l[3], l[4]), Q.identity(), S.set(l[5], l[5], l[5])); fl.setMatrixAt(i, M); });
              fl.instanceMatrix.needsUpdate = true; fl.frustumCulled = false; sinRaycast(fl); grupo.add(fl);
            }
          }
          grupo.traverse(function (o) { o.matrixAutoUpdate = false; o.updateMatrix(); });
          esc.object3D.add(grupo);
          actividad(500);
          var conAdorno = {}; lugares.forEach(function (L) { conAdorno[L.seccion] = true; });
          console.info('[Sala 3D] Adornos de «' + clave() + '»: ' + hilos.length + ' tramos de papel picado, ' + n + ' banderitas, ' + lugares.length + ' arreglos de piso y ' + enPared.length + ' de pared · secciones adornadas: ' + Object.keys(conAdorno).sort(function (a, b) { return a - b; }).join(', '));
        }
        /* se arma cuando ya hay obras colgadas, y se rehace si cambian el modo o las obras */
        var firmaPend = '', firmaPendT = 0;
        function revisar() {
          if (!activo() || CONFIG.adornosSala === false) { quitar(); firma = ''; return; }
          var nObras = (Museo.obras || []).length; if (!nObras) return;
          var conPlano = (typeof Huellas !== 'undefined' && Huellas.rejilla && Huellas.rejilla()) ? 'p' : '';
          var nCart = (typeof Huellas !== 'undefined' && Huellas.letreros) ? Huellas.letreros().length : 0;
          var f = clave() + ':' + S3D.MODO + ':' + contrasteAlto() + ':' + nObras + ':' + conPlano + ':' + (Museo.puntos || []).length + ':' + nCart;   /* se rehace cuando ya existe el plano de la sala */
          if (f === firma) { if (grupo) grupo.visible = true; return; }
          /* RENDIMIENTO: mientras la sala carga, sus letreros y obras van apareciendo y la firma cambia a
             cada rato; antes se rearmaba todo cada vez (con cientos de rayos). Ahora espera a que se quede
             quieta 3 segundos y a tener los rayos rápidos. */
          if (!RayoRapido.listo()) { RayoRapido.preparar(); return; }
          var ahoraF = performance.now();
          if (f !== firmaPend) { firmaPend = f; firmaPendT = ahoraF; return; }
          if (ahoraF - firmaPendT < 3000) return;
          firma = f; ultimoN = nObras;
          construir();
        }
        return { revisar: revisar, _piso: piezaPiso, _pared: atlasPared, lugares: function (K, previos) { return lugaresLibres(K, previos); },
          lugaresPoco: lugaresPoco, jardinPoco: jardinPoco, sigueLibre: sigueLibre, firmaVitrinas: firmaVitrinas, huella: huellaLibre, puntoLibre: puntoLibre, lugarCerca: lugarCerca, zonas: zonasProhibidas, libreDe: libreDe, alcanzables: alcanzables };
      })();

      function avisar() {
        if (!activo() || clave() === 'fiesta') return;                  /* la fiesta del pueblo ya la anuncia la portada */
        var cl = 'focine-calendario-' + clave() + '-' + new Date().getFullYear();
        try { if (sessionStorage.getItem(cl)) return; } catch (e) {}
        var esperar = setInterval(function () {
          if (Museo.enPortada || Museo.abierto) return;
          clearInterval(esperar);
          try { sessionStorage.setItem(cl, '1'); } catch (e) {}
          var d = datos();
          setTimeout(function () { mostrarAviso(d.texto, 14000, { titulo: d.titulo, icono: d.icono, etiqueta: 'Calendario del valle', prio: 3 }); }, 4000);
        }, 1500);
      }
      return { hoy: function () { return activo() ? clave() : ''; }, adornar: adornar, avisar: avisar, sala: function () { Sala3D.revisar(); }, _sala3d: Sala3D, _colores: colores };
    })();

    /* ------------------------------------------------------------------ 4. UN VISITANTE RECUERDA */
    var Recuerdos = (function () {
      var globo = null, ultimo = 0, siguiente = 0, actual = null, raf = 0, hastaT = 0, dichas = {}, muroT = 0, tapado = false,
          muroPend = false, visAnt = '', trAnt = '', tamGlobo = { w: 0, h: 0 }, medidor = null;
      /* ¿hay un muro entre tus ojos y la cabeza de quien recuerda? (lo mide la sala habitada con sus rayos) */
      function hayMuro(l) {
        var p = pos(); if (!p || !Habitada || !Habitada.muroEntre) return false;
        var K = escala();
        try { return Habitada.muroEntre(p.x, p.z, l.x, l.z, Math.max(p.y, l.y) + 1.5 * K); } catch (e) { return false; }
      }
      function ano(t) { var m = String(t || '').match(/1[89]\d\d|20\d\d/); return m ? m[0] : ''; }
      function corto(t) { t = limpiarTexto(t).replace(/\.$/, ''); return t.length > 58 ? t.slice(0, 55).replace(/\s+\S*$/, '') + '…' : t; }
      /* dic. 2026: FRASES PROPIAS desde data.js (sin tocar código). En la obra: recuerdo: "…" o recuerdos: ["…", "…"];
         en la sala: frasesVisitantes: ["…"] (sirven para cualquier obra). Si hay, se usan la mayoría de las veces. */
      function frasesPropias(it) {
        var L = [];
        [it.recuerdo, it.recuerdos].forEach(function (x) { if (typeof x === 'string' && x.trim()) L.push(x.trim()); else if (Array.isArray(x)) x.forEach(function (y) { if (typeof y === 'string' && y.trim()) L.push(y.trim()); }); });
        var sala = Museo.sala || {}; if (!L.length && Array.isArray(sala.frasesVisitantes)) sala.frasesVisitantes.forEach(function (y) { if (typeof y === 'string' && y.trim()) L.push(y.trim()); });
        return L;
      }
      function frase(it) {
        var propias = frasesPropias(it);
        if (propias.length && Math.random() < 0.75) return propias[Math.floor(Math.random() * propias.length)];
        var t = corto(it.titulo || it.nombre), a = ano(it.anio), L;
        if (it.esPlaca) L = [t + '… su nombre todavía se escucha en el pueblo.', 'A ' + t + ' la buscaban de todos los ranchos.', 'Mi madre hablaba mucho de ' + t + '.'];
        else if (esPersonaje(it) || it.tipo === 'personaje') L = ['¿Te acuerdas de ' + t + '? Yo sí.', 'Todo el pueblo conocía a ' + t + '.', t + '… cuántas historias nos dejó.'];
        else if (esVideo(it)) L = ['Imágenes que se mueven… nunca pensé volver a verlas.', 'Esto lo vimos todos en la plaza, en una función.', '«' + t + '»… así se veía el valle.'];
        else if (esAudio(it)) L = ['Esa voz… la reconocería en cualquier parte.', 'Así se oía la gente de antes.'];
        else L = ['«' + t + '»… yo me acuerdo de eso.', 'Mira nada más… ' + t + '.', 'Mi abuela me contaba de esto.', 'Así era el valle cuando yo era joven.'];
        if (a) L.push(a + '… parece que fue ayer.', 'Cuánto ha cambiado todo desde ' + a + '.');
        return L[Math.floor(Math.random() * L.length)];
      }
      function crearGlobo() {
        globo = document.createElement('div');
        globo.className = 'mm-recuerdo'; globo.setAttribute('role', 'status'); globo.setAttribute('aria-live', 'polite');
        globo.innerHTML = '<small class="mm-recuerdo__eti">Un visitante recuerda</small><span class="mm-recuerdo__txt"></span>';
        document.body.appendChild(globo);
        /* su tamaño se conoce sin preguntarle al navegador en cada cuadro (ResizeObserver avisa solo cuando cambia) */
        if (window.ResizeObserver) {
          medidor = new ResizeObserver(function (e) { var b = e[0] && e[0].borderBoxSize && e[0].borderBoxSize[0];
            if (b) { tamGlobo.w = b.inlineSize; tamGlobo.h = b.blockSize; } else { var r = globo.getBoundingClientRect(); tamGlobo.w = r.width; tamGlobo.h = r.height; } });
          medidor.observe(globo);
        }
        if (!document.getElementById('mm-recuerdo-estilos')) {
          var st = document.createElement('style'); st.id = 'mm-recuerdo-estilos';
          st.textContent = [
            '.mm-recuerdo { position: fixed; left: 0; top: 0; z-index: 54; pointer-events: none; max-width: min(300px, calc(100vw - 32px)); box-sizing: border-box;',
            '  padding: 10px 14px 11px; border-radius: 14px; background: var(--aviso-fondo, var(--mm-panel-fuerte)); color: var(--aviso-tinta, var(--mm-hueso));',
            '  border: 1px solid color-mix(in srgb, var(--cumple, var(--mm-ocre)) 55%, transparent); box-shadow: 0 10px 28px var(--aviso-sombra, rgba(0,0,0,.3));',
            '  -webkit-backdrop-filter: blur(6px); backdrop-filter: blur(6px); opacity: 0; transition: opacity .45s ease; will-change: transform; }',
            '.mm-recuerdo::after { content: ""; position: absolute; left: 50%; bottom: -8px; width: 14px; height: 14px; transform: translateX(-50%) rotate(45deg);',
            '  background: var(--aviso-solido, var(--mm-panel-fuerte)); border-right: 1px solid color-mix(in srgb, var(--cumple, var(--mm-ocre)) 55%, transparent); border-bottom: 1px solid color-mix(in srgb, var(--cumple, var(--mm-ocre)) 55%, transparent); }',
            '.mm-recuerdo.is-visible { opacity: 1; }',
            '.mm-recuerdo__eti { display: block; font: 700 .6rem/1.2 var(--mm-sans, system-ui); letter-spacing: .18em; text-transform: uppercase; color: var(--cumple, var(--mm-ocre)); margin-bottom: 3px; }',
            '.mm-recuerdo__txt { display: block; font: italic 500 .95rem/1.35 var(--mm-serif, Georgia, serif); }',
            'html[data-mode="digital"] .mm-recuerdo { box-shadow: 0 0 22px color-mix(in srgb, var(--mm-ocre) 30%, transparent); }',
            'html.a11y-anim-nada .mm-recuerdo, html[data-animaciones="nada"] .mm-recuerdo { transition: none; }'
          ].join('\n');
          document.head.appendChild(st);
        }
      }
      /* dic. 2026: otras figuras también hablan (el panadero): mismo globo, con su propia etiqueta y su altura */
      function decir(quien, txt, etiqueta, alto) {
        if (!quien || !txt || Museo.abierto || Museo.enPortada || sinAdornos()) return false;
        if (actual && performance.now() < hastaT) return false;                  /* uno a la vez */
        if (!globo) crearGlobo();
        globo.querySelector('.mm-recuerdo__eti').textContent = etiqueta || 'Un visitante recuerda';
        globo.querySelector('.mm-recuerdo__txt').textContent = txt;
        visAnt = ''; trAnt = '';
        if (!window.ResizeObserver) (window.requestIdleCallback || setTimeout)(function () { var r = globo.getBoundingClientRect(); tamGlobo.w = r.width; tamGlobo.h = r.height; });
        var ahoraT = performance.now();
        actual = quien; actual.altoGlobo = alto || 2.0; tapado = false; muroT = ahoraT; hastaT = ahoraT + 5500 * (typeof factorTiempo === 'function' ? factorTiempo() : 1);
        globo.style.visibility = 'hidden';
        requestAnimationFrame(function () { globo.classList.add('is-visible'); });
        if (!raf) raf = requestAnimationFrame(seguir);
        if (S3D.A11Y.audio && typeof Voz !== 'undefined' && !Voz.leyendo()) Voz.anunciar((etiqueta || 'Un visitante') + ': ' + txt);
        return true;
      }
      function seguir() {
        raf = 0;
        if (!actual || !globo) return;
        var cam = escena && escena.camera, ahoraT = performance.now();
        if (!cam || ahoraT > hastaT || Museo.abierto || Museo.enPortada) { ocultar(); return; }
        var K = escala(), l = actual;
        /* el globo nunca se ve a través de un muro: si una pared se pone entre tú y quien recuerda, se esconde
           (el rayo se lanza unas 3 veces por segundo, no en cada cuadro) */
        /* dic. 2026: el rayo contra los muros va en un rato libre (antes, en medio del cuadro, daba tirones de
           ~18 ms al caminar) y el tamaño del globo se mide aparte, nunca justo después de moverlo */
        if (ahoraT - muroT > 450 && !muroPend) {
          muroT = ahoraT; muroPend = true;
          (window.requestIdleCallback || function (f) { return setTimeout(f, 30); })(function () {
            muroPend = false; if (actual === l) tapado = hayMuro(l);
          }, { timeout: 600 });
        }
        V.set(l.x, l.y + (l.altoGlobo || 2.0) * K * 1.05, l.z).project(cam);
        var fuera = tapado || V.z > 1 || Math.abs(V.x) > 1.1 || Math.abs(V.y) > 1.1 || (l.a != null && l.a < 0.3) || (l.m && !l.m.visible);
        var vis = fuera ? 'hidden' : 'visible';
        if (vis !== visAnt) { globo.style.visibility = vis; visAnt = vis; }
        if (!fuera && tamGlobo.w) {
          var x = (V.x + 1) / 2 * innerWidth - tamGlobo.w / 2, y = (1 - V.y) / 2 * innerHeight - tamGlobo.h - 12;
          x = Math.max(12, Math.min(innerWidth - tamGlobo.w - 12, x)); y = Math.max(70, y);
          var tr = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
          if (tr !== trAnt) { globo.style.transform = tr; trAnt = tr; }
        }
        raf = requestAnimationFrame(seguir);
      }
      function ocultar() {
        if (globo) globo.classList.remove('is-visible');
        actual = null; if (raf) { cancelAnimationFrame(raf); raf = 0; }
      }
      function revisar() {
        var ahoraT = performance.now();
        if (actual || CONFIG.visitanteRecuerda === false || sinAdornos() || Museo.abierto || Museo.enPortada) return;
        if (!siguiente) siguiente = ahoraT + 15000;                      /* el primero, ya que llevas un ratito (dic. 2026: antes 40 s) */
        /* dic. 2026: AL ACERCARTE a alguien que todavía no ha dicho nada, habla aunque falte para el turno
           (con un mínimo de 12 s entre globos, para que no se amontonen) */
        var alLlegar = false;
        if (ahoraT < siguiente && ahoraT - ultimo > 12000 && typeof Habitada !== 'undefined' && Habitada.visitantes) {
          var pp = pos();
          if (pp) alLlegar = Habitada.visitantes().some(function (l) { var dd = Math.hypot(l.x - pp.x, l.z - pp.z); return !l.yaHablo && dd > 2.6 * escala() && dd < 5.5 * escala(); });
        }
        if (ahoraT < siguiente && !alLlegar) return;
        if (document.querySelector('.mm-aviso.is-visible')) return;      /* no se encima con un aviso */
        if (typeof Habitada === 'undefined' || !Habitada.visitantes) return;
        var p0 = pos(), cam = escena && escena.camera; if (!p0 || !cam) return;
        var p = { x: p0.x, y: p0.y, z: p0.z };                           /* copia: V se reusa abajo para proyectar */
        var K = escala(), cand = Habitada.visitantes().filter(function (l) {
          var d = Math.hypot(l.x - p.x, l.z - p.z);
          if (d < 3 * K || d > 11 * K) return false;
          V.set(l.x, l.y + 1.6 * K, l.z).project(cam);
          return V.z < 1 && Math.abs(V.x) < 0.8 && Math.abs(V.y) < 0.9;
        });
        /* solo quien de verdad se ve: sin un muro de por medio (se prueban pocos, al azar, para no gastar) */
        for (var mz = cand.length - 1; mz > 0; mz--) { var jz = Math.floor(Math.random() * (mz + 1)), tz = cand[mz]; cand[mz] = cand[jz]; cand[jz] = tz; }
        var l = null;
        for (var iz = 0; iz < Math.min(3, cand.length); iz++) if (!hayMuro(cand[iz])) { l = cand[iz]; break; }
        if (!l) { siguiente = ahoraT + 5000; return; }
        if (alLlegar) { var sinHablar = cand.filter(function (c) { return !c.yaHablo && !hayMuro(c); }); if (!sinHablar.length) return; l = sinHablar[0]; }
        var it = l.el && l.el.__obra && l.el.__obra.item; if (!it) return;
        l.yaHablo = true; ultimo = ahoraT;
        var txt = frase(it), clave = (it.__id || it.titulo) + txt;
        if (dichas[clave]) txt = frase(it);
        dichas[clave] = true;
        if (!globo) crearGlobo();
        globo.querySelector('.mm-recuerdo__eti').textContent = 'Un visitante recuerda';
        globo.querySelector('.mm-recuerdo__txt').textContent = txt;
        visAnt = ''; trAnt = '';
        if (!window.ResizeObserver) (window.requestIdleCallback || setTimeout)(function () { var r = globo.getBoundingClientRect(); tamGlobo.w = r.width; tamGlobo.h = r.height; });
        actual = l; l.altoGlobo = 2.0; tapado = false; muroT = ahoraT; hastaT = ahoraT + 7000 * (typeof factorTiempo === 'function' ? factorTiempo() : 1);
        try { if (Habitada.hablar) Habitada.hablar(l, hastaT - ahoraT); } catch (e) {}   /* te mira y señala la foto mientras habla */
        siguiente = ahoraT + (+CONFIG.recuerdoCada || 45) * 1000 * (0.8 + Math.random() * 0.5);
        globo.style.visibility = 'hidden';
        requestAnimationFrame(function () { globo.classList.add('is-visible'); });
        if (!raf) raf = requestAnimationFrame(seguir);
        if (S3D.A11Y.audio && typeof Voz !== 'undefined' && !Voz.leyendo()) Voz.anunciar('Un visitante recuerda: ' + txt);
      }
      return { revisar: revisar, decir: decir };
    })();

    return {
      iniciar: function (esc) {
        if (listo) return; listo = true;
        escena = esc; jugador = document.getElementById('player');
        setInterval(function () {
          if (document.hidden) return;
          try { Suelo.revisar(); } catch (e) {}
          try { Ambiente.revisar(); } catch (e) {}
        }, 450);
        setInterval(function () { if (!document.hidden) try { Recuerdos.revisar(); } catch (e) {} }, 1500);
        try { Calendario.avisar(); } catch (e) {}
        /* la sala adornada en 3D según la fecha (se arma al tener obras y se rehace si cambia el modo) */
        setTimeout(function () { try { Calendario.sala(); } catch (e) { console.warn('[Sala 3D] Adornos de temporada no disponibles:', e); } }, 4000);
        setInterval(function () { if (!document.hidden) try { Calendario.sala(); } catch (e) {} }, 3000);
      },
      adornarLetrero: function (c, W, H, x0, y0, w, h, dig) { try { Calendario.adornar(c, W, H, x0, y0, w, h, dig); } catch (e) {} },
      temporada: function () { return Calendario.hoy(); },
      temaSonido: function () { return Ambiente.tema(); },
      /* que una figura diga algo en el globo: decir(objeto con x, y, z; texto; etiqueta; altura en metros) */
      decir: function (quien, txt, etiqueta, alto) { try { return Recuerdos.decir(quien, txt, etiqueta, alto); } catch (e) { return false; } },
      _recuerdos: Recuerdos,                                       /* para la terminal de rendimiento (?debug=1) */
      _calendario: Calendario
    };
  })(); S3D.SalaViva = SalaViva;
});