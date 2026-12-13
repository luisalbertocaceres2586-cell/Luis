# Sakura de frente: poses expresivas

Sakura Eve (pelo rosa con puntas violeta) dibujada **de frente** en 68 poses, recortadas de las hojas de arte de diciembre de 2026.
Sirven para diálogos, tutoriales, presentadora, pantallas de resultado, pausa, etc. Cada pose tiene **PNG** (respaldo) y **WebP** (el que se usa).

- `poses.json` / `manifest.js` → lista completa con nombre, descripción, estado de la boca, tamaño y datos de cara (`cara` = centro y ancho de la banda ninja, en fracciones del recorte).
- `habla` (solo en 3 poses de boca cerrada) → posición de la boca para animarla (sincronía de labios).
- Quien las usa hoy: `engine/ui/presentadora.js` (Sakura presentadora del selector de mundos).

## Cómo usarlas
```js
SakuraPresentadora.decir([
  { pose: 'saluda', texto: '¡Hola, {nombre}!' },          // plano entero con gesto
  { pose: 'habla',  texto: 'Te explico el mundo…' },        // primer plano de la cara con la boca animada
  { pose: 'pizarra', texto: 'Mira esta tabla.' }
], { nombre: 'Ana', onfin: (saltado) => {} });
```
Poses disponibles en el módulo: `habla, saluda, senala, explica, piensa, sorprendida, alegre, pulgar, libro, pizarra, idea, duda, celebra, grafica`.
Para usar otra, agrégala a `POSES` en `presentadora.js` con su **ruta completa** (así el modo sin internet la guarda) y sus datos de `poses.json`.

## Series

### Sakura de frente en poses de conversación — `base/` (10 poses)

| # | Archivo | Qué es | Boca |
|---|---|---|---|
| 01 | `sakura_base_01_neutral` | **Neutral sonriente.** De pie, brazos a los lados y sonrisa tranquila. Pose de reposo para empezar cualquier escena. | cerrada |
| 02 | `sakura_base_02_saluda` | **Saluda.** Levanta la mano abierta para saludar, sonriendo con la boca abierta. | abierta |
| 03 | `sakura_base_03_senala` | **Señala al frente.** Apunta con el dedo hacia la cámara con gesto decidido; ideal para avisar o dar una orden. | abierta |
| 04 | `sakura_base_04_explica` | **Explica con las palmas abiertas.** Abre ambas manos a los lados mientras habla, como explicando o preguntando qué hacer. | abierta |
| 05 | `sakura_base_05_piensa` | **Piensa.** Mano en la barbilla y brazo cruzado, ceño dudoso y boca cerrada. | cerrada |
| 06 | `sakura_base_06_sorprendida` | **Sorprendida.** Manos en las mejillas y boca en forma de O. | abierta |
| 07 | `sakura_base_07_saludo_nervioso` | **Saludo nervioso.** Brazo levantado hacia la cabeza con una gota de sudor; sonríe con timidez. | abierta |
| 08 | `sakura_base_08_alegre` | **Alegre.** Ojos cerrados, sonrisa enorme y puños cerrados de alegría. | abierta |
| 09 | `sakura_base_09_suplica` | **Suplica.** Manos juntas frente al pecho, mirada de súplica o preocupación. | cerrada |
| 10 | `sakura_base_10_pulgar_guino` | **Pulgar arriba y guiño.** Pulgar levantado, guiño y mano en la cadera; aprobación o ánimo. | abierta |

### Sakura de frente en poses de combate — `combate/` (10 poses)

| # | Archivo | Qué es | Boca |
|---|---|---|---|
| 01 | `sakura_combate_01_guardia` | **Guardia con los puños.** Postura de combate con las piernas abiertas y los puños frente al pecho, ceño serio. | cerrada |
| 02 | `sakura_combate_02_espada_en_alto` | **Espada en alto.** Levanta la espada con una mano y grita, lista para atacar. | abierta |
| 03 | `sakura_combate_03_lanza_kunai` | **Lanza un kunai.** Brazo extendido con un kunai grande apuntando a la cámara. | abierta |
| 04 | `sakura_combate_04_rodillazo_punio` | **Salto con rodilla y puño.** En el aire con una rodilla arriba y un puño atrás, a punto de golpear. | abierta |
| 05 | `sakura_combate_05_agachada_petalos` | **Agachada con pétalos.** En cuclillas con una mano en el suelo y pétalos de cerezo; mirada seria, para aparecer o prepararse. | cerrada |
| 06 | `sakura_combate_06_carrera_golpe` | **Carrera con puño.** Cuerpo ladeado corriendo con el puño atrás y expresión concentrada. | abierta |
| 07 | `sakura_combate_07_bloqueo` | **Bloqueo.** Brazos cruzados frente a la cara para defenderse de un golpe. | cerrada |
| 08 | `sakura_combate_08_tajo_magico` | **Tajo mágico violeta.** Espada cortando el aire con una estela de energía violeta. | cerrada |
| 09 | `sakura_combate_09_grito_ataque` | **Grito de ataque.** Ojos cerrados y gran grito con marcas de impacto violetas. | abierta |
| 10 | `sakura_combate_10_victoria_punio` | **Victoria con el puño en alto.** Puño al aire y risa con los ojos cerrados tras ganar. | abierta |

