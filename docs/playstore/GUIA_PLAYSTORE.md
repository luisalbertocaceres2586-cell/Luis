# Guía para publicar NINJA X en Google Play

Estado de cada punto: ✅ hecho en el código · 🟡 lo debes completar tú · 🔴 bloqueante.

## 1. PWA / offline
- ✅ `manifest.json` completo (id, categorías, íconos `any` y `maskable` 192/512).
- ✅ `sw.js` guarda al instalarse: página principal, `offline.html`, manifest, íconos y el código (~5 MB).
- ✅ Si no hay copia guardada, se muestra `offline.html` en vez del error del navegador.
- ✅ Botón «📴 Sin internet» en el menú principal (`engine/ui/descarga-offline.js`): descarga todo el juego (~90 MB) con barra de progreso.
- 🟡 Probar con Lighthouse (Chrome → F12 → Lighthouse → PWA) y en un teléfono real en modo avión.

## 2. Hosting para TWA (🔴 importante)
Una TWA exige `https://TU-DOMINIO/.well-known/assetlinks.json`. En GitHub Pages de **proyecto** (`usuario.github.io/Luis/`)
ese archivo NO se puede servir (solo se sirve desde la raíz del dominio). Opciones:
1. Crear el repo `luisalbertocaceres2586-cell.github.io` y publicar allí el juego (el archivo sale en la raíz), o
2. Usar un dominio propio apuntando a GitHub Pages (o Netlify / Cloudflare Pages), o
3. Empaquetar con Capacitor (el juego va dentro de la app; el peso de ~575 MB obligaría a usar Play Asset Delivery).
Plantilla: `.well-known/assetlinks.json.plantilla` (poner package name y la huella SHA-256 de "Firma de apps" de Play Console).
Nota: GitHub Pages ignora carpetas que empiezan con punto salvo que exista un archivo `.nojekyll` en la raíz.

## 3. Derechos de autor
- ✅ Eliminados los sprites de Mario, el tubo, las tortugas, los hongos, la estrella y los nombres internos `mario`/`peach` (ahora `sakura`/`kage`, con migración de partidas). Ver `AUDITORIA_DERECHOS.md`.
- ✅ La prueba `tests/play-limpieza.test.js` falla si reaparece una marca ajena (Mario, Luigi, Pokémon, etc.) o una mención a colegios/docentes.
- ⚠️ **Nombre del héroe «Sakura»:** las poses del menú muestran cabello **rosa**; con el nombre «Sakura» y el tema ninja, mucha gente lo asociará con un personaje de *Naruto*. Es un riesgo de reclamo, no una certeza. Recomendado: renombrar el héroe (visible) y/o cambiar el color del cabello en las poses.
- ✅ Créditos de Phaser (MIT) y three.js (MIT) en `engine/legal.js` y `LICENCIAS_TERCEROS.md` (con el texto de la licencia MIT, que exige conservar el aviso).
- 🟡 Falta la **prueba** del arte generado con IA: `assets/CREDITOS.md` declara el origen (ChatGPT/OpenAI, bajo tu dirección), pero debes guardar capturas de los términos de uso de OpenAI con fecha y tus prompts. Ojo: en varios países el material generado solo por IA no tiene protección de derecho de autor.
- 🟡 No hay audio en el repositorio: si añades música/sonidos, acredítalos en `CONFIG.creditos` de `engine/legal.js`.
- 🟡 Busca el nombre "NINJA X" en Play Store, en la SIC (Colombia) y en EUIPO/USPTO para evitar conflictos de marca.

## 4. Privacidad y datos (Políticas de Familias / Datos de usuarios)
El juego es educativo y para niños → Play lo trata como app dirigida a menores (política **Familias**).
- ✅ Página pública `privacidad.html` (URL para Play Console: `https://TU-DOMINIO/privacidad.html`).
- 🟡 Completa `RESPONSABLE` y `CONTACTO` en `privacidad.html` y en la hoja de Google (Datos del responsable).
- ✅ Eliminación de cuenta: botón «🗑️ Eliminar mi cuenta» dentro del juego y página web `eliminar-cuenta.html` (servidor: acción `delete`).
  🟡 Debes REDESPLEGAR `servidor/Code.gs` en Apps Script (Implementar → Administrar implementaciones → Nueva versión).
- ✅ `CLAVES_VISIBLES` ahora está APAGADO por defecto en el servidor. 🟡 Tras redesplegar, ejecuta una vez `borrarClavesGuardadas()` en Apps Script.
- 🟡 Formulario "Seguridad de los datos": declarar apodo, identificadores de cuenta, progreso del juego, datos cifrados en
  tránsito, y que el usuario puede pedir su eliminación. Sin anuncios ni analítica.
- 🟡 Público objetivo: elegir el rango de edad real. Si incluye menores de 13, aplica Familias (sin anuncios de SDK no certificados).
- 🟡 La URL del servidor (Google Apps Script) es pública: asegúrate de que valide entradas y limite abusos.

## 5. Ficha de la tienda
- ✅ Textos, formulario de datos y clasificación preparados en `FICHA_TIENDA.md`; pasos de compilación en `PASOS_ANDROID.md`.
- ✅ Ícono 512×512 (`assets/icons/icon-512.png`) e imagen destacada 1024×500 (`docs/playstore/grafico/grafico-de-funciones-1024x500.png`, generada con arte del repo con `tools/generar_grafico_play.py`).
- ✅ Capturas: 7 capturas reales a 1920×1080 en `docs/playstore/capturas/` (selector de mundos y los mundos 1, 2, 6, 7, 8 y 9).
- 🟡 Cuestionario de clasificación de contenido (violencia de fantasía ninja: responder con honestidad).
- 🟡 Cuenta de desarrollador (25 USD). **Requisito vigente (verificado en diciembre de 2026):** si tu cuenta personal se creó después del 13 de noviembre de 2023, debes hacer una **prueba cerrada con al menos 12 testers que permanezcan inscritos 14 días seguidos** antes de pedir acceso a producción. La prueba interna y la abierta no cuentan. Cuenta con unas 3 semanas hasta publicar.
- 🔴 **Nivel de API:** desde el 31 de agosto de 2026 las apps nuevas deben apuntar a **Android 16 (API 36)**. Verifica `targetSdkVersion` del proyecto que genere Bubblewrap (ver `PASOS_ANDROID.md`).

## 6. Seguridad
- 🔴 Revoca el token de GitHub que compartiste en el chat y crea uno nuevo con el mínimo de permisos si lo necesitas.
