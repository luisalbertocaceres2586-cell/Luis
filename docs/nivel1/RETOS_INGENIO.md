# Retos de ingenio del Nivel 1 (v4)

Doce retos de pensar que salen **solo en el Nivel 1** (`params.retos`, lo activa `motor.js` cuando no es Nivel 2): 4 en el bosque, 4 en la cueva y 4 en el templo. Cada uno abre una reja o cruza un abismo y da 5 pergaminos. Al resolver los diez hay un corazón extra y el título «Maestro del ingenio».

| Reto | Zona | Cómo se juega | Dónde vive |
|---|---|---|---|
| Puente de bambú | bosque | ventana: elegir cañas de 2, 3, 4, 6 hasta sumar justo el abismo | panel `puente` |
| Estanque de piedras | bosque | ventana tipo Sokoban, 3 etapas | panel `estanque` |
| Sombras del guardián | bosque | en el mundo: quieto cuando mira, avanza cuando da la espalda | `pasoSigilo` |
| Linternas | cueva | en el mundo: repetir con tajo/shuriken el orden de luces (3, 4, 5) | `pasoLinternas` |
| Santuario de espejos | cueva | ventana: girar espejos hasta encender todos los cristales, 3 etapas | panel `espejos` |
| Balanza del dojo | templo | ventana: `tabla × k` a la izquierda, pesas de 1, 2, 5, 10 a la derecha | panel `balanza` |
| **Camino de las losas** | bosque | ventana en 3 etapas: **Sakura camina en 8 direcciones (eje Z)** por una sala de losas numeradas y pisa SOLO las de la regla, en orden (tabla, serie que suma de a d, cuadrados o triangulares). Pisar mal la devuelve a la última losa buena. Teclado, toque en el suelo o botones ◀▲▼▶ | panel `losasz` |
| **Taller de sellos** | templo | ventana, 3 pergaminos con un hueco y 4 opciones: patrón de dibujos (burbujas del Nivel 8), serie que suma siempre lo mismo y una regla más difícil (×, diferencias crecientes, cuadrados, sube-y-baja) | panel `secuencias` |
| **Pozo de los frascos** | cueva | ventana, 3 etapas: dos frascos sin marcas, llenar/vaciar/verter hasta medir los litros exactos. Cada etapa pide más pasos (comprobado con búsqueda en anchura) | panel `trasvase` |
| **Candado del sensei** | templo | ventana, 3 candados (3, 3 y 4 cifras): pistas verdaderas del sensei, solo un código las cumple todas. Si falla, dice qué pista no se cumple | panel `candado` |
| **Sendero de múltiplos** | templo | ventana en 3 etapas: un patio de losas con números y una regla («múltiplos de 4»). Hay que llegar al cristal pisando SOLO los múltiplos; una losa equivocada se rompe, explica la división (33 ÷ 4 = 8 y sobra 1) y manda al inicio. Cada etapa usa otra tabla y siempre hay camino garantizado (con callejones sin salida) | panel `sendero` |
| **Jardín de lotos** | cueva | ventana en 3 etapas (3×3, 4×4 y 5×4): tocar un loto cambia a él y a sus 4 vecinos; hay que hacer florecer todos. Se desordena desde el tablero resuelto, así que siempre tiene solución; la pista da los toques mínimos (álgebra sobre {0,1}). Los lotos florecidos alumbran la cueva | panel `lotos` |

## Archivos
- `engine/nivel1/retos-logica.js`: lógica pura (tableros, planes sorteados, solucionadores y pistas). Sin DOM. La usan el generador y las pruebas.
- `engine/nivel1/retos-ingenio.js`: simulación y dibujo en el mundo (`window.N1ret`), enganchado desde `elementos.js`.
- `engine/nivel1/retos-paneles.js`: las ventanas (`window.N1retPan`). Mientras están abiertas el juego queda en pausa (`s.eligiendo`) y `motor.js` les pasa las teclas.
- `engine/nivel1/gen-nivel.js`: módulos `puenteBambu`, `estanque`, `espejosRayo`, `balanzaDojo`, `linternas`, `sigilo`, `losasZ`, `secuencias`, `trasvase`, `candado`, `senderoLosas`, `lotosLuz` y su validación.
- `assets/nivel1/retos/`: 40 sprites (5 hojas de 8) recortados con fondo transparente.
- `tests/retos.test.js`: comprueba que **todo tiene solución** (tableros, puente, balanza, pistas) y simula el mundo y las ventanas.

## Agregar un tablero nuevo
1. Estanque: añade el tablero a `SOKOBAN_TIERS` (etapa fácil, media o difícil). `# pilar · $ roca · . estanque · @ ninja`. Debe pedir más pasos que cualquier tablero de la etapa anterior.
2. Espejos: añade el tablero a `ESPEJOS_TIERS` (emisor, cristales, bloques y espejos con su giro inicial `o`: 0 es «/» y 1 es «\»). No puede empezar resuelto.
3. Corre `node tests/retos.test.js`: verifica solución, dificultad creciente y pistas. Cada nivel sortea una variante por etapa.

