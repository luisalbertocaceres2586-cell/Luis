# Guía legal para publicar en Google Play

No es asesoría legal. Google cambia sus políticas con frecuencia: verifica cada respuesta contra el texto vigente en Play Console antes de enviar.

## Condiciones previas (si alguna falla, no envíes)

1. La versión de Play **no tiene cuentas ni nube** (`INFORME_AUDITORIA.md`, punto 1).
2. Sin anuncios, sin compras, sin analítica, sin enlaces externos desde el juego.
3. Elementos tipo Mario reemplazados (`INFORME_AUDITORIA.md`, punto 3.1).
4. Título y marca verificados (Google Play, SIC, EUIPO/USPTO).
5. El paquete es liviano: solo lo que el juego usa.

## 1. Política de privacidad

- Archivo: `legal/privacidad.html`.
- URL pública (cuando GitHub Pages sirva la rama principal): `https://luisalbertocaceres2586-cell.github.io/Luis/legal/privacidad.html`
- Pégala en **Contenido de la app → Política de privacidad** y en la ficha.
- La política debe decir la verdad. Si añades cuentas, anuncios o analítica, se reescribe antes de publicar.

## 2. Seguridad de los datos

Con las condiciones previas cumplidas: **no se recogen ni comparten datos**. Respuestas en `FICHA_PLAY_STORE.md`. El progreso que se guarda solo en el dispositivo no cuenta como recogido mientras nunca salga de él.

## 3. Público objetivo y Familias

- Selecciona los grupos de edad reales. Si incluyes menores de 13 aplica la política de Familias: política de privacidad exacta, sin identificadores publicitarios, sin ubicación, sin SDK no aprobados para niños, contenido apropiado.
- Con anuncios, solo SDK certificados para Familias y sin personalización. En este proyecto, sin anuncios.
- Colombia: la Ley 1581 de 2012 limita el tratamiento de datos de niñas, niños y adolescentes. Tu mejor defensa es no tratar ninguno.

## 4. Clasificación de contenido (IARC)

Obligatoria. Respuestas sugeridas en `FICHA_PLAY_STORE.md`. Si cambias el juego, repítela.

## 5. Derechos de arte, sonido y código

- Declaración completa en `DERECHOS_Y_CREDITOS.md`.
- Arte generado con IA: puedes publicarlo según los términos de la herramienta, pero quizá no puedas impedir que otros lo copien. No pidas arte «al estilo de» juegos o estudios concretos.
- Si Google pregunta por contenido generado con IA, responde que **sí** y que lo dirigiste y seleccionaste tú.
- Guarda los prompts, las fechas y capturas de los términos de uso.

## 6. Si más adelante añades anuncios, compras o cuentas

- **Anuncios (AdMob):** SDK certificado para Familias, no personalizados, sin AAID; marcar «Contiene anuncios»; actualizar política, Seguridad de los datos e IARC.
- **Compras:** facturación de Google Play; marcar «Ofrece compras»; sin presión de compra a niños; control parental; perfil de pagos.
- **Cuentas:** nueva política, consentimiento de un adulto, eliminación de cuenta dentro de la app y por URL, no guardar claves recuperables.

## 7. Lista final

- [ ] Versión Play sin nube probada en un celular
- [ ] `legal/privacidad.html` publicada y URL pegada
- [ ] Marca/título verificados
- [ ] Elementos tipo Mario reemplazados
- [ ] Sin audio ni imágenes de terceros (`python tools/auditar_legal.py`)
- [ ] Textos de la ficha revisados y capturas reales del juego
- [ ] Seguridad de los datos, Público objetivo e IARC completos
- [ ] Nivel de API objetivo al día
- [ ] Firma de la app y copia segura de la llave
- [ ] Prueba cerrada con testers si tu cuenta personal la exige
