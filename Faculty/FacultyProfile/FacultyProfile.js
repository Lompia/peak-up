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
    // Handle either normal loading or content-only loading
    const isContentLoading = document.getElementById('loading-text').style.display === 'block';
    
    if (!isContentLoading) {
      showLoadingState(true);
    }
    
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
      
      // Check for success message in URL
      checkForSuccessMessage();
      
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
    showContentLoadingState(false);
  }
}

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? 'block' : 'none';
  if (contentState) contentState.style.display = isLoading ? 'none' : 'block';
}

function showContentLoadingState(isLoading) {
  const loadingText = document.getElementById('loading-text');
  if (loadingText) loadingText.style.display = isLoading ? 'block' : 'none';
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message;
    errorContainer.style.display = 'block';
  }
}


  }
}

async function loadUserData(uid) {
  try {
    // Handle either normal loading or content-only loading
    const isContentLoading = document.getElementById('loading-text').style.display === 'block';
    
    if (!isContentLoading) {
      showLoadingState(true);
    }
    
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
      
      // Check for success message in URL
      checkForSuccessMessage();
      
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
    showContentLoadingState(false);
  }
}

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? 'block' : 'none';
  if (contentState) contentState.style.display = isLoading ? 'none' : 'block';
}

function showContentLoadingState(isLoading) {
  const loadingText = document.getElementById('loading-text');
  if (loadingText) loadingText.style.display = isLoading ? 'block' : 'none';
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message;
    errorContainer.style.display = 'block';
  }
}


function showSuccessMessage(message) {
  const container = document.querySelector('.profile-container') || document.body;
  const messageDiv = document.createElement('div');
  messageDiv.className = 'success-message';
  messageDiv.innerHTML = `
    <i class="fas fa-check-circle"></i>
    <span>${message}</span>
  `;
  
  container.prepend(messageDiv);
  setTimeout(() => {
    messageDiv.classList.add('fade-out');
    setTimeout(() => messageDiv.remove(), 500);
  }, 5000);
}

function checkForSuccessMessage() {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('success') === 'true') {
    showSuccessMessage('Profile updated successfully!');
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

function setupSignOut() {

  const signOutButton = document.getElementById('sign-out-button');
  const signoutModal = document.getElementById('signout-modal');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');

  if (signOutButton) {
    signOutButton.addEventListener('click', (e) => {
      e.preventDefault();
      signoutModal.style.display = 'flex';
    });

    // Hide modal when cancel is clicked
    cancelSignoutBtn.addEventListener('click', () => {
      signoutModal.style.display = 'none';
    });

    // Handle sign out when confirm is clicked
    confirmSignoutBtn.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html";

      } catch (error) {
        console.error("Sign out error:", error);
        showErrorMessage("Failed to sign out. Please try again.");
      }
    });


    // Close modal when clicking outside
    window.addEventListener('click', (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = 'none';
      }
    });

  }
}

function setupEditLink() {
  const editLink = document.getElementById('edit-profile-link');
  const editLoading = document.getElementById('edit-loading');
  
  if (editLink && editLoading) {
    editLink.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Show loading indicator
      editLoading.style.display = 'flex';
      
      // Store the href to navigate to
      const href = this.getAttribute('href');
      
      // Get current user data and store in sessionStorage
      const user = auth.currentUser;
      if (user) {
        loadUserDataForEdit(user.uid, href);
      } else {
        // Fallback if no user is found
        setTimeout(() => {
          window.location.href = href;
        }, 2000);
      }
    });
  }
}

async function loadUserDataForEdit(uid, redirectUrl) {
  try {
    const docRef = doc(db, 'faculty', uid);
    const docSnap = await getDoc(docRef);
    
    if (docSnap.exists()) {
      // Store the user data in sessionStorage
      sessionStorage.setItem('facultyEditData', JSON.stringify(docSnap.data()));
      
      // Wait a bit longer to show the loading animation (2 seconds)
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 2000);
    } else {
      // If data doesn't exist, redirect anyway after showing loading for a while
      setTimeout(() => {
        window.location.href = redirectUrl;
      }, 2000);
    }
  } catch (error) {
    console.error("Error loading user data for edit:", error);
    // On error, redirect anyway after showing loading for a while
    setTimeout(() => {
      window.location.href = redirectUrl;
    }, 2000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (togglePasswordButton) {
    togglePasswordButton.addEventListener('click', togglePasswordVisibility);
  }

  setupEditLink();
  
  // Check if we're coming from the edit page (canceling or after save)
  const isLoadingFromEdit = sessionStorage.getItem('facultyProfileLoading') === 'true';
  
  if (isLoadingFromEdit) {
    // Clear the flag
    sessionStorage.removeItem('facultyProfileLoading');
    
    // Show the loading text at the top - similar to Student Profile
    showContentLoadingState(true);
    
    // Hide the main loading spinner
    if (loadingIndicator) loadingIndicator.style.display = 'none';
    
    // Show the content area with loading states
    if (contentState) contentState.style.display = 'block';
    
    // Set profile fields to loading state
    if (profileName) profileName.textContent = 'Loading...';
    if (profilePicture && profilePicture.parentElement) {
      const roleElement = profilePicture.nextElementSibling.querySelector('.profile-role');
      if (roleElement) roleElement.textContent = 'Faculty';
    }
    
    // Set all other fields to '-' to match the first image
    const infoValues = document.querySelectorAll('.info-value');
    infoValues.forEach(value => {
      if (value.id !== 'profile-name') {
        value.textContent = '-';
      }
    });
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

