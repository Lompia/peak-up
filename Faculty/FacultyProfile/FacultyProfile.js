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
  serverTimestamp,
  onSnapshot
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

// Initialize profile data
document.addEventListener("DOMContentLoaded", async () => {
  try {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        currentUser = user; // Set the currentUser variable
        await loadUserProfile(user)
        await loadFacultyCurrentOrders(user.uid)
        // await loadCurrentOrders(user)
        // await loadRecentOrders(user)
        // await loadFavorites(user)
        // initializeUIInteractions()
      } else {
        currentUser = null; // Clear currentUser when signed out
        showMessage("You are not signed in. Please log in.", "error")
      }
    })
  } catch (error) {
    console.error("Error initializing profile page:", error)
  }
})

// Load user profile
async function loadUserProfile(user) {
  try {
    debugLog("Loading faculty profile for:", user.uid)
    const docRef = doc(db, "faculty", user.uid)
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
        email.textContent = `Email: ${account.email || user.email || "-"}`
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
      setLoading(false, 'profile loaded')
      return userData
    } else {
      console.warn("Faculty profile not found for:", user.uid)
      showMessage("Faculty profile not found. Please contact support.", "error")
      setLoading(false, 'profile not found')
      return null
    }
  } catch (error) {
    console.error("Error loading faculty profile:", error)
    showMessage("Error loading faculty profile", "error")
    setLoading(false, 'profile error')
    throw error
  }
}

// Helper to get the best date from order data
function getOrderDate(orderData) {
  if (orderData.orderDate && typeof orderData.orderDate.toDate === 'function') {
    return orderData.orderDate.toDate();
  } else if (orderData.timestamp && typeof orderData.timestamp.toDate === 'function') {
    return orderData.timestamp.toDate();
  } else if (orderData.date && typeof orderData.date.toDate === 'function') {
    return orderData.date.toDate();
  } else if (orderData.createdAt && typeof orderData.createdAt.toDate === 'function') {
    return orderData.createdAt.toDate();
  } else if (orderData.orderDate) {
    return new Date(orderData.orderDate);
  } else if (orderData.timestamp) {
    return new Date(orderData.timestamp);
  } else if (orderData.date) {
    return new Date(orderData.date);
  } else if (orderData.createdAt) {
    return new Date(orderData.createdAt);
  }
  return new Date();
}

// Function to generate receipt for a completed order
function generateReceipt(order) {
    const receiptData = {
        orderId: order.id,
        date: order.date,
        customerName: order.customerName,
        facultyId: order.facultyId,
        customerEmail: order.email,
        items: order.items,
        total: order.total
    };

    // Encode the receipt data and create URL
    const encodedData = encodeURIComponent(JSON.stringify(receiptData));
    const receiptUrl = `receipt-template.html?data=${encodedData}`;
    
    // Open receipt in new window
    window.open(receiptUrl, '_blank');
}

