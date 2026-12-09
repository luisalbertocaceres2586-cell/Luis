#!/usr/bin/env python3
"""Genera los iconos del dock (Ranking = trofeo, Logros = medalla, Historia = pergamino).
   1) Dibuja los SVG en assets/_originales/iconos-dock/  2) Los pasa a WebP en assets/intro-2026/interfaz/ (necesita playwright + Pillow).
   Uso: python3 tools/generar-iconos-dock.py            (solo SVG si no hay playwright)"""
import math, os, io
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SVG_DIR = os.path.join(RAIZ, 'assets/_originales/iconos-dock')
OUT_DIR = os.path.join(RAIZ, 'assets/intro-2026/interfaz')

def star(cx, cy, R, r=None, rot=-90):
    r = r or R * .45
    return " ".join(f"{cx+(R if i%2==0 else r)*math.cos(math.radians(rot+i*36)):.1f},{cy+(R if i%2==0 else r)*math.sin(math.radians(rot+i*36)):.1f}" for i in range(10))

DEFS = '''<defs>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6b8"/><stop offset=".32" stop-color="#ffd54a"/><stop offset=".7" stop-color="#e9a516"/><stop offset="1" stop-color="#a5620a"/></linearGradient>
<linearGradient id="goldH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#b8700d"/><stop offset=".3" stop-color="#ffe27a"/><stop offset=".55" stop-color="#ffc83a"/><stop offset="1" stop-color="#a5620a"/></linearGradient>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2ae"/><stop offset=".3" stop-color="#f6bb30"/><stop offset=".6" stop-color="#b9780f"/><stop offset=".85" stop-color="#f6c64a"/><stop offset="1" stop-color="#fff2ae"/></linearGradient>
<radialGradient id="disc" cx=".5" cy=".38" r=".75"><stop offset="0" stop-color="#4b37ab"/><stop offset=".55" stop-color="#241a6c"/><stop offset="1" stop-color="#0e0a33"/></radialGradient>
<radialGradient id="glow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#9a7bff" stop-opacity=".55"/><stop offset="1" stop-color="#9a7bff" stop-opacity="0"/></radialGradient>
<linearGradient id="paper" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e6c887"/><stop offset=".18" stop-color="#fff6d8"/><stop offset=".82" stop-color="#fff0c4"/><stop offset="1" stop-color="#dcb872"/></linearGradient>
<linearGradient id="roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3c9"/><stop offset=".45" stop-color="#e8bf6a"/><stop offset="1" stop-color="#a8701c"/></linearGradient>
<linearGradient id="rbL" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff6f8f"/><stop offset="1" stop-color="#b3153f"/></linearGradient>
<linearGradient id="rbR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9b73ff"/><stop offset="1" stop-color="#4a1fa8"/></linearGradient>
<radialGradient id="seal" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff7a86"/><stop offset=".6" stop-color="#d4213a"/><stop offset="1" stop-color="#8e1027"/></radialGradient>
<radialGradient id="pet" cx=".5" cy=".8" r=".9"><stop offset="0" stop-color="#ff8fb8"/><stop offset="1" stop-color="#ffd1e3"/></radialGradient>
<linearGradient id="cloud" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8d5ee8"/><stop offset="1" stop-color="#3a1b86"/></linearGradient>
<filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".45"/></filter>
</defs>'''
BASE = '''<circle cx="116" cy="118" r="108" fill="none" stroke="#4a2c05" stroke-opacity=".6" stroke-width="3"/>
<circle cx="116" cy="118" r="100" fill="url(#disc)"/>
<circle cx="116" cy="118" r="76" fill="url(#glow)"/>
<circle cx="116" cy="118" r="100" fill="none" stroke="url(#ring)" stroke-width="14"/>
<circle cx="116" cy="118" r="92.5" fill="none" stroke="#fff6c8" stroke-opacity=".4" stroke-width="1.6"/>
<circle cx="116" cy="118" r="107" fill="none" stroke="#fff6c8" stroke-opacity=".35" stroke-width="1"/>'''
petal = lambda k: f'<ellipse cx="0" cy="-11" rx="7.5" ry="11" fill="url(#pet)" transform="rotate({k*72})"/>'
ACENTO = ('<g filter="url(#sh)"><path d="M142 214 q-2 -16 16 -17 q6 -14 24 -8 q16 -6 24 8 q16 2 14 16 q-2 12 -18 12 h-46 q-14 0 -14 -11z" fill="url(#cloud)" transform="translate(-8 -8) scale(.95)"/>'
          '<g transform="translate(192 192) rotate(15)">' + "".join(petal(k) for k in range(5)) + '<circle r="4.2" fill="#ffd24d"/><circle r="1.8" fill="#fff6c8"/></g></g>')
def escala(s, dy=0):   # agranda la ilustración alrededor del centro del disco
    return f'translate(116 {118+dy}) scale({s}) translate(-116 -118)'
def wrap(arte):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 248" width="240" height="248">{DEFS}{BASE}{arte}{ACENTO}</svg>'

