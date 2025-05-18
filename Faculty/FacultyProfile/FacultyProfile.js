import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import {
  getStorage,
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
} from "https://www.gstatic.com/firebasejs/9.22.1/firebase-storage.js"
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
  setDoc,
} from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"
import { firebaseConfig } from "../firebaseConfig.js"

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)
const storage = getStorage(app)

// DOM Elements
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

// Show/hide loading indicator
function setLoading(isLoading) {
  isDataLoading = isLoading
  const profileSection = document.querySelector(".profile-section")
  
  if (profileSection) {
    if (isLoading) {
      profileSection.classList.add("loading")
    } else {
      profileSection.classList.remove("loading")
    }
  }
  
  if (isLoading) {
    loadingIndicator.style.display = "flex"
  } else {
    loadingIndicator.style.display = "none"
  }
}

// Initialize profile data
document.addEventListener("DOMContentLoaded", () => {
  setLoading(true)

  // Add loading indicator styles
  const style = document.createElement("style")
  style.textContent = `
    .loading {
      opacity: 0.7;
      pointer-events: none;
    }
    
    .profile-section {
      transition: opacity 0.3s ease;
    }
    
    .loading-indicator {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      background-color: rgba(255, 255, 255, 0.8);
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      z-index: 9999;
    }
    
    .spinner {
      width: 50px;
      height: 50px;
      border: 5px solid #f3f3f3;
      border-top: 5px solid #376c03;
      border-radius: 50%;
      animation: spin 1s linear infinite;
      margin-bottom: 20px;
    }
    
    @keyframes spin {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }
  `
  document.head.appendChild(style)

  // Check authentication status
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      currentUser = user
      try {
        await loadAllData()
      } catch (error) {
        console.error("Error loading data:", error)
        showMessage("Error loading profile data. Please try again later.", "error")
      } finally {
        setLoading(false)
      }
    } else {
      setLoading(false)
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Set up sign out functionality
  setupSignOutFunctionality()
})

// Load all data in parallel
async function loadAllData() {
  try {
    setLoading(true)
    showMessage("Loading profile data...", "info")

    // Clear loading placeholders
    const loadingElements = {
      'profile-name': "Loading...",
      'user-name': "Loading...",
      'faculty-id': "Faculty ID: -",
      'department': "Department: -",
      'email': "Email: -",
      'user-type': "User Type: Faculty"
    }

    // Set loading state for all elements
    Object.entries(loadingElements).forEach(([id, value]) => {
      const element = document.getElementById(id)
      if (element) {
        element.textContent = value
      }
    })

    // First load user profile
    await loadUserProfile()

    // Then load other data in parallel
    await Promise.all([
      loadCurrentOrders(),
      loadOrderHistory(),
      loadPopularItems(),
      loadFavoriteMeals(),
      loadAnnouncements(),
    ])

    showMessage("Profile data loaded successfully", "success")
  } catch (error) {
    console.error("Error loading all data:", error)
    showMessage("Error loading profile data. Please try again.", "error")
    throw error
  } finally {
    setLoading(false)
  }
}

