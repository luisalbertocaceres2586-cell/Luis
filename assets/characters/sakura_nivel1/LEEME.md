# Sakura del Nivel 1: antorcha, empuje y expresiones

20 hojas × 10 cuadros (200 poses) de **Sakura Eve**, generadas con ChatGPT (dic. 2026), con transparencia real. Todas de perfil mirando a la derecha, salvo `camara` (de frente).
Código que las usa: `engine/nivel1/expresion-sakura.js` (`N1exp`) y los enganches de `engine/nivel1/motor.js`. Apagar: `?expresion=0`.

## Carpetas
- `frames/<hoja>/<hoja>_NN.png` → cuadro completo (galería, menús).
- `frames_juego/…` → mitad de tamaño, el que carga el juego (misma geometría: `w,h,ax,ay` del manifiesto son los del cuadro completo).
- `manifest.json` / `manifest.js` (`window.SAKURA_NIVEL1`) → por hoja: `fps`, `loop`, descripción y, por cuadro, `nombre`, `ax,ay` (pies) y `llama` (dx,dy,r de la llama respecto de los pies).
- Hojas originales sin recortar: `assets/_originales/sakura_nivel1/`.
- Recorte y escala: `python3 tools/procesar_sakura_nivel1.py` (iguala el tamaño al de la Sakura normal y regenera manifiesto y descripciones; luego convertir a WebP).

