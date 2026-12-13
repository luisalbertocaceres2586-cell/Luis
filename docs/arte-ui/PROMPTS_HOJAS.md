# 🎨 5 hojas de arte para INTRO, SELECTOR DE PERSONAJE y MENÚ (50 sprites)

Cada prompt es **autónomo**: cópialo completo en ChatGPT (modelo de imágenes) y genera **una hoja por conversación**.
Los prompts están en inglés porque los generadores de imágenes obedecen mejor así; los nombres y notas están en español.

## Antes de empezar
1. **Adjunta `docs/arte-ui/referencia_estilo.png`** (el arte actual del juego) en cada conversación (el prompt ya le dice que imite su estilo). Es la mejor forma de que todo combine.
2. Pide el **PNG con transparencia real**. Una imagen con cuadros grises y blancos *dibujados* NO es transparencia: pídele que la regenere. Si de verdad no puede, los prompts ya traen un plan B (fondo plano magenta `#FF00FF`; negro `#000000` solo para la hoja 4, que son efectos de luz).
3. Los generadores no respetan cuadrículas al píxel. No importa: `tools/procesar_hojas_ui.py` separa los sprites por agrupación.
4. Si una hoja sale con un sprite mal (o menos de 10), no la «arregles» a mano: dile a ChatGPT «regenera solo la hoja, mismo estilo, corrige el sprite N», o pídeme que lo corrija.

## Cómo recortar
```bash
# guarda las hojas como hoja1.png … hoja5.png en una carpeta
python3 tools/procesar_hojas_ui.py ~/Descargas/hojas
# → assets/ui-2026/hojaN/<nombre>.webp + manifest.json + _vista_previa.png (revísala antes de usar nada)
```
Los nombres de cada sprite están en `docs/arte-ui/hojas.json` (orden: izquierda→derecha, arriba→abajo).

## Resumen
| Hoja | Pantalla | Cuadrícula | Contenido |
|---|---|---|---|
| 1 | Menú | 2 × 5 (vertical 1024×1536) | botones JUGAR (2 estados), secundario, placa de jugador, bandeja del dock, placas de nombre ×2, subtítulo, cerrar, cinta «nuevo» |
| 2 | Menú | 5 × 2 (horizontal 1536×1024) | 10 iconos redondos: ranking, logros, historia, sonido on/off, más, cuenta, progreso, gema de aviso, candado |
| 3 | Selector | 5 × 2 (horizontal) | marcos de tarjeta Sakura / Antarez / misterio, sello «elegido», flecha, 4 insignias de habilidad, flecha para cambiar |
| 4 | Selector | 5 × 2 (horizontal) | plataformas ×2, auras ×2, anillo de confirmación, pétalos, destellos, corte de katana, humo, haz de luz |
| 5 | Intro | 2 × 5 (vertical) | barra de carga (marco y relleno), shuriken, «toca para comenzar», sello, pergamino, esquina de cine, farol, cresta del título, saltar |

---

## HOJA 1 — MENÚ · botones y placas

*(copia desde la línea de abajo hasta el final del bloque)*

