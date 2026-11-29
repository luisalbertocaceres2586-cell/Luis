O='#1d1030'
def svg(body, defs=''):
    return f'<svg xmlns="http://www.w3.org/2000/svg" width="400" height="480" viewBox="0 0 400 480"><defs>{defs}</defs><g stroke="{O}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">{body}</g></svg>'
def mir(x): return 400-x

# ───── 0 · PANDA DEL BAMBÚ ─────
def panda():
    d='''<radialGradient id="pw" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d9dfe8"/></radialGradient>
    <linearGradient id="bb" x1="0" x2="1"><stop offset="0" stop-color="#2f8f3e"/><stop offset=".5" stop-color="#7fe06a"/><stop offset="1" stop-color="#2a7a38"/></linearGradient>
    <linearGradient id="kasa" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9c77d"/><stop offset="1" stop-color="#b98a3c"/></linearGradient>'''
    b=''
    b+='<ellipse cx="200" cy="462" rx="130" ry="14" fill="rgba(0,0,0,.28)" stroke="none"/>'
    # bastón de bambú detrás
    b+='<rect x="322" y="96" width="26" height="356" rx="8" fill="url(#bb)"/>'+''.join(f'<rect x="318" y="{y}" width="34" height="9" rx="4" fill="#3d9c47"/>' for y in (150,230,310,390))
    b+='<path d="M335 96 q40 -30 56 -4 q-30 6 -56 4z" fill="#58c24f"/>'
    # piernas y cuerpo
    for x in (140,260): b+=f'<ellipse cx="{x}" cy="428" rx="46" ry="30" fill="#2a2234"/>'
    b+='<ellipse cx="200" cy="330" rx="124" ry="112" fill="url(#pw)"/>'
    b+='<ellipse cx="200" cy="350" rx="76" ry="70" fill="#f3f5fa" stroke-width="3"/>'
    # cinturón rojo
    b+='<path d="M92 326 q108 38 216 0 l0 30 q-108 38 -216 0z" fill="#d6283a"/><circle cx="200" cy="350" r="17" fill="#ffd34d"/>'
    # brazos
    b+='<ellipse cx="84" cy="318" rx="34" ry="62" fill="#2a2234" transform="rotate(14 84 318)"/>'
    b+='<ellipse cx="316" cy="306" rx="34" ry="62" fill="#2a2234" transform="rotate(-14 316 306)"/><ellipse cx="334" cy="262" rx="22" ry="20" fill="#2a2234"/>'
    # cabeza
    for x in (112,288): b+=f'<circle cx="{x}" cy="104" r="40" fill="#2a2234"/><circle cx="{x}" cy="108" r="17" fill="#6b4f7a" stroke="none"/>'
    b+='<ellipse cx="200" cy="178" rx="112" ry="98" fill="url(#pw)"/>'
    for sgn in (-1,1):
        x=200+sgn*52
        b+=f'<ellipse cx="{x}" cy="178" rx="31" ry="43" fill="#2a2234" transform="rotate({sgn*-24} {x} 178)"/>'
        b+=f'<circle cx="{x+sgn*2}" cy="176" r="15" fill="#fff" stroke="none"/><circle cx="{x}" cy="180" r="8" fill="#1d1030" stroke="none"/><circle cx="{x-3}" cy="176" r="3" fill="#fff" stroke="none"/>'
        b+=f'<path d="M{x-sgn*24} {146+(-sgn*0)} L{x+sgn*28} {134+sgn*0}" stroke-width="7" fill="none" transform="rotate({sgn*14} {x} 146)"/>'
    b+='<ellipse cx="200" cy="214" rx="18" ry="12" fill="#2a2234"/><path d="M200 226 v10 M176 240 q24 18 48 0" fill="none" stroke-width="4"/>'
    b+='<circle cx="150" cy="222" r="11" fill="#ff9aa8" stroke="none" opacity=".6"/><circle cx="250" cy="222" r="11" fill="#ff9aa8" stroke="none" opacity=".6"/>'
    # sombrero kasa + cinta
    b+='<path d="M60 126 Q200 -10 340 126 Q200 100 60 126z" fill="url(#kasa)"/><path d="M110 108 Q200 36 290 108" fill="none" stroke-width="3" opacity=".5"/><path d="M96 118 q104 22 208 0" fill="none" stroke="#d6283a" stroke-width="9"/>'
    return svg(b,d)

