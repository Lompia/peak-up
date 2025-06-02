import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { 
  getAuth, 
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  fetchSignInMethodsForEmail,
  sendPasswordResetEmail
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
  let failedAttempts = 0;
  const MAX_ATTEMPTS = 3;
  let isAccountLocked = false;
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle?.querySelector('i');
  const loginForm = document.querySelector('.login-form');
  const emailInput = document.getElementById('email');
  const loginButton = document.querySelector('.login-button');
  
  const emailGroup = emailInput?.parentElement;
  const passwordGroup = document.querySelector('.password-container')?.parentElement;
  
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
  
      if (isAccountLocked) {
        showError('form', 'Your account is temporarily locked. Please try again later.');
        return;
      }
  
      clearErrors();
      
      const email = emailInput.value.trim();
      const password = passwordInput.value;
  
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

      if (!validateEmail(email)) {
        showError('email', 'Please enter a valid email address (e.g., yourname@example.com)');
        return;
      }
      
      if (isAccountLocked) {
        showError('password', 'Account is temporarily locked. Please try again later.');
        return;
      }
      
      const loading = setLoading(true, 'Logging in...');
      
      try {
        // Check if email exists first
        const emailExists = await checkEmailExists(email);
        if (!emailExists) {
          showError('email', 'No account found with this email address. Please check your email or sign up for an account.');
          setLoading(false);
          return;
        }

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        failedAttempts = 0;
        isAccountLocked = false;
        
        loading.updateMessage('Verifying vendor account...');
        
        await new Promise(resolve => setTimeout(resolve, 1000));
        
        const vendorDoc = await getDoc(doc(db, 'vendors', user.uid));
        if (!vendorDoc.exists()) {
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for vendors only.' };
        }
        
        sessionStorage.setItem('vendorLoggedIn', 'true');
        sessionStorage.setItem('vendorEmail', user.email);
        
        await showSuccess();
        
      } catch (error) {
        console.error('Login error:', error);
        setLoading(false);
        handleAuthError(error);
      }
    });
  }
  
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
      }, 15 * 60 * 1000); 
    }
  }

  function handleAuthError(error) {
    console.error('Auth error:', error);

    let errorMessage = 'An error occurred during login.';
    let errorField = 'form';
    
    switch (error.code) {
      case 'auth/invalid-email':
        errorMessage = 'Please enter a valid email address.';
        errorField = 'email';
        break;
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email address. Please check your email or sign up for an account.';
        errorField = 'email';
        break;
      case 'auth/wrong-password':
      case 'auth/invalid-credential':
        errorMessage = 'Incorrect password. Please try again.';
        errorField = 'password';
        incrementFailedAttempts();
        const remainingAttempts = MAX_ATTEMPTS - failedAttempts;
        if (remainingAttempts > 0) {
          errorMessage += ` (${remainingAttempts} ${remainingAttempts === 1 ? 'attempt' : 'attempts'} remaining)`;
        }
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Too many failed attempts. Please try again later.';
        errorField = 'form';
        isAccountLocked = true;
        break;
      case 'auth/network-request-failed':
        errorMessage = 'Network error. Please check your internet connection.';
        errorField = 'form';
        break;
      case 'auth/not-authorized':
        errorMessage = error.message;
        errorField = 'form';
        break;
      default:
        errorMessage = 'An error occurred. Please try again.';
        errorField = 'form';
    }
    
    showError(errorField, errorMessage);
    
    setLoading(false);
    
    if (isAccountLocked) {
      loginButton.disabled = true;
      emailInput.disabled = true;
      passwordInput.disabled = true;
   
      setTimeout(() => {
        loginButton.disabled = false;
        emailInput.disabled = false;
        passwordInput.disabled = false;
        clearErrors();
      }, 15 * 60 * 1000); 
    }
  }
  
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
      spinner.innerHTML = `
        <svg class="checkmark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 52 52">
          <circle class="checkmark__circle" cx="26" cy="26" r="25" fill="none"/>
          <path class="checkmark__check" fill="none" d="M14.1 27.2l7.1 7.2 16.7-16.8"/>
        </svg>
      `;
      spinner.classList.add('checkmark-container');
    }
    
    if (buttonText) buttonText.textContent = 'Logged in successfully';
    
    localStorage.setItem('vendorAuthenticated', 'true');
    sessionStorage.setItem('vendorLoggedIn', 'true');
  
    await new Promise(resolve => setTimeout(resolve, 1500));
  
    // Redirect to vendor landing page after successful login
    window.location.href = '../../LandingPage-loggedinvendor.html';
  }
  
  function showError(field, message, type = 'error') {
    let fieldElement, errorElement;
    
    if (field === 'email') {
      fieldElement = emailInput;
      errorElement = emailError;
    } else if (field === 'password') {
      fieldElement = passwordInput;
      errorElement = passwordError;
    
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
      if (type === 'info') {
        setTimeout(() => {
          errorElement.style.display = 'none';
        }, 5000);
      }
    }
  }
  
  function clearFieldError(field) {
    if (field === 'email' && emailInput) {
      emailInput.classList.remove('input-error');
      if (emailError) emailError.textContent = '';
    } else if (field === 'password' && passwordInput) {
      passwordInput.classList.remove('input-error');
      if (passwordError) passwordError.textContent = '';
    }
  }
  
  function clearErrors() {
    clearFieldError('email');
    clearFieldError('password');
  }
  
  const signupLink = document.querySelector('.signup-link');
  signupLink.addEventListener('click', function(e) {
    e.preventDefault();
    console.log('Navigate to sign up page');
  });
  
  async function checkEmailExists(email) {
    try {
      const methods = await fetchSignInMethodsForEmail(auth, email);
      return methods && methods.length > 0;
    } catch (error) {
      console.error('Error checking email:', error);
      return true; 
    }
  }

  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
  }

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
        showError('form', 'If this email is registered, you will receive a password reset link shortly.', 'info');
      } finally {
        setLoading(false);
      }
    });
  }
});
