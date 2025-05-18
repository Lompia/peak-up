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

window.filterPrograms = function() {
  const selectedCollege = document.getElementById("college")?.value;
  const programSelect = document.getElementById("program");
  const yearSelect = document.getElementById("yearLevel");
  
  if (!programSelect || !yearSelect) return;
  
  const currentProgram = programSelect.value;
  const currentYear = yearSelect.value;
  
  programSelect.disabled = !selectedCollege;
  
  Array.from(programSelect.options).forEach(option => {
    const belongsTo = option.dataset.college;
    if (!belongsTo) return;
    
    const shouldShow = belongsTo === selectedCollege;
    option.style.display = shouldShow ? "block" : "none";
    option.disabled = !shouldShow;
  });
  
  if (currentProgram && programSelect.querySelector(`option[value="${currentProgram}"]:not([disabled])`)) {
    programSelect.value = currentProgram;
  } else {
    programSelect.selectedIndex = 0;
  }
  
  Array.from(yearSelect.options).forEach(option => {
    const yearCollege = option.dataset.college;
    if (!yearCollege) return;
    
    const shouldShow = (selectedCollege === "SHS" && yearCollege === "SHS") || 
                     (selectedCollege !== "SHS" && yearCollege === "College");
    option.style.display = shouldShow ? "block" : "none";
    option.disabled = !shouldShow;
  });
  
  if (currentYear && yearSelect.querySelector(`option[value="${currentYear}"]:not([disabled])`)) {
    yearSelect.value = currentYear;
  } else {
    yearSelect.selectedIndex = 0;
  }
};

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

  window.filterPrograms();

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

  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
      return;
    }
    
    try {
      // Check if data is available in sessionStorage first
      const sessionData = sessionStorage.getItem('studentEditData');
      let userData;
      
      if (sessionData) {
        // Use the data from sessionStorage
        userData = JSON.parse(sessionData);
        console.log('Loading data from sessionStorage');
        
        // Clear sessionStorage after using it
        sessionStorage.removeItem('studentEditData');
      } else {
        // Fallback to fetching from Firestore if not available in sessionStorage
        console.log('Fetching data from Firestore');
        const userDoc = await getDoc(doc(db, "students", user.uid));
        if (userDoc.exists()) {
          userData = userDoc.data();
        }
      }
      
      if (userData) {
        // Load Family Name
        if (familyNameInput) {
          familyNameInput.value = userData.personal?.familyName || '';
        }
        
        // Load Given Name
        if (givenNameInput) {
          givenNameInput.value = userData.personal?.givenName || '';
        }
        
        // Load Middle Initial
        if (middleInitialInput) {
          middleInitialInput.value = userData.personal?.middleInitial || '';
        }
        
        // Load Age
        if (ageInput) {
          ageInput.value = userData.personal?.age || '';
        }
        
        // Load Birth Date
        if (birthDateInput) {
          const birthDate = userData.personal?.birthDate || '';
          birthDateInput.value = birthDate;
          
          // Calculate and update age if birth date is available
          if (birthDate) {
            const today = new Date();
            const birthDateObj = new Date(birthDate);
            let age = today.getFullYear() - birthDateObj.getFullYear();
            const monthDiff = today.getMonth() - birthDateObj.getMonth();
            
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDateObj.getDate())) {
              age--;
            }
            
            if (ageInput) {
              ageInput.value = age;
            }
          }
        }
        
        // Load Sex
        if (sexSelect) {
          sexSelect.value = userData.personal?.sex || 'Male';
        }
        
        // Load School ID
        if (schoolIdInput) {
          schoolIdInput.value = userData.school?.id || '';
        }
        
        // Load College
        if (collegeSelect) {
          collegeSelect.value = userData.school?.college || '';
          // Trigger the filter to update program options
          window.filterPrograms();
        }
        
        // Load Program
        if (programSelect) {
          programSelect.value = userData.school?.program || '';
        }
        
        // Load Year Level
        if (yearLevelSelect) {
          yearLevelSelect.value = userData.school?.yearLevel || '';
        }
        
        // Load Email
        if (emailInput) {
          emailInput.value = userData.account?.email || user.email || '';
        }
        
        // Clear password fields
        if (passwordInput) {
          passwordInput.value = '';
        }
        if (confirmPasswordInput) {
          confirmPasswordInput.value = '';
        }
        
        console.log('Profile data loaded successfully');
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
      showError(passwordInput, 'Passwords do not match. Please try again.');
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
      if (!user) throw new Error("User not authenticated");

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
          id: schoolIdInput.value.trim(),
          college: collegeSelect.value,
          program: programSelect.value,
          yearLevel: yearLevelSelect.value
        }
      };

      const isChangingPassword = passwordInput.value && 
          passwordInput.value !== passwordInput.dataset.currentPassword;

      if (isChangingPassword) {

        authModal.style.display = 'flex';

        const currentPasswordInput = document.getElementById('current-password');
        const authError = document.getElementById('auth-error');
        const confirmButton = document.getElementById('confirm-auth');
        const confirmText = document.getElementById('confirm-text');
        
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

              confirmButton.disabled = true;
              confirmText.innerHTML = `
                <span class="loading-spinner"></span>
                Confirming...
              `;

              const credential = EmailAuthProvider.credential(
                user.email, 
                currentPassword
              );
              await reauthenticateWithCredential(user, credential);

              await updatePassword(user, passwordInput.value);

              updatedData.account = {
                password: passwordInput.value,
                passwordMetadata: {
                  lastChanged: new Date().toISOString(),
                  strength: checkPasswordStrength(passwordInput.value).score
                }
              };

              await updateDoc(doc(db, "students", user.uid), updatedData);

              confirmText.innerHTML = `
                <i class="fas fa-check"></i>
                Success!
              `;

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

        await updateDoc(doc(db, "students", user.uid), updatedData);
        window.location.href = "../StudentProfile/StudentProfile.html?success=true";
      }
    } catch (error) {
      console.error("Update error:", error);

      if (saveButton) {
        saveButton.disabled = false;
        saveButton.innerHTML = 'Save Changes';
        saveButton.style.opacity = '1';
      }
      
      showError(document.getElementById('email'), `Update failed: ${error.message}`);
    }
  });
});