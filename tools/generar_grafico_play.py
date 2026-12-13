#!/usr/bin/env python3
"""
Genera el gráfico de funciones de Google Play (1024×500, PNG sin transparencia)
usando SOLO arte que ya está en el repo (logo, héroes y decorado).

Uso desde la raíz del repo:  python tools/generar_grafico_play.py
Salida: docs/playstore/grafico/grafico-de-funciones-1024x500.png
"""
import os
import random
from PIL import Image, ImageDraw, ImageFilter

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(RAIZ, 'assets', *p)
SALIDA = os.path.join(RAIZ, 'docs', 'playstore', 'grafico')
os.makedirs(SALIDA, exist_ok=True)
W, H = 1024, 500
random.seed(26)


def cargar(ruta, alto=None, ancho=None):
    im = Image.open(ruta).convert('RGBA')
    if alto:
        im = im.resize((round(im.width * alto / im.height), alto), Image.LANCZOS)
    elif ancho:
        im = im.resize((ancho, round(im.height * ancho / im.width)), Image.LANCZOS)
    return im


def pegar(lienzo, im, x, y):
    lienzo.alpha_composite(im, (int(x), int(y)))


# ── fondo: noche con horizonte violeta ──
fondo = Image.new('RGBA', (W, H))
px = fondo.load()
arriba, medio, abajo = (6, 3, 26), (42, 15, 77), (122, 38, 110)
for y in range(H):
    t = y / (H - 1)
    if t < 0.62:
        k = t / 0.62; c = tuple(round(arriba[i] + (medio[i] - arriba[i]) * k) for i in range(3))
    else:
        k = (t - 0.62) / 0.38; c = tuple(round(medio[i] + (abajo[i] - medio[i]) * k) for i in range(3))
    for x in range(W):
        px[x, y] = c + (255,)

# estrellas
d = ImageDraw.Draw(fondo)
for _ in range(110):
    x, y = random.randint(0, W - 1), random.randint(0, int(H * 0.7))
    r = random.choice((0, 0, 1, 1, 2)); a = random.randint(110, 230)
    d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 245, 225, a))

# luna grande con resplandor
luna = cargar(A('intro-2026', 'ambiente', 'luna.webp'), alto=300)
brillo = luna.filter(ImageFilter.GaussianBlur(24))
pegar(fondo, brillo, 640, 8); pegar(fondo, luna, 650, 20)

# isla flotante con templo (derecha) y nubes
isla = cargar(A('intro-2026', 'ambiente', 'isla_mediana.webp'), alto=300)
pegar(fondo, isla, 705, 175)
nube = cargar(A('intro-2026', 'ambiente', 'nube.webp'), ancho=250)
pegar(fondo, nube.copy(), 20, 40); pegar(fondo, nube, 380, 8)

# cerezo a la izquierda
cerezo = cargar(A('intro-2026', 'ambiente', 'sakura_grande.webp'), alto=250)
pegar(fondo, cerezo, -40, 270)

# suelo de neblina
niebla = Image.new('RGBA', (W, 120), (0, 0, 0, 0)); dn = ImageDraw.Draw(niebla)
for i in range(120):
    dn.line((0, i, W, i), fill=(150, 60, 140, round(120 * (i / 119) ** 1.6)))
pegar(fondo, niebla, 0, H - 120)

# héroes: Sakura a la izquierda del logo, Kage a la derecha
sak = cargar(A('intro-2026', 'sakura', 'sakura_giro.webp'), alto=400)
kag = cargar(A('intro-2026', 'kage', 'kage_ataque.webp'), alto=410)
pegar(fondo, sak, 10, H - 400 + 14)
pegar(fondo, kag, 640, H - 410 + 6)

# logo al centro
logo = cargar(A('logo-ninja-x', 'logo_completo.webp'), ancho=560)
sombra = Image.new('RGBA', logo.size, (0, 0, 0, 0))
sombra.putalpha(logo.split()[3].point(lambda v: int(v * 0.65)))
sombra = sombra.filter(ImageFilter.GaussianBlur(10))
lx, ly = (W - logo.width) // 2 - 10, 120
pegar(fondo, sombra, lx + 5, ly + 9); pegar(fondo, logo, lx, ly)

# pétalos
petalo = cargar(A('intro-2026', 'ambiente', 'petalo.webp'), ancho=22)
for _ in range(16):
    p = petalo.rotate(random.randint(0, 359), expand=True)
    pegar(fondo, p, random.randint(0, W - 30), random.randint(20, H - 60))

# Google Play pide PNG o JPEG de 24 bits, sin transparencia
final = Image.new('RGB', (W, H), (6, 3, 26)); final.paste(fondo, (0, 0), fondo)
destino = os.path.join(SALIDA, 'grafico-de-funciones-1024x500.png')
final.save(destino, optimize=True)
print('Listo:', os.path.relpath(destino, RAIZ), final.size, os.path.getsize(destino) // 1024, 'KB')
