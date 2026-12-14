#!/usr/bin/env python3
"""
Borra el símbolo grabado en la placa metálica de la diadema de la heroína.

Por qué: la placa mostraba una espiral de hoja idéntica al emblema de la aldea de una serie de anime
famosa. Es un símbolo protegido por derechos de autor y marca; aunque el arte sea nuevo, ese símbolo
no puede aparecer en el juego. La herramienta deja la placa lisa (metal sin dibujo).

Cómo decide dónde actuar (sin tocar el resto de la imagen):
  1. Solo imágenes con personajes de cabello rosa (>= 4 % de los píxeles visibles).
  2. Busca una placa: zona gris/plateada casi rectangular, de tamaño proporcional al personaje,
     en la parte alta del personaje, entre tela oscura, con un dibujo oscuro por dentro y piel (la cara) justo debajo.
  3. Usa solo la placa más alta del personaje (la de la frente) y rellena el dibujo con el color
     medio de la propia placa.

Uso (desde la raíz del repo):
    python3 tools/quitar_emblema_diadema.py            # solo informa
    python3 tools/quitar_emblema_diadema.py --aplicar  # modifica los PNG/WebP y regenera los WebP
Requiere: Pillow, numpy, scipy.
"""
import io
import os
import subprocess
import sys

import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
OMITIR = ('fonts', 'icons', 'banco', 'logo')
APLICAR = '--aplicar' in sys.argv


def rosa(rgb, visible):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    return visible & (r > 150) & (b > 70) & (g < r * 0.62) & (sat > 0.35)


def procesar(im):
    """(imagen nueva, ¿se cambió algo?)"""
    im = im.convert('RGBA')
    a = np.asarray(im).astype(np.int16)
    rgb, alfa = a[..., :3], a[..., 3]
    visible = alfa > 200
    if visible.sum() < 400 or rosa(rgb, visible).sum() < 0.04 * visible.sum():
        return im, False
    filas = np.where(visible.any(1))[0]
    alto, top = max(1, int(filas.max() - filas.min())), int(filas.min())
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / np.maximum(mx, 1)
    luz = rgb.mean(-1)
    plata = ndi.binary_closing(visible & (sat < 0.20) & (luz > 95) & (luz < 235), iterations=1)
    etiquetas, _ = ndi.label(plata)
    candidatas = []
    for i, sl in enumerate(ndi.find_objects(etiquetas), 1):
        if sl is None or sl[0].start > top + 0.45 * alto:
            continue
        h, w = sl[0].stop - sl[0].start, sl[1].stop - sl[1].start
        if not (0.04 * alto < w < 0.24 * alto and 0.025 * alto < h < 0.14 * alto and 1.0 < w / max(h, 1) < 5.0):
            continue
        comp = etiquetas[sl] == i
        if int(comp.sum()) < 0.25 * w * h:
            continue
        llena = ndi.binary_fill_holes(comp)
        luz_sub = a[sl][..., :3].mean(-1)
        oscuros = comp & (luz_sub < np.percentile(luz_sub[comp], 40)) & (luz_sub < 150)
        zona = (llena & ~comp) | oscuros
        interior = ndi.binary_erosion(llena, iterations=max(1, int(min(h, w) * 0.18)))
        if not (zona & interior).any() or (comp & ~zona).sum() < 8:
            continue
        # debajo de la placa de la frente debe haber piel (la cara): descarta islas, escudos, armas y objetos plateados
        y1 = sl[0].stop; x0, x1 = sl[1].start, sl[1].stop
        franja = a[y1:y1 + max(3, int(h * 1.7)), x0:x1, :3]
        if franja.size == 0:
            continue
        r_, g_, b_ = franja[..., 0], franja[..., 1], franja[..., 2]
        piel = (r_ > 170) & (g_ > 105) & (g_ < 225) & (b_ > 70) & (b_ < 205) & (r_ > g_) & (g_ > b_ - 15) & ((r_ - b_) > 35)
        if piel.mean() < 0.08:
            continue
        # metal neutro/frío (no crema, no naranja): descarta hocicos, dientes y vendas
        medio = a[sl][..., :3][comp].mean(0)
        if medio[0] - medio[2] > 14 or medio[2] - medio[0] > 40:
            continue
        # la diadema es tela oscura: debe haber tela oscura a ambos lados de la placa
        pad = max(3, int(w * 0.5))
        lado_izq = a[sl[0], max(0, x0 - pad):x0, :3].mean(-1) if x0 > 0 else np.zeros((1, 1))
        lado_der = a[sl[0], x1:x1 + pad, :3].mean(-1)
        if lado_izq.size == 0 or lado_der.size == 0 or (lado_izq < 90).mean() < 0.30 or (lado_der < 90).mean() < 0.30:
            continue
        candidatas.append((sl[0].start, sl, comp, llena, zona, interior))
    if not candidatas:
        return im, False
    _, sl, comp, llena, zona, interior = min(candidatas, key=lambda c: c[0])      # la placa más alta
    color = np.median(a[sl][..., :3][comp & ~zona], axis=0)
    salida = np.asarray(im).copy()
    destino = salida[sl]
    borrar = ndi.binary_dilation(zona & ndi.binary_dilation(interior, iterations=1), iterations=1) & llena
    for c in range(3):
        destino[..., c][borrar] = int(color[c])
    destino[..., 3][borrar] = 255
    return Image.fromarray(salida, 'RGBA'), True


def principal():
    cambiadas, png_cambiados, revisadas = [], [], 0
    for base, dirs, files in os.walk(os.path.join(RAIZ, 'assets')):
        dirs[:] = [d for d in dirs if d not in OMITIR]
        for f in sorted(files):
            if not f.lower().endswith(('.png', '.webp')):
                continue
            ruta = os.path.join(base, f)
            rel = os.path.relpath(ruta, RAIZ).replace(os.sep, '/')
            if not any(k in rel.lower() for k in ('sakura', '/heroe', 'retrato', 'vehiculos')):
                continue                       # solo arte de la heroína (evita islas, urnas y otros objetos plateados)
            if f.lower().endswith('.webp') and os.path.exists(ruta[:-5] + '.png'):
                continue                       # el WebP se regenera desde su PNG
            try:
                im = Image.open(ruta); im.load()
            except Exception:
                continue
            revisadas += 1
            nueva, cambio = procesar(im)
            if not cambio:
                continue
            cambiadas.append(rel)
            if APLICAR:
                if f.lower().endswith('.png'):
                    nueva.save(ruta, optimize=True)
                    png_cambiados.append(rel)
                    w = ruta[:-4] + '.webp'
                    if os.path.exists(w):      # reemplaza el WebP con peso parecido al que tenía
                        viejo = os.path.getsize(w)
                        for q in (94, 92, 90, 88, 85, 82, 80):
                            buf = io.BytesIO(); nueva.save(buf, 'WEBP', quality=q, alpha_quality=100, method=4)
                            if len(buf.getvalue()) <= viejo * 1.04:
                                break
                        open(w, 'wb').write(buf.getvalue())
                else:
                    nueva.save(ruta, 'WEBP', lossless=True, quality=100, method=4)
    print('Imágenes revisadas:', revisadas, '· con placa y símbolo:', len(cambiadas))
    if APLICAR and png_cambiados:
        subprocess.run([sys.executable, os.path.join(RAIZ, 'tools', 'convertir_webp.py'), '--solo-mapa'], cwd=RAIZ, check=False)
    elif not APLICAR:
        for r in cambiadas[:15]:
            print('  ', r)
        print('(modo informe: usa --aplicar para modificar)')


if __name__ == '__main__':
    principal()
