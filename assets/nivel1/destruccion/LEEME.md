# Objetos que se destruyen poco a poco (Nivel 1)

Cada objeto tiene **10 fotogramas**: el 01 es el objeto entero y el 10 son los restos finales. Cada golpe de espada avanza uno o varios cuadros (según los golpes que aguante), lanza astillas, sacude el objeto y suena la madera. Los recortes salen de hojas de sprites de 5 columnas × 2 filas hechas con ChatGPT (originales en `_hojas_originales/`).

## Cómo se usan en el juego

- `engine/nivel1/destruccion.js` (módulo `N1des`) lee `engine/nivel1/destruccion-datos.js` y dibuja el cuadro que toca. Si algo no carga, el motor dibuja los sprites de siempre.
- **Carreta**: se desliza con cada golpe, la rueda (radios y buje) **gira de verdad** según lo que avanza, el cuerpo se balancea, el farol cuelga como péndulo y **alumbra** (titila y se apaga al romperse). Desde el 4.º golpe la rueda se rompe y se atasca; al 9.º no queda nada. Si hace falta para seguir (muro, acertijo de empujar), se repara con **E** (en el celular, el botón 💬).
- **Cajas de madera** de los retos: 5 golpes; se reparan con E.
- **Vallas, carteles y faroles de templo**: decorado que se rompe y desaparece (no se repara).
- Cada cuadro trae su **ancla** (`ax`,`ay`: centro y base del cuerpo) para que los 10 queden pegados al mismo suelo aunque cada recorte mida distinto, y su **luz** (`luz`: centro y tamaño del brillo del farol) para dibujar el resplandor.
- Las carretas tienen además capas listas para animar (`*_base`, `*_rueda`, `*_farol`) en los cuadros 1–4 (la carreta oscura también en el 5): cuerpo sin rueda ni farol, disco de la rueda y farol suelto.

## Inventario

| Id | Qué es | Golpes | ¿Se usa en el Nivel 1? |
|---|---|---|---|
| `carreta_a` | **Carreta de madera (dorada)**. Carreta japonesa de mercader, vista 3/4: techo de tablones atados con cuerda, caja de madera, dos sacos de arroz, barril, rueda grande de 12 radios y farol de papel naranja colgando a la izquierda. Es la misma de decorado/carreta_madera.png. | 9 | Sí · carreta (50 %) |
| `carreta_b` | **Carreta de madera (oscura)**. Variante oscura y desgastada de la carreta: techo grande de tablones, un saco claro, barril, rueda de hierro con 12 radios y farolillo rojo a la izquierda. | 9 | Sí · carreta (50 %) |
| `caja_madera` | **Caja de madera reforzada**. Caja de madera con esquinas de metal, cuerda con nudo al frente y musgo arriba. Se parte tablón a tablón hasta quedar en astillas, cuerda y una esquina de hierro. | 5 | Sí · cajas de madera de los retos |
| `valla_aspa` | **Valla de madera con amarres en aspa**. Valla de dos postes con dos travesaños y cuerdas cruzadas en aspa, con pasto y piedritas en la base. | 6 | Sí · decorado «valla» |
| `valla_bambu` | **Valla de postes y estacas con base de piedra**. Cerca robusta de postes gruesos y estacas de bambú entre dos travesaños atornillados, sobre una base de piedras con musgo. | 6 | Sí · decorado «valla» |
| `cartel_flecha_a` | **Cartel flecha con enredadera (A)**. Poste de madera con una tabla en forma de flecha hacia la derecha, atada con tornillo y enredadera de hojas verdes; piedra y pasto en la base. | 5 | Sí · decorado «cartel» |
| `cartel_flecha_b` | **Cartel flecha con cuerda y hiedra (B)**. Poste con flecha de madera atada con cuerda gruesa e hiedra enrollada; base de piedras con musgo. | 5 | Sí · decorado «cartel» |
| `farol_templo_a` | **Farol de templo de tejas azules**. Farol de poste con tejadillo de tejas azul oscuro y remate dorado, caja de luz con paneles de papel encendidos y base de piedras con musgo. | 6 | Sí · estatuas «kitsune» sin premio se vuelven faroles |
| `farol_templo_b` | **Farol de templo de tejas azules (luz intensa)**. Igual que el farol de tejas azules pero con una llama más viva y cuerpo de madera más labrado. | 6 | Sí · ídem |
| `farol_templo_flor` | **Farol de templo con flor de cerezo**. Farol de madera con tejadillo oscuro y un emblema de flor de cerezo rojo en el papel; base de piedra con musgo. | 6 | Sí · ídem |
| `farol_papel_colgante` | **Farol de papel colgante con flor de cerezo**. Farol de papel naranja con flor de cerezo y borla roja que cuelga de un brazo de madera atado con cuerda; se rasga, se desarma y cae. | 5 | No (guardado para otros niveles) |

