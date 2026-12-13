#!/usr/bin/env python3
"""Procesa las 12 hojas «v2» del Nivel 2 (Sakura rosa, Antarez, interfaz táctil, retos y recompensas).

Uso:  python3 tools/procesar_nivel2_v2.py            (idempotente; luego:  npm run webp && npm run banco && npm run precache)

Entrada : assets/_originales/nivel2_hojas_v2/hojaNN_*.png   (RGBA con transparencia real, 1536×1024, 5×2 u 4×2 sprites)
Salida  :
  · assets/nivel2/vehiculos/…      Sakura y Antarez en alfombra / vagoneta / tabla (lienzo común por familia, ancla centro-abajo)
  · assets/nivel2/interfaz/…       tutorial táctil: manos, botón SALTAR, carteles de carril, huella de Zorrito, flecha, burbuja
  · assets/nivel2/recompensas/…    orbes del reto relámpago, cofres de gemas, gema prisma, estrellas, medalla del jefe
  · assets/banco-sin-usar/n2-…/    el resto (vistas de 8 direcciones, saltos, carrera, variantes) a tamaño completo, listo para otros mundos
  · assets/nivel2/manifest.js      ids nuevos/actualizados de vehículos (con «alto» = altura de dibujo recomendada)
  · assets/descripciones.json      nombre + descripción + uso + etiquetas de CADA imagen (las lee el banco de arte)
  · LEEME.md en cada carpeta nueva
El corte separa por componentes conexas (no por cuadrícula rígida): los cuerpos grandes son «semillas» y las piezas sueltas
(pétalos, chispas, humo) se pegan a la semilla más cercana.
"""
import os, re, sys, json, shutil
import numpy as np, cv2
from PIL import Image

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = lambda *p: os.path.join(RAIZ, 'assets', *p)
SRC = A('_originales', 'nivel2_hojas_v2')
HOJAS = {  # clave → (archivo, columnas, filas)
    'h01': ('hoja01_sakura_alfombra.png', 5, 2), 'h02': ('hoja02_sakura_vagoneta_tabla.png', 5, 2), 'h03': ('hoja03_antarez_azul.png', 5, 2),
    'h04': ('hoja04_antarez_negro.png', 5, 2), 'h05': ('hoja05_interfaz_tutorial.png', 5, 2), 'h06': ('hoja06_retos_recompensas.png', 5, 2),
    'h07': ('hoja07_sakura_mixta_a.png', 5, 2), 'h08': ('hoja08_sakura_mixta_b.png', 5, 2), 'h09': ('hoja09_sakura_vistas_a.png', 4, 2),
    'h10': ('hoja10_sakura_vistas_b.png', 4, 2), 'h11': ('hoja11_sakura_salto.png', 4, 2), 'h12': ('hoja12_sakura_carrera_golpes.png', 4, 2)}

# ───────────────────────── textos base ─────────────────────────
SAK = 'Sakura, ninja chibi de pelo rosa con puntas moradas, banda plateada con hoja y bufanda rosa'
ANT = 'Antarez (antes Kage), ninja chibi de pelo plateado-azulado en puntas, banda plateada, ojos ámbar, bufanda roja y armadura plateada sobre ropa azul marino'
ALF = 'alfombra mágica violeta con doble borde dorado, rombos turquesa y borlas doradas'
ALFA = 'alfombra mágica azul real con borde dorado, rombos turquesa y borlas doradas'
CAR = 'vagoneta de mina de madera con bandas de hierro azul-grisáceo y ruedas oscuras con cubo dorado'
COMPLETA = 'Cuerpo completo visible encima (rodillas, piernas y manos apoyadas): nada la tapa ni la corta.'

def T(*tags): return ['nivel2'] + list(tags)

# ───────────────────────── sprites que usa el Nivel 2 ─────────────────────────
# (hoja, índice, destino sin extensión relativo a assets/, familia de lienzo, nombre, descripción, uso, etiquetas)
V = 'nivel2/vehiculos/'
USADOS = []
def u(h, i, dest, fam, nombre, desc, uso, tags): USADOS.append((h, i, dest, fam, nombre, desc, uso, tags))

