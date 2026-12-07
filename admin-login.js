import { initializeApp } from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";

import {
  getAuth,
  signInWithEmailAndPassword
} from
  "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import { firebaseConfig } from "./firebase-config.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const loginForm = document.getElementById("admin-login-form");
const message = document.getElementById("login-message");

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const email = document.getElementById("admin-email").value.trim();
  const password = document.getElementById("admin-password").value;

  message.style.color = "#005B63";
  message.textContent = "Signing in securely...";

  try {
    const userCredential = await signInWithEmailAndPassword(
      auth,
      email,
      password
    );

    const idToken = await userCredential.user.getIdToken();

    const response = await fetch(
      "https://thrive-booking-backend.onrender.com/api/admin/me",
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${idToken}`
        }
      }
    );

    const result = await response.json();

    if (!response.ok) {
      await auth.signOut();
      throw new Error(
        result.message || "Administrator access denied."
      );
    }

    message.textContent = "Access verified. Opening dashboard...";

    window.location.href = "admin-dashboard.html";

  } catch (error) {
    console.error("Admin login error:", error);

    message.style.color = "#b42318";
    message.textContent =
      error.message ||
      "Login failed. Please check your email and password.";
  }
});
