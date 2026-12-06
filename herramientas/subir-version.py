#!/usr/bin/env python3
"""
subir-version.py — sube el número de versión de sw.js (focine-NNN) para que los navegadores de los visitantes
cambien su copia guardada del museo por la nueva.

    python3 herramientas/subir-version.py                  sube uno, siempre
    python3 herramientas/subir-version.py <commit-anterior> "<mensaje>"
        (así lo usa el robot de GitHub): solo sube si en este envío nadie la subió a mano.
"""
import os, re, subprocess, sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SW = os.path.join(RAIZ, 'sw.js')
PATRON = re.compile(r"var VERSION = 'focine-(\d+)';")


def version_en(texto):
    m = PATRON.search(texto or '')
    return int(m.group(1)) if m else None


def main():
    sw = open(SW, encoding='utf8').read()
    actual = version_en(sw)
    if actual is None:
        sys.exit("No encontré  var VERSION = 'focine-NNN';  en sw.js")
    antes = sys.argv[1] if len(sys.argv) > 1 else ''
    mensaje = (sys.argv[2] if len(sys.argv) > 2 else '').strip().splitlines()
    mensaje = (mensaje[0] if mensaje else 'cambios').replace("'", '’')[:140]
    if antes and not re.fullmatch(r'0+', antes):
        try:
            viejo = subprocess.run(['git', 'show', antes + ':sw.js'], cwd=RAIZ, capture_output=True, text=True).stdout
            if version_en(viejo) is not None and version_en(viejo) != actual:
                print('La versión ya se subió a mano en este envío (focine-%d): no se toca.' % actual)
                return
        except Exception:
            pass
    nueva = actual + 1
    lineas = sw.split('\n')
    for i, l in enumerate(lineas):
        if PATRON.search(l):
            lineas[i] = "var VERSION = 'focine-%d';  // focine-%d: automático — %s" % (nueva, nueva, mensaje)
            break
    open(SW, 'w', encoding='utf8').write('\n'.join(lineas))
    print('Versión: focine-%d → focine-%d' % (actual, nueva))
    resumen = os.environ.get('GITHUB_STEP_SUMMARY')
    if resumen:
        with open(resumen, 'a', encoding='utf8') as f:
            f.write('## Versión\n\nfocine-%d → **focine-%d** (los visitantes reciben la nueva copia del museo)\n\n' % (actual, nueva))


if __name__ == '__main__':
    main()
