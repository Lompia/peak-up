import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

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

const loadingIndicator = document.getElementById("loading-indicator")
const errorContainer = document.getElementById("error-container")
const contentState = document.querySelector(".content-state")
const signOutButton = document.getElementById("sign-out-button")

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
  const firstName = userData.personal?.givenName || "";
  const lastName = userData.personal?.familyName || "";
  const fullName = `${firstName} ${lastName}`.trim();
  updateField("profile-name", fullName || "Student");

  // Determine and update student type based on college
  let studentType = "College Student";
  if (userData.school?.college === "SHS") {
    studentType = "Senior High School Student";
  }
  updateField("student-type", studentType);

  // Update student ID
  updateField("student-id", `Student ID: ${userData.school?.id || "-"}`);

  // Update course & year
  updateField("course-year", `${userData.school?.program || "-"} - ${userData.school?.yearLevel || "-"}`);

  // Update email
  updateField("email", `Email: ${userData.account?.email || user.email || "-"}`);

  // Update profile pictures if available
  const profilePicUrl =
    userData.profilePicture ||
    "https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4";
  document.querySelectorAll(".profile-picture, .profile-picture-mini").forEach((img) => {
    img.src = profilePicUrl;
    img.onerror = () => {
      img.src = "https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4";
    };
  });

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
  };
  sessionStorage.setItem("studentEditData", JSON.stringify(editData));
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
  const existingMessages = document.querySelectorAll(".success-message")
  existingMessages.forEach((msg) => msg.remove())

  // Create the success message element
  const messageDiv = document.createElement("div")
  messageDiv.className = `${type}-message`
  messageDiv.innerHTML = `
    <i class="fas ${type === "error" ? "fa-exclamation-circle" : "fa-check-circle"}"></i>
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

function setupEditLink() {
  const editLink = document.querySelector(".edit-icon")
  if (!editLink) return

  editLink.addEventListener("click", async (e) => {
    e.preventDefault()
    const href = editLink.getAttribute("href")

    try {
      const user = auth.currentUser
      if (!user) throw new Error("No authenticated user")

      const userDoc = await getDoc(doc(db, "students", user.uid))
      if (userDoc.exists()) {
        sessionStorage.setItem("studentEditData", JSON.stringify(userDoc.data()))
      }

      window.location.href = href
    } catch (error) {
      console.error("Error preparing edit data:", error)
      window.location.href = href // Navigate anyway
    }
  })
}

// Initialize
document.addEventListener("DOMContentLoaded", () => {
  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadUserData(user)
      setupEditLink()
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Get modal elements
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const signoutBtn = document.querySelector(".sign-out-button")

  if (signoutBtn && signoutModal) {
    // Show modal when sign out button is clicked
    signoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })

    // Hide modal when cancel is clicked
    if (cancelSignoutBtn) {
      cancelSignoutBtn.addEventListener("click", () => {
        signoutModal.style.display = "none"
      })
    }

    // Handle sign out when confirm is clicked
    if (confirmSignoutBtn) {
      confirmSignoutBtn.addEventListener("click", async () => {
        try {
          await signOut(auth)
          window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
        } catch (error) {
          console.error("Error signing out:", error)
          showErrorMessage("Failed to sign out. Please try again.")
        }
      })
    }

    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }
})

// Handle edit button click
document.querySelector(".edit-btn").addEventListener("click", () => {
  window.location.href = "AccountSettingsStudent.html"
})

// Setup signout functionality
const signoutBtn = document.querySelector(".sign-out-button")
const signoutModal = document.getElementById("signout-modal")
const confirmSignoutBtn = document.getElementById("confirm-signout")
const cancelSignoutBtn = document.getElementById("cancel-signout")

if (signoutBtn) {
  signoutBtn.addEventListener("click", (e) => {
    e.preventDefault()
    if (signoutModal) {
      signoutModal.style.display = "flex"
    } else {
      // If no modal exists, sign out directly
      signOut(auth)
        .then(() => {
          window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
        })
        .catch((error) => {
          console.error("Error signing out:", error)
          showErrorMessage("Failed to sign out. Please try again.")
        })
    }
  })
}