```text
HOJA 1 — MENÚ · botones y placas

GOAL: Main-menu UI kit: the big PLAY button (two states), secondary button, player-account card plate, icon dock tray, hero name plates, subtitle strip, close button and a 'new' ribbon. All blank, to be stretched/overlaid with live text.

ART STYLE (match the existing game "NINJA X: Guardianes de las Tablas"): polished 2.5D stylized painterly mobile-game UI art. Clean dark navy-indigo outlines, cel-shaded volumes with soft gradient highlights, rich saturated colors, subtle glossy specular highlights, light coming from the top-left. Signature materials: polished ornate GOLD metal (base #F6C768, highlight #FFE9A0, shadow #B8741A) with filigree curls; deep INDIGO-VIOLET glass panels (#1B1245 to #0B0826); PINK CHERRY BLOSSOMS (5 rounded notched petals, #FF8FC4 and #FFC2DE with tiny golden stamens); swirling PURPLE CLOUD curls in Japanese seigaiha / cloud-scroll style (#6B3FD1, #8A5CF0). Mood: magical Japanese ninja fantasy, premium, friendly for children aged 7 to 12. If a reference image is attached, match its materials, line weight and color palette exactly, but DO NOT copy its layout.

Create a SPRITE SHEET containing exactly these 10 sprites (number = position in the grid):

1. boton_jugar_reposo — THE PLAY BUTTON, idle state. Long horizontal pill, aspect about 2.8:1. Body: glossy molten-gold gradient (#FFF1A8 top, #FFC44A, #FF9A28, #FF7A1A bottom) with a thin bright white inner highlight line near the top and a slightly thicker lower lip for a 3D pressed-metal look. Thick polished gold outer rim with a thin dark navy outline. Both ends end in ornate gold curls. Upper-left end: a cluster of 3 pink cherry blossoms plus a small purple cloud curl. Lower-right end: 2 blossoms plus a purple swirling cloud. The whole center is empty smooth gold (no icon, no text) so the game can place the label JUGAR.

2. boton_jugar_brillo — THE PLAY BUTTON, hover/pressed 'hot' state. EXACTLY the same silhouette, size, ornaments and composition as sprite 1, but brighter: body shifted to a hotter yellow-white gold, rim glowing warm, a soft inner glow inside the button, a few tiny 4-point sparkles and 4 to 5 loose pink petals touching the button edge (all inside the cell). The glow must stay within about 12 px of the shape.

3. boton_secundario — SECONDARY BUTTON. Same pill silhouette and size as sprite 1 but calmer: body in deep violet gradient (#7B4DFF, #4A2AA8, #2A1B6B) with a soft glossy highlight, polished gold rim, only 2 pink blossoms (upper-left and lower-right) and small purple cloud curls. Empty center for a label.

4. placa_jugador — PLAYER ACCOUNT CARD PLATE. Horizontal rounded plate, aspect about 3:1. Interior: dark indigo glass (#160F3F to #0B0826) with a faint cloud-scroll pattern. Thin gold rim with small corner flourishes. At the LEFT END a perfectly circular empty socket (gold ring recess with dark violet inside, about 75% of the plate height) where an avatar will be placed. A tiny blossom sprig at the lower-right corner. The area right of the socket is empty and calm for the player name and a small caption.

5. bandeja_dock — ICON DOCK TRAY. Very wide rounded tray frame, aspect about 4.5:1, to hold a row of 5 round icons. Interior: dark navy glass with a subtle seigaiha wave pattern, completely empty. Thin gold frame. Top center: a small ornamental gold diamond with a violet gem and a tiny blossom on each side. Both bottom corners: a purple cloud curl. No icons inside.

6. placa_nombre_sakura — NAME PLATE for the hero Sakura Eve. Wide plate, aspect about 3.2:1. Center: pink-magenta enamel gradient (#FF5FA8 to #C2206F) with a glossy highlight, polished gold rim. Both ends finish in curling pink satin ribbon tails with gold edging. 3 pink cherry blossoms at the left end. Empty center for the name.

7. placa_nombre_antarez — NAME PLATE for the hero Antarez. SAME silhouette and size as sprite 6, but dark: gunmetal steel body (#3A3F52 to #1A1C28) with a crimson enamel inlay line (#C21E2E), thin silver-gold rim, wisps of black smoke curling out of both ends, and a small silver sword-guard (tsuba) ornament at the left end. Empty center for the name. No blossoms.

8. placa_subtitulo — SUBTITLE STRIP. Slim horizontal bar, aspect about 7:1. Opaque dark navy interior (#0B0826), thin gold rim, a tiny gold diamond finial at each end. Completely empty and flat (no glow, no gradient bleeding) so small text stays readable on top.

9. boton_cerrar — CLOSE BUTTON. Round button, aspect 1:1. Polished gold ring, deep violet-crimson glass center, and a bold crossed 'X' made of two thick golden brush strokes with soft ends. One small pink blossom on the upper-right edge of the ring.

10. cinta_nuevo — 'NEW' RIBBON TAG. Small horizontal ribbon banner, aspect about 2.6:1: pink-to-magenta satin ribbon with forked tail ends, gold stitching along the edges, one small gold star at the left end. The center is empty and flat for a short word.

MANDATORY SHEET RULES (follow all of them strictly):
- Output ONE single PNG image, as large as you can make it (preferably 1024 x 1536 px portrait).
- REAL TRANSPARENT BACKGROUND (true alpha channel, RGBA). The empty space between and around the sprites must be fully transparent. FORBIDDEN: white, black, grey or colored backgrounds, drawn checkerboard "fake transparency" squares, scenery, textures, vignettes, floor shadows or ambient glows that spread across the background. Only if you truly cannot output transparency: fill the whole background with ONE perfectly flat pure magenta #FF00FF (no gradient, no shadow, no noise, no magenta inside the sprites). Never use white, grey or checkerboard.
- Layout: an invisible grid of 2 columns x 5 rows (cells about 512 x 307 px), exactly 10 different sprites, one sprite per cell, reading order left to right then top to bottom (numbers below). Every sprite perfectly centered in its cell, completely visible, NOTHING cropped by the image edges or cell borders.
- Leave a wide empty transparent gap (at least 12% of the cell size) between sprites. Sprites must NOT touch, overlap, share parts, or enter a neighboring cell. Every sprite must be cuttable on its own.
- NO grid lines, NO frames around cells, NO numbers, NO letters, NO words, NO labels, NO captions, NO watermark, NO signature anywhere. All plates, buttons and banners must be left BLANK (the game writes the text).
- Quality: ultra sharp, clean anti-aliased edges, readable silhouettes even at 64 px, professional game-asset finish, consistent line weight, lighting and palette across all 10 sprites of this sheet, high detail suitable for zooming.
- Do not draw characters, faces or people unless a sprite explicitly asks for it. Do not redesign the game's heroes (Sakura Eve, Antarez).
```

