import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { doc, getDocFromServer, getFirestore } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

export const EXPECTED_PROJECT_ID = "codewithgaliv";

export const firebaseConfig = {
  apiKey: "AIzaSyBoOTvYJ8dXaUCcNnJ8CKNQfdpqrOLJHBg",
  authDomain: "codewithgaliv.firebaseapp.com",
  projectId: "codewithgaliv",
  storageBucket: "codewithgaliv.firebasestorage.app",
  messagingSenderId: "358000746520",
  appId: "1:358000746520:web:3ff244ed23f75a91a5a36d",
  measurementId: "G-8KC9SCCE1S"
};

export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export async function verifyAdminAuthorization(user) {
  const authProjectId = auth?.app?.options?.projectId || null;
  const firestoreProjectId = db?.app?.options?.projectId || null;
  const databaseId = db?._databaseId?.database || "(default)";
  const uid = typeof user?.uid === "string" ? user.uid : "";
  const documentPath = uid ? `admins/${uid}` : null;

  const diagnostics = {
    projectId: firestoreProjectId,
    authProjectId,
    databaseId,
    uid: uid || null,
    documentPath,
    exists: false,
    role: null,
    roleType: null,
    reason: null
  };

  if (!uid) {
    diagnostics.reason = "unauthenticated";
    console.warn("[AdminAuth] Authorization check failed:", diagnostics);
    return { authorized: false, reason: "unauthenticated", diagnostics };
  }

  if (
    authProjectId !== EXPECTED_PROJECT_ID ||
    firestoreProjectId !== EXPECTED_PROJECT_ID ||
    auth.app !== db.app
  ) {
    diagnostics.reason = "project-mismatch";
    console.error("[AdminAuth] Firebase project mismatch detected:", diagnostics);
    return { authorized: false, reason: "project-mismatch", diagnostics };
  }

  try {
    // Ensure fresh Auth ID token is ready and bypass local Firestore cache.
    await user.getIdToken();
    const adminRef = doc(db, "admins", uid);
    const adminSnap = await getDocFromServer(adminRef);

    diagnostics.exists = adminSnap.exists();
    if (!adminSnap.exists()) {
      diagnostics.reason = "missing-admin-doc";
      console.warn("[AdminAuth] Admin document not found:", diagnostics);
      return { authorized: false, reason: "missing-admin-doc", diagnostics };
    }

    const data = adminSnap.data();
    const roleValue = data?.role;
    diagnostics.role = typeof roleValue === "string" ? roleValue : null;
    diagnostics.roleType = roleValue === undefined ? "undefined" : typeof roleValue;

    if (roleValue !== "admin") {
      diagnostics.reason = "invalid-role";
      console.warn("[AdminAuth] Invalid admin role value:", diagnostics);
      return { authorized: false, reason: "invalid-role", diagnostics };
    }

    diagnostics.reason = "authorized";
    console.info("[AdminAuth] Admin authorization verified:", diagnostics);
    return { authorized: true, reason: "authorized", diagnostics };
  } catch (err) {
    const code = err?.code || "";
    if (code === "permission-denied") {
      diagnostics.reason = "permission-denied";
      console.error("[AdminAuth] Firestore permission-denied:", { ...diagnostics, errorCode: code });
      return { authorized: false, reason: "permission-denied", errorCode: code, diagnostics };
    }
    if (code === "unavailable" || code === "deadline-exceeded" || code === "failed-precondition") {
      diagnostics.reason = "unavailable";
      console.error("[AdminAuth] Firestore service unavailable:", { ...diagnostics, errorCode: code });
      return { authorized: false, reason: "unavailable", errorCode: code, diagnostics };
    }
    diagnostics.reason = "firestore-error";
    console.error("[AdminAuth] Unexpected Firestore check error:", { ...diagnostics, errorCode: code || "unknown" });
    return { authorized: false, reason: "firestore-error", errorCode: code, diagnostics };
  }
}
