import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp, collection, query, where, orderBy, limit, getDocs } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"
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

// DOM Elements for Current Orders and Favorites
const currentOrdersContainer = document.querySelector(".student-current-orders-section .list-content-placeholder")
const favoritesContainer = document.getElementById("favorites-container")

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
        
        // Load latest orders and favorites
        await loadLatestOrders(user.uid)
        await loadTopFavorites(user.uid)
        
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

// Load latest 2 orders from Firestore
async function loadLatestOrders(userId) {
  try {
    if (!currentOrdersContainer) {
      console.error("Current orders container not found")
      return
    }

    console.log("Loading orders for user:", userId)
    
    // First try to get orders with "to-pick-up" status
    // This is the most likely status for current orders
    let foundOrders = false
    let allOrders = []
    
    // Try multiple queries with different field combinations to find orders
    const queryAttempts = [
      // Attempt 1: Using userId field with status "to-pick-up"
      query(
        collection(db, "orders"),
        where("userId", "==", userId),
        where("status", "in", ["to-pick-up", "ready", "pending", "preparing"]),
        orderBy("orderDate", "desc"),
        limit(5)
      ),
      // Attempt 2: Using studentId field
      query(
        collection(db, "orders"),
        where("studentId", "==", userId),
        orderBy("timestamp", "desc"),
        limit(5)
      ),
      // Attempt 3: Just using userId without status filter
      query(
        collection(db, "orders"),
        where("userId", "==", userId),
        orderBy("orderDate", "desc"),
        limit(5)
      ),
      // Attempt 4: Using user field
      query(
        collection(db, "orders"),
        where("user", "==", userId),
        limit(5)
      )
    ]
    
    // Try each query until we find orders
    for (const orderQuery of queryAttempts) {
      try {
        const snapshot = await getDocs(orderQuery)
        console.log(`Query attempt returned ${snapshot.size} results`)
        
        if (!snapshot.empty) {
          snapshot.forEach(doc => {
            const orderData = doc.data()
            console.log("Found order:", doc.id, orderData)
            allOrders.push({ id: doc.id, data: orderData })
          })
          
          if (allOrders.length > 0) {
            foundOrders = true
            break
          }
        }
      } catch (queryError) {
        console.error("Error in query attempt:", queryError)
        // Continue to next query attempt
      }
    }
    
    // If we still haven't found orders, try one more approach - get all orders and filter client-side
    if (!foundOrders) {
      try {
        console.log("Trying to get all orders and filter client-side")
        const allOrdersSnapshot = await getDocs(collection(db, "orders"))
        
        allOrdersSnapshot.forEach(doc => {
          const data = doc.data()
          // Check if this order belongs to the current user
          if (data.userId === userId || data.studentId === userId || data.user === userId) {
            console.log("Found matching order via client-side filtering:", doc.id, data)
            allOrders.push({ id: doc.id, data: data })
          }
        })
      } catch (fallbackError) {
        console.error("Error in fallback query:", fallbackError)
      }
    }
    
    // Sort orders by date (newest first)
    allOrders.sort((a, b) => {
      const dateA = getOrderDate(a.data)
      const dateB = getOrderDate(b.data)
      return dateB - dateA
    })
    
    // Take only the first 2 orders
    const displayOrders = allOrders.slice(0, 2)
    
    console.log(`Found ${allOrders.length} total orders, displaying ${displayOrders.length}`)
    
    if (displayOrders.length === 0) {
      currentOrdersContainer.innerHTML = `<p class="empty-message">No current orders to display.</p>`
      return
    }

    // Clear the container
    currentOrdersContainer.innerHTML = ""

    // Create order cards
    displayOrders.forEach((order) => {
      const orderCard = createOrderCard(order.id, order.data)
      currentOrdersContainer.appendChild(orderCard)
    })
  } catch (error) {
    console.error("Error loading latest orders:", error)
    currentOrdersContainer.innerHTML = `<p class="error-message">Failed to load orders. Please try again later.</p>`
  }
}

// Helper function to extract date from order data regardless of field name
function getOrderDate(orderData) {
  // Try different date fields
  if (orderData.orderDate && typeof orderData.orderDate.toDate === 'function') {
    return orderData.orderDate.toDate()
  } else if (orderData.timestamp && typeof orderData.timestamp.toDate === 'function') {
    return orderData.timestamp.toDate()
  } else if (orderData.date && typeof orderData.date.toDate === 'function') {
    return orderData.date.toDate()
  } else if (orderData.createdAt && typeof orderData.createdAt.toDate === 'function') {
    return orderData.createdAt.toDate()
  } else if (orderData.orderDate) {
    return new Date(orderData.orderDate)
  } else if (orderData.timestamp) {
    return new Date(orderData.timestamp)
  } else if (orderData.date) {
    return new Date(orderData.date)
  } else if (orderData.createdAt) {
    return new Date(orderData.createdAt)
  }
  
  // Default to current date if no date field found
  return new Date()
}

