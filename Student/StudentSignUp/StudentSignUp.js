import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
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

// Global functions accessible from HTML
window.togglePasswordVisibility = function(inputId, toggleButton) {
  const input = document.getElementById(inputId);
  const icon = toggleButton.querySelector('i');
  
  if (input && icon) {
    if (input.type === 'password') {
      input.type = 'text';
      icon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      input.type = 'password';
      icon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  }
};

window.filterPrograms = function() {
  const selectedCollege = document.getElementById("college")?.value;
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
  
  // Filter year levels based on college type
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

// Helper functions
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

function showError(input, message) {
  if (!input) return;
  
  clearError(input);
  
  const errorElement = document.createElement('div');
  errorElement.className = 'error-message show';
  errorElement.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;
  
  if (input.id === 'email') {
    const container = document.getElementById('email-error');
    if (container) container.appendChild(errorElement);
  } else if (input.id === 'password') {
    const container = document.getElementById('password-feedback');
    if (container) container.appendChild(errorElement);
  } else if (input.id === 'confirm-password') {
    const container = document.getElementById('confirm-password-error');
    if (container) container.appendChild(errorElement);
  } else if (input.id === 'birthDate' || input.id === 'schoolId') {
    let errorContainer = input.parentElement?.querySelector('.error-container');
    if (!errorContainer) {
      errorContainer = document.createElement('div');
      errorContainer.className = 'error-container';
      input.parentElement?.appendChild(errorContainer);
    }
    errorContainer.appendChild(errorElement);
  }
  
  if (['birthDate', 'schoolId', 'email', 'password', 'confirm-password'].includes(input.id)) {
    input.classList.add('error');
  }
}

function clearError(input) {
  if (!input) return;
  
  if (['birthDate', 'schoolId', 'email', 'password', 'confirm-password'].includes(input.id)) {
    input.classList.remove('error');
  }
  
  const clearContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = '';
  };

  if (input.id === 'email') {
    clearContainer('email-error');
  } else if (input.id === 'password') {
    clearContainer('password-feedback');
  } else if (input.id === 'confirm-password') {
    clearContainer('confirm-password-error');
  } else if (input.id === 'birthDate' || input.id === 'schoolId') {
    const errorContainer = input.parentElement?.querySelector('.error-container');
    if (errorContainer) errorContainer.remove();
  }
}

function validateNameInput(input) {
  if (!input) return false;
  return /^[A-Za-z]+$/.test(input.value.trim());
}

function validateMiddleInitial(input) {
  if (!input) return false;
  const value = input.value.trim();
  return value === '' || /^[A-Za-z]$/.test(value);
}

function validateAgeInput(input) {
  if (!input) return false;
  const age = parseInt(input.value);
  return !isNaN(age) && age >= 16 && age <= 100;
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
  if (!schoolId) return false;
  
  try {
    const studentsRef = collection(db, 'students');
    const q = query(studentsRef, where('school.id', '==', schoolId));
    const querySnapshot = await getDocs(q);
    return !querySnapshot.empty;
  } catch (error) {
    console.error("Error checking school ID:", error);
    return false;
  }
}

function checkPasswordStrength(password) {
  if (!password) return {
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
    score: 0,
    isValid: false,
    feedback: 'Password is required'
  };
  
  const strength = {
    length: password.length >= 8,
    upper: /[A-Z]/.test(password),
    lower: /[a-z]/.test(password),
    number: /[0-9]/.test(password),
    special: /[^A-Za-z0-9]/.test(password)
  };
  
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

document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('studentSignupForm');
  if (!form) return;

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

  // Initialize form
  initializePasswordFields();
  window.filterPrograms(); // Initial filter call

  // Event listeners for college select
  if (collegeSelect) {
    collegeSelect.addEventListener('change', window.filterPrograms);
  }

  // Age input styling
  if (ageInput) {
    ageInput.readOnly = true;
    ageInput.style.backgroundColor = '#f0f0f0';
    ageInput.style.color = '#666';
    ageInput.style.cursor = 'not-allowed';
  }

  // School ID validation
  if (schoolIdInput) {
    schoolIdInput.addEventListener('input', function() {
      this.value = this.value.replace(/\D/g, '').substring(0, 12);
    });

    schoolIdInput.addEventListener('blur', async function() {
      if (!this.value || this.value.length < 8) {
        showError(this, 'School ID must be at least 8 digits');
      } else {
        try {
          const idExists = await checkSchoolIdExists(this.value.trim());
          if (idExists) {
            showError(this, 'This School ID is already registered');
          } else {
            clearError(this);
          }
        } catch (error) {
          showError(this, 'Error validating School ID');
        }
      }
    });
  }

  // Email validation
  if (emailInput) {
    emailInput.addEventListener('blur', function() {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(this.value)) {
        showError(this, 'Please enter a valid email address');
      } else {
        clearError(this);
      }
    });
  }

  // Birthdate validation
  if (birthDateInput) {
    birthDateInput.addEventListener('change', function() {
      const birthDate = new Date(this.value);
      const currentYear = new Date().getFullYear();
      const birthYear = birthDate.getFullYear();
      const age = calculateAge(this.value);
      
      if (birthYear > currentYear - 16) {
        showError(this, 'Student must be at least 16 years old');
        this.value = '';
        if (ageInput) ageInput.value = '';
      } else if (age && ageInput) {
        ageInput.value = age;
        clearError(this);
      }
    });
  }

  // Name validation (silent - no error display)
  [familyNameInput, givenNameInput].forEach(input => {
    if (input) {
      input.addEventListener('input', function() {
        this.value = this.value.replace(/[^A-Za-z]/g, '');
      });
    }
  });

  // Middle initial validation (silent - no error display)
  if (middleInitialInput) {
    middleInitialInput.addEventListener('input', function() {
      this.value = this.value.replace(/[^A-Za-z]/g, '').substring(0, 1);
    });
  }

  // Password strength indicator
  if (password) {
    password.addEventListener('focus', function() {
      if (passwordRules) passwordRules.style.display = 'block';
      if (strengthDisplay) strengthDisplay.style.display = 'block';
    });

    password.addEventListener('blur', function() {
      if (passwordRules) passwordRules.style.display = 'none';
      if (strengthDisplay) strengthDisplay.style.display = 'none';
      
      if (this.value === '') {
        showError(this, 'Password is required');
        return;
      }
      
      const { isValid, feedback } = checkPasswordStrength(this.value);
      if (!isValid) {
        showError(this, feedback);
      } else {
        clearError(this);
      }
    });

    password.addEventListener('input', function() {
      const value = this.value;
      const { length, upper, lower, number, special, score } = checkPasswordStrength(value);
      
      const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(score/2))];
      const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(score/2))];
      
      if (strengthDisplay) {
        strengthDisplay.textContent = `Password Strength: ${strengthText}`;
        strengthDisplay.style.color = strengthColor;
      }
      
      // Update rule indicators
      if (passwordRules) {
        document.getElementById('rule-length').style.color = length ? 'green' : 'red';
        document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
        document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
        document.getElementById('rule-number').style.color = number ? 'green' : 'red';
        document.getElementById('rule-special').style.color = special ? 'green' : 'red';
      }
    });
  }

  // Confirm password validation
  if (confirmPassword && password) {
    confirmPassword.addEventListener('input', function() {
      if (this.value && password.value) {
        if (this.value !== password.value) {
          showError(this, 'Passwords do not match');
          showError(password, 'Passwords do not match');
        } else {
          clearError(this);
          clearError(password);
        }
      } else {
        clearError(this);
      }
    });

    confirmPassword.addEventListener('blur', function() {
      if (this.value && password.value && this.value !== password.value) {
        showError(this, 'Passwords do not match. Please try again.');
        showError(password, 'Passwords do not match. Please try again.');
      }
    });
  }

  // Form submission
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
    
    // First check password match
    if (password && confirmPassword && password.value !== confirmPassword.value) {
      showError(confirmPassword, 'Passwords do not match. Please try again.');
      showError(password, 'Passwords do not match. Please try again.');
      isValid = false;
    }

    // Validate password strength
    if (password) {
      const { isValid: isPasswordValid, feedback } = checkPasswordStrength(password.value);
      if (!isPasswordValid) {
        showError(password, feedback);
        isValid = false;
      }
    }

    // Validate names (silent validation)
    if (familyNameInput && !validateNameInput(familyNameInput)) isValid = false;
    if (givenNameInput && !validateNameInput(givenNameInput)) isValid = false;
    if (middleInitialInput && !validateMiddleInitial(middleInitialInput)) isValid = false;
    
    // Validate age and birthdate
    if (birthDateInput && !birthDateInput.value) {
      showError(birthDateInput, 'Please select a birth date');
      isValid = false;
    }
    if (ageInput && !validateAgeInput(ageInput)) isValid = false;
    
    // Validate school ID
    if (schoolIdInput) {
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
          showError(schoolIdInput, 'Error validating School ID');
          isValid = false;
        }
      }
    }
    
    // Validate email
    if (emailInput && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
      showError(emailInput, 'Please enter a valid email address');
      isValid = false;
    }
    
    if (!isValid) {
      // Reset button state
      if (nextButton) {
        nextButton.disabled = false;
        nextButton.innerHTML = 'Next';
        nextButton.style.opacity = '1';
      }
      
      // Scroll to first error
      const firstError = form.querySelector('.error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    try {
      const email = emailInput?.value.trim();
      const passwordValue = password?.value;

      if (!email || !passwordValue) {
        throw new Error('Email and password are required');
      }


      const userCredential = await createUserWithEmailAndPassword(
        auth,
        email,
        passwordValue
      );

      const userData = {
        personal: {
          familyName: familyNameInput?.value.trim(),
          givenName: givenNameInput?.value.trim(),
          middleInitial: middleInitialInput?.value.trim(),
          age: parseInt(ageInput?.value),
          birthDate: birthDateInput?.value,
          sex: sexSelect?.value
        },
        school: {
          id: schoolIdInput?.value.trim(),
          college: collegeSelect?.value,
          program: programSelect?.value,
          yearLevel: yearLevelSelect?.value
        },
        account: {
          email: email,
          password: passwordValue,
          createdAt: new Date().toISOString(),
          userType: 'student',
          status: 'pending',
          uid: userCredential.user.uid,
          passwordMetadata: {
            lastChanged: new Date().toISOString(),
            strength: checkPasswordStrength(passwordValue).score
          }
        }
      };

      // Save to Firestore
      await setDoc(doc(db, 'students', userCredential.user.uid), userData);
      
      // Store user ID in sessionStorage for the next page
      sessionStorage.setItem('tempUserId', userCredential.user.uid);
      
      // Redirect to document submission page
      window.location.href = '../DocumentSubStudent/DocumentSubStudent.html';
      
    } catch (error) {
      console.error("Registration error:", error);
      
      // Reset button state
      if (nextButton) {
        nextButton.disabled = false;
        nextButton.innerHTML = 'Next';
        nextButton.style.opacity = '1';
      }
      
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
          showError(emailInput, 'Account creation is currently disabled');
          break;
        default:
          showError(emailInput, 'Registration failed. Please try again');
      }
    }
  });
});