trofeo = f'''<g transform="{escala(1.2, 0)}"><g transform="translate(0 6)" filter="url(#sh)">
<path d="M78 70 C52 68 52 106 84 106" fill="none" stroke="url(#goldH)" stroke-width="9" stroke-linecap="round"/>
<path d="M154 70 C180 68 180 106 148 106" fill="none" stroke="url(#goldH)" stroke-width="9" stroke-linecap="round"/>
<path d="M110 118 H122 L126 140 H106 Z" fill="url(#goldH)"/>
<path d="M92 140 H140 L146 152 H86 Z" fill="url(#gold)"/>
<rect x="80" y="152" width="72" height="16" rx="5" fill="url(#goldH)"/>
<rect x="88" y="157" width="56" height="6" rx="3" fill="#7a470a" opacity=".55"/>
<path d="M76 58 H156 C156 98 142 118 116 124 C90 118 76 98 76 58 Z" fill="url(#gold)"/>
<ellipse cx="116" cy="58" rx="40" ry="8" fill="#fff0a0"/><ellipse cx="116" cy="59.5" rx="33" ry="5" fill="#7a470a" opacity=".75"/>
<polygon points="{star(116,90,17)}" fill="#fff8d6" stroke="#b9780f" stroke-width="2" stroke-linejoin="round"/>
<path d="M88 68 C88 90 96 106 108 114" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="5" stroke-linecap="round"/>
</g></g>'''

medalla = f'''<g transform="{escala(1.14, 0)}"><g transform="translate(0 6)" filter="url(#sh)">
<path d="M84 44 H106 L132 108 H108 Z" fill="url(#rbL)"/>
<path d="M148 44 H126 L100 108 H124 Z" fill="url(#rbR)"/>
<path d="M84 44 H106 L109 52 H87 Z" fill="#fff" opacity=".2"/><path d="M148 44 H126 L123 52 H145 Z" fill="#fff" opacity=".2"/>
<circle cx="116" cy="142" r="40" fill="url(#ring)"/><circle cx="116" cy="142" r="33" fill="url(#gold)"/>
<circle cx="116" cy="142" r="28" fill="none" stroke="#a5620a" stroke-opacity=".6" stroke-width="2"/>
<polygon points="{star(116,143,22,10)}" fill="#fff8d6" stroke="#b9780f" stroke-width="2.4" stroke-linejoin="round"/>
<path d="M92 126 C98 114 112 108 124 110" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/>
</g></g>'''

lineas = "".join(f'<rect x="{x}" y="{y}" width="{w}" height="5" rx="2.5" fill="#7a4a12" opacity=".65"/>' for x, y, w in [(91,84,52),(91,97,52),(91,110,40),(91,123,48)])
pergamino = f'''<g transform="{escala(1.1, 0)}"><g transform="translate(0 6)" filter="url(#sh)">
<rect x="82" y="58" width="68" height="108" fill="url(#paper)"/>
<rect x="91" y="71" width="36" height="6" rx="3" fill="#6d3fd0" opacity=".9"/>
{lineas}
<g transform="translate(116 144)"><circle r="12.5" fill="url(#seal)"/><circle r="8.5" fill="none" stroke="#ffb3ba" stroke-opacity=".55" stroke-width="1.5"/><polygon points="{star(0,0,6.2)}" fill="#ffe27a"/></g>
<rect x="68" y="44" width="96" height="20" rx="10" fill="url(#roll)"/>
<ellipse cx="72" cy="54" rx="6" ry="10" fill="#8a5712"/><ellipse cx="160" cy="54" rx="6" ry="10" fill="#8a5712"/>
<path d="M76 48 H156" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
<rect x="68" y="160" width="96" height="20" rx="10" fill="url(#roll)"/>
<ellipse cx="72" cy="170" rx="6" ry="10" fill="#8a5712"/><ellipse cx="160" cy="170" rx="6" ry="10" fill="#8a5712"/>
<path d="M76 164 H156" stroke="#fff" stroke-opacity=".55" stroke-width="3" stroke-linecap="round"/>
</g></g>'''

ICONOS = {"icono_trofeo": trofeo, "icono_medalla": medalla, "icono_pergamino": pergamino}
os.makedirs(SVG_DIR, exist_ok=True)
for n, a in ICONOS.items():
    open(os.path.join(SVG_DIR, n + '.svg'), 'w', encoding='utf-8').write(wrap(a))
print('SVG escritos en', os.path.normpath(SVG_DIR))
try:
    from playwright.sync_api import sync_playwright
    from PIL import Image
except ImportError:
    print('sin playwright/Pillow: solo SVG'); raise SystemExit
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_context(viewport={"width":240,"height":248}, device_scale_factor=2).new_page()
    for n in ICONOS:
        svg = open(os.path.join(SVG_DIR, n + '.svg'), encoding='utf-8').read()
        pg.set_content(f'<body style="margin:0;background:transparent">{svg}</body>')
        im = Image.open(io.BytesIO(pg.screenshot(omit_background=True, clip={"x":0,"y":0,"width":240,"height":248}))).convert("RGBA")
        im = im.crop(im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox())
        im.thumbnail((240, 240), Image.LANCZOS)
        ruta = os.path.join(OUT_DIR, n + '.webp'); im.save(ruta, 'WEBP', quality=90, method=6)
        print(n, im.size, os.path.getsize(ruta)//1024, 'KB')
    b.close()
