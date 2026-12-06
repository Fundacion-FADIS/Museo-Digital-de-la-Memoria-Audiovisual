#!/usr/bin/env python3
"""
optimizar-imagenes.py — deja listas para la web las fotos del museo.

    python3 herramientas/optimizar-imagenes.py            (lo corre solo el robot de GitHub al publicar)
    python3 herramientas/optimizar-imagenes.py --probar   (solo dice qué haría, sin cambiar nada)

Qué hace, solo con las imágenes que usa assets/js/data.js:
  · Una foto .jpg / .jpeg / .png → la convierte a .webp (pesa de 3 a 5 veces menos) y cambia su nombre en
    data.js. Si el archivo original ya no lo usa ninguna página, lo borra (así no quedan originales
    pesados a la vista en el repositorio).
  · Cualquier foto de más de 1600 px por lado → la reduce a 1600 px (lo que pide la guía de publicación).
  · Endereza las fotos de celular (orientación EXIF) y les quita los datos ocultos (GPS, cámara, fecha).
Necesita Pillow:  pip install pillow
"""
import os, re, sys

try:
    from PIL import Image, ImageOps
except ImportError:
    sys.exit('Falta Pillow: pip install pillow')

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(RAIZ, 'assets', 'js', 'data.js')
MAX_LADO = 1600
CALIDAD = 82
PROBAR = '--probar' in sys.argv
TEXTOS = ('.html', '.js', '.css', '.json', '.webmanifest', '.xml', '.md')


def rutas_en_data(data):
    return sorted(set(re.findall(r'["\'](assets/[^"\'\n]+?\.(?:jpe?g|png|webp))["\']', data, re.I)))


def usado_en_el_sitio(ruta):
    """¿Algún archivo de texto del sitio (fuera de herramientas/) menciona todavía esta ruta?"""
    nombre = ruta.split('/')[-1]
    for base, dirs, archivos in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in ('.git', 'herramientas', 'node_modules')]
        for a in archivos:
            if a.endswith(TEXTOS):
                try:
                    if nombre in open(os.path.join(base, a), encoding='utf8', errors='ignore').read():
                        return True
                except OSError:
                    pass
    return False


def abrir(p):
    im = Image.open(p)
    im = ImageOps.exif_transpose(im)
    if im.mode not in ('RGB', 'RGBA'):
        im = im.convert('RGBA' if 'A' in im.getbands() or im.mode == 'P' else 'RGB')
    return im


def reducir(im):
    if max(im.size) > MAX_LADO:
        k = MAX_LADO / max(im.size)
        im = im.resize((round(im.size[0] * k), round(im.size[1] * k)), Image.LANCZOS)
    return im


def main():
    data = open(DATA, encoding='utf8').read()
    cambios, nuevo, borrar = [], data, []
    for ruta in rutas_en_data(data):
        p = os.path.join(RAIZ, ruta)
        if not os.path.isfile(p):
            continue
        ext = os.path.splitext(ruta)[1].lower()
        try:
            if ext in ('.jpg', '.jpeg', '.png'):
                destino = os.path.splitext(ruta)[0] + '.webp'
                pd = os.path.join(RAIZ, destino)
                antes = os.path.getsize(p)
                if not PROBAR:
                    if not os.path.isfile(pd):
                        im = reducir(abrir(p))
                        if ext == '.png':   # logos, gráficas, dibujos: sin pérdida (bordes limpios, transparencia)
                            im.save(pd, 'WEBP', lossless=True, quality=100, method=6)
                            if os.path.getsize(pd) > antes:   # si sin pérdida pesa más que el PNG, con muy poca pérdida
                                im.save(pd, 'WEBP', quality=92, method=6)
                        else:
                            im.save(pd, 'WEBP', quality=CALIDAD, method=6)
                    nuevo = nuevo.replace('"' + ruta + '"', '"' + destino + '"').replace("'" + ruta + "'", "'" + destino + "'")
                    borrar.append(ruta)
                cambios.append('%s → .webp (%d KB → %s)' % (ruta, antes // 1024, '%d KB' % (os.path.getsize(pd) // 1024) if os.path.isfile(pd) else '…'))
            elif ext == '.webp':
                with Image.open(p) as im0:
                    grande = max(im0.size) > MAX_LADO
                if grande:
                    if not PROBAR:
                        im = reducir(abrir(p)); im.save(p, 'WEBP', quality=CALIDAD, method=6)
                    cambios.append('%s reducida a %d px' % (ruta, MAX_LADO))
        except Exception as e:  # una foto dañada no detiene a las demás
            print('⚠ No pude procesar %s: %s' % (ruta, e))
    if not PROBAR and nuevo != data:
        open(DATA, 'w', encoding='utf8').write(nuevo)
    borradas = []
    if not PROBAR:
        for ruta in borrar:
            if not usado_en_el_sitio(ruta):
                os.remove(os.path.join(RAIZ, ruta)); borradas.append(ruta)
    for c in cambios:
        print('✓ ' + c)
    for b in borradas:
        print('  (original borrado: %s)' % b)
    print('Fotos revisadas: %d cambio(s).' % len(cambios) if cambios else 'Fotos: todo listo, nada que cambiar.')
    resumen = os.environ.get('GITHUB_STEP_SUMMARY')
    if resumen and cambios:
        with open(resumen, 'a', encoding='utf8') as f:
            f.write('## Fotos optimizadas\n\n' + '\n'.join('- ' + c for c in cambios) + '\n\n')


if __name__ == '__main__':
    main()
