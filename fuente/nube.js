// Conexión con Firebase. Se compila a docs/nube.js:
//   npm i firebase esbuild && npx esbuild fuente/nube.js --bundle --minify --outfile=docs/nube.js
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, indexedDBLocalPersistence, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut } from "firebase/auth";
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, doc, setDoc, deleteField, onSnapshot, waitForPendingWrites, terminate, clearIndexedDbPersistence } from "firebase/firestore";

// Dentro del APK, Google se abre con la ventana nativa del celular
const nativo = !!window.Capacitor?.isNativePlatform?.();
const Nativo = () => window.Capacitor.Plugins.FirebaseAuthentication;

window.conectarNube = function (config) {
  const { emulador, ...c } = config;
  const app = initializeApp(c), auth = nativo ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
  auth.languageCode = "es";
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (emulador) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8080); }
  const mio = () => doc(db, "usuarios", auth.currentUser.uid);
  return {
    alCambiarSesion: f => onAuthStateChanged(auth, f),
    async entrar() {
      if (nativo) {
        const { credential } = await Nativo().signInWithGoogle();
        return signInWithCredential(auth, GoogleAuthProvider.credential(credential.idToken));
      }
      // En el simulador, "emulador" es el correo de una cuenta de Google ficticia
      if (emulador) return signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({ sub: emulador, email: emulador, email_verified: true })));
      const google = new GoogleAuthProvider();
      google.setCustomParameters({ prompt: "select_account" });
      return signInWithPopup(auth, google);
    },
    escuchar: (f, error) => onSnapshot(mio(), { includeMetadataChanges: true }, s => f({
      existe: s.exists(), datos: s.data() || {}, cache: s.metadata.fromCache, pendiente: s.metadata.hasPendingWrites }), error),
    // Solo cambia ese día, para no pisar lo que se marcó desde otro celular
    ponerDia: (fecha, turno) => setDoc(mio(), { dias: { [fecha]: turno || deleteField() } }, { merge: true }),
    ponerDatos: datos => setDoc(mio(), { datos }, { merge: true }),
    reemplazar: todo => setDoc(mio(), todo),
    subidoTodo: ms => Promise.race([waitForPendingWrites(db).then(() => true), new Promise(r => setTimeout(r, ms, false))]),
    async salir() { if (nativo) await Nativo().signOut().catch(() => {}); await signOut(auth); await terminate(db); await clearIndexedDbPersistence(db).catch(() => {}); }
  };
};
