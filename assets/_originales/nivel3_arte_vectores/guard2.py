import math, random
exec(open('/tmp/art/guard1.py').read().split("GU={")[0])   # reutiliza svg(), O, mir()

# ───── 3 · DRAGONCITO DE LAVA ─────
def dragon():
    d='''<linearGradient id="dr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7a3a"/><stop offset="1" stop-color="#c8281c"/></linearGradient>
    <linearGradient id="vi" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe08a"/><stop offset="1" stop-color="#ff9a3c"/></linearGradient>
    <radialGradient id="fi" cx=".5" cy=".8" r=".7"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffa63d"/><stop offset="1" stop-color="#e0301a" stop-opacity="0"/></radialGradient>'''
    b='<ellipse cx="200" cy="462" rx="130" ry="13" fill="rgba(0,0,0,.3)" stroke="none"/>'
    # alas
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(70)} 250 Q{x(170)} 120 {x(196)} 60 Q{x(150)} 120 {x(120)} 150 Q{x(160)} 160 {x(150)} 214 Q{x(116)} 190 {x(100)} 230z" fill="#8f1d2a"/>'
        b+=f'<path d="M{x(70)} 250 L{x(196)} 60 M{x(70)} 250 L{x(150)} 214" fill="none" stroke-width="3" opacity=".6"/>'
    # cola y patas
    b+='<path d="M250 420 Q330 440 350 390 Q330 400 300 396" fill="#c8281c"/>'
    for x in (142,258): b+=f'<ellipse cx="{x}" cy="436" rx="38" ry="24" fill="url(#dr)"/>'+''.join(f'<path d="M{x+k} 452 l-3 12" stroke-width="5"/>' for k in (-18,0,18))
    # cuerpo
    b+='<ellipse cx="200" cy="332" rx="108" ry="106" fill="url(#dr)"/><ellipse cx="200" cy="350" rx="70" ry="82" fill="url(#vi)" stroke-width="3"/>'
    for k in range(5): b+=f'<path d="M{150} {300+k*28} q50 14 100 0" fill="none" stroke-width="3" opacity=".45"/>'
    # brazos
    for sgn in (-1,1):
        b+=f'<ellipse cx="{200+sgn*118}" cy="330" rx="26" ry="50" fill="url(#dr)" transform="rotate({sgn*-18} {200+sgn*118} 330)"/>'
        for k in (-12,0,12): b+=f'<path d="M{200+sgn*(130+k*0.6)+k*sgn*0.0} {376} l{k*0.25} 14" stroke-width="5"/>'
    # cabeza
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(60)} 120 Q{x(110)} 70 {x(104)} 20 Q{x(70)} 50 {x(40)} 94z" fill="#ffe9c0"/>'   # cuernos
        b+=f'<path d="M{x(96)} 168 l{sgn*30} -22 l{sgn*-4} 40z" fill="#c8281c"/>'                             # aletas
    b+='<ellipse cx="200" cy="176" rx="100" ry="82" fill="url(#dr)"/>'
    b+='<path d="M196 100 l4 -26 l4 26z M178 104 l-4 -20 l14 14z M222 104 l4 -20 l-14 14z" fill="#ffd34d"/>'
    b+='<ellipse cx="200" cy="212" rx="62" ry="42" fill="url(#vi)"/><ellipse cx="176" cy="206" rx="7" ry="9" fill="#7a1010" stroke-width="3"/><ellipse cx="224" cy="206" rx="7" ry="9" fill="#7a1010" stroke-width="3"/>'
    b+='<path d="M152 232 Q200 262 248 232" fill="none" stroke-width="5"/><path d="M168 240 l6 12 l6 -10 M232 240 l-6 12 l-6 -10" fill="#fff" stroke-width="3"/>'
    for sgn in (-1,1):
        x=200+sgn*44
        b+=f'<ellipse cx="{x}" cy="160" rx="22" ry="25" fill="#fff6c8"/><ellipse cx="{x}" cy="162" rx="7" ry="17" fill="#1d1030" stroke="none"/><circle cx="{x-3}" cy="154" r="3" fill="#fff" stroke="none"/>'
        b+=f'<path d="M{x-sgn*26} 144 L{x+sgn*30} 126" stroke-width="9" fill="none"/>'
    # humito/llamitas
    b+='<path d="M170 262 q-8 18 6 30 q6 -14 14 -10 q-2 -14 -20 -20z" fill="url(#fi)" stroke-width="3"/>'
    return svg('<g transform="translate(200 462) scale(.9) translate(-200 -462)">'+b+'</g>',d)

