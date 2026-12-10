#!/usr/bin/env python3
"""Regenera el catálogo de sprites de Sakura a partir del manifest.

Uso:  python3 tools/generar_indice_sakura.py
Salida: assets/characters/sakura_persp/INDICE.md  +  hoja_contacto.webp  (todos los cuadros con su nombre)

Si agregas cuadros nuevos: súmalos al manifest.js (tools/procesar_sakura_direcciones.py lo hace), descríbelos en DESC o
en una regla de PREFIJOS y vuelve a ejecutar. Requiere Pillow.
"""
import json, os, re
from PIL import Image, ImageDraw, ImageFont

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(RAIZ, 'assets', 'characters', 'sakura_persp')
M = json.loads(re.search(r'r\.SAKURA_PERSP_MANIFEST=(\{.*\});\}\)', open(os.path.join(C, 'manifest.js'), encoding='utf-8').read(), re.S).group(1))
A, V = M['animations'], M['views']

DESC = {
 'salto_01_agacha': 'Se agacha para saltar', 'salto_02_despegue': 'Despegue', 'salto_03_subida': 'Subiendo', 'salto_04_recogida': 'Recoge las piernas',
 'salto_05_cima': 'Cima del salto', 'salto_06_inicio_caida': 'Empieza a caer', 'salto_07_caida': 'Cayendo', 'salto_08_aterriza': 'Aterriza',
 'kunai_01_guardia': 'Guardia con kunai en mano', 'kunai_02_carga': 'Carga el brazo', 'kunai_03_lanza_der': 'Lanza a la derecha', 'kunai_04_lanza_izq': 'Lanza a la izquierda',
 'kunai_05_lanza_doble': 'Lanza dos kunai a la vez', 'kunai_06_lanza_corriendo': 'Lanza mientras corre', 'kunai_07_lanza_aire': 'Lanza en el aire', 'kunai_08_recupera': 'Recupera la postura',
 'espalda_correr_a': 'Corre alejándose (de espalda), pierna A', 'espalda_correr_b': 'Corre alejándose (de espalda), pierna B',
 'espalda_inclina_a': 'De espalda, inclinada a un lado (cambio de carril A)', 'espalda_inclina_b': 'De espalda, inclinada al otro lado (cambio de carril B)',
 'espalda_salto': 'Salto de espalda (1 cuadro)', 'espalda_deslizar': 'Deslizamiento de espalda (baja)',
 'frente_correr_a': 'Corre hacia la cámara (de frente), pierna A', 'frente_correr_b': 'Corre hacia la cámara (de frente), pierna B',
 'accion_idle': 'Reposo (de lado, mirando a la derecha)', 'accion_agachar': 'Agachada', 'accion_deslizar': 'Deslizamiento de lado', 'accion_golpe': 'Recibe un golpe',
 'accion_caida': 'Cae derrotada', 'accion_doble_salto': 'Doble salto / planeo', 'accion_victoria': 'Celebra la victoria (de lado)', 'accion_victoria_frente': 'Celebra la victoria de frente',
 'vista_frente': 'De pie, de frente', 'vista_tres_cuartos_der_frente': '3/4 frontal hacia la derecha (diagonal hacia ti, derecha)', 'vista_lado_der': 'De lado mirando a la derecha',
 'vista_tres_cuartos_der_espalda': '3/4 trasera hacia la derecha (diagonal alejándose, derecha)', 'vista_espalda': 'De pie, de espalda',
 'vista_tres_cuartos_izq_espalda': '3/4 trasera hacia la izquierda (diagonal alejándose, izquierda)', 'vista_lado_izq': 'De lado mirando a la izquierda',
 'vista_tres_cuartos_izq_frente': '3/4 frontal hacia la izquierda (diagonal hacia ti, izquierda)',
 # salto de frente: descripción aproximada de cada pose
 'salto_frente_01': 'Despegue: 3/4 hacia la izquierda, rodilla arriba y puño al frente', 'salto_frente_02': 'Cima de frente: puños arriba y piernas recogidas',
 'salto_frente_03': '3/4 hacia la derecha, pierna doblada, todavía subiendo', 'salto_frente_04': 'Cuerpo inclinado, brazos abiertos y cabello hacia arriba: empieza a caer',
 'salto_frente_05': 'Cayendo agachada, 3/4 hacia la derecha', 'salto_frente_06': 'Cayendo de frente: brazos abiertos y una suela hacia la cámara',
 'salto_frente_07': 'Aterriza agachada con una mano en el suelo', 'salto_frente_08': 'Aterriza agachada con las dos manos en el suelo',
}
PREFIJOS = [  # (prefijo, plantilla)
 ('run_lado_', 'Carrera de lado (mira a la derecha), cuadro {n} de 8'),
 ('run_espalda_', 'Correr de espalda (se aleja de la cámara), cuadro {n} de 8'),
 ('run_frente_', 'Correr de frente (viene hacia la cámara), cuadro {n} de 8'),
 ('run_diag_espalda_der_', 'Correr en diagonal 3/4 de espalda: se aleja y va hacia la derecha, cuadro {n} de 8'),
 ('run_diag_frente_der_', 'Correr en diagonal 3/4 de frente: viene hacia la cámara y va hacia la derecha, cuadro {n} de 8'),
]


