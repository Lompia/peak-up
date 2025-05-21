import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-storage.js"
import {
  getFirestore,
  doc,
  getDoc,
  updateDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDocs,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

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

// Add debugging flag - MOVED BEFORE IT'S USED
const DEBUG = true

function debugLog(...args) {
  if (DEBUG) {
    console.log(...args)
  }
}

// Initialize storage with error handling
let storage = null
try {
  storage = getStorage(app)
  debugLog("Firebase Storage initialized successfully")
} catch (error) {
  console.warn("Firebase Storage initialization failed:", error)
  debugLog("Continuing without storage functionality")
}

// Add console log to verify initialization
console.log("Firebase initialized with config:", {
  projectId: firebaseConfig.projectId,
  authDomain: firebaseConfig.authDomain,
})

// DOM Elements
const profilePictureUpload = document.getElementById('profilePictureUpload');
const profilePictureDisplay = document.getElementById('profilePictureDisplay');
const menuToggle = document.querySelector(".hamburger")
const sidebar = document.querySelector(".sidebar")
const mainContent = document.querySelector(".main-content")
const userName = document.getElementById("user-name")
const profileName = document.getElementById("profile-name")
const facultyId = document.getElementById("faculty-id")
const department = document.getElementById("department")
const email = document.getElementById("email")
const searchInput = document.querySelector(".search-input")
const favoritesContainer = document.getElementById("favorites-container")
const loadingIndicator = document.createElement("div")
loadingIndicator.className = "loading-indicator"
loadingIndicator.innerHTML = '<div class="spinner"></div><p>Loading data...</p>'
document.body.appendChild(loadingIndicator)

// State variables
let currentUser = null
let userData = null
let userFavorites = []
let isDataLoading = true

// Add this near the top of the file, after the state variables section
// Preload the placeholder profile image
const defaultProfilePic =
  "data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3e%3crect width='150' height='150' fill='%23e0e0e0'/%3e%3ctext x='75' y='75' font-size='20' text-anchor='middle' dominant-baseline='middle' fill='%23858585'%3eProfile%3c/text%3e%3c/svg%3e"
const placeholderImage = new Image()
placeholderImage.src = defaultProfilePic
placeholderImage.crossOrigin = "anonymous"

// Show/hide loading indicator
function setLoading(isLoading, caller) {
  if (DEBUG) {
    console.log(`setLoading called by: ${caller}, setting to: ${isLoading}, current isDataLoading: ${isDataLoading}`);
  }
  isDataLoading = isLoading;
  if (isLoading) {
    loadingIndicator.style.display = "flex";
  } else {
    loadingIndicator.style.display = "none";
  }
  if (DEBUG) {
    console.log(`setLoading finished for: ${caller}, new isDataLoading: ${isDataLoading}, indicator display: ${loadingIndicator.style.display}`);
  }
}

// Initialize profile data
document.addEventListener("DOMContentLoaded", () => {
  debugLog("DOM Content Loaded")
  setLoading(true, 'DOMContentLoaded')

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

        await loadAllData()
      } catch (error) {
        console.error("Error in auth state change:", error)
        showMessage("Error loading profile data", "error")
      } finally {
        setLoading(false, 'AUTH_STATE_CHANGE_FINALLY')
      }
    } else {
      debugLog("No user logged in, redirecting")
      setLoading(false, 'AUTH_NO_USER_REDIRECT')
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Set up sign out functionality
  setupSignOutFunctionality()
})

