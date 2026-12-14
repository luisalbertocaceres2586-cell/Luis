#!/usr/bin/env python3
"""Recorta las hojas de destrucción del Nivel 1 (5 columnas x 2 filas = 10 fotogramas) en imágenes sueltas.
Uso:  python3 tools/n1_recortar_destruccion.py            (lee assets/nivel1/destruccion/_hojas_originales/*.png)
Genera, por objeto:  assets/nivel1/destruccion/<id>/<id>_01.png … _10.png  (+ .webp)  y destruccion.json con el ancla de cada cuadro.
Ancla = (ax, ay): punto de apoyo en el suelo (centro horizontal y base del cuerpo principal) dentro del recorte; el motor lo usa para que
los 10 cuadros queden siempre pegados al mismo suelo aunque cada recorte mida distinto."""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
BASE = os.path.join(RAIZ, 'assets', 'nivel1', 'destruccion')
HOJAS = os.path.join(BASE, '_hojas_originales')
COLS, FILAS = 5, 2

def quitar_cuadros(im):
    """La hoja de la valla de bambú trae el 'fondo transparente' dibujado (cuadros blancos y grises): lo vuelve transparente de verdad."""
    a = np.array(im.convert('RGB')).astype(int); mx = a.max(2); mn = a.min(2)
    fondo = ((mx - mn) < 12) & (mn >= 200)
    lab, n = ndi.label(fondo)                       # solo lo que toca el borde o los huecos grandes: no toca brillos pequeños dentro del objeto
    tam = ndi.sum(fondo, lab, range(1, n + 1)); grande = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t > 60])
    fondo = grande
    borde = ndi.binary_dilation(fondo, iterations=2) & ~fondo      # halo claro pegado al contorno oscuro
    halo = borde & ((mx - mn) < 22) & (mn >= 150)
    fondo = fondo | halo
    alpha = np.where(fondo, 0, 255).astype(np.uint8)
    alpha = ndi.gaussian_filter(alpha.astype(float), .6).clip(0, 255).astype(np.uint8)
    alpha[fondo] = 0
    out = np.dstack([np.array(im.convert('RGB')), alpha]); return Image.fromarray(out, 'RGBA')

def limpiar(im):
    """Las hojas de ChatGPT traen una neblina casi invisible (alfa bajo) entre los objetos: se borra para que no agrande los recortes."""
    a = np.array(im); fuerte = a[..., 3] > 100
    lab, n = ndi.label(fuerte); tam = ndi.sum(fuerte, lab, range(1, n + 1))
    fuerte = np.isin(lab, [i + 1 for i, t in enumerate(tam) if t >= 14])          # fuera motas sueltas
    cerca = ndi.binary_dilation(fuerte, iterations=3)
    a[..., 3] = np.where(cerca, a[..., 3], 0); return Image.fromarray(a, 'RGBA')

