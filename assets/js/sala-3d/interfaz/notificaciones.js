/* interfaz/notificaciones.js
   SALA 3D EN TELÉFONO (parado y acostado). Solo pantallas táctiles chicas…
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 2413–2572).
   Comparte con otros archivos: mostrarAviso, mostrarLogroSeccion, Notif.
   Usa de otros archivos: plantilla, limpiarTexto, esPersonaje, pintarAviso, factorTiempo, bloqueDe, nombreDeBloque, textoBloque, Museo, AvisosA11y, Sonido.
   Se leen siempre al día desde S3D: PALETA, temporizadorAviso, Progreso.
*/
SalaPartes.parte('interfaz/notificaciones', function* (S3D) {
  'use strict';
  S3D.mostrarAviso = mostrarAviso; S3D.mostrarLogroSeccion = mostrarLogroSeccion;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      pintarAviso = S3D.pintarAviso, factorTiempo = S3D.factorTiempo, bloqueDe = S3D.bloqueDe,
      nombreDeBloque = S3D.nombreDeBloque, textoBloque = S3D.textoBloque;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, AvisosA11y = S3D.AvisosA11y, Sonido = S3D.Sonido;

  /* ======================================================================
     SALA 3D EN TELÉFONO (parado y acostado). Solo pantallas táctiles chicas:
     la computadora y las fichas de las obras (.mm-overlay / .mm-card) no cambian.
     - Encabezado y barra de la sala en UN renglón compacto (antes ocupaban casi un tercio).
     - Flecha guía, mapa y avisos más compactos y donde no estorban (los avisos van
       arriba de los controles al estar parado; abajo al centro, entre el joystick y
       "Ver obra", al estar acostado).
     - Nada se sale de la pantalla.
     ====================================================================== */
  /* estilos (estilosTelefono) → ahora en assets/css/sala-3d-interfaz.css */

  /* ======================================================================
     TODAS LAS NOTIFICACIONES CON EL DISEÑO Y COLOR DE "SECCIÓN COMPLETA" (.mm-cumple):
     tarjeta café oscuro translúcida con desenfoque, borde del color de acento, sello redondo
     con el ícono, etiqueta en mayúsculas, texto principal en cursiva Georgia, texto chico
     claro y barrita abajo. El acento es el mismo que usa la tarjeta (dorado en Antiguo,
     aqua en Digital) y cambia solo al cambiar de modo. Solo cambia el aspecto: cada aviso
     se queda en su lugar y con sus tiempos. Va al final de todo para que mande.
     ====================================================================== */
  /* estilos (estilosAvisosCumple) → ahora en assets/css/sala-3d-interfaz.css */

  /* ======================================================================
     COORDINADOR DE AVISOS: todo lo que "sale" en pantalla (avisos, rótulo de sección, tarjeta de sección
     completa, logro del boleto, pista de Tab, "¿Te ayudamos a llegar?") pasa por aquí para que salga
     UNO A LA VEZ, sin encimarse ni amontonarse:
       · cada aviso tiene prioridad; uno de mayor prioridad interrumpe al menor (y las importantes vuelven después);
       · los demás esperan su turno (con una pausa corta entre uno y otro);
       · si esperan demasiado ya no tienen sentido (ya caminaste a otro lado) y se descartan solos.
     Prioridades: 7 boleto · 6 sección completa · 5 rótulo de sección · 4 aviso con título · 3 aviso corto
                  · 2 "¿Te ayudamos a llegar?" · 1 pista de Tab.
     ====================================================================== */
  var Notif = (function () {
    var actual = null, cola = [], tFin = null, tSig = null, HUECO = 420, GRACIA = 700, descartes = {};
    function ya() { return performance.now(); }
    function enEspera(n) { if (n.yaVisible && n.enEspera) { try { n.enEspera(); } catch (e) {} } n.yaVisible = false; }
    function conceder(n) {
      actual = n; n.t0 = ya();
      if (!n.yaVisible) { try { n.mostrar && n.mostrar(); } catch (e) {} }
      clearTimeout(tFin);
      tFin = setTimeout(function () { if (actual === n) terminar(); }, n.dur);
    }
    function terminar() {
      var n = actual; clearTimeout(tFin); actual = null;
      if (n) { try { n.ocultar && n.ocultar(); } catch (e) {} }
      clearTimeout(tSig); tSig = setTimeout(function () { tSig = null; siguiente(); }, HUECO);
    }
    /* LA ENTRADA VA PRIMERO: mientras están las franjas de cine (el nombre de la sala y lo que guarda) o el telón,
       no sale ninguna notificación; esperan en fila y salen una por una cuando la entrada termina.
       Vale para todas las salas, en computadora y en teléfono. */
    var html = document.documentElement, pausado = false, tReanudar = null, PAUSA_TRAS_ENTRADA = 900;
    var inicioPausa = 0;
    function enEntrada() {
      var hay = html.classList.contains('mm-cine-activo') || !!document.querySelector('.pp-telon');
      if (!hay) { inicioPausa = 0; return false; }
      if (!inicioPausa) inicioPausa = ya();
      return ya() - inicioPausa < 15000;                       /* seguro: si algo se quedara pegado, a los 15 s se sigue */
    }
    function revisarPausa() {
      var ahora = enEntrada();
      if (ahora && !pausado) {
        pausado = true; clearTimeout(tReanudar); tReanudar = null; clearTimeout(tSig); tSig = null;
        if (actual) {                                          /* lo que ya se veía se guarda y vuelve después */
          var a = actual; clearTimeout(tFin); actual = null;
          try { a.ocultar && a.ocultar(); } catch (e) {}
          a.yaVisible = false; a.dur = Math.max(2500, a.dur - (ya() - a.t0)); cola.unshift(a);
        }
      } else if (!ahora && pausado) {
        if (tReanudar) return;                                 /* ya se va a reanudar: no se reinicia la espera con cada cambio de la página */
        tReanudar = setTimeout(function () {                   /* un respiro después de la entrada y luego, de una en una */
          tReanudar = null;
          if (enEntrada()) return;
          pausado = false;
          var t = ya(); cola.forEach(function (q) { q.enCola = t; });   /* lo que esperó por la entrada no caduca */
          siguiente();
        }, PAUSA_TRAS_ENTRADA);
      }
    }
    if (window.MutationObserver) {
      new MutationObserver(revisarPausa).observe(html, { attributes: true, attributeFilter: ['class'] });
      var obsCuerpo = function () { if (document.body) new MutationObserver(revisarPausa).observe(document.body, { childList: true }); else setTimeout(obsCuerpo, 50); };
      obsCuerpo();
    }
    setInterval(revisarPausa, 500);                            /* respaldo */
    function siguiente() {
      if (actual || pausado) return;
      var t = ya(), i, mi = -1;
      cola = cola.filter(function (q) { return t - q.enCola < (q.caduca || 6000); });
      for (i = 0; i < cola.length; i++) if (mi < 0 || cola[i].prio > cola[mi].prio) mi = i;
      if (mi < 0) return;
      var n = cola.splice(mi, 1)[0]; n.yaVisible = false;
      conceder(n);
    }
    return {
      /* n = { id, prio, dur, caduca, clave, yaVisible, mostrar, ocultar, enEspera } */
      pedir: function (n) {
        n.enCola = ya();
        if (n.clave) cola = cola.filter(function (q) { return q.clave !== n.clave; });
        revisarPausa();
        if (pausado) { enEspera(n); cola.push(n); return; }     /* la entrada va primero: espera en fila */
        if (!actual) {
          if (tSig) { enEspera(n); cola.push(n); return; }     /* justo acaba de salir otro: pausa breve */
          conceder(n); return;
        }
        if (actual.id === n.id && n.prio >= actual.prio) { conceder(n); return; }   /* mismo tipo: se reemplaza en su lugar */
        if (n.prio > actual.prio) {                              /* llega algo más importante */
          var a = actual; clearTimeout(tFin); actual = null;
          try { a.ocultar && a.ocultar(); } catch (e) {}
          if (a.prio >= 4) { a.enCola = ya(); a.dur = Math.max(2500, a.dur - (ya() - a.t0)); a.yaVisible = false; cola.push(a); }
          conceder(n); return;
        }
        enEspera(n); cola.push(n);                               /* espera su turno */
      },
      quitar: function (id) { cola = cola.filter(function (q) { return q.id !== id; }); if (actual && actual.id === id) terminar(); },
      /* CERRAR CON UN TOQUE: lo que está en pantalla se va, y los avisos cortos que esperaban turno también
         (ya interactuaste: no hace falta que salgan). Los importantes (sección completa, boleto) sí esperan.
         No cierra lo que acaba de salir (menos de GRACIA ms): así la misma tecla o toque que lo provocó no lo borra. */
      cerrarPorToque: function () {
        if (!actual || ya() - actual.t0 < GRACIA) return null;
        var id = actual.id;
        cola = cola.filter(function (q) { return q.prio >= 5; });
        terminar();
        return id;
      },
      visible: function () { return actual ? actual.id : null; },
      /* true mientras la entrada (franjas de cine o telón) tiene la pantalla: nadie debe mostrarse por su cuenta */
      pausado: function () { revisarPausa(); return pausado; },
      /* lo que la persona cerró a mano no vuelve a insistir por un rato (lo usa el «¿Te ayudamos a llegar?») */
      descartar: function (clave) { descartes[clave] = ya(); },
      descartado: function (clave, ms) { return descartes[clave] != null && ya() - descartes[clave] < ms; }
    };
  })(); S3D.Notif = Notif;

  /* ======================================================================
     TODAS LAS NOTIFICACIONES SE CIERRAN AL INTERACTUAR
     Un clic o toque en cualquier parte de la pantalla (también en el joystick, el mapa o la misma
     notificación), o una tecla, cierra la que se esté viendo. Los botones DENTRO de una notificación
     («Ver el plano completo»…) siguen funcionando: tocarlos hace lo suyo, no la cierran antes.
     Mantener una tecla apretada (caminar) no cuenta de nuevo: solo la primera vez que se aprieta.
     ====================================================================== */
  (function cerrarAlInteractuar() {
    var SEL = '.mm-aviso, .mm-cumple, .mm-logro, .mm-objetivo, .mm-expo-pista, .pp-secreto-aviso';
    function alInteractuar(e) {
      if (!Notif.visible()) return;
      var t = e.target;
      if (e.type === 'keydown') {
        if (e.repeat) return;
        if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
        if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName || ''))) return;
      }
      var dentro = t && t.closest ? t.closest(SEL) : null;
      if (dentro && t.closest('button, a, [role="button"], input, select, kbd')) return;   /* sus botones hacen lo suyo */
      var perdido = !!document.querySelector('.mm-aviso.es-perdido.is-visible');
      var id = Notif.cerrarPorToque();
      if (id === 'aviso' && perdido) Notif.descartar('perdido');
    }
    document.addEventListener('pointerdown', alInteractuar, true);
    document.addEventListener('keydown', alInteractuar, true);
  })();

  function ocultarAvisoYa() {
    clearTimeout(S3D.temporizadorAviso);
    var a = document.querySelector('.mm-aviso'); if (a) a.classList.remove('is-visible');
  }
  function mostrarAviso(texto, ms, op) {
    op = op || {};
    var dur = (ms || (op.titulo ? 6500 : 2800)) * factorTiempo();
    Notif.pedir({
      id: 'aviso', prio: op.prio || (op.perdido ? 2 : (op.titulo ? 4 : 3)), dur: dur + 300,
      caduca: op.perdido ? 8000 : (op.titulo ? 12000 : 3500),   /* un aviso corto ya no sirve si tarda en salir */
      clave: op.perdido ? 'perdido' : null,
      mostrar: function () { mostrarAvisoYa(texto, ms, op); if (op.post) { try { op.post(); } catch (e) {} } },
      ocultar: ocultarAvisoYa
    });
  }
  function mostrarAvisoYa(texto, ms, op) {
    var aviso = document.querySelector('.mm-aviso');
    if (!aviso) {
      aviso = document.createElement('div');
      aviso.className = 'mm-aviso';
      aviso.setAttribute('role', 'status');
      document.body.appendChild(aviso);
    }
    ms = (ms || (op && op.titulo ? 6500 : 2800)) * factorTiempo();     /* "Tiempo para leer los avisos" del menú de accesibilidad */
    try { AvisosA11y.medir(); } catch (e) {}                             /* ancho libre entre el botón de accesibilidad y el minimapa */
    pintarAviso(aviso, texto, op, ms);
    /* reinicia la animación si ya había uno: quitar la clase y ponerla dos cuadros después hace lo mismo que
       leer offsetWidth, pero sin obligar al navegador a recalcular la página en ese instante (daba tirones al caminar) */
    if (aviso.classList.contains('is-visible')) {
      aviso.classList.remove('is-visible');
      requestAnimationFrame(function () { requestAnimationFrame(function () { aviso.classList.add('is-visible'); }); });
    } else aviso.classList.add('is-visible');
    clearTimeout(S3D.temporizadorAviso);
    S3D.temporizadorAviso = setTimeout(function () { aviso.classList.remove('is-visible'); }, ms);
  }

  /* ======================================================================
     TARJETA DE SECCIÓN COMPLETA: une el aviso "¡Sección N completa!" y el sello en un solo momento.
     Sello que se dibuja y se estampa, nombre del referente, un punto por cada obra de la sección,
     avance de toda la sala y el siguiente paso del recorrido (las huellas).
     ====================================================================== */
  /* OJO: las clases empiezan con "mm-cumple" porque "mm-logro" ya lo usa el aviso del boleto de la sala. */
  var logroEl = null, logroT = null, logroT2 = null;
  function estilosLogro() { /* sus estilos ahora están en assets/css/sala-3d-interfaz.css */ }
  /* m = { bloque, titulo, texto } (el mismo mensaje que antes salía como aviso) */
  function ocultarCumple() {
    clearTimeout(logroT); clearTimeout(logroT2);
    if (!logroEl) return;
    logroEl.classList.add('is-fuera');
    logroT2 = setTimeout(function () { logroEl.classList.remove('is-on', 'is-fuera'); }, 500);
  }
  function mostrarLogroSeccion(m) {
    Notif.pedir({ id: 'cumple', prio: 6, dur: 6000 * factorTiempo() + 600, caduca: 30000,
      mostrar: function () { mostrarCumpleYa(m); }, ocultar: ocultarCumple });
  }
  function mostrarCumpleYa(m) {
    estilosLogro();
    var b = m.bloque, obras = (Museo.obras || []).filter(function (el) { return el.__obra && bloqueDe(el) === b; });
    var pers = null;
    obras.forEach(function (el) { if (!pers && (el.__obra.tipoPunto === 'personaje' || esPersonaje(el.__obra.item))) pers = el; });
    var nombre = nombreDeBloque(b) || (pers ? limpiarTexto(pers.__obra.item.titulo) : '');
    if (!logroEl) {
      logroEl = document.createElement('div');
      logroEl.className = 'mm-cumple'; logroEl.setAttribute('role', 'status'); logroEl.setAttribute('aria-live', 'polite');
      logroEl.innerHTML =
        plantilla('tpl-cumple');
      document.body.appendChild(logroEl);
    }
    var q = function (c) { return logroEl.querySelector(c); };
    try { if (S3D.PALETA && S3D.PALETA.acento) logroEl.style.setProperty('--cumple', S3D.PALETA.acento); } catch (e) {}
    var tot = S3D.Progreso.total(), vis = S3D.Progreso.cuantas();
    q('.mm-cumple__t').textContent = textoBloque(b) + ' · completa';
    q('.mm-cumple__n').textContent = nombre;
    q('.mm-cumple__m').textContent = 'Sección al 100 %  ·  Sala al ' + (tot ? Math.floor(vis / tot * 100) : 0) + ' %';
    q('.mm-cumple__sig').textContent = m.texto || '';
    logroEl.style.setProperty('--avance', tot ? Math.min(1, vis / tot) : 0);
    var calma = document.documentElement.getAttribute('data-animaciones') === 'nada' ||
      (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    logroEl.classList.toggle('is-calma', !!calma);
    logroEl.classList.remove('is-on', 'is-fuera');
    requestAnimationFrame(function () { requestAnimationFrame(function () { logroEl.classList.add('is-on'); }); });   /* sin forzar el cálculo de la página */
    var ms = 6000 * factorTiempo();
    clearTimeout(logroT); clearTimeout(logroT2);
    logroT = setTimeout(function () { logroEl.classList.add('is-fuera'); }, ms);
    logroT2 = setTimeout(function () { logroEl.classList.remove('is-on', 'is-fuera'); }, ms + 500);
    setTimeout(function () { try { Sonido.sello(); } catch (e) {} }, calma ? 0 : 560);   /* suena justo cuando se estampa */
  }
});