import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"
import { getStorage, ref as storageRef, uploadBytes, getDownloadURL } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js"

const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

// DOM Elements
const profilePictureUpload = document.getElementById('profilePictureUpload');
const profilePictureDisplay = document.getElementById('profilePictureDisplay');

const loadingIndicator = document.getElementById("loading-indicator")
const errorContainer = document.getElementById("error-container")
const contentState = document.querySelector(".content-state")
const signOutButton = document.querySelector(".sign-out-button")
const sidebarSignOutButton = document.querySelector(".nav-item.logout")
const signoutModal = document.getElementById("signout-modal")
const cancelSignoutButton = document.getElementById("cancel-signout")
const confirmSignoutButton = document.getElementById("confirm-signout")

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? "block" : "none"
  if (contentState) contentState.style.display = isLoading ? "none" : "block"
}

function formatDate(dateString) {
  if (!dateString) return "Not specified"
  try {
    const options = { year: "numeric", month: "long", day: "numeric" }
    return new Date(dateString).toLocaleDateString(undefined, options)
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Invalid date"
  }
}

function calculateAge(birthDate) {
  if (!birthDate) return "Not specified"
  try {
    const birth = new Date(birthDate)
    if (isNaN(birth)) return "Invalid date"

    const today = new Date()
    let age = today.getFullYear() - birth.getFullYear()
    const monthDiff = today.getMonth() - birth.getMonth()
    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birth.getDate())) {
      age--
    }
    return age.toString()
  } catch (error) {
    console.error("Error calculating age:", error)
    return "Error"
  }
}

async function loadUserData(user) {
  try {
    showLoadingState(true)
    const userDoc = await getDoc(doc(db, "students", user.uid))

    if (userDoc.exists()) {
      const userData = userDoc.data()
      updateAllProfileFields(user, userData)
      checkForSuccessMessage()
    } else {
      showErrorMessage("Profile data not found. Please contact support.")
    }
  } catch (error) {
    console.error("Error loading user data:", error)
    showErrorMessage("Failed to load profile. Please try again later.")
  } finally {
    showLoadingState(false)
  }
}

