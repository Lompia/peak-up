import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut 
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
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

document.addEventListener('DOMContentLoaded', () => {
  // Password toggle functionality
  const togglePasswordBtn = document.getElementById('togglePasswordBtn');
  const passwordInput = document.getElementById('password');
  const toggleIcon = document.getElementById('toggleIcon');
  
  togglePasswordBtn.addEventListener('click', () => {
    if (passwordInput.type === 'password') {
      passwordInput.type = 'text';
      toggleIcon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      passwordInput.type = 'password';
      toggleIcon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  });

  // Password strength checker
  passwordInput.addEventListener('input', function() {
    const value = passwordInput.value;
    const strength = getPasswordStrength(value);
    const strengthDisplay = document.getElementById('password-strength');
    
    if (strengthDisplay) {
      strengthDisplay.textContent = `Password Strength: ${strength.label}`;
      strengthDisplay.style.color = strength.color;
    }
    
    updatePasswordRules(value);
  });

  // Load user data
  onAuthStateChanged(auth, async (user) => {
    if (!user) {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
      return;
    }

    try {
      const userDoc = await getDoc(doc(db, "users", user.uid));
      
      if (!userDoc.exists()) {
        throw new Error("No student data found");
      }

      const userData = userDoc.data();
      
      // Personal Information
      document.getElementById('familyName').value = userData.personal?.familyName || "";
      document.getElementById('givenName').value = userData.personal?.givenName || "";
      document.getElementById('middleInitial').value = userData.personal?.middleInitial || "";
      document.getElementById('age').value = userData.personal?.age || "";
      document.getElementById('birthDate').value = userData.personal?.birthDate || "";
      document.getElementById('sex').value = userData.personal?.sex || "Male";
      
      // School Information
      document.getElementById('schoolId').value = userData.school?.id || "";
      document.getElementById('college').value = userData.school?.college || "";
      document.getElementById('program').value = userData.school?.program || "";
      document.getElementById('yearLevel').value = userData.school?.yearLevel || "";
      
      // User Information
      document.getElementById('email').value = user.email || "";
      
      // Enable program selection based on college
      filterPrograms();
      
      // Set up form submission
      const form = document.getElementById('studentEditForm');
      form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        try {
          const updatedData = {
            personal: {
              familyName: document.getElementById('familyName').value,
              givenName: document.getElementById('givenName').value,
              middleInitial: document.getElementById('middleInitial').value,
              age: document.getElementById('age').value,
              birthDate: document.getElementById('birthDate').value,
              sex: document.getElementById('sex').value
            },
            school: {
              id: document.getElementById('schoolId').value,
              college: document.getElementById('college').value,
              program: document.getElementById('program').value,
              yearLevel: document.getElementById('yearLevel').value
            }
          };
          
          // Only update password if it was changed
          const newPassword = document.getElementById('password').value;
          if (newPassword && newPassword !== "********") {
            updatedData.account = {
              password: newPassword
            };
          }
          
          await updateDoc(doc(db, "users", user.uid), updatedData);
          alert("Profile updated successfully!");
          window.location.href = "../StudentProfile/StudentProfile.html";
        } catch (error) {
          console.error("Error updating profile:", error);
          alert("Failed to update profile. Please try again.");
        }
      });
      
    } catch (error) {
      console.error("Error loading profile:", error);
      alert("Failed to load profile data");
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    }
  });
});

// Password strength functions
function getPasswordStrength(password) {
  let strength = 0;
  if (password.length >= 8) strength++;
  if (/[A-Z]/.test(password)) strength++;
  if (/[a-z]/.test(password)) strength++;
  if (/[0-9]/.test(password)) strength++;
  if (/[^A-Za-z0-9]/.test(password)) strength++;

  if (strength <= 2) {
    return { label: 'Weak', color: 'red' };
  } else if (strength <= 4) {
    return { label: 'Medium', color: 'orange' };
  } else {
    return { label: 'Strong', color: 'green' };
  }
}

