# Mundo 8 · Burbujas Ninja (Bubble Shooter)

Archivos: `nivel8.html` (pantalla), `engine/nivel8/logica.js` (reglas, sin DOM), `engine/nivel8/niveles.js` (8 subniveles, solo datos), `tests/nivel8.test.js`.
Tarjeta del selector: entrada `burbujas` en `engine/ui/mundos-registro.js` y demo animada `crearBurbujas` en `engine/ui/preview-mundos.js`.

## Dinámica (como Bubble Shooter)
Tocar y arrastrar para apuntar (guía punteada con rebotes), soltar para lanzar. 3+ del mismo color revientan; lo que queda sin sostén **cae y vale doble**.
Si fallas `cada` tiros seguidos, **el techo baja** una fila (los shuriken sobre el tablero cuentan los fallos). Si una burbuja toca la línea roja, pierdes.
La burbuja de al lado ("cambiar") se toca para intercambiarla con la actual.

## Mejoras propias
- Los 6 colores son 6 elementos con su propia esfera (agua, cerezo, bambú, farolillo, fuego, shuriken), más la bomba (grupos de 6+ regalan una) y la arcoíris (premio del Pergamino y del capullo).
- Sakura (agua, cerezo, bambú) y Antarez (farolillo, fuego, shuriken) se cargan al reventar su color: Sakura lanza una lluvia de kunai sobre **una fila**, Antarez un tajo de fuego de **radio 2**.
- Pergamino del Sensei: pregunta de multiplicar cada 12 burbujas; acierto = +3 tiros y burbuja arcoíris; fallo sin castigo y se repasa al final.
- Metas con operación ("3 × 4 burbujas cian"): tocar la meta pregunta cuántas son.
- Obstáculos: sellos de piedra (1 o 2 golpes, se rompen con combos al lado; cristales en la Mina) y pergaminos (hay que soltarlos del techo).
- Pista (💡 o a los 9 s quieto) usa `mejorTiro`, la misma función que usa el jugador automático de las pruebas.

## Cómo agregar un subnivel
Copiar un objeto de `LISTA` en `niveles.js` (mapa, tipos, movs, cada, metas, estrellas, tablas). Filas pares = 9 casillas, impares = 8. No poner pergaminos en la fila 0 (es el techo y nunca caerían).
`tests/nivel8.test.js` comprueba que todos los subniveles se puedan ganar con el jugador automático.

## Imágenes usadas (todas del repo)
`nivel7/gemas`, `nivel7/especiales` (bomba, arcoíris, fragmentos, flor), `nivel7/poderes`, `nivel7/efectos_desaparicion`, `nivel7/feedback`, `nivel7/obstaculos` (rocas, cristales, pergamino, torii, onda), `nivel7/objetos` (shuriken del lanzador, kunai, reloj, cofre, campanas), héroes `characters/*` y retratos `nivel4/heroe/*`, fondos de las zonas del Mundo 7.

## Piezas especiales (Hoja 1 · `assets/nivel8/burbujas/`)
| Mapa | Pieza | Qué hace |
|---|---|---|
| `c` | Capullo | Florece al 4.º tiro (a los 3 avisa) y siembra hasta 2 burbujas. Si lo rompes antes con un combo a su lado, la próxima burbuja es arcoíris. |
| `O` o `A`-`F` | Burbuja sombra | Su color está oculto y no se junta con nadie hasta que revienta una vecina o la ilumina una linterna. `A`-`F` fija el color 0-5. |
| `l` | Linterna | Al romperse ilumina las sombras a menos de 2,3 casillas. |
| `h` | Humo del Oni | Estorba; se disuelve al reventar una vecina. |
| `k` | Kunai extra | Al romperse (o caer) da +1 tiro. |
| `n` | Nudo de soga | Es un ancla: lo que cuelga de él no cae. Al romperlo cae todo, pergaminos incluidos. |
| `m` | Espejo de bronce | El tiro rebota en él (si lo mandaría hacia abajo, se pega). Nunca desaparece con combos; solo cae si queda sin sostén. |

«Romperse» = una pieza especial se rompe cuando revienta una burbuja pegada a ella, o por poder/bomba. Los pergaminos **no** se rompen: solo se recogen al caer.

## Móvil
- **Tirachinas:** si empiezas a arrastrar en la parte baja, tiras hacia atrás y la burbuja sale hacia el lado contrario (el dedo no tapa el tablero). Si arrastras sobre el tablero, apunta directo al dedo como antes.
- Botón «cambiar» grande (aro dorado) a la derecha del lanzador.
- Tutorial de 3 pasos solo en 8-1 (con «Omitir»; se recuerda en `localStorage` con la clave `ninja_n8_tuto`).
- Cada subnivel muestra al inicio una leyenda con las piezas nuevas que trae.

## Arte
`assets/nivel8/LEEME.md` y `assets/CATALOGO.md` (secciones «Nivel 8 · burbujas especiales» e «Ítems comunes»). `assets/items-comunes/` tiene 8 íconos sueltos reutilizables en cualquier nivel.
Faltan las hojas 2-5 (obstáculos/jefe, efectos, escenario por zona, interfaz): cuando lleguen se recortan igual que la Hoja 1.

## Escenario y efectos por zona
Cada zona dibuja su techo (6 módulos a lo ancho, con el contador de fallos de shuriken encima) y sus paredes (apiladas): bosque (cerezo y bambú), mina (viga con cristales y roca), cielo (nubes y piedra azul) y noche (farolillos y pilares rojos).
Efectos: revelado de sombra, aro de la linterna, cerradura rota (al romper un sello), chispa de rebote en las paredes, remolino al florecer un capullo, humo del Oni (humo y bomba) y golpe del techo cuando baja.
Biblioteca completa y reutilizable: `assets/nivel8/LEEME.md` y `assets/nivel8/galeria.html`.
