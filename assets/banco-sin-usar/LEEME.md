# Banco: arte listo pero aún sin usar

Imágenes ya recortadas y descritas (ver `assets/descripciones.json`) que ningún nivel carga todavía. Están fuera de `assets/nivelN/` a propósito: todo lo que está dentro de la carpeta de un nivel cuenta para su memoria y su precarga. Cuando un nivel las use, muévelas a su carpeta, regístralas en su manifiesto y corre `npm run banco`.

- `n2-fondo/`: dunas con luna, islas flotantes con cascada, luna creciente con estrellas (hoja de fondo lejano del nivel 2).
- `n2-decorado/`: arco natural de roca.
- `n2-piso/`: transición arena→losas, suelo con grieta turquesa, tablones de puente.
- `n2-poderes/`: moneda con gema, doble flecha de salto, poción de vida.
- `n2-suelo/`: flecha de carril, baldosa de puente, riel de mina, plataforma de checkpoint, rastro de surf.

Las hojas originales para volver a recortar están en `assets/_originales/nivel2_hojas/`.