def desc(n):
    if n in DESC: return DESC[n]
    for p, t in PREFIJOS:
        if n.startswith(p): return t.format(n=int(n[len(p):]))
    return ''


GRUPOS = [
 ('run_lado', 'Correr de lado', '8 cuadros en bucle · 12 fps · mira a la derecha (voltear con scale.x = -1 para la izquierda)', A['run_lado']['frames']),
 ('correr_espalda', 'Correr de espalda', '8 cuadros en bucle · 12 fps · se aleja de la cámara', A['correr_espalda']['frames']),
 ('correr_frente', 'Correr de frente', '8 cuadros en bucle · 12 fps · viene hacia la cámara', A['correr_frente']['frames']),
 ('correr_diag_espalda_der', 'Correr en diagonal de espalda (derecha)', '8 cuadros en bucle · 12 fps · la izquierda se obtiene volteando', A['correr_diag_espalda_der']['frames']),
 ('correr_diag_frente_der', 'Correr en diagonal de frente (derecha)', '8 cuadros en bucle · 12 fps · la izquierda se obtiene volteando', A['correr_diag_frente_der']['frames']),
 ('salto_frente', 'Salto hacia la cámara', '8 cuadros, sin bucle: 1-3 subida · 4-6 caída · 7-8 aterrizaje (poses aproximadas, ver tabla)', A['salto_frente']['frames']),
 ('vistas', 'Las 8 vistas (giro de 360°)', 'Poses de pie, estáticas · sirven de reposo según hacia dónde mira', [dict(V[k]) for k in M['order']]),
 ('salto', 'Salto de lado', '8 cuadros en orden · 12 fps', A['salto']['frames']),
 ('kunai', 'Lanzar kunai / ataque', '8 cuadros · 14 fps · de lado', A['kunai']['frames']),
 ('carriles', 'Espalda y frente (carriles, 2 cuadros)', 'Versión corta del nivel 3: correr, inclinaciones, salto y deslizamiento de espalda', A['carriles']['frames']),
 ('acciones', 'Acciones sueltas', 'Reposo, agachada, deslizar, golpe, caída, doble salto y victoria', A['acciones']['frames']),
]
total = sum(len(g[3]) for g in GRUPOS)

L = ['# Sakura · índice de sprites (perspectivas)\n',
 'Catálogo para encontrar rápido cualquier cuadro de Sakura y reutilizarlo en otros niveles. **Ver todo de un vistazo: [`hoja_contacto.webp`](hoja_contacto.webp)** (o abrir `preview.html`).\n',
 '- **%d cuadros**, PNG con fondo transparente (originales) y `.webp` (los que carga el juego). Mismo nombre, distinta extensión.' % total,
 '- **Medidas:** `w`, `h`, `ax`, `ay` están en px de referencia (alto 492). Las 5 animaciones nuevas (`res: 0.7`) tienen los archivos reducidos al 70 % para ahorrar memoria: se dibujan del mismo tamaño y la imagen se estira sola.',
 '- **Ancla:** `ax` = centro de los pies y `ay` = suelas, en píxeles del dibujo. Sirven para que los pies queden siempre sobre el suelo aunque cada cuadro tenga distinto tamaño. En los ciclos de carrera los 8 cuadros comparten el mismo punto de anclaje (el cuerpo no tiembla).',
 '- **Escala:** `refH = 492` px es el alto de Sakura de pie. En el Nivel 6, 3.0 unidades de mundo ÷ 492 px = `KH`. Todos los ciclos de carrera ya están a la misma escala entre sí.',
 '- **Datos:** `manifest.js` define `window.SAKURA_PERSP_MANIFEST` con `base`, `animations`, `views` y `order`.',
 '- **Hojas originales** (las de ChatGPT, 4×2 cuadros): `_originales/`. Para recortar hojas nuevas: `python3 tools/procesar_sakura_direcciones.py`. Para regenerar este índice: `python3 tools/generar_indice_sakura.py`.\n',
 '## Dónde se usa hoy\n', '| Nivel | Qué usa | Cómo |', '|---|---|---|',
 '| **Nivel 6** | Caminar en 8 direcciones con ciclos de 8 cuadros (lado, espalda, frente y diagonales; las izquierdas son espejo), saltos de lado, de espalda y hacia la cámara, reposo según hacia dónde mira | Siempre activo. `?persp=0` vuelve a la Sakura anterior |',
 '| Nivel 3 | `carriles` (espalda, inclinaciones, salto, deslizar) | `eve.js` con `?persp=1` |',
 '| Juego principal, Niveles 1 y 2 | `run_lado`, `salto`, `kunai`, `acciones` | `eve.js` con `?persp=1` |\n',
 '## Catálogo por tipo de movimiento\n']
