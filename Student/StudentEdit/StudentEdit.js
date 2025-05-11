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

// Create enhanced reauthentication modal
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
    const container = document.getElementById('password-match-error');
    if (container) container.appendChild(errorElement);
  }
  
  input.classList.add('error');
}

function clearError(input) {
  if (!input) return;
  
  input.classList.remove('error');
  
  const clearContainer = (containerId) => {
    const container = document.getElementById(containerId);
    if (container) container.innerHTML = '';
  };

  if (input.id === 'email') {
    clearContainer('email-error');
  } else if (input.id === 'password') {
    clearContainer('password-feedback');
  } else if (input.id === 'confirm-password') {
    clearContainer('password-match-error');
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
  const form = document.getElementById('studentEditForm');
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
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const collegeSelect = document.getElementById('college');
  const programSelect = document.getElementById('program');
  const yearLevelSelect = document.getElementById('yearLevel');
  const strengthDisplay = document.getElementById('password-strength');
  const passwordRules = document.getElementById('password-rules');
  const saveButton = document.getElementById('submitButton');

  // Initialize form
  window.filterPrograms();

  // Password strength indicator
  if (passwordInput) {
    passwordInput.addEventListener('focus', function() {
      if (passwordRules) passwordRules.style.display = 'block';
      if (strengthDisplay) strengthDisplay.style.display = 'block';
    });

    passwordInput.addEventListener('blur', function() {
      if (passwordRules) passwordRules.style.display = 'none';
      if (strengthDisplay) strengthDisplay.style.display = 'none';
      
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
  if (confirmPasswordInput && passwordInput) {
    confirmPasswordInput.addEventListener('input', function() {
      if (this.value && passwordInput.value) {
        if (this.value !== passwordInput.value) {
          showError(this, 'Passwords do not match');
          showError(passwordInput, 'Passwords do not match');
        } else {
          clearError(this);
          clearError(passwordInput);
        }
      } else {
        clearError(this);
      }
    });

    confirmPasswordInput.addEventListener('blur', function() {
      if (this.value && passwordInput.value && this.value !== passwordInput.value) {
        showError(this, 'Passwords do not match. Please try again.');
        showError(passwordInput, 'Passwords do not match. Please try again.');
      }
    });
  }

  // Load user data
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, "students", user.uid));
      
      if (userDoc.exists()) {
        const userData = userDoc.data();
        
        // Personal Information
        familyNameInput.value = userData.personal?.familyName || '';
        givenNameInput.value = userData.personal?.givenName || '';
        middleInitialInput.value = userData.personal?.middleInitial || '';
        ageInput.value = userData.personal?.age || '';
        birthDateInput.value = userData.personal?.birthDate || '';
        sexSelect.value = userData.personal?.sex || 'Male';
        
        // School Information (including student ID)
        schoolIdInput.value = userData.school?.id || '';
        collegeSelect.value = userData.school?.college || '';
        programSelect.value = userData.school?.program || '';
        yearLevelSelect.value = userData.school?.yearLevel || '';
        
        // User Information
        emailInput.value = userData.account?.email || user.email || '';
        
        // Store current password for verification if needed
        passwordInput.dataset.currentPassword = userData.account?.password || '';
        
        // Enable program selection based on college
        window.filterPrograms();
      }
    } catch (error) {
      console.error("Error loading user data:", error);
      showError(document.getElementById('email'), "Error loading profile data. Please try again later.");
    }
  });

  // Form submission
  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    // Change button to loading state
    if (saveButton) {
      saveButton.disabled = true;
      saveButton.innerHTML = `
        <span class="loading-spinner"></span>
        Saving...
      `;
      saveButton.style.opacity = '0.8';
    }

    // Validate all fields
    let isValid = true;
    
    // First check password match if password was changed
    if (passwordInput.value && confirmPasswordInput.value && passwordInput.value !== confirmPasswordInput.value) {
      showError(confirmPasswordInput, 'Passwords do not match. Please try again.');
      showError(passwordInput, 'Passwords do not match. Please try again.');
      isValid = false;
    }

    // Validate password strength if password was changed
    if (passwordInput.value) {
      const { isValid: isPasswordValid, feedback } = checkPasswordStrength(passwordInput.value);
      if (!isPasswordValid) {
        showError(passwordInput, feedback);
        isValid = false;
      }
    }
    
    if (!isValid) {
      // Reset button state
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.innerHTML = 'Save Changes';
        saveButton.style.opacity = '1';
      }
      
      // Scroll to first error
      const firstError = form.querySelector('.error');
      if (firstError) {
        firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    try {
      const user = auth.currentUser;
      if (!user) throw new Error("User not authenticated");

      // Prepare updated data
      const updatedData = {
        personal: {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: parseInt(ageInput.value),
          birthDate: birthDateInput.value,
          sex: sexSelect.value
        },
        school: {
          id: schoolIdInput.value.trim(), // Ensure student ID is included
          college: collegeSelect.value,
          program: programSelect.value,
          yearLevel: yearLevelSelect.value
        }
      };

      // Check if password is being changed
      const isChangingPassword = passwordInput.value && 
                                passwordInput.value !== passwordInput.dataset.currentPassword;

      if (isChangingPassword) {
        // Show reauthentication modal
        authModal.style.display = 'flex';
        
        // Set up modal handlers
        const currentPasswordInput = document.getElementById('current-password');
        const authError = document.getElementById('auth-error');
        const confirmButton = document.getElementById('confirm-auth');
        const confirmText = document.getElementById('confirm-text');
        
        // Clear previous errors
        authError.textContent = '';
        currentPasswordInput.classList.remove('error');
        
        return new Promise((resolve) => {
          confirmButton.onclick = async () => {
            const currentPassword = currentPasswordInput.value;
            
            if (!currentPassword) {
              currentPasswordInput.classList.add('error');
              authError.textContent = 'Please enter your current password';
              return;
            }
            
            try {
              // Set button to loading state
              confirmButton.disabled = true;
              confirmText.innerHTML = `
                <span class="loading-spinner"></span>
                Confirming...
              `;
              
              // Reauthenticate user
              const credential = EmailAuthProvider.credential(
                user.email, 
                currentPassword
              );
              await reauthenticateWithCredential(user, credential);
              
              // Update password in Auth
              await updatePassword(user, passwordInput.value);
              
              // Update Firestore with new password
              updatedData.account = {
                password: passwordInput.value,
                passwordMetadata: {
                  lastChanged: new Date().toISOString(),
                  strength: checkPasswordStrength(passwordInput.value).score
                }
              };
              
              // Update all data in Firestore
              await updateDoc(doc(db, "students", user.uid), updatedData);
              
              // Show success state
              confirmText.innerHTML = `
                <i class="fas fa-check"></i>
                Success!
              `;
              
              // Wait briefly to show success
              await new Promise(resolve => setTimeout(resolve, 1500));
              
              authModal.style.display = 'none';
              window.location.href = "../StudentProfile/StudentProfile.html?success=true";
              resolve();
            } catch (authError) {
              console.error("Reauthentication failed:", authError);
              currentPasswordInput.classList.add('error');
              document.getElementById('auth-error').textContent = 
                "Incorrect password. Please try again.";
              currentPasswordInput.value = '';
              
              // Reset button state
              confirmButton.disabled = false;
              confirmText.textContent = 'Confirm';
              resolve();
            }
          };
          
          document.getElementById('cancel-auth').onclick = () => {
            authModal.style.display = 'none';
            if (saveButton) {
              saveButton.disabled = false;
              saveButton.innerHTML = 'Save Changes';
              saveButton.style.opacity = '1';
            }
            resolve();
          };
        });
      } else {
        // No password change - just update other fields
        await updateDoc(doc(db, "students", user.uid), updatedData);
        window.location.href = "../StudentProfile/StudentProfile.html?success=true";
      }
    } catch (error) {
      console.error("Update error:", error);
      
      // Reset button state
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.innerHTML = 'Save Changes';
        saveButton.style.opacity = '1';
      }
      
      showError(document.getElementById('email'), `Update failed: ${error.message}`);
    }
  });
});