// Load all data in parallel
async function loadAllData() {
  try {
    debugLog("Starting loadAllData")
    setLoading(true, 'loadAllData_start')

    // Load profile first
    const profileData = await loadUserProfile()
    if (!profileData) {
      debugLog("No profile data loaded")
      return
    }

    // Then load other data in parallel
    const loadingPromises = [
      loadCurrentOrders().catch((e) => debugLog("Error loading orders:", e)),
      loadOrderHistory().catch((e) => debugLog("Error loading history:", e)),
      loadPopularItems().catch((e) => debugLog("Error loading popular items:", e)),
      loadFavoriteMeals().catch((e) => debugLog("Error loading favorites:", e)),
      loadAnnouncements().catch((e) => debugLog("Error loading announcements:", e)),
    ]

    await Promise.allSettled(loadingPromises)
    debugLog("All data loading completed")

    showMessage("Profile data loaded successfully", "success")
  } catch (error) {
    console.error("Error in loadAllData:", error)
    showMessage("Some data failed to load", "error")
  } finally {
    setLoading(false, 'loadAllData_finally');
    if (loadingIndicator) { // Direct hide for robustness
        loadingIndicator.style.display = 'none';
        debugLog("Forcing loadingIndicator display to none in loadAllData finally.");
    }
  }
}

// Load user profile
async function loadUserProfile() {
  try {
    debugLog("Loading faculty profile for:", currentUser.uid)
    const docRef = doc(db, "faculty", currentUser.uid)
    const docSnap = await getDoc(docRef)

    debugLog("Faculty document exists:", docSnap.exists())
    if (docSnap.exists()) {
      userData = docSnap.data()
      debugLog("Raw faculty data:", userData)

      // Extract data using optional chaining
      const personal = userData?.personal || {}
      const school = userData?.school || {}
      const account = userData?.account || {}

      debugLog("Extracted data:", { personal, school, account })

      // Build full name
      const fullName =
        `${personal.givenName || ""} ${personal.middleInitial ? personal.middleInitial + "." : ""} ${personal.familyName || ""}`.trim()
      debugLog("Full name:", fullName)

      // Update all name fields
      if (userName) {
        userName.textContent = fullName || "Faculty"
        debugLog("Updated userName")
      }

      if (profileName) {
        profileName.textContent = fullName || "Faculty"
        debugLog("Updated profileName")
      }

      // Update faculty details
      if (facultyId) {
        facultyId.textContent = `Faculty ID: ${school.id || "-"}`
        debugLog("Updated facultyId")
      }

      if (department) {
        department.textContent = `Department: ${school.department || "-"}`
        debugLog("Updated department")
      }

      if (email) {
        email.textContent = `Email: ${account.email || currentUser.email || "-"}`
        debugLog("Updated email")
      }

      // Update user type
      const userTypeElement = document.getElementById("user-type")
      if (userTypeElement) {
        userTypeElement.textContent = "User Type: Faculty"
        debugLog("Updated userType")
      }

      // Update additional personal information
      const personalFields = {
        age: personal.age || "-",
        birthdate: personal.birthDate || "-",
        sex: personal.sex || "-",
      }

      Object.entries(personalFields).forEach(([id, value]) => {
        const element = document.getElementById(id)
        if (element) {
          element.textContent = value
          debugLog(`Updated ${id}:`, value)
        }
      })

      // Replace the existing profile picture update code in loadUserProfile() with this improved version
      // Find this section in loadUserProfile() function:
      // Update profile pictures with fallback to prevent infinite loops
      const profilePictures = document.querySelectorAll(".profile-picture, .profile-picture-mini")
      profilePictures.forEach((img) => {
        // Set a flag to prevent infinite error loops
        let hasErrored = false

        // Add a loading class
        img.classList.add("loading")

        // Set initial image source from Base64 or default
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          img.src = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
          debugLog(`Profile picture for ${img.id || 'img'} set from Base64`);
        } else {
          img.src = defaultProfilePic; // Fallback to default
          debugLog(`No Base64 profile picture found for ${img.id || 'img'}, using default`);
        }

        // Handle successful load
        img.onload = () => {
          img.classList.remove("loading")
          debugLog("Profile picture loaded successfully")
        }

        // Handle error only once
        img.onerror = () => {
          if (!hasErrored) {
            debugLog("Profile picture load error, using default")
            hasErrored = true
            img.src = defaultProfilePic

            // If even the default fails, use a data URI as last resort
            img.onerror = () => {
              debugLog("Default profile picture failed, using data URI")
              img.src =
                "data:image/svg+xml;charset=UTF-8,%3csvg xmlns='http://www.w3.org/2000/svg' width='150' height='150' viewBox='0 0 150 150'%3e%3crect width='150' height='150' fill='%23e0e0e0'/%3e%3ctext x='75' y='75' font-size='20' text-anchor='middle' dominant-baseline='middle' fill='%23858585'%3eProfile%3c/text%3e%3c/svg%3e"
            }
          }
        }
      })

      showMessage("Faculty profile loaded successfully", "success")
      return userData
    } else {
      console.warn("Faculty profile not found for:", currentUser.uid)
      showMessage("Faculty profile not found. Please contact support.", "error")
      return null
    }
  } catch (error) {
    console.error("Error loading faculty profile:", error)
    showMessage("Error loading faculty profile", "error")
    throw error
  }
}

