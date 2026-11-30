/* interfaz/dinamica.js
   DINÁMICA: movimiento de la interfaz que responde a lo que hace la persona.
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 14389–14401 y 14442–14791).
   Comparte con otros archivos: pocoMovimiento, Dinamica.
   Usa de otros archivos: plantilla, actividad, limpiarTexto, esPersonaje, nombreEvento, elDeItem, posJugador, CONFIG, DEPURAR, ESTA_TACTIL, Museo, Sonido, Recorrido, Notif, Vida, Progreso, Indice, Barra, Menu.
   Se leen siempre al día desde S3D: A11Y, DOM, Voz.
*/
SalaPartes.parte('interfaz/dinamica', function* (S3D) {
  'use strict';
  S3D.pocoMovimiento = pocoMovimiento;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto,
      esPersonaje = S3D.esPersonaje, nombreEvento = S3D.nombreEvento, elDeItem = S3D.elDeItem,
      posJugador = S3D.posJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo,
      Sonido = S3D.Sonido, Recorrido = S3D.Recorrido, Notif = S3D.Notif, Vida = S3D.Vida,
      Progreso = S3D.Progreso, Indice = S3D.Indice, Barra = S3D.Barra, Menu = S3D.Menu;

  /* ======================================================================
     DINÁMICA: movimiento de la interfaz que responde a lo que hace la persona.
     Todo se hace con opacidad y transformaciones (lo más barato para el
     teléfono) y con revisiones espaciadas, nunca en cada cuadro del 3D.
       · La barra y el mapa se atenúan mientras caminas y vuelven al parar.
       · La ficha nace desde la obra que abriste y regresa a ella al cerrar.
       · Acercamiento suave de cámara al entrar a la sala.
       · Al cerrar la ficha de una obra nueva, su marca en la barra "salta".
       · Rótulo pasajero al pasar de una sección (personaje) a otra.
       · Onda al tocar un botón y vibración corta en teléfono.
     Se apaga sola si el equipo pide "reducir movimiento" y con la línea de
     "Animaciones" del menú de accesibilidad (niveles Pocas y Nada).
     ====================================================================== */

  /* ¿El visitante pidió pocas o ninguna animación en el menú de accesibilidad? */
  function pocoMovimiento() {
    var n = document.documentElement.getAttribute('data-animaciones');
    return n === 'pocas' || n === 'nada';
  }

  var Dinamica = (function () {
    var CLAVE = 'focine-museo-animaciones';
    var html = document.documentElement;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var activo = !reduce, listo = false;
    try { var g = localStorage.getItem(CLAVE); if (g === 'on') activo = true; else if (g === 'off') activo = false; } catch (e) {}

    var pendientes = [];              // obras vistas por primera vez mientras la ficha estaba abierta
    var rotulo = null, rotuloT = 0, seccionAct = null, nSecciones = -1, nObras = -1;
    var onda = null, ultX = null, ultZ = null, quieto = 0, andando = false;

    function vibrar(p) {
      if (!activo || !ESTA_TACTIL || !navigator.vibrate) return;
      try { navigator.vibrate(p); } catch (e) {}
    }

    function estilos() { /* sus estilos están en assets/css/sala-3d.css */ }

    /* ---------- 1. Se aparta al caminar ---------- */
    function revisarPaso() {
      var p = posJugador();
      if (!p) return;
      var movio = ultX !== null && (Math.abs(p.x - ultX) + Math.abs(p.z - ultZ)) > 0.05;
      ultX = p.x; ultZ = p.z;
      if (Museo.abierto || Museo.enPortada) movio = false;
      if (movio) quieto = 0; else quieto++;
      var ahora = movio || (andando && quieto < 4);          // vuelve ~0.7 s después de detenerse
      if (ahora !== andando) { andando = ahora; html.classList.toggle('mm-andando', andando); }
    }

    /* ---------- 2. La ficha nace de la obra ---------- */
    function abreFicha(item) {
      if (!S3D.DOM || !S3D.DOM.card) return;
      S3D.DOM.overlay.classList.remove('is-cerrando');
      vibrar(12);
      if (!activo) { S3D.DOM.card.style.transformOrigin = ''; return; }
      var sx = window.innerWidth / 2, sy = window.innerHeight / 2;
      try {
        var el = elDeItem(item), esc = Museo.escena || document.querySelector('a-scene'), cam = esc && esc.camera;
        if (el && cam) {
          var v = new THREE.Vector3();
          el.object3D.getWorldPosition(v);
          v.project(cam);
          if (v.z < 1 && Math.abs(v.x) <= 1.05 && Math.abs(v.y) <= 1.05) {
            sx = (v.x + 1) / 2 * window.innerWidth; sy = (1 - v.y) / 2 * window.innerHeight;
          }
        }
      } catch (e) {}
      var r = S3D.DOM.card.getBoundingClientRect();
      /* el punto de origen nunca queda fuera de la tarjeta (en teléfono la ficha ocupa toda la pantalla) */
      if (r.width) S3D.DOM.card.style.transformOrigin = Math.round(Math.max(0, Math.min(r.width, sx - r.left))) + 'px ' + Math.round(Math.max(0, Math.min(r.height, sy - r.top))) + 'px';
    }
    function cierraFicha() {
      if (S3D.DOM && S3D.DOM.overlay && activo) {
        S3D.DOM.overlay.classList.add('is-cerrando');
        setTimeout(function () { if (S3D.DOM && S3D.DOM.overlay) S3D.DOM.overlay.classList.remove('is-cerrando'); }, 330);
      }
      /* lo que se vio por primera vez se celebra ahora, que la barra ya está a la vista */
      if (pendientes.length) {
        var lista = pendientes; pendientes = [];
        setTimeout(function () {
          if (Museo.abierto) return;
          Sonido.vista();
          if (!activo) return;
          var cuenta = Barra.pulso(lista);
          if (cuenta) {
            var r = cuenta.getBoundingClientRect();
            if (r.width) {
              var m = document.createElement('span');
              m.className = 'mm-mas1'; m.setAttribute('aria-hidden', 'true');
              m.textContent = '+' + lista.length;
              m.style.left = Math.round(r.left + r.width / 2 - 14) + 'px'; m.style.top = Math.round(r.bottom - 6) + 'px';
              document.body.appendChild(m);
              setTimeout(function () { if (m.parentNode) m.parentNode.removeChild(m); }, 1200);
            }
          }
        }, 380);
      }
    }

    /* ---------- 3. Acercamiento de cámara al entrar ---------- */
    function entrada() {
      if (!activo || S3D.A11Y.ceguera) return;
      var esc = Museo.escena || document.querySelector('a-scene'), cam = esc && esc.camera;
      if (!cam || !cam.isPerspectiveCamera) return;
      var base = cam.fov, extra = ESTA_TACTIL ? 10 : 14, dur = 1300, t0 = 0;
      function paso(t) {
        if (!t0) t0 = t;
        var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3);
        cam.fov = base + extra * (1 - e);
        cam.updateProjectionMatrix();
        actividad(120);
        if (k < 1 && !Museo.abierto) requestAnimationFrame(paso);
        else { cam.fov = base; cam.updateProjectionMatrix(); }
      }
      requestAnimationFrame(paso);
    }

    /* ---------- 4. Rótulo al cambiar de sección ---------- */
    function nombreSeccion(s) {
      var ev = nombreEvento(s);                    /* la sección tiene nombre propio en data.js: manda ese */
      if (ev) return ev;
      for (var i = 0; i < Museo.obras.length; i++) {
        var o = Museo.obras[i].__obra;
        if (o && (o.seccion || 1) === s && (o.tipoPunto === 'personaje' || esPersonaje(o.item))) return limpiarTexto(o.item.nombre || o.item.titulo);
      }
      return nombreEvento(s);                      /* sección sin personaje (p. ej. una celebración) */
    }
    /* Personajes que forman un grupo (campo "grupo" en data.js, el mismo texto en cada integrante):
       devuelve el nombre del grupo y sus integrantes en orden de sección. */
    function grupoDeSeccion(s) {
      var grupo = '', miembros = [];
      Museo.obras.forEach(function (el) {
        var o = el.__obra;
        if (o && (o.seccion || 1) === s && esPersonaje(o.item) && limpiarTexto(o.item.grupo)) grupo = limpiarTexto(o.item.grupo);
      });
      if (!grupo) return null;
      Museo.obras.forEach(function (el) {
        var o = el.__obra;
        if (o && esPersonaje(o.item) && limpiarTexto(o.item.grupo) === grupo) miembros.push({ s: o.seccion || 1, nombre: limpiarTexto(o.item.nombre || o.item.titulo) });
      });
      miembros.sort(function (a, b) { return a.s - b.s; });
      return miembros.length > 1 ? { nombre: grupo, miembros: miembros } : null;
    }
    function mostrarRotulo(s, op) {
      op = op || {};
      if (!rotulo) {
        rotulo = document.createElement('div');
        rotulo.className = 'mm-rotulo';
        rotulo.setAttribute('aria-hidden', 'true');
        rotulo.innerHTML = plantilla('tpl-rotulo');
        document.body.appendChild(rotulo);
      }
      var nombre = nombreSeccion(s), total = 0, vistas = 0, grupo = grupoDeSeccion(s), cajaM = rotulo.querySelector('.mm-rotulo__miembros');
      var secciones = grupo ? grupo.miembros.map(function (m) { return m.s; }) : [s];
      Museo.obras.forEach(function (el) {
        if (el.__obra && secciones.indexOf(el.__obra.seccion || 1) >= 0) { total++; if (Progreso.visto(el.__obra.item)) vistas++; }
      });
      if (DEPURAR) (window.__mmRotulos = window.__mmRotulos || []).push([Math.round(performance.now()), s]);
      rotulo.classList.toggle('es-grupo', !!grupo);
      cajaM.textContent = '';
      if (grupo) {
        var desde = secciones[0], hasta = secciones[secciones.length - 1];
        rotulo.querySelector('small').textContent = (desde === hasta ? 'Sección ' + desde : 'Secciones ' + desde + (hasta - desde === 1 ? ' y ' : ' a ') + hasta) + ' de ' + nSecciones;
        rotulo.querySelector('strong').textContent = grupo.nombre;
        grupo.miembros.forEach(function (m) {
          var b = document.createElement('span');
          b.textContent = m.nombre;
          if (m.s === s) b.className = 'es-aqui';
          cajaM.appendChild(b);
        });
        nombre = grupo.nombre + '. Integrantes: ' + grupo.miembros.map(function (m) { return m.nombre; }).join(', ').replace(/, ([^,]*)$/, ' y $1');
      } else {
        rotulo.querySelector('small').textContent = 'Sección ' + s + ' de ' + nSecciones;
        rotulo.querySelector('strong').textContent = nombre || 'Nueva sección';
      }
      /* claqueta: escena (sección) y década de sus obras */
      var anios = [];
      Museo.obras.forEach(function (el) {
        if (!el.__obra || secciones.indexOf(el.__obra.seccion || 1) < 0) return;
        var m = String(el.__obra.item.anio || el.__obra.item.vida || '').match(/1[89]\d\d|20\d\d/);
        if (m) anios.push(+m[0]);
      });
      rotulo.querySelector('small').setAttribute('data-toma', anios.length ? 'Años ' + Math.floor(Math.min.apply(null, anios) / 10) * 10 : 'Toma 1');
      if (!rotulo.classList.contains('is-visible')) { rotulo.classList.remove('is-clac'); void rotulo.offsetWidth; rotulo.classList.add('is-clac'); }
      rotulo.querySelector('em').textContent = vistas >= total ? 'Ya conoces el 100 % de esta sección' : 'Llevas el ' + (total ? Math.floor(vistas / total * 100) : 0) + ' % de esta sección';
      clearTimeout(rotuloT);
      rotulo.__fijo = !!op.fijo;                     // fijo = se queda mientras estés en el área (grupos)
      /* SIN PARPADEO: durante la entrada (franjas de cine o telón) el letrero NO se asoma por su cuenta; espera su
         turno y sale una sola vez cuando termina la entrada (antes salía, la pausa lo escondía y volvía a salir) */
      var enPausa = !!(Notif.pausado && Notif.pausado());
      if (!enPausa) {
        if (!rotulo.classList.contains('is-visible') && !op.oculto) { void rotulo.offsetWidth; rotulo.classList.add('is-visible'); }
        if (!op.fijo) rotuloT = setTimeout(function () { rotulo.classList.remove('is-visible'); }, 3600);
      }
      if (!op.fijo && !op.oculto) {                  /* el rótulo comparte turno con los demás avisos */
        Notif.pedir({ id: 'rotulo', prio: 5, dur: 3600, caduca: 2500, clave: 'rotulo', yaVisible: !enPausa,
          enEspera: function () { if (rotulo.__fijo) return; clearTimeout(rotuloT); rotulo.classList.remove('is-visible'); },
          mostrar: function () { rotulo.classList.remove('is-clac'); void rotulo.offsetWidth; rotulo.classList.add('is-clac', 'is-visible'); },
          ocultar: function () { if (rotulo.__fijo) return; clearTimeout(rotuloT); rotulo.classList.remove('is-visible'); } });
      } else if (op.fijo) Notif.quitar('rotulo');      /* el rótulo fijo (grupos) no ocupa turno */
      if (op.oculto || op.callado) return;
      if (S3D.A11Y.audio && typeof S3D.Voz !== 'undefined' && !S3D.Voz.leyendo()) {
        var quien = grupo ? grupo.miembros.filter(function (m) { return m.s === s; })[0] : null;
        S3D.Voz.anunciar(op.voz === 'corta' && quien ? quien.nombre + '.' : 'Sección ' + s + (nombre ? ': ' + nombre : '') + '.');
      }
    }
    /* ---------- 4b. El área de cada sección ----------
       Cada sección "ocupa" el espacio frente a TODOS sus puntos del edificio (personaje,
       video y cuadros, aunque alguno esté vacío). Un punto solo cuenta si estás DELANTE de
       él: así, en un muro con obras de una sección por un lado y de otra por detrás, cada
       lado pertenece a su sección. Gana la sección con más peso a tu alrededor, pero solo
       cambia si la nueva le gana claramente a la anterior y te quedas ahí un momento:
       en la orilla entre dos secciones no brinca. */
    var zonas = null, zonasN = -1, candidata = null, candVeces = 0, ultimoRotulo = {};
    var ALCANCE = 11, VENTAJA = 1.5, VECES = 2, ESPERA_MISMA = 15000;
    /* El área de cada sección sale de las obras que de verdad están colgadas (los lugares vacíos del
       edificio ya no cuentan: si una sección solo tiene a su personaje, su área es la de su retrato).
       Los integrantes de un mismo grupo (campo "grupo") forman una sola área. */
    function llaveDe(s) { var g = grupoDeSeccion(s); return g ? 'g:' + g.nombre : String(s); }
    function armarZonas() {
      var lista = [], v = new THREE.Vector3(), mayor = 0;
      Museo.obras.forEach(function (el) {
        if (!el.__obra || !el.object3D) return;
        var s = el.__obra.seccion || 1;
        v.set(0, 0, 1).applyQuaternion(el.object3D.quaternion); v.y = 0;
        var l = v.length() || 1;
        lista.push({ s: s, llave: llaveDe(s), x: el.object3D.position.x, z: el.object3D.position.z, nx: v.x / l, nz: v.z / l, peso: esPersonaje(el.__obra.item) ? 1.6 : 1 });
        if (s > mayor) mayor = s;
      });
      zonas = lista;
      var llaves = {}; lista.forEach(function (p) { llaves[p.llave] = true; });
      nSecciones = Object.keys(llaves).length > 1 ? mayor : 1;
    }
    /* peso de cada sección (o grupo) en el lugar donde estás; "porSeccion" guarda el de cada sección suelta */
    var porSeccion = {};
    function pesos(x, z) {
      var r = {};
      porSeccion = {};
      for (var i = 0; i < zonas.length; i++) {
        var p = zonas[i], dx = x - p.x, dz = z - p.z;
        if (dx * p.nx + dz * p.nz < 0.3) continue;              // estás detrás del muro de esa obra: no cuenta
        var d = Math.sqrt(dx * dx + dz * dz);
        if (d >= ALCANCE) continue;
        var w = (1 - d / ALCANCE) * (1 - d / ALCANCE) * p.peso;
        r[p.llave] = (r[p.llave] || 0) + w;
        porSeccion[p.s] = (porSeccion[p.s] || 0) + w;
      }
      return r;
    }
    var llaveAct = null, fueraVeces = 0, yaEmpezo = false;
    function esGrupo(llave) { return typeof llave === 'string' && llave.indexOf('g:') === 0; }
    function bloqueado() {
      return Museo.abierto || Museo.enPortada || Recorrido.activo() || Indice.abierto() || Menu.abierto() ||
        (typeof Vida !== 'undefined' && Vida.boletoAbierto && Vida.boletoAbierto());
    }
    /* dentro de un grupo: el integrante que tienes más cerca (sin brincar entre dos en la orilla) */
    function integranteCercano(llave, actual) {
      var sec = null, sw = -1;
      zonas.forEach(function (z) { if (z.llave === llave && (porSeccion[z.s] || 0) > sw) { sw = porSeccion[z.s] || 0; sec = z.s; } });
      if (actual != null && sec !== actual && (porSeccion[actual] || 0) * 1.3 >= sw) return actual;
      return sec;
    }
    function revisarSeccion() {
      var obras = Museo.obras;
      if (!obras.length) return;
      if (!zonas || zonasN !== obras.length) { armarZonas(); zonasN = obras.length; }
      if (nSecciones < 2) return;
      var p = posJugador();
      if (!p) return;
      var w = pesos(p.x, p.z), mejor = null, mejorW = 0, actualW = llaveAct !== null ? (w[llaveAct] || 0) : 0;
      for (var k in w) if (w[k] > mejorW) { mejorW = w[k]; mejor = k; }
      if (DEPURAR) window.__mmSeccion = { actual: llaveAct, seccion: seccionAct, x: +p.x.toFixed(1), z: +p.z.toFixed(1), pesos: w };
      var fijoGrupo = CONFIG.grupoSiempreVisible !== false;

      /* letrero de un grupo: visible mientras estés en su área; se esconde si abres una ficha, el menú, etc. */
      if (rotulo && rotulo.__fijo) {
        var ver = esGrupo(llaveAct) && !bloqueado();
        if (ver && !rotulo.classList.contains('is-visible')) mostrarRotulo(seccionAct, { fijo: true, callado: true });   // vuelve con el avance al día
        else if (!ver && rotulo.classList.contains('is-visible')) rotulo.classList.remove('is-visible');
      }
      /* saliste del área del grupo: el letrero se va, y volverá en cuanto te acerques otra vez */
      if (esGrupo(llaveAct) && actualW < 0.08) {
        if (++fueraVeces >= 2) {
          llaveAct = null; seccionAct = null; fueraVeces = 0;
          if (rotulo && rotulo.__fijo) { rotulo.__fijo = false; rotulo.classList.remove('is-visible'); }
        }
      } else fueraVeces = 0;
      /* pasaste de un integrante a otro: se resalta el nuevo */
      if (esGrupo(llaveAct) && mejor === llaveAct) {
        var otro = integranteCercano(llaveAct, seccionAct);
        if (otro !== null && otro !== seccionAct) {
          seccionAct = otro;
          /* fijo: se actualiza siempre; normal: solo si el letrero sigue a la vista (no vuelve a salir) */
          if (fijoGrupo || (rotulo && rotulo.classList.contains('is-visible'))) mostrarRotulo(otro, { fijo: fijoGrupo, voz: 'corta', oculto: bloqueado(), callado: !fijoGrupo });
        }
      }

      /* se cambia solo si la otra sección pesa claramente más que la que venías viendo */
      var cambia = mejor !== null && mejor !== llaveAct && mejorW >= 0.25 && mejorW > actualW * VENTAJA;
      if (!cambia) { candidata = null; candVeces = 0; return; }
      if (mejor !== candidata) { candidata = mejor; candVeces = 1; }
      else candVeces++;
      if (candVeces < VECES) return;                 // hay que quedarse un momento (no basta con pasar rozando)
      candidata = null; candVeces = 0;
      var primera = !yaEmpezo;
      yaEmpezo = true;
      llaveAct = mejor;
      var sec = integranteCercano(mejor, null);
      seccionAct = sec;
      if (esGrupo(mejor)) {                          // un grupo SIEMPRE se anuncia al acercarte a cualquiera de sus integrantes
        mostrarRotulo(sec, { fijo: fijoGrupo, oculto: bloqueado() });
        return;
      }
      if (rotulo && rotulo.__fijo) { rotulo.__fijo = false; rotulo.classList.remove('is-visible'); }
      if (primera || bloqueado()) return;
      var ahora = performance.now();
      if (ahora - (ultimoRotulo[mejor] || -1e9) < ESPERA_MISMA) return;      // la misma sección no se repite enseguida
      ultimoRotulo[mejor] = ahora;
      mostrarRotulo(sec);
    }

    /* ---------- 5. Onda al tocar un botón ---------- */
    function alTocar(e) {
      if (!activo || !e.target || !e.target.closest) return;
      var b = e.target.closest('button, a[href], [role="switch"]');
      if (!b || b.disabled || b.closest('.a-canvas')) return;
      if (!onda) { onda = document.createElement('i'); onda.className = 'mm-toque'; onda.setAttribute('aria-hidden', 'true'); document.body.appendChild(onda); }
      onda.style.setProperty('--x', Math.round(e.clientX) + 'px');
      onda.style.setProperty('--y', Math.round(e.clientY) + 'px');
      onda.classList.remove('is-activa'); void onda.offsetWidth; onda.classList.add('is-activa');
    }

    return {
      iniciar: function () {
        if (listo) return;
        listo = true;
        estilos();
        /* El nivel del menú de accesibilidad manda: con Máximas o Medias hay efectos; con Pocas o Nada, no */
        var segunNivel = function (n) {
          activo = n === 'max' || n === 'media';
          html.classList.toggle('mm-dinamica', activo);
          if (!activo) { html.classList.remove('mm-andando'); andando = false; }
        };
        document.addEventListener('focine-animaciones', function (e) { if (e.detail) segunNivel(e.detail.nivel); });
        if (window.FocineAnimaciones) segunNivel(window.FocineAnimaciones.nivel());
        html.classList.toggle('mm-dinamica', activo);
        setInterval(revisarPaso, 180);
        /* con el ratón: mientras caminas, si lo llevas arriba la barra de la sala se asoma */
        var asomada = false;
        var barraT = -1e9, barraBajo = 0;
        document.addEventListener('mousemove', function (e) {
          if (ESTA_TACTIL || document.pointerLockElement) { if (asomada) { asomada = false; html.classList.remove('mm-barra-asomada'); } return; }
          /* la altura de la barra se mide como mucho una vez por segundo (medirla en cada movimiento obligaba a recalcular la página) */
          var tN = performance.now();
          if (tN - barraT > 1000) { var b = document.querySelector('.mm-barra'); if (!b) return; barraT = tN; barraBajo = b.offsetTop + b.offsetHeight; }
          var si = e.clientY < barraBajo + (asomada ? 40 : 16);
          if (si !== asomada) { asomada = si; html.classList.toggle('mm-barra-asomada', si); }
        }, { passive: true });
        setInterval(revisarSeccion, 450);
        document.addEventListener('pointerdown', alTocar, { passive: true, capture: true });
      },
      activo: function () { return activo; },
      poner: function (si) {
        /* el interruptor del Menú de la sala mueve la misma línea del menú de accesibilidad */
        if (window.FocineAnimaciones) { window.FocineAnimaciones.poner(si ? 'max' : 'nada'); return; }
        activo = !!si;
        html.classList.toggle('mm-dinamica', activo);
        if (!activo) { html.classList.remove('mm-andando'); andando = false; }
        try { localStorage.setItem(CLAVE, activo ? 'on' : 'off'); } catch (e) {}
      },
      vista: function (item) { pendientes.push(item); },
      abreFicha: abreFicha,
      cierraFicha: cierraFicha,
      entrada: entrada,
      favorita: function (si) { if (si) Sonido.favorita(); else Sonido.ui(); vibrar(si ? 18 : 8); },
      completa: function () { vibrar([20, 70, 20]); }
    };
  })(); S3D.Dinamica = Dinamica;
});
