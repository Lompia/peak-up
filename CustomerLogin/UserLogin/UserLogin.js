//UserLogin.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  fetchSignInMethodsForEmail
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc 
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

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
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', function() {

  const loginForm = document.getElementById('loginForm');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle?.querySelector('i');
  const loginButton = document.querySelector('.login-button');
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
  
  // Handle forgot password link
  const forgotPasswordLink = document.querySelector('.forgot-password');
  if (forgotPasswordLink) {
    forgotPasswordLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = 'password-reset.html';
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

  let failedAttempts = 0;
  let isAccountLocked = false;
  const MAX_ATTEMPTS = 5;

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
        showError('password', 'Please enter your password.');
        return false;
      }
      
      // Enhanced email format validation
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(email)) {
        showError('email', 'Please enter a valid email address (e.g., yourname@example.com)');
        return false;
      }
      
      // Check for common typos in email
      if (email.includes('@gmail.con') || email.includes('@gmail.cm') || 
          email.includes('@yahoo.con') || email.includes('@hotmail.con')) {
        showError('email', 'Did you mean ' + email.replace(/\.(con|cm)$/, '.com') + '?');
        return false;
      }
      
      const loading = showLoading(true);
      
      try {
        // First verify email format
        if (!validateEmail(email)) {
          showError('email', 'Please enter a valid email address (e.g., yourname@example.com)');
          showLoading(false);
          return;
        }
        
        // Try to sign in
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        // Reset failed attempts on successful login
        failedAttempts = 0;
        isAccountLocked = false;
        
        // Update loading message
        if (loading && loading.updateMessage) {
          loading.updateMessage('Verifying account...');
        }
        
        // Check if the user exists in the students collection
        const studentDoc = await getDoc(doc(db, 'students', user.uid));
        
        // If user is not a student, check if they're faculty
        if (!studentDoc.exists()) {
          const facultyDoc = await getDoc(doc(db, 'faculty', user.uid));
          if (!facultyDoc.exists()) {
            // If not in either collection, sign them out and show error
            await signOut(auth);
            throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for students and faculty only.' };
          }
        }
        
        // Store login state
        sessionStorage.setItem('userLoggedIn', 'true');
        sessionStorage.setItem('userEmail', user.email);
        
        // Show success and redirect
        await showSuccess();
        
      } catch (error) {
        // Handle specific authentication errors
        handleAuthError(error);
      } finally {
        // Only reset loading state if we're not showing success
        if (!sessionStorage.getItem('userLoggedIn')) {
          showLoading(false);
        }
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
    // Check for empty fields
    if (!email || !password) {
      showError('form', 'Please enter your email and password to log in.');
      return false;
    }
    
    // Basic email format validation
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showError('email', 'Please enter a valid email address.');
      return false;
    }
    
    return true;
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

  async function handleSuccessfulLogin(user) {
    try {
      // Check if the user exists in the students collection
      const studentDoc = await getDoc(doc(db, 'students', user.uid));
      
      // If user is not a student, check if they're faculty
      if (!studentDoc.exists()) {
        const facultyDoc = await getDoc(doc(db, 'faculty', user.uid));
        if (!facultyDoc.exists()) {
          // If not in either collection, sign them out and show error
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for students and faculty only.' };
        }
      }
      
      // Store login state
      sessionStorage.setItem('userLoggedIn', 'true');
      sessionStorage.setItem('userEmail', user.email);
      
      // Show success state and redirect
      showSuccess();
      return true;
    } catch (error) {
      console.error('Login processing error:', error);
      handleAuthError(error);
      return false;
    } finally {
      showLoading(false);
    }
  }
  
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
    if (passwordError) passwordError.textContent = '';
    
    // Handle Firebase authentication errors
    switch (error.code) {
      case 'auth/user-not-found':
        // Don't reveal that the email doesn't exist (security best practice)
        errorMessage = 'The email or password you entered is incorrect.';
        errorField = 'form';
        // Don't increment failed attempts for non-existent emails to prevent account enumeration
        failedAttempts = Math.max(0, failedAttempts - 0.5);
        break;
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        // If we get here, the email format was already validated
        errorMessage = 'The password you entered is incorrect.';
        errorField = 'password';
        
        // Only increment failed attempts for password errors
        incrementFailedAttempts();
        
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
    
    showLoading(false);
  }

  function showLoading(show, message = 'Logging in...') {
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

  async function showSuccess() {
    const buttonText = loginButton.querySelector('.button-text');
    const spinner = loginButton.querySelector('.spinner');
    
    if (spinner) {
      // Replace spinner with checkmark
      spinner.innerHTML = `
        <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle class="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
          <path class="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
      `;
      spinner.classList.add('checkmark-container');
    }
    
    if (buttonText) buttonText.textContent = 'Logged in successfully!';
    
    // Store authentication state
    localStorage.setItem('userAuthenticated', 'true');
    sessionStorage.setItem('userLoggedIn', 'true');
    
    // Wait for 1.5 seconds before redirect
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Get redirect URL from form data attribute
    const redirectUrl = loginForm.getAttribute('data-redirect') || '../../LandingPage-loggedin.html';
    
    // Redirect
    window.location.href = redirectUrl;
  }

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

  function clearErrors() {
    [emailInput, passwordInput].forEach(field => {
      if (field) field.classList.remove('input-error');
    });
    
    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';
  }
});