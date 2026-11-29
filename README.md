# Sorteos Tech

## Archivos

- `index.html`: estructura de la página pública y del panel.
- `styles.css`: estilos.
- `app.js`: selección, autenticación, Firestore y WhatsApp.
- `firestore.rules`: reglas de seguridad de Firestore.

## Configuración de Firebase

1. Creá un proyecto en Firebase y una aplicación web.
2. Activá Firestore Database y Authentication > Sign-in method > Email/Password.
3. Creá el usuario administrador en Authentication.
4. Copiá la configuración web en `app.js` y reemplazá `PEGAR_AQUI`.
5. Copiá el UID del usuario administrador en `ADMIN_UID` de `app.js` y reemplazá `PEGAR_UID_ADMIN_AQUI` en `firestore.rules`.
6. Publicá las reglas desde Firebase Console > Firestore Database > Rules, o con `firebase deploy --only firestore:rules`.
7. Serví la página por `http://` o `https://`; los módulos de Firebase no funcionan abriendo el HTML directamente con `file://`.

La aplicación guarda:

- `numeros`: solo estado público (`pendiente` o `confirmado`), sin datos personales.
- `reservas`: nombre y teléfono, accesible únicamente para el administrador.
- `mensajes`: copia persistente del mensaje que genera cada selección, con acciones Confirmar, Borrar y WhatsApp.

Mientras `app.js` conserve `apiKey: "PEGAR_AQUI"`, funciona en modo demo con `localStorage`. La contraseña demo es `admin123`; no la uses en producción.
