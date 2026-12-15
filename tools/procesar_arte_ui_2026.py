#!/usr/bin/env python3
"""
Procesa las 11 hojas de arte de interfaz 2026 (menú · selector de personaje · intro · efectos).

Uso:   python3 tools/procesar_arte_ui_2026.py  <carpeta con r01_botones.png … r11_fx_e.png>
Salida (todo bajo assets/ui-2026/):
   menu/ iconos/ selector/ intro/ extras/      sprites sueltos (.webp con transparencia real)
   fx/<efecto>/f0.webp … fN.webp               secuencias de fotogramas normalizados (mismo lienzo y ancla)
   datos/secuencias.js                         tabla que lee engine/ui/secuencias-2026.js
   assets/_originales/ui-2026/*.webp           las hojas tal cual llegaron (WebP SIN pérdida)

Las hojas de efectos (r07–r11) son varias versiones de la misma hoja: cada efecto se reconstruye con una variante de cada hoja,
de modo que al encadenarlas con fundido (engine/ui/secuencias-2026.js) el efecto parece moverse.
"""
import json, os, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SALIDA = os.path.join(ROOT, 'assets', 'ui-2026')
ORIG = os.path.join(ROOT, 'assets', '_originales', 'ui-2026')

# ───────── qué contiene cada hoja (orden de lectura: izquierda→derecha, arriba→abajo) ─────────
HOJAS = {
    'r01_botones': dict(grilla=(5, 2), carpeta='menu', nombres=[
        'boton_jugar_reposo', 'boton_jugar_brillo', 'boton_secundario', 'placa_jugador', 'bandeja_dock',
        'placa_nombre_sakura', 'placa_nombre_antarez', 'boton_cerrar', 'cinta_nuevo', 'estandarte_sakura']),
    'r02_iconos': dict(grilla=(5, 2), carpeta='iconos', nombres=[
        'icono_ranking_trofeo', 'icono_logros_medalla', 'icono_historia_libro', 'icono_sonido', 'icono_ajustes_engranaje',
        'icono_cuenta_usuario', 'icono_progreso_barras', 'icono_gema', 'icono_bloqueado_candado', 'icono_regalo']),
    'r03_selector': dict(grilla=(5, 2), carpeta='selector', nombres=[
        'tarjeta_silueta_bloqueada', 'tarjeta_misterio', 'tarjeta_kunoichi_morada', 'flecha_derecha', 'flecha_izquierda',
        'insignia_katana_violeta', 'insignia_ola_azul', 'insignia_sakura', 'insignia_bambu_verde', 'insignia_mascara_zorro']),
    'r04_extra': dict(grilla=(4, 4), carpeta='extras', nombres=[
        'ref_placa_azul_borlas', 'ref_placa_dorada_fina', 'ref_placa_violeta_fina', 'ref_barra_azul_gema',
        'ref_marco_vertical_farol', 'ref_emblema_sakura', 'ref_emblema_humo_rojo', 'ref_panel_azul_cristal',
        'ref_ornamento_superior', 'ref_divisor', 'ref_icono_engranaje', 'ref_icono_trofeo',
        'ref_icono_medalla', 'ref_icono_pergamino', 'ref_barra_progreso_morada', 'ref_icono_rayo']),
    'r06_intro_b': dict(grilla=None, carpeta='intro', nombres=[
        'barra_carga_marco', 'barra_carga_relleno', 'shuriken_carga', 'boton_tocar_comenzar', 'sello_listo',
        'pergamino_subtitulo', 'esquina_cine', 'farol_flotante', 'cresta_titulo', 'boton_saltar']),
}
# hojas que solo se guardan como original (duplicado de otra, o ya troceadas en secuencias)
SOLO_ORIGINAL = ['r05_intro_a', 'r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d', 'r11_fx_e']

# hojas de efectos: nombre de cada celda (5×2) para cada hoja
FX_CELDAS = {
    'r07_fx_a': ['plataforma_sakura', 'plataforma_antarez', 'aura_viento_sakura', 'aura_sombra_antarez', 'anillo_confirmacion',
                 'explosion_petalos', 'destello_estrellas', 'corte_katana', 'humo_sombra', 'haz_de_luz'],
    'r08_fx_b': None, 'r09_fx_c': None,   # misma distribución que r07
    'r10_fx_d': ['aura_viento_sakura', 'aura_sombra_antarez', 'viento_rosa_violeta', 'anillo_doble', 'explosion_petalos',
                 'destello_estrellas', 'corte_katana', 'humo_sombra', 'haz_de_luz_base', 'vortice_violeta'],
    'r11_fx_e': ['aura_viento_sakura', 'aura_sombra_antarez', 'vortice_anillos_dorados', 'corte_katana', 'petalos_dispersos',
                 'cristales_sombra', 'anillo_confirmacion', 'viento_petalos_violeta', 'haz_de_luz_base', 'vortice_violeta'],
}
FX_CELDAS['r08_fx_b'] = FX_CELDAS['r09_fx_c'] = FX_CELDAS['r07_fx_a']

