import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { auth, verifyAdminAuthorization } from "./firebase-config.js?v=3";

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

function formatAuthorizationFailure(result) {
  const uid = result?.diagnostics?.uid || "unknown";
  const path = result?.diagnostics?.documentPath || `admins/${uid}`;
  const projectId = result?.diagnostics?.projectId || "unknown";

  switch (result?.reason) {
    case "permission-denied":
      return `Firestore permission denied while reading ${path} in project ${projectId}. Verify firestore.rules is deployed and allows signed-in users to read their own /admins/{uid} document.`;
    case "missing-admin-doc":
      return `Access denied. Authenticated UID "${uid}" has no document at ${path} in project ${projectId} (database: ${result?.diagnostics?.databaseId || "(default)"}). Check that the Document ID matches this exact UID.`;
    case "invalid-role": {
      const actualRole = result?.diagnostics?.role !== null
        ? `"${result.diagnostics.role}"`
        : result?.diagnostics?.roleType || "missing";
      return `Access denied. Document ${path} exists, but its "role" field is ${actualRole} instead of exact string "admin".`;
    }
    case "project-mismatch":
      return `Configuration error: Auth project (${result?.diagnostics?.authProjectId}) does not match Firestore project (${projectId}).`;
    case "unavailable":
      return "Cloud Firestore is unreachable or offline. Check your internet connection and try again.";
    case "firestore-error":
      return `Could not verify ${path} in Firestore (${result?.errorCode || "unknown error"}).`;
    default:
      return `Access denied (${result?.reason || "unauthorized"}). Your account is not authorized for administrative operations.`;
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
  return "Sign-in failed. Please verify your Firebase credentials and configuration.";
}

const urlParams = new URLSearchParams(window.location.search);
const reasonParam = urlParams.get("reason");
if (reasonParam) {
  const reasonMessages = {
    "permission-denied": "Firestore permission denied while verifying admin access. Check deployed firestore.rules.",
    "missing-admin-doc": "Access denied. No matching /admins/{uid} document was found for your authenticated UID.",
    "invalid-role": "Access denied. Your /admins/{uid} document does not have role == \"admin\".",
    "project-mismatch": "Configuration error: Auth and Firestore Firebase project IDs do not match.",
    "unavailable": "Unable to reach Cloud Firestore to verify your admin session. Please try again.",
    "firestore-error": "Unable to read /admins/{uid} from Firestore due to an unexpected database error.",
    "unauthenticated": "Please sign in with an authorized Firebase admin account.",
    "unauthorized": "Access denied. Your account is not authorized for administrative operations."
  };
  showError(reasonMessages[reasonParam] || reasonMessages.unauthorized);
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
    const authResult = await verifyAdminAuthorization(user);
    if (isSigningIn) return;
    if (authResult.authorized) {
      window.location.replace("admin.html");
      return;
    }
    await signOut(auth).catch(() => {});
    if (isSigningIn) return;
    showStatus("");
    showError(formatAuthorizationFailure(authResult));
  } catch (err) {
    if (isSigningIn) return;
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
    const authResult = await verifyAdminAuthorization(cred.user);

    if (!authResult.authorized) {
      await signOut(auth).catch(() => {});
      showError(formatAuthorizationFailure(authResult));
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
