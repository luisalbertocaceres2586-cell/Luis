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
    solo = [x for x in sys.argv[1:] if not x.startswith('--')]   # opcional: ids a recortar (si no, todos)
    ruta_c = os.path.join(BASE, '_cuadros.json'); man = json.load(open(ruta_c)) if solo and os.path.exists(ruta_c) else {}
    for oid, d in cfg.items():
        if solo and oid not in solo: continue
        im = Image.open(os.path.join(HOJAS, d['hoja'])).convert('RGBA')
        if d.get('quitar_cuadros'): im = quitar_cuadros(im)
        im = limpiar(im); cs = cuadros(im); carp = os.path.join(BASE, oid); os.makedirs(carp, exist_ok=True)
        fr = []
        for k, c in enumerate(cs):
            if c is None: print('FALTA cuadro', oid, k + 1); continue
            x0, y0, x1, y1 = c['caja']; rec = im.crop((x0, y0, x1, y1)); nom = '%s_%02d' % (oid, k + 1)
            rec.save(os.path.join(carp, nom + '.png'), optimize=True); rec.save(os.path.join(carp, nom + '.webp'), quality=92, method=6)
            fr.append(dict(f=nom, w=rec.width, h=rec.height, ax=round(c['ax'] - x0, 1), ay=round(c['ay'] - y0, 1)))
        reducir(oid, fr); man[oid] = fr; print(oid, len(fr), 'cuadros')
    json.dump(man, open(os.path.join(BASE, '_cuadros.json'), 'w'), indent=1)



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
 'farol_templo_a': dict(usado='Sí · estatuas «kitsune» sin premio se vuelven faroles', nombre='Farol de templo de tejas azules', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 190, 90],
   desc='Farol de poste con tejadillo de tejas azul oscuro y remate dorado, caja de luz con paneles de papel encendidos y base de piedras con musgo.',
   uso='Nivel 1: farol del templo (luz real que se apaga al romperse). Senderos de templo, jardines, noche.'),
 'farol_templo_b': dict(nombre='Farol de templo de tejas azules (luz intensa)', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 190, 90],
   desc='Igual que el farol de tejas azules pero con una llama más viva y cuerpo de madera más labrado.',
   uso='Variante del farol de templo para alternar.'),
 'farol_templo_flor': dict(nombre='Farol de templo con flor de cerezo', tipo='farol', golpes=6, ancho=104, mec='farol', luz=[255, 170, 80],
   desc='Farol de madera con tejadillo oscuro y un emblema de flor de cerezo rojo en el papel; base de piedra con musgo.',
   uso='Nivel 1 (zona de templo) y niveles de Sakura.'),
 'toro_piedra_a': dict(nombre='Toro de piedra con musgo (A)', tipo='farol', golpes=7, ancho=112, mec='toro', mats='piedra', luz=[255, 200, 95], usado='Sí · decorado «toro» (conserva su premio)',
   desc='Linterna alta de piedra gris (toro japonés): techo ancho de lajas con musgo y bola arriba, caja de luz con ventanitas naranjas, cuerpo hexagonal y base de rocas con musgo y pasto.',
   uso='Nivel 1: decorado «toro» (templo y bosque). Jardines, senderos y templos de cualquier nivel.'),
 'toro_piedra_b': dict(nombre='Toro de piedra con musgo (B)', tipo='farol', golpes=7, ancho=112, mec='toro', mats='piedra', luz=[255, 200, 95], usado='Sí · decorado «toro»',
   desc='Variante con más musgo: techo de lajas grandes, bola arriba, ventanas de luz cálida, columna con grietas y base de piedras cubiertas de musgo.',
   uso='Nivel 1: decorado «toro» (variante B).'),
 'toro_piedra_c': dict(nombre='Toro de piedra desgastado (C)', tipo='farol', golpes=7, ancho=112, mec='toro', mats='piedra', luz=[255, 200, 95], usado='Sí · decorado «toro»',
   desc='Variante de piedra clara y agrietada, techo bajo con musgo, bola arriba y caja de luz de seis cristales con llama viva.',
   uso='Nivel 1: decorado «toro» (variante C).'),
 'toro_piedra_d': dict(nombre='Toro de piedra de pedestal en discos (D)', tipo='farol', golpes=7, ancho=112, mec='toro', mats='piedra', luz=[255, 200, 95], usado='Sí · decorado «toro»',
   desc='Linterna con la columna hecha de discos de piedra apilados, techo con musgo, bola arriba y cuatro cristales de luz; base de piedras redondas con pasto.',
   uso='Nivel 1: decorado «toro» (variante D).'),
 'farol_piedra': dict(nombre='Farol de piedra gris oscuro', tipo='farol', golpes=7, ancho=100, mats='piedra', luz=[255, 185, 90], usado='Sí · se suma a los faroles de templo del decorado (las estatuas «kitsune» sin premio)',
   desc='Farol pequeño de piedra gris oscura sin musgo: techo de pagoda con bola, ventana de dos cristales encendidos, cuerpo escalonado y base de tierra con pasto.',
   uso='Nivel 1 (zona de templo) y cualquier jardín. Es el mismo farol de los retos de ingenio, ahora rompible.'),
 'bambu_macolla_a': dict(nombre='Macolla de bambú con roca (A)', tipo='decorado', golpes=6, ancho=130, mec='bambu', mats='bambu', usado='Sí · decorado «bambu»',
   desc='Cuatro o cinco tallos de bambú verde con hojas anchas, una roca grande al frente y piedritas con pasto. Se corta en diagonal: caen trozos con nudos y vuelan hojas.',
   uso='Nivel 1: decorado «bambu» (bosque). Cualquier nivel de bambú.'),
 'bambu_macolla_b': dict(nombre='Macolla de bambú sobre rocas con musgo (B)', tipo='decorado', golpes=6, ancho=130, mec='bambu', mats='bambu', usado='Sí · decorado «bambu»',
   desc='Tallos gruesos con nudos dorados y hojas, sobre un montón de rocas con musgo. Los cortes dejan ver el interior hueco y claro del bambú.',
   uso='Nivel 1: decorado «bambu» (variante B).'),
 'reja_bambu': dict(nombre='Reja de bambú con sello dorado', tipo='muro', golpes=9, ancho=130, usado='No (guardada): sus 10 cuadros son de una reja baja; las rejas del Nivel 1 son muros altos de acertijo y estallan en pedazos de su propio sprite al abrirse',
   desc='Seis postes de bambú con la punta afilada, atados por tres amarres de cuerda roja con un sello dorado en rombo, sobre una base de piedra con musgo.',
   uso='Niveles donde una puerta o muro se rompa de verdad (no de acertijo), o como animación al abrirse una reja.'),
 'campana_templo': dict(nombre='Campana de templo de bronce', tipo='objeto', golpes=9, ancho=175, usado='Sí · reto del dojo «golpea la campana 3 veces»: cada golpe la abolla y agrieta (cuadros 1 a 4)',
   desc='Campana de bronce con relieves y botones, colgada de una viga de madera atada con cuerda entre dos postes sobre bases de piedra con musgo; mazo apoyado al lado.',
   uso='Dojos, templos y cuevas de otros niveles; finales donde la campana cae y se parte.'),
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


