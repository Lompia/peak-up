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

const profileName = document.getElementById('profile-name');
const familyName = document.getElementById('family-name');
const givenName = document.getElementById('given-name');
const middleInitial = document.getElementById('middle-initial');
const age = document.getElementById('age');
const birthDate = document.getElementById('birth-date');
const sex = document.getElementById('sex');
const facultyId = document.getElementById('faculty-id');
const email = document.getElementById('email');
const passwordField = document.getElementById('password-field');
const togglePasswordButton = document.getElementById('toggle-password');
const toggleIcon = document.getElementById('toggle-icon');
const profilePicture = document.getElementById('profile-picture');
const signOutButton = document.getElementById('sign-out-button');
const loadingIndicator = document.getElementById('loading-indicator');
const errorContainer = document.getElementById('error-container');
const contentState = document.querySelector('.content-state');

let isPasswordVisible = false;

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

function capitalizeFirstLetter(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : '';
}

function togglePasswordVisibility() {
  isPasswordVisible = !isPasswordVisible;
  
  if (isPasswordVisible) {
    toggleIcon.classList.remove('fa-eye-slash');
    toggleIcon.classList.add('fa-eye');
    passwordField.textContent = passwordField.dataset.actualPassword || 'Not specified';
  } else {
    toggleIcon.classList.remove('fa-eye');
    toggleIcon.classList.add('fa-eye-slash');
    passwordField.textContent = '********';
  }
}

async function loadUserData(uid) {
  try {
    showLoadingState(true);
    
    const docRef = doc(db, 'faculty', uid);
    const docSnap = await getDoc(docRef);

    if (docSnap.exists()) {
      const userData = docSnap.data();

      profileName.textContent = `${userData.personal.givenName || ''} ${userData.personal.familyName || ''}`.trim() || 'No name provided';
      familyName.textContent = userData.personal.familyName || 'Not specified';
      givenName.textContent = userData.personal.givenName || 'Not specified';
      middleInitial.textContent = userData.personal.middleInitial || 'None';
      age.textContent = userData.personal.age || 'Not specified';
      birthDate.textContent = formatDate(userData.personal.birthDate);
      sex.textContent = capitalizeFirstLetter(userData.personal.sex) || 'Not specified';
      
      facultyId.textContent = userData.school.id || 'Not specified';
      
      email.textContent = userData.account.email || 'Not specified';
      
      if (userData.account.password) {
        passwordField.textContent = '********';
        passwordField.dataset.actualPassword = userData.account.password;
      } else {
        passwordField.textContent = 'Not specified';
      }
      
      if (userData.personal.profilePicture) {
        profilePicture.src = userData.personal.profilePicture;
      }
    } else {
      showErrorMessage("User data not found. Please try again.");
    }
  } catch (error) {
    console.error("Error loading user data:", error);
    showErrorMessage("Failed to load user data. Please refresh the page.");
  } finally {
    showLoadingState(false);
  }
}

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? 'block' : 'none';
  if (contentState) contentState.style.display = isLoading ? 'none' : 'block';
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message;
    errorContainer.style.display = 'block';
  }
}

function setupSignOut() {
  if (signOutButton) {
    signOutButton.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = '../../LandingPage.html';
      } catch (error) {
        console.error("Sign out error:", error);
        showErrorMessage("Failed to sign out. Please try again.");
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (togglePasswordButton) {
    togglePasswordButton.addEventListener('click', togglePasswordVisibility);
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadUserData(user.uid);
      setupSignOut();
    } else {
      window.location.href = '../../LandingPage.html';
    }
  });
});

