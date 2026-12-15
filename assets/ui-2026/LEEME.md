# 🎨 assets/ui-2026 — arte nuevo de interfaz (intro · selector de ninja · menú)

Generado con ChatGPT a partir de `docs/arte-ui/PROMPTS_HOJAS.md` y procesado con `tools/procesar_arte_ui_2026.py`
(`python3 tools/procesar_arte_ui_2026.py <carpeta con r01_botones.png … r11_fx_e.png>` lo regenera todo).
Todo tiene **transparencia real** (WebP con alfa). Las hojas completas, tal como llegaron, están en `assets/_originales/ui-2026/` (WebP sin pérdida).

## Cómo se usa en el juego
- **Menú**: `engine/ui/menu-arte-2026.css` (botones, dock, placas, tarjeta del jugador, flechas) + `jugar-2026.js` (botón JUGAR) + `iconos-2026.js` (iconos del dock).
- **Efectos del selector de ninja**: `engine/ui/secuencias-2026.js/css` + `ninjas-fx-2026.js` + `seleccion-fx-2026.css`. Cada efecto es una *secuencia de fotogramas*
  (`fx/<efecto>/f0.webp … fN.webp`) que se encadena con fundido continuo en CSS; los datos salen de `datos/secuencias.js`.
- **Intro**: `engine/ui/intro-arte-2026.css/js` (barra de carga, botones, faroles, esquinas).

## Efectos animados (`fx/`)
| Secuencia | Fotogramas | Qué es | Dónde se usa |
|---|---|---|---|
| `plataforma_sakura` | 3 | Círculo ritual rosa-dorado bajo los pies | Selector: Sakura |
| `plataforma_antarez` | 3 | Círculo ritual violeta-carmesí con humo | Selector: Antarez |
| `aura_viento_sakura` | 5 | Espiral de viento rosa con pétalos | Selector: Sakura |
| `aura_sombra_antarez` | 5 | Columna de humo oscuro con llamas carmesí | Selector: Antarez |
| `anillo_confirmacion` | 4 | Anillo dorado de onda expansiva | Al elegir un ninja |
| `explosion_petalos` | 4 | Estallido de pétalos y chispas | Al elegir a Sakura; entrada del menú |
| `corte_katana` | 5 | Estela curva de corte blanco-violeta-carmesí | Al elegir a Antarez |
| `destello_estrellas` | 4 | Grupo de estrellas de 4 puntas | Alrededor de Sakura; destello del logo |
| `humo_sombra` | 4 | Nube de humo violeta | A los pies de Antarez; entrada del menú |
| `haz_de_luz` | 3 | Cono de luz suave desde arriba | Detrás del ninja elegido |
`fx/extras/` guarda piezas sueltas que no entraron en una secuencia (vórtices, viento rosa-violeta, anillo doble, cristales de sombra, haz con anillos…): **sin usar, reservadas**.

## Sprites sueltos
Estado: *USADO* = ya está en el juego · *Reservado* = guardado para usarlo (con la idea) · *Sin usar* = duplicado o por decidir.

