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
  
  const authModal = document.getElementById('auth-modal');
  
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
    
    if (input.id === 'email') {
      const container = document.getElementById('email-error');
      if (container) container.textContent = message;
      if (container) container.style.display = 'block';
    } else if (input.id === 'password') {
      const container = document.getElementById('password-error');
      if (container) container.textContent = message;
      if (container) container.style.display = 'block';
    } else if (input.id === 'confirm-password') {
      const container = document.getElementById('password-match-error');
      if (container) container.textContent = message;
      if (container) container.style.display = 'block';
    }
    
    input.classList.add('error');
  }
  
  function clearError(input) {
    if (!input) return;
    
    input.classList.remove('error');
    
    if (input.id === 'email') {
      const container = document.getElementById('email-error');
      if (container) container.style.display = 'none';
    } else if (input.id === 'password') {
      const container = document.getElementById('password-error');
      if (container) container.style.display = 'none';
    } else if (input.id === 'confirm-password') {
      const container = document.getElementById('password-match-error');
      if (container) container.style.display = 'none';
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
      feedback: 'Password is required.'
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
    // Initialize Firebase
    try {
      firebase.initializeApp(firebaseConfig);
      auth = firebase.auth();
      db = firebase.firestore();
      console.log('Firebase initialized successfully');
    } catch (error) {
      console.error('Error initializing Firebase:', error);
    }
  
    const form = document.getElementById('vendorEditForm');
    if (!form) return;
  
    const familyNameInput = document.getElementById('familyName');
    const givenNameInput = document.getElementById('givenName');
    const middleInitialInput = document.getElementById('middleInitial');
    const ageInput = document.getElementById('age');
    const birthDateInput = document.getElementById('birthDate');
    const sexSelect = document.getElementById('sex');
    const storeNameInput = document.getElementById('storeName');
    const storeDescriptionInput = document.getElementById('storeDescription');
    const emailInput = document.getElementById('email');
    const passwordInput = document.getElementById('password');
    const confirmPasswordInput = document.getElementById('confirm-password');
    const strengthDisplay = document.getElementById('password-strength');
    const passwordRules = document.getElementById('password-rules');
    const saveButton = document.getElementById('submitButton');
    
    const errorMessages = document.querySelectorAll('.error-message');
    errorMessages.forEach(msg => {
      msg.style.display = 'none';
    });
  
    if (passwordInput) {
      passwordInput.addEventListener('focus', function() {
        if (passwordRules) passwordRules.style.display = 'block';
        if (strengthDisplay) {
          strengthDisplay.style.display = 'block';
          if (!strengthDisplay.textContent && this.value) {
            const { score } = checkPasswordStrength(this.value);
            const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(score/2))];
            const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(score/2))];
            strengthDisplay.textContent = `Password Strength: ${strengthText}`;
            strengthDisplay.style.color = strengthColor;
          }
        }
      });
  
      passwordInput.addEventListener('blur', function() {
        if (passwordRules) passwordRules.style.display = 'none';
        if (strengthDisplay && !this.value) {
          strengthDisplay.style.display = 'none';
        }
        
        if (this.value && this.value !== '') {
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
        const { length, upper, lower, number, special, score } = checkPasswordStrength(value);
        
        const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(score/2))];
        const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(score/2))];
        
        if (strengthDisplay) {
          strengthDisplay.textContent = `Password Strength: ${strengthText}`;
          strengthDisplay.style.color = strengthColor;
          strengthDisplay.style.display = value ? 'block' : 'none';
        }
  
        if (passwordRules) {
          const ruleLength = document.getElementById('rule-length');
          const ruleUpper = document.getElementById('rule-uppercase');
          const ruleLower = document.getElementById('rule-lowercase');
          const ruleNumber = document.getElementById('rule-number');
          const ruleSpecial = document.getElementById('rule-special');
          
          ruleLength.style.color = length ? 'green' : 'red';
          ruleUpper.style.color = upper ? 'green' : 'red';
          ruleLower.style.color = lower ? 'green' : 'red';
          ruleNumber.style.color = number ? 'green' : 'red';
          ruleSpecial.style.color = special ? 'green' : 'red';
          
          ruleLength.classList.toggle('valid', length);
          ruleUpper.classList.toggle('valid', upper);
          ruleLower.classList.toggle('valid', lower);
          ruleNumber.classList.toggle('valid', number);
          ruleSpecial.classList.toggle('valid', special);
        }
      });
    }
  
    if (confirmPasswordInput && passwordInput) {
      confirmPasswordInput.addEventListener('input', function() {
        if (this.value && passwordInput.value) {
          if (this.value !== passwordInput.value) {
            showError(this, 'Passwords do not match');
          } else {
            clearError(this);
          }
        } else {
          clearError(this);
        }
      });
  
      confirmPasswordInput.addEventListener('blur', function() {
        if (this.value && passwordInput.value && this.value !== passwordInput.value) {
          showError(this, 'Passwords do not match. Please try again.');
        }
      });
    }
  
    auth.onAuthStateChanged(async (user) => {
      if (!user) {
        window.location.href = "../VendorLogin/VendorLogin.html";
        return;
      }
      
      try {
        const sessionData = sessionStorage.getItem('vendorData');
        let userData;
        
        if (sessionData) {
          userData = JSON.parse(sessionData);
          console.log('Loading data from sessionStorage');
          
          sessionStorage.removeItem('vendorData');
        } else {
          console.log('Fetching data from Firestore');
          const userDoc = await db.collection("vendors").doc(user.uid).get();
          if (userDoc.exists) {
            userData = userDoc.data();
          }
        }
        
        if (userData) {
          familyNameInput.value = userData.personal?.familyName || '';
          givenNameInput.value = userData.personal?.givenName || '';
          middleInitialInput.value = userData.personal?.middleInitial || '';
          ageInput.value = userData.personal?.age || '';
          birthDateInput.value = userData.personal?.birthDate || '';
          sexSelect.value = userData.personal?.sex || '';
          
          storeNameInput.value = userData.store?.name || '';
          storeDescriptionInput.value = userData.store?.description || '';
  
          emailInput.value = userData.account?.email || user.email || '';
          
          passwordInput.dataset.currentPassword = userData.account?.password || '';
        }
      } catch (error) {
        console.error("Error loading user data:", error);
        showError(document.getElementById('email'), "Error loading profile data. Please try again later.");
      }
    });
  
    form.addEventListener('submit', async function(e) {
      e.preventDefault();
  
      if (saveButton) {
        saveButton.disabled = true;
        saveButton.innerHTML = `
          <span class="loading-spinner"></span>
          Saving...
        `;
        saveButton.style.opacity = '0.8';
      }
  
      let isValid = true;
  
      if (passwordInput.value && confirmPasswordInput.value && passwordInput.value !== confirmPasswordInput.value) {
        showError(confirmPasswordInput, 'Passwords do not match. Please try again.');
        isValid = false;
      }
  
      if (passwordInput.value) {
        const { isValid: isPasswordValid, feedback } = checkPasswordStrength(passwordInput.value);
        if (!isPasswordValid) {
          showError(passwordInput, feedback);
          isValid = false;
        }
      }
      
      if (!isValid) {
        if (saveButton) {
          saveButton.disabled = false;
          saveButton.innerHTML = 'Save Changes';
          saveButton.style.opacity = '1';
        }
        
        const firstError = form.querySelector('.error');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
  
      try {
        const user = auth.currentUser;
        if (!user) {
          throw new Error('User not authenticated');
        }
  
        const updatedData = {
          personal: {
            familyName: familyNameInput.value,
            givenName: givenNameInput.value,
            middleInitial: middleInitialInput.value,
            age: ageInput.value,
            birthDate: birthDateInput.value,
            sex: sexSelect.value
          },
          store: {
            name: storeNameInput.value,
            description: storeDescriptionInput.value
          },
          account: {
            email: emailInput.value
          }
        };
  
        if (passwordInput.value) {
          authModal.style.display = 'flex';
          
          document.getElementById('cancel-auth').addEventListener('click', function() {
            authModal.style.display = 'none';
            
            if (saveButton) {
              saveButton.disabled = false;
              saveButton.innerHTML = 'Save Changes';
              saveButton.style.opacity = '1';
            }
          });
          
          document.getElementById('confirm-auth').addEventListener('click', async function() {
            const currentPassword = document.getElementById('current-password').value;
            const confirmButton = this;
            const confirmText = document.getElementById('confirm-text');
            const authError = document.getElementById('auth-error');
            
            if (!currentPassword) {
              authError.textContent = 'Please enter your current password';
              return;
            }
            
            confirmButton.disabled = true;
            confirmText.innerHTML = `<span class="loading-spinner"></span> Confirming...`;
             
            try {
              const credential = firebase.auth.EmailAuthProvider.credential(user.email, currentPassword);
              await user.reauthenticateWithCredential(credential);
              
              await user.updatePassword(passwordInput.value);
  
              updatedData.account.passwordHash = btoa(passwordInput.value);
              
              await db.collection("vendors").doc(user.uid).update(updatedData);
              
              confirmText.innerHTML = `
                <i class="fas fa-check"></i>
                Success!
              `;
              
              setTimeout(() => {
                authModal.style.display = 'none';
                window.location.href = "../VendorProfile/VendorProfile.html?success=true";
              }, 1500);
            } catch (error) {
              console.error('Authentication error:', error);
              authError.textContent = 'Incorrect password. Please try again.';
              confirmButton.disabled = false;
              confirmText.textContent = 'Confirm';
            }
          });
        } else {
          await db.collection("vendors").doc(user.uid).update(updatedData);
          window.location.href = "../VendorProfile/VendorProfile.html?success=true";
        }
      } catch (error) {
        console.error('Error updating profile:', error);
        
        if (saveButton) {
          saveButton.disabled = false;
          saveButton.innerHTML = 'Save Changes';
          saveButton.style.opacity = '1';
        }
        
        alert('Error updating profile. Please try again later.');
      }
    });
  });
  