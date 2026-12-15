# Auditoría de derechos de autor y marcas (11 de diciembre de 2026)

Revisión técnica del repositorio, no asesoría legal. Complementa `FICHA_TIENDA.md`, `GUIA_PLAYSTORE.md` y `assets/CREDITOS.md`.

## Material de terceros encontrado y retirado

| Hallazgo | Acción |
|---|---|
| Dos sprites reales de Mario (Nintendo) en `assets/embebidas/` | Eliminados, con sus referencias, catálogo y precaché |
| Texto visible «GEOMARIO DASH» en el modo bonus | Renombrado a «NINJA DASH» |
| Tubo verde, dos tortugas verdes, dos hongos rojos enemigos, estrella amarilla e insignia de estrella | Eliminados. Sus reemplazos, ya presentes en el repo: fantasma y esqueleto (enemigos), shuriken dorado (objeto del cielo) y aura de sombra (ícono del poder de invencibilidad, ahora con el emoji 🔰) |
| «Tubería secreta» del nivel 1 | Renombrada «Columna secreta» (la mecánica no cambió) |
| Gorra roja (estilo Mario) dibujada sobre el cubo del modo «NINJA DASH», referencia a `luigi` y bloque de código muerto de Luigi | Reemplazada por una cinta ninja con el color de cada héroe; código muerto eliminado. La prueba `tests/play-limpieza.test.js` ahora busca estas marcas automáticamente |
| Placa de la diadema de Sakura con la **espiral de hoja** (emblema de la aldea de *Naruto*) en casi todas sus imágenes: menú, retratos, poses, cuadros de juego, vehículos y gráfico de la ficha | Símbolo borrado (placa lisa) en unas 310 imágenes con `tools/quitar_emblema_diadema.py`; WebP, mapa y precaché regenerados. Revisión final con el mismo detector: 0 placas con símbolo. Verificado a ojo en pantalla real y en dos hojas de contacto, pero el detector no es infalible: mira las poses grandes del menú |
| Textos «Profe Luis», «Profe de Matemáticas», «para mis estudiantes», «ColBolívar» e «Institución» visibles en el juego | Sustituidos o eliminados (créditos: «Diseño y producción», «Arte: IA generativa») |

## Pendiente o por confirmar

1. ~~Identificadores internos `mario` y `peach`~~ **Resuelto.** Los héroes ahora se llaman internamente `sakura` y `kage` en todo el código (menú, poses, efectos, HUD, estilos y pruebas), y los saltos, las vistas previas y las funciones de dibujo también perdieron el nombre. Las partidas guardadas con los nombres viejos se migran solas al cargar.
2. **Prueba del arte con IA:** `assets/CREDITOS.md` quedó con «Falta la prueba» en cada carpeta. Guarda capturas de los términos de uso de OpenAI con fecha y los prompts.
3. **Héroe «Sakura» (riesgo que sigue abierto):** aunque el símbolo ya no está, la heroína conserva **cabello rosa y el nombre «Sakura»**, igual que el personaje de *Naruto*. Es la asociación más fuerte que queda. Recomendado: renombrarla (`python tools/renombrar_heroe.py --nombre TuNombre`) y, idealmente, cambiar el color del cabello. El historial de Git del repositorio público conserva las imágenes anteriores con el símbolo.
4. **Marca «Ninja X»:** sin verificar en Google Play, la SIC (Colombia) ni EUIPO/USPTO. Ya existen apps llamadas «Math Ninja» y «Ninja Math», y «Fruit Ninja Academy»; evita esos nombres.
5. **Cuentas:** se eliminaron las clases, los códigos de clase y todo texto sobre docentes o colegios (aviso legal, formulario de registro, ranking, ficha y página de eliminar cuenta). Quedan solo cuentas opcionales con apodo, clave, progreso y ranking general. Con público infantil aplica la política de Familias: confirma en Play Console los requisitos vigentes. Las funciones de clases y reportes de `servidor/Code.gs` quedan sin uso y pueden borrarse en una limpieza posterior.
6. **Peso del paquete:** el repo ronda 1,2 GB (`assets/` unos 576 MB, con `_originales` y `_previews`). Empaqueta solo lo que el juego usa.
7. **Estilo «Mario» residual:** bloques de pasto y monedas son genéricos. Revisa tú mismo las capturas que subas a la tienda.

## Lo que está bien

- No hay archivos de audio: todos los sonidos se generan por código.
- Fuentes Inter y Lilita One con licencia OFL incluida; Phaser 3 y Three.js con licencia MIT.
- Sin anuncios, compras ni analítica de terceros en el código revisado.
- Una advertencia: mi primera revisión de Sakura se basó en un sprite antiguo de cabello negro y fue incorrecta; la corrección está arriba.
- Kage y el ícono parecen diseños propios (revisión visual de una muestra de unas 370 imágenes, no una garantía legal). Sobre Sakura, ver el punto 3 de pendientes.
- Licencias de Phaser y Three.js (MIT) documentadas con su texto en `LICENCIAS_TERCEROS.md`.