---

## HOJA 2 — MENÚ · iconos del dock y estados

*(copia desde la línea de abajo hasta el final del bloque)*

```text
HOJA 2 — MENÚ · iconos redondos del dock y estados

GOAL: A matching family of 10 round menu icons for the bottom dock, plus state icons (muted sound, notification gem, locked). All must look like one family and be readable at 48 px.

ART STYLE (match the existing game "NINJA X: Guardianes de las Tablas"): polished 2.5D stylized painterly mobile-game UI art. Clean dark navy-indigo outlines, cel-shaded volumes with soft gradient highlights, rich saturated colors, subtle glossy specular highlights, light coming from the top-left. Signature materials: polished ornate GOLD metal (base #F6C768, highlight #FFE9A0, shadow #B8741A) with filigree curls; deep INDIGO-VIOLET glass panels (#1B1245 to #0B0826); PINK CHERRY BLOSSOMS (5 rounded notched petals, #FF8FC4 and #FFC2DE with tiny golden stamens); swirling PURPLE CLOUD curls in Japanese seigaiha / cloud-scroll style (#6B3FD1, #8A5CF0). Mood: magical Japanese ninja fantasy, premium, friendly for children aged 7 to 12. If a reference image is attached, match its materials, line weight and color palette exactly, but DO NOT copy its layout.

Create a SPRITE SHEET containing exactly these 10 sprites (number = position in the grid):

1. icono_ranking_trofeo — ROUND MEDALLION ICON (base for sprites 1 to 8 and 10: a thick polished gold ring with a thin dark navy outline, dark indigo glass inside, one small purple cloud curl and one small pink blossom attached at the lower-right of the ring). Inside: a golden trophy cup with two handles and a white star on the cup, on a small base.

2. icono_logros_medalla — Same medallion base. Inside: a round gold medal with a white star, hanging from a V-shaped ribbon in pink and violet.

3. icono_historia_pergamino — Same medallion base. Inside: a cream parchment scroll, partly unrolled, with purple text-like lines (just abstract strokes, no readable letters) and a small red seal.

4. icono_sonido_activo — Same medallion base. Inside: a golden loudspeaker with three curved sound waves in glowing cyan-pink gradient.

5. icono_sonido_silencio — MUTED version of sprite 4: same speaker shape but dim bronze-grey, the sound waves removed, and one bold diagonal slash across it in crimson. The medallion ring is slightly desaturated (dusty gold) to feel 'off'.

6. icono_mas — Same medallion base. Inside: three round golden dots in a horizontal row (the 'more options' symbol), each dot with a small highlight.

7. icono_cuenta_nube — Same medallion base. Inside: a fluffy lilac-white cloud with a small golden user-bust silhouette (head and shoulders) in front of it, meaning 'cloud account'.

8. icono_progreso_grafico — Same medallion base. Inside: four ascending bars in gold and pink, rising left to right, with a small white star above the tallest bar.

9. gema_aviso — NOTIFICATION GEM (NOT a medallion; roughly 45% of the cell size, centered). A small faceted round-cut gem in vivid crimson-pink with a bright highlight, set in a thin polished gold bezel with a tiny cloud curl underneath. Used as a 'new' dot on top of other icons.

10. icono_bloqueado_candado — LOCKED state. Same medallion base but the ring is darker, antique gold. Inside: a closed ornate golden padlock with a keyhole, and a short violet chain draped across it. Slightly dimmer than the other icons.

MANDATORY SHEET RULES (follow all of them strictly):
- Output ONE single PNG image, as large as you can make it (preferably 1536 x 1024 px landscape).
- REAL TRANSPARENT BACKGROUND (true alpha channel, RGBA). The empty space between and around the sprites must be fully transparent. FORBIDDEN: white, black, grey or colored backgrounds, drawn checkerboard "fake transparency" squares, scenery, textures, vignettes, floor shadows or ambient glows that spread across the background. Only if you truly cannot output transparency: fill the whole background with ONE perfectly flat pure magenta #FF00FF (no gradient, no shadow, no noise, no magenta inside the sprites). Never use white, grey or checkerboard.
- Layout: an invisible grid of 5 columns x 2 rows (cells about 307 x 512 px; each icon about 270 px wide, centered), exactly 10 different sprites, one sprite per cell, reading order left to right then top to bottom (numbers below). Every sprite perfectly centered in its cell, completely visible, NOTHING cropped by the image edges or cell borders.
- Leave a wide empty transparent gap (at least 12% of the cell size) between sprites. Sprites must NOT touch, overlap, share parts, or enter a neighboring cell. Every sprite must be cuttable on its own.
- NO grid lines, NO frames around cells, NO numbers, NO letters, NO words, NO labels, NO captions, NO watermark, NO signature anywhere. All plates, buttons and banners must be left BLANK (the game writes the text).
- Quality: ultra sharp, clean anti-aliased edges, readable silhouettes even at 64 px, professional game-asset finish, consistent line weight, lighting and palette across all 10 sprites of this sheet, high detail suitable for zooming.
- Do not draw characters, faces or people unless a sprite explicitly asks for it. Do not redesign the game's heroes (Sakura Eve, Antarez).
```

