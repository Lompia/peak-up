import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, getDoc, doc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth();
const db = getFirestore();

document.addEventListener('DOMContentLoaded', function() {
  // Password toggle functionality
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle.querySelector('i');
  
  passwordToggle.addEventListener('click', function() {
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      passwordIcon.classList.remove('fa-eye-slash');
      passwordIcon.classList.add('fa-eye');
    } else {
      passwordInput.type = 'password';
      passwordIcon.classList.remove('fa-eye');
      passwordIcon.classList.add('fa-eye-slash');
    }
  });
  
  // Add error message elements after each input
  const emailGroup = document.getElementById('email').parentElement;
  const passwordGroup = document.querySelector('.password-container').parentElement;
  
  const emailError = document.createElement('div');
  emailError.className = 'error-message';
  emailError.id = 'email-error';
  emailGroup.appendChild(emailError);
  
  const passwordError = document.createElement('div');
  passwordError.className = 'error-message';
  passwordError.id = 'password-error';
  passwordGroup.insertBefore(passwordError, passwordGroup.querySelector('.forgot-password'));
  
  // Form submission with validation
  const loginForm = document.querySelector('.login-form');
  const emailInput = document.getElementById('email');
  const emailUnderline = emailInput.nextElementSibling;
  const passwordUnderline = document.querySelector('.password-container').nextElementSibling;
  const loginButton = document.querySelector('.login-button');
  const errorMessage = document.getElementById('error-message');
  
  loginForm.addEventListener('submit', async function(e) {
    e.preventDefault();
    
    // Clear previous error messages
    clearErrors();
    errorMessage.textContent = '';
    
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    let isValid = true;
    
    // Check if fields are empty
    if (email === '') {
      showError('email', 'Please enter your email');
      isValid = false;
    }
    
    if (password === '') {
      showError('password', 'Please enter your password');
      isValid = false;
    }
    
    if (isValid) {
      try {
        // Show loading state on button
        loginButton.disabled = true;
        loginButton.innerHTML = '<span class="spinner"></span> Logging in...';
        
        // Attempt to sign in with Firebase Auth
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Check if user is a vendor
        const vendorDoc = await getDoc(doc(db, "vendors", user.uid));
        
        if (vendorDoc.exists()) {
          // Show success message on button
          loginButton.innerHTML = '<span class="checkmark"><i class="fas fa-check"></i></span> Login successful!';
          
          // Save user info in localStorage to maintain session
          localStorage.setItem('currentUser', JSON.stringify({
            uid: user.uid,
            email: user.email,
            displayName: vendorDoc.data().name || user.email,
            userType: 'vendor'
          }));
          
          // Redirect after a short delay
          setTimeout(() => {
            window.location.href = '../../LandingPage-loggedin.html';
          }, 1000);
        } else {
          // Not a vendor account
          loginButton.disabled = false;
          loginButton.textContent = 'Log In';
          errorMessage.textContent = 'This account does not have vendor permissions. Please use a vendor account.';
        }
      } catch (error) {
        // Reset button state
        loginButton.disabled = false;
        loginButton.textContent = 'Log In';
        
        // Show error message
        console.error('Login error:', error);
        
        if (error.code === 'auth/invalid-credential' || error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
          errorMessage.textContent = 'Invalid email or password';
        } else {
          errorMessage.textContent = 'An error occurred. Please try again later.';
        }
      }
    }
  });
  
  // Clear errors when user starts typing
  emailInput.addEventListener('input', function() {
    clearFieldError('email');
  });
  
  passwordInput.addEventListener('input', function() {
    clearFieldError('password');
  });
  
  // Helper functions
  function showError(field, message) {
    if (field === 'email') {
      emailInput.classList.add('input-error');
      emailUnderline.classList.add('underline-error');
      document.getElementById('email-error').textContent = message;
    } else if (field === 'password') {
      passwordInput.classList.add('input-error');
      passwordUnderline.classList.add('underline-error');
      document.getElementById('password-error').textContent = message;
    }
  }
  
  function clearFieldError(field) {
    if (field === 'email') {
      emailInput.classList.remove('input-error');
      emailUnderline.classList.remove('underline-error');
      document.getElementById('email-error').textContent = '';
    } else if (field === 'password') {
      passwordInput.classList.remove('input-error');
      passwordUnderline.classList.remove('underline-error');
      document.getElementById('password-error').textContent = '';
    }
  }
  
  function clearErrors() {
    clearFieldError('email');
    clearFieldError('password');
    document.getElementById('error-message').textContent = '';
  }
  
  // Sign up link
  const signupLink = document.querySelector('.signup-link');
  signupLink.addEventListener('click', function(e) {
    e.preventDefault();
    console.log('Navigate to sign up page');
    // Add your navigation logic here
  });
  
  // Forgot password link
  const forgotLink = document.querySelector('.forgot-link');
  forgotLink.addEventListener('click', function(e) {
    e.preventDefault();
    console.log('Navigate to forgot password page');
    // Add your forgot password logic here

    
  });
});
document.addEventListener("DOMContentLoaded", function () {
  const loginForm = document.getElementById("loginForm");
  const emailInput = document.getElementById("email");
  const passwordInput = document.getElementById("password");
  const errorMessage = document.getElementById("error-message");

  loginForm.addEventListener("submit", function (e) {
    e.preventDefault(); // Prevent form from refreshing the page

    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();

    // Basic validation
    if (email === "" || password === "") {
      errorMessage.textContent = "Please enter both email and password.";
      errorMessage.style.color = "red";
      return;
    }

    // Optional: Add more validation here, like email format or password length

    // If valid, proceed to next tab/page
    errorMessage.textContent = ""; // Clear error message
    window.location.href = "../../LandingPage.html"; // Redirect to your next tab
  });
});



