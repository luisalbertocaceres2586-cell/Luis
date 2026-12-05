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