---

## HOJA 3 — SELECTOR · tarjetas, emblemas y habilidades

*(copia desde la línea de abajo hasta el final del bloque)*

```text
HOJA 3 — SELECTOR DE PERSONAJE · tarjetas, emblemas y habilidades

GOAL: Hero-select kit: three tall card frames (Sakura, Antarez, locked mystery slot), selection seal, pointer, four skill badges and a switch-hero arrow. Card frames are HOLLOW (empty transparent center) so the hero art and aura show through.

ART STYLE (match the existing game "NINJA X: Guardianes de las Tablas"): polished 2.5D stylized painterly mobile-game UI art. Clean dark navy-indigo outlines, cel-shaded volumes with soft gradient highlights, rich saturated colors, subtle glossy specular highlights, light coming from the top-left. Signature materials: polished ornate GOLD metal (base #F6C768, highlight #FFE9A0, shadow #B8741A) with filigree curls; deep INDIGO-VIOLET glass panels (#1B1245 to #0B0826); PINK CHERRY BLOSSOMS (5 rounded notched petals, #FF8FC4 and #FFC2DE with tiny golden stamens); swirling PURPLE CLOUD curls in Japanese seigaiha / cloud-scroll style (#6B3FD1, #8A5CF0). Mood: magical Japanese ninja fantasy, premium, friendly for children aged 7 to 12. If a reference image is attached, match its materials, line weight and color palette exactly, but DO NOT copy its layout.

Create a SPRITE SHEET containing exactly these 10 sprites (number = position in the grid):

1. marco_tarjeta_sakura — TALL HERO CARD FRAME for Sakura Eve, aspect about 1:2. FRAME ONLY: a decorative border with a fully TRANSPARENT empty center. Polished gold outer rim, inner border in pink enamel, pink cherry blossoms climbing the left edge, a small hanging paper lantern at the top-left, a few falling petals, purple cloud curls at the bottom corners, a small empty gold crest slot at top center.

2. marco_tarjeta_antarez — TALL HERO CARD FRAME for Antarez. SAME silhouette, size and layout as sprite 1, FRAME ONLY with transparent center, but dark: gunmetal-black steel border with thin crimson inlay lines, silver-gold rim, black smoke curling in at the corners, tiny red ember sparks, and a small silver sword-guard crest at top center. No blossoms.

3. marco_tarjeta_misterio — TALL LOCKED CARD FRAME for a future hero. SAME silhouette and size as sprite 1, FRAME ONLY with transparent center. Dim grey-violet metal with faded gold, iron chains wrapped around the frame and crossing diagonally at the top and bottom corners (the center area stays completely open and transparent), and a golden padlock hanging at the bottom center.

4. sello_elegido — SELECTED SEAL. Round gold medal seal, aspect 1:1, with a pink cherry blossom in the center and a bold white check mark over it, two short ribbon tails hanging below. Used to mark the chosen hero.

5. flecha_seleccion — SELECTION POINTER. A downward-pointing gold arrowhead / chevron shape, aspect about 1:1.2, with a violet gem inlay in the middle and a tiny pink petal on each side. Means 'this one is selected'.

6. icono_viento — SKILL BADGE 'wind'. Round badge: gold ring, dark indigo glass inside, small blossom on the ring. Inside: a swirling wind spiral in white-pink with 3 tiny pink petals riding it.

7. icono_velocidad — SKILL BADGE 'speed'. Same badge base as sprite 6. Inside: a golden winged boot (one wing) with 3 short cyan speed lines behind it.

8. icono_katana — SKILL BADGE 'katana'. Same badge base but the ring is dark steel with crimson accents. Inside: a diagonal katana, silver blade, crimson-wrapped hilt, gold sword-guard.

9. icono_potencia — SKILL BADGE 'power'. Same dark steel and crimson badge base as sprite 8. Inside: a clenched gloved fist wrapped in an orange-red flame burst.

10. boton_flecha_cambiar — SWITCH-HERO ARROW BUTTON. Round button, 1:1, polished gold ring, violet glass center, a bold gold right-pointing chevron arrow in the middle, a tiny blossom on the ring. Drawn pointing RIGHT (the game mirrors it for left).

MANDATORY SHEET RULES (follow all of them strictly):
- Output ONE single PNG image, as large as you can make it (preferably 1536 x 1024 px landscape).
- REAL TRANSPARENT BACKGROUND (true alpha channel, RGBA). The empty space between and around the sprites must be fully transparent. FORBIDDEN: white, black, grey or colored backgrounds, drawn checkerboard "fake transparency" squares, scenery, textures, vignettes, floor shadows or ambient glows that spread across the background. Only if you truly cannot output transparency: fill the whole background with ONE perfectly flat pure magenta #FF00FF (no gradient, no shadow, no noise, no magenta inside the sprites). Never use white, grey or checkerboard.
- Layout: an invisible grid of 5 columns x 2 rows (cells about 307 x 512 px). Tall frames use almost the full cell height, exactly 10 different sprites, one sprite per cell, reading order left to right then top to bottom (numbers below). Every sprite perfectly centered in its cell, completely visible, NOTHING cropped by the image edges or cell borders.
- Leave a wide empty transparent gap (at least 12% of the cell size) between sprites. Sprites must NOT touch, overlap, share parts, or enter a neighboring cell. Every sprite must be cuttable on its own.
- NO grid lines, NO frames around cells, NO numbers, NO letters, NO words, NO labels, NO captions, NO watermark, NO signature anywhere. All plates, buttons and banners must be left BLANK (the game writes the text).
- Quality: ultra sharp, clean anti-aliased edges, readable silhouettes even at 64 px, professional game-asset finish, consistent line weight, lighting and palette across all 10 sprites of this sheet, high detail suitable for zooming.
- Do not draw characters, faces or people unless a sprite explicitly asks for it. Do not redesign the game's heroes (Sakura Eve, Antarez).
```

