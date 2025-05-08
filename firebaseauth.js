import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, setDoc, doc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth();
const db = getFirestore();

function showError(elementId, message) {
  const el = document.getElementById(elementId);
  el.textContent = message;
  el.style.display = "block";
}

document.getElementById('studentSignupForm').addEventListener('submit', async (event) => {
  event.preventDefault();

  const email = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const confirmPassword = document.getElementById('confirm-password').value;

  if (password !== confirmPassword) {
    showError("password-match-error", "Passwords do not match.");
    return;
  }

  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    const form = document.getElementById('studentSignupForm');
    const inputs = form.querySelectorAll('input, select');
    const userData = { email };

    inputs.forEach(input => {
      if (input.id !== 'email' && input.id !== 'password' && input.id !== 'confirm-password') {
        userData[input.placeholder.replace(/\s+\*?$/, '')] = input.value.trim();
      }
    });

    await setDoc(doc(db, "students", user.uid), userData);
    alert("Account created successfully!");

    window.location.href = 'DocumentSubStudent.html';

  } catch (error) {
    if (error.code === 'auth/email-already-in-use') {
      showError("email-error", "Email address already in use.");
    } else {
      alert("Error creating account: " + error.message);
    }
  }
});