USADO_ANT = {'carreta_a': 'Sí · carreta (50 %)', 'carreta_b': 'Sí · carreta (50 %)', 'caja_madera': 'Sí · cajas de madera de los retos', 'valla_aspa': 'Sí · decorado «valla»', 'valla_bambu': 'Sí · decorado «valla»',
             'cartel_flecha_a': 'Sí · decorado «cartel»', 'cartel_flecha_b': 'Sí · decorado «cartel»', 'farol_templo_b': 'Sí · ídem', 'farol_templo_flor': 'Sí · ídem', 'farol_papel_colgante': 'No (guardado para otros niveles)'}

def escribir_leeme(objs):
    L = ["# Objetos que se destruyen poco a poco (Nivel 1)\n",
    "Cada objeto tiene **10 fotogramas**: el 01 es el objeto entero y el 10 son los restos finales. Cada golpe de espada avanza uno o varios cuadros (según los golpes que aguante), lanza astillas, sacude el objeto y suena la madera. Los recortes salen de hojas de sprites de 5 columnas × 2 filas hechas con ChatGPT (originales en `_hojas_originales/`).\n",
    "## Cómo se usan en el juego\n",
    "- `engine/nivel1/destruccion.js` (módulo `N1des`) lee `engine/nivel1/destruccion-datos.js` y dibuja el cuadro que toca. Si algo no carga, el motor dibuja los sprites de siempre.",
    "- **Carreta**: se desliza con cada golpe, la rueda (radios y buje) **gira de verdad** según lo que avanza, el cuerpo se balancea, el farol cuelga como péndulo y **alumbra** (titila y se apaga al romperse). Desde el 4.º golpe la rueda se rompe y se atasca; al 9.º no queda nada. Si hace falta para seguir (muro, acertijo de empujar), se repara con **E** (en el celular, el botón 💬).",
    "- **Cajas de madera** de los retos: 5 golpes; se reparan con E.",
    "- **Decorados** (vallas, carteles, faroles y toros de piedra, bambúes): se rompen y desaparecen (no se reparan). El **toro** conserva su premio: lo suelta el primer golpe. Los faroles y toros alumbran y su luz se apaga al romperse.",
    "- Cada cuadro trae su **ancla** (`ax`,`ay`: centro y base del cuerpo) para que los 10 queden pegados al mismo suelo aunque cada recorte mida distinto, y su **luz** (`luz`: centro y tamaño del brillo) para dibujar el resplandor.",
    "- Las carretas tienen además capas listas para animar (`*_base`, `*_rueda`, `*_farol`) en los cuadros 1–4 (la carreta oscura también en el 5): cuerpo sin rueda ni farol, disco de la rueda y farol suelto.\n",
    "- **Tamaño:** los cuadros se guardan a 1,7 × el ancho con el que se dibujan (`FACTOR` en la herramienta) para no gastar memoria de más en el celular; las hojas de `_hojas_originales/` conservan la resolución completa por si se necesita más calidad.\n",
    "## Inventario\n", "| Id | Qué es | Golpes | ¿Se usa en el Nivel 1? |", "|---|---|---|---|"]
    for k, v in objs.items(): L.append("| `%s` | **%s**. %s | %d | %s |" % (k, v['nombre'], v['desc'], v['golpes'], v.get('usado') or USADO_ANT.get(k, 'Sí')))
    L += ["\n### Dónde reutilizarlos\n"] + ["- **%s** (`%s/`): %s" % (v['nombre'], k, v['uso']) for k, v in objs.items()]
    L += ["\n## Archivos\n", "- `<id>/<id>_01.png … _10.png` (+ `.webp`): los 10 cuadros recortados, con transparencia real.", "- `<id>/<id>_NN_base|_rueda|_farol.png`: capas de la carreta.",
          "- `destruccion.json`: datos legibles (nombre, descripción, uso, golpes, cuadros, anclas, luces). `engine/nivel1/destruccion-datos.js` es la copia que lee el juego.",
          "- `_hojas_originales/`: las hojas tal como las generó ChatGPT (+ `hojas.json` con cómo recortarlas). Si una hoja trae el fondo de cuadros dibujado, el recorte se lo quita.",
          "- `_referencia/`: los dos GIF de referencia de la carreta (movimiento y destrucción), sin usar en el juego.\n",
          "## Regenerar o agregar un objeto\n", "1. Pon la hoja (5×2, fondo transparente) en `_hojas_originales/` y agrégala a `hojas.json`; agrega su ficha (`META`) en `tools/n1_recortar_destruccion.py`.",
          "2. `python3 tools/n1_recortar_destruccion.py <id>` (recorta solo ese objeto; sin id, todos) y luego `python3 tools/n1_recortar_destruccion.py --meta` (datos, luces, capas y este archivo).",
          "3. `python3 tools/convertir_webp.py --solo-mapa` y `node tools/generar_precache.js`.\n"]
    open(os.path.join(BASE, 'LEEME.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')

FACTOR = 1.7   # los cuadros se guardan a 1,7 × el ancho con el que se dibujan: nítidos hasta en pantallas 2× y sin gastar memoria de más en el celular
def reducir(oid, fr):
    """Baja el tamaño de los cuadros de un objeto (y sus anclas) si miden mucho más de lo que se dibuja. Idempotente. Devuelve True si cambió algo."""
    d = META.get(oid)
    if not d or not d.get('ancho') or not fr: return False
    w0 = fr[0]['w']; objetivo = FACTOR * d['ancho']
    if w0 <= objetivo * 1.02: return False
    e = objetivo / w0; C = os.path.join(BASE, oid)
    for f in fr:
        ruta = os.path.join(C, f['f'] + '.png'); im = Image.open(ruta).convert('RGBA')
        nw, nh = max(1, round(f['w'] * e)), max(1, round(f['h'] * e)); im = im.resize((nw, nh), Image.LANCZOS)
        im.save(ruta, optimize=True); im.save(os.path.join(C, f['f'] + '.webp'), quality=92, method=6)
        f['w'], f['h'], f['ax'], f['ay'] = nw, nh, round(f['ax'] * e, 1), round(f['ay'] * e, 1)
    print('  %s: %.0f%% (frame 1: %d → %d px de ancho)' % (oid, e * 100, w0, fr[0]['w'])); return True

def reducir_todo():
    ruta = os.path.join(BASE, '_cuadros.json'); man = json.load(open(ruta)); n = 0
    for oid, fr in man.items(): n += reducir(oid, fr)
    json.dump(man, open(ruta, 'w'), indent=1); print('reducidos:', n)

def meta():
    cuadros_ = json.load(open(os.path.join(BASE, '_cuadros.json')))
    res = {'_nota': 'Generado por tools/n1_recortar_destruccion.py --meta. No editar a mano.', 'ruta': 'assets/nivel1/destruccion/', 'objetos': {}}
    for oid, d in META.items():
        fr = cuadros_[oid]; C = os.path.join(BASE, oid)
        for k, f in enumerate(fr):
            f['luz'] = luz_de(Image.open(os.path.join(C, f['f'] + '.png')).convert('RGBA'), d.get('farol_caja') if (d.get('farol') and k < 5) else None) if (d.get('luz') or d.get('farol')) else None
        o = {kk: vv for kk, vv in d.items() if kk not in ('rueda',)}; o['frames'] = fr
        if d.get('rueda'): o['capas'] = capas_carrera(oid, d, fr)
        res['objetos'][oid] = o; print(oid, 'ok')
    json.dump(res, open(os.path.join(BASE, 'destruccion.json'), 'w'), indent=1, ensure_ascii=False)
    escribir_leeme(res['objetos'])
    # datos para el juego: con los nombres de archivo completos (la herramienta de caché sin internet los encuentra al leer este archivo)
    js = {}
    for oid, o in res['objetos'].items():
        if str(o.get('usado') or USADO_ANT.get(oid, 'Sí')).startswith('No'): continue   # guardados para otros niveles: no se descargan en el celular
        q = {k: v for k, v in o.items() if k not in ('frames', 'capas', 'desc', 'uso', 'nombre', 'usado')}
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
elif '--reducir' in sys.argv: reducir_todo()
elif __name__ == '__main__': main()
