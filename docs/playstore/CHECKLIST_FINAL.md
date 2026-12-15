# Lista final para publicar NINJA X en Google Play

Actualizada el 13 de diciembre de 2026. Marcas: ✅ hecho en el repositorio · 🧑 lo haces tú · ⚠️ decisión tuya.
Los requisitos de Google (API 36, prueba cerrada de 12 testers × 14 días) se verificaron en esa fecha: confírmalos en Play Console antes de empezar.

## A. Ya resuelto en el repositorio
- ✅ Sin personajes ni marcas ajenas (Mario, Luigi, etc.) y sin nombres internos `mario`/`peach`; la prueba `tests/play-limpieza.test.js` lo vigila.
- ✅ Sin vínculos con colegios ni docentes; aviso legal con tu nombre y correo; créditos con arte de IA y Claude.
- ✅ El juego solo se conecta al servidor de cuentas de Google Apps Script (la prueba también lo vigila).
- ✅ Política de privacidad, página para eliminar la cuenta y su versión en inglés.
- ✅ Ficha de la tienda, gráfico de funciones 1024×500, ícono 512 y licencias de terceros (`LICENCIAS_TERCEROS.md`).
- ✅ **7 capturas reales** del juego a 1920×1080 en `docs/playstore/capturas/` (selector de mundos y los mundos 1, 2, 6, 7, 8 y 9), tomadas con un navegador sin pantalla.
- ✅ Borrado el símbolo de hoja de la diadema de Sakura (`tools/quitar_emblema_diadema.py`).
- ✅ Guías: `GUIA_PLAYSTORE.md`, `PASOS_ANDROID.md`, `AUDITORIA_DERECHOS.md`, `CUMPLIMIENTO_LEY_1581_Y_PLAY.md`.

## B. Pasos para ti, en orden
1. 🧑 **Revoca el token de GitHub** que pegaste en un chat y crea uno nuevo solo si lo necesitas.
2. ⚠️ **Decide el nombre de la heroína.** Ya se borró el símbolo de hoja de su diadema, pero sigue con cabello rosa y se llama «Sakura»: mucha gente la asociará con un personaje de *Naruto*. Para cambiar solo el nombre que ve el jugador: `python tools/renombrar_heroe.py --nombre TuNombre` (muestra lo que cambiaría) y luego con `--aplicar`. Si cambias el color del cabello, regenera el gráfico con `python tools/generar_grafico_play.py` y vuelve a capturar.
3. 🧑 **Servidor de cuentas:** en Apps Script, despliega una **nueva versión** de `servidor/Code.gs` (versión legal 1.1), pon `CLAVES_VISIBLES = no` en la hoja y ejecuta una vez `borrarClavesGuardadas()`.
4. 🧑 **Hosting en la raíz de un dominio** (requisito de la TWA): repositorio `luisalbertocaceres2586-cell.github.io` con el juego publicado allí, o un dominio propio. Sin esto, la app mostrará una barra del navegador.
5. 🧑 **Guarda la prueba del arte con IA:** capturas con fecha de los términos de uso de OpenAI y tus prompts; completa `assets/CREDITOS.md` («Falta la prueba» → «Completo»).
6. 🧑 **Marca y nombre:** busca «NINJA X» en Google Play, en la SIC (Colombia) y en EUIPO/USPTO. Evita «Math Ninja», «Ninja Math» y «Fruit Ninja».
7. 🧑 **Capturas:** ya hay 7 en `docs/playstore/capturas/` (mínimo 2, máximo 8). Revísalas y, si quieres, agrega una más en tu celular. No uses arte de otros juegos.
8. 🧑 **Cuenta de desarrollador de Google Play** (pago único de 25 USD y verificación de identidad).
9. 🧑 **Compila el paquete** con Bubblewrap siguiendo `PASOS_ANDROID.md`. Comprueba `targetSdkVersion 36`, guarda el keystore con copia y publica `assetlinks.json` con la huella de «Firma de apps».
10. 🧑 **Prueba en un celular real**, también en modo avión (después de pulsar «Sin internet» una vez con conexión). Revisa que no aparezca la barra del navegador.
11. 🧑 **Prueba cerrada:** invita al menos 12 testers (familiares, otros docentes, amigos) y consigue que sigan inscritos 14 días seguidos. La prueba interna y la abierta no cuentan. Pídeles que abran el juego varias veces.
12. 🧑 **Formularios de Play Console**, copiando de `FICHA_TIENDA.md`: política de privacidad, URL de eliminación de cuenta, público objetivo (incluye menores de 13: aplica Familias), anuncios («No»), seguridad de los datos, clasificación de contenido (declara el ranking con apodos, desactivado por defecto) y acceso a la app.
13. 🧑 **Solicita acceso a producción** al terminar los 14 días y publica.

## C. Después de publicar
- Antes de cada actualización: `node tools/generar_precache.js` y `node tests/run-all.js`, y sube `appVersionCode`.
- Si agregas anuncios, compras, analítica, chat o enlaces externos: actualiza primero la política de privacidad, el formulario de seguridad de los datos y la clasificación. Si algo de eso reaparece sin querer, `tests/play-limpieza.test.js` fallará.
- Si Google o un tercero reclama derechos sobre una imagen: busca el archivo en `assets/CREDITOS.md`, retíralo y reemplázalo.

## D. Problemas conocidos del proyecto (fuera de lo legal)
- `tests/nivel1-carga.test.js`, `tests/nivel1.test.js` y `tests/habilidades.test.js` fallan en `main`. El primero indica que la lista de módulos de `nivel1.html` y la del cargador del menú (`engine/nivel1/perfil-ui.js`) no coinciden: el nivel 1 puede cargar distinto según cómo se abra. Conviene corregirlo antes de la prueba cerrada.