### Sakura de frente con emociones marcadas — `emociones/` (10 poses)

| # | Archivo | Qué es | Boca |
|---|---|---|---|
| 01 | `sakura_emociones_01_manos_cadera` | **Manos en la cadera.** Sonríe segura con ambas manos en la cintura. | cerrada |
| 02 | `sakura_emociones_02_paz_guino` | **Paz y guiño.** Hace la V de la victoria con la mano y guiña un ojo. | abierta |
| 03 | `sakura_emociones_03_enfadada` | **Enfadada.** Ceño fruncido, puños cerrados y marca de enfado roja en el pelo. | abierta |
| 04 | `sakura_emociones_04_sonrojada` | **Sonrojada.** Se tapa la boca con las manos, mejillas rojas y corazones rosas. | cerrada |
| 05 | `sakura_emociones_05_triste_llorando` | **Triste llorando.** Sentada abrazando las rodillas con lágrimas y un corazón roto. | cerrada |
| 06 | `sakura_emociones_06_asustada` | **Asustada.** Manos en las mejillas, boca abierta y destellos amarillos de susto. | abierta |
| 07 | `sakura_emociones_07_temblando` | **Temblando de miedo.** Encogida abrazándose las rodillas con líneas azules de temblor. | abierta |
| 08 | `sakura_emociones_08_agachada_lista` | **Agachada lista.** En cuclillas con una mano apoyada en el suelo, mirada seria hacia adelante. | cerrada |
| 09 | `sakura_emociones_09_celebra_brazos_arriba` | **Celebra con los brazos arriba.** Salta de alegría con los brazos en alto y destellos amarillos. | abierta |
| 10 | `sakura_emociones_10_medita_petalos` | **Medita entre pétalos.** Sentada con las piernas cruzadas, ojos cerrados y pétalos de cerezo flotando. | cerrada |

### Sakura presentadora con libro, pizarra y gráficas — `presentadora/` (10 poses)

| # | Archivo | Qué es | Boca |
|---|---|---|---|
| 01 | `sakura_presentadora_01_presenta_libro` | **Presenta con un libro.** Extiende la mano abierta para presentar algo y sostiene un libro azul bajo el brazo. | abierta |
| 02 | `sakura_presentadora_02_pizarra` | **Señala la pizarra.** Con un puntero señala una pizarra verde con un triángulo y un gráfico circular. | abierta |
| 03 | `sakura_presentadora_03_gafas_lee` | **Gafas y libro abierto.** Se ajusta unas gafas y lee un libro abierto con aire de profesora. | cerrada |
| 04 | `sakura_presentadora_04_idea_bombilla` | **Idea con bombilla.** Levanta un dedo con una bombilla encendida sobre la cabeza. | abierta |
| 05 | `sakura_presentadora_05_pulgar_estrella` | **Pulgar arriba con estrella.** Guiña, levanta el pulgar y sostiene un libro; estrella dorada de aprobación. | abierta |
| 06 | `sakura_presentadora_06_lee_puntero` | **Lee con puntero.** Ojos cerrados, un libro en una mano y un puntero en la otra, recitando una lección. | abierta |
| 07 | `sakura_presentadora_07_duda_interrogacion` | **Duda con interrogación.** Mano en la barbilla y un signo de interrogación morado sobre la cabeza. | abierta |
| 08 | `sakura_presentadora_08_celebra_salto` | **Celebra saltando.** Salta con los puños en alto y destellos naranjas de emoción. | abierta |
| 09 | `sakura_presentadora_09_muestra_grafica` | **Muestra gráficas.** Señala un panel con barras de colores y un gráfico circular. | abierta |
| 10 | `sakura_presentadora_10_medita_manos_juntas` | **Medita con las manos juntas.** Sentada con las piernas cruzadas, ojos cerrados y manos juntas. | cerrada |

### Sakura con capa magenta (versión capa), 28 poses — `capa/` (28 poses)

