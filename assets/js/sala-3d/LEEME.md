# Sala 3D — archivos por tema

Antes todo estaba en `assets/js/sala-3d.js` (~30 000 líneas). Ahora está repartido aquí, sin cambiar lo que hace la sala. El archivo viejo ya se borró: los cambios se hacen solo en estos archivos (los comentarios «antes en sala-3d.js, líneas…» son solo historia).

- `registro.js` va **primero** y `ejecutar.js` va **al final** en `sala-3d.html`. Los demás se registran y `ejecutar.js` los corre todos juntos, en el mismo orden que el archivo original.
- Lo que un archivo comparte con otro pasa por `S3D` (el encabezado de cada archivo dice qué comparte y qué usa).
- El orden de las etiquetas `<script>` en `sala-3d.html` importa: es el orden en que corre el código.

## Carga (pantalla del tren, miniaturas, texturas y carga por zonas)

- `carga/tren-de-carga.js` — pantalla de carga con el tren del index y logo de la fundación
- `carga/miniaturas-y-texturas.js`
- `carga/carga-por-zonas.js` — CARGA POR ZONAS (streaming de fotos) — la sala solo guarda en memoria

## Núcleo (configuración, estado, utilidades, rendimiento)

- `nucleo/configuracion.js` — CONFIGURACIÓN (medidas en metros, pensadas para tu museo a escala ~3x)
- `nucleo/terminal-rendimiento.js` — TERMINAL DE RENDIMIENTO (solo con ?debug=1)
- `nucleo/estado-y-utilidades.js` — ESTADO GLOBAL
- `nucleo/visitas.js` — VISITAS
- `nucleo/medidor-rendimiento.js` — MEDIDOR Y PRUEBA DE RENDIMIENTO
- `nucleo/gama-fluidez.js` — FLUIDEZ (GAMA): la sala se ajusta sola a cada equipo, del más viejo al más nuevo
- `nucleo/en-vista.js` — EN VISTA: las animaciones que no se ven se pausan

## Accesibilidad

- `accesibilidad/ajustes-accesibilidad.js` — ACCESIBILIDAD: mismos ajustes que el sitio (app.js)
- `accesibilidad/movimiento.js` — ACCESIBILIDAD DE MOVIMIENTO (ajustes del menú de accesibilidad, pestaña "Navegar")
- `accesibilidad/cargar-menu-accesibilidad.js`
- `accesibilidad/panel-accesibilidad.js` — PANEL DE ACCESIBILIDAD DENTRO DEL MUSEO

## Interfaz (HUD, avisos, barra, menú, encabezado, índice…)

- `interfaz/avisos-accesibles.js` — FUENTES Y ESTILOS DEL MODAL / HUD
- `interfaz/hud-y-portada.js` — HUD: nombre de la sala + ayuda de controles
- `interfaz/notificaciones.js` — SALA 3D EN TELÉFONO (parado y acostado). Solo pantallas táctiles chicas…
- `interfaz/cambio-de-modo.js` — CAMBIO DE MODO SIN RECARGAR (como en el index)
- `interfaz/interfaz-limpia.js` — INTERFAZ LIMPIA (escritorio)
- `interfaz/indice-de-obras.js` — ÍNDICE DE OBRAS: lista de todo lo que hay en la sala, con buscador…
- `interfaz/encabezado.js` — ENCABEZADO DEL SITIO dentro de la sala (logo, navegación, modo, volver)
- `interfaz/barra.js` — BARRA DE LA SALA (arriba, de lado a lado)
- `interfaz/menu.js` — MENÚ DE LA SALA: todas las funciones en un solo lugar, con nombre…
- `interfaz/dinamica.js` — DINÁMICA: movimiento de la interfaz que responde a lo que hace la persona.
- `interfaz/telon.js`
- `interfaz/diseno-del-index.js` — diseño del index dentro de la sala 3D
- `interfaz/avisos-sin-tapar-el-mapa.js` — avisos que no tapan el mapa

## Audio y voz

- `audio/sonido-ambiental.js` — SIN TRONIDOS: un volumen que va a empezar desde silencio arranca YA en silencio.
- `audio/voz-lector.js` — VOZ — lector robusto (mismo motor que el sitio)
- `audio/avisos-en-voz.js`

