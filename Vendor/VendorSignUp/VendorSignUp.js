// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Global function for password visibility toggle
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

function showError(input, message) {
  if (!input) return;
  
  clearError(input);
  
  // Add error class to the input for red border and background
  input.classList.add('error');
  
  // Handle different types of error containers
  if (input.id === 'email') {
    const emailError = document.getElementById('email-error');
    if (emailError) {
      emailError.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
      emailError.classList.add('show');
    }
  } else if (input.id === 'password') {
    const passwordError = document.getElementById('password-error');
    if (passwordError) {
      passwordError.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
      passwordError.classList.add('show');
    }
  } else if (input.id === 'confirm-password') {
    const passwordMatchError = document.getElementById('password-match-error');
    if (passwordMatchError) {
      passwordMatchError.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
      passwordMatchError.classList.add('show');
    }
  } else if (input.id === 'birthDate') {
    const birthdateError = document.getElementById('birthdate-error');
    if (birthdateError) {
      birthdateError.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
      birthdateError.classList.add('show');
    }
  } else if (input.id === 'storeName') {
    const storeError = document.getElementById('store-error');
    if (storeError) {
      storeError.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
      storeError.classList.add('show');
    }
  } else {
    // For other inputs, append error message after the input
    const parent = input.parentElement;
    if (parent) {
      let errorContainer = parent.querySelector('.error-message');
      if (!errorContainer) {
        errorContainer = document.createElement('div');
        errorContainer.className = 'error-message show';
        parent.appendChild(errorContainer);
      }
      errorContainer.innerHTML = `<i class="fas fa-exclamation-circle"></i> ${message}`;
    }
  }
}

function clearError(input) {
  if (!input) return;
  
  // Remove error class from input
  input.classList.remove('error');
  
  // Clear container based on input ID
  clearError.clearContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = '';
      container.classList.remove('show');
    }
  };

  if (input.id === 'email') {
    clearError.clearContainer('email-error');
  } else if (input.id === 'password') {
    clearError.clearContainer('password-error');
  } else if (input.id === 'confirm-password') {
    clearError.clearContainer('password-match-error');
  } else if (input.id === 'birthDate') {
    clearError.clearContainer('birthdate-error');
  } else if (input.id === 'storeName') {
    clearError.clearContainer('store-error');
  } else {
    // For other inputs, find and clear any error message in the parent
    const parent = input.parentElement;
    if (parent) {
      const errorContainer = parent.querySelector('.error-message');
      if (errorContainer) {
        errorContainer.innerHTML = '';
        errorContainer.classList.remove('show');
      }
    }
  }
}

function validateNameInput(input) {
  if (!input) return false;
  const value = input.value.trim();
  const isValid = /^[A-Za-z]+$/.test(value);
  
  // Instead of showing error, just restrict input
  if (!isValid && value !== '') {
    // Remove non-letter characters
    input.value = value.replace(/[^A-Za-z]/g, '');
  }
  
  return input.value.trim() !== '';
}

function validateMiddleInitial(input) {
  if (!input) return false;
  const value = input.value.trim();
  
  // Restrict to just one letter
  if (value.length > 1) {
    input.value = value.charAt(0);
  }
  
  // Remove non-letter characters
  if (value !== '' && !/^[A-Za-z]$/.test(value)) {
    input.value = value.replace(/[^A-Za-z]/g, '');
  }
  
  return true; // Always return true as it's optional
}

function calculateAge(birthdate) {
  if (!birthdate) return 0;
  
  const birthDate = new Date(birthdate);
  const today = new Date();
  
  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age--;
  }
  
  return age;
}

function validateAgeInput(input) {
  if (!input) return false;
  
  const age = parseInt(input.value);
  if (isNaN(age) || age < 16 || age > 60) {
    showError(input, 'Age must be between 16 and 60 years.');
    return false;
  }
  
  return true;
}

