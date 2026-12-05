# Mundo 8 · Burbujas Ninja (Bubble Shooter)

Archivos: `nivel8.html` (pantalla), `engine/nivel8/logica.js` (reglas, sin DOM), `engine/nivel8/niveles.js` (8 subniveles, solo datos), `tests/nivel8.test.js`.
Tarjeta del selector: entrada `burbujas` en `engine/ui/mundos-registro.js` y demo animada `crearBurbujas` en `engine/ui/preview-mundos.js`.

## Dinámica (como Bubble Shooter)
Tocar y arrastrar para apuntar (guía punteada con rebotes), soltar para lanzar. 3+ del mismo color revientan; lo que queda sin sostén **cae y vale doble**.
Si fallas `cada` tiros seguidos, **el techo baja** una fila (los shuriken sobre el tablero cuentan los fallos). Si una burbuja toca la línea roja, pierdes.
La burbuja de al lado ("cambiar") se toca para intercambiarla con la actual.

## Mejoras propias
- Burbuja de cristal con la gema del Festival dentro (`assets/nivel7/gemas`), bomba (grupos de 6+ regalan una) y arcoíris (premio del Pergamino).
- Sakura (cian/magenta/verde) y Antarez (dorada/roja/blanca) se cargan al reventar su color: Sakura lanza una lluvia de kunai sobre **una fila**, Antarez un tajo de fuego de **radio 2**.
- Pergamino del Sensei: pregunta de multiplicar cada 12 burbujas; acierto = +3 tiros y burbuja arcoíris; fallo sin castigo y se repasa al final.
- Metas con operación ("3 × 4 burbujas cian"): tocar la meta pregunta cuántas son.
- Obstáculos: sellos de piedra (1 o 2 golpes, se rompen con combos al lado; cristales en la Mina) y pergaminos (hay que soltarlos del techo).
- Pista (💡 o a los 9 s quieto) usa `mejorTiro`, la misma función que usa el jugador automático de las pruebas.

## Cómo agregar un subnivel
Copiar un objeto de `LISTA` en `niveles.js` (mapa, tipos, movs, cada, metas, estrellas, tablas). Filas pares = 9 casillas, impares = 8. No poner pergaminos en la fila 0 (es el techo y nunca caerían).
`tests/nivel8.test.js` comprueba que todos los subniveles se puedan ganar con el jugador automático.

## Imágenes usadas (todas del repo)
`nivel7/gemas`, `nivel7/especiales` (bomba, arcoíris, fragmentos, flor), `nivel7/poderes`, `nivel7/efectos_desaparicion`, `nivel7/feedback`, `nivel7/obstaculos` (rocas, cristales, pergamino, torii, onda), `nivel7/objetos` (shuriken del lanzador, kunai, reloj, cofre, campanas), héroes `characters/*` y retratos `nivel4/heroe/*`, fondos de las zonas del Mundo 7.
