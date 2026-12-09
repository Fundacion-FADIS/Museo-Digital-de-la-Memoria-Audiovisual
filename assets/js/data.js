/* ============================================================
   data.js
   
   DATOS DEL MUSEO — Archivo FOCINE
   ============================================================
   CÓMO SE ESCRIBE UNA SALA
   Cada sala se escribe por SECCIONES. Una sección es:
       1 personaje  +  1 video  +  hasta 7 fotos
   y así es como se cuelga en la sala 3D. Ya NO hace falta escribir
   "tipo" ni "punto": se calculan solos según el lugar de cada cosa.

       Sección 1 →  personaje1 · video1 · cuadro1 … cuadro7
       Sección 2 →  personaje2 · video2 · cuadro8 … cuadro14
       Sección 3 →  personaje3 · video3 · cuadro15 … cuadro21

   Para agregar una foto: copia un bloque { titulo, anio, foto, descripcion }
   dentro de "fotos". Para agregar una sección: copia una sección completa.

   CARPETAS
       carpetaFotos  y  carpetaVideos  se escriben una vez por sala; en cada
       obra solo va el nombre del archivo:   foto: "FADIS-FOT-0001.JPG"
       Si un archivo está en otra carpeta, escribe la ruta completa
       (con "/") o una dirección de internet y se respeta tal cual.

   CAMPOS
       Foto:       titulo, anio, foto, descripcion        (+ autor, fuente, audio)
       Video:      titulo, anio, descripcion  y  archivo (en tu carpeta)  o  url (YouTube)
       Personaje:  nombre, vida, foto, semblanza          (+ rol, cita, grupo, origen, nacimiento, autor, fuente, audio)
                   grupo: escribe el MISMO nombre en cada integrante (p. ej. un colectivo) y el letrero de
                   la sala 3D mostrará el nombre del grupo con todos sus integrantes.
                   La semblanza puede ser un texto o varios párrafos: ["Párrafo 1", "Párrafo 2"]
       Audio:      registro sonoro propio (testimonio, música, entrevista). Va en la sección, junto a "fotos":
                       audios: [ { titulo, anio, archivo, descripcion, imagen, transcripcion } ]
                   archivo = el sonido (mp3, m4a, ogg o wav) en carpetaAudios (o una ruta completa).
                   imagen  = foto que se cuelga en la sala (la casete, la persona…); si no hay, se usa
                             la portada de "Registro sonoro" (assets/images/registro-sonoro.png).
                   transcripcion = lo que se dice en el audio, en uno o varios párrafos. Se muestra
                             siempre en la ficha (así lo puede leer quien no escucha).
                   Cada audio ocupa un lugar de foto de la sección, después de las fotos.
       Sección sin personaje (salas 2 y 3): en lugar de "personaje" se escribe el tema de la sección:
                       { nombre: "Salud", descripcion: "…", video: {…}, fotos: [ … ] }
                   El "nombre" sale en el letrero, el plano y el rótulo de la sala 3D.
                   RECUENTO: en una sala donde NINGUNA sección tiene personaje, las secciones ya no
                   miden 7 lugares fijos: cada una ocupa exactamente lo que trae (fotos + audios +
                   placas + video). Donde se acaba una sección empieza la siguiente:
                       Salud trae 12 placas  → lugares 1 a 12  (sección 1)
                       Comercio trae 3       → lugares 13 a 15 (sección 2)
                       Iglesia trae 3        → lugares 16 a 18 (sección 3) … y así.
                   En la sala 3D se cuelgan en ese orden siguiendo el recorrido (zona 1, zona 2…)
                   y el recorrido guiado da por terminada cada sección al ver su última obra.
       Créditos:   una sección con la lista de personas que participaron en la sala:
                       { nombre: "Personas participantes", descripcion: "…",
                         participantes: [ { nombre: "…", rol: "…" } ] }
                   Se cuelga como placa grande en el lugar del personaje de esa sección y sale
                   también en los créditos del final. Los renglones con "nombre" vacío no se muestran.
       Placa:      cuando todavía NO hay foto de una persona, se cuelga una placa con su nombre
                   (se dibuja sola, sin archivos). Va en la sección, junto a "fotos":
                       placas: [ { nombre: "…", anio: "…", rol: "…", descripcion: "…" } ]
                   nombre      = el nombre de la persona (sale grande en la placa)
                   anio        = año o años (por ejemplo "1940" o "1925–1998")
                   rol         = quién fue, en pocas palabras (Partera, Maestra, Comerciante…)
                   descripcion = qué hizo; uno o varios párrafos: ["Párrafo 1", "Párrafo 2"]
                   Al tocar la placa se abre la ficha con el nombre, el año, quién fue y qué hizo.
                   Cada placa ocupa un lugar de foto de la sección, después de las fotos y los audios.
                   Los renglones con "nombre" vacío no se muestran. Cuando tengas la foto, pasa
                   la persona a "fotos" (o a "personaje") y borra su placa.
                   PLACA DE PUEBLO: la placa también puede ser un pueblo. Se le agrega "mujeres" con
                   los nombres de las mujeres que participaron en ese pueblo:
                       { nombre: "San Pablo Tecalco", rol: "Pueblo originario",
                         mujeres: ["Doña María López, partera", "Juana Pérez, huesera"] }
                   En la placa sale el nombre del pueblo; al tocarla, la ficha muestra
                   "Mujeres que participaron en …" con un nombre por renglón. Si "mujeres" está
                   vacía, la ficha muestra lo que escribas en "descripcion" (por ejemplo, que en muchos
                   casos iban mujeres de los pueblos vecinos); si tampoco hay "descripcion", sale un mensaje
                   general. Con nombres, "descripcion" (opcional) sale antes de la lista.
       Sala:       id, nombre, descripcion                (+ portada, categoria, epoca, carpetaAudios)
       Introducción y cierre de la sala (opcionales): se leen como el prólogo y el epílogo de una película.
                   Van en una vitrina con su carta dentro de la sala 3D (la bienvenida es lo primero que se visita;
                   la despedida se abre al conocer todas las obras). La vitrina puede ir sola o metida en
                   un mostrador de recepción de la época, con alguien que atiende:
                       cartas: { introduccion: { recepcion: true, x: -6.9, z: 1.0, mirar: 90 },
                                 cierre:       { recepcion: true, x: -23, z: -24.9, mirar: 90 } }
                       introduccion: { titulo: "…", texto: ["Párrafo 1", "Párrafo 2"], firma: "…" },
                       cierre:       { titulo: "…", texto: ["Párrafo 1", "Párrafo 2"], firma: "…" }
                   El prólogo aparece la primera vez que se entra a la sala (antes del telón) y siempre
                   desde la portada ("Leer la introducción") y el menú. El epílogo aparece al conocer
                   todas las obras, antes de los créditos, y también en el menú. "firma" puede ir vacía.
                   Si una sala no los tiene, no se muestran.
       Cualquiera: punto: "cuadro12"  solo si quieres colgarla en un lugar distinto al que le toca.
                   El número es el del empty en Blender: "cuadro12" = Punto_cuadro12 (también vale el nombre
                   completo, "Punto_cuadro12"). En la sala 3 (y en cualquier sala por temas) funciona en fotos,
                   audios, placas y video; para la placa de créditos escríbelo en su sección:
                       { nombre: "Personas participantes", punto: "cuadro30", participantes: [ … ] }
                   Las obras sin "punto" se siguen acomodando solas en su zona, en los lugares que quedan libres.
       Unir:       varias secciones que comparten vitrinas y pantallas (p. ej. un colectivo).
                   Se escribe en la sala, junto a "secciones":
                       unir: [ { secciones: [7, 8, 9], espacios: [7, 8] } ]
                   = las secciones 7, 8 y 9 usan las vitrinas y la pantalla de los espacios 7 y 8
                   (7 + 7 = 14 fotos y 2 videos). Las fotos se cuelgan en orden: primero las de
                   la sección 7, luego las de la 8 y luego las de la 9. Cada video va a la
                   siguiente pantalla libre del grupo. Las secciones que siguen se recorren un
                   lugar: la 10 usa las vitrinas y la pantalla del espacio 9, y así.
                   En la sala se ven numeradas por espacio: el grupo es "Secciones 7 y 8" y la
                   que sigue es la "Sección 9" (aunque en esta lista sea la 10.ª).
       Saltar:     números de espacio que NO existen en el modelo 3D (por ejemplo, borraste la sección 6
                   en Blender pero no renumeraste los empties). Se escribe en la sala:   saltar: [6]
                   La sala se sigue numerando 1, 2, 3… y las obras brincan esos empties.
       Rutas:      recorridos cortos por un tema, dentro de cada sala (junto a "secciones"):
                   rutas: [ { nombre: "…", descripcion: "…", obras: ["Serenata", "Barda de Adobe"] } ]
                   En "obras" escribe el título de la foto o video, el nombre del personaje,
                   el número de inventario (FADIS-FOT-0001) o el lugar (cuadro3, personaje2).
       Época:      en una sección,  epoca: 1950  (o "años 20", "1970"…): los visitantes de esa sección se visten de
                   esa época (años 20–30, 40–60 o 70 en adelante). Si no la escribes, se toma de los años de sus obras.
       Recuerdos:  lo que dicen en voz alta los visitantes de otra época (globo «Un visitante recuerda»).
                   En una obra:  recuerdo: "Aquí pasaba la feria cada año."   o varios:  recuerdos: ["…", "…"]
                   En la sala, para cualquier obra:  frasesVisitantes: ["Mi abuela vendía aquí.", "…"]
                   Si no escribes nada, la sala inventa una frase con el título y el año de la obra.
                   Se recorren en el orden en que las escribas. Si una no se encuentra, sale
                   un aviso en la consola (F12). Si la sala no tiene rutas, la opción no aparece.
       Glosario:   palabras del lugar (arriba de "salas"). En la ficha se subraya la primera vez que
                   aparece cada palabra (con o sin acentos, también en plural) y al tocarla se ve
                   su significado:   "jagüey": "Lo que significa, en una o dos líneas."
                   Para quitar una palabra, borra su renglón. Puedes agregar las que quieras.

   REVISIÓN AUTOMÁTICA
       Al abrir cualquier página, pulsa F12 → Consola. Si falta una foto, sobra
       una en la sección o hay dos obras en el mismo lugar, ahí sale el aviso
       con la sala y la sección. No detiene el sitio.

   El resto del sitio sigue recibiendo lo mismo de siempre
   (museoData.salas[n].elementos), así que no hay que cambiar nada más.
   ============================================================ */

