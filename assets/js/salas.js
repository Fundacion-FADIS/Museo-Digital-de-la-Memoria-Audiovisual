/* ============================================================
   SALAS — Archivo FOCINE
   Lee todo de museoData (data.js). El panel de accesibilidad y el
   interruptor Antiguo/Digital los maneja app.js (no se duplican aquí).

   Campos opcionales que puedes agregar a cada sala en data.js:
     categoria: "Personajes"     → aparece como filtro extra
     epoca: "1905-1930"          → fuerza la época de la sala
     portada: "ruta/imagen.jpg"  → vista del museo para esa sala
   Si no pones "portada", la tarjeta muestra el edificio de la sala (exterior-sala-N.webp)
   o, si la sala está en preparación, una foto de archivo en sepia.

   Este archivo es la ÚNICA lógica de la página de salas. Antes traía pegadas
   arriba dos copias viejas (el menú de accesibilidad y un listado anterior):
   se quitaron porque, junto con app.js, hacían todo dos veces.
   ============================================================ */
document.addEventListener('DOMContentLoaded', function () {
    'use strict';

    if (typeof museoData === 'undefined' || !museoData || !Array.isArray(museoData.salas)) return;

    /* ---------- Configuración ---------- */
    var URL_SALA = function (id) { return 'sala-3d.html?sala=' + id; };
    /* Portada por omisión de cada sala. Antes buscaba assets/images/salas/sala-N.jpg, que no existen
       (daban 7 errores 404). Si algún día tomas capturas de la sala 3D, pon aquí su ruta, por ejemplo:
       return 'assets/images/salas/sala-' + id + '.webp';  Mientras tanto se usa el edificio de la sala. */
    var PORTADA_SALA = function (id) { return ''; };
    var FAV_KEY = 'museo_favs';
    var EXP_KEY = 'museo_explored';
    var VIEW_KEY = 'museo_view';
    var EPOCAS = {
        '1905-1930': [1905, 1930],
        '1931-1955': [1931, 1955],
        '1956-1990': [1956, 1990]
    };
    /* Vista rápida con UNA sola imagen (la vista de la sala; si no existe, la primera foto de la sala).
       Si algún día quieres otra vez el carrusel con todas las obras, cámbialo a false. */
    var VISTA_UNA_IMAGEN = true;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    /* ---------- Elementos ---------- */
    var $ = function (id) { return document.getElementById(id); };
    var contenedor = $('salas-container');
    var searchInput = $('searchSalas');
    var clearBtn = $('clearSearch');
    var noResults = $('noResults');
    var catBox = $('categoryFilters');
    var epocaBox = $('timelineFilters');
    var favsBtn = $('favsToggleBtn');
    var favCount = $('favCount');
    var exportBtn = $('exportFavsBtn');
    var gridBtn = $('gridViewBtn');
    var listBtn = $('listViewBtn');
    var metrics = $('salasMetrics');
    var resetFilters = $('resetFilters');

    var modal = $('previewModal');
    var modalBox = modal ? modal.querySelector('.modal-box') : null;
    var closeModalBtn = $('closeModal');

    /* ---------- Utilidades ---------- */
    function esc(t) {
        return String(t == null ? '' : t).replace(/[&<>"']/g, function (c) {
            return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
        });
    }
    function limpio(t) { return String(t || '').replace(/\s+/g, ' ').trim(); }
    function sinPunto(t) { return limpio(t).replace(/\.$/, ''); }
    function norm(t) { return limpio(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
    function num(id) { return (id < 10 ? '0' : '') + id; }
    function leer(key) { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) { return []; } }
    function guardar(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { } }
    function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

    function youtubeId(url) {
        var m = String(url || '').match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
        return m ? m[1] : null;
    }

    /* ---------- Preparar datos de cada sala ---------- */
    var SALAS = museoData.salas.map(function (sala) {
        var els = Array.isArray(sala.elementos) ? sala.elementos : [];
        var fotos = els.filter(function (e) { return e.tipo === 'imagen'; });
        var videos = els.filter(function (e) { return e.tipo === 'video'; });
        var personajes = els.filter(function (e) { return e.tipo === 'personaje'; });

        var anios = [];
        els.forEach(function (e) {
            var m = String(e.anio || '').match(/\b(18|19|20)\d{2}\b/g);
            if (m) m.forEach(function (y) { anios.push(+y); });
        });
        var historicos = anios.filter(function (y) { return y <= 1990; });

        var portada = sala.portada || PORTADA_SALA(sala.id);

        var textoBusqueda = norm([
            sala.id, sala.nombre, sala.descripcion, sala.categoria,
            els.map(function (e) { return [e.titulo, e.nombre, e.descripcion, e.rol, e.anio].join(' '); }).join(' ')
        ].join(' '));

        return {
            raw: sala,
            id: sala.id,
            nombre: sinPunto(sala.nombre),
            descripcion: limpio(sala.descripcion),
            categoria: sala.categoria ? limpio(sala.categoria) : '',
            epoca: sala.epoca || '',
            elementos: els,
            fotos: fotos, videos: videos, personajes: personajes,
            total: els.length,
            desde: historicos.length ? Math.min.apply(null, historicos) : null,
            hasta: historicos.length ? Math.max.apply(null, historicos) : null,
            anios: historicos,
            portada: portada,
            busqueda: textoBusqueda
        };
    });

    /* ---------- Estado ---------- */
    var estado = { contenido: 'all', epoca: 'all', soloFavs: false, q: '' };

    /* ---------- Resumen del encabezado ---------- */
    (function resumen() {
        var set = function (id, v) { var el = $(id); if (el) el.textContent = v; };
        /* solo cuentan las salas que ya tienen obras (las demás están en preparación) */
        var abiertas = SALAS.filter(function (s) { return s.total > 0; }).length;
        set('statSalas', abiertas);
        set('statSalasDe', (abiertas === 1 ? 'sala abierta' : 'salas abiertas') + (abiertas < SALAS.length ? ' de ' + SALAS.length : ''));
    })();

    /* ---------- Filtros de contenido (se arman con lo que exista) ---------- */
    (function filtrosContenido() {
        if (!catBox) return;
        var opciones = [];
        if (SALAS.some(function (s) { return s.fotos.length; })) opciones.push(['fotos', 'Con fotografías']);
        if (SALAS.some(function (s) { return s.videos.length; })) opciones.push(['videos', 'Con videos']);
        if (SALAS.some(function (s) { return s.personajes.length; })) opciones.push(['personajes', 'Con personajes']);
        if (SALAS.some(function (s) { return !s.total; })) opciones.push(['pronto', 'Apertura en 2027']);
        var cats = [];
        SALAS.forEach(function (s) { if (s.categoria && cats.indexOf(s.categoria) < 0) cats.push(s.categoria); });
        cats.forEach(function (c) { opciones.push(['cat:' + c, c]); });

        catBox.innerHTML = '<button type="button" class="filter-btn active" data-filter="all" aria-pressed="true">Todas</button>' +
            opciones.map(function (o) {
                return '<button type="button" class="filter-btn" data-filter="' + esc(o[0]) + '" aria-pressed="false">' + esc(o[1]) + '</button>';
            }).join('');
    })();

    function cumpleContenido(s) {
        var f = estado.contenido;
        if (f === 'all') return true;
        if (f === 'fotos') return s.fotos.length > 0;
        if (f === 'videos') return s.videos.length > 0;
        if (f === 'personajes') return s.personajes.length > 0;
        if (f === 'pronto') return s.total === 0;
        if (f.indexOf('cat:') === 0) return s.categoria === f.slice(4);
        return true;
    }
    function cumpleEpoca(s) {
        if (estado.epoca === 'all') return true;
        if (s.epoca) return s.epoca === estado.epoca;
        var r = EPOCAS[estado.epoca];
        return r ? s.anios.some(function (y) { return y >= r[0] && y <= r[1]; }) : true;
    }
    function coincidencia(s) {
        if (!estado.q) return null;
        var q = estado.q;
        if (norm(s.nombre).indexOf(q) >= 0 || norm(s.descripcion).indexOf(q) >= 0 || String(s.id) === q) return null;
        var hit = s.elementos.find(function (e) {
            return norm([e.titulo, e.nombre, e.descripcion, e.rol, e.anio].join(' ')).indexOf(q) >= 0;
        });
        return hit ? (hit.titulo || hit.nombre) : null;
    }

    /* ---------- Piezas de la tarjeta ---------- */
    var ICON_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8-4.3-4.1 5.9-.9z"/></svg>';
    var ICON_IMG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M21 16l-5-4-4 3-3-2-6 5"/></svg>';
    var ICON_VID = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="3" y="5" width="14" height="14" rx="2"/><path d="M17 10l4-2.5v9L17 14"/></svg>';
    var ICON_PER = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/></svg>';

    function conteos(s) {
        if (!s.total) return '<span class="sala-chip sala-chip--pronto">Apertura en 2027</span>';
        var p = [];
        /* sin cifras de obras: solo qué tipo hay */
        if (s.fotos.length) p.push('<span class="sala-chip">' + ICON_IMG + 'Fotografías</span>');
        if (s.videos.length) p.push('<span class="sala-chip">' + ICON_VID + 'Videos</span>');
        if (s.personajes.length) p.push('<span class="sala-chip">' + ICON_PER + 'Semblanzas</span>');
        return p.join('');
    }
    function rango(s) {
        if (!s.desde) return '';
        return s.desde === s.hasta ? String(s.desde) : s.desde + ' — ' + s.hasta;
    }
    /* adornos de la portada (solo diseño, los lee salas-pro.css): perforaciones de película,
       sello "Abierta" o "Visitada" y la cinta "En preparación" */
    function adornosPortada(s, exp) {
        var a = '<span class="sp-perfo sp-perfo--arriba" aria-hidden="true"></span><span class="sp-perfo sp-perfo--abajo" aria-hidden="true"></span>';
        if (!s.total) return a + '<span class="sp-cinta" aria-hidden="true">Apertura en 2027</span>';
        return a + '<span class="sp-sello' + (exp ? ' sp-sello--visitada' : '') + '" aria-hidden="true"><span>' + (exp ? 'Visitada' : 'Abierta') + '</span></span>';
    }
    function portadaHTML(s, exp) {
        var roman = '<span class="sala-cover-num" aria-hidden="true">' + num(s.id) + '</span>' + adornosPortada(s, exp);
        if (!s.portada) return '<div class="sala-cover sala-cover--vacia">' + roman + '</div>';
        return '<div class="sala-cover">' +
            '<img src="' + esc(s.portada) + '" alt="" loading="lazy" decoding="async" onerror="this.parentNode.classList.add(\'sala-cover--vacia\'); this.remove();">' +
            roman + '</div>';
    }

    function tarjeta(s, favs, explored, orden) {
        var fav = favs.indexOf(s.id) >= 0;
        var exp = explored.indexOf(s.id) >= 0;
        var hit = coincidencia(s);
        var r = rango(s);
        var accion = s.total
            ? '<a href="' + URL_SALA(s.id) + '" class="btn-sala" data-id="' + s.id + '">Explorar sala <span aria-hidden="true">→</span></a>'
            : '<span class="btn-sala btn-sala--off" aria-disabled="true">Próximamente</span>';

        return '<article class="sala-card' + (s.total ? '' : ' is-pronto') + (exp ? ' is-visitada' : '') + '" data-id="' + s.id + '" style="--sp-i:' + (orden || 0) + '">' +
            portadaHTML(s, exp) +
            '<button type="button" class="fav-card-btn' + (fav ? ' is-fav' : '') + '" data-id="' + s.id + '" aria-pressed="' + fav + '" ' +
            'aria-label="' + (fav ? 'Quitar de guardadas' : 'Guardar') + ' sala ' + num(s.id) + '">' + ICON_STAR + '</button>' +
            '<div class="sala-body">' +
            '<div class="sala-tags">' +
            '<span class="badge-sala">Sala ' + num(s.id) + '</span>' +
            (r ? '<span class="sala-years">' + r + '</span>' : '') +
            (exp ? '<span class="badge-explored">Visitada</span>' : '') +
            '</div>' +
            '<h3>' + esc(s.nombre) + '</h3>' +
            /* sin la frase de descripción bajo el título (dic. 2026); sigue en «Vista rápida» y en el buscador */
            (hit ? '<p class="sala-hit">Coincide en: <strong>' + esc(hit) + '</strong></p>' : '') +
            (s.total ? '' : '<div class="sala-chips">' + conteos(s) + '</div>') +
            '</div>' +
            '<div class="sala-actions">' +
            '<button type="button" class="preview-card-btn" data-id="' + s.id + '">Vista rápida</button>' +
            accion +
            '</div>' +
            '</article>';
    }

    /* ---------- Render ---------- */
    function render() {
        var favs = leer(FAV_KEY);
        var explored = leer(EXP_KEY);
        var lista = SALAS.filter(function (s) {
            return s.total > 0 &&              /* solo las salas abiertas (las de 2027 ya están en la portada) */
                (!estado.q || s.busqueda.indexOf(estado.q) >= 0) &&
                cumpleContenido(s) && cumpleEpoca(s) &&
                (!estado.soloFavs || favs.indexOf(s.id) >= 0);
        });

        var hayFiltros = estado.q || estado.contenido !== 'all' || estado.epoca !== 'all' || estado.soloFavs;
        if (metrics) {
            var nAbiertas = SALAS.filter(function (s) { return s.total > 0; }).length;
            metrics.innerHTML = 'Mostrando <strong>' + lista.length + '</strong> de ' + plural(nAbiertas, 'sala abierta', 'salas abiertas') +
                (estado.soloFavs ? ' · solo tus guardadas' : '');
        }
        if (resetFilters) resetFilters.hidden = !hayFiltros;

        contenedor.innerHTML = lista.map(function (s, i) { return tarjeta(s, favs, explored, i); }).join('');
        if (noResults) noResults.hidden = lista.length > 0;
        if (noResults) noResults.style.display = lista.length ? 'none' : 'block';

        if (!reduceMotion) {
            Array.prototype.forEach.call(contenedor.children, function (c, i) { c.style.animationDelay = (i * 60) + 'ms'; });
        }
        if (favCount) favCount.textContent = favs.length;
        /* «Exportar guardadas» solo se puede usar cuando hay algo guardado */
        if (exportBtn) {
            exportBtn.disabled = !favs.length;
            exportBtn.title = favs.length ? '' : 'Guarda una sala con la estrella para poder exportarla';
        }
        try { document.dispatchEvent(new CustomEvent('focine-salas-pintadas', { detail: { total: lista.length } })); } catch (e) { }
    }

    /* ---------- Eventos en tarjetas (delegados) ---------- */
    contenedor.addEventListener('click', function (e) {
        var favBtn = e.target.closest('.fav-card-btn');
        if (favBtn) {
            var id = +favBtn.dataset.id;
            var favs = leer(FAV_KEY);
            favs = favs.indexOf(id) >= 0 ? favs.filter(function (i) { return i !== id; }) : favs.concat(id);
            guardar(FAV_KEY, favs);
            render();
            var again = contenedor.querySelector('.fav-card-btn[data-id="' + id + '"]');
            if (again) {
                again.focus();
                if (favs.indexOf(id) >= 0) again.classList.add('sp-estrella-on');   /* chispas al guardar (salas-pro.css) */
                var cont = favsBtn && favsBtn.querySelector('#favCount');
                if (cont) { cont.classList.remove('sp-cuenta-salta'); void cont.offsetWidth; cont.classList.add('sp-cuenta-salta'); }
            }
            return;
        }
        var prev = e.target.closest('.preview-card-btn');
        if (prev) { abrirModal(+prev.dataset.id, prev); return; }
        var link = e.target.closest('.btn-sala[href]');
        if (link) marcarVisitada(+link.dataset.id);
    });

    function marcarVisitada(id) {
        var exp = leer(EXP_KEY);
        if (exp.indexOf(id) < 0) { exp.push(id); guardar(EXP_KEY, exp); }
    }

    /* ---------- Modal de vista rápida ---------- */
    var ultimoFoco = null, fotosTimer = null, fotosActual = 0;

    /* ----------------------------------------------------------------
       VISTA RÁPIDA EN MOVIMIENTO
       Las obras se muestran por personaje, en el mismo orden que en la sala:
       su retrato → su video → sus fotografías. Cambian solas cada pocos
       segundos y, al terminar un personaje, sigue el siguiente.
       · Se detiene al pasar el mouse, al tocar o al usar el teclado.
       · Flechas ← → o los botones para ir a mano; el botón de pausa la detiene.
       · Con "reducir movimiento" no avanza sola: se cambia a mano.
       ---------------------------------------------------------------- */
    var Carrusel = (function () {
        var SEGUNDOS = 3.6;                      // cuánto dura cada imagen
        /* "Tiempo para leer los avisos" del menú de accesibilidad: el doble, o cuatro veces más */
        function segundos() { return SEGUNDOS * ([1, 2, 4][+document.documentElement.getAttribute('data-a11y-tiempo') || 0] || 1); }
        var caja = null, secs = [], si = 0, ii = 0, timer = null;
        var pausaUsuario = false, enEspera = false, sala = null, vuelta = 0;
        var ICONO = {
            ant: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            sig: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
            pausa: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>',
            play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>'
        };

        /* Agrupa las obras de la sala por sección (personaje N, video N, cuadros de esa sección) */
        function secciones(s) {
            var mapa = {}, orden = [], actual = 0;
            s.elementos.forEach(function (e) {
                var p = String(e.punto == null ? '' : e.punto).toLowerCase().replace(/^punto_/, '').replace('cuadro_personaje', 'personaje');
                var m = p.match(/^(personaje|video|cuadro)?(\d+)$/), n = 0;
                if (m) {
                    var tipo = m[1] || (e.tipo === 'personaje' ? 'personaje' : e.tipo === 'video' ? 'video' : 'cuadro');
                    n = tipo === 'cuadro' ? Math.ceil(+m[2] / 7) : +m[2];
                } else {
                    if (e.tipo === 'personaje' || !actual) actual++;     // sin "punto": cada personaje abre sección
                    n = actual;
                }
                if (n > actual) actual = n;
                if (!mapa[n]) { mapa[n] = { n: n, personaje: null, videos: [], fotos: [] }; orden.push(n); }
                if (e.tipo === 'personaje' && !mapa[n].personaje) mapa[n].personaje = e;
                else if (e.tipo === 'video') mapa[n].videos.push(e);
                else mapa[n].fotos.push(e);
            });
            return orden.sort(function (a, b) { return a - b; }).map(function (n, k) {
                var g = mapa[n];
                g.items = (g.personaje ? [g.personaje] : []).concat(g.videos, g.fotos);
                g.nombre = g.personaje ? limpio(g.personaje.nombre || g.personaje.titulo) : 'Sección ' + (k + 1);
                return g;
            }).filter(function (g) { return g.items.length; });
        }

        function tipoDe(e) { return e.tipo === 'video' ? 'Video' : e.tipo === 'personaje' ? 'Personaje' : 'Fotografía'; }

        function medio(e) {
            var titulo = esc(limpio(e.titulo || e.nombre || ''));
            var vacio = 'this.parentNode.classList.add(\'vr-sin\'); this.remove();';
            if (e.tipo === 'video') {
                var yt = youtubeId(e.url);
                return (yt
                    ? '<img loading="lazy" decoding="async" src="https://img.youtube.com/vi/' + yt + '/hqdefault.jpg" alt="Video: ' + titulo + '" draggable="false" onerror="' + vacio + '">'
                    : '<video src="' + esc(e.url) + '#t=1" preload="metadata" muted playsinline tabindex="-1" aria-label="Video: ' + titulo + '" onerror="' + vacio + '"></video>') +
                    '<span class="vr-play" aria-hidden="true">' + ICONO.play + '</span>';
            }
            /* la misma foto, desenfocada, rellena los lados cuando la imagen no llena el cuadro */
            return '<img class="vr-fondo" src="' + esc(e.url) + '" alt="" aria-hidden="true" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">' +
                '<img class="vr-foto" loading="lazy" decoding="async" src="' + esc(e.url) + '" alt="' + (e.tipo === 'personaje' ? 'Retrato de ' : '') + titulo + '" draggable="false" onerror="' + vacio + '">';
        }

        function pintarPestanas() {
            var tabs = caja.querySelector('.vr-tabs');
            if (secs.length < 2) { tabs.hidden = true; return; }
            tabs.innerHTML = secs.map(function (g, k) {
                var foto = g.personaje ? '<img src="' + esc(g.personaje.url) + '" alt="" loading="lazy" decoding="async" draggable="false" onerror="this.remove()">' : '';
                return '<button type="button" class="vr-tab" role="tab" data-sec="' + k + '" aria-selected="false">' +
                    '<span class="vr-tab-foto" aria-hidden="true">' + foto + '</span>' +
                    '<span class="vr-tab-txt"><small>Sección ' + (k + 1) + '</small><b>' + esc(g.nombre) + '</b></span></button>';
            }).join('');
        }

        /* dir: 1 = avanza, -1 = retrocede · capitulo: se cambió de personaje */
        function mostrar(anunciar, dir, capitulo) {
            var g = secs[si], e = g.items[ii];
            dir = dir < 0 ? -1 : 1;
            /* la imagen nueva aparece encima y la anterior se retira */
            var escena = caja.querySelector('.vr-medios');
            var vieja = escena.querySelector('.vr-capa.is-activa');
            var capa = document.createElement('div');
            /* entra desde el lado hacia el que se avanza; cada foto se acerca hacia un punto distinto */
            capa.className = 'vr-capa vr-capa--' + e.tipo + (dir < 0 ? ' vr-de-izq' : ' vr-de-der') + (capitulo ? ' vr-capitulo' : '') + ' vr-kb' + (vuelta++ % 4);
            capa.innerHTML = medio(e);
            escena.appendChild(capa);
            void capa.offsetWidth;
            capa.classList.add('is-activa');
            if (vieja) {
                vieja.classList.remove('is-activa');
                vieja.classList.add(capitulo ? 'vr-debajo' : (dir < 0 ? 'vr-sale-der' : 'vr-sale-izq'));
                setTimeout(function () { if (vieja.parentNode) vieja.parentNode.removeChild(vieja); }, 950);
            }
            /* al cambiar de personaje aparece un rótulo breve con su nombre */
            var rot = caja.querySelector('.vr-rotulo');
            rot.classList.remove('is-visible');
            if (capitulo && secs.length > 1) {
                rot.querySelector('small').textContent = 'Sección ' + (si + 1) + ' de ' + secs.length;
                rot.querySelector('b').textContent = g.nombre;
                void rot.offsetWidth;
                rot.classList.add('is-visible');
            }
            /* el texto de abajo y la etiqueta vuelven a entrar con cada obra */
            var pie = caja.querySelector('.vr-pie'), etq = caja.querySelector('.vr-tipo');
            pie.classList.remove('is-cambio'); etq.classList.remove('is-cambio');
            void pie.offsetWidth;
            pie.classList.add('is-cambio'); etq.classList.add('is-cambio');

            caja.querySelector('.vr-tipo').textContent = tipoDe(e);
            var meta = e.tipo === 'personaje' ? (e.vida || '') : (e.anio || '');
            caja.querySelector('.vr-meta').textContent = tipoDe(e) + (meta ? ' · ' + limpio(meta) : '');
            caja.querySelector('.vr-titulo').textContent = limpio(e.titulo || e.nombre || '');
            caja.querySelector('.vr-cuenta').textContent = (secs.length > 1 ? 'Sección ' + (si + 1) + ' · ' : '') + 'Obra ' + (ii + 1);   /* sin el total de obras */
            caja.querySelector('.vr-pie').setAttribute('aria-live', anunciar ? 'polite' : 'off');

            /* barra de avance: un tramo por cada obra de la sección */
            var barra = caja.querySelector('.vr-avance');
            if (barra.__sec !== si || barra.children.length !== g.items.length) {
                barra.innerHTML = g.items.map(function () { return '<i><b></b></i>'; }).join('');
                barra.__sec = si;
            }
            Array.prototype.forEach.call(barra.children, function (t, k) {
                t.className = k < ii ? 'es-vista' : k === ii ? 'es-actual' : '';
            });
            Array.prototype.forEach.call(caja.querySelectorAll('.vr-tab'), function (t, k) {
                t.setAttribute('aria-selected', k === si ? 'true' : 'false');
                if (k === si && t.scrollIntoView && t.parentNode.scrollWidth > t.parentNode.clientWidth) {
                    t.parentNode.scrollLeft = t.offsetLeft - 12;
                }
            });
            programar();
        }

        function detenido() { return pausaUsuario || enEspera || document.hidden; }
        function programar() {
            clearTimeout(timer);
            var actual = caja.querySelector('.vr-avance .es-actual');
            caja.classList.toggle('is-pausa', detenido());
            if (actual) { actual.classList.remove('is-corre'); void actual.offsetWidth; if (!detenido()) actual.classList.add('is-corre'); }
            if (!detenido()) timer = setTimeout(function () { mover(1, false); }, segundos() * 1000);
        }
        function mover(paso, aMano) {
            if (!caja || !secs.length) return;
            var antes = si;
            ii += paso;
            if (ii >= secs[si].items.length) { si = (si + 1) % secs.length; ii = 0; }
            else if (ii < 0) { si = (si - 1 + secs.length) % secs.length; ii = secs[si].items.length - 1; }
            mostrar(!!aMano, paso, si !== antes);
        }
        function pausar(si_) {
            pausaUsuario = si_;
            var b = caja.querySelector('.vr-pausa');
            b.innerHTML = pausaUsuario ? ICONO.play : ICONO.pausa;
            b.setAttribute('aria-label', pausaUsuario ? 'Reanudar el cambio automático' : 'Pausar el cambio automático');
            b.setAttribute('aria-pressed', pausaUsuario ? 'true' : 'false');
            caja.classList.toggle('is-pausa-usuario', pausaUsuario);
            programar();
        }
        function alCambiarPestana() { if (caja) programar(); }
        /* si se baja a "Pocas" o "Nada" con la vista rápida abierta, deja de avanzar sola */
        document.addEventListener('focine-animaciones', function (e) {
            var n = e.detail && e.detail.nivel;
            if (caja && (n === 'pocas' || n === 'nada') && !pausaUsuario) pausar(true);
        });

        function abrir(contenedor, s) {
            cerrar();
            sala = s;
            secs = secciones(s);
            if (!secs.length) { contenedor.innerHTML = ''; return; }
            /* con pocas o ninguna animación (menú de accesibilidad) no avanza sola: se cambia a mano */
            var nv = document.documentElement.getAttribute('data-animaciones');
            si = 0; ii = 0; enEspera = false; pausaUsuario = !!reduceMotion || nv === 'pocas' || nv === 'nada';
            contenedor.innerHTML =
                '<div class="vr" style="--vr-seg:' + segundos() + 's">' +
                '<div class="vr-tabs" role="tablist" aria-label="Personajes de la sala"></div>' +
                '<div class="vr-escena" role="group" aria-roledescription="carrusel" aria-label="Obras de la sala, por personaje">' +
                '<div class="vr-medios"></div>' +
                '<span class="vr-tipo"></span>' +
                '<span class="vr-enpausa" aria-hidden="true">' + ICONO.pausa + 'En pausa</span>' +
                '<div class="vr-rotulo" aria-hidden="true"><small></small><b></b><i></i></div>' +
                '<button type="button" class="vr-nav vr-nav--ant" aria-label="Obra anterior">' + ICONO.ant + '</button>' +
                '<button type="button" class="vr-nav vr-nav--sig" aria-label="Obra siguiente">' + ICONO.sig + '</button>' +
                '<div class="vr-avance" aria-hidden="true"></div>' +
                '</div>' +
                '<div class="vr-pie">' +
                '<div class="vr-pie-txt"><span class="vr-meta"></span><strong class="vr-titulo"></strong></div>' +
                '<span class="vr-cuenta"></span>' +
                '<button type="button" class="vr-pausa" aria-pressed="false"></button>' +
                '</div>' +
                '</div>';
            caja = contenedor.querySelector('.vr');
            pintarPestanas();

            caja.addEventListener('click', function (e) {
                var tab = e.target.closest('.vr-tab');
                if (tab) { var n = +tab.getAttribute('data-sec'), d = n < si ? -1 : 1, otro = n !== si; si = n; ii = 0; mostrar(true, d, otro); return; }
                if (e.target.closest('.vr-nav--ant')) mover(-1, true);
                else if (e.target.closest('.vr-nav--sig')) mover(1, true);
                else if (e.target.closest('.vr-pausa')) pausar(!pausaUsuario);
            });
            /* mientras la persona mira con calma (mouse encima, dedo o teclado dentro), no cambia sola */
            var escena = caja.querySelector('.vr-escena');
            var esperar = function (v) { return function () { if (enEspera !== v) { enEspera = v; programar(); } }; };
            escena.addEventListener('mouseenter', esperar(true));
            escena.addEventListener('mouseleave', esperar(false));
            /* solo cuenta el foco del teclado: un clic en pausa o en una flecha no debe dejarlo detenido */
            caja.addEventListener('focusin', function (e) { var t = e.target, tecla = false; try { tecla = t.matches(':focus-visible'); } catch (err) {} if (tecla) esperar(true)(); });
            caja.addEventListener('focusout', function (e) { if (!caja.contains(e.relatedTarget)) esperar(false)(); });
            /* deslizar con el dedo */
            var x0 = null;
            escena.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
            escena.addEventListener('touchend', function (e) {
                if (x0 === null) return;
                var dx = e.changedTouches[0].clientX - x0; x0 = null;
                if (Math.abs(dx) > 40) mover(dx < 0 ? 1 : -1, true);
            }, { passive: true });
            escena.addEventListener('contextmenu', function (e) { e.preventDefault(); });
            document.addEventListener('visibilitychange', alCambiarPestana);

            pausar(pausaUsuario);
            mostrar(false, 1, false);
        }
        function cerrar() {
            clearTimeout(timer); timer = null;
            document.removeEventListener('visibilitychange', alCambiarPestana);
            if (caja && caja.parentNode) caja.parentNode.innerHTML = '';
            caja = null; secs = []; sala = null;
        }
        return { abrir: abrir, cerrar: cerrar, mover: mover };
    })();

    function abrirModal(id, origen) {
        var s = SALAS.find(function (x) { return x.id === id; });
        if (!s || !modal) return;
        ultimoFoco = origen || document.activeElement;

        var banner = $('modalCover');
        if (banner) {
            /* hasta CUATRO imágenes de la sala (la vista de la sala, si existe, y sus primeras fotos o retratos),
               que se funden una tras otra. Con menos movimiento no avanzan solas: se eligen con los puntos. */
            clearInterval(fotosTimer); fotosTimer = null;
            var lista = s.elementos.filter(function (e) { return (e.tipo === 'imagen' || e.tipo === 'personaje') && e.url; }).slice(0, 4).map(function (e) {
                return { src: e.url, alt: (e.tipo === 'personaje' ? 'Retrato de ' : '') + limpio(e.titulo || e.nombre || '') };
            });
            if (s.raw.portada) lista.unshift({ src: s.raw.portada, alt: 'Vista de la sala ' + num(s.id) + ' del museo' });
            lista = lista.slice(0, 4);
            banner.innerHTML = '';
            if (!lista.length) banner.hidden = true;
            else {
                banner.hidden = false;
                var pila = document.createElement('div'); pila.className = 'sp-fotos';
                lista.forEach(function (f, k) {
                    var im = document.createElement('img');
                    im.alt = f.alt; im.decoding = 'async'; try { im.fetchPriority = k ? 'low' : 'high'; } catch (e) {} im.src = f.src; if (!k) im.className = 'is-on';   /* dic. 2026: la primera foto se pide primero; las demás después */
                    im.onerror = function () { im.remove(); var pts = banner.querySelectorAll('.sp-fotos__pt'); if (pts[k]) pts[k].remove(); if (!pila.querySelector('img')) banner.hidden = true; else if (!pila.querySelector('img.is-on')) pila.querySelector('img').classList.add('is-on'); };
                    pila.appendChild(im);
                });
                banner.appendChild(pila);
                if (lista.length > 1) {
                    var pts = document.createElement('div'); pts.className = 'sp-fotos__pts'; pts.setAttribute('role', 'group'); pts.setAttribute('aria-label', 'Fotos de la sala');
                    pts.innerHTML = lista.map(function (f, k) { return '<button type="button" class="sp-fotos__pt' + (k ? '' : ' is-on') + '" aria-label="Foto ' + (k + 1) + '" aria-pressed="' + (!k) + '"></button>'; }).join('');
                    banner.appendChild(pts);
                    var ver = function (k) {
                        var ims = pila.querySelectorAll('img'), bs = pts.querySelectorAll('.sp-fotos__pt'); if (!ims.length) return;
                        k = (k + ims.length) % ims.length;
                        Array.prototype.forEach.call(ims, function (im, n) { im.classList.toggle('is-on', n === k); });
                        Array.prototype.forEach.call(bs, function (b, n) { b.classList.toggle('is-on', n === k); b.setAttribute('aria-pressed', String(n === k)); });
                        fotosActual = k;
                    };
                    fotosActual = 0;
                    pts.addEventListener('click', function (e) { var b = e.target.closest('.sp-fotos__pt'); if (!b) return; clearInterval(fotosTimer); fotosTimer = null; ver(Array.prototype.indexOf.call(pts.children, b)); });
                    var a11y = document.documentElement.className;
                    if (!reduceMotion && !/a11y-anim-(nada|pocas)|fx-baja/.test(a11y)) {
                        var seg = 3600 * ([1, 2, 4][+document.documentElement.getAttribute('data-a11y-tiempo') || 0] || 1);
                        fotosTimer = setInterval(function () { if (!document.hidden && !banner.matches(':hover')) ver(fotosActual + 1); }, seg);
                    }
                }
            }
        }
        /* tu avance en esta sala (lo guarda la sala 3D en este navegador) */
        var desc = $('modalDesc'), av = modal.querySelector('.sp-modal-avance');
        if (av) av.remove();
        if (s.total && window.FocineAvance && desc) {
            var mio = FocineAvance.salas().filter(function (x) { return x.n === s.id; })[0];
            if (mio) {
                av = document.createElement('p'); av.className = 'sp-modal-avance';
                av.innerHTML = '<span>' + (mio.pc >= 100 ? '✓ Sala completa' : mio.pc ? 'Tu avance' : 'Aún sin empezar') + '</span><span class="sp-modal-avance__b" aria-hidden="true"><i style="--pc:' + mio.pc + '"></i></span><b>' + mio.pc + '%</b>';
                av.setAttribute('aria-label', mio.pc >= 100 ? 'Recorriste esta sala completa' : 'Llevas el ' + mio.pc + '% de esta sala');
                desc.parentNode.insertBefore(av, desc.nextSibling);
            }
        }
        $('modalBadge').textContent = 'Sala ' + num(s.id) + (rango(s) ? ' · ' + rango(s) : '');
        $('modalTitle').textContent = s.nombre;
        $('modalDesc').textContent = s.descripcion;

        var gal = $('modalGallery');
        if (gal) {
            if (s.total && VISTA_UNA_IMAGEN) { Carrusel.cerrar(); gal.innerHTML = ''; gal.hidden = true; }
            else if (s.total) { gal.hidden = false; Carrusel.abrir(gal, s); }
            else { Carrusel.cerrar(); gal.hidden = false; gal.innerHTML = '<p class="thumbs-empty">Esta sala se está preparando. Pronto podrás recorrer su acervo.</p>'; }
        }

        var visit = $('modalVisitBtn');
        if (visit) {
            if (s.total) {
                visit.hidden = false;
                visit.href = URL_SALA(s.id);
                visit.onclick = function () { marcarVisitada(s.id); };
            } else {
                visit.hidden = true;
            }
        }

        modal.classList.add('is-open');
        modal.classList.toggle('sp-sin-portada', !s.portada);
        modal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('modal-abierto');
        document.addEventListener('keydown', teclasModal);
        setTimeout(function () { if (closeModalBtn) closeModalBtn.focus(); }, 30);
    }

    function cerrarModal() {
        if (!modal) return;
        Carrusel.cerrar(); clearInterval(fotosTimer); fotosTimer = null;
        modal.classList.remove('is-open');
        modal.setAttribute('aria-hidden', 'true');
        document.body.classList.remove('modal-abierto');
        document.removeEventListener('keydown', teclasModal);
        if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus();
    }

    function teclasModal(e) {
        if (e.key === 'Escape') { cerrarModal(); return; }
        if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) {
            e.preventDefault(); Carrusel.mover(e.key === 'ArrowRight' ? 1 : -1, true); return;
        }
        if (e.key !== 'Tab' || !modalBox) return;
        var f = modalBox.querySelectorAll('a[href]:not([hidden]), button:not([disabled])');
        if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }

    if (closeModalBtn) closeModalBtn.addEventListener('click', cerrarModal);
    if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) cerrarModal(); });

    /* ---------- Búsqueda ---------- */
    if (searchInput) {
        var t;
        searchInput.addEventListener('input', function () {
            clearTimeout(t);
            t = setTimeout(function () {
                estado.q = norm(searchInput.value);
                if (clearBtn) clearBtn.style.display = estado.q ? 'flex' : 'none';
                render();
            }, 120);
        });
        searchInput.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && searchInput.value) { searchInput.value = ''; searchInput.dispatchEvent(new Event('input')); }
        });
    }
    if (clearBtn) clearBtn.addEventListener('click', function () {
        searchInput.value = ''; estado.q = ''; clearBtn.style.display = 'none'; render(); searchInput.focus();
    });

    /* ---------- Filtros ---------- */
    function activar(box, sel, btn) {
        box.querySelectorAll(sel).forEach(function (b) {
            var on = b === btn;
            b.classList.toggle('active', on);
            b.setAttribute('aria-pressed', String(on));
        });
    }
    if (catBox) catBox.addEventListener('click', function (e) {
        var b = e.target.closest('.filter-btn'); if (!b) return;
        activar(catBox, '.filter-btn', b); estado.contenido = b.dataset.filter; render();
    });
    if (epocaBox) {
        epocaBox.querySelectorAll('.timeline-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.classList.contains('active'))); });
        epocaBox.addEventListener('click', function (e) {
            var b = e.target.closest('.timeline-btn'); if (!b) return;
            activar(epocaBox, '.timeline-btn', b); estado.epoca = b.dataset.epoca; render();
        });
    }
    if (favsBtn) favsBtn.addEventListener('click', function () {
        estado.soloFavs = !estado.soloFavs;
        favsBtn.setAttribute('aria-pressed', String(estado.soloFavs));
        favsBtn.classList.toggle('active', estado.soloFavs);
        render();
    });
    if (resetFilters) resetFilters.addEventListener('click', function () {
        estado = { contenido: 'all', epoca: 'all', soloFavs: false, q: '' };
        if (searchInput) searchInput.value = '';
        if (clearBtn) clearBtn.style.display = 'none';
        if (catBox) activar(catBox, '.filter-btn', catBox.querySelector('[data-filter="all"]'));
        if (epocaBox) activar(epocaBox, '.timeline-btn', epocaBox.querySelector('[data-epoca="all"]'));
        if (favsBtn) { favsBtn.setAttribute('aria-pressed', 'false'); favsBtn.classList.remove('active'); }
        render();
    });

    /* ---------- Vista cuadrícula / lista (se recuerda) ---------- */
    function vista(tipo) {
        var lista = tipo === 'list';
        contenedor.classList.toggle('list-view', lista);
        if (gridBtn) { gridBtn.classList.toggle('active', !lista); gridBtn.setAttribute('aria-pressed', String(!lista)); }
        if (listBtn) { listBtn.classList.toggle('active', lista); listBtn.setAttribute('aria-pressed', String(lista)); }
        try { localStorage.setItem(VIEW_KEY, tipo); } catch (e) { }
    }
    if (gridBtn) gridBtn.addEventListener('click', function () { vista('grid'); });
    if (listBtn) listBtn.addEventListener('click', function () { vista('list'); });
    try { if (localStorage.getItem(VIEW_KEY) === 'list') vista('list'); } catch (e) { }

    /* ---------- Exportar guardadas ---------- */
    if (exportBtn) exportBtn.addEventListener('click', function () {
        var favs = leer(FAV_KEY);
        var nota = $('exportNote');
        if (!favs.length) {
            if (nota) nota.textContent = 'Aún no tienes salas guardadas. Toca la estrella de una sala para guardarla.';
            return;
        }
        var data = {
            institucion: museoData.institucion,
            exportado: new Date().toISOString(),
            salasFavoritas: SALAS.filter(function (s) { return favs.indexOf(s.id) >= 0; })
                .map(function (s) { return { id: s.id, nombre: s.nombre, descripcion: s.descripcion, enlace: URL_SALA(s.id) }; })
        };
        var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url; a.download = 'mis-salas-guardadas-focine.json';
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        if (nota) nota.textContent = 'Se descargó la lista de tus salas guardadas.';
    });

    /* ---------- Ambiente sonoro ---------- */
    var audioBtn = $('audioAmbientBtn');
    var audio = $('ambientAudio');
    var audioLabel = $('audioLabel');
    if (audioBtn && audio && audioLabel) {
        audio.volume = 0.5;
        audioBtn.addEventListener('click', function () {
            if (audioBtn.getAttribute('aria-pressed') === 'true') {
                audio.pause();
                audioBtn.setAttribute('aria-pressed', 'false');
                audioLabel.textContent = 'Ambiente sonoro';
            } else {
                audio.play().then(function () {
                    audioBtn.setAttribute('aria-pressed', 'true');
                    audioLabel.textContent = 'Pausar ambiente';
                }).catch(function () {
                    audioLabel.textContent = 'Audio no disponible';
                    audioBtn.setAttribute('aria-pressed', 'false');
                });
            }
        });
    }

    /* ---------- Búsqueda desde la URL: salas.html?q=serenata ---------- */
    try {
        var q = new URLSearchParams(location.search).get('q');
        if (q && searchInput) { searchInput.value = q; estado.q = norm(q); if (clearBtn) clearBtn.style.display = 'flex'; }
    } catch (e) { }

    render();
});