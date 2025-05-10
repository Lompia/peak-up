import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc,
  collection,
  query,
  where,
  getDocs
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Password visibility toggle
window.togglePasswordVisibility = function(inputId, toggleButton) {
  const input = document.getElementById(inputId);
  const icon = toggleButton.querySelector('i');
  
  if (input.type === 'password') {
    input.type = 'text';
    icon.classList.replace('fa-eye-slash', 'fa-eye');
  } else {
    input.type = 'password';
    icon.classList.replace('fa-eye', 'fa-eye-slash');
  }
};

// Initialize password fields
function initializePasswordFields() {
  const passwordFields = [
    { id: 'password', icon: document.querySelector('#password ~ .password-toggle i') },
    { id: 'confirm-password', icon: document.querySelector('#confirm-password ~ .password-toggle i') }
  ];
  
  passwordFields.forEach(field => {
    const input = document.getElementById(field.id);
    if (input) {
      input.type = 'password';
      input.style.webkitAppearance = 'textfield';
      input.style.mozAppearance = 'textfield';
      input.style.appearance = 'textfield';
    }
    if (field.icon) field.icon.className = 'fas fa-eye-slash';
  });
}

// Show error message
function showError(input, message) {
  clearError(input);
  
  const errorElement = document.createElement('div');
  errorElement.className = 'error-message show';
  errorElement.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;
  
  if (input.id === 'email') {
    document.getElementById('email-error').appendChild(errorElement);
  } else if (input.id === 'password') {
    document.getElementById('password-feedback').appendChild(errorElement);
  } else if (input.id === 'confirm-password') {
    document.getElementById('confirm-password-error').appendChild(errorElement);
  } else {
    let errorContainer = input.parentElement.querySelector('.error-container');
    if (!errorContainer) {
      errorContainer = document.createElement('div');
      errorContainer.className = 'error-container';
      input.parentElement.appendChild(errorContainer);
    }
    errorContainer.appendChild(errorElement);
  }
  
  input.classList.add('error');
}

// Clear error message
function clearError(input) {
  if (!input) return; // Guard against null input
  
  input.classList.remove('error');
  
  // Helper function to safely clear a container
  const clearContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (container) {
      while (container.firstChild) {
        container.removeChild(container.firstChild);
      }
    }
  };

  if (input.id === 'email') {
    clearContainer('email-error');
  } else if (input.id === 'password') {
    clearContainer('password-feedback');
  } else if (input.id === 'confirm-password') {
    clearContainer('confirm-password-error');
  } else {
    const errorContainer = input.parentElement?.querySelector('.error-container');
    if (errorContainer) {
      errorContainer.remove();
    }
  }
}

// Validation functions
function validateNameInput(input) {
  const value = input.value.trim();
  const isValid = /^[A-Za-z]+$/.test(value);
  
  if (!isValid) {
    // Store the cursor position before clearing
    const cursorPosition = input.selectionStart;
    
    // Clear the invalid input but keep the error message
    input.value = '';
    showError(input, 'Please enter letters only');
    
    // Restore cursor position (optional)
    input.setSelectionRange(cursorPosition, cursorPosition);
  } else {
    clearError(input);
  }
  return isValid;
}

function validateMiddleInitial(input) {
  const value = input.value.trim();
  const isValid = value === '' || /^[A-Za-z]$/.test(value);
  
  if (!isValid) {
    // Clear the invalid input but keep the error message
    input.value = '';
    showError(input, 'Please enter a single letter or leave blank');
  } else {
    clearError(input);
  }
  return isValid;
}
function validateAgeInput(input) {
  const age = parseInt(input.value);
  const isValid = !isNaN(age) && age >= 16 && age <= 100;
  if (!isValid) {
    showError(input, 'Age must be between 16 and 100');
  } else {
    clearError(input);
  }
  return isValid;
}