// Create order card with proper error handling and display
function createOrderCard(orderData) {
    console.log('Creating order card with data:', orderData);
    
    // Handle case where order is wrapped in a data property
    const order = orderData.data || orderData;
    const orderId = order.id || orderData.id || 'N/A';
    
    const card = document.createElement('div');
    const status = (order.status || 'pending').toLowerCase().trim();
    card.className = `order-card ${status.toLowerCase().replace(/\s+/g, '-')}`;
    
    // Handle different status formats
    let statusText = 'Pending';
    let statusIcon = 'clock';
    
    if (status.includes('ready') || status.includes('to-pick-up') || status.includes('to pick up')) {
        statusIcon = 'check-circle';
        statusText = 'Ready for Pickup';
    } else if (status.includes('prepar')) {
        statusIcon = 'utensils';
        statusText = 'Preparing';
    } else if (status.includes('complete')) {
        statusIcon = 'check-circle';
        statusText = 'Completed';
    } else if (status.includes('cancel')) {
        statusIcon = 'times-circle';
        statusText = 'Cancelled';
    } else if (status === 'pending') {
        statusText = 'Pending';
    }
    
    // Format order items
    let itemsText = 'No items';
    if ((order.items && order.items.length > 0) || (order.itemDetails && order.itemDetails.length > 0)) {
        const items = order.items || order.itemDetails || [];
        itemsText = items.map(item => {
            const name = item.name || item.itemName || 'Unknown Item';
            const quantity = item.quantity || 1;
            return `${quantity}x ${name}`;
        }).join(', ');
    }
    
    // Format date
    let dateText = 'Date not available';
    try {
        const dateValue = order.date || order.orderDate || order.timestamp || order.createdAt;
        if (dateValue) {
            let dateObj;
            // Handle Firestore timestamp
            if (dateValue.seconds) {
                dateObj = new Date(dateValue.seconds * 1000);
            } else if (dateValue.toDate) {
                dateObj = dateValue.toDate();
            } else {
                dateObj = new Date(dateValue);
            }
            
            // Format as 'Month DD, YYYY'
            const options = { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric'
            };
            dateText = `Ordered on: ${dateObj.toLocaleDateString('en-US', options)}`;
        }
    } catch (e) {
        console.error('Error formatting date:', e);
    }
    
    // Format total
    let totalText = 'Total not available';
    if (typeof order.total === 'number') {
        totalText = `Total: ₱${order.total.toFixed(2)}`;
    } else if (order.totalAmount) {
        totalText = `Total: ₱${parseFloat(order.totalAmount).toFixed(2)}`;
    } else if (order.totalPrice) {
        totalText = `Total: ₱${parseFloat(order.totalPrice).toFixed(2)}`;
    }
    
    // Get order number (prefer orderNumber field, fallback to ID)
    const orderNumber = order.orderNumber || order.orderId || orderId.substring(0, 8);
    
        // Determine status class for the badge
    let statusClass = 'order-status-pending';
    if (status.includes('ready') || status.includes('to-pick-up') || status.includes('to pick up')) {
        statusClass = 'order-status-to-pick-up';
    } else if (status.includes('prepar')) {
        statusClass = 'order-status-preparing';
    } else if (status.includes('complete')) {
        statusClass = 'order-status-ready';
    }
    
    // Create card HTML with status badge at the top
    const cardHTML = `
        <div class="order-card-header">
            <div class="order-status-badge ${statusClass}">
                <i class="fas fa-${statusIcon}"></i>
                <span>${statusText}</span>
            </div>
        </div>
        <div class="order-content">
            <h3>Order #${orderNumber}</h3>
            <p class="order-items">Items: ${itemsText}</p>
            <p class="order-date">${dateText}</p>
            <p class="order-total">${totalText}</p>
            <div class="order-actions">
                <a href="../FacultyOrder/FacultyOrder.html?orderId=${orderId}" class="view-details-btn">View Details</a>
            </div>
        </div>
    `;
    
    card.innerHTML = cardHTML;
    
    return card;
}

