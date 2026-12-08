/* nucleo/configuracion.js
   CONFIGURACIÓN (medidas en metros, pensadas para tu museo a escala ~3x)
   Parte de la sala 3D (antes en assets/js/sala-3d.js, líneas 79–344).
   Comparte con otros archivos: plantilla, datosMuseo, actividad, CONFIG, CAPAS, DEPURAR.
*/
SalaPartes.parte('nucleo/configuracion', function* (S3D) {
  'use strict';
  S3D.plantilla = plantilla; S3D.datosMuseo = datosMuseo; S3D.actividad = actividad;
  yield;   /* 1: funciones de este archivo ya disponibles para los demás */
  yield;   /* 2: funciones de los demás archivos ya enlazadas */


  /* Partes fijas de la interfaz (ficha, barra, mapa, joystick…): están en sala-3d.html
     dentro de <template id="tpl-…">. Aquí se copian por su id. */
  var plantillasLeidas = {};
  function plantilla(id) {
    if (plantillasLeidas[id] != null) return plantillasLeidas[id];
    var t = document.getElementById(id);
    if (!t) { console.warn('[Sala 3D] Falta <template id="' + id + '"> en sala-3d.html.'); return ''; }
    return (plantillasLeidas[id] = t.innerHTML);
  }

  /* data.js declara "const museoData", que no queda en window: así se lee bien */
  function datosMuseo() {
    return (typeof museoData !== 'undefined' && museoData) || window.museoData || {};
  }

  /* ======================================================================
     CONFIGURACIÓN (medidas en metros, pensadas para tu museo a escala ~3x)
     ====================================================================== */
  var CONFIG = {
    anchoMax: 2.6,          // ancho máximo del lienzo (si el empty no define tamaño)
    altoMax: 2.1,           // alto máximo del lienzo (si el empty no define tamaño)

    // Tamaño tomado del empty: en Blender pon el empty como "Cube" (Display Size 1)
    // y escálalo; el cubo que ves es exactamente el marco completo.
    //   ancho = escala X × 2     alto = escala Z × 2 (la escala Y, profundidad, se ignora)
    tamanoDesdeEmpty: true,
    tamanoMinimo: 0.3,      // (m) por si un empty quedó casi en cero
    marco: 0.16,            // ancho de la moldura de madera
    filete: 0.035,          // ancho del filete dorado
    paspartu: 0.14,         // margen blanco alrededor de la foto
    separacion: 0.9,        // espacio entre cuadros que comparten punto
    alturaSinPuntos: 3.6,   // altura si el GLB no tiene "Punto_cuadro"
    cuadrosPorSeccion: 7,    // recorrido guiado: personaje N → video N → 7 cuadros = sección N
    distanciaInteraccion: 6, // (m) solo se puede abrir una obra a esta distancia o menos
    urlRegreso: 'salas.html', // página a la que lleva el botón "Volver" (cámbiala por la tuya)

    // ---- Protección de las obras ----
    proteger: true,              // bloquea clic derecho, arrastrar, Ctrl+S/U/P, F12 y atajos de captura
    marcaDeAgua: true,           // texto de la institución sobre la foto en la ficha
    detectarDevTools: true,      // tapa las obras si se abren las herramientas de desarrollo (F12)
    volumenPasos: 0.1,        // volumen de los pasos (0 = sin pasos, 1 = normal, 1.5 = más fuerte)
    volumenAmbiente: 1,       // paisaje sonoro (pájaros, grillos, viento, campana): 0 = sin ambiente, 1 = normal (ya es bajito), 1.5 = más
    volumenEntorno: 1,        // TODOS los sonidos del edificio y del clima juntos: 0 = sin ellos, 1 = normal, 1.5 = más
    volumenReloj: 1,          //   el tic-tac del reloj de los letreros
    volumenVigas: 1,          //   el crujido de las vigas
    volumenPuertas: 1,        //   las puertas que rechinan al pasar
    volumenGato: 1,           //   el maullido y el ronroneo del gato
    volumenGolondrinas: 1,    //   el gorjeo de las golondrinas
    volumenLluvia: 0.45,      //   la lluvia en la teja y las gotas (bajita: acompaña sin tapar la música ni los demás sonidos; 1 = como antes)
    volumenTruenos: 0.7,      //   los truenos de las tormentas (1 = como antes)
    volumenAvisos: 0.5,       // dic. 2026: a la mitad (antes 1), se oyen pero no estorban. Las notitas al acercarte a un cuadro, entrar o terminar una sección, y el sonido al abrir la ficha
    volumenDespertar: 1,      // el sonidito al acercarte a un cuadro (foto, página o proyector): 0 = sin él, 0.5 = la mitad, 1 = normal
    volumenTestimonios: 1,    // el audio de la ficha de cada cuadro (testimonio o registro sonoro): 0 a 1 (1 = completo)
    volumenVideos: 1,         // el sonido de los videos que se abren en la ficha: 0 a 1 (1 = completo)
    volumenSecciones: 1,      // sonido de cada sección (iglesia, tianguis, campo, escuela, salud, fiesta, archivo): 0 = sin él, 1 = normal, 1.5 = más
    volumenEstatica: 0.2,     // estática (crujido de disco) del radio de cada sección en modo Antiguo: 0 = sin estática, 1 = como estaba antes
    trenEnPlano: true,        // un trenecito de vapor recorre la ruta en el plano del recorrido
    faroGuia: true,           // columna de luz sobre la próxima parada (se ve desde lejos)
    flechasGuia: true,        // flechas flotantes a lo largo del camino (cada ~6 m y en las vueltas)
    marcaSiguiente: true,     // la obra que toca ver se marca en la pared: marco de luz que respira y flechita «SIGUE» encima
    mariposaGuia: true,       // una mariposa monarca (de luz en Digital) vuela delante de ti hacia la obra que sigue y revolotea frente a ella
    avisoExtravio: true,      // si das vueltas sin acercarte: aviso "¿Te ayudamos a llegar?"
    pasoCada: 2.3,          // (m) distancia entre un paso y otro al caminar
    lampara: true,          // lámpara de galería sobre cada cuadro
    retrasoEntrada: 120,    // ms entre la aparición de cada cuadro

    // ---- Vida de la sala (pon false en cualquiera para apagarlo) ----
    lamparasVivas: true,     // las lámparas se encienden cuando te acercas
    videosDespiertan: true,  // el video más cercano parpadea como proyector
    vistaPreviaVideo: true,  // ...y muestra unos segundos en silencio (no aplica a YouTube ni con datos limitados)
    luzPorHora: true,        // la luz y el cielo cambian con la hora de quien visita
    placaSeEscribe: true,    // el título de la placa se escribe solo al apuntar
    citaEnPared: true,       // la frase del personaje (campo "cita") junto a su retrato
    aniosEnPiso: false,      // los años de cada sección en el piso: QUITADOS (true para volver a pintarlos)
    huellasGuia: true,       // pisadas en el piso que llevan a la semblanza de la sección que sigue (false = sin huellas)
    huellasEnSeccion: true,
    // SALA HABITADA (cada una se apaga con false)
    visitantesEpoca: true,   // siluetas tenues de visitantes de otra época viendo algunas obras
    radioSecciones: true,    // "radio de época" con la melodía de cada sección junto a su semblanza
    musicaSilencio: [6, 16],  // segundos de silencio (mín, máx) entre una pieza y otra (dic. 2026: la música casi siempre suena, como en Minecraft; antes [35, 90])
    edificioZonas: 1,         // dic. 2026: 1 = el edificio NO se parte (partirlo en 3×3 subía las llamadas de dibujo y en tu equipo iba peor)
    maquetaVerHasta: 0,       // dic. 2026: metros hasta donde se dibujan las maquetas (0 = según la calidad: alta 26, media 19, baja 14)
    musicaPorHora: true,      // dic. 2026: música distinta en la mañana, la tarde (las piezas de siempre), el atardecer, la noche y la madrugada
    musicaPorClima: true,     // dic. 2026: con lluvia, tormenta o niebla suena su propia música (manda sobre la hora)
    avisoMusica: true,        // dic. 2026: un aviso corto dice qué música suena cuando cambia (♪ Ahora suena «…»)
    luzPorSeccion: true,     // la luz general toma un tono distinto en cada sección
    sombraVisitante: true,   // tu sombra suave en el piso
    focoTeatro: true,        // al quedarte frente a una obra, lo demás baja como en un teatro
    polvoReacciona: true,    // el polvo de la luz se arremolina cuando pasas caminando  // dentro de la sección, unas pocas huellas tenues a la obra que sigue (false = solo la flecha)
    letrerosSeccion: true,   // letrero "SECCIÓN N · nombre" sobre cada semblanza y sello en el piso al completarla
    letreroColgante: true,
    letrerosEnVigas: true,   // el letrero de cada sección cuelga de la viga de su zona (objeto "vigas" del .glb)
    letreroAntesDePuerta: [1],
    adornosPisoPared: false,     // días especiales: arreglos de piso y adornos de pared (apagado: solo papel picado en las vigas)
    adornosSecciones: false,     // apagado: los adornos de la sala 1 ya vienen dentro de Museo.glb (no se calculan al cargar). [1] = calcularlos al cargar en esas salas
    adornosLetreros: false,      // días especiales: papel picado y flores en los letreros de estación (apagado)   // salas cuyo letrero cuelga del techo, atravesado, justo antes del arco de su sección (no en vigas)
    vigaDistancia: 3.2,      // (m) la viga tiene que pasar así de cerca del frente de su sección; si no, el letrero va a la entrada de la sección
    planoRecorrido: true,    // plano con el orden de las secciones en el empty "Punto_mapa" del edificio (false = sin plano)
    letreroAltura: 4.9,      // (m sobre el piso) dónde queda la orilla de ARRIBA del letrero de estación; menos = más abajo   // el letrero cuelga de las vigas, al centro de la entrada de cada sección (false = brazo en la pared junto al retrato)
    giroInicial: 90,         // hacia dónde miras al aparecer, en grados (0 = como antes; 90 = un cuarto de vuelta a la izquierda)
    entradaCine: true,       // entrada con cámara al pulsar "Explorar libremente"
    cielo: true,             // cielo del valle en lugar del fondo negro
    paisajeValle: true,      // panorama del Valle de Teotihuacán (1905-1990) en el horizonte
    cieloSilueta: true,      // pirámides de la Luna y del Sol en ese panorama
    sueloExterior: true,     // terreno de afuera al mismo nivel que el piso del edificio
    nombrePiso: 'piso',      // nombre (en Blender) de la pieza que marca esa altura
    vegetacion: true,        // magueyes, nopales y pirules sobre ese terreno
    plantas3d: true,         // ...con volumen (pocas caras, una sola pieza). false = recortes planos, aún más ligeros
    jardin: true,            // plantas del valle (órganos, magueyes, nopales, pirul…) en los empties "vegetacion" y "arbol" del modelo
    texturasDelMuseo: true,  // el terreno y las bardas de afuera usan texturas del propio Museo.glb
    texturaTierra: 'RammedEarth',     // material del edificio (nombre en Blender) que se usa como tierra
    texturaPiedra: 'StoneBricks',     // material del edificio que se usa en las bardas de piedra
    bardasDePiedra: true,    // bardas bajas de piedra en los linderos

    // ---- Peso en teléfonos ----
    modeloLigero: true,              // en teléfono: texturas del edificio más chicas y materiales más simples
    texturaEdificioTelefono: 512,    // lado máximo (px) de las texturas del edificio en teléfono
    texturaEdificioPC: 1024,         // lado máximo (px) de las texturas del edificio en computadora

    // ---- Letrero de sección ----
    grupoSiempreVisible: false,      // true = el letrero de un grupo se queda fijo mientras estés en su área; false = sale y se va como los demás
    seConocen: true,                 // en cada ficha: referentes que se mencionan, quién lo menciona y su colectivo
    glosario: true,                  // palabras de "glosario" (data.js) que se pueden tocar en la ficha
    sinInternet: true,               // guarda la sala para abrirla sin señal (necesita sw.js junto al HTML)
    archivoSinInternet: 'sw.js',     // dónde está sw.js, visto desde la página de la sala
    modoExposicion: false,           // true = la sala se recorre sola (igual que abrirla con ?expo=1)
    exposicionEspera: 120,           // segundos sin que nadie la toque para volver a empezar (modo exposición)
    tintaPared: 'auto',      // color de las letras en pared y piso: 'auto', 'clara' u 'oscura'

    // ---- Rendimiento ----
    // Lado máximo de la textura de cada obra en 3D (el modal siempre usa el original).
    // Una foto de 4000 px ocupa ~64 MB de memoria de video; a 1280 px, ~6 MB.
    texturaMax: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 768 : 1280,
    escalaPlaca: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 0.5 : 0.75,   // resolución del texto de la placa
    cargasSimultaneas: 3,            // descargas de imágenes/videos a la vez
    distanciaVisible: 45,            // (m) más lejos que esto el cuadro no se dibuja
    distanciaDetalle: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 14 : 18,   // (m) más lejos no se dibujan sombra, filo y bombilla
    distanciaPlaca: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 17 : 22,     // (m) más lejos no se dibujan la placa ni la lámpara (no se alcanzan a leer)
    precargar: 6,                    // obras que empiezan a descargarse mientras llega el edificio
    // Carga por cercanía: todas las fotos llegan primero en versión ligera y solo las que
    // tienes cerca se cambian a la versión nítida (texturaMax). Así 80+ fotos no llenan la
    // memoria de video ni traban la sala al cargar.
    texturaBaja: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 384 : 512,
    nitidasMax: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 8 : 16,   // fotos nítidas a la vez
    distanciaNitida: 8,              // (m) más cerca que esto la foto se ve en calidad alta
    distanciaBorrosa: 13,            // (m) más lejos que esto vuelve a la versión ligera (libera memoria)
    // Carga por zonas (streaming): solo las fotos de las secciones cercanas viven en memoria.
    cargaPorZonas: true,             // false = como antes (todas las fotos se cargan al entrar)
    objetosInclinacion: 70,          // (grados) tablero de objetos de época en la pared: 0 = repisa plana, 70 = casi de pie, mirando a la sala
    zonasDesde: 24,                  // salas con esta cantidad de obras o menos: todo se queda visible siempre (no se ocultan secciones al caminar)
    zonasSiempre: [2],               // salas que SIEMPRE cargan por sección aunque tengan pocas obras (la sala 2, igual que la 1 y la 3).
                                     // (también se puede poner  cargaPorSecciones: true  en la sala de data.js)
    // SONIDO SIEMPRE: el ambiente de las secciones y el radio de época ya no se apagan del todo al alejarte;
    // lejos se quedan bajitos (este piso) y al acercarte suben. 0 = como antes (silencio entre secciones).
    pisoSonidoSecciones: 0.35,       // ambiente de la sección más cercana: fracción de su volumen que siempre se oye
    pisoRadio: 0.8,                  // música: fracción de su volumen que SIEMPRE se oye, estés donde estés (dic. 2026: 0.8, banda sonora de toda la sala; antes 0.5)
    volumenMusica: 2.2,              // MÚSICA de época (el radio de cada sección): 1 = como estaba (muy bajita), 2.2 = se oye bien, 3 = más fuerte.
                                     //   El control «Música de época» del menú de accesibilidad sigue funcionando encima de este.
    // Secciones por vitrina: si el edificio solo trae Punto_cuadro (sin Punto_personaje ni Punto_video), cada
    // vitrina (grupo de cuadros cercanos) es una sección, en el orden en que las encuentras desde donde apareces.
    seccionesPorVitrina: 'auto',     // 'auto' | true | false   (también se puede poner en la sala de data.js)
    distanciaVitrina: 2.3,           // (m) cuadros a menos de esto (en el piso) son de la misma vitrina
    // Secciones por ZONA de la sala (salas de planta octagonal o redonda): la sala se divide en N zonas
    // alrededor de su centro, como en el mapa. La zona 1 es donde apareces (Punto_aparicion) y las demás
    // siguen en el sentido del reloj, tal como se ven en el mapa. Cada Punto_cuadro pertenece a la zona
    // donde está, y la sección N de data.js va a los cuadros de la zona N.
    // { 3: 8 } = la sala 3 tiene 8 zonas. (También se puede poner  sectores: 8  en la sala de data.js.)
    seccionesPorSector: { 3: 8 },
    maquetaVivaEnSala: false,        // false = en la sala la maqueta está quieta (cero trabajo por cuadro) y cobra vida solo en "Ver de cerca"; true = también se mueve en la sala
    maquetaDistancia: 18,            // (m) con maquetaVivaEnSala: true, más lejos que esto deja de animarse; también si no está a la vista
    distanciaCargar: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 18 : 14,   // (m) a esta distancia la obra se descarga y aparece
    distanciaSoltar: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 26 : 20,   // (m) más lejos (un rato) su foto sale de la memoria
    esperaSoltar: 6000,              // (ms) tiempo lejos antes de soltarla (si vas y vienes no se recarga a cada paso)
    fotosEnMemoria: (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) ? 26 : 44,     // (ya no se usa: el tope ahora son las secciones vivas)
    // Carga POR SECCIÓN: una sección aparece completa al acercarte (distanciaCargar a su obra más cercana)
    // y desaparece completa (marcos + fotos fuera de memoria) al alejarte (distanciaSoltar) un rato.
    seccionesMax: 2,                 // secciones vivas a la vez: la TUYA + (si ya estás en su puerta) la que sigue en el recorrido
    seccionVecina: 9,                // (m) la sección que sigue en el recorrido aparece cuando estás a esta distancia de su obra más cercana
    miniaturaBorrosa: true,          // al volver a una sección, cada foto se ve primero como una miniatura borrosa (32 px) que se enfoca sola
    luzSeccion: true,                // el halo de las lámparas de TU sección brilla un poco más y el de las demás un poco menos
    polvoSeccion: true,              // motas de polvo en los haces de luz al entrar a una sección
    selloSeccion: true,              // sello "Sección completa" al salir de una sección cuyas obras ya viste todas
    salidaSuave: 380,                // (ms) los marcos se encogen al salir de la sección antes de ocultarse (0 = desaparecen de golpe)
    esperaSoltarSeccion: 1200,       // (ms) tiempo fuera de una sección antes de descargarla (evita parpadeos en la puerta)
    seccionesQuedan: true,          // dic. 2026: en computadora (no celular ni equipo modesto) una sección armada ya no se desarma: sin bajones al cruzar
    armarEnReposo: true,            // dic. 2026: mientras estás quieto se arman solas las secciones que faltan (una cada 3 s, sin sonido)
    sueloNatural: true,             // dic. 2026: el suelo de afuera menos saturado, con variación, pasto y neblina de distancia (false = como antes)
    plantasConTextura: true,        // dic. 2026: magueyes, nopales y pirules con las texturas del modelo de la sala (maguey, nopal, corteza, follaje)
    plantasChocan: true,            // dic. 2026: magueyes, nopales y troncos no se atraviesan (cuerpos invisibles en el sistema de colisiones)
    paisajeConTextura: true,        // dic. 2026: cerros y llano del panorama con la tierra y el pasto del edificio (no se ven dibujados)
    texturasValle: true,            // dic. 2026: texturas propias del paisaje (assets/images/texturas-valle/): corteza de pirul, maguey, nopal, follaje y tierra
    // Secciones que comparten espacio y deben aparecer JUNTAS (como si fueran una sola): al estar en cualquiera
    // de ellas se arman todas sus marcos y fotos a la vez, con la misma animación escalonada de las demás.
    // Cada grupo es una lista de números de sección. Ej.: [[7, 8]] o [[7, 8], [14, 15, 16]]. [] = ninguna.
    // YA NO HACE FALTA para un colectivo: las secciones cuyos personajes comparten "grupo" en data.js
    // (p. ej. el Colectivo Buscando Nuestras Raíces, secciones 7 y 8) aparecen juntas solas.
    // También se puede escribir en la sala de data.js:  juntas: [[7, 8]]
    seccionesJuntas: [],

    // ---- Escena viva (efectos gráficos). Pon false en cualquiera para apagarlo ----
    efectos: true,                   // interruptor general de todos los efectos de abajo
    haces: true,                     // haces de luz de las lámparas y su brillo en el piso
    revelado: true,                  // las fotos se enfocan (de borrosas a nítidas) la primera vez que te acercas
    sellos: true,                    // sello de lacre / neón en las obras que ya viste
    barniz: true,                    // brillo de barniz sobre la foto al caminar
    profundidad: true,               // la foto se asoma un poco dentro del marco al acercarte
    neon: true,                      // marco de neón que se dibuja (modo Digital)
    proyector: true,                 // proyector colgado (antiguo o moderno) con su haz en las obras de video
    vidaAfuera: true,                // mariposas, pájaros o luciérnagas afuera, según la hora
    creditos: true,                  // créditos de "FIN" al conocer todas las obras
    marquesina: true,                // "Próxima función" hacia la siguiente sala
    telon: true,                     // telón de terciopelo al entrar
    fotoRecuerdo: false,             // foto del recuerdo (apagada: no aparece en el menú ni con la tecla O)

    // ---- Entorno vivo (todas las salas): clima, cielo, luz, animales, sonidos del edificio y bancas ----
    gama: '',                        // '' = se detecta sola (alta, media o baja); 'alta' | 'media' | 'baja' la fija. Para probar: ?gama=baja
    climaReal: true,                 // pregunta el clima real del valle a Open-Meteo (sin datos de quien visita); sin internet usa la temporada
    climaLat: 19.69, climaLon: -98.86,   // dónde se pregunta el clima (Valle de Teotihuacán)
    lluviaVisible: true,             // gotas que se ven por los arcos y en los patios
    lluviaSonido: true,              // la lluvia en el techo de teja, goteras y truenos
    relampagos: true,                // destello de luz con tormenta (solo con animaciones completas y sin contraste alto)
    estaciones: true,                // el valle cambia de color con la estación (?estacion=lluvias|otono|primavera|secas)
    lunaReal: true,                  // la luna sale con su fase de esta noche (?luna=0.5 la fuerza)
    estrellasFugaces: true,          // de vez en cuando, en noches despejadas
    manchasSol: true,                // la luz del sol entra por puertas y arcos y avanza con la hora
    norteGrados: 0,                  // si en tu modelo el norte no está hacia -Z, gíralo aquí (grados)
    sombrasNubes: true,              // sombras de nubes que pasan por el patio y el campo (gama media o alta)
    bruma: true,                     // bruma baja en la mañana y con niebla (?bruma=0.6 la fuerza)
    sombrasContacto: true,           // sombra suave al pie de muros, vitrinas, caballetes y bases
    sombrasSol: true,                // sombras REALES del sol en el terreno y los patios (edificio, árboles, magueyes);
                                     // solo con tarjeta de video dedicada y calidad alta o media; se recalculan cuando el sol avanza
    visitantesEnGrupo: true,         // parejas de visitantes que platican y mamá con su niño frente a una foto
    ropaPorEpoca: true,              // los visitantes se visten según la época de la sección (data.js: epoca, o los años de sus obras)
    farolDeNoche: true,              // de noche hay menos visitantes y la mitad lleva farol
    rutinasPorHora: true,            // panadero en la mañana y al atardecer, gente de afuera según la hora, nadie sale con lluvia
    proyectoresHolograma: true,      // modo Digital: disco de luz y cono tenue bajo cada holograma de visitante
    panaderoHabla: true,             // el panadero pregona («¡Pan calientito!») cuando pasa cerca y lo ves
    /* dic. 2026: EL MUSEO EN MOVIMIENTO. Calidad alta = todo; media = menos (1 paseante, 1 en banca, 4 palomas, 3 mariposas,
       telas suaves, menos chispas); baja = nada de esto. Quien camina busca su camino y nunca atraviesa muros ni vitrinas. */
    fiestasEnSala: false,            // adornos extra de fiesta (altar, banderas, faroles, cohetes…). Apagado: en las fiestas queda solo el papel picado
    musicaFiestas: true,             // en las fechas del calendario la música de la sala es la de la fiesta (el radio de época se calla); tres estilos por fecha, distinta cada vez (canal «Música»)
    volumenFiesta: 1,                // volumen de la música de fiesta (1 = normal)
    silencioFiesta: [10, 24],        // segundos de silencio entre pieza y pieza de la música de fiesta [mín, máx]
    museoEnMovimiento: true,         // interruptor general de todo lo de abajo
    paseantes: true,                 // visitantes que van de una obra a otra, se detienen a verla y siguen
    ninosJuegan: true,               // grupitos de niños y niñas (alta 3 · media 1): afuera corren y juegan a las traes; adentro caminan tranquilos
    grupoEscuela: true,              // (alta, 8 a 14 h) la maestra y sus alumnos en fila, de puerta a puerta
    gentePorBancas: true,            // alguien sentado leyendo en las bancas; te saluda con la cabeza si te sientas junto
    perroSigue: true,                // (alta) el perro te sigue unos pasos y vuelve a su lugar
    palomas: true,                   // palomas que picotean afuera y salen volando si te acercas (o si truena)
    mariposas: true,                 // mariposas sobre los jardines (de día, sin lluvia)
    siluetasVentanas: true,          // (alta) la sombra de alguien que pasa por fuera de una ventana
    telasMueven: true,               // cortinas, papel picado, mantas y pendones del modelo se mecen con el viento
    efectosHolograma: true,          // modo Digital: interruptor de los tres de abajo
    particulasHolograma: true,       // chispas que suben dentro del cono de cada holograma
    zumbidoHolograma: true,          // zumbido suave cuando estás cerca de un holograma
    holoDelCuadro: true,             // la persona de un retrato sale del cuadro hecha de luz, dice algo y regresa
    holoEscena: true,                // en fotos de fiesta, boda, mercado, procesión… salen 2 o 3 siluetas que se mecen
    hologramasRecorren: true,        // (alta y media) cada visitante que va solo pasa a la siguiente foto de su sección: camina sin atravesar nada o, en Digital, se desarma y se arma en la otra
    visitantesMax: 0,                // 0 = según la fluidez (alta 16 · media 9 · baja 4; celular 8 · 5 · 3). Un número lo limita más (nunca pasa del de su calidad)
    visitantesSeAcercan: true,       // si cerca de ti hay pocos visitantes, algunos de secciones lejanas pasan a fotos libres cerca (aparecen donde no miras)
    sombraCuadros: true,             // sombra suave de cada cuadro sobre la pared (todas juntas: una sola llamada de dibujo)
    golondrinas: true,               // nidos en las vigas; entran y salen por los arcos
    gato: true,                      // el gato de la casa
    sonidosEdificio: true,           // tic-tac de los relojes, crujido de vigas, puertas que rechinan, gato y golondrinas
    ecoPorCuarto: true,              // el eco cambia según el tamaño del cuarto
    bancas: true,                    // bancas para sentarse (tecla E o el botón): en los pasillos del jardín, con la espalda en la jardinera del árbol y de la vegetación
    rinconesVida: 8,                 // cuántos rincones vacíos se buscan para la vida cotidiana (ofrenda, mesa, vitrola…), repartidos por todo el edificio
    /* VIDA COTIDIANA (todas las salas; ver "12–22. VIDA COTIDIANA" en el Entorno) */
    genteEpoca: true,                // gente de la época haciendo sus cosas: señora que barre, señor que lee el periódico, niños con canicas y trompo, el panadero que cruza
    gentePasa: true,                 // gente que pasa afuera por la calle: señora con su cántaro, campesino con su burro cargado
    animalesSala: true,              // perro dormido junto a una puerta, gallinas en el patio y burro amarrado afuera
    ofrendaTemporada: true,          // ofrenda de Día de Muertos, nacimiento en posadas y mesa patria en septiembre (según la fecha; ?temporada= lo fuerza)
    velasNoche: true,                // veladoras y quinqués con la llama que tiembla; de noche alumbran la pared
    cosasDejadas: true,              // mesa con café de olla humeando, pan dulce, rebozo en la silla, sombrero colgado y costal de maíz
    calendarioPared: true,           // calendario de la casa con la fecha de hoy y una efeméride ("efemerides" en data.js)
    objetosSuenan: true,             // vitrola y máquina de coser de pedal que se pueden usar (tecla E o el botón)
    vientoMueve: true,               // el papel picado de las vigas y los pirules del jardín se mecen con el viento real
    sonidosPueblo: true,             // a lo lejos: camotero, tren de vapor, perros, gallos y banda en días de fiesta (el afilador se quitó por el momento)
    sonidoSecciones: false,          // fondo de cada sección (iglesia, tianguis, campo…): quitado por el momento (dic. 2026); true lo regresa
    murmulloVisitantes: true,        // pasos, murmullo, una tos o una risa de otros visitantes en otro cuarto
    volumenPueblo: 1,                //   volumen de los sonidos del pueblo (0 = sin ellos)
    volumenVisitantes: 1,            //   volumen de los otros visitantes (0 = sin ellos)
    volumenObjetos: 1,               //   volumen de la vitrola y la máquina de coser

    // ---- Equipo de trabajo (sale en los créditos, después de la Fundación FADIS) ----
    // Cambia nombres o cargos aquí. "nombre" puede ser un texto o una lista de nombres.
    // Si en data.js escribes  equipo: [ { cargo, nombre, nota } ]  (al nivel de "institucion"),
    // se usa esa lista en lugar de esta.
    equipo: [
      { cargo: 'Dirección de ejecución de proyectos', nombre: ['Ana Karen González Pérez'] },
      { cargo: 'Coordinación de investigación', nombre: ['Carlos Valentín González Pérez', 'Denisse Aurea Gayosso Santos'] },
      { cargo: 'Coordinación de diseño y programación del museo', nombre: ['Armando Alberto Armendariz Cruz'] },
      { cargo: 'Coordinación de apoyo técnico', nombre: [
        'Beatriz Adriana Correa Juarez',
        'Diana Laura Mestre Velázquez',
        'Diana Paola Badillo Villeda',
        'Karen Michelle Mendoza Pascual',
        'Ingrid Jaqueline Navarrete Piña',
        'Jetzemani Monserratt Ortiz Jimenez',
        'Angel Roman Jimenez Bravo',
        'Alejandro Edilberto Fernández Téllez',
        'Erika Rojas Navarro',
        'Aisha Hernández Barragán'
      ] }
    ]
  }; S3D.CONFIG = CONFIG;

  /* Pide al sistema de rendimiento que dibuje a toda velocidad un momento
     (cuando algo se anima sin que la persona se mueva). */
  var sistemaRend = null;
  function actividad(ms) {
    if (!sistemaRend) {
      var esc = document.querySelector('a-scene');
      sistemaRend = esc && esc.systems && esc.systems.rendimiento;
    }
    if (sistemaRend && sistemaRend.actividad) sistemaRend.actividad(ms);
  }

  // Profundidad de cada capa del cuadro (m, desde la pared hacia afuera).
  // Separadas lo suficiente para que no "peleen" entre sí a la distancia.
  var CAPAS = {
    sombra: 0.012,
    halo: 0.02,
    placa: 0.03,
    tablero: 0.03,     // grosor del tablero trasero de madera
    paspartu: 0.042,
    filo: 0.052,
    lienzo: 0.062      // el filete dorado (0.075) y la madera (0.09) siguen al frente
  }; S3D.CAPAS = CAPAS;

  /* SEGÚN EL EQUIPO (dic. 2026): que la sala SE VEA en cualquier computadora, también en laptops viejas.
     sala-3d.html revisa la tarjeta de video antes de arrancar y deja tres avisos:
       · FOCINE_GPU_INTEGRADA  (Intel, Radeon integrada…): comparte la RAM del equipo → no se guardan todas las secciones
         armadas, no se arman solas en reposo y los sombreadores de lo oculto no se preparan de golpe.
       · FOCINE_EQUIPO_MODESTO (Intel HD/UHD viejas, 4 GB…): además, sin los detalles nuevos más pesados de afuera.
       · FOCINE_MODO_SEGURO    (?seguro=1, o la tarjeta de video ya se reinició una vez en este equipo): lo mínimo.
     El modo depuración puede volver a encender cualquier cosa desde ⚙ Ajustes. */
  (function () {
    var poner = function (o) { Object.keys(o).forEach(function (k) { CONFIG[k] = o[k]; }); };
    if (window.FOCINE_GPU_INTEGRADA || window.FOCINE_EQUIPO_MODESTO || window.FOCINE_MODO_SEGURO) {
      poner({ seccionesQuedan: false, armarEnReposo: false, precalentarOcultos: false, calentarPorPartes: true,
        /* dic. 2026: foto nítida de 1024 px como máximo aunque se elija «Calidad alta (fija)»: subirla cuesta ~40 % menos */
        texturaMax: Math.min(CONFIG.texturaMax, 1024) });
    }
    if (window.FOCINE_EQUIPO_MODESTO || window.FOCINE_MODO_SEGURO) {
      poner({ plantasConTextura: false, sueloNatural: false, paisajeConTextura: false, sombrasNubes: false, maquetaVivaEnSala: false,
        texturaMax: Math.min(CONFIG.texturaMax, 1024), nitidasMax: Math.min(CONFIG.nitidasMax, 10), texturaEdificioPC: Math.min(CONFIG.texturaEdificioPC, 1024) });
    }
    if (window.FOCINE_MODO_SEGURO) {
      poner({ gama: 'baja', texturasValle: false, plantasChocan: false, manchasSol: false, sombrasContacto: false, estrellasFugaces: false,
        lluviaVisible: false, relampagos: false, vidaAfuera: false, golondrinas: false, genteEpoca: false, gentePasa: false, animalesSala: false,
        vistaPreviaVideo: false, haces: false, barniz: false, profundidad: false, texturaMax: 768, texturaBaja: 384, nitidasMax: 6,
        texturaEdificioPC: 512, modeloLigero: true, seccionesMax: 2, maquetaVerHasta: 12, distanciaVisible: 30, precargar: 3, cargasSimultaneas: 2 });
    }
  })();

  // Agrega ?debug=1 a la URL (ej. sala-3d.html?sala=1&debug=1) para ver
  // sobre cada cuadro su número en data.js y el empty donde quedó.
  var DEPURAR = /[?&]debug=1\b/.test(window.location.search); S3D.DEPURAR = DEPURAR;

  /* MODO DEPURACIÓN AUTOMÁTICO (dic. 2026): con ?debug=1, desde el primer momento
     · se anotan los errores (el panel de depuración los muestra en «Errores»);
     · se aplican los ajustes de CONFIG que se hayan guardado desde el panel («Guardar y recargar»).
     Sin ?debug=1 no pasa nada de esto. */
  if (DEPURAR) {
    var ERR = S3D.ERRORES = [];
    var anotar = function (tipo, msg, donde) {
      if (/^THREE\.\w+: .*(deprecated|obsoleto)/i.test(String(msg))) return;   /* aviso interno de A-Frame/three (useLegacyLights…), no del museo */
      if (ERR.length >= 200) ERR.shift();
      ERR.push({ t: Math.round(performance.now() / 100) / 10, tipo: tipo, msg: String(msg || '').slice(0, 400), donde: donde || '' });
    };
    window.addEventListener('error', function (e) { anotar('error', e.message || (e.target && (e.target.src || e.target.href) ? 'No cargó: ' + (e.target.src || e.target.href) : 'error'), e.filename ? e.filename.split('/').pop() + ':' + e.lineno : ''); }, true);
    window.addEventListener('unhandledrejection', function (e) { var r = e.reason; anotar('promesa', r && (r.message || r) || 'rechazada', r && r.stack ? String(r.stack).split('\n')[1] || '' : ''); });
    ['error', 'warn'].forEach(function (k) {
      var orig = console[k]; if (!orig) return;
      console[k] = function () { try { anotar(k === 'warn' ? 'aviso' : 'consola', Array.prototype.map.call(arguments, function (x) { return x && x.message ? x.message : typeof x === 'object' ? (function () { try { return JSON.stringify(x); } catch (e2) { return String(x); } })() : String(x); }).join(' ')); } catch (e) {} return orig.apply(console, arguments); };
    });
    try {
      var guardados = JSON.parse(localStorage.getItem('mm-dep-config') || 'null');
      if (guardados) { Object.keys(guardados).forEach(function (k) { if (k in CONFIG) CONFIG[k] = guardados[k]; }); S3D.CONFIG_PRUEBA = guardados; }
    } catch (e) {}
  }
});