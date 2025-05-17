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

const profileName = document.getElementById("profile-name")
const familyName = document.getElementById("family-name")
const givenName = document.getElementById("given-name")
const middleInitial = document.getElementById("middle-initial")
const age = document.getElementById("age")
const birthDate = document.getElementById("birth-date")
const sex = document.getElementById("sex")
const studentId = document.getElementById("student-id")
const yearLevel = document.getElementById("year-level")
const course = document.getElementById("course")
const department = document.getElementById("department")
const email = document.getElementById("email")
const passwordField = document.getElementById("password-field")
const togglePasswordButton = document.getElementById("toggle-password")
const toggleIcon = document.getElementById("toggle-icon")
const profilePicture = document.getElementById("profile-picture")
const signOutButton = document.getElementById("sign-out-button")
const loadingIndicator = document.getElementById("loading-indicator")
const errorContainer = document.getElementById("error-container")
const contentState = document.querySelector(".content-state")

// Cache configuration
const CACHE_KEY = "studentProfileData"
const CACHE_EXPIRATION = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds

// User type constants
const USER_TYPES = {
  STUDENT: "student",
  FACULTY: "faculty",
  VENDOR: "vendor",
}

const isPasswordVisible = false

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

function capitalizeFirstLetter(str) {
  return str ? str.charAt(0).toUpperCase() + str.slice(1) : ""
}

// Update the setupPasswordToggle function
function setupPasswordToggle() {
  const passwordField = document.getElementById("password-field")
  const toggleBtn = document.getElementById("toggle-password")
  const toggleIcon = document.getElementById("toggle-icon")

  if (!passwordField || !toggleBtn || !toggleIcon) {
    console.warn("Password toggle elements not found")
    return
  }

  toggleBtn.addEventListener("click", () => {
    const isVisible = passwordField.textContent !== "********"
    passwordField.textContent = isVisible ? "********" : passwordField.dataset.actualPassword || "Not specified"
    toggleIcon.classList.toggle("fa-eye-slash", !isVisible)
    toggleIcon.classList.toggle("fa-eye", isVisible)
  })
}

// Add the My Orders button functionality
function addMyOrdersButton() {
  const profileContainer = document.querySelector(".profile-info")
  if (!profileContainer) return

  // Check if My Orders button already exists
  if (document.getElementById("my-orders-link")) return

  const myOrdersButton = document.createElement("a")
  myOrdersButton.id = "my-orders-link"
  myOrdersButton.className = "my-orders-button"
  myOrdersButton.href = "../StudentOrder/StudentOrder.html"
  myOrdersButton.innerHTML = '<i class="fas fa-shopping-cart"></i><span class="button-text">My Orders</span>'
  myOrdersButton.title = "View my orders"

  profileContainer.appendChild(myOrdersButton)
}

// Add refresh button
function addRefreshButton() {
  const profileContainer = document.querySelector(".profile-info")
  if (!profileContainer) return

  // Check if refresh button already exists
  if (document.getElementById("refresh-profile")) return

  const refreshButton = document.createElement("a")
  refreshButton.id = "refresh-profile"
  refreshButton.className = "refresh-button"
  refreshButton.innerHTML = '<i class="fas fa-sync-alt"></i>'
  refreshButton.title = "Refresh profile data"

  refreshButton.addEventListener("click", (e) => {
    e.preventDefault()
    const user = auth.currentUser
    if (user) {
      // Clear cache and reload data
      localStorage.removeItem(`${CACHE_KEY}_${user.uid}`)
      loadUserData(user, true)
      showTemporaryMessage("success", "Refreshing profile data from server...")
    }
  })

  // Insert after the My Orders button
  const myOrdersButton = document.getElementById("my-orders-link")
  if (myOrdersButton) {
    myOrdersButton.parentNode.insertBefore(refreshButton, myOrdersButton.nextSibling)
  } else {
    profileContainer.appendChild(refreshButton)
  }
}