---

## HOJA 4 — SELECTOR · escenario y efectos

*(copia desde la línea de abajo hasta el final del bloque)*

```text
HOJA 4 — SELECTOR DE PERSONAJE · escenario de elección y efectos

GOAL: Stage and effects for the hero-select moment: two ritual floor platforms, two aura columns, confirmation ring, petal burst, sparkles, katana slash, smoke puff and a soft light beam. All effects use SOFT, semi-transparent glows with a clean real alpha channel (no dark or colored halo around them).

ART STYLE (match the existing game "NINJA X: Guardianes de las Tablas"): polished 2.5D stylized painterly mobile-game UI art. Clean dark navy-indigo outlines, cel-shaded volumes with soft gradient highlights, rich saturated colors, subtle glossy specular highlights, light coming from the top-left. Signature materials: polished ornate GOLD metal (base #F6C768, highlight #FFE9A0, shadow #B8741A) with filigree curls; deep INDIGO-VIOLET glass panels (#1B1245 to #0B0826); PINK CHERRY BLOSSOMS (5 rounded notched petals, #FF8FC4 and #FFC2DE with tiny golden stamens); swirling PURPLE CLOUD curls in Japanese seigaiha / cloud-scroll style (#6B3FD1, #8A5CF0). Mood: magical Japanese ninja fantasy, premium, friendly for children aged 7 to 12. If a reference image is attached, match its materials, line weight and color palette exactly, but DO NOT copy its layout.

Create a SPRITE SHEET containing exactly these 10 sprites (number = position in the grid):

1. plataforma_sakura — RITUAL FLOOR PLATFORM for Sakura. Seen from a 3/4 top view as a flat ellipse, aspect about 2.4:1. Concentric glowing rings in pink and gold with abstract petal-shaped glyphs (no letters), a soft pink inner glow, a few petals floating just above it. The center is empty because a character will stand there.

2. plataforma_antarez — RITUAL FLOOR PLATFORM for Antarez. SAME ellipse shape and size as sprite 1: violet and crimson glowing rings with angular blade-shaped glyphs (no letters), dark smoke drifting along the rim. Empty center.

3. aura_viento_sakura — WIND AURA COLUMN. A tall vertical spiral of translucent pink and white wind ribbons carrying many small pink petals, aspect about 1:1.6, hollow in the middle (so a character can stand inside), soft feathered outer edges.

4. aura_sombra_antarez — SHADOW AURA COLUMN. SAME shape and size as sprite 3: a tall hollow vertical column of black-violet smoke with crimson flame tongues licking upward, soft feathered edges.

5. anillo_confirmacion — CONFIRMATION RING. A perfectly round, thin shockwave ring in glowing gold-white with a few sparkles on it, aspect 1:1, completely empty in the middle.

6. explosion_petalos — PETAL BURST. A radial explosion of pink cherry petals and golden sparks flying outward from the center, aspect 1:1, brightest at the center, thinning toward the outside.

7. destello_estrellas — SPARKLE CLUSTER. 5 to 7 four-point sparkle stars of different sizes in white-gold and pink, with soft glow, arranged loosely in a group, aspect 1:1.

8. corte_katana — KATANA SLASH. A diagonal crescent-shaped slash trail, aspect about 2:1, white-hot silver core fading to violet-crimson edges, with a few tiny spark particles.

9. humo_sombra — SMOKE PUFF. A single volumetric puff of dark violet smoke with lighter purple rim light, soft edges, aspect 1:1.

10. haz_de_luz — LIGHT BEAM. A soft vertical cone of warm-white to pink light widening downward, with tiny floating dust motes, aspect about 1:1.4, edges fading smoothly to fully transparent.

MANDATORY SHEET RULES (follow all of them strictly):
- Output ONE single PNG image, as large as you can make it (preferably 1536 x 1024 px landscape).
- REAL TRANSPARENT BACKGROUND (true alpha channel, RGBA). The empty space between and around the sprites must be fully transparent. FORBIDDEN: white, black, grey or colored backgrounds, drawn checkerboard "fake transparency" squares, scenery, textures, vignettes, floor shadows or ambient glows that spread across the background. Only if you truly cannot output transparency: fill the whole background with ONE perfectly flat pure black #000000 (these are light effects), no gradient and no vignette. Never use white, grey or checkerboard.
- Layout: an invisible grid of 5 columns x 2 rows (cells about 307 x 512 px), exactly 10 different sprites, one sprite per cell, reading order left to right then top to bottom (numbers below). Every sprite perfectly centered in its cell, completely visible, NOTHING cropped by the image edges or cell borders.
- Leave a wide empty transparent gap (at least 12% of the cell size) between sprites. Sprites must NOT touch, overlap, share parts, or enter a neighboring cell. Every sprite must be cuttable on its own.
- NO grid lines, NO frames around cells, NO numbers, NO letters, NO words, NO labels, NO captions, NO watermark, NO signature anywhere. All plates, buttons and banners must be left BLANK (the game writes the text).
- Quality: ultra sharp, clean anti-aliased edges, readable silhouettes even at 64 px, professional game-asset finish, consistent line weight, lighting and palette across all 10 sprites of this sheet, high detail suitable for zooming.
- Do not draw characters, faces or people unless a sprite explicitly asks for it. Do not redesign the game's heroes (Sakura Eve, Antarez).
```

