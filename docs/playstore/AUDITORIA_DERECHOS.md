# Auditoría de derechos de autor y marcas (11 de diciembre de 2026)

Revisión técnica del repositorio, no asesoría legal. Complementa `FICHA_TIENDA.md`, `GUIA_PLAYSTORE.md` y `assets/CREDITOS.md`.

## Material de terceros encontrado y retirado

| Hallazgo | Acción |
|---|---|
| Dos sprites reales de Mario (Nintendo) en `assets/embebidas/` | Eliminados, con sus referencias, catálogo y precaché |
| Texto visible «GEOMARIO DASH» en el modo bonus | Renombrado a «NINJA DASH» |
| Tubo verde, dos tortugas verdes, dos hongos rojos enemigos, estrella amarilla e insignia de estrella | Eliminados. Sus reemplazos, ya presentes en el repo: fantasma y esqueleto (enemigos), shuriken dorado (objeto del cielo) y aura de sombra (ícono del poder de invencibilidad, ahora con el emoji 🔰) |
| «Tubería secreta» del nivel 1 | Renombrada «Columna secreta» (la mecánica no cambió) |
| Textos «Profe Luis» visibles o en comentarios del código | Sustituidos («Tu sensei está muy orgulloso de ti») o eliminados |

## Pendiente o por confirmar

1. **Identificadores internos `mario` y `peach`** de los dos héroes en el código. No se ven en el juego, pero están guardados en las partidas; renombrarlos requiere una migración probada.
2. **Prueba del arte con IA:** `assets/CREDITOS.md` quedó con «Falta la prueba» en cada carpeta. Guarda capturas de los términos de uso de OpenAI con fecha y los prompts.
3. **Nombre del héroe «Sakura»:** también es el nombre de un personaje de Naruto. El diseño es distinto (cabello negro con flor, katana magenta), pero conviene un nombre propio y no usar ese anime en la ficha ni en las palabras clave.
4. **Marca «Ninja X»:** sin verificar en Google Play, la SIC (Colombia) ni EUIPO/USPTO. Ya existen apps llamadas «Math Ninja» y «Ninja Math», y «Fruit Ninja Academy»; evita esos nombres.
5. **Cuentas y clases:** la ficha declara cuentas opcionales y eliminación de cuenta. Con público infantil aplica la política de Familias: confirma en Play Console los requisitos vigentes (consentimiento de un adulto, eliminación dentro de la app y por URL) y que los textos de `engine/legal.js` que hablan de «docente» describen una función opcional, no un vínculo con una institución.
6. **Peso del paquete:** el repo ronda 1,2 GB (`assets/` unos 576 MB, con `_originales` y `_previews`). Empaqueta solo lo que el juego usa.
7. **Estilo «Mario» residual:** bloques de pasto y monedas son genéricos. Revisa tú mismo las capturas que subas a la tienda.

## Lo que está bien

- No hay archivos de audio: todos los sonidos se generan por código.
- Fuentes Inter y Lilita One con licencia OFL incluida; Phaser 3 y Three.js con licencia MIT.
- Sin anuncios, compras ni analítica de terceros en el código revisado.
- Los héroes Sakura y Kage y el ícono parecen diseños propios (revisión visual de una muestra de unas 370 imágenes, no una garantía legal).