for k, t, d, fr in GRUPOS:
    L += ['### ' + t, '_' + d + '_\n', '| Archivo | Qué es | Tamaño | Ancla (ax, ay) |', '|---|---|---|---|']
    for f in fr:
        n = f['file'].replace('.png', '')
        L.append('| `%s.webp` | %s | %d×%d | %d, %d |' % (n, desc(n), f['w'], f['h'], f['ax'], f['ay']))
    L.append('')
L += ['## Cómo caminar en 8 direcciones en otro nivel (receta del Nivel 6)\n',
 '1. Carga `assets/characters/sakura_persp/manifest.js` y crea una textura por cuadro (`base + file`, cambiando `.png` por `.webp`).',
 '2. Calcula hacia dónde va **en pantalla** (no en el mundo). Con una cámara de ángulo `yaw`: derecha = `vx·cos(yaw) − vz·sin(yaw)`, alejarse = `−(vx·sin(yaw) + vz·cos(yaw))`. El ángulo es `atan2(derecha, alejarse)`; se divide en 8 sectores de 45° con un poco de histéresis (±7°) para que no parpadee en el límite.',
 '3. Elige el ciclo por sector (el índice del cuadro es `floor(fase) % 8`; la fase avanza con la velocidad):\n',
 '| Sector | Mira | Animación | ¿Voltear? |', '|---|---|---|---|',
 '| 0 | Se aleja | `correr_espalda` | no |',
 '| 1 | Diagonal alejándose, derecha | `correr_diag_espalda_der` | no |',
 '| 2 | Derecha | `run_lado` | no |',
 '| 3 | Diagonal hacia ti, derecha | `correr_diag_frente_der` | no |',
 '| 4 | Hacia ti | `correr_frente` | no |',
 '| 5 | Diagonal hacia ti, izquierda | `correr_diag_frente_der` | **sí** (`scale.x = -1`) |',
 '| 6 | Izquierda | `run_lado` | **sí** |',
 '| 7 | Diagonal alejándose, izquierda | `correr_diag_espalda_der` | **sí** |\n',
 '4. Parada: usa la vista fija del sector (`vista_*`) o `accion_idle` si mira de lado.',
 '5. Salto: de lado `salto`; de espalda `espalda_salto`; hacia la cámara `salto_frente` (subida 1-3, caída 4-6, aterrizaje 7-8).',
 '6. Pon el cuadro con `ax, ay` sobre los pies del personaje y escala `altura_deseada / 492`. Si volteas, el desplazamiento horizontal del ancla también se invierte.',
 '\nEl código completo está en `nivel6.html`: busca `PERSP`, `DIR` y `fsec`.\n',
 '## Lo que todavía no existe\n',
 '- Salto de espalda y de las diagonales con varios cuadros (hoy: 1 cuadro de espalda y `salto_frente`).',
 '- Reposo animado (respirar) en cada dirección; hoy son poses fijas.',
 '- Lanzar kunai de espalda, de frente y en diagonal.\n',
 '> Si agregas sprites nuevos aquí, descríbelos en `tools/generar_indice_sakura.py` y vuelve a ejecutarlo.']
open(os.path.join(C, 'INDICE.md'), 'w', encoding='utf-8').write('\n'.join(L) + '\n')

# ---- hoja de contacto ----
CW, CH, LH = 150, 200, 30
cols = 8
W = CW * cols; H = sum(LH + CH for _ in GRUPOS) + 10
im = Image.new('RGBA', (W, H), (38, 32, 66, 255)); dr = ImageDraw.Draw(im)
try:
    ft = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 15); fs = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 10)
except Exception:
    ft = fs = ImageFont.load_default()
y = 5
for k, t, d, fr in GRUPOS:
    dr.text((8, y + 6), t, fill=(255, 194, 71, 255), font=ft); y += LH
    for i, f in enumerate(fr):
        n = f['file'].replace('.png', '')
        sp = Image.open(os.path.join(C, n + '.webp')).convert('RGBA'); sp.thumbnail((CW - 10, CH - 20))
        x = i * CW
        im.alpha_composite(sp, (x + 5 + (CW - 10 - sp.width) // 2, y + (CH - 20 - sp.height) + 2))
        dr.text((x + 4, y + CH - 16), n[:26], fill=(210, 214, 235, 255), font=fs)
    y += CH
im.convert('RGB').save(os.path.join(C, 'hoja_contacto.webp'), quality=82, method=6)
print('INDICE.md (%d cuadros) y hoja_contacto.webp listos · %dx%d' % (total, W, H))
