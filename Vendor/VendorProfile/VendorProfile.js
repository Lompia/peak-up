// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

// Check authentication status and redirect if not logged in
document.addEventListener('DOMContentLoaded', async () => {
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      // User is signed in
      await loadVendorData(user.uid);
    } else {
      // No user is signed in, redirect to login page
      window.location.href = '../VendorLogin/VendorLogin.html';
    }
  });
});

// Load vendor data from Firestore
async function loadVendorData(userId) {
  try {
    const vendorDoc = await db.collection('vendors').doc(userId).get();
    
    if (vendorDoc.exists) {
      const vendorData = vendorDoc.data();
      populateProfileFields(vendorData);
    } else {
      console.error('Vendor document not found');
      // Optionally redirect to an error page
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
  }
}

// Populate the profile fields with data from Firestore
function populateProfileFields(vendorData) {
  // Hide the loading message
  const loadingMessage = document.getElementById('loading-profile-message');
  if (loadingMessage) {
    loadingMessage.style.display = 'none';
  }
  // Populate personal information
  document.querySelector('.profile-name').textContent = `${vendorData.personal.givenName} ${vendorData.personal.familyName}`;
  
  // Populate personal info section
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(1)').textContent = vendorData.personal.familyName;
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(2)').textContent = vendorData.personal.givenName;
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(3)').textContent = vendorData.personal.middleInitial || 'N/A';
  
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(1)').textContent = vendorData.personal.age;
  
  // Format the birthdate
  const birthDate = new Date(vendorData.personal.birthDate);
  const formattedBirthDate = birthDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(2)').textContent = formattedBirthDate;
  
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(3)').textContent = vendorData.personal.sex;
  
  // Populate store information
  document.querySelector('.info-section:nth-of-type(2) .info-column:nth-of-type(1) .info-value').textContent = vendorData.store.name;
  document.querySelector('.info-section:nth-of-type(2) .info-column:nth-of-type(2) .info-value').textContent = vendorData.store.description;
  
  // Populate vendor information
  document.querySelector('.info-section:nth-of-type(3) .info-column:nth-of-type(1) .info-value').textContent = vendorData.account.email;
  
  // Store the decoded password for toggling visibility
  const passwordField = document.getElementById('password-field');
  if (passwordField) {
    // Store the actual password as a data attribute (decoded from base64)
    const decodedPassword = atob(vendorData.account.passwordHash || '');
    passwordField.dataset.password = decodedPassword;
  }
  
  // Setup edit link functionality
  setupEditLink(vendorData);
}

// Toggle password visibility
function togglePasswordVisibility() {
  const passwordField = document.getElementById("password-field");
  const icon = document.getElementById("toggle-icon");

  if (passwordField.textContent === "********") {
    // Show the actual password (retrieved from data attribute)
    passwordField.textContent = passwordField.dataset.password || 'Password not available';
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  } else {
    // Hide the password
    passwordField.textContent = "********";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  }
}

// Setup edit link functionality
function setupEditLink(vendorData) {
  const editLink = document.getElementById('edit-profile-link');
  const editLoading = document.getElementById('edit-loading');
  
  if (editLink && editLoading) {
    editLink.addEventListener('click', function(e) {
      e.preventDefault();
      
      // Show loading indicator
      editLoading.style.display = 'flex';
      
      // Store the href to navigate to
      const href = this.getAttribute('href');
      
      // Store vendor data in sessionStorage for the edit page
      const user = auth.currentUser;
      if (user) {
        // Store data in sessionStorage
        sessionStorage.setItem('vendorData', JSON.stringify(vendorData));
        
        // Navigate to edit page after a short delay
        setTimeout(() => {
          window.location.href = href;
        }, 500);
      } else {
        // Hide loading if there's an error
        editLoading.style.display = 'none';
        console.error('No user is signed in');
      }
    });
  }
}

// Add keyframe animation for spinner
const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

// Handle sign out functionality
document.querySelector('.sign-out-button').addEventListener('click', async (e) => {
  e.preventDefault();
  try {
    await firebase.auth().signOut();
    window.location.href = '../../LandingPage.html';
  } catch (error) {
    console.error('Error signing out:', error);
  }
});
