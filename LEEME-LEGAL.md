# Qué hacer antes de publicar (parte legal)

1. Abre `assets/js/datos-legales.js` y llena los 7 datos (nombre legal, domicilio, correo, hosting,
   ciudad de los tribunales, procedencia de las imágenes, licencia del audio y de las texturas).
   Se escriben solos en las 5 páginas legales. Mientras algo se vea AMARILLO en esas páginas, no publiques.
2. `assets/audio/fondo/fondo.mp3`: confirma su licencia o reemplázalo (ver créditos, sección 3).
3. `declaracion-accesibilidad.html`: quedan 3 renglones por llenar (subtítulos de videos,
   descripción de fotos, revisión de accesibilidad).
4. Si algún día activas Google Analytics o el Pixel de Meta: pon sus IDs en `assets/js/cookies.js`
   (GA_ID / PIXEL_ID). Las páginas legales y el aviso de cookies se ajustan solos. En Google Analytics
   deja la retención de datos en 14 meses (el aviso dice 14 meses).
5. Si reactivas un contador de visitantes (se quitó `assets/api/visitors.php`), hay que agregarlo al aviso.

BORRA a mano la carpeta `assets/api/` (el visitors.php) de tu repositorio de GitHub: GitHub Pages no ejecuta PHP y no se usa.