// Create an order card element
function createOrderCard(orderId, orderData) {
  // Handle different date field names and formats
  let orderDate = new Date()
  if (orderData.orderDate && typeof orderData.orderDate.toDate === 'function') {
    orderDate = new Date(orderData.orderDate.toDate())
  } else if (orderData.timestamp && typeof orderData.timestamp.toDate === 'function') {
    orderDate = new Date(orderData.timestamp.toDate())
  } else if (orderData.date && typeof orderData.date.toDate === 'function') {
    orderDate = new Date(orderData.date.toDate())
  } else if (orderData.createdAt && typeof orderData.createdAt.toDate === 'function') {
    orderDate = new Date(orderData.createdAt.toDate())
  } else if (orderData.orderDate) {
    orderDate = new Date(orderData.orderDate)
  } else if (orderData.timestamp) {
    orderDate = new Date(orderData.timestamp)
  } else if (orderData.date) {
    orderDate = new Date(orderData.date)
  } else if (orderData.createdAt) {
    orderDate = new Date(orderData.createdAt)
  }
  
  const formattedDate = formatDate(orderDate)
  
  // Handle different status field names and values
  let orderStatus = orderData.status || orderData.orderStatus || "pending"
  let statusText = "Pending"
  let statusClass = "pending"
  
  if (orderStatus === "preparing" || orderStatus === "in_progress" || orderStatus === "processing") {
    statusText = "Preparing"
    statusClass = "preparing"
  } else if (orderStatus === "ready" || orderStatus === "completed" || orderStatus === "ready_for_pickup") {
    statusText = "Ready for Pickup"
    statusClass = "ready"
  }

  const card = document.createElement("div")
  card.className = `order-card ${statusClass}`
  card.dataset.orderId = orderId

  // Calculate total price - handle different data structures
  let totalPrice = 0
  if (orderData.totalPrice || orderData.totalAmount) {
    totalPrice = orderData.totalPrice || orderData.totalAmount || 0
  } else if (orderData.items && Array.isArray(orderData.items)) {
    totalPrice = orderData.items.reduce((sum, item) => {
      return sum + ((item.price || item.itemPrice || 0) * (item.quantity || 1))
    }, 0)
  } else if (orderData.orderItems && Array.isArray(orderData.orderItems)) {
    totalPrice = orderData.orderItems.reduce((sum, item) => {
      return sum + ((item.price || item.itemPrice || 0) * (item.quantity || 1))
    }, 0)
  }

  // Get vendor name - handle different field names
  const vendorName = orderData.vendorName || orderData.vendor || orderData.restaurantName || "Unknown Vendor"

  // Get order items to display
  let itemsHtml = '';
  
  // Check different possible structures for order items
  let orderItems = [];
  if (orderData.items && Array.isArray(orderData.items)) {
    orderItems = orderData.items;
  } else if (orderData.orderItems && Array.isArray(orderData.orderItems)) {
    orderItems = orderData.orderItems;
  }
  
  if (orderItems.length > 0) {
    // Create a list of items with quantities
    const itemsList = orderItems.map(item => {
      const itemName = item.name || item.itemName || item.foodName || 'Item';
      const quantity = item.quantity || 1;
      return `${quantity}x ${itemName}`;
    }).join(', ');
    
    // Limit the displayed items to avoid overflow
    const displayItems = itemsList.length > 50 ? itemsList.substring(0, 47) + '...' : itemsList;
    itemsHtml = `<p class="order-items">Items: ${displayItems}</p>`;
  }
  
  card.innerHTML = `
    <div class="order-status">
      <i class="fas ${orderStatus === 'ready' || orderStatus === 'completed' || orderStatus === 'ready_for_pickup' ? 'fa-check-circle' : 'fa-clock'}"></i>
      <span>${statusText}</span>
    </div>
    <h3>Order #${orderId.substring(0, 8)}</h3>
    ${itemsHtml}
    <p class="order-date">Ordered on: ${formattedDate}</p>
    <p class="order-total">Total: ₱${totalPrice.toFixed(2)}</p>
    <a href="../StudentOrder/StudentOrder.html" class="view-details-btn">View Details</a>
  `

  return card
}

