import { auth } from "./firebase-config.js";
import { onAuthStateChanged, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";

const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");
const submit = document.querySelector("#login-submit");

// Existing staff sessions go directly to the catalog dashboard.
onAuthStateChanged(auth, (user) => {
  if (user) window.location.href = "admin.html";
});

function getFriendlyError(error) {
  const code = error && error.code ? error.code : "";
  if (code === "auth/wrong-password" || code === "auth/invalid-credential") return "That email and password don't match. Please try again.";
  if (code === "auth/user-not-found") return "We couldn't find an account with that email.";
  if (code === "auth/invalid-email") return "Please enter a valid email address.";
  if (code === "auth/too-many-requests") return "Too many attempts. Please wait a little while before trying again.";
  return "We couldn't sign you in right now. Please try again.";
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  const email = form.elements.email.value.trim();
  const password = form.elements.password.value;
  if (!email || !password) {
    message.textContent = "Enter your email and password to continue.";
    return;
  }

  submit.disabled = true;
  submit.textContent = "Signing in…";
  try {
    await signInWithEmailAndPassword(auth, email, password);
    window.location.href = "admin.html";
  } catch (error) {
    message.textContent = getFriendlyError(error);
    submit.disabled = false;
    submit.textContent = "Log in";
  }
});
