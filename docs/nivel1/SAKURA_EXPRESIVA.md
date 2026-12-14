# Sakura expresiva del Nivel 1 (antorcha, empuje y emociones)

Arte: `assets/characters/sakura_nivel1/` (ver su `LEEME.md`: 13 hojas × 10 cuadros). Código: `engine/nivel1/expresion-sakura.js` (`N1exp`).
Enganches en `motor.js` (todos con `try/catch`; si fallan, se dibuja la Sakura de siempre): `iniciar` (al empezar), `paso` (cada cuadro), `elegir` + `dibujarCuadroExp` (en `dibujarSakuraEve`), `emoteExp` (icono sobre la cabeza) y una luz extra en `luces()` donde está la llama.

| Situación | Qué se ve |
|---|---|
| Oscuridad (`osc > .2`) | Antorcha en la mano: idle / caminar / trote / correr / saltar / atacar con fuego. Llama con 10 formas + resplandor parpadeante + luz propia. |
| Cruza a la oscuridad quieta | Recoge y enciende la antorcha. Al salir, la guarda a la espalda. |
| Empuja carreta | Apoya manos → empuja (ciclo) → se atasca con esfuerzo → afloja y suelta. |
| Acierta | Alegría ✨ (con antorcha: la alza al cielo). |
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
| Sin tocar nada | 5 s mira arriba → 9 s piensa … → 13 s se agacha → 18 s se arrodilla; a los 20 s aparece 💤. |

Apagar: `?expresion=0`. Probar: `node tests/nivel1-sakura-expresiones.test.js`. Re-recortar: `python3 tools/procesar_sakura_nivel1.py` (usa `assets/_originales/sakura_nivel1/`; después `npm run webp`-style para los .webp de `frames_juego`).
Límite conocido: no hay Sakura sentada de perfil; se usa agachada/arrodillada.