### Dónde reutilizarlos

- **Carreta de madera (dorada)** (`carreta_a/`): Nivel 1: carreta empujable (muro alto y acertijo «Empuja la carreta»). Sirve en cualquier nivel de mercado, aldea o camino.
- **Carreta de madera (oscura)** (`carreta_b/`): Nivel 1: segunda apariencia de la carreta (se alterna con la dorada). Buena para cuevas, noche o ambientes sombríos.
- **Caja de madera reforzada** (`caja_madera/`): Nivel 1: cajas de los retos de ingenio (se empujan sobre las placas). Útil para cualquier nivel con cajas rompibles o botín.
- **Valla de madera con amarres en aspa** (`valla_aspa/`): Nivel 1: decorado «valla» (variante A). Cualquier nivel de bosque, aldea o camino.
- **Valla de postes y estacas con base de piedra** (`valla_bambu/`): Nivel 1: decorado «valla» (variante B). Corrales, puertas de aldea, límites de camino.
- **Cartel flecha con enredadera (A)** (`cartel_flecha_a/`): Nivel 1: decorado «cartel» (el que muestra los avisos). Señalización en cualquier nivel.
- **Cartel flecha con cuerda y hiedra (B)** (`cartel_flecha_b/`): Nivel 1: decorado «cartel» (variante B).
- **Farol de templo de tejas azules** (`farol_templo_a/`): Nivel 1: farol del templo (luz real que se apaga al romperse). Senderos de templo, jardines, noche.
- **Farol de templo de tejas azules (luz intensa)** (`farol_templo_b/`): Variante del farol de templo para alternar.
- **Farol de templo con flor de cerezo** (`farol_templo_flor/`): Nivel 1 (zona de templo) y niveles de Sakura.
- **Farol de papel colgante con flor de cerezo** (`farol_papel_colgante/`): Guardado para otros niveles (posadas, cuevas con faroles, aldeas). No se usa aún en el Nivel 1.

## Archivos

- `<id>/<id>_01.png … _10.png` (+ `.webp`): los 10 cuadros recortados, con transparencia real.
- `<id>/<id>_NN_base|_rueda|_farol.png`: capas de la carreta.
- `destruccion.json`: datos legibles (nombre, descripción, uso, golpes, cuadros, anclas, luces). `engine/nivel1/destruccion-datos.js` es la copia que lee el juego.
- `_hojas_originales/`: las hojas tal como las generó ChatGPT (+ `hojas.json` con cómo recortarlas). La de la valla de bambú traía el fondo de cuadros dibujado: el recorte se lo quita.
- `_referencia/`: los dos GIF de referencia de la carreta (movimiento y destrucción), sin usar en el juego.

## Regenerar o agregar un objeto

1. Pon la hoja (5×2, fondo transparente) en `_hojas_originales/` y agrégala a `hojas.json`; agrega su ficha (`META`) en `tools/n1_recortar_destruccion.py`.
2. `python3 tools/n1_recortar_destruccion.py` (recorta) y luego `python3 tools/n1_recortar_destruccion.py --meta` (datos, luces y capas).
3. `python3 tools/convertir_webp.py --solo-mapa` y `node tools/generar_precache.js`.