def cuadros(im):
    a = np.array(im.getchannel('A')); H, W = a.shape; m = a > 60
    lab, n = ndi.label(ndi.binary_dilation(m, iterations=2))
    comps = []
    for i in range(1, n + 1):
        mk = (lab == i) & m; ys, xs = np.nonzero(mk)
        if len(ys) < 14: continue
        comps.append(dict(m=mk, area=len(ys), cx=xs.mean(), cy=ys.mean(), bb=(xs.min(), xs.max(), ys.min(), ys.max())))
    celda = lambda cx, cy: (int(min(FILAS - 1, cy // (H / FILAS))), int(min(COLS - 1, cx // (W / COLS))))
    grandes = [c for c in comps if c['area'] >= 1200]; pequenas = [c for c in comps if c['area'] < 1200]
    res = {}
    for c in grandes: res.setdefault(celda(c['cx'], c['cy']), []).append(c)
    for c in pequenas:   # astillas y trozos sueltos: van con el cuadro de su celda; si esa celda no tiene cuerpo, con el cuerpo más cercano
        ce = celda(c['cx'], c['cy'])
        if ce in res: res[ce].append(c); continue
        mejor, d = None, 1e9
        for g in grandes:
            x0, x1, y0, y1 = g['bb']; dx = max(x0 - c['cx'], 0, c['cx'] - x1); dy = max(y0 - c['cy'], 0, c['cy'] - y1); dd = dx * dx + dy * dy
            if dd < d: d, mejor = dd, g
        if mejor is not None and d < 140 ** 2: res[celda(mejor['cx'], mejor['cy'])].append(c)
    out = []
    for r in range(FILAS):
        for k in range(COLS):
            cs = res.get((r, k), [])
            if not cs: out.append(None); continue
            mayor = max(c['area'] for c in cs); union = np.zeros_like(m); cuerpo = np.zeros_like(m)
            for c in cs:
                union |= c['m']
                if c['area'] >= mayor * .04: cuerpo |= c['m']
            ys, xs = np.nonzero(union); x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
            cy_, cx_ = np.nonzero(cuerpo)
            out.append(dict(caja=(max(0, x0 - 2), max(0, y0 - 2), min(W, x1 + 2), min(H, y1 + 2)), ax=float((cx_.min() + cx_.max() + 1) / 2), ay=float(cy_.max() + 1)))
    return out

def main():
    cfg = json.load(open(os.path.join(HOJAS, 'hojas.json'), encoding='utf-8'))
    man = {}
    for oid, d in cfg.items():
        im = Image.open(os.path.join(HOJAS, d['hoja'])).convert('RGBA')
        if d.get('quitar_cuadros'): im = quitar_cuadros(im)
        im = limpiar(im); cs = cuadros(im); carp = os.path.join(BASE, oid); os.makedirs(carp, exist_ok=True)
        fr = []
        for k, c in enumerate(cs):
            if c is None: print('FALTA cuadro', oid, k + 1); continue
            x0, y0, x1, y1 = c['caja']; rec = im.crop((x0, y0, x1, y1)); nom = '%s_%02d' % (oid, k + 1)
            rec.save(os.path.join(carp, nom + '.png'), optimize=True); rec.save(os.path.join(carp, nom + '.webp'), quality=92, method=6)
            fr.append(dict(f=nom, w=rec.width, h=rec.height, ax=round(c['ax'] - x0, 1), ay=round(c['ay'] - y0, 1)))
        man[oid] = fr; print(oid, len(fr), 'cuadros')
    json.dump(man, open(os.path.join(BASE, '_cuadros.json'), 'w'), indent=1)

if __name__ == '__main__' and '--meta' not in sys.argv: main()


# ======================================================================================================
#  Paso 2: capas animadas (rueda y farol de las carretas), luces y destruccion.json  →  python3 tools/n1_recortar_destruccion.py --meta
# ======================================================================================================
import cv2

META = {
 'carreta_a': dict(nombre='Carreta de madera (dorada)', tipo='carreta', golpes=9, ancho=190, rueda=dict(hx=218, hy=198, rx=31, ry=44), farol=True, farol_caja=[40, 58, 100, 130],
   desc='Carreta japonesa de mercader, vista 3/4: techo de tablones atados con cuerda, caja de madera, dos sacos de arroz, barril, rueda grande de 12 radios y farol de papel naranja colgando a la izquierda. Es la misma de decorado/carreta_madera.png.',
   uso='Nivel 1: carreta empujable (muro alto y acertijo «Empuja la carreta»). Sirve en cualquier nivel de mercado, aldea o camino.'),
 'carreta_b': dict(nombre='Carreta de madera (oscura)', tipo='carreta', golpes=9, ancho=190, rueda=dict(hx=205, hy=215, rx=38, ry=47), farol=True, farol_caja=[28, 70, 80, 142],
   desc='Variante oscura y desgastada de la carreta: techo grande de tablones, un saco claro, barril, rueda de hierro con 12 radios y farolillo rojo a la izquierda.',
   uso='Nivel 1: segunda apariencia de la carreta (se alterna con la dorada). Buena para cuevas, noche o ambientes sombríos.'),
 'caja_madera': dict(nombre='Caja de madera reforzada', tipo='caja', golpes=5, ancho=110,
   desc='Caja de madera con esquinas de metal, cuerda con nudo al frente y musgo arriba. Se parte tablón a tablón hasta quedar en astillas, cuerda y una esquina de hierro.',
   uso='Nivel 1: cajas de los retos de ingenio (se empujan sobre las placas). Útil para cualquier nivel con cajas rompibles o botín.'),
 'valla_aspa': dict(nombre='Valla de madera con amarres en aspa', tipo='decorado', golpes=6, ancho=190, mec='valla',
   desc='Valla de dos postes con dos travesaños y cuerdas cruzadas en aspa, con pasto y piedritas en la base.',
   uso='Nivel 1: decorado «valla» (variante A). Cualquier nivel de bosque, aldea o camino.'),
 'valla_bambu': dict(nombre='Valla de postes y estacas con base de piedra', tipo='decorado', golpes=6, ancho=170, mec='valla',
   desc='Cerca robusta de postes gruesos y estacas de bambú entre dos travesaños atornillados, sobre una base de piedras con musgo.',
   uso='Nivel 1: decorado «valla» (variante B). Corrales, puertas de aldea, límites de camino.'),
 'cartel_flecha_a': dict(nombre='Cartel flecha con enredadera (A)', tipo='decorado', golpes=5, ancho=108, mec='cartel',
   desc='Poste de madera con una tabla en forma de flecha hacia la derecha, atada con tornillo y enredadera de hojas verdes; piedra y pasto en la base.',
   uso='Nivel 1: decorado «cartel» (el que muestra los avisos). Señalización en cualquier nivel.'),
 'cartel_flecha_b': dict(nombre='Cartel flecha con cuerda y hiedra (B)', tipo='decorado', golpes=5, ancho=108, mec='cartel',
   desc='Poste con flecha de madera atada con cuerda gruesa e hiedra enrollada; base de piedras con musgo.',
   uso='Nivel 1: decorado «cartel» (variante B).'),
 'farol_templo_a': dict(nombre='Farol de templo de tejas azules', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 190, 90],
   desc='Farol de poste con tejadillo de tejas azul oscuro y remate dorado, caja de luz con paneles de papel encendidos y base de piedras con musgo.',
   uso='Nivel 1: farol del templo (luz real que se apaga al romperse). Senderos de templo, jardines, noche.'),
 'farol_templo_b': dict(nombre='Farol de templo de tejas azules (luz intensa)', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 190, 90],
   desc='Igual que el farol de tejas azules pero con una llama más viva y cuerpo de madera más labrado.',
   uso='Variante del farol de templo para alternar.'),
 'farol_templo_flor': dict(nombre='Farol de templo con flor de cerezo', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 170, 80],
   desc='Farol de madera con tejadillo oscuro y un emblema de flor de cerezo rojo en el papel; base de piedra con musgo.',
   uso='Nivel 1 (zona de templo) y niveles de Sakura.'),
 'farol_papel_colgante': dict(nombre='Farol de papel colgante con flor de cerezo', tipo='farol_colgante', golpes=5, ancho=90,
   desc='Farol de papel naranja con flor de cerezo y borla roja que cuelga de un brazo de madera atado con cuerda; se rasga, se desarma y cae.',
   uso='Guardado para otros niveles (posadas, cuevas con faroles, aldeas). No se usa aún en el Nivel 1.')
}