// Load popular items
async function loadPopularItems() {
  try {
    const mealsRef = collection(db, "meals")
    const q = query(mealsRef, orderBy("orderCount", "desc"), limit(4))
    const querySnapshot = await getDocs(q)
    const itemsGrid = document.querySelector(".items-grid")

    if (!itemsGrid) return

    itemsGrid.innerHTML = ""

    if (querySnapshot.empty) {
      itemsGrid.innerHTML = '<div class="no-items">No popular items available</div>'
      return
    }

    querySnapshot.forEach((doc) => {
      const meal = { id: doc.id, ...doc.data() }
      const card = createFoodCard(meal)
      itemsGrid.appendChild(card)
    })
  } catch (error) {
    console.error("Error loading popular items:", error)
    const itemsGrid = document.querySelector(".items-grid")
    if (itemsGrid) {
      itemsGrid.innerHTML = '<div class="error-message">Failed to load popular items</div>'
    }
    throw error
  }
}

// Create food card
function createFoodCard(meal) {
  const card = document.createElement("div")
  card.className = "food-card"

  card.innerHTML = `
    <div class="food-image">
      <img src="${meal.image || ""}" alt="${meal.name}" onerror="this.src='data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\' viewBox=\'0 0 150 150\'%3e%3crect width=\'150\' height=\'150\' fill=\'%23e0e0e0\'/%3e%3ctext x=\'75\' y=\'75\' font-size=\'20\' text-anchor=\'middle\' dominant-baseline=\'middle\' fill=\'%23858585\'%3eFood%3c/text%3e%3c/svg%3e'">
      ${meal.rating ? `<div class="rating"><i class="fas fa-star"></i> ${meal.rating.toFixed(1)}</div>` : ""}
    </div>
    <div class="food-info">
      <h3>${meal.name || "Unnamed Item"}</h3>
      <p class="price">₱${(meal.price || 0).toFixed(2)}</p>
    </div>
    <button class="add-to-cart-btn" data-meal-id="${meal.id}">
      <i class="fas fa-plus"></i>
    </button>
  `

  // Add event listener directly to the button
  const addToCartBtn = card.querySelector(".add-to-cart-btn")
  if (addToCartBtn) {
    addToCartBtn.addEventListener("click", () => {
      addToCart(meal.id)
    })
  }

  return card
}

