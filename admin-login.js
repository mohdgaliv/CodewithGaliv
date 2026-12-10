import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";
import { auth, db } from "./firebase-config.js";

const form = document.getElementById("adminLoginForm");
const emailInput = document.getElementById("adminEmail");
const passwordInput = document.getElementById("adminPassword");
const togglePasswordBtn = document.getElementById("togglePasswordBtn");
const submitBtn = document.getElementById("loginSubmitBtn");
const errorBox = document.getElementById("loginErrorBox");
const errorText = document.getElementById("loginErrorText");
const statusBox = document.getElementById("loginStatusBox");
const statusText = document.getElementById("loginStatusText");

let isSigningIn = false;

function showError(message) {
  errorText.textContent = message;
  errorBox.hidden = false;
}

function clearError() {
  errorBox.hidden = true;
  errorText.textContent = "";
}

function showStatus(message) {
  if (!message) {
    statusBox.hidden = true;
    statusText.textContent = "";
    return;
  }
  statusText.textContent = message;
  statusBox.hidden = false;
}

function setLoading(loading) {
  submitBtn.disabled = loading;
  emailInput.disabled = loading;
  passwordInput.disabled = loading;
  const label = submitBtn.querySelector("span");
  if (label) {
    label.textContent = loading ? "Verifying credentials..." : "Sign In to Admin Panel";
  }
}

async function verifyAdminAllowance(user) {
  try {
    const adminSnap = await getDoc(doc(db, "admins", user.uid));
    return adminSnap.exists() && adminSnap.data()?.role === "admin";
  } catch (err) {
    if (err?.code === "permission-denied") {
      throw new Error("AUTH_DENIED_OR_RULES");
    }
    throw err;
  }
}

function formatAuthError(err) {
  const code = err?.code || "";
  if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
    return "Invalid email or password.";
  }
  if (code === "auth/invalid-email") {
    return "Please enter a valid email address.";
  }
  if (code === "auth/too-many-requests") {
    return "Too many failed attempts. Please wait a few minutes before trying again.";
  }
  if (code === "auth/network-request-failed") {
    return "Network error. Check your internet connection and try again.";
  }
  if (err?.message === "AUTH_DENIED_OR_RULES") {
    return "Access denied. This account is not authorized in /admins/{uid}, or Firestore Rules have not been deployed yet.";
  }
  return "Sign-in failed. Please verify your Firebase configuration and try again.";
}

const urlParams = new URLSearchParams(window.location.search);
if (urlParams.get("reason") === "unauthorized") {
  showError("Access denied. Your account is not authorized for administrative operations.");
}

togglePasswordBtn.addEventListener("click", () => {
  const isPassword = passwordInput.type === "password";
  passwordInput.type = isPassword ? "text" : "password";
  const icon = togglePasswordBtn.querySelector("i");
  if (icon) {
    icon.className = isPassword ? "fas fa-eye-slash" : "fas fa-eye";
  }
});

onAuthStateChanged(auth, async (user) => {
  if (!user || isSigningIn) {
    showStatus("");
    return;
  }
  showStatus("Active session detected. Verifying admin authorization...");
  try {
    const authorized = await verifyAdminAllowance(user);
    if (authorized) {
      window.location.replace("admin.html");
      return;
    }
    await signOut(auth);
    showStatus("");
    showError("Access denied. This Firebase user UID is not in the /admins allowlist.");
  } catch (err) {
    await signOut(auth).catch(() => {});
    showStatus("");
    showError(formatAuthError(err));
  }
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  clearError();

  const email = emailInput.value.trim();
  const password = passwordInput.value;

  if (!email || !password) {
    showError("Both email and password are required.");
    return;
  }

  isSigningIn = true;
  setLoading(true);

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    const authorized = await verifyAdminAllowance(cred.user);

    if (!authorized) {
      await signOut(auth);
      showError("Access denied. Your Firebase UID is not authorized in /admins.");
      return;
    }

    window.location.replace("admin.html");
  } catch (err) {
    await signOut(auth).catch(() => {});
    showError(formatAuthError(err));
  } finally {
    isSigningIn = false;
    setLoading(false);
  }
});
