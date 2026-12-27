# assets/nivel12 · Sprites del Mundo 12 "Defensa de la Aldea" (y reutilizables en otros niveles)

118 sprites PNG con **transparencia real (RGBA)**, recortados de 8 hojas generadas con ChatGPT Image a partir del *Prompt Maestro Universal* (diciembre 2026). Estilo: chibi detallado de juego móvil, contorno oscuro limpio, colores vivos y sombreado suave.

- Las hojas originales completas están en `assets/_originales/nivel12/` (no se publican; sirven para volver a recortar).
- Los metadatos (nombre, descripción, uso, etiquetas, tamaño, origen) están en `sprites-metadatos.json` y en las tablas de abajo; `npm run banco` los deja en el banco de arte (`BancoArte.buscar('torre')`).
- Ningún sprite lleva texto propio: el juego dibuja los números encima.
- Las carpetas siguen las categorías del banco: `heroes`, `enemigos`, `jefes`, `poderes`, `mecanismos` (torres y apoyos), `trampas`, `muros`, `items`, `terreno` (pisos), `escenario` (horizontes), `cielo`, `decorado`.

## Cómo usarlos desde cualquier nivel
```js
await BancoArte.cargar();
const torres = BancoArte.buscar('torre', { nivel: 'nivel12' });
```
o con el mapa nombre → ruta del Mundo 12 (`engine/nivel12/arte.js`):
```js
const img = new Image(); img.src = Nivel12Arte.url('canon'); // assets/nivel12/mecanismos/canon.png
```
`webp.js` sirve el `.webp` si existe. Qué sprite usa cada defensa y enemigo está en `engine/nivel12/visual.js`.

## Sistema de valores de las defensas (Mundo 12)

Cada defensa tiene un **nivel de valor**. A más nivel: más daño, más Chi, más espera para volver a colocarla y más estrellas del mundo para desbloquearla. La más débil (Sakura) es la más fácil de tener; las más fuertes se consiguen avanzando. Las reglas viven en `engine/nivel12/logica.js` (`TIERS` y `DEF`) y las pruebas en `tests/nivel12.test.js`.

| Nivel | Nombre | Estrellas para desbloquear | Costo en Chi | Espera para volver a colocar |
|---|---|---|---|---|
| 1 | Común | 0★ (de 24) | 1–2 | 1.5–6 s |
| 2 | Rara | 3★ (de 24) | 2–4 | 4–10 s |
| 3 | Épica | 8★ (de 24) | 4–5 | 8–12 s |
| 4 | Legendaria | 14★ (de 24) | 6–8 | 10–16 s |
| 5 | Mítica | 20★ (de 24) | 9–14 | 18–30 s |

| Defensa | Nivel | Tipo | Chi | Espera (s) | Vida | Daño | Detalle | Sprite |
|---|---|---|---|---|---|---|---|---|
| Sakura (defensa) | Común | disparo | 1 | 1.5 | 3 | 1 | Lanza kunai por su carril; cada 1.3 s | sakura_reposo |
| Estacas de bambú (trampa) | Común | trampa | 1 | 2 | 1 | 1.5 | Hiere a quien pisa la casilla; cada 1 s, usos 3 | estacas_bambu |
| Barricada (defensa) | Común | muro | 1 | 2 | 8 | – | Frena a los Oni | barricada_troncos |
| Humo de pétalos (poder) | Común | inst | 2 | 6 | – | – | Ralentiza todo el carril; segundos 6 | sakura_poder |
| Muro de piedra (defensa) | Rara | muro | 2 | 4 | 20 | – | Muro resistente | muro_piedra |
| Pinchos (trampa) | Rara | trampa | 2 | 4 | 1 | 3 | Trampa de daño medio; cada 1 s, usos 4 | trampa_pinchos |
| Antarez (defensa) | Rara | melee | 3 | 4 | 10 | 2 | Bloquea y corta con su katana; cada 1.1 s | antarez_guardia |
| Torre arquera (defensa) | Rara | disparo | 3 | 5 | 6 | 1.5 | Flechas por su carril; cada 1 s | torre_arquera |
| Kunoichi roja (defensa) | Rara | melee | 3 | 5 | 6 | 1 | Katana muy rápida; cada 0.5 s | kunoichi_roja_katana |
| Raiden (poder) | Rara | inst | 4 | 10 | – | 4 | Rayo que golpea todo el carril | antarez_raiden |
| Escudo de cristal (defensa) | Épica | muro | 4 | 8 | 35 | – | Muro enorme | ninja_azul_escudo |
| Altar de Chi (defensa) | Épica | apoyo | 4 | 8 | 4 | – | Da +1 Chi cada 5 s; Chi 1, cada 5 | cristal_chi |
| Barril de púas (trampa) | Épica | trampa | 4 | 8 | 1 | 7 | Golpe fuerte, 2 usos; cada 1.5 s, usos 2 | barril_puas |
| Cañón (defensa) | Épica | disparo | 5 | 8 | 8 | 3 | Bala con daño en área; cada 2.4 s, área 1.2 | canon |
| Arquero verde (defensa) | Épica | disparo | 5 | 8 | 4 | 2 | Disparo rápido y fuerte; cada 0.8 s | arquero_verde |
| Ninja azul (defensa) | Épica | melee | 5 | 8 | 8 | 2 | Doble daga veloz; cada 0.6 s | ninja_azul_dagas |
| Brasero (poder) | Épica | inst | 5 | 12 | – | – | Quema el carril 8 s; segundos 8 | brasero |
| Sierra (trampa) | Legendaria | trampa | 6 | 10 | 1 | 2 | Corta muchas veces; cada 0.5 s, usos 10 | sierra |
| Maestro (defensa) | Legendaria | carril | 7 | 12 | 5 | 2 | Daña a todo el carril; cada 3 s | maestro_pergamino |
| Hielo (poder) | Legendaria | inst | 7 | 16 | – | – | Congela el carril 5 s; segundos 5 | kunoichi_roja_orbe |
| Lanzacohetes (defensa) | Legendaria | disparo | 8 | 12 | 8 | 5 | Cohete con gran área; cada 3.2 s, área 1.8 | lanzacohetes |
| Torre de rayo (defensa) | Legendaria | disparo | 8 | 12 | 8 | 3 | El rayo atraviesa 3 enemigos; cada 1.5 s, atraviesa 3 | torre_rayo |
| Ninja de fuego (defensa) | Legendaria | melee | 8 | 12 | 12 | 4 | Katana de llamas; cada 0.9 s | ninja_fuego |
| Mazo colgante (trampa) | Mítica | trampa | 9 | 18 | 1 | 14 | Golpe devastador; cada 2 s, usos 4 | mazo_colgante |
| Kitsune (defensa) | Mítica | apoyo | 10 | 20 | 10 | – | Cura a los defensores cercanos; cura 2, cada 3 | kitsune_guardian |
| Torre samurái (defensa) | Mítica | disparo | 12 | 20 | 16 | 6 | La más poderosa; cada 0.9 s, atraviesa 2 | torre_samurai |
| Tormenta (poder) | Mítica | inst | 14 | 30 | – | 8 | Rayos en los 5 carriles | maestro_pergamino |

