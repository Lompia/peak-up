import { getAuth, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";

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
  const resetForm = document.getElementById('resetPasswordForm');
  const emailInput = document.getElementById('email');
  const resetButton = document.getElementById('resetButton');
  const successMessage = document.getElementById('successMessage');
  const emailError = document.getElementById('emailError');
  
  // Email validation
  function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    return emailRegex.test(email);
  }

  // Show error message
  function showError(field, message) {
    const errorElement = document.getElementById(`${field}Error`);
    if (errorElement) {
      errorElement.textContent = message;
      errorElement.style.display = 'block';
    }
  }

  // Clear error message
  function clearError(field) {
    const errorElement = document.getElementById(`${field}Error`);
    if (errorElement) {
      errorElement.textContent = '';
      errorElement.style.display = 'none';
    }
  }

  // Set loading state
  function setLoading(isLoading) {
    const buttonText = resetButton.querySelector('.button-text');
    const buttonLoader = resetButton.querySelector('.button-loader');
    
    if (isLoading) {
      resetButton.disabled = true;
      buttonText.style.visibility = 'hidden';
      buttonLoader.style.display = 'inline-block';
    } else {
      resetButton.disabled = false;
      buttonText.style.visibility = 'visible';
      buttonLoader.style.display = 'none';
    }
  }

  // Handle form submission
  if (resetForm) {
    resetForm.addEventListener('submit', async function(e) {
      e.preventDefault();
      
      const email = emailInput.value.trim();
      
      // Clear previous errors
      clearError('email');
      
      // Validate email
      if (!email) {
        showError('email', 'Please enter your email address');
        return;
      }
      
      if (!validateEmail(email)) {
        showError('email', 'Please enter a valid email address');
        return;
      }
      
      try {
        setLoading(true);
        
        // Send password reset email
        await sendPasswordResetEmail(auth, email);
        
        // Show success message
        resetForm.style.display = 'none';
        successMessage.style.display = 'block';
        
      } catch (error) {
        console.error('Password reset error:', error);
        
        // Don't reveal if email exists or not (security best practice)
        if (error.code === 'auth/user-not-found') {
          // Still show success message even if email doesn't exist (security best practice)
          resetForm.style.display = 'none';
          successMessage.style.display = 'block';
        } else if (error.code === 'auth/too-many-requests') {
          showError('email', 'Too many attempts. Please try again later.');
        } else {
          showError('email', 'An error occurred. Please try again later.');
        }
      } finally {
        setLoading(false);
      }
    });
  }
  
  // Clear error when typing
  if (emailInput) {
    emailInput.addEventListener('input', () => clearError('email'));
  }
});