function calculateAge(birthdate) {
  if (!birthdate) return null;
  const birthDate = new Date(birthdate);
  const today = new Date();
  
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

async function checkSchoolIdExists(schoolId) {
  const studentsRef = collection(db, 'students');
  const q = query(studentsRef, where('school.id', '==', schoolId));
  const querySnapshot = await getDocs(q);
  return !querySnapshot.empty;
}

// Password strength checker with detailed feedback
function checkPasswordStrength(password) {
  const strength = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  };
  
  // Generate specific feedback
  const missingRequirements = [];
  if (!strength.length) missingRequirements.push("at least 8 characters");
  if (!strength.upper) missingRequirements.push("one uppercase letter");
  if (!strength.lower) missingRequirements.push("one lowercase letter");
  if (!strength.number) missingRequirements.push("one number");
  if (!strength.special) missingRequirements.push("one special character");
  
  return {
    ...strength,
    score: Object.values(strength).filter(Boolean).length,
    isValid: Object.values(strength).every(rule => rule),
    feedback: missingRequirements.length > 0 
      ? `Password must contain: ${missingRequirements.join(", ")}` 
      : "Password meets all requirements"
  };
}

// Program filtering function
window.filterPrograms = function() {
  const selectedCollege = document.getElementById("college").value;
  const programSelect = document.getElementById("program");
  const yearSelect = document.getElementById("yearLevel");
  
  if (!programSelect || !yearSelect) return;
  
  // Store current selections
  const currentProgram = programSelect.value;
  const currentYear = yearSelect.value;
  
  // Enable/disable program select based on college selection
  programSelect.disabled = !selectedCollege;
  
  // Filter programs based on selected college
  Array.from(programSelect.options).forEach(option => {
    const belongsTo = option.dataset.college;
    if (!belongsTo) return;
    
    const shouldShow = belongsTo === selectedCollege;
    option.style.display = shouldShow ? "block" : "none";
    option.disabled = !shouldShow;
  });
  
  // Restore previous program selection if still valid
  if (currentProgram && programSelect.querySelector(`option[value="${currentProgram}"]:not([disabled])`)) {
    programSelect.value = currentProgram;
  } else {
    programSelect.selectedIndex = 0;
  }
  
  // Filter year levels based on college type (SHS vs College)
  Array.from(yearSelect.options).forEach(option => {
    const yearCollege = option.dataset.college;
    if (!yearCollege) return;
    
    const shouldShow = (selectedCollege === "SHS" && yearCollege === "SHS") || 
                     (selectedCollege !== "SHS" && yearCollege === "College");
    option.style.display = shouldShow ? "block" : "none";
    option.disabled = !shouldShow;
  });
  
  // Restore previous year selection if still valid
  if (currentYear && yearSelect.querySelector(`option[value="${currentYear}"]:not([disabled])`)) {
    yearSelect.value = currentYear;
  } else {
    yearSelect.selectedIndex = 0;
  }
};

// Main form handling
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('studentSignupForm');
  if (!form) return;

  initializePasswordFields();
  filterPrograms();

  // Form elements
  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const ageInput = document.getElementById('age');
  const schoolIdInput = document.getElementById('schoolId');
  const birthDateInput = document.getElementById('birthDate');
  const sexSelect = document.getElementById('sex');
  const emailInput = document.getElementById('email');
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const collegeSelect = document.getElementById('college');
  const programSelect = document.getElementById('program');
  const yearLevelSelect = document.getElementById('yearLevel');
  const strengthDisplay = document.getElementById('password-strength');
  const passwordRules = document.getElementById('password-rules');
  const nextButton = document.getElementById('submitButton');

  // Initialize password rules display
  if (passwordRules) {
    passwordRules.style.display = 'none';
  }

  if (strengthDisplay) {
    strengthDisplay.textContent = 'Password Strength: Weak';
    strengthDisplay.style.color = 'red';
  }

  // Age input styling
  ageInput.readOnly = true;
  ageInput.style.backgroundColor = '#f0f0f0';
  ageInput.style.color = '#666';
  ageInput.style.cursor = 'not-allowed';

  // School ID validation
  schoolIdInput.addEventListener('input', function() {
    this.value = this.value.replace(/\D/g, '').substring(0, 12);
  });

  schoolIdInput.addEventListener('blur', function() {
    if (!this.value || this.value.length < 8) {
      showError(this, 'School ID must be at least 8 digits');
    } else {
      clearError(this);
    }
  });

  // Email validation
  emailInput.addEventListener('blur', function() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value)) {
      showError(this, 'Please enter a valid email address');
    } else {
      clearError(this);
    }
  });

  // Birthdate validation with immediate error clearing
  birthDateInput.addEventListener('change', function() {
    clearError(this); // Clear any previous error immediately
    
    const birthDate = new Date(this.value);
    const currentYear = new Date().getFullYear();
    const birthYear = birthDate.getFullYear();
    const age = calculateAge(this.value);
    
    if (birthYear > currentYear - 16) {
      showError(this, 'Student must be at least 16 years old');
      this.value = '';
      ageInput.value = '';
    } else if (age) {
      ageInput.value = age;
    }
  });

  // Confirm password validation - rewritten section
