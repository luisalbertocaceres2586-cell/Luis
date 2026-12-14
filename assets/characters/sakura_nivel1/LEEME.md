# Sakura del Nivel 1: antorcha, empuje y expresiones

13 hojas × 10 cuadros (130 poses) de **Sakura Eve de perfil, mirando a la derecha**, generadas con ChatGPT (dic. 2026). Todas con transparencia real.
Código que las usa: `engine/nivel1/expresion-sakura.js` (`N1exp`) y 6 enganches en `engine/nivel1/motor.js`. Apagar: `?expresion=0`.

## Carpetas
- `frames/<hoja>/<hoja>_NN.png` → cuadro completo (galería, menús).
- `frames_juego/…` → mitad de tamaño, el que carga el juego (misma geometría: `w,h,ax,ay` del manifiesto son los del cuadro completo).
- `manifest.json` / `manifest.js` (`window.SAKURA_NIVEL1`) → por hoja: `fps`, `loop`, descripción y, por cuadro, `nombre`, `ax,ay` (pies) y `llama` (dx,dy,r de la llama respecto de los pies).
- Hojas originales sin recortar: `assets/_originales/sakura_nivel1/`.
- Recorte y escala: `tools/procesar_sakura_nivel1.py` (iguala el tamaño al de la Sakura normal).

## Hojas
| Hoja | Grupo | Qué es | Cuadros (en orden) |
|---|---|---|---|
| `antorcha_idle` | antorcha | Sakura quieta de perfil sosteniendo la antorcha encendida; respira, la cola y la bufanda se mecen y la llama cambia de forma en cada cuadro. | respira_1, respira_2, respira_3, respira_4, respira_5, respira_6, respira_7, respira_8, respira_9, respira_10 |
| `antorcha_caminar` | antorcha | Ciclo de caminata de 10 cuadros con la antorcha en la mano delantera; la llama se inclina hacia atrás y sube y baja con cada paso. | contacto_1, bajada_1, paso_1, alto_1, contacto_2, contacto_3, bajada_2, paso_2, alto_2, transicion |
| `antorcha_trote` | antorcha | Trote ligero entre caminar y correr, con rodillas altas y la antorcha estable; útil para velocidades medias. | trote_1, trote_2, trote_3, trote_4, trote_5, trote_6, trote_7, trote_8, trote_9, trote_10 |
| `antorcha_correr` | antorcha | Carrera con el torso inclinado y la antorcha firme al frente; la llama se estira hacia atrás con brasas. | impulso_1, vuelo_1, contacto_1, absorcion_1, impulso_2, vuelo_2, contacto_2, absorcion_2, recupera_1, recupera_2 |
| `antorcha_salto` | antorcha | Salto completo con la antorcha en la mano: preparación, impulso, ascenso, cima, caída y aterrizaje; la llama se aplasta al subir y se estira al caer. | prepara, impulso, despegue, asciende, asciende_alto, cima, cae, cae_rapido, aterriza, recupera |
| `antorcha_ataque` | antorcha | Sakura agita la antorcha como arma: prepara el golpe, barre el aire con un arco de fuego y recupera la postura. | guardia, prepara, carga, tajo_1, tajo_2, tajo_3, recupera_1, recupera_2, recupera_3, guardia_final |
| `antorcha_recoger` | antorcha | Sakura recoge una antorcha apagada del suelo, la levanta, la enciende y la sostiene en alto; después la suelta. Los cuadros con la antorcha apagada sirven para el momento de encenderla. | recoge_suelo, levanta, alza_apagada, al_frente_apagada, enciende_en_suelo, alza_encendida, apagada_costado, apagada_baja, camina_apagada, suelta_encendida |
| `antorcha_acciones` | antorcha | Acciones de iluminar: agachada acercando la llama al suelo, antorcha al cielo, al frente, junto a la cara, al suelo, guardada a la espalda y lanzada. | agachada_ilumina_suelo, levanta, alza_al_cielo, ilumina_al_frente, agachada_prende, mira_arriba_alza, examina_cerca, ilumina_suelo, guarda_espalda, suelta_lanza |
| `empujar_ciclo` | empuje | Ciclo de empuje con las palmas abiertas al frente, cuerpo inclinado y pasos pesados; se dibuja sin carreta, pegada a ella en el juego. | empuja_1, empuja_2, empuja_3, empuja_4, empuja_5, empuja_6, empuja_7, empuja_8, empuja_9, empuja_10 |
| `empujar_transicion` | empuje | Cuadros sueltos del empuje: acercarse, apoyar las manos, esfuerzo fuerte con los ojos cerrados, soltar y recuperar el aliento. | acerca, apoya_manos, empuja, esfuerzo_fuerte, esfuerzo_maximo, esfuerzo_agachada, empuje_firme, afloja, suelta_puno, recupera |
| `reaccion_dano` | expresion | Secuencia completa de daño sin sangre: sorpresa, golpe, salir despedida, caer, quedar aturdida en el suelo, levantarse y volver a la guardia. | sorpresa, recibe_golpe, despedida, en_el_aire, cae, aturdida_suelo, se_apoya, de_rodillas, se_endereza, guardia |
| `movimientos_extra` | expresion | Agachada, avance agachada, salto con golpe, patada voladora, patada alta, voltereta, aterrizaje en cuclillas, arrodillada y guardia con grito. | agachada_quieta, agachada_lista, salto_golpe, patada_voladora, patada_alta, voltereta, aterriza_cuclillas, arrodillada, guardia_avance, guardia_grito |
| `emociones` | expresion | Sakura expresiva de perfil: observa agachada, ríe, brinca, mira asombrada hacia arriba, trota atenta, se asusta, piensa, celebra, saluda y cierra los ojos con orgullo. | observa_agachada, rie_puno, brinca, mira_arriba, trota_atenta, susto, piensa, celebra, saluda, ojos_cerrados |

## Cuándo se usa cada grupo en el Nivel 1
- **antorcha** → al oscurecer (`osc > .2`: cueva, anochecer): idle, caminar, trote, correr, saltar y atacar con la antorcha; la llama brilla y alumbra. Al entrar sin moverse recoge y enciende la antorcha; al salir la guarda a la espalda. Con acertijos delante ilumina; quieta mucho rato examina el suelo y mira arriba.
- **empuje** → al empujar una carreta: apoya las manos, empuja, se atasca con esfuerzo y suelta.
- **expresion** → acierto (alegría), error (molesta; si falla seguido, brava y luego desanimada), susto ante abismo o pinchos, sorpresa y guardia ante enemigos, saludo a maestros, pensar ante un reto, observar el estanque, daño y derrota, aterrizaje fuerte, cansancio con 1 vida, victoria y aburrimiento (mira arriba → piensa → se agacha → se arrodilla con 💤 tras 20 s).

## Para usarlas en otro nivel
```js
await cargar assets/characters/sakura_nivel1/manifest.js   // window.SAKURA_NIVEL1
const f = SAKURA_NIVEL1.hojas.emociones.frames.find(f => f.nombre === 'celebra');  // f.file, f.w, f.h, f.ax, f.ay
```
Dibuja con el pivote en los pies (`ax, ay`) igual que el resto de Sakura.

Pendiente de arte: no hay Sakura **sentada** de perfil (se usa agachada/arrodillada); si se quiere, generar una hoja «sentada y bostezando».
