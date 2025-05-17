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
const CACHE_KEY = "studentProfileData"
const CACHE_EXPIRATION = 7 * 24 * 60 * 60 * 1000 // 7 days in milliseconds (was 30 minutes)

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
function saveToCache(userId, data) {
  const cacheData = {
    timestamp: Date.now(),
    userData: data,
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

    return parsedData.userData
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

async function loadUserData(user, forceRefresh = false) {
  try {
    // Check cache first if not forcing refresh
    if (!forceRefresh) {
      const cachedData = getFromCache(user.uid)
      if (cachedData) {
        console.log("Using cached profile data - persistent for 7 days")
        updateAllProfileFields(user, cachedData)
        checkForSuccessMessage()
        addRefreshButton()
        return
      }
    }

    // If no cache or forcing refresh, fetch from Firestore
    showLoadingState(true)
    const userDoc = await getDoc(doc(db, "students", user.uid))

    if (userDoc.exists()) {
      const userData = userDoc.data()

      // Update UI with fetched data
      updateAllProfileFields(user, userData)

      // Save to cache for future visits
      saveToCache(user.uid, userData)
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

function updateAllProfileFields(user, userData) {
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
    // Try to get from cache first
    let userData = getFromCache(uid)

    // If not in cache, fetch from Firestore
    if (!userData) {
      const userDoc = await getDoc(doc(db, "students", uid))
      if (userDoc.exists()) {
        userData = userDoc.data()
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

document.addEventListener("DOMContentLoaded", () => {
  setupPasswordToggle()
  setupEditLink()

  onAuthStateChanged(auth, (user) => {
    if (user) {
      loadUserData(user)
      setupSignOut()
    } else {
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Get modal elements
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const signoutBtn = document.querySelector(".sign-out-button")

  // Show modal when sign out button is clicked
  signoutBtn.addEventListener("click", (e) => {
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
      console.error("Error signing out:", error)
    }
  })

  // Close modal when clicking outside
  window.addEventListener("click", (e) => {
    if (e.target === signoutModal) {
      signoutModal.style.display = "none"
    }
  })
})