# Sakura en alfombra (hoja 01; «sube» sale de la hoja 08 porque es la única con la proa claramente hacia arriba)
sk = lambda *t: T('heroe', 'sakura', 'alfombra', 'vehiculo', *t)
u('h01', 1, V + 'alfombra_sakura_planeo_00', 'alf_sak', 'Sakura en alfombra: planeo A', f'{SAK}, a gatas ENCIMA de una {ALF}. Vuelo estable, mirada seria al frente, bufanda y coleta hacia atrás. {COMPLETA}', 'Vuelo normal en el mundo del cielo y en los puentes; cuadro 1 de 2 del planeo (alterna con planeo B). Reutilizable en cualquier mundo con alfombra voladora.', sk('planeo', 'animacion'))
u('h01', 2, V + 'alfombra_sakura_planeo_01', 'alf_sak', 'Sakura en alfombra: planeo B', f'{SAK}, a gatas sobre una {ALF}; la alfombra ondula (cola levantada, centro hundido) y el pelo y la bufanda están en otra fase. Cuadro alterno del planeo.', 'Cuadro 2 de 2 del planeo: alternar con planeo A unas 5 veces por segundo da la sensación de vuelo.', sk('planeo', 'animacion'))
u('h08', 3, V + 'alfombra_sakura_sube', 'alf_sak', 'Sakura en alfombra: subiendo', f'{SAK} sobre una alfombra violeta con la proa inclinada hacia arriba (≈15°); Sakura se inclina hacia delante, pelo y bufanda caen hacia atrás.', 'Al subir de carril o con velocidad vertical positiva (vz > 160) en la alfombra.', sk('sube', 'ascenso'))
u('h01', 4, V + 'alfombra_sakura_baja', 'alf_sak', 'Sakura en alfombra: bajando', f'{SAK} sobre una alfombra con la proa inclinada hacia abajo; boca abierta de sorpresa, pelo y bufanda se levantan.', 'Al bajar de carril o con velocidad vertical negativa (vz < -160).', sk('baja', 'descenso'))
u('h01', 5, V + 'alfombra_sakura_giro', 'alf_sak', 'Sakura en alfombra: cambio de carril', f'{SAK} sobre una alfombra ladeada (banking) agarrando el borde con una mano e inclinándose hacia el giro.', 'Mientras el vehículo cambia de carril (la posición visual aún no llegó al carril destino).', sk('giro', 'carril'))
u('h01', 6, V + 'alfombra_sakura_impulso', 'alf_sak', 'Sakura en alfombra: impulso', f'{SAK} pegada a la alfombra en postura aerodinámica, con estela dorada y celeste detrás y la bufanda tensa. Ojos decididos.', 'Con el turbo (S.boost > 0): acierto de puerta, flechas de salto, poder de velocidad.', sk('impulso', 'turbo', 'velocidad'))
u('h01', 7, V + 'alfombra_sakura_golpe', 'alf_sak', 'Sakura en alfombra: golpe', f'{SAK} sobre la alfombra con gesto de dolor (ojos cerrados, boca apretada), un destello blanco sobre la cabeza y las borlas sacudidas.', 'Instante del daño (S.inv recién activado). Reutilizable para cualquier golpe en vuelo.', sk('golpe', 'dano', 'reaccion'))
u('h01', 8, V + 'alfombra_sakura_victoria', 'alf_sak', 'Sakura en alfombra: victoria', f'{SAK} de rodillas en la alfombra con un puño en alto, sonrisa grande y pétalos de cerezo alrededor.', 'Final del nivel / jefe vencido / celebración de racha. Sirve también para pantallas de resultados.', sk('victoria', 'celebracion'))
u('h01', 9, V + 'alfombra_sakura_aterriza', 'alf_sak', 'Sakura en alfombra: aterrizaje', f'{SAK} agachada amortiguando mientras la alfombra se aplasta con una nube de polvo en las borlas.', 'Al tocar el suelo tras un salto (onda de aterrizaje).', sk('aterrizaje', 'squash'))
u('h01', 10, V + 'alfombra_sakura_senala', 'alf_sak', 'Sakura en alfombra: señala', f'{SAK} con una mano agarrada a la alfombra y la otra señalando hacia delante-abajo, sonriendo.', 'Tutorial y pistas: señala la puerta o el objeto correcto. Reutilizable en cualquier mundo.', sk('senala', 'tutorial', 'pista'))
# Sakura en vagoneta y tabla (hoja 02)
sv = lambda *t: T('heroe', 'sakura', 'vagoneta', 'vehiculo', 'mina', *t)
u('h02', 1, V + 'vagoneta_sakura_rueda_00', 'vag_sak', 'Sakura en vagoneta: rodar A', f'{SAK}, asomada en una {CAR} sobre rieles, agarrada al borde con ambas manos; pelo y bufanda al viento.', 'Rodar normal en la mina de cristales; cuadro 1 de 2 (alterna con B).', sv('rodar', 'animacion'))
u('h02', 2, V + 'vagoneta_sakura_rueda_01', 'vag_sak', 'Sakura en vagoneta: rodar B', f'{SAK} en la vagoneta con las ruedas en otra fase y un leve traqueteo de la caja.', 'Cuadro 2 de 2 del rodar.', sv('rodar', 'animacion'))
u('h02', 3, V + 'vagoneta_sakura_salto', 'vag_sak', 'Sakura en vagoneta: salto', f'La vagoneta en el aire, ligeramente inclinada, con {SAK} gritando emocionada.', 'Mientras está en el aire (S.z > 8).', sv('salto'))
u('h02', 4, V + 'vagoneta_sakura_aterriza', 'vag_sak', 'Sakura en vagoneta: aterrizaje', f'La vagoneta aplastada al caer con chispas metálicas en las ruedas; {SAK} amortigua.', 'Primeros 0,25 s tras aterrizar.', sv('aterrizaje', 'chispas'))
u('h02', 5, V + 'vagoneta_sakura_impulso', 'vag_sak', 'Sakura en vagoneta: impulso', f'{SAK} inclinada hacia delante en la vagoneta mientras sale un chorro de chispas y llamas por detrás.', 'Con el turbo en la mina.', sv('impulso', 'turbo', 'fuego'))
u('h02', 6, V + 'vagoneta_sakura_golpe', 'vag_sak', 'Sakura en vagoneta: golpe', f'La vagoneta sacudida por un impacto, {SAK} con ojos cerrados y gesto de dolor, con destello blanco y piedritas.', 'Instante del daño.', sv('golpe', 'dano'))
u('h02', 7, V + 'vagoneta_sakura_victoria', 'vag_sak', 'Sakura en vagoneta: victoria', f'{SAK} de pie dentro de la vagoneta con un puño al aire, sonrisa y pétalos de cerezo.', 'Celebración / final del nivel.', sv('victoria', 'celebracion'))
u('h02', 8, V + 'vagoneta_sakura_rampa', 'vag_sak', 'Sakura en vagoneta: rampa', f'La vagoneta subiendo una pendiente (proa ≈20° hacia arriba) con {SAK} echada hacia atrás para compensar.', 'Rieles inclinados y rampas; también al subir de carril en la mina.', sv('rampa', 'pendiente'))
st = lambda *t: T('heroe', 'sakura', 'tabla', 'vehiculo', 'desierto', *t)
u('h02', 9, V + 'tabla_sakura_suelo', 'tab_sak', 'Sakura en tabla de arena: deslizando', f'{SAK} de pie en postura de surf lateral sobre una tabla de arena de madera clara con borde dorado, rodillas flexionadas, brazos abiertos y arena levantada detrás.', 'Modo tabla en las dunas, en el suelo. Cuerpo completo con la tabla.', st('suelo', 'surf'))
u('h02', 10, V + 'tabla_sakura_salto', 'tab_sak', 'Sakura en tabla de arena: salto', f'{SAK} en el aire sujetando la tabla de arena con una mano, pelo y bufanda al viento, sonrisa de emoción.', 'Modo tabla en las dunas, mientras salta.', st('salto'))
# Antarez (hoja 03: traje azul marino, el que coincide con su retrato de selección)
aa = lambda *t: T('heroe', 'antarez', 'kage', 'alfombra', 'vehiculo', *t)
u('h03', 1, V + 'alfombra_antarez_planeo_00', 'alf_ant', 'Antarez en alfombra: planeo A', f'{ANT}, agachado ENCIMA de una {ALFA}, con las dos katanas cruzadas a la espalda. Vuelo estable, mirada seria. {COMPLETA}', 'Vuelo normal del héroe masculino (id «kage» en el código). Cuadro 1 de 2.', aa('planeo', 'animacion'))
u('h03', 2, V + 'alfombra_antarez_planeo_01', 'alf_ant', 'Antarez en alfombra: planeo B', f'{ANT} en la alfombra azul, bufanda ondeando con más fuerza (otra fase del planeo).', 'Cuadro 2 de 2 del planeo.', aa('planeo', 'animacion'))
u('h03', 3, V + 'alfombra_antarez_sube', 'alf_ant', 'Antarez en alfombra: subiendo', f'{ANT} en la alfombra con la proa hacia arriba, inclinado hacia delante y apoyando una rodilla.', 'Al subir de carril (vz > 160).', aa('sube'))
u('h03', 4, V + 'alfombra_antarez_baja', 'alf_ant', 'Antarez en alfombra: bajando', f'{ANT} en la alfombra con la proa hacia abajo, boca abierta, bufanda y pelo levantados.', 'Al bajar de carril (vz < -160).', aa('baja'))
u('h03', 5, V + 'alfombra_antarez_impulso', 'alf_ant', 'Antarez en alfombra: impulso', f'{ANT} pegado a la alfombra con estela de energía dorada y celeste detrás.', 'Con el turbo.', aa('impulso', 'turbo'))
u('h03', 6, V + 'alfombra_antarez_golpe', 'alf_ant', 'Antarez en alfombra: golpe', f'{ANT} con gesto de dolor y un destello blanco-azul junto a la cabeza.', 'Instante del daño.', aa('golpe', 'dano'))
u('h03', 7, V + 'alfombra_antarez_victoria', 'alf_ant', 'Antarez en alfombra: victoria', f'{ANT} de rodillas con un puño al aire, grito de alegría y destellos dorados.', 'Final del nivel / celebración.', aa('victoria', 'celebracion'))
av = lambda *t: T('heroe', 'antarez', 'kage', 'vagoneta', 'vehiculo', 'mina', *t)
u('h03', 8, V + 'vagoneta_antarez_rueda_00', 'vag_ant', 'Antarez en vagoneta: rodar A', f'{ANT}, asomado en una {CAR}, agarrado al borde; katanas a la espalda.', 'Rodar normal en la mina; cuadro 1 de 2.', av('rodar', 'animacion'))
u('h03', 9, V + 'vagoneta_antarez_rueda_01', 'vag_ant', 'Antarez en vagoneta: rodar B', f'{ANT} en la vagoneta con las ruedas en otra fase.', 'Cuadro 2 de 2 del rodar.', av('rodar', 'animacion'))
u('h03', 10, V + 'vagoneta_antarez_salto', 'vag_ant', 'Antarez en vagoneta: salto', f'La vagoneta en el aire con piedritas saltando y {ANT} gritando.', 'En el aire (S.z > 8).', av('salto'))
# Interfaz táctil (hoja 05) y recompensas (hoja 06): lienzo propio por sprite, máx. 200 px
IU = 'nivel2/interfaz/'
ui = lambda *t: T('interfaz', 'tutorial', 'movil', *t)
u('h05', 1, IU + 'mano_desliza_arriba', None, 'Mano: desliza hacia arriba', 'Mano de dibujo animado con guante ninja negro sin dedos (placa metálica y correa roja), índice extendido y tres chevrones dorados que suben. Sin texto.', 'Tutorial táctil: «desliza hacia arriba para subir de carril». Reutilizable en cualquier nivel con carriles.', ui('mano', 'deslizar', 'arriba'))
u('h05', 2, IU + 'mano_desliza_abajo', None, 'Mano: desliza hacia abajo', 'La misma mano ninja apuntando hacia abajo con tres chevrones dorados descendentes.', 'Tutorial táctil: «desliza hacia abajo para bajar de carril».', ui('mano', 'deslizar', 'abajo'))
u('h05', 3, IU + 'mano_toca', None, 'Mano: tocar', 'La mano ninja tocando con tres anillos dorados concéntricos de onda alrededor del punto de toque.', 'Tutorial: «toca aquí» (cartel de carril, botón SALTAR, pantalla).', ui('mano', 'tocar', 'tap'))
u('h05', 4, IU + 'boton_saltar', None, 'Botón SALTAR (normal)', 'Botón circular con alas doradas, borde dorado doble, interior violeta y dos chevrones dorados hacia arriba. Sin texto.', 'Botón táctil de salto (DOM del nivel 2). Reutilizable como botón de acción principal.', ui('boton', 'salto', 'alas'))
u('h05', 5, IU + 'boton_saltar_presionado', None, 'Botón SALTAR (presionado)', 'El mismo botón alado, hundido y encendido en dorado, con destellos.', 'Estado «pointerdown» del botón de salto.', ui('boton', 'salto', 'presionado'))
u('h05', 6, IU + 'cartel_carril', None, 'Cartel de carril (normal)', 'Placa horizontal redondeada de madera oscura con marco de hierro y remaches dorados; vacía en el centro para escribir la respuesta.', 'Cartel de la izquierda de cada carril que muestra su respuesta (el número se dibuja con código).', ui('cartel', 'carril', 'respuesta'))
u('h05', 7, IU + 'cartel_carril_elegido', None, 'Cartel de carril (elegido)', 'La misma placa en dorado brillante con una punta de flecha a la derecha y destellos.', 'Cartel del carril donde está el héroe ahora mismo.', ui('cartel', 'carril', 'seleccion'))
u('h05', 8, IU + 'huella_zorrito', None, 'Huella luminosa de Zorrito', 'Huella de zorro (cuatro dedos y almohadilla) turquesa con borde dorado y brillo eléctrico suave.', 'Pista: rastro de huellas que lleva a la puerta correcta cuando Zorrito ayuda.', ui('huella', 'pista', 'zorro'))
u('h05', 9, IU + 'flecha_dorada', None, 'Flecha dorada que rebota', 'Flecha gruesa dorada apuntando hacia abajo con borde oscuro, brillo y dos rayitas de rebote a los lados.', 'Señala la puerta correcta cuando hay ayuda (sustituye la flecha ▼ de texto).', ui('flecha', 'pista', 'senal'))
u('h05', 10, IU + 'burbuja_zorrito', None, 'Burbuja de diálogo de Zorrito', 'Burbuja de pergamino crema con borde dorado y una huella de zorro como cola; vacía por dentro.', 'Fondo para los mensajes cortos de Zorrito (consejos y pistas).', ui('burbuja', 'dialogo', 'zorro'))
RW = 'nivel2/recompensas/'
rw = lambda *t: T('recompensa', 'reto', *t)
u('h06', 1, RW + 'orbe_reto', None, 'Orbe de reto (neutro)', 'Esfera de cristal violeta con aro dorado de cuatro rombos y chispas eléctricas moradas; cara central lisa para escribir un número.', 'Reto relámpago de múltiplos: orbe aún sin resolver (el número se dibuja encima).', rw('orbe', 'multiplos'))
u('h06', 2, RW + 'orbe_acertado', None, 'Orbe de reto (acertado)', 'La misma esfera en verde esmeralda brillante con destellos dorados.', 'Orbe correcto tras atraparlo en el reto relámpago.', rw('orbe', 'acierto', 'verde'))
u('h06', 3, RW + 'orbe_fallado', None, 'Orbe de reto (fallado)', 'La misma esfera gris-violeta agrietada con hilos de humo morado y sin brillo.', 'Orbe incorrecto tras atraparlo.', rw('orbe', 'error', 'humo'))
u('h06', 4, RW + 'orbe_pista', None, 'Orbe de reto (pista)', 'La misma esfera dorada cálida con una huella de zorro tenue en el borde.', 'Orbe correcto resaltado cuando Zorrito da una pista.', rw('orbe', 'pista', 'dorado'))
u('h06', 5, RW + 'cofre_gemas_cerrado', None, 'Cofre de gemas (cerrado)', 'Cofre de madera con herrajes dorados, cerradura con gema azul y tapa abombada.', 'Medidor de gemas del HUD (derecha) y premio por juntar 10 gemas.', rw('cofre', 'gemas', 'premio'))
u('h06', 6, RW + 'cofre_gemas_abierto', None, 'Cofre de gemas (abierto)', 'El mismo cofre con la tapa abierta, rayos de luz dorada y gemas de colores desbordando.', 'Animación al abrir el cofre de gemas.', rw('cofre', 'gemas', 'abierto'))
u('h06', 7, RW + 'gema_prisma', None, 'Gema prisma arcoíris', 'Gema grande facetada tipo diamante con reflejos de arcoíris en cada cara y destello.', 'Gema rara (vale más) y contador de gemas.', rw('gema', 'prisma', 'arcoiris'))
u('h06', 8, RW + 'estrella_llena', None, 'Estrella de victoria (llena)', 'Estrella dorada de cinco puntas con borde oscuro grueso, brillo y dos destellos.', 'Pantalla de resultados: estrella ganada.', rw('estrella', 'victoria', 'dorada'))
u('h06', 9, RW + 'estrella_apagada', None, 'Estrella de victoria (apagada)', 'La misma estrella en piedra gris oscura con solo el contorno dorado tenue.', 'Pantalla de resultados: estrella no ganada.', rw('estrella', 'vacia', 'gris'))
u('h06', 10, RW + 'medalla_jefe', None, 'Medalla del jefe vencido', 'Medalla dorada redonda con escarabajo alado egipcio y zafiro azul, con cinta roja corta.', 'Premio al vencer al jefe del Templo del Faraón.', rw('medalla', 'jefe', 'faraon', 'egipto'))