// Main function to load faculty's current orders
async function loadFacultyCurrentOrders(userId) {
  console.log("Loading orders for user:", userId);
  const currentOrdersContainer = document.querySelector(".faculty-current-orders-section .list-content-placeholder");
  if (!currentOrdersContainer) {
    console.error("Current orders container not found");
    return;
  }

  // Show loading state
  const loadingSpinner = currentOrdersContainer.querySelector('.loading-spinner');
  if (loadingSpinner) loadingSpinner.style.display = 'flex';
  
  let allOrders = [];
  const validStatuses = ["to-pick-up", "ready", "pending", "preparing"];
  
  try {
    // Query for current user's orders with multiple possible user ID fields
    const queryAttempts = [
      // Primary query: Check multiple user ID fields in a single query
      query(
        collection(db, "orders"),
        where("status", "in", validStatuses),
        where("userType", "==", "faculty"),
        orderBy("orderDate", "desc")
      )
    ];
    
    // Try each query until we find orders
    for (const orderQuery of queryAttempts) {
      try {
        const snapshot = await getDocs(orderQuery);
        console.log(`Query attempt returned ${snapshot.size} results`);
        
        if (!snapshot.empty) {
          snapshot.forEach(doc => {
            const orderData = doc.data();
            // Verify the order belongs to the current user using any of the possible ID fields
            if (orderData.userId === userId || orderData.userEmail === auth.currentUser?.email) {
              console.log("Found matching order:", doc.id, orderData);
              allOrders.push({ id: doc.id, data: orderData });
            }
          });
          
          if (allOrders.length > 0) {
            console.log(`Found ${allOrders.length} orders for user ${userId}`);
            break;
          }
        }
      } catch (queryError) {
        console.error("Error in query attempt:", queryError);
        // Continue to next query attempt
      }
    }
    
    // If no orders found with the primary query, try a more basic approach
    if (allOrders.length === 0) {
      console.log("No orders found with primary query, trying fallback");
      try {
        const allOrdersSnapshot = await getDocs(collection(db, "orders"));
        
        allOrdersSnapshot.forEach(doc => {
          const data = doc.data();
          // Check if this order belongs to the current user and has a valid status
          if ((data.userId === userId || data.userEmail === auth.currentUser?.email) && 
              validStatuses.includes(data.status) &&
              data.userType === "faculty") {
            console.log("Found matching order via fallback filtering:", doc.id, data);
            allOrders.push({ id: doc.id, data: data });
          }
        });
      } catch (fallbackError) {
        console.error("Error in fallback query:", fallbackError);
        throw fallbackError;
      }
    }
  } catch (error) {
    console.error("Error in order loading:", error);
    throw error;
  }
  
  // Sort orders by date (newest first)
  allOrders.sort((a, b) => {
    const dateA = getOrderDate(a.data);
    const dateB = getOrderDate(b.data);
    return dateB - dateA;
  });
  
  console.log(`Found ${allOrders.length} total orders`);
  
  // Clear the container and remove loading spinner
  currentOrdersContainer.innerHTML = "";
  
  if (allOrders.length === 0) {
    currentOrdersContainer.innerHTML = `
      <div class="empty-orders">
        <i class="fas fa-inbox"></i>
        <p>No current orders to display</p>
      </div>`;
    return;
  }

  // Show only the first 3 orders initially
  const initialDisplayCount = 3;
  const displayOrders = allOrders.slice(0, initialDisplayCount);
  const hasMoreOrders = allOrders.length > initialDisplayCount;

  // Create a container for the orders grid
  const ordersGrid = document.createElement('div');
  ordersGrid.className = 'orders-grid';
  
  // Create order cards for the initial display
  displayOrders.forEach((order) => {
    const orderCard = createOrderCard(order.data);
    ordersGrid.appendChild(orderCard);
  });
  
  // Add the orders grid to the container
  currentOrdersContainer.appendChild(ordersGrid);
  
  // Add "View All Orders" button if there are more orders
  if (hasMoreOrders) {
    const seeMoreContainer = document.createElement('div');
    seeMoreContainer.className = 'see-more-container';
    seeMoreContainer.innerHTML = `
      <a href="../FacultyOrder/FacultyOrder.html" class="see-more-button">
        View All Orders <i class="fas fa-chevron-right"></i>
      </a>`;
    currentOrdersContainer.appendChild(seeMoreContainer);
  }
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

// Load favorite meals for the faculty member
async function loadFavoriteMeals() {
  const favoritesContainer = document.querySelector(".faculty-favorites-section .list-content-placeholder");
  if (!favoritesContainer) {
    console.error("Favorites container not found");
    return;
  }

  try {
    console.log("Loading favorites for user:", auth.currentUser?.uid);
    
    // Show loading state
    const loadingSpinner = favoritesContainer.querySelector('.loading-spinner');
    if (loadingSpinner) loadingSpinner.style.display = 'flex';

    // Query the fave collection
    const favesQuery = query(
      collection(db, "fave"),
      where("userId", "==", auth.currentUser?.uid)
    );
    
    const favesSnapshot = await getDocs(favesQuery);
    const allFavorites = [];
    
    favesSnapshot.forEach(doc => {
      allFavorites.push({ id: doc.id, ...doc.data() });
    });

    console.log("All favorites array:", allFavorites);

    // Clear the container and remove loading spinner
    favoritesContainer.innerHTML = "";
    if (loadingSpinner) loadingSpinner.style.display = 'none';

    if (allFavorites.length === 0) {
      showNoFavorites();
      return;
    }

    // Create favorites grid
    const favoritesGrid = document.createElement('div');
    favoritesGrid.className = 'favorites-grid';
    favoritesContainer.appendChild(favoritesGrid);

    // Display only the first 3 favorites
    const displayFavorites = allFavorites.slice(0, 3);

    // Create favorite cards
    displayFavorites.forEach((favorite) => {
      const favoriteCard = createFavoriteCard(favorite);
      if (favoriteCard) {
        favoritesGrid.appendChild(favoriteCard);
      }
    });

    // Add "See More" link if there are more than 3 favorites
    if (allFavorites.length > 3) {
      const seeMoreLink = document.createElement("a");
      seeMoreLink.href = "../FacultyFavorites/FacultyFavorites.html";
      seeMoreLink.className = "see-more-link";
      seeMoreLink.textContent = "See More";
      
      // Make sure the parent container has position: relative
      const parentContainer = favoritesContainer.parentElement;
      if (parentContainer) {
        parentContainer.style.position = 'relative';
        parentContainer.appendChild(seeMoreLink);
      }
    }
  } catch (error) {
    console.error("Error loading favorites:", error);
    showNoFavorites();
  }
}

// Create favorite card
function createFavoriteCard(meal) {
  const card = document.createElement("div");
  card.className = "favorite-card";
  
  // Create a link to the menu item
  const menuLink = document.createElement("a");
  menuLink.href = `../../MenuList/menulist.html#${meal.id}`;
  menuLink.className = "favorite-link";
  
  // Format the price with proper fallback
  const price = meal.price || meal.Price || 0;
  const mealName = meal.name || meal.Name || meal.mealName || "Unnamed Item";
  const imageUrl = meal.image || meal.imageUrl || '';
  
  // Set the inner HTML of the link (not the card directly)
  menuLink.innerHTML = `
    <div class="favorite-image-container">
      <img src="${imageUrl}" alt="${mealName}" class="meal-image" 
           onerror="this.onerror=null; this.src='data:image/svg+xml;charset=UTF-8,%3csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'150\' height=\'150\' viewBox=\'0 0 150 150\'%3e%3crect width=\'150\' height=\'150\' fill=\'%23e0e0e0\'/%3e%3ctext x=\'75\' y=\'75\' font-size=\'20\' text-anchor=\'middle\' dominant-baseline=\'middle\' fill=\'%23858585\'%3eFood%3c/text%3e%3c/svg%3e'">
    </div>
    <div class="favorite-details">
      <h3>${mealName}</h3>
      <p class="price">₱${parseFloat(price).toFixed(2)}</p>
    </div>
  `;
  
  // Append the link to the card
  card.appendChild(menuLink);
  
  return card;
}

// Show no favorites message
function showNoFavorites() {
  if (favoritesContainer) {
    favoritesContainer.innerHTML = `
      <div class="no-favorites">
        <i class="far fa-heart"></i>
        <p>No favorites yet</p>
        <a href="../../MenuList/menulist.html" class="browse-menu-btn">
          <i class="fas fa-utensils"></i>
          Browse Menu
        </a>
      </div>
    `;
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

// Export functions for global access
window.pickupOrder = pickupOrder
window.reorderMeal = reorderMeal
window.rateMeal = rateMeal
window.orderMeal = orderMeal
window.addToCart = addToCart

// Function to update notification badge
async function updateNotificationBadge() {
  const badge = document.querySelector('.notification-badge');
  if (!badge) return;

  try {
    const user = auth.currentUser;
    if (!user) return;

    const lastClearedTime = localStorage.getItem('lastClearedNotifications') || 0;
    const ordersRef = collection(db, 'orders');
    const q = query(
      ordersRef,
      where('userId', '==', user.uid),
      where('status', 'in', ['preparing', 'ready', 'to-pick-up']),
      where('orderDate', '>', new Date(parseInt(lastClearedTime)))
    );

    const querySnapshot = await getDocs(q);
    const count = querySnapshot.size;

    if (count > 0) {
      badge.textContent = count > 99 ? '99+' : count;
      badge.style.display = 'flex';
      document.querySelector('.notification-button').classList.add('has-notifications');
    } else {
      badge.style.display = 'none';
      document.querySelector('.notification-button').classList.remove('has-notifications');
    }
  } catch (error) {
    console.error('Error updating notification badge:', error);
    badge.style.display = 'none';
    document.querySelector('.notification-button').classList.remove('has-notifications');
  }
}

// Function to setup notification dropdown
function setupNotificationDropdown() {
  const notificationButton = document.querySelector('.notification-button');
  const dropdownContent = document.querySelector('.notification-dropdown-content');
  const clearAllButton = document.querySelector('.clear-all-notifications');

  if (!notificationButton || !dropdownContent) return;

  // Toggle dropdown on button click
  notificationButton.addEventListener('click', (e) => {
    e.stopPropagation();
    dropdownContent.style.display = dropdownContent.style.display === 'block' ? 'none' : 'block';
    if (dropdownContent.style.display === 'block') {
      loadNotifications();
    }
  });

  // Close dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!dropdownContent.contains(e.target) && !notificationButton.contains(e.target)) {
      dropdownContent.style.display = 'none';
    }
  });

  // Clear all notifications
  if (clearAllButton) {
    clearAllButton.addEventListener('click', (e) => {
      e.stopPropagation();
      clearAllNotifications();
    });
  }
}