Tipos: **disparo** (a distancia por su carril), **melee** (bloquea y corta), **muro** (solo bloquea), **trampa** (daña a quien pisa su casilla; no frena), **apoyo** (da Chi o cura), **carril** (golpea a todo su carril), **inst** (poder inmediato). Los enemigos voladores (Fantasma) no los frenan los muros ni los hieren las trampas.

## Enemigos del Mundo 12

| Enemigo | Vida base | Velocidad (casillas/s) | Daño/s | Sprites principales |
|---|---|---|---|---|
| oni | 3 | 0.22 | 1 | oni_camina_a, oni_camina_b, oni_ataca |
| veloz | 2 | 0.38 | 1 | veloz_camina_a, veloz_camina_b, veloz_ataca |
| sombra | 3 | 0.44 | 1 | sombra_carrera, sombra_salta, sombra_tajo |
| arana | 3 | 0.5 | 1 | arana_oscura, arana_lava, arana_lava |
| ogro | 6 | 0.2 | 1.5 | ogro_rojo_camina, ogro_rojo_camina_b, ogro_rojo_ataca |
| kitsune | 6 | 0.24 | 1 | kitsune_camina, kitsune_vuela, kitsune_hechizo |
| fantasma (vuela) | 4 | 0.26 | 1 | fantasma_a, fantasma_b, fantasma_c |
| gigante | 9 | 0.14 | 2 | gigante_camina_a, gigante_camina_b, gigante_ataca |
| golem | 16 | 0.1 | 2.5 | golem_camina, golem_camina, golem_ataca |
| jefe | 40 | 0.1 | 3 | jefe_entrada, jefe_ataca, jefe_barrido |

La vida de los enemigos sube 18% por cada subnivel. Sin usar aún (guardados para otros niveles): ogro azul, mago oscuro, robot rojo y varias poses sueltas.

## Inventario

