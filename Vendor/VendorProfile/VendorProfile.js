import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js";
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js";
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js";
import { getStorage, ref, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js";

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
const storage = getStorage(app);

let currentUserId = null;

document.addEventListener('DOMContentLoaded', () => {
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUserId = user.uid;
      await loadVendorData(currentUserId);
      initializeProfileInteractions();
    } else {
      window.location.href = '../VendorLogin/VendorLogin.html';
    }
  });
});

async function loadVendorData(userId) {
  try {
    const vendorDocRef = doc(db, 'vendors', userId);
    const vendorDocSnap = await getDoc(vendorDocRef);

    if (vendorDocSnap.exists()) {
      const vendorData = vendorDocSnap.data();
      displayVendorData(vendorData, userId);
    } else {
      console.error('Vendor document not found for UID:', userId);
      displayVendorData(null, userId);
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
    displayVendorData(null, currentUserId, error);
  }
}

function displayVendorData(vendorData, userId, error = null) {
  const profilePictureEl = document.getElementById('profilePictureDisplay'); // Corrected ID
  const profileNameEl = document.getElementById('profile-name');
  const storeNameEl = document.getElementById('store-name');
  const vendorEmailEl = document.getElementById('email'); // Corrected ID

  if (error) {
    profileNameEl.textContent = 'Error loading profile';
    vendorEmailEl.textContent = 'Please try again later.';
    return;
  }

  if (vendorData) {
    profileNameEl.textContent = `${vendorData.personal?.givenName || ''} ${vendorData.personal?.familyName || 'Vendor Name'}`.trim();
    storeNameEl.textContent = `Store Name: ${vendorData.store?.name || 'N/A'}`;
    vendorEmailEl.textContent = `Email: ${vendorData.account?.email || 'N/A'}`;
    let profilePicSrc = '../../FinalAssets/PeakUpLogo.png'; // Default image

    if (vendorData.profilePictureBase64 && vendorData.profilePictureMimeType) {
      profilePicSrc = `data:${vendorData.profilePictureMimeType};base64,${vendorData.profilePictureBase64}`;
    } else if (vendorData.profilePictureUrl) {
      profilePicSrc = vendorData.profilePictureUrl;
    }
    profilePictureEl.src = profilePicSrc;
  } else {
    profileNameEl.textContent = 'Vendor Profile';
    storeNameEl.textContent = 'Store Name: Not Available';
    vendorEmailEl.textContent = 'Email: Not Available';
    profilePictureEl.src = '../../FinalAssets/PeakUpLogo.png'; // Updated placeholder
  }
}

function initializeProfileInteractions() {
  const signOutButton = document.querySelector('.header .sign-out-button');
  const signOutModal = document.getElementById('sign-out-modal');
  const confirmSignOutButton = document.getElementById('confirm-sign-out-button');
  const cancelSignOutButton = document.getElementById('cancel-sign-out-button');
  const closeModalButton = document.getElementById('close-modal-button');

  if (signOutButton && signOutModal && confirmSignOutButton && cancelSignOutButton && closeModalButton) {
    signOutButton.addEventListener('click', (e) => {
      e.preventDefault();
      signOutModal.style.display = 'flex';
    });

    confirmSignOutButton.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = '../../LandingPage.html';
      } catch (error) {
        console.error('Error signing out:', error);
        alert('Error signing out. Please try again.');
      }
      signOutModal.style.display = 'none';
    });

    cancelSignOutButton.addEventListener('click', () => {
      signOutModal.style.display = 'none';
    });

    closeModalButton.addEventListener('click', () => {
      signOutModal.style.display = 'none';
    });

    window.addEventListener('click', (event) => {
      if (event.target === signOutModal) {
        signOutModal.style.display = 'none';
      }
    });
  } else {
    console.warn('Sign out modal elements not all found. Sign out functionality may be limited.');
  }

  const profilePictureEditIcon = document.getElementById('editProfilePicIcon'); 
  const profilePictureImg = document.getElementById('profilePictureDisplay'); 
  let fileInput = document.getElementById('profilePictureUpload'); 

  if (!fileInput) {
    console.error('CRITICAL: File input with ID profilePictureUpload not found in HTML!');
  }

  if (profilePictureEditIcon && profilePictureImg && fileInput) {
    profilePictureEditIcon.addEventListener('click', () => {
      fileInput.click();
    });

    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (e) => {
          profilePictureImg.src = e.target.result; // Show preview immediately
          uploadAndSaveProfilePicture(file, currentUserId);
        };
        reader.readAsDataURL(file);
      }
    });
  } else {
    console.warn('Profile picture elements not all found. Upload functionality may be limited.');
  }
}

