# Banco: arte listo pero aún sin usar

Imágenes ya recortadas y descritas (ver `assets/descripciones.json`) que ningún nivel carga todavía. Están fuera de `assets/nivelN/` a propósito: todo lo que está dentro de la carpeta de un nivel cuenta para su memoria y su precarga. Cuando un nivel las use, muévelas a su carpeta, regístralas en su manifiesto y corre `npm run banco`.

- `n2-fondo/`: dunas con luna, islas flotantes con cascada, luna creciente con estrellas (hoja de fondo lejano del nivel 2).
- `n2-decorado/`: arco natural de roca.
- `n2-piso/`: transición arena→losas, suelo con grieta turquesa, tablones de puente.
- `n2-poderes/`: moneda con gema, doble flecha de salto, poción de vida.
- `n2-suelo/`: flecha de carril, baldosa de puente, riel de mina, plataforma de checkpoint, rastro de surf.

- `n2-sakura-rosa-vistas/`: Sakura (pelo rosa con puntas moradas) de pie en 8 direcciones, variantes A y B (16 sprites).
- `n2-sakura-rosa-acciones/`: secuencia de salto (8) y de carrera, puñetazos, patada, dash y deslizamiento (8).
- `n2-sakura-rosa-vehiculos-alt/`: Sakura en alfombra, vagoneta y tabla, variantes «tecno» y «cristal» (20).
- `n2-antarez-negro/`: Antarez con traje negro en alfombra y vagoneta (10).
- `n2-vehiculos-v1/`: arte anterior de los vehículos del nivel 2 (Sakura asomada, Kage/Antarez de lienzo antiguo).
Guía completa del arte v2: `docs/ARTE_NIVEL2_V2.md`. Hojas originales: `assets/_originales/nivel2_hojas_v2/`.

Las hojas originales para volver a recortar están en `assets/_originales/nivel2_hojas/`.
