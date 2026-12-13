# Cómo generar el .aab y subirlo a Google Play (TWA con Bubblewrap)

Requisitos en tu computador: Node.js 18+, Java JDK 17 y el Android SDK (Bubblewrap los descarga si se lo permites).

## 0. Antes de empezar (bloqueante)
1. El juego debe estar en **HTTPS en la raíz de un dominio** (no en `usuario.github.io/Luis/`):
   - repositorio `luisalbertocaceres2586-cell.github.io`, o
   - dominio propio (Cloudflare Pages / Netlify / GitHub Pages con dominio personalizado).
2. Completa `RESPONSABLE` y `CONTACTO` en `privacidad.html`.
3. Completa `assets/CREDITOS.md` (origen del arte).
4. Redespliega `servidor/Code.gs` en Apps Script (nueva versión) para activar el borrado de cuenta, y ejecuta una vez
   `borrarClavesGuardadas()` para eliminar claves que se hubieran guardado a la vista.

## 1. Probar la PWA
Chrome → F12 → Lighthouse → «Progressive Web App» en tu dominio. Prueba también en un teléfono real en modo avión
(primero abre el juego con internet y pulsa «Sin internet» en el menú).

## 2. Crear el proyecto Android
```bash
npm i -g @bubblewrap/cli
mkdir ninjax-android && cd ninjax-android
cp /ruta/al/repo/docs/playstore/twa-manifest.json .     # edita packageId y host
bubblewrap init --manifest=https://TU-DOMINIO/manifest.json
bubblewrap build        # genera app-release-bundle.aab y app-release-signed.apk
```
- **Nivel de API (obligatorio):** Google exige que las apps nuevas apunten a **Android 16 (API 36)** desde el 31 de agosto de 2026. Actualiza Bubblewrap (`npm i -g @bubblewrap/cli@latest`), y antes de subir abre `app/build.gradle` y confirma `targetSdkVersion 36` y `compileSdkVersion 36`; si ves un número menor, cámbialo y vuelve a compilar. Google rechaza el paquete si no cumple.
- Guarda `android.keystore` y su contraseña en un lugar seguro y con copia. Si la pierdes no podrás actualizar tu app
  (con «Play App Signing» Google guarda la clave de distribución, pero igual conserva la tuya de subida).

## 3. Verificar el dominio (Digital Asset Links)
1. Sube el `.aab` a Play Console (Prueba interna). En **Configuración → Integridad de la app → Firma de apps**, copia la huella
   **SHA-256 del certificado de firma de la app**.
2. Copia `.well-known/assetlinks.json.plantilla` como `.well-known/assetlinks.json`, con tu `package_name` y esa huella.
3. Publícalo en `https://TU-DOMINIO/.well-known/assetlinks.json` (en GitHub Pages el archivo `.nojekyll` ya permite la carpeta oculta).
4. Comprueba: `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://TU-DOMINIO&relation=delegate_permission/common.handle_all_urls`
   Si falla, la app muestra una barra de dirección del navegador (se verá como un sitio web, no como app).

## 4. Publicar
1. Play Console → crear app (Idioma: español · Juego · Gratis).
2. Completa «Contenido de la app»: política de privacidad, anuncios, acceso, público objetivo, clasificación, seguridad de los
   datos, eliminación de cuenta (ver `FICHA_TIENDA.md`).
3. Cuenta personal creada después del 13 de noviembre de 2023: **prueba cerrada** con al menos **12 testers inscritos 14 días seguidos** (la prueba interna y la abierta no cuentan); después solicita acceso a producción desde Play Console. Pide a tus testers que abran el juego varias veces: Google puede exigir más pruebas si hay poca actividad. Comprueba la regla vigente en Play Console antes de empezar.
4. Cada actualización: sube `appVersionCode` (2, 3…) y vuelve a ejecutar `bubblewrap build`.

## 5. Verificar que el AAB no pide permisos ni SDK (política de Familias)
El juego no usa ubicación, cámara, micrófono, contactos, notificaciones ni Bluetooth (`python3 tools/auditar_legal.py` lo comprueba en el
código web). Antes de subir el AAB confirma también el manifiesto compilado, porque algunas librerías añaden permisos sin avisar:
```bash
# https://github.com/google/bundletool/releases
java -jar bundletool.jar dump manifest --bundle=app-release-bundle.aab | grep -i "uses-permission"
```
- Lo esperado: **ninguna línea**, o solo permisos propios de la plantilla de Bubblewrap.
- Si aparece `com.google.android.gms.permission.AD_ID` (o cualquier otro): **no subas el AAB**. Una app dirigida solo a niños no debe
  declarar AD_ID con API 33 o superior. Quita la librería que lo añade, o agrega en el manifiesto
  `<uses-permission android:name="com.google.android.gms.permission.AD_ID" tools:node="remove"/>`.
- En Play Console → Contenido de la app → **ID de publicidad**: responde «No».
- No añadas SDK de anuncios, analítica ni reportes de fallos. Si algún día lo haces, deben estar aprobados para servicios infantiles.