// Load favorites from Firestore
async function loadTopFavorites(userId) {
  try {
    if (!favoritesContainer) {
      console.error("Favorites container not found")
      return
    }

    console.log("Loading favorites for user:", userId)

    // Get favorites from usersfave collection
    const userFaveDoc = await getDoc(doc(db, "usersfave", userId))
    console.log("User fave doc exists:", userFaveDoc.exists())
    
    if (userFaveDoc.exists()) {
      console.log("User fave data:", userFaveDoc.data())
    }

    let allFavorites = []

    if (userFaveDoc.exists()) {
      // Check different possible structures of the favorites data
      if (userFaveDoc.data().faveHistory && Array.isArray(userFaveDoc.data().faveHistory)) {
        console.log("Found faveHistory array")
        allFavorites = userFaveDoc.data().faveHistory
      } else if (userFaveDoc.data().favorites && Array.isArray(userFaveDoc.data().favorites)) {
        console.log("Found favorites array")
        allFavorites = userFaveDoc.data().favorites
      } else if (userFaveDoc.data().items && Array.isArray(userFaveDoc.data().items)) {
        console.log("Found items array")
        allFavorites = userFaveDoc.data().items
      } else {
        // If the document exists but doesn't have the expected arrays,
        // check if it's a map of favorites
        const data = userFaveDoc.data()
        const possibleFavorites = []
        
        // Extract any objects that look like favorites
        for (const key in data) {
          if (typeof data[key] === 'object' && data[key] !== null && !Array.isArray(data[key])) {
            possibleFavorites.push(data[key])
          }
        }
        
        if (possibleFavorites.length > 0) {
          console.log("Found possible favorites in document properties")
          allFavorites = possibleFavorites
        }
      }
    }

    // If still no favorites, try the fave collection as fallback
    if (allFavorites.length === 0) {
      console.log("No favorites found in usersfave, trying fave collection")
      const favesQuery = query(
        collection(db, "fave"),
        where("userId", "==", userId)
      )

      const favesSnapshot = await getDocs(favesQuery)
      console.log("Fave collection query results:", favesSnapshot.size)

      if (!favesSnapshot.empty) {
        allFavorites = favesSnapshot.docs.map(doc => doc.data())
      }
    }

    console.log("All favorites array:", allFavorites)

    if (allFavorites.length === 0) {
      favoritesContainer.innerHTML = `<p class="empty-message">No favorites added yet.</p>`
      return
    }

    // Clear the container
    favoritesContainer.innerHTML = ""

    // Display only the first 3 favorites
    const displayFavorites = allFavorites.slice(0, 3)
    
    // Create favorite cards
    displayFavorites.forEach((favorite) => {
      const favoriteCard = createFavoriteCard(favorite)
      favoritesContainer.appendChild(favoriteCard)
    })
    
    // Add "See More" link if there are more than 3 favorites
    if (allFavorites.length > 3) {
      const seeMoreLink = document.createElement("a")
      seeMoreLink.href = "../StudentFavorites/StudentFavorites.html"
      seeMoreLink.className = "see-more-link"
      seeMoreLink.textContent = "See More"
      favoritesContainer.parentElement.appendChild(seeMoreLink)
    }
  } catch (error) {
    console.error("Error loading favorites:", error)
    favoritesContainer.innerHTML = `<p class="error-message">Failed to load favorites. Please try again later.</p>`
  }
}

// Create a favorite card element
function createFavoriteCard(favorite) {
  console.log("Creating favorite card for:", favorite)
  
  const card = document.createElement("div")
  card.className = "favorite-card"
  
  // Extract item details - handle different data structures
  const itemId = favorite.itemId || favorite.id || favorite.foodId || ""
  
  // Try to get the item name from various possible properties
  let itemName = "Unknown Item"
  if (favorite.itemName) itemName = favorite.itemName
  else if (favorite.name) itemName = favorite.name
  else if (favorite.foodName) itemName = favorite.foodName
  else if (favorite.title) itemName = favorite.title
  else if (favorite.menuItem && favorite.menuItem.name) itemName = favorite.menuItem.name
  
  // Try to get the price from various possible properties
  let itemPrice = 0
  if (typeof favorite.price === 'number') itemPrice = favorite.price
  else if (typeof favorite.itemPrice === 'number') itemPrice = favorite.itemPrice
  else if (typeof favorite.foodPrice === 'number') itemPrice = favorite.foodPrice
  else if (favorite.menuItem && typeof favorite.menuItem.price === 'number') itemPrice = favorite.menuItem.price
  
  // Try to get the image URL from various possible properties
  let itemImage = "https://via.placeholder.com/150?text=No+Image"
  if (favorite.imageUrl) itemImage = favorite.imageUrl
  else if (favorite.image) itemImage = favorite.image
  else if (favorite.foodImage) itemImage = favorite.foodImage
  else if (favorite.img) itemImage = favorite.img
  else if (favorite.photo) itemImage = favorite.photo
  else if (favorite.menuItem && favorite.menuItem.imageUrl) itemImage = favorite.menuItem.imageUrl
  
  card.innerHTML = `
    <div class="favorite-image">
      <img src="${itemImage}" alt="${itemName}" class="meal-image">
    </div>
    <h3>${itemName}</h3>
    <p class="price">₱${itemPrice.toFixed(2)}</p>
  `

  return card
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