function crearMuseo(datos) {
    'use strict';
    var FOTOS_POR_SECCION = 7;                 // igual que en la sala 3D
    var PORTADA_AUDIO = 'assets/images/registro-sonoro.png';   // lo que se cuelga cuando un audio no trae imagen
    var avisos = [];
    function avisar(donde, texto) { avisos.push('• ' + donde + ': ' + texto); }
    function limpio(t) { return typeof t === 'string' ? t.replace(/\s+/g, ' ').trim() : t; }
    function vacio(t) { return t == null || String(t).trim() === ''; }
    function esEjemplo(t) { return typeof t === 'string' && /^\s*A qué se dedicó\s*\(ej/i.test(t); }
    function ruta(carpeta, archivo) {
        if (vacio(archivo)) return '';
        archivo = String(archivo).trim();
        if (/^(https?:)?\/\//i.test(archivo) || archivo.indexOf('/') >= 0) return archivo;   // ya es una ruta completa
        carpeta = carpeta || '';
        return carpeta + (carpeta && !/\/$/.test(carpeta) ? '/' : '') + archivo;
    }
    /* Copia los campos opcionales que existan (sin los que ya se tradujeron) */
    /* Imagen sencilla de una placa (SVG) para las páginas que no son la sala 3D.
       En la sala 3D, sala-3d.js la cambia por una placa dibujada con más detalle. */
    function svgPlaca(nombre, anio, rol) {
        function x(t) { return String(t || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
        var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">' +
            '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9cf8e"/><stop offset=".5" stop-color="#c79a4a"/><stop offset="1" stop-color="#9c7130"/></linearGradient></defs>' +
            '<rect width="900" height="1125" fill="#3a2414"/><rect x="40" y="40" width="820" height="1045" rx="18" fill="url(#g)"/>' +
            '<rect x="70" y="70" width="760" height="985" rx="10" fill="none" stroke="#5a3c17" stroke-width="3"/>' +
            '<text x="450" y="520" text-anchor="middle" font-family="Georgia, serif" font-size="64" font-weight="600" fill="#2b1a08">' + x(nombre) + '</text>' +
            '<text x="450" y="600" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="40" fill="#4a3112">' + x(anio) + '</text>' +
            '<text x="450" y="680" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" letter-spacing="5" fill="#4a3112">' + x(String(rol || '').toUpperCase()) + '</text></svg>';
        return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    function extras(origen, destino, omitir) {
        Object.keys(origen).forEach(function (k) {
            if (omitir.indexOf(k) < 0 && !vacio(origen[k]) && !(k in destino)) destino[k] = origen[k];
        });
        if (origen.audio && !destino.audioUrl) destino.audioUrl = origen.audio;
        return destino;
    }

    var salas = (datos.salas || []).map(function (sala) {
        var donde = 'Sala ' + sala.id;
        var cf = sala.carpetaFotos || '', cv = sala.carpetaVideos || cf, ca = sala.carpetaAudios || cf;
        var elementos = [], usados = {}, archivos = {};
        var infoSecciones = {}, epocas = {}, participantes = [], seccionCreditos = 0, puntoCreditos = '';   // secciones sin personaje y placa de créditos
        /* RECUENTO (salas 2 y 3): si ninguna sección tiene personaje, cada sección ocupa solo los lugares
           que trae y la siguiente empieza justo después (sin huecos de 7 en 7) */
        var porTemas = !(sala.unir && sala.unir.length) && (sala.secciones || []).length > 0 &&
            !(sala.secciones || []).some(function (s) { return s && s.personaje; });
        var sigLugar = 0;                                  // último lugar de foto ocupado (solo en salas por temas)
        /* ESPACIOS QUE NO EXISTEN EN EL MODELO (campo "saltar" de la sala): la numeración de la sala
           sigue seguida (1, 2, 3…) pero las obras se cuelgan en los empties de Blender brincando esos
           números. Con saltar: [6], la sección 6 de la sala usa Punto_cuadro43…49, Punto_video7 y
           Punto_cuadro_personaje7, y así las siguientes. */
        var saltar = (sala.saltar || []).map(Number).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
        function aModelo(v) { var x = v; saltar.forEach(function (s) { if (x >= s) x++; }); return x; }      // número de la sala → número en Blender
        function aSala(m) { return m - saltar.filter(function (s) { return s < m; }).length; }              // número en Blender → número de la sala
        function lugarSeguido() { return 'cuadro' + (++sigLugar); }

        function agregar(el, lugar) {
            if (vacio(el.url)) { avisar(lugar, 'no tiene archivo; no se mostrará.'); return; }
            /* en las salas por temas el lugar automático se reparte en la sala 3D: solo se revisan los escritos a mano */
            if (!porTemas || el.puntoFijo) {
                if (usados[el.punto]) avisar(lugar, 'usa el mismo lugar ("' + el.punto + '") que ' + usados[el.punto] + '.');
                usados[el.punto] = lugar;
            }
            if (el.tipo !== 'personaje' && !el.esPlaca && !(el.tipo === 'audio' && el.url === PORTADA_AUDIO)) {
                if (archivos[el.url]) avisar(lugar, 'usa el mismo archivo que ' + archivos[el.url] + ' (' + el.url.split('/').pop() + ').');
                else archivos[el.url] = lugar;
            }
            if (reservadaActual) el.reservada = true;   /* dic. 2026: memoria resguardada (sus imágenes se ven veladas) */
            elementos.push(el);
        }

        /* Espacios de la sala: cada sección ocupa uno (7 lugares de foto + 1 pantalla),
           salvo las que se unen y comparten varios (campo "unir" de la sala). */
        var bloques = {}, enBloque = {};
        (sala.unir || []).forEach(function (u, k) {
            var secs = ((u && u.secciones) || []).map(Number).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
            var esp = ((u && u.espacios) || []).map(Number).filter(function (x) { return x > 0; });
            if (!secs.length || !esp.length) { avisar(donde + ', unir ' + (k + 1), 'escribe "secciones" y "espacios", por ejemplo { secciones: [7, 8, 9], espacios: [7, 8] }.'); return; }
            var b = { cuadros: [], videos: [], esp: esp, secciones: secs, fin: Math.max.apply(null, esp), sigFoto: 0, sigVideo: 0 };
            esp.forEach(function (e) {
                var em = aModelo(e);
                for (var q = 1; q <= FOTOS_POR_SECCION; q++) b.cuadros.push('cuadro' + ((em - 1) * FOTOS_POR_SECCION + q));
                b.videos.push('video' + em);
            });
            bloques[secs[0]] = b;
            secs.forEach(function (x) { enBloque[x] = b; });
        });
        var espacioSig = 1, reservadaActual = false;

        (sala.secciones || []).forEach(function (sec, i) {
            var n = i + 1, aqui = donde + ', sección ' + n;
            var bloque = enBloque[n] || null, espacio = 0;
            if (bloque) { if (bloques[n]) espacioSig = bloque.fin + 1; }
            else espacio = espacioSig++;
            /* número de sección que se ve en la sala = su espacio.
               En un grupo: cada integrante toma un espacio del grupo, en orden. */
            var seccionVisible = bloque ? bloque.esp[Math.min(bloque.secciones.indexOf(n), bloque.esp.length - 1)] : espacio;
            /* dic. 2026: época de la sección (para la ropa de los visitantes de la sala 3D): epoca: 1950 o "años 50" */
            if (sec.epoca != null && sec.epoca !== '') epocas[seccionVisible] = sec.epoca;
            function espacioDe(lugar) {
                if (porTemas) return seccionVisible;      // la sección es la de data.js, no la de 7 en 7
                var m = /^cuadro(\d+)$/.exec(lugar || ''); if (m) return aSala(Math.ceil(parseInt(m[1], 10) / FOTOS_POR_SECCION));
                m = /^video(\d+)$/.exec(lugar || ''); if (m) return aSala(parseInt(m[1], 10));
                return seccionVisible;
            }
            var em = aModelo(espacio);                    // el mismo espacio, con el número que tiene en Blender
            sec = sec || {};
            reservadaActual = sec.reservada === true;

            if (sec.personaje) {
                var p = sec.personaje;
                var per = {
                    tipo: 'personaje', punto: p.punto || 'personaje' + aModelo(n), seccion: seccionVisible, nombre: limpio(p.nombre), vida: limpio(p.vida),
                    url: ruta(cf, p.foto || p.url), semblanza: p.semblanza
                };
                if (!vacio(p.rol) && !esEjemplo(p.rol)) per.rol = limpio(p.rol);
                if (vacio(p.nombre)) avisar(aqui, 'el personaje no tiene nombre.');
                if (vacio(p.semblanza)) avisar(aqui, 'el personaje no tiene semblanza.');
                agregar(extras(p, per, ['foto', 'url', 'rol', 'nombre', 'vida', 'audio', 'punto']), aqui + ', personaje');
            } else if (!vacio(sec.nombre)) {
                /* sección sin personaje (p. ej. "Salud" o "La Preciosa Sangre de Cristo"): su nombre y descripción
                   se usan en el letrero, el plano y el rótulo de la sala 3D */
                infoSecciones[seccionVisible] = { nombre: limpio(sec.nombre), descripcion: limpio(sec.descripcion) };
                /* texto introductorio de la sección: va en una cédula en el muro (escena/cedulas-de-muro.js) */
                if (sec.introduccion) infoSecciones[seccionVisible].introduccion = sec.introduccion;
                /* orden a mano de la sección (sala 3D: carga/carga-por-zonas.js) */
                if (sec.ordenPuntos) infoSecciones[seccionVisible].ordenPuntos = sec.ordenPuntos;
                if (sec.lugares) infoSecciones[seccionVisible].lugares = sec.lugares;
            } else avisar(aqui, 'no tiene personaje ni nombre de sección.');

            /* sección de créditos: la lista de personas participantes de la sala */
            if (Array.isArray(sec.participantes)) {
                if (seccionCreditos) avisar(aqui, 'ya hay otra sección con "participantes" en esta sala; se juntan en la misma placa.');
                else { seccionCreditos = seccionVisible; if (!vacio(sec.punto)) puntoCreditos = String(sec.punto).trim(); }
                sec.participantes.forEach(function (q) {
                    if (q && !vacio(q.nombre)) participantes.push({ nombre: limpio(q.nombre), rol: limpio(q.rol) || '' });
                });
            }

            /* "video" (uno) o "videos" (varios: [ {…}, {…} ]). Del segundo en adelante, si la sección no es
               de un grupo ("unir"), escribe su pantalla con "punto" (p. ej. punto: "video2"); la sección
               del recorrido sigue siendo la de esta sección. */
            var listaVideos = Array.isArray(sec.videos) ? sec.videos.filter(Boolean) : (sec.video ? [sec.video] : []);
            listaVideos.forEach(function (v, iv) {
                var lugarVideo = 'video' + em;
                if (bloque) {
                    lugarVideo = bloque.videos[bloque.sigVideo++];
                    if (!lugarVideo && !v.punto) avisar(aqui, 'el grupo ya no tiene pantallas libres para este video (tiene ' + bloque.videos.length + ').');
                }
                /* dic. 2026: del 2.º video en adelante, sin "punto", se acomoda en un lugar libre de su sección. Antes se le
                   daba la pantalla del número de la sección (p. ej. video3), que ya era de otro video: salía el aviso
                   «Punto_video3 ya está ocupado» aunque al final quedaba bien. Para una pantalla fija: punto: "video4". */
                if (!bloque && iv > 0 && vacio(v.punto)) lugarVideo = null;
                var vid = {
                    tipo: 'video', punto: v.punto || lugarVideo, seccion: espacioDe(bloque ? lugarVideo : 'video' + em), titulo: limpio(v.titulo), anio: limpio(v.anio),
                    url: v.url ? String(v.url).trim() : ruta(cv, v.archivo), descripcion: v.descripcion
                };
                if (!vacio(v.punto)) vid.puntoFijo = true;
                agregar(extras(v, vid, ['archivo', 'url', 'titulo', 'anio', 'audio', 'punto']), aqui + ', video' + (listaVideos.length > 1 ? ' ' + (iv + 1) : ''));
            });

            var fotos = sec.fotos || [];
            if (!bloque && !porTemas && fotos.length > FOTOS_POR_SECCION) avisar(aqui, 'tiene ' + fotos.length + ' fotos y solo caben ' + FOTOS_POR_SECCION + '; las que sobran ocuparán lugares de la sección siguiente.');
            fotos.forEach(function (f, k) {
                var lugarFoto = porTemas ? (vacio(f.punto) ? lugarSeguido() : '') : 'cuadro' + ((em - 1) * FOTOS_POR_SECCION + k + 1);
                if (bloque) {
                    lugarFoto = bloque.cuadros[bloque.sigFoto++];
                    if (!lugarFoto && !f.punto) avisar(aqui + ', foto ' + (k + 1), 'el grupo ya ocupó sus ' + bloque.cuadros.length + ' lugares de foto; esta foto no se colgará.');
                }
                var img = {
                    tipo: 'imagen', punto: f.punto || lugarFoto, seccion: espacioDe(lugarFoto), titulo: limpio(f.titulo), anio: limpio(f.anio),
                    url: ruta(cf, f.foto || f.url), descripcion: f.descripcion
                };
                if (!vacio(f.punto)) img.puntoFijo = true;            // lo escribiste tú: la sala 3D lo respeta
                if (vacio(f.titulo)) avisar(aqui + ', foto ' + (k + 1), 'no tiene título.');
                agregar(extras(f, img, ['foto', 'url', 'titulo', 'anio', 'audio', 'punto']), aqui + ', foto ' + (k + 1));
            });

            /* Registros sonoros: ocupan los lugares de foto que siguen a las fotos */
            var audios = sec.audios || [];
            if (!bloque && !porTemas && fotos.length + audios.length > FOTOS_POR_SECCION && audios.length) avisar(aqui, 'entre fotos y audios suma ' + (fotos.length + audios.length) + ' y solo caben ' + FOTOS_POR_SECCION + '; los que sobran ocuparán lugares de la sección siguiente.');
            audios.forEach(function (a, k) {
                a = a || {};
                var lugarAudio = porTemas ? (vacio(a.punto) ? lugarSeguido() : '') : 'cuadro' + ((em - 1) * FOTOS_POR_SECCION + fotos.length + k + 1);
                if (bloque) {
                    lugarAudio = bloque.cuadros[bloque.sigFoto++];
                    if (!lugarAudio && !a.punto) avisar(aqui + ', audio ' + (k + 1), 'el grupo ya ocupó sus lugares de foto; este audio no se colgará.');
                }
                var sonido = a.url ? String(a.url).trim() : ruta(ca, a.archivo);
                if (vacio(sonido)) { avisar(aqui + ', audio ' + (k + 1), 'no tiene archivo de sonido; no se mostrará.'); return; }
                if (vacio(a.titulo)) avisar(aqui + ', audio ' + (k + 1), 'no tiene título.');
                var aud = {
                    tipo: 'audio', punto: a.punto || lugarAudio, seccion: espacioDe(lugarAudio), titulo: limpio(a.titulo), anio: limpio(a.anio),
                    url: vacio(a.imagen) ? PORTADA_AUDIO : ruta(cf, a.imagen), audioUrl: sonido, descripcion: a.descripcion
                };
                if (!vacio(a.punto)) aud.puntoFijo = true;
                agregar(extras(a, aud, ['archivo', 'url', 'imagen', 'titulo', 'anio', 'audio', 'punto']), aqui + ', audio ' + (k + 1));
            });

            /* Placas con nombre (personas que todavía no tienen foto, o pueblos con la lista de
               sus mujeres): ocupan los lugares de foto que siguen a las fotos y a los audios */
            var placas = (sec.placas || []).filter(function (q) { return q && !vacio(q.nombre); });
            var antes = fotos.length + audios.length;
            if (!bloque && !porTemas && antes + placas.length > FOTOS_POR_SECCION && placas.length) avisar(aqui, 'entre fotos, audios y placas suma ' + (antes + placas.length) + ' y solo caben ' + FOTOS_POR_SECCION + '; las que sobran ocuparán lugares de la sección siguiente.');
            placas.forEach(function (q, k) {
                var lugarPlaca = porTemas ? (vacio(q.punto) ? lugarSeguido() : '') : 'cuadro' + ((em - 1) * FOTOS_POR_SECCION + antes + k + 1);
                if (bloque) {
                    lugarPlaca = bloque.cuadros[bloque.sigFoto++];
                    if (!lugarPlaca && !q.punto) avisar(aqui + ', placa ' + (k + 1), 'el grupo ya ocupó sus lugares de foto; esta placa no se colgará.');
                }
                /* placa de PUEBLO: "mujeres" = los nombres que salen en la ficha al tocarla */
                var mujeres = Array.isArray(q.mujeres) ? q.mujeres.map(limpio).filter(function (m) { return !vacio(m); }) : null;
                var textoPlaca = q.descripcion;
                if (mujeres) {
                    var intro = vacio(q.descripcion) ? [] : (Array.isArray(q.descripcion) ? q.descripcion : [q.descripcion]);
                    /* pueblo sin nombres todavía: sale su mensaje ("descripcion"); si no trae, uno general */
                    textoPlaca = mujeres.length
                        ? intro.concat(['Mujeres que participaron en ' + limpio(q.nombre) + ':'], mujeres.map(function (m) { return '• ' + m; }))
                        : (intro.length ? intro : ['La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla.']);   /* texto de «pueblos sin investigación» */
                } else if (vacio(q.descripcion)) avisar(aqui + ', placa ' + (k + 1), 'la placa de ' + limpio(q.nombre) + ' no tiene descripción (qué hizo).');
                var pl = {
                    tipo: 'imagen', esPlaca: true, punto: q.punto || lugarPlaca, seccion: espacioDe(lugarPlaca),
                    titulo: limpio(q.nombre), anio: limpio(q.anio), rol: limpio(q.rol) || '',
                    tema: limpio(sec.nombre) || '',
                    url: svgPlaca(limpio(q.nombre), limpio(q.anio), limpio(q.rol)), descripcion: textoPlaca
                };
                if (mujeres) pl.mujeres = mujeres;
                if (!vacio(q.punto)) pl.puntoFijo = true;
                agregar(extras(q, pl, ['nombre', 'url', 'foto', 'titulo', 'anio', 'rol', 'audio', 'punto', 'mujeres']), aqui + ', placa ' + (k + 1));
            });
        });

        /* También se acepta la forma anterior: una lista "elementos" ya armada */
        (sala.elementos || []).forEach(function (el, k) { if (el) agregar(el, donde + ', elemento ' + (k + 1)); });

        var lista = {};
        Object.keys(sala).forEach(function (k) { if (k !== 'secciones' && k !== 'elementos') lista[k] = sala[k]; });
        lista.nombre = limpio(sala.nombre);
        lista.descripcion = limpio(sala.descripcion);
        lista.elementos = elementos;
        lista.totalSecciones = Math.max(0, espacioSig - 1);      // secciones que se ven en la sala (espacios)
        lista.infoSecciones = infoSecciones;
        lista.epocas = epocas;                                    // { 3: 1950 } época de cada sección (ropa de los visitantes)                      // { 3: { nombre: "Iglesia", descripcion: "…" } } secciones sin personaje
        lista.participantes = participantes;                      // personas de la placa de créditos
        if (seccionCreditos) lista.seccionCreditos = seccionCreditos;   // sección donde se cuelga la placa
        if (puntoCreditos) lista.puntoCreditos = puntoCreditos;         // y en qué Punto_cuadro (si lo escribiste)
        if (porTemas) {
            lista.secuencial = true;                              // la sala 3D cuelga las obras seguidas, sección tras sección
            lista.lugaresUsados = sigLugar;                       // cuántos lugares de foto ocupa la sala
        }
        return lista;
    });

    var ids = {};
    salas.forEach(function (s) { if (ids[s.id]) avisar('Sala ' + s.id, 'hay dos salas con el mismo id.'); ids[s.id] = true; });

    if (avisos.length && typeof console !== 'undefined') {
        console.warn('[Datos del museo] ' + avisos.length + (avisos.length === 1 ? ' cosa por revisar' : ' cosas por revisar') + ' en data.js:\n' + avisos.join('\n'));
    }

    var museo = { institucion: limpio(datos.institucion), tituloProyecto: limpio(datos.tituloProyecto), salas: salas, avisos: avisos };
    museo.nombreMuseo = limpio(datos.nombreMuseo) || '';      // nombre oficial del museo digital (como en el proyecto)
    museo.acervo = limpio(datos.acervo) || '';                // nombre oficial del acervo
    museo.municipios = datos.municipios || [];               // municipios del proyecto
    museo.glosario = datos.glosario || {};       // palabras del lugar que se pueden tocar en las fichas
    museo.equipo = Array.isArray(datos.equipo) ? datos.equipo : [];   // equipo de trabajo de los créditos (todas las salas)
    museo.apoyo = limpio(datos.apoyo) || '';                      // «Con el apoyo de» de los créditos (todas las salas)
    museo.marIA = limpio(datos.marIA) || '';                      // Mar con IA (opcional; vacío = apagado)
    museo.efemerides = Array.isArray(datos.efemerides) ? datos.efemerides : [];   // fechas del valle para el calendario de la sala
    /* Para consultar desde otros archivos:  museoData.sala(1)  →  la sala con id 1 */
    museo.sala = function (id) { for (var i = 0; i < salas.length; i++) if (String(salas[i].id) === String(id)) return salas[i]; return null; };
    if (typeof window !== 'undefined') window.museoData = museo;   // disponible para todos los archivos del sitio
    return museo;
}

/* ============================================================
   AQUÍ EMPIEZAN TUS DATOS
   ============================================================ */
const museoData = crearMuseo({
    institucion: "Fundación Xilu Xahui y Fundación FADIS - FOCINE 2026",
    tituloProyecto: "Preservación de la Memoria Cinematográfica y Audiovisual del Valle de Teotihuacán",
    /* Nombres oficiales, tal como aparecen en el Anexo 6 (descripción del proyecto) */
    nombreMuseo: "Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán",
    acervo: "Acervo Audiovisual Regional del Valle de Teotihuacán",
    municipios: ["Teotihuacán", "San Martín de las Pirámides", "Acolman", "Otumba", "Axapusco", "Nopaltepec", "Temascalapa", "Tecámac"],

    /* EQUIPO DE TRABAJO: sale en los créditos de TODAS las salas, igual que en la sala 3
       (cada cargo con sus personas; "nombre" puede ser un texto o una lista de nombres).
       Si cambias aquí un nombre, cámbialo también en la sala 3 (muroNombres → equipo). */
    equipo: [
        { cargo: "Coordinación de investigación", nombre: ["Carlos Valentín González Pérez", "Denisse Aurea Gayosso Santos"] },
        { cargo: "Coordinación de diseño y programación del museo", nombre: ["Armando Alberto Armendariz Cruz"] },
        { cargo: "Coordinación de apoyo técnico", nombre: ["Beatriz Adriana Correa Juarez", "Diana Laura Mestre Velázquez", "Diana Paola Badillo Villeda", "Karen Michelle Mendoza Pascual", "Ingrid Jaqueline Navarrete Piña", "Jetzemani Monserratt Ortiz Jimenez", "Angel Roman Jimenez Bravo", "Alejandro Edilberto Fernández Téllez", "Erika Rojas Navarro", "Aisha Hernández Barragán"] },
        { cargo: "Dirección de diseño de proyectos", nombre: ["Alejandro Suarez Camargo"] },
        { cargo: "Dirección de finanzas, emprendimiento y coordinación de producción de proyectos", nombre: ["Cecilia Terrones Quiroz"] },
        { cargo: "Dirección de administración, recursos humanos y crecimiento", nombre: ["Diana Laura Terrones Quiroz"] },
        { cargo: "Dirección de ejecución de proyectos", nombre: ["Ana Karen González Pérez"] }
    ],
    /* MAR CON INTELIGENCIA ARTIFICIAL (opcional): si un día tienen un servidor que conteste preguntas,
       escribe aquí su dirección. Mar le manda {pregunta, pagina, sala} y espera {respuesta: "texto"}.
       Solo se usa cuando Mar no sabe la respuesta. Vacío = apagado (Mar funciona sola, sin internet). */
    marIA: "",

    /* «Con el apoyo de» al final de los créditos de todas las salas */
    apoyo: "Proyecto realizado con el apoyo del Instituto Mexicano de Cinematografía (Imcine), a través del Programa de Fomento al Cine Mexicano (Focine).",

    /* PALABRAS DEL LUGAR (glosario)
       ⚠ REVISAR: estas definiciones son un punto de partida general, escritas para que
       veas cómo funciona. Cámbialas por las palabras y explicaciones de la Fundación,
       con la manera en que se dicen aquí en el valle. */
    glosario: {
        "jagüey": "Depósito o pequeña presa de tierra donde se junta el agua de lluvia para el ganado y el riego.",
        "adobe": "Bloque de barro mezclado con paja y secado al sol; con él se levantaban casas y bardas.",
        "rebozo": "Prenda larga de tela que las mujeres llevan sobre los hombros o el pecho; también sirve para cargar.",
        "cacique": "Persona con mucho poder en un pueblo o región, que influye en su vida política y económica.",
        "metate": "Piedra plana sobre la que se muele el maíz, el chile u otros granos con otra piedra llamada mano.",
        "náhuatl": "Lengua originaria de México, hablada desde antes de la llegada de los españoles; de ella vienen muchos nombres del valle.",
        "cronista": "Persona que investiga, escribe y da a conocer la historia de un pueblo o municipio.",
        "amanteca": "Artesanos mexicas que hacían objetos y prendas con plumas de aves.",
        "arte plumario": "Técnica que forma imágenes y objetos con plumas de aves; viene de tiempos prehispánicos.",
        "rarámuri": "Pueblo originario de la Sierra Tarahumara, en Chihuahua; también se le conoce como tarahumara.",
        "Huasteca": "Región del oriente de México que abarca partes de Hidalgo, Veracruz, San Luis Potosí, Tamaulipas, Puebla y Querétaro.",
        "matria": "Manera de llamar a la tierra natal, al lugar de origen, en lugar de «patria».",
        "axis mundi": "Expresión en latín que significa «eje del mundo»: el lugar que se siente como centro de todo.",

        /* Sala 3 · Participación histórica de las mujeres: palabras marcadas en azul en el documento
           «TEXTOS PARA LA SALA DE LAS MUJERES», con la definición de su comentario */
        "manivela": "Pieza mecánica con forma de brazo o palanca que se gira con la mano o con un motor para hacer funcionar una máquina.",
        "palpación": "Acto de tocar y presionar suavemente el cuerpo con las manos y los dedos para detectar músculos tensos, nervios encimados, empacho o huesos fuera de su lugar antes de empezar a dar el masaje para acomodarlos.",
        "fisura": "Grieta o quebradura muy fina en un hueso que no llega a romperlo por completo.",
        "susto": "Malestar físico y emocional causado por una impresión muy fuerte, un accidente, una caída o un miedo repentino; se cree que el impacto altera el espíritu o la energía de la persona, provocando debilidad, falta de apetito, insomnio y nerviosismo.",
        "mal de ojo": "Malestar causado de forma involuntaria (o por envidia) por la mirada intensa o pesada de una persona hacia otra (especialmente hacia niños pequeños), lo que provoca fiebre, llanto constante, dolor de cabeza y vómito.",
        "mollera sumida": "Padecimiento infantil que ocurre cuando la parte blanda superior de la cabeza se hunde hacia adentro, generalmente por una caída, un movimiento brusco o deshidratación.",
        "cuajo": "Forma popular de llamar al estómago (especialmente a la «boca del estómago») y al sistema digestivo; se refiere al punto donde se acumulan los malestares como los cólicos o la comida «pegada», y se dice que está caído, inflamado o revuelto.",
        "empacho": "Malestar digestivo que ocurre cuando se ingiere un alimento y este se queda en las paredes del estómago o del intestino, provocando dolor de panza, falta de apetito, náuseas, diarrea o estreñimiento.",
        "sacramento": "Ritos sagrados como el bautizo, la confirmación, la primera comunión o el matrimonio, que marcan las etapas principales de la vida espiritual de una persona.",
        "eclesiástica": "Eclesiástico: todo aquello que pertenece o está directamente relacionado con la Iglesia, sus autoridades, sus templos, sus normas oficiales y sus ceremonias formales.",
        "eclesiástico": "Todo aquello que pertenece o está directamente relacionado con la Iglesia, sus autoridades, sus templos, sus normas oficiales y sus ceremonias formales.",
        "roles de género": "Conjunto de tareas, comportamientos, responsabilidades y formas de vestir o actuar que una sociedad considera propios o esperados para las mujeres y para los hombres.",
        "roles": "Roles de género: conjunto de tareas, comportamientos, responsabilidades y formas de vestir o actuar que una sociedad considera propios o esperados para las mujeres y para los hombres.",
        "estereotipos de género": "Prejuicios o creencias sobre cómo deben ser, sentir o comportarse las mujeres y los hombres simplemente por su sexo.",
        "itinerante": "Algo que no tiene un lugar fijo, sino que va de un sitio a otro, recorriendo distintas casas, barrios o comunidades.",
        "software": "Parte digital de una computadora, celular o cualquier dispositivo electrónico: son todos los programas, aplicaciones y sistemas operativos que le dan instrucciones al equipo para que funcione y te permiten hacer tareas específicas.",

        /* Sala 2 · Sección 3 · La Preciosa Sangre de Cristo: palabras con su definición en los comentarios del documento
           «Texto explica preciosa sangre» (también se marcan en plural: espigas, ejidatarios, fiscalías…) */
        "espiga": "Parte superior del tallo de plantas como el trigo, la cebada o el maíz.",
        "ejidatario": "Habitantes de una comunidad que tienen el derecho legal de trabajar, cuidar y aprovechar una parcela de tierra dentro de un ejido.",
        "ejidataria": "Ejidataria, ejidatario: habitantes de una comunidad que tienen el derecho legal de trabajar, cuidar y aprovechar una parcela de tierra dentro de un ejido.",
        "Corpus Christi": "Fiesta católica que celebra el que Jesús está presente en el pan y el vino que se usan en la misa.",
        "fiscalía": "En el contexto de la organización religiosa y comunitaria, una fiscalía es un grupo de personas voluntarias y elegidas por la propia comunidad que se encarga de gestionar actividades en apoyo a la comunidad.",
        "mayordomía": "Cargo tradicional, honorífico y rotativo mediante el cual un grupo de personas asumen voluntariamente la responsabilidad de organizar, financiar y coordinar una festividad religiosa, el culto a una imagen sagrada o una ceremonia patronal durante generalmente un año."
    },

    /* EFEMÉRIDES DEL VALLE (el calendario colgado en la sala)
       El calendario de la casa muestra la fecha de hoy. Si hoy coincide con una de estas
       fechas, la escribe debajo del número; si no, pone la costumbre del mes (siembra,
       cosecha, fiestas). Formato:  { fecha: "MM-DD", anio: "1987", texto: "Lo que pasó." }
       ⚠ REVISAR: es solo un ejemplo para que veas cómo funciona. Agrega las fechas de la
       Fundación (con su fuente) y quita o corrige las que no estén confirmadas. */
    efemerides: [
        { fecha: "12-11", anio: "1987", texto: "La UNESCO inscribe la Zona de Monumentos Arqueológicos de Teotihuacán en la Lista del Patrimonio Mundial." }
    ],

    salas: [
        {
            id: 1,
            nombre: "Referentes Culturales del Valle de Teotihuacán.",
            descripcion: "Registros audiovisuales y fotográficos de principios del siglo XX.",
            carpetaFotos: "assets/images/Imagenes/Alejandro/",
            carpetaVideos: "assets/video/Alejandro/",

            /* INTRODUCCIÓN Y CIERRE DE LA SALA
               ⚠ Pega aquí tus dos textos: cada párrafo entre comillas y separado por coma.
               Cambia o borra los títulos y la firma si no los necesitas. */
            introduccion: {
                titulo: "Referentes culturales del Valle de Teotihuacán",
                texto: [
                    "Te damos la bienvenida a la sala 1 “Personas referentes culturales”, del Museo Virtual del Valle de Teotihuacán, un espacio construido desde la memoria y la resistencia comunitaria.",
                    "Esta sala reúne y reconoce las trayectorias de diez hombres a quienes hemos nombrado Personas referentes culturales, por su dedicación a investigar, preservar y difundir la historia, las tradiciones y las expresiones culturales de sus localidades o municipios, a través de la historia local, las artes y los museos comunitarios. Sus iniciativas nacen de la pasión y el arraigo a su identidad, así como de la voluntad de contribuir a sus comunidades, incluso frente a la falta de recursos, reconocimiento y respaldo institucional. Este trabajo no se construye en solitario: detrás de cada historia hay otras personas que comparten sus saberes, recuerdos, fotografías y experiencias, haciendo de cada iniciativa un esfuerzo colectivo por mantener viva la memoria.",
                    "Reconocemos que este recorrido ofrece apenas una mirada de la riqueza cultural del Valle de Teotihuacán, pues no comprende a todas las comunidades del territorio ni agota las aportaciones de las mujeres y las disidencias.",
                    "Te invitamos a explorar a fondo cada uno de los espacios de la sala, reconocer el esfuerzo silencioso que se refugia en cada rincón, dialogar y respetar los testimonios aquí reflejados, para finalmente preguntarte a cada paso de tu recorrido:",
                    "¿Cómo podemos unir esfuerzos para preservar y compartir la riqueza cultural de nuestros territorios?",
                    "Esta sala del Museo virtual forma parte del proyecto “Preservación de la Memoria Cinematográfica y Audiovisual del Valle de Teotihuacán”, que es posible gracias al apoyo de la Secretaría de Cultura del Gobierno de México, a través del programa Fomento al Cine Mexicano (FOCINE)."
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true   /* al final salen el logo de la fundación y el de Cultura · Imcine · Focine con su leyenda */
            },
            cierre: {
                titulo: "La memoria sigue viva",
                texto: [
                    "Las experiencias que reúne esta sala nos invitan a valorar el trabajo que hay detrás de cada iniciativa cultural y, si alguna despierta nuestro interés, acercarnos a quienes la impulsan, conocer sus proyectos y explorar nuevas posibilidades de colaboración y apoyo. Pero también pueden inspirarnos a emprender nuestros propios proyectos de investigación y rescate cultural en nuestras comunidades: indagar en su historia, recuperar testimonios, reunir fotografías y documentar aquellas expresiones culturales que merecen ser compartidas. ",
                    "Aquí se encuentra una muestra del trabajo que hombres realizan para impulsar la cultura en sus comunidades, sin embargo, la vida cultural de nuestros territorios es mucho más amplia. Vale la pena preguntarnos qué iniciativas, espacios y procesos se construyen desde las experiencias y aportaciones de las mujeres, las personas jóvenes, las personas adultas mayores, las personas de la comunidad LGBT+ y las personas con discapacidad. ¿Qué historias tienen por contar y qué podemos hacer para que sus voces, proyectos y contribuciones también sean reconocidos? Ampliar nuestra mirada implica acercarnos a esas experiencias y dar lugar a toda la diversidad de personas que construyen la cultura.",
                    "Detrás de cada imagen, testimonio y archivo reunido en esta muestra, late la entrega colectiva de quienes creemos que recordar es también un acto de resistencia y cariño hacía nuestro territorio, esta sala se levantó gracias al diálogo generoso, la sensibilidad y el trabajo incansable de nuestros equipos de investigación, creación, gestión, apoyo técnico y a nuestras personas aliadas comunitarias que apostaron por encender una luz contra el olvido."
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true
            },
            /* DÓNDE VAN LAS CARTAS (coordenadas del plano de la sala, en el mapa):
               · recepcion: true = un mostrador de recepción de la época pegado al muro, con la vitrina de
                 la carta metida en la cubierta y una persona que atiende (en la bienvenida la recepcionista;
                 en la despedida el archivista). x, z = el muro donde va; mirar = hacia dónde ve el
                 mostrador, en grados (0 = hacia +z del mapa, 90 = hacia +x).
                 El mueble se acomoda solo sobre ese muro: muro parejo detrás (sin puertas), piso libre,
                 espacio al frente para leer, lejos del lugar donde apareces y sin tapar ningún cuadro,
                 video ni maqueta. Si el plano del recorrido está en ese muro, el plano sube arriba del
                 mostrador. Opcional: figura: false (sin persona) · figuraLado: "izquierda".
               · Sin recepcion: "aparicion" o { x, z } pone solo la vitrina en el lugar libre más cercano.
               Si el modelo trae los empties "Punto_carta" y "Punto_carta_cierre", esos mandan (solo vitrina). */
            cartas: {
                /* fija y a lo largo de TODO el muro del oeste, de la puerta a la esquina. Quien atiende va
                   del lado de la puerta ("derecha") y el plano del recorrido queda colgado en el muro,
                   arriba de la otra parte del mostrador (ver "plano" abajo) */
                introduccion: { recepcion: true, x: -6.9, z: 4.35, mirar: 90, largo: 9.4, fijo: true, figuraLado: "derecha" },
                /* la despedida va en el cuarto del fondo (la SALA DE DESPEDIDA, abajo): pegada al muro
                   del oeste, frente a la puerta y mirando hacia ella */
                /* centrada: fija frente a la puerta y a la alfombra roja (z de la puerta = -24.05); un poco
                   separada del muro para no chocar con el marco abocinado de la ventana */
                cierre:       { recepcion: true, x: -30.4, z: -24.05, mirar: 90, fijo: true, largo: 4.4, adelante: 0.32 }
            },

            /* SALA DE DESPEDIDA: el cuarto que está detrás de la última sección (Museo.glb).
               Se adorna solo como el final del recorrido (escena/sala-de-despedida.js): alfombra roja
               al mostrador de la carta de despedida, un pequeño cine con «Fin», muro de agradecimientos
               con los logos, libro de visitas, marquesinas sobre la puerta y papel picado.
               x = [muro oeste, muro este] · z = [muro norte, muro sur] (las caras de adentro, en el plano)
               puertaZ = el centro de la puerta (en el muro del este) · grosorMuro = grosor de ese muro.
               Opcionales: titulo y texto (muro de agradecimientos) · pantalla (la palabra de la pantalla). */
            /* PLANO DEL RECORRIDO: integrado a la recepción de introducción, en el muro arriba del
               mostrador (sin mover el empty en Blender). y = altura de su centro */
            plano: { z: 3.9, y: 4.75, ancho: 3.2, alto: 3.2 },

            /* SALA DE BIENVENIDA: el cuarto de la recepción de introducción (Museo.glb), adornado como
               el vestíbulo de un cine de época (escena/sala-de-bienvenida.js): marquesina colgante,
               alfombra roja con tapete, carteles de la sala, claqueta, cámara antigua, latas de película,
               lámparas colgantes, papel picado y macetas.
               x = [muro oeste, muro este] · z = [muro norte, muro sur] (las caras de adentro)
               entradaZ = centro de la puerta del este · pasoX = centro de las puertas norte y sur */
            bienvenida: {
                x: [-7.03, 4.04],
                z: [-4.19, 9.78],
                entradaZ: 3.05,
                pasoX: -1.45,
                /* los paños de ADOBE de los muros norte y sur (entre los postes de madera, arriba del
                   zoclo de piedra y abajo de la viga): ahí van los carteles */
                adobe: { oeste: [-6.85, -3.95], este: [0.95, 4.0], y: [1.75, 6.55], fondoNorte: -4.38, fondoSur: 9.96 }
            },

            despedida: {
                x: [-31.13, -23.33],
                z: [-33.51, -19.25],
                puertaZ: -24.05,
                grosorMuro: 0.39,
                titulo: "Gracias por tu visita"
            },

            /* Las secciones 7, 8 y 9 (Colectivo Buscando Nuestras Raíces) comparten las vitrinas
               y la pantalla de los espacios 7 y 8: hasta 14 fotos y 2 videos. En la sala se ven
               como "Secciones 7 y 8". Enrique (10.º en esta lista) es la Sección 9: usa sus
               7 vitrinas y su pantalla, junto a su retrato. */
            unir: [
                { secciones: [7, 8, 9], espacios: [7, 8] }
            ],

            /* La sección 6 ya no existe en Museo.glb (no hay Punto_cuadro36…42, Punto_video6 ni
               Punto_cuadro_personaje6). Con saltar: [6] la sala se numera 1 a 9 y cada sección
               se cuelga en sus empties de siempre:
                   Sección 6 (Daniel)        → Punto_cuadro43…49 · Punto_video7 · personaje7
                   Secciones 7 y 8 (colectivo) → Punto_cuadro50…63 · "Punto_video8 y 9" · personaje8, 9 y 10
                   Sección 9 (Enrique)       → Punto_cuadro64…70 · Punto_video10 · personaje11
               Si algún día renumeras los empties en Blender sin el hueco, borra esta línea. */
            saltar: [6],

            /* RUTAS POR TEMA
               ⚠ REVISAR: son dos ejemplos para que veas cómo funciona, armados con obras que
               ya tienes. Cambia los nombres, las descripciones y las obras como prefieran. */
            rutas: [
                {
                    nombre: "La vida diaria en el valle",
                    descripcion: "Casas, ropa y costumbres de principios del siglo XX.",
                    obras: ["Señor y señora Arroyo", "Vestimenta rural de la epoca", "Barda de Adobe", "Serenata", "La Iglesia y el jagüey"]
                },
                {
                    nombre: "Colectivo Buscando Nuestras Raíces",
                    descripcion: "Las tres personas que integran el colectivo.",
                    obras: ["David Cabral Ávila", "Marco Romo Quezada", "Héctor Romo Quezada"]
                }
            ],

            secciones: [
                // ───────── SECCIÓN 1 ─────────   Bloque I · Las voces fundadoras
                {
                    /* MEMORIA RESGUARDADA (dic. 2026): la sección sigue en el museo (nombre, semblanza, textos), pero su
                       retrato, sus fotos y su video se ven VELADOS (borrosos) en la sala 3D, en las fichas y en las
                       galerías, con el letrero «Imagen resguardada». Para que vuelvan a verse normales: quita esta línea. */
                    reservada: true,
                    personaje: {
                        nombre: "José Cirilo Morales Ramírez",
                        vida: "1943",
                        rol: "Investigador y promotor de la lengua náhuatl",
                        nacimiento: "Julio de 1943",
                        origen: "Polintotla, Tianguistengo, Huasteca Hidalguense",
                        foto: "assets/images/Imagenes/Seccion 1/foto1-1.webp",
                        semblanza: [
                            "En julio de 1943, bajo el signo calendárico Chiknawi Akatl —Nueve Carrizo—, nació José Cirilo Morales Ramírez en Polintotla, municipio de Tianguistengo, en la Huasteca Hidalguense. En su casa comenzó una formación que no ocurría en los libros: su madre le transmitió el náhuatl como lengua materna, mientras su padre le enseñó las primeras letras en español antes de que ingresara a la escuela. Después vinieron distintos internados y, con ellos, una vida que poco a poco se trasladó hacia la Ciudad de México, donde desarrolló buena parte de su trayectoria académica y laboral. Sin embargo, aquella primera experiencia de crecer entre palabras de distintos lugares permanecería como una raíz que años después encontraría un nuevo lugar para echarse a andar.",
                            "Tras los sismos de 1985, llegó a Tecámac en 1987 y adquirió un terreno en la zona limítrofe entre San Jerónimo Xonacahuacan y Santo Domingo Ajoloapan, cerca del panteón de Santo Domingo. Allí construyó su hogar definitivo. Desde entonces, los caminos, tianguis y andadores del municipio se volvieron parte de su vida cotidiana durante casi cuatro décadas. Sus raíces estaban en la sierra hidalguense, pero fue en Tecámac donde encontró el lugar para dedicar sus conocimientos a una preocupación que sigue vigente: que el náhuatl y la historia de los pueblos originarios de la zona no se pierdan entre el crecimiento urbano y la globalización.",
                            "Su labor docente comenzó en la Casa de Cultura de Ojo de Agua y, desde 2006, continuó en la Casa de Tecámac Centro, donde durante casi veinte años compartió conocimientos de lengua náhuatl. Cuando ese espacio cerró temporalmente por trabajos de mantenimiento, Cirilo no dejó de enseñar; buscó otros lugares y formas de encontrarse con quienes querían aprender. En San Jerónimo también decidió poner parte de su acervo personal al alcance de la comunidad: donó su colección de mapas prehispánicos de la República y compartió sus láminas manuscritas con la numeración vigesimal hasta el 1000 en náhuatl. Para él, conservar el conocimiento no parece tener sentido cuando permanece guardado; su valor aparece cuando puede ser escuchado y aprendido por otras personas.",
                            "Conocido cariñosamente como Acatzin, sostiene su trabajo desde el orgullo de pertenecer a un pueblo originario y desde la voluntad de compartir aquello que ha aprendido. Su trayectoria también está atravesada por una relación cotidiana con las personas jóvenes de Tecámac. Hay una motivación que resume esa esperanza: encontrarse frente a decenas de voces jóvenes que, con orgullo, responden “¡Somos Mexicanas!”. En esas palabras reconoce la posibilidad de que las nuevas generaciones crezcan sabiendo que sus raíces tienen un lugar y una historia que merece ser conocida.",
                            "La vida de José Cirilo Morales Ramírez transcurre así entre una lengua aprendida de su madre, un territorio que eligió como hogar y una decisión sostenida durante décadas: compartir antes que guardar. Su historia recuerda que una lengua no permanece viva únicamente porque exista en los libros, sino porque alguien la pronuncia, la enseña y encuentra a quién entregársela. Por eso, cada encuentro con quienes se acercan a aprender náhuatl representa también una oportunidad para que una parte de ese conocimiento continúe su camino. El Profe Cirilo sostiene que mientras haya personas dispuestas a aprender y reconocer sus orígenes, la palabra puede seguir viva."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=nFUht44WjAw",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    fotos: [
                        {
                            titulo: "El Profesor José Cirilo Morales Ramírez en el Aula",
                            anio: "1985 Aprox",
                            foto: "assets/images/Imagenes/Seccion 1/foto2.webp",
                            descripcion: "Fotografía documental del profesor José Cirilo Morales Ramírez durante una clase. Su gesto al explicar y la atención del grupo revelan el aula como un espacio de encuentro, donde la enseñanza se construye desde el diálogo y la cercanía."
                        },
                        {
                            titulo: "Ceremonia Cívica en el Patio Escolar",
                            anio: "2000 Aprox",
                            foto: "assets/images/Imagenes/Seccion 1/foto3.webp",
                            descripcion: "El patio, espacio abierto que articula la vida de la escuela, se convierte en escenario de un acto cívico. El estudiantado, formado frente al presídium, muestra cómo la disposición del lugar ordena la convivencia y acompaña la formación ciudadana de la comunidad."
                        },
                        {
                            titulo: "Ceremonia en la Cumbre: Comunidad y Paisaje",
                            anio: "2000 Aprox",
                            foto: "assets/images/Imagenes/Seccion 1/foto4.webp",
                            descripcion: "Registro de una ceremonia comunitaria en lo alto de un cerro. Las personas participantes se reúnen alrededor de sus ofrendas y convierten el paisaje en lugar de encuentro, donde la vida espiritual y el territorio se entrelazan."
                        },
                        {
                            titulo: "Mortero de Piedra",
                            anio: "2007",
                            foto: "assets/images/Imagenes/Seccion 1/foto5.webp",
                            descripcion: "Recipiente cóncavo labrado en piedra, destinado a moler y triturar semillas, pigmentos o remedios. Su forma, dictada por el material y por el uso, habla de una tecnología doméstica en la que herramienta, cocina y vida cotidiana formaban un mismo conjunto."
                        },
                        {
                            titulo: "Fragmentos de Cerámica Prehispánica",
                            anio: "2010",
                            foto: "assets/images/Imagenes/Seccion 1/foto6.webp",
                            descripcion: "Conjunto de tiestos reunidos en un recipiente de barro. Las huellas de modelado y de uso que conservan permiten leer la tradición alfarera de la región y el papel del barro como material esencial de la vida diaria."
                        },
                        {
                            titulo: "Reconocimiento a la Defensa de la Lengua Materna",
                            anio: "2013",
                            foto: "assets/images/Imagenes/Seccion 1/foto7.webp",
                            descripcion: "Entrega de un reconocimiento junto a un cartel del Catálogo de las Lenguas Indígenas Nacionales. La imagen celebra el trabajo comunitario por mantener viva la lengua materna y fortalecer la identidad cultural de quienes la hablan."
                        },
                        {
                            titulo: "El Profesor y la Memoria de la Piedra",
                            anio: "2025",
                            foto: "assets/images/Imagenes/Seccion 1/foto8.webp",
                            descripcion: "Imagen de la exposición homenaje en vida al profesor José Cirilo Morales Ramírez. Su mano sobre un antiguo muro de piedra resume una vida dedicada a reconocer, en los materiales y las construcciones del territorio, la huella de quienes lo habitaron."
                        }
                    ]
                },
                // ───────── SECCIÓN 2 ─────────
                {
                    personaje: {
                        nombre: "José Ovando Ramírez",
                        vida: "1948",
                        rol: "Profesor, licenciado, investigador, escritor de temas históricos y ex servidor público",
                        nacimiento: "16 de febrero de 1948",
                        origen: "Tlalpan, Ciudad de México",
                        foto: "assets/images/Imagenes/Seccion 2/foto.webp",
                        semblanza: [
                            "Nacido el 16 de febrero de 1948 en Tlalpan, Ciudad de México, José Ovando Ramírez llegó a Tecámac a mediados de la década de 1950, cuando su padre, integrante de las fuerzas armadas, fue comisionado a la Base Aérea Militar de Santa Lucía. Estudió la primaria en Reyes Acozac, la secundaria en Zumpango y la preparatoria en la ciudad de México, antes llamada D.F., durante los años sesentas.",
                            "Después de cursar la licenciatura en Derecho en la UNAM, orientó su formación hacia la educación: se graduó como Licenciado en Pedagogía y posteriormente obtuvo una Maestría en Investigación Educativa. Esta preparación acompañó una vida profesional dedicada principalmente a la enseñanza durante los años 1974-1988. Como profesor de educación secundaria y normal de Tecámac y San Juan Teotihuacán buscó acercar a las personas estudiantes a las ciencias sociales y al pensamiento crítico. Fue subdirector y director escolar en instituciones de Tecámac y sus alrededores. Años después, colaboró en dos periodos como secretario del ayuntamiento de Tecámac 1988-1993, en 1994-1996 se desempeñó como controlador municipal de Ecatepec, en el 2000 fue candidato a diputado local sin éxito, y desde ese mismo año fue oficial del registro civil de Tlalnepantla y Tecámac, hasta el año 2019 cuando se jubiló.",
                            "Su vínculo con el territorio se fue fortaleciendo a la par de su trayectoria profesional. Al haber crecido en la región, pudo observar de primera mano los cambios que experimentó la zona y las formas de vida de quienes la habitaban. Esta experiencia alimentó su necesidad de conservar los recuerdos y conocimientos que daban cuenta de esa transformación, lo que lo llevo a acercarse a investigar la historia de Tecámac, documentando los cambios a través de apuntes, fotografías, publicaciones hemerográficas y testimonios. En sus investigaciones ha recuperado aspectos de la vida cotidiana y la organización comunitaria de pueblos, fraccionamientos, entre ellos las formas en que las comunidades originarias se relacionaron y colaboraron con las transformaciones administrativas en el municipio. Estos hallazgos han dado lugar a diversas obras literarias que continúan desarrollándose hoy en día.",
                            "Ovando ha dejado su pluma plasmada en 20 obras que actualmente pueden ser adquiridas en la Cafeleria ubicada en calle soledad número 11 en Tecámac Centro. Actualmente mantiene la labor de investigación y divulgación a través del programa quincenal Charlas del profesor, transmitido por Utopía Radio TV, reforzando los lazos comunitarios con personas referentes culturales de la zona como, Enrique Duran, Nestor Granillo, Ricardo Gaymard, Magdalena Santana, Sunny Campa, entre otras personas.",
                            "Al final del día, el profesor Ovando sabe que el tiempo es corto y la vida se va en un suspiro. Frente a eso, su mayor pensamiento es que nuestro conocimiento sólo cobra valor cuando lo compartimos con más personas, su mensaje para las nuevas generaciones es una invitación muy clara: No olvidar sus raíces, seguirse preparando, abrazar la historia de su comunidad y salir a dejar su propia huella en el mundo."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=o6NHHnZHr8U",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Avenida 5 de Mayo: Eje Principal de Tecámac",
                            anio: "1960",
                            foto: "assets/images/Imagenes/Seccion 2/Foto7.webp",
                            descripcion: "Vista de la Avenida 5 de Mayo, vialidad principal de Tecámac, a inicios de la década de 1960. La traza de la calle y sus construcciones tradicionales muestran la fisonomía del centro del municipio antes de las grandes transformaciones urbanas de la segunda mitad del siglo XX."
                        },
                        {
                            titulo: "Cuidado Colectivo del Espacio Escolar",
                            anio: "1976",
                            foto: "assets/images/Imagenes/Seccion 2/foto2.webp",
                            descripcion: "Personal docente y estudiantado de la Escuela Secundaria N.° 103 de Tecámac trabajan juntos en el mantenimiento del mobiliario escolar. La imagen muestra cómo la conservación de los espacios educativos fue también una tarea compartida por la comunidad."
                        },
                        {
                            titulo: "Cabildos Abiertos: Participación Ciudadana y Rendición de Cuentas",
                            anio: "1988–1993",
                            foto: "assets/images/Imagenes/Seccion 2/foto3.webp",
                            descripcion: "Entre 1988 y 1993, el Ayuntamiento de Tecámac celebró sesiones de cabildo públicas y abiertas. El recinto municipal se volvió un espacio de diálogo donde la ciudadanía podía plantear sus peticiones y recibir una respuesta directa."
                        },
                        {
                            titulo: "Introducción del Drenaje en San Pedro Atzompa",
                            anio: "1989",
                            foto: "assets/images/Imagenes/Seccion 2/foto5.webp",
                            descripcion: "Trabajos para introducir la red de drenaje en San Pedro Atzompa, Tecámac, en 1989. La obra transformó la infraestructura del pueblo, con efectos directos en la salud, el entorno y la calidad de vida de sus habitantes."
                        },
                        {
                            titulo: "El Archivo Histórico Municipal de Tecámac",
                            anio: "1989",
                            foto: "assets/images/Imagenes/Seccion 2/foto4.webp",
                            descripcion: "Instalaciones y labores del Archivo Histórico Municipal de Tecámac en 1989: un espacio dedicado a resguardar los documentos que sostienen la historia, la identidad y la vida administrativa del municipio."
                        },
                        {
                            titulo: "Al Servicio del Ayuntamiento de Tecámac",
                            anio: "1990",
                            foto: "assets/images/Imagenes/Seccion 2/Foto6.webp",
                            descripcion: "Registro de las gestiones de José Ovando Ramírez como secretario del Ayuntamiento de Tecámac en 1990, testimonio del trabajo institucional y de la atención cotidiana a los asuntos del gobierno local."
                        },
                        {
                            titulo: "Tecámac, Pulmón Verde del Valle de México",
                            anio: "1990",
                            foto: "assets/images/Imagenes/Seccion 2/foto8.webp",
                            descripcion: "Solicitud presentada en 1990 ante el Gobierno del Estado de México para proteger ecológicamente a Tecámac. La iniciativa advertía sobre la expansión desmedida de los desarrollos habitacionales y defendía el valor del territorio como pulmón verde de la región."
                        }


                    ]
                },
                // ───────── SECCIÓN 3 ─────────
                {
                    personaje: {
                        nombre: "Néstor Granillo Bojorges",
                        vida: "1957",
                        rol: "Cronista Vitalicio de Tecámac",
                        nacimiento: "17 de noviembre de 1957",
                        origen: "Tecámac, Estado de México",
                        foto: "assets/images/Imagenes/Seccion 3/foto1.webp",
                        semblanza: [
                            "El 17 de noviembre de 1957 nació Néstor Granillo Bojorges en la calle Correo de Tecámac, en un momento en que la memoria del país estaba marcada por la muerte de Pedro Infante y por el gran terremoto que había estremecido la Ciudad de México. Creció en una familia profundamente arraigada a su tierra, como nieto de Remedios Olivares, y pasó sus primeros años entre las aulas del municipio y los campos que rodeaban su comunidad. Desde entonces comenzó a formarse una mirada inquieta. Durante su estancia por un internado militarizado descubrió una habilidad especial para las manualidades, que lo llevó a obtener el primer lugar nacional, y a los 12 años realizó su primer viaje a Estados Unidos. Aquellos desplazamientos ampliaron un mundo que parecía estar siempre invitándolo a conocer algo más. Con el tiempo llegó a la Facultad de Filosofía y Letras de la UNAM, donde estudió Literatura Dramática y Teatro. A principios de los años ochenta, esa inquietud lo condujo hasta los estudios de Televisa, donde trabajó durante cinco años como asistente de producción junto a Silvia Pinal y participó en los inicios de Mujer, Casos de la Vida Real. Sin embargo, mientras conocía el ritmo de la televisión y de la Ciudad de México, su vínculo con Tecámac permanecía presente. Fue su padre, el profesor Nemesio Granillo, pionero de la crónica municipal, quien lo acercó nuevamente a esa responsabilidad de mirar y escuchar al pueblo. Néstor comenzó entonces a recorrer los barrios con una grabadora de casetes, conversando con sus habitantes y registrando sus voces y testimonios. En 1984 fue nombrado cronista auxiliar y, años más tarde, aquella experiencia quedó reunida en Tecámac: monografía municipal, publicada en 1998 junto con el Instituto Mexiquense de Cultura.",
                            "Su manera de acercarse a la cultura tampoco se quedó en los documentos. Formado en vitralismo y con estancias de apreciación en Italia, llevó su trabajo al espacio público mediante los vitrales de la parroquia de Tecámac y el mural de cristal y plomo del Palacio Municipal. Al mismo tiempo, su curiosidad lo llevó mucho más lejos de su municipio: participó en la Expo Sevilla 92, recorrió distintas partes de Europa, fundó en Chile el Festival de la Canción Mexicana en 1998 y se internó en las selvas de Yucatán, ascendió cumbres y convivió en la Sierra Tarahumara con personas rarámuris. Cada experiencia fue ampliando su mirada, pero también profundizando la relación con el lugar al que siempre terminaba volviendo.",
                            "Después de tres décadas como docente en la Escuela Normal de Tecámac, donde impartió teatro, literatura y artes plásticas, Néstor se jubiló sin alejarse de aquello que había ocupado buena parte de su vida. Su espacio de trabajo se convirtió en un sitio donde se reúnen décadas de documentos, imágenes, partituras y recuerdos, entre ellos materiales relacionados con Felipe Villanueva y numerosas historias transmitidas por habitantes del municipio. Continúa participando en la Asociación Mexiquense de Cronistas y encuentra también en el senderismo otra forma de relacionarse con el territorio y la naturaleza.",
                            "Quizá por eso, después de tantos años de observar, registrar, viajar y regresar, Néstor entiende la historia como algo que ocurre entre las personas y no únicamente dentro de los archivos. Está en una fotografía antigua, en una partitura que vuelve a escucharse, en la anécdota que alguien todavía recuerda o en los caminos que siguen siendo parte de la vida cotidiana. Su trayectoria deja una convicción que ha sostenido durante más de cuatro décadas: una comunidad que conoce su historia y valora su origen sabrá siempre hacia dónde caminar."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=Lz_xGXxRK3E",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Publicaciones del Cronista",
                            anio: "1984-2024",
                            foto: "assets/images/Imagenes/Seccion 3/foto2.webp",
                            descripcion: "Obra publicada de Néstor Granillo Bojorges, fruto de cuatro décadas de investigación histórica, crónica y creación literaria: monografías municipales, biografías locales, rescate patrimonial, plaquettes y poesía que hoy son parte esencial de la memoria cultural de Tecámac y del Estado de México."
                        },
                        {
                            titulo: "Acervo Fonográfico del Cronista",
                            anio: "1990-2015",
                            foto: "assets/images/Imagenes/Seccion 3/foto3.webp",
                            descripcion: "Producciones sonoras y audiovisuales de Néstor Granillo Bojorges en vinilo, casete y disco compacto. Reúnen audiolibros sobre Felipe Villanueva, piezas de la agrupación Kokay, programas radiofónicos y selecciones musicales dedicadas a la historia, el danzón y las tradiciones de Tecámac."
                        },
                        {
                            titulo: "Arte Integrado a la Arquitectura: Vitrales, Murales y Relieves",
                            anio: "1990-2022",
                            foto: "assets/images/Imagenes/Seccion 3/foto4.webp",
                            descripcion: "Obra plástica de Néstor Granillo Bojorges concebida para recintos públicos e institucionales de Tecámac. Con el vitral, el mosaico y el relieve, la historia, la heráldica y la geografía del municipio se incorporan a muros y ventanales: el Escudo Municipal, el Vitral del Milenio y vitrales dedicados a la flora, la fauna y las etapas de la historia local."
                        },
                        {
                            titulo: "Presentación del Libro «Mitos y Leyendas de Mi Pueblo»",
                            anio: "2019",
                            foto: "assets/images/Imagenes/Seccion 3/foto5.webp",
                            descripcion: "Presentación realizada el 8 de mayo de 2019 en el Tecnológico de Estudios Superiores de Ecatepec. El libro recoge la tradición oral de la comunidad y la difunde como parte de su patrimonio y su identidad."
                        },
                        {
                            titulo: "Néstor Granillo en el Festival Nacional Felipe Villanueva",
                            anio: "2020",
                            foto: "assets/images/Imagenes/Seccion 3/foto6.webp",
                            descripcion: "Participación del cronista en el festival celebrado el 13 de noviembre de 2020 en la sede del Seminario de Cultura Mexicana, en la Ciudad de México, dedicado a difundir el legado musical del compositor tecamaquense."
                        },
                        {
                            titulo: "Entrevista en Vivo por Utopía Radio",
                            anio: "2022",
                            foto: "assets/images/Imagenes/Seccion 3/foto7.webp",
                            descripcion: "Transmisión realizada el 26 de junio de 2022 durante la Semana Cultural del Centro de Actividades Múltiples de Reyes Acozac, para dar a conocer el quehacer educativo y cultural de la comunidad."
                        },
                        {
                            titulo: "Encuentro de Escritores y Escritoras de Tecámac",
                            anio: "2022",
                            foto: "assets/images/Imagenes/Seccion 3/foto8.webp",
                            descripcion: "Participación en el encuentro celebrado el 2 de julio de 2022 en Reyes Acozac: un espacio de diálogo entre personas que escriben y de impulso a la creación literaria y la identidad local."
                        }
                    ]
                },
                // ───────── SECCIÓN 4 ─────────   Bloque II · El territorio y sus objetos
                {
                    personaje: {
                        nombre: "Iván Enrique Martínez Huerta",
                        vida: "",
                        rol: "Historiador del arte y gestor cultural",
                        nacimiento: "",
                        origen: "San Francisco Mazapa, Teotihuacán",
                        autor: "Miguel Ángel Ruiz",
                        fuente: "Archivo de Iván Enrique Martínez Huerta",
                        foto: "assets/images/Imagenes/Seccion 4/foto1.webp",
                        semblanza: [
                            "Iván Enrique Martínez Huerta de San Francisco Mazapa, Teotihuacán, creció y estableció un vínculo profundo con su territorio, donde descubre que el primer modo de apropiarse de un lugar es a través de los sentidos, esa forma de entendimiento es gradual y corresponde con las etapas vitales del ser humano. Donde el filtro de la niñez y primera juventud, permitió a Iván Martínez percibir a San Francisco Mazapa, como axis mundi tanto personal como social. Desde pequeño se acompañó con personas estrechamente vinculadas con la zona de vestigios arqueológicos, así comenzó la interacción con el patrimonio que entonces solo era su paisaje cotidiano.",
                            "Su formación fue en la Facultad de Filosofía y Letras de la UNAM donde estudió Historia. Al principió imaginó su camino estrechamente ligado al Clásico mesoamericano y la arqueología. Sin embargo, gracias a la universidad conoció diversas formas de acercarse al pasado, especialmente con el seminario de Análisis de la imagen, impartido por el doctor Jaime Cuadriello, le hizo percibir que las obras de arte suelen convertirse en la más bella y elocuente forma de conocer e interrogar al pasado para identificar y reconstruir la memoria colectiva, ese descubrimiento abrió para él la senda profesional de los museos, como templos de la memoria, allí pudo especializarse en la investigación, la curaduría y la construcción de discursos históricos y artísticos, como el género que mejor amalgama su curiosidad y el sincero deseo de conocer tanto la verdad como el origen de todo lo que constituye el presente.",
                            "Inició como guía en el Museo Casa de la Bola, de la Fundación Cultural Antonio Haghenbeck y de la Lama, posteriormente laboró siete años en el Museo de la Basílica de Guadalupe, bajo la supervisión y el ejemplo del maestro Jorge Guadarrama, destacado museógrafo nacional, después llegó su estancia en el Museo Nacional de Arte y la Coordinación Nacional de Museos y Exposiciones del INAH; colaboró en importantes muestras temporales como El vuelo de la imágenes, exposición única por haber logrado reunir el mayor número de obras existentes en el mundo elaboradas con la fascinante y exclusiva técnica del arte plumario mexicano. También participó en la investigación y exhibición centrada en la antigua sillería de coro de la antigua colegiata de Guadalupe, misma que mereció el premio INAH Paul Coremans 2007, en la categoría de mejor investigación en la conservación de bienes muebles.",
                            "Mientras el acumular experiencias parecía alejarlo tanto de su comunidad como del tema original de su interés profesional: Teotihuacán. El 2013 le brindó la oportunidad de regresar y observar su escenario vital a través de los filtros de la madurez y la pericia profesional. Fue así que las fiestas, danzas, obras artísticas, rituales, espacios, relaciones sociales y costumbres de toda su vida empezaron a presentarse con nuevos ropajes, llenos de color y brillo, como si fueran impactantes obras realizadas por amantecas mexicas. Su paso por la Dirección de Cultura municipal fue corto pero le hizo notar el oasis azul en que se trasmutaba el valle erosionado y semidesértico de su niñez.",
                            "La pandemia y el 2020 marcaron su regreso a la matria. En 2022 recibió el título de cronista municipal, a partir de ese momento inició su brega en los archivos locales, misma que lo ha llevado a recorrer y reconocer la región a partir de la mirada, el interés y los trabajos que las diversas personas actoras sociales, artistas, personajes históricos y agentes culturales han realizado sobre la región. En esta vuelta al origen se ha topado con la incertidumbre económica, misteriosamente el desánimo y la natural zozobra han afianzado su compromiso con el conocimiento y la investigación, porque la historia como él la entiende no permanece solo en los libros o los monumentos, también se manifiesta en las personas, sus actividades cotidianas y su espacio."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=rqZ3UB1LBFQ",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "El Primer Retrato",
                            anio: "1980",
                            foto: "assets/images/Imagenes/Seccion 4/foto2.webp",
                            descripcion: "Iván Martínez Huerta nació en enero de 1980. En mayo de ese año, sus padres acudieron a la Basílica de Guadalupe para dar gracias y, como tantas familias mexicanas, se llevó la tradicional «imagen del recuerdo» tomada por uno de los fotógrafos del santuario. En la Polaroid se distinguen el diorama popular y una mano que sostiene al bebé. Con los años, la imagen adquirió un significado especial: el guadalupanismo mexicano sería su primer tema de investigación profesional y el Museo de la Basílica de Guadalupe, uno de sus lugares de trabajo."
                        },
                        {
                            titulo: "Los hermanos Martínez Huerta retratados por su padre frente a la iglesia",
                            anio: "1986",
                            foto: "assets/images/Imagenes/Seccion 4/foto3.webp",
                            descripcion: "San Francisco Mazapa conserva dos danzas tradicionales: los Moros y cristianos y los Alchileos. Aquí los hermanos son retratados frente a la iglesia del pueblo, que es la muestra de arquitectura occidental más antigua de todo el Valle de Teotihuacán."
                        },
                        {
                            titulo: "Primera Comunión en el Atrio de San Francisco Mazapa",
                            anio: "1990",
                            foto: "assets/images/Imagenes/Seccion 4/foto4.webp",
                            descripcion: "Retrato del 4 de octubre de 1990 en el atrio de la iglesia de San Francisco Mazapa, uno de los espacios históricos más significativos del Valle de Teotihuacán, se enmarca el inicio de una vida ligada a la palabra y la lectura."
                        },
                        {
                            titulo: "Graduación de Secundaria en Compañía de la Familia",
                            anio: "1994",
                            foto: "assets/images/Imagenes/Seccion 4/foto6.webp",
                            descripcion: "Iván Martínez Huerta, acompañado por su madre y su padre, en su graduación de la ESTIC 72 «Felipe Carrillo Puerto», celebrada en el Auditorio Adolfo López Mateos de San Francisco Mazapa. El tradicional pantalón firmado por sus compañeras y compañeros evoca la complicidad de las amistades de la infancia."
                        },
                        {
                            titulo: "La familia Martínez Huerta por Edgar Andrade",
                            anio: "1997",
                            foto: "assets/images/Imagenes/Seccion 4/foto5.webp",
                            descripcion: "Retrato familiar de 1997. El respaldo incondicional de su familia fue el sostén fundamental para que Iván Martínez Huerta desarrollara su labor de investigación sobre la historia y el arte del Valle de Teotihuacán."
                        },
                        {
                            titulo: "Inauguración de la Exposición «Un Privilegio Sagrado»",
                            anio: "2005",
                            foto: "assets/images/Imagenes/Seccion 4/foto7.webp",
                            descripcion: "Apertura de la primera exposición temporal realizada con recursos propios del Museo de la Basílica de Guadalupe. Monseñor Diego Monroy Ponce sostiene el catálogo de la muestra, desarrollada bajo la dirección de Jorge Guadarrama."
                        },
                        {
                            titulo: "Retrato de Iván Martínez por Manuel Zavala y Alonso",
                            anio: "2008",
                            foto: "assets/images/Imagenes/Seccion 4/foto8.webp",
                            descripcion: "Retrato tomado en 2008 en el Museo Nacional de San Carlos, durante la presentación del libro de la doctora Magdalena Vences Vidal sobre la Virgen de Chiquinquirá."
                        }

                    ]
                },
                // ───────── SECCIÓN 5 ─────────
                {
                    personaje: {
                        nombre: "Jorge Ramírez Lara",
                        vida: "1966",
                        rol: "Coleccionista, artesano y promotor cultural",
                        nacimiento: "Diciembre de 1966",
                        origen: "San Pedro Atzompa, Tecámac",
                        foto: "assets/images/Imagenes/Seccion 5/foto1.webp",
                        semblanza: [
                            "Cuando era niño, Jorge Ramírez Lara podía mirar durante horas la mesa del comedor de su padre. Bajo el cristal descansaban billetes, monedas antiguas y fotografías familiares; objetos que quizá parecían pequeños fragmentos del pasado, pero que para él comenzaron a despertar una pregunta: ¿qué historias podía guardar todo aquello? Nacido en diciembre de 1966 en San Pedro Atzompa y siendo el mayor de ocho hermanos, creció en una familia dedicada a la albañilería. A los 13 años comenzó a trabajar mientras continuaba sus estudios y, desde entonces, aprendió a abrirse camino por cuenta propia. Lo que lo llevó por distintos oficios, entre el comercio, la fabricación de muebles y la artesanía, mientras desde los 19 años compartió su vida con Ángela Acosta, su esposa y compañera en sus proyectos.",
                            "Jorge conoció un nuevo rumbo al encontrarse con Don Cirilo Hernández Flores, promotor de la cultura local. A principios de los noventas fue invitado a participar en las Semanas Culturales y se incorporó a la Comisión de Cultura. Al mismo tiempo, su relación con la comunidad crecía desde otro lugar: durante aproximadamente 23 años enseñó bailes de XV años y creó el Sonido Fantasía, un proyecto que después de más de tres décadas continúa formando parte de las celebraciones de su gente. Entre música y fiestas, Jorge fue ganando una presencia que hizo que muchas personas lo reconocieran como “El fanta”, y sin buscarlo únicamente en los espacios formales de la cultura, comenzó a formar parte de la memoria cotidiana de su pueblo.",
                            "En 2010, una exposición de sus monedas antiguas durante las fiestas de la comunidad despertó el interés de quienes la visitaron. A partir de entonces comenzó a recorrer distintas regiones para recuperar piezas que hablaran de otras épocas: herramientas de campo, metates, bicicletas, radios y utensilios de la cocina antigua, hasta reunir más de mil objetos. Su imaginación encontró además otra manera de devolverles vida: convirtió cada pieza antigua en esculturas que ha presentado en ferias y casas de cultura. Donde las demás personas veían un objeto olvidado, él encontró la posibilidad de contar algo.",
                            "Con el paso de los años, la ausencia de las personas fundadoras originales del Museo Comunitario hizo que gran parte de la responsabilidad del recinto quedara en sus manos. Sin recursos constantes, decidió mantenerlo abierto mediante la autogestión y las aportaciones voluntarias de quienes lo visitan. Hoy, dicha labor forma parte de su sustento, pero su preocupación mira más allá del presente: busca acercar a las personas jóvenes al museo para que aprendan a administrarlo y guiarlo, con la intención de que este espacio permanezca como un bien colectivo para San Pedro Atzompa.",
                            "Quizá una parte esencial de su historia esté precisamente en haber vivido dos épocas que parecen separadas por una enorme distancia: un México de calles compartidas, juegos de canicas y trompo, y noches iluminadas por velas, junto a un presente marcado por la tecnología, que todavía consigue sorprenderlo. Desde ese lugar, Jorge entiende que mirar hacia adelante no significa dejar atrás lo que fuimos. Cada pieza que rescata y cada historia que comparte nacen de una misma convicción: podemos abrazar el futuro sin soltar nuestras raíces, porque mientras conservemos nuestros recuerdos, una parte de nuestra historia seguirá acompañándonos."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=3gKVIXG8BKU",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Retrato de la Familia Ramírez Lara",
                            anio: "1985",
                            foto: "assets/images/Imagenes/Seccion 5/foto2.webp",
                            descripcion: "Retrato familiar de mediados de los años ochenta. Más que una imagen doméstica, es un documento genealógico que guarda la memoria y la unión de la familia Ramírez Lara."
                        },
                        {
                            titulo: "Trayectoria Cultural de Jorge Ramírez Lara",
                            anio: "Desde 1992",
                            foto: "assets/images/Imagenes/Seccion 5/foto4.webp",
                            descripcion: "Collage que reúne tres décadas de trabajo cultural: su labor en el Museo Comunitario, su presencia en las festividades del pueblo y su compromiso con la identidad local."
                        },
                        {
                            titulo: "Trayectoria Sonidera: El Sonido Fantasía",
                            anio: "Desde 1995",
                            foto: "assets/images/Imagenes/Seccion 5/foto3.webp",
                            descripcion: "Collage dedicado al Sonido Fantasía, proyecto sonidero de Jorge Ramírez Lara. Equipos, esfuerzo y pasión musical dan cuenta de un oficio que, por más de tres décadas, ha acompañado las fiestas de su gente."
                        },
                        {
                            titulo: "Pasión y Movimiento: Jorge Ramírez Lara como Coreógrafo",
                            anio: "1986–2009",
                            foto: "assets/images/Imagenes/Seccion 5/foto5.webp",
                            descripcion: "Mosaico fotográfico de su trabajo como coreógrafo: la dirección de ensambles, la enseñanza de bailes de XV años y su aporte a la danza folklórica y moderna de la comunidad."
                        },
                        {
                            titulo: "Escultura en Metal: Oficio Artesanal",
                            anio: "Desde 2010",
                            foto: "assets/images/Imagenes/Seccion 5/foto6.webp",
                            descripcion: "Mosaico de la obra en metal de Jorge Ramírez Lara: su proceso creativo, el aprovechamiento de materiales reciclados y esculturas que devuelven la vida a objetos en desuso."
                        },
                        {
                            titulo: "Al Frente del Museo Comunitario San Pedro Atzompa",
                            anio: "Época Contemporánea (Aproximado)",
                            foto: "assets/images/Imagenes/Seccion 5/foto7.webp",
                            descripcion: "Collage sobre la gestión de Jorge Ramírez Lara en el Museo Comunitario San Pedro Atzompa: conservación de piezas, difusión del patrimonio, atención a visitantes y presencia en medios locales."
                        },
                        {
                            titulo: "Jorge Ramírez Lara y su Familia",
                            anio: "2016",
                            foto: "assets/images/Imagenes/Seccion 5/foto8.webp",
                            descripcion: "Retrato junto a su esposa, Ángela Acosta Rodríguez, y sus hijos Jonatan, William y Yarin. Un documento afectivo que da testimonio de la familia que acompaña cada uno de sus proyectos."
                        }
                    ]
                },
                // ───────── SECCIÓN 6 ─────────   Bloque III · La imagen y la memoria compartida
                {
                    personaje: {
                        nombre: "Daniel Humberto Vargas Serna",
                        vida: "1983",
                        rol: "Antropólogo visual e investigador",
                        nacimiento: "20 de febrero de 1983",
                        origen: "Ciudad de México · San Jerónimo Xonacahuacan",
                        foto: "assets/images/Imagenes/Seccion 7/foto8.webp",
                        semblanza: [
                            "Las historias más valiosas de un pueblo no nacen de los grandes libros: viven en la plática cotidiana, en las risas de las tardes y en las memorias de las personas mayores. Descubrir y cuidar esa riqueza ha sido el gran motor en la vida de Daniel Humberto Vargas Serna. Nacido el 20 de febrero de 1983 en la Ciudad de México, su verdadera historia floreció a los seis años al llegar al territorio de San Jerónimo Xonacahuacan. Creciendo en un entorno de campos y sembradios, en la época en que comenzaba a llegar la tecnología, lo que marcó su vida, junto a las primeras radio de banda civic, despertando una certeza fascinante: en la voz de sus abuelas y abuelos había un tesoro único que merecía ser escuchado y preservado para el futuro.",
                            "Ese entusiasmo por la identidad de su gente guió su camino académico hacia las Ciencias de la Comunicación en la Universidad Autónoma del Estado de Hidalgo y, más tarde, a la maestría en Antropología Visual en FLACSO Ecuador. Daniel entendió rápidamente que el conocimiento más profundo no se queda en los salones de clase, sino que se camina en las calles. Con una cámara en las manos, volvió a San Jerónimo para registrar las festividades de la Semana Santa, descubriendo que en cada fotografía había una forma luminosa de homenajear el presente de sus raíces.",
                            "Con la convicción de que existe un pedazo de historia en cada hogar, impulsó con determinación la iniciativa San Jerónimo X Pueblo Vivo. Su objetivo fue tan potente como inspirador: invitar a las personas de la comunidad a desempolvar su historia familiar, los documentos de su pasado y las recetas guardadas en los cajones. De puerta en puerta, Daniel generó un encuentro comunitario donde la gente volvió a emocionarse al compartir sus recuerdos, transformando el álbum fotográfico en una fiesta de identidad colectiva; en tiempos donde el vínculo comunitario se ha fragmentado, su proyecto encendió un verdadero fuego en el territorio, invitando a la unión y la cercanía.",
                            "Al digitalizar estos valiosos archivos, no solo reunió imágenes: ayudó a su propia comunidad a volver la mirada hacia las historias que forman parte de ella. Su trabajo puso en el radar la vida de San Jerónimo y mostró que el verdadero patrimonio de un municipio no se encuentra únicamente en aquello que se conserva, sino en lo que toda la población construye día a día desde sus voces y sus vivencias. Esta pasión por el registro en campo también lo llevó a acercarse a familias de distintas regiones. Así llegó a Pahuatlán, en la Sierra Norte de Puebla, donde compartió con la comunidad y formó el proyecto de la Pahua Frondosa.",
                            "Recorrer los caminos y reconocer las huellas de su entorno transformó también a Daniel, quien encontró en esa búsqueda la certeza de que preservar los recuerdos es una labor viva. Su trayectoria deja una enseñanza profunda: al indagar incansablemente en el pasado de su pueblo, terminó por descubrirse a sí mismo, dedicando su andar a reconocer a quienes estuvieron antes, estar cerca de quienes hoy continúan y dejar paso a las generaciones que vendrán."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=9C9LEAjNuzQ",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Tecámac, Cruce de Caminos",
                            anio: "Época Prehispánica",
                            foto: "assets/images/Imagenes/Seccion 7/foto1.webp",
                            descripcion: "Mapa histórico que muestra la posición estratégica de Tecámac como cruce de caminos que comunicaba a los pueblos de la región."
                        },
                        {
                            titulo: "San Jerónimo Xonacahuacan: Lugar de los que Tienen Cebolla",
                            anio: "Época Prehispánica",
                            foto: "assets/images/Imagenes/Seccion 7/foto2.webp",
                            descripcion: "Cédula sobre el nombre del pueblo. En náhuatl se forma con xonaca (cebolla), hua (posesión) y can (lugar): «lugar de los que tienen cebolla», en alusión a una especie endémica de la región."
                        },
                        {
                            titulo: "Primeros Asentamientos en Xonacahuacan",
                            anio: "650–950 d.C.",
                            foto: "assets/images/Imagenes/Seccion 7/foto3.webp",
                            descripcion: "Cédula basada en las investigaciones de la arqueóloga Yatzin Vargas Montiel, que ubica los primeros asentamientos de Xonacahuacan entre los años 650 y 950 d. C."
                        },
                        {
                            titulo: "Cerámica de Filiación Tolteca en Xonacahuacan",
                            anio: "Clásico Tardío",
                            foto: "assets/images/Imagenes/Seccion 7/foto4.webp",
                            descripcion: "Cédula sobre la cerámica hallada en Xonacahuacan, cuyas formas y acabados muestran rasgos toltecas y dan cuenta del intercambio con otros pueblos del Altiplano Central."
                        },
                        {
                            titulo: "El Templo de San Jerónimo Xonacahuacan",
                            anio: "Siglo XVI - 1729",
                            foto: "assets/images/Imagenes/Seccion 7/foto5.webp",
                            descripcion: "Cédula sobre la evangelización franciscana del pueblo y la construcción de su templo, iniciada en el siglo XVI y concluida el 19 de abril de 1729 con materiales de la propia región, que vinculan el edificio con su paisaje y con los oficios de quienes lo levantaron."
                        },
                        {
                            titulo: "San Jerónimo Xonacahuacan en la Revolución Mexicana",
                            anio: "1910–1917",
                            foto: "assets/images/Imagenes/Seccion 7/foto6.webp",
                            descripcion: "Cédula sobre la participación del pueblo en la Revolución Mexicana, cuando el general Antonio Serna encabezó a la población campesina del norte de Tecámac."
                        },
                        {
                            titulo: "La Antigua Escuela Secundaria de San Jerónimo",
                            anio: "Siglo XX (Aproximado)",
                            foto: "assets/images/Imagenes/Seccion 7/foto7.webp",
                            descripcion: "Cédula que recuerda la antigua escuela secundaria del pueblo. Su lugar lo ocuparon después las casas curales, ejemplo de cómo los usos del espacio cambian con las necesidades de la comunidad."
                        }
                    ]
                },
                // ───────── SECCIONES 7 Y 8 EN LA SALA ─────────   Colectivo Buscando Nuestras Raíces (1 de 3)
                {
                    personaje: {
                        nombre: "David Cabral Ávila",
                        grupo: "Colectivo Buscando Nuestras Raíces",
                        vida: "1992",
                        rol: "Historiador y promotor cultural · Colectivo Buscando Nuestras Raíces",
                        nacimiento: "14 de marzo de 1992",
                        origen: "Ciudad de México · Santa Ana Tlachiahualpa",
                        foto: "assets/images/Imagenes/Seccion 8 y 9/Personaje6.webp",
                        semblanza: [
                            "Para David Cabral Ávila, Santa Ana Tlachiahualpa comenzó mucho antes de convertirse en un tema de investigación. Nacido el 14 de marzo de 1992 en la Ciudad de México y residente en Ecatepec, llegó desde niño a la comunidad de la mano de su madre Paula Ávila originaria de Santa Ana Tlachiahualpa, quien lo llevaba a sus fiestas patronales, mientras sus abuelos, Felipe y Herminia, reforzaban ese vínculo familiar con su convivencia, aquella experiencia fue creciendo junto con él hasta convertirse en una inquietud: conocer qué había detrás de las celebraciones, las fotografías, los documentos y las historias que había escuchado desde pequeño. Con el tiempo, esa curiosidad encontró en la disciplina histórica una manera de acercarse al pasado sin alejarlo de quienes todavía lo recuerdan.",
                            "Durante su formación como historiador descubrió que investigar también podía ser una forma de construir conocimiento junto con la comunidad. Comenzó a acercarse a personas habitantes de Santa Ana, a revisar archivos, documentos y a preguntar por aquello que muchas veces no aparece en los registros formales. Hay una decisión muy personal en su manera de hacerlo: cuando toca una puerta, prefiere presentarse como David Cabral y hablar de sus abuelos antes que comenzar diciendo que es historiador. Para él, ese gesto ayuda a generar confianza y permite que las personas se sientan con mayor libertad para compartir sus recuerdos. Así, una conversación familiar, una fotografía antigua o un documento pueden convertirse en una nueva entrada para comprender cómo ha vivido el pueblo.",
                            "A esa búsqueda sumó la promoción cultural, donde aprendió a utilizar herramientas digitales para que aquello que encontraba pudiera circular y llegar nuevamente a quienes habitan el territorio. Desde esa perspectiva, conservar no consiste únicamente en guardar documentos, sino en hacer que el conocimiento encuentre nuevas formas de ser compartido. Uno de los caminos donde esa idea cobró vida fue la Expo histórico artesanal en Santa Ana , proyecto en el que participa desde 2019. Mantenerla vigente ha requerido constancia y enfrentar dificultades relacionadas con los espacios disponibles y el apoyo gubernamental, pero han conseguido que se incorpore a la fiesta patronal. Allí coinciden documentos históricos, fotografías, música, bailables, personas artesanas y otras expresiones culturales, creando un encuentro donde el pasado deja de estar distante y vuelve a formar parte del presente.",
                            "Pero quizá uno de los descubrimientos más significativos para David ocurrió lejos de los archivos. En una ocasión, después de asistir al evento, una persona volvió a encontrarlo en otra comunidad y lo reconoció como “el historiador”. Aquel momento le mostró que lo que investiga y comparte puede permanecer en la memoria de otras personas más allá de un proyecto concreto. Algo parecido ha sucedido dentro de su propia familia: quienes conocen su interés por la región han comenzado a compartir recuerdos sobre cómo era la vida anteriormente, ampliando así una memoria que antes permanecía dispersa. David también reconoce que su relación con Santa Ana es distinta a la de quienes viven allí cotidianamente, pero eso no le ha impedido construir una amistad y una trayectoria colaborativa en el grupo Buscando nuestras Raíces, con Héctor y Marco Romo, ni aportar desde aquello que sabe hacer: consultar archivos, recuperar testimonios y preservar conocimientos, siempre con respeto por la propiedad y el consentimiento de quienes resguardan los registros audiovisuales.",
                            "Entre preguntas, encuentros y hallazgos, David ha construido una manera propia de acercarse al pasado: no hablar por las personas, sino crear las condiciones para que sus recuerdos puedan ser escuchados y compartidos. Su historia comienza en los vínculos familiares, pero encuentra sentido cuando aquello que aprende vuelve a las personas y despierta en ellas nuevas conversaciones. Por eso, su trabajo parte de una inquietud sencilla que también puede convertirse en una tarea para las nuevas generaciones: conocer el pasado no para dejarlo atrás, sino para que pueda seguir siendo contado en el presente por todas las personas."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=0AfRw0MbmL8",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // Video del colectivo (pantalla izquierda de los espacios 7 y 8):
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    // Fotos del colectivo: las de esta sección van primero en sus 14 lugares.
                    // Puedes escribirlas todas aquí o repartirlas entre las secciones 7, 8 y 9.
                    fotos: [
                    ]
                },
                // ───────── (mismo colectivo) ─────────   Colectivo Buscando Nuestras Raíces (2 de 3)
                {
                    personaje: {
                        nombre: "Marco Romo Quezada",
                        grupo: "Colectivo Buscando Nuestras Raíces",
                        vida: "1978",
                        rol: "Promotor cultural y fotógrafo comunitario · Colectivo Buscando Nuestras Raíces",
                        nacimiento: "21 de octubre de 1978",
                        origen: "Santa Ana Tlachiahualpa",
                        foto: "assets/images/Imagenes/Seccion 8 y 9/Personaje5.webp",
                        semblanza: [
                            "Nacido el 21 de octubre de 1978 en Santa Ana Tlachiahualpa en la familia de “Los Conejos”, Marco Romo Quezada regresó a su pueblo natal a principios de los años dos mil, tras cinco años de servicio en el ejército, con un arraigo renovado y una convicción clara: dedicar su camino a recuperar y fortalecer la identidad comunitaria, convencido de que su tierra merece ser reconocida por su historia y la memoria viva de todas las personas que la han habitado. Por esos días, la comunidad lo miraba recorrer los caminos con una pequeña cámara digital compacta y bromeaban diciendo que andaba de loco, pero detrás de esos primeros pasos se encontraba la urgencia de rescatar las tradiciones y espacios que estaban cayendo en el olvido. Pronto, aquellos registros callejeros se convirtieron en encargos para documentar celebraciones patronales y fiestas particulares, abriéndole entrada a las casas donde los álbumes familiares atesoraban memorias vivas que ningún documento administrativo había registrado jamás.",
                            "En 2008, junto con su hermano Héctor, familiares y otros colaboradores, comenzó el colectivo Buscando Nuestras Raíces, iniciativa orientada a investigar la historia local desde las vivencias de su propia gente. Tomando una inspiración profunda de Agusto Medina Sandoval y su visión para la difusión cultural de la zona, Marco y el grupo se ponen en marcha y durante sus primeras búsquedas encuentran poca información sobre el pasado de Santa Ana; sin embargo, la recomendación de un arqueólogo los lleva a rastrear antiguas referencias del nombre del pueblo, así encontraron mapas y documentos donde aparecía como Santa Ana Tlachyahualco, abriendo nuevas rutas para investigar su historia y su relación con otras comunidades.",
                            "Su labor también ha buscado que la memoria permanezca viva dentro de la propia comunidad. Desde el colectivo impulsó el Tlachifest, una celebración que reunió exposiciones fotográficas, ganaderas, gastronómicas y artesanales, además de diversas actividades culturales, con ello buscó que Santa Ana tuviera mayor presencia y que más personas conocieran y visitaran la comunidad. En este recorrido ha defendido una idea fundamental: la memoria de un pueblo debe construirse desde la comunidad y no convertirse en propiedad de una sola persona o institución. Actualmente conserva y comparte una amplia diversidad de material audiovisual que ha reunido durante varios años de trabajo.",
                            "Lejos de buscar protagonismos personales, Marco prefiere trabajar detrás de la cámara y reconocerse sencillamente como un promotor cultural que agradece el respaldo incondicional de su familia y la confianza de su pueblo, encontrando un puente para que las nuevas generaciones miren los ojos de sus personas adultas mayores y comprendan de dónde vienen. Su empeño cotidiano, sigue impulsado por una convicción conmovedora que comparte para que las nuevas generaciones continúen nombrando con orgullo su territorio: pues su propósito fundamental es poner a Santa Ana en el mapa y que más personas conozcan una comunidad llena de historia y vida."
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=ORYHBgJIRrM",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // Segundo video del colectivo (pantalla derecha de los espacios 7 y 8):
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "El Origen de una Idea: Augusto Medina Sandoval",
                            anio: "2000",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-91.webp",
                            descripcion: "En el año 2000, Augusto Medina Sandoval sembró la inquietud por rescatar la identidad de Santa Ana Tlachiahualpa. Años después, esa preocupación compartida daría vida al Colectivo Buscando Nuestras Raíces y se convertiría en una gran iniciativa comunitaria."
                        },
                        {
                            titulo: "La Carreta de la Contingencia",
                            anio: "2009",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-913.webp",
                            descripcion: "En 2009, el vehículo que trasladaba la exposición se averió en plena carretera. La ayuda inmediata de la comunidad convirtió el imprevisto en un recuerdo entrañable y en prueba de que la solidaridad mueve cualquier obstáculo."
                        },
                        {
                            titulo: "Inicio de la Segunda Exposición: Llega la Carreta",
                            anio: "2009",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-92.webp",
                            descripcion: "A pocas horas de abrir la segunda exposición, en 2009, una familia prestó su carreta para trasladar las piezas. El gesto salvó la inauguración y refleja el ingenio con que el colectivo ha resuelto cada reto."
                        },
                        {
                            titulo: "Segunda Exposición: Crecer en Equipo",
                            anio: "2009",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-93.webp",
                            descripcion: "La llegada de Héctor en 2009 abrió para el colectivo una etapa de renovación y de nuevos saberes, fruto del trabajo compartido."
                        },
                        {
                            titulo: "Solicitud para la Incineración de la Bandera Nacional",
                            anio: "2011",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-98.webp",
                            descripcion: "En 2011, el colectivo gestionó ante el Ejército Mexicano la incineración reglamentaria de una Bandera Nacional, protocolo con el que se despide con honores a un símbolo patrio."
                        },
                        {
                            titulo: "Red de Apoyo y Colaboración",
                            anio: "2013",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-94.webp",
                            descripcion: "En 2013, instituciones, vecindad y personas aliadas tejieron una red de apoyo indispensable para dar continuidad al proyecto y ampliar su alcance en la comunidad."
                        },
                        {
                            titulo: "Personas Fundadoras y Colaboradoras del Colectivo",
                            anio: "2013",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-95.webp",
                            descripcion: "Retrato de quienes fundaron el Colectivo Buscando Nuestras Raíces y de quienes colaboraban con él en 2013, uno de sus momentos de mayor consolidación: las manos y los corazones detrás de la memoria local."
                        },
                        {
                            titulo: "Montaje y Resiliencia: La Gestión Independiente",
                            anio: "2014",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-96.webp",
                            descripcion: "En 2014, con recursos limitados, el equipo adaptó el espacio y montó la exposición por su cuenta, entre herramientas, esfuerzo e ingenio. La gestión independiente demostró que el amor por la historia propia abre caminos."
                        },
                        {
                            titulo: "Renovación Creativa: La Llegada de David",
                            anio: "2022",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-97.webp",
                            descripcion: "En 2022, la incorporación de David Cabral Ávila trajo dinamismo e ideas frescas al trabajo de preservación histórica del colectivo."
                        },
                        {
                            titulo: "Liderazgo Comunitario: El Comité de Santa Ana",
                            anio: "2022",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-911.webp",
                            descripcion: "El equipo de coordinación de Santa Ana cuida el patrimonio desde el propio territorio: articula esfuerzos y resguarda la identidad local."
                        },
                        {
                            titulo: "Nuevas Miradas para la Exposición",
                            anio: "2023",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-914.webp",
                            descripcion: "En 2023, amistades y especialistas compartieron sus saberes y sumaron nuevas perspectivas para enriquecer las exposiciones del colectivo."
                        },
                        {
                            titulo: "Encuentro de Personas Colaboradoras en la Exposición",
                            anio: "2025",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-99.webp",
                            descripcion: "Reunión de personas colaboradoras durante la exposición de 2025. La camaradería, la alegría y el esfuerzo constante de quienes hoy dan vida a las actividades del colectivo sostienen esta labor con el paso de los años."
                        },
                        {
                            titulo: "Comunidad y Visión Compartida",
                            anio: "2025",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-910.webp",
                            descripcion: "La suma de nuevas voces en 2025 confirma que la red cultural del colectivo se sigue fortaleciendo y que la memoria de Santa Ana seguirá llegando a las generaciones futuras."
                        },
                        {
                            titulo: "Nuevas Colaboraciones: Crecimiento de la Exposición",
                            anio: "2025",
                            foto: "assets/images/Imagenes/Seccion 8 y 9/Foto_sec8-915.webp",
                            descripcion: "Personas aliadas que en 2025 siguen aportando su talento para que la historia comunitaria nunca deje de contarse."
                        }
                    ]      // siguen después de las de la sección 7 (mismas vitrinas del colectivo)
                },
                // ───────── (mismo colectivo) ─────────   Colectivo Buscando Nuestras Raíces (3 de 3)
                {
                    personaje: {
                        nombre: "Héctor Romo Quezada",
                        grupo: "Colectivo Buscando Nuestras Raíces",
                        vida: "1981",
                        rol: "Promotor cultural · Colectivo Buscando Nuestras Raíces",
                        nacimiento: "10 de agosto de 1981",
                        origen: "Santa Ana Tlachiahualpa",
                        foto: "assets/images/Imagenes/Seccion 8 y 9/Personaje4.webp",
                        semblanza: [
                            "Nacido el 10 de agosto de 1981 en la familia de “Los Conejos”, Héctor Romo Quezada ha construido su trayectoria cultural desde el trabajo de campo y el contacto directo con las comunidades, su acercamiento a la preservación de la memoria ha estado siempre acompañado por su hermano, con quien desarrolló el colectivo Buscando Nuestras Raíces, iniciativa dedicada a recuperar historias, imágenes y prácticas de Santa Ana Tlachiahualpa y otras comunidades cercanas de la región. A partir del año 2008, su presencia en las calles y los caminos se fortaleció mediante investigaciones, exposiciones y encuentros comunitarios que han logrado convocar por igual a infancias, juventudes y personas adultas mayores. En esos trayectos, registrar las celebraciones colectivas y las costumbres locales se convirtió en un diálogo continuo con las personas de la comunidad, confirmando que cada relato compartido abre una senda nueva para comprender las transformaciones y el sentido del lugar donde viven.",
                            "En sus primeros recorridos utilizaba cámaras sencillas para registrar las imágenes que las familias le prestaban, esta experiencia le permitió saber que cada fotografía posee una historia detrás y que su recuperación requiere acercarse con respeto a las personas que las conservan. Así, descubrió que detrás de cada retrato descansan vínculos sensibles, pues algunas imágenes conllevan recuerdos íntimos o memorias familiares complejas que exigen un trato paciente y respetuoso, en esa dinámica colectiva, mientras su hermano asume las tareas de edición y organización de los archivos digitales, Héctor se mantiene cercano a las personas, a los objetos y al trabajo de campo, fortaleciendo sus saberes gracias al diálogo compartido con personas dedicadas a la historia y la memoria regional como el cronista Néstor Granillo, el profesor José Ovando, el historiador David Cabral que le impulsan a seguir en la labor que realiza, así como de Agusto Medina Sandoval quien marcó su vida con su importante visión a futuro para la difusión cultural de la zona.",
                            "A lo largo de los años, la falta de recursos y apoyo ha representado uno de los principales obstáculos para continuar con esta labor, sin embargo, la satisfacción de contribuir a su comunidad y el reconocimiento de las personas que valoran su trabajo lo han motivado a permanecer en ella. Hoy continúa recorriendo, preguntando y recopilando materiales, para Héctor, preservar la memoria significa evitar que las historias y las imágenes desaparezcan. Además, mantiene un fuerte vínculo con el cerro de Paula, pues disfruta de recorrerlo de forma continúa, conectándose con el paisaje y el territorio que da abrigo a su comunidad.",
                            "Así, su camino se ha forjado desde una curiosidad sincera, el diálogo respetuoso y la colaboración entre generaciones, con el anhelo de transmitir este aprecio por las raíces locales a las personas más jóvenes que habitarán el futuro y honrar a quienes quedan. Pese a las dificultades que ha encontrado, lo que motiva su esfuerzo cotidiano es la satisfacción personal de poner a su territorio en el mapa y que apodos cómo el que ahora también comparte su nieto “El Conejito” permanezcan en la mente de su pueblo. En sus pasos permanece la certeza: muchas veces las historias están ahí, esperando ser encontradas y compartidas."
                        ]
                    },
                    // (El colectivo tiene 2 pantallas; si las secciones 7 y 8 ya tienen video, aquí ya no cabe otro.)
                    fotos: []      // siguen después de las de la sección 8 (mismas vitrinas del colectivo)
                },
                // ───────── SECCIÓN 9 EN LA SALA (10.ª en esta lista) ─────────   Cierre · vitrinas y pantalla del espacio 9
                {
                    personaje: {
                        nombre: "Enrique Benjamín Durán Cruz",
                        vida: "1980",
                        rol: "Comunicador y promotor cultural",
                        nacimiento: "31 de marzo de 1980",
                        origen: "Ciudad de México · Tecámac",
                        foto: "assets/images/Imagenes/Seccion 10/foto8.webp",
                        cita: "La cultura es nuestro punto de reunión más allá de todas las formas de diferencia.",
                        semblanza: [
                            "A los 11 años, Enrique Benjamín Durán Cruz ya conocía algo que muchas personas descubren mucho después: que a veces el cariño también se expresa trabajando al lado de alguien. Mientras estudiaba, comenzó a apoyar a su madre en el taller familiar de costura y confección. En aquel espacio de esfuerzo cotidiano fue aprendiendo a observar, a ser responsable y a mirar la vida con una actitud solidaria. Nacido el 31 de marzo de 1980 en la Ciudad de México y criado en la colonia Pensil, siguió después su propio camino, estudió Contaduría pública en la ESCA Santo Tomás del Instituto Politécnico Nacional, aunque su curiosidad siempre lo llevó hacia otros lugares: la electrónica, la informática y, sobre todo, la posibilidad de encontrar maneras de conectar a las personas. A principios de los años 2000 llegó a Tecámac, allí encontró algo que había estado buscando sin saberlo: un lugar donde pudiera echar raíces. Junto a su esposa, Magda, comenzó una nueva etapa de vida y fue precisamente dentro de la familia donde surgió una idea que con el tiempo transformaría su relación con la comunidad. Tras la pérdida de la esposa de su suegro, Enrique buscó la manera de acompañarlo en su duelo, así nació Utopía Radio TV, primero como un pequeño espacio digital que le brindó para que pudiera escribir y declamar poesía. Lo que comenzó como una forma de estar cerca de un ser querido se transformó en un punto de encuentro para quienes buscan compartir sus saberes y la cultura. Con el tiempo, aquellos micrófonos recibieron a maestras, cronistas y talleristas hasta consolidar más de 30 programas con historias que rara vez encuentran difusión. Así, la plataforma ha dado voz a temas que van desde la danza del Medio Oriente y la filosofía, hasta el rock independiente y la cosmovisión de los pueblos originarios, reflejando la diversidad que habita la región.",
                            "Pero para Enrique, conocer la cultura no ha significado quedarse detrás de una pantalla. Con un mapa en mano, recorrió los doce pueblos originarios, acercándose a sus caminos y a sus toponimias ancestrales. Lo hizo desde la curiosidad y el aprendizaje autodidacta, enfrentando también las dudas y la falta de recursos que acompañaron la construcción de una plataforma independiente. En ese recorrido fue descubriendo que conocer un territorio también significa escuchar a quienes lo habitan, por eso, frente al crecimiento urbano que transforma aceleradamente la región, su trabajo busca abrir espacios donde las personas habitantes puedan volver a encontrarse con sus historias, sus conocimientos y sus propias voces.",
                            "Quizá por eso, cuando habla de su trayectoria, Enrique no coloca en el centro los equipos, los programas ni los reconocimientos. Habla de las personas, de las amistades construidas con quienes comparten el interés por preservar la memoria local, de quienes le han acompañado y, especialmente, de quienes estuvieron cerca de él en momentos de vulnerabilidad. Allí parece estar el verdadero sentido de todo lo construido: en los vínculos que permanecen después de una transmisión, de una entrevista o de una historia compartida, en esa convicción encuentra una frase que resume el camino recorrido y, quizá también, el propósito de seguir abriendo micrófonos: “La cultura es nuestro punto de reunión más allá de todas las formas de diferencia.”"
                        ]
                    },
                    video: {
                        titulo: "Carta Abierta a las Generaciones Futuras",
                        anio: "2026",
                        archivo: "https://www.youtube.com/watch?v=fuTZhtFWsvY",
                        descripcion: "Testimonio audiovisual dirigido a quienes habitarán mañana el valle. Un retrato de dónde venimos, del apego a la tierra y de las formas en que la cultura comunitaria sigue viva en cada rincón de la región."
                    },
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Charreada en el Lienzo Charro de Tecámac",
                            anio: "2011",
                            foto: "assets/images/Imagenes/Seccion 10/foto1.webp",
                            descripcion: "Charreada celebrada el 16 de septiembre de 2011 como parte de las fiestas patrias. El lienzo charro, recinto construido para la charrería, reúne a la comunidad en torno al deporte nacional y las costumbres de la región."
                        },
                        {
                            titulo: "Parroquia Santa Cruz Tecámac",
                            anio: "2018",
                            foto: "assets/images/Imagenes/Seccion 10/foto2.webp",
                            descripcion: "Registro del 5 de agosto de 2018, durante las festividades de la comunidad. El templo y su entorno son escenario de las tradiciones que dan cohesión a la vida del municipio."
                        },
                        {
                            titulo: "Segundo Encuentro de Escritores en Tecámac",
                            anio: "2019",
                            foto: "assets/images/Imagenes/Seccion 10/foto3.webp",
                            descripcion: "Encuentro celebrado el 1 de junio de 2019 para impulsar la literatura regional, el intercambio cultural y la participación de personas autoras de la localidad."
                        },
                        {
                            titulo: "El Kiosco de Santa María Ajoloapan",
                            anio: "2019",
                            foto: "assets/images/Imagenes/Seccion 10/foto4.webp",
                            descripcion: "Registro del 10 de julio de 2019. El kiosco, pieza central de la plaza, es a la vez arquitectura pública, punto de reunión y símbolo de identidad de la comunidad."
                        },
                        {
                            titulo: "La Tinta: Del Mitote al Mictlán, El Origen",
                            anio: "2019",
                            foto: "assets/images/Imagenes/Seccion 10/foto5.webp",
                            descripcion: "Presentación de este proyecto cultural y literario el 31 de octubre de 2019, en el marco del Día de Muertos, como una apuesta por mantener viva la memoria histórica y las tradiciones de la región."
                        },
                        {
                            titulo: "Los Reyes Acozac, Tecámac",
                            anio: "2020",
                            foto: "assets/images/Imagenes/Seccion 10/foto6.webp",
                            descripcion: "Registro del 8 de septiembre de 2020 en Los Reyes Acozac. Sus calles y su arquitectura local dan cuenta de la riqueza histórica y la identidad cultural del pueblo."
                        },
                        {
                            titulo: "XII Festival del Maíz en Santo Domingo Ajoloapan",
                            anio: "2022",
                            foto: "assets/images/Imagenes/Seccion 10/foto7.webp",
                            descripcion: "Duodécima edición del festival, celebrada en 2022 en Santo Domingo Ajoloapan: un encuentro dedicado al maíz nativo, a las tradiciones agrícolas y a la identidad biocultural de la región."
                        }
                    ]
                }
            ]
        },
        /* SALAS 2 A 7: una por cada línea de investigación del proyecto (Anexo 6).
           ⚠ REVISAR: las descripciones salen del texto del Anexo 6; ajústenlas con el equipo
           de investigación. Mientras una sala no tenga secciones, aparece "En preparación". */
        {
            id: 2,
            nombre: "Elementos culturales en peligro de desaparecer",
            descripcion: "Oficios tradicionales, rituales y prácticas comunitarias amenazadas.",
            /* LETREROS DE SECCIÓN («ESTACIÓN 01 · EL TORITO»…): colgados al centro del cuarto de cada sección,
               de frente a la puerta por la que se entra (sin esta línea se cuelgan de la viga junto a la primera obra) */
            letreros: "centro",

            /* CRÉDITOS DE LA SALA DE SANTA ANA: salen en los créditos del final (primero la colaboración de
               investigación, luego el grupo y al final el equipo de trabajo) y, en el cuarto que estaba libre
               (el «4» del mapa, donde está la carta de despedida), en cuatro RETABLOS de nombres colgados en los muros.
               Para corregir o agregar un nombre, escríbelo en su lista: el retablo y los créditos se reacomodan solos. */
            muroNombres: {
                titulo: "Personas participantes",
                texto: "Esta sala se construyó con las familias de Santa Ana Tlachiahualpa que compartieron sus fotografías, sus videos y su memoria.",
                grupos: [
                    { titulo: "Grupo Buscando Nuestras Raíces",
                      nombres: ["Marco Romo Quezada", "Héctor Romo Quezada", "David Cabral Ávila"] },
                    { titulo: "Colaboración de investigación",
                      nombres: ["Alan Abeldán", "Alexis Said Romo", "Carmen Pacheco Tenorio", "Daniel Chalqueño Romo", "Diego Ramos", "Dylan Romo", "Edith Romo Quezada", "Elizabeth Paz Santillán", "Emma Santillán", "Emmanuel Santillán", "Erick Orozco", "Eulalia Pacheco", "Gloria Ortiz", "Isaac Alemán", "Mariano Pacheco Tenorio", "Ofelia Romo León", "Patricia", "Reyna", "Tomás González"] }
                ],
                equipo: [
                    { rol: "Coordinación de investigación", nombres: ["Carlos Valentín González Pérez", "Denisse Aurea Gayosso Santos"] },
                    { rol: "Coordinación de diseño y programación del museo", nombres: ["Armando Alberto Armendariz Cruz"] },
                    { rol: "Coordinación de apoyo técnico", nombres: ["Beatriz Adriana Correa Juarez", "Diana Laura Mestre Velázquez", "Diana Paola Badillo Villeda", "Karen Michelle Mendoza Pascual", "Ingrid Jaqueline Navarrete Piña", "Jetzemani Monserratt Ortiz Jimenez", "Angel Roman Jimenez Bravo", "Alejandro Edilberto Fernández Téllez", "Erika Rojas Navarro", "Aisha Hernández Barragán"] },
                    { rol: "Dirección de diseño de proyectos", nombres: ["Alejandro Suarez Camargo"] },
                    { rol: "Dirección de finanzas, emprendimiento y coordinación de producción de proyectos", nombres: ["Cecilia Terrones Quiroz"] },
                    { rol: "Dirección de administración, recursos humanos y crecimiento", nombres: ["Diana Laura Terrones Quiroz"] },
                    { rol: "Dirección de ejecución de proyectos", nombres: ["Ana Karen González Pérez"] }
                ],
                apoyo: "Proyecto realizado con el apoyo del Instituto Mexicano de Cinematografía (Imcine), a través del Programa de Fomento al Cine Mexicano (Focine).",
                /* LOS RETABLOS (escena/retablos-de-creditos.js): x, z = un punto del piso a menos de 1 m del muro ·
                   mirar = hacia dónde ve (0 = hacia +z del plano, 90 = hacia +x, -90 = hacia -x, 180 = hacia -z) ·
                   muestra = qué lleva ("grupo:0" = el 1.er grupo, "equipo:0-2" = los cargos 1 a 3 del equipo) */
                retablos: [
                    { x: -21.6, z: -13.5, mirar: 90,  muestra: "grupo:0" },      /* muro del oeste */
                    { x: -6.9,  z: -13.5, mirar: -90, muestra: "grupo:1" },      /* muro del este */
                    { x: -19.3, z: -9.8,  mirar: 180, muestra: "equipo:0-2" },   /* muro del sur, a la izquierda de la puerta */
                    { x: -8.5,  z: -9.8,  mirar: 180, muestra: "equipo:3-6" }    /* muro del sur, a la derecha de la puerta */
                ],
                /* lo que acompaña a las vitrinas en el cuarto de los créditos */
                adornos: [
                    { tipo: "maqueta", modelo: "santa-ana", x: -14.2, z: -20.5, mirar: 0, titulo: "Santa Ana Tlachiahualpa", lugar: "La Danza del Torito Pinto · Día de Muertos · La Preciosa Sangre de Cristo" },   /* al centro: el pueblo con sus tres celebraciones y el Cerro de Paula al fondo; la placa ve hacia la puerta */
                    { tipo: "maguey", x: -15.7, z: -10.05 },              /* a los lados de la puerta */
                    { tipo: "maguey", x: -11.0, z: -10.05 },
                    /* a los lados de la recepción de despedida (muro del norte): cuatro vitrinas de museo con piezas en miniatura
                       de lo que se ve en las secciones, en el orden del recorrido (de izquierda a derecha, viendo el muro).
                       tema = "torito" | "ofrenda" | "rosario" | "sangre" · titulo / subtitulo = otro texto para la placa (opcional) */
                    { tipo: "vitrina", tema: "torito",  x: -21.3, z: -30.4, mirar: 0 },   /* torito pinto con sarape y corona de flores; sombrero con listones */
                    { tipo: "vitrina", tema: "ofrenda", x: -19.3, z: -30.4, mirar: 0 },   /* altar de tres niveles, arco de cempasúchil, calaveritas, pan, veladoras */
                    { tipo: "vitrina", tema: "rosario", x: -9.6,  z: -30.4, mirar: 0 },   /* letanía: libro de rezos en su atril, rosario, candeleros, flor de nube */
                    { tipo: "vitrina", tema: "sangre",  x: -7.6,  z: -30.4, mirar: 0 }    /* cruz en su calvario con paño rojo, corona de espinas, cirio y estandarte */
                ]
            },

            /* INTRODUCCIÓN, CONTEXTUALIZACIÓN Y CIERRE DE LA SALA 2
               ⚠ TEXTOS PROVISIONALES: pega aquí los textos definitivos (cada párrafo entre comillas y
               separado por coma). Si dejas un texto vacío, eso no se cuelga en la sala.
               · introduccion      → la carta de bienvenida, en la recepción del cuarto donde apareces
                                     (es lo primero del recorrido, como en las salas 1 y 3)
               · contextualizacion → otra recepción con su carta, en ese mismo cuarto (se lee después de la introducción)
               EL ORDEN DEL RECORRIDO (y del porcentaje): introducción → contextualización → en cada sección, su
               introducción y luego sus obras → cierre. Todas cuentan en el porcentaje de la sala.
               · cierre            → la carta de despedida, en la recepción del cuarto del fondo (el que
                                     no tiene obras); al leerla siguen los créditos
               Dónde va cada recepción: abajo, en "cartas". */
            introduccion: {
                titulo: "Elementos culturales en peligro de desaparecer",
                texto: [
                    "Te damos la bienvenida a la sala 2, “Elementos culturales en peligro de desaparecer”. Para comenzar, queremos hacerte una pregunta: ¿Qué importancia tienen las tradiciones en la unión y la identidad de un pueblo?",
                    "Esta sala muestra prácticas que dan identidad a Santa Ana Tlachiahualpa, desde la Danza del Torito Pinto, los rezos del Día de Muertos y el Recorrido de la Preciosa Sangre de Cristo. También reconoce a Buscando Nuestras Raíces, grupo independiente de la comunidad que, mediante el diálogo y el registro de audiovisual, trabaja para que estas historias, tradiciones y costumbres no queden en el olvido. La labor del grupo nos invita a preguntarnos por qué, a veces, valoramos más los modelos de vida ajenos que los saberes construidos por nuestros antecesores. Adéntrate en el espacio y conoce los detalles reunidos sobre 3 prácticas comunitarias características del pueblo. ",
                    "Durante décadas, la vida cotidiana de Santa Ana Tlachiahualpa estuvo estrechamente ligada al trabajo agrícola, la ganadería y la convivencia comunitaria. Fue a partir de esas dinámicas diarias y de la interacción constante con la tierra que nacieron y toman sentido las celebraciones que reflejan gratitud por las cosechas, reunían a distintas generaciones y fortalecían de manera profunda los lazos colectivos.",
                    "Deseamos que este espacio sea un punto de encuentro entre generaciones, donde podamos descubrir la riqueza cultural que nos rodea y pensar en nuevas maneras de cuidarla, reconstruir esta historia es un esfuerzo que apenas comienza, pero nos ayuda a conocer de dónde venimos y a decidir hacia dónde queremos ir. Esperamos que, al recorrerla, descubras de otra manera lo que tienes cerca y despiertes el interés por acercarse a las personas mayores para escuchar sus relatos. Esta experiencia también nos lleva a preguntarnos: ¿Qué estamos haciendo hoy por conocer y conservar nuestras tradiciones? "
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true
            },
            /* contextualizacion: texto + gráfica (imagen, su número, su nota) + bibliografía.
               grafica y bibliografia son opcionales: si no van, la hoja muestra solo el texto. */
            contextualizacion: {
                titulo: "¿Cómo ha cambiado Santa Ana Tlachiahualpa con el paso de los años?",
                texto: [
                    "Durante buena parte del siglo XX, la agricultura y la crianza de animales fueron fundamentales para el sustento de las familias de Santa Ana Tlachiahualpa, comunidad del municipio de Temascalapa. El trabajo de la tierra  estaba ligado a sus creencias, conocimientos y formas de vivir, pero con el paso del tiempo, otras actividades laborales han cobrado mayor importancia y el trabajo agrícola ha disminuido, como se observa en la gráfica 1. ",
                    "A estos factores, se suma la urbanización, los nuevos vínculos con el territorio, los cambios en la forma en que la gente se organiza y los actuales significados que se dan en el pueblo. Esto refleja que las tradiciones no son algo congelado en el tiempo, sino algo vivo que la comunidad va construyendo en conjunto y que cumplen un papel relevante en el desarrollo de sus actividades. ",
                    "Por ello, ponemos a tu disposición las tradiciones que forman parte de esta sala, cuyas prácticas y formas de participación han cambiado, se han adaptado o, en algunos casos, atravesado distintos periodos de interrupción. Esperamos que lo que aquí compartimos te permita descubrir otras miradas sobre aquello que forma parte de nuestra vida cultural. ",
                    "Datos obtenidos del Censo de Población y Vivienda del INEGI de los años 1950, 1980, 1990 y 2000, así como de las publicaciones de Información Socioeconómica Básica Regional del Estado de México de los años 2014 y 2020."
                ],
                grafica: {
                    titulo: "Gráfica 1.",
                    imagen: "assets/images/salas/sala-2-grafica-actividad-agricola.png",
                    alt: "Gráfica de barras «Cambios en la Actividad Agrícola en Temascalapa». Total de personas trabajadoras, agricultoras y del sector secundario y terciario: 1950: 2696, 2455 y 241; 1980: 4080, 1700 y 2380; 1990: 4967, 1403 y 3564; 2000: 9231, 1163 y 8068; 2014: 16100, 1437 y 14663; 2020: 20140, 927 y 19213.",
                    nota: [
                        "Debido a que no existen datos estadísticos específicos de Santa Ana Tlachiahualpa, se utilizan las cifras municipales como una aproximación a su contexto económico.",
                        "-El sector secundario corresponde a la industria, construcción y energía. ",
                        "-El sector terciario corresponde al comercio, transporte, servicios de salud, educación y turismo."
                    ]
                },
                bibliografia: [
                    "Instituto Nacional de Estadística y Geografía. (1950). Séptimo Censo General de Población (CPV) 1950. https://www.inegi.org.mx/programas/ccpv/1950/",
                    "Instituto Nacional de Estadística y Geografía. (1980). X Censo General de Población y Vivienda (CPV) 1980. https://www.inegi.org.mx/programas/ccpv/1980/",
                    "Instituto Nacional de Estadística y Geografía. (1990). XI Censo General de Población y Vivienda (CPV) 1990. https://www.inegi.org.mx/programas/ccpv/1990/",
                    "Instituto Nacional de Estadística y Geografía. (2000). XII Censo General de Población y Vivienda (CPV) 2000. https://www.inegi.org.mx/programas/ccpv/2000/",
                    "Instituto de Información e Investigación Geográfica, Estadística y Catastral del Estado de México. (2015). Información socioeconómica básica regional 2015. https://igecem.edomex.gob.mx/indole_social",
                    "Instituto de Información e Investigación Geográfica, Estadística y Catastral del Estado de México. (2022). Información socioeconómica básica regional 2022. https://igecem.edomex.gob.mx/indole_social"
                ]
            },
            cierre: {
                titulo: "La memoria sigue viva",
                texto: [
                    "En este espacio hemos compartido algunas de las tradiciones que han dado forma a la vida cultural de Santa Ana Tlachiahualpa: el Recorrido de la Preciosa Sangre de Cristo, la Danza del Torito y el Día de Muertos. Estas prácticas han experimentado transformaciones significativas debido al crecimiento rápido de las zonas urbanas, así cómo que, se ha dejado de sembrar la tierra, ha cambiado el entorno, la naturaleza, hay nuevas formas de trabajar y la desaparición poco a poco de los lugares donde la gente se unía es persistente. A esto se suma la creciente presión por la cercanía con el Aeropuerto Internacional Felipe Ángeles (AIFA) en la región, factores que en su conjunto han influido de manera profunda la convivencia y la manera de transmitir los conocimientos entre generaciones.",
                    "Reconocemos que esta investigación tiene vacíos, hay historias y detalles que no logramos recuperar, y esas preguntas sin respuesta muestran lo rápido que se pierde el conocimiento cuando no se transmite. Por eso creemos que, cuando los recuerdos, las experiencias y los saberes se encuentran, dejan de ser historias individuales para convertirse en parte de algo colectivo que puede ser difundido.",
                    "Frente a todos estos cambios acelerados, comprendemos que el territorio no es solo tierra; es memoria viva que nos da identidad, y que aquello que no se conoce, no se celebra, ni se ama,  no puede defenderse y es probable que quede en el olvido. Por ello, ante este riesgo, la pregunta es: ¿Qué podemos hacer hoy para que las tradiciones y conocimientos que nos identifican también formen parte del futuro?",
                    "Esta sala es resultado de un proceso de investigación y participación colectiva. Agradecemos profundamente a cada una de las personas que compartieron sus saberes para hacerla posible. Su generosidad nos permite reconocerlas como portadoras de memorias que merecen ser conocidas y transmitidas a las próximas generaciones para continuar esta lucha en el territorio."
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true
            },
            /* DÓNDE VAN LAS RECEPCIONES (mostrador con su vitrina, la carta y quien atiende, como en las salas 1 y 3).
               Cada una ocupa el espacio marcado en el mapa (la de cada sección es solo la vitrina, más abajo):
                 x, z  = el centro del muro donde va (coordenadas del plano)
                 mirar = hacia dónde ve el mostrador (0 = hacia +z del plano, 90 = hacia +x, -90 = hacia -x, 180 = hacia -z)
                 largo = metros de mostrador a lo largo del muro (hasta 18)
                 fijo: true = va exactamente ahí · adelante = separarlo del muro (metros), si el muro tiene relieve
                 figuraLado = de qué lado va quien atiende ("derecha" o "izquierda"); figura: false = sin persona
               Las de contextualización y de cada sección quitan solas los adornos sueltos del modelo que quedarían
               dentro del mueble (una maceta, el arriero): en la consola (F12) sale cuáles. Para dejarlos: despejar: false.
               seccion1, seccion2, seccion3 = la introducción de cada sección (su texto va en la sección, en "introduccion"). */
            cartas: {
                /* cuarto donde apareces: TODO el muro del norte, frente a ti (el plano del recorrido va encima) */
                introduccion:      { recepcion: true, x: -0.75, z: -8.4, mirar: 0, largo: 9.2, fijo: true, figuraLado: "derecha" },
                /* cuarto donde apareces: TODO el muro del sur (el de atrás al aparecer), de la esquina a la puerta de madera,
                   viendo hacia el centro del cuarto */
                contextualizacion: { recepcion: true, x: -0.45, z: 7.6, mirar: 180, largo: 8.6, fijo: true, figuraLado: "izquierda" },
                /* LA INTRODUCCIÓN DE CADA SECCIÓN: SOLO LA VITRINA CON SU CARTA (sin mostrador, sin persona y sin alfombra).
                   x, z = dónde va en el piso (busca sola el lugar libre más cercano) · mirar = hacia dónde ve la carta */
                /* El Torito: al entrar a la sección, viendo hacia el centro de la sección */
                seccion1:          { x: -9.0, z: 10.8, mirar: -30 },
                /* Día de Muertos: junto al muro que la separa de El Torito, viendo hacia la sección */
                seccion2:          { x: -25.2, z: 25.5, mirar: -90, adornos: "muertos" },   /* adornos: arco de cempasúchil, ollas con flores, veladoras, pétalos, calaverita y pan de muerto */
                /* La Preciosa Sangre de Cristo: entre la mampara y la esquina del muro del oeste, viendo hacia la sección */
                seccion3:          { x: -35.6, z: -11.9, mirar: 120 },
                /* cuarto del fondo sin obras (arriba a la derecha en el mapa): al centro del muro del norte, de 7 m
                   (antes ocupaba todo el muro); a sus lados, cuatro vitrinas con objetos de la sala (en "creditos.adornos") */
                cierre:            { recepcion: true, x: -14.45, z: -30.85, mirar: 0, largo: 7.0, fijo: true, figuraLado: "derecha" }
            },
            /* PLANO DEL RECORRIDO: colgado en el muro, arriba de la mitad libre de la recepción de bienvenida
               (como en las salas 1 y 3). x, z = el muro · y = altura de su centro · mirar = hacia dónde ve */
            plano: { x: -3.05, z: -8.35, y: 4.5, ancho: 2.9, alto: 2.9, mirar: 0 },
            /* piezas de la vida cotidiana que NO van en esta sala ("mesa" = mesita con silla, olla y sombrero en la pared) */
            sinVida: ["mesa"],
            secciones: [
                /* Las secciones de esta sala NO tienen personaje: son celebraciones.
                   Cada una lleva "nombre" (sale en el letrero, el plano y el rótulo de la sala 3D)
                   y "descripcion". Sus fotos y su video se agregan cuando los tengan:
                     · una foto  → copia el molde de "fotos" (las que quieras: la sección mide lo que traiga)
                     · el video  → quita las dos barras // de la línea "video"            */

                // ───────── SECCIÓN 1 ─────────   El torito
                {
                    nombre: "La Danza del Torito Pinto",
                    descripcion: "Celebración de La Danza del Torito Pinto en Santa Ana Tlachiahualpa.",
                    /* TEXTO INTRODUCTORIO DE LA SECCIÓN: va en su recepción (data.js → cartas.seccionN, arriba) */
                    introduccion: {
                        texto: [
                            "La danza del torito pinto es una representación tradicional que se realizaba en los años cincuenta durante la fiesta patronal de Santa Ana Tlachiahualpa, celebrada el 26 de julio en honor a Santa Ana y San Joaquín (patronos del pueblo), en esta actuación se entonan cantos religiosos para pedir bendiciones y favores a ambos santos, como salud, dinero, trabajo y bienestar familiar.",
                            "La historia narra la interacción entre la patrona de la hacienda de Paula y un grupo de arrieros, ella les encarga buscar un toro extraviado en los terrenos de la comunidad; durante la búsqueda, recorren y nombran lugares relevantes del pueblo como Tontiopa, Tetexcalpa, el Cerro Colorado y la Barranca del cerro de Paula. Buscando capturar al animal, simulan torearlo, realizando distintos movimientos frente a él, hasta sacrificarlo y repartir simbólicamente su carne entre la comunidad como un acto de compartir. Esta danza, se desarrolla a manera de obra con un tono cómico, con diálogos en forma de versos y la interpretación de los diversos personajes se hace de forma voluntaria, además, lleva un libreto, el cual aún se conserva gracias al resguardo de las familias locales.",
                            "Aunque se desconoce su origen exacto, se sabe que la danza dejó de presentarse de manera gradual: la migración de los años setenta y ochenta interrumpió su transmisión a las nuevas generaciones, y el cambio anual de mayordomías cambió su prioridad dentro de la organización, lo que en conjunto con la urbanización y los cambios en la actividad económica de agrícola a la industrial-comercial, influyeron para que se fuera dejando de realizar. Las últimas presentaciones fueron encabezadas por el señor Bonifacio Tenorio, quien conocía a fondo el libreto y coordinaba a las personas participantes junto con la mayordomía en turno.",
                            "Para Santa Ana Tlachiahualpa esta danza tiene un gran valor, pues fomenta la convivencia entre personas, mantiene vivos los nombres de lugares históricos y fortalece la identidad del pueblo al ser una pieza teatral característica de la comunidad. También, enriquece la fiesta patronal y brinda la oportunidad de que las personas muestren sus habilidades de interpretación. Por lo tanto, forma parte del patrimonio intangible de la región necesaria de ser rescatada, difundida y preservada."
                        ]
                    },
                    /* DOS VIDEOS: el 1 en la pantalla grande Punto_video1 y el 2 en Punto_video2.
                       ⚠ "archivo": pon aquí el nombre real del video (o su enlace de YouTube). */
                                           fotos: [
                        {
                            titulo: "Participantes de la danza del torito pinto",
                            anio: "Finales de la década de los años 70",
                            foto: "assets/images/Imagenes/Sala 2/Torito/1.webp",
                            descripcion: "Foto capturada al final de una interpretación de la danza, frente a la entrada de la iglesia de la comunidad de Santa Ana Tlachiahualpa. Aparecen del lado izquierdo Bonifacio Tenorio y del lado derecho Miguel Ramos, ambos caracterizados como los personajes de los arrieros.",
                            fuente: "Propiedad de Miguel Ramos, vecino de Santa Ana.",
                            punto: "cuadro"
                        },
                        {
                            titulo: "Participantes de la danza del torito pinto con las imágenes de Santa Ana y San Joaquín",
                            anio: "Finales de la década de los años 70",
                            foto: "assets/images/Imagenes/Sala 2/Torito/2.webp",
                            descripcion: "Foto capturada al final de una interpretación de la danza, al interior de la iglesia de la comunidad de Santa Ana Tlachiahualpa. Frente al altar mayor. Aparecen del lado izquierdo Jeronimo Arredondo y del lado derecho Teodoro Arredondo, ambos caracterizados como los personajes de los arrieros posan a lado de las imágenes de Santa Ana y San Joaquín.",
                            fuente: "Propiedad de Teodoro Arredondo, vecino de Santa Ana."
                        },
                        {
                            titulo: "Interpretación de la Danza del torito pinto en el atrio de la iglesia de Santa Ana Tlachiahualpa",
                            anio: "2017",
                            foto: "assets/images/Imagenes/Sala 2/Torito/3.webp",
                            descripcion: "Foto capturada durante una interpretación de la Danza del torito pinto en los primeros actos. Al centro aparece Héctor Romo Quezada, caracterizado como el personaje “mariscal de campo”.",
                            fuente: "Grupo Buscando nuestras raíces."
                        },
                        {
                            titulo: "Interpretación de la Danza del torito pinto en el atrio de la iglesia de Santa Ana Tlachiahualpa",
                            anio: "2017",
                            foto: "assets/images/Imagenes/Sala 2/Torito/4.webp",
                            descripcion: "Foto capturada durante una interpretación de la Danza del torito pinto. En primer plano aparece Pedro Medina, caracterizado como el personaje “Caporal de Alvarado”.",
                            fuente: "Grupo Buscando nuestras raíces."
                        },
                        {
                            titulo: "Participantes de la danza del torito pinto al interior de la iglesia de Santa Ana Tlachiahualpa",
                            anio: "2017",
                            foto: "assets/images/Imagenes/Sala 2/Torito/5.webp",
                            descripcion: "Foto capturada posterior a la interpretación de la Danza del torito pinto, al interior de la iglesia de la comunidad. Aparecen en fila superior de izquierda a derecha: Juan Palma, Juana Meneses (Organizadora), Smith Martínez, Pedro Medina, Alan Palma. Fila intermedia: Juan Carlos Lira, Rocío Romo, Osvaldo Navarrete, Raciel Romo, Fernanda Goméz, Sandra Medina, Mayra Medina, Ashley Palma, Erick Romo, Héctor Romo. Fila inferior: Julio Valdéz, Emiliano Gómez, Monse Villaseca, Iván Chalqueño.",
                            fuente: "Grupo Buscando nuestras raíces."
                        }
                    ],
                    videos: [
                        {
                            titulo: "Interpretación de la danza del torito pinto en el atrio de la iglesia de Santa Ana Tlachiahualpa",
                            anio: "2017",
                            archivo: "https://www.youtube.com/watch?si=gAHVYyqTUqJbfeCx&v=8EQso8F5yy0&feature=youtu.be",
                            descripcion: "Interpretación de la Danza del torito pinto en el atrio de la iglesia de Santa Ana Tlachiahualpa.",
                            fuente: "Grupo Buscando nuestras raíces.",
                            punto: "video1"
                        },
                        {
                            titulo: "Interpretación de la danza del torito pinto en el atrio de la iglesia de Santa Ana Tlachiahualpa",
                            anio: "2003",
                            archivo: "https://www.youtube.com/watch?v=F1dMHnw_8-A",
                            descripcion: "Interpretación de la Danza del torito pinto que recorre desde la plaza del pueblo hasta el atrio de la iglesia de Santa Ana Tlachiahualpa. Liderada por Bonifacio Tenorio.",
                            fuente: "Grupo Buscando nuestras raíces.",
                            punto: "video2"
                        }
                    ],
                },

                // ───────── SECCIÓN 2 ─────────   Día de Muertos
                {
                    nombre: "Día de Muertos",
                    descripcion: "Celebración de Día de Muertos en Santa Ana Tlachiahualpa.",
                    /* TEXTO INTRODUCTORIO DE LA SECCIÓN: va en su recepción (data.js → cartas.seccionN, arriba) */
                    introduccion: {
                        texto: [
                            "No es posible decir con exactitud cuál fue el inicio de esta práctica en la que se cantaba y rezaba en la entrada de los hogares o en su interior frente a la ofrenda durante la fiesta de Día de Muertos, en específico el 1 de noviembre por la noche. La comunidad de Santa Ana, al ser católica en su mayoría, apreciaba este acto voluntario en el que participaba cualquier persona que estuviera interesada o conociera las oraciones, las cuáles hacían referencia al retorno de las ánimas para llegar con sus familias a la comunidad y mediante la que se honraba a quienes abandonaron este plano terrenal, al terminar los rezos se generaba un momento de convivencia vecinal al compartir fruta de la ofrenda y tamales, este último alimento típico de la festividad.",
                            "Para la población de Santa Ana, el Día de Muertos es una de las fechas más importantes del calendario, sin embargo, con el paso del tiempo esta costumbre se ha desplazado debido a diversos factores: por un lado, las nuevas generaciones se han distanciado de la fe católica tradicional y la festividad actual suele excluir prácticas religiosas como los rezos; por otra parte, la acelerada urbanización, la inseguridad y el aislamiento han modificado las dinámicas vecinales, pues antes las viviendas no contaban con zaguanes y existía la confianza para recibir a la comunidad en casa. A ello se suman los procesos migratorios, que transforman las costumbres locales mediante el intercambio cultural, provocando que se adquieran nuevos significados.",
                            "Por ello, en este momento actual del país donde se intenta mostrar una visión del Día de Muertos con fines comerciales e influencias de otros países, resulta urgente reconocer, recuperar y fortalecer las formas locales en que esta festividad se ha celebrado y construido a lo largo de generaciones, así como la identidad cultural que se ha tejido en torno a ella."
                        ]
                    },
                    /* CINCO VIDEOS, en las pantallas Punto_video3 a Punto_video7 (la 1 y la 2 son del torito).
                       ⚠ "archivo": pon aquí el nombre real de cada video (o su enlace de YouTube). */
                                        fotos: [
                        {
                            titulo: "Ofrenda comunitaria",
                            anio: "2016",
                            foto: "assets/images/Imagenes/Sala 2/Dia_muertos/6.webp",
                            descripcion: "Ofrenda colocada en el kiosco de la plaza principal de la comunidad de Santa Ana Tlachiahualpa.",
                            fuente: "Grupo Buscando Nuestras Raíces."
                        },
                        {
                            titulo: "Letanía",
                            anio: "2016",
                            foto: "assets/images/Imagenes/Sala 2/Dia_muertos/7.webp",
                            descripcion: "Miembros de la comunidad realizan cantos religiosos frente a la ofrenda colocada en el kiosco de la plaza principal de la comunidad de Santa Ana. Se interpretan la noche del 1 de noviembre de 2016.",
                            fuente: "Grupo Buscando Nuestras Raíces."
                        }
                    ],

                    videos: [
                        {
                            titulo: "Letanía 1",
                            anio: "2016",
                            archivo: "https://youtu.be/vYtQW1gl5HY?si=3za8O3IRZdaOT2Ws",
                            descripcion: "Miembros de la comunidad realizan cantos religiosos frente a la ofrenda colocada en el kiosco de la plaza principal de la comunidad de Santa Ana. Se interpretan la noche del 1 de noviembre de 2016.",
                            fuente: "Grupo Buscando Nuestras Raíces.",
                            punto: "video3"
                        },
                        {
                            titulo: "Letanía 2",
                            anio: "2016",
                            archivo: "https://youtu.be/XYAmkBAT2TM?si=Uh9IWzBx8ZxOJMA4",
                            descripcion: "Miembros de la comunidad realizan cantos religiosos frente a la ofrenda colocada en el kiosco de la plaza principal de la comunidad de Santa Ana. Se interpretan la noche del 1 de noviembre de 2016.",
                            fuente: "Grupo Buscando Nuestras Raíces.",
                            punto: "video4"
                        },
                        {
                            titulo: "Letanía 3",
                            anio: "2016",
                            archivo: "https://youtu.be/jY0OpQKkL5I?si=g_2bVb7_AfNczKsC",
                            descripcion: "Miembros de la comunidad realizan cantos religiosos frente a la ofrenda colocada en el kiosco de la plaza principal de la comunidad de Santa Ana. Se interpretan la noche del 1 de noviembre de 2016.",
                            fuente: "Grupo Buscando Nuestras Raíces.",
                            punto: "video5"
                        },
                        {
                            titulo: "Reparto de ofrenda",
                            anio: "2016",
                            archivo: "https://youtu.be/ZCCeKamWNzA?si=9kZ5RPKgIPB0LN-a",
                            descripcion: "Un miembro de la comunidad recibe parte de la ofrenda colocada en el kiosco de la comunidad, en la mañana del dos de noviembre. Se resalta la frase de agradecimiento por lo regalado: “las ánimas benditas aumenten más”.",
                            fuente: "Grupo Buscando Nuestras Raíces.",
                            punto: "video6"
                        },
                        {
                            titulo: "El rosario frente a la ofrenda",
                            anio: "2016",
                            archivo: "https://youtu.be/6L5zdbBRw7A?si=3VcGbTD94w4SwcAN",
                            descripcion: "Manuel Tenorio, miembro de la comunidad conocido por rezar el rosario durante los funerales, entona el Santo Rosario frente a la ofrenda en el kiosco de la comunidad de Santa Ana a la mañana del 2 de noviembre.",
                            fuente: "Grupo Buscando Nuestras Raíces.",
                            punto: "video7"
                        }
                    ],
                    /* las dos imágenes se cuelgan solas en los lugares de foto que siguen a los del torito */
                },

                // ───────── SECCIÓN 3 ─────────   La Preciosa Sangre de Cristo  (antes «La Espiga»)
                {
                    nombre: "La Preciosa Sangre de Cristo",
                    descripcion: "Celebración de La Preciosa Sangre de Cristo en Santa Ana Tlachiahualpa.",
                    /* TEXTO INTRODUCTORIO DE LA SECCIÓN: va en su recepción (data.js → cartas.seccionN, arriba) */
                    introduccion: {
                        texto: [
                            "El Recorrido de la Preciosa Sangre de Cristo es una caminata de fe que se realiza actualmente el último domingo de octubre, en los campos agrícolas y ejidos que rodean la comunidad de Santa Ana Tlachiahualpa. Inicia en la iglesia del pueblo alrededor de las 8:00 de la mañana y pasa por lugares representativos como la parte baja del Cerro de Paula, Xalalpa, Cuatro Caminos y La Era de la Cruz, durante el camino las personas cargan una réplica de la imagen de la Preciosa Sangre de Cristo, adornada con mazorcas, milpas, espigas de trigo, frijol y comida que la gente del pueblo le agrega. El trayecto es acompañado por tractores y vehículos decorados, música de banda de viento, cohetería y alabanzas que son entonadas por las personas que asisten al recorrido, mostrando fuertemente su compromiso y devoción a la preciosa sangre. Hay varias paradas de descanso en las parcelas de la comunidad, en las que familias y las personas ejidatarias locales reparten alimentos y bebidas como un acto de compartir las bendiciones recibidas este año. El recorrido cierra cerca de las 5:00 pm en la iglesia con la llegada de la imagen y la comunidad, para compartir la misa del día. Al finalizar, se brinda un pequeño alimento como agradecimiento del recorrido.",
                            "No obstante, esto no siempre fue así, ya que si bien en los ochenta y noventa se realizaba el recorrido, este no contemplaba la misma distancia, ni los mismos espacios, de acuerdo con los testimonios de las personas entrevistadas, en esos años se realizaba entre mayo y junio en la celebración del Corpus Christi, con el objetivo de solicitar que las lluvias llegaran al pueblo, pues eran meses de sequía que podían afectar la principal actividad económica de ese entonces, la agricultura. También se brindaba comida y bebida a quienes asistían, siendo esta una celebración de menor tamaño. Algunas voces cuentan que cerca de los años 2000 la celebración se detuvo, por motivos como: conflictos en la iglesia, desinterés del padre en turno por realizarla, falta de apoyo en la organización, deterioro de la imagen, así como por los cambios relacionados con la urbanización del territorio.",
                            "Es hasta que en el año 2008, un personaje importante del pueblo Mariano Tenorio, retomó la tradición a solicitud de los ejidatarios que atravesaron períodos de sequía prolongada, encontrándose también con nuevos retos, como: quedar al frente de la organización, dialogar con la mayordomía y fiscalía de la iglesia para gestionar el recorrido, hacerse cargo de cuidar la imagen e invitar a más personas de la zona a participar. Los primeros años fueron difíciles y con poca asistencia, pero conforme la gente fue viendo los milagros que la Preciosa Sangre es capaz de conceder, se fueron sumando al recorrido, expandiéndolo a rodear los caminos del Cerro de Paula y de la comunidad, incluso les alentó a construir una Capilla especial en el camino de la Nopalera para allí celebrar la misa, dando como resultado, que les lloviera con intensidad en el recorrido.",
                            "Casi 11 años fueron los que el recorrido estuvo activo en la actualidad, adquiriendo mayor participación y difusión entre las personas adultas de Santa Ana Tlachiahualpa, cambiando también su fecha, fijándose en octubre como un acto de agradecimiento por la cosecha, trabajo, salud, vida, bienestar de las familias o por algún favor recibido. Al llegar el año 2020, la pandemia global por el coronavirus pondría una pausa a esta celebración durante 6 años.",
                            "Es hasta el año 2026 que tras superar situaciones complicadas, Mariano, junto al comité campesino, con ayuda de la fiscalía y la mayordomía de junio de la iglesia se han unido para obtener ingresos y gestionar el recorrido, logrando que esta tradición se realice una vez más, aunque ahora el nuevo enfrentamiento es la poca asistencia, la falta de difusión, los cambios en las creencias de las personas, la longitud del recorrido, así como la llegada de nuevas generaciones que poco conocen de la memoria agrícola de Santa Ana Tlachiahualpa.",
                            "Esta tradición es parte del patrimonio cultural del pueblo y hoy corre el riesgo de disiparse por cuestiones como la urbanización, el abandono del campo, sus altos costos, la falta de participación de las nuevas generaciones y que quienes lo organizan se van haciendo cada vez mayores, por eso es prioritario fortalecer su continuidad y transmisión, pues ayuda a nombrar que en Santa Ana hubo una memoria campesina, que busca mantenerse encendida con una de las tradiciones que han definido su identidad local."
                        ]
                    },
                    /* ORDEN DE ESTA SECCIÓN, de izquierda a derecha alrededor del cuarto (desde la entrada: muro de la izquierda,
                       el del fondo y el de la derecha). "lugar" en cada foto o video = su número en esa fila (1 = el primero):
                       video 1, video 2, video 3, foto 1, video 4, foto 2, foto 3, foto 4, foto 5, foto 6.
                       Las huellas, el recorrido guiado y Siguiente/Anterior siguen el mismo orden. */
                    ordenPuntos: "alrededor",
                    /* los lugares de este cuarto en el modelo (Museo2.glb): 3 pantallas en el muro de la izquierda y 7 cuadros */
                    lugares: ["video8", "video9", "video10", "cuadro7", "cuadro8", "cuadro9", "cuadro10", "cuadro11", "cuadro12", "cuadro13"],
                                        /* VIDEOS: 1, 2 y 3 en sus pantallas (Punto_video8, 9 y 10); el 4 en Punto_cuadro.008 */
                    videos: [
                        {
                            titulo: "Descanso en Recorrido de la Preciosa Sangre de Cristo",
                            lugar: 1,
                            anio: "2016",
                            archivo: "https://youtu.be/D6JiOhcQHLI?si=R6GKad4xvNaMI8At",
                            descripcion: "Se trata de una pequeña parada durante el recorrido de la Preciosa Sangre de Cristo. En esta pausa la familia Balderas Tenorio reparte un refrigerio a las personas asistentes del recorrido, esto en consonancia con la intención del recorrido: dar gracias por los beneficios obtenidos a lo largo del año. También se observa la quema de pirotecnia. ",
                            fuente: "Grupo Buscando Nuestras Raíces ",
                            punto: "video8"
                        },
                        {
                            titulo: "Preludio a la misa de acción de gracias",
                            lugar: 2,
                            anio: "2016",
                            archivo: "https://youtu.be/y9X5F3qRO5I?si=YYcwbPlJGfra-nCB",
                            descripcion: "Se observa el cortejo del recorrido detenido previo a ocupar el espacio donde se llevará a cabo la misa de acción de gracias en un terreno comunal en las afueras del pueblo de Santa Ana Tlachiahualpa. La misa era la parte final del recorrido. ",
                            fuente: "Grupo Buscando Nuestras Raíces ",
                            punto: "video9"
                        },
                        {
                            titulo: "Preludio a pausa de recorrido",
                            lugar: 3,
                            anio: "2016",
                            archivo: "https://youtu.be/2JThJMXEkFg?si=y-RgO_04B1_rVgsL",
                            descripcion: "Se trata de una toma del cortejo que realiza el Recorrido de la Preciosa Sangre de Cristo, previo a la pausa en la que se compartirán alimentos por parte de la familia Balderas Tenorio. ",
                            fuente: "Grupo Buscando Nuestras Raíces",
                            punto: "video10"
                        },
                        {
                            titulo: "Regreso de la imagen a la iglesia de Santa Ana Tlachiahualpa.",
                            lugar: 5,
                            anio: "2026",
                            archivo: "https://youtu.be/ZgbcTLW4Hj4?si=GkhN6D-A3BHq9iFm",
                            descripcion: "Video grabado al terminar el recorrido, donde se muestra el regreso de la procesión a la entrada de la iglesia local entre humo de copal, música de banda y el acompañamiento de la comunidad.",
                            fuente: "Fundación Xilu Xahui."
                        }
                    ],

                    fotos: [
                        {
                            titulo: "Recibimiento de la imagen de la Preciosa sangre de Cristo en el Recorrido de la Preciosa Sangre de Cristo",
                            lugar: 4,
                            anio: "2016",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/1.webp",
                            descripcion: "Se trata de una toma del cortejo que realiza el Recorrido de la Preciosa Sangre de Cristo, es recibido por el sacerdote que realizará la misa de acción de gracias.",
                            fuente: "Grupo Buscando Nuestras Raíces"
                        },
                        {
                            titulo: "Recibimiento de la imagen de la Preciosa sangre de Cristo en el Recorrido de la Preciosa Sangre de Cristo 2",
                            lugar: 6,
                            anio: "2016",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/2.webp",
                            descripcion: "Se trata de una toma del cortejo que realiza el Recorrido de la Preciosa Sangre de Cristo, es recibido por el sacerdote que realizará la misa de acción de gracias.",
                            fuente: "Grupo Buscando Nuestras Raíces"
                        },
                        {
                            titulo: "Salida del recorrido de la Preciosa Sangre de Cristo en el atrio de la iglesia",
                            lugar: 7,
                            anio: "Sin fecha",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/3.webp",
                            descripcion: "Se trata de una toma del cortejo que realizará el Recorrido de la Preciosa Sangre de Cristo, que se encuentra en el atrio de la iglesia de Santa Ana Tlachiahualpa, previo a partir.",
                            fuente: "Grupo Buscando Nuestras Raíces"
                        },
                        {
                            titulo: "Reunión de personas ejidatarias y organizadoras junto a la imagen.",
                            lugar: 8,
                            anio: "2026",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/4.webp",
                            descripcion: "Foto tomada durante una parada en “Cuatro Caminos”. Del lado izquierdo posan las personas ejidatarias y organizadoras de la tradición, algunas sosteniendo cañas de maíz; del lado derecho está la imagen religiosa acompañada de una ofrenda de pan y espigas.",
                            fuente: "Fundación Xilu Xahui."
                        },
                        {
                            titulo: "Convivencia entre personas organizadoras, mayordomía y familia anfitriona.",
                            lugar: 9,
                            anio: "2026",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/5.webp",
                            descripcion: "Foto tomada durante una pausa del recorrido. Al centro está la imagen religiosa adornada con un arco de milpas y mazorcas; a la izquierda aparecen integrantes (Edith Romo) de la mayordomía 2026-2027 junto a Mariano Tenorio, y a la derecha se ve a Emma y Jerónimo, familia que recibió una parada de la procesión.",
                            fuente: "Fundación Xilu Xahui."
                        },
                        {
                            titulo: "Recorrido de la imagen por los campos de Santa Ana Tlachiahualpa. ",
                            lugar: 10,
                            anio: "2026",
                            foto: "assets/images/Imagenes/Sala 2/Preciosa_sangre/6.webp",
                            descripcion: "Foto tomada durante el recorrido en la comunidad de Santa Ana Tlachiahualpa. En primer plano, de espaldas, se ve a quienes acompañan la imagen de la Preciosa Sangre de Cristo adornada con ramas verdes; al fondo, en el cielo nublado, se observa un avión que forma parte de las rutas del Aeropuerto Internacional Felipe Ángeles (AIFA), mostrando cómo este megaproyecto está presente en el paisaje actual del pueblo.",
                            fuente: "Fundación Xilu Xahui. "
                        }
                    ],
                },

                /* ───────── SECCIÓN 4 ─────────   Créditos
                {
                    nombre: "Personas participantes",
                    descripcion: "Gracias a quienes compartieron su tiempo, su memoria y su trabajo para rescatar estas celebraciones de Santa Ana Tlachiahualpa.",
                    /* Una persona por renglón. "rol" = lo que hizo (testimonio, fotografía, entrevista…).
                       Se cuelga como una placa grande en la sala 3D y también sale en los créditos del final.
                       Los renglones con "nombre" vacío no se muestran. 
                    participantes: [
                        { nombre: "", rol: "" },
                        { nombre: "", rol: "" },
                        { nombre: "", rol: "" }
                    ]
                } */
            ]
        },
        {
            id: 3,
            nombre: "Participación histórica de las mujeres",
            /* sin el papel picado de temporada colgado de las vigas (la sala 3 lo quitó) */
            sinPapelPicado: true,
            descripcion: "Mujeres que sostuvieron la economía de sus hogares, la vida de sus pueblos y la defensa del territorio.",

            /* INTRODUCCIÓN DE LA SALA (la carta de bienvenida de la recepción, como en la sala 1) */
            introduccion: {
                titulo: "Participación histórica de las mujeres",
                texto: [
                    "Te damos la bienvenida a la sala 3 “Participación histórica de las mujeres”. Queremos comenzar con una pregunta; si las mujeres siempre hemos sido la mitad de la población y hemos sostenido la vida todos los días, ¿por qué la historia se cuenta como si los hombres hubieran hecho todo solos?",
                    "Entre 1950 y 1990, en el corazón de Tecámac y sus pueblos originarios, cientos de mujeres transformaron su entorno desde las labores cotidianas. Durante generaciones, la historia se ha contado a medias, dejando fuera sus vivencias y saberes como si los pueblos se hubieran levantado solos, por ello, los testimonios obtenidos en esta investigación recuperan sus nombres, los quehaceres y los espacios más allá del doméstico desde los que sostuvieron la vida mientras nuestras comunidades crecían. En este sentido, mirar nuestro pasado desde las voces de las mujeres no ha sido únicamente una decisión metodológica; ha sido un acto necesario de convicción, justicia y ternura hacía nuestras raíces.",
                    "La investigación se realizó de manera conjunta con más de 250 personas adultas mayores participantes de los Centros Comunitarios del Bienestar (CCB) pertenecientes al Sistema Nacional para el Desarrollo Integral de la Familia del municipio de Tecámac, algunos grupos independientes de adultas mayores, vecinas, amigas, tías, abuelas y madres quienes a través de un ejercicio de diálogo colectivo recuperaron los nombres, años y actividades presentes en esta sala.",
                    "Deseamos que este espacio dignifique a las mujeres al sacar del silencio su trabajo diario y reconocerlas como el pilar que ha sostenido a nuestros territorios, al mismo tiempo, buscamos que todas las personas puedan reconocerse en el ejemplo de sus abuelas, madres, tías, hermanas y vecinas, descubriendo en sus raíces un motivo de orgullo y certeza de que también pueden transformar su entorno.",
                    "Sabemos que este esfuerzo pionero en visibilizar sus nombres es apenas un paso para crear una historia más igualitaria, es por ello que, te invitamos a recorrer la sala desde este enfoque y preguntarte: ¿Qué mujeres sostienen tu historia y la de tu comunidad hoy, y qué se ha hecho por reconocerlas?"
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true
            },
            /* CIERRE DE LA SALA (la carta de despedida de la recepción del cierre, en la esquina de 45°) */
            cierre: {
                texto: [
                    "En este espacio, se comparten nombres de mujeres originarias de nuestros pueblos que a través de sus saberes contribuyeron a los ámbitos económico, social, sanitario, eclésiastico y educativo, contrastado con todos los espacios que las mujeres han logrado conquistar en la actualidad. Reconocemos que sin duda aún hay muchas aportaciones y nombres por rescatar, pero confiamos en que este primer paso sea la semilla que inspire a nuevas manos a continuar este camino.",
                    "Deseamos que esta sala contribuya a reconocer que la historia tradicional al borrar a nuestras antecesoras ha favorecido a que hoy se mantengan las violencias psicológicas, económicas y físicas para las mujeres mexiquenses. En nuestra entidad, casi el 80% de las mujeres ha vivido algún tipo de violencia a lo largo de su vida (INEGI, 2021), y miles continúan cuidando solas sus hogares aún teniendo empleos de tiempo completo, prolongando la precariedad y la exclusión femenina de los espacios de decisión.",
                    "Hoy abundan discursos que intentan convencernos de que el mundo lo mueven unos cuantos hombres, que cuidar es debilidad y que la vulnerabilidad es una amenaza. Basta mirar la historia de nuestras propias familias para desmontar esa mentira: sin las manos, el cariño y el trabajo diario de las mujeres ningún pueblo habría sobrevivido, visibilizar el pasado no es un ejercicio estático: es una postura urgente frente a un territorio donde la deuda con la vida, la justicia y la dignidad de las mujeres sigue abierta. No basta con mirar atrás sintiendo nostalgia, debemos defender la verdad de que la vida solo se sostiene en comunidad, con respeto y entre iguales.",
                    "Esta sala es resultado de un diálogo colectivo, a cada una de las personas que la hicieron posible; nuestro más profundo agradecimiento."
                ],
                firma: "Fundación Xilu Xahui y Fundación FADIS",
                logos: true
            },
            /* LA RECEPCIÓN con la carta: pegada al muro del tambor de la ENTRADA (frente a la puerta
               principal), delante del tablero de madera: girada igual que el tablero (mirar: -43.76) y
               separada 1.5 m (adelante): el vestíbulo se acomoda solo al espacio que queda. Quien atiende va a la derecha; el plano del recorrido
               queda colgado arriba de la otra parte del mostrador (ver "plano"). */
            cartas: {
                introduccion: { recepcion: true, x: -1.35, z: 6.04, mirar: -43.76, largo: 9.4, fijo: true, adelante: 1.5, figuraLado: "derecha" },
                /* la despedida: en la zona de «Personas participantes» (la esquina de 45°, junto al cierre), contra el
                   muro del tambor y mirando hacia el balcón, igual que la bienvenida; separada 1.5 m del muro */
                cierre:       { recepcion: true, x: 22.44, z: 5.64, mirar: 45, largo: 9.4, fijo: true, adelante: 1.5, figuraLado: "derecha" }
            },
            /* AL APARECER: siempre miras hacia la recepción (x, z = el punto del plano hacia donde ves) */
            aparicion: { mirarA: { x: -4.2, z: 8.9 } },
            /* (x, z en el frente del tablero de madera del muro: así el plano queda encima de él, no detrás) */
            plano: { x: -2.16, z: 5.44, y: 4.2, ancho: 2.9, alto: 2.4 },
            /* COLORES DE LA RECEPCIÓN (vitrina-de-las-cartas.js, modo Antiguo): los de las vitrinas de la sala, para que la
               bienvenida y la despedida combinen: madera oscura, rojo, vino, oro y crema */
            paletaRecepcion: {
                /* los mismos de las vitrinas de Museo3.glb: madera #422721, madera interior vino #5b1b24, oro #dba847 */
                madera: "#422721", madera2: "#2b1915", laton: "#dba847", terciopelo: "#5b1b24",
                papel: "#fbf3e0", papel2: "#efe2c4", tinta: "#3a1a10", suave: "#6a5560", acento: "#5b1b24", lacre: "#821e2e",
                halo: "#dba847", panel: "#5b1b24", marmol: "#ddd2be", lampara: "#826399",
                tapete: "#5b1b24", tapete2: "#dba847", tapete3: "#826399"
            },
            /* VESTÍBULO DE ENTRADA (escena/vestibulo-galeria.js): alfombra roja de la puerta al mostrador,
               postes con cordón, marquesina de focos, caballetes con los carteles de la sala, letrero
               «Comienza aquí» y macetas. muro = centro del muro de la recepción · puerta = centro de la
               puerta principal (las dos caras de adentro, en el plano) · comienza = un punto de la sección 1 */
            vestibulo: {
                muro: { x: -1.42, z: 6.12 },          /* el frente del tablero de madera donde se apoya el mostrador */
                puerta: { x: -9.80, z: 14.49 },
                anchoMuro: 13.6,
                anchoFachada: 22.0,
                comienza: { x: -10.75, z: -6.39 },
                /* el letrero «Comienza aquí»: muévelo cambiando x, z (en el plano). Si borras esta línea,
                   se acomoda solo junto al tapete de la recepción. */
                letrero: { x: -7.64, z: 3.85 },
                /* las dos columnas de anuncios (con las fotos de la sala) y la vitrina del rebozo: igual que el
                   letrero, se mueven cambiando x, z; si borras la línea, se acomodan solas */
                columnas: [ { x: -10.54, z: 9.72 }, { x: -5.03, z: 15.24 } ],
                vitrina: { x: 0.94, z: 12.66 }
            },
            /* VESTÍBULO DE CIERRE (el mismo diseño que la entrada, en la esquina de 45°): alfombra del balcón
               al mostrador de la despedida, marquesina «Gracias por su visita», cartel de agradecimiento,
               letrero «Salida · por la entrada principal» (la única puerta del museo), columnas con fotos, macetas, papel picado y el libro
               de visitas en su vitrina. muro = el muro del tambor (detrás del mostrador) · puerta = el balcón ·
               comienza = hacia dónde apunta el letrero «Salida». Se mueven igual que en la entrada (letrero,
               columnas, vitrina). */
            vestibuloCierre: {
                muro: { x: 22.44, z: 5.64 },          /* el centro del muro del tambor (detrás del mostrador) */
                puerta: { x: 31.29, z: 14.49 },       /* el centro del balcón de la fachada */
                anchoMuro: 13.6,
                anchoFachada: 22.0,
                comienza: { x: -7.67, z: 13.31 },     /* el letrero «Salida» apunta hacia la entrada */
                /* el camino de la galería (por donde pasan las huellas) queda libre: de 5.4 a 9.8 m del muro */
                paso: { desde: 5.4, hasta: 9.8 },
                /* aquí no hay puerta: sin postes, alfombra larga ni tapete; «Hasta pronto» cuelga sobre el mostrador */
                sinPuerta: true
            },
            /* MURO DE LOS NOMBRES (escena/muro-de-nombres.js): la zona de abajo del mapa (entre el cierre y la
               entrada) se vuelve el lugar de las personas participantes: retablos con todos los nombres junto a la
               puerta del jardín y en el muro de afuera, un árbol de la vida con un medallón por comunidad, pétalos
               de cempasúchil y luciérnagas. El paso de en medio (de un lado de la galería al otro) queda libre.
               muro = centro del muro del tambor (el de la puerta del jardín) · fachada = centro del muro de afuera ·
               paso = franja libre (m desde el muro) · puerta = mitad del ancho libre frente a la puerta del jardín.
               Para agregar o corregir un nombre basta con escribirlo en su lista: los retablos se reacomodan solos. */
            muroNombres: {
                muro: { x: 10.7465, z: 10.478 },
                fachada: { x: 10.7465, z: 22.998 },
                paso: { desde: 3.8, hasta: 8.6 },
                puerta: 2.25,
                titulo: "Nuestra memoria tiene nombre",
                texto: "Esta sala se construyó en diálogo con más de 250 personas adultas mayores de los Centros Comunitarios del Bienestar (CCB) del DIF Tecámac, con grupos independientes, vecinas, amigas, tías, abuelas y madres. Estos son sus nombres.",
                grupos: [
                    { titulo: "Colaboración de investigación", etiqueta: "",
                      nombres: ["Bárbara María de los Ángeles", "Bárbara Martínez Ramos", "Emma Ortega Moreno", "Frabiana Sandoval Izquierdo", "Juana Martínez", "Juana Rodríguez Ramírez", "Leticia de la Cruz", "Luz María Morales González", "Magdalena Santana Tovar", "María Candelaria Ortega Meneses", "María de la Luz Carrillo Romero", "María de Lourdes Rosas Méndez", "María Florentina Galindo Martínez", "María Guadalupe", "María Luisa Bustamante Aguilar", "María Martha Almaraz Redondo", "Maria Tenorio Hernández", "María Teresa Sandra Labastida", "Nicolasa Hernández Urbano", "Piedad Guadalupe Pérez Cruz", "Reyna Martínez Ramos", "Sonia Balderas Arrieta", "Tania Santillán Hernández"] },
                    { titulo: "San Pedro Atzompa", etiqueta: "CCB",
                      nombres: ["Adela Guzmán Díaz", "Anselma Ocampo", "Araceli Reyes Velázquez", "Bárbara García Galindo", "Beatriz Carrillo Granados", "Benito Casteñón Rodríguez", "Bertha G. H.", "Concepción Mata Castillo", "Domitila Pérez Lara", "Eneyda Serrano Reyes", "Francisca Velázquez Martínez", "Guirmina García", "Inés Plácido Nolan", "Juliana Mata Castillo", "Eva María Lagunes Chávez", "Ma. Luisa Calderón C.", "Macrina Pérez Rodríguez", "Manuel Báez Ramos", "María Avelina Hernández", "María Guadalupe Bárcenas Romero", "María Guadalupe Cítara", "María Hilaria Velázquez", "María Inés Nuñez Hernández", "María Rivera Acosta", "María Silvia Ramírez", "Olga Esther Reyes Ramírez", "Rosa María Abel Prado", "Rosa María Juez", "Rufina Mata Castillo", "Susana Trejo"] },
                    { titulo: "San Pablo Tecalco", etiqueta: "CCB",
                      nombres: ["Abraham de la Luz Alvarez", "Alfonso Hernández Palma", "Asunción Evangelista R.", "Beatriz Curiel Alcántara", "Beatriz Garduño García", "Donacila P. Sanchez Pérez", "Esperanza López", "Guadalupe Serafín Maya", "José Escolástico Diaz Sánchez", "Josefina Rivera", "Julieta Torres Rejón", "Julieta Valdemiz Jiménez R.", "Lourdes Gutierrez Ruiz", "Lourdes Hernández Jandete", "Ma. del Carmen Trujillo Ramírez", "Ma. Magdalena Frayoso Valle", "Margarita Gómez", "María Batillo Quintanar", "María Beatriz Palacios Juárez", "María de Leordo Hernández", "María del Carmen Ortega", "Martha Beatriz Armandáriz", "Martín Calderón Moreno", "Martín Durango H.", "Martina Guadalupe Cervantes Flores", "Paula Socorro Sánchez Sánchez", "Romero Facio Grospera", "Rosa Ibarra García", "Socorro Evangelista R.", "Tomasa Mata Arbizus", "Yolanda Pérez M.", "Yolanda Sánchez Vidal", "Zenaida Adoración Romo Ramírez", "Zenón Palacios Martínez"] },
                    { titulo: "Santa María Ajoloapan", etiqueta: "CCB",
                      nombres: ["Alberto Hernández García", "Aurora González Fernández", "Catalina Lozano", "Delia Ramos Palomar", "Guadalupe Palomares García", "Guadalupe Posadas Sánchez", "Inés Olvera Tábora", "Juan Adrian Sánchez", "Juana Rodríguez García", "Luz Ma. Arreola Trenado", "María Alejandra Tenorio Flores", "María de los Ángeles D.", "María de los Ángeles Hipólito González", "María de Lourdes Rosales Gonzáles", "María Luisa Nava Sánchez", "Martha Marcias Reyes", "Mónica A. Alarcón Castillo", "Rosa María Tiburcio Roa", "Simona Rodríguez", "Sofía Quezada Ortiz", "Vicente Sánchez Rosas"] },
                    { titulo: "San Martín Azcatepec", etiqueta: "CCB",
                      nombres: ["Adela M. M.", "Alicia Hernández", "Anastacia Flores Gutierrez", "Ángel Trego Aguilar", "Bernardina Corpus Murillo", "Blanca Estela Chávez", "Carlos Álvarez Mtz.", "Cirila Hernández", "Cupertina Morales", "Dolores Pérez Morales", "Enriqueta Cruz Hdz.", "Fidencio Dario", "Gloria López B.", "Guadalupe Pérez Morales", "Guillermo Balderas Torres", "Honorina Hernández S.", "Juana Balderas Torres", "Juana Chávez Flores", "Juanita Pérez Godinez", "Lorenzo Maldonado", "Lupita Sandoval Dionisio", "Ma. de la Luz Martínez Ortiz", "Margarita Aquino Cordova Ramirez", "Margarita Bastida Lara", "María Inés Amalia", "Ofelia Fierro Hernández", "Olivia Camacho", "Rosa Ma. Beltrán", "Sergio Lucas Morales", "Teresa Flores"] },
                    { titulo: "San Francisco Cuautliquixca", etiqueta: "CCB",
                      nombres: ["Asención Islas Soto", "Asención Rojo Valdez", "Belén Velázquez Medina", "Catalina", "Cirila García Cortes", "Defilia Fuentes Aguilar", "Díaz Rosario Maximiliano", "Ebisa Díaz Mendoza", "Edonia Juárez Ordóñez", "Elsa Castro Guerrero", "Emma Carrillo López", "Emma Castro Ramirez", "Enedina Reyes Martínez", "Enrique Arroyo Duclos", "Evelia Brizuela Marga", "Felicitas Hernández Cruz", "Félix Guzmán Pérez", "Fernando Salazar Rivera", "Fortunata Rojo Angeles", "Francisca Toledo Alonso", "Guadalupe León Reyes", "J. Esteban Muñoz Trejo", "Juan Olivares Villagran", "Julio Trejo Reséndiz", "Justina Acosta", "Laurencia Villagrán Chich", "Lucia Ávila Díaz", "Luz del Carmen Silva M.", "Ma. Elena Palacios Ramírez", "Ma. Eugenia V. R.", "Ma. Isabel Ramirez Juarez", "Ma. Luisa Lilia Pacheco", "Ma. Silvia Sánchez Barrera", "Manuel Villegas Loyola", "Margarita Cruz Morales", "Margarita Elizalde Borra", "María de Lourdes Andrade Romero", "María del Carmen Bolaños Ramos", "María Isabel Arroyo Duclos", "María Luisa Arroyo Duclos", "María Maxmina Hernández Díaz", "Marina Contreras Peralta", "Mario Saldaña P.", "Martha León Moreno", "Matilde Sánchez Godínez", "Mercedes Veliz Solis", "Mirna Socorro Chávez Besares", "Olga Villa Hernández", "Pablo Muñoz Lora", "Patricia Nereyda Valdéz Sosa", "Paula Sánchez Cortez", "Pedro Villegas Rodríguez", "Reyna León Moreno", "Rosa María Palomino", "Rubí Morales Telles", "Ruperta Islas Ramírez", "Sirica Santillan Jiménez", "Socorro Cruz Sánchez", "Sra Portillo"] },
                    { titulo: "Los Reyes Acozac", etiqueta: "CCB",
                      nombres: ["Ana Ma. Alvarado", "Antonio M. Melendez Villanueva", "Blanca Luz Pérez López", "Carmela Villedas Vera", "Celia Medina García", "Clara Segovia", "Clementina Sánchez", "Concepción Cruz Castillo", "Cony Castillo Hdez", "Daniel Cruz Camacho", "Emiliano Melendez Galindo", "Erasmo Téllez García", "Esperanza Aguilar", "Guadalupe Arteaga Jop", "Guadalupe Piña", "Isabel Herrera Rodríguez", "Juan Antonio Monroy", "León Velázquez", "Ma. Candelaria Ramírez B.", "Ma. de Jesús Olivares Nava", "Margarita Rodríguez", "María de Jesús Ortega", "María de los Ángeles Vargas", "María del Carmen Rocha", "María Emma Rosalía López", "María Martha Domingo", "Matilde Gonzáles", "Polia Medina García", "Rosa Ma. Gutiérrez"] },
                    { titulo: "San Juan Pueblo Nuevo", etiqueta: "CCB",
                      nombres: ["Eloida Pérez", "Florencia Echeverría", "Guadalupe Alejandra Gutiérrez Ruiz", "Hermelinda Hernández", "Inocencia Reyes", "Juana Cruz Ordoñez", "Lucía Salazar Casasola", "M. A. Guadalupe Bautista", "María Concepción Rodríguez V.", "María de los Ángeles M.", "María Niseida Velázquez A.", "María Olga Arvizu Molina", "Rosa Acela Torres Ruíz", "Rosa María Navarro Callejas", "Sabina Hernández", "Victoria Sánchez", "Viki Sánchez"] },
                    { titulo: "Felipe Villanueva", etiqueta: "CCB",
                      nombres: ["Albertina Aburto Herrera", "Alberto Jacinto Becerril", "Alejandra Valencia", "Amelia Aguilar López", "Ana Bertha Maldonado Gómez", "Andrea Velázquez", "Elsa Judith Cortés Arroyo", "Evarista Flora Aguirre Quesada", "Fidel Ortiz Albor", "Francisco Gallegos S.", "Guadalupe Gómez Reséndiz", "Ignacio Olivares Alcatran", "Inés Acosta Beneriz", "Jaqueline Olivos", "Juana Cárdenas Campo", "Julia Espinoza Robles", "Leticia Morales García", "López Mora Ma. Guadalupe", "Ma. Clara Soto Ramirez", "Ma. del Carmen Rivera Martinez", "Ma. Dolores Hernández", "Ma. Elena Cano", "Ma. Estela Romero Esquivel", "Ma. Luisa Sánchez", "Ma. Teresa García Espinoza", "Marcelino Zamudio R.", "María de la Luz Luna González", "María Lourdes Caballero", "María Pacheco", "Ma. del Socorro Ríos", "Nicolás Santiago G.", "Norma Martinez Martinez", "Raquel Aguirre Quesada", "Rocío Ramirez Morales", "Sergio Mendoza García", "Silva García Ponce", "Susana Torres", "Victoria Moreno Sánchez", "Yolanda Santos Juárez"] },
                    { titulo: "San Lucas Xolox", etiqueta: "CCB",
                      nombres: ["Adelita Nava Muñoz", "Adria Orozco Flores", "Clara Pérez Castro", "Consuelo A. M.", "Elena Juárez García", "Ernesto Martínez Acevedo", "Felícitas Jandete C.", "Francisco Carbajal", "Guadalupe Garcés Gutiérrez", "Guadalupe Hernández Hernández", "Joaquina Tenorio García", "Josefina Martínez", "Magdalena Filomena Montero", "María Carmen Estela Rosas D.", "Marta Vega Rosales Vega", "Melquíades Meléndez C.", "Rosalio Jandete Reyes", "Xochitl Casas", "Zenaida Ramírez Hernández"] },
                    { titulo: "Autoridades del DIF Tecámac", etiqueta: "Y responsables de CCB", detalle: "Autoridades del Sistema Nacional para el Desarrollo Integral de la Familia del municipio de Tecámac y Responsables de CCB",
                      /* logo del DIF: sale solo en este cuadro de los créditos */
                      logo: "assets/images/Logo/logo_dif_tecamac.png",
                      /* "cargos": el puesto de quien lo tiene; en los créditos salen primero, en este orden, con su
                         puesto debajo del nombre, y luego los demás nombres */
                      cargos: {
                          "Lic. María Isabel Robledo Arvizu": "Presidenta Honoraria del Sistema Nacional para el Desarrollo Integral de la Familia del municipio de Tecámac",
                          "Lic. Cutberto Armando Ayala López": "Director General del Sistema Nacional para el Desarrollo Integral de la Familia del municipio de Tecámac",
                          "Lic. Nancy Claudia Reséndiz Hernández": "Directora del Sistema de Salud Municipal para el Desarrollo Integral de la Familia del municipio de Tecámac",
                          "Lic. Ernesto Leyte Medina": "Titular de Promoción y Fomento Artístico para el Desarrollo Integral de la Familia del municipio de Tecámac"
                      },
                      nombres: ["Lic. María Isabel Robledo Arvizu", "Lic. Cutberto Armando Ayala López", "Lic. Nancy Claudia Reséndiz Hernández", "Lic. Ernesto Leyte Medina", "Lic. Claudia María Dolores Iturbe Huerta", "Lic. Lilia Vianey Leon Salazar", "Lic. Miguel Angel Cruz Gachus", "Lic. Ashley Kyara Rivas", "Lic. María Alejandra Sanchez Yáñez", "Lic. Dalia Esmeralda García Estévez", "Lic. Fabiola Monroy Carrera", "Lic. Areli Jasmin Vazquez Gomez", "Lic. Wendy Pamela Mendoza Pineda"] }
                ],
                /* el equipo de la Fundación FADIS: cada cargo con sus personas */
                equipo: [
                    { rol: "Coordinación de investigación", nombres: ["Carlos Valentín González Pérez", "Denisse Aurea Gayosso Santos"] },
                    { rol: "Coordinación de diseño y programación del museo", nombres: ["Armando Alberto Armendariz Cruz"] },
                    { rol: "Coordinación de apoyo técnico", nombres: ["Beatriz Adriana Correa Juarez", "Diana Laura Mestre Velázquez", "Diana Paola Badillo Villeda", "Karen Michelle Mendoza Pascual", "Ingrid Jaqueline Navarrete Piña", "Jetzemani Monserratt Ortiz Jimenez", "Angel Roman Jimenez Bravo", "Alejandro Edilberto Fernández Téllez", "Erika Rojas Navarro", "Aisha Hernández Barragán"] },
                    { rol: "Dirección de diseño de proyectos", nombres: ["Alejandro Suarez Camargo"] },
                    { rol: "Dirección de finanzas, emprendimiento y coordinación de producción de proyectos", nombres: ["Cecilia Terrones Quiroz"] },
                    { rol: "Dirección de administración, recursos humanos y crecimiento", nombres: ["Diana Laura Terrones Quiroz"] },
                    { rol: "Dirección de ejecución de proyectos", nombres: ["Ana Karen González Pérez"] }
                ],
                apoyo: "Proyecto realizado con el apoyo del Instituto Mexicano de Cinematografía (Imcine), a través del Programa de Fomento al Cine Mexicano (Focine)."
            },
            /* MAQUETAS 3D: cada una se arma sola en su empty de Museo3.glb, del tamaño de ese empty.
               La 1.ª va en "Punto_maqueta"; la 2.ª en "Punto_maqueta2" (o "Punto_maqueta.001", como lo
               nombra Blender al duplicarlo). Si quieres otro nombre, escríbelo: punto: "Punto_maqueta_comercio".
               tema: "salud" = un pueblo del valle (1905–1990) con su calle principal, la plaza con la
               capilla, el tianguis, el pozo y niños jugando. En sus solares, cada una con su letrero
               pintado a mano, están la PARTERA, la SOBADORA y la HUESERA; las tres destacan (más
               grandes, con canas y un anillo de luz dorada a sus pies).
               tema: "iglesia" = un pueblo grande alrededor de su parroquia (hecha a partir de la Parroquia de la Santa
               Cruz de Tecámac), con la nave en corte para ver las BANCAS DE MADERA, el atrio, la plaza con su kiosco,
               la CATEQUISTA del atrio, la de CASA EN CASA, la que PRESTA SU CASA y las SEÑORAS DEL ROSARIO.
               Va en "Punto_maqueta4" (o "Punto_maqueta.003").
               tema: "educacion" = el pueblo donde se aprendía: EN CASA (la mamá enseña a leer con la cartilla),
               la MAESTRA DE SECUNDARIA (en la secundaria y su cancha), la MAESTRA DE PRIMARIA (la
               clase dentro del salón) y la MAESTRA RURAL que llega de pueblo en pueblo. Va en "Punto_maqueta3" (o "Punto_maqueta.002").
               tema: "comercio" = otro pueblo del valle con la vía y la estación del tren y las seis formas en
               que las mujeres vendían, cada una con su letrero y su mujer destacada: la TIENDA de abarrotes de LAS PIPINAS,
               la vendedora del TREN, la TIENDITA en casa, el TRUEQUE, el TIANGUIS y el MOLINO de nixtamal.
               El tren entra, se detiene en la estación y sigue. Al fondo lleva un telón pintado con el
               Cerro Gordo y el paisaje del valle, en todas las maquetas (telon: false lo quita; si el empty es bajito, no se pone).
               tema: "actualidad" = el pueblo del valle HOY (avenida pavimentada, postes de luz, casas de block
               con tinaco, autos, combi y motos) con las cuatro áreas como son ahora: DOCTORAS Y ENFERMERAS en el
               centro de salud, EMPRESARIAS Y COMERCIANTES en la plaza de locales y el tianguis, MAESTRAS DE
               PRIMARIA Y SECUNDARIA en los honores a la bandera y COORDINADORAS Y CATEQUISTAS en la parroquia. Va en
               "Punto_maqueta5" (o "Punto_maqueta.004").
               Todo tiene vida (gente que camina, animales, pájaros, ropa al viento, la campana, el tren) y, al
               acercarse, sale un aviso para verla de cerca con zoom (botón "Ver de cerca" o tecla Z).
               En la vista de cerca, el botón de la luna (o la tecla N) hace de noche: se encienden ventanas,
               fogones y veladoras; en Salud la partera sale rumbo a un parto y en Comercio la atolera sale
               con su farol a esperar el tren de la noche.
               "lugar" = la sección donde está · "titulo" y "texto" salen en la cédula de latón al pie.
               Opcionales: giro: 90 (la gira en grados), escala: 0.9 (más chica), mostrar: false (la quita). */
            maquetas: [
                {
                    tema: "salud",
                    lugar: "Salud",
                    titulo: "Las mujeres que cuidaban la salud del pueblo",
                    texto: "Parteras, sobadoras, hueseras y curanderas atendían a las familias del valle con sus manos, plantas medicinales y saberes heredados (1905–1990)."
                },
                {
                    tema: "comercio",
                    lugar: "Comercio",
                    titulo: "Las mujeres que vendían en el pueblo",
                    texto: "En la tienda, en la estación del tren, desde su casa, con el trueque, en el tianguis y en el molino de nixtamal, las mujeres del valle sostuvieron la economía de sus familias (1905–1990)."
                },
                {
                    tema: "educacion",
                    lugar: "Educación",
                    titulo: "Las mujeres que enseñaban y aprendían",
                    texto: "En casa, en las pocas escuelas del valle, con las pocas maestras y con las que iban de pueblo en pueblo, las mujeres abrieron el camino de la educación (1905–1990)."
                },
                {
                    tema: "iglesia",
                    lugar: "Iglesia",
                    titulo: "Las mujeres en la vida de la parroquia",
                    texto: "Catequistas en el atrio y de casa en casa, vecinas que prestaban su casa, señoras que rezaban el rosario con la Virgen peregrina y quienes cuidaban las bancas y el altar del templo (1905–1990)."
                },
                {
                    tema: "actualidad",
                    lugar: "Actualidad",
                    titulo: "Las mujeres de Tecámac hoy",
                    texto: "Doctoras y enfermeras, empresarias y comerciantes, maestras de primaria y secundaria, coordinadoras y catequistas: las mujeres de Tecámac continúan hoy el trabajo que iniciaron sus abuelas en la salud, el comercio, la educación y la vida de la comunidad."
                }
            ],
            /* OBJETOS DE ÉPOCA (sección Salud): se arman solos en los empties "Punto_objeto" de Museo3.glb,
               del tamaño de cada empty, sobre una repisa de madera con el nombre de cada pieza al frente.
               El 1.º va en Punto_objeto, el 2.º en Punto_objeto2. Al acercarse sale un aviso con lo que se ve.
               tema: "partera" = quinqué, olla de barro, palangana y jarra de peltre, maletín, tijeras e hilo,
                                 alcohol y velas, rebozo.
                     "huesera" (o "sobadora") = molcajete con árnica, pomadas y aceite, tablillas de carrizo y
                                 vendas, ventosas y vela, manojo de hierbas y huevo en jícara, sábila.
               Opcionales: escala: 0.9 (más chico), mostrar: false (lo quita), inclinacion: 70 (grados).
               PIEZAS QUE SE TOCAN: al apuntar a una pieza (o tocarla en el celular) se abre su ficha con una
               foto de la pieza, para qué servía y, en algunas, un dicho popular. Para poner un testimonio real
               o corregir un texto, agrega "piezas" con el MISMO nombre que sale en la repisa:
                   piezas: { "Rebozo": { descripcion: ["Párrafo 1", "Párrafo 2"], cita: "Lo que dijo…", fuente: "Doña …, partera de …" } }
               Lo que no escribas se queda con el texto que ya trae. */
            // dic. 2026: objetos QUITADOS por ahora (Museo3.glb no trae los empties Punto_objeto).
            // Para volver a ponerlos: agrega en Blender los empties Punto_objeto y Punto_objeto2 y quita los // de abajo.
            // objetos: [
            // {
            // tema: "partera",
            // titulo: "Lo que llevaba la partera",
            // texto: "Con estas cosas atendía los partos en las casas del valle, muchas veces de noche y a la luz del quinqué."
            // },
            // {
            // tema: "huesera",
            // titulo: "Lo que usaban la sobadora y la huesera",
            // texto: "Para sobar, acomodar huesos y curar torceduras: pomadas, hierbas, tablillas de carrizo y vendas."
            // }
            // ],
            /* ZONAS de Museo3.glb: el octágono se recorre en 8 zonas a partir de la entrada (zona 1),
               en el sentido del reloj del mapa. Aquí se escribe qué hay en cada una, en orden, con el
               MISMO nombre de la sección. Cada sección cuelga sus obras en los Punto_cuadro de su zona
               y su letrero al centro de la viga de su zona. "Entrada" y "Cierre" no son secciones: no llevan letrero. */
            zonas: ["Entrada", "Salud", "Comercio", "Educación", "Iglesia", "Actualidad", "Personas participantes", "Cierre"],
            secciones: [
                /* Las secciones de esta sala NO tienen personaje: son temas.
                   Cada una lleva "nombre" (sale en el letrero, el plano y el rótulo de la sala 3D)
                   y "descripcion". Sus fotos y su video se agregan cuando los tengan:
                     · una foto  → copia el molde de "fotos" (las que quieras: la sección mide lo que traiga)
                     · el video  → quita las dos barras // de la línea "video"
                   ⚠ REVISAR: las descripciones son un punto de partida; ajústenlas con el equipo
                   de investigación. */

                // ───────── SECCIÓN 1 ─────────   Salud
                {
                    nombre: "Salud",
                    descripcion: "Parteras, curanderas, enfermeras y cuidadoras que atendieron la salud de las familias y los pueblos del valle.",
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "El invaluable legado de las parteras tradicionales",
                            anio: "Tradición viva",
                            foto: "assets/images/Imagenes/Sala 3/Salud/partera.webp",
                            descripcion: "¡Un hermoso homenaje a nuestras raíces! Las parteras tradicionales han acompañado con amor, sabiduría y cuidados entrañables a las familias de Tecámac de generación en generación.",
                            punto: "cuadro13"
                        },
                        {
                            titulo: "El consuelo de los remedios de antaño",
                            anio: "Tradición viva",
                            foto: "assets/images/Imagenes/Sala 3/Salud/Sobadora.webp",
                            descripcion: "¡Un apapacho para el cuerpo y el alma! Así se curaba y sanaba antes, con las manos sabias de la comunidad, masajes tradicionales y remedios naturales que curaban hasta el mal de amores.",
                            punto: "cuadro14"
                        }
                    ],
                    /* LOS 12 PUEBLOS ORIGINARIOS DE TECÁMAC: cada cuadro es un pueblo, con las mujeres que participaron ahí
                       (tomado del documento AVANCE.xlsx, hoja SALUD y libro de San Jerónimo).
                       Las colonias van con su pueblo y llevan la nota entre paréntesis:
                       Ampliación Ozumbilla → Santa María Ozumbilla. (San Martín Azcatepec tiene su propio cuadro, en lugar de Santo Domingo.)
                       En "mujeres" va un nombre por renglón, entre comillas y separados por coma:
                           mujeres: ["Doña María López — partera (años 50)", "Juana Pérez — huesera"]
                       Los pueblos que todavía no tienen nombres llevan "mujeres: []" y un mensaje en "descripcion"
                       (en muchos casos iban mujeres de los pueblos vecinos). Cuando tengas nombres, ponlos en "mujeres"
                       y, si quieres, borra el mensaje. La zona tiene 14 lugares en total. 
                       LUGARES: estas placas van en los Punto_cuadro 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12 (en ese orden);
                       13 y 14 son de las fotos. Para mover una placa, cambia su "punto". */
                    placas: [
                        { nombre: "Tecámac de Felipe Villanueva", anio: "", punto: "cuadro1", rol: "Pueblo originario · Cabecera", mujeres: [
                            "María de la Luz Carrillo Romero «Luzma» — enfermera por 46 años y 3 meses en el centro de salud de Tecámac; atendió a la comunidad en las campañas de vacunación contra la poliomielitis y de planificación familiar (años 70)",
                            "Josefina Bautista Rosales — la primera enfermera con la que comenzó a trabajar Luzma en el centro de salud",
                            "Carmen Mesa Quiñones — enfermera destacada en la comunidad",
                            "Doña Celia (Flores) — partera y curandera tradicional en La Nopalera y el centro; curaba de hueso, espanto y empacho (años 70 y 80)",
                            "Julia Suárez Velázquez — partera tradicional (desde los años 60)",
                            "Casimira Coyote «Casimirita» — sobadora tradicional",
                            "Lupita — curandera, sabía curar de espanto"
                        ] },
                        { nombre: "Los Reyes Acozac", anio: "", punto: "cuadro2", rol: "Pueblo originario", mujeres: [
                            "Tiburcia Rodríguez — partera (desde 1920)",
                            "Susana García López — partera (desde 1940)",
                            "Luz Martínez de Tenorio — daba consultas de homeopatía (años 50)",
                            "María González — partera y atención médica (años 50 y 60)",
                            "Bertha — partera (desde 1960)",
                            "Sra. Isabel — partera (desde 1960)",
                            "Malena — partera (desde 1962)"
                        ] },
                        { nombre: "San Francisco Cuautliquixca", anio: "", punto: "cuadro3", rol: "Pueblo originario", mujeres: [
                            "Inés Martínez — partera (años 40 y 50)",
                            "Juana Hernández — partera (años 50)",
                            "Raquel — partera, originaria de Pozohuacán (años 50)",
                            "Carmen — partera (años 50, 60 y 70)",
                            "Eva — sobadora, curaba de empacho (años 70 y 80)",
                            "Rosenda — sobadora, curaba de empacho (años 70 y 80)",
                            "Señora Elena Cano — partera (años 80)",
                            "Sra. Manuela — partera, originaria de Chiconautla (años 80)",
                            "Elena Rojas — sobadora (años 90)",
                            "Sra. Cristina — sobadora (años 90)",
                            "Doña Teresa Maldonado — inyectaba",
                            "Margarita Pereda Acosta — enfermera",
                            "Sra. Nicol — sobadora; todavía soba (años 80)"
                        ] },
                        { nombre: "San Jerónimo Xonacahuacan", anio: "", punto: "cuadro4", rol: "Pueblo originario", mujeres: [
                            "Neri Buendía González — partera y curandera tradicional, conocida como «la doctora»; a ella acudían personas con todo tipo de males y enfermedades",
                            "Doña Refugio Rivero — partera; atendía los partos y bañaba a las mujeres después de parir",
                            "Anastasia González y su hija Felipa Buendía González — parteras que usaban constantemente el temazcal",
                            "Rosita — heredera de los saberes de la medicina tradicional mexicana; curandera que le daba una hojeada al enfermo",
                            "Nieves Rivero — tenía temazcal",
                            "Anastasia Ruiz — tenía temazcal",
                            "Petra Fernández — tenía temazcal"
                        ] },
                        { nombre: "San Juan Pueblo Nuevo", anio: "", punto: "cuadro5", rol: "Pueblo originario", mujeres: [
                            "Lupita Ramos «Doña Mortirez» — partera y enfermera, la médica del pueblo: corrían a buscarla (años 70)"
                        ] },
                        { nombre: "San Lucas Xolox", anio: "", punto: "cuadro6", rol: "Pueblo originario", mujeres: [
                            "Doña Domitila — curaba de todo; a su casa venían de Zumpango, Tecámac, Ozumbilla y de todos lados (años 20 y 30)",
                            "Violeta — partera; iba a todos lados: Carpio, Xolox y Reyes (años 40 y 50)",
                            "Doña Betita — curandera, sobadora y partera; iba de pueblo en pueblo y atendía en casa (años 40 y 50)",
                            "Doña Gudelia González — curandera y partera (años 40 y 50)",
                            "Nieves Torres — de las primeras parteras; atendía todo Xolox e iba hasta San Juan (años 50 y 60)"
                        ] },
                        { nombre: "San Martín Azcatepec", anio: "", punto: "cuadro12", rol: "Pueblo originario", mujeres: [
                            "Juana — partera en los ejidos de Tecámac (antes de los años 40)",
                            "Doña Santa — de las primeras parteras",
                            "María Luisa — enfermera, en la calle Chilpancingo (años 40)",
                            "Bernardina Cortés Murillo — sobadora (años 50)",
                            "Doña Chela — partera y sobadora; daba remedios con «hierbitas» (años 80)",
                            "María del Carmen Campos Murillo — sobadora; curaba de espanto (años 80)",
                            "Belén Cabrera — curandera y sobadora en los ejidos de Tecámac",
                            "Virginia — sobadora por más de 30 años, por la lechería de la calle Benito Juárez"
                        ] },
                        { nombre: "San Pablo Tecalco", anio: "", punto: "cuadro7", rol: "Pueblo originario", mujeres: [
                            "Gregoria Martínez Buendía — curó con hierbas a muchas generaciones (años 20)",
                            "Eliazar Romero Díaz — iba de casa en casa y era famosa por acomodar bebés; bañaba en los temazcales y con hierbas (años 40)",
                            "Doña Concha Rivero — curaba con hierbas y tés (años 40 y 50)",
                            "Doña Felipa Durán — como no había médicos, iba de casa en casa a atender; había temazcales en casi todas las casas (años 40 y 50)",
                            "Doña Melise Díaz — de las primeras parteras; como no había médicos, iba de casa en casa (años 40 y 50)",
                            "Agustina Rodríguez Allende — sobadora; muchas personas recurrían a ella para curar de empacho, caída y espanto con sus pócimas y tés (años 70)",
                            "Sirina Sánchez Vidal — curandera de huesos; atendía en su casa y de casa en casa (años 80)"
                        ] },
                        { nombre: "San Pedro Atzompa", anio: "", punto: "cuadro8", rol: "Pueblo originario", mujeres: [
                            "Lucina Esteves Velázquez — partera (años 40 y 50)",
                            "Marina — partera (años 40 y 50)",
                            "Martina Martínez — partera; curaba con pomadas y ventosas (años 60)",
                            "Juana Chavarría — curandera (años 60)",
                            "Cristina González — curaba de espanto y empacho (años 60)",
                            "Cástula Esteves — sobadora (años 80)",
                            "Juliana Estévez — doctora general; antes la gente iba a buscarla (años 80 y 90)",
                            "Doña Isaura — partera de Ozumbilla que iba a atender a las casas",
                            "Doña Teresa — originaria de Chiconautla"
                        ] },
                        { nombre: "San Pedro Pozohuacán", anio: "", punto: "cuadro9", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "Santa María Ajoloapan", anio: "", punto: "cuadro10", rol: "Pueblo originario", mujeres: [
                            "Petrita García — curaba a niños y adultos en su casa; sobaba, faldeaba y manteaba con rebozo (años 40 y 50)",
                            "Crecencia Rodríguez — partera del pueblo; curaba de empacho (años 50)",
                            "Vicenta García — sobadora y curandera (años 60)",
                            "Carmen Enciso — sobadora; curaba a la gente lastimada y de empacho (años 60)",
                            "María Ensiso — de las primeras doctoras (1963)",
                            "Ricarda Enciso — doctora, daba consulta (1970)",
                            "Rosa María Tiburcio — curaba de empacho, aire, mollera, cuajo volteado, mal de ojo y caídas (años 70 y 80)",
                            "Juanita Rodríguez — acomodaba huesos; curaba de empacho, susto, mollera y ovario caído (años 70, 80 y 90)",
                            "Doña Columba García — sobaba todo el cuerpo con métodos tradicionales (años 90)",
                            "Susana García — curaba de huesos y de espanto (años 90)"
                        ] },
                        { nombre: "Santa María Ozumbilla", anio: "", punto: "cuadro11", rol: "Pueblo originario", mujeres: [
                            "Doña Isaura — partera que iba a las casas (años 40 a 70)",
                            "Doña Margarita Ríos — partera que iba a las casas (años 40, 50 y 60)",
                            "Doña Senaida — partera que iba a las casas (años 40, 50 y 60)",
                            "Doña Juanita (Cervantes) — sobadora, en Ampliación Ozumbilla (años 70 y 80)",
                            "Guadalupe — curaba de empacho y de ojo, en Ampliación Ozumbilla (años 70 y 80)",
                            "Luz — doctora, en Ampliación Ozumbilla",
                            "Goya — sobadora (años 80)",
                            "Doña Emma — sobadora (años 80)",
                            "Librada — sobadora; todavía soba, en Ampliación Ozumbilla (años 70 y 80)"
                        ] }
                    ]
                },

                // ───────── SECCIÓN 2 ─────────   Comercio
                {
                    nombre: "Comercio",
                    descripcion: "Mujeres en los tianguis, los mercados y las tiendas, que sostuvieron la economía de sus hogares y de la región.",
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "El tianguis de los pueblos",
                            anio: "Tradición viva",
                            foto: "assets/images/Imagenes/Sala 3/Comercio/foto1.webp",
                            descripcion: "¡Un homenaje a las vendedoras del valle! Bajo sus toldos de colores, con canastas de fruta, ollas de barro y jícaras, las mujeres llegaban al tianguis desde temprano para vender, cambiar y convivir. Con su trabajo sostuvieron a sus familias y unieron a los pueblos.",
                            punto: "cuadro31"
                        },
                        {
                            titulo: "El molino de nixtamal",
                            anio: "Un recuerdo vivo",
                            foto: "assets/images/Imagenes/Sala 3/Comercio/foto2.webp",
                            descripcion: "¡El corazón de cada mañana! Desde las 5 de la mañana las mujeres hacían fila con su cubeta de nixtamal para llevar la masa a casa. En el molino, la molinera, la que vendía tortillas y las vecinas compartían noticias mientras el comal ya estaba caliente.",
                            punto: "cuadro32"
                        }
                    ],
                    /* LOS 12 PUEBLOS ORIGINARIOS DE TECÁMAC: cada cuadro es un pueblo, con las mujeres que participaron ahí
                       (tomado del documento AVANCE.xlsx, hojas COMERCIO y LIBRO de San Jerónimo).
                       Las colonias van con su pueblo y llevan la nota entre paréntesis:
                       Ampliación Ozumbilla → Santa María Ozumbilla. (San Martín Azcatepec tiene su propio cuadro, en lugar de Santo Domingo.)
                       En "mujeres" va un nombre por renglón, entre comillas y separados por coma:
                           mujeres: ["Doña María López — partera (años 50)", "Juana Pérez — huesera"]
                       Los pueblos que todavía no tienen nombres llevan "mujeres: []" y un mensaje en "descripcion"
                       (en muchos casos iban mujeres de los pueblos vecinos). Cuando tengas nombres, ponlos en "mujeres"
                       y, si quieres, borra el mensaje. La zona tiene 14 lugares en total. 
                       LUGARES: estas placas van en los Punto_cuadro 15, 16, 17, 18, 19, 20, 21, 22, 27, 28, 29, 30 (en ese orden);
                       31 y 32 son de las fotos. Para mover una placa, cambia su "punto". */
                    placas: [
                        { nombre: "Tecámac de Felipe Villanueva", anio: "", punto: "cuadro15", rol: "Pueblo originario · Cabecera", mujeres: [
                            "Srta. Maru — tienda en el centro, cerca de los arcos (años 40 y 50)",
                            "Rosita — Papelería Rosita (1960)",
                            "Carmelita Granados — vendía servilletas (años 60)",
                            "Lulú Villegas — atendía la primera tienda (1975 y antes)"
                        ] },
                        { nombre: "Los Reyes Acozac", anio: "", punto: "cuadro16", rol: "Pueblo originario", descripcion: "Tianguis y plaza grande de Reyes.", mujeres: [
                            "Doña Reyes — tenía un mesón en los arcos del centro: quienes llegaban en caballo, mula o burro dejaban ahí sus animales con confianza mientras hacían sus compras",
                            "Sra. María Félix Hernández y su hija Estela — trabajaban en el molino desde las 5 de la mañana casi todo el día; molían maíz, trigo y de todo (en 1937 ya existía)",
                            "Modesta y sus hijas Martha Navarro y Sara — molino en la estación del ferrocarril (antes de los años 50)",
                            "Isabel Rivero — tortillería y molino; enseñaba confitería, pastelería y corte, y vendía costuras (años 60, 70 y 80)"
                        ] },
                        { nombre: "San Francisco Cuautliquixca", anio: "", punto: "cuadro17", rol: "Pueblo originario", mujeres: [
                            "Liciana Martínez — molino del pueblo (1950)",
                            "Etelvina — tortillería (1960)",
                            "Lupita Solís — tortillería (1965)",
                            "Chela Sánchez — papelería (1980)",
                            "María Luisa Arroyo — tlapalería (1984)",
                            "Alicia Díaz Torres — restaurante"
                        ] },
                        { nombre: "San Jerónimo Xonacahuacan", anio: "", punto: "cuadro18", rol: "Pueblo originario", mujeres: [
                            "Micaela Alarcón — tuvo una de las primeras tiendas de abarrotes del pueblo, muy surtida: se podía comprar desde petróleo hasta galletas",
                            "Consuela González — atendía la tienda",
                            "María Martínez — atendió una tienda por muchos años; fue de las primeras tiendas del pueblo"
                        ] },
                        { nombre: "San Juan Pueblo Nuevo", anio: "", punto: "cuadro19", rol: "Pueblo originario", mujeres: [
                            "Doña Cande Rodríguez — tienda (1972)",
                            "Luci Salazar y Francisca López — carnicería (años 80)",
                            "Felipa Espejel — dueña de La Comercial (años 80)",
                            "Ernestina Ruiz — tortillería (años 80)",
                            "Mirna Rosales — despachaba y atendía la lechería (1985)",
                            "Eloida Pérez Hernández — tortillería, carnicería y papelería",
                            "Roselia — tienda",
                            "Sra. Lucía — vendía pollo en bicicleta junto con su esposo"
                        ] },
                        { nombre: "San Lucas Xolox", anio: "", punto: "cuadro20", rol: "Pueblo originario", mujeres: [
                            "Doña Conchita Pérez Villalobos — de las primeras tiendas en el centro de Xolox; vendía leña y pan por mayoreo (años 50)",
                            "Clementina Anaya — vendía en el tren (años 50 y 60)",
                            "Teresa de Solares — vendía gasolina (años 60 y 70)",
                            "Dolores Rosales — vendía pulque"
                        ] },
                        { nombre: "San Martín Azcatepec", anio: "", punto: "cuadro30", rol: "Pueblo originario", mujeres: [
                            "Lencha — vendió pan por más de 45 años",
                            "Anselma Murillo Hernández — tienda",
                            "Petra Hernández Pérez — tallaba el maguey y se dedicaba al pastoreo",
                            "Leonor Zepeda — costurera, hacía vestidos"
                        ] },
                        { nombre: "San Pablo Tecalco", anio: "", punto: "cuadro21", rol: "Pueblo originario", descripcion: "Las mujeres iban a raspar el maguey en tierras que se conocían por su nombre y en burro iban a traer el aguamiel.", mujeres: [
                            "Doña Genoveva López — vendía pulque desde su casa porque no había mercado; lo daba en xioma o en jícaras de madera (años 40)",
                            "Doña María «Reina Primavera» — vendía pulque (años 50)",
                            "Cristina Flores — venta de pan tradicional desde hace mucho tiempo (años 50)",
                            "Irene Flores — de las primeras panaderas (años 50)",
                            "Doña Gregoria Martínez — vendía pulque e iba a raspar el maguey y a traer aguamiel (años 50 y 60)",
                            "Yolanda Sánchez — iba a raspar el maguey y a traer aguamiel (años 60)",
                            "Guadalupe García — iba a raspar el maguey y a traer aguamiel (años 70)",
                            "Doña Esther — vendía pulque y un aguamiel diferente",
                            "Petrita Flores — dueña de la panadería; la sacaba adelante junto con su esposo"
                        ] },
                        { nombre: "San Pedro Atzompa", anio: "", punto: "cuadro22", rol: "Pueblo originario", mujeres: [
                            "Paulita — tienda (años 40); vendía accesorios de belleza y para peinados (1956–1957)",
                            "Crisanta Romero — atendía la recaudería (años 60 y 70)",
                            "Juana Velázquez — la primera tienda donde se vendía de todo",
                            "Sarita — de las primeras que comenzaron a vender plata, junto con su esposo",
                            "Sra. Chila — tiendita donde vendía de todo, hasta pollo, de lunes a domingo de 7 de la mañana a 9 de la noche",
                            "Valentina — jarcería, uno de los puestos del tianguis",
                            "Sofía Esteves — accesorios de belleza y para peinados",
                            "Gregoria Cruz — tienda",
                            "Juliana — tienda"
                        ] },
                        { nombre: "San Pedro Pozohuacán", anio: "", punto: "cuadro27", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "Santa María Ajoloapan", anio: "", punto: "cuadro28", rol: "Pueblo originario", mujeres: [
                            "María Encizo — atendía un molino (años 50)",
                            "Beatriz — molino del centro (años 50)",
                            "Carmen Encizo — atendía un molino (años 60)",
                            "Señora Pilar — vendía pulque (años 60 y 70)",
                            "Gudelina Sánchez — tienda (años 70)",
                            "Jessica Aguilar — vendía alegrías, amaranto y bufandas de telar (años 70)",
                            "Catita — vendía pulque (años 70)",
                            "Doña Enedina — tortillería (1972–1973)",
                            "Juana García — tienda (años 80); en el trueque cambiaba guajolotes",
                            "Yolanda Medina — vendía carne (años 80)",
                            "Doña Esther — ferretería (años 80 y 90)",
                            "Manuela Flores — en el trueque cambiaba tortillas",
                            "Doña Licha — tenía su establo y vendía leche",
                            "Magaly — tienda"
                        ] },
                        { nombre: "Santa María Ozumbilla", anio: "", punto: "cuadro29", rol: "Pueblo originario", mujeres: [
                            "Virginia — vendía tela y ropa; traía su tráiler desde Xolox (1965–1968)",
                            "Juana — vendía zapatos en abonos, desde Xolox (1965–1968)",
                            "Elvira y Doña Eva — fueron las primeras que vendían para costuras",
                            "Maura Gutiérrez — tortillas y molino; salía a las 5 de la mañana en su burrito",
                            "Isabel Suárez — de las primeras tiendas surtidas, «Las Pipinas», el primer supermercado (Ampliación Ozumbilla)",
                            "Doña Lupita Torres — la primera carnicería (años 60, 70 y 80, Ampliación Ozumbilla)",
                            "Chona — hacía los cortes de cabello para hombres y mujeres (años 60 y 70, Ampliación Ozumbilla)",
                            "Cristina y Juanita — atendían la primera tortillería (años 70, Ampliación Ozumbilla)",
                            "Doña Lety — la primera panadería de Ampliación Ozumbilla (hacia 1976); en los años 85 a 90 vendía pierna y pavo en Navidad",
                            "Paula Suárez — cajera del cine «El Piojorama» (años 70 y 80, Ampliación Ozumbilla)",
                            "Telvina Hernández — tortillería y comales (Ampliación Ozumbilla)",
                            "Doña Esperanza — ayudaba al herrero a pintar (Ampliación Ozumbilla)",
                            "Doña Taide Rivero — expendio de pan (Ampliación Ozumbilla)",
                            "Rosa — atendía la tortillería (Ampliación Ozumbilla)",
                            "Liliana Ávila — tenía su estética (Ampliación Ozumbilla)"
                        ] }
                    ]
                },

                // ───────── SECCIÓN 3 ─────────   Educación
                {
                    nombre: "Educación",
                    descripcion: "Maestras, alumnas y madres de familia que abrieron y sostuvieron las escuelas de los pueblos del valle.",
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "Las maestras del salón de clases",
                            anio: "Tradición viva",
                            foto: "assets/images/Imagenes/Sala 3/Educacion/salon.webp",
                            descripcion: "¡Un homenaje a las maestras que abrieron las primeras aulas del valle! Con un pizarrón, unos cuantos libros y mucha vocación, enseñaron a leer, escribir y contar a generaciones de niñas y niños de los pueblos.",
                            punto: "cuadro57"
                        },
                        {
                            titulo: "La maestra rural",
                            anio: "Un recuerdo vivo",
                            foto: "assets/images/Imagenes/Sala 3/Educacion/maestra-rural.webp",
                            descripcion: "¡Caminando de pueblo en pueblo! Muchas maestras llegaban a pie o en burro, con sus libros bajo el brazo, y daban clase donde se pudiera: en una escuelita de adobe o a la sombra de un árbol, para que nadie se quedara sin aprender.",
                            punto: "cuadro58"
                        }
                    ],
                    /* LOS 12 PUEBLOS ORIGINARIOS DE TECÁMAC: cada cuadro es un pueblo, con las mujeres que participaron ahí
                       (tomado del documento AVANCE.xlsx, hojas EDUCACIÓN y LIBRO de San Jerónimo).
                       Las colonias van con su pueblo y llevan la nota entre paréntesis:
                       Ampliación Ozumbilla → Santa María Ozumbilla. (San Martín Azcatepec tiene su propio cuadro, en lugar de Santo Domingo.)
                       En "mujeres" va un nombre por renglón, entre comillas y separados por coma:
                           mujeres: ["Doña María López — partera (años 50)", "Juana Pérez — huesera"]
                       Los pueblos que todavía no tienen nombres llevan "mujeres: []" y un mensaje en "descripcion"
                       (en muchos casos iban mujeres de los pueblos vecinos). Cuando tengas nombres, ponlos en "mujeres"
                       y, si quieres, borra el mensaje. La zona tiene 14 lugares en total. 
                       LUGARES: estas placas van en los Punto_cuadro 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44 (en ese orden);
                       57 y 58 quedan libres para las fotos. Para mover una placa, cambia su "punto". */
                    placas: [
                        { nombre: "Tecámac de Felipe Villanueva", anio: "", punto: "cuadro33", rol: "Pueblo originario · Cabecera", mujeres: [
                            "Carolina Olivarez — maestra (años 20 a 40)",
                            "Tomasita Urbina — maestra (años 60)",
                            "María Alcántara Concha — maestra de kínder (años 60)",
                            "Nieves Sánchez — maestra (1962)",
                            "Altagracia Olivares Rivero — la primera presidenta municipal de Tecámac (1973–1975)",
                            "Magda y Lorenza Ortega Meneses — fundaron el Telpazcalli, espacio de jóvenes; buscaban concientizar a Tecámac y a otros espacios de la comunidad (1982)",
                            "Candelaria — maestra y activista política; fundadora del Frente Democrático Nacional (PRD) en 1988–1989",
                            "Margarita Chincoya — jardín de niños, educación, trabajo comunitario y movimientos sociales",
                            "Rosa — maestra de belleza",
                            "Galdina Encizo — maestra de belleza"
                        ] },
                        { nombre: "Los Reyes Acozac", anio: "", punto: "cuadro34", rol: "Pueblo originario", mujeres: [
                            "Lourdes — maestra, la primera comprometida con el pueblo (años 70)",
                            "Ana María Galindo — directora de la escuela Morales",
                            "Aurelia — maestra de la escuela Morales; enseñaba confitería, pastelería y corte, y promovió la escuela Pellizer (años 70 y 80)"
                        ] },
                        { nombre: "San Francisco Cuautliquixca", anio: "", punto: "cuadro35", rol: "Pueblo originario", mujeres: [
                            "Telma Aguilar — directora (años 40 y 50)",
                            "Lucía Ávila Díaz — parte de la Sociedad de Padres de Familia (1980)"
                        ] },
                        { nombre: "San Jerónimo Xonacahuacan", anio: "", punto: "cuadro36", rol: "Pueblo originario", mujeres: [
                            "Nieves Rivero — maestra; formó a los niños del pueblo en la primera mitad del siglo XX",
                            "Tomasita Urbina Barrera — comenzó como docente en la primaria de San Pedro Pozohuacán en 1943; fue a la escuela de Temascalapa invitada por la directora Mercedes Soriano y fue auxiliar de la primaria en Tecámac. Después dio clases de primaria en San Jerónimo y dejó un legado en la educación de muchas generaciones",
                            "Paula Olivares — de las primeras maestras que llegaron a San Jerónimo a dar clases, junto con Tomasita"
                        ] },
                        { nombre: "San Juan Pueblo Nuevo", anio: "", punto: "cuadro37", rol: "Pueblo originario", mujeres: [
                            "Pili — maestra del kínder Frida Kahlo (1986)",
                            "Virginia Gutiérrez — maestra del kínder Frida Kahlo; iba casa por casa (1986)",
                            "María Elena — directora en Xolox (años 90)"
                        ] },
                        { nombre: "San Lucas Xolox", anio: "", punto: "cuadro38", rol: "Pueblo originario", mujeres: [
                            "Elvia Sánchez — maestra (1952)",
                            "Anita Galindo — maestra, la primera en Reyes",
                            "Aurelia — maestra de Reyes",
                            "Rebeca — enseñaba a coser y bordar (1960–1965)",
                            "Fidelina — maestra, de las que pegaban con una vara (1960–1965)",
                            "María Galindo Solares — maestra del curso de corte y confección (1967)",
                            "Doña Lucha — maestra del curso de corte y confección (1967)",
                            "Sara — maestra (1967)",
                            "Lulú — maestra (1970–1972)",
                            "Lupita — maestra del salón de primero",
                            "Sofía — maestra",
                            "Carmelita — maestra, daba el curso de belleza (años 90)",
                            "Juana Rojas — organizaba la kermés",
                            "Consuelo Álvarez — organizaba la kermés"
                        ] },
                        { nombre: "San Martín Azcatepec", anio: "", punto: "cuadro44", rol: "Pueblo originario", mujeres: [
                            "Adelina — educaba estrictamente (1954)",
                            "Ofelia Ortiz — maestra (años 70)",
                            "Olga — maestra (años 90)",
                            "Josefina — maestra, regalaba libros",
                            "Nancy Pérez — maestra de activación y manualidades",
                            "Isabel — maestra",
                            "Angélica — maestra",
                            "Consuelo — maestra"
                        ] },
                        { nombre: "San Pablo Tecalco", anio: "", punto: "cuadro39", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "San Pedro Atzompa", anio: "", punto: "cuadro40", rol: "Pueblo originario", mujeres: [
                            "Ofelia — maestra del kínder Alberto C. (años 70)",
                            "Flor Rubio — maestra de la primaria Pentatlón Deportivo Universitario (años 70)",
                            "Isabel — maestra de la primaria Pentatlón Deportivo Universitario (años 70)",
                            "Licha — maestra de la primaria Pentatlón Deportivo Universitario (años 70)",
                            "Paty — maestra de la primaria Pentatlón Deportivo Universitario (años 70)",
                            "Juanita — subdirectora de la primaria Pentatlón Deportivo Universitario",
                            "Rosy del Castillo — directora del kínder Alberto C. (donde ahora es la delegación); muy organizada, atenta a sus estudiantes y enseñaba muy bien (años 80)",
                            "Nicolasa Rubio — maestra, de las que pegaban mucho; al jubilarse daba clases de regularización en su casa",
                            "María Samora — maestra de primaria, venía desde Toluca",
                            "Justina Venegas — maestra de primaria, venía desde Toluca",
                            "Lulú Márquez — maestra",
                            "Juanita y Rosa María Juárez — vocales de la primaria: organizaban a los padres, hacían juntas, comunicaban los asuntos importantes y preparaban el Día del Niño y los festivales"
                        ] },
                        { nombre: "San Pedro Pozohuacán", anio: "", punto: "cuadro41", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "Santa María Ajoloapan", anio: "", punto: "cuadro42", rol: "Pueblo originario", mujeres: [
                            "Doña Emma Aldana — maestra sin título, preocupada por sus hijos (años 30 y 40)",
                            "Guadalupe Ortiz — maestra (años 30 y 40)",
                            "María Elena — maestra (años 70)",
                            "Simona Rodríguez — presidenta del kínder (años 70 y 80)"
                        ] },
                        { nombre: "Santa María Ozumbilla", anio: "", punto: "cuadro43", rol: "Pueblo originario", mujeres: [
                            "Erlinda — maestra de la primera escuela, la «Ramón Morales»",
                            "Gloria Romo — maestra; formó el grupo estudiantil que salía en las fiestas (años 60 y 70)",
                            "Gloria Ramo — organizó un grupo de estudiantes (1966–1985)",
                            "María de Dolores — maestra",
                            "Bárbara Urbina — maestra de la escuela Esperanza",
                            "Aurelia Velázquez — maestra de corte y confección (años 60 y 70, Ampliación Ozumbilla)",
                            "Guadalupe Germán — maestra en la Ramón Morales y en la Revolución (Ampliación Ozumbilla)",
                            "Lupita — maestra del primer kínder particular de Ampliación Ozumbilla"
                        ] }
                    ]
                },

                // ───────── SECCIÓN 4 ─────────   Iglesia
                {
                    nombre: "Iglesia",
                    descripcion: "La participación de las mujeres en la vida religiosa: mayordomías, fiestas patronales, coros y el cuidado de los templos.",
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    fotos: [
                        {
                            titulo: "La catequista del atrio",
                            anio: "Tradición viva",
                            foto: "assets/images/Imagenes/Sala 3/Iglesia/catequista.webp",
                            descripcion: "¡La fe que se enseñaba con paciencia y cariño! En el atrio de la parroquia, las catequistas reunían a las niñas y niños para prepararlos para su Primera Comunión, mientras las señoras llegaban a misa y se vendían veladoras en la puerta.",
                            punto: "cuadro59"
                        },
                        {
                            titulo: "Las señoras del rosario",
                            anio: "Un recuerdo vivo",
                            foto: "assets/images/Imagenes/Sala 3/Iglesia/rosario.webp",
                            descripcion: "¡La devoción que se compartía de casa en casa! Con la Virgen peregrina en el altar, veladoras, flores y papel picado, las mujeres se reunían a rezar el rosario y sostenían la vida religiosa de su comunidad.",
                            punto: "cuadro60"
                        }
                    ],
                    /* LOS 12 PUEBLOS ORIGINARIOS DE TECÁMAC: cada cuadro es un pueblo, con las mujeres que participaron ahí
                       (tomado del documento AVANCE.xlsx, hoja IGLESIA).
                       Las colonias van con su pueblo y llevan la nota entre paréntesis:
                       Ampliación Ozumbilla → Santa María Ozumbilla. (San Martín Azcatepec tiene su propio cuadro, en lugar de Santo Domingo.)
                       En "mujeres" va un nombre por renglón, entre comillas y separados por coma:
                           mujeres: ["Doña María López — partera (años 50)", "Juana Pérez — huesera"]
                       Los pueblos que todavía no tienen nombres llevan "mujeres: []" y un mensaje en "descripcion"
                       (en muchos casos iban mujeres de los pueblos vecinos). Cuando tengas nombres, ponlos en "mujeres"
                       y, si quieres, borra el mensaje. La zona tiene 14 lugares en total. 
                       LUGARES: estas placas van en los Punto_cuadro 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56 (en ese orden);
                       59 y 60 quedan libres para las fotos. Para mover una placa, cambia su "punto". */
                    placas: [
                        { nombre: "Tecámac de Felipe Villanueva", anio: "", punto: "cuadro45", rol: "Pueblo originario · Cabecera", mujeres: [
                            "Luisa Pineda — primera catequista destacada desde su juventud (1942)",
                            "Doña Soledad — catequista en la calle Tabasco, en los ejidos de Tecámac (años 40, también en San Martín Azcatepec)",
                            "Gabriela Rodríguez «Gaby» y Lucila Espejal — grupo «Las Carmelitas»: organización religiosa y comunitaria de la iglesia (1970)",
                            "Gloria — catequista (también en San Martín Azcatepec)"
                        ] },
                        { nombre: "Los Reyes Acozac", anio: "", punto: "cuadro46", rol: "Pueblo originario", descripcion: "En 1974 la capilla de Reyes Acozac se declaró formalmente parroquia.", mujeres: [
                            "Esperanza Hernández — catequista; daba el catecismo en las casas (años 70)",
                            "Sra. Jovita — catequista; daba el catecismo en las casas",
                            "Graciela Galindo — catequista; dio clases en las casas y después en la parroquia",
                            "Matilde González — catequista; daba el catecismo en las casas",
                            "Maestra Chela y Luci — catequistas; daban el catecismo en las casas",
                            "Dionisia Meléndez — iba de casa en casa rezando"
                        ] },
                        { nombre: "San Francisco Cuautliquixca", anio: "", punto: "cuadro47", rol: "Pueblo originario", mujeres: [
                            "Jacinta Linares «Sra. Chinta» — catequista (años 60 y 70) y dirigía los rezos de su comunidad (años 70 y 80)",
                            "Ana Sánchez — rezaba por su comunidad (años 90)",
                            "Doña Paz Lucas — catequista",
                            "Male Gutiérrez — catequista",
                            "Cristina Sánchez — catequista",
                            "Virginia — catequista por un tiempo en San Francisco y después en Ozumbilla"
                        ] },
                        { nombre: "San Jerónimo Xonacahuacan", anio: "", punto: "cuadro48", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "San Juan Pueblo Nuevo", anio: "", punto: "cuadro49", rol: "Pueblo originario", mujeres: [
                            "Gabriela Rodríguez «Gaby» y Lucila Espejal — grupo «Las Carmelitas»: organización religiosa y comunitaria de la iglesia (1970)",
                            "Ermenegilda Hernández «Lupita» — mayordoma; encargada de las posadas y las fiestas patronales, y catequista en su casa (1980)",
                            "Ernestina — preparó a Lupita para ser catequista y mayordoma",
                            "Felipa Espejel — mayordoma",
                            "Rosa Paredes Morales — en la construcción de la iglesia, alimentaba a los maestros de obra y los invitaba a su casa"
                        ] },
                        { nombre: "San Lucas Xolox", anio: "", punto: "cuadro50", rol: "Pueblo originario", mujeres: [
                            "Ines Villalobos Pérez — daba catecismo y enseñaba a rezar, a persignarse y el Padre Nuestro",
                            "Ana García — catequista; enseñaba a persignarse y los rezos",
                            "Guillermina Gutiérrez — daba catecismo",
                            "Yolanda Villalobos Pérez — dio clases por un año; enseñaba a persignarse, las primeras oraciones, el Padre Nuestro y los mandamientos (1978–1980)"
                        ] },
                        { nombre: "San Martín Azcatepec", anio: "", punto: "cuadro56", rol: "Pueblo originario", mujeres: [
                            "Doña Soledad — catequista en la calle Tabasco, en los ejidos de Tecámac (años 40)",
                            "Gloria — catequista",
                            "Bernardina Cortés Murillo — catequista y rezaba los novenarios (años 50)",
                            "Reyna — catequista; preparaba a las demás (años 60)",
                            "Ermelinda Juárez — catequista; veía a la Virgen de Guadalupe (años 70)",
                            "Verónica — catequista (años 70)",
                            "Guadalupe Estrada Ríos y Prisca Velázquez — llevaban comida a quienes construían la iglesia: chicharrón en salsa, aguas de sabores, frijoles, arroz, café y té (años 80)",
                            "Ines — catequista de la parroquia en San Martín y San Mateo; rezaba rosarios",
                            "Gloria Agustina Cruz — organizaba la alimentación de los padres"
                        ] },
                        { nombre: "San Pablo Tecalco", anio: "", punto: "cuadro51", rol: "Pueblo originario", mujeres: [
                            "Olivia — ayudaba al padre en los desfiles y eventos",
                            "Prisca — ayudaba al padre en los desfiles y eventos"
                        ] },
                        { nombre: "San Pedro Atzompa", anio: "", punto: "cuadro52", rol: "Pueblo originario", mujeres: [
                            "Lupe Velázquez Estévez — catequista (años 60)",
                            "Paz Estévez — catequista (años 60)",
                            "Miriam — catequista (años 80)",
                            "Elena Velázquez — catequista"
                        ] },
                        { nombre: "San Pedro Pozohuacán", anio: "", punto: "cuadro53", rol: "Pueblo originario", descripcion: [
                            "La historia de Tecámac se teje entre sus doce pueblos originarios, y este espacio guarda el lugar que legítimamente le pertenece a esta comunidad. El recorrido de nuestra investigación se construyó a partir de los vínculos vivos de la región, lo que nos permitió confirmar que sus lazos con los pueblos vecinos fueron profundos y constantes. Sus historias ya laten en esta sala a través de las voces de mujeres originarias de este pueblo que, al habitar o convivir en otras localidades, nos compartieron sus recuerdos y el papel fundamental de su tierra. Dejamos este espacio abierto y nombrado como un acto de respeto: la memoria de sus mujeres sigue viva y en movimiento en cada familia, lista para sumarse cuando nuevas manos desde la comunidad o en futuros encuentros decidan registrarla."
                        ], mujeres: [] },
                        { nombre: "Santa María Ajoloapan", anio: "", punto: "cuadro54", rol: "Pueblo originario", mujeres: [
                            "Guadalupe Ortiz — de las primeras maestras (años 30 y 40)",
                            "María Encizo — catequista (años 60)",
                            "Donicia Romo — catequista comunitaria (1969)",
                            "Tomasita Reséndiz — de las primeras catequistas del pueblo y de la iglesia (años 80)",
                            "Chenchita Rodríguez — catequista; daba la clase en su casa (años 80)",
                            "Francisca Vilchis — rezaba los rosarios (años 80 y 90)",
                            "Alberta Hernández García — catequista; propuso el certificado de Primera Comunión y puso la primera mesa de dulces para la Asunción de María (años 90)",
                            "Silvia — rosarios (años 90)",
                            "Verónica Sandoval — secretaria",
                            "Licha",
                            "Magdalena",
                            "Lupita — catequista (años 2000)"
                        ] },
                        { nombre: "Santa María Ozumbilla", anio: "", punto: "cuadro55", rol: "Pueblo originario", mujeres: [
                            "Teresa Chávez — catequista (años 60 y 70)",
                            "María de Jesús Velázquez «Chonita» — catequista; daba clases de catecismo en su casa (años 60 y 70)",
                            "Hortensia — catequista (años 90)",
                            "Chabela Suárez y Esperanza Monroy — apoyaron la construcción del auditorio (Ampliación Ozumbilla)",
                            "Doña Chepita — se encargaba de llevar el dinero para la construcción del auditorio (Ampliación Ozumbilla)"
                        ] }
                    ]
                },

                // ───────── SECCIÓN 5 ─────────   Actualidad
                {
                    nombre: "Actualidad",
                    descripcion: "Las mujeres de Tecámac hoy. Aunque las mujeres se preparan y estudian casi igual que los hombres, siguen enfrentando diversas barreras: requisitos innecesarios, pocas oportunidades para subir de puesto y acceder a espacios donde se toman decisiones, sueldos bajos y sin seguro médico, dificultades por ser madres, exceso de trabajo en el hogar no remunerado, discriminación por edad, apariencia, origen y condición social, entre otras (México, ¿cómo vamos?, 2022). Dato clave: en México, 1 de cada 4 mujeres (26.6%) ha vivido violencia en el ámbito laboral. Según datos del INEGI (2016), cuando más mujeres llegan a puestos directivos, disminuyen las violencias laborales y se reducen las brechas salariales.",
                    // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                    /* LOS 5 MARCOS DE ESTA SECCIÓN NO LLEVAN FOTOS: llevan las gráficas 1, 4 y 5 del documento
                       ESTADÍSTICAS ACTUALES y, en los marcos 2 y 3, las cédulas de la cronista y de La Tinta. Las imágenes están en assets/images/Imagenes/Sala 3/Actualidad/.
                       FUENTES COMPLETAS:
                       - INEGI. (2016). ENDIREH 2016. https://www.inegi.org.mx/programas/endireh/2016/
                       - INEGI. (2020). Censo de Población y Vivienda 2020. https://www.inegi.org.mx/programas/ccpv/2020/
                       - INEGI. (2020). Resultados rápidos del Censo 2020: Tecámac.
                       - INEGI. (2021). ENOE, población de 15 años y más. https://www.inegi.org.mx/programas/enoe/15ymas/
                       - México, ¿cómo vamos? (2022). Observatorio de las condiciones laborales de las mujeres en el sector salud.
                       - Nochebuena, M. (2026). México gradúa más mujeres que hombres, pero no les da trabajo. Grupo Animal.
                       - Observatorio Nacional Ciudadano. (2026). Carpetas de investigación por feminicidio, Estado de México. */
                    fotos: [
                        {
                            titulo: "Presencia femenina por área de trabajo",
                            anio: "Sector salud",
                            foto: "assets/images/Imagenes/Sala 3/Actualidad/grafica-1.webp",
                            descripcion: "En hospitales y clínicas, las mujeres son mayoría en casi todas las áreas: representan 8 de cada 10 personas en enfermería y más de la mitad del personal médico. Sin embargo, en los puestos directivos su presencia baja hasta quedar prácticamente mitad mujeres (50.9%) y mitad hombres (49.1%). Fuente: ENOE (INEGI, 2021)."
                        },
                        /* Los marcos 2 y 3 ya no llevan las gráficas 2 y 3 (grafica-2.webp, grafica-3.webp siguen en la carpeta):
                           llevan las cédulas de dos mujeres de Tecámac hoy, con el mismo diseño que las gráficas. */
                        {
                            titulo: "La primera cronista municipal de Tecámac",
                            anio: "Tecámac",
                            foto: "assets/images/Imagenes/Sala 3/Actualidad/cedula-cronista.webp",
                            descripcion: "La primera cronista municipal de Tecámac: Tania Santillán Hernández proviene de una familia originaria de la cabecera del municipio, rodeada de mujeres que han sido su inspiración de vida y de quienes tomó fuerza, cariño y energía para continuar sus estudios y desempeñar su profesión, la Etnohistoria. Egresada de la Escuela Nacional de Antropología e Historia (ENAH), lleva con orgullo y responsabilidad el compromiso de ser la primera mujer cronista del municipio. Tania se dedica a rescatar y difundir las memorias y tradiciones de las comunidades locales. Su labor incluye la recopilación de información, la investigación documental, la participación en eventos sociales y la difusión del patrimonio cultural junto al gobierno municipal para fortalecer la identidad de la zona."

                        },
                        {
                            titulo: "Grupo cultural La Tinta",
                            anio: "Tecámac",
                            foto: "assets/images/Imagenes/Sala 3/Actualidad/cedula-la-tinta.webp",
                            descripcion: "Grupo cultural La Tinta: La Tinta, revista literaria impulsada principalmente por mujeres —con María de la Luz Carrillo Romero en la dirección editorial, Magdalena Santana Tovar en el diseño, y María Candelaria Ortega Meneces y Julia Pasten Peñaloza en relaciones públicas y ventas, junto con Emilio Santana Arreola y Enrique B. Durán Cruz—, es muy valioso para acercar la literatura y la cultura a la comunidad de Tecámac. El hecho de que ellas lideren las áreas clave demuestra que actualmente las mujeres no sólo escriben, sino que también organizan y dirigen sus propios espacios culturales. Así, este grupo fortalece el orgullo por nuestras raíces, mantiene vivas las historias del municipio y abre camino para que más mujeres y jóvenes se animen a crear y compartir su voz."

                        },
                        {
                            titulo: "Panorama local: aprender en igualdad en Tecámac",
                            anio: "Tecámac",
                            foto: "assets/images/Imagenes/Sala 3/Actualidad/grafica-4.webp",
                            descripcion: "A nivel local, las mujeres ya son mayoría en las universidades (54.4% de quienes se gradúan), pero menos de la mitad (45%) logra entrar a un empleo formal, frente al 76% de los hombres con carrera. En Tecámac ocurre algo similar en las aulas: las niñas y jóvenes estudian prácticamente los mismos años que los hombres (hasta segundo de preparatoria). Sin embargo, persiste una deuda histórica: en el municipio hay 4,583 mujeres mayores de 15 años que nunca pudieron ir a la escuela, casi el doble que los hombres en la misma situación. Fuente: Censo de Población y Vivienda (INEGI, 2020); Nochebuena (2026)."
                        },
                        {
                            titulo: "Feminicidio",
                            anio: "Tecámac, 2015–2026",
                            foto: "assets/images/Imagenes/Sala 3/Actualidad/grafica-5.webp",
                            descripcion: "Es la forma más extrema de violencia contra las mujeres y una de las violaciones más graves a los derechos humanos en el mundo. Este delito, cometido por razones de género, no solo les quita la vida a mujeres y niñas, sino que genera miedo e impunidad, y muestra las fallas del gobierno para proteger sus derechos básicos. En México, y de manera preocupante en el Estado de México, incluyendo municipios como Tecámac, el feminicidio es una crisis urgente que exige atención de las autoridades y justicia. Entre enero de 2015 y el corte de 2026 se han abierto 33 investigaciones por feminicidio en Tecámac. No todas las muertes violentas de mujeres reciben esta clasificación, pues algunas se registran como homicidios dolosos o culposos; por ello, estas cifras no representan la totalidad de los casos de violencia feminicida. Fuente: Observatorio Nacional Ciudadano (ONC, 2026)."
                        }
                    ]
                },

                // ───────── FAENA (fuera del recorrido) ─────────
                // No tiene zona en Museo3.glb. Para volver a ponerla: quita las // de abajo,
                // ponle coma al final y agrega "Faena" a la lista "zonas".
                // {
                //     nombre: "Faena",
                //     descripcion: "El trabajo comunitario de las mujeres en las faenas: caminos, escuelas, templos, jagüeyes y obras del pueblo.",
                //     // video: { titulo: "", anio: "", archivo: "", descripcion: "" },
                //     fotos: [
                //         // { titulo: "", anio: "", foto: "", descripcion: "" },
                //     ],
                //     /* Mientras no haya fotos: una placa por persona (las que quieras; la siguiente sección empieza después).
                //        rol = quién fue · descripcion = qué hizo. Los renglones sin nombre no se muestran. */
                //     placas: [
                //         { nombre: "", anio: "", rol: "", descripcion: "" },
                //         { nombre: "", anio: "", rol: "", descripcion: "" },
                //         { nombre: "", anio: "", rol: "", descripcion: "" }
                //     ]
                // }
            ]
        },
        {
            id: 4,
            nombre: "Historia, presencia y aportes de la comunidad LGBTIQ+",
            descripcion: "Presencias y aportes de la comunidad LGBTIQ+ en las fiestas, el arte y la vida comunitaria del valle.",
            secciones: []
        },
        {
            id: 5,
            nombre: "Historia de las personas con discapacidad",
            descripcion: "Personas con discapacidad en los oficios, las familias y la historia de la región.",
            secciones: []
        },
        {
            id: 6,
            nombre: "Degradación ecológica del Valle de Teotihuacán",
            descripcion: "El paisaje del valle a lo largo del siglo XX y sus transformaciones.",
            secciones: []
        },
        {
            id: 7,
            nombre: "Tecnologías, narrativas y prácticas de producción audiovisual en la región",
            descripcion: "Cámaras, películas, cintas y formas de registrar la vida comunitaria del valle.",
            secciones: []
            /* El video de cierre del proyecto (testimonios de la caravana) puede ir aquí,
               como la última sección de la última sala. */
        }
    ]
});

/* ============================================================
   MEMORIA RESGUARDADA (dic. 2026)
   Las secciones con  reservada: true  siguen en el museo con sus textos, pero sus imágenes y videos se ven
   velados en TODAS las páginas: aquí se juntan sus archivos (window.MEDIOS_RESERVADOS) y se pone un estilo que
   desenfoca cualquier <img>, fondo o reproductor que los use. La sala 3D además los carga diminutos (se ven
   borrosos y no se puede recuperar el detalle). No hay que tocar nada más: basta la marca en data.js.
   ============================================================ */
(function () {
    'use strict';
    if (typeof window === 'undefined' || typeof document === 'undefined' || !window.museoData) return;
    var urls = [], ids = [];
    (window.museoData.salas || []).forEach(function (sala) {
        (sala.elementos || sala.obras || []).forEach(function (el) {
            if (!el || !el.reservada) return;
            [el.url, el.miniatura, el.foto, el.poster].forEach(function (u) { if (u && typeof u === 'string' && urls.indexOf(u) < 0) urls.push(u); });
            var m = String(el.url || '').match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{6,})/) || String(el.url || '').match(/\/d\/([\w-]{10,})/);
            if (m && ids.indexOf(m[1]) < 0) ids.push(m[1]);
        });
    });
    window.MEDIOS_RESERVADOS = { urls: urls, ids: ids,
        es: function (u) {
            if (!u) return false; u = String(u);
            var d = u; try { d = decodeURI(u); } catch (e) {}
            for (var i = 0; i < urls.length; i++) if (d.indexOf(urls[i]) >= 0 || u.indexOf(urls[i]) >= 0 || u.indexOf(encodeURI(urls[i])) >= 0) return true;
            for (var j = 0; j < ids.length; j++) if (u.indexOf(ids[j]) >= 0) return true;
            return false;
        } };
    if (!urls.length && !ids.length) return;
    var sel = [];
    function nombreArchivo(u) { return String(u).split('/').slice(-2).join('/'); }   /* carpeta/archivo: lo bastante único */
    urls.forEach(function (u) {
        var corto = nombreArchivo(u), cod = encodeURI(corto);
        [corto, cod].forEach(function (c) { sel.push('img[src*="' + c.replace(/"/g, '\\"') + '"]', 'source[srcset*="' + c.replace(/"/g, '\\"') + '"] + img', '[style*="' + c.replace(/"/g, '\\"') + '"]'); });
    });
    ids.forEach(function (id) { sel.push('img[src*="' + id + '"]', 'iframe[src*="' + id + '"]', '[style*="' + id + '"]', 'video[src*="' + id + '"]'); });
    var css = sel.join(',\n') + ' { filter: blur(18px) saturate(0.7) !important; -webkit-filter: blur(18px) saturate(0.7) !important; clip-path: inset(0) !important; }\n' +
        '.mm-resguardada { position: relative; }\n' +
        '.mm-resguardada::after { content: "Imagen resguardada"; position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); padding: .35em .8em; border-radius: 999px; ' +
        'background: rgba(30, 20, 12, .72); color: #f7ecd4; font: 600 .85rem/1.2 system-ui, sans-serif; letter-spacing: .02em; pointer-events: none; white-space: nowrap; }';
    var st = document.createElement('style'); st.id = 'medios-reservados'; st.textContent = css;
    (document.head || document.documentElement).appendChild(st);
    /* el letrero «Imagen resguardada» sobre cada imagen velada (en su contenedor) */
    function marcar(raiz) {
        if (!raiz || !raiz.querySelectorAll) return;
        var lista = raiz.querySelectorAll('img, iframe');
        for (var i = 0; i < lista.length; i++) {
            var e = lista[i], src = e.currentSrc || e.src || '';
            if (src && window.MEDIOS_RESERVADOS.es(src) && e.parentElement && !e.parentElement.classList.contains('mm-resguardada')) {
                e.parentElement.classList.add('mm-resguardada');
                if (!e.alt || e.alt.indexOf('resguardada') < 0) try { e.alt = (e.alt ? e.alt + ' ' : '') + '(imagen resguardada)'; } catch (x) {}
            }
        }
    }
    var pend = false, raices = [];
    function pedir() { if (pend) return; pend = true; (window.requestIdleCallback || setTimeout)(function () { pend = false; var l = raices; raices = []; for (var i = 0; i < l.length; i++) if (l[i].isConnected !== false) marcar(l[i]); }, { timeout: 800 }); }
    /* dic. 2026: solo se revisa LO QUE CAMBIÓ (elementos nuevos o un src nuevo). Antes cualquier cambio de la página
       —incluido el texto del contador de metraje, que cambia en cada cuadro al bajar— volvía a revisar todas las
       imágenes de la página. */
    function alCambiar(ms) {
        for (var i = 0; i < ms.length; i++) {
            var m = ms[i];
            if (m.type === 'attributes') { if (m.target.parentElement) raices.push(m.target.parentElement); continue; }
            for (var k = 0; k < m.addedNodes.length; k++) { var n = m.addedNodes[k]; if (n.nodeType === 1) raices.push(/^(IMG|IFRAME)$/.test(n.tagName) && n.parentElement ? n.parentElement : n); }
        }
        if (raices.length) pedir();
    }
    if (window.MutationObserver) document.addEventListener('DOMContentLoaded', function () {
        marcar(document.body);
        new MutationObserver(alCambiar).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['src'] });
    });
})();
