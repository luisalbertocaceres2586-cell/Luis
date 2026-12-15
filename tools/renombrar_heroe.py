#!/usr/bin/env python3
"""
Renombra SOLO el nombre que ve el jugador de la heroína «Sakura» (menú, diálogos, créditos, avisos).
No toca identificadores internos, rutas de archivos, carpetas de arte ni comentarios de código,
así que las partidas guardadas y las imágenes siguen funcionando.

Por qué existe: el nombre «Sakura» más el cabello rosa de las poses del menú se asocia con un
personaje de una serie famosa. Si decides cambiarlo, este script lo hace en un solo paso.

Uso (desde la raíz del repo):
    python tools/renombrar_heroe.py --nombre Akari --desde Sumire            # solo muestra qué cambiaría
    python tools/renombrar_heroe.py --nombre Akari --desde Sumire --aplicar  # aplica el cambio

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
# contextos que NO son texto visible (se construyen con el nombre actual en main())


def archivos():
    for base, dirs, files in os.walk(RAIZ):
        dirs[:] = [d for d in dirs if d not in CARPETAS_OMITIDAS]
        for f in files:
            if f.endswith(('.js', '.html')) and f != 'precache.json':
                yield os.path.join(base, f)


def principal():
    ap = argparse.ArgumentParser()
    ap.add_argument('--nombre', required=True, help='nombre nuevo, p. ej. Akari')
    ap.add_argument('--desde', default='Sakura', help='nombre visible actual que se reemplaza (por defecto Sakura; hoy el juego usa Sumire)')
    ap.add_argument('--aplicar', action='store_true')
    a = ap.parse_args()
    nuevo = a.nombre.strip()
    viejo = a.desde.strip()
    PALABRA = re.compile(r'\b(%s EVE|%s Eve|%s|%s)\b' % (viejo.upper(), viejo.capitalize(), viejo.upper(), viejo.capitalize()))
    cap, up = re.escape(viejo.capitalize()), re.escape(viejo.upper())
    OMITIR = re.compile(r'[A-Z_]{4,}%s|%s_|_%s|%s[A-Z(]|[a-z]%s|/%s|%s/|\.%s|persp:|falta %s|manifest|Jard[ií]n de %s' % (up, up, up, cap, cap, cap, cap, cap, cap, cap))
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
                return mayus + ' EVE' if t == viejo.upper() + ' EVE' else nuevo + ' Eve' if t == viejo.capitalize() + ' Eve' else mayus if t == viejo.upper() else nuevo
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