| # | Archivo | Qué es | Boca |
|---|---|---|---|
| 01 | `sakura_capa_01_neutral` | **Neutral con capa.** De pie con la capa magenta ondeando, sonrisa suave y manos junto al cuerpo. | cerrada |
| 02 | `sakura_capa_02_manos_cadera` | **Manos en la cadera con capa.** Pose segura con ambas manos en la cintura. | cerrada |
| 03 | `sakura_capa_03_paz_guino` | **Paz y guiño con capa.** Hace la V con la mano y guiña un ojo. | abierta |
| 04 | `sakura_capa_04_presenta_mano` | **Presenta con la mano extendida.** Extiende una mano para presentar y lleva un pequeño libro oscuro en la otra. | abierta |
| 05 | `sakura_capa_05_libro_orbe` | **Libro con orbe mágico.** Sostiene un libro abierto del que sale un orbe de luz morada. | cerrada |
| 06 | `sakura_capa_06_espada_salto` | **Salto con espada.** Salta con una katana larga cruzada en diagonal. | abierta |
| 07 | `sakura_capa_07_patada_viento` | **Patada con estela.** Patada voladora con destellos y estelas rosas de viento. | abierta |
| 08 | `sakura_capa_08_medita_sentada` | **Medita sentada.** Sentada con las piernas cruzadas, ojos cerrados y una esfera oscura al lado. | cerrada |
| 09 | `sakura_capa_09_piensa_arrodillada` | **Piensa arrodillada.** Arrodillada con la mano en la barbilla y los ojos cerrados. | cerrada |
| 10 | `sakura_capa_10_sorpresa_exclamacion` | **Sorpresa con exclamaciones.** Arrodillada con la boca abierta y dos signos de exclamación amarillos. | abierta |
| 11 | `sakura_capa_11_alegre_brazos_arriba` | **Alegre con los brazos arriba.** Arrodillada, ojos cerrados y los brazos levantados de alegría. | abierta |
| 12 | `sakura_capa_12_llora` | **Llora.** Se cubre la cara con las manos con lágrimas. | cerrada |
| 13 | `sakura_capa_13_sonrojada_corazon` | **Sonrojada con corazón.** Mano en la boca, mejillas rojas y un corazón rosa. | cerrada |
| 14 | `sakura_capa_14_furia_fuego` | **Furia con fuego.** Ojos rojos, dientes apretados y llamas alrededor de los puños. | abierta |
| 15 | `sakura_capa_15_abrazada_rodillas` | **Abrazada a las rodillas.** Esconde la cara entre las rodillas, encogida. | cerrada |
| 16 | `sakura_capa_16_deslizamiento_viento_azul` | **Deslizamiento con viento azul.** Agachada y deslizándose con una estela de viento azul, mirada de reojo. | cerrada |
| 17 | `sakura_capa_17_tajo_rosa` | **Gran tajo rosa.** En el aire con una enorme estela rosa de ataque. | abierta |
| 18 | `sakura_capa_18_espada_aura_azul` | **Espada con aura azul.** Agachada con la espada hacia atrás y un aura azul de energía. | cerrada |
| 19 | `sakura_capa_19_petalos` | **Entre pétalos de cerezo.** Agachada y saltando rodeada de pétalos de cerezo. | abierta |
| 20 | `sakura_capa_20_pergamino` | **Muestra un pergamino.** Sostiene un pergamino con una flor de cerezo. | cerrada |
| 21 | `sakura_capa_21_mano_extendida` | **Mano extendida.** Extiende la mano hacia la cámara, sonriendo, invitando a seguir. | abierta |
| 22 | `sakura_capa_22_pizarra_blanca` | **Señala la pantalla blanca.** Con un puntero señala una pantalla o pizarra blanca. | abierta |
| 23 | `sakura_capa_23_pulgar_destellos` | **Pulgar arriba con destellos.** Pulgar levantado, guiño y destellos dorados. | abierta |
| 24 | `sakura_capa_24_duda_manos_boca` | **Duda con interrogación.** Manos junto a la boca y un signo de interrogación morado. | cerrada |
| 25 | `sakura_capa_25_abraza_zorro` | **Abraza al zorrito.** Abraza a un zorro naranja sonriente; compañero del Nivel 2. | cerrada |
| 26 | `sakura_capa_26_dormida_zzz` | **Dormida.** Tumbada de lado durmiendo con "Zzz" azules. | cerrada |
| 27 | `sakura_capa_27_susto_exclamaciones` | **Susto con exclamaciones.** Manos en las mejillas, boca abierta y dos exclamaciones amarillas. | abierta |
| 28 | `sakura_capa_28_de_espalda` | **Vista de espalda.** De pie, vista de espalda, con la coleta y la capa; útil para escenas de caminar o carril. | no-visible |

## Otros
- `../heroe_azul_expresiones/` → una hoja de 10 poses de un **héroe de pelo azul con mechón rojo** (bufanda roja, armadura, dos katanas). Pendiente de confirmar de qué personaje es.
- Las hojas originales completas no se guardaron aquí; las poses están recortadas con fondo transparente (alfa).