---

## HOJA 5 — INTRO · carga, título y transición

*(copia desde la línea de abajo hasta el final del bloque)*

```text
HOJA 5 — INTRO · carga, título y transición

GOAL: Intro kit: loading bar (frame and fill separately), loading shuriken, 'tap to start' button, ready seal, subtitle scroll banner, cinematic corner ornament, floating lantern, logo crest and a skip button. All text areas stay BLANK.

ART STYLE (match the existing game "NINJA X: Guardianes de las Tablas"): polished 2.5D stylized painterly mobile-game UI art. Clean dark navy-indigo outlines, cel-shaded volumes with soft gradient highlights, rich saturated colors, subtle glossy specular highlights, light coming from the top-left. Signature materials: polished ornate GOLD metal (base #F6C768, highlight #FFE9A0, shadow #B8741A) with filigree curls; deep INDIGO-VIOLET glass panels (#1B1245 to #0B0826); PINK CHERRY BLOSSOMS (5 rounded notched petals, #FF8FC4 and #FFC2DE with tiny golden stamens); swirling PURPLE CLOUD curls in Japanese seigaiha / cloud-scroll style (#6B3FD1, #8A5CF0). Mood: magical Japanese ninja fantasy, premium, friendly for children aged 7 to 12. If a reference image is attached, match its materials, line weight and color palette exactly, but DO NOT copy its layout.

Create a SPRITE SHEET containing exactly these 10 sprites (number = position in the grid):

1. barra_carga_marco — LOADING BAR FRAME (empty). Very wide, aspect about 7:1. Opaque dark navy trough inside, polished gold rim, at the left end an ornate gold cap with a pink cherry blossom, at the right end a gold diamond finial with a violet gem. The trough is empty.

2. barra_carga_relleno — LOADING BAR FILL (no frame). Same width and height as the trough of sprite 1, aspect about 7:1: a glossy liquid gradient from pink (#FF5FA8) to violet (#8A4DFF), a bright specular highlight line along the top, a few tiny sparkles inside, and a rounded right tip with a small white glow. No outline, no frame.

3. shuriken_carga — LOADING SHURIKEN. A four-point steel ninja star, top view, aspect 1:1, polished silver-steel blades with dark navy outline, a gold ring around the center hole, and swirling violet energy wisps curling around the blades. Symmetric, so it can spin.

4. boton_tocar_comenzar — 'TAP TO START' BUTTON. Wide pill, aspect about 3.2:1. Calm and elegant: dark indigo glass body, thin polished gold rim, one pink blossom at each end. Completely empty center for a label. Less flashy than the main play button.

5. sello_listo — READY SEAL. A round crimson-lacquer Japanese seal, aspect 1:1, gold rim, an embossed ring of tiny petals, and a BLANK flat center (no symbol, no letters).

6. pergamino_subtitulo — SUBTITLE SCROLL BANNER. A horizontally unrolled scroll, aspect about 3.5:1: cream parchment center left BLANK, golden rod ends with round caps, small red and purple tassels hanging at both ends.

7. esquina_cine — CINEMATIC CORNER ORNAMENT. A single top-left corner piece, aspect 1:1: gold angular filigree forming an L-shape, a pink blossom and a small purple cloud curl at the corner, and two straight, thin, plain gold arms that extend to the cell edges' inner side so the piece can be mirrored and stretched. Transparent elsewhere.

8. farol_flotante — FLOATING LANTERN. A Japanese paper lantern, aspect about 1:1.5, glowing red-orange from inside with soft vertical ribs, gold top and bottom caps, a small tassel, and one tiny pink blossom on the top cap. No ground shadow.

9. cresta_titulo — TITLE CREST. A round emblem to sit behind the game logo, aspect 1:1: a gold and violet medallion with a large stylized pink cherry blossom in the middle, two crossed kunai daggers behind it, a ring of tiny stars, and purple cloud curls at the sides. No text.

10. boton_saltar — SKIP BUTTON. Small pill, aspect about 2.4:1: dark glass body, thin gold rim, and inside two bold golden right-pointing chevrons side by side (the 'skip' symbol). No text.

MANDATORY SHEET RULES (follow all of them strictly):
- Output ONE single PNG image, as large as you can make it (preferably 1024 x 1536 px portrait).
- REAL TRANSPARENT BACKGROUND (true alpha channel, RGBA). The empty space between and around the sprites must be fully transparent. FORBIDDEN: white, black, grey or colored backgrounds, drawn checkerboard "fake transparency" squares, scenery, textures, vignettes, floor shadows or ambient glows that spread across the background. Only if you truly cannot output transparency: fill the whole background with ONE perfectly flat pure magenta #FF00FF (no gradient, no shadow, no noise, no magenta inside the sprites). Never use white, grey or checkerboard.
- Layout: an invisible grid of 2 columns x 5 rows (cells about 512 x 307 px), exactly 10 different sprites, one sprite per cell, reading order left to right then top to bottom (numbers below). Every sprite perfectly centered in its cell, completely visible, NOTHING cropped by the image edges or cell borders.
- Leave a wide empty transparent gap (at least 12% of the cell size) between sprites. Sprites must NOT touch, overlap, share parts, or enter a neighboring cell. Every sprite must be cuttable on its own.
- NO grid lines, NO frames around cells, NO numbers, NO letters, NO words, NO labels, NO captions, NO watermark, NO signature anywhere. All plates, buttons and banners must be left BLANK (the game writes the text).
- Quality: ultra sharp, clean anti-aliased edges, readable silhouettes even at 64 px, professional game-asset finish, consistent line weight, lighting and palette across all 10 sprites of this sheet, high detail suitable for zooming.
- Do not draw characters, faces or people unless a sprite explicitly asks for it. Do not redesign the game's heroes (Sakura Eve, Antarez).
```

---