# secuencias: efecto → (ancla, [hojas en orden de fotogramas]).  La celda se busca por nombre dentro de cada hoja.
SECUENCIAS = {
    'plataforma_sakura':   ('base', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c']),
    'plataforma_antarez':  ('base', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c']),
    'aura_viento_sakura':  ('base',   ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d', 'r11_fx_e']),
    'aura_sombra_antarez': ('base',   ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d', 'r11_fx_e']),
    'anillo_confirmacion': ('centro', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r11_fx_e']),
    'explosion_petalos':   ('centro', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d']),
    'destello_estrellas':  ('centro', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d']),
    'corte_katana':        ('centro', ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d', 'r11_fx_e']),
    'humo_sombra':         ('base',   ['r07_fx_a', 'r08_fx_b', 'r09_fx_c', 'r10_fx_d']),
    'haz_de_luz':          ('base',   ['r07_fx_a', 'r08_fx_b', 'r09_fx_c']),
}
# piezas de efectos que no entran en una secuencia: se guardan sueltas en fx/extras
FX_EXTRAS = [('r10_fx_d', 'viento_rosa_violeta'), ('r10_fx_d', 'anillo_doble'), ('r10_fx_d', 'haz_de_luz_base'), ('r10_fx_d', 'vortice_violeta'),
             ('r11_fx_e', 'vortice_anillos_dorados'), ('r11_fx_e', 'petalos_dispersos'), ('r11_fx_e', 'cristales_sombra'),
             ('r11_fx_e', 'viento_petalos_violeta'), ('r11_fx_e', 'haz_de_luz_base'), ('r11_fx_e', 'vortice_violeta')]


def cargar(p):
    return np.array(Image.open(p).convert('RGBA'))


def tiene_alfa(a):
    return (a[..., 3] < 250).mean() > 0.02


def cajas_por_grilla(alfa, cols, rows):
    """Une los componentes de cada celda de la cuadrícula (aguanta destellos y pétalos sueltos)."""
    h, w = alfa.shape
    mascara = alfa > 24
    et, n = ndi.label(mascara)
    cel = {}
    for i, sl in enumerate(ndi.find_objects(et), start=1):
        if sl is None or (et[sl] == i).sum() < 40:
            continue
        cy, cx = (sl[0].start + sl[0].stop) / 2, (sl[1].start + sl[1].stop) / 2
        k = (min(rows - 1, int(cy * rows / h)), min(cols - 1, int(cx * cols / w)))
        y0, y1, x0, x1 = sl[0].start, sl[0].stop, sl[1].start, sl[1].stop
        if k in cel:
            a = cel[k]; cel[k] = (min(a[0], y0), max(a[1], y1), min(a[2], x0), max(a[3], x1))
        else:
            cel[k] = (y0, y1, x0, x1)
    faltan = [(r, c) for r in range(rows) for c in range(cols) if (r, c) not in cel]
    return [cel.get((r, c)) for r in range(rows) for c in range(cols)], faltan


def cajas_por_agrupacion(alfa, esperados):
    """Agrupa por cercanía a 1/4 de resolución (rápido) y devuelve las cajas en orden de lectura."""
    sys.path.insert(0, os.path.join(ROOT, 'tools'))
    import procesar_hojas_ui as P
    f = 4
    h, w = alfa.shape
    pq = (alfa[:h // f * f, :w // f * f].reshape(h // f, f, w // f, f).max(axis=(1, 3)) > 24)
    area_min = pq.size * 0.0012
    mejor = None
    for it in (1, 2, 3, 4, 6, 8, 12, 16, 22):
        et, n = ndi.label(ndi.binary_dilation(pq, iterations=it))
        cajas = []
        for i, sl in enumerate(ndi.find_objects(et), start=1):
            if sl is not None and (pq[sl] & (et[sl] == i)).sum() >= area_min:
                cajas.append(sl)
        if mejor is None or abs(len(cajas) - esperados) < abs(len(mejor) - esperados):
            mejor = cajas
        if len(cajas) == esperados:
            break
    cajas = P.orden_lectura(mejor)
    # cada caja se afina con los píxeles reales a resolución completa
    res = []
    for s in cajas:
        y0, y1, x0, x1 = s[0].start * f, s[0].stop * f, s[1].start * f, s[1].stop * f
        sub = alfa[y0:y1, x0:x1] > 24
        ys, xs = np.where(sub)
        res.append((y0 + ys.min(), y0 + ys.max() + 1, x0 + xs.min(), x0 + xs.max() + 1))
    return res, []


def suavizar(im, base=12, borde=14):
    """Efectos de luz: quita la neblina casi invisible (alfa ≤ base) y difumina los bordes del recorte, para que no se vea un rectángulo tenue."""
    a = np.array(im).astype(np.float32)
    h, w = a.shape[:2]
    al = np.clip((a[..., 3] - base) * 255.0 / (255.0 - base), 0, 255)
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.minimum.reduce([yy, h - 1 - yy, xx, w - 1 - xx])
    a[..., 3] = al * np.clip(d / float(borde), 0, 1)
    a[a[..., 3] < 1, :3] = 0
    return Image.fromarray(a.astype(np.uint8))


def recortar(a, caja, pad=4):
    y0, y1, x0, x1 = caja
    y0, x0 = max(0, y0 - pad), max(0, x0 - pad)
    y1, x1 = min(a.shape[0], y1 + pad), min(a.shape[1], x1 + pad)
    return Image.fromarray(a[y0:y1, x0:x1])


def derivados():
    """Versiones listas para estirar en CSS (border-image): mismo lienzo y alineadas, para cambiar de una a otra sin saltos."""
    d = os.path.join(SALIDA, 'menu')
    M = 40                                                     # margen transparente para chispas y pétalos del botón brillante
    rep = Image.open(os.path.join(d, 'boton_jugar_reposo.webp')).convert('RGBA')
    bri = Image.open(os.path.join(d, 'boton_jugar_brillo.webp')).convert('RGBA')
    # cuerpo dorado (px medidos en cada sprite): reposo x34–265 · y45–108   brillo x30–270 · y84–151
    k = (108 - 45) / (151 - 84)
    bri = bri.resize((round(bri.width * k), round(bri.height * k)), Image.LANCZOS)
    cx_r, cy_r = (34 + 265) / 2, (45 + 108) / 2
    cx_b, cy_b = (30 + 270) / 2 * k, (84 + 151) / 2 * k
    W, H = rep.width + 2 * M, rep.height + 2 * M
    for nombre, im, cx, cy in (('jugar_reposo_9', rep, cx_r, cy_r), ('jugar_brillo_9', bri, cx_b, cy_b)):
        lienzo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
        lienzo.alpha_composite(im, (round(M + cx_r - cx), round(M + cy_r - cy)) if nombre.endswith('brillo_9') else (M, M))
        lienzo.save(os.path.join(d, nombre + '.webp'), quality=92, method=4)
    # bandeja del dock sin el diamante central: izquierda + franja lisa estirada + derecha (el diamante va aparte)
    t = Image.open(os.path.join(d, 'bandeja_dock.webp')).convert('RGBA')
    cap = 100
    franja = t.crop((cap, 0, cap + 22, t.height))
    # la franja se repite en espejo (sin costuras) en vez de estirarse: así la textura de olas no se vuelve rayas
    ancho = t.width - 2 * cap
    centro = Image.new('RGBA', (ancho, t.height), (0, 0, 0, 0))
    x, voltear = 0, False
    while x < ancho:
        centro.alpha_composite(franja.transpose(Image.FLIP_LEFT_RIGHT) if voltear else franja, (x, 0)); x += franja.width; voltear = not voltear
    n = Image.new('RGBA', t.size, (0, 0, 0, 0))
    n.alpha_composite(t.crop((0, 0, cap, t.height)), (0, 0)); n.alpha_composite(centro, (cap, 0)); n.alpha_composite(t.crop((t.width - cap, 0, t.width, t.height)), (t.width - cap, 0))
    n.save(os.path.join(d, 'bandeja_dock_9.webp'), quality=92, method=4)
    dx0 = t.width // 2 - 24
    t.crop((dx0, 0, dx0 + 48, 36)).save(os.path.join(d, 'bandeja_dock_diamante.webp'), quality=92, method=4)


def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(1)
    carpeta = sys.argv[1]
    hojas = {}
    for n in list(HOJAS) + SOLO_ORIGINAL:
        r = os.path.join(carpeta, n + '.png')
        if not os.path.exists(r):
            print('⚠ falta', r); continue
        hojas[n] = cargar(r)
        if not tiene_alfa(hojas[n]):
            print('⚠', n, 'NO tiene transparencia real: use tools/procesar_hojas_ui.py para quitar el fondo primero'); sys.exit(2)
    os.makedirs(ORIG, exist_ok=True)
    for n, a in hojas.items():                                   # originales sin pérdida
        Image.fromarray(a).save(os.path.join(ORIG, n + '.webp'), lossless=True, quality=100, method=2, exact=True)
    manifest, problemas = {}, []
    # 1) sprites sueltos
    for n, cfg in HOJAS.items():
        if n not in hojas: continue
        a = hojas[n]
        cajas, faltan = (cajas_por_grilla(a[..., 3], *cfg['grilla']) if cfg['grilla'] else cajas_por_agrupacion(a[..., 3], len(cfg['nombres'])))
        if faltan or len(cajas) != len(cfg['nombres']) or any(c is None for c in cajas):
            problemas.append(f'{n}: celdas vacías {faltan} / {len(cajas)} sprites'); continue
        d = os.path.join(SALIDA, cfg['carpeta']); os.makedirs(d, exist_ok=True)
        for nombre, caja in zip(cfg['nombres'], cajas):
            im = recortar(a, caja)
            im.save(os.path.join(d, nombre + '.webp'), quality=92, method=4)
            manifest[f"{cfg['carpeta']}/{nombre}"] = [im.width, im.height]
    # 2) celdas de las hojas de efectos
    celdas = {}
    for n, nombres in FX_CELDAS.items():
        if n not in hojas: continue
        a = hojas[n]
        cajas, faltan = cajas_por_grilla(a[..., 3], 5, 2)
        if faltan: problemas.append(f'{n}: celdas vacías {faltan}'); continue
        for nombre, caja in zip(nombres, cajas):
            celdas[(n, nombre)] = suavizar(recortar(a, caja, 10), 12, 10)
    # 3) secuencias normalizadas
    seq = {}
    for efecto, (ancla, lista) in SECUENCIAS.items():
        marcos = [celdas[(h, efecto)] for h in lista if (h, efecto) in celdas]
        if not marcos: continue
        W, H = max(m.width for m in marcos), max(m.height for m in marcos)
        d = os.path.join(SALIDA, 'fx', efecto); os.makedirs(d, exist_ok=True)
        for f in os.listdir(d): os.remove(os.path.join(d, f))
        for i, m in enumerate(marcos):
            lienzo = Image.new('RGBA', (W, H), (0, 0, 0, 0))
            x = (W - m.width) // 2
            y = H - m.height if ancla == 'base' else (H - m.height) // 2
            lienzo.alpha_composite(m, (x, y))
            lienzo.save(os.path.join(d, f'f{i}.webp'), quality=88, method=4)
        seq[efecto] = {'n': len(marcos), 'w': W, 'h': H, 'ancla': ancla}
    # 4) piezas de efectos sueltas
    d = os.path.join(SALIDA, 'fx', 'extras'); os.makedirs(d, exist_ok=True)
    for h, nombre in FX_EXTRAS:
        if (h, nombre) in celdas:
            celdas[(h, nombre)].save(os.path.join(d, f'{nombre}_{h[:3]}.webp'), quality=88, method=4)
    derivados()
    os.makedirs(os.path.join(SALIDA, 'datos'), exist_ok=True)
    with open(os.path.join(SALIDA, 'datos', 'secuencias.js'), 'w', encoding='utf-8') as f:
        f.write('/* Generado por tools/procesar_arte_ui_2026.py — no editar a mano. */\nwindow.UI26_SEQ=' + json.dumps(seq, separators=(',', ':')) + ';\n')
    json.dump({'sprites': manifest, 'secuencias': seq}, open(os.path.join(SALIDA, 'manifest.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
    print(f'✓ {len(manifest)} sprites · {len(seq)} secuencias ({sum(v["n"] for v in seq.values())} fotogramas) · {len(hojas)} originales')
    if problemas:
        print('\n⚠ Revisar:'); [print('  -', p) for p in problemas]; sys.exit(2)


if __name__ == '__main__':
    main()
