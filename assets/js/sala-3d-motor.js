/* ======================================================================
   SALA 3D · MOTOR (colisiones, caminante, rendimiento, optimizar-modelo, auto-iluminar)
   Antes estaba escrito dentro de sala-3d.html. Se carga en el <head>, antes de
   la escena, para que A-Frame ya conozca estos componentes.
   ====================================================================== */
/* ======================================================================
   SISTEMA DE COLISIONES (rejilla espacial INCREMENTAL)
   ----------------------------------------------------------------------
   - Cada objeto con "colisionable" es un "cuerpo". Sus triángulos se
     agregan a una rejilla 2D (X/Z) infinita, sin reconstruir lo demás.
   - Los triángulos se procesan POR TURNOS: unos pocos milisegundos por
     frame (presupuestoMs). Agregar algo grande no congela el navegador.
   - Quitar o mover un objeto solo marca sus triángulos como muertos;
     cuando hay demasiados muertos, se compacta la memoria una vez.
   - Se descartan pisos/techos y lo que está fuera de la altura del
     cuerpo, así cada frame se prueban solo decenas de triángulos.
   ====================================================================== */
AFRAME.registerSystem('colisiones', {
  schema: {
    tamCelda:     { default: 1.5 },  // metros por celda
    presupuestoMs:{ default: 4 },    // ms por frame para procesar objetos nuevos
    log:          { default: true }
  },

  init: function () {
    this.mallas = [];        // se conserva por compatibilidad
    this.listo = false;      // true cuando la carga inicial terminó
    this.esperando = 0;      // modelos GLB iniciales aún cargando
    this.cel = this.data.tamCelda;

    this.cap = 0;
    this.nTri = 0;
    this.tri = null;         // Float32Array: 9 floats por triángulo
    this.vivo = null;        // Uint8Array: 1 = activo, 0 = eliminado
    this.marca = null;
    this.cand = null;
    this.sello = 0;
    this.muertos = 0;
    this.asegurarCapacidad(4096);

    this.celdas = new Map(); // clave de celda -> [índices de triángulos]
    this.cuerpos = new Map();
    this.sigId = 1;
    this.version = 0;        // cambia cuando se agregan/quitan objetos
    this.cola = [];          // trabajos pendientes (mallas por procesar)

    this._a = new THREE.Vector3(); this._b = new THREE.Vector3(); this._c = new THREE.Vector3();
    this._e1 = new THREE.Vector3(); this._e2 = new THREE.Vector3(); this._n = new THREE.Vector3();
    this._tmp = new Float32Array(9);
  },

  asegurarCapacidad: function (minimo) {
    if (minimo <= this.cap) return;
    var cap = Math.max(minimo, this.cap * 2, 4096);
    var tri = new Float32Array(cap * 9);
    var vivo = new Uint8Array(cap), mueb = new Uint8Array(cap);
    if (this.tri) {
      tri.set(this.tri.subarray(0, this.nTri * 9));
      vivo.set(this.vivo.subarray(0, this.nTri));
      if (this.mueb) mueb.set(this.mueb.subarray(0, this.nTri));
    }
    this.tri = tri;
    this.vivo = vivo;
    this.mueb = mueb;        // dic. 2026: 1 = es un MUEBLE (vitrina, maqueta, mampara…): el camino nunca se le pega
    this.marca = new Uint32Array(cap);
    this.cand = new Int32Array(cap);
    this.sello = 0;
    this.cap = cap;
  },

  clave: function (ix, iz) {
    return (ix + 100000) * 200003 + (iz + 100000);
  },

  /* op.noMapa: choca, pero NO se dibuja en los mapas (las plantas de afuera: dic. 2026) */
  crearCuerpo: function (el, op) {
    var id = this.sigId++;
    this.cuerpos.set(id, { id: id, el: el, tris: [], pendientes: 0, cancelado: false, noMapa: !!(op && op.noMapa) });
    return id;
  },
  /* triángulos que no van en los mapas (1 = ocultar), o null si no hay ninguno */
  ocultosMapa: function () {
    var marca = null, n = this.nTri;
    this.cuerpos.forEach(function (c) {
      if (!c.noMapa || !c.tris.length) return;
      if (!marca) marca = new Uint8Array(n);
      for (var i = 0; i < c.tris.length; i++) if (c.tris[i] < n) marca[c.tris[i]] = 1;
    });
    return marca;
  },

  /* dic. 2026: qué triángulos son muebles (vitrinas, maquetas, mamparas, retablos…) y no muros */
  mueblesMapa: function () { return this.mueb; },

  encolar: function (id, malla, yMin, yMax, mueble) {
    var cuerpo = this.cuerpos.get(id);
    var geo = malla.geometry;
    if (!cuerpo || !geo || !geo.attributes.position) return;
    var pos = geo.attributes.position;
    cuerpo.pendientes++;
    this.cola.push({
      c: cuerpo, pos: pos, idx: geo.index,
      m: malla.matrixWorld.clone(),       // copia: la posición al momento de agregar
      i: 0, total: geo.index ? geo.index.count : pos.count,
      yMin: yMin, yMax: yMax, mueble: mueble ? 1 : 0
    });
  },

  quitarCuerpo: function (id) {
    var cuerpo = this.cuerpos.get(id);
    if (!cuerpo) return;
    cuerpo.cancelado = true;             // sus trabajos en cola se saltan
    var vivo = this.vivo, tris = cuerpo.tris;
    for (var i = 0; i < tris.length; i++) {
      if (vivo[tris[i]]) { vivo[tris[i]] = 0; this.muertos++; }
    }
    this.cuerpos.delete(id);
    this.version++;
    if (this.muertos > 20000 && this.muertos > this.nTri * 0.5) this.compactar();
  },

  insertar: function (cuerpo, src, o, mueble) {
    if (this.nTri >= this.cap) this.asegurarCapacidad(this.nTri + 1);
    var t = this.nTri++, d = t * 9, tri = this.tri;
    for (var k = 0; k < 9; k++) tri[d + k] = src[o + k];
    this.vivo[t] = 1;
    this.mueb[t] = mueble ? 1 : 0;
    cuerpo.tris.push(t);

    var cel = this.cel;
    var cx0 = Math.floor(Math.min(src[o], src[o + 3], src[o + 6]) / cel);
    var cx1 = Math.floor(Math.max(src[o], src[o + 3], src[o + 6]) / cel);
    var cz0 = Math.floor(Math.min(src[o + 2], src[o + 5], src[o + 8]) / cel);
    var cz1 = Math.floor(Math.max(src[o + 2], src[o + 5], src[o + 8]) / cel);
    for (var gz = cz0; gz <= cz1; gz++) {
      for (var gx = cx0; gx <= cx1; gx++) {
        var key = this.clave(gx, gz);
        var arr = this.celdas.get(key);
        if (!arr) { arr = []; this.celdas.set(key, arr); }
        arr.push(t);
      }
    }
  },

  // Procesa una malla hasta terminar o hasta agotar el tiempo del frame
  procesar: function (job, limite) {
    var pos = job.pos, idx = job.idx, m = job.m;
    var a = this._a, b = this._b, c = this._c;
    var e1 = this._e1, e2 = this._e2, n = this._n, tmp = this._tmp;
    var yMin = job.yMin, yMax = job.yMax, total = job.total;
    var i = job.i, cont = 0;

    for (; i + 2 < total; i += 3) {
      if (++cont === 512) {
        cont = 0;
        if (performance.now() > limite) { job.i = i; return false; }
      }
      a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
      b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
      c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);

      // Fuera de la franja de altura del cuerpo → no puede bloquear
      if (Math.max(a.y, b.y, c.y) < yMin || Math.min(a.y, b.y, c.y) > yMax) continue;

      // Casi horizontal (piso, techo) → un rayo horizontal no lo toca
      n.crossVectors(e1.subVectors(b, a), e2.subVectors(c, a));
      var largo = n.length();
      if (largo < 1e-10 || Math.abs(n.y / largo) > 0.95) continue;

      tmp[0] = a.x; tmp[1] = a.y; tmp[2] = a.z;
      tmp[3] = b.x; tmp[4] = b.y; tmp[5] = b.z;
      tmp[6] = c.x; tmp[7] = c.y; tmp[8] = c.z;
      this.insertar(job.c, tmp, 0, job.mueble);
    }
    job.i = i;
    return true;
  },

  // Rehace la memoria solo con triángulos vivos (ocurre muy de vez en cuando)
  compactar: function () {
    var viejoTri = this.tri, viejoVivo = this.vivo, viejoMueb = this.mueb;
    var vivos = this.nTri - this.muertos;
    this.tri = null; this.vivo = null; this.mueb = null; this.cap = 0; this.nTri = 0;
    this.asegurarCapacidad(Math.ceil(vivos * 1.25) + 1);
    this.celdas = new Map();
    var self = this;
    this.cuerpos.forEach(function (cuerpo) {
      var lista = cuerpo.tris;
      cuerpo.tris = [];
      for (var i = 0; i < lista.length; i++) {
        if (viejoVivo[lista[i]]) self.insertar(cuerpo, viejoTri, lista[i] * 9, viejoMueb && viejoMueb[lista[i]]);
      }
    });
    this.muertos = 0;
    if (this.data.log) console.log('[colisiones] Memoria compactada. Triángulos:', this.nTri);
  },

  tick: function () {
    if (this.cola.length) {
      // Durante la carga inicial se usa más tiempo; después, muy poco
      var presupuesto = this.listo ? this.data.presupuestoMs : 25;
      var limite = performance.now() + presupuesto;
      while (this.cola.length) {
        var job = this.cola[0];
        var hecho = job.c.cancelado || this.procesar(job, limite);
        if (!hecho) break;
        this.cola.shift();
        if (!job.c.cancelado && --job.c.pendientes === 0) this.terminarCuerpo(job.c);
        if (performance.now() > limite) break;
      }
    }
    if (!this.listo && !this.cola.length && this.esperando <= 0) {
      this.listo = true;
      if (this.data.log) console.log('[colisiones] Listas. Triángulos útiles:', this.nTri, '| celdas:', this.celdas.size);
      this.el.emit('colisiones-listas');
    }
  },

  terminarCuerpo: function (cuerpo) {
    this.version++;
    cuerpo.el.emit('colision-generada', { triangulos: cuerpo.tris.length }, false);
    if (this.data.log && this.listo) {
      console.log('[colisiones] Nuevo objeto:', cuerpo.el.id || cuerpo.el.tagName.toLowerCase(),
                  '| triángulos:', cuerpo.tris.length);
    }
  },

  // Deja en this.cand los triángulos vivos cerca de (x, z). Devuelve cuántos.
  recolectar: function (x, z, r) {
    var cel = this.cel;
    var cx0 = Math.floor((x - r) / cel), cx1 = Math.floor((x + r) / cel);
    var cz0 = Math.floor((z - r) / cel), cz1 = Math.floor((z + r) / cel);

    this.sello++;
    if (this.sello >= 0xFFFFFFF0) { this.marca.fill(0); this.sello = 1; }
    var sello = this.sello, marca = this.marca, cand = this.cand, vivo = this.vivo;
    var n = 0;

    for (var gz = cz0; gz <= cz1; gz++) {
      for (var gx = cx0; gx <= cx1; gx++) {
        var arr = this.celdas.get(this.clave(gx, gz));
        if (!arr) continue;
        for (var j = 0, len = arr.length; j < len; j++) {
          var t = arr[j];
          if (vivo[t] && marca[t] !== sello) { marca[t] = sello; cand[n++] = t; }
        }
      }
    }
    return n;
  }
});