| Archivo | Qué es | Estado |
|---|---|---|
| `menu/bandeja_dock.webp` | Bandeja con textura de olas (seigaiha) y diamante central, para la fila de iconos. | Original; el menú usa bandeja_dock_9 + diamante |
| `menu/bandeja_dock_9.webp` | Bandeja sin el diamante, con la textura repetida en espejo para poder estirarla. | USADO: dock del menú |
| `menu/bandeja_dock_diamante.webp` | Diamante dorado con gema, recortado de la bandeja. | USADO: adorno superior del dock |
| `menu/boton_cerrar.webp` | Botón redondo rojo con X blanca, marco dorado y flor. | Reservado: cerrar ventanas y paneles |
| `menu/boton_jugar_brillo.webp` | Botón JUGAR «encendido»: más luminoso, con chispas y pétalos. | USADO: base de jugar_brillo_9 (al pasar el mouse / tocar) |
| `menu/boton_jugar_reposo.webp` | Botón JUGAR dorado con flores de cerezo y nubes violetas (estado normal). | USADO: base de jugar_reposo_9 |
| `menu/boton_secundario.webp` | Botón violeta con marco dorado, flores y nubes (para acciones secundarias). | Reservado: botones de ajustes, ayuda, modales |
| `menu/cinta_nuevo.webp` | Cinta roja con la palabra NEW y flores de cerezo. | Reservado: etiqueta de «nuevo» en mundos y novedades |
| `menu/estandarte_sakura.webp` | Estandarte morado con flor de cerezo y borlas doradas. | Reservado: decoración de logros o capítulos |
| `menu/jugar_brillo_9.webp` | Igual que la anterior pero «encendida»; alineada con jugar_reposo_9 para cambiar sin saltos. | USADO en el menú |
| `menu/jugar_reposo_9.webp` | Versión del botón JUGAR lista para estirar en CSS (lienzo 377×236, margen para chispas). | USADO en el menú (jugar-2026.js/css) |
| `menu/placa_jugador.webp` | Placa horizontal azul oscuro con hueco circular a la izquierda: tarjeta del jugador. | USADO: tarjeta de cuenta (esquina del menú) |
| `menu/placa_nombre_antarez.webp` | Placa violeta oscura con flores y nubes, para el nombre de Antarez. | USADO: nombre de Antarez en el selector |
| `menu/placa_nombre_sakura.webp` | Placa violeta con flores grandes y nubes, para el nombre de Sakura Eve. | USADO: nombre de Sakura en el selector |
| `iconos/icono_ajustes_engranaje.webp` | Engranaje dorado. | Reservado: ajustes |
| `iconos/icono_bloqueado_candado.webp` | Candado dorado cerrado. | Reservado: mundos y niveles bloqueados |
| `iconos/icono_cuenta_usuario.webp` | Busto de usuario dorado. | USADO: dock → Cuenta |
| `iconos/icono_gema.webp` | Gema violeta con destellos. | USADO: dock → Créditos |
| `iconos/icono_historia_libro.webp` | Libro abierto con flor de cerezo. | USADO: dock → Historia |
| `iconos/icono_logros_medalla.webp` | Medalla con estrella y cinta roja/blanca. | USADO: dock → Logros |
| `iconos/icono_progreso_barras.webp` | Barras ascendentes doradas. | USADO: dock → Reporte / Progreso |
| `iconos/icono_ranking_trofeo.webp` | Trofeo dorado con laureles, en medallón con flores. | USADO: dock → Ranking |
| `iconos/icono_regalo.webp` | Caja de regalo roja con lazo dorado. | Reservado: recompensa diaria |
| `iconos/icono_sonido.webp` | Altavoz dorado con ondas. | USADO: dock → Sonido (se apaga y se tacha al silenciar) |
| `selector/flecha_derecha.webp` | Flecha dorada hacia la derecha con flor. | USADO: cambiar al siguiente ninja |
| `selector/flecha_izquierda.webp` | Flecha dorada hacia la izquierda con flor. | USADO: cambiar al ninja anterior |
| `selector/insignia_bambu_verde.webp` | Insignia con bambú y energía verde. | Reservado: habilidad / elemento «bosque» |
| `selector/insignia_katana_violeta.webp` | Insignia con katana y energía violeta. | Reservado: habilidad / elemento «sombra» |
| `selector/insignia_mascara_zorro.webp` | Insignia con máscara de zorro (kitsune) y llama violeta. | Reservado: habilidad / elemento «espíritu» |
| `selector/insignia_ola_azul.webp` | Insignia con ola azul. | Reservado: habilidad / elemento «agua» |
| `selector/insignia_sakura.webp` | Insignia con flor de cerezo grande. | Reservado: habilidad / elemento «sakura» |
| `selector/tarjeta_kunoichi_morada.webp` | Tarjeta con una kunoichi de pelo morado y máscara. NO es Sakura Eve ni Antarez: es un personaje nuevo sin decidir. | Sin usar — decidir si se convierte en un ninja del juego |
| `selector/tarjeta_misterio.webp` | Tarjeta vertical con silueta oscura y signo «?». | Reservado: ninja secreto |
| `selector/tarjeta_silueta_bloqueada.webp` | Tarjeta vertical con silueta morada de un ninja (personaje bloqueado). | Reservado: ninja futuro «próximamente» |
| `intro/barra_carga_marco.webp` | Marco dorado de la barra de carga con flor a la izquierda y gema a la derecha. | USADO: pantalla de carga |
| `intro/barra_carga_relleno.webp` | Relleno brillante rosa→violeta de la barra. | USADO: pantalla de carga |
| `intro/boton_saltar.webp` | Botón violeta con dos flechas doradas (>>). | USADO: saltar la intro |
| `intro/boton_tocar_comenzar.webp` | Placa violeta con flores y nubes para «TOCA PARA COMENZAR». | USADO: pantalla de carga |
| `intro/cresta_titulo.webp` | Emblema con flor de cerezo y dos kunai cruzados. | Reservado: detrás del logo o en créditos |
| `intro/esquina_cine.webp` | Esquina dorada con flor y nube, para enmarcar escenas. | USADO: historia de la intro (4 esquinas) |
| `intro/farol_flotante.webp` | Farol de papel rojo brillante con borla. | USADO: faroles que suben durante la carga |
| `intro/pergamino_subtitulo.webp` | Pergamino desenrollado con borlas. | Reservado: subtítulos y recuadros de texto |
| `intro/sello_listo.webp` | Sello rojo redondo con aro dorado y pétalos, centro en blanco. | Reservado: sello de «listo» / completado |
| `intro/shuriken_carga.webp` | Shuriken de acero con energía violeta girando. | Reservado: indicador de «cargando» en otras pantallas |
| `extras/ref_barra_azul_gema.webp` | Re-dibujo de barra azul con gema que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_barra_progreso_morada.webp` | Re-dibujo de barra de progreso morada que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_divisor.webp` | Re-dibujo de divisor ornamental que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_emblema_humo_rojo.webp` | Re-dibujo de emblema de humo rojo (Antarez) que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_emblema_sakura.webp` | Re-dibujo de emblema de flor de cerezo que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_icono_engranaje.webp` | Re-dibujo de icono de engranaje que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_icono_medalla.webp` | Re-dibujo de icono de medalla que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_icono_pergamino.webp` | Re-dibujo de icono de pergamino que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_icono_rayo.webp` | Re-dibujo de icono de rayo azul que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_icono_trofeo.webp` | Re-dibujo de icono de trofeo que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_marco_vertical_farol.webp` | Re-dibujo de marco vertical con farol que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_ornamento_superior.webp` | Re-dibujo de ornamento superior que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_panel_azul_cristal.webp` | Re-dibujo de panel azul de cristal que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_placa_azul_borlas.webp` | Re-dibujo de placa azul con borlas que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_placa_dorada_fina.webp` | Re-dibujo de placa dorada fina que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |
| `extras/ref_placa_violeta_fina.webp` | Re-dibujo de placa violeta fina que ChatGPT devolvió como hoja de referencia (copia estilizada del arte que ya existe en assets/intro-2026). | Sin usar — duplicado del arte original |

## Notas
- `selector/tarjeta_kunoichi_morada` **no es un personaje del juego** (ni Sakura Eve ni Antarez). Se guardó por si decides crear un tercer ninja.
- Las hojas 1, 2 y 5 salieron con una distribución distinta a la pedida; se recortaron por agrupación y se nombraron según lo que dibujó ChatGPT (por eso hay iconos extra como candado, regalo, engranaje).
- `boton_saltar`, `boton_tocar_comenzar`, `placa_*` y `jugar_*_9` se estiran con `border-image` (recorte en 9 partes): los números de recorte están en los CSS que las usan.
