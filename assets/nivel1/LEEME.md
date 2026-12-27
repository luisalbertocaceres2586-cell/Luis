# assets/nivel1

Arte nuevo del **rediseño del Nivel 1** ("La Senda del Aprendiz Ninja").

Las imágenes viven aquí, en archivos separados, y NO dentro de `index.html`. El juego las pide por acto (carga perezosa) para que el `index.html` no pese más y el juego no se ponga lento.

| Carpeta | Contenido | Hoja |
|---|---|---|
| `terreno/` | Terreno y plataformas | 1 |
| `decorado/` | Decorado, puertas y portales | 2 |
| `cueva/` | Cueva oscura y luz | 3 |
| `enemigos/` | Enemigos y perseguidores | 4 |
| `heroe_armadura/` | Héroe con Armadura Samurái Dorada | 5 |
| `items_jefe/` | Objetos, jefe final y dragón de papel | 6 |
| `_hojas_originales/` | Las hojas tal cual llegaron | — |

Diseño completo: `docs/nivel1/DISENO_NIVEL1.md` · Prompts: `docs/nivel1/PROMPTS_HOJAS.md`.

## Enemigos de élite (tiras de 10 cuadros en `enemigos_anim/*_10.png`)
Se dibujan con `tira(img, 10, cuadro, x, suelo, alto, voltear)` desde `engine/nivel1/elite.js` (el arte mira a la **izquierda**; se voltea al ir a la derecha). Los generan los módulos `eliteA`, `eliteB` y `eliteC` de `engine/nivel1/gen-nivel.js`.

| Enemigo (`kind`) | Tira | Comportamiento |
|---|---|---|
| Oni rojo (`oniRojo`) | `oni_cam_10` | Patrulla; 1 golpe; se puede pisar. |
| Zorro ninja veloz (`zorroVeloz`) | `veloz_cam_10` | Patrulla y embiste: aviso «!» → carga rápida → descanso. |
| Oni bruto (`bruto`) | `gigante_cam_10` | Patrulla; aguanta 2 golpes; no se pisa. |
| Golem de piedra (`golemP`) | `golem_cam_10` | Patrulla lenta; aguanta 4 golpes; no se pisa. |
| Ogro martillero (`ogroM`) | `ogro_cam_10` + `ogro_ataque_10` | Aviso → martillazo; la onda solo alcanza a quien está en el suelo (se esquiva saltando). |
| Oni del taiko (`taikoOni`) | `oni_taiko_ataque_10` | Centinela: lanza dos llamaradas rasantes seguidas. |
| Tanuki ninja (`tanukiNinja`) | `tanuki_ninja_ataque_10` | Centinela (templo): tajo violeta de corto alcance. |
| Kappa ninja (`kappaNinja`) | `kappa_ninja_ataque_10` | Centinela: ola de agua rápida por el suelo. |

Los ataques avisan antes (fase `aviso` con «!»). Pruebas: `tests/nivel1.test.js` (sección «Élite»).

