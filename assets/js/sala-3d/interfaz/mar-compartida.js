/* ======================================================================
   interfaz/mar-compartida.js
   VISITA COMPARTIDA (noviembre 2026) · se carga sola desde mar-plus.js
   ----------------------------------------------------------------------
   4. VISITA EN GRUPO   Una maestra o guía dice «crea una visita en grupo» y
                        comparte el código o el enlace. Todos los celulares la
                        siguen: si camina, abre una obra o avanza en el recorrido
                        guiado, el grupo va con ella. «Trivia para el grupo» lanza
                        preguntas a todos con resultados y ranking en vivo.
   5. A DISTANCIA       La misma conexión sirve para acompañar a alguien en casa
                        (por ejemplo, una abuelita): «mira esto» le muestra la
                        obra, «dile …» le manda un mensaje y cualquiera de los dos
                        puede decir «deja de seguir» para explorar por su cuenta.

   Cómo se conecta: PeerJS (WebRTC). Los dispositivos se hablan directo entre sí;
   el servidor público de PeerJS solo los presenta. No se envía audio ni video:
   solo la posición en la sala, la obra abierta, el nombre y los mensajes.
   Pruebas sin internet: agrega &visita-local a la dirección (usa BroadcastChannel
   entre pestañas del mismo navegador).
   ====================================================================== */