# ───── 1 · ESPÍRITU DEL CEREZO ─────
def cerezo():
    d='''<linearGradient id="tr" x1="0" x2="1"><stop offset="0" stop-color="#6b3f2a"/><stop offset=".5" stop-color="#a9694a"/><stop offset="1" stop-color="#6b3f2a"/></linearGradient>
    <radialGradient id="pk" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffe3ef"/><stop offset=".6" stop-color="#ff9cc4"/><stop offset="1" stop-color="#e0589a"/></radialGradient>'''
    b='<ellipse cx="200" cy="462" rx="140" ry="14" fill="rgba(0,0,0,.28)" stroke="none"/>'
    # raíces / pies
    b+='<path d="M120 452 q-40 4 -52 -12 q38 -4 62 -16z M280 452 q40 4 52 -12 q-38 -4 -62 -16z" fill="#6b3f2a"/>'
    # ramas-brazos
    b+='<path d="M132 290 Q70 270 44 214 Q36 196 52 190 Q62 214 96 238 Q118 252 140 258z" fill="url(#tr)"/>'
    b+='<path d="M268 290 Q330 270 356 214 Q364 196 348 190 Q338 214 304 238 Q282 252 260 258z" fill="url(#tr)"/>'
    for (x,y) in ((52,192),(346,192)):
        for k in range(5):
            import math; a=k*72*math.pi/180-1.57; b+=f'<circle cx="{x+math.cos(a)*13:.1f}" cy="{y+math.sin(a)*13:.1f}" r="9" fill="#ffc3dc"/>'
        b+=f'<circle cx="{x}" cy="{y}" r="6" fill="#ffd34d"/>'
    # tronco-cuerpo
    b+='<path d="M120 452 Q96 340 128 232 Q200 200 272 232 Q304 340 280 452 Q200 470 120 452z" fill="url(#tr)"/>'
    b+='<path d="M150 400 q10 -40 -2 -90 M250 410 q-8 -50 4 -96" fill="none" stroke-width="3" opacity=".35"/>'
    # copa de flores
    for (x,y,r) in ((120,150,56),(280,150,56),(200,96,70),(150,100,52),(250,100,52),(200,170,64),(86,190,36),(314,190,36)):
        b+=f'<circle cx="{x}" cy="{y}" r="{r}" fill="url(#pk)"/>'
    import random; random.seed(4)
    for _ in range(26):
        x=random.randint(70,330); y=random.randint(50,200); b+=f'<circle cx="{x}" cy="{y}" r="5" fill="#fff0f6" stroke="none" opacity=".8"/>'
    # cara
    for sgn in (-1,1):
        x=200+sgn*40
        b+=f'<ellipse cx="{x}" cy="278" rx="20" ry="24" fill="#fff"/><circle cx="{x}" cy="282" r="11" fill="#2a1030" stroke="none"/><circle cx="{x-3}" cy="277" r="4" fill="#fff" stroke="none"/>'
        b+=f'<path d="M{x-sgn*20} {254} L{x+sgn*22} {242}" stroke-width="7" fill="none" transform="rotate({sgn*10} {x} 248)"/>'
        b+=f'<circle cx="{200+sgn*72}" cy="310" r="13" fill="#ff8fb4" stroke="none" opacity=".7"/>'
    b+='<path d="M170 322 q30 26 60 0 q-30 -8 -60 0z" fill="#7a2a3a"/>'
    # pétalos
    for (x,y) in ((60,330),(342,350),(90,410),(318,300),(40,280),(364,270)): b+=f'<ellipse cx="{x}" cy="{y}" rx="8" ry="5" fill="#ffc3dc" stroke-width="2" transform="rotate(30 {x} {y})"/>'
    return svg(b,d)