confirmPassword.addEventListener('input', function() {
  // Only validate if both fields have values
  if (this.value && password.value) {
    if (this.value !== password.value) {
      showError(this, 'Passwords do not match');
      // Only show error on password field if it has content
      if (password.value) {
        showError(password, 'Passwords do not match');
      }
    } else {
      clearError(this);
      clearError(password);
    }
  } else {
    // Clear errors if either field is empty
    clearError(this);
  }
});

confirmPassword.addEventListener('blur', function() {
  // Only validate on blur if the field isn't empty
  if (this.value) {
    if (this.value !== password.value) {
      showError(this, 'Passwords do not match');
      if (password.value) {
        showError(password, 'Passwords do not match');
      }
    }
  }
});
  // Name validation
  [familyNameInput, givenNameInput].forEach(input => {
    input.addEventListener('input', function() {
      this.value = this.value.replace(/[^A-Za-z]/g, '');
    });
    input.addEventListener('blur', function() {
      validateNameInput(this);
    });
  });

  // Middle initial validation
  middleInitialInput.addEventListener('input', function() {
    this.value = this.value.replace(/[^A-Za-z]/g, '').substring(0, 1);
  });
  middleInitialInput.addEventListener('blur', function() {
    validateMiddleInitial(this);
  });

  // Password strength indicator
  password.addEventListener('focus', function() {
    if (passwordRules) {
      passwordRules.style.display = 'block';
    }
  });

  password.addEventListener('blur', function() {
    if (passwordRules && password.value === '') {
      passwordRules.style.display = 'none';
      clearError(password);
      return;
    }
    
    const { isValid, feedback } = checkPasswordStrength(password.value);
    if (!isValid) {
      showError(password, feedback);
    } else {
      clearError(password);
    }
  });

  // Password strength indicator - modified to only show on focus
password.addEventListener('focus', function() {
  if (passwordRules) {
    passwordRules.style.display = 'block';
  }
  if (strengthDisplay) {
    strengthDisplay.style.display = 'block';
  }
});

password.addEventListener('blur', function() {
  if (passwordRules) {
    passwordRules.style.display = 'none';
  }
  if (strengthDisplay) {
    strengthDisplay.style.display = 'none';
  }
  
  if (password.value === '') {
    clearError(password);
    return;
  }
  
  const { isValid, feedback } = checkPasswordStrength(password.value);
  if (!isValid) {
    showError(password, feedback);
  } else {
    clearError(password);
  }
});

password.addEventListener('input', function() {
  const value = password.value;
  const { length, upper, lower, number, special, score } = checkPasswordStrength(value);
  
  const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(score/2))];
  const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(score/2))];
  
  if (strengthDisplay) {
    strengthDisplay.textContent = `Password Strength: ${strengthText}`;
    strengthDisplay.style.color = strengthColor;
  }
  
  // Update rule indicators
  document.getElementById('rule-length').style.color = length ? 'green' : 'red';
  document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
  document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
  document.getElementById('rule-number').style.color = number ? 'green' : 'red';
  document.getElementById('rule-special').style.color = special ? 'green' : 'red';
});

  // Confirm password validation
  confirmPassword.addEventListener('blur', function() {
    if (this.value === '') {
      clearError(this);
      return;
    }
    
    if (this.value !== password.value) {
      showError(this, 'Passwords do not match. Please make sure both passwords are identical.');
    } else {
      clearError(this);
    }
  });

 
