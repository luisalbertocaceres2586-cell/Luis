#!/usr/bin/env python3
"""Corta las hojas de Sakura (8 cuadros, cuadrícula 4x2) en cuadros PNG y los registra en el manifest.

Uso:  python3 tools/procesar_sakura_direcciones.py            (usa assets/_originales/sakura_persp/)
Salida: assets/characters/sakura_persp/<prefijo>_01..08.png  +  animaciones nuevas en manifest.js
Después:  borra los .webp viejos de esos cuadros, ejecuta  python3 tools/convertir_webp.py  y  python3 tools/generar_indice_sakura.py

Qué hace con cada hoja:
  1. Limpia el alfa: lo casi transparente (ruido del generador) pasa a 0 y lo casi opaco a 255.
  2. Separa los 8 cuadros por agrupación de manchas (no depende de que la cuadrícula sea exacta) y descarta motas sueltas.
  3. Recorta cada cuadro y lo escala con un factor COMÚN por hoja (así no cambia de tamaño entre cuadros) hasta el alto de
     referencia de la carrera de lado (REF_H).
  4. Guarda cada cuadro al 70 % (RES) para ahorrar memoria: las medidas del manifest (w, h, ax, ay) quedan en px de referencia,
     así que el juego los dibuja del mismo tamaño y la imagen se estira sola. El campo "res" de la animación indica ese factor.
  5. Calcula el ancla (ax, ay) = centro de los pies y suelas:
       · hojas de carrera: el MISMO punto de registro para los 8 cuadros (mediana en coordenadas de la celda), así el cuerpo
         no "tiembla" y los cuadros con el pie en alto quedan más arriba, como en la hoja original;
       · hoja de salto: ancla por cuadro (están en el aire).
Para sumar una hoja nueva: agrega una entrada a HOJAS, copia el PNG a _originales/ y vuelve a ejecutar.
Requiere: Pillow, numpy, scipy.
"""
import json, os, re
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARPETA = os.path.join(RAIZ, 'assets', 'characters', 'sakura_persp')
ORIG = os.path.join(RAIZ, 'assets', '_originales', 'sakura_persp')
REF_H = 484          # alto mediano de los cuadros de run_lado (mismo tamaño en pantalla en todas las direcciones)
COLS, FILAS = 4, 2
PAD = 4
RES = 0.70           # resolución de los archivos guardados respecto a las medidas de referencia del manifest

# archivo original, prefijo de los cuadros, nombre de la animación, fps, bucle, tipo de ancla, hoja que fija la escala
HOJAS = [
    dict(src='hoja_correr_espalda.png',          pref='run_espalda',          anim='correr_espalda',          fps=12, loop=True,  ancla='suelo'),
    dict(src='hoja_correr_frente.png',           pref='run_frente',           anim='correr_frente',           fps=12, loop=True,  ancla='suelo'),
    dict(src='hoja_correr_diag_espalda_der.png', pref='run_diag_espalda_der', anim='correr_diag_espalda_der', fps=12, loop=True,  ancla='suelo'),
    dict(src='hoja_correr_diag_frente_der.png',  pref='run_diag_frente_der',  anim='correr_diag_frente_der',  fps=12, loop=True,  ancla='suelo'),
    dict(src='hoja_salto_frente.png',            pref='salto_frente',         anim='salto_frente',            fps=12, loop=False, ancla='aire', escala_de='run_diag_frente_der'),
]


def limpiar(a):
    """Alfa sin ruido: <24 → 0, ≥244 → 255; el color de lo invisible se pone a 0."""
    al = a[..., 3].copy()
    al[al < 24] = 0
    al[al >= 244] = 255
    a = a.copy(); a[..., 3] = al
    a[al == 0, :3] = 0
    return a


