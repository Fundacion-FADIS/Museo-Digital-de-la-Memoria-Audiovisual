/* escena/atmosfera.js
   ATMÓSFERA: motas de polvo en la luz y balanceo natural al caminar
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 3274–3393).
   Comparte con otros archivos: iniciarAtmosfera.
   Usa de otros archivos: pocoMovimiento, CONFIG, ESTA_TACTIL, Museo, Sonido.
   Se leen siempre al día desde S3D: MODO, Vida, Gama, Entorno.
*/
SalaPartes.parte('escena/atmosfera', function* (S3D) {
  'use strict';
  S3D.iniciarAtmosfera = iniciarAtmosfera;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var pocoMovimiento = S3D.pocoMovimiento;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Sonido = S3D.Sonido;

  /* ======================================================================
     ATMÓSFERA: motas de polvo en la luz y balanceo natural al caminar
     (con pasos sonoros). Muy ligero: un solo dibujo para todo el polvo.
     ====================================================================== */
  function iniciarAtmosfera(escena) {
    var reducido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var camEl = escena.camera && escena.camera.el;
    var jugador = document.getElementById('player');
    if (!camEl || !jugador) return;

    // --- Polvo ---
    var N = ESTA_TACTIL ? 160 : 320, R = 9, H = 7;
    var pos = new Float32Array(N * 3), vel = new Float32Array(N * 3);
    for (var i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * R * 2;
      pos[i * 3 + 1] = Math.random() * H;
      pos[i * 3 + 2] = (Math.random() - 0.5) * R * 2;
      vel[i * 3] = (Math.random() - 0.5) * 0.05;
      vel[i * 3 + 1] = (Math.random() - 0.3) * 0.03;
      vel[i * 3 + 2] = (Math.random() - 0.5) * 0.05;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var cv = document.createElement('canvas'); cv.width = cv.height = 64;
    var c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.4, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    var mat = new THREE.PointsMaterial({
      size: 0.06, map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false,
      opacity: 0.55, blending: THREE.AdditiveBlending,
      color: new THREE.Color(S3D.MODO === 'digital' ? '#7fe9df' : '#ffdcae'), sizeAttenuation: true
    });
    S3D.Vida.polvo(mat);                        // el polvo toma el tono de la hora
    var polvo = new THREE.Points(geo, mat);
    polvo.frustumCulled = false;
    polvo.raycast = function () {};
    escena.object3D.add(polvo);

    // --- Balanceo y pasos ---
    var anterior = new THREE.Vector3(), actual = new THREE.Vector3(), centro = new THREE.Vector3();
    jugador.object3D.getWorldPosition(anterior);
    var fase = 0, amplitud = 0, ultimoSigno = 1, suelo = 0;
    var rend = escena.systems && escena.systems.rendimiento, escalaVista = 1, acumPolvo = 0, turno = false;

    if (AFRAME.components['mm-atmosfera']) return;
    AFRAME.registerComponent('mm-atmosfera', {
      tick: function (t, dt) {
        if (!dt) return;
        var s = Math.min(dt, 50) / 1000;
        jugador.object3D.getWorldPosition(actual);
        var dx = actual.x - anterior.x, dz = actual.z - anterior.z;
        var saltoGrande = dx * dx + dz * dz > 1;          // teletransporte del recorrido guiado
        var rapidez = saltoGrande ? 0 : Math.sqrt(dx * dx + dz * dz) / s;
        anterior.copy(actual);

        // Balanceo: sube y baja con cada paso, se detiene suave
        var meta = Math.min(1, rapidez / 5);
        amplitud += (meta - amplitud) * Math.min(1, s * 6);
        if (Museo.enEntrada) {
          /* la entrada de cine mueve la cámara: el balanceo espera */
        } else if (!reducido && !pocoMovimiento() && amplitud > 0.02) {
          fase += s * (5.2 + rapidez * 0.55);
          var y = Math.sin(fase * 2) * 0.045 * amplitud;
          camEl.object3D.position.y = y;
          camEl.object3D.position.x = Math.cos(fase) * 0.025 * amplitud;
        } else if (camEl.object3D.position.y !== 0 && !(typeof S3D.Entorno !== 'undefined' && S3D.Entorno.sentado && S3D.Entorno.sentado())) {
          camEl.object3D.position.y *= 0.85; camEl.object3D.position.x *= 0.85;
          if (Math.abs(camEl.object3D.position.y) < 1e-4) { camEl.object3D.position.set(0, 0, 0); }
        }

        // Pasos: uno cada "pasoCada" metros recorridos (no suena al teletransportarse
        // en el recorrido guiado ni al quedarse frente a una pared)
        if (!saltoGrande && rapidez > 0.3) {
          suelo += rapidez * s;
          if (suelo >= CONFIG.pasoCada) { suelo = 0; Sonido.paso(Math.min(1.2, 0.8 + rapidez / 25)); }
        } else if (rapidez < 0.05) {
          suelo = CONFIG.pasoCada * 0.7;       // al volver a caminar, el primer paso suena pronto
        }

        // Polvo: flota lento y siempre rodea al visitante.
        // Si el equipo va justo (la resolución ya se redujo), el polvo se apaga solo.
        /* cuánto polvo: lo decide la calidad de la sala (Gama) y "Quitar haces, bruma y polvo" del menú */
        var nPolvo = Math.round(N * (typeof S3D.Gama !== 'undefined' && S3D.Gama.polvo ? S3D.Gama.polvo() : 1));
        if (rend && rend.escala !== escalaVista) escalaVista = rend.escala;
        if (escalaVista <= 0.72) nPolvo = Math.round(nPolvo * 0.5);       // si el motor ya bajó mucho la resolución, la mitad
        polvo.visible = nPolvo > 0;
        if (polvo.geometry.drawRange.count !== nPolvo) polvo.geometry.setDrawRange(0, nPolvo);
        if (!polvo.visible) return;
        // Se mueve tan despacio que basta actualizarlo un cuadro sí y otro no
        acumPolvo += s;
        if ((turno = !turno)) return;
        var sp = acumPolvo; acumPolvo = 0;
        centro.set(actual.x, 0, actual.z);
        var k = (reducido || pocoMovimiento()) ? 0.3 : 1, onda = t * 0.0003;
        /* al pasar caminando, el polvo cercano se arremolina a tu alrededor (y se calma al detenerte) */
        var giro = (k === 1 && CONFIG.polvoReacciona !== false && amplitud > 0.05) ? amplitud * sp * 2.2 : 0, RG = 2.4, yTope = actual.y + 4.2;
        for (var i = 0; i < nPolvo; i++) {
          var o = i * 3;
          pos[o] += vel[o] * sp * k + Math.sin(onda + i) * 0.0016;
          pos[o + 1] += vel[o + 1] * sp * k;
          pos[o + 2] += vel[o + 2] * sp * k;
          var rx = pos[o] - centro.x, rz = pos[o + 2] - centro.z;
          if (giro) {
            var d2 = rx * rx + rz * rz;
            if (d2 < RG * RG && pos[o + 1] < yTope) {
              var f = giro * (1 - d2 / (RG * RG));
              pos[o] += (-rz * 0.9 + rx * 0.35) * f; pos[o + 2] += (rx * 0.9 + rz * 0.35) * f; pos[o + 1] += f * 0.5;
              rx = pos[o] - centro.x; rz = pos[o + 2] - centro.z;
            }
          }
          if (rx > R) pos[o] -= R * 2; else if (rx < -R) pos[o] += R * 2;
          if (rz > R) pos[o + 2] -= R * 2; else if (rz < -R) pos[o + 2] += R * 2;
          if (pos[o + 1] > H) pos[o + 1] = 0.1; else if (pos[o + 1] < 0) pos[o + 1] = H;
        }
        geo.attributes.position.needsUpdate = true;
      }
    });
    jugador.setAttribute('mm-atmosfera', '');
  }
});