// Save data to localStorage with timestamp
function saveToCache(userId, data) {
  const cacheData = {
    timestamp: Date.now(),
    userData: data,
  }
  localStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(cacheData))
  console.log("Student profile data saved to persistent cache")
}

// Get data from localStorage if it exists and is not expired
function getFromCache(userId) {
  const cachedData = localStorage.getItem(`${CACHE_KEY}_${userId}`)
  if (!cachedData) return null

  try {
    const parsedData = JSON.parse(cachedData)
    const now = Date.now()

    // Check if cache is expired
    if (now - parsedData.timestamp > CACHE_EXPIRATION) {
      localStorage.removeItem(`${CACHE_KEY}_${userId}`)
      return null
    }

    return parsedData.userData
  } catch (error) {
    console.error("Error parsing cached data:", error)
    localStorage.removeItem(`${CACHE_KEY}_${userId}`)
    return null
  }
}

// Determine user type by checking collections
async function determineUserType(uid) {
  try {
    console.log("Determining user type for UID:", uid)

    // First check if we already have the user type in session storage
    const storedUserType = sessionStorage.getItem("userType")
    if (storedUserType) {
      console.log("User type from session storage:", storedUserType)
      return storedUserType
    }

    // Check student collection first
    const studentRef = doc(db, "students", uid)
    const studentSnap = await getDoc(studentRef)
    console.log("Student check result:", studentSnap.exists())
    if (studentSnap.exists()) {
      sessionStorage.setItem("userType", USER_TYPES.STUDENT)
      return USER_TYPES.STUDENT
    }

    // Check faculty collection
    const facultyRef = doc(db, "faculty", uid)
    const facultySnap = await getDoc(facultyRef)
    console.log("Faculty check result:", facultySnap.exists())
    if (facultySnap.exists()) {
      sessionStorage.setItem("userType", USER_TYPES.FACULTY)
      return USER_TYPES.FACULTY
    }

    // Check vendor collection
    const vendorRef = doc(db, "vendors", uid)
    const vendorSnap = await getDoc(vendorRef)
    console.log("Vendor check result:", vendorSnap.exists())
    if (vendorSnap.exists()) {
      sessionStorage.setItem("userType", USER_TYPES.VENDOR)
      return USER_TYPES.VENDOR
    }

    // No matching user type found
    return null
  } catch (error) {
    console.error("Error determining user type:", error)
    return null
  }
}

// Redirect to the correct profile page based on user type
async function redirectToCorrectProfile(user) {
  try {
    const userType = await determineUserType(user.uid)
    console.log("User type for redirect check:", userType)

    // If we're not on the correct profile page, redirect
    if (userType && userType !== USER_TYPES.STUDENT) {
      const currentPath = window.location.pathname
      console.log("Current path:", currentPath)

      // If we're on the student profile page but user is not a student
      if (currentPath.includes("Student/StudentProfile")) {
        if (userType === USER_TYPES.FACULTY) {
          console.log("Redirecting to faculty profile")
          window.location.href = "../../Faculty/FacultyProfile/FacultyProfile.html"
          return true // Redirect initiated
        } else if (userType === USER_TYPES.VENDOR) {
          console.log("Redirecting to vendor profile")
          window.location.href = "../../Vendor/VendorProfile/VendorProfile.html"
          return true // Redirect initiated
        }
      }
    }

    return false // No redirect needed
  } catch (error) {
    console.error("Error redirecting to correct profile:", error)
    return false
  }
}

