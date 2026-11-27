/* ============================================================
   CUESTIONARIO DE BIENVENIDA — Archivo FOCINE
   La primera vez que alguien entra, una ventana amable hace unas
   preguntas cortas y ajusta el sitio con los perfiles del menú de
   accesibilidad (accesibilidad.js). Todo es opcional.

   TODO SALE DEL MENÚ DE ACCESIBILIDAD (accesibilidad.js)
   Cada respuesta enciende lo mismo que el menú: los perfiles de la
   pestaña "Para ti" (con sus mismos nombres) y ajustes de las pestañas
   Ver, Leer, Navegar y Movimiento. El resumen final usa esos nombres,
   así la persona los reconoce después en el menú.

   LA PRIMERA PREGUNTA: ¿CÓMO VES LA PANTALLA?
   · 1 · No veo la pantalla → camino corto, solo de voz:
         ¿nuestra voz o tu propio lector? → ¿a qué velocidad? (se escucha
         cada velocidad) → listo. Perfil: Escuchar el museo.
   · 2 · Veo, pero con dificultad → perfil Ver todo más grande, y además:
         ¿también una voz? → tamaño del texto → contraste, modo oscuro
         o fondo para leer. Luego sigue con las demás.
   · 3 · Veo bien → sigue con las demás.

   LAS DEMÁS (para quien ve)            perfil              y si dice que sí…
     Colores (daltonismo) ............ Ajustar los colores  → filtro: Protanopia,
                                                              Deuteranopia, Tritanopia
                                                              o Monocromía (con vista previa)
     Sonido y videos ................. Leer en lugar de escuchar
     Moverte por el sitio ............ Moverme con menos esfuerzo → ¿mouse, teclado
                                                              o un solo botón?
     Lectura ......................... Leer con más comodidad → fondo para leer
     Movimiento en la pantalla ....... Menos movimiento
     Concentración ................... Enfocarme mejor   → guía de lectura
     Edad (60 o más) ................. Todo más claro y sencillo

   CÓMO FUNCIONA LA VOZ
   · Al abrir, una voz lee SOLO esta ventana.
       - No ve, o ve con dificultad: la voz sigue leyendo.
       - Ve bien, o dice que no quiere voz: la voz se apaga.
       - Ya usa su propio lector de pantalla: la voz se apaga para
         no encimarse con el suyo.
   · Los navegadores (Chrome, Edge, Safari) no dejan hablar a una página
     hasta que la persona toca algo. Por eso la ventana dice "pulsa
     cualquier tecla o toca la pantalla para escuchar". Con el primer
     toque, la voz empieza.
   · Con la voz encendida, al terminar la ventana se cierra sola y, si
     eligió que el sitio le lea, la voz pasa a leer la página.

   TECLAS: S = sí · N = no · 1, 2, 3… = opciones · flechas = moverse entre respuestas · R = repetir en voz alta
           V = encender o apagar la voz · P = prefiero no decir mi edad
           Esc = cerrar · Tab = moverse entre botones

   QUÉ SE GUARDA: solo que el cuestionario ya se contestó
   ("focine-cuestionario") y, si la persona dio su edad, solo su GRUPO
   ("focine-etapa": nino, adolescente, adulto o mayor) para que Mar adapte
   su forma de hablar. Los años y las demás respuestas NO se guardan:
   se convierten en ajustes de accesibilidad y se olvidan.

   PARA VOLVER A ABRIRLO
   · Cualquier botón o enlace con el atributo  data-cuestionario-abrir
   · En la consola o en otro archivo:  FocineBienvenida.abrir()
   · Para probarlo:  index.html?cuestionario=1
   ============================================================ */
