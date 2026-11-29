# Fuentes vectoriales del arte nuevo del Nivel 3 (v12)

Scripts en Python que dibujan en SVG y lo convierten a PNG transparente con Chromium (Playwright):
- `guard1.py` → guardianes 0-2 (Panda del Bambú, Espíritu del Cerezo, Gran Farolillo)
- `guard2.py` → guardianes 3-5 (Dragón de Lava, Golem de Cristal, Raijin del Trueno)
- `hueco.py` → `puente_hueco.png` (tablones rotos del hueco del puente)
- `render.py` → `python3 render.py guard1.py carpeta_salida`

Después de cambiar un dibujo: copiar el PNG a `assets/nivel3/arte/guardianes/` (o `obstaculos/`) y correr `npm run webp`.
Los fondos repetibles `pano_*_loop.jpg` salen de `pano_*.jpg` mezclando el borde derecho con el izquierdo (22 % de solape).
