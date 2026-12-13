# Arte v2 del Nivel 2: Sakura rosa, Antarez, interfaz táctil y recompensas

Todo sale de 12 hojas guardadas en `assets/_originales/nivel2_hojas_v2/` (ver su `LEEME.md`). **Cada imagen tiene nombre, descripción, uso y etiquetas en `assets/descripciones.json`** y se encuentra con el buscador `assets/banco.html` o con `BancoArte.buscar(...)`.

## Dónde está cada cosa

| Carpeta | Qué hay | Para qué |
|---|---|---|
| `assets/nivel2/vehiculos/` | Sakura y Antarez en alfombra / vagoneta / tabla (los que usa el nivel 2) | Héroes con vehículo en cualquier mundo |
| `assets/nivel2/interfaz/` | Manos que deslizan/tocan, botón SALTAR, carteles de carril, huella de Zorrito, flecha dorada, burbuja | Tutoriales y controles táctiles |
| `assets/nivel2/recompensas/` | Orbes del reto, cofres de gemas, gema prisma, estrellas, medalla del jefe | Retos, premios y pantalla de resultados |
| `assets/banco-sin-usar/n2-sakura-rosa-vistas/` | Sakura de pie en 8 direcciones (variantes A y B) | Caminar/correr en 2.5D, selector, cinemáticas |
| `assets/banco-sin-usar/n2-sakura-rosa-acciones/` | Salto (8 cuadros) y carrera/golpes (8 cuadros) | Plataformas y combate |
| `assets/banco-sin-usar/n2-sakura-rosa-vehiculos-alt/` | Variantes «tecno» y «cristal» de los vehículos | Otros mundos o cambiar el aspecto |
| `assets/banco-sin-usar/n2-antarez-negro/` | Antarez con traje negro (alfombra y vagoneta) | Mundos nocturnos o de templo |
| `assets/banco-sin-usar/n2-vehiculos-v1/` | Arte anterior de los vehículos | Referencia / respaldo |


## Cómo usar una imagen en otro mundo

```js
await BancoArte.cargar();
const poses = BancoArte.buscar('sakura rosa salto');          // salto en 8 cuadros
const dedo  = BancoArte.buscar('mano desliza arriba');         // tutorial táctil
const orbe  = BancoArte.buscar('orbe reto acertado');
await BancoArte.precargar(poses);
```

Los vehículos del nivel 2 se dibujan con `spr(id, cuadro, x, y, alto)` desde `window.NIVEL2_ARTE` (ver `assets/nivel2/manifest.js`).

## Reglas para no mezclar

- Una sola variante de Sakura por nivel (A **o** B de las vistas; «tecno» **o** «cristal» de los vehículos).
- Antarez usa el traje azul marino en el juego; el traje negro es opcional.
- No vuelvas a correr `tools/recortar_nivel2.py` sin leerlo: borra `assets/nivel2/` y regenera con las hojas antiguas.
