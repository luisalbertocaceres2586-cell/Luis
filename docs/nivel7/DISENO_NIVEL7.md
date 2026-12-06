# Mundo 7 · Festival de Gemas Ninja (tres en raya)

Archivos: `nivel7.html` (pantalla), `engine/nivel7/logica.js` (reglas, sin DOM), `engine/nivel7/niveles.js` (12 subniveles, solo datos), `tests/nivel7.test.js`.

## Dinámica (como Candy Crush)
Intercambiar gemas vecinas (tocar-tocar o arrastrar), combinar 3+, cascadas, 4 en fila = raya, 5 = arcoíris, L/T = bomba, combos entre especiales.
Obstáculos: losas (1 o 2 golpes), sellos de piedra (se rompen con combinaciones al lado), pergaminos (hay que bajarlos).

## Mejoras propias
- Sakura (gemas cian/magenta/verde) y Antarez (doradas/rojas/blancas) se cargan y disparan un poder dirigido: fila completa / tajo 3×3 que rompe sellos de un golpe.
- Pergamino del Sensei: pregunta de multiplicar cada 14 gemas; acierto = +3 movimientos y un especial; fallo sin castigo y se repasa después.
- Metas con operación ("6 × 5 gemas rojas"): tocar la meta pregunta cuántas son.
- Baraja automática sin jugadas, pista a los 7 s o con 💡, bonus por movimientos sobrantes, sin vidas.

## Cómo agregar un subnivel
Copiar un objeto de `LISTA` en `niveles.js` (mapa, tipos 4–6, movs, metas, estrellas, tablas). `tests/nivel7.test.js` comprueba que se pueda ganar.
Imágenes usadas: `assets/nivel4/objetos/gema_*`, `ui/poderes/{life,rainbowstorm,meteor}`, `nivel2/extras/{bola_fuego,onigiri}`, `nivel1/items_jefe/{pergamino,sello_piedra}`, retratos `nivel4/heroe/*`, fondos de zona.

## Sprites nuevos (assets/nivel7/)
Conectados en `nivel7.html` (objeto `FX`): gemas (6 colores con forma propia), efectos de desaparición según la línea (vertical/horizontal/radial) y la cascada, especiales (raya, bomba, arcoíris), poderes de Sakura (ráfaga, sello, kunai) y Antarez (tajo, explosión), orbes de carga en las barras, selección/pista/movimiento inválido, flor y capullo en el Bosque, farolillos en la Noche, portal de pergaminos, vórtice al barajar, fuegos y cofre/campanas al ganar, y un tutorial táctil breve en 7-1 (`?tuto=1` lo fuerza; se omite o se desactiva desde su propio cuadro).
Obstáculos (`assets/nivel7/obstaculos/`): losas = cuencas de piedra, sellos = rocas, camino bajo la fila final con pergaminos, mina en el mapa de la Zona 2.
Quedan guardados sin usar (sin mecánica que los pida): `objetos/` restantes (barril, roca, bambú, caja, hielo, escudos, cofres, mapas…), `gemas/gema_morada`, `gema_orbe_naranja` y `gemas/alternativa_v1/`.

## Vida en pantalla (gemas y héroes)
- Gemas: brillo diagonal que barre el tablero cada ~4,3 s (se desactiva con «reducir movimiento» del sistema), estiramiento al caer y rebote al aterrizar (más fuerte si caen de más alto), y estela luminosa al intercambiar.
- Héroes: saltan con combos de 2 y celebran con combos de 3 o más; saltan al llegar al 50 % y 75 % de carga y celebran con «¡Poder listo!» al 100 % (y dan saltitos cada pocos segundos mientras esperan que los toques); con ≤15 % de los movimientos (mínimo 3) se asustan, se agachan y tiemblan.

## Interfaz nueva (assets/nivel7/ui/)
Marco del tablero por zona (9 trozos, el tablero se reduce ~7 % para dejarle sitio), estrellas vacía/llena en la victoria, medalla (o escudo con corona en 7-12), cartel «¡Meta cumplida!» al completar cada meta, cinta detrás del texto de combo, check verde en las metas hechas, cronómetro/alerta en Movs, botón de pausa y adornos de zona en el mapa. Catálogo completo con descripciones en `assets/nivel7/ui/LEEME.md`.
