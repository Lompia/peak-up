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
  const exitButton = document.getElementById('exitButton');
  
  // Handle exit button click based on auth state
  if (exitButton) {
    exitButton.addEventListener('click', () => {
      // Check if user is logged in
      const user = auth.currentUser;
      if (user) {
        // If logged in, go to logged-in landing page
        window.location.href = '../../LandingPage-loggedin.html';
      } else {
        // If not logged in, go to regular landing page
        window.location.href = '../../LandingPage.html';
      }
    });
  }
  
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
      
      console.log('Login form submitted');
    
      if (!validateForm(email, password)) {
        console.log('Form validation failed');
        return;
      }
    
      showLoading(true);
      console.log('Attempting Firebase authentication...');
      
      try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        console.log('Authentication successful for user:', userCredential.user.email);
        showSuccess();
      } catch (error) {
        console.error('Authentication error:', error);
        showLoading(false);
        handleAuthError(error);
      }
    });
  }

  // We'll handle auth state changes globally, not in this handler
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
    }
    // All email domains are allowed (gmail.com, yahoo.com, etc.)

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
    
    // Get redirect URL from form data attribute
    const redirectUrl = loginForm.getAttribute('data-redirect') || '../../LandingPage-loggedin.html';
    console.log('Login successful, preparing redirection to:', redirectUrl);
    
    // Store authentication state
    localStorage.setItem('userAuthenticated', 'true');
    sessionStorage.setItem('userLoggedIn', 'true');
    
    // Force immediate redirect using both methods for redundancy
    setTimeout(() => {
      console.log('Executing redirect now...');
      try {
        // Log details for debugging
        console.log('Current location:', window.location.href);
        console.log('Target location:', redirectUrl);
        
        // First attempt: direct assignment
        window.location.href = redirectUrl;
        
        // Second attempt: use replace (cleaner history)
        setTimeout(() => {
          window.location.replace(redirectUrl);
        }, 100);
        
        // Last resort: if both fail after a delay, use direct assignment with random param to avoid caching
        setTimeout(() => {
          const cacheBuster = '?nocache=' + new Date().getTime();
          window.location.href = redirectUrl + cacheBuster;
        }, 300);
      } catch (e) {
        console.error('Error during redirect:', e);
        alert('Redirect failed. Please navigate to the homepage manually.');
      }
    }, 1500);
  }

  function showError(field, message) {
    const fieldElement = field === 'email' ? emailInput : passwordInput;
    const errorElement = field === 'email' ? emailError : passwordError;
    
    if (fieldElement) fieldElement.classList.add('input-error');
    if (errorElement) errorElement.textContent = message;
    
    // Only show password errors in the main error element, not email errors
    if (errorMessage && field === 'password') {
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