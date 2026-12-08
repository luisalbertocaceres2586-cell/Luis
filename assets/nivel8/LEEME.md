# assets/nivel8 · Biblioteca de arte del Mundo 8 «Burbujas Ninja»

Todo está **recortado, con transparencia real (PNG), descrito en `assets/CATALOGO.md` y `assets/catalogo.json`** (ruta, nombre, descripción, para qué sirve, etiquetas y en qué archivo se usa).
**Para buscar de un vistazo abre `galeria.html`** (con buscador y filtro por carpeta). Todo es reutilizable en otros niveles.

```
assets/nivel8/
├── burbujas/
│   ├── elementales/   8  Esferas del juego: agua, cerezo, bambú, farolillo, shuriken, fuego + bomba + arcoíris (256 px)
│   └── especiales/    8  Piezas con mecánica: capullo, capullo floreciendo, sombra, humo del Oni, linterna, nudo de soga, espejo de bronce, kunai extra (256 px)
├── escenario/         8  Techos (bosque, mina, cielo, noche) y paredes (bosque, mina, cielo, noche): marco de cada zona (300 px)
├── efectos/           8  Revelado de sombra, aro de luz, cerradura rota, estela de tiro, chispa de rebote, remolino de portal, humo del Oni, golpe del techo (384 px)
│   └── alternativa/   8  Segunda versión de los mismos 8 efectos (por si prefieres otro estilo)
├── interactivos/     10  Toldo morado, aro de viento, orbe de cristal, pergamino colgante, humo morado, nube, aro de shuriken, shuriken con cuerda, tajo de pétalos, tornado de agua (256 px)
└── _hojas/                Las hojas originales completas, tal como se recibieron (para volver a recortar)
```

## Cómo usar una imagen en cualquier nivel
```js
const img = new Image(); img.src = 'assets/nivel8/burbujas/elementales/burbuja_fuego.png';   // el juego pide el .webp solo si existe
```
- Los efectos (`efectos/`) se ven mejor con mezcla aditiva (`globalCompositeOperation = 'lighter'`) sobre fondos oscuros; el humo, mejor con mezcla normal.
- `efecto_chispa_rebote` tiene el lado plano a la izquierda: gíralo 180° para la pared derecha.
- Techos y paredes están pensados para repetirse (techo: 6 módulos a lo ancho; pared: apilados en vertical).

## Qué se usa ya en el juego y qué está disponible
- **En uso (`nivel8.html`):** burbujas elementales y especiales, techos y paredes, 7 de los 8 efectos, pergamino colgante y nube.
- **Disponibles sin usar:** `efecto_estela_tiro`, la versión `alternativa/` de los efectos y 8 de los 10 objetos de `interactivos/` (aro de viento, tornado, orbe, toldo… listos para próximas mecánicas).

Otros íconos sueltos reutilizables: `assets/items-comunes/`. Las 5 hojas se generaron con los prompts de `docs/nivel8/` (análisis del Mundo 8).