## Pistas 💡
Cada ventana tiene un botón de pista que calcula la solución desde el estado ACTUAL: el estanque marca el siguiente movimiento y avisa si ya no hay salida; los espejos marcan cuál girar; la balanza y el puente marcan la pesa o caña que sirve y avisan cuando hay que quitar.

## Arte reutilizado de otros niveles (v3)
- **Sakura en 8 direcciones**: los 20 cuadros de `assets/characters/sakura_persp/` (los del Nivel 6: lado ×8, espalda ×2, frente ×2 y las 4 diagonales 3/4). `retos-ingenio.js` carga el manifest solo si hace falta y deja cada cuadro como `sk_<nombre>` con sus anclas (pies). Sectores de 45° como en el Nivel 6: 0 espalda · 1 3/4 espalda der. · 2 lado der. · 3 3/4 frente der. · 4 frente · 5 3/4 frente izq. · 6 lado izq. · 7 3/4 espalda izq.
- **Burbujas elementales del Nivel 8** (`assets/nivel8/burbujas/elementales/`) como símbolos de las secuencias.
- Del propio Nivel 1: `pedestal`, `caja_piedra`, `frasco_luz`, `llave_dorada`, `maestro_sensei`, `cartel_flecha`, `losa`.

## Cómo se agrega una regla nueva
- Losas: añade el tipo en `losasValor`, `losasTexto` y los señuelos de `planLosasEtapa` (`retos-logica.js`). `losasValida` comprueba camino pegado y valores sin repetir.
- Secuencias: añade el tipo en `secValores`, `secExplica` y el sorteo del pergamino 3 en `planSecuencias`.
- Frascos: añade `[capacidadA, capacidadB, meta]` a `TRASVASE_TIERS`; debe pedir más pasos que cualquier tablero de la etapa anterior (la prueba lo verifica).
- Sendero: ajusta `SENDERO_TIERS` (tamaño de la sala y largo mínimo del camino más corto). `planSenderoEtapa` garantiza camino de múltiplos y que no todo sea múltiplo; `senderoCamino` (BFS) da la pista.
- Lotos: ajusta `LOTOS_TIERS` (tamaño y toques con que se desordena). `lotosSolucion` calcula los toques mínimos; la prueba comprueba 300 semillas × 3 tableros.
- Candado: añade un tipo de pista en `candadoCumple` y `candadoTexto`; el generador añade pistas hasta que el código sea único.

## Estrellas, rangos y festejo (tanda 1 de arte reutilizado)
- **Estrellas por reto** (`estrellasReto`, retos-logica.js): errores + pistas + veces que te vieron cuentan igual. 3★ = ninguno · 2★ = hasta 2 por etapa · 1★ = más ayuda. Resolver siempre da al menos 1★. Se guardan en `r.estrellas` y en `N1ret.resumen()` (por reto, total y rango), que ya se guarda en el perfil.
- **Rango del nivel** (`rangoEstrellas`): estrellas ganadas sobre el máximo (3 por reto). I desde 30 %, II desde 55 %, III desde 80 %. El contador del HUD muestra «Retos n/12 ⭐ total» y la insignia (`assets/ui/habilidades/insignia_i|ii|iii`). Al completar todos aparece la insignia grande con el aura de maestría.
- **Festejo al abrir cada reja** (`festejar` y `dibujarFestejos`, retos-ingenio.js): columna de luz y estallido del Nivel 7 (`efectos_desaparicion`), anillo de gemas (onda en el suelo) y pétalos del Nivel 7, fuegos artificiales con 3★, **gemas del Nivel 7** (`gemas2`, 8 tipos) que saltan y caen, y las estrellas ganadas (3★ usa `tres_estrellas`). Es solo adorno: no cambia la jugabilidad.

## Fondo y decorado con arte de otros niveles
- **Panoramas ilustrados** (`profundidad.js`, capa muy lejana con paralaje lento y bordes que se funden): valle de bambú del Nivel 3 en el bosque, pagodas con cerezos y luna del Nivel 3 al entrar al Templo, y la mina de cristales del Nivel 2 en la cueva (enlazada en espejo para que no se vea la costura). Se cargan en segundo plano y solo con calidad alta.
- **Decorado nuevo** (`motor.js` DECO/BRILLO/FLOTA y `gen-nivel.js` RELLENO/NUEVOS): torii roto, farolillo flotante, pergamino de runas, roca flotante y hongo luminoso (Nivel 4); faroles de piedra, brasero y farol colgante (luces comunes); pilar de la noche (Nivel 8). Reemplazan solo a decorado de relleno (valla, pino, kitsune, estandarte, altar, columna), nunca a lo que esconde premios. Los luminosos tienen resplandor propio y los flotantes se mecen.