# ───── 4 · GOLEM DE CRISTAL ─────
def golem():
    d='''<linearGradient id="c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e8fbff"/><stop offset=".5" stop-color="#7fd4f5"/><stop offset="1" stop-color="#3a86d0"/></linearGradient>
    <linearGradient id="c2" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8ecff"/><stop offset="1" stop-color="#2a62b8"/></linearGradient>
    <linearGradient id="c3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8fd8ff"/></linearGradient>
    <radialGradient id="ey" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffffff"/><stop offset=".5" stop-color="#7ff0ff"/><stop offset="1" stop-color="#2fb0ff"/></radialGradient>'''
    b='<ellipse cx="200" cy="462" rx="140" ry="13" fill="rgba(0,0,0,.3)" stroke="none"/>'
    # piernas
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(30)} 380 L{x(100)} 380 L{x(110)} 450 L{x(24)} 452z" fill="url(#c2)"/><path d="M{x(30)} 380 L{x(64)} 450 M{x(100)} 380 L{x(64)} 450" fill="none" stroke-width="3" opacity=".5"/>'
    # torso
    b+='<path d="M110 230 L290 230 L316 330 L270 400 L130 400 L84 330z" fill="url(#c1)"/>'
    b+='<path d="M110 230 L200 330 L290 230 M84 330 L200 330 L316 330 M130 400 L200 330 L270 400" fill="none" stroke-width="3.5" opacity=".55"/>'
    b+='<path d="M200 290 L224 330 L200 372 L176 330z" fill="url(#ey)" stroke-width="3.5"/>'     # núcleo
    # hombros con picos
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(96)} 236 L{x(130)} 120 L{x(160)} 232z" fill="url(#c3)"/><path d="M{x(150)} 240 L{x(196)} 150 L{x(210)} 252z" fill="url(#c2)"/>'
        # brazos y puños
        b+=f'<path d="M{x(130)} 250 L{x(206)} 270 L{x(216)} 360 L{x(150)} 372 L{x(108)} 300z" fill="url(#c2)"/><path d="M{x(130)} 250 L{x(160)} 330 L{x(216)} 360" fill="none" stroke-width="3" opacity=".5"/>'
        b+=f'<path d="M{x(140)} 366 L{x(220)} 366 L{x(232)} 420 L{x(188)} 440 L{x(138)} 418z" fill="url(#c1)"/><path d="M{x(160)} 366 L{x(180)} 420 M{x(200)} 366 L{x(190)} 424" fill="none" stroke-width="3" opacity=".5"/>'
    # cabeza
    b+='<path d="M200 52 L284 108 L270 196 L200 226 L130 196 L116 108z" fill="url(#c1)"/>'
    b+='<path d="M200 52 L200 226 M116 108 L200 150 L284 108 M130 196 L200 150 L270 196" fill="none" stroke-width="3" opacity=".5"/>'
    b+='<path d="M170 60 L200 6 L230 60z M130 80 L96 24 L168 62z M270 80 L304 24 L232 62z" fill="url(#c3)"/>'   # corona de cristales
    for sgn in (-1,1):
        x=200+sgn*44
        b+=f'<path d="M{x-24} 148 L{x} 130 L{x+24} 148 L{x} 170z" fill="url(#ey)" stroke-width="3.5"/><circle cx="{x}" cy="150" r="5" fill="#0f3b8a" stroke="none"/>'
        b+=f'<path d="M{x-sgn*26} 136 L{x+sgn*30} 118" stroke-width="9" fill="none"/>'
    b+='<path d="M170 196 L200 208 L230 196" fill="none" stroke-width="5"/>'
    # destellos
    for (x,y,r) in ((60,200,12),(344,176,14),(70,330,9),(340,330,10)):
        b+=f'<path d="M{x} {y-r} Q{x} {y} {x+r} {y} Q{x} {y} {x} {y+r} Q{x} {y} {x-r} {y} Q{x} {y} {x} {y-r}z" fill="#fff" stroke="none" opacity=".9"/>'
    return svg('<g transform="translate(200 462) scale(.8) translate(-200 -462)">'+b+'</g>',d)

# ───── 5 · RAIJIN (DIOS DEL TRUENO) ─────
def raijin():
    d='''<radialGradient id="sk" cx=".4" cy=".3" r=".9"><stop offset="0" stop-color="#9a8cff"/><stop offset="1" stop-color="#4a3aa8"/></radialGradient>
    <radialGradient id="dm" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe6b0"/><stop offset="1" stop-color="#d8913a"/></radialGradient>
    <linearGradient id="bl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff9c0"/><stop offset="1" stop-color="#ffd034"/></linearGradient>
    <radialGradient id="cl" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#8c84d8"/></radialGradient>'''
    b='<ellipse cx="200" cy="462" rx="130" ry="12" fill="rgba(0,0,0,.3)" stroke="none"/>'
    # aro de tambores detrás
    for k in range(7):
        a=math.radians(-200+k*(220/6)); x=200+158*math.cos(a); y=212+138*math.sin(a)
        b+=f'<circle cx="{x:.0f}" cy="{y:.0f}" r="34" fill="url(#dm)"/><circle cx="{x:.0f}" cy="{y:.0f}" r="22" fill="#d6283a" stroke-width="3.5"/>'
        b+=f'<path d="M{x-8:.0f} {y:.0f} a8 8 0 1 1 8 8 M{x+8:.0f} {y:.0f} a8 8 0 1 0 -8 8" fill="none" stroke="#fff3d0" stroke-width="3.5"/>'
    # nube base
    for (x,y,r) in ((110,410,44),(200,420,54),(290,410,44),(150,436,36),(250,436,36)): b+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#cl)"/>'
    # cuerpo
    b+='<path d="M120 270 Q200 250 280 270 L300 400 Q200 430 100 400z" fill="url(#sk)"/>'
    b+='<path d="M160 300 q40 24 80 0 M154 340 q46 28 92 0" fill="none" stroke-width="4" opacity=".5"/>'
    b+='<path d="M96 350 Q200 392 304 350 l4 30 Q200 424 96 380z" fill="#ffd034"/>'
    # brazos con rayos
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(92)} 282 Q{x(150)} 300 {x(150)} 214" fill="none" stroke-width="30"/><path d="M{x(92)} 282 Q{x(150)} 300 {x(150)} 214" fill="none" stroke="#6a58d0" stroke-width="22"/>'
        b+=f'<circle cx="{x(150)}" cy="204" r="22" fill="url(#sk)"/>'
        b+=f'<path d="M{x(150)} 190 L{x(128)} 120 L{x(158)} 130 L{x(138)} 56 L{x(188)} 138 L{x(160)} 128 L{x(176)} 190z" fill="url(#bl)"/>'
    # cabeza
    for sgn in (-1,1):
        x=lambda v: 200+sgn*v
        b+=f'<path d="M{x(40)} 40 Q{x(96)} 10 {x(100)} 70 Q{x(90)} 56 {x(70)} 62z" fill="#f4f0ff"/><path d="M{x(70)} 44 Q{x(136)} 36 {x(122)} 112 Q{x(104)} 90 {x(86)} 96z" fill="#f4f0ff"/>'
    b+='<path d="M120 60 L132 8 L158 52 L182 -4 L200 50 L218 -4 L242 52 L268 8 L280 60z" fill="#f4f0ff"/>'
    b+='<ellipse cx="200" cy="146" rx="94" ry="92" fill="url(#sk)"/>'
    b+='<path d="M150 62 L164 22 L186 60z M250 62 L236 22 L214 60z" fill="#ffd34d"/>'   # cuernitos
    for sgn in (-1,1):
        x=200+sgn*42
        b+=f'<path d="M{x-26} 124 Q{x} 100 {x+26} 124 Q{x} 154 {x-26} 124z" fill="#fff6c8"/><circle cx="{x}" cy="126" r="10" fill="#1d1030" stroke="none"/><circle cx="{x-3}" cy="122" r="3" fill="#fff" stroke="none"/>'
        b+=f'<path d="M{x-sgn*30} 116 L{x+sgn*34} 96" stroke-width="10" fill="none"/>'
    b+='<path d="M170 186 Q200 214 230 186 Q200 174 170 186z" fill="#5a0e30"/><path d="M178 188 l7 10 l7 -9 l7 10 l7 -10 l7 9 l7 -10" fill="none" stroke="#fff6c8" stroke-width="3.5"/>'
    b+='<circle cx="132" cy="168" r="12" fill="#ff8fc8" stroke="none" opacity=".5"/><circle cx="268" cy="168" r="12" fill="#ff8fc8" stroke="none" opacity=".5"/>'
    return svg('<g transform="translate(200 462) scale(.86) translate(-200 -462)">'+b+'</g>',d)
GU={'g3_dragon':dragon,'g4_golem':golem,'g5_raijin':raijin}
