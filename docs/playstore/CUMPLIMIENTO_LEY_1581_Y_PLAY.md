# Cumplimiento: Ley 1581 de 2012 + políticas de Google Play (revisión del 11-dic-2026)

Revisión técnica, **no asesoría legal**. Estados: ✅ hecho · 🟡 lo debes hacer tú · 🔴 bloquea la publicación.

## A. Ley 1581 de 2012 y Decreto 1377/2013 (compilado en el Decreto 1074/2015)

| Requisito | Estado | Detalle |
|---|---|---|
| Aviso/política con identidad del responsable (nombre, **domicilio**, correo, teléfono) | 🟡 | `privacidad.html`: completa `DOMICILIO` (y `TELEFONO` si quieres). Correo y nombre ya están. |
| Finalidad clara del tratamiento | ✅ | Secciones 3 y 4 del aviso. |
| Autorización previa, expresa e informada | ✅ | El servidor exige consentimiento al crear cuenta y guarda versión + fecha. |
| Datos de niños: solo con autorización de padre/madre/representante, interés superior del menor | ✅ | Sección 5. Sin cuenta se puede jugar. |
| Informar que dar datos es **facultativo** | ✅ nuevo | Añadido en la sección 2. |
| Derechos del titular (conocer, actualizar, suprimir, revocar, quejarse ante la SIC) | ✅ | Sección 9. |
| **Procedimiento y plazos** de consultas (10 días hábiles +5) y reclamos (15 días hábiles +8) | ✅ nuevo | Sección 10. 🟡 Debes cumplirlos de verdad: lleva un registro (fecha, solicitud, respuesta). |
| Transmisión internacional (Google/Apps Script) | ✅ nuevo | Sección 6: el adulto lo autoriza expresamente al autorizar la cuenta. |
| Medidas de seguridad | 🟡 | Hay sal + hash, bloqueo tras 5 intentos y HTTPS. Mejorable: el hash es SHA-256 × 1000 (débil frente a PBKDF2/bcrypt con 100 000+ iteraciones; Apps Script lo limita). Mantén la hoja de Google **privada, con tu cuenta protegida con verificación en dos pasos**. |
| Claves visibles al administrador | ✅ corregido | `privacidad.html` decía que el administrador podía ver las claves (`clavesVisibles:true`); el servidor las tiene apagadas por defecto. Ahora el aviso dice la verdad. Tras redesplegar, ejecuta `borrarClavesGuardadas()`. |
| Registro Nacional de Bases de Datos (RNBD, SIC) | 🟡 | Solo obliga a responsables con activos totales superiores a 100 000 UVT (persona natural o jurídica). Una persona natural pequeña normalmente no, pero confírmalo con un abogado o en sic.gov.co. |
| Manual interno de políticas y procedimientos | 🟡 | El Decreto 1377 exige adoptarlo. Basta un documento corto: quién atiende reclamos, cómo se borra una cuenta (menú Ninja Admin → Borrar usuario), plazos y registro. |
| Si usas la hoja con colegios/docentes | 🟡 | Quedas como **responsable** y el colegio puede ser corresponsable o tú su encargado: define por escrito quién es quién. |

## B. Google Play

