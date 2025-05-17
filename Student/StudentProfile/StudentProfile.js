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

// Cache configuration
const CACHE_KEY = "profileData" // Changed from studentProfileData to be more generic
const CACHE_EXPIRATION = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds

// User type constants
const USER_TYPES = {
  STUDENT: "student",
  FACULTY: "faculty",
  VENDOR: "vendor",
}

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

// Save data to localStorage with timestamp
function saveToCache(userId, data, userType) {
  const cacheData = {
    timestamp: Date.now(),
    userData: data,
    userType: userType, // Store user type with the cache
  }
  localStorage.setItem(`${CACHE_KEY}_${userId}`, JSON.stringify(cacheData))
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

    return parsedData
  } catch (error) {
    console.error("Error parsing cached data:", error)
    localStorage.removeItem(`${CACHE_KEY}_${userId}`)
    return null
  }
}

// Add a refresh button to manually update profile data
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

    // Check faculty collection first (changed order to prioritize faculty)
    const facultyRef = doc(db, "faculty", uid)
    const facultySnap = await getDoc(facultyRef)
    console.log("Faculty check result:", facultySnap.exists())
    if (facultySnap.exists()) {
      sessionStorage.setItem("userType", USER_TYPES.FACULTY)
      return USER_TYPES.FACULTY
    }

    // Check student collection
    const studentRef = doc(db, "students", uid)
    const studentSnap = await getDoc(studentRef)
    console.log("Student check result:", studentSnap.exists())
    if (studentSnap.exists()) {
      sessionStorage.setItem("userType", USER_TYPES.STUDENT)
      return USER_TYPES.STUDENT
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

// Fetch user data based on user type
async function fetchUserData(uid, userType) {
  try {
    console.log(`Fetching ${userType} data for UID:`, uid)

    // Handle collection name correctly (faculty doesn't need 's' at the end)
    const collectionName = userType === USER_TYPES.FACULTY ? "faculty" : `${userType}s`
    const userRef = doc(db, collectionName, uid)
    const userSnap = await getDoc(userRef)

    if (userSnap.exists()) {
      return userSnap.data()
    }
    return null
  } catch (error) {
    console.error(`Error fetching ${userType} data:`, error)
    return null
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

    // Determine user type
    const userType = await determineUserType(user.uid)
    if (!userType) {
      showErrorMessage("Could not determine user type. Please contact support.")
      return
    }

    // Check cache first if not forcing refresh
    if (!forceRefresh) {
      const cachedData = getFromCache(user.uid)
      if (cachedData) {
        console.log("Using cached profile data - persistent for 7 days")
        updateAllProfileFields(user, cachedData.userData, cachedData.userType)
        checkForSuccessMessage()
        addRefreshButton()
        return
      }
    }

    // If no cache or forcing refresh, fetch from Firestore
    showLoadingState(true)
    const userData = await fetchUserData(user.uid, userType)

    if (userData) {
      console.log(`Fetched ${userType} data:`, userData)

      // Update UI with fetched data
      updateAllProfileFields(user, userData, userType)

      // Save to cache for future visits
      saveToCache(user.uid, userData, userType)
      console.log("Profile data saved to persistent cache")

      checkForSuccessMessage()
      addRefreshButton()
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

function updateAllProfileFields(user, userData, userType) {
  // Handle different user types differently
  if (userType === USER_TYPES.STUDENT) {
    updateStudentProfileFields(user, userData)
  } else if (userType === USER_TYPES.FACULTY) {
    // If we're on the student profile page but showing faculty data temporarily
    // (this shouldn't happen with proper redirects, but just in case)
    updateFacultyProfileFields(user, userData)
  } else if (userType === USER_TYPES.VENDOR) {
    // Similar handling for vendor data if needed
    updateVendorProfileFields(user, userData)
  }
}

function updateStudentProfileFields(user, userData) {
  updateField(
    "profile-name",
    `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Student",
  )

  updateField("given-name", userData.personal?.givenName || "Not specified")
  updateField("middle-initial", userData.personal?.middleInitial || "None")
  updateField("family-name", userData.personal?.familyName || "Not specified")

  const birthDate = userData.personal?.birthDate
  updateField("birth-date", formatDate(birthDate))
  updateField("age", calculateAge(birthDate))

  updateField("sex", userData.personal?.gender || userData.personal?.sex || "Not specified")
  updateField("contact-number", userData.personal?.contactNumber || "Not specified")
  updateField("address", userData.personal?.address || "Not specified")

  updateField("school-id", userData.school?.id || "Not specified")
  updateField("college", userData.school?.college || userData.school?.department || "Not specified")
  updateField("program", userData.school?.program || "Not specified")
  updateField("year-level", userData.school?.yearLevel || "Not specified")
  updateField("section", userData.school?.section || "Not specified")

  updateField("email", userData.account?.email || user.email || "Not specified")

  const passwordField = document.getElementById("password-field")
  if (passwordField) {
    passwordField.textContent = "********"
    passwordField.dataset.actualPassword = userData.account?.password || ""
  }
}

function updateFacultyProfileFields(user, userData) {
  // This is a simplified version since we should redirect faculty users
  // But just in case they see this page briefly
  updateField(
    "profile-name",
    `${userData.personal?.givenName || userData.givenName || ""} ${userData.personal?.familyName || userData.familyName || ""}`.trim() ||
      "Faculty",
  )

  updateField("given-name", userData.personal?.givenName || userData.givenName || "Not specified")
  updateField("middle-initial", userData.personal?.middleInitial || "None")
  updateField("family-name", userData.personal?.familyName || userData.familyName || "Not specified")

  const birthDate = userData.personal?.birthDate || userData.birthDate
  updateField("birth-date", formatDate(birthDate))
  updateField("age", calculateAge(birthDate))

  updateField(
    "sex",
    userData.personal?.gender || userData.gender || userData.personal?.sex || userData.sex || "Not specified",
  )
  updateField("contact-number", userData.personal?.contactNumber || userData.contactNumber || "Not specified")
  updateField("address", userData.personal?.address || userData.address || "Not specified")

  // Faculty specific fields - map to student fields as best as possible
  updateField("school-id", userData.employeeId || userData.id || "Not specified")
  updateField("college", userData.department || "Not specified")
  updateField("program", userData.position || userData.title || "Not specified")
  updateField("year-level", "N/A") // Not applicable for faculty
  updateField("section", "N/A") // Not applicable for faculty

  updateField("email", userData.account?.email || userData.email || user.email || "Not specified")

  const passwordField = document.getElementById("password-field")
  if (passwordField) {
    passwordField.textContent = "********"
    passwordField.dataset.actualPassword = userData.account?.password || userData.password || ""
  }
}

function updateVendorProfileFields(user, userData) {
  // Simplified vendor profile handling
  updateField("profile-name", userData.name || userData.businessName || "Vendor")

  // Map vendor fields to student profile fields as best as possible
  updateField("given-name", userData.ownerFirstName || userData.contactPerson || "Not specified")
  updateField("middle-initial", "N/A")
  updateField("family-name", userData.ownerLastName || "Not specified")

  updateField("birth-date", "N/A")
  updateField("age", "N/A")

  updateField("sex", "N/A")
  updateField("contact-number", userData.contactNumber || userData.phone || "Not specified")
  updateField("address", userData.address || userData.location || "Not specified")

  updateField("school-id", userData.vendorId || userData.id || "Not specified")
  updateField("college", "N/A")
  updateField("program", userData.businessType || "Not specified")
  updateField("year-level", "N/A")
  updateField("section", "N/A")

  updateField("email", userData.email || user.email || "Not specified")

  const passwordField = document.getElementById("password-field")
  if (passwordField) {
    passwordField.textContent = "********"
    passwordField.dataset.actualPassword = userData.password || ""
  }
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

function setupPasswordToggle() {
  const passwordField = document.getElementById("password-field")
  const toggleBtn = document.getElementById("toggle-password-btn")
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

function setupSignOut() {
  if (signOutButton) {
    signOutButton.addEventListener("click", async (e) => {
      e.preventDefault()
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
    // Determine user type
    const userType = await determineUserType(uid)
    if (!userType) {
      console.error("Could not determine user type for edit")
      // Redirect anyway after a delay
      setTimeout(() => {
        window.location.href = redirectUrl
      }, 2000)
      return
    }

    // Try to get from cache first
    const cachedData = getFromCache(uid)
    let userData = cachedData ? cachedData.userData : null

    // If not in cache, fetch from Firestore
    if (!userData) {
      userData = await fetchUserData(uid, userType)
    }

    // Store the user data in sessionStorage if available
    if (userData) {
      // Store with the appropriate key based on user type
      if (userType === USER_TYPES.STUDENT) {
        sessionStorage.setItem("studentEditData", JSON.stringify(userData))
      } else if (userType === USER_TYPES.FACULTY) {
        sessionStorage.setItem("facultyEditData", JSON.stringify(userData))
      } else if (userType === USER_TYPES.VENDOR) {
        sessionStorage.setItem("vendorEditData", JSON.stringify(userData))
      }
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

document.addEventListener("DOMContentLoaded", () => {
  setupPasswordToggle()
  setupEditLink()

  onAuthStateChanged(auth, (user) => {
    if (user) {
      console.log("User authenticated:", user.uid)
      loadUserData(user)
      setupSignOut()
    } else {
      console.log("No user authenticated, redirecting to login")
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Get modal elements
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const signoutBtn = document.querySelector(".sign-out-button")

  // Show modal when sign out button is clicked
  if (signoutBtn) {
    signoutBtn.addEventListener("click", (e) => {
      e.preventDefault()
      signoutModal.style.display = "flex"
    })
  }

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
        // Clear cache when signing out
        const user = auth.currentUser
        if (user) {
          localStorage.removeItem(`${CACHE_KEY}_${user.uid}`)
          console.log("Profile cache cleared on sign out")
        }

        await signOut(auth)
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
      }
    })
  }

  // Close modal when clicking outside
  if (signoutModal) {
    window.addEventListener("click", (e) => {
      if (e.target === signoutModal) {
        signoutModal.style.display = "none"
      }
    })
  }
})
