import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged,
  updatePassword,
  EmailAuthProvider,
  reauthenticateWithCredential
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc,
  updateDoc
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

// Create reauthentication modal
const authModal = document.createElement('div');
authModal.id = 'auth-modal';
authModal.style.display = 'none';
authModal.innerHTML = `
  <div class="modal-content">
    <h3>Reauthentication Required</h3>
    <p>Please enter your current password to change your password:</p>
    <div class="password-container">
      <input type="password" id="current-password" placeholder="Current Password" required>
      <button type="button" class="password-toggle" onclick="togglePasswordVisibility('current-password', this)">
        <i class="fas fa-eye-slash"></i>
      </button>
    </div>
    <div id="auth-error" class="error-message"></div>
    <div class="modal-buttons">
      <button id="cancel-auth" class="cancel-button">Cancel</button>
      <button id="confirm-auth" class="next-button">
        <span id="confirm-text">Confirm</span>
      </button>
    </div>
  </div>
`;
document.body.appendChild(authModal);

// Global functions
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

// Error handling
function showError(input, message) {
  if (!input) return;
  
  clearError(input);
  
  const errorElement = document.createElement('div');
  errorElement.className = 'error-message show';
  errorElement.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;
  
  // Position error message correctly based on field type
  if (input.id === 'email') {
    const container = document.getElementById('email-error');
    if (container) {
      container.innerHTML = '';
      container.appendChild(errorElement);
      container.style.display = 'block';
      container.style.top = '45px';
      container.style.width = '100%';
    }
  } else if (input.id === 'password') {
    const container = document.getElementById('password-strength');
    if (container) {
      container.innerHTML = '';
      container.appendChild(errorElement);
      container.style.display = 'block';
      container.style.top = '45px';
      container.style.width = '100%';
    }
  } else if (input.id === 'confirm-password') {
    const container = document.getElementById('password-match-error');
    if (container) {
      container.innerHTML = '';
      container.appendChild(errorElement);
      container.style.display = 'block';
      container.style.top = '45px';
      container.style.width = '100%';
    }
  } else if (input.id === 'birthDate' || input.id === 'facultyId') {
    let errorContainer = input.parentElement?.querySelector('.error-container');
    if (!errorContainer) {
      errorContainer = document.createElement('div');
      errorContainer.className = 'error-container';
      input.parentElement?.appendChild(errorContainer);
    }
    errorContainer.appendChild(errorElement);
  }
  
  if (['birthDate', 'facultyId', 'email', 'password', 'confirm-password', 'familyName', 'givenName'].includes(input.id)) {
    input.classList.add('error');
  }
}

function clearError(input) {
  if (!input) return;
  
  if (['birthDate', 'facultyId', 'email', 'password', 'confirm-password', 'familyName', 'givenName'].includes(input.id)) {
    input.classList.remove('error');
  }
  
  const clearContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (container) {
      container.innerHTML = '';
      container.style.display = 'none';
    }
  };

  if (input.id === 'email') {
    clearContainer('email-error');
  } else if (input.id === 'password') {
    clearContainer('password-strength');
  } else if (input.id === 'confirm-password') {
    clearContainer('password-match-error');
  } else if (input.id === 'birthDate' || input.id === 'facultyId') {
    const errorContainer = input.parentElement?.querySelector('.error-container');
    if (errorContainer) errorContainer.remove();
  }
}

// Password strength checker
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

// Calculate age from birth date
function calculateAge(birthDateString) {
  if (!birthDateString) return null;
  
  try {
    const birthDate = new Date(birthDateString);
    const today = new Date();
    
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDifference = today.getMonth() - birthDate.getMonth();
    
    if (monthDifference < 0 || (monthDifference === 0 && today.getDate() < birthDate.getDate())) {
      age--;
    }
    
    return age;
  } catch (error) {
    console.error("Error calculating age:", error);
    return null;
  }
}