def separar(a):
    """Devuelve 8 máscaras (una por celda) con las manchas reales de cada cuadro."""
    H, W = a.shape[:2]
    m = a[..., 3] > 0
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=4), structure=np.ones((3, 3)))
    lab = lab * m                                    # etiquetas solo sobre píxeles reales
    celdas = [np.zeros((H, W), bool) for _ in range(COLS * FILAS)]
    for i in range(1, n + 1):
        mk = lab == i
        if int(mk.sum()) < 600:                      # mota suelta
            continue
        ys, xs = np.nonzero(mk)
        c = min(COLS - 1, int(xs.mean() // (W / COLS))) + COLS * min(FILAS - 1, int(ys.mean() // (H / FILAS)))
        celdas[c] |= mk
    return celdas, (W / COLS, H / FILAS)


def recortar(a, mk):
    ys, xs = np.nonzero(mk)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    sub = a[y0:y1, x0:x1].copy()
    sub[~mk[y0:y1, x0:x1]] = 0
    return sub, (x0, y0, x1, y1)


def banda_pies(sub, frac=0.18):
    """Centro horizontal de los pies (parte baja del dibujo) en px del recorte."""
    h = sub.shape[0]; al = sub[..., 3] > 128
    ys, xs = np.nonzero(al[int(h * (1 - frac)):])
    return float(xs.mean()) if len(xs) else sub.shape[1] / 2


def banda_cuerpo(sub, frac=0.4):
    h = sub.shape[0]; al = sub[..., 3] > 128
    ys, xs = np.nonzero(al[int(h * (1 - frac)):])
    return float(xs.mean()) if len(xs) else sub.shape[1] / 2


def escalar(img, f):
    """Reescala RGBA en premultiplicado (sin halos)."""
    im = Image.fromarray(img, 'RGBA').convert('RGBa')
    w, h = max(1, round(img.shape[1] * f)), max(1, round(img.shape[0] * f))
    return np.array(im.resize((w, h), Image.LANCZOS).convert('RGBA'))


def procesar():
    man_path = os.path.join(CARPETA, 'manifest.js')
    txt = open(man_path, encoding='utf-8').read()
    M = json.loads(re.search(r'r\.SAKURA_PERSP_MANIFEST=(\{.*\});\}\)', txt, re.S).group(1))
    escalas, informe = {}, []
    for H_ in HOJAS:
        a = limpiar(np.array(Image.open(os.path.join(ORIG, H_['src'])).convert('RGBA')))
        celdas, (cw, ch) = separar(a)
        assert all(c.any() for c in celdas), 'faltan cuadros en ' + H_['src']
        recs = [recortar(a, c) for c in celdas]
        f = escalas[H_['escala_de']] if 'escala_de' in H_ else REF_H / float(np.median([r[0].shape[0] for r in recs]))
        escalas[H_['pref']] = f
        regs = []                                    # registro común (coordenadas de celda) para las hojas de carrera
        for i, (sub, (x0, y0, x1, y1)) in enumerate(recs):
            regs.append(((x0 - (i % COLS) * cw) + banda_pies(sub), y1 - (i // COLS) * ch))
        ax_reg = float(np.median([r[0] for r in regs])); ay_reg = float(np.median([r[1] for r in regs]))
        frames = []
        for i, (sub, (x0, y0, x1, y1)) in enumerate(recs):
            cx0, cy0 = (i % COLS) * cw, (i // COLS) * ch
            h0, w0 = sub.shape[:2]
            lienzo = np.zeros((h0 + 2 * PAD, w0 + 2 * PAD, 4), np.uint8); lienzo[PAD:PAD + h0, PAD:PAD + w0] = sub
            if H_['ancla'] == 'suelo':
                ax, ay = ax_reg - (x0 - cx0) + PAD, ay_reg - (y0 - cy0) + PAD
            else:
                ax, ay = banda_cuerpo(sub) + PAD, h0 + PAD
            ref = escalar(lienzo, f)                 # tamaño de referencia (el que describe el manifest)
            chico = escalar(ref, RES)                # lo que se guarda en disco
            nombre = '%s_%02d.png' % (H_['pref'], i + 1)
            Image.fromarray(chico, 'RGBA').save(os.path.join(CARPETA, nombre), optimize=True)
            frames.append({'file': nombre, 'w': int(ref.shape[1]), 'h': int(ref.shape[0]),
                           'ax': int(round(ax * f)), 'ay': int(round(ay * f))})
        M['animations'][H_['anim']] = {'fps': H_['fps'], 'loop': H_['loop'], 'res': RES, 'frames': frames}
        informe.append('%-24s escala %.3f  alto ref %d–%d  registro (%d, %d)' % (H_['anim'], f, min(x['h'] for x in frames), max(x['h'] for x in frames), round(ax_reg * f), round(ay_reg * f)))
    cab = re.match(r'(.*?)\(function\(r\)\{', txt, re.S).group(1)
    cab = re.sub(r'animations: .*?\n(   w, h, ax, ay.*?\n)?', 'animations: run_lado · giro · salto · kunai · carriles · acciones · correr_espalda, correr_frente, correr_diag_espalda_der, correr_diag_frente_der (8 cuadros c/u; las diagonales izquierdas = las derechas volteadas) · salto_frente (8 cuadros). views = frente, 3/4 y espalda.\n   w, h, ax, ay están en px de referencia (alto 492); las animaciones con "res" (0.7) tienen los archivos reducidos a ese factor para ahorrar memoria: se dibujan del mismo tamaño.\n', cab, count=1, flags=re.S)
    salida = cab + '(function(r){r.SAKURA_PERSP_MANIFEST=' + json.dumps(M, ensure_ascii=False, separators=(',', ':')) + ';})(typeof window!=="undefined"?window:globalThis);\n'
    open(man_path, 'w', encoding='utf-8').write(salida)
    print('\n'.join(informe))


if __name__ == '__main__':
    procesar()
