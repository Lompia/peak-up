import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, updatePassword } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js"
import { getFirestore, doc, getDoc, updateDoc } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

// Debug mode
const DEBUG = true

function debugLog(...args) {
  if (DEBUG) {
    console.log(...args)
  }
}

// DOM Elements
const profilePicture = document.getElementById("profile-picture")
const uploadPictureBtn = document.getElementById("upload-picture")
const togglePasswordBtn = document.getElementById("toggle-password")
const passwordInput = document.getElementById("password")
const editButtons = document.querySelectorAll(".edit-btn")

// Form fields - Personal Information
const familyNameInput = document.getElementById("family-name")
const givenNameInput = document.getElementById("given-name")
const middleInitialInput = document.getElementById("middle-initial")
const ageInput = document.getElementById("age")
const birthDateInput = document.getElementById("birth-date")
const sexInput = document.getElementById("sex")

// Form fields - School Information
const studentIdInput = document.getElementById("student-id")
const collegeInput = document.getElementById("college")
const programInput = document.getElementById("program")
// Year Level removed as requested
// const yearLevelInput = document.getElementById("year-level")

// Form fields - Account Information
const emailInput = document.getElementById("email")

// State variables
let currentUser = null
let userData = null
const isEditing = {
  personal: false,
  school: false,
  account: false,
}

// Default profile picture
const defaultProfilePic =
  "data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3e%3crect width='150' height='150' fill='%23e0e0e0'/%3e%3ctext x='75' y='75' font-size='20' text-anchor='middle' dominant-baseline='middle' fill='%23858585'%3eProfile%3c/text%3e%3c/svg%3e"

// Initialize the page
document.addEventListener("DOMContentLoaded", () => {
  debugLog("DOM Content Loaded")

  // Check authentication status
  onAuthStateChanged(auth, async (user) => {
    debugLog("Auth State Changed:", user?.email)

    if (user) {
      currentUser = user
      debugLog("Current User:", currentUser.uid, currentUser.email)

      try {
        // First verify if the user is a faculty member
        const userRef = doc(db, "faculty", user.uid)
        debugLog("Checking faculty document at:", userRef.path)

        const userDoc = await getDoc(userRef)
        debugLog("Faculty document exists:", userDoc.exists())

        if (!userDoc.exists()) {
          debugLog("No faculty document found")
          showMessage("Faculty profile not found. Please contact support.", "error")
          return
        }

        // Load user data
        userData = userDoc.data()
        debugLog("User data loaded:", userData)

        // Populate form fields
        populateFormFields()

        // Set up event listeners
        setupEventListeners()

        showMessage("Account settings loaded successfully", "success")
      } catch (error) {
        console.error("Error loading faculty data:", error)
        showMessage("Error loading profile data", "error")
      }
    } else {
      debugLog("No user logged in, redirecting")
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })
})

// Populate form fields with user data
function populateFormFields() {
  if (!userData) return

  // Extract data using optional chaining
  const personal = userData?.personal || {}
  const school = userData?.school || {}
  const account = userData?.account || {}

  debugLog("Populating form fields with:", { personal, school, account })

  // Set profile picture
  if (userData.profilePicture) {
    profilePicture.src = userData.profilePicture
    profilePicture.onerror = () => {
      debugLog("Profile picture load error, using default")
      profilePicture.src = defaultProfilePic
    }
  } else {
    profilePicture.src = defaultProfilePic
  }

  // Personal Information
  familyNameInput.value = personal.familyName || ""
  givenNameInput.value = personal.givenName || ""
  middleInitialInput.value = personal.middleInitial || ""
  ageInput.value = personal.age || ""

  // Format birth date for input field (YYYY-MM-DD)
  if (personal.birthDate) {
    try {
      const date = new Date(personal.birthDate)
      const formattedDate = date.toISOString().split("T")[0]
      birthDateInput.value = formattedDate
    } catch (error) {
      debugLog("Error formatting birth date:", error)
      birthDateInput.value = ""
    }
  }

  sexInput.value = personal.sex || "male"

  // School Information - Adjust field names to match faculty data structure
  studentIdInput.value = school.id || ""
  collegeInput.value = school.college || ""
  programInput.value = school.department || "" // Using department for program
  // Year Level field removed as requested
  // yearLevelInput.value = school.yearLevel || "1"

  // Account Information
  emailInput.value = account.email || currentUser.email || ""
  passwordInput.value = "********" // Placeholder for security

  debugLog("Form fields populated successfully")
}

// Set up event listeners
function setupEventListeners() {
  // Profile picture upload
  uploadPictureBtn.addEventListener("click", handleProfilePictureUpload)

  // Password toggle
  togglePasswordBtn.addEventListener("click", togglePasswordVisibility)

  // Edit buttons
  editButtons.forEach((button) => {
    const section = button.dataset.section
    button.addEventListener("click", () => toggleEditMode(section, button))
  })
}

// Handle profile picture upload
function handleProfilePictureUpload() {
  const input = document.createElement("input")
  input.type = "file"
  input.accept = "image/*"

  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (file) {
      try {
        showMessage("Uploading profile picture...", "info")

        // Upload to Firebase Storage
        const imageRef = storageRef(storage, `profile-pictures/${currentUser.uid}`)
        const metadata = {
          contentType: file.type,
          customMetadata: {
            "Access-Control-Allow-Origin": "*",
          },
        }

        await uploadBytes(imageRef, file, metadata)
        const downloadURL = await getDownloadURL(imageRef)
        const cacheBustedURL = `${downloadURL}?t=${new Date().getTime()}`

        // Update profile picture in Firestore
        const userRef = doc(db, "faculty", currentUser.uid)
        await updateDoc(userRef, {
          profilePicture: cacheBustedURL,
        })

        // Update UI
        profilePicture.src = cacheBustedURL
        profilePicture.crossOrigin = "anonymous"

        // Update local data
        userData.profilePicture = cacheBustedURL

        showMessage("Profile picture updated successfully!", "success")
      } catch (error) {
        console.error("Error uploading profile picture:", error)
        showMessage("Failed to upload profile picture", "error")
      }
    }
  }

  input.click()
}