## Hojas
| Hoja | Grupo | Qué es | Cuadros (en orden) |
|---|---|---|---|
| `antorcha_idle` | antorcha | Sakura quieta de perfil sosteniendo la antorcha encendida; respira, la cola y la bufanda se mecen y la llama cambia de forma en cada cuadro. | respira_1, respira_2, respira_3, respira_4, respira_5, respira_6, respira_7, respira_8, respira_9, respira_10 |
| `antorcha_caminar` | antorcha | Ciclo de caminata de 10 cuadros con la antorcha en la mano delantera; la llama se inclina hacia atrás y sube y baja con cada paso. | contacto_1, bajada_1, paso_1, alto_1, contacto_2, contacto_3, bajada_2, paso_2, alto_2, transicion |
| `antorcha_correr` | antorcha | Carrera con el torso inclinado y la antorcha firme al frente; la llama se estira hacia atrás con brasas. | impulso_1, vuelo_1, contacto_1, absorcion_1, impulso_2, vuelo_2, contacto_2, absorcion_2, recupera_1, recupera_2 |
| `antorcha_salto` | antorcha | Salto completo con la antorcha en la mano: preparación, impulso, ascenso, cima, caída y aterrizaje; la llama se aplasta al subir y se estira al caer. | prepara, impulso, despegue, asciende, asciende_alto, cima, cae, cae_rapido, aterriza, recupera |
| `antorcha_trote` | antorcha | Trote ligero entre caminar y correr, con rodillas altas y la antorcha estable; útil para velocidades medias. | trote_1, trote_2, trote_3, trote_4, trote_5, trote_6, trote_7, trote_8, trote_9, trote_10 |
| `antorcha_ataque` | antorcha | Sakura agita la antorcha como arma: prepara el golpe, barre el aire con un arco de fuego y recupera la postura. | guardia, prepara, carga, tajo_1, tajo_2, tajo_3, recupera_1, recupera_2, recupera_3, guardia_final |
| `antorcha_recoger` | antorcha | Sakura recoge una antorcha apagada del suelo, la levanta, la enciende y la sostiene en alto; después la suelta. Los cuadros con la antorcha apagada sirven para el momento de encenderla. | recoge_suelo, levanta, alza_apagada, al_frente_apagada, enciende_en_suelo, alza_encendida, apagada_costado, apagada_baja, camina_apagada, suelta_encendida |
| `empujar_ciclo` | empuje | Ciclo de empuje con las palmas abiertas al frente, cuerpo inclinado y pasos pesados; se dibuja sin carreta, pegada a ella en el juego. | empuja_1, empuja_2, empuja_3, empuja_4, empuja_5, empuja_6, empuja_7, empuja_8, empuja_9, empuja_10 |
| `empujar_transicion` | empuje | Cuadros sueltos del empuje: acercarse, apoyar las manos, esfuerzo fuerte con los ojos cerrados, soltar y recuperar el aliento. | acerca, apoya_manos, empuja, esfuerzo_fuerte, esfuerzo_maximo, esfuerzo_agachada, empuje_firme, afloja, suelta_puno, recupera |
| `reaccion_dano` | expresion | Secuencia completa de daño sin sangre: sorpresa, golpe, salir despedida, caer, quedar aturdida en el suelo, levantarse y volver a la guardia. | sorpresa, recibe_golpe, despedida, en_el_aire, cae, aturdida_suelo, se_apoya, de_rodillas, se_endereza, guardia |
| `movimientos_extra` | expresion | Agachada, avance agachada, salto con golpe, patada voladora, patada alta, voltereta, aterrizaje en cuclillas, arrodillada y guardia con grito. | agachada_quieta, agachada_lista, salto_golpe, patada_voladora, patada_alta, voltereta, aterriza_cuclillas, arrodillada, guardia_avance, guardia_grito |
| `emociones` | expresion | Sakura expresiva de perfil: observa agachada, ríe, brinca, mira asombrada hacia arriba, trota atenta, se asusta, piensa, celebra, saluda y cierra los ojos con orgullo. | observa_agachada, rie_puno, brinca, mira_arriba, trota_atenta, susto, piensa, celebra, saluda, ojos_cerrados |
| `antorcha_acciones` | antorcha | Acciones de iluminar: agachada acercando la llama al suelo, antorcha al cielo, al frente, junto a la cara, al suelo, guardada a la espalda y lanzada. | agachada_ilumina_suelo, levanta, alza_al_cielo, ilumina_al_frente, agachada_prende, mira_arriba_alza, examina_cerca, ilumina_suelo, guarda_espalda, suelta_lanza |
| `antorcha_dash_a` | antorcha | Sakura con la antorcha encendida: agachada, impulso, dash con estela de fuego, frenado con polvo, deslizamiento por el suelo y lanzamiento de kunai. | agachada_quieta, agachada_avanza, impulso, salto_dash, dash_estela, frena_polvo, desliza_suelo, sale_agachada, lanza_kunai, recupera_kunai |
| `antorcha_dash_b` | antorcha | Segunda versión de la hoja anterior, con pequeñas variaciones de pose; sirve para alternar y que el movimiento no se vea repetido. | agachada_quieta, agachada_avanza, impulso, salto_dash, dash_estela, frena_polvo, desliza_suelo, sale_agachada, lanza_kunai, recupera_kunai |
| `antorcha_aire_a` | antorcha | Despegue sobre una pierna, ascenso con la rodilla arriba y la antorcha en alto, y planeo con los brazos abiertos. | despega, sube_1, sube_2, sube_3, sube_4, planea_1, planea_2, planea_3, planea_4, planea_5 |
| `antorcha_aire_pared` | antorcha | Alcanza algo arriba, sube con la antorcha en alto, se agarra de un poste o pared (cuadro 6) y planea con los brazos abiertos. | alcanza_arriba, sube_a, sube_b, sube_c, sube_d, agarra_poste, planea_a, planea_b, planea_c, planea_d |
| `antorcha_aire_b` | antorcha | Despegue, ascenso, brazos abiertos en el aire, descenso y aterrizaje en cuclillas con la antorcha en alto. | despega_pierna, rodilla_alta, sube, sube_alto, abre_brazos, baja_1, baja_2, baja_3, aterriza_1, aterriza_2 |
| `sentada` | expresion | Sakura se sienta abrazando las rodillas, cruza las piernas, apoya la mejilla en la mano, bosteza, cabecea, se acuesta a dormir y se levanta. | sienta_abraza, sentada_neutral, aburrida_mano_mejilla, bosteza, durmiendo_acostada, abraza_rodillas, dormita_cabeza_baja, cabecea, apoya_manos_levantarse, se_levanta |
| `camara` | expresion | Sakura de frente, muy expresiva: brava señalando, detente, regaño con el dedo, pensativa, brazos cruzados enojada, risa, encogida de hombros, susto con las manos en las mejillas, triste y preocupada, y enojada otra vez. | brava_senala, detente, regana_dedo, mano_barbilla, brazos_cruzados, rie_ojos_cerrados, encoge_hombros, susto_manos_mejillas, triste_preocupada, brava_senala_2 |

Hay dos versiones (A/B) de algunas hojas de antorcha para alternar y que el movimiento no se repita.

## Para usarlas en otro nivel
```js
// cargar assets/characters/sakura_nivel1/manifest.js  → window.SAKURA_NIVEL1
const f = SAKURA_NIVEL1.hojas.camara.frames.find(f => f.nombre === 'brava_senala');  // f.file, f.w, f.h, f.ax, f.ay
```
Se dibuja con el pivote en los pies (`ax, ay`) igual que el resto de Sakura. Los cuadros de `camara` NO se voltean.
