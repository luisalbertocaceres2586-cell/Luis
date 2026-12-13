#!/usr/bin/env python3
"""
Recorta las 5 hojas de arte de INTERFAZ (intro · selector de personaje · menú) en sprites sueltos.

Uso:   python3 tools/procesar_hojas_ui.py  <carpeta con hoja1.png … hoja5.png>  [--salida assets/ui-2026]
Salida: <salida>/<hoja>/<nombre>.webp  +  <salida>/manifest.json  +  <salida>/_vista_previa.png

· Los nombres salen de docs/arte-ui/hojas.json (orden de lectura: de izquierda a derecha y de arriba abajo).
· Acepta transparencia REAL, fondo MAGENTA (#FF00FF) o un fondo plano/de cuadros (blanco, gris, negro…):
  si el fondo no es transparente se quita solo lo que está conectado con el borde de la imagen.
· Separa los sprites por agrupación de píxeles (no depende de que la cuadrícula sea exacta).
· Si no encuentra exactamente 10 sprites por hoja, lo dice y no inventa nada.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NOMBRES = os.path.join(ROOT, 'docs', 'arte-ui', 'hojas.json')
ESPERADOS = 10


def cargar(ruta):
    return np.array(Image.open(ruta).convert('RGBA'))


def tiene_alfa_real(a):
    return (a[..., 3] < 250).mean() > 0.02


def es_magenta(c):
    return c[0] > 200 and c[2] > 200 and c[1] < 90


def quitar_fondo(a, tol=34):
    """Devuelve RGBA con el fondo transparente. Quita solo lo conectado con el borde."""
    h, w = a.shape[:2]
    rgb = a[..., :3].astype(np.int32)
    borde = np.concatenate([rgb[0], rgb[-1], rgb[:, 0], rgb[:, -1]])
    # colores de fondo: los más frecuentes del borde (cuadros = 2 colores; plano = 1)
    cuant = (borde // 8) * 8
    vals, cuentas = np.unique(cuant, axis=0, return_counts=True)
    orden = np.argsort(-cuentas)
    candidatos = [vals[i] + 4 for i in orden[:4] if cuentas[i] > 0.04 * len(borde)]
    if not candidatos:
        candidatos = [vals[orden[0]] + 4]
    if any(es_magenta(c) for c in candidatos):                  # magenta: se quita en toda la imagen con bordes suaves
        M = np.array([255, 0, 255], np.float32)
        d = np.sqrt(((a[..., :3].astype(np.float32) - M) ** 2).sum(-1))
        alfa = np.clip((d - 55.0) / (125.0 - 55.0), 0, 1)
        out = a.copy().astype(np.float32)
        parcial = (alfa > 0) & (alfa < 1)
        al = alfa[..., None]
        with np.errstate(divide='ignore', invalid='ignore'):
            des = (out[..., :3] - (1 - al) * M) / np.maximum(al, 1e-3)
        out[..., :3][parcial] = np.clip(des[parcial], 0, 255)
        out[..., 3] = alfa * 255
        out[alfa == 0, :3] = 0
        return out.astype(np.uint8)
    cerca = np.zeros((h, w), bool)
    for c in candidatos:
        cerca |= (np.abs(rgb - c).max(-1) <= tol)
    etiquetas, n = ndi.label(cerca)
    tocan = set(np.unique(np.concatenate([etiquetas[0], etiquetas[-1], etiquetas[:, 0], etiquetas[:, -1]]))) - {0}
    fondo = np.isin(etiquetas, list(tocan))
    fondo = ndi.binary_dilation(fondo, iterations=1) & cerca | fondo   # 1 px de borde para no dejar halo
    out = a.copy()
    out[fondo, 3] = 0
    out[fondo, :3] = 0
    return out


def fondo_negro(a):
    borde = np.concatenate([a[0, :, :3], a[-1, :, :3], a[:, 0, :3], a[:, -1, :3]]).astype(int)
    return borde.max(-1).mean() < 28


def quitar_aditivo(a):
    """Efectos de luz sobre negro: la luminosidad pasa a ser la opacidad (se ven bien con mezcla normal o aditiva)."""
    rgb = a[..., :3].astype(np.float32)
    alfa = np.clip(rgb.max(-1) * 1.15 - 6, 0, 255)
    with np.errstate(divide='ignore', invalid='ignore'):
        col = np.clip(rgb / np.maximum(alfa[..., None] / 255.0, 1e-3), 0, 255)
    col[alfa < 1] = 0
    return np.dstack([col, alfa]).astype(np.uint8)


def separar(alfa, esperados=ESPERADOS):
    """Agrupa píxeles opacos en sprites. Prueba separaciones crecientes hasta dar con el número esperado."""
    mascara = alfa > 20
    area_min = mascara.size * 0.0012
    mejor = None
    for it in (3, 6, 10, 16, 24, 34, 48, 64, 90):
        et, n = ndi.label(ndi.binary_dilation(mascara, iterations=it))
        cajas = []
        for i, sl in enumerate(ndi.find_objects(et), start=1):
            if sl is None:
                continue
            real = mascara[sl] & (et[sl] == i)
            if real.sum() >= area_min:
                cajas.append(sl)
        if mejor is None or abs(len(cajas) - esperados) < abs(len(mejor) - esperados):
            mejor = cajas
        if len(cajas) == esperados:
            return cajas
    return mejor


def orden_lectura(cajas):
    centros = [((s[0].start + s[0].stop) / 2, (s[1].start + s[1].stop) / 2, s) for s in cajas]
    alto = np.median([s[0].stop - s[0].start for s in cajas])
    centros.sort(key=lambda t: t[0])
    filas, actual = [], [centros[0]]
    for c in centros[1:]:
        if abs(c[0] - np.mean([x[0] for x in actual])) <= alto * 0.6:
            actual.append(c)
        else:
            filas.append(actual); actual = [c]
    filas.append(actual)
    res = []
    for f in filas:
        res += [x[2] for x in sorted(f, key=lambda t: t[1])]
    return res


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if not args:
        print(__doc__); sys.exit(1)
    carpeta = args[0]
    salida = os.path.join(ROOT, 'assets', 'ui-2026')
    if '--salida' in sys.argv:
        salida = os.path.abspath(sys.argv[sys.argv.index('--salida') + 1])
    config = json.load(open(NOMBRES, encoding='utf-8'))
    manifest, problemas, miniaturas = {}, [], []
    for hoja, cfg in config.items():
        lista = cfg['nombres']
        ruta = next((os.path.join(carpeta, hoja + e) for e in ('.png', '.webp', '.jpg', '.jpeg') if os.path.exists(os.path.join(carpeta, hoja + e))), None)
        if not ruta:
            problemas.append(f'{hoja}: no encontré {hoja}.png en {carpeta}'); continue
        a = cargar(ruta)
        modo = 'alfa real' if tiene_alfa_real(a) else 'fondo quitado'
        if modo == 'fondo quitado':
            a = quitar_aditivo(a) if cfg.get('modo') == 'aditivo' and fondo_negro(a) else quitar_fondo(a)
        cajas = separar(a[..., 3])
        if len(cajas) != len(lista):
            problemas.append(f'{hoja}: encontré {len(cajas)} sprites y esperaba {len(lista)} (¿se tocan o falta alguno?)')
            if not cajas:
                continue
        cajas = orden_lectura(cajas)
        os.makedirs(os.path.join(salida, hoja), exist_ok=True)
        manifest[hoja] = {}
        for nombre, sl in zip(lista, cajas):
            y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
            p = 6
            y0, x0 = max(0, y0 - p), max(0, x0 - p); y1, x1 = min(a.shape[0], y1 + p), min(a.shape[1], x1 + p)
            im = Image.fromarray(a[y0:y1, x0:x1])
            im.save(os.path.join(salida, hoja, nombre + '.webp'), quality=92, method=6, lossless=False, exact=True)
            manifest[hoja][nombre] = {'w': im.width, 'h': im.height}
            miniaturas.append((hoja, nombre, im))
        print(f'✓ {hoja}: {len(cajas)} sprites ({modo})')
    json.dump(manifest, open(os.path.join(salida, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    if miniaturas:                                              # hoja de contacto para comprobar nombres y orden de un vistazo
        cel, cols = 220, 10
        filas = (len(miniaturas) + cols - 1) // cols
        v = Image.new('RGBA', (cols * cel, filas * cel), (16, 14, 40, 255))
        for i, (_, _, im) in enumerate(miniaturas):
            t = im.copy(); t.thumbnail((cel - 16, cel - 16))
            v.alpha_composite(t, ((i % cols) * cel + (cel - t.width) // 2, (i // cols) * cel + (cel - t.height) // 2))
        v.convert('RGB').save(os.path.join(salida, '_vista_previa.png'))
    if problemas:
        print('\n⚠ Revisar:'); [print('  -', p) for p in problemas]; sys.exit(2)
    print(f'\nListo: {sum(len(v) for v in manifest.values())} sprites en {salida}')


if __name__ == '__main__':
    main()
