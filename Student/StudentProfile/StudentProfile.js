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

const loadingIndicator = document.getElementById('loading-indicator');
const errorContainer = document.getElementById('error-container');
const contentState = document.querySelector('.content-state');
const signOutButton = document.getElementById('sign-out-button');

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? 'block' : 'none';
  if (contentState) contentState.style.display = isLoading ? 'none' : 'block';
}

function formatDate(dateString) {
  if (!dateString) return 'Not specified';
  try {
    const options = { year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString(undefined, options);
  } catch (error) {
    console.error("Error formatting date:", error);
    return 'Invalid date';
  }
}

function calculateAge(birthDate) {
  if (!birthDate) return 'Not specified';
  try {
    const birth = new Date(birthDate);
    if (isNaN(birth)) return 'Invalid date';
    
    const today = new Date();
    let age = today.getFullYear() - birth.getFullYear();
    const monthDiff = today.getMonth() - birth.getMonth();
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--;
    }
    return age.toString();
  } catch (error) {
    console.error("Error calculating age:", error);
    return 'Error';
  }
}

async function loadUserData(user) {
  try {
    showLoadingState(true);
    const userDoc = await getDoc(doc(db, "students", user.uid));
    
    if (userDoc.exists()) {
      const userData = userDoc.data();
      updateAllProfileFields(user, userData);
      checkForSuccessMessage();
    } else {
      showErrorMessage("Profile data not found. Please contact support.");
    }
  } catch (error) {
    console.error("Error loading user data:", error);
    showErrorMessage("Failed to load profile. Please try again later.");
  } finally {
    showLoadingState(false);
  }
}

function updateAllProfileFields(user, userData) {

  updateField('profile-name', 
    `${userData.personal?.givenName || ''} ${userData.personal?.familyName || ''}`.trim() || 'Student');
  
  updateField('given-name', userData.personal?.givenName || 'Not specified');
  updateField('middle-initial', userData.personal?.middleInitial || 'None');
  updateField('family-name', userData.personal?.familyName || 'Not specified');
  
  const birthDate = userData.personal?.birthDate;
  updateField('birth-date', formatDate(birthDate));
  updateField('age', calculateAge(birthDate));
  
  updateField('sex', 
    userData.personal?.gender || userData.personal?.sex || 'Not specified');
  updateField('contact-number', userData.personal?.contactNumber || 'Not specified');
  updateField('address', userData.personal?.address || 'Not specified');

  updateField('school-id', userData.school?.id || 'Not specified');
  updateField('college', 
    userData.school?.college || userData.school?.department || 'Not specified');
  updateField('program', userData.school?.program || 'Not specified');
  updateField('year-level', userData.school?.yearLevel || 'Not specified');
  updateField('section', userData.school?.section || 'Not specified');

  updateField('email', userData.account?.email || user.email || 'Not specified');
  
  const passwordField = document.getElementById('password-field');
  if (passwordField) {
    passwordField.textContent = '********';
    passwordField.dataset.actualPassword = userData.account?.password || '';
  }
}

function updateField(elementId, value) {
  const element = document.getElementById(elementId);
  if (!element) {
    console.warn(`Element not found: ${elementId}`);
    return;
  }

  if (element.tagName === 'INPUT') {
    element.value = value;
  } else {
    element.textContent = value;
  }
}

function setupPasswordToggle() {
  const passwordField = document.getElementById('password-field');
  const toggleBtn = document.getElementById('toggle-password-btn');
  const toggleIcon = document.getElementById('toggle-icon');
  
  if (!passwordField || !toggleBtn || !toggleIcon) {
    console.warn("Password toggle elements not found");
    return;
  }
  
  toggleBtn.addEventListener('click', () => {
    const isVisible = passwordField.textContent !== '********';
    passwordField.textContent = isVisible 
      ? '********' 
      : (passwordField.dataset.actualPassword || 'Not specified');
    toggleIcon.classList.toggle('fa-eye-slash', !isVisible);
    toggleIcon.classList.toggle('fa-eye', isVisible);
  });
}

function checkForSuccessMessage() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('success') === 'true') {
    showTemporaryMessage('success', 'Profile updated successfully!');
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

function showTemporaryMessage(type, text) {
  const container = document.querySelector('.profile-container') || document.body;
  const messageDiv = document.createElement('div');
  messageDiv.className = `${type}-message`;
  messageDiv.innerHTML = `
    <i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i>
    <span>${text}</span>
  `;
  
  container.prepend(messageDiv);
  setTimeout(() => {
    messageDiv.classList.add('fade-out');
    setTimeout(() => messageDiv.remove(), 500);
  }, 5000);
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message;
    errorContainer.style.display = 'block';
  } else {
    showTemporaryMessage('error', message);
  }
}

function setupSignOut() {
  if (signOutButton) {
    signOutButton.addEventListener('click', async (e) => {
      e.preventDefault();
      try {
        await signOut(auth);
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
      } catch (error) {
        console.error("Sign out error:", error);
        showErrorMessage("Failed to sign out. Please try again.");
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  setupPasswordToggle();
  
  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadUserData(user);
      setupSignOut();
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";
    }
  });
});