(function () {
  'use strict';
  if (window.FocineBienvenida) return;

  /* ---------- Lo que puedes cambiar ---------- */
  var CONFIG = {
    version: 2,             // súbelo (2, 3…) para que a todas las personas se les vuelva a preguntar
    edadMayores: 60,        // desde esta edad se activa "Todo más claro y sencillo" (en México, persona adulta mayor = 60+)
    edadMin: 5, edadMax: 100,
    esperaAlAbrir: 700,     // milisegundos después de cargar la página
    cerrarSoloConVoz: true  // con la voz encendida, la ventana se cierra sola al terminar
  };
  var CLAVE = 'focine-cuestionario';
  var html = document.documentElement;
  var synth = window.speechSynthesis || null;

  /* ---------- Las preguntas ---------- */
  var ICONOS = {
    ojo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="2.8"/></svg>',
    voz: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12"/></svg>',
    lupa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M8 10.5h5M10.5 8v5"/></svg>',
    lector: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4M7 9.5h6M7 12.5h10"/></svg>',
    oido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 9.5a5 5 0 0 1 10 0c0 3-2.5 3.6-2.5 6.2A3 3 0 0 1 9 17"/><path d="M10 10a2 2 0 0 1 4 0"/></svg>',
    mano: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M9 11V5.5a1.5 1.5 0 0 1 3 0V11M12 10V4.5a1.5 1.5 0 0 1 3 0V11M15 10.5V6.5a1.5 1.5 0 0 1 3 0V14a7 7 0 0 1-7 7h-.6a6 6 0 0 1-4.6-2.2L3.6 16a1.6 1.6 0 0 1 2.3-2.2L9 16V8.5a1.5 1.5 0 0 1 3 0"/></svg>',
    libro: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5.5h6a2 2 0 0 1 2 2V19a2 2 0 0 0-2-2H4ZM20 5.5h-6a2 2 0 0 0-2 2V19a2 2 0 0 1 2-2h6Z"/></svg>',
    ondas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0"/></svg>',
    foco: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1.2" fill="currentColor"/></svg>',
    persona: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="7.5" r="3.4"/><path d="M5 20c.6-3.6 3.4-5.6 7-5.6s6.4 2 7 5.6"/></svg>',
    si: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M7 12h10"/></svg>',
    cerrar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    atras: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    candado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    ojoNo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 12S6 5.5 12 5.5c1.6 0 3 .4 4.3 1M21.5 12S18 18.5 12 18.5c-1.6 0-3-.4-4.3-1"/><path d="M9.9 14.1a2.8 2.8 0 0 1 4.2-4.2M3.5 20.5l17-17"/></svg>',
    paleta: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.3 0 1.9-.8 1.9-1.7 0-1.2-1-1.6-1-2.6 0-.9.7-1.6 1.7-1.6h2.1a3.8 3.8 0 0 0 3.8-3.8C20.5 6.7 16.7 3.5 12 3.5Z"/><circle cx="7.6" cy="11" r="1.2" fill="currentColor"/><circle cx="10.2" cy="7.4" r="1.2" fill="currentColor"/><circle cx="14.6" cy="7.6" r="1.2" fill="currentColor"/></svg>',
    duda: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.4a2.5 2.5 0 0 1 4.8.9c0 1.7-2.4 2.1-2.4 3.7"/><circle cx="12" cy="17" r=".6" fill="currentColor"/></svg>',
    letra: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 18.5 8 6.5l4.5 12M5.2 14h5.6M14.5 18.5l3-8 3 8M15.6 15.6h3.8"/></svg>',
    contraste: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 0 0 0-17Z" fill="currentColor"/></svg>',
    luna: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10Z"/></svg>',
    hoja: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5h8.5L19 8v12.5H6Z"/><path d="M14 3.5V8h5M9 12h7M9 15.5h7"/></svg>',
    teclado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 9.5h.01M9.3 9.5h.01M12.6 9.5h.01M15.9 9.5h.01M18 9.5h.01M7.5 14.5h9"/></svg>',
    interruptor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4" fill="currentColor"/></svg>',
    regla: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="9" width="19" height="6" rx="1.5"/><path d="M6.5 9v2.5M10 9v3.5M13.5 9v2.5M17 9v3.5"/></svg>',
    escuchar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 10v4h3l4 4V6l-4 4H4Z" fill="currentColor" stroke="none"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/></svg>'
  };
  /* ============================================================
     LAS PREGUNTAS, HECHAS CON EL MENÚ DE ACCESIBILIDAD
     Cada respuesta enciende lo mismo que el menú (accesibilidad.js):
       · los perfiles de la pestaña "Para ti" (mismos nombres y textos)
       · y ajustes finos de las pestañas Ver, Leer, Navegar y Movimiento
         (tamaño del texto, contraste, fondo para leer, filtro de
         daltonismo, guía de lectura, un solo botón, velocidad de la voz…)

     DOS CAMINOS
     · Quien NO ve la pantalla: solo se pregunta cómo quiere escuchar el
       museo y a qué velocidad. Lo demás es visual y no le sirve.
     · Quien ve (bien o con dificultad): sigue con todo lo demás.
     Las preguntas de "¿cuál prefieres?" solo salen si antes dijo que sí.
     ============================================================ */
  function noVe(r) { return r.vista === 'nove'; }
  function ve(r) { return r.vista !== 'nove'; }             // incluye a quien se saltó la primera pregunta
  function poco(r) { return r.vista === 'poco'; }

  /* nombres y descripciones IGUALES a los del menú (PERFILES y AYUDA.profile de accesibilidad.js) */
  var PERFIL = {
    ceguera: ['Escuchar el museo', 'Una voz te lee cada página. En la sala 3D, un recorrido narrado te acompaña.'],
    vision: ['Ver todo más grande', 'Letras muy grandes, más contraste y una flecha fácil de encontrar.'],
    daltonismo: ['Ajustar los colores', 'Un filtro con el que distingues mejor los colores.'],
    sordera: ['Leer en lugar de escuchar', 'Subtítulos y textos de lo que se dice, sin sonido de fondo y con avisos que duran más.'],
    motora: ['Moverme con menos esfuerzo', 'Botones y flecha más grandes. En la sala 3D recorres obra por obra, sin caminar.'],
    dislexia: ['Leer con más comodidad', 'Una letra pensada para leer con facilidad, más espacio entre letras y fondo crema.'],
    movimiento: ['Menos movimiento', 'Sin animaciones, colores tranquilos y una cámara suave en la sala 3D.'],
    concentracion: ['Enfocarme mejor', 'Una guía para no perder el renglón, sin adornos ni sonidos y con muy poco movimiento.'],
    mayores: ['Todo más claro y sencillo', 'Letras y botones más grandes, y enlaces fáciles de ver.']
  };

  var COLORES_MUESTRA = [
    ['Rojo', '#d23a2c'], ['Naranja', '#ec8a1f'], ['Amarillo', '#f2cf2b'], ['Verde', '#3f9b3c'],
    ['Café', '#8a5a2b'], ['Azul', '#2f6fd6'], ['Morado', '#8a4fc0'], ['Rosa', '#ee86b4']
  ];

  /* En las opciones:
       aj  = ajustes del menú que se ponen con FocineA11y.poner(clave, valor)
       vel = velocidad de la voz (la línea "Velocidad de la voz" del menú)
       nota = lo que se dice en el resumen final */
  var PASOS = [
    { id: 'vista', tipo: 'opciones', icono: 'ojo', titulo: 'Hola, qué gusto tenerte aquí',
      texto: 'Queremos que este museo se ajuste a ti. Para empezar: ¿cómo ves la pantalla?',
      voz: 'Hola, te damos la bienvenida al Museo Digital de la Memoria Audiovisual del Valle de Teotihuacán. Queremos que este museo se ajuste a ti. Para empezar: ¿cómo ves la pantalla?',
      leerDetalle: true,
      opciones: [
        { v: 'nove', icono: 'ojoNo', t: 'No veo la pantalla', d: 'Te guiamos solo con la voz y el teclado. Son dos preguntas más y listo.' },
        { v: 'poco', icono: 'lupa', t: 'Veo, pero con dificultad', d: 'Letras más grandes, más contraste y una flecha fácil de encontrar.' },
        { v: 'bien', icono: 'ojo', t: 'Veo bien', d: 'Seguimos con unas preguntas cortas sobre colores, lectura y más.' }
      ] },

    /* ---------- Camino para quien no ve ---------- */
    { id: 'lector', tipo: 'opciones', icono: 'voz', solo: noVe, leerDetalle: true,
      titulo: '¿Cómo quieres escuchar el museo?', texto: 'Elige una opción. Puedes cambiarla cuando quieras.',
      opciones: [
        { v: 'voz', icono: 'voz', t: 'Que el museo me lea en voz alta', d: 'Una voz te lee cada página y, en la sala 3D, un recorrido narrado te acompaña.' },
        { v: 'propio', icono: 'lector', t: 'Ya uso mi propio lector de pantalla', d: 'NVDA, JAWS, VoiceOver o TalkBack. Apagamos nuestra voz para no encimarnos.' }
      ] },
    { id: 'vozVel', tipo: 'opciones', icono: 'voz', solo: function (r) { return noVe(r) && r.lector !== 'propio'; }, probarVoz: true,
      titulo: '¿A qué velocidad quieres que hable la voz?',
      texto: 'Muévete con Tab o con las flechas: cada opción se dice a su velocidad. Pulsa Enter o su número para elegirla.',
      voz: '¿A qué velocidad quieres que hable la voz? Muévete con Tab o con las flechas y escucharás cada velocidad. Pulsa Enter o el número para elegirla.',
      opciones: [
        { v: 'lenta', icono: 'voz', t: 'Lenta', vel: 0.8, nota: 'Velocidad de la voz: lenta.' },
        { v: 'normal', icono: 'voz', t: 'Normal', vel: 1 },
        { v: 'rapida', icono: 'voz', t: 'Rápida', vel: 1.3, nota: 'Velocidad de la voz: rápida.' },
        { v: 'muy', icono: 'voz', t: 'Muy rápida', vel: 1.5, nota: 'Velocidad de la voz: muy rápida.' }
      ] },

    /* ---------- Para quien ve con dificultad ---------- */
    { id: 'vozExtra', tipo: 'sino', icono: 'voz', solo: poco,
      titulo: '¿Te ayudaría también una voz?', texto: 'Además de ver todo más grande, una voz puede leerte en voz alta los textos de cada página.' },
    { id: 'tamano', tipo: 'opciones', icono: 'lupa', solo: poco, prev: 'texto',
      titulo: '¿Qué tan grande quieres la letra?', texto: 'Pasa el dedo o el mouse por cada opción para ver el tamaño.',
      opciones: [
        { v: '1', icono: 'letra', t: 'Grande', aj: { texto: 1 }, nota: 'Tamaño del texto: grande.' },
        { v: '2', icono: 'letra', t: 'Muy grande', d: 'La que trae "Ver todo más grande".', aj: { texto: 2 } },
        { v: '3', icono: 'letra', t: 'Máximo', aj: { texto: 3 }, nota: 'Tamaño del texto: máximo.' }
      ] },
    { id: 'contraste', tipo: 'opciones', icono: 'contraste', solo: poco, prev: 'fondo',
      titulo: '¿Con qué colores ves mejor?', texto: 'Pasa el dedo o el mouse por cada opción para verla.',
      opciones: [
        { v: 'alto', icono: 'contraste', t: 'Más contraste', d: 'Texto y bordes más marcados.', aj: { contrasteAlto: true } },
        { v: 'oscuro', icono: 'luna', t: 'Modo oscuro', d: 'Fondo oscuro con letras claras.', aj: { contrasteAlto: true, contrasteOscuro: true, tema: 'no' }, nota: 'Modo oscuro: fondo oscuro con letras claras.' },
        { v: 'amarillo', icono: 'hoja', t: 'Fondo amarillo suave', d: 'A muchas personas les facilita la lectura.', aj: { tema: 'amarillo', contrasteOscuro: false }, nota: 'Fondo para leer: amarillo suave.' },
        { v: 'azul', icono: 'hoja', t: 'Fondo azul claro', d: 'Fondo azul claro con letra oscura.', aj: { tema: 'azul', contrasteOscuro: false }, nota: 'Fondo para leer: azul claro.' }
      ] },

    /* ---------- Para quien ve ---------- */
    { id: 'color', tipo: 'sino', icono: 'paleta', solo: ve, prev: 'color', titulo: 'Colores',
      texto: '¿Te cuesta distinguir algunos colores, por ejemplo el rojo del verde? (daltonismo)',
      voz: 'Colores. ¿Te cuesta distinguir algunos colores, por ejemplo el rojo del verde? Es lo que se conoce como daltonismo. En la pantalla hay una fila de colores: si algunos se te ven casi iguales, responde que sí.' },
    { id: 'colorTipo', tipo: 'opciones', icono: 'paleta', solo: function (r) { return ve(r) && r.color === 'si'; }, prev: 'color', vistaPrevia: true,
      titulo: '¿Qué colores se te confunden?', texto: 'Pasa el dedo o el mouse sobre cada opción para ver cómo cambian los colores de arriba. Elige con la que los distingas mejor.',
      opciones: [
        { v: 'protanopia', colores: ['#d23a2c', '#5b5b2a'], t: 'Los rojos', d: 'Protanopia: el rojo se ve oscuro o se confunde con el verde o el café.', aj: { colorBlind: 'protanopia' }, nota: 'Filtro de daltonismo: Protanopia (para los rojos).' },
        { v: 'deuteranopia', colores: ['#3f9b3c', '#d23a2c'], t: 'Los verdes', d: 'Deuteranopia: el verde se confunde con el rojo, el naranja o el café. Es el más común.', aj: { colorBlind: 'deuteranopia' }, nota: 'Filtro de daltonismo: Deuteranopia (para los verdes).' },
        { v: 'tritanopia', colores: ['#2f6fd6', '#f2cf2b'], t: 'Los azules y los amarillos', d: 'Tritanopia: el azul se confunde con el verde, y el amarillo con el rosa.', aj: { colorBlind: 'tritanopia' }, nota: 'Filtro de daltonismo: Tritanopia (para azules y amarillos).' },
        { v: 'achromatopsia', colores: ['#8a8a8a', '#3a3a3a'], t: 'Veo casi todo en grises', d: 'Monocromía: mostramos el sitio en blanco, negro y grises.', aj: { colorBlind: 'achromatopsia' }, nota: 'Filtro de daltonismo: Monocromía (blanco, negro y grises).' },
        { v: 'nose', icono: 'duda', t: 'No estoy seguro', d: 'Ponemos el filtro más común. En Ajustes › Ver puedes probar los demás.', aj: { colorBlind: 'deuteranopia' }, nota: 'Filtro de daltonismo: Deuteranopia, el más común. En Ajustes › Ver puedes probar los demás.' }
      ] },
    { id: 'oido', tipo: 'sino', icono: 'oido', perfil: 'sordera', solo: ve, titulo: 'Sonido y videos',
      texto: '¿Tienes alguna discapacidad auditiva, o prefieres leer en lugar de escuchar?' },
    { id: 'mano', tipo: 'sino', icono: 'mano', perfil: 'motora', solo: ve, titulo: 'Moverte por el sitio',
      texto: '¿Usar el mouse o tocar botones pequeños te cuesta trabajo?' },
    { id: 'manoComo', tipo: 'opciones', icono: 'mano', solo: function (r) { return ve(r) && r.mano === 'si'; },
      titulo: '¿Cómo te mueves por el sitio?', texto: 'Así sabemos qué más te puede ayudar.',
      opciones: [
        { v: 'atinar', icono: 'mano', t: 'Con mouse o con el dedo, pero me cuesta atinar', d: 'Botones y flecha más grandes.' },
        { v: 'teclado', icono: 'teclado', t: 'Solo con el teclado', d: 'Enlaces subrayados y botones enmarcados para encontrarlos rápido.', aj: { enlaces: true }, nota: 'Resaltar enlaces: enlaces subrayados y botones enmarcados.' },
        { v: 'boton', icono: 'interruptor', t: 'Con un solo botón o interruptor', d: 'El foco avanza solo. Pulsa Espacio o toca la pantalla para elegir.', aj: { barrido: true, tiempo: 1 }, nota: 'Usar con un solo botón: el foco avanza solo y eliges con Espacio o un toque.' }
      ] },
    { id: 'lectura', tipo: 'sino', icono: 'libro', perfil: 'dislexia', solo: ve, titulo: 'Lectura',
      texto: '¿Leer textos largos se te dificulta, por ejemplo por dislexia?' },
    { id: 'fondo', tipo: 'opciones', icono: 'hoja', solo: function (r) { return ve(r) && r.lectura === 'si'; }, prev: 'fondo',
      titulo: '¿Con qué fondo lees mejor?', texto: 'Pasa el dedo o el mouse por cada opción para verla.',
      opciones: [
        { v: 'crema', icono: 'hoja', t: 'Crema', d: 'Fondo crema con letra oscura: descansa la vista.', aj: { tema: 'crema' } },
        { v: 'amarillo', icono: 'hoja', t: 'Amarillo suave', d: 'A muchas personas les facilita la lectura.', aj: { tema: 'amarillo' }, nota: 'Fondo para leer: amarillo suave.' },
        { v: 'azul', icono: 'hoja', t: 'Azul claro', d: 'Fondo azul claro con letra oscura.', aj: { tema: 'azul' }, nota: 'Fondo para leer: azul claro.' },
        { v: 'no', icono: 'hoja', t: 'Los colores del sitio', d: 'Sin fondo especial.', aj: { tema: 'no' }, nota: 'Fondo para leer: los colores originales del sitio.' }
      ] },
    { id: 'mareo', tipo: 'sino', icono: 'ondas', perfil: 'movimiento', solo: ve, titulo: 'Movimiento en la pantalla',
      texto: '¿Las animaciones o el movimiento en la pantalla te marean o te incomodan?' },
    { id: 'enfoque', tipo: 'sino', icono: 'foco', perfil: 'concentracion', solo: ve, titulo: 'Concentración',
      texto: '¿Te distraes con facilidad o prefieres una vista tranquila, sin adornos ni sonidos?' },
    { id: 'guia', tipo: 'opciones', icono: 'foco', solo: function (r) { return ve(r) && r.enfoque === 'si'; }, prev: 'guia',
      titulo: '¿Qué guía de lectura prefieres?', texto: 'Te acompaña en el renglón que lees. Pasa el dedo o el mouse por cada opción para verla.',
      opciones: [
        { v: 'mascara', icono: 'foco', t: 'Máscara', d: 'Oscurece toda la página menos el renglón que estás leyendo.', aj: { guia: 'mascara' } },
        { v: 'regla', icono: 'regla', t: 'Regla', d: 'Una regla horizontal sigue al cursor o al dedo para no perder el renglón.', aj: { guia: 'regla' }, nota: 'Guía de lectura: regla.' },
        { v: 'no', icono: 'no', t: 'Sin guía', d: 'Solo la vista tranquila, sin adornos ni sonidos.', aj: { guia: 'no' }, nota: 'Sin guía de lectura.' }
      ] },
    { id: 'edad', tipo: 'edad', icono: 'persona', solo: ve, titulo: '¿Cuántos años tienes?',
      texto: 'Si tienes ' + CONFIG.edadMayores + ' años o más, haremos las letras y los botones más grandes y claros.' },
    { id: 'fin', tipo: 'fin' }
  ];
  var EFECTO_LECTOR_PROPIO = 'Apagamos nuestra voz para no encimarnos con tu lector de pantalla. Todo el museo se recorre con el teclado.';


  /* ---------- Estado ---------- */
  var raiz = null, caja = null, actual = 0, historial = [], resp = {}, abierto = false, inertes = [], volverA = null;
  var vozModo = 'pendiente';      // pendiente · si · no
  var bloqueado = false;          // el navegador pidió un toque antes de hablar
  var edadMovida = false, edadOmitida = false;
  var yaSono = false;             // la voz ya habló al menos una vez en esta ventana

  function yaContestado() {
    try { var d = JSON.parse(localStorage.getItem(CLAVE)); return !!(d && d.v === CONFIG.version); } catch (e) { return false; }
  }
  function marcarContestado() {
    try { localStorage.setItem(CLAVE, JSON.stringify({ v: CONFIG.version, fecha: Date.now() })); } catch (e) { }
  }

  /* ============================================================
     VOZ: lee solo esta ventana, con la mejor voz en español
     ============================================================ */
  var gen = 0, vigia = null, utter = null;
  function prefs() {
    var p = { rate: 1, vol: 1, voz: '' };
    try { var g = JSON.parse(localStorage.getItem('focine-lector')); if (g) { p.rate = +g.rate || 1; p.vol = (g.vol == null || isNaN(+g.vol)) ? 1 : +g.vol; p.voz = g.voz || ''; } } catch (e) { }
    return p;
  }
  function puntuar(v) {
    var n = v.name.toLowerCase(), s = 0;
    if (/natural|neural|online/.test(n)) s += 60;
    if (/premium|enhanced|mejorada/.test(n)) s += 45;
    if (/google/.test(n)) s += 30;
    if (/paulina|sabina|dalia|jorge|monica|mónica|helena|elvira|lupe|mia/.test(n)) s += 10;
    if (/^es-mx/i.test(v.lang)) s += 25; else if (/^es-us/i.test(v.lang)) s += 20; else if (/^es-419/i.test(v.lang)) s += 18; else if (/^es-es/i.test(v.lang)) s += 8;
    return s;
  }
  function mejorVoz(nombre) {
    if (!synth) return null;
    var es = (synth.getVoices() || []).filter(function (v) { return /^es(\b|[-_])/i.test(v.lang); });
    for (var i = 0; nombre && i < es.length; i++) if (es[i].name === nombre) return es[i];
    es.sort(function (a, b) { return puntuar(b) - puntuar(a); });
    return es[0] || null;
  }
  function hablando(si) { if (raiz) raiz.classList.toggle('is-hablando', !!si); }
  function callar() {
    gen++; clearTimeout(vigia); hablando(false);
    try { if (synth) synth.cancel(); } catch (e) { }
  }
  function vozActiva() { return !!synth && vozModo !== 'no'; }
  /* lee un texto frase por frase (Chrome corta los textos largos) */
  /* texto puede ser un texto, o una lista de partes { t: 'texto', rate: 0.8 } (cada parte con su velocidad) */
  function decir(texto, alTerminar, rate) {
    callar();
    if (!vozActiva() || !texto || (texto.length === 0)) { if (alTerminar) alTerminar(false); return; }
    var mi = gen, p = prefs(), v = mejorVoz(p.voz), arranco = false;
    var partes = typeof texto === 'string' ? [{ t: texto, rate: rate }] : texto, frases = [];
    partes.forEach(function (pa) {
      String(pa.t).replace(/\s+/g, ' ').replace(/([.!?:])\s+/g, '$1|').split('|').forEach(function (f) { if (f.trim()) frases.push({ t: f, rate: pa.rate || p.rate }); });
    });
    var i = 0;
    hablando(true);
    (function siguiente() {
      if (mi !== gen) return;
      if (i >= frases.length) { hablando(false); if (alTerminar) alTerminar(true); return; }
      var fr = frases[i++], f = fr.t, u = new SpeechSynthesisUtterance(f);
      if (v) { u.voice = v; u.lang = v.lang; } else u.lang = 'es-MX';
      u.rate = fr.rate; u.volume = p.vol;
      var listo = false;
      function sigue() { if (listo || mi !== gen) return; listo = true; clearTimeout(vigia); setTimeout(siguiente, 140); }
      u.onstart = function () { arranco = true; yaSono = true; bloqueado = false; pintarAvisoVoz(); };
      u.onend = sigue;
      u.onerror = function (e) {
        if (mi !== gen) return;
        if (e && (e.error === 'not-allowed' || e.error === 'audio-busy') && !arranco) { listo = true; bloqueado = true; hablando(false); pintarAvisoVoz(); return; }
        sigue();
      };
      utter = u;                                     // referencia viva: algunos navegadores la descartan si no
      try { synth.speak(u); } catch (er) { bloqueado = true; hablando(false); pintarAvisoVoz(); return; }
      /* vigía: si el navegador no avisa que terminó, sigue con la siguiente frase */
      clearTimeout(vigia);
      vigia = setTimeout(function () {
        if (mi !== gen) return;
        if (!arranco && i === 1) { listo = true; bloqueado = true; hablando(false); try { synth.cancel(); } catch (e) { } pintarAvisoVoz(); return; }
        sigue();
      }, Math.max(2500, f.length * 95 / (fr.rate || 1) + 1800));
    })();
  }

  /* Lo que se dice en cada paso: la pregunta, las respuestas y qué tecla usar */
  var MUESTRA_VOZ = 'Así hablo a esta velocidad.';
  function guionPaso() {
    var p = PASOS[actual], partes = [], extra = [];
    if (p.tipo === 'fin') return guionFin();
    var pos = posicion();
    if (actual > 0) partes.push('Pregunta ' + pos.n + ' de ' + pos.total + '.');
    partes.push(p.voz || (p.titulo + '. ' + p.texto));
    if (p.tipo === 'sino') partes.push('Pulsa la tecla S para decir sí, o la tecla N para decir no.');
    if (p.tipo === 'opciones') {
      if (p.probarVoz) {                         // cada velocidad se dice a esa velocidad
        p.opciones.forEach(function (o, k) { extra.push({ t: 'Opción ' + (k + 1) + ': ' + o.t + '. ' + MUESTRA_VOZ, rate: o.vel }); });
        extra.push({ t: 'Pulsa el número de la velocidad que prefieras.' });
      } else {
        p.opciones.forEach(function (o, k) { partes.push('Opción ' + (k + 1) + ': ' + o.t + '.' + (p.leerDetalle && o.d ? ' ' + o.d : '')); });
        partes.push('Pulsa el número de la opción que prefieras.');
      }
    }
    if (p.tipo === 'edad') partes.push('Usa las flechas para elegir tu edad y pulsa Enter para continuar. Si prefieres no decirla, pulsa la tecla P.');
    if (actual === 0 || p.tipo === 'edad') partes.push('Para escuchar de nuevo, pulsa la tecla R.');
    return [{ t: partes.join(' ') }].concat(extra);
  }
  function decirPaso() { decir(guionPaso(), PASOS[actual].tipo === 'fin' ? alTerminarFin : null); }

  /* ============================================================
     PASOS: cuál sigue, cuál va antes y en qué número vamos
     ============================================================ */
  function aplica(i) { var p = PASOS[i]; return !!p && (!p.solo || p.solo(resp)); }
  function siguienteDe(i) { for (var k = i + 1; k < PASOS.length; k++) if (aplica(k)) return k; return PASOS.length - 1; }
  function posicion() {
    var visibles = [], n = 0;
    PASOS.forEach(function (p, k) { if (p.tipo !== 'fin' && aplica(k)) visibles.push(k); });
    n = visibles.indexOf(actual) + 1;
    return { n: n || visibles.length, total: visibles.length };
  }
  function ir(i, atras) {
    if (!atras) historial.push(actual);
    actual = i;
    pintar(!!atras);
    if (vozActiva() && !bloqueado) decirPaso();
    else if (PASOS[actual].tipo === 'fin') alTerminarFin(false);
  }
  function avanzar() { ir(siguienteDe(actual)); }
  function regresar() { if (historial.length) { callar(); ir(historial.pop(), true); } }

  function responder(valor) {
    var p = PASOS[actual];
    resp[p.id] = valor;
    /* no ve → la voz sigue · ve con dificultad → sigue para preguntarle si quiere voz · ve bien → se apaga */
    if (p.id === 'vista') {
      if (valor === 'nove' || valor === 'poco') { vozModo = 'si'; bloqueado = false; }
      else { vozModo = 'no'; callar(); }
    }
    if (p.id === 'lector') {
      if (valor === 'propio') { vozModo = 'no'; callar(); } else { vozModo = 'si'; bloqueado = false; }
    }
    if (p.id === 'vozExtra') {
      if (valor === 'no') { vozModo = 'no'; callar(); } else { vozModo = 'si'; bloqueado = false; }
    }
    if (p.id === 'color' && valor === 'no') delete resp.colorTipo;
    pintarAvisoVoz();
    marcarElegida(valor);
    vistaPrevia(valor);
    setTimeout(avanzar, PASOS[actual].prev && p.tipo === 'opciones' ? 600 : 220);   // con vista previa, un poco más para ver lo elegido
  }
  function saltar() {
    var p = PASOS[actual];
    if (p.id === 'vista' && vozModo === 'pendiente') { vozModo = 'no'; callar(); }
    delete resp[p.id];
    avanzar();
  }

  /* ============================================================
     LO QUE SE APLICA: perfiles de "Para ti" + ajustes finos del menú
     ============================================================ */
  /* solo cuentan las respuestas del camino que la persona tomó (si regresó y cambió, lo del otro camino no se aplica) */
  function r(id) { for (var k = 0; k < PASOS.length; k++) if (PASOS[k].id === id) return aplica(k) ? resp[id] : undefined; }
  function opcionDe(p, v) { for (var i = 0; p.opciones && i < p.opciones.length; i++) if (p.opciones[i].v === v) return p.opciones[i]; return null; }
  function perfilesElegidos() {
    var l = [];
    if (noVe(resp)) {                                             // no ve: solo la voz (salvo que use su propio lector)
      if (r('lector') !== 'propio') l.push('ceguera');
      return l;
    }
    if (poco(resp)) l.push('vision');
    if (r('color') === 'si') l.push('daltonismo');
    PASOS.forEach(function (p, k) { if (p.perfil && aplica(k) && resp[p.id] === 'si') l.push(p.perfil); });
    if (typeof r('edad') === 'number' && resp.edad >= CONFIG.edadMayores) l.push('mayores');
    if (poco(resp) && r('vozExtra') === 'si') l.push('ceguera');  // al final: la voz empieza cuando todo ya está listo
    return l;
  }
  /* los ajustes finos (aj), la velocidad de la voz y lo que se cuenta en el resumen */
  function ajustesElegidos() {
    var aj = {}, notas = [], vel = null;
    PASOS.forEach(function (p, k) {
      if (p.tipo !== 'opciones' || !aplica(k)) return;
      var o = opcionDe(p, resp[p.id]); if (!o) return;
      if (o.aj) for (var c in o.aj) aj[c] = o.aj[c];
      if (o.vel) vel = o.vel;
      if (o.nota) notas.push(o.nota);
    });
    if (r('color') === 'si' && !aj.colorBlind) { aj.colorBlind = 'deuteranopia'; notas.push(opcionDe(PASOS.filter(function (p) { return p.id === 'colorTipo'; })[0], 'nose').nota); }
    if (aj.tema && aj.tema !== 'no' && aj.contrasteOscuro) aj.contrasteOscuro = false;   // el fondo para leer y el modo oscuro no van juntos (igual que en el menú)
    return { perfiles: perfilesElegidos(), aj: aj, vel: vel, notas: notas };
  }
  /* el resumen final: { n: nombre del perfil como en el menú, d: qué hace } */
  function resumen() {
    var sel = ajustesElegidos();
    var t = sel.perfiles.filter(function (k) { return k !== 'daltonismo'; }).map(function (k) { return { n: PERFIL[k][0], d: PERFIL[k][1] }; });
    if (noVe(resp) && r('lector') === 'propio') t.unshift({ n: 'Tu lector de pantalla', d: EFECTO_LECTOR_PROPIO });
    if (sel.perfiles.indexOf('daltonismo') >= 0) t.push({ n: PERFIL.daltonismo[0], d: '' });
    sel.notas.forEach(function (n) {
      var u = t[t.length - 1];
      if (u && u.n === PERFIL.daltonismo[0] && !u.d && /daltonismo/i.test(n)) u.d = n.replace(/^Filtro de daltonismo: /, 'Filtro ');
      else t.push({ n: '', d: n });
    });
    if (t.length && t[t.length - 1].n === PERFIL.daltonismo[0] && !t[t.length - 1].d) t[t.length - 1].d = PERFIL.daltonismo[1];
    return t;
  }
  function ponerVelocidad(rate) {
    var g = {}; try { g = JSON.parse(localStorage.getItem('focine-lector')) || {}; } catch (e) { g = {}; }
    g.rate = rate;
    try { localStorage.setItem('focine-lector', JSON.stringify(g)); } catch (e) { }
    try { document.dispatchEvent(new CustomEvent('focine-lector-prefs', { detail: { rate: rate, vol: g.vol == null ? 1 : +g.vol } })); } catch (e) { }
  }
  function aplicarTodo(sel, intentos) {
    var A = window.FocineA11y;
    if (!A || typeof A.perfil !== 'function') {          // el menú se carga un poco después: se espera hasta 10 s
      if ((intentos || 0) < 40) setTimeout(function () { aplicarTodo(sel, (intentos || 0) + 1); }, 250);
      else if (window.console) console.warn('[Cuestionario] No se encontró FocineA11y.perfil: revisa que accesibilidad.js esté actualizado.');
      return;
    }
    /* 1. los perfiles de "Para ti" (la voz al último)  2. los ajustes finos encima  3. la voz */
    sel.perfiles.forEach(function (k) { if (k !== 'ceguera') try { A.perfil(k, true); } catch (e) { } });
    if (typeof A.poner === 'function') for (var c in sel.aj) try { A.poner(c, sel.aj[c]); } catch (e) { }
    if (sel.vel) ponerVelocidad(sel.vel);
    if (sel.perfiles.indexOf('ceguera') >= 0) try { A.perfil('ceguera', true); } catch (e) { }
  }

  /* ============================================================
     DIBUJAR
     ============================================================ */
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function crear() {
    if (raiz) return;
    raiz = document.createElement('div');
    raiz.className = 'fb'; raiz.hidden = true;
    raiz.setAttribute('role', 'dialog'); raiz.setAttribute('aria-modal', 'true');
    raiz.setAttribute('aria-labelledby', 'fbTitulo'); raiz.setAttribute('aria-describedby', 'fbTexto');
    raiz.setAttribute('data-lector', 'omitir');           // el lector de la página no lee esta ventana: ya tiene su propia voz
    raiz.innerHTML =
      '<div class="fb__velo" aria-hidden="true"></div>' +
      '<div class="fb__caja">' +
        '<div class="fb__cinta" aria-hidden="true"></div>' +
        '<div class="fb__cab">' +
          '<span class="fb__sello" aria-hidden="true">F</span>' +
          '<div class="fb__titulos"><p class="fb__eti">Bienvenida · Museo Digital</p><p class="fb__paso" id="fbPaso"></p></div>' +
          '<button type="button" class="fb__cerrar" data-fb="cerrar" aria-label="Cerrar las preguntas y entrar al museo">' + ICONOS.cerrar + '</button>' +
        '</div>' +
        '<div class="fb__avance" aria-hidden="true"><i></i></div>' +
        '<div class="fb__cuerpo"></div>' +
        '<div class="fb__pie"></div>' +
      '</div>';
    document.body.appendChild(raiz);
    caja = raiz.querySelector('.fb__caja');
    raiz.addEventListener('click', alClic);
    raiz.addEventListener('input', alMoverEdad);
    raiz.addEventListener('focusin', alEnfocar);
    raiz.addEventListener('pointerover', function (e) { var b = e.target.closest && e.target.closest('.fb-op'); if (b) vistaPrevia(b.getAttribute('data-valor')); });
    raiz.addEventListener('pointerout', function (e) { var b = e.target.closest && e.target.closest('.fb-op'); if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) vistaPrevia(); });
    raiz.addEventListener('focusout', function (e) { if (e.target.closest && e.target.closest('.fb-op')) vistaPrevia(); });
  }

  function botonOpcion(valor, icono, titulo, detalle, tecla, colores) {
    var ico = colores
      ? '<span class="fb-op__ico fb-op__par" aria-hidden="true">' + colores.map(function (c) { return '<i style="background:' + esc(c) + '"></i>'; }).join('') + '</span>'
      : '<span class="fb-op__ico" aria-hidden="true">' + ICONOS[icono] + '</span>';
    return '<button type="button" class="fb-op" data-fb="op" data-valor="' + esc(valor) + '" aria-pressed="' + (resp[PASOS[actual].id] === valor ? 'true' : 'false') + '">' +
      ico +
      '<span class="fb-op__txt"><span class="fb-op__t">' + esc(titulo) + '</span>' + (detalle ? '<span class="fb-op__d">' + esc(detalle) + '</span>' : '') + '</span>' +
      (tecla ? '<kbd aria-hidden="true">' + tecla + '</kbd>' : '') + '</button>';
  }

  function pintar(atras) {
    var p = PASOS[actual], cuerpo = raiz.querySelector('.fb__cuerpo'), pie = raiz.querySelector('.fb__pie');
    var pos = posicion(), esFin = p.tipo === 'fin';
    raiz.querySelector('#fbPaso').textContent = esFin ? 'Todo listo' : 'Pregunta ' + pos.n + ' de ' + pos.total + ' · todas son opcionales';
    raiz.querySelector('.fb__avance i').style.setProperty('--p', esFin ? 1 : (pos.n - 1) / pos.total);
    var h = '<div class="fb__paso-caja' + (atras ? ' es-atras' : '') + '">';

    if (esFin) {
      var lista = resumen();
      h += '<div class="fb-fin__sello" aria-hidden="true">' + ICONOS.si + '</div>' +
        '<h2 class="fb__h" id="fbTitulo" tabindex="-1">' + (lista.length ? 'Listo, ajustamos el museo para ti' : 'Todo listo') + '</h2>' +
        '<p class="fb__texto" id="fbTexto">' + (lista.length ? 'Esto es lo que cambiamos:' : 'No hace falta ajustar nada. ¡Que disfrutes tu visita!') + '</p>';
      if (lista.length) h += '<ul class="fb-fin__lista">' + lista.map(function (t) { return '<li>' + ICONOS.si + '<span>' + (t.n ? '<b>' + esc(t.n) + '</b>' : '') + esc(t.d) + '</span></li>'; }).join('') + '</ul>';
      h += '<p class="fb__nota">' + ICONOS.candado + '<span>Todo esto queda en el menú <strong>Ajustes</strong> (abajo a la izquierda, o <kbd>Alt</kbd> + <kbd>A</kbd>), en la pestaña <strong>Para ti</strong>. Ahí puedes cambiarlo cuando quieras. Tus respuestas no se guardan.</span></p>';
      if (vozActiva() && CONFIG.cerrarSoloConVoz && !bloqueado) h += '<p class="fb__nota">' + ICONOS.escuchar + '<span>Esta ventana se cerrará sola al terminar de leer.</span></p>';
    } else {
      h += '<div class="fb__icono" aria-hidden="true">' + ICONOS[p.icono] + '</div>' +
        '<h2 class="fb__h" id="fbTitulo" tabindex="-1">' + esc(p.titulo) + '</h2>' +
        '<p class="fb__texto" id="fbTexto">' + esc(p.texto) + '</p>';
      if (p.prev) h += muestra(p);
      if (actual === 0) h += '<div class="fb__escuchar" id="fbEscuchar">' + ICONOS.escuchar + '<span></span></div>';

      if (p.tipo === 'sino') {
        h += '<div class="fb__ops fb__ops--sino" role="group" aria-labelledby="fbTitulo">' +
          botonOpcion('si', 'si', 'Sí', '', 'S') + botonOpcion('no', 'no', 'No', '', 'N') + '</div>';
      } else if (p.tipo === 'opciones') {
        h += '<div class="fb__ops" role="group" aria-labelledby="fbTitulo">' +
          p.opciones.map(function (o, k) { return botonOpcion(o.v, o.icono, o.t, o.d, String(k + 1), o.colores); }).join('') + '</div>';
      } else if (p.tipo === 'edad') {
        var val = typeof resp.edad === 'number' ? resp.edad : 35;
        edadMovida = typeof resp.edad === 'number';
        h += '<div class="fb-edad' + (edadMovida ? '' : ' sin-elegir') + '">' +
          '<p class="fb-edad__valor' + (edadMovida ? '' : ' sin-elegir') + '" aria-hidden="true"><b>' + (edadMovida ? val : 'Desliza la barra') + '</b><span>' + (edadMovida ? 'años' : '') + '</span></p>' +
          '<span class="fb-edad__etiqueta" aria-hidden="true"></span>' +
          '<div class="fb-edad__barra"><label class="fb-visualmente-oculto" for="fbEdad" style="position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)">Tu edad en años</label>' +
          '<input type="range" id="fbEdad" min="' + CONFIG.edadMin + '" max="' + CONFIG.edadMax + '" step="1" value="' + val + '" aria-describedby="fbTexto"></div>' +
          '<ol class="fb-edad__etapas" aria-hidden="true"><li data-de="5" data-a="12">Niñez</li><li data-de="13" data-a="29">Juventud</li><li data-de="30" data-a="' + (CONFIG.edadMayores - 1) + '">Adultez</li><li data-de="' + CONFIG.edadMayores + '" data-a="200">' + CONFIG.edadMayores + ' o más</li></ol>' +
          '<p class="fb__nota">' + ICONOS.candado + '<span>Tu edad no se guarda ni se envía a ningún lado. Solo recordamos en este dispositivo tu grupo (niñez, adolescencia, adultez o 60 y más) para que Mar, la guía, te hable mejor.</span></p>' +
          '</div>';
      }
    }
    h += '</div>';
    cuerpo.innerHTML = h;
    cuerpo.scrollTop = 0;

    /* pie: atrás · saltar / continuar · voz */
    var pieH = '';
    if (historial.length && !esFin) pieH += '<button type="button" class="fb-btn fb-btn--sutil" data-fb="atras">' + ICONOS.atras + 'Atrás</button>';
    if (synth) pieH += '<button type="button" class="fb__voz" data-fb="voz" aria-pressed="false"><span class="fb__ondas" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="fb__voz-t"></span></button>';
    pieH += '<div class="fb__pie-der">';
    if (esFin) pieH += '<button type="button" class="fb-btn fb-btn--prim" data-fb="cerrar">Entrar al museo</button>';
    else if (p.tipo === 'edad') pieH += '<button type="button" class="fb-btn" data-fb="sin-edad">Prefiero no decirlo</button><button type="button" class="fb-btn fb-btn--prim" data-fb="edad-listo">Continuar</button>';
    else if (actual === 0) pieH += '<button type="button" class="fb-btn fb-btn--sutil" data-fb="ahora-no">Ahora no, gracias</button>';
    else pieH += '<button type="button" class="fb-btn fb-btn--sutil" data-fb="saltar">Saltar esta pregunta</button>';
    pieH += '</div>';
    pie.innerHTML = pieH;

    if (p.tipo === 'edad') pintarEdad(+raiz.querySelector('#fbEdad').value);
    pintarAvisoVoz();
    /* el foco va al título: los lectores de pantalla leen la pregunta nueva */
    var t = raiz.querySelector('#fbTitulo'); if (t) { try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); } }
  }

  /* ---------- Fila de colores (daltonismo) ---------- */
  var MATRICES = {        // las mismas que usa el menú de accesibilidad, para que la vista previa sea fiel
    protanopia: '0.567 0.433 0 0 0  0.558 0.442 0 0 0  0 0.242 0.758 0 0  0 0 0 1 0',
    deuteranopia: '0.625 0.375 0 0 0  0.7 0.3 0 0 0  0 0.3 0.7 0 0  0 0 0 1 0',
    tritanopia: '0.95 0.05 0 0 0  0 0.433 0.567 0 0  0 0.475 0.525 0 0  0 0 0 1 0',
    achromatopsia: '0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0.299 0.587 0.114 0 0  0 0 0 1 0'
  };
  function filtrosMuestra() {
    if (document.getElementById('fb-cb-protanopia')) return;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>';
    for (var id in MATRICES) svg += '<filter id="fb-cb-' + id + '" color-interpolation-filters="linearRGB"><feColorMatrix type="matrix" values="' + MATRICES[id] + '"/></filter>';
    var c = document.createElement('div'); c.innerHTML = svg + '</defs></svg>';
    document.body.appendChild(c.firstChild);
  }
  /* Vista previa encima de las respuestas: colores, tamaño de letra, fondo o guía de lectura */
  var TEXTO_MUESTRA = 'Museo Digital de la Memoria Audiovisual: ochenta y cinco años de cine en el Valle de Teotihuacán.';
  function muestra(p) {
    var h = '<figure class="fb-muestra fb-muestra--' + p.prev + '" aria-hidden="true">';
    if (p.prev === 'color') {
      h += '<div class="fb-muestra__fila" id="fbMuestra">' +
        COLORES_MUESTRA.map(function (c) { return '<span class="fb-muestra__c"><i style="background:' + c[1] + '"></i><b>' + c[0] + '</b></span>'; }).join('') + '</div>';
    } else if (p.prev === 'guia') {
      h += '<div class="fb-muestra__hoja" id="fbMuestra"><p>Las películas llegaron al valle en una camioneta.</p><p class="es-renglon">' + TEXTO_MUESTRA + '</p><p>Cada función se anunciaba con un altavoz.</p><span class="fb-muestra__regla"></span></div>';
    } else {
      h += '<div class="fb-muestra__hoja" id="fbMuestra"><p>' + TEXTO_MUESTRA + '</p></div>';
    }
    return h + '<figcaption class="fb-muestra__pie" id="fbMuestraPie">' + (p.tipo === 'sino' ? 'Si algunos de estos colores se te ven casi iguales, responde <strong>Sí</strong>.' : 'Así se ve ahora.') + '</figcaption></figure>';
  }
  function vistaPrevia(valor) {
    var p = PASOS[actual], caja = raiz && raiz.querySelector('#fbMuestra'), pie = raiz && raiz.querySelector('#fbMuestraPie');
    if (!p || !p.prev || p.tipo !== 'opciones' || !caja) return;
    if (valor === undefined) valor = resp[p.id];                       // al salir: vuelve a la que eligió (o a ninguna)
    var o = opcionDe(p, valor), aj = (o && o.aj) || {};
    if (p.prev === 'color') {
      var tipo = aj.colorBlind;
      if (tipo && MATRICES[tipo]) { filtrosMuestra(); caja.style.filter = 'url(#fb-cb-' + tipo + ')'; } else caja.style.filter = '';
    } else if (p.prev === 'texto') {
      caja.setAttribute('data-texto', aj.texto || 0);
    } else if (p.prev === 'fondo') {
      caja.setAttribute('data-fondo', aj.contrasteOscuro ? 'oscuro' : (aj.tema && aj.tema !== 'no') ? aj.tema : aj.contrasteAlto ? 'alto' : 'no');
    } else if (p.prev === 'guia') {
      caja.setAttribute('data-guia', aj.guia || 'no');
    }
    if (pie) pie.textContent = o ? 'Así se ve con «' + o.t + '».' : 'Así se ve ahora.';
  }

  function pintarAvisoVoz() {
    if (!raiz) return;
    var b = raiz.querySelector('[data-fb="voz"]');
    if (b) {
      var on = vozModo === 'si' ? !bloqueado || yaSono : (vozModo === 'pendiente' && yaSono && !bloqueado);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      b.querySelector('.fb__voz-t').textContent = on ? 'Voz encendida · R repite' : 'Escuchar en voz alta';
      b.setAttribute('aria-label', on ? 'Apagar la voz (tecla V)' : 'Escuchar estas preguntas en voz alta (tecla V)');
    }
    var aviso = raiz.querySelector('#fbEscuchar');
    if (aviso) {
      var txt = aviso.querySelector('span');
      if (vozModo === 'no' || !synth) aviso.hidden = true;
      else {
        aviso.hidden = false;
        txt.innerHTML = bloqueado || vozModo === 'pendiente'
          ? '<span class="fb__solo-teclado">Pulsa cualquier tecla o toca aquí para escuchar estas preguntas en voz alta.</span><span class="fb__solo-tactil">Toca aquí para escuchar estas preguntas en voz alta.</span>'
          : 'Estás escuchando estas preguntas. Pulsa <kbd>R</kbd> para repetir.';
        if (!(bloqueado || vozModo === 'pendiente')) aviso.hidden = false;
      }
    }
  }

  /* ---------- Barra de edad ---------- */
  function etapa(n) { return n >= CONFIG.edadMayores ? 'mayor' : n >= 30 ? 'adultez' : n >= 13 ? 'juventud' : 'ninez'; }
  function pintarEdad(n) {
    var inp = raiz.querySelector('#fbEdad'); if (!inp) return;
    var pct = (n - CONFIG.edadMin) / (CONFIG.edadMax - CONFIG.edadMin);
    inp.style.setProperty('--p', edadMovida ? pct : 0);
    inp.setAttribute('aria-valuetext', n + ' años');
    var caja = raiz.querySelector('.fb-edad'), valor = raiz.querySelector('.fb-edad__valor'), et = raiz.querySelector('.fb-edad__etiqueta');
    caja.classList.toggle('sin-elegir', !edadMovida); valor.classList.toggle('sin-elegir', !edadMovida);
    if (edadMovida) { valor.querySelector('b').textContent = n; valor.querySelector('span').textContent = n === 1 ? 'año' : 'años'; }
    et.textContent = !edadMovida ? '' : n >= CONFIG.edadMayores ? 'Haremos todo más claro y sencillo para ti' : '';
    Array.prototype.forEach.call(raiz.querySelectorAll('.fb-edad__etapas li'), function (li) {
      li.classList.toggle('es-actual', edadMovida && n >= +li.getAttribute('data-de') && n <= +li.getAttribute('data-a'));
    });
  }
  var tEdad = null;
  function alMoverEdad(e) {
    if (!e.target || e.target.id !== 'fbEdad') return;
    edadMovida = true;
    var n = +e.target.value;
    pintarEdad(n);
    if (vozModo === 'si') { clearTimeout(tEdad); tEdad = setTimeout(function () { decir(n + ' años' + (n >= CONFIG.edadMayores ? '. Haremos todo más claro y sencillo para ti.' : '')); }, 350); }
  }
  function edadLista() {
    var inp = raiz.querySelector('#fbEdad');
    if (inp && edadMovida) resp.edad = +inp.value; else delete resp.edad;
    avanzar();
  }

  function marcarElegida(valor) {
    Array.prototype.forEach.call(raiz.querySelectorAll('.fb-op'), function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-valor') === valor ? 'true' : 'false'); });
  }

  /* ============================================================
     ABRIR Y CERRAR
     ============================================================ */
  function abrir() {
    if (abierto) return;
    crear();
    abierto = true; actual = 0; historial = []; resp = {}; vozModo = 'pendiente'; bloqueado = false; yaSono = false;
    try { localStorage.setItem('focine-a11y-bienvenida', '1'); } catch (e) { }     // el globito "Este museo se ajusta a ti" ya no hace falta
    volverA = document.activeElement;
    inertes = [];
    Array.prototype.forEach.call(document.body.children, function (el) {
      if (el !== raiz && !el.hasAttribute('inert') && !/^(SCRIPT|STYLE|LINK)$/.test(el.tagName)) { el.setAttribute('inert', ''); inertes.push(el); }
    });
    html.classList.add('fb-abierto');
    if (window.FocineA11y && window.FocineA11y.cerrar) try { window.FocineA11y.cerrar(true); } catch (e) { }
    raiz.hidden = false;
    pintar(false);
    requestAnimationFrame(function () { raiz.classList.add('is-visible'); });
    document.addEventListener('keydown', alTeclear, true);
    document.addEventListener('pointerdown', alTocar, true);
    /* se intenta hablar de inmediato; si el navegador pide un toque, se avisa en la ventana */
    if (synth) setTimeout(function () { if (abierto && actual === 0 && vozModo === 'pendiente') decirPaso(); }, 450);
  }
  function cerrar() {
    if (!abierto) return;
    abierto = false;
    callar();
    var sel = ajustesElegidos();
    marcarContestado();
    /* solo el GRUPO de edad (nunca los años) para que Mar hable distinto a niñas y niños, adolescentes,
       personas adultas y adultas mayores: nino · adolescente · adulto · mayor */
    try {
      if (typeof r('edad') === 'number') { var n = resp.edad; localStorage.setItem('focine-etapa', n < 13 ? 'nino' : n < 18 ? 'adolescente' : n < CONFIG.edadMayores ? 'adulto' : 'mayor'); }
      else if (edadOmitida) localStorage.removeItem('focine-etapa');
      document.dispatchEvent(new CustomEvent('focine-etapa'));
    } catch (e) { }
    document.removeEventListener('keydown', alTeclear, true);
    document.removeEventListener('pointerdown', alTocar, true);
    inertes.forEach(function (el) { el.removeAttribute('inert'); }); inertes = [];
    html.classList.remove('fb-abierto');
    raiz.classList.remove('is-visible');
    setTimeout(function () { if (!abierto) raiz.hidden = true; }, 380);
    var destino = (volverA && volverA !== document.body && document.body.contains(volverA)) ? volverA : document.querySelector('.skip-link, main, #inicio');
    if (destino) { if (!destino.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT)$/.test(destino.tagName)) destino.setAttribute('tabindex', '-1'); try { destino.focus({ preventScroll: true }); } catch (e) { } }
    aplicarTodo(sel);
  }
  function alTerminarFin(conVoz) {
    if (conVoz && CONFIG.cerrarSoloConVoz && abierto && PASOS[actual].tipo === 'fin') setTimeout(function () { if (abierto && PASOS[actual].tipo === 'fin') cerrar(); }, 900);
  }
  function guionFin() {
    var lista = perfilesElegidos(), txt = resumen();
    var t = txt.length ? 'Listo. Ajustamos el museo para ti. ' + txt.map(function (x) { return (x.n ? x.n + ': ' : '') + x.d; }).join(' ') : 'Todo listo. No hace falta ajustar nada.';
    t += ' Todo esto queda en el botón Ajustes, abajo a la izquierda, o con Alt más A, en la pestaña Para ti. Ahí puedes cambiarlo cuando quieras.';
    if (lista.indexOf('ceguera') >= 0) t += ' En un momento, la voz empezará a leer la página.';
    t += ' ¡Que disfrutes tu visita!';
    return t;
  }


  /* ============================================================
     TECLADO, TOQUES Y CLICS
     ============================================================ */
  function despertarVoz() {                      // el primer toque o tecla: ahora sí puede hablar
    if (!synth || vozModo === 'no') return false;
    if (!bloqueado && (yaSono || raiz.classList.contains('is-hablando'))) return false;   // ya se escuchó: no se repite sola
    bloqueado = false; decirPaso(); return true;
  }
  function alTocar(e) {
    if (!abierto || !e.isTrusted) return;
    var t = e.target;
    if (t && t.closest && t.closest('.fb button, .fb input')) return;     // los botones hacen lo suyo
    if (vozModo === 'pendiente' || (vozModo === 'si' && bloqueado)) despertarVoz();
  }
  function alClic(e) {
    var b = e.target.closest && e.target.closest('[data-fb]');
    if (!b) { if (e.target.closest && e.target.closest('#fbEscuchar')) { vozModo = vozModo === 'no' ? 'si' : vozModo; despertarVoz(); } return; }
    var que = b.getAttribute('data-fb');
    if (que === 'op') responder(b.getAttribute('data-valor'));
    else if (que === 'cerrar' || que === 'ahora-no') cerrar();
    else if (que === 'saltar') saltar();
    else if (que === 'atras') regresar();
    else if (que === 'edad-listo') edadLista();
    else if (que === 'sin-edad') { edadMovida = false; edadOmitida = true; delete resp.edad; avanzar(); }
    else if (que === 'voz') alternarVoz();
  }
  function alternarVoz() {
    var on = vozModo === 'si' || (vozModo === 'pendiente' && yaSono && !bloqueado);
    if (on || (vozModo === 'pendiente' && raiz.classList.contains('is-hablando'))) { vozModo = 'no'; callar(); }
    else { vozModo = 'si'; bloqueado = false; decirPaso(); }
    pintarAvisoVoz();
  }
  function alEnfocar(e) {                        // con la voz encendida, al llegar con Tab a una respuesta se dice cuál es
    var op = e.target.closest && e.target.closest('.fb-op');
    if (op) vistaPrevia(op.getAttribute('data-valor'));
    var p = PASOS[actual];
    if (op && p.probarVoz && vozActiva()) {        // la velocidad se escucha al llegar a ella
      var o = opcionDe(p, op.getAttribute('data-valor'));
      if (o) { bloqueado = false; decir(o.t + '. ' + MUESTRA_VOZ, null, o.vel); }
      return;
    }
    if (vozModo !== 'si' || bloqueado) return;
    var b = e.target.closest && e.target.closest('.fb-op');
    if (b && e.target.matches && e.target.matches(':focus-visible')) decir(b.querySelector('.fb-op__t').textContent + (b.querySelector('.fb-op__d') ? '. ' + b.querySelector('.fb-op__d').textContent : ''));
  }
  function enfocables() {
    return Array.prototype.filter.call(raiz.querySelectorAll('button, input, [tabindex]:not([tabindex="-1"])'), function (el) { return !el.disabled && el.offsetParent !== null; });
  }
  function alTeclear(e) {
    if (!abierto) return;
    var k = e.key, p = PASOS[actual], enRango = e.target && e.target.id === 'fbEdad';
    if (e.altKey && (k === 'a' || k === 'A')) { e.preventDefault(); e.stopPropagation(); return; }   // el menú de Ajustes espera a que termine
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    var manejada = true;
    if (k === 'Escape') cerrar();
    else if (k === 'Tab') {
      var f = enfocables(); if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
      if (vozModo === 'pendiente' || (vozModo === 'si' && bloqueado)) despertarVoz();
      return;
    }
    else if (/^Arrow(Up|Down|Left|Right)$/.test(k) && e.target && e.target.closest && e.target.closest('.fb-op')) {
      var ops = Array.prototype.slice.call(raiz.querySelectorAll('.fb-op')), j = ops.indexOf(e.target.closest('.fb-op'));
      j = (j + (/Up|Left/.test(k) ? -1 : 1) + ops.length) % ops.length; ops[j].focus();
    }
    else if (/^[rR]$/.test(k)) { if (vozModo === 'no') vozModo = 'si'; bloqueado = false; decirPaso(); pintarAvisoVoz(); }
    else if (/^[vV]$/.test(k)) alternarVoz();
    else if (p.tipo === 'sino' && /^[sS]$/.test(k)) responder('si');
    else if (p.tipo === 'sino' && /^[nN]$/.test(k)) responder('no');
    else if (p.tipo === 'opciones' && /^[1-9]$/.test(k) && p.opciones[+k - 1]) responder(p.opciones[+k - 1].v);
    else if (p.tipo === 'edad' && /^[pP]$/.test(k)) { edadMovida = false; delete resp.edad; avanzar(); }
    else if (p.tipo === 'edad' && enRango && k === 'Enter') { e.preventDefault(); edadLista(); }
    else if (p.tipo === 'fin' && k === 'Enter' && !(e.target && e.target.closest && e.target.closest('button'))) cerrar();
    else manejada = false;
    if (manejada) { e.stopPropagation(); if (k !== 'Enter' && k !== ' ') e.preventDefault(); return; }
    /* cualquier otra tecla, la primera vez: empieza a hablar */
    if ((vozModo === 'pendiente' || (vozModo === 'si' && bloqueado)) && !enRango && k !== 'Enter' && k !== ' ' && k !== 'Shift') despertarVoz();
    e.stopPropagation();                          // que las teclas no lleguen a la página de atrás
  }

  /* ============================================================
     ARRANQUE
     ============================================================ */
  window.FocineBienvenida = { abrir: abrir, cerrar: cerrar, reiniciar: function () { try { localStorage.removeItem(CLAVE); } catch (e) { } } };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-cuestionario-abrir]');
    if (b) { e.preventDefault(); abrir(); }
  });
  var forzar = /[?&]cuestionario=1(&|#|$)/.test(location.search);
  if (synth && synth.getVoices) { try { synth.getVoices(); if ('onvoiceschanged' in synth) synth.addEventListener('voiceschanged', function () { }); } catch (e) { } }   // pide las voces desde ya
  if (forzar || !yaContestado()) {
    if (!forzar) { try { localStorage.setItem('focine-a11y-bienvenida', '1'); } catch (e) { } }
    /* si está la intro de la portada (cuenta regresiva 3, 2, 1), se espera a que termine */
    var arrancar = function () {
      var abrirYa = function () { setTimeout(abrir, CONFIG.esperaAlAbrir); };
      if (!html.classList.contains('pp-intro')) { abrirYa(); return; }
      var hecho = false, listo = function () { if (hecho) return; hecho = true; mo.disconnect(); abrirYa(); };
      var mo = new MutationObserver(function () { if (!html.classList.contains('pp-intro')) listo(); });
      mo.observe(html, { attributes: true, attributeFilter: ['class'] });
      setTimeout(listo, 9000);                     // por si la intro nunca avisa que terminó
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', arrancar); else arrancar();
  }
})();
