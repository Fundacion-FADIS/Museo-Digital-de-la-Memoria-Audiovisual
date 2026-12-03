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
var VERSION = 'focine-182';  // focine-159: «Colores a tu gusto» (rueda de colores), Mar encima de la ficha y «mira esto» en la sala, la ficha ya no se cierra sola con daltonismo. focine-158: la barra de la sala se esconde al caminar, doble toque = pantalla completa en teléfonos, juegos según la sección y lo explorado. focine-157: el filtro de daltonismo se aplica al instante en teléfonos (sin recargar). focine-156: daltonismo en toda la interfaz de la sala (también en teléfono), pastilla del plano tras la entrada, indicadores de Mar rediseñados y «Leer más». focine-155: Mar narradora, línea del tiempo, paisaje sonoro, emociones, modo explorador y visita compartida (mar-experiencias.js, mar-compartida.js). focine-154: Mar plus: recorrido guiado completo por voz, órdenes nuevas, juegos, avisos y manos libres (mar-plus.js). focine-153: mapa del valle: la Zona Arqueológica vuelve a verse, con su nombre. focine-152: rollo 02: «Valle de Teotihuacán?» completo en cursiva dorada. focine-151: rollo 02: el valle como territorio diverso. focine-150: rollo 02 sin mencionar las pirámides. focine-149: index, rollo 02: texto de la región completa, sin nombrar municipios. focine-148: textos nítidos en el teléfono: sin el tope de lienzo que dejaba la sala a ~170×360 px en vertical, resolución mínima 0.85 al moverte y hasta 1.5 al detenerte (dibujo a 12–20 cps), placas que se repintan a resolución completa al acercarte (7 m), filtrado fino (8) en todos los textos. focine-147: «Sí, llévame» de Mar abre el mismo recorrido guiado de la pantalla de inicio; sin letreros flotantes sobre las cartas («Contextualización», «Empieza aquí», «Sección N», «Última parada»). focine-146: caminar un poco más rápido con el joystick (68 % en vez de 60 %) y sin perder pasos en teléfonos lentos. focine-145: audio ligero para teléfonos: motor a 32 kHz con búfer amplio en Android, salida de 3 nodos (corte bajo 150 Hz, un limitador, margen), una sola reverberación corta en mono en vez de tres, sin compresor extra ni filtros extra en la lluvia, menos voces a la vez y truenos de 2 oleadas (unas 12 veces menos trabajo de audio: sin tronidos ni lag). focine-144: celulares sin tronidos: fundidos al cortar o reanudar el audio (llamadas, notificaciones, video), estática del radio y cambios de filtro con fundido, lluvia que no se prende y apaga a cada rato, chasquidos con entrada de 4 ms, limitador más suave (ataque 4 ms, rodilla 6), sin graves bajo 120 Hz y agudos redondeados sobre 9 kHz. focine-143: celulares: la lluvia se mezcla sin saturar (sin graves bajo 200 Hz, hueco en 2.2 kHz, más bajita), truenos más suaves, ambiente al 75 % y limitador sin bombeo. focine-142: celulares sin saturación: salida con corte de graves (90 Hz), limitador 20:1 a −9 dB, margen de volumen y redondeo final sin sobremuestreo (4 nodos nativos). focine-141: la lluvia ya no traba el audio: se graba una vez (siseo, cuerpo, gotas y gotas gordas) y se reproduce en dos pistas que se repiten sin costura, en vez de crear cada gota al momento. focine-140: celulares: el sonido ya no se traba ni se calla (menos voces, salida ligera, música programada con colchón, vigilante que lo reanuda, Mar usa el mismo contexto); la ficha de fotos se abre aunque haya muchos ajustes (filtros solo en el 3D y la ficha, apertura a prueba de errores); máscara y regla de lectura solo al leer en la sala. focine-139: dirección real del sitio (fundacion-fadis.github.io) en canonical, redes, sitemap y robots. focine-138: fotos de la sala 2 en GitHub Pages: la carpeta es «Imagenes» (con mayúscula); data.js decía «imagenes». focine-137: carteles QR con cartel de la portada (index.html). focine-136: en celular ya no sale la ventana de «¿cómo quieres recorrer?»: Mar lo ofrece en una burbuja junto a su mariposa (y si alguien se pierde). focine-135: celular más fácil: joystick más lento y con arranque suave (ya no corre), giro de cámara más suave, pregunta inicial «caminar» u «obra en obra» y ayuda si alguien se pierde. focine-134: listo para publicar: esqueletos de carga y carga diferida de imágenes, resguardo de fotos (sin guardar/arrastrar, noimageindex), metadatos para buscadores, robots.txt, sitemap.xml, LICENSE, README y guía de publicación. focine-133: apartado de Mar en el aviso de privacidad, términos y declaración de accesibilidad; panel oculto de pruebas de Mar (#mar-pruebas) para cambiar la edad. focine-132: Mar se adapta a la edad (niñez, adolescencia, adultez, 60 y más) con el grupo del cuestionario; glosario, juegos y cuidado de temas delicados con niñas y niños; avisos legales actualizados (grupo de edad y micrófono del dictado). focine-131: sala 2, sección 1 se llama «La Danza del Torito Pinto» (letrero del modelo, data.js, maqueta y vitrina). focine-130: Mar no repite, no lee en voz alta ni guarda groserías u ofensas; responde con cortesía (texto, dictado, lista de preguntas y gancho de IA). focine-129: sala 2, sección 1 «El Torito Pinto» (letrero del modelo y del código) y techumbre en arco sobre el kiosco de la maqueta de Santa Ana. focine-128: Mar más completa (errores de escritura, habla de aquí, varias órdenes, contexto, obras, fiestas, municipios, qué es esto y qué me falta en la sala, dictado por voz, lectura en voz alta, plática entre páginas, pruebas con ?probar-mar, preguntas sin respuesta y gancho opcional de IA). focine-127: pulido de diseño de la portada (cabeceras con cursiva dorada y filete con rombo, luz del día y grano, revelado y obturador, capitular, sello de lacre, etiquetas tipo boleto, luz de proyector en botones). focine-126: portada con un carrete de película calado en lugar del «85»; en los créditos el Grupo Buscando Nuestras Raíces va al centro; «Héctor» con acento. focine-125: Mar también en la portada y en Salas (sin tutorial): preguntas de cada página, órdenes de accesibilidad y botones para ir a las salas; nunca se abre sola. focine-124: el tren de la portada a Salas también muestra un consejo del museo o de Mar (y cruza un poco más lento para leerlo). focine-123: Mar ya no se abre sola al entrar (solo la mariposa; se abre al tocarla); la pantalla del tren muestra consejos del museo y de Mar mientras carga. focine-122: ya no aparece «Archivo FOCINE» en la postal, el folleto ni la foto de recuerdo descargada. focine-121: maquetas de la sala 3 sin «Valle de Teotihuacán · 1905–1990» en el encabezado de la vista de cerca. focine-120: créditos sin «Una presentación de» ni «Con el apoyo de»; nombres completos de las dos fundaciones y la pleca de Cultura, Imcine y Focine antes de «La función continúa». focine-119: en la sala 3 también se turnan la señora y el señor que barren (cada sala con su turno; en la 3 empieza él); sala 1 sección 4 con los textos corregidos por Iván Martínez Huerta y crédito de su retrato. focine-118: sala 3, la sección Actualidad se llama «Las mujeres de Tecámac hoy» y sus 5 marcos llevan las gráficas de ESTADÍSTICAS ACTUALES. focine-117: sala 3 sin nichos ni vitrina junto a los mostradores (además de lo de la 116). focine-116: sala 3 sin candelabros colgantes, pendones, jarrones de los nichos, papel picado ni camino de alfombra. focine-115: textos legales con el nombre del proyecto «Preservación de la Memoria Cinematográfica y Audiovisual…». focine-114: apartados legales completos con los datos de la Fundación (Xilu Xahui responsable, FADIS en conjunto). focine-113: en teléfono, mariposa guía y mariposa de ayuda más chicas. focine-112: teléfono acostado: minimapa, mariposa debajo y Ver obra solo en la esquina. focine-111: teléfono acostado sin pantalla completa: minimapa, mariposa y Ver obra sin encimarse. focine-110: tira de avance en teléfono: fichas de tamaño fijo, se desliza con el dedo y centra la que sigue. focine-109: iconos de la tira de avance rediseñados (azulejos con brillo, palomita, rombos entre secciones). focine-108: la tira de avance de la barra incluye las cartas y cada pieza lleva su icono (carta, foto, video, personaje). focine-107: orden de la sala 2 sección 3 por "lugar" (ya llega a la sala 3D). focine-106: el orden por "lugar" se lee de cada obra (a la sala 3D no le llegan las secciones). focine-105: sala 2 sección 3 colocada de izquierda a derecha por "lugar" (videos 1-3, foto 1, video 4, fotos 2-6). focine-104: sala 2 sección 3, orden de visita alrededor del cuarto (1 al 10). focine-103: sala 2 sección 3 como estaba, con el 5 y el 10 intercambiados y orden de visita por lugar (ordenPuntos). focine-102: sala 2 sección 3 en el orden pedido (lugar fijo para cada obra). focine-101: sala 2, sección 3 (Preciosa Sangre) con 6 fotos y 4 videos. focine-100: sala 2 sin la mesita con silla de la vida cotidiana (sala.sinVida). focine-99: maqueta de Santa Ana con la iglesia al centro, el kiosco enfrente y casas grises; placa sin parpadeo. focine-98: el torito de la vitrina es el disfraz que se carga a la espalda, en su soporte y con faldilla. focine-97: vitrinas de la despedida (sala 2) rediseñadas: torito, ofrenda, letanía y rosario, Preciosa Sangre. focine-96: sala 2, cuatro vitrinas con objetos de las celebraciones junto a la recepción de despedida. focine-95: sala 2, pirules en olla a los lados de la recepción de despedida. focine-94: sala 2, árboles de la vida de barro a los lados de la recepción de despedida (sin mesa). focine-93: sala 2, recepción de despedida de 7 m con libro de visitas y magueyes a los lados. focine-92: sala 2 sin bancas ni faroles colgados en el cuarto de la maqueta. focine-91: Museo2.glb sin la línea de tiempo del muro. focine-90: sala 2 se llama «Elementos culturales en peligro de desaparecer» (sitio y letrero de Museo2.glb). focine-89: introducción definitiva de la sala 2. focine-88: contextualización de la sala 2 con texto, gráfica 1 y bibliografía. focine-87: quien barre se turna entre señora y señor en cada visita. focine-86: Museo2.glb sombreros colgados del otro lado de la puerta. focine-85: Museo2.glb sombreros colgados arriba de la maceta, junto a la puerta. focine-84: Museo2.glb maceta junto a la puerta y sombrero donde estaba el huacal. focine-83: Museo2.glb sin caja; perchero, sombrero y maceta reubicados en El Torito. focine-82: Museo2.glb sin rosetón del piso. focine-81: Museo2.glb con fuente de agua en movimiento y sin cruz atrial. focine-80: Museo2.glb sin estandartes, faroles, ceras ni tapete de aserrín. focine-79: Museo.glb sin candelabros ni pilares de talavera. focine-78: sin el recorrido con linterna. focine-77: la mariposa guía ahora se llama Mar. focine-76: sala 1, la recepcionista ya no tapa el plano y vuelve el florero. focine-75: sala 1, la recepcionista y la carta cambian de lugar. focine-74: recepción de la sala 1 sin óculo en el techo ni vitrina con cámara. focine-73: sala 1 más limpia: recepción sin alfombras, fotos, perchero, paragüero, banca, tele ni medallón; cierre sin papel picado, proyector, butacas, cuadro de agradecimiento ni cordones. focine-72: las salas abiertas de la portada se pueden abrir. focine-71: una sala se abre sola en la portada y en Salas en cuanto tiene obras en data.js. focine-70: las tres salas del mismo tamaño siempre y carrete negro de vuelta. focine-69: carteles sobrios y el edificio de la Sala I del mismo tamaño que los demás. focine-68: carteles con el tamaño de antes y la paleta del museo. focine-67: salas como carteles del cine mexicano de la época de oro. focine-66: las tres salas con el mismo diseño de tarjeta y edificios de noche en Digital. focine-65: Salas muestra solo las abiertas y «Te falta la Sala» va dentro de la taquilla. focine-64: sin «Exportar guardadas»; buscador y herramientas como un solo boleto. focine-63: Salas sin filtros de contenido y época; herramientas dentro de la taquilla. focine-62: encabezado de Salas como taquilla (cartelera y buscador). focine-61: mapa de Territorio sin trabas; viejo en Antiguo y moderno en Digital. focine-60: pie sin el texto del proyecto, sin «Imprimir folleto» y sin la etiqueta «Agradecimiento». focine-59: imágenes nuevas del edificio de las salas I, II y III (de día y de noche). focine-58: salas «Apertura en 2027» de la portada con el cartel de salas.html. focine-57: salas en preparación dicen «Apertura en 2027» y sin texto bajo el título. focine-56: El archivo · Rescate con texto nuevo y sin la mesa de luz. focine-55: adornos de las celebraciones nuevas en todas las páginas, sin las fiestas de antes. focine-54: nuevo texto de respuesta en el quiz. focine-53: quiz con el Día del Cine Mexicano y calendario sin «Aproximada». focine-52: «Celebraciones que nos unen» con las fechas de toda la región y sus adornos. focine-51: mapa del valle sin Tepetlaoxtoc y con diseño de mapa viejo. focine-50: el mapa de Territorio vuelve a mostrar todo el valle, sin pueblos ni ficha. focine-49: textos nuevos de la portada y de las fundaciones. focine-48: portada con el título como cartel de estreno. focine-47: el museo se llama «Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán» en todo el sitio, con logotipo en dos niveles. focine-45: en las salas 2 y 3 las obras se recorren en línea por el muro, en el orden de data.js. focine-44: modelos 3D (.glb) más ligeros —normales, colores e índices compactos— y sala más fresca en teléfono. focine-43: el pasillo central de la sala 2 mide 16 m: mismo claustro con columnas y arcos, con más espacio entre las arquerías. focine-41: el pasillo central de la sala 2 es más ancho (12 m, patio de luz de 5 m). focine-40: la sala 2 ya no se ve negra (una pieza se llamaba «…luz_…» y auto-iluminar le ponía una luz que apagaba las generales). focine-39: Museo2.glb con claustro (portales de arcos, fuente y cielo abierto), puerta al patio exterior (se abre al completar la sala), pozo y árboles, linternilla con cupulín sobre el rosetón, óculos, tragaluces, artesonado, arcos en los vanos, hojas de puerta, pilastras, espadaña con campanas, contrafuertes, alero con canecillos, huella del tiempo y sombras horneadas. focine-38: Museo2.glb vuelve a la piedra aparente (rejunteada con cal) con zócalo de cantera y friso encalado con cenefa. focine-37: Museo2.glb con la arquitectura pulida en todo el edificio: muros encalados con guardapolvo y cenefa, portadas de cantera con clave y umbral, basas en los postes, vigas y zapatas en pasillo y vestíbulo, plafón de tablas, piso de petatillo y rosetón en la entrada. focine-36: sala 2 sin el banco de madera de la ofrenda. focine-35: sala 2 decorada en Museo2.glb (muros encalados con guardapolvo y cenefa, zapatas, torito, ofrenda, La Espiga, papel picado, letrero y 3 focos). focine-34: la sala 1 ahora se llama «Referentes Culturales del Valle de Teotihuacán». focine-33: la puerta decorada de la entrada se abre al llegar al 100 % (en todas las salas que la tengan). focine-32: la puerta principal de la sala 1 se abre al llegar al 100 %. focine-31: el equipo de trabajo al final de los créditos, con diseño de créditos de cine. focine-30: créditos: primero la colaboración de investigación, luego el equipo en su nuevo orden y el apoyo de Imcine en todas las salas. focine-29: el mismo equipo de trabajo de la sala 3 en los créditos de todas las salas. focine-28: la recepción del cierre de la sala 1 centrada frente a la puerta. focine-27: en los créditos van primero los logos, luego el equipo de trabajo. focine-26: el equipo de trabajo primero. focine-25: créditos con los puestos de las autoridades del DIF y nombres parejos. focine-24: Museo3.glb sin el papel picado del centro. focine-23: sin las columnas de anuncios en la entrada y el cierre de la sala 3. focine-22: sin la máquina de coser. focine-21: sin la vitrola ni la máquina de escribir. focine-20: sala 3 con los textos del documento de las mujeres, la curandera en la maqueta de Salud y las palabras del glosario también en la vista de cerca de las maquetas. focine-19: las notificaciones se cierran con un toque o una tecla; «¿Te ayudamos a llegar?» sale mucho menos. focine-18: la recepción de la sala 1 se arma completa mientras está la pantalla de carga y se ajusta sola si cambia el edificio. focine-17: sala 1 con canes en las vigas, ventanas abocinadas con dintel, ventilas, piso de barro con dirección por cuarto, portada de cantera, basas, barda del patio, pozo, azotea con pretil, gárgolas y chimenea, remiendos y tejas de recambio; texturas de tierra a 1K. focine-16: sala 1 con claves e impostas de cantera en los arcos, umbrales, piso de ladrillo en el portal, banqueta de laja, contrafuertes y poyos. focine-15: sala 1 con contraventanas pintadas, faroles, umbrales, desgaste, nichos, puertas y candiles. focine-14: sala 1 con ventanas, canecillos y caballete. focine-13: sala 1 pulida (texturas a escala, plafón de tablas, zapatas). focine-12: sala 1 sin la cenefa ni la greca de los muros. focine-11: sala 1 sin láminas de sección. focine-10: sala 1 sin muebles ni cuadros (Museo.glb nuevo). focine-9: cinta «En preparación» visible sobre la marquesina. focine-8: sin la despedida «¿A qué sala entras primero?». focine-7: entrada a la sala como toma de cine. focine-6: número de sala como sello de cuenta regresiva. focine-5: sin avance en video ni edificios en la cartelera. focine-4: diseño nuevo de la página de salas (nov. 2026). focine-3: mejoras de salas. focine-2: modelos 3D y fotos más ligeros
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