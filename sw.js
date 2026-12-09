/* ============================================================
   sw.js — Archivo FOCINE sin internet
   Ponlo en la MISMA carpeta que sala-3d.html (no dentro de assets/js).

   Qué hace:
   • La primera vez que alguien visita la sala con internet, se guarda
     en su teléfono o computadora lo que se descargó: la página, los
     scripts, el modelo 3D (Museo.glb), las fotos y las letras.
   • Las siguientes veces, si no hay señal, la sala abre con lo guardado.
   • Si hay internet, siempre se pide primero lo más nuevo de la página
     y de los scripts (así se ven tus cambios de data.js), y las fotos y
     el modelo se revisan en segundo plano.
   • Los videos y audios NO se guardan (pesan mucho); YouTube tampoco.

   Si algún día quieres borrar todo lo guardado en los visitantes,
   cambia el número de VERSION (por ejemplo a 'focine-2').
   ============================================================ */
var VERSION = 'focine-263';  // focine-263: portada y salas más fluidas en teléfonos de gama media y baja (scroll sin recalcular la página, capas de color que cambian al detenerse, ciclos que descansan)
// focine-262: colores sin parpadeo al cambiar ajustes; música de fiesta al volumen de siempre y armada por tandas (sin tirones); las pausas de ventana ya no cuentan como tirones
// focine-261: la música de fiesta del radio suena a la fiesta (son, ranchera, polka, villancico, llorona, danzón…) con los mismos instrumentos
var ESPERA_RED = 4000;   // milisegundos que se espera a la red antes de usar lo guardado

/* Servidores de afuera que sí se guardan (librerías y letras) */
var DE_AFUERA = ['aframe.io', 'cdn.jsdelivr.net', 'unpkg.com', 'cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com', 'code.jquery.com'];

self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
    e.waitUntil(caches.keys().then(function (ks) {
        return Promise.all(ks.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); }));
});

function esPesado(url) { return /\.(mp4|webm|mov|m4v|ogv|mp3|wav|ogg|m4a)(\?|$)/i.test(url.pathname); }
function sePuedeGuardar(url) {
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return false;
    if (esPesado(url)) return false;
    if (url.origin === self.location.origin) return true;
    return DE_AFUERA.some(function (d) { return url.hostname === d || url.hostname.slice(-d.length - 1) === '.' + d; });
}
function esCodigo(req, url) {
    return req.mode === 'navigate' || /\.(html?|js|mjs|css|json)(\?|$)/i.test(url.pathname) || url.pathname.slice(-1) === '/';
}
function guardar(req, res) {
    if (!res || !(res.ok || res.type === 'opaque') || res.status === 206) return;
    var copia = res.clone();
    caches.open(VERSION).then(function (c) { return c.put(req, copia); }).catch(function () {});
}

/* Página y scripts: primero internet (lo más nuevo); si tarda o no hay, lo guardado */
function primeroRed(req) {
    return new Promise(function (listo) {
        var hecho = false;
        var usarGuardado = function () {
            caches.match(req).then(function (r) {
                if (r) { hecho = true; listo(r); }
                else if (req.mode === 'navigate') {
                    /* la misma página con otros parámetros (?sala=1&hora=…) */
                    caches.match(req, { ignoreSearch: true }).then(function (r2) { if (r2 && !hecho) { hecho = true; listo(r2); } });
                }
            });
        };
        var t = setTimeout(usarGuardado, ESPERA_RED);
        fetch(req).then(function (res) {
            clearTimeout(t);
            guardar(req, res);
            if (!hecho) { hecho = true; listo(res); }
        }).catch(function () {
            clearTimeout(t);
            caches.match(req).then(function (r) {
                if (r) return r;
                return caches.match(req, { ignoreSearch: true });
            }).then(function (r) {
                if (hecho) return;
                hecho = true;
                listo(r || new Response('Sin conexión y esta página aún no se había guardado.', { status: 503, headers: { 'Content-Type': 'text/plain; charset=utf-8' } }));
            });
        });
    });
}

/* Fotos, modelo 3D y letras: lo guardado al instante, y se revisa en segundo plano */
function primeroGuardado(req, e) {
    return caches.match(req).then(function (r) {
        var red = fetch(req, req.mode === 'no-cors' ? undefined : { cache: 'no-cache' }).then(function (res) { guardar(req, res); return res; });
        if (r) { e.waitUntil(red.catch(function () {})); return r; }
        return red;
    });
}

self.addEventListener('fetch', function (e) {
    var req = e.request;
    if (req.method !== 'GET' || req.headers.has('range')) return;
    var url = new URL(req.url);
    if (!sePuedeGuardar(url)) return;
    if (url.origin !== self.location.origin) { e.respondWith(primeroGuardado(req, e)); return; }
    e.respondWith(esCodigo(req, url) ? primeroRed(req) : primeroGuardado(req, e));
});

/* La sala manda la lista de lo que ya descargó para guardarlo de una vez */
self.addEventListener('message', function (e) {
    var d = e.data || {};
    if (d.tipo !== 'guardar' || !Array.isArray(d.urls)) return;
    e.waitUntil(caches.open(VERSION).then(function (c) {
        return Promise.all(d.urls.slice(0, 1500).map(function (u) {
            var url;
            try { url = new URL(u, self.location.href); } catch (er) { return null; }
            if (!sePuedeGuardar(url)) return null;
            return c.match(url.href).then(function (ya) {
                if (ya) return null;
                var mismo = url.origin === self.location.origin;
                /* afuera se pide con CORS (sirve para letras y scripts); si el servidor no lo permite, normal */
                var pedir = mismo ? fetch(url.href) : fetch(url.href, { mode: 'cors', credentials: 'omit' }).catch(function () { return fetch(url.href, { mode: 'no-cors' }); });
                return pedir.then(function (res) {
                    if (res && (res.ok || res.type === 'opaque') && res.status !== 206) return c.put(url.href, res);
                }).catch(function () {});
            });
        }));
    }));
});