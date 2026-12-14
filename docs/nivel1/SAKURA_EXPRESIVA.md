# Sakura expresiva del Nivel 1 (antorcha, empuje y emociones)

Arte: `assets/characters/sakura_nivel1/` (ver su `LEEME.md`: 13 hojas × 10 cuadros). Código: `engine/nivel1/expresion-sakura.js` (`N1exp`).
Enganches en `motor.js` (todos con `try/catch`; si fallan, se dibuja la Sakura de siempre): `iniciar` (al empezar), `paso` (cada cuadro), `elegir` + `dibujarCuadroExp` (en `dibujarSakuraEve`), `emoteExp` (icono sobre la cabeza) y una luz extra en `luces()` donde está la llama.

| Situación | Qué se ve |
|---|---|
| Oscuridad (`osc > .2`) | Antorcha en la mano: idle / caminar / trote / correr / saltar / atacar con fuego. Llama con 10 formas + resplandor parpadeante + luz propia. |
| Cruza a la oscuridad quieta | Recoge y enciende la antorcha. Al salir, la guarda a la espalda. |
| Empuja carreta | Apoya manos → empuja (ciclo) → se atasca con esfuerzo → afloja y suelta. |
| Acierta | Alegría ✨; cada tercer acierto ríe mirando a la cámara (con antorcha: la alza al cielo). |
| Falla | Molesta 💢; 2.º fallo seguido: brava; 3.º: desanimada 💧. Se reinicia al acertar. |
| Abismo / pinchos delante | Susto ❗. |
| Enemigo delante | Sorpresa ❗ y guardia. |
| Maestro (sensei) cerca | Saluda ♪ (una vez). |
| Reto o estación delante, quieta | Piensa ❓ (con antorcha: ilumina el reto). |
| Estanque delante | Se agacha a observar el agua 💧. |
| Punto de control / pergamino | Saluda ♥ / ríe ✨. |
| Daño / derrota | Secuencia de golpe, caída y aturdida; después se levanta. |
| Caída fuerte | Aterriza en cuclillas. |
| 1 vida | Cansada: agachada/arrodillada. |
| Sin tocar nada | 5 s mira arriba → 9 s piensa → 12 s se encoge de hombros (de frente) → 14,5 s se sienta → 23 s apoya la mejilla en la mano → 27 s bosteza → 31 s cabecea → 37 s se acuesta a dormir 💤. No se sienta ni duerme con peligro cerca. |
| Vuelve el jugador (dormida) | Se levanta, se vuelve hacia la cámara, brava señalando y con los brazos cruzados 💢. El juego la deja quieta 1,6 s (`N1exp.congelada`). Si solo estaba sentada, se levanta rápido sin bloquear. |
| Fallos seguidos | 1.º molesta de perfil · 2.º brava señalando a la cámara · 3.º regaña con el dedo y cruza los brazos · 4.º+ triste y preocupada. |
| Con antorcha: dash, deslizar, kunai, pared, poste, planeo, salto largo y caída | Tienen su propia pose con la antorcha encendida (hojas `antorcha_dash_*`, `antorcha_aire_*`). |

Apagar: `?expresion=0`. Probar: `node tests/nivel1-sakura-expresiones.test.js`. Re-recortar: `python3 tools/procesar_sakura_nivel1.py` (usa `assets/_originales/sakura_nivel1/`; después `npm run webp`-style para los .webp de `frames_juego`).
Los cuadros de frente (`camara`) solo se muestran con Sakura parada; si corre, se queda el dibujo normal y el icono.
