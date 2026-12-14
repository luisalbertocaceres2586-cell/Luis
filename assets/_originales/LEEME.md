# _originales

Archivos de arte tal cual se recibieron, sin recortar ni modificar. Sirven para volver a cortar o recolorear piezas.

| Archivo | Contenido |
|---|---|
| `hoja_general_hud.png` | Vista general de todo el HUD en una sola hoja |
| `hoja_marcos_medallon_hexagono_pausa.png` | Medallón, insignia hexagonal y botón de pausa |
| `hoja_retratos_sakura_kage.png` | 8 retratos (2 héroes × 4 estados) |
| `hoja_barra_vida_marco_relleno_brillo.png` | Marco de la barra, relleno gris y destello |
| `barra_ornamental_azul_dorada_con_cuadriculado.png` | Barra de fantasía (el cuadriculado está pintado, no es transparente) |
| `progreso_marco_1600x96.png` | Marco de la barra de progreso |
| `marco_electrico_rojo_con_cuadriculado.png` | Marco eléctrico rojo con cuadriculado pintado (no se pudo limpiar bien; guardado por si se pide de nuevo) |
| `vineta_peligro_1920x1080_transparente.png` | Viñeta de peligro (solo lado izquierdo) |
| `corazon_latido.gif` | Corazón latiendo, 6 cuadros |
| `iconos_6_piezas.gif` | 6 piezas distintas (ficha, moneda, calavera, banderas, ninja); cada cuadro es una pieza, no una animación |
| `moneda_girando.gif` | Moneda girando, 6 cuadros |
| `barra_progreso_shuriken.gif` | Barra de progreso alternativa con shuriken en los extremos |
| `efectos_heroe_5_hojas.gif` | 5 hojas de efectos (aura, curación, golpe, sudor, mareo); cada cuadro es una hoja |
| `esquinas_rojas_peligro.gif` | 4 esquinas rojas (+ 2 cuadros vacíos) |

## Hojas movidas aquí desde las carpetas de los niveles (orden, sin cambiar el juego)
Ninguna se carga en el juego; todas sirven para volver a recortar. Antes estaban repartidas:
- `nivel1_hojas/` ← `assets/nivel1/_hojas_originales/`
- `nivel4/` ← `assets/nivel4/_originales/`
- `nivel8_hojas/` ← `assets/nivel8/_hojas/`
- `nivel9_hojas/` ← `assets/nivel9/_hojas/`
- `antarez_fuentes/` ← `assets/characters/antarez_sprites_procesados/fuentes_originales/`
- `sakura_persp/` ← `assets/characters/sakura_persp/_originales/` (la lee `tools/procesar_sakura_direcciones.py`)
- `nivel2_hojas/` ← hojas de ChatGPT del nivel 2 (dic 2026): `hoja_fondo_lejano`, `hoja_decorado_a`, `hoja_decorado_b`, `hoja_piso`, `hoja_poderes` (8 sprites cada una, 2 columnas × 4 filas), `hoja_puertas_b_usada` (las puertas en perspectiva 3/4 de `assets/nivel2/puertas/`, 4×2) y `hoja_puertas_a_alternativa` (otra versión, más plana, sin usar). De ahí salen `assets/nivel2/fondo/`, `decorado/`, `piso/` y `poderes/`; si hay que recortar de nuevo, usar estas hojas.
- `nivel2_hojas/hoja_obstaculos_v2`, `hoja_piso_v2`, `hoja_items_v2` ← hojas del 13 dic 2026 (obstáculos 4×2, piso 2×4, ítems 4×2). De ahí salen los `_v2` de `assets/nivel2/obstaculos/` y `extras/`, el piso, los poderes nuevos y `assets/banco-sin-usar/n2-items/`.
