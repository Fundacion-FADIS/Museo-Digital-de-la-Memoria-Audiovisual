/* escena/sala-de-bienvenida.js
   LA SALA DE BIENVENIDA: el cuarto de la recepción de introducción, con diseño de vestíbulo de museo.
   La recepción de introducción (mostrador, carta, archivista) es la de siempre: la arma
   obras/vitrina-de-las-cartas.js; este archivo solo adorna el cuarto a su alrededor y espera a
   que la recepción ya esté puesta para no estorbarle nunca.
   Parte de la sala 3D. Se configura en data.js → salas[…].bienvenida (solo la sala 1 por ahora).
   Usa las piezas de la sala de despedida (S3D.Despedida.util): mismo estilo y mismo modo Antiguo / Digital.
   Comparte con otros archivos: Bienvenida (sus zonas evitan que la vida de la sala ponga cosas encima).
*/
SalaPartes.parte('escena/sala-de-bienvenida', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo;

  /* ======================================================================
     EL DISEÑO: un vestíbulo de museo, con gráficos de exposición grandes y luz de galería
       · CUATRO CARTELES enmarcados (con paspartú y lámpara de galería), cada uno en un paño de ADOBE
         de los muros norte y sur: entre los postes de madera, arriba del zoclo de piedra y abajo de la viga.
           – «Bienvenidas y bienvenidos»: el título de la sala, la sala en números (personajes, videos y
             fotografías, contados de data.js) y la invitación a empezar en la recepción.
           – «Diez personajes, una memoria»: los personajes de la sala con su papel (salen de data.js).
           – «Tu visita en tres pasos»: la recepción, las secciones y la sala de despedida.
           – «Tu recorrido»: los controles (teclas, mouse, toque).
       · Un MEDALLÓN en el piso, en el cruce de caminos (rosa de los vientos con el nombre de la sala),
         y sobre él un ÓCULO de luz en el techo.
       · ALFOMBRA de la puerta del este a la recepción (con tapete de bienvenida) y postes con cordón
         que enmarcan la llegada al mostrador.
       · Una VITRINA con una cámara de cine antigua iluminada, junto al muro este (el «objeto destacado»).
       · Dos MAGUEYES en macetones flanqueando la entrada y una BANCA para leer el mural de personajes.
       · QUIEN ATIENDE te recibe: al acercarte al mostrador te saluda con un globo de diálogo (en 3D:
         los muros lo tapan, nunca se ve a través de una pared) y te invita a abrir la carta.
       · Un LETRERO DE PIE «Comienza aquí» y una FLECHA en el piso junto a la puerta que lleva a la
         sección 1 (la puerta sale del camino de las huellas de la guía).
       · Un TELEVISOR de época en el muro del este con los videos de la sala en bucle y sin sonido
         (sus imágenes, con barrido de pantalla antigua). Clic o E: se abre el video.
       · SONIDO propio: murmullo suave de proyector y el tic-tac del reloj de la recepción al acercarte.
         Se apaga con «Silenciar sonidos».
       · POLVO que flota en los haces de luz de la vitrina y del óculo (un solo dibujo; se mueve en la
         tarjeta de video, no en el procesador). La cámara de la vitrina gira despacio sobre su base.
       · Clic (o E) en la vitrina, los carteles, el televisor y las fotos: se abre su ficha.
       · Una PARED DE FOTOS de la sala (sin texto) en el paño suroeste, una BANCA LARGA en el muro norte,
         un PERCHERO junto a la puerta norte y un PARAGÜERO junto a la puerta sur (repartidos, ver lugares()).
     Sin luces reales. Respeta "Menos movimiento", "Quitar adornos" y el modo Antiguo / Digital.
     Todo lo que se anima o suena trabaja SOLO mientras estás en el cuarto.
     Lo que estorba al caminar (vitrina, macetones, banca, postes, televisor, perchero) colisiona; lo de muros y techo no.

     data.js → salas[…].bienvenida:
       x: [oeste, este], z: [norte, sur]   ← las paredes de adentro del cuarto
       entradaZ: z del centro de la puerta del este (por donde llega la alfombra)
       pasoX: x del centro de las puertas norte y sur (el cruce de caminos)
       adobe: { oeste: [x1, x2], este: [x1, x2], y: [abajo, arriba], fondoNorte: z, fondoSur: z }
              ← los paños de adobe donde van los carteles (medidos en Museo.glb)
       Opcional: tvZ: z del centro del televisor del muro del este (si no, va después del perchero)
     ====================================================================== */
  var Bienvenida = (function () {
    var hecho = false, intentos = 0, C = null, U = null, html = document.documentElement;
    var vivos = [], adornosB = [], ultT = 0;
    var zonasExtra = [];          /* lo que se sumó al cuarto (televisor, banca larga, perchero, letrero…) */
    var escenaRef = null, matVB = null, camG = null, yawCam = 0, cedCanvas = null, fotoCam = '', ultBlob = '';
    var tocables = [], objsT = [];  /* lo que se abre con clic: { obj, item(), real } */
    var Polvo = null, Tv = null, Sal = null, Snd = { on: false };
    var DEPURAR = !!S3D.DEPURAR;
    /* MODO DEBUG (?debug=1): todo lo que trabaja en el vestíbulo pasa por este objeto, así la terminal de
       rendimiento (º o F9) mide cada pieza por separado: «Bienvenida.cuadro», «Bienvenida.tele»… */
    var PERF = {};
    function log() { if (DEPURAR) try { console.info.apply(console, ['[Bienvenida]'].concat([].slice.call(arguments))); } catch (e) {} }
    /* ¿todavía se ve la pantalla de carga (#carga)? Mientras esté puesta, todo se arma DE CORRIDO (sin esperar
       ratos libres): así la recepción entera sale junto con el edificio y nada aparece después */
    function enCarga() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
    function ocio(fn, plazo) { if (enCarga()) { setTimeout(fn, 0); return; } if (window.requestIdleCallback) window.requestIdleCallback(fn, { timeout: plazo || 1500 }); else setTimeout(fn, 60); }

    /* ======================================================================
       LISTA: la pantalla de carga (sala-3d-carga.js) espera el aviso "focine-bienvenida" para abrirse.
       Se avisa cuando el cuarto ya está armado Y ya llegaron sus fotos, las imágenes del televisor,
       el letrero «Comienza aquí» y los sombreadores. Si algo se tarda de más, se avisa igual (nunca
       deja la pantalla de carga trabada).
       ====================================================================== */
    var Lista = (function () {
      var falta = { armado: 1, fotos: 1, tele: 1, letrero: 1, compilado: 1 }, avisado = false, tope = null;
      function avisar(porTiempo) {
        if (avisado) return; avisado = true; clearTimeout(tope);
        if (porTiempo) log('aviso a la carga por tiempo; faltaba:', Object.keys(falta).join(', '));
        else log('recepción completa: se avisa a la pantalla de carga');
        /* dos cuadros dibujados para que ya esté todo en pantalla al abrir */
        var ir = function () { try { document.dispatchEvent(new CustomEvent('focine-bienvenida', { detail: { listos: true } })); } catch (e) {} };
        if (window.requestAnimationFrame) requestAnimationFrame(function () { requestAnimationFrame(ir); }); else setTimeout(ir, 30);
      }
      return {
        marcar: function (que) { if (!falta[que]) return; delete falta[que]; if (!Object.keys(falta).length) avisar(false); },
        todo: function () { avisar(false); },
        /* desde que empieza a armarse, a lo mucho este tiempo de espera para lo que baja de internet */
        plazo: function (ms) { clearTimeout(tope); tope = setTimeout(function () { avisar(true); }, ms); },
        avisado: function () { return avisado; }
      };
    })();

    var dAj = null;   /* las medidas de data.js ya ajustadas a los muros reales del edificio (ver ajustarAlEdificio) */
    function confDatos() { var s = Museo && Museo.sala; var d = s && s.bienvenida; return d && d.x && d.z && d.x.length === 2 && d.z.length === 2 ? d : null; }
    function conf() { return dAj || confDatos(); }

    /* ======================================================================
       SI CAMBIA LA ESTRUCTURA: las medidas de data.js (x, z, entradaZ, pasoX, adobe…) se comparan con los
       muros REALES del modelo antes de armar. Si en Blender el cuarto se movió o cambió de tamaño (hasta
       4 m por lado), todo se recorre a los muros nuevos y la recepción sigue apareciendo completa.
       Se mide con varios rayos por muro y se toma la medida que más se repite: puertas, ventanas, nichos
       o adornos del muro no la engañan. Si un muro no se encuentra, se queda la medida de data.js.
       ====================================================================== */
    function ajustarAlEdificio(d, mallas, y0) {
      var X0 = Math.min(d.x[0], d.x[1]), X1 = Math.max(d.x[0], d.x[1]), Z0 = Math.min(d.z[0], d.z[1]), Z1 = Math.max(d.z[0], d.z[1]);
      var cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2, RR = S3D.RayoRapido, rc = new THREE.Raycaster(), o = new THREE.Vector3(), v = new THREE.Vector3();
      function golpe(ox, oy, oz, dx, dz) {
        if (RR && RR.listo && RR.listo()) { var h = RR.lanzar(ox, oy, oz, dx, 0, dz, 40); return h ? h.distance : null; }
        o.set(ox, oy, oz); v.set(dx, 0, dz); rc.set(o, v); rc.far = 40;
        var hs = rc.intersectObjects(mallas, false); return hs.length ? hs[0].distance : null;
      }
      /* un muro: rayos desde el centro del cuarto, repartidos a lo largo, a dos alturas */
      function muro(eje, signo, esperado) {
        var vals = [], n = 0;
        for (var t = 0.12; t <= 0.881; t += 0.095) [1.0, 2.6].forEach(function (h) {
          n++;
          var ox = eje === 'x' ? cx : X0 + (X1 - X0) * t, oz = eje === 'x' ? Z0 + (Z1 - Z0) * t : cz;
          var dist = golpe(ox, y0 + h, oz, eje === 'x' ? signo : 0, eje === 'z' ? signo : 0);
          if (dist != null) vals.push(eje === 'x' ? ox + signo * dist : oz + signo * dist);
        });
        var mejor = null, cuenta = 0;
        vals.forEach(function (a) {
          var c = vals.filter(function (b) { return Math.abs(a - b) < 0.25; }).length;
          if (c > cuenta || (c === cuenta && mejor != null && Math.abs(a - esperado) < Math.abs(mejor - esperado))) { cuenta = c; mejor = a; }
        });
        if (mejor == null || cuenta < Math.max(4, n * 0.3) || Math.abs(mejor - esperado) > 4) return esperado;
        var cerca = vals.filter(function (b) { return Math.abs(b - mejor) < 0.25; }).sort(function (a, b) { return a - b; });
        return cerca[Math.floor(cerca.length / 2)];
      }
      var nX0 = muro('x', -1, X0), nX1 = muro('x', 1, X1), nZ0 = muro('z', -1, Z0), nZ1 = muro('z', 1, Z1);
      var dX0 = nX0 - X0, dX1 = nX1 - X1, dZ0 = nZ0 - Z0, dZ1 = nZ1 - Z1;
      /* menos de ~20 cm: son los postes y paños de adobe del mismo muro, no un cambio del edificio */
      if (Math.max(Math.abs(dX0), Math.abs(dX1), Math.abs(dZ0), Math.abs(dZ1)) < 0.45 || nX1 - nX0 < 6 || nZ1 - nZ0 < 6) return d;   /* igual que en data.js (o medida dudosa) */
      var n = JSON.parse(JSON.stringify(d)), mx = (dX0 + dX1) / 2, mz = (dZ0 + dZ1) / 2;
      var dentroX = function (x) { return Math.max(nX0 + 0.5, Math.min(nX1 - 0.5, x)); }, dentroZ = function (z) { return Math.max(nZ0 + 0.5, Math.min(nZ1 - 0.5, z)); };
      n.x = [nX0, nX1]; n.z = [nZ0, nZ1];
      if (typeof d.entradaZ === 'number') n.entradaZ = dentroZ(d.entradaZ + mz);
      if (typeof d.pasoX === 'number') n.pasoX = dentroX(d.pasoX + mx);
      if (typeof d.tvZ === 'number') n.tvZ = dentroZ(d.tvZ + dZ1);
      if (d.adobe) {
        var A = d.adobe;
        if (A.oeste) n.adobe.oeste = [dentroX(A.oeste[0] + dX0), dentroX(A.oeste[1] + mx)];
        if (A.este) n.adobe.este = [dentroX(A.este[0] + mx), dentroX(A.este[1] + dX1)];
        if (typeof A.fondoNorte === 'number') n.adobe.fondoNorte = A.fondoNorte + dZ0;
        if (typeof A.fondoSur === 'number') n.adobe.fondoSur = A.fondoSur + dZ1;
      }
      console.info('[Bienvenida] El cuarto cambió en el modelo: se ajustó a sus muros (x ' + nX0.toFixed(2) + ' a ' + nX1.toFixed(2) + ', z ' + nZ0.toFixed(2) + ' a ' + nZ1.toFixed(2) + '). Puedes poner estas medidas en data.js → bienvenida.');
      return n;
    }
    function medidas(d) {
      var X0 = Math.min(d.x[0], d.x[1]), X1 = Math.max(d.x[0], d.x[1]), Z0 = Math.min(d.z[0], d.z[1]), Z1 = Math.max(d.z[0], d.z[1]);
      var ZE = typeof d.entradaZ === 'number' ? d.entradaZ : (Z0 + Z1) / 2, PX = typeof d.pasoX === 'number' ? d.pasoX : (X0 + X1) / 2;
      var hp = 1.05;                                         /* media puerta norte / sur */
      /* los paños de ADOBE entre los postes (data.js → bienvenida.adobe); si no están, se calculan */
      var A = d.adobe || {};
      var oeste = A.oeste || [X0 + 0.18, PX - hp - 1.4], este = A.este || [PX + hp + 1.35, X1 - 0.04];
      var alto = A.y || [1.75, 6.55];
      return { X0: X0, X1: X1, Z0: Z0, Z1: Z1, ZE: ZE, PX: PX, segO: oeste, segE: este, yA: alto,
               fondoN: typeof A.fondoNorte === 'number' ? A.fondoNorte : Z0, fondoS: typeof A.fondoSur === 'number' ? A.fondoSur : Z1 };
    }

    /* dónde van las piezas nuevas de la entrada y del muro sur (lo usan armar() y zonas(), que puede
       llamarse antes de armar: así nadie pone bancas ni gente donde van a ir) */
    function escalaM() { var j = document.getElementById('player'), c = j && j.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }
    /* REPARTIDAS por el cuarto (para que no se amontonen en una esquina):
         · televisor: muro del este, al sur de la entrada (donde iba la foto), solo
         · banca larga: muro norte, bajo el cartel «Tu visita en tres pasos» (esquina noroeste)
         · perchero y paragüero: juntos, junto a la puerta norte, del lado del este
         · el letrero «Comienza aquí»: junto a la puerta de la sección 1, del lado de la recepción
           (en esta sala, la puerta sur: donde antes iba el paragüero) */
    function lugares(m, M, d) {
      /* el televisor, 1.45 veces más grande y centrado en el tramo libre del muro del este (del maguey a la esquina sur) */
      var MT = M * TV_GRANDE, ini = m.ZE + 1.45 + 0.27 * M + 0.2, zTv = d && typeof d.tvZ === 'number' ? d.tvZ : (ini + m.Z1) / 2;
      var xB0 = m.segO[0] + 0.15, largoB = Math.min(2.1 * M, (m.segO[1] - 0.15) - xB0);
      return { xPar: m.PX + 1.05 + 0.45 + 0.62, zPar: m.Z0 + 0.22 * M, xPer: m.PX + 1.05 + 0.45, zPer: m.Z0 + 0.25 * M,
               xTv: m.X1 - 0.27 * MT - 0.04, zTv: zTv, MT: MT,
               tvCabe: zTv + 0.42 * MT < m.Z1 - 0.2 && zTv - 0.42 * MT > m.ZE + 1.45 + 0.27 * M,
               xB0: xB0, largoB: largoB, zB: m.Z0 + 0.3 * M, bancaLarga: largoB > 1.2 * M };
    }
    /* zonas: lo que no debe ocupar nada más (bancas, gente, vitrola, adornos sueltos) */
    function zonas() {
      var d = conf(); if (!d) return [];
      var m = medidas(d), L = [];
      L.push({ x: m.X0 + 6.55, z: m.ZE, r: 1.8 });                                   /* el medallón */
      for (var x = m.X1 - 0.4; x > m.X0 + 4.8; x -= 1.4) L.push({ x: x, z: m.ZE, r: 1.3 });   /* la alfombra */
      L.push({ x: m.X1 - 0.75, z: m.ZE - 3.3, r: 1.2 });                            /* vitrina (muro este, entre la ventana y la puerta) */
      L.push({ x: m.X1 - 0.7, z: m.ZE - 1.45, r: 0.8 }); L.push({ x: m.X1 - 0.7, z: m.ZE + 1.45, r: 0.8 });   /* magueyes */
      [m.segO, m.segE].forEach(function (s) { L.push({ x: (s[0] + s[1]) / 2, z: m.Z1 - 1.2, r: 1.5 }); L.push({ x: (s[0] + s[1]) / 2, z: m.Z0 + 1.2, r: 1.5 }); });   /* frente a los murales */
      var M = escalaM(), q = lugares(m, M, d);
      L.push({ x: q.xPar, z: q.zPar, r: 0.2 * M }, { x: q.xPer, z: q.zPer, r: 0.22 * M });                                /* paragüero y perchero */
      if (q.tvCabe) L.push({ x: q.xTv - 0.1 * q.MT, z: q.zTv, r: 0.55 * q.MT });                                               /* televisor */
      if (q.bancaLarga) for (var xb = q.xB0 + 0.4; xb < q.xB0 + q.largoB; xb += 0.8) L.push({ x: xb, z: q.zB, r: 0.55 });   /* banca larga */
      return L.concat(zonasExtra);
    }

    /* ---------- datos de la sala para los murales ---------- */
    function personajes() {
      /* las fichas de personaje de la sala (data.js las deja en "elementos" con tipo "personaje") */
      var s = Museo && Museo.sala, L = [], vistos = {};
      function sumar(p) {
        if (!p || !p.nombre) return; var n = String(p.nombre).trim(); if (vistos[n]) return; vistos[n] = 1;
        L.push({ nombre: n, rol: String(p.rol || '').split(/[·,;]/)[0].trim() });
      }
      ((s && s.elementos) || []).forEach(function (el) { if (el && el.tipo === 'personaje') sumar(el); });
      if (!L.length) ((s && s.secciones) || []).forEach(function (sec) { sumar(sec && sec.personaje); });
      return L;
    }
    function conteo(tipo) { var s = Museo && Museo.sala; return ((s && s.elementos) || []).filter(function (el) { return el && el.tipo === tipo; }).length; }
    function nombreSala() { var s = Museo && Museo.sala; return String((s && s.nombre) || 'Museo Digital').replace(/[.\s]+$/, ''); }
    /* DATOS DE LA SALA PARA LA RECEPCIÓN (antes estaban escritos para la sala 1) */
    function idSala() { var s = Museo && Museo.sala; return parseInt(s && s.id, 10) || 1; }
    function numSala2() { var n = idSala(); return (n < 10 ? '0' : '') + n; }
    function periodoSala() {                     /* "periodo" en la sala de data.js; la sala 1 conserva el suyo */
      var s = Museo && Museo.sala, p = s && (s.periodo || (s.bienvenida && s.bienvenida.periodo));
      return p ? String(p).trim() : (idSala() === 1 ? '1905–1990' : '');
    }
    function textoSala() {                       /* el texto del cartel principal: "texto" de la bienvenida en data.js, o la descripción */
      var s = Museo && Museo.sala, b = s && s.bienvenida;
      if (b && b.texto) return String(b.texto).trim();
      if (idSala() === 1) return 'Registros audiovisuales y fotográficos de principios del siglo XX: los hitos y las personas que dieron forma al valle, contados por su propia comunidad.';
      return String((s && s.descripcion) || 'Fotografías, videos y testimonios del Valle de Teotihuacán, contados por su propia comunidad.').trim();
    }
    function pasoSecciones() {                   /* paso 2 de la visita: con personas o con temas */
      return personajes().length ? 'Conoce a cada protagonista con sus fotografías, videos y testimonios.' : 'Recorre cada sección con sus fotografías, videos y testimonios.';
    }
    function pctDe(a, b) { return a + b ? Math.round(a / (a + b) * 100) : 0; }

    /* ---------- los carteles (gráfica de exposición, enmarcados, con paspartú) ---------- */
    function mural(tipo, ancho, alto) {
      var CW = 1000, CH = Math.round(CW * alto / ancho), cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null;
      var MG = 46, W = CW - 2 * MG, H = CH - 2 * MG;           /* el paspartú alrededor */
      var SERIF = U.SERIF, SANS = U.SANS, MONO = U.MONO;
      var gente = personajes(), titulo = nombreSala(), nV = conteo('video'), nF = conteo('imagen');
      function pal() {
        var D = U.dig(), oscuro = tipo === 'bienvenida' || tipo === 'controles';
        return {
          D: D, oscuro: oscuro,
          paspartu: D ? '#eef4fa' : '#f6eedb',
          fondo: oscuro ? (D ? '#07142a' : '#3a170b') : (D ? '#e9f1f8' : '#f1e5c9'),
          fondo2: oscuro ? (D ? '#123563' : '#6b2a12') : (D ? '#cfe0f0' : '#e3cd9c'),
          tinta: oscuro ? (D ? '#e9f1f8' : '#f6e7c4') : (D ? '#0a1427' : '#2a1208'),
          suave: oscuro ? (D ? 'rgba(233,241,248,.8)' : 'rgba(246,231,196,.82)') : (D ? 'rgba(10,20,39,.74)' : 'rgba(42,18,8,.76)'),
          acento: D ? (oscuro ? '#38e6d4' : '#0c6f69') : (oscuro ? '#f0b44a' : '#9b2c2c'),
          oro: D ? '#d9b24c' : (oscuro ? '#f3c766' : '#8a5f22'),
          linea: oscuro ? (D ? 'rgba(56,230,212,.4)' : 'rgba(240,180,74,.45)') : (D ? 'rgba(12,111,105,.35)' : 'rgba(138,95,34,.35)')
        };
      }
      function eti(P, txt, y) {
        x.textAlign = 'left'; x.fillStyle = P.acento; x.font = '700 22px ' + MONO;
        x.fillText(txt.split('').join(' '), 64, y); x.fillRect(64, y + 18, 80, 5);
      }
      function lineas(txt, px, py, ancho, alto2, max) { U.envolver(x, txt, ancho).slice(0, max || 9).forEach(function (l, i) { x.fillText(l, px, py + i * alto2); }); }
      function contenido(P) {
        var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.fondo2); g.addColorStop(0.5, P.fondo); g.addColorStop(1, P.fondo);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        for (var i = 0; i < 700; i++) { x.fillStyle = (P.oscuro ? 'rgba(255,255,255,' : 'rgba(0,0,0,') + (Math.random() * 0.035) + ')'; x.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
        x.textBaseline = 'alphabetic';
        if (tipo === 'bienvenida') {
          x.textAlign = 'right'; x.fillStyle = P.D ? 'rgba(56,230,212,.08)' : 'rgba(240,180,74,.1)'; x.font = '700 560px ' + SERIF; x.fillText(numSala2(), W + 20, H * 0.55);
          eti(P, 'MUSEO DIGITAL · SALA ' + idSala(), 110);
          x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = 'italic 600 112px ' + SERIF; x.fillText('Bienvenidas', 56, 270); x.fillText('y bienvenidos', 56, 384);
          x.fillStyle = P.oro; x.font = '600 40px ' + SERIF; lineas(titulo, 64, 470, W - 128, 50, 3);
          x.fillStyle = P.suave; x.font = '400 32px ' + SANS;
          lineas(textoSala(), 64, 620, W - 128, 46, 5);
          /* la sala en números: las personas se cuentan; las obras van en porcentaje (sin cifras de obras) */
          var cifras = [[gente.length || '—', gente.length === 1 ? 'protagonista' : 'protagonistas'], [nV ? pctDe(nV, nF) + ' %' : '—', 'videos'], [nF ? pctDe(nF, nV) + ' %' : '—', 'fotografías']], cw = (W - 128) / 3, cy = H - 430;
          if (!gente.length) cifras[0] = [String(((Museo.sala && Museo.sala.secciones) || []).length || '—'), 'secciones'];
          x.fillStyle = P.linea; x.fillRect(64, cy - 70, W - 128, 2);
          cifras.forEach(function (c2, i2) {
            x.textAlign = 'left'; x.fillStyle = P.acento; x.font = '700 84px ' + SERIF; x.fillText(String(c2[0]), 64 + i2 * cw, cy + 20);
            x.fillStyle = P.suave; x.font = '600 26px ' + SANS; x.fillText(c2[1], 66 + i2 * cw, cy + 62);
          });
          var by = H - 230, bw = W - 128;
          x.fillStyle = P.acento; U.rrect(x, 64, by, bw, 128, 64); x.fill();
          x.fillStyle = P.D ? '#03101f' : '#2a1208'; x.textAlign = 'left';
          x.font = '700 36px ' + SANS; x.fillText('Empieza en la recepción', 112, by + 58);
          x.font = '400 27px ' + SANS; x.fillText('Ahí te espera la carta de bienvenida', 112, by + 98);
          x.beginPath(); x.moveTo(W - 150, by + 40); x.lineTo(W - 104, by + 64); x.lineTo(W - 150, by + 88); x.lineWidth = 9; x.strokeStyle = x.fillStyle; x.lineCap = 'round'; x.stroke();
        } else if (tipo === 'personajes') {
          eti(P, 'EN ESTA SALA', 110);
          var n = gente.length;
          x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = 'italic 600 92px ' + SERIF;
          x.fillText(n ? (n === 10 ? 'Diez' : String(n)) + (n === 1 ? ' protagonista,' : ' protagonistas,') : 'Las voces', 56, 250); x.fillText(n ? 'una memoria' : 'del valle', 56, 350);
          x.fillStyle = P.linea; x.fillRect(64, 400, W - 128, 3);
          var y = 470, paso = Math.min(112, (H - 520) / Math.max(1, n)), gr = Math.min(1, paso / 100);
          gente.forEach(function (p, i4) {
            var yy = y + i4 * paso;
            x.fillStyle = P.acento; x.font = '700 ' + Math.round(34 * gr + 4) + 'px ' + MONO; x.textAlign = 'left'; x.fillText(('0' + (i4 + 1)).slice(-2), 64, yy);
            x.fillStyle = P.tinta; x.font = '600 ' + Math.round(38 * gr + 4) + 'px ' + SERIF; x.fillText(U.envolver(x, p.nombre, W - 230)[0], 156, yy);
            if (p.rol) { x.fillStyle = P.suave; x.font = '400 ' + Math.round(24 * gr + 3) + 'px ' + SANS; x.fillText(U.envolver(x, p.rol, W - 230)[0], 156, yy + Math.round(32 * gr + 4)); }
          });
          if (!n) { x.fillStyle = P.suave; x.font = '400 34px ' + SANS; x.fillText('Recorre las secciones y conoce a sus protagonistas.', 64, 500); }
        } else if (tipo === 'pasos') {
          eti(P, 'ANTES DE EMPEZAR', 110);
          x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = 'italic 600 100px ' + SERIF; x.fillText('Tu visita', 56, 260); x.fillText('en tres pasos', 56, 370);
          var pasos = [
            ['01', 'La recepción', 'Lee la carta de bienvenida: ahí empieza la historia de esta sala.'],
            ['02', 'Las secciones', pasoSecciones()],
            ['03', 'La despedida', 'Al terminar, la sala del fondo guarda la carta de cierre.']
          ];
          var py0 = 470, alto3 = (H - 540) / 3;
          pasos.forEach(function (p, i6) {
            var yy = py0 + i6 * alto3;
            x.strokeStyle = P.acento; x.lineWidth = 4; x.beginPath(); x.arc(122, yy + 64, 58, 0, Math.PI * 2); x.stroke();
            x.fillStyle = P.acento; x.font = '700 46px ' + SERIF; x.textAlign = 'center'; x.fillText(p[0], 122, yy + 80);
            if (i6 < 2) { x.fillStyle = P.linea; x.fillRect(120, yy + 126, 4, alto3 - 124); }
            x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = '600 50px ' + SERIF; x.fillText(p[1], 214, yy + 56);
            x.fillStyle = P.suave; x.font = '400 29px ' + SANS; lineas(p[2], 216, yy + 102, W - 290, 40, 3);
          });
        } else {
          eti(P, 'CÓMO RECORRER LA SALA', 110);
          x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = 'italic 600 100px ' + SERIF; x.fillText('Tu recorrido', 56, 260);
          function tecla(tx, px, py, w) {
            x.fillStyle = P.D ? 'rgba(56,230,212,.14)' : 'rgba(240,180,74,.16)'; U.rrect(x, px, py, w, 72, 14); x.fill();
            x.strokeStyle = P.acento; x.lineWidth = 3; U.rrect(x, px, py, w, 72, 14); x.stroke();
            x.fillStyle = P.tinta; x.font = '700 30px ' + MONO; x.textAlign = 'center'; x.fillText(tx, px + w / 2, py + 48); x.textAlign = 'left';
          }
          var filas = [
            { k: ['W', 'A', 'S', 'D'], t: 'Camina', s: 'También con las flechas' },
            { k: ['Mouse'], t: 'Mira alrededor', s: 'En el teléfono, arrastra con el dedo' },
            { k: ['E'], t: 'Abre una obra', s: 'Acércate y presiona E, Enter o haz clic' },
            { k: ['M'], t: 'Sonido', s: 'Silencia o activa la sala' },
            { k: ['Tab'], t: 'Suelta el mouse', s: 'Para usar el menú y los botones' }
          ];
          var y0 = 330, paso2 = (H - 380) / filas.length;
          filas.forEach(function (f, i5) {
            var py = y0 + i5 * paso2, px = 64;
            f.k.forEach(function (kk) { var w = kk.length > 3 ? 140 : kk.length > 1 ? 100 : 72; tecla(kk, px, py, w); px += w + 10; });
            x.fillStyle = P.tinta; x.font = '600 44px ' + SERIF; x.fillText(f.t, 64, py + 124);
            x.fillStyle = P.suave; x.font = '400 28px ' + SANS; x.fillText(f.s, 64, py + 164);
          });
        }
        x.fillStyle = P.acento; x.fillRect(0, H - 10, W, 10);
      }
      function pintar() {
        var P = pal();
        x.save(); x.fillStyle = P.paspartu; x.fillRect(0, 0, CW, CH);
        x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = 3; x.strokeRect(MG - 3, MG - 3, W + 6, H + 6);   /* corte del paspartú */
        x.translate(MG, MG); x.beginPath(); x.rect(0, 0, W, H); x.clip();
        contenido(P);
        x.restore();
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) Promise.all([document.fonts.load('italic 600 80px Fraunces'), document.fonts.load('600 30px Fraunces'), document.fonts.load('600 30px Inter')]).then(pintar).catch(function () {});
      return t;
    }
    function texMedallon() {
      var S = 1024, cv = U.lienzo(S, S), x = cv.getContext('2d'), t = null, c = S / 2;
      function pintar() {
        var D = U.dig();
        var base = D ? '#0b1c38' : '#5c2511', aro = D ? '#38e6d4' : '#e0a43a', oro = D ? '#d9b24c' : '#f3c766', crema = D ? '#e9f1f8' : '#f6e7c4';
        x.clearRect(0, 0, S, S);
        x.fillStyle = base; x.beginPath(); x.arc(c, c, 500, 0, Math.PI * 2); x.fill();
        x.strokeStyle = aro; x.lineWidth = 14; x.beginPath(); x.arc(c, c, 486, 0, Math.PI * 2); x.stroke();
        x.lineWidth = 3; x.beginPath(); x.arc(c, c, 450, 0, Math.PI * 2); x.stroke(); x.beginPath(); x.arc(c, c, 360, 0, Math.PI * 2); x.stroke();
        /* el texto en el aro */
        /* el texto del aro sale de la sala (antes decía siempre «SALA 1 · REFERENTES CULTURALES») */
        var nomAro = nombreSala().toUpperCase(), per = periodoSala();
        var txt = '  SALA ' + idSala() + ' · ' + nomAro + ' · VALLE DE TEOTIHUACÁN · ' + (per ? per + ' ·  ' : ' ') + 'MUSEO DIGITAL ·';
        if (txt.length > 96 || /VALLE DE TEOTIHUAC/.test(nomAro)) txt = '  SALA ' + idSala() + ' · ' + nomAro + ' · ' + (per ? per + ' ·  ' : ' ') + 'MUSEO DIGITAL ·';   /* nombre largo: sin el valle, para que quepa en el aro */
        if (txt.length > 110) txt = '  SALA ' + idSala() + ' · ' + nomAro.slice(0, 80).replace(/\s+\S*$/, '') + '… ·  MUSEO DIGITAL ·';
        x.fillStyle = oro; x.font = '700 34px ' + U.MONO; x.textAlign = 'center';
        var paso = Math.PI * 2 / txt.length;
        for (var i = 0; i < txt.length; i++) { x.save(); x.translate(c, c); x.rotate(i * paso); x.fillText(txt[i], 0, -394); x.restore(); }
        /* rosa de los vientos */
        x.save(); x.translate(c, c);
        for (var p = 0; p < 8; p++) {
          var largo = p % 2 ? 210 : 330, ancho = p % 2 ? 34 : 58;
          x.save(); x.rotate(p * Math.PI / 4);
          x.fillStyle = p % 2 ? (D ? '#16407a' : '#8a3a1c') : aro; x.beginPath(); x.moveTo(0, -largo); x.lineTo(ancho, 0); x.lineTo(0, 0); x.closePath(); x.fill();
          x.fillStyle = p % 2 ? (D ? '#0f2a50' : '#6b2a14') : (D ? '#0c6f69' : '#b8862e'); x.beginPath(); x.moveTo(0, -largo); x.lineTo(-ancho, 0); x.lineTo(0, 0); x.closePath(); x.fill();
          x.restore();
        }
        x.fillStyle = crema; x.beginPath(); x.arc(0, 0, 40, 0, Math.PI * 2); x.fill();
        x.fillStyle = base; x.font = 'italic 700 46px ' + U.SERIF; x.textAlign = 'center'; x.fillText('1', 0, 16);
        x.restore();
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
    }
    function texTapete() {
      var cv = U.lienzo(768, 384), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = U.dig();
        x.fillStyle = D ? '#0d1f3c' : '#7a1420'; x.fillRect(0, 0, 768, 384);
        for (var i = 0; i < 3000; i++) { x.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.12) + ')'; x.fillRect(Math.random() * 768, Math.random() * 384, 2, 2); }
        x.strokeStyle = D ? '#38e6d4' : '#e0a43a'; x.lineWidth = 10; x.strokeRect(24, 24, 720, 336);
        x.lineWidth = 3; x.strokeRect(44, 44, 680, 296);
        x.textAlign = 'center'; x.fillStyle = D ? '#e9f1f8' : '#f6e7c4'; x.font = 'italic 600 112px ' + U.SERIF; x.fillText('Bienvenida', 384, 215);
        x.fillStyle = D ? '#d9b24c' : '#f3c766'; x.font = '700 30px ' + U.MONO; x.fillText('S A L A   1', 384, 290);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('italic 600 80px Fraunces').then(pintar).catch(function () {});
      return t;
    }
    function texCedula() {
      var cv = U.lienzo(512, 192), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = U.dig();
        x.fillStyle = D ? '#e9f1f8' : '#f1e5c9'; x.fillRect(0, 0, 512, 192);
        x.fillStyle = D ? '#0c6f69' : '#9b2c2c'; x.fillRect(0, 0, 10, 192);
        x.textAlign = 'left'; x.fillStyle = D ? '#0c6f69' : '#8a5f22'; x.font = '700 18px ' + U.MONO; x.fillText('O B J E T O   D E S T A C A D O', 34, 44);
        x.fillStyle = D ? '#0a1427' : '#2a1208'; x.font = 'italic 600 40px ' + U.SERIF; x.fillText('El cine como memoria', 34, 96);
        x.fillStyle = D ? 'rgba(10,20,39,.72)' : 'rgba(42,18,8,.74)'; x.font = '400 20px ' + U.SANS;
        x.fillText('Cámara de cine de manivela, como las que', 34, 136); x.fillText('registraron la vida del valle.', 34, 164);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('italic 600 40px Fraunces').then(pintar).catch(function () {});
      return t;
    }

    function texEtiquetas() {
      /* las etiquetas de las cajas de archivo: una tira con varias, cada caja usa un pedazo */
      var cv = U.lienzo(1024, 128), x = cv.getContext('2d');
      var per = periodoSala().split(/\s*[–-]\s*/), sl = 'SALA ' + idSala();
      var nombres = [per[0] ? sl + ' · ' + per[0] : sl, 'FOTOGRAFÍAS', 'TESTIMONIOS', 'NEGATIVOS', 'CARTAS', per[1] ? sl + ' · ' + per[1] : 'ARCHIVO', 'VIDEO', 'CRÓNICAS'];
      x.fillStyle = '#d9c7a0'; x.fillRect(0, 0, 1024, 128);
      nombres.forEach(function (n, i) {
        var px = i * 128;
        x.fillStyle = '#f4ecd8'; x.fillRect(px + 14, 34, 100, 60);
        x.strokeStyle = 'rgba(60,40,20,.5)'; x.lineWidth = 2; x.strokeRect(px + 14, 34, 100, 60);
        x.fillStyle = '#3a2414'; x.font = '700 11px ' + U.MONO; x.textAlign = 'center'; x.fillText(n, px + 64, 58);
        x.fillStyle = '#9b2c2c'; x.fillRect(px + 34, 70, 60, 3);
        x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(px + 64, 108, 7, 0, Math.PI * 2); x.fill();   /* el agujero para jalarla */
      });
      return U.texDe(cv);
    }
    function texCedulaFoto(foto) {
      var cv = U.lienzo(768, 240), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = U.dig();
        x.fillStyle = D ? '#e9f1f8' : '#f1e5c9'; x.fillRect(0, 0, 768, 240);
        x.fillStyle = D ? '#0c6f69' : '#9b2c2c'; x.fillRect(0, 0, 12, 240);
        x.textAlign = 'left'; x.fillStyle = D ? '#0c6f69' : '#8a5f22'; x.font = '700 22px ' + U.MONO; x.fillText('D E L   A R C H I V O   D E   L A   S A L A', 40, 52);
        x.fillStyle = D ? '#0a1427' : '#2a1208'; x.font = 'italic 600 40px ' + U.SERIF;
        U.envolver(x, foto.titulo || 'Fotografía del archivo', 690).slice(0, 2).forEach(function (l, i) { x.fillText(l, 40, 112 + i * 46); });
        if (foto.anio) { x.fillStyle = D ? 'rgba(10,20,39,.7)' : 'rgba(42,18,8,.72)'; x.font = '600 26px ' + U.SANS; x.fillText(String(foto.anio), 40, 212); }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('italic 600 40px Fraunces').then(pintar).catch(function () {});
      return t;
    }

    /* ---------- piezas ---------- */
    function camara(L, m, M, giran, G) {
      var negro = '#1c1c1c', gris = '#3b3f44', laton = '#c9932f';
      L.add(new THREE.BoxGeometry(0.24 * M, 0.3 * M, 0.42 * M), U.mat4(0, 0.15 * M, 0), negro, m);
      L.add(new THREE.BoxGeometry(0.26 * M, 0.03 * M, 0.44 * M), U.mat4(0, 0.015 * M, 0), gris, m);
      L.add(new THREE.CylinderGeometry(0.065 * M, 0.075 * M, 0.2 * M, 16), U.mat4(0, 0.16 * M, -0.3 * M, 0, 1, 1, 1, Math.PI / 2), gris, m);
      L.add(new THREE.CylinderGeometry(0.08 * M, 0.08 * M, 0.02 * M, 16), U.mat4(0, 0.16 * M, -0.4 * M, 0, 1, 1, 1, Math.PI / 2), laton, m);
      L.add(new THREE.BoxGeometry(0.16 * M, 0.12 * M, 0.06 * M), U.mat4(0, 0.16 * M, -0.43 * M), negro, m);
      L.add(new THREE.CylinderGeometry(0.03 * M, 0.03 * M, 0.14 * M, 10), U.mat4(0.15 * M, 0.23 * M, 0.12 * M, 0, 1, 1, 1, 0, Math.PI / 2), laton, m);
      L.add(new THREE.BoxGeometry(0.02 * M, 0.12 * M, 0.02 * M), U.mat4(0.23 * M, 0.18 * M, 0.12 * M), laton, m);
      L.add(new THREE.BoxGeometry(0.05 * M, 0.06 * M, 0.18 * M), U.mat4(-0.15 * M, 0.26 * M, 0.02 * M), negro, m);
      L.add(new THREE.BoxGeometry(0.04 * M, 0.16 * M, 0.04 * M), U.mat4(0, 0.34 * M, -0.05 * M), negro, m);
      [-0.11, 0.15].forEach(function (zz) {
        var rg = new THREE.Group(); rg.position.set(0, 0.5 * M, zz * M);
        var rl = new U.Lote();
        rl.add(new THREE.CylinderGeometry(0.17 * M, 0.17 * M, 0.06 * M, 24), U.mat4(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2), '#2a2a2a');
        rl.add(new THREE.CylinderGeometry(0.05 * M, 0.05 * M, 0.07 * M, 12), U.mat4(0, 0, 0, 0, 1, 1, 1, 0, Math.PI / 2), laton);
        for (var k = 0; k < 3; k++) rl.add(new THREE.BoxGeometry(0.07 * M, 0.26 * M, 0.04 * M), U.mat4(0, 0, 0, 0, 1, 1, 1, k * Math.PI / 3, 0), '#55595e');
        var mesh = rl.malla(new THREE.MeshLambertMaterial({ vertexColors: true }), 'nocol-bienvenida-rollo');
        U.tinte('muebles', mesh.material);
        rg.add(mesh); giran.push(mesh); rg.applyMatrix4(m); G.add(rg);
      });
    }
    function maguey(L, LP, x, y, z, M) {
      /* macetón cilíndrico de Talavera, tierra y un maguey de hojas largas */
      var perfil = [[0.2, 0], [0.22, 0.03], [0.24, 0.5], [0.27, 0.53], [0.27, 0.58], [0.24, 0.59]].map(function (p) { return new THREE.Vector2(p[0] * M, p[1] * M); });
      LP.add(new THREE.LatheGeometry(perfil, 30), U.mat4(x, y, z), '#ffffff');
      L.add(new THREE.CylinderGeometry(0.235 * M, 0.235 * M, 0.02 * M, 22), U.mat4(x, y + 0.57 * M, z), '#3b2616');
      for (var i = 0; i < 16; i++) {
        var a = i * 2.39996, capa = i < 7 ? 0 : 1, inc = capa ? 0.55 : 0.85, lg = (capa ? 0.6 : 0.72) * M;
        var geo = new THREE.ConeGeometry(0.06 * M, lg, 4); geo.translate(0, lg / 2, 0);
        L.add(geo, U.mat4(x, y + 0.58 * M, z, a, 1, 1, 0.35, inc), i % 2 ? '#5f8a6e' : '#6f9c7c');
      }
      var cen = new THREE.ConeGeometry(0.05 * M, 0.5 * M, 4); cen.translate(0, 0.25 * M, 0);
      L.add(cen, U.mat4(x, y + 0.58 * M, z, 0.3, 1, 1, 0.4), '#7aa886');
    }
    function banca(L, x, y, z, M, ry) {
      var m = U.mat4(x, y, z, ry), largo = 1.4 * M;
      L.add(new THREE.BoxGeometry(largo, 0.09 * M, 0.42 * M), U.mat4(0, 0.44 * M, 0), '#8e1b22', m);
      L.add(new THREE.BoxGeometry(largo + 0.04 * M, 0.04 * M, 0.44 * M), U.mat4(0, 0.38 * M, 0), '#3a2414', m);
      [-1, 1].forEach(function (s) {
        L.add(new THREE.BoxGeometry(0.05 * M, 0.38 * M, 0.38 * M), U.mat4(s * (largo / 2 - 0.12 * M), 0.19 * M, 0), '#3a2414', m);
        L.add(new THREE.BoxGeometry(0.06 * M, 0.02 * M, 0.4 * M), U.mat4(s * (largo / 2 - 0.12 * M), 0.01 * M, 0), '#c9932f', m);
      });
    }

    /* ======================================================================
       LO NUEVO DEL VESTÍBULO — texturas pintadas
       ====================================================================== */
    /* el globo de diálogo de quien atiende: una sola textura que se vuelve a escribir con cada frase */
    function texGlobo() {
      var W = 1024, H = 440, cv = U.lienzo(W, H), x = cv.getContext('2d'), t = null, txt = ['', ''];
      function forma(a, b, w, h, r, cx, cw, ch) {
        x.beginPath(); x.moveTo(a + r, b);
        x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r);
        x.lineTo(cx + cw, b + h); x.lineTo(cx, b + h + ch); x.lineTo(cx - cw, b + h);   /* la colita, hacia quien habla */
        x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath();
      }
      function pintar() {
        var D = U.dig();
        var fondo = D ? '#0b1c38' : '#fbf4e2', borde = D ? '#38e6d4' : '#a8761f', tinta = D ? '#e9f1f8' : '#2a1208', suave = D ? 'rgba(233,241,248,.84)' : 'rgba(42,18,8,.8)';
        x.clearRect(0, 0, W, H);
        x.save(); x.shadowColor = 'rgba(0,0,0,.32)'; x.shadowBlur = 22; x.shadowOffsetY = 6;
        x.fillStyle = fondo; forma(26, 20, W - 52, H - 120, 58, W / 2, 46, 74); x.fill(); x.restore();
        x.strokeStyle = borde; x.lineWidth = 7; forma(26, 20, W - 52, H - 120, 58, W / 2, 46, 74); x.stroke();
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        x.font = 'italic 600 62px ' + U.SERIF; var l1 = U.envolver(x, txt[0], W - 150).slice(0, 2);
        x.font = '500 37px ' + U.SANS; var l2 = txt[1] ? U.envolver(x, txt[1], W - 170).slice(0, 2) : [];
        var alto = l1.length * 68 + (l2.length ? 18 + l2.length * 46 : 0), y = 20 + (H - 120) / 2 - alto / 2;
        x.fillStyle = tinta; x.font = 'italic 600 62px ' + U.SERIF;
        l1.forEach(function (l, i) { x.fillText(l, W / 2, y + 52 + i * 68); });
        x.fillStyle = suave; x.font = '500 37px ' + U.SANS;
        l2.forEach(function (l, i) { x.fillText(l, W / 2, y + l1.length * 68 + 18 + 34 + i * 46); });
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; U.repintar(pintar);   /* sin mipmaps: cambiar de frase cuesta poco */
      return { tex: t, aspecto: W / H, poner: function (a, b) { txt = [a || '', b || '']; pintar(); } };
    }
    /* el letrero de pie «Comienza aquí» */
    function texLetrero(info) {
      var W = 600, H = 800, cv = U.lienzo(W, H), x = cv.getContext('2d'), t = null;
      function flecha(cx, cy, dir, col) {
        x.save(); x.translate(cx, cy); x.rotate(dir === 'izq' ? Math.PI : dir === 'arriba' ? -Math.PI / 2 : 0);
        x.fillStyle = col; x.beginPath();
        x.moveTo(-120, -26); x.lineTo(30, -26); x.lineTo(30, -70); x.lineTo(124, 0); x.lineTo(30, 70); x.lineTo(30, 26); x.lineTo(-120, 26); x.closePath(); x.fill();
        x.restore();
      }
      function pintar() {
        var D = U.dig(), fondo = D ? '#07142a' : '#3a170b', fondo2 = D ? '#123563' : '#6b2a12', tinta = D ? '#e9f1f8' : '#f6e7c4';
        var acento = D ? '#38e6d4' : '#f0b44a', oro = D ? '#d9b24c' : '#f3c766', suave = D ? 'rgba(233,241,248,.8)' : 'rgba(246,231,196,.82)';
        var g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, fondo2); g.addColorStop(0.55, fondo); g.addColorStop(1, fondo);
        x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.strokeStyle = oro; x.lineWidth = 8; x.strokeRect(18, 18, W - 36, H - 36); x.lineWidth = 2; x.strokeRect(34, 34, W - 68, H - 68);
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        x.fillStyle = acento; x.font = '700 26px ' + U.MONO; x.fillText('E L   R E C O R R I D O', W / 2, 104);
        x.fillStyle = tinta; x.font = 'italic 600 112px ' + U.SERIF; x.fillText('Comienza', W / 2, 232); x.fillText('aquí', W / 2, 338);
        flecha(W / 2, 452, info.flecha, acento);
        x.fillStyle = P_linea(D); x.fillRect(80, 548, W - 160, 3);
        x.fillStyle = oro; x.font = '700 34px ' + U.MONO; x.fillText('SECCIÓN ' + (info.num || 1), W / 2, 604);
        x.fillStyle = tinta; x.font = '600 40px ' + U.SERIF;
        U.envolver(x, info.nombre || 'La primera sección', W - 120).slice(0, 2).forEach(function (l, i) { x.fillText(l, W / 2, 660 + i * 46); });
        x.fillStyle = suave; x.font = '500 24px ' + U.SANS; x.fillText(S3D.CONFIG && S3D.CONFIG.huellasGuia === false ? 'Sigue la flecha de arriba' : 'Sigue las huellas del piso', W / 2, H - 58);
        if (t) t.needsUpdate = true;
      }
      function P_linea(D) { return D ? 'rgba(56,230,212,.4)' : 'rgba(240,180,74,.45)'; }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('italic 600 80px Fraunces').then(pintar).catch(function () {});
      return t;
    }
    /* la flecha pintada en el piso (la punta hacia arriba de la textura) */
    function texFlechaPiso() {
      var S = 512, cv = U.lienzo(S, S), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = U.dig(), col = D ? 'rgba(56,230,212,.92)' : 'rgba(240,180,74,.92)', borde = D ? '#0b1c38' : '#3a170b';
        x.clearRect(0, 0, S, S);
        x.beginPath(); x.moveTo(256, 30); x.lineTo(430, 210); x.lineTo(318, 210); x.lineTo(318, 380); x.lineTo(194, 380); x.lineTo(194, 210); x.lineTo(82, 210); x.closePath();
        x.fillStyle = col; x.fill(); x.lineWidth = 10; x.strokeStyle = borde; x.stroke();
        x.fillStyle = col; x.font = '700 50px ' + U.MONO; x.textAlign = 'center'; x.fillText('COMIENZA AQUÍ', 256, 468);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
    }
    /* la carta de ajuste del televisor, mientras llegan las imágenes de los videos */
    function texCartaAjuste() {
      var cv = U.lienzo(512, 384), x = cv.getContext('2d');
      var barras = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
      barras.forEach(function (c, i) { x.fillStyle = c; x.fillRect(i * 512 / 7, 0, 512 / 7 + 1, 384); });
      x.fillStyle = 'rgba(0,0,0,.55)'; x.beginPath(); x.arc(256, 192, 120, 0, Math.PI * 2); x.fill();
      x.strokeStyle = '#f2f2f2'; x.lineWidth = 4; x.beginPath(); x.arc(256, 192, 120, 0, Math.PI * 2); x.stroke();
      x.fillStyle = '#f2f2f2'; x.textAlign = 'center'; x.font = '700 28px ' + U.MONO; x.fillText('MUSEO DIGITAL', 256, 186);
      x.font = '600 22px ' + U.SANS; x.fillText('Sala 1 · en un momento', 256, 222);
      return new THREE.CanvasTexture(cv);           /* sin espacio de color: el televisor lo muestra tal cual */
    }
    /* la cédula del televisor: qué se ve en pantalla */
    function texCedulaTv() {
      var cv = U.lienzo(768, 230), x = cv.getContext('2d'), t = null, it = null;
      function pintar() {
        var D = U.dig();
        x.fillStyle = D ? '#e9f1f8' : '#f1e5c9'; x.fillRect(0, 0, 768, 230);
        x.fillStyle = D ? '#0c6f69' : '#9b2c2c'; x.fillRect(0, 0, 12, 230);
        x.textAlign = 'left'; x.fillStyle = D ? '#0c6f69' : '#8a5f22'; x.font = '700 22px ' + U.MONO; x.fillText('E N   P A N T A L L A', 40, 50);
        x.fillStyle = D ? '#0a1427' : '#2a1208'; x.font = 'italic 600 38px ' + U.SERIF;
        U.envolver(x, it ? S3D.limpiarTexto(it.titulo) || 'Video de la sala' : 'Los videos de la sala', 690).slice(0, 2).forEach(function (l, i) { x.fillText(l, 40, 102 + i * 42); });
        x.fillStyle = D ? 'rgba(10,20,39,.7)' : 'rgba(42,18,8,.72)'; x.font = '600 22px ' + U.SANS;
        x.fillText(S3D.ESTA_TACTIL ? 'Toca el televisor para verlo con sonido' : 'Acércate y presiona E (o haz clic) para verlo con sonido', 40, 204);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      return { tex: t, poner: function (v) { if (v === it) return; it = v; pintar(); } };
    }

    /* ======================================================================
       LO NUEVO DEL VESTÍBULO — piezas (todas en los lotes del cuarto: pocas llamadas de dibujo)
       ====================================================================== */
    /* televisor de consola de los años cincuenta (frente = +z local, sobre el piso) */
    function televisor(L, mT, M) {
      var nogal = '#5a3a1e', oscuro = '#2c1a0e', laton = '#c9932f', tela = '#c8b38a', bisel = '#1a1410';
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) {
        L.add(new THREE.CylinderGeometry(0.016 * M, 0.011 * M, 0.42 * M, 8), U.mat4(q[0] * 0.33 * M, 0.21 * M, q[1] * 0.16 * M), oscuro, mT);
        L.add(new THREE.CylinderGeometry(0.014 * M, 0.014 * M, 0.03 * M, 8), U.mat4(q[0] * 0.33 * M, 0.015 * M, q[1] * 0.16 * M), laton, mT);
      });
      L.add(new THREE.BoxGeometry(0.8 * M, 0.04 * M, 0.48 * M), U.mat4(0, 0.43 * M, 0), oscuro, mT);
      L.add(new THREE.BoxGeometry(0.78 * M, 0.6 * M, 0.46 * M), U.mat4(0, 0.74 * M, 0), nogal, mT);
      L.add(new THREE.BoxGeometry(0.82 * M, 0.03 * M, 0.5 * M), U.mat4(0, 1.055 * M, 0), oscuro, mT);
      L.add(new THREE.BoxGeometry(0.54 * M, 0.44 * M, 0.02 * M), U.mat4(-0.09 * M, 0.75 * M, 0.235 * M), bisel, mT);
      L.add(new THREE.BoxGeometry(0.17 * M, 0.3 * M, 0.012 * M), U.mat4(0.27 * M, 0.83 * M, 0.232 * M), tela, mT);
      for (var r = 0; r < 6; r++) L.add(new THREE.BoxGeometry(0.17 * M, 0.008 * M, 0.016 * M), U.mat4(0.27 * M, (0.7 + r * 0.052) * M, 0.238 * M), oscuro, mT);
      [0.23, 0.31].forEach(function (xk) { L.add(new THREE.CylinderGeometry(0.03 * M, 0.033 * M, 0.035 * M, 14), U.mat4(xk * M, 0.6 * M, 0.25 * M, 0, 1, 1, 1, Math.PI / 2), laton, mT); });
      L.add(new THREE.BoxGeometry(0.12 * M, 0.022 * M, 0.006 * M), U.mat4(-0.09 * M, 0.49 * M, 0.234 * M), laton, mT);
      /* la antena de conejo */
      L.add(new THREE.BoxGeometry(0.11 * M, 0.035 * M, 0.08 * M), U.mat4(0.16 * M, 1.088 * M, -0.06 * M), oscuro, mT);
      [-1, 1].forEach(function (q) {
        var a = q * 0.55, lg = 0.5 * M;
        L.add(new THREE.CylinderGeometry(0.004 * M, 0.006 * M, lg, 5), U.mat4(0.16 * M - Math.sin(a) * lg / 2, 1.1 * M + Math.cos(a) * lg / 2, -0.06 * M, 0, 1, 1, 1, 0, a), laton, mT);
      });
    }
    /* perchero de madera con sombrero y bufanda (compacto: cabe entre la vitrina y el maguey).
       mira: hacia dónde queda el cuarto (radianes, para que el sombrero dé hacia ti) */
    function perchero(L, x, y, z, M, mira) {
      var mad = '#3a2414', laton = '#c9932f', hP = 1.78 * M;
      L.add(new THREE.CylinderGeometry(0.022 * M, 0.03 * M, hP, 10), U.mat4(x, y + hP / 2, z), mad);
      L.add(new THREE.SphereGeometry(0.045 * M, 10, 8), U.mat4(x, y + hP + 0.03 * M, z), laton);
      for (var i = 0; i < 3; i++) {
        var a = i * 2.094 + 0.5;
        L.add(new THREE.BoxGeometry(0.04 * M, 0.035 * M, 0.17 * M), U.mat4(x + Math.sin(a) * 0.08 * M, y + 0.03 * M, z + Math.cos(a) * 0.08 * M, a), mad);
        L.add(new THREE.CylinderGeometry(0.02 * M, 0.02 * M, 0.02 * M, 8), U.mat4(x + Math.sin(a) * 0.155 * M, y + 0.01 * M, z + Math.cos(a) * 0.155 * M), laton);
      }
      var puntas = [];
      for (var h = 0; h < 4; h++) {
        var b = (mira || 0) + h * Math.PI / 2, lg = 0.17 * M, inc = 0.9;
        L.add(new THREE.CylinderGeometry(0.009 * M, 0.009 * M, lg, 5), U.mat4(x + Math.sin(b) * (0.03 * M + Math.sin(inc) * lg / 2), y + hP - 0.14 * M + Math.cos(inc) * lg / 2, z + Math.cos(b) * (0.03 * M + Math.sin(inc) * lg / 2), b, 1, 1, 1, inc), laton);
        puntas.push([x + Math.sin(b) * (0.03 * M + Math.sin(inc) * lg), y + hP - 0.14 * M + Math.cos(inc) * lg, z + Math.cos(b) * (0.03 * M + Math.sin(inc) * lg), b]);
      }
      var s0 = puntas[0];                                                                  /* el sombrero, del lado del cuarto */
      L.add(new THREE.CylinderGeometry(0.15 * M, 0.15 * M, 0.012 * M, 18), U.mat4(s0[0], s0[1] + 0.01 * M, s0[2], 0, 1, 1, 1, 0.25), '#2b2420');
      L.add(new THREE.CylinderGeometry(0.085 * M, 0.095 * M, 0.11 * M, 16), U.mat4(s0[0], s0[1] + 0.065 * M, s0[2], 0, 1, 1, 1, 0.25), '#2b2420');
      L.add(new THREE.CylinderGeometry(0.097 * M, 0.097 * M, 0.025 * M, 16), U.mat4(s0[0], s0[1] + 0.03 * M, s0[2], 0, 1, 1, 1, 0.25), '#7a1420');
      var s2 = puntas[2];                                                                  /* la bufanda, del lado del muro */
      L.add(new THREE.BoxGeometry(0.1 * M, 0.62 * M, 0.018 * M), U.mat4(s2[0] + Math.sin(s2[3]) * 0.01 * M, s2[1] - 0.31 * M, s2[2] + Math.cos(s2[3]) * 0.01 * M, s2[3] + Math.PI / 2), '#7a1420');
      L.add(new THREE.BoxGeometry(0.1 * M, 0.025 * M, 0.02 * M), U.mat4(s2[0], s2[1] - 0.6 * M, s2[2], s2[3] + Math.PI / 2), '#c9932f');
    }
    /* paragüero de Talavera con dos paraguas */
    function paraguero(L, x, y, z, M) {
      L.add(new THREE.CylinderGeometry(0.12 * M, 0.105 * M, 0.55 * M, 18), U.mat4(x, y + 0.275 * M, z), '#ece4d2');
      [0.1, 0.44].forEach(function (yy) { L.add(new THREE.CylinderGeometry(0.122 * M - yy * 0.03 * M, 0.122 * M - yy * 0.03 * M, 0.035 * M, 18), U.mat4(x, y + yy * M, z), '#2d4f8a'); });
      L.add(new THREE.CylinderGeometry(0.127 * M, 0.127 * M, 0.02 * M, 18), U.mat4(x, y + 0.55 * M, z), '#c9932f');
      [[0.035, 0.02, 0.1, '#1d1d22'], [-0.04, -0.03, -0.12, '#7a1420']].forEach(function (u) {
        var px = x + u[0] * M, pz = z + u[1] * M;
        L.add(new THREE.CylinderGeometry(0.035 * M, 0.05 * M, 0.42 * M, 8), U.mat4(px, y + 0.58 * M, pz, 0, 1, 1, 1, 0, u[2]), u[3]);
        L.add(new THREE.CylinderGeometry(0.007 * M, 0.007 * M, 0.16 * M, 6), U.mat4(px - Math.sin(u[2]) * 0.28 * M, y + 0.86 * M, pz, 0, 1, 1, 1, 0, u[2]), '#c9932f');
        L.add(new THREE.TorusGeometry(0.035 * M, 0.009 * M, 6, 12, Math.PI), U.mat4(px - Math.sin(u[2]) * 0.3 * M + 0.035 * M, y + 0.95 * M, pz, 0, 1, 1, 1, 0, u[2]), '#5a3a1e');
      });
    }
    /* banca larga de cine, con respaldo (frente = +z local) */
    function bancaLarga(L, x, y, z, M, ry, largo) {
      var m = U.mat4(x, y, z, ry), mad = '#3a2414', laton = '#c9932f', tercio = '#8e1b22';
      L.add(new THREE.BoxGeometry(largo, 0.09 * M, 0.44 * M), U.mat4(0, 0.44 * M, 0.02 * M), tercio, m);
      L.add(new THREE.BoxGeometry(largo + 0.04 * M, 0.04 * M, 0.46 * M), U.mat4(0, 0.38 * M, 0.02 * M), mad, m);
      L.add(new THREE.BoxGeometry(largo, 0.34 * M, 0.06 * M), U.mat4(0, 0.7 * M, -0.2 * M, 0, 1, 1, 1, -0.12), tercio, m);
      L.add(new THREE.BoxGeometry(largo + 0.06 * M, 0.05 * M, 0.08 * M), U.mat4(0, 0.89 * M, -0.23 * M), mad, m);
      L.add(new THREE.BoxGeometry(largo + 0.07 * M, 0.012 * M, 0.02 * M), U.mat4(0, 0.92 * M, -0.2 * M), laton, m);
      var nP = Math.max(2, Math.round(largo / (0.9 * M)));
      for (var i = 0; i <= nP; i++) {
        var px = -largo / 2 + 0.1 * M + (largo - 0.2 * M) * i / nP;
        L.add(new THREE.BoxGeometry(0.05 * M, 0.38 * M, 0.4 * M), U.mat4(px, 0.19 * M, 0.02 * M), mad, m);
        L.add(new THREE.BoxGeometry(0.06 * M, 0.02 * M, 0.42 * M), U.mat4(px, 0.01 * M, 0.02 * M), laton, m);
        L.add(new THREE.BoxGeometry(0.04 * M, 0.5 * M, 0.04 * M), U.mat4(px, 0.64 * M, -0.22 * M), mad, m);
      }
    }

    /* ======================================================================
       POLVO EN LOS HACES DE LUZ: una sola nube de puntos (una llamada de dibujo). Cada mota sube y
       gira despacio dentro de su haz; todo el movimiento lo calcula la tarjeta de video (uT), el
       procesador solo cambia un número por cuadro y solo mientras estás en el cuarto.
       ====================================================================== */
    function crearPolvo(haces) {
      var porHaz = haces.map(function (h) {
        var L = [];
        for (var i = 0; i < h.n; i++) L.push([Math.random() * 6.2832, Math.sqrt(Math.random()), Math.random(), 0.3 + Math.random()]);
        return L;
      });
      var orden = [], mx = 0;                                          /* intercaladas: al quitar motas se quitan de los dos haces */
      porHaz.forEach(function (L) { mx = Math.max(mx, L.length); });
      for (var k = 0; k < mx; k++) porHaz.forEach(function (L, hi) { if (L[k]) orden.push([hi, L[k]]); });
      var N = orden.length, pos = new Float32Array(N * 3), aS = new Float32Array(N * 4), aH = new Float32Array(N * 4), aR = new Float32Array(N * 2);
      orden.forEach(function (o, i) {
        var h = haces[o[0]], q = o[1];
        pos[i * 3] = h.x; pos[i * 3 + 1] = h.y0 + h.alto / 2; pos[i * 3 + 2] = h.z;
        aS.set(q, i * 4); aH.set([h.x, h.z, h.y0, h.alto], i * 4); aR.set([h.rAbajo, h.rArriba], i * 2);
      });
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aS', new THREE.BufferAttribute(aS, 4));
      geo.setAttribute('aH', new THREE.BufferAttribute(aH, 4));
      geo.setAttribute('aR', new THREE.BufferAttribute(aR, 2));
      geo.computeBoundingSphere(); geo.boundingSphere.radius += 4;
      var mat = new THREE.ShaderMaterial({
        uniforms: { uT: { value: 0 }, uTam: { value: 10 }, uAlfa: { value: 0.6 }, uColor: { value: new THREE.Color(U.dig() ? '#9ff3ea' : '#ffe2b0') } },
        vertexShader: [
          'attribute vec4 aS; attribute vec4 aH; attribute vec2 aR;',
          'uniform float uT; uniform float uTam; uniform float uAlfa;',
          'varying float vA;',
          'void main() {',
          '  float h = fract(aS.z + uT * 0.011 * (aS.w - 0.55));',
          '  float an = aS.x + uT * 0.07 * (aS.w - 0.8) + sin(uT * 0.31 + aS.x * 5.0) * 0.35;',
          '  float rr = mix(aR.x, aR.y, h) * aS.y;',
          '  vec3 p = vec3(aH.x + cos(an) * rr, aH.z + h * aH.w, aH.y + sin(an) * rr);',
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
          '  gl_Position = projectionMatrix * mv;',
          '  gl_PointSize = clamp(uTam * (0.55 + 0.9 * fract(aS.x * 7.31)) / max(0.4, -mv.z), 1.0, 14.0);',
          '  vA = uAlfa * smoothstep(0.0, 0.12, h) * smoothstep(1.0, 0.82, h) * (0.45 + 0.55 * sin(uT * 0.9 + aS.x * 13.0) * sin(uT * 0.9 + aS.x * 13.0));',
          '}'
        ].join('\n'),
        fragmentShader: [
          'uniform vec3 uColor; varying float vA;',
          'void main() {',
          '  vec2 c = gl_PointCoord - 0.5; float d = dot(c, c);',
          '  if (d > 0.25) discard;',
          '  gl_FragColor = vec4(uColor * vA * (1.0 - d * 4.0), 1.0);',
          '}'
        ].join('\n'),
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
      });
      var pts = new THREE.Points(geo, mat);
      pts.name = 'nocol-bienvenida-polvo'; pts.raycast = function () {}; pts.renderOrder = 3;
      U.repintar(function () { mat.uniforms.uColor.value.set(U.dig() ? '#9ff3ea' : '#ffe2b0'); });
      return { pts: pts, mat: mat, N: N, t: 0 };
    }

    /* ======================================================================
       EL TELEVISOR: las imágenes de los videos de la sala, una tras otra (cada 8 s, con fundido),
       con barrido de líneas, viñeta y un leve parpadeo de pantalla antigua. Sin sonido.
       Las imágenes son las miniaturas de YouTube de cada video (pesan poquito) y solo se piden al entrar.
       ====================================================================== */
    function materialPantalla(ajuste) {
      return new THREE.ShaderMaterial({
        uniforms: { uA: { value: ajuste }, uB: { value: ajuste }, uEA: { value: new THREE.Vector2(1, 1) }, uEB: { value: new THREE.Vector2(1, 1) },
                    uMez: { value: 0 }, uT: { value: 0 }, uFa: { value: 0 }, uFb: { value: 0 }, uSepia: { value: 0.35 }, uBrillo: { value: 1 }, uRuido: { value: 1 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D uA; uniform sampler2D uB; uniform vec2 uEA; uniform vec2 uEB;',
          'uniform float uMez; uniform float uT; uniform float uFa; uniform float uFb; uniform float uSepia; uniform float uBrillo; uniform float uRuido;',
          'varying vec2 vUv;',
          'vec3 toma(sampler2D tx, vec2 q, vec2 e, float f) {',
          '  float z = 1.0 - 0.06 * f;',                                       /* acercamiento lento (Ken Burns) */
          '  vec2 st = 0.5 + (q - 0.5) * e * z + vec2(0.02, 0.012) * (f - 0.5);',
          '  return texture2D(tx, st).rgb;',
          '}',
          'void main() {',
          '  vec2 p = vUv - 0.5; p *= 1.0 + 0.1 * dot(p, p);',                   /* el vidrio abombado */
          '  vec2 q = p + 0.5;',
          '  if (q.x < 0.0 || q.x > 1.0 || q.y < 0.0 || q.y > 1.0) { gl_FragColor = vec4(0.02, 0.02, 0.02, 1.0); return; }',
          '  vec3 c = mix(toma(uA, q, uEA, uFa), toma(uB, q, uEB, uFb), uMez);',
          '  float l = dot(c, vec3(0.299, 0.587, 0.114));',
          '  c = mix(c, vec3(l) * vec3(1.08, 0.98, 0.84), uSepia);',
          '  c *= 0.84 + 0.16 * sin(q.y * 700.0);',                             /* líneas de barrido */
          '  c *= 1.0 + 0.07 * uRuido * sin((q.y - uT * 0.13) * 6.2832);',      /* la banda que sube */
          '  float n = fract(sin(dot(q * vec2(91.7, 47.3) + fract(uT), vec2(12.9898, 78.233))) * 43758.5453);',
          '  c += (n - 0.5) * 0.08 * uRuido;',
          '  c *= 0.96 + 0.04 * uRuido * sin(uT * 47.0);',                      /* parpadeo */
          '  c *= smoothstep(0.78, 0.3, length(p) * 1.12) * uBrillo;',
          '  c += vec3(0.03, 0.035, 0.04);',
          '  gl_FragColor = vec4(c, 1.0);',
          '}'
        ].join('\n')
      });
    }
    function videosDeLaSala() {
      return (Museo.items || []).filter(function (it) { return it && it.url && S3D.esVideo(it) && !S3D.esPersonaje(it); });
    }
    function miniDeVideo(it) {
      if (it.miniatura) return { url: it.miniatura, yt: false };
      var yt = S3D.datosYouTube && S3D.datosYouTube(it.url);
      return yt ? { url: 'https://i.ytimg.com/vi/' + yt.id + '/hqdefault.jpg', yt: true } : null;
    }
    function tvCargar(i, listo) {
      var v = Tv.lista[i]; if (!v) return;
      if (Tv.tex[i] !== undefined) { if (listo) listo(Tv.tex[i]); return; }
      Tv.espera = Tv.espera || {};
      if (Tv.espera[i]) { if (listo) Tv.espera[i].push(listo); return; }   /* ya se está bajando: se avisa al llegar */
      var mi = miniDeVideo(v); if (!mi) { Tv.tex[i] = null; if (listo) listo(null); return; }
      Tv.tex[i] = undefined;
      Tv.espera[i] = listo ? [listo] : [];
      var avisos = function (tx) { var L = Tv.espera[i] || []; delete Tv.espera[i]; L.forEach(function (f) { try { f(tx); } catch (e) {} }); };
      listo = avisos;
      try {
        var ld = new THREE.TextureLoader(); ld.setCrossOrigin('anonymous');
        ld.load(mi.url, function (tx) {
          tx.minFilter = THREE.LinearFilter; tx.generateMipmaps = false;
          /* la pantalla es 4:3; hqdefault de YouTube trae el video de 16:9 con franjas: se recorta al centro */
          var im = tx.image, ar = im && im.width ? im.width / im.height : 4 / 3, e;
          if (mi.yt) e = [0.739, 0.75];
          else e = ar > 1.31 ? [1.31 / ar, 1] : [1, ar / 1.31];
          tx.userData = { e: e };
          var r0 = escenaRef && escenaRef.renderer;
          ocio(function () {                                                 /* se sube a la tarjeta de video en un rato libre */
            try { if (r0 && r0.initTexture) r0.initTexture(tx); } catch (e2) {}
            Tv.tex[i] = tx; if (listo) listo(tx);
          }, 800);
          return;
        }, undefined, function () { Tv.tex[i] = null; if (listo) listo(null); });
      } catch (er) { Tv.tex[i] = null; if (listo) listo(null); }
    }
    /* las imágenes del televisor se bajan YA (detrás de la pantalla de carga), no cuando te acercas */
    function precargarTele() {
      if (!Tv || !Tv.lista || !Tv.lista.length) { Lista.marcar('tele'); return; }
      var n = Tv.lista.length, faltanT = n;
      var una = function () { if (--faltanT <= 0) { Lista.marcar('tele'); log('televisor: ' + Object.keys(Tv.tex).filter(function (k) { return Tv.tex[k]; }).length + ' de ' + n + ' imágenes listas'); } };
      for (var i = 0; i < n; i++) { Tv.pedidos[i] = 1; tvCargar(i, una); }
    }
    function tvPoner(lado, tx) {
      var u = Tv.mat.uniforms;
      u[lado === 'A' ? 'uA' : 'uB'].value = tx || Tv.ajuste;
      var e = tx && tx.userData && tx.userData.e ? tx.userData.e : [1, 1];
      u[lado === 'A' ? 'uEA' : 'uEB'].value.set(e[0], e[1]);
    }
    function tvSiguiente() {
      /* el siguiente video que sí tenga imagen */
      for (var k = 1; k <= Tv.lista.length; k++) {
        var j = (Tv.i + k) % Tv.lista.length;
        if (Tv.tex[j]) return j;
        if (Tv.tex[j] === undefined && !(j in Tv.pedidos)) { Tv.pedidos[j] = 1; tvCargar(j); }
      }
      return -1;
    }
    function tvTick(t, quieto) {
      if (!Tv || !Tv.lista.length) return;
      var u = Tv.mat.uniforms, s = t / 1000;
      if (!Tv.iniciada) {
        Tv.iniciada = true; Tv.inicio = t; Tv.pedidos = { 0: 1 };
        tvCargar(0, function (tx) { if (tx) { tvPoner('A', tx); Tv.i = 0; Tv.desde = performance.now(); Tv.ced.poner(Tv.lista[0]); } });
        if (Tv.lista.length > 1) { Tv.pedidos[1] = 1; tvCargar(1); }
      }
      u.uSepia.value = U.dig() ? 0.12 : 0.38;
      u.uRuido.value = quieto ? 0 : 1;
      if (!quieto) u.uT.value = s;
      var dur = 8000;
      if (Tv.mez) {                                                       /* fundido de un video al otro */
        var f = Math.min(1, (t - Tv.mezT) / 1200);
        u.uMez.value = f; u.uFb.value = 0;
        if (f >= 1) { tvPoner('A', u.uB.value); u.uEA.value.copy(u.uEB.value); u.uMez.value = 0; Tv.mez = false; Tv.desde = performance.now(); }
      } else if (Tv.tex[Tv.i] && !quieto) {
        var e = performance.now() - (Tv.desde || 0);
        u.uFa.value = Math.min(1, e / dur);
        if (e > dur && Tv.lista.length > 1) {
          var j = tvSiguiente();
          if (j >= 0 && j !== Tv.i) {
            tvPoner('B', Tv.tex[j]); Tv.i = j; Tv.mez = true; Tv.mezT = t; Tv.ced.poner(Tv.lista[j]);
            var k2 = (j + 1) % Tv.lista.length; if (Tv.tex[k2] === undefined && !(k2 in Tv.pedidos)) { Tv.pedidos[k2] = 1; tvCargar(k2); }   /* el que sigue, ya pedido */
          }
        }
      }
    }

    /* ======================================================================
       SONIDO DEL VESTÍBULO (sintetizado, sin archivos): murmullo de proyector en todo el cuarto y el
       tic-tac del reloj de la recepción cuando te acercas. Usa el mismo núcleo de sonido de la sala,
       así que «Silenciar sonidos» (o la tecla M) lo apaga. Fuera del cuarto se detiene por completo.
       ====================================================================== */
    function arrancarSonido(N) {
      var ctx = N.ctx, g = ctx.createGain(); g.gain.setValueAtTime(0.0001, ctx.currentTime); g.connect(N.destino);
      var src = ctx.createBufferSource(); src.buffer = N.ruido; src.loop = true;
      var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 0.9;
      var mod = ctx.createGain(); mod.gain.value = 0.6;
      var lfo = ctx.createOscillator(); lfo.type = 'triangle'; lfo.frequency.value = 18;      /* el traqueteo de la película en los dientes */
      var lfoG = ctx.createGain(); lfoG.gain.value = 0.38; lfo.connect(lfoG); lfoG.connect(mod.gain);
      var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1900;
      src.connect(bp); bp.connect(mod); mod.connect(lp); lp.connect(g);
      var hum = ctx.createOscillator(); hum.type = 'sine'; hum.frequency.value = 96;
      var hg = ctx.createGain(); hg.gain.value = 0.18; hum.connect(hg); hg.connect(g);
      src.start(); lfo.start(); hum.start();
      Snd = { on: true, ctx: ctx, g: g, N: N, nodos: [src, lfo, hum], prox: 0, par: false, apagadoT: 0 };
    }
    function pararSonido() {
      if (!Snd.on) return;
      try { Snd.nodos.forEach(function (n) { n.stop(); n.disconnect(); }); Snd.g.disconnect(); } catch (e) {}
      Snd = { on: false };
    }
    function tic(t, vol, tac) {
      var ctx = Snd.ctx, src = ctx.createBufferSource(); src.buffer = Snd.N.ruido;
      var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = tac ? 2500 : 3300; f.Q.value = 7;
      var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
      src.connect(f); f.connect(g); g.connect(Snd.N.destino); src.start(t, Math.random() * 0.5, 0.06);
    }
    if (/[?&]debug=1\b/.test(location.search)) (window.SONOTECA = window.SONOTECA || []).push({ id: 'rec-timbre', grupo: 'Recepción (sala-de-bienvenida.js)', nombre: 'Timbre de la recepción', tocar: function () { timbre(); } }, { id: 'rec-proyector', grupo: 'Recepción (sala-de-bienvenida.js)', nombre: 'Proyector y tic-tac de la recepción (10 s)', tocar: function () {
      var N = S3D.Sonido && S3D.Sonido.nucleo ? S3D.Sonido.nucleo() : null; if (!N || Snd.on) return;
      arrancarSonido(N); Snd.g.gain.setTargetAtTime(0.05, N.ctx.currentTime, 0.3);
      var k = 0, iv = setInterval(function () { if (Snd.on) { k = 1 - k; tic(N.ctx.currentTime + 0.01, 0.05, !!k); } }, 1000);
      var fin = function () { clearInterval(iv); pararSonido(); };
      var t = setTimeout(fin, 10000); return { parar: function () { clearTimeout(t); fin(); } }; } });
    function timbre() {
      var N = S3D.Sonido && S3D.Sonido.nucleo ? S3D.Sonido.nucleo() : null; if (!N) return;
      var ctx = N.ctx, t = ctx.currentTime + 0.02;
      [[2093, 0.02], [2637, 0.009], [4186, 0.004]].forEach(function (p) {
        var o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = p[0];
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(p[1], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.4);
        o.connect(g); g.connect(N.destino); o.start(t); o.stop(t + 1.5);
      });
    }
    function sonidoVestibulo(dentro, p) {
      var Son = S3D.Sonido, N = Son && Son.nucleo ? Son.nucleo() : null;
      var quiere = !!(N && dentro && !Museo.abierto && !Museo.enPortada);
      if (quiere && !Snd.on) { try { arrancarSonido(N); } catch (e) { Snd = { on: false }; return; } }
      if (!Snd.on) return;
      if (!N || N.ctx !== Snd.ctx) quiere = false;                       /* en silencio el núcleo no se presta: se apaga */
      var ahora = Snd.ctx.currentTime;
      try { Snd.g.gain.setTargetAtTime(quiere ? 0.012 : 0.0001, ahora, 0.6); } catch (e) {}
      if (!quiere) { if (!Snd.apagadoT) Snd.apagadoT = performance.now(); else if (performance.now() - Snd.apagadoT > 3500) pararSonido(); return; }
      Snd.apagadoT = 0;
      var fr = S3D.Cartas && S3D.Cartas.frente ? S3D.Cartas.frente('introduccion') : null; if (!fr) return;
      var d = Math.hypot(p.x - fr.x, p.z - fr.z), R = 4.2 * C.M;
      if (d < R) {
        if (Snd.prox < ahora) Snd.prox = Math.ceil(ahora);
        while (Snd.prox < ahora + 0.4) { Snd.par = !Snd.par; tic(Snd.prox, 0.05 * Math.pow(1 - d / R, 1.4), Snd.par); Snd.prox += 1; }
      } else Snd.prox = 0;
    }

    /* ======================================================================
       EL RECIBIMIENTO: al acercarte al mostrador, quien atiende suena el timbre, se inclina un poco y
       te saluda con un globo de diálogo. El globo es una pieza 3D del cuarto (no una capa encima de la
       pantalla): los muros y los muebles lo tapan igual que a todo lo demás, así que nunca se ve a
       través de una pared. Solo aparece estando dentro del cuarto.
       ====================================================================== */
    function prepararSaludo(G) {
      var Ca = S3D.Cartas, info = Ca && Ca.figura ? Ca.figura('introduccion') : null; if (!info || !info.fig) return;
      var glo = texGlobo(), mat = new THREE.SpriteMaterial({ map: glo.tex, transparent: true, depthWrite: false, opacity: 0, toneMapped: false });
      var spr = new THREE.Sprite(mat), alto = 0.52 * C.M;
      spr.scale.set(alto * glo.aspecto, alto, 1); spr.name = 'nocol-bienvenida-globo'; spr.visible = false; spr.renderOrder = 6;
      spr.raycast = function () {};
      /* arriba de la cabeza y un poco hacia el frente del mostrador (para no meterse en el casillero) */
      info.grupo.updateMatrixWorld(true);
      var caja = new THREE.Box3().setFromObject(info.fig), f = info.fig.position;
      var arriba = info.grupo.worldToLocal(U.V3(0, caja.max.y + 0.42 * C.M, 0)).y;
      var w = info.grupo.localToWorld(U.V3(f.x, arriba, f.z + 0.75));
      spr.position.copy(w); G.add(spr);
      Sal = { spr: spr, mat: mat, glo: glo, fig: info.fig, a: 0, meta: 0, cola: [], hasta: 0, ultimo: -1e9, fuera: true, bow: 0, y0: w.y, rx0: info.fig.rotation.x };
    }
    function frasesSaludo() {
      var pend = S3D.Cartas && S3D.Cartas.objetivo ? !!S3D.Cartas.objetivo('antes') : true;
      var leer = S3D.ESTA_TACTIL ? 'Tócala en la vitrina para leerla.' : 'Acércate a la vitrina y presiona E para leerla.';
      if (pend) return [['¡Bienvenida, bienvenido al Museo Digital de la Memoria Audiovisual!', 'Qué gusto que nos visites.'], ['Antes de empezar, abre la carta del mostrador.', leer]];
      return [['¡Qué gusto verte de nuevo!', 'La primera sección te espera: sigue el letrero «Comienza aquí».']];
    }
    function decir(fr) {
      Sal.glo.poner(fr[0], fr[1]);
      Sal.meta = 1; Sal.hasta = performance.now() + 4800 * (typeof S3D.factorTiempo === 'function' ? S3D.factorTiempo() : 1);
      try { if (S3D.A11Y && S3D.A11Y.audio && S3D.Voz && !S3D.Voz.leyendo()) S3D.Voz.anunciar(fr[0] + ' ' + (fr[1] || '')); } catch (e) {}
    }
    function saludo(dentro, p) {
      if (!Sal) return;
      var fr = S3D.Cartas && S3D.Cartas.frente ? S3D.Cartas.frente('introduccion') : null; if (!fr) return;
      var d = Math.hypot(p.x - fr.x, p.z - fr.z), ahora = performance.now();
      var puede = dentro && !Museo.abierto && !Museo.enPortada && Sal.fig.visible;
      if (!dentro || d > 5 * C.M) Sal.fuera = true;                         /* te fuiste: la próxima vez te vuelve a saludar */
      if (!puede) { Sal.cola = []; Sal.meta = 0; return; }
      if (Sal.fuera && d < 3.4 * C.M && ahora - Sal.ultimo > 40000) {
        Sal.fuera = false; Sal.ultimo = ahora;
        Sal.cola = frasesSaludo(); decir(Sal.cola.shift());
        Sal.bow = U.quieto() ? 0 : ahora; timbre();
      } else if (Sal.meta && ahora > Sal.hasta) {
        if (Sal.cola.length) decir(Sal.cola.shift()); else Sal.meta = 0;
      }
    }
    function salTick(t, quieto) {
      if (!Sal) return;
      var obj = Sal.meta, k = quieto ? 1 : 0.18;
      Sal.a += (obj - Sal.a) * k; if (Math.abs(Sal.a - obj) < 0.01) Sal.a = obj;
      Sal.mat.opacity = Sal.a; Sal.spr.visible = Sal.a > 0.01;
      if (Sal.spr.visible) Sal.spr.position.y = Sal.y0 + (quieto ? 0 : Math.sin(t / 700) * 0.02 * C.M);   /* flota apenas */
      if (Sal.bow) {                                                       /* una pequeña inclinación al saludar */
        var u = (performance.now() - Sal.bow) / 1300;
        if (u >= 1) { Sal.fig.rotation.x = Sal.rx0; Sal.bow = 0; } else Sal.fig.rotation.x = Sal.rx0 + 0.13 * Math.sin(u * Math.PI);
      }
    }

    /* ======================================================================
       EL LETRERO «COMIENZA AQUÍ»: se busca por dónde sale del cuarto el camino de las huellas hacia la
       sección 1 (el mismo plano de la guía), y ahí, junto a esa puerta, va el letrero de pie y la flecha
       pintada en el piso. Se arma una sola vez, cuando la guía ya tiene su plano.
       ====================================================================== */
    var letrero = { hecho: false, intentos: 0 };
    function adentro(x, z, m) { return x > C.X0 + m && x < C.X1 - m && z > C.Z0 + m && z < C.Z1 - m; }
    function salidaDe(pts) {
      var m = 0.25, ant = null;
      for (var i = 0; i < pts.length; i++) {
        var q = pts[i], qx = q[0], qz = q[1];
        if (qx > C.X0 - m && qx < C.X1 + m && qz > C.Z0 - m && qz < C.Z1 + m) { ant = q; continue; }
        if (!ant) return null;                                             /* empieza fuera: no sirve */
        var mx = (ant[0] + qx) / 2, mz = (ant[1] + qz) / 2;
        var exc = [[C.X0 - qx, 'O'], [qx - C.X1, 'E'], [C.Z0 - qz, 'N'], [qz - C.Z1, 'S']].sort(function (a, b) { return b[0] - a[0]; })[0][1];
        return puertaDe(exc, mx, mz);
      }
      return null;
    }
    function puertaDe(lado, x, z) {
      if (lado === 'N') return { x: Math.abs(x - C.PX) < 2.2 ? C.PX : x, z: C.Z0, n: [0, 1] };
      if (lado === 'S') return { x: Math.abs(x - C.PX) < 2.2 ? C.PX : x, z: C.Z1, n: [0, -1] };
      if (lado === 'E') return { x: C.X1, z: Math.abs(z - C.ZE) < 2.2 ? C.ZE : z, n: [-1, 0] };
      return { x: C.X0, z: z, n: [1, 0] };
    }
    function buscarLetrero() {
      if (letrero.hecho || !C) return;
      letrero.intentos++;
      var H = S3D.Huellas, sec = null, nombre = '';
      try {
        var es = H && H.estadoSecciones ? H.estadoSecciones() : null;
        if (es && es.length) { sec = es.slice().sort(function (a, b) { return a.num - b.num; })[0]; nombre = sec.nombre || ''; }
      } catch (e) {}
      if (!sec) {
        if (letrero.intentos < 12) return;
        var v = new THREE.Vector3(), sx = 0, sz = 0, n = 0;
        (Museo.obras || []).forEach(function (el) { if (el && el.__obra && (el.__obra.seccion || 1) === 1 && el.object3D) { el.object3D.getWorldPosition(v); sx += v.x; sz += v.z; n++; } });
        if (!n) { if (letrero.intentos > 45) letrero.hecho = true; return; }
        sec = { num: 1, x: sx / n, z: sz / n };
      }
      if (adentro(sec.x, sec.z, -0.2)) { letrero.hecho = true; return; }   /* la sección 1 está en el mismo cuarto: no hace falta */
      /* RENDIMIENTO: buscar el camino cuesta (recorre el plano entero): como mucho 3 veces */
      var puerta = null, cam = null;
      if (H && H.camino && (letrero.caminos || 0) < 3) { letrero.caminos = (letrero.caminos || 0) + 1; cam = H.camino(C.MX, C.ZE, sec.x, sec.z); }
      if (cam && cam.length > 2) puerta = salidaDe(cam);
      if (!puerta && letrero.intentos < 10 && (letrero.caminos || 0) < 3) return;   /* espera un poco al plano de las huellas */
      if (!puerta) puerta = sec.z < C.Z0 ? puertaDe('N', C.PX) : sec.z > C.Z1 ? puertaDe('S', C.PX) : sec.x > C.X1 ? puertaDe('E', 0, C.ZE)
        : puertaDe(Math.abs(sec.z - C.Z0) < Math.abs(sec.z - C.Z1) ? 'N' : 'S', C.PX);
      letrero.hecho = true; letrero.puerta = puerta;
      log('letrero «Comienza aquí» junto a la puerta en x ' + puerta.x.toFixed(2) + ', z ' + puerta.z.toFixed(2) + ' (sección ' + (sec.num || 1) + ', ' + (cam && cam.length > 2 ? 'por el camino de las huellas' : 'por cercanía') + ')');
      if (!nombre) { var g = personajes(); nombre = g[0] ? g[0].nombre : ''; }
      try { colocarLetrero(puerta, sec.num || 1, nombre); } catch (e) { console.warn('[Bienvenida] No se pudo poner el letrero «Comienza aquí»:', e); }
    }
    function chocaSolido(x, z, r) {
      var d = conf(), M = C.M, q0 = d ? lugares(medidas(d), M, d) : null, L = zonasExtra.slice();
      if (q0) {
        L.push({ x: q0.xPar, z: q0.zPar, r: 0.2 * M }, { x: q0.xPer, z: q0.zPer, r: 0.22 * M });
        if (Tv) L.push({ x: q0.xTv - 0.1 * q0.MT, z: q0.zTv, r: 0.55 * q0.MT });
        if (q0.bancaLarga) for (var xb = q0.xB0 + 0.4; xb < q0.xB0 + q0.largoB; xb += 0.8) L.push({ x: xb, z: q0.zB, r: 0.55 });
      }
      for (var i = 0; i < L.length; i++) { var q = L[i]; if (Math.hypot(x - q.x, z - q.z) < q.r + r) return true; }
      if (C.vit && Math.hypot(x - C.vit.x, z - C.vit.z) < C.vit.r + r) return true;
      return false;
    }
    function colocarLetrero(pu, num, nombre) {
      var M = C.M, n = pu.n, tg = [-n[1], n[0]], hp = 1.05;
      var fr = S3D.Cartas && S3D.Cartas.frente ? S3D.Cartas.frente('introduccion') : null;
      /* primero del lado de la puerta que da a la recepción, pegado a la puerta; si no cabe, más adentro o del otro lado */
      var lados = [1, -1].sort(function (a, b) {
        if (!fr) return 0;
        var pa = [pu.x + tg[0] * a, pu.z + tg[1] * a], pb = [pu.x + tg[0] * b, pu.z + tg[1] * b];
        return Math.hypot(pa[0] - fr.x, pa[1] - fr.z) - Math.hypot(pb[0] - fr.x, pb[1] - fr.z);
      });
      var sitio = null;
      lados.some(function (sd) {
        return [[0.45 * M, 0.45], [0.7 * M, 0.3 * M], [0.9 * M, 0.75 * M], [0.9 * M, 0.45 * M]].some(function (o) {
          var sx = pu.x + n[0] * o[0] + tg[0] * sd * (hp + o[1]), sz = pu.z + n[1] * o[0] + tg[1] * sd * (hp + o[1]);
          if (!adentro(sx, sz, 0.35 * M) || chocaSolido(sx, sz, 0.3 * M)) return false;
          if (fr && Math.hypot(sx - fr.x, sz - fr.z) < 1.6 * M) return false;
          sitio = { x: sx, z: sz }; return true;
        });
      });
      var grp = new THREE.Group(); grp.name = 'bienvenida-letrero';
      /* la flecha del piso, frente a la puerta y apuntando hacia ella */
      var fx = pu.x + n[0] * 1.1 * M, fz = pu.z + n[1] * 1.1 * M, dx = -n[0], dz = -n[1];
      var fl = new THREE.Mesh(new THREE.PlaneGeometry(0.95 * M, 0.95 * M), new THREE.MeshBasicMaterial({ map: texFlechaPiso(), transparent: true, depthWrite: false, opacity: 0.9, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 }));
      fl.rotation.set(-Math.PI / 2, 0, Math.atan2(-dx, -dz)); fl.position.set(fx, C.y0 + 0.03, fz); fl.name = 'nocol-bienvenida-flecha'; fl.renderOrder = 2; grp.add(fl);
      if (sitio) {
        var nb = [C.MX - sitio.x, C.ZE - sitio.z], ln = Math.hypot(nb[0], nb[1]) || 1; nb = [nb[0] / ln, nb[1] / ln];   /* mira hacia el medallón */
        var ry = Math.atan2(nb[0], nb[1]), der = [nb[1], -nb[0]], dd = [pu.x - sitio.x, pu.z - sitio.z];
        var ladoF = dd[0] * der[0] + dd[1] * der[1], frente = -(dd[0] * nb[0] + dd[1] * nb[1]);
        var dirF = frente > Math.abs(ladoF) ? 'arriba' : ladoF > 0 ? 'der' : 'izq';
        var lt = new U.Lote(), mS = U.mat4(sitio.x, C.y0, sitio.z, ry), laton = '#c9932f';
        lt.add(new THREE.CylinderGeometry(0.19 * M, 0.22 * M, 0.04 * M, 22), U.mat4(0, 0.02 * M, 0), '#2c1a0e', mS);
        lt.add(new THREE.CylinderGeometry(0.2 * M, 0.2 * M, 0.012 * M, 22), U.mat4(0, 0.045 * M, 0), laton, mS);
        lt.add(new THREE.CylinderGeometry(0.018 * M, 0.022 * M, 1.0 * M, 10), U.mat4(0, 0.54 * M, 0), laton, mS);
        lt.add(new THREE.BoxGeometry(0.6 * M, 0.8 * M, 0.04 * M), U.mat4(0, 1.42 * M, 0), '#24150a', mS);
        lt.add(new THREE.BoxGeometry(0.64 * M, 0.025 * M, 0.06 * M), U.mat4(0, 1.83 * M, 0), laton, mS);
        lt.add(new THREE.SphereGeometry(0.03 * M, 10, 8), U.mat4(0, 1.87 * M, 0), laton, mS);
        grp.add(lt.malla(matVB, 'nocol-bienvenida-letrero'));                  /* poste y tabla: un solo dibujo */
        var cara = new THREE.Mesh(new THREE.PlaneGeometry(0.54 * M, 0.72 * M), new THREE.MeshBasicMaterial({ map: texLetrero({ flecha: dirF, num: num, nombre: nombre }), color: 0xf2f2f2 }));
        cara.matrixAutoUpdate = false; cara.matrix.copy(mS.clone().multiply(U.mat4(0, 1.42 * M, 0.022 * M))); cara.name = 'nocol-bienvenida-letrero-cara'; grp.add(cara);
        zonasExtra.push({ x: sitio.x, z: sitio.z, r: 0.7 });
      }
      /* RENDIMIENTO: va dentro del grupo del cuarto y NO como entidad nueva con colisión: una entidad nueva hacía
         rehacer las colisiones y el plano de las huellas de toda la sala (un tirón grande). El poste es delgado. */
      grp.traverse(function (o) { if (o.isMesh && o.name.indexOf('nocol') !== 0) o.name = 'nocol-' + o.name; });
      var raizB = document.getElementById('sala-bienvenida'), Gb = raizB && raizB.getObject3D('mesh');
      if (Gb) Gb.add(grp); else { var ent = document.createElement('a-entity'); ent.id = 'bienvenida-letrero'; escenaRef.appendChild(ent); ent.setObject3D('mesh', grp); }
      try { var rr = escenaRef.renderer; if (rr && rr.compile) ocio(function () { try { rr.compile(grp, escenaRef.camera, escenaRef.object3D); } catch (e3) {} }); } catch (e) {}
    }

    /* ======================================================================
       ABRIR OBJETOS CON CLIC: la vitrina, los carteles, el televisor y las fotos abren su ficha,
       igual que las obras (la mira del centro, clic, toque o la tecla E). Solo estando en el cuarto.
       ====================================================================== */
    function tocable(obj, item, real) { obj.userData.toca = { item: item, real: !!real }; tocables.push(obj.userData.toca); objsT.push(obj); }
    function cajaInvisible(w, h, d, x, y, z, ry, nombre) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ visible: false }));
      m.position.set(x, y, z); m.rotation.y = ry || 0; m.visible = false; m.name = 'nocol-' + nombre; return m;
    }
    function urlDe(cv) { if (ultBlob && ultBlob.lastIndexOf('blob:', 0) === 0) try { URL.revokeObjectURL(ultBlob); } catch (e) {} ultBlob = S3D.urlLigera(cv); return ultBlob; }
    function fotoDeLaCamara() {
      if (fotoCam) return fotoCam;
      try {
        var esc = Museo.escena || document.querySelector('a-scene'), r = esc && esc.renderer; if (!r || !camG) throw new Error('sin motor');
        var sc = new THREE.Scene(), kL = (r.useLegacyLights === false || r.physicallyCorrectLights) ? Math.PI : 1;
        sc.add(new THREE.HemisphereLight(0xfff4e2, 0x8a7460, 0.7 * kL));
        var sol = new THREE.DirectionalLight(0xffffff, 0.65 * kL); sol.position.set(1.2, 2, 2.4); sc.add(sol);
        var copia = camG.clone(true); copia.position.set(0, 0, 0); copia.rotation.set(0, 0.7, 0); sc.add(copia); copia.updateMatrixWorld(true);
        var bs = new THREE.Box3().setFromObject(copia).getBoundingSphere(new THREE.Sphere());
        var S = 1024, cam = new THREE.PerspectiveCamera(28, 1, 0.01, 50), dist = bs.radius / Math.sin(14 * Math.PI / 180) * 1.1;
        cam.position.set(bs.center.x + dist * 0.3, bs.center.y + dist * 0.32, bs.center.z + dist * 0.9); cam.lookAt(bs.center);
        var rt = new THREE.WebGLRenderTarget(S, S), antes = r.getRenderTarget(), cc = r.getClearColor(new THREE.Color()), ca = r.getClearAlpha();
        r.setRenderTarget(rt); r.setClearColor(0x000000, 0); r.clear(true, true, true); r.render(sc, cam);
        var px = new Uint8Array(S * S * 4); r.readRenderTargetPixels(rt, 0, 0, S, S, px);
        r.setRenderTarget(antes); r.setClearColor(cc, ca); rt.dispose();
        var cv = document.createElement('canvas'); cv.width = cv.height = 900;
        var c = cv.getContext('2d'), dig = U.dig(), gr = c.createRadialGradient(450, 420, 60, 450, 450, 640);
        gr.addColorStop(0, dig ? '#16264a' : '#fbf4e2'); gr.addColorStop(1, dig ? '#070d1c' : '#e3cf9f');
        c.fillStyle = gr; c.fillRect(0, 0, 900, 900);
        c.strokeStyle = dig ? 'rgba(56,230,212,0.6)' : 'rgba(169,118,47,0.75)'; c.lineWidth = 6; c.strokeRect(30, 30, 840, 840);
        var tmp = document.createElement('canvas'); tmp.width = tmp.height = S;
        var tc = tmp.getContext('2d'), img = tc.createImageData(S, S);
        for (var y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4);   /* viene de cabeza */
        tc.putImageData(img, 0, 0);
        c.save(); c.globalAlpha = 0.28; c.fillStyle = '#000'; c.beginPath(); c.ellipse(450, 760, 260, 34, 0, 0, Math.PI * 2); c.fill(); c.restore();
        c.drawImage(tmp, 90, 70, 720, 720);
        c.fillStyle = dig ? '#38e6d4' : '#6b5539'; c.font = '700 26px ' + U.SANS; c.textAlign = 'center';
        c.fillText('OBJETO DESTACADO · CÁMARA DE CINE DE MANIVELA', 450, 845);
        fotoCam = S3D.urlLigera(cv);
      } catch (e) { fotoCam = cedCanvas ? S3D.urlLigera(cedCanvas) : ''; }
      return fotoCam;
    }
    var Mira = { apunta: null, propio: false, ray: null, ndc: null, golpes: [] };
    function dentroDelCuarto() {
      var j = document.getElementById('player'); if (!j || !C) return false;
      var p = j.object3D.position; return p.x > C.X0 - 0.2 && p.x < C.X1 + 0.2 && p.z > C.Z0 - 0.2 && p.z < C.Z1 + 0.2;
    }
    function bajoMira(nx, ny) {
      if (!objsT.length || !escenaRef || !escenaRef.camera || !dentroDelCuarto()) return null;
      Mira.ray = Mira.ray || new THREE.Raycaster(); Mira.ndc = Mira.ndc || new THREE.Vector2();
      Mira.ray.setFromCamera(Mira.ndc.set(nx, ny), escenaRef.camera); Mira.ray.far = 4.6 * C.M;
      Mira.golpes.length = 0; Mira.ray.intersectObjects(objsT, false, Mira.golpes);
      return Mira.golpes.length ? Mira.golpes[0].object.userData.toca : null;
    }
    function marcar(t) {
      if (Mira.apunta === t) return;
      Mira.apunta = t;
      if (t && !Museo.hover) {
        var it = t.item(false); if (!it) { Mira.apunta = null; return; }
        Mira.propio = true; S3D.mostrarObjetivo({ __obra: { item: it } });
        try { if (S3D.A11Y && S3D.A11Y.audio && S3D.Voz && !S3D.Voz.leyendo()) S3D.Voz.anunciar(S3D.limpiarTexto(it.titulo) + '. Pulsa E para conocerla.'); } catch (e) {}
      } else if (!t && Mira.propio && !Museo.hover) { Mira.propio = false; S3D.mostrarObjetivo(null); }
      if (S3D.actividad) S3D.actividad(300);
    }
    function abrirToque(t) {
      if (!t || Museo.abierto) return;
      if (performance.now() - (Museo.ultimoCierre || 0) < 350) return;
      var it = t.item(true); if (!it) return;
      marcar(null);
      if (!t.real) { Museo.itemsSala = Museo.itemsSala || Museo.items; Museo.items = [it]; }   /* la pieza sola; al cerrar vuelven las obras */
      S3D.abrirModal(it);
    }
    function iniciarMira() {
      PERF.mira = function () {
        if (Museo.abierto || Museo.enPortada || document.hidden || Museo.hover || !estadoB.dentro) { if (Mira.apunta) marcar(null); return; }
        if (!S3D.ESTA_TACTIL && !document.pointerLockElement) { if (Mira.apunta) marcar(null); return; }
        marcar(bajoMira(0, 0));
      };
      setInterval(function () { PERF.mira(); }, 160);
      window.addEventListener('keydown', function (e) {
        if (Museo.abierto || Museo.hover || (e.code !== 'KeyE' && e.code !== 'Enter')) return;
        if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        if (Mira.apunta) { e.preventDefault(); abrirToque(Mira.apunta); }
      });
      var cv = escenaRef && escenaRef.canvas; if (!cv) return;
      cv.addEventListener('mousedown', function () {
        if (Museo.abierto || Museo.hover || !document.pointerLockElement) return;
        if (performance.now() - (Museo.ultimoBloqueo || 0) < 450) return;
        var t = bajoMira(0, 0); if (t) abrirToque(t);
      });
      var ini = null;
      cv.addEventListener('touchstart', function (e) { ini = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() } : null; }, { passive: true });
      cv.addEventListener('touchend', function (e) {
        if (!ini || Museo.abierto || Museo.hover) { ini = null; return; }
        var tq = e.changedTouches[0], dx = tq.clientX - ini.x, dy = tq.clientY - ini.y, rapido = performance.now() - ini.t < 350; ini = null;
        if (!rapido || dx * dx + dy * dy > 144) return;
        var rc = cv.getBoundingClientRect(), t = bajoMira(((tq.clientX - rc.left) / rc.width) * 2 - 1, -((tq.clientY - rc.top) / rc.height) * 2 + 1);
        if (t) abrirToque(t);
      }, { passive: true });
    }
    /* textos de los carteles, para su ficha (también los lee el lector de pantalla) */
    function fichaCartel(tipo) {
      var gente = personajes();
      if (tipo === 'personajes') return { titulo: gente.length ? (gente.length === 10 ? 'Diez' : String(gente.length)) + (gente.length === 1 ? ' protagonista' : ' protagonistas') + ', una memoria' : 'Las voces del valle',
        descripcion: gente.length ? 'Las personas que dan voz a esta sala:\n\n' + gente.map(function (p, i) { return (i + 1) + '. ' + p.nombre + (p.rol ? ' — ' + p.rol : ''); }).join('\n') : 'Recorre las secciones y conoce a sus protagonistas.' };
      if (tipo === 'pasos') return { titulo: 'Tu visita en tres pasos',
        descripcion: '1. La recepción: lee la carta de bienvenida; ahí empieza la historia de esta sala.\n\n2. Las secciones: ' + pasoSecciones().charAt(0).toLowerCase() + pasoSecciones().slice(1) + '\n\n3. La despedida: al terminar, la sala del fondo guarda la carta de cierre.' };
      return { titulo: 'Tu recorrido',
        descripcion: 'Camina con W, A, S y D (o con las flechas). Mira alrededor con el mouse; en el teléfono, arrastra con el dedo. Abre una obra al acercarte con E, Enter o un clic. La tecla M silencia o activa la sala, y Tab suelta el mouse para usar el menú y los botones.' };
    }

    /* ======================================================================
       PARED DE FOTOS (paño suroeste): de 6 a 9 fotos chicas de la sala, una por sección, sin texto.
       Todas en UNA textura (un solo dibujo); los marcos van en el lote de los marcos.
       Cada foto se abre con clic y lleva a su ficha de verdad.
       ====================================================================== */
    function elegirFotos(n) {
      var src = (Museo.items && Museo.items.length) ? Museo.items : ((Museo.sala && Museo.sala.elementos) || []);
      var fotos = src.filter(function (it) {
        return it && it.url && !it.reservada && !S3D.esVideo(it) && !S3D.esPersonaje(it) && !S3D.esAudio(it) && !it.esPlaca && !it.esCreditos && !it.esMaqueta && !it.esPieza &&   /* dic. 2026: sin resguardadas */
          /\.(webp|jpe?g|png)(\?|#|$)/i.test(it.url);
      });
      var por = {}, orden = [];
      fotos.forEach(function (f) { var k = f.seccion != null ? f.seccion : 0; if (!por[k]) { por[k] = []; orden.push(k); } por[k].push(f); });
      var out = [];
      for (var ronda = 0; out.length < n; ronda++) {
        var algo = false;
        orden.forEach(function (k) { if (out.length < n && por[k][ronda]) { out.push(por[k][ronda]); algo = true; } });
        if (!algo) break;
      }
      return out;
    }
    function paredDeFotos(G, suave, s, zz, ry, yA0, yA1, M) {
      var fotos = elegirFotos(9); if (fotos.length < 4) { Lista.marcar('fotos'); return; }
      var n = fotos.length >= 9 ? 9 : fotos.length >= 6 ? 6 : 4, cols = n === 4 ? 2 : 3, rows = Math.ceil(n / cols);
      fotos = fotos.slice(0, n);
      var anchoP = s[1] - s[0], aw = Math.min(anchoP - 0.5, 1.3 * M), cw = aw / cols, ch = cw * 0.8, ah = ch * rows, maxH = (yA1 - yA0) - 1.0;
      if (ah > maxH) { ch = maxH / rows; ah = maxH; }
      var cx = (s[0] + s[1]) / 2, ycn = (yA0 + yA1) / 2 + 0.05, mF = U.mat4(cx, ycn, zz, ry);
      var CW = 768, CH = Math.round(CW * ah / aw), cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null, celdas = [], minis = [];
      fotos.forEach(function (f, i) {
        var r = Math.floor(i / cols), c = i % cols, enFila = r === rows - 1 ? n - r * cols : cols, off = (cols - enFila) * cw / 2;
        var var_ = 1 - 0.07 * ((i * 7) % 3) / 2, fw = cw * 0.86 * var_, fh = ch * 0.86 * var_;
        var fx = -aw / 2 + off + cw * (c + 0.5) + ((i * 37) % 5 - 2) * 0.01 * cw, fy = ah / 2 - ch * (r + 0.5) + ((i * 53) % 5 - 2) * 0.012 * ch;
        celdas.push({ x: fx, y: fy, w: fw, h: fh, foto: f });
        suave.add(new THREE.BoxGeometry(fw, fh, 0.035), U.mat4(fx, fy, 0.0175), '#24150a', mF);   /* el canto del marco */
        var hit = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), new THREE.MeshBasicMaterial({ visible: false }));
        hit.matrixAutoUpdate = false; hit.matrix.copy(mF.clone().multiply(U.mat4(fx, fy, 0.05))); hit.visible = false; hit.name = 'nocol-bienvenida-foto-toque';
        G.add(hit); tocable(hit, function () { return f; }, true);
      });
      function pintar() {
        var D = U.dig(); x.clearRect(0, 0, CW, CH);
        celdas.forEach(function (c, i) {
          var px = (c.x - c.w / 2 + aw / 2) / aw * CW, py = (ah / 2 - (c.y + c.h / 2)) / ah * CH, pw = c.w / aw * CW, ph = c.h / ah * CH;
          x.fillStyle = D ? '#0b1c38' : '#2a170b'; x.fillRect(px, py, pw, ph);                        /* marco */
          var b = Math.min(pw, ph) * 0.07; x.fillStyle = D ? '#38e6d4' : '#c9932f'; x.fillRect(px + b * 0.55, py + b * 0.55, pw - b * 1.1, ph - b * 1.1);   /* filete */
          x.fillStyle = D ? '#eef4fa' : '#f6eedb'; x.fillRect(px + b * 0.75, py + b * 0.75, pw - b * 1.5, ph - b * 1.5);   /* paspartú */
          var m2 = Math.min(pw, ph) * 0.16, wx = px + m2, wy = py + m2, ww = pw - 2 * m2, wh = ph - 2 * m2, im = minis[i];
          if (im) {
            var k = Math.max(ww / im.width, wh / im.height), sw = ww / k, sh = wh / k;
            x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, wx, wy, ww, wh);
          } else { x.fillStyle = D ? '#16264a' : '#d9c7a0'; x.fillRect(wx, wy, ww, wh); }
          x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 2; x.strokeRect(wx, wy, ww, wh);
        });
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      var plano = new THREE.Mesh(new THREE.PlaneGeometry(aw, ah), new THREE.MeshBasicMaterial({ map: t, color: 0xeeeeee, alphaTest: 0.5 }));
      plano.matrixAutoUpdate = false; plano.matrix.copy(mF.clone().multiply(U.mat4(0, 0, 0.037))); plano.name = 'nocol-bienvenida-pared-fotos'; G.add(plano);
      var lava = new THREE.Mesh(new THREE.PlaneGeometry(aw * 1.45, ah * 1.3), luzAditivaB(0.4));
      lava.matrixAutoUpdate = false; lava.matrix.copy(mF.clone().multiply(U.mat4(0, ah * 0.08, 0.003))); lava.name = 'nocol-bienvenida-lavado'; G.add(lava);
      /* RENDIMIENTO: las fotos se descargan una por una y se achican FUERA del hilo principal
         (createImageBitmap); la textura se pinta y se sube UNA sola vez, cuando ya están todas */
      var faltan = celdas.length, listoT = 0, yaI = {};
      function terminar() { if (listoT) return; listoT = 1; PERF.fotos(pintar); Lista.marcar('fotos'); log('pared de fotos lista (' + minis.filter(Boolean).length + ' de ' + celdas.length + ')'); }
      /* cadena: fuera de la carga van una por una (sin tirones); en la carga, todas a la vez */
      function una(i, cadena) {
        if (i >= celdas.length) return;
        var url = celdas[i].foto.url, L = 320;
        function fin() { if (yaI[i]) return; yaI[i] = 1; faltan--; if (faltan <= 0) terminar(); else if (cadena) setTimeout(function () { una(i + 1, true); }, 120); }
        if (window.createImageBitmap && window.fetch) {
          fetch(url).then(function (r) { return r.blob(); })
            .then(function (b) { return createImageBitmap(b); })
            .then(function (bm) {
              var k = Math.min(1, L / Math.max(bm.width, bm.height));
              if (k >= 1) return bm;
              return createImageBitmap(bm, { resizeWidth: Math.max(1, Math.round(bm.width * k)), resizeHeight: Math.max(1, Math.round(bm.height * k)), resizeQuality: 'medium' })
                .then(function (ch) { try { bm.close(); } catch (e) {} return ch; }, function () { return bm; });   /* sin achicar, si el navegador no sabe */
            })
            .then(function (bm) { minis[i] = bm; fin(); }, function () { fin(); });
        } else {
          U.imagen(url, function (im) {
            var k = Math.min(1, L / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height));
            var mc = U.lienzo(Math.max(1, Math.round((im.naturalWidth || im.width) * k)), Math.max(1, Math.round((im.naturalHeight || im.height) * k)));
            try { mc.getContext('2d').drawImage(im, 0, 0, mc.width, mc.height); minis[i] = mc; } catch (e) {}
            im.src = ''; fin();
          });
          setTimeout(function () { if (!minis[i]) fin(); }, 8000);
        }
      }
      if (!celdas.length) { terminar(); return; }
      if (enCarga()) { for (var q = 0; q < celdas.length; q++) una(q, false); }   /* detrás de la pantalla de carga: todas juntas */
      else setTimeout(function () { una(0, true); }, 1500);
      setTimeout(terminar, enCarga() ? 15000 : 25000);                      /* si alguna foto no llega, se pinta con las que haya */
    }
    var luzAditivaB = null;
    var TV_GRANDE = 1.45;     /* tamaño del televisor (1 = consola normal) */   /* se define al armar (la misma luz pintada de los carteles) */

    /* ---------- armar todo ---------- */
    function armar(modeloEl, escena, sinAjuste) {
      var d = confDatos(); if (!d) return;
      var t0Armar = performance.now();
      U = S3D.Despedida && S3D.Despedida.util; if (!U) { console.warn('[Bienvenida] Falta escena/sala-de-despedida.js (de ahí salen las piezas).'); return; }
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      var jug = document.getElementById('player'), cam = jug && jug.getAttribute('caminante');
      var k = Math.max(0.6, ((cam && +cam.alturaOjos) || 3.2) / 1.6) / 2, M = 2 * k;
      var mallas = []; o3.traverse(function (o) { if (o.isMesh) mallas.push(o); });
      var XC0 = (d.x[0] + d.x[1]) / 2, ZC0 = (d.z[0] + d.z[1]) / 2;
      var rc = new THREE.Raycaster(); rc.set(U.V3(XC0, 40, ZC0), U.V3(0, -1, 0)); rc.far = 80;
      var y0 = null, hs = rc.intersectObjects(mallas, false);
      hs.forEach(function (h) { if (h.point.y < 3 && (y0 == null || h.point.y > y0)) y0 = h.point.y; });
      if (y0 == null) y0 = 0.33;
      dAj = null;
      if (!sinAjuste) { try { dAj = ajustarAlEdificio(d, mallas, y0); d = dAj; } catch (eAj) { dAj = null; console.warn('[Bienvenida] No se pudieron medir los muros (se usan las medidas de data.js):', eAj); } }
      var mm = medidas(d), X0 = mm.X0, X1 = mm.X1, Z0 = mm.Z0, Z1 = mm.Z1, ZE = mm.ZE, PX = mm.PX, XC = (X0 + X1) / 2;
      rc.set(U.V3(XC, y0 + 0.5, (Z0 + Z1) / 2), U.V3(0, 1, 0)); rc.far = 30; hs = rc.intersectObjects(mallas, false);
      var yc = hs.length ? hs[0].point.y : y0 + 6.6;
      C = { X0: X0, X1: X1, Z0: Z0, Z1: Z1, ZE: ZE, PX: PX, y0: y0, yc: yc, M: M, MX: (X0 + X1) / 2, vit: null };
      escenaRef = escena;

      var raiz = document.createElement('a-entity');
      raiz.id = 'sala-bienvenida';
      raiz.setAttribute('colisionable', 'excluir: nocol, sincol');
      raiz.setAttribute('bienvenida-vive', '');
      escena.appendChild(raiz);
      var G = new THREE.Group(); G.name = 'bienvenida';
      var matV = new THREE.MeshLambertMaterial({ vertexColors: true }); U.tinte('muebles', matV); matVB = matV;
      var solido = new U.Lote(), suave = new U.Lote(), brillo = new U.Lote(), giran = [];
      /* RENDIMIENTO: el televisor, el perchero, el paragüero y la banca se DIBUJAN con todo su detalle (deco),
         pero para chocar se usan cajas sencillas invisibles: muchos menos triángulos en las colisiones */
      var deco = new U.Lote();
      function choque(w, h, dd, x, y, z, nombre) {
        var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, dd), new THREE.MeshBasicMaterial({ visible: false }));
        m.position.set(x, y, z); m.visible = false; m.name = 'bienvenida-choque-' + nombre; G.add(m);
      }
      var matBrillo = new THREE.MeshBasicMaterial({ vertexColors: true }); U.tinte('luces', matBrillo);
      function luzAditiva(op) { var m = new THREE.MeshBasicMaterial({ map: U.texLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: op }); U.tinte('luces', m); return m; }
      luzAditivaB = luzAditiva;

      /* 1) CARTELES en los paños de adobe de los muros norte y sur (entre los postes de madera,
            arriba del zoclo de piedra y abajo de la viga), enmarcados y con su lámpara de galería */
      var yA0 = y0 - 0.33 + mm.yA[0], yA1 = y0 - 0.33 + mm.yA[1];
      function ponerMural(tipo, s, enSur) {
        var anchoP = s[1] - s[0], cx = (s[0] + s[1]) / 2, ry = enSur ? Math.PI : 0, fz = enSur ? -1 : 1;
        var zz = (enSur ? mm.fondoS : mm.fondoN) + fz * 0.02;
        var a = Math.min(anchoP - 0.55, 1.2 * M), hMu = a * 1.5, maxH = (yA1 - yA0) - 0.7;
        if (hMu > maxH) { hMu = maxH; a = hMu / 1.5; }
        var yc2 = (yA0 + yA1) / 2 - 0.1, mF = U.mat4(cx, yc2, zz, ry);
        var p = new THREE.Mesh(new THREE.PlaneGeometry(a, hMu), new THREE.MeshBasicMaterial({ map: mural(tipo, a, hMu), color: 0xeeeeee }));
        p.matrixAutoUpdate = false; p.matrix.copy(mF.clone().multiply(U.mat4(0, 0, 0.06))); p.name = 'nocol-bienvenida-cartel'; G.add(p);
        tocable(p, function (abrir) {                                   /* clic: su ficha, con el cartel y su texto */
          var f = fichaCartel(tipo);
          return { __id: 'bienvenida:cartel:' + tipo, titulo: f.titulo, descripcion: f.descripcion, tipoNombre: 'Cartel de la sala', esPieza: true, url: abrir ? urlDe(p.material.map.image) : '' };
        });
        /* marco: madera oscura con filete de latón */
        var mk = 0.05 * M, prof = 0.05 * M;
        suave.add(new THREE.BoxGeometry(a + 2 * mk, mk, prof), U.mat4(0, hMu / 2 + mk / 2, prof / 2), '#24150a', mF);
        suave.add(new THREE.BoxGeometry(a + 2 * mk, mk, prof), U.mat4(0, -hMu / 2 - mk / 2, prof / 2), '#24150a', mF);
        suave.add(new THREE.BoxGeometry(mk, hMu, prof), U.mat4(-a / 2 - mk / 2, 0, prof / 2), '#24150a', mF);
        suave.add(new THREE.BoxGeometry(mk, hMu, prof), U.mat4(a / 2 + mk / 2, 0, prof / 2), '#24150a', mF);
        suave.add(new THREE.BoxGeometry(a + 2 * mk + 0.01, 0.012 * M, 0.012 * M), U.mat4(0, hMu / 2 + mk, prof), '#c9932f', mF);
        suave.add(new THREE.BoxGeometry(a + 2 * mk + 0.01, 0.012 * M, 0.012 * M), U.mat4(0, -hMu / 2 - mk, prof), '#c9932f', mF);
        suave.add(new THREE.BoxGeometry(a, hMu, 0.02), U.mat4(0, 0, 0.012), '#1a120b', mF);
        /* lámpara de galería de latón sobre el cartel, con su luz pintada */
        var yl = hMu / 2 + mk + 0.14 * M;
        suave.add(new THREE.BoxGeometry(0.05 * M, 0.05 * M, 0.03 * M), U.mat4(0, yl, 0.015 * M), '#c9932f', mF);
        suave.add(new THREE.CylinderGeometry(0.01 * M, 0.01 * M, 0.2 * M, 6), U.mat4(0, yl - 0.02 * M, 0.11 * M, 0, 1, 1, 1, Math.PI / 2 - 0.5), '#c9932f', mF);
        suave.add(new THREE.CylinderGeometry(0.045 * M, 0.045 * M, a * 0.55, 16, 1, false, 0, Math.PI), U.mat4(0, yl - 0.07 * M, 0.2 * M, Math.PI, 1, 1, 1, 0, Math.PI / 2), '#a8761f', mF);
        brillo.add(new THREE.BoxGeometry(a * 0.52, 0.01 * M, 0.03 * M), U.mat4(0, yl - 0.1 * M, 0.2 * M), '#fff1c4', mF);
        var lava = new THREE.Mesh(new THREE.PlaneGeometry(a * 1.5, hMu * 1.25), luzAditiva(0.45));
        lava.matrixAutoUpdate = false; lava.matrix.copy(mF.clone().multiply(U.mat4(0, hMu * 0.12, 0.003))); lava.name = 'nocol-bienvenida-lavado'; G.add(lava);
        var piso = new THREE.Mesh(new THREE.PlaneGeometry(a * 1.3, 1.0 * M), luzAditiva(0.45)); piso.rotation.x = -Math.PI / 2;
        piso.position.set(cx, y0 + 0.021, (enSur ? Z1 : Z0) + fz * 0.55 * M); piso.name = 'nocol-bienvenida-luz'; G.add(piso);
      }
      /* el paño suroeste (junto al plano del recorrido) se deja libre, sin cartel */
      ponerMural('personajes', mm.segE, true);
      ponerMural('pasos', mm.segO, false);
      ponerMural('controles', mm.segE, false);

      /* 2) MEDALLÓN en el piso y ÓCULO de luz en el techo, en el cruce de caminos */
      /* el tapete de la recepción (obras/vitrina-de-las-cartas.js) llega a prof + 2.35 del muro: ahí termina
         nuestra alfombra, y el medallón va después, sin tocarlo */
      var fr = (S3D.Cartas && S3D.Cartas.frente) ? S3D.Cartas.frente('introduccion') : null;
      var bordeTap = fr && Math.abs(fr.z - ZE) < 2.6 * k ? fr.x + 1.35 * k : X0 + 4.8 * k;
      var rMed = Math.min(1.5, (X1 - X0) * 0.14), MX = Math.min(bordeTap + 0.3 + rMed, X1 - 1.4 * M - rMed);
      var med = new THREE.Mesh(new THREE.CircleGeometry(rMed, 64), new THREE.MeshLambertMaterial({ map: texMedallon(), transparent: true, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
      C.MX = MX;
      /* noviembre 2026: sin medallón en el piso */
      /* noviembre 2026: sin el óculo del techo (ni sus aros) */
      var oculo = new THREE.Mesh(new THREE.CircleGeometry(rMed * 0.92, 48), luzAditiva(0.9)); oculo.rotation.x = Math.PI / 2; oculo.position.set(MX, yc - 0.07, ZE); oculo.name = 'nocol-bienvenida-oculo';
      /* (sin la mancha de luz en el piso: ya no hay medallón) */

      /* 3) ALFOMBRA: de la puerta del este al medallón, y del medallón a la recepción */
      var xRec = bordeTap - 0.02, anchoA = 0.75 * M, tA = U.texAlfombra();   /* un poco más angosta que la puerta */
      function tramo(xa, xb) {
        var lg = Math.abs(xa - xb); if (lg < 0.3) return;
        var t2 = tA.clone(); t2.needsUpdate = true; t2.repeat.set(1, Math.max(1, Math.round(lg / 1.6)));   /* el dibujo a su tamaño, sin estirarse */
        U.repintar(function () { t2.needsUpdate = true; });
        var a = new THREE.Mesh(new THREE.PlaneGeometry(anchoA, lg), new THREE.MeshLambertMaterial({ map: t2, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
        a.rotation.set(-Math.PI / 2, 0, Math.PI / 2); a.position.set((xa + xb) / 2, y0 + 0.012, ZE); a.name = 'nocol-bienvenida-alfombra'; G.add(a);
      }
      /* noviembre 2026: la recepción va sin alfombra ni tapete */
      var tap = new THREE.Mesh(new THREE.PlaneGeometry(0.7 * M, 0.36 * M), new THREE.MeshLambertMaterial({ map: texTapete(), polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      /* (tapete quitado) */
      /* postes con cordón que enmarcan la llegada al mostrador */
      var cuerda = new U.Lote(), zl = anchoA / 2 + 0.16 * M, xa2 = PX - rMed - 0.25 * M, xb2 = Math.max(xRec + 0.35 * M, xa2 - 1.3 * M);
      if (xa2 - xb2 > 0.6) [-1, 1].forEach(function (s) {
        var zz = ZE + s * zl; U.poste(solido, xa2, y0, zz, M); U.poste(solido, xb2, y0, zz, M);
        var a = U.V3(xa2, y0 + 0.86 * M, zz), b = U.V3(xb2, y0 + 0.86 * M, zz), mid = a.clone().lerp(b, 0.5); mid.y -= 0.14 * M;
        cuerda.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 18, 0.022 * M, 6, false), new THREE.Matrix4(), '#8e1b22');
      });
      if (cuerda.p.length) G.add(cuerda.malla(matV, 'nocol-bienvenida-cordon'));

      /* 4) VITRINA con la cámara de cine antigua: QUITADA (noviembre 2026). Se arma aparte y no se agrega. */
      var G_ = G, solido_ = solido, suave_ = suave; G = new THREE.Group(); solido = new U.Lote(); suave = new U.Lote();
      var vx = X1 - 0.65 * M, vz = ZE - 3.3, ladoV = 0.62 * M, altoPed = 0.95 * M, altoVid = 0.7 * M;
      solido.add(new THREE.BoxGeometry(ladoV, altoPed, ladoV), U.mat4(vx, y0 + altoPed / 2, vz), '#2c1a0e');
      solido.add(new THREE.BoxGeometry(ladoV + 0.06 * M, 0.06 * M, ladoV + 0.06 * M), U.mat4(vx, y0 + 0.03 * M, vz), '#b8862e');
      solido.add(new THREE.BoxGeometry(ladoV + 0.04 * M, 0.04 * M, ladoV + 0.04 * M), U.mat4(vx, y0 + altoPed, vz), '#b8862e');
      /* la cámara va en su propio grupo, sobre una base de latón que gira despacio (no colisiona: la vitrina sí) */
      yawCam = Math.atan2(-(XC - vx), -(ZE - vz));
      try {
      camG = new THREE.Group(); camG.name = 'bienvenida-camara-giratoria';
      camG.position.set(vx, y0 + altoPed + 0.04 * M, vz); camG.rotation.y = yawCam;
      var camL = new U.Lote();
      camL.add(new THREE.CylinderGeometry(ladoV * 0.4, ladoV * 0.42, 0.025 * M, 28), U.mat4(0, -0.012 * M, 0), '#b8862e');
      camara(camL, U.mat4(0, 0, 0, 0, 0.8, 0.8, 0.8), M, giran, camG);
      camG.add(camL.malla(matV, 'nocol-bienvenida-camara'));
      G.add(camG);
      } catch (eCam) { camG = null; giran.length = 0; camara(solido, U.mat4(vx, y0 + altoPed + 0.04 * M, vz, yawCam, 0.8, 0.8, 0.8), M, giran, G); }
      C.vit = null;   /* sin vitrina: no estorba al caminar */
      var hitV = cajaInvisible(ladoV + 0.08 * M, altoPed + altoVid, ladoV + 0.08 * M, vx, y0 + (altoPed + altoVid) / 2, vz, 0, 'bienvenida-vitrina-toque');
      G.add(hitV);
      tocable(hitV, function (abrir) {
        return { __id: 'bienvenida:camara', titulo: 'Cámara de cine de manivela', tipoNombre: 'Objeto destacado', esPieza: true,
          anio: 'Principios del siglo XX', tecnica: 'Madera, latón y vidrio',
          descripcion: 'Una cámara de cine de manivela, de madera y latón, como las que se usaron a principios del siglo XX para registrar fiestas, trabajos y rostros.\n\nLa película pasaba de un rollo al otro mientras el operador giraba la manivela a mano, más o menos a dieciséis cuadros por segundo; por eso el cine de esa época se ve un poco acelerado.\n\nCon aparatos así se empezó a guardar en imágenes la memoria de pueblos como los del valle.',
          url: abrir ? fotoDeLaCamara() : '' };
      });
      var vidrio = new THREE.Mesh(new THREE.BoxGeometry(ladoV, altoVid, ladoV), new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
      vidrio.position.set(vx, y0 + altoPed + 0.02 * M + altoVid / 2, vz); vidrio.name = 'nocol-bienvenida-vidrio'; G.add(vidrio);
      var aristas = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(ladoV, altoVid, ladoV)), new THREE.LineBasicMaterial({ color: 0xe3c06a }));
      aristas.position.copy(vidrio.position); aristas.name = 'nocol-bienvenida-aristas'; G.add(aristas); U.tinte('hilo', aristas.material);
      var ced = new THREE.Mesh(new THREE.PlaneGeometry(0.56 * M, 0.21 * M), new THREE.MeshBasicMaterial({ map: texCedula(), color: 0xf2f2f2 }));
      /* la cédula va en la cara del pedestal que mira hacia el cuarto (hacia el oeste) */
      ced.position.set(vx - (ladoV / 2 + 0.012), y0 + altoPed * 0.66, vz); ced.rotation.y = -Math.PI / 2; ced.name = 'nocol-bienvenida-cedula'; G.add(ced);
      cedCanvas = ced.material.map.image;
      var cono = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * M, ladoV * 0.75, yc - (y0 + altoPed), 24, 1, true), luzAditiva(0.35));
      cono.material.side = THREE.DoubleSide; cono.position.set(vx, (yc + y0 + altoPed) / 2, vz); cono.name = 'nocol-bienvenida-haz'; G.add(cono); adornosB.push(cono);
      suave.add(new THREE.CylinderGeometry(0.08 * M, 0.06 * M, 0.16 * M, 14), U.mat4(vx, yc - 0.1 * M, vz), '#1c1c1c');
      /* polvo que flota en el haz de la vitrina y en la columna de luz del óculo */
      try {
        Polvo = crearPolvo([
          { x: vx, z: vz, y0: y0 + altoPed + altoVid + 0.06 * M, alto: Math.max(0.5, yc - (y0 + altoPed + altoVid) - 0.3 * M), rAbajo: ladoV * 0.52, rArriba: 0.13 * M, n: 64 },   /* arriba del vidrio */
          { x: MX, z: ZE, y0: y0 + 0.2 * M, alto: Math.max(0.5, yc - y0 - 0.35 * M), rAbajo: rMed * 1.05, rArriba: rMed * 0.85, n: 120 }
        ]);
        Polvo.pts.visible = false; G.add(Polvo.pts);
      } catch (ePol) { Polvo = null; console.warn('[Bienvenida] Sin polvo en la luz:', ePol); }
      Polvo = null; camG = null; G = G_; solido = solido_; suave = suave_;
      (function () { var i = objsT.indexOf(hitV); if (i > -1) { objsT.splice(i, 1); var t = tocables.indexOf(hitV.userData.toca); if (t > -1) tocables.splice(t, 1); } })();   /* la vitrina ya no se puede tocar */   /* fin de lo quitado: sin vitrina, cámara, haz ni polvo */

      /* 4b) EL RINCÓN DE ARCHIVO detrás de la recepción, debajo del plano del recorrido:
             mueble de archivo de madera con cajas etiquetadas, latas y rollos de película,
             un fichero, una lámpara de banquero encendida (nada pasa de la orilla de abajo del plano) */
      var sala = Museo.sala || {}, ci = sala.cartas && sala.cartas.introduccion, pl = sala.plano;
      if (ci && typeof ci.z === 'number') {
        var recA = ci.z - (+ci.largo || 4) / 2, recB = ci.z + (+ci.largo || 4) / 2, anchoPl = +pl.ancho || 3.2;
        var za = recA + 3.0, zb = recB - 0.25;   /* detrás del mostrador, después de los casilleros y de quien atiende */
        if (zb - za > 1.2) {
          var xw = X0, prof = 0.32 * M, hMue = 1.18 * M, xm = xw + prof / 2 + 0.02, zm = (za + zb) / 2, lm = zb - za;
          var madera = '#4a2e17', oscura = '#2c1a0e', laton = '#c9932f';
          solido.add(new THREE.BoxGeometry(prof, hMue, lm), U.mat4(xm, y0 + hMue / 2, zm), madera);                  /* el mueble */
          solido.add(new THREE.BoxGeometry(prof + 0.06, 0.04 * M, lm + 0.08), U.mat4(xm + 0.02, y0 + hMue + 0.02 * M, zm), oscura);   /* cubierta */
          for (var cj = 0; cj < 3; cj++) solido.add(new THREE.BoxGeometry(0.02, 0.02 * M, lm - 0.1), U.mat4(xw + prof + 0.03, y0 + (0.3 + cj * 0.3) * M, zm), oscura);   /* cajones */
          /* fichero de cajoncitos con jaladeras de latón, en un extremo */
          var zf = zb - 0.42 * M;   /* el fichero en la orilla del fondo (lejos del plano) */
          solido.add(new THREE.BoxGeometry(0.3 * M, 0.34 * M, 0.42 * M), U.mat4(xm, y0 + hMue + 0.04 * M + 0.17 * M, zf), oscura);
          for (var fr2 = 0; fr2 < 3; fr2++) for (var fc = 0; fc < 3; fc++) {
            solido.add(new THREE.BoxGeometry(0.01, 0.085 * M, 0.12 * M), U.mat4(xw + prof / 2 + 0.15 * M + 0.03, y0 + hMue + 0.04 * M + (0.06 + fr2 * 0.1) * M, zf + (fc - 1) * 0.13 * M), '#6b4423');
            solido.add(new THREE.BoxGeometry(0.02, 0.012 * M, 0.04 * M), U.mat4(xw + prof / 2 + 0.15 * M + 0.04, y0 + hMue + 0.04 * M + (0.06 + fr2 * 0.1) * M, zf + (fc - 1) * 0.13 * M), laton);
          }
          /* cajas de archivo con etiqueta (una fila) */
          var tE = texEtiquetas(), matCaja = new THREE.MeshLambertMaterial({ map: tE }); U.tinte('muebles', matCaja);
          var nC = Math.max(2, Math.floor((lm - 1.8 * M) / (0.34 * M))), zc0 = za + 0.75 * M;
          for (var ib = 0; ib < nC; ib++) {
            var gC = new THREE.BoxGeometry(0.26 * M, 0.17 * M, 0.3 * M), uv = gC.attributes.uv, sx = (ib % 8) / 8;
            for (var iu = 0; iu < uv.count; iu++) uv.setX(iu, sx + uv.getX(iu) / 8);
            var caja = new THREE.Mesh(gC, matCaja); caja.position.set(xm, y0 + hMue + 0.04 * M + 0.085 * M + (ib % 3 === 1 ? 0.004 : 0), zc0 + ib * 0.33 * M); caja.rotation.y = (ib % 2 ? 0.04 : -0.03); caja.name = 'bienvenida-caja-archivo'; G.add(caja);
          }
          /* latas y un rollo de película en el otro extremo */
          var zl = za + 0.3 * M;
          for (var il = 0; il < 3; il++) solido.add(new THREE.CylinderGeometry(0.19 * M, 0.19 * M, 0.05 * M, 22), U.mat4(xm + (il % 2 ? 0.01 : -0.01), y0 + hMue + 0.04 * M + (0.025 + il * 0.054) * M, zl), il % 2 ? '#8c9298' : '#5d6268');
          /* lámpara de banquero encendida y su luz */
          var zlb = zm + 0.2 * M, ylb = y0 + hMue + 0.04 * M;
          solido.add(new THREE.CylinderGeometry(0.07 * M, 0.08 * M, 0.02 * M, 16), U.mat4(xm, ylb + 0.01 * M, zlb), laton);
          solido.add(new THREE.CylinderGeometry(0.01 * M, 0.01 * M, 0.26 * M, 8), U.mat4(xm, ylb + 0.14 * M, zlb), laton);
          solido.add(new THREE.CylinderGeometry(0.06 * M, 0.06 * M, 0.26 * M, 16, 1, false, 0, Math.PI), U.mat4(xm + 0.02, ylb + 0.27 * M, zlb, 0, 1, 1, 1, Math.PI / 2, -Math.PI / 2), '#1f6f68');
          brillo.add(new THREE.BoxGeometry(0.03 * M, 0.01 * M, 0.22 * M), U.mat4(xm + 0.05, ylb + 0.245 * M, zlb), '#fff1c4');
          var luzB = new THREE.Mesh(new THREE.PlaneGeometry(1.4 * M, 1.0 * M), luzAditiva(0.55)); luzB.position.set(xw + 0.015, ylb + 0.25 * M, zlb); luzB.rotation.y = Math.PI / 2; luzB.name = 'nocol-bienvenida-luz-lampara'; G.add(luzB);
        }
      }

      /* 4c) UNA FOTOGRAFÍA DEL ARCHIVO de la sala, enmarcada en el muro del este (entre la puerta y la ventana) */
      var fotos = ((Museo.sala && Museo.sala.elementos) || []).filter(function (el) { return el && el.tipo === 'imagen' && el.url && !el.reservada; });
      var foto = d.foto ? (fotos.filter(function (f) { return f.url === d.foto; })[0] || { url: d.foto }) : fotos[0];
      var zFoto = typeof d.fotoZ === 'number' ? d.fotoZ : ZE + 3.0;
      /* 4d) PARAGÜERO (puerta sur), PERCHERO (puerta norte) y el TELEVISOR de época en el muro del este,
             con los videos de la sala (en lugar de la foto, si la sala tiene videos). Ver lugares(). */
      var videos = videosDeLaSala(), LU = lugares(mm, M, d), zTv = LU.zTv;
      try {
        /* noviembre 2026: sin paragüero ni perchero */
      } catch (eEn) { console.warn('[Bienvenida] Sin perchero ni paragüero:', eEn); }
      if (false && videos.length && LU.tvCabe) try {   /* noviembre 2026: sin televisor */
        var MT = LU.MT, xTv = LU.xTv, mT = U.mat4(xTv, y0, zTv, -Math.PI / 2);
        televisor(deco, mT, MT); choque(0.5 * MT, 1.07 * MT, 0.82 * MT, xTv, y0 + 0.535 * MT, zTv, 'televisor');
        Tv = { lista: videos, tex: {}, i: 0, ajuste: texCartaAjuste(), ced: texCedulaTv(), pedidos: {}, iniciada: false, mez: false };
        Tv.mat = materialPantalla(Tv.ajuste);
        var pant = new THREE.Mesh(new THREE.PlaneGeometry(0.47 * MT, 0.36 * MT), Tv.mat);
        pant.matrixAutoUpdate = false; pant.matrix.copy(mT.clone().multiply(U.mat4(-0.09 * MT, 0.75 * MT, 0.248 * MT))); pant.name = 'nocol-bienvenida-pantalla'; G.add(pant);
        Tv.mesh = pant;
        var hitTv = cajaInvisible(0.52 * MT, 1.08 * MT, 0.84 * MT, xTv, y0 + 0.54 * MT, zTv, 0, 'bienvenida-tv-toque'); G.add(hitTv);
        tocable(hitTv, function () { return Tv.lista[Tv.i] || Tv.lista[0]; }, true);   /* el video de verdad, con su ficha y su sonido */
        /* (sin cédula «En pantalla» sobre el televisor: el título se ve al apuntarle) */
        var luzTv = new THREE.Mesh(new THREE.PlaneGeometry(1.2 * MT, 0.9 * MT), luzAditiva(0.2));   /* el resplandor de la pantalla en el piso */
        luzTv.rotation.x = -Math.PI / 2; luzTv.position.set(xTv - 0.62 * MT, y0 + 0.02, zTv); luzTv.name = 'nocol-bienvenida-luz'; G.add(luzTv);
      } catch (eTv) { Tv = null; console.warn('[Bienvenida] Sin televisor (queda la foto):', eTv); }
      precargarTele();
      if (false && !Tv && foto && foto.url) {   /* sin la foto que ocupaba el lugar del televisor */
        var fw = 1.35, fh = 1.0, fyc = y0 + 1.95 * M, xF = X1 - 0.02;
        var matFoto = new THREE.MeshBasicMaterial({ color: 0xffffff });
        try {
          new THREE.TextureLoader().load(foto.url, function (tx) {
            if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
            var ar = tx.image && tx.image.width ? tx.image.width / tx.image.height : 1.35;
            if (ar >= fw / fh) fotoM.scale.set(1, (fw / ar) / fh, 1); else fotoM.scale.set((fh * ar) / fw, 1, 1);
            matFoto.map = tx; matFoto.needsUpdate = true;
          });
        } catch (e) {}
        var fotoM = new THREE.Mesh(new THREE.PlaneGeometry(fw, fh), matFoto);
        fotoM.position.set(xF - 0.09, fyc, zFoto); fotoM.rotation.y = -Math.PI / 2; fotoM.name = 'nocol-bienvenida-foto'; G.add(fotoM);
        tocable(fotoM, function () { return foto; }, true);
        var mFt = U.mat4(xF, fyc, zFoto, -Math.PI / 2);
        suave.add(new THREE.BoxGeometry(fw + 0.36, fh + 0.36, 0.05), U.mat4(0, 0, 0.025), '#24150a', mFt);
        suave.add(new THREE.BoxGeometry(fw + 0.22, fh + 0.22, 0.03), U.mat4(0, 0, 0.06), '#f4ecd8', mFt);                /* paspartú */
        suave.add(new THREE.BoxGeometry(fw + 0.4, 0.02, 0.06), U.mat4(0, fh / 2 + 0.19, 0.04), '#c9932f', mFt);
        var cedF = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 0.31), new THREE.MeshBasicMaterial({ map: texCedulaFoto(foto), color: 0xf2f2f2 }));
        cedF.position.set(xF - 0.035, fyc - fh / 2 - 0.5, zFoto); cedF.rotation.y = -Math.PI / 2; cedF.name = 'nocol-bienvenida-cedula-foto'; G.add(cedF);
        var lavF = new THREE.Mesh(new THREE.PlaneGeometry(fw * 1.9, fh * 2.0), luzAditiva(0.45)); lavF.position.set(xF - 0.01, fyc + 0.15, zFoto); lavF.rotation.y = -Math.PI / 2; lavF.name = 'nocol-bienvenida-lavado'; G.add(lavF);
        /* su lamparita de galería */
        suave.add(new THREE.CylinderGeometry(0.045 * M, 0.045 * M, fw * 0.6, 16, 1, false, 0, Math.PI), U.mat4(0, fh / 2 + 0.36, 0.28, Math.PI, 1, 1, 1, 0, Math.PI / 2), '#a8761f', mFt);
        suave.add(new THREE.CylinderGeometry(0.01 * M, 0.01 * M, 0.3, 6), U.mat4(0, fh / 2 + 0.33, 0.14, 0, 1, 1, 1, Math.PI / 2 - 0.4), '#c9932f', mFt);
        brillo.add(new THREE.BoxGeometry(fw * 0.56, 0.012, 0.04), U.mat4(0, fh / 2 + 0.3, 0.28), '#fff1c4', mFt);
      }

      /* 5) MAGUEYES flanqueando la entrada y BANCA frente al mural de personajes */
      var potes = new U.Lote();
      [ZE - 1.45, ZE + 1.45].forEach(function (zz) { maguey(solido, potes, X1 - 0.38 * M, y0, zz, M * 0.78); });   /* un poco más chicos */
      var tTal = U.texTalavera(); tTal.repeat.set(3, 1);
      G.add(potes.malla(new THREE.MeshLambertMaterial({ map: tTal, side: THREE.DoubleSide }), 'bienvenida-macetones'));
      /* BANCA LARGA contra el muro norte, bajo el cartel de los tres pasos (si no cabe, la banca de siempre) */
      var bancaPuesta = false;
      bancaPuesta = true;   /* noviembre 2026: sin bancas en la recepción */
      if (false && LU.bancaLarga) try { bancaLarga(deco, LU.xB0 + LU.largoB / 2, y0, LU.zB, M, 0, LU.largoB); choque(LU.largoB, 0.92 * M, 0.52 * M, LU.xB0 + LU.largoB / 2, y0 + 0.46 * M, LU.zB - 0.02 * M, 'banca'); bancaPuesta = true; } catch (eBa) {}
      if (!bancaPuesta) banca(solido, (mm.segE[0] + mm.segE[1]) / 2, y0, Z1 - 1.25 * M, M, 0);
      /* PARED DE FOTOS en el paño suroeste (junto al plano del recorrido) */
      Lista.marcar('fotos');   /* noviembre 2026: sin la pared de fotos */
      if (false) try { paredDeFotos(G, suave, mm.segO, mm.fondoS - 0.02, Math.PI, yA0, yA1, M); } catch (ePF) { Lista.marcar('fotos'); console.warn('[Bienvenida] Sin pared de fotos:', ePF); }

      G.add(solido.malla(matV, 'bienvenida-muebles'));
      if (deco.p.length) G.add(deco.malla(matV, 'nocol-bienvenida-piezas'));
      try { fusionarLuces(G); } catch (eLz) { if (DEPURAR) console.warn('[Bienvenida] luces sin fusionar:', eLz); }
      G.add(suave.malla(matV, 'nocol-bienvenida-marcos'));
      G.add(brillo.malla(matBrillo, 'nocol-bienvenida-focos'));
      try { prepararSaludo(G); } catch (eSal) { Sal = null; console.warn('[Bienvenida] Quien atiende no podrá saludar:', eSal); }
      raiz.setObject3D('mesh', G);

      vivos = [{ tipo: 'rollos', m: giran, obj: giran[0] || null }, { tipo: 'oculo', mat: oculo.material, obj: oculo }];
      function adornos() { var v = !U.sinAdornos(); adornosB.forEach(function (o) { o.visible = v; }); }
      adornos(); new MutationObserver(adornos).observe(html, { attributes: true, attributeFilter: ['class'] });
      U.repintar(function () { fotoCam = ''; });                          /* la foto de la cámara se vuelve a tomar con los colores del modo */
      U.aplicarModo();
      hecho = true;

      /* el vigía: unas 4 veces por segundo decide qué se enciende (sonido, saludo, polvo). Fuera del cuarto, nada trabaja */
      var vP = new THREE.Vector3(), tamT = 0;
      PERF.vigia = function () {
        if (document.hidden || !C) return;
        var j = document.getElementById('player'); if (!j) return;
        j.object3D.getWorldPosition(vP);
        var dentro = vP.x > C.X0 - 0.3 && vP.x < C.X1 + 0.3 && vP.z > C.Z0 - 0.3 && vP.z < C.Z1 + 0.3;
        try { PERF.sonido(dentro, vP); } catch (e) { if (DEPURAR) console.warn('[Bienvenida] sonido:', e); }
        try { PERF.saludo(dentro, vP); } catch (e) { if (DEPURAR) console.warn('[Bienvenida] saludo:', e); }
        estadoB.dentro = dentro;
        if (!dentro && Sal && (Sal.a > 0 || Sal.spr.visible)) { Sal.a = 0; Sal.meta = 0; Sal.cola = []; Sal.mat.opacity = 0; Sal.spr.visible = false; }   /* fuera del cuarto el globo se apaga del todo */
        PERF.polvo(dentro);
      };
      PERF.polvo = function (dentro) {
        if (Polvo) {
          var gP = S3D.Gama && S3D.Gama.polvo ? S3D.Gama.polvo() : 1, nP = Math.round(Polvo.N * Math.max(0, Math.min(1, gP)));
          var ver = dentro && nP > 0 && !U.sinAdornos() && !Museo.enPortada;
          Polvo.pts.visible = ver;
          if (Polvo.pts.geometry.drawRange.count !== nP) Polvo.pts.geometry.setDrawRange(0, nP);
          if (ver && performance.now() - tamT > 2000) {
            tamT = performance.now();
            var rr = escena.renderer, cm = escena.camera;
            if (rr && cm) Polvo.mat.uniforms.uTam.value = 0.02 * rr.domElement.height / (2 * Math.tan((cm.fov || 80) * Math.PI / 360));
          }
        }
      };
      setInterval(function () { PERF.vigia(); }, 250);
      try { iniciarMira(); } catch (eM) { console.warn('[Bienvenida] Sin clic en las piezas:', eM); }
      /* el letrero «Comienza aquí»: en cuanto la guía tenga su plano */
      var tL = null, revisarLetrero = function () {
        if (letrero.hecho) { clearInterval(tL); Lista.marcar('letrero'); return; }
        ocio(function () { if (!letrero.hecho) try { PERF.letrero(); } catch (e) { letrero.hecho = true; console.warn('[Bienvenida] letrero:', e); } if (letrero.hecho) Lista.marcar('letrero'); });   /* en ratos libres (en la carga, de corrido) */
      };
      tL = setInterval(revisarLetrero, enCarga() ? 300 : 2000);
      setTimeout(function () { if (enCarga() || !letrero.hecho) { clearInterval(tL); tL = setInterval(revisarLetrero, 2000); } }, 12000);
      setTimeout(function () { Lista.marcar('letrero'); }, 10000);   /* el letrero depende del plano de la guía: no se espera más de esto */
      revisarLetrero();
      /* RENDIMIENTO: los sombreadores nuevos (pantalla, polvo, globo) se preparan YA, en un rato libre, y
         no la primera vez que se ven (eso era un tirón al voltear a verlos). Igual con sus texturas. */
      ocio(function () { try { precompilar(escena, G); } catch (e) { if (DEPURAR) console.warn('[Bienvenida] precompilar:', e); } Lista.marcar('compilado'); }, 3000);
      Lista.marcar('armado');
      log('armado en ' + (performance.now() - t0Armar).toFixed(0) + ' ms', '· televisor', !!Tv, '· polvo', Polvo ? Polvo.N + ' motas' : 'no', '· saludo', !!Sal, '· piezas con clic', objsT.length);
    }

    var estadoB = { dentro: false, lucesFusionadas: 0 };
    /* RENDIMIENTO: todas las manchas de luz pintadas que no se animan (lavados de los carteles, luz en el piso,
       la lámpara, el resplandor del televisor, la pared de fotos…) se juntan en UNA sola malla: una llamada de
       dibujo en vez de una por mancha. La transparencia de cada una se guarda en su color (es luz que se suma). */
    function fusionarLuces(G) {
      var lote = new U.Lote(), fuera = [];
      G.children.forEach(function (o) {
        if (!o.isMesh || !/^nocol-bienvenida-(lavado|luz)/.test(o.name || '') || !o.material || o.material.blending !== THREE.AdditiveBlending) return;
        if (adornosB.indexOf(o) >= 0) return;                                /* lo que se esconde con «Quitar adornos» va aparte */
        if (o.matrixAutoUpdate) o.updateMatrix();
        var op = o.material.opacity;
        lote.add(o.geometry, o.matrix.clone(), new THREE.Color(op, op, op));
        fuera.push(o);
      });
      if (fuera.length < 2) return;
      fuera.forEach(function (o) { G.remove(o); try { o.material.dispose(); } catch (e) {} });
      var m = new THREE.MeshBasicMaterial({ map: U.texLuz(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
      U.tinte('luces', m);
      var malla = lote.malla(m, 'nocol-bienvenida-luces-pintadas'); malla.renderOrder = 1; G.add(malla);
      estadoB.lucesFusionadas = fuera.length;
      log(fuera.length + ' manchas de luz juntadas en 1 dibujo');
    }
    function precompilar(escena, G) {
      var r = escena && escena.renderer, cam = escena && escena.camera; if (!r || !cam) return;
      var ocultos = [];
      G.traverse(function (o) { if (!o.visible && !/toque|choque/.test(o.name || '')) { ocultos.push(o); o.visible = true; } });   /* las piezas con clic son invisibles a propósito */
      try { if (r.compile) r.compile(G, cam, escena.object3D); } finally { ocultos.forEach(function (o) { o.visible = false; }); }
      if (r.initTexture) {
        var tx = [];
        if (Tv) tx.push(Tv.ajuste);
        if (Sal) tx.push(Sal.glo.tex);
        G.traverse(function (o) { var m = o.material; if (m && m.map && tx.indexOf(m.map) < 0) tx.push(m.map); });
        if (enCarga()) tx.forEach(function (t) { try { r.initTexture(t); } catch (e) {} });                              /* en la carga: todas ya */
        else tx.forEach(function (t, i) { setTimeout(function () { try { r.initTexture(t); } catch (e) {} }, i * 40); });   /* una por una, sin amontonar */
      }
      log('sombreadores y texturas listos');
    }
    PERF.cuadro = function (t) { tick(t); };
    PERF.tele = function (t, q) { tvTick(t, q); };
    PERF.globo = function (t, q) { salTick(t, q); };
    PERF.saludo = function (dentro, p) { saludo(dentro, p); };
    PERF.sonido = function (dentro, p) { sonidoVestibulo(dentro, p); };
    PERF.letrero = function () { buscarLetrero(); };
    PERF.fotos = function (fn) { fn(); };
    PERF.vigia = function () {}; PERF.mira = function () {}; PERF.polvo = function () {};
    /* para revisar a mano en la consola con ?debug=1:  FocineBienvenida.estado() */
    PERF.estado = function () {
      return { armado: hecho, dentro: estadoB.dentro, televisor: Tv ? { videos: Tv.lista.length, viendo: Tv.i, cargadas: Object.keys(Tv.tex).filter(function (k) { return Tv.tex[k]; }).length } : null,
               polvo: Polvo ? { motas: Polvo.N, dibujadas: Polvo.pts.geometry.drawRange.count, visible: Polvo.pts.visible } : null,
               saludo: Sal ? { mostrando: Sal.meta, alfa: +Sal.a.toFixed(2) } : null, sonido: !!Snd.on,
               letrero: { hecho: letrero.hecho, intentos: letrero.intentos, caminos: letrero.caminos || 0, puerta: letrero.puerta || null },
               lucesFusionadas: estadoB.lucesFusionadas, piezasConClic: objsT.length, apuntando: Mira.apunta ? (Mira.apunta.item(false) || {}).titulo : null, zonasExtra: zonasExtra.length };
    };
    if (DEPURAR) window.FocineBienvenida = PERF;

    /* ---------- vida (suave): rollos de la cámara y el óculo que respira, solo si estás en el cuarto ---------- */
    var P = new THREE.Vector3(), tvPausa = null;
    function tick(t) {
      if (!hecho || !C) return;
      var j = document.getElementById('player'); if (!j) return;
      j.object3D.getWorldPosition(P);
      if (!(P.x > C.X0 - 1 && P.x < C.X1 + 5 && P.z > C.Z0 - 1 && P.z < C.Z1 + 1) || t - ultT < 33) return; ultT = t;
      var s = t / 1000, quieto = U.quieto(), EV = S3D.EnVista;
      /* EN VISTA: cada pieza se anima solo mientras la ves; a tu espalda se queda quieta y,
         como todo va con la hora, al voltear sigue justo donde debía ir */
      var seVe = function (o) { return !EV || !o || EV.objeto(o); };
      if (!quieto) {
        vivos.forEach(function (v) {
          if (!seVe(v.obj)) return;
          if (v.tipo === 'rollos') v.m.forEach(function (r, i) { r.rotation.x = -s * (i ? 0.5 : 0.65); });
          else if (v.tipo === 'oculo') v.mat.opacity = 0.8 + 0.12 * Math.sin(s * 0.9);
        });
        if (camG && seVe(camG)) camG.rotation.y = yawCam + s * 0.16;       /* la cámara gira despacio sobre su base */
        if (Polvo && Polvo.pts.visible && seVe(Polvo.pts)) Polvo.mat.uniforms.uT.value = s;
      }
      if (Tv) {
        /* el televisor: si no lo ves, el video que está en pantalla espera (no se salta al siguiente) */
        var tvVe = seVe(Tv.mesh), ahoraTv = performance.now();
        if (!tvVe) { if (!tvPausa) tvPausa = { reloj: ahoraTv, t: t }; }
        else {
          if (tvPausa) {
            if (Tv.desde) Tv.desde += ahoraTv - tvPausa.reloj;
            if (Tv.mez && Tv.mezT != null) Tv.mezT += t - tvPausa.t;
            tvPausa = null;
          }
          try { PERF.tele(t, quieto); } catch (e) { if (DEPURAR) console.warn('[Bienvenida] tele:', e); }
        }
      }
      if (Sal && (Sal.a > 0 || Sal.meta || Sal.bow)) try { PERF.globo(t, quieto); } catch (e) { if (DEPURAR) console.warn('[Bienvenida] globo:', e); }
    }
    if (window.AFRAME && !AFRAME.components['bienvenida-vive']) AFRAME.registerComponent('bienvenida-vive', { tick: function (t) { PERF.cuadro(t); } });

    /* ---------- arranque: espera a que la recepción de introducción ya esté puesta ---------- */
    /* ARRANQUE QUE NO SE RINDE: mientras está la pantalla de carga se revisa seguido (cada 0.15 s);
       después, cada vez más espaciado, pero nunca deja de intentar. Si al armar algo falla (por ejemplo,
       porque cambió el edificio), se limpia lo que alcanzó a ponerse y se vuelve a armar: primero con las
       medidas ajustadas a los muros y luego con las de data.js. */
    var t0Intento = 0, fallos = 0;
    function otraVez(ms) { setTimeout(intentar, enCarga() ? 150 : (ms || 500)); }
    function limpiarIntento() {
      var r = document.getElementById('sala-bienvenida'); if (r && r.parentNode) try { r.parentNode.removeChild(r); } catch (e) {}
      C = null; Tv = null; Polvo = null; Sal = null; vivos = []; adornosB = []; zonasExtra.length = 0; tocables.length = 0; objsT.length = 0; dAj = null;
    }
    function intentar() {
      if (hecho) return;
      if (!t0Intento) t0Intento = performance.now();
      var espera = performance.now() - t0Intento;
      if (!conf()) {
        /* la sala ya cargó sus datos y no tiene sala de bienvenida: no hay nada que esperar */
        if (Museo && Museo.sala) { Lista.todo(); return; }
        otraVez(espera < 60000 ? 500 : 3000); return;
      }
      var m = document.getElementById('museo-modelo'), e = m && m.sceneEl, Ca = S3D.Cartas;
      /* la recepción de introducción va primero (se le espera hasta 25 s; si no llega, el cuarto se arma igual) */
      var recepcionLista = !Ca || (Ca.frente && Ca.frente('introduccion')) || (Ca.esperando && !Ca.esperando() && Ca.hay && !Ca.hay('introduccion') && espera > 8000);
      if (!m || !e || !m.getObject3D('mesh') || !document.getElementById('player') || (!recepcionLista && espera < 25000)) { otraVez(espera < 120000 ? 500 : 3000); return; }
      Lista.plazo(enCarga() ? 20000 : 30000);
      try { armar(m, e, fallos >= 1); if (!hecho) { otraVez(1000); return; } }   /* le faltó algo (las piezas de la despedida…): se reintenta */
      catch (er) {
        fallos++;
        console.warn('[Bienvenida] No se pudo armar la sala de bienvenida (intento ' + fallos + '):', er);
        limpiarIntento(); hecho = false;
        if (fallos < 3) { otraVez(800); return; }
        hecho = true; Lista.todo();               /* tres intentos fallidos: la carga sigue (la sala no se queda esperando) */
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

    return { zonas: zonas, cuarto: function () { return C; }, _perf: PERF };
  })();
  S3D.Bienvenida = Bienvenida;
});