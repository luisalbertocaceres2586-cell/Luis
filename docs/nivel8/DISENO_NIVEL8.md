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

## Portales, sellos numerados y misiones (diseño)
**Aros de viento (`e`, `f`)**: siempre en parejas del mismo carácter (`f` pinta un resplandor dorado en vez de cian). El tiro que toca un aro sale por su pareja con la misma dirección (el recorrido muestra un salto). Los aros flotan: no se rompen, no sostienen nada y nunca caen. En 8-5 a 8-8 el aro lleva a una cavidad cerrada que no se alcanza de otra forma (junto al nudo de soga o a farolillos encerrados).

**Sellos numerados (`6`, `8`, `9`, `T`=10)**: se muestran como a × b (2×3, 2×4, 3×3, 2×5) y solo se rompen con un combo de EXACTAMENTE ese número de burbujas pegado a ellos. Si el combo es de otro tamaño avisan «Pide N y hiciste M». Al apuntar, un número sobre la mira dice de cuántas sería el combo (en verde si encaja con un sello vecino). Un poder (Sakura o Antarez) siempre los rompe, para que nunca se atasque el juego. Diseño: cada sello necesita un grupo vecino de n-1 burbujas del mismo color con una casilla libre al lado (lo comprueba `tests/nivel8.test.js`).

**Misiones secundarias**: cada subnivel tiene 2. 1 estrella por ganar + 1 por cada misión cumplida. Tipos: `techo` (que no baje), `tiros` (tiros sobrantes), `cascada` (caída de N), `combo` (grupo de N), `poder` (usar los dos) y `cofre`. Se ven como dos estrellas bajo el lanzador (tocarlas abre la lista) y se avisan al cumplirse.
**Cofre (`q`)**: queda en una isla; se recoge cuando cae con lo que lo sostiene (+1 tiro y puntos). Nunca en la fila 0.

## Arte de la Hoja 2 y la Hoja 5
Sello numerado (placa en blanco + número por código; liberado al romperse; agrietado cuando el combo no tiene el tamaño), aros dorado (`f`) y azul (`e`), mira de aterrizaje, botón cambiar con la burbuja siguiente como insignia, medalla en las misiones cumplidas, barrera de peligro que parpadea cuando las burbujas se acercan a la línea roja, tirachinas en el tutorial y cartel en la ficha de cada subnivel. Máscaras del Oni, marco de vida y brújula de viento esperan al jefe y al viento.

## Jefe: el Oni del Festival (8-9)
- **Mapa:** `J` = cuerpo de la máscara (inmóvil, ancla, no se rompe ni cae); `u`-`z` = gema débil de 1 golpe y `U`-`Z` de 2 golpes; la letra es el elemento (0 agua, 1 cerezo, 2 bambú, 3 farolillo, 4 fuego, 5 shuriken). Meta `{k:'jefe'}`; `jefeCada` = cada cuántos tiros exhala humo.
- **Reglas:** una gema se golpea con un combo de SU elemento pegado a ella (los poderes también cuentan por cada burbuja que revientan). Cada `jefeCada` tiros el Oni convierte hasta 3 burbujas en humo (se disuelve al reventar una vecina); una pastilla en la esquina del tablero cuenta los tiros. La máscara baja con el techo y, si toca la línea roja, pierdes. El color de las gemas vivas sigue saliendo como burbuja para no quedarte sin él.
- **Arte:** máscara intacta/herida (cambia con la mitad del daño), gemas = burbujas elementales con aro dorado y «2» si aguantan 2 golpes, efectos de humo del Oni, cerradura rota y golpe. Barra: ícono `marco_vida_oni` + barra de progreso de la meta.
- **Pendiente (opcional):** poder combinado de Sakura y Antarez, fase 2 con cambio de elemento y viento telegrafiado.