function validateBirthDateInput(input) {
  if (!input || !input.value) {
    showError(input, 'Birth date is required');
    return false;
  }
  
  const age = calculateAge(input.value);
  if (age < 16 || age > 60) {
    showError(input, 'Invalid Birthdate. Please try again.');
    document.getElementById('age').value = ''; // Clear age if invalid birthdate
    return false;
  }
  
  // Set age value if valid birthdate
  document.getElementById('age').value = age;
  clearError(input); // Ensure error is cleared when valid
  return true;
}

function checkPasswordStrength(password) {
  if (!password) return { 
    length: false,
    upper: false,
    lower: false,
    number: false,
    special: false,
    score: 0,
    isStrong: false,
    strength: 0,
    isValid: false,
    feedback: 'Password is required'
  };
  
  const minLength = 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  
  // Structure for rule checking
  const strength = {
    length: password.length >= minLength,
    upper: hasUppercase,
    lower: hasLowercase,
    number: hasNumber,
    special: hasSpecialChar
  };
  
  // Calculate score based on how many rules are followed (0-5)
  const rulesFollowed = Object.values(strength).filter(Boolean).length;
  
  // Collect missing requirements for feedback
  const missingRequirements = [];
  if (!strength.length) missingRequirements.push("at least 8 characters");
  if (!strength.upper) missingRequirements.push("one uppercase letter");
  if (!strength.lower) missingRequirements.push("one lowercase letter");
  if (!strength.number) missingRequirements.push("one number");
  if (!strength.special) missingRequirements.push("one special character");
  
  return {
    ...strength,
    score: rulesFollowed,
    isStrong: rulesFollowed >= 4,
    strength: rulesFollowed,
    isValid: Object.values(strength).every(rule => rule),
    feedback: missingRequirements.length > 0 
      ? `Password is too weak.` 
      : "Password meets all requirements"
  };
}

// Check if store name already exists in the database
async function checkStoreNameExists(storeName) {
  if (!storeName) return false;
  
  try {
    // Firebase v8 syntax
    const querySnapshot = await db.collection('vendors')
      .where('store.name', '==', storeName.trim())
      .get();
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking store name:', error);
    return false;
  }
}

// Create a new document in the 'vendor' collection with auto-generated ID
async function storeVendorData(user, password) {
  if (!user) return;
  
  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const ageInput = document.getElementById('age');
  const birthDateInput = document.getElementById('birthDate');
  const sexSelect = document.getElementById('sex');
  const storeNameInput = document.getElementById('storeName');
  const storeDescriptionInput = document.getElementById('storeDescription');
  const emailInput = document.getElementById('email');
  
  // Create vendor data object
  const vendorData = {
    personal: {
      familyName: familyNameInput?.value.trim() || '',
      givenName: givenNameInput?.value.trim() || '',
      middleInitial: middleInitialInput?.value.trim() || '',
      age: parseInt(ageInput?.value) || 0,
      birthDate: birthDateInput?.value || '',
      sex: sexSelect?.value || ''
    },
    store: {
      name: storeNameInput?.value.trim() || '',
      description: storeDescriptionInput?.value.trim() || '',
      createdAt: new Date().toISOString()
    },
    account: {
      email: emailInput?.value.trim() || '',
      uid: user.uid,
      createdAt: new Date().toISOString(),
      status: 'pending',
      userType: 'vendor',
      // Store password with a simple encoding - not plain text
      // Note: In production, you would use a proper hashing function
      passwordHash: btoa(password) // Base64 encoding (minimal protection)
    }
  };
  
  // Store in Firestore - using Firebase v8 syntax
  await db.collection('vendors').doc(user.uid).set(vendorData);
  return vendorData;
}

// Track if user has agreed to terms and privacy policy
let agreedToTerms = false;
let agreedToPrivacy = false;

// Functions for terms and privacy policy modals
window.showTerms = function() {
  document.getElementById('terms-modal').classList.add('show');
  document.body.style.overflow = 'hidden'; // Prevent scrolling behind modal
};

window.closeTerms = function() {
  document.getElementById('terms-modal').classList.remove('show');
  document.body.style.overflow = ''; // Restore scrolling
};

window.showPrivacy = function() {
  document.getElementById('privacy-modal').classList.add('show');
  document.body.style.overflow = 'hidden'; // Prevent scrolling behind modal
};