| Ruta | Nombre y descripción | Uso | Tamaño |
|---|---|---|---|
| `cielo/luna_llena.png` | **Luna llena con nubes.** Luna llena amarilla con cráteres y dos nubes moradas pequeñas delante. | Astro nocturno del Mundo 12; sirve como luna en cualquier cielo. | 156×216 |
| `cielo/nubes_atardecer.png` | **Nubes de atardecer.** Grupo de nubes anaranjadas, rosas y moradas con contorno oscuro. | Nubes del cielo de atardecer del Mundo 12. | 194×198 |
| `decorado/farolillo_apagado.png` | **Farolillo guardián apagado.** Farolillo azul apagado con una flor de cerezo, en el mismo poste de madera con base de piedra. | Marca de vida perdida en el carril del Mundo 12. | 116×234 |
| `decorado/farolillo_encendido.png` | **Farolillo guardián encendido.** Farolillo rojo con una flor de cerezo blanca, colgado de un poste de madera con techito y base de piedra. | Marca de la aldea en cada carril (vida intacta) en el Mundo 12. | 159×239 |
| `enemigos/arana_lava.png` | **Araña de lava.** Araña grande negra con grietas de lava rojas y ojos brillantes. | Variante de la Araña; segundo cuadro de movimiento. | 98×73 |
| `enemigos/arana_oscura.png` | **Araña oscura.** Araña grande azul oscuro con ojos y marcas rojas brillantes. | Enemigo rápido y pequeño (Araña) del Mundo 12. | 119×85 |
| `enemigos/fantasma_a.png` | **Fantasma de fuego azul: calavera.** Fantasma de llama azul con cara de calavera y cola de fuego. | Enemigo volador (Fantasma) del Mundo 12. | 102×120 |
| `enemigos/fantasma_b.png` | **Fantasma de fuego azul: gruñe.** Fantasma azul de cara enfadada con los brazos hacia arriba. | Segundo cuadro del Fantasma. | 91×95 |
| `enemigos/fantasma_c.png` | **Fantasma de fuego azul: grita.** Fantasma azul con la boca muy abierta gritando. | Pose de ataque del Fantasma. | 80×92 |
| `enemigos/gigante_ataca.png` | **Oni gigante: ataca.** Oni rojo robusto con armadura negra y dorada, un cuerno largo y un mazo con tachuelas, saltando con el mazo en alto. | Enemigo pesado del Mundo 12; sirve de enemigo grande o mini jefe en otros niveles. | 196×248 |
| `enemigos/gigante_camina_a.png` | **Oni gigante: camina a.** Oni rojo robusto con armadura negra y dorada, un cuerno largo y un mazo con tachuelas, con el mazo al hombro, pie derecho adelante. | Enemigo pesado del Mundo 12; sirve de enemigo grande o mini jefe en otros niveles. | 157×242 |
| `enemigos/gigante_camina_b.png` | **Oni gigante: camina b.** Oni rojo robusto con armadura negra y dorada, un cuerno largo y un mazo con tachuelas, en el siguiente paso, con el mazo al hombro. | Enemigo pesado del Mundo 12; sirve de enemigo grande o mini jefe en otros niveles. | 147×253 |
| `enemigos/gigante_derrota.png` | **Oni gigante: derrota.** Oni rojo robusto con armadura negra y dorada, un cuerno largo y un mazo con tachuelas, estallando en trozos de roca roja. | Enemigo pesado del Mundo 12; sirve de enemigo grande o mini jefe en otros niveles. | 137×245 |
| `enemigos/gigante_herido.png` | **Oni gigante: herido.** Oni rojo robusto con armadura negra y dorada, un cuerno largo y un mazo con tachuelas, agachado y golpeado, con un cuerno roto. | Enemigo pesado del Mundo 12; sirve de enemigo grande o mini jefe en otros niveles. | 214×247 |
| `enemigos/golem_ataca.png` | **Golem de cristal: ataca.** Golem levantando un puño enorme con un círculo azul brillante. | Pose de ataque del Golem. | 124×119 |
| `enemigos/golem_camina.png` | **Golem de cristal: de pie.** Golem de piedra con musgo y cristales azules brillantes en la cabeza y el pecho. | Enemigo tanque lento (Golem) del Mundo 12. | 124×118 |
| `enemigos/golem_derrota.png` | **Golem de cristal: derrota.** Golem derrumbándose en una pila de rocas con musgo y fragmentos volando. | Pose de derrota del Golem. | 169×126 |
| `enemigos/kitsune_camina.png` | **Kitsune: de pie.** Espíritu zorro de nueve colas con máscara blanca y roja y kimono blanco y rojo. | Enemigo kitsune del Mundo 12 (Templo y Castillo). | 94×123 |
| `enemigos/kitsune_hechizo.png` | **Kitsune: hechizo.** Kitsune con la mano extendida y dos llamas azules flotando junto a las orejas. | Pose de hechizo de la Kitsune. | 107×120 |
| `enemigos/kitsune_vuela.png` | **Kitsune: vuela.** Kitsune saltando en el aire con una llama azul alrededor del brazo. | Pose de salto o ataque de la Kitsune. | 116×121 |
| `enemigos/mago_oscuro.png` | **Mago oscuro: con bastón.** Mago de túnica morada y negra con cuernos y un bastón con una gema morada. | Enemigo mago; sin usar aún. | 104×94 |
| `enemigos/mago_oscuro_hechizo.png` | **Mago oscuro: hechizo.** Mago oscuro sosteniendo una esfera morada de energía en la mano. | Pose de hechizo del Mago oscuro; sin usar aún. | 154×95 |
| `enemigos/ogro_azul_ataca.png` | **Ogro azul: ataca.** Ogro azul levantando el mazo de púas con una mano. | Pose de ataque del Ogro azul; sin usar aún. | 150×141 |
| `enemigos/ogro_azul_camina.png` | **Ogro azul: caminando.** Ogro azul-violeta con armadura negra y dorada, collar de cuentas y mazo de púas. | Ogro de zonas nocturnas; sin usar aún en el Mundo 12. | 123×135 |
| `enemigos/ogro_azul_camina_b.png` | **Ogro azul: siguiente paso.** Ogro azul con los puños cerrados avanzando con furia. | Segundo cuadro de caminata del Ogro azul; sin usar aún. | 121×125 |
| `enemigos/ogro_rojo_ataca.png` | **Ogro rojo: ataca.** Ogro rojo saltando con el mazo de púas en alto. | Pose de ataque del Ogro rojo. | 123×123 |
| `enemigos/ogro_rojo_camina.png` | **Ogro rojo: caminando.** Ogro rojo de pelo blanco con collar de cuentas doradas y un mazo con púas apoyado en el suelo. | Enemigo fuerte y lento (Ogro) del Mundo 12. | 115×127 |
| `enemigos/ogro_rojo_camina_b.png` | **Ogro rojo: siguiente paso.** Ogro rojo con un hueso grande en la mano, en el siguiente paso de la caminata. | Segundo cuadro de caminata del Ogro rojo. | 137×116 |
| `enemigos/oni_ataca.png` | **Oni de papel: ataca.** Demonio chibi de papel rojo-anaranjado con pliegues de origami, cuernos cremas y un mazo de madera, con el mazo en alto a punto de golpear. | Enemigo básico del Mundo 12; sirve como enemigo pequeño en cualquier nivel. | 168×207 |
| `enemigos/oni_camina_a.png` | **Oni de papel: camina a.** Demonio chibi de papel rojo-anaranjado con pliegues de origami, cuernos cremas y un mazo de madera, caminando con el pie derecho adelante. | Enemigo básico del Mundo 12; sirve como enemigo pequeño en cualquier nivel. | 123×162 |
| `enemigos/oni_camina_b.png` | **Oni de papel: camina b.** Demonio chibi de papel rojo-anaranjado con pliegues de origami, cuernos cremas y un mazo de madera, en el siguiente paso de la caminata. | Enemigo básico del Mundo 12; sirve como enemigo pequeño en cualquier nivel. | 140×191 |
| `enemigos/oni_derrota.png` | **Oni de papel: derrota.** Demonio chibi de papel rojo-anaranjado con pliegues de origami, cuernos cremas y un mazo de madera, deshaciéndose en tiras de papel. | Enemigo básico del Mundo 12; sirve como enemigo pequeño en cualquier nivel. | 131×184 |
| `enemigos/oni_herido.png` | **Oni de papel: herido.** Demonio chibi de papel rojo-anaranjado con pliegues de origami, cuernos cremas y un mazo de madera, golpeado, con ojos en espiral y estrellas. | Enemigo básico del Mundo 12; sirve como enemigo pequeño en cualquier nivel. | 141×246 |
| `enemigos/robot_camina.png` | **Robot rojo: de pie.** Robot de combate rojo y negro con puños grandes y ojos brillantes. | Enemigo mecánico; sin usar aún. | 99×78 |
| `enemigos/robot_dispara.png` | **Robot rojo: dispara.** Robot rojo con un cañón en el brazo disparando una llamarada. | Pose de disparo del Robot rojo; sin usar aún. | 129×86 |
| `enemigos/sombra_agachada.png` | **Ninja sombra: agachado.** Ninja sombra agachado con un shuriken en la mano y un destello morado. | Pose de daño o de espera de la Sombra. | 112×90 |
| `enemigos/sombra_carrera.png` | **Ninja sombra: carrera.** Ninja sombra corriendo inclinado con una estela morada. | Cuadro de carrera de la Sombra. | 99×82 |
| `enemigos/sombra_salta.png` | **Ninja sombra: salta.** Ninja de sombrero de paja oscuro con bufanda morada saltando con un kunai en la mano. | Enemigo rápido (Sombra) del Mundo 12. | 106×111 |
| `enemigos/sombra_shuriken.png` | **Ninja sombra: lanza shuriken.** Ninja sombra en el aire lanzando un shuriken con una mano. | Pose de lanzamiento; sin usar aún. | 109×103 |
| `enemigos/sombra_tajo.png` | **Ninja sombra: tajo.** Ninja sombra con una estela morada, dando un tajo con el kunai. | Pose de ataque de la Sombra. | 105×119 |
| `enemigos/veloz_ataca.png` | **Zorro veloz: ataca.** Ninja zorro chibi de pelo azul con orejas y cola, bufanda amarilla, dando un tajo con una estela dorada. | Enemigo rápido del Mundo 12; el espíritu sirve de efecto al derrotarlo. | 156×192 |
| `enemigos/veloz_camina_a.png` | **Zorro veloz: camina a.** Ninja zorro chibi de pelo azul con orejas y cola, bufanda amarilla, corriendo con un kunai en la mano. | Enemigo rápido del Mundo 12; el espíritu sirve de efecto al derrotarlo. | 144×184 |
| `enemigos/veloz_camina_b.png` | **Zorro veloz: camina b.** Ninja zorro chibi de pelo azul con orejas y cola, bufanda amarilla, agachado con una espada. | Enemigo rápido del Mundo 12; el espíritu sirve de efecto al derrotarlo. | 138×174 |
| `enemigos/veloz_espiritu.png` | **Zorro veloz: espiritu.** Ninja zorro chibi de pelo azul con orejas y cola, bufanda amarilla, rodeado de un espíritu de lobo azul brillante. | Enemigo rápido del Mundo 12; el espíritu sirve de efecto al derrotarlo. | 136×198 |
| `enemigos/veloz_herido.png` | **Zorro veloz: herido.** Ninja zorro chibi de pelo azul con orejas y cola, bufanda amarilla, golpeado, con ojos en espiral. | Enemigo rápido del Mundo 12; el espíritu sirve de efecto al derrotarlo. | 147×170 |
| `escenario/horizonte_aldea_farolillos.png` | **Horizonte: Aldea de Farolillos.** Isla de paisaje para el fondo: casa y pagoda de madera con farolillos rojos encendidos y un cerezo. | Escenario del borde superior del tablero en «Aldea de Farolillos» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 155×257 |
| `escenario/horizonte_arrozal.png` | **Horizonte: Camino de Arroz.** Isla de paisaje para el fondo: montaña nevada con terrazas de arroz, pagoda roja y cascada. | Escenario del borde superior del tablero en «Camino de Arroz» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 148×249 |
| `escenario/horizonte_bosque_niebla.png` | **Horizonte: Bosque de Niebla.** Isla de paisaje para el fondo: pinos altos sobre un claro con musgo. | Escenario del borde superior del tablero en «Bosque de Niebla» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 120×270 |
| `escenario/horizonte_cascada_sagrada.png` | **Horizonte: Cascada Sagrada.** Isla de paisaje para el fondo: gran cascada con un torii rojo en la cima y árboles. | Escenario del borde superior del tablero en «Cascada Sagrada» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 148×226 |
| `escenario/horizonte_castillo_oni.png` | **Horizonte: Castillo Oni.** Isla de paisaje para el fondo: castillo de varios tejados azules con estandartes rojos y ventanas encendidas. | Escenario del borde superior del tablero en «Castillo Oni» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 176×230 |
| `escenario/horizonte_puente_bambu.png` | **Horizonte: Puente de Bambú.** Isla de paisaje para el fondo: acantilados con bambú, un torii rojo, un puente colgante y una cascada. | Escenario del borde superior del tablero en «Puente de Bambú» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 186×255 |
| `escenario/horizonte_puerta_pueblo.png` | **Horizonte: Puerta del Pueblo.** Isla de paisaje para el fondo: torre de vigía de madera, casas de paja y cerezos rosas sobre una colina con escalera. | Escenario del borde superior del tablero en «Puerta del Pueblo» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 157×246 |
| `escenario/horizonte_templo_ruinas.png` | **Horizonte: Templo en Ruinas.** Isla de paisaje para el fondo: templo con torii, escalinata de piedra, linternas y columnas rotas. | Escenario del borde superior del tablero en «Templo en Ruinas» (Mundo 12); sirve de fondo decorativo en cualquier nivel. | 150×217 |
| `heroes/antarez_guardia.png` | **Antarez: guardia.** Antarez chibi de pelo azul plateado, banda ninja, bufanda roja y armadura azul, de pie en guardia con una katana a la espalda. | Guardián de katana del Mundo 12; sirve como Antarez en reposo. | 116×242 |
| `heroes/antarez_herido.png` | **Antarez: herido.** Antarez arrodillado con los ojos cerrados, apoyado en una mano y la bufanda desgarrada. | Pose de daño o derrota de Antarez. | 144×175 |
| `heroes/antarez_lanza.png` | **Antarez: lanza kunai.** Antarez saltando y lanzando un kunai de acero con la mano derecha. | Pose de lanzamiento de Antarez; sin usar aún. | 153×253 |
| `heroes/antarez_raiden.png` | **Antarez: Raiden.** Antarez con la katana rodeada de rayos azules eléctricos que recorren todo su cuerpo. | Poder Raiden (trueno) del Mundo 12; sirve como habilidad especial eléctrica. | 147×211 |
| `heroes/antarez_tajo.png` | **Antarez: tajo de fuego.** Antarez dando un tajo con la katana y una estela de fuego naranja alrededor de la hoja. | Pose de ataque de Antarez en el Mundo 12. | 174×218 |
| `heroes/arquero_verde.png` | **Arquero verde.** Arquero de pelo castaño, banda y capa verdes, con el arco tensado y una flecha verde brillante. | Defensor a distancia de disparo rápido del Mundo 12. | 189×219 |
| `heroes/kunoichi_roja_katana.png` | **Kunoichi roja con katana.** Kunoichi de pelo castaño en cola alta, bufanda roja y traje rojo y negro, de pie con una katana baja. | Defensora cuerpo a cuerpo rápida del Mundo 12 (Kunoichi roja). | 151×216 |
| `heroes/kunoichi_roja_orbe.png` | **Kunoichi roja: orbe de energía.** Kunoichi roja con una esfera de energía azul brillante entre las manos y remolinos de aire. | Pose de hechizo; efecto del poder Hielo en el Mundo 12. | 184×212 |
| `heroes/kunoichi_roja_tajo.png` | **Kunoichi roja: tajo azul.** Kunoichi roja lanzando un tajo de katana con una estela de energía azul y un brazo extendido. | Pose de ataque de la Kunoichi roja. | 198×241 |
| `heroes/maestro_pergamino.png` | **Maestro del pergamino.** Sabio de túnica blanca y dorada con un pergamino, con rayos dorados saltando de su mano. | Defensor mago de ataque en todo el carril del Mundo 12. | 178×213 |
| `heroes/ninja_azul_dagas.png` | **Ninja azul con dagas.** Ninja de máscara y capa azul con una daga en cada mano, en posición de combate. | Defensor cuerpo a cuerpo de doble daga del Mundo 12 (Ninja azul). | 166×216 |
| `heroes/ninja_azul_escudo.png` | **Ninja azul con escudo de cristal.** Ninja azul con una mano extendida sosteniendo un escudo hexagonal de cristal azul brillante. | Defensor tanque con escudo del Mundo 12. | 160×218 |
| `heroes/ninja_fuego.png` | **Ninja de fuego.** Ninja de armadura roja y banda roja sosteniendo una katana envuelta en llamas, bufanda al viento. | Defensor cuerpo a cuerpo de gran daño del Mundo 12. | 180×212 |
| `heroes/sakura_herida.png` | **Sakura: herida.** Sakura arrodillada con los ojos cerrados y gesto de dolor, apoyada en una mano. | Pose de daño o derrota de Sakura. | 148×203 |
| `heroes/sakura_lanza.png` | **Sakura: lanza kunai.** Sakura saltando y lanzando un kunai hacia la derecha, con expresión de grito. | Pose de disparo de Sakura en el Mundo 12; sirve para cualquier ataque a distancia. | 166×208 |
| `heroes/sakura_poder.png` | **Sakura: poder de pétalos.** Sakura con las manos juntas rodeada de un remolino rosa de pétalos de sakura. | Poder Humo de pétalos del Mundo 12; sirve como habilidad especial o transformación. | 177×230 |
| `heroes/sakura_reposo.png` | **Sakura: en guardia.** Sakura chibi de pelo rosa con cola alta, banda ninja, bufanda rosada y traje oscuro con armadura, de pie en guardia. | Defensora base del Mundo 12 (lanza kunai). Sirve como Sakura en reposo en cualquier nivel. | 133×226 |
| `heroes/sakura_tajo.png` | **Sakura: tajo de katana.** Sakura agachada dando un tajo con katana, con la mano libre extendida y la bufanda ondeando. | Pose de ataque cuerpo a cuerpo de Sakura; sin usar aún en el Mundo 12. | 170×186 |
| `items/brasero.png` | **Brasero de fuego.** Brasero de piedra y cuerda con una llama brillante. | Poder Fuego del Mundo 12; sirve como fuente de luz o fuego. | 80×92 |
| `items/cofre_chico.png` | **Cofre chico.** Cofre pequeño de madera y hierro con un rombo metálico. | Recompensa pequeña; sin usar aún. | 103×72 |
| `items/cofre_grande.png` | **Cofre grande.** Cofre grande de madera y hierro con estandarte rojo y remaches. | Recompensa o botín; sin usar aún. | 120×75 |
| `items/cristales_roca.png` | **Cristales azules en roca.** Grupo de cristales azules brillantes sobre una roca con musgo. | Poder Hielo del Mundo 12; sirve como recurso o decorado de cristal. | 121×102 |
| `items/estandarte.png` | **Estandarte de la aldea.** Bandera roja con una flor de cerezo blanca en un asta de madera. | Objeto decorativo o de checkpoint; sin usar aún. | 82×95 |
| `jefes/jefe_ataca.png` | **Rey Oni: ataca.** Jefe Oni rojo con tres cuernos dorados, armadura negra, capa morada y abanico de guerra, golpeando con el abanico y un arco de fuego. | Jefe final del Mundo 12 (Castillo Oni); sirve como jefe en otros niveles. | 155×234 |
| `jefes/jefe_barrido.png` | **Rey Oni: barrido.** Jefe Oni rojo con tres cuernos dorados, armadura negra, capa morada y abanico de guerra, girando y barriendo con el abanico en llamas. | Jefe final del Mundo 12 (Castillo Oni); sirve como jefe en otros niveles. | 144×220 |
| `jefes/jefe_derrota.png` | **Rey Oni: derrota.** Jefe Oni rojo con tres cuernos dorados, armadura negra, capa morada y abanico de guerra, caído de rodillas, con humo gris saliendo. | Jefe final del Mundo 12 (Castillo Oni); sirve como jefe en otros niveles. | 133×219 |
| `jefes/jefe_entrada.png` | **Rey Oni: entrada.** Jefe Oni rojo con tres cuernos dorados, armadura negra, capa morada y abanico de guerra, con un abanico de guerra en alto, rugiendo. | Jefe final del Mundo 12 (Castillo Oni); sirve como jefe en otros niveles. | 158×231 |
| `jefes/jefe_furia.png` | **Rey Oni: furia.** Jefe Oni rojo con tres cuernos dorados, armadura negra, capa morada y abanico de guerra, envuelto en llamas rojas en su fase final. | Jefe final del Mundo 12 (Castillo Oni); sirve como jefe en otros niveles. | 165×228 |
| `mecanismos/canon.png` | **Cañón.** Cañón de hierro con cuerda roja sobre una base de madera y piedras. | Defensa de daño en área del Mundo 12. | 135×133 |
| `mecanismos/cristal_chi.png` | **Altar de cristal de Chi.** Altar de piedra y oro con un gran cristal azul brillante y cristales pequeños. | Defensa de apoyo que genera Chi; sirve como altar o fuente de energía. | 89×154 |
| `mecanismos/farol_piedra.png` | **Farol de piedra.** Farol japonés con techo azul y una luz cálida sobre una base de piedra con estandarte. | Decoración o punto de luz; sin usar aún. | 117×126 |
| `mecanismos/kitsune_guardian.png` | **Kitsune guardián.** Estatua de zorro blanco con marcas rojas y un cascabel dorado sobre un pedestal de piedra. | Defensa de apoyo que cura a los defensores cercanos. | 108×127 |
| `mecanismos/lanzacohetes.png` | **Lanzacohetes.** Plataforma de madera con tres cohetes de punta roja y estandarte con flor de cerezo. | Defensa de gran daño en área del Mundo 12. | 121×153 |
| `mecanismos/torre_arquera.png` | **Torre arquera.** Torre de madera sobre base de piedra con un arco grande y estandarte rojo. | Defensa a distancia del Mundo 12. | 119×144 |
| `mecanismos/torre_rayo.png` | **Torre de rayo.** Torre de madera y cuerdas con una esfera morada que lanza rayos y un estandarte morado. | Defensa de rayo que atraviesa enemigos. | 90×155 |
| `mecanismos/torre_samurai.png` | **Torre samurái.** Torre de madera con techo de teja azul, farol y estandarte rojo con flor de cerezo. | Defensa mítica de gran daño del Mundo 12. | 129×161 |
| `muros/barricada_troncos.png` | **Barricada de troncos.** Tres troncos cruzados y atados con cuerda de cáñamo. | Muro básico del Mundo 12. | 111×102 |
| `muros/empalizada.png` | **Empalizada de estacas.** Valla de estacas de madera afiladas atadas con cuerda roja. | Muro alternativo; sin usar aún. | 138×85 |
| `muros/muro_piedra.png` | **Muro de piedra.** Muro de piedras con musgo y un estandarte rojo con flor de cerezo. | Muro resistente del Mundo 12. | 122×105 |
| `muros/valla_bambu.png` | **Valla de bambú.** Puente o valla corta de bambú con cuerdas y tablas. | Decoración o plataforma; sin usar aún. | 126×74 |
| `poderes/kunai_antarez.png` | **Kunai de Antarez.** Kunai de acero gris, de perfil. | Proyectil de Antarez; sin usar aún. | 40×16 |
| `poderes/kunai_sakura.png` | **Kunai de Sakura.** Kunai oscuro de hoja negra con un destello blanco, de perfil. | Proyectil de Sakura en el Mundo 12. | 32×18 |
| `terreno/suelo_aldea_farolillos.png` | **Piso: Aldea de Farolillos.** Losa cuadrada de suelo visto desde arriba: empedrado de piedra azul con flores de cerezo. | Piso de un carril del subnivel «Aldea de Farolillos» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 137×177 |
| `terreno/suelo_aldea_farolillos_textura.png` | **Textura de piso: Aldea de Farolillos.** Recorte interior sin bordes de la losa de «Aldea de Farolillos»: empedrado de piedra azul con flores de cerezo. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 99×127 |
| `terreno/suelo_arrozal.png` | **Piso: Camino de Arroz.** Losa cuadrada de suelo visto desde arriba: arrozal con agua azul y plantas de arroz verdes. | Piso de un carril del subnivel «Camino de Arroz» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 139×202 |
| `terreno/suelo_arrozal_textura.png` | **Textura de piso: Camino de Arroz.** Recorte interior sin bordes de la losa de «Camino de Arroz»: arrozal con agua azul y plantas de arroz verdes. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 100×146 |
| `terreno/suelo_bosque_niebla.png` | **Piso: Bosque de Niebla.** Losa cuadrada de suelo visto desde arriba: musgo verde con raíces de árbol y hojas. | Piso de un carril del subnivel «Bosque de Niebla» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 139×198 |
| `terreno/suelo_bosque_niebla_textura.png` | **Textura de piso: Bosque de Niebla.** Recorte interior sin bordes de la losa de «Bosque de Niebla»: musgo verde con raíces de árbol y hojas. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 100×143 |
| `terreno/suelo_cascada_sagrada.png` | **Piso: Cascada Sagrada.** Losa cuadrada de suelo visto desde arriba: rocas con musgo y una cascada de agua azul. | Piso de un carril del subnivel «Cascada Sagrada» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 145×216 |
| `terreno/suelo_cascada_sagrada_textura.png` | **Textura de piso: Cascada Sagrada.** Recorte interior sin bordes de la losa de «Cascada Sagrada»: rocas con musgo y una cascada de agua azul. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 105×156 |
| `terreno/suelo_castillo_oni.png` | **Piso: Castillo Oni.** Losa cuadrada de suelo visto desde arriba: roca negra con grietas de lava brillante. | Piso de un carril del subnivel «Castillo Oni» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 178×229 |
| `terreno/suelo_castillo_oni_textura.png` | **Textura de piso: Castillo Oni.** Recorte interior sin bordes de la losa de «Castillo Oni»: roca negra con grietas de lava brillante. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 129×165 |
| `terreno/suelo_puente_bambu.png` | **Piso: Puente de Bambú.** Losa cuadrada de suelo visto desde arriba: troncos de bambú dorado atados con cuerda. | Piso de un carril del subnivel «Puente de Bambú» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 144×200 |
| `terreno/suelo_puente_bambu_textura.png` | **Textura de piso: Puente de Bambú.** Recorte interior sin bordes de la losa de «Puente de Bambú»: troncos de bambú dorado atados con cuerda. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 104×144 |
| `terreno/suelo_puerta_pueblo.png` | **Piso: Puerta del Pueblo.** Losa cuadrada de suelo visto desde arriba: tierra apisonada con pasto, piedritas y hojas verdes. | Piso de un carril del subnivel «Puerta del Pueblo» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 143×209 |
| `terreno/suelo_puerta_pueblo_textura.png` | **Textura de piso: Puerta del Pueblo.** Recorte interior sin bordes de la losa de «Puerta del Pueblo»: tierra apisonada con pasto, piedritas y hojas verdes. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 103×151 |
| `terreno/suelo_templo_ruinas.png` | **Piso: Templo en Ruinas.** Losa cuadrada de suelo visto desde arriba: losas de piedra con rombos dorados y musgo. | Piso de un carril del subnivel «Templo en Ruinas» del Mundo 12; sirve como suelo en cualquier nivel de ese tema. | 137×225 |
| `terreno/suelo_templo_ruinas_textura.png` | **Textura de piso: Templo en Ruinas.** Recorte interior sin bordes de la losa de «Templo en Ruinas»: losas de piedra con rombos dorados y musgo. | Textura para rellenar el suelo del tablero sin líneas entre casillas. | 99×162 |
| `trampas/barril_puas.png` | **Barril de púas.** Barril de madera con púas de acero y base con hierros. | Trampa de gran daño del Mundo 12. | 96×81 |
| `trampas/estacas_bambu.png` | **Estacas de bambú.** Cinco estacas de bambú verde con punta afilada atadas con cuerda sobre una base de madera. | Trampa básica del Mundo 12. | 108×115 |
| `trampas/losa_lava.png` | **Losa de lava.** Losa de piedra con un símbolo rojo rodeada de lava brillante. | Trampa o plataforma de fuego; sin usar aún. | 119×63 |
| `trampas/mazo_colgante.png` | **Mazo colgante.** Bola de hierro con púas colgando de un marco de madera. | Trampa mítica de golpe enorme del Mundo 12. | 118×95 |
| `trampas/pinchos_hilera.png` | **Hilera de pinchos.** Fila de cinco pinchos de acero sobre una placa de madera. | Trampa o peligro de suelo; sin usar aún. | 130×81 |
| `trampas/sierra.png` | **Sierra circular.** Sierra circular con centro rojo montada en un marco de madera. | Trampa que daña muchas veces del Mundo 12. | 90×103 |
| `trampas/trampa_pinchos.png` | **Trampa de pinchos.** Placa de madera con cuatro grandes pinchos de acero. | Trampa de daño medio del Mundo 12. | 116×81 |

