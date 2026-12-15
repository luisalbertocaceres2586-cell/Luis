"""Recorta las 13 hojas de Sakura (assets/_originales/sakura_nivel1/hoja_*.png) en 130 cuadros, iguala su tamaño al de la Sakura normal
y calcula pies (ax,ay) y llama. Escribe frames/, frames_juego/ en assets/characters/sakura_nivel1/. Luego: manifest.json/js se arman con los metadatos de META.
Uso: python3 tools/procesar_sakura_nivel1.py   (requiere pillow, numpy, scipy)"""
import json, os, shutil, sys
import numpy as np
from PIL import Image
from scipy import ndimage as ndi

import os
REPO=os.path.abspath(os.path.join(os.path.dirname(__file__),'..'))+'/'
ORIG=REPO+'assets/_originales/sakura_nivel1/'
# orden de subida -> hoja
HOJAS=[(n,n,g) for n,g in [('antorcha_idle','antorcha'),('antorcha_caminar','antorcha'),('antorcha_correr','antorcha'),('antorcha_salto','antorcha'),('antorcha_trote','antorcha'),('antorcha_ataque','antorcha'),('antorcha_recoger','antorcha'),('empujar_ciclo','empuje'),('empujar_transicion','empuje'),('reaccion_dano','expresion'),('movimientos_extra','expresion'),('emociones','expresion'),('antorcha_acciones','antorcha'),('antorcha_dash_a','antorcha'),('antorcha_dash_b','antorcha'),('antorcha_aire_a','antorcha'),('antorcha_aire_pared','antorcha'),('antorcha_aire_b','antorcha'),('sentada','expresion'),('camara','expresion')]]
def rgb_pink(a):
    r,g,b=[a[...,i].astype(float)/255 for i in range(3)]
    mx=np.maximum(np.maximum(r,g),b); mn=np.minimum(np.minimum(r,g),b)
    s=np.where(mx>0,(mx-mn)/np.maximum(mx,1e-6),0)
    # rosa/magenta: r alto, b medio-alto, g bajo
    return (r>0.55)&(b>0.35)&(g<r-0.12)&(g<b-0.02)&(s>0.2)
def rgb_fuego(a):
    r,g,b=[a[...,i].astype(int) for i in range(3)]
    return (r>215)&(g>110)&(b<130)&(g>0.38*r)&(a[...,3]>200)

