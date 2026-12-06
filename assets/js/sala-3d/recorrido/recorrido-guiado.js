/* recorrido/recorrido-guiado.js
   RECORRIDO GUIADO: lleva al visitante de obra en obra con un corte
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 2112–2412).
   Comparte con otros archivos: pintarAviso, factorTiempo, Recorrido, ICONOS_AVISO, ETIQUETAS_AVISO.
   Usa de otros archivos: plantilla, limpiarTexto, tipoDeObra, nombreTipo, mostrarAviso, bloqueDe, seccionesDeBloque, nombreDeBloque, textoBloque, pendienteCercana, abrirModal, CONFIG, Museo, Sonido.
   Se leen siempre al día desde S3D: A11Y, MAQUETAS_GUIA, Voz, Avisos.
*/
SalaPartes.parte('recorrido/recorrido-guiado', function* (S3D) {
  'use strict';
  S3D.pintarAviso = pintarAviso; S3D.factorTiempo = factorTiempo;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, tipoDeObra = S3D.tipoDeObra,
      nombreTipo = S3D.nombreTipo, mostrarAviso = S3D.mostrarAviso, bloqueDe = S3D.bloqueDe,
      seccionesDeBloque = S3D.seccionesDeBloque, nombreDeBloque = S3D.nombreDeBloque,
      textoBloque = S3D.textoBloque, pendienteCercana = S3D.pendienteCercana, abrirModal = S3D.abrirModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, Museo = S3D.Museo, Sonido = S3D.Sonido;

  /* ======================================================================
     RECORRIDO GUIADO: lleva al visitante de obra en obra con un corte
     cinematográfico, lo deja mirando la obra y muestra una barra con
     "Ver ficha", Anterior, Siguiente y Salir.
     ====================================================================== */
  var Recorrido = (function () {
    var activo = false, indice = 0, barra = null, corte = null, auto = null, v = null;
    var lista = [], seccionActual = 0, ruta = null;

    // Orden del recorrido: por sección; dentro de cada una, personaje → video → cuadros
    var prioridad = { carta: -2, maqueta: -1, personaje: 0, video: 1, cuadro: 2 };   /* carta = la introducción de la sección, en su recepción */
    function ordenar() {
      var cartas = []; try { cartas = S3D.Cartas && S3D.Cartas.guia ? S3D.Cartas.guia() : []; } catch (e) { cartas = []; }
      lista = Museo.obras.filter(function (el) { return el.__obra; }).concat(S3D.MAQUETAS_GUIA, cartas).sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return bloqueDe(a) - bloqueDe(b) ||                // un colectivo va junto: sus personajes, luego sus fotos
               S3D.prioVisita(prioridad, x.tipoPunto) - S3D.prioVisita(prioridad, y.tipoPunto) ||
               x.seccion - y.seccion ||
               x.ordenPunto - y.ordenPunto;
      });
      if (ruta) lista = ruta.els.filter(function (el) { return el.__obra; });   // una ruta por tema: solo sus obras, en su orden
      if (console.table) {
        console.table(lista.map(function (el, i) {
          return { 'Paso': i + 1, 'Sección': el.__obra.seccion, 'Empty': el.__obra.punto, 'Obra': limpiarTexto(el.__obra.item.titulo) };
        }));
      }
    }
    function totalSecciones() {
      return lista.reduce(function (m, el) { return Math.max(m, el.__obra.seccion); }, 1);
    }

    function crearUI() {
      if (barra) return;
      corte = document.createElement('div');
      corte.className = 'mm-corte';
      corte.innerHTML = plantilla('tpl-corte');
      document.body.appendChild(corte);

      barra = document.createElement('div');
      barra.className = 'mm-guia';
      barra.setAttribute('role', 'region');
      barra.setAttribute('aria-label', 'Recorrido guiado');
      barra.innerHTML =
        plantilla('tpl-guia');
      document.body.appendChild(barra);
      barra.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      barra.addEventListener('click', function (e) {
        var b = e.target.closest('[data-g]');
        if (!b) return;
        var a = b.getAttribute('data-g');
        if (a === 'prev') ir(indice - 1);
        else if (a === 'next') ir(indice + 1);
        else if (a === 'ficha') abrirActual();
        else if (a === 'auto') ponerAuto(!autoOn, true);
        else if (a === 'salir') salir();
      });
      barra.addEventListener('click', function (e) {
        var s = e.target.closest('[data-sec]');
        if (s) irASeccion(parseInt(s.getAttribute('data-sec'), 10));
      });
    }

    /* Avance automático: cada 10 s pasa a la siguiente obra. Espera si hay una ficha
       abierta o si el lector está hablando, y se detiene al llegar a la última. */
    var autoOn = false, AUTO_MS = 10000;
    try { var msG = parseInt(localStorage.getItem('focine-guiado-ms'), 10); if (msG >= 5000 && msG <= 40000) AUTO_MS = msG; } catch (e) {}
    function segundosAuto() { return Math.round(AUTO_MS * factorTiempo() / 1000); }
    /* Avisa a Mar (y a quien escuche) que el recorrido cambió: para sus botones rápidos */
    function avisarCambio() { try { document.dispatchEvent(new CustomEvent('focine-recorrido', { detail: { activo: activo, paso: indice + 1, total: lista.length, auto: autoOn } })); } catch (e) {} }
    /* Recuerda la última parada (solo del recorrido normal, no de las rutas) para retomarla después */
    function clavePos() { return 'focine-guiado-pos-sala-' + (Museo.sala ? Museo.sala.id : 0); }
    function guardarPos() { if (ruta) return; try { localStorage.setItem(clavePos(), String(indice)); } catch (e) {} }
    function posGuardada() { try { var n = parseInt(localStorage.getItem(clavePos()), 10); return isFinite(n) && n > 0 ? n : 0; } catch (e) { return 0; } }
    function programarAuto() {
      clearTimeout(auto);
      var b = barra && barra.querySelector('[data-g="auto"]');
      if (b) b.classList.remove('is-contando');
      if (!autoOn || !activo) return;
      if (b) { void b.offsetWidth; b.classList.add('is-contando'); }
      auto = setTimeout(function tic() {
        if (!autoOn || !activo) return;
        if (Museo.abierto || (S3D.Textos && S3D.Textos.abierto()) || (typeof S3D.Voz !== 'undefined' && S3D.Voz.leyendo())) { auto = setTimeout(tic, 2000); return; }
        if (indice >= lista.length - 1) { ponerAuto(false); if (ruta) mostrarAviso('Terminaste «' + ruta.nombre + '». Puedes elegir otra ruta en el menú o seguir explorando.', 6500, { titulo: '¡Ruta completa!', icono: 'estrella' }); else mostrarAviso('Gracias por acompañarnos. Puedes seguir explorando la sala a tu ritmo.', 6500, { titulo: '¡Recorrido completo!', icono: 'estrella' }); return; }
        ir(indice + 1);
      }, AUTO_MS * factorTiempo());
    }
    function ponerAuto(si, avisar) {
      autoOn = !!si;
      var b = barra && barra.querySelector('[data-g="auto"]');
      if (b) { b.setAttribute('aria-pressed', autoOn ? 'true' : 'false'); b.classList.toggle('is-activa', autoOn); }
      if (autoOn) programarAuto(); else { clearTimeout(auto); if (b) b.classList.remove('is-contando'); }
      if (avisar) {
        mostrarAviso(autoOn ? 'Avance automático activado: cada ' + segundosAuto() + ' segundos pasamos a la siguiente obra' : 'Avance automático en pausa. Tú decides cuándo seguir', 3600, { icono: 'auto' });
        if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) S3D.Voz.anunciar(autoOn ? 'Avance automático activado. Cada ' + segundosAuto() + ' segundos pasará a la siguiente obra.' : 'Avance automático en pausa.');
      }
      avisarCambio();
    }

    function abrirActual() {
      if (Museo.abierto) return;
      var el = lista[indice];
      if (el && el.__esCarta && S3D.Cartas) { S3D.Cartas.leer(el.__tipo); return; }   /* la introducción de la sección: su carta */
      if (el && el.__obra) abrirModal(el.__obra.item);
    }

    function lugarLibre(o, n, distancia) {
      var H = S3D.Huellas, R = H && H.rejilla && H.rejilla(); if (!R || !R.rej) return null;
      var rj = R.rej, w = new THREE.Vector3(); o.getWorldPosition(w);
      var off = o.position.x - w.x, offz = o.position.z - w.z;                 /* por si el contenedor está desplazado */
      var j = document.getElementById('player'), c = j && j.getAttribute('caminante'), rad = Math.max(0.35, Math.min(0.6, ((c && +c.radio) || 0.6) * 0.75));
      var rx = n.z, rz = -n.x, fact = [1, 0.85, 1.15, 0.7, 1.3, 0.55], lado = [0, 0.8, -0.8, 1.6, -1.6];
      function libre(x, z, r) { var i = R.idx(x, z); return i >= 0 && !rj.lleno[i] && rj.dm[i] >= r; }
      for (var a = 0; a < lado.length; a++) for (var b = 0; b < fact.length; b++) {
        var d = distancia * fact[b], x = w.x + n.x * d + rx * lado[a], z = w.z + n.z * d + rz * lado[a];
        if (!libre(x, z, rad)) continue;
        var L = Math.hypot(x - w.x, z - w.z), pasos = Math.ceil(L / (R.G * 0.5)), ok = true;
        for (var k = 1; k < pasos && ok; k++) { var f = k / pasos; if (f * L < 1.6) continue;   /* lo que está pegado a la obra (su marco, la vitrina que la guarda) no cuenta */ if (!libre(w.x + (x - w.x) * f, w.z + (z - w.z) * f, 0.01)) ok = false; }
        if (ok) return { x: x + off, z: z + offz, ox: o.position.x, oz: o.position.z, d: L };
      }
      return null;
    }
    function colocar(el) {
      var escena = Museo.escena || document.querySelector('a-scene');
      var jugador = document.getElementById('player');
      var cam = escena && escena.camera && escena.camera.el;
      if (!jugador || !el) return;
      var o = el.object3D;
      var n = new THREE.Vector3(0, 0, 1).applyQuaternion(o.quaternion);
      n.y = 0; if (n.lengthSq() < 1e-6) n.set(0, 0, 1); n.normalize();

      var caja = el.__obra && el.__obra.caja;
      var alto = caja ? caja.h : CONFIG.altoMax + 0.8;
      var distancia = Math.max(3.4, alto * 1.35 + 1.2);
      distancia = Math.min(distancia, CONFIG.distanciaInteraccion - 0.4);

      /* dic. 2026: NUNCA DENTRO NI DETRÁS DE UNA VITRINA. El lugar frente a la obra se revisa en el plano de caminar:
         que quepa una persona y que entre ella y la obra no haya nada (vitrina, mampara, maqueta). Si estorba algo,
         se prueba un poco más cerca, más lejos o a un lado. */
      var sp = lugarLibre(o, n, distancia);
      jugador.object3D.position.x = sp ? sp.x : o.position.x + n.x * distancia;
      jugador.object3D.position.z = sp ? sp.z : o.position.z + n.z * distancia;
      if (sp) { n.set(sp.ox - sp.x, 0, sp.oz - sp.z).normalize().negate(); distancia = sp.d; }

      var lc = cam && cam.components['look-controls'];
      if (lc && lc.yawObject && lc.pitchObject) {
        v = v || new THREE.Vector3();
        jugador.object3D.getWorldPosition(v);
        var ojos = v.y;
        lc.yawObject.rotation.y = Math.atan2(n.x, n.z);
        lc.pitchObject.rotation.x = Math.max(-0.6, Math.min(0.6, Math.atan2(o.position.y - ojos, distancia)));
      }
    }

    function ir(i) {
      var total = lista.length;
      if (!total) return;
      indice = (i + total) % total;
      clearTimeout(auto);
      guardarPos(); avisarCambio();
      Sonido.barrido();
      var el = lista[indice];
      var nuevaSeccion = ruta ? seccionActual === 0 : bloqueDe(el) !== seccionActual;
      seccionActual = bloqueDe(el);

      // Al entrar a una sección nueva: intertítulo "Sección 2 de 5"
      corte.classList.toggle('con-titulo', nuevaSeccion);
      if (nuevaSeccion) {
        var enSeccion = lista.filter(function (x) { return bloqueDe(x) === seccionActual; });
        var c = { maqueta: 0, personaje: 0, video: 0, cuadro: 0 };
        enSeccion.forEach(function (x) { var t = x.__obra.tipoReal || x.__obra.tipoPunto; c[t] = (c[t] || 0) + 1; });
        var partes = [];
        /* qué hay en la sección, sin cifras de obras */
        if (c.maqueta) partes.push(c.maqueta === 1 ? 'maqueta' : 'maquetas');
        if (c.personaje) partes.push(c.personaje === 1 ? 'semblanza' : 'semblanzas');
        if (c.video) partes.push(c.video === 1 ? 'video' : 'videos');
        if (c.cuadro) partes.push(c.cuadro === 1 ? 'fotografía' : 'fotografías');
        corte.querySelector('.mm-corte__eyebrow').textContent = 'Sección';
        corte.querySelector('.mm-corte__num').textContent = String(seccionActual).padStart(2, '0');
        corte.querySelector('.mm-corte__detalle').textContent =
          'de ' + String(totalSecciones()).padStart(2, '0') + (partes.length ? '  ·  ' + partes.join(' · ') : '');
        var rangoB = seccionesDeBloque(seccionActual);
        if (rangoB.length > 1) {                       /* un colectivo: "Secciones 08–10" y su nombre */
          corte.querySelector('.mm-corte__eyebrow').textContent = nombreDeBloque(seccionActual) || 'Secciones';
          corte.querySelector('.mm-corte__num').textContent = String(rangoB[0]).padStart(2, '0') + (rangoB[rangoB.length - 1] - rangoB[0] === 1 ? ' y ' : '–') + String(rangoB[rangoB.length - 1]).padStart(2, '0');
          corte.querySelector('.mm-corte__detalle').textContent = 'Secciones de ' + String(totalSecciones()).padStart(2, '0') + (partes.length ? '  ·  ' + partes.join(' · ') : '');
        }
        if (ruta) {
          corte.querySelector('.mm-corte__eyebrow').textContent = 'Ruta · ' + ruta.nombre;
          corte.querySelector('.mm-corte__num').textContent = '01';
          corte.querySelector('.mm-corte__detalle').textContent = 'Empieza la ruta';
        }
        Sonido.acercarse();
      }
      corte.classList.add('is-activo');
      setTimeout(function () {
        colocar(el);
        actualizar();
        corte.classList.remove('is-activo');
        S3D.Avisos.guia(el.__obra.item, barra);
        programarAuto();
      }, nuevaSeccion ? 1500 : 420);
    }

    function actualizar() {
      var el = lista[indice];
      if (!el || !el.__obra) return;
      var item = el.__obra.item, tipo = tipoDeObra(item), sec = bloqueDe(el);
      var enSeccion = lista.filter(function (x) { return bloqueDe(x) === sec; });
      var pos = enSeccion.indexOf(el);
      barra.querySelector('.mm-guia__paso').textContent =
        textoBloque(sec) + ' · ' + nombreTipo(item) +
        ' · ' + (pos + 1);
      barra.querySelector('.mm-guia__titulo').textContent = limpiarTexto(item.titulo) || 'Sin título';
      var contSec = barra.querySelector('.mm-guia__secciones');
      contSec.style.display = ruta ? 'none' : '';
      if (ruta) { barra.querySelector('.mm-guia__paso').textContent = 'Ruta: ' + ruta.nombre + ' · ' + (indice + 1); return; }

      // Segmentos: uno por sección; el actual muestra el avance dentro de ella
      /* un segmento por bloque con obras (un colectivo cuenta como uno; las secciones vacías no salen) */
      var cont = barra.querySelector('.mm-guia__secciones'), bloques = [];
      lista.forEach(function (x) { var bx = bloqueDe(x); if (bloques.indexOf(bx) < 0) bloques.push(bx); });
      bloques.sort(function (a, b) { return a - b; });
      if (cont.children.length !== bloques.length || cont.getAttribute('data-bloques') !== bloques.join(',')) {
        cont.innerHTML = '';
        cont.setAttribute('data-bloques', bloques.join(','));
        bloques.forEach(function (bx) {
          var b = document.createElement('button');
          b.type = 'button'; b.setAttribute('data-sec', bx);
          b.setAttribute('aria-label', 'Ir a ' + textoBloque(bx).toLowerCase().replace(/^s/, 'la s').replace(/^la secciones/, 'las secciones'));
          b.innerHTML = '<i></i>';
          cont.appendChild(b);
        });
      }
      Array.prototype.forEach.call(cont.children, function (b, k) {
        var s = bloques[k], relleno = s < sec ? 1 : s > sec ? 0 : (pos + 1) / enSeccion.length;
        b.classList.toggle('is-actual', s === sec);
        b.querySelector('i').style.transform = 'scaleX(' + relleno + ')';
      });
    }

    function irASeccion(s) {
      for (var i = 0; i < lista.length; i++) if (bloqueDe(lista[i]) === s) { ir(i); return; }
    }

    function iniciar(i, r) {
      ruta = r && r.els ? r : null;
      ordenar();
      if (!lista.length) return;
      if (i && i.__obra) i = Math.max(0, lista.indexOf(i));          // también se puede empezar en una obra concreta
      seccionActual = 0;
      crearUI();
      activo = true; document.documentElement.classList.toggle('mm-en-guiado', activo); try { document.dispatchEvent(new CustomEvent('focine-sala-modo', { detail: { guiado: activo } })); } catch (e) {}   /* el menú de accesibilidad apaga "Ir de obra en obra" durante el recorrido guiado */
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      document.documentElement.classList.add('mm-guiado');
      barra.classList.add('is-visible');
      ir(i || 0);
      if (ruta && ruta.descripcion) { var r0 = ruta; setTimeout(function () { if (ruta === r0) mostrarAviso(r0.descripcion, 7000, { titulo: r0.nombre, icono: 'pasos' }); }, 1800); }
    }

    function salir() {
      if (!activo) return;
      ponerAuto(false);
      ruta = null;
      activo = false; document.documentElement.classList.toggle('mm-en-guiado', activo); try { document.dispatchEvent(new CustomEvent('focine-sala-modo', { detail: { guiado: activo } })); } catch (e) {}   /* el menú de accesibilidad apaga "Ir de obra en obra" durante el recorrido guiado */
      clearTimeout(auto);
      document.documentElement.classList.remove('mm-guiado');
      if (barra) barra.classList.remove('is-visible');
      Sonido.ui();
      S3D.Avisos.salirGuia();
      avisarCambio();
    }
    function anunciarActual() {
      var el = lista[indice];
      if (activo && el && el.__obra && !Museo.abierto) S3D.Avisos.guia(el.__obra.item, barra);
    }

    // Teclas del recorrido (sin chocar con WASD ni con la ficha)
    window.addEventListener('keydown', function (e) {
      if (!activo || Museo.abierto || Museo.enPortada) return;
      if (e.code === 'KeyN' || e.code === 'PageDown') { ir(indice + 1); }
      else if (e.code === 'KeyB' || e.code === 'PageUp') { ir(indice - 1); }
      else if ((e.code === 'Enter' || e.code === 'Space') && !Museo.hover) { e.preventDefault(); abrirActual(); }
    });

    /* Continúa donde te quedaste: empieza en la siguiente obra que aún no conoces (o desde el principio) */
    function continuar() { iniciar(typeof pendienteCercana === 'function' ? pendienteCercana() : 0); }

    /* ---- Para que Mar controle el recorrido con la voz o por escrito ---- */
    /* Recorrido corto: una obra clave por sección (la primera que no sea la carta de introducción) */
    function corto() {
      ruta = null; ordenar();
      var vistos = {}, els = [];
      lista.forEach(function (el) { var b = bloqueDe(el); if (vistos[b] || el.__esCarta) return; vistos[b] = true; els.push(el); });
      if (els.length < 2) { iniciar(0); return lista.length; }
      iniciar(0, { nombre: 'Recorrido corto', descripcion: 'Una obra clave de cada sección, para conocer la sala en pocos minutos.', els: els });
      return els.length;
    }
    /* Ruta por tema: solo las obras cuyo texto cumple la condición (fn recibe el item de data.js) */
    function porTema(nombre, fn) {
      ruta = null; ordenar();
      var els = lista.filter(function (el) { try { return !!fn(el.__obra.item); } catch (e) { return false; } });
      if (els.length < 2) return els.length;
      iniciar(0, { nombre: nombre, descripcion: 'Te llevo solo por las obras de este tema.', els: els });
      return els.length;
    }
    function siguienteSeccion() {
      if (!activo || !lista.length) return false;
      var b = bloqueDe(lista[indice]);
      for (var i = indice + 1; i < lista.length; i++) if (bloqueDe(lista[i]) !== b) { ir(i); return true; }
      return false;
    }
    function estado() {
      var el = lista[indice];
      if (!activo || !el || !el.__obra) return null;
      var sec = bloqueDe(el), enSec = lista.filter(function (x) { return bloqueDe(x) === sec; });
      return { paso: indice + 1, total: lista.length, titulo: limpiarTexto(el.__obra.item.titulo || el.__obra.item.nombre) || 'Sin título', item: el.__obra.item,
        seccion: ruta ? '' : textoBloque(sec), posSec: enSec.indexOf(el) + 1, totalSec: enSec.length,
        ruta: ruta ? ruta.nombre : '', auto: autoOn, segundos: segundosAuto() };
    }
    function velocidad(ms) {
      if (ms == null) return AUTO_MS;
      AUTO_MS = Math.max(5000, Math.min(40000, Math.round(ms)));
      try { localStorage.setItem('focine-guiado-ms', String(AUTO_MS)); } catch (e) {}
      if (autoOn) programarAuto();
      return AUTO_MS;
    }
    /* Retoma en la última parada guardada (o donde toca, si no hay) */
    function retomar() { var n = posGuardada(); if (n) iniciar(n); else continuar(); }

    return { siguiente: function () { ir(indice + 1); }, ruta: function () { return ruta; }, iniciar: iniciar, continuar: continuar, salir: salir, activo: function () { return activo; }, abrir: abrirActual, anunciar: anunciarActual, colocar: colocar,
      anterior: function () { ir(indice - 1); }, repetir: function () { ir(indice); },
      auto: function (si, avisar) { if (activo) ponerAuto(si, avisar !== false); }, autoActivo: function () { return autoOn; },
      siguienteSeccion: siguienteSeccion, corto: corto, porTema: porTema, estado: estado, velocidad: velocidad,
      retomar: retomar, posGuardada: posGuardada };
  })(); S3D.Recorrido = Recorrido;

  S3D.temporizadorAviso = null;
  /* ----------------------------------------------------------------------
     AVISOS: tarjeta con icono, título opcional, texto y una línea que marca
     cuánto tiempo queda. No detiene nada ni hay que cerrarla.
       mostrarAviso('Texto')                               → aviso corto
       mostrarAviso('Texto', 6500, { titulo, icono })      → con título
     Iconos: info, pasos, mira, ok, corazon, candado, persona, estrella, auto
     ---------------------------------------------------------------------- */
  var ICONOS_AVISO = {
    flor: '<circle cx="12" cy="12" r="3" fill="currentColor"/><g fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="5.5" r="2.8"/><circle cx="12" cy="18.5" r="2.8"/><circle cx="5.5" cy="12" r="2.8"/><circle cx="18.5" cy="12" r="2.8"/><circle cx="7.4" cy="7.4" r="2.4"/><circle cx="16.6" cy="16.6" r="2.4"/><circle cx="16.6" cy="7.4" r="2.4"/><circle cx="7.4" cy="16.6" r="2.4"/></g>',
    campana: '<path d="M12 3c.8 0 1.4.6 1.4 1.4v.5a6 6 0 014.6 5.8V15l2 3H4l2-3v-4.3a6 6 0 014.6-5.8v-.5C10.6 3.6 11.2 3 12 3z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="20.3" r="1.8" fill="currentColor"/>',
    brujula: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.6 8.4l-2.3 4.9-4.9 2.3 2.3-4.9z" fill="currentColor"/>',
    huellas: '<ellipse cx="8" cy="7.5" rx="2.6" ry="4" fill="currentColor"/><ellipse cx="8" cy="14" rx="1.9" ry="2.2" fill="currentColor"/><ellipse cx="16" cy="10.5" rx="2.6" ry="4" fill="currentColor"/><ellipse cx="16" cy="17" rx="1.9" ry="2.2" fill="currentColor"/>',
    info: '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 11v6M12 7.5v.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
    pasos: '<path d="M12 21V5M5.5 11.5L12 5l6.5 6.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
    mira: '<circle cx="12" cy="12" r="7" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
    ok: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
    corazon: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z" fill="currentColor"/>',
    candado: '<rect x="5" y="10.5" width="14" height="10" rx="2.2" fill="currentColor"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/>',
    persona: '<circle cx="12" cy="8" r="4" fill="currentColor"/><path d="M4.5 20.5c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z" fill="currentColor"/>',
    estrella: '<path d="M12 3l2.7 5.6 6.1.8-4.5 4.2 1.2 6-5.5-3-5.5 3 1.2-6L3.2 9.4l6.1-.8z" fill="currentColor"/>',
    auto: '<path d="M6 5v14l9-7zM17 5h2.5v14H17z" fill="currentColor"/>'
  }; S3D.ICONOS_AVISO = ICONOS_AVISO;
  var ETIQUETAS_AVISO = {
    brujula: 'Orientación', huellas: 'Tu ruta', info: 'Aviso', pasos: 'Camino', mira: 'Obra cercana', ok: 'Listo',
    corazon: 'Favoritas', candado: 'Aún no', persona: 'Personaje', estrella: 'Logro', auto: 'Recorrido', flor: 'Calendario del valle', campana: 'Calendario del valle'
  }; S3D.ETIQUETAS_AVISO = ETIQUETAS_AVISO;
  function pintarAviso(caja, texto, op, ms) {
    op = op || {};
    caja.textContent = '';
    var ico = document.createElement('span');
    ico.className = 'mm-aviso__ico'; ico.setAttribute('aria-hidden', 'true');
    ico.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18">' + (ICONOS_AVISO[op.icono] || ICONOS_AVISO.info) + '</svg>';
    var txt = document.createElement('span'); txt.className = 'mm-aviso__txt';
    /* etiqueta chiquita arriba, como el "SECCIÓN N · COMPLETA" de la tarjeta de sección completa */
    var eti = document.createElement('small'); eti.className = 'mm-aviso__eti';
    eti.textContent = op.etiqueta || ETIQUETAS_AVISO[op.icono] || 'Aviso';
    txt.appendChild(eti);
    if (op.titulo) { var b = document.createElement('b'); b.textContent = op.titulo; txt.appendChild(b); }
    var cuerpo = document.createElement('span'); cuerpo.textContent = texto; txt.appendChild(cuerpo);
    var tiempo = document.createElement('i'); tiempo.className = 'mm-aviso__tiempo'; tiempo.setAttribute('aria-hidden', 'true');
    tiempo.style.animationDuration = ms + 'ms';
    caja.appendChild(ico); caja.appendChild(txt); caja.appendChild(tiempo);
    caja.classList.toggle('con-titulo', !!op.titulo);
    caja.setAttribute('data-icono', op.icono || 'info');
  }
  function factorTiempo() { return [1, 2, 4][S3D.A11Y && S3D.A11Y.tiempo != null ? +S3D.A11Y.tiempo : 0] || 1; }
});