def mascara_luz(a, modo='farol'):
    R, G, B, A = [a[..., i].astype(int) for i in range(4)]
    papel = (A > 200) & (R > 200) & (G < .62 * R) & (B < 110)                 # papel rojo-naranja del farol
    nucleo = (A > 200) & (R > 243) & (G > 185) & (B < 175) & ((R - B) > 70)    # centro amarillo de la llama
    return papel | nucleo

def luz_de(rec, caja=None):
    a = np.array(rec).astype(int); m = mascara_luz(a)
    if caja: x0, y0, x1, y1 = caja; z = np.zeros_like(m); z[y0:y1, x0:x1] = True; m &= z
    n = int(m.sum())
    if n < 40: return None
    ys, xs = np.nonzero(m); return dict(x=round(float(xs.mean()), 1), y=round(float(ys.mean()), 1), r=round(float(np.sqrt(n / np.pi)), 1), n=n)

def capas_carrera(oid, d, frames):
    """Rueda y farol de la carreta por separado (cuadros 1-5): base sin rueda ni farol + disco de la rueda + farol."""
    out = {}; C = os.path.join(BASE, oid); r = d['rueda']
    f0 = np.array(Image.open(os.path.join(C, frames[0]['f'] + '.png')).convert('RGBA'))
    hx, hy, rx, ry = r['hx'], r['hy'], r['rx'], r['ry']
    # plantilla del disco (cuadro 1) para ubicar la rueda en los demás cuadros
    pl = cv2.cvtColor(f0[hy - ry:hy + ry, hx - rx:hx + rx, :3], cv2.COLOR_RGB2GRAY)
    pos = [(hx, hy, 1.0)]
    for k in range(1, 5):
        g = np.array(Image.open(os.path.join(C, frames[k]['f'] + '.png')).convert('RGBA'))
        gg = cv2.cvtColor(g[..., :3], cv2.COLOR_RGB2GRAY); res = cv2.matchTemplate(gg, pl, cv2.TM_CCOEFF_NORMED); _, mx, _, loc = cv2.minMaxLoc(res)
        pos.append((loc[0] + rx, loc[1] + ry, float(mx)))
    for k in range(5):
        fr = frames[k]; g = np.array(Image.open(os.path.join(C, fr['f'] + '.png')).convert('RGBA')); h, w = g.shape[:2]
        cx_, cy_, sc = pos[k]; cx_, cy_ = int(cx_), int(cy_)
        if sc < .45: print('  %s cuadro %d: rueda no localizada (%.2f), queda quieta' % (oid, k + 1, sc)); continue
        yy, xx = np.mgrid[0:h, 0:w]; ell = ((xx - cx_) / rx) ** 2 + ((yy - cy_) / ry) ** 2 <= 1
        base = g.copy(); patch = g.copy(); patch[~ell, 3] = 0; base[ell, 3] = 0
        # farol: lo brillante + su contorno
        lf = None
        if d.get('farol') and k <= 3:
            bx0_, by0_, bx1_, by1_ = d['farol_caja']; z = np.zeros(g.shape[:2], bool); z[by0_:by1_, bx0_:bx1_] = True
            br = mascara_luz(g) & z; lab, n = ndi.label(ndi.binary_dilation(br, iterations=2))
            if n:
                tam = ndi.sum(br, lab, range(1, n + 1)); i = int(np.argmax(tam)) + 1
                comp = ndi.binary_dilation(lab == i, iterations=6) & (g[..., 3] > 30) & ndi.binary_dilation(z, iterations=4)
                ys, xs = np.nonzero(comp)
                if len(ys) > 300 and xs.max() - xs.min() < 80:
                    pm = patch.copy(); pm[..., 3] = np.where(comp, g[..., 3], 0); base[comp, 3] = 0
                    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
                    farol = Image.fromarray(pm[y0:y1, x0:x1], 'RGBA'); farol.save(os.path.join(C, fr['f'] + '_farol.png')); farol.save(os.path.join(C, fr['f'] + '_farol.webp'), quality=92)
                    lf = dict(x=int(x0), y=int(y0), w=int(x1 - x0), h=int(y1 - y0), px=round((x0 + x1) / 2 - x0, 1), py=2.0)
                    patch[comp, 3] = 0   # el farol no va dentro del disco
        Image.fromarray(base, 'RGBA').save(os.path.join(C, fr['f'] + '_base.png')); Image.fromarray(base, 'RGBA').save(os.path.join(C, fr['f'] + '_base.webp'), quality=92)
        bx0, by0 = max(0, cx_ - rx), max(0, cy_ - ry); disco = Image.fromarray(patch[by0:cy_ + ry, bx0:cx_ + rx], 'RGBA')
        disco.save(os.path.join(C, fr['f'] + '_rueda.png')); disco.save(os.path.join(C, fr['f'] + '_rueda.webp'), quality=92)
        out[k] = dict(rueda=dict(x=bx0, y=by0, cx=cx_ - bx0, cy=cy_ - by0, rx=rx, ry=ry, w=disco.width, h=disco.height), farol=lf)
    return out

