import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js";
import { 
  getAuth, 
  sendPasswordResetEmail,
  fetchSignInMethodsForEmail
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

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
  const resetForm = document.getElementById('resetForm');
  const emailInput = document.getElementById('email');
  const confirmEmailInput = document.getElementById('confirm-email');
  const submitButton = document.querySelector('.login-button');
  
  const emailError = document.getElementById('email-error');
  const confirmEmailError = document.getElementById('confirm-email-error');
  
  function showError(element, message) {
    if (element) {
      element.textContent = message;
      element.style.display = 'block';
    }
  }
  
  function clearErrors() {
    [emailError, confirmEmailError].forEach(error => {
      if (error) {
        error.textContent = '';
        error.style.display = 'none';
      }
    });
  }
  
  function showLoading(show) {
    if (!submitButton) return;
    
    const buttonText = submitButton.querySelector('.button-text');
    const loadingText = submitButton.querySelector('.loading-text');
    const successText = submitButton.querySelector('.success-text');
    
    if (show) {
      submitButton.disabled = true;
      submitButton.classList.add('loading');
      if (buttonText) buttonText.style.display = 'none';
      if (loadingText) loadingText.style.display = 'flex';
      if (successText) successText.style.display = 'none';
    } else {
      submitButton.disabled = false;
      submitButton.classList.remove('loading');
      if (buttonText) buttonText.style.display = 'block';
      if (loadingText) loadingText.style.display = 'none';
      if (successText) successText.style.display = 'none';
    }
  }
  
  function showSuccess() {
    if (!submitButton) return;
    
    const buttonText = submitButton.querySelector('.button-text');
    const loadingText = submitButton.querySelector('.loading-text');
    const successText = submitButton.querySelector('.success-text');
    
    submitButton.classList.remove('loading');
    submitButton.classList.add('success');
    
    if (buttonText) buttonText.style.display = 'none';
    if (loadingText) loadingText.style.display = 'none';
    if (successText) successText.style.display = 'flex';
  }
  
  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
  }
  
  async function checkEmailExists(email) {
    try {
      const methods = await fetchSignInMethodsForEmail(auth, email);
      return methods && methods.length > 0;
    } catch (error) {
      console.error('Error checking email:', error);
      return false;
    }
  }
  
  if (resetForm) {
    resetForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      clearErrors();
      
      const email = emailInput.value.trim();
      const confirmEmail = confirmEmailInput.value.trim();
      
      // Validate email format
      if (!validateEmail(email)) {
        showError(emailError, 'Please enter a valid email address.');
        return;
      }
      
      // Check if emails match
      if (email !== confirmEmail) {
        showError(confirmEmailError, 'Email addresses do not match.');
        return;
      }
      
      // Check if email exists in the system
      const emailExists = await checkEmailExists(email);
      if (!emailExists) {
        showError(emailError, 'No account found with this email address.');
        return;
      }
      
      showLoading(true);
      
      try {
        await sendPasswordResetEmail(auth, email);
        
        // Show success message
        showSuccess();
        
        // Clear form
        resetForm.reset();
        
        // Redirect to login page after 3 seconds
        setTimeout(() => {
          window.location.href = 'UserLogin.html';
        }, 3000);
        
      } catch (error) {
        console.error('Password reset error:', error);
        showError(emailError, 'Failed to send reset link. Please try again.');
        showLoading(false);
      }
    });
  }
  
  // Clear errors when user starts typing
  [emailInput, confirmEmailInput].forEach(input => {
    if (input) {
      input.addEventListener('input', () => {
        clearErrors();
      });
    }
  });
}); 