function updateAllProfileFields(user, userData) {
  // Update profile name
  updateField(
    "profile-name",
    `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Student",
  )

  // Update student ID
  updateField("student-id", `Student ID: ${userData.school?.id || "-"}`)

  // Update course & year
  updateField("course-year", `${userData.school?.program || "-"} - ${userData.school?.yearLevel || "-"}`)

  // Update email
  updateField("email", `Email: ${userData.account?.email || user.email || "-"}`)

  // Update profile pictures if available
  let profilePicUrl = "https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4";
  
  // Check for base64 image data first
  if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
    profilePicUrl = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
  } else if (userData.profilePicture) {
    // Fallback to URL if base64 is not available
    profilePicUrl = userData.profilePicture;
  }
  
  // Update all profile picture elements on the page
  document.querySelectorAll(".profile-picture, .profile-picture-mini, .user-avatar, .profile-img").forEach((img) => {
    if (img) {
      img.src = profilePicUrl;
      // Ensure the image has the correct styling
      img.style.border = '3px solid #4CAF50';
      img.style.borderRadius = '50%';
      img.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.1)';
      img.style.objectFit = 'cover';
      
      img.onerror = () => {
        img.src = "https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4";
      };
    }
  });
  
  // Also update the profile picture in the navigation if it exists
  const navProfileImg = document.querySelector('img[class*="profile-img"], img[class*="user-avatar"]');
  if (navProfileImg) {
    navProfileImg.src = profilePicUrl;
    navProfileImg.style.border = '3px solid #4CAF50';
    navProfileImg.style.borderRadius = '50%';
    navProfileImg.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.1)';
    navProfileImg.style.objectFit = 'cover';
  }

  // Store data in sessionStorage for edit page
  const editData = {
    personal: {
      familyName: userData.personal?.familyName || "",
      givenName: userData.personal?.givenName || "",
      middleInitial: userData.personal?.middleInitial || "",
      age: userData.personal?.age || "",
      birthDate: userData.personal?.birthDate || "",
      sex: userData.personal?.sex || "",
    },
    school: {
      id: userData.school?.id || "",
      college: userData.school?.college || "",
      program: userData.school?.program || "",
      yearLevel: userData.school?.yearLevel || "",
    },
    account: {
      email: userData.account?.email || user.email || "",
    },
  }
  sessionStorage.setItem("studentEditData", JSON.stringify(editData))
}

function updateField(elementId, value) {
  const element = document.getElementById(elementId)
  if (!element) {
    console.warn(`Element not found: ${elementId}`)
    return
  }

  if (element.tagName === "INPUT") {
    element.value = value
  } else {
    element.textContent = value
  }
}

function checkForSuccessMessage() {
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.get("success") === "true") {
    showTemporaryMessage("success", "Profile updated successfully!")
    window.history.replaceState({}, document.title, window.location.pathname)
  }
}

function showTemporaryMessage(type, text) {
  // Remove any existing messages first
  const existingMessages = document.querySelectorAll(".success-message, .error-message, .info-message")
  existingMessages.forEach((msg) => msg.remove())

  // Create the message element
  const messageDiv = document.createElement("div")
  messageDiv.className = `message ${type}-message`
  messageDiv.innerHTML = `
    <i class="fas ${type === "error" ? "fa-exclamation-circle" : type === "info" ? "fa-info-circle" : "fa-check-circle"}"></i>
    <span>${text}</span>
  `

  // Append to body (for fixed positioning)
  document.body.appendChild(messageDiv)

  setTimeout(() => {
    messageDiv.classList.add("fade-out")
    setTimeout(() => messageDiv.remove(), 500)
  }, 5000)
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message
    errorContainer.style.display = "block"
  } else {
    showTemporaryMessage("error", message)
  }
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        await loadUserData(user)
        // await loadCurrentOrders()
        // await loadRecentOrders()
        // await loadFavorites()
        // initializeUIInteractions()
        
        // Setup sign out confirmation modal
        setupSignOutModal()
      } else {
        showErrorMessage("You are not signed in. Please log in.")
      }
    })
  } catch (error) {
    console.error("Error initializing profile page:", error)
  }
})

// Add event listener for profile picture upload
if (profilePictureUpload) {
  profilePictureUpload.addEventListener('change', handleProfilePictureUpload);
}

// Setup sign out confirmation modal
function setupSignOutModal() {
  // Show modal when sign out button is clicked
  if (signOutButton) {
    signOutButton.addEventListener('click', (e) => {
      e.preventDefault();
      if (signoutModal) {
        signoutModal.style.display = 'flex';
      }
    });
  }
  
  // Show modal when sidebar sign out button is clicked
  if (sidebarSignOutButton) {
    sidebarSignOutButton.addEventListener('click', (e) => {
      e.preventDefault();
      if (signoutModal) {
        signoutModal.style.display = 'flex';
      }
    });
  }
  
  // Cancel sign out
  if (cancelSignoutButton) {
    cancelSignoutButton.addEventListener('click', () => {
      if (signoutModal) {
        signoutModal.style.display = 'none';
      }
    });
  }
  
  // Confirm sign out
  if (confirmSignoutButton) {
    confirmSignoutButton.addEventListener('click', async () => {
      try {
        await signOut(auth);
        window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
      } catch (error) {
        console.error('Error signing out:', error);
        showErrorMessage('Failed to sign out. Please try again.');
        if (signoutModal) {
          signoutModal.style.display = 'none';
        }
      }
    });
  }
}

// Handle profile picture upload
async function handleProfilePictureUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  const user = auth.currentUser;
  if (!user) {
    showErrorMessage("User not authenticated. Please refresh.", "error");
    return;
  }

  // Validate file type and size
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    showErrorMessage("Invalid file type. Please select a JPG, PNG, or GIF.", "error");
    if(profilePictureUpload) profilePictureUpload.value = ''; // Clear the input
    return;
  }
  
  const maxSize = 1 * 1024 * 1024; // 1MB
  if (file.size > maxSize) {
    showErrorMessage("File is too large. Maximum size is 1MB.", "error");
    if(profilePictureUpload) profilePictureUpload.value = ''; // Clear the input
    return;
  }

  // Show loading state
  showLoadingState(true);

  // Read the file as base64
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

      // Update user document with the image data
      const userDocRef = doc(db, "students", user.uid);
      await updateDoc(userDocRef, {
        profilePictureBase64: base64Data,
        profilePictureMimeType: mimeType,
        profilePictureLastUpdated: serverTimestamp()
      });

      showTemporaryMessage("success", "Profile picture updated successfully!");
      
      // Update the displayed image
      const dataUrl = `data:${mimeType};base64,${base64Data}`;
      if (profilePictureDisplay) {
        profilePictureDisplay.src = dataUrl;
      }
      
      // Update all profile picture instances on the page
      const allProfilePics = document.querySelectorAll(".profile-picture, .profile-picture-mini");
      allProfilePics.forEach(img => {
        img.src = dataUrl;
      });

    } catch (error) {
      console.error("Error updating profile picture:", error);
      showErrorMessage("Failed to update profile picture. Please try again.", "error");
    } finally {
      showLoadingState(false);
      if(profilePictureUpload) profilePictureUpload.value = '';
    }
  };

  reader.onerror = (error) => {
    console.error("Error reading file:", error);
    showErrorMessage("Error reading image file.", "error");
    showLoadingState(false);
    if(profilePictureUpload) profilePictureUpload.value = '';
  };
}