# ───── 2 · GRAN FAROLILLO ─────
def farolillo():
    d='''<radialGradient id="gl" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffe9a0" stop-opacity=".9"/><stop offset="1" stop-color="#ffb347" stop-opacity="0"/></radialGradient>
    <radialGradient id="lb" cx=".4" cy=".35" r=".85"><stop offset="0" stop-color="#ffd27a"/><stop offset=".45" stop-color="#ff8a3c"/><stop offset="1" stop-color="#c8321c"/></radialGradient>'''
    b='<ellipse cx="200" cy="462" rx="120" ry="13" fill="rgba(0,0,0,.28)" stroke="none"/>'
    b+='<circle cx="200" cy="250" r="188" fill="url(#gl)" stroke="none"/>'
    # piernas
    for x in (150,250): b+=f'<path d="M{x} 410 v36" stroke-width="12" fill="none"/><path d="M{x-24} 448 q24 -22 48 0 q-4 14 -24 14 q-20 0 -24 -14z" fill="#3a2a4a"/>'
    # brazos
    b+='<path d="M72 270 Q30 290 40 340" fill="none" stroke-width="14"/><circle cx="40" cy="346" r="20" fill="#ffd27a"/>'
    b+='<path d="M328 270 Q370 290 360 340" fill="none" stroke-width="14"/><circle cx="360" cy="346" r="20" fill="#ffd27a"/>'
    # cuerpo: farolillo
    b+='<ellipse cx="200" cy="262" rx="132" ry="156" fill="url(#lb)"/>'
    for k,(ry) in enumerate((150,118,80,34)):
        pass
    for dy in (-96,-52,0,52,96): b+=f'<path d="M{200-132*(1-(dy/160)**2)**.5:.0f} {262+dy} Q200 {262+dy+14} {200+132*(1-(dy/160)**2)**.5:.0f} {262+dy}" fill="none" stroke-width="3.5" opacity=".55"/>'
    b+='<rect x="120" y="96" width="160" height="30" rx="10" fill="#2a1a3a"/><rect x="132" y="394" width="136" height="26" rx="10" fill="#2a1a3a"/>'
    b+='<path d="M180 66 q20 -34 40 0" fill="none" stroke-width="7"/><circle cx="200" cy="62" r="9" fill="#ffd34d"/>'
    # borlas
    b+='<path d="M200 420 v20" stroke-width="5"/><path d="M186 438 h28 l6 30 h-40z" fill="#ffd34d"/>'
    # cara
    for sgn in (-1,1):
        x=200+sgn*50
        b+=f'<path d="M{x-24} 232 Q{x} 196 {x+24} 232 Q{x} 254 {x-24} 232z" fill="#fff6c8"/><circle cx="{x}" cy="230" r="10" fill="#7a1010" stroke="none"/>'
        b+=f'<path d="M{x-sgn*26} 204 L{x+sgn*28} 218" stroke-width="9" fill="none" transform="rotate({sgn*-4} {x} 210)"/>'
    b+='<path d="M150 290 Q200 340 250 290 Q200 306 150 290z" fill="#5a0e12"/><path d="M172 296 l8 12 l8 -10 l8 12 l8 -12 l8 10 l8 -12" fill="none" stroke="#fff6c8" stroke-width="4"/>'
    b+='<circle cx="134" cy="286" r="14" fill="#ff5a4a" stroke="none" opacity=".5"/><circle cx="266" cy="286" r="14" fill="#ff5a4a" stroke="none" opacity=".5"/>'
    return svg(b,d)
GU={'g0_panda':panda,'g1_cerezo':cerezo,'g2_farolillo':farolillo}
