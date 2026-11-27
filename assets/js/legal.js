/* ============================================================
   PÁGINAS LEGALES — menú de accesibilidad, modo Antiguo/Digital
   y menú de navegación.
   Estas páginas NO cargan app.js. El menú de accesibilidad lo lleva
   accesibilidad.js (el mismo archivo que usa todo el sitio); aquí solo
   quedan el modo Antiguo/Digital y el menú de navegación.
   ============================================================ */
(function () {
  'use strict';
  var html = document.documentElement;
  var MODE_KEY = 'focine-mode';
  function $(id) { return document.getElementById(id); }

  /* MENÚ DE ACCESIBILIDAD: toda su lógica vive en assets/js/accesibilidad.js (un solo
     archivo para inicio, salas, páginas legales y sala 3D). Aquí solo se hacen dos cosas:
     1) pintar de inmediato lo que el visitante ya tenía activado, para que no parpadee;
     2) cargar ese archivo, sin tocar el HTML. */
  (function () {
    var h = document.documentElement;
    try {
      var p = JSON.parse(localStorage.getItem('focine-a11y-pintado'));
      if (p) {
        (p.c || []).forEach(function (c) { h.classList.add(c); });
        if (p.f && p.f.indexOf('url(') < 0) h.style.filter = p.f;
        if (p.a) h.setAttribute('data-animaciones', p.a);
      }
    } catch (e) { }
    if (window.FocineA11y || document.querySelector('script[data-focine-a11y]')) return;
    var s = document.createElement('script');
    s.src = 'assets/js/accesibilidad.js';
    s.setAttribute('data-focine-a11y', '');
    /* Si el archivo no carga: lo que el visitante ya tenía activado sigue aplicado, se reintenta
       una vez y, si tampoco llega, el botón avisa en lugar de quedarse sin responder. */
    s.onerror = function () {
      if (window.console) console.warn('No se pudo cargar assets/js/accesibilidad.js');
      if (!window.__focineA11yReintento) {
        window.__focineA11yReintento = true;
        setTimeout(function () {
          var r = document.createElement('script');
          r.src = 'assets/js/accesibilidad.js?r=' + Date.now();
          r.setAttribute('data-focine-a11y', '');
          r.onerror = s.onerror;
          document.head.appendChild(r);
        }, 1500);
        return;
      }
      document.addEventListener('click', function (e) {
        var b = e.target && e.target.closest && e.target.closest('.a11y-launcher');
        if (!b || window.FocineA11y) return;
        var a = document.getElementById('a11yFalla');
        if (!a) {
          a = document.createElement('div');
          a.id = 'a11yFalla'; a.setAttribute('role', 'alert');
          a.style.cssText = 'position:fixed;left:16px;right:16px;bottom:92px;z-index:99999;max-width:420px;margin:0 auto;padding:12px 16px;border-radius:12px;background:#1f1810;color:#fff8ea;font:500 14px/1.45 system-ui,sans-serif;box-shadow:0 10px 28px -8px rgba(0,0,0,.6)';
          document.body.appendChild(a);
        }
        a.textContent = 'El menú de accesibilidad no pudo cargarse. Revisa tu conexión y recarga la página.';
        a.hidden = false;
        clearTimeout(a.__t); a.__t = setTimeout(function () { a.hidden = true; }, 6000);
      });
    };
    document.head.appendChild(s);
  })();

  /* ---------- 1. MODO ANTIGUO / DIGITAL ---------- */
  var modeBtn = $('modeSwitch');
  function ponerModo(m, guardar) {
    m = m === 'digital' ? 'digital' : 'antiguo';
    html.setAttribute('data-mode', m);
    if (modeBtn) modeBtn.setAttribute('aria-pressed', m === 'digital' ? 'true' : 'false');
    if (guardar) { try { localStorage.setItem(MODE_KEY, m); } catch (e) { } }
  }
  var modoGuardado = null;
  try { modoGuardado = localStorage.getItem(MODE_KEY); } catch (e) { }
  ponerModo(modoGuardado || html.getAttribute('data-mode'), false);
  if (modeBtn) modeBtn.addEventListener('click', function () {
    ponerModo(html.getAttribute('data-mode') === 'digital' ? 'antiguo' : 'digital', true);
  });

  /* ---------- 2. MENÚ DE NAVEGACIÓN (teléfono) ---------- */
  var navToggle = $('navToggle'), nav = $('mainNav');
  if (navToggle && nav) {
    navToggle.addEventListener('click', function () {
      var abierto = nav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', abierto ? 'true' : 'false');
    });
    nav.addEventListener('click', function (e) {
      if (e.target.closest('a')) { nav.classList.remove('open'); navToggle.setAttribute('aria-expanded', 'false'); }
    });
  }

  /* ---------- 3. ACCESIBILIDAD: la lleva accesibilidad.js (se carga arriba) ---------- */


  /* ---------- 4. DATOS DE LA FUNDACIÓN Y HERRAMIENTAS EN USO ----------
     · Los datos (nombre legal, domicilio, correo…) se escriben UNA sola vez en
       assets/js/datos-legales.js y aquí se pasan a todas las páginas legales.
       Mientras un dato esté vacío se ve resaltado en amarillo.
     · Lo que habla de Google Analytics o del Pixel de Meta solo se muestra si esa
       herramienta está configurada en assets/js/cookies.js (GA_ID / PIXEL_ID). */
  function completarDatos() {
    var d = window.FOCINE_LEGAL || {};
    Array.prototype.forEach.call(document.querySelectorAll('[data-legal]'), function (el) {
      var v = String(d[el.getAttribute('data-legal')] || '').trim();
      if (!v) return;
      el.classList.remove('legal-pendiente');
      if (el.getAttribute('data-legal') === 'correo' && v.indexOf('@') > 0) {
        el.textContent = '';
        var a = document.createElement('a'); a.href = 'mailto:' + v; a.textContent = v; el.appendChild(a);
      } else el.textContent = v;
    });
  }
  function aplicarHerramientas() {
    var c = (window.FocineCookies && window.FocineCookies.config) ? window.FocineCookies.config() : { medicion: false, difusion: false };
    var alguna = !!(c.medicion || c.difusion);
    Array.prototype.forEach.call(document.querySelectorAll('[data-herramienta]'), function (el) {
      var h = el.getAttribute('data-herramienta');
      el.hidden = !(h === 'ga' ? c.medicion : h === 'pixel' ? c.difusion : alguna);
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sin-herramientas]'), function (el) { el.hidden = alguna; });
    /* Si solo hay una herramienta, que el texto no quede con espacios o comas sueltas */
    var n = 0;
    Array.prototype.forEach.call(document.querySelectorAll('.legal-sec'), function (sec) {
      if (sec.hidden) return;
      n++;
      var num = sec.querySelector('.legal-num'); if (num) num.textContent = n;
    });
  }
  function iniciarLegal() { completarDatos(); aplicarHerramientas(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciarLegal);
  else iniciarLegal();

  /* Si se cambia algo en otra pestaña del sitio, se refleja aquí */
  window.addEventListener('storage', function (e) {
    if (e.key === MODE_KEY) ponerModo(e.newValue, false);
  });
})();
