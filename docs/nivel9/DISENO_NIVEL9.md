# Mundo 9 · Lluvia de Shurikens (estilo Angry Birds)

Estiras la honda, lanzas una estrella ninja y **derribas la torre cuyo pergamino tiene la respuesta correcta** (a × b = ?).
4 zonas × 2 subniveles = 8 subniveles, 2–3 rondas cada uno, 17 rondas en total. Todo el arte sale del repo (sin imágenes nuevas todavía).

## Archivos
| Archivo | Qué hace |
|---|---|
| `nivel9.html` | Página: mapa de subniveles, HUD (vidas, puntos, pregunta, cola de tiros), tutorial, pausa, resultados, progreso (`perfil.nivel9`) |
| `engine/nivel9/fisica.js` | Física con **Matter** (la misma que trae Phaser). Sin dibujo: corre igual en Node y en el navegador |
| `engine/nivel9/niveles.js` | Datos: zonas, subniveles, rondas, castillos (lista de piezas que «caen» una sobre otra) y mapa de imágenes |
| `engine/nivel9/logica.js` | Preguntas, puntos, estrellas, vidas |
| `engine/nivel9/escena.js` | Escena Phaser: dibujo, honda, cámara, partículas, cuerdas, entrada táctil/ratón |
| `tools/n9-simular.js` | «Robot» que dispara miles de tiros simulados y dice cuántos ganan cada ronda con cada pergamino |
| `tests/nivel9.test.js` | Pruebas (las de simulación necesitan `npm i --no-save matter-js@0.19.0`) |

## Cómo se juega
- Toca la estrella en la honda, **jala hacia atrás** y suelta. La 💡 alarga la línea de puntería.
- **Toca la pantalla en el aire** para el poder del tiro: azul acelera · dorado se divide en 3 · acero cae en picada · kunai explota · orbe de Sakura hace una ráfaga · tajo de Antarez quema la madera.
- Materiales: madera, piedra (muy dura), hielo (resbala y se astilla), cristal (3 etapas de grieta), barril de dinamita, guardianes sombra (puntos extra), cuerdas que se cortan al cruzarlas, viento.
- Si cae un pergamino equivocado es un «tropiezo» (resta puntos/estrellas). Sin tiros = −1 corazón y se repite la ronda. 3 corazones.
- Puntos: piezas rotas + 5000 por acertar + 1500 por tiro sobrante − 800 por tropiezo. ★ terminar · ★★ `estrellas[0]` y ≤ 1 tropiezo · ★★★ `estrellas[1]` y 0 tropiezos.

## Reglas de diseño de los castillos
- Las torres de atrás son más altas que las de adelante (así todas se ven desde la honda).
- Los pergaminos 0/1/2 se reparten al azar en cada partida: **cada ronda debe poderse ganar con cualquiera como correcto** → `node tools/n9-simular.js` (usa `--rapido` para una pasada corta).
- Estabilidad: cada castillo se «asienta» 170 pasos antes de empezar y queda dormido (la prueba exige que no se mueva ni caiga nada).

## Pendiente (siguiente paso visual)
Arte propio: bloques de madera/piedra con grano, honda, pergaminos rectos, ninjas guardianes animados, fondo por zona, efectos de impacto.
