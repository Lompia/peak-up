// Import the functions you need from the SDKs you need
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  fetchSignInMethodsForEmail,
  sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

// Your web app's Firebase configuration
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
const auth = getAuth(app);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', function() {
  // Track failed login attempts
  let failedAttempts = 0;
  const MAX_ATTEMPTS = 3;
  let isAccountLocked = false;
  // Password toggle functionality
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle?.querySelector('i');
  const loginForm = document.querySelector('.login-form');
  const emailInput = document.getElementById('email');
  const loginButton = document.querySelector('.login-button');
  
  // Add error message elements after each input
  const emailGroup = emailInput?.parentElement;
  const passwordGroup = document.querySelector('.password-container')?.parentElement;
  
  // Create error message elements if they don't exist
  let emailError = document.getElementById('email-error');
  if (!emailError && emailGroup) {
    emailError = document.createElement('div');
    emailError.className = 'error-message';
    emailError.id = 'email-error';
    emailGroup.appendChild(emailError);
  }
  
  let passwordError = document.getElementById('password-error');
  if (!passwordError && passwordGroup) {
    passwordError = document.createElement('div');
    passwordError.className = 'error-message';
    passwordError.id = 'password-error';
    const forgotPassword = passwordGroup.querySelector('.forgot-password');
    if (forgotPassword) {
      passwordGroup.insertBefore(passwordError, forgotPassword);
    } else {
      passwordGroup.appendChild(passwordError);
    }
  }
  
  // Password toggle functionality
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
  
  // Form submission with validation
  if (loginForm) {
    loginForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      // Check if account is locked
      if (isAccountLocked) {
        showError('form', 'Your account is temporarily locked. Please try again later.');
        return;
      }
      
      // Clear previous error messages
      clearErrors();
      
      const email = emailInput.value.trim();
      const password = passwordInput.value;
      
      // Check for empty fields
      if (!email && !password) {
        showError('form', 'Please enter your email and password to log in.');
        return false;
      }
      if (!email) {
        showError('email', 'Please enter your email address.');
        return false;
      }
      if (!password) {
        showError('password', 'Password is required');
        return;
      }
      
      // Check if account is locked
      if (isAccountLocked) {
        showError('password', 'Account is temporarily locked. Please try again later.');
        return;
      }
      
      // Start loading state
      const loading = setLoading(true, 'Logging in...');
      
      try {
        // Try to sign in
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Reset failed attempts on successful login
        failedAttempts = 0;
        isAccountLocked = false;
        
        // Update loading message to verifying state
        loading.updateMessage('Verifying vendor account...');
        
        // Add a small delay to show the verifying message
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        // Check if user is a vendor
        const vendorDoc = await getDoc(doc(db, 'vendors', user.uid));
        if (!vendorDoc.exists()) {
          // If not a vendor, sign them out and show error
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for vendors only.' };
        }
        
        // Store vendor login state
        sessionStorage.setItem('vendorLoggedIn', 'true');
        sessionStorage.setItem('vendorEmail', user.email);
        
        // Show success state and redirect
        await showSuccess();
        
      } catch (error) {
        console.error('Login error:', error);
        setLoading(false);
        handleAuthError(error);
      }
    });
  }
  
  // Clear errors when user starts typing
  if (emailInput) {
    emailInput.addEventListener('input', () => clearFieldError('email'));
  }
  
  if (passwordInput) {
    passwordInput.addEventListener('input', () => clearFieldError('password'));
  }
  
  function incrementFailedAttempts() {
    failedAttempts++;
    if (failedAttempts >= MAX_ATTEMPTS) {
      isAccountLocked = true;
      setTimeout(() => {
        isAccountLocked = false;
        failedAttempts = 0;
        clearErrors();
      }, 15 * 60 * 1000); // 15 minutes lockout
    }
  }

  // Handle authentication errors
  function handleAuthError(error) {
    console.error('Auth error:', error);
    
    // Handle custom authorization error
    if (error.code === 'auth/not-authorized') {
      showError('form', error.message);
      return;
    }
    
    let errorMessage = 'The email or password you entered is incorrect.';
    let errorField = 'form';
    
    // Clear any previous password errors
    clearFieldError('password');
    
    // Track failed attempts for non-email errors
    if (error.code !== 'auth/user-not-found') {
      incrementFailedAttempts();
    }
    
    // Handle Firebase authentication errors
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'We couldn\'t find an account with this email address. Please check your email or sign up for an account.';
        errorField = 'email';
        // Don't increment failed attempts for non-existent accounts to prevent email enumeration
        failedAttempts = Math.max(0, failedAttempts - 0.5);
        break;
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        // If we get here, the email format was already validated
        errorMessage = 'The email or password you entered is incorrect.';
        errorField = 'password';
        
        // Show remaining attempts
        const remainingAttempts = MAX_ATTEMPTS - failedAttempts;
        if (remainingAttempts > 0) {
          errorMessage += ` (${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining)`;
        } else {
          errorMessage = 'Your account is temporarily locked due to multiple failed attempts.';
          isAccountLocked = true;
        }
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Your account is temporarily locked due to multiple failed attempts. Please try again later.';
        isAccountLocked = true;
        break;
      case 'auth/network-request-failed':
        errorMessage = 'Unable to log in. Please check your internet connection.';
        break;
      default:
        console.error('Authentication error:', error);
    }
    
    showError(errorField, errorMessage);
    
    // Set loading state for the login button
    setLoading(false);
    
    // Disable form if account is locked
    if (isAccountLocked) {
      loginButton.disabled = true;
      emailInput.disabled = true;
      passwordInput.disabled = true;
      
      // Re-enable after lockout period
      setTimeout(() => {
        loginButton.disabled = false;
        emailInput.disabled = false;
        passwordInput.disabled = false;
        clearErrors();
      }, 15 * 60 * 1000); // 15 minutes lockout
    }
  }
  
  // Set loading state for the login button
  function setLoading(show, message = 'Logging in...') {
    if (!loginButton) return;
    
    const buttonText = loginButton.querySelector('.button-text');
    const spinner = loginButton.querySelector('.spinner');
    
    if (show) {
      loginButton.disabled = true;
      loginButton.classList.add('loading');
      if (buttonText) buttonText.textContent = message;
      if (spinner) spinner.style.display = 'inline-block';
    } else {
      loginButton.disabled = false;
      loginButton.classList.remove('loading');
      if (buttonText) buttonText.textContent = 'Log in';
      if (spinner) spinner.style.display = 'none';
    }
    
    // Return a function to update the loading message
    return {
      updateMessage: (newMessage) => {
        if (buttonText) buttonText.textContent = newMessage;
      }
    };
  }
  
  // Show success state with checkmark and redirect
  async function showSuccess() {
    const buttonText = loginButton.querySelector('.button-text');
    const spinner = loginButton.querySelector('.spinner');
    
    // Replace spinner with checkmark
    if (spinner) {
      spinner.innerHTML = `
        <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle class="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
          <path class="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
      `;
      spinner.classList.add('checkmark-container');
    }
    
    // Update button text
    if (buttonText) buttonText.textContent = 'Logged in successfully';
    
    // Store authentication state
    localStorage.setItem('vendorAuthenticated', 'true');
    sessionStorage.setItem('vendorLoggedIn', 'true');
    
    // Wait for 1.5 seconds before redirect
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Redirect to landing page for logged in users
    window.location.href = '../../LandingPage-loggedin.html';
  }
  
  // Show error message for a specific field
  function showError(field, message, type = 'error') {
    let fieldElement, errorElement;
    
    if (field === 'email') {
      fieldElement = emailInput;
      errorElement = emailError;
    } else if (field === 'password') {
      fieldElement = passwordInput;
      errorElement = passwordError;
      
      // Ensure password error appears below the password field
      if (passwordGroup && !passwordGroup.contains(errorElement)) {
        passwordGroup.appendChild(errorElement);
      }
    } else if (field === 'form') {
      errorElement = document.querySelector('.form-error');
      if (!errorElement) {
        errorElement = document.createElement('div');
        errorElement.className = 'form-error';
        loginForm?.insertBefore(errorElement, loginForm.firstChild);
      }
    }
    
    if (fieldElement) fieldElement.classList.add('input-error');
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.className = `error-message ${type}`;
      errorElement.style.display = 'block';
      errorElement.style.marginTop = '5px';
      
      // Auto-hide info messages after 5 seconds
      if (type === 'info') {
        setTimeout(() => {
          errorElement.style.display = 'none';
        }, 5000);
      }
    }
  }
  
  // Clear error for a specific field
  function clearFieldError(field) {
    if (field === 'email' && emailInput) {
      emailInput.classList.remove('input-error');
      if (emailError) emailError.textContent = '';
    } else if (field === 'password' && passwordInput) {
      passwordInput.classList.remove('input-error');
      if (passwordError) passwordError.textContent = '';
    }
  }
  
  // Clear all errors
  function clearErrors() {
    clearFieldError('email');
    clearFieldError('password');
  }
  
  // Sign up link
  const signupLink = document.querySelector('.signup-link');
  signupLink.addEventListener('click', function(e) {
    e.preventDefault();
    console.log('Navigate to sign up page');
    // Add your navigation logic here
  });
  
  // Check if email exists in the database
  async function checkEmailExists(email) {
    try {
      const methods = await fetchSignInMethodsForEmail(auth, email);
      return methods && methods.length > 0;
    } catch (error) {
      console.error('Error checking email:', error);
      // Don't show error to user to prevent email enumeration
      return true; // Return true to prevent revealing if email exists
    }
  }

  // Validate email format
  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
  }

  // Handle forgot password link
  const forgotLink = document.querySelector('.forgot-link');
  if (forgotLink) {
    forgotLink.addEventListener('click', async function(e) {
      e.preventDefault();
      const email = emailInput.value.trim();
      
      if (!email) {
        showError('email', 'Please enter your email address to reset your password.');
        return;
      }
      
      if (!validateEmail(email)) {
        showError('email', 'Please enter a valid email address.');
        return;
      }
      
      try {
        setLoading(true);
        await sendPasswordResetEmail(auth, email);
        showError('form', 'If this email is registered, you will receive a password reset link shortly.', 'info');
      } catch (error) {
        console.error('Password reset error:', error);
        // Don't reveal if email exists or not (security best practice)
        showError('form', 'If this email is registered, you will receive a password reset link shortly.', 'info');
      } finally {
        setLoading(false);
      }
    });
  }
});