# ───────────────────────── arte guardado para otros mundos (banco-sin-usar, tamaño completo) ─────────────────────────
ARCH = []
def a(h, i, carpeta, nombre_arch, nombre, desc, uso, tags): ARCH.append((h, i, 'banco-sin-usar/' + carpeta + '/' + nombre_arch, nombre, desc, uso, tags))
VISTAS = ['frente', 'tres_cuartos_frontal_der', 'lado_der', 'tres_cuartos_trasero_der', 'espalda', 'tres_cuartos_trasero_izq', 'lado_izq', 'tres_cuartos_frontal_izq']
VT = ['de frente', 'de 3/4 frontal hacia la derecha', 'de perfil mirando a la derecha', 'de 3/4 trasero hacia la derecha', 'de espaldas', 'de 3/4 trasero hacia la izquierda', 'de perfil mirando a la izquierda', 'de 3/4 frontal hacia la izquierda']
for var, h, det in (('a', 'h09', 'falda rosa con flores doradas y medias negras con vendas blancas'), ('b', 'h10', 'traje más oscuro con flores rosadas pequeñas, cinturón de cuentas moradas y vendas blancas')):
    for k in range(8):
        a(h, k + 1, 'n2-sakura-rosa-vistas', f'vista_{var}_{k+1:02d}_{VISTAS[k]}', f'Sakura rosa de pie {VT[k]} (variante {var.upper()})', f'{SAK}, de pie {VT[k]}. Variante {var.upper()}: {det}. Hoja de giro de 8 direcciones: sirve para caminar o correr en vistas 2.5D/cenitales. Elige UNA variante por nivel (no mezclar A y B).', 'Personaje de a pie en cualquier mundo (mapa, puentes, selector, cinemáticas). Orden de las 8 vistas: frente, 3/4 frontal der., lado der., 3/4 trasero der., espalda, 3/4 trasero izq., lado izq., 3/4 frontal izq.', ['sakura', 'heroe', 'vistas', 'giro', 'ocho-direcciones', 'pelo-rosa', 'variante-' + var])