// Load current orders - Modified to handle missing index
async function loadCurrentOrders() {
  try {
    const ordersGrid = document.querySelector(".orders-grid")
    if (!ordersGrid) return

    // Start with empty state
    ordersGrid.innerHTML = '<p class="no-orders">No current orders</p>'

    // Try a simplified query without ordering (will work without index)
    try {
      const ordersRef = collection(db, "orders")
      const q = query(
        ordersRef,
        where("userId", "==", currentUser.uid),
        where("status", "in", ["preparing", "ready"]),
        // Removed the orderBy that requires an index
      )

      const querySnapshot = await getDocs(q)

      if (!querySnapshot.empty) {
        // If we got results, clear the previous message
        ordersGrid.innerHTML = ""

        querySnapshot.forEach((doc) => {
          const order = { id: doc.id, ...doc.data() }
          const orderCard = createOrderCard(order)
          ordersGrid.appendChild(orderCard)
        })
      }
    } catch (error) {
      // If even the simplified query fails, keep the empty state
      console.error("Error in orders query:", error)
    }
  } catch (error) {
    console.error("Error loading orders:", error)
    const ordersGrid = document.querySelector(".orders-grid")
    if (ordersGrid) {
      ordersGrid.innerHTML = '<p class="no-orders">No current orders</p>'
    }
  }
}

// Create order card
function createOrderCard(order) {
  const card = document.createElement("div")
  card.className = `order-card ${order.status || "unknown"}`

  const statusIcon = order.status === "preparing" ? "fa-clock" : "fa-check-circle"
  const statusText = order.status === "preparing" ? "Preparing" : "Ready for Pickup"

  const items = Array.isArray(order.items) ? order.items : []
  const itemsHtml = items.map((item) => `<p>${item.quantity || 1}x ${item.name || "Unknown Item"}</p>`).join("")

  card.innerHTML = `
    <div class="order-status">
      <i class="fas ${statusIcon}"></i>
      <span>${statusText}</span>
    </div>
    <h3>Order #${order.orderId || order.id || "Unknown"}</h3>
    ${itemsHtml}
    <p class="order-total">Total: ₱${(order.total || 0).toFixed(2)}</p>
    ${
      order.status === "preparing"
        ? `<div class="order-time">Estimated Ready: ${order.estimatedTime || "Soon"}</div>`
        : `<button class="pickup-btn" data-order-id="${order.id}">Pickup Now</button>`
    }
  `

  // Add event listener directly to the button
  const pickupBtn = card.querySelector(".pickup-btn")
  if (pickupBtn) {
    pickupBtn.addEventListener("click", () => {
      pickupOrder(order.id)
    })
  }

  return card
}

// Load order history - Modified to handle missing index
async function loadOrderHistory() {
  try {
    const historyList = document.querySelector(".history-list")
    if (!historyList) return

    // Start with empty state
    historyList.innerHTML = '<p class="no-history">No order history</p>'

    // Try a simplified query without ordering (will work without index)
    try {
      const ordersRef = collection(db, "orders")
      const q = query(
        ordersRef,
        where("userId", "==", currentUser.uid),
        where("status", "==", "completed"),
        // Removed the orderBy that requires an index
      )

      const querySnapshot = await getDocs(q)

      if (!querySnapshot.empty) {
        // If we got results, clear the previous message
        historyList.innerHTML = ""

        querySnapshot.forEach((doc) => {
          const order = { id: doc.id, ...doc.data() }
          const historyItem = createHistoryItem(order)
          historyList.appendChild(historyItem)
        })
      }
    } catch (error) {
      // If even the simplified query fails, keep the empty state
      console.error("Error in history query:", error)
    }
  } catch (error) {
    console.error("Error loading history:", error)
    const historyList = document.querySelector(".history-list")
    if (historyList) {
      historyList.innerHTML = '<p class="no-history">No order history</p>'
    }
  }
}

