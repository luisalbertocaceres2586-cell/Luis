#!/usr/bin/env python3
"""
Renombra SOLO el nombre que ve el jugador de la heroína «Sakura» (menú, diálogos, créditos, avisos).
No toca identificadores internos, rutas de archivos, carpetas de arte ni comentarios de código,
así que las partidas guardadas y las imágenes siguen funcionando.

Por qué existe: el nombre «Sakura» más el cabello rosa de las poses del menú se asocia con un
personaje de una serie famosa. Si decides cambiarlo, este script lo hace en un solo paso.

Uso (desde la raíz del repo):
    python tools/renombrar_heroe.py --nombre Akari            # solo muestra qué cambiaría
    python tools/renombrar_heroe.py --nombre Akari --aplicar  # aplica el cambio

Después: node tools/generar_precache.js && node tests/run-all.js
Elige un nombre propio y que no sea de otro personaje conocido (revisa que no haya un personaje de
videojuegos o anime con el mismo nombre y aspecto).
"""
import argparse
import os
import re
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CARPETAS_OMITIDAS = {'.git', 'node_modules', 'vendor', 'assets', 'tests', 'docs', 'tools', 'servidor', 'legal', '_originales', '_previews'}
PALABRA = re.compile(r'\b(SAKURA EVE|Sakura Eve|SAKURA|Sakura)\b')
# contextos que NO son texto visible: identificadores, rutas, mensajes de depuración y el lugar «Jardín de Sakura»
OMITIR = re.compile(r'[A-Z_]{4,}SAKURA|SAKURA_|_SAKURA|Sakura[A-Z(]|[a-z]Sakura|/Sakura|Sakura/|\.Sakura|persp:|falta Sakura|manifest|Jard[ií]n de Sakura')


def archivos():
    for base, dirs, files in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in CARPETAS_OMITIDAS]
        for f in files:
            if f.endswith(('.js', '.html')) and f != 'precache.json':
                yield os.path.join(base, f)


def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument('--nombre', required=True, help='nombre nuevo, p. ej. Akari')
    ap.add_argument('--aplicar', action='store_true')
    a = ap.parse_args()
    nuevo = a.nombre.strip()
    if not re.fullmatch(r"[A-Za-zÁÉÍÓÚáéíóúÑñ]{2,15}", nuevo):
        sys.exit('El nombre debe tener solo letras (2 a 15).')
    mayus = nuevo.upper()
    total = 0
    for ruta in archivos():
        try:
            lineas = open(ruta, encoding='utf-8').read().split('\n')
        except Exception:
            continue
        cambio = False
        for i, l in enumerate(lineas):
            ls = l.strip()
            if ls.startswith(('//', '*', '/*', '<!--')) or len(l) > 6000:
                continue

            def sust(m):
                ctx = l[max(0, m.start() - 12): m.end() + 14]
                if OMITIR.search(ctx):
                    return m.group(0)
                t = m.group(0)
                return mayus + ' EVE' if t == 'SAKURA EVE' else nuevo + ' Eve' if t == 'Sakura Eve' else mayus if t == 'SAKURA' else nuevo
            nueva = PALABRA.sub(sust, l)
            if nueva != l:
                total += 1
                cambio = True
                print(('%s:%d' % (os.path.relpath(ruta, RAIZ), i + 1)).ljust(46), nueva.strip()[:90].encode('ascii', 'replace').decode())
                lineas[i] = nueva
        if cambio and a.aplicar:
            open(ruta, 'w', encoding='utf-8').write('\n'.join(lineas))
    print('\n%d líneas %s.' % (total, 'modificadas' if a.aplicar else 'cambiarían (modo de prueba; usa --aplicar para guardarlas)'))


if __name__ == '__main__':
    principal()
