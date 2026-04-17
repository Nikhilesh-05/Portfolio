import { initializeApp, getApps } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config.js";

let app = null;
let auth = null;
let provider = null;

export function getFirebase() {
  if (!isFirebaseConfigured()) return { app: null, auth: null, provider: null };
  if (!getApps().length) {
    app = initializeApp(firebaseConfig);
    if (typeof window !== "undefined" && firebaseConfig.measurementId) {
      import("firebase/analytics").then(({ getAnalytics, isSupported }) => {
        isSupported().then((ok) => {
          if (ok) getAnalytics(app);
        });
      });
    }
  } else {
    app = getApps()[0];
  }
  auth = getAuth(app);
  provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  return { app, auth, provider };
}

export { isFirebaseConfigured };
