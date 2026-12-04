#!/usr/bin/env python3
"""Genera texturas repetibles (sin costura) del valle: corteza de pirul, penca de maguey, nopal, follaje y tierra.
Ruido espectral periódico (FFT) + detalles dibujados. Salida: WebP 512x512 en la carpeta dada."""
import sys, os, json
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

N = 512
rng = np.random.default_rng(1905)
out = sys.argv[1]
os.makedirs(out, exist_ok=True)

def ruido(beta=2.0, fx=1.0, fy=1.0, semilla=None):
    """ruido periódico 0..1 con espectro 1/f^beta; fx/fy estiran (fx>fy = vetas verticales)"""
    r = np.random.default_rng(semilla) if semilla is not None else rng
    kx = np.fft.fftfreq(N)[None, :] * N * fx      # fx > 1: cambia despacio a lo ancho
    ky = np.fft.fftfreq(N)[:, None] * N * fy      # fy > 1: cambia despacio a lo alto (vetas verticales)
    k = np.sqrt(kx ** 2 + ky ** 2); k[0, 0] = 1
    amp = 1 / k ** (beta / 2); amp[0, 0] = 0
    fase = np.exp(2j * np.pi * r.random((N, N)))
    z = np.real(np.fft.ifft2(amp * fase))
    z = (z - z.min()) / (z.max() - z.min())
    return z

def mezcla(a, b, t):
    t = np.clip(t, 0, 1)[..., None]
    return a * (1 - t) + b * t

def col(h):
    h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], dtype=float)

def guardar(nombre, img):
    arr = np.clip(img, 0, 255).astype(np.uint8)
    im = Image.fromarray(arr, 'RGB')
    im.save(os.path.join(out, nombre + '.webp'), 'WEBP', quality=86, method=6)
    m = arr.reshape(-1, 3).mean(0) / 255.0
    return [round(float(x), 4) for x in m]

medios = {}

# ---------- CORTEZA DE PIRUL: gris pardo, surcos verticales profundos, placas ----------
yy, xx = np.mgrid[0:N, 0:N] / N
w = ruido(2.2, fx=1, fy=4, semilla=1) * 0.05                          # ondula los surcos
surco = np.abs(np.sin((xx + w) * np.pi * 11 + ruido(2.0, 1, 6, 2) * 2.2))   # crestas
surco = surco ** 0.6
placas = ruido(1.6, 1, 2.5, 3)
fino = ruido(1.0, 1, 4, 4)
alto = 0.55 * surco + 0.3 * placas + 0.15 * fino
c = mezcla(col('#3b2f27'), col('#7d6c5c'), alto)
c = mezcla(c, col('#9a8e7e'), np.clip((ruido(1.8, 1, 1, 5) - 0.72) * 4, 0, 1) * 0.5)    # placas grisáceas
liquen = np.clip((ruido(2.4, 1, 1, 6) - 0.8) * 6, 0, 1) * 0.35
c = mezcla(c, col('#a3a07a'), liquen)
c *= (0.75 + 0.35 * surco[..., None])                                  # sombra en el fondo del surco
medios['corteza'] = guardar('corteza-pirul', c)

# ---------- PENCA DE MAGUEY: verde azulado, fibras longitudinales, polvillo blanco y marcas ----------
fib = ruido(0.8, fx=1, fy=40, semilla=10)                              # fibras finas verticales
fib2 = ruido(1.4, fx=1, fy=10, semilla=11)
base = ruido(2.6, 1, 1, 12)
c = mezcla(col('#4f7466'), col('#86a99a'), 0.55 * base + 0.3 * fib2 + 0.15 * fib)
polvo = np.clip((ruido(2.2, 1, 2, 13) - 0.55) * 2.2, 0, 1)
c = mezcla(c, col('#c9d6cc'), polvo * 0.45)                             # la pruina blanquecina
# marcas de la hoja vecina (impresiones horizontales suaves)
for k in range(3):
    yc = rng.random(); grosor = 0.01 + rng.random() * 0.015
    d = np.minimum(np.abs(yy - yc), 1 - np.abs(yy - yc))
    m = np.exp(-(d / grosor) ** 2) * (0.5 + 0.5 * ruido(2, 1, 1, 20 + k))
    c = mezcla(c, col('#3d5c50'), m * 0.35)
c *= (0.9 + 0.2 * fib[..., None])
medios['maguey'] = guardar('penca-maguey', c)

