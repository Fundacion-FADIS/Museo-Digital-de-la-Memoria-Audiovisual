/* ============================================================
   RENDIMIENTO Y RESGUARDO DE IMÁGENES (todas las páginas)
   1. Esqueletos de carga: mientras una imagen se descarga, su lugar muestra un brillo suave
      (en lugar de un hueco), y la foto aparece con un leve fundido al llegar.
   2. Carga diferida: las imágenes que se agregan después y quedan fuera de la pantalla
      se descargan solo cuando la persona se acerca a ellas (loading="lazy").
   3. Resguardo: las fotografías y videos del archivo se comparten con permiso de las familias;
      por eso no se ofrecen «Guardar imagen como…», arrastrar ni descargar el video.
      (Es una barrera de cortesía: no impide del todo copiar, pero evita la descarga casual.
       La protección real es la marca de agua y publicar imágenes en resolución web.)
   ============================================================ */
(function () {
  'use strict';
  if (window.__focineRendimiento) return; window.__focineRendimiento = true;
  var html = document.documentElement;

  var css = document.createElement('style');
  css.textContent =
    /* 1. esqueleto: brillo que corre de izquierda a derecha con los colores del tema */
    'img.esq-cargando{background:linear-gradient(100deg,color-mix(in srgb,var(--accent-0,#a9762f) 8%,transparent) 30%,color-mix(in srgb,var(--accent-0,#a9762f) 20%,transparent) 50%,color-mix(in srgb,var(--accent-0,#a9762f) 8%,transparent) 70%) 0 0/300% 100%;animation:esq-brillo 1.4s ease-in-out infinite;color:transparent}' +
    'img.esq-listo{animation:esq-aparece .45s ease-out both}' +
    '@keyframes esq-brillo{0%{background-position:100% 0}100%{background-position:0 0}}' +
    '@keyframes esq-aparece{from{opacity:0}to{opacity:1}}' +
    'html.a11y-sin-animaciones img.esq-cargando,html[data-animaciones="ninguna"] img.esq-cargando{animation:none}' +
    'html.a11y-sin-animaciones img.esq-listo,html[data-animaciones="ninguna"] img.esq-listo{animation:none}' +
    '@media (prefers-reduced-motion:reduce){img.esq-cargando,img.esq-listo{animation:none}}' +
    /* 3. resguardo: sin menú de «guardar» al mantener presionado en el celular, sin arrastrar */
    'main img,.sala-card img,.vr img,.mm-modal img,.mm-ficha img,figure img{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none}';
  (document.head || html).appendChild(css);

  /* ---------- 1 y 2: esqueletos y carga diferida ---------- */
  function fueraDePantalla(img) {
    try { var r = img.getBoundingClientRect(); return r.top > innerHeight * 1.5 || r.bottom < -innerHeight * 0.5; } catch (e) { return false; }
  }
  function vigilar(img) {
    if (!img || img.__esq || img.closest('[data-sin-esqueleto]')) return;
    img.__esq = true;
    if (!img.hasAttribute('decoding')) img.decoding = 'async';
    if (!img.hasAttribute('loading') && !img.complete && fueraDePantalla(img)) img.loading = 'lazy';
    if (img.complete && img.naturalWidth) return;                       /* ya estaba lista */
    img.classList.add('esq-cargando');
    function fin() { img.classList.remove('esq-cargando'); if (img.naturalWidth) { img.classList.add('esq-listo'); setTimeout(function () { img.classList.remove('esq-listo'); }, 600); } }
    img.addEventListener('load', fin, { once: true });
    img.addEventListener('error', fin, { once: true });
  }
  function revisar(raiz) {
    if (!raiz || raiz.nodeType !== 1) return;
    if (raiz.tagName === 'IMG') vigilar(raiz);
    else if (raiz.querySelectorAll) raiz.querySelectorAll('img').forEach(vigilar);
    if (raiz.tagName === 'VIDEO') resguardarVideo(raiz);
    else if (raiz.querySelectorAll) raiz.querySelectorAll('video').forEach(resguardarVideo);
  }
  function resguardarVideo(v) {
    if (v.__resg) return; v.__resg = true;
    v.setAttribute('controlsList', 'nodownload'); v.setAttribute('disablePictureInPicture', '');
  }
  function arrancar() {
    revisar(document.body);
    try {
      new MutationObserver(function (ms) {
        for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) revisar(ms[i].addedNodes[j]);
      }).observe(document.body, { childList: true, subtree: true });
    } catch (e) {}
  }
  if (document.body) arrancar(); else document.addEventListener('DOMContentLoaded', arrancar);

  /* ---------- 3: sin «Guardar imagen como…» ni arrastrar fotos y videos del archivo ---------- */
  function esArchivo(t) { return t && t.closest && t.closest('img, video, canvas, picture, .vr-foto, .sala-cover') && !t.closest('[data-permitir-guardar], input, textarea, [contenteditable]'); }
  document.addEventListener('contextmenu', function (e) { if (esArchivo(e.target)) e.preventDefault(); });
  document.addEventListener('dragstart', function (e) { if (esArchivo(e.target)) e.preventDefault(); });
})();
