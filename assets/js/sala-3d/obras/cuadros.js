/* obras/cuadros.js
   CONSTRUCCIÓN DE UN CUADRO (≈10 draw calls, geometrías fusionadas)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 2900–3273).
   Comparte con otros archivos: construirCuadro, intentarAbrir, ajustarCamara, aplicarMira.
   Usa de otros archivos: actividad, limpiarTexto, esPersonaje, mostrarObjetivo, crearRecursos, unirCajas, sinRaycast, crearTexturaPlaca, crearTexturaNota, abrirModal, CONFIG, CAPAS, ESTA_TACTIL, Museo, Sonido, NOTA.
   Se leen siempre al día desde S3D: A11Y, RECURSOS, Vida, Nitidez, texEsperaUnica, Zonas, Rumbo, Huellas, Habitada, Gama, Entorno, Escena.
*/
SalaPartes.parte('obras/cuadros', function* (S3D) {
  'use strict';
  S3D.construirCuadro = construirCuadro; S3D.intentarAbrir = intentarAbrir,
      S3D.ajustarCamara = ajustarCamara; S3D.aplicarMira = aplicarMira;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var actividad = S3D.actividad, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      mostrarObjetivo = S3D.mostrarObjetivo, crearRecursos = S3D.crearRecursos, unirCajas = S3D.unirCajas,
      sinRaycast = S3D.sinRaycast, crearTexturaPlaca = S3D.crearTexturaPlaca,
      crearTexturaNota = S3D.crearTexturaNota, abrirModal = S3D.abrirModal;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, CAPAS = S3D.CAPAS, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo,
      Sonido = S3D.Sonido, NOTA = S3D.NOTA;

  /* ======================================================================
     CONSTRUCCIÓN DE UN CUADRO (≈10 draw calls, geometrías fusionadas)
     ====================================================================== */
  /* ======================================================================
     SOMBRA DE CADA CUADRO SOBRE LA PARED (dic. 2026)
     Una sombra suave alrededor y un poco abajo del marco (la lámpara está arriba), como en un museo de verdad.
     Rendimiento: TODAS las sombras de todos los cuadros son una sola malla (InstancedMesh): una sola llamada de
     dibujo para la sala entera. Cada cuadro se anota la primera vez que se dibuja (ya en su lugar) y, si su
     sección se desarma o se esconde, su sombra se encoge a cero en la siguiente revisión (cada segundo).
     ====================================================================== */
  var SC = null;
  function crearSombrasCuadros() {
    var cv = document.createElement('canvas'); cv.width = cv.height = 128;
    var c = cv.getContext('2d');
    /* rectángulo con bordes muy difuminados: el centro queda tapado por el marco, se ve solo el halo */
    c.fillStyle = '#000'; c.shadowColor = 'rgba(0,0,0,1)'; c.shadowBlur = 22;
    c.globalAlpha = 0.9; c.fillRect(26, 26, 76, 76);
    var tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    var mat = new THREE.MeshBasicMaterial({ color: 0x140c06, alphaMap: tex, transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    var cap = 320, im = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), mat, cap);
    im.count = 0; im.frustumCulled = false; im.renderOrder = 0; im.name = 'sombras-de-cuadros';
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    sinRaycast(im);
    var escena = document.querySelector('a-scene');
    if (!escena || !escena.object3D) return null;
    escena.object3D.add(im);
    SC = { im: im, cap: cap, lista: [], cero: new THREE.Matrix4().makeScale(0, 0, 0), M: new THREE.Matrix4(), L: new THREE.Matrix4(), modo: '' };
    setInterval(revisarSombrasCuadros, 1000);
    return SC;
  }
  function visibleDeVerdad(o) { for (; o; o = o.parent) { if (!o.visible) return false; if (o.isScene) return true; } return false; }
  function revisarSombrasCuadros() {
    if (!SC) return;
    var apagado = CONFIG.sombraCuadros === false, cambio = false;
    SC.im.visible = !apagado && SC.lista.length > 0;
    var dig = S3D.MODO === 'digital' ? 'd' : 'a';
    if (dig !== SC.modo) { SC.modo = dig; SC.im.material.color.setHex(dig === 'd' ? 0x02121a : 0x140c06); SC.im.material.opacity = dig === 'd' ? 0.6 : 0.55; }
    for (var i = 0; i < SC.lista.length; i++) {
      var e = SC.lista[i], ver = !!(e.malla.parent && visibleDeVerdad(e.malla));
      if (ver === e.ver) continue;
      e.ver = ver; cambio = true;
      if (ver) { e.malla.updateMatrixWorld(true); SC.M.multiplyMatrices(e.malla.matrixWorld, e.local); SC.im.setMatrixAt(e.i, SC.M); }
      else SC.im.setMatrixAt(e.i, SC.cero);
    }
    if (cambio) SC.im.instanceMatrix.needsUpdate = true;
  }
  function sombraDeCuadro(madera, aT, hT, k) {
    if (CONFIG.sombraCuadros === false || !THREE.InstancedMesh) return;
    var previo = madera.onBeforeRender;
    madera.onBeforeRender = function () {
      if (previo) previo.apply(this, arguments);
      madera.onBeforeRender = previo || function () {};             /* solo la primera vez */
      if (!SC && !crearSombrasCuadros()) return;
      if (SC.lista.length >= SC.cap) return;
      var e = { malla: madera, i: SC.lista.length, ver: true, local: new THREE.Matrix4() };
      /* un poco más grande que el marco, corrida hacia abajo, pegada a la pared (atrás del tablero) */
      var ex = 0.2 * k + 0.08, ab = 0.06 * k + 0.02;
      e.local.compose(new THREE.Vector3(0, -ab, 0.004), new THREE.Quaternion(), new THREE.Vector3(aT + ex * 2.4, hT + ex * 2.4, 1));
      SC.M.multiplyMatrices(madera.matrixWorld, e.local);
      SC.im.setMatrixAt(e.i, SC.M);
      SC.lista.push(e); SC.im.count = SC.lista.length; SC.im.instanceMatrix.needsUpdate = true;
      SC.im.visible = CONFIG.sombraCuadros !== false;
    };
  }

  function construirCuadro(el, item, textura, ratio, caja) {
    var R = crearRecursos();

    // k escala molduras, placa y lámpara para que un cuadro chico no quede
    // "todo marco" y uno grande no quede con molduras delgaditas.
    var k = 1, anchoMax = CONFIG.anchoMax, altoMax = CONFIG.altoMax;
    var m = CONFIG.marco, f = CONFIG.filete, p = CONFIG.paspartu;
    if (caja) {
      k = Math.max(0.25, Math.min(1.6, Math.min(caja.w, caja.h) / 2.8));
      m *= k; f *= k; p *= k;
      var borde = m + f + p;
      // El marco completo cabe en la caja del empty; la foto conserva su proporción
      anchoMax = Math.max(0.05, caja.w - borde * 2);
      altoMax = Math.max(0.05, caja.h - borde * 2);
    }
    var ancho = anchoMax, alto = ancho / ratio;
    if (alto > altoMax) { alto = altoMax; ancho = alto * ratio; }

    var aP = ancho + p * 2, hP = alto + p * 2;        // paspartú
    var aO = aP + f * 2, hO = hP + f * 2;             // filete dorado
    var aT = aO + m * 2, hT = hO + m * 2;             // marco completo
    var profM = 0.09, profO = 0.075;

    var cuerpo = new THREE.Group();

    // Madera: tablero trasero + 4 molduras
    var madera = new THREE.Mesh(unirCajas([
      [aT, hT, CAPAS.tablero, 0, 0, CAPAS.tablero / 2],
      [aT, m, profM, 0, hT / 2 - m / 2, profM / 2],
      [aT, m, profM, 0, -hT / 2 + m / 2, profM / 2],
      [m, hT - m * 2, profM, -aT / 2 + m / 2, 0, profM / 2],
      [m, hT - m * 2, profM, aT / 2 - m / 2, 0, profM / 2]
    ]), R.madera);
    cuerpo.add(madera);
    try { sombraDeCuadro(madera, aT, hT, k); } catch (e) {}

    // Filete dorado interior
    cuerpo.add(new THREE.Mesh(unirCajas([
      [aO, f, profO, 0, hO / 2 - f / 2, profO / 2],
      [aO, f, profO, 0, -hO / 2 + f / 2, profO / 2],
      [f, hO - f * 2, profO, -aO / 2 + f / 2, 0, profO / 2],
      [f, hO - f * 2, profO, aO / 2 - f / 2, 0, profO / 2]
    ]), R.oro));

    // Paspartú, filo oscuro y lienzo (hundidos respecto al marco)
    // Capas separadas ~1 cm (antes 1.5 mm): así la tarjeta de video
    // no las confunde de lejos y no aparece el parpadeo negro.
    var pas = new THREE.Mesh(R.plano, R.paspartu);
    pas.scale.set(aP, hP, 1); pas.position.z = CAPAS.paspartu;
    cuerpo.add(pas);

    var filo = sinRaycast(new THREE.Mesh(R.plano, R.filo));
    filo.scale.set(ancho + 0.03, alto + 0.03, 1); filo.position.z = CAPAS.filo;
    cuerpo.add(filo);
    var detalles = [filo];              // piezas que de lejos no se distinguen

    var lienzo = new THREE.Mesh(R.plano, new THREE.MeshBasicMaterial({
      map: textura, toneMapped: false,
      polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4
    }));
    lienzo.scale.set(ancho, alto, 1); lienzo.position.z = CAPAS.lienzo;
    lienzo.renderOrder = 2;
    cuerpo.add(lienzo);

    var placa, anchoTotal = aT, marcoNota = null;
    if (esPersonaje(item)) {
      // Nota de semblanza enmarcada debajo del retrato
      var anchoN = Math.max(aT, 1.2 * k), altoN = anchoN * NOTA.H / NOTA.W;
      var mN = 0.05 * k, yN = -hT / 2 - 0.18 * k - altoN / 2 - mN;
      var aNT = anchoN + mN * 2, hNT = altoN + mN * 2;
      anchoTotal = Math.max(aT, aNT);
      cuerpo.add(marcoNota = new THREE.Mesh(unirCajas([
        [aNT, hNT, CAPAS.tablero, 0, yN, CAPAS.tablero / 2],
        [aNT, mN, 0.06, 0, yN + hNT / 2 - mN / 2, 0.03],
        [aNT, mN, 0.06, 0, yN - hNT / 2 + mN / 2, 0.03],
        [mN, hNT - mN * 2, 0.06, -aNT / 2 + mN / 2, yN, 0.03],
        [mN, hNT - mN * 2, 0.06, aNT / 2 - mN / 2, yN, 0.03]
      ]), R.madera));
      placa = new THREE.Mesh(R.plano, new THREE.MeshBasicMaterial({
        map: crearTexturaNota(item), toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }));
      placa.scale.set(anchoN, altoN, 1);
      placa.position.set(0, yN, CAPAS.paspartu);
      cuerpo.add(placa);
      var sombraN = sinRaycast(new THREE.Mesh(R.plano, R.sombra));
      sombraN.scale.set(aNT * 1.4, hNT * 1.5, 1); sombraN.position.set(0.03, yN - 0.05, CAPAS.sombra);
      cuerpo.add(sombraN);
      detalles.push(sombraN);
    } else if (!item.esPlaca) {
      /* Placa con el título (las placas con nombre de data.js —"placas"— no la llevan:
         la placa ya dice el nombre, así que abajo no va otra) */
      var anchoPlaca = Math.min(2.1 * k, aT * 0.92), altoPlaca = anchoPlaca * 340 / 1024;   /* más grande y legible */
      placa = new THREE.Mesh(R.plano, new THREE.MeshBasicMaterial({
        /* alphaTest en vez de "transparent": las esquinas redondas se recortan igual, pero la placa
           se dibuja como objeto sólido (sin mezclar ni ordenar capas en cada cuadro) */
        map: crearTexturaPlaca(item), alphaTest: 0.5, toneMapped: false,
        polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2
      }));
      placa.scale.set(anchoPlaca, altoPlaca, 1);
      placa.position.set(0, -hT / 2 - 0.14 * k - altoPlaca / 2, CAPAS.placa);
      cuerpo.add(placa);
    }

    // Sombra y halo en la pared (no reciben clics)
    var sombra = sinRaycast(new THREE.Mesh(R.plano, R.sombra));
    sombra.scale.set(aT * 1.5, hT * 1.5, 1); sombra.position.set(0.04, -0.08, CAPAS.sombra);
    cuerpo.add(sombra);
    detalles.push(sombra);

    var halo = sinRaycast(new THREE.Mesh(R.plano, new THREE.MeshBasicMaterial(Object.assign({
      map: R.texHalo, transparent: true, opacity: 0.28, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false, color: S3D.Vida.colorHalo()
    }, R.desfase))));
    halo.scale.set(aT * 1.9, hT * 1.75, 1); halo.position.set(0, hT * 0.1, CAPAS.halo);
    cuerpo.add(halo);

    // Lámpara de galería (cada una con su propio foco: se encienden por separado)
    var foco = null, lampara = null;
    if (CONFIG.lampara) {
      var kl = Math.max(0.45, k);   // la lámpara no se hace diminuta
      var barra = aT * 0.55, yL = hT / 2 + 0.2 * kl, zL = 0.38 * kl;
      cuerpo.add(lampara = new THREE.Mesh(unirCajas([
        [barra, 0.08 * kl, 0.1 * kl, 0, yL, zL],
        [0.22 * kl, 0.1 * kl, 0.03, 0, hT / 2 + 0.06 * kl, 0.02],
        [0.035 * kl, 0.035 * kl, zL, -barra * 0.3, yL - 0.02 * kl, zL / 2],
        [0.035 * kl, 0.035 * kl, zL, barra * 0.3, yL - 0.02 * kl, zL / 2]
      ]), R.laton));
      var bombilla = foco = new THREE.Mesh(R.plano, R.bombilla.clone());
      bombilla.scale.set(barra * 0.92, 0.04 * kl, 1);
      bombilla.rotation.x = Math.PI / 2;
      bombilla.position.set(0, yL - 0.041 * kl, zL);
      cuerpo.add(bombilla);
      detalles.push(sinRaycast(bombilla));
    }

    // Todo es estático dentro del cuadro: no recalcular matrices cada frame
    cuerpo.children.forEach(function (h) { h.updateMatrix(); h.matrixAutoUpdate = false; });

    el.setObject3D('mesh', cuerpo);
    var comp = el.components['obra-cuadro'];
    comp.partes = {
      cuerpo: cuerpo, halo: halo, placa: placa, detalles: detalles, lienzo: lienzo, bombilla: foco,
      dim: { ancho: aT, alto: hT, lampY: foco ? yL : 0, lampZ: foco ? zL : 0 },   /* medidas para los efectos (Escena) */
      lejanos: [placa, lampara, marcoNota].filter(Boolean),     /* de lejos no se dibujan (no se alcanzan a leer) */
      texturas: [textura, placa ? placa.material.map : null].filter(Boolean)
    };
    comp.aplicar();
    if (esPersonaje(item) && limpiarTexto(item.cita)) S3D.Vida.cita(el, item, { mitad: anchoTotal / 2, alto: hT });
  }

  /* ======================================================================
     COMPONENTE: interacción de cada cuadro (hover, clic)
     ====================================================================== */
  // Libera geometrías, materiales y texturas propias del cuadro (no las compartidas)
  function liberarCuadro(partes) {
    if (!partes || !S3D.RECURSOS) return;
    var compartidos = new Set([S3D.RECURSOS.plano, S3D.RECURSOS.madera, S3D.RECURSOS.oro, S3D.RECURSOS.paspartu,
      S3D.RECURSOS.filo, S3D.RECURSOS.laton, S3D.RECURSOS.bombilla, S3D.RECURSOS.sombra, S3D.RECURSOS.texHalo, S3D.texEsperaUnica]);
    var soltar = function (o) {
      if (!o.isMesh) return;
      if (!compartidos.has(o.geometry)) o.geometry.dispose();
      if (!compartidos.has(o.material)) {
        if (o.material.map && !compartidos.has(o.material.map)) o.material.map.dispose();
        o.material.dispose();
      }
    };
    partes.cuerpo.traverse(soltar);
    (partes.extras || []).forEach(function (o) { if (o.parent) o.parent.remove(o); soltar(o); });   // frase en la pared
    S3D.Nitidez.liberar(partes);
  }

  /* ======================================================================
     SISTEMA: no dibujar cuadros lejanos (menos trabajo por frame)
     ====================================================================== */
  AFRAME.registerSystem('obras-visibles', {
    init: function () { this.t = 0; this.fase = 0; this.pos = new THREE.Vector3(); this.comps = []; this.n = -1; },
    tick: function (t, dt) {
      var obras = Museo.obras, n = obras.length, comps = this.comps, i;
      S3D.Gama.cuadro(dt);                            /* la fluidez se mide con los cuadros de verdad */
      if (!n) return;
      // Lista directa de componentes: se arma una vez (y cuando cambia el número de obras)
      if (this.n !== n || comps.length !== n) {
        comps.length = 0;
        for (i = 0; i < n; i++) { var c = obras[i].components && obras[i].components['obra-cuadro']; if (c) comps.push(c); }
        this.n = comps.length === n ? n : -1;
      }
      // Brillo y tamaño al apuntar / acercarse: una sola pasada; las obras quietas no hacen nada
      var animando = false;
      for (i = 0; i < comps.length; i++) if (comps[i].animar(dt)) animando = true;
      if (S3D.Vida.cuadro(dt)) animando = true;      // proyector, placa que se escribe, frase y piso
      if (animando) actividad(250);
      /* FLUIDEZ: en el cuadro en que toca la revisión grande (abajo) las huellas no recalculan su camino;
         lo hacen en el cuadro siguiente. Así dos trabajos pesados nunca caen en el mismo cuadro. */
      Museo.cuadroOcupado = this.fase > 0 || (this.t + (dt || 0) >= 300);
      S3D.Rumbo.paso(t, this.el.camera);
      S3D.Huellas.paso(t, this.el.camera);
      if (S3D.Escena.cuadro(dt, this.el.camera)) actividad(250);
      if (S3D.Habitada.cuadro(dt, this.el.camera)) actividad(250);
      if (S3D.Entorno.cuadro(dt, this.el.camera)) actividad(250);

      this.t += dt || 0;
      /* FLUIDEZ: la revisión grande (~3 veces por segundo) ya no se hace toda en un mismo cuadro:
         cada parte va en un cuadro distinto (visibilidad → nitidez → zonas → escena → vida → sala habitada).
         Hace exactamente lo mismo, pero sin el pico que se sentía como "camina, se para, camina". */
      if (this.fase > 0) {
        var fase = this.fase;
        this.fase = fase >= 5 ? 0 : fase + 1;
        if (fase === 1) S3D.Nitidez.revisar(comps);
        else if (fase === 2) S3D.Zonas.revisar(comps, t);
        else if (fase === 3) S3D.Escena.revisar(comps);
        else if (fase === 4) S3D.Vida.tick(this.pos, this.el.camera);
        else S3D.Habitada.revisar(t);
        return;
      }
      if (this.t < 300 || !this.el.camera) return;   // ~3 veces por segundo
      this.t = 0; this.fase = 1;
      this.el.camera.getWorldPosition(this.pos);
      var lim2 = CONFIG.distanciaVisible * CONFIG.distanciaVisible;
      var det2 = CONFIG.distanciaDetalle * CONFIG.distanciaDetalle, plc2 = CONFIG.distanciaPlaca * CONFIG.distanciaPlaca;
      var cerca = CONFIG.distanciaInteraccion, lejos = cerca * 2.6;
      /* textos nítidos al acercarte: hasta NIT_MAX placas a resolución completa, máximo 2 cambios por revisión
         (así nunca se repintan muchas de golpe: sin tirones) */
      var NIT_CERCA = 7, NIT_LEJOS = 10, NIT_MAX = ESTA_TACTIL ? 6 : 10, cambiosNit = 0, cuentaNit = 0, prevNit = this.nitidas || 0;
      for (i = 0; i < n; i++) {
        var el = obras[i], o = el.object3D;
        var d2 = o.position.distanceToSquared(this.pos);
        var ver = d2 < lim2 && !el.__fuera;        // __fuera: su sección está descargada
        if (o.visible !== ver) o.visible = ver;
        var comp = el.components && el.components['obra-cuadro'];
        if (!comp) continue;
        // De lejos los detalles finos no se distinguen: no se mandan a dibujar
        var fino = d2 < det2;
        if (comp.fino !== fino && comp.partes && comp.partes.detalles) {
          comp.fino = fino;
          for (var k = 0; k < comp.partes.detalles.length; k++) comp.partes.detalles[k].visible = fino;
        }
        var plc = d2 < plc2;
        if (comp.placaVisible !== plc && comp.partes && comp.partes.lejanos) {
          comp.placaVisible = plc;
          for (var q = 0; q < comp.partes.lejanos.length; q++) comp.partes.lejanos[q].visible = plc;
        }
        var d = Math.sqrt(d2);
        comp.dist = d;
        var pz = comp.partes && comp.partes.placa;
        if (pz && pz.material && pz.material.map && el.__obra && S3D.nitidezTexto) {
          var quiere = ver && plc && d < (comp.textoNitido ? NIT_LEJOS : NIT_CERCA);
          if (quiere !== !!comp.textoNitido && cambiosNit < 2 && (!quiere || prevNit < NIT_MAX)) {
            try { S3D.nitidezTexto(pz.material.map, el.__obra.item, quiere); } catch (e) {}
            comp.textoNitido = quiere; cambiosNit++; if (quiere) prevNit++;
          }
          if (comp.textoNitido) cuentaNit++;
        }
        comp.luzMeta = S3D.Vida.lampara(d, comp);     // la lámpara se enciende al acercarte
        comp.cercania = d >= lejos ? 0 : Math.max(0, Math.min(1, (lejos - d) / (lejos - cerca)));
        var alAlcance = d <= cerca;
        if (alAlcance && !comp.alAlcance) Sonido.acercarse();
        comp.alAlcance = alAlcance;
      }
      this.nitidas = cuentaNit;
    }
  });

  AFRAME.registerComponent('obra-cuadro', {
    init: function () {
      this.partes = null;
      this.objetivo = 0;       // 1 = en la mira
      this.cercania = 0;       // 0..1 según la distancia
      this.valor = 0;
      this.fino = true;        // detalles finos visibles (se apagan de lejos)
      this.luz = 0;            // 0 = lámpara apagada, 1 = encendida
      this.luzMeta = 0;
      this.dist = null;        // metros hasta el visitante (lo calcula el sistema)
      this.encT = 0;           // tiempo que lleva encendiéndose
      this.retardo = Math.random() * 340;   // cada lámpara tarda un poco distinto: no prenden todas a la vez
      this.chispa = false;
      this.proy = 1;           // brillo del lienzo cuando un video "despierta"
      this.realce = 1;         // brillo del halo según la sección (>1 = tu sección, <1 = las demás)
      this.realceMeta = 1;
      this.activa = false;     // true = la obra es de la sección donde estás
      var self = this;
      this.alEntrar = function () {
        /* si el plano del recorrido está delante, la obra de atrás no cuenta */
        if (Museo.mapaTapa && Museo.mapaTapa(self.el)) { Museo.obraTapada = self.el; return; }
        if (Museo.obraTapada === self.el) Museo.obraTapada = null;
        self.objetivo = 1; Museo.hover = self.el; mostrarObjetivo(self.el); S3D.Vida.escribir(self.el); };
      this.alSalir = function () {
        if (Museo.obraTapada === self.el) Museo.obraTapada = null;
        self.objetivo = 0;
        if (Museo.hover === self.el) { Museo.hover = null; mostrarObjetivo(null); }
      };
      this.alClic = function () { if (Museo.obraTapada === self.el || Museo.hover !== self.el && Museo.mapaTapa && Museo.mapaTapa(self.el)) return; intentarAbrir(self.el, 'cursor'); };
      this.el.__alEntrar = this.alEntrar;
      this.el.addEventListener('mouseenter', this.alEntrar);
      this.el.addEventListener('mouseleave', this.alSalir);
      this.el.addEventListener('click', this.alClic);
    },

    remove: function () {
      liberarCuadro(this.partes);
      this.partes = null;
      this.el.removeEventListener('mouseenter', this.alEntrar);
      this.el.removeEventListener('mouseleave', this.alSalir);
      this.el.removeEventListener('click', this.alClic);
      if (Museo.hover === this.el) Museo.hover = null;
    },

    // Lo llama el sistema "obras-visibles" (un solo recorrido para todas las obras,
    // en vez de un "tick" del motor por cada cuadro). Devuelve true mientras se anima.
    animar: function (dt) {
      if (!this.partes) return false;
      var prende = false;
      if (this.realce !== this.realceMeta) {            /* el realce de la sección cambia poco a poco */
        var rd = this.realceMeta - this.realce;
        this.realce = Math.abs(rd) < 0.01 ? this.realceMeta : this.realce + rd * Math.min(1, (dt || 16) * 0.004);
        prende = true;
      }
      if (this.luz !== this.luzMeta) { this.luz = S3D.Vida.pasoLuz(this, this.luzMeta, dt || 16); prende = true; }
      var meta = this.objetivo > this.cercania * 0.45 ? this.objetivo : this.cercania * 0.45;
      var dif = meta - this.valor;
      if (dif === 0) { if (prende) this.aplicar(); return prende; }    // quieto: no hace nada
      if (dif < 0.002 && dif > -0.002) { this.valor = meta; this.aplicar(); return prende; }
      this.valor += dif * Math.min(1, (dt || 16) * 0.012);
      this.aplicar();
      return true;
    },

    aplicar: function () {
      this.partes.cuerpo.scale.setScalar(1 + 0.03 * this.valor);
      /* halo, foto, foco y placa según qué tan encendida está su lámpara y si le apuntas */
      S3D.Vida.pintarLuz(this);
    }
  });

  /* ======================================================================
     ABRIR CON MIRA / CLIC / TOQUE
     ====================================================================== */
  function intentarAbrir(el, origen) {
    if (Museo.abierto || !el || !el.__obra) return;
    var ahora = performance.now();
    if (ahora - Museo.ultimoCierre < 350) return;
    // En escritorio el primer clic solo captura el mouse; no debe abrir la ficha
    if (origen === 'cursor' && !ESTA_TACTIL) {
      if (!document.pointerLockElement) return;
      if (ahora - Museo.ultimoBloqueo < 450) return;
    }
    abrirModal(el.__obra.item);
  }

  // A-Frame usa near 0.005 y far 10000 por defecto: con eso la precisión de
  // profundidad a 10-20 m es de milímetros y las capas finas parpadean.
  // Con near 0.1 y far 400 la precisión mejora ~20 veces (el museo mide ~60 m).
  function ajustarCamara(escena) {
    var LEJOS = 400;
    var cam = escena.querySelector('[camera]');
    if (cam) {
      cam.setAttribute('camera', 'near', 0.1);
      cam.setAttribute('camera', 'far', LEJOS);
    }

    // El <a-sky> mide 500 m de radio por defecto: con "far" en 400 la cámara
    // lo recortaba y por el hueco se veía el fondo blanco de la página (el
    // círculo blanco). Se achica el cielo para que quede siempre dentro.
    var cielo = escena.querySelector('a-sky');
    var color = '#111111';
    if (cielo) {
      cielo.setAttribute('radius', LEJOS * 0.75);
      color = cielo.getAttribute('color') || color;
    }
    // Respaldo: aunque algo quede fuera de alcance, el fondo nunca será blanco
    escena.setAttribute('background', 'color', color);
  }

  // Tamaño de la mira según el ajuste "Cursor" del sitio
  function aplicarMira() {
    if (!Museo || !S3D.A11Y) return;   // aún no existe el estado (primera llamada, en el <head>)
    var mira = Museo.mira;
    if (!mira) return;
    var k = S3D.A11Y.cursor === 'extragrande' ? 2.6 : (S3D.A11Y.cursor === 'grande' ? 1.8 : 1);
    var g = function (n) { return (n * k).toFixed(3); };
    mira.setAttribute('scale', g(1) + ' ' + g(1) + ' ' + g(1));
    mira.setAttribute('animation__crecer', 'property: scale; to: ' + g(1.8) + ' ' + g(1.8) + ' ' + g(1.8) + '; dur: 180; easing: easeOutQuad; startEvents: mouseenter');
    mira.setAttribute('animation__volver', 'property: scale; to: ' + g(1) + ' ' + g(1) + ' ' + g(1) + '; dur: 180; easing: easeOutQuad; startEvents: mouseleave');
  }
});
