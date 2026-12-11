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
- ✅ Eliminados los sprites tipo "Mario" (no se usaban en el código) y 2 ítems con emblema parecido a un anime famoso.
- ✅ Créditos de Phaser (MIT) y three.js (MIT) añadidos a `engine/legal.js`.
- 🔴 Falta confirmar el ORIGEN del resto del arte (`assets/`: personajes, fondos, niveles, UI). El propio proyecto indica que
  no se pudo verificar. Si fue hecho con IA, con packs descargados o copiado de internet, debes poder demostrar que tienes
  derecho a usarlo comercialmente (licencias, capturas de las condiciones de la herramienta, recibos).
  Recomendación: crea `assets/CREDITOS.md` con "carpeta → autor/herramienta → licencia → enlace".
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
- 🟡 Ícono 512×512, imagen destacada 1024×500, mínimo 2 capturas (idealmente 4–8), título ≤ 30 caracteres, descripciones honestas.
- 🟡 Cuestionario de clasificación de contenido (violencia de fantasía ninja: responder con honestidad).
- 🟡 Cuenta de desarrollador (25 USD) y, si es personal nueva, prueba cerrada con testers antes de producción (verifica el requisito vigente).

## 6. Seguridad
- 🔴 Revoca el token de GitHub que compartiste en el chat y crea uno nuevo con el mínimo de permisos si lo necesitas.