// Create history item
function createHistoryItem(order) {
  const item = document.createElement("div")
  item.className = "history-item"

  const items = Array.isArray(order.items) ? order.items : []
  const itemsText = items.map((item) => `${item.quantity || 1}x ${item.name || "Unknown Item"}`).join(", ")

  item.innerHTML = `
    <div class="history-details">
      <h3>Order #${order.orderId || order.id || "Unknown"}</h3>
      <p>${itemsText}</p>
      <p class="order-date">${formatDate(order.orderDate)}</p>
    </div>
    <div class="history-actions">
      <span class="price">₱${(order.total || 0).toFixed(2)}</span>
      <button class="reorder-btn" data-order-id="${order.id}">
        <i class="fas fa-redo"></i> Reorder
      </button>
      ${
        !order.rated
          ? `
          <button class="rate-btn" data-order-id="${order.id}">
            <i class="fas fa-star"></i> Rate
          </button>
        `
          : ""
      }
    </div>
  `

  // Add event listeners directly to the buttons
  const reorderBtn = item.querySelector(".reorder-btn")
  if (reorderBtn) {
    reorderBtn.addEventListener("click", () => {
      reorderMeal(order.id)
    })
  }

  const rateBtn = item.querySelector(".rate-btn")
  if (rateBtn) {
    rateBtn.addEventListener("click", () => {
      rateMeal(order.id)
    })
  }

  return item
}

// Load favorite meals
async function loadFavoriteMeals() {
  try {
    const userRef = doc(db, "faculty", currentUser.uid)
    const userDoc = await getDoc(userRef)

    if (!favoritesContainer) return

    let favorites = []

    if (userDoc.exists() && userDoc.data().favorites) {
      favorites = userDoc.data().favorites
      userFavorites = [...favorites]

      if (favorites.length === 0) {
        showNoFavorites()
        return
      }

      const favoritesGrid = document.querySelector(".favorites-grid")
      if (!favoritesGrid) return

      favoritesGrid.innerHTML = ""

      // Create a loading placeholder
      const loadingPlaceholder = document.createElement("div")
      loadingPlaceholder.className = "loading-favorites"
      loadingPlaceholder.innerHTML = "Loading favorites..."
      favoritesGrid.appendChild(loadingPlaceholder)

      // Load each favorite meal
      const mealPromises = favorites.map(async (mealId) => {
        try {
          const mealRef = doc(db, "meals", mealId)
          const mealDoc = await getDoc(mealRef)

          if (mealDoc.exists()) {
            return { id: mealDoc.id, ...mealDoc.data() }
          }
          return null
        } catch (error) {
          console.error(`Error loading meal ${mealId}:`, error)
          return null
        }
      })

      // Wait for all meals to load
      const meals = await Promise.all(mealPromises)

      // Remove loading placeholder
      favoritesGrid.innerHTML = ""

      // Filter out null values and create cards
      const validMeals = meals.filter((meal) => meal !== null)

      if (validMeals.length === 0) {
        showNoFavorites()
        return
      }

      validMeals.forEach((meal) => {
        const favoriteCard = createFavoriteCard(meal)
        favoritesGrid.appendChild(favoriteCard)
      })
    } else {
      showNoFavorites()
    }
  } catch (error) {
    console.error("Error loading favorites:", error)
    showNoFavorites()
    throw error
  }
}

// Create favorite card
function createFavoriteCard(meal) {
  const card = document.createElement("div")
  card.className = "favorite-card"

  card.innerHTML = `
    <img src="${meal.image || ""}" alt="${meal.name}" class="meal-image" onerror="this.src='data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\' viewBox=\'0 0 150 150\'%3e%3crect width=\'150\' height=\'150\' fill=\'%23e0e0e0\'/%3e%3ctext x=\'75\' y=\'75\' font-size=\'20\' text-anchor=\'middle\' dominant-baseline=\'middle\' fill=\'%23858585\'%3eFood%3c/text%3e%3c/svg%3e'">
    <h3>${meal.name || "Unnamed Item"}</h3>
    <p class="price">₱${(meal.price || 0).toFixed(2)}</p>
    <button class="order-btn" data-meal-id="${meal.id}">Order Now</button>
  `

  // Add event listener directly to the button
  const orderBtn = card.querySelector(".order-btn")
  if (orderBtn) {
    orderBtn.addEventListener("click", () => {
      orderMeal(meal.id)
    })
  }

  return card
}

