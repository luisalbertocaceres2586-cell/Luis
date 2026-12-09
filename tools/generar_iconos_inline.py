#!/usr/bin/env python3
"""Incrusta los iconos del dock del menú (8 imágenes pequeñas) en assets/intro-2026/datos/iconos-datos.js como data URI.
Así se pintan al instante y no dependen de ninguna descarga (antes quedaban cuadros oscuros si la imagen no llegaba).
Uso: python3 tools/generar_iconos_inline.py   (volver a correr si cambias un icono en assets/intro-2026/)"""
import base64, io, os
from PIL import Image
P = 'assets/intro-2026/'
MAP = {'trofeo': 'interfaz/icono_trofeo', 'medalla': 'interfaz/icono_medalla', 'rayo': 'interfaz/icono_rayo',
       'sonido': 'iconos/icono_sonido', 'corazon': 'interfaz/icono_corazon', 'pergamino': 'interfaz/icono_pergamino',
       'jugador': 'iconos/icono_jugador', 'fuego': 'interfaz/icono_fuego'}
out = {}
for k, r in MAP.items():
    im = Image.open(P + r + '.webp').convert('RGBA'); im.thumbnail((112, 112), Image.LANCZOS)
    b = io.BytesIO(); im.save(b, 'WEBP', quality=80, alpha_quality=90, method=6)
    out[k] = 'data:image/webp;base64,' + base64.b64encode(b.getvalue()).decode()
js = '/* GENERADO por tools/generar_iconos_inline.py: no editar a mano */\nwindow.ICONOS_26={' + ','.join('%s:"%s"' % (k, v) for k, v in out.items()) + '};\n'
open('assets/intro-2026/datos/iconos-datos.js', 'w', encoding='utf8').write(js)
print('iconos-datos.js', len(js) // 1024, 'KB')