/* ======================================================================
   COMPONENTE "colisionable"
   Funciona en cualquier entidad: gltf-model, a-box, a-cylinder, a-plane...
   - incluir vacío  → colisiona TODO lo que tenga el modelo (lo nuevo que
     agregues en Blender también colisiona, sin tocar el código).
   - excluir        → si el nombre del objeto (o un padre) contiene alguna
     de estas palabras, se ignora. Ej.: nombra en Blender "nocol_lampara".
   - seguir         → si cambias position/rotation/scale con setAttribute,
     la colisión se regenera sola (espera a que deje de moverse).
   - estatico       → congela matrices internas del modelo (ahorra CPU).
   ====================================================================== */
AFRAME.registerComponent('colisionable', {
  schema: {
    debug:     { default: false },
    incluir:   { type: 'array', default: [] },
    excluir:   { type: 'array', default: ['nocol', 'sincol'] },
    alturaMin: { default: 0.1 },   // franja de altura (m) donde importan los choques
    alturaMax: { default: 4.0 },   // debe ser mayor que la altura de los ojos
    seguir:    { default: true },
    estatico:  { default: true }
  },

  init: function () {
    this.sistema = this.el.sceneEl.systems.colisiones;
    this.cuerpo = 0;
    this.timer = null;
    this.copias = [];

    // Mientras cargan los GLB iniciales, el jugador espera
    this.cargaPendiente = this.el.hasAttribute('gltf-model') && !this.el.getObject3D('mesh');
    if (this.cargaPendiente) this.sistema.esperando++;

    var self = this;
    this.alSet = function (e) {
      if (e.detail.type !== 'mesh') return;
      // Entidad hija con su propio "colisionable": ella se encarga
      if (e.target !== self.el && e.target.hasAttribute && e.target.hasAttribute('colisionable')) return;
      self.programar(0);
    };
    this.alQuitar = function (e) {
      if (e.target === self.el && e.detail.type === 'mesh') self.limpiar();
    };
    this.alCambiar = function (e) {
      if (e.target !== self.el) return;
      var n = e.detail.name;
      if (n === 'geometry') self.programar(0);
      else if (self.data.seguir && (n === 'position' || n === 'rotation' || n === 'scale')) self.programar(150);
    };
    this.alError = function () { self.liberarEspera(); };

    this.el.addEventListener('object3dset', this.alSet);
    this.el.addEventListener('object3dremove', this.alQuitar);
    this.el.addEventListener('componentchanged', this.alCambiar);
    this.el.addEventListener('model-error', this.alError);

    if (this.el.getObject3D('mesh')) this.programar(0);
  },

  update: function (anterior) {
    // Si cambian los parámetros del componente, regenerar
    if (anterior && Object.keys(anterior).length) this.programar(0);
  },

  remove: function () {
    clearTimeout(this.timer);
    this.limpiar();
    this.liberarEspera();
    this.el.removeEventListener('object3dset', this.alSet);
    this.el.removeEventListener('object3dremove', this.alQuitar);
    this.el.removeEventListener('componentchanged', this.alCambiar);
    this.el.removeEventListener('model-error', this.alError);
  },

  // Llamar a mano si mueves el objeto con object3D.position directamente
  regenerar: function () { this.programar(0); },

  programar: function (ms) {
    var self = this;
    clearTimeout(this.timer);
    this.timer = setTimeout(function () { self.generar(); }, ms);
  },

  liberarEspera: function () {
    if (this.cargaPendiente) { this.cargaPendiente = false; this.sistema.esperando--; }
  },

  limpiar: function () {
    if (this.cuerpo) { this.sistema.quitarCuerpo(this.cuerpo); this.cuerpo = 0; }
    for (var i = 0; i < this.copias.length; i++) {
      if (this.copias[i].parent) this.copias[i].parent.remove(this.copias[i]);
    }
    this.copias = [];
  },

  normalizar: function (lista) {
    return lista.map(function (n) { return String(n).trim().toLowerCase(); })
                .filter(function (n) { return n.length; });
  },

  nombres: function (obj, raiz) {
    var salida = [], nodo = obj;
    while (nodo) {
      var nombre = ((nodo.userData && nodo.userData.name) || nodo.name || '').toLowerCase();
      if (nombre) salida.push(nombre);
      if (nodo === raiz) break;
      nodo = nodo.parent;
    }
    return salida;
  },

  contiene: function (nombres, palabras) {
    for (var i = 0; i < nombres.length; i++)
      for (var j = 0; j < palabras.length; j++)
        if (nombres[i].indexOf(palabras[j]) !== -1) return true;
    return false;
  },

  // Recorre el modelo sin meterse en entidades hijas que tengan su propio colisionable
  recorrer: function (nodo, raiz, salida) {
    if (nodo !== raiz && nodo.el && nodo.el !== this.el &&
        (nodo.el.hasAttribute('colisionable') || nodo.el.hasAttribute('sin-colision'))) return;
    if (nodo.userData && nodo.userData.esCopiaColision) return;
    if (nodo.isMesh) salida.push(nodo);
    var hijos = nodo.children;
    for (var i = 0; i < hijos.length; i++) this.recorrer(hijos[i], raiz, salida);
  },

  generar: function () {
    this.limpiar();
    var s = this.sistema, d = this.data;
    var raiz = this.el.object3D;
    raiz.updateWorldMatrix(true, true);

    var incluir = this.normalizar(d.incluir);
    var excluir = this.normalizar(d.excluir);

    var todas = [];
    this.recorrer(raiz, raiz, todas);

    var self = this, elegidas = [];
    todas.forEach(function (malla) {
      var nombres = self.nombres(malla, raiz);
      if (excluir.length && self.contiene(nombres, excluir)) return;
      if (incluir.length && !self.contiene(nombres, incluir)) return;
      elegidas.push(malla);
    });

    if (incluir.length && !elegidas.length && todas.length) {
      console.warn('[colisiones] Ningún nombre de "incluir" coincidió; se usarán todas las mallas.');
      elegidas = todas;
    }

    this.cuerpo = s.crearCuerpo(this.el);
    /* dic. 2026: las piezas que son MUEBLES (vitrinas, maquetas, mamparas, retablos…) se marcan aparte: el camino
       de las huellas, el recorrido y la gente que camina las rodean siempre con espacio para una persona */
    var MUEBLE = /vitrina|maqueta|mampara|pedestal|peana|mesa|exhib|retablo|carta|cube|banca|biombo|panel|vitral_obra|ofrenda|altar/;
    var etiq = ((this.el.id || '') + ' ' + (this.el.getAttribute('class') || '')).toLowerCase(), todoMueble = this.el.id !== 'museo-modelo' && MUEBLE.test(etiq);
    elegidas.forEach(function (malla) { s.encolar(self.cuerpo, malla, d.alturaMin, d.alturaMax, todoMueble || MUEBLE.test(self.nombres(malla, raiz).join(' '))); });
    if (!elegidas.length) s.terminarCuerpo(s.cuerpos.get(this.cuerpo));
    this.liberarEspera();

    if (d.debug) {
      var material = new THREE.MeshBasicMaterial({ color: 0xff0000, side: THREE.DoubleSide, wireframe: true });
      elegidas.forEach(function (o) {
        var copia = new THREE.Mesh(o.geometry, material);
        copia.userData.esCopiaColision = true;
        copia.frustumCulled = false;
        o.add(copia);
        self.copias.push(copia);
      });
    }

    // Nodos internos del modelo (no entidades): no recalcular su matriz local cada frame
    if (d.estatico) {
      raiz.traverse(function (o) { if (o !== raiz && !o.el) o.matrixAutoUpdate = false; });
    }
  }
});

