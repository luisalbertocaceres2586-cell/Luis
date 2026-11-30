# Sakura · perspectivas (6 hojas)

Hojas generadas con ChatGPT a partir de la referencia de Sakura; recortadas a PNG con fondo transparente.
Se quitaron a mano los parches blancos del falso "tablero" de transparencia que quedaron en la capa y la falda de la hoja de carrera.

| Archivos | Contenido | Manifest |
|---|---|---|
| `run_lado_01..08.png` | Ciclo de carrera de lado, mirando a la derecha. Todos comparten la misma línea de suelo (`ay`); los cuadros en el aire quedan más arriba | `SAKURA_PERSP_MANIFEST.animations.run_lado` |
| `vista_*.png` | Frente, 3/4 frontal der./izq., lado der./izq., 3/4 trasero der./izq. y espalda | `SAKURA_PERSP_MANIFEST.views` + `order` |

- `ax` = centro de los pies, `ay` = suelas (en píxeles del PNG recortado). `refH` = alto de referencia.
- Ver todo: abrir `preview.html` (animación de carrera + giro de 360° + las 8 vistas).
- Aún **no** se cargan en ningún nivel: no pesan en el presupuesto hasta que un módulo los pida.

| Hoja | Archivos | Animación en el manifest |
|---|---|---|
| 3 | `salto_01..08_*.png` | `salto` (agacha, despegue, subida, recogida, cima, inicio caída, caída, aterriza) |
| 4 | `kunai_01..08_*.png` | `kunai` (guardia, carga, lanza der., izq., doble, corriendo, en el aire, recupera) |
| 5 | `espalda_*.png`, `frente_correr_a/b.png` | `carriles` (correr de espalda ×2, inclinación a/b, salto, deslizar, correr de frente ×2) |
| 6 | `accion_*.png` | `acciones` (idle, agachar, deslizar, golpe, caída, doble salto, victoria, victoria de frente) |

- `espalda_inclina_a/b`: comprobar hacia qué lado se inclina cada una antes de usarlas en el cambio de carril (si hace falta, se voltea el dibujo).
- Diseño distinto al de Sakura Eve del juego actual (aquí: traje negro, sin katana en la espalda). Si se mezclan en un mismo nivel se nota.