(function () {
  'use strict';
  var MP = window.MarPlus;
  if (!MP || !MP.regla || window.MarCompartida) return;
  var M = MP.M, X = MP.X, S3D = MP.S3D || {}, SITIO = MP.SITIO, u = MP.u, esc = M.esc, regla = MP.regla, Aviso = u.Aviso;
  var PEERJS = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  var PREF = 'focine-mdma-';
  var LOCAL = /[?&]visita-local\b/.test(location.search);

  MP.vocabulario('visita grupo grupal compartida distancia unirme unirse codigo invita invitar guia seguir siguiendo explorar mira miren dile diles avisales quienes conectados terminar');

  /* ====================================================================
     TRANSPORTE (PeerJS en internet · BroadcastChannel para pruebas)
     ==================================================================== */
  function cargarPeer(cb) {
    if (window.Peer) return cb(null);
    var listo = false, fin = function (e) { if (listo) return; listo = true; cb(e); };
    var sc = document.createElement('script'); sc.src = PEERJS; sc.async = true;
    sc.onload = function () { fin(window.Peer ? null : 'red'); }; sc.onerror = function () { fin('red'); };
    document.head.appendChild(sc); setTimeout(function () { fin(window.Peer ? null : 'red'); }, 12000);
  }
  function envolver(c) {
    var h = { datos: [], cierre: [] }, cerrado = false;
    var cerrar = function () { if (cerrado) return; cerrado = true; h.cierre.forEach(function (f) { f(); }); };
    c.on('data', function (d) { h.datos.forEach(function (f) { f(d); }); });
    c.on('close', cerrar); c.on('error', cerrar);
    return { enviar: function (d) { try { if (c.open) c.send(d); } catch (e) {} }, alDato: function (f) { h.datos.push(f); }, alCerrar: function (f) { h.cierre.push(f); }, cerrar: function () { try { c.close(); } catch (e) {} } };
  }
  function TPeer() {
    var peer = null;
    return {
      host: function (codigo, alConectar, alError, alListo) {
        cargarPeer(function (err) {
          if (err) return alError('red');
          peer = new window.Peer(PREF + codigo);
          peer.on('open', function () { alListo(); });
          peer.on('connection', function (c) { c.on('open', function () { alConectar(envolver(c)); }); });
          peer.on('error', function (e) { alError((e && e.type) || 'error'); });
        });
      },
      unirse: function (codigo, alAbrir, alError) {
        cargarPeer(function (err) {
          if (err) return alError('red');
          peer = new window.Peer();
          peer.on('open', function () { var c = peer.connect(PREF + codigo, { reliable: true }); c.on('open', function () { alAbrir(envolver(c)); }); });
          peer.on('error', function (e) { alError((e && e.type) || 'error'); });
        });
      },
      cerrar: function () { try { if (peer) peer.destroy(); } catch (e) {} peer = null; }
    };
  }
  function conexionLocal(bc, yo, otro) {
    var h = { datos: [], cierre: [] };
    return { enviar: function (d) { bc.postMessage({ para: otro, de: yo, tipo: 'dato', d: d }); }, alDato: function (f) { h.datos.push(f); }, alCerrar: function (f) { h.cierre.push(f); },
      cerrar: function () { try { bc.postMessage({ para: otro, de: yo, tipo: 'cerrar' }); } catch (e) {} },
      _dato: function (d) { h.datos.forEach(function (f) { f(d); }); }, _cerrar: function () { h.cierre.forEach(function (f) { f(); }); } };
  }
  function TLocal() {
    var bc = null, yo = 'inv-' + Math.random().toString(36).slice(2, 8);
    return {
      host: function (codigo, alConectar, alError, alListo) {
        bc = new BroadcastChannel('focine-visita-' + codigo); var conns = {};
        bc.onmessage = function (e) {
          var m = e.data; if (!m || m.para !== 'host') return;
          if (m.tipo === 'abrir') { var c = conexionLocal(bc, 'host', m.de); conns[m.de] = c; bc.postMessage({ para: m.de, de: 'host', tipo: 'ok' }); alConectar(c); }
          else if (m.tipo === 'dato' && conns[m.de]) conns[m.de]._dato(m.d);
          else if (m.tipo === 'cerrar' && conns[m.de]) { conns[m.de]._cerrar(); delete conns[m.de]; }
        };
        setTimeout(alListo, 60);
      },
      unirse: function (codigo, alAbrir, alError) {
        bc = new BroadcastChannel('focine-visita-' + codigo); var c = conexionLocal(bc, yo, 'host'), abierto = false;
        bc.onmessage = function (e) {
          var m = e.data; if (!m || m.para !== yo) return;
          if (m.tipo === 'ok') { abierto = true; alAbrir(c); } else if (m.tipo === 'dato') c._dato(m.d); else if (m.tipo === 'cerrar') c._cerrar();
        };
        bc.postMessage({ para: 'host', de: yo, tipo: 'abrir' });
        setTimeout(function () { if (!abierto) alError('peer-unavailable'); }, 3000);
      },
      cerrar: function () { try { if (bc) bc.close(); } catch (e) {} bc = null; }
    };
  }

  /* ====================================================================
     ESTADO
     ==================================================================== */
  var V = { rol: null, codigo: '', t: null, conns: [], conn: null, miembros: [], siguiendo: true, objetivo: null, guia: '', fichaUlt: -2, poseUlt: '', timer: null, trivia: null, chip: null, sigId: 1 };
  var LETRAS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  function nuevoCodigo() { var c = ''; for (var i = 0; i < 5; i++) c += LETRAS[Math.floor(Math.random() * LETRAS.length)]; return c; }
  function miNombre() { return u.ls('mar-nombre') || (V.rol === 'guia' ? 'Guía' : 'Visitante'); }
  function salaId() { var m = u.Mu(); return m.sala ? m.sala.id : 0; }
  function enlace() {
    return location.origin + location.pathname.replace(/[^/]*$/, '') + 'sala-3d.html?sala=' + salaId() + '&unirse=' + V.codigo + (LOCAL ? '&visita-local' : '');
  }
  function enviarTodos(d, excepto) { V.conns.forEach(function (c) { if (c !== excepto) c.enviar(d); }); }
  function listaMiembros() { return [miNombre() + ' (guía)'].concat(V.conns.map(function (c) { return c.nombre || 'Visitante'; })); }
  function avisar(html, botones, ms) {
    if (!Aviso.mostrar(html, botones, ms || 9000)) M.mostrar({ r: html, noGuardar: true });
    if (M.leerAuto()) M.hablar(u.plano(html));
  }
  function errorTxt(e) {
    if (e === 'peer-unavailable') return 'No encontré una visita con ese código. Revisa que esté bien escrito y que la otra persona siga conectada.';
    if (e === 'browser-incompatible') return 'Este navegador no permite visitas compartidas. Prueba con Chrome, Edge, Firefox o Safari actualizados.';
    return 'No pude conectar con el servicio de visitas compartidas. Revisa tu conexión a internet e inténtalo de nuevo.';
  }

  /* ---- posición de la persona en la sala ---- */
  function lc() { var e = u.Mu().escena || document.querySelector('a-scene'), cam = e && e.camera && e.camera.el; return cam && cam.components ? cam.components['look-controls'] : null; }
  function jugador() { return document.getElementById('player'); }
  function pose() {
    var j = jugador(), l = lc(); if (!j || !j.object3D) return null;
    return { x: +j.object3D.position.x.toFixed(2), z: +j.object3D.position.z.toFixed(2),
      yaw: l && l.yawObject ? +l.yawObject.rotation.y.toFixed(3) : 0, pitch: l && l.pitchObject ? +l.pitchObject.rotation.x.toFixed(3) : 0 };
  }
  function fichaActual() { var m = u.Mu(); return m.abierto && m.items && m.todos ? m.todos.indexOf(m.items[m.indice]) : -1; }
  function angulo(a, b, k) { var d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * k; }
  /* el invitado se desliza suave hacia donde está el guía */
  (function seguir() {
    if (V.rol === 'invitado' && V.siguiendo && V.objetivo) {
      var j = jugador(), l = lc(), o = V.objetivo, k = 0.14;
      if (j && j.object3D) { j.object3D.position.x += (o.x - j.object3D.position.x) * k; j.object3D.position.z += (o.z - j.object3D.position.z) * k; }
      if (l && l.yawObject && l.pitchObject) { l.yawObject.rotation.y = angulo(l.yawObject.rotation.y, o.yaw, k); l.pitchObject.rotation.x += (o.pitch - l.pitchObject.rotation.x) * k; }
    }
    requestAnimationFrame(seguir);
  })();
  /* si el invitado se mueve por su cuenta, deja de seguir (y se le ofrece volver) */
  function tomoControl() {
    if (V.rol !== 'invitado' || !V.siguiendo) return;
    V.siguiendo = false; pintarChip(); MP.refrescarBotones();
    avisar('<p>Ahora exploras por tu cuenta. ' + esc(V.guia || 'El guía') + ' sigue en la visita.</p>', [['Volver a seguir', function () { ponerSeguir(true); }]], 7000);
  }
  window.addEventListener('keydown', function (e) {
    if (/^(KeyW|KeyA|KeyS|KeyD|ArrowUp|ArrowDown|ArrowLeft|ArrowRight)$/.test(e.code) && !(e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) tomoControl();
  }, true);
  document.addEventListener('pointerdown', function (e) { if (e.target && e.target.classList && e.target.classList.contains('a-canvas')) tomoControl(); }, true);
  function ponerSeguir(si) {
    V.siguiendo = !!si; pintarChip(); MP.refrescarBotones();
    if (si && V.conn) V.conn.enviar({ t: 'pide' });          /* que el guía mande su posición y su ficha ya */
  }

  /* ---- indicador ---- */
  function pintarChip() {
    if (!V.rol) { if (V.chip) { V.chip.remove(); V.chip = null; } return; }
    if (!V.chip) {
      V.chip = document.createElement('div'); V.chip.className = 'mar-visita'; V.chip.setAttribute('role', 'status');
      V.chip.innerHTML = '<span aria-hidden="true">👥</span><span class="mar-visita__txt"></span><button type="button" data-v="seguir"></button><button type="button" data-v="salir">Salir</button>';
      V.chip.addEventListener('click', function (e) {
        var b = e.target.closest('[data-v]'); if (!b) return;
        if (b.getAttribute('data-v') === 'salir') M.preguntar(V.rol === 'guia' ? 'terminar la visita' : 'salir de la visita');
        else if (V.rol === 'invitado') ponerSeguir(!V.siguiendo);
        else M.preguntar('codigo de la visita');
      });
      u.chips().appendChild(V.chip);
    }
    var t = V.chip.querySelector('.mar-visita__txt'), b = V.chip.querySelector('[data-v="seguir"]');
    if (V.rol === 'guia') { t.textContent = 'Visita ' + V.codigo + ' · ' + V.conns.length + (V.conns.length === 1 ? ' persona' : ' personas'); b.textContent = 'Código'; }
    else { t.textContent = V.siguiendo ? 'Siguiendo a ' + (V.guia || 'el guía') : 'Explorando por tu cuenta'; b.textContent = V.siguiendo ? 'Explorar solo' : 'Seguir'; }
  }

  /* ====================================================================
     GUÍA (quien crea la visita)
     ==================================================================== */
  function crearVisita(intento) {
    V.rol = 'guia'; V.codigo = nuevoCodigo(); V.conns = []; V.t = LOCAL ? TLocal() : TPeer();
    V.t.host(V.codigo, alConectar, function (e) {
      if (e === 'unavailable-id' && (intento || 0) < 2) { V.t.cerrar(); crearVisita((intento || 0) + 1); return; }
      terminar(true); M.mostrar({ r: '<p>' + errorTxt(e) + '</p>' });
    }, function () {
      pintarChip(); MP.refrescarBotones();
      clearInterval(V.timer);
      V.timer = setInterval(function () {
        if (!V.conns.length) return;
        var p = pose(), k = p ? JSON.stringify(p) : '';
        if (p && k !== V.poseUlt) { V.poseUlt = k; p.t = 'pose'; enviarTodos(p); }
        var f = fichaActual(); if (f !== V.fichaUlt) { V.fichaUlt = f; enviarTodos({ t: 'ficha', i: f }); }
      }, 350);
      M.mostrar(mensajeCodigo(true));
    });
  }
  function mensajeCodigo(nuevo) {
    var url = enlace();
    return { r: (nuevo ? '<p>👥 <strong>¡Tu visita compartida está lista!</strong></p>' : '') +
        '<p>Código: <strong style="font-size:1.3em;letter-spacing:.12em">' + V.codigo + '</strong></p>' +
        '<p>Comparte este enlace (o el código) con tu grupo o con quien quieras acompañar a distancia:</p><p style="word-break:break-all;opacity:.85">' + esc(url) + '</p>' +
        (nuevo ? '<p>Quien entre verá lo mismo que tú: si caminas, abres una obra o avanzas en el recorrido guiado, te sigue. Dime «trivia para el grupo», «mira esto» o «dile al grupo …».</p>' +
          '<p style="opacity:.7;font-size:.9em">Los dispositivos se conectan directo entre sí (WebRTC con el servicio público PeerJS). Solo se comparte tu posición en la sala, la obra abierta, tu nombre y los mensajes; nada de audio ni video.</p>' : ''),
      acciones: [{ txt: 'Copiar enlace', fn: function () { u.copiar('Entra a mi visita del Museo Digital de la Memoria Audiovisual: ' + url).then(function () { avisar('<p>✅ Copié el enlace de la visita.</p>', [], 4000); }, function () {}); } }]
        .concat(navigator.share ? [{ txt: 'Compartir', fn: function () { navigator.share({ title: 'Visita al museo', text: 'Entra a mi visita del museo (código ' + V.codigo + ')', url: url }).catch(function () {}); } }] : []) };
  }
  function alConectar(c) {
    c.id = V.sigId++;
    c.alDato(function (d) { alDatoGuia(c, d); });
    c.alCerrar(function () {
      var i = V.conns.indexOf(c); if (i < 0) return;
      V.conns.splice(i, 1); pintarChip();
      enviarTodos({ t: 'miembros', lista: listaMiembros() });
      if (V.rol) avisar('<p>👋 ' + esc(c.nombre || 'Alguien') + ' salió de la visita.</p>', [], 5000);
      if (V.trivia) revisarTrivia();
    });
  }
  function alDatoGuia(c, d) {
    if (!d || !d.t) return;
    if (d.t === 'hola') {
      c.nombre = String(d.nombre || 'Visitante').slice(0, 40);
      if (V.conns.indexOf(c) < 0) V.conns.push(c);
      c.enviar({ t: 'bienvenida', guia: miNombre(), sala: salaId(), miembros: listaMiembros() });
      var p = pose(); if (p) { p.t = 'pose'; c.enviar(p); } c.enviar({ t: 'ficha', i: fichaActual() });
      enviarTodos({ t: 'miembros', lista: listaMiembros() }, c);
      pintarChip(); M.sLogro();
      avisar('<p>👋 <strong>' + esc(c.nombre) + '</strong> se unió a tu visita.</p>', [], 6000);
    } else if (d.t === 'nombre') {
      c.nombre = String(d.nombre || c.nombre).slice(0, 40); enviarTodos({ t: 'miembros', lista: listaMiembros() });
    } else if (d.t === 'pide') {
      var p2 = pose(); if (p2) { p2.t = 'pose'; c.enviar(p2); } c.enviar({ t: 'ficha', i: fichaActual() });
    } else if (d.t === 'msj' || d.t === 'mira') {
      d.de = c.nombre || 'Visitante'; enviarTodos(d, c); mostrarMensaje(d);
    } else if (d.t === 'tr' && V.trivia && d.n === V.trivia.i) {
      V.trivia.resp[c.id] = d.op; revisarTrivia();
    }
  }

  /* ---- trivia para todo el grupo ---- */
  function lanzarPregunta() {
    var T = V.trivia, q = T.qs[T.i]; T.resp = {};
    enviarTodos({ t: 'tq', n: T.i, total: T.qs.length, txt: q.t, ops: q.ops });
    clearTimeout(T.tope); T.tope = setTimeout(function () { resolverPregunta(); }, 25000);
    M.mostrar({ r: '<p>🧠 <strong>Pregunta ' + (T.i + 1) + ' de ' + T.qs.length + '</strong> enviada a ' + V.conns.length + (V.conns.length === 1 ? ' persona' : ' personas') + ':</p><p>' + esc(q.t) + '</p>' +
      '<p style="opacity:.8">Respuesta correcta: <strong>' + esc(q.ok) + '</strong>. Cierro la pregunta cuando todos contesten o en 25 segundos.</p>', noGuardar: true,
      acciones: [{ txt: 'Cerrar la pregunta ya', fn: function () { resolverPregunta(); } }] });
  }
  function revisarTrivia() { var T = V.trivia; if (T && Object.keys(T.resp).length >= V.conns.length) resolverPregunta(); }
  function resolverPregunta() {
    var T = V.trivia; if (!T || T.cerrada === T.i) return;
    T.cerrada = T.i; clearTimeout(T.tope);
    var q = T.qs[T.i], bien = [];
    V.conns.forEach(function (c) { if (T.resp[c.id] === q.ok) { bien.push(c.nombre || 'Visitante'); T.pts[c.nombre || 'Visitante'] = (T.pts[c.nombre || 'Visitante'] || 0) + 1; } else if (T.pts[c.nombre || 'Visitante'] == null) T.pts[c.nombre || 'Visitante'] = 0; });
    enviarTodos({ t: 'tres', n: T.i, ok: q.ok, aciertos: bien.length, total: V.conns.length });
    M.mostrar({ r: '<p>✅ La respuesta era <strong>' + esc(q.ok) + '</strong>. Acertaron <strong>' + bien.length + ' de ' + V.conns.length + '</strong>' + (bien.length ? ': ' + esc(bien.join(', ')) : '') + '.</p>', noGuardar: true });
    T.i++;
    if (T.i < T.qs.length) setTimeout(lanzarPregunta, 3500);
    else setTimeout(function () {
      var rk = Object.keys(T.pts).map(function (n) { return [n, T.pts[n]]; }).sort(function (a, b) { return b[1] - a[1]; });
      enviarTodos({ t: 'tfin', ranking: rk.slice(0, 10), total: T.qs.length });
      M.mostrar({ r: '<p>🏆 <strong>Resultados del grupo</strong></p><ol style="margin:4px 0 0;padding-left:20px">' + rk.slice(0, 10).map(function (x) { return '<li>' + esc(x[0]) + ': ' + x[1] + ' de ' + T.qs.length + '</li>'; }).join('') + '</ol>', noGuardar: true,
        acciones: [{ txt: 'Otra ronda para el grupo', fn: function () { M.preguntar('trivia para el grupo'); } }] });
      M.sLogro(); V.trivia = null;
    }, 2500);
  }

  /* ====================================================================
     INVITADO (quien se une)
     ==================================================================== */
  function unirse(codigo) {
    if (V.rol) terminar(true);
    V.rol = 'invitado'; V.codigo = codigo; V.siguiendo = true; V.t = LOCAL ? TLocal() : TPeer();
    V.t.unirse(codigo, function (c) {
      V.conn = c;
      c.alDato(alDatoInv);
      c.alCerrar(function () { if (V.rol === 'invitado') { terminar(true); avisar('<p>La visita terminó. Puedes seguir explorando por tu cuenta 🦋.</p>', [], 8000); } });
      c.enviar({ t: 'hola', nombre: miNombre() });
    }, function (e) { terminar(true); M.mostrar({ r: '<p>' + errorTxt(e) + '</p>' }); });
  }
  function alDatoInv(d) {
    if (!d || !d.t) return;
    if (d.t === 'bienvenida') {
      V.guia = d.guia || 'el guía'; V.miembros = d.miembros || []; pintarChip(); MP.refrescarBotones(); M.sLogro();
      var otra = d.sala && d.sala !== salaId();
      avisar('<p>👥 Te uniste a la visita de <strong>' + esc(V.guia) + '</strong>' + (otra ? ', pero está en la <strong>Sala ' + M.romano(d.sala) + '</strong>.' : '. Te llevo a donde vaya; si quieres explorar por tu cuenta, solo camina.') + '</p>' +
        (u.ls('mar-nombre') ? '' : '<p style="opacity:.8">Dime «me llamo …» para que el grupo vea tu nombre.</p>'),
        otra ? [['Ir a la Sala ' + M.romano(d.sala), function () { M.irA_pagina('sala-3d.html?sala=' + d.sala + '&unirse=' + V.codigo + (LOCAL ? '&visita-local' : '')); }]] : [['Explorar por mi cuenta', function () { ponerSeguir(false); }]], 12000);
    } else if (d.t === 'pose') { V.objetivo = d; }
    else if (d.t === 'ficha') {
      if (!V.siguiendo) return;
      var m = u.Mu();
      if (d.i >= 0 && m.todos && m.todos[d.i]) { var it = m.todos[d.i]; if (!(m.abierto && m.items && m.items[m.indice] === it)) { try { S3D.abrirModal(it); } catch (e) {} } }
      else if (d.i < 0 && m.abierto) { try { S3D.cerrarModal(); } catch (e) {} }
    }
    else if (d.t === 'miembros') { V.miembros = d.lista || []; }
    else if (d.t === 'fin') { terminar(true); avisar('<p>👋 ' + esc(V.guia || 'El guía') + ' terminó la visita. Puedes seguir explorando por tu cuenta 🦋.</p>', [], 9000); }
    else if (d.t === 'msj' || d.t === 'mira') mostrarMensaje(d);
    else if (d.t === 'tq') {
      M.mostrar({ r: '<p>🧠 <strong>Trivia del grupo · pregunta ' + (d.n + 1) + ' de ' + d.total + '</strong></p><p>' + esc(d.txt) + '</p>',
        opciones: (d.ops || []).map(function (op) { return { txt: op, fn: function () { if (V.conn) V.conn.enviar({ t: 'tr', n: d.n, op: op }); return { r: '<p>📨 Respuesta enviada. Espera a que se cierre la pregunta…</p>', noGuardar: true }; } }; }) });
    }
    else if (d.t === 'tres') M.mostrar({ r: '<p>La respuesta era <strong>' + esc(d.ok) + '</strong>. Acertaron ' + d.aciertos + ' de ' + d.total + '.</p>', noGuardar: true });
    else if (d.t === 'tfin') {
      var yo = miNombre(), mio = (d.ranking || []).filter(function (x) { return x[0] === yo; })[0];
      M.mostrar({ r: '<p>🏆 <strong>Resultados del grupo</strong></p><ol style="margin:4px 0 0;padding-left:20px">' + (d.ranking || []).map(function (x) { return '<li>' + (x[0] === yo ? '<strong>' : '') + esc(x[0]) + ': ' + x[1] + ' de ' + d.total + (x[0] === yo ? '</strong>' : '') + '</li>'; }).join('') + '</ol>', noGuardar: true });
      if (mio && mio[1] > 0) { M.sLogro(); u.ganar('trivia'); }
    }
  }

  /* mensajes y «mira esto» (llegan al guía y a los invitados) */
  function elDeIndice(i) { var m = u.Mu(), it = m.todos && m.todos[i]; return it ? X.elDeItem(it) : null; }
  function mostrarMensaje(d) {
    if (d.t === 'msj') { avisar('<p>💬 <strong>' + esc(d.de || 'Alguien') + ':</strong> ' + esc(d.txt) + '</p>', [], 12000); return; }
    var m = u.Mu(), it = m.todos && m.todos[d.i]; if (!it) return;
    avisar('<p>👀 <strong>' + esc(d.de || 'Alguien') + '</strong> quiere que veas <strong>' + esc(u.tituloDe(it)) + '</strong>.</p>', [['Ir a verla', function () { var el = elDeIndice(d.i); if (el) { if (V.rol === 'invitado') V.siguiendo = false; pintarChip(); u.irAObra(el); } }]], 15000);
  }

  function terminar(silencio) {
    if (V.rol === 'guia') { enviarTodos({ t: 'fin' }); V.conns.forEach(function (c) { c.cerrar(); }); }
    if (V.conn) V.conn.cerrar();
    clearInterval(V.timer); if (V.trivia) clearTimeout(V.trivia.tope);
    try { if (V.t) V.t.cerrar(); } catch (e) {}
    var eraRol = V.rol;
    V.rol = null; V.conns = []; V.conn = null; V.objetivo = null; V.trivia = null; V.codigo = ''; V.poseUlt = ''; V.fichaUlt = -2;
    pintarChip(); MP.refrescarBotones();
    return eraRol;
  }
  window.addEventListener('pagehide', function () { if (V.rol) terminar(true); });
  document.addEventListener('mar-nombre', function (e) { if (V.rol === 'invitado' && V.conn) V.conn.enviar({ t: 'nombre', nombre: e.detail.nombre }); });

  /* ====================================================================
     ÓRDENES
     ==================================================================== */
  regla('visita-trivia', function (q) { return V.rol === 'guia' && /\btrivia\b/.test(q) && /\b(grupo|todos|todas|equipo|clase|salon|alumnos|para el grupo|para todos)\b/.test(q); }, function () {
    if (!V.conns.length) return { r: '<p>Todavía no hay nadie conectado a tu visita. Comparte el código <strong>' + V.codigo + '</strong>.</p>' };
    var qs = u.hacerPreguntas();
    if (qs.length < 2) return { r: '<p>No tengo suficientes datos de las obras para armar la trivia.</p>' };
    V.trivia = { qs: qs, i: 0, resp: {}, pts: {} };
    setTimeout(lanzarPregunta, 300);
    return { r: '<p>🧠 ¡Trivia para el grupo! Les mando ' + qs.length + ' preguntas; cada quien contesta en su celular.</p>', noGuardar: true };
  }, true);
  regla('visita-salir', function (q) { return /\b(sal|salir|salirme|salgo|termina|terminar|terminala|deja|dejar|cierra|cerrar|abandona|abandonar|acaba|acabar|finaliza|finalizar)\b.*\bvisita\b/.test(q) && !/\b(guiada|recorrido)\b/.test(q); }, function () {
    if (!V.rol) return { r: '<p>No estás en ninguna visita compartida.</p>' };
    var rol = terminar(false);
    return { r: rol === 'guia' ? '<p>✅ Terminé la visita compartida. Todos quedaron libres para seguir explorando.</p>' : '<p>✅ Saliste de la visita compartida. Sigues en la sala por tu cuenta.</p>' };
  }, true);
  regla('visita-crear', function (q) {
    return !u.esPregunta(q) && (/\b(crea|crear|creame|inicia|iniciar|empieza|empezar|abre|abrir|arma|armar|haz|hacer|quiero|organiza|organizar|activa)\b.*\bvisita (en grupo|grupal|compartida|juntos|juntas|a distancia|con mi grupo|con mis alumnos|con mi familia)\b/.test(q) ||
      /\b(invita|invitar|invitale) a (alguien|mi|mis|un|una|mi familia)\b|\bacompaname a distancia\b|\bvisita (en grupo|grupal|compartida|a distancia)$/.test(q));
  }, function () {
    if (SITIO || !u.Mu().sala) return u.soloSala();
    if (V.rol === 'guia') return mensajeCodigo(false);
    if (V.rol === 'invitado') return { r: '<p>Ya estás en la visita de ' + esc(V.guia) + '. Sal primero con «salir de la visita» para crear la tuya.</p>' };
    crearVisita(0);
    return { r: '<p>⏳ Preparando tu visita compartida…</p>', noGuardar: true };
  }, true);
  regla('visita-unirse', function (q) { return /\b(unirme|unir|unirse|entrar|entrame|unete|conectame|conectarme)\b.*\bvisita\b/.test(q) || /^(codigo|el codigo es) [a-z0-9]{5}$/.test(q); }, function (q, txt) {
    var m = String(txt || q).toUpperCase().match(new RegExp('\\b([' + LETRAS + ']{5})\\b', 'g')), codigo = '';
    (m || []).forEach(function (c) { if (/\d/.test(c) || !/^(VISIT|UNIRM|ENTRA|CODIG)/.test(c)) codigo = c; });
    if (!codigo) return { r: '<p>Dime el código de 5 letras y números, por ejemplo «unirme a la visita K7Q2M», o abre el enlace que te mandaron.</p>' };
    if (SITIO || !u.Mu().sala) { M.irA_pagina('sala-3d.html?sala=1&unirse=' + codigo + (LOCAL ? '&visita-local' : '')); return { r: '<p>Te llevo a la sala para unirte a la visita ' + codigo + '…</p>' }; }
    unirse(codigo);
    return { r: '<p>⏳ Conectando con la visita <strong>' + codigo + '</strong>…</p>', noGuardar: true };
  }, true);
  regla('visita-codigo', function (q) { return !!V.rol && /\b(codigo de la visita|cual es el codigo|el codigo|enlace de la visita|link de la visita|comparte la visita)\b/.test(q); }, function () {
    if (V.rol === 'guia') return mensajeCodigo(false);
    return { r: '<p>Estás en la visita <strong>' + V.codigo + '</strong> de ' + esc(V.guia) + '.</p>' };
  }, true);
  regla('visita-quien', function (q) { return !!V.rol && /\b(quien|quienes) (esta|estan|hay|se unio|se unieron)\b|\bcuantos estamos\b|\bconectados\b/.test(q); }, function () {
    var l = V.rol === 'guia' ? listaMiembros() : V.miembros;
    return { r: '<p>👥 En la visita ' + (l.length === 1 ? 'estás solo tú' : 'están <strong>' + l.length + '</strong>') + ':</p><ul style="margin:4px 0 0;padding-left:16px">' + l.map(function (n) { return '<li>' + esc(n) + '</li>'; }).join('') + '</ul>' };
  }, true);
  regla('visita-libre', function (q) { return V.rol === 'invitado' && /\b(deja de seguir|ya no sigas|ya no seguir|explorar solo|explorar sola|explorar por mi cuenta|explorar yo|quiero explorar|dejame libre)\b/.test(q); }, function () {
    ponerSeguir(false); return { r: '<p>✅ Ahora exploras por tu cuenta. Dime «sigue al guía» para volver.</p>' };
  }, true);
  regla('visita-seguir', function (q) { return V.rol === 'invitado' && /\b(sigue al guia|sigue a la guia|vuelve a seguir|seguir al guia|seguir a la guia|volver a seguir|llevame con el guia|llevame con la guia|sigue a)\b/.test(q); }, function () {
    ponerSeguir(true); return { r: '<p>✅ Te llevo con ' + esc(V.guia || 'el guía') + '.</p>' };
  }, true);
  regla('visita-mira', function (q) { return !!V.rol && /\b(mira esto|miren esto|vean esto|ven a ver|vengan a ver|mira esta obra|miren esta obra|muestrales esto|muestrales esta obra|muestrale esta obra)\b/.test(q); }, function () {
    var it = u.itemActual(), m = u.Mu(); if (!it) return { r: '<p>Acércate a una obra o ábrela y vuelve a decirme «mira esto».</p>' };
    var d = { t: 'mira', i: (m.todos || []).indexOf(it), de: miNombre() };
    if (V.rol === 'guia') enviarTodos(d); else if (V.conn) V.conn.enviar(d);
    return { r: '<p>✅ Les mostré <strong>' + esc(u.tituloDe(it)) + '</strong> a todos en la visita.</p>' };
  }, true);
  regla('visita-di', function (q) { return !!V.rol && /^(di|dile|diles|avisa|avisale|avisales|manda|mandale|mandales|escribe|escribele|escribeles)\b/.test(q) && q.split(' ').length > 2; }, function (q, txt) {
    var t = String(txt || q).replace(/^\s*(di|dile|diles|avisa|av[ií]sale|av[ií]sales|manda|m[aá]ndale|m[aá]ndales|escribe|escr[ií]bele|escr[ií]beles)\s+/i, '')
      .replace(/^(al grupo|a todos|a todas|al gu[ií]a|a la gu[ií]a|a mi familia|a mi abuelita|a mi abuelo|a mi mam[aá]|a mi pap[aá])\s*/i, '').replace(/^(que\s+|:\s*|,\s*)/i, '').trim();
    if (!t) return { r: '<p>¿Qué quieres que les diga? Por ejemplo: «dile al grupo que nos vemos en la entrada».</p>' };
    var d = { t: 'msj', txt: t.slice(0, 280), de: miNombre() };
    if (V.rol === 'guia') enviarTodos(d); else if (V.conn) V.conn.enviar(d);
    return { r: '<p>💬 Enviado: «' + esc(d.txt) + '»</p>' };
  }, true);

  /* botones rápidos durante la visita (tienen prioridad) */
  MP.botones(function (ctx) {
    if (!V.rol || (ctx !== 'sala' && ctx !== 'sala-tesoro')) return null;
    if (V.rol === 'guia') return { id: 'visita-guia', botones: [['👀 Mira esto', 'mira esto'], ['🧠 Trivia para el grupo', 'trivia para el grupo'], ['¿Quiénes están?', 'quienes estan en la visita'], ['🔗 Código', 'codigo de la visita'], ['Terminar la visita', 'terminar la visita']] };
    return { id: 'visita-inv-' + V.siguiendo, botones: [V.siguiendo ? ['Explorar por mi cuenta', 'deja de seguir'] : ['👥 Seguir al guía', 'sigue al guia'], ['👀 Mira esto', 'mira esto'], ['¿Quiénes están?', 'quienes estan en la visita'], ['Salir de la visita', 'salir de la visita']] };
  }, true);

  /* entrar con el enlace (?unirse=CODIGO): espera a que la persona pase la portada de la sala */
  var pend = (location.search.match(/[?&]unirse=([A-Za-z0-9]{5})\b/) || [])[1];
  if (pend && !SITIO) {
    pend = pend.toUpperCase();
    var esperas = 0, vig = setInterval(function () {
      esperas++;
      var m = u.Mu(); if (!m.sala || m.enPortada || document.querySelector('.mm-portada.is-visible')) { if (esperas > 600) clearInterval(vig); return; }
      clearInterval(vig); unirse(pend);
    }, 500);
  }

  /* estilos del indicador */
  var st = document.createElement('style'); st.id = 'mar-compartida-estilos';
  st.textContent = [
    '.mar-visita{display:flex;align-items:center;gap:8px;padding:8px 10px 8px 12px;border-radius:999px;background:var(--mo-panel);color:var(--mo-texto);border:1px solid var(--mo-acento);font:600 13px/1.2 var(--mo-fuente);box-shadow:0 8px 24px rgba(0,0,0,.4)}',
    '.mar-visita button{font:600 12px/1 var(--mo-fuente);padding:6px 10px;border-radius:999px;cursor:pointer;background:var(--mo-suave);color:var(--mo-texto);border:1px solid var(--mo-borde)}',
    '.mar-visita button[data-v="salir"]{background:var(--mo-acento);color:var(--mo-sobre-acento);border-color:transparent}'
  ].join('\n');
  document.head.appendChild(st);

  window.MarCompartida = { estado: function () { return { rol: V.rol, codigo: V.codigo, personas: V.conns.length, siguiendo: V.siguiendo, guia: V.guia }; }, crear: crearVisita, unirse: unirse, terminar: terminar };
})();
