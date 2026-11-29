import random
random.seed(11)
W,H=600,340; O='#2a160a'
def jag(x0,x1,y,amp,step=26,flip=False):
    pts=[]; x=x0
    while x<x1:
        pts.append((x, y+random.uniform(-amp,amp)*(1 if not flip else 1))); x+=step+random.uniform(-8,8)
    pts.append((x1,y+random.uniform(-amp,amp))); return pts
def plank_band(y0,y1,seed,top_jag=None,bot_jag=None):
    random.seed(seed); 
    top=[(30,y0),(570,y0)] if top_jag is None else top_jag
    bot=[(570,y1),(30,y1)] if bot_jag is None else bot_jag[::-1]
    pts=top+bot
    return ' '.join(f'{x:.0f},{y:.0f}' for x,y in pts)
# bordes astillados (los comparten la madera y el abismo)
random.seed(5); J1=jag(30,570,92,16)           # borde lejano (abajo de la tabla rota de arriba)
random.seed(9); J2=jag(30,570,250,16)          # borde cercano (arriba de la tabla rota de abajo)
def poly(pts): return ' '.join(f'{x:.0f},{y:.0f}' for x,y in pts)
b=f'''<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}"><defs>
<linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b98550"/><stop offset="1" stop-color="#8a5a30"/></linearGradient>
<linearGradient id="wd2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a9744a"/><stop offset="1" stop-color="#6e4526"/></linearGradient>
<linearGradient id="ab" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030108"/><stop offset=".55" stop-color="#120626"/><stop offset="1" stop-color="#2a1050"/></linearGradient>
<radialGradient id="gw" cx=".5" cy=".75" r=".6"><stop offset="0" stop-color="#9a5cff" stop-opacity=".55"/><stop offset="1" stop-color="#9a5cff" stop-opacity="0"/></radialGradient>
</defs><g stroke="{O}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">'''
# abismo
b+=f'<polygon points="{poly(J1)} {poly(J2[::-1])}" fill="url(#ab)"/>'
b+=f'<polygon points="{poly(J1)} {poly(J2[::-1])}" fill="url(#gw)" stroke="none"/>'
# bruma abajo
b+='<ellipse cx="300" cy="226" rx="200" ry="22" fill="#6a3cc8" opacity=".25" stroke="none"/>'
# tablas intactas lejanas (2) y cercanas (2)
b+=f'<rect x="30" y="2" width="540" height="40" rx="6" fill="url(#wd)"/>'
b+=f'<polygon points="{poly([(30,44)]+[(570,44)]+J1[::-1])}" fill="url(#wd2)"/>'
b+=f'<polygon points="{poly(J2+[(570,297),(30,297)])}" fill="url(#wd2)"/>'
b+=f'<rect x="30" y="298" width="540" height="40" rx="6" fill="url(#wd)"/>'
# veta y clavos
random.seed(21)
for (y0,y1) in ((2,42),(298,338)):
    for k in range(7):
        y=random.uniform(y0+6,y1-6); x=random.uniform(40,300); b+=f'<path d="M{x:.0f} {y:.0f} q{random.uniform(40,120):.0f} {random.uniform(-4,4):.0f} {random.uniform(120,240):.0f} {random.uniform(-3,3):.0f}" fill="none" stroke="#5a3418" stroke-width="2" opacity=".55"/>'
    for x in (58,542): b+=f'<circle cx="{x}" cy="{(y0+y1)//2}" r="5" fill="#4a4a58" stroke-width="2.5"/>'
for y in (44,297): b+=f'<path d="M30 {y} H570" stroke="{O}" stroke-width="3" opacity=".9"/>'
# astillas en el borde
for pts,sg in ((J1,1),(J2,-1)):
    for (x,y) in pts[1:-1:2]:
        h=random.uniform(5,12); w=random.uniform(3,7); b+=f'<polygon points="{x-w:.0f},{y:.0f} {x+w:.0f},{y:.0f} {x+random.uniform(-4,4):.0f},{y+sg*h:.0f}" fill="#c89a62" stroke-width="2.5"/>'
# tablón colgando (lejos) y tablón caído (cerca)
b+=f'<g transform="translate(140 92) rotate(-24)"><rect x="-6" y="0" width="150" height="26" rx="5" fill="url(#wd)"/><path d="M0 8 h132 M10 18 h120" stroke="#5a3418" stroke-width="2" fill="none" opacity=".6"/></g>'
b+=f'<g transform="translate(470 250) rotate(200)"><rect x="0" y="0" width="120" height="24" rx="5" fill="url(#wd2)"/><polygon points="120,0 134,6 126,16 134,24 120,24" fill="#c89a62" stroke-width="2.5"/></g>'
b+=f'<g transform="translate(300 160) rotate(-8)" opacity=".85"><rect x="-60" y="0" width="110" height="20" rx="4" fill="#4a2e18"/></g>'
# cuerdas rotas a los lados
for x,sg in ((22,-1),(578,1)): b+=f'<path d="M{x} 50 q{sg*18} 40 {sg*6} 90 M{x} 290 q{sg*18} -30 {sg*4} -70" fill="none" stroke="#c8b07a" stroke-width="5"/>'
b+='</g></svg>'
open('/tmp/art/hueco.svg','w').write(b)
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    br=p.chromium.launch(); pg=br.new_page(viewport={'width':W,'height':H})
    pg.set_content(f'<html><body style="margin:0;background:transparent">{b}</body></html>'); pg.screenshot(path='/tmp/art/out/puente_hueco.png',omit_background=True,clip={'x':0,'y':0,'width':W,'height':H}); br.close()
from PIL import Image
bg=Image.new('RGBA',(W,H),(70,70,90,255)); bg.alpha_composite(Image.open('/tmp/art/out/puente_hueco.png')); bg.convert('RGB').save('/tmp/art/hueco_prev.png')
