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
  
  if (exitButton) {
    exitButton.addEventListener('click', () => {
      const user = auth.currentUser;
      if (user) {
        window.location.href = '../../LandingPage-loggedin.html';
      } else {
        window.location.href = '../../index.html';
      }
    });
  }
  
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
        showError('password', 'Please enter your password.');
        return false;
      }
      
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
      if (!emailRegex.test(email)) {
        showError('email', 'Please enter a valid email address (e.g., yourname@example.com)');
        return false;
      }
      
      if (email.includes('@gmail.con') || email.includes('@gmail.cm') || 
          email.includes('@yahoo.con') || email.includes('@hotmail.con')) {
        showError('email', 'Did you mean ' + email.replace(/\.(con|cm)$/, '.com') + '?');
        return false;
      }
      
      const loading = showLoading(true);
      
      try {
        // Check if email exists first
        const emailExists = await checkEmailExists(email);
        if (!emailExists) {
          showError('email', 'No account found with this email address. Please check your email or sign up for an account.');
          showLoading(false);
          return;
        }

        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;
        
        failedAttempts = 0;
        isAccountLocked = false;
        
        if (loading && loading.updateMessage) {
          loading.updateMessage('Verifying account...');
        }
        
        // Check status in students/faculty
        let docRef = doc(db, 'students', user.uid);
        let docSnap = await getDoc(docRef);
        let userType = 'student';
        if (!docSnap.exists()) {
          docRef = doc(db, 'faculty', user.uid);
          docSnap = await getDoc(docRef);
          userType = 'faculty';
        }
        if (!docSnap.exists()) {
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for students and faculty only.' };
        }
        const data = docSnap.data();
        if (data.status === 'pending') {
          sessionStorage.setItem('signup_uid', user.uid);
          window.location.href = '../../Student/SignUpPending/SignUpPending.html';
          return;
        } else if (data.status === 'confirmed') {
          // Redirect to profile
          if (userType === 'student') {
            window.location.href = '../../Student/StudentProfile/StudentProfile.html';
          } else {
            window.location.href = '../../Faculty/FacultyProfile/FacultyProfile.html';
          }
          return;
        } else {
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Your account status does not allow access.' };
        }
        
        sessionStorage.setItem('userLoggedIn', 'true');
        sessionStorage.setItem('userEmail', user.email);
        
        await showSuccess();
        
      } catch (error) {
        handleAuthError(error);
      } finally {
        if (!sessionStorage.getItem('userLoggedIn')) {
          showLoading(false);
        }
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
    if (!email || !password) {
      showError('form', 'Please enter your email and password to log in.');
      return false;
    }
    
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
      }, 15 * 60 * 1000);
    }
  }

  async function handleSuccessfulLogin(user) {
    try {
      const studentDoc = await getDoc(doc(db, 'students', user.uid));
      
      if (!studentDoc.exists()) {
        const facultyDoc = await getDoc(doc(db, 'faculty', user.uid));
        if (!facultyDoc.exists()) {
          await signOut(auth);
          throw { code: 'auth/not-authorized', message: 'Access Denied: This portal is for students and faculty only.' };
        }
      }
      
      sessionStorage.setItem('userLoggedIn', 'true');
      sessionStorage.setItem('userEmail', user.email);
      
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
    
    if (buttonText) buttonText.textContent = 'Logged in successfully!';
    
    localStorage.setItem('userAuthenticated', 'true');
    sessionStorage.setItem('userLoggedIn', 'true');
    
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    const redirectUrl = loginForm.getAttribute('data-redirect') || '../../LandingPage-loggedin.html';
    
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

  function clearErrors() {
    [emailInput, passwordInput].forEach(field => {
      if (field) field.classList.remove('input-error');
    });
    
    if (emailError) emailError.textContent = '';
    if (passwordError) passwordError.textContent = '';
  }
});