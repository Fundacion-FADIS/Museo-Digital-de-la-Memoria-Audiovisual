/* escena/vestibulo-galeria.js
   EL VESTÍBULO DE ENTRADA EN UNA GALERÍA (salas con planta de octágono, como la sala 3).
   La sala 1 tiene un cuarto recto para su bienvenida (escena/sala-de-bienvenida.js). En la sala 3 la
   entrada es un tramo de la galería, en diagonal; aquí se arma el mismo recibimiento, girado a su lugar:
     · la RECEPCIÓN con la carta de bienvenida y quien atiende (la arma obras/vitrina-de-las-cartas.js
       con data.js → cartas.introduccion; este archivo solo adorna alrededor),
     · ALFOMBRA ROJA de la puerta principal al mostrador, con tapete de bienvenida,
     · POSTES DORADOS con cordón de terciopelo que enmarcan la llegada al mostrador,
     · una MARQUESINA colgante de focos: «Bienvenidas y bienvenidos» (y por detrás «¡Buen recorrido!»),
     · dos CABALLETES con carteles: «Bienvenidas y bienvenidos» (la sala en números) y «Tu recorrido»
       (las secciones en orden, los controles y la puerta que se abre al completar la sala),
     · un LETRERO DE PIE «Comienza aquí» que apunta a la sección 1,
     · MACETAS de Talavera con cempasúchil sobre pedestales de cantera a los lados de la puerta,
     · dos COLUMNAS DE ANUNCIOS de época con las fotos de la sala, a los lados de la alfombra,
     · una VITRINA con un REBOZO doblado sobre pedestal de cantera, junto a la punta del mostrador,
     · PAPEL PICADO en el techo que se mece con el aire, y manchas de luz en el piso.
   Mismo estilo y mismos modos que las salas de bienvenida y despedida (Antiguo / Digital), sin luces reales.
   Respeta "Menos movimiento" (focos quietos) y "Quitar adornos". Lo que estorba al caminar colisiona.

   EL MISMO VESTÍBULO SIRVE PARA EL CIERRE (data.js → salas[…].vestibuloCierre, con cartas.cierre):
   la recepción de la carta de despedida, «Gracias por su visita» en la marquesina y el tapete, un
   cartel de agradecimiento, un letrero «Salida» que apunta hacia la entrada (la única puerta) y, en la vitrina,
   el LIBRO DE VISITAS.

   data.js → salas[…].vestibulo (y vestibuloCierre, con los mismos campos):
     muro:    { x, z }  el centro del frente donde se apoya la recepción (el muro, o el tablero si lo hay)
     puerta:  { x, z }  el centro de la puerta principal (cara de adentro)
     anchoMuro, anchoFachada: ancho libre de la galería junto al muro y junto a la puerta
     comienza: { x, z } hacia dónde apunta el letrero (la sección 1; en el cierre, la salida)
     letrero:  { x, z }  opcional: dónde va el letrero «Comienza aquí» (si no, junto al tapete de la recepción)
     columnas: [ { x, z }, { x, z } ]  opcional: dónde van las dos columnas de anuncios
     vitrina:  { x, z }  opcional: dónde va la vitrina del rebozo
     sinPuerta: true  opcional: al fondo NO hay puerta (un balcón o ventana): sin postes, cordón, alfombra
               larga ni tapete; la marquesina cuelga sobre el mostrador y el fondo guarda caballetes y macetas
     paso:     { desde, hasta }  opcional: franja (metros desde el muro) que queda libre de lado a lado para
               caminar por la galería; postes, columnas y caballetes se van junto a la puerta o el balcón
   Comparte con otros archivos: Vestibulo (sus zonas se suman a las de la bienvenida: nadie pone
   bancas, gente ni animales encima).
*/
SalaPartes.parte('escena/vestibulo-galeria', function* (S3D) {
  'use strict';
  var COLUMNAS_ANUNCIOS = false;   /* las dos columnas de anuncios redondas a los lados de la alfombra (entrada y cierre): quitadas */
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo;

  /* los textos de cada vestíbulo */
  var TEXTOS = {
    entrada: {
      mqA: 'BIENVENIDAS Y BIENVENIDOS', mqB: '¡BUEN RECORRIDO!', mqBsub: 'LA CARTA TE ESPERA EN LA RECEPCIÓN',
      tapete: ['Bienvenidas', 'y bienvenidos'], letrero: 'Comienza aquí', carteles: ['bienvenida', 'recorrido'],
      lemas: ['Memoria de nuestros pueblos', 'Las mujeres del valle'], vitrina: 'rebozo'
    },
    cierre: {
      mqA: 'GRACIAS POR SU VISITA', mqB: 'HASTA PRONTO', mqBsub: 'LA SALIDA ESTÁ EN LA ENTRADA PRINCIPAL',
      tapete: ['Gracias', 'por su visita'], letrero: 'Salida', letreroSub: 'POR LA ENTRADA PRINCIPAL', carteles: ['gracias', 'recorrido'],
      lemas: ['Gracias por tu visita', 'Las mujeres del valle'], vitrina: 'libro'
    }
  };
  /* un solo componente anima los dos vestíbulos: cada entidad guarda su propio tick */
  if (window.AFRAME && !AFRAME.components['vestibulo-vive']) AFRAME.registerComponent('vestibulo-vive', { tick: function (t) { if (this.el.__vestTick) this.el.__vestTick(t); } });

  function crearVestibulo(CLAVE, CARTA, TIPO) {
    var TX = TEXTOS[TIPO] || TEXTOS.entrada;
    var hecho = false, intentos = 0, raiz = null, F = null, vivos = [], ultT = 0;

    function conf() {
      var s = Museo && Museo.sala, d = s && s[CLAVE];
      return d && d.muro && d.puerta && typeof d.muro.x === 'number' && typeof d.puerta.x === 'number' ? d : null;
    }
    function escalaM() { var j = document.getElementById('player'), c = j && j.getAttribute('caminante'); return Math.max(0.6, ((c && +c.alturaOjos) || 3.2) / 1.6); }

    /* MARCO de la galería: x a lo largo del muro, z del muro de la recepción (0) hacia la puerta (D) */
    function marco(d) {
      var ax = d.muro.x, az = d.muro.z, fx = d.puerta.x - ax, fz = d.puerta.z - az, D = Math.hypot(fx, fz) || 1;
      fx /= D; fz /= D;
      var tx = fz, tz = -fx;                                   /* así (x, y, z) del marco es una base derecha */
      var M = escalaM();                                       /* M = un metro de verdad en la sala */
      var w0 = (+d.anchoMuro || 12) / 2, w1 = (+d.anchoFachada || 20) / 2;
      var s1 = 1;
      if (d.comienza && typeof d.comienza.x === 'number') s1 = ((d.comienza.x - ax) * tx + (d.comienza.z - az) * tz) >= 0 ? 1 : -1;
      return { ax: ax, az: az, fx: fx, fz: fz, tx: tx, tz: tz, D: D, M: M, w0: w0, w1: w1, s1: s1 };
    }
    function aMundo(F, x, z) { return { x: F.ax + F.tx * x + F.fx * z, z: F.az + F.tz * x + F.fz * z }; }
    function medio(F, z) { return F.w0 + (F.w1 - F.w0) * Math.max(0, Math.min(1, z / F.D)); }

    /* dónde va cada pieza (en el marco): lo usan armar() y zonas() */
    /* un punto de data.js ({ x, z } en el plano) pasado al marco del vestíbulo; si no hay, el de siempre */
    function enMarco(F, p, def) {
      if (!p || typeof p.x !== 'number' || typeof p.z !== 'number') return def;
      var ex = p.x - F.ax, ez = p.z - F.az;
      return [ex * F.tx + ez * F.tz, ex * F.fx + ez * F.fz];
    }
    function lugares(F) {
      var M = F.M, D = F.D;
      /* el mostrador de la recepción (vitrina-de-las-cartas.js) mide 2.45 de fondo y se separa del muro lo que
         diga cartas.introduccion.adelante; delante lleva su tapete y el lugar para leer la carta (otros 2.45) */
      var ci = Museo && Museo.sala && Museo.sala.cartas && Museo.sala.cartas[CARTA];
      var PROF = 2.45 + Math.max(0, +(ci && ci.adelante) || 0);
      var zLibre = PROF + 2.45;                                /* de aquí a la puerta todo es del vestíbulo */
      var largo = Math.max(2.6, D - zLibre);
      var anchoA = 1.25 * M;
      /* postes: un tramo corto al principio de la alfombra (enmarcan la llegada y no estorban junto a la puerta) */
      var zP0 = zLibre + 0.6, zP1 = zP0 + Math.min(2.0, Math.max(1.2, largo * 0.3));
      /* caballetes: al fondo, cerca del muro de la fachada y en las orillas de la zona (junto al corte de la pared
         de la sección), fuera del paso de la entrada, mirando hacia el mostrador */
      var zCab = D - 1.2 * M, xCab = medio(F, zCab) - 1.1 * M;
      /* el letrero «Comienza aquí»: junto a la esquina del tapete de la recepción, del lado de la sección 1 */
      var mediaTapete = (Math.max(3, +(ci && ci.largo) || 4) - 0.5) / 2;
      var zLet = zLibre + 0.4, xLet = F.s1 * (mediaTapete + 1.2);          /* separado del mostrador: se puede pasar alrededor */
      var dv = conf();
      if (dv && dv.letrero && typeof dv.letrero.x === 'number' && typeof dv.letrero.z === 'number') {   /* data.js → vestibulo.letrero: lugar propio */
        var ex = dv.letrero.x - F.ax, ez = dv.letrero.z - F.az;
        xLet = ex * F.tx + ez * F.tz; zLet = ex * F.fx + ez * F.fz;
      }
      /* data.js → paso: { desde, hasta } (metros desde el muro): franja de lado a lado que queda LIBRE para
         caminar por la galería; lo demás se reparte junto a la recepción y junto a la puerta (o el balcón) */
      var paso = dv && dv.paso && typeof dv.paso.desde === 'number' && typeof dv.paso.hasta === 'number' ? dv.paso : null;
      var colsDef = [[-(mediaTapete + 2.15), PROF + 1.65], [mediaTapete + 2.15, PROF + 1.65]];
      if (paso) {
        var zz0 = paso.hasta + 0.4, zz1 = Math.max(zz0 + 1.0, D - 0.8);
        zP0 = zz0; zP1 = zz1;                                                  /* postes: del paso al balcón */
        zCab = Math.max(zCab, paso.hasta + 0.8); xCab = Math.min(medio(F, zCab) - 1.0 * M, 8.3);
        colsDef = [[-(mediaTapete + 2.55), paso.desde - 0.8], [mediaTapete + 2.55, paso.desde - 0.8]];
        if (!(dv.letrero && typeof dv.letrero.x === 'number')) { xLet = F.s1 * ((Math.max(3, +(ci && ci.largo) || 4)) / 2 + 1.4); zLet = PROF - 1.15; }
      }
      return {
        paso: paso, sinPuerta: !!(dv && dv.sinPuerta),
        PROF: PROF, zLibre: zLibre, zMost: zLibre + 0.1, zPuerta: D - 0.25, anchoA: anchoA,
        xPoste: anchoA / 2 + 0.2 * M, zPostes: [zP0, zP1],
        cab: [{ x: -xCab, z: zCab, tipo: TX.carteles[0] }, { x: xCab, z: zCab, tipo: TX.carteles[1] }],
        mira: { x: 0, z: PROF + 1.2 },                         /* hacia donde ven los caballetes: el lugar para leer la carta */
        letrero: { x: xLet, z: zLet },
        macetas: [[-(anchoA / 2 + 0.8 * M), D - 0.6 * M], [anchoA / 2 + 0.8 * M, D - 0.6 * M]],
        /* sin puerta (cierre): la marquesina cuelga sobre el frente del mostrador, «Hasta pronto» hacia el visitante */
        zMarq: (dv && dv.sinPuerta) ? PROF + 0.5 : paso ? Math.min(D - 1.0 * M, Math.max(paso.hasta + 0.6, D - 1.9 * M)) : Math.min(D - 1.0 * M, Math.max(zP1 + 0.8, D - 1.9 * M)),
        /* columnas de anuncios con las fotos de la sala, a los lados de la alfombra (después del tapete) */
        /* (enmarcan la recepción en las esquinas delanteras del tapete; el paso de en medio queda libre) */
        columnas: [
          enMarco(F, dv && dv.columnas && dv.columnas[0], colsDef[0]),
          enMarco(F, dv && dv.columnas && dv.columnas[1], colsDef[1])],
        /* vitrina del rebozo: al costado de la punta del mostrador, del lado contrario al letrero */
        vitrina: (function () { var v = enMarco(F, dv && dv.vitrina, [-F.s1 * ((Math.max(3, +(ci && ci.largo) || 4)) / 2 + 1.6), PROF - 1.0]); return { x: v[0], z: v[1] }; })(),
        /* papel picado: dos guirnaldas a lo largo, a los lados, y una que cruza sobre la puerta */
        papel: { x: 3.2, z0: Math.max(1.0, PROF - 1.5), z1: D - 0.7, zCruz: (zP0 + zP1) / 2 + 0.35 }
      };
    }
    function zonas() {
      var d = conf(); if (!d) return [];
      var F0 = F || marco(d), q = lugares(F0), M = F0.M, L = [];
      function z(x, zz, r) { var p = aMundo(F0, x, zz); L.push({ x: p.x, z: p.z, r: r }); }
      for (var zz = q.zMost; zz < q.zPuerta; zz += 1.3) z(0, zz, 1.4);                                  /* la alfombra */
      if (!q.sinPuerta) q.zPostes.forEach(function (zp) { z(-q.xPoste, zp, 0.35 * M); z(q.xPoste, zp, 0.35 * M); });
      q.cab.forEach(function (c) { z(c.x, c.z, 0.75 * M); z(c.x * 0.85, c.z - 1.1 * M, 0.9 * M); });   /* el caballete y el lugar para leerlo */
      z(q.letrero.x, q.letrero.z, 0.55 * M);
      q.macetas.forEach(function (m) { z(m[0], m[1], 0.5 * M); });
      if (COLUMNAS_ANUNCIOS) q.columnas.forEach(function (c) { z(c[0], c[1], 0.55 * M); });
      z(q.vitrina.x, q.vitrina.z, 0.6 * M);
      return L;
    }

    /* ---------- carteles de los caballetes ---------- */
    function nombreSala() { var s = Museo && Museo.sala; return String((s && s.nombre) || '').replace(/[.\s]+$/, ''); }
    function secciones() {
      var s = Museo && Museo.sala;
      var zs = ((s && s.zonas) || []).filter(function (n) { return n && !/^(entrada|cierre)$/i.test(String(n).trim()); });
      if (zs.length) return zs;
      return ((s && s.secciones) || []).map(function (sc) { return sc && (sc.nombre || (sc.personaje && sc.personaje.nombre)); }).filter(Boolean);
    }
    function cuenta(tipo) {
      var s = Museo && Museo.sala, n = 0;
      ((s && s.secciones) || []).forEach(function (sc) {
        if (!sc) return;
        if (tipo === 'foto') n += (sc.fotos || []).length;
        if (tipo === 'video' && sc.video && sc.video.archivo) n++;
      });
      if (tipo === 'maqueta') n = ((s && s.maquetas) || []).filter(function (m) { return m && m.mostrar !== false; }).length;
      return n;
    }
    function cartel(U, tipo) {
      var CW = 900, CH = 1250, cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null;
      var SERIF = U.SERIF, SANS = U.SANS, MONO = U.MONO;
      function pintar() {
        var D = U.dig();
        var P = D ? { fondo: ['#0f1d36', '#0a1427'], tinta: '#e9f1f8', suave: '#9fb3c8', oro: '#d9b24c', acento: '#38e6d4', marco: '#06101f' }
                  : { fondo: ['#f7eed6', '#e8d6aa'], tinta: '#2c2013', suave: '#6b5539', oro: '#a9762f', acento: '#8f1d1d', marco: '#4a2418' };
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = P.marco; x.fillRect(0, 0, CW, CH);
        var g = x.createLinearGradient(0, 0, 0, CH); g.addColorStop(0, P.fondo[0]); g.addColorStop(1, P.fondo[1]);
        x.fillStyle = g; x.fillRect(40, 40, CW - 80, CH - 80);
        x.strokeStyle = P.oro; x.lineWidth = 4; x.strokeRect(62, 62, CW - 124, CH - 124);
        x.lineWidth = 1.5; x.strokeRect(74, 74, CW - 148, CH - 148);
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        var y = 170;
        function linea(yy) { x.strokeStyle = P.oro; x.lineWidth = 3; x.beginPath(); x.moveTo(CW / 2 - 150, yy); x.lineTo(CW / 2 - 18, yy); x.moveTo(CW / 2 + 18, yy); x.lineTo(CW / 2 + 150, yy); x.stroke();
          x.fillStyle = P.oro; x.beginPath(); x.moveTo(CW / 2, yy - 10); x.lineTo(CW / 2 + 10, yy); x.lineTo(CW / 2, yy + 10); x.lineTo(CW / 2 - 10, yy); x.closePath(); x.fill(); }
        function parrafo(txt, fuente, color, ancho, alto) {
          x.font = fuente; x.fillStyle = color;
          U.envolver(x, txt, ancho).forEach(function (l) { x.fillText(l, CW / 2, y); y += alto; });
        }
        var num = (Museo && Museo.sala && Museo.sala.id) || '';
        x.fillStyle = P.suave; x.font = '700 26px ' + MONO; x.fillText('A R C H I V O   F O C I N E   ·   S A L A   ' + num, CW / 2, y); y += 90;
        if (tipo === 'bienvenida') {
          x.fillStyle = P.tinta; x.font = 'italic 600 70px ' + SERIF; x.fillText('Bienvenidas', CW / 2, y); y += 78;
          x.fillText('y bienvenidos', CW / 2, y); y += 50;
          linea(y); y += 80;
          parrafo(nombreSala(), '600 44px ' + SERIF, P.acento, CW - 220, 54); y += 14;
          var dsc = Museo && Museo.sala && Museo.sala.descripcion;
          if (dsc) parrafo(dsc, '400 30px ' + SANS, P.suave, CW - 240, 42);
          y += 40; linea(y); y += 90;
          /* sin cifras de obras: las secciones se cuentan; fotos, videos y maquetas van en porcentaje */
          var nF = cuenta('foto'), nV = cuenta('video'), nM = cuenta('maqueta'), nT = nF + nV + nM;
          var pc = function (k) { return Math.round(k / Math.max(1, nT) * 100) + '%'; };
          var datos = [[secciones().length, 'secciones'], [nF ? pc(nF) : 0, 'fotografías'], [nM ? pc(nM) : 0, 'maquetas'], [nV ? pc(nV) : 0, 'videos']].filter(function (q) { return q[0]; }).slice(0, 3);
          var paso = (CW - 200) / Math.max(1, datos.length);
          datos.forEach(function (q, i) {
            var cx = 100 + paso * (i + 0.5);
            x.fillStyle = P.acento; x.font = '700 88px ' + SERIF; x.fillText(String(q[0]), cx, y);
            x.fillStyle = P.suave; x.font = '600 26px ' + SANS; x.fillText(q[1].toUpperCase(), cx, y + 42);
          });
          y += 150;
          parrafo('Empieza en la recepción: ahí te espera la carta de bienvenida.', 'italic 400 34px ' + SERIF, P.tinta, CW - 220, 46);
        } else if (tipo === 'gracias') {
          x.fillStyle = P.tinta; x.font = 'italic 600 76px ' + SERIF; x.fillText('Gracias', CW / 2, y); y += 78;
          x.font = 'italic 600 56px ' + SERIF; x.fillText('por tu visita', CW / 2, y); y += 50;
          linea(y); y += 80;
          parrafo(nombreSala(), '600 42px ' + SERIF, P.acento, CW - 220, 52); y += 30;
          parrafo('Esta sala es resultado de un diálogo colectivo. A cada una de las personas que la hicieron posible, nuestro más profundo agradecimiento.', '400 32px ' + SANS, P.suave, CW - 240, 44);
          y += 40; linea(y); y += 90;
          parrafo('La carta de despedida te espera en el mostrador.', 'italic 400 34px ' + SERIF, P.tinta, CW - 220, 46);
          y += 20;
          parrafo('Deja tu huella en el libro de visitas.', 'italic 600 32px ' + SERIF, P.acento, CW - 220, 44);
        } else {
          x.fillStyle = P.tinta; x.font = 'italic 600 70px ' + SERIF; x.fillText('Tu recorrido', CW / 2, y); y += 50;
          linea(y); y += 70;
          var L = secciones(), alto = Math.min(64, Math.max(44, 520 / Math.max(1, L.length)));
          x.textAlign = 'left';
          L.forEach(function (n, i) {
            x.fillStyle = P.acento; x.beginPath(); x.arc(170, y - 12, 22, 0, Math.PI * 2); x.fill();
            x.fillStyle = D ? '#0a1427' : '#f7eed6'; x.font = '700 24px ' + SANS; x.textAlign = 'center'; x.fillText(String(i + 1), 170, y - 3);
            x.textAlign = 'left'; x.fillStyle = P.tinta; x.font = '500 36px ' + SERIF; x.fillText(String(n), 214, y);
            y += alto;
          });
          x.textAlign = 'center'; y += 10; linea(y); y += 70;
          var tactil = !!S3D.ESTA_TACTIL;
          parrafo(tactil ? 'Desliza para caminar y toca las obras para conocerlas.' : 'Camina con W A S D o las flechas. Apunta a una obra y pulsa E o haz clic.', '400 30px ' + SANS, P.suave, CW - 240, 42);
          y += 26;
          parrafo('Al conocer todas las obras, la puerta principal se abre: podrás salir al exterior.', 'italic 600 34px ' + SERIF, P.acento, CW - 220, 46);
        }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      if (document.fonts && document.fonts.load) document.fonts.load('600 60px Fraunces').then(pintar).catch(function () {});
      return t;
    }
    function letreroTex(U, s1) {
      var CW = 1024, CH = 420, cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null;
      var s = Museo && Museo.sala, primera = secciones()[0] || '';
      function pintar() {
        var D = U.dig();
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = D ? '#0a1427' : '#4a2418'; x.fillRect(0, 0, CW, CH);
        x.fillStyle = D ? '#13305a' : '#6b1a1e'; U.rrect(x, 18, 18, CW - 36, CH - 36, 26); x.fill();
        x.strokeStyle = D ? '#38e6d4' : '#e3c06a'; x.lineWidth = 6; U.rrect(x, 34, 34, CW - 68, CH - 68, 18); x.stroke();
        x.textAlign = 'center'; x.fillStyle = D ? '#e9f1f8' : '#fff4dc';
        x.font = '700 92px ' + U.SERIF; x.fillText(TX.letrero, CW / 2 - s1 * 60, 190);
        var sub = TX.letreroSub || (primera ? 'Sección 1 · ' + primera : '');
        if (sub) { x.fillStyle = D ? '#d9b24c' : '#f0c56a'; x.font = '700 40px ' + U.SANS; x.fillText(sub.toUpperCase(), CW / 2 - s1 * 60, 290); }
        x.fillStyle = D ? '#38e6d4' : '#f0c56a';
        if (TX.flecha === 'frente') {         /* flecha hacia arriba: «sigue de frente» (la puerta está delante) */
          var fx = s1 > 0 ? CW - 130 : 130;
          x.beginPath(); x.moveTo(fx, 100); x.lineTo(fx + 72, 190); x.lineTo(fx + 26, 190); x.lineTo(fx + 26, 320); x.lineTo(fx - 26, 320); x.lineTo(fx - 26, 190); x.lineTo(fx - 72, 190); x.closePath(); x.fill();
        } else {                                /* la flecha, del lado de la sección 1 */
          var ax = s1 > 0 ? CW - 120 : 120, d = s1 > 0 ? 1 : -1;
          x.beginPath(); x.moveTo(ax + d * 62, 210); x.lineTo(ax - d * 20, 130); x.lineTo(ax - d * 20, 180); x.lineTo(ax - d * 70, 180); x.lineTo(ax - d * 70, 240); x.lineTo(ax - d * 20, 240); x.lineTo(ax - d * 20, 290); x.closePath(); x.fill();
        }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
    }
    /* las macetas: barro crema con franjas rojas y oro y rombos (los colores de la sala) */
    function barroPintado(U) {
      var cv = U.lienzo(512, 256), x = cv.getContext('2d');
      x.fillStyle = '#fbf3e0'; x.fillRect(0, 0, 512, 256);
      x.fillStyle = '#8f1d1d'; x.fillRect(0, 0, 512, 24); x.fillRect(0, 232, 512, 24);
      x.fillStyle = '#e2b04a'; x.fillRect(0, 30, 512, 8); x.fillRect(0, 218, 512, 8);
      for (var i = 0; i < 8; i++) {
        var cx = 32 + i * 64, cy = 128;
        x.fillStyle = i % 2 ? '#826399' : '#8f1d1d';
        x.beginPath(); x.moveTo(cx, cy - 46); x.lineTo(cx + 26, cy); x.lineTo(cx, cy + 46); x.lineTo(cx - 26, cy); x.closePath(); x.fill();
        x.fillStyle = '#e2b04a'; x.beginPath(); x.arc(cx, cy, 8, 0, Math.PI * 2); x.fill();
      }
      var t = U.texDe(cv); t.wrapS = THREE.RepeatWrapping; return t;
    }
    function alfombraTex(U) {
      var cv = U.lienzo(256, 1024), x = cv.getContext('2d'), t = null;
      var mota = []; for (var i = 0; i < 2200; i++) mota.push([Math.random() * 256, Math.random() * 1024, Math.random() * 0.07]);
      function pintar() {
        var D = U.dig();
        var fondo = D ? ['#0a1a33', '#13305a'] : ['#6b1a1e', '#8f1d1d'], oro = D ? '#d9b24c' : '#e2b04a', oro2 = D ? '#38e6d4' : '#e9cf8e';
        var azul = D ? '#38e6d4' : '#c99434', blanco = D ? '#0d1526' : '#f3ead6', lila = D ? '#5d7a9c' : '#826399';
        x.setTransform(1, 0, 0, 1, 0, 0);
        var g = x.createLinearGradient(0, 0, 256, 0); g.addColorStop(0, fondo[0]); g.addColorStop(0.5, fondo[1]); g.addColorStop(1, fondo[0]);
        x.fillStyle = g; x.fillRect(0, 0, 256, 1024);
        mota.forEach(function (m) { x.fillStyle = 'rgba(0,0,0,' + m[2] + ')'; x.fillRect(m[0], m[1], 2, 2); });
        /* filos dorados y una franja de talavera (blanco y azul) a cada lado */
        x.fillStyle = oro; x.fillRect(8, 0, 6, 1024); x.fillRect(242, 0, 6, 1024);
        [[18, 22], [216, 22]].forEach(function (f) {
          x.fillStyle = blanco; x.fillRect(f[0], 0, f[1], 1024);
          for (var y = 0; y < 1024; y += 22) {
            x.fillStyle = azul; x.beginPath(); x.moveTo(f[0] + 11, y + 2); x.lineTo(f[0] + 20, y + 11); x.lineTo(f[0] + 11, y + 20); x.lineTo(f[0] + 2, y + 11); x.closePath(); x.fill();
            x.fillStyle = oro2; x.fillRect(f[0] + 9, y + 9, 4, 4);
          }
        });
        x.fillStyle = oro; x.fillRect(42, 0, 3, 1024); x.fillRect(211, 0, 3, 1024);
        /* al centro: rombos escalonados lila y oro, como en un sarape */
        for (var yy = 64; yy < 1024; yy += 128) {
          x.fillStyle = oro2; x.beginPath(); x.moveTo(128, yy - 46); x.lineTo(176, yy); x.lineTo(128, yy + 46); x.lineTo(80, yy); x.closePath(); x.fill();
          x.fillStyle = fondo[1]; x.beginPath(); x.moveTo(128, yy - 34); x.lineTo(164, yy); x.lineTo(128, yy + 34); x.lineTo(92, yy); x.closePath(); x.fill();
          x.fillStyle = lila; x.beginPath(); x.moveTo(128, yy - 20); x.lineTo(148, yy); x.lineTo(128, yy + 20); x.lineTo(108, yy); x.closePath(); x.fill();
          x.fillStyle = oro; x.fillRect(125, yy - 3, 6, 6);
        }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); t.wrapT = THREE.RepeatWrapping; U.repintar(pintar); return t;
    }
    function tapeteTex(U) {
      var CW = 1024, CH = 512, cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null;
      function pintar() {
        var D = U.dig();
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = D ? '#0a1a33' : '#6b1a1e'; x.fillRect(0, 0, CW, CH);
        x.strokeStyle = D ? '#38e6d4' : '#e2b04a'; x.lineWidth = 14; x.strokeRect(30, 30, CW - 60, CH - 60);
        x.lineWidth = 4; x.strokeRect(58, 58, CW - 116, CH - 116);
        x.textAlign = 'center'; x.fillStyle = D ? '#e9f1f8' : '#f3e2b8';
        x.font = 'italic 700 104px ' + U.SERIF; x.fillText(TX.tapete[0], CW / 2, 230);
        x.font = 'italic 700 74px ' + U.SERIF; x.fillText(TX.tapete[1], CW / 2, 340);
        x.fillStyle = D ? '#d9b24c' : '#e2b04a'; x.font = '700 28px ' + U.MONO; x.fillText('A R C H I V O   F O C I N E', CW / 2, 420);
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar); return t;
    }

    /* ---------- piezas ---------- */
    function caballete(U, L, x, z, ry, M) {
      var mad = '#5b1b24', osc = '#422721', laton = '#dba847', m = U.mat4(x, 0, z, ry);
      [-1, 1].forEach(function (s) {
        L.add(new THREE.BoxGeometry(0.06 * M, 1.95 * M, 0.06 * M), U.mat4(s * 0.38 * M, 0.95 * M, 0.06 * M, 0, 1, 1, 1, -0.1, s * 0.06), mad, m);   /* patas delanteras */
      });
      L.add(new THREE.BoxGeometry(0.06 * M, 1.85 * M, 0.06 * M), U.mat4(0, 0.9 * M, -0.42 * M, 0, 1, 1, 1, 0.26), mad, m);                          /* pata de atrás */
      L.add(new THREE.BoxGeometry(0.98 * M, 0.06 * M, 0.12 * M), U.mat4(0, 0.5 * M, 0.11 * M, 0, 1, 1, 1, -0.1), osc, m);                           /* repisa */
      L.add(new THREE.BoxGeometry(0.98 * M, 0.02 * M, 0.04 * M), U.mat4(0, 0.54 * M, 0.17 * M, 0, 1, 1, 1, -0.1), laton, m);
      L.add(new THREE.BoxGeometry(0.2 * M, 0.06 * M, 0.06 * M), U.mat4(0, 1.92 * M, -0.02 * M), osc, m);                                          /* tope de arriba */
      L.add(new THREE.BoxGeometry(0.98 * M, 1.36 * M, 0.04 * M), U.mat4(0, 1.22 * M, 0.06 * M, 0, 1, 1, 1, -0.1), osc, m);                         /* tablero */
      return m;
    }
    function letreroPie(U, L, x, z, M) {
      var cantera = '#ddd2be', hierro = '#2a2a2a', laton = '#dba847';
      L.add(new THREE.BoxGeometry(0.62 * M, 0.14 * M, 0.34 * M), U.mat4(x, 0.07 * M, z), cantera);         /* base de cantera */
      L.add(new THREE.BoxGeometry(0.66 * M, 0.03 * M, 0.38 * M), U.mat4(x, 0.155 * M, z), '#e2d2b0');
      [-1, 1].forEach(function (s) {
        L.add(new THREE.BoxGeometry(0.035 * M, 1.3 * M, 0.035 * M), U.mat4(x + s * 0.24 * M, 0.82 * M, z), hierro);   /* las dos barras */
        L.add(new THREE.SphereGeometry(0.035 * M, 10, 8), U.mat4(x + s * 0.24 * M, 1.5 * M, z), laton);
      });
      L.add(new THREE.BoxGeometry(0.94 * M, 0.4 * M, 0.035 * M), U.mat4(x, 1.22 * M, z), '#4a2418');      /* el tablero */
      L.add(new THREE.BoxGeometry(0.5 * M, 0.025 * M, 0.025 * M), U.mat4(x, 0.62 * M, z), hierro);        /* travesaño */
    }
    function pedestal(U, L, x, z, M) {
      var cantera = '#ddd2be', filo = '#cfc2a8';
      L.add(new THREE.BoxGeometry(0.7 * M, 0.08 * M, 0.7 * M), U.mat4(x, 0.04 * M, z), filo);
      L.add(new THREE.BoxGeometry(0.56 * M, 0.38 * M, 0.56 * M), U.mat4(x, 0.27 * M, z), cantera);
      L.add(new THREE.BoxGeometry(0.66 * M, 0.06 * M, 0.66 * M), U.mat4(x, 0.49 * M, z), filo);
      return 0.52 * M;                                                                                    /* altura donde va la maceta */
    }

    /* las fotos de la sala (no las placas): para las columnas de anuncios */
    function fotosSala() {
      var s = Museo && Museo.sala;
      return ((s && s.elementos) || []).filter(function (el) { return el && el.tipo === 'imagen' && !el.esPlaca && !el.reservada && el.url && !/^data:/.test(el.url); });   /* dic. 2026: sin fotos resguardadas en el adorno */
    }
    /* la columna de anuncios (como las de las plazas de antes): 4 fotos con su título alrededor */
    function columnaTex(U, fotos, lema) {
      var CW = 2048, CH = 1024, cv = U.lienzo(CW, CH), x = cv.getContext('2d'), t = null, ims = [];
      function pintar() {
        var D = U.dig();
        var P = D ? { fondo: '#0f1d36', banda: '#06101f', oro: '#d9b24c', tinta: '#e9f1f8', suave: '#9fb3c8', papel: '#13305a' }
                  : { fondo: '#6b1a1e', banda: '#2e140e', oro: '#e2b04a', tinta: '#fff4dc', suave: '#f0d9a8', papel: '#f3e5c3' };
        x.setTransform(1, 0, 0, 1, 0, 0);
        x.fillStyle = P.fondo; x.fillRect(0, 0, CW, CH);
        x.fillStyle = P.banda; x.fillRect(0, 0, CW, 120); x.fillRect(0, CH - 110, CW, 110);
        x.fillStyle = P.oro; x.fillRect(0, 118, CW, 6); x.fillRect(0, CH - 114, CW, 6);
        x.textAlign = 'center'; x.textBaseline = 'alphabetic';
        for (var k = 0; k < 4; k++) {
          var cx = k * 512 + 256;
          x.fillStyle = P.oro; x.font = '700 30px ' + U.MONO; x.fillText('A R C H I V O   F O C I N E', cx, 76);
          x.fillStyle = P.suave; x.font = 'italic 600 40px ' + U.SERIF; x.fillText(lema, cx, CH - 44);
          /* el cartel: marco dorado, la foto y su título */
          var fx = k * 512 + 46, fy = 168, fw = 420, fh = 620;
          x.fillStyle = P.papel; x.fillRect(fx, fy, fw, fh);
          x.strokeStyle = P.oro; x.lineWidth = 8; x.strokeRect(fx + 4, fy + 4, fw - 8, fh - 8);
          var f = fotos.length ? fotos[k % fotos.length] : null, im = ims[k % Math.max(1, fotos.length)];
          var px = fx + 30, py = fy + 30, pw = fw - 60, ph = 430;
          if (im && im.width) {
            var r = Math.max(pw / im.width, ph / im.height), sw = pw / r, sh = ph / r;
            x.drawImage(im, (im.width - sw) / 2, (im.height - sh) / 2, sw, sh, px, py, pw, ph);
          } else { x.fillStyle = D ? '#0a1427' : '#e2cd9d'; x.fillRect(px, py, pw, ph); }
          x.fillStyle = D ? '#e9f1f8' : '#3a2614'; x.font = '600 30px ' + U.SERIF;
          var ln = U.envolver(x, (f && f.titulo) || 'Participación histórica de las mujeres', pw - 10).slice(0, 2);
          ln.forEach(function (l, i) { x.fillText(l, fx + fw / 2, py + ph + 56 + i * 38); });
          if (f && f.anio) { x.fillStyle = D ? '#38e6d4' : '#8f1d1d'; x.font = '700 22px ' + U.SANS; x.fillText(String(f.anio).toUpperCase(), fx + fw / 2, py + ph + 56 + ln.length * 38 + 4); }
        }
        if (t) t.needsUpdate = true;
      }
      pintar(); t = U.texDe(cv); U.repintar(pintar);
      fotos.slice(0, 4).forEach(function (f, i) { U.imagen(f.url, function (im) { ims[i] = im; pintar(); }); });
      return t;
    }
    function columna(U, L, G, x, z, M, tex, nombre) {
      var R = 0.21 * M, H = 1.55 * M, cantera = '#ddd2be', oro = '#dba847', hierro = '#2a2a2a';   /* de tamaño de persona: no tapa la recepción */
      L.add(new THREE.CylinderGeometry(R + 0.1 * M, R + 0.14 * M, 0.16 * M, 24), U.mat4(x, 0.08 * M, z), cantera);      /* basa de cantera */
      L.add(new THREE.CylinderGeometry(R, R, H, 24), U.mat4(x, 0.16 * M + H / 2, z), hierro);                           /* el fuste */
      L.add(new THREE.CylinderGeometry(R + 0.06 * M, R + 0.06 * M, 0.06 * M, 24), U.mat4(x, 0.16 * M + H, z), oro);
      L.add(new THREE.CylinderGeometry(R + 0.12 * M, R + 0.03 * M, 0.12 * M, 24), U.mat4(x, 0.25 * M + H, z), '#4a2418');
      L.add(new THREE.SphereGeometry(R + 0.05 * M, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), U.mat4(x, 0.31 * M + H, z), '#6b1a1e');   /* el domito */
      L.add(new THREE.SphereGeometry(0.06 * M, 10, 8), U.mat4(x, 0.31 * M + H + R + 0.08 * M, z), oro);
      /* la franja de carteles: 4 carteles alrededor, cada uno del doble de alto que de ancho (sin estirar las fotos) */
      var hC = Math.PI * (R + 0.012 * M) / 2 * 2;
      var cart = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.012 * M, R + 0.012 * M, hC, 32, 1, true), new THREE.MeshLambertMaterial({ map: tex }));
      cart.position.set(x, 0.16 * M + H - hC / 2 - 0.08 * M, z); cart.name = nombre; G.add(cart);
    }
    function rebozoTex(U) {
      var cv = U.lienzo(512, 512), x = cv.getContext('2d');
      x.fillStyle = '#4a2418'; x.fillRect(0, 0, 512, 512);
      for (var y = 0; y < 512; y += 16) for (var i = 0; i < 512; i += 16) {          /* el jaspe "de bolita" */
        x.fillStyle = (i / 16 + y / 16) % 2 ? '#fbf3e0' : '#8f1d1d';
        x.beginPath(); x.ellipse(i + 8, y + 8, 4.5, 3, 0, 0, Math.PI * 2); x.fill();
      }
      x.fillStyle = 'rgba(201,147,47,.55)'; for (var b = 40; b < 512; b += 120) x.fillRect(0, b, 512, 6);
      return U.texDe(cv);
    }
    function placaTex(U, titulo, sub) {
      var cv = U.lienzo(512, 160), x = cv.getContext('2d');
      var g = x.createLinearGradient(0, 0, 0, 160); g.addColorStop(0, '#e9cf8e'); g.addColorStop(1, '#a9762f');
      x.fillStyle = g; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#5a3c17'; x.lineWidth = 6; x.strokeRect(8, 8, 496, 144);
      x.textAlign = 'center'; x.fillStyle = '#2b1a08'; x.font = '700 40px ' + U.SERIF; x.fillText(titulo, 256, 72);
      x.font = 'italic 400 24px ' + U.SERIF; x.fillStyle = '#4a3112'; x.fillText(sub, 256, 116);
      return U.texDe(cv);
    }
    function libroTex(U) {
      var cv = U.lienzo(512, 640), x = cv.getContext('2d');
      x.fillStyle = '#f5ecd6'; x.fillRect(0, 0, 512, 640);
      x.textAlign = 'center'; x.fillStyle = '#6b4a1a'; x.font = 'italic 600 46px ' + U.SERIF; x.fillText('Libro de visitas', 256, 80);
      x.fillStyle = '#8a5f22'; x.fillRect(156, 100, 200, 3);
      x.strokeStyle = 'rgba(138,95,34,.25)'; x.lineWidth = 2;
      for (var l = 0; l < 11; l++) { var yy = 160 + l * 42; x.beginPath(); x.moveTo(40, yy); x.lineTo(472, yy); x.stroke(); }
      x.strokeStyle = 'rgba(30,40,100,.7)'; x.lineWidth = 3;
      for (var k = 0; k < 9; k++) {
        var y0 = 154 + k * 42, w = 160 + Math.random() * 230; x.beginPath(); x.moveTo(50, y0);
        for (var s = 0; s < w; s += 7) x.lineTo(50 + s, y0 + Math.sin(s * 0.35 + k * 2) * 6 + (Math.random() - 0.5) * 3);
        x.stroke();
      }
      return U.texDe(cv);
    }
    function vitrinaRebozo(U, L, Lo, G, x, z, ry, M) {
      var cantera = '#422721', filo = '#5b1b24', oro = '#dba847', m = U.mat4(x, 0, z, ry);
      L.add(new THREE.BoxGeometry(0.86 * M, 0.08 * M, 0.66 * M), U.mat4(0, 0.04 * M, 0), filo, m);
      L.add(new THREE.BoxGeometry(0.74 * M, 0.82 * M, 0.54 * M), U.mat4(0, 0.49 * M, 0), cantera, m);   /* pedestal */
      L.add(new THREE.BoxGeometry(0.84 * M, 0.06 * M, 0.64 * M), U.mat4(0, 0.93 * M, 0), filo, m);
      L.add(new THREE.BoxGeometry(0.66 * M, 0.06 * M, 0.46 * M), U.mat4(0, 0.99 * M, 0), '#5b1b24', m);  /* cojín de terciopelo */
      /* el marco de latón de la urna */
      var w = 0.74 * M, h = 0.52 * M, d = 0.54 * M, y0 = 0.96 * M;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { Lo.add(new THREE.BoxGeometry(0.025 * M, h, 0.025 * M), U.mat4(q[0] * w / 2, y0 + h / 2, q[1] * d / 2), oro, m); });
      [y0 + h].forEach(function (yy) {
        Lo.add(new THREE.BoxGeometry(w, 0.025 * M, 0.025 * M), U.mat4(0, yy, -d / 2), oro, m); Lo.add(new THREE.BoxGeometry(w, 0.025 * M, 0.025 * M), U.mat4(0, yy, d / 2), oro, m);
        Lo.add(new THREE.BoxGeometry(0.025 * M, 0.025 * M, d), U.mat4(-w / 2, yy, 0), oro, m); Lo.add(new THREE.BoxGeometry(0.025 * M, 0.025 * M, d), U.mat4(w / 2, yy, 0), oro, m);
      });
      if (TX.vitrina === 'libro') {
        /* el libro de visitas abierto: pastas de piel vino, dos páginas escritas, tintero y pluma */
        Lo.add(new THREE.BoxGeometry(0.56 * M, 0.025 * M, 0.38 * M), U.mat4(0, 1.035 * M, 0), '#6b1a1e', m);
        var tL = libroTex(U);
        [-1, 1].forEach(function (sd) {
          var pg = new THREE.Mesh(new THREE.BoxGeometry(0.26 * M, 0.014 * M, 0.34 * M), new THREE.MeshLambertMaterial({ map: tL }));
          pg.matrixAutoUpdate = false; pg.matrix.copy(m.clone().multiply(U.mat4(sd * 0.135 * M, 1.06 * M, 0, 0, 1, 1, 1, 0, -sd * 0.1)));
          pg.name = 'nocol-vestibulo-libro'; G.add(pg);
        });
        Lo.add(new THREE.CylinderGeometry(0.03 * M, 0.036 * M, 0.05 * M, 14), U.mat4(0.31 * M, 1.05 * M, 0.12 * M), '#4a2418', m);
        Lo.add(new THREE.CylinderGeometry(0.004 * M, 0.004 * M, 0.2 * M, 6), U.mat4(0.29 * M, 1.15 * M, 0.1 * M, 0, 1, 1, 1, 0.25, 0.35), '#2b1d12', m);
      } else {
        /* el rebozo doblado, con sus barbas */
        var reb = new THREE.Mesh(new THREE.BoxGeometry(0.5 * M, 0.07 * M, 0.3 * M), new THREE.MeshLambertMaterial({ map: rebozoTex(U) }));
        reb.matrixAutoUpdate = false; reb.matrix.copy(m.clone().multiply(U.mat4(0, 1.06 * M, 0, 0.12))); reb.name = 'nocol-vestibulo-rebozo'; G.add(reb);
        for (var k = 0; k < 12; k++) Lo.add(new THREE.BoxGeometry(0.012 * M, 0.012 * M, 0.08 * M), U.mat4(-0.22 * M + k * 0.04 * M, 1.04 * M, 0.19 * M, 0.12), '#d8d2c4', m);
      }
      var vidrio = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: 0xdfeef5, transparent: true, opacity: 0.16, depthWrite: false }));
      vidrio.matrixAutoUpdate = false; vidrio.matrix.copy(m.clone().multiply(U.mat4(0, y0 + h / 2, 0))); vidrio.name = 'nocol-vestibulo-vidrio'; vidrio.renderOrder = 3; G.add(vidrio);
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(0.5 * M, 0.156 * M), new THREE.MeshBasicMaterial({ map: TX.vitrina === 'libro' ? placaTex(U, 'Libro de visitas', 'deja tu huella en esta sala') : placaTex(U, 'El rebozo', 'abrigo, cuna y orgullo de las mujeres del valle') }));
      pl.matrixAutoUpdate = false; pl.matrix.copy(m.clone().multiply(U.mat4(0, 0.62 * M, 0.271 * M))); pl.name = 'nocol-vestibulo-placa'; G.add(pl);
    }

    /* ---------- armar todo ---------- */
    function armar(modeloEl, escena) {
      var d = conf(); if (!d) return;
      var U = S3D.Despedida && S3D.Despedida.util; if (!U) { hecho = true; return; }
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      F = marco(d);
      var M = F.M, q = lugares(F), V3 = U.V3;
      /* el piso y el techo del vestíbulo, medidos en el modelo */
      var mallas = []; o3.traverse(function (o) { if (o.isMesh) mallas.push(o); });
      var rc = new THREE.Raycaster(), cen = aMundo(F, 0, F.D * 0.55);
      rc.set(V3(cen.x, 40, cen.z), V3(0, -1, 0)); rc.far = 80;
      var y0 = null; rc.intersectObjects(mallas, false).forEach(function (h) { if (h.point.y < 3 && (y0 == null || h.point.y > y0)) y0 = h.point.y; });
      if (y0 == null) y0 = 0.23;
      function techoEn(x, z) {
        var p = aMundo(F, x, z); rc.set(V3(p.x, y0 + 0.5, p.z), V3(0, 1, 0)); rc.far = 30;
        var h = rc.intersectObjects(mallas, false); return h.length ? h[0].point.y : y0 + 6;
      }

      raiz = document.createElement('a-entity');
      raiz.id = 'vestibulo-galeria' + (TIPO === 'cierre' ? '-cierre' : '');
      raiz.setAttribute('colisionable', 'excluir: nocol, sincol');
      raiz.__vestTick = tick;
      raiz.setAttribute('vestibulo-vive', '');
      escena.appendChild(raiz);
      /* el grupo vive en el marco de la galería: todo se arma en (x a lo largo, y, z hacia la puerta) */
      var G = new THREE.Group(); G.name = 'vestibulo';
      G.matrixAutoUpdate = false;
      G.matrix.makeBasis(V3(F.tx, 0, F.tz), V3(0, 1, 0), V3(F.fx, 0, F.fz)).setPosition(F.ax, y0, F.az);
      var matV = new THREE.MeshLambertMaterial({ vertexColors: true }); U.tinte('muebles', matV);
      var solido = new U.Lote(), suave = new U.Lote();

      /* noviembre 2026: sin papel picado en el techo ni camino de alfombra en el paso (la sala 3 los quitó).
         ni la vitrina junto al mostrador (rebozo en la entrada, libro de visitas en el cierre).
         Para volver a ponerlos: SIN_PAPEL / SIN_CAMINO / SIN_VITRINA = false. */
      var SIN_PAPEL = true, SIN_CAMINO = true, SIN_VITRINA = true;
      /* 1) ALFOMBRA color vino (filos dorados y franja de talavera) de la puerta al tapete de la recepción */
      var largo = q.zPuerta - q.zMost, anchoA = q.anchoA;
      var tA = alfombraTex(U); tA.repeat.set(1, Math.max(1, Math.round(largo / (anchoA * 2))));
      var alf = new THREE.Mesh(new THREE.PlaneGeometry(anchoA, largo), new THREE.MeshLambertMaterial({ map: tA, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      alf.rotation.x = -Math.PI / 2; alf.position.set(0, 0.04, (q.zPuerta + q.zMost) / 2); alf.name = 'nocol-vestibulo-alfombra';
      /* noviembre 2026: las recepciones van sin alfombra (alf no se agrega) */          /* sin puerta, la alfombra larga no lleva a ningún lado: solo queda el camino del paso */
      var tap = new THREE.Mesh(new THREE.PlaneGeometry(anchoA * 0.9, anchoA * 0.45), new THREE.MeshLambertMaterial({ map: tapeteTex(U), polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 }));
      tap.rotation.set(-Math.PI / 2, 0, Math.PI); tap.position.set(0, 0.05, q.zPuerta - anchoA * 0.4); tap.name = 'nocol-vestibulo-tapete';   /* ni tapete */

      /* 2) POSTES DORADOS Y CORDÓN DE TERCIOPELO a los lados de la alfombra */
      var cuerda = new U.Lote();
      if (!q.sinPuerta) [-1, 1].forEach(function (s) {
        var xx = s * q.xPoste;
        q.zPostes.forEach(function (zp) { U.poste(solido, xx, 0, zp, M); });
        for (var i = 0; i < q.zPostes.length - 1; i++) {
          var a = V3(xx, 0.86 * M, q.zPostes[i]), b = V3(xx, 0.86 * M, q.zPostes[i + 1]), mid = a.clone().lerp(b, 0.5); mid.y -= 0.16 * M;
          cuerda.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(a, mid, b), 18, 0.024 * M, 6, false), new THREE.Matrix4(), '#6b1a1e');
        }
      });
      if (!q.sinPuerta) G.add(cuerda.malla(matV, 'nocol-vestibulo-cordon'));

      /* 3) CABALLETES con los carteles de la sala, mirando a la alfombra */
      q.cab.forEach(function (c) {
        var ry = Math.atan2(q.mira.x - c.x, q.mira.z - c.z);             /* de frente a la recepción (a quien está en el mostrador) */
        var m = caballete(U, solido, c.x, c.z, ry, M);
        var p = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * M, 1.25 * M), new THREE.MeshLambertMaterial({ map: cartel(U, c.tipo) }));
        p.matrixAutoUpdate = false; p.matrix.copy(m.clone().multiply(U.mat4(0, 1.22 * M, 0.085 * M, 0, 1, 1, 1, -0.1)));
        p.name = 'nocol-vestibulo-cartel-' + c.tipo; G.add(p);
      });

      /* 4) LETRERO DE PIE «Comienza aquí», del lado de la sección 1 */
      letreroPie(U, solido, q.letrero.x, q.letrero.z, M);
      [1, -1].forEach(function (cara) {
        var lt = new THREE.Mesh(new THREE.PlaneGeometry(0.9 * M, 0.37 * M), new THREE.MeshBasicMaterial({ map: letreroTex(U, cara > 0 ? F.s1 : -F.s1) }));
        lt.position.set(q.letrero.x, 1.22 * M, q.letrero.z + cara * 0.02 * M); if (cara < 0) lt.rotation.y = Math.PI;
        lt.name = 'nocol-vestibulo-letrero'; G.add(lt);
      });

      /* 5) MARQUESINA colgante de focos, sobre la alfombra (por los dos lados) */
      var zM = q.zMarq, yTecho = techoEn(0, zM), wM = Math.min(4.4, 2.2 * M), hM = wM * 300 / 1024;
      var yM = Math.min((yTecho - y0) - 0.5 - hM, Math.max(2.35 * M, 4.4));   /* (en el marco: 0 = el piso) */
      var marqs = [];
      if (yM > 1.9 * M) {
        var mqA = U.marquesina(TX.mqA, 'MUSEO DIGITAL DE LA MEMORIA AUDIOVISUAL · SALA ' + ((Museo.sala && Museo.sala.id) || '')),
            mqB = U.marquesina(TX.mqB, TX.mqBsub);
        (q.sinPuerta ? [[mqB, 1], [mqA, -1]] : [[mqA, 1], [mqB, -1]]).forEach(function (par) {
          var pl = new THREE.Mesh(new THREE.PlaneGeometry(wM, hM), new THREE.MeshBasicMaterial({ map: par[0].tex }));
          pl.position.set(0, yM + hM / 2, zM + par[1] * 0.04); if (par[1] < 0) pl.rotation.y = Math.PI;
          pl.name = 'nocol-vestibulo-marquesina'; G.add(pl); marqs.push({ mq: par[0], obj: pl });
        });
        suave.add(new THREE.BoxGeometry(wM + 0.1, hM + 0.1, 0.06), U.mat4(0, yM + hM / 2, zM), '#2e140e');
        [-1, 1].forEach(function (s) {            /* las cadenas al techo */
          var hC = Math.max(0.1, (yTecho - y0) - (yM + hM));
          suave.add(new THREE.CylinderGeometry(0.015 * M, 0.015 * M, hC, 6), U.mat4(s * wM * 0.42, yM + hM + hC / 2, zM), '#2a2a2a');
        });
      }

      /* 6) MACETAS DE CEMPASÚCHIL sobre pedestales de cantera, a los lados de la puerta */
      var potes = new U.Lote();
      q.macetas.forEach(function (m) { var hP = pedestal(U, solido, m[0], m[1], M); U.maceta(solido, potes, m[0], hP, m[1], M); });
      var tTal = barroPintado(U); tTal.repeat.set(2, 1);      /* barro pintado en lila, rojo, oro y crema (sin azul) */
      G.add(potes.malla(new THREE.MeshLambertMaterial({ map: tTal, side: THREE.DoubleSide }), 'vestibulo-macetas'));

      /* 7) MANCHAS DE LUZ en el piso (frente al mostrador y en la entrada) */
      var matL = new THREE.MeshBasicMaterial({ map: U.texLuz(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.85 });
      U.tinte('luces', matL);
      (q.sinPuerta ? [[0, q.zMost + 0.9, 2.4 * M]] : [[0, q.zMost + 0.9, 2.4 * M], [0, q.zPuerta - 1.4 * M, 2.2 * M]]).forEach(function (p) {
        var l = new THREE.Mesh(new THREE.PlaneGeometry(p[2], p[2]), matL); l.rotation.x = -Math.PI / 2; l.position.set(p[0], 0.06, p[1]); l.name = 'nocol-vestibulo-luz'; G.add(l);
      });

      /* 7b) EL PASO DE LA GALERÍA (si lo hay): libre para caminar, con su camino de alfombra de lado a lado */
      if (q.paso) {
        var zc = (q.paso.desde + q.paso.hasta) / 2, anchoC = Math.min(1.1 * M, (q.paso.hasta - q.paso.desde) - 1.2);
        var lx = medio(F, zc) - 0.4, tC = alfombraTex(U); tC.repeat.set(1, Math.max(1, Math.round(2 * lx / (anchoC * 2))));
        var camino = new THREE.Mesh(new THREE.PlaneGeometry(anchoC, 2 * lx), new THREE.MeshLambertMaterial({ map: tC, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
        camino.rotation.set(-Math.PI / 2, 0, Math.PI / 2); camino.position.set(0, 0.045, zc); camino.name = 'nocol-vestibulo-camino'; if (!SIN_CAMINO) G.add(camino);
      }

      /* 8) COLUMNAS DE ANUNCIOS: QUITADAS (ya no van en la entrada ni en el cierre).
         Para volver a ponerlas, cambia COLUMNAS_ANUNCIOS a true (arriba de este archivo). */
      if (COLUMNAS_ANUNCIOS) {
        var fts = fotosSala();
        q.columnas.forEach(function (c, i) {
          var mias = fts.length > 4 ? fts.slice(i * 4, i * 4 + 4) : fts;
          if (!mias.length) mias = fts;
          columna(U, solido, G, c[0], c[1], M, columnaTex(U, mias, TX.lemas[i ? 1 : 0]), 'nocol-vestibulo-columna');
        });
      }

      /* 9) VITRINA (el rebozo en la entrada, el libro de visitas en el cierre) junto a la punta del mostrador */
      var ryV = Math.atan2(0 - q.vitrina.x, (q.PROF + 2.0) - q.vitrina.z);
      if (!SIN_VITRINA) vitrinaRebozo(U, solido, suave, G, q.vitrina.x, q.vitrina.z, ryV, M);   /* noviembre 2026: quitada */

      /* 10) PAPEL PICADO en el techo (con los colores del museo: lila, rojo, oro, lila claro, terracota y crema), se mece con el aire */
      var colores = [0x826399, 0x8f1d1d, 0xe2b04a, 0xb39bc0, 0xa8432a, 0xfbf3e0], banderas = [], hilos = [];
      function guirnalda(a, b, comba) {
        var n = Math.max(4, Math.round(a.distanceTo(b) / (0.26 * M))), pts = [];
        for (var i = 0; i <= 24; i++) { var tt = i / 24, p = a.clone().lerp(b, tt); p.y -= Math.sin(tt * Math.PI) * comba; pts.push(p); }
        hilos.push(pts);
        for (var j = 1; j < n; j++) { var t2 = j / n, qq = a.clone().lerp(b, t2); qq.y -= Math.sin(t2 * Math.PI) * comba; banderas.push({ p: qq, dir: Math.atan2(b.x - a.x, b.z - a.z), fase: Math.random() * 6.28 }); }
      }
      var yG = function (x, z) { return Math.min((techoEn(x, z) - y0) - 0.2, 5.85); };   /* pegado al techo */
      [-1, 1].forEach(function (sg) {
        var xx = sg * q.papel.x;
        guirnalda(V3(xx, yG(xx, q.papel.z0), q.papel.z0), V3(xx, yG(xx, q.papel.z1), q.papel.z1), 0.16 * M);
      });
      var xs = Math.min(6, medio(F, q.papel.z1) - 1.0);
      guirnalda(V3(-xs, yG(-xs, q.papel.z1), q.papel.z1), V3(xs, yG(xs, q.papel.z1), q.papel.z1), 0.14 * M);
      if (q.paso) {                    /* sobre el paso, de lado a lado (arriba: no estorba) */
        [q.paso.desde + 0.5, q.paso.hasta - 0.5].forEach(function (zg) {
          var xg = medio(F, zg) - 0.6;
          guirnalda(V3(-xg, yG(-xg, zg), zg), V3(xg, yG(xg, zg), zg), 0.18 * M);
        });
      }

      var papelInst = null, hilosL = null;
      if (banderas.length && !SIN_PAPEL) {
        var gB = new THREE.PlaneGeometry(0.17 * M, 0.21 * M); gB.translate(0, -0.105 * M, 0);   /* banderitas del tamaño de las de la galería */
        var matB = new THREE.MeshLambertMaterial({ map: U.texPapel(), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide });
        papelInst = new THREE.InstancedMesh(gB, matB, banderas.length); papelInst.name = 'nocol-vestibulo-papel-picado';
        var cc = new THREE.Color();
        banderas.forEach(function (f, i) { papelInst.setMatrixAt(i, U.mat4(f.p.x, f.p.y, f.p.z, f.dir + Math.PI / 2)); papelInst.setColorAt(i, cc.setHex(colores[i % colores.length])); });
        papelInst.instanceMatrix.needsUpdate = true; if (papelInst.instanceColor) papelInst.instanceColor.needsUpdate = true;
        papelInst.frustumCulled = false; G.add(papelInst);
        var lpos = []; hilos.forEach(function (pts) { for (var i = 0; i < pts.length - 1; i++) lpos.push(pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z); });
        var gL = new THREE.BufferGeometry(); gL.setAttribute('position', new THREE.Float32BufferAttribute(lpos, 3));
        var matHilo = new THREE.LineBasicMaterial({ color: 0xf3e6c8 }); U.tinte('hilo', matHilo);
        hilosL = new THREE.LineSegments(gL, matHilo); hilosL.name = 'nocol-vestibulo-hilos'; G.add(hilosL);
      }

      G.add(solido.malla(matV, 'vestibulo-muebles'));
      G.add(suave.malla(matV, 'nocol-vestibulo-marcos'));
      raiz.setObject3D('mesh', G);
      G.updateMatrixWorld(true);
      /* "Quitar adornos": se van la marquesina, el tapete y las luces del piso */
      marqs.forEach(function (o) { U.adorno(o.obj); });
      G.children.forEach(function (o) { if (/tapete|luz/.test(o.name)) U.adorno(o); });
      if (papelInst) { U.adorno(papelInst); U.adorno(hilosL); }
      vivos = marqs.slice();
      if (papelInst) vivos.push({ papel: papelInst, b: banderas, obj: papelInst });
      U.aplicarModo();
      hecho = true;
    }

    /* ---------- vida: los focos de la marquesina corren solo si estás cerca ---------- */
    var P = new THREE.Vector3();
    function tick(t) {
      if (!hecho || !F || !vivos.length) return;
      if (t - ultT < 120) return; ultT = t;
      var tocaMq = t - (tick.mq || 0) > 380; if (tocaMq) tick.mq = t;
      var j = document.getElementById('player'); if (!j) return;
      j.object3D.getWorldPosition(P);
      var dx = P.x - F.ax, dz = P.z - F.az, z = dx * F.fx + dz * F.fz, x = dx * F.tx + dz * F.tz;
      var dentro = z > -0.5 && z < F.D + 0.5 && Math.abs(x) < medio(F, z) + 0.5;
      if (!dentro || (S3D.Despedida && S3D.Despedida.util && S3D.Despedida.util.quieto())) return;
      var EV = S3D.EnVista;
      var U = S3D.Despedida.util, sg = t / 1000;
      vivos.forEach(function (v) {
        if (v.mq) { if (tocaMq && (!EV || EV.objeto(v.obj))) v.mq.avanzar(); return; }
        if (v.papel && v.papel.visible) {                       /* el papel picado se mece con el aire */
          v.b.forEach(function (f, i) { v.papel.setMatrixAt(i, U.mat4(f.p.x, f.p.y, f.p.z, f.dir + Math.PI / 2, 1, 1, 1, Math.sin(sg * 1.3 + f.fase) * 0.22)); });
          v.papel.instanceMatrix.needsUpdate = true;
        }
      });
    }

    /* ---------- arranque: cuando el modelo y la sala están listos ---------- */
    function intentar() {
      if (hecho) return;
      if (!conf()) { if (++intentos < 120) setTimeout(intentar, 500); return; }
      var m = document.getElementById('museo-modelo'), e = m && m.sceneEl;
      if (!m || !e || !m.getObject3D('mesh') || !document.getElementById('player') || !(S3D.Despedida && S3D.Despedida.util)) { if (++intentos < 240) setTimeout(intentar, 500); return; }
      try { armar(m, e); } catch (er) { console.warn('[Vestíbulo] No se pudo armar el vestíbulo (' + TIPO + '):', er); hecho = true; }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intentar); else intentar();

    return { zonas: zonas, marco: function () { return F; } };
  }
  var Vestibulo = crearVestibulo('vestibulo', 'introduccion', 'entrada');
  var VestibuloCierre = crearVestibulo('vestibuloCierre', 'cierre', 'cierre');
  S3D.Vestibulo = Vestibulo; S3D.VestibuloCierre = VestibuloCierre;
  var zonasV = function () { return Vestibulo.zonas().concat(VestibuloCierre.zonas()); };

  /* sus zonas se suman a las de la sala de bienvenida (las leen la recepción, la vida de la sala y las bancas) */
  if (S3D.Bienvenida && S3D.Bienvenida.zonas) {
    var zonasB = S3D.Bienvenida.zonas;
    S3D.Bienvenida.zonas = function () { return (zonasB() || []).concat(zonasV()); };
  } else {
    S3D.Bienvenida = S3D.Bienvenida || {};
    S3D.Bienvenida.zonas = zonasV;
  }
});