// Conexión con Firebase. Se compila a docs/nube.js:
//   npm i firebase esbuild && npx esbuild fuente/nube.js --bundle --minify --outfile=docs/nube.js
import { initializeApp } from "firebase/app";
import { getAuth, initializeAuth, indexedDBLocalPersistence, connectAuthEmulator, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithCredential, signOut } from "firebase/auth";
import { initializeFirestore, connectFirestoreEmulator, persistentLocalCache, persistentMultipleTabManager, doc, setDoc, deleteField, onSnapshot, waitForPendingWrites, terminate, clearIndexedDbPersistence } from "firebase/firestore";

// Dentro del APK, Google se abre con la ventana nativa del celular
const nativo = !!window.Capacitor?.isNativePlatform?.();
const Nativo = () => window.Capacitor.Plugins.FirebaseAuthentication;

// En iPhone y iPad la ventana de Firebase pierde sus datos por el camino ("missing initial state"),
// porque está en otro dominio. Ahí se va directo a Google y se vuelve a esta misma página.
const iphone = !nativo && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
const PASE = "mis-turnos-ingreso";
const pagina = () => location.origin + location.pathname.replace(/[^/]*$/, "");

function irAGoogle(cliente) {
  const pase = [...crypto.getRandomValues(new Uint8Array(24))].map(b => b.toString(16).padStart(2, "0")).join("");
  localStorage.setItem(PASE, JSON.stringify({ pase, hora: Date.now() }));
  location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + new URLSearchParams({
    client_id: cliente, redirect_uri: pagina(), response_type: "token", scope: "openid email profile", state: pase, prompt: "select_account" }));
  return new Promise(() => {}); // la página se va
}

// Lo que trae Google al volver. Se lee una sola vez y se borra de la dirección.
function leerRegreso() {
  const h = new URLSearchParams(location.hash.slice(1));
  if (!h.has("state")) return null;
  history.replaceState(null, "", location.pathname + location.search);
  let g = null;
  try { g = JSON.parse(localStorage.getItem(PASE)); localStorage.removeItem(PASE); } catch { /* dañado: no se acepta */ }
  if (!g || g.pase !== h.get("state") || Date.now() - g.hora > 15 * 60e3) return { error: "regreso-no-valido" };
  return h.has("access_token") ? { token: h.get("access_token") } : { error: h.get("error") || "sin-respuesta" };
}

window.conectarNube = function (config) {
  const { emulador, ...c } = config;
  const app = initializeApp(c), auth = nativo ? initializeAuth(app, { persistence: indexedDBLocalPersistence }) : getAuth(app);
  auth.languageCode = "es";
  const db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  if (emulador) { connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); connectFirestoreEmulator(db, "127.0.0.1", 8080); }
  const mio = () => doc(db, "usuarios", auth.currentUser.uid);
  const regreso = nativo ? null : leerRegreso();
  return {
    volviendo: !!regreso,
    async terminarIngreso() {
      if (regreso.error) throw Object.assign(new Error(regreso.error), { code: regreso.error });
      return signInWithCredential(auth, GoogleAuthProvider.credential(null, regreso.token));
    },
    alCambiarSesion: f => onAuthStateChanged(auth, f),
    async entrar() {
      if (nativo) {
        const { credential } = await Nativo().signInWithGoogle();
        return signInWithCredential(auth, GoogleAuthProvider.credential(credential.idToken));
      }
      if (iphone && window.GOOGLE_CLIENTE) return irAGoogle(window.GOOGLE_CLIENTE);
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