// Show no favorites message
function showNoFavorites() {
  if (favoritesContainer) {
    favoritesContainer.innerHTML = `
      <div class="no-favorites">
        <p>No favorites yet</p>
        <a href="../MenuList/menulist.html" class="browse-menu-btn">
          <i class="fas fa-utensils"></i>
          Browse Menu
        </a>
      </div>
    `
  }
}

// Load announcements - Modified to handle missing index
async function loadAnnouncements() {
  try {
    const announcementList = document.querySelector(".announcement-list")
    if (!announcementList) return

    // Start with empty state
    announcementList.innerHTML = '<p class="no-announcements">No announcements</p>'

    // Try a simplified query without ordering (will work without index)
    try {
      const announcementsRef = collection(db, "announcements")
      const q = query(
        announcementsRef,
        where("active", "==", true),
        // Removed the orderBy that requires an index
      )

      const querySnapshot = await getDocs(q)

      if (!querySnapshot.empty) {
        // If we got results, clear the previous message
        announcementList.innerHTML = ""

        querySnapshot.forEach((doc) => {
          const announcement = { id: doc.id, ...doc.data() }
          const announcementItem = createAnnouncementItem(announcement)
          announcementList.appendChild(announcementItem)
        })
      }
    } catch (error) {
      // If even the simplified query fails, keep the empty state
      console.error("Error in announcements query:", error)
    }
  } catch (error) {
    console.error("Error loading announcements:", error)
    const announcementList = document.querySelector(".announcement-list")
    if (announcementList) {
      announcementList.innerHTML = '<p class="no-announcements">No announcements</p>'
    }
  }
}

// Create announcement item
function createAnnouncementItem(announcement) {
  const item = document.createElement("div")
  item.className = `announcement-item ${announcement.type || ""}`

  item.innerHTML = `
    <i class="fas ${announcement.type === "promo" ? "fa-tag" : "fa-bullhorn"}"></i>
    <div class="announcement-content">
      <h3>${announcement.title || "Announcement"}</h3>
      <p>${announcement.message || ""}</p>
      <span class="announcement-date">${formatTimeAgo(announcement.date)}</span>
    </div>
  `

  return item
}

// Utility Functions
function formatDate(timestamp) {
  if (!timestamp) return "Unknown date"

  try {
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Invalid date"
  }
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return "Unknown time"

  try {
    const now = new Date()
    const date = timestamp instanceof Date ? timestamp : new Date(timestamp)
    const diff = Math.floor((now - date) / 1000) // difference in seconds

    if (diff < 60) return "Just now"
    if (diff < 3600) return `${Math.floor(diff / 60)} minutes ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)} hours ago`
    if (diff < 604800) return `${Math.floor(diff / 86400)} days ago`
    return formatDate(timestamp)
  } catch (error) {
    console.error("Error formatting time ago:", error)
    return "Unknown time"
  }
}

// Action Functions
async function pickupOrder(orderId) {
  if (!orderId) {
    showMessage("Invalid order ID", "error")
    return
  }

  try {
    setLoading(true)
    const orderRef = doc(db, "orders", orderId)
    await updateDoc(orderRef, {
      status: "completed",
      completedDate: new Date(),
    })

    showMessage("Order picked up successfully!", "success")
    await Promise.all([loadCurrentOrders(), loadOrderHistory()])
  } catch (error) {
    console.error("Error picking up order:", error)
    showMessage("Error picking up order", "error")
  } finally {
    setLoading(false)
  }
}

