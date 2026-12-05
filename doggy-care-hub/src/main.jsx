import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './firebase.js'
import App from './App.jsx'
import { auth, db } from "./firebase";

console.log("Firebase Auth:", auth.app.options.projectId);
console.log("Firestore:", db.app.options.projectId);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
