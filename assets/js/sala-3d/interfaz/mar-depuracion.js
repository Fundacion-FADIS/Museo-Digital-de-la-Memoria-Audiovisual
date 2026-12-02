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

  MP.vocabulario('depuracion depurar debug completa completar completala marca todo reinicia reiniciar borra progreso amanecer atardecer mediodia ' +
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
    var op = [{ txt: '✅ Completar la sala (' + avance + ')', fn: function () { return completar() ? { r: '<p>✅ Sala completa: marqué todas las obras como vistas.</p>' } : { r: '<p>No pude completar la sala.</p>' }; } },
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

  window.MarDepuracion = { hora: ponerHora, clima: ponerClima, completar: completar, reiniciar: reiniciar, quitar: quitarTodo };
  try { console.info('[Mar] Modo depuración listo: dile a Mar «modo depuración».'); } catch (e) {}
})();
