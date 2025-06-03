import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc, updateDoc, serverTimestamp, collection, query, where, orderBy, limit, getDocs, onSnapshot } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"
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

// Add event listener for profile picture upload
if (profilePictureUpload) {
  profilePictureUpload.addEventListener('change', handleProfilePictureUpload);
}

// Load latest orders from Firestore for the current user
async function loadLatestOrders(userId) {
  try {
    if (!currentOrdersContainer) {
      console.error("Current orders container not found")
      return
    }

    console.log("Loading orders for user:", userId)
    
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
              if (orderData.userId === userId || orderData.studentId === userId || orderData.user === userId) {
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
            if ((data.userId === userId || data.studentId === userId || data.user === userId) && 
                validStatuses.includes(data.status)) {
              console.log("Found matching order via fallback filtering:", doc.id, data);
              allOrders.push({ id: doc.id, data: data });
            }
          });
        } catch (fallbackError) {
          console.error("Error in fallback query:", fallbackError);
          throw fallbackError; // Re-throw to be caught by the outer catch
        }
      }
    } catch (error) {
      console.error("Error in order loading:", error);
      throw error; // Re-throw to be caught by the outer catch
    }
    
    // Sort orders by date (newest first)
    allOrders.sort((a, b) => {
      const dateA = getOrderDate(a.data)
      const dateB = getOrderDate(b.data)
      return dateB - dateA
    })
    
    console.log(`Found ${allOrders.length} total orders`)
    
    // Clear the container and remove loading spinner
    currentOrdersContainer.innerHTML = ""
    
    if (allOrders.length === 0) {
      currentOrdersContainer.innerHTML = `<p class="empty-message">No current orders to display.</p>`
      return
    }

    // Show only the first 3 orders initially
    const initialDisplayCount = 3;
    const displayOrders = allOrders.slice(0, initialDisplayCount);
    const hasMoreOrders = allOrders.length > initialDisplayCount;

    // Create order cards for the initial display
    displayOrders.forEach((order) => {
      const orderCard = createOrderCard(order.id, order.data)
      currentOrdersContainer.appendChild(orderCard)
    });

    // Add "See More" button that redirects to StudentOrder
    if (allOrders.length > 0) {
      const seeMoreContainer = document.createElement('div');
      seeMoreContainer.className = 'see-more-container';
      
      const seeMoreLink = document.createElement('a');
      seeMoreLink.href = '../StudentOrder/StudentOrder.html';
      seeMoreLink.className = 'see-more-button';
      seeMoreLink.innerHTML = 'View All Orders <i class="fas fa-arrow-right"></i>';
      
      seeMoreContainer.appendChild(seeMoreLink);
      currentOrdersContainer.appendChild(seeMoreContainer);
    }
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
  
  // Use orderNumber if available, otherwise fall back to shortened orderId
  const displayOrderNumber = orderData.orderNumber ? `#${orderData.orderNumber}` : `#${orderId.substring(0, 8)}`

  card.innerHTML = `
    <div class="order-status">
      <i class="fas ${orderStatus === 'ready' || orderStatus === 'completed' || orderStatus === 'ready_for_pickup' ? 'fa-check-circle' : 'fa-clock'}"></i>
      <span>${statusText}</span>
    </div>
    <h3>Order ${displayOrderNumber}</h3>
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
    
    // Show loading state
    const loadingSpinner = favoritesContainer.querySelector('.loading-spinner');
    if (loadingSpinner) loadingSpinner.style.display = 'flex';

    // Directly query the fave collection
    const favesQuery = query(
      collection(db, "fave"),
      where("userId", "==", userId)
    )
    
    const favesSnapshot = await getDocs(favesQuery)
    const allFavorites = []
    
    favesSnapshot.forEach(doc => {
      allFavorites.push({ id: doc.id, ...doc.data() })
    })

    console.log("All favorites array:", allFavorites)

    // Clear the container and remove loading spinner
    favoritesContainer.innerHTML = ""
    if (loadingSpinner) loadingSpinner.style.display = 'none';

    if (allFavorites.length === 0) {
      favoritesContainer.innerHTML = `<p class="empty-message">No favorites yet. Add some from the menu!</p>`
      return
    }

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
    if (favoritesContainer) {
      favoritesContainer.innerHTML = `<p class="error-message">Failed to load favorites. Please try again later.</p>`
    }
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

// NOTIFICATION SYSTEM - Exact match to landing page implementation

// Function to update notification badge
async function updateNotificationBadge() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const notificationButton = document.querySelector('.notification-button');
    if (!notificationButton) return;
    const existingBadge = notificationButton.querySelector('.notification-badge');
    if (existingBadge) existingBadge.remove();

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

    // Only count orders that became relevant after the clear time
    const filteredOrders = relevantOrders.filter(order => {
      let orderDate = order.readyAt || order.date || order.updatedAt || order.orderDate || order.createdAt || null;
      if (orderDate && orderDate.toDate) orderDate = orderDate.toDate();
      else if (typeof orderDate === 'string') orderDate = new Date(orderDate);
      else if (!orderDate) orderDate = new Date();
      return orderDate.getTime() > clearTime;
    });

    const orderCount = filteredOrders.length;
    if (orderCount > 0) {
      const badge = document.createElement('div');
      badge.className = 'notification-badge';
      badge.textContent = orderCount > 99 ? '99+' : orderCount;
      notificationButton.appendChild(badge);
    }
  } catch (error) {
    console.error('Error updating notification badge:', error);
  }
}

// Function to load notifications into the dropdown - exact match to landing page
async function loadNotifications() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return;

    const notificationsContainer = document.querySelector('.notifications-container');
    const emptyState = document.querySelector('.notification-empty-state');
    if (!notificationsContainer || !emptyState) return;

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
      return;
    }
    emptyState.style.display = 'none';

    filteredOrders.forEach(order => {
      // Format date
      let orderDate = order.readyAt || order.date || order.updatedAt || order.orderDate || order.createdAt || null;
      if (orderDate && orderDate.toDate) orderDate = orderDate.toDate();
      else if (typeof orderDate === 'string') orderDate = new Date(orderDate);
      else if (!orderDate) orderDate = new Date();
      const formattedDate = new Intl.DateTimeFormat('en-US', {
        month: 'short', day: 'numeric', hour: 'numeric', minute: 'numeric'
      }).format(orderDate);

      // Get order contents (items)
      let itemsHtml = '';
      if (Array.isArray(order.items)) {
        itemsHtml = '<ul style="margin: 4px 0 0 16px; padding: 0;">' +
          order.items.map(item => `<li>${item.name || item.itemName || 'Item'}${item.quantity ? ' x' + item.quantity : ''}</li>`).join('') +
          '</ul>';
      } else {
        itemsHtml = '<em>No items listed</em>';
      }

      // Create notification element
      const notificationEl = document.createElement('div');
      notificationEl.className = 'notification-item';

      // Determine notification title based on order status
      let notificationTitle = '';
      if (order.status === 'cancelled') {
        notificationTitle = `Order #${order.orderNumber || order.id} was rejected`;
      } else {
        notificationTitle = `Order #${order.orderNumber || order.id} is ${order.status}`;
      }

      // Add cancellation reason if available
      let additionalInfo = '';
      if (order.status === 'cancelled' && order.cancellationReason) {
        additionalInfo = `<div style="font-size: 13px; color: #666; margin-top: 4px;">Reason: ${order.cancellationReason}</div>`;
      }

      notificationEl.innerHTML = `
        <div style="display: flex; justify-content: space-between; align-items: flex-start;">
          <div>
            <h4 style="margin: 0 0 4px 0; font-size: 14px; color: #333;">${notificationTitle}</h4>
            <div style="font-size: 13px; color: #666; margin-bottom: 2px;">Date: ${formattedDate}</div>
            <div style="font-size: 13px; color: #666;">${itemsHtml}</div>
            ${additionalInfo}
          </div>
        </div>
      `;

      // Set click handler to go to order details
      notificationEl.addEventListener('click', () => {
        window.location.href = `../StudentOrder/StudentOrder.html?orderId=${order.id}`;
      });

      notificationsContainer.appendChild(notificationEl);
    });
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

