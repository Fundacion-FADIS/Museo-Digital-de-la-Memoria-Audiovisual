/* interfaz/barra.js
   BARRA DE LA SALA (arriba, de lado a lado)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 13749–13969).
   Comparte con otros archivos: Barra.
   Usa de otros archivos: plantilla, limpiarTexto, esPersonaje, tipoDeObra, numeroSala, bloqueDe, CONFIG, ESTA_TACTIL, Museo, Progreso, MAQUETAS_GUIA, Encabezado.
*/
SalaPartes.parte('interfaz/barra', function* (S3D) {
  'use strict';
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  var plantilla = S3D.plantilla, limpiarTexto = S3D.limpiarTexto, esPersonaje = S3D.esPersonaje,
      tipoDeObra = S3D.tipoDeObra, numeroSala = S3D.numeroSala, bloqueDe = S3D.bloqueDe;
  yield;   /* 2: funciones de los demás archivos ya enlazadas */
  var CONFIG = S3D.CONFIG, ESTA_TACTIL = S3D.ESTA_TACTIL, Museo = S3D.Museo, Progreso = S3D.Progreso,
      MAQUETAS_GUIA = S3D.MAQUETAS_GUIA, Encabezado = S3D.Encabezado;

  /* ======================================================================
     BARRA DE LA SALA (arriba, de lado a lado)
     Una sola pieza, como la cédula de un museo: a la izquierda el número y
     el nombre de la sala con la "tira de fotogramas" (un cuadrito por obra:
     relleno si ya la viste, más alto si es un personaje, con borde si es la
     que sigue); a la derecha, los botones. Al tocar el nombre se despliega
     la descripción de la sala.
     ====================================================================== */
  var Barra = (function () {
    var barra = null, boton = null, tira = null, cuenta = null, detalle = null, avance = null;
    var nTira = -1, ticks = [], orden = [], objetivoEl = null, verAnt = -1, pildora = null;
    var PRIORIDAD = { maqueta: -1, personaje: 0, video: 1, cuadro: 2 };
    /* LAS MAQUETAS EN LA TIRA: no son un cuadrito más. Cada una es una insignia dorada con el dibujo de un
       pueblito, al inicio de su sección (es su pieza principal): con contorno si falta verla, rellena de
       oro cuando ya la viste y con brillo si es la que sigue. Junto al conteo, una pastilla "Maquetas 1/4". */
    var ICO_TIRA_MQ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 20h18M5 20V11l4-3 4 3v9M13 20v-6l3-2.5 3 2.5v6M8 14h2M8 17h2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    function estiloMaquetas() {
      if (document.getElementById('mm-tira-maquetas')) return;
      var st = document.createElement('style'); st.id = 'mm-tira-maquetas';
      st.textContent = [
        '.mm-tira.con-maquetas{height:16px;align-items:center;flex:0 1 auto;min-width:0;max-width:100%}',
        /* el conteo y la pastilla nunca se encogen: lo que cede es la tira, así nada se sale de la barra ni se encima con la flecha guía */
        '.mm-barra__avance{min-width:0;max-width:100%}',
        '.mm-barra__cuenta,.mm-barra__mq{flex:0 0 auto}',
        '.mm-tira i.es-maqueta{flex:0 0 15px;width:15px;min-width:15px;height:15px;border-radius:4px;display:grid;place-items:center;background:color-mix(in srgb,var(--mm-ocre) 14%,transparent);box-shadow:inset 0 0 0 1.6px var(--mm-ocre);color:var(--mm-ocre);margin-right:3px;transform:rotate(0deg);transition:background .4s ease,color .4s ease,box-shadow .4s ease}',
        '.mm-tira i.es-maqueta svg{width:11px;height:11px;display:block}',
        '.mm-tira i.es-maqueta.es-vista{background:linear-gradient(160deg,#f3cf72,var(--mm-ocre));color:#2a1806;box-shadow:0 0 0 1px color-mix(in srgb,var(--mm-ocre) 60%,transparent)}',
        '.mm-tira i.es-maqueta.es-objetivo:not(.es-vista){box-shadow:inset 0 0 0 1.6px var(--mm-tezontle),0 0 7px color-mix(in srgb,var(--mm-tezontle) 70%,transparent);color:var(--mm-tezontle);animation:mm-tira-sigue 1.8s ease-in-out infinite}',
        '.mm-barra__mq{display:inline-flex;align-items:center;gap:4px;margin-left:8px;padding:1px 7px 1px 4px;border-radius:999px;font:700 11px/1.5 Inter,system-ui,sans-serif;letter-spacing:.02em;white-space:nowrap;color:var(--mm-ocre);box-shadow:inset 0 0 0 1.3px color-mix(in srgb,var(--mm-ocre) 70%,transparent);background:color-mix(in srgb,var(--mm-ocre) 10%,transparent)}',
        '.mm-barra__mq svg{width:12px;height:12px}',
        '.mm-barra__mq.is-completa{background:linear-gradient(160deg,#f3cf72,var(--mm-ocre));color:#2a1806;box-shadow:none}',
        'html.a11y-contraste-alto .mm-tira i.es-maqueta{background:transparent;box-shadow:inset 0 0 0 2px var(--mm-hueso);color:var(--mm-hueso)}',
        'html.a11y-contraste-alto .mm-tira i.es-maqueta.es-vista{background:var(--mm-hueso);color:#000}',
        'html.a11y-contraste-alto .mm-barra__mq{color:var(--mm-hueso);box-shadow:inset 0 0 0 2px var(--mm-hueso);background:transparent}',
        '@media (max-width:560px){.mm-barra__mq span{display:none}}',
        '@media (prefers-reduced-motion:reduce){.mm-tira i.es-maqueta{animation:none!important;transition:none}}'
      ].join('\n');
      document.head.appendChild(st);
    }

    /* ICONOS DE LA TIRA: cada pieza que cuenta para terminar la sala lleva su dibujo
       (carta, foto, video o personaje): con contorno si falta, rellena de ocre cuando ya la viste */
    var ICO = {
      carta: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.2 7.4c0-1.1.9-2 2-2h13.6c1.1 0 2 .9 2 2v9.4c0 1.1-.9 2-2 2H5.2c-1.1 0-2-.9-2-2z" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M3.9 6.6l8.1 6.2 8.1-6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle class="sello" cx="12" cy="15.4" r="2.6"/><path class="sello-r" d="M12 13.9v3M10.5 15.4h3" stroke-width="1" stroke-linecap="round"/></svg>',
      foto: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.2" y="4.2" width="17.6" height="15.6" rx="2.4" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M3.6 16.6l4.9-4.8 3.5 3.4 2.8-2.7 5.6 5.1" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="15.8" cy="8.6" r="1.9" fill="currentColor"/></svg>',
      video: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.6" y="4.6" width="18.8" height="14.8" rx="3.6" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M9.8 8.6v6.8c0 .5.5.8.9.5l5.4-3.4c.4-.2.4-.8 0-1l-5.4-3.4c-.4-.3-.9 0-.9.5z" fill="currentColor"/></svg>',
      personaje: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.4" r="3.7" fill="currentColor" fill-opacity=".16" stroke="currentColor" stroke-width="1.8"/><path d="M4.8 20.2c.9-4 3.7-6.2 7.2-6.2s6.3 2.2 7.2 6.2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>'
    };
    var NOMBRE_ICO = { carta: 'Carta', foto: 'Foto', video: 'Video', personaje: 'Personaje' };
    /* PALOMITA de "ya la viste" (esquina de cada icono) */
    var CHECK = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 12 12'%3E%3Ccircle cx='6' cy='6' r='6' fill='%23241a10'/%3E%3Cpath d='M3.3 6.2l1.8 1.8 3.6-3.7' fill='none' stroke='%23ffffff' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\")";
    function estiloIconos() {
      if (document.getElementById('mm-tira-iconos')) return;
      var st = document.createElement('style'); st.id = 'mm-tira-iconos';
      st.textContent = [
        /* la tira: renglón de fichas, con aire arriba y abajo para el brillo y la palomita */
        '.mm-tira.con-iconos{height:24px;align-items:center;gap:4px;padding:2px 3px 2px 1px;flex:0 1 auto;min-width:0;max-width:100%;overflow:hidden}',
        /* cada ficha: un azulejo pequeño, con luz arriba y sombra abajo */
        '.mm-tira.con-iconos i.es-ico{position:relative;flex:0 1 19px;width:19px;min-width:11px;height:19px;border-radius:6px;display:grid;place-items:center;',
        '  color:color-mix(in srgb,var(--mm-hueso) 62%,transparent);',
        '  background:linear-gradient(180deg,color-mix(in srgb,var(--mm-hueso) 13%,transparent),color-mix(in srgb,var(--mm-hueso) 4%,transparent));',
        '  box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--mm-hueso) 20%,transparent),inset 0 1px 0 color-mix(in srgb,#fff 14%,transparent),0 1px 2px rgba(0,0,0,.18);',
        '  transition:background .45s ease,color .45s ease,box-shadow .45s ease,transform .25s cubic-bezier(.2,.8,.2,1)}',
        '.mm-tira.con-iconos i.es-ico svg{width:13px;height:13px;display:block;flex:none;filter:drop-shadow(0 1px 0 rgba(0,0,0,.15))}',
        '.mm-tira.con-iconos i.es-ico .sello{fill:#b5483a}.mm-tira.con-iconos i.es-ico .sello-r{stroke:#f3e3c0}',
        '.mm-barra:hover .mm-tira.con-iconos i.es-ico{transform:translateY(-1px)}',
        /* las cartas: el requisito de cada sección, con su filo dorado */
        '.mm-tira.con-iconos i.es-ico.ico-carta{color:color-mix(in srgb,var(--mm-ocre) 88%,var(--mm-hueso));',
        '  background:linear-gradient(180deg,color-mix(in srgb,var(--mm-ocre) 22%,transparent),color-mix(in srgb,var(--mm-ocre) 7%,transparent));',
        '  box-shadow:inset 0 0 0 1.3px color-mix(in srgb,var(--mm-ocre) 65%,transparent),inset 0 1px 0 color-mix(in srgb,#fff 18%,transparent),0 1px 3px rgba(0,0,0,.2)}',
        /* ya vista: ficha de oro con su palomita */
        '.mm-tira.con-iconos i.es-ico.es-vista{color:color-mix(in srgb,var(--mm-ocre) 22%,#000);background:linear-gradient(165deg,color-mix(in srgb,var(--mm-ocre) 38%,#fff) 0%,color-mix(in srgb,var(--mm-ocre) 72%,#fff) 45%,var(--mm-ocre) 100%);',
        '  box-shadow:inset 0 1px 0 rgba(255,255,255,.55),inset 0 -1px 0 rgba(120,70,10,.35),0 0 0 1px color-mix(in srgb,var(--mm-ocre) 70%,transparent),0 2px 6px -1px color-mix(in srgb,var(--mm-ocre) 55%,transparent)}',
        '.mm-tira.con-iconos i.es-ico.es-vista svg{filter:none}',
        '.mm-tira.con-iconos i.es-ico.es-vista::after{content:"";position:absolute;right:-2px;bottom:-2px;width:8px;height:8px;border-radius:50%;background:' + CHECK + ' center/contain no-repeat;box-shadow:0 0 0 1.2px color-mix(in srgb,var(--mm-ocre) 45%,#fff)}',
        /* la que sigue: anillo de tezontle que respira */
        '.mm-tira.con-iconos i.es-ico.es-objetivo:not(.es-vista){color:#fff;background:linear-gradient(165deg,color-mix(in srgb,var(--mm-tezontle) 75%,#fff 10%),var(--mm-tezontle));',
        '  box-shadow:0 0 0 1.5px color-mix(in srgb,var(--mm-tezontle) 60%,#fff 40%);animation:mm-ico-sigue 1.9s ease-in-out infinite}',
        '@keyframes mm-ico-sigue{0%,100%{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--mm-tezontle) 60%,#fff 40%),0 0 0 0 color-mix(in srgb,var(--mm-tezontle) 55%,transparent)}50%{box-shadow:0 0 0 1.5px color-mix(in srgb,var(--mm-tezontle) 60%,#fff 40%),0 0 0 5px color-mix(in srgb,var(--mm-tezontle) 0%,transparent)}}',
        /* entre secciones: un rombo dorado separa las fichas */
        '.mm-tira.con-iconos i.ini-seccion{margin-left:13px}',
        '.mm-tira.con-iconos i.ini-seccion::before{content:"";position:absolute;left:-9px;top:50%;width:5px;height:5px;margin-top:-2.5px;transform:rotate(45deg);background:color-mix(in srgb,var(--mm-ocre) 75%,transparent);border-radius:1px}',
        '.mm-tira.con-iconos i.es-maqueta.ini-seccion{position:relative}',
        /* recién vista: salta y destella */
        'html.mm-dinamica .mm-tira.con-iconos i.es-ico.es-nueva{animation:mm-ico-salta .9s cubic-bezier(.2,.8,.2,1)}',
        '@keyframes mm-ico-salta{0%{transform:scale(1)}35%{transform:translateY(-4px) scale(1.25);filter:brightness(1.35)}100%{transform:none;filter:none}}',
        'html.a11y-contraste-alto .mm-tira.con-iconos i.es-ico{background:transparent;color:var(--mm-hueso);box-shadow:inset 0 0 0 1.5px var(--mm-hueso)}',
        'html.a11y-contraste-alto .mm-tira.con-iconos i.es-ico.es-vista{background:var(--mm-hueso);color:#000}',
        /* TELÉFONO: las fichas no se aplastan; la tira se desliza con el dedo, se desvanece en las orillas
           y se acomoda sola para que siempre se vea la que sigue */
        '@media (max-width:760px),(pointer:coarse){',
        '  .mm-tira.con-iconos{overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;scroll-behavior:smooth;overscroll-behavior-x:contain;touch-action:pan-x;height:26px;padding:3px 10px 3px 4px;',
        '    -webkit-mask-image:linear-gradient(90deg,transparent 0,#000 10px,#000 calc(100% - 14px),transparent 100%);mask-image:linear-gradient(90deg,transparent 0,#000 10px,#000 calc(100% - 14px),transparent 100%)}',
        '  .mm-tira.con-iconos::-webkit-scrollbar{display:none}',
        '  .mm-tira.con-iconos i.es-ico,.mm-tira.con-iconos i.es-maqueta{flex:0 0 18px;width:18px;min-width:18px;height:18px;border-radius:5px}',
        '  .mm-tira.con-iconos i.es-ico svg{width:12px;height:12px}',
        '  .mm-tira.con-iconos i.ini-seccion{margin-left:12px}',
        '  .mm-barra:hover .mm-tira.con-iconos i.es-ico{transform:none}',
        '}',
        '@media (max-width:380px){.mm-tira.con-iconos i.es-ico,.mm-tira.con-iconos i.es-maqueta{flex-basis:16px;width:16px;min-width:16px;height:16px}.mm-tira.con-iconos i.es-ico svg{width:11px;height:11px}.mm-tira.con-iconos i.ini-seccion{margin-left:10px}}',
        '@media (prefers-reduced-motion:reduce){.mm-tira.con-iconos i.es-ico{animation:none!important;transition:none}}'
      ].join('\n');
      document.head.appendChild(st);
    }
    /* en teléfono la tira se desliza: deja a la vista la ficha que sigue (sin mover la página) */
    function centrarFicha(t) {
      if (!t || !tira || tira.scrollWidth <= tira.clientWidth + 2) return;
      var x = t.offsetLeft - tira.offsetLeft - tira.clientWidth * 0.35;
      try { tira.scrollTo({ left: Math.max(0, x), behavior: 'smooth' }); } catch (e) { tira.scrollLeft = Math.max(0, x); }
    }
    function cartasTira() { try { return S3D.Cartas && S3D.Cartas.todas ? S3D.Cartas.todas() : []; } catch (e) { return []; } }
    function armarTira() {
      var cartas = cartasTira(), esCarta = {};
      cartas.forEach(function (c) { c.el.__tipoCarta = c.tipo; esCarta[c.tipo] = true; });
      var obras = Museo.obras.filter(function (el) { return el.__obra; }).concat(MAQUETAS_GUIA);
      /* dónde va cada pieza: las cartas de bienvenida y contextualización al principio, la introducción de cada
         sección al principio de su sección y la despedida al final; lo demás, en el orden de visita */
      var PRIO = { carta: -2, maqueta: -1, personaje: 0, video: 1, cuadro: 2 };
      var claveSec = function (el) {
        if (el.__tipoCarta) return el.__tipoCarta === 'cierre' ? 9999 : el.__tipoCarta === 'introduccion' ? -2 : el.__tipoCarta === 'contextualizacion' ? -1 : (el.__obra.seccion || 1);
        return el.__obra.seccion || 1;
      };
      orden = obras.slice().sort(function (a, b) {
        var x = a.__obra, y = b.__obra;
        return bloqueDe(a.el || a) - bloqueDe(b.el || b) || claveSec(a) - claveSec(b) ||
          ((S3D.prioVisita ? S3D.prioVisita(PRIO, x.tipoPunto) : PRIO[x.tipoPunto]) || 0) - ((S3D.prioVisita ? S3D.prioVisita(PRIO, y.tipoPunto) : PRIO[y.tipoPunto]) || 0) ||
          (x.ordenPunto || 0) - (y.ordenPunto || 0);
      });
      var conC = cartas.map(function (c) { return c.el; }).sort(function (a, b) { return claveSec(a) - claveSec(b); });
      conC.forEach(function (c) {                                   /* cada carta, justo antes de lo primero de su sección */
        var k = claveSec(c), pos = orden.length;
        for (var q = 0; q < orden.length; q++) if (claveSec(orden[q]) >= k) { pos = q; break; }
        orden.splice(pos, 0, c);
      });
      tira.textContent = ''; ticks = [];
      estiloIconos(); tira.classList.add('con-iconos');
      var sec = null;
      if (MAQUETAS_GUIA.length) { estiloMaquetas(); tira.classList.add('con-maquetas'); }
      orden.forEach(function (el) {
        var i = document.createElement('i'), it = el.__obra.item || {}, tipo;
        if (el.__esMaqueta) { i.className = 'es-maqueta'; i.innerHTML = ICO_TIRA_MQ; i.title = 'Pieza principal · Maqueta: ' + limpiarTexto(it.titulo); }
        else {
          tipo = el.__tipoCarta ? 'carta' : (el.__obra.tipoPunto === 'personaje' || esPersonaje(it)) ? 'personaje' : (el.__obra.tipoReal === 'video' || tipoDeObra(it) === 'video') ? 'video' : 'foto';
          i.className = 'es-ico ico-' + tipo + (tipo === 'personaje' ? ' es-personaje' : '');
          i.innerHTML = ICO[tipo];
          i.title = NOMBRE_ICO[tipo] + ': ' + (limpiarTexto(it.titulo || it.nombre) || '');
        }
        var sk = claveSec(el);
        if (sec !== null && sk !== sec) i.classList.add('ini-seccion');
        sec = sk;
        tira.appendChild(i); ticks.push(i);
      });
      nTira = Museo.obras.length + MAQUETAS_GUIA.length * 10000 + cartas.length * 1000000;
      setTimeout(function () { var k = orden.indexOf(objetivoEl); if (k >= 0) centrarFicha(ticks[k]); }, 60);
      /* la pastilla de las maquetas, junto al conteo */
      if (MAQUETAS_GUIA.length && cuenta && !pildora) {
        pildora = document.createElement('span'); pildora.className = 'mm-barra__mq';
        cuenta.parentNode.insertBefore(pildora, cuenta.nextSibling);
      }
      verAnt = -1;
    }
    function pintar() {
      if (!barra) return;
      var n = Progreso.cuantas(), total = Progreso.total();
      /* el avance en porcentaje (hacia abajo: 100 % solo cuando de verdad ya viste todas) */
      var pct = total ? Math.floor(n / total * 100) : 0;   /* hacia abajo: 100 % solo cuando de verdad ya viste todas */
      if (cuenta) { cuenta.textContent = total ? pct + ' %' : ''; cuenta.title = total ? 'Llevas el ' + pct + ' % de la sala' : ''; }
      if (pildora) {
        var mqT = MAQUETAS_GUIA.length, mqV = MAQUETAS_GUIA.filter(function (m) { return Progreso.visto(m.__obra.item); }).length;
        pildora.innerHTML = ICO_TIRA_MQ + '<span>Maquetas </span>' + Math.floor(mqV / mqT * 100) + ' %';
        pildora.title = 'Piezas principales: ' + Math.floor(mqV / mqT * 100) + ' % de las maquetas vistas';
        pildora.classList.toggle('is-completa', mqT > 0 && mqV >= mqT);
      }
      if (avance) avance.textContent = total ? (n >= total ? 'Ya conociste el 100 % de esta sala.' : 'Llevas el ' + pct + ' % de esta sala.') : '';
      var mqTxt = MAQUETAS_GUIA.length ? ' Maquetas principales: ' + Math.floor(MAQUETAS_GUIA.filter(function (m) { return Progreso.visto(m.__obra.item); }).length / MAQUETAS_GUIA.length * 100) + ' % vistas.' : '';
      if (boton) boton.setAttribute('aria-label', boton.__base + (total ? ' Llevas el ' + pct + ' % de la sala.' : '') + mqTxt + ' Pulsa para ver la descripción.');
      barra.classList.toggle('is-completa', total > 0 && n >= total);
      if (!ticks.length) return;
      for (var i = 0; i < orden.length; i++) {
        ticks[i].classList.toggle('es-vista', Progreso.visto(orden[i].__obra.item));
        ticks[i].classList.toggle('es-objetivo', orden[i] === objetivoEl);
      }
      verAnt = Progreso.version();
    }
    function abrir(si) {
      if (!detalle) return;
      detalle.classList.toggle('is-abierta', si);
      boton.setAttribute('aria-expanded', si ? 'true' : 'false');
    }
    return {
      crear: function (sala, dock) {
        if (barra) return;
        var num = numeroSala(sala.id), nombre = limpiarTexto(sala.nombre).replace(/\.$/, '');
        barra = document.createElement('div');
        barra.className = 'mm-barra';
        barra.innerHTML =
          plantilla('tpl-barra');
        boton = barra.querySelector('.mm-barra__sala');
        boton.__base = 'Sala ' + num + ': ' + nombre + '.';
        barra.querySelector('.mm-barra__num b').textContent = num;
        barra.querySelector('.mm-barra__nombre').textContent = nombre;
        tira = barra.querySelector('.mm-tira'); cuenta = barra.querySelector('.mm-barra__cuenta');
        if (!(Museo.todos || []).length) barra.querySelector('.mm-barra__avance').hidden = true;
        document.body.appendChild(barra);
        if (dock) barra.appendChild(dock);
        /* el panel anterior se conserva (otras partes le escriben el avance) pero ya no se muestra */
        var viejo = document.querySelector('.mm-hud');
        if (viejo) { viejo.style.setProperty('display', 'none', 'important'); viejo.setAttribute('aria-hidden', 'true'); }

        /* Descripción desplegable */
        detalle = document.createElement('div');
        detalle.className = 'mm-barra__detalle';
        detalle.id = 'mm-barra-detalle';
        var conteo = { imagen: 0, video: 0, personaje: 0 };
        (Museo.todos || []).forEach(function (it) { conteo[tipoDeObra(it)]++; });
        /* en porcentaje, sin cifras de obras; los porcentajes siempre suman 100 % */
        var tipos = [['imagen', 'fotografías'], ['video', 'videos'], ['personaje', 'personajes']].filter(function (t) { return conteo[t[0]]; });
        var suma = tipos.reduce(function (a, t) { return a + conteo[t[0]]; }, 0), pcts = {}, resto = 100;
        tipos.forEach(function (t) { pcts[t[0]] = Math.floor(conteo[t[0]] / suma * 100); resto -= pcts[t[0]]; });
        tipos.slice().sort(function (a, b) { return (conteo[b[0]] / suma * 100 % 1) - (conteo[a[0]] / suma * 100 % 1); })
          .forEach(function (t) { if (resto > 0) { pcts[t[0]]++; resto--; } });
        var partes = tipos.map(function (t) { return pcts[t[0]] + ' % de ' + t[1]; });
        var lista = partes.length > 1 ? partes.slice(0, -1).join(', ') + ' y ' + partes[partes.length - 1] : partes.join('');
        detalle.innerHTML = plantilla('tpl-barra-detalle');
        detalle.querySelector('h2').textContent = limpiarTexto(sala.nombre);
        detalle.querySelector('.mm-barra__desc').textContent = (sala.elementos || []).length ? (limpiarTexto(sala.descripcion) || '') : 'Esta sala todavía no tiene obras publicadas.';
        detalle.querySelector('.mm-barra__hay').textContent = lista ? 'En esta sala hay ' + lista + '.' : '';
        var hay = detalle.querySelector('.mm-barra__hay');
        setTimeout(function revisarMq() {                      /* las maquetas se arman después: se suman al texto */
          if (!MAQUETAS_GUIA.length) { if ((revisarMq.n = (revisarMq.n || 0) + 1) < 40) setTimeout(revisarMq, 1500); return; }
          var k = MAQUETAS_GUIA.length;
          hay.textContent = (lista ? 'En esta sala hay ' + lista + ', y ' : 'En esta sala hay ') + (k === 1 ? 'una maqueta, la pieza principal de su sección.' : 'maquetas, las piezas principales de sus secciones.');
        }, 1500);
        avance = detalle.querySelector('.mm-barra__vas');
        document.body.appendChild(detalle);

        boton.addEventListener('click', function () { abrir(!detalle.classList.contains('is-abierta')); });
        ['mousedown', 'touchstart'].forEach(function (n) {
          barra.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true });
          detalle.addEventListener(n, function (e) { e.stopPropagation(); }, { passive: true });
        });
        var fuera = function (e) { if (detalle.classList.contains('is-abierta') && !detalle.contains(e.target) && !boton.contains(e.target)) abrir(false); };
        document.addEventListener('mousedown', fuera, true);
        document.addEventListener('touchstart', fuera, { passive: true, capture: true });
        window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && detalle.classList.contains('is-abierta')) abrir(false); });
        document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement) abrir(false); });

        /* Lo demás se acomoda según la altura real de la barra (en teléfono parado ocupa dos renglones) */
        /* (si la página trae el encabezado del sitio, la barra va debajo de él) */
        var sitio = document.querySelector('.site-header');
        var raiz = document.documentElement;
        var medir = function () {
          var alto = sitio && !raiz.classList.contains('mm-inmersivo') ? sitio.offsetHeight : 0;
          document.documentElement.style.setProperty('--mm-sitio-h', alto + 'px');
          document.documentElement.style.setProperty('--mm-barra-h', (alto + barra.offsetHeight) + 'px');
        };
        medir();
        if (window.ResizeObserver) { var ro = new ResizeObserver(medir); ro.observe(barra); if (sitio) ro.observe(sitio); }
        window.addEventListener('resize', medir);
        document.addEventListener('fullscreenchange', function () { setTimeout(medir, 60); });
        /* MODO INMERSIVO (computadora): dentro de la sala el encabezado del sitio se guarda arriba y la barra
           de la sala sube al borde: se ganan ~70 px de vista. El encabezado ASOMA encima de la barra (sin mover
           nada) al llevar el mouse al borde de arriba, al llegar con el teclado o mientras su menú está abierto.
           En la portada se ve completo. En teléfono y tableta no cambia.
           AHORA VIENE APAGADO: el logo, el modo Antiguo/Digital, "Volver al inicio" y el menú se quedan siempre a la
           vista en una cabecera compacta de dos pisos (estilos "CABECERA DE DOS PISOS" en sala-3d.css).
           Para volver a guardarla arriba: CONFIG.cabeceraInmersiva = true. */
        if (sitio && !ESTA_TACTIL && CONFIG.cabeceraInmersiva === true) {
          var asomaHasta = 0, tAsoma = 0, quiereInm = null;
          var revisarInm = function () {
            var si = !raiz.classList.contains('mm-en-portada');
            if (si !== quiereInm) { quiereInm = si; raiz.classList.toggle('mm-inmersivo', si); medir(); }
          };
          var asomar = function (si) {
            clearTimeout(tAsoma);
            if (si) { raiz.classList.add('mm-cabecera-asoma'); return; }
            tAsoma = setTimeout(function () {
              var menu = sitio.querySelector('.nav-toggle[aria-expanded="true"]');
              if (sitio.matches(':hover') || sitio.contains(document.activeElement) || menu || Date.now() < asomaHasta) { asomar(false); return; }
              raiz.classList.remove('mm-cabecera-asoma');
            }, 700);
          };
          new MutationObserver(revisarInm).observe(raiz, { attributes: true, attributeFilter: ['class'] });
          revisarInm();
          window.addEventListener('mousemove', function (e) {
            if (!raiz.classList.contains('mm-inmersivo') || document.pointerLockElement) return;
            if (e.clientY <= 10) { asomaHasta = Date.now() + 400; asomar(true); }
            else if (raiz.classList.contains('mm-cabecera-asoma') && !sitio.contains(e.target)) asomar(false);
          }, { passive: true });
          sitio.addEventListener('mouseleave', function () { asomar(false); });
          sitio.addEventListener('focusin', function () { asomar(true); });
          sitio.addEventListener('focusout', function () { asomar(false); });
          document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement) { clearTimeout(tAsoma); raiz.classList.remove('mm-cabecera-asoma'); } });
        }
        Encabezado.iniciar();
        pintar();
      },
      pintar: pintar,
      /* hace saltar las marcas de las obras recién vistas; devuelve el contador para colocar el "+1" */
      pulso: function (items) {
        if (!barra || !ticks.length) return cuenta;
        for (var i = 0; i < orden.length; i++) {
          if (items.indexOf(orden[i].__obra.item) < 0) continue;
          (function (t) { t.classList.remove('es-nueva'); void t.offsetWidth; t.classList.add('es-nueva'); setTimeout(function () { t.classList.remove('es-nueva'); }, 950); })(ticks[i]);
        }
        if (cuenta) { cuenta.classList.remove('es-nueva'); void cuenta.offsetWidth; cuenta.classList.add('es-nueva'); }
        return cuenta;
      },
      /* se llama unas veces por segundo: arma la tira cuando las obras ya están colgadas */
      revisar: function () {
        if (!barra) return;
        if (nTira !== Museo.obras.length + MAQUETAS_GUIA.length * 10000 + cartasTira().length * 1000000) { armarTira(); pintar(); }
        else if (verAnt !== Progreso.version()) pintar();
      },
      objetivo: function (el) {
        if (el === objetivoEl) return;
        objetivoEl = el || null;
        for (var i = 0; i < orden.length; i++) {
          ticks[i].classList.toggle('es-objetivo', orden[i] === objetivoEl);
          if (orden[i] === objetivoEl) centrarFicha(ticks[i]);
        }
      }
    };
  })(); S3D.Barra = Barra;
});