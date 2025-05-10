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

// Password toggle functionality
const setupPasswordToggle = (password) => {
  const passwordField = document.getElementById('passwordField');
  const toggleBtn = document.getElementById('togglePasswordBtn');
  const toggleIcon = document.getElementById('toggleIcon');

  // Only proceed if elements exist
  if (!passwordField || !toggleBtn || !toggleIcon) {
    console.warn("Password toggle elements not found");
    return;
  }

  // Initialize with asterisks
  passwordField.textContent = '•'.repeat(8); // Show 8 dots by default
  passwordField.dataset.actualPassword = password || 'No password set';
  toggleIcon.className = 'fas fa-eye-slash';

  toggleBtn.addEventListener('click', () => {
    if (passwordField.textContent === passwordField.dataset.actualPassword) {
      // Hide password
      passwordField.textContent = '•'.repeat(8);
      toggleIcon.className = 'fas fa-eye-slash';
    } else {
      // Show password
      passwordField.textContent = passwordField.dataset.actualPassword;
      toggleIcon.className = 'fas fa-eye';
    }
  });
};

// Format date for display
const formatDate = (dateString) => {
  if (!dateString) return "-";
  try {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  } catch (error) {
    console.error("Error formatting date:", error);
    return dateString;
  }
};

// Safely set text content for an element
const safeSetText = (elementId, text, fallback = "-") => {
  const element = document.getElementById(elementId);
  if (element) {
    element.textContent = text || fallback;
  } else {
    console.warn(`Element with ID ${elementId} not found`);
  }
};

// Load user data from Firestore
const loadUserData = async (userId) => {
  try {
    // First try to get from 'students' collection
    let userDoc = await getDoc(doc(db, 'students', userId));
    
    // If not found in 'students', try 'users' collection
    if (!userDoc.exists()) {
      userDoc = await getDoc(doc(db, 'users', userId));
    }
    
    return userDoc.exists() ? userDoc.data() : null;
  } catch (error) {
    console.error("Error loading user data:", error);
    return null;
  }
};

// Update profile UI with user data
const updateProfileUI = (user, userData) => {
  if (!user || !userData) return;

  // Personal Information
  const personal = userData.personal || {};
  safeSetText('fullName', `${personal.givenName || ''} ${personal.middleInitial || ''} ${personal.familyName || ''}`.trim());
  safeSetText('familyName', personal.familyName);
  safeSetText('givenName', personal.givenName);
  safeSetText('middleInitial', personal.middleInitial);
  safeSetText('age', personal.age);
  safeSetText('birthDate', formatDate(personal.birthDate));
  safeSetText('sex', personal.sex);

  // School Information
  const school = userData.school || {};
  safeSetText('schoolId', school.id);
  safeSetText('college', school.college);
  safeSetText('program', school.program);
  safeSetText('yearLevel', school.yearLevel);

  // Account Information
  const account = userData.account || {};
  safeSetText('email', user.email || account.email);
  safeSetText('userType', account.userType);
  safeSetText('status', account.status);
  safeSetText('createdAt', formatDate(account.createdAt));

  // Setup password toggle with actual password
  setupPasswordToggle(account.password);
};

// Auth state listener
const initializeAuthListener = () => {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      const userData = await loadUserData(user.uid);
      updateProfileUI(user, userData);
    } else {
      window.location.href = "../../LandingPage.html";
    }
  });
};

// Sign out button
const setupSignOutButton = () => {
  const signOutBtn = document.getElementById('signOutButton');
  if (signOutBtn) {
    signOutBtn.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = "../../LandingPage.html";
      } catch (error) {
        console.error("Sign out error:", error);
      }
    });
  }
};

// Initialize the app
document.addEventListener('DOMContentLoaded', () => {
  initializeAuthListener();
  setupSignOutButton();
});