## Segunda tanda (hojas 9-13): 40 sprites nuevos
Generados con el prompt de «arte exclusivo del mundo 12» y recortados de `assets/_originales/nivel12/hoja9…hoja13`.
- **Hoja 9 · sellos, pergaminos y pistas** (`items/`, `interfaz/`, `poderes/`): sello escudo (Oni portasello), sello roto, pergamino, medallón de racha apagado/encendido, omamori de pista, ábaco, estallido de Chi.
- **Hoja 10 · escenario vivo** (`decorado/`): niebla, tablón roto/reparado, lodo, corriente, farolillo flotante, grieta rúnica, portal Oni.
- **Hoja 11 · Oni de élite** (`enemigos/`): portasello, tambor, tanuki de niebla, kappa (camina y ataca).
- **Hoja 12 · defensas nuevas** (`mecanismos/`, `muros/`, `trampas/`): campana, espejo, taiko, rueda de agua, espantapájaros, komainu, paraguas, red de cuerdas.
- **Hoja 13 · interfaz** (`interfaz/`): mano guía, anillos de casilla, vida (farolillo), máscara Oni, lacres de acierto/reintento, candado de estrellas.

Reglas del juego que usan este arte (`engine/nivel12/logica.js`): sello (inmune hasta acertar), racha de 5 = Estallido de Chi y pista, pista (omamori), lodo (subnivel 2), tablones rotos que se reparan con 1 Chi (subnivel 3), niebla del tanuki y espejo, campana, rueda, red, komainu, paraguas, taiko y tambor Oni.