// Load user profile
async function loadUserProfile() {
  try {
    const docRef = doc(db, "faculty", currentUser.uid)
    const docSnap = await getDoc(docRef)

    if (docSnap.exists()) {
      userData = docSnap.data()

      // Update profile information with proper error handling
      const displayName = `${userData.personal?.firstName || ""} ${userData.personal?.lastName || ""}`.trim()
      
      // Update all profile elements
      const profileElements = {
        'profile-name': displayName || "Faculty",
        'user-name': displayName || "Faculty",
        'faculty-id': `Faculty ID: ${userData.facultyId || "-"}`,
        'department': `Department: ${userData.department || "-"}`,
        'email': `Email: ${userData.email || currentUser.email || "-"}`,
        'user-type': `User Type: ${userData.role || "Faculty"}`
      }

      // Update each element if it exists
      Object.entries(profileElements).forEach(([id, value]) => {
        const element = document.getElementById(id)
        if (element) {
          element.textContent = value
        }
      })

      // Update profile pictures
      const defaultProfilePic = "../../assets/images/default-profile.png"
      document.querySelectorAll(".profile-picture, .profile-picture-mini").forEach((img) => {
        img.src = userData.profilePicture || defaultProfilePic
        img.onerror = () => {
          img.src = defaultProfilePic
        }
      })

      showMessage("Profile loaded successfully", "success")
      return userData
    } else {
      console.warn("No faculty document found for user:", currentUser.uid)
      showMessage("Creating new profile...", "info")

      // Create a basic profile if none exists
      const basicProfile = {
        personal: {
          firstName: currentUser.displayName ? currentUser.displayName.split(" ")[0] : "",
          lastName: currentUser.displayName ? currentUser.displayName.split(" ").slice(1).join(" ") : "",
        },
        email: currentUser.email,
        role: "Faculty",
        facultyId: "TBD",
        department: "Unassigned",
        createdAt: new Date(),
        updatedAt: new Date()
      }

      try {
        // Create new faculty document
        await setDoc(doc(db, "faculty", currentUser.uid), basicProfile)
        
        // Update UI with basic info
        const profileElements = {
          'profile-name': currentUser.displayName || "Faculty",
          'user-name': currentUser.displayName || "Faculty",
          'faculty-id': "Faculty ID: TBD",
          'department': "Department: Unassigned",
          'email': `Email: ${currentUser.email || "-"}`,
          'user-type': "User Type: Faculty"
        }

        Object.entries(profileElements).forEach(([id, value]) => {
          const element = document.getElementById(id)
          if (element) {
            element.textContent = value
          }
        })

        showMessage("New profile created successfully", "success")
        return basicProfile
      } catch (error) {
        console.error("Error creating new profile:", error)
        showMessage("Error creating new profile", "error")
        throw error
      }
    }
  } catch (error) {
    console.error("Error loading profile:", error)
    showMessage("Error loading profile data", "error")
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
      <img src="${meal.image || ""}" alt="${meal.name}" onerror="this.src='https://via.placeholder.com/150?text=Food'">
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

// Load current orders
async function loadCurrentOrders() {
  try {
    const ordersRef = collection(db, "orders")
    const q = query(
      ordersRef,
      where("userId", "==", currentUser.uid),
      where("status", "in", ["preparing", "ready"]),
      orderBy("orderDate", "desc"),
    )

    const querySnapshot = await getDocs(q)
    const ordersGrid = document.querySelector(".orders-grid")

    if (!ordersGrid) return

    ordersGrid.innerHTML = ""

    if (querySnapshot.empty) {
      ordersGrid.innerHTML = '<p class="no-orders">No current orders</p>'
      return
    }

    querySnapshot.forEach((doc) => {
      const order = { id: doc.id, ...doc.data() }
      const orderCard = createOrderCard(order)
      ordersGrid.appendChild(orderCard)
    })
  } catch (error) {
    console.error("Error loading orders:", error)
    const ordersGrid = document.querySelector(".orders-grid")
    if (ordersGrid) {
      ordersGrid.innerHTML = '<div class="error-message">Failed to load current orders</div>'
    }
    throw error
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

// Load order history
async function loadOrderHistory() {
  try {
    const ordersRef = collection(db, "orders")
    const q = query(
      ordersRef,
      where("userId", "==", currentUser.uid),
      where("status", "==", "completed"),
      orderBy("orderDate", "desc"),
      limit(5),
    )

    const querySnapshot = await getDocs(q)
    const historyList = document.querySelector(".history-list")

    if (!historyList) return

    historyList.innerHTML = ""

    if (querySnapshot.empty) {
      historyList.innerHTML = '<p class="no-history">No order history</p>'
      return
    }

    querySnapshot.forEach((doc) => {
      const order = { id: doc.id, ...doc.data() }
      const historyItem = createHistoryItem(order)
      historyList.appendChild(historyItem)
    })
  } catch (error) {
    console.error("Error loading history:", error)
    const historyList = document.querySelector(".history-list")
    if (historyList) {
      historyList.innerHTML = '<div class="error-message">Failed to load order history</div>'
    }
    throw error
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
    <img src="${meal.image || ""}" alt="${meal.name}" class="meal-image" onerror="this.src='https://via.placeholder.com/150?text=Food'">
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

// Load announcements
async function loadAnnouncements() {
  try {
    const announcementsRef = collection(db, "announcements")
    const q = query(announcementsRef, where("active", "==", true), orderBy("date", "desc"), limit(5))

    const querySnapshot = await getDocs(q)
    const announcementList = document.querySelector(".announcement-list")

    if (!announcementList) return

    announcementList.innerHTML = ""

    if (querySnapshot.empty) {
      announcementList.innerHTML = '<p class="no-announcements">No announcements</p>'
      return
    }

    querySnapshot.forEach((doc) => {
      const announcement = { id: doc.id, ...doc.data() }
      const announcementItem = createAnnouncementItem(announcement)
      announcementList.appendChild(announcementItem)
    })
  } catch (error) {
    console.error("Error loading announcements:", error)
    const announcementList = document.querySelector(".announcement-list")
    if (announcementList) {
      announcementList.innerHTML = '<div class="error-message">Failed to load announcements</div>'
    }
    throw error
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

// Handle profile picture upload
const editIcon = document.querySelector(".edit-icon")
if (editIcon) {
  editIcon.addEventListener("click", (e) => {
    e.preventDefault()
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"
    input.onchange = async (e) => {
      const file = e.target.files[0]
      if (file) {
        try {
          setLoading(true)
          const imageRef = storageRef(storage, `profile-pictures/${currentUser.uid}`)
          await uploadBytes(imageRef, file)
          const downloadURL = await getDownloadURL(imageRef)

          // Update profile picture in Firestore
          const userRef = doc(db, "faculty", currentUser.uid)
          await updateDoc(userRef, {
            profilePicture: downloadURL,
          })

          // Update all profile pictures
          document.querySelectorAll(".profile-picture, .profile-picture-mini").forEach((img) => {
            img.src = downloadURL
          })

          showMessage("Profile picture updated successfully!", "success")
        } catch (error) {
          console.error("Error uploading profile picture:", error)
          showMessage("Error uploading profile picture", "error")
        } finally {
          setLoading(false)
        }
      }
    }
    input.click()
  })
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
        // If modal doesn't exist, just sign out directly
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

  // Close modal when clicking outside
  window.addEventListener("click", (e) => {
    if (signoutModal && e.target === signoutModal) {
      signoutModal.style.display = "none"
    }
  })
}

// Show message function
function showMessage(message, type = "success") {
  // Remove any existing messages
  const existingMessages = document.querySelectorAll(".message")
  existingMessages.forEach((msg) => msg.remove())

  const messageDiv = document.createElement("div")
  messageDiv.className = `message ${type}-message`

  // Add icon based on message type
  const icon = document.createElement("i")
  icon.className = `fas ${type === "success" ? "fa-check-circle" : type === "error" ? "fa-exclamation-circle" : "fa-info-circle"}`
  messageDiv.appendChild(icon)

  const textSpan = document.createElement("span")
  textSpan.textContent = message
  messageDiv.appendChild(textSpan)

  document.body.appendChild(messageDiv)

  // Add animation class
  setTimeout(() => {
    messageDiv.classList.add("show")
  }, 10)

  // Remove after delay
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
