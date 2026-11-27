# Publicar el museo en internet

## 1. Antes de subir: proteger las fotos del archivo

Un repositorio **público** de GitHub deja descargar **todos** sus archivos, incluidas las fotos originales,
aunque la página web no lo permita. Para fotos de uso con permiso, elige una de estas opciones:

| Opción | Costo | Repositorio | Comentario |
|---|---|---|---|
| **Cloudflare Pages** o **Netlify** conectados a GitHub | Gratis | **Privado** | Recomendado: el código y las fotos no se ven en GitHub; solo se publica la página. |
| GitHub Pages con repositorio privado | GitHub Pro (de pago) | Privado | Igual de seguro, pero de pago. |
| GitHub Pages con repositorio público | Gratis | Público | Solo si las fotos del repositorio ya están **en resolución web (máx. 1600 px) y con marca de agua**. |

En cualquier caso, sube las imágenes **ya reducidas y con marca de agua**: nunca los originales escaneados.

## 2. La dirección del sitio

Busca y reemplaza en todo el proyecto `https://TU-USUARIO.github.io/Museo_p/` por la dirección real
(por ejemplo `https://fundacionxiluxahui.github.io/Museo_p/` o tu dominio propio). Aparece en:

- `index.html` y `salas.html` (dirección oficial e imagen al compartir en WhatsApp o Facebook)
- `sitemap.xml` y `robots.txt`
- `README.md`

## 3. Publicar con GitHub Pages

1. Crea el repositorio y sube la carpeta `Museo_p` completa (con los `.glb` en `assets/`).
2. En GitHub: **Settings › Pages › Build and deployment › Deploy from a branch**, elige `main` y la carpeta `/ (root)`.
3. En 1–2 minutos aparece la dirección del sitio.

> `robots.txt` solo funciona si el sitio tiene **dominio propio** (por ejemplo `museo.fundacion.org`).
> En una dirección `usuario.github.io/Museo_p/` la protección de imágenes la hace la etiqueta
> `<meta name="robots" content="… noimageindex">` que ya trae cada página.

## 4. Que aparezca en Google y Bing

1. Entra a **Google Search Console** (search.google.com/search-console) y agrega la dirección del sitio.
2. Elige verificar con **etiqueta HTML**: copia el código y pégalo en `index.html`, donde dice
   `google-site-verification` (quita el comentario `<!-- -->`).
3. En Search Console, sección **Sitemaps**, envía `sitemap.xml`.
4. Repite en **Bing Webmaster Tools** (puede importar todo desde Google en un clic).

Las palabras con las que queremos aparecer están en `index.html` y `salas.html` (`keywords` y la ficha para
buscadores). Lo que más ayuda es que esas palabras estén en los textos reales de la página y que otros
sitios enlacen al museo (ver «Ideas para darlo a conocer»).

## 5. Cada vez que publiques cambios

Sube el número de `VERSION` en `sw.js` (por ejemplo `focine-134`) para que los visitantes reciban
la versión nueva en lugar de la guardada en su navegador.
