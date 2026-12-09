# Banco de arte: encontrar y usar cualquier imagen en cualquier nivel

## Qué es
Un **índice con metadatos de todas las imágenes del juego** (1595 entradas ≈ 2400 imágenes; las animaciones cuentan como una *serie*).
No mueve ni renombra nada: cada imagen sigue donde está, así ningún nivel se rompe. Lo que cambia es que ahora se pueden
**buscar por palabras** y **precargar listas para dibujar** desde cualquier nivel.

| Archivo | Para qué |
|---|---|
| `assets/banco.html` | Buscador visual: escribe «farol», «enemigo», «nube tormenta»…, filtra por nivel, categoría y «sin usar». Clic → ruta, medidas, peso y el código para usarla. |
| `assets/banco-arte.json` | El índice (lo lee el juego solo cuando se pide; no se precarga). |
| `assets/BANCO.md` | Resumen: cuántas imágenes hay por nivel y categoría. |
| `assets/banco-arte-fuentes.json` | Hojas originales (`_originales`, `_hojas`, `_previews`): no se publican en el juego, sirven para volver a recortar. |
| `engine/core/banco-arte.js` | `window.BancoArte`: buscar, obtener, rutas de cuadros, precargar. |
| `tools/generar_banco_arte.js` | Regenera todo: **`npm run banco`** |

## Metadatos de cada entrada
`id`, `ruta` (y `webp` si tiene versión liviana), `nivel` (`comun` = sirve a todos), `categoria`, `sub` (carpeta), `tipo`
(`imagen` · `serie` · `hoja`), `cuadros` y `patron` en las animaciones, `w`×`h`, `kb`, `usada` (algún nivel ya la usa) y
`usada_por`, `nombre`, `descripcion`, `uso`, `etiquetas` (en español; los nombres en inglés se traducen: *platform* → plataforma).

Categorías: personajes · jefes · enemigos · poderes · efectos · interfaz · portada-intro · plataformas-terreno · cielo ·
fondos-escenario · objetos-items · obstaculos-mecanismos · vehiculos · decorado · embebidas.

## Usarlo en un nivel nuevo (o para potenciar uno)
```html
<script src="engine/core/webp.js"></script>      <!-- ya está en todas las páginas -->
<script src="engine/core/banco-arte.js"></script>
```
```js
await BancoArte.cargar();
const faroles  = BancoArte.buscar('farol');                                   // mejores coincidencias primero
const enemigos = BancoArte.buscar('', { categoria: 'enemigos', nivel: ['nivel1', 'comun'] });
const libres   = BancoArte.buscar('nube', { usada: false });                  // arte que aún no usa ningún nivel
const oni      = BancoArte.obtener('nivel1-jefe-oni-caminar');                // id copiado de banco.html
BancoArte.urls(oni);                                                          // las 8 rutas de la animación

// ANTES de empezar el nivel (pantalla de carga): descarga y DECODIFICA → luego dibujar no da tirones
await BancoArte.precargar([...faroles.slice(0, 3), oni], { alProgreso: p => barra.style.width = p * 100 + '%' });
const img = BancoArte.imagen(BancoArte.urls(oni)[0]);                         // <img> lista para ctx.drawImage
```

## Por qué carga más rápido y a mejores FPS
- Las rutas se piden como `.png` y `webp.js` baja el `.webp` (≈ 60-70 % menos peso) cuando existe, con respaldo automático al PNG.
- `precargar()` limita las descargas simultáneas (6) y usa `img.decode()`: la imagen queda decodificada antes de jugar,
  así el primer `drawImage` no congela un cuadro.
- El índice no se carga si el nivel no lo usa; las hojas originales no están en el índice del juego ni en `precache.json`.

## Agregar imágenes nuevas
1. Guarda el PNG en la carpeta de su nivel y categoría (`assets/nivelN/<categoria>/nombre_variante.png`, minúsculas, sin tildes; animaciones `nombre_1.png … nombre_8.png`). Arte para varios niveles: `assets/items-comunes/`, `assets/effects/`, `assets/environment/…`.
2. Descríbela (mejora la búsqueda) en `assets/descripciones.json` (clave = ruta sin extensión: `{"nombre", "descripcion", "etiquetas"}`), en `assets/catalogo.json` o en una tabla del `LEEME.md` de su carpeta. Hoy **todas** las imágenes tienen descripción escrita mirándolas; las nuevas sin describir salen con una automática a partir del nombre.
3. `npm run webp` (crea el `.webp` si ahorra) → `npm run banco` → `npm run precache`.