/* ======================================================================
   COMPONENTE "auto-colision" (se pone en un contenedor)
   Toda entidad que se agregue dentro (desde HTML o desde JS) recibe
   "colisionable" automáticamente. Para excluir una, ponle el atributo
   sin-colision o la clase "sin-colision".
   ====================================================================== */
AFRAME.registerComponent('auto-colision', {
  schema: {
    config:  { type: 'string', default: '' },   // se pasa tal cual a "colisionable"
    ignorar: { type: 'string', default: '[sin-colision], .sin-colision' }
  },

  init: function () {
    var self = this;
    this.observador = new MutationObserver(function (cambios) {
      for (var i = 0; i < cambios.length; i++) {
        var nodos = cambios[i].addedNodes;
        for (var j = 0; j < nodos.length; j++) self.revisarArbol(nodos[j]);
      }
    });
    this.observador.observe(this.el, { childList: true, subtree: true });
    var hijos = this.el.children;
    for (var k = 0; k < hijos.length; k++) this.revisarArbol(hijos[k]);
  },

  remove: function () { this.observador.disconnect(); },

  revisarArbol: function (nodo) {
    if (nodo.nodeType !== 1) return;
    this.revisar(nodo);
    var internos = nodo.querySelectorAll('*');
    for (var i = 0; i < internos.length; i++) this.revisar(internos[i]);
  },

  revisar: function (el) {
    if (!el.isEntity || el === this.el || el.hasAttribute('colisionable')) return;
    if (this.data.ignorar && el.closest(this.data.ignorar)) return;
    el.setAttribute('colisionable', this.data.config);
  }
});

/* ======================================================================
   COMPONENTE "caminante" (se pone en el #player)
   ----------------------------------------------------------------------
   Movimiento tipo "chocar y deslizar", sin rebotes:
     1. Antes de moverse, se quita la parte del movimiento que va HACIA
        las paredes que ya se están tocando → presionar contra una pared
        no mete al jugador en ella, así que no hay nada que corregir.
     2. El paso se divide en sub-pasos cortos (no atraviesa objetos).
     3. Si aun así hay penetración, se corrige primero la más profunda,
        a lo largo de la normal de la pared, y se repite (máx. 6 veces).
   Detección EXACTA círculo vs. triángulo (ya no se usan 8 rayos):
     cada triángulo se corta a la altura de rodillas, cadera y pecho, y
     se mide la distancia real del jugador a ese corte. Así no hay
     "huecos" entre rayos que hagan perder el contacto, y las esquinas
     de vitrinas y marcos de puertas empujan suave, no de golpe.
   ====================================================================== */