def meta():
    cuadros_ = json.load(open(os.path.join(BASE, '_cuadros.json')))
    res = {'_nota': 'Generado por tools/n1_recortar_destruccion.py --meta. No editar a mano.', 'ruta': 'assets/nivel1/destruccion/', 'objetos': {}}
    for oid, d in META.items():
        fr = cuadros_[oid]; C = os.path.join(BASE, oid)
        for k, f in enumerate(fr):
            f['luz'] = luz_de(Image.open(os.path.join(C, f['f'] + '.png')).convert('RGBA'), d.get('farol_caja') if (d.get('farol') and k < 5) else None)
        o = {kk: vv for kk, vv in d.items() if kk not in ('rueda',)}; o['frames'] = fr
        if d.get('rueda'): o['capas'] = capas_carrera(oid, d, fr)
        res['objetos'][oid] = o; print(oid, 'ok')
    json.dump(res, open(os.path.join(BASE, 'destruccion.json'), 'w'), indent=1, ensure_ascii=False)
    # datos para el juego: con los nombres de archivo completos (la herramienta de caché sin internet los encuentra al leer este archivo)
    js = {}
    for oid, o in res['objetos'].items():
        q = {k: v for k, v in o.items() if k not in ('frames', 'capas', 'desc', 'uso', 'nombre')}
        q['base'] = res['ruta'] + oid + '/'
        q['frames'] = [dict(f=f['f'] + '.png', w=f['w'], h=f['h'], ax=f['ax'], ay=f['ay'], luz=f['luz']) for f in o['frames']]
        if 'capas' in o:
            q['capas'] = {k: dict(base=o['frames'][int(k)]['f'] + '_base.png', rueda=v['rueda'], rueda_img=o['frames'][int(k)]['f'] + '_rueda.png',
                                  farol=v['farol'], farol_img=(o['frames'][int(k)]['f'] + '_farol.png') if v['farol'] else None) for k, v in o['capas'].items()}
        js[oid] = q
    with open(os.path.join(RAIZ, 'engine', 'nivel1', 'destruccion-datos.js'), 'w', encoding='utf-8') as fh:
        fh.write('/* GENERADO por tools/n1_recortar_destruccion.py --meta — no editar a mano. Fotogramas de destrucción del Nivel 1 (ver assets/nivel1/destruccion/LEEME.md). */\n')
        fh.write('window.N1_DESTRUCCION = ' + json.dumps(js, ensure_ascii=False, separators=(',', ':')) + ';\n')

if '--meta' in sys.argv: meta()
