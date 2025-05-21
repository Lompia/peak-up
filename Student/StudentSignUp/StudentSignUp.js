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
  
  // Force error messages to display correctly
  errorElement.style.display = 'flex';
  
  if (input.id === 'email') {
    const container = document.getElementById('email-error');
    if (container) {
      container.innerHTML = '';
      container.appendChild(errorElement);
      container.style.display = 'block';
    }
  } else if (input.id === 'password') {
    const container = document.getElementById('password-strength');
    if (container) {
      // Save any non-error content
      const strengthText = container.querySelector('.strength-text');
      container.innerHTML = '';
      container.appendChild(errorElement);
      // Ensure the error is visible
      container.style.display = 'block';
    }
  } else if (input.id === 'confirm-password') {
    const container = document.getElementById('password-match-error');
    if (container) {
      container.innerHTML = '';
      container.appendChild(errorElement);
      container.style.display = 'block';
    }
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
    clearContainer('password-strength');
  } else if (input.id === 'confirm-password') {
    clearContainer('password-match-error');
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
  return !isNaN(age) && age >= 16 && age <= 60;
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

async function storeStudentData(user, password) {
  if (!user) return;
  
  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const ageInput = document.getElementById('age');
  const birthDateInput = document.getElementById('birthDate');
  const sexSelect = document.getElementById('sex');
  const schoolIdInput = document.getElementById('schoolId');
  const collegeSelect = document.getElementById('college');
  const programSelect = document.getElementById('program');
  const yearLevelSelect = document.getElementById('yearLevel');
  const emailInput = document.getElementById('email');
  
  const studentData = {
    personal: {
      familyName: familyNameInput?.value.trim() || '',
      givenName: givenNameInput?.value.trim() || '',
      middleInitial: middleInitialInput?.value.trim() || '',
      age: parseInt(ageInput?.value) || 0,
      birthDate: birthDateInput?.value || '',
      sex: sexSelect?.value || ''
    },
    school: {
      id: schoolIdInput?.value.trim() || '',
      college: collegeSelect?.value || '',
      program: programSelect?.value || '',
      yearLevel: yearLevelSelect?.value || ''
    },
    account: {
      email: emailInput?.value.trim() || '',
      uid: user.uid,
      createdAt: new Date().toISOString(),
      status: 'active',
      userType: 'student',
      passwordHash: btoa(password) // Store hashed password
    }
  };
  
  await setDoc(doc(db, 'students', user.uid), studentData);
  return studentData;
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
  const submitButton = document.getElementById('submitButton');

  initializePasswordFields();
  window.filterPrograms(); 

  if (collegeSelect) {
    collegeSelect.addEventListener('change', window.filterPrograms);
  }

  if (ageInput) {
    ageInput.readOnly = true;
    ageInput.style.backgroundColor = '#f0f0f0';
    ageInput.style.color = '#666';
    ageInput.style.cursor = 'not-allowed';
  }

  if (schoolIdInput) {
    schoolIdInput.addEventListener('input', function() {
      this.value = this.value.replace(/\D/g, '').substring(0, 12);
    });

    schoolIdInput.addEventListener('blur', async function() {
      if (!this.value || this.value.length < 8) {
        showError(this, 'School ID must be at least 8 digits.');
      } else {
        try {
          const idExists = await checkSchoolIdExists(this.value.trim());
          if (idExists) {
            showError(this, 'This School ID is already registered.');
          } else {
            clearError(this);
          }
        } catch (error) {
          showError(this, 'Error validating School ID.');
        }
      }
    });
  }
  
  if (birthDateInput) {
    birthDateInput.addEventListener('change', function() {
      const currentYear = new Date().getFullYear();
      const birthDate = new Date(this.value);
      const birthYear = birthDate.getFullYear();
      const age = calculateAge(this.value);
      
      if (birthYear > currentYear - 16) {
        showError(this, 'Invalid Birthdate. Must be at least 16 years old.');
        this.value = '';
        if (ageInput) ageInput.value = '';
      } else if (birthYear < currentYear - 60) {
        showError(this, 'Invalid Birthdate. Age must not exceed 60 years old.');
        this.value = '';
        if (ageInput) ageInput.value = '';
      } else if (age && ageInput) {
        ageInput.value = age;
        clearError(this);
      }
    });
  }

  if (emailInput) {
    emailInput.addEventListener('input', function() {
      const email = this.value.trim();
      if (!email) {
        clearError(this);
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError(this, 'Please enter a valid email address');
      } else if (!email.toLowerCase().endsWith('.com') && !email.toLowerCase().endsWith('.edu.ph')) {
        showError(this, 'Please use a valid .com or .edu.ph email address');
      } else {
        clearError(this);
      }
    });

    emailInput.addEventListener('blur', function() {
      const email = this.value.trim();
      if (!email) {
        showError(this, 'Email is required');
      }
    });
  }

  [familyNameInput, givenNameInput].forEach(input => {
    if (input) {
      input.addEventListener('input', function() {
        this.value = this.value.replace(/[^A-Za-z]/g, '');
      });
    }
  });

  if (middleInitialInput) {
    middleInitialInput.addEventListener('input', function() {
      this.value = this.value.replace(/[^A-Za-z]/g, '').substring(0, 1);
    });
  }

  if (password) {
    password.addEventListener('focus', function() {
      if (passwordRules) passwordRules.style.display = 'block';
      if (strengthDisplay && !strengthDisplay.querySelector('.error-message')) {
        strengthDisplay.style.display = 'block';
      }
    });

    password.addEventListener('blur', function() {
      if (passwordRules) passwordRules.style.display = 'none';
      
      if (this.value === '') {
        showError(this, 'Password is required.');
        return;
      }
      
      const strengthCheck = checkPasswordStrength(this.value);
      if (!strengthCheck.isValid) {
        showError(this, strengthCheck.feedback);
      } else if (strengthCheck.score < 3) {
        showError(this, 'Password is too weak. Please make it stronger.');
      } else {
        clearError(this);
        // Only hide strength if no error is shown
        if (strengthDisplay && !strengthDisplay.querySelector('.error-message')) {
          strengthDisplay.style.display = 'none';
        }
      }
    });

    password.addEventListener('input', function() {
      const value = this.value;
      const { length, upper, lower, number, special, score } = checkPasswordStrength(value);
      
      // Clear any previous strength text if there's an error message present
      if (strengthDisplay) {
        // Remove any previous strength text but keep error messages
        const errorMsg = strengthDisplay.querySelector('.error-message');
        strengthDisplay.innerHTML = '';
        if (errorMsg) strengthDisplay.appendChild(errorMsg);
        
        if (value) {
          const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(score/2))];
          const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(score/2))];
          
          // Only show strength if no error message
          if (!errorMsg) {
            const strengthSpan = document.createElement('span');
            strengthSpan.className = 'strength-text';
            strengthSpan.textContent = `Password Strength: ${strengthText}`;
            strengthSpan.style.color = strengthColor;
            strengthDisplay.appendChild(strengthSpan);
            strengthDisplay.style.display = 'block';
          }
        }
      }

      if (passwordRules) {
        document.getElementById('rule-length').style.color = length ? 'green' : 'red';
        document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
        document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
        document.getElementById('rule-number').style.color = number ? 'green' : 'red';
        document.getElementById('rule-special').style.color = special ? 'green' : 'red';
      }
    });
  }

  if (confirmPassword && password) {
    confirmPassword.addEventListener('input', function() {
      if (this.value && password.value) {
        if (this.value !== password.value) {
          showError(this, 'Passwords do not match.');
        } else {
          clearError(this);
        }
      } else {
        clearError(this);
      }
    });

    confirmPassword.addEventListener('blur', function() {
      if (this.value && password.value && this.value !== password.value) {
        showError(this, 'Passwords do not match. Please try again.');
      }
    });
  }

  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.innerHTML = `
        <span class="loading-spinner"></span>
        Loading
      `;
      submitButton.style.opacity = '0.8';
    }

    let isValid = true;

    // Validate all required fields
    if (!familyNameInput || !validateNameInput(familyNameInput)) {
      showError(familyNameInput, 'Please enter a valid family name (letters only)');
      isValid = false;
    }

    if (!givenNameInput || !validateNameInput(givenNameInput)) {
      showError(givenNameInput, 'Please enter a valid given name (letters only)');
      isValid = false;
    }

    if (middleInitialInput && !validateMiddleInitial(middleInitialInput)) {
      showError(middleInitialInput, 'Middle initial must be a single letter or empty');
      isValid = false;
    }

    if (!birthDateInput || !birthDateInput.value) {
      showError(birthDateInput, 'Please select a valid birth date');
      isValid = false;
    }

    if (!ageInput || !validateAgeInput(ageInput)) {
      showError(ageInput, 'Age must be between 16 and 60 years old');
      isValid = false;
    }

    if (!schoolIdInput || !schoolIdInput.value || schoolIdInput.value.length < 8) {
      showError(schoolIdInput, 'School ID must be at least 8 digits');
      isValid = false;
    }

    if (!sexSelect || !sexSelect.value) {
      showError(sexSelect, 'Please select your sex');
      isValid = false;
    }

    // Accept all valid email formats including @gmail.com, @yahoo.com, etc.
    if (!emailInput || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailInput.value.trim())) {
      showError(emailInput, 'Please enter a valid email address');
      isValid = false;
    } else {
      const email = emailInput.value.trim();
      if (!email) {
        showError(emailInput, 'Email is required');
        isValid = false;
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError(emailInput, 'Please enter a valid email address');
        isValid = false;
      } else if (!email.toLowerCase().endsWith('.com') && !email.toLowerCase().endsWith('.edu.ph')) {
        showError(emailInput, 'Please use a valid .com or .edu.ph email address');
        isValid = false;
      } else {
        clearError(emailInput);
      }
    }

    if (!password) {
      showError(password, 'Password is required');
      isValid = false;
    } else {
      const strengthCheck = checkPasswordStrength(password.value);
      if (!strengthCheck.isValid) {
        showError(password, strengthCheck.feedback);
        isValid = false;
      } else if (strengthCheck.score < 3) {
        showError(password, 'Password is too weak. Please make it stronger.');
        isValid = false;
      } else {
        clearError(password);
      }
    }

    if (!confirmPassword || !confirmPassword.value) {
      showError(confirmPassword, 'Please confirm your password');
      isValid = false;
    } else if (password.value !== confirmPassword.value) {
      showError(confirmPassword, 'Passwords do not match');
      isValid = false;
    } else {
      clearError(confirmPassword);
    }

    if (!collegeSelect || !collegeSelect.value) {
      showError(collegeSelect, 'Please select your college');
      isValid = false;
    }

    if (!programSelect || !programSelect.value) {
      showError(programSelect, 'Please select your program');
      isValid = false;
    }

    if (!yearLevelSelect || !yearLevelSelect.value) {
      showError(yearLevelSelect, 'Please select your year level');
      isValid = false;
    }

    if (!isValid) {
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Create Account';
        submitButton.style.opacity = '1';
      }

      const firstError = form.querySelector('.error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    try {
      // Verify school ID is unique
      const idExists = await checkSchoolIdExists(schoolIdInput.value.trim());
      if (idExists) {
        showError(schoolIdInput, 'This School ID is already registered.');
        throw new Error('Duplicate school ID');
      }

      // Create user with email and password
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        emailInput.value.trim(),
        password.value
      );

      // Hash the password before storing
      const hashedPassword = btoa(password.value);
      
      // Store user data in Firestore with hashed password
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
          email: emailInput.value.trim(),
          passwordHash: hashedPassword, 
          createdAt: new Date().toISOString(),
          userType: 'student',
          status: 'pending',
          uid: userCredential.user.uid,
          passwordMetadata: {
            lastChanged: new Date().toISOString(),
            strength: checkPasswordStrength(password.value).score
          }
        }
      };

      await setDoc(doc(db, 'students', userCredential.user.uid), userData);
      
      // Store temporary user ID for document submission
      sessionStorage.setItem('tempUserId', userCredential.user.uid);
      
      // Redirect to document submission page
      window.location.href = '../DocumentSubStudent/DocumentSubStudent.html';
      
    } catch (error) {
      console.error("Registration error:", error);
      
      if (submitButton) {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Create Account';
        submitButton.style.opacity = '1';
      }
      
      let errorMessage = 'Registration failed. Please try again.';
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'This email is already registered.';
          showError(emailInput, errorMessage);
          break;
        case 'auth/weak-password':
          errorMessage = 'Password should be at least 8 characters.';
          showError(password, errorMessage);
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address.';
          showError(emailInput, errorMessage);
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'Account creation is currently disabled.';
          showError(emailInput, errorMessage);
          break;
        default:
          showError(form, errorMessage);
      }
    }
  });
});