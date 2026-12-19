import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getDatabase } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-database.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

// Paste your own Firebase project values here; find them in your Firebase console.
const firebaseConfig = {
  apiKey: "AIzaSyBn1aRG8ch_BXhiscTzXOOXrMRWTfjzmds",
  authDomain: "groove-crate-1c9ea.firebaseapp.com",
  databaseURL: "https://groove-crate-1c9ea-default-rtdb.firebaseio.com",
  projectId: "groove-crate-1c9ea",
  storageBucket: "groove-crate-1c9ea.firebasestorage.app",
  messagingSenderId: "707646019476",
  appId: "1:707646019476:web:9bf22a6b3abbf2d12d2181",
  measurementId: "G-BQ9GPTG9N5"
};

export const app = initializeApp(firebaseConfig);
export const db = getDatabase(app);
export const auth = getAuth(app);