async function uploadAndSaveProfilePicture(file, userId) {
  if (!file || !userId) {
    console.error('File or User ID is missing for upload.');
    return;
  }

  // Validate file type and size (optional, but good practice like in StudentProfile)
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    alert("Invalid file type. Please select a JPG, PNG, or GIF.");
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
    return;
  }
  const maxSize = 1 * 1024 * 1024; // 1MB
  if (file.size > maxSize) {
    alert("File is too large. Maximum size is 1MB.");
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
    return;
  }

  const profilePictureEditIcon = document.getElementById('editProfilePicIcon');
  if (profilePictureEditIcon) {
    profilePictureEditIcon.style.pointerEvents = 'none'; // Disable click during upload
  }

  const reader = new FileReader();
  reader.readAsDataURL(file);

  reader.onload = async () => {
    try {
      const base64DataWithPrefix = reader.result;
      const parts = base64DataWithPrefix.split(',');
      if (parts.length !== 2) {
          throw new Error("Invalid Base64 string format");
      }
      const mimeType = parts[0].substring(parts[0].indexOf(':') + 1, parts[0].indexOf(';'));
      const base64Data = parts[1];

      const vendorDocRef = doc(db, 'vendors', userId);
      await updateDoc(vendorDocRef, {
        profilePictureBase64: base64Data,
        profilePictureMimeType: mimeType,
        profilePictureUrl: null, // Explicitly nullify old URL if switching methods
        profilePictureLastUpdated: serverTimestamp()
      });

      showUploadSuccessMessage();
      
      // Update the displayed image immediately with base64
      const profilePictureImg = document.getElementById('profilePictureDisplay');
      if (profilePictureImg) {
        profilePictureImg.src = `data:${mimeType};base64,${base64Data}`;
      }

    } catch (error) {
      console.error('Error processing profile picture:', error);
      alert('Error processing image. Please try again.');
    } finally {
      if (profilePictureEditIcon) {
        profilePictureEditIcon.style.pointerEvents = 'auto';
      }
      if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = ''; // Clear file input
    }
  };

  reader.onerror = (error) => {
    console.error("Error reading file:", error);
    alert('Error reading image file.');
    if (profilePictureEditIcon) {
      profilePictureEditIcon.style.pointerEvents = 'auto';
    }
    if(document.getElementById('profilePictureUpload')) document.getElementById('profilePictureUpload').value = '';
  };
}

function showUploadSuccessMessage() {
  let messageDiv = document.getElementById('upload-success-message');
  if (!messageDiv) {
    messageDiv = document.createElement('div');
    messageDiv.id = 'upload-success-message';
    messageDiv.style.position = 'fixed';
    messageDiv.style.bottom = '20px';
    messageDiv.style.right = '20px';
    messageDiv.style.backgroundColor = 'var(--success-color, #2ecc71)'; // Use CSS var if available
    messageDiv.style.color = 'white';
    messageDiv.style.padding = '10px 20px';
    messageDiv.style.borderRadius = '5px';
    messageDiv.style.zIndex = '1002'; // Ensure it's above other elements like modals
    messageDiv.style.opacity = '0';
    messageDiv.style.transition = 'opacity 0.5s ease-in-out';
    document.body.appendChild(messageDiv);
  }

  messageDiv.textContent = 'Logo uploaded successfully.';
  messageDiv.style.opacity = '1';

  setTimeout(() => {
    messageDiv.style.opacity = '0';
    // Optional: remove the element after fade out to keep DOM clean
    // setTimeout(() => { if (messageDiv.parentNode) messageDiv.parentNode.removeChild(messageDiv); }, 500);
  }, 3000); // Message visible for 3 seconds
}
