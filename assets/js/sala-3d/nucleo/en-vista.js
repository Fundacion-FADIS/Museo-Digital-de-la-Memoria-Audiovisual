/* nucleo/en-vista.js
   EN VISTA: ¿se ve esto ahora mismo?
   Parte de la sala 3D. Comparte con otros archivos: S3D.EnVista.
   Usa: S3D.Museo (se lee al momento de usarlo).

   Las animaciones de la sala (rollos que giran, haces, polvo, letreros que flotan,
   televisor…) solo trabajan cuando de verdad se ven: si quedan a tu espalda, detrás
   de ti o muy lejos, se pausan; en cuanto volteas o llegas ahí, siguen solas. Como
   casi todas se calculan con la hora (no con un contador), retoman justo donde
   deberían ir, sin saltos.

   · S3D.EnVista.objeto(obj3D, lejos)   → true si el objeto cae dentro de lo que ve la
                                            cámara (con un margen) y a menos de "lejos" metros.
   · S3D.EnVista.punto(x, y, z, r, lejos) → lo mismo para una esfera.
   · S3D.EnVista.olvidar(obj3D)          → si el objeto se movió o cambió de tamaño.
   La vista se calcula una sola vez por cuadro, la use quien la use.
*/
SalaPartes.parte('nucleo/en-vista', function () {
  'use strict';
  var S3D = SalaPartes.comun;

  var MARGEN = 1.5;                 /* metros de holgura: lo que está por entrar a la vista ya viene animado */
  var frustum = null, mvp = null, camPos = null, esfera = null, caja = null;
  var cuadro = -1, lista = false, ultimoReloj = 0;
  var esferas = new WeakMap();      /* esfera de cada objeto (los adornos de la sala no se mueven) */

  function preparar() {
    if (frustum) return;
    frustum = new THREE.Frustum(); mvp = new THREE.Matrix4(); camPos = new THREE.Vector3();
    esfera = new THREE.Sphere(); caja = new THREE.Box3();
  }

  /* la vista de la cámara, una vez por cuadro dibujado */
  function actualizar() {
    var M = S3D.Museo, esc = (M && M.escena) || document.querySelector('a-scene');
    var cam = esc && esc.camera;
    if (!cam || typeof THREE === 'undefined') { lista = false; return false; }
    preparar();
    var info = esc.renderer && esc.renderer.info && esc.renderer.info.render;
    var n = info ? info.frame : -2;
    var ahora = performance.now();
    if (n === cuadro && lista && ahora - ultimoReloj < 100) return true;   /* ya calculada en este cuadro */
    cuadro = n; ultimoReloj = ahora;
    cam.updateMatrixWorld();
    mvp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(mvp);
    cam.getWorldPosition(camPos);
    lista = true;
    return true;
  }

  function ve(centro, radio, lejos) {
    if (!actualizar()) return true;                        /* sin cámara todavía: no se pausa nada */
    if (lejos && camPos.distanceTo(centro) > lejos + radio) return false;
    esfera.center.copy(centro); esfera.radius = radio + MARGEN;
    return frustum.intersectsSphere(esfera);
  }

  /* la esfera se recalcula solo si el objeto cambió de lugar o de tamaño (girar no cuenta:
     las piezas que giran sobre sí mismas siguen ocupando el mismo espacio) */
  function esferaDe(obj) {
    var e = esferas.get(obj), m = obj.matrixWorld.elements;
    if (e && e.mx === m[12] && e.my === m[13] && e.mz === m[14] && e.ms === m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) return e;
    preparar();
    obj.updateMatrixWorld(true);
    m = obj.matrixWorld.elements;
    caja.makeEmpty().setFromObject(obj);
    e = e || new THREE.Sphere();
    if (caja.isEmpty()) { obj.getWorldPosition(e.center); e.radius = 0.5; }
    else caja.getBoundingSphere(e);
    e.mx = m[12]; e.my = m[13]; e.mz = m[14]; e.ms = m[0] * m[0] + m[1] * m[1] + m[2] * m[2];
    esferas.set(obj, e);
    return e;
  }

  var EnVista = {
    objeto: function (obj, lejos) {
      if (!obj) return false;
      var e = esferaDe(obj);
      return ve(e.center, e.radius, lejos);
    },
    punto: function (x, y, z, r, lejos) {
      if (!actualizar()) return true;
      var c = EnVista.__c || (EnVista.__c = new THREE.Vector3());
      c.set(x, y, z);
      return ve(c, r || 0, lejos);
    },
    olvidar: function (obj) { if (obj) esferas.delete(obj); }
  };
  S3D.EnVista = EnVista;
});
