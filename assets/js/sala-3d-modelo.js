/* ======================================================================
   SALA 3D · QUÉ MODELO 3D (.glb) USA CADA SALA
   Cambia o agrega salas aquí: el número es el de la URL (sala-3d.html?sala=2).
   La sala que no esté en la lista usa el modelo de siempre.

   Este archivo se carga DOS veces en sala-3d.html (la segunda vez sale de la
   memoria del navegador, no se vuelve a descargar):
     · data-parte="precarga" (arriba en el <head>): empieza a bajar el edificio
       al mismo tiempo que el motor 3D, para que la sala abra antes.
     · data-parte="modelo" (dentro de <a-assets>): pone el <a-asset-item
       id="modelo-museo"> con el archivo que toca. Todo lo demás (sala-3d.js,
       la pantalla de carga, las colisiones) sigue usando ese mismo id.
   ====================================================================== */
(function () {
  var MODELOS = {
    1: 'assets/Museo.glb?v=2',      /* ?v=2: mismo modelo, más ligero (normales, colores e índices compactos; se ve igual) */
    2: 'assets/Museo2.glb?v=23',   /* ?v=23: letrero de la sección 1 «La Danza del Torito Pinto». ?v=21: la ofrenda de Día de Muertos como pirámide completa (escalonada por los cuatro lados) con sus cosas de altar, petate, sahumerio y camino de pétalos. ?v=20: las andas angostas y largas (como en la foto), con el arco bajando por fuera hasta el piso. ?v=19: el Cristo y su arco montados en sus ANDAS (plataforma con mantel y olán amarillo y las dos varas para cargar), con la canasta y el trigo al frente. ?v=18: la cruz de La Preciosa Sangre de Cristo con su mesa (mantel con olán amarillo, canasta con pan, veladoras y tamales, manojo de trigo), el cuadrito de Santa Ana Tlachiahualpa y el paño verde con fleco dorado. ?v=17: la cruz de La Preciosa Sangre de Cristo como la de la procesión: Cristo con brazos en alto, potencias y corona doradas, paño verde con dorado, bajo un arco de follaje con trigo y mazorcas. ?v=16: el Cristo de la cruz con rostro (barba, ojos cerrados), corona de espinas, cabello largo, llagas, paño anudado, pies cruzados e INRI. ?v=15: en La Preciosa Sangre de Cristo, la cruz adornada (Cristo, flores, hojas de sotol y mazorcas, sobre su base de piedra) en lugar del altar. ?v=14: el letrero de la puerta y el estandarte de la sección 3 dicen «La Preciosa Sangre de Cristo» (antes «La Espiga»). ?v=13: sin las hojas de las puertas (inicio, secciones y cierre), sin papel picado en El Torito ni en La Preciosa Sangre de Cristo (el de Día de Muertos se queda), y los altares de Día de Muertos y de La Preciosa Sangre de Cristo al 80 %. ?v=11: mismo modelo, más ligero (normales y coordenadas compactas; se ve igual). */   /* ?v=10: claustro con columnas y arcos, pasillo central de 16 m (patio de luz de 7.25 m). ?v=8: pasillo central de 12 m (el muro norte se recorrió 3 m). ?v=7: arreglo de la sala negra (ninguna pieza se llama «luz_»). ?v=6: claustro con patio de luz, patio exterior con pozo, linternilla, óculos, tragaluces, espadaña, arcos y sombras horneadas. ?v=5: piedra aparente rejunteada con cal, zócalo de cantera y friso encalado. ?v=4: arquitectura pulida ( portadas de cantera, plafón, piso de petatillo). ?v=3: sin el banco de madera. ?v=2: sala 2 decorada (Santa Ana 1905–1990). Súbelo (?v=3…) cada vez que cambies el .glb: así nadie ve el viejo guardado */
    3: 'assets/Museo3.glb?v=2'      /* ?v=2: mismo modelo, más ligero (se ve igual) */
  };
  var PREDETERMINADO = 'assets/Museo.glb?v=2';

  var sala = parseInt((location.search.match(/[?&]sala=(\d+)/) || [])[1] || '1', 10);
  var archivo = MODELOS[sala] || PREDETERMINADO;
  window.FOCINE_MODELO = archivo;               /* por si otra parte quiere saber cuál se usó */

  var yo = document.currentScript, parte = yo && yo.getAttribute('data-parte');

  if (parte === 'precarga') {
    var l = document.createElement('link');
    l.rel = 'preload'; l.as = 'fetch'; l.href = archivo;
    l.crossOrigin = 'anonymous'; l.setAttribute('fetchpriority', 'high');
    document.head.appendChild(l);
  } else if (parte === 'modelo' && yo.parentNode) {
    /* se crea con su "src" ya puesto: así el navegador baja solo el archivo correcto */
    var a = document.createElement('a-asset-item');
    a.id = 'modelo-museo';
    a.setAttribute('src', archivo);
    yo.parentNode.insertBefore(a, yo);
  }
})();