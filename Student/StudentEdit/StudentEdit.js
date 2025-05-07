document.addEventListener('DOMContentLoaded', function () {
  const facultyForm = document.getElementById('facultySignupForm');
  const studentForm = document.getElementById('studentSignupForm');

  const form = facultyForm || studentForm;

  if (!form) return;

  const email = document.getElementById('email');
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const emailError = document.getElementById('email-error');
  const passwordMatchError = document.getElementById('password-match-error');
  const strengthDisplay = document.getElementById('password-strength');

  form.addEventListener('submit', function (e) {
    e.preventDefault();

    const emailVal = email.value.trim();
    const passwordVal = password.value;
    const confirmPasswordVal = confirmPassword.value;

    console.log("Email value:", emailVal);

    const emailPattern = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;
    if (!emailPattern.test(emailVal)) {
      emailError.textContent = 'Email must be a valid @gmail.com address';
      emailError.style.display = 'block';
      return;
    } else {
      emailError.textContent = '';
      emailError.style.display = 'none';
    }

    if (passwordVal !== confirmPasswordVal) {
      passwordMatchError.textContent = 'Passwords do not match';
      passwordMatchError.style.display = 'block';
      return;
    } else {
      passwordMatchError.textContent = '';
      passwordMatchError.style.display = 'none';
    }

    // ✅ Redirect based on form type
    if (facultyForm) {
      window.location.href = '../FacultyProfile/FacultyProfile.html';
    } else {
      window.location.href = '../StudentProfile/StudentProfile.html';
    }
  });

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

function filterPrograms() {
  const selectedCollege = document.getElementById("college").value;
  const programSelect = document.getElementById("program");
  const options = programSelect.options;

  if (selectedCollege === "") {
    programSelect.disabled = true; // disable if no college selected
    programSelect.selectedIndex = 0; // reset to placeholder
    return;
  } else {
    programSelect.disabled = false; // enable if college is selected
  }

  for (let i = 0; i < options.length; i++) {
    const option = options[i];
    const belongsTo = option.getAttribute("data-college");

    if (!belongsTo) {
      option.style.display = "block";
      option.disabled = true;
      continue;
    }

    if (belongsTo === selectedCollege) {
      option.style.display = "block";
      option.disabled = false;
    } else {
      option.style.display = "none";
    }
  }

  programSelect.selectedIndex = 0; // reset to "Program *"

  const yearSelect = document.getElementById("yearLevel");
const yearOptions = yearSelect.options;

for (let i = 0; i < yearOptions.length; i++) {
  const option = yearOptions[i];
  const yearCollege = option.getAttribute("data-college");

  if (!yearCollege) {
    option.style.display = "block";
    option.disabled = true;
    continue;
  }

  if (
    (selectedCollege === "SHS" && yearCollege === "SHS") ||
    (selectedCollege !== "SHS" && yearCollege === "College")
  ) {
    option.style.display = "block";
    option.disabled = false;
  } else {
    option.style.display = "none";
    option.disabled = true;
  }
}

yearSelect.selectedIndex = 0;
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
