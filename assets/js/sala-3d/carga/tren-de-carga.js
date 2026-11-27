/* carga/tren-de-carga.js — pantalla de carga con el tren del index y logo de la fundación
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 16–75).
   Es un bloque independiente: no comparte variables con los demás archivos. */
/* ======================================================================
   PANTALLA DE CARGA: EL TREN DEL INDEX. Sustituye por completo a la carga
   anterior de la sala: el tren cruza hasta que el museo está listo y el
   vapor se abre dejando ver la sala (con "Menos movimiento" el tren se
   queda quieto y la pantalla solo se desvanece).
   Lo dibuja assets/js/transicion.js (el mismo archivo del index).
   ====================================================================== */
SalaPartes.parte('carga/tren-de-carga', function () {
  var html = document.documentElement;
  try {
    /* SIEMPRE se carga con el tren (venga de donde venga). Si se viene de "Explorar sala",
       el tren sigue justo donde iba; si se abre directo, empieza a cruzar desde aquí. */
    var dig = (html.getAttribute('data-mode') || localStorage.getItem('focine-mode')) === 'digital';
    if (!html.getAttribute('data-mode')) html.setAttribute('data-mode', dig ? 'digital' : 'antiguo');
    html.classList.add('tr-espera');
    /* se carga en este mismo momento (antes de dibujar la página): así el tren sigue sin cortes */
    if (document.readyState === 'loading') {
      document.write('<script src="assets/js/transicion.js" onerror="document.documentElement.classList.remove(\'tr-espera\')"><\/script>');
    } else {
      var s = document.createElement('script');
      s.src = 'assets/js/transicion.js';
      s.onerror = function () { html.classList.remove('tr-espera'); };
      (document.head || html).appendChild(s);
    }
    /* respaldo: si el tren no aparece, se muestra la carga normal de la sala */
    setTimeout(function () { if (!document.querySelector('.tr-capa')) html.classList.remove('tr-espera'); }, 6000);
  } catch (e) { html.classList.remove('tr-espera'); }

  /* EL LOGO DE LA FUNDACIÓN EN LA CARGA DE LA SALA (igual que en index y salas):
     - se pide primero que todo (antes que el museo, que es pesado), así aparece desde el inicio;
     - si la pantalla del tren llega sin logo (por ejemplo, un transicion.js viejo guardado en el
       navegador), se le pone; y la carga de respaldo de la sala (#carga) también lo lleva. */
  var LOGO = 'assets/images/Logo/logo_xilu.png';
  try {
    var pre = document.createElement('link'); pre.rel = 'preload'; pre.as = 'image'; pre.href = LOGO;
    try { pre.fetchPriority = 'high'; pre.setAttribute('fetchpriority', 'high'); } catch (e) {}
    (document.head || html).appendChild(pre);
  } catch (e) {}
  function medallon(clase, estilo) {
    var im = document.createElement('img'); im.src = LOGO; im.alt = ''; im.className = clase; im.decoding = 'async';
    im.setAttribute('aria-hidden', 'true'); if (estilo) im.style.cssText = estilo;
    im.onerror = function () { im.remove(); };
    return im;
  }
  function ponerLogos() {
    var hecho = true;
    Array.prototype.forEach.call(document.querySelectorAll('.tr-capa .tr-letrero'), function (l) {
      if (l.querySelector('.tr-logo')) return;
      l.insertBefore(medallon('tr-logo', 'display:block;margin:0 auto clamp(6px,1.6vh,14px);width:clamp(40px,min(10vw,11vh),84px);height:clamp(40px,min(10vw,11vh),84px);border-radius:50%;object-fit:contain;background:#fff;padding:clamp(3px,.6vh,6px);box-sizing:border-box;box-shadow:0 0 0 2px #c9932f,0 0 0 5px #f4ead0,0 0 0 6px rgba(201,147,47,.45),0 10px 24px -10px rgba(0,0,0,.45)'), l.firstChild);
    });
    var caja = document.querySelector('#carga .carga__caja');
    if (caja && !caja.querySelector('.carga__logo')) {
      var esc = caja.querySelector('.carga__escena');
      caja.insertBefore(medallon('carga__logo', 'display:block;margin:0 auto 14px;width:clamp(48px,14vw,76px);height:clamp(48px,14vw,76px);border-radius:50%;object-fit:contain;background:#fff;padding:5px;box-sizing:border-box;box-shadow:0 0 0 2px var(--c-acento-2,#c9932f),0 0 0 5px var(--c-fondo,#f4ead0),0 10px 24px -10px rgba(0,0,0,.45)'), esc ? esc.nextSibling : caja.firstChild);
    } else if (!caja) hecho = false;
    return hecho;
  }
  var vueltasLogo = 0;
  (function revisarLogo() { if (!ponerLogos() || vueltasLogo < 8) { if (++vueltasLogo < 80) setTimeout(revisarLogo, 150); } })();
});