/* obras/prologo-y-epilogo.js
   PRÓLOGO Y EPÍLOGO DE LA SALA (introducción y cierre)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 24185–24325).
   Comparte con otros archivos: Textos.
   Usa de otros archivos: limpiarTexto, numeroSala, pausarJugador, Museo, Sonido, Voz, Cartas.
   Se leen siempre al día desde S3D: A11Y.
*/
SalaPartes.parte('obras/prologo-y-epilogo', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var limpiarTexto = S3D.limpiarTexto, numeroSala = S3D.numeroSala, pausarJugador = S3D.pausarJugador;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var Museo = S3D.Museo, Sonido = S3D.Sonido, Voz = S3D.Voz, Cartas = S3D.Cartas;

  /* ======================================================================
     PRÓLOGO Y EPÍLOGO DE LA SALA (introducción y cierre)
     Dos textos de la sala que se leen como el principio y el final de una película.
     Se escriben en data.js, dentro de la sala:
         introduccion: { titulo: "…", texto: ["Párrafo 1", "Párrafo 2"], firma: "…" },
         cierre:       { titulo: "…", texto: ["Párrafo 1", "Párrafo 2"], firma: "…" }
     (también vale un texto solo: introduccion: "…"). Si una sala no los tiene, nada cambia.
       · PRÓLOGO: la primera vez que entras (al elegir Recorrido guiado o Explorar libremente) aparece
         antes del telón. Después se vuelve a leer desde la portada ("Leer la introducción") o el menú.
       · EPÍLOGO: al conocer todas las obras aparece antes de los créditos ("Fin"). También en el menú.
     Diseño: intertítulo de cine sobre una cédula con perforaciones de película; los párrafos entran
     uno a uno, la primera letra es capitular y una barrita marca cuánto llevas leído.
     Accesibilidad: diálogo con foco atrapado, Esc para salir, lector en voz alta (botón "Escuchar"
     y automático si el lector está encendido) y sin animaciones si así lo pide la persona.
     ====================================================================== */
  var Textos = (function () {
    var capa = null, alCerrar = null, focoPrevio = null, esperando = 0;
    var CLAVE = 'focine-prologo-visto-';
    function datos(tipo) {
      var s = Museo.sala || {}, d = s[tipo];
      if (!d) return null;
      if (typeof d === 'string' || Array.isArray(d)) d = { texto: d };
      var parr = (Array.isArray(d.texto) ? d.texto : [d.texto]).map(function (x) { return x ? limpiarTexto(x) : ''; }).filter(Boolean);
      if (!parr.length) return null;
      return { titulo: limpiarTexto(d.titulo) || (tipo === 'introduccion' ? 'Introducción' : 'Cierre'), parrafos: parr, firma: limpiarTexto(d.firma), logos: d.logos === true };
    }
    function hay(tipo) { return !!datos(tipo); }
    function visto() { try { return localStorage.getItem(CLAVE + ((Museo.sala && Museo.sala.id) || 0)) === '1'; } catch (e) { return false; } }
    function marcarVisto() { try { localStorage.setItem(CLAVE + ((Museo.sala && Museo.sala.id) || 0), '1'); } catch (e) {} }
    function esc(t) { var d = document.createElement('div'); d.textContent = t; return d.innerHTML; }
    /* LOGOS AL FINAL DEL TEXTO (data.js: introduccion / cierre con logos: true): el de Cultura · Imcine ·
       Focine, sobre una placa blanca, con la leyenda del apoyo (estilo en
       assets/css/apoyo-institucional.css). Si una imagen no carga, se quita sola. */
    function apoyoHTML(i) {
      return '<div class="tx__apoyo" style="--i:' + i + '" role="group" aria-label="Apoyo institucional">' +
        '<p class="tx__apoyo-eti">Agradecimiento</p>' +
        '<span class="tx__apoyo-placa">' +
          '<img class="tx__logo-inst" src="assets/images/Logo/logos-cultura-imcine-focine.png" alt="Secretaría de Cultura, Instituto Mexicano de Cinematografía (IMCINE) y Programa de Fomento al Cine Mexicano (FOCINE)" width="497" height="107" decoding="async" onerror="this.remove()">' +
        '</span>' +
        '<p class="tx__apoyo-leyenda">Proyecto realizado con el apoyo del <strong>Instituto Mexicano de Cinematografía (Imcine)</strong>, a través del <strong>Programa de Fomento al Cine Mexicano (Focine)</strong>.</p>' +
      '</div>';
    }

    /* GRÁFICA Y BIBLIOGRAFÍA (data.js, p. ej. sala.contextualizacion):
         grafica: { titulo: "Gráfica 1.", imagen: "assets/…", alt: "…", nota: ["…", "…"] }
         bibliografia: ["Referencia 1", "Referencia 2"]   (las direcciones web quedan como enlaces) */
    function enlazar(t) {
      return esc(t).replace(/(https?:\/\/[^\s<]+[^\s<.,;:)])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
    }
    function extrasHTML(d, i) {
      var h = '', g = d.grafica, b = d.bibliografia;
      if (g && g.imagen) {
        var nota = (Array.isArray(g.nota) ? g.nota : g.nota ? [g.nota] : []).map(limpiarTexto).filter(Boolean);
        h += '<figure class="tx__grafica" style="--i:' + i + '">' +
          (g.titulo ? '<figcaption class="tx__grafica-tit">' + esc(limpiarTexto(g.titulo)) + '</figcaption>' : '') +
          '<a class="tx__grafica-img" href="' + esc(g.imagen) + '" target="_blank" rel="noopener" aria-label="Ver la gráfica en grande">' +
            '<img src="' + esc(g.imagen) + '" alt="' + esc(g.alt || g.titulo || 'Gráfica') + '" loading="lazy" decoding="async">' +
          '</a>' +
          (nota.length ? '<div class="tx__nota"><p class="tx__nota-eti">Nota:</p>' + nota.map(function (t) { return '<p>' + esc(t) + '</p>'; }).join('') + '</div>' : '') +
        '</figure>';
      }
      if (b && b.length) {
        h += '<section class="tx__biblio" style="--i:' + (i + 1) + '" aria-label="Bibliografía"><p class="tx__biblio-eti">Bibliografía.</p><ul>' +
          (Array.isArray(b) ? b : [b]).map(function (t) { return '<li>' + enlazar(limpiarTexto(t)) + '</li>'; }).join('') +
        '</ul></section>';
      }
      return h;
    }

    function cerrar(seguir) {
      if (!capa) return;
      var c = capa, fn = alCerrar; capa = null; alCerrar = null;
      if (typeof Voz !== 'undefined' && Voz.leyendo && Voz.leyendo()) Voz.detener();
      document.removeEventListener('keydown', teclas, true);
      c.classList.remove('is-visible'); c.classList.add('is-saliendo');
      document.documentElement.classList.remove('mm-texto-abierto');
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 650);
      if (!Museo.enPortada && typeof pausarJugador === 'function') pausarJugador(false);
      if (fn) fn(seguir !== false);
      else if (focoPrevio && focoPrevio.focus && document.body.contains(focoPrevio)) { try { focoPrevio.focus({ preventScroll: true }); } catch (e) {} }
    }
    function teclas(e) {
      if (!capa) return;
      if (e.key === 'Escape') {
        var pop = document.querySelector('.mm-glosa-pop:not([hidden])');           /* primero se cierra la definición de una palabra */
        if (pop) { e.preventDefault(); e.stopPropagation(); pop.hidden = true; var bG = capa.querySelector('.mm-glosa.is-abierta'); if (bG) { bG.classList.remove('is-abierta'); bG.setAttribute('aria-expanded', 'false'); bG.focus({ preventScroll: true }); } return; }
        e.preventDefault(); e.stopPropagation(); cerrar(); return;
      }
      if (e.key === 'Tab') {                                   /* el foco no se sale del texto */
        var f = Array.prototype.filter.call(capa.querySelectorAll('button, [tabindex="0"]'), function (x) { return !x.disabled && x.offsetParent !== null; });
        if (!f.length) return;
        var i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
        return;
      }
      e.stopPropagation();                                     /* con el texto abierto las teclas no mueven la sala */
    }
    function escuchar(btn) {
      if (typeof Voz === 'undefined' || !Voz.disponible()) return;
      if (Voz.leyendo()) { Voz.detener(); btn.setAttribute('aria-pressed', 'false'); btn.querySelector('span').textContent = 'Escuchar'; return; }
      var lista = [{ el: capa.querySelector('.tx__tit'), texto: capa.querySelector('.tx__tit').textContent }];
      Array.prototype.forEach.call(capa.querySelectorAll('.tx__cuerpo p:not(.tx__biblio-eti)'), function (p) { lista.push({ el: p, texto: p.textContent }); });
      var fm = capa.querySelector('.tx__firma'); if (fm) lista.push({ el: fm, texto: fm.textContent });
      btn.setAttribute('aria-pressed', 'true'); btn.querySelector('span').textContent = 'Detener';
      Voz.leer(lista, { contenedor: capa.querySelector('.tx__cuerpo'), alTerminar: function () { if (btn.isConnected) { btn.setAttribute('aria-pressed', 'false'); btn.querySelector('span').textContent = 'Escuchar'; } } });
    }
    /* tipo: 'introduccion' | 'cierre'; o = { alCerrar(seguir), boton: 'Texto del botón principal' }
       Otros textos de la sala (la contextualización, la introducción de cada sección: escena/cedulas-de-muro.js)
       usan la misma hoja: o.datos = { titulo, parrafos, firma } y o.etiqueta = lo que sale arriba del título. */
    function abrir(tipo, o) {
      o = o || {};
      var d = o.datos || datos(tipo), otro = !!o.datos;
      if (!d) { if (o.alCerrar) o.alCerrar(true); return false; }
      if (capa) return false;
      if (Museo.abierto) { clearTimeout(esperando); esperando = setTimeout(function () { abrir(tipo, o); }, 1500); return true; }   /* espera a que cierres la ficha */
      if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock();
      if (typeof pausarJugador === 'function') pausarJugador(true);
      focoPrevio = document.activeElement; alCerrar = o.alCerrar || null;
      if (tipo === 'introduccion' && !otro) marcarVisto();
      var intro = tipo === 'introduccion' && !otro, num = numeroSala((Museo.sala || {}).id);
      var principal = o.boton || (intro ? 'Entrar a la sala' : 'Volver a la sala');
      var idT = 'tx-tit-' + tipo;
      capa = document.createElement('div');
      capa.className = 'tx tx--' + (intro ? 'intro' : 'cierre') + (otro ? ' tx--cedula' : '');
      capa.setAttribute('role', 'dialog'); capa.setAttribute('aria-modal', 'true'); capa.setAttribute('aria-labelledby', idT);
      capa.innerHTML =
        '<div class="tx__velo" aria-hidden="true"></div>' +
        '<article class="tx__hoja">' +
          '<button type="button" class="tx__saltar" data-tx="cerrar" aria-label="' + (intro ? 'Saltar la introducción' : otro ? 'Cerrar el texto' : 'Cerrar el texto de cierre') + '">' + (intro ? 'Saltar' : 'Cerrar') + ' <kbd>Esc</kbd></button>' +
          '<p class="tx__eti"><span>' + esc(o.etiqueta || (intro ? 'Prólogo' : 'Epílogo')) + '</span><i aria-hidden="true"></i><span>Sala ' + esc(num) + '</span></p>' +
          '<h2 class="tx__tit" id="' + idT + '">' + esc(d.titulo) + '</h2>' +
          '<div class="tx__orla" aria-hidden="true"><i></i><b></b><i></i></div>' +
          '<div class="tx__cuerpo" tabindex="0" aria-label="Texto de ' + (otro ? esc(d.titulo) : intro ? 'introducción' : 'cierre') + '">' +
            d.parrafos.map(function (t, i) { return '<p style="--i:' + i + '">' + esc(t) + '</p>'; }).join('') +
            (d.firma ? '<p class="tx__firma" style="--i:' + d.parrafos.length + '">— ' + esc(d.firma) + '</p>' : '') +
            extrasHTML(d, d.parrafos.length + 1) +
            (intro || otro ? '' : '<p class="tx__fin" style="--i:' + (d.parrafos.length + 1) + '" aria-hidden="true">Fin</p>') +
            (d.logos ? apoyoHTML(d.parrafos.length + 2) : '') +   /* como en el cine: después del «Fin» */
          '</div>' +
          '<div class="tx__pie">' +
            '<span class="tx__avance" aria-hidden="true"><i></i></span>' +
            '<div class="tx__acciones">' +
              (typeof Voz !== 'undefined' && Voz.disponible() ? '<button type="button" class="tx__btn tx__btn--suave" data-tx="escuchar" aria-pressed="false"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg><span>Escuchar</span></button>' : '') +
              '<button type="button" class="tx__btn tx__btn--principal" data-tx="seguir"><span>' + esc(principal) + '</span><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 12h13M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>' +
            '</div>' +
          '</div>' +
        '</article>';
      document.body.appendChild(capa);
      document.documentElement.classList.add('mm-texto-abierto');
      var cuerpo = capa.querySelector('.tx__cuerpo'), barra = capa.querySelector('.tx__avance i');
      /* las palabras del diccionario (data.js → glosario) también se pueden tocar aquí, como en las fichas */
      try { if (S3D.Conexiones && S3D.Conexiones.glosario) S3D.Conexiones.glosario(cuerpo); } catch (e) {}
      var medir = function () {
        var max = cuerpo.scrollHeight - cuerpo.clientHeight;
        var p = max <= 2 ? 1 : cuerpo.scrollTop / max;
        barra.style.transform = 'scaleX(' + p.toFixed(3) + ')';
        capa.classList.toggle('es-largo', max > 2);
        capa.classList.toggle('al-final', max <= 2 || p > 0.97);
      };
      cuerpo.addEventListener('scroll', medir, { passive: true });
      capa.addEventListener('click', function (e) {
        var b = e.target.closest('[data-tx]'); if (!b) return;
        var a = b.getAttribute('data-tx');
        if (a === 'escuchar') escuchar(b);
        else if (a === 'seguir') cerrar(true);
        else cerrar(intro ? true : false);
      });
      capa.addEventListener('mousedown', function (e) { e.stopPropagation(); });
      capa.addEventListener('wheel', function (e) { e.stopPropagation(); }, { passive: true });
      document.addEventListener('keydown', teclas, true);
      requestAnimationFrame(function () {
        capa.classList.add('is-visible'); medir();
        var b = capa.querySelector('[data-tx="seguir"]'); if (b) b.focus({ preventScroll: true });
      });
      setTimeout(medir, 400);
      try { if (typeof Sonido !== 'undefined' && Sonido.ui) Sonido.ui(); } catch (e) {}
      if (S3D.A11Y.audio) setTimeout(function () { var bE = capa && capa.querySelector('[data-tx="escuchar"]'); if (bE) escuchar(bE); }, 500);
      return true;
    }
    return {
      hay: hay,
      abrir: abrir,
      abierto: function () { return !!capa; },
      /* la portada pregunta si toca mostrar el prólogo (solo la primera vez, al entrar a recorrer) */
      /* (si la carta está en su vitrina, la sala lleva a ella; la hoja sola es el respaldo) */
      prologoAntesDe: function (accion) { return (accion === 'guiado' || accion === 'libre') && hay('introduccion') && !visto() && !S3D.A11Y.ceguera && !(typeof Cartas !== 'undefined' && Cartas.hay('introduccion')); }
    };
  })(); S3D.Textos = Textos;
});