// Update the password match validation in form submission
form.addEventListener('submit', async function(e) {
  e.preventDefault();

  // Change button to loading state
  if (nextButton) {
    nextButton.disabled = true;
    nextButton.innerHTML = `
      <span class="loading-spinner"></span>
      Loading
    `;
    nextButton.style.opacity = '0.8';
  }

  // Validate password match first
  let isValid = true;
  if (password.value !== confirmPassword.value) {
    showError(confirmPassword, 'Passwords must match');
    showError(password, 'Passwords must match');
    isValid = false;
    
    // Reset button state and scroll to error
    resetButtonState();
    confirmPassword.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

    
    // Validate names
    if (!validateNameInput(familyNameInput)) isValid = false;
    if (!validateNameInput(givenNameInput)) isValid = false;
    if (!validateMiddleInitial(middleInitialInput)) isValid = false;
    
    // Validate age and birthdate
    if (!birthDateInput.value) {
      showError(birthDateInput, 'Please select a birth date');
      isValid = false;
    }
    if (!validateAgeInput(ageInput)) isValid = false;
    
    // Validate school ID
    if (!schoolIdInput.value || schoolIdInput.value.length < 8) {
      showError(schoolIdInput, 'School ID must be at least 8 digits');
      isValid = false;
    } else {
      try {
        const idExists = await checkSchoolIdExists(schoolIdInput.value.trim());
        if (idExists) {
          showError(schoolIdInput, 'This School ID is already registered');
          isValid = false;
        }
      } catch (error) {
        console.error("Error checking school ID:", error);
        showError(schoolIdInput, 'Error validating School ID');
        isValid = false;
      }
    }
    
    // Validate email
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
      showError(emailInput, 'Please enter a valid email address');
      isValid = false;
    }
    
    // Validate password
    const { isValid: isPasswordValid, feedback } = checkPasswordStrength(password.value);
    if (!isPasswordValid) {
      showError(password, feedback);
      isValid = false;
    }
    
    // Validate password match
    if (password.value !== confirmPassword.value) {
      showError(confirmPassword, 'Passwords do not match');
      isValid = false;
    }
    
    if (!isValid) {
      resetButtonState();
      // Scroll to first error
      const firstError = form.querySelector('.error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    try {
      const email = emailInput.value.trim();
      const passwordValue = password.value;

      // Create user with Firebase Auth
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        passwordValue
      );

      // Store user data in Firestore
      const userData = {
        personal: {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: parseInt(ageInput.value),
          birthDate: birthDateInput.value,
          sex: sexSelect.value
        },
        school: {
          id: schoolIdInput.value.trim(),
          college: collegeSelect.value,
          program: programSelect.value,
          yearLevel: yearLevelSelect.value
        },
        account: {
          email: email,
          createdAt: new Date().toISOString(),
          userType: 'student',
          status: 'pending',
          uid: userCredential.user.uid
        }
      };

      // Save to Firestore
      await setDoc(doc(db, 'students', userCredential.user.uid), userData);
      
      // Store user ID in sessionStorage for the next page
      sessionStorage.setItem('tempUserId', userCredential.user.uid);
      
      // Redirect to document submission page
      window.location.href = '../DocumentSubStudent/DocumentSubStudent.html';
      
    } catch (error) {
      resetButtonState();
      console.error("Registration error:", error);
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          showError(emailInput, 'This email is already registered');
          break;
        case 'auth/weak-password':
          showError(password, 'Password should be at least 8 characters');
          break;
        case 'auth/invalid-email':
          showError(emailInput, 'Please enter a valid email address');
          break;
        case 'auth/operation-not-allowed':
          showError(form, 'Account creation is currently disabled');
          break;
        default:
          showError(form, 'Registration failed. Please try again');
          
      }
    }
  });

  function resetButtonState() {
    if (nextButton) {
      nextButton.disabled = false;
      nextButton.innerHTML = 'Next';
      nextButton.style.opacity = '1';
    }
  }
});
// Enhanced password validation functions
function validatePasswordMatch() {
  if (password.value !== confirmPassword.value) {
    showError(confirmPassword, 'Passwords do not match');
    showError(password, 'Passwords do not match');
    return false;
  }
  clearError(confirmPassword);
  clearError(password);
  return true;
}

// Update the form submission handler
form.addEventListener('submit', async function(e) {
  e.preventDefault();

  // Change button to loading state
  if (nextButton) {
    nextButton.disabled = true;
    nextButton.innerHTML = `
      <span class="loading-spinner"></span>
      Loading
    `;
    nextButton.style.opacity = '0.8';
  }

  // Validate all fields
  let isValid = true;
  
  // Validate password match first
  if (!validatePasswordMatch()) {
    isValid = false;
    resetButtonState();
    confirmPassword.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }

  // Validate password strength
  const { isValid: isPasswordValid, feedback } = checkPasswordStrength(password.value);
  if (!isPasswordValid) {
    showError(password, feedback);
    isValid = false;
  }
  

    
  if (!isValid) {
    resetButtonState();
    const firstError = form.querySelector('.error');
    if (firstError) {
      firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    return;
  }

  // Rest of your form submission code...
  // [Keep all existing submission code exactly as is]
});

