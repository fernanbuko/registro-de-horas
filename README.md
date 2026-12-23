# Registro de horas

App web para llevar los turnos, las horas extra y el pago de cada período (del 21 al 20). Cada persona entra con su cuenta de Google y ve solo sus propios datos, guardados en Firebase.

- `docs/index.html`: la app. Los tipos de turno y los porcentajes están arriba del código, en `REGLAS` y `TURNOS`.
- `docs/config.js`: datos de conexión del proyecto de Firebase (no son secretos).
- `docs/nube.js`: conexión con Firebase, compilada desde `fuente/nube.js`. Si cambia, sube el número `?v=` en `docs/index.html`.
- `firestore.rules`: reglas de la base de datos. Cambiarlas aquí no las publica: hay que pegarlas en Firebase > Firestore > Reglas.

**Publicación:** GitHub Pages desde la rama `main`, carpeta `/docs`. Cada cambio en `main` se publica solo.

No subas a este repositorio copias de datos (`mis-datos*.json`, Excel): es público.

## App de Android

`mobile/` es el proyecto de Capacitor. Con cada cambio en `docs/` o `mobile/`, `.github/workflows/apk.yml` compila el APK, lo publica en [Releases](https://github.com/fernanbuko/registro-de-horas/releases/tag/apk) y actualiza la rama `actualizaciones`, que la app instalada consulta para avisar que hay versión nueva. `mobile/www` se copia de `docs/` al compilar: no se edita.

El flujo necesita dos secretos del repositorio: `LLAVE_BASE64` (la llave de firma) y `LLAVE_CLAVE`. La llave nunca debe subirse, porque el repositorio es público, ni perderse: sin ella Android no deja actualizar la app instalada.

`docs/mis-turnos.apk` es la primera versión, para descargarla desde la página.