## Recorrido guiado, guía por secciones y huellas

- `recorrido/recorrido-guiado.js` — RECORRIDO GUIADO: lleva al visitante de obra en obra con un corte
- `recorrido/guia-por-secciones.js`
- `recorrido/huellas-guia.js` — HUELLAS GUÍA (de sección en sección)

## Obras (cuadros, placas, vitrinas, cartas, maqueta, protección)

- `obras/recursos-3d-y-placas.js` — RECURSOS 3D COMPARTIDOS (se crean una sola vez)
- `obras/cuadros.js` — CONSTRUCCIÓN DE UN CUADRO (≈10 draw calls, geometrías fusionadas)
- `obras/conexiones.js` — CONEXIONES (sin bases de datos: todo sale de data.js)
- `obras/colocacion-en-puntos.js` — COLOCAR CUADROS EN LOS "Punto_cuadro" DEL GLB
- `obras/secciones-por-vitrina.js` — SECCIONES POR VITRINA
- `obras/placas-creditos-y-nombre.js` — SECCIONES SIN PERSONAJE Y PLACA DE CRÉDITOS (data.js: "nombre", "descripcion"…
- `obras/proteccion.js` — PROTECCIÓN DE LAS OBRAS
- `obras/vitrina-de-las-cartas.js` — LA VITRINA DE LAS CARTAS (introducción y cierre de la sala, dentro de la sala 3D)
- `obras/prologo-y-epilogo.js` — PRÓLOGO Y EPÍLOGO DE LA SALA (introducción y cierre)
- `obras/maqueta.js` — MAQUETA EN EL EMPTY "Punto_maqueta" DEL EDIFICIO

## Escena 3D (atmósfera, vida, entorno, edificio)

- `escena/atmosfera.js` — ATMÓSFERA: motas de polvo en la luz y balanceo natural al caminar
- `escena/vida-de-la-sala.js` — VIDA DE LA SALA
- `escena/edificio-y-rayos.js` — EDIFICIO EN POCAS PIEZAS
- `escena/sala-habitada.js` — ESCENA VIVA: efectos gráficos de la sala
- `escena/sala-viva.js` — LA SALA VIVA (para todas las salas)
- `escena/sala-de-bienvenida.js` — el cuarto de la recepción de introducción, adornado como vestíbulo de cine (data.js → bienvenida)
- `escena/sala-de-despedida.js` — el cuarto del fondo adornado como el final (data.js → despedida)
- `escena/adornos-de-secciones.js` — un rincón decorado por sección (mueble de su tema, tapete y cartel enmarcado); se elige en qué salas con CONFIG.adornosSecciones
- `escena/entorno-vivo.js` — ENTORNO VIVO (todas las salas)
- `escena/escena-efectos.js`

## Navegación (teclado, mouse, táctil, minimapa, brújula)

- `navegacion/fluidez-al-caminar.js` — FLUIDEZ AL CAMINAR
- `navegacion/entrada-teclado-y-mouse.js`
- `navegacion/controles-tactiles.js` — CONTROLES TÁCTILES (celular / tableta) — como en los videojuegos
- `navegacion/minimapa.js` — MINIMAPA
- `navegacion/brujula.js` — BRÚJULA: una flecha discreta que señala la obra pendiente más cercana

## Juegos de la sala

- `juegos/juegos-de-la-sala.js` — JUEGOS DE LA SALA (menú → "Juegos de la sala", o la tecla J)

## Ficha de la obra (modal)

- `ficha/modal.js` — MODAL
- `ficha/extras-favorita-y-compartir.js` — EXTRAS: corazón y "Compartir" en la ficha, enlace directo a una obra
- `ficha/abrir-y-cerrar-ficha.js`

## Progreso y favoritas

- `progreso/progreso-y-favoritas.js` — PROGRESO: obras vistas en la sala (se guarda en el navegador)

## Arranque de la sala

- `arranque/punto-de-aparicion.js` — ARRANQUE
- `arranque/inicio-de-la-sala.js`
