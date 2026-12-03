/* escena/puerta-recompensa.js
   LA PUERTA PRINCIPAL COMO RECOMPENSA: al completar la sala en la que estás (todas sus obras
   vistas), las dos hojas de la puerta tallada se abren hacia afuera y puedes salir al exterior.
     · Mientras la sala no está completa, una pared invisible tapa el vano (no se puede pasar).
     · Al completarla: espera a que cierres la ficha, rechina la bisagra, las hojas giran despacio
       y sale el aviso «¡La puerta principal se abrió!». La pared invisible se quita.
     · Si ya la habías completado (queda guardado en el navegador), la puerta aparece abierta.
     · Si reinicias tu avance, la puerta se vuelve a cerrar.
     · Respeta "Menos movimiento" (se abre al instante, sin animación).
   Necesita en el .glb uno o más nodos «puerta_…_sincol» (la principal y la salida del cierre) con sus
   hojas «puerta_hoja_…» (cada una con su bisagra en el origen y extras.abre = ángulo de apertura).
   Si el modelo de la sala no las trae, este archivo no hace nada.
   Para probar desde la consola: FOCINE_PUERTA.abrir()  /  FOCINE_PUERTA.cerrar()
   Usa de otros archivos: mostrarAviso, pocoMovimiento, Museo, Progreso, Sonido.
*/
SalaPartes.parte('escena/puerta-recompensa', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var mostrarAviso = S3D.mostrarAviso;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo;

  var DURACION = 2600;          /* ms que tardan las hojas en abrir */
  var ESPERA_INICIAL = 3500;    /* ms tras encontrar la puerta antes de decidir su estado (cargan las maquetas) */

  var P = {
    hojas: [],                  /* { obj, base, abre } (de todas las puertas) */
    puertas: [],                /* { grupo, hojas: [...], tapon } una por cada «puerta_…_sincol» del modelo */
    abierta: false, completa: null, desde: 0, anim: 0, pendiente: false,
    t0: 0                       /* desde cuándo se buscan puertas (las decoradas llegan un poco después del modelo) */
  };
  var BUSCAR_MAX = 60000;       /* se siguen buscando puertas nuevas durante este tiempo */

  function poco() { try { return !!(S3D.pocoMovimiento && S3D.pocoMovimiento()); } catch (e) { return false; } }
  function salaCompleta() {
    var Pr = S3D.Progreso;
    if (!Pr || !Pr.total) return false;
    var t = Pr.total();
    return t > 0 && Pr.cuantas() >= t;
  }

  /* ---------- encontrar las hojas: en el modelo y en las puertas decoradas (sala-3d-ventanas.js) ---------- */
  function buscar() {
    var ent = document.getElementById('museo-modelo'), o3 = ent && ent.getObject3D('mesh');
    if (!o3) return null;
    /* cada grupo «puerta_…_sincol» es una puerta (la principal, la salida del cierre…) con sus hojas */
    var puertas = [], hojas = [], raices = [o3], dec = document.getElementById('puertas-museo');
    if (dec && dec.object3D) raices.push(dec.object3D);
    raices.forEach(function (raiz) { raiz.traverse(function (o) {
      var n = o.name || '';
      if (P.puertas.some(function (p) { return p.grupo === o; })) return;   /* ya la conocemos */
      if (/^puerta_.*sincol/.test(n)) {
        var hs = [];
        o.children.forEach(function (h) {
          if ((h.name || '').indexOf('puerta_hoja_') === 0 && typeof (h.userData && h.userData.abre) === 'number')
            hs.push({ obj: h, base: h.rotation.y, abre: h.userData.abre });
        });
        if (hs.length) { puertas.push({ grupo: o, hojas: hs, tapon: null }); hojas = hojas.concat(hs); }
      }
    }); });
    return { hojas: hojas, puertas: puertas };
  }

  /* el edificio queda "congelado" (no recalcula sus piezas cada cuadro): las hojas se actualizan a mano */
  function girar(f) {
    P.hojas.forEach(function (h) {
      h.obj.rotation.y = h.base + h.abre * f;
      h.obj.updateMatrix();
      h.obj.updateMatrixWorld(true);
    });
  }
  function suave(x) { return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; }

  /* ---------- la pared invisible que tapa el vano mientras la puerta está cerrada ---------- */
  function ponerTapon() { girar(0); P.puertas.forEach(ponerTaponDe); }
  function quitarTapon() { P.puertas.forEach(quitarTaponDe); }
  function ponerTaponDe(pu, i) {
    if (pu.tapon || pu.hojas.length < 2) return;
    var A = new THREE.Vector3(), B = new THREE.Vector3();
    pu.hojas[0].obj.getWorldPosition(A); pu.hojas[1].obj.getWorldPosition(B);
    var w = new THREE.Vector3().subVectors(B, A), ancho = w.length();
    var mid = new THREE.Vector3().addVectors(A, B).multiplyScalar(0.5);
    /* hacia adentro: perpendicular al vano, del lado del centro del edificio */
    var adentro = new THREE.Vector3(-w.z, 0, w.x).normalize();
    var u = pu.grupo && pu.grupo.userData && pu.grupo.userData.afuera;
    if (u) {
      var af = new THREE.Vector3(u[0], u[1], u[2]).transformDirection(pu.grupo.matrixWorld);
      if (af.dot(adentro) > 0) adentro.negate();
    }
    /* el piso de la puerta (las decoradas tienen su bisagra a media altura) */
    var piso = pu.hojas[0].obj.userData && typeof pu.hojas[0].obj.userData.piso === 'number' ? pu.hojas[0].obj.userData.piso : mid.y;
    mid.y = piso;
    var el = document.createElement('a-entity');
    el.setAttribute('id', 'puerta-recompensa-tapon-' + P.puertas.indexOf(pu) + '-' + Math.round(mid.x * 10) + '-' + Math.round(mid.z * 10));
    el.setAttribute('geometry', { primitive: 'box', width: ancho + 0.2, height: 3.8, depth: 0.45 });
    el.setAttribute('material', { visible: false });
    el.object3D.position.set(mid.x + adentro.x * 0.25, mid.y + 1.9, mid.z + adentro.z * 0.25);
    el.object3D.rotation.y = Math.atan2(-w.z, w.x);
    el.addEventListener('object3dset', function (e) {
      var m = e.detail.type === 'mesh' && el.getObject3D('mesh');
      if (m) m.raycast = function () {};          /* no estorba a la mira ni a los rayos del piso */
    });
    el.setAttribute('colisionable', 'estatico: true');
    document.querySelector('a-scene').appendChild(el);
    pu.tapon = el;
  }
  function quitarTaponDe(pu) {
    if (!pu.tapon) return;
    var el = pu.tapon; pu.tapon = null;
    el.removeAttribute('colisionable');            /* el motor de colisiones suelta sus triángulos */
    if (el.parentNode) el.parentNode.removeChild(el);
  }

  /* ---------- sonido: la bisagra que rechina y el golpe sordo al topar ---------- */
  function rechinido(dur) {
    var n = S3D.Sonido && S3D.Sonido.nucleo && S3D.Sonido.nucleo();
    if (!n || !n.ctx) return;
    try {
      var c = n.ctx, t = c.currentTime + 0.05, s = dur / 1000;
      var o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), bp = c.createBiquadFilter(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.setValueAtTime(150, t); o.frequency.linearRampToValueAtTime(230, t + s * 0.6); o.frequency.linearRampToValueAtTime(175, t + s);
      lfo.frequency.value = 23; lg.gain.value = 38; lfo.connect(lg); lg.connect(o.frequency);
      bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 6;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.16, t + 0.25);
      g.gain.setValueAtTime(0.16, t + s * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, t + s);
      o.connect(bp); bp.connect(g); g.connect(n.destino || n.maestro);
      o.start(t); lfo.start(t); o.stop(t + s + 0.1); lfo.stop(t + s + 0.1);
      /* golpe de madera al terminar de abrir */
      var k = c.createOscillator(), kg = c.createGain(), tk = t + s;
      k.type = 'sine'; k.frequency.setValueAtTime(110, tk); k.frequency.exponentialRampToValueAtTime(55, tk + 0.25);
      kg.gain.setValueAtTime(0.0001, tk); kg.gain.exponentialRampToValueAtTime(0.35, tk + 0.01); kg.gain.exponentialRampToValueAtTime(0.0001, tk + 0.35);
      k.connect(kg); kg.connect(n.destino || n.maestro); k.start(tk); k.stop(tk + 0.4);
    } catch (e) {}
  }

  if (/[?&]debug=1\b/.test(location.search)) (window.SONOTECA = window.SONOTECA || []).push(
    { id: 'puerta-rechinido', grupo: 'Puerta de recompensa (puerta-recompensa.js)', nombre: 'Bisagra que rechina y golpe al abrir', tocar: function () { rechinido(1800); } });

  /* ---------- abrir / cerrar ---------- */
  function abrir(conFanfarria) {
    if (!P.hojas.length || P.abierta) return;
    P.abierta = true;
    cancelAnimationFrame(P.anim);
    quitarTapon();
    if (!conFanfarria || poco()) {
      girar(1);
    } else {
      rechinido(DURACION);
      var t0 = performance.now();
      var paso = function (ahora) {
        var x = Math.min(1, (ahora - t0) / DURACION);
        girar(suave(x));
        if (x < 1 && P.abierta) P.anim = requestAnimationFrame(paso);
      };
      P.anim = requestAnimationFrame(paso);
    }
    if (conFanfarria && mostrarAviso) {
      if (P.puertas.length > 1)
        mostrarAviso('Ya puedes salir al exterior del museo: por la puerta principal o por la salida junto a la despedida.', 7000,
          { titulo: '¡Las puertas del museo se abrieron!', icono: 'estrella', prio: 4 });
      else
        mostrarAviso('Ya puedes salir al exterior del museo: la puerta principal te espera abierta.', 7000,
          { titulo: '¡La puerta principal se abrió!', icono: 'estrella', prio: 4 });
    }
  }
  function cerrar() {
    if (!P.hojas.length) return;
    P.abierta = false;
    cancelAnimationFrame(P.anim);
    girar(0);
    ponerTapon();
  }

  /* ---------- vigilar el avance de la sala ---------- */
  function revisar() {
    var ahoraT = performance.now();
    /* busca puertas (también las que llegan después: las decoradas de las ventanas) durante un rato */
    if (!P.t0 || ahoraT - P.t0 < BUSCAR_MAX) {
      var r = buscar();
      if (!r) return true;                          /* todavía no carga el modelo */
      if (!P.t0) P.t0 = ahoraT;
      if (r.puertas.length) {
        P.puertas = P.puertas.concat(r.puertas); P.hojas = P.hojas.concat(r.hojas);
        if (!P.desde) P.desde = ahoraT;
        if (P.abierta) girar(1);                    /* ya estaba abierta: las nuevas también */
        else { girar(0); r.puertas.forEach(ponerTaponDe); }
      }
    }
    if (!P.hojas.length) return ahoraT - P.t0 < BUSCAR_MAX;   /* sin puertas: se deja de vigilar al rato */
    if (performance.now() - P.desde < ESPERA_INICIAL) return true;
    var ahora = salaCompleta();
    if (P.completa === null) {                      /* primera vez: estado guardado, sin fanfarria */
      P.completa = ahora;
      if (ahora) abrir(false);
      return true;
    }
    if (ahora && !P.completa) P.pendiente = true;   /* se acaba de completar */
    if (!ahora && P.completa) { P.pendiente = false; cerrar(); }   /* se reinició el avance */
    P.completa = ahora;
    /* espera a que cierres la ficha de la última obra para que veas la puerta abrirse */
    if (P.pendiente && !(Museo && Museo.abierto)) {
      P.pendiente = false;
      setTimeout(function () { if (salaCompleta()) abrir(true); }, 1600);
    }
    return true;
  }

  var reloj = setInterval(function () {
    var seguir = true;
    try { seguir = revisar(); } catch (e) { console.warn('[Sala 3D] Puerta de recompensa:', e); }
    if (!seguir) clearInterval(reloj);
  }, 700);

  window.FOCINE_PUERTA = {
    abrir: function () { abrir(true); },
    cerrar: cerrar,
    estado: function () { return { puertas: P.puertas.length, abierta: P.abierta, salaCompleta: salaCompleta() }; }
  };
  S3D.PuertaRecompensa = window.FOCINE_PUERTA;
});