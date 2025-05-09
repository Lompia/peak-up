import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  createUserWithEmailAndPassword 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  setDoc 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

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

function initializePasswordFields() {
  const passwordFields = [
    { id: 'password', icon: document.querySelector('#password ~ .password-toggle i') },
    { id: 'confirm-password', icon: document.querySelector('#confirm-password ~ .password-toggle i') }
  ];
  
  passwordFields.forEach(field => {
    const input = document.getElementById(field.id);
    if (input) {
      input.type = 'password';
    }
    if (field.icon) {
      field.icon.className = 'fas fa-eye-slash';
    }
  });
}

function validateNameInput(input) {
  return /^[A-Za-z]+$/.test(input.value.trim());
}

function validateMiddleInitial(input) {
  return /^[A-Za-z]$/.test(input.value.trim());
}

function validateAgeInput(input) {
  const age = parseInt(input.value);
  return !isNaN(age) && age >= 0 && age <= 100;
}

window.filterPrograms = function() {
  const selectedCollege = document.getElementById("college").value;
  const programSelect = document.getElementById("program");
  const yearSelect = document.getElementById("yearLevel");
  
  programSelect.disabled = !selectedCollege;
  
  Array.from(programSelect.options).forEach(option => {
    const belongsTo = option.dataset.college;
    if (!belongsTo) return;
    
    option.style.display = belongsTo === selectedCollege ? "block" : "none";
    option.disabled = belongsTo !== selectedCollege;
  });
  
  programSelect.selectedIndex = 0;
  
  Array.from(yearSelect.options).forEach(option => {
    const yearCollege = option.dataset.college;
    if (!yearCollege) return;
    
    const shouldShow = (selectedCollege === "SHS" && yearCollege === "SHS") || 
                      (selectedCollege !== "SHS" && yearCollege === "College");
    
    option.style.display = shouldShow ? "block" : "none";
    option.disabled = !shouldShow;
  });
  
  yearSelect.selectedIndex = 0;
};

document.addEventListener('DOMContentLoaded', function() {

  const form = document.getElementById('studentSignupForm');
  if (!form) return;

  initializePasswordFields();

  filterPrograms();

  const familyNameInput = form.querySelector('input[placeholder="Family Name *"]');
  const givenNameInput = form.querySelector('input[placeholder="Given Name *"]');
  const middleInitialInput = form.querySelector('input[placeholder="Middle Initial"]');
  const ageInput = form.querySelector('input[placeholder="Age *"]');

  [familyNameInput, givenNameInput].forEach(input => {
    input.addEventListener('input', function() {
      if (!validateNameInput(this)) {
        this.value = this.value.replace(/[^A-Za-z]/g, '');
      }
    });
  });

  middleInitialInput.addEventListener('input', function() {
    if (!validateMiddleInitial(this)) {
      this.value = this.value.replace(/[^A-Za-z]/g, '').substring(0, 1);
    }
  });
  
  ageInput.addEventListener('input', function() {
    if (!validateAgeInput(this)) {
      let age = parseInt(this.value);
      if (isNaN(age)) age = 0;
      if (age < 0) age = 0;
      if (age > 100) age = 100;
      this.value = age;
    }
  });
  
  const password = document.getElementById('password');
  const confirmPassword = document.getElementById('confirm-password');
  const strengthDisplay = document.getElementById('password-strength');
  const passwordRules = document.getElementById('password-rules');
  
  password.addEventListener('input', function() {
    const value = password.value;
    const strength = {
      length: value.length >= 8,
      upper: /[A-Z]/.test(value),
      lower: /[a-z]/.test(value),
      number: /[0-9]/.test(value),
      special: /[^A-Za-z0-9]/.test(value)
    };
    
    const strengthScore = Object.values(strength).filter(Boolean).length;
    const strengthText = ['Weak', 'Medium', 'Strong'][Math.min(2, Math.floor(strengthScore/2))];
    const strengthColor = ['red', 'orange', 'green'][Math.min(2, Math.floor(strengthScore/2))];
    
    if (strengthDisplay) {
      strengthDisplay.textContent = `Password Strength: ${strengthText}`;
      strengthDisplay.style.color = strengthColor;
    }
    
    document.getElementById('rule-length').style.color = strength.length ? 'green' : 'gray';
    document.getElementById('rule-uppercase').style.color = strength.upper ? 'green' : 'gray';
    document.getElementById('rule-lowercase').style.color = strength.lower ? 'green' : 'gray';
    document.getElementById('rule-number').style.color = strength.number ? 'green' : 'gray';
    document.getElementById('rule-special').style.color = strength.special ? 'green' : 'gray';
  });

  password.addEventListener('focus', function() {
    passwordRules.style.display = 'block';
  });

  password.addEventListener('blur', function() {
    if (password.value === '') {
      passwordRules.style.display = 'none';
    }
  });

  form.addEventListener('submit', async function(e) {
    e.preventDefault();

    if (!validateNameInput(familyNameInput)) {
      alert('Family Name should contain only letters');
      return;
    }
    
    if (!validateNameInput(givenNameInput)) {
      alert('Given Name should contain only letters');
      return;
    }
    
    if (middleInitialInput.value && !validateMiddleInitial(middleInitialInput)) {
      alert('Middle Initial should be exactly one letter');
      return;
    }
    
    if (!validateAgeInput(ageInput)) {
      alert('Age must be between 0 and 100');
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        document.getElementById('email').value.trim(),
        password.value
      );

      const userData = {
        personal: {
          familyName: familyNameInput.value.trim(),
          givenName: givenNameInput.value.trim(),
          middleInitial: middleInitialInput.value.trim(),
          age: parseInt(ageInput.value),
          birthDate: form.querySelector('input[type="date"]').value,
          sex: form.querySelector('select').value
        },
        school: {
          id: form.querySelector('input[placeholder="School ID Number *"]').value.trim(),
          college: document.getElementById('college').value,
          program: document.getElementById('program').value,
          yearLevel: document.getElementById('yearLevel').value
        },
        account: {
          email: document.getElementById('email').value.trim(),
          createdAt: new Date().toISOString(),
          userType: 'student',
          status: 'pending'
        }
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), userData);

      window.location.href = '../DocumentSubStudent/DocumentSubStudent.html';
      
    } catch (error) {
      console.error("Registration error:", error);
      let errorMessage = "Registration failed. Please try again.";
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'This email is already registered.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Password should be at least 6 characters.';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Please enter a valid email address.';
          break;
      }
      
      alert(errorMessage);
    }
  });
});