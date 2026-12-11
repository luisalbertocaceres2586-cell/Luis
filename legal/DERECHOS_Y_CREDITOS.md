# Derechos, autoría y créditos

**Juego:** Ninja X: Dojo de Matemáticas
**Fecha de esta declaración:** 11 de diciembre de 2026

## 1. Quién hizo qué

| Parte | Cómo se hizo | Responsable |
|---|---|---|
| Idea, diseño del juego, dirección creativa, contenido educativo, selección y curaduría del material, producción y publicación | Trabajo humano | Luis Alberto Avellaneda Cáceres |
| Código y compilación (HTML5, JavaScript y TypeScript, pruebas automáticas, herramientas de producción) | Desarrollado con la asistencia de Claude (Anthropic), siguiendo las instrucciones y el diseño del autor | Autor + Claude |
| Arte visual (personajes, fondos, objetos, efectos, interfaz, logo) | Generado con herramientas de IA generativa de imágenes (ChatGPT / OpenAI), a partir de descripciones escritas por el autor; luego seleccionado, recortado, procesado y animado con las herramientas del repositorio (`tools/procesar_*.py`) | Autor (dirección y curaduría) |
| Sonido | **Sintetizado por el propio código** (WebAudio): no hay archivos de música ni muestras grabadas, ni de terceros ni generadas con IA de audio | Código del proyecto |
| Tipografías | Inter (Rasmus Andersson) y Lilita One (Juan Montoreano), licencia SIL Open Font License 1.1; las licencias están en `assets/fonts/` | Terceros, con licencia libre |
| Librerías | Phaser y Three.js, licencia MIT (en `engine/vendor/`) | Terceros, con licencia libre |

Frase para fichas, créditos o prensa (veraz y profesional):

> Ninja X: Dojo de Matemáticas es un juego educativo creado, diseñado y dirigido por Luis Alberto Avellaneda Cáceres. Combina dirección artística y de juego humana con herramientas de inteligencia artificial generativa para el arte y con asistencia de Claude (Anthropic) en la programación.

## 2. Lo que debes saber sobre derechos del arte generado con IA

- **Uso comercial:** los términos de uso de OpenAI vigentes al momento de escribir esto asignan al usuario los derechos que tenga sobre lo generado y permiten su uso comercial, siempre que cumplas sus políticas. Guarda una captura de esos términos con la fecha. Los términos cambian: revísalos al publicar.
- **Protección por derecho de autor:** en varios países (por ejemplo, Estados Unidos) el material generado solo por IA, sin autoría humana suficiente, **no es protegible por derecho de autor**. En Colombia la ley exige autoría humana y no conozco una regla clara para este caso. En la práctica: puedes usar y publicar el arte, pero **puede que no puedas impedir que otros lo copien**. Lo que sí es tuyo con claridad es el código y el diseño (la selección, el orden y la composición de niveles, textos y mecánicas).
- Por eso el aviso de derechos del juego debe decir: «© 2026 Luis Alberto Avellaneda Cáceres. Todos los derechos reservados en la medida permitida por la ley» y **no** afirmar que dibujaste el arte a mano.
- **Evidencia:** conserva los prompts y la fecha de generación (el repositorio ya guarda varios en `docs/` y `tools/generar_prompts_*.py`) y el historial de Git. Sirven si alguien reclama.

## 3. Inspirarse en juegos populares sin copiarlos

Lo que **no** se protege (puedes usarlo libremente): ideas y mecánicas generales, como correr por carriles, saltar entre plataformas, lanzar proyectiles, combinar piezas, responder para avanzar o recoger monedas.

Lo que **sí** se protege y debes evitar copiar:

- Personajes, nombres, logos, música y efectos de sonido de otros juegos.
- Diseños reconocibles (el aspecto «de marca» de un personaje, enemigo, escenario o interfaz).
- Niveles, mapas o tableros calcados.
- Nombres de juegos o palabras de marca en tu título, ficha o palabras clave (por ejemplo, no uses «Mario», «Candy», «Crush», «Subway», «Surfers», «Angry», «Birds», «Fruit Ninja» ni «Geometry Dash»). En la ficha de la tienda **no menciones ni compares** con otros juegos.

## 4. Estado de la auditoría (10–11 de diciembre de 2026)

| Hallazgo | Estado |
|---|---|
| Sprites de **Mario (Nintendo)** en `assets/embebidas/14cc8978d9.*` y `cd72de211a.*`, cargados por `engine/juego-principal.js` | **Eliminados** (archivos, referencias, catálogo y precaché) |
| Texto visible «GEOMARIO DASH» (mezcla de Mario y Geometry Dash) en el modo bonus | **Renombrado** a «NINJA DASH» |
| Referencias internas «mario»/«peach» como identificadores técnicos de los héroes Sakura y Kage | Solo nombres internos de código, no se ven en el juego; puedes renombrarlos más adelante |
| Comentarios con el nombre de un colegio o de «profe» en el código | Cambiado el encabezado del juego a «MATES NINJA»; ver `INFORME_AUDITORIA.md` para lo pendiente |
| Tubo verde, tortuga verde enemiga, hongo rojo enemigo, estrella y monedas (`assets/embebidas/`) | **Pendiente de decisión.** Son elementos genéricos de plataformas, pero juntos recuerdan al estilo de Mario. Recomendado: reemplazarlos por elementos propios del universo ninja (bambú, tanuki, farolillo, etc.) antes de publicar |
| Personajes Sakura y Kage | Diseños propios y distintivos (cabello negro con flor y katana magenta; ninja de cabello oscuro con bufanda roja). El nombre «Sakura» es un nombre común, pero también lo usa un personaje de Naruto: no uses ese anime en la ficha ni en palabras clave. Considera darle un nombre más propio |
| Música y sonidos | Sin archivos de audio; todo se sintetiza por código |
| Marca «Ninja X» y el título | Sin verificar. Busca en Google Play, en la SIC (Colombia) y en EUIPO/USPTO antes de fijarlo |

## 5. Créditos de terceros

- Tipografía **Inter** — © The Inter Project Authors, SIL Open Font License 1.1.
- Tipografía **Lilita One** — © The Lilita One Project Authors, SIL Open Font License 1.1.
- **Three.js** — © 2010-2021 Three.js Authors, licencia MIT.
- **Phaser 3** — © Richard Davey, Photon Storm Ltd., licencia MIT (verifica el encabezado exacto de `engine/vendor/phaser.min.js` y agrega el texto de la licencia MIT junto a cada librería, porque la licencia MIT exige conservar el aviso).
