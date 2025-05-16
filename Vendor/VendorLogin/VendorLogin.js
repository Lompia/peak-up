document.addEventListener('DOMContentLoaded', function() {
  // Password toggle functionality
  const passwordInput = document.getElementById('password');
  const passwordToggle = document.querySelector('.password-toggle');
  const passwordIcon = passwordToggle.querySelector('i');
  
  passwordToggle.addEventListener('click', function() {
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      passwordIcon.classList.remove('fa-eye');
      passwordIcon.classList.add('fa-eye-slash');
    } else {
      passwordInput.type = 'password';
      passwordIcon.classList.remove('fa-eye-slash');
      passwordIcon.classList.add('fa-eye');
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
  
  loginForm.addEventListener('submit', function(e) {
    e.preventDefault();
    
    // Clear previous error messages
    clearErrors();
    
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
      console.log('Login attempt:', { email, password });
      // Add your authentication logic here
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
    window.location.href = "../../LandingPage-loggedin.html"; // Redirect to logged-in landing page
  });
});