// Function to clear all notifications
function clearAllNotifications() {
  const currentTime = Date.now();
  localStorage.setItem('lastClearedNotifications', currentTime.toString());
  updateNotificationBadge();
  loadNotifications();
}

// Function to setup notification listener
function setupNotificationListener() {
  const user = auth.currentUser;
  if (!user) return;

  const ordersRef = collection(db, 'orders');
  const q = query(
    ordersRef,
    where('userId', '==', user.uid),
    where('status', 'in', ['preparing', 'ready', 'to-pick-up'])
  );

  onSnapshot(q, async () => {
    await loadNotifications(); // Reload notifications when there's a change
    updateNotificationBadge(); // Update badge count when there's a change
  });
}

// Initialize notification functionality
document.addEventListener('DOMContentLoaded', async () => {
  setupNotificationDropdown();
  setupNotificationListener();
  await loadNotifications(); // Load notifications immediately
  updateNotificationBadge(); // Update badge count immediately
});

// Function to load notifications
async function loadNotifications() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const notificationsContainer = document.querySelector('.notifications-container');
    const emptyState = document.querySelector('.notification-empty-state');
    const badge = document.querySelector('.notification-badge');
    if (!notificationsContainer || !emptyState || !badge) return;

    // Clear existing notifications
    notificationsContainer.innerHTML = '';
    notificationsContainer.appendChild(emptyState);

    // Query orders from orders collection
    const validStatuses = ["to-pick-up", "ready", "pending", "preparing", "cancelled"];
    const q = query(
      collection(db, 'orders'),
      where('status', 'in', validStatuses)
    );
    const snapshot = await getDocs(q);

    // Filter for current user and relevant statuses
    const relevantOrders = [];
    snapshot.forEach(doc => {
      const order = doc.data();
      if (
        order.userId === currentUser.uid ||
        order.studentId === currentUser.uid ||
        order.user === currentUser.uid ||
        order.vendorId === currentUser.uid
      ) {
        if (order.status === "ready" || order.status === "pending" || order.status === "cancelled") {
          relevantOrders.push({ id: doc.id, ...order });
        }
      }
    });

    // Get the last clear time from localStorage
    const clearTime = parseInt(localStorage.getItem('notificationClearTime') || '0', 10);

    // Only show orders that became relevant after the clear time
    const filteredOrders = relevantOrders.filter(order => {
      let orderDate = order.readyAt || order.date || order.updatedAt || order.orderDate || order.createdAt || null;
      if (orderDate && orderDate.toDate) orderDate = orderDate.toDate();
      else if (typeof orderDate === 'string') orderDate = new Date(orderDate);
      else if (!orderDate) orderDate = new Date();
      return orderDate.getTime() > clearTime;
    });

    // Sort by date descending (newest first)
    filteredOrders.sort((a, b) => {
      const dateA = new Date(a.date || a.readyAt || a.updatedAt || a.orderDate || a.createdAt || 0);
      const dateB = new Date(b.date || b.readyAt || b.updatedAt || b.orderDate || b.createdAt || 0);
      return dateB - dateA;
    });

    if (filteredOrders.length === 0) {
      emptyState.style.display = 'block';
      badge.style.display = 'none';
      document.querySelector('.notification-button').classList.remove('has-notifications');
      return;
    }

    emptyState.style.display = 'none';
    
    // Update badge with the count
    const count = filteredOrders.length;
    badge.textContent = count > 99 ? '99+' : count;
    badge.style.display = 'flex';
    document.querySelector('.notification-button').classList.add('has-notifications');

    filteredOrders.forEach(order => {
      const notificationItem = document.createElement('div');
      notificationItem.className = 'notification-item';
      
      let statusText = '';
      let statusColor = '';
      switch (order.status) {
        case 'ready':
          statusText = 'Your order is ready for pickup';
          statusColor = '#4CAF50';
          break;
        case 'pending':
          statusText = 'Your order is pending';
          statusColor = '#FFA000';
          break;
        case 'cancelled':
          statusText = 'Your order has been cancelled';
          statusColor = '#F44336';
          break;
        default:
          statusText = `Order status: ${order.status}`;
          statusColor = '#757575';
      }

      const orderDate = order.date || order.readyAt || order.updatedAt || order.orderDate || order.createdAt;
      const formattedDate = orderDate ? new Date(orderDate.toDate ? orderDate.toDate() : orderDate).toLocaleString() : 'Unknown date';

      notificationItem.innerHTML = `
        <h4 style="color: ${statusColor}">${statusText}</h4>
        <p>Order #${order.id.slice(-6)}</p>
        <span>${formattedDate}</span>
      `;

      notificationItem.addEventListener('click', () => {
        window.location.href = `../FacultyOrder/FacultyOrder.html?order=${order.id}`;
      });

      notificationsContainer.appendChild(notificationItem);
    });
  } catch (error) {
    console.error('Error loading notifications:', error);
    const badge = document.querySelector('.notification-badge');
    if (badge) {
      badge.style.display = 'none';
      document.querySelector('.notification-button').classList.remove('has-notifications');
    }
  }
}}