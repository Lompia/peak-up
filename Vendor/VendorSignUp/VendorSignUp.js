document.addEventListener('DOMContentLoaded', function () {
  const form = document.getElementById('studentSignupForm') || document.getElementById('facultySignupForm');

  if (!form) return;

  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const termsCheckbox = document.getElementById('termsCheckbox');

  const emailError = document.getElementById('email-error');
  const passwordMatchError = document.getElementById('password-match-error');
  const strengthDisplay = document.getElementById('password-strength');

  // Attach submit listener to whichever form is on the page
  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const emailVal = email.value.trim();
    const passwordVal = password.value;
    const confirmPasswordVal = confirmPassword.value;

    // Email validation
    console.log("Email value:", emailVal);

    // Email validation
    const emailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!emailPattern.test(emailVal)) {
      emailError.textContent = 'Invalid email format';
      emailError.style.display = 'block';
      return;
    } else {
      emailError.textContent = '';
      emailError.style.display = 'none';
    }

    // Password match validation
    if (passwordVal !== confirmPasswordVal) {
      passwordMatchError.textContent = 'Passwords do not match';
      passwordMatchError.style.display = 'block';
      return;
    } else {
      passwordMatchError.textContent = '';
      passwordMatchError.style.display = 'none';
    }

    // Terms checkbox validation
    if (!termsCheckbox.checked) {
      alert('You must agree to the Terms and Privacy Policy to continue.');
      return;
    }

    // Redirect if valid
    window.location.href = '../DocumentSubVendor/DocumentSubVendor.html';
  });

  // Password input listener
  password.addEventListener('input', function () {
    const value = password.value;
    const strength = getPasswordStrength(value);

    if (strengthDisplay) {
      strengthDisplay.textContent = `Password Strength: ${strength.label}`;
      strengthDisplay.style.color = strength.color;
    }

    updatePasswordRules(value);
  });
});

// Utilities
function getPasswordStrength(password) {
  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[a-z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;

  if (strength <= 2) {
    return { label: 'Weak', color: 'red' };
  } else if (strength <= 4) {
    return { label: 'Medium', color: 'orange' };
  } else {
    return { label: 'Strong', color: 'green' };
  }
}

function updatePasswordRules(password) {
  toggleRule('rule-length', password.length >= 8);
  toggleRule('rule-uppercase', /[A-Z]/.test(password));
  toggleRule('rule-lowercase', /[a-z]/.test(password));
  toggleRule('rule-number', /[0-9]/.test(password));
  toggleRule('rule-special', /[^A-Za-z0-9]/.test(password));
}

function toggleRule(ruleId, isValid) {
  const rule = document.getElementById(ruleId);
  if (!rule) return;

  rule.classList.toggle('valid', isValid);
  rule.style.color = isValid ? 'green' : 'gray';
}

function togglePasswordVisibility(inputId, toggleButton) {
  const input = document.getElementById(inputId);
  const icon = toggleButton.querySelector('i');

  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  }
}

const passwordInput = document.getElementById("password");
  const passwordRules = document.getElementById("password-rules");

  // Show rules on focus
  passwordInput.addEventListener("focus", () => {
    passwordRules.style.display = "block";
  });

  // Hide rules on blur
  passwordInput.addEventListener("blur", () => {
    // Delay hiding slightly to allow clicking inside rules if needed
    setTimeout(() => {
      passwordRules.style.display = "none";
    }, 100);
  });