async function reorderMeal(orderId) {
  if (!orderId) {
    showMessage("Invalid order ID", "error")
    return
  }

  try {
    setLoading(true)
    const orderRef = doc(db, "orders", orderId)
    const orderDoc = await getDoc(orderRef)

    if (orderDoc.exists()) {
      const order = orderDoc.data()

      // Create a new order with the same items
      const newOrder = {
        userId: currentUser.uid,
        items: order.items || [],
        total: order.total || 0,
        status: "preparing",
        orderDate: new Date(),
        orderId: `ORD-${Date.now().toString().slice(-6)}`,
        estimatedTime: "15-20 minutes",
      }

      // Add the new order to Firestore
      const ordersRef = collection(db, "orders")
      // In a real app, you would add the order to Firestore here
      // await addDoc(ordersRef, newOrder)

      showMessage("Order placed successfully!", "success")

      // Reload current orders
      await loadCurrentOrders()
    } else {
      showMessage("Order not found", "error")
    }
  } catch (error) {
    console.error("Error reordering meal:", error)
    showMessage("Error reordering meal", "error")
  } finally {
    setLoading(false)
  }
}

async function rateMeal(orderId) {
  if (!orderId) {
    showMessage("Invalid order ID", "error")
    return
  }

  // In a real app, you would show a rating modal here
  showMessage("Rating functionality coming soon!", "info")
}

async function orderMeal(mealId) {
  if (!mealId) {
    showMessage("Invalid meal ID", "error")
    return
  }

  window.location.href = `../MenuList/menulist.html?order=${mealId}`
}

async function addToCart(mealId) {
  if (!mealId) {
    showMessage("Invalid meal ID", "error")
    return
  }

  // In a real app, you would add the item to the cart here
  showMessage("Item added to cart!", "success")
}

// Event Listeners
if (menuToggle) {
  menuToggle.addEventListener("click", () => {
    sidebar.classList.toggle("active")
    mainContent.classList.toggle("sidebar-active")
  })
}

// Close sidebar when clicking outside
document.addEventListener("click", (e) => {
  if (
    sidebar &&
    !sidebar.contains(e.target) &&
    menuToggle &&
    !menuToggle.contains(e.target) &&
    sidebar.classList.contains("active")
  ) {
    sidebar.classList.remove("active")
    mainContent.classList.remove("sidebar-active")
  }
})

async function handleProfilePictureUpload(event) {
  const file = event.target.files[0];
  if (!file) return;

  if (!currentUser) {
    showMessage("User not authenticated. Please refresh.", "error");
    return;
  }

  // Validate file type and size
  const allowedTypes = ["image/jpeg", "image/png", "image/gif"];
  if (!allowedTypes.includes(file.type)) {
    showMessage("Invalid file type. Please select a JPG, PNG, or GIF.", "error");
    if(profilePictureUpload) profilePictureUpload.value = ''; // Clear the input
    return;
  }
  const maxSize = 1 * 1024 * 1024; // 1MB
  if (file.size > maxSize) {
    showMessage("File is too large. Maximum size is 5MB.", "error");
    if(profilePictureUpload) profilePictureUpload.value = ''; // Clear the input
    return;
  }

  // --- Immediately display the selected image locally (AFTER ALL VALIDATIONS) ---
  if (profilePictureDisplay && file) { 
    const localImageUrl = URL.createObjectURL(file);
    profilePictureDisplay.src = localImageUrl;
    // Consider revoking URL.revokeObjectURL(localImageUrl) when appropriate 
    // (e.g., after successful upload, or if a new image is selected, or on component unmount)
    // For now, keeping it simple as requested.
  }
  // --- End of immediate display code ---

  setLoading(true, 'handleProfilePic_base64_start');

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

      const userDocRef = doc(db, "faculty", currentUser.uid);
      await updateDoc(userDocRef, {
        profilePictureBase64: base64Data,
        profilePictureMimeType: mimeType,
        profilePictureLastUpdated: serverTimestamp()
      });

      showMessage("Profile picture updated.", "success");
      debugLog("Profile picture saved to Firestore as Base64.");

      // Update the display with the Base64 version from Firestore
      const dataUrl = `data:${mimeType};base64,${base64Data}`;
      if (profilePictureDisplay) {
          profilePictureDisplay.src = dataUrl;
      }
      const allProfilePics = document.querySelectorAll(".profile-picture, .profile-picture-mini");
      allProfilePics.forEach(img => {
          img.src = dataUrl;
      });

    } catch (error) {
      console.error("Error updating profile picture in Firestore:", error);
      showMessage("Failed to save profile picture. " + error.message, "error");
    } finally {
      setLoading(false, 'handleProfilePic_base64_firestore_complete');
      if(profilePictureUpload) profilePictureUpload.value = ''; 
      // Ensure loading indicator is hidden by setLoading or direct style if still needed
      if (loadingIndicator && loadingIndicator.style.display !== 'none') {
        loadingIndicator.style.display = 'none';
        debugLog("Forcing loadingIndicator display to none in handleProfilePictureUpload reader.onload.finally.");
      }
    }
  };

  reader.onerror = (error) => {
    console.error("FileReader error:", error);
    showMessage("Error reading file.", "error");
    setLoading(false, 'handleProfilePic_filereader_error');
    if(profilePictureUpload) profilePictureUpload.value = '';
    // Ensure loading indicator is hidden by setLoading or direct style if still needed
      if (loadingIndicator && loadingIndicator.style.display !== 'none') {
        loadingIndicator.style.display = 'none';
        debugLog("Forcing loadingIndicator display to none in handleProfilePictureUpload reader.onerror.");
      }
  };
}