// Load faculty data
async function loadFacultyData(user) {
  try {
    // Check for data in sessionStorage first
    const sessionData = sessionStorage.getItem('facultyEditData');
    let facultyData;
    
    if (sessionData) {
      // Use data from sessionStorage
      facultyData = JSON.parse(sessionData);
      console.log('Loading faculty data from sessionStorage');
      
      // Clear sessionStorage after using it
      sessionStorage.removeItem('facultyEditData');
    } else {
      // Fallback to fetching from Firestore
      console.log('Fetching faculty data from Firestore');
      const docRef = doc(db, "faculty", user.uid);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        facultyData = docSnap.data();
      } else {
        console.log("No faculty data found!");
        return;
      }
    }
    
    // Populate form fields directly by ID
    const familyNameInput = document.getElementById('familyName');
    const givenNameInput = document.getElementById('givenName');
    const middleInitialInput = document.getElementById('middleInitial');
    const ageInput = document.getElementById('age');
    const birthDateInput = document.getElementById('birthDate');
    const sexSelect = document.getElementById('sex');
    const facultyIdInput = document.getElementById('facultyId');
    const emailInput = document.getElementById('email');
    
    if (familyNameInput) familyNameInput.value = facultyData.personal?.familyName || '';
    if (givenNameInput) givenNameInput.value = facultyData.personal?.givenName || '';
    if (middleInitialInput) middleInitialInput.value = facultyData.personal?.middleInitial || '';
    if (ageInput) ageInput.value = facultyData.personal?.age || '';
    if (birthDateInput) birthDateInput.value = facultyData.personal?.birthDate || '';
    if (sexSelect) sexSelect.value = facultyData.personal?.sex || '';
    if (facultyIdInput) facultyIdInput.value = facultyData.school?.id || '';
    if (emailInput) emailInput.value = facultyData.account?.email || '';
    
    // Set readonly fields
    if (emailInput) emailInput.readOnly = true;
    if (facultyIdInput) facultyIdInput.readOnly = true;
    if (ageInput) ageInput.readOnly = true;
    
    console.log("Faculty data loaded successfully!");
  } catch (error) {
    console.error("Error loading faculty data:", error);
  }
}

