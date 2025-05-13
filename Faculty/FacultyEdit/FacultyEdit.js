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

// Load faculty data
async function loadFacultyData(user) {
  try {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) loadingIndicator.style.display = 'block';
    
    const userDoc = await getDoc(doc(db, "faculty", user.uid));
    
    if (userDoc.exists()) {
      const facultyData = userDoc.data();

      // Personal Information
      document.getElementById('givenName').value = facultyData.personal?.givenName || '';
      document.getElementById('familyName').value = facultyData.personal?.familyName || '';
      document.getElementById('middleInitial').value = facultyData.personal?.middleInitial || '';
      document.getElementById('age').value = facultyData.personal?.age || '';
      document.getElementById('birthDate').value = facultyData.personal?.birthDate || '';
      document.getElementById('sex').value = facultyData.personal?.sex || 'Male';

      // School Information (faculty ID is read-only)
      const facultyIdInput = document.getElementById('faculty-id');
      if (facultyIdInput) {
        facultyIdInput.value = facultyData.school?.id || '';
        facultyIdInput.readOnly = true;
      }

      // Department Information
      document.getElementById('department').value = facultyData.school?.department || '';

      // Account Information (email is read-only)
      const emailInput = document.getElementById('email');
      if (emailInput) {
        emailInput.value = facultyData.account?.email || user.email || '';
        emailInput.readOnly = true;
      }

      // Store current password for verification
      const passwordInput = document.getElementById('password');
      if (passwordInput) {
        passwordInput.dataset.currentPassword = facultyData.account?.password || '';
      }
    }
  } catch (error) {
    console.error("Error loading faculty data:", error);
    showError(document.getElementById('email'), "Error loading profile data. Please try again later.");
  } finally {
    const loadingIndicator = document.getElementById('loading-indicator');
    if (loadingIndicator) loadingIndicator.style.display = 'none';
  }
}

// Form submission
async function handleFormSubmit(e) {
  e.preventDefault();
  const form = e.target;
  const saveButton = document.getElementById('submitButton');

  // Set loading state
  if (saveButton) {
    saveButton.disabled = true;
    saveButton.innerHTML = `
      <span class="loading-spinner"></span>
      Saving...
    `;
  }

  // Validate form
  const passwordInput = document.getElementById('password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  
  if (passwordInput?.value && confirmPasswordInput?.value && 
      passwordInput.value !== confirmPasswordInput.value) {
    showError(confirmPasswordInput, 'Passwords do not match');
    showError(passwordInput, 'Passwords do not match');
    if (saveButton) {
      saveButton.disabled = false;
      saveButton.innerHTML = 'Save Changes';
    }
    return;
  }

  if (passwordInput?.value) {
    const { isValid, feedback } = checkPasswordStrength(passwordInput.value);
    if (!isValid) {
      showError(passwordInput, feedback);
      if (saveButton) {
        saveButton.disabled = false;
        saveButton.innerHTML = 'Save Changes';
      }
      return;
    }
  }

  try {
    const user = auth.currentUser;
    if (!user) throw new Error("User not authenticated");

    // Prepare updated data
    const updatedData = {
      personal: {
        givenName: document.getElementById('givenName').value.trim(),
        familyName: document.getElementById('familyName').value.trim(),
        middleInitial: document.getElementById('middleInitial').value.trim(),
        age: parseInt(document.getElementById('age').value) || 0,
        birthDate: document.getElementById('birthDate').value,
        sex: document.getElementById('sex').value
      },
      school: {
        id: document.getElementById('faculty-id').value.trim(),
        department: document.getElementById('department').value.trim()
      }
    };

    // Handle password change if needed
    const newPassword = passwordInput?.value;
    const currentPassword = passwordInput?.dataset.currentPassword;
    const isChangingPassword = newPassword && newPassword !== currentPassword;

    if (isChangingPassword) {
      // Show reauthentication modal
      authModal.style.display = 'flex';
      
      return new Promise((resolve) => {
        document.getElementById('confirm-auth').onclick = async () => {
          const currentPasswordInput = document.getElementById('current-password');
          const authError = document.getElementById('auth-error');
          
          if (!currentPasswordInput.value) {
            authError.textContent = 'Please enter your current password';
            return;
          }

          try {
            // Reauthenticate
            const credential = EmailAuthProvider.credential(
              user.email, 
              currentPasswordInput.value
            );
            await reauthenticateWithCredential(user, credential);
            
            // Update password
            await updatePassword(user, newPassword);
            
            // Update Firestore with new password
            updatedData.account = {
              password: newPassword,
              passwordMetadata: {
                lastChanged: new Date().toISOString(),
                strength: checkPasswordStrength(newPassword).score
              }
            };

            // Update all data
            await updateDoc(doc(db, "faculty", user.uid), updatedData);
            
            // Redirect on success
            window.location.href = "../FacultyProfile/FacultyProfile.html?success=true";
            resolve();
          } catch (error) {
            console.error("Reauthentication failed:", error);
            authError.textContent = "Incorrect password. Please try again.";
            currentPasswordInput.value = '';
          }
        };

        document.getElementById('cancel-auth').onclick = () => {
          authModal.style.display = 'none';
          if (saveButton) {
            saveButton.disabled = false;
            saveButton.innerHTML = 'Save Changes';
          }
          resolve();
        };
      });
    } else {
      // No password change - just update other fields
      await updateDoc(doc(db, "faculty", user.uid), updatedData);
      window.location.href = "../FacultyProfile/FacultyProfile.html?success=true";
    }
  } catch (error) {
    console.error("Update error:", error);
    showError(document.getElementById('email'), `Update failed: ${error.message}`);
  } finally {
    if (saveButton && !authModal.style.display === 'flex') {
      saveButton.disabled = false;
      saveButton.innerHTML = 'Save Changes';
    }
  }
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('facultyEditForm');
  if (form) {
    form.addEventListener('submit', handleFormSubmit);
  }

  // Password strength indicators
  const passwordInput = document.getElementById('password');
  if (passwordInput) {
    passwordInput.addEventListener('input', function() {
      const value = this.value;
      const { length, upper, lower, number, special } = checkPasswordStrength(value);
      
      // Update visual indicators
      document.getElementById('rule-length').style.color = length ? 'green' : 'red';
      document.getElementById('rule-uppercase').style.color = upper ? 'green' : 'red';
      document.getElementById('rule-lowercase').style.color = lower ? 'green' : 'red';
      document.getElementById('rule-number').style.color = number ? 'green' : 'red';
      document.getElementById('rule-special').style.color = special ? 'green' : 'red';
    });
  }

  // Auth state listener
  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadFacultyData(user);
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    }
  });
});