// Toggle password visibility
function togglePasswordVisibility() {
  const icon = togglePasswordBtn.querySelector("i")

  if (passwordInput.type === "password") {
    passwordInput.type = "text"
    icon.classList.remove("fa-eye-slash")
    icon.classList.add("fa-eye")
  } else {
    passwordInput.type = "password"
    icon.classList.remove("fa-eye")
    icon.classList.add("fa-eye-slash")
  }
}

// Toggle edit mode for a section
function toggleEditMode(section, button) {
  const isCurrentlyEditing = isEditing[section]

  if (isCurrentlyEditing) {
    // Save changes
    saveChanges(section)

    // Update button text
    button.innerHTML = '<i class="fas fa-edit"></i> Edit'

    // Disable inputs
    const inputs = document.querySelectorAll(`.settings-section:nth-of-type(${getSectionIndex(section)}) .info-input`)
    inputs.forEach((input) => {
      input.disabled = true
    })
  } else {
    // Enable editing
    button.innerHTML = '<i class="fas fa-save"></i> Save'

    // Enable inputs
    const inputs = document.querySelectorAll(`.settings-section:nth-of-type(${getSectionIndex(section)}) .info-input`)
    inputs.forEach((input) => {
      // Don't enable email field (requires special verification)
      if (input.id === "email") return

      // Don't enable password field (requires special handling)
      if (input.id === "password") {
        input.value = ""
        input.placeholder = "Enter new password"
        return
      }

      input.disabled = false
    })
  }

  // Toggle edit state
  isEditing[section] = !isCurrentlyEditing
}

// Get section index for querySelector
function getSectionIndex(section) {
  switch (section) {
    case "personal":
      return 2 // Personal info is the 2nd section (1-indexed)
    case "school":
      return 3 // School info is the 3rd section
    case "account":
      return 4 // Account info is the 4th section
    default:
      return 1
  }
}

