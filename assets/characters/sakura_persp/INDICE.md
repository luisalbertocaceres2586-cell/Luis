# Sakura · índice de sprites (perspectivas)

Catálogo para encontrar rápido cualquier cuadro de Sakura y reutilizarlo en otros niveles. **Ver todo de un vistazo: [`hoja_contacto.webp`](hoja_contacto.webp)** (o abrir `preview.html`).

- **48 cuadros**, PNG con fondo transparente (originales) y `.webp` (los que carga el juego). Mismo nombre, distinta extensión.
- **Ancla:** `ax` = centro de los pies y `ay` = suelas, en píxeles del dibujo. Sirven para que los pies queden siempre sobre el suelo aunque cada cuadro tenga distinto tamaño.
- **Escala:** `refH = 492` px es el alto de Sakura de pie. En el Nivel 6, 3.0 unidades de mundo ÷ 492 px = `KH`.
- **Datos:** `manifest.js` define `window.SAKURA_PERSP_MANIFEST` con `base`, `animations` (run_lado, giro, salto, kunai, carriles, acciones), `views` y `order`.

## Dónde se usa hoy

| Nivel | Qué usa | Cómo |
|---|---|---|
| **Nivel 6** | Todo el caminar en 8 direcciones (lado, espalda, frente y 4 diagonales), reposo según hacia dónde mira, saltos | Siempre activo. `?persp=0` vuelve a la Sakura anterior |
| Nivel 3 | `carriles` (espalda, inclinaciones, salto, deslizar) | `eve.js` con `?persp=1` |
| Juego principal, Niveles 1 y 2 | `run_lado`, `salto`, `kunai`, `acciones` | `eve.js` con `?persp=1` |

## Catálogo por tipo de movimiento

### Carrera de lado
_8 cuadros en bucle · 12 fps · mira a la derecha (voltear con scale.x=-1 para la izquierda)_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `run_lado_01.webp` | Carrera de lado, cuadro 1 de 8 | 339×486 | 130, 479 |
| `run_lado_02.webp` | Carrera de lado, cuadro 2 de 8 | 334×484 | 125, 484 |
| `run_lado_03.webp` | Carrera de lado, cuadro 3 de 8 | 340×476 | 144, 478 |
| `run_lado_04.webp` | Carrera de lado, cuadro 4 de 8 (se usa también como dash) | 330×456 | 126, 491 |
| `run_lado_05.webp` | Carrera de lado, cuadro 5 de 8 | 341×490 | 128, 491 |
| `run_lado_06.webp` | Carrera de lado, cuadro 6 de 8 | 322×492 | 138, 488 |
| `run_lado_07.webp` | Carrera de lado, cuadro 7 de 8 | 326×484 | 112, 486 |
| `run_lado_08.webp` | Carrera de lado, cuadro 8 de 8 | 313×478 | 100, 491 |

### Las 8 vistas (giro de 360°)
_Poses de pie, estáticas · sirven de reposo según hacia dónde mira y de diagonales al caminar_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `vista_frente.webp` | De pie, de frente | 250×501 | 148, 494 |
| `vista_tres_cuartos_der_frente.webp` | 3/4 frontal hacia la derecha (diagonal hacia ti, derecha) | 242×505 | 146, 498 |
| `vista_lado_der.webp` | De lado mirando a la derecha | 260×512 | 174, 511 |
| `vista_tres_cuartos_der_espalda.webp` | 3/4 trasera hacia la derecha (diagonal alejándose, derecha) | 265×501 | 167, 494 |
| `vista_espalda.webp` | De pie, de espalda | 275×500 | 160, 493 |
| `vista_tres_cuartos_izq_espalda.webp` | 3/4 trasera hacia la izquierda (diagonal alejándose, izquierda) | 317×502 | 220, 495 |
| `vista_lado_izq.webp` | De lado mirando a la izquierda | 269×497 | 98, 490 |
| `vista_tres_cuartos_izq_frente.webp` | 3/4 frontal hacia la izquierda (diagonal hacia ti, izquierda) | 270×505 | 100, 498 |

### Espalda y frente (carriles)
_Correr alejándose / hacia la cámara, inclinaciones para cambio de carril, salto y deslizamiento de espalda_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `espalda_correr_a.webp` | Corre alejándose (de espalda), pierna A | 260×505 | 155, 498 |
| `espalda_correr_b.webp` | Corre alejándose (de espalda), pierna B | 253×513 | 150, 506 |
| `espalda_inclina_a.webp` | De espalda, inclinada a un lado (cambio de carril A) | 240×498 | 40, 491 |
| `espalda_inclina_b.webp` | De espalda, inclinada al otro lado (cambio de carril B) | 241×511 | 70, 504 |
| `espalda_salto.webp` | Salto de espalda | 262×424 | 134, 417 |
| `espalda_deslizar.webp` | Deslizamiento de espalda (baja) | 363×374 | 181, 367 |
| `frente_correr_a.webp` | Corre hacia la cámara (de frente), pierna A | 275×516 | 154, 513 |
| `frente_correr_b.webp` | Corre hacia la cámara (de frente), pierna B | 297×491 | 162, 484 |

