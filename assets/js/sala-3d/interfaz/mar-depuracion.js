/* ======================================================================
   interfaz/mar-depuracion.js
   MAR EN MODO DEPURACIÓN (diciembre 2026) · SOLO con ?debug=1 en el link
   ----------------------------------------------------------------------
   mar-plus.js lo carga únicamente cuando el link trae ?debug=1, así que en una
   visita normal ni se descarga ni se puede activar. Sirve para revisar la sala
   sin esperar: completar la sala, cambiar la hora y cambiar el clima.

   Qué se le puede decir a Mar (escrito o en voz):
     modo depuración · depurar · debug       → panel con todos los botones
     completa la sala · marca todo           → todas las obras vistas + «¡Sala completa!»
     reinicia la sala · borra el progreso    → la sala vuelve a 0 %
     pon las 6:30 · son las 7 de la noche · pon 18:45
     amanecer · mediodía · atardecer · noche · hora real
     pon lluvia · que llueva · tormenta · niebla · nublado · parcial · llovizna
     despejado · clima real
     quita la depuración                     → hora y clima reales otra vez
     panel completo · diagnóstico · qué hay de nuevo · errores → panel que se arma solo (Ctrl+Shift+D)

   La hora de prueba cambia en vivo la luz, el cielo, el sol, la luna y la luz
   que entra por puertas y ventanas (S3D.Vida.probarHora). El clima de prueba
   usa los mismos climas que ?clima=… (S3D.Entorno.probarClima). Completar usa
   S3D.Progreso.completarTodo. Nada de esto cambia el link ni se guarda: al
   recargar vuelven la hora y el clima reales (el progreso sí queda guardado).
   ====================================================================== */