## Tercera tanda (hojas 14-17): ciclos de caminar de 10 cuadros
Cuatro Oni de élite con ciclo de caminar fluido (`enemigos/<nombre>_cam_01.png … _10.png`), recortados de `assets/_originales/nivel12/hoja14…hoja17` y alineados a la **misma línea de suelo y la misma escala** (se pueden reproducir en bucle sin saltos; miran a la IZQUIERDA): `oni_portasello`, `oni_tambor`, `tanuki_niebla`, `kappa_cascada`.
- Se usan en `nivel12.html` con `ENE_ARTE.cam`/`camN` (engine/nivel12/visual.js): bucle a 6-11 cuadros por segundo según la velocidad del enemigo; se detiene si está congelado o aturdido. Las poses de ataque siguen siendo los sprites `*_ataca`.
- Cada serie está descrita en `assets/catalogo.json` y aparece en el banco de arte (`assets/banco.html`, `npm run banco`) como serie de 10 cuadros, lista para reutilizar en otros niveles.

## Cuarta tanda (hojas 18-26): ciclos de caminar de los enemigos antiguos y ciclos de ataque
- **Caminar (10 cuadros, `enemigos/<nombre>_cam_01…10.png`)**: `oni`, `veloz`, `gigante`, `golem`, `ogro`. Sustituyen en el nivel 12 a los 2 cuadros de caminar anteriores (`ENE_ARTE.cam`, con `camEsc` para igualar el tamaño con las poses antiguas de herido/derrota).
- **Ataque del ogro (`enemigos/ogro_ataque_01…10.png`)**: martillazo con explosión; se reproduce mientras el ogro golpea una defensa (`ENE_ARTE.atkcam`).
- Hojas de **ataque del Oni del taiko, tanuki ninja y kappa ninja** (hojas 24-26): su diseño no coincide con los Oni de élite del nivel 12, así que se usan como enemigos nuevos del **Nivel 1** (ver `assets/nivel1/LEEME.md`).
- Los 4 Oni de élite del nivel 12 (portasello, tambor, tanuki, kappa) mantienen su pose de ataque anterior.
- Originales en `assets/_originales/nivel12/hoja18…hoja26`.

