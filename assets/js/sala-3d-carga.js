/* ======================================================================
   SALA 3D · PANTALLA DE CARGA (progreso real del GLB, datos de la sala y consejos)
   Antes estaba dentro de un <script> al final de sala-3d.html.
   ====================================================================== */
/* Pantalla de carga: progreso real del GLB, datos de la sala y consejos */
(function () {
  var carga = document.getElementById('carga');
  var barra = document.getElementById('carga-progreso');
  var pct = document.getElementById('carga-pct');
  var estado = document.getElementById('carga-estado');
  var tren = document.getElementById('carga-tren');
  var sol = document.getElementById('carga-sol');
  var consejo = document.getElementById('carga-consejo');
  var escena = document.querySelector('a-scene');
  var modelo = document.getElementById('modelo-museo');
  var limpio = function (t) { return String(t || '').replace(/\s+/g, ' ').trim(); };

  /* Nombre y descripción de la sala desde data.js (?sala=N) */
  /* data.js declara "const museoData", que no queda en window: se lee directo */
  var datos = (typeof museoData !== 'undefined') ? museoData : window.museoData;
  if (datos) {
    var museoData_ = datos;
    if (museoData_.institucion) document.getElementById('carga-institucion').textContent = museoData_.institucion;
    var id = parseInt((location.search.match(/[?&]sala=(\d+)/) || [])[1] || '1', 10);
    var sala = (museoData_.salas || []).filter(function (s) { return s.id === id; })[0];
    if (sala) {
      document.getElementById('carga-num').textContent = 'Sala ' + (id < 10 ? '0' : '') + id;
      document.getElementById('carga-titulo').textContent = limpio(sala.nombre).replace(/\.$/, '');
      document.getElementById('carga-desc').textContent = limpio(sala.descripcion);
      document.title = 'Sala ' + id + ' · ' + limpio(sala.nombre).replace(/\.$/, '') + ' — Museo Digital de la Memoria Audiovisual';
    }
  }

  var tactil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  var CONSEJOS = tactil ? [
    '<b>Para caminar</b> usa el control de la esquina; <b>arrastra</b> la pantalla para mirar.',
    '<b>Toca una obra</b> para abrir su ficha con la foto en grande.',
    'El <b>recorrido guiado</b> te lleva obra por obra sin que tengas que caminar.',
    'Se recomienda usar <b>audífonos</b> para escuchar el ambiente de la sala.'
  ] : [
    '<b>Camina</b> con W A S D o las flechas; mantén <b>Shift</b> para ir más rápido.',
    'Apunta a una obra y haz <b>clic</b> o pulsa <b>E</b> para abrir su ficha.',
    'El <b>recorrido guiado</b> te lleva obra por obra: pulsa N para avanzar.',
    'Pulsa <b>M</b> para silenciar el ambiente y <b>Escape</b> para soltar el mouse.',
    'Se recomienda usar <b>audífonos</b> para escuchar el ambiente de la sala.'
  ];
  var ic = 0;
  var mostrarConsejo = function () {
    consejo.classList.add('is-cambio');
    setTimeout(function () { consejo.innerHTML = CONSEJOS[ic++ % CONSEJOS.length]; consejo.classList.remove('is-cambio'); }, 350);
  };
  consejo.innerHTML = CONSEJOS[ic++];
  var rota = setInterval(mostrarConsejo, 4500);

  var actual = 0;
  var poner = function (p, txt) {
    p = Math.max(3, Math.min(100, p));
    if (p < actual) p = actual;   /* nunca retrocede */
    actual = p;
    barra.style.transform = 'scaleX(' + (p / 100).toFixed(3) + ')';   /* solo transform: no recalcula la página mientras carga */
    pct.textContent = Math.round(p) + '%';
    var k = p / 100;
    tren.setAttribute('transform', 'translate(' + (-40 + k * 470).toFixed(1) + ' 0)');
    sol.setAttribute('transform', 'translate(' + (150 + k * 170).toFixed(1) + ' ' + (150 - k * 105).toFixed(1) + ')');
    if (txt) estado.textContent = txt;
  };
  poner(3);
  modelo.addEventListener('progress', function (e) {
    var d = e.detail || {};
    if (d.totalBytes) poner(d.loadedBytes / d.totalBytes * 85,
      'Descargando el edificio… ' + Math.round(d.loadedBytes / 1048576) + ' de ' + Math.round(d.totalBytes / 1048576) + ' MB');
  });
  document.getElementById('museo-modelo').addEventListener('model-loaded', function () {
    poner(92, 'Colocando las obras…');
  });
  var cerrado = false;
  var cerrar = function () {
    if (cerrado) return; cerrado = true;
    poner(100, 'Listo. Bienvenido a la sala');
    clearInterval(rota);
    setTimeout(function () { carga.classList.add('is-lista'); }, 450);
    /* Ya invisible, se quita del documento: deja de animarse y de ocupar memoria */
    setTimeout(function () { if (carga.parentNode) carga.parentNode.removeChild(carga); }, 1800);
  };
  /* La pantalla se abre cuando el edificio YA tiene puesto todo lo suyo: bancas, gato, vitrola,
     máquina de coser, la señora que barre, el perro, las gallinas… (escena/entorno-vivo.js avisa con
     "focine-rincones") y los adornos de las secciones (escena/adornos-de-secciones.js avisa con
     "focine-adornos"). Mientras esta pantalla está puesta, esos archivos arman todo de corrido,
     sin esperar ratos libres. Así nada "aparece después" frente al visitante. */
  /* LA RECEPCIÓN (sala de bienvenida, escena/sala-de-bienvenida.js): si la sala la tiene en data.js, la
     pantalla espera también su aviso "focine-bienvenida": el cuarto armado con su mostrador, carteles,
     fotos, televisor y letrero. Así, al abrir, la recepción ya está completa (igual que en la sala de
     las mujeres, donde todo se arma mientras se ve esta pantalla). */
  var conBienvenida = !!(sala && sala.bienvenida && sala.bienvenida.x && sala.bienvenida.z);
  /* LAS OBRAS: la pantalla espera también a que las fotos y videos de la sección donde apareces (y los
     retratos) ya estén colgados — carga/carga-por-zonas.js avisa con "focine-obras". Las demás secciones
     no se cargan aquí: aparecen al visitarlas. */
  /* LA LUZ DEL SOL (o de la luna) por puertas y ventanas: escena/entorno-vivo.js avisa con "focine-luz"
     cuando ya está puesta, así al abrir ya se ve el dibujo de los vitrales en el piso. */
  var hay = { colisiones: false, rincones: false, adornos: false, bienvenida: !conBienvenida, obras: !!window.__focineObrasListas, luz: false }, esperaLuz = 0;
  var esperaAdornos = 0;
  /* CALENTAR LA TARJETA DE VIDEO (dic. 2026): justo antes de abrir se dibuja la sala COMPLETA una vez, sin dejar nada
     fuera de cuadro (lo de atrás de ti, las otras secciones…). Así todos los modelos, texturas y sombreadores suben a la
     tarjeta de video ahora, con esta pantalla puesta, y no en tu primer vistazo alrededor: ahí era un tirón de hasta 4 s.
     Se dibuja en el mismo lienzo (tapado por esta pantalla), para que los sombreadores sean exactamente los de la sala. */
  hay.calentado = false;
  var calentar = function () {
    if (hay.calentando) return; hay.calentando = true;
    var hecho = function () { hay.calentado = true; hay.calentando = false; setTimeout(revisar, 60); };
    /* se espera un cuadro para que el texto «Preparando la vista…» alcance a verse */
    requestAnimationFrame(function () { setTimeout(function () {
      var r = escena.renderer, cam = escena.camera, sc = escena.object3D, quitados = [];
      try {
        if (r && cam && sc) {
          sc.traverse(function (o) { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.frustumCulled) { o.frustumCulled = false; quitados.push(o); } });
          var t0 = performance.now();
          r.render(sc, cam);
          if (window.console && /[?&]debug=1\b/.test(location.search)) console.info('[Carga] sala calentada: ' + quitados.length + ' piezas subidas a la tarjeta de video en ' + Math.round(performance.now() - t0) + ' ms');
        }
      } catch (e) {}
      quitados.forEach(function (o) { o.frustumCulled = true; });
      hecho();
    }, 30); });
  };
  var revisar = function () {
    if (cerrado || !hay.colisiones || !hay.rincones || !hay.adornos) return;
    if (!hay.bienvenida) { poner(98, 'Preparando la recepción…'); return; }
    if (!hay.obras) { poner(98, 'Colgando las fotografías…'); return; }
    if (!hay.luz) {
      poner(99, 'Dejando entrar la luz por las ventanas…');
      if (!esperaLuz) esperaLuz = setTimeout(function () { hay.luz = true; revisar(); }, 10000);   // respaldo: la luz no detiene la sala
      return;
    }
    if (!hay.calentado) { poner(99, 'Preparando la vista…'); calentar(); return; }
    /* dos cuadros dibujados (y un respiro) para que todo ya esté en pantalla al abrir */
    requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(cerrar, 150); }); });
  };
  escena.addEventListener('colisiones-listas', function () {
    hay.colisiones = true;
    poner(95, 'Colocando los objetos de la sala…');
    setTimeout(cerrar, conBienvenida ? 40000 : 25000);   // respaldo: si algo no avisa, la sala se abre igual
    revisar();
  }, { once: true });
  document.addEventListener('focine-rincones', function (e) {
    if (!e.detail || !e.detail.listos || hay.rincones) return;
    hay.rincones = true;
    poner(98, 'Últimos detalles de la sala…');
    clearTimeout(esperaAdornos);
    esperaAdornos = setTimeout(function () { hay.adornos = true; revisar(); }, 6000);   // los adornos no tardan más de esto
    revisar();
  });
  document.addEventListener('focine-adornos', function () {
    hay.adornos = true;
    clearTimeout(esperaAdornos);
    revisar();
  });
  document.addEventListener('focine-obras', function () {
    hay.obras = true;
    revisar();
  });
  document.addEventListener('focine-luz', function () {
    hay.luz = true;
    clearTimeout(esperaLuz);
    revisar();
  });
  document.addEventListener('focine-bienvenida', function () {
    hay.bienvenida = true;
    revisar();
  });
  setTimeout(cerrar, 60000);   // respaldo: nunca dejar la pantalla bloqueada
})();