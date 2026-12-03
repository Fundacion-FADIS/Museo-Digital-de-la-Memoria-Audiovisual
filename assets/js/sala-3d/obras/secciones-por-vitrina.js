/* obras/secciones-por-vitrina.js
   SECCIONES POR VITRINA
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 7227–7525).
   Comparte con otros archivos: usarVitrinas, salaSecuencial, sinAcentos, zonaDeSeccion, zonasConNombre, sectoresDeSala, seccionesPorVitrina, asignarPuntos, ubicacionesDeRespaldo.
   Usa de otros archivos: limpiarTexto, tipoDeObra, claveNombre, CONFIG, DEPURAR, Museo.
*/
SalaPartes.parte('obras/secciones-por-vitrina', function* (S3D) {
  'use strict';
  S3D.usarVitrinas = usarVitrinas; S3D.salaSecuencial = salaSecuencial; S3D.sinAcentos = sinAcentos,
      S3D.zonaDeSeccion = zonaDeSeccion; S3D.zonasConNombre = zonasConNombre,
      S3D.sectoresDeSala = sectoresDeSala; S3D.seccionesPorVitrina = seccionesPorVitrina,
      S3D.asignarPuntos = asignarPuntos; S3D.ubicacionesDeRespaldo = ubicacionesDeRespaldo;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var limpiarTexto = S3D.limpiarTexto, tipoDeObra = S3D.tipoDeObra, claveNombre = S3D.claveNombre;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, DEPURAR = S3D.DEPURAR, Museo = S3D.Museo;

  /* ======================================================================
     SECCIONES POR VITRINA
     Para edificios que solo traen Punto_cuadro (como Museo3.glb): los cuadros cercanos entre sí
     forman una vitrina y cada vitrina es UNA sección, en el orden en que las encuentras caminando
     desde donde apareces (Punto_aparicion). Dentro de cada vitrina el orden es el número del empty
     (Punto_cuadro1 antes que Punto_cuadro8). Así la sección 1 de data.js va a la primera vitrina,
     la sección 2 a la segunda, etc., sin importar cómo se numeraron los empties en Blender.
     Las obras con un "punto" escrito a mano en data.js se respetan.
     ====================================================================== */
  function usarVitrinas(puntos) {
    var op = Museo.sala && Museo.sala.seccionesPorVitrina != null ? Museo.sala.seccionesPorVitrina : CONFIG.seccionesPorVitrina;
    if (op === false || op === 'no') return false;
    var cuadros = puntos.filter(function (p) { return p.tipo === 'cuadro' && !p.reservado; });
    if (cuadros.length < 2) return false;
    if (op === true || op === 'si' || sectoresDeSala()) return true;
    return !puntos.some(function (p) { return p.tipo === 'personaje' || p.tipo === 'video'; });   /* 'auto' */
  }
  /* sala por temas (data.js: "secuencial", sin personajes): sus secciones se cuelgan seguidas */
  function salaSecuencial() {
    var sala = Museo.sala || {};
    if (sala.secuencial === false) return false;
    if (sala.secuencial === true) return true;
    /* data.js anterior: se deduce (secciones con nombre y ninguna semblanza) */
    return !!(sala.infoSecciones && Object.keys(sala.infoSecciones).length) &&
      !(Museo.todos || []).some(function (it) { return it && it.tipo === 'personaje'; });
  }
  /* ZONAS CON NOMBRE (data.js, sala: zonas: ["Entrada", "Salud", "Iglesia", …]):
     la sección cuyo nombre está en la posición k va a la zona k+1. Sin esa lista: sección N → zona N. */
  function sinAcentos(t) { return limpiarTexto(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\.$/, ''); }
  function zonaDeSeccion(s) {
    var sala = Museo.sala || {}, Z = sala.zonas, info = sala.infoSecciones && sala.infoSecciones[s];
    if (Array.isArray(Z) && info && info.nombre) {
      var nom = sinAcentos(info.nombre);
      for (var k = 0; k < Z.length; k++) if (sinAcentos(Z[k]) === nom) return k + 1;
      return 0;                                                       /* no está en la lista: sin zona */
    }
    return s;
  }
  function zonasConNombre() { var Z = Museo.sala && Museo.sala.zonas; return Array.isArray(Z) && Z.length > 0; }
  function sectoresDeSala() {
    var sala = Museo.sala || {};
    var n = sala.sectores != null ? +sala.sectores : (CONFIG.seccionesPorSector && +CONFIG.seccionesPorSector[sala.id]);
    return n > 1 ? Math.round(n) : 0;
  }
  /* zonas alrededor del centro de la sala: la 1 donde apareces y las demás en el sentido del reloj del mapa */
  function zonasPorSector(cuadros, N) {
    var m = document.getElementById('museo-modelo'), o3 = m && m.getObject3D('mesh');
    var caja = new THREE.Box3().setFromObject(o3), c = caja.getCenter(new THREE.Vector3());
    var jug = document.getElementById('player'), yo = jug && jug.object3D ? jug.object3D.position : { x: c.x, z: c.z + 1 };
    var paso = Math.PI * 2 / N;
    var a1 = Math.round(Math.atan2(yo.z - c.z, yo.x - c.x) / paso) * paso;   /* la zona 1 mira hacia la entrada (ajustada a la planta) */
    Museo.zonasSala = { cx: c.x, cz: c.z, a1: a1, paso: paso, N: N };   /* también sirve para saber en qué zona cae cada viga */
    var zonas = [];
    for (var k = 0; k < N; k++) zonas.push({ lista: [], x: c.x + Math.cos(a1 + k * paso) * 5, z: c.z + Math.sin(a1 + k * paso) * 5 });
    cuadros.forEach(function (p) {
      var a = Math.atan2(p.position.z - c.z, p.position.x - c.x) - a1;
      var k = ((Math.round(a / paso) % N) + N) % N;
      p.__ang = a - Math.round(a / (Math.PI * 2)) * Math.PI * 2;      /* para ordenar a lo largo del muro */
      zonas[k].lista.push(p);
    });
    /* dentro de cada zona: en el sentido del recorrido (el del reloj en el mapa) y, en una misma vitrina,
       primero el de arriba y luego el de abajo */
    zonas.forEach(function (z) {
      z.lista.sort(function (x, y) {
        var dx = x.position.x - y.position.x, dz = x.position.z - y.position.z;
        if (Math.hypot(dx, dz) < 1.6) return y.position.y - x.position.y || x.numero - y.numero;
        return x.__ang - y.__ang;
      });
    });
    if (DEPURAR) console.info('[Sala 3D] Centro de la sala x ' + c.x.toFixed(1) + ', z ' + c.z.toFixed(1) + ' · zona 1 hacia ' + Math.round(a1 * 180 / Math.PI) + '°');
    return zonas;
  }
  function seccionesPorVitrina(puntos, items) {
    var porSeccion = Math.max(1, CONFIG.cuadrosPorSeccion), lim = +CONFIG.distanciaVitrina || 2.3;
    var cuadros = puntos.filter(function (p) { return p.tipo === 'cuadro' && !p.reservado; });
    var otros = puntos.filter(function (p) { return cuadros.indexOf(p) < 0; });
    var N = sectoresDeSala(), orden;
    if (N) orden = zonasPorSector(cuadros, N);
    else {
    /* 1) vitrinas: cuadros a menos de "distanciaVitrina" (en el piso) quedan juntos */
    var grupoDe = cuadros.map(function (_, i) { return i; });
    function raizG(i) { while (grupoDe[i] !== i) i = grupoDe[i] = grupoDe[grupoDe[i]]; return i; }
    for (var a = 0; a < cuadros.length; a++) for (var b = a + 1; b < cuadros.length; b++) {
      var pa = cuadros[a].position, pb = cuadros[b].position;
      if (Math.hypot(pa.x - pb.x, pa.z - pb.z) < lim) grupoDe[raizG(a)] = raizG(b);
    }
    var mapa = {};
    cuadros.forEach(function (p, i) { var r = raizG(i); (mapa[r] || (mapa[r] = [])).push(p); });
    var vitrinas = Object.keys(mapa).map(function (k) {
      var l = mapa[k].sort(function (x, y) { return x.numero - y.numero || x.clave.localeCompare(y.clave); });
      var cx = 0, cz = 0; l.forEach(function (p) { cx += p.position.x; cz += p.position.z; });
      return { lista: l, x: cx / l.length, z: cz / l.length };
    });
    /* 2) orden del recorrido: desde donde apareces, siempre a la vitrina más cercana que falta */
    var jug = document.getElementById('player'), yo = jug && jug.object3D ? jug.object3D.position : { x: 0, z: 0 };
    orden = []; var px = yo.x, pz = yo.z, quedan = vitrinas.slice();
    while (quedan.length) {
      var mejor = 0, dm = Infinity;
      quedan.forEach(function (v, i) { var d = Math.hypot(v.x - px, v.z - pz); if (d < dm) { dm = d; mejor = i; } });
      var v = quedan.splice(mejor, 1)[0]; orden.push(v); px = v.x; pz = v.z;
    }
    }
    var nuevos = [], o = 0;
    orden.forEach(function (v, gi) { v.lista.forEach(function (p) { p.seccion = gi + 1; p.orden = o++; p.vitrina = gi + 1; nuevos.push(p); }); });
    /* 3) cada obra de data.js va a la vitrina de SU sección (si su lugar lo calculó data.js) */
    var libres = orden.map(function (v) { return v.lista.slice(); });
    var hayTipo = { cuadro: true };
    otros.forEach(function (p) { hayTipo[p.tipo] = true; });
    var sobran = {};
    /* LUGAR ELEGIDO A MANO (data.js: punto: "cuadro12" → Punto_cuadro12): se respeta tal cual y ese
       Punto_cuadro ya no se usa para las obras que se acomodan solas */
    var usados = {}, fijas = [];
    items.forEach(function (it) {
      if (!it || !it.puntoFijo || !it.punto) return;
      var clave = claveNombre(it.punto), m = /(\d+)$/.exec(clave), p = null;
      cuadros.forEach(function (q) { if (!p && (q.clave === clave || q.clave === 'punto' + clave)) p = q; });
      if (!p && m && !/personaje|video/.test(clave)) cuadros.forEach(function (q) { if (!p && q.numero === parseInt(m[1], 10)) p = q; });
      if (!p) { console.warn('[Sala 3D] No existe el Punto_cuadro "' + it.punto + '" que pediste para «' + limpiarTexto(it.titulo) + '»; se acomodará sola.'); it.puntoFijo = false; return; }
      if (usados[p.nombre]) { console.warn('[Sala 3D] «' + limpiarTexto(it.titulo) + '» pide ' + p.nombre + ', que ya tiene otra obra; se acomodará sola.'); it.puntoFijo = false; return; }
      usados[p.nombre] = true; it.punto = p.nombre;
      var s0 = parseInt(it.seccion, 10); if (s0 > 0) p.seccion = s0;
      fijas.push(limpiarTexto(it.titulo) + ' → ' + p.nombre.replace(/^Punto_/i, ''));
    });
    if (fijas.length) console.info('[Sala 3D] En el lugar que elegiste: ' + fijas.join(' · '));
    libres = libres.map(function (l) { return l.filter(function (q) { return !usados[q.nombre]; }); });
    /* RECUENTO (salas por temas, data.js marca "secuencial"): las secciones NO miden una zona fija.
       Las obras se cuelgan seguidas en el orden del recorrido (zona 1, zona 2…) y donde se acaba
       una sección empieza la siguiente. La sección de cada obra es la de data.js. */
    /* ZONAS CON NOMBRE: cada sección llena los Punto_cuadro de SU zona; si le sobran obras, siguen en
       los lugares libres de las zonas que vienen después (en el orden del recorrido) */
    if (N && zonasConNombre()) {
      var faltan = 0, sinZona = [];
      var deZona = function (z) { return (orden[z - 1] && orden[z - 1].lista) || []; };
      items.forEach(function (it) {
        var s = parseInt(it && it.seccion, 10); if (!(s > 0) || it.puntoFijo) return;
        var clave = claveNombre(it.punto || ''), m = /^(cuadro|personaje|video)(\d+)$/.exec(clave);
        if (it.punto && !m) return;                                    /* nombre de empty escrito a mano */
        if (m && m[1] !== 'cuadro' && hayTipo[m[1]]) return;
        var z = zonaDeSeccion(s), p = null;
        if (!z) sinZona.push(s);
        for (var zz = Math.max(1, z); zz <= N && !p; zz++) {
          var l = deZona(zz);
          for (var q = 0; q < l.length; q++) if (!usados[l[q].nombre]) { p = l[q]; break; }
        }
        if (p) { usados[p.nombre] = true; it.punto = p.nombre; p.seccion = s; }
        else { it.punto = null; faltan++; }
      });
      console.info('[Sala 3D] Zonas de la sala: ' + Museo.sala.zonas.map(function (n, i) {
        return (i + 1) + ' ' + n + ' (' + deZona(i + 1).length + ' cuadros)';
      }).join(' · '));
      if (sinZona.length) console.warn('[Sala 3D] La(s) sección(es) ' + sinZona.filter(function (v, i, a) { return a.indexOf(v) === i; }).join(', ') + ' no aparecen en "zonas" de data.js (revisa que el nombre sea igual).');
      if (faltan) console.warn('[Sala 3D] ' + faltan + ' obra(s) sin lugar: faltan Punto_cuadro en su zona (o en las siguientes).');
      return nuevos.concat(otros);
    }
    if (salaSecuencial()) {
      var fila = nuevos.filter(function (q) { return !usados[q.nombre]; }), ultima = 0, sinLugar = 0;
      items.forEach(function (it) {
        var s = parseInt(it && it.seccion, 10); if (!(s > 0) || it.puntoFijo) return;
        var clave = claveNombre(it.punto || ''), m = /^(cuadro|personaje|video)(\d+)$/.exec(clave);
        if (it.punto && !m) return;                                    /* nombre de empty escrito a mano */
        if (m && m[1] !== 'cuadro' && hayTipo[m[1]]) return;           /* hay pantalla / lugar propio para eso */
        var p = fila.shift();
        if (p) { it.punto = p.nombre; p.seccion = s; ultima = s; }
        else { it.punto = null; sinLugar++; }
      });
      fila.forEach(function (p) { p.seccion = ultima + 1; });          /* lugares que sobran: después de la última */
      console.info('[Sala 3D] Secciones seguidas (recuento de data.js): ' + nuevos.map(function (p) {
        return p.nombre.replace(/^Punto_/i, '') + '→' + p.seccion;
      }).join(', '));
      if (sinLugar) console.warn('[Sala 3D] Faltan ' + sinLugar + ' Punto_cuadro en el edificio: esas obras no se cuelgan.');
      return nuevos.concat(otros);
    }
    items.forEach(function (it) {
      var s = parseInt(it && it.seccion, 10); if (!(s > 0)) return;
      var clave = claveNombre(it.punto || ''), m = /^(cuadro|personaje|video)(\d+)$/.exec(clave);
      if (it.punto && !m) return;                                      /* nombre de empty escrito a mano */
      var auto = !it.punto;
      if (m && m[1] === 'cuadro') { var k = parseInt(m[2], 10) - (s - 1) * porSeccion; auto = auto || (k >= 1 && k <= porSeccion); }
      if (m && m[1] !== 'cuadro' && !hayTipo[m[1]]) auto = true;       /* pide un tipo de lugar que este edificio no tiene */
      if (!auto) return;
      var lista = libres[s - 1];
      if (lista && lista.length) it.punto = lista.shift().nombre;
      else { it.punto = null; sobran[s] = (sobran[s] || 0) + 1; }
    });
    console.info('[Sala 3D] Secciones por ' + (N ? 'zona de la sala' : 'vitrina') + ': ' + orden.map(function (v, i) {
      return (i + 1) + ' → ' + (v.lista.length ? v.lista.map(function (p) { return p.nombre.replace(/^Punto_/i, ''); }).join(', ') : '(sin cuadros)');
    }).join('  |  '));
    Object.keys(sobran).forEach(function (s) {
      console.warn('[Sala 3D] La sección ' + s + ' tiene ' + sobran[s] + ' obra(s) más que lugares en su ' + (N ? 'zona' : 'vitrina') + (orden[s - 1] && orden[s - 1].lista.length ? '' : ' (no hay Punto_cuadro en la ' + (N ? 'zona ' : 'vitrina ') + s + ')') + ': irán al siguiente lugar libre.');
    });
    return nuevos.concat(otros);
  }

  function asignarPuntos(items, puntos) {
    var ocupado = puntos.map(function (p) { return p.reservado; });
    var destino = items.map(function () { return -1; });

    // Identificador del empty en data.js (campo "punto"):
    //   punto: "cuadro1" | "personaje1" | "video1"   → tipo + número
    //   punto: 1                                      → número, del tipo de la obra
    //   punto: "Punto_cuadro_personaje1"              → nombre exacto del empty
    var tipoPropio = { imagen: 'cuadro', video: 'video', personaje: 'personaje' };
    function buscarPedido(pedido, item) {
      if (pedido == null || pedido === '') return -1;
      var clave = claveNombre(pedido), i;
      // 1) Nombre exacto (con o sin "Punto_")
      for (i = 0; i < puntos.length; i++) {
        if (puntos[i].clave === clave || puntos[i].clave === 'punto' + clave) return i;
      }
      // 2) Tipo + número
      var m = clave.match(/(\d+)$/);
      if (!m) return -2;
      var numero = parseInt(m[1], 10);
      var tipo = clave.indexOf('personaje') !== -1 ? 'personaje'
               : clave.indexOf('video') !== -1 ? 'video'
               : clave.indexOf('cuadro') !== -1 ? 'cuadro'
               : tipoPropio[tipoDeObra(item)];
      for (i = 0; i < puntos.length; i++) {
        if (puntos[i].tipo === tipo && puntos[i].numero === numero) return i;
      }
      return -2;
    }

    // 1) Obras con punto fijo. Primero las que lo piden en data.js; después las que la sala acomodó sola
    //    (orden por «lugar»): si su punto ya lo pidió otra obra, toman uno libre sin aviso.
    var turno = items.map(function (_, k) { return k; }).sort(function (a, b) { return ((items[a] && items[a].puntoAuto) ? 1 : 0) - ((items[b] && items[b].puntoAuto) ? 1 : 0) || a - b; });
    turno.forEach(function (k) {
      var item = items[k];
      var i = buscarPedido(item.punto, item);
      if (i === -1) return;
      if (i >= 0 && ocupado[i] && item.puntoAuto) return;
      if (i === -2) {
        console.warn('[Sala 3D] No existe el punto "' + item.punto + '" pedido por "' + limpiarTexto(item.titulo) + '"; se usará uno libre.');
      } else if (ocupado[i]) {
        console.warn('[Sala 3D] El punto "' + puntos[i].nombre + '" ya está ocupado; "' + limpiarTexto(item.titulo) + '" irá a uno libre.');
      } else {
        ocupado[i] = true;
        destino[k] = i;
      }
    });

    // 2) El resto, en el orden de data.js, al siguiente punto libre DE SU TIPO:
    //    personaje → Punto_personaje (si no hay libres, Punto_cuadro)
    //    video     → Punto_video     (si no hay libres, Punto_cuadro)
    //    imagen    → Punto_cuadro
    var preferencia = { personaje: ['personaje', 'cuadro'], video: ['video', 'cuadro'], imagen: ['cuadro'] };
    var sinLugar = [];
    items.forEach(function (item, k) {
      if (destino[k] !== -1) return;
      var tipos = preferencia[tipoDeObra(item)];
      for (var t = 0; t < tipos.length && destino[k] === -1; t++) {
        for (var i = 0; i < puntos.length; i++) {
          if (!ocupado[i] && puntos[i].tipo === tipos[t]) { ocupado[i] = true; destino[k] = i; break; }
        }
      }
      if (destino[k] === -1) sinLugar.push('[' + tipoDeObra(item) + '] ' + (limpiarTexto(item.titulo) || item.url));
    });

    if (sinLugar.length) {
      console.warn('[Sala 3D] Faltan ' + sinLugar.length + ' punto(s) libres. Estas obras no se colgaron: ' +
        sinLugar.join(', ') + '. Duplica en Blender el empty de ese tipo (Punto_cuadro, Punto_personaje o Punto_video) para agregar lugares.');
    }
    var cuenta = {};
    puntos.forEach(function (p, i) {
      var c = cuenta[p.tipo] || (cuenta[p.tipo] = { total: 0, libres: 0 });
      c.total++; if (!ocupado[i]) c.libres++;
    });
    console.info('[Sala 3D] Puntos por tipo: ' + Object.keys(cuenta).map(function (t) {
      return t + ' ' + cuenta[t].total + ' (' + cuenta[t].libres + ' libres)';
    }).join(' | '));

    var colocadas = [];
    items.forEach(function (item, k) {
      if (destino[k] >= 0) colocadas.push({ item: item, punto: puntos[destino[k]], numero: k + 1 });
    });
    // Tabla en la consola (F12) para comprobar qué obra quedó en qué empty
    if (console.table) {
      console.table(items.map(function (item, k) {
        return {
          'N.º en data.js': k + 1,
          'Obra': limpiarTexto(item.titulo) || item.url,
          'Tipo': tipoDeObra(item),
          'Empty': destino[k] >= 0 ? puntos[destino[k]].nombre : '— sin lugar —'
        };
      }));
    }
    return colocadas;
  }

  // Sin empties en el GLB: fila automática como respaldo
  function ubicacionesDeRespaldo(items) {
    return items.map(function (item, i) {
      return {
        item: item,
        punto: {
          nombre: 'automático ' + (i + 1),
          position: new THREE.Vector3(i % 2 === 0 ? -3 : 3, CONFIG.alturaSinPuntos, -Math.floor(i / 2) * 4.5 - 2),
          quaternion: new THREE.Quaternion().setFromEuler(new THREE.Euler(0, i % 2 === 0 ? Math.PI / 2 : -Math.PI / 2, 0))
        }
      };
    });
  }
});