async function loadUserData(user, forceRefresh = false) {
  try {
    console.log("Loading user data for:", user.uid)

    // First check if we need to redirect to a different profile page
    const shouldRedirect = await redirectToCorrectProfile(user)
    if (shouldRedirect) {
      console.log("Redirect initiated, stopping data load")
      return // Don't continue loading data if we're redirecting
    }

    // Handle either normal loading or content-only loading
    const isContentLoading = document.getElementById("loading-text").style.display === "block"

    if (!isContentLoading && !forceRefresh) {
      // Check cache first if not forcing refresh
      const cachedData = getFromCache(user.uid)
      if (cachedData) {
        console.log("Using cached profile data - persistent for 7 days")
        updateProfileFields(user, cachedData)
        checkForSuccessMessage()
        addRefreshButton()
        return
      }
    }

    // If no cache or forcing refresh, fetch from Firestore
    if (!isContentLoading) {
      showLoadingState(true)
    }

    const docRef = doc(db, "students", user.uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      const userData = docSnap.data()
      console.log("Fetched student data:", userData)

      // Update UI with fetched data
      updateProfileFields(user, userData)

      // Save to cache for future visits
      saveToCache(user.uid, userData)

      checkForSuccessMessage()
      addRefreshButton()
    } else {
      showErrorMessage("User data not found. Please try again.")
    }
  } catch (error) {
    console.error("Error loading user data:", error)
    showErrorMessage("Failed to load user data. Please refresh the page.")
  } finally {
    showLoadingState(false)
    showContentLoadingState(false)
  }
}

function updateProfileFields(user, userData) {
  // Ensure we have a personal object
  const personal = userData.personal || {}
  const account = userData.account || {}
  const school = userData.school || {}

  // Update profile name and picture
  if (profileName) {
    profileName.textContent = `${personal.givenName || ""} ${personal.familyName || ""}`.trim() || "No name provided"
  }

  if (familyName) familyName.textContent = personal.familyName || "Not specified"
  if (givenName) givenName.textContent = personal.givenName || "Not specified"
  if (middleInitial) middleInitial.textContent = personal.middleInitial || "None"

  // Calculate age if not provided but birth date is available
  if (age) {
    if (personal.age) {
      age.textContent = personal.age
    } else if (personal.birthDate) {
      age.textContent = calculateAge(personal.birthDate)
    } else {
      age.textContent = "Not specified"
    }
  }

  if (birthDate) birthDate.textContent = formatDate(personal.birthDate)
  if (sex) sex.textContent = capitalizeFirstLetter(personal.sex) || "Not specified"

  if (studentId) studentId.textContent = school.id || "Not specified"
  if (yearLevel) yearLevel.textContent = school.yearLevel || "Not specified"
  if (course) course.textContent = school.course || "Not specified"
  if (department) department.textContent = school.department || "Not specified"

  if (email) email.textContent = account.email || user.email || "Not specified"

  if (passwordField) {
    passwordField.textContent = "********"
    passwordField.dataset.actualPassword = account.password || ""
  }

  if (profilePicture && personal.profilePicture) {
    profilePicture.src = personal.profilePicture
  }
}

function showLoadingState(isLoading) {
  if (loadingIndicator) loadingIndicator.style.display = isLoading ? "block" : "none"
  if (contentState) contentState.style.display = isLoading ? "none" : "block"
}

function showContentLoadingState(isLoading) {
  const loadingText = document.getElementById("loading-text")
  if (loadingText) loadingText.style.display = isLoading ? "block" : "none"
}

function showErrorMessage(message) {
  if (errorContainer) {
    errorContainer.textContent = message
    errorContainer.style.display = "block"
  } else {
    showTemporaryMessage("error", message)
  }
}