AFRAME.registerComponent('caminante', {
  schema: {
    velocidad:   { default: 5 },
    correr:      { default: 10 },
    radio:       { default: 0.7 },
    alturaOjos:  { default: 3.2 },
    alturaSuelo: { default: 0 },
    ajustarAltura: { default: true }  // RePág / AvPág suben o bajan la cámara
  },

  init: function () {
    this.sistema = this.el.sceneEl.systems.colisiones;
    this.teclas = {};
    this.quat = new THREE.Quaternion();
    this.euler = new THREE.Euler(0, 0, 0, 'YXZ');

    this.piel = 0.03;      // margen para detectar "estoy tocando la pared"
    this.pasoMax = 0.15;   // tamaño máximo de sub-paso (m)

    // Alturas de corte como FRACCIÓN de la altura de los ojos
    // (rodillas, cadera, pecho). Si subes la cámara, suben con ella.
    this.alturas = [0.12, 0.5, 0.85];

    // Contactos (normales de pared) sin crear basura por frame
    this.maxC = 12;
    this.cN = new Float32Array(this.maxC * 2);  // normales x,z
    this.cP = new Float32Array(this.maxC);      // penetración
    this.nC = 0;
    this.contactos = new Float32Array(this.maxC * 2);
    this.nContactos = 0;
    this.versionContactos = -1;
    this.cX = 0; this.cZ = 0;   // posición donde se midieron los contactos
    this._mov = { x: 0, z: 0 };
    // Joystick táctil: x = derecha(+)/izquierda(-), y = atrás(+)/adelante(-), m = fuerza 0..1
    this.joy = { x: 0, y: 0, m: 0 };

    var self = this;
    this.alPresionar = function (e) {
      self.teclas[e.code] = true;
      if (self.data.ajustarAltura && (e.code === 'PageUp' || e.code === 'PageDown')) {
        var nueva = self.data.alturaOjos + (e.code === 'PageUp' ? 0.1 : -0.1);
        nueva = Math.max(0.5, Math.round(nueva * 10) / 10);
        self.el.setAttribute('caminante', 'alturaOjos', nueva);
        console.log('[caminante] alturaOjos =', nueva, '→ copia este valor en el HTML');
      }
    };
    this.alSoltar = function (e) { self.teclas[e.code] = false; };
    this.alPerderFoco = function () { self.teclas = {}; };
    window.addEventListener('keydown', this.alPresionar);
    window.addEventListener('keyup', this.alSoltar);
    window.addEventListener('blur', this.alPerderFoco);
  },

  remove: function () {
    window.removeEventListener('keydown', this.alPresionar);
    window.removeEventListener('keyup', this.alSoltar);
    window.removeEventListener('blur', this.alPerderFoco);
  },

  tick: function (t, dtMs) {
    var camara = this.el.sceneEl.camera;
    if (!dtMs || !camara) return;

    var d = this.data;
    var pos = this.el.object3D.position;
    pos.y = d.alturaSuelo + d.alturaOjos;

    if (!this.sistema.listo) return;

    var k = this.teclas, j = this.joy, fuerza = 1, conJoy = false;
    var adelante = (k.KeyW || k.ArrowUp ? 1 : 0) - (k.KeyS || k.ArrowDown ? 1 : 0);
    var lado = (k.KeyD || k.ArrowRight ? 1 : 0) - (k.KeyA || k.ArrowLeft ? 1 : 0);
    if (!adelante && !lado && j.m > 0.12) {      // sin teclas: manda el joystick
      /* EN EL CELULAR, MÁS DESPACIO Y SIN SUSTOS (personas que nunca han jugado se perdían):
         · curva suave: empujar poco = caminar muy lento; el tope = caminar normal (ya no corre)
         · arranque gradual (~0.5 s) en lugar de salir disparado
         · 68 % de la velocidad del teclado (antes 60 %: se sentía lento) */
      adelante = -j.y; lado = j.x; conJoy = true;
      fuerza = (0.18 + 0.82 * Math.pow(Math.min(1, (j.m - 0.12) / 0.88), 1.7)) * 0.68;   /* un poco más ágil (antes 0.6) */
      this.rampa = Math.min(1, (this.rampa || 0) + Math.min(dtMs, 50) / 500);
      fuerza *= 0.25 + 0.75 * this.rampa;
    } else if (!adelante && !lado) this.rampa = 0;
    if (!adelante && !lado) return;

    camara.getWorldQuaternion(this.quat);
    this.euler.setFromQuaternion(this.quat);
    var yaw = this.euler.y;
    var mx = -Math.sin(yaw) * adelante + Math.cos(yaw) * lado;
    var mz = -Math.cos(yaw) * adelante - Math.sin(yaw) * lado;
    var largo = Math.sqrt(mx * mx + mz * mz);
    if (!largo) return;

    var dt = Math.min(dtMs, 40) / 1000;   /* teléfonos a 25 cuadros por segundo ya no pierden pasos (antes el tope de 30 ms los frenaba) */
    var corre = !conJoy && (k.ShiftLeft || k.ShiftRight);     // correr solo con Shift (el joystick ya no corre)
    var vel = (corre ? d.correr : d.velocidad) * Math.min(1, fuerza);
    this.mover(pos, (mx / largo) * vel * dt, (mz / largo) * vel * dt);
  },

  // Quita del movimiento la parte que va hacia las paredes tocadas
  proyectar: function (mov) {
    var c = this.contactos;
    for (var pasada = 0; pasada < 3; pasada++) {
      var cambio = false;
      for (var i = 0; i < this.nContactos; i++) {
        var nx = c[i * 2], nz = c[i * 2 + 1];
        var dot = mov.x * nx + mov.z * nz;
        if (dot < 0) { mov.x -= nx * dot; mov.z -= nz * dot; cambio = true; }
      }
      if (!cambio) break;
    }
    // Esquina interior (dos paredes que se cierran): quedarse quieto
    for (var j = 0; j < this.nContactos; j++) {
      if (mov.x * c[j * 2] + mov.z * c[j * 2 + 1] < -1e-6) { mov.x = 0; mov.z = 0; return; }
    }
  },

  mover: function (pos, movX, movZ) {
    // Los contactos viejos no valen si cambió la escena o si el jugador
    // fue movido desde fuera (teletransporte, otro script, etc.)
    var ddx = pos.x - this.cX, ddz = pos.z - this.cZ;
    if (this.versionContactos !== this.sistema.version || ddx * ddx + ddz * ddz > 1e-4) {
      this.nContactos = 0;
      this.resolver(pos);
    }

    var mov = this._mov;
    mov.x = movX; mov.z = movZ;
    this.proyectar(mov);

    var dist = Math.sqrt(mov.x * mov.x + mov.z * mov.z);
    if (dist < 1e-6) return;  // empujando de frente a la pared: no se mueve, no rebota

    var restante = dist;
    while (restante > 1e-6) {
      var largo = Math.sqrt(mov.x * mov.x + mov.z * mov.z);
      if (largo < 1e-6) break;
      var paso = Math.min(this.pasoMax, restante);
      pos.x += (mov.x / largo) * paso;
      pos.z += (mov.z / largo) * paso;
      restante -= paso;

      this.resolver(pos);
      this.proyectar(mov);   // deslizar por la nueva pared en el siguiente sub-paso
    }
  },

  // Saca al jugador de las paredes: primero la penetración más profunda
  resolver: function (pos) {
    for (var it = 0; ; it++) {
      this.evaluar(pos);
      var mayor = 1e-4, idx = -1;
      for (var i = 0; i < this.nC; i++) {
        if (this.cP[i] > mayor) { mayor = this.cP[i]; idx = i; }
      }
      if (idx < 0 || it >= 6) break;
      pos.x += this.cN[idx * 2] * mayor;
      pos.z += this.cN[idx * 2 + 1] * mayor;
    }
    // Guardar las paredes que se tocan para el siguiente frame
    this.contactos.set(this.cN);
    this.nContactos = this.nC;
    this.versionContactos = this.sistema.version;
    this.cX = pos.x; this.cZ = pos.z;
  },

  agregarContacto: function (nx, nz, pen) {
    var cN = this.cN, cP = this.cP;
    for (var i = 0; i < this.nC; i++) {
      if (cN[i * 2] * nx + cN[i * 2 + 1] * nz > 0.985) {   // misma pared
        if (pen > cP[i]) { cP[i] = pen; cN[i * 2] = nx; cN[i * 2 + 1] = nz; }
        return;
      }
    }
    if (this.nC < this.maxC) {
      cN[this.nC * 2] = nx; cN[this.nC * 2 + 1] = nz; cP[this.nC] = pen;
      this.nC++;
      return;
    }
    // Lista llena: reemplazar el contacto menos profundo si este es más profundo
    var menor = 0;
    for (var j = 1; j < this.nC; j++) if (cP[j] < cP[menor]) menor = j;
    if (pen > cP[menor]) { cN[menor * 2] = nx; cN[menor * 2 + 1] = nz; cP[menor] = pen; }
  },

  // Corta cada triángulo cercano a varias alturas y mide la distancia
  // exacta (2D) del centro del jugador a ese corte → normal + penetración
  evaluar: function (pos) {
    var s = this.sistema;
    var d = this.data;
    var r = d.radio;
    var alcance = r + this.piel;
    var alcance2 = alcance * alcance;
    this.nC = 0;

    var n = s.recolectar(pos.x, pos.z, alcance);
    if (!n) return;

    var tri = s.tri, cand = s.cand, alturas = this.alturas;
    var ox = pos.x, oz = pos.z;

    for (var c = 0; c < n; c++) {
      var o = cand[c] * 9;
      var x0 = tri[o],     y0 = tri[o + 1], z0 = tri[o + 2];
      var x1 = tri[o + 3], y1 = tri[o + 4], z1 = tri[o + 5];
      var x2 = tri[o + 6], y2 = tri[o + 7], z2 = tri[o + 8];

      // Descarte rápido por caja 2D
      if (Math.min(x0, x1, x2) > ox + alcance || Math.max(x0, x1, x2) < ox - alcance ||
          Math.min(z0, z1, z2) > oz + alcance || Math.max(z0, z1, z2) < oz - alcance) continue;

      var mejorD2 = alcance2, bnx = 0, bnz = 0, hay = false;

      for (var hi = 0; hi < alturas.length; hi++) {
        var h = d.alturaSuelo + alturas[hi] * d.alturaOjos;
        var d0 = y0 - h, d1 = y1 - h, d2 = y2 - h;
        if ((d0 > 0 && d1 > 0 && d2 > 0) || (d0 <= 0 && d1 <= 0 && d2 <= 0)) continue;

        // Segmento donde el plano horizontal corta al triángulo
        var ax, az, bx, bz, k = 0, tt;
        if ((d0 <= 0) !== (d1 <= 0)) { tt = d0 / (d0 - d1); ax = x0 + (x1 - x0) * tt; az = z0 + (z1 - z0) * tt; k = 1; }
        if ((d1 <= 0) !== (d2 <= 0)) {
          tt = d1 / (d1 - d2);
          if (k) { bx = x1 + (x2 - x1) * tt; bz = z1 + (z2 - z1) * tt; }
          else   { ax = x1 + (x2 - x1) * tt; az = z1 + (z2 - z1) * tt; }
          k++;
        }
        if (k < 2 && (d2 <= 0) !== (d0 <= 0)) { tt = d2 / (d2 - d0); bx = x2 + (x0 - x2) * tt; bz = z2 + (z0 - z2) * tt; k++; }
        if (k < 2) continue;

        // Punto más cercano del segmento al centro del jugador
        var sx = bx - ax, sz = bz - az;
        var l2 = sx * sx + sz * sz;
        var u = l2 > 1e-12 ? ((ox - ax) * sx + (oz - az) * sz) / l2 : 0;
        if (u < 0) u = 0; else if (u > 1) u = 1;
        var px = ox - (ax + sx * u), pz = oz - (az + sz * u);
        var dd = px * px + pz * pz;

        if (dd < mejorD2) {
          var dist = Math.sqrt(dd);
          if (dist > 1e-6) {
            bnx = px / dist; bnz = pz / dist;
          } else {
            // Centro justo sobre la superficie: usar la normal de la cara
            var nx = (y1 - y0) * (z2 - z0) - (z1 - z0) * (y2 - y0);
            var nz = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
            var ln = Math.sqrt(nx * nx + nz * nz);
            if (ln < 1e-9) continue;
            bnx = nx / ln; bnz = nz / ln;
          }
          mejorD2 = dd; hay = true;
        }
      }

      if (hay) this.agregarContacto(bnx, bnz, r - Math.sqrt(mejorD2));
    }
  }
});