// Function to set up notification dropdown - exact match to landing page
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

// Function to clear all notifications - exact match to landing page
function clearAllNotifications() {
  // Store the clear time in localStorage
  localStorage.setItem('notificationClearTime', Date.now().toString());

  // Clear the notifications list visually
  const notificationsContainer = document.querySelector('.notifications-container');
  const emptyState = document.querySelector('.notification-empty-state');
  if (notificationsContainer && emptyState) {
    notificationsContainer.innerHTML = '';
    notificationsContainer.appendChild(emptyState);
    emptyState.style.display = 'block';
  }

  // Clear the notification badge immediately
  const notificationButton = document.querySelector('.notification-button');
  if (notificationButton) {
    const badge = notificationButton.querySelector('.notification-badge');
    if (badge) badge.remove();
  }

  // Close the dropdown after clearing
  const dropdownContent = document.querySelector('.notification-dropdown-content');
  if (dropdownContent) {
    dropdownContent.style.display = 'none';
  }
}

// Function to set up real-time notification listener - exact match to landing page
function setupNotificationListener() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) return;
    const ordersRef = collection(db, 'orders');
    const q = query(ordersRef, where('userId', '==', currentUser.uid), where('status', '==', 'ready'));
    return onSnapshot(q, async (snapshot) => {
      updateNotificationBadge();
    }, (error) => {
      console.error('Error in order status listener:', error);
    });
  } catch (error) {
    console.error('Error setting up notification listener:', error);
  }
}