(function () {
  'use strict';
  var MP = window.MarPlus;
  if (!MP || !MP.regla || window.MarDepuracion) return;
  if (!/[?&]debug=1\b/.test(window.location.search)) return;
  var M = MP.M, u = MP.u, esc = M.esc, regla = MP.regla, SITIO = MP.SITIO;
  function S3D() { return window.S3D || MP.S3D || {}; }

  MP.vocabulario('depuracion depurar debug sonidos oye escucha suenan activos panel completo diagnostico revisa nuevo errores informe completa completar completala marca todo reinicia reiniciar borra progreso amanecer atardecer mediodia ' +
    'noche madrugada tarde hora horas clima despejado soleado parcial nublado nubes llovizna lluvia llueva llover tormenta niebla neblina real quita');

  var CLIMAS = [['despejado', '☀️ Despejado'], ['parcial', '⛅ Parcial'], ['nublado', '☁️ Nublado'], ['llovizna', '🌦️ Llovizna'],
    ['lluvia', '🌧️ Lluvia'], ['tormenta', '⛈️ Tormenta'], ['niebla', '🌫️ Niebla']];
  var HORAS = [[6.5, '🌅 Amanecer · 6:30'], [12, '☀️ Mediodía · 12:00'], [16, '🌤️ Tarde · 16:00'], [18.5, '🌇 Atardecer · 18:30'], [22, '🌙 Noche · 22:00'], [3, '🌌 Madrugada · 3:00']];
  var climaPuesto = null;

  function hayVida() { var V = S3D().Vida; return V && V.probarHora ? V : null; }
  function hayEntorno() { var E = S3D().Entorno; return E && E.probarClima ? E : null; }
  function textoHora(h) { var hh = Math.floor(h), mm = Math.round((h - hh) * 60); if (mm === 60) { hh++; mm = 0; } return (hh % 24) + ':' + (mm < 10 ? '0' : '') + mm; }
  var NOMBRE_FASE = { amanecer: 'amanecer', dia: 'de día', atardecer: 'atardecer', noche: 'de noche' };

  /* ---------- acciones ---------- */
  function ponerHora(h) {
    var V = hayVida(); if (!V) return null;
    var f = V.probarHora(h); pintarChip();
    return f;
  }
  function ponerClima(nombre) {
    var E = hayEntorno(); if (!E) return null;
    climaPuesto = nombre || null;
    var r = E.probarClima(nombre || null); pintarChip();
    return r;
  }
  function completar() {
    var P = S3D().Progreso; if (!P || !P.completarTodo) return false;
    M.cerrar();
    return P.completarTodo();
  }
  function reiniciar() {
    var P = S3D().Progreso; if (!P || !P.reiniciar) return false;
    P.reiniciar(); return true;
  }
  function quitarTodo() { ponerHora(null); ponerClima(null); }

  /* ---------- chip: se ve mientras hay hora o clima de prueba (tocarlo abre el panel; la ✕ vuelve a lo real) ---------- */
  var chip = null;
  function pintarChip() {
    var V = hayVida(), h = V && V.horaPrueba ? V.horaPrueba() : null, partes = [];
    if (h != null) partes.push(textoHora(h));
    if (climaPuesto) partes.push(climaPuesto);
    if (!partes.length) { if (chip) { chip.quitar(); chip = null; } return; }
    if (!chip) chip = u.chip({ ico: 'mic', clase: 'mar-chip--depurar', cerrar: 'Volver a la hora y el clima reales', alCerrar: function () { quitarTodo(); }, alTocar: function () { M.preguntar('modo depuracion'); } });
    chip.texto('🛠 Prueba · ' + partes.join(' · '), 'Depuración: ' + partes.join(', ') + '. Toca para abrir el panel; la ✕ vuelve a lo real.');
  }

  /* ---------- reconocer la hora en lo que dices ---------- */
  function leerHora(q) {
    if (/\bhora real\b|\bhora de verdad\b|\bquita la hora\b/.test(q)) return 'real';
    if (/\bamanecer\b|\bamanezca\b/.test(q)) return 6.5;
    if (/\bmediodia\b/.test(q)) return 12;
    if (/\batardecer\b|\batardezca\b|\bocaso\b/.test(q)) return 18.5;
    if (/\bmadrugada\b/.test(q)) return 3;
    if (/^(pon (la )?)?noche$|\bque sea de noche\b|\bpon la noche\b|\bhazlo de noche\b/.test(q)) return 22;
    var m = q.match(/\b(?:son las|pon las|ponla a las|a las|pon la hora|hora|pon)\s+(\d{1,2})(?:[:. ](\d{2}))?\s*(am|pm|de la manana|de la tarde|de la noche|de la madrugada)?\b/);
    if (!m) return null;
    var h = +m[1], mi = m[2] ? +m[2] : 0, s = m[3] || '';
    if (h > 24 || mi > 59) return null;
    if ((s === 'pm' || s === 'de la tarde' || s === 'de la noche') && h < 12) h += 12;
    if ((s === 'am' || s === 'de la manana' || s === 'de la madrugada') && h === 12) h = 0;
    return h + mi / 60;
  }
  function leerClima(q) {
    if (/\bclima real\b|\bquita el clima\b|\bclima de verdad\b/.test(q)) return 'real';
    if (/\btormenta\b/.test(q)) return 'tormenta';
    if (/\bllovizna\b/.test(q)) return 'llovizna';
    if (/\blluvia\b|\bque llueva\b|\bllover\b/.test(q)) return 'lluvia';
    if (/\bniebla\b|\bneblina\b/.test(q)) return 'niebla';
    if (/\bnublado\b|\bnubes\b/.test(q)) return 'nublado';
    if (/\bparcial\b|\bmedio nublado\b/.test(q)) return 'parcial';
    if (/\bdespejado\b|\bsoleado\b|\bcielo limpio\b/.test(q)) return 'despejado';
    return null;
  }

  /* ---------- reglas (van primero: en depuración ganan a las demás) ---------- */
  regla('dep-panel', function (q) { return /^(modo )?(depuracion|depurar|debug)$|^(abre|muestra) (el )?(panel|modo) de depuracion$|^panel de depuracion$/.test(q); }, function () {
    if (SITIO) return { r: '<p>🛠 La depuración funciona dentro de una sala (abre una con <code>?debug=1</code>).</p>' };
    var V = hayVida(), h = V && V.horaPrueba ? V.horaPrueba() : null;
    var estado = 'Ahora: <strong>' + (h != null ? textoHora(h) + ' (de prueba)' : (V && V.horaTexto ? V.horaTexto() : 'hora real')) + '</strong> · clima <strong>' +
      esc(climaPuesto ? climaPuesto + ' (de prueba)' : ((S3D().Entorno && S3D().Entorno.clima && S3D().Entorno.clima().estado) || 'real')) + '</strong>';
    var P = S3D().Progreso, avance = P && P.total && P.total() ? Math.floor(P.cuantas() / P.total() * 100) + ' %' : '—';
    var op = [{ txt: '🧰 Panel completo (todo lo de la sala, se actualiza solo)', fn: function () { Panel.abrir('estado'); return { r: '<p>🛠 Abrí el panel completo.</p>' }; } }, { txt: '✅ Completar la sala (' + avance + ')', fn: function () { return completar() ? { r: '<p>✅ Sala completa: marqué todas las obras como vistas.</p>' } : { r: '<p>No pude completar la sala.</p>' }; } },
      { txt: '↺ Reiniciar la sala (0 %)', fn: function () { return reiniciar() ? { r: '<p>↺ La sala volvió a 0 %.</p>' } : { r: '<p>No pude reiniciar la sala.</p>' }; } }];
    HORAS.forEach(function (x) { op.push({ txt: x[1], fn: function () { var f = ponerHora(x[0]); return { r: '<p>🕐 Son las <strong>' + textoHora(x[0]) + '</strong> (' + (NOMBRE_FASE[f] || f) + ').</p>' }; } }); });
    op.push({ txt: '🕐 Hora real', fn: function () { ponerHora(null); return { r: '<p>🕐 Volví a la hora real del equipo.</p>' }; } });
    CLIMAS.forEach(function (x) { op.push({ txt: x[1], fn: function () { ponerClima(x[0]); return { r: '<p>Clima de prueba: <strong>' + x[0] + '</strong>.</p>' }; } }); });
    op.push({ txt: '🌍 Clima real', fn: function () { ponerClima(null); return { r: '<p>🌍 Volví al clima real del valle.</p>' }; } });
    return { r: '<p>🛠 <strong>Modo depuración</strong> (solo con <code>?debug=1</code>). ' + estado + '.</p>' +
      '<p class="mar-nota">También me lo puedes decir: «pon las 18:45», «que llueva», «completa la sala», «quita la depuración».</p>', opciones: op, noGuardar: true };
  }, true);

  regla('dep-completar', function (q) { return /^(completa|completar|completala|termina|terminar) (la |esta )?sala$|^marca(r)? todo( como visto)?$|^sala completa$/.test(q); }, function () {
    if (SITIO) return u.soloSala();
    return completar() ? { r: '<p>✅ Listo: marqué todas las obras de esta sala como vistas.</p>', noGuardar: true } : { r: '<p>No pude completar la sala (¿ya cargó?).</p>' };
  }, true);

  regla('dep-reiniciar', function (q) { return /^(reinicia|reiniciar|resetea) (la |esta )?sala$|^borra(r)? (el )?progreso( de la sala)?$/.test(q); }, function () {
    if (SITIO) return u.soloSala();
    return reiniciar() ? { r: '<p>↺ La sala volvió a 0 %.</p>', noGuardar: true } : { r: '<p>No pude reiniciar la sala.</p>' };
  }, true);

  regla('dep-quitar', function (q) { return /^(quita|apaga|sal de|termina) (la |el modo )?(depuracion|prueba|pruebas)$|^(hora y clima reales|todo real)$/.test(q); }, function () {
    quitarTodo(); return { r: '<p>🛠 Volví a la hora y el clima reales.</p>', noGuardar: true };
  }, true);

  regla('dep-hora', function (q) { return !SITIO && leerHora(q) != null && !/\bque hora es\b|\bhora es\b\??$/.test(q); }, function (q) {
    var h = leerHora(q);
    if (!hayVida()) return { r: '<p>La luz de la sala todavía no está lista; inténtalo en un momento.</p>' };
    if (h === 'real') { ponerHora(null); return { r: '<p>🕐 Volví a la hora real del equipo.</p>', noGuardar: true }; }
    var f = ponerHora(h);
    return { r: '<p>🕐 Son las <strong>' + textoHora(h) + '</strong> (' + (NOMBRE_FASE[f] || f) + '): cambian la luz, el cielo, el sol, la luna y la luz de las ventanas.</p>', noGuardar: true };
  }, true);

  regla('dep-clima', function (q) { return !SITIO && leerClima(q) != null && /\b(pon|ponle|cambia|clima|que|quiero|hazlo|haz|lluvia|tormenta|niebla|neblina|nublado|despejado|soleado|parcial|llovizna|real)\b/.test(q) && q.split(' ').length <= 6; }, function (q) {
    var c = leerClima(q);
    if (!hayEntorno()) return { r: '<p>El clima de la sala todavía no está listo; inténtalo en un momento.</p>' };
    if (c === 'real') { ponerClima(null); return { r: '<p>🌍 Volví al clima real del valle.</p>', noGuardar: true }; }
    ponerClima(c);
    return { r: '<p>Clima de prueba: <strong>' + c + '</strong>.</p>', noGuardar: true };
  }, true);


  /* =====================================================================
     PANEL QUE SE ARMA SOLO (dic. 2026)
     ---------------------------------------------------------------------
     Ya no hay que venir a este archivo a agregar cada cosa nueva. Cada vez que
     se abre, el panel REVISA lo que la sala tiene cargado (todo S3D y las
     variables globales que crea el museo) y arma los botones con lo que
     encuentra. Por eso, lo que se agregue después aparece solo, siempre que
     siga estas costumbres de nombre (las mismas que ya usa el código):

       probarX / completarX / reiniciarX / refrescarX / forzarX / simularX /
       recalcularX / rehacerX / limpiarX / jugarX / demoX        → «Pruebas» (botón ▶)
       listo / lista / listas / disponible / activo / estado /
       total / cuantas / version / horaTexto / clima (sin datos) → «Estado» (se leen solas)
       cualquier otra función pública                           → «Otras» (avanzado)
       nombres que empiezan con _                                → no se muestran

     Si una función pide datos (p. ej. probarClima(nombre)), sale una cajita
     para escribirlos: 'lluvia' · 18.5 · true · null · varios separados por coma.

     Además:
       · 🆕 Lo nuevo: compara con la última vez que abriste el panel en este
         equipo y marca las funciones y módulos que no estaban; y avisa si algo
         que antes estaba ya NO aparece (señal de que un archivo no cargó).
       · Estado: cuadros por segundo, memoria, errores, y la lectura de todo
         lo que responde «listo/estado/…».
       · Ajustes: todo CONFIG, editable; «Guardar y recargar» lo deja puesto
         (solo con ?debug=1) hasta que lo quites.
       · 🔊 Sonidos: qué suena en este momento, quién lo pidió y el volumen de salida.
       · 🚀 Fluidez: la terminal de rendimiento (antes ventana aparte) con Pausar, Limpiar y Copiar.
       · Errores: todo error o aviso de la consola desde que abrió la página; los repetidos se
         juntan (×N) y se pueden copiar todos o uno por uno.
       · «Copiar informe»: un texto con todo, para pegarlo donde haga falta.
     Abrir: Ctrl + Shift + D, º o F9, el botón 🛠 de la orilla, o dile a Mar
     «panel completo», «diagnóstico» o «qué hay de nuevo».
     ===================================================================== */
  /* =====================================================================
     QUÉ SE ESTÁ OYENDO (dic. 2026) · pestaña «🔊 Sonidos» del panel
     ---------------------------------------------------------------------
     Con ?debug=1 se anota cada sonido que arranca (osciladores y grabaciones de Web Audio, y <audio>/<video>)
     y QUIÉN lo pidió: se lee el nombre de la función que lo hizo sonar (sonTren, pajaro, campana…). Así, un
     sonido nuevo que se agregue al código aparece solo, con el nombre de su función, sin tocar este archivo.
     Para que salga con un nombre bonito basta agregarlo a NOMBRES (si no, sale tal cual: «sonCohetes»).
     También mide el volumen total que sale por las bocinas.
     ===================================================================== */
  var Escucha = (function () {
    var NOMBRES = {
      sonAfilador: 'Afilador', sonCamotero: 'Camotero', sonTren: 'Tren', sonPerros: 'Perros', sonGallo: 'Gallo', sonBanda: 'Banda',
      sonPasos: 'Pasos de gente', sonMurmullo: 'Murmullo de gente', sonTos: 'Tos', sonRisa: 'Risa', sonVitrola: 'Vitrola', sonCoser: 'Máquina de coser',
      pajaro: 'Pájaro', tortola: 'Tórtola', grillos: 'Grillos', tecolote: 'Tecolote', rafaga: 'Ráfaga de viento', campana: 'Campanada',
      respirar: 'Respiración del lugar', iniciarPaisaje: 'Ambiente del lugar', envolvente: 'Ambiente del lugar', paso: 'Tus pasos', huella: 'Huella',
      acercarse: 'Aviso: cerca de una obra', seccion: 'Aviso: sección nueva', sello: 'Aviso: sección completa', ui: 'Interfaz', tecla: 'Interfaz (tecla)',
      cerrar: 'Interfaz (cerrar)', favorita: 'Interfaz (favorita)', vista: 'Interfaz (obra vista)', barrido: 'Barrido', despierta: 'Despertar del sonido',
      trueno: 'Trueno', vientoNubes: 'Viento', 'sala-habitada.js:programar': 'Radio de época', programarVivo: 'Radio de época', crujidoOn: 'Crujido del disco',
      sonarFoco: 'Foco', proyector: 'Proyector (portada)', 'portada-wow.js:tic': 'Tic (portada)', sonidoVestibulo: 'Recepción', sonidoSalaOn: 'Recepción',
      'sonido-ambiental.js:lazo': 'Viento y aire de fondo', 'sonido-ambiental.js:iniciarPaisaje': 'Viento y aire de fondo', 'mar-experiencias.js:lazo': 'Paisaje sonoro de Mar (fondo)',
      'mar-experiencias.js:crear': 'Paisaje sonoro de Mar', trinar: 'Golondrinas del nido', maullar: 'Gato que maúlla', crearRonron: 'Gato que ronronea',
      revisarEscoba: 'Escoba de quien barre', revisarEdificio: 'Tic-tac del reloj / edificio', crujir: 'Crujido de vigas', rechinar: 'Puerta que rechina',
      crearSonLluvia: 'Lluvia', revisarSonLluvia: 'Lluvia', 'sala-de-bienvenida.js:arrancarSonido': 'Proyector de la recepción', 'sala-de-bienvenida.js:tic': 'Tic-tac de la recepción',
      'sala-de-bienvenida.js:timbre': 'Timbre de la recepción', clac: '«Clac» del proyector', rechinido: 'Puerta de recompensa', 'sala-habitada.js:voz': 'Radio de época (en vivo)',
      'sala-habitada.js:oirPieza': 'Radio de época (muestra)', 'tutorial-videojuego.js:tono': 'Tutorial', 'portada-wow.js:arrancar': 'Viento de la portada',
      'portada-wow.js:pajaro': 'Pájaro (portada)', 'portada-wow.js:grillo': 'Grillo (portada)', campanaLejos: 'Campana lejana (portada)', crearMotor: 'Fondo de la sección',
      'sala-viva.js:pajaro': 'Fondo de la sección: pájaro', 'sala-viva.js:grillos': 'Fondo de la sección: grillos', 'sala-viva.js:noche': 'Fondo de la sección: noche', 'sala-viva.js:hoja': 'Fondo de la sección: hojas'
    };
    /* funciones «de herramienta» que no dicen qué suena: se sigue buscando hacia afuera */
    var GENERICAS = /^(ruido|ruidoFuente|ruidoBlanco|osc|env|tocar|tocarGrabado|tono|filtro|golpe\w*|impulso\w*|crear\w*|start|envuelto|medir|w|anonymous|forEach|map|sig|turno|lazo|evento|azar|voz|suena|hacer\w*|uno|nota|disparar|(?:.*\.)?<anonymous>|then|setTimeout|setInterval|requestAnimationFrame|bucle|cuadro|tick|tock|paso2|programar|clic|friccion|capa|golpe|sordo|metal|desde|salida|go|cada|con|tocarMuestra)$/;
    var activos = new Map(), medios = new Set(), recientes = {}, analizador = null, datos = null, instalada = false;
    /* MUESTRAS (biblioteca): qué nodos son de cada muestra, para pararla y para oírla sola */
    var propios = new WeakMap(), enMuestra = null, soloOn = false, solos = new WeakMap(), muestrasVivas = [], maestroAntes = null, mediosCallados = [];
    function busSolo(ctx) {
      var b = solos.get(ctx);
      if (!b) { b = ctx.createGain(); b.gain.value = 1; AudioNode.prototype.connect.call(b, ctx.destination); solos.set(ctx, b); }
      return b;
    }
    /* tocar una muestra: todo lo que cree queda marcado como suyo */
    function tocarMuestra(x) {
      var mu = { id: x.id, fuentes: new Set(), nodos: [], mano: null, desde: performance.now(), cambio: performance.now(), tuvo: false, parada: false };
      enMuestra = mu;
      try { mu.mano = x.tocar() || null; } finally { enMuestra = null; }
      muestrasVivas.push(mu);
      return mu;
    }
    function viva(mu) {
      if (mu.parada) return false;
      if (mu.fuentes.size) return true;
      var t = performance.now();
      if (!mu.tuvo) return t - mu.desde < (mu.mano ? 20000 : 3000);      /* aún no suena (se graba, o arranca en un rato) */
      return t - mu.cambio < 1200;                                       /* margen: algunas suenan en tandas */
    }
    function pararMuestra(mu) {
      mu.parada = true;
      try { if (mu.mano && mu.mano.parar) mu.mano.parar(); } catch (e) {}
      mu.fuentes.forEach(function (f) { try { f.stop(); } catch (e) {} });
      mu.fuentes.clear();
    }
    /* al terminar, sus nodos dejan de ser «de la muestra»: algunos módulos guardan y reusan salidas compartidas */
    function soltar(mu) { if (mu.cerrada) return; mu.cerrada = true; mu.nodos.forEach(function (n) { propios.delete(n); }); mu.nodos = []; }
    function limpiarMuestras() { muestrasVivas = muestrasVivas.filter(function (mu) { var v = viva(mu); if (!v) setTimeout(function () { soltar(mu); }, 3000); return v; }); return muestrasVivas; }
    /* silenciar todo lo demás: el volumen general del museo a 0 (la muestra sale por su propio camino) y los <audio>/<video> callados */
    function solo(si) {
      soloOn = !!si;
      var FA = window.FocineAudio, M = null; try { M = FA && FA.maestro ? FA.maestro() : null; } catch (e) {}
      if (soloOn) {
        if (M) { if (maestroAntes == null) maestroAntes = M.gain.value; M.gain.cancelScheduledValues(M.context.currentTime); M.gain.setTargetAtTime(0, M.context.currentTime, 0.05); }
        document.querySelectorAll('audio, video').forEach(function (m) { if (!m.muted && !m.__muestra) { m.muted = true; mediosCallados.push(m); } });
      } else {
        if (M) { M.gain.cancelScheduledValues(M.context.currentTime); M.gain.setTargetAtTime(maestroAntes == null ? 1 : maestroAntes, M.context.currentTime, 0.1); }
        maestroAntes = null;
        mediosCallados.forEach(function (m) { m.muted = false; }); mediosCallados = [];
      }
    }
    /* el museo a veces vuelve a subir su volumen (al reanudar el audio): mientras dure el solo, se vuelve a bajar */
    function sostenerSolo() {
      if (!soloOn) return;
      var FA = window.FocineAudio, M = null; try { M = FA && FA.maestro ? FA.maestro() : null; } catch (e) {}
      if (M && M.gain.value > 0.001) { M.gain.cancelScheduledValues(M.context.currentTime); M.gain.setTargetAtTime(0, M.context.currentTime, 0.05); }
    }
    function quien() {
      var st = ''; try { st = new Error().stack || ''; } catch (e) {}
      var lineas = st.split('\n').slice(2), primero = null;
      for (var i = 0; i < lineas.length; i++) {
        var m = /at (?:async )?(?:new )?([^\s(]+)(?: \[as [^\]]+\])? \((.*?):(\d+):\d+\)/.exec(lineas[i]) || /^\s*([^@\s]*)@(.*?):(\d+):\d+/.exec(lineas[i]);
        var nombre = m ? m[1].split('.').pop() : '', archivo = m ? m[2].split('/').pop().split('?')[0] : '';
        if (!m || /mar-depuracion|terminal-rendimiento/.test(archivo)) continue;
        if (!primero && archivo) primero = { nombre: nombre || '(sin nombre)', archivo: archivo };
        if (!nombre || nombre === 'Object' || /^</.test(nombre)) continue;
        if (NOMBRES[archivo + ':' + nombre]) return { nombre: nombre, archivo: archivo, bonito: NOMBRES[archivo + ':' + nombre] };
        if (GENERICAS.test(nombre)) continue;
        return { nombre: nombre, archivo: archivo, bonito: NOMBRES[nombre] || '' };
      }
      return primero || { nombre: '(desconocido)', archivo: '' };
    }
    function etiqueta(q) { return q.bonito || q.nombre; }
    function anotar(q) { var k = etiqueta(q) + '|' + q.archivo, r = recientes[k] || (recientes[k] = { q: q, n: 0, t: 0 }); r.n++; r.t = performance.now(); }
    function medidor(ctx) {
      if (analizador || !ctx || !ctx.createAnalyser) return;
      try { analizador = ctx.createAnalyser(); analizador.fftSize = 1024; datos = new Float32Array(analizador.fftSize); var mudo = ctx.createGain(); mudo.gain.value = 0; analizador.connect(mudo); mudo.connect(ctx.destination); } catch (e) { analizador = null; }
    }
    function instalar() {
      if (instalada) return; instalada = true;
      var OFF = window.OfflineAudioContext || window.webkitOfflineAudioContext;
      var SN = window.AudioScheduledSourceNode && AudioScheduledSourceNode.prototype;
      if (SN && SN.start) {
        var start0 = SN.start;
        SN.start = function (cuando) {
          var ctx = this.context;
          if (!(OFF && ctx instanceof OFF)) {                         /* lo que se graba aparte (radio) no suena todavía */
            var q = quien(), nodo = this, mu = propios.get(this), fin = function () { activos.delete(nodo); if (mu) { mu.fuentes.delete(nodo); mu.cambio = performance.now(); } };
            if (mu) { mu.fuentes.add(this); mu.cambio = performance.now(); mu.tuvo = true; }
            activos.set(nodo, { q: q, desde: Math.max(+cuando || 0, ctx.currentTime), ctx: ctx, bucle: !!this.loop, dur: this.buffer ? this.buffer.duration : 0, osc: this instanceof OscillatorNode });
            anotar(q); medidor(ctx);
            try { this.addEventListener('ended', fin); } catch (e) {}
          }
          return start0.apply(this, arguments);
        };
      }
      /* lo que se crea MIENTRAS se toca una muestra es de esa muestra */
      var BAC = (window.BaseAudioContext || window.AudioContext || {}).prototype;
      if (BAC) ['createGain', 'createOscillator', 'createBufferSource', 'createBiquadFilter', 'createStereoPanner', 'createPanner', 'createDelay', 'createConvolver',
        'createDynamicsCompressor', 'createWaveShaper', 'createConstantSource', 'createChannelMerger', 'createChannelSplitter'].forEach(function (k) {
        var f0 = BAC[k]; if (typeof f0 !== 'function') return;
        BAC[k] = function () { var nodo = f0.apply(this, arguments); if (enMuestra) try { propios.set(nodo, enMuestra); enMuestra.nodos.push(nodo); } catch (e) {} return nodo; };
      });
      var conn0 = AudioNode.prototype.connect;
      AudioNode.prototype.connect = function (dest) {
        try {
          if (dest && dest instanceof AudioNode) {
            var mio = propios.get(this), suyo = propios.get(dest);
            /* lo que se conecta DENTRO de una muestra también es de ella (aunque se haya creado después, p. ej. en un temporizador) */
            if (!mio && suyo && !suyo.cerrada) { propios.set(this, suyo); suyo.nodos.push(this); mio = suyo; }
            /* SOLO: la salida de la muestra va directo a las bocinas; lo demás está callado */
            if (mio && !suyo && soloOn && !(dest instanceof AudioDestinationNode) && !(OFF && this.context instanceof OFF)) {
              return conn0.call(this, busSolo(this.context));
            }
          }
        } catch (e) {}
        var r = conn0.apply(this, arguments);
        try { if (dest && dest instanceof AudioDestinationNode && !(OFF && this.context instanceof OFF)) { medidor(this.context); if (analizador && this !== analizador && analizador.context === this.context) conn0.call(this, analizador); } } catch (e) {}
        return r;
      };
      var play0 = HTMLMediaElement.prototype.play;
      HTMLMediaElement.prototype.play = function () { medios.add(this); anotar({ nombre: 'play', archivo: (this.currentSrc || this.src || '').split('/').pop().split('?')[0] || 'medio', bonito: (this.tagName === 'VIDEO' ? 'Video: ' : 'Audio: ') + ((this.currentSrc || this.src || '').split('/').pop().split('?')[0] || '(sin archivo)') }); return play0.apply(this, arguments); };
    }
    function nivel() {
      if (!analizador) return null;
      analizador.getFloatTimeDomainData(datos); var s = 0, p = 0;
      for (var i = 0; i < datos.length; i++) { var v = datos[i]; s += v * v; if (Math.abs(v) > p) p = Math.abs(v); }
      var rms = Math.sqrt(s / datos.length);
      return { db: rms > 1e-6 ? 20 * Math.log10(rms) : -120, pico: p };
    }
    function ahora() {
      var g = {}, t = performance.now();
      activos.forEach(function (a, nodo) {
        if (a.ctx.state === 'closed') { activos.delete(nodo); return; }
        if (!a.bucle && a.dur && a.ctx.currentTime > a.desde + a.dur + 0.5) { activos.delete(nodo); return; }   /* por si no llegó «ended» */
        var k = etiqueta(a.q) + '|' + a.q.archivo, e = g[k] || (g[k] = { nombre: etiqueta(a.q), fn: a.q.nombre, archivo: a.q.archivo, voces: 0, esperando: 0, bucle: false, desde: Infinity });
        if (a.ctx.currentTime < a.desde - 0.02) { e.esperando++; return; }
        e.voces++; e.bucle = e.bucle || a.bucle; e.desde = Math.min(e.desde, a.desde); e.ctx = a.ctx;
      });
      var L = Object.keys(g).map(function (k) { return g[k]; }).filter(function (e) { return e.voces || e.esperando; });
      medios.forEach(function (m) {
        if (!m.isConnected && m.paused) { medios.delete(m); return; }
        if (m.paused || m.ended) return;
        L.push({ nombre: (m.tagName === 'VIDEO' ? 'Video: ' : 'Audio: ') + ((m.currentSrc || m.src || '').split('/').pop().split('?')[0] || '?'), fn: m.tagName.toLowerCase(), archivo: m.muted ? 'silenciado' : 'volumen ' + Math.round(m.volume * 100) + '%', voces: 1, bucle: m.loop, medio: true });
      });
      document.querySelectorAll('iframe[src*="youtube"]').forEach(function (f) { if (f.offsetParent) L.push({ nombre: 'Video de YouTube (puede tener sonido)', fn: 'iframe', archivo: 'youtube', voces: 1, medio: true }); });
      L.sort(function (a, b) { return b.voces - a.voces || a.nombre.localeCompare(b.nombre); });
      var hace = Object.keys(recientes).map(function (k) { return recientes[k]; }).filter(function (r) { return t - r.t < 20000; }).sort(function (a, b) { return b.t - a.t; });
      return { ahora: L, recientes: hace, total: activos.size };
    }
    function ctxPrincipal() { try { return window.FocineAudio && FocineAudio.contexto ? FocineAudio.contexto() : null; } catch (e) { return null; } }
    function texto() {
      var A = ahora(), n = nivel(), c = ctxPrincipal(), L = ['SONIDOS · ' + new Date().toLocaleTimeString()];
      L.push('Motor: ' + (c ? c.state : 'sin crear') + ' · volumen de salida: ' + (n ? (n.db < -90 ? 'silencio' : n.db.toFixed(0) + ' dB (pico ' + (n.pico * 100).toFixed(0) + '%)') : '—'));
      L.push('', 'Suena ahora (' + A.ahora.length + '):');
      if (!A.ahora.length) L.push('  (nada)');
      A.ahora.forEach(function (e) { L.push('  ' + e.nombre + ' · ' + (e.medio ? e.archivo : e.voces + (e.voces === 1 ? ' voz' : ' voces') + (e.esperando ? ' (+' + e.esperando + ' en cola)' : '') + (e.bucle ? ' · en bucle' : '') + ' · ' + e.fn + ' @' + e.archivo)); });
      L.push('', 'Se oyó en los últimos 20 s:'); A.recientes.forEach(function (r) { L.push('  ' + etiqueta(r.q) + ' ×' + r.n + ' · hace ' + ((performance.now() - r.t) / 1000).toFixed(0) + ' s · ' + r.q.nombre + ' @' + r.q.archivo); });
      return L.join('\n');
    }
    return { instalar: instalar, ahora: ahora, nivel: nivel, texto: texto, contexto: ctxPrincipal, nombres: NOMBRES, etiqueta: etiqueta,
      tocarMuestra: tocarMuestra, viva: viva, pararMuestra: pararMuestra, muestras: limpiarMuestras, solo: solo, enSolo: function () { return soloOn; }, sostenerSolo: sostenerSolo };
  })();
  Escucha.instalar();

  var Panel = (function () {
    var RE_PRUEBA = /^(probar|completar|reiniciar|refrescar|forzar|simular|recalcular|rehacer|limpiar|jugar|demo|celebrar|lanzar|saltar)/i;
    var RE_ESTADO = /^(listo|lista|listas|disponible|activo|estado|total|cuantas|cuantos|version|horaTexto|horaPrueba|clima|calidad|nivel|fase)$/;
    var NO_GLOBALES = /^(AFRAME|THREE|YT|YTConfig|Hls|NAF|CANNON|Ammo|TWEEN|SalaPartes|MarDepuracion|webkit|on|__|_)/;
    var CLAVE_VISTO = 'mm-dep-visto', CLAVE_CONFIG = 'mm-dep-config';
    var raiz = null, abierto = false, pestana = 'fluidez', cache = null, reloj = null, fps = 0, cuadros = 0, tFps = 0, rafId = 0, cambiosConfig = {};

    /* ---------- descubrir ---------- */
    function esPesado(o) { return !o || o === window || o === document || o.nodeType || o.isObject3D || o.isMaterial || o.isTexture || o.isBufferGeometry || o.isVector3 || o.isColor || o.isMatrix4 || o instanceof Event; }
    function propias(o) {
      var out = [];
      try {
        Object.getOwnPropertyNames(o).forEach(function (k) {
          if (k[0] === '_' || k === 'constructor' || k === 'prototype' || k === 'length' || k === 'name' || k === 'caller' || k === 'arguments') return;
          var d = Object.getOwnPropertyDescriptor(o, k);
          if (d && 'value' in d) out.push([k, d.value]);
        });
      } catch (e) {}
      return out;
    }
    function params(fn) {
      try { var m = Function.prototype.toString.call(fn).match(/^[^(]*\(([^)]*)\)/); return m ? m[1].replace(/\/\*.*?\*\//g, '').split(',').map(function (x) { return x.trim().split('=')[0].trim(); }).filter(Boolean) : []; } catch (e) { return []; }
    }
    function tipo(nombre, fn) {
      if (RE_PRUEBA.test(nombre)) return 'prueba';
      if (RE_ESTADO.test(nombre) && fn.length === 0) return 'estado';
      return 'otra';
    }
    function modulo(nombre, obj, mods) {
      var fns = [];
      propias(obj).forEach(function (kv) {
        var k = kv[0], v = kv[1];
        if (typeof v === 'function') fns.push({ mod: nombre, nombre: k, fn: v, dueno: obj, tipo: tipo(k, v), params: params(v) });
        else if (v && typeof v === 'object' && !Array.isArray(v) && !esPesado(v) && Object.getPrototypeOf(v) === Object.prototype)
          propias(v).forEach(function (kv2) { if (typeof kv2[1] === 'function') fns.push({ mod: nombre + '.' + k, nombre: kv2[0], fn: kv2[1], dueno: v, tipo: tipo(kv2[0], kv2[1]), params: params(kv2[1]) }); });
      });
      if (fns.length) mods[nombre] = fns;
    }
    function globalesDelMuseo() {
      var limpias = {};
      try {
        var ifr = document.createElement('iframe'); ifr.style.display = 'none'; document.body.appendChild(ifr);
        Object.getOwnPropertyNames(ifr.contentWindow).forEach(function (k) { limpias[k] = 1; }); ifr.remove();
      } catch (e) {}
      return Object.getOwnPropertyNames(window).filter(function (k) {
        if (limpias[k] || NO_GLOBALES.test(k) || !/^[A-Z]/.test(k)) return false;
        var d = Object.getOwnPropertyDescriptor(window, k); return d && 'value' in d && d.value && (typeof d.value === 'object' || typeof d.value === 'function') && !esPesado(d.value);
      });
    }
    function descubrir() {
      var mods = {}, S = S3D(), sueltas = [];
      propias(S).forEach(function (kv) {
        var k = kv[0], v = kv[1];
        if (typeof v === 'function' && !/^[A-Z]/.test(k)) { sueltas.push({ mod: 'S3D', nombre: k, fn: v, dueno: S, tipo: tipo(k, v), params: params(v) }); return; }
        if (!v || (typeof v !== 'object' && typeof v !== 'function') || Array.isArray(v) || esPesado(v)) return;
        modulo(k, v, mods);
      });
      if (sueltas.length) mods.S3D = sueltas;
      var vistos = new Set(); Object.keys(mods).forEach(function (m) { mods[m].forEach(function (f) { vistos.add(f.fn); }); });
      globalesDelMuseo().forEach(function (g) {
        if (g === 'S3D') return;
        var v = window[g];
        var tmp = {}; modulo('window.' + g, v, tmp);
        var L = tmp['window.' + g]; if (!L) return;
        L = L.filter(function (f) { return !vistos.has(f.fn); });                 /* lo que ya está en S3D no se repite */
        if (L.length) mods['window.' + g] = L;
      });
      var claves = []; Object.keys(mods).forEach(function (m) { claves.push('#' + m); mods[m].forEach(function (f) { claves.push(f.mod + '.' + f.nombre); }); });
      var antes = null; try { antes = JSON.parse(localStorage.getItem(CLAVE_VISTO) || 'null'); } catch (e) {}
      var nuevas = {}, faltan = [];
      if (antes) {
        var setA = {}; antes.forEach(function (k) { setA[k] = 1; });
        var setH = {}; claves.forEach(function (k) { setH[k] = 1; if (!setA[k]) nuevas[k] = 1; });
        faltan = antes.filter(function (k) { return !setH[k]; });
      } else { try { localStorage.setItem(CLAVE_VISTO, JSON.stringify(claves)); } catch (e) {} }
      cache = { mods: mods, claves: claves, nuevas: nuevas, faltan: faltan, primera: !antes };
      return cache;
    }
    function marcarVisto() { if (!cache) return; try { localStorage.setItem(CLAVE_VISTO, JSON.stringify(cache.claves)); } catch (e) {} cache.nuevas = {}; cache.faltan = []; pintar(); boton(); }

    /* ---------- correr ---------- */
    function leerArgs(txt) {
      txt = (txt || '').trim(); if (!txt) return [];
      try { return JSON.parse('[' + txt.replace(/'/g, '"') + ']'); } catch (e) {}
      return txt.split(',').map(function (x) { x = x.trim(); if (/^-?\d+(\.\d+)?$/.test(x)) return +x; if (x === 'true') return true; if (x === 'false') return false; if (x === 'null') return null; return x.replace(/^['"]|['"]$/g, ''); });
    }
    function mostrar(v) {
      if (v === undefined) return '✓ hecho';
      if (typeof v === 'function') return 'ƒ ' + (v.name || 'función');
      if (v && typeof v === 'object') {
        if (esPesado(v)) return '[' + (v.type || v.constructor && v.constructor.name || 'objeto') + ']';
        var visto = [];
        try { return JSON.stringify(v, function (k, x) { if (x && typeof x === 'object') { if (visto.indexOf(x) >= 0 || esPesado(x)) return '…'; visto.push(x); } return typeof x === 'number' ? Math.round(x * 1000) / 1000 : x; }); } catch (e) { return String(v); }
      }
      return String(v);
    }
    function correr(f, txt, salida) {
      var r;
      try { r = f.fn.apply(f.dueno, leerArgs(txt)); }
      catch (e) { salida.textContent = '✖ ' + e.message; salida.className = 'mmdep-sal mmdep-mal'; return; }
      var poner = function (v) { var s = mostrar(v); salida.textContent = s.length > 400 ? s.slice(0, 400) + '…' : s; salida.className = 'mmdep-sal'; };
      if (r && typeof r.then === 'function') { salida.textContent = '…'; r.then(poner, function (e) { salida.textContent = '✖ ' + (e && e.message || e); salida.className = 'mmdep-sal mmdep-mal'; }); }
      else poner(r);
      pintarChip();
    }
    function leerEstado() {
      var out = [];
      Object.keys(cache.mods).forEach(function (m) {
        cache.mods[m].forEach(function (f) {
          if (f.tipo !== 'estado') return;
          var v; try { v = mostrar(f.fn.call(f.dueno)); } catch (e) { v = '✖ ' + e.message; }
          out.push([f.mod + '.' + f.nombre, v.length > 160 ? v.slice(0, 160) + '…' : v]);
        });
      });
      return out;
    }

    /* ---------- pintar ---------- */
    function h(tag, attrs, hijos) {
      var e = document.createElement(tag);
      if (attrs) Object.keys(attrs).forEach(function (k) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'on') Object.keys(attrs.on).forEach(function (ev) { e.addEventListener(ev, attrs.on[ev]); }); else e.setAttribute(k, attrs[k]); });
      (hijos || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
      return e;
    }
    function errores() { return S3D().ERRORES || []; }
    function filaFuncion(f) {
      var clave = f.mod + '.' + f.nombre, sal = h('div', { class: 'mmdep-sal' });
      var caja = f.params.length ? h('input', { type: 'text', class: 'mmdep-arg', placeholder: f.params.join(', '), 'aria-label': 'Datos para ' + clave }) : null;
      var b = h('button', { type: 'button', class: 'mmdep-run', title: 'Correr ' + clave, on: { click: function () { correr(f, caja && caja.value, sal); } } }, ['▶']);
      if (caja) caja.addEventListener('keydown', function (e) { if (e.key === 'Enter') b.click(); });
      return h('div', { class: 'mmdep-fn' + (cache.nuevas[clave] ? ' mmdep-nueva' : ''), 'data-busca': clave.toLowerCase() }, [
        h('div', { class: 'mmdep-fila' }, [b, h('code', { text: f.nombre + '(' + f.params.join(', ') + ')' }), cache.nuevas[clave] ? h('span', { class: 'mmdep-tag', text: 'nuevo' }) : null, caja]), sal]);
    }
    function bloqueModulo(m, abiertoPorDefecto) {
      var L = cache.mods[m], pr = L.filter(function (f) { return f.tipo === 'prueba'; }), otras = L.filter(function (f) { return f.tipo !== 'prueba'; });
      var nNuevas = L.filter(function (f) { return cache.nuevas[f.mod + '.' + f.nombre]; }).length;
      var d = h('details', { class: 'mmdep-mod', 'data-busca': m.toLowerCase() }, [
        h('summary', null, [h('strong', { text: m }), ' ', h('small', { text: pr.length + ' prueba' + (pr.length === 1 ? '' : 's') + ' · ' + L.length + ' funciones' }), cache.nuevas['#' + m] ? h('span', { class: 'mmdep-tag', text: 'módulo nuevo' }) : nNuevas ? h('span', { class: 'mmdep-tag', text: nNuevas + ' nueva' + (nNuevas > 1 ? 's' : '') }) : null])]);
      if (abiertoPorDefecto) d.open = true;
      pr.forEach(function (f) { d.appendChild(filaFuncion(f)); });
      if (otras.length) {
        var d2 = h('details', { class: 'mmdep-otras' }, [h('summary', { text: 'Otras (' + otras.length + ') — avanzado' })]);
        var lleno = false;
        d2.addEventListener('toggle', function () { if (d2.open && !lleno) { lleno = true; otras.forEach(function (f) { d2.appendChild(filaFuncion(f)); }); } });
        d.appendChild(d2);
      }
      return d;
    }
    function rapidas() {
      var V = hayVida(), E = hayEntorno(), cont = h('div', { class: 'mmdep-rapidas' });
      if (V) {
        var hp = V.horaPrueba ? V.horaPrueba() : null, val = hp != null ? hp : (new Date().getHours() + new Date().getMinutes() / 60);
        var et = h('span', { text: hp != null ? textoHora(hp) : 'real' });
        var r = h('input', { type: 'range', min: '0', max: '24', step: '0.25', value: String(val), 'aria-label': 'Hora de prueba' });
        r.addEventListener('input', function () { ponerHora(+r.value % 24); et.textContent = textoHora(+r.value % 24); });
        cont.appendChild(h('label', { class: 'mmdep-linea' }, ['🕐 Hora ', r, ' ', et, ' ', h('button', { type: 'button', on: { click: function () { ponerHora(null); et.textContent = 'real'; } } }, ['real'])]));
      }
      if (E) {
        var sel = h('select', { 'aria-label': 'Clima de prueba' }, [h('option', { value: '', text: '🌍 real' })].concat(CLIMAS.map(function (c) { var o = h('option', { value: c[0], text: c[1] }); if (climaPuesto === c[0]) o.selected = true; return o; })));
        sel.addEventListener('change', function () { ponerClima(sel.value || null); });
        cont.appendChild(h('label', { class: 'mmdep-linea' }, ['Clima ', sel]));
      }
      var P = S3D().Progreso;
      if (P) cont.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: function () { completar(); pintar(); } } }, ['✅ Completar sala']),
        h('button', { type: 'button', on: { click: function () { reiniciar(); pintar(); } } }, ['↺ Reiniciar sala'])]));
      return cont;
    }
    function infoGeneral() {
      var S = S3D(), mem = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) + ' MB' : '—';
      var nMods = Object.keys(cache.mods).length, nFn = 0, nPr = 0;
      Object.keys(cache.mods).forEach(function (m) { nFn += cache.mods[m].length; nPr += cache.mods[m].filter(function (f) { return f.tipo === 'prueba'; }).length; });
      var sala = (location.search.match(/[?&]sala=(\d+)/) || [])[1];
      return [['Página', SITIO ? location.pathname.split('/').pop() || 'index' : 'Sala ' + (sala || '?')],
        ['Cuadros por segundo', fps ? fps + ' fps' : 'midiendo…'], ['Memoria JS', mem],
        ['Módulos encontrados', nMods + ' (' + nFn + ' funciones, ' + nPr + ' de prueba)'],
        ['Errores / avisos', String(errores().length)],
        ['Ajustes de prueba guardados', S.CONFIG_PRUEBA ? Object.keys(S.CONFIG_PRUEBA).join(', ') : 'ninguno'],
        ['Navegador', navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 90)]];
    }
    function tabla(filas) { return h('table', { class: 'mmdep-tabla' }, filas.map(function (f) { return h('tr', null, [h('th', { text: f[0] }), h('td', { text: f[1] })]); })); }

    function pintarEstado(c) {
      c.appendChild(tabla(infoGeneral()));
      if (cache.faltan.length) c.appendChild(h('div', { class: 'mmdep-alerta' }, ['⚠ Antes estaban y ahora no aparecen (¿un archivo no cargó?): ', h('code', { text: cache.faltan.slice(0, 30).join(' · ') + (cache.faltan.length > 30 ? ' …' : '') })]));
      var est = leerEstado();
      if (est.length) { c.appendChild(h('h4', { text: 'Lo que responde cada parte' })); c.appendChild(tabla(est)); }
      c.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: copiarInforme } }, ['📋 Copiar informe']),
        h('button', { type: 'button', on: { click: pruebasMar } }, ['🧪 Correr pruebas de Mar']),
        h('button', { type: 'button', on: { click: function () { descubrir(); pintar(); } } }, ['🔄 Volver a revisar'])]));
    }
    function pintarNuevo(c) {
      if (cache.primera) { c.appendChild(h('p', { text: 'Es la primera vez que abres el panel en este equipo: ya tomé nota de todo lo que hay. Desde ahora, lo que se agregue al código aparecerá aquí solo.' })); return; }
      var ks = Object.keys(cache.nuevas).filter(function (k) { return k[0] !== '#'; });
      if (!ks.length && !cache.faltan.length) { c.appendChild(h('p', { text: 'Nada nuevo desde la última vez. Todo lo que estaba sigue ahí. ✅' })); return; }
      if (ks.length) {
        c.appendChild(h('p', { text: ks.length + ' cosa' + (ks.length > 1 ? 's' : '') + ' nueva' + (ks.length > 1 ? 's' : '') + ' desde la última vez:' }));
        var porMod = {};
        Object.keys(cache.mods).forEach(function (m) { cache.mods[m].forEach(function (f) { if (cache.nuevas[f.mod + '.' + f.nombre] || cache.nuevas['#' + m]) (porMod[m] = porMod[m] || []).push(f); }); });
        Object.keys(porMod).forEach(function (m) {
          c.appendChild(h('h4', { text: m + (cache.nuevas['#' + m] ? ' · módulo nuevo' : '') }));
          porMod[m].forEach(function (f) { c.appendChild(filaFuncion(f)); });
        });
      }
      if (cache.faltan.length) c.appendChild(h('div', { class: 'mmdep-alerta' }, ['⚠ Ya no aparecen: ', h('code', { text: cache.faltan.join(' · ') })]));
      c.appendChild(h('button', { type: 'button', on: { click: marcarVisto } }, ['✔ Marcar todo como visto']));
    }
    function pintarAcciones(c) {
      c.appendChild(rapidas());
      var busca = h('input', { type: 'search', class: 'mmdep-busca', placeholder: 'Buscar función o módulo…', 'aria-label': 'Buscar' });
      c.appendChild(busca);
      var lista = h('div');
      var ms = Object.keys(cache.mods).sort(function (a, b) {
        var pa = cache.mods[a].some(function (f) { return f.tipo === 'prueba'; }), pb = cache.mods[b].some(function (f) { return f.tipo === 'prueba'; });
        return pa !== pb ? (pa ? -1 : 1) : a.localeCompare(b);
      });
      ms.forEach(function (m) { lista.appendChild(bloqueModulo(m, false)); });
      c.appendChild(lista);
      busca.addEventListener('input', function () {
        var q = busca.value.trim().toLowerCase();
        lista.querySelectorAll('.mmdep-mod').forEach(function (d) {
          if (!q) { d.hidden = false; d.open = false; return; }
          var m = d.getAttribute('data-busca').indexOf(q) >= 0;
          if (!m) { var otras = d.querySelector('.mmdep-otras'); if (otras && !otras.open) otras.open = true; }
          var algunas = false;
          d.querySelectorAll('.mmdep-fn').forEach(function (f) { var ok = m || f.getAttribute('data-busca').indexOf(q) >= 0; f.hidden = !ok; algunas = algunas || ok; });
          d.hidden = !algunas && !m; d.open = algunas;
        });
      });
    }
    function pintarAjustes(c) {
      var CF = S3D().CONFIG; if (!CF) { c.appendChild(h('p', { text: 'Esta página no tiene CONFIG (solo las salas).' })); return; }
      var guardado = S3D().CONFIG_PRUEBA || {};
      c.appendChild(h('p', { class: 'mmdep-nota', text: 'Los cambios se aplican al momento, pero varias partes solo leen CONFIG al arrancar: para verlos completos usa «Guardar y recargar». Solo funciona con ?debug=1.' }));
      c.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: function () { var g = {}; try { g = JSON.parse(localStorage.getItem(CLAVE_CONFIG) || '{}'); } catch (e) {} Object.keys(cambiosConfig).forEach(function (k) { g[k] = cambiosConfig[k]; }); try { localStorage.setItem(CLAVE_CONFIG, JSON.stringify(g)); } catch (e) {} location.reload(); } } }, ['💾 Guardar y recargar']),
        h('button', { type: 'button', on: { click: function () { try { localStorage.removeItem(CLAVE_CONFIG); } catch (e) {} location.reload(); } } }, ['↺ Quitar lo guardado'])]));
      var busca = h('input', { type: 'search', class: 'mmdep-busca', placeholder: 'Buscar ajuste…', 'aria-label': 'Buscar ajuste' });
      c.appendChild(busca);
      var t = h('table', { class: 'mmdep-tabla' });
      Object.keys(CF).sort().forEach(function (k) {
        var v = CF[k], ctl;
        if (typeof v === 'function') return;
        var fijar = function (nv) { CF[k] = nv; cambiosConfig[k] = nv; tr.classList.add('mmdep-cambiado'); };
        if (typeof v === 'boolean') { ctl = h('input', { type: 'checkbox' }); ctl.checked = v; ctl.addEventListener('change', function () { fijar(ctl.checked); }); }
        else if (typeof v === 'number') { ctl = h('input', { type: 'number', step: 'any', value: String(v) }); ctl.addEventListener('change', function () { if (ctl.value !== '' && isFinite(+ctl.value)) fijar(+ctl.value); }); }
        else { var txt; try { txt = JSON.stringify(v); } catch (e) { return; } if (txt == null || txt.length > 300) return; ctl = h('input', { type: 'text', value: txt }); ctl.addEventListener('change', function () { try { fijar(JSON.parse(ctl.value)); ctl.classList.remove('mmdep-malo'); } catch (e) { ctl.classList.add('mmdep-malo'); } }); }
        var tr = h('tr', { 'data-busca': k.toLowerCase(), class: k in guardado ? 'mmdep-cambiado' : '' }, [h('th', { text: k }), h('td', null, [ctl])]);
        t.appendChild(tr);
      });
      c.appendChild(t);
      busca.addEventListener('input', function () { var q = busca.value.trim().toLowerCase(); t.querySelectorAll('tr').forEach(function (tr) { tr.hidden = q && tr.getAttribute('data-busca').indexOf(q) < 0; }); });
    }
    /* ---------- 🚀 Fluidez: la terminal de rendimiento (antes una ventana aparte, º / F9) ---------- */
    /* ---------- 🔊 Sonidos: lo que suena en este momento ---------- */
    var sonCaja = null;
    function pintarSonidos(c) {
      c.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: function (e) { copiar(Escucha.texto(), e.currentTarget); } } }, ['📋 Copiar']),
        h('small', { class: 'mmdep-nota', text: 'Se actualiza solo. Un sonido nuevo del código aparece con el nombre de su función.' })]));
      sonCaja = h('div'); c.appendChild(sonCaja); refrescarSonidos();
      c.appendChild(biblioteca());
    }
    /* ---------- biblioteca: todos los sonidos, con buscador y ▶ para oírlos ----------
       Cada archivo agrega los suyos a window.SONOTECA (solo con ?debug=1), casi siempre leyéndolos de sus propias
       listas: lo que se agregue a esas listas aparece solo. Además, cualquier función pública que empiece con
       «son» (sonAlgo) y no esté en la biblioteca aparece en «Encontrados solos». */
    function catalogo() {
      var L = (window.SONOTECA || []).slice(), ids = {};
      L.forEach(function (x) { ids[x.id] = 1; });
      L.push({ id: 'fondo-mp3', grupo: 'Archivos de audio', nombre: 'fondo.mp3 · «ambiente pueblo otoño-estorninos» (portada y salas.html)', tocar: function () {
        var a = new Audio('assets/audio/fondo/fondo.mp3'); a.__muestra = true; a.volume = 0.6; a.play().catch(function () {});
        var t = setTimeout(function () { a.pause(); }, 20000); return { parar: function () { clearTimeout(t); a.pause(); } }; } });
      if (!cache) try { descubrir(); } catch (e) {}
      if (cache) Object.keys(cache.mods).forEach(function (m) { cache.mods[m].forEach(function (f) {
        if (!/^son[A-Z]/.test(f.nombre) || f.params.length) return;
        var id = 'auto-' + f.mod + '.' + f.nombre; if (ids[id]) return;
        L.push({ id: id, grupo: 'Encontrados solos (sin registrar)', nombre: f.mod + '.' + f.nombre, tocar: function () { return f.fn.call(f.dueno); } });
      }); });
      return L;
    }
    /* ▶ toca la muestra; mientras suena el botón es ⏹ y la detiene */
    var botonesMuestra = [];
    function oir(x, b) {
      if (b.__mu && Escucha.viva(b.__mu)) { Escucha.pararMuestra(b.__mu); b.__mu = null; marcar(b, false); return; }
      var S = S3D().Sonido;
      if (S && S.nucleo && !S.nucleo() && !/^(fondo-mp3|portada-|port-|salas-|modo-|tut-)/.test(x.id)) { b.textContent = '🔇'; b.title = 'El sonido de la sala está apagado: enciéndelo (tecla M) y vuelve a intentar'; setTimeout(function () { marcar(b, false); }, 1500); return; }
      /* SILENCIO AUTOMÁTICO: al probar, la página se calla (antes de tocar, para que la muestra salga por su propio camino) */
      if (autoSilencio() && !Escucha.enSolo()) { Escucha.solo(true); soloAuto = true; pintarSilencio(); }
      try { b.__mu = Escucha.tocarMuestra(x); } catch (e) { b.textContent = '✖'; b.title = e.message; return; }
      if (botonesMuestra.indexOf(b) < 0) botonesMuestra.push(b);
      marcar(b, true);
    }
    function marcar(b, sonando) { b.textContent = sonando ? '⏹' : '▶'; b.title = sonando ? 'Detener' : 'Escuchar'; b.classList.toggle('mmdep-sonando', !!sonando); }
    function revisarBotones() {
      var vivas = Escucha.muestras(); Escucha.sostenerSolo();
      botonesMuestra = botonesMuestra.filter(function (b) { if (b.__mu && Escucha.viva(b.__mu)) return true; b.__mu = null; if (b.isConnected) marcar(b, false); return false; });
      /* ya no suena ninguna prueba: si el silencio lo puso la prueba (no el botón), la página vuelve a oírse */
      if (soloAuto && !vivas.length) { soloAuto = false; Escucha.solo(false); pintarSilencio(); }
    }
    var soloAuto = false, btnSilencio = null;
    function autoSilencio() { try { return localStorage.getItem('mm-dep-autosilencio') !== 'no'; } catch (e) { return true; } }
    function pintarSilencio() {
      if (!btnSilencio || !btnSilencio.isConnected) return;
      var on = Escucha.enSolo();
      btnSilencio.textContent = on ? (soloAuto ? '🔇 Página callada mientras pruebas — tocar para volver a oírla' : '🔊 Volver a oír los sonidos de la página') : '🔇 Silenciar los sonidos de la página (solo se oye lo que pruebo)';
      btnSilencio.classList.toggle('mmdep-sonando', on);
      btnSilencio.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    function pararMuestras() { Escucha.muestras().forEach(Escucha.pararMuestra); botonesMuestra.forEach(function (b) { b.__mu = null; marcar(b, false); }); botonesMuestra = []; }
    /* GRABACIONES REALES: qué sonido usa archivo de verdad (assets/audio/sonidos/<id>.mp3), cuál está hecho con código
       y cuál no suena porque le falta su grabación */
    var ACEPTA_REAL = /^(cot-|edi-|cli-trueno|tema-|paisaje-)/;
    var SOLO_REAL = /^(cot-(perros|gallo|murmullo|tos|risa|banda)$|edi-(crujir|rechinar|maullar|ronron)$|cli-trueno|tema-|paisaje-)/;
    var faltantes = {};
    function estadoReal(id, el) {
      var FA = window.FocineAudio; if (!ACEPTA_REAL.test(id) || !FA || !FA.existeReal) return;
      var archivo = 'assets/audio/sonidos/' + id + '.mp3';
      FA.existeReal(id).then(function (si) {
        if (si) { delete faltantes[id]; el.textContent = '🎙 grabación real'; el.className = 'mmdep-real mmdep-real--si'; return; }
        faltantes[id] = SOLO_REAL.test(id);
        el.textContent = SOLO_REAL.test(id) ? '⛔ sin grabación: no suena' : '🎛 hecho con código';
        el.title = (SOLO_REAL.test(id) ? 'Para que suene, pon el archivo ' : 'Para que suene real, pon el archivo ') + archivo;
        el.className = 'mmdep-real ' + (SOLO_REAL.test(id) ? 'mmdep-real--no' : 'mmdep-real--codigo');
      });
    }
    function listaFaltantes() {
      var ids = Object.keys(faltantes).sort();
      return 'Grabaciones para poner en assets/audio/sonidos/ (mp3, de preferencia mono, 44.1 kHz, volumen parejo):\n\n' +
        'SIN ELLAS NO SUENAN:\n' + ids.filter(function (k) { return faltantes[k]; }).map(function (k) { return '  ' + k + '.mp3'; }).join('\n') +
        '\n\nOPCIONALES (hoy suenan hechas con código):\n' + ids.filter(function (k) { return !faltantes[k]; }).map(function (k) { return '  ' + k + '.mp3'; }).join('\n');
    }
    function biblioteca() {
      var L = catalogo(), cont = h('div', { class: 'mmdep-biblio' });
      cont.appendChild(h('h4', { text: '🎧 Biblioteca de sonidos (' + L.length + ')' }));
      var S = S3D().Sonido;
      if (S && S.nucleo && !S.nucleo()) cont.appendChild(h('div', { class: 'mmdep-alerta' }, ['El sonido de la sala está apagado o aún no arranca: haz clic en la sala o pulsa M para encenderlo. ',
        S.alternar ? h('button', { type: 'button', on: { click: function () { try { S.iniciar && S.iniciar(); S.alternar(); } catch (e) {} setTimeout(pintar, 400); } } }, ['🔈 Encender']) : null]));
      var busca = h('input', { type: 'search', class: 'mmdep-busca', placeholder: 'Buscar sonido (tren, campana, lluvia, piano…)', 'aria-label': 'Buscar sonido' });
      /* botón grande: calla la página (música, ambiente, lluvia, gente, videos…) y deja oír solo las pruebas */
      btnSilencio = h('button', { type: 'button', class: 'mmdep-silencio', on: { click: function () {
        var on = !Escucha.enSolo(); soloAuto = false; Escucha.solo(on); pintarSilencio();
      } } });
      cont.appendChild(btnSilencio); pintarSilencio();
      var auto = h('input', { type: 'checkbox' }); auto.checked = autoSilencio();
      auto.addEventListener('change', function () { try { localStorage.setItem('mm-dep-autosilencio', auto.checked ? 'si' : 'no'); } catch (e) {} });
      cont.appendChild(h('label', { class: 'mmdep-linea mmdep-solo' }, [auto, ' Al tocar ▶, callar la página sola mientras suena la prueba']));
      cont.appendChild(h('div', { class: 'mmdep-linea' }, [busca, h('button', { type: 'button', on: { click: pararMuestras } }, ['⏹ Parar todas']),
        h('button', { type: 'button', title: 'Copia la lista de archivos de audio que faltan', on: { click: function (e) { copiar(listaFaltantes(), e.currentTarget); } } }, ['📋 Grabaciones que faltan'])]));
      var grupos = {}, orden = [];
      L.forEach(function (x) { if (!grupos[x.grupo]) { grupos[x.grupo] = []; orden.push(x.grupo); } grupos[x.grupo].push(x); });
      var lista = h('div');
      orden.forEach(function (g) {
        var d = h('details', { class: 'mmdep-mod', open: '' }, [h('summary', null, [h('strong', { text: g }), ' ', h('small', { text: grupos[g].length + '' })])]);
        grupos[g].forEach(function (x) {
          var b = h('button', { type: 'button', class: 'mmdep-run', title: 'Escuchar' }, ['▶']);
          b.addEventListener('click', function () { oir(x, b); });
          var est = h('small', { class: 'mmdep-real' });
          d.appendChild(h('div', { class: 'mmdep-fn', 'data-busca': (x.nombre + ' ' + g + ' ' + x.id).toLowerCase() }, [h('div', { class: 'mmdep-fila' }, [b, h('span', { text: x.nombre }), est])]));
          estadoReal(x.id, est);
        });
        lista.appendChild(d);
      });
      cont.appendChild(lista);
      busca.addEventListener('input', function () {
        var q = busca.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
        lista.querySelectorAll('details').forEach(function (d) {
          var alguno = false;
          d.querySelectorAll('.mmdep-fn').forEach(function (f) { var ok = !q || f.getAttribute('data-busca').normalize('NFD').replace(/[\u0300-\u036f]/g, '').indexOf(q) >= 0; f.hidden = !ok; alguno = alguno || ok; });
          d.hidden = !alguno;
        });
      });
      return cont;
    }
    function refrescarSonidos() {
      if (!sonCaja) return;
      var A = Escucha.ahora(), n = Escucha.nivel(), ctx = Escucha.contexto(), S = S3D().Sonido, sala = S && S.nucleo ? (S.nucleo() ? 'encendido' : 'apagado o silenciado') : null;
      sonCaja.innerHTML = '';
      var pct = n ? Math.max(0, Math.min(100, (n.db + 60) / 60 * 100)) : 0;
      sonCaja.appendChild(tabla([['Motor de sonido', ctx ? (ctx.state === 'running' ? 'sonando' : ctx.state === 'suspended' ? 'en pausa (falta un clic o toque)' : ctx.state) : 'aún no se crea']]
        .concat(sala ? [['Sonido de la sala', sala]] : [])
        .concat([['Volumen de salida', n ? (n.db < -90 ? 'silencio' : n.db.toFixed(0) + ' dB · pico ' + (n.pico * 100).toFixed(0) + '%') : '—']])));
      sonCaja.appendChild(h('div', { class: 'mmdep-vu' }, [h('i', { style: 'width:' + pct.toFixed(0) + '%;background:' + (n && n.pico > 0.95 ? '#e05252' : pct > 75 ? '#d9a43a' : '#3fb96b') })]));
      sonCaja.appendChild(h('h4', { text: 'Suena ahora (' + A.ahora.length + ')' }));
      if (!A.ahora.length) sonCaja.appendChild(h('p', { class: 'mmdep-nota', text: 'Nada en este momento.' }));
      A.ahora.forEach(function (e) {
        sonCaja.appendChild(h('div', { class: 'mmdep-son' }, [
          h('strong', { text: '🔊 ' + e.nombre }),
          h('small', { text: e.medio ? e.archivo : e.voces + (e.voces === 1 ? ' voz' : ' voces') + (e.esperando ? ' (+' + e.esperando + ' en cola)' : '') + (e.bucle ? ' · en bucle' : '') + (e.ctx && isFinite(e.desde) ? ' · desde hace ' + Math.max(0, e.ctx.currentTime - e.desde).toFixed(0) + ' s' : '') }),
          h('code', { text: e.fn + ' @' + e.archivo })]));
      });
      if (A.recientes.length) {
        sonCaja.appendChild(h('h4', { text: 'Se oyó en los últimos 20 s' }));
        sonCaja.appendChild(tabla(A.recientes.map(function (r) { return [Escucha.etiqueta(r.q) + ' ×' + r.n, 'hace ' + ((performance.now() - r.t) / 1000).toFixed(0) + ' s · ' + r.q.nombre + ' @' + r.q.archivo]; })));
      }
    }
    var fluPausa = false, fluPre = null;
    function perf() { var P = S3D().Perf; return P && P.activo && P.texto ? P : null; }
    function pintarFluidez(c) {
      var P = perf();
      if (!P) { c.appendChild(h('p', { text: 'La medición de fluidez solo existe dentro de una sala (con ?debug=1).' })); return; }
      c.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: function (e) { fluPausa = !fluPausa; e.currentTarget.textContent = fluPausa ? '▶ Seguir' : '⏸ Pausar'; } } }, [fluPausa ? '▶ Seguir' : '⏸ Pausar']),
        h('button', { type: 'button', on: { click: function () { if (P.limpiar) P.limpiar(); refrescarFluidez(); } } }, ['🧹 Limpiar']),
        h('button', { type: 'button', on: { click: function (e) { copiar(P.texto(), e.currentTarget); } } }, ['📋 Copiar informe'])]));
      fluPre = h('pre', { class: 'mmdep-pre' }); c.appendChild(fluPre); refrescarFluidez();
    }
    function refrescarFluidez() { var P = perf(); if (fluPre && P && !fluPausa) fluPre.textContent = P.texto(); }

    /* ---------- ⚠ Errores: los repetidos se juntan en una sola línea (×N) ---------- */
    function agrupados() {
      var g = {}, orden = [];
      errores().forEach(function (x) { var k = x.tipo + '|' + x.msg + '|' + x.donde; if (!g[k]) { g[k] = { tipo: x.tipo, msg: x.msg, donde: x.donde, n: 0, t0: x.t, t: x.t }; orden.push(k); } g[k].n++; g[k].t = x.t; });
      return orden.map(function (k) { return g[k]; }).sort(function (a, b) { return b.t - a.t; });
    }
    function textoErrores() {
      var G = agrupados();
      return G.length ? G.map(function (x) { return '[' + x.tipo + (x.n > 1 ? ' ×' + x.n + ', de ' + x.t0 + ' s a ' + x.t + ' s' : ' · ' + x.t + ' s') + (x.donde ? ' · ' + x.donde : '') + '] ' + x.msg; }).join('\n') : 'Sin errores.';
    }
    var errPintados = -1;
    function pintarErrores(c) {
      var E = errores(), G = agrupados(); errPintados = E.length;
      if (!E.length) { c.appendChild(h('p', { text: 'Sin errores ni avisos desde que abrió la página. ✅' })); return; }
      c.appendChild(h('div', { class: 'mmdep-linea' }, [
        h('button', { type: 'button', on: { click: function (e) { copiar(textoErrores(), e.currentTarget); } } }, ['📋 Copiar errores']),
        h('button', { type: 'button', on: { click: function () { E.length = 0; pintar(); } } }, ['🧹 Limpiar']),
        h('small', { class: 'mmdep-nota', text: E.length + ' en total · ' + G.length + ' distintos' })]));
      G.forEach(function (x) {
        c.appendChild(h('div', { class: 'mmdep-err mmdep-err--' + x.tipo }, [
          h('small', { text: (x.n > 1 ? '×' + x.n + ' · ' + x.t0 + '–' + x.t + ' s' : x.t + ' s') + ' · ' + x.tipo + (x.donde ? ' · ' + x.donde : '') }),
          h('div', { class: 'mmdep-errtxt', text: x.msg }),
          h('button', { type: 'button', class: 'mmdep-mini', title: 'Copiar este error', on: { click: function (e) { copiar('[' + x.tipo + (x.donde ? ' · ' + x.donde : '') + (x.n > 1 ? ' ×' + x.n : '') + '] ' + x.msg, e.currentTarget); } } }, ['📋'])]));
      });
    }
    function copiar(t, b) {
      var antes = b ? b.textContent : '';
      var ok = function () { if (b) { b.textContent = '✓ Copiado'; setTimeout(function () { b.textContent = antes; }, 1400); } };
      var viejo = function () {                                       /* sin ventana de diálogo: no detiene la sala */
        var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0';
        document.body.appendChild(ta); ta.select(); var hecho = false; try { hecho = document.execCommand('copy'); } catch (e) {} ta.remove();
        if (hecho) ok(); else if (b) { b.textContent = '✖ No se pudo copiar'; setTimeout(function () { b.textContent = antes; }, 1800); }
      };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, viejo); else viejo();
    }
    function pintar() {
      if (!raiz || !abierto) return;
      var cuerpo = raiz.querySelector('.mmdep-cuerpo'), y = cuerpo.scrollTop;
      cuerpo.innerHTML = '';
      if (pestana !== 'fluidez') fluPre = null;
      if (pestana !== 'sonidos') sonCaja = null;
      raiz.classList.toggle('mmdep--ancho', pestana === 'fluidez');
      ({ sonidos: pintarSonidos, fluidez: pintarFluidez, estado: pintarEstado, nuevo: pintarNuevo, acciones: pintarAcciones, ajustes: pintarAjustes, errores: pintarErrores })[pestana](cuerpo);
      cuerpo.scrollTop = y;
      etiquetas();
    }
    function etiquetas() {
      if (!raiz) return;
      var n = Object.keys(cache ? cache.nuevas : {}).length + (cache ? cache.faltan.length : 0), e = errores().length;
      raiz.querySelector('[data-p="nuevo"]').textContent = '🆕 Lo nuevo' + (n ? ' (' + n + ')' : '');
      raiz.querySelector('[data-p="errores"]').textContent = '⚠ Errores' + (e ? ' (' + e + ')' : '');
      raiz.querySelectorAll('.mmdep-tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.getAttribute('data-p') === pestana ? 'true' : 'false'); });
    }
    var CSS = '.mmdep{position:fixed;right:12px;top:12px;z-index:2147483600;width:min(440px,94vw);max-height:calc(100vh - 24px);display:flex;flex-direction:column;background:#14161c;color:#e8e8ec;border:1px solid #3a3f4c;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.55);font:13px/1.4 system-ui,sans-serif}' +
      '.mmdep *{box-sizing:border-box}.mmdep button,.mmdep input,.mmdep select{font:inherit;color:inherit;background:#232733;border:1px solid #444b5c;border-radius:6px;padding:3px 8px}.mmdep button{cursor:pointer}.mmdep button:hover{background:#2f3545}' +
      '.mmdep button:focus-visible,.mmdep input:focus-visible,.mmdep summary:focus-visible{outline:2px solid #7cc4ff;outline-offset:1px}' +
      '.mmdep-cab{display:flex;align-items:center;gap:8px;padding:8px 10px;border-bottom:1px solid #2c313c}.mmdep-cab strong{flex:1}' +
      '.mmdep-tabs{display:flex;flex-wrap:wrap;gap:4px;padding:6px 10px;border-bottom:1px solid #2c313c}.mmdep-tabs button[aria-selected=true]{background:#3b6ea8;border-color:#5a8fd0}' +
      '.mmdep-cuerpo{overflow:auto;padding:10px;flex:1}.mmdep-tabla{width:100%;border-collapse:collapse;margin:6px 0}.mmdep-tabla th{text-align:left;font-weight:600;color:#aab;padding:3px 6px 3px 0;vertical-align:top;width:42%;word-break:break-word}.mmdep-tabla td{padding:3px 0;word-break:break-word;font-family:ui-monospace,monospace;font-size:12px}' +
      '.mmdep-tabla input[type=text],.mmdep-tabla input[type=number]{width:100%}.mmdep-cambiado th{color:#ffd27a}.mmdep-malo{border-color:#e05252!important}' +
      '.mmdep-linea{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0}.mmdep-linea input[type=range]{flex:1;min-width:120px}.mmdep-rapidas{padding:6px 8px;margin-bottom:8px;background:#1b1e27;border-radius:8px}' +
      '.mmdep-busca{width:100%;margin:4px 0 8px}.mmdep-mod{border:1px solid #2c313c;border-radius:8px;margin:5px 0;padding:4px 8px}.mmdep-mod summary{cursor:pointer}.mmdep-mod small{color:#99a}' +
      '.mmdep-otras{margin:6px 0 2px}.mmdep-otras summary{color:#99a;cursor:pointer}.mmdep-fn{padding:4px 0;border-top:1px dashed #2a2e38}.mmdep-fila{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.mmdep-fila code{font-size:12px;word-break:break-all}' +
      '.mmdep-arg{flex:1;min-width:110px;font-size:12px!important}.mmdep-run{padding:1px 8px!important;background:#24563a!important;border-color:#3b8a5c!important}' +
      '.mmdep-sal{font-family:ui-monospace,monospace;font-size:11.5px;color:#9fd8a8;white-space:pre-wrap;word-break:break-word}.mmdep-sal:empty{display:none}.mmdep-mal{color:#ff8a8a}' +
      '.mmdep-tag{background:#c9a227;color:#111;border-radius:999px;padding:0 7px;font-size:11px;font-weight:700;margin-left:4px}.mmdep-nueva{background:rgba(201,162,39,.08)}' +
      '.mmdep-alerta{background:#3a2020;border:1px solid #7a3a3a;border-radius:8px;padding:6px 8px;margin:6px 0}.mmdep-nota{color:#aab;font-size:12px}.mmdep h4{margin:10px 0 4px;font-size:13px;color:#cfd6ff}' +
      '.mmdep-err{border-left:3px solid #e05252;padding:4px 8px;margin:5px 0;background:#1d1a1f;word-break:break-word}.mmdep-err--aviso{border-color:#d9a43a}.mmdep-err small{color:#99a}' +
      '.mmdep-vu{height:8px;background:#232733;border-radius:4px;overflow:hidden;margin:2px 0 6px}.mmdep-vu i{display:block;height:100%;transition:width .2s}' +
      '.mmdep-son{padding:5px 8px;margin:4px 0;background:#1b1e27;border-radius:6px;display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline}.mmdep-son small{color:#aab}.mmdep-son code{font-size:11px;color:#8aa;margin-left:auto}' +
      '.mmdep-sonando{background:#8a2a2a!important;border-color:#c04848!important}.mmdep-solo{padding:6px 8px;background:#1f2a3a;border-radius:8px;cursor:pointer}' +
      '.mmdep-silencio{display:block;width:100%;margin:6px 0;padding:9px 10px!important;font-weight:700!important;text-align:left;background:#1f2a3a!important;border-color:#3b5a85!important}' +
      '.mmdep-fila>span{flex:1;min-width:0}.mmdep-real{margin-left:auto;font-size:11px;padding:0 6px;border-radius:999px;white-space:nowrap}.mmdep-real--si{background:#1f5134;color:#bff0cf}.mmdep-real--no{background:#5a2222;color:#ffc9c9}.mmdep-real--codigo{background:#2c3242;color:#c3c9d8}' +
      '.mmdep--ancho{width:min(780px,96vw)}.mmdep-pre{margin:0;font:12px/1.35 ui-monospace,Consolas,monospace;color:#7dffa8;white-space:pre-wrap;word-break:break-word}' +
      '.mmdep-err{position:relative;padding-right:34px!important}.mmdep-mini{position:absolute;top:4px;right:4px;padding:0 5px!important;font-size:12px!important}.mmdep-errtxt{user-select:text}' +
      '.mmdep-boton{position:fixed;left:8px;top:50%;z-index:2147483599;width:34px;height:34px;border-radius:50%;border:1px solid #444b5c;background:rgba(20,22,28,.75);color:#fff;font-size:16px;cursor:pointer;opacity:.6}.mmdep-boton:hover,.mmdep-boton:focus-visible{opacity:1}' +
      '.mmdep-boton[data-n]:after{content:attr(data-n);position:absolute;top:-8px;left:26px;white-space:nowrap;background:#c9a227;color:#111;border-radius:999px;font:700 10px system-ui;padding:1px 5px}';
    var btn = null;
    function boton() {
      if (!btn) {
        var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
        btn = h('button', { type: 'button', class: 'mmdep-boton', title: 'Panel de depuración (Ctrl+Shift+D)', 'aria-label': 'Abrir el panel de depuración', on: { click: function () { alternar(); } } }, ['🛠']);
        document.body.appendChild(btn);
      }
      var n = cache ? Object.keys(cache.nuevas).length + cache.faltan.length : 0, e = errores().length;
      if (n || e) btn.setAttribute('data-n', (n ? '🆕' + n : '') + (n && e ? ' ' : '') + (e ? '⚠' + e : '')); else btn.removeAttribute('data-n');
    }
    function medirFps(t) { cuadros++; if (t - tFps >= 1000) { fps = Math.round(cuadros * 1000 / (t - tFps)); cuadros = 0; tFps = t; } if (abierto) rafId = requestAnimationFrame(medirFps); }
    function abrir(p) {
      boton();
      if (p) pestana = p;
      if (!raiz) {
        raiz = h('section', { class: 'mmdep', role: 'dialog', 'aria-label': 'Panel de depuración' }, [
          h('div', { class: 'mmdep-cab' }, [h('strong', { text: '🛠 Depuración' }), h('small', { text: 'Ctrl+Shift+D' }), h('button', { type: 'button', 'aria-label': 'Cerrar', on: { click: cerrar } }, ['✕'])]),
          h('div', { class: 'mmdep-tabs', role: 'tablist' }, [['fluidez', '🚀 Fluidez'], ['sonidos', '🔊 Sonidos'], ['estado', '📊 Estado'], ['nuevo', '🆕 Lo nuevo'], ['acciones', '▶ Pruebas'], ['ajustes', '⚙ Ajustes'], ['errores', '⚠ Errores']].map(function (x) {
            return h('button', { type: 'button', role: 'tab', 'data-p': x[0], on: { click: function () { pestana = x[0]; pintar(); } } }, [x[1]]); })),
          h('div', { class: 'mmdep-cuerpo' })]);
        /* lo que se escribe aquí no mueve a la persona en la sala (W, A, S, D, flechas…) */
        ['keydown', 'keyup', 'keypress'].forEach(function (ev) { raiz.addEventListener(ev, function (e) { if (e.key === 'Escape' && ev === 'keydown') cerrar(); e.stopPropagation(); }); });
        document.body.appendChild(raiz);
      }
      raiz.hidden = false; abierto = true;
      descubrir(); pintar(); boton();
      tFps = performance.now(); cuadros = 0; cancelAnimationFrame(rafId); rafId = requestAnimationFrame(medirFps);
      clearInterval(reloj);
      var vuelta = 0;
      reloj = setInterval(function () {
        if (!abierto) return;
        vuelta++;
        if (pestana === 'fluidez') { if (vuelta % 2 === 0) refrescarFluidez(); }
        else if (pestana === 'sonidos') { refrescarSonidos(); revisarBotones(); }   /* cada 1.4 s: armar el texto también cuesta */
        else if (pestana === 'errores') { if (errores().length !== errPintados) pintar(); }
        else if (pestana === 'estado' && vuelta % 3 === 0 && !(raiz.contains(document.activeElement) && document.activeElement.tagName !== 'BUTTON')) pintar();
        if (vuelta % 2 === 0) { etiquetas(); boton(); }
      }, 700);
    }
    function cerrar() { if (raiz) raiz.hidden = true; abierto = false; clearInterval(reloj); cancelAnimationFrame(rafId); pararMuestras(); if (Escucha.enSolo()) Escucha.solo(false); soloAuto = false; }   /* al cerrar: nada de prueba sonando y todo se vuelve a oír */
    function alternar(p) { if (abierto && (!p || p === pestana)) cerrar(); else abrir(p); }

    function informe() {
      if (!cache) descubrir();
      var L = ['INFORME DE DEPURACIÓN · ' + new Date().toLocaleString(), location.href, ''];
      infoGeneral().forEach(function (f) { L.push(f[0] + ': ' + f[1]); });
      L.push('', '— Estado —'); leerEstado().forEach(function (f) { L.push(f[0] + ' = ' + f[1]); });
      if (Object.keys(cache.nuevas).length) L.push('', '— Nuevo desde la última vez —', Object.keys(cache.nuevas).join(', '));
      if (cache.faltan.length) L.push('', '— Ya no aparecen —', cache.faltan.join(', '));
      L.push('', '— Errores (' + errores().length + ') —', textoErrores());
      L.push('', Escucha.texto());
      if (perf()) L.push('', perf().texto());
      L.push('', '— Módulos —'); Object.keys(cache.mods).sort().forEach(function (m) { L.push(m + ': ' + cache.mods[m].map(function (f) { return f.nombre; }).join(', ')); });
      return L.join('\n');
    }
    function copiarInforme(ev) { copiar(informe(), ev && ev.currentTarget); }
    function pruebasMar() {
      if (window.Mar && window.Mar.resultadoPruebas) delete window.Mar.resultadoPruebas;
      var sc = document.createElement('script'); sc.src = 'assets/js/sala-3d/interfaz/mar-pruebas.js?' + Date.now(); document.head.appendChild(sc);
    }

    document.addEventListener('keydown', function (e) { if (e.ctrlKey && e.shiftKey && (e.key === 'D' || e.key === 'd')) { e.preventDefault(); alternar(); } }, true);
    /* al cargar: botón 🛠 y, si hay cosas nuevas o que faltan, se avisa con el numerito (se revisa ya con la sala armada) */
    function alInicio() { try { descubrir(); boton(); if (Object.keys(cache.nuevas).length || cache.faltan.length) console.info('[Depuración] Hay ' + Object.keys(cache.nuevas).length + ' cosas nuevas y ' + cache.faltan.length + ' que faltan: Ctrl+Shift+D'); } catch (e) {} }
    if (document.readyState === 'complete') setTimeout(alInicio, 4000); else window.addEventListener('load', function () { setTimeout(alInicio, 6000); });
    return { abrir: abrir, cerrar: cerrar, alternar: alternar, informe: informe, descubrir: descubrir };
  })();

  regla('dep-sonidos', function (q) { return /^(que sonidos (se oyen|suenan|hay)( ahora)?|que se oye|que se escucha|sonidos activos|panel de sonidos)$/.test(q); }, function () {
    Panel.abrir('sonidos');
    return { r: '<p>🔊 Abrí la pestaña «Sonidos» del panel: ahí ves qué suena en este momento y qué parte del código lo pidió.</p>', noGuardar: true };
  }, true);

  regla('dep-panel-completo', function (q) { return /^(panel (completo|de depuracion completo)|diagnostico|haz (un )?diagnostico|revisa todo|que hay de nuevo|lo nuevo|errores|ver errores|informe de depuracion)$/.test(q); }, function (q) {
    Panel.abrir(/nuevo/.test(q) ? 'nuevo' : /error/.test(q) ? 'errores' : 'estado');
    return { r: '<p>🛠 Abrí el panel de depuración. Se arma solo con todo lo que tiene la sala, así que lo nuevo aparece sin tocar el código (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>D</kbd> también lo abre).</p>', noGuardar: true };
  }, true);

  window.MarDepuracion = { escucha: Escucha, hora: ponerHora, clima: ponerClima, completar: completar, reiniciar: reiniciar, quitar: quitarTodo, panel: Panel };
  try { console.info('[Mar] Modo depuración listo: dile a Mar «modo depuración».'); } catch (e) {}
})();
