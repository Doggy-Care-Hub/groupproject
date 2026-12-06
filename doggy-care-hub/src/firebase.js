
import { initializeApp } from "firebase/app";

import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

import {
  initializeAppCheck,
  getToken,
  ReCaptchaV3Provider,
  ReCaptchaEnterpriseProvider,
} from "firebase/app-check";

import { getAI, GoogleAIBackend } from "firebase/ai";


// Firebase Configuration
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};


// Initialize Firebase
const app = initializeApp(firebaseConfig);


// Detect localhost development environment
const isLocalhost =
  import.meta.env.DEV &&
  typeof window !== "undefined" &&
  ["localhost", "127.0.0.1"].includes(window.location.hostname);


// Initialize Firebase App Check
let appCheck = null;

if (isLocalhost) {

  const debugToken =
    import.meta.env.VITE_FIREBASE_APPCHECK_DEBUG_TOKEN?.trim();

  if (!debugToken) {
    throw new Error(
      "Firebase App Check Debug Token is missing. Check .env.local."
    );
  }

  // Use the previously registered Debug Token
  self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;

  appCheck = initializeAppCheck(app, {
    provider: new ReCaptchaV3Provider("debug-token-placeholder"),
    isTokenAutoRefreshEnabled: true,
  });

  // Verify Debug Token exchange
  getToken(appCheck, true)
    .then((result) => {
      if (result.token) {
        console.info(
          "App Check Debug Token exchange succeeded."
        );
      }
    })
    .catch((error) => {
      console.error(
        "App Check Debug Token exchange failed:",
        error.code,
        error.message
      );
    });

} else {

  // Production App Check configuration
  const siteKey =
    import.meta.env.VITE_RECAPTCHA_ENTERPRISE_SITE_KEY;

  if (siteKey) {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(siteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } else {
    console.error(
      "Production App Check site key is not configured."
    );
  }
}


// Initialize Firebase Authentication
const auth = getAuth(app);


// Initialize Cloud Firestore
const db = getFirestore(app);


// Initialize Firebase AI Logic
const ai = getAI(app, {
  backend: new GoogleAIBackend(),
});


// Export Firebase Services
export {
  app,
  auth,
  db,
  ai,
  appCheck,
};


// Initialization Status
console.log("Firebase initialized:", app.name);
console.log("Firebase Auth initialized:", !!auth);
console.log("Firestore initialized:", !!db);
console.log("Firebase AI Logic initialized:", !!ai);
console.log("App Check initialized:", !!appCheck);