/* ======================================================================
   SISTEMA "rendimiento"
   - Limita la resolución en pantallas de alta densidad (celulares 3x, 4K).
   - Resolución adaptable: si los FPS bajan, reduce un poco la resolución
     interna; si sobran, la sube. Así el recorrido se mantiene fluido.
   - Detiene el dibujado 3D mientras está abierta la ficha (modal): la
     tarjeta de video queda libre para el video o YouTube.
   - Ahorro en reposo: si la persona está quieta (no camina, no gira, nada
     se anima), la sala se dibuja a 30 cuadros por segundo en vez de 60.
     La imagen es la misma, pero la tarjeta de video trabaja la mitad: el
     equipo se calienta menos y la batería dura más. En cuanto hay
     movimiento vuelve a toda velocidad en ese mismo cuadro.
   ====================================================================== */
AFRAME.registerSystem('rendimiento', {
  schema: {
    adaptable:  { default: true },
    fpsMinimo:  { default: 45 },   // por debajo de esto baja la resolución
    fpsHolgado: { default: 57 },   // por encima de esto la vuelve a subir
    escalaMin:  { default: 0.6 },
    dprMax:     { default: 1.5 },  // densidad de píxeles máxima
    ahorro:     { default: true }, // dibujar más lento cuando nada se mueve
    /* TRES VELOCIDADES (en cualquier calidad: alta, media o baja):
         · te mueves o giras la vista      → a toda velocidad (lo que de verdad se nota)
         · solo se anima algo decorativo    → fpsAnimacion (lámparas, huellas, polvo, obras que aparecen…:
                                              a 30 se ven igual y la tarjeta de video trabaja la mitad)
         · no se mueve nada                 → fpsReposo
       La imagen es la misma; el equipo se calienta mucho menos. */
    fpsAnimacion: { default: 30 },
    fpsReposo:  { default: 20 },   // cuadros por segundo en reposo (antes 30)
    fpsAnimacionTelefono: { default: 20 },
    /* TELÉFONO FRESCO: en teléfonos y tabletas la sala se dibuja a un ritmo menor y con menos píxeles.
       Se ve igual de bien en una pantalla chica, pero el teléfono trabaja mucho menos: se calienta menos
       y la batería dura más. (0 en fpsTelefono = sin tope, como en computadora) */
    fpsTelefono:       { default: 30 },   // cuadros por segundo al caminar o girar en el teléfono
    fpsReposoTelefono: { default: 12 },   // cuadros por segundo en el teléfono cuando estás quieto
    dprTelefono:       { default: 0.85 }, // densidad de píxeles en el teléfono AL MOVERTE (el movimiento disimula; ver el arreglo del tope abajo)
    /* NITIDEZ AL DETENERTE (teléfono): cuando dejas de caminar y de girar (lo normal al leer), la sala se
       dibuja con más píxeles: los textos de muros, placas y cédulas se leen a media distancia. Al moverte
       vuelve a la resolución ligera. Quieto se dibuja a 12–20 cuadros por segundo, así que con más píxeles
       el teléfono hace casi el mismo trabajo que caminando: no hay lag ni se calienta más. */
    dprNitido:         { default: 1.5 },  // densidad de píxeles en el teléfono cuando estás quieto (calidad media: 1.3, baja: 1.05)
    nitidoTras:        { default: 350 },  // (ms) quieto este tiempo → pasa a nítido
    escalaMinTelefono: { default: 0.8 },  // el ajuste automático ya no baja el teléfono a la mitad (antes 0.6)
    /* PAUSA POR INACTIVIDAD (solo teléfono y tableta): si nadie toca la pantalla en estos segundos, la sala deja
       de dibujar y muestra «Toca para continuar». El sonido sigue. 0 = nunca se pausa */
    pausaInactividad:  { default: 60 }
  },

  init: function () {
    this.escala = 1;
    this.acum = 0; this.frames = 0; this.espera = 0;
    this.pausado = false;
    // Ahorro en reposo
    this.hasta = 0;                      // hasta este momento se dibuja a toda velocidad (te mueves)
    this.animaHasta = 0;                 // hasta este momento algo decorativo se anima (velocidad media)
    this.ultimoDibujo = 0;
    this.estado = new Float64Array(12);  // cámara y jugador en el último cuadro
    this.dibujados = 0; this.omitidos = 0;   // para el medidor (?rendimiento=1)
    this.enReposo = false;
    var self = this, escena = this.el;
    var movil = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
    this.movil = !!movil;
    this.dprBase = Math.min(window.devicePixelRatio || 1, movil ? this.data.dprTelefono : this.data.dprMax);

    var aplicar = function () { self.aplicar(); self.envolver(); self.envolverCalculo(); self.vigilarInactividad(); };
    if (escena.renderer) aplicar(); else escena.addEventListener('renderstart', aplicar, { once: true });
    // Cualquier parte del museo puede pedir "dibuja a tope un rato" (una obra que aparece, un aviso…)
    escena.addEventListener('museo-actividad', function (e) { self.actividad(e.detail && e.detail.ms); });
    window.addEventListener('resize', function () { self.movimiento(600); });

    // Pausar / reanudar el dibujado (lo pide sala-3d.js al abrir/cerrar la ficha)
    escena.addEventListener('museo-render', function (e) { self.pausar(!!(e.detail && e.detail.pausado)); });
    document.addEventListener('visibilitychange', function () { self.acum = 0; self.frames = 0; });
  },

  aplicar: function () {
    var r = this.el.renderer;
    if (!r) return;
    var pr = this.dprBase * this.escala;
    if (this.movil && this.nitido) pr = Math.max(pr, this.dprNitidoReal());
    if (Math.abs(r.getPixelRatio() - pr) < 0.001 && this.yaAplicado) return;
    this.yaAplicado = true;
    /* EL ARREGLO PRINCIPAL DEL TELÉFONO: el tope de A-Frame (maxCanvas 1920×1080) se calcula con la densidad
       de la pantalla (×3 en muchos teléfonos), no con la que usa la sala. En vertical la sala se dibujaba a
       ~170×360 píxeles estirados a toda la pantalla: por eso los textos se veían pixelados. En el teléfono la
       densidad ya la limita este sistema (0.85 al moverte, hasta 1.5 quieto), así que ese tope sobra. */
    if (this.movil && this.el.maxCanvasSize && this.el.maxCanvasSize.width !== -1) this.el.maxCanvasSize = { width: -1, height: -1 };
    r.setPixelRatio(pr);
    if (this.el.resize) this.el.resize();   // A-Frame recalcula el tamaño respetando maxCanvas
  },

  /* densidad para leer: la del teléfono hasta dprNitido (en calidad baja, un poco menos) */
  dprNitidoReal: function () {
    var d = Math.min(window.devicePixelRatio || 1, +this.data.dprNitido || 1);
    try { var gn = window.S3D_GAMA_NIVEL; if (gn === 'baja') d = Math.min(d, 1.05); else if (gn !== 'alta') d = Math.min(d, 1.3); } catch (e) {}
    return Math.max(d, this.dprBase * this.escala);
  },
  /* cambia entre ligero (moviéndote) y nítido (quieto). Se llama justo ANTES de dibujar un cuadro,
     así el lienzo nuevo se pinta en ese mismo cuadro (sin parpadeo negro). */
  ponerNitido: function (si) {
    if (this.nitido === si) return;
    this.nitido = si;
    this.aplicar();
    this.seMovio();          /* el cambio de tamaño del lienzo no cuenta como "te moviste" */
  },

  pausar: function (si) {
    var escena = this.el, r = escena.renderer;
    if (!r || this.pausado === si || escena.is('vr-mode')) return;
    this.pausado = si;
    r.setAnimationLoop(si ? null : escena.render);
    this.acum = 0; this.frames = 0; this.espera = 1500;
    if (!si) this.movimiento(800);
  },

  // Algo decorativo se anima durante "ms" milisegundos (por defecto 0.7 s): velocidad media
  actividad: function (ms) {
    var t = performance.now() + (ms > 0 ? ms : 700);
    if (t > this.animaHasta) this.animaHasta = t;
  },
  // La persona se mueve o cambia la vista: velocidad completa
  movimiento: function (ms) {
    var t = performance.now() + (ms > 0 ? ms : 700);
    if (t > this.hasta) this.hasta = t;
  },

  // ¿Cambió la vista desde el último cuadro? (posición y giro de la cámara y del jugador)
  seMovio: function () {
    var cam = this.el.camera, e = this.estado;
    if (!cam || !cam.el) return true;
    var c = cam.el.object3D, p = c.parent || c, lienzo = this.el.canvas;
    var v0 = c.rotation.x, v1 = c.rotation.y, v2 = c.position.x, v3 = c.position.y, v4 = c.position.z,
        v5 = p.position.x, v6 = p.position.y, v7 = p.position.z, v8 = p.rotation.y,
        v9 = cam.fov * (cam.zoom || 1), v10 = lienzo ? lienzo.width : 0, v11 = lienzo ? lienzo.height : 0;
    if (e[0] === v0 && e[1] === v1 && e[2] === v2 && e[3] === v3 && e[4] === v4 && e[5] === v5 &&
        e[6] === v6 && e[7] === v7 && e[8] === v8 && e[9] === v9 && e[10] === v10 && e[11] === v11) return false;
    e[0] = v0; e[1] = v1; e[2] = v2; e[3] = v3; e[4] = v4; e[5] = v5;
    e[6] = v6; e[7] = v7; e[8] = v8; e[9] = v9; e[10] = v10; e[11] = v11;
    return true;
  },

  // Se interpone en el "dibujar" del motor: en reposo deja pasar solo 30 cuadros por segundo.
  // Lo que no se dibuja no se borra: en pantalla queda el último cuadro, sin parpadeos.
  envolver: function () {
    var r = this.el.renderer, self = this, escena = this.el;
    if (!r || r.__museoAhorro) return;
    r.__museoAhorro = true;
    var dibujar = r.render;
    r.render = function (escena3D, camara) {
      if (self.movil && self.calculoEnvuelto && self.data.ahorro && escena3D === escena.object3D && !r.xr.isPresenting && r.getRenderTarget() === null) {
        /* en teléfono ya decidió el cálculo (abajo): si este cuadro no se calculó, tampoco se dibuja */
        if (self.saltoCuadro) { self.omitidos++; return; }
        self.dibujados++;
        dibujar.call(r, escena3D, camara);
        return;
      }
      if (self.data.ahorro && escena3D === escena.object3D && !r.xr.isPresenting && r.getRenderTarget() === null) {
        var ahora = performance.now();
        if (self.seMovio()) self.hasta = Math.max(self.hasta, ahora + 700);
        var moviendo = ahora < self.hasta, animando = ahora < self.animaHasta;
        self.enReposo = !moviendo;
        var tope = self.movil
          ? (moviendo ? self.data.fpsTelefono : animando ? self.data.fpsAnimacionTelefono : self.data.fpsReposoTelefono)
          : (moviendo ? 0 : animando ? self.data.fpsAnimacion : self.data.fpsReposo);
        if (tope > 0 && ahora - self.ultimoDibujo < 1000 / tope - 5) { self.omitidos++; return; }
        self.ultimoDibujo = ahora;
        self.dibujados++;
      }
      dibujar.call(r, escena3D, camara);
    };
  },

  /* Velocidad que la sala ELIGE al moverte (en teléfono, fpsTelefono; en computadora, 0 = la de la pantalla).
     Los medidores comparan contra esto: ir a 30 a propósito no es "ir lento" ni son "tirones". */
  topeElegido: function () { return this.movil && this.calculoEnvuelto ? (+this.data.fpsTelefono || 0) : 0; },
  /* lleva lo medido a la escala de 60 (así fpsMinimo y fpsHolgado sirven igual en teléfono y computadora) */
  fpsNormal: function (fps) { var c = this.topeElegido(); return c > 0 && c < 60 ? fps * 60 / c : fps; },

  /* EL CÁLCULO TAMBIÉN DESCANSA (solo teléfono): antes, aunque un cuadro no se dibujara, todo el código de la
     sala (huellas, efectos, revisiones…) corría igual 60 veces por segundo. Ahora en teléfono el cálculo va al
     mismo ritmo que el dibujo (30 al moverte, 20 con animaciones, 12 quieto). El tiempo que se salta se suma
     al siguiente cuadro, así que todo se mueve a la misma velocidad de siempre, solo con menos trabajo. */
  envolverCalculo: function () {
    var self = this, escena = this.el;
    if (!this.movil || !this.data.ahorro || this.calculoEnvuelto || typeof escena.tick !== 'function') return;
    this.calculoEnvuelto = true;
    var tickOrig = escena.tick, tockOrig = escena.tock, acum = 0, ultimo = 0;
    escena.tick = function (t, dt) {
      var ahora = performance.now();
      if (self.pausado || (escena.is && escena.is('vr-mode'))) { self.saltoCuadro = false; return tickOrig.call(this, t, dt); }
      if (self.seMovio()) self.hasta = Math.max(self.hasta, ahora + 700);
      var moviendo = ahora < self.hasta, animando = ahora < self.animaHasta;
      self.enReposo = !moviendo;
      var tope = moviendo ? self.data.fpsTelefono : animando ? self.data.fpsAnimacionTelefono : self.data.fpsReposoTelefono;
      if (tope > 0 && ahora - ultimo < 1000 / tope - 5) { self.saltoCuadro = true; acum += dt || 0; return; }
      self.saltoCuadro = false; ultimo = ahora;
      /* nítido si llevas un momento quieto; ligero en cuanto te mueves (este cuadro sí se dibuja) */
      if (moviendo) self.quietoDesde = 0; else if (!self.quietoDesde) self.quietoDesde = ahora;
      self.ponerNitido(!moviendo && ahora - self.quietoDesde >= (+self.data.nitidoTras || 0));
      var paso = Math.min(250, (dt || 0) + acum); acum = 0;
      return tickOrig.call(this, t, paso);
    };
    if (typeof tockOrig === 'function') {
      escena.tock = function () { if (self.saltoCuadro) return; return tockOrig.apply(this, arguments); };
    }
  },

  /* PAUSA POR INACTIVIDAD (teléfono): el teléfono olvidado sobre la mesa con la sala abierta es cuando más se calienta */
  vigilarInactividad: function () {
    var self = this, seg = +this.data.pausaInactividad || 0;
    if (!this.movil || seg <= 0 || this.inactividadLista) return;
    this.inactividadLista = true;
    var ultimoToque = performance.now(), capa = null, enPausa = false, html = document.documentElement;
    function tocar() {
      ultimoToque = performance.now();
      if (enPausa) reanudar();
    }
    ['touchstart', 'pointerdown', 'keydown', 'wheel'].forEach(function (ev) { document.addEventListener(ev, tocar, { capture: true, passive: true }); });
    function pausar() {
      if (enPausa || self.pausado) return;                       /* la ficha abierta ya pausa el dibujo por su cuenta */
      enPausa = true; self.pausar(true);
      if (!capa) {
        capa = document.createElement('button'); capa.type = 'button'; capa.className = 'mm-pausa-fresca';
        capa.setAttribute('aria-label', 'Sala en pausa para cuidar tu teléfono. Toca para continuar.');
        capa.innerHTML = '<span><b>Sala en pausa</b><small>Para cuidar tu teléfono y tu batería</small><em>Toca para continuar</em></span>';
        capa.style.cssText = 'position:fixed;inset:0;z-index:2147483000;border:0;margin:0;padding:24px;display:flex;align-items:center;justify-content:center;' +
          'background:rgba(10,8,6,.62);-webkit-backdrop-filter:blur(3px);backdrop-filter:blur(3px);color:#f6e7c4;font:inherit;text-align:center;cursor:pointer';
        var est = document.createElement('style');
        est.textContent = '.mm-pausa-fresca span{display:flex;flex-direction:column;gap:8px;padding:22px 28px;border-radius:18px;background:rgba(30,20,12,.85);border:1px solid rgba(240,180,74,.55);box-shadow:0 14px 40px rgba(0,0,0,.4)}' +
          '.mm-pausa-fresca b{font:italic 600 22px Georgia,serif}.mm-pausa-fresca small{font-size:13px;opacity:.8}.mm-pausa-fresca em{font-style:normal;font-weight:700;font-size:15px;color:#f0b44a;margin-top:6px}' +
          'html[data-mode="digital"] .mm-pausa-fresca span{background:rgba(6,16,34,.88);border-color:rgba(56,230,212,.55)}html[data-mode="digital"] .mm-pausa-fresca em{color:#38e6d4}';
        document.head.appendChild(est);
        capa.addEventListener('click', function (e) { e.stopPropagation(); reanudar(); });
      }
      document.body.appendChild(capa);
    }
    function reanudar() {
      if (!enPausa) return;
      enPausa = false; ultimoToque = performance.now();
      if (capa && capa.parentNode) capa.parentNode.removeChild(capa);
      self.pausar(false);
    }
    setInterval(function () {
      if (enPausa || document.hidden || self.pausado) { if (self.pausado && !enPausa) ultimoToque = performance.now(); return; }
      if (html.classList.contains('mm-guiado')) { ultimoToque = performance.now(); return; }   /* recorrido guiado: avanza solo */
      if (performance.now() - ultimoToque > seg * 1000) pausar();
    }, 2000);
  },

  tick: function (t, dt) {
    if (!this.data.adaptable || !dt || dt > 250 || document.hidden) return;
    // En reposo la tarjeta de video trabaja la mitad: esa medida no sirve para decidir la calidad
    if (this.enReposo) { this.acum = 0; this.frames = 0; return; }
    if (this.espera > 0) { this.espera -= dt; return; }
    this.acum += dt; this.frames++;
    if (this.acum < 2000) return;

    var fps = this.fpsNormal(this.frames * 1000 / this.acum);
    this.acum = 0; this.frames = 0;
    /* dic. 2026: cambiar la resolución rehace el lienzo de la tarjeta de video (en algunos equipos, una pausa de
       0,2 a 1,8 s). Antes podía cambiar cada 2 s y subía y bajaba (60 → 90 → 100 %). Ahora: baja solo si va lenta
       2 mediciones seguidas (4 s), sube solo tras 5 holgadas seguidas (10 s), ESTANDO QUIETO, y como mucho una
       vez cada 20 s; así casi nunca cambia y, si cambia hacia arriba, no es mientras caminas. */
    var antes = this.escala, ahora = performance.now();
    this.lentas = fps < this.data.fpsMinimo ? (this.lentas || 0) + 1 : 0;
    this.holgadas = fps > this.data.fpsHolgado ? (this.holgadas || 0) + 1 : 0;
    var quieto = ahora > this.hasta + 1500;
    if (this.lentas >= 2) { this.escala = Math.max(this.movil ? Math.max(this.data.escalaMin, +this.data.escalaMinTelefono || 0) : this.data.escalaMin, this.escala - 0.15); this.lentas = 0; }
    else if (this.holgadas >= 5 && quieto && ahora - (this.ultimoCambio || 0) > 20000) { this.escala = Math.min(1, this.escala + 0.1); this.holgadas = 0; }
    if (this.escala !== antes) {
      this.aplicar();
      this.ultimoCambio = ahora;
      this.espera = 4000;   // dar tiempo a que se estabilice antes de volver a medir
    }
  }
});

