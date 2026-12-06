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
    /* dic. 2026: EN GRÁFICAS INTEGRADAS, POR PARTES. Dibujar toda la sala de un golpe sube TODAS las texturas y
       sombreadores en un solo cuadro; en una Intel de laptop eso puede pasar de 2 s y Windows reinicia la tarjeta de
       video (pantalla negra, la sala «no carga»). Aquí se dibuja de a pocas piezas por cuadro, con la misma pantalla puesta. */
    if (window.FOCINE_GPU_INTEGRADA || window.FOCINE_EQUIPO_MODESTO || window.FOCINE_MODO_SEGURO) { calentarPorPartes(hecho); return; }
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
  function calentarPorPartes(hecho) {
    var r = escena.renderer, cam = escena.camera, sc = escena.object3D;
    if (!r || !cam || !sc) { hecho(); return; }
    var piezas = [];
    sc.traverse(function (o) { if ((o.isMesh || o.isPoints || o.isLine || o.isSprite) && o.visible) piezas.push(o); });
    var tanda = window.FOCINE_MODO_SEGURO ? 12 : window.FOCINE_EQUIPO_MODESTO ? 24 : 48, i = 0, t00 = performance.now();
    var paso = function () {
      if (i >= piezas.length || performance.now() - t00 > 20000) { hecho(); return; }    /* nunca más de 20 s */
      var fin = Math.min(piezas.length, i + tanda), k, apagadas = [], quitados = [];
      for (k = 0; k < piezas.length; k++) {
        var o = piezas[k];
        if (k >= i && k < fin) { if (o.frustumCulled) { o.frustumCulled = false; quitados.push(o); } }
        else if (o.visible) { o.visible = false; apagadas.push(o); }
      }
      try { r.render(sc, cam); } catch (e) {}
      for (k = 0; k < apagadas.length; k++) apagadas[k].visible = true;
      for (k = 0; k < quitados.length; k++) quitados[k].frustumCulled = true;
      i = fin;
      /* un respiro entre tandas: la tarjeta termina lo suyo antes de la siguiente */
      requestAnimationFrame(function () { setTimeout(paso, 16); });
    };
    requestAnimationFrame(function () { setTimeout(paso, 30); });
  }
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

  /* ¿NO TERMINA DE CARGAR? (dic. 2026) — si el edificio no llega, la tarjeta de video falla o pasan 35 s, la pantalla
     ofrece abrir la sala en MODO SEGURO (lo mínimo, para equipos viejos) y muestra qué falló, para poder arreglarlo. */
  var ayudaPuesta = false;
  var ofrecerAyuda = function (motivo) {
    if (cerrado || ayudaPuesta || !carga.parentNode) return; ayudaPuesta = true;
    var caja = document.createElement('div'); caja.className = 'carga__ayuda'; caja.setAttribute('role', 'alert');
    var seguro = !!window.FOCINE_MODO_SEGURO;
    caja.innerHTML = '<p class="carga__ayuda-t"></p><div class="carga__ayuda-b"></div><details class="carga__ayuda-d"><summary>Detalles para el equipo del museo</summary><pre></pre></details>';
    caja.querySelector('.carga__ayuda-t').textContent = motivo + (seguro ? ' Prueba recargar la página.' : ' Puedes abrir la sala en modo seguro: se ve más sencilla, pero funciona en equipos viejos.');
    var bs = caja.querySelector('.carga__ayuda-b');
    var boton = function (txt, fn, pri) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; if (pri) b.className = 'es-pri'; b.addEventListener('click', fn); bs.appendChild(b); };
    if (!seguro) boton('Abrir en modo seguro', function () { var u = new URL(location.href); u.searchParams.set('seguro', '1'); location.replace(u.toString()); }, true);
    boton('Volver a intentar', function () { location.reload(); }, seguro);
    var info = ['Tarjeta: ' + (window.FOCINE_TARJETA || '¿?'), 'Memoria: ' + (navigator.deviceMemory || '¿?') + ' GB · núcleos: ' + (navigator.hardwareConcurrency || '¿?'),
      'Equipo modesto: ' + (window.FOCINE_EQUIPO_MODESTO ? 'sí' : 'no') + ' · integrada: ' + (window.FOCINE_GPU_INTEGRADA ? 'sí' : 'no') + ' · seguro: ' + (seguro ? 'sí' : 'no'),
      'WebGPU: ' + (window.FOCINE_WEBGPU ? [window.FOCINE_WEBGPU.fabricante, window.FOCINE_WEBGPU.arquitectura, window.FOCINE_WEBGPU.respaldo ? 'por software' : ''].filter(Boolean).join(' · ') || 'sí' : (navigator.gpu ? 'sin respuesta' : 'no lo tiene este navegador')),
      'Navegador: ' + navigator.userAgent].concat((window.__mmErr || []).map(function (e) { return '· ' + e; }));
    caja.querySelector('pre').textContent = info.join('\n');
    var dentro = carga.querySelector('.carga__estado'); (dentro && dentro.parentNode ? dentro.parentNode : carga).appendChild(caja);
  };
  setTimeout(function () { ofrecerAyuda('La sala está tardando más de lo normal.'); }, 35000);
  modelo.addEventListener('model-error', function () { ofrecerAyuda('No se pudo abrir el edificio 3D en este equipo.'); });
  document.getElementById('museo-modelo').addEventListener('model-error', function () { ofrecerAyuda('No se pudo abrir el edificio 3D en este equipo.'); });
  escena.addEventListener('renderstart', function () {
    var cv = escena.canvas; if (cv) cv.addEventListener('webglcontextlost', function () { setTimeout(function () { ofrecerAyuda('La tarjeta de video de este equipo se reinició.'); }, 1500); });
  });
  if (!window.WebGLRenderingContext) ofrecerAyuda('Este navegador no puede mostrar 3D.');
  var est = document.createElement('style');
  est.textContent = '.carga__ayuda{margin:14px auto 0;max-width:520px;padding:14px 16px;border-radius:14px;background:rgba(20,12,6,.82);color:#fbf1da;border:1px solid rgba(240,197,106,.5);font:14px/1.45 system-ui,sans-serif;text-align:left}' +
    '.carga__ayuda-t{margin:0 0 10px}.carga__ayuda-b{display:flex;flex-wrap:wrap;gap:8px}' +
    '.carga__ayuda-b button{min-height:40px;padding:8px 14px;border-radius:999px;border:1px solid rgba(240,197,106,.6);background:transparent;color:inherit;font:700 14px system-ui,sans-serif;cursor:pointer}' +
    '.carga__ayuda-b button.es-pri{background:#f0c56a;color:#2a1d10;border-color:transparent}' +
    '.carga__ayuda-d{margin-top:10px;font-size:12px;opacity:.85}.carga__ayuda-d pre{white-space:pre-wrap;word-break:break-word;margin:6px 0 0;font:11px/1.4 ui-monospace,monospace;max-height:160px;overflow:auto}';
  document.head.appendChild(est);
})();