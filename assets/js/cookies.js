/* ============================================================
   AVISO DE COOKIES — Archivo FOCINE
   · Google Analytics y el Pixel de Meta NO se cargan hasta que la
     persona acepta. Mientras tanto no se hace ninguna conexión con
     Google Analytics ni con Meta y no se instala ninguna cookie suya.
   · La decisión se guarda 12 meses en el navegador
     (almacenamiento local: "focine-consentimiento").
   · Cualquier botón o enlace con el atributo data-cookies-abrir
     vuelve a abrir las preferencias.

   IMPORTANTE: Google Analytics y el Pixel deben cargarse SOLO desde
   este archivo. Si su código también está pegado en el HTML, bórralo
   de ahí; si no, se cargarían sin permiso.
   ============================================================ */
(function () {
  'use strict';

  /* ---------- 1. CONFIGURACIÓN: pon aquí tus identificadores ----------
     Estos dos identificadores son públicos (cualquiera puede verlos en
     cualquier sitio que use estas herramientas): no son contraseñas.
     Deja las comillas vacías ('') en la herramienta que no uses. */
  var CONFIG = {
    GA_ID: '',        /* Google Analytics 4, por ejemplo: 'G-ABC123XYZ9' */
    PIXEL_ID: '',     /* Pixel de Meta, por ejemplo: '123456789012345' */
    version: 1,       /* súbelo (2, 3…) si cambias las herramientas: se vuelve a preguntar */
    meses: 12,        /* cuánto dura la decisión */
    urlCookies: 'politica-de-cookies.html',
    urlPrivacidad: 'aviso-privacidad.html'
  };

  var CLAVE = 'focine-consentimiento';
  var hayMedicion = !!CONFIG.GA_ID;
  var hayDifusion = !!CONFIG.PIXEL_ID;

  /* ---------- 2. Guardar y leer la decisión ---------- */
  function leer() {
    try {
      var d = JSON.parse(localStorage.getItem(CLAVE));
      if (!d || d.version !== CONFIG.version) return null;
      if (!d.fecha || Date.now() - d.fecha > CONFIG.meses * 30.5 * 86400000) return null;
      return d;
    } catch (e) { return null; }
  }
  function guardar(medicion, difusion) {
    var d = { version: CONFIG.version, fecha: Date.now(), medicion: !!medicion, difusion: !!difusion };
    try { localStorage.setItem(CLAVE, JSON.stringify(d)); } catch (e) { }
    return d;
  }

  /* ---------- 3. Borrar cookies de terceros al retirar el permiso ---------- */
  function borrarCookies(prefijos) {
    var partes = location.hostname.split('.');
    var dominios = ['', location.hostname];
    for (var i = 1; i < partes.length - 1; i++) dominios.push('.' + partes.slice(i).join('.'));
    if (partes.length > 1) dominios.push('.' + location.hostname);
    document.cookie.split(';').forEach(function (c) {
      var nombre = c.split('=')[0].trim();
      if (!prefijos.some(function (p) { return nombre.indexOf(p) === 0; })) return;
      dominios.forEach(function (dom) {
        document.cookie = nombre + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (dom ? '; domain=' + dom : '');
      });
    });
  }

  /* ---------- 4. Cargar las herramientas (solo con permiso) ---------- */
  var gaCargado = false, pixelCargado = false;

  function cargarGA() {
    if (gaCargado || !hayMedicion) return;
    gaCargado = true;
    window['ga-disable-' + CONFIG.GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    /* Solo medición: nada de publicidad ni de perfiles publicitarios */
    window.gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    window.gtag('js', new Date());
    window.gtag('config', CONFIG.GA_ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(CONFIG.GA_ID);
    document.head.appendChild(s);
  }
  function apagarGA() {
    if (!hayMedicion) return;
    window['ga-disable-' + CONFIG.GA_ID] = true;   /* Analytics deja de enviar datos de inmediato */
    borrarCookies(['_ga', '_gid', '_gat']);
  }

  function cargarPixel() {
    if (!hayDifusion) return;
    if (pixelCargado) { if (window.fbq) window.fbq('consent', 'grant'); return; }
    pixelCargado = true;
    /* Código oficial del Pixel de Meta */
    (function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = true; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = true; t.src = v;
      s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('consent', 'grant');
    window.fbq('init', CONFIG.PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  function apagarPixel() {
    if (!hayDifusion) return;
    if (window.fbq) window.fbq('consent', 'revoke');
    borrarCookies(['_fbp', '_fbc']);
  }

  function aplicar(d) {
    if (d && d.medicion) cargarGA(); else apagarGA();
    if (d && d.difusion) cargarPixel(); else apagarPixel();
    try { document.dispatchEvent(new CustomEvent('focine-cookies', { detail: d })); } catch (e) { }
  }

  /* ---------- 5. El aviso ---------- */
  var caja = null, vista = 'aviso', volverA = null;

  function interruptor(id, activo) {
    return '<label class="cookies-interruptor"><input type="checkbox" id="' + id + '"' + (activo ? ' checked' : '') +
      ' aria-describedby="' + id + '-d"><span aria-hidden="true"></span><em aria-hidden="true">' + (activo ? 'Sí' : 'No') + '</em></label>';
  }

  function pintar() {
    var d = leer() || { medicion: false, difusion: false };
    var enlaces = ' <a href="' + CONFIG.urlCookies + '">Política de cookies</a> · <a href="' + CONFIG.urlPrivacidad + '">Aviso de privacidad</a>';

    if (vista === 'aviso') {
      caja.innerHTML =
        '<h2 id="cookiesTitulo" tabindex="-1">Tú decides sobre las cookies</h2>' +
        '<p id="cookiesTexto">Este museo guarda en tu dispositivo solo lo necesario para recordar tus ajustes. ' +
        'Con tu permiso usamos además ' +
        (hayMedicion ? 'Google Analytics para contar visitas' : '') +
        (hayMedicion && hayDifusion ? ' y ' : '') +
        (hayDifusion ? 'el Pixel de Meta para medir nuestra difusión en Facebook e Instagram' : '') +
        '. Si dices que no, el museo funciona igual.' + enlaces + '</p>' +
        '<div class="cookies-botones">' +
        '<button type="button" class="cookies-btn cookies-btn--lleno" data-ck="todo">Aceptar todo</button>' +
        '<button type="button" class="cookies-btn cookies-btn--lleno" data-ck="nada">Solo lo necesario</button>' +
        '<button type="button" class="cookies-btn cookies-btn--texto" data-ck="elegir">Elegir una por una</button>' +
        '</div>';
    } else {
      caja.innerHTML =
        '<h2 id="cookiesTitulo" tabindex="-1">Preferencias de cookies</h2>' +
        '<p id="cookiesTexto">Enciende solo lo que quieras permitir. Puedes cambiarlo cuando quieras.' + enlaces + '</p>' +
        '<ul class="cookies-opciones">' +
        '<li><div><strong>Necesarias</strong><span class="cookies-desc">Recuerdan tus ajustes de accesibilidad, el modo del sitio y tu avance en las salas. Se quedan en tu dispositivo.</span></div>' +
        '<span class="cookies-siempre">Siempre activas</span></li>' +
        (hayMedicion ? '<li><div><strong>Medición</strong><span class="cookies-desc" id="ckMedicion-d">Google Analytics: cuenta las visitas y qué salas se recorren más.</span></div>' +
          interruptor('ckMedicion', d.medicion) + '</li>' : '') +
        (hayDifusion ? '<li><div><strong>Difusión</strong><span class="cookies-desc" id="ckDifusion-d">Pixel de Meta: mide si nuestras publicaciones en Facebook e Instagram acercan visitantes.</span></div>' +
          interruptor('ckDifusion', d.difusion) + '</li>' : '') +
        (!hayMedicion && !hayDifusion ? '<li><div><span class="cookies-desc">Por ahora este sitio no usa cookies de medición ni de difusión.</span></div></li>' : '') +
        '</ul>' +
        '<div class="cookies-botones">' +
        '<button type="button" class="cookies-btn cookies-btn--lleno" data-ck="guardar">Guardar mi elección</button>' +
        '<button type="button" class="cookies-btn" data-ck="nada">Solo lo necesario</button>' +
        '</div>';
    }
  }

  function crear() {
    if (caja) return;
    caja = document.createElement('section');
    caja.className = 'cookies';
    caja.hidden = true;
    caja.setAttribute('role', 'dialog');
    caja.setAttribute('aria-modal', 'false');
    caja.setAttribute('aria-labelledby', 'cookiesTitulo');
    caja.setAttribute('aria-describedby', 'cookiesTexto');
    caja.setAttribute('data-lector', 'omitir');   /* el lector en voz alta no lo repite en cada página */
    document.body.appendChild(caja);

    caja.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ck]');
      if (!b) return;
      var a = b.getAttribute('data-ck');
      if (a === 'elegir') { vista = 'elegir'; pintar(); enfocar(); return; }
      if (a === 'todo') decidir(true, true);
      if (a === 'nada') decidir(false, false);
      if (a === 'guardar') {
        var m = document.getElementById('ckMedicion'), f = document.getElementById('ckDifusion');
        decidir(!!(m && m.checked), !!(f && f.checked));
      }
    });
    caja.addEventListener('change', function (e) {
      if (e.target.type !== 'checkbox') return;
      var em = e.target.parentNode.querySelector('em');
      if (em) em.textContent = e.target.checked ? 'Sí' : 'No';
    });
    caja.addEventListener('keydown', function (e) {
      e.stopPropagation();   /* que las teclas no muevan la sala 3D mientras se elige */
      /* Escape cierra solo si ya había una decisión guardada; nunca cuenta como "aceptar" */
      if (e.key === 'Escape' && leer()) cerrar();
    });
  }

  function enfocar() {
    var t = document.getElementById('cookiesTitulo');
    if (t) t.focus({ preventScroll: true });
  }

  function abrir(cual, conFoco) {
    crear();
    vista = cual || 'aviso';
    pintar();
    caja.hidden = false;
    if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
    if (conFoco) { volverA = document.activeElement; enfocar(); }
  }
  function cerrar() {
    if (!caja) return;
    caja.hidden = true;
    if (volverA && volverA.focus) { try { volverA.focus(); } catch (e) { } }
    volverA = null;
  }
  function decidir(medicion, difusion) {
    aplicar(guardar(medicion && hayMedicion, difusion && hayDifusion));
    cerrar();
  }

  /* ---------- 6. Arranque ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cookies-abrir]');
    if (!b) return;
    e.preventDefault();
    abrir('elegir', true);
  });

  function iniciar() {
    var d = leer();
    if (d) { aplicar(d); return; }
    apagarGA(); apagarPixel();
    /* Si no hay ninguna herramienta configurada no hay nada que preguntar */
    if (hayMedicion || hayDifusion) abrir('aviso', false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();

  /* Para usar desde otros archivos: FocineCookies.abrir(), FocineCookies.estado() */
  window.FocineCookies = {
    abrir: function () { abrir('elegir', true); },
    estado: function () { return leer(); },
    /* Qué herramientas hay configuradas (las páginas legales lo usan para mostrar solo lo que de verdad se usa) */
    config: function () { return { medicion: hayMedicion, difusion: hayDifusion }; }
  };
})();
