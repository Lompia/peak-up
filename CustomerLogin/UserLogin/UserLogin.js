import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

document.addEventListener('DOMContentLoaded', function() {

  const loginForm = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle?.querySelector('i');
  const loginButton = document.querySelector('.login-button');
  const errorMessage = document.getElementById('error-message');
  
  const emailGroup = emailInput?.parentElement;
  const passwordGroup = passwordInput?.parentElement?.parentElement;
  
  const emailError = document.getElementById('email-error') || document.createElement('div');
  emailError.className = 'error-message';
  emailError.id = 'email-error';
  if (!document.getElementById('email-error') && emailGroup) {
    emailGroup.appendChild(emailError);
  }
  
  const passwordError = document.getElementById('password-error') || document.createElement('div');
  passwordError.className = 'error-message';
  passwordError.id = 'password-error';
  if (!document.getElementById('password-error') && passwordGroup) {
    const forgotPassword = passwordGroup.querySelector('.forgot-password');
    if (forgotPassword) {
      passwordGroup.insertBefore(passwordError, forgotPassword);
    } else {
      passwordGroup.appendChild(passwordError);
    }
  }

  if (passwordToggle && passwordIcon) {
    passwordToggle.addEventListener('click', function() {
      if (passwordInput.type === 'password') {
        passwordInput.type = 'text';
        passwordIcon.classList.replace('fa-eye-slash', 'fa-eye');
      } else {
        passwordInput.type = 'password';
        passwordIcon.classList.replace('fa-eye', 'fa-eye-slash');
      }
    });
  }

  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      clearErrors();
      
      const email = emailInput.value.trim();
      const password = passwordInput.value;
    
      if (!validateForm(email, password)) return;
    
      showLoading(true);
      
      try {
        await signInWithEmailAndPassword(auth, email, password);
        showSuccess();
      } catch (error) {
        showLoading(false);
        handleAuthError(error);
      }
    });
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log("User is logged in:", user.email);
    } else {
      console.log("User is logged out");
    }
  });

  function validateForm(email, password) {
    let isValid = true;

    if (!email) {
      showError('email', 'Please enter your email');
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('email', 'Please enter a valid email');
      isValid = false;
    } else if (!email.endsWith('@email.com') && !email.endsWith('@gmail.com')) {
      showError('email', 'Only @email.com and @gmail.com allowed');
      isValid = false;
    }

    if (!password) {
      showError('password', 'Please enter your password');
      isValid = false;
    } else if (password.length < 6) {
      showError('password', 'Password must be at least 6 characters');
      isValid = false;
    }

    return isValid;
  }

  function handleAuthError(error) {
    switch (error.code) {
      case 'auth/invalid-email':
        showError('email', 'Invalid email address');
        break;
      case 'auth/user-not-found':
        showError('email', 'No account found with this email');
        break;
      case 'auth/wrong-password':
        showError('password', 'Incorrect password');
        break;
      case 'auth/too-many-requests':
        showError('password', 'Too many attempts. Try again later');
        break;
      default:
        showError('email', 'Login failed. Please try again');
        console.error('Authentication error:', error);
    }
  }

  function showLoading(show) {
    if (!loginButton) return;
    
    if (show) {
      loginButton.innerHTML = '<span class="loading-spinner"></span> Logging in...';
      loginButton.disabled = true;
    } else {
      loginButton.textContent = 'Log In';
      loginButton.disabled = false;
    }
  }

  function showSuccess() {
    if (errorMessage) {
      errorMessage.textContent = 'Login successful!';
      errorMessage.style.color = 'green';
    }
    setTimeout(() => {
      window.location.href = '../../LandingPage.html';
    }, 1500);
  }

  function showError(field, message) {
    const fieldElement = field === 'email' ? emailInput : passwordInput;
    const errorElement = field === 'email' ? emailError : passwordError;
    
    if (fieldElement) fieldElement.classList.add('input-error');
    if (errorElement) errorElement.textContent = message;
    if (errorMessage) {
      errorMessage.textContent = message;
      errorMessage.style.color = 'red';
    }
  }

  function clearErrors() {
    [emailInput, passwordInput].forEach(field => {
      if (field) field.classList.remove('input-error');
    });
    
    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';
    if (errorMessage) errorMessage.textContent = '';
  }
});