// Form submission
async function handleFormSubmit(e) {
  e.preventDefault();
  
  // Get form elements
  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const birthDateInput = document.getElementById('birthDate');
  const sexSelect = document.getElementById('sex');
  const facultyIdInput = document.getElementById('facultyId');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  
  let isValid = true;
  
  // Validate required fields
  if (!familyNameInput.value.trim()) {
    showError(familyNameInput, 'Family name is required');
    isValid = false;
  } else {
    clearError(familyNameInput);
  }
  
  if (!givenNameInput.value.trim()) {
    showError(givenNameInput, 'Given name is required');
    isValid = false;
  } else {
    clearError(givenNameInput);
  }
  
  if (!birthDateInput.value) {
    showError(birthDateInput, 'Birth date is required');
    isValid = false;
  } else {
    clearError(birthDateInput);
  }
  
  if (!sexSelect.value) {
    showError(sexSelect, 'Sex is required');
    isValid = false;
  } else {
    clearError(sexSelect);
  }
  
  // Validate password fields if entered
  if (passwordInput.value || confirmPasswordInput.value) {
    if (!passwordInput.value) {
      showError(passwordInput, 'Password is required');
      isValid = false;
    } else {
      const { isValid: isPasswordValid, feedback } = checkPasswordStrength(passwordInput.value);
      if (!isPasswordValid) {
        showError(passwordInput, feedback);
        isValid = false;
      } else {
        clearError(passwordInput);
      }
    }
    
    if (!confirmPasswordInput.value) {
      showError(confirmPasswordInput, 'Please confirm your password');
      isValid = false;
    } else if (passwordInput.value !== confirmPasswordInput.value) {
      showError(confirmPasswordInput, 'Passwords do not match');
      isValid = false;
    } else {
      clearError(confirmPasswordInput);
    }
  } else {
    // If both are empty, clear any errors
    clearError(passwordInput);
    clearError(confirmPasswordInput);
  }
  
  if (!isValid) {
    const firstError = document.querySelector('.error');
    if (firstError) firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  
  // Show loading state
  const saveButton = document.getElementById('submitButton');
  const originalButtonText = saveButton.innerHTML;
  saveButton.disabled = true;
  saveButton.innerHTML = `<span class="loading-spinner"></span> Saving...`;
  
  try {
    // Get current user
    const user = auth.currentUser;
    if (!user) throw new Error("No authenticated user found");
    
    // Prepare updated data
    const updatedData = {
      personal: {
        familyName: familyNameInput.value.trim(),
        givenName: givenNameInput.value.trim(),
        middleInitial: middleInitialInput.value.trim(),
        age: parseInt(document.getElementById('age').value),
        birthDate: birthDateInput.value,
        sex: sexSelect.value
      },
      school: {
        id: facultyIdInput.value.trim()
      },
      account: {
        email: document.getElementById('email').value.trim()
      }
    };
    
    // Check if password needs to be updated
    if (passwordInput.value) {
      // Show the reauthentication modal
      const authModal = document.getElementById('auth-modal');
      const authError = document.getElementById('auth-error');
      const confirmAuthButton = document.getElementById('confirm-auth');
      const cancelAuthButton = document.getElementById('cancel-auth');
      const currentPasswordInput = document.getElementById('current-password');
      const confirmText = document.getElementById('confirm-text');
      
      authModal.style.display = 'flex';
      if (authError) authError.textContent = '';
      authError.style.display = 'none';
      if (currentPasswordInput) currentPasswordInput.value = '';
      currentPasswordInput.classList.remove('error');
      
      // Handle modal button clicks
      const confirmHandler = async () => {
        const currentPassword = currentPasswordInput.value;
        
        if (!currentPassword) {
          currentPasswordInput.classList.add('error');
          authError.textContent = 'Please enter your current password';
          authError.style.display = 'block';
          return;
        }
        
        try {
          // Update button to show loading
          confirmAuthButton.disabled = true;
          confirmText.innerHTML = `
            <span class="loading-spinner"></span>
            Confirming...
          `;
          
          const credential = EmailAuthProvider.credential(
            user.email,
            currentPassword
          );
          
          // Authenticate user
          await reauthenticateWithCredential(user, credential);
          
          // Update password
          await updatePassword(user, passwordInput.value);
          
          // Add password to updated data
          updatedData.account = {
            ...updatedData.account,
            password: passwordInput.value,
            passwordMetadata: {
              lastChanged: new Date().toISOString(),
              strength: checkPasswordStrength(passwordInput.value).score
            }
          };
          
          // Update the data in Firestore
          await updateDoc(doc(db, "faculty", user.uid), updatedData);
          
          // Show success state
          confirmText.innerHTML = `
            <i class="fas fa-check"></i>
            Success!
          `;
          
          // Wait a moment to show success message
          await new Promise(resolve => setTimeout(resolve, 1500));
          
          // Redirect to profile page with success parameter
          window.location.href = "../FacultyProfile/FacultyProfile.html?success=true";
        } catch (error) {
          console.error("Authentication error:", error);
          
          currentPasswordInput.classList.add('error');
          authError.textContent = "Incorrect password. Please try again.";
          authError.style.display = 'block';
          currentPasswordInput.value = '';
          
          confirmAuthButton.disabled = false;
          confirmText.textContent = 'Confirm';
        }
      };
      
      const cancelHandler = () => {
        authModal.style.display = 'none';
        saveButton.disabled = false;
        saveButton.innerHTML = originalButtonText;
      };
      
      // Remove previous listeners to avoid duplicates
      confirmAuthButton.removeEventListener('click', confirmHandler);
      cancelAuthButton.removeEventListener('click', cancelHandler);
      
      // Add new listeners
      confirmAuthButton.addEventListener('click', confirmHandler);
      cancelAuthButton.addEventListener('click', cancelHandler);
    } else {
      // Just update data without changing password
      await updateDoc(doc(db, "faculty", user.uid), updatedData);
      window.location.href = "../FacultyProfile/FacultyProfile.html?success=true";
    }
  } catch (error) {
    console.error("Error updating profile:", error);
    
    saveButton.disabled = false;
    saveButton.innerHTML = originalButtonText;
    
    // Show general error
    alert("Failed to update profile. Please try again.");
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', function() {
  const form = document.getElementById('facultyEditForm');
  if (!form) return;

  const familyNameInput = document.getElementById('familyName');
  const givenNameInput = document.getElementById('givenName');
  const middleInitialInput = document.getElementById('middleInitial');
  const ageInput = document.getElementById('age');
  const birthDateInput = document.getElementById('birthDate');
  const sexSelect = document.getElementById('sex');
  const facultyIdInput = document.getElementById('facultyId');
  const emailInput = document.getElementById('email');
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const strengthDisplay = document.getElementById('password-strength');
  const passwordRules = document.getElementById('password-rules');
  const saveButton = document.getElementById('submitButton');

  // Setup event listeners
  form.addEventListener('submit', handleFormSubmit);
  
  // Add cancel button event listener
  const cancelButton = document.getElementById('cancel-button');
  if (cancelButton) {
    cancelButton.addEventListener('click', function(e) {
      e.preventDefault();
      const href = this.getAttribute('href');
      
      // Set loading flag in sessionStorage to indicate we're coming from cancel
      sessionStorage.setItem('facultyProfileLoading', 'true');
      
      // Show loading state
      cancelButton.disabled = true;
      cancelButton.innerHTML = `<span class="loading-spinner"></span> Loading...`;
      
      // Navigate to the profile page after a short delay
      setTimeout(() => {
        window.location.href = href;
      }, 500);
    });
  }
  
  // Check if user is authenticated
  onAuthStateChanged(auth, (user) => {
    if (user) {
      // User is signed in, load their data
      loadFacultyData(user);
    } else {
      // User is not signed in, redirect to login
      window.location.href = "../../CustomerLogin/AreYou/AreYou.html";
    }
  });
  
  // Set up password field behavior
  if (passwordInput) {
    passwordInput.addEventListener('focus', function() {
      if (passwordRules) passwordRules.style.display = 'block';
      if (strengthDisplay && !strengthDisplay.querySelector('.error-message')) {
        strengthDisplay.style.display = 'block';
      }
    });

    passwordInput.addEventListener('blur', function() {
      if (passwordRules) passwordRules.style.display = 'none';
      
      if (this.value) {
        const { isValid, feedback } = checkPasswordStrength(this.value);
        if (!isValid) {
          showError(this, feedback);
        } else {
          clearError(this);
          // Only hide strength if no error is shown
          if (strengthDisplay && !strengthDisplay.querySelector('.error-message')) {
            strengthDisplay.style.display = 'none';
          }
        }
      } else {
        clearError(this);
        if (strengthDisplay) strengthDisplay.style.display = 'none';
      }
    });

    passwordInput.addEventListener('input', function() {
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

  if (confirmPasswordInput && passwordInput) {
    confirmPasswordInput.addEventListener('input', function() {
      if (!this.value) {
        showError(this, 'Please confirm your password');
      } else if (this.value && passwordInput.value && this.value !== passwordInput.value) {
        showError(this, 'Passwords do not match');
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
  
  // Set up birth date handling
  if (birthDateInput && ageInput) {
    birthDateInput.addEventListener('change', function() {
      const birthDate = new Date(this.value);
      const currentYear = new Date().getFullYear();
      const birthYear = birthDate.getFullYear();
      const age = calculateAge(this.value);
      
      if (birthYear > currentYear - 16) {
        showError(this, 'Invalid Birthdate. Please try again.');
        this.value = '';
        if (ageInput) ageInput.value = '';
      } else if (age && ageInput) {
        ageInput.value = age;
        clearError(this);
      }
    });
  }
  
  // Set up name input validation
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
});