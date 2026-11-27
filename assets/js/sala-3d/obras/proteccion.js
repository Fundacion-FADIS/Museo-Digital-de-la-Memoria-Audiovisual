/* obras/proteccion.js
   PROTECCIÓN DE LAS OBRAS
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 15186–15366).
   Comparte con otros archivos: activarProteccion.
   Usa de otros archivos: plantilla, datosMuseo, limpiarTexto, mostrarAviso, cerrarModal, CONFIG, ESTA_TACTIL, Museo.
*/
SalaPartes.parte('obras/proteccion', function* (S3D) {
  'use strict';
  S3D.activarProteccion = activarProteccion;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, limpiarTexto = S3D.limpiarTexto,
      mostrarAviso = S3D.mostrarAviso, cerrarModal = S3D.cerrarModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo;

  /* ======================================================================
     PROTECCIÓN DE LAS OBRAS
     Dificulta copiar, guardar o capturar las fotos del acervo:
       - Sin clic derecho ("Guardar imagen como", "Copiar imagen"), sin
         arrastrar la imagen y sin menú de pulsación larga en celular.
       - Bloquea Ctrl/Cmd + S, U, P, C (sobre obras) y F12, Ctrl+Shift+I/J/C.
       - Tecla Impr Pant: borra el portapapeles y cubre las obras un instante.
       - Si la ventana pierde el foco (herramienta Recortes, Win+Shift+S,
         cambio de app), las obras de la ficha se difuminan.
       - Al imprimir, la página sale en blanco.
       - Marca de agua con el nombre de la institución sobre la foto.
       - Si se detectan las herramientas de desarrollo abiertas, se cubren
         las obras con un aviso.
     IMPORTANTE: ningún sitio web puede impedir al 100 % una captura (el
     sistema operativo o un celular pueden tomarla igual). Todo esto hace
     que copiar sea difícil y deja claro que el material está protegido.
     ====================================================================== */
  function activarProteccion() {
    if (!CONFIG.proteger) return;
    var html = document.documentElement;

    // --- Estilos ---
    var css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = 'assets/css/sala-3d-proteccion.css';
    document.head.appendChild(css);

    var bloqueo = document.createElement('div');
    bloqueo.className = 'mm-bloqueo';
    bloqueo.setAttribute('role', 'alert');
    bloqueo.innerHTML = plantilla('tpl-bloqueo');
    document.body.appendChild(bloqueo);

    // --- Marca de agua en la ficha y en el zoom ---
    if (CONFIG.marcaDeAgua) {
      var base = limpiarTexto(datosMuseo().institucion) || 'Contenido protegido';
      var texto = Museo.textoMarca || base, marcas = [];
      var marca = function () {
        var m = document.createElement('div');
        m.className = 'mm-marca'; m.setAttribute('aria-hidden', 'true');
        m.innerHTML = plantilla('tpl-marca-agua');
        m.querySelector('text').textContent = texto.toUpperCase();
        marcas.push(m);
        return m;
      };
      /* Calcula la marca para una imagen de proporción ancho/alto dada: el lienzo del dibujo
         toma esa misma proporción y el largo del texto inclinado se limita para que quepa
         completo, con margen, dentro de la foto. */
      var ajustarMarca = function (m, img, redonda) {
        var w = img.naturalWidth || 4, h = img.naturalHeight || 3, ar = w / h;
        var W = ar >= 1 ? 100 * ar : 100, H = ar >= 1 ? 100 : 100 / ar;
        var ang = 24 * Math.PI / 180, margen = redonda ? 0.62 : 0.86;      /* retratos con arco: más margen */
        var fs = Math.min(W, H) * 0.07;
        var L = Math.min(margen * W / Math.cos(ang), (margen * H - fs * 1.3) / Math.sin(ang));
        fs = Math.min(fs, L / (Math.max(8, texto.length) * 0.62));          /* letras sin deformar: solo cambia el espaciado */
        var svg = m.querySelector('svg'), t = m.querySelector('text');
        svg.setAttribute('viewBox', '0 0 ' + W.toFixed(2) + ' ' + H.toFixed(2));
        t.setAttribute('x', (W / 2).toFixed(2)); t.setAttribute('y', (H / 2).toFixed(2));
        t.setAttribute('font-size', fs.toFixed(2));
        t.setAttribute('textLength', L.toFixed(2));
        t.setAttribute('transform', 'rotate(-24 ' + (W / 2).toFixed(2) + ' ' + (H / 2).toFixed(2) + ')');
      };
      var btn = document.querySelector('.mm-img-btn'), foto = btn && btn.querySelector('img');
      if (btn && foto) {
        var marcaFicha = marca();
        btn.appendChild(marcaFicha);
        var alCargar = function () { var card = btn.closest('.mm-card'); ajustarMarca(marcaFicha, foto, !!(card && card.classList.contains('es-personaje'))); };
        marcaFicha.__rehacer = function () { if (foto.complete && foto.naturalWidth) alCargar(); };
        foto.addEventListener('load', alCargar);
        if (foto.complete && foto.naturalWidth) alCargar();
      }
      var zoom = document.querySelector('.mm-zoom'), grande = zoom && zoom.querySelector('img');
      if (zoom && grande) {
        zoom.style.position = 'fixed';
        var marco = document.createElement('span');
        marco.className = 'mm-zoom__marco';
        grande.parentNode.insertBefore(marco, grande);
        marco.appendChild(grande);
        var marcaZoom = marca();
        marco.appendChild(marcaZoom);
        var alCargarZoom = function () { ajustarMarca(marcaZoom, grande, false); };
        marcaZoom.__rehacer = function () { if (grande.complete && grande.naturalWidth) alCargarZoom(); };
        grande.addEventListener('load', alCargarZoom);
        if (grande.complete && grande.naturalWidth) alCargarZoom();
      }
      /* La ficha avisa de quién es el archivo y la marca se rehace con ese nombre */
      Museo.ponerMarca = function (nuevo) {
        nuevo = nuevo || base;
        if (nuevo === texto) return;
        texto = nuevo;
        marcas.forEach(function (m) {
          m.querySelector('text').textContent = texto.toUpperCase();
          if (m.__rehacer) m.__rehacer();
        });
      };
    }

    // --- Velo temporal ---
    var tVelo = null;
    function velo(ms) {
      html.classList.add('mm-velo');
      clearTimeout(tVelo);
      if (ms) tVelo = setTimeout(function () { html.classList.remove('mm-velo'); }, ms);
    }
    function quitarVelo() { clearTimeout(tVelo); html.classList.remove('mm-velo'); }

    // --- Clic derecho, arrastrar, copiar ---
    document.addEventListener('contextmenu', function (e) { e.preventDefault(); }, true);
    document.addEventListener('dragstart', function (e) {
      if (e.target && (e.target.tagName === 'IMG' || e.target.tagName === 'CANVAS' || e.target.tagName === 'VIDEO')) e.preventDefault();
    }, true);
    document.addEventListener('copy', function (e) {
      var sel = window.getSelection && String(window.getSelection());
      if (!sel || Museo.abierto) { e.preventDefault(); if (e.clipboardData) e.clipboardData.setData('text/plain', ''); }
    }, true);

    // --- Teclas ---
    document.addEventListener('keydown', function (e) {
      var k = (e.key || '').toLowerCase(), mod = e.ctrlKey || e.metaKey;
      var bloquear =
        e.key === 'F12' ||
        (mod && e.shiftKey && (k === 'i' || k === 'j' || k === 'c' || k === 'k')) ||   // herramientas de desarrollo
        (e.metaKey && e.altKey && (k === 'i' || k === 'j' || k === 'c' || k === 'u')) || // Mac
        (mod && (k === 'u' || k === 's' || k === 'p')) ||                              // ver código, guardar, imprimir
        (mod && k === 'c' && Museo.abierto) ||
        (e.metaKey && e.shiftKey && (k === '3' || k === '4' || k === '5' || k === 's')); // capturas en Mac / Win+Shift+S
      if (bloquear) {
        e.preventDefault(); e.stopPropagation();
        if (k === 's' && e.shiftKey) velo(3000);
        mostrarAviso('Este acervo está protegido. Disfrútalo aquí, en el museo', 3200, { icono: 'candado' });
      }
    }, true);

    // Impr Pant: el navegador solo avisa al soltar la tecla
    document.addEventListener('keyup', function (e) {
      if (e.key === 'PrintScreen' || e.keyCode === 44) {
        velo(2500);
        try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(''); } catch (x) {}
        mostrarAviso('Para cuidar el acervo, las capturas de pantalla no están permitidas', 3600, { icono: 'candado' });
      }
    }, true);

    // --- Pérdida de foco (Recortes, Win+Shift+S, cambiar de ventana) ---
    // No se activa si el foco se fue al reproductor de YouTube o si el visitante
    // está caminando con el mouse capturado.
    window.addEventListener('blur', function () {
      setTimeout(function () {
        var act = document.activeElement;
        if (act && act.tagName === 'IFRAME') return;
        if (document.hasFocus()) return;
        if (Museo.abierto) velo(0);
      }, 0);
    });
    window.addEventListener('focus', quitarVelo);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) velo(0); else quitarVelo();
    });

    // --- Herramientas de desarrollo abiertas (acopladas a la ventana) ---
    if (CONFIG.detectarDevTools && !ESTA_TACTIL) {
      var revisar = function () {
        if (!window.outerWidth || !window.innerWidth || !window.innerHeight) return;
        // Se comparan proporciones y no píxeles: el zoom del navegador cambia
        // ancho y alto por igual, en cambio las herramientas acopladas solo
        // "roban" espacio de un lado. Umbrales amplios para no confundir la
        // barra lateral de Edge u otras barras del navegador.
        var rw = window.outerWidth / window.innerWidth;
        var rh = window.outerHeight / window.innerHeight;
        var abiertas = (rw - rh > 0.35) || (rh - rw > 0.5);
        if (abiertas !== html.classList.contains('mm-devtools')) {
          html.classList.toggle('mm-devtools', abiertas);
          if (abiertas) {
            if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
            if (Museo.abierto) cerrarModal();
          }
        }
      };
      window.addEventListener('resize', revisar);
      setInterval(revisar, 1500);
      revisar();
    }
  }
});