window.closePrivacy = function() {
  document.getElementById('privacy-modal').classList.remove('show');
  document.body.style.overflow = ''; // Restore scrolling
};

// Function to handle agreeing to terms
window.agreeToTerms = function() {
  agreedToTerms = true;
  closeTerms();
  updateCheckboxState();
};

// Function to handle agreeing to privacy policy
window.agreeToPrivacy = function() {
  agreedToPrivacy = true;
  closePrivacy();
  updateCheckboxState();
};

// Function to update checkbox state based on agreements
function updateCheckboxState() {
  const termsCheckbox = document.getElementById('termsCheckbox');
  if (agreedToTerms && agreedToPrivacy) {
    termsCheckbox.disabled = false;
    termsCheckbox.checked = true;
    clearError(termsCheckbox);
  }
}

// Update form submission logic to use storeVendorData function
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('vendorSignupForm');
  const submitButton = form.querySelector('button[type="submit"]');
  const birthDateInput = document.getElementById('birthDate');
  const ageInput = document.getElementById('age');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const storeNameInput = document.getElementById('storeName');
  const storeDescriptionInput = document.getElementById('storeDescription');

  // Automatically calculate age when birthdate is selected
  birthDateInput?.addEventListener('change', () => {
    if (birthDateInput.value) {
      const age = calculateAge(birthDateInput.value);
      ageInput.value = age;
      
      // Validate birthdate
      validateBirthDateInput(birthDateInput);
    }
  });

  // Input validation on input

  // Real-time validation
  emailInput?.addEventListener('input', () => {
    clearError(emailInput);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email address.');
    }
  });
  
  // Password field focus and blur handlers
  if (passwordInput) {
    const passwordRules = document.getElementById('password-rules');
    const strengthDisplay = document.getElementById('password-strength');
    
    // Hide password rules initially
    if (passwordRules) passwordRules.style.display = 'none';
    if (strengthDisplay) strengthDisplay.style.display = 'none';
    
    passwordInput.addEventListener('focus', function() {
      const passwordRules = document.getElementById('password-rules');
      
      // Show password rules when password field is focused
      if (passwordRules) passwordRules.style.display = 'block';
      
      // Trigger the input event to update password rules and strength
      this.dispatchEvent(new Event('input'));
    });

    passwordInput.addEventListener('blur', function() {
      // Only hide password rules if password field is empty
      if (!this.value) {
        const passwordRules = document.getElementById('password-rules');
        if (passwordRules) passwordRules.style.display = 'none';
        showError(this, 'Password is required.');
      } else {
        // Validate password
        const { isValid, feedback } = checkPasswordStrength(this.value);
        if (!isValid) {
          showError(this, feedback);
        } else {
          clearError(this);
        }
      }
    });

    passwordInput.addEventListener('input', function() {
      const value = this.value;
      const result = checkPasswordStrength(value);
      const { length, upper, lower, number, special, score } = result;
      
      console.log('Password:', value);
      console.log('Strength result:', result);
      console.log('Score:', score);
      
      // Update strength indicator
      const strengthDisplay = document.getElementById('password-strength');
      if (strengthDisplay) {
        // Clear previous content
        strengthDisplay.innerHTML = '';
        
        if (value) {
          // Calculate strength based on score (0-5 criteria met)
          // 0-1: Weak, 2-3: Medium, 4-5: Strong
          let strengthLevel;
          if (score <= 1) strengthLevel = 0; // Weak
          else if (score <= 3) strengthLevel = 1; // Medium
          else strengthLevel = 2; // Strong
          
          console.log('Strength level calculation:', score, strengthLevel);
          
          // Show strength text (Weak, Medium, Strong)
          const strengthText = ['Weak', 'Medium', 'Strong'][strengthLevel];
          const strengthColor = ['red', 'orange', 'green'][strengthLevel];
          
          console.log('Strength text:', strengthText);
          console.log('Strength color:', strengthColor);
          
          const strengthSpan = document.createElement('span');
          strengthSpan.className = 'strength-text';
          strengthSpan.textContent = `Password Strength: ${strengthText}`;
          strengthSpan.style.color = strengthColor;
          strengthDisplay.appendChild(strengthSpan);
          strengthDisplay.style.display = 'block';
        } else {
          strengthDisplay.style.display = 'none';
        }
      }
      
      // Update password rules
      if (passwordRules) {
        document.getElementById('rule-length').style.color = length ? 'green' : 'red';
        document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
        document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
        document.getElementById('rule-number').style.color = number ? 'green' : 'red';
        document.getElementById('rule-special').style.color = special ? 'green' : 'red';
      }
    });
  }
  
  // Function removed - using the global checkPasswordStrength function defined above
  
  // Update password rules and strength on input
  passwordInput?.addEventListener('input', () => {
    clearError(passwordInput);
    const passwordStrength = checkPasswordStrength(passwordInput.value);
    const strengthContainer = document.getElementById('password-strength');
    
    if (strengthContainer) {
      strengthContainer.innerHTML = '';
      const strengthText = document.createElement('div');
      strengthText.className = 'strength-text';
      
      let strengthLevel = 'Weak';
      let strengthColor = 'red';
      
      if (passwordStrength.strength >= 4) {
        strengthLevel = 'Strong';
        strengthColor = 'green';
      } else if (passwordStrength.strength === 3) {
        strengthLevel = 'Medium';
        strengthColor = 'orange';
      }
      
      strengthText.textContent = `Password Strength: ${strengthLevel}`;
      strengthText.style.color = strengthColor;
      strengthContainer.appendChild(strengthText);
      strengthContainer.style.display = 'block';
      
      // Update password rules
      // Update rule indicators based on password strength
      const rules = document.querySelectorAll('.password-rule');
      if (rules.length > 0) {
        document.getElementById('rule-length').style.color = passwordStrength.length ? 'green' : 'red';
        document.getElementById('rule-uppercase').style.color = passwordStrength.upper ? 'green' : 'red';
        document.getElementById('rule-lowercase').style.color = passwordStrength.lower ? 'green' : 'red';
        document.getElementById('rule-number').style.color = passwordStrength.number ? 'green' : 'red';
        document.getElementById('rule-special').style.color = passwordStrength.special ? 'green' : 'red';
      }
      
      if (!passwordStrength.isStrong && passwordInput.value) {
        showError(passwordInput, 'Password is too weak.');
      }
    }
  });
  
  confirmPasswordInput?.addEventListener('input', () => {
    clearError(confirmPasswordInput);
    if (confirmPasswordInput.value !== passwordInput.value) {
      showError(confirmPasswordInput, 'Passwords do not match.');
    }
  });

  birthDateInput?.addEventListener('change', () => {
    const ageInput = document.getElementById('age');
    const birthdateError = document.getElementById('birthdate-error');
    
    if (birthDateInput.value) {
      const age = calculateAge(birthDateInput.value);
      
      if (age < 16 || age > 60) {
        showError(birthDateInput, 'Invalid Birthdate. Please try again.');
        ageInput.value = ''; // Clear age field if invalid birthdate
      } else {
        ageInput.value = age; // Set age if valid birthdate
        clearError(birthDateInput); // Explicitly clear error when valid
        // Ensure the error message container is hidden and empty
        if (birthdateError) {
          birthdateError.innerHTML = '';
          birthdateError.classList.remove('show');
        }
      }
    } else {
      ageInput.value = ''; // Clear age field if no birthdate
    }
  });

  familyNameInput?.addEventListener('input', () => {
    validateNameInput(familyNameInput);
  });

  givenNameInput?.addEventListener('input', () => {
    validateNameInput(givenNameInput);
  });

  middleInitialInput?.addEventListener('input', () => {
    validateMiddleInitial(middleInitialInput);
  });

  // Function to check if store name exists (placeholder)
  async function checkStoreNameExists(storeName) {
    // This would normally query the database to check if the store name exists
    // For now, return false as a placeholder
    return false;
  }
  
  // Add store name validation
  storeNameInput?.addEventListener('blur', async () => {
    clearError(storeNameInput);
    if (storeNameInput.value.trim() !== '') {
      const storeExists = await checkStoreNameExists(storeNameInput.value);
      if (storeExists) {
        showError(storeNameInput, 'This store name is already registered. Please try a different name.');
      }
    }
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    // Validate all inputs before submission
    let isValid = true;
    const inputs = [
      familyNameInput,
      givenNameInput,
      middleInitialInput,
      birthDateInput,
      ageInput,
      emailInput,
      passwordInput,
      confirmPasswordInput,
      storeNameInput,
      storeDescriptionInput
    ];

    // Check if store name already exists
    if (storeNameInput.value.trim() !== '') {
      // Clear any previous errors
      clearError(storeNameInput);
      
      const storeExists = await checkStoreNameExists(storeNameInput.value);
      if (storeExists) {
        showError(storeNameInput, 'This store name is already registered. Please try a different name.');
        // Create specific error display for store name
        const storeErrorContainer = document.getElementById('store-error');
        if (storeErrorContainer) {
          storeErrorContainer.innerHTML = '<i class="fas fa-exclamation-circle"></i> This store name is already registered. Please try a different name.';
          storeErrorContainer.classList.add('show');
        }
        isValid = false;
      }
    }

    inputs.forEach(input => {
      clearError(input);
      switch(input.id) {
        case 'familyName':
        case 'givenName':
          if (input.value.trim() === '') {
            showError(input, `${input.placeholder.replace('*', '').trim()} is required`);
            isValid = false;
          }
          break;
        case 'birthDate':
          if (!validateBirthDateInput(input)) isValid = false;
          break;
        case 'age':
          if (input.value.trim() === '') {
            showError(input, 'Please enter a valid birthdate to calculate age');
            isValid = false;
          }
          break;
        case 'email':
          if (!input.value.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
            showError(input, 'Please enter a valid email address.');
            isValid = false;
          }
          break;
        case 'password':
          const passwordStrength = checkPasswordStrength(input.value);
          if (!passwordStrength.isValid) {
            showError(input, '');
            isValid = false;
          }
          break;
        case 'confirm-password':
          if (input.value !== passwordInput.value) {
            showError(input, 'Passwords do not match.');
            isValid = false;
          }
          break;
        case 'storeName':
        case 'storeDescription':
          if (input.value.trim() === '') {
            showError(input, `${input.placeholder.replace('*', '').trim()} is required`);
            isValid = false;
          }
          break;
      }
    });

    if (!isValid) return;
    
    // Check if user has viewed and agreed to both terms and privacy policy
    const termsCheckbox = document.getElementById('termsCheckbox');
    if (!agreedToTerms || !agreedToPrivacy) {
      showError(termsCheckbox, 'You must view and agree to both Terms and Privacy Policy');
      return;
    }
    
    if (!termsCheckbox.checked) {
      showError(termsCheckbox, 'You must check the box to agree to the Terms and Privacy Policy');
      return;
    }
    
    // Disable submit button and show loading
    submitButton.disabled = true;
    const originalButtonText = submitButton.textContent;
    submitButton.innerHTML = `
      <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
      Loading...
    `;

    try {
      // Firebase v8 auth syntax
      const userCredential = await firebase.auth().createUserWithEmailAndPassword(emailInput.value, passwordInput.value);
      const user = userCredential.user;
      
      // Store vendor data in Firestore (including password)
      await storeVendorData(user, passwordInput.value);
      
      // Store user ID in session storage for document submission page
      sessionStorage.setItem('tempUserId', user.uid);
      
      // Redirect to DocumentSubVendor
      window.location.href = '../DocumentSubVendor/DocumentSubVendor.html';
    } catch (error) {
      console.error(error);
      
      // Re-enable button and restore original text
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonText;
      
      // Handle specific errors
      if (error.code === 'auth/email-already-in-use') {
        showError(emailInput, 'Email is already registered.');
      } else if (error.code === 'auth/invalid-email') {
        showError(emailInput, 'Invalid email address.');
      } else {
        showError(emailInput, 'An error occurred during signup. Please try again.');
      }
    }
  });
});