def _por_componentes(sub, a_sub, W):
    """Intenta separar los 5 personajes de una fila por componentes conectados (los trozos sueltos: pies, chispas, llamas se unen al personaje más cercano).
    Devuelve 5 recortes o None si los personajes se tocan entre sí."""
    lab, n = ndi.label(ndi.binary_dilation(sub, iterations=5))
    if n < 5: return None
    info = []
    for i in range(1, n + 1):
        ys, xs = np.where((lab == i) & sub)
        if len(xs) < 20: continue
        info.append(dict(i=i, n=len(xs), x0=xs.min(), x1=xs.max(), y0=ys.min(), y1=ys.max(), cx=(xs.min() + xs.max()) / 2))
    mayores = sorted(info, key=lambda d: -d['n'])[:5]
    if len(mayores) < 5 or min(d['n'] for d in mayores) < 0.25 * max(d['n'] for d in mayores): return None
    mayores.sort(key=lambda d: d['cx'])
    # cada personaje debe caer en su columna esperada
    for c, d in enumerate(mayores):
        if int(d['cx'] // (W / 5)) != c: return None
    grupos = [[d['i']] for d in mayores]
    ids_may = {d['i'] for d in mayores}
    for d in info:
        if d['i'] in ids_may: continue
        mejor, dist = None, 1e9
        for c, m in enumerate(mayores):
            dx = max(m['x0'] - d['x1'], d['x0'] - m['x1'], 0); dy = max(m['y0'] - d['y1'], d['y0'] - m['y1'], 0)
            dd = (dx * dx + dy * dy) ** .5
            if dd < dist: mejor, dist = c, dd
        if dist < 160: grupos[mejor].append(d['i'])
    out = []
    for g in grupos:
        keep = np.isin(lab, g) & sub
        ys, xs = np.where(keep)
        ya, yb, xa, xb = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
        fr = a_sub[ya:yb, xa:xb].copy(); fr[~keep[ya:yb, xa:xb]] = 0
        out.append(fr)
    return out

def cortar(im):
    a=np.array(im); m=a[...,3]>20
    H,W=m.shape
    fila=m.sum(1).astype(float)
    ymid=int(np.argmin(fila[int(H*.40):int(H*.62)]+0.001*np.abs(np.arange(int(H*.40),int(H*.62))-H//2)))+int(H*.40)
    bandas=[(0,ymid),(ymid,H)]
    frames=[]
    for (y0,y1) in bandas:
        sub=m[y0:y1]
        comp=_por_componentes(sub,a[y0:y1],W)
        if comp is not None:
            frames.extend(comp); continue
        col=sub.sum(0).astype(float)
        cortes=[0]
        for k in range(1,5):
            e=int(W*k/5); lo,hi=e-int(W*.045),e+int(W*.045)
            seg=col[lo:hi]+0.01*np.abs(np.arange(lo,hi)-e)
            cortes.append(lo+int(np.argmin(seg)))
        cortes.append(W)
        for c in range(5):
            xa,xb=cortes[c],cortes[c+1]
            mm=sub[:,xa:xb]
            lab,n=ndi.label(ndi.binary_dilation(mm,iterations=6))
            if n==0 or mm.sum()<200: frames.append(None); continue
            tam=[(lab==i).sum() for i in range(1,n+1)]; mayor=max(tam)
            keep=np.zeros_like(mm)
            for i,t in enumerate(tam,1):
                if t>=mayor*0.003: keep|=(lab==i)
            keep&=mm
            ys,xs=np.where(keep)
            ya,yb,xa2,xb2=ys.min(),ys.max()+1,xs.min(),xs.max()+1
            fr=a[y0:y1,xa:xb][ya:yb,xa2:xb2].copy()
            fr[~keep[ya:yb,xa2:xb2]]=0
            frames.append(fr)
    return frames

def area_rosa(fr):
    return int(rgb_pink(fr).sum())
def FUEGO(a):
    r,g,b=[a[...,i].astype(int) for i in range(3)]
    return (r>200)&(g>100)&(b<0.55*g)&(g>0.35*r)&(a[...,3]>200)
META={
'antorcha_idle':dict(grupo='antorcha',fps=8,loop=True,titulo='Reposo con antorcha',
  desc='Sakura quieta de perfil sosteniendo la antorcha encendida; respira, la cola y la bufanda se mecen y la llama cambia de forma en cada cuadro.',
  frames=['respira_1','respira_2','respira_3','respira_4','respira_5','respira_6','respira_7','respira_8','respira_9','respira_10'],etq=['antorcha','reposo','idle','fuego','cueva','noche']),
'antorcha_caminar':dict(grupo='antorcha',fps=12,loop=True,titulo='Caminar con antorcha',
  desc='Ciclo de caminata de 10 cuadros con la antorcha en la mano delantera; la llama se inclina hacia atrás y sube y baja con cada paso.',
  frames=['contacto_1','bajada_1','paso_1','alto_1','contacto_2','contacto_3','bajada_2','paso_2','alto_2','transicion'],etq=['antorcha','caminar','walk','fuego']),
'antorcha_correr':dict(grupo='antorcha',fps=16,loop=True,titulo='Correr con antorcha',
  desc='Carrera con el torso inclinado y la antorcha firme al frente; la llama se estira hacia atrás con brasas.',
  frames=['impulso_1','vuelo_1','contacto_1','absorcion_1','impulso_2','vuelo_2','contacto_2','absorcion_2','recupera_1','recupera_2'],etq=['antorcha','correr','run','fuego','velocidad']),
'antorcha_trote':dict(grupo='antorcha',fps=14,loop=True,titulo='Trote con antorcha',
  desc='Trote ligero entre caminar y correr, con rodillas altas y la antorcha estable; útil para velocidades medias.',
  frames=['trote_1','trote_2','trote_3','trote_4','trote_5','trote_6','trote_7','trote_8','trote_9','trote_10'],etq=['antorcha','trote','correr','fuego']),
'antorcha_salto':dict(grupo='antorcha',fps=12,loop=False,titulo='Salto con antorcha',
  desc='Salto completo con la antorcha en la mano: preparación, impulso, ascenso, cima, caída y aterrizaje; la llama se aplasta al subir y se estira al caer.',
  frames=['prepara','impulso','despegue','asciende','asciende_alto','cima','cae','cae_rapido','aterriza','recupera'],etq=['antorcha','salto','jump','aire','fuego']),
'antorcha_ataque':dict(grupo='antorcha',fps=20,loop=False,titulo='Ataque con la antorcha',
  desc='Sakura agita la antorcha como arma: prepara el golpe, barre el aire con un arco de fuego y recupera la postura.',
  frames=['guardia','prepara','carga','tajo_1','tajo_2','tajo_3','recupera_1','recupera_2','recupera_3','guardia_final'],etq=['antorcha','ataque','fuego','tajo','combate']),
'antorcha_recoger':dict(grupo='antorcha',fps=8,loop=False,titulo='Recoger y encender la antorcha',
  desc='Sakura recoge una antorcha apagada del suelo, la levanta, la enciende y la sostiene en alto; después la suelta. Los cuadros con la antorcha apagada sirven para el momento de encenderla.',
  frames=['recoge_suelo','levanta','alza_apagada','al_frente_apagada','enciende_en_suelo','alza_encendida','apagada_costado','apagada_baja','camina_apagada','suelta_encendida'],etq=['antorcha','recoger','encender','apagada','item']),
'antorcha_acciones':dict(grupo='antorcha',fps=8,loop=False,titulo='Acciones con la antorcha',
  desc='Acciones de iluminar: agachada acercando la llama al suelo, antorcha al cielo, al frente, junto a la cara, al suelo, guardada a la espalda y lanzada.',
  frames=['agachada_ilumina_suelo','levanta','alza_al_cielo','ilumina_al_frente','agachada_prende','mira_arriba_alza','examina_cerca','ilumina_suelo','guarda_espalda','suelta_lanza'],etq=['antorcha','iluminar','examinar','cueva','acertijo']),
'empujar_ciclo':dict(grupo='empuje',fps=10,loop=True,titulo='Empujar la carreta (ciclo)',
  desc='Ciclo de empuje con las palmas abiertas al frente, cuerpo inclinado y pasos pesados; se dibuja sin carreta, pegada a ella en el juego.',
  frames=['empuja_1','empuja_2','empuja_3','empuja_4','empuja_5','empuja_6','empuja_7','empuja_8','empuja_9','empuja_10'],etq=['empujar','carreta','esfuerzo','peso']),
'empujar_transicion':dict(grupo='empuje',fps=10,loop=False,titulo='Empujar la carreta (inicio, esfuerzo y fin)',
  desc='Cuadros sueltos del empuje: acercarse, apoyar las manos, esfuerzo fuerte con los ojos cerrados, soltar y recuperar el aliento.',
  frames=['acerca','apoya_manos','empuja','esfuerzo_fuerte','esfuerzo_maximo','esfuerzo_agachada','empuje_firme','afloja','suelta_puno','recupera'],etq=['empujar','carreta','esfuerzo','transicion']),
'reaccion_dano':dict(grupo='expresion',fps=10,loop=False,titulo='Reacción al golpe',
  desc='Secuencia completa de daño sin sangre: sorpresa, golpe, salir despedida, caer, quedar aturdida en el suelo, levantarse y volver a la guardia.',
  frames=['sorpresa','recibe_golpe','despedida','en_el_aire','cae','aturdida_suelo','se_apoya','de_rodillas','se_endereza','guardia'],etq=['dano','golpe','caida','aturdida','levantarse']),
'movimientos_extra':dict(grupo='expresion',fps=10,loop=False,titulo='Movimientos extra',
  desc='Agachada, avance agachada, salto con golpe, patada voladora, patada alta, voltereta, aterrizaje en cuclillas, arrodillada y guardia con grito.',
  frames=['agachada_quieta','agachada_lista','salto_golpe','patada_voladora','patada_alta','voltereta','aterriza_cuclillas','arrodillada','guardia_avance','guardia_grito'],etq=['agachar','patada','voltereta','combate','movimiento']),
'emociones':dict(grupo='expresion',fps=8,loop=False,titulo='Emociones y reacciones',
  desc='Sakura expresiva de perfil: observa agachada, ríe, brinca, mira asombrada hacia arriba, trota atenta, se asusta, piensa, celebra, saluda y cierra los ojos con orgullo.',
  frames=['observa_agachada','rie_puno','brinca','mira_arriba','trota_atenta','susto','piensa','celebra','saluda','ojos_cerrados'],etq=['emocion','susto','piensa','celebra','saluda','sorpresa']),
'antorcha_dash_a':dict(grupo='antorcha',fps=14,loop=False,titulo='Dash, deslizar y kunai con antorcha (A)',
  desc='Sakura con la antorcha encendida: agachada, impulso, dash con estela de fuego, frenado con polvo, deslizamiento por el suelo y lanzamiento de kunai.',
  frames=['agachada_quieta', 'agachada_avanza', 'impulso', 'salto_dash', 'dash_estela', 'frena_polvo', 'desliza_suelo', 'sale_agachada', 'lanza_kunai', 'recupera_kunai'],etq=['antorcha', 'dash', 'deslizar', 'kunai', 'agachada']),
'antorcha_dash_b':dict(grupo='antorcha',fps=14,loop=False,titulo='Dash, deslizar y kunai con antorcha (B)',
  desc='Segunda versión de la hoja anterior, con pequeñas variaciones de pose; sirve para alternar y que el movimiento no se vea repetido.',
  frames=['agachada_quieta', 'agachada_avanza', 'impulso', 'salto_dash', 'dash_estela', 'frena_polvo', 'desliza_suelo', 'sale_agachada', 'lanza_kunai', 'recupera_kunai'],etq=['antorcha', 'dash', 'deslizar', 'kunai', 'agachada']),
'antorcha_aire_a':dict(grupo='antorcha',fps=12,loop=False,titulo='Salto y planeo con antorcha (A)',
  desc='Despegue sobre una pierna, ascenso con la rodilla arriba y la antorcha en alto, y planeo con los brazos abiertos.',
  frames=['despega', 'sube_1', 'sube_2', 'sube_3', 'sube_4', 'planea_1', 'planea_2', 'planea_3', 'planea_4', 'planea_5'],etq=['antorcha', 'salto', 'planeo', 'aire']),
'antorcha_aire_pared':dict(grupo='antorcha',fps=12,loop=False,titulo='Pared y planeo con antorcha',
  desc='Alcanza algo arriba, sube con la antorcha en alto, se agarra de un poste o pared (cuadro 6) y planea con los brazos abiertos.',
  frames=['alcanza_arriba', 'sube_a', 'sube_b', 'sube_c', 'sube_d', 'agarra_poste', 'planea_a', 'planea_b', 'planea_c', 'planea_d'],etq=['antorcha', 'pared', 'poste', 'planeo', 'aire']),
'antorcha_aire_b':dict(grupo='antorcha',fps=12,loop=False,titulo='Salto largo y aterrizaje con antorcha (B)',
  desc='Despegue, ascenso, brazos abiertos en el aire, descenso y aterrizaje en cuclillas con la antorcha en alto.',
  frames=['despega_pierna', 'rodilla_alta', 'sube', 'sube_alto', 'abre_brazos', 'baja_1', 'baja_2', 'baja_3', 'aterriza_1', 'aterriza_2'],etq=['antorcha', 'salto', 'aterrizaje', 'aire']),
'sentada':dict(grupo='expresion',fps=6,loop=False,titulo='Sentada, aburrida y dormida',
  desc='Sakura se sienta abrazando las rodillas, cruza las piernas, apoya la mejilla en la mano, bosteza, cabecea, se acuesta a dormir y se levanta.',
  frames=['sienta_abraza', 'sentada_neutral', 'aburrida_mano_mejilla', 'bosteza', 'durmiendo_acostada', 'abraza_rodillas', 'dormita_cabeza_baja', 'cabecea', 'apoya_manos_levantarse', 'se_levanta'],etq=['sentada', 'aburrida', 'dormir', 'bostezo', 'levantarse', 'descanso']),
'camara':dict(grupo='expresion',fps=6,loop=False,titulo='Expresiones mirando a la cámara',
  desc='Sakura de frente, muy expresiva: brava señalando, detente, regaño con el dedo, pensativa, brazos cruzados enojada, risa, encogida de hombros, susto con las manos en las mejillas, triste y preocupada, y enojada otra vez.',
  frames=['brava_senala', 'detente', 'regana_dedo', 'mano_barbilla', 'brazos_cruzados', 'rie_ojos_cerrados', 'encoge_hombros', 'susto_manos_mejillas', 'triste_preocupada', 'brava_senala_2'],etq=['frente', 'enojada', 'molesta', 'risa', 'susto', 'triste', 'pensativa', 'camara']),
}

crudo={}
for code,nombre,grupo in HOJAS:
    crudo[nombre]=cortar(Image.open(ORIG+'hoja_'+nombre+'.png').convert('RGBA'))
ref=[]
for sub in ['idle','walk','run']:
    for k in range(1,11):
        ref.append(area_rosa(np.array(Image.open(REPO+f'assets/characters/sakura_assets/sakura/frames/{sub}/sakura_{sub}_{k:02d}.png').convert('RGBA'))))
REF=np.median(ref)
# escala por hoja (área rosa mediana -> igual que Sakura actual)
esc={}
for n,fr in crudo.items():
    ar=[area_rosa(f) for f in fr if f is not None]
    sc=float(np.sqrt(REF/np.median(ar)))
    if META[n]['grupo']=='expresion':
        hh=[f.shape[0] for f in fr if f is not None and f.shape[0]>f.shape[1]*1.1]
        sh=496/np.median(hh) if hh else sc
        sc=float(np.sqrt(sc*sh))
    esc[n]=float(np.clip(sc,0.75,1.35))
print({k:round(v,3) for k,v in esc.items()})
base=REPO+'assets/characters/sakura_nivel1/'
for d in ['frames','frames_juego']:
    if os.path.exists(base+d): shutil.rmtree(base+d)
    os.makedirs(base+d)
man={}
for n,fr in crudo.items():
    m=META[n]; s=esc[n]; lista=[]
    os.makedirs(base+f'frames/{n}'); os.makedirs(base+f'frames_juego/{n}')
    for i,f in enumerate(fr,1):
        im=Image.fromarray(f); w0,h0=im.size
        W,H=max(4,round(w0*s)),max(4,round(h0*s))
        im=im.resize((W,H),Image.LANCZOS)
        a=np.array(im); m_=a[...,3]>40
        fue=FUEGO(a)&m_
        cuerpo=m_&~FUEGO(a) if n.startswith('antorcha') else m_
        ys,xs=np.where(cuerpo)
        yb=ys.max()+1; alto=yb-ys.min()
        franja=ys>=yb-max(6,int(alto*0.12))
        ax=float(xs[franja].mean()); ay=float(yb)
        llama=None
        if n.startswith('antorcha') and fue.sum()>=400:
            fy,fx=np.where(fue)
            # llama = parte más alta o más densa: centroide de los píxeles de fuego
            llama=dict(x=round(float(fx.mean()-ax),1),y=round(float(fy.mean()-ay),1),r=round(float(np.sqrt(fue.sum())),1))
        # pad
        pad=3; can=Image.new('RGBA',(W+2*pad,H+2*pad),(0,0,0,0)); can.paste(im,(pad,pad)); 
        ax+=pad; ay+=pad
        if llama: pass
        W2,H2=can.size
        nom=f'{n}_{i:02d}'
        can.save(base+f'frames/{n}/{nom}.png',optimize=True)
        can.resize((max(2,W2//2),max(2,H2//2)),Image.LANCZOS).save(base+f'frames_juego/{n}/{nom}.png',optimize=True)
        lista.append(dict(file=f'frames/{n}/{nom}.png',nombre=m['frames'][i-1],w=W2,h=H2,ax=round(ax,1),ay=round(ay,1),**({'llama':llama} if llama else {})))
    man[n]=dict(grupo=m['grupo'],titulo=m['titulo'],descripcion=m['desc'],fps=m['fps'],loop=m['loop'],etiquetas=m['etq'],escala_aplicada=round(s,3),frames=lista)

print('ok',sum(len(v['frames']) for v in man.values()))

# ---- manifiesto y descripciones del banco de arte
orden=[n for _,n,_ in HOJAS]
out={'revision':2,'personaje':'Sakura Eve','descripcion':'Sakura del Nivel 1. Hojas de perfil (mira a la DERECHA) y una de frente (camara). Geometría w/h/ax/ay en píxeles del cuadro completo (frames/); frames_juego/ son la mitad de tamaño con la misma geometría. ax,ay = punto de los pies. llama = centro de la llama respecto de los pies (dx,dy) y radio r.','facing':'right','pivot':'feet','juego':{'carpeta':'frames_juego/','res':0.5},'hojas':{k:man[k] for k in orden}}
json.dump(out,open(base+'manifest.json','w'),ensure_ascii=False,indent=1)
open(base+'manifest.js','w',encoding='utf8').write('/* GENERADO por tools/procesar_sakura_nivel1.py desde manifest.json. Sakura del Nivel 1: antorcha, empuje, expresiones. */\nwindow.SAKURA_NIVEL1='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n')
dp=REPO+'assets/descripciones.json'; d=json.load(open(dp,encoding='utf8'))
USO={'antorcha':'Se dibuja en lugar de Sakura normal cuando hay oscuridad (antorcha en mano).','empuje':'Se dibuja cuando Sakura empuja una carreta.','expresion':'Reacciones y emociones según lo que pasa en el nivel (susto, aburrimiento, alegría, enfado, daño).'}
for k in orden:
    h=man[k]
    d['assets/characters/sakura_nivel1/frames/%s/%s_01'%(k,k)]={'nombre':'Sakura (Nivel 1): '+h['titulo'].lower(),'descripcion':h['descripcion']+' Hoja de 10 cuadros'+(', de frente.' if k=='camara' else ', de perfil mirando a la derecha.'),'etiquetas':['sakura','heroe','nivel1']+h['etiquetas'],'uso':USO[h['grupo']]}
json.dump(d,open(dp,'w',encoding='utf8'),ensure_ascii=False,indent=1)
print('manifiesto y descripciones listos:',len(orden),'hojas')
