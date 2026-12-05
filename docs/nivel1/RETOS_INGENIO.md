# Retos de ingenio del Nivel 1 (v2)

Seis retos de pensar que salen **solo en el Nivel 1** (`params.retos`, lo activa `motor.js` cuando no es Nivel 2). Cada uno abre una reja o cruza un abismo y da 5 pergaminos. Al resolver los seis hay un corazón extra y el título «Maestro del ingenio».

| Reto | Zona | Cómo se juega | Dónde vive |
|---|---|---|---|
| Puente de bambú | bosque | ventana: elegir cañas de 2, 3, 4, 6 hasta sumar justo el abismo | panel `puente` |
| Estanque de piedras | bosque | ventana tipo Sokoban, 3 etapas | panel `estanque` |
| Sombras del guardián | bosque | en el mundo: quieto cuando mira, avanza cuando da la espalda | `pasoSigilo` |
| Linternas | cueva | en el mundo: repetir con tajo/shuriken el orden de luces (3, 4, 5) | `pasoLinternas` |
| Santuario de espejos | cueva | ventana: girar espejos hasta encender todos los cristales, 3 etapas | panel `espejos` |
| Balanza del dojo | templo | ventana: `tabla × k` a la izquierda, pesas de 1, 2, 5, 10 a la derecha | panel `balanza` |

## Archivos
- `engine/nivel1/retos-logica.js`: lógica pura (tableros, planes sorteados, solucionadores y pistas). Sin DOM. La usan el generador y las pruebas.
- `engine/nivel1/retos-ingenio.js`: simulación y dibujo en el mundo (`window.N1ret`), enganchado desde `elementos.js`.
- `engine/nivel1/retos-paneles.js`: las ventanas (`window.N1retPan`). Mientras están abiertas el juego queda en pausa (`s.eligiendo`) y `motor.js` les pasa las teclas.
- `engine/nivel1/gen-nivel.js`: módulos `puenteBambu`, `estanque`, `espejosRayo`, `balanzaDojo`, `linternas`, `sigilo` y su validación.
- `assets/nivel1/retos/`: 40 sprites (5 hojas de 8) recortados con fondo transparente.
- `tests/retos.test.js`: comprueba que **todo tiene solución** (tableros, puente, balanza, pistas) y simula el mundo y las ventanas.

## Agregar un tablero nuevo
1. Estanque: añade el tablero a `SOKOBAN_TIERS` (etapa fácil, media o difícil). `# pilar · $ roca · . estanque · @ ninja`. Debe pedir más pasos que cualquier tablero de la etapa anterior.
2. Espejos: añade el tablero a `ESPEJOS_TIERS` (emisor, cristales, bloques y espejos con su giro inicial `o`: 0 es «/» y 1 es «\»). No puede empezar resuelto.
3. Corre `node tests/retos.test.js`: verifica solución, dificultad creciente y pistas. Cada nivel sortea una variante por etapa.

## Pistas 💡
Cada ventana tiene un botón de pista que calcula la solución desde el estado ACTUAL: el estanque marca el siguiente movimiento y avisa si ya no hay salida; los espejos marcan cuál girar; la balanza y el puente marcan la pesa o caña que sirve y avisan cuando hay que quitar.