// Function to show in-app notification - exact match to landing page
function showInAppNotification(notification) {
  // Create notification element
  const notificationEl = document.createElement('div');
  notificationEl.className = 'in-app-notification';
  notificationEl.innerHTML = `
    <div class="notification-content">
      <h4>${notification.title || 'Order Update'}</h4>
      <p>${notification.message || 'Your order status has been updated'}</p>
    </div>
    <button class="close-notification">&times;</button>
  `;
  
  // Add styles if not already added
  if (!document.getElementById('notification-styles')) {
    const style = document.createElement('style');
    style.id = 'notification-styles';
    style.textContent = `
      .in-app-notification {
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #4CAF50;
        color: white;
        padding: 15px 20px;
        border-radius: 4px;
        box-shadow: 0 4px 8px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        justify-content: space-between;
        max-width: 350px;
        z-index: 1000;
        animation: slideIn 0.3s ease-out;
      }
      .notification-content h4 {
        margin: 0 0 5px 0;
        font-size: 16px;
      }
      .notification-content p {
        margin: 0;
        font-size: 14px;
        opacity: 0.9;
      }
      .close-notification {
        background: none;
        border: none;
        color: white;
        font-size: 20px;
        cursor: pointer;
        margin-left: 15px;
        padding: 0 5px;
      }
      @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
      }
    `;
    document.head.appendChild(style);
  }
  
  // Add close functionality
  const closeBtn = notificationEl.querySelector('.close-notification');
  closeBtn.addEventListener('click', () => {
    notificationEl.style.animation = 'slideOut 0.3s ease-out forwards';
    setTimeout(() => {
      notificationEl.remove();
    }, 300);
  });
  
  // Auto-remove after 5 seconds
  setTimeout(() => {
    if (document.body.contains(notificationEl)) {
      notificationEl.style.animation = 'slideOut 0.3s ease-out forwards';
      setTimeout(() => {
        notificationEl.remove();
      }, 300);
    }
  }, 5000);
  
  // Add to the page
  document.body.appendChild(notificationEl);
  
  // Add slideOut animation to style tag
  if (!document.getElementById('notification-animations')) {
    const style = document.createElement('style');
    style.id = 'notification-animations';
    style.textContent = `
      @keyframes slideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
      }
    `;
    document.head.appendChild(style);
  }
}

// Main initialization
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

        // Set up notification system - exact match to landing page
        setupNotificationDropdown();
        setupNotificationListener();
        
        // Initial update of notification badge
        await updateNotificationBadge();

        // Check for recently cancelled orders and show notifications
        try {
          const now = Date.now();
          const oneDayAgo = now - 24 * 60 * 60 * 1000;
          const cancelledOrdersQuery = query(
            collection(db, 'orders'),
            where('status', '==', 'cancelled'),
            where('userId', '==', user.uid)
          );
          const cancelledSnapshot = await getDocs(cancelledOrdersQuery);
          cancelledSnapshot.forEach(docSnap => {
            const order = docSnap.data();
            let updatedAt = order.updatedAt || order.cancelledAt || order.date || order.orderDate || order.createdAt;
            if (updatedAt && updatedAt.toDate) updatedAt = updatedAt.toDate();
            else if (typeof updatedAt === 'string') updatedAt = new Date(updatedAt);
            else if (!updatedAt) updatedAt = new Date(0);
            if (updatedAt.getTime() >= oneDayAgo) {
              // Only show notification if not already shown
              const shownKey = `cancelledOrderNotified_${docSnap.id}`;
              if (!localStorage.getItem(shownKey)) {
                showInAppNotification({
                  title: 'Order Rejected',
                  message: `Order #${order.orderNumber || docSnap.id.substring(0,6)} was recently rejected. Reason: ${order.cancellationReason || 'No reason provided.'}`
                });
                localStorage.setItem(shownKey, '1');
              }
            }
          });
        } catch (err) {
          console.error('Error checking for recently rejected orders:', err);
        }
      } else {
        showErrorMessage("You are not signed in. Please log in.")
      }
    })
  } catch (error) {
    console.error("Error initializing profile page:", error)
  }
})