/* ======================================================================
   COMPONENTE "optimizar-modelo" (en el GLB del museo)
   - caraUnica: no dibuja la cara trasera de paredes y objetos (en Blender
     todos los materiales venían "de doble cara"). Casi la mitad de
     trabajo para la tarjeta de video. Si alguna pared desaparece al
     verla desde un lado, pon caraUnica: false.
   ====================================================================== */
AFRAME.registerComponent('optimizar-modelo', {
  schema: {
    caraUnica: { default: false },
    // Materiales que SIEMPRE se dibujan por ambos lados aunque caraUnica esté activo
    // (ej.: "RammedEarth018_1K, StoneBricksSplitface001_1K")
    dobleCara: { type: 'array', default: [] },
    // El edificio no se mueve: sus cientos de piezas ya no se recalculan en cada cuadro.
    // Pon congelar: false si tu GLB trae animaciones hechas en Blender.
    congelar: { default: true },
    /* TEXTURAS A SU MEDIDA: las texturas del GLB más grandes que esto se reducen al cargar (sin tocar Blender).
       En una pantalla de teléfono una textura de 2048 se ve igual que una de 1024, pero ocupa 4 veces más
       memoria de video y la tarjeta trabaja más (se calienta). En computadora se dejan como vienen. */
    texturaMaxTelefono:    { default: 1024 },
    texturaMaxComputadora: { default: 4096 },
    /* MATERIALES LIGEROS EN TELÉFONO: las paredes, pisos y piezas del GLB usan el material más realista (con brillo
       y reflejos), que es el más caro de dibujar. En teléfono se cambia por uno más sencillo que conserva las
       mismas texturas, colores, relieve y luz propia: pierde un poco de brillo y la tarjeta trabaja mucho menos.
       false = dejarlos como vienen */
    materialLigeroTelefono: { default: true }
  },
  init: function () {
    var self = this;
    this.el.addEventListener('model-loaded', function () {
      self.optimizar();
      if (!self.data.congelar) return;
      // Se congela cuando las colisiones ya leyeron la posición de cada pieza
      var col = self.el.getAttribute('colisionable');
      if (col && col.debug) return;                       // en modo "debug" se agregan mallas de ayuda: no congelar
      if (col) self.el.addEventListener('colision-generada', function () { self.congelar(); });
      else setTimeout(function () { self.congelar(); }, 0);
    });
  },
  reducirTexturas: function () {
    var movil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    var tope = movil ? this.data.texturaMaxTelefono : this.data.texturaMaxComputadora;
    if (!tope || tope <= 0) return;
    var hechas = new Set(), CANALES = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap'], n = 0;
    this.el.object3D.traverse(function (o) {
      if (!o.isMesh || !o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        CANALES.forEach(function (k) {
          var t = m && m[k], im = t && t.image;
          if (!t || hechas.has(t) || !im || t.isVideoTexture || t.isCompressedTexture) return;
          hechas.add(t);
          var w = im.width || im.naturalWidth, h = im.height || im.naturalHeight;
          if (!w || !h || Math.max(w, h) <= tope) return;
          try {
            var k2 = tope / Math.max(w, h), cw = Math.max(1, Math.round(w * k2)), ch = Math.max(1, Math.round(h * k2));
            var cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
            var cx = cv.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high';
            cx.drawImage(im, 0, 0, cw, ch);
            if (im.close) { try { im.close(); } catch (e) {} }        /* se suelta la imagen grande */
            t.image = cv; t.needsUpdate = true; n++;
          } catch (e) {}
        });
      });
    });
    if (n && window.console) console.info('[Modelo] ' + n + ' texturas reducidas a ' + tope + ' px para ' + (movil ? 'teléfono' : 'computadora'));
  },
  // Calcula una última vez la posición de todas las piezas y deja de hacerlo en cada cuadro.
  // Si mueves, giras o escalas el museo completo, se recalcula solo en ese momento.
  congelar: function () {
    var modelo = this.el.getObject3D('mesh');
    if (!modelo || modelo.__museoCongelado) return;
    if (modelo.animations && modelo.animations.length) return;   // modelo animado: se deja como está
    var conHueso = false;
    modelo.traverse(function (o) { if (o.isSkinnedMesh) conHueso = true; });
    if (conHueso) return;
    modelo.__museoCongelado = true;
    var original = modelo.updateMatrixWorld;
    var previa = new Float64Array(16), hijos = -1;
    original.call(modelo, true);
    modelo.updateMatrixWorld = function (forzar) {
      var m = this.parent ? this.parent.matrixWorld.elements : null, cambio = this.children.length !== hijos;
      if (m) for (var i = 0; i < 16; i++) { if (m[i] !== previa[i]) { cambio = true; break; } }
      if (!cambio) return;
      if (m) previa.set(m);
      hijos = this.children.length;
      original.call(this, true);
    };
  },
  aligerarMateriales: function () {
    var movil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    if (!movil || !this.data.materialLigeroTelefono || !THREE.MeshLambertMaterial) return;
    var cambio = new Map(), n = 0;
    var COPIAR = ['map', 'color', 'emissive', 'emissiveMap', 'emissiveIntensity', 'alphaMap', 'aoMap', 'aoMapIntensity', 'lightMap', 'lightMapIntensity',
                  'normalMap', 'normalScale', 'normalMapType', 'bumpMap', 'bumpScale', 'transparent', 'opacity', 'alphaTest', 'side', 'vertexColors',
                  'depthWrite', 'depthTest', 'visible', 'fog', 'flatShading', 'blending', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'alphaToCoverage'];
    function ligero(m) {
      if (!m || !(m.isMeshStandardMaterial || m.isMeshPhysicalMaterial)) return m;
      if (cambio.has(m)) return cambio.get(m);
      var l = new THREE.MeshLambertMaterial();
      COPIAR.forEach(function (k) {
        if (m[k] === undefined || l[k] === undefined) return;
        if (m[k] && typeof m[k].clone === 'function' && !m[k].isTexture) l[k] = m[k].clone(); else l[k] = m[k];
      });
      l.name = m.name; l.userData = m.userData;                     /* el nombre se conserva: otras partes reconocen el piso por él */
      l.needsUpdate = true;
      cambio.set(m, l); n++;
      return l;
    }
    this.el.object3D.traverse(function (o) {
      if (!o.isMesh || !o.material || o.isSkinnedMesh) return;
      if (Array.isArray(o.material)) o.material = o.material.map(ligero); else o.material = ligero(o.material);
    });
    cambio.forEach(function (l, m) { try { m.dispose(); } catch (e) {} });
    if (n && window.console) console.info('[Modelo] ' + n + ' materiales ligeros para teléfono');
  },
  optimizar: function () {
    var d = this.data, vistos = new Set();
    this.reducirTexturas();
    this.aligerarMateriales();
    var excepciones = d.dobleCara.map(function (n) { return String(n).trim().toLowerCase(); });
    this.el.object3D.traverse(function (o) {
      if (!o.isMesh) return;
      var mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach(function (m) {
        if (!m || vistos.has(m)) return;
        vistos.add(m);
        var nombre = (m.name || '').toLowerCase();
        var excluido = excepciones.some(function (n) { return n && nombre.indexOf(n) !== -1; });
        if (d.caraUnica && !excluido && m.side === THREE.DoubleSide && !m.transparent) {
          m.side = THREE.FrontSide;
          m.needsUpdate = true;
        }
      });
    });
  }
});