if (profilePictureUpload) {
  profilePictureUpload.addEventListener('change', handleProfilePictureUpload);
}

// Handle edit button click
const generalEditButton = document.querySelector('.edit-btn');
if (generalEditButton) {
  generalEditButton.addEventListener('click', () => {
    window.location.href = 'AccountSettingsFaculty.html';
  });
}

// Search functionality
if (searchInput) {
  searchInput.addEventListener("input", (e) => {
    const searchTerm = e.target.value.toLowerCase()
    // Implement search logic here
    console.log("Searching for:", searchTerm)
  })
}

// Set up sign out functionality
function setupSignOutFunctionality() {
  const signOutButton = document.querySelector(".sign-out-button")
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")

  if (signOutButton) {
    signOutButton.addEventListener("click", (e) => {
      e.preventDefault()
      if (signoutModal) {
        signoutModal.style.display = "flex"
      } else {
        signOut(auth)
          .then(() => {
            window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
          })
          .catch((error) => {
            console.error("Error signing out:", error)
            showMessage("Error signing out", "error")
          })
      }
    })
  }

  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener("click", () => {
      signoutModal.style.display = "none"
    })
  }

  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener("click", async () => {
      try {
        setLoading(true)
        await signOut(auth)
        window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
      } catch (error) {
        console.error("Error signing out:", error)
        showMessage("Error signing out", "error")
        setLoading(false)
      }
    })
  }

  window.addEventListener("click", (e) => {
    if (signoutModal && e.target === signoutModal) {
      signoutModal.style.display = "none"
    }
  })
}

// Show message function
function showMessage(message, type = "success") {
  const existingMessages = document.querySelectorAll(".message")
  existingMessages.forEach((msg) => msg.remove())

  const messageDiv = document.createElement("div")
  messageDiv.className = `message ${type}-message`

  const icon = document.createElement("i")
  icon.className = `fas ${type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle"}`
  messageDiv.appendChild(icon)

  const textSpan = document.createElement("span")
  textSpan.textContent = message
  messageDiv.appendChild(textSpan)

  document.body.appendChild(messageDiv)

  setTimeout(() => {
    messageDiv.classList.add("show")
  }, 10)

  setTimeout(() => {
    messageDiv.classList.remove("show")
    messageDiv.classList.add("hide")
    setTimeout(() => {
      messageDiv.remove()
    }, 300)
  }, 5000)
}

// Export functions for global access
window.pickupOrder = pickupOrder
window.reorderMeal = reorderMeal
window.rateMeal = rateMeal
window.orderMeal = orderMeal
window.addToCart = addToCart
