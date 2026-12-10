import { initializeApp, getApps, getApp } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.4.0/firebase-firestore.js";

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