/* ======================================================================
   COMPONENTE "auto-iluminar" (Detecta los Empties de Blender)
   ====================================================================== */
AFRAME.registerComponent('auto-iluminar', {
  schema: {
    buscar: { type: 'string', default: 'luz_' },
    color: { type: 'color', default: '#ffaa55' },
    intensidad: { default: 2.2 },
    distancia: { default: 13 },
    // Tope de luces (0 = todas). Cada luz se calcula en cada punto de la pantalla:
    // si la prueba de rendimiento (?prueba=1) dice que hay demasiadas, pon aquí 6
    // y se usarán 6 repartidas por la sala, sin tocar Blender.
    maximo: { default: 0 }
  },
  init: function () {
    this.el.addEventListener('model-loaded', this.crearLuces.bind(this));
  },
  crearLuces: function () {
    var raiz = this.el.object3D;
    var criterio = this.data.buscar.toLowerCase();
    var self = this;
    var contador = 0;

    // Con tope: se cuentan primero y se toma una de cada tantas, para que queden repartidas
    var total = 0, visto = 0, maximo = this.data.maximo;
    if (maximo > 0) raiz.traverse(function (n) { if (n.name && n.name.toLowerCase().indexOf(criterio) !== -1) total++; });

    raiz.traverse(function (nodo) {
      if (nodo.name) {
        var nombreNodo = nodo.name.toLowerCase();
        if (nombreNodo.indexOf(criterio) !== -1) {
          if (maximo > 0 && total > maximo) {
            var i = visto++;
            if (Math.floor(i * maximo / total) === Math.floor((i - 1) * maximo / total) && i > 0) return;
          }
          var posicionGlobal = new THREE.Vector3();
          nodo.getWorldPosition(posicionGlobal);

          var luzEl = document.createElement('a-entity');
          luzEl.setAttribute('light', {
            type: 'point',
            color: self.data.color,
            intensity: self.data.intensidad,
            distance: self.data.distancia
          });
          luzEl.setAttribute('position', `${posicionGlobal.x} ${posicionGlobal.y} ${posicionGlobal.z}`);

          self.el.sceneEl.appendChild(luzEl);
          contador++;
        }
      }
    });
    console.log('[auto-iluminar] Total de luces automáticas creadas:', contador);
  }
});
