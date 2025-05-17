import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, collection, getDocs, doc, getDoc, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";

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


document.addEventListener('DOMContentLoaded', async () => {
  // Set up password toggle event listener
  setupPasswordToggle();
  
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      await loadVendorData(user.uid);
    } else {
      window.location.href = '../VendorLogin/VendorLogin.html';
    }
  });
});

function setupPasswordToggle() {
  const toggleButton = document.getElementById('toggle-password');
  if (toggleButton) {
    toggleButton.addEventListener('click', togglePasswordVisibility);
  }
}

async function loadVendorData(userId) {
  try {
    const vendorDocRef = doc(db, 'vendors', userId);
    const vendorDocSnap = await getDoc(vendorDocRef);
    
    if (vendorDocSnap.exists()) {
      const vendorData = vendorDocSnap.data();
      populateProfileFields(vendorData);
    } else {
      console.error('Vendor document not found');
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
  }
}

function populateProfileFields(vendorData) {
  const loadingMessage = document.getElementById('loading-profile-message');
  if (loadingMessage) {
    loadingMessage.style.display = 'none';
  }
  document.querySelector('.profile-name').textContent = `${vendorData.personal.givenName} ${vendorData.personal.familyName}`;
  
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(1)').textContent = vendorData.personal.familyName;
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(2)').textContent = vendorData.personal.givenName;
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(1) .info-value:nth-of-type(3)').textContent = vendorData.personal.middleInitial || 'N/A';
  
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(1)').textContent = vendorData.personal.age;
  
  const birthDate = new Date(vendorData.personal.birthDate);
  const formattedBirthDate = birthDate.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(2)').textContent = formattedBirthDate;
  
  document.querySelector('.info-grid:nth-of-type(1) .info-column:nth-of-type(2) .info-value:nth-of-type(3)').textContent = vendorData.personal.sex;
  
  document.querySelector('.info-section:nth-of-type(2) .info-column:nth-of-type(1) .info-value').textContent = vendorData.store.name;
  document.querySelector('.info-section:nth-of-type(2) .info-column:nth-of-type(2) .info-value').textContent = vendorData.store.description;
  
  document.querySelector('.info-section:nth-of-type(3) .info-column:nth-of-type(1) .info-value').textContent = vendorData.account.email;
  
  const passwordField = document.getElementById('password-field');
  if (passwordField) {
  
    const decodedPassword = atob(vendorData.account.passwordHash || '');
    passwordField.dataset.password = decodedPassword;
  }
  
  setupEditLink(vendorData);
}

function togglePasswordVisibility() {
  const passwordField = document.getElementById("password-field");
  const icon = document.getElementById("toggle-icon");

  if (passwordField.textContent === "********") {
    passwordField.textContent = passwordField.dataset.password || 'Password not available';
    icon.classList.remove("fa-eye-slash");
    icon.classList.add("fa-eye");
  } else {
    passwordField.textContent = "********";
    icon.classList.remove("fa-eye");
    icon.classList.add("fa-eye-slash");
  }
}

function setupEditLink(vendorData) {
  const editLink = document.getElementById('edit-profile-link');
  const editLoading = document.getElementById('edit-loading');
  
  if (editLink && editLoading) {
    editLink.addEventListener('click', function(e) {
      e.preventDefault();
      
      editLoading.style.display = 'flex';
      
      const href = this.getAttribute('href');
      
      const user = auth.currentUser;
      if (user) {
        sessionStorage.setItem('vendorData', JSON.stringify(vendorData));
        
        setTimeout(() => {
          window.location.href = href;
        }, 500);
      } else {
        editLoading.style.display = 'none';
        console.error('No user is signed in');
      }
    });
  }
}

const styleSheet = document.createElement('style');
styleSheet.textContent = `
  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;
document.head.appendChild(styleSheet);

document.querySelector('.sign-out-button').addEventListener('click', async (e) => {
  e.preventDefault();
  try {
    await signOut(auth);
    window.location.href = '../../LandingPage.html';
  } catch (error) {
    console.error('Error signing out:', error);
  }
});
