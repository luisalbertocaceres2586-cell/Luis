# Interfaz táctil y tutorial del Nivel 2

Sin texto ni números: el juego los dibuja encima. Fondo transparente, ancla libre.

| Imagen | Qué es | Para qué usarla |
|---|---|---|
| `mano_desliza_arriba.png` (134×200) | Mano: desliza hacia arriba. Mano de dibujo animado con guante ninja negro sin dedos (placa metálica y correa roja), índice extendido y tres chevrones dorados que suben. Sin texto. | Tutorial táctil: «desliza hacia arriba para subir de carril». Reutilizable en cualquier nivel con carriles. |
| `mano_desliza_abajo.png` (123×200) | Mano: desliza hacia abajo. La misma mano ninja apuntando hacia abajo con tres chevrones dorados descendentes. | Tutorial táctil: «desliza hacia abajo para bajar de carril». |
| `mano_toca.png` (149×200) | Mano: tocar. La mano ninja tocando con tres anillos dorados concéntricos de onda alrededor del punto de toque. | Tutorial: «toca aquí» (cartel de carril, botón SALTAR, pantalla). |
| `boton_saltar.png` (200×148) | Botón SALTAR (normal). Botón circular con alas doradas, borde dorado doble, interior violeta y dos chevrones dorados hacia arriba. Sin texto. | Botón táctil de salto (DOM del nivel 2). Reutilizable como botón de acción principal. |
| `boton_saltar_presionado.png` (200×191) | Botón SALTAR (presionado). El mismo botón alado, hundido y encendido en dorado, con destellos. | Estado «pointerdown» del botón de salto. |
| `cartel_carril.png` (200×108) | Cartel de carril (normal). Placa horizontal redondeada de madera oscura con marco de hierro y remaches dorados; vacía en el centro para escribir la respuesta. | Cartel de la izquierda de cada carril que muestra su respuesta (el número se dibuja con código). |
| `cartel_carril_elegido.png` (200×126) | Cartel de carril (elegido). La misma placa en dorado brillante con una punta de flecha a la derecha y destellos. | Cartel del carril donde está el héroe ahora mismo. |
| `huella_zorrito.png` (198×200) | Huella luminosa de Zorrito. Huella de zorro (cuatro dedos y almohadilla) turquesa con borde dorado y brillo eléctrico suave. | Pista: rastro de huellas que lleva a la puerta correcta cuando Zorrito ayuda. |
| `flecha_dorada.png` (200×196) | Flecha dorada que rebota. Flecha gruesa dorada apuntando hacia abajo con borde oscuro, brillo y dos rayitas de rebote a los lados. | Señala la puerta correcta cuando hay ayuda (sustituye la flecha ▼ de texto). |
| `burbuja_zorrito.png` (200×157) | Burbuja de diálogo de Zorrito. Burbuja de pergamino crema con borde dorado y una huella de zorro como cola; vacía por dentro. | Fondo para los mensajes cortos de Zorrito (consejos y pistas). |

Código: `engine/nivel2/extras.js` (RUTAS `ui_*` y `rw_*`) y `engine/nivel2/surf.js` (botón SALTAR, tutorial).
