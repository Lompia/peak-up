// Firebase configuration object
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase variables at global scope but don't initialize yet
let auth;
let db;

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

  input.classList.add('error');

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
  
  input.classList.remove('error');
  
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
  
  if (!isValid && value !== '') {
    input.value = value.replace(/[^A-Za-z]/g, '');
  }
  
  return input.value.trim() !== '';
}

function validateMiddleInitial(input) {
  if (!input) return false;
  const value = input.value.trim();
  
  if (value.length > 1) {
    input.value = value.charAt(0);
  }
  
  if (value !== '' && !/^[A-Za-z]$/.test(value)) {
    input.value = value.replace(/[^A-Za-z]/g, '');
  }
  
  return true; 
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
    document.getElementById('age').value = ''; 
    return false;
  }
  
  document.getElementById('age').value = age;
  clearError(input); 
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
  
  const strength = {
    length: password.length >= minLength,
    upper: hasUppercase,
    lower: hasLowercase,
    number: hasNumber,
    special: hasSpecialChar
  };
  
  const rulesFollowed = Object.values(strength).filter(Boolean).length;
  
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

async function checkStoreNameExists(storeName) {
  if (!storeName) return false;
  
  try {
    const querySnapshot = await db.collection('vendors')
      .where('store.name', '==', storeName.trim())
      .get();
    
    return !querySnapshot.empty;
  } catch (error) {
    console.error('Error checking store name:', error);
    return false;
  }
}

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
      passwordHash: btoa(password) 
    }
  };
  
  await db.collection('vendors').doc(user.uid).set(vendorData);
  return vendorData;
}

let agreedToTerms = false;
let agreedToPrivacy = false;

window.showTerms = function() {
  document.getElementById('terms-modal').classList.add('show');
  document.body.style.overflow = 'hidden'; 
};

window.closeTerms = function() {
  document.getElementById('terms-modal').classList.remove('show');
  document.body.style.overflow = ''; 
};

window.showPrivacy = function() {
  document.getElementById('privacy-modal').classList.add('show');
  document.body.style.overflow = 'hidden'; 
};

window.closePrivacy = function() {
  document.getElementById('privacy-modal').classList.remove('show');
  document.body.style.overflow = ''; 
};

window.agreeToTerms = function() {
  agreedToTerms = true;
  closeTerms();
  updateCheckboxState();
};

window.agreeToPrivacy = function() {
  agreedToPrivacy = true;
  closePrivacy();
  updateCheckboxState();
};

function updateCheckboxState() {
  const termsCheckbox = document.getElementById('termsCheckbox');
  if (agreedToTerms && agreedToPrivacy) {
    termsCheckbox.disabled = false;
    termsCheckbox.checked = true;
    clearError(termsCheckbox);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  // Initialize Firebase
  try {
    firebase.initializeApp(firebaseConfig);
    auth = firebase.auth();
    db = firebase.firestore();
    console.log('Firebase initialized successfully');
  } catch (error) {
    console.error('Error initializing Firebase:', error);
  }
  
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

  birthDateInput?.addEventListener('change', () => {
    if (birthDateInput.value) {
      const age = calculateAge(birthDateInput.value);
      ageInput.value = age;

      validateBirthDateInput(birthDateInput);
    }
  });

  emailInput?.addEventListener('input', () => {
    clearError(emailInput);
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailInput.value)) {
      showError(emailInput, 'Please enter a valid email address.');
    }
  });

  if (passwordInput) {
    const passwordRules = document.getElementById('password-rules');
    const strengthDisplay = document.getElementById('password-strength');

    if (passwordRules) passwordRules.style.display = 'none';
    if (strengthDisplay) strengthDisplay.style.display = 'none';
    
    passwordInput.addEventListener('focus', function() {
      const passwordRules = document.getElementById('password-rules');
      
      if (passwordRules) passwordRules.style.display = 'block';
      
      this.dispatchEvent(new Event('input'));
    });

    passwordInput.addEventListener('blur', function() {
      if (!this.value) {
        const passwordRules = document.getElementById('password-rules');
        if (passwordRules) passwordRules.style.display = 'none';
        showError(this, 'Password is required.');
      } else {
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
      
      const strengthDisplay = document.getElementById('password-strength');
      if (strengthDisplay) {
        strengthDisplay.innerHTML = '';
        
        if (value) {
          let strengthLevel;
          if (score <= 1) strengthLevel = 0; 
          else if (score <= 3) strengthLevel = 1; 
          else strengthLevel = 2; 
          
          console.log('Strength level calculation:', score, strengthLevel);
          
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
      
      if (passwordRules) {
        document.getElementById('rule-length').style.color = length ? 'green' : 'red';
        document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
        document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
        document.getElementById('rule-number').style.color = number ? 'green' : 'red';
        document.getElementById('rule-special').style.color = special ? 'green' : 'red';
      }
    });
  }
  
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
        ageInput.value = ''; 
      } else {
        ageInput.value = age;
        clearError(birthDateInput); 
        if (birthdateError) {
          birthdateError.innerHTML = '';
          birthdateError.classList.remove('show');
        }
      }
    } else {
      ageInput.value = ''; 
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

  async function checkStoreNameExists(storeName) {
    
    return false;
  }
  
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

    if (storeNameInput.value.trim() !== '') {

      clearError(storeNameInput);
      
      const storeExists = await checkStoreNameExists(storeNameInput.value);
      if (storeExists) {
        showError(storeNameInput, 'This store name is already registered. Please try a different name.');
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
    
    const termsCheckbox = document.getElementById('termsCheckbox');
    if (!agreedToTerms || !agreedToPrivacy) {
      showError(termsCheckbox, 'You must view and agree to both Terms and Privacy Policy');
      return;
    }
    
    if (!termsCheckbox.checked) {
      showError(termsCheckbox, 'You must check the box to agree to the Terms and Privacy Policy');
      return;
    }
    
    submitButton.disabled = true;
    const originalButtonText = submitButton.textContent;
    submitButton.innerHTML = `
      <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
      Loading...
    `;

    try {
      const userCredential = await firebase.auth().createUserWithEmailAndPassword(emailInput.value, passwordInput.value);
      const user = userCredential.user;
      
      await storeVendorData(user, passwordInput.value);
      
      sessionStorage.setItem('tempUserId', user.uid);
      
      window.location.href = '../DocumentSubVendor/DocumentSubVendor.html';
    } catch (error) {
      console.error(error);
      
      submitButton.disabled = false;
      submitButton.innerHTML = originalButtonText;
      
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
