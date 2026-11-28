/* obras/vitrina-de-las-cartas.js
   LA VITRINA DE LAS CARTAS (introducción y cierre de la sala, dentro de la sala 3D)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 23210–24184).
   Comparte con otros archivos: Cartas.
   Usa de otros archivos: actividad, limpiarTexto, numeroSala, mostrarAviso, claveNombre, pocoMovimiento, CONFIG, DEPURAR, FUENTES, ESTA_TACTIL, Museo, Sonido, Recorrido, Progreso, MAQUETAS_GUIA, Huellas, Entorno, Escena.
   Se leen siempre al día desde S3D: Textos, Maqueta.
*/
SalaPartes.parte('obras/vitrina-de-las-cartas', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto, numeroSala = S3D.numeroSala,
      mostrarAviso = S3D.mostrarAviso, claveNombre = S3D.claveNombre, pocoMovimiento = S3D.pocoMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, FUENTES = S3D.FUENTES, ESTA_TACTIL = S3D.ESTA_TACTIL,
      Museo = S3D.Museo, Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, Progreso = S3D.Progreso,
      MAQUETAS_GUIA = S3D.MAQUETAS_GUIA, Huellas = S3D.Huellas, Entorno = S3D.Entorno, Escena = S3D.Escena;

  /* ======================================================================
     LA VITRINA DE LAS CARTAS (introducción y cierre de la sala, dentro de la sala 3D)
     A la entrada hay una vitrina con una CARTA DE BIENVENIDA abierta sobre un atril de terciopelo
     (con pluma, tintero y su cédula de latón). Es lo primero que se visita: la flecha guía y el
     recorrido guiado llevan ahí antes que a cualquier obra, y un halo en el piso y un letrero
     flotante "Empieza aquí" la señalan. Al apuntarla: "E o clic · Leer la carta" → se abre el texto
     completo (la hoja de lectura de Textos, con lector en voz alta).
     Al lado, una segunda vitrina guarda la CARTA DE DESPEDIDA: siempre está abierta y se puede leer
     en cualquier momento; siempre trae el botón «Ver los créditos». Al conocer todas las obras,
     además, la flecha te lleva a ella.
     DÓNDE VA:
       · Si el .glb trae un empty "Punto_carta" (bienvenida) y "Punto_carta_cierre" (despedida), ahí.
         Su flecha azul (eje Z) señala hacia dónde mira el frente de la vitrina.
       · Si no, se busca sola un lugar libre frente a donde apareces, a un lado del paso (sin tapar
         el camino ni el plano), y la de despedida junto a la de bienvenida.
     Los textos salen de data.js (introduccion / cierre). Sin textos, no se arma nada.
     ====================================================================== */
  var Cartas = (function () {
    var V = {}, listo = false, buscando = false, escenaRef = null, LS = 'focine-carta-leida-', pista = null, apuntada = null, ultT = 0, completaAnt = null, modoAnt = '';
    var NOMBRE = { introduccion: 'Carta de bienvenida', cierre: 'Carta de despedida' };
    function salaId() { return (Museo.sala && Museo.sala.id) || 0; }
    function leida(tipo) { try { return localStorage.getItem(LS + salaId() + '-' + tipo) === '1'; } catch (e) { return false; } }
    function itemDe(tipo) { return V[tipo] && V[tipo].el && V[tipo].el.__obra ? V[tipo].el.__obra.item : null; }
    /* leer una carta también cuenta en el porcentaje de la sala (como una obra) */
    function marcar(tipo) {
      try { localStorage.setItem(LS + salaId() + '-' + tipo, '1'); } catch (e) {}
      var it = itemDe(tipo); if (it && !Progreso.visto(it)) Progreso.marcar(it);
    }
    /* "completa" = ya viste todo lo demás (la carta de despedida es lo último y cuenta al leerla) */
    function completa() {
      var falta = V.cierre && itemDe('cierre') && !Progreso.visto(itemDe('cierre')) ? 1 : 0;
      return Progreso.total() > 0 && Progreso.cuantas() >= Progreso.total() - falta;
    }
    /* CADA CARTA CUENTA EN EL PORCENTAJE: se suma al total de la sala (como las maquetas) y su sección es la
       de su recepción (0 = antes de las secciones: bienvenida y contextualización; la despedida, al final) */
    function registrar(tipo) {
      var v = V[tipo]; if (!v || !v.el || !v.el.__obra) return;
      var n = numSeccion(tipo), it = v.el.__obra.item;
      v.el.__obra.seccion = n;
      v.el.__obra.ordenPunto = -10;
      it.seccion = n;
      it.tipoNombre = n ? 'Introducción de la sección' : tipo === 'contextualizacion' ? 'Contextualización' : tipo === 'cierre' ? 'Carta de despedida' : 'Carta de bienvenida';
      it.titulo = n ? 'Introducción · ' + (nombreSeccion(n) || 'Sección ' + n) : tipo === 'contextualizacion' ? 'Contextualización' : NOMBRE[tipo];
      try {
        Progreso.agregar([it]);
        if (leida(tipo) && Progreso.total() > 0 && !Progreso.visto(it)) Progreso.marcar(it);    /* leída antes de que contara */
      } catch (e) {}
    }
    function avisoCierre() {
      estado();
      mostrarAviso('¡Conociste todas las obras! La carta de despedida te espera: la flecha de arriba te lleva a ella.', 6500, { titulo: 'Una última parada' });
    }
    function esDig() { return document.documentElement.getAttribute('data-mode') === 'digital'; }
    function pendiente(tipo) { return !!V[tipo] && !leida(tipo) && (tipo !== 'cierre' || completa()); }
    /* RECEPCIONES EXTRA (data.js → cartas: { contextualizacion: {…}, seccion1: {…}, seccion2: {…} }):
       además de la bienvenida y la despedida, una recepción con su carta para la contextualización de la sala
       (texto en sala.contextualizacion) y para la introducción de cada sección (texto en
       secciones[…].introduccion). Se leen cuando quieras; no cambian el orden del recorrido. */
    function esExtra(tipo) { return tipo !== 'introduccion' && tipo !== 'cierre'; }
    function numSeccion(tipo) { var m = /^seccion(\d+)$/.exec(tipo); return m ? +m[1] : 0; }
    function fuente(tipo) {
      var s = Museo.sala || {}, n = numSeccion(tipo);
      if (n) { var inf = s.infoSecciones && s.infoSecciones[n]; return inf && inf.introduccion ? inf.introduccion : null; }
      return s[tipo];
    }
    function nombreSeccion(n) { var inf = (Museo.sala || {}).infoSecciones; return (inf && inf[n] && inf[n].nombre) || ''; }
    function prepararExtra(tipo) {
      var n = numSeccion(tipo);
      NOMBRE[tipo] = n ? 'Introducción de la sección ' + n : 'Contextualización';
      ROTULO[tipo] = n ? (nombreSeccion(n) || 'Sección ' + n) : 'Contextualización';
      FIG_DE[tipo] = n ? 'recepcionista' : 'archivista';
    }
    function textoDe(tipo) {
      var d = fuente(tipo); if (!d) return null;
      if (typeof d === 'string' || Array.isArray(d)) d = { texto: d };
      var p = (Array.isArray(d.texto) ? d.texto : [d.texto]).map(function (x) { return x ? limpiarTexto(x) : ''; }).filter(Boolean);
      var tit0 = numSeccion(tipo) ? (nombreSeccion(numSeccion(tipo)) || NOMBRE[tipo]) : NOMBRE[tipo];
      return p.length ? { titulo: limpiarTexto(d.titulo) || tit0, parrafos: p, firma: limpiarTexto(d.firma), grafica: d.grafica || null, bibliografia: d.bibliografia || null } : null;
    }

    /* ---------- colores según el modo ---------- */
    /* data.js → sala.paletaRecepcion: colores propios de la recepción en el modo Antiguo (p. ej. la sala 3,
       para que combine con su Museo3.glb); las demás salas quedan igual */
    function paleta() {
      var base = paleta0(), extra = !esDig() && Museo.sala && Museo.sala.paletaRecepcion;
      if (extra) Object.keys(extra).forEach(function (k) { if (k in base) base[k] = k === 'halo' && typeof extra[k] === 'string' ? parseInt(extra[k].replace('#', ''), 16) : extra[k]; });
      return base;
    }
    function paleta0() {
      return esDig()
        ? { madera: '#16233a', madera2: '#0d1526', laton: '#d9b24c', terciopelo: '#0a1120', papel: '#eef4fa', papel2: '#d5e1ee', tinta: '#0d1526', suave: '#4a5d74', acento: '#1b9e92', lacre: '#a8321f', halo: 0x38e6d4,
            panel: '#1c2c45', marmol: '#dfe8f1', lampara: '#1f6f68', tapete: '#0d1526', tapete2: '#38e6d4', tapete3: '#d9b24c', piel: '#1a2a40' }
        : { madera: '#4a2e18', madera2: '#2c1b0e', laton: '#c9932f', terciopelo: '#5a1e22', papel: '#f3e5c3', papel2: '#e2cd9d', tinta: '#3a2614', suave: '#6b5539', acento: '#8a5a1c', lacre: '#9c2a22', halo: 0xf0b84a,
            panel: '#6a4325', marmol: '#e6dcc8', lampara: '#2f5d3a', tapete: '#7a2420', tapete2: '#e9cf8e', tapete3: '#2f4a3a', piel: '#5a1e1a' };
    }

    /* ---------- dibujos (lienzos) ---------- */
    function envolver(c, texto, ancho) {
      var pal = String(texto).split(/\s+/), lin = [], act = '';
      pal.forEach(function (w) { var t = act ? act + ' ' + w : w; if (c.measureText(t).width > ancho && act) { lin.push(act); act = w; } else act = t; });
      if (act) lin.push(act);
      return lin;
    }
    function sello(c, x, y, r, P, letra) {
      c.save();
      c.fillStyle = P.lacre; c.beginPath();
      for (var i = 0; i <= 28; i++) { var a = i / 28 * Math.PI * 2, rr = r * (1 + (i % 2 ? 0.07 : -0.04)); c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
      c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = r * 0.08; c.beginPath(); c.arc(x, y, r * 0.68, 0, 7); c.stroke();
      c.fillStyle = 'rgba(255,235,220,0.85)'; c.font = '700 ' + Math.round(r * 0.9) + 'px ' + FUENTES.serif; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(letra || 'F', x, y + r * 0.04);
      c.restore();
    }
    function papel(c, W, H, P) {
      var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, P.papel); g.addColorStop(1, P.papel2);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var v = c.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.8);
      v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, esDig() ? 'rgba(6,10,20,0.14)' : 'rgba(90,55,20,0.28)');
      c.fillStyle = v; c.fillRect(0, 0, W, H);
      for (var i = 0; i < 260; i++) { c.fillStyle = 'rgba(80,50,20,' + (Math.random() * 0.05).toFixed(3) + ')'; c.fillRect(Math.random() * W, Math.random() * H, 2, 2); }
    }
    function dibujarCarta(cv, tipo, abierta) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta(), d = textoDe(tipo) || { titulo: NOMBRE[tipo], parrafos: [''], firma: '' };
      c.clearRect(0, 0, W, H);
      if (!abierta) {                                         /* sobre cerrado con lacre */
        papel(c, W, H, P);
        c.strokeStyle = 'rgba(60,40,20,0.35)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(W / 2, H * 0.46); c.lineTo(W, 0); c.stroke();
        c.beginPath(); c.moveTo(0, H); c.lineTo(W / 2, H * 0.54); c.lineTo(W, H); c.stroke();
        sello(c, W / 2, H * 0.5, W * 0.13, P, 'F');
        c.fillStyle = P.tinta; c.textAlign = 'center'; c.font = 'italic 600 ' + Math.round(W * 0.06) + 'px ' + FUENTES.serif;
        c.fillText('Para abrir al final', W / 2, H * 0.74);
        c.fillText('del recorrido', W / 2, H * 0.74 + W * 0.075);
        c.font = '700 ' + Math.round(W * 0.032) + 'px ' + FUENTES.sans; c.fillStyle = P.suave;
        if ('letterSpacing' in c) c.letterSpacing = '6px';
        c.fillText((NOMBRE[tipo] + ' · Sala ' + numeroSala(salaId())).toUpperCase(), W / 2, H * 0.12);
        if ('letterSpacing' in c) c.letterSpacing = '0px';
        return;
      }
      papel(c, W, H, P);
      var m = W * 0.1, y = H * 0.09;
      c.textAlign = 'left'; c.fillStyle = P.acento; c.font = '700 ' + Math.round(W * 0.03) + 'px ' + FUENTES.sans;
      if ('letterSpacing' in c) c.letterSpacing = '5px';
      c.fillText('FUNDACIÓN FADIS', m, y);
      c.textAlign = 'right'; c.fillText('SALA ' + numeroSala(salaId()), W - m, y);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      c.strokeStyle = P.acento; c.lineWidth = 2; c.beginPath(); c.moveTo(m, y + 16); c.lineTo(W - m, y + 16); c.stroke();
      c.textAlign = 'left'; c.fillStyle = P.tinta; c.font = '600 ' + Math.round(W * 0.062) + 'px ' + FUENTES.serif;
      y += W * 0.13;
      var linT = envolver(c, d.titulo, W - 2 * m), lhT = W * 0.072;
      if (linT.length > 2) { c.font = '600 ' + Math.round(W * 0.048) + 'px ' + FUENTES.serif; linT = envolver(c, d.titulo, W - 2 * m); lhT = W * 0.058; }   /* título largo: más chico, hasta 3 renglones */
      linT.slice(0, 3).forEach(function (l) { c.fillText(l, m, y); y += lhT; });
      y += W * 0.02;
      c.font = 'italic 400 ' + Math.round(W * 0.039) + 'px ' + FUENTES.serif; c.fillStyle = P.tinta;
      var lh = W * 0.06, maxY = H * 0.8, corte = false;
      d.parrafos.some(function (pp) {
        var ls = envolver(c, pp, W - 2 * m);
        for (var i = 0; i < ls.length; i++) { if (y > maxY) { corte = true; return true; } c.fillText(ls[i], m, y); y += lh; }
        y += lh * 0.45; return false;
      });
      if (corte) {                                            /* el texto sigue: se desvanece en el papel */
        var fade = c.createLinearGradient(0, maxY - lh * 3, 0, maxY + lh * 0.4);
        fade.addColorStop(0, 'rgba(0,0,0,0)'); fade.addColorStop(1, P.papel2);
        c.fillStyle = fade; c.fillRect(0, maxY - lh * 3, W, lh * 3.6);
      }
      if (d.firma) { c.textAlign = 'right'; c.font = 'italic 600 ' + Math.round(W * 0.045) + 'px ' + FUENTES.serif; c.fillStyle = P.acento; c.fillText('— ' + d.firma, W - m, H * 0.87); }
      sello(c, m + W * 0.08, H * 0.89, W * 0.065, P, 'F');
    }
    function dibujarCedula(cv, tipo) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta();
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, esDig() ? '#e6faf7' : '#e9cf8e'); g.addColorStop(1, esDig() ? '#9fd9d2' : '#b98c45');
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.strokeStyle = P.madera2; c.lineWidth = 6; c.strokeRect(10, 10, W - 20, H - 20);
      c.textAlign = 'center'; c.fillStyle = P.madera2;
      c.font = '700 ' + Math.round(H * 0.24) + 'px ' + FUENTES.serif; c.fillText(NOMBRE[tipo], W / 2, H * 0.47);
      c.font = '600 ' + Math.round(H * 0.13) + 'px ' + FUENTES.sans;
      c.fillText(tipo === 'introduccion' ? 'Léela antes de comenzar el recorrido' : tipo === 'cierre' ? 'Léela cuando quieras · incluye los créditos' : numSeccion(tipo) ? 'Léela al comenzar la sección' : 'Léela antes de comenzar el recorrido', W / 2, H * 0.76);
    }
    function dibujarLetrero(cv, tipo) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta();
      c.clearRect(0, 0, W, H);
      c.fillStyle = esDig() ? 'rgba(6,10,20,0.9)' : 'rgba(44,32,19,0.9)';
      var r = H / 2; c.beginPath(); c.moveTo(r, 0); c.lineTo(W - r, 0); c.arc(W - r, r, r, -Math.PI / 2, Math.PI / 2); c.lineTo(r, H); c.arc(r, r, r, Math.PI / 2, Math.PI * 1.5); c.fill();
      c.fillStyle = esDig() ? '#38e6d4' : '#f0c56a'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.font = '700 ' + Math.round(H * 0.42) + 'px ' + FUENTES.sans;
      c.fillText(tipo === 'introduccion' ? 'Empieza aquí' : tipo === 'cierre' ? 'Última parada' : numSeccion(tipo) ? 'Sección ' + numSeccion(tipo) : 'Contextualización', W / 2, H * 0.53);
    }
    function lienzo(w, h) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv; }

    /* ---------- la vitrina (frente = +Z local) ---------- */
    function armar(tipo) {
      var P = paleta(), g = new THREE.Group(), mats = {};
      function M(nombre, color, op) { var m = new THREE.MeshLambertMaterial(Object.assign({ color: color }, op || {})); mats[nombre] = mats[nombre] || []; mats[nombre].push(m); return m; }
      function caja(w, h, d, x, y, z, mat, nombre) { var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); if (nombre) m.name = nombre; g.add(m); return m; }
      var mMad = M('madera', P.madera), mMad2 = M('madera2', P.madera2), mLat = M('laton', P.laton), mTer = M('terciopelo', P.terciopelo);
      caja(1.96, 0.14, 1.40, 0, 0.07, 0, mMad2);                       /* zócalo */
      caja(1.80, 1.66, 1.26, 0, 0.14 + 0.83, 0, mMad);                 /* cuerpo */
      caja(1.70, 0.05, 1.16, 0, 0.62, 0.63, mMad2);                    /* moldura del frente */
      caja(1.86, 0.07, 1.32, 0, 1.83, 0, mLat);                        /* banda de latón */
      caja(1.70, 0.04, 1.16, 0, 1.885, 0, mTer);                       /* terciopelo */
      /* vidrio y su marco */
      var vidrio = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.86, 1.20), new THREE.MeshLambertMaterial({ color: 0xe8f2f4, transparent: true, opacity: 0.12, depthWrite: false }));
      vidrio.position.set(0, 1.87 + 0.43, 0); vidrio.name = 'vidrio'; vidrio.renderOrder = 2; g.add(vidrio);
      [[-0.87, -0.60], [0.87, -0.60], [-0.87, 0.60], [0.87, 0.60]].forEach(function (q) { caja(0.035, 0.86, 0.035, q[0], 2.30, q[1], mLat); });
      caja(1.78, 0.035, 0.035, 0, 2.73, 0.60, mLat); caja(1.78, 0.035, 0.035, 0, 2.73, -0.60, mLat);
      caja(0.035, 0.035, 1.24, 0.87, 2.73, 0, mLat); caja(0.035, 0.035, 1.24, -0.87, 2.73, 0, mLat);
      /* atril y la carta (inclinada hacia quien la mira) */
      var inc = -0.95;                                                   /* ~54° desde la vertical */
      var atril = caja(1.08, 0.03, 1.02, 0, 2.20, -0.06, mMad2); atril.rotation.x = inc + Math.PI / 2;
      var cvC = lienzo(768, 1000); dibujarCarta(cvC, tipo, true);
      var texC = new THREE.CanvasTexture(cvC); if ('colorSpace' in texC && THREE.SRGBColorSpace) texC.colorSpace = THREE.SRGBColorSpace; texC.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.anisoTexto) || 4;
      var carta = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 1.15), new THREE.MeshBasicMaterial({ map: texC, toneMapped: false }));
      carta.rotation.x = inc; carta.position.set(0, 2.205, -0.04); carta.translateZ(0.025); carta.name = 'carta'; g.add(carta);
      /* pluma y tintero sobre el terciopelo */
      var tintero = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 0.11, 14), M('tinta', '#1a1a22')); tintero.position.set(0.66, 1.96, 0.36); g.add(tintero);
      var pluma = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.62, 8), M('pluma', '#f4efe4')); pluma.rotation.set(0.25, 0, -1.15); pluma.position.set(0.5, 2.1, 0.32); g.add(pluma);
      /* cédula de latón al frente */
      var cvL = lienzo(900, 220); dibujarCedula(cvL, tipo);
      var texL = new THREE.CanvasTexture(cvL); if ('colorSpace' in texL && THREE.SRGBColorSpace) texL.colorSpace = THREE.SRGBColorSpace;
      var ced = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 0.305), new THREE.MeshBasicMaterial({ map: texL, toneMapped: false }));
      ced.position.set(0, 1.38, 0.632); ced.name = 'cedula'; g.add(ced);
      /* halo en el piso y letrero flotante (no chocan) */
      var halo = new THREE.Mesh(new THREE.RingGeometry(1.25, 1.55, 48), new THREE.MeshBasicMaterial({ color: P.halo, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2; halo.position.y = 0.03; halo.name = 'sincol_halo'; g.add(halo);
      var cvE = lienzo(512, 128); dibujarLetrero(cvE, tipo);
      var texE = new THREE.CanvasTexture(cvE); if ('colorSpace' in texE && THREE.SRGBColorSpace) texE.colorSpace = THREE.SRGBColorSpace;
      var letrero = new THREE.Sprite(new THREE.SpriteMaterial({ map: texE, transparent: true, depthWrite: false, toneMapped: false }));
      letrero.scale.set(1.5, 0.375, 1); letrero.position.set(0, 3.35, 0); letrero.name = 'sincol_letrero'; letrero.visible = false; g.add(letrero);
      return { grupo: g, mats: mats, cvC: cvC, texC: texC, cvL: cvL, texL: texL, cvE: cvE, texE: texE, halo: halo, letrero: letrero };
    }
    function repintar(tipo) {
      var v = V[tipo]; if (!v) return;
      if (v.rec) { repintarRecepcion(tipo, v); return; }
      var P = paleta(), m = v.partes.mats;
      ['madera', 'madera2', 'laton', 'terciopelo'].forEach(function (k) { (m[k] || []).forEach(function (mt) { mt.color.set(P[k]); }); });
      v.partes.halo.material.color.set(P.halo);
      dibujarCarta(v.partes.cvC, tipo, true); v.partes.texC.needsUpdate = true;
      dibujarCedula(v.partes.cvL, tipo); v.partes.texL.needsUpdate = true;
      dibujarLetrero(v.partes.cvE, tipo); v.partes.texE.needsUpdate = true;
    }

    /* ---------- dónde ponerla ---------- */
    function buscarEmpty(o3, nombres) {
      var hallado = null;
      o3.traverse(function (n) {
        if (hallado || n.isMesh) return;
        var nom = claveNombre((n.userData && n.userData.name) || n.name || '');
        if (nombres.indexOf(nom) >= 0) hallado = n;
      });
      return hallado;
    }
    function mallasDe(o3) { var L = []; o3.traverse(function (n) { if (n.isMesh && n.visible !== false) L.push(n); }); return L; }
    /* el piso bajo (x, z): el rayo sale DENTRO de la sala (1.5 sobre el piso esperado, debajo del techo)
       y baja; así nunca toma el techo ni el tejado como si fueran piso */
    function pisoEn(rc, mallas, x, z, yRef) {
      rc.set(new THREE.Vector3(x, yRef + 1.5, z), new THREE.Vector3(0, -1, 0)); rc.far = 4;
      var h = rc.intersectObjects(mallas, false); return h.length ? h[0].point.y : null;
    }
    function holgura(rc, mallas, x, y, z) {                       /* distancia al obstáculo más cercano alrededor */
      var min = Infinity;
      for (var k = 0; k < 12; k++) {
        var a = k / 12 * Math.PI * 2;
        rc.set(new THREE.Vector3(x, y, z), new THREE.Vector3(Math.cos(a), 0, Math.sin(a))); rc.far = 4;
        var h = rc.intersectObjects(mallas, false); if (h.length && h[0].distance < min) min = h[0].distance;
      }
      return min;
    }
    function visible(rc, mallas, a, b) {
      var d = new THREE.Vector3().subVectors(b, a), L = d.length(); d.normalize();
      rc.set(a, d); rc.far = L; return !rc.intersectObjects(mallas, false).length;
    }
    function distSegmento(p, a, b) {
      var abx = b.x - a.x, abz = b.z - a.z, L2 = abx * abx + abz * abz || 1;
      var t = Math.max(0, Math.min(1, ((p.x - a.x) * abx + (p.z - a.z) * abz) / L2));
      return Math.hypot(p.x - (a.x + abx * t), p.z - (a.z + abz * t));
    }
    function lugarLibre(o3, desde, adelante, evitar) {
      var rc = new THREE.Raycaster(), mallas = mallasDe(o3), der = new THREE.Vector3(-adelante.z, 0, adelante.x);
      /* no tapar la vista al plano del recorrido (empty "Punto_mapa") */
      var em = buscarEmpty(o3, ['puntomapa']), plano = null; if (em) { plano = new THREE.Vector3(); em.getWorldPosition(plano); }
      var ojos = desde.clone(); ojos.y += 1;
      var F = [3.4, 4.2, 2.8, 5.0, 6.0], S = [2.6, -2.6, 3.3, -3.3, 2.0, -2.0, 4.0, -4.0];
      for (var i = 0; i < F.length; i++) for (var j = 0; j < S.length; j++) {
        var x = desde.x + adelante.x * F[i] + der.x * S[j], z = desde.z + adelante.z * F[i] + der.z * S[j];
        if (evitar && evitar.some(function (p) { return Math.hypot(p.x - x, p.z - z) < 2.4; })) continue;
        if (plano && distSegmento({ x: x, z: z }, desde, plano) < 1.9) continue;
        var y0 = pisoEn(rc, mallas, x, z, desde.y); if (y0 == null || Math.abs(y0 - desde.y) > 0.9) continue;
        if (holgura(rc, mallas, x, y0 + 0.8, z) < 1.75 || holgura(rc, mallas, x, y0 + 2.2, z) < 1.6) continue;
        if (!visible(rc, mallas, ojos, new THREE.Vector3(x, y0 + 2.4, z))) continue;
        return new THREE.Vector3(x, y0, z);
      }
      return null;
    }

    /* ======================================================================
       LA RECEPCIÓN (data.js → cartas: { introduccion: { recepcion: true, x, z, mirar } … })
       Un mostrador de la época (1905-1940) pegado al muro, con la vitrina de la carta metida en la
       cubierta: madera con tableros y pilastras, capiteles de latón, cubierta de mármol, barra de
       latón para los pies, lambrín, casillero de correspondencia, rótulo, reloj de pared, lámpara de
       banquero, teléfono de candelero, timbre, libro de visitas, cartas atadas y alcatraces.
       Detrás atiende una figura de la gente de la época (la recepcionista en la bienvenida y el
       archivista en la despedida), con el mismo sistema de figuras de la vida cotidiana.
       Medidas en unidades de la sala con K = 2 (1 m = 2); se escala sola con la altura de los ojos.
       Todo lo fijo es UNA sola malla (una llamada de dibujo), como las maquetas.
       CÓMO SE ACOMODA (la regla de aparición): se busca el muro detrás del punto pedido; el mueble se
       desliza sobre ese muro hasta que: el muro es parejo detrás de todo el mueble (sin puertas ni
       huecos), el piso por casillas está libre bajo él, queda espacio al frente para pararse a leer, no
       toca el lugar frente a ningún cuadro, video o maqueta, ni el lugar donde apareces. El plano del
       recorrido se respeta: el mostrador puede ir a un lado del plano, nunca delante de él. Arriba, el
       casillero, el rótulo y el reloj se acortan solos si hay una cornisa, una ventana o el techo.
       Quien atiende se pone del lado por donde llegas (o figuraLado: "izquierda" / "derecha").
       ====================================================================== */
    var REC = { alto: 2.0, z0: 1.1, z1: 2.3, prof: 2.45, zonaFig: 1.95, figZ: 0.74, largos: [5.2, 4.8, 4.4, 4.0, 3.8], anchoV: 1.8 };
    var FIG_DE = { introduccion: 'recepcionista', cierre: 'archivista' };
    var ROTULO = { introduccion: 'Recepción', cierre: 'Correspondencia' };
    function cc(hex) { var c = new THREE.Color(hex); return [c.r, c.g, c.b]; }
    function texDe(cv) { var t = new THREE.CanvasTexture(cv); if ('colorSpace' in t && THREE.SRGBColorSpace) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
    function sinAdornosRec() { return document.documentElement.classList.contains('a11y-sin-adornos'); }

    /* ---------- dibujos de la recepción ---------- */
    function dibujarRotulo(cv, tipo) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta();
      var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, P.madera); g.addColorStop(1, P.madera2);
      c.fillStyle = g; c.fillRect(0, 0, W, H);
      var oro = esDig() ? '#38e6d4' : '#e2b866';
      c.strokeStyle = oro; c.lineWidth = 6; c.strokeRect(14, 14, W - 28, H - 28);
      c.lineWidth = 2; c.strokeRect(26, 26, W - 52, H - 52);
      c.fillStyle = oro; c.textAlign = 'center'; c.textBaseline = 'middle';
      var txt = ROTULO[tipo].toUpperCase(), tam = H * 0.36;
      if ('letterSpacing' in c) c.letterSpacing = Math.round(H * 0.05) + 'px';
      c.font = '700 ' + Math.round(tam) + 'px ' + FUENTES.serif;
      var ancho = c.measureText(txt).width;
      for (var it = 0; it < 4 && ancho > W * 0.72; it++) { tam *= W * 0.72 / ancho; c.font = '700 ' + Math.round(tam) + 'px ' + FUENTES.serif; ancho = c.measureText(txt).width; }   /* palabras largas: más chica */
      c.fillText(txt, W / 2, H * 0.44);
      c.font = '600 ' + Math.round(H * 0.12) + 'px ' + FUENTES.sans;
      if ('letterSpacing' in c) c.letterSpacing = Math.round(H * 0.025) + 'px';
      c.fillText('MUSEO DIGITAL · FUNDACIÓN FADIS', W / 2, H * 0.76);
      if ('letterSpacing' in c) c.letterSpacing = '0px';
      var med = Math.min(W * 0.42, ancho / 2 + H * 0.08);
      [W / 2 - med, W / 2 + med].forEach(function (x) { c.beginPath(); c.arc(x, H * 0.44, H * 0.04, 0, 7); c.fill(); });
    }
    function dibujarReloj(cv) {
      var c = cv.getContext('2d'), W = cv.width, r = W / 2, P = paleta(), d = new Date();
      c.clearRect(0, 0, W, W);
      var g = c.createRadialGradient(r, r * 0.8, r * 0.1, r, r, r); g.addColorStop(0, '#fbf6ea'); g.addColorStop(1, esDig() ? '#d5e1ee' : '#e3d3ae');
      c.fillStyle = g; c.beginPath(); c.arc(r, r, r * 0.98, 0, 7); c.fill();
      c.strokeStyle = P.madera2; c.lineWidth = r * 0.03; c.beginPath(); c.arc(r, r, r * 0.86, 0, 7); c.stroke();
      c.fillStyle = P.madera2; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '600 ' + Math.round(r * 0.15) + 'px ' + FUENTES.serif;
      ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach(function (t, i) {
        var a = i / 12 * Math.PI * 2 - Math.PI / 2; c.fillText(t, r + Math.cos(a) * r * 0.66, r + Math.sin(a) * r * 0.66);
      });
      c.font = 'italic 600 ' + Math.round(r * 0.09) + 'px ' + FUENTES.serif; c.fillText('FOCINE', r, r * 1.38);
      function mano(ang, largo, ancho) { c.save(); c.translate(r, r); c.rotate(ang); c.lineCap = 'round'; c.lineWidth = ancho; c.beginPath(); c.moveTo(0, r * 0.1); c.lineTo(0, -largo); c.stroke(); c.restore(); }
      var hh = d.getHours() % 12 + d.getMinutes() / 60, mm = d.getMinutes() + d.getSeconds() / 60;
      c.strokeStyle = '#1d1712'; mano(hh / 12 * Math.PI * 2, r * 0.45, r * 0.06); mano(mm / 60 * Math.PI * 2, r * 0.68, r * 0.035);
      c.fillStyle = esDig() ? '#38e6d4' : '#b8913e'; c.beginPath(); c.arc(r, r, r * 0.05, 0, 7); c.fill();
      return d.getHours() * 60 + d.getMinutes();
    }
    function dibujarLibro(cv) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height;
      c.fillStyle = '#f2e9d2'; c.fillRect(0, 0, W, H);
      c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(W / 2 - 3, 0, 6, H);
      c.strokeStyle = 'rgba(60,70,110,0.35)'; c.lineWidth = 1.5;
      for (var y = H * 0.2; y < H * 0.95; y += H * 0.07) { c.beginPath(); c.moveTo(W * 0.04, y); c.lineTo(W * 0.47, y); c.moveTo(W * 0.53, y); c.lineTo(W * 0.96, y); c.stroke(); }
      c.fillStyle = '#3a2614'; c.textAlign = 'center'; c.font = 'italic 600 ' + Math.round(H * 0.075) + 'px ' + FUENTES.serif;
      c.fillText('Libro de visitas', W * 0.255, H * 0.11); c.fillText('Museo Digital', W * 0.745, H * 0.11);
      c.strokeStyle = 'rgba(40,30,60,0.75)'; c.lineWidth = 2.2;               /* firmas de otros visitantes */
      for (var k = 0; k < 9; k++) {
        var x0 = (k % 2 ? W * 0.56 : W * 0.07) + (k * 37 % 40), y0 = H * 0.2 + Math.floor(k / 2) * H * 0.14 + H * 0.05, L = W * (0.18 + (k * 13 % 10) / 60);
        c.beginPath(); c.moveTo(x0, y0);
        for (var u = 0; u <= 1.001; u += 0.05) c.lineTo(x0 + L * u, y0 - Math.sin(u * 22 + k) * H * 0.018 - Math.sin(u * 7 + k * 2) * H * 0.01);
        c.stroke();
      }
    }
    function dibujarTapete(cv) {
      var c = cv.getContext('2d'), W = cv.width, H = cv.height, P = paleta();
      c.fillStyle = P.tapete; c.fillRect(0, 0, W, H);
      var bandas = [P.tapete2, P.tapete3, P.tapete2, P.madera2];
      for (var i = 0; i < 4; i++) { c.strokeStyle = bandas[i]; c.lineWidth = H * 0.025; var m = H * (0.05 + i * 0.035); c.strokeRect(m, m, W - 2 * m, H - 2 * m); }
      c.fillStyle = P.tapete2; var cx = W / 2, cy = H / 2;                    /* medallón: rombo escalonado, como en un sarape */
      for (var s = 5; s >= 1; s--) {
        c.fillStyle = s % 2 ? P.tapete2 : (s === 2 ? P.tapete3 : P.tapete);
        var rx = W * 0.07 * s, ry = H * 0.075 * s;
        c.beginPath(); c.moveTo(cx - rx, cy); c.lineTo(cx, cy - ry); c.lineTo(cx + rx, cy); c.lineTo(cx, cy + ry); c.closePath(); c.fill();
      }
      c.fillStyle = 'rgba(0,0,0,0.08)'; for (var k = 0; k < 900; k++) c.fillRect(Math.random() * W, Math.random() * H, 2, 2);
    }

    /* ---------- la parte fija: una sola malla (frente = +Z local, el muro en z = 0) ---------- */
    function cuerpoRecepcion(plan, P) {
      var Kc = new S3D.Maqueta._Constructor(), L = plan.L, A = REC.alto, z0 = REC.z0, z1 = REC.z1, zc = (z0 + z1) / 2, dz = z1 - z0, s = plan.lado, at = plan.atras || 0;
      var mad = cc(P.madera), mad2 = cc(P.madera2), pan = cc(P.panel), lat = cc(P.laton), mar = cc(P.marmol), ter = cc(P.terciopelo), lam = cc(P.lampara);
      var osc = cc(esDig() ? '#060a14' : '#1a100a'), pap = cc(P.papel), pap2 = cc(P.papel2), lacre = cc(P.lacre), negro = cc('#161311');
      function cj(w, h, d, x, y, z, c) { Kc.guardar().mover(x, y, z).caja(w, h, d, c).soltar(); }
      function cy(rt, rb, h, n, x, y, z, c, rx, rz) { Kc.guardar().mover(x, y, z); if (rx) Kc.girarX(rx); if (rz) Kc.girarZ(rz); Kc.cilindro(rt, rb, h, n, c); Kc.soltar(); }
      /* lambrín contra el muro (si hay zoclo, lo cubre hasta el muro de verdad) */
      var aR = L + 0.5, hR = 2.4;
      cj(aR, hR, 0.1 + at, 0, hR / 2, 0.05 - at / 2, mad);
      cj(aR + 0.12, 0.12, 0.2 + at, 0, hR + 0.04, 0.1 - at / 2, mad2);
      cj(aR + 0.06, 0.03, 0.03, 0, hR - 0.07, 0.115, lat);
      var nR = Math.max(3, Math.round(aR / 1.15)), pR = aR / nR;
      for (var i = 0; i < nR; i++) cj(pR - 0.22, 1.5, 0.03, -aR / 2 + pR * (i + 0.5), 1.25, 0.112, pan);
      /* mostrador: zócalo, cuerpo y costados que cierran el lugar de quien atiende */
      cj(L - 0.06, 0.16, dz - 0.04, 0, 0.08, zc + 0.02, mad2);
      cj(L, A - 0.24, dz, 0, 0.16 + (A - 0.24) / 2, zc, mad);
      [-1, 1].forEach(function (k) {
        var zz = (0.1 + z0) / 2;
        cj(0.12, A - 0.08, z0 - 0.1, k * (L / 2 - 0.06), (A - 0.08) / 2, zz, mad);
        cj(0.2, 0.08, z0 - 0.06, k * (L / 2 - 0.06), A - 0.04, zz, mar);
      });
      /* el frente: tableros y pilastras; el tablero de la vitrina lleva la cédula */
      var uv = plan.uV, vw = plan.anchoV, cortes = [], spans = [];
      [[-L / 2, uv - vw / 2], [uv + vw / 2, L / 2]].forEach(function (sg) {
        var largo = sg[1] - sg[0]; if (largo < 0.05) return;
        var k = Math.max(1, Math.round(largo / 1.3)), p = largo / k;
        for (var j = 0; j < k; j++) spans.push([sg[0] + p * j, sg[0] + p * (j + 1)]);
      });
      spans.forEach(function (sp) { cortes.push(sp[0], sp[1]); });
      cortes.push(uv - vw / 2, uv + vw / 2);
      cortes = cortes.map(function (x) { return Math.max(-L / 2 + 0.08, Math.min(L / 2 - 0.08, x)); }).sort(function (a, b) { return a - b; })
        .filter(function (x, k, arr) { return k === 0 || x - arr[k - 1] > 0.2; });
      cortes.forEach(function (x) {
        cj(0.16, A - 0.38, 0.08, x, 0.19 + (A - 0.38) / 2, z1 + 0.04, mad2);
        cj(0.22, 0.07, 0.11, x, A - 0.155, z1 + 0.055, lat);
        cj(0.22, 0.09, 0.11, x, 0.205, z1 + 0.055, mad2);
      });
      spans.forEach(function (sp) {
        var w = sp[1] - sp[0] - 0.32, xm = (sp[0] + sp[1]) / 2; if (w < 0.15) return;
        cj(w, A - 0.8, 0.04, xm, 0.42 + (A - 0.8) / 2, z1 + 0.02, pan);
        cj(w - 0.16, A - 0.96, 0.02, xm, 0.42 + (A - 0.8) / 2, z1 + 0.045, mad);
        cy(0.065, 0.065, 0.03, 12, xm, 0.42 + (A - 0.8) / 2, z1 + 0.06, lat, Math.PI / 2);
      });
      cj(vw - 0.3, 0.5, 0.03, uv, 1.3, z1 + 0.017, mad2);                                     /* marco de la cédula */
      cj(vw - 0.3, 0.5, 0.04, uv, 0.73, z1 + 0.02, pan);
      cj(L - 0.02, 0.035, 0.03, 0, A - 0.24, z1 + 0.017, lat);                                /* friso de latón */
      /* cubierta de mármol con canto redondo y barra de latón para los pies */
      cj(L + 0.16, 0.08, dz + 0.16, 0, A - 0.04, zc + 0.05, mar);
      cy(0.045, 0.045, L + 0.16, 10, 0, A - 0.04, z1 + 0.13, mar, 0, Math.PI / 2);
      cy(0.034, 0.034, L - 0.3, 10, 0, 0.34, z1 + 0.25, lat, 0, Math.PI / 2);
      var nb = Math.max(2, Math.round(L / 1.4));
      for (var b = 0; b <= nb; b++) cj(0.045, 0.045, 0.25, -L / 2 + 0.15 + (L - 0.3) * b / nb, 0.34, z1 + 0.125, lat);
      /* la vitrina de la carta, metida en la cubierta */
      var zv = plan.zV;
      cj(vw, 0.1, 1.04, uv, A + 0.05, zv, mad2);
      cj(vw - 0.1, 0.03, 0.94, uv, A + 0.115, zv, ter);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { cj(0.035, 0.62, 0.035, uv + q[0] * (vw / 2 - 0.03), A + 0.41, zv + q[1] * 0.49, lat); });
      [-1, 1].forEach(function (q) { cj(vw, 0.035, 0.035, uv, A + 0.72, zv + q * 0.49, lat); cj(0.035, 0.035, 0.98, uv + q * (vw / 2 - 0.03), A + 0.72, zv, lat); });
      Kc.guardar().mover(uv, A + 0.42, zv - 0.04).girarX(plan.inc).mover(0, 0, -0.022).caja(0.8, 1.0, 0.025, mad2).soltar();   /* atril */
      /* casillero de correspondencia detrás de quien atiende, con su rótulo y el reloj */
      var yb = hR + 0.1, hc = plan.hc || 2.1, nf = plan.filas || 5, wc = 1.8, uC = plan.uC, cw = (wc - 0.14) / 6, rh = (hc - 0.08) / nf;
      cj(wc, 0.08, 0.36, uC, yb + 0.04, 0.18, mad2);
      cj(wc + 0.12, 0.1, 0.42, uC, yb + hc + 0.05, 0.2, mad2);
      [-1, 1].forEach(function (k) { cj(0.07, hc, 0.36, uC + k * (wc / 2 - 0.035), yb + hc / 2, 0.18, mad); });
      cj(wc - 0.1, hc - 0.1, 0.02, uC, yb + hc / 2, 0.03, osc);
      for (var cv = 1; cv < 6; cv++) cj(0.022, hc - 0.1, 0.32, uC - (wc - 0.14) / 2 + cv * cw, yb + hc / 2, 0.19, mad);
      for (var rr = 1; rr < nf; rr++) cj(wc - 0.14, 0.022, 0.32, uC, yb + 0.08 + rr * rh, 0.19, mad);
      for (var r2 = 0; r2 < nf; r2++) for (var c2 = 0; c2 < 6; c2++) {
        var n = (r2 * 7 + c2 * 5) % 6, xc = uC - (wc - 0.14) / 2 + (c2 + 0.5) * cw, yc = yb + 0.08 + (r2 + 0.5) * rh;
        if (n < 3) { Kc.guardar().mover(xc, yc - rh * 0.16, 0.2 + n * 0.03).girarZ((n - 1) * 0.1).caja(cw * 0.72, rh * 0.42, 0.02, n === 1 ? pap2 : pap).soltar(); if (n === 0) cj(0.03, 0.03, 0.01, xc, yc - rh * 0.16, 0.215, lacre); }
        else if (n === 3) cy(0.035, 0.035, cw * 0.8, 6, xc, yc - rh * 0.25, 0.22, pap2, 0, Math.PI / 2);
        cj(0.07, 0.025, 0.01, xc, yb + 0.08 + r2 * rh + 0.03, 0.36, lat);                       /* placa del número */
      }
      if (plan.rotulo) cj(2.0, 0.58, 0.05, uC, yb + hc + 0.42, 0.39, mad2);                    /* marco del rótulo */
      if (plan.reloj) { cy(0.43, 0.43, 0.1, 24, uC, yb + hc + 1.2, 0.07, mad2, Math.PI / 2); cy(0.04, 0.05, 0.12, 8, uC, yb + hc + 0.7, 0.07, lat); }   /* reloj */
      /* sobre el mostrador */
      var uF = plan.uF, Ac = A;
      cj(0.8, 0.025, 0.56, uF, Ac + 0.012, 1.62, cc(P.piel));                                /* libro de visitas */
      cj(0.37, 0.03, 0.52, uF - 0.195, Ac + 0.035, 1.62, pap); cj(0.37, 0.03, 0.52, uF + 0.195, Ac + 0.035, 1.62, pap);
      var ub = s * (L / 2 - 1.66);                                                             /* timbre */
      cy(0.075, 0.08, 0.025, 14, ub, Ac + 0.012, 2.08, osc);
      Kc.guardar().mover(ub, Ac + 0.025, 2.08).esfera(0.068, 12, 8, lat, true).soltar();
      cy(0.012, 0.012, 0.04, 6, ub, Ac + 0.105, 2.08, lat);
      var ut = s * (L / 2 - 1.72), zt = 1.3;                                                   /* teléfono de candelero */
      cy(0.08, 0.1, 0.035, 14, ut, Ac + 0.018, zt, negro); cy(0.022, 0.028, 0.46, 10, ut, Ac + 0.26, zt, negro);
      cy(0.055, 0.03, 0.09, 12, ut, Ac + 0.5, zt + 0.05, negro, Math.PI / 2);
      cj(0.07, 0.015, 0.015, ut + s * 0.045, Ac + 0.45, zt, lat);
      cy(0.028, 0.028, 0.17, 8, ut + s * 0.08, Ac + 0.35, zt, negro); cy(0.042, 0.03, 0.05, 8, ut + s * 0.08, Ac + 0.255, zt, negro);
      var ul = s * (L / 2 - 0.36), zl = 1.3;                                                   /* lámpara de banquero */
      cj(0.3, 0.04, 0.16, ul, Ac + 0.02, zl, lat); cy(0.014, 0.014, 0.34, 6, ul, Ac + 0.2, zl, lat);
      Kc.guardar().mover(ul, Ac + 0.36, zl + 0.03).escalar(2.3, 0.8, 1.05).esfera(0.1, 12, 8, lam, true).soltar();
      var uc2 = s * (L / 2 - 0.38), zc2 = 1.98;                                                /* cartas atadas con listón */
      for (var k2 = 0; k2 < 4; k2++) cj(0.3, 0.018, 0.2, uc2, Ac + 0.012 + k2 * 0.019, zc2, k2 % 2 ? pap2 : pap);
      cj(0.04, 0.085, 0.208, uc2, Ac + 0.042, zc2, lacre); cj(0.306, 0.085, 0.035, uc2, Ac + 0.042, zc2, lacre);
      if (plan.flores) {                                                                       /* florero con alcatraces */
        var uf = -s * (L / 2 - 0.34), zf = 1.6, verde = cc('#3f6b35'), blanco = cc('#f7f3e8'), amarillo = cc('#e7b93a');
        cy(0.075, 0.1, 0.34, 12, uf, Ac + 0.17, zf, cc('#a95c35')); cy(0.092, 0.092, 0.04, 12, uf, Ac + 0.29, zf, cc('#e7d8b8'));
        [[-0.05, 0.62, 0.02, 0.18], [0.04, 0.7, -0.03, -0.12], [0.11, 0.56, 0.04, -0.3], [-0.12, 0.52, -0.02, 0.38], [0.0, 0.76, 0.05, 0.02]].forEach(function (f) {
          var tx = uf + f[0] * 1.6, ty = Ac + 0.3 + f[1], tz = zf + f[2] * 1.6;
          Kc.guardar().mover((uf + tx) / 2, (Ac + 0.3 + ty) / 2, (zf + tz) / 2).girarZ(-f[0] * 1.4).cilindro(0.009, 0.009, f[1] + 0.02, 5, verde).soltar();
          Kc.guardar().mover(tx, ty + 0.05, tz).girarZ(f[3]).girarX(0.35).cilindro(0.058, 0.004, 0.17, 8, blanco).soltar();
          cy(0.008, 0.008, 0.09, 4, tx, ty + 0.06, tz, amarillo);
        });
        [-1, 1].forEach(function (k) { Kc.guardar().mover(uf + k * 0.1, Ac + 0.52, zf).girarZ(k * 0.55).escalar(0.32, 1, 0.12).esfera(0.2, 8, 6, verde).soltar(); });
      }
      /* DETALLES DE ÉPOCA (solo la recepción de bienvenida): un portarretratos
         en el tramo libre de la cubierta, entre la vitrina de la carta y quien atiende (ya tenía timbre y
         teléfono). Van en la misma malla: no suman llamadas de dibujo. */
      plan.retrato = null;
      if (plan.tipo === 'introduccion') {
        var aF = s * (L / 2 - REC.zonaFig), g0 = s > 0 ? uv + vw / 2 : uv - vw / 2, hueco = s > 0 ? aF - g0 : g0 - aF;
        if (hueco >= 0.55) {                                                                   /* portarretratos */
          var uP = g0 + s * 0.3, zP = 1.34, rP = s * 0.32;
          Kc.guardar().mover(uP, Ac, zP).girarY(rP);
          cj(0.27, 0.33, 0.03, 0, 0.175, 0, mad2);                                              /* marco */
          cj(0.23, 0.29, 0.034, 0, 0.175, 0.001, lat);                                          /* filete de latón */
          cj(0.07, 0.09, 0.12, 0, 0.045, -0.06, mad2);                                          /* la pata de atrás */
          Kc.soltar();
          plan.retrato = { u: uP, z: zP, ry: rP };
        }
        /* (la máquina de escribir se quitó de la recepción) */
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(Kc.pos, 3));
      g.setAttribute('color', new THREE.Float32BufferAttribute(Kc.col, 3));
      g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
      return g;
    }

    /* ---------- toda la recepción ---------- */
    function armarRecepcion(tipo, plan) {
      var P = paleta(), g = new THREE.Group(), A = REC.alto, uv = plan.uV, zv = plan.zV, vw = plan.anchoV;
      plan.inc = -0.95;
      var cuerpo = new THREE.Mesh(cuerpoRecepcion(plan, P), new THREE.MeshLambertMaterial({ vertexColors: true }));
      cuerpo.name = 'recepcion-mueble'; g.add(cuerpo);
      /* la foto del portarretratos (un retrato de la sala, con tono de época); se carga sola, sin estorbar */
      if (plan.retrato) {
        var matR = new THREE.MeshBasicMaterial({ color: 0xe9dcc0, toneMapped: false }), rt0 = plan.retrato;
        var fotoR = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.25), matR);
        fotoR.rotation.y = rt0.ry; fotoR.position.set(rt0.u + Math.sin(rt0.ry) * 0.02, A + 0.175, rt0.z + Math.cos(rt0.ry) * 0.02); fotoR.name = 'sincol_retrato'; g.add(fotoR);
        var elsR = (Museo.sala && Museo.sala.elementos) || [], retR = null;
        for (var iR = 0; iR < elsR.length && !retR; iR++) if (elsR[iR] && elsR[iR].tipo === 'personaje' && elsR[iR].url && !/youtu|drive\.google/i.test(elsR[iR].url)) retR = elsR[iR].url;
        if (!retR) for (var jR = 0; jR < elsR.length && !retR; jR++) if (elsR[jR] && elsR[jR].tipo === 'imagen' && elsR[jR].url) retR = elsR[jR].url;
        if (retR) try {
          new THREE.TextureLoader().load(retR, function (tx) {
            if ('colorSpace' in tx && THREE.SRGBColorSpace) tx.colorSpace = THREE.SRGBColorSpace;
            var im = tx.image, ar = im && im.width ? im.width / im.height : 0.76, fr0 = 0.19 / 0.25;
            if (ar > fr0) { tx.repeat.set(fr0 / ar, 1); tx.offset.set((1 - fr0 / ar) / 2, 0); } else { tx.repeat.set(1, ar / fr0); tx.offset.set(0, (1 - ar / fr0) / 2); }   /* recorte al centro, sin estirar */
            matR.map = tx; matR.needsUpdate = true;
          });
        } catch (eR) {}
      }
      /* vidrio de la vitrina */
      var vidrio = new THREE.Mesh(new THREE.BoxGeometry(vw - 0.07, 0.6, 0.97), new THREE.MeshLambertMaterial({ color: 0xe8f2f4, transparent: true, opacity: 0.12, depthWrite: false }));
      vidrio.position.set(uv, A + 0.41, zv); vidrio.name = 'vidrio'; vidrio.renderOrder = 2; g.add(vidrio);
      /* la carta, inclinada hacia quien la mira */
      var cvC = lienzo(768, 1000); dibujarCarta(cvC, tipo, true);
      var texC = texDe(cvC);
      var carta = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.91), new THREE.MeshBasicMaterial({ map: texC, toneMapped: false }));
      carta.rotation.x = plan.inc; carta.position.set(uv, A + 0.42, zv - 0.04); carta.name = 'carta'; g.add(carta);
      /* cédula de latón al frente del mostrador */
      var cvL = lienzo(900, 220); dibujarCedula(cvL, tipo);
      var texL = texDe(cvL), anchoCed = Math.min(1.15, vw - 0.42);
      var ced = new THREE.Mesh(new THREE.PlaneGeometry(anchoCed, anchoCed * 220 / 900), new THREE.MeshBasicMaterial({ map: texL, toneMapped: false }));
      ced.position.set(uv, 1.3, REC.z1 + 0.035); ced.name = 'cedula'; g.add(ced);
      /* rótulo y reloj */
      var cvR = lienzo(1024, 288); dibujarRotulo(cvR, tipo);
      var texR = texDe(cvR), yb = 2.5, hc = plan.hc || 2.1;
      var rot = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9 * 288 / 1024), new THREE.MeshBasicMaterial({ map: texR, toneMapped: false }));
      rot.position.set(plan.uC, yb + hc + 0.42, 0.42); rot.name = 'rotulo'; g.add(rot);
      rot.visible = !!plan.rotulo;
      var cvK = lienzo(256, 256), minuto = dibujarReloj(cvK), texK = texDe(cvK);
      var reloj = new THREE.Mesh(new THREE.CircleGeometry(0.37, 40), new THREE.MeshBasicMaterial({ map: texK, toneMapped: false }));
      reloj.position.set(plan.uC, yb + hc + 1.2, 0.125); reloj.name = 'reloj'; g.add(reloj);
      reloj.visible = !!plan.reloj;
      /* páginas del libro de visitas */
      var cvB = lienzo(512, 360); dibujarLibro(cvB);
      var libro = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.52), new THREE.MeshLambertMaterial({ map: texDe(cvB) }));
      libro.rotation.x = -Math.PI / 2; libro.position.set(plan.uF, A + 0.052, 1.62); libro.name = 'libro'; g.add(libro);
      /* la luz de la lámpara */
      var cvG = lienzo(64, 64), cg = cvG.getContext('2d'), rg = cg.createRadialGradient(32, 32, 1, 32, 32, 31);
      rg.addColorStop(0, 'rgba(255,226,150,0.95)'); rg.addColorStop(0.35, 'rgba(255,205,120,0.35)'); rg.addColorStop(1, 'rgba(255,190,100,0)'); cg.fillStyle = rg; cg.fillRect(0, 0, 64, 64);
      var luz = new THREE.Sprite(new THREE.SpriteMaterial({ map: texDe(cvG), transparent: true, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }));
      var ul = plan.lado * (plan.L / 2 - 0.36); luz.scale.set(0.9, 0.5, 1); luz.position.set(ul, A + 0.28, 1.36); luz.name = 'sincol_luz'; g.add(luz);
      var foco = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.02, 0.1), new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false }));
      foco.position.set(ul, A + 0.33, 1.33); foco.name = 'sincol_foco'; g.add(foco);
      /* tapete al frente, halo y letrero */
      var cvT = lienzo(512, 256); dibujarTapete(cvT);
      var tapete = new THREE.Mesh(new THREE.PlaneGeometry(plan.L - 0.5, 2.3), new THREE.MeshLambertMaterial({ map: texDe(cvT) }));
      tapete.rotation.x = -Math.PI / 2; tapete.position.set(0, 0.016, REC.prof + 1.2); tapete.name = 'sincol_tapete'; g.add(tapete); tapete.visible = false;   /* noviembre 2026: las recepciones van sin alfombra */
      var halo = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.28, 48), new THREE.MeshBasicMaterial({ color: P.halo, transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
      halo.rotation.x = -Math.PI / 2; halo.position.set(uv, 0.035, REC.prof + 1.3); halo.name = 'sincol_halo'; g.add(halo);
      var cvE = lienzo(512, 128); dibujarLetrero(cvE, tipo);
      var letrero = new THREE.Sprite(new THREE.SpriteMaterial({ map: texDe(cvE), transparent: true, depthWrite: false, toneMapped: false }));
      letrero.scale.set(1.5, 0.375, 1); letrero.position.set(uv, A + 1.3, REC.z1 + 0.1); letrero.name = 'sincol_letrero'; letrero.visible = false; g.add(letrero);
      letrero.userData.y0 = letrero.position.y;
      /* quien atiende: una figura de la gente de la época */
      var fig = null;
      var fabrica = (typeof Entorno !== 'undefined' && Entorno.figura) ? Entorno : null;          /* las figuras de la época viven en Entorno */
      if (plan.figura && !fabrica) console.warn('[Cartas] No encontré el sistema de figuras de la época; la recepción queda sin persona.');
      if (plan.figura && fabrica) {
        try {
          fig = fabrica.figura(plan.figura);
          if (fig) { fig.name = 'sincol_figura'; fig.position.set(plan.uF, 0, REC.figZ); fig.scale.setScalar(2); g.add(fig); }
        } catch (e) { fig = null; console.warn('[Cartas] No se pudo armar la persona de la recepción:', e); }
      }
      return { grupo: g, cuerpo: cuerpo, plan: plan, cvC: cvC, texC: texC, cvL: cvL, texL: texL, cvE: cvE, texE: letrero.material.map,
        cvR: cvR, texR: texR, cvK: cvK, texK: texK, minuto: minuto, cvT: cvT, texT: tapete.material.map, halo: halo, letrero: letrero, fig: fig, giro: 0 };
    }
    function repintarRecepcion(tipo, v) {
      var p = v.partes, P = paleta();
      var viejo = p.cuerpo.geometry; p.cuerpo.geometry = cuerpoRecepcion(p.plan, P); viejo.dispose();
      p.halo.material.color.set(P.halo);
      dibujarCarta(p.cvC, tipo, true); p.texC.needsUpdate = true;
      dibujarCedula(p.cvL, tipo); p.texL.needsUpdate = true;
      dibujarLetrero(p.cvE, tipo); p.texE.needsUpdate = true;
      dibujarRotulo(p.cvR, tipo); p.texR.needsUpdate = true;
      p.minuto = dibujarReloj(p.cvK); p.texK.needsUpdate = true;
      dibujarTapete(p.cvT); p.texT.needsUpdate = true;
    }

    /* ---------- dónde: el muro, el piso por casillas y lo que no se debe tapar ---------- */
    function paredEn(rc, mallas, x, y, z, fx, fz, lejos) {
      rc.set(new THREE.Vector3(x, y, z), new THREE.Vector3(-fx, 0, -fz)); rc.far = lejos || 6;
      var h = rc.intersectObjects(mallas, false); return h.length ? h[0].distance : null;
    }
    function huellaRecepcion(R, ox, oz, fx, fz, tx, tz, L, k) {
      var rj = R.rej, G = R.G, u, v, i, prof = REC.prof * k;
      for (u = -L / 2; u <= L / 2 + 1e-6; u += G * 0.7) for (v = 0.9 * k; v <= prof + 1e-6; v += G * 0.7) {
        i = R.idx(ox + tx * u + fx * v, oz + tz * u + fz * v);
        if (i < 0 || rj.lleno[i]) return false;
      }
      var libres = 0, total = 0;                                /* al frente: donde se para quien llega */
      for (u = -L / 2 + 0.4 * k; u <= L / 2 - 0.4 * k + 1e-6; u += G) for (v = prof + 0.3 * k; v <= prof + 2.8 * k + 1e-6; v += G) {
        i = R.idx(ox + tx * u + fx * v, oz + tz * u + fz * v); total++;
        if (i >= 0 && !rj.lleno[i] && rj.dm[i] >= 0.45) libres++;
      }
      return total > 0 && libres / total >= 0.8;
    }
    function ubicarRecepcion(conf, R, E, lejos, rc, mallas, y0, k) {
      var yaw = (+conf.mirar || 0) * Math.PI / 180, fx = Math.sin(yaw), fz = Math.cos(yaw), tx = Math.cos(yaw), tz = -Math.sin(yaw);
      var sx = conf.x + fx * 3 * k, sz = conf.z + fz * 3 * k;
      var d0 = paredEn(rc, mallas, sx, y0 + 1.2 * k, sz, fx, fz, 9 * k);
      /* si cambió el edificio y el muro no está donde se esperaba: se busca más lejos y a otras alturas */
      if (d0 == null) [0.5, 2.0, 3.0].some(function (hh) { d0 = paredEn(rc, mallas, sx, y0 + hh * k, sz, fx, fz, 16 * k); return d0 != null; });
      if (d0 == null) { if (!conf.fijo) return null; d0 = 3 * k; }   /* fija: va donde dice data.js aunque no haya muro detrás */
      var bx = sx - fx * d0, bz = sz - fz * d0, A = 2.5 * k;
      /* FIJA (data.js: fijo: true): va exactamente en x, z, pegada al muro, con el largo que diga "largo"
         (o 4). Sirve cuando el muro libre es justo (entre una puerta y el plano, por ejemplo) y la
         búsqueda automática no la acomoda. Opcional: adelante: 0.15 = la separa del muro esos metros. */
      if (conf.fijo) {
        var Lf = Math.max(3, Math.min(18, +conf.largo || 4)) * k;   /* hasta 18 m: puede ir a lo largo de todo un muro */   /* fija puede ser más larga que las automáticas */
        var adel = (+conf.adelante || 0) * k;                         /* opcional: separarla del muro (p. ej. si hay un tablero con relieve) */
        bx += fx * adel; bz += fz * adel;
        return { x: bx, z: bz, yaw: yaw, L: Lf, atras: 0, fx: fx, fz: fz, tx: tx, tz: tz };
      }
      /* obras de este lado del muro (las del otro lado no cuentan) */
      var E2 = E.filter(function (e) { return (e.x - bx) * fx + (e.z - bz) * fz > -0.15 * k; });
      for (var li = 0; li < REC.largos.length; li++) {
        var L = REC.largos[li] * k;
        for (var j = 0; j <= 40; j++) {
          var desl = (j % 2 ? 1 : -1) * Math.ceil(j / 2) * 0.175 * k, cx = bx + tx * desl, cz = bz + tz * desl;   /* se desliza sobre el muro, del punto pedido hacia los lados */
          var cerca = 1e9, lejosM = -1e9, ok = true;
          for (var q = 0; q <= 6 && ok; q++) {
            var u = -L / 2 - 0.2 * k + (L + 0.4 * k) * q / 6, px = cx + tx * u + fx * A, pz = cz + tz * u + fz * A;
            for (var hh = 0; hh < 5; hh++) {                  /* también arriba: sin ventanas ni puertas detrás del casillero */
              var d = paredEn(rc, mallas, px, y0 + [0.3, 1.2, 2.2, 3.4, 4.4][hh] * k, pz, fx, fz, A + 1.5 * k);
              if (d == null || Math.abs(d - A) > 0.6 * k) { ok = false; break; }
              cerca = Math.min(cerca, d); lejosM = Math.max(lejosM, d);
            }
          }
          if (!ok || lejosM - cerca > 0.6 * k) continue;
          var ox = cx + fx * (A - cerca), oz = cz + fz * (A - cerca);
          if (R && !huellaRecepcion(R, ox, oz, fx, fz, tx, tz, L, k)) continue;
          var choca = false;
          for (var uu = -L / 2; uu <= L / 2 + 1e-6 && !choca; uu += 0.5 * k) for (var vv = 0; vv < 3 && !choca; vv++) {
            var wx = ox + tx * uu + fx * [0.3, 1.3, REC.prof][vv] * k, wz = oz + tz * uu + fz * [0.3, 1.3, REC.prof][vv] * k;
            if (chocaEstorbo(wx, wz, E2)) choca = true;
            else if (lejos.some(function (p) { return Math.hypot(p.x - wx, p.z - wz) < p.r; })) choca = true;
          }
          if (choca) continue;
          return { x: ox, z: oz, yaw: yaw, L: L, atras: (lejosM - cerca) / k, fx: fx, fz: fz, tx: tx, tz: tz };
        }
      }
      return null;
    }
    /* DESPEJAR: quita del modelo las piezas de adorno (nodos "adorno_…", nunca la arquitectura "adorno_arq_…")
       cuyo centro queda dentro del mueble. Se quitan pieza por pieza (cada maceta, cada figura), aunque en
       Blender estén juntas en un solo objeto. */
    function despejarFrente(o3, g, L, k, tipo) {
      g.updateMatrixWorld(true); o3.updateMatrixWorld(true);
      var inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), u0 = -L / 2 - 0.15, u1 = L / 2 + 0.15, v0 = -0.4, v1 = REC.prof + 0.4, y1 = 4.9;   /* el papel picado de arriba se queda */
      var dentro = function (p) { return p.x > u0 && p.x < u1 && p.z > v0 && p.z < v1 && p.y > -0.2 && p.y < y1; };
      var quitadas = [], P = new THREE.Vector3();
      function adorno(m) {
        for (var o = m; o && o !== o3; o = o.parent) {
          var n = o.name || '';
          if (/^adorno[_\s.-]*arq/i.test(n) || /muro|piso|techo|museo$/i.test(n)) return '';
          if (/^adorno[_\s.-]/i.test(n)) return n;
        }
        return '';
      }
      var mallasA = [];
      o3.traverse(function (m) { if (m.isMesh && m.geometry && m.geometry.attributes.position && adorno(m)) mallasA.push(m); });
      mallasA.forEach(function (m) {
        var geo = m.geometry, pos = geo.attributes.position, idx = geo.index, nV = pos.count;
        if (!geo.boundingBox) geo.computeBoundingBox();
        var bb = geo.boundingBox, toca = false;                   /* ¿la caja de la pieza toca el mueble? */
        for (var c = 0; c < 8 && !toca; c++) {
          P.set(c & 1 ? bb.max.x : bb.min.x, c & 2 ? bb.max.y : bb.min.y, c & 4 ? bb.max.z : bb.min.z).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
          if (P.x > u0 - 3 && P.x < u1 + 3 && P.z > v0 - 3 && P.z < v1 + 3) toca = true;
        }
        if (!toca || (geo.groups && geo.groups.length > 1)) return;   /* (con varios materiales en una malla no se toca) */
        /* piezas: vértices unidos por triángulos (y por estar en el mismo lugar, aunque estén repetidos) */
        var padre = new Int32Array(nV), clave = {}, i;
        for (i = 0; i < nV; i++) padre[i] = i;
        function raiz(a) { while (padre[a] !== a) { padre[a] = padre[padre[a]]; a = padre[a]; } return a; }
        function unir(a, b) { a = raiz(a); b = raiz(b); if (a !== b) padre[a] = b; }
        for (i = 0; i < nV; i++) {
          var kk = Math.round(pos.getX(i) * 2000) + ',' + Math.round(pos.getY(i) * 2000) + ',' + Math.round(pos.getZ(i) * 2000);
          if (clave[kk] != null) unir(i, clave[kk]); else clave[kk] = i;
        }
        var nT = idx ? idx.count / 3 : nV / 3, t, a0, a1, a2;
        for (t = 0; t < nT; t++) {
          a0 = idx ? idx.getX(t * 3) : t * 3; a1 = idx ? idx.getX(t * 3 + 1) : t * 3 + 1; a2 = idx ? idx.getX(t * 3 + 2) : t * 3 + 2;
          unir(a0, a1); unir(a1, a2);
        }
        var suma = {};
        for (i = 0; i < nV; i++) {
          var r = raiz(i), sm = suma[r] || (suma[r] = [0, 0, 0, 0]);
          sm[0] += pos.getX(i); sm[1] += pos.getY(i); sm[2] += pos.getZ(i); sm[3]++;
        }
        var fuera = {}, cuantas = 0;
        Object.keys(suma).forEach(function (r) {
          var sm = suma[r]; P.set(sm[0] / sm[3], sm[1] / sm[3], sm[2] / sm[3]).applyMatrix4(m.matrixWorld).applyMatrix4(inv);
          if (dentro(P)) { fuera[r] = true; cuantas++; }
        });
        if (!cuantas) return;
        var nuevo = [];
        for (t = 0; t < nT; t++) {
          a0 = idx ? idx.getX(t * 3) : t * 3;
          if (fuera[raiz(a0)]) continue;
          nuevo.push(a0, idx ? idx.getX(t * 3 + 1) : t * 3 + 1, idx ? idx.getX(t * 3 + 2) : t * 3 + 2);
        }
        var g2 = geo.clone();                                       /* la geometría puede ser compartida: se edita una copia */
        g2.setIndex(nV > 65535 ? new THREE.Uint32BufferAttribute(nuevo, 1) : new THREE.Uint16BufferAttribute(nuevo, 1));
        m.geometry = g2; g2.computeBoundingSphere(); g2.computeBoundingBox();
        if (!nuevo.length) m.visible = false;
        quitadas.push(adorno(m) + ' (' + cuantas + ')');
      });
      if (quitadas.length) console.info('[Cartas] Para que cupiera la recepción de «' + NOMBRE[tipo] + '» se quitaron piezas de adorno: ' + quitadas.join(', ') + '. Para dejarlas, pon despejar: false en su lugar de cartas (data.js).');
    }
    function colocarRecepcion(o3, tipo, ub, y0, conf, k, rc, mallas, desde) {
      /* lado de quien atiende: el que diga data.js; si no, hacia donde apareces (para que te reciba) */
      var lado = 1;
      if (conf.figuraLado === 'izquierda' || conf.figuraLado === 'derecha') lado = conf.figuraLado === 'izquierda' ? -1 : 1;
      else if (desde && Math.hypot(desde.x - ub.x, desde.z - ub.z) < 25 * k) lado = ((desde.x - ub.x) * ub.tx + (desde.z - ub.z) * ub.tz) >= 0 ? 1 : -1;
      var L = ub.L / k, a = lado * (L / 2 - REC.zonaFig);
      var libreA = lado > 0 ? -L / 2 : a, libreB = lado > 0 ? a : L / 2;                                /* la parte sin la figura */
      var anchoV = Math.min(REC.anchoV, libreB - libreA - 0.2), uV = (libreA + libreB) / 2, uC = lado * (L / 2 - 0.97);
      /* cuánto muro libre hay arriba del casillero (sin cornisas, ventanas ni el techo encima) */
      var alto = 6.4, A = 2.5 * k, px = ub.x + ub.tx * uC * k + ub.fx * A, pz = ub.z + ub.tz * uC * k + ub.fz * A;
      for (var hy = 2.5; hy <= 6.4; hy += 0.2) {
        var d = paredEn(rc, mallas, px, y0 + hy * k, pz, ub.fx, ub.fz, A + 1.5 * k);
        if (d == null || d < A - 0.25 * k) { alto = hy - 0.1; break; }
      }
      rc.set(new THREE.Vector3(px - ub.fx * (A - 0.4 * k), y0 + 3 * k, pz - ub.fz * (A - 0.4 * k)), new THREE.Vector3(0, 1, 0)); rc.far = 8 * k;
      var ht = rc.intersectObjects(mallas, false); if (ht.length) alto = Math.min(alto, (ht[0].point.y - y0) / k - 0.12);
      var hc = Math.max(1.25, Math.min(2.1, alto - 2.5 - 0.8)), filas = Math.max(3, Math.min(5, Math.round((hc - 0.08) / 0.4)));
      var plan = { tipo: tipo, L: L, lado: lado, uV: uV, zV: 1.78, anchoV: anchoV, uF: lado * (L / 2 - 1.0), uC: uC, atras: Math.min(0.6, ub.atras || 0),
        hc: hc, filas: filas, reloj: alto >= 2.5 + hc + 0.75 + 0.85, rotulo: alto >= 2.5 + hc + 0.72,
        flores: (libreB - libreA - anchoV) / 2 >= 0.42, figura: conf.figura === false ? null : (typeof conf.figura === 'string' ? conf.figura : FIG_DE[tipo]) };
      /* SALA 1, recepción de bienvenida (noviembre 2026): quien atiende va donde estaba la carta y la vitrina
         de la carta va donde estaba quien atiende (a la misma altura de siempre, sobre el mostrador) */
      /* … y quien atiende NO se pone al centro (ahí tapaba el plano del recorrido, que cuelga arriba del mostrador):
         se va al otro extremo, junto al florero de alcatraces, que se queda en su lugar de siempre */
      if (tipo === 'introduccion' && +salaId() === 1) {
        plan.uV = plan.uF;                                   /* la carta, al extremo donde estaba quien atiende */
        plan.anchoV = Math.min(plan.anchoV, 2 * (L / 2 - Math.abs(plan.uV)) - 0.1, REC.anchoV);
        plan.uF = -lado * (L / 2 - 0.95);                    /* quien atiende, al otro extremo (fuera del plano) */
        plan.flores = true;                                  /* el florero sigue en su lugar */
      }
      var partes = armarRecepcion(tipo, plan), g = partes.grupo;
      var quat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ub.yaw);
      g.position.set(ub.x, y0, ub.z); g.quaternion.copy(quat); g.scale.setScalar(k);
      /* las recepciones extra (y las que digan despejar: true) quitan los adornos sueltos del modelo que quedarían
         dentro del mueble (una maceta, una figura): data.js → despejar: false los deja */
      if (conf.despejar === true || (esExtra(tipo) && conf.despejar !== false)) { try { despejarFrente(o3, g, L, k, tipo); } catch (eD) { console.warn('[Cartas] No se pudo despejar el lugar de la recepción:', eD); } }
      var ent = document.createElement('a-entity');
      ent.id = 'vitrina-' + tipo;
      ent.setAttribute('colisionable', 'excluir: nocol, sincol');
      escenaRef.appendChild(ent);
      ent.setObject3D('mesh', g);
      ent.object3D.name = 'vitrina-recepcion-' + tipo;                                                  /* las bancas y la vida cotidiana no se le juntan */
      g.updateMatrixWorld(true);
      function aMundo(u, y, z) { return new THREE.Vector3(u, y, z).applyMatrix4(g.matrixWorld); }
      var centroV = aMundo(plan.uV, REC.alto + 0.3, plan.zV);
      var ancla = new THREE.Object3D(); ancla.position.copy(centroV); ancla.quaternion.copy(quat); ancla.updateMatrixWorld(true);
      var item = { __id: 'carta:' + tipo, titulo: NOMBRE[tipo], tipo: 'carta', esCarta: true, descripcion: '' };
      var el = { __esCarta: true, __tipo: tipo, object3D: ancla, dataset: {}, __obra: { item: item, indice: -1, punto: 'recepcion', caja: { h: 1.8 * k }, seccion: 0, tipoPunto: 'carta', ordenPunto: -1 } };
      var caja3 = new THREE.Box3();
      [[-1, 0, -0.65], [1, 0, -0.65], [-1, 0.95, 0.75], [1, 0.95, 0.75]].forEach(function (q) { caja3.expandByPoint(aMundo(plan.uV + q[0] * (plan.anchoV / 2 + 0.1), REC.alto - 0.1 + q[1], plan.zV + q[2])); });
      var centroM = aMundo(0, 0, REC.prof / 2);
      /* lo que nadie más debe ocupar (bancas, gato, gente de la época, vitrola, panadero): el mueble y el lugar para leer */
      var zonas = [];
      for (var zu = -L / 2; zu <= L / 2 + 1e-6; zu += Math.max(0.8, L / Math.ceil(L / 1.2))) {
        var z1 = aMundo(zu, 0, REC.prof / 2), z2 = aMundo(zu, 0, REC.prof + 1.5);
        zonas.push({ x: z1.x, z: z1.z, r: 1.6 * k }, { x: z2.x, z: z2.z, r: 1.6 * k });
      }
      var fr = aMundo(0, 0, REC.prof + 1.0);
      V[tipo] = { ent: ent, el: el, partes: partes, caja: caja3, pos: new THREE.Vector3(centroM.x, y0, centroM.z), rec: true, zonas: zonas, frente: { x: fr.x, y: y0, z: fr.z } };
      registrar(tipo);
      if (DEPURAR) console.log('[Cartas] Recepción (' + NOMBRE[tipo].toLowerCase() + ') en x ' + ub.x.toFixed(2) + ', z ' + ub.z.toFixed(2) + ' · largo ' + ub.L.toFixed(1) + ' (pedido: x ' + conf.x + ', z ' + conf.z + ')');
    }
    /* la figura: respira, escribe, voltea a ver a quien se acerca (con el cuerpo, poquito) */
    var vRec = null, tRecAnt = 0;
    function animarRecepcion(t) {
      var dt = tRecAnt ? Math.min(0.1, (t - tRecAnt) / 1000) : 0; tRecAnt = t;
      var quieto = typeof pocoMovimiento === 'function' && pocoMovimiento(), sinA = sinAdornosRec();
      var jug = document.getElementById('player'); if (!jug) return;
      vRec = vRec || new THREE.Vector3();
      Object.keys(V).forEach(function (k) {
        var v = V[k]; if (!v || !v.rec || !v.partes.fig) return;
        var f = v.partes.fig, p = v.partes;
        if (f.visible === sinA) f.visible = !sinA;
        if (!f.visible) return;
        if (S3D.EnVista && !S3D.EnVista.objeto(p.grupo)) return;          /* quien atiende solo se mueve si lo ves */
        jug.object3D.getWorldPosition(vRec);
        var d = Math.hypot(vRec.x - v.pos.x, vRec.z - v.pos.z), esc = p.grupo.scale.x || 1;
        if (d > 30 * esc) return;
        if (!quieto) f.userData.u.t.value += dt;
        p.grupo.worldToLocal(vRec);
        var meta = d < 12 * esc ? Math.max(-0.6, Math.min(0.6, Math.atan2(vRec.x - f.position.x, vRec.z - f.position.z))) : 0;
        var antes = p.giro; p.giro += (meta - p.giro) * Math.min(1, dt * (quieto ? 30 : 2.2));
        if (Math.abs(p.giro - antes) > 1e-4) f.rotation.y = p.giro;
        if (d < 14 * esc && !quieto) actividad(150);
      });
    }

    /* ADORNOS DE LA SECCIÓN alrededor de una vitrina sola (data.js → cartas.seccionN: { …, adornos: "muertos" }).
       Pocas piezas, para que se note de qué sección es sin saturar: van en el grupo de la vitrina (se mueven con ella). */
    function adornar(g, tema) {
      if (tema !== 'muertos') return;
      var mats = {};
      function M(c) { return mats[c] || (mats[c] = new THREE.MeshLambertMaterial({ color: c })); }
      function E(c) { return mats['e' + c] || (mats['e' + c] = new THREE.MeshBasicMaterial({ color: c, toneMapped: false })); }
      function malla(geo, mat, x, y, z) { var m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.name = 'sincol_adorno'; g.add(m); return m; }
      var esf = new THREE.SphereGeometry(1, 8, 6), cil = new THREE.CylinderGeometry(1, 1, 1, 10);
      /* flores de cempasúchil (todas en una sola malla de instancias) */
      var flores = [], petalos = [];
      function flor(x, y, z, r) { flores.push([x, y, z, r]); }
      /* el arco de cempasúchil sobre la vitrina */
      for (var k = 0; k <= 34; k++) {
        var t = Math.PI * k / 34, x = -Math.cos(t) * 1.25, y = 2.0 + Math.sin(t) * 1.2;
        for (var j = 0; j < 3; j++) flor(x + (Math.random() - 0.5) * 0.1, y + (Math.random() - 0.5) * 0.1, -0.55 + (Math.random() - 0.5) * 0.12, 0.075 + Math.random() * 0.02);
      }
      [-1.25, 1.25].forEach(function (x) { var c = malla(cil, M('#7a5a2a'), x, 1.0, -0.55); c.scale.set(0.025, 2.0, 0.025); });   /* carrizos del arco */
      /* una olla de barro con su ramo a cada lado */
      [-1.45, 1.45].forEach(function (x) {
        var o = malla(esf, M('#9a4a22'), x, 0.32, 0.15); o.scale.set(0.3, 0.32, 0.3);
        var b = malla(cil, M('#9a4a22'), x, 0.66, 0.15); b.scale.set(0.17, 0.12, 0.17);
        for (var j = 0; j < 14; j++) flor(x + (Math.random() - 0.5) * 0.4, 0.82 + Math.random() * 0.4, 0.15 + (Math.random() - 0.5) * 0.4, 0.07 + Math.random() * 0.025);
      });
      /* veladoras en el piso, al frente */
      [[-0.75, 1.0], [-0.95, 1.25], [0.78, 1.05], [0.98, 1.3]].forEach(function (q) {
        var v = malla(cil, M('#b2241b'), q[0], 0.11, q[1]); v.scale.set(0.07, 0.22, 0.07);
        var f = malla(esf, E('#ffb347'), q[0], 0.27, q[1]); f.scale.set(0.025, 0.055, 0.025);
      });
      /* dentro del vidrio, junto a la carta: una calaverita de azúcar y un pan de muerto */
      var cal = malla(esf, M('#f6f2ea'), -0.62, 1.99, 0.33); cal.scale.set(0.09, 0.085, 0.085);
      [-0.66, -0.58].forEach(function (x) { var o = malla(esf, M('#d6338a'), x, 2.0, 0.405); o.scale.setScalar(0.022); });
      var pan = malla(esf, M('#c4843f'), -0.62, 1.95, -0.33); pan.scale.set(0.15, 0.07, 0.15);
      [0, Math.PI / 2].forEach(function (r) { var h = malla(new THREE.BoxGeometry(0.24, 0.03, 0.035), M('#9e5a22'), -0.62, 2.0, -0.33); h.rotation.y = r; });
      /* pétalos sueltos alrededor (no es alfombra) */
      for (var p = 0; p < 70; p++) {
        var a = Math.random() * Math.PI * 2, r = 1.25 + Math.random() * 0.9;
        petalos.push([Math.sin(a) * r * 1.1, 0.012, Math.cos(a) * r * 0.85 + 0.35, Math.random() * Math.PI]);
      }
      var mF = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), M('#f28a0c'), flores.length);
      var mt = new THREE.Matrix4(), q0 = new THREE.Quaternion(), vs = new THREE.Vector3(), vp = new THREE.Vector3();
      flores.forEach(function (f, i) { vp.set(f[0], f[1], f[2]); vs.set(f[3], f[3] * 0.75, f[3]); mt.compose(vp, q0, vs); mF.setMatrixAt(i, mt); });
      mF.name = 'sincol_flores'; g.add(mF);
      var mP = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.008, 0.045), M('#f07d0a'), petalos.length), qr = new THREE.Quaternion(), eje = new THREE.Vector3(0, 1, 0);
      petalos.forEach(function (f, i) { vp.set(f[0], f[1], f[2]); qr.setFromAxisAngle(eje, f[3]); mt.compose(vp, qr, vs.set(1, 1, 1)); mP.setMatrixAt(i, mt); });
      mP.name = 'sincol_petalos'; g.add(mP);
    }
    function colocarUna(o3, tipo, pos, quat) {
      var partes = armar(tipo), g = partes.grupo;
      g.position.copy(pos); g.quaternion.copy(quat);
      try { var cfA = (Museo.sala && Museo.sala.cartas || {})[tipo]; if (cfA && cfA.adornos) adornar(g, cfA.adornos); } catch (eA) { console.warn('[Cartas] Adornos de la vitrina:', eA); }
      var ent = document.createElement('a-entity');
      ent.id = 'vitrina-' + tipo;
      ent.setAttribute('colisionable', 'excluir: nocol, sincol');
      escenaRef.appendChild(ent);
      ent.setObject3D('mesh', g);
      /* ancla para la guía: frente a la carta, mirando hacia quien llega (+Z) */
      var ancla = new THREE.Object3D(); ancla.position.set(pos.x, pos.y + 2.2, pos.z); ancla.quaternion.copy(quat); ancla.updateMatrixWorld(true);
      var item = { __id: 'carta:' + tipo, titulo: NOMBRE[tipo], tipo: 'carta', esCarta: true, descripcion: '' };
      var el = { __esCarta: true, __tipo: tipo, object3D: ancla, dataset: {}, __obra: { item: item, indice: -1, punto: 'vitrina', caja: { h: 2.4 }, seccion: 0, tipoPunto: 'carta', ordenPunto: -1 } };
      var caja3 = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(pos.x, pos.y + 1.5, pos.z), new THREE.Vector3(2.2, 3.2, 2.2));
      V[tipo] = { ent: ent, el: el, partes: partes, caja: caja3, pos: pos.clone() };
      registrar(tipo);
    }
    /* ---------- lugar libre con la rejilla de la sala (el mismo plano por casillas que usan las huellas
       y los adornos): la vitrina cabe sin tocar muros, deja espacio al frente para leer y no se junta
       con cuadros (ni con el lugar frente a ellos), el plano, las maquetas ni el lugar donde apareces ---------- */
    var HUELLA = { medio: 1.05, fondo: 0.75, frenteDe: 1.0, frenteA: 3.0, frenteMedio: 0.8 };
    function estorbos(o3, paraRecepcion) {
      var L = [], v = new THREE.Vector3(), q = new THREE.Quaternion();
      (Museo.obras || []).forEach(function (el) {
        if (!el || !el.object3D) return;
        el.object3D.getWorldPosition(v); el.object3D.getWorldQuaternion(q);
        var n = new THREE.Vector3(0, 0, 1).applyQuaternion(q); n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();
        L.push({ x: v.x, z: v.z, nx: n.x, nz: n.z, hondo: 2.2, ancho: 1.1, radio: 1.8 });
      });
      (typeof MAQUETAS_GUIA !== 'undefined' ? MAQUETAS_GUIA : []).forEach(function (mq) { var p = mq.object3D.position; L.push({ x: p.x, z: p.z, radio: 3.2 }); });
      var em = buscarEmpty(o3, ['puntomapa']);
      if (em) {
        em.getWorldPosition(v); em.getWorldQuaternion(q); var nm = new THREE.Vector3(0, 0, 1).applyQuaternion(q); nm.y = 0; nm.normalize();
        if (paraRecepcion) {                                  /* el mostrador puede ir a un lado del plano, nunca delante */
          var es = new THREE.Vector3(); em.getWorldScale(es);
          L.push({ x: v.x, z: v.z, nx: nm.x, nz: nm.z, hondo: 4.2, ancho: Math.abs(es.x) + 0.3, radio: 1.0 });
        } else L.push({ x: v.x, z: v.z, nx: nm.x, nz: nm.z, hondo: 4.2, ancho: 2.8, radio: 2.4 });
      }
      return L;
    }
    function chocaEstorbo(x, z, E) {
      for (var i = 0; i < E.length; i++) {
        var e = E[i], dx = x - e.x, dz = z - e.z;
        if (Math.hypot(dx, dz) < e.radio) return true;
        if (e.nx != null) {                                   /* el lugar donde se para la gente a mirar */
          var fr = dx * e.nx + dz * e.nz, la = Math.abs(dx * -e.nz + dz * e.nx);
          if (fr > -0.3 && fr < e.hondo + 1.0 && la < e.ancho + 1.0) return true;
        }
      }
      return false;
    }
    function cabe(R, x, z, yaw) {
      var rj = R.rej, G = R.G, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = Math.cos(yaw), lz = -Math.sin(yaw), u, v, i;
      for (u = -HUELLA.medio; u <= HUELLA.medio + 1e-6; u += G * 0.8) for (v = -HUELLA.fondo; v <= HUELLA.fondo + 1e-6; v += G * 0.8) {
        i = R.idx(x + lx * u + fx * v, z + lz * u + fz * v);
        if (i < 0 || rj.lleno[i] || rj.dm[i] < 0.2) return false;
      }
      var libres = 0, total = 0;                              /* al frente: donde se para quien lee */
      for (u = -HUELLA.frenteMedio; u <= HUELLA.frenteMedio + 1e-6; u += G) for (v = HUELLA.frenteDe; v <= HUELLA.frenteA + 1e-6; v += G) {
        i = R.idx(x + lx * u + fx * v, z + lz * u + fz * v); total++;
        if (i >= 0 && !rj.lleno[i] && rj.dm[i] >= 0.5) libres++;
      }
      return total > 0 && libres / total >= 0.85;
    }
    function abierto(R, x, z, yaw) {                         /* cuánto espacio libre hay al frente */
      var fx = Math.sin(yaw), fz = Math.cos(yaw), d = 0;
      for (; d < 8; d += R.G) { var i = R.idx(x + fx * (1 + d), z + fz * (1 + d)); if (i < 0 || R.rej.lleno[i]) break; }
      return d;
    }
    function buscarLugar(R, meta, op) {
      var E = op.estorbos, mejor = null;
      for (var r = 0; r <= 7.5 && !mejor; r += 0.35) {
        var n = r < 0.01 ? 1 : Math.max(6, Math.round(2 * Math.PI * r / 0.35));
        for (var k = 0; k < n && !mejor; k++) {
          var a = k / n * Math.PI * 2, x = meta.x + Math.cos(a) * r, z = meta.z + Math.sin(a) * r;
          if (op.lejosDe && op.lejosDe.some(function (p) { return Math.hypot(p.x - x, p.z - z) < p.r; })) continue;
          if (chocaEstorbo(x, z, E)) continue;
          var yaws = [];
          if (op.mirarA) yaws.push(Math.atan2(op.mirarA.x - x, op.mirarA.z - z));
          for (var g = 0; g < 8; g++) yaws.push(g * Math.PI / 4);
          if (!op.mirarA) yaws.sort(function (y1, y2) { return abierto(R, x, z, y2) - abierto(R, x, z, y1); });
          for (var w = 0; w < yaws.length; w++) if (cabe(R, x, z, yaws[w])) { mejor = { x: x, z: z, yaw: yaws[w] }; break; }
        }
      }
      return mejor;
    }
    function metaDe(conf, desde, adelante) {
      if (!conf) return null;
      if (conf === 'aparicion' || conf.donde === 'aparicion') return { x: desde.x + adelante.x * 2.2, z: desde.z + adelante.z * 2.2, junto: true };
      if (typeof conf.x === 'number' && typeof conf.z === 'number') return { x: conf.x, z: conf.z, mirar: typeof conf.mirar === 'number' ? conf.mirar : null };
      return null;
    }
    function crear(modeloEl, sala) {
      if (!modeloEl || !sala || listo) return;
      var confs0 = (sala.cartas && typeof sala.cartas === 'object') ? sala.cartas : {};
      var tipos = ['introduccion', 'cierre'].filter(function (t) { return !!textoDe(t); });
      /* las recepciones extra solo van donde data.js dice (cartas.contextualizacion, cartas.seccion1…) */
      Object.keys(confs0).forEach(function (t) {
        if (!esExtra(t)) return;
        var cf = confs0[t];
        if (!cf || typeof cf !== 'object' || typeof cf.x !== 'number' || typeof cf.z !== 'number') return;
        prepararExtra(t);
        if (textoDe(t)) tipos.push(t);
        else console.info('[Cartas] «' + NOMBRE[t] + '» tiene lugar en cartas pero no tiene texto en data.js: no se arma.');
      });
      if (!tipos.length) return;
      var o3 = modeloEl.getObject3D('mesh'); if (!o3) return;
      escenaRef = modeloEl.sceneEl; listo = true; buscando = true;
      o3.updateMatrixWorld(true);
      var jug = document.getElementById('player'), desde = new THREE.Vector3();
      if (jug) desde.set(jug.object3D.position.x, 0, jug.object3D.position.z);
      /* hacia dónde mira quien aparece (giro inicial de la sala) */
      var giro = (+CONFIG.giroInicial || 0) * Math.PI / 180, adelante = new THREE.Vector3(-Math.sin(giro), 0, -Math.cos(giro));
      try { var lc = escenaRef.camera && escenaRef.camera.el && escenaRef.camera.el.components['look-controls']; if (lc && lc.yawObject && Math.abs(lc.yawObject.rotation.y) > 0.01) { var yw = lc.yawObject.rotation.y; adelante.set(-Math.sin(yw), 0, -Math.cos(yw)); } } catch (e) {}
      var rc = new THREE.Raycaster(), mallas = mallasDe(o3);
      /* el piso donde apareces: desde la altura de los ojos hacia abajo */
      var ojosY = jug ? jug.object3D.position.y : 3.2;
      var y0 = pisoEn(rc, mallas, desde.x, desde.z, ojosY - 1.5); desde.y = y0 == null ? 0 : y0;
      var confs = (sala.cartas && typeof sala.cartas === 'object') ? sala.cartas : {};
      var caminante = jug && jug.getAttribute('caminante'), kRec = Math.max(0.6, ((caminante && +caminante.alturaOjos) || 3.2) / 1.6) / 2;
      var pendientes = [];
      /* 1) con empty en el modelo: exacto, como lo pusiste en Blender */
      tipos.forEach(function (tipo) {
        try {
          var nombres = tipo === 'introduccion' ? ['puntocarta', 'puntocarta1', 'puntocartabienvenida', 'puntocartaintroduccion'] : tipo === 'cierre' ? ['puntocartacierre', 'puntocarta2', 'puntocartadespedida'] : ['puntocarta' + tipo.toLowerCase()];
          var e = buscarEmpty(o3, nombres);
          if (!e) { pendientes.push(tipo); return; }
          var pos = new THREE.Vector3(), quat = new THREE.Quaternion();
          e.getWorldPosition(pos); e.getWorldQuaternion(quat);
          var yy = pisoEn(rc, mallas, pos.x, pos.z, pos.y); if (yy != null) pos.y = yy;
          var fz = new THREE.Vector3(0, 0, 1).applyQuaternion(quat); fz.y = 0; fz.normalize();
          quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(fz.x, fz.z));
          colocarUna(o3, tipo, pos, quat);
        } catch (er) { console.warn('[Cartas] No se pudo armar la ' + NOMBRE[tipo].toLowerCase() + ':', er); }
      });
      if (!pendientes.length) { buscando = false; enlazar(); bucle(); return; }
      /* 2) sin empty: se espera a que la sala tenga su plano por casillas y se busca el lugar libre
            más cercano a lo que pide data.js (cartas: { introduccion: "aparicion", cierre: { x, z } }) */
      var intentos = 0;
      (function esperar() {
        var R = typeof Huellas !== 'undefined' && Huellas.rejilla ? Huellas.rejilla() : null;
        /* con la pantalla de carga puesta se revisa seguido: la recepción sale junto con el edificio */
        var cargando = (function () { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); })();
        if (!R || !R.rej) { if (++intentos < (cargando ? 220 : 80)) { setTimeout(esperar, cargando ? 120 : 400); return; } R = null; }
        var E = R ? estorbos(o3) : [];
        pendientes.forEach(function (tipo) {
          try {
            var meta = metaDe(confs[tipo], desde, adelante), pos = null, quat = new THREE.Quaternion(), yaw = null;
            if (!meta) {                                      /* sin indicación: bienvenida junto a donde apareces; despedida junto a ella */
              meta = tipo === 'cierre' && V.introduccion ? { x: V.introduccion.pos.x, z: V.introduccion.pos.z } : { x: desde.x + adelante.x * 3, z: desde.z + adelante.z * 3, junto: true };
            }
            var cf = confs[tipo];
            if (cf && typeof cf === 'object' && cf.recepcion && typeof cf.x === 'number' && typeof cf.z === 'number') {
              /* una recepción con la vitrina metida en el mostrador */
              var lejosR = [{ x: desde.x, z: desde.z, r: 2.8 * kRec }];
              Object.keys(V).forEach(function (t) { if (V[t] && V[t].pos) lejosR.push({ x: V[t].pos.x, z: V[t].pos.z, r: 3.2 * kRec }); });
              var ubR = ubicarRecepcion(cf, R, R ? estorbos(o3, true) : [], lejosR, rc, mallas, desde.y, kRec);
              if (ubR) {
                var yR = pisoEn(rc, mallas, ubR.x + ubR.fx * 1.5 * kRec, ubR.z + ubR.fz * 1.5 * kRec, desde.y);
                colocarRecepcion(o3, tipo, ubR, yR == null ? desde.y : yR, cf, kRec, rc, mallas, desde);
                return;
              }
              console.warn('[Cartas] No cupo la recepción en x ' + cf.x + ', z ' + cf.z + ' (muro parejo, piso libre y espacio al frente). Se pone solo la vitrina en el lugar libre más cercano.');
            }
            if (R) {
              var lejos = [{ x: desde.x, z: desde.z, r: 2.8 }];   /* que no aparezcas encima de ella */
              Object.keys(V).forEach(function (t) { if (V[t] && V[t].pos) lejos.push({ x: V[t].pos.x, z: V[t].pos.z, r: 2.6 }); });
              var hallado = buscarLugar(R, meta, { estorbos: E, lejosDe: lejos, mirarA: meta.junto ? desde : null });
              if (hallado) {
                var yy = pisoEn(rc, mallas, hallado.x, hallado.z, desde.y);
                pos = new THREE.Vector3(hallado.x, yy == null ? desde.y : yy, hallado.z);
                yaw = meta.mirar != null ? meta.mirar * Math.PI / 180 : hallado.yaw;
              }
            }
            if (!pos) { pos = lugarLibre(o3, desde, adelante, Object.keys(V).map(function (t) { return V[t].pos; })); if (pos) yaw = Math.atan2(desde.x - pos.x, desde.z - pos.z); }
            if (!pos) { console.warn('[Cartas] No encontré un lugar libre para la ' + NOMBRE[tipo].toLowerCase() + '. Agrega un empty "' + (tipo === 'introduccion' ? 'Punto_carta' : 'Punto_carta_cierre') + '" en el modelo. Se seguirá leyendo como hoja.'); return; }
            quat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw);
            colocarUna(o3, tipo, pos, quat);
            if (DEPURAR) console.log('[Cartas] ' + NOMBRE[tipo] + ' en x ' + pos.x.toFixed(2) + ', z ' + pos.z.toFixed(2) + ' (pedido: x ' + meta.x.toFixed(2) + ', z ' + meta.z.toFixed(2) + ')');
          } catch (er) { console.warn('[Cartas] No se pudo armar la ' + NOMBRE[tipo].toLowerCase() + ':', er); }
        });
        buscando = false;
        if (Object.keys(V).length) { enlazar(); bucle(); }
      })();
    }

    /* ---------- leerla ---------- */
    function abrir(tipo, despues) {
      if (!V[tipo]) return;
      if (esExtra(tipo)) {                                          /* contextualización o introducción de una sección */
        var dx = textoDe(tipo); if (!dx) return;
        var nx = numSeccion(tipo);
        S3D.Textos.abrir(tipo, {
          datos: dx, etiqueta: nx ? 'Sección ' + nx + (nombreSeccion(nx) ? ' · ' + nombreSeccion(nx) : '') : 'Contextualización',
          boton: despues ? 'Comenzar el recorrido' : 'Volver a la sala',
          alCerrar: function () { marcar(tipo); estado(); if (despues) despues(); }
        });
        return;
      }
      /* La carta de despedida ya NO está sellada: se puede leer en cualquier momento,
         y siempre trae el botón «Ver los créditos». */
      var primera = !leida(tipo), esCierre = tipo === 'cierre';
      S3D.Textos.abrir(tipo, {
        boton: despues ? 'Comenzar el recorrido' : esCierre ? 'Ver los créditos' : 'Volver a la sala',
        alCerrar: function (seguir) {
          /* la de despedida solo cuenta como "leída" al final, para que la flecha siga llevando a ella al terminar */
          if (!esCierre || completa()) marcar(tipo);
          estado();
          if (despues) { despues(); return; }
          if (tipo === 'introduccion' && primera) {
            if (V.contextualizacion && !leida('contextualizacion')) mostrarAviso('Antes de comenzar, lee la contextualización: es la otra recepción de este mismo cuarto (la que tiene la carta «Contextualización»).', 6000, { titulo: 'Contextualización' });
            else mostrarAviso('¡Bienvenida, bienvenido! Ahora sí: la flecha de arriba te lleva a la primera estación.', 4800, { titulo: 'Comienza el recorrido' });
          }
          if (esCierre && seguir && typeof Escena !== 'undefined' && Escena.creditos) setTimeout(function () { Escena.creditos(); }, 400);
        }
      });
    }
    function llevarYLeer(tipo, despues) {
      var v = V[tipo]; if (!v) { if (despues) despues(); return; }
      Recorrido.colocar(v.el); actividad(900);
      setTimeout(function () { abrir(tipo, despues); }, 900);
    }
    /* lo primero de la sala, en orden: la bienvenida y luego la contextualización */
    function primeras(despues) {
      if (pendiente('introduccion')) { llevarYLeer('introduccion', function () { if (pendiente('contextualizacion')) llevarYLeer('contextualizacion', despues); else despues(); }); return; }
      if (pendiente('contextualizacion')) { llevarYLeer('contextualizacion', despues); return; }
      despues();
    }
    /* el recorrido guiado y "seguir donde me quedé" pasan primero por la carta de bienvenida */
    function enlazar() {
      if (enlazar.hecho || typeof Recorrido === 'undefined') return; enlazar.hecho = true;
      var ini = Recorrido.iniciar, cont = Recorrido.continuar;
      Recorrido.iniciar = function (x) {
        if (x && x.__esCarta) { llevarYLeer(x.__tipo, null); return; }
        if ((x == null || x === 0) && (pendiente('introduccion') || pendiente('contextualizacion'))) { primeras(function () { ini(0); }); return; }
        return ini.apply(this, arguments);
      };
      Recorrido.continuar = function () {
        if (pendiente('introduccion') || pendiente('contextualizacion')) { primeras(function () { cont(); }); return; }
        if (pendiente('cierre')) { llevarYLeer('cierre', null); return; }
        return cont.apply(this, arguments);
      };
    }

    /* ---------- apuntarla con la mira y abrirla (E, clic, toque o el botón "Ver obra") ---------- */
    var vO = null, vD = null, vH = null, rayoT = null;
    function quien(o, d) {
      var mejor = null, dm = 9;
      Object.keys(V).forEach(function (t) {
        var v = V[t]; if (!v || !v.caja) return;
        var hit = rayoT.ray.intersectBox(v.caja, vH);
        if (!hit) return;
        var dist = o.distanceTo(hit);
        if (dist < dm && !(Museo.mapaTapaRayo && Museo.mapaTapaRayo(o, d, dist))) { dm = dist; mejor = t; }
      });
      return mejor;
    }
    function mostrarPista(tipo) {
      if (!pista) {
        pista = document.createElement('div'); pista.className = 'pl-pista mm-carta-pista'; pista.setAttribute('aria-hidden', 'true');
        document.body.appendChild(pista);
      }
      if (tipo) pista.innerHTML = (ESTA_TACTIL ? '<kbd>☝</kbd><span>Toca para leer la ' : '<kbd>E</kbd><span>o clic · Leer la ') + NOMBRE[tipo].toLowerCase() + '</span>';
      pista.classList.toggle('es-d', esDig());
      pista.classList.toggle('is-visible', !!tipo);
    }
    function estado() {
      var c = completa(), modo = esDig() ? 'd' : 'a';
      if (c && completaAnt === false && V.cierre && !leida('cierre')) setTimeout(avisoCierre, 1500);   /* ya solo falta la despedida */
      if (c !== completaAnt || modo !== modoAnt) { completaAnt = c; modoAnt = modo; Object.keys(V).forEach(function (t) { if (V[t] && V[t].partes) repintar(t); }); }
      Object.keys(V).forEach(function (t) {                       /* el reloj de la recepción marca la hora de verdad */
        var v = V[t]; if (!v || !v.rec) return;
        var d = new Date(), m = d.getHours() * 60 + d.getMinutes();
        if (m !== v.partes.minuto) { v.partes.minuto = dibujarReloj(v.partes.cvK); v.partes.texK.needsUpdate = true; actividad(200); }
      });
      Object.keys(V).forEach(function (t) {
        var v = V[t]; if (!v || !v.partes) return;
        var p = pendiente(t), s = t === 'cierre' && !c;
        v.partes.letrero.visible = false;   /* sin letreros flotantes («Contextualización», «Empieza aquí», «Sección N», «Última parada»): el halo del piso y las huellas ya las señalan */
        v.partes.halo.visible = p || s;
        v.partes.halo.userData.pulso = p;
      });
    }
    function bucle() {
      rayoT = rayoT || new THREE.Raycaster(); vO = new THREE.Vector3(); vD = new THREE.Vector3(); vH = new THREE.Vector3();
      estado();
      (function paso(t) {
        requestAnimationFrame(paso);
        if (t - ultT < 110) { animar(t); return; }
        ultT = t;
        if (t % 2000 < 120) estado();
        animar(t);
        var esc = escenaRef, cam = esc && esc.camera;
        var libre = cam && !(Museo.abierto || Museo.enPortada || S3D.Textos.abierto()) && !Museo.hover;
        var nuevo = null;
        if (libre) { cam.getWorldPosition(vO); cam.getWorldDirection(vD); rayoT.set(vO, vD); nuevo = quien(vO, vD); }
        if (nuevo !== apuntada) { apuntada = nuevo; mostrarPista(nuevo); document.documentElement.classList.toggle('mm-apunta-carta', !!nuevo); if (nuevo && typeof Sonido !== 'undefined' && Sonido.ui) Sonido.ui(); }
      })(performance.now());
    }
    function animar(t) {
      var quieto = typeof pocoMovimiento === 'function' && pocoMovimiento(), EV = S3D.EnVista;
      Object.keys(V).forEach(function (k) {
        var v = V[k]; if (!v || !v.partes) return;
        if (EV && v.partes.grupo && !EV.objeto(v.partes.grupo)) return;   /* no la ves: el halo y el letrero esperan */
        var a = quieto ? 0.5 : 0.35 + 0.25 * Math.sin(t / 420 + (k === 'cierre' ? 1.5 : 0));
        if (v.partes.halo.visible) v.partes.halo.material.opacity = v.partes.halo.userData.pulso ? a : 0.18;
        var y0l = v.partes.letrero.userData.y0 != null ? v.partes.letrero.userData.y0 : 3.35;
        if (v.partes.letrero.visible) v.partes.letrero.position.y = y0l + (quieto ? 0 : Math.sin(t / 600) * 0.06);
      });
      animarRecepcion(t);
    }
    window.addEventListener('mousedown', function (e) {
      if (!apuntada || !document.pointerLockElement || Museo.abierto || e.button !== 0) return;
      e.stopPropagation(); abrir(apuntada);
    }, true);
    window.addEventListener('keydown', function (e) {
      if (!apuntada || Museo.abierto || Museo.hover || S3D.Textos.abierto()) return;
      if ((e.code === 'KeyE' || e.code === 'Enter') && !(e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) { e.preventDefault(); e.stopPropagation(); abrir(apuntada); }
    }, true);
    (function () {
      var ini = null, rt = null;
      document.addEventListener('touchstart', function (e) { if (e.touches.length === 1) ini = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: performance.now() }; }, { passive: true });
      document.addEventListener('touchend', function (e) {
        if (!ini || !escenaRef || Museo.abierto || !e.target || e.target.tagName !== 'CANVAS' || !Object.keys(V).length) return;
        var tq = e.changedTouches[0], ok = performance.now() - ini.t < 350 && Math.hypot(tq.clientX - ini.x, tq.clientY - ini.y) < 12; ini = null; if (!ok) return;
        var r = e.target.getBoundingClientRect(); rt = rt || new THREE.Raycaster();
        rt.setFromCamera(new THREE.Vector2((tq.clientX - r.left) / r.width * 2 - 1, -((tq.clientY - r.top) / r.height) * 2 + 1), escenaRef.camera);
        var prev = rayoT; rayoT = rt; var t = quien(rt.ray.origin.clone(), rt.ray.direction.clone()); rayoT = prev;
        if (t) abrir(t);
      }, { passive: true });
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('.mt-ver');
        if (b && apuntada && !b.classList.contains('is-listo')) { e.stopPropagation(); e.preventDefault(); abrir(apuntada); }
      }, true);
    })();

    return {
      crear: crear,
      /* hay vitrina armada de ese tipo */
      hay: function (tipo) { return !!V[tipo]; },
      /* todavía se está buscando dónde poner las recepciones (la vida cotidiana espera) */
      esperando: function () { return buscando; },
      /* círculos { x, z, r } que no debe ocupar ningún adorno ni figura */
      zonas: function () {
        var L = [];
        Object.keys(V).forEach(function (t) { var v = V[t]; if (!v) return; if (v.zonas) L = L.concat(v.zonas); else if (v.pos) L.push({ x: v.pos.x, z: v.pos.z, r: 2.6 }); });
        /* la sala de despedida entera (escena/sala-de-despedida.js): ahí no van bancas, gente ni adornos sueltos */
        if (S3D.Despedida && S3D.Despedida.zonas) L = L.concat(S3D.Despedida.zonas());
        if (S3D.Bienvenida && S3D.Bienvenida.zonas) L = L.concat(S3D.Bienvenida.zonas());   /* y lo de la sala de bienvenida */
        return L;
      },
      /* quien atiende la recepción (la figura y el grupo del mueble), para que salude: escena/sala-de-bienvenida.js */
      figura: function (tipo) { var v = V[tipo]; return v && v.partes && v.partes.fig ? { fig: v.partes.fig, grupo: v.partes.grupo, plan: v.partes.plan } : null; },
      /* el punto frente al mostrador de una recepción ({ x, y, z } o null) */
      frente: function (tipo) { var v = V[tipo]; return v && v.frente ? v.frente : null; },
      /* para la flecha guía: la carta de bienvenida va antes de todo; la de despedida, al final */
      objetivo: function (momento) {
        var t = momento === 'antes' ? (pendiente('introduccion') ? 'introduccion' : 'contextualizacion') : 'cierre';
        if (!pendiente(t)) return null;
        if (t === 'contextualizacion') return { el: V[t].el, seccion: 0, esPersonaje: false, faltan: 0, esCarta: true, rotulo: 'Antes de comenzar · Contextualización' };
        return { el: V[t].el, seccion: 0, esPersonaje: false, faltan: 0, esCarta: true, rotulo: t === 'introduccion' ? 'Empieza aquí · Léela antes del recorrido' : 'Última parada · Ya se puede abrir' };
      },
      /* al terminar la sala: aviso y la flecha apunta a la carta de despedida */
      avisarCierre: avisoCierre,
      /* las recepciones de las secciones (la introducción de cada una): van primero en su sección */
      guia: function () { return Object.keys(V).filter(function (t) { return numSeccion(t) > 0 && V[t].el; }).map(function (t) { return V[t].el; }); },
      /* todas las cartas que cuentan para terminar la sala (para la tira de la barra): [{ el, tipo, seccion }] */
      todas: function () { return Object.keys(V).filter(function (t) { return V[t] && V[t].el && V[t].el.__obra; }).map(function (t) { return { el: V[t].el, tipo: t, seccion: numSeccion(t) }; }); },
      leida: function (tipo) { return leida(tipo); },
      leer: abrir
    };
  })(); S3D.Cartas = Cartas;
});