// Save changes for a section
async function saveChanges(section) {
  try {
    showMessage(`Saving ${section} information...`, "info")

    const userRef = doc(db, "faculty", currentUser.uid)

    switch (section) {
      case "personal":
        await updatePersonalInfo(userRef)
        break
      case "school":
        await updateSchoolInfo(userRef)
        break
      case "account":
        await updateAccountInfo()
        break
    }

    showMessage(`${section.charAt(0).toUpperCase() + section.slice(1)} information updated successfully!`, "success")
  } catch (error) {
    console.error(`Error saving ${section} information:`, error)
    showMessage(`Failed to update ${section} information`, "error")
  }
}

// Update personal information
async function updatePersonalInfo(userRef) {
  const updatedPersonal = {
    familyName: familyNameInput.value,
    givenName: givenNameInput.value,
    middleInitial: middleInitialInput.value,
    age: ageInput.value ? Number.parseInt(ageInput.value) : null,
    birthDate: birthDateInput.value,
    sex: sexInput.value,
  }

  // Update Firestore
  await updateDoc(userRef, {
    personal: updatedPersonal,
  })

  // Update local data
  userData.personal = updatedPersonal

  debugLog("Personal information updated:", updatedPersonal)
}

// Update school information
async function updateSchoolInfo(userRef) {
  const updatedSchool = {
    id: studentIdInput.value,
    college: collegeInput.value,
    department: programInput.value, // Using department for program
    // Year Level field removed as requested
  }

  // Update Firestore
  await updateDoc(userRef, {
    school: updatedSchool,
  })

  // Update local data
  userData.school = updatedSchool

  debugLog("School information updated:", updatedSchool)
}

// Update account information
async function updateAccountInfo() {
  // Check if password was changed
  if (passwordInput.value && passwordInput.value !== "********") {
    try {
      // Update password in Firebase Auth
      await updatePassword(currentUser, passwordInput.value)
      debugLog("Password updated successfully")

      // Reset password field
      passwordInput.value = "********"
    } catch (error) {
      console.error("Error updating password:", error)
      throw new Error("Failed to update password. You may need to re-authenticate.")
    }
  }

  // Note: Email updates require verification and re-authentication
  // This is not implemented in this basic version
}

// Show message function
function showMessage(message, type = "success") {
  // Check if a message container already exists
  let messageContainer = document.querySelector(".message-container")

  // Create message container if it doesn't exist
  if (!messageContainer) {
    messageContainer = document.createElement("div")
    messageContainer.className = "message-container"
    messageContainer.style.position = "fixed"
    messageContainer.style.top = "20px"
    messageContainer.style.right = "20px"
    messageContainer.style.zIndex = "1000"
    document.body.appendChild(messageContainer)
  }

  // Create message element
  const messageElement = document.createElement("div")
  messageElement.className = `message ${type}-message`
  messageElement.style.backgroundColor = type === "success" ? "#4CAF50" : type === "error" ? "#F44336" : "#2196F3"
  messageElement.style.color = "white"
  messageElement.style.padding = "10px 20px"
  messageElement.style.borderRadius = "4px"
  messageElement.style.marginBottom = "10px"
  messageElement.style.boxShadow = "0 2px 5px rgba(0,0,0,0.2)"
  messageElement.style.display = "flex"
  messageElement.style.alignItems = "center"
  messageElement.style.justifyContent = "space-between"

  // Add message text
  const textSpan = document.createElement("span")
  textSpan.textContent = message
  messageElement.appendChild(textSpan)

  // Add close button
  const closeButton = document.createElement("button")
  closeButton.innerHTML = "&times;"
  closeButton.style.background = "none"
  closeButton.style.border = "none"
  closeButton.style.color = "white"
  closeButton.style.fontSize = "20px"
  closeButton.style.marginLeft = "10px"
  closeButton.style.cursor = "pointer"
  closeButton.onclick = () => messageElement.remove()
  messageElement.appendChild(closeButton)

  // Add to container
  messageContainer.appendChild(messageElement)

  // Auto remove after 5 seconds
  setTimeout(() => {
    if (messageElement.parentNode) {
      messageElement.remove()
    }
  }, 5000)
}