function showTemporaryMessage(type, text) {
  // Remove any existing messages first
  const existingMessages = document.querySelectorAll(".success-message, .error-message")
  existingMessages.forEach((msg) => msg.remove())

  // Create the message element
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

function checkForSuccessMessage() {
  const urlParams = new URLSearchParams(window.location.search)
  if (urlParams.get("success") === "true") {
    showTemporaryMessage("success", "Profile updated successfully!")
    window.history.replaceState({}, document.title, window.location.pathname)
  }
}

function setupSignOut() {
  const signOutButton = document.getElementById("sign-out-button")
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")

  if (signOutButton) {
    signOutButton.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })

    // Hide modal when cancel is clicked
    cancelSignoutBtn.addEventListener("click", () => {
      signoutModal.style.display = "none"
    })

    // Handle sign out when confirm is clicked
    confirmSignoutBtn.addEventListener("click", async () => {
      try {
        // Clear cache when signing out
        const user = auth.currentUser
        if (user) {
          localStorage.removeItem(`${CACHE_KEY}_${user.uid}`)
          console.log("Profile cache cleared on sign out")
        }

        await signOut(auth)
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Sign out error:", error)
        showErrorMessage("Failed to sign out. Please try again.")
      }
    })

    // Close modal when clicking outside
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }
}

function setupEditLink() {
  const editLink = document.getElementById("edit-profile-link")
  const editLoading = document.getElementById("edit-loading")

  if (editLink && editLoading) {
    editLink.addEventListener("click", function (e) {
      e.preventDefault()

      // Show loading indicator
      editLoading.style.display = "flex"

      // Store the href to navigate to
      const href = this.getAttribute("href")

      // Get current user data and store in sessionStorage
      const user = auth.currentUser
      if (user) {
        loadUserDataForEdit(user.uid, href)
      } else {
        // Fallback if no user is found
        setTimeout(() => {
          window.location.href = href
        }, 2000)
      }
    })
  }
}

async function loadUserDataForEdit(uid, redirectUrl) {
  try {
    // Try to get from cache first
    let userData = getFromCache(uid)

    // If not in cache, fetch from Firestore
    if (!userData) {
      const docRef = doc(db, "students", uid)
      const docSnap = await getDoc(docRef)

      if (docSnap.exists()) {
        userData = docSnap.data()
      }
    }

    // Store the user data in sessionStorage if available
    if (userData) {
      sessionStorage.setItem("studentEditData", JSON.stringify(userData))
    }

    // Wait a bit longer to show the loading animation (2 seconds)
    setTimeout(() => {
      window.location.href = redirectUrl
    }, 2000)
  } catch (error) {
    console.error("Error loading user data for edit:", error)
    // On error, redirect anyway after showing loading for a while
    setTimeout(() => {
      window.location.href = redirectUrl
    }, 2000)
  }
}

// Fix the home button to navigate to the logged-in page
function setupHomeButton() {
  const homeButton = document.querySelector(".home-button")
  if (homeButton) {
    homeButton.href = "../../LandingPage-loggedin.html"
  }
}

document.addEventListener("DOMContentLoaded", () => {
  if (togglePasswordButton) {
    setupPasswordToggle()
  }

  setupEditLink()
  setupHomeButton()

  // Check if we're coming from the edit page (canceling or after save)
  const isLoadingFromEdit = sessionStorage.getItem("studentProfileLoading") === "true"

  if (isLoadingFromEdit) {
    // Clear the flag
    sessionStorage.removeItem("studentProfileLoading")

    // Show the loading text at the top
    showContentLoadingState(true)

    // Hide the main loading spinner
    if (loadingIndicator) loadingIndicator.style.display = "none"

    // Show the content area with loading states
    if (contentState) contentState.style.display = "block"

    // Set profile fields to loading state
    if (profileName) profileName.textContent = "Loading..."
    if (profilePicture && profilePicture.parentElement) {
      const roleElement = profilePicture.nextElementSibling.querySelector(".profile-role")
      if (roleElement) roleElement.textContent = "Student"
    }

    // Set all other fields to '-'
    const infoValues = document.querySelectorAll(".info-value")
    infoValues.forEach((value) => {
      if (value.id !== "profile-name") {
        value.textContent = "-"
      }
    })
  }

  // Add My Orders button if it doesn't exist in HTML
  if (!document.getElementById("my-orders-link")) {
    addMyOrdersButton()
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadUserData(user)
      setupSignOut()
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })
})
