# Registro de horas

App web para llevar los turnos, las horas extra y el pago de cada período (del 21 al 20). Cada persona entra con su cuenta de Google y ve solo sus propios datos, guardados en Firebase.

- `docs/index.html`: la app. Los tipos de turno y los porcentajes están arriba del código, en `REGLAS` y `TURNOS`.
- `docs/config.js`: datos de conexión del proyecto de Firebase (no son secretos).
- `docs/nube.js`: conexión con Firebase, compilada desde `fuente/nube.js`. Si cambia, sube el número `?v=` en `docs/index.html`.
- `firestore.rules`: reglas de la base de datos. Cambiarlas aquí no las publica: hay que pegarlas en Firebase > Firestore > Reglas.

**Publicación:** GitHub Pages desde la rama `main`, carpeta `/docs`. Cada cambio en `main` se publica solo.

No subas a este repositorio copias de datos (`mis-datos*.json`, Excel): es público.

## App de Android

`android/` genera un APK que abre la página publicada a pantalla completa con Chrome (Trusted Web Activity), así que los cambios de la web llegan sin reinstalar. Solo hay que recompilar si cambian el nombre, el ícono o la dirección; en ese caso, sube `versionCode` y firma con la misma llave, o Android no dejará actualizar.

    cd android && gradle assembleRelease -Pfirma=/ruta/firma.properties

El APK publicado es `docs/mis-turnos.apk`; reemplázalo al sacar otra versión.

La llave de firma no está aquí y nunca debe subirse: el repositorio es público.
