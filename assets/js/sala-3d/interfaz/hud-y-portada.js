/* interfaz/hud-y-portada.js
   HUD: nombre de la sala + ayuda de controles
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 1166–1549).
   Comparte con otros archivos: crearHud, mostrarObjetivo, mostrarPortada.
   Usa de otros archivos: plantilla, datosMuseo, actividad, limpiarTexto, tipoDeObra, nombreTipo, numeroSala, mostrarAviso, leerFicha, miniaturaDe, pausarJugador, CONFIG, ESTA_TACTIL, Museo.
   Se leen siempre al día desde S3D: A11Y, Sonido, Recorrido, Notif, Vida, Visitas, Fluidez, Interfaz, Progreso, Barra, Extras, Dinamica, Voz, Avisos, Textos.
*/
SalaPartes.parte('interfaz/hud-y-portada', function* (S3D) {
  'use strict';
  S3D.crearHud = crearHud; S3D.mostrarObjetivo = mostrarObjetivo; S3D.mostrarPortada = mostrarPortada;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, datosMuseo = S3D.datosMuseo, actividad = S3D.actividad,
      limpiarTexto = S3D.limpiarTexto, tipoDeObra = S3D.tipoDeObra, nombreTipo = S3D.nombreTipo,
      numeroSala = S3D.numeroSala, mostrarAviso = S3D.mostrarAviso, leerFicha = S3D.leerFicha,
      miniaturaDe = S3D.miniaturaDe, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo;

  /* ======================================================================
     HUD: nombre de la sala + ayuda de controles
     ====================================================================== */
  function crearHud(sala) {
    var titulo = document.getElementById('titulo-sala');
    var desc = document.getElementById('desc-sala');
    var nombre = limpiarTexto(sala.nombre);
    var descripcion = limpiarTexto(sala.descripcion) || 'Estructura perimetral conectada al domo piramidal central.';

    // Si tu página ya tiene estos elementos, se usan; si no, se crea el HUD
    if (titulo || desc) {
      if (titulo) titulo.innerText = 'Sala ' + numeroSala(sala.id) + ': ' + nombre;
      if (desc) desc.innerText = descripcion;
    } else {
      var hud = document.createElement('div');
      hud.className = 'mm-hud';
      hud.innerHTML = plantilla('tpl-hud');
      hud.querySelector('.mm-hud__num b').textContent = numeroSala(sala.id);
      hud.querySelector('.mm-hud__sala').textContent = 'Sala ' + numeroSala(sala.id);
      hud.querySelector('.mm-hud__nombre').textContent = nombre;
      hud.querySelector('.mm-hud__desc').textContent = sala.elementos.length
        ? descripcion
        : 'Esta sala todavía no tiene obras publicadas.';
      var conteo = { imagen: 0, video: 0, personaje: 0 };
      (Museo.todos || []).forEach(function (it) { conteo[tipoDeObra(it)]++; });
      var etiquetas = [['imagen', 'fotografía', 'fotografías'], ['video', 'video', 'videos'], ['personaje', 'personaje', 'personajes']];
      var lista = hud.querySelector('.mm-hud__stats');
      etiquetas.forEach(function (e) {
        var n = conteo[e[0]];
        if (!n) return;
        var li = document.createElement('li');
        li.innerHTML = '<b></b> ';
        li.querySelector('b').textContent = n;
        li.appendChild(document.createTextNode(n === 1 ? e[1] : e[2]));
        lista.appendChild(li);
      });
      if (!lista.children.length) lista.remove();
      if ((Museo.todos || []).length) {
        var avance = document.createElement('div');
        avance.className = 'mm-hud__avance';
        avance.innerHTML = plantilla('tpl-hud-avance');
        hud.appendChild(avance);
      }
      document.body.appendChild(hud);
      S3D.Progreso.iniciar(sala, Museo.todos);
    }

    crearBotonVolver();

    var barraSup = document.createElement('div');
    barraSup.className = 'mm-acciones';
    barraSup.innerHTML =
      ((Museo.todos || []).length ? '<button type="button" class="mm-accion mm-guiar" aria-label="Iniciar recorrido guiado">' +
        '<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' +
        '<span>Recorrido guiado</span></button>' : '') +
      ((Museo.todos || []).length ? '<button type="button" class="mm-accion mm-btn-indice" aria-pressed="false" aria-label="Abrir la lista de obras de la sala">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2" fill="currentColor"/><circle cx="4.5" cy="12" r="1.2" fill="currentColor"/><circle cx="4.5" cy="18" r="1.2" fill="currentColor"/></svg>' +
        '<span>Obras de la sala <kbd>I</kbd></span></button>' : '') +
      ('<button type="button" class="mm-accion mm-btn-mapa" aria-pressed="true" aria-label="Mostrar u ocultar el mapa de la sala">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/></svg>' +
        '<span>Mapa <kbd>P</kbd></span></button>') +
      '<button type="button" class="mm-accion mm-sonido" aria-pressed="true" aria-label="Silenciar sonido ambiental">' +
        '<svg class="mm-sonido__on" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '<svg class="mm-sonido__off" width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor"/><path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>' +
        '<span>Sonido <kbd>M</kbd></span></button>' +
      (document.documentElement.requestFullscreen ? '<button type="button" class="mm-accion mm-btn-fs" aria-pressed="false" aria-label="Pantalla completa">' +
        '<svg class="mm-fs__entrar" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>' +
        '<svg class="mm-fs__salir" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>' +
        '<span>Pantalla completa <kbd>F</kbd></span></button>' : '') +
      ('<button type="button" class="mm-accion mm-btn-ayuda" aria-pressed="false" aria-label="Mostrar u ocultar los controles">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9.6 9.3a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 2"/><circle cx="12" cy="17" r="0.6" fill="currentColor"/></svg>' +
        '<span>Controles <kbd>H</kbd></span></button>') +
      '<button type="button" class="mm-accion mm-btn-menu" aria-pressed="false" aria-haspopup="dialog" aria-label="Abrir el menú de la sala">' +
        '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h10"/></svg>' +
        '<span>Menú <kbd>Q</kbd></span></button>';
    document.body.appendChild(barraSup);
    /* Una sola barra discreta con Recorrido, Mapa, Sonido, Pantalla completa, Controles y Volver
       (igual en computadora y en teléfono) */
    {
      barraSup.classList.add('es-dock');
      barraSup.setAttribute('role', 'toolbar');
      barraSup.setAttribute('aria-label', 'Acciones de la sala');
      var son = barraSup.querySelector('.mm-sonido');
      /* (la bocina ya trae su etiqueta "Sonido M" como los demás botones) */
      var volver = document.querySelector('.mm-volver');
      if (volver) {
        barraSup.appendChild(volver);
        var etq = volver.querySelector('span');
        if (etq) etq.textContent = 'Volver a las salas';
      }
    }
    barraSup.addEventListener('mousedown', function (e) { e.stopPropagation(); });
    S3D.Barra.crear(sala, barraSup);
    barraSup.querySelector('.mm-sonido').addEventListener('click', function () { S3D.Sonido.alternar(); });
    var guiar = barraSup.querySelector('.mm-guiar');
    if (guiar) guiar.addEventListener('click', function () { S3D.Sonido.iniciar(); S3D.Recorrido.continuar(); });
    S3D.Sonido.actualizarBoton();
    window.addEventListener('keydown', function (e) {
      if (e.code !== 'KeyM' || Museo.abierto || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;                                   /* escribir una "m" en un buscador o campo no silencia la sala */
      if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
      if (document.querySelector('.a11y-panel.open')) return;   /* con el menú de accesibilidad abierto, tampoco */
      S3D.Sonido.alternar();
    });
    // Cualquier primer gesto activa el audio
    window.addEventListener('pointerdown', function () { S3D.Sonido.iniciar(); }, { once: true });

    var vineta = document.createElement('div');
    vineta.className = 'mm-vineta';
    vineta.setAttribute('aria-hidden', 'true');
    document.body.appendChild(vineta);

    if (!ESTA_TACTIL) {
      var objetivo = document.createElement('div');
      objetivo.className = 'mm-objetivo';
      objetivo.setAttribute('role', 'status');
      objetivo.innerHTML = plantilla('tpl-objetivo');
      document.body.appendChild(objetivo);
      var reticula = document.createElement('div');
      reticula.className = 'mm-reticula';
      reticula.setAttribute('aria-hidden', 'true');
      reticula.innerHTML = '<i></i><i></i><i></i><i></i>';
      document.body.appendChild(reticula);
      var enlace = document.createElement('div');
      enlace.className = 'mm-enlace';
      enlace.setAttribute('aria-hidden', 'true');
      document.body.appendChild(enlace);
      document.addEventListener('pointerlockchange', function () {
        document.documentElement.classList.toggle('mm-caminando', !!document.pointerLockElement);
      });
    }

    var ayuda = document.createElement('div');
    ayuda.className = 'mm-ayuda';
    if (ESTA_TACTIL) {
      ayuda.innerHTML = plantilla('tpl-ayuda-tactil');
    } else {
      ayuda.innerHTML =
        plantilla('tpl-ayuda-teclado');
    }
    document.body.appendChild(ayuda);

    // En escritorio: se muestra al empezar y luego se guarda en el botón "?" de la barra
    if (!ESTA_TACTIL) {
      var actualizar = function () {
        ayuda.classList.toggle('is-oculta', !!document.pointerLockElement);
      };
      document.addEventListener('pointerlockchange', actualizar);
      actualizar();
      soltarConTab();
    } else {
      // Si la portada está abierta, la ayuda se muestra al cerrarla (ver mostrarPortada)
      setTimeout(function () { if (!Museo.enPortada) ayuda.classList.add('is-oculta'); }, 7000);
    }
    S3D.Interfaz.iniciar(ayuda);
  }

  /* ======================================================================
     SOLTAR EL MOUSE (computadora)
     Mientras miras con el mouse, el cursor queda "atrapado" en la sala.
     - Tab: suelta el mouse y deja el foco en el botón Menú de la barra, para
       seguir con el teclado (Tab / Enter) o mover el cursor a cualquier botón.
     - Esc: también lo suelta (lo hace el navegador).
     - Para volver a mirar: clic en la sala.
     Las primeras veces que entras a mirar aparece una pista breve arriba.
     ====================================================================== */
  function soltarConTab() {
    if (ESTA_TACTIL || soltarConTab.listo) return;
    soltarConTab.listo = true;

    var pista = document.createElement('div');
    pista.className = 'mm-soltar';
    pista.setAttribute('aria-hidden', 'true');
    pista.innerHTML = plantilla('tpl-soltar');
    document.body.appendChild(pista);

    var veces = 0, tPista = null;
    document.addEventListener('pointerlockchange', function () {
      clearTimeout(tPista);
      if (document.pointerLockElement) {
        document.documentElement.classList.remove('mm-soltando');
        if (veces++ < 3) {                         /* solo las primeras veces: después ya se sabe */
          S3D.Notif.pedir({ id: 'pista', prio: 1, dur: 3800, caduca: 1500, clave: 'pista',
            mostrar: function () { pista.classList.add('is-visible'); }, ocultar: function () { pista.classList.remove('is-visible'); } });
        }
      } else { S3D.Notif.quitar('pista'); pista.classList.remove('is-visible'); }
    });

    window.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab' || e.ctrlKey || e.altKey || e.metaKey || !document.pointerLockElement || Museo.abierto) return;
      e.preventDefault(); e.stopPropagation();
      if (document.exitPointerLock) document.exitPointerLock();
      document.documentElement.classList.add('mm-soltando');
      var destino = document.querySelector('.mm-btn-menu') || document.querySelector('.mm-barra button, .mm-acciones button');
      setTimeout(function () {
        if (destino) { try { destino.focus({ preventScroll: true }); } catch (er) { destino.focus(); } }
        mostrarAviso('Mouse libre: usa el menú o los botones. Clic en la sala para volver a mirar.', 3200);
      }, 40);
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar('Mouse libre. Estás en el botón Menú.');
    }, true);
  }

  function crearBotonVolver() {
    var destino = (datosMuseo().urlRegreso) || CONFIG.urlRegreso;
    var boton = document.createElement('a');
    boton.className = 'mm-volver';
    boton.href = destino;
    boton.innerHTML =
      plantilla('tpl-boton-volver');
    boton.setAttribute('aria-label', 'Salir de la sala y volver');

    // Regresa a la página de donde viniste CARGÁNDOLA DE NUEVO (no con
    // history.back(), que la restaura de memoria sin leer los ajustes
    // nuevos). Así el modo y la accesibilidad elegidos en el museo se ven
    // al instante, sin que el visitante tenga que recargar.
    var ref = document.referrer;
    var mismaWeb = ref && ref.indexOf(location.origin) === 0 &&
                   ref.split('#')[0] !== location.href.split('#')[0];
    if (mismaWeb) boton.href = ref;
    boton.addEventListener('click', function (e) {
      e.preventDefault();
      window.location.assign(boton.href);
    });
    document.body.appendChild(boton);
  }

  // Tarjeta junto a la mira cuando una obra está al alcance
  var cajaObjetivo = null;
  function mostrarObjetivo(el) {
    var caja = cajaObjetivo || (cajaObjetivo = document.querySelector('.mm-objetivo'));
    if (!caja) return;
    actividad(500);                    // la mira y el halo se animan al cambiar de obra
    if (!el || !el.__obra || Museo.abierto) {
      caja.classList.remove('is-visible');
      document.documentElement.classList.remove('mm-apuntando');
      return;
    }
    var item = el.__obra.item, tipo = tipoDeObra(item);
    caja.querySelector('.mm-objetivo__tipo').textContent = nombreTipo(item);
    caja.querySelector('.mm-objetivo__titulo').textContent = limpiarTexto(item.titulo) || 'Sin título';
    var anioEl = caja.querySelector('.mm-objetivo__anio');
    if (anioEl) anioEl.textContent = limpiarTexto(item.anio);
    var vistoEl = caja.querySelector('.mm-objetivo__visto');
    if (vistoEl) vistoEl.hidden = !S3D.Progreso.visto(item);
    var mini = caja.querySelector('.mm-objetivo__mini');
    if (mini) {
      var src = miniaturaDe(item);
      mini.className = 'mm-objetivo__mini es-' + tipo;
      if (mini.__src !== src) {
        mini.__src = src;
        mini.innerHTML = '';
        if (src) { var im = new Image(); im.alt = ''; im.onerror = function () { im.remove(); }; im.src = src; mini.appendChild(im); }
      }
    }
    caja.classList.add('is-visible');
    document.documentElement.classList.add('mm-apuntando');
    S3D.Avisos.obra(item);
  }

  // Portada cinematográfica al entrar a la sala
  function mostrarPortada(sala, escena) {
    var p = document.createElement('div');
    p.className = 'mm-portada';
    p.setAttribute('role', 'dialog');
    p.setAttribute('aria-modal', 'true');
    p.setAttribute('aria-label', 'Bienvenida a la sala');
    var hayObras = (Museo.todos || []).length > 0;
    p.innerHTML = '<div class="mm-portada__caja">' +
      '<p class="mm-portada__eyebrow"></p><span class="mm-portada__num"></span>' +
      '<h2 class="mm-portada__nombre"></h2><p class="mm-portada__desc"></p>' +
      '<div class="mm-portada__acciones">' +
        (hayObras ? '<button type="button" class="mm-portada__btn is-principal" data-accion="guiado">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>' +
          '<span><b>Recorrido guiado</b><small>Te llevamos obra por obra</small></span></button>' : '') +
        '<button type="button" class="mm-portada__btn" data-accion="libre">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M15.5 8.5l-2 5-5 2 2-5z" fill="currentColor"/></svg>' +
          '<span><b>Explorar libremente</b><small>' + (ESTA_TACTIL ? 'Arrastra para mirar' : 'Camina con W A S D') + '</small></span></button>' +
      '</div>' +
      (S3D.Textos.hay('introduccion') ? '<button type="button" class="mm-portada__leer" data-texto="introduccion"><svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4ZM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg>Leer la introducción de la sala</button>' : '') +
      '<p class="mm-portada__pista">Ponte audífonos para vivir mejor la experiencia</p></div>';
    p.querySelector('.mm-portada__eyebrow').textContent = limpiarTexto(datosMuseo().institucion) || 'Museo virtual';
    p.querySelector('.mm-portada__num').textContent = numeroSala(sala.id);
    p.querySelector('.mm-portada__nombre').textContent = limpiarTexto(sala.nombre);
    p.querySelector('.mm-portada__desc').textContent = limpiarTexto(sala.descripcion);
    document.body.appendChild(p);
    S3D.Extras.portada(p);
    Museo.enPortada = true;
    document.documentElement.classList.add('mm-en-portada');
    pausarJugador(true);
    S3D.Vida.portada();                         // sala a media luz hasta que entres
    S3D.Visitas.arranque();                     // película antigua, sin internet, modo exposición
    S3D.Fluidez.arranque();                     // que el paso no se frene de repente

    var elegir = function (accion) {
      S3D.Sonido.iniciar();                       // el clic es el gesto que permite el audio
      S3D.Sonido.ui();
      p.classList.remove('is-visible');
      Museo.enPortada = false;
      document.documentElement.classList.remove('mm-en-portada');
      pausarJugador(false);
      // En celular la ayuda de controles aparece justo al empezar a explorar
      var ayudaTactil = document.querySelector('.mm-ayuda');
      if (ESTA_TACTIL && ayudaTactil && accion !== 'guiado') {
        ayudaTactil.classList.remove('is-oculta');
        setTimeout(function () { ayudaTactil.classList.add('is-oculta'); }, 8000);
      }
      setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 950);
      document.removeEventListener('keydown', teclas, true);
      if (accion === 'guiado') setTimeout(function () { S3D.Recorrido.iniciar(0); }, 450);
      if (accion === 'continuar' || accion === 'obra') S3D.Extras.alElegir(accion);
      if (accion !== 'guiado') S3D.Avisos.entrada(sala);
      if (!S3D.Vida.entrada(accion) && accion !== 'guiado') S3D.Dinamica.entrada();   // entrada de cine (o acercamiento suave de cámara)
    };
    var teclas = function (e) {
      if (S3D.Textos.abierto()) return;                         /* el prólogo maneja su propia tecla Esc */
      if (e.key === 'Escape') { e.stopPropagation(); elegirUna('libre'); }
    };
    p.addEventListener('click', function (e) {
      var t = e.target.closest('[data-texto]');
      if (t) { S3D.Textos.abrir('introduccion', { boton: 'Volver a la portada' }); return; }   /* leer la introducción sin salir de la portada */
      var b = e.target.closest('[data-accion]');
      if (!b) return;
      var acc = b.getAttribute('data-accion');
      if (S3D.Textos.prologoAntesDe(acc)) {                       /* primera vez: el prólogo antes del telón */
        S3D.Sonido.iniciar();
        S3D.Textos.abrir('introduccion', { boton: acc === 'guiado' ? 'Comenzar el recorrido' : 'Entrar a la sala', alCerrar: function () { elegir(acc); } });
        return;
      }
      elegir(acc);
    });
    p.addEventListener('mousedown', function (e) { e.stopPropagation(); });

    var elegido = false;
    var elegirUna = function (accion) { if (elegido) return; elegido = true; elegir(accion); };
    p.addEventListener('click', function () { elegido = true; }, true);

    var mostrar = function () {
      requestAnimationFrame(function () {
        p.classList.add('is-visible');
        var primero = p.querySelector('.mm-portada__btn');
        if (primero) primero.focus({ preventScroll: true });
      });
      document.addEventListener('keydown', teclas, true);
      if (S3D.A11Y.ceguera && hayObras) iniciarCeguera();
      else if (S3D.A11Y.audio) S3D.Voz.anunciar('Sala ' + numeroSala(sala.id) + '. ' + limpiarTexto(sala.nombre) + '.');
    };

    /* Perfil Ceguera: se lee la portada y arranca solo el recorrido guiado.
       Si el navegador no deja hablar hasta que la persona toque algo,
       la primera tecla o toque inicia todo. */
    function iniciarCeguera() {
      var pista = p.querySelector('.mm-portada__pista');
      if (pista) pista.textContent = ESTA_TACTIL
        ? 'Modo de lectura en voz alta: el recorrido guiado empieza solo. Si no escuchas la voz, toca la pantalla.'
        : 'Modo de lectura en voz alta: el recorrido guiado empieza solo. Si no escuchas la voz, pulsa cualquier tecla.';
      var arrancar = function () { elegirUna('guiado'); };
      var gesto = function (e) {
        if (e.type === 'keydown' && e.key === 'Escape') return;   /* Escape = explorar libremente */
        window.removeEventListener('keydown', gesto, true);
        window.removeEventListener('pointerdown', gesto, true);
        if (S3D.Voz.yaHablo()) return;                                 /* la voz ya funcionaba: nada que hacer */
        if (!elegido) {
          if (e.target.closest && e.target.closest('[data-accion]')) return;   /* eligió un botón: se respeta */
          if (e.cancelable) e.preventDefault();
          arrancar();
        } else if (Museo.abierto) {
          leerFicha(Museo.items[Museo.indice]);                    /* la voz estaba bloqueada: leer la ficha abierta */
        } else {
          S3D.Recorrido.anunciar();                                    /* o repetir el paso actual del recorrido */
        }
      };
      window.addEventListener('keydown', gesto, true);
      window.addEventListener('pointerdown', gesto, true);
      S3D.Voz.decirYa(S3D.Avisos.introSala(sala) + 'Comenzará el recorrido guiado.', {
        contenedor: null,
        alTerminar: function (ok) { if (ok !== false && S3D.Voz.yaHablo()) S3D.Avisos.marcarIntro(); arrancar(); }
      });
    }
    var col = escena && escena.systems && escena.systems.colisiones;
    if (col && col.listo) mostrar();
    else if (escena) escena.addEventListener('colisiones-listas', function () { setTimeout(mostrar, 300); }, { once: true });
    else mostrar();
  }
});
