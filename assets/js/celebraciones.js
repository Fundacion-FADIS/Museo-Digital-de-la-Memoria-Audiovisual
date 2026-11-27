/* ==========================================================================
   celebraciones.js — Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán
   Adornos de las CELEBRACIONES QUE NOS UNEN en las páginas que no tienen
   su propio sistema de temporadas (avisos legales, créditos, accesibilidad, 404).
   La portada, Salas y la sala 3D ya traen sus adornos con estas mismas fechas.

   · En el día de cada celebración: papel picado con sus colores, un boleto
     con su nombre y unas cuantas partículas (pétalos, confeti o chispas).
   · En temporada (Día de Muertos, fiestas patrias y fiestas decembrinas)
     se ven los adornos de la temporada.
   · Se prueban con ?fiesta=CLAVE (guadalupe, navidad, cine…) o con
     ?temporada=muertos | patrias | posadas ;  ?temporada=ninguna los quita.
   · Respeta "Quitar adornos", contraste alto y el nivel de animaciones.
   ========================================================================== */
(function () {
  'use strict';
  var html = document.documentElement;

  /* las mismas 12 fechas de la portada (index.html · «Celebraciones que nos unen») */
  var CELEBRACIONES = [
    { k: 'anionuevo', n: 'Año Nuevo', m: 1, d: 1, l: 'Todo México', part: 'chispas', col: ['#d4a72c', '#b8325a', '#3b4f8a'], fin: 'Feliz año desde el valle' },
    { k: 'reyes', n: 'Día de Reyes', m: 1, d: 6, l: 'Todo México', part: 'chispas', col: ['#d4a72c', '#6a3d8f', '#b8325a'], fin: 'Que los Reyes sigan llegando' },
    { k: 'mujer', n: 'Día Internacional de la Mujer', m: 3, d: 8, l: 'Celebración internacional', part: 'petalos', col: ['#7b3f8f', '#c0436e', '#d4a72c'], fin: 'Que su memoria siga viva' },
    { k: 'agricultura', n: 'Día de la Agricultura Nacional', m: 7, d: 2, l: 'Todo México', part: 'semillas', col: ['#5d8a45', '#a0522d', '#e9b949'], fin: 'Que la tierra siga dando' },
    { k: 'cine', n: 'Día del Cine Mexicano', m: 8, d: 15, l: 'Todo México', part: 'confeti', col: ['#c9932f', '#8a2b2b', '#2f2f3a'], fin: 'Que siga la función' },
    { k: 'independencia', n: 'Día de la Independencia', m: 9, d: 15, m2: 9, d2: 16, l: 'Todo México', base: 'patrias' },
    { k: 'gestor', n: 'Día del Gestor Cultural', m: 10, d: 22, l: 'Todo México', part: 'confeti', col: ['#c0436e', '#2f9c95', '#e9b949'], fin: 'Que la cultura siga en movimiento' },
    { k: 'muertos', n: 'Día de Muertos', m: 11, d: 1, m2: 11, d2: 2, l: 'Todo México', base: 'muertos' },
    { k: 'patrimonio', n: 'Día Internacional del Patrimonio Mundial', m: 11, d: 16, l: 'Celebración internacional', part: 'chispas', col: ['#b8732f', '#3e8fb0', '#e9b949'], fin: 'Que el patrimonio siga en pie' },
    { k: 'revolucion', n: 'Día de la Revolución Mexicana', m: 11, d: 20, l: 'Todo México', part: 'confeti', col: ['#1f7a3f', '#b8325a', '#d4a72c'], fin: 'Tierra y memoria para todos' },
    { k: 'guadalupe', n: 'Día de la Virgen de Guadalupe', m: 12, d: 12, l: 'Todo México', part: 'petalos', col: ['#2f6f5e', '#c0436e', '#d4a72c'], fin: 'Que lleguen las mañanitas' },
    { k: 'navidad', n: 'Navidad', m: 12, d: 25, l: 'Todo México', base: 'posadas' }
  ];
  /* las temporadas: varios días seguidos */
  var TEMPORADAS = {
    muertos: { n: 'Día de Muertos', l: 'Del 28 de octubre al 2 de noviembre', part: 'petalos', col: ['#e8741a', '#7b2d8f', '#c0436e'], fin: 'Y la memoria nunca muere' },
    patrias: { n: 'Fiestas patrias', l: 'Septiembre', part: 'confeti', col: ['#1f7a3f', '#f3efe4', '#b8322a'], fin: '¡Viva México!' },
    posadas: { n: 'Fiestas decembrinas', l: 'Del 12 de diciembre al 6 de enero', part: 'chispas', col: ['#c0392b', '#2f8a4f', '#e9b949'], fin: 'Felices fiestas desde el valle' }
  };

  function sinAcentos(s) { return String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ''); }
  var busca = location.search;
  var qt = (busca.match(/[?&]temporada=([a-z]+)/) || [])[1] || '';
  var qf = ((busca.match(/[?&]fiesta=([a-z0-9-]+)/i) || [])[1] || '').toLowerCase();
  if (qt === 'ninguna') return;

  var hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  function cae(c) {
    var y = hoy.getFullYear(), a = new Date(y, c.m - 1, c.d), b = new Date(y, (c.m2 || c.m) - 1, c.d2 || c.d);
    return a <= hoy && hoy <= b;
  }

  /* 1. ¿hay celebración hoy? (o la que se pidió en el link) */
  var cel = null;
  if (!qt || qt === 'fiesta') {
    if (qf && qf !== 'hoy') CELEBRACIONES.forEach(function (c) { if (!cel && (c.k === qf || sinAcentos(c.n).indexOf(sinAcentos(qf)) > -1)) cel = c; });
    if (!cel) CELEBRACIONES.forEach(function (c) { if (!cel && cae(c)) cel = c; });
    if (!cel && (qf === 'hoy' || qt === 'fiesta')) cel = CELEBRACIONES[0];
  }
  /* 2. si no, ¿es temporada? */
  var tempo = '';
  if (cel && cel.base) tempo = cel.base;
  else if (!cel) {
    if (qt && TEMPORADAS[qt]) tempo = qt;
    else if (!qt) {
      var m = hoy.getMonth() + 1, d = hoy.getDate();
      if ((m === 10 && d >= 28) || (m === 11 && d <= 2)) tempo = 'muertos';
      else if ((m === 12 && d >= 12) || (m === 1 && d <= 6)) tempo = 'posadas';
      else if (m === 9) tempo = 'patrias';
    }
  }
  if (!cel && !tempo) return;
  var T = TEMPORADAS[tempo] || {};
  var info = {
    nombre: cel ? cel.n : T.n, lugar: cel ? cel.l : T.l, fin: (cel && cel.fin) || T.fin,
    part: (cel && cel.part) || T.part, col: (cel && cel.col) || T.col || ['#c9932f', '#c0436e', '#3f8a57']
  };

  function sinAdornos() { return html.classList.contains('a11y-sin-adornos') || html.classList.contains('a11y-contraste-alto'); }
  function quieto() {
    var a = '';
    try { a = localStorage.getItem('focine-animaciones') || ''; } catch (e) { }
    return a === 'nada' || a === 'pocas' || html.classList.contains('a11y-anim-nada') || html.classList.contains('a11y-anim-pocas') ||
      (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches && a !== 'max');
  }

  /* estilos (una sola vez) */
  var css =
    '.cel-picado{position:fixed;left:0;right:0;top:var(--cel-top,0px);z-index:40;height:46px;pointer-events:none;display:flex;justify-content:center;gap:6px;padding:0 10px;overflow:hidden}' +
    '.cel-picado::before{content:"";position:absolute;left:0;right:0;top:3px;height:1.5px;background:rgba(60,40,20,.45)}' +
    '.cel-picado i{position:relative;flex:0 0 auto;width:34px;height:40px;margin-top:3px;background:var(--c);opacity:.92;transform-origin:50% 0;' +
      'clip-path:polygon(0 0,100% 0,100% 82%,90% 100%,80% 82%,70% 100%,60% 82%,50% 100%,40% 82%,30% 100%,20% 82%,10% 100%,0 82%);animation:celOndea 3.2s ease-in-out infinite;animation-delay:var(--r)}' +
    '.cel-picado i::after{content:"";position:absolute;left:50%;top:62%;width:9px;height:9px;margin:-4.5px 0 0 -4.5px;transform:rotate(45deg);background:rgba(255,250,235,.8)}' +
    '@keyframes celOndea{0%,100%{transform:rotate(-2.5deg)}50%{transform:rotate(2.5deg)}}' +
    '.cel-boleto{position:fixed;left:16px;bottom:16px;z-index:60;display:flex;align-items:center;gap:12px;max-width:min(360px,calc(100vw - 96px));padding:10px 12px 10px 14px;' +
      'border-radius:12px;background:#f6ecd2;color:#2c2013;border:1px solid var(--cel-a);box-shadow:0 14px 30px -14px rgba(40,25,10,.6);font:500 13px/1.35 Inter,system-ui,sans-serif;' +
      'animation:celEntra .5s ease both}' +
    '.cel-boleto b{display:block;font:600 15px/1.2 Fraunces,Georgia,serif}' +
    '.cel-boleto small{display:block;color:#6b5539;font-size:11.5px}' +
    '.cel-boleto__sello{flex:0 0 auto;width:36px;height:36px;border-radius:50%;background:conic-gradient(var(--cel-a) 0 33%,var(--cel-b) 0 66%,var(--cel-c) 0);box-shadow:inset 0 0 0 4px #f6ecd2}' +
    '.cel-boleto button{flex:0 0 auto;margin-left:auto;width:28px;height:28px;border-radius:50%;border:1px solid rgba(60,40,20,.3);background:transparent;color:inherit;font-size:16px;line-height:1;cursor:pointer}' +
    '.cel-boleto button:focus-visible{outline:2px solid var(--cel-a);outline-offset:2px}' +
    'html[data-mode="digital"] .cel-boleto{background:#0d1526;color:#e9f1f8}html[data-mode="digital"] .cel-boleto small{color:#9fb3c8}html[data-mode="digital"] .cel-boleto__sello{box-shadow:inset 0 0 0 4px #0d1526}' +
    '@keyframes celEntra{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}' +
    '.cel-part{position:fixed;inset:0;z-index:39;pointer-events:none;overflow:hidden}' +
    '.cel-part i{position:absolute;left:var(--x);top:-20px;width:9px;height:9px;background:var(--c);opacity:.75;animation:celCae var(--d) linear infinite;animation-delay:var(--r)}' +
    '.cel-part--petalos i{border-radius:60% 0 60% 0}.cel-part--confeti i{width:7px;height:11px;border-radius:1px}.cel-part--semillas i{width:6px;height:8px;border-radius:50%}' +
    '.cel-part--chispas i{width:5px;height:5px;border-radius:50%;top:auto;bottom:-10px;box-shadow:0 0 8px var(--c);animation-name:celSube}' +
    '@keyframes celCae{to{transform:translate(var(--v),110vh) rotate(540deg)}}@keyframes celSube{to{transform:translate(var(--v),-110vh);opacity:0}}' +
    '@media (max-width:640px){.cel-picado i{width:26px;height:32px}.cel-boleto{left:10px;bottom:10px}}' +
    '@media print{.cel-picado,.cel-boleto,.cel-part{display:none!important}}' +
    'html.a11y-sin-adornos .cel-picado,html.a11y-sin-adornos .cel-part,html.a11y-contraste-alto .cel-picado,html.a11y-contraste-alto .cel-part{display:none!important}';

  function iniciar() {
    if (document.getElementById('cel-css')) return;
    var st = document.createElement('style'); st.id = 'cel-css'; st.textContent = css; document.head.appendChild(st);
    html.style.setProperty('--cel-a', info.col[0]); html.style.setProperty('--cel-b', info.col[1]); html.style.setProperty('--cel-c', info.col[2]);
    html.classList.add('cel-activa', 'cel-' + (cel ? cel.k : tempo));

    /* papel picado debajo del encabezado */
    if (!sinAdornos()) {
      var cab = document.querySelector('.site-header');
      if (cab) html.style.setProperty('--cel-top', Math.round(cab.getBoundingClientRect().height) + 'px');
      var pic = document.createElement('div'); pic.className = 'cel-picado'; pic.setAttribute('aria-hidden', 'true');
      var n = Math.ceil(innerWidth / 40), h = '';
      for (var i = 0; i < n; i++) h += '<i style="--c:' + info.col[i % 3] + ';--r:' + (-(i * 0.37 % 3)).toFixed(2) + 's"></i>';
      pic.innerHTML = h; document.body.appendChild(pic);
      if (quieto()) Array.prototype.forEach.call(pic.children, function (x) { x.style.animation = 'none'; });
    }

    /* partículas: pocas y solo con animaciones completas */
    if (info.part && !quieto() && !sinAdornos()) {
      var pa = document.createElement('div'); pa.className = 'cel-part cel-part--' + info.part; pa.setAttribute('aria-hidden', 'true');
      var hp = '', cuantas = innerWidth < 640 ? 7 : 14;
      for (var k = 0; k < cuantas; k++) hp += '<i style="--x:' + (Math.random() * 100).toFixed(1) + 'vw;--d:' + (11 + Math.random() * 10).toFixed(1) + 's;--r:' + (-Math.random() * 20).toFixed(1) +
        's;--v:' + ((Math.random() - 0.5) * 24).toFixed(0) + 'vw;--c:' + info.col[k % 3] + '"></i>';
      pa.innerHTML = hp; document.body.appendChild(pa);
    }

    /* boleto con el nombre de la celebración (se cierra y no vuelve a salir ese día) */
    var clave = 'focine-celebracion-' + hoy.getFullYear() + '-' + (hoy.getMonth() + 1) + '-' + hoy.getDate();
    var cerrado = false; try { cerrado = localStorage.getItem(clave) === '1'; } catch (e) { }
    if (!cerrado || qf || qt) {
      var bo = document.createElement('div'); bo.className = 'cel-boleto'; bo.setAttribute('role', 'status');
      bo.innerHTML = '<span class="cel-boleto__sello" aria-hidden="true"></span><span><small>' + (cel ? 'Hoy celebramos' : 'Temporada en el valle') + '</small><b></b><small class="cel-boleto__fin"></small></span>' +
        '<button type="button" aria-label="Cerrar el aviso de la celebración">×</button>';
      bo.querySelector('b').textContent = info.nombre;
      bo.querySelector('.cel-boleto__fin').textContent = info.fin || info.lugar || '';
      bo.querySelector('button').addEventListener('click', function () {
        try { localStorage.setItem(clave, '1'); } catch (e) { }
        bo.remove();
      });
      document.body.appendChild(bo);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  window.FocineCelebracion = { nombre: info.nombre, clave: cel ? cel.k : tempo };
})();