| Punto | Estado | Detalle |
|---|---|---|
| Política de Familias (público infantil, menores de 13) | 🟡 | Declara el rango de edad real en Play Console. Sin anuncios ni SDK de terceros: bien. Verifica los requisitos vigentes para apps con cuentas. |
| Política de privacidad pública + URL de eliminación de cuenta | ✅ | Ambas existen; pon las URLs en Play Console. |
| Formulario Seguridad de los datos | ✅ | Borrador en `FICHA_TIENDA.md`. Debe coincidir con el aviso. |
| Contenido de usuario (apodos en rankings) | ✅ nuevo | Filtro de apodos ofensivos en `servidor/Code.gs` (por palabra, sin bloquear «calculo» o «computadora»). Es una primera capa: revisa los rankings de vez en cuando (Ninja Admin → Cambiar apodo). |
| Propiedad intelectual (arte generado con IA) | 🔴 | `assets/CREDITOS.md` sigue en «Falta la prueba». Guarda capturas fechadas de los términos de uso de OpenAI y los prompts. Lo que no puedas demostrar, no lo publiques. |
| Marca «Ninja X» | ⏳ | Busca en Play, SIC, EUIPO y USPTO. La heroína ya no se llama «Sakura» (nombre de un personaje de Naruto): ahora es «Sumire». |
| Identificadores internos `mario`/`peach` | 🟡 | No se ven en pantalla, pero requieren una migración de partidas guardadas para renombrarse. Hazlo con una versión de migración probada. |
| TWA: `assetlinks.json` y hosting | 🔴 | GitHub Pages de **proyecto** no sirve `/.well-known/`. Usa un repo `usuario.github.io`, un dominio propio o Cloudflare Pages/Netlify. Revisa también los términos de tu hosting para uso comercial. |
| AAB, target API, firma | 🟡 | Genera con Bubblewrap (`twa-manifest.json`). Usa Play App Signing y guarda el keystore con copia. |
| Peso | 🟡 | `assets/` pesa ~570 MB. Quita `_originales` y `_previews` de lo que se sirve. |
| Cuenta personal nueva | 🟡 | Probablemente exija prueba cerrada (12 testers, 14 días). Verifica en Play Console. |

## C. Cambios de la versión 1.2 del aviso (11-dic-2026)

| Cambio | Dónde |
|---|---|
| ✅ **Compuerta de adulto** (PIN que elige el adulto; lectura corta para crearlo o recuperarlo; bloqueo 5 min tras 5 fallos) antes de **crear cuenta, eliminarla, activar el ranking y abrir enlaces externos** | `engine/compuerta-adulto.js`, `engine/nube.js` |
| ✅ **Ranking oculto por defecto** (cliente y servidor); solo un adulto lo activa. Recordatorio de seguridad en línea dentro del ranking | `engine/nube.js`, `servidor/Code.gs` |
| ✅ **Borrado automático** de cuentas con 12 meses sin actividad y del registro de eventos de más de 12 meses (disparador semanal) | `servidor/Code.gs` |
| ✅ **Política de retención** escrita en el aviso (sección 8) | `engine/legal.js`, `privacy-en.html` |
| ✅ **Cero permisos / SDK**: el código no usa APIs que pidan permisos; `auditar_legal.py` lo vigila; guía para revisar el AAB | `tools/auditar_legal.py`, `PASOS_ANDROID.md` |
| ✅ **Inglés**: aviso de privacidad y ficha de la tienda | `privacy-en.html`, `FICHA_TIENDA_EN.md` |

### Pasos tuyos para que estos cambios funcionen
1. Pegar el nuevo `servidor/Code.gs` en Apps Script y publicar **nueva versión**.
2. Ejecutar **una vez** `activarBorradoAutomatico` (o el menú Ninja Admin → Seguridad y legal → «Activar borrado automático»). Google pedirá autorizar el permiso de disparadores.
3. Si ya tenías cuentas, ejecutar **una vez** `ocultarTodosEnRanking` para sacarlas de los rankings hasta que un adulto las active.
4. Completar `DOMICILIO` en `privacidad.html` y en `privacy-en.html`.
5. En Play Console: declarar la función social (ranking con apodos, oculto por defecto, sin chat) en el cuestionario IARC y responder **No** a «ID de publicidad».
6. Revisar el AAB con `bundletool` (ver `PASOS_ANDROID.md`, sección 5).

### Límites que debes conocer
- La compuerta es un **filtro razonable, no una barrera infalible**: el PIN vive en el dispositivo y la lectura corta la podría pasar un niño mayor. Play acepta un PIN de adulto como acción de adulto; si quieres algo más fuerte, pide un correo de un adulto para crear la cuenta.
- La página web `eliminar-cuenta.html` no tiene compuerta: exige apodo y clave, y Play pide que exista esa URL.
- El borrado automático usa la fecha en que el jugador guardó progreso por última vez.
