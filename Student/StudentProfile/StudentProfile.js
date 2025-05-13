import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { 
  getAuth, 
  onAuthStateChanged, 
  signOut 
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { 
  getFirestore, 
  doc, 
  getDoc 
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

// Format date to readable string
function formatDate(dateString) {
  if (!dateString) return '-';
  try {
    const date = new Date(dateString);
    return isNaN(date) ? '-' : date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  } catch (e) {
    return '-';
  }
}

// Load user data from Firestore
async function loadUserData(user) {
  try {
    const userDoc = await getDoc(doc(db, "students", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      updateProfileUI(user, userData);
      checkForSuccessMessage();
    } else {
      console.error("No user data found in Firestore");
      showErrorMessage("Profile data not found. Please contact support.");
    }
  } catch (error) {
    console.error("Error loading user data:", error);
    showErrorMessage("Error loading profile data. Please try again later.");
  }
}

// Update all profile UI elements
function updateProfileUI(user, userData) {
  // Profile header
  document.getElementById('profile-name').textContent = 
    `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim() || 'Student';
  
  // Personal Information Section
  updatePersonalInfo(userData);
  
  // School Information Section (including student ID)
  updateSchoolInfo(userData);
  
  // User Information Section (including email)
  updateUserInfo(user, userData);
  
  // Set up password visibility toggle
  setupPasswordToggle(userData.account?.password || '');
}

// Update personal information fields
function updatePersonalInfo(userData) {
  const personalFields = {
    'family-name': userData.personal?.familyName,
    'given-name': userData.personal?.givenName,
    'middle-initial': userData.personal?.middleInitial,
    'age': userData.personal?.age,
    'birth-date': formatDate(userData.personal?.birthDate),
    'sex': userData.personal?.sex
  };

  Object.entries(personalFields).forEach(([id, value]) => {
    document.getElementById(id).textContent = value || '-';
  });
}

// Update school information fields
function updateSchoolInfo(userData) {
  const schoolFields = {
    'school-id': userData.school?.id,
    'college': userData.school?.college,
    'program': userData.school?.program,
    'year-level': userData.school?.yearLevel
  };

  Object.entries(schoolFields).forEach(([id, value]) => {
    document.getElementById(id).textContent = value || '-';
  });
}

// Update user information fields
function updateUserInfo(user, userData) {
  // Email field (prefer account email, fall back to auth email)
  document.getElementById('email').textContent = 
    userData.account?.email || user.email || '-';
}

// Set up password visibility toggle
function setupPasswordToggle(actualPassword) {
  const passwordField = document.getElementById('password-field');
  const toggleBtn = document.getElementById('toggle-password-btn');
  const toggleIcon = document.getElementById('toggle-icon');
  
  let showPassword = false;
  
  // Initialize with hidden password
  passwordField.textContent = "********";
  
  toggleBtn.addEventListener('click', () => {
    showPassword = !showPassword;
    
    if (showPassword) {
      passwordField.textContent = actualPassword || 'Not set';
      toggleIcon.classList.replace('fa-eye-slash', 'fa-eye');
    } else {
      passwordField.textContent = "********";
      toggleIcon.classList.replace('fa-eye', 'fa-eye-slash');
    }
  });
}

// Check for and display success message from edit page
function checkForSuccessMessage() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('success') === 'true') {
    showSuccessMessage("Profile updated successfully!");
    
    // Clean URL after showing message
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

// Show success message
function showSuccessMessage(message) {
  const successAlert = document.createElement('div');
  successAlert.className = 'success-message';
  successAlert.innerHTML = `
    <i class="fas fa-check-circle"></i>
    <span>${message}</span>
  `;
  
  const container = document.querySelector('.profile-container');
  if (container) {
    container.insertBefore(successAlert, container.firstChild);
    
    // Remove message after 5 seconds
    setTimeout(() => {
      successAlert.classList.add('fade-out');
      setTimeout(() => successAlert.remove(), 300);
    }, 5000);
  }
}

// Show error message
function showErrorMessage(message) {
  const errorAlert = document.createElement('div');
  errorAlert.className = 'error-message';
  errorAlert.innerHTML = `
    <i class="fas fa-exclamation-circle"></i>
    <span>${message}</span>
  `;
  
  const container = document.querySelector('.profile-container');
  if (container) {
    container.insertBefore(errorAlert, container.firstChild);
    
    // Remove message after 5 seconds
    setTimeout(() => {
      errorAlert.classList.add('fade-out');
      setTimeout(() => errorAlert.remove(), 300);
    }, 5000);
  }
}

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
  // Check auth state
  onAuthStateChanged(auth, (user) => {
    if (!user) {
      // Redirect to login if not authenticated
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    } else {
      // Load user data if authenticated
      loadUserData(user);
    }
  });
  
  // Set up sign out button
  document.querySelector('.sign-out-button').addEventListener('click', async (e) => {
    e.preventDefault();
    try {
      await signOut(auth);
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    } catch (error) {
      console.error("Sign out error:", error);
      showErrorMessage("Error signing out. Please try again.");
    }
  });
});