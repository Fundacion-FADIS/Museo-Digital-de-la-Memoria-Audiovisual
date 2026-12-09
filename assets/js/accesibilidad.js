/* ============================================================
   MENÚ DE ACCESIBILIDAD — Archivo FOCINE
   UNA SOLA LÓGICA para todo el sitio: inicio, salas, páginas legales
   y sala 3D usan este mismo archivo (antes estaba repetida en app.js,
   legal.js y sala-3d.js). Se carga solo desde esos tres archivos:
   no hay que tocar ningún HTML.

   COLORES
     Todo el menú (y lo que crea: lupa, pistas, guía de lectura, aviso de
     bienvenida, lectura simplificada, modo de un solo botón) toma los
     colores de la paleta del sitio, en sus tres versiones:
       · Antiguo  → ocre #a9762f, tezontle #c9932f, hueso #2c2013, papel #f4ead0
       · Digital  → cian #38e6d4, dorado #d9b24c, noche #0a1120, claro #e9f1f8
       · Modo oscuro → grises neutros con el acento del modo en que estés
     Se definen una sola vez en "COLORES DEL SITIO" (variables --fa-…).
     Si cambias la paleta en tu CSS, el menú cambia solo.
     Lo único que conserva colores propios son las opciones que existen
     justamente para cambiar el color: "Fondo para leer" (crema, amarillo,
     azul) y "Color de la guía" (amarillo, verde, azul, rosa).

   Qué hace:
   · Lo de siempre: perfiles, lector, contraste, modo oscuro, daltonismo,
     tipografía, cursor y resaltado de texto.
   · Líneas por niveles: tamaño del texto, espacio entre letras, espacio
     entre renglones, color y animaciones.
   · Nuevo: resaltar enlaces y botones, guía de lectura (regla o máscara),
     botones grandes, silenciar sonidos y quitar adornos.
   · Perfiles nuevos: baja visión, sensibilidad al movimiento,
     concentración y personas mayores.
   · Robustez: el teclado no se sale del menú, atajo Alt + A, avisos para
     lectores de pantalla, lista de ajustes activos con ✕ y contador en
     el botón flotante.
   · Menú por pestañas (Perfiles · Ver · Leer · Navegar · Movimiento), con
     Deshacer, vista previa del texto, lectura simplificada, lupa de texto,
     fondos para leer, saltos rápidos, "Detener todo", enlace para llevar
     los ajustes a otro dispositivo y aviso de bienvenida la primera vez.

   Todo se guarda en el navegador de cada visitante (sin servidores):
     "focine-a11y"          ajustes
     "focine-animaciones"   nivel de animaciones
     "focine-a11y-pintado"  copia de lo ya aplicado, para que la página
                            siguiente no parpadee al abrir

   Para otros archivos:
     FocineA11y.estado()            → copia de los ajustes
     FocineA11y.poner('texto', 2)   → cambia un ajuste
     FocineA11y.abrir() / cerrar() / restablecer()
     evento "focine-a11y" en document           (detail.estado)
     evento "focine-a11y-panel" en document     (detail.abierto)
     evento "focine-animaciones" en document    (detail.nivel)
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineA11y) return;

  /* ---------- Lo que puedes cambiar ---------- */
  var CONFIG = {
    contrasteSegunSistema: true,   // si el equipo pide "más contraste", el sitio abre con Contraste +
    oscuroSegunSistema: false,     // true = abrir en Modo oscuro cuando el equipo está en oscuro
    atajo: true,                   // Alt + A abre y cierra el menú
    bienvenida: true,              // la primera visita muestra un aviso pequeño: "¿Necesitas ajustar algo?"
    declaracion: 'declaracion-accesibilidad.html'   // enlace al pie del menú; déjalo en '' para no mostrarlo
  };

  var CLAVE = 'focine-a11y', CLAVE_ANIM = 'focine-animaciones', CLAVE_PINTADO = 'focine-a11y-pintado';
  var html = document.documentElement;
  if (/sala-3d\.html/i.test(location.pathname) || document.querySelector('script[src*="sala-3d-motor"], script[src*="sala-3d.js"]')) html.classList.add('a11y-en-sala');   // la sala 3D tiene su propio botón con anillo: no le ponemos encima la etiqueta "Ajustes"
  function mq(q) { return !!(window.matchMedia && window.matchMedia(q).matches); }
  function $(id) { return document.getElementById(id); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }

  /* ---------- 1. ESTADO ---------- */
  var BASE = {
    audio: false, contrasteAlto: false, contrasteOscuro: false,
    texto: 0,            // 0 normal · 1 grande · 2 muy grande · 3 máximo
    espacio: 0,          // 0 normal · 1 amplio · 2 muy amplio (entre letras y palabras)
    renglon: 0,          // 0 normal · 1 amplio · 2 muy amplio (entre renglones)
    color: 'normal',     // grises · baja · normal · alta
    resaltado: false, enlaces: false, guia: 'no', toque: false, silencio: false, decorativas: false,
    ancho: 0,            // 0 normal · 1 medio · 2 angosto (largo de los renglones)
    tema: 'no',          // no · crema · amarillo · azul (fondo para leer)
    lupa: false,         // muestra en grande el texto bajo el cursor o el dedo
    boton: 'auto', botonGrande: false,   // dónde va el botón flotante y su tamaño
    pasos: false, camara: 1, paso: 1,    // sala 3D: ir de obra en obra con botones, giro de cámara y velocidad al caminar
    /* sala 3D · fluidez: calidad automática (o fija) y qué partes del entorno quitar para que vaya más ligera */
    calidad: 'auto',     // auto · alta · media · baja
    quitarClima: false, quitarAnimales: false, quitarVisitantes: false, quitarLuces: false, quitarBrillos: false, quitarPlantas: false, verFps: false,
    pestana: 'perfiles',
    /* SONIDO: volumen general y por tipo de sonido. 0 apagado · 1 bajo · 2 medio · 3 alto · 4 máximo */
    volGeneral: 4, volAmbiente: 4, volMusica: 4, volEfectos: 4, volAvisos: 4, volVoces: 4,
    barrido: false,      // el foco avanza solo y se elige con una sola tecla o un toque
    tiempo: 0,           // 0 normal · 1 doble · 2 sin prisa (avisos, avance automático, barrido)
    tinte: 'ocre',       // color de la guía de lectura y del marcado: ocre · amarillo · verde · azul · rosa
    tono: -1,            // COLORES A TU GUSTO: -1 = colores originales · 0–359 = tono elegido en la rueda
    grosor: false,       // letra más gruesa
    colorBlind: 'none', font: 'default', cursor: 'normal',
    tipografiaOpen: false, cursorOpen: false, guiaOpen: false,
    /* se conservan por compatibilidad con lo ya guardado */
    zoom: false, espaciado: false, saturacion: false,
    profiles: { motora: false, ceguera: false, daltonismo: false, dislexia: false, vision: false, movimiento: false, concentracion: false, mayores: false, sordera: false }
  };
  function inicial() {
    var b = copia(BASE);
    if (CONFIG.contrasteSegunSistema && mq('(prefers-contrast: more)')) b.contrasteAlto = true;
    if (CONFIG.oscuroSegunSistema && mq('(prefers-color-scheme: dark)')) b.contrasteOscuro = true;
    return b;
  }
  var VOLUMENES = ['volGeneral', 'volAmbiente', 'volMusica', 'volEfectos', 'volAvisos', 'volVoces'];
  function entero(v, max) { v = parseInt(v, 10); return isNaN(v) ? 0 : Math.max(0, Math.min(max, v)); }
  function ordenar(m) {      // deja el estado coherente, venga de donde venga
    m.texto = entero(m.texto, 3); m.espacio = entero(m.espacio, 2); m.renglon = entero(m.renglon, 2);
    if (['grises', 'baja', 'normal', 'alta'].indexOf(m.color) < 0) m.color = 'normal';
    if (['no', 'regla', 'mascara'].indexOf(m.guia) < 0) m.guia = 'no';
    m.ancho = entero(m.ancho, 2); m.tiempo = entero(m.tiempo, 2);
    if (['ocre', 'amarillo', 'verde', 'azul', 'rosa'].indexOf(m.tinte) < 0) m.tinte = 'ocre';
    m.tono = parseInt(m.tono, 10); if (isNaN(m.tono) || m.tono < 0 || m.tono > 359) m.tono = -1;
    m.camara = ('camara' in m && m.camara !== null && !isNaN(parseInt(m.camara, 10))) ? entero(m.camara, 2) : 1;
    m.paso = ('paso' in m && m.paso !== null && !isNaN(parseInt(m.paso, 10))) ? entero(m.paso, 2) : 1;
    if (['no', 'crema', 'amarillo', 'azul'].indexOf(m.tema) < 0) m.tema = 'no';
    if (['auto', 'izq', 'der'].indexOf(m.boton) < 0) m.boton = 'auto';
    if (['perfiles', 'ver', 'leer', 'navegar', 'movimiento', 'sonido', 'fluidez'].indexOf(m.pestana) < 0) m.pestana = 'perfiles';
    VOLUMENES.forEach(function (k) { var v = parseInt(m[k], 10); m[k] = isNaN(v) ? 4 : Math.max(0, Math.min(4, v)); });
    if (['auto', 'alta', 'media', 'baja'].indexOf(m.calidad) < 0) m.calidad = 'auto';
    if (m.tema !== 'no') m.contrasteOscuro = false;       // un fondo claro para leer y el modo oscuro no van juntos
    if (['default', 'opendyslexic', 'sans', 'serif'].indexOf(m.font) < 0) m.font = 'default';
    if (['normal', 'grande', 'extragrande'].indexOf(m.cursor) < 0) m.cursor = 'normal';
    if (['none', 'protanopia', 'deuteranopia', 'tritanopia', 'achromatopsia'].indexOf(m.colorBlind) < 0) m.colorBlind = 'none';
    m.zoom = m.texto > 0; m.espaciado = m.espacio > 0; m.saturacion = m.color === 'alta';
    return m;
  }
  function cargar() {
    var s = null, m = inicial();
    try { s = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { }
    if (s && typeof s === 'object') {
      for (var k in BASE) {
        if (k === 'profiles') {
          if (s.profiles) for (var p in BASE.profiles) if (typeof s.profiles[p] === 'boolean') m.profiles[p] = s.profiles[p];
        } else if (k in s) m[k] = s[k];
      }
      /* ajustes guardados con el menú anterior (solo encendido/apagado) */
      if (!('texto' in s)) m.texto = s.zoom ? 1 : 0;
      if (!('espacio' in s)) m.espacio = s.espaciado ? 1 : 0;
      if (!('color' in s)) m.color = s.saturacion ? 'alta' : 'normal';
    }
    return ordenar(m);
  }
  var estado = cargar();
  var daltonismoAbierto = estado.colorBlind !== 'none';

  /* Animaciones: nivel aparte (lo comparten la vista rápida y la sala 3D) */
  var NIVELES = ['max', 'media', 'pocas', 'nada'];
  var ANIM_INICIAL = mq('(prefers-reduced-motion: reduce)') ? 'pocas' : 'max';
  function cargarNivel() {
    try {
      var g = localStorage.getItem(CLAVE_ANIM);
      if (NIVELES.indexOf(g) >= 0) return g;
      if (localStorage.getItem('focine-museo-animaciones') === 'off') return 'nada';   // elección anterior en la sala 3D
    } catch (e) { }
    return ANIM_INICIAL;
  }
  var nivel = cargarNivel();

  /* ---------- 2. TEXTOS ---------- */
  var VOL_OPS = [[0, 'Apagado'], [1, 'Bajo'], [2, 'Medio'], [3, 'Alto'], [4, 'Máximo']];
  var LINEAS = [
    { id: 'texto', titulo: 'Tamaño del texto', relleno: true, ops: [[0, 'Normal'], [1, 'Grande'], [2, 'Muy grande'], [3, 'Máximo']] },
    { id: 'espacio', titulo: 'Espacio entre letras', relleno: true, ops: [[0, 'Normal'], [1, 'Amplio'], [2, 'Muy amplio']] },
    { id: 'renglon', titulo: 'Espacio entre renglones', relleno: true, ops: [[0, 'Normal'], [1, 'Amplio'], [2, 'Muy amplio']] },
    { id: 'ancho', titulo: 'Largo de los renglones', relleno: true, ops: [[0, 'Normal'], [1, 'Medio'], [2, 'Corto']] },
    { id: 'camara', titulo: 'Giro de la cámara', relleno: false, sala: true, ops: [[0, 'Lento'], [1, 'Normal'], [2, 'Rápido']] },
    { id: 'paso', titulo: 'Velocidad al caminar', relleno: false, sala: true, ops: [[0, 'Lenta'], [1, 'Normal'], [2, 'Rápida']] },
    { id: 'tiempo', titulo: 'Tiempo para leer los avisos', relleno: true, ops: [[0, 'Normal'], [1, 'El doble'], [2, 'Sin prisa']] },
    { id: 'vozVel', titulo: 'Velocidad de la voz', relleno: false, voz: 'rate', ops: [[0.8, 'Lenta'], [1, 'Normal'], [1.3, 'Rápida'], [1.5, 'Muy rápida']] },
    { id: 'vozVol', titulo: 'Volumen de la voz', relleno: true, voz: 'vol', ops: [[0.35, 'Bajo'], [0.7, 'Medio'], [1, 'Alto']] },
    { id: 'volGeneral', titulo: 'Volumen general', relleno: true, ops: VOL_OPS },
    { id: 'volAmbiente', titulo: 'Ambiente y paisaje', relleno: true, ops: VOL_OPS },
    { id: 'volMusica', titulo: 'Música de época', relleno: true, ops: VOL_OPS },
    { id: 'volEfectos', titulo: 'Efectos: pasos, puertas y objetos', relleno: true, ops: VOL_OPS },
    { id: 'volAvisos', titulo: 'Avisos y sonidos de botones', relleno: true, ops: VOL_OPS },
    { id: 'volVoces', titulo: 'Testimonios, videos y audios', relleno: true, ops: VOL_OPS },
    { id: 'color', titulo: 'Color', relleno: false, ops: [['grises', 'Grises'], ['baja', 'Suave'], ['normal', 'Normal'], ['alta', 'Vivo']] },
    {
      id: 'anim', titulo: 'Animaciones', relleno: true, ops: [
        ['max', 'Máximas', 'Todo el movimiento del sitio.'],
        ['media', 'Medias', 'Sin movimientos que se repiten solos.'],
        ['pocas', 'Pocas', 'Solo cambios suaves y muy cortos.'],
        ['nada', 'Nada', 'Sin animaciones: todo aparece al instante.']]
    }
  ];
  var INTERRUPTORES = {
    audio: 'Leer en voz alta', contrasteAlto: 'Más contraste', contrasteOscuro: 'Modo oscuro',
    resaltado: 'Marcar el texto', enlaces: 'Resaltar enlaces', toque: 'Botones grandes',
    silencio: 'Silenciar sonidos', decorativas: 'Quitar adornos',
    lupa: 'Lupa de texto', pasos: 'Ir de obra en obra', botonGrande: 'Botón del menú grande',
    barrido: 'Usar con un solo botón', grosor: 'Letra más gruesa',
    quitarClima: 'Quitar lluvia y clima', quitarAnimales: 'Quitar animales', quitarVisitantes: 'Quitar visitantes de otra época',
    quitarLuces: 'Quitar haces, bruma y polvo', quitarBrillos: 'Quitar brillos de las fotos', quitarPlantas: 'Quitar plantas de afuera',
    verFps: 'Ver cuadros por segundo'
  };
  /* ajustes que solo existen dentro de la sala 3D */
  var SOLO_SALA = ['pasos', 'quitarClima', 'quitarAnimales', 'quitarVisitantes', 'quitarLuces', 'quitarBrillos', 'quitarPlantas', 'verFps'];
  var NOMBRES = {
    font: { opendyslexic: 'OpenDyslexic', sans: 'Sans-serif', serif: 'Serif clásica', 'default': 'Estándar' },
    cursor: { grande: 'Grande', extragrande: 'Extragrande', normal: 'Normal' },
    colorBlind: { protanopia: 'Protanopia', deuteranopia: 'Deuteranopia', tritanopia: 'Tritanopia', achromatopsia: 'Monocromía', none: 'Estándar' },
    guia: { regla: 'Regla', mascara: 'Máscara', no: 'Apagada' },
    tema: { no: 'Original', crema: 'Crema', amarillo: 'Amarillo suave', azul: 'Azul claro' },
    boton: { auto: 'Automática', izq: 'Izquierda', der: 'Derecha' },
    tinte: { ocre: 'Ocre', amarillo: 'Amarillo', verde: 'Verde', azul: 'Azul', rosa: 'Rosa' },
    calidad: { auto: 'Automática', alta: 'Alta', media: 'Media', baja: 'Baja' }
  };
  var PERFILES = {
    /* nombres amables: hablan de lo que la persona quiere hacer, no de un diagnóstico */
    motora: 'Moverme con menos esfuerzo', ceguera: 'Escuchar el museo', daltonismo: 'Ajustar los colores', dislexia: 'Leer con más comodidad',
    vision: 'Ver todo más grande', movimiento: 'Menos movimiento', concentracion: 'Enfocarme mejor', mayores: 'Todo más claro y sencillo',
    sordera: 'Leer en lugar de escuchar'
  };
  /* Descripción breve de cada opción: aparece al pasar el cursor, al llegar con el teclado o al tocarla */
  var AYUDA = {
    profile: {
      motora: 'Botones y flecha más grandes. En la sala 3D recorres obra por obra, sin caminar.',
      ceguera: 'Una voz te lee cada página. En la sala 3D, un recorrido narrado te acompaña.',
      daltonismo: 'Elige el filtro con el que distingues mejor los colores.',
      dislexia: 'Una letra pensada para leer con facilidad, más espacio entre letras y fondo crema.',
      vision: 'Letras muy grandes, más contraste y una flecha fácil de encontrar.',
      movimiento: 'Sin animaciones, colores tranquilos y una cámara suave en la sala 3D.',
      concentracion: 'Una guía para no perder el renglón, sin adornos ni sonidos y con muy poco movimiento.',
      mayores: 'Letras y botones más grandes, y enlaces fáciles de ver.',
      sordera: 'Sin sonido de fondo y con avisos que duran más en pantalla.'
    },
    toggle: {
      audio: 'Una voz lee el contenido. Puedes cambiar la velocidad y la voz.',
      resaltado: 'Marca títulos y párrafos para distinguirlos mejor.',
      enlaces: 'Subraya los enlaces y enmarca los botones para encontrarlos rápido.',
      toque: 'Agranda botones y enlaces para acertar más fácil.',
      silencio: 'Apaga todos los sonidos del sitio y de la sala 3D. Es el mismo botón de la bocina de la sala. La lectura en voz alta sigue.',
      decorativas: 'Oculta fondos y texturas que solo decoran.',
      lupa: 'Muestra en letra grande el texto que está bajo el cursor o el dedo.',
      pasos: 'Botones Anterior y Siguiente para recorrer la sala sin caminar.',
      botonGrande: 'Agranda el botón redondo que abre el menú.',
      barrido: 'El foco avanza solo. Pulsa Espacio o toca la pantalla para elegir.',
      grosor: 'Engrosa la letra del contenido sin agrandarla.',
      quitarClima: 'Sin lluvia, niebla ni relámpagos: el cielo queda despejado. Aligera la sala.',
      quitarAnimales: 'Sin golondrinas, gato, mariposas ni pájaros afuera.',
      quitarVisitantes: 'Sin las figuras de visitantes de otra época ni su sombra.',
      quitarLuces: 'Sin haces de luz de las lámparas, manchas de sol, bruma ni polvo flotando.',
      quitarBrillos: 'Sin brillo de barniz, movimiento dentro del marco, enfoque al acercarte ni neón.',
      quitarPlantas: 'Sin magueyes, nopales ni pirules afuera. Lo que más ayuda en equipos lentos.',
      verFps: 'Un recuadro pequeño dice qué tan fluida va la sala y en qué calidad.'
    },
    'contrast-option': {
      alto: 'Texto y bordes más marcados.',
      oscuro: 'Fondo oscuro con letras claras.'
    },
    expand: {
      tipografia: 'Abre las opciones para cambiar el tipo de letra.',
      cursor: 'Abre las opciones para agrandar la flecha del mouse.',
      guia: 'Abre las opciones de la guía que acompaña el renglón que lees.'
    },
    linea: {
      texto: 'Agranda las letras y el contenido de la página.',
      espacio: 'Separa las letras y las palabras.',
      renglon: 'Separa los renglones para no perderse al leer.',
      color: 'Quita o aviva los colores de toda la página.',
      anim: 'Decide cuánto movimiento quieres ver en el sitio.',
      ancho: 'Acorta los renglones: los renglones cortos se leen con menos esfuerzo.',
      camara: 'Qué tan rápido gira la vista en la sala 3D al mover el mouse o el dedo.',
      paso: 'Qué tan rápido avanzas al caminar en la sala 3D.',
      tiempo: 'Alarga los avisos que se quitan solos, el avance automático y el modo de un solo botón.',
      vozVel: 'Qué tan rápido habla la voz que lee.',
      vozVol: 'Qué tan fuerte habla la voz que lee.',
      volGeneral: 'Sube o baja todos los sonidos a la vez. No cambia la voz que lee las páginas.',
      volAmbiente: 'Pájaros, viento, lluvia, campanas y la vida de cada sección de la sala.',
      volMusica: 'Las radios y melodías de época que suenan en la sala.',
      volEfectos: 'Tus pasos, puertas, golpes y los objetos con los que juegas.',
      volAvisos: 'Las notas al acercarte a una obra, al abrir menús y al tocar botones.',
      volVoces: 'Los testimonios, registros sonoros y videos de las obras.'
    },
    tinte: {
      ocre: 'Color de la guía de lectura y del texto marcado: el del sitio.',
      amarillo: 'Guía de lectura y texto marcado en amarillo.',
      verde: 'Guía de lectura y texto marcado en verde.',
      azul: 'Guía de lectura y texto marcado en azul.',
      rosa: 'Guía de lectura y texto marcado en rosa.'
    },
    tema: {
      no: 'Los colores originales del sitio.',
      crema: 'Fondo crema con letra oscura: descansa la vista.',
      amarillo: 'Fondo amarillo suave: a muchas personas les facilita la lectura.',
      azul: 'Fondo azul claro con letra oscura.'
    },
    boton: {
      auto: 'El botón del menú queda donde lo pone cada página.',
      izq: 'Lleva el botón del menú a la esquina izquierda.',
      der: 'Lleva el botón del menú a la esquina derecha.'
    },
    pestana: {
      perfiles: 'Opciones listas para ti, tus ajustes activos y cómo llevarlos a otro dispositivo.',
      ver: 'Contraste, colores, fondos, lupa y cursor.',
      leer: 'Tamaño y tipo de letra, espacios, guía de lectura y lector en voz alta.',
      navegar: 'Enlaces, botones, saltos rápidos y lugar del botón de este menú.',
      movimiento: 'Animaciones, tiempo de los avisos y el botón para detener todo.',
      sonido: 'Silenciar todo y el volumen de cada tipo de sonido: ambiente, música, efectos, avisos y testimonios.'
    },
    accion: {
      deshacer: 'Regresa el último cambio que hiciste en este menú.',
      detener: 'Pausa animaciones, videos, voz y sonidos de una vez.',
      lectura: 'La página como texto limpio, en una sola columna.',
      copiar: 'Un enlace que abre el sitio con estos mismos ajustes.',
      aplicar: 'Aplica los ajustes del enlace o código que pegaste.',
      guardar: 'Guarda los ajustes que tienes ahora con un nombre, para volver a ellos con un toque.',
      salirBarrido: 'Apaga el modo de un solo botón.'
    },
    font: {
      'default': 'La letra original del sitio.',
      opendyslexic: 'Letra con la base más pesada, pensada para que leer sea más fácil.',
      sans: 'Letra sencilla, sin remates.',
      serif: 'Letra clásica con remates, como la de los libros.'
    },
    'color-blind': {
      none: 'Colores originales, sin filtro.',
      protanopia: 'Para ti si los rojos se parecen entre sí.',
      deuteranopia: 'Para ti si los verdes se parecen entre sí.',
      tritanopia: 'Para ti si azules y amarillos se parecen entre sí.',
      achromatopsia: 'Muestra todo en blanco, negro y grises.'
    },
    cursor: {
      normal: 'La flecha normal de tu equipo.',
      grande: 'Flecha más grande, fácil de encontrar.',
      extragrande: 'Flecha muy grande, la más fácil de ver.'
    },
    guia: {
      no: 'Sin guía de lectura.',
      regla: 'Una regla horizontal sigue al cursor o al dedo para no perder el renglón.',
      mascara: 'Oscurece toda la página menos el renglón que estás leyendo.'
    }
  };
  /* "Sonidos de la portada" (solo en index.html): clics del proyector, campanas y sonidos al explorar */
  AYUDA['sonido-portada'] = { si: 'Clics del proyector, campanas y sonidos al explorar la portada. Vienen encendidos; apágalos aquí si no los quieres. «Silenciar sonidos» también los apaga.' };
  var AYUDA_SUELTA = [
    ['.a11y-reset', 'Apaga todos los ajustes y deja el sitio como al principio.'],
    ['[data-quitar]', 'Quita solo este ajuste.'],
    ['.a11y-close', 'Cierra el menú. También puedes usar la tecla Esc.']
  ];
  /* Devuelve [elemento, texto] de la opción que contiene a "t" */
  function ayudaDe(t, todas) {
    if (!t || !t.closest || !t.closest('.a11y-panel')) return null;
    var el, k, i;
    if (!todas && t.closest('.a11y-fila, .a11y-tab')) return null;      // las filas ya llevan su descripción escrita; las pestañas no la necesitan
    for (i = 0; i < AYUDA_SUELTA.length; i++) if ((el = t.closest(AYUDA_SUELTA[i][0]))) return [el, AYUDA_SUELTA[i][1]];
    if ((el = t.closest('.a11y-linea__paso'))) {              // un punto de una línea: su propia descripción, o la de la línea
      var ln = linea(el.closest('.a11y-linea').getAttribute('data-linea')), v = el.getAttribute('data-valor');
      for (i = 0; ln && i < ln.ops.length; i++) if (String(ln.ops[i][0]) === v && ln.ops[i][2]) return [el, ln.ops[i][2]];
      return ln ? [el.closest('.a11y-linea'), AYUDA.linea[ln.id]] : null;
    }
    for (k in AYUDA) {
      if ((el = t.closest('[data-' + k + ']'))) { var txt = AYUDA[k][el.getAttribute('data-' + k)]; if (txt) return [el, txt]; }
    }
    return null;
  }

  function linea(id) { for (var i = 0; i < LINEAS.length; i++) if (LINEAS[i].id === id) return LINEAS[i]; return null; }
  var CLAVE_VOZ = 'focine-lector';
  function vozPrefs() { var p = { rate: 1, vol: 1 }; try { var g = JSON.parse(localStorage.getItem(CLAVE_VOZ)); if (g) { p.rate = +g.rate || 1; p.vol = (g.vol == null || isNaN(+g.vol)) ? 1 : +g.vol; } } catch (e) { } return p; }
  function vozPoner(campo, v) {
    var g = {}; try { g = JSON.parse(localStorage.getItem(CLAVE_VOZ)) || {}; } catch (e) { g = {}; }
    g[campo] = v; if (g.rate == null) g.rate = 1;
    try { localStorage.setItem(CLAVE_VOZ, JSON.stringify(g)); } catch (e) { }
    avisar('focine-lector-prefs', { rate: +g.rate || 1, vol: g.vol == null ? 1 : +g.vol });
  }
  function valorLinea(id) {
    var l = linea(id);
    if (l && l.voz) {                          // el valor guardado se acerca a la opción más parecida
      var v = vozPrefs()[l.voz], mejor = l.ops[0][0];
      l.ops.forEach(function (o) { if (Math.abs(o[0] - v) < Math.abs(mejor - v)) mejor = o[0]; });
      return mejor;
    }
    return id === 'anim' ? nivel : estado[id];
  }
  function indiceLinea(l) { var v = valorLinea(l.id); for (var i = 0; i < l.ops.length; i++) if (l.ops[i][0] === v) return i; return 0; }
  function inicialLinea(id) { var l = linea(id); return (l && l.voz) ? 1 : id === 'anim' ? ANIM_INICIAL : BASE[id]; }

  /* ---------- 3. ESTILOS ---------- */
  function estilos() {
    if ($('focine-a11y-css')) return;
    var A = 'html.a11y-anim-', todo = ' *, ', ant = ' *::before, ', des = ' *::after';
    var SITIO = ':is(main, .site-footer, .modal-box, .mm-overlay)';
    var css = [
      /* ===== COLORES DEL SITIO: la misma paleta para todo el menú =====
         Cada color toma primero el de la página (--accent-0, --bg-0… en inicio y páginas;
         --mm-ocre, --mm-carbon… en la sala 3D) y, si no existe, el de tu paleta.
         --fa-acento-fuerte es el acento un poco más hondo, para que el texto encima de él se lea bien. */
      'html { --fa-acento: var(--accent-0, var(--mm-ocre, #a9762f)); --fa-acento-2: var(--accent-1, var(--mm-tezontle, #c9932f));',
      '  --fa-fondo: var(--bg-0, var(--mm-carbon, #ece0c4)); --fa-fondo-2: var(--bg-1, var(--mm-obsidiana, #f4ead0)); --fa-fondo-panel: var(--bg-0, var(--mm-obsidiana, #f4ead0));',
      '  --fa-tinta: var(--ink-0, var(--mm-hueso, #2c2013)); --fa-tinta-2: var(--ink-1, var(--mm-texto-2, #4a3823)); --fa-suave: var(--ink-2, var(--mm-niebla, #6b5539));',
      '  --fa-linea: var(--card-border, var(--mm-linea-fuerte, rgba(74,56,35,.34)));',
      '  --fa-sobre: var(--mm-sobre-acento, #f4ead0); --fa-acento-fuerte: color-mix(in srgb, var(--fa-acento) 70%, var(--fa-tinta));',
      '  --fa-oscuro: #2c2013; --fa-claro: #f4ead0; --fa-sombra: rgba(74,50,20,.28); --fa-sombra-fuerte: rgba(44,32,19,.5); }',
      'html[data-mode="digital"] { --fa-acento: var(--accent-0, var(--mm-ocre, #38e6d4)); --fa-acento-2: var(--accent-1, var(--mm-tezontle, #d9b24c));',
      '  --fa-fondo: var(--bg-0, var(--mm-carbon, #0d1526)); --fa-fondo-2: var(--bg-1, var(--mm-obsidiana, #0a1120)); --fa-fondo-panel: var(--bg-0, var(--mm-obsidiana, #0a1120));',
      '  --fa-tinta: var(--ink-0, var(--mm-hueso, #e9f1f8)); --fa-tinta-2: var(--ink-1, var(--mm-texto-2, #b6c6d8)); --fa-suave: var(--ink-2, var(--mm-niebla, #7e93aa));',
      '  --fa-linea: var(--card-border, var(--mm-linea-fuerte, rgba(56,230,212,.32)));',
      '  --fa-sobre: var(--mm-sobre-acento, #06121a); --fa-acento-fuerte: var(--fa-acento);',
      '  --fa-oscuro: #0a1120; --fa-claro: #e9f1f8; --fa-sombra: rgba(0,0,0,.55); --fa-sombra-fuerte: rgba(0,0,0,.7); }',
      'html.a11y-dark { --fa-fondo: var(--bg-0, var(--mm-carbon, #121417)); --fa-fondo-2: var(--bg-1, var(--mm-obsidiana, #0d0f12)); --fa-fondo-panel: var(--bg-0, var(--mm-obsidiana, #0d0f12));',
      '  --fa-tinta: var(--ink-0, var(--mm-hueso, #f4f2ee)); --fa-tinta-2: var(--ink-1, var(--mm-texto-2, #d4d0c8)); --fa-suave: var(--ink-2, var(--mm-niebla, #a6a196));',
      '  --fa-linea: var(--card-border, var(--mm-linea-fuerte, rgba(255,255,255,.28)));',
      '  --fa-sobre: #0d0f12; --fa-acento-fuerte: color-mix(in srgb, var(--fa-acento) 80%, var(--fa-tinta));',
      '  --fa-oscuro: #08090b; --fa-claro: #f4f2ee; --fa-sombra: rgba(0,0,0,.6); --fa-sombra-fuerte: rgba(0,0,0,.75); }',

      /* ===== Animaciones por nivel ===== */
      A + 'media' + todo + A + 'media' + ant + A + 'media' + des + ' { animation-iteration-count: 1 !important; }',
      A + 'media #meshCanvas, ' + A + 'pocas #meshCanvas, ' + A + 'nada #meshCanvas { display: none !important; }',
      A + 'media .scroll-cue .stick::after, ' + A + 'media .vr-play::after { animation: none !important; }',
      A + 'media .vr .vr-capa .vr-foto, ' + A + 'media .vr .vr-capa--video img { animation: none !important; }',
      A + 'pocas' + todo + A + 'pocas' + ant + A + 'pocas' + des +
        ' { animation-duration: 0.18s !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;' +
        ' transition-duration: 0.16s !important; transition-delay: 0s !important; scroll-behavior: auto !important; }',
      A + 'pocas .vr .vr-capa .vr-foto, ' + A + 'pocas .vr-play::after, ' + A + 'pocas .scroll-cue .stick::after { animation: none !important; }',
      A + 'pocas .vr-capa, ' + A + 'pocas .vr-capa.vr-de-der, ' + A + 'pocas .vr-capa.vr-de-izq, ' + A + 'pocas .vr-capa.vr-sale-izq, ' + A + 'pocas .vr-capa.vr-sale-der { transform: none !important; clip-path: none !important; }',
      A + 'pocas .vr-capa.vr-capitulo:not(.is-activa) { opacity: 0 !important; }',
      A + 'pocas .vr-avance .es-actual b, ' + A + 'nada .vr-avance .es-actual b { animation: none !important; transform: none !important; }',
      A + 'pocas .cta-btn::before, ' + A + 'nada .cta-btn::before { display: none !important; }',
      A + 'pocas .pulso-card:hover, ' + A + 'pocas .sala-card:hover, ' + A + 'pocas .cta-btn:hover, ' +
        A + 'nada .pulso-card:hover, ' + A + 'nada .sala-card:hover, ' + A + 'nada .cta-btn:hover { transform: none !important; }',
      A + 'nada' + todo + A + 'nada' + ant + A + 'nada' + des +
        ' { animation: none !important; transition: none !important; scroll-behavior: auto !important; }',
      A + 'nada [data-reveal], ' + A + 'pocas [data-reveal] { opacity: 1 !important; transform: none !important; }',
      A + 'nada .vr-capa:not(.is-activa) { opacity: 0 !important; }',
      A + 'nada .vr-capa.is-activa { opacity: 1 !important; transform: none !important; clip-path: none !important; }',

      /* ===== Tamaño del texto (el nivel 1 ya lo da "a11y-zoom" en las hojas de estilo) ===== */
      'html.a11y-texto-2 main, html.a11y-texto-2 .site-footer { zoom: 1.3; }',
      'html.a11y-texto-2 .site-header { zoom: 1.12; } html.a11y-texto-2 .modal-box { zoom: 1.2; }',
      'html.a11y-texto-3 main, html.a11y-texto-3 .site-footer { zoom: 1.45; }',
      'html.a11y-texto-3 .site-header { zoom: 1.16; } html.a11y-texto-3 .modal-box { zoom: 1.28; }',
      '@media (max-width: 640px) {',
      '  html.a11y-texto-2 main, html.a11y-texto-2 .site-footer { zoom: 1.2; } html.a11y-texto-2 .site-header { zoom: 1; } html.a11y-texto-2 .modal-box { zoom: 1.12; }',
      '  html.a11y-texto-3 main, html.a11y-texto-3 .site-footer { zoom: 1.3; } html.a11y-texto-3 .site-header { zoom: 1; } html.a11y-texto-3 .modal-box { zoom: 1.16; }',
      '}',

      /* ===== Espacio entre letras (nivel 2) y entre renglones ===== */
      'html.a11y-espaciado-2 ' + SITIO + ' :is(p, li, dd, dt, blockquote, label, small, a, span, strong, h1, h2, h3, h4) { letter-spacing: 0.075em !important; word-spacing: 0.3em !important; }',
      'html.a11y-font-opendyslexic.a11y-espaciado-2 body ' + SITIO + ' *:not(svg):not(svg *) { letter-spacing: 0.02em !important; word-spacing: 0.12em !important; }',
      'html.a11y-renglon-1 ' + SITIO + ' :is(p, li, dd, blockquote, .mm-desc) { line-height: 1.9 !important; }',
      'html.a11y-renglon-2 ' + SITIO + ' :is(p, li, dd, blockquote, .mm-desc) { line-height: 2.35 !important; }',
      'html.a11y-renglon-2 ' + SITIO + ' :is(h1, h2, h3, h4) { line-height: 1.45 !important; }',
      'html.a11y-renglon-1 ' + SITIO + ' :is(p, li), html.a11y-renglon-2 ' + SITIO + ' :is(p, li) { margin-bottom: 0.5em; }',

      /* ===== Resaltar enlaces y botones ===== */
      'html.a11y-enlaces a:not(.a11y-panel a):not(.brand) { text-decoration: underline !important; text-decoration-thickness: 2px !important; text-underline-offset: 3px !important; }',
      'html.a11y-enlaces :is(button, [role="button"], summary, select, input, textarea, .cta-btn, .ghost-btn, .btn-sala):not(.a11y-panel *):not(.a11y-launcher) { outline: 2px solid currentColor !important; outline-offset: 2px !important; }',
      'html.a11y-enlaces :focus-visible { outline: 4px solid var(--fa-acento) !important; outline-offset: 3px !important; box-shadow: 0 0 0 8px var(--fa-fondo-2), 0 0 0 10px var(--fa-tinta) !important; }',

      /* en teléfono, el nombre del sitio con OpenDyslexic no debe montarse sobre el interruptor de modo */
      '@media (max-width: 520px) { html.a11y-font-opendyslexic .site-header .brand-text .titulo { font-size: 12.5px; } html.a11y-font-opendyslexic .site-header .brand-text .fundacion { font-size: 9.5px; } }',

      /* ===== Botones grandes ===== */
      'html.a11y-toque :is(button, [role="button"], summary, select, .cta-btn, .ghost-btn, .btn-sala, .filter-btn, .view-btn, .main-nav a, .footer-col a, .legal-indice a):not(.a11y-linea__paso):not(.a11y-activos button):not(.mode-switch) { min-height: 48px; min-width: 48px; }',
      'html.a11y-toque :is(.main-nav a, .footer-col a, .legal-indice a) { display: inline-flex; align-items: center; padding-block: 8px; }',
      'html.a11y-toque ' + SITIO + ' :is(p, li) a { padding: 0.3em 0.1em; }',
      'html.a11y-toque input[type="checkbox"], html.a11y-toque input[type="radio"] { width: 26px; height: 26px; }',
      'html.a11y-toque .a11y-linea__paso i { width: 26px; height: 26px; } html.a11y-toque .a11y-linea__paso { width: 26px; }',
      'html.a11y-toque .a11y-linea__pista::before, html.a11y-toque .a11y-linea__relleno { top: 12px; left: 13px; right: 13px; }',
      'html.a11y-toque .a11y-linea__relleno { right: auto; width: calc((100% - 26px) * var(--an-p, 0)); }',

      /* ===== Quitar adornos (fondos, texturas y dibujos que no informan) ===== */
      'html.a11y-sin-adornos #meshCanvas, html.a11y-sin-adornos .hero-panel-texture, html.a11y-sin-adornos .scroll-cue, html.a11y-sin-adornos .vr-fondo, html.a11y-sin-adornos [data-adorno], html.a11y-sin-adornos img[role="presentation"] { display: none !important; }',
      'html.a11y-sin-adornos body::before, html.a11y-sin-adornos body::after, html.a11y-sin-adornos .fundacion-emblema::before { display: none !important; }',
      'html.a11y-sin-adornos .cta-btn::before { display: none !important; }',

      /* ===== Largo de los renglones ===== */
      'html.a11y-ancho-1 ' + SITIO + ' :is(p, li, dd, blockquote, .lede, .mm-desc) { max-width: 62ch !important; }',
      'html.a11y-ancho-2 ' + SITIO + ' :is(p, li, dd, blockquote, .lede, .mm-desc) { max-width: 44ch !important; }',

      /* ===== Fondos para leer (colores propios a propósito: son para cambiar el fondo) ===== */
      'html.a11y-tema-crema, html[data-mode].a11y-tema-crema { --bg-0: #fbf3dc; --bg-1: #fff8e6; --bg-2: #f1e5c2; --ink-0: #1e1a12; --ink-1: #3b3324; --ink-2: #5b5037; --accent-0: #8a5a17; --accent-1: #a9762f;',
      '  --line: rgba(30,26,18,.25); --card-bg: rgba(255,255,255,.62); --card-border: rgba(30,26,18,.32); --header-bg: rgba(251,243,220,.95); --shadow-color: rgba(60,45,15,.22); --grain-opacity: 0;',
      '  --mm-obsidiana: #fff8e6; --mm-carbon: #fbf3dc; --mm-hueso: #1e1a12; --mm-texto-2: #3b3324; --mm-niebla: #5b5037; --mm-linea: rgba(30,26,18,.25); --mm-linea-fuerte: rgba(30,26,18,.36);',
      '  --mm-ocre: #8a5a17; --mm-tezontle: #a9762f; --mm-sobre-acento: #fff8e6; --mm-panel: rgba(255,248,230,.9); --mm-panel-fuerte: rgba(255,248,230,.97); }',
      'html.a11y-tema-amarillo, html[data-mode].a11y-tema-amarillo { --bg-0: #fdf6b8; --bg-1: #fffbd6; --bg-2: #f3e98f; --ink-0: #1c1a08; --ink-1: #38340f; --ink-2: #57521f; --accent-0: #7a5600; --accent-1: #9a6f00;',
      '  --line: rgba(28,26,8,.26); --card-bg: rgba(255,255,255,.6); --card-border: rgba(28,26,8,.34); --header-bg: rgba(253,246,184,.95); --shadow-color: rgba(60,55,10,.22); --grain-opacity: 0;',
      '  --mm-obsidiana: #fffbd6; --mm-carbon: #fdf6b8; --mm-hueso: #1c1a08; --mm-texto-2: #38340f; --mm-niebla: #57521f; --mm-linea: rgba(28,26,8,.26); --mm-linea-fuerte: rgba(28,26,8,.38);',
      '  --mm-ocre: #7a5600; --mm-tezontle: #9a6f00; --mm-sobre-acento: #fffbd6; --mm-panel: rgba(255,251,214,.9); --mm-panel-fuerte: rgba(255,251,214,.97); }',
      'html.a11y-tema-azul, html[data-mode].a11y-tema-azul { --bg-0: #dcebf7; --bg-1: #eaf4fb; --bg-2: #c5dcee; --ink-0: #0f1e2c; --ink-1: #24394d; --ink-2: #41586e; --accent-0: #1b527e; --accent-1: #2a6ea3;',
      '  --line: rgba(15,30,44,.24); --card-bg: rgba(255,255,255,.62); --card-border: rgba(15,30,44,.32); --header-bg: rgba(220,235,247,.95); --shadow-color: rgba(15,40,70,.22); --grain-opacity: 0;',
      '  --mm-obsidiana: #eaf4fb; --mm-carbon: #dcebf7; --mm-hueso: #0f1e2c; --mm-texto-2: #24394d; --mm-niebla: #41586e; --mm-linea: rgba(15,30,44,.24); --mm-linea-fuerte: rgba(15,30,44,.36);',
      '  --mm-ocre: #1b527e; --mm-tezontle: #2a6ea3; --mm-sobre-acento: #eaf4fb; --mm-panel: rgba(234,244,251,.9); --mm-panel-fuerte: rgba(234,244,251,.97); }',
      /* crema en modo digital: el mismo descanso para la vista, pero sobre fondo oscuro */
      'html[data-mode="digital"].a11y-tema-crema { --bg-0: #15110b; --bg-1: #1c160e; --bg-2: #261e13; --ink-0: #f6ecd6; --ink-1: #dccdab; --ink-2: #b3a27e; --accent-0: #f0c36a; --accent-1: #38e6d4;',
      '  --line: rgba(246,236,214,.18); --card-bg: rgba(246,236,214,.05); --card-border: rgba(240,195,106,.3); --header-bg: #15110b; --shadow-color: rgba(0,0,0,.55); --grain-opacity: 0;',
      '  --mm-obsidiana: #1c160e; --mm-carbon: #15110b; --mm-hueso: #f6ecd6; --mm-texto-2: #dccdab; --mm-niebla: #b3a27e; --mm-linea: rgba(246,236,214,.18); --mm-linea-fuerte: rgba(240,195,106,.34);',
      '  --mm-ocre: #f0c36a; --mm-tezontle: #38e6d4; --mm-sobre-acento: #15110b; --mm-panel: color-mix(in srgb, #15110b 88%, transparent); --mm-panel-fuerte: color-mix(in srgb, #1c160e 97%, transparent); --mm-sutil: rgba(246,236,214,.05); --mm-sombra: rgba(0,0,0,.55); }',
      /* amarillo en modo digital: el mismo descanso para la vista, pero sobre fondo oscuro */
      'html[data-mode="digital"].a11y-tema-amarillo { --bg-0: #12110a; --bg-1: #19170d; --bg-2: #232011; --ink-0: #fbf3b0; --ink-1: #e6dc93; --ink-2: #bdb36e; --accent-0: #ffe14d; --accent-1: #38e6d4;',
      '  --line: rgba(251,243,176,.18); --card-bg: rgba(251,243,176,.05); --card-border: rgba(255,225,77,.3); --header-bg: #12110a; --shadow-color: rgba(0,0,0,.55); --grain-opacity: 0;',
      '  --mm-obsidiana: #19170d; --mm-carbon: #12110a; --mm-hueso: #fbf3b0; --mm-texto-2: #e6dc93; --mm-niebla: #bdb36e; --mm-linea: rgba(251,243,176,.18); --mm-linea-fuerte: rgba(255,225,77,.34);',
      '  --mm-ocre: #ffe14d; --mm-tezontle: #38e6d4; --mm-sobre-acento: #12110a; --mm-panel: color-mix(in srgb, #12110a 88%, transparent); --mm-panel-fuerte: color-mix(in srgb, #19170d 97%, transparent); --mm-sutil: rgba(251,243,176,.05); --mm-sombra: rgba(0,0,0,.55); }',
      /* azul en modo digital: el mismo descanso para la vista, pero sobre fondo oscuro */
      'html[data-mode="digital"].a11y-tema-azul { --bg-0: #06111f; --bg-1: #0a1a2e; --bg-2: #10243d; --ink-0: #dcecff; --ink-1: #b4cde8; --ink-2: #8aa7c7; --accent-0: #5cc8ff; --accent-1: #38e6d4;',
      '  --line: rgba(220,236,255,.18); --card-bg: rgba(220,236,255,.05); --card-border: rgba(92,200,255,.3); --header-bg: #06111f; --shadow-color: rgba(0,0,0,.55); --grain-opacity: 0;',
      '  --mm-obsidiana: #0a1a2e; --mm-carbon: #06111f; --mm-hueso: #dcecff; --mm-texto-2: #b4cde8; --mm-niebla: #8aa7c7; --mm-linea: rgba(220,236,255,.18); --mm-linea-fuerte: rgba(92,200,255,.34);',
      '  --mm-ocre: #5cc8ff; --mm-tezontle: #38e6d4; --mm-sobre-acento: #06111f; --mm-panel: color-mix(in srgb, #06111f 88%, transparent); --mm-panel-fuerte: color-mix(in srgb, #0a1a2e 97%, transparent); --mm-sutil: rgba(220,236,255,.05); --mm-sombra: rgba(0,0,0,.55); }',
      /* modo digital: los controles del menú brillan con tu acento, y la línea de Color va de gris (niebla) a vivo (dorado) */
      'html[data-mode="digital"] .a11y-linea__paso[aria-checked="true"] i { box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 22%, transparent), 0 0 14px color-mix(in srgb, var(--an) 70%, transparent); }',
      'html[data-mode="digital"] .a11y-linea__relleno { box-shadow: 0 0 8px color-mix(in srgb, var(--an) 60%, transparent); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__pista::before { height: 4px; background: linear-gradient(90deg, var(--fa-suave), color-mix(in srgb, var(--an) 45%, var(--fa-suave)) 33%, var(--an) 67%, color-mix(in srgb, var(--an) 30%, var(--fa-acento-2))); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(1) i { border-color: var(--fa-suave); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(2) i { border-color: color-mix(in srgb, var(--an) 45%, var(--fa-suave)); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(4) i { border-color: color-mix(in srgb, var(--an) 30%, var(--fa-acento-2)); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(1)[aria-checked="true"] i { background: var(--fa-suave); border-color: var(--fa-suave); box-shadow: 0 0 0 4px color-mix(in srgb, var(--fa-suave) 25%, transparent); }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(2)[aria-checked="true"] i { background: color-mix(in srgb, var(--an) 45%, var(--fa-suave)); border-color: transparent; }',
      'html[data-mode="digital"] .a11y-linea[data-linea="color"] .a11y-linea__paso:nth-of-type(4)[aria-checked="true"] i { background: color-mix(in srgb, var(--an) 30%, var(--fa-acento-2)); border-color: transparent; box-shadow: 0 0 0 4px color-mix(in srgb, var(--fa-acento-2) 22%, transparent), 0 0 16px color-mix(in srgb, var(--an) 30%, var(--fa-acento-2)); }',
      'html[class*="a11y-tema-"] body { background: var(--bg-0) !important; color: var(--ink-0); }',
      'html[class*="a11y-tema-"] body::before, html[class*="a11y-tema-"] #meshCanvas { display: none !important; }',
      'html[class*="a11y-tema-"] :is(.cta-btn, .btn-sala, .filter-btn.active, .view-btn.active, .timeline-btn.active) { color: var(--fa-sobre) !important; }',

      /* ===== Botón flotante: esquina y tamaño ===== */
      'html.a11y-boton-izq .a11y-launcher, html.a11y-boton-izq .a11y-panel { left: 22px !important; right: auto !important; }',
      'html.a11y-boton-der .a11y-launcher, html.a11y-boton-der .a11y-panel { right: 22px !important; left: auto !important; }',
      'html.a11y-boton-izq .a11y-panel { transform-origin: bottom left; } html.a11y-boton-der .a11y-panel { transform-origin: bottom right; }',
      '@media (max-width: 640px) { html.a11y-boton-izq .a11y-launcher, html.a11y-boton-izq .a11y-panel { left: 12px !important; } html.a11y-boton-der .a11y-launcher, html.a11y-boton-der .a11y-panel { right: 12px !important; } }',
      'html.a11y-boton-grande .a11y-launcher { zoom: 1.3; } html.a11y-boton-grande .a11y-panel { bottom: 114px !important; max-height: min(640px, calc(100vh - 150px)); }',

      /* ===== Pestañas, pie del menú y piezas nuevas ===== */
      '.a11y-panel .a11y-body { flex: 1 1 auto; min-height: 0; }',
      '.a11y-tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 2px; padding: 6px 8px 0; flex-shrink: 0; border-bottom: 1px solid var(--an-linea); }',
      '.a11y-tab { display: flex; flex-direction: column; align-items: center; gap: 3px; min-width: 0; padding: 7px 2px 8px; border: none; border-bottom: 3px solid transparent; background: none;',
      '  color: var(--an-suave); font: inherit; font-size: 10.5px; line-height: 1.2; letter-spacing: 0 !important; word-spacing: 0 !important; cursor: pointer; border-radius: 8px 8px 0 0; }',
      '.a11y-tab span { letter-spacing: 0 !important; word-spacing: 0 !important; white-space: nowrap; }',
      '.a11y-tab__ico { width: 20px; height: 20px; display: block; } .a11y-tab__ico svg { width: 100%; height: 100%; display: block; }',
      '.a11y-tabs[data-n="6"] .a11y-tab { font-size: 10.5px; }',
      '@media (max-width: 520px) { .a11y-v2 .a11y-tabs[data-n="6"] .a11y-tab { flex-direction: column; gap: 2px; font-size: 9.5px; } .a11y-v2 .a11y-tabs[data-n="6"] .a11y-tab__ico { width: 17px; height: 17px; } }',
      '.a11y-fluidez-estado { font-size: 12.5px !important; color: var(--an-tinta, inherit) !important; padding: 8px 10px; border-radius: 10px; background: color-mix(in srgb, var(--an, #c9932f) 10%, transparent) !important; min-height: 0; }',
      '.a11y-fluidez-estado b { color: var(--an, inherit); }',
      '.a11y-tab:hover { color: var(--an-tinta); background: color-mix(in srgb, var(--an) 8%, transparent); }',
      '.a11y-tab[aria-selected="true"] { color: var(--an); font-weight: 700; border-bottom-color: var(--an); }',
      '.a11y-tab:focus-visible { outline: 3px solid var(--an); outline-offset: -3px; }',
      'html.a11y-font-opendyslexic .a11y-tab { font-size: 8.5px; }',
      /* separación pareja entre las piezas de cada pestaña (cada rótulo queda pegado a lo suyo, sin encimarse) */
      '.a11y-seccion { display: flex; flex-direction: column; gap: 16px; }',
      '.a11y-seccion > * { margin-top: 0 !important; margin-bottom: 0 !important; }',
      '.a11y-seccion > .a11y-section-label { margin-bottom: -8px !important; line-height: 1.35; }',
      '.a11y-seccion .a11y-subpanel { display: block; }',
      '.a11y-seccion .a11y-subpanel { display: block; } .a11y-seccion > .a11y-lineas { margin-top: 16px; } .a11y-seccion > .a11y-lineas:first-child { margin-top: 0; } .a11y-seccion .a11y-activos { margin: 10px 0 0; } .a11y-seccion .a11y-profiles { margin-bottom: 0; }',
      '.a11y-pie { flex-shrink: 0; padding: 10px 16px 12px; border-top: 1px solid var(--an-linea); }',
      '.a11y-pie__fila { display: flex; gap: 8px; }',
      '.a11y-pie .a11y-reset, .a11y-pie .a11y-deshacer { margin: 0 !important; padding: 9px 10px !important; border-radius: 10px; border: 1px solid var(--an-linea); background: transparent; color: var(--an-tinta); font: inherit; font-size: 12.5px !important; line-height: 1.25; cursor: pointer; }',
      '.a11y-pie .a11y-reset { flex: 1 1 auto; width: auto !important; } .a11y-pie .a11y-deshacer { flex: 0 0 auto; display: inline-flex; align-items: center; gap: 6px; }',
      '.a11y-pie .a11y-deshacer svg { width: 15px; height: 15px; }',
      '.a11y-pie .a11y-deshacer:disabled { opacity: .42; cursor: default; }',
      '.a11y-pie .a11y-reset:hover, .a11y-pie .a11y-deshacer:not(:disabled):hover { border-color: var(--an); color: var(--an); }',
      '.a11y-pie__notas { display: flex; flex-wrap: wrap; justify-content: center; gap: 2px 14px; margin-top: 8px; }',
      '.a11y-pie .a11y-atajo { margin: 0; }',
      '.a11y-muestra { padding: 12px 14px; border-radius: 12px; border: 1px dashed var(--an); background: var(--fa-fondo-2); color: var(--an-tinta); overflow: hidden; }',
      '.a11y-muestra small { display: block; margin-bottom: 6px; font: 500 11.5px/1.2 Inter, system-ui, sans-serif; letter-spacing: 0; color: var(--an-suave); }',
      '.a11y-muestra p { margin: 0; background: none !important; }',
      '.a11y-boton-accion { display: flex; align-items: center; justify-content: center; gap: 9px; width: 100%; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--an); background: color-mix(in srgb, var(--an) 12%, transparent);',
      '  color: var(--an-tinta); font: inherit; font-size: 13px; font-weight: 600; line-height: 1.3; cursor: pointer; text-align: left; }',
      '.a11y-boton-accion svg { width: 20px; height: 20px; flex-shrink: 0; color: var(--an); }',
      '.a11y-boton-accion:hover { background: color-mix(in srgb, var(--an) 22%, transparent); }',
      '.a11y-saltos { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; }',
      '.a11y-saltos li { margin: 0; padding: 0; background: none !important; }',
      '.a11y-saltos button { width: 100%; padding: 9px 12px; border-radius: 9px; border: 1px solid var(--an-linea); background: transparent; color: var(--an-tinta); font: inherit; font-size: 12.5px; line-height: 1.3; text-align: left; cursor: pointer; }',
      '.a11y-saltos button.es-titulo { padding-left: 24px; color: var(--an-suave); } .a11y-saltos button:hover { border-color: var(--an); color: var(--an); }',
      '.a11y-llevar { display: flex; gap: 8px; } .a11y-llevar input { flex: 1 1 auto; min-width: 0; padding: 9px 10px; border-radius: 9px; border: 1px solid var(--an-linea); background: var(--an-fondo); color: var(--an-tinta); font: inherit; font-size: 12.5px; }',
      '.a11y-llevar button { flex: 0 0 auto; padding: 9px 12px; border-radius: 9px; border: 1px solid var(--an); background: transparent; color: var(--an); font: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }',
      '.a11y-nota { margin: 0; font-size: 11.5px; line-height: 1.45 !important; color: var(--an-suave); min-height: 1.45em; background: none !important; }',

      /* ===== Diseño del menú: cédula de museo. Filas con nombre, explicación e interruptor ===== */
      '.a11y-panel.a11y-v2 { width: min(396px, calc(100vw - 24px)); max-height: min(720px, calc(100vh - 118px)); max-height: min(720px, calc(100dvh - 118px)); border-radius: 18px; overflow: hidden; }',
      '.a11y-panel.a11y-v2::after { content: ""; position: absolute; inset: 5px; border: 1px solid color-mix(in srgb, var(--an) 30%, transparent); border-radius: 14px; pointer-events: none; z-index: 3; }',
      '.a11y-v2 .a11y-header { padding: 18px 20px 14px; align-items: flex-start; gap: 12px; border-bottom: 0; }',
      '.a11y-v2 .a11y-header h2 { margin: 0; font-size: 19px; line-height: 1.2; }',
      '.a11y-titulo { min-width: 0; } .a11y-sub { margin: 4px 0 0; font-size: 12px; line-height: 1.4 !important; color: var(--an-suave); background: none !important; letter-spacing: 0 !important; }',
      '.a11y-v2 .a11y-close { flex-shrink: 0; width: 34px; height: 34px; }',
      '.a11y-v2 .a11y-tabs { padding: 0 12px; gap: 0; border-bottom: 1px solid var(--an-linea); }',
      '.a11y-v2 .a11y-tab { padding: 8px 2px 9px; font-size: 11px; border-radius: 10px 10px 0 0; }',
      '.a11y-v2 .a11y-tab__ico { width: 22px; height: 22px; }',
      '.a11y-v2 .a11y-tab[aria-selected="true"] { background: color-mix(in srgb, var(--an) 10%, transparent); }',
      /* 7 pestañas (con Sonido): cada columna mide lo que su palabra y el espacio sobrante se reparte entre ellas,
         así "Navegar" y "Movimiento" nunca se juntan */
      '.a11y-v2 .a11y-tabs[data-n="7"] { grid-template-columns: repeat(7, auto) !important; justify-content: space-between; column-gap: 2px; padding-inline: 8px; }',
      '.a11y-v2 .a11y-tabs[data-n="7"] .a11y-tab { padding-inline: 5px; font-size: 10.5px; }',
      '@media (max-width: 420px) { .a11y-v2 .a11y-tabs[data-n="7"] { padding-inline: 4px; column-gap: 0; } .a11y-v2 .a11y-tabs[data-n="7"] .a11y-tab { padding-inline: 3px; font-size: 9.5px; } .a11y-v2 .a11y-tabs[data-n="7"] .a11y-tab__ico { width: 18px; height: 18px; } }',
      '.a11y-v2 .a11y-body { padding: 16px 16px 18px; }',
      '.a11y-v2 .a11y-seccion > .a11y-section-label { font-size: 12.5px; font-weight: 600; color: var(--an-tinta); padding: 4px 4px 0; }',
      '.a11y-grupo { display: block !important; border: 1px solid var(--an-linea); border-radius: 14px; overflow: hidden; background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)); }',
      '.a11y-panel .a11y-fila { position: relative; display: grid !important; grid-template-columns: 36px minmax(0, 1fr) auto; align-items: center; column-gap: 12px; width: 100%; min-height: 0; box-sizing: border-box;',
      '  padding: 11px 14px !important; margin: 0 !important; border: 0 !important; border-bottom: 1px solid var(--an-linea) !important; border-radius: 0 !important; background: transparent !important; box-shadow: none !important; transform: none !important;',
      '  color: var(--an-tinta) !important; font: inherit; text-align: left !important; cursor: pointer; transition: background 0.15s ease; }',
      '.a11y-grupo > .a11y-fila:last-child { border-bottom: 0 !important; }',
      '.a11y-panel .a11y-fila:hover { background: color-mix(in srgb, var(--an) 7%, transparent) !important; }',
      '.a11y-panel .a11y-fila:focus-visible { outline: 3px solid var(--an); outline-offset: -3px; }',
      '.a11y-panel .a11y-fila .a11y-fila__ico { width: 36px !important; height: 36px !important; border-radius: 11px; display: flex; align-items: center; justify-content: center; background: color-mix(in srgb, var(--an) 13%, transparent); color: var(--an) !important; font-size: 13px; font-weight: 700; transition: background 0.15s ease, color 0.15s ease; }',
      '.a11y-panel .a11y-fila .a11y-fila__ico svg { width: 20px !important; height: 20px !important; }',
      '.a11y-fila__txt { display: flex; flex-direction: column; gap: 2px; min-width: 0; }',
      '.a11y-panel .a11y-fila .card-label, .a11y-panel .a11y-fila .profile-label { font-size: 13.5px !important; font-weight: 600; line-height: 1.3; color: inherit; }',
      '.a11y-fila__desc { font-size: 11.5px; font-weight: 400; line-height: 1.38; color: var(--an-suave); }',
      '.a11y-fila__fin { position: relative; width: 40px; height: 24px; border-radius: 999px; background: color-mix(in srgb, var(--an-tinta) 24%, transparent); transition: background 0.18s ease; }',
      '.a11y-fila__fin::after { content: ""; position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 50%; background: var(--fa-claro); box-shadow: 0 1px 3px var(--fa-sombra-fuerte); transition: transform 0.18s ease; }',
      '.a11y-panel .a11y-fila[aria-pressed="true"] { background: color-mix(in srgb, var(--an) 10%, transparent) !important; }',
      '.a11y-panel .a11y-fila[aria-pressed="true"]::before { content: ""; position: absolute; left: 0; top: 9px; bottom: 9px; width: 3px; border-radius: 0 3px 3px 0; background: var(--an); }',
      '.a11y-fila[aria-pressed="true"] .a11y-fila__fin { background: var(--an); } .a11y-fila[aria-pressed="true"] .a11y-fila__fin::after { transform: translateX(16px); }',
      '.a11y-panel .a11y-fila[aria-pressed="true"] .a11y-fila__ico { background: var(--an); color: var(--an-sobre) !important; }',
      '.a11y-fila--ir .a11y-fila__fin { width: 20px; height: 20px; background: none !important; color: var(--an-suave); } .a11y-fila--ir .a11y-fila__fin::after { display: none; } .a11y-fila--ir .a11y-fila__fin svg { width: 100%; height: 100%; display: block; }',
      '.a11y-panel .a11y-fila--fuerte { border: 0 !important; border-radius: 14px !important; background: var(--an-fuerte) !important; color: var(--an-sobre) !important; padding: 13px 14px !important; }',
      '.a11y-panel .a11y-fila--fuerte:hover { background: var(--an-fuerte) !important; filter: brightness(1.08); }',
      '.a11y-panel .a11y-fila--fuerte .a11y-fila__ico { background: color-mix(in srgb, var(--an-sobre) 20%, transparent); color: var(--an-sobre) !important; } .a11y-fila--fuerte .a11y-fila__desc { color: color-mix(in srgb, var(--an-sobre) 88%, transparent); } .a11y-fila--fuerte .a11y-fila__fin { color: var(--an-sobre); }',
      '.a11y-v2 .a11y-status { margin: 0; border-radius: 12px; }',
      '.a11y-v2 .a11y-subpanel, .a11y-v2 .a11y-lineas, .a11y-v2 .a11y-muestra { border-radius: 14px; }',
      '.a11y-v2 .a11y-pie { padding: 12px 16px 14px; }',
      'html.a11y-contraste-alto .a11y-grupo, html.a11y-contraste-alto .a11y-panel .a11y-fila { border-color: currentColor !important; }',
      'html.a11y-contraste-alto .a11y-fila__fin { outline: 2px solid currentColor; }',
      'html.a11y-toque .a11y-panel .a11y-fila { padding-block: 14px !important; }',
      'html.a11y-boton-grande .a11y-panel.a11y-v2 { max-height: min(720px, calc(100vh - 150px)); }',

      /* ===== Color de la guía de lectura y del marcado (Ocre = el acento del sitio; los demás son opciones propias) ===== */
      'html { --a11y-tinte: var(--fa-acento); }',
      '.a11y-rueda-bloque { display: grid; grid-template-columns: auto 1fr; gap: 14px 16px; align-items: center; margin: 4px 0 10px; }',
      '.a11y-rueda { --tono: 40deg; position: relative; width: 112px; height: 112px; border-radius: 50%; cursor: grab; touch-action: none;',
      '  background: radial-gradient(circle, transparent 54%, rgba(0,0,0,.08) 55%, transparent 57%), conic-gradient(from 0deg, hsl(0 65% 52%), hsl(30 65% 52%), hsl(60 65% 52%), hsl(90 60% 48%), hsl(120 55% 45%), hsl(150 55% 45%), hsl(180 60% 45%), hsl(210 65% 52%), hsl(240 60% 58%), hsl(270 55% 58%), hsl(300 55% 55%), hsl(330 62% 55%), hsl(360 65% 52%));',
      '  box-shadow: inset 0 0 0 1px rgba(0,0,0,.18), 0 4px 14px rgba(0,0,0,.18); }',
      '.a11y-rueda:active { cursor: grabbing; }',
      '.a11y-rueda:focus-visible { outline: 3px solid var(--fa-acento); outline-offset: 4px; }',
      '.a11y-rueda__centro { position: absolute; inset: 30%; border-radius: 50%; background: hsl(var(--tono) 58% 50%); border: 3px solid var(--fa-fondo, #fff); box-shadow: 0 0 0 1px rgba(0,0,0,.2); }',
      '.a11y-rueda__punto { position: absolute; left: 50%; top: 50%; width: 22px; height: 22px; margin: -11px 0 0 -11px; border-radius: 50%; background: hsl(var(--tono) 62% 52%); border: 3px solid #fff; box-shadow: 0 1px 6px rgba(0,0,0,.45); transform: rotate(var(--tono)) translateY(-46px); }',
      '.a11y-rueda-nombre { margin: 0 0 8px; font-weight: 700; }',
      '.a11y-rueda-chips .a11y-chip i { display: inline-block; width: 11px; height: 11px; margin-right: 6px; border-radius: 50%; vertical-align: -1px; border: 1px solid rgba(0,0,0,.2); }',
      '.a11y-rueda-nota { grid-column: 1 / -1; margin: 0; }',
      '.a11y-colores { margin: 2px 0 8px; } .a11y-colores-modo { margin: 2px 0 10px; } .a11y-colores [hidden] { display: none !important; }',
      '.a11y-panel .a11y-colores > .a11y-colores-leer, .a11y-panel .a11y-colores > .a11y-colores-gusto { padding: 10px 12px !important; border-radius: 14px; background: color-mix(in srgb, var(--fa-acento) 7%, transparent) !important; border: 1px solid color-mix(in srgb, var(--fa-acento) 22%, transparent) !important; }',
      '.a11y-panel.a11y-v2 .a11y-colores > .a11y-colores-leer[hidden], .a11y-panel.a11y-v2 .a11y-colores > .a11y-colores-gusto[hidden], .a11y-panel .a11y-colores > [hidden] { display: none !important; }',
      '.a11y-rueda-bloque.es-inactiva .a11y-rueda { filter: grayscale(1); opacity: .45; cursor: not-allowed; }',
      '.a11y-rueda-bloque.es-inactiva .a11y-rueda-chips { opacity: .5; }',
      '@media (max-width: 420px) { .a11y-rueda-bloque { grid-template-columns: 1fr; justify-items: center; text-align: center; } .a11y-rueda-chips { justify-content: center; } }',
      'html.a11y-tinte-amarillo { --a11y-tinte: #e2b100; } html.a11y-tinte-verde { --a11y-tinte: #2e9e5b; } html.a11y-tinte-azul { --a11y-tinte: #2f7fd1; } html.a11y-tinte-rosa { --a11y-tinte: #d1478a; }',
      'html[class*="a11y-tinte-"].a11y-resaltado ' + SITIO + ' :is(p, li, dd, .territory__lead) { background: color-mix(in srgb, var(--a11y-tinte) 20%, transparent) !important; }',
      'html[class*="a11y-tinte-"].a11y-resaltado ' + SITIO + ' :is(strong, b, em) { background: color-mix(in srgb, var(--a11y-tinte) 42%, transparent) !important; }',
      'html[class*="a11y-tinte-"].a11y-resaltado ' + SITIO + ' :is(h1, h2, h3) { border-color: var(--a11y-tinte) !important; text-decoration-color: var(--a11y-tinte) !important; }',
      '.a11y-chip[data-tinte]::before { content: ""; display: inline-block; width: 11px; height: 11px; margin-right: 6px; border-radius: 50%; vertical-align: -1px; border: 1px solid color-mix(in srgb, var(--fa-tinta) 25%, transparent); background: var(--fa-acento); }',
      '.a11y-chip[data-tinte="amarillo"]::before { background: #e2b100; } .a11y-chip[data-tinte="verde"]::before { background: #2e9e5b; } .a11y-chip[data-tinte="azul"]::before { background: #2f7fd1; } .a11y-chip[data-tinte="rosa"]::before { background: #d1478a; }',

      /* ===== Letra más gruesa ===== */
      'html.a11y-grosor ' + SITIO + ' :is(p, li, dd, dt, blockquote, figcaption, small, label, td, th, .mm-desc, .lede) { font-weight: 600 !important; }',
      'html.a11y-grosor ' + SITIO + ' :is(strong, b, h1, h2, h3, h4) { font-weight: 800 !important; }',

      /* ===== Más tiempo: el avance automático del recorrido de la sala también espera más ===== */
      'html[data-a11y-tiempo="1"] .mm-guia__auto.is-contando::after { animation-duration: 20s !important; } html[data-a11y-tiempo="2"] .mm-guia__auto.is-contando::after { animation-duration: 40s !important; }',

      /* ===== Usar con un solo botón ===== */
      '.a11y-anillo { position: fixed; left: 0; top: 0; z-index: 2147483200; box-sizing: border-box; pointer-events: none; display: none; border: 4px solid var(--a11y-tinte); border-radius: 10px; box-shadow: 0 0 0 3px var(--fa-claro), 0 0 0 6px color-mix(in srgb, var(--fa-oscuro) 80%, transparent); transition: transform 0.12s ease, width 0.12s ease, height 0.12s ease; }',
      'html.a11y-barrido .a11y-anillo.is-visible { display: block; }',
      '.a11y-barrido-extra { position: fixed; left: 10px; top: 50%; transform: translateY(-50%); z-index: 2147483100; display: none; flex-direction: column; gap: 6px; padding: 6px; border-radius: 14px; background: var(--fa-oscuro); border: 1px solid color-mix(in srgb, var(--fa-acento) 45%, transparent); box-shadow: 0 10px 28px -8px var(--fa-sombra-fuerte); }',
      'html.a11y-barrido .a11y-barrido-extra { display: flex; }',
      '.a11y-barrido-extra button { min-height: 44px; padding: 8px 14px; border-radius: 10px; border: 1px solid color-mix(in srgb, var(--fa-claro) 30%, transparent); background: transparent; color: var(--fa-claro); font: 600 13px/1.2 Inter, system-ui, sans-serif; cursor: pointer; white-space: nowrap; }',
      '.a11y-barrido-extra button[hidden] { display: none; }',

      /* ===== Buscador y combinaciones guardadas ===== */
      '.a11y-buscador { flex-shrink: 0; padding: 0 16px 12px; position: relative; }',
      '.a11y-buscador input { width: 100%; box-sizing: border-box; padding: 10px 12px 10px 36px; border-radius: 12px; border: 1px solid var(--an-linea); background: var(--an-fondo); color: var(--an-tinta); font: inherit; font-size: 13.5px; letter-spacing: 0; }',
      '.a11y-buscador input::placeholder { color: var(--an-suave); opacity: 1; }',
      '.a11y-buscador input:focus-visible { outline: 3px solid var(--an); outline-offset: 1px; }',
      '.a11y-buscador svg { position: absolute; left: 28px; top: 11px; width: 17px; height: 17px; color: var(--an-suave); pointer-events: none; }',
      '.a11y-resultados { display: flex; flex-direction: column; gap: 12px; } .a11y-resultados > * { margin: 0 !important; }',
      '.a11y-guardados { display: flex; flex-direction: column; gap: 6px; margin: 0; padding: 0; list-style: none; } .a11y-guardados:empty { display: none; }',
      '.a11y-guardados li { display: flex; gap: 6px; margin: 0; padding: 0; background: none !important; }',
      '.a11y-guardados button { padding: 9px 12px; border-radius: 10px; border: 1px solid var(--an-linea); background: transparent; color: var(--an-tinta); font: inherit; font-size: 13px; cursor: pointer; }',
      '.a11y-guardados button[data-guardado] { flex: 1 1 auto; min-width: 0; text-align: left; font-weight: 600; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
      '.a11y-guardados button[data-borrar] { flex: 0 0 auto; width: 40px; padding: 0; font-size: 17px; line-height: 1; color: var(--an-suave); }',
      '.a11y-guardados button:hover { border-color: var(--an); color: var(--an); }',

      /* ===== Mismos ajustes en la sala 3D (barra, lista de obras, menú, avisos y ficha) ===== */
      'html.a11y-espaciado :is(.mm-barra, .mm-ind, .mm-rumbo, .mm-pasos, .mm-portada) { letter-spacing: 0.03em; word-spacing: 0.12em; }',
      'html.a11y-espaciado-2 :is(.mm-barra, .mm-ind, .mm-rumbo, .mm-pasos, .mm-portada) { letter-spacing: 0.05em; word-spacing: 0.2em; }',
      'html.a11y-font-opendyslexic.a11y-espaciado :is(.mm-barra, .mm-ind, .mm-rumbo, .mm-pasos, .mm-portada) { letter-spacing: 0; word-spacing: 0.06em; }',
      'html.a11y-renglon-1 :is(.mm-ind li, .mm-menu li, .mm-portada p, .mm-aviso) { line-height: 1.8 !important; } html.a11y-renglon-2 :is(.mm-ind li, .mm-menu li, .mm-portada p, .mm-aviso) { line-height: 2.1 !important; }',
      'html.a11y-ancho-1 .mm-portada p { max-width: 62ch !important; } html.a11y-ancho-2 .mm-portada p { max-width: 44ch !important; }',
      'html.a11y-grosor :is(.mm-barra, .mm-ind, .mm-menu, .mm-aviso, .mm-ayuda, .mm-rumbo, .mm-pasos, .mm-portada) :is(span, small, p, li, button, a, label, dd, dt) { font-weight: 600 !important; }',
      'html.a11y-grosor :is(.mm-barra, .mm-ind, .mm-menu, .mm-portada, .mm-overlay) :is(strong, b, h1, h2, h3, .mm-titulo) { font-weight: 800 !important; }',
      'html.a11y-resaltado .mm-overlay :is(.mm-desc p, .mm-datos dd, .mm-trans p) { background: color-mix(in srgb, var(--a11y-tinte) 16%, transparent); padding: 0.15em 0.4em; border-radius: 4px; }',
      'html.a11y-resaltado :is(.mm-overlay .mm-titulo, .mm-barra__nombre, .mm-ind h2, .mm-ind h3, .mm-portada h1) { text-decoration: underline; text-decoration-color: var(--a11y-tinte); text-decoration-thickness: 3px; text-underline-offset: 5px; }',
      'html.a11y-resaltado :is(.mm-ind li, .mm-portada p) { background: color-mix(in srgb, var(--a11y-tinte) 10%, transparent); }',
      'html.a11y-sin-adornos :is(.mm-barra, .mm-portada, .mm-card) { background-image: none !important; }',
      '.a11y-panel .a11y-fila.es-inactiva .a11y-fila__fin { background: color-mix(in srgb, var(--an-tinta) 24%, transparent) !important; } .a11y-panel .a11y-fila.es-inactiva .a11y-fila__fin::after { transform: none !important; } .a11y-panel .a11y-fila.es-inactiva::before { display: none; }',
      '.a11y-panel .a11y-fila.es-inactiva { opacity: 0.55; cursor: not-allowed; } .a11y-panel .a11y-fila.es-inactiva:hover { background: transparent !important; }',

      /* ===== Aviso de bienvenida (solo la primera visita) ===== */
      '.a11y-bienvenida { position: fixed; z-index: 2147481500; width: min(300px, calc(100vw - 32px)); padding: 14px 16px; border-radius: 14px; box-sizing: border-box;',
      '  background: var(--fa-fondo-2); color: var(--fa-tinta); border: 1px solid var(--fa-acento); box-shadow: 0 18px 44px -12px var(--fa-sombra-fuerte);',
      '  font: 500 14px/1.45 Inter, system-ui, sans-serif; opacity: 0; transform: translateY(8px); transition: opacity .3s ease, transform .3s ease; }',
      '.a11y-bienvenida.is-visible { opacity: 1; transform: none; }',
      '.a11y-bienvenida p { margin: 0 0 12px; background: none !important; } .a11y-bienvenida strong { display: block; margin-bottom: 3px; font-size: 15px; }',
      '.a11y-bienvenida div { display: flex; gap: 8px; flex-wrap: wrap; }',
      '.a11y-bienvenida button { padding: 9px 13px; border-radius: 999px; border: 1px solid var(--fa-acento); background: transparent; color: inherit; font: inherit; font-size: 13px; font-weight: 600; cursor: pointer; }',
      '.a11y-bienvenida button[data-bienvenida="abrir"] { background: var(--fa-acento-fuerte); border-color: var(--fa-acento-fuerte); color: var(--fa-sobre); }',

      /* ===== Lupa de texto ===== */
      '.a11y-lupa-caja { position: fixed; left: 50%; bottom: 18px; z-index: 2147482500; transform: translateX(-50%); width: max-content; max-width: min(760px, calc(100vw - 190px)); padding: 12px 20px; border-radius: 14px; box-sizing: border-box; pointer-events: none;',
      '  background: var(--fa-oscuro); color: var(--fa-claro); border: 2px solid var(--fa-acento); box-shadow: 0 14px 36px -10px var(--fa-sombra-fuerte); font: 600 26px/1.35 Inter, system-ui, sans-serif; letter-spacing: 0; text-align: center; display: none; }',
      'html.a11y-lupa .a11y-lupa-caja.is-visible { display: block; }',
      'html.a11y-font-opendyslexic .a11y-lupa-caja { font-family: OpenDyslexic, Inter, system-ui, sans-serif; font-size: 22px; }',
      '@media (max-width: 640px) { .a11y-lupa-caja { bottom: 96px; max-width: calc(100vw - 24px); font-size: 21px; padding: 10px 14px; } }',

      /* ===== Lectura simplificada ===== */
      '.a11y-lectura { position: fixed; inset: 0; z-index: 2147480000; display: flex; flex-direction: column; background: var(--fa-fondo); color: var(--fa-tinta); }',
      '.a11y-lectura__barra { flex-shrink: 0; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 20px; border-bottom: 1px solid var(--fa-linea); font: 600 14px/1.3 Inter, system-ui, sans-serif; }',
      '.a11y-lectura__cerrar { padding: 9px 16px; border-radius: 999px; border: 1px solid var(--fa-acento-fuerte); background: var(--fa-acento-fuerte); color: var(--fa-sobre); font: inherit; cursor: pointer; }',
      '.a11y-lectura__hoja { flex: 1 1 auto; overflow-y: auto; padding: 28px 20px 120px; -webkit-overflow-scrolling: touch; }',
      '.a11y-lectura__texto { width: 100%; max-width: 68ch; margin: 0 auto; }',
      '.a11y-lectura__texto > * { margin: 0 0 1em; max-width: none; background: none !important; }',
      '.a11y-lectura__texto h1 { font-size: 1.7em; line-height: 1.25; margin-top: 0; } .a11y-lectura__texto h2 { font-size: 1.35em; line-height: 1.3; margin-top: 1.6em; }',
      '.a11y-lectura__texto h3, .a11y-lectura__texto h4 { font-size: 1.12em; line-height: 1.35; margin-top: 1.3em; }',
      '.a11y-lectura__texto .es-lista { padding-left: 1.3em; text-indent: -1.3em; margin-bottom: .5em; }',
      '.a11y-lectura__texto .es-dato { font-size: .9em; opacity: .8; margin-bottom: .4em; }',
      '.a11y-lectura__texto figure { margin: 1.4em 0; } .a11y-lectura__texto img { display: block; max-width: 100%; max-height: 70vh; height: auto; border-radius: 6px; -webkit-user-drag: none; user-select: none; }',
      '.a11y-lectura__texto figcaption { margin-top: .5em; font-size: .88em; opacity: .85; }',
      'html.a11y-leyendo, html.a11y-leyendo body { overflow: hidden !important; }',
      'html.a11y-leyendo .a11y-launcher, html.a11y-leyendo .a11y-panel { z-index: 2147481000 !important; }',

      /* ===== Guía de lectura ===== */
      '.a11y-guia { position: fixed; left: 0; right: 0; top: 0; pointer-events: none; z-index: 2147482000; display: none; will-change: transform; }',
      'html.a11y-guia-regla .a11y-guia--regla { display: block; height: 10px; margin-top: 14px; background: var(--a11y-tinte); border-block: 2px solid var(--fa-oscuro); box-shadow: 0 0 0 2px var(--fa-claro); }',
      'html.a11y-guia-mascara .a11y-guia--arriba, html.a11y-guia-mascara .a11y-guia--abajo { display: block; height: 100vh; background: color-mix(in srgb, var(--fa-oscuro) 66%, transparent); }',
      'html.a11y-guia-mascara .a11y-guia--arriba { border-bottom: 3px solid var(--a11y-tinte); }',
      'html.a11y-guia-mascara .a11y-guia--abajo { border-top: 3px solid var(--a11y-tinte); }',
      'html.a11y-guia-oculta .a11y-guia { display: none !important; }',
      /* en la sala 3D la regla o máscara de lectura solo aparece al leer: con la ficha de una obra, un texto o el modo lectura abiertos */
      'html.a11y-en-sala:not(.mm-ficha-abierta):not(.mm-texto-abierto):not(.a11y-leyendo) .a11y-guia { display: none !important; }',
      'html.a11y-en-sala.a11y-con-filtro a-scene, html.a11y-en-sala.a11y-con-filtro .mm-overlay > *, html.a11y-en-sala.a11y-con-filtro .a11y-lectura { filter: var(--a11y-filtro); }',
      /* …y también la INTERFAZ de la sala, igual en teléfono y computadora: filtroPorPiezas() marca cada pieza */
      'html.a11y-en-sala.a11y-con-filtro [data-a11y-f] { filter: var(--a11y-filtro) !important; }',   /* gana a los filtros de adorno (desenfoques de entrada, sombras) */
      /* repintado SIN PARPADEO (dic. 2026): durante dos cuadros el filtro lleva un brightness(1) de más, que se ve
         igual pero obliga al navegador a volver a pintar la pieza. Antes se le ponía «filter: none» y los colores
         (Vivo, Suave, Grises, daltonismo, contraste) se quitaban un instante y volvían: se notaba el parpadeo. */
      'html.a11y-en-sala.a11y-con-filtro.a11y-repinta a-scene, html.a11y-en-sala.a11y-con-filtro.a11y-repinta .mm-overlay > *, html.a11y-en-sala.a11y-con-filtro.a11y-repinta .a11y-lectura { filter: var(--a11y-filtro) brightness(1); }',
      'html.a11y-en-sala.a11y-con-filtro.a11y-repinta [data-a11y-f] { filter: var(--a11y-filtro) brightness(1) !important; }',
      'html.a11y-en-sala.a11y-repinta:not(.a11y-con-filtro) a-scene, html.a11y-en-sala.a11y-repinta:not(.a11y-con-filtro) [data-a11y-r] { filter: brightness(1); }',

      /* ===== Piezas nuevas del menú (colores del menú: todos salen de la paleta) ===== */
      '.a11y-panel { --an: var(--fa-acento); --an-fuerte: var(--fa-acento-fuerte); --an-sobre: var(--fa-sobre); --an-linea: var(--fa-linea);',
      '  --an-tinta: var(--fa-tinta); --an-suave: var(--fa-suave); --an-fondo: var(--fa-fondo-panel); }',
      '.a11y-panel [hidden] { display: none !important; }',
      '.a11y-grid > .a11y-card.es-ancha { grid-column: 1 / -1; flex-direction: row; justify-content: center; gap: 10px; min-height: 0; padding-block: 12px; }',
      '.a11y-activos { display: flex; flex-wrap: wrap; gap: 6px; margin: -6px 0 16px; padding: 0; list-style: none; }',
      '.a11y-activos:empty { display: none; }',
      '.a11y-activos li { margin: 0; padding: 0; background: none; }',
      '.a11y-activos button { display: inline-flex; align-items: center; gap: 6px; padding: 4px 6px 4px 10px; border-radius: 999px; border: 1px solid var(--an);',
      '  background: color-mix(in srgb, var(--an) 12%, transparent); color: var(--an-tinta); font: inherit; font-size: 11.5px; line-height: 1.3; cursor: pointer; }',
      '.a11y-activos button b { display: inline-flex; align-items: center; justify-content: center; width: 17px; height: 17px; border-radius: 50%; background: var(--an); color: var(--an-sobre); font-size: 12px; line-height: 1; font-weight: 700; }',
      '.a11y-activos button:hover { background: color-mix(in srgb, var(--an) 24%, transparent); }',
      '.a11y-lineas { margin-top: 18px; border-radius: 12px; border: 1px solid var(--an-linea); background: var(--card-bg, color-mix(in srgb, var(--an) 6%, transparent)); }',
      '.a11y-linea { padding: 13px 14px 12px; } .a11y-linea + .a11y-linea { border-top: 1px solid var(--an-linea); }',
      '.a11y-linea__cab { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; }',
      '.a11y-linea__tit { font-size: 12px; color: var(--an-suave); }',
      '.a11y-linea__val { font-size: 12.5px; font-weight: 700; color: var(--an); }',
      '.a11y-linea__pista { position: relative; display: flex; justify-content: space-between; margin: 13px 6px 0; }',
      '.a11y-linea__pista::before, .a11y-linea__relleno { content: ""; position: absolute; left: 9px; right: 9px; top: 8px; height: 3px; border-radius: 3px; background: var(--an-linea); }',
      '.a11y-linea__relleno { right: auto; width: calc((100% - 18px) * var(--an-p, 0)); background: var(--an); transition: width 0.25s ease; }',
      '.a11y-linea__paso { position: relative; z-index: 1; display: flex; flex-direction: column; align-items: center; gap: 7px; width: 18px; min-width: 0; padding: 0;',
      '  border: none; background: none; color: var(--an-suave); font: inherit; font-size: 11.5px; cursor: pointer; overflow: visible; letter-spacing: 0 !important; word-spacing: 0 !important; }',
      '.a11y-linea__paso i { display: block; width: 18px; height: 18px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--an-linea);',
      '  background: var(--an-fondo); transition: transform 0.2s ease, border-color 0.2s ease, background 0.2s ease, box-shadow 0.2s ease; }',
      '.a11y-linea__paso span { white-space: nowrap; letter-spacing: 0 !important; word-spacing: 0 !important; }',
      '.a11y-linea__paso:hover i { border-color: var(--an); transform: scale(1.1); }',
      '.a11y-linea__paso.es-pasado i { border-color: var(--an); background: var(--an); }',
      '.a11y-linea__paso[aria-checked="true"] { color: var(--an-tinta); font-weight: 700; }',
      '.a11y-linea__paso[aria-checked="true"] i { border-color: var(--an); background: var(--an); transform: scale(1.25); box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 24%, transparent); }',
      '.a11y-linea__paso:focus-visible { outline: none; } .a11y-linea__paso:focus-visible i { outline: 3px solid var(--an); outline-offset: 3px; }',
      '.a11y-linea__paso:first-of-type { align-items: flex-start; } .a11y-linea__paso:last-of-type { align-items: flex-end; }',
      '.a11y-linea__desc { margin: 10px 0 0; font-size: 12px; line-height: 1.4 !important; color: var(--an-suave); min-height: 1.4em; background: none !important; }',
      '.a11y-atajo { margin: 12px 2px 0; font-size: 11.5px; line-height: 1.4 !important; color: var(--an-suave); text-align: center; background: none !important; }',
      '.a11y-atajo kbd { font: inherit; font-weight: 700; padding: 1px 6px; border-radius: 5px; border: 1px solid var(--an-linea); }',
      '@media (hover: none) { .a11y-atajo:not(.a11y-declaracion) { display: none; } }',
      '.a11y-declaracion a { color: var(--an); text-decoration: underline; text-underline-offset: 3px; }',
      '.a11y-pista { position: fixed; left: 0; top: 0; z-index: 2147483000; max-width: min(270px, calc(100vw - 24px)); padding: 9px 12px; border-radius: 10px; pointer-events: none;',
      '  background: var(--fa-oscuro); color: var(--fa-claro); border: 1px solid color-mix(in srgb, var(--fa-acento) 40%, transparent); box-shadow: 0 10px 28px -8px var(--fa-sombra-fuerte);',
      '  font: 500 13px/1.45 Inter, system-ui, sans-serif; letter-spacing: 0; text-align: left; opacity: 0; visibility: hidden; transition: opacity 0.15s ease, visibility 0s linear 0.15s; }',
      '.a11y-pista.is-visible { opacity: 1; visibility: visible; transition-delay: 0s; }',
      '.a11y-pista::after { content: ""; position: absolute; left: var(--pico, 50%); width: 10px; height: 10px; margin-left: -5px; background: inherit; border: inherit; border-top: 0; border-left: 0; bottom: -6px; transform: rotate(45deg); }',
      '.a11y-pista.es-abajo::after { bottom: auto; top: -6px; transform: rotate(225deg); }',
      'html.a11y-zoom .a11y-pista { font-size: 15px; max-width: min(320px, calc(100vw - 24px)); } html.a11y-texto-3 .a11y-pista { font-size: 17px; }',
      'html.a11y-font-opendyslexic .a11y-pista { font-family: OpenDyslexic, Inter, system-ui, sans-serif; }',
      '.a11y-launcher { overflow: visible; }',
      '.a11y-cuenta { position: absolute; top: -4px; right: -4px; min-width: 22px; height: 22px; padding: 0 5px; box-sizing: border-box; border-radius: 11px; display: flex; align-items: center; justify-content: center;',
      '  background: var(--fa-acento-fuerte); color: var(--fa-sobre); font: 700 12px/1 system-ui, sans-serif; border: 2px solid var(--fa-fondo); pointer-events: none; }',
      '.a11y-cuenta[hidden] { display: none; }',
      '.a11y-voz { position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; border: 0; }',
      /* ===== Teléfono acostado (pantallas bajas): todo el menú se desliza como una sola hoja ===== */
      /* Antes la cabecera, el buscador, las pestañas y el pie ocupaban todo el alto y la zona de ajustes quedaba de 3 cm sin poder moverse. */
      '@media (max-height: 520px) {',
      '  .a11y-panel, .a11y-panel.a11y-v2 { top: auto !important; bottom: 10px !important; right: 88px !important; left: auto !important; width: min(430px, calc(100vw - 108px)) !important;',
      '    max-height: calc(100vh - 20px) !important; max-height: calc(100dvh - 20px) !important; overflow-x: hidden !important; overflow-y: auto !important; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y; transform-origin: bottom right; scroll-padding-top: 64px; }',
      '  html.a11y-boton-izq .a11y-panel { left: 88px !important; right: auto !important; transform-origin: bottom left; }',
      '  html.a11y-boton-grande .a11y-panel, html.a11y-boton-grande .a11y-panel.a11y-v2 { bottom: 10px !important; right: 108px !important; width: min(430px, calc(100vw - 128px)) !important; max-height: calc(100dvh - 20px) !important; }',
      '  html.a11y-boton-grande.a11y-boton-izq .a11y-panel { left: 108px !important; right: auto !important; }',
      '  .a11y-panel > * { flex-shrink: 0 !important; }',
      '  .a11y-panel .a11y-body, .a11y-v2 .a11y-body { flex: 0 0 auto !important; min-height: auto !important; overflow: visible !important; padding: 12px 14px 14px; }',
      '  .a11y-panel.a11y-v2::after { display: none; }',
      '  .a11y-v2 .a11y-header, .a11y-header { padding: 12px 16px 8px !important; }',
      '  .a11y-v2 .a11y-header h2 { font-size: 17px; } .a11y-sub { display: none; }',
      '  .a11y-buscador { padding: 0 14px 8px; } .a11y-buscador svg { left: 26px; top: 10px; } .a11y-buscador input { padding-block: 8px; }',
      '  .a11y-panel .a11y-tabs { position: sticky; top: 0; z-index: 4; background: var(--an-fondo); box-shadow: 0 6px 10px -8px var(--fa-sombra-fuerte); }',
      '  .a11y-v2 .a11y-tab { padding: 5px 2px 6px; flex-direction: row; justify-content: center; gap: 6px; } .a11y-v2 .a11y-tab__ico { width: 18px; height: 18px; }',
      '  .a11y-v2 .a11y-pie { padding: 10px 14px 12px; }',
      '  .a11y-panel::-webkit-scrollbar { width: 6px; } .a11y-panel::-webkit-scrollbar-thumb { background: color-mix(in srgb, var(--an) 55%, transparent); border-radius: 6px; }',
      '  .a11y-panel { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--an) 55%, transparent) transparent; }',
      '}',
      'html.a11y-contraste-alto .a11y-lineas, html.a11y-contraste-alto .a11y-linea__paso i, html.a11y-contraste-alto .a11y-activos button { border-color: currentColor; }'
    ].join('\n');
    /* diseño del menú: encabezado, pestañas, tarjetas de "Para ti", interruptores, cortinilla y hoja en el celular */
    css += '\n' + [
      '/* ===== DISEÑO DEL MENÚ (cédula de museo con identidad FOCINE) ===== */',
      '/* 3. encabezado: franja de película, sello y cierre discreto */',
      '.a11y-panel.a11y-v2 .a11y-header { position: relative; padding-top: 26px !important; }',
      '.a11y-panel.a11y-v2 .a11y-header::before { content: ""; position: absolute; left: 18px; right: 18px; top: 10px; height: 5px; border-radius: 2px; opacity: .35; background: repeating-linear-gradient(90deg, var(--an-tinta) 0 8px, transparent 8px 16px); }',
      'html[data-mode="digital"] .a11y-panel.a11y-v2 .a11y-header::before { background: repeating-linear-gradient(90deg, var(--an) 0 8px, transparent 8px 16px); opacity: .45; }',
      '.a11y-panel.a11y-v2 .a11y-titulo { display: grid; grid-template-columns: auto 1fr; column-gap: 12px; align-items: center; }',
      '.a11y-panel.a11y-v2 .a11y-titulo::before { content: "F"; grid-row: 1 / span 2; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; font: 600 19px/1 var(--font-display, var(--mm-serif, Georgia, serif)); color: var(--an); border: 1.5px solid var(--an); box-shadow: inset 0 0 0 3px var(--an-fondo), inset 0 0 0 4px color-mix(in srgb, var(--an) 40%, transparent); background: color-mix(in srgb, var(--an) 8%, transparent); }',
      '.a11y-panel.a11y-v2 .a11y-titulo h2 { grid-column: 2; }',
      '.a11y-panel.a11y-v2 .a11y-titulo .a11y-sub { grid-column: 2; margin-top: 2px; }',
      '.a11y-panel.a11y-v2 .a11y-close { border: 0 !important; background: transparent !important; color: var(--an-suave) !important; border-radius: 50%; transition: background .2s ease, color .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-close:hover { background: color-mix(in srgb, var(--an) 12%, transparent) !important; color: var(--an-tinta) !important; }',
      '/* 4. pestañas: barra que se desliza y punto donde hay algo encendido */',
      '.a11y-panel.a11y-v2 .a11y-tabs { position: relative; }',
      '.a11y-panel.a11y-v2 .a11y-tab { border-bottom-color: transparent !important; background: transparent !important; position: relative; }',
      '.a11y-panel.a11y-v2 .a11y-tab[aria-selected="true"] { color: var(--an) !important; }',
      '.a11y-tabs__ind { position: absolute; bottom: -1px; height: 3px; border-radius: 3px 3px 0 0; background: var(--an); left: var(--ix, 0); width: var(--iw, 0); transition: left .32s cubic-bezier(.2,.7,.2,1), width .32s cubic-bezier(.2,.7,.2,1); pointer-events: none; }',
      '.a11y-tab.a11y-tab--on::after { content: ""; position: absolute; top: 6px; right: calc(50% - 17px); width: 7px; height: 7px; border-radius: 50%; background: var(--an); box-shadow: 0 0 0 2px var(--an-fondo); }',
      '/* 5. lo que tienes activo */',
      '.a11y-panel .a11y-status { border-style: dashed !important; background: transparent !important; color: var(--an-suave) !important; font-size: 12.5px !important; }',
      '.a11y-panel .a11y-status.has-active { border-style: solid !important; border-color: color-mix(in srgb, var(--an) 45%, transparent) !important; background: color-mix(in srgb, var(--an) 8%, transparent) !important; color: var(--an-tinta) !important; font-weight: 600; }',
      '.a11y-panel .a11y-activos button { border-radius: 999px !important; background: var(--an-fuerte) !important; color: var(--an-sobre) !important; border: 0 !important; padding: 6px 10px 6px 12px !important; font-weight: 600 !important; }',
      '.a11y-panel .a11y-activos button b { background: color-mix(in srgb, var(--an-sobre) 28%, transparent) !important; color: inherit !important; }',
      '/* 6. grupos con título claro y más aire */',
      '.a11y-panel.a11y-v2 .a11y-seccion { gap: 20px; }',
      '.a11y-panel.a11y-v2 .a11y-seccion > .a11y-section-label, .a11y-panel.a11y-v2 .a11y-subpanel-label, .a11y-panel.a11y-v2 .a11y-lineas::before { display: flex !important; align-items: center; gap: 10px; font: 700 11px/1.3 var(--font-body, var(--mm-sans, system-ui)) !important; letter-spacing: .12em !important; text-transform: uppercase; color: var(--an) !important; padding: 0 2px !important; }',
      '.a11y-panel.a11y-v2 .a11y-seccion > .a11y-section-label::after, .a11y-panel.a11y-v2 .a11y-subpanel-label::after { content: ""; flex: 1; height: 1px; background: color-mix(in srgb, var(--an) 30%, transparent); }',
      '.a11y-panel .a11y-grupo { border-radius: 16px !important; box-shadow: 0 10px 24px -20px var(--fa-sombra-fuerte); }',
      '/* 2. "Para ti": tarjetas grandes en dos columnas */',
      '.a11y-panel.a11y-v2 .a11y-profiles.a11y-grupo { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; border: 0 !important; background: none !important; box-shadow: none; overflow: visible; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila { grid-template-columns: 1fr !important; grid-template-rows: auto auto; justify-items: center; text-align: center; row-gap: 8px; padding: 16px 10px 14px !important; border: 1px solid var(--an-linea) !important; border-radius: 16px !important; background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)) !important; transition: border-color .2s ease, background .2s ease, transform .2s ease, box-shadow .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila:hover { transform: translateY(-2px); border-color: var(--an) !important; box-shadow: 0 12px 22px -16px var(--fa-sombra-fuerte); }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila .a11y-fila__ico { width: 46px !important; height: 46px !important; border-radius: 14px; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila .a11y-fila__ico svg { width: 24px !important; height: 24px !important; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila .profile-label { font-size: 13.5px !important; line-height: 1.25; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila__desc { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 11px; margin-top: 3px; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila__fin { display: none !important; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila__txt { display: flex; flex-direction: column; align-items: center; text-align: center; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila[aria-pressed="true"] { border: 2px solid var(--an) !important; background: color-mix(in srgb, var(--an) 12%, var(--an-fondo)) !important; padding: 15px 9px 13px !important; }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila[aria-pressed="true"]::before { display: none !important; }',
      /* palomita de "Para ti": papel (#f4ead0) sobre ocre en Antiguo, noche (#06121a) sobre cian en Digital */
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila[aria-pressed="true"]::after { content: ""; position: absolute; top: 8px; right: 8px; width: 22px; height: 22px; border-radius: 50%; background: var(--an-fuerte) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23f4ead0\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E") center / 14px no-repeat; }',
      'html[data-mode="digital"] .a11y-panel.a11y-v2 .a11y-profiles .a11y-fila[aria-pressed="true"]::after { background-image: url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2306121a\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E"); }',
      'html.a11y-dark .a11y-panel.a11y-v2 .a11y-profiles .a11y-fila[aria-pressed="true"]::after { background-image: url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%230d0f12\' stroke-width=\'3\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E"); }',
      '.a11y-panel.a11y-v2 .a11y-profiles .a11y-fila:last-child:nth-child(odd) { grid-column: 1 / -1; }',
      '/* 7. interruptores con palomita: ocre en Antiguo, noche en Digital */',
      '.a11y-panel .a11y-fila__fin { width: 44px !important; height: 26px !important; }',
      '.a11y-panel .a11y-fila__fin::after { width: 20px !important; height: 20px !important; }',
      '.a11y-panel .a11y-fila[aria-pressed="true"] .a11y-fila__fin { background: var(--an) !important; }',
      '.a11y-panel .a11y-fila[aria-pressed="true"] .a11y-fila__fin::after { transform: translateX(18px) !important; background: var(--fa-claro) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23a9762f\' stroke-width=\'3.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E") center / 12px no-repeat !important; }',
      'html[data-mode="digital"] .a11y-panel .a11y-fila[aria-pressed="true"] .a11y-fila__fin::after { background: var(--fa-claro) url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%2306121a\' stroke-width=\'3.4\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E") center / 12px no-repeat !important; }',
      '/* 8. barras de nivel finas con su valor en pastilla; vista previa como cédula */',
      '.a11y-panel .a11y-linea__val { padding: 3px 9px; border-radius: 999px; background: color-mix(in srgb, var(--an) 14%, transparent); color: var(--an) !important; font-weight: 700; font-size: 11.5px !important; }',
      '.a11y-panel .a11y-linea__pista::before, .a11y-panel .a11y-linea__relleno { height: 2px !important; top: 8.5px !important; }',
      '.a11y-panel .a11y-linea__paso i { width: 16px !important; height: 16px !important; }',
      '.a11y-panel .a11y-linea__paso[aria-checked="true"] i { box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 22%, transparent); }',
      '.a11y-panel .a11y-muestra { border: 1px solid var(--an-linea) !important; border-left: 4px solid var(--an) !important; border-radius: 4px 12px 12px 4px !important; background: var(--an-fondo) !important; box-shadow: 0 8px 18px -14px var(--fa-sombra-fuerte); }',
      '.a11y-panel .a11y-muestra small { display: block; margin-bottom: 4px; font: 700 10px/1.2 var(--font-body, var(--mm-sans, system-ui)); letter-spacing: .14em; text-transform: uppercase; color: var(--an); }',
      '.a11y-panel .a11y-muestra p { font-family: var(--font-display, var(--mm-serif, Georgia, serif)); }',
      '/* 9. pie del menú más ligero */',
      '.a11y-panel.a11y-v2 .a11y-pie { background: color-mix(in srgb, var(--an) 4%, var(--an-fondo)); }',
      '.a11y-panel .a11y-pie .a11y-reset { border-style: dashed !important; color: var(--an-suave) !important; font-weight: 600; }',
      '.a11y-panel .a11y-pie .a11y-reset:hover { color: var(--an) !important; border-color: var(--an) !important; }',
      '.a11y-panel .a11y-pie .a11y-atajo { font-size: 10.5px !important; opacity: .8; }',
      '/* 10. apertura como cortinilla de cine */',
      '@media (prefers-reduced-motion: no-preference) {',
      '  html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.a11y-v2 { clip-path: inset(0 0 100% 0 round 18px); transition: clip-path .42s cubic-bezier(.6,.05,.3,1), opacity .25s ease, transform .3s ease !important; }',
      '  html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.a11y-v2.open { clip-path: inset(0 0 0 0 round 18px); }',
      '}',
      '/* 11. en Digital: orilla de luz y retícula tenue */',
      'html[data-mode="digital"] .a11y-panel.a11y-v2 { border-color: color-mix(in srgb, var(--an) 45%, transparent) !important; box-shadow: 0 0 0 1px color-mix(in srgb, var(--an) 20%, transparent), 0 0 34px -8px color-mix(in srgb, var(--an) 45%, transparent), 0 30px 60px -20px var(--fa-sombra-fuerte) !important;',
      '  background-image: radial-gradient(circle, color-mix(in srgb, var(--an) 10%, transparent) 1px, transparent 1.4px) !important; background-size: 22px 22px !important; }',
      '/* 13. el botón redondo: anillo fino y la palabra "Ajustes" al pasar el mouse (arriba del botón: a un lado está la mariposa de Mar) */',
      'html:not(.a11y-en-sala) .a11y-launcher { border-width: 1.5px !important; box-shadow: 0 0 0 4px color-mix(in srgb, var(--fa-acento) 14%, transparent), 0 10px 26px -8px var(--fa-sombra-fuerte) !important; }',
      'html:not(.a11y-en-sala) .a11y-launcher svg path { fill: var(--fa-tinta-2); }',
      'html:not(.a11y-en-sala) .a11y-launcher::after { content: "Ajustes"; position: absolute; left: 50%; bottom: calc(100% + 10px); transform: translate(-50%, 6px); padding: 6px 12px; border-radius: 999px; background: var(--fa-tinta); color: var(--fa-fondo-2); font: 600 12.5px/1 var(--font-body, var(--mm-sans, system-ui)); white-space: nowrap; opacity: 0; pointer-events: none; transition: opacity .2s ease, transform .2s ease; }',
            '@media (hover: hover) and (pointer: fine) { html:not(.a11y-en-sala) .a11y-launcher:hover { z-index: 960 !important; } html:not(.a11y-en-sala) .a11y-launcher:hover::after { opacity: 1; transform: translate(-50%, 0); } }',
      'html:not(.a11y-en-sala) .a11y-panel.open ~ .a11y-launcher::after, html:not(.a11y-en-sala) .a11y-launcher[aria-expanded="true"]::after { display: none; }',
      'html.mm-h-a11y-bienvenida body .a11y-launcher::after { display: none !important; }',
      '/* 12. en el celular, el menú sube desde abajo a todo lo ancho */',
      '@media (max-width: 640px) and (min-height: 521px) {',
      '  html .a11y-panel.a11y-v2, html.a11y-boton-izq .a11y-panel.a11y-v2, html.a11y-boton-der .a11y-panel.a11y-v2, html.a11y-boton-grande .a11y-panel.a11y-v2 { left: 0 !important; right: 0 !important; bottom: 0 !important; top: auto !important; width: 100% !important; max-width: none !important; max-height: 86vh !important; max-height: 86dvh !important; border-radius: 22px 22px 0 0 !important; border-bottom: 0 !important; transform: translateY(40px); padding-bottom: env(safe-area-inset-bottom, 0); z-index: 2147481200 !important; }',
      '  html .a11y-panel.a11y-v2.open { transform: none; }',
      '  html .a11y-panel.a11y-v2::after { inset: 5px 5px 0 5px; border-bottom: 0; border-radius: 18px 18px 0 0; }',
      '  .a11y-panel.a11y-v2 .a11y-header { padding-top: 30px !important; }',
      '  .a11y-panel.a11y-v2 .a11y-header::before { left: 50%; right: auto; width: 46px; height: 5px; top: 10px; transform: translateX(-50%); border-radius: 3px; background: color-mix(in srgb, var(--an-tinta) 35%, transparent) !important; opacity: 1; }',
      '  html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.a11y-v2 { clip-path: none !important; transition: transform .34s cubic-bezier(.2,.7,.2,1), opacity .25s ease !important; }',
      '  html:not(.a11y-en-sala) .a11y-launcher::after { display: none; }',
      '}'
    ].join('\n');
    css += '\n' + [
      '/* ===== DISEÑO DEL MENÚ, parte 2: todas las pestañas con el mismo sistema ===== */',
      '/* más espacio para el contenido: encabezado y pie más compactos */',
      '.a11y-panel.a11y-v2 .a11y-header { padding: 22px 18px 10px !important; }',
      '.a11y-panel.a11y-v2 .a11y-header h2 { font-size: 18px !important; }',
      '.a11y-panel.a11y-v2 .a11y-sub { font-size: 11.5px !important; }',
      '.a11y-panel.a11y-v2 .a11y-titulo::before { width: 36px; height: 36px; font-size: 17px; }',
      '.a11y-panel.a11y-v2 .a11y-buscador { padding: 0 16px 10px !important; }',
      '.a11y-panel.a11y-v2 .a11y-buscador input { border-radius: 999px !important; padding-top: 9px !important; padding-bottom: 9px !important; background: color-mix(in srgb, var(--an) 5%, var(--an-fondo)) !important; transition: border-color .2s ease, box-shadow .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-buscador input:focus { border-color: var(--an) !important; box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 18%, transparent); outline: none; }',
      '.a11y-panel.a11y-v2 .a11y-pie { padding: 10px 16px 10px !important; }',
      '.a11y-panel.a11y-v2 .a11y-pie .a11y-pie__fila { gap: 8px; }',
      '.a11y-panel.a11y-v2 .a11y-pie .a11y-reset, .a11y-panel.a11y-v2 .a11y-pie .a11y-deshacer { padding: 8px 12px !important; border-radius: 999px !important; }',
      '.a11y-panel.a11y-v2 .a11y-pie > *:not(.a11y-pie__fila) { margin-top: 6px !important; }',
      '/* barra de desplazamiento fina con tu color */',
      '.a11y-panel .a11y-body { scrollbar-width: thin; scrollbar-color: color-mix(in srgb, var(--an) 45%, transparent) transparent; }',
      '.a11y-panel .a11y-body::-webkit-scrollbar { width: 6px; } .a11y-panel .a11y-body::-webkit-scrollbar-thumb { border-radius: 6px; background: color-mix(in srgb, var(--an) 45%, transparent); }',
      '/* interruptores sueltos: mosaico de dos columnas (como un centro de control) */',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) { display: grid !important; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; border: 0 !important; background: none !important; box-shadow: none !important; overflow: visible; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila { grid-template-columns: 1fr auto !important; grid-template-rows: auto auto; align-items: start; row-gap: 10px; padding: 12px !important; border: 1px solid var(--an-linea) !important; border-radius: 16px !important; background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)) !important; transition: border-color .2s ease, background .2s ease, transform .2s ease, box-shadow .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila:hover { transform: translateY(-2px); border-color: var(--an) !important; box-shadow: 0 12px 22px -16px var(--fa-sombra-fuerte); }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila .a11y-fila__ico { grid-column: 1; grid-row: 1; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila .a11y-fila__fin { grid-column: 2; grid-row: 1; align-self: center; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila .a11y-fila__txt { grid-column: 1 / -1; grid-row: 2; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila .a11y-fila__desc { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: 11px; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila[aria-pressed="true"] { border-color: var(--an) !important; background: color-mix(in srgb, var(--an) 11%, var(--an-fondo)) !important; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila[aria-pressed="true"]::before { display: none !important; }',
      '.a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)) > .a11y-fila:last-child:nth-child(odd) { grid-column: 1 / -1; }',
      '/* filas que llevan a otra acción: lista limpia con flecha */',
      '.a11y-panel.a11y-v2 .a11y-grupo:has(.a11y-fila--ir) { background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)) !important; }',
      '.a11y-panel.a11y-v2 .a11y-fila--ir:not(.a11y-fila--fuerte) .a11y-fila__fin { color: var(--an) !important; transition: transform .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-fila--ir:hover .a11y-fila__fin { transform: translateX(3px); }',
      '.a11y-panel .a11y-fila--fuerte { background: linear-gradient(135deg, var(--an-fuerte), color-mix(in srgb, var(--an-fuerte) 82%, var(--an-tinta))) !important; box-shadow: 0 14px 28px -18px var(--an); }',
      '/* opciones de una sola elección: control segmentado */',
      '.a11y-panel.a11y-v2 .a11y-chip-row { display: grid !important; grid-template-columns: repeat(auto-fit, minmax(84px, 1fr)); gap: 4px !important; padding: 4px; border-radius: 14px; background: color-mix(in srgb, var(--an) 8%, transparent); border: 1px solid var(--an-linea); }',
      '.a11y-panel.a11y-v2 .a11y-chip-row .a11y-chip { margin: 0 !important; justify-content: center; text-align: center; border: 0 !important; border-radius: 10px !important; background: transparent !important; color: var(--an-tinta) !important; padding: 8px 6px !important; font-weight: 600 !important; font-size: 12.5px !important; box-shadow: none !important; transition: background .2s ease, color .2s ease, box-shadow .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-chip-row .a11y-chip:hover { background: color-mix(in srgb, var(--an) 12%, transparent) !important; }',
      '.a11y-panel.a11y-v2 .a11y-chip-row .a11y-chip[aria-pressed="true"] { background: var(--an-fondo) !important; color: var(--an) !important; box-shadow: 0 0 0 1.5px var(--an), 0 6px 14px -10px var(--fa-sombra-fuerte) !important; }',
      '.a11y-panel.a11y-v2 .a11y-subpanel { border: 0 !important; background: none !important; padding: 0 !important; display: flex !important; flex-direction: column; gap: 8px; }',
      '/* barras de nivel: cada una en su tarjeta */',
      '.a11y-panel.a11y-v2 .a11y-lineas { border: 0 !important; background: none !important; display: flex; flex-direction: column; gap: 8px; }',
      '.a11y-panel.a11y-v2 .a11y-linea { border: 1px solid var(--an-linea) !important; border-radius: 16px; background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)); padding: 14px 16px 12px !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea + .a11y-linea { border-top: 1px solid var(--an-linea) !important; }',
      '.a11y-panel .a11y-linea__nombre, .a11y-panel .a11y-linea__tit { font-weight: 700 !important; color: var(--an-tinta) !important; }',
      '/* "Ir directo a": índice con flecha */',
      '.a11y-panel.a11y-v2 .a11y-saltos { gap: 0 !important; border: 1px solid var(--an-linea); border-radius: 16px; overflow: hidden; background: var(--card-bg, color-mix(in srgb, var(--an) 5%, transparent)); }',
      '.a11y-panel.a11y-v2 .a11y-saltos li + li { border-top: 1px solid var(--an-linea); }',
      '.a11y-panel.a11y-v2 .a11y-saltos button { position: relative; border: 0 !important; border-radius: 0 !important; padding: 11px 36px 11px 14px !important; font-size: 13px !important; background: transparent !important; }',
      '.a11y-panel.a11y-v2 .a11y-saltos button::after { content: ""; position: absolute; right: 14px; top: 50%; width: 7px; height: 7px; border-top: 2px solid var(--an); border-right: 2px solid var(--an); transform: translateY(-50%) rotate(45deg); opacity: .6; transition: opacity .2s ease, right .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-saltos button:hover { background: color-mix(in srgb, var(--an) 9%, transparent) !important; color: var(--an-tinta) !important; }',
      '.a11y-panel.a11y-v2 .a11y-saltos button:hover::after { opacity: 1; right: 11px; }',
      '.a11y-panel.a11y-v2 .a11y-saltos button.es-titulo { padding-left: 28px !important; font-size: 12.5px !important; }',
      '.a11y-panel.a11y-v2 .a11y-saltos button.es-titulo::before { content: ""; position: absolute; left: 15px; top: 50%; width: 5px; height: 5px; border-radius: 50%; background: color-mix(in srgb, var(--an) 60%, transparent); transform: translateY(-50%); }',
      '/* campos de texto con su botón pegado */',
      '.a11y-panel.a11y-v2 .a11y-llevar { gap: 0 !important; border: 1px solid var(--an-linea); border-radius: 999px; overflow: hidden; background: var(--an-fondo); transition: border-color .2s ease, box-shadow .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-llevar:focus-within { border-color: var(--an); box-shadow: 0 0 0 4px color-mix(in srgb, var(--an) 16%, transparent); }',
      '.a11y-panel.a11y-v2 .a11y-llevar input { border: 0 !important; border-radius: 0 !important; background: transparent !important; padding: 10px 14px !important; outline: none; }',
      '.a11y-panel.a11y-v2 .a11y-llevar button { border: 0 !important; border-radius: 999px !important; margin: 3px; background: var(--an-fuerte) !important; color: var(--an-sobre) !important; padding: 7px 14px !important; }',
      '.a11y-panel.a11y-v2 .a11y-guardados button { border-radius: 12px !important; }',
      '/* íconos de las filas un poco más finos y consistentes */',
      '.a11y-panel.a11y-v2 .a11y-fila .a11y-fila__ico { border-radius: 12px !important; background: color-mix(in srgb, var(--an) 12%, transparent) !important; }',
      '.a11y-panel.a11y-v2 .a11y-fila[aria-pressed="true"] .a11y-fila__ico { background: var(--an) !important; color: var(--an-sobre) !important; }',
      '@media (max-width: 360px) { .a11y-panel.a11y-v2 .a11y-grupo:not(.a11y-profiles):not(:has(.a11y-fila--ir)), .a11y-panel.a11y-v2 .a11y-profiles.a11y-grupo { grid-template-columns: 1fr; } }'
    ].join('\n');
    css += '\n' + [
      '/* ===== DISEÑO DEL MENÚ, parte 3: detalles finos y movimiento ===== */',
      '/* A. barras de nivel como cinta de película: riel grueso, perforaciones y una perilla que se desliza */',
      '.a11y-panel.a11y-v2 .a11y-linea { position: relative; transition: border-color .25s ease, box-shadow .25s ease; }',
      '.a11y-panel.a11y-v2 .a11y-linea:hover { border-color: color-mix(in srgb, var(--an) 45%, var(--an-linea)) !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea:focus-within { border-color: var(--an) !important; box-shadow: 0 0 0 3px color-mix(in srgb, var(--an) 16%, transparent); }',
      '.a11y-panel.a11y-v2 .a11y-linea__pista { --o: 8px; margin: 18px 4px 0 !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea__pista::before, .a11y-panel.a11y-v2 .a11y-linea__relleno { top: calc(var(--o) - 3px) !important; height: 6px !important; left: var(--o) !important; border-radius: 6px !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea__pista::before { right: var(--o) !important; background: color-mix(in srgb, var(--an-tinta) 11%, transparent) !important; box-shadow: inset 0 1px 2px var(--fa-sombra) !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea__relleno { right: auto !important; overflow: hidden; width: calc((100% - 2 * var(--o)) * var(--an-p, 0)) !important; background: repeating-linear-gradient(90deg, transparent 0 6px, color-mix(in srgb, var(--an-fondo) 60%, transparent) 6px 9px) center / 100% 2px no-repeat, linear-gradient(90deg, color-mix(in srgb, var(--an) 50%, var(--an-fondo)), var(--an)) !important; transition: width .45s cubic-bezier(.3,1.35,.5,1) !important; }',
      /* línea de Color: de gris (niebla) a vivo (tezontle / dorado), en los dos modos */
      '.a11y-panel.a11y-v2 .a11y-linea[data-linea="color"] .a11y-linea__pista::before { background: linear-gradient(90deg, var(--fa-suave), color-mix(in srgb, var(--an) 45%, var(--fa-suave)) 36%, var(--an) 68%, var(--fa-acento-2)) !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso i { width: 16px !important; height: 16px !important; border: 0 !important; background: transparent !important; box-shadow: none !important; transform: none !important; outline: none !important; position: relative; }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso i::before { content: ""; position: absolute; inset: 5px; border-radius: 50%; background: color-mix(in srgb, var(--an-tinta) 30%, transparent); transition: transform .2s ease, background .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso.es-pasado i::before { background: var(--an-fondo); }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso:hover i::before { transform: scale(1.7); background: var(--an); }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso span { font-size: 11.5px; color: var(--an-suave); transition: color .2s ease; }',
      '.a11y-panel.a11y-v2 .a11y-linea__paso[aria-checked="true"] span { color: var(--an) !important; font-weight: 700; }',
      '.a11y-panel.a11y-v2 .a11y-linea__pista::after { content: ""; position: absolute; z-index: 2; pointer-events: none; top: calc(var(--o) - 12px); left: calc(var(--o) + (100% - 2 * var(--o)) * var(--an-x, 0)); width: 24px; height: 24px; margin-left: -12px; box-sizing: border-box; border-radius: 50%; border: 3px solid var(--an); background: radial-gradient(circle, var(--an) 0 3.5px, var(--an-fondo) 4px); box-shadow: 0 4px 10px -2px var(--fa-sombra-fuerte), 0 0 0 5px color-mix(in srgb, var(--an) 15%, transparent); transition: left .45s cubic-bezier(.3,1.35,.5,1), box-shadow .2s ease; }',
      'html[data-mode="digital"] .a11y-panel.a11y-v2 .a11y-linea__pista::after { box-shadow: 0 0 0 5px color-mix(in srgb, var(--an) 18%, transparent), 0 0 18px color-mix(in srgb, var(--an) 75%, transparent); }',
      '.a11y-panel.a11y-v2 .a11y-linea__pista:has(:focus-visible)::after { box-shadow: 0 0 0 3px var(--an-fondo), 0 0 0 6px var(--an); }',
      'html.a11y-toque .a11y-panel.a11y-v2 .a11y-linea__pista { --o: 13px; }',
      'html.a11y-toque .a11y-panel.a11y-v2 .a11y-linea__paso i { width: 26px !important; height: 26px !important; } html.a11y-toque .a11y-panel.a11y-v2 .a11y-linea__paso i::before { inset: 9px; }',
      'html.a11y-toque .a11y-panel.a11y-v2 .a11y-linea__pista::after { width: 30px; height: 30px; margin-left: -15px; top: calc(var(--o) - 15px); }',
      '/* B. cada barra enseña en pequeño lo que cambia */',
      '.a11y-panel.a11y-v2 .a11y-linea__cab { align-items: center !important; justify-content: flex-start !important; }',
      '.a11y-panel.a11y-v2 .a11y-linea__val { margin-left: auto; }',
      '.a11y-panel.a11y-v2 .a11y-linea__cab::after { margin-left: auto; color: var(--an); flex: none; }',
      '.a11y-panel.a11y-v2 .a11y-linea:is([data-linea="texto"],[data-linea="espacio"],[data-linea="renglon"],[data-linea="ancho"]) .a11y-linea__val { margin-left: 10px; }',
      '.a11y-panel.a11y-v2 .a11y-linea[data-linea="texto"] .a11y-linea__cab::after { content: "Aa"; font-family: var(--font-display, var(--mm-serif, Georgia, serif)); font-weight: 700; line-height: 1; font-size: calc(11px + 9px * var(--an-x, 0)); transition: font-size .35s ease; }',
      '.a11y-panel.a11y-v2 .a11y-linea[data-linea="espacio"] .a11y-linea__cab::after { content: "ABC"; font-weight: 700; font-size: 11px; line-height: 1; letter-spacing: calc(.5px + 4px * var(--an-x, 0)) !important; transition: letter-spacing .35s ease; }',
      '.a11y-panel.a11y-v2 .a11y-linea[data-linea="renglon"] .a11y-linea__cab::after { content: ""; width: 18px; height: 16px; background: repeating-linear-gradient(180deg, currentColor 0 2px, transparent 2px calc(4px + 3px * var(--an-x, 0))); }',
      '.a11y-panel.a11y-v2 .a11y-linea[data-linea="ancho"] .a11y-linea__cab::after { content: ""; height: 14px; width: calc(28px - 14px * var(--an-x, 0)); background: repeating-linear-gradient(180deg, currentColor 0 2px, transparent 2px 6px); transition: width .35s ease; }',
      '/* C. pie y encabezado con más presencia */',
      '.a11y-panel.a11y-v2 .a11y-titulo::before { box-shadow: inset 0 0 0 3px var(--an-fondo), inset 0 0 0 4px color-mix(in srgb, var(--an) 35%, transparent); }',
      '.a11y-panel.a11y-v2 .a11y-pie { box-shadow: 0 -10px 18px -16px var(--fa-sombra-fuerte); }',
      '@keyframes a11y-sube { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: none; } }',
      '@keyframes a11y-pop { 0% { transform: scale(.72); } 60% { transform: scale(1.08); } 100% { transform: none; } }',
      '@keyframes a11y-onda { from { box-shadow: 0 0 0 0 color-mix(in srgb, var(--an) 55%, transparent); } to { box-shadow: 0 0 0 14px transparent; } }',
      '@keyframes a11y-brillo { from { transform: translateX(-100%); } to { transform: translateX(100%); } }',
      '@keyframes a11y-rollo { from { background-position: -96px 0; } to { background-position: 0 0; } }',
      '@keyframes a11y-sello { from { transform: rotate(-120deg) scale(.6); opacity: 0; } to { transform: none; opacity: 1; } }',
      '@media (prefers-reduced-motion: no-preference) {',
      '/* D. al cambiar de pestaña, el contenido entra en cascada */',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) > * { animation: a11y-sube .42s cubic-bezier(.2,.7,.2,1) backwards; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) > :nth-child(2) { animation-delay: .06s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) > :nth-child(3) { animation-delay: .12s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) > :nth-child(4) { animation-delay: .18s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) > :nth-child(n+5) { animation-delay: .24s; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) .a11y-grupo > .a11y-fila { animation: a11y-sube .4s cubic-bezier(.2,.7,.2,1) backwards; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) .a11y-grupo > .a11y-fila:nth-child(2) { animation-delay: .05s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) .a11y-grupo > .a11y-fila:nth-child(3) { animation-delay: .1s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) .a11y-grupo > .a11y-fila:nth-child(4) { animation-delay: .15s; } html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-seccion:not([hidden]) .a11y-grupo > .a11y-fila:nth-child(n+5) { animation-delay: .2s; }',
      '/* E. al encender algo: onda en el interruptor, el ícono salta y la tarjeta destella */',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-fila.es-latido { animation: a11y-onda .6s ease-out !important; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-fila.es-latido .a11y-fila__fin { animation: a11y-onda .6s ease-out; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-fila.es-latido .a11y-fila__ico { animation: a11y-pop .45s cubic-bezier(.3,1.5,.5,1); }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-profiles .a11y-fila.es-latido::after { animation: a11y-pop .45s cubic-bezier(.3,1.5,.5,1); }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-chip.es-latido { animation: a11y-pop .38s cubic-bezier(.3,1.5,.5,1); }',
      '/* F. al mover una barra: la pastilla rebota y un brillo recorre la cinta */',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-linea.es-cambio .a11y-linea__val { animation: a11y-pop .45s cubic-bezier(.3,1.5,.5,1); }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel .a11y-linea.es-cambio .a11y-linea__relleno::after { content: ""; position: absolute; inset: 0; background: linear-gradient(90deg, transparent, color-mix(in srgb, var(--fa-claro) 75%, transparent), transparent); animation: a11y-brillo .7s ease-out both; }',
      '/* G. al abrir: la cinta del encabezado avanza y el sello gira a su lugar; el ícono de la pestaña elegida salta */',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.a11y-v2.open .a11y-header::before { animation: a11y-rollo 1.1s cubic-bezier(.2,.7,.2,1); }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.a11y-v2.open .a11y-titulo::before { animation: a11y-sello .7s .1s cubic-bezier(.3,1.3,.5,1) backwards; }',
      'html:not(.a11y-anim-pocas):not(.a11y-anim-nada) .a11y-panel.open .a11y-tab[aria-selected="true"] svg { animation: a11y-pop .4s cubic-bezier(.3,1.5,.5,1); }',
      'html.a11y-silencio .a11y-seccion[data-seccion="sonido"] .a11y-lineas { opacity: .5; }',
      '.a11y-nota--sonido { margin-top: 4px; }',
      '}'
    ].join('\n');
    var s = document.createElement('style');
    s.id = 'focine-a11y-css';
    s.textContent = css;
    document.head.appendChild(s);
  }

  /* Filtros de daltonismo (si la página no los trae) */
  function filtrosDaltonismo() {
    if ($('cb-protanopia') || !document.body) return;
    var m = {
      protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
      deuteranopia: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
      tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
      achromatopsia: '0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0'
    };
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>';
    for (var id in m) svg += '<filter id="cb-' + id + '" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="' + m[id] + '"/></filter>';
    var c = document.createElement('div');
    c.innerHTML = svg + '</defs></svg>';
    document.body.appendChild(c.firstChild);
  }

  /* ---------- 4. APLICAR A LA PÁGINA ---------- */
  var CLASES = ['a11y-contraste-alto', 'a11y-dark', 'a11y-zoom', 'a11y-texto-1', 'a11y-texto-2', 'a11y-texto-3',
    'a11y-espaciado', 'a11y-espaciado-2', 'a11y-renglon-1', 'a11y-renglon-2', 'a11y-resaltado', 'a11y-audio-hint',
    'a11y-font-opendyslexic', 'a11y-font-sans', 'a11y-font-serif', 'a11y-cursor-grande', 'a11y-cursor-extragrande',
    'a11y-enlaces', 'a11y-guia-regla', 'a11y-guia-mascara', 'a11y-toque', 'a11y-silencio', 'a11y-sin-adornos',
    'a11y-anim-media', 'a11y-anim-pocas', 'a11y-anim-nada',
    'a11y-ancho-1', 'a11y-ancho-2', 'a11y-tema-crema', 'a11y-tema-amarillo', 'a11y-tema-azul', 'a11y-lupa',
    'a11y-boton-izq', 'a11y-boton-der', 'a11y-boton-grande', 'a11y-pasos',
    'a11y-barrido', 'a11y-grosor', 'a11y-tinte-amarillo', 'a11y-tinte-verde', 'a11y-tinte-azul', 'a11y-tinte-rosa'];
  function clasesActivas() {
    var s = estado, c = [];
    function si(n, v) { if (v) c.push(n); }
    si('a11y-contraste-alto', s.contrasteAlto); si('a11y-dark', s.contrasteOscuro);
    si('a11y-zoom', s.texto > 0); si('a11y-texto-' + s.texto, s.texto > 0);
    si('a11y-espaciado', s.espacio > 0); si('a11y-espaciado-2', s.espacio > 1);
    si('a11y-renglon-' + s.renglon, s.renglon > 0);
    si('a11y-resaltado', s.resaltado); si('a11y-audio-hint', s.audio);
    si('a11y-font-' + s.font, s.font !== 'default');
    si('a11y-cursor-' + s.cursor, s.cursor !== 'normal');
    si('a11y-enlaces', s.enlaces); si('a11y-guia-' + s.guia, s.guia !== 'no');
    si('a11y-toque', s.toque); si('a11y-silencio', s.silencio); si('a11y-sin-adornos', s.decorativas);
    si('a11y-anim-' + nivel, nivel !== 'max');
    si('a11y-ancho-' + s.ancho, s.ancho > 0); si('a11y-tema-' + s.tema, s.tema !== 'no'); si('a11y-lupa', s.lupa);
    si('a11y-barrido', s.barrido); si('a11y-grosor', s.grosor); si('a11y-tinte-' + s.tinte, s.tinte !== 'ocre');
    si('a11y-boton-' + s.boton, s.boton !== 'auto'); si('a11y-boton-grande', s.botonGrande); si('a11y-pasos', s.pasos);
    return c;
  }
  function filtro() {
    var s = estado, f = [];
    if (s.colorBlind !== 'none') { filtrosDaltonismo(); if ($('cb-' + s.colorBlind)) f.push('url(#cb-' + s.colorBlind + ')'); }
    if (s.contrasteAlto) f.push('contrast(1.3)');
    if (s.color === 'alta') f.push('saturate(1.65)');
    if (s.color === 'baja') f.push('saturate(0.45)');
    if (s.color === 'grises') f.push('grayscale(1)');
    return f.join(' ');
  }
  /* FILTRO PIEZA POR PIEZA EN LA SALA 3D (daltonismo, contraste, saturación, grises en la interfaz).
     No se filtra toda la página (en teléfonos trababa la sala): se marca con data-a11y-f cada pieza de la
     interfaz (encabezado, barras, botones, mapa, joystick, Mar, menús). Si una pieza tiene dentro paneles de
     vidrio esmerilado (backdrop-filter), el filtro baja a sus hijos: un filtro en el contenedor le quitaría
     el desenfoque al vidrio. Fuera quedan la escena 3D y la ficha (tienen su propio filtro), la pantalla de
     carga y las cortinas animadas de pantalla completa (solo decorado). */
  var FILTRO_FUERA = 'a-scene, .mm-overlay, .a11y-lectura, .a11y-guia, script, style, template, link, svg, #carga, .pp-telon, .pp-iris, .pp-barrido, .pp-cambio, .pp-lluvia-picado, .mm-cine, .mm-pelicula, .mm-boleto-velo';
  var piezasObs = null, piezasT = 0;
  function conVidrio(el) {
    var cs = getComputedStyle(el), b = cs.backdropFilter || cs.webkitBackdropFilter;
    return !!b && b !== 'none';
  }
  function marcarPiezas() {
    piezasT = 0;
    filtrosDaltonismo();                                     /* que el filtro exista antes de pintar con él */
    Array.prototype.forEach.call(document.querySelectorAll('[data-a11y-f]'), function (e) { e.removeAttribute('data-a11y-f'); });
    if (!html.classList.contains('a11y-con-filtro') || !document.body) return;
    var vidrios = [], conVidrioDentro = [];
    Array.prototype.forEach.call(document.body.children, function (c) {
      if (c.matches(FILTRO_FUERA)) return;
      if (conVidrio(c)) vidrios.push(c);
      Array.prototype.forEach.call(c.getElementsByTagName('*'), function (e) { if (e.namespaceURI === 'http://www.w3.org/1999/xhtml' && conVidrio(e)) vidrios.push(e); });
    });
    vidrios.forEach(function (v) { for (var p = v.parentElement; p && p !== document.body; p = p.parentElement) if (conVidrioDentro.indexOf(p) < 0) conVidrioDentro.push(p); });
    function marcar(el) {
      if (el.matches(FILTRO_FUERA)) return;
      if (vidrios.indexOf(el) >= 0 || conVidrioDentro.indexOf(el) < 0) { el.setAttribute('data-a11y-f', ''); return; }
      Array.prototype.forEach.call(el.children, marcar);
    }
    Array.prototype.forEach.call(document.body.children, marcar);
  }
  /* marcar solo las piezas que acaban de entrar */
  var nuevasPiezas = [], nuevasT = 0, todoT = 0;
  /* QUÉ LLEVA VIDRIO, SIN PREGUNTARLE AL NAVEGADOR: se leen una vez las hojas de estilo y se juntan los selectores
     que ponen backdrop-filter. Comparar contra esa lista (matches) no obliga a recalcular estilos; getComputedStyle
     sí, y con la página cambiando al caminar daba picos de ~14 ms. Se vuelve a leer si llegan hojas nuevas. */
  var selVidrioC = null, selVidrioN = -1, selVidrioFrag = null;
  function selVidrio() {
    var n = document.styleSheets.length;
    if (selVidrioC !== null && n === selVidrioN) return selVidrioC;
    /* dic. 2026: si solo llegaron hojas nuevas al final (lo normal: un globo o un aviso que trae sus estilos),
       se leen SOLO esas; y los selectores se validan contra un fragmento vacío, no buscando en toda la página.
       Antes se releía todo al llegar una hoja y daba picos de ~15 ms al caminar («marcarNuevas»). */
    var desde = (selVidrioC !== null && n > selVidrioN) ? selVidrioN : 0;
    selVidrioN = n;
    var lista = desde ? (selVidrioC ? [selVidrioC] : []) : [];
    var vacio = selVidrioFrag || (selVidrioFrag = document.createDocumentFragment());
    function recorrer(reglas) {
      for (var i = 0; i < reglas.length; i++) {
        var r = reglas[i];
        if (r.cssRules && !r.selectorText) { try { recorrer(r.cssRules); } catch (e) {} continue; }   /* @media, @supports */
        if (!r.style || !r.selectorText) continue;
        var b = r.style.backdropFilter || r.style.webkitBackdropFilter || r.style.getPropertyValue('backdrop-filter') || r.style.getPropertyValue('-webkit-backdrop-filter');
        if (!b || b === 'none') continue;
        r.selectorText.split(',').forEach(function (x) {
          x = x.replace(/::?(before|after|backdrop|marker|placeholder|selection)\b.*$/i, '').trim();   /* el vidrio de un ::before cuenta para su dueño */
          if (!x) return;
          try { vacio.querySelector(x); lista.push(x); } catch (e) {}                               /* solo selectores que el navegador entiende */
        });
      }
    }
    for (var k = desde; k < n; k++) { try { recorrer(document.styleSheets[k].cssRules || []); } catch (e) {} }   /* hojas de otro dominio: no se pueden leer */
    selVidrioC = lista.join(',');
    return selVidrioC;
  }
  function vidrioRapido(el) {
    if (el.style && (el.style.backdropFilter || el.style.webkitBackdropFilter)) return true;
    var sel = selVidrio(); if (!sel) return false;
    try { return el.matches(sel); } catch (e) { return conVidrio(el); }
  }
  function vidrioDentro(el) {
    if (vidrioRapido(el)) return true;
    var sel = selVidrio();
    try { if (sel && el.querySelector(sel)) return true; } catch (e) { return null; }
    if (el.querySelector('[style*="backdrop-filter"]')) return true;
    return false;
  }
  function marcarNuevas() {
    nuevasT = 0;
    var lista = nuevasPiezas; nuevasPiezas = [];
    if (!html.classList.contains('a11y-con-filtro') || piezasT) return;
    var completo = false;
    lista.forEach(function (n) {
      if (completo || !n.isConnected || n.hasAttribute('data-a11y-f')) return;
      if (n.closest(FILTRO_FUERA)) return;
      if (n.parentElement && n.parentElement.closest('[data-a11y-f]')) {
        /* ya lo filtra la pieza que lo contiene; solo si trae vidrio esmerilado hay que reacomodar (casi nunca) */
        if (vidrioRapido(n)) completo = true;
        return;
      }
      /* su contenedor no está filtrado (es la página o un contenedor con vidrio): la pieza nueva lleva el filtro,
         o, si trae vidrio dentro, lo llevan sus partes */
      var v = vidrioDentro(n);
      if (v === null) { completo = true; return; }
      if (!v || vidrioRapido(n)) { n.setAttribute('data-a11y-f', ''); return; }
      completo = true;
    });
    if (completo && !todoT) todoT = (window.requestIdleCallback || setTimeout)(function () { todoT = 0; marcarPiezas(); }, { timeout: 600 });
  }
  /* Chrome en Android a veces no vuelve a pintar una pieza cuando su filtro cambia en vivo (sobre todo la
     primera vez, cuando los filtros de color se acaban de crear): se le quita y se le vuelve a poner la marca
     en el siguiente cuadro para obligarlo a repintar. Así el cambio se ve al momento, sin recargar. */
  /* dic. 2026: ya no se toca el estilo propio de cada pieza (antes se le ponía «filter: none» y luego se le
     regresaba su valor: los colores parpadeaban y, si la pieza cambiaba su propio filtro en esos dos cuadros
     —un desenfoque de entrada, un aviso que se desvanece—, se le regresaba el valor viejo y se quedaba mal). Ahora
     una clase en <html> cambia el filtro por uno que se ve idéntico, y se quita dos cuadros después. */
  var repintaT = 0;
  function repintarPiezas() {
    if (!document.body) return;
    if (repintaT) cancelAnimationFrame(repintaT);
    html.classList.add('a11y-repinta');
    void html.offsetWidth;                                   /* fuerza el recálculo con el filtro equivalente */
    repintaT = requestAnimationFrame(function () { repintaT = requestAnimationFrame(function () {
      repintaT = 0;
      html.classList.remove('a11y-repinta');
      Array.prototype.forEach.call(document.querySelectorAll('[data-a11y-r]'), function (e) { e.removeAttribute('data-a11y-r'); });
    }); });
  }
  window.addEventListener('orientationchange', function () { if (html.classList.contains('a11y-con-filtro')) setTimeout(repintarPiezas, 400); });
  /* cambio = el filtro de color es otro que el que ya estaba. Si no cambió (quitar el sonido, mover un volumen,
     cambiar la letra…) no se vuelve a marcar ni a repintar nada: las piezas ya tienen su filtro correcto. */
  function filtroPorPiezas(cambio) {
    var on = html.classList.contains('a11y-con-filtro');
    if (!on) {
      if (piezasObs) { piezasObs.disconnect(); piezasObs = null; }
      if (cambio) {
        Array.prototype.forEach.call(document.querySelectorAll('[data-a11y-f]'), function (e) { e.setAttribute('data-a11y-r', ''); });   /* las que tenían filtro se repintan sin él */
        marcarPiezas(); repintarPiezas();
      }
      return;
    }
    if (!document.body) { document.addEventListener('DOMContentLoaded', function () { filtroPorPiezas(true); }, { once: true }); return; }
    if (cambio || !piezasObs) marcarPiezas();
    if (cambio) { repintarPiezas(); setTimeout(repintarPiezas, 450); }
    if (!piezasObs && window.MutationObserver) {
      /* cuando aparecen piezas nuevas (avisos, menús, la mariposa, los chips de Mar) se marca SOLO lo nuevo,
         antes de que se pinte (así nunca se ve un instante sin filtro). Antes se revisaba toda la página cada
         vez, y al caminar eso daba tirones de 20–36 ms («espera marcarPiezas»). Lo que sale no necesita nada. */
      piezasObs = new MutationObserver(function (lista) {
        for (var i = 0; i < lista.length; i++) {
          var m = lista[i], t = m.target;
          if (t.closest && t.closest('a-scene')) continue;
          for (var k = 0; k < m.addedNodes.length; k++) if (m.addedNodes[k].nodeType === 1) nuevasPiezas.push(m.addedNodes[k]);
        }
        if (nuevasPiezas.length && !nuevasT) nuevasT = requestAnimationFrame(marcarNuevas);
      });
      piezasObs.observe(document.body, { childList: true, subtree: true });
    }
  }
  /* ======================================================================
     COLORES A TU GUSTO (pestaña Ver → rueda de colores)
     Gira el tono de las VARIABLES DE COLOR de la página (beige, ocre, turquesa del modo Digital, los colores
     de Mar, de la sala y de este menú) para que el color principal sea el que elegiste en la rueda. Se aplica
     a todo, en modo Antiguo y en Digital (cada modo con su propio giro). Las fotos, los videos y la escena 3D
     no cambian. No se usa junto con los filtros de daltonismo ni con el contraste alto.
     ====================================================================== */
  var NOMBRES_TONO = [[15, 'Rojo'], [40, 'Tierra'], [52, 'Ocre'], [68, 'Amarillo'], [100, 'Lima'], [150, 'Verde'], [185, 'Jade'], [215, 'Cielo'], [248, 'Azul'], [282, 'Índigo'], [318, 'Uva'], [346, 'Rosa'], [360, 'Rojo']];
  function nombreTono(h) { for (var i = 0; i < NOMBRES_TONO.length; i++) if (h < NOMBRES_TONO[i][0]) return NOMBRES_TONO[i][1]; return 'Rojo'; }
  function tonoActivo() { return estado.tono >= 0 && estado.tema === 'no' && estado.colorBlind === 'none' && !estado.contrasteAlto; }
  function aHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var M = Math.max(r, g, b), m = Math.min(r, g, b), h = 0, s = 0, l = (M + m) / 2, d = M - m;
    if (d) { s = l > 0.5 ? d / (2 - M - m) : d / (M + m); h = M === r ? (g - b) / d + (g < b ? 6 : 0) : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; }
    return [h, s, l];
  }
  function aRgb(h, s, l) {
    h = ((h % 360) + 360) % 360 / 360;
    function f(p, q, t) { if (t < 0) t += 1; if (t > 1) t -= 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; }
    if (!s) return [l * 255, l * 255, l * 255];
    var q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
    return [f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255];
  }
  function leerColor(t) {
    var m, a = 1;
    if ((m = t.match(/^#([0-9a-f]{3,8})$/i))) {
      var x = m[1]; if (x.length === 3 || x.length === 4) x = x.split('').map(function (c) { return c + c; }).join('');
      if (x.length !== 6 && x.length !== 8) return null;
      return [parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16), x.length === 8 ? parseInt(x.slice(6, 8), 16) / 255 : 1];
    }
    if ((m = t.match(/^rgba?\(([^)]*)\)$/i))) {
      var n = m[1].replace(/[,/]/g, ' ').trim().split(/\s+/);
      if (n.length < 3) return null;
      var v = n.map(function (k) { return /%$/.test(k) ? parseFloat(k) * 2.55 : parseFloat(k); });
      if (n[3] != null) a = /%$/.test(n[3]) ? parseFloat(n[3]) / 100 : parseFloat(n[3]);
      return isNaN(v[0] + v[1] + v[2]) ? null : [v[0], v[1], v[2], isNaN(a) ? 1 : a];
    }
    if ((m = t.match(/^hsla?\(([^)]*)\)$/i))) {
      var hs = m[1].replace(/[,/]/g, ' ').trim().split(/\s+/);
      if (hs.length < 3) return null;
      var rgb = aRgb(parseFloat(hs[0]), parseFloat(hs[1]) / 100, parseFloat(hs[2]) / 100);
      if (hs[3] != null) a = /%$/.test(hs[3]) ? parseFloat(hs[3]) / 100 : parseFloat(hs[3]);
      return [rgb[0], rgb[1], rgb[2], isNaN(a) ? 1 : a];
    }
    return null;
  }
  var RX_COLOR = /#[0-9a-f]{3,8}\b|rgba?\([^()]*\)|hsla?\([^()]*\)/gi;
  function girarValor(val, delta) {
    return val.replace(RX_COLOR, function (t) {
      var c = leerColor(t); if (!c) return t;
      var h = aHsl(c[0], c[1], c[2]); if (h[1] < 0.06) return t;              /* grises, blancos y negros se quedan */
      var r = aRgb(h[0] + delta, h[1], h[2]);
      return 'rgb(' + Math.round(r[0]) + ' ' + Math.round(r[1]) + ' ' + Math.round(r[2]) + (c[3] < 1 ? ' / ' + (+c[3].toFixed(3)) : '') + ')';
    });
  }
  var tonoEstilo = null, tonoCache = null, tonoCacheN = -1, tonoClave = '', tonoObs = null, tonoT = 0;
  /* reúne (una vez) las variables de color de las reglas de :root y html, con su @media si lo tienen */
  function variablesDeColor() {
    var n = document.styleSheets.length;
    if (tonoCache && tonoCacheN === n) return tonoCache;
    var lista = [];
    function recorrer(reglas, media) {
      for (var i = 0; i < reglas.length; i++) {
        var r = reglas[i];
        if (r.cssRules && r.media && r.type === 4) { recorrer(r.cssRules, (media ? media + ' and ' : '') + r.media.mediaText); continue; }
        if (!r.style || !r.selectorText) continue;
        /* el contraste alto y el «fondo para leer» se respetan tal cual (se mira fuera de los :not(…)) */
        var sinNot = r.selectorText.replace(/:not\((?:[^()]|\([^()]*\))*\)/g, '');
        if (/contraste|a11y-tema-|a11y-dark/.test(sinNot)) continue;
        var sels = r.selectorText.split(/,(?![^(]*\))/).map(function (x) { return x.trim(); });
        var decl = [];
        for (var k = 0; k < r.style.length; k++) {
          var prop = r.style[k]; if (prop.indexOf('--') !== 0) continue;
          var val = r.style.getPropertyValue(prop);
          if (RX_COLOR.test(val)) decl.push([prop, val]);
          RX_COLOR.lastIndex = 0;
        }
        if (decl.length) lista.push({ sels: sels, media: media, decl: decl });
      }
    }
    Array.prototype.forEach.call(document.styleSheets, function (h) {
      if (h.ownerNode && h.ownerNode.id === 'a11y-tono') return;
      var rr; try { rr = h.cssRules; } catch (e) { return; }             /* hojas de otro dominio (fuentes): se saltan */
      if (rr) recorrer(rr, '');
    });
    tonoCache = lista; tonoCacheN = n;
    return lista;
  }
  /* tono del color principal ORIGINAL del modo actual (ocre en Antiguo, turquesa en Digital) */
  function tonoBase() {
    var i = document.createElement('i'); i.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;color:var(--fa-acento, var(--accent-0, #a9762f))';
    (document.body || html).appendChild(i);
    var c = leerColor(getComputedStyle(i).color.replace(/\s+/g, ' ')); i.remove();
    return c ? aHsl(c[0], c[1], c[2])[0] : 40;
  }
  /* :root{…} → :root.a11y-tono{…} · html[data-mode] .x{…} → html[data-mode].a11y-tono .x{…} · .x{…} → html.a11y-tono .x{…}
     (cada regla gana sobre su original y se conserva el orden entre modos) */
  function selTono(x) {
    var m = x.match(/^(:root|html)((?:[.\[:#][^\s>+~(]*(?:\((?:[^()]|\([^()]*\))*\))?)*)(.*)$/);
    if (m) return m[1] + m[2] + '.a11y-tono' + m[3];
    return 'html.a11y-tono ' + x;
  }
  function aplicarTono(forzar) {
    if (!tonoActivo()) {
      if (tonoEstilo) { tonoEstilo.remove(); tonoEstilo = null; }
      if (tonoObs) { tonoObs.disconnect(); tonoObs = null; }
      if (tonoClave) avisar('focine-tono', { tono: -1 });
      tonoClave = ''; html.classList.remove('a11y-tono');
      return;
    }
    var modo = html.getAttribute('data-mode') || '', clave = estado.tono + '|' + modo + '|' + document.styleSheets.length;
    if (!forzar && clave === tonoClave && tonoEstilo) return;
    tonoClave = clave;
    if (tonoEstilo) tonoEstilo.disabled = true;
    html.classList.remove('a11y-tono');
    var delta = estado.tono - tonoBase();
    var css = variablesDeColor().map(function (r) {
      var cuerpo = r.decl.map(function (d) { return d[0] + ':' + girarValor(d[1], delta); }).join(';');
      var regla = r.sels.map(selTono).join(',') + '{' + cuerpo + '}';
      return r.media ? '@media ' + r.media + '{' + regla + '}' : regla;
    }).join('\n');
    if (!tonoEstilo) { tonoEstilo = document.createElement('style'); tonoEstilo.id = 'a11y-tono'; (document.head || html).appendChild(tonoEstilo); }
    tonoEstilo.textContent = css; tonoEstilo.disabled = false;
    html.classList.add('a11y-tono');
    avisar('focine-tono', { tono: estado.tono });
    if (!tonoObs && window.MutationObserver) {
      /* al cambiar de modo (Antiguo/Digital) o cuando llegan estilos nuevos (Mar, la sala), se vuelve a calcular */
      tonoObs = new MutationObserver(function (l) {
        var ok = l.some(function (m) { return m.type === 'attributes' ? m.attributeName === 'data-mode' : Array.prototype.some.call(m.addedNodes, function (n) { return (n.tagName === 'STYLE' && n.id !== 'a11y-tono') || n.tagName === 'LINK'; }); });
        if (ok) { clearTimeout(tonoT); tonoT = setTimeout(function () { aplicarTono(true); }, 120); }
      });
      tonoObs.observe(html, { attributes: true, attributeFilter: ['data-mode'] });
      if (document.head) tonoObs.observe(document.head, { childList: true });
    }
  }
  window.addEventListener('load', function () { if (tonoActivo()) aplicarTono(true); });
  function tonoLibre() { return estado.colorBlind === 'none' && !estado.contrasteAlto; }
  function pintarRueda() {
    var libre = tonoLibre(), h = estado.tono;
    Array.prototype.forEach.call(document.querySelectorAll('.a11y-rueda-bloque'), function (c) {
      var w = c.querySelector('.a11y-rueda'), n = c.querySelector('.a11y-rueda-nombre'), nota = c.querySelector('.a11y-rueda-nota');
      c.classList.toggle('es-inactiva', !libre);
      w.setAttribute('aria-disabled', libre ? 'false' : 'true');
      var mostrar = h >= 0 ? h : Math.round(tonoBase());
      w.style.setProperty('--tono', mostrar + 'deg');
      w.setAttribute('aria-valuenow', String(mostrar));
      w.setAttribute('aria-valuetext', h >= 0 ? nombreTono(h) : 'Colores originales');
      n.textContent = !libre ? 'No disponible ahora' : h >= 0 ? nombreTono(h) : 'Colores originales';
      nota.textContent = !libre ? (estado.colorBlind !== 'none' ? 'Apaga los filtros de daltonismo para elegir tus propios colores: los dos juntos cambiarían los colores dos veces.' : 'Apaga el contraste alto para elegir tus propios colores.')
        : 'Gira la rueda para cambiar el beige, el ocre y todos los colores de la página por otro tono, en modo Antiguo y en Digital. Las fotos no cambian.';
      Array.prototype.forEach.call(c.querySelectorAll('[data-tono]'), function (b) { var t = parseInt(b.getAttribute('data-tono'), 10); b.disabled = !libre; b.setAttribute('aria-pressed', String(t === h)); });
    });
  }
  var filtroEnSala = null;                                   /* el filtro que ya tienen las piezas de la sala */
  function aplicar() {
    var c = clasesActivas(), f = filtro();
    CLASES.forEach(function (n) { html.classList.toggle(n, c.indexOf(n) >= 0); });
    /* FILTROS DE COLOR (daltonismo, contraste, saturación, grises).
       En la sala 3D ya no se le ponen a TODA la página: en teléfonos, filtrar a la vez el 3D y todas las
       capas de la interfaz era demasiado trabajo y la sala se trababa (no abría la ficha de las fotos).
       Ahí el filtro va solo a la escena 3D y a la ficha, cada una por separado. */
    if (html.classList.contains('a11y-en-sala')) {
      var cambioF = f !== filtroEnSala; filtroEnSala = f;
      html.style.filter = ''; html.style.setProperty('--a11y-filtro', f || 'none'); html.classList.toggle('a11y-con-filtro', !!f); filtroPorPiezas(cambioF);
    }
    else { filtroEnSala = null; html.style.filter = f; }
    html.setAttribute('data-animaciones', nivel);
    html.setAttribute('data-a11y-tiempo', String(estado.tiempo));
    aplicarTono();
    barridoAlDia();
    try { localStorage.setItem(CLAVE_PINTADO, JSON.stringify({ c: c, f: f, a: nivel })); } catch (e) { }
    if (estado.silencio) Array.prototype.forEach.call(document.querySelectorAll('audio[autoplay], video[autoplay]'), function (m) { m.muted = true; });
    aplicarSonido();
    guiaAlDia();
  }
  /* SONIDO POR TIPO: cada volumen va a su canal del administrador de sonido (audio.js) y el de
     testimonios, además, a los <audio> y <video> de la página. Todo se multiplica por el volumen general. */
  var NIVEL_VOL = [0, 0.25, 0.5, 0.75, 1];
  function vol(k) { return NIVEL_VOL[estado[k]] == null ? 1 : NIVEL_VOL[estado[k]]; }
  function volMedio(m) {
    if (!m || m.hasAttribute('data-sin-volumen-a11y')) return;
    /* si alguien más le puso volumen (la sala, el reproductor), ese valor pasa a ser su base */
    if (m.__a11yVolPuesto == null || Math.abs(m.volume - m.__a11yVolPuesto) > 0.002) m.__a11yVolBase = m.volume;
    var v = Math.max(0, Math.min(1, m.__a11yVolBase * vol('volGeneral') * vol('volVoces')));
    m.__a11yVolPuesto = v;
    if (Math.abs(m.volume - v) > 0.002) try { m.volume = v; } catch (e) { }
  }
  function aplicarSonido() {
    var FA = window.FocineAudio, g = vol('volGeneral');
    if (FA && FA.volumen) {
      FA.volumen('ambiente', g * vol('volAmbiente'), 0.15);
      FA.volumen('musica', g * vol('volMusica'), 0.15);
      FA.volumen('sfx', g * vol('volEfectos'), 0.15);
      FA.volumen('ui', g * vol('volAvisos'), 0.15);
      FA.volumen('voz', g * vol('volVoces'), 0.15);
    }
    Array.prototype.forEach.call(document.querySelectorAll('audio, video'), volMedio);
  }
  document.addEventListener('play', function (e) { if (e.target && /^(AUDIO|VIDEO)$/.test(e.target.tagName)) volMedio(e.target); }, true);
  function guardar() {
    try { localStorage.setItem(CLAVE, JSON.stringify(estado)); } catch (e) { }
  }
  function avisar(nombre, detalle) {
    try { document.dispatchEvent(new CustomEvent(nombre, { detail: detalle })); } catch (e) { }
  }
  /* Punto único por donde pasa cualquier cambio */
  var nivelAvisado = null;
  function refrescar(opc) {
    opc = opc || {};
    ordenar(estado);
    aplicar();
    pintar();
    if (opc.guardar !== false) guardar();
    avisar('focine-a11y', { estado: copia(estado), animaciones: nivel });
    if (nivelAvisado !== nivel || opc.forzarAnim) { nivelAvisado = nivel; avisar('focine-animaciones', { nivel: nivel }); }
  }
  function ponerNivel(n, guardarlo) {
    if (NIVELES.indexOf(n) < 0) return;
    nivel = n;
    if (guardarlo !== false) { try { localStorage.setItem(CLAVE_ANIM, n); } catch (e) { } }
  }

  /* ---------- 5. AJUSTES ACTIVOS (resumen con ✕) ---------- */
  function enSala() { return !!document.querySelector('a-scene'); }
  function activos() {
    var s = estado, l = [];
    function mas(txt, quitar) { l.push({ txt: txt, quitar: quitar }); }
    Object.keys(INTERRUPTORES).forEach(function (k) {
      if (!s[k] || (SOLO_SALA.indexOf(k) >= 0 && !enSala()) || (k === 'pasos' && html.classList.contains('mm-en-guiado'))) return;
      mas(INTERRUPTORES[k], function () { estado[k] = false; });
    });
    if (s.calidad !== 'auto') mas((enSala() ? 'Calidad de la sala: ' : 'Calidad del museo: ') + NOMBRES.calidad[s.calidad], function () { estado.calidad = 'auto'; });
    LINEAS.forEach(function (ln) {
      var v = valorLinea(ln.id);
      if (v === inicialLinea(ln.id) || (ln.sala && !enSala())) return;
      mas(ln.titulo + ': ' + ln.ops[indiceLinea(ln)][1], function () { if (ln.voz) vozPoner(ln.voz, 1); else if (ln.id === 'anim') ponerNivel(ANIM_INICIAL); else estado[ln.id] = BASE[ln.id]; });
    });
    if (s.font !== 'default') mas('Tipografía: ' + NOMBRES.font[s.font], function () { estado.font = 'default'; });
    if (s.cursor !== 'normal') mas('Cursor: ' + NOMBRES.cursor[s.cursor], function () { estado.cursor = 'normal'; });
    if (s.tono >= 0) mas('Colores: ' + nombreTono(s.tono), function () { estado.tono = -1; });
    if (s.colorBlind !== 'none') mas('Daltonismo: ' + NOMBRES.colorBlind[s.colorBlind], function () { estado.colorBlind = 'none'; });
    if (s.guia !== 'no') mas('Guía de lectura: ' + NOMBRES.guia[s.guia], function () { estado.guia = 'no'; });
    if (s.tema !== 'no') mas('Fondo para leer: ' + NOMBRES.tema[s.tema], function () { estado.tema = 'no'; });
    return l;
  }

  /* ---------- 6. PINTAR EL MENÚ ---------- */
  function hayPortadaSonido() { return !!(window.FocineSonidoPortada || document.querySelector('script[src*="portada-wow"]')); }
  function pintarSonidoPortada() {
    var SP = window.FocineSonidoPortada, on = !!(SP && SP.activo());
    todos('.a11y-panel [data-sonido-portada]', function (b) { pres(b, on); b.disabled = !SP; });
  }
  document.addEventListener('focine-sonido', pintarSonidoPortada);
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('.a11y-panel [data-sonido-portada]');
    if (!b || !window.FocineSonidoPortada) return;
    var on = window.FocineSonidoPortada.alternar();
    pres(b, on); decir('Sonidos de la portada' + (on ? ': activados' : ': desactivados'));
  });
  function pres(el, on) {
    if (!el) return;
    var antes = el.getAttribute('aria-pressed'), v = on ? 'true' : 'false';
    el.setAttribute('aria-pressed', v);
    if (on && antes === 'false' && el.closest('.a11y-panel.open')) latir(el, 'es-latido');   // se acaba de encender: pequeño festejo visual
  }
  function latir(el, cls) { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); clearTimeout(el._lat); el._lat = setTimeout(function () { el.classList.remove(cls); }, 800); }
  function todos(sel, fn) { Array.prototype.forEach.call(document.querySelectorAll(sel), fn); }
  var abiertoEn = 0;
  /* pestañas: la barra dorada se desliza a la elegida y un punto marca dónde hay algo encendido */
  function pestanasDeco() {
    todos('.a11y-tabs', function (tabs) {
      var ind = tabs.querySelector('.a11y-tabs__ind');
      if (!ind) { ind = document.createElement('span'); ind.className = 'a11y-tabs__ind'; ind.setAttribute('aria-hidden', 'true'); tabs.appendChild(ind); }
      var sel = tabs.querySelector('.a11y-tab[aria-selected="true"]');
      if (sel && sel.offsetWidth) { ind.style.setProperty('--ix', sel.offsetLeft + 'px'); ind.style.setProperty('--iw', sel.offsetWidth + 'px'); }
      var panel = tabs.closest('.a11y-panel');
      Array.prototype.forEach.call(tabs.querySelectorAll('.a11y-tab'), function (tb) {
        var sec = panel && panel.querySelector('.a11y-seccion[data-seccion="' + tb.getAttribute('data-pestana') + '"]');
        var on = !!(sec && (sec.querySelector('.a11y-fila[aria-pressed="true"]') || sec.querySelector('.a11y-chip-row .a11y-chip[aria-pressed="true"]:not(:first-child)'))) ||
          (tb.getAttribute('data-pestana') === 'sonido' && VOLUMENES.some(function (k) { return estado[k] !== 4; }));
        tb.classList.toggle('a11y-tab--on', on);
      });
    });
  }
  window.addEventListener('resize', function () { if (panelAbierto()) pestanasDeco(); });
  function pintar() {
    var s = estado;
    todos('.a11y-panel [data-toggle]', function (b) { pres(b, !!s[b.getAttribute('data-toggle')]); });
    pintarSonidoPortada();
    todos('.a11y-panel [data-contrast-option]', function (b) { pres(b, b.getAttribute('data-contrast-option') === 'alto' ? s.contrasteAlto : s.contrasteOscuro); });
    todos('.a11y-panel [data-color-blind]', function (b) { pres(b, b.getAttribute('data-color-blind') === s.colorBlind); });
    todos('.a11y-panel [data-font]', function (b) { pres(b, b.getAttribute('data-font') === s.font); });
    todos('.a11y-panel [data-cursor]', function (b) { pres(b, b.getAttribute('data-cursor') === s.cursor); });
    todos('.a11y-panel [data-guia]', function (b) { pres(b, b.getAttribute('data-guia') === s.guia); });
    todos('.a11y-panel [data-profile]', function (b) { pres(b, !!s.profiles[b.getAttribute('data-profile')]); });
    todos('.a11y-panel [data-tema]', function (b) { pres(b, b.getAttribute('data-tema') === s.tema); });
    var modoCol = s.tema !== 'no' ? 'leer' : s.tono >= 0 ? 'gusto' : 'original';
    todos('.a11y-panel [data-colores]', function (b) { pres(b, b.getAttribute('data-colores') === modoCol); });
    todos('.a11y-panel .a11y-colores-leer', function (e) { e.hidden = modoCol !== 'leer'; });
    todos('.a11y-panel .a11y-colores-gusto', function (e) { e.hidden = modoCol !== 'gusto'; });
    todos('.a11y-panel [data-boton]', function (b) { pres(b, b.getAttribute('data-boton') === s.boton); });
    var enGuiado = html.classList.contains('mm-en-guiado');
    todos('.a11y-panel [data-toggle="pasos"]', function (b) {       // en el recorrido guiado no aplica: ya tiene sus botones
      b.disabled = enGuiado; b.classList.toggle('es-inactiva', enGuiado);
      var d = b.querySelector('.a11y-fila__desc'), t = enGuiado ? 'No disponible en el recorrido guiado. Funciona al explorar la sala libremente.' : AYUDA.toggle.pasos;
      if (d) d.textContent = t;
      b.setAttribute('aria-description', t);
    });
    todos('.a11y-panel [data-tinte]', function (b) { pres(b, b.getAttribute('data-tinte') === s.tinte); });
    pintarRueda();
    todos('.a11y-panel [data-calidad]', function (b) { pres(b, b.getAttribute('data-calidad') === s.calidad); });
    if (s.pestana === 'fluidez' && !document.querySelector('.a11y-seccion[data-seccion="fluidez"]')) s.pestana = 'perfiles';   /* fuera de la sala no existe */
    todos('.a11y-tab', function (t) {
      var on = t.getAttribute('data-pestana') === s.pestana;
      t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
    });
    todos('.a11y-seccion', function (d) { d.hidden = !!consulta || d.getAttribute('data-seccion') !== s.pestana; });
    todos('.a11y-tabs', function (t) { t.hidden = !!consulta; });
    todos('.a11y-deshacer', function (b) { b.disabled = !historial.length; });
    todos('.a11y-muestra p', function (p) { vestir(p, 15); });
    todos('.a11y-lectura__texto', function (t) { vestir(t, 18); });
    todos('.a11y-linea', function (c) {
      var ln = linea(c.getAttribute('data-linea')); if (!ln) return;
      var i = indiceLinea(ln);
      var vv = c.querySelector('.a11y-linea__val'), cambio = vv.textContent && vv.textContent !== ln.ops[i][1];
      vv.textContent = ln.ops[i][1];
      c.style.setProperty('--an-x', String(i / (ln.ops.length - 1)));   // dónde va la perilla
      if (cambio && c.closest('.a11y-panel.open')) latir(c, 'es-cambio');
      var d = c.querySelector('.a11y-linea__desc'); if (d) d.textContent = ln.ops[i][2] || '';
      c.querySelector('.a11y-linea__pista').style.setProperty('--an-p', ln.relleno ? String(i / (ln.ops.length - 1)) : '0');
      Array.prototype.forEach.call(c.querySelectorAll('.a11y-linea__paso'), function (b, k) {
        b.setAttribute('aria-checked', k === i ? 'true' : 'false');
        b.tabIndex = k === i ? 0 : -1;
        b.classList.toggle('es-pasado', !!ln.relleno && k < i);
      });
    });
    var lista = activos(), n = lista.length;
    todos('.a11y-status', function (b) { b.classList.toggle('has-active', n > 0); });
    todos('#a11yStatusText', function (t) { t.textContent = n === 0 ? 'Todo está como al principio. Elige lo que te acomode.' : n === 1 ? '1 ajuste activo' : n + ' ajustes activos'; });
    todos('.a11y-activos', function (ul) {
      ul.innerHTML = lista.map(function (a, k) {
        return '<li><button type="button" data-quitar="' + k + '" aria-label="Quitar ' + a.txt + '">' + a.txt + ' <b aria-hidden="true">×</b></button></li>';
      }).join('');
    });
    todos('.a11y-cuenta', function (c) { c.hidden = n === 0; c.textContent = n; });
    pestanasDeco();
    todos('.a11y-launcher', function (l) {
      l.setAttribute('aria-label', 'Abrir herramientas de accesibilidad' + (n ? ' (' + n + (n === 1 ? ' ajuste activo)' : ' ajustes activos)') : ''));
    });
  }

  /* ---------- 7. ARMAR LO NUEVO DENTRO DEL MENÚ ---------- */
  var ICONO = {
    enlaces: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
    guia: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 6h16M4 18h10" opacity=".5"/><rect x="3" y="9.5" width="18" height="5" rx="1.5"/></svg>',
    toque: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="8.5"/></svg>',
    sonidoPortada: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l4 4V6l-4 4H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>',
    silencio: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor" stroke="none"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5"/></svg>',
    decorativas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 4.9L18.7 9.7l-4.9 1.8L12 16.4l-1.8-4.9L5.3 9.7l4.9-1.8z"/><path d="M4 20L20 4"/></svg>',
    vision: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M8 10.5h5M10.5 8v5"/></svg>',
    movimiento: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0" opacity=".55"/><path d="M5 20L19 4"/></svg>',
    concentracion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    sordera: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9.5a5 5 0 0 1 10 0c0 3-2.5 3.6-2.5 6.2A3 3 0 0 1 9 17"/><path d="M10 10a2 2 0 0 1 4 0"/><path d="M4 20L20 4"/></svg>',
    mayores: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="10" cy="5" r="2.2" fill="currentColor" stroke="none"/><path d="M10 8.5v6l-2.5 6M10 14.5l3 6M10 10.5l4.5 2.5M17.5 12.5V21"/></svg>'
  };
  function tarjeta(id, attr, valor, icono, texto, expandible) {
    return '<button type="button" class="a11y-card" id="' + id + '" ' + attr + '="' + valor + '" ' + (expandible ? 'aria-expanded="false"' : 'aria-pressed="false"') + '>' +
      '<span class="card-check" aria-hidden="true">&check;</span><span class="card-icon" aria-hidden="true">' + icono + '</span>' +
      '<span class="card-label">' + texto + '</span></button>';
  }
  function htmlLinea(ln, n) {
    var idTit = 'a11yLinea-' + ln.id + '-' + n;
    return '<div class="a11y-linea" data-linea="' + ln.id + '">' +
      '<div class="a11y-linea__cab"><span class="a11y-linea__tit" id="' + idTit + '">' + ln.titulo + '</span><span class="a11y-linea__val" aria-hidden="true"></span></div>' +
      '<div class="a11y-linea__pista" role="radiogroup" aria-labelledby="' + idTit + '"><span class="a11y-linea__relleno" aria-hidden="true"></span>' +
      ln.ops.map(function (o) {
        return '<button type="button" class="a11y-linea__paso" role="radio" data-valor="' + o[0] + '" aria-checked="false"><i aria-hidden="true"></i><span>' + o[1] + '</span></button>';
      }).join('') + '</div>' +
      (ln.ops[0][2] ? '<p class="a11y-linea__desc"></p>' : '') + '</div>';
  }
  var montados = 0;
  var PESTANAS = [
    ['perfiles', 'Para ti', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="3.4"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/></svg>'],
    ['ver', 'Ver', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>'],
    ['leer', 'Leer', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.500h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4ZM20 5.500h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6Z"/></svg>'],
    ['navegar', 'Navegar', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.500l12 8-5.2 1.200L15.5 19l-2.3 1-2.7-6.200L6 17.500Z"/></svg>'],
    ['movimiento', 'Movimiento', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M10 8.500v7M14 8.500v7"/></svg>'],
    ['sonido', 'Sonido', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l4 4V6l-4 4H4Z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/></svg>']
  ];
  var ICONO2 = {
    lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5"/><path d="M8 12.500l2.5-5 2.5 5M9 11h3" stroke-width="1.4"/></svg>',
    pasos: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l-6 6 6 6M15 6l6 6-6 6"/></svg>',
    botonGrande: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 8v8M8 12h8"/></svg>',
    lectura: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.5" y="3.5" width="15" height="17" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></svg>',
    detener: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M8.5 3.500h7l5 5v7l-5 5h-7l-5-5v-7Z"/><path d="M9.5 9.500v5M14.5 9.500v5" stroke-linecap="round"/></svg>',
    deshacer: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 5L4 9l4 4"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>',
    copiar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.700l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.700l1-1"/></svg>'
  };
  function montar() {
    todos('.a11y-panel', function (panel) {
      if (panel.__focineA11y) return;
      var cuerpo = panel.querySelector('.a11y-body');
      if (!cuerpo) return;
      panel.__focineA11y = true;
      var n = ++montados, sala = enSala();
      function crear(tag, clase, contenido) { var e = document.createElement(tag); if (clase) e.className = clase; if (contenido) e.innerHTML = contenido; return e; }
      function q(sel) { return cuerpo.querySelector(sel); }
      function titulo(txt) { return crear('div', 'a11y-section-label', txt); }
      /* COLORES DE LA PÁGINA: tres maneras que se excluyen entre sí
           · Original
           · Para leer: fondo liso con el contraste del texto ya revisado (crema, amarillo, azul)
           · A tu gusto: la rueda gira el tono de todos los colores y conserva el diseño */
      function coloresPagina() {
        var c = crear('div', 'a11y-colores');
        c.appendChild(titulo('Colores de la página'));
        c.appendChild(crear('div', 'a11y-chip-row a11y-colores-modo',
          [['original', 'Original'], ['leer', 'Para leer'], ['gusto', 'A tu gusto']].map(function (o) {
            return '<button type="button" class="a11y-chip" data-colores="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>';
          }).join('')));
        c.querySelector('.a11y-colores-modo').setAttribute('role', 'group');
        c.querySelector('.a11y-colores-modo').setAttribute('aria-label', 'Colores de la página');
        var leer = chips('Fondo liso con el mejor contraste para el texto', 'tema', [['crema', 'Crema'], ['amarillo', 'Amarillo suave'], ['azul', 'Azul claro']]);
        leer.classList.add('a11y-colores-leer');
        var gusto = rueda(); gusto.classList.add('a11y-colores-gusto');
        c.appendChild(leer); c.appendChild(gusto);
        return c;
      }
      /* la rueda de colores: se gira con el dedo, el ratón o las flechas del teclado */
      function rueda() {
        var PRE = [[165, 'Jade'], [205, 'Cielo'], [240, 'Azul'], [275, 'Índigo'], [305, 'Uva'], [335, 'Rosa'], [10, 'Rojo'], [120, 'Verde']];
        var c = crear('div', 'a11y-rueda-bloque',
          '<div class="a11y-rueda" role="slider" tabindex="0" aria-label="Color principal de la página" aria-valuemin="0" aria-valuemax="359">' +
          '<span class="a11y-rueda__punto" aria-hidden="true"></span><span class="a11y-rueda__centro" aria-hidden="true"></span></div>' +
          '<div class="a11y-rueda-lado"><p class="a11y-rueda-nombre" aria-live="polite"></p>' +
          '<div class="a11y-chips a11y-rueda-chips">' + PRE.map(function (p) {
            return '<button type="button" class="a11y-chip" data-tono="' + p[0] + '" aria-pressed="false">' +
              '<i aria-hidden="true" style="background:' + (p[0] < 0 ? 'linear-gradient(135deg,#e8d9b5,#a9762f 55%,#38e6d4)' : 'hsl(' + p[0] + ' 62% 52%)') + '"></i>' + p[1] + '</button>';
          }).join('') + '</div></div>' +
          '<p class="a11y-nota a11y-rueda-nota">Gira la rueda para cambiar el beige, el ocre y todos los colores de la página por otro tono, en modo Antiguo y en Digital. Las fotos no cambian.</p>');
        var w = c.querySelector('.a11y-rueda'), arrastre = false, raf = 0;
        function poner(h, fin) {
          if (!tonoLibre()) return;
          estado.tono = ((Math.round(h) % 360) + 360) % 360;
          estado.tema = 'no';
          if (!raf) raf = requestAnimationFrame(function () { raf = 0; aplicarTono(); pintarRueda(); });
          if (fin) { refrescar(); decir('Colores: ' + nombreTono(estado.tono)); }
        }
        function desdePuntero(e) {
          var r = w.getBoundingClientRect(), x = e.clientX - (r.left + r.width / 2), y = e.clientY - (r.top + r.height / 2);
          return (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360;      /* 0° arriba, en el sentido del reloj */
        }
        w.addEventListener('pointerdown', function (e) { if (!tonoLibre()) return; arrastre = true; try { w.setPointerCapture(e.pointerId); } catch (x) {} poner(desdePuntero(e)); e.preventDefault(); });
        w.addEventListener('pointermove', function (e) { if (arrastre) poner(desdePuntero(e)); });
        w.addEventListener('pointerup', function (e) { if (!arrastre) return; arrastre = false; poner(desdePuntero(e), true); });
        w.addEventListener('pointercancel', function () { if (arrastre) { arrastre = false; refrescar(); } });
        w.addEventListener('keydown', function (e) {
          var paso = e.shiftKey ? 30 : 5, h = estado.tono < 0 ? Math.round(tonoBase()) : estado.tono;
          if (/^Arrow|^Home$|^Delete$|^Backspace$/.test(e.key)) e.stopPropagation();   /* que no muevan la sala 3D */
          if (e.key === 'ArrowRight' || e.key === 'ArrowUp') { e.preventDefault(); poner(h + paso, true); }
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') { e.preventDefault(); poner(h - paso, true); }
          else if (e.key === 'Home' || e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); estado.tono = -1; refrescar(); decir('Colores originales'); }
        });
        c.addEventListener('click', function (e) {
          var b = e.target.closest('[data-tono]'); if (!b || !tonoLibre()) return;
          var t = parseInt(b.getAttribute('data-tono'), 10);
          estado.tono = t; if (t >= 0) estado.tema = 'no'; refrescar(); decir(t < 0 ? 'Colores originales' : 'Colores: ' + nombreTono(t));
        });
        return c;
      }
      function nueva(id, attr, valor, icono, texto) { var c = crear('div', '', tarjeta(id + '-' + n, attr, valor, icono, texto)); return c.firstChild; }
      function rejilla(tarjetas) {              // una lista de filas dentro de un mismo recuadro
        var g = crear('div', 'a11y-grupo');
        tarjetas.forEach(function (t) { if (t) g.appendChild(t); });
        return g;
      }
      function chips(etiqueta, attr, ops) {
        var c = crear('div', 'a11y-subpanel',
          '<span class="a11y-subpanel-label">' + etiqueta + '</span><div class="a11y-chip-row" role="group" aria-label="' + etiqueta + '">' +
          ops.map(function (o) { return '<button type="button" class="a11y-chip" data-' + attr + '="' + o[0] + '" aria-pressed="false">' + o[1] + '</button>'; }).join('') + '</div>');
        return c;
      }
      function lineas(ids) { return crear('div', 'a11y-lineas', ids.map(function (id) { return htmlLinea(linea(id), n); }).join('')); }
      function accion(nombre, icono, texto, fuerte) {
        var b = crear('button', 'a11y-fila a11y-fila--ir' + (fuerte ? ' a11y-fila--fuerte' : ''),
          '<span class="a11y-fila__ico" aria-hidden="true">' + icono + '</span><span class="a11y-fila__txt"><span class="card-label">' + texto + '</span>' +
          '<span class="a11y-fila__desc" aria-hidden="true">' + (AYUDA.accion[nombre] || '') + '</span></span>' +
          '<span class="a11y-fila__fin" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg></span>');
        b.type = 'button'; b.setAttribute('data-accion', nombre);
        return fuerte ? b : rejilla([b]);
      }
      /* Cada interruptor se muestra como una fila: icono, nombre, qué hace y su interruptor */
      function vestirFila(b) {
        if (b.classList.contains('a11y-fila')) return;
        var ico = b.querySelector('.card-icon, .profile-icon'), lab = b.querySelector('.card-label, .profile-label');
        if (!lab) return;
        Array.prototype.forEach.call(b.querySelectorAll('.card-check, .card-badge, .profile-check'), function (x) { x.parentNode.removeChild(x); });
        var k = b.getAttribute('data-toggle') || (b.hasAttribute('data-contrast-option') ? (b.getAttribute('data-contrast-option') === 'alto' ? 'contrasteAlto' : 'contrasteOscuro') : '');
        if (k && INTERRUPTORES[k]) lab.textContent = INTERRUPTORES[k];
        var pk = b.getAttribute('data-profile'); if (pk && PERFILES[pk]) lab.textContent = PERFILES[pk];   // el mismo nombre amable en todas las páginas
        var a = ayudaDe(b, true), txt = crear('span', 'a11y-fila__txt');
        b.classList.add('a11y-fila');
        if (ico) { ico.classList.add('a11y-fila__ico'); b.appendChild(ico); }
        b.appendChild(txt); txt.appendChild(lab);
        if (a) { var d = crear('span', 'a11y-fila__desc'); d.textContent = a[1]; d.setAttribute('aria-hidden', 'true'); txt.appendChild(d); }   // los lectores de pantalla la reciben como descripción del botón
        var fin = crear('span', 'a11y-fila__fin'); fin.setAttribute('aria-hidden', 'true'); b.appendChild(fin);
      }
      function fijo(sub, etiqueta) {            // los paneles que antes se desplegaban ahora quedan a la vista
        if (!sub) return null;
        sub.hidden = false; sub.removeAttribute('data-subpanel');
        var l = sub.querySelector('.a11y-subpanel-label'); if (l && etiqueta) l.textContent = etiqueta;
        return sub;
      }

      /* lo que ya traía el menú (se mueve, no se vuelve a crear: así el lector en voz alta sigue enlazado a su tarjeta) */
      var v = {
        estado: q('.a11y-status'), perfiles: q('.a11y-profiles'),
        audio: q('[data-toggle="audio"]'), resaltado: q('[data-toggle="resaltado"]'),
        alto: q('[data-contrast-option="alto"]'), oscuro: q('[data-contrast-option="oscuro"]'),
        daltonismo: q('[data-subpanel="daltonismo"]'), tipografia: q('[data-subpanel="tipografia"]'), cursor: q('[data-subpanel="cursor"]'),
        reset: q('.a11y-reset, #a11yReset')
      };
      if (!v.estado) v.estado = crear('div', 'a11y-status', '<span class="a11y-status-dot" aria-hidden="true"></span><span id="a11yStatusText"></span>');
      if (!v.perfiles) { v.perfiles = crear('div', 'a11y-profiles'); v.perfiles.setAttribute('role', 'group'); v.perfiles.setAttribute('aria-label', 'Perfiles rápidos de accesibilidad'); }
      if (!v.reset) { v.reset = crear('button', 'a11y-reset', 'Restablecer todos los ajustes'); v.reset.type = 'button'; }
      v.reset.textContent = 'Restablecer todo';
      Array.prototype.forEach.call(v.perfiles.querySelectorAll('.profile-chip'), function (b) { if (!b.hasAttribute('aria-pressed')) b.setAttribute('aria-pressed', 'false'); });
      Object.keys(PERFILES).forEach(function (k) {
        if (v.perfiles.querySelector('[data-profile="' + k + '"]')) return;
        v.perfiles.appendChild(crear('div', '', '<button type="button" class="profile-chip" data-profile="' + k + '" aria-pressed="false"><span class="profile-icon" aria-hidden="true">' + (ICONO[k] || '') + '</span>' +
          '<span class="profile-label">' + PERFILES[k] + '</span><span class="profile-check" aria-hidden="true">&check;</span></button>').firstChild);
      });

      /* ---- las secciones (y una más: Fluidez, en todas las páginas; en la sala 3D con más opciones) ---- */
      var PEST = PESTANAS.concat([['fluidez', 'Fluidez', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 15a8 8 0 0 1 16 0"/><path d="M12 15l4.5-5"/><circle cx="12" cy="15" r="1.4"/><path d="M4 19h16"/></svg>']]);
      var sec = {};
      PEST.forEach(function (p) {
        var d = crear('div', 'a11y-seccion');
        d.setAttribute('data-seccion', p[0]); d.setAttribute('role', 'tabpanel');
        d.id = 'a11ySec-' + p[0] + '-' + n; d.setAttribute('aria-labelledby', 'a11yTab-' + p[0] + '-' + n);
        sec[p[0]] = d;
      });
      function poner(donde, piezas) { piezas.forEach(function (x) { if (x) sec[donde].appendChild(x); }); }

      var activosUl = crear('ul', 'a11y-activos'); activosUl.setAttribute('aria-label', 'Ajustes activos');
      var llevar = crear('div', 'a11y-llevar', '<input type="text" class="a11y-codigo" aria-label="Enlace o código de ajustes" placeholder="Pega aquí un enlace o código" autocomplete="off" spellcheck="false"><button type="button" data-accion="aplicar">Aplicar</button>');
      var nota = crear('p', 'a11y-nota a11y-nota--llevar'); nota.setAttribute('aria-live', 'polite');
      v.perfiles.classList.add('a11y-grupo');
      var guardados = crear('ul', 'a11y-guardados'); guardados.setAttribute('aria-label', 'Mis combinaciones guardadas');
      var guardar = crear('div', 'a11y-llevar', '<input type="text" class="a11y-nombre" maxlength="30" aria-label="Nombre para guardar los ajustes de ahora" placeholder="Nombre, por ejemplo: Para leer de noche" autocomplete="off"><button type="button" data-accion="guardar">Guardar</button>');
      var notaG = crear('p', 'a11y-nota a11y-nota--guardar'); notaG.setAttribute('aria-live', 'polite');
      poner('perfiles', [v.estado, activosUl, titulo('Elige cómo quieres vivir el museo: cada opción ajusta varias cosas por ti'), v.perfiles,
        titulo('Mis combinaciones: guarda los ajustes de ahora con un nombre'), guardados, guardar, notaG,
        titulo('Llevar mis ajustes a otro dispositivo'), accion('copiar', ICONO2.copiar, 'Copiar enlace con mis ajustes'), llevar, nota]);

      poner('ver', [
        rejilla([v.alto, v.oscuro, nueva('cardLupa', 'data-toggle', 'lupa', ICONO2.lupa, 'Lupa de texto'), nueva('cardAdornos', 'data-toggle', 'decorativas', ICONO.decorativas, 'Quitar adornos')]),
        coloresPagina(),
        lineas(['color']),
        fijo(v.daltonismo, 'Filtros de color'),
        fijo(v.cursor, 'Tamaño del cursor')
      ]);

      var muestra = crear('div', 'a11y-muestra', '<small>Así se verá el texto</small><p>El archivo reúne fotografías, videos y relatos del Valle de Teotihuacán.</p>');
      muestra.setAttribute('aria-hidden', 'true');
      poner('leer', [
        muestra,
        lineas(['texto', 'espacio', 'renglon', 'ancho']),
        fijo(v.tipografia, 'Tipo de letra'),
        rejilla([nueva('cardGrosor', 'data-toggle', 'grosor', '<b style="font:800 15px/1 Georgia,serif">G</b>', 'Letra más gruesa'), v.resaltado]),
        chips('Guía de lectura: sigue al cursor o al dedo', 'guia', [['no', 'Apagada'], ['regla', 'Regla'], ['mascara', 'Máscara']]),
        chips('Color de la guía y del texto marcado', 'tinte', [['ocre', 'Ocre'], ['amarillo', 'Amarillo'], ['verde', 'Verde'], ['azul', 'Azul'], ['rosa', 'Rosa']]),
        rejilla([v.audio]),
        lineas(['vozVel', 'vozVol']),
        accion('lectura', ICONO2.lectura, 'Lectura simplificada')
      ]);

      var saltos = crear('ul', 'a11y-saltos');
      var saltosTit = titulo('Ir directo a'); saltosTit.classList.add('a11y-saltos-tit');
      poner('navegar', [
        rejilla([nueva('cardEnlaces', 'data-toggle', 'enlaces', ICONO.enlaces, 'Resaltar enlaces'), nueva('cardToque', 'data-toggle', 'toque', ICONO.toque, 'Botones grandes'),
          sala ? nueva('cardPasos', 'data-toggle', 'pasos', ICONO2.pasos, 'Ir de obra en obra') : null,
          nueva('cardBarrido', 'data-toggle', 'barrido', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="8" width="17" height="8" rx="4"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/></svg>', 'Usar con un solo botón'),
          nueva('cardBotonGrande', 'data-toggle', 'botonGrande', ICONO2.botonGrande, 'Botón del menú grande')]),
        sala ? lineas(['camara', 'paso']) : null,
        chips('Lugar del botón de este menú', 'boton', [['auto', 'Automático'], ['izq', 'Izquierda'], ['der', 'Derecha']]),
        saltosTit, saltos
      ]);

      if (sala) {
        var estadoFluidez = crear('p', 'a11y-nota a11y-fluidez-estado', 'Midiendo qué tan fluida va la sala…');
        estadoFluidez.setAttribute('role', 'status');
        var icoF = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
        poner('fluidez', [
          titulo('La sala se ajusta sola a tu equipo para ir fluida. Si prefieres, elige tú la calidad'),
          chips('Calidad de la sala 3D', 'calidad', [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]),
          estadoFluidez,
          titulo('Quitar partes para que vaya más ligera'),
          rejilla([
            nueva('cardQuitarPlantas', 'data-toggle', 'quitarPlantas', icoF('<path d="M12 21V11"/><path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7Z"/><path d="M12 11c0-4 2-6 6-6 0 4-2 6-6 6Z"/>'), 'Quitar plantas de afuera'),
            nueva('cardQuitarLuces', 'data-toggle', 'quitarLuces', icoF('<path d="M9 3h6l2 6H7Z"/><path d="M8 9l-3 11M16 9l3 11M12 9v11"/>'), 'Quitar haces, bruma y polvo'),
            nueva('cardQuitarVisitantes', 'data-toggle', 'quitarVisitantes', icoF('<circle cx="12" cy="6" r="2.5"/><path d="M8 21v-6l-1-4a5 5 0 0 1 10 0l-1 4v6"/>'), 'Quitar visitantes de otra época'),
            nueva('cardQuitarBrillos', 'data-toggle', 'quitarBrillos', icoF('<rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="M8 15l8-8"/>'), 'Quitar brillos de las fotos'),
            nueva('cardQuitarClima', 'data-toggle', 'quitarClima', icoF('<path d="M7 15a4 4 0 1 1 1-7.9A5 5 0 0 1 18 9a3 3 0 0 1 0 6Z"/><path d="M9 18l-1 2M13 18l-1 2M17 18l-1 2"/>'), 'Quitar lluvia y clima'),
            nueva('cardQuitarAnimales', 'data-toggle', 'quitarAnimales', icoF('<path d="M3 12c3-1 5-3 6-6 1 3 2 4 3 4s2-1 3-4c1 3 3 5 6 6"/><path d="M12 10v6"/>'), 'Quitar animales'),
            nueva('cardVerFps', 'data-toggle', 'verFps', icoF('<path d="M4 18V6M4 18h16"/><path d="M7 14l4-4 3 3 5-6"/>'), 'Ver cuadros por segundo')
          ])
        ]);
      } else {
        /* fuera de la sala (portada, salas, créditos…): la misma calidad, que maneja fluidez.js */
        var estadoPag = crear('p', 'a11y-nota a11y-fluidez-estado', 'Midiendo qué tan fluida va la página…');
        estadoPag.setAttribute('role', 'status');
        var icoP = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
        poner('fluidez', [
          titulo('El museo se ajusta solo a tu equipo para ir fluido (aquí y en la sala 3D). Si prefieres, elige tú la calidad'),
          chips('Calidad del museo', 'calidad', [['auto', 'Automática'], ['alta', 'Alta'], ['media', 'Media'], ['baja', 'Baja']]),
          estadoPag,
          rejilla([
            nueva('cardVerFps', 'data-toggle', 'verFps', icoP('<path d="M4 18V6M4 18h16"/><path d="M7 14l4-4 3 3 5-6"/>'), 'Ver cuadros por segundo')
          ])
        ]);
      }

      poner('movimiento', [
        accion('detener', ICONO2.detener, 'Detener todo', true),
        lineas(['anim', 'tiempo'])
      ]);

      /* SONIDO: silenciar todo (lo mismo que la bocina de la sala) y el volumen de cada tipo de sonido */
      poner('sonido', [
        rejilla([
          nueva('cardSilencio', 'data-toggle', 'silencio', ICONO.silencio, 'Silenciar sonidos'),
          /* solo en la portada (index.html): antes era el botón flotante "Sonido / Sin sonido" */
          hayPortadaSonido() ? nueva('cardSonidoPortada', 'data-sonido-portada', 'si', ICONO.sonidoPortada, 'Sonidos de la portada') : null
        ]),
        lineas(['volGeneral']),
        titulo('Volumen de cada tipo de sonido'),
        lineas(['volAmbiente', 'volMusica', 'volEfectos', 'volAvisos', 'volVoces']),
        crear('p', 'a11y-nota a11y-nota--sonido', 'La voz que lee las páginas en voz alta se ajusta en la pestaña Leer.')
      ]);

      /* encabezado: título y una línea que dice para qué es */
      var cab = panel.querySelector('.a11y-header'), h2 = cab && cab.querySelector('h2');
      if (h2 && !cab.querySelector('.a11y-titulo')) {
        var caja = crear('div', 'a11y-titulo'); cab.insertBefore(caja, h2); caja.appendChild(h2);
        caja.appendChild(crear('p', 'a11y-sub', 'Ajusta el sitio a tu manera. Se guarda solo en este dispositivo.'));
      }
      panel.classList.add('a11y-v2');
      /* buscador de ajustes */
      var busca = crear('div', 'a11y-buscador', '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5 5"/></svg>' +
        '<input type="search" class="a11y-buscar" aria-label="Buscar un ajuste" placeholder="Buscar un ajuste: letra, color, voz…" autocomplete="off" spellcheck="false">');

      /* ---- se arma: pestañas arriba, secciones en medio, pie fijo abajo ---- */
      while (cuerpo.firstChild) cuerpo.removeChild(cuerpo.firstChild);
      PEST.forEach(function (p) { cuerpo.appendChild(sec[p[0]]); });
      cuerpo.appendChild(crear('div', 'a11y-resultados'));
      Array.prototype.forEach.call(cuerpo.querySelectorAll('.a11y-card, .profile-chip'), vestirFila);
      var tabs = crear('div', 'a11y-tabs', PEST.map(function (p) {
        return '<button type="button" class="a11y-tab" role="tab" id="a11yTab-' + p[0] + '-' + n + '" aria-controls="a11ySec-' + p[0] + '-' + n + '" data-pestana="' + p[0] + '" aria-selected="false" tabindex="-1">' +
          '<span class="a11y-tab__ico" aria-hidden="true">' + p[2] + '</span><span>' + p[1] + '</span></button>';
      }).join(''));
      tabs.setAttribute('role', 'tablist'); tabs.setAttribute('aria-label', 'Secciones del menú de accesibilidad');
      tabs.setAttribute('data-n', PEST.length); tabs.style.gridTemplateColumns = 'repeat(' + PEST.length + ', 1fr)';
      panel.insertBefore(tabs, cuerpo);
      panel.insertBefore(busca, tabs);
      pintarGuardados();

      var pie = crear('div', 'a11y-pie');
      var fila = crear('div', 'a11y-pie__fila', '<button type="button" class="a11y-deshacer" data-accion="deshacer" disabled>' + ICONO2.deshacer + '<span>Deshacer</span></button>');
      fila.appendChild(v.reset);
      pie.appendChild(fila);
      var notas = crear('div', 'a11y-pie__notas',
        (CONFIG.atajo ? '<p class="a11y-atajo"><kbd>Alt</kbd> + <kbd>A</kbd> abre y cierra</p>' : '') +
        (CONFIG.declaracion && !/declaracion-accesibilidad/.test(location.pathname) ? '<p class="a11y-atajo a11y-declaracion"><a href="' + CONFIG.declaracion + '">Declaración de accesibilidad</a></p>' : ''));
      if (notas.firstChild) pie.appendChild(notas);
      if (cuerpo.nextSibling) panel.insertBefore(pie, cuerpo.nextSibling); else panel.appendChild(pie);

      /* la misma descripción breve, para lectores de pantalla */
      Array.prototype.forEach.call(panel.querySelectorAll('button'), function (b) {
        if (b.hasAttribute('aria-description') || b.classList.contains('a11y-linea__paso')) return;
        var a = ayudaDe(b, true); if (a && a[0] === b) b.setAttribute('aria-description', a[1]);
      });
      Array.prototype.forEach.call(panel.querySelectorAll('.a11y-linea__pista'), function (g) {
        g.setAttribute('aria-description', AYUDA.linea[g.closest('.a11y-linea').getAttribute('data-linea')] || '');
      });
    });
    /* contador en el botón flotante */
    todos('.a11y-launcher', function (l) {
      if (l.querySelector('.a11y-cuenta')) return;
      if (getComputedStyle(l).position === 'static') l.style.position = 'relative';
      var s = document.createElement('span');
      s.className = 'a11y-cuenta'; s.hidden = true; s.setAttribute('aria-hidden', 'true');
      l.appendChild(s);
    });
    if (document.body && !$('a11yVoz')) {
      var v = document.createElement('div');
      v.id = 'a11yVoz'; v.className = 'a11y-voz'; v.setAttribute('role', 'status'); v.setAttribute('aria-live', 'polite');
      document.body.appendChild(v);
    }
    pintar();
  }

  /* Cómo debe verse un texto con los ajustes de lectura (para la muestra y la lectura simplificada) */
  function vestir(el, base) {
    var e = estado, fam = { opendyslexic: 'OpenDyslexic, Arial, sans-serif', sans: 'Arial, Helvetica, sans-serif', serif: 'Georgia, "Times New Roman", serif' }[e.font] || '';
    el.style.fontFamily = fam;
    el.style.fontSize = Math.round(base * [1, 1.15, 1.3, 1.45][e.texto]) + 'px';
    el.style.letterSpacing = ['normal', '0.04em', '0.075em'][e.espacio];
    el.style.wordSpacing = ['normal', '0.16em', '0.3em'][e.espacio];
    el.style.lineHeight = String(Math.max(e.espacio ? 1.9 : 1.6, [1.6, 1.9, 2.35][e.renglon]));
    el.style.maxWidth = ['', '62ch', '44ch'][e.ancho];
  }

  /* Avisos para lectores de pantalla */
  var tVoz = null;
  function decir(txt) {
    var v = $('a11yVoz'); if (!v) return;
    v.textContent = '';
    clearTimeout(tVoz);
    txt = tr(txt);
    tVoz = setTimeout(function () { v.textContent = txt; }, 60);
    avisar('focine-a11y-aviso', { texto: txt });      // la sala 3D lo dice en voz alta si el lector está encendido
  }

  /* ---------- 8. PERFILES ---------- */
  function perfil(k, on) {
    var s = estado;
    s.profiles[k] = on;
    if (k === 'ceguera') s.audio = on;
    if (k === 'motora') { s.cursor = on ? 'grande' : 'normal'; s.toque = on; s.pasos = on; s.espacio = on ? Math.max(s.espacio, 1) : 0; }
    if (k === 'daltonismo') { daltonismoAbierto = on; if (!on) s.colorBlind = 'none'; }
    if (k === 'dislexia') { s.font = on ? 'opendyslexic' : 'default'; s.espacio = on ? Math.max(s.espacio, 1) : 0; s.tema = on && !s.contrasteOscuro ? 'crema' : 'no'; }
    if (k === 'vision') { s.texto = on ? Math.max(s.texto, 2) : 0; s.contrasteAlto = on; s.enlaces = on; s.cursor = on ? 'grande' : 'normal'; s.pasos = on; }
    if (k === 'movimiento') { ponerNivel(on ? 'nada' : ANIM_INICIAL); s.color = on ? 'baja' : 'normal'; s.camara = on ? 0 : 1; }
    if (k === 'concentracion') { s.guia = on ? 'mascara' : 'no'; s.decorativas = on; s.silencio = on; s.ancho = on ? Math.max(s.ancho, 1) : 0; ponerNivel(on ? 'pocas' : ANIM_INICIAL); }
    if (k === 'sordera') { s.silencio = on; s.tiempo = on ? Math.max(s.tiempo, 1) : 0; }
    if (k === 'mayores') { s.texto = on ? Math.max(s.texto, 1) : 0; s.toque = on; s.enlaces = on; s.cursor = on ? 'grande' : 'normal'; s.espacio = on ? Math.max(s.espacio, 1) : 0; }
  }

  /* ---------- 9. CLICS Y TECLADO (delegados: sirven aunque el menú se cree después) ---------- */
  function panelAbierto() { return document.querySelector('.a11y-panel.open'); }
  function enfocables(p) {
    return Array.prototype.filter.call(p.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])'), function (el) {
      return !el.disabled && el.tabIndex !== -1 && el.offsetParent !== null;
    });
  }
  function abrir() {
    var p = document.querySelector('.a11y-panel'), l = document.querySelector('.a11y-launcher');
    if (!p || p.classList.contains('open')) return;
    montar();
    p.classList.add('open');
    if (l) l.setAttribute('aria-expanded', 'true');
    html.classList.add('a11y-guia-oculta');
    if (estado.pestana === 'navegar') saltosArmar();
    abiertoEn = Date.now();
    var f = enfocables(p)[0]; if (f) f.focus();
    requestAnimationFrame(pestanasDeco);
    avisar('focine-a11y-panel', { abierto: true });
  }
  function cerrar(sinFoco) {
    if (html.classList.contains('a11y-en-sala') && html.classList.contains('a11y-con-filtro')) setTimeout(function () { marcarPiezas(); repintarPiezas(); }, 60);
    var p = panelAbierto(), l = document.querySelector('.a11y-launcher');
    if (!p) return;
    p.classList.remove('open');
    buscar('');
    if (l) { l.setAttribute('aria-expanded', 'false'); if (!sinFoco) l.focus(); }
    html.classList.remove('a11y-guia-oculta');
    avisar('focine-a11y-panel', { abierto: false });
  }
  function cambiarLinea(id, v, caja) {
    var ln = linea(id); if (!ln) return;
    if (ln.voz) vozPoner(ln.voz, parseFloat(v));
    else if (id === 'anim') ponerNivel(v);
    else estado[id] = (typeof BASE[id] === 'number') ? parseInt(v, 10) : v;
    refrescar();
    decir(ln.titulo + ': ' + ln.ops[indiceLinea(ln)][1]);
    if (caja) { var b = caja.querySelector('[aria-checked="true"]'); if (b && caja.contains(document.activeElement)) b.focus(); }
  }

  /* Deshacer: se guarda cómo estaba todo antes de cada cambio hecho desde el menú */
  var historial = [];
  function foto() { return { e: copia(estado), n: nivel, d: daltonismoAbierto }; }
  function firma(f) { var c = copia(f.e); delete c.pestana; delete c.tipografiaOpen; delete c.cursorOpen; delete c.guiaOpen; return JSON.stringify(c) + f.n; }
  function conHistorial(fn) {
    var antes = foto();
    fn();
    if (firma(antes) !== firma(foto())) { historial.push(antes); if (historial.length > 20) historial.shift(); pintar(); }
  }
  function deshacer() {
    var f = historial.pop();
    if (!f) return;
    f.e.pestana = estado.pestana;
    estado = f.e; daltonismoAbierto = f.d; ponerNivel(f.n);
    refrescar();
    decir('Se deshizo el último cambio');
  }
  function pestana(id, conFoco) {
    estado.pestana = id; ordenar(estado);
    pintar(); guardar();
    if (estado.pestana === 'navegar') saltosArmar();
    var p = panelAbierto(); if (!p) return;
    var c = p.querySelector('.a11y-body'); if (c) c.scrollTop = 0;
    var ts = p.querySelector('.a11y-tabs');                          // teléfono acostado: el menú entero se desliza; vuelve al inicio de la pestaña
    if (ts && p.scrollHeight > p.clientHeight + 2) { var an = ts.previousElementSibling, y = an ? an.offsetTop + an.offsetHeight : 0; if (p.scrollTop > y) p.scrollTop = y; }
    if (conFoco) { var t = p.querySelector('.a11y-tab[aria-selected="true"]'); if (t) t.focus(); }
  }
  function nota(txt) { todos('.a11y-nota--llevar', function (n) { n.textContent = tr(txt); }); decir(txt); }
  function accion(cual, p) {
    if (cual === 'deshacer') { deshacer(); var d = p.querySelector('.a11y-deshacer'); if (d && d.disabled) { var r = p.querySelector('.a11y-reset'); if (r) r.focus(); } }
    else if (cual === 'detener') { conHistorial(detenerTodo); decir('Se detuvieron animaciones, videos y sonido'); }
    else if (cual === 'lectura') { cerrar(true); lecturaAbrir(); }
    else if (cual === 'guardar') guardadoNuevo(p);
    else if (cual === 'copiar') {
      var enlace = enlaceAjustes(), campo = p.querySelector('.a11y-codigo');
      var listo = function () { nota('Enlace copiado. Ábrelo en tu otro dispositivo y el sitio tomará estos ajustes.'); };
      var aMano = function () { if (campo) { campo.value = enlace; campo.focus(); campo.select(); } nota('Copia el enlace del recuadro y ábrelo en tu otro dispositivo.'); };
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(enlace).then(listo, aMano); else aMano(); } catch (e) { aMano(); }
    }
    else if (cual === 'aplicar') {
      var c = p.querySelector('.a11y-codigo'), j = leerCodigo(c ? c.value : '');
      if (!j) { nota('Ese enlace o código no es de este sitio. Revisa que lo copiaste completo.'); return; }
      conHistorial(function () { aplicarCodigo(j); refrescar(); });
      if (c) c.value = '';
      nota('Listo: se aplicaron los ajustes del código.');
    }
  }

  document.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    var b, k;
    if (barridoIntercepta(e)) return;
    if (t.closest('[data-barrido]')) { barridoBoton(t.closest('[data-barrido]').getAttribute('data-barrido')); return; }
    if ((b = t.closest('[data-bienvenida]'))) { var abre = b.getAttribute('data-bienvenida') === 'abrir'; bienvenidaCerrar(); if (abre) abrir(); return; }
    if (t.closest('.a11y-lectura__cerrar')) { lecturaCerrar(); return; }
    if (t.closest('.a11y-launcher')) { if (panelAbierto()) cerrar(); else abrir(); return; }
    var p = t.closest('.a11y-panel');
    if (!p) { if (panelAbierto()) cerrar(true); return; }
    if (t.closest('.a11y-close')) { cerrar(); return; }
    if ((b = t.closest('[data-pestana]'))) { pestana(b.getAttribute('data-pestana')); return; }
    if ((b = t.closest('[data-accion]'))) { accion(b.getAttribute('data-accion'), p); return; }
    if ((b = t.closest('[data-salto]'))) { saltar(+b.getAttribute('data-salto')); return; }
    if ((b = t.closest('[data-borrar]'))) { guardadoBorrar(+b.getAttribute('data-borrar')); return; }

    conHistorial(function () {
      var s = estado;
      if ((b = t.closest('[data-quitar]'))) {
        var a = activos()[+b.getAttribute('data-quitar')];
        if (a) { a.quitar(); refrescar(); decir(a.txt + ': quitado'); var f = p.querySelector('.a11y-activos button') || p.querySelector('.a11y-tab[aria-selected="true"]'); if (f) f.focus(); }
      } else if ((b = t.closest('.a11y-linea__paso'))) {
        cambiarLinea(b.closest('.a11y-linea').getAttribute('data-linea'), b.getAttribute('data-valor'));
      } else if ((b = t.closest('[data-toggle]'))) {
        k = b.getAttribute('data-toggle');
        if (!(k in INTERRUPTORES)) return;
        s[k] = !s[k]; refrescar(); decir(INTERRUPTORES[k] + (s[k] ? ': activado' : ': desactivado'));
      } else if ((b = t.closest('[data-contrast-option]'))) {
        k = b.getAttribute('data-contrast-option') === 'alto' ? 'contrasteAlto' : 'contrasteOscuro';
        s[k] = !s[k];
        if (k === 'contrasteOscuro' && s[k]) s.tema = 'no';        // el modo oscuro sustituye al fondo claro para leer
        refrescar(); decir(INTERRUPTORES[k] + (s[k] ? ': activado' : ': desactivado'));
      } else if ((b = t.closest('[data-color-blind]'))) {
        s.colorBlind = b.getAttribute('data-color-blind'); daltonismoAbierto = true; refrescar(); decir('Daltonismo: ' + NOMBRES.colorBlind[s.colorBlind]);
      } else if ((b = t.closest('[data-font]'))) {
        s.font = b.getAttribute('data-font'); refrescar(); decir('Tipo de letra: ' + NOMBRES.font[s.font]);
      } else if ((b = t.closest('[data-cursor]'))) {
        s.cursor = b.getAttribute('data-cursor'); refrescar(); decir('Cursor: ' + NOMBRES.cursor[s.cursor]);
      } else if ((b = t.closest('[data-guia]'))) {
        s.guia = b.getAttribute('data-guia'); refrescar(); decir('Guía de lectura: ' + NOMBRES.guia[s.guia]);
      } else if ((b = t.closest('[data-calidad]'))) {
        s.calidad = b.getAttribute('data-calidad'); refrescar(); decir((enSala() ? 'Calidad de la sala: ' : 'Calidad del museo: ') + NOMBRES.calidad[s.calidad]);
      } else if ((b = t.closest('[data-colores]'))) {
        var modoC = b.getAttribute('data-colores');
        if (modoC === 'original') { s.tema = 'no'; s.tono = -1; refrescar(); decir('Colores originales'); }
        else if (modoC === 'leer') { if (s.tema === 'no') s.tema = 'crema'; s.tono = -1; refrescar(); decir('Fondo para leer: ' + NOMBRES.tema[s.tema]); }
        else if (s.colorBlind !== 'none' || s.contrasteAlto) { decir(s.colorBlind !== 'none' ? 'Apaga los filtros de daltonismo para elegir tus colores' : 'Apaga el contraste alto para elegir tus colores'); }
        else { s.tema = 'no'; if (s.tono < 0) s.tono = 205; refrescar(); decir('Colores a tu gusto: ' + nombreTono(s.tono) + '. Gira la rueda para cambiarlo'); }
      } else if ((b = t.closest('[data-tema]'))) {
        s.tema = b.getAttribute('data-tema'); if (s.tema !== 'no') s.tono = -1; refrescar(); decir('Fondo para leer: ' + NOMBRES.tema[s.tema]);
      } else if ((b = t.closest('[data-tinte]'))) {
        s.tinte = b.getAttribute('data-tinte'); refrescar(); decir('Color de la guía y del marcado: ' + NOMBRES.tinte[s.tinte]);
      } else if ((b = t.closest('[data-guardado]'))) {
        var g = guardadosLeer()[+b.getAttribute('data-guardado')], j = g && leerCodigo(g.c);
        if (j) { aplicarCodigo(j); refrescar(); decir('Se aplicó: ' + g.n); }
      } else if ((b = t.closest('[data-boton]'))) {
        s.boton = b.getAttribute('data-boton'); refrescar(); decir('Lugar del botón: ' + NOMBRES.boton[s.boton]);
      } else if ((b = t.closest('[data-profile]'))) {
        k = b.getAttribute('data-profile');
        if (!(k in PERFILES)) return;
        perfil(k, !s.profiles[k]); refrescar(); decir('Perfil ' + PERFILES[k] + (s.profiles[k] ? ': activado' : ': desactivado'));
        if (k === 'daltonismo' && s.profiles[k]) {                  // lleva directo a elegir el tipo de daltonismo
          pestana('ver');
          var chip = p.querySelector('[data-color-blind]'); if (chip) { chip.focus(); if (chip.scrollIntoView) chip.scrollIntoView({ block: 'center' }); }
        }
      } else if (t.closest('.a11y-reset')) {
        restablecer(); decir('Todos los ajustes se restablecieron');
      }
    });
  }, true);

  document.addEventListener('keydown', function (e) {
    if (CONFIG.atajo && e.altKey && !e.ctrlKey && !e.metaKey && e.code === 'KeyA') {
      e.preventDefault(); e.stopPropagation();
      if (panelAbierto()) cerrar(); else abrir();
      return;
    }
    var p = panelAbierto();
    if (!p && lectura) {                         // lectura simplificada abierta
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); lecturaCerrar(); }
      else if (e.key === 'Tab') {
        var fl = enfocables(lectura).concat(Array.prototype.slice.call(document.querySelectorAll('.a11y-launcher')));
        var il = fl.indexOf(document.activeElement);
        if (e.shiftKey && il <= 0) { e.preventDefault(); fl[fl.length - 1].focus(); }
        else if (!e.shiftKey && (il === fl.length - 1 || il < 0)) { e.preventDefault(); fl[0].focus(); }
      }
      return;
    }
    if (!p) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
    var tab = e.target && e.target.closest ? e.target.closest('.a11y-tab') : null;
    if (tab) {                                   // flechas: cambiar de pestaña
      var ids = PESTANAS.map(function (x) { return x[0]; }), ia = ids.indexOf(estado.pestana);
      var dt = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : e.key === 'Home' ? -9 : e.key === 'End' ? 9 : 0;
      if (dt) { e.preventDefault(); e.stopPropagation(); pestana(ids[Math.abs(dt) === 9 ? (dt < 0 ? 0 : ids.length - 1) : (ia + dt + ids.length) % ids.length], true); return; }
    }
    if (e.key === 'Tab') {                       // el foco no se sale del menú
      var f = enfocables(p); if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
      return;
    }
    if (e.target && e.target.closest && e.target.closest('.a11y-rueda')) return;   // la rueda de colores usa las flechas (y no deja que muevan la sala)
    var paso = e.target && e.target.closest ? e.target.closest('.a11y-linea__paso') : null;
    if (paso) {                                  // flechas: moverse por la línea
      var d = (e.key === 'ArrowRight' || e.key === 'ArrowDown') ? 1 : (e.key === 'ArrowLeft' || e.key === 'ArrowUp') ? -1 : e.key === 'Home' ? -9 : e.key === 'End' ? 9 : 0;
      if (!d) return;
      e.preventDefault(); e.stopPropagation();
      var caja = paso.closest('.a11y-linea'), ln = linea(caja.getAttribute('data-linea'));
      var k = Math.max(0, Math.min(ln.ops.length - 1, indiceLinea(ln) + d));
      conHistorial(function () { cambiarLinea(ln.id, ln.ops[k][0], caja); });
    } else if (/^Arrow|^Key[WASDQEIPF]$|^Space$/.test(e.code || '') && !(e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName))) {
      e.stopPropagation();                       // con el menú abierto, las teclas no mueven la sala 3D
    }
  }, true);

  function restablecer() {
    estado = inicial();
    daltonismoAbierto = false;
    nivel = ANIM_INICIAL;
    try { localStorage.removeItem(CLAVE_ANIM); } catch (e) { }
    var vz = vozPrefs(); if (vz.rate !== 1) vozPoner('rate', 1); if (vz.vol !== 1) vozPoner('vol', 1);     // la voz también vuelve a lo normal
    refrescar();
  }

  /* ---------- 9b. DESCRIPCIÓN BREVE DE CADA OPCIÓN ---------- */
  var pista = null, pistaDe = null, tPista = null, tOcultar = null;
  function pistaOcultar() {
    clearTimeout(tPista); clearTimeout(tOcultar);
    pistaDe = null;
    if (pista) pista.classList.remove('is-visible');
  }
  function pistaMostrar(el, txt, cuanto) {
    clearTimeout(tPista); clearTimeout(tOcultar);
    if (!pista) {
      pista = document.createElement('div');
      pista.className = 'a11y-pista'; pista.setAttribute('aria-hidden', 'true');   // los lectores de pantalla ya la reciben en cada botón
      document.body.appendChild(pista);
    }
    pistaDe = el;
    pista.textContent = tr(txt);
    pista.classList.remove('es-abajo');
    var r = el.getBoundingClientRect(), w = pista.offsetWidth, h = pista.offsetHeight, vw = window.innerWidth;
    var x = Math.max(12, Math.min(vw - w - 12, r.left + r.width / 2 - w / 2));
    var y = r.top - h - 12;
    if (y < 8) { y = r.bottom + 12; pista.classList.add('es-abajo'); }
    pista.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
    pista.style.setProperty('--pico', Math.max(14, Math.min(w - 14, r.left + r.width / 2 - x)) + 'px');
    pista.classList.add('is-visible');
    if (cuanto) tOcultar = setTimeout(pistaOcultar, cuanto);
  }
  var conMouse = mq('(hover: hover)');
  document.addEventListener('mouseover', function (e) {            // al pasar el cursor
    if (!conMouse) return;
    var a = ayudaDe(e.target);
    if (!a) { if (pistaDe && !(e.target.closest && e.target.closest('.a11y-panel'))) pistaOcultar(); return; }
    if (a[0] === pistaDe) return;
    clearTimeout(tPista);
    tPista = setTimeout(function () { pistaMostrar(a[0], a[1]); }, pistaDe ? 80 : 350);
  });
  document.addEventListener('mouseout', function (e) {
    if (!conMouse || (!pistaDe && !tPista)) return;   // en pantallas táctiles se quita sola a los pocos segundos
    var a = ayudaDe(e.relatedTarget);
    if (!a) pistaOcultar();
  });
  document.addEventListener('focusin', function (e) {              // al llegar con el teclado
    if (Date.now() - abiertoEn < 600) return;                      // al abrir el menú no sale el globo de la ✕
    var a = ayudaDe(e.target);
    if (a && e.target.matches && e.target.matches(':focus-visible')) pistaMostrar(a[0], a[1]); else if (!a) pistaOcultar();
  });
  document.addEventListener('click', function (e) {                // al tocarla o seleccionarla
    var a = ayudaDe(e.target);
    if (a && document.body.contains(a[0])) pistaMostrar(a[0], a[1], conMouse ? 0 : 4200);
  });
  /* al desplazar el menú, la descripción se recoloca junto a su opción (o se quita si esa opción ya no se ve) */
  var mx = -1, my = -1, tScroll = null;
  document.addEventListener('mousemove', function (e) { mx = e.clientX; my = e.clientY; }, { passive: true });
  document.addEventListener('scroll', function () {
    if (!pistaDe && !tPista) return;
    var el = pistaDe, txt = pista ? pista.textContent : '', resto = tOcultar ? 2600 : 0;
    pistaOcultar();
    clearTimeout(tScroll);
    tScroll = setTimeout(function () {
      if (!panelAbierto() || pistaDe) return;      // ya se mostró otra más reciente
      var a = (conMouse && mx >= 0) ? ayudaDe(document.elementFromPoint(mx, my)) : (el && document.body.contains(el) ? [el, txt] : null);
      if (!a) return;
      var r = a[0].getBoundingClientRect(), c = panelAbierto().getBoundingClientRect();
      if (r.bottom > c.top + 40 && r.top < c.bottom - 10) pistaMostrar(a[0], a[1], resto);
    }, 160);
  }, true);
  document.addEventListener('focine-a11y-panel', function (e) { if (!e.detail || !e.detail.abierto) pistaOcultar(); });

  /* ---------- 10. GUÍA DE LECTURA ---------- */
  var guia = null, gy = -1, gPend = false;
  function guiaAlDia() {
    var activa = estado.guia !== 'no';
    if (activa && !guia && document.body) {
      guia = {};
      ['regla', 'arriba', 'abajo'].forEach(function (k) {
        var d = document.createElement('div');
        d.className = 'a11y-guia a11y-guia--' + k; d.setAttribute('aria-hidden', 'true');
        document.body.appendChild(d); guia[k] = d;
      });
      var seguir = function (y) { gy = y; if (!gPend) { gPend = true; requestAnimationFrame(guiaMover); } };
      window.addEventListener('mousemove', function (e) { if (estado.guia !== 'no' && !document.pointerLockElement) seguir(e.clientY); }, { passive: true });
      window.addEventListener('touchstart', function (e) { if (estado.guia !== 'no' && e.touches[0]) seguir(e.touches[0].clientY); }, { passive: true });
      window.addEventListener('touchmove', function (e) { if (estado.guia !== 'no' && e.touches[0]) seguir(e.touches[0].clientY); }, { passive: true });
      document.addEventListener('focusin', function (e) {       // con teclado: sigue a lo que tiene el foco
        if (estado.guia === 'no' || !e.target || !e.target.getBoundingClientRect || (e.target.closest && e.target.closest('.a11y-panel'))) return;
        var r = e.target.getBoundingClientRect(); seguir(r.top + r.height / 2);
      });
      document.addEventListener('pointerlockchange', function () { html.classList.toggle('a11y-guia-oculta', !!document.pointerLockElement || !!panelAbierto()); });
    }
    if (activa && guia) { if (gy < 0) gy = Math.round(window.innerHeight * 0.4); guiaMover(); }
  }
  function guiaMover() {
    gPend = false;
    if (!guia) return;
    var alto = 54 + estado.texto * 9 + estado.renglon * 8;     // mitad de la ventana de la máscara
    guia.regla.style.transform = 'translateY(' + Math.round(gy) + 'px)';
    guia.arriba.style.transform = 'translateY(' + Math.round(gy - alto - window.innerHeight) + 'px)';
    guia.abajo.style.transform = 'translateY(' + Math.round(gy + alto) + 'px)';
  }

  /* ---------- 10b. LUPA DE TEXTO: muestra en grande lo que está bajo el cursor o el dedo ---------- */
  var lupa = null, lupaPend = false, lx = 0, ly = 0;
  function oracionEn(x, y) {                       // la oración exacta que está bajo el punto, si el navegador lo permite
    var nodo = null, pos = 0, r;
    try {
      if (document.caretRangeFromPoint) { r = document.caretRangeFromPoint(x, y); if (r) { nodo = r.startContainer; pos = r.startOffset; } }
      else if (document.caretPositionFromPoint) { r = document.caretPositionFromPoint(x, y); if (r) { nodo = r.offsetNode; pos = r.offset; } }
    } catch (e) { }
    if (!nodo || nodo.nodeType !== 3) return '';
    var bloque = nodo.parentNode && nodo.parentNode.closest ? nodo.parentNode.closest('p, li, h1, h2, h3, h4, h5, blockquote, figcaption, dd, dt, td, th, a, button, label') : null;
    var txt = bloque ? (bloque.innerText || bloque.textContent || '') : nodo.nodeValue;
    if (txt.length <= 200) return txt;
    var donde = txt.indexOf(nodo.nodeValue.slice(Math.max(0, pos - 12), pos + 12));
    if (donde < 0) donde = 0; else donde += Math.min(12, pos);
    var ini = Math.max(txt.lastIndexOf('. ', donde), txt.lastIndexOf('? ', donde), txt.lastIndexOf('! ', donde), txt.lastIndexOf('\n', donde)) + 1;
    var fin = txt.slice(donde).search(/[.?!](\s|$)|\n/);
    fin = fin < 0 ? txt.length : donde + fin + 1;
    return txt.slice(ini, fin);
  }
  function lupaVer() {
    lupaPend = false;
    if (!estado.lupa || !document.body) return;
    var el = document.elementFromPoint(lx, ly), txt = '';
    if (el && el.closest && !el.closest('.a11y-panel, .a11y-lupa-caja, .a11y-launcher, .a11y-bienvenida')) {
      if (el.tagName === 'IMG') txt = el.getAttribute('alt') || '';
      else {
        txt = oracionEn(lx, ly);
        if (!txt) {
          var b = el.closest('p, li, h1, h2, h3, h4, h5, a, button, label, figcaption, blockquote, td, th, dt, dd, summary, [role="button"]') || (el.children.length === 0 ? el : null);
          if (b && b.tagName !== 'CANVAS') txt = (b.innerText || b.textContent || '') || b.getAttribute('aria-label') || '';
        }
      }
    }
    txt = String(txt).replace(/\s+/g, ' ').trim();
    if (txt.length > 220) txt = txt.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    if (!lupa) { lupa = document.createElement('div'); lupa.className = 'a11y-lupa-caja'; lupa.setAttribute('aria-hidden', 'true'); document.body.appendChild(lupa); }
    lupa.textContent = txt;
    lupa.classList.toggle('is-visible', !!txt);
    var arriba = ly > window.innerHeight - 200;     // si el cursor anda abajo, la lupa se va arriba para no taparlo
    lupa.style.top = arriba ? '18px' : ''; lupa.style.bottom = arriba ? 'auto' : '';
  }
  function lupaSeguir(x, y) { if (!estado.lupa || document.pointerLockElement) return; lx = x; ly = y; if (!lupaPend) { lupaPend = true; requestAnimationFrame(lupaVer); } }
  window.addEventListener('mousemove', function (e) { lupaSeguir(e.clientX, e.clientY); }, { passive: true });
  window.addEventListener('touchstart', function (e) { if (e.touches[0]) lupaSeguir(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
  window.addEventListener('touchmove', function (e) { if (e.touches[0]) lupaSeguir(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

  /* ---------- 10c. LECTURA SIMPLIFICADA: la página como texto limpio, en una columna ---------- */
  var lectura = null;
  function contenidoLectura() {
    var lista = [], raiz = document.querySelector('main');
    function texto(n) {                          // sin lo que solo es adorno (por ejemplo, los números que se animan)
      var c = n.cloneNode(true);
      Array.prototype.forEach.call(c.querySelectorAll('[aria-hidden="true"], script, style, svg'), function (x) { if (x.parentNode) x.parentNode.removeChild(x); });
      Array.prototype.forEach.call(c.querySelectorAll('br'), function (x) { x.parentNode.replaceChild(document.createTextNode(' '), x); });
      return String(c.textContent || '').replace(/\s+/g, ' ').trim();
    }
    if (raiz) {
      Array.prototype.forEach.call(raiz.querySelectorAll('h1, h2, h3, h4, p, li, blockquote, figcaption, dt, dd, img'), function (n) {
        if (n.closest('[aria-hidden="true"], [hidden], nav, button, form, script, style, .a11y-panel, .modal-overlay, .lector-bar')) return;
        if (!n.offsetParent && getComputedStyle(n).position !== 'fixed') return;
        if (n.tagName === 'IMG') {
          var alt = (n.getAttribute('alt') || '').trim();
          if (alt && (n.naturalWidth || n.width) >= 120) lista.push({ t: 'img', src: n.currentSrc || n.src, txt: alt });
          return;
        }
        if (/^(LI|BLOCKQUOTE|DD|DT)$/.test(n.tagName) && n.querySelector('p, li, h1, h2, h3, h4')) return;     // su contenido ya entra por separado
        var t = texto(n);
        if (t.length > 1) lista.push({ t: n.tagName.toLowerCase(), txt: t });
      });
    } else {                                       // sala 3D: se arma con las obras de la sala
      var d = null, id = (location.search.match(/[?&]sala=([^&#]+)/) || [])[1];
      try { d = (typeof museoData !== 'undefined' && museoData) || window.museoData; } catch (e) { d = window.museoData; }
      var salas = (d && d.salas) || [], sala = salas.filter(function (x) { return String(x.id) === String(id); })[0] || salas[0];
      if (sala) {
        lista.push({ t: 'h1', txt: String(sala.nombre || sala.titulo || 'Sala') });
        if (sala.descripcion) lista.push({ t: 'p', txt: String(sala.descripcion) });
        (sala.elementos || []).forEach(function (o) {
          if (!o) return;
          var esP = o.tipo === 'personaje', esV = o.tipo === 'video';
          lista.push({ t: esP ? 'h2' : 'h3', txt: String(o.nombre || o.titulo || 'Sin título') });
          var dato = (esP ? 'Personaje' : esV ? 'Video' : 'Fotografía') + ((o.vida || o.anio) ? ' · ' + (o.vida || o.anio) : '');
          lista.push({ t: 'dato', txt: dato });
          if (!esV && o.url) lista.push({ t: 'img', src: o.url, txt: (esP ? 'Retrato de ' : '') + String(o.nombre || o.titulo || '') });
          var cuerpo = o.semblanza || o.descripcion;
          (Array.isArray(cuerpo) ? cuerpo : [cuerpo]).forEach(function (c) { if (c && String(c).trim()) lista.push({ t: 'p', txt: String(c).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim() }); });
        });
      }
    }
    return lista;
  }
  function lecturaAbrir() {
    if (lectura || !document.body) return;
    var lista = contenidoLectura();
    lectura = document.createElement('div');
    lectura.className = 'a11y-lectura';
    lectura.setAttribute('role', 'dialog'); lectura.setAttribute('aria-modal', 'true'); lectura.setAttribute('aria-label', 'Lectura simplificada');
    lectura.innerHTML = '<div class="a11y-lectura__barra"><span>Lectura simplificada</span><button type="button" class="a11y-lectura__cerrar">Cerrar lectura</button></div>' +
      '<div class="a11y-lectura__hoja" tabindex="0"><article class="a11y-lectura__texto"></article></div>';
    var art = lectura.querySelector('.a11y-lectura__texto');
    if (!lista.length) lista = [{ t: 'p', txt: 'Esta página no tiene texto para mostrar aquí.' }];
    lista.forEach(function (x) {
      var n;
      if (x.t === 'img') {
        n = document.createElement('figure');
        var im = document.createElement('img'); im.src = x.src; im.alt = x.txt; im.loading = 'lazy'; im.draggable = false;
        im.onerror = function () { if (n.parentNode) n.parentNode.removeChild(n); };
        var fc = document.createElement('figcaption'); fc.textContent = x.txt;
        n.appendChild(im); n.appendChild(fc);
      } else {
        n = document.createElement(/^h[1-4]$/.test(x.t) ? x.t : 'p');
        if (x.t === 'li') { n.className = 'es-lista'; n.textContent = '• ' + x.txt; }
        else { if (x.t === 'dato' || x.t === 'figcaption' || x.t === 'dt') n.className = 'es-dato'; n.textContent = x.txt; }
      }
      art.appendChild(n);
    });
    lectura.addEventListener('contextmenu', function (e) { if (e.target.tagName === 'IMG') e.preventDefault(); });   // las fotos del acervo no se guardan desde aquí
    document.body.appendChild(lectura);
    html.classList.add('a11y-leyendo');
    pintar();
    lectura.querySelector('.a11y-lectura__cerrar').focus();
    avisar('focine-a11y-panel', { abierto: true, lectura: true });
    decir('Lectura simplificada abierta. Escape para cerrar.');
  }
  function lecturaCerrar() {
    if (!lectura) return;
    if (lectura.parentNode) lectura.parentNode.removeChild(lectura);
    lectura = null;
    html.classList.remove('a11y-leyendo');
    avisar('focine-a11y-panel', { abierto: false, lectura: true });
    var l = document.querySelector('.a11y-launcher'); if (l) l.focus();
  }

  /* ---------- 10d. SALTOS RÁPIDOS: ir directo a una parte de la página ---------- */
  var destinos = [];
  function saltosArmar() {
    destinos = [];
    function mas(el, txt, esTitulo) { if (el && destinos.every(function (d) { return d.el !== el; })) destinos.push({ el: el, txt: txt, tit: !!esTitulo }); }
    mas(document.querySelector('main, #contenido, [role="main"]'), 'Contenido principal');
    mas(document.querySelector('#mainNav, .main-nav, header nav'), 'Menú del sitio');
    Array.prototype.slice.call(document.querySelectorAll('main h2')).filter(function (h) { return h.offsetParent && !h.closest('[aria-hidden="true"], .modal-overlay'); }).slice(0, 10).forEach(function (h) {
      var t = String(h.innerText || h.textContent || '').replace(/\s+/g, ' ').trim();
      if (t) mas(h, t.length > 54 ? t.slice(0, 52) + '…' : t, true);
    });
    mas(document.querySelector('.site-footer, footer'), 'Pie de página');
    todos('.a11y-saltos', function (ul) {
      ul.innerHTML = destinos.map(function (d, i) { return '<li><button type="button" data-salto="' + i + '"' + (d.tit ? ' class="es-titulo"' : '') + '>' + d.txt.replace(/</g, '&lt;') + '</button></li>'; }).join('');
      ul.hidden = !destinos.length;
    });
    todos('.a11y-saltos-tit', function (t) { t.hidden = !destinos.length; });
  }
  function saltar(i) {
    var d = destinos[i]; if (!d || !document.body.contains(d.el)) return;
    cerrar(true);
    if (!d.el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(d.el.tagName)) d.el.setAttribute('tabindex', '-1');
    try { d.el.scrollIntoView({ block: 'start', behavior: (nivel === 'max' || nivel === 'media') ? 'smooth' : 'auto' }); } catch (e) { d.el.scrollIntoView(true); }
    try { d.el.focus({ preventScroll: true }); } catch (e) { d.el.focus(); }
    decir('Fuiste a: ' + d.txt);
  }

  /* ---------- 10e. DETENER TODO ---------- */
  function detenerTodo() {
    ponerNivel('nada');
    estado.silencio = true;
    todos('video, audio', function (m) { try { m.pause(); } catch (e) { } });
    todos('iframe[src*="youtube"]', function (f) { try { f.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', '*'); } catch (e) { } });
    try { if (window.speechSynthesis) window.speechSynthesis.cancel(); } catch (e) { }
    refrescar();
  }

  /* ---------- 10f. LLEVAR LOS AJUSTES A OTRO DISPOSITIVO (un enlace; nada se envía a ningún servidor) ---------- */
  var NO_VIAJAN = ['profiles', 'pestana', 'tipografiaOpen', 'cursorOpen', 'guiaOpen', 'zoom', 'espaciado', 'saturacion', 'boton', 'botonGrande'];
  function codigoAjustes() {
    var d = {};
    Object.keys(BASE).forEach(function (k) { if (NO_VIAJAN.indexOf(k) < 0 && estado[k] !== BASE[k]) d[k] = estado[k]; });
    var pf = Object.keys(estado.profiles).filter(function (k) { return estado.profiles[k]; });
    if (pf.length) d.p = pf;
    if (nivel !== 'max') d.a = nivel;
    return 'F1' + btoa(unescape(encodeURIComponent(JSON.stringify(d)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function enlaceAjustes() {
    var c = codigoAjustes();
    try { var u = new URL(location.href); u.searchParams.set('a11y', c); u.hash = ''; return u.toString(); } catch (e) { return location.href.split('#')[0] + (location.search ? '&' : '?') + 'a11y=' + c; }
  }
  function leerCodigo(txt) {
    txt = String(txt || '').trim();
    var m = txt.match(/[?&#]a11y=([^&#\s]+)/);
    if (m) { try { txt = decodeURIComponent(m[1]); } catch (e) { txt = m[1]; } }
    if (!/^F1[A-Za-z0-9_-]+$/.test(txt) || txt.length > 1500) return null;
    try {
      var j = JSON.parse(decodeURIComponent(escape(atob(txt.slice(2).replace(/-/g, '+').replace(/_/g, '/')))));
      return (j && typeof j === 'object' && !Array.isArray(j)) ? j : null;
    } catch (e) { return null; }
  }
  function aplicarCodigo(j) {
    var m = copia(BASE);
    Object.keys(BASE).forEach(function (k) { if (NO_VIAJAN.indexOf(k) < 0 && k in j && typeof j[k] === typeof BASE[k]) m[k] = j[k]; });
    if (Array.isArray(j.p)) j.p.forEach(function (k) { if (typeof k === 'string' && k in m.profiles) m.profiles[k] = true; });
    m.pestana = estado.pestana; m.boton = estado.boton; m.botonGrande = estado.botonGrande;
    estado = ordenar(m);
    daltonismoAbierto = estado.colorBlind !== 'none';
    ponerNivel(NIVELES.indexOf(j.a) >= 0 ? j.a : 'max');
  }

  /* ---------- 10g. BIENVENIDA: un aviso pequeño, una sola vez ---------- */
  var bienvenida = null, tBienvenida = null;
  function bienvenidaCerrar() {
    clearTimeout(tBienvenida);
    if (!bienvenida) return;
    var b = bienvenida; bienvenida = null;
    b.classList.remove('is-visible');
    setTimeout(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 320);
  }
  function bienvenidaVer() {
    var CL = 'focine-a11y-bienvenida';
    if (!CONFIG.bienvenida) return;
    try { if (localStorage.getItem(CL) || localStorage.getItem(CLAVE)) return; } catch (e) { return; }
    var intentos = 0;
    setTimeout(function esperar() {
      var l = document.querySelector('.a11y-launcher');
      var ocupado = !l || !l.offsetParent && getComputedStyle(l).position !== 'fixed' || panelAbierto() || lectura ||
        document.querySelector('.cookies:not([hidden]), .mm-portada.is-visible, .mm-overlay.is-visible, .modal-overlay.open, .modal-overlay.is-open');
      if (ocupado) { if (++intentos < 120) setTimeout(esperar, 1500); return; }
      try { if (localStorage.getItem(CL)) return; localStorage.setItem(CL, '1'); } catch (e) { }
      bienvenida = document.createElement('div');
      bienvenida.className = 'a11y-bienvenida';
      bienvenida.setAttribute('role', 'region'); bienvenida.setAttribute('aria-label', 'Aviso de accesibilidad');
      bienvenida.innerHTML = '<p><strong>Este museo se ajusta a ti</strong>Puedes agrandar las letras, escuchar las páginas, cambiar los colores o calmar el movimiento.</p>' +
        '<div><button type="button" data-bienvenida="abrir">Ver opciones</button><button type="button" data-bienvenida="no">No, gracias</button></div>';
      var r = l.getBoundingClientRect();
      if (r.left + r.width / 2 < window.innerWidth / 2) bienvenida.style.left = Math.max(12, Math.round(r.left)) + 'px';
      else bienvenida.style.right = Math.max(12, Math.round(window.innerWidth - r.right)) + 'px';
      bienvenida.style.bottom = Math.round(window.innerHeight - r.top + 12) + 'px';
      document.body.appendChild(bienvenida);
      requestAnimationFrame(function () { if (bienvenida) bienvenida.classList.add('is-visible'); });
      decir('Este sitio tiene un menú de accesibilidad.' + (CONFIG.atajo ? ' Se abre con Alt más A.' : ''));
      tBienvenida = setTimeout(bienvenidaCerrar, 14000);
    }, 2500);
  }
  document.addEventListener('focine-a11y-panel', function (e) { if (e.detail && e.detail.abierto) bienvenidaCerrar(); });
  document.addEventListener('focine-sala-modo', function () { pintar(); });      // la sala entró o salió del recorrido guiado

  /* ---------- 10h. BUSCADOR DE AJUSTES ---------- */
  var consulta = '';
  var PISTAS = {       // otras palabras con las que la gente busca cada ajuste
    texto: 'letra grande tamaño agrandar zoom', espacio: 'separar letras palabras', renglon: 'interlineado lineas', ancho: 'columna angosta corto',
    color: 'saturacion grises blanco negro', anim: 'movimiento animacion mareo', tiempo: 'lento despacio esperar mas', vozVel: 'lector hablar rapido lento', vozVol: 'lector sonido fuerte bajo',
    camara: 'sala mirar girar mareo', paso: 'sala caminar rapido lento', audio: 'voz lector escuchar hablar narrar ciego', contrasteOscuro: 'noche negro', contrasteAlto: 'ver mejor nitido',
    lupa: 'agrandar zoom ampliar', decorativas: 'fondo limpio simple', resaltado: 'subrayar resaltar', enlaces: 'links vinculos subrayar', toque: 'dedo grande tocar',
    barrido: 'pulsador switch teclado tecla', botonGrande: 'icono flotante', silencio: 'mudo callar ruido bocina quitar audio sonido', grosor: 'negrita gruesa',
    volGeneral: 'sonido volumen audio fuerte bajo todo', volAmbiente: 'sonido volumen pajaros viento lluvia paisaje fondo', volMusica: 'sonido volumen radio melodia cancion',
    volEfectos: 'sonido volumen pasos puertas golpes ruido', volAvisos: 'sonido volumen notas clic botones interfaz', volVoces: 'sonido volumen testimonio video audio voces grabacion',
    pasos: 'sala recorrido anterior siguiente', lectura: 'modo lector simple limpio', detener: 'pausa parar alto', copiar: 'compartir otro celular computadora', guardar: 'favoritos mis ajustes',
    font: 'letra tipografia fuente dislexia', cursor: 'flecha mouse puntero', guia: 'regla mascara renglon', tema: 'crema amarillo azul fondo papel colores rueda tono gusto personalizar paleta', 'color-blind': 'daltonico colores rojo verde',
    boton: 'esquina mover lugar', tinte: 'color resaltado guia',
    /* las opciones de "Para ti" también se encuentran con las palabras de siempre */
    'perfil-ceguera': 'ceguera ciego no veo escuchar voz lector', 'perfil-vision': 'baja vision ver grande lentes', 'perfil-sordera': 'sordera sordo audicion oir',
    'perfil-motora': 'discapacidad motora movilidad silla mano caminar', 'perfil-dislexia': 'dislexia leer letra', 'perfil-daltonismo': 'daltonismo daltonico colores',
    'perfil-movimiento': 'mareo movimiento sensible animaciones', 'perfil-concentracion': 'concentracion distraer atencion enfocar', 'perfil-mayores': 'personas mayores adulto mayor abuelos'
  };
  function sinAcentos(t) { t = String(t).toLowerCase(); try { t = t.normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) { } return t; }
  function claveDe(u) {
    var k = u.getAttribute('data-toggle') || u.getAttribute('data-linea') || u.getAttribute('data-accion');
    if (k) return k;
    if (u.hasAttribute('data-profile')) return 'perfil-' + u.getAttribute('data-profile');
    if (u.hasAttribute('data-contrast-option')) return u.getAttribute('data-contrast-option') === 'alto' ? 'contrasteAlto' : 'contrasteOscuro';
    var c = u.querySelector('.a11y-chip'), lista = ['font', 'cursor', 'guia', 'tema', 'color-blind', 'boton', 'tinte'];
    for (var i = 0; c && i < lista.length; i++) if (c.hasAttribute('data-' + lista[i])) return lista[i];
    return '';
  }
  function buscar(q) {
    q = sinAcentos(q || '').replace(/\s+/g, ' ').trim();
    consulta = q;
    todos('.a11y-panel', function (p) {
      var res = p.querySelector('.a11y-resultados'), campo = p.querySelector('.a11y-buscar');
      if (!res) return;
      res.innerHTML = '';
      if (!q) { if (campo && campo.value) campo.value = ''; return; }
      var palabras = q.split(' '), filas = [], otros = [];
      Array.prototype.forEach.call(p.querySelectorAll('.a11y-seccion .a11y-fila, .a11y-seccion .a11y-linea, .a11y-seccion .a11y-subpanel'), function (u) {
        var donde = sinAcentos(u.textContent + ' ' + (u.getAttribute('aria-description') || '') + ' ' + (PISTAS[claveDe(u)] || ''));
        if (!palabras.every(function (w) { return donde.indexOf(w) >= 0; })) return;
        var c = u.cloneNode(true);             // una copia: los clics funcionan igual porque el menú escucha por tipo de control
        c.removeAttribute('id');
        Array.prototype.forEach.call(c.querySelectorAll('[id]'), function (x) { x.removeAttribute('id'); });
        Array.prototype.forEach.call(c.querySelectorAll('[aria-labelledby]'), function (x) { var t = c.querySelector('.a11y-linea__tit'); x.removeAttribute('aria-labelledby'); if (t) x.setAttribute('aria-label', t.textContent); });
        if (c.classList.contains('a11y-fila')) filas.push(c);
        else if (c.classList.contains('a11y-linea')) { var caja = document.createElement('div'); caja.className = 'a11y-lineas'; caja.appendChild(c); otros.push(caja); }
        else otros.push(c);
      });
      var n = filas.length + otros.length, aviso = document.createElement('p');
      aviso.className = 'a11y-nota'; aviso.setAttribute('role', 'status');
      aviso.textContent = n ? (n === 1 ? '1 ajuste encontrado' : n + ' ajustes encontrados') : 'Nada coincide. Prueba con otra palabra, por ejemplo: letra, color, voz.';
      res.appendChild(aviso);
      if (filas.length) {
        var fuertes = filas.filter(function (f) { return f.classList.contains('a11y-fila--fuerte'); });
        var g = document.createElement('div'); g.className = 'a11y-grupo';
        filas.forEach(function (f) { if (fuertes.indexOf(f) < 0) g.appendChild(f); });
        fuertes.forEach(function (f) { res.appendChild(f); });
        if (g.firstChild) res.appendChild(g);
      }
      otros.forEach(function (o) { res.appendChild(o); });
    });
    pintar();
  }
  document.addEventListener('input', function (e) { if (e.target && e.target.classList && e.target.classList.contains('a11y-buscar')) buscar(e.target.value); });

  /* ---------- 10i. MIS COMBINACIONES GUARDADAS ---------- */
  var CLAVE_GUARDADOS = 'focine-a11y-guardados', MAX_GUARDADOS = 6;
  function guardadosLeer() {
    try {
      var g = JSON.parse(localStorage.getItem(CLAVE_GUARDADOS));
      return Array.isArray(g) ? g.filter(function (x) { return x && typeof x.n === 'string' && typeof x.c === 'string'; }).slice(0, MAX_GUARDADOS) : [];
    } catch (e) { return []; }
  }
  function guardadosEscribir(g) { try { localStorage.setItem(CLAVE_GUARDADOS, JSON.stringify(g)); } catch (e) { } pintarGuardados(); }
  function notaGuardar(txt) { todos('.a11y-nota--guardar', function (n) { n.textContent = tr(txt); }); decir(txt); }
  function pintarGuardados() {
    var g = guardadosLeer();
    todos('.a11y-guardados', function (ul) {
      ul.innerHTML = '';
      g.forEach(function (x, i) {
        var li = document.createElement('li'), a = document.createElement('button'), b = document.createElement('button');
        a.type = b.type = 'button';
        a.setAttribute('data-guardado', i); a.textContent = x.n; a.setAttribute('aria-description', 'Aplica esta combinación de ajustes.');
        b.setAttribute('data-borrar', i); b.textContent = '×'; b.setAttribute('aria-label', 'Borrar ' + x.n);
        li.appendChild(a); li.appendChild(b); ul.appendChild(li);
      });
    });
  }
  function guardadoNuevo(p) {
    var campo = p.querySelector('.a11y-nombre'), g = guardadosLeer();
    if (g.length >= MAX_GUARDADOS) { notaGuardar('Ya tienes ' + MAX_GUARDADOS + ' combinaciones. Borra una para guardar otra.'); return; }
    var n = String(campo ? campo.value : '').replace(/\s+/g, ' ').trim().slice(0, 30) || 'Mi combinación ' + (g.length + 1);
    g.push({ n: n, c: codigoAjustes() });
    if (campo) campo.value = '';
    guardadosEscribir(g);
    notaGuardar('Guardada: ' + n);
  }
  function guardadoBorrar(i) {
    var g = guardadosLeer(), x = g[i];
    if (!x) return;
    g.splice(i, 1); guardadosEscribir(g);
    notaGuardar('Se borró: ' + x.n);
    var p = panelAbierto(), f = p && (p.querySelector('.a11y-guardados button') || p.querySelector('.a11y-nombre')); if (f) f.focus();
  }

  /* ---------- 10j. USAR CON UN SOLO BOTÓN (barrido)
     Un marco recorre solo lo que hay en pantalla. Con Espacio, Enter, un clic o un toque en cualquier
     parte se elige lo que esté marcado. Para salir: el botón "Salir" de la barra de arriba (se puede
     pulsar directo) o la tecla Escape dos veces seguidas. ---------- */
  var barridoListo = true, bT = null, bMs = 0, bEl = null, bAnillo = null, bExtra = null, bEsc = 0;
  function barridoRaiz() {
    return lectura || panelAbierto() || document.querySelector('.mm-overlay.is-visible, .mm-portada.is-visible, .modal-overlay.open, .modal-overlay.is-open, .modal-overlay.active, .cookies:not([hidden])') || document.body;
  }
  function barridoLista() {
    var raiz = barridoRaiz(), alto = window.innerHeight, ancho = window.innerWidth;
    var l = Array.prototype.filter.call(raiz.querySelectorAll('a[href], button, input, select, textarea, summary, [role="button"], [tabindex]:not([tabindex="-1"])'), function (el) {
      if (el.disabled || el.closest('[aria-hidden="true"], [hidden], .a11y-panel:not(.open), .a11y-barrido-extra, .a11y-pista')) return false;
      var r = el.getBoundingClientRect();
      if (r.width < 4 || r.height < 4) return false;
      if (raiz === document.body && (r.bottom < 4 || r.top > alto - 4 || r.right < 4 || r.left > ancho - 4)) return false;
      var cs = getComputedStyle(el);
      return cs.visibility !== 'hidden' && cs.pointerEvents !== 'none' && +cs.opacity > 0.05;
    });
    if (bExtra) {
      var mueve = raiz === document.body && document.documentElement.scrollHeight > alto + 60;
      Array.prototype.forEach.call(bExtra.querySelectorAll('[data-barrido="subir"], [data-barrido="bajar"]'), function (b) { b.hidden = !mueve; });
      Array.prototype.forEach.call(bExtra.querySelectorAll('button'), function (b) { if (!b.hidden) l.push(b); });
    }
    return l;
  }
  function barridoMarcar() {
    if (!bAnillo) return;
    if (!bEl || !document.body.contains(bEl)) { bAnillo.classList.remove('is-visible'); return; }
    var r = bEl.getBoundingClientRect();
    bAnillo.style.transform = 'translate(' + Math.round(r.left - 6) + 'px,' + Math.round(r.top - 6) + 'px)';
    bAnillo.style.width = Math.round(r.width + 12) + 'px'; bAnillo.style.height = Math.round(r.height + 12) + 'px';
    bAnillo.classList.add('is-visible');
  }
  function barridoPaso() {
    if (!estado.barrido) return;
    var l = barridoLista();
    if (!l.length) { bEl = null; barridoMarcar(); return; }
    bEl = l[(l.indexOf(bEl) + 1) % l.length];
    if (barridoRaiz() !== document.body && !bEl.closest('.a11y-barrido-extra') && bEl.scrollIntoView) { try { bEl.scrollIntoView({ block: 'nearest' }); } catch (e) { } }
    barridoMarcar();
  }
  function barridoElegir() {
    var e = bEl;
    if (!e || !document.body.contains(e)) return;
    if (e.matches('input:not([type="checkbox"]):not([type="radio"]):not([type="button"]):not([type="submit"]), textarea, select')) e.focus(); else e.click();
    bEl = null;                                 // después de elegir, el recorrido vuelve a empezar (puede haber cambiado la pantalla)
    clearInterval(bT); bT = setInterval(barridoPaso, bMs);
    setTimeout(barridoMarcar, 60);
  }
  function barridoAlDia() {
    if (!barridoListo || !document.body) return;
    var ms = [1700, 2800, 4200][estado.tiempo] || 1700;
    if (estado.barrido) {
      if (!bAnillo) {
        bAnillo = document.createElement('div'); bAnillo.className = 'a11y-anillo'; bAnillo.setAttribute('aria-hidden', 'true'); document.body.appendChild(bAnillo);
        bExtra = document.createElement('div'); bExtra.className = 'a11y-barrido-extra'; bExtra.setAttribute('role', 'group'); bExtra.setAttribute('aria-label', 'Modo de un solo botón');
        bExtra.innerHTML = '<button type="button" data-barrido="subir">Subir la página</button><button type="button" data-barrido="bajar">Bajar la página</button><button type="button" data-barrido="salir">Salir de este modo</button>';
        document.body.appendChild(bExtra);
        window.addEventListener('scroll', barridoMarcar, { passive: true, capture: true });
      }
      if (!bT || bMs !== ms) { clearInterval(bT); bMs = ms; bT = setInterval(barridoPaso, ms); }
    } else if (bT) {
      clearInterval(bT); bT = null; bEl = null; barridoMarcar();
    }
  }
  function barridoIntercepta(e) {              // un clic o toque en cualquier parte = elegir lo marcado
    if (!estado.barrido || !e.isTrusted) return false;
    if (e.target.closest('.a11y-barrido-extra') || (bEl && bEl.contains(e.target))) return false;
    e.preventDefault(); e.stopPropagation();
    barridoElegir();
    return true;
  }
  function barridoBoton(cual) {
    if (cual === 'salir') { estado.barrido = false; refrescar(); decir('Usar con un solo botón: desactivado'); }
    else window.scrollBy({ top: (cual === 'bajar' ? 0.8 : -0.8) * window.innerHeight, behavior: (nivel === 'max' || nivel === 'media') ? 'smooth' : 'auto' });
  }
  document.addEventListener('keydown', function (e) {
    if (!estado.barrido) return;
    if (e.key === 'Escape') { if (Date.now() - bEsc < 900) barridoBoton('salir'); bEsc = Date.now(); return; }
    if (e.repeat || (e.code !== 'Space' && e.key !== 'Enter')) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    e.preventDefault(); e.stopPropagation();
    barridoElegir();
  }, true);
  ['mousedown', 'pointerdown'].forEach(function (n) {     // que el clic de "elegir" no capture el mouse en la sala 3D
    window.addEventListener(n, function (e) {
      if (estado.barrido && e.isTrusted && e.target && e.target.closest && !e.target.closest('.a11y-barrido-extra, input, textarea, select') && !(bEl && bEl.contains(e.target))) e.stopPropagation();
    }, true);
  });

  /* (La traducción del sitio se retiró: el menú y las páginas están solo en español.) */
  function tr(t) { return t; }

  /* ---------- 11. ARRANQUE ---------- */
  estilos();
  aplicar();
  function listo() {
    /* ¿se llegó con un enlace que trae ajustes (?a11y=...)? se aplican, se guardan y el enlace queda limpio */
    var traidos = leerCodigo(location.search), conCodigo = false;
    if (traidos) {
      aplicarCodigo(traidos); conCodigo = true;
      try { var u = new URL(location.href); u.searchParams.delete('a11y'); history.replaceState(null, '', u.pathname + u.search + u.hash); } catch (e) { }
    }
    montar();
    refrescar({ guardar: conCodigo, forzarAnim: true });
    bienvenidaVer();
    /* la sala 3D arma su menú un poco después: se revisa unos segundos */
    var intentos = 0;
    var t = setInterval(function () { montar(); if (++intentos > 80 || (document.querySelector('.a11y-panel') && document.querySelector('.a11y-panel').__focineA11y)) clearInterval(t); }, 500);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', listo); else listo();

  function releer() {
    estado = cargar(); daltonismoAbierto = estado.colorBlind !== 'none' || estado.profiles.daltonismo; nivel = cargarNivel();
    refrescar({ guardar: false });
  }
  window.addEventListener('storage', function (e) { if (e.key === CLAVE || e.key === CLAVE_ANIM) releer(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) releer(); });

  window.FocineA11y = {
    estado: function () { var c = copia(estado); c.animaciones = nivel; return c; },
    poner: function (k, v) {
      if (k === 'animaciones') ponerNivel(v);
      else if (k in BASE && k !== 'profiles') estado[k] = v;
      else return;
      refrescar();
    },
    /* enciende o apaga un perfil de "Para ti" (lo usa el cuestionario de bienvenida): FocineA11y.perfil('mayores', true) */
    perfil: function (k, on) {
      if (!(k in PERFILES)) return;
      on = on !== false;
      if (!!estado.profiles[k] === on) return;
      conHistorial(function () { perfil(k, on); refrescar(); });
    },
    montar: montar, abrir: abrir, cerrar: cerrar, restablecer: restablecer, buscar: buscar,
    deshacer: deshacer, lectura: lecturaAbrir, cerrarLectura: lecturaCerrar, detenerTodo: detenerTodo, enlace: enlaceAjustes
  };
  /* mismo nombre que usan la vista rápida y la sala 3D */
  window.FocineAnimaciones = {
    nivel: function () { return nivel; },
    poner: function (n) { ponerNivel(n); refrescar(); },
    pocas: function () { return nivel === 'pocas' || nivel === 'nada'; },
    niveles: NIVELES.slice()
  };
})();