# ---------- NOPAL: verde, moteado, areolas con espinas ----------
base = ruido(2.4, 1, 1, 30)
c = mezcla(col('#3f6b2e'), col('#7aa452'), 0.7 * base + 0.3 * ruido(1.2, 1, 1, 31))
im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB')
dib = ImageDraw.Draw(im)
paso = 46
for fila in range(-1, N // paso + 2):
    for colu in range(-1, N // paso + 2):
        x = colu * paso + (paso / 2 if fila % 2 else 0) + rng.normal(0, 4)
        y = fila * paso * 0.9 + rng.normal(0, 4)
        for ox in (-N, 0, N):                                           # repetible
            for oy in (-N, 0, N):
                X, Y = x + ox, y + oy
                if -20 < X < N + 20 and -20 < Y < N + 20:
                    dib.ellipse([X - 4.5, Y - 4.5, X + 4.5, Y + 4.5], fill=(92, 128, 66))       # halo
                    dib.ellipse([X - 2.2, Y - 2.2, X + 2.2, Y + 2.2], fill=(178, 166, 118))   # areola
                    dib.ellipse([X - 0.9, Y - 0.9, X + 0.9, Y + 0.9], fill=(88, 70, 46))
                    for e in range(rng.integers(1, 3)):                 # espinas finas y cortas
                        a = -np.pi / 2 + rng.normal(0, 0.9); L = 3.5 + rng.random() * 4
                        dib.line([X, Y, X + np.cos(a) * L, Y + np.sin(a) * L], fill=(214, 206, 176), width=1)
c = np.asarray(im, dtype=float)
medios['nopal'] = guardar('nopal', c)

# ---------- FOLLAJE DE PIRUL: muchas hojitas alargadas, colgantes ----------
fondo = mezcla(col('#22331a'), col('#3a5228'), ruido(2.0, 1, 1, 40))
im = Image.fromarray(np.clip(fondo, 0, 255).astype(np.uint8), 'RGB')
dib = ImageDraw.Draw(im)
tonos = [(70, 98, 44), (88, 118, 52), (104, 134, 60), (122, 148, 70), (60, 86, 40), (140, 160, 84)]
for i in range(5200):
    x, y = rng.random() * N, rng.random() * N
    a = np.pi / 2 + rng.normal(0, 0.55)                                 # cuelgan hacia abajo
    L = 6 + rng.random() * 9; W = 1.6 + rng.random() * 1.6
    t = tonos[rng.integers(len(tonos))]
    luz = 0.75 + 0.5 * rng.random()
    t = tuple(int(min(255, v * luz)) for v in t)
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            X, Y = x + ox, y + oy
            if -20 < X < N + 20 and -20 < Y < N + 20:
                dx, dy = np.cos(a) * L / 2, np.sin(a) * L / 2
                px, py = -np.sin(a) * W / 2, np.cos(a) * W / 2
                dib.polygon([(X - dx, Y - dy), (X + px, Y + py), (X + dx, Y + dy), (X - px, Y - py)], fill=t)
im = im.filter(ImageFilter.GaussianBlur(0.4))
medios['follaje'] = guardar('follaje-pirul', np.asarray(im, dtype=float))

# ---------- TIERRA DEL VALLE: suelo seco, grano, piedritas, grietas y pasto seco ----------
base = ruido(2.3, 1, 1, 50)
grano = ruido(0.6, 1, 1, 51)
c = mezcla(col('#8a6d50'), col('#c2a582'), 0.6 * base + 0.4 * grano)
humedad = np.clip((ruido(2.6, 1, 1, 52) - 0.6) * 3, 0, 1)
c = mezcla(c, col('#6e5640'), humedad * 0.45)
im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8), 'RGB')
dib = ImageDraw.Draw(im)
def rep(fn):
    for ox in (-N, 0, N):
        for oy in (-N, 0, N):
            fn(ox, oy)
for i in range(700):                                                    # piedritas con sombra
    x, y = rng.random() * N, rng.random() * N; r = 0.8 + rng.random() ** 2 * 3.6
    tono = [(205, 192, 170), (150, 138, 120), (110, 98, 86), (226, 214, 192)][rng.integers(4)]
    def p(ox, oy, x=x, y=y, r=r, tono=tono):
        X, Y = x + ox, y + oy
        if -10 < X < N + 10 and -10 < Y < N + 10:
            dib.ellipse([X - r + 0.8, Y - r * 0.75 + 1.2, X + r + 0.8, Y + r * 0.75 + 1.2], fill=(60, 44, 30))
            dib.ellipse([X - r, Y - r * 0.75, X + r, Y + r * 0.75], fill=tono)
    rep(p)
for i in range(16):                                                     # grietas
    x, y, a = rng.random() * N, rng.random() * N, rng.random() * 6.28
    pts = [(x, y)]
    for k in range(5):
        a += rng.normal(0, 0.6); x += np.cos(a) * (8 + rng.random() * 14); y += np.sin(a) * (8 + rng.random() * 14); pts.append((x, y))
    def g(ox, oy, pts=pts):
        dib.line([(px + ox, py + oy) for px, py in pts], fill=(84, 62, 44), width=1)
    rep(g)
for i in range(240):                                                    # matas de pasto seco
    x, y = rng.random() * N, rng.random() * N
    tono = [(206, 186, 132), (176, 160, 104), (140, 136, 86)][rng.integers(3)]
    hojas = [(rng.normal(0, 0.6) - np.pi / 2, 5 + rng.random() * 9) for _ in range(rng.integers(4, 9))]
    def h(ox, oy, x=x, y=y, hojas=hojas, tono=tono):
        X, Y = x + ox, y + oy
        if -20 < X < N + 20 and -20 < Y < N + 20:
            for a, L in hojas: dib.line([(X, Y), (X + np.cos(a) * L, Y + np.sin(a) * L)], fill=tono, width=1)
    rep(h)
medios['tierra'] = guardar('tierra-valle', np.asarray(im, dtype=float))

json.dump(medios, open(os.path.join(out, 'medios.json'), 'w'), indent=1)
print(json.dumps(medios))
