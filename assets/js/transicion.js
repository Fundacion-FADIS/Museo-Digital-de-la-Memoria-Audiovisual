/* ============================================================
   transicion.js — Archivo FOCINE
   Al entrar a las salas pasa un tren de vapor por la pantalla y,
   con su vapor, va apareciendo "Archivo FOCINE". En la página
   siguiente el vapor se disipa y deja ver la sala.
   Usa tus colores: crema y café en modo Antiguo; azul noche, aqua
   y oro en modo Digital.
   Va en index.html y en salas.html (una línea antes de </body>):
       <script src="assets/js/transicion.js"></script>
   Si la persona pide menos movimiento (en su equipo o en el menú de
   accesibilidad: Animaciones "Pocas" o "Nada"), no hay transición.
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineTransicion) return;
  var CLAVE = 'focine-transicion', CRUZA = 3400, ABRE = 900;   /* CRUZA un poco más lento: se alcanza a leer el consejo */
  var html = document.documentElement;

  function sinMovimiento() {
    var nivel = null;
    try { nivel = localStorage.getItem('focine-animaciones'); } catch (e) {}
    if (nivel === 'pocas' || nivel === 'nada') return true;
    if (html.classList.contains('a11y-anim-pocas') || html.classList.contains('a11y-anim-nada')) return true;
    if (nivel === 'max' || nivel === 'media') return false;
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function digital() {
    var m = html.getAttribute('data-mode');
    if (!m) { try { m = localStorage.getItem('focine-mode'); } catch (e) {} }
    return m === 'digital';
  }

  /* ---- estilos (tus colores en cada modo) ---- */
  var css = document.createElement('style');
  css.textContent =
    '.tr-capa{position:fixed;inset:0;z-index:2147483000;pointer-events:none;overflow:hidden;opacity:0;transition:opacity 380ms ease;' +
      '--tr-fondo:#ece0c4;--tr-fondo2:#f4ead0;--tr-tinta:#2c2013;--tr-tinta2:#4a3823;--tr-acento:#a9762f;--tr-oro:#c9932f;--tr-vapor:255,250,238;--tr-cuerpo:#2c2013;--tr-cuerpo2:#4a3823;' +
      'background:radial-gradient(ellipse at 50% 40%,var(--tr-fondo2),var(--tr-fondo) 70%)}' +
    '.tr-capa.es-digital{--tr-fondo:#060a14;--tr-fondo2:#0d1526;--tr-tinta:#e9f1f8;--tr-tinta2:#7e93aa;--tr-acento:#38e6d4;--tr-oro:#d9b24c;--tr-vapor:200,236,255;--tr-cuerpo:#122339;--tr-cuerpo2:#1c3654}' +
    '.tr-capa.es-digital .tr-tren svg{filter:drop-shadow(0 0 1px #38e6d4) drop-shadow(0 0 10px rgba(56,230,212,.35))}' +
    '.tr-capa.es-visible{opacity:1}' +
    /* grano de película (Antiguo) o retícula (Digital) */
    '.tr-capa::before{content:"";position:absolute;inset:0;opacity:.5;background:repeating-linear-gradient(0deg,rgba(74,56,35,.05) 0 1px,transparent 1px 3px)}' +
    '.tr-capa.es-digital::before{opacity:1;background:linear-gradient(rgba(56,230,212,.06) 1px,transparent 1px) 0 0/100% 34px,linear-gradient(90deg,rgba(56,230,212,.06) 1px,transparent 1px) 0 0/34px 100%}' +
    /* letrero que aparece con el vapor */
    '.tr-letrero{position:absolute;left:0;right:0;top:auto;bottom:calc(100% - var(--tr-via) + var(--tr-pal) + clamp(4px,1.6vh,18px));padding:0 16px;box-sizing:border-box;text-align:center;clip-path:inset(0 calc(100% - var(--tr-x,0px)) 0 0);-webkit-clip-path:inset(0 calc(100% - var(--tr-x,0px)) 0 0)}' +
    /* el logo de la Fundación arriba del letrero, en un medallón con filete dorado */
    '.tr-logo{display:block;margin:0 auto clamp(6px,1.6vh,14px);width:clamp(40px,min(10vw,11vh),84px);height:clamp(40px,min(10vw,11vh),84px);border-radius:50%;object-fit:contain;background:#fff;padding:clamp(3px,.6vh,6px);box-sizing:border-box;box-shadow:0 0 0 2px var(--tr-oro),0 0 0 5px var(--tr-fondo2),0 0 0 6px rgba(201,147,47,.45),0 10px 24px -10px rgba(0,0,0,.45)}' +
    /* las dos fundaciones, lado a lado */
    '.tr-logos{display:flex;justify-content:center;align-items:center;gap:clamp(10px,2vw,18px);margin:0 auto clamp(6px,1.6vh,14px)}.tr-logos .tr-logo{margin:0}' +
    '.tr-capa.es-digital .tr-logo{box-shadow:0 0 0 2px var(--tr-acento),0 0 0 5px var(--tr-fondo2),0 0 18px rgba(56,230,212,.35)}' +
    '.tr-letrero small{display:block;font:700 clamp(9px,min(1.2vw,1.8vh),13px)/1.2 Inter,system-ui,sans-serif;letter-spacing:.3em;text-transform:uppercase;color:var(--tr-acento);margin-bottom:clamp(6px,1.4vh,12px)}' +
    '.tr-letrero b{display:block;font:600 clamp(24px,min(6.4vw,6.6vh),60px)/1.04 Fraunces,Georgia,serif;color:var(--tr-tinta);letter-spacing:-.01em;max-width:16ch;margin:0 auto;text-wrap:balance}' +
    '.tr-letrero .tr-nom{display:block}.tr-letrero .tr-valle{display:block;margin-top:clamp(6px,1.2vh,12px);font:700 clamp(10px,min(1.9vw,2.2vh),17px)/1.2 Inter,system-ui,sans-serif;letter-spacing:.24em;text-transform:uppercase;color:var(--tr-acento)}' +
    '.tr-letrero i{display:block;margin-top:clamp(4px,1.2vh,10px);font:italic 500 clamp(13px,min(3.6vw,3vh),22px)/1.1 Fraunces,Georgia,serif;color:var(--tr-acento)}' +
    /* pantallas muy bajitas (teléfono acostado): sin el lema, para que nada se encime */
    '@media (max-height:420px){.tr-letrero i{display:none}}' +
    '@media (max-height:340px){.tr-logo,.tr-logos{display:none}}' +
    '.tr-capa.es-digital .tr-letrero b{text-shadow:0 0 22px rgba(56,230,212,.35)}' +
    /* vía */
    '.tr-via{position:absolute;left:0;right:0;top:var(--tr-via);height:16px}' +
    '.tr-via::before{content:"";position:absolute;left:0;right:0;top:0;height:2px;background:var(--tr-tinta);opacity:.85;box-shadow:0 7px 0 var(--tr-tinta)}' +
    '.tr-via::after{content:"";position:absolute;left:0;right:0;top:-3px;height:15px;opacity:.5;background:repeating-linear-gradient(90deg,var(--tr-tinta2) 0 7px,transparent 7px 30px)}' +
    /* tren */
    '.tr-tren{position:absolute;left:0;top:calc(var(--tr-via) - var(--tr-alto));width:var(--tr-ancho);height:var(--tr-alto);will-change:transform}' +
    '.tr-tren svg{display:block;width:100%;height:100%;overflow:visible}' +
    '.tr-rueda{transform-box:fill-box;transform-origin:center;animation:trGira .45s linear infinite}' +
    '@keyframes trGira{to{transform:rotate(360deg)}}' +
    '.tr-biela{animation:trBiela .45s linear infinite}' +
    '@keyframes trBiela{0%{transform:translate(0,0)}25%{transform:translate(3px,3px)}50%{transform:translate(0,6px)}75%{transform:translate(-3px,3px)}100%{transform:translate(0,0)}}' +
    '.tr-faro{animation:trFaro 1.2s ease-in-out infinite alternate}@keyframes trFaro{from{opacity:.55}to{opacity:1}}' +
    /* vapor */
    '.tr-vapor{position:absolute;inset:0;filter:blur(2.5px)}' +
    '.tr-nube{position:absolute;left:0;top:0;border-radius:50%;background:radial-gradient(circle at 45% 42%,rgba(var(--tr-vapor),.9),rgba(var(--tr-vapor),.55) 45%,rgba(var(--tr-vapor),0) 70%);will-change:transform,opacity}' +
    /* paisaje de los 8 municipios */
    '.tr-paisaje{position:absolute;left:50%;top:calc(var(--tr-via) - var(--tr-pal));width:max(100vw,980px);height:var(--tr-pal);transform:translateX(-50%);will-change:transform}' +
    '.tr-paisaje-svg{display:block;width:100%;height:100%}' +
    '.tr-p-cosas path{fill:var(--tr-cuerpo2);opacity:.42}' +
    '.tr-capa.es-digital .tr-p-cosas path{fill:rgba(56,230,212,.07);stroke:var(--tr-acento);stroke-width:1.2;opacity:.75}' +
    '.tr-p-cosas .tr-p-cerro{opacity:.2}.tr-capa.es-digital .tr-p-cosas .tr-p-cerro{opacity:.35}' +
    '.tr-p-cosas .tr-p-luz{fill:var(--tr-fondo2);opacity:.55}.tr-capa.es-digital .tr-p-cosas .tr-p-luz{fill:var(--tr-acento);opacity:.25;stroke:none}' +
    '.tr-p-linea{fill:none!important;stroke:var(--tr-cuerpo2);stroke-width:1.6;opacity:.6}.tr-capa.es-digital .tr-p-linea{stroke:var(--tr-acento)}' +
    '.tr-p-oro{fill:var(--tr-oro)}' +
    '.tr-p-camino{fill:none;stroke:var(--tr-oro);stroke-width:2;stroke-dasharray:3 7;stroke-linecap:round;opacity:.85}' +
    '.tr-p-suelo{stroke:var(--tr-cuerpo2);stroke-width:1;opacity:.3}' +
    '.tr-p-nombres text{font:700 10px/1 Inter,system-ui,sans-serif;letter-spacing:.18em;fill:var(--tr-acento)}' +
    '.tr-capa:not(.es-digital) .tr-nube{background:radial-gradient(circle at 42% 38%,rgba(255,255,252,1),rgba(250,244,230,.92) 38%,rgba(196,172,134,.45) 58%,rgba(196,172,134,0) 71%)}';
  css.textContent +=
    /* espera de la sala 3D: nombre de la sala y avance, bajo el letrero */
    '.tr-espera-info{position:absolute;left:0;right:0;top:calc(var(--tr-via) + clamp(22px,5vh,46px));display:flex;flex-direction:column;align-items:center;gap:clamp(6px,1.5vh,12px);padding:0 16px 0;text-align:center;box-sizing:border-box}' +
    '.tr-espera-sala{font:700 clamp(10px,min(1.2vw,1.9vh),13px)/1.4 Inter,system-ui,sans-serif;overflow-wrap:anywhere;letter-spacing:.2em;text-transform:uppercase;color:var(--tr-tinta);max-width:min(92vw,680px)}' +
    '.tr-espera-barra{position:relative;width:min(380px,74vw);height:4px;border-radius:3px;background:rgba(var(--tr-vapor),.0);box-shadow:inset 0 0 0 1px var(--tr-tinta2);overflow:hidden;opacity:.85}' +
    '.tr-espera-barra i{position:absolute;inset:0;transform-origin:0 50%;transform:scaleX(var(--tr-p,.03));background:linear-gradient(90deg,var(--tr-acento),var(--tr-oro));transition:transform .4s ease}' +
    '.tr-espera-pct{font:600 13px/1 ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;color:var(--tr-acento)}' +
    '.tr-consejo{display:flex;align-items:flex-start;gap:10px;margin-top:clamp(4px,1.2vh,10px);max-width:min(88vw,560px);min-height:3.2em;text-align:left;transition:opacity .45s ease,transform .45s ease}' +
    '.tr-consejo.es-fuera{opacity:0;transform:translateY(4px)}' +
    '.tr-consejo-eti{flex:none;font:700 10px/1 Inter,system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:var(--tr-fondo2);background:var(--tr-acento);border-radius:999px;padding:5px 9px;margin-top:2px}' +
    '.tr-consejo-txt{font:italic 400 clamp(13px,min(1.6vw,2.3vh),16px)/1.45 Fraunces,Georgia,serif;color:var(--tr-tinta)}' +
    '@media (max-height:420px){.tr-consejo{min-height:0}.tr-consejo-txt{font-size:12px}}';
  css.textContent +=
    '.tr-modo-espera .tr-tren{animation:trCruza ' + 3.6 + 's linear infinite}' +
    '@keyframes trCruza{from{transform:translate3d(calc(-100% - 40px),0,0)}to{transform:translate3d(calc(100vw + 60px),0,0)}}' +
    '.tr-modo-espera .tr-tren svg{animation:trVaiven .45s ease-in-out infinite alternate}' +
    '@keyframes trVaiven{to{transform:translate3d(0,1.4px,0)}}' +
    '.tr-modo-espera .tr-paisaje{animation:trValle 120s linear infinite alternate}' +
    '@keyframes trValle{from{transform:translate3d(calc(-50% + 40px),0,0)}to{transform:translate3d(calc(-50% - 40px),0,0)}}' +
    '.tr-modo-espera .tr-letrero{clip-path:none;-webkit-clip-path:none;animation:trLetrero .9s ease both}' +
    '.tr-continua .tr-letrero{animation:none}' +
    '@keyframes trLetrero{from{opacity:0;transform:translateY(10px)}}' +
    '.tr-humo{position:absolute;left:79.3%;top:12%;width:0;height:0}' +
    '.tr-humo i{position:absolute;left:calc(var(--tr-ancho) * -.06);top:calc(var(--tr-ancho) * -.06);width:calc(var(--tr-ancho) * .12);height:calc(var(--tr-ancho) * .12);border-radius:50%;opacity:0;' +
      'background:radial-gradient(circle at 45% 42%,rgba(var(--tr-vapor),.9),rgba(var(--tr-vapor),.55) 45%,rgba(var(--tr-vapor),0) 70%);animation:trHumo 1.9s ease-out infinite;will-change:transform,opacity}' +
    '.tr-capa:not(.es-digital) .tr-humo i,.tr-capa:not(.es-digital) .tr-cortina i{background:radial-gradient(circle at 42% 38%,rgba(255,255,252,1),rgba(250,244,230,.92) 38%,rgba(196,172,134,.45) 58%,rgba(196,172,134,0) 71%)}' +
    '@keyframes trHumo{0%{transform:translate3d(0,0,0) scale(.35);opacity:0}12%{opacity:.95}100%{transform:translate3d(calc(var(--tr-ancho) * -.36),calc(var(--tr-ancho) * -.24),0) scale(2.4);opacity:0}}' +
    '.tr-cortina{position:absolute;inset:0;display:none;pointer-events:none}' +
    '.tr-cortina i{position:absolute;width:34vmax;height:34vmax;margin:-17vmax 0 0 -17vmax;border-radius:50%;background:radial-gradient(circle at 45% 42%,rgba(var(--tr-vapor),.95),rgba(var(--tr-vapor),.6) 45%,rgba(var(--tr-vapor),0) 70%);will-change:transform,opacity}' +
    '.tr-abre .tr-cortina{display:block}' +
    '.tr-abre .tr-cortina i{animation:trAbre ' + (ABRE + 200) + 'ms cubic-bezier(.2,.6,.3,1) both}' +
    '@keyframes trAbre{from{transform:scale(.5);opacity:.95}to{transform:scale(2.2);opacity:0}}' +
    '.tr-capa.tr-abre{opacity:0!important;transition:opacity ' + ABRE + 'ms ease .12s!important}' +
    /* sin movimiento: el tren espera quieto en la vía y la pantalla solo se desvanece */
    '.tr-quieto *{animation:none!important}.tr-quieto .tr-tren{transform:translate3d(calc(50vw - 50%),0,0)!important}.tr-quieto .tr-humo,.tr-quieto .tr-cortina{display:none!important}' +
    '.tr-quieto.tr-abre{transition:opacity 300ms linear!important}';
  (document.head || html).appendChild(css);

  /* ---- el tren (dibujado en SVG, avanza hacia la derecha) ---- */
  var TREN =
    '<svg viewBox="0 0 560 150" aria-hidden="true">' +
    '<defs><linearGradient id="trCaldera" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--tr-cuerpo2)"/><stop offset=".5" stop-color="var(--tr-cuerpo)"/><stop offset="1" stop-color="var(--tr-cuerpo)"/></linearGradient></defs>' +
    /* vagón de pasajeros */
    '<g><rect x="6" y="46" width="170" height="70" rx="6" fill="var(--tr-cuerpo)"/>' +
    '<rect x="2" y="38" width="178" height="12" rx="5" fill="var(--tr-cuerpo2)"/>' +
    '<rect x="6" y="98" width="170" height="5" fill="var(--tr-acento)"/>' +
    '<g fill="var(--tr-oro)" opacity=".92"><rect x="18" y="58" width="22" height="26" rx="3"/><rect x="50" y="58" width="22" height="26" rx="3"/><rect x="82" y="58" width="22" height="26" rx="3"/><rect x="114" y="58" width="22" height="26" rx="3"/><rect x="146" y="58" width="20" height="26" rx="3"/></g>' +
    '<text x="91" y="111" text-anchor="middle" font-family="Fraunces,Georgia,serif" font-size="7.5" font-weight="700" letter-spacing="2" fill="var(--tr-fondo2)">FOCINE · 1905</text></g>' +
    '<rect x="176" y="96" width="14" height="6" fill="var(--tr-cuerpo)"/>' +
    /* ténder */
    '<g><path d="M190 64h78v52h-78z" fill="var(--tr-cuerpo)"/><path d="M188 58h82v10h-82z" fill="var(--tr-cuerpo2)"/>' +
    '<path d="M194 58q36-16 72 0z" fill="var(--tr-cuerpo2)" opacity=".85"/><rect x="190" y="98" width="78" height="5" fill="var(--tr-acento)"/></g>' +
    '<rect x="268" y="96" width="12" height="6" fill="var(--tr-cuerpo)"/>' +
    /* locomotora: cabina, caldera, domo, chimenea, faro y quitapiedras */
    '<g><path d="M280 34h58v82h-58z" fill="var(--tr-cuerpo)"/><path d="M274 26h70l-4 10h-62z" fill="var(--tr-cuerpo2)"/>' +
    '<rect x="292" y="46" width="34" height="28" rx="3" fill="var(--tr-oro)" opacity=".95"/>' +
    '<rect x="338" y="58" width="150" height="46" rx="20" fill="url(#trCaldera)"/>' +
    '<g stroke="var(--tr-acento)" stroke-width="3"><path d="M370 58v46M410 58v46M450 58v46"/></g>' +
    '<path d="M384 58v-14q0-8 10-8t10 8v14z" fill="var(--tr-cuerpo)"/>' +
    '<path d="M436 58l-6-30h-4v-8h36v8h-4l-6 30z" fill="var(--tr-cuerpo)"/><rect x="424" y="16" width="40" height="6" rx="2" fill="var(--tr-acento)"/>' +
    '<circle cx="492" cy="70" r="10" fill="var(--tr-cuerpo)"/><circle class="tr-faro" cx="494" cy="70" r="6" fill="var(--tr-oro)"/>' +
    '<path d="M486 104h18l26 14h-50z" fill="var(--tr-acento)"/><rect x="338" y="100" width="150" height="5" fill="var(--tr-acento)"/></g>' +
    /* ruedas */
    '<g fill="var(--tr-cuerpo)" stroke="var(--tr-acento)" stroke-width="3">' +
    ['30,122,12', '76,122,12', '110,122,12', '156,122,12', '210,122,12', '248,122,12', '312,116,19', '362,116,19', '412,116,19', '462,124,11'].map(function (w) {
      var p = w.split(','); return '<g class="tr-rueda"><circle cx="' + p[0] + '" cy="' + p[1] + '" r="' + p[2] + '"/><path d="M' + (p[0] - p[2] + 3) + ' ' + p[1] + 'h' + (p[2] * 2 - 6) + 'M' + p[0] + ' ' + (p[1] - p[2] + 3) + 'v' + (p[2] * 2 - 6) + '" stroke-width="1.6"/></g>';
    }).join('') + '</g>' +
    '<rect class="tr-biela" x="304" y="112" width="116" height="6" rx="3" fill="var(--tr-oro)"/>' +
    '</svg>';

  /* ---- el valle detrás del tren: algo de cada uno de los 8 municipios, unidos por un camino punteado ---- */
  var PAISAJE = (function () {
    var Y = 128, h = [];
    function iglesia(x, k, cupula) {
      var t = '<path d="M' + (x - 30 * k) + ' ' + Y + 'V' + (Y - 26 * k) + 'L' + (x - 10 * k) + ' ' + (Y - 38 * k) + 'L' + (x + 10 * k) + ' ' + (Y - 26 * k) + 'V' + Y + 'Z"/>' +
        '<path d="M' + (x + 10 * k) + ' ' + Y + 'V' + (Y - 54 * k) + 'H' + (x + 24 * k) + 'V' + Y + 'Z"/><path d="M' + (x + 9 * k) + ' ' + (Y - 54 * k) + 'L' + (x + 17 * k) + ' ' + (Y - 64 * k) + 'L' + (x + 25 * k) + ' ' + (Y - 54 * k) + 'Z"/>' +
        '<path d="M' + (x + 17 * k) + ' ' + (Y - 64 * k) + 'v-8M' + (x + 14 * k) + ' ' + (Y - 69 * k) + 'h6" class="tr-p-linea"/>';
      if (cupula) t += '<path d="M' + (x - 24 * k) + ' ' + (Y - 26 * k) + 'a10 10 0 0 1 20 0z"/>';
      return t;
    }
    function maguey(x, k) {
      var t = '';
      [[-16, -14], [-9, -24], [0, -30], [9, -24], [16, -14]].forEach(function (p) { t += '<path d="M' + (x - 2 * k) + ' ' + Y + 'L' + (x + p[0] * k) + ' ' + (Y + p[1] * k) + 'L' + (x + 2 * k) + ' ' + Y + 'Z"/>'; });
      return t;
    }
    function burro(x, f) {
      return '<g transform="translate(' + x + ' ' + Y + ') scale(' + f + ' 1)"><path d="M-16 -20q0-8 10-8h14q8 0 9 6l7-7 3 1-1 6 4-5 2 1-3 9q-3 6-9 6v15h-3v-12h-2v12h-3v-14h-13v14h-3v-12h-2v12h-3v-15q-4-1-4-6z"/><path d="M-17 -18l-5 10" class="tr-p-linea"/></g>';
    }
    function bandera(x, y) { return '<path d="M' + x + ' ' + Y + 'V' + y + '" class="tr-p-linea"/><path d="M' + x + ' ' + y + 'l18 5-18 5z" class="tr-p-oro"/>'; }
    var B = [];
    /* 1 Tecámac: capillas de sus pueblos */
    h.push(iglesia(70, 1, false) + iglesia(130, 0.62, false) + iglesia(168, 0.5, false)); B.push([100, 'TECÁMAC', 50]);
    /* 2 Acolman: exconvento con atrio */
    h.push('<path d="M226 ' + Y + 'v-8h150v8z"/>' + iglesia(300, 1.35, true) + '<path d="M232 ' + Y + 'v-24h38v24z"/>'); B.push([300, 'ACOLMAN', 30]);
    /* 3 Temascalapa: magueyal y tinacal */
    var mg = ''; for (var i = 0; i < 6; i++) mg += maguey(430 + i * 24, 0.85 + (i % 2) * 0.2);
    h.push(mg + '<path d="M580 ' + Y + 'v-22l16-10 16 10v22z"/>'); B.push([505, 'TEMASCALAPA', 64]);
    /* 4 Teotihuacán: pirámides de la Luna y del Sol */
    function piramide(x, w, alto, n) { var t = '', ww = w, y = Y; for (var k = 0; k < n; k++) { var hh = alto / n; t += '<path d="M' + (x - ww / 2) + ' ' + y + 'L' + (x - ww / 2 + 5) + ' ' + (y - hh) + 'H' + (x + ww / 2 - 5) + 'L' + (x + ww / 2) + ' ' + y + 'Z"/>'; y -= hh; ww *= 0.78; } return t + '<path d="M' + (x - 4) + ' ' + Y + 'V' + (Y - alto) + 'h8V' + Y + 'z" class="tr-p-luz"/>'; }
    h.push(piramide(665, 90, 46, 4) + piramide(770, 130, 64, 5)); B.push([720, 'TEOTIHUACÁN', 30]);
    /* 5 San Martín de las Pirámides: Cerro Gordo e iglesia */
    h.push('<path d="M830 ' + Y + 'Q900 40 980 70T1050 ' + Y + 'z" class="tr-p-cerro"/>' + iglesia(950, 1, true)); B.push([940, 'SAN MARTÍN', 46]);
    /* 6 Nopaltepec: arcos del acueducto */
    var arcos = 'M1068 ' + Y + 'V84H1218V' + Y + 'Z'; for (var a = 0; a < 6; a++) { var ax = 1074 + a * 24; arcos += 'M' + ax + ' ' + Y + 'V102a9 9 0 0 1 18 0V' + Y + 'Z'; }
    h.push('<path fill-rule="evenodd" d="' + arcos + '"/>'); B.push([1143, 'NOPALTEPEC', 44]);
    /* 7 Axapusco: hacienda pulquera */
    h.push('<path d="M1240 ' + Y + 'v-14h130v14z"/><path d="M1262 ' + (Y - 14) + 'v-22l24-14 24 14v22z"/><path d="M1340 ' + Y + 'v-60h7v60z"/>' + maguey(1384, 0.8)); B.push([1305, 'AXAPUSCO', 30]);
    /* 8 Otumba: burros de la feria e iglesia */
    h.push(burro(1430, 1) + burro(1478, -1) + iglesia(1540, 0.8, true)); B.push([1490, 'OTUMBA', 40]);
    /* camino punteado que une a todos */
    var camino = 'M' + B.map(function (b) { return (b[0] + 18) + ' ' + (Y - b[2] - 66 + 14); }).join(' L');
    var flags = B.map(function (b) { return bandera(b[0] + 18, Y - b[2] - 66 + 9); }).join('');
    var etiquetas = B.map(function (b) { return '<text x="' + b[0] + '" y="' + (Y + 18) + '" text-anchor="middle">' + b[1] + '</text>'; }).join('');
    return '<svg class="tr-paisaje-svg" viewBox="0 -10 1600 160" preserveAspectRatio="xMidYMax meet" aria-hidden="true">' +
      '<path d="' + camino + '" class="tr-p-camino"/>' + '<g class="tr-p-cosas">' + h.join('') + '</g>' + flags +
      '<path d="M0 ' + Y + 'H1600" class="tr-p-suelo"/><g class="tr-p-nombres">' + etiquetas + '</g></svg>';
  })();
  var CHIMENEA = [444, 18];        /* dónde sale el vapor (en el dibujo de 560 × 150) */

  function capa() {
    var c = document.createElement('div');
    c.className = 'tr-capa' + (digital() ? ' es-digital' : '');
    c.setAttribute('aria-hidden', 'true');
    var m = medidas(c);
    /* al girar el teléfono o cambiar el tamaño de la ventana, todo se vuelve a acomodar */
    var alCambiar = function () { if (!c.parentNode) { removeEventListener('resize', alCambiar); return; } medidas(c); };
    addEventListener('resize', alCambiar);
    c.innerHTML = '<div class="tr-letrero"><span class="tr-logos"><img class="tr-logo" src="' + LOGO + '" alt="" onerror="this.remove()"><img class="tr-logo" src="' + LOGO_FADIS + '" alt="" onerror="this.remove()"></span><small>Fundación Xilu Xahui y Fundación FADIS presentan</small><b><span class="tr-nom">Museo Digital de la Memoria Audiovisual</span><span class="tr-valle">del Valle de Teotihuacán</span></b><i>una sola memoria</i></div>' +
      '<div class="tr-paisaje">' + PAISAJE + '</div><div class="tr-vapor"></div><div class="tr-via"></div><div class="tr-tren">' + TREN + '</div>';
    (document.body || html).appendChild(c);
    return { el: c, ancho: m.ancho, alto: m.alto };
  }
  /* tamaños según la pantalla: el tren nunca tapa todo, la vía deja lugar a la barra de avance
     y el letrero siempre cabe arriba del valle (teléfono parado, acostado, tableta o monitor) */
  var LOGO = 'assets/images/Logo/logo_xilu.png';
  var LOGO_FADIS = 'assets/images/Logo/logo_fadis.png';
  function medidas(c) {
    var W = innerWidth, H = innerHeight;
    var ancho = Math.min(560, Math.max(220, W * (W < 600 ? 0.86 : 0.46)), H * 1.25), alto = ancho * 150 / 560;
    var pal = Math.round(Math.max(W, 980) * 160 / 1600 * (H < 480 ? 0.75 : 1));
    var via = Math.round(Math.min(H * (H > W * 1.5 ? 0.6 : W < 600 ? 0.66 : 0.72), H - (H < 480 ? 84 : 120)));      /* teléfono parado: todo más al centro */
    via = Math.max(via, Math.round(H * 0.5));
    c.style.setProperty('--tr-ancho', ancho + 'px'); c.style.setProperty('--tr-alto', alto + 'px');
    c.style.setProperty('--tr-via', via + 'px'); c.style.setProperty('--tr-pal', pal + 'px');
    return { ancho: ancho, alto: alto };
  }

  /* vapor: bocanadas que salen de la chimenea, crecen, suben y se desvanecen */
  function vaporero(k) {
    var cont = k.el.querySelector('.tr-vapor'), nubes = [], esc = k.ancho / 560;
    return {
      soltar: function (x, y, fuerza) {
        var n = document.createElement('i'), t = (46 + Math.random() * 34) * esc * (fuerza || 1);
        n.className = 'tr-nube'; n.style.width = n.style.height = t + 'px';
        cont.appendChild(n);
        nubes.push({ el: n, x: x - t / 2 + (Math.random() - 0.5) * 10, y: y - t / 2, vx: -0.4 - Math.random() * 0.9, vy: -0.7 - Math.random() * 0.6, s: 0.45, vida: 0, max: 1600 + Math.random() * 1000 });
      },
      mover: function (dt) {
        nubes = nubes.filter(function (q) {
          q.vida += dt; q.x += q.vx * dt / 16; q.y += q.vy * dt / 16; q.vy *= 0.982; q.s += dt / 700 * (q.s < 1.2 ? 1.6 : 0.6);
          var r = q.vida / q.max, a = Math.max(0, r < 0.12 ? r / 0.12 : 1 - (r - 0.12) / 0.88);
          q.el.style.transform = 'translate(' + q.x.toFixed(1) + 'px,' + q.y.toFixed(1) + 'px) scale(' + q.s.toFixed(2) + ')';
          q.el.style.opacity = a.toFixed(2);
          if (a <= 0) { q.el.remove(); return false; }
          return true;
        });
      },
      vaciar: function () { nubes.forEach(function (q) { q.el.remove(); }); nubes = []; }
    };
  }

  /* ---- salida: pasa el tren, el vapor escribe "Archivo FOCINE" y se va a la otra página ---- */
  function ir(destino) {
    var k = capa(), v = vaporero(k), tren = k.el.querySelector('.tr-tren'), letrero = k.el.querySelector('.tr-letrero'), pai = k.el.querySelector('.tr-paisaje');
    var via = parseFloat(k.el.style.getPropertyValue('--tr-via')), x0 = -k.ancho - 40, x1 = innerWidth + 60, t0 = 0, ultimo = 0, sig = 0;
    ponerInfo(k, true);
    void k.el.offsetWidth; k.el.classList.add('es-visible');
    try { sessionStorage.setItem(CLAVE, JSON.stringify({ t: Date.now(), a: new URL(destino, location.href).pathname })); } catch (er) {}
    function paso(ahora) {
      if (!t0) { t0 = ahora; ultimo = ahora; }
      var dt = Math.min(48, ahora - ultimo); ultimo = ahora;
      var p = Math.min(1, (ahora - t0) / CRUZA), e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      var x = x0 + (x1 - x0) * (0.55 * p + 0.45 * e);
      tren.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (Math.sin(ahora / 60) * 0.8).toFixed(1) + 'px)';
      pai.style.transform = 'translateX(calc(-50% + ' + (40 - p * 80).toFixed(1) + 'px))';      /* el valle se desliza despacio: sensación de viaje */
      var cx = x + CHIMENEA[0] * k.ancho / 560, cy = via - k.alto + CHIMENEA[1] * k.alto / 150;
      if (ahora >= sig && p < 0.97) { v.soltar(cx, cy, 1); if (Math.random() < 0.6) v.soltar(cx - 14, cy + 6, 0.8); sig = ahora + 34; }
      v.mover(dt);
      letrero.style.setProperty('--tr-x', Math.max(0, cx - 40).toFixed(0) + 'px');
      if (p < 1) requestAnimationFrame(paso);
      else {
        letrero.style.setProperty('--tr-x', innerWidth + 'px');
        setTimeout(function () {
          location.href = destino;
          /* si la navegación no ocurre (se canceló o se volvió atrás), la pantalla del tren se quita sola */
          setTimeout(function () { if (document.visibilityState === 'visible') limpiar(); }, 4000);
        }, 220);
      }
    }
    requestAnimationFrame(paso);
  }

  function esDestino(a) {
    if (!a || !a.href || a.target === '_blank' || a.hasAttribute('download')) return false;
    var u;
    try { u = new URL(a.href, location.href); } catch (e) { return false; }
    if (u.origin !== location.origin && location.protocol !== 'file:') return false;
    if (u.pathname === location.pathname && u.hash) return false;
    return /(^|\/)(salas|sala-3d)\.html$/i.test(u.pathname);
  }
  document.addEventListener('click', function (e) {
    if (e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    var a = e.target.closest && e.target.closest('a[href]');
    if (!esDestino(a) || sinMovimiento()) return;
    e.preventDefault();
    if (/(^|\/)sala-3d\.html$/i.test(new URL(a.href, location.href).pathname)) irSala3D(a.href); else ir(a.href);
  });

  /* ---- llegada: el letrero sigue ahí y el vapor se disipa dejando ver la página ---- */
  function abrir() {
    var d = null;
    try { d = JSON.parse(sessionStorage.getItem(CLAVE) || 'null'); sessionStorage.removeItem(CLAVE); } catch (e) {}
    /* la sala 3D ya revisó que se llega en el tren (sala-3d.js pone "tr-espera"): el tren sigue mientras carga */
    if (html.classList.contains('tr-espera')) { esperar(d); return; }          /* con "Menos movimiento" el tren se queda quieto */
    if (!d || typeof d !== 'object' || !d.t || Date.now() - d.t > 8000 || sinMovimiento()) return;
    /* solo la página a la que se iba (al regresar a la portada no se muestra) */
    if (d.a && d.a.split('/').pop() !== location.pathname.split('/').pop()) return;
    var k = capa(), v = vaporero(k), via = parseFloat(k.el.style.getPropertyValue('--tr-via'));
    k.el.querySelector('.tr-tren').style.display = 'none';
    k.el.querySelector('.tr-letrero').style.setProperty('--tr-x', innerWidth + 'px');
    k.el.style.transition = 'none'; k.el.classList.add('es-visible');
    /* una cortina de vapor que se abre */
    for (var i = 0; i < 34; i++) v.soltar(Math.random() * innerWidth, via - 40 - Math.random() * innerHeight * 0.55, 3);
    var t0 = 0, ultimo = 0;
    function paso(ahora) {
      if (!t0) { t0 = ahora; ultimo = ahora; requestAnimationFrame(function () { k.el.style.transition = 'opacity ' + ABRE + 'ms ease'; k.el.classList.remove('es-visible'); }); }
      v.mover(Math.min(48, ahora - ultimo)); ultimo = ahora;
      if (ahora - t0 < ABRE + 300) requestAnimationFrame(paso); else k.el.remove();
    }
    requestAnimationFrame(paso);
    setTimeout(function () { if (k.el.parentNode) k.el.remove(); }, ABRE + 1500);    /* por si el navegador pausa la animación */
  }
  /* ---- SALA 3D: un solo tren de principio a fin ----
     Al pulsar "Explorar sala" el tren empieza a cruzar y la página cambia casi de inmediato;
     en la sala 3D el MISMO tren sigue en el punto exacto donde iba, cruzando una y otra vez
     mientras el museo se descarga, y al final el vapor se abre y deja ver la sala.
     Todo el movimiento (tren, ruedas, humo y valle) es con animaciones de CSS que hace la
     tarjeta de video: no se traba aunque el procesador esté ocupado cargando el 3D. */
  var VUELTA = 3600;
  function trenContinuo(desfase) {
    var k = capa();
    k.el.classList.add('tr-modo-espera');
    var tren = k.el.querySelector('.tr-tren'), pai = k.el.querySelector('.tr-paisaje');
    var h = '<span class="tr-humo" aria-hidden="true">';
    for (var i = 0; i < 7; i++) h += '<i style="animation-delay:' + (-i * 0.27).toFixed(2) + 's"></i>';
    tren.insertAdjacentHTML('beforeend', h + '</span>');
    var c = '<div class="tr-cortina" aria-hidden="true">';
    for (var n = 0; n < 14; n++) c += '<i style="left:' + (n * 7.4 - 4).toFixed(1) + '%;top:' + (18 + (n * 37 % 50)).toFixed(0) + '%;animation-delay:' + ((n % 5) * 0.05).toFixed(2) + 's"></i>';
    k.el.insertAdjacentHTML('beforeend', c + '</div>');
    k.el.querySelector('.tr-letrero').style.setProperty('--tr-x', '100vw');
    var d = Math.max(0, desfase || 0);
    tren.style.animationDelay = (-(d % VUELTA)) + 'ms';
    pai.style.animationDelay = (-(d % 240000)) + 'ms';
    return k;
  }
  /* CONSEJOS mientras carga la sala: del museo y de Mar, la mariposa guía. Van cambiando solos. */
  var CONSEJOS = [
    ['Mar', 'Mar es la mariposa guía del museo. Tócala cuando quieras: te enseña a moverte, te responde preguntas y cambia ajustes por ti.'],
    ['Mar', 'Mar no se abre sola: aparece como una mariposa flotante en la esquina y te espera hasta que la llames.'],
    ['Mar', 'Pregúntale a Mar «¿cuántas me faltan?», «llévame» o «letra más grande», y ella lo resuelve.'],
    ['Mar', 'En computadora también puedes llamar a Mar con la tecla ?'],
    ['Mar', 'Mar te puede dar un recorrido de unos 3 minutos para aprender a moverte, seguir las huellas y abrir las fotografías.'],
    ['Consejo', 'Sigue las huellas del piso y la mariposa: te llevan, en orden, a la siguiente historia de la sala.'],
    ['Consejo', 'Acércate a una foto, video o maqueta y pulsa «Ver obra» para leer su historia completa.'],
    ['Consejo', 'Las maquetas se pueden girar, acercar y ver de noche. Cada personaje tiene su ficha.'],
    ['Consejo', 'La barra de arriba muestra tu avance: cada carta, foto, video y personaje que visitas queda marcado.'],
    ['Consejo', 'Abre el minimapa para ver dónde estás y cuánto te falta de cada sección.'],
    ['Consejo', 'Al terminar la sala se abre la puerta y aparecen los créditos con las personas que compartieron su memoria.'],
    ['Accesibilidad', 'En el menú de accesibilidad puedes agrandar la letra, subir el contraste, escuchar los textos y reducir el movimiento.'],
    ['Consejo', 'Usa audífonos: cada sala tiene su ambiente sonoro y algunas obras traen testimonio en audio.'],
    ['Museo', 'Todo lo que verás viene de archivos familiares y testimonios de las personas del Valle de Teotihuacán.'],
    ['Museo', 'Puedes salir y volver cuando quieras: el museo recuerda lo que ya visitaste en este dispositivo.']
  ];
  /* soloConsejo: en el viaje de la portada a Salas no hay barra de carga, solo el consejo */
  function ponerInfo(k, soloConsejo) {
    k.el.insertAdjacentHTML('beforeend', '<span class="tr-espera-info">' + (soloConsejo ? '' : '<span class="tr-espera-sala"></span><span class="tr-espera-barra"><i></i></span><span class="tr-espera-pct">Preparando la sala…</span>') +
      '<span class="tr-consejo" role="status" aria-live="polite"><span class="tr-consejo-eti"></span><span class="tr-consejo-txt"></span></span></span>');
    var caja = k.el.querySelector('.tr-consejo'), eti = caja.querySelector('.tr-consejo-eti'), txt = caja.querySelector('.tr-consejo-txt');
    var i = Math.floor(Math.random() * CONSEJOS.length);
    function poner() { var c = CONSEJOS[i % CONSEJOS.length]; eti.textContent = c[0]; txt.textContent = c[1]; }
    poner();
    var iv = setInterval(function () {
      if (!caja.isConnected) { clearInterval(iv); return; }
      caja.classList.add('es-fuera');
      setTimeout(function () { i++; poner(); caja.classList.remove('es-fuera'); }, 460);
    }, 5200);
  }
  /* al pulsar "Explorar sala": aparece de inmediato la MISMA pantalla que usa la sala 3D mientras carga
     (mismo tren, mismo letrero, misma barra) y se cambia de página al instante. Esta capa se queda
     puesta mientras el navegador trae la sala, así nunca se vuelve a asomar la página de salas. */
  function irSala3D(destino) {
    var k = trenContinuo(0), ahora = Date.now();
    ponerInfo(k);
    try {   /* el nombre de la sala, como lo mostrará la sala 3D */
      var id = +((destino.match(/[?&]sala=(\d+)/) || [])[1] || 1), datos = (typeof museoData !== 'undefined' && museoData) || window.museoData;
      var s = datos && (datos.salas || []).filter(function (x) { return x.id === id; })[0];
      if (s) k.el.querySelector('.tr-espera-sala').textContent = 'Sala ' + (id < 10 ? '0' : '') + id + ' · ' + String(s.nombre).replace(/\s+/g, ' ').trim().replace(/\.$/, '');
    } catch (er) {}
    k.el.classList.add('tr-continua');
    k.el.style.transition = 'opacity 160ms ease';
    void k.el.offsetWidth; k.el.classList.add('es-visible');
    try { sessionStorage.setItem(CLAVE, JSON.stringify({ t: ahora, inicio: ahora, a: new URL(destino, location.href).pathname })); } catch (er) {}
    setTimeout(function () {
      location.href = destino;
      /* solo si la navegación se cancela, la capa se quita sola */
      setTimeout(function () { if (document.visibilityState === 'visible' && location.href.indexOf('sala-3d') < 0) limpiar(); }, 8000);
    }, 180);
  }
  function esperar(d) {
    var inicio = (d && d.inicio) || Date.now(), llegada = Date.now();
    var k = trenContinuo(llegada - inicio);
    k.el.classList.add('tr-continua');
    if (sinMovimiento()) k.el.classList.add('tr-quieto');
    k.el.style.transition = 'none'; k.el.classList.add('es-visible');
    ponerInfo(k);
    var nomSala = k.el.querySelector('.tr-espera-sala'), barra = k.el.querySelector('.tr-espera-barra'), pctEl = k.el.querySelector('.tr-espera-pct');
    var vistaCarga = false, cerrado = false;
    function leer() {
      var n = document.getElementById('carga-num'), ti = document.getElementById('carga-titulo'), p = document.getElementById('carga-pct');
      var nom = [(n && n.textContent) || '', (ti && ti.textContent) || ''].filter(Boolean).join(' · ');
      if (nom && nomSala.textContent !== nom) nomSala.textContent = nom;
      var pc = p ? parseInt(p.textContent, 10) : NaN;
      if (!isNaN(pc)) { barra.style.setProperty('--tr-p', Math.max(0.03, pc / 100).toFixed(3)); pctEl.textContent = (pc >= 100 ? 'Listo · ' : 'Preparando la sala… ') + pc + '%'; }
    }
    function cerrar() {
      if (cerrado) return; cerrado = true;
      clearInterval(reloj); leer();
      k.el.classList.add('tr-abre');                              /* el vapor se abre y la capa se desvanece */
      html.classList.add('tr-sin-carga');                       /* la carga vieja de la sala no se asoma nunca */
      html.classList.remove('tr-espera');
      setTimeout(function () { if (k.el.parentNode) k.el.remove(); }, ABRE + 900);
    }
    var reloj = setInterval(function () {
      var c = document.getElementById('carga'), ya = Date.now();
      if (c) vistaCarga = true;
      leer();
      if (ya - inicio < 2200 || ya - llegada < 900) return;      /* que se alcance a ver pasar el tren */
      if (ya - llegada > 62000 || (vistaCarga && (!c || c.classList.contains('is-lista')))) cerrar();
    }, 250);
  }

  if (document.body || html.classList.contains('tr-espera')) abrir(); else document.addEventListener('DOMContentLoaded', abrir);

  /* al volver con "atrás", el navegador puede mostrar la página tal como se dejó: se quita la capa */
  function limpiar() { Array.prototype.forEach.call(document.querySelectorAll('.tr-capa'), function (c) { if (c.parentNode) c.parentNode.removeChild(c); }); }
  window.addEventListener('pageshow', function (e) { if (e.persisted) limpiar(); });
  /* (ya no se quita la capa al salir de la página: si se quitaba, la página anterior se asomaba
     un instante antes de que llegara la sala 3D. Al volver con "atrás" la quita "pageshow".) */

  window.FocineTransicion = { activa: function () { return !sinMovimiento(); }, ir: ir };

  /* INDEX: sin los números de cada sala ("63 fotografías · 10 personajes · 9 videos").
     Se quitan solos las etiquetas que solo traen esas cuentas; lo demás de la tarjeta
     (nombre, descripción, "Abierta", "En preparación") se queda igual. */
  (function sinCifrasEnIndex() {
    var ruta = location.pathname.split('/').pop().toLowerCase();
    if (ruta && ruta !== 'index.html' && ruta !== 'index.htm') return;
    var CUENTA = /^\s*\d+\s+(fotograf[ií]as?|personajes?|videos?|registros?\s+sonoros?|audios?|semblanzas?|obras?)(\s*[·,•|]\s*\d+\s+(fotograf[ií]as?|personajes?|videos?|registros?\s+sonoros?|audios?|semblanzas?|obras?))*\s*$/i;
    function limpiar() {
      Array.prototype.forEach.call(document.querySelectorAll('.sala-meta, .sala-card span, .sala-card p, .sala-card small, [class*="sala"] > span, [class*="sala"] > p'), function (e) {
        if (e.__sinCifra || e.closest('.tr-capa')) return;
        var t = e.textContent || '';
        if (t.length < 140 && CUENTA.test(t)) { e.__sinCifra = true; e.style.display = 'none'; e.setAttribute('aria-hidden', 'true'); }
      });
    }
    function empezar() {
      limpiar();
      if (window.MutationObserver) {                           /* las tarjetas se arman con JavaScript: se revisa al aparecer */
        /* dic. 2026: agrupado (una revisión cada 200 ms a lo más). Antes revisaba TODAS las tarjetas en cada cambio de
           la página, y al bajar el contador de metraje cambia su texto en cada cuadro: el scroll se trababa al inicio. */
        var t = 0, mo = new MutationObserver(function () { if (!t) t = setTimeout(function () { t = 0; limpiar(); }, 200); });
        mo.observe(document.body, { childList: true, subtree: true });
        setTimeout(function () { mo.disconnect(); }, 15000);
      }
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', empezar); else empezar();
  })();
})();