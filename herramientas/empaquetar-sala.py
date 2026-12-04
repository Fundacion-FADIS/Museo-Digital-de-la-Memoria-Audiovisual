#!/usr/bin/env python3
"""
Arma assets/js/sala-3d/paquete-sala.js juntando, EN ORDEN, los archivos de la lista
window.LISTA_SALA de sala-3d.html (de registro.js a ejecutar.js).

Úsalo cada vez que edites a mano un archivo de assets/js/sala-3d/:

    python3 herramientas/empaquetar-sala.py

Qué hace:
  · Un solo archivo = una sola descarga (antes eran ~70): la sala arranca antes,
    sobre todo con internet lento o en celular.
  · Cada archivo va dentro de su propio try/catch: si uno falla, los demás siguen
    (igual que cuando eran sueltos) y la consola dice cuál fue.
  · Deja un mapa de líneas (window.MAPA_PAQUETE) para que el medidor de fluidez
    siga diciendo "minimapa.js:238" y no "paquete-sala.js:41230".
  · Pone en sala-3d.html el número de versión del paquete (?v=…), así el navegador
    no usa uno viejo.
Si el paquete falta o no carga, sala-3d.html carga los archivos sueltos sola.
"""
import hashlib, json, os, re, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
HTML = os.path.join(RAIZ, 'sala-3d.html')
SALIDA = os.path.join(RAIZ, 'assets', 'js', 'sala-3d', 'paquete-sala.js')


def main():
    html = open(HTML, encoding='utf8').read()
    m = re.search(r'window\.LISTA_SALA = \[(.*?)\];', html, re.S)
    if not m:
        sys.exit('No encontré window.LISTA_SALA en sala-3d.html')
    lista = json.loads('[' + m.group(1) + ']')
    partes, mapa, linea = [], [], 1
    cabeza = ('/* paquete-sala.js — NO lo edites: lo arma herramientas/empaquetar-sala.py con los archivos de\n'
              '   assets/js/sala-3d/ (edita esos y vuelve a correr el comando). */\n'
              'window.__paqueteSala = true;\n')
    partes.append(cabeza)
    linea += cabeza.count('\n')
    mapa_pos = len(partes); partes.append(None)   # aquí va el mapa (se llena al final)
    linea += 1
    for ruta in lista:
        txt = open(os.path.join(RAIZ, ruta), encoding='utf8').read()
        if not txt.endswith('\n'):
            txt += '\n'
        corto = ruta.rsplit('/', 1)[-1]
        ini = '/* ===== %s ===== */\ntry {\n' % ruta
        fin = '} catch (e) { console.error("[paquete-sala] falló %s:", e); }\n' % corto
        partes.append(ini)
        linea += ini.count('\n')
        mapa.append([linea, corto])          # primera línea del archivo dentro del paquete
        partes.append(txt)
        linea += txt.count('\n')
        partes.append(fin)
        linea += fin.count('\n')
    partes[mapa_pos] = 'window.MAPA_PAQUETE = %s;\n' % json.dumps(mapa, separators=(',', ':'))
    cuerpo = ''.join(partes)
    huella = hashlib.sha1(cuerpo.encode('utf8')).hexdigest()[:10]
    open(SALIDA, 'w', encoding='utf8').write(cuerpo)
    html2 = re.sub(r'paquete-sala\.js\?v=[\w]+', 'paquete-sala.js?v=' + huella, html)
    if html2 != html:
        open(HTML, 'w', encoding='utf8').write(html2)
    print('Listo: %d archivos -> assets/js/sala-3d/paquete-sala.js (%d KB, versión %s)' % (
        len(lista), os.path.getsize(SALIDA) // 1024, huella))


if __name__ == '__main__':
    main()