function updatePasswordRules(password) {
  toggleRule('rule-length', password.length >= 8);
  toggleRule('rule-uppercase', /[A-Z]/.test(password));
  toggleRule('rule-lowercase', /[a-z]/.test(password));
  toggleRule('rule-number', /[0-9]/.test(password));
  toggleRule('rule-special', /[^A-Za-z0-9]/.test(password));
}

function toggleRule(ruleId, isValid) {
  const rule = document.getElementById(ruleId);
  if (!rule) return;

  rule.style.color = isValid ? 'green' : 'gray';
}

// College and program filtering
function filterPrograms() {
  const selectedCollege = document.getElementById("college").value;
  const programSelect = document.getElementById("program");
  const options = programSelect.options;

  if (selectedCollege === "") {
    programSelect.disabled = true;
    programSelect.selectedIndex = 0;
    return;
  } else {
    programSelect.disabled = false;
  }

  for (let i = 0; i < options.length; i++) {
    const option = options[i];
    const belongsTo = option.getAttribute("data-college");

    if (!belongsTo) {
      option.style.display = "none";
      option.disabled = true;
      continue;
    }

    if (belongsTo === selectedCollege) {
      option.style.display = "block";
      option.disabled = false;
    } else {
      option.style.display = "none";
      option.disabled = true;
    }
  }

  // Reset to current program if it belongs to selected college
  const currentProgram = programSelect.value;
  if (programSelect.querySelector(`option[value="${currentProgram}"][data-college="${selectedCollege}"]`)) {
    programSelect.value = currentProgram;
  } else {
    programSelect.selectedIndex = 0;
  }
}

// Initialize program options
function initializeProgramOptions() {
  const programSelect = document.getElementById("program");
  
  // Clear existing options except the first one
  while (programSelect.options.length > 1) {
    programSelect.remove(1);
  }

  // Add all program options (same as in HTML)
  const programs = [
    { value: "ABM", college: "SHS", text: "ABM" },
    { value: "STEM", college: "SHS", text: "STEM" },
    { value: "GAS", college: "SHS", text: "GAS" },
    { value: "BSCE", college: "CEA", text: "BSCE" },
    { value: "BSA", college: "CEA", text: "BSA" },
    { value: "BSME", college: "CEA", text: "BSME" },
    { value: "BSCpE", college: "CEA", text: "BSCpE" },
    { value: "BSGE", college: "CEA", text: "BSGE" },
    { value: "BSEE", college: "CEA", text: "BSEE" },
    { value: "BSECE", college: "CEA", text: "BSECE" },
    { value: "BSCS", college: "CITC", text: "BSCS" },
    { value: "BSIT", college: "CITC", text: "BSIT" },
    { value: "BSTCM", college: "CITC", text: "BSTCM" },
    { value: "BSDS", college: "CITC", text: "BSDS" },
    { value: "ESU", college: "CITC", text: "ESU" },
    { value: "BSAM", college: "CSM", text: "BSAM" },
    { value: "BSAP", college: "CSM", text: "BSAP" },
    { value: "BSC", college: "CSM", text: "BSC" },
    { value: "BSES", college: "CSM", text: "BSES" },
    { value: "BSFT", college: "CSM", text: "BSFT" },
    { value: "BSED", college: "CSTE", text: "BSED" },
    { value: "BS Math Ed", college: "CSTE", text: "BS Math Ed" },
    { value: "BTLED", college: "CSTE", text: "BTLED" },
    { value: "BTVTEd", college: "CSTE", text: "BTVTEd" }
  ];

  programs.forEach(program => {
    const option = document.createElement("option");
    option.value = program.value;
    option.textContent = program.text;
    option.setAttribute("data-college", program.college);
    programSelect.appendChild(option);
  });
}

// Initialize the page
initializeProgramOptions();