### Salto
_8 cuadros en orden · 12 fps · de lado_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `salto_01_agacha.webp` | Se agacha para saltar | 340×408 | 138, 401 |
| `salto_02_despegue.webp` | Despegue | 306×477 | 94, 470 |
| `salto_03_subida.webp` | Subiendo | 284×459 | 60, 452 |
| `salto_04_recogida.webp` | Recoge las piernas | 301×404 | 156, 397 |
| `salto_05_cima.webp` | Cima del salto | 325×398 | 170, 391 |
| `salto_06_inicio_caida.webp` | Empieza a caer | 309×467 | 205, 460 |
| `salto_07_caida.webp` | Cayendo | 295×478 | 160, 471 |
| `salto_08_aterriza.webp` | Aterriza | 305×411 | 167, 404 |

### Lanzar kunai / ataque
_8 cuadros · 14 fps · de lado_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `kunai_01_guardia.webp` | Guardia con kunai en mano | 326×455 | 134, 448 |
| `kunai_02_carga.webp` | Carga el brazo | 334×482 | 152, 475 |
| `kunai_03_lanza_der.webp` | Lanza a la derecha | 405×495 | 118, 488 |
| `kunai_04_lanza_izq.webp` | Lanza a la izquierda | 318×491 | 99, 484 |
| `kunai_05_lanza_doble.webp` | Lanza dos kunai a la vez | 422×485 | 82, 478 |
| `kunai_06_lanza_corriendo.webp` | Lanza mientras corre | 346×482 | 50, 475 |
| `kunai_07_lanza_aire.webp` | Lanza en el aire | 408×456 | 148, 449 |
| `kunai_08_recupera.webp` | Recupera la postura | 340×459 | 174, 452 |

### Acciones sueltas
_Reposo, agachada, deslizar, golpe, caída, doble salto y victoria_

| Archivo | Qué es | Tamaño | Ancla (ax, ay) |
|---|---|---|---|
| `accion_idle.webp` | Reposo (de lado, mirando a la derecha) | 326×519 | 184, 512 |
| `accion_agachar.webp` | Agachada | 338×393 | 200, 386 |
| `accion_deslizar.webp` | Deslizamiento de lado | 467×366 | 246, 359 |
| `accion_golpe.webp` | Recibe un golpe | 344×392 | 220, 385 |
| `accion_caida.webp` | Cae derrotada | 426×310 | 222, 303 |
| `accion_doble_salto.webp` | Doble salto / planeo | 332×508 | 152, 501 |
| `accion_victoria.webp` | Celebra la victoria (de lado) | 308×504 | 172, 497 |
| `accion_victoria_frente.webp` | Celebra la victoria de frente | 291×510 | 174, 503 |

## Cómo caminar en 8 direcciones en otro nivel (receta del Nivel 6)

1. Carga `assets/characters/sakura_persp/manifest.js` y crea una textura por cuadro (`base + file` cambiando `.png` por `.webp`).
2. Calcula hacia dónde va **en pantalla** (no en el mundo). Con una cámara de ángulo `yaw`: derecha = `vx·cos(yaw) − vz·sin(yaw)`, alejarse = `−(vx·sin(yaw) + vz·cos(yaw))`. El ángulo es `atan2(derecha, alejarse)` y se divide en 8 sectores de 45°; usa un poco de histéresis (±7°) para que no parpadee en el límite.
3. Elige el sprite por sector:

| Sector | Mira | Sprite |
|---|---|---|
| 0 | Se aleja | `espalda_correr_a` / `espalda_correr_b` (alternar cada ~2 cuadros) |
| 1 | Diagonal alejándose, derecha | `vista_tres_cuartos_der_espalda` |
| 2 | Derecha | `run_lado_01..08` |
| 3 | Diagonal hacia ti, derecha | `vista_tres_cuartos_der_frente` |
| 4 | Hacia ti | `frente_correr_a` / `frente_correr_b` |
| 5 | Diagonal hacia ti, izquierda | `vista_tres_cuartos_izq_frente` |
| 6 | Izquierda | `run_lado_01..08` con `scale.x = -1` |
| 7 | Diagonal alejándose, izquierda | `vista_tres_cuartos_izq_espalda` |

4. Las diagonales son poses fijas: para que parezcan caminar suma un saltito (`|sin(fase)|·0.11`) y un balanceo (`sin(fase)·0.07 rad`). **Pendiente ideal:** 2 cuadros de carrera por diagonal (4 diagonales × 2 = 8 imágenes) para zancada real.
5. Pon el cuadro con `ax, ay` sobre los pies del personaje y escala `altura_deseada / 492`.

El código completo está en `nivel6.html`: busca `PERSP` y `fsec`.

> Si agregas sprites nuevos aquí, añade su fila a este índice y regenera `hoja_contacto.webp`.
