# Informe de auditoría legal previa a Google Play

Fecha: 11 de diciembre de 2026. No es asesoría legal; es una revisión técnica del repositorio. Si el público principal son niños, pide una revisión final a un abogado.

## 1. Lo más importante: el juego hoy SÍ recoge datos

`engine/nube.js` y `servidor/Code.gs` implementan **cuentas en línea**: apodo y clave, progreso en la nube, clases con código, reportes para docentes, ranking y registro de consentimiento de un adulto, guardados en una hoja de Google mediante Apps Script. El aviso `engine/legal.js` lo describe, y la configuración del servidor puede mostrar las claves al administrador.

Consecuencias para Google Play:

- La política de `legal/privacidad.html` y las respuestas de `FICHA_PLAY_STORE.md` dicen «no se recogen datos». **Solo son verdaderas si la versión que subes a Play no tiene cuentas ni nube.**
- Con público infantil, cuentas con clave visible para un administrador y reportes a docentes son un riesgo alto de rechazo (política de Familias, consentimiento parental, eliminación de cuenta).
- Además contradicen la idea de una app general sin vínculo con un colegio.

**Decisión recomendada:** la versión de Play sin cuentas ni nube. Cómo hacerlo con poco riesgo: quitar la línea `<script src="engine/nube.js?v=3">` de `index.html` y `nivel3.html` en el empaquetado de Play. El resto del código protege con `window.Nube && ...`, así que cae al guardado local. **No lo hice yo**, porque cambia la versión web actual (cualquier persona con cuenta dejaría de verla) y no lo he probado en un navegador. Si quieres, lo hago y lo pruebo.

Si prefieres conservar las cuentas en Play: hay que reescribir la política con todos los datos (apodo, clave, progreso, IP/servidor, consentimiento), dejar de mostrar claves, ofrecer eliminación de cuenta dentro de la app y desde una URL, declarar todo en Seguridad de los datos y cumplir la política de Familias. Es mucho más trabajo.

## 2. Material de terceros encontrado y corregido

- **Mario (Nintendo):** dos sprites reales (`assets/embebidas/14cc8978d9.*` y `cd72de211a.*`). El propio catálogo del repo los marcaba como «se parece a Mario de Nintendo». **Eliminados.**
- **«GEOMARIO DASH»**, texto visible en el modo bonus (mezcla de Mario y Geometry Dash). **Renombrado a «NINJA DASH».**
- Encabezado «MATES CON EL PROFE LUIS» en `engine/juego-principal.js`. **Cambiado a «MATES NINJA».**
- Las pruebas del repo (66 suites) pasan después de los cambios y el precaché fue regenerado.

## 3. Pendiente de tu decisión

1. ~~Estilo Mario residual~~ **Resuelto el 11 de diciembre de 2026.** Se eliminaron del repo el tubo verde, las dos tortugas, los dos hongos rojos, la estrella amarilla y la insignia de estrella. Se reemplazaron por arte que ya estaba en el repo: fantasma (`5c6c325d44`) y esqueleto (`278e40de43`) como enemigos, shuriken dorado (`assets/nivel3/arte/monedas/shuriken.png`) como objeto coleccionable del cielo, y el ícono de aura de sombra para el poder de invencibilidad (emoji 🔰). La «Tubería secreta» pasó a llamarse «Columna secreta». Quedan **sin cambiar** por seguridad de las partidas guardadas: los identificadores internos `mario`/`peach` de los dos héroes en el código (no se ven en el juego). Si quieres, los migro con un cambio probado.
2. **Menciones al colegio y al docente** dentro del juego: textos como «pídele a tu profe…» y el flujo de clases/reportes pertenecen a la función de cuentas (punto 1). Se limpian en bloque al decidir ese punto. `engine/legal.js` y `servidor/Code.gs` deben cambiar juntos (versión del aviso).
3. **Nombre del héroe «Sakura»:** también es el nombre de un personaje de Naruto. El diseño es distinto, pero conviene un nombre propio.
4. **Marca «Ninja X»:** sin verificar. Busca en Google Play, SIC (Colombia) y EUIPO/USPTO. El mercado ya tiene «Math Ninja», «Ninja Math» y «Fruit Ninja Academy», así que evita esos nombres.
5. **Peso:** el repo pesa cerca de 1,2 GB y `assets/` unos 576 MB (incluye `_originales` y `_previews`). Google Play limita el tamaño del paquete descargable base, así que hay que empaquetar solo lo que el juego usa (precaché ≈ 87 MB).
6. **Nombre del juego en el manifiesto y en el logo:** hoy dice «NINJA X: Guardianes de las Tablas» (33 caracteres; el título de Play admite 30).

## 4. Lo que está bien

- No hay archivos de música ni de audio: todos los sonidos se generan por código.
- Fuentes Inter y Lilita One con licencia OFL incluida en `assets/fonts/`.
- Sin anuncios, sin compras y sin analítica de terceros en el código revisado.
- Los dos héroes (Sakura y Kage) y el ícono parecen diseños propios, sin parecido evidente con personajes conocidos. Esto es una revisión visual mía, no una garantía legal.

## 5. Límites de esta auditoría

Revisé el código, los nombres de archivo, el catálogo del repo y una muestra visual de unas 370 imágenes referenciadas. No revisé las más de 2 000 imágenes restantes una por una, ni la historia de Git. Antes de publicar, mira personalmente las capturas que vayas a mostrar en la tienda.
