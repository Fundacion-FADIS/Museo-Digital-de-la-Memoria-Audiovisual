/* escena/adornos-de-secciones.js
   ADORNOS DE LAS SECCIONES
   Parte de la sala 3D. Comparte con otros archivos: S3D.AdornosSecciones.
   Usa (al momento de usarlo): S3D.Museo, S3D.CONFIG, S3D.Maqueta._Constructor, S3D.SalaViva,
   S3D.Entorno, S3D.Huellas, S3D.Habitada, S3D.Gama, S3D.MODO, S3D.esperarFuentes.

   La recepción de inicio y la sala de despedida están muy arregladas; las secciones del medio se
   veían vacías. Aquí cada sección recibe su propio rincón, como en un museo de verdad:
     · un mueble con objetos de su tema (se deduce de lo que cuenta la sección en data.js:
       escuela, cronista, música, fotografía, época prehispánica, charrería, teatro, carreta,
       fiesta del pueblo o, si no hay pista, el cine de FOCINE),
     · un tapete de color propio de la sección,
     · un cartel enmarcado, estilo cartelera de cine, con el número y el nombre de la sección
       y su lamparita de galería,
     · y, si hay espacio, un segundo rincón con una maceta del valle (maguey, nopal o sábila).

   Dónde va: en rincones libres pegados al muro, junto a las obras de cada sección, con las mismas
   reglas que las bancas y el gato (nunca frente a un cuadro, una vitrina, una maqueta, un letrero
   ni en el paso), y sin encimarse con lo que ya está puesto (bancas, vida cotidiana, gato).
   No se ponen dentro de la recepción de inicio ni de la sala de despedida.

   Rendimiento: todo es geometría fija (no se anima: cero trabajo por cuadro), una malla por
   sección (la tarjeta de video no dibuja la que no ves) y todos los carteles en una sola imagen.
   Se arma en ratos libres, después de que la sala ya cargó.
   Se apaga con "Quitar adornos" del menú de accesibilidad. En CONFIG.adornosSecciones se elige
   en qué salas va (por número de sala).
*/
SalaPartes.parte('escena/adornos-de-secciones', function () {
  'use strict';
  var S3D = SalaPartes.comun;
  var html = document.documentElement;

  /* ---------------------------------------------------------------- colores */
  function c(hex) { var n = parseInt(hex.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; }
  var C = {
    madera: c('#6e4527'), maderaOsc: c('#47291a'), maderaClara: c('#9a6b40'), negro: c('#1d1a17'), hierro: c('#3b3a38'),
    laton: c('#b08a3e'), latonOsc: c('#7d6128'), plata: c('#a7a9a6'), papel: c('#efe7d3'), pizarra: c('#2f4a3a'),
    barro: c('#a95c35'), barroOsc: c('#7c3f22'), piedra: c('#958b7c'), piedraOsc: c('#6d655a'), cal: c('#efe6d2'),
    maguey: c('#7c9d8b'), magueyOsc: c('#5f8270'), nopal: c('#5f8f3e'), nopalOsc: c('#4a7330'), sabila: c('#6f9a74'),
    cuero: c('#7a4a2a'), cueroOsc: c('#5a3420'), rojo: c('#a83a2e'), verde: c('#3f6b46'), azul: c('#3c5f8f'),
    cempasuchil: c('#e88a1c'), vela: c('#efe2c0'), mantel: c('#f1ecdf'), tierra: c('#5b4130'), tela: c('#2c2a33'), ocre: c('#d6a35a')
  };
  /* un color por sección para su tapete y su cartel (la 1 con el primero, la 2 con el segundo…) */
  var PALETA = [
    { tapete: '#8e3a2c', borde: '#d9b04a', fondo: '#7d2f24', tinta: '#f3e6c4', acento: '#e2b24c' },   /* barro y ocre */
    { tapete: '#2f4f7a', borde: '#e0c27a', fondo: '#243e63', tinta: '#f1e8d0', acento: '#e7c26a' },   /* añil */
    { tapete: '#3f6b46', borde: '#e2c47c', fondo: '#2f5236', tinta: '#f2ead2', acento: '#e9c25e' },   /* verde maguey */
    { tapete: '#7a2f4a', borde: '#e6c27e', fondo: '#62253b', tinta: '#f4e7cf', acento: '#eab65a' },   /* vino */
    { tapete: '#b0782c', borde: '#3b2a1c', fondo: '#9a6524', tinta: '#2a1d12', acento: '#3b2a1c' },   /* mostaza */
    { tapete: '#2f6f6a', borde: '#e3c681', fondo: '#245a56', tinta: '#f0e9d4', acento: '#e9c45f' },   /* turquesa */
    { tapete: '#5a3a5f', borde: '#e2c07a', fondo: '#472d4b', tinta: '#f2e6d2', acento: '#e6b85c' },   /* ciruela */
    { tapete: '#a54e2b', borde: '#f0d9a0', fondo: '#8a3f22', tinta: '#f6ead0', acento: '#f0c95e' },   /* teja */
    { tapete: '#4b5a2e', borde: '#e4c983', fondo: '#3c4924', tinta: '#f1ead3', acento: '#e8c45c' }    /* olivo */
  ];
  function paleta(num) { return PALETA[((num || 1) - 1) % PALETA.length]; }

  /* ---------------------------------------------------------------- piezas
     Medidas en metros "de persona" (luego se escalan con la sala). El rincón mide 1.8 de ancho
     (x de -0.9 a 0.9), de 0.3 atrás (muro, z negativo) a 0.95 al frente, y hasta 1.9 de alto.  */
  function tapete(K, num, w, d, zc) {
    var P = paleta(num), base = c(P.tapete), borde = c(P.borde);
    K.en(0, 0.006, zc, 0, function () { this.caja(w, 0.012, d, base); });
    K.en(0, 0.013, zc - d / 2 + 0.06, 0, function () { this.caja(w - 0.08, 0.004, 0.035, borde); });
    K.en(0, 0.013, zc + d / 2 - 0.06, 0, function () { this.caja(w - 0.08, 0.004, 0.035, borde); });
    K.en(-w / 2 + 0.06, 0.013, zc, 0, function () { this.caja(0.035, 0.004, d - 0.08, borde); });
    K.en(w / 2 - 0.06, 0.013, zc, 0, function () { this.caja(0.035, 0.004, d - 0.08, borde); });
    K.en(0, 0.014, zc, Math.PI / 4, function () { this.caja(d * 0.32, 0.004, d * 0.32, borde); });           /* rombo del centro */
    K.en(0, 0.016, zc, Math.PI / 4, function () { this.caja(d * 0.2, 0.004, d * 0.2, base); });
    for (var i = 0; i < 9; i++) {                                                                         /* flecos */
      var x = -w / 2 + 0.1 + i * (w - 0.2) / 8;
      K.en(x, 0.004, zc - d / 2 - 0.03, 0, function () { this.caja(0.02, 0.006, 0.06, C.cal); });
      K.en(x, 0.004, zc + d / 2 + 0.03, 0, function () { this.caja(0.02, 0.006, 0.06, C.cal); });
    }
  }
  function patas(K, w, d, h, grueso, color) {
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sz) {
      K.en(sx * (w / 2 - grueso), h / 2, sz * (d / 2 - grueso), 0, function () { this.caja(grueso, h, grueso, color); });   /* de 0 a h */
    }); });
  }
  function mesa(K, w, d, h, color) {
    K.en(0, h - 0.02, 0, 0, function () { this.caja(w, 0.04, d, color); });
    patas(K, w - 0.04, d - 0.04, h - 0.04, 0.05, C.maderaOsc);
    K.en(0, h - 0.08, 0, 0, function () { this.caja(w - 0.1, 0.07, d - 0.1, C.maderaOsc); });               /* faldón */
  }
  function libros(K, n, color0) {
    var tonos = [C.rojo, C.verde, C.azul, C.cuero, c('#6b4a7a')], y = 0;
    for (var i = 0; i < n; i++) {
      var g = 0.035 + (i % 2) * 0.012, t = tonos[(i + (color0 || 0)) % tonos.length];
      K.en(0, y + g / 2, 0, (i % 3 - 1) * 0.12, function () { this.caja(0.24 - i * 0.012, g, 0.17, t); });
      K.en(0.005, y + g / 2, 0, (i % 3 - 1) * 0.12, function () { this.caja(0.22 - i * 0.012, g * 0.8, 0.175, C.papel); });
      y += g;
    }
    return y;
  }
  function tripie(K, alto, abre) {
    for (var i = 0; i < 3; i++) {
      var a = i / 3 * Math.PI * 2 + Math.PI / 6;
      /* cada pata va abierta abajo y se junta arriba, en el centro */
      K.guardar().mover(Math.sin(a) * abre / 4, alto / 2, Math.cos(a) * abre / 4).girarY(a).girarX(-Math.atan2(abre / 2, alto))
        .caja(0.03, alto * 0.99, 0.03, C.maderaClara).soltar();
    }
  }
  function maceta(K, tipo, alto) {
    alto = alto || 0.42;
    K.en(0, alto / 2, 0, 0, function () { this.cilindro(0.2, 0.14, alto, 10, C.barro); });
    K.en(0, alto, 0, 0, function () { this.cilindro(0.225, 0.215, 0.05, 10, C.barroOsc); });
    K.en(0, alto - 0.03, 0, 0, function () { this.cilindro(0.18, 0.18, 0.02, 10, C.tierra); });
    var y = alto;
    if (tipo === 'nopal') {
      [[0, 0.22, 0, 0, 1], [0.12, 0.44, 0.02, 0.5, 0.8], [-0.12, 0.42, -0.02, -0.55, 0.8], [0.05, 0.62, 0.01, 0.15, 0.65]].forEach(function (p) {
        K.guardar().mover(p[0], y + p[1], p[2]).girarZ(p[3]).escalar(p[4], p[4], p[4]).escalar(1, 1.25, 0.3).esfera(0.13, 8, 6, C.nopal).soltar();
      });
      K.en(0.06, y + 0.74, 0, 0, function () { this.esfera(0.03, 6, 4, C.cempasuchil); });                   /* tuna */
    } else {
      var hojas = tipo === 'sabila' ? 11 : 9, largo = tipo === 'sabila' ? 0.42 : 0.62, col = tipo === 'sabila' ? C.sabila : C.maguey;
      for (var i = 0; i < hojas; i++) {
        var a = i / hojas * Math.PI * 2, incl = 0.35 + (i % 3) * 0.22;
        K.guardar().mover(0, y + 0.02, 0).girarY(a).girarX(incl).mover(0, largo / 2, 0)
          .cilindro(0.012, 0.05, largo, 4, i % 2 ? col : C.magueyOsc).soltar();
      }
      K.en(0, y + 0.08, 0, 0, function () { this.cilindro(0.02, 0.07, 0.18, 6, C.magueyOsc); });           /* el corazón */
    }
  }
  function cantaro(K, s) {
    K.guardar().escalar(s, s, s);
    K.en(0, 0.16, 0, 0, function () { this.esfera(0.16, 10, 8, C.barro); });
    K.en(0, 0.32, 0, 0, function () { this.cilindro(0.06, 0.08, 0.1, 8, C.barroOsc); });
    K.en(0, 0.375, 0, 0, function () { this.cilindro(0.075, 0.065, 0.02, 8, C.barro); });
    K.soltar();
  }

  /* cada tema: los objetos del rincón principal */
  var TEMAS = {
    /* pupitre de madera, pizarrón en su caballete y un globo terráqueo sobre los libros */
    escuela: function (K) {
      K.en(-0.38, 0, 0.38, 0.12, function () {
        patas(this, 0.62, 0.42, 0.66, 0.045, C.maderaOsc);
        this.en(0, 0.7, 0.02, 0, function () { this.girarX(0.16).caja(0.64, 0.035, 0.46, C.madera); });
        this.en(0.22, 0.75, -0.14, 0, function () { this.cilindro(0.025, 0.025, 0.035, 8, C.negro); });   /* tintero */
        this.en(0, 0.38, 0.38, 0, function () { this.caja(0.6, 0.035, 0.24, C.madera); });                 /* banca */
        patas(this, 0.58, 0.22, 0.36, 0.04, C.maderaOsc);
        this.en(-0.16, 0.73, 0.06, 0.2, function () { libros(this, 2, 1); });
      });
      K.en(0.42, 0, 0.02, -0.15, function () {
        [-1, 1].forEach(function (l) { K.en(l * 0.3, 0.78, 0.06, 0, function () { this.girarX(-0.12).caja(0.04, 1.58, 0.04, C.maderaClara); }); });
        K.en(0, 0.86, 0.13, 0, function () { this.girarX(-0.12).caja(0.04, 1.4, 0.04, C.maderaClara); });
        K.en(0, 1.05, 0.0, 0, function () { this.girarX(-0.12).caja(0.68, 0.5, 0.03, C.maderaOsc); });
        K.en(0, 1.05, 0.018, 0, function () { this.girarX(-0.12).caja(0.62, 0.44, 0.02, C.pizarra); });
        K.en(0, 0.79, 0.05, 0, function () { this.caja(0.6, 0.025, 0.06, C.maderaOsc); });               /* repisa del gis */
        K.en(0.1, 0.81, 0.05, 0, function () { this.caja(0.06, 0.015, 0.015, C.cal); });
      });
      K.en(0.55, 0, 0.62, 0, function () {
        var y = libros(this, 3, 2);
        this.en(0, y + 0.03, 0, 0, function () { this.cilindro(0.05, 0.07, 0.03, 8, C.latonOsc); });
        this.en(0, y + 0.1, 0, 0, function () { this.cilindro(0.008, 0.008, 0.12, 4, C.laton); });
        this.en(0, y + 0.24, 0, 0, function () { this.girarZ(0.4).esfera(0.12, 10, 8, C.azul); });
        this.en(0.03, y + 0.27, 0.05, 0, function () { this.escalar(1, 0.6, 1).esfera(0.06, 6, 4, C.verde); });
      });
    },
    /* escritorio del cronista: máquina de escribir, libros, periódicos y lámpara de mesa */
    cronista: function (K) {
      K.en(-0.15, 0, 0.18, 0, function () {
        mesa(this, 1.05, 0.55, 0.76, C.madera);
        this.en(0.02, 0.78, 0.05, 0, function () {
          this.en(0, 0.05, 0, 0, function () { this.caja(0.34, 0.1, 0.26, C.negro); });
          this.en(0, 0.1, 0.07, 0, function () { this.girarX(0.35).caja(0.3, 0.03, 0.12, C.hierro); });
          this.en(0, 0.15, -0.06, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.03, 0.03, 0.4, 8, C.negro); });
          this.en(0, 0.24, -0.075, 0, function () { this.girarX(-0.12).caja(0.2, 0.18, 0.005, C.papel); });
        });
        this.en(-0.36, 0.78, 0.02, 0.3, function () { libros(this, 4, 0); });
        this.en(0.34, 0.78, 0.12, -0.2, function () { this.caja(0.28, 0.03, 0.2, C.papel); this.en(0.02, 0.025, 0, 0.15, function () { this.caja(0.28, 0.02, 0.2, c('#e3dac2')); }); });
        this.en(0.38, 0.78, -0.14, 0, function () {
          this.en(0, 0.015, 0, 0, function () { this.cilindro(0.07, 0.08, 0.03, 8, C.latonOsc); });
          this.en(0, 0.2, 0, 0, function () { this.girarZ(0.15).cilindro(0.01, 0.01, 0.36, 4, C.laton); });
          this.en(-0.03, 0.4, 0, 0, function () { this.cilindro(0.04, 0.12, 0.12, 10, C.verde, true); });
        });
      });
      K.en(-0.15, 0, 0.72, Math.PI, function () {                                                           /* silla */
        patas(this, 0.42, 0.42, 0.46, 0.04, C.maderaOsc);
        this.en(0, 0.47, 0, 0, function () { this.caja(0.44, 0.04, 0.44, C.madera); });
        this.en(0, 0.75, -0.2, 0, function () { this.caja(0.42, 0.5, 0.035, C.madera); });
      });
    },
    /* fonógrafo de bocina sobre su mesita y una caja con discos */
    musica: function (K) {
      K.en(-0.2, 0, 0.2, 0.2, function () {
        this.en(0, 0.66, 0, 0, function () { this.cilindro(0.32, 0.32, 0.04, 14, C.madera); });
        this.en(0, 0.33, 0, 0, function () { this.cilindro(0.04, 0.05, 0.62, 8, C.maderaOsc); });
        this.en(0, 0.03, 0, 0, function () { this.cilindro(0.2, 0.24, 0.05, 12, C.maderaOsc); });
        this.en(0, 0.76, 0, 0, function () { this.caja(0.36, 0.16, 0.36, C.maderaOsc); });
        this.en(0, 0.86, 0, 0, function () { this.cilindro(0.15, 0.15, 0.02, 14, C.negro); });
        this.en(0.13, 0.9, 0.1, 0, function () { this.cilindro(0.025, 0.03, 0.08, 6, C.laton); });
        this.en(0.06, 1.12, 0.02, 0, function () { this.girarZ(-0.6).girarX(-0.35).mover(0, 0.12, 0).cilindro(0.3, 0.025, 0.52, 14, C.laton, true); });
        this.en(0.21, 0.82, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.012, 0.012, 0.1, 4, C.laton); });   /* manivela */
      });
      K.en(0.5, 0, 0.45, -0.3, function () {
        this.en(0, 0.17, 0, 0, function () { this.caja(0.36, 0.34, 0.3, C.maderaClara); });
        for (var i = 0; i < 6; i++) {
          var x = -0.12 + i * 0.05;
          this.en(x, 0.42, 0, 0, function () { this.girarZ(Math.PI / 2 + (i % 2 ? 0.08 : -0.05)).cilindro(0.15, 0.15, 0.012, 14, C.negro); });
          this.en(x + 0.007, 0.42, 0, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.05, 0.05, 0.014, 10, PALETA[i % PALETA.length] ? c(PALETA[i].acento) : C.rojo); });
        }
      });
    },
    /* cámara de fotógrafo de fuelle sobre su tripié, el banquito del retratado y retratos enmarcados */
    foto: function (K) {
      K.en(-0.35, 0, 0.42, 0.5, function () {
        tripie(this, 1.12, 0.62);
        this.en(0, 1.16, 0, 0, function () { this.caja(0.22, 0.06, 0.3, C.madera); });
        this.en(0, 1.27, -0.12, 0, function () { this.caja(0.24, 0.24, 0.06, C.madera); });
        this.en(0, 1.27, 0.02, 0, function () { this.girarX(Math.PI / 2).cilindro(0.08, 0.12, 0.22, 4, C.negro); });
        this.en(0, 1.27, 0.16, 0, function () { this.girarX(Math.PI / 2).caja(0.16, 0.16, 0.04, C.madera); });
        this.en(0, 1.27, 0.21, 0, function () { this.girarX(Math.PI / 2).cilindro(0.045, 0.05, 0.08, 10, C.laton); });
        this.en(0, 1.25, -0.2, 0, function () { this.girarX(0.25).caja(0.34, 0.36, 0.02, C.tela); });     /* el paño negro */
      });
      K.en(0.45, 0, 0.5, 0, function () {
        this.en(0, 0.46, 0, 0, function () { this.cilindro(0.18, 0.18, 0.05, 12, C.cuero); });
        for (var i = 0; i < 3; i++) { var a = i / 3 * Math.PI * 2; this.en(Math.sin(a) * 0.12, 0.22, Math.cos(a) * 0.12, 0, function () { this.cilindro(0.018, 0.022, 0.44, 5, C.maderaOsc); }); }
      });
      K.en(0.4, 0, 0.02, 0, function () {
        this.en(0, 0.3, 0, 0, function () { this.caja(0.7, 0.6, 0.3, C.madera); });                       /* aparador */
        this.en(0, 0.61, 0, 0, function () { this.caja(0.74, 0.025, 0.33, C.maderaOsc); });
        [-0.17, 0.17].forEach(function (x) { K.en(x, 0.3, 0.152, 0, function () { this.caja(0.3, 0.5, 0.008, C.maderaOsc); }); });
        [[-0.2, 0.17, 0.2, 0.25], [0.05, 0.14, 0.15, 0.2], [0.24, 0.16, 0.18, 0.22]].forEach(function (f, i) {
          K.en(f[0], 0.62 + f[3] / 2 + 0.01, -0.02, (i - 1) * 0.12, function () {
            this.girarX(-0.12).caja(f[2], f[3], 0.02, C.laton);
            this.mover(0, 0, 0.011).caja(f[2] - 0.04, f[3] - 0.04, 0.005, c(i === 1 ? '#5a5048' : '#7a6c5c'));
          });
        });
      });
    },
    /* pedestal con vasija trípode teotihuacana, maqueta de pirámide y un maguey */
    prehispanico: function (K) {
      K.en(-0.42, 0, 0.25, 0, function () {
        this.en(0, 0.45, 0, 0, function () { this.caja(0.46, 0.9, 0.46, C.piedra); });
        this.en(0, 0.92, 0, 0, function () { this.caja(0.52, 0.04, 0.52, C.piedraOsc); });
        this.en(0, 1.04, 0, 0, function () { this.cilindro(0.14, 0.12, 0.17, 12, C.barroOsc); });
        for (var i = 0; i < 3; i++) { var a = i / 3 * Math.PI * 2; this.en(Math.sin(a) * 0.09, 0.96, Math.cos(a) * 0.09, 0, function () { this.cilindro(0.025, 0.035, 0.06, 5, C.barroOsc); }); }
        this.en(0, 1.14, 0, 0, function () { this.cilindro(0.11, 0.145, 0.03, 12, C.barro); });
        this.en(0, 1.17, 0, 0, function () { this.cilindro(0.02, 0.04, 0.04, 6, C.barro); });
        this.en(0, 1.04, 0.125, 0, function () { this.caja(0.18, 0.025, 0.01, C.ocre); });              /* franja pintada */
      });
      K.en(0.3, 0, 0.35, 0.2, function () {
        this.en(0, 0.04, 0, 0, function () { this.caja(0.7, 0.08, 0.6, C.piedraOsc); });
        var y = 0.08, w = 0.56, d = 0.48;
        for (var i = 0; i < 5; i++) { (function (yy, ww, dd) { K.en(0, yy + 0.045, 0, 0, function () { this.caja(ww, 0.09, dd, i % 2 ? C.piedra : c('#a19583')); }); })(y, w, d); y += 0.09; w -= 0.1; d -= 0.085; }
        this.en(0, y + 0.035, 0, 0, function () { this.caja(0.1, 0.07, 0.09, C.barroOsc); });
        this.en(0, 0.3, 0.27, 0, function () { this.caja(0.1, 0.44, 0.08, c('#a19583')); });                 /* escalinata */
      });
      K.en(0.72, 0, 0.78, 0, function () { cantaro(this, 0.8); });
    },
    /* silla de montar sobre su caballete, sombrero charro en su perchero y un sarape */
    charro: function (K) {
      K.en(-0.25, 0, 0.32, 0, function () {
        this.en(0, 0.7, 0, 0, function () { this.caja(0.9, 0.08, 0.1, C.madera); });
        [-1, 1].forEach(function (l) { [-1, 1].forEach(function (f) {
          K.en(l * 0.36, 0.34, f * 0.1, 0, function () { this.girarX(-f * 0.28).caja(0.05, 0.72, 0.05, C.maderaOsc); });   /* abiertas abajo */
        }); });
        this.en(0.05, 0.8, 0, 0, function () { this.escalar(1.3, 0.5, 1).esfera(0.2, 10, 7, C.cuero, true); });
        this.en(0.05, 0.79, 0, 0, function () { this.caja(0.5, 0.03, 0.5, c('#8e3a2c')); });              /* mantilla */
        this.en(0.05, 0.79, 0, 0, function () { this.caja(0.46, 0.035, 0.46, C.cueroOsc); });
        this.en(0.27, 0.98, 0, 0, function () { this.cilindro(0.035, 0.03, 0.12, 8, C.cueroOsc); });         /* cabeza de la silla */
        this.en(0.27, 1.05, 0, 0, function () { this.cilindro(0.06, 0.06, 0.02, 10, C.laton); });
        [-1, 1].forEach(function (l) {
          K.en(0.05, 0.52, l * 0.27, 0, function () { this.caja(0.04, 0.5, 0.02, C.cueroOsc); });
          K.en(0.05, 0.27, l * 0.28, 0, function () { this.caja(0.12, 0.06, 0.1, C.laton); });             /* estribos */
        });
      });
      K.en(0.5, 0, 0.42, 0, function () {                                                                /* perchero con el sombrero (abajo del cartel) */
        this.en(0, 0.02, 0, 0, function () { this.cilindro(0.18, 0.2, 0.04, 10, C.maderaOsc); });
        this.en(0, 0.5, 0, 0, function () { this.cilindro(0.025, 0.03, 0.96, 6, C.madera); });
        /* sombrero charro: ala ancha que sube en la orilla, copa alta con su toquilla */
        this.en(0, 1.0, 0, 0, function () { this.girarX(0.2).cilindro(0.17, 0.3, 0.05, 18, c('#c9a96b')); });
        this.en(0, 1.04, 0, 0, function () { this.girarX(0.2).cilindro(0.31, 0.29, 0.03, 18, c('#b8955a'), true); });   /* la orilla levantada */
        this.en(0, 1.16, 0.01, 0, function () { this.girarX(0.2).cilindro(0.085, 0.13, 0.24, 12, c('#c9a96b')); });
        this.en(0, 1.07, 0, 0, function () { this.girarX(0.2).cilindro(0.135, 0.135, 0.035, 12, C.laton); });
      });
      K.en(-0.25, 0.74, 0.06, 0, function () {                                                             /* sarape colgado */
        for (var i = 0; i < 6; i++) this.en(-0.3 + i * 0.12, 0, 0, 0, function () { this.caja(0.12, 0.012, 0.16, [c('#8e3a2c'), c('#d9b04a'), c('#2f4f7a')][i % 3]); });
      });
    },
    /* reflector de teatro en su tripié y un baúl de vestuario con sus máscaras */
    teatro: function (K) {
      K.en(-0.45, 0, 0.42, 0.6, function () {
        tripie(this, 1.25, 0.6);
        this.en(0, 1.3, 0, 0, function () { this.caja(0.06, 0.12, 0.06, C.hierro); });
        this.en(0, 1.42, 0.02, 0, function () { this.girarX(1.25).cilindro(0.15, 0.13, 0.34, 12, C.negro); });
        this.en(0, 1.47, 0.19, 0, function () { this.girarX(1.25).cilindro(0.135, 0.135, 0.015, 12, c('#f2e3a8')); });
        this.en(0, 1.36, -0.12, 0, function () { this.girarX(1.25).caja(0.1, 0.08, 0.04, C.hierro); });
      });
      K.en(0.35, 0, 0.3, -0.15, function () {
        this.en(0, 0.24, 0, 0, function () { this.caja(0.82, 0.48, 0.46, C.cuero); });
        this.en(0, 0.48, 0, 0, function () { this.girarZ(Math.PI / 2).escalar(1, 1, 1).cilindro(0.23, 0.23, 0.82, 10, C.cueroOsc, false); });
        [-0.3, 0, 0.3].forEach(function (x) { K.en(x, 0.3, 0, 0, function () { this.caja(0.035, 0.62, 0.48, C.laton); }); });
        this.en(0, 0.3, 0.235, 0, function () { this.caja(0.08, 0.1, 0.02, C.laton); });
        this.en(-0.16, 0.74, 0.04, 0.2, function () { this.girarX(-0.9).escalar(1, 1.2, 0.45).esfera(0.11, 9, 7, C.cal); });
        this.en(0.14, 0.74, 0.06, -0.25, function () { this.girarX(-0.9).escalar(1, 1.2, 0.45).esfera(0.11, 9, 7, c('#c9a24a')); });
      });
    },
    /* carreta de madera de dos ruedas, cargada con cántaros y un costal */
    carreta: function (K) {
      K.en(0, 0, 0.32, 0, function () {
        this.en(-0.05, 0.42, 0, 0, function () { this.caja(1.1, 0.05, 0.56, C.madera); });
        [-1, 1].forEach(function (l) {
          K.en(-0.05, 0.53, l * 0.27, 0, function () { this.caja(1.1, 0.17, 0.03, C.maderaOsc); });
          K.en(-0.05, 0.3, l * 0.33, 0, function () {
            this.girarX(Math.PI / 2).cilindro(0.3, 0.3, 0.05, 14, C.maderaOsc, true);
            this.cilindro(0.26, 0.26, 0.052, 14, C.madera, true);
            for (var r = 0; r < 4; r++) this.en(0, 0, 0, 0, function () { this.girarY(r * Math.PI / 4).caja(0.5, 0.03, 0.03, C.maderaOsc); });
            this.cilindro(0.05, 0.05, 0.08, 8, C.hierro);
          });
          K.en(0.6, 0.24, l * 0.18, 0, function () { this.girarZ(-0.34).caja(0.5, 0.05, 0.05, C.madera); });   /* varas */
        });
        this.en(-0.05, 0.3, 0, 0, function () { this.caja(0.06, 0.06, 0.72, C.hierro); });                       /* eje */
        this.en(-0.3, 0.45, 0, 0, function () { cantaro(this, 0.75); });
        this.en(0.02, 0.45, 0.08, 0, function () { cantaro(this, 0.6); });
        this.en(0.28, 0.58, -0.04, 0.3, function () { this.escalar(1, 0.7, 0.8).esfera(0.18, 9, 7, c('#c9a96b')); });  /* costal */
      });
    },
    /* mesa de fiesta con mantel bordado, velas, cempasúchil y un cántaro */
    fiesta: function (K) {
      K.en(-0.1, 0, 0.18, 0, function () {
        mesa(this, 1.2, 0.5, 0.72, C.madera);
        this.en(0, 0.735, 0, 0, function () { this.caja(1.24, 0.012, 0.54, C.mantel); });
        this.en(0, 0.6, 0.272, 0, function () { this.caja(1.24, 0.26, 0.008, C.mantel); });
        this.en(0, 0.52, 0.278, 0, function () { this.caja(1.2, 0.04, 0.006, C.rojo); });
        this.en(0, 0.58, 0.278, 0, function () { this.caja(1.2, 0.02, 0.006, C.verde); });
        [-0.42, 0.42].forEach(function (x) {
          K.en(x, 0.74, -0.05, 0, function () {
            this.en(0, 0.1, 0, 0, function () { this.cilindro(0.08, 0.06, 0.2, 9, C.barro); });
            for (var i = 0; i < 7; i++) { var a = i / 7 * Math.PI * 2; this.en(Math.sin(a) * 0.07, 0.27 + (i % 2) * 0.03, Math.cos(a) * 0.07, 0, function () { this.esfera(0.05, 6, 4, C.cempasuchil); }); }
            this.en(0, 0.31, 0, 0, function () { this.esfera(0.055, 6, 4, C.cempasuchil); });
          });
        });
        [-0.15, 0.15].forEach(function (x) {
          K.en(x, 0.74, 0.02, 0, function () {
            this.en(0, 0.02, 0, 0, function () { this.cilindro(0.05, 0.05, 0.04, 8, C.laton); });
            this.en(0, 0.17, 0, 0, function () { this.cilindro(0.025, 0.025, 0.26, 8, C.vela); });
          });
        });
        this.en(0, 0.74, -0.08, 0, function () { cantaro(this, 0.55); });
      });
      K.en(0.72, 0, 0.62, 0, function () { cantaro(this, 1); });
    },
    /* cámara de cine de época en su tripié, latas de película y la claqueta */
    cine: function (K) {
      K.en(-0.3, 0, 0.4, 0.55, function () {
        tripie(this, 1.1, 0.64);
        this.en(0, 1.14, 0, 0, function () { this.cilindro(0.06, 0.08, 0.06, 8, C.hierro); });
        this.en(0, 1.28, 0, 0, function () { this.caja(0.2, 0.24, 0.34, C.negro); });
        this.en(0, 1.28, 0.21, 0, function () { this.girarX(Math.PI / 2).cilindro(0.05, 0.06, 0.1, 10, C.hierro); });
        this.en(0, 1.28, 0.265, 0, function () { this.girarX(Math.PI / 2).cilindro(0.045, 0.045, 0.012, 10, c('#58677a')); });
        [-0.08, 0.12].forEach(function (z, i) {
          K.en(0, 1.52 + i * 0.02, z, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.13, 0.13, 0.05, 14, C.hierro); this.cilindro(0.03, 0.03, 0.06, 8, C.plata); });
        });
        this.en(0.12, 1.26, -0.05, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.012, 0.012, 0.08, 4, C.laton); });   /* manivela */
      });
      K.en(0.45, 0, 0.5, 0, function () {
        for (var i = 0; i < 4; i++) this.en((i % 2) * 0.02, 0.022 + i * 0.045, 0, i * 0.3, function () { this.cilindro(0.17, 0.17, 0.042, 14, i % 2 ? C.plata : c('#8c8e8b')); });
        this.en(0.3, 0.025, -0.25, 0.4, function () { this.cilindro(0.17, 0.17, 0.045, 14, C.plata); });
      });
      K.en(0.62, 0, 0.0, -0.3, function () {
        this.en(0, 0.18, 0.06, 0, function () { this.girarX(-0.35).caja(0.3, 0.34, 0.03, C.negro); });
        for (var i = 0; i < 4; i++) this.en(-0.1 + i * 0.07, 0.37, 0.12, 0, function () { this.girarX(-0.35).caja(0.035, 0.07, 0.035, C.cal); });
        this.en(0, 0.37, 0.12, 0, function () { this.girarX(-0.35).caja(0.3, 0.07, 0.03, C.negro); });
      });
    }
  };

  /* qué tema le toca a la sección, según lo que cuenta (títulos, nombres y descripciones) */
  var PISTAS = [
    ['foto', /fotograf|retrato|camara fotog|daguerr|estudio fotog/],
    ['charro', /charr|lienzo charro|jaripeo|caball|escaramuz/],
    ['teatro', /teatro|montaje|escenario|funcion|titere|actor|actriz|dramat/],
    ['carreta', /carreta|carretilla|arriero|camino real|carga/],
    ['prehispanico', /prehisp|arqueolog|teotihuac|piramide|xonacahuacan|codice|mexica|tolteca|ceramica antigua/],
    ['musica', /fonograf|disco|musica|banda|cancion|radio|sonoro|grabacion/],
    ['cronista', /cronista|cronica|publicacion|libro|periodic|historiador|archivo|escritor/],
    ['escuela', /escuela|escolar|profesor|maestr|alumn|educa|aula|primaria|secundaria/],
    ['fiesta', /fiesta|iglesia|parroquia|danza|danzant|santo|feria|tradicion|mayordom|procesion/]
  ];
  function sinAcentos(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
  function temaDe(items, usados) {
    var texto = sinAcentos(items.map(function (it) { return [it.titulo, it.nombre, it.descripcion, it.subtitulo].filter(Boolean).join(' '); }).join(' '));
    /* el tema con más pistas; si ya lo tiene otra sección, el siguiente que también tenga pistas
       (así cada sección se ve distinta), y si no hay otro, se repite */
    var orden = PISTAS.map(function (p) { return { t: p[0], n: (texto.match(new RegExp(p[1].source, 'g')) || []).length }; })
      .filter(function (o) { return o.n > 0; })
      .sort(function (a, b) { return b.n - a.n; });
    for (var i = 0; i < orden.length; i++) if (!usados[orden[i].t]) return orden[i].t;
    if (!usados.cine) return 'cine';
    return orden.length ? orden[0].t : 'cine';
  }

  /* ---------------------------------------------------------------- carteles (una sola imagen) */
  var CEL_W = 384, CEL_H = 544, COLS = 3;
  var atlas = null;
  function envolver(ctx, texto, ancho) {
    var pal = String(texto || '').split(/\s+/), lineas = [], l = '';
    pal.forEach(function (p) { var t = l ? l + ' ' + p : p; if (ctx.measureText(t).width > ancho && l) { lineas.push(l); l = p; } else l = t; });
    if (l) lineas.push(l);
    return lineas;
  }
  function pintarCartel(ctx, x0, y0, sec, digital) {
    var P = paleta(sec.num), W = CEL_W, H = CEL_H;
    ctx.save(); ctx.translate(x0, y0);
    ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip();                 /* nada se sale a los carteles de al lado */
    ctx.fillStyle = digital ? '#101a24' : P.fondo; ctx.fillRect(0, 0, W, H);
    /* rayos de cartelera desde abajo */
    ctx.globalAlpha = digital ? 0.18 : 0.12; ctx.fillStyle = digital ? '#7fe7dc' : P.acento;
    for (var i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2, H * 0.78); var a0 = Math.PI + i / 12 * Math.PI, a1 = a0 + Math.PI / 24; ctx.lineTo(W / 2 + Math.cos(a0) * H, H * 0.78 + Math.sin(a0) * H); ctx.lineTo(W / 2 + Math.cos(a1) * H, H * 0.78 + Math.sin(a1) * H); ctx.closePath(); ctx.fill(); }
    ctx.globalAlpha = 1;
    /* tira de película arriba y abajo */
    var tira = digital ? '#0a0f15' : '#1d1712';
    ctx.fillStyle = tira; ctx.fillRect(0, 0, W, 34); ctx.fillRect(0, H - 34, W, 34);
    ctx.fillStyle = digital ? '#7fe7dc' : '#e9dcc0';
    for (var k = 0; k < 12; k++) { ctx.fillRect(10 + k * 31.5, 9, 16, 16); ctx.fillRect(10 + k * 31.5, H - 25, 16, 16); }
    /* marco interior */
    ctx.strokeStyle = digital ? '#7fe7dc' : P.acento; ctx.lineWidth = 4; ctx.strokeRect(18, 48, W - 36, H - 96);
    ctx.lineWidth = 1.5; ctx.strokeRect(26, 56, W - 52, H - 112);
    var tinta = digital ? '#eaf6f4' : P.tinta, acento = digital ? '#7fe7dc' : P.acento;
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = acento; ctx.font = '600 22px Inter, Arial, sans-serif';
    ctx.fillText('A R C H I V O   F O C I N E', W / 2, 92);
    ctx.fillStyle = tinta; ctx.font = '600 30px Inter, Arial, sans-serif';
    ctx.fillText('SECCIÓN', W / 2, 150);
    ctx.font = '600 128px Fraunces, Georgia, serif'; ctx.fillStyle = acento;
    ctx.fillText(String(sec.num), W / 2, 270);
    /* nombre de la sección (o de su personaje) */
    ctx.fillStyle = tinta; var tam = 36;
    ctx.font = 'italic 500 ' + tam + 'px Fraunces, Georgia, serif';
    var lineas = envolver(ctx, sec.titulo, W - 80);
    while (lineas.length > 3 && tam > 22) { tam -= 3; ctx.font = 'italic 500 ' + tam + 'px Fraunces, Georgia, serif'; lineas = envolver(ctx, sec.titulo, W - 80); }
    lineas = lineas.slice(0, 3);
    var y = 330 + (3 - lineas.length) * tam * 0.5;
    lineas.forEach(function (l) { ctx.fillText(l, W / 2, y); y += tam * 1.15; });
    ctx.fillStyle = acento; ctx.fillRect(W / 2 - 50, H - 92, 100, 3);
    ctx.fillStyle = tinta; ctx.font = '500 17px Inter, Arial, sans-serif';
    ctx.fillText(sec.pie, W / 2, H - 62);
    ctx.restore();
  }
  function pintarAtlas(secs) {
    var filas = Math.ceil(secs.length / COLS) || 1;
    if (!atlas) { atlas = { cv: document.createElement('canvas'), tex: null }; }
    var cv = atlas.cv, W = CEL_W * COLS, H = CEL_H * filas;
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; if (atlas.tex) { atlas.tex.dispose(); atlas.tex = null; } }
    var ctx = cv.getContext('2d'), dig = S3D.MODO === 'digital';
    ctx.clearRect(0, 0, W, H);
    secs.forEach(function (s, i) { pintarCartel(ctx, (i % COLS) * CEL_W, Math.floor(i / COLS) * CEL_H, s, dig); s.celda = i; });
    if (!atlas.tex) {
      atlas.tex = new THREE.CanvasTexture(cv);
      atlas.tex.colorSpace = THREE.SRGBColorSpace;
      atlas.tex.anisotropy = (S3D.RECURSOS && S3D.RECURSOS.maxAniso) || 4;
    }
    atlas.tex.needsUpdate = true;
    atlas.filas = filas;
  }

  /* ---------------------------------------------------------------- armar y quitar */
  var raiz = null, mallas = [], matPiezas = null, matCartel = null, armando = false, version = 0, ultimaFirma = '', seccionesPintadas = [];
  function quitar() {
    version++;
    mallas.forEach(function (m) { if (m.parent) m.parent.remove(m); if (m.geometry) m.geometry.dispose(); });
    mallas = [];
  }
  function sinRayo(m) { m.raycast = function () {}; m.matrixAutoUpdate = false; m.updateMatrix(); return m; }
  function mallaDe(Kc) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(Kc.pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Kc.col, 3));
    g.computeVertexNormals(); g.computeBoundingSphere();
    matPiezas = matPiezas || new THREE.MeshLambertMaterial({ vertexColors: true });
    return sinRayo(new THREE.Mesh(g, matPiezas));
  }
  function encendida() {
    var CONFIG = S3D.CONFIG || {}, M = S3D.Museo, sala = M && M.sala && M.sala.id;
    var op = CONFIG.adornosSecciones;
    if (op === false) return false;
    if (op === true) return true;
    if (Array.isArray(op)) return op.indexOf(sala) >= 0;
    return sala === 1;                                             /* sin ajuste: solo la sala 1 */
  }
  function aplicarVisibilidad() {
    var ver = !html.classList.contains('a11y-sin-adornos');
    if (raiz && raiz.visible !== ver) raiz.visible = ver;
  }
  /* dentro de la recepción de inicio o de la sala de despedida no se pone nada (ya están arregladas) */
  function enCuartoEspecial(x, z) {
    var sala = (S3D.Museo && S3D.Museo.sala) || {};
    return ['bienvenida', 'despedida'].some(function (k) {
      var b = sala[k]; if (!b || !Array.isArray(b.x) || !Array.isArray(b.z)) return false;
      return x > Math.min(b.x[0], b.x[1]) - 0.5 && x < Math.max(b.x[0], b.x[1]) + 0.5 && z > Math.min(b.z[0], b.z[1]) - 0.5 && z < Math.max(b.z[0], b.z[1]) + 0.5;
    });
  }
  function datosSecciones() {
    var M = S3D.Museo, sala = M.sala || {}, porSec = {};
    (M.items && M.items.length ? M.items : M.todos || []).forEach(function (it) {
      if (!it) return; var s = +it.seccion || 1; (porSec[s] = porSec[s] || []).push(it);
    });
    var usados = {}, lista = [];
    Object.keys(porSec).map(Number).sort(function (a, b) { return a - b; }).forEach(function (num) {
      var items = porSec[num], info = sala.infoSecciones && sala.infoSecciones[num];
      var pj = items.filter(function (it) { return it.tipo === 'personaje'; })[0];
      var titulo = (info && info.nombre) || (pj && (pj.nombre || pj.titulo)) || ('Sección ' + num);
      var tema = (info && info.adorno) || temaDe(items, usados);
      usados[tema] = (usados[tema] || 0) + 1;
      lista.push({ num: num, titulo: String(titulo).replace(/\s+/g, ' ').trim(), tema: TEMAS[tema] ? tema : 'cine',
        pie: (sala.nombre ? 'Sala ' + (sala.id || '') : 'Museo Digital').trim(), planta: ['maguey', 'nopal', 'sabila'][(num - 1) % 3] });
    });
    return lista;
  }
  function libreDeLetreros(x, z, K) {
    var H = S3D.Huellas, L = H && H.letreros ? H.letreros() : [];
    for (var i = 0; i < L.length; i++) if (Math.hypot(L[i].x - x, L[i].z - z) < L[i].r + 0.9 * K) return false;
    return true;
  }

  /* la pantalla de carga (sala-3d-carga.js) espera este aviso para abrirse: así los adornos
     aparecen junto con el edificio y no después */
  function avisarListos() { try { document.dispatchEvent(new CustomEvent('focine-adornos', { detail: { listos: true } })); } catch (e) {} }
  function enCarga() { var c = document.getElementById('carga'); return !!(c && !c.classList.contains('is-lista')); }
  function armar() {
    if (armando) return;
    if (!encendida()) { avisarListos(); return; }
    var SV = S3D.SalaViva, S = SV && SV._calendario && SV._calendario._sala3d;
    var H = S3D.Huellas, esc = (S3D.Museo && S3D.Museo.escena) || document.querySelector('a-scene');
    if (!S || !S.lugaresPoco || !H || !H.rejilla || !H.rejilla() || !esc || !esc.object3D || !S3D.Maqueta || !S3D.Maqueta._Constructor) return;
    if (!(S3D.Museo.obras || []).length) return;
    var K = (S3D.Habitada && S3D.Habitada.escala) ? S3D.Habitada.escala() : 2;
    var E = S3D.Entorno, previos = E && E.rinconesUsados ? E.rinconesUsados() : [];
    armando = true;
    var miVersion = ++version;
    S.lugaresPoco(K, previos, function (L) {
      armando = false;
      if (miVersion !== version) return;
      try { construir(L || [], K, esc); } catch (e) { console.warn('[Sala 3D] Adornos de las secciones no disponibles:', e); }
      avisarListos();
    });
  }

  function construir(L, K, esc) {
    var secs = datosSecciones(); if (!secs.length) return;
    var porNum = {}; secs.forEach(function (s) { porNum[s.num] = s; s.lugares = []; });
    L.forEach(function (q) {
      if (!q || !q.seccion || !porNum[q.seccion]) return;                         /* solo los rincones junto a una sección */
      if (enCuartoEspecial(q.x, q.z)) return;
      porNum[q.seccion].lugares.push(q);
    });
    quitar(); USADOS = [];
    if (!raiz) { raiz = new THREE.Group(); raiz.name = 'adornos-de-secciones'; }
    if (raiz.parent !== esc.object3D) esc.object3D.add(raiz);
    var nivel = S3D.Gama && S3D.Gama.nivel ? S3D.Gama.nivel() : 'alta';
    var porSeccion = nivel === 'baja' ? 1 : 2;
    var carteles = [], Constructor = S3D.Maqueta._Constructor;
    secs.forEach(function (s) {
      if (!s.lugares.length) return;
      var Kc = new Constructor(), puestos = 0;
      s.lugares.slice(0, porSeccion).forEach(function (q, i) {
        USADOS.push({ x: q.x, z: q.z });                                          /* (para que las fiestas no se encimen) */
        Kc.guardar().mover(q.x, q.y, q.z).girarY(q.yaw).escalar(K, K, K);
        if (i === 0) {
          tapete(Kc, s.num, 1.7, 1.05, 0.38);
          TEMAS[s.tema](Kc);
        } else {
          tapete(Kc, s.num, 1.0, 0.7, 0.3);
          Kc.en(-0.25, 0, 0.25, 0, function () { maceta(this, s.planta); });
          Kc.en(0.3, 0, 0.32, 0, function () { cantaro(this, 0.9); });
        }
        Kc.soltar();
        /* el cartel enmarcado sobre el rincón principal (si el muro es parejo y no tapa un letrero) */
        if (i === 0 && q.pared && libreDeLetreros(q.pared.x, q.pared.z, K)) {
          carteles.push({ s: s, p: q.pared });
          Kc.guardar().mover(q.pared.x, q.pared.y, q.pared.z).girarY(q.pared.yaw).escalar(K, K, K);
          Kc.en(0, 0, 0.012, 0, function () { this.caja(0.74, 1.0, 0.024, C.maderaOsc); });          /* marco */
          Kc.en(0, 0, 0.026, 0, function () { this.caja(0.68, 0.94, 0.006, C.laton); });
          Kc.en(0, 0.53, 0.06, 0, function () { this.girarX(-0.9).caja(0.025, 0.025, 0.12, C.latonOsc); });   /* brazo */
          Kc.en(0, 0.57, 0.11, 0, function () { this.girarZ(Math.PI / 2).cilindro(0.028, 0.028, 0.36, 8, C.laton); });   /* lamparita de galería */
          Kc.soltar();
        }
        puestos++;
      });
      if (!puestos) return;
      var m = mallaDe(Kc); m.name = 'adornos-seccion-' + s.num; raiz.add(m); mallas.push(m);
    });
    seccionesPintadas = carteles.map(function (cc) { return cc.s; });
    if (carteles.length) {
      pintarAtlas(seccionesPintadas);
      var n = carteles.length, pos = new Float32Array(n * 12), uv = new Float32Array(n * 8), ind = [];
      var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), V = new THREE.Vector3(), Sx = new THREE.Vector3(K, K, K), P = new THREE.Vector3();
      var w = 0.62, h = 0.88, esquinas = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]];
      carteles.forEach(function (cc, i) {
        Eu.set(0, cc.p.yaw, 0); Q.setFromEuler(Eu); V.set(cc.p.x, cc.p.y, cc.p.z); M4.compose(V, Q, Sx);
        esquinas.forEach(function (e, k) {
          P.set(e[0], e[1], 0.031).applyMatrix4(M4);
          pos[i * 12 + k * 3] = P.x; pos[i * 12 + k * 3 + 1] = P.y; pos[i * 12 + k * 3 + 2] = P.z;
        });
        var col = cc.s.celda % COLS, fila = Math.floor(cc.s.celda / COLS), u0 = col / COLS, u1 = (col + 1) / COLS;
        var v1 = 1 - fila / atlas.filas, v0 = 1 - (fila + 1) / atlas.filas;
        uv.set([u0, v0, u1, v0, u1, v1, u0, v1], i * 8);
        var b = i * 4; ind.push(b, b + 1, b + 2, b, b + 2, b + 3);
      });
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(ind); g.computeVertexNormals(); g.computeBoundingSphere();
      /* un poco de brillo propio: como si lo alumbrara su lamparita */
      matCartel = matCartel || new THREE.MeshLambertMaterial({ map: atlas.tex, emissive: new THREE.Color('#3a3530'), emissiveMap: atlas.tex });
      if (matCartel.map !== atlas.tex) { matCartel.map = atlas.tex; matCartel.emissiveMap = atlas.tex; matCartel.needsUpdate = true; }
      var mc = sinRayo(new THREE.Mesh(g, matCartel)); mc.name = 'adornos-carteles'; raiz.add(mc); mallas.push(mc);
    }
    aplicarVisibilidad();
    if (S3D.DEPURAR) console.info('[Sala 3D] Adornos de las secciones: ' + secs.map(function (s) { return s.num + '·' + s.tema + '(' + Math.min(s.lugares.length, porSeccion) + ')'; }).join(' ') + ' · carteles ' + carteles.length);
  }

  /* los carteles se vuelven a pintar con los colores del modo (Antiguo / Digital) */
  function repintar() {
    if (!atlas || !seccionesPintadas.length) return;
    var pinta = function () { try { pintarAtlas(seccionesPintadas); } catch (e) {} };
    if (S3D.esperarFuentes) S3D.esperarFuentes().then(pinta); else pinta();
  }

  /* ---------------------------------------------------------------- arranque */
  var programado = 0;
  function pedirArmar(ms) {
    clearTimeout(programado);
    var ya = enCarga();
    programado = setTimeout(function () {
      var ir = function () { if (S3D.esperarFuentes) S3D.esperarFuentes().then(armar); else armar(); };
      if (window.requestIdleCallback && !ya) window.requestIdleCallback(ir, { timeout: 2000 }); else ir();
    }, ya ? 0 : ms);
  }
  function iniciar() {
    /* cuando ya se acomodaron las bancas, la vida cotidiana y el gato: los adornos buscan sus rincones */
    document.addEventListener('focine-rincones', function (e) {
      if (e.detail && e.detail.listos) pedirArmar(800);
      else quitar();                                                /* se van a reacomodar: se espera el siguiente aviso */
    });
    /* por si la sala no tiene bancas ni vida cotidiana (nadie avisa): se arma solo, ya que la sala cargó */
    var esperas = 0, pruebas = 0;
    (function esperar() {
      if (mallas.length) return;
      var paso = enCarga() ? 300 : 2500;                               /* en la carga se revisa más seguido */
      if (armando) { setTimeout(esperar, paso); return; }
      var E = S3D.Entorno, listos = E && E.rinconesListos && E.rinconesListos();
      if (!listos && (esperas += paso / 2500) <= 12) { setTimeout(esperar, paso); return; }   /* hasta ~30 s esperando a las bancas */
      if (++pruebas > 4) return;                                       /* la sala no tiene dónde: no se insiste */
      pedirArmar(0);
      setTimeout(esperar, 6000);
    })();
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) {
        if (ms[i].attributeName === 'class') aplicarVisibilidad();
        else if (ms[i].attributeName === 'data-mode') repintar();
      }
    }).observe(html, { attributes: true, attributeFilter: ['class', 'data-mode'] });
  }
  var escena = document.querySelector('a-scene');
  var empezar = function () { setTimeout(iniciar, enCarga() ? 0 : 4000); };
  if (escena && escena.hasLoaded) empezar();
  else if (escena) escena.addEventListener('loaded', empezar, { once: true });
  else document.addEventListener('DOMContentLoaded', function () { var e2 = document.querySelector('a-scene'); if (e2 && e2.hasLoaded) empezar(); else if (e2) e2.addEventListener('loaded', empezar, { once: true }); });

  var USADOS = [];
  S3D.AdornosSecciones = { armar: function () { pedirArmar(0); }, quitar: quitar, usados: function () { return USADOS.slice(); }, _temas: TEMAS, _tapete: tapete, _maceta: maceta, _cantaro: cantaro, _temaDe: temaDe, _pintarCartel: pintarCartel, _datos: datosSecciones };
});