SALTO = ['agacha_prepara', 'despegue', 'subida_punos', 'cima_grito', 'salto_alegre', 'planeo_brazos_abiertos', 'caida_brazos_abiertos', 'aterriza_cuatro_apoyos']
SALTOT = ['agachada preparando el salto', 'despegando con los brazos atrás', 'subiendo con los puños adelante', 'en la cima del salto con un puño arriba y gritando', 'saltando con los ojos cerrados y los puños arriba (alegría)', 'planeando con los brazos abiertos y las piernas flexionadas', 'cayendo con los brazos abiertos', 'aterrizando a cuatro apoyos con una mano en el suelo']
for k in range(8):
    a('h11', k + 1, 'n2-sakura-rosa-acciones', f'salto_{k+1:02d}_{SALTO[k]}', f'Sakura rosa: salto {k+1}/8', f'{SAK}, {SALTOT[k]}. Cuadro {k+1} de 8 de una secuencia completa de salto de lado (mirando a la derecha).', 'Plataformas y runners de cualquier mundo: salto, doble salto, planeo y aterrizaje. Reproducir 1→8 en orden.', ['sakura', 'heroe', 'salto', 'animacion', 'pelo-rosa'])
CARR = ['carrera_agachada', 'impulso_brazos_atras', 'salto_doble_punio', 'punetazo_aereo', 'patada_voladora', 'dash_brazos_abiertos', 'deslizamiento_bajo', 'aterriza_rodilla']
CARRT = ['corriendo agachada con el torso muy inclinado', 'saltando con los brazos hacia atrás', 'saltando con los dos puños al frente', 'lanzando un puñetazo aéreo con el brazo derecho arriba', 'dando una patada voladora', 'en dash aéreo con los brazos abiertos y gesto de esfuerzo', 'deslizándose bajo con los brazos abiertos', 'aterrizando con una rodilla en el suelo']
for k in range(8):
    a('h12', k + 1, 'n2-sakura-rosa-acciones', f'carrera_golpes_{k+1:02d}_{CARR[k]}', f'Sakura rosa: carrera y golpes {k+1}/8', f'{SAK}, {CARRT[k]}. Cuadro {k+1} de 8 (de lado, mirando a la derecha).', 'Ataques cuerpo a cuerpo, dash y deslizamiento en mundos de plataformas o combate; encaja con la secuencia de salto.', ['sakura', 'heroe', 'ataque', 'carrera', 'dash', 'patada', 'pelo-rosa'])
MA = ['alfombra_tecno_planeo_a', 'alfombra_tecno_planeo_b', 'alfombra_tecno_sube', 'alfombra_tecno_baja', 'alfombra_tecno_baja_fuerte', 'vagoneta_tecno_rueda', 'vagoneta_tecno_salto', 'tabla_hover_suelo', 'tabla_hover_salto_v', 'tabla_hover_agachada']
MAT = ['sobre una alfombra con estampado geométrico turquesa, en planeo A', 'sobre la misma alfombra en planeo B (alfombra ondulada)', 'sobre la alfombra con la proa hacia arriba', 'sobre la alfombra con la proa hacia abajo', 'sobre la alfombra muy inclinada hacia abajo (descenso fuerte)', 'en una vagoneta metálica con un faro azul brillante', 'en la vagoneta metálica en el aire', 'de pie en una tabla flotante futurista (hoverboard) con luces azules', 'en el aire sobre la tabla flotante haciendo la señal de la victoria con los dedos', 'agachada sobre la tabla flotante, deslizando']
for k in range(10):
    a('h07', k + 1, 'n2-sakura-rosa-vehiculos-alt', f'mixta_a_{k+1:02d}_{MA[k]}', f'Sakura rosa (alt. tecno): {MA[k].replace("_", " ")}', f'{SAK}, {MAT[k]}. Variante «tecno» de los vehículos (más metal y neón).', 'Vehículos alternativos para un mundo futurista/ciudad; mismo diseño de heroína que el nivel 2.', ['sakura', 'heroe', 'vehiculo', 'alternativa', 'tecno', 'pelo-rosa'])
MB = ['alfombra_planeo_a', 'alfombra_planeo_b', 'alfombra_sube', 'alfombra_planeo_curva', 'alfombra_baja_fuerte', 'vagoneta_cristal_rueda', 'vagoneta_cristal_victoria', 'vagoneta_cristal_turbo', 'tabla_morada_suelo', 'tabla_morada_salto']
MBT = ['sobre una alfombra violeta y dorada, planeo A', 'sobre la misma alfombra, planeo B', 'sobre la alfombra con la proa hacia arriba', 'sobre la alfombra curvada en pleno vuelo', 'sobre la alfombra inclinada hacia abajo con fuerza', 'en una vagoneta con una gema azul en el costado, rodando', 'en la vagoneta de la gema azul con un puño al aire (victoria)', 'en la vagoneta de la gema azul con líneas de viento y polvo (turbo)', 'de pie en una tabla morada con una flor dorada, deslizando', 'saltando con la tabla morada con la flor dorada']
for k in range(10):
    a('h08', k + 1, 'n2-sakura-rosa-vehiculos-alt', f'mixta_b_{k+1:02d}_{MB[k]}', f'Sakura rosa (alt. cristal): {MB[k].replace("_", " ")}', f'{SAK}, {MBT[k]}. Variante «cristal» de los vehículos (gemas azules y flor dorada).', 'Vehículos alternativos con tema de cristales/flor; ideal para variar el nivel 2 u otros mundos.', ['sakura', 'heroe', 'vehiculo', 'alternativa', 'cristal', 'pelo-rosa'])
AN = ['alfombra_planeo_a', 'alfombra_planeo_b', 'alfombra_sube', 'alfombra_esfuerzo', 'alfombra_giro_brazo', 'alfombra_impulso_azul', 'alfombra_golpe', 'alfombra_victoria', 'vagoneta_rueda', 'vagoneta_senala']
ANT_T = ['en planeo A', 'en planeo B', 'subiendo con la boca abierta', 'con un gesto de esfuerzo (un ojo cerrado) y un brazo extendido', 'inclinado en el giro con un brazo extendido hacia el lado', 'con estela de energía azul eléctrica detrás (impulso)', 'recibiendo un golpe con destello amarillo', 'celebrando con un puño al aire', 'asomado en una vagoneta de madera', 'señalando hacia delante desde la vagoneta']
for k in range(10):
    a('h04', k + 1, 'n2-antarez-negro', f'antarez_negro_{k+1:02d}_{AN[k]}', f'Antarez (traje negro): {AN[k].replace("_", " ")}', f'Antarez, ninja chibi de pelo plateado-azulado en puntas, ojos ámbar y bufanda roja, con armadura plateada sobre traje NEGRO, {ANT_T[k]}. Variante «traje negro» (la usada en el juego es la de traje azul marino).', 'Alternativa oscura de Antarez para mundos nocturnos o de templo; mismo diseño de héroe.', ['antarez', 'kage', 'heroe', 'vehiculo', 'alternativa', 'traje-negro'])

# ───────────────────────── funciones ─────────────────────────
def cortar(clave):
    arch, cols, rows = HOJAS[clave]
    im = Image.open(os.path.join(SRC, arch)).convert('RGBA'); arr = np.array(im); al = arr[..., 3]; Hh = im.size[1]
    m = cv2.morphologyEx((al > 40).astype(np.uint8), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    k, lab, st, _ = cv2.connectedComponentsWithStats(m, connectivity=8)
    ids = sorted(range(1, k), key=lambda i: -st[i, cv2.CC_STAT_AREA]); n = cols * rows; sem = ids[:n]
    assert len(sem) == n, (arch, 'faltan sprites')
    caja = lambda i: (st[i, 0], st[i, 1], st[i, 0] + st[i, 2], st[i, 1] + st[i, 3])
    def dist(b1, b2): return (max(b1[0] - b2[2], b2[0] - b1[2], 0) ** 2 + max(b1[1] - b2[3], b2[1] - b1[3], 0) ** 2) ** .5
    grupo = {s: [s] for s in sem}
    for i in ids[n:]:
        if st[i, cv2.CC_STAT_AREA] < 30: continue
        mejor = min(sem, key=lambda s: dist(caja(i), caja(s)))
        if dist(caja(i), caja(mejor)) < 110: grupo[mejor].append(i)
    def cuadro(s):
        bs = [caja(i) for i in grupo[s]]; return (min(b[0] for b in bs), min(b[1] for b in bs), max(b[2] for b in bs), max(b[3] for b in bs))
    cb = {s: cuadro(s) for s in sem}
    orden = sorted(sem, key=lambda s: (int(((cb[s][1] + cb[s][3]) / 2) // (Hh / rows)), (cb[s][0] + cb[s][2]) / 2))
    out = []
    for s in orden:
        sub = arr.copy(); sub[..., 3] = np.where(np.isin(lab, grupo[s]), al, 0)
        x0, y0, x1, y1 = cb[s]; out.append(Image.fromarray(sub[y0:y1, x0:x1]))
    return out

def reducir(im, f):
    return im.resize((max(1, round(im.width * f)), max(1, round(im.height * f))), Image.LANCZOS)

def guardar(im, ruta):
    os.makedirs(os.path.dirname(ruta), exist_ok=True); im.save(ruta, optimize=True)

SUF = '_v2'   # los sprites de vehículos llevan este sufijo: así un navegador con la imagen vieja en caché nunca la mezcla con el manifiesto nuevo
def arch(d): return d + SUF if d.startswith('nivel2/vehiculos/') else d

def tabla_md(filas, cab=('Imagen', 'Qué es', 'Para qué usarla')):
    out = ['| ' + ' | '.join(cab) + ' |', '|' + '---|' * len(cab)]
    for f in filas: out.append('| ' + ' | '.join(str(x).replace('|', '/') for x in f) + ' |')
    return '\n'.join(out) + '\n'

def escribir_docs(medidas):
    w = lambda ruta, txt: (os.makedirs(os.path.dirname(ruta), exist_ok=True), open(ruta, 'w', encoding='utf8').write(txt))
    nom = lambda d: os.path.basename(d)
    # hojas originales
    orig = ['# Hojas originales v2 del Nivel 2 (para volver a recortar)', '',
            'Generadas con ChatGPT (2026-12) a partir de los prompts del proyecto; **fondo transparente real**, 1536×1024. No se publican en el juego.',
            'Para recortar de nuevo: `python3 tools/procesar_nivel2_v2.py` (separa por componentes conexas y deja todo en su carpeta).', '',
            tabla_md([(f'`{HOJAS[c][0]}`', f'{HOJAS[c][1]}×{HOJAS[c][2]} = {HOJAS[c][1] * HOJAS[c][2]} sprites', d) for c, d in (
                ('h01', 'Sakura (pelo rosa) en alfombra: planeo A/B, sube, baja, cambio de carril, impulso, golpe, victoria, aterrizaje, señala. **Usada.**'),
                ('h02', 'Sakura en vagoneta (8 estados) y en tabla de arena (2). **Usada.**'),
                ('h03', 'Antarez (traje azul marino) en alfombra (7) y vagoneta (3). **Usada.**'),
                ('h04', 'Antarez con traje NEGRO: alfombra (8) y vagoneta (2). Alternativa guardada.'),
                ('h05', 'Interfaz táctil y tutorial (manos, botón SALTAR, carteles, huella, flecha, burbuja). **Usada.**'),
                ('h06', 'Retos y recompensas (orbes, cofres, gema prisma, estrellas, medalla del jefe). **Usada.**'),
                ('h07', 'Sakura: variante «tecno» (alfombra geométrica, vagoneta metálica, tabla flotante). Guardada.'),
                ('h08', 'Sakura: variante «cristal» (alfombra, vagoneta con gema azul, tabla morada con flor). De aquí sale el cuadro «sube» de la alfombra.'),
                ('h09', 'Sakura de pie en 8 direcciones, variante A. Guardada.'),
                ('h10', 'Sakura de pie en 8 direcciones, variante B (traje más oscuro). Guardada.'),
                ('h11', 'Sakura: secuencia de salto en 8 cuadros. Guardada.'),
                ('h12', 'Sakura: carrera, puñetazos, patada, dash y deslizamiento en 8 cuadros. Guardada.'))], cab=('Hoja', 'Sprites', 'Contenido')),
            'Los sprites de cada hoja se numeran en orden de lectura (izquierda→derecha, arriba→abajo).']
    w(os.path.join(SRC, 'LEEME.md'), '\n'.join(orig) + '\n')
    # interfaz y recompensas
    for carp, titulo, intro in (('interfaz', 'Interfaz táctil y tutorial del Nivel 2', 'Sin texto ni números: el juego los dibuja encima. Fondo transparente, ancla libre.'),
                                ('recompensas', 'Retos y recompensas del Nivel 2', 'Los orbes tienen la cara central lisa para escribir el número con código.')):
        filas = [(f'`{nom(d)}.png` ({medidas[d][0]}×{medidas[d][1]})', nombre + '. ' + dd, uso) for h, i, d, f, nombre, dd, uso, t in USADOS if d.startswith('nivel2/' + carp + '/')]
        w(A('nivel2', carp, 'LEEME.md'), f'# {titulo}\n\n{intro}\n\n' + tabla_md(filas) + '\nCódigo: `engine/nivel2/extras.js` (RUTAS `ui_*` y `rw_*`) y `engine/nivel2/surf.js` (botón SALTAR, tutorial).\n')
    # vehículos
    filas = [(f'`{nom(arch(d))}.png` ({medidas[d][0]}×{medidas[d][1]})', nombre + '. ' + dd, uso) for h, i, d, f, nombre, dd, uso, t in USADOS if d.startswith('nivel2/vehiculos/')]
    w(A('nivel2', 'vehiculos', 'LEEME.md'), '# Vehículos del Nivel 2 con Sakura (pelo rosa) y Antarez\n\nCada familia comparte lienzo (mismo tamaño en todos sus cuadros) con ancla **centro-abajo**; el manifiesto (`assets/nivel2/manifest.js`) trae `alto` = altura de dibujo recomendada (×`ESC_H`).\n'
      'Ids: `alfombra_<héroe>_<estado>`, `vagoneta_<héroe>_<estado>`, `tabla_sakura_<estado>`; el héroe `kage` del código usa los archivos de Antarez. Si falta un estado, el juego usa `planeo`/`rueda`.\n\n' + tabla_md(filas) +
      '\nEl arte anterior (Sakura asomada y Kage/Antarez de lienzo antiguo) está en `assets/banco-sin-usar/n2-vehiculos-v1/`.\n')
    # banco-sin-usar por carpeta
    grupos = {}
    for h, i, d, nombre, dd, uso, t in ARCH: grupos.setdefault(d.split('/')[1], []).append((f'`{nom(d)}.png`', nombre + '. ' + dd, uso))
    for carp, filas in grupos.items():
        w(A('banco-sin-usar', carp, 'LEEME.md'), f'# {carp}\n\nArte listo pero SIN USAR (tamaño completo, fondo transparente). Cuando un nivel lo use: muévelo a la carpeta del nivel, regístralo y corre `npm run webp && npm run banco && npm run precache`.\n\n' + tabla_md(filas))
    # índice general
    md = ['# Arte v2 del Nivel 2: Sakura rosa, Antarez, interfaz táctil y recompensas', '',
          'Todo sale de 12 hojas guardadas en `assets/_originales/nivel2_hojas_v2/` (ver su `LEEME.md`). **Cada imagen tiene nombre, descripción, uso y etiquetas en `assets/descripciones.json`** y se encuentra con el buscador `assets/banco.html` o con `BancoArte.buscar(...)`.', '',
          '## Dónde está cada cosa', '',
          tabla_md([('`assets/nivel2/vehiculos/`', 'Sakura y Antarez en alfombra / vagoneta / tabla (los que usa el nivel 2)', 'Héroes con vehículo en cualquier mundo'),
                    ('`assets/nivel2/interfaz/`', 'Manos que deslizan/tocan, botón SALTAR, carteles de carril, huella de Zorrito, flecha dorada, burbuja', 'Tutoriales y controles táctiles'),
                    ('`assets/nivel2/recompensas/`', 'Orbes del reto, cofres de gemas, gema prisma, estrellas, medalla del jefe', 'Retos, premios y pantalla de resultados'),
                    ('`assets/banco-sin-usar/n2-sakura-rosa-vistas/`', 'Sakura de pie en 8 direcciones (variantes A y B)', 'Caminar/correr en 2.5D, selector, cinemáticas'),
                    ('`assets/banco-sin-usar/n2-sakura-rosa-acciones/`', 'Salto (8 cuadros) y carrera/golpes (8 cuadros)', 'Plataformas y combate'),
                    ('`assets/banco-sin-usar/n2-sakura-rosa-vehiculos-alt/`', 'Variantes «tecno» y «cristal» de los vehículos', 'Otros mundos o cambiar el aspecto'),
                    ('`assets/banco-sin-usar/n2-antarez-negro/`', 'Antarez con traje negro (alfombra y vagoneta)', 'Mundos nocturnos o de templo'),
                    ('`assets/banco-sin-usar/n2-vehiculos-v1/`', 'Arte anterior de los vehículos', 'Referencia / respaldo')], cab=('Carpeta', 'Qué hay', 'Para qué')), '',
          '## Cómo usar una imagen en otro mundo', '', '```js', "await BancoArte.cargar();", "const poses = BancoArte.buscar('sakura rosa salto');          // salto en 8 cuadros", "const dedo  = BancoArte.buscar('mano desliza arriba');         // tutorial táctil", "const orbe  = BancoArte.buscar('orbe reto acertado');", "await BancoArte.precargar(poses);", '```', '',
          'Los vehículos del nivel 2 se dibujan con `spr(id, cuadro, x, y, alto)` desde `window.NIVEL2_ARTE` (ver `assets/nivel2/manifest.js`).', '',
          '## Reglas para no mezclar', '', '- Una sola variante de Sakura por nivel (A **o** B de las vistas; «tecno» **o** «cristal» de los vehículos).',
          '- Antarez usa el traje azul marino en el juego; el traje negro es opcional.', '- No vuelvas a correr `tools/recortar_nivel2.py` sin leerlo: borra `assets/nivel2/` y regenera con las hojas antiguas.']
    w(os.path.join(RAIZ, 'docs', 'ARTE_NIVEL2_V2.md'), '\n'.join(md) + '\n')

def main():
    cortes = {c: cortar(c) for c in HOJAS}
    desc = json.load(open(A('descripciones.json'), encoding='utf8'))
    ESC = 0.6                       # hoja → juego (la alfombra queda en ≈ 200 px de ancho; sobra para pantallas de 3× en móviles)
    TOPE_UI = 200                   # interfaz y recompensas: lado mayor máximo
    # 1) lienzos comunes por familia (ancla centro-abajo), para que todos los cuadros de un vehículo tengan el mismo tamaño
    fam = {}
    for h, i, dest, f, *_ in USADOS:
        if f: fam.setdefault(f, []).append(reducir(cortes[h][i - 1], ESC))
    lienzo = {f: (max(x.width for x in v), max(x.height for x in v)) for f, v in fam.items()}
    medidas = {}
    for h, i, dest, f, nombre, d, uso, tags in USADOS:
        im = cortes[h][i - 1]
        if f:
            im = reducir(im, ESC); W, Hh = lienzo[f]; lz = Image.new('RGBA', (W, Hh), (0, 0, 0, 0)); lz.paste(im, ((W - im.width) // 2, Hh - im.height), im); im = lz
        else:
            im = reducir(im, TOPE_UI / max(im.size)) if max(im.size) > TOPE_UI else im
        guardar(im, A(arch(dest) + '.png')); medidas[dest] = im.size
        desc[('assets/' + arch(dest))] = {'nombre': nombre, 'descripcion': d, 'uso': uso, 'etiquetas': tags}
    # 2) arte sin usar a tamaño completo
    for h, i, dest, nombre, d, uso, tags in ARCH:
        guardar(cortes[h][i - 1], A(dest + '.png'))
        desc['assets/' + dest] = {'nombre': nombre, 'descripcion': d, 'uso': uso, 'etiquetas': ['nivel2'] + tags}
    # 3) vehículos del arte anterior → banco-sin-usar/n2-vehiculos-v1 (conservados, fuera de la memoria del nivel)
    nuevos = {os.path.basename(arch(d)) for _, _, d, f, *_ in USADOS if f}
    viejo = A('banco-sin-usar', 'n2-vehiculos-v1'); vdir = A('nivel2', 'vehiculos')
    for fn in sorted(os.listdir(vdir)):
        base = re.sub(r'\.(png|webp)$', '', fn)
        if base in nuevos or not re.match(r'(alfombra|vagoneta)_(sakura|kage|antarez)_', base): continue
        os.makedirs(viejo, exist_ok=True)
        if os.path.exists(os.path.join(viejo, fn)): os.remove(os.path.join(vdir, fn))      # ya está el original; el de aquí era una salida vieja de esta herramienta
        else: shutil.move(os.path.join(vdir, fn), os.path.join(viejo, fn))
        k0, k1 = 'assets/nivel2/vehiculos/' + base, 'assets/banco-sin-usar/n2-vehiculos-v1/' + base
        if k0 in desc: desc[k1] = desc.pop(k0)
    # 4) manifest.js
    mp = A('nivel2', 'manifest.js'); txt = open(mp, encoding='utf8').read(); cab = txt[:txt.index('window.NIVEL2_ARTE=')]
    M = json.loads(txt[txt.index('window.NIVEL2_ARTE=') + len('window.NIVEL2_ARTE='):].rstrip().rstrip(';'))
    for k in [k for k in M if re.match(r'(alfombra|vagoneta)_(sakura|kage|antarez)_', k) or k.startswith('tabla_sakura')]: del M[k]
    def fr(ids): return [{'f': 'vehiculos/' + i + SUF + '.png', 'w': medidas[V + i][0], 'h': medidas[V + i][1]} for i in ids]
    ESC_H = 1.25                # el mismo ESC_H de surf.js
    def alto(ids, alto_pantalla):   # «alto» del manifiesto (surf.js lo multiplica por ESC_H): el héroe+vehículo mide ≈ alto_pantalla px en pantalla
        return round(alto_pantalla / ESC_H)
    def ent(clave, ids, ancho_obj, origen=None):
        M[clave] = {'carpeta': 'vehiculos', 'alto': alto(ids, ancho_obj), 'frames': fr(ids)}
    for hero, arq, cart_w in (('sakura', 'sakura', 160), ('kage', 'antarez', 140), ('antarez', 'antarez', 140)):
        ALF_H = 150 if arq == 'sakura' else 135
        p = f'alfombra_{arq}_'; vp = f'vagoneta_{arq}_'
        ent(f'alfombra_{hero}_planeo', [p + 'planeo_00', p + 'planeo_01'], ALF_H)
        for e in ('sube', 'baja', 'impulso', 'golpe', 'victoria'): ent(f'alfombra_{hero}_{e}', [p + e], ALF_H)
        if arq == 'sakura':
            for e in ('giro', 'aterriza', 'senala'): ent(f'alfombra_{hero}_{e}', [p + e], ALF_H)
            for e in ('aterriza', 'impulso', 'golpe', 'victoria', 'rampa'): ent(f'vagoneta_{hero}_{e}', [vp + e], cart_w)
            ent(f'tabla_{hero}_suelo', ['tabla_sakura_suelo'], 150); ent(f'tabla_{hero}_salto', ['tabla_sakura_salto'], 150)
        ent(f'vagoneta_{hero}_rueda', [vp + 'rueda_00', vp + 'rueda_01'], cart_w)
        ent(f'vagoneta_{hero}_salto', [vp + 'salto'], cart_w)
    open(mp, 'w', encoding='utf8').write(cab + 'window.NIVEL2_ARTE=' + json.dumps(M, ensure_ascii=False, separators=(',', ':')) + ';\n')
    # 5) descripciones
    desc['_leeme'] = desc.get('_leeme', '')
    json.dump(desc, open(A('descripciones.json'), 'w', encoding='utf8'), ensure_ascii=False, indent=1); open(A('descripciones.json'), 'a').write('\n')
    escribir_docs(medidas)
    print('hojas', len(cortes), '· usados', len(USADOS), '· guardados sin usar', len(ARCH), '· lienzos', lienzo)

main()
