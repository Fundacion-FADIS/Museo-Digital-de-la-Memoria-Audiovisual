/* ficha/modal.js
   MODAL
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 8585–8995).
   Comparte con otros archivos: crearModal, actualizarScroll, mostrarObra, callarFicha, pintarTranscripcion, leerFicha, detenerVideo.
   Usa de otros archivos: plantilla, limpiarTexto, datosYouTube, datosDrive, nombreYApellido, esPersonaje, esAudio, nombreTipo, esVideo, numeroSala, seccionDeFicha, navegar, abrirZoom, cerrarZoom, inventarioDe, tinteDe, cerrarModal, CONFIG, ESTA_TACTIL, Museo, VideoYT, Sonido, Recorrido, Conexiones.
   Se leen siempre al día desde S3D: A11Y, DOM, Progreso, Extras, Voz.
*/
SalaPartes.parte('ficha/modal', function* (S3D) {
  'use strict';
  S3D.crearModal = crearModal; S3D.actualizarScroll = actualizarScroll; S3D.mostrarObra = mostrarObra,
      S3D.callarFicha = callarFicha; S3D.pintarTranscripcion = pintarTranscripcion,
      S3D.leerFicha = leerFicha; S3D.detenerVideo = detenerVideo;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, datosYouTube = S3D.datosYouTube,
      datosDrive = S3D.datosDrive, nombreYApellido = S3D.nombreYApellido, esPersonaje = S3D.esPersonaje,
      esAudio = S3D.esAudio, nombreTipo = S3D.nombreTipo, esVideo = S3D.esVideo, numeroSala = S3D.numeroSala,
      seccionDeFicha = S3D.seccionDeFicha, navegar = S3D.navegar, abrirZoom = S3D.abrirZoom,
      cerrarZoom = S3D.cerrarZoom, inventarioDe = S3D.inventarioDe, tinteDe = S3D.tinteDe,
      cerrarModal = S3D.cerrarModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, VideoYT = S3D.VideoYT,
      Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, Conexiones = S3D.Conexiones;

  /* ======================================================================
     MODAL
     ====================================================================== */
  S3D.DOM = null;

  function crearModal() {
    if (S3D.DOM) return S3D.DOM;
    var overlay = document.createElement('div');
    overlay.className = 'mm-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.setAttribute('aria-labelledby', 'mm-titulo');
    overlay.innerHTML = plantilla('tpl-ficha');
    document.body.appendChild(overlay);

    var zoom = document.createElement('div');
    zoom.className = 'mm-zoom';
    zoom.setAttribute('role', 'dialog');
    zoom.setAttribute('aria-label', 'Imagen ampliada');
    zoom.innerHTML = '<img alt="">';
    document.body.appendChild(zoom);

    S3D.DOM = {
      overlay: overlay, card: overlay.querySelector('.mm-card'),
      img: overlay.querySelector('.mm-img'), imgBtn: overlay.querySelector('.mm-img-btn'),
      video: overlay.querySelector('.mm-video'),
      yt: overlay.querySelector('.mm-yt'),
      contador: overlay.querySelector('.mm-contador'), zoomBtn: overlay.querySelector('.mm-zoom-btn'),
      sala: overlay.querySelector('.mm-sala'), titulo: overlay.querySelector('.mm-titulo'),
      anioBox: overlay.querySelector('.mm-anio'), anio: overlay.querySelector('.mm-anio__num'),
      desc: overlay.querySelector('.mm-desc'), datos: overlay.querySelector('.mm-datos'),
      audioBox: overlay.querySelector('.mm-audio'), audio: overlay.querySelector('audio'),
      institucion: overlay.querySelector('.mm-institucion'),
      prev: overlay.querySelector('.mm-prev'), next: overlay.querySelector('.mm-next'),
      cerrar: overlay.querySelector('.mm-cerrar'),
      leer: overlay.querySelector('.mm-leer'),
      tipo: overlay.querySelector('.mm-tipo'),
      rol: overlay.querySelector('.mm-rol'),
      descTitulo: overlay.querySelector('.mm-desc-titulo'),
      cuerpo: overlay.querySelector('.mm-cuerpo'),
      progreso: overlay.querySelector('.mm-progreso span'),
      seguir: overlay.querySelector('.mm-seguir'),
      cita: overlay.querySelector('.mm-cita'),
      lectura: overlay.querySelector('.mm-lectura'),
      inv: overlay.querySelector('.mm-inv'),
      zoom: zoom, zoomImg: zoom.querySelector('img')
    };

    S3D.DOM.sello = document.createElement('span');
    S3D.DOM.sello.className = 'mm-visto-sello';
    S3D.DOM.sello.hidden = true;
    S3D.DOM.sello.innerHTML = '<b>✓</b> Ya la viste';
    S3D.DOM.card.querySelector('.mm-media').appendChild(S3D.DOM.sello);
    S3D.DOM.cerrar.addEventListener('click', cerrarModal);
    S3D.DOM.cuerpo.addEventListener('scroll', actualizarScroll, { passive: true });
    S3D.DOM.card.addEventListener('scroll', actualizarScroll, { passive: true });
    S3D.DOM.card.querySelector('.mm-info').addEventListener('scroll', actualizarScroll, { passive: true });
    window.addEventListener('resize', function () { if (Museo.abierto) actualizarScroll(); });
    /* "Sigue leyendo" ya no flota encima del texto: va en el pie de la ficha, entre el nombre
       del archivo y Anterior / Siguiente (su lugar se reserva aunque esté oculto: nada se mueve) */
    var pieFicha = overlay.querySelector('.mm-pie');
    if (pieFicha && S3D.DOM.seguir) {
      pieFicha.insertBefore(S3D.DOM.seguir, pieFicha.querySelector('.mm-nav'));
      ['position', 'left', 'right', 'bottom', 'top', 'margin', 'transform', 'width', 'z-index'].forEach(function (k) { S3D.DOM.seguir.style.removeProperty(k); });
      S3D.DOM.seguir.style.cssText += ';position:relative;left:auto;right:auto;top:auto;bottom:auto;margin:0;transform:none;width:auto;flex-shrink:0;box-shadow:none;z-index:auto;';
    }
    S3D.DOM.seguir.addEventListener('click', function () {
      var s = scrollFicha();
      s.scrollBy({ top: s.clientHeight * 0.7, behavior: 'smooth' });
    });
    S3D.DOM.lectorCtrl = overlay.querySelector('.mm-lector-ctrl');
    S3D.DOM.anioBox.parentNode.appendChild(S3D.DOM.lectorCtrl);   /* a la vista, debajo del título */
    S3D.DOM.lectorVel = overlay.querySelector('.mm-lector-vel');
    S3D.DOM.lectorEstado = overlay.querySelector('.mm-lector-estado');
    S3D.DOM.leer.hidden = !S3D.A11Y.audio || !('speechSynthesis' in window);
    S3D.DOM.lectorCtrl.hidden = S3D.DOM.leer.hidden;
    S3D.DOM.leer.addEventListener('click', function () {
      if (S3D.Voz.leyendo()) S3D.Voz.pausar();
      else if (S3D.Voz.enPausa()) S3D.Voz.reanudar();
      else leerFicha(Museo.items[Museo.indice]);
    });
    overlay.querySelector('.mm-lector-prev').addEventListener('click', function () { S3D.Voz.saltar(-1); });
    overlay.querySelector('.mm-lector-next').addEventListener('click', function () { S3D.Voz.saltar(1); });
    S3D.DOM.lectorVel.value = String(S3D.Voz.prefs.rate);
    if (!S3D.DOM.lectorVel.value) S3D.DOM.lectorVel.value = '1';
    S3D.DOM.lectorVel.addEventListener('change', function () { S3D.Voz.velocidad(+S3D.DOM.lectorVel.value); });
    /* Clic en un párrafo de la ficha = leer desde ahí */
    S3D.DOM.cuerpo.addEventListener('click', function (e) {
      if (!S3D.A11Y.audio || e.target.closest('button, a, select, audio')) return;
      var el = e.target.closest('.mm-desc p, .mm-cita, .mm-datos dd, .mm-datos dt');
      if (el) leerFicha(Museo.items[Museo.indice], el);
    });
    /* Tocar el fondo cierra la ficha, pero no durante el primer medio segundo: el «clic» del mismo toque que
       la abrió puede caer en el fondo (pasaba sobre todo con los filtros de daltonismo, que hacen más lento
       cada cuadro en el teléfono) y la ficha se abría y se cerraba sola. */
    overlay.addEventListener('click', function (e) {
      if (e.target !== overlay) return;
      if (performance.now() - (Museo.abiertoEn || 0) < 600) return;
      cerrarModal();
    });
    S3D.DOM.prev.addEventListener('click', function () { navegar(-1); });
    S3D.DOM.next.addEventListener('click', function () { navegar(1); });
    S3D.DOM.imgBtn.addEventListener('click', abrirZoom);
    S3D.DOM.zoomBtn.addEventListener('click', abrirZoom);
    zoom.addEventListener('click', cerrarZoom);

    // Deslizar en la foto para cambiar de obra (móvil)
    var x0 = null;
    S3D.DOM.card.querySelector('.mm-media').addEventListener('touchstart', function (e) {
      x0 = e.target.closest('video') ? null : e.touches[0].clientX;
    }, { passive: true });
    S3D.DOM.card.querySelector('.mm-media').addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 60) navegar(dx < 0 ? 1 : -1);
    }, { passive: true });

    document.addEventListener('keydown', function (e) {
      if (!Museo.abierto) return;
      if (e.target && e.target.closest && e.target.closest('.mona, .mar-aviso, .mar-chips')) return;   /* escribiéndole a Mar encima de la ficha */
      if (e.key === 'Escape') {
        e.preventDefault();
        if (S3D.DOM.zoom.classList.contains('is-visible')) cerrarZoom(); else cerrarModal();
      } else if (e.key === 'ArrowRight') { navegar(1); }
      else if (e.key === 'ArrowLeft') { navegar(-1); }
      else if (e.key === 'Tab') { atraparFoco(e); }
    });
    return S3D.DOM;
  }

  function atraparFoco(e) {
    var foco = Array.prototype.filter.call(
      S3D.DOM.card.querySelectorAll('button, audio, video, iframe, [href], [tabindex]:not([tabindex="-1"])'),
      function (n) { return !n.disabled && n.offsetParent !== null; });
    if (!foco.length) return;
    var primero = foco[0], ultimo = foco[foco.length - 1];
    if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
    else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
  }

  function agregarDato(etiqueta, valor) {
    if (!limpiarTexto(valor)) return;
    var dt = document.createElement('dt'); dt.textContent = etiqueta;
    var dd = document.createElement('dd'); dd.textContent = limpiarTexto(valor);
    S3D.DOM.datos.appendChild(dt); S3D.DOM.datos.appendChild(dd);
  }

  // En celular vertical toda la tarjeta hace scroll; en lo demás, solo el texto
  function scrollFicha() {
    if (getComputedStyle(S3D.DOM.cuerpo).overflowY !== 'visible') return S3D.DOM.cuerpo;
    var info = S3D.DOM.card.querySelector('.mm-info'), oy = info && getComputedStyle(info).overflowY;
    return (oy === 'auto' || oy === 'scroll') ? info : S3D.DOM.card;      // computadora: la columna; teléfono: la tarjeta
  }

  // Indicadores de lectura: barra de progreso, desvanecidos y "Sigue leyendo"
  var rafScroll = 0;
  function actualizarScroll() {
    if (rafScroll) return;
    rafScroll = requestAnimationFrame(function () {
      rafScroll = 0;
      var c = scrollFicha(), max = c.scrollHeight - c.clientHeight;
      var hay = max > 8, p = hay ? Math.min(1, c.scrollTop / max) : 1;
      S3D.DOM.progreso.style.transform = 'scaleX(' + p + ')';
      S3D.DOM.progreso.parentNode.classList.toggle('is-activo', hay);
      S3D.DOM.cuerpo.classList.toggle('hay-arriba', hay && c === S3D.DOM.cuerpo && c.scrollTop > 4);
      S3D.DOM.cuerpo.classList.toggle('hay-abajo', hay && c === S3D.DOM.cuerpo && c.scrollTop < max - 4);
      S3D.DOM.seguir.classList.toggle('is-visible', hay && c.scrollTop < 40);
    });
  }

  // Divide el texto en párrafos (línea en blanco o salto de línea) o acepta un arreglo
  function pintarParrafos(contenedor, texto, vacio) {
    contenedor.innerHTML = '';
    var partes = Array.isArray(texto) ? texto : String(texto || '').split(/\n+/);
    partes = partes.map(limpiarTexto).filter(Boolean);
    if (!partes.length) partes = [vacio];
    partes.forEach(function (t) {
      var p = document.createElement('p');
      p.textContent = t;
      contenedor.appendChild(p);
    });
    return partes.join(' ');
  }


  /* ======================================================================
     FICHA DE PUEBLO (sala 3): la lista de mujeres que participaron.
     Solo cambia esa parte; usa el mismo diseño de la ficha (acento ocre,
     filete a la izquierda como el recuadro del año, rótulos en versalitas,
     cajas como las de "datos" y títulos con la letra serif).
     En data.js cada mujer se escribe así:  "Nombre — qué hacía (años 50, Lugar)"
     ====================================================================== */
  function partirMujer(t) {
    t = limpiarTexto(t);
    var i = t.indexOf(' — '), nombre = i >= 0 ? t.slice(0, i) : t, resto = i >= 0 ? t.slice(i + 3) : '';
    var fecha = [], lugar = [], m = /\(([^()]*)\)\s*$/.exec(resto);
    if (m) {
      m[1].split(/\s*,\s*/).forEach(function (p) {
        if (!p) return;
        if (/\b(años|año|desde|antes|hacia|década|siglo)\b|\d{4}|^\d{2}\b/i.test(p)) fecha.push(p); else lugar.push(p);   /* "70 y 80" sigue siendo época */
      });
      resto = resto.slice(0, m.index).trim();
    }
    if (resto) resto = resto.charAt(0).toUpperCase() + resto.slice(1);
    return { nombre: nombre, oficio: resto, fecha: fecha.join(', '), lugar: lugar.join(', ') };
  }
  function inicialesDe(nombre) {
    var p = String(nombre || '').replace(/[«»"()]/g, ' ').split(/\s+/).filter(function (w) {
      return w && !/^(doña|sra\.?|srta\.?|señora|maestra|la|las|de|del|y|e)$/i.test(w);
    });
    return ((p[0] || '?').charAt(0) + (p[1] ? p[1].charAt(0) : '')).toUpperCase();
  }
  function nodo(tag, clase, texto) {
    var e = document.createElement(tag);
    if (clase) e.className = clase;
    if (texto != null) e.textContent = texto;
    return e;
  }
  /* emblema de cada área (va en la portada y en el medallón de cada mujer) */
  var EMBLEMAS = {
    salud: '<path d="M12 21.5V8"/><path d="M12 16c-4.4 0-7.5-3.1-7.5-7.5 4.4 0 7.5 3.1 7.5 7.5Z"/><path d="M12 12c0-4.4 3.1-7.5 7.5-7.5 0 4.4-3.1 7.5-7.5 7.5Z"/><path d="M8 12.2 12 16M16 8.5 12 12"/>',
    comercio: '<path d="M4 10.5h16l-1.6 8.3a1.5 1.5 0 0 1-1.5 1.2H7.1a1.5 1.5 0 0 1-1.5-1.2Z"/><path d="M8.5 10.5 12 4.5l3.5 6"/><path d="M9 13.5v3.5M12 13.5v3.5M15 13.5v3.5"/>',
    educacion: '<path d="M3 6.2c3-1.2 6-1 9 1 3-2 6-2.2 9-1v12.3c-3-1.2-6-1-9 1-3-2-6-2.2-9-1Z"/><path d="M12 7.2v12.3"/><path d="M6 9.5c1.4-.3 2.8-.2 4 .4M6 12.5c1.4-.3 2.8-.2 4 .4M14 9.9c1.2-.6 2.6-.7 4-.4"/>',
    iglesia: '<path d="M12 2.8c1.7 2 1.8 3.4.1 5-1.8-1.6-1.8-3 0-5Z"/><path d="M9.8 10h4.4v9.5H9.8Z"/><path d="M6.5 19.5h11"/><path d="M12 8.6V10"/>',
    flor: '<circle cx="12" cy="12" r="2.4"/><path d="M12 9.6c-1.6-2.4-1.6-4.6 0-6.4 1.6 1.8 1.6 4 0 6.4ZM12 14.4c1.6 2.4 1.6 4.6 0 6.4-1.6-1.8-1.6-4 0-6.4ZM9.6 12c-2.4 1.6-4.6 1.6-6.4 0 1.8-1.6 4-1.6 6.4 0ZM14.4 12c2.4-1.6 4.6-1.6 6.4 0-1.8 1.6-4 1.6-6.4 0Z"/>'
  };
  function emblema(tema, clase) {
    var k = String(tema || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    var e = nodo('span', clase);
    e.setAttribute('aria-hidden', 'true');
    e.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' + (EMBLEMAS[k] || EMBLEMAS.flor) + '</svg>';
    return e;
  }

  function pintarPueblo(contenedor, item) {
    contenedor.innerHTML = '';
    var mujeres = (item.mujeres || []).map(limpiarTexto).filter(Boolean);
    var pueblo = limpiarTexto(item.titulo), tema = limpiarTexto(item.tema);
    var partes = Array.isArray(item.descripcion) ? item.descripcion : String(item.descripcion || '').split(/\n+/);
    var intro = [], plano = [];
    for (var k = 0; k < partes.length; k++) {
      var p = limpiarTexto(partes[k]);
      if (!p || /^Mujeres que participaron en /.test(p) || /^•/.test(p)) break;
      intro.push(p);
    }
    var datos = mujeres.map(partirMujer);
    var raiz = nodo('div', 'mm-pb' + (mujeres.length ? '' : ' mm-pb--vacio'));

    /* ---------- portada: rótulo, título, número grande y los medallones de todas ---------- */
    var hero = nodo('div', 'mm-pb__hero');
    hero.appendChild(nodo('span', 'mm-pb__esquina mm-pb__esquina--a'));
    hero.appendChild(nodo('span', 'mm-pb__esquina mm-pb__esquina--b'));
    var htx = nodo('div', 'mm-pb__htxt');
    htx.appendChild(nodo('span', 'mm-pb__eyebrow', (tema ? tema + ' · ' : '') + 'Memoria comunitaria'));
    htx.appendChild(nodo('span', 'mm-pb__htitulo', mujeres.length ? 'Mujeres que participaron' : 'Memoria por recuperar'));
    htx.appendChild(nodo('span', 'mm-pb__hpueblo', pueblo));
    hero.appendChild(htx);
    hero.appendChild(emblema(tema, 'mm-pb__emblema'));       /* emblema del área (antes: número y medallones con iniciales) */
    raiz.appendChild(hero);
    raiz.appendChild(nodo('span', 'mm-pb__greca'));

    if (!mujeres.length) {
      var caja = nodo('div', 'mm-pb__espera');
      var sello = nodo('span', 'mm-pb__sello');
      sello.setAttribute('aria-hidden', 'true');
      sello.innerHTML = '<svg viewBox="0 0 24 24" fill="none"><path d="M12 21s-7-4.35-9.5-8.5C.8 9.6 2.4 5.5 6.2 5.1 8.4 4.9 10 6.1 12 8.2c2-2.1 3.6-3.3 5.8-3.1 3.8.4 5.4 4.5 3.7 7.4C19 16.65 12 21 12 21Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></svg>';
      caja.appendChild(sello);
      (intro.length ? intro : ['Muy pronto se agregarán los nombres de las mujeres de ' + pueblo + '.']).forEach(function (t) {
        caja.appendChild(nodo('p', /^Si conoces/.test(t) ? 'mm-pb__invita' : 'mm-pb__mensaje', t));
        plano.push(t);
      });
      raiz.appendChild(caja);
      contenedor.appendChild(raiz);
      animarPueblo(raiz);
      return plano.join(' ');
    }

    intro.forEach(function (t) { raiz.appendChild(nodo('p', 'mm-pb__intro', t)); plano.push(t); });

    /* ---------- línea del tiempo: un medallón por mujer, unidos por un hilo dorado ---------- */
    var lista = nodo('ol', 'mm-pb__lista');
    lista.setAttribute('aria-label', 'Mujeres que participaron en ' + pueblo);
    datos.forEach(function (d, i) {
      var li = nodo('li', 'mm-pb__mujer');
      li.style.setProperty('--i', Math.min(i, 8));
      var med = nodo('span', 'mm-pb__med');
      med.setAttribute('aria-hidden', 'true');
      med.appendChild(emblema(tema, 'mm-pb__ini'));
      li.appendChild(med);
      var tarjeta = nodo('p', 'mm-pb__tarjeta');      /* <p>: el lector de la ficha la lee y se toca para leer desde ahí */
      var num = nodo('span', 'mm-pb__n', String(i + 1).padStart(2, '0'));
      num.setAttribute('aria-hidden', 'true');
      tarjeta.appendChild(num);
      tarjeta.appendChild(nodo('strong', 'mm-pb__nombre', d.nombre));
      if (d.oficio) { tarjeta.appendChild(nodo('span', 'mm-sr', '. ')); tarjeta.appendChild(nodo('span', 'mm-pb__oficio', d.oficio)); }
      if (d.fecha || d.lugar) {
        var meta = nodo('span', 'mm-pb__meta');
        if (d.fecha) { meta.appendChild(nodo('span', 'mm-sr', '. ')); meta.appendChild(nodo('span', 'mm-pb__chip mm-pb__chip--fecha', d.fecha)); }
        if (d.lugar) { meta.appendChild(nodo('span', 'mm-sr', '. ')); meta.appendChild(nodo('span', 'mm-pb__chip mm-pb__chip--lugar', d.lugar)); }
        tarjeta.appendChild(meta);
      }
      li.appendChild(tarjeta);
      lista.appendChild(li);
      plano.push(tarjeta.textContent.replace(/^\d{2}/, ''));
    });
    raiz.appendChild(lista);

    var cierre = nodo('div', 'mm-pb__cierre');
    cierre.appendChild(nodo('span', 'mm-pb__greca mm-pb__greca--chica'));
    cierre.appendChild(nodo('p', 'mm-pb__lema', 'Sus nombres son memoria viva de ' + pueblo + '.'));
    raiz.appendChild(cierre);
    contenedor.appendChild(raiz);
    animarPueblo(raiz);
    return plano.join(' ');
  }

  /* el número cuenta hacia arriba y las tarjetas aparecen al llegar a ellas */
  var vigiaPueblo = null;
  function animarPueblo(raiz) {
    var quieto = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches &&
      !document.documentElement.classList.contains('a11y-anim-max');
    var num = raiz.querySelector('.mm-pb__num');
    if (num && !quieto) {
      var fin = +num.getAttribute('data-n'), t0 = performance.now(), dur = Math.min(1200, 400 + fin * 50);
      num.textContent = '0';
      (function paso(t) {
        var x = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - x, 3);
        num.textContent = String(Math.round(fin * e));
        if (x < 1 && raiz.isConnected) requestAnimationFrame(paso);
      })(t0);
    }
    var items = raiz.querySelectorAll('.mm-pb__mujer');
    if (quieto || !('IntersectionObserver' in window)) { items.forEach(function (li) { li.classList.add('is-visible'); }); return; }
    if (vigiaPueblo) vigiaPueblo.disconnect();                /* la ficha anterior ya no se vigila */
    var vigia = vigiaPueblo = new IntersectionObserver(function (ents) {
      ents.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); vigia.unobserve(en.target); } });
    }, { threshold: 0.12 });
    items.forEach(function (li) { vigia.observe(li); });
    setTimeout(function () { items.forEach(function (li) { li.classList.add('is-visible'); }); }, 2500);   /* por si el navegador no avisa: nunca se quedan ocultas */
  }

  /* estilos de la ficha de pueblo (van aquí para no tocar otros archivos) */
  function estilosPueblo() {
    if (document.getElementById('mm-pueblo-estilos')) return;
    var GRECA = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 150 12'%3E%3Cpath d='M0 6h46M104 6h46' stroke='%23000'/%3E%3Cpath d='M52 10V2h8v5h-4V5M60 10h8V2h8v5h-4V5M76 10h8V2h8v5h-4V5' fill='none' stroke='%23000' stroke-width='1.3'/%3E%3C/svg%3E\") center/contain no-repeat";
    var CURVA = 'var(--mm-curva,cubic-bezier(.2,.8,.2,1))';
    var st = document.createElement('style');
    st.id = 'mm-pueblo-estilos';
    st.textContent = [
      '.mm-card.es-pueblo .mm-anio[hidden]{display:none}',
      '.mm-card.es-pueblo .mm-desc{max-width:none}',
      '.mm-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}',

      /* ---------- portada ---------- */
      '.mm-pb__hero{position:relative;display:grid;grid-template-columns:1fr auto;gap:6px 18px;align-items:center;padding:22px 22px 18px;border-radius:16px;overflow:hidden;isolation:isolate;',
      ' background:radial-gradient(120% 90% at 100% 0%,color-mix(in srgb,var(--mm-tezontle) 22%,transparent),transparent 55%),',
      '  linear-gradient(160deg,color-mix(in srgb,var(--mm-ocre) 14%,var(--mm-carbon)),var(--mm-obsidiana) 70%);',
      ' border:1px solid color-mix(in srgb,var(--mm-ocre) 38%,transparent);box-shadow:0 18px 40px -26px var(--mm-sombra),inset 0 1px 0 rgba(255,255,255,.18)}',
      /* destello que cruza la portada */
      '.mm-pb__hero::before{content:"";position:absolute;inset:-40% -60%;z-index:-1;background:linear-gradient(115deg,transparent 42%,color-mix(in srgb,#fff 26%,transparent) 50%,transparent 58%);transform:translateX(-60%);animation:mmPbBrillo 3.2s .5s ' + CURVA + ' both}',
      '@keyframes mmPbBrillo{to{transform:translateX(60%)}}',
      /* esquinas de marco de museo */
      '.mm-pb__esquina{position:absolute;width:22px;height:22px;border:2px solid var(--mm-ocre);opacity:.75;pointer-events:none}',
      '.mm-pb__esquina--a{top:9px;left:9px;border-right:0;border-bottom:0;border-top-left-radius:6px}',
      '.mm-pb__esquina--b{bottom:9px;right:9px;border-left:0;border-top:0;border-bottom-right-radius:6px}',
      '.mm-pb__htxt{display:grid;gap:6px;min-width:0}',
      '.mm-pb__eyebrow{font:600 .66rem/1.2 var(--mm-sans);letter-spacing:.18em;text-transform:uppercase;color:var(--mm-ocre)}',
      '.mm-pb__htitulo{font:600 clamp(1.25rem,2.2vw,1.55rem)/1.12 var(--mm-serif);letter-spacing:-.01em;color:var(--mm-hueso);text-wrap:balance}',
      '.mm-pb__hpueblo{font:italic 400 .98rem/1.3 var(--mm-serif);color:var(--mm-niebla)}',
      '.mm-pb__emblema{display:grid;place-items:center;align-self:center;width:74px;height:74px;border-radius:50%;color:var(--mm-sobre-acento);',
      ' background:conic-gradient(from 210deg,var(--mm-tezontle),var(--mm-ocre),color-mix(in srgb,var(--mm-ocre) 60%,#000),var(--mm-tezontle));',
      ' box-shadow:0 0 0 4px color-mix(in srgb,var(--mm-obsidiana) 85%,transparent),0 0 0 5.5px color-mix(in srgb,var(--mm-ocre) 50%,transparent),0 14px 28px -14px var(--mm-ocre);',
      ' animation:mmPbEmblema .8s .2s ' + CURVA + ' both}',
      '.mm-pb__emblema svg{width:38px;height:38px}',
      '@keyframes mmPbEmblema{from{opacity:0;transform:scale(.6) rotate(-20deg)}to{opacity:1;transform:none}}',
      '.mm-pb__cifra{display:grid;justify-items:center;align-self:start;padding:10px 14px 9px;border-radius:14px;color:var(--mm-sobre-acento);',
      ' background:linear-gradient(150deg,var(--mm-tezontle),var(--mm-ocre) 60%,color-mix(in srgb,var(--mm-ocre) 70%,#000));',
      ' box-shadow:0 14px 26px -14px var(--mm-ocre),inset 0 1px 0 rgba(255,255,255,.35),inset 0 -2px 0 rgba(0,0,0,.12)}',
      '.mm-pb__num{font:500 2.6rem/1 var(--mm-serif);font-variant-numeric:tabular-nums;letter-spacing:-.02em}',
      '.mm-pb__cifra span{margin-top:3px;font:700 .58rem/1 var(--mm-sans);letter-spacing:.18em;text-transform:uppercase;opacity:.92}',
      '.mm-pb__caras{grid-column:1/-1;display:flex;flex-wrap:wrap;align-items:center;margin-top:12px;padding-left:6px}',
      '.mm-pb__cara{position:relative;z-index:calc(20 - var(--i,0));width:32px;height:32px;margin-left:-5px;letter-spacing:-.02em;border-radius:50%;display:grid;place-items:center;font:600 .62rem/1 var(--mm-serif);color:var(--mm-sobre-acento);',
      ' background:linear-gradient(135deg,var(--mm-tezontle),var(--mm-ocre));box-shadow:0 0 0 2px var(--mm-obsidiana),0 4px 10px -4px var(--mm-sombra);',
      ' animation:mmPbCara .5s ' + CURVA + ' both;animation-delay:calc(.25s + var(--i,0)*55ms)}',
      '.mm-pb__cara:nth-child(even){background:linear-gradient(135deg,var(--mm-ocre),color-mix(in srgb,var(--mm-ocre) 65%,#000))}',
      '.mm-pb__cara--mas{background:var(--mm-obsidiana)!important;color:var(--mm-ocre);box-shadow:0 0 0 2px var(--mm-obsidiana),inset 0 0 0 1.5px var(--mm-ocre);font-family:var(--mm-sans);font-size:.62rem;letter-spacing:.02em}',
      '@keyframes mmPbCara{from{opacity:0;transform:translateY(6px) scale(.6)}to{opacity:1;transform:none}}',
      '.mm-pb__greca{display:block;height:12px;width:min(220px,60%);margin:16px auto 18px;background:var(--mm-ocre);opacity:.75;-webkit-mask:' + GRECA + ';mask:' + GRECA + '}',
      '.mm-pb__greca--chica{width:120px;margin:6px auto 10px;opacity:.6}',
      '.mm-desc .mm-pb__intro{margin:0 0 16px;padding-left:14px;border-left:2px solid var(--mm-ocre);font:italic 400 1rem/1.6 var(--mm-serif);color:var(--mm-texto-2)}',

      /* ---------- línea del tiempo ---------- */
      '.mm-pb__lista{position:relative;list-style:none;margin:0;padding:0 0 0 2px;display:grid;gap:14px}',
      '.mm-pb__lista::before{content:"";position:absolute;left:23px;top:22px;bottom:22px;width:2px;border-radius:2px;',
      ' background:linear-gradient(180deg,var(--mm-tezontle),var(--mm-ocre) 50%,color-mix(in srgb,var(--mm-ocre) 15%,transparent))}',
      '.mm-pb__mujer{position:relative;display:grid;grid-template-columns:46px 1fr;gap:14px;align-items:start;opacity:0;transform:translateY(14px);',
      ' transition:opacity .55s ' + CURVA + ',transform .55s ' + CURVA + ';transition-delay:calc(var(--i,0)*45ms)}',
      '.mm-pb__mujer.is-visible{opacity:1;transform:none}',
      '.mm-pb__med{position:relative;z-index:1;width:46px;height:46px;border-radius:50%;display:grid;place-items:center;',
      ' background:conic-gradient(from 210deg,var(--mm-tezontle),var(--mm-ocre),color-mix(in srgb,var(--mm-ocre) 60%,#000),var(--mm-tezontle));',
      ' box-shadow:0 0 0 4px var(--mm-obsidiana),0 8px 18px -8px var(--mm-ocre)}',
      '.mm-pb__ini{width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:var(--mm-ocre);',
      ' background:radial-gradient(circle at 35% 30%,var(--mm-obsidiana),var(--mm-carbon));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mm-ocre) 50%,transparent)}',
      '.mm-pb__ini svg{width:20px;height:20px}',
      '.mm-pb__mujer:hover .mm-pb__med{transform:scale(1.06) rotate(-6deg);transition:transform .3s ' + CURVA + '}',
      '.mm-desc .mm-pb__tarjeta{position:relative;margin:0;min-width:0;padding:14px 16px 14px 18px;border-radius:14px;overflow:hidden;cursor:default;',
      ' background:linear-gradient(105deg,color-mix(in srgb,var(--mm-ocre) 8%,var(--mm-obsidiana)),var(--mm-obsidiana) 70%);',
      ' border:1px solid color-mix(in srgb,var(--mm-ocre) 24%,transparent);box-shadow:0 1px 0 rgba(255,255,255,.25) inset,0 10px 24px -20px var(--mm-sombra);',
      ' transition:border-color .25s ease,box-shadow .3s ease,transform .3s ' + CURVA + '}',
      /* flecha que une la tarjeta con su medallón */
      '.mm-desc .mm-pb__tarjeta::before{content:"";position:absolute;left:-1px;top:20px;width:10px;height:2px;background:var(--mm-ocre)}',
      /* destello al pasar el ratón */
      '.mm-desc .mm-pb__tarjeta::after{content:"";position:absolute;inset:0;background:linear-gradient(115deg,transparent 40%,color-mix(in srgb,#fff 22%,transparent) 50%,transparent 60%);transform:translateX(-120%);transition:transform .8s ' + CURVA + ';pointer-events:none}',
      '.mm-pb__mujer:hover .mm-pb__tarjeta{border-color:color-mix(in srgb,var(--mm-ocre) 60%,transparent);transform:translateX(3px);box-shadow:0 18px 30px -22px var(--mm-sombra),0 0 0 3px color-mix(in srgb,var(--mm-ocre) 10%,transparent)}',
      '.mm-pb__mujer:hover .mm-pb__tarjeta::after{transform:translateX(120%)}',
      '.mm-pb__n{position:absolute;right:12px;top:8px;font:500 1.9rem/1 var(--mm-serif);color:color-mix(in srgb,var(--mm-ocre) 20%,transparent);font-variant-numeric:tabular-nums;pointer-events:none}',
      '.mm-pb__nombre{display:block;padding-right:40px;font:600 1.12rem/1.28 var(--mm-serif);letter-spacing:-.005em;color:var(--mm-hueso);text-wrap:balance}',
      '.mm-pb__oficio{display:block;margin-top:5px;font:400 .95rem/1.58 var(--mm-sans);color:var(--mm-texto-2);text-wrap:pretty}',
      '.mm-pb__meta{display:flex;flex-wrap:wrap;gap:6px;margin-top:10px}',
      '.mm-pb__chip{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font:600 .64rem/1.3 var(--mm-sans);letter-spacing:.11em;text-transform:uppercase}',
      '.mm-pb__chip--fecha{color:var(--mm-sobre-acento);background:linear-gradient(90deg,var(--mm-ocre),var(--mm-tezontle));box-shadow:0 4px 10px -6px var(--mm-ocre)}',
      '.mm-pb__chip--fecha::before{content:"";width:9px;height:9px;flex:none;border-radius:2px;border:1.5px solid currentColor;border-top-width:3px}',
      '.mm-pb__chip--lugar{color:var(--mm-ocre);background:color-mix(in srgb,var(--mm-ocre) 9%,transparent);border:1px solid color-mix(in srgb,var(--mm-ocre) 45%,transparent)}',
      '.mm-pb__chip--lugar::before{content:"";width:8px;height:8px;flex:none;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:currentColor}',
      '.mm-pb__cierre{margin-top:20px;text-align:center}',
      '.mm-desc .mm-pb__lema{margin:0;font:italic 400 1.02rem/1.5 var(--mm-serif);color:var(--mm-ocre)}',

      /* ---------- pueblo sin nombres ---------- */
      '.mm-pb__espera{position:relative;padding:26px 22px 20px;border-radius:16px;text-align:center;border:1px dashed color-mix(in srgb,var(--mm-ocre) 60%,transparent);',
      ' background:radial-gradient(ellipse 80% 60% at 50% 0%,color-mix(in srgb,var(--mm-ocre) 13%,transparent),transparent 70%)}',
      '.mm-pb__espera::before{content:"\\201C";position:absolute;left:14px;top:-6px;font:400 5rem/1 var(--mm-serif);color:color-mix(in srgb,var(--mm-ocre) 30%,transparent);pointer-events:none}',
      '.mm-pb__sello{display:grid;place-items:center;width:56px;height:56px;margin:0 auto 14px;border-radius:50%;color:var(--mm-sobre-acento);',
      ' background:conic-gradient(from 210deg,var(--mm-tezontle),var(--mm-ocre),color-mix(in srgb,var(--mm-ocre) 60%,#000),var(--mm-tezontle));box-shadow:0 0 0 4px var(--mm-obsidiana),0 0 0 5px color-mix(in srgb,var(--mm-ocre) 45%,transparent),0 12px 24px -12px var(--mm-ocre);',
      ' animation:mmPbLatido 2.6s ease-in-out infinite}',
      '.mm-pb__sello svg{width:24px;height:24px}',
      '@keyframes mmPbLatido{0%,100%{transform:scale(1)}50%{transform:scale(1.06)}}',
      '.mm-desc .mm-pb__mensaje{margin:0 auto 16px;max-width:54ch;font:italic 400 1.08rem/1.72 var(--mm-serif);color:var(--mm-hueso);text-wrap:pretty}',
      '.mm-desc .mm-pb__invita{display:flex;align-items:flex-start;gap:10px;margin:0 auto;max-width:54ch;padding:12px 14px;border-radius:12px;text-align:left;',
      ' font:500 .9rem/1.5 var(--mm-sans);color:var(--mm-texto-2);background:color-mix(in srgb,var(--mm-ocre) 9%,transparent);border-left:2px solid var(--mm-ocre)}',
      '.mm-desc .mm-pb__invita::before{content:"\\2726";flex:none;color:var(--mm-ocre)}',

      /* ---------- pantallas chicas y accesibilidad ---------- */
      '@media (max-width:560px){.mm-pb__hero{padding:18px 16px 14px}.mm-pb__num{font-size:2.1rem}.mm-pb__cara{width:28px;height:28px}',
      ' .mm-pb__mujer{grid-template-columns:36px 1fr;gap:10px}.mm-pb__med{width:36px;height:36px}.mm-pb__ini{width:30px;height:30px}.mm-pb__ini svg{width:16px;height:16px}.mm-pb__emblema{width:58px;height:58px}.mm-pb__emblema svg{width:30px;height:30px}',
      ' .mm-pb__lista::before{left:18px}.mm-pb__nombre{font-size:1.02rem}.mm-pb__n{font-size:1.5rem}}',
      '@media (prefers-reduced-motion:reduce){html:not(.a11y-anim-max) .mm-pb__hero::before,html:not(.a11y-anim-max) :is(.mm-pb__cara,.mm-pb__sello,.mm-pb__emblema){animation:none}',
      ' html:not(.a11y-anim-max) .mm-pb__mujer{opacity:1;transform:none;transition:none}}',
      'html.a11y-contraste-alto :is(.mm-pb__hero,.mm-pb__tarjeta){background:transparent!important;border-color:currentColor}',
      'html.a11y-contraste-alto :is(.mm-pb__cifra,.mm-pb__emblema,.mm-pb__med,.mm-pb__cara,.mm-pb__chip--fecha,.mm-pb__sello){background:var(--mm-hueso);color:var(--mm-obsidiana);box-shadow:none}'
    ].join('\n');
    document.head.appendChild(st);
  }

  function mostrarObra(indice) {
    var item = Museo.items[indice];
    if (!item) return;
    Museo.indice = indice;

    detenerVideo();
    var personaje = esPersonaje(item);
    var video = !personaje && esVideo(item);
    S3D.DOM.card.classList.toggle('es-personaje', personaje);
    S3D.DOM.tipo.textContent = nombreTipo(item);
    S3D.DOM.rol.textContent = (personaje || item.esPlaca) ? limpiarTexto(item.rol) : '';   /* la placa también dice quién fue */
    S3D.DOM.rol.hidden = !S3D.DOM.rol.textContent;
    S3D.DOM.descTitulo.hidden = !personaje;
    S3D.DOM.imgBtn.setAttribute('aria-label', personaje ? 'Ver retrato en pantalla completa' : 'Ver imagen en pantalla completa');
    S3D.DOM.imgBtn.hidden = video;
    S3D.DOM.zoomBtn.hidden = video;          // el video ya trae su botón de pantalla completa
    var yt = video ? datosYouTube(item.url) : null;
    var dr = video && !yt ? datosDrive(item.url) : null;
    S3D.DOM.video.hidden = !video || !!yt || !!dr;
    S3D.DOM.yt.hidden = !yt && !dr;
    if (Sonido.atenuar) Sonido.atenuar(!!(yt || dr), 'embebido');   /* video de YouTube/Drive: no se puede medir si suena, así que el ambiente se hace a un lado mientras está abierto */

    if (dr) {
      var marco = document.createElement('iframe');
      marco.src = 'https://drive.google.com/file/d/' + dr.id + '/preview';
      marco.title = limpiarTexto(item.titulo) || 'Video';
      marco.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      marco.allowFullscreen = true;
      S3D.DOM.yt.classList.remove('is-vertical');
      S3D.DOM.yt.appendChild(marco);
    } else if (yt) {
      S3D.DOM.yt.classList.toggle('is-vertical', yt.vertical);
      VideoYT.poner(S3D.DOM.yt, yt, limpiarTexto(item.titulo) || 'Video', item.url);
    } else if (video) {
      var poster = item.miniatura || item.__poster || '';
      if (poster) S3D.DOM.video.poster = poster; else S3D.DOM.video.removeAttribute('poster');
      S3D.DOM.video.src = item.url;
      S3D.DOM.video.volume = Math.max(0, Math.min(1, CONFIG.volumenVideos == null ? 1 : +CONFIG.volumenVideos || 0));
      S3D.DOM.video.setAttribute('aria-label', limpiarTexto(item.titulo));
      // Se abrió con un clic/toque, así que el navegador permite reproducir con sonido
      var reproducir = S3D.DOM.video.play();
      if (reproducir && reproducir.catch) reproducir.catch(function () {});
    } else {
      S3D.DOM.img.classList.add('is-cargando');
      S3D.DOM.img.onload = function () { S3D.DOM.img.classList.remove('is-cargando'); };
      S3D.DOM.img.onerror = function () { S3D.DOM.img.classList.remove('is-cargando'); };
      S3D.DOM.img.src = item.url;
      S3D.DOM.img.alt = limpiarTexto(item.titulo);
      if (S3D.DOM.img.complete && S3D.DOM.img.naturalWidth) requestAnimationFrame(function () { S3D.DOM.img.classList.remove('is-cargando'); });
    }

    var sala = Museo.sala;
    S3D.DOM.sala.textContent = sala ? 'Sala ' + numeroSala(sala.id) + ', ' + limpiarTexto(sala.nombre) : '';
    if (S3D.DOM.inv) S3D.DOM.inv.textContent = inventarioDe(item, indice);
    if (S3D.DOM.sello) S3D.DOM.sello.hidden = !S3D.Progreso.visto(item);
    S3D.Progreso.marcar(item);
    /* tinte del fondo según la foto */
    S3D.DOM.overlay.style.removeProperty('--mm-tinte');
    var paraTinte = function (img) { tinteDe(img, function (c) { if (c && Museo.items[Museo.indice] === item) S3D.DOM.overlay.style.setProperty('--mm-tinte', c); }); };
    if (!video && !yt) {
      if (S3D.DOM.img.complete && S3D.DOM.img.naturalWidth) paraTinte(S3D.DOM.img);
      else S3D.DOM.img.addEventListener('load', function () { paraTinte(S3D.DOM.img); }, { once: true });
    }
    S3D.DOM.titulo.textContent = limpiarTexto(item.titulo) || 'Sin título';

    var anio = limpiarTexto(item.anio);
    S3D.DOM.anioBox.hidden = !anio;
    S3D.DOM.anio.textContent = anio;

    var esPueblo = Array.isArray(item.mujeres);           /* placa de pueblo (sala 3): lista de mujeres */
    S3D.DOM.card.classList.toggle('es-pueblo', esPueblo);
    if (esPueblo) estilosPueblo();
    var textoPlano = esPueblo ? pintarPueblo(S3D.DOM.desc, item) : pintarParrafos(S3D.DOM.desc, item.descripcion,
      personaje ? 'Semblanza en preparación.' : 'Sin descripción disponible para esta obra.');
    var palabras = textoPlano.split(/\s+/).length;
    S3D.DOM.lectura.hidden = !personaje || palabras < 60;
    S3D.DOM.lectura.textContent = 'Lectura de ' + Math.max(1, Math.round(palabras / 200)) + ' min';
    S3D.DOM.cita.hidden = !(personaje || item.esPieza) || !limpiarTexto(item.cita);
    S3D.DOM.cita.textContent = limpiarTexto(item.cita) + (item.esPieza && limpiarTexto(item.fuenteCita) ? ' — ' + limpiarTexto(item.fuenteCita) : '');
    S3D.DOM.cuerpo.scrollTop = 0;
    S3D.DOM.card.scrollTop = 0;
    S3D.DOM.card.querySelector('.mm-info').scrollTop = 0;
    requestAnimationFrame(actualizarScroll);
    S3D.DOM.anioBox.querySelector('.mm-anio__txt').textContent = personaje ? 'Vida' : item.esPieza ? 'Época de uso'
      : video ? 'Año de registro' + (item.__duracion ? ', duración ' + item.__duracion : '') : 'Año de registro';

    S3D.DOM.datos.innerHTML = '';
    if (personaje) {
      agregarDato('Nacimiento', item.nacimiento);
      agregarDato('Origen', item.origen);
      agregarDato('Autor de la foto', item.autor);
    } else {
      agregarDato('Autor', item.autor);
    }
    agregarDato('Lugar', item.lugar);
    agregarDato('Técnica', item.tecnica);
    agregarDato('Fuente', item.fuente);
    S3D.DOM.datos.hidden = !S3D.DOM.datos.children.length;

    S3D.DOM.audio.pause();
    /* en un registro sonoro el reproductor va arriba del texto; en las demás obras, al final */
    var cuerpoFicha = S3D.DOM.audioBox.parentNode;
    if (cuerpoFicha) {
      if (esAudio(item)) cuerpoFicha.insertBefore(S3D.DOM.audioBox, cuerpoFicha.firstChild);
      else if (S3D.DOM.datos && S3D.DOM.datos.parentNode === cuerpoFicha) cuerpoFicha.insertBefore(S3D.DOM.audioBox, S3D.DOM.datos.nextSibling);
    }
    var rotuloAudio = S3D.DOM.audioBox.querySelector('p');
    if (rotuloAudio) rotuloAudio.textContent = esAudio(item) ? 'Escucha el registro sonoro' : 'Escucha el testimonio';
    S3D.DOM.audioBox.classList.toggle('es-principal', esAudio(item));
    if (item.audioUrl) {
      S3D.DOM.audio.src = item.audioUrl;
      S3D.DOM.audio.volume = Math.max(0, Math.min(1, CONFIG.volumenTestimonios == null ? 1 : +CONFIG.volumenTestimonios || 0));
      S3D.DOM.audioBox.hidden = false;
    } else {
      S3D.DOM.audio.removeAttribute('src');
      S3D.DOM.audioBox.hidden = true;
    }
    pintarTranscripcion(item);
    Conexiones.alMostrar(item);           // quién se conoce, palabras del lugar

    /* Anterior / Siguiente y el contador van por sección (personaje → video → fotos) */
    var deSeccion = seccionDeFicha(item), lugar = deSeccion.indexOf(item), total = deSeccion.length;
    S3D.DOM.contador.textContent = String(lugar + 1).padStart(2, '0');   /* solo en cuál vas: nunca el total de obras */
    S3D.DOM.contador.hidden = total < 2;
    S3D.DOM.prev.disabled = lugar <= 0;
    S3D.DOM.next.disabled = lugar >= total - 1;
    S3D.DOM.prev.parentNode.hidden = total < 2;

    /* al pie: "Archivo personal de …" con el nombre de la persona de esa sección
       (la foto, el video o el retrato son de su archivo) */
    var duenio = esPersonaje(item) ? item : deSeccion.filter(esPersonaje)[0];
    var nomDuenio = duenio ? limpiarTexto(duenio.titulo || duenio.nombre).replace(/\.$/, '') : '';
    S3D.DOM.institucion.textContent = nomDuenio ? 'Archivo personal de ' + nomDuenio : 'Archivo personal';
    /* marca de agua de la foto: "Archivo de" + primer nombre y primer apellido */
    var corto = nombreYApellido(nomDuenio);
    Museo.textoMarca = corto ? 'Archivo de ' + corto : '';
    if (Museo.ponerMarca) Museo.ponerMarca(Museo.textoMarca);

    callarFicha();
    if (S3D.A11Y.audio && !video) leerFicha(item);
    else if (S3D.A11Y.audio && video) {
      S3D.Voz.decirYa('Video: ' + (limpiarTexto(item.titulo) || 'sin título') + '. Se está reproduciendo. ' +
        'Pulsa Escuchar ficha para oír su descripción. ' +
        (ESTA_TACTIL ? 'Para cerrar, toca el botón Cerrar.' : 'Para cerrar, pulsa Escape o el botón Cerrar.'));
    }

    S3D.Extras.alMostrar(item);

    // Precargar la siguiente
    var sig = deSeccion[lugar + 1];
    if (sig) {
      var src = esVideo(sig) ? (sig.miniatura || '') : sig.url;
      if (src) { var pre = new Image(); pre.src = src; }
    }
  }

  function callarFicha() {
    S3D.Voz.detener();
  }

  /* Lee la ficha completa de arriba hacia abajo, resaltando cada parte */
  /* TRANSCRIPCIÓN: se quitó del museo (ni opción en el menú ni recuadro en la ficha).
     La función queda vacía para no romper las llamadas; si una ficha vieja dejó el recuadro, se borra. */
  function pintarTranscripcion(item) {
    if (S3D.DOM && S3D.DOM.trans) { if (S3D.DOM.trans.parentNode) S3D.DOM.trans.parentNode.removeChild(S3D.DOM.trans); S3D.DOM.trans = null; }
  }

  var fichasExplicadas = [];        // obras en las que ya se leyeron las instrucciones de la ficha
  function leerFicha(item, desdeEl) {
    if (!item || !S3D.Voz.disponible()) return;
    var personaje = esPersonaje(item);
    var video = !personaje && esVideo(item);
    if (video && S3D.DOM.video && !S3D.DOM.video.paused) S3D.DOM.video.pause();   /* que no se encimen las voces */
    var seg = [];
    var add = function (el, texto) { texto = limpiarTexto(texto); if (texto) seg.push({ el: el, texto: texto }); };

    add(S3D.DOM.titulo, (personaje ? 'Semblanza de ' : (video ? 'Video: ' : (esAudio(item) ? 'Registro sonoro: ' : 'Fotografía: '))) + (limpiarTexto(item.titulo) || 'Sin título') + '.');
    if (personaje && !S3D.DOM.rol.hidden) add(S3D.DOM.rol, S3D.DOM.rol.textContent + '.');
    if (!S3D.DOM.anioBox.hidden) add(S3D.DOM.anioBox, (personaje ? 'Vida: ' : 'Año de registro: ') + S3D.DOM.anio.textContent +
      (video && item.__duracion ? '. Duración: ' + item.__duracion : '') + '.');
    if (!S3D.DOM.cita.hidden) add(S3D.DOM.cita, S3D.DOM.cita.textContent);
    Array.prototype.forEach.call(S3D.DOM.desc.querySelectorAll('p'), function (p) { add(p, p.textContent); });
    if (!S3D.DOM.datos.hidden) {
      var dts = S3D.DOM.datos.querySelectorAll('dt');
      Array.prototype.forEach.call(dts, function (dt) {
        var dd = dt.nextElementSibling;
        if (dd) add(dd, dt.textContent + ': ' + dd.textContent + '.');
      });
    }
    if (!S3D.DOM.audioBox.hidden) add(S3D.DOM.audioBox, 'Esta obra incluye un testimonio en audio, debajo del texto.');
    var total = Museo.items.length, idx = Museo.indice;
    /* Las instrucciones de la ficha (botones, cómo cerrarla) se leen en las primeras 4 obras; después solo "Obra 5 de 8" */
    var yaExplicada = fichasExplicadas.indexOf(item) >= 0, explicar = yaExplicada || fichasExplicadas.length < 4;
    if (explicar && !yaExplicada) fichasExplicadas.push(item);
    if (total > 1) add(S3D.DOM.prev.parentNode, 'Obra ' + (idx + 1) + '. ' + (explicar ? (ESTA_TACTIL ? 'Usa los botones Anterior y Siguiente, o desliza la foto, para ver las demás obras de esta sección.' : 'Usa los botones Anterior y Siguiente, o las flechas izquierda y derecha, para ver las demás obras de esta sección.') : ''));
    if (explicar) {
      add(S3D.DOM.cerrar, ESTA_TACTIL ? 'Para cerrar la ficha, toca el botón Cerrar, en la esquina superior derecha.'
        : 'Para cerrar la ficha, pulsa Escape o el botón Cerrar, en la esquina superior derecha.');
      if (S3D.A11Y.ceguera && Recorrido.activo()) add(S3D.DOM.cerrar, 'Al cerrarla seguirás en el recorrido guiado.');
    }

    var inicio = 0;
    if (desdeEl) for (var i = 0; i < seg.length; i++) if (seg[i].el === desdeEl || seg[i].el.contains(desdeEl)) { inicio = i; break; }
    S3D.Voz.leer(seg, {
      desde: inicio,
      contenedor: scrollFicha(),
      alCambiar: estadoLector
    });
  }

  function estadoLector(est) {
    if (!S3D.DOM || !S3D.DOM.leer) return;
    var span = S3D.DOM.leer.querySelector('span');
    span.textContent = est.leyendo ? 'Pausar lectura' : (est.pausa ? 'Continuar lectura' : 'Escuchar ficha');
    S3D.DOM.leer.setAttribute('aria-pressed', est.leyendo ? 'true' : 'false');
    if (S3D.DOM.lectorEstado) S3D.DOM.lectorEstado.textContent = est.leyendo || est.pausa ? (est.pct + '%') : (est.fin ? 'Lectura terminada' : '');
  }

  function detenerVideo() {
    if (!S3D.DOM || !S3D.DOM.video) return;
    if (S3D.DOM.yt) S3D.DOM.yt.innerHTML = '';     // quitar el iframe detiene el video de YouTube
    VideoYT.quitar();
    S3D.DOM.video.pause();
    if (S3D.DOM.video.getAttribute('src')) {
      S3D.DOM.video.removeAttribute('src');
      S3D.DOM.video.load();                  // corta la descarga del video anterior
    }
  }

  /* Obras de la MISMA sección que la obra dada, en su orden: personaje (semblanza) →
     su video → sus fotos. "Anterior" y "Siguiente" de la ficha solo se mueven dentro
     de esta lista: no brincan a otra sección. */
  /* BLOQUES: las secciones de un mismo grupo (campo "grupo") forman un solo bloque.
     Así un colectivo repartido en varias secciones comparte sus fotos (p. ej. las 14
     de las vitrinas de las secciones 8 y 9), su ficha (Anterior / Siguiente) y su
     paso en el recorrido guiado. Una sección sin grupo es su propio bloque. */
  S3D.cacheBloques = null;
});