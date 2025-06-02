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
  onSnapshot,
  writeBatch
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

// Function to set up notification dropdown
function setupNotificationDropdown() {
  const notificationButton = document.querySelector('.notification-button');
  const dropdownContent = document.querySelector('.notification-dropdown-content');
  const clearAllButton = document.querySelector('.clear-all-notifications');

  if (!notificationButton || !dropdownContent) {
    console.log('Notification elements not found');
    return;
  }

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

// Function to set up real-time notification listener
function setupNotificationListener() {
  if (!currentUser) {
    console.log('No user logged in, skipping notification listener setup');
    return;
  }

  // Listen for changes to the user's notifications
  const notificationsRef = collection(db, 'users', currentUser.uid, 'notifications');
  const q = query(notificationsRef, orderBy('timestamp', 'desc'), limit(50));
  
  return onSnapshot(q, (snapshot) => {
    const notifications = [];
    let unreadCount = 0;
    
    snapshot.forEach((doc) => {
      const data = doc.data();
      if (!data.read) unreadCount++;
      notifications.push({
        id: doc.id,
        ...data
      });
    });
    
    // Update notification badge
    updateNotificationBadge(unreadCount);
    
    // Update notifications dropdown if it's open
    const dropdownContent = document.querySelector('.notification-dropdown-content');
    if (dropdownContent && dropdownContent.style.display === 'block') {
      renderNotifications(notifications);
    }
  }, (error) => {
    console.error('Error setting up notification listener:', error);
  });
}

// Function to update notification badge
async function updateNotificationBadge(count) {
  const badge = document.querySelector('.notification-badge');
  if (!badge) return;
  
  if (count === undefined) {
    // If count not provided, fetch it
    const unreadQuery = query(
      collection(db, 'users', currentUser.uid, 'notifications'),
      where('read', '==', false)
    );
    const snapshot = await getDocs(unreadQuery);
    count = snapshot.size;
  }
  
  if (count > 0) {
    badge.textContent = count > 9 ? '9+' : count;
    badge.style.display = 'flex';
  } else {
    badge.style.display = 'none';
  }
}

// Function to render notifications in dropdown
function renderNotifications(notifications) {
  const container = document.querySelector('.notification-dropdown-content');
  if (!container) return;
  
  if (notifications.length === 0) {
    container.innerHTML = '<div class="notification-item">No notifications</div>';
    return;
  }
  
  container.innerHTML = notifications.map(notification => `
    <div class="notification-item ${notification.read ? '' : 'unread'}" data-id="${notification.id}">
      <div class="notification-title">${notification.title || 'Notification'}</div>
      <div class="notification-message">${notification.message || ''}</div>
      <div class="notification-time">${formatTimeAgo(notification.timestamp?.toDate())}</div>
    </div>
  `).join('');
  
  // Add click handler to mark as read
  container.querySelectorAll('.notification-item').forEach(item => {
    item.addEventListener('click', async (e) => {
      const notificationId = item.dataset.id;
      if (notificationId) {
        await markNotificationAsRead(notificationId);
      }
    });
  });
}

// Helper function to format time
function formatTimeAgo(date) {
  if (!date) return '';
  const seconds = Math.floor((new Date() - date) / 1000);
  
  const intervals = {
    year: 31536000,
    month: 2592000,
    week: 604800,
    day: 86400,
    hour: 3600,
    minute: 60
  };
  
  for (const [unit, secondsInUnit] of Object.entries(intervals)) {
    const interval = Math.floor(seconds / secondsInUnit);
    if (interval >= 1) {
      return interval === 1 ? `1 ${unit} ago` : `${interval} ${unit}s ago`;
    }
  }
  return 'just now';
}

// Function to mark a notification as read
async function markNotificationAsRead(notificationId) {
  if (!currentUser) return;
  
  try {
    await updateDoc(doc(db, 'users', currentUser.uid, 'notifications', notificationId), {
      read: true,
      readAt: serverTimestamp()
    });
  } catch (error) {
    console.error('Error marking notification as read:', error);
  }
}

// Function to clear all notifications
async function clearAllNotifications() {
  if (!currentUser) return;
  
  try {
    // Instead of deleting, we'll mark all as read
    const q = query(collection(db, 'users', currentUser.uid, 'notifications'), where('read', '==', false));
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
      const ref = doc.ref;
      batch.update(ref, { 
        read: true,
        readAt: serverTimestamp()
      });
    });
    
    await batch.commit();
    updateNotificationBadge(0);
    
  } catch (error) {
    console.error('Error clearing notifications:', error);
    showMessage('Failed to clear notifications', 'error');
  }
}

// Initialize profile data
document.addEventListener("DOMContentLoaded", async () => {
  try {
    onAuthStateChanged(auth, async (user) => {
      if (user) {
        currentUser = user; // Set the currentUser variable
        await loadUserProfile(user);
        // Load top 3 favorites after profile is loaded
        await loadTopFavorites(user.uid);
        await loadFacultyCurrentOrders(user.uid);
        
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
        currentUser = null; // Clear currentUser when signed out
        showMessage("You are not signed in. Please log in.", "error")
      }
    })
  } catch (error) {
    console.error("Error initializing profile page:", error)
  }
})

// Load user's top 3 favorites
async function loadTopFavorites(userId) {
  console.log(`[loadTopFavorites] Starting to load favorites for user: ${userId}`);
  try {
    const favoritesContainer = document.getElementById('favorites-container');
    if (!favoritesContainer) {
      console.error('[loadTopFavorites] favorites-container element not found');
      return;
    }

    console.log('[loadTopFavorites] Starting to load favorites');

    console.log('[loadTopFavorites] Querying Firestore for favorites');
    // Get top 3 favorites (most recently added) from the 'fave' collection
    const favoritesQuery = query(
      collection(db, 'fave'),
      where('userId', '==', userId),
      orderBy('timestamp', 'desc'),
      limit(3)
    );

    console.log('[loadTopFavorites] Executing query...');
    const querySnapshot = await getDocs(favoritesQuery);
    console.log(`[loadTopFavorites] Query completed, found ${querySnapshot.size} documents`);
    
    const favorites = [];
    
    querySnapshot.forEach(doc => {
      console.log(`[loadTopFavorites] Processing document: ${doc.id}`, doc.data());
      const data = doc.data();
      favorites.push({
        id: doc.id,
        ...data
      });
    });
    
    console.log('[loadTopFavorites] Processed favorites:', favorites);
    
    if (favorites.length === 0) {
      console.log('[loadTopFavorites] No favorites found for user, showing empty state');
      favoritesContainer.innerHTML = `
        <div class="no-favorites">
          <i class="far fa-heart"></i>
          <p>No favorites yet. Add some from the menu!</p>
          <a href="../../MenuList.html" class="browse-menu-btn">
            Browse Menu <i class="fas fa-arrow-right"></i>
          </a>
        </div>
      `;
      return;
    }

    let favoritesHTML = '<div class="favorites-grid">';
    
    for (const favorite of favorites) {
      console.log('Creating favorite card for:', favorite);
      
      // Handle different possible field names
      const itemName = favorite.name || favorite.itemName || favorite.foodName || 'Unknown Item';
      const itemPrice = favorite.price || 0;
      const itemCategory = favorite.category || 'Uncategorized';
      const itemImage = favorite.image || favorite.imageUrl || 'https://via.placeholder.com/100';
      const itemId = favorite.itemId || favorite.foodId || favorite.id;
      
      // Handle base64 image data if present
      const imageSrc = itemImage.startsWith('data:image/') ? itemImage : 
                      (itemImage ? itemImage : 'https://via.placeholder.com/100');
      
      favoritesHTML += `
        <div class="favorite-item">
          <div class="favorite-image" style="background-image: url('${imageSrc}');"></div>
          <div class="favorite-details">
            <h4>${itemName}</h4>
            <p class="favorite-category">${itemCategory}</p>
            <p class="favorite-price">₱${parseFloat(itemPrice).toFixed(2)}</p>
            <div class="favorite-actions">
              <a href="../../MenuList.html#${itemId}" class="order-again-btn">
                <i class="fas fa-utensils"></i> Order Again
              </a>
            </div>
          </div>
        </div>
      `;
    }
    
    favoritesHTML += '</div>';
    favoritesContainer.innerHTML = favoritesHTML;
    
  } catch (error) {
    console.error('Error loading favorites:', error);
    const favoritesContainer = document.getElementById('favorites-container');
    if (favoritesContainer) {
      favoritesContainer.innerHTML = `
        <div class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          <p>Failed to load favorites. Please try again later.</p>
        </div>
      `;
    }
  }
}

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
    let statusClass = 'order-status-pending';
    let statusIcon = 'clock';

    // Map statuses to their display text and styles with proper capitalization
    const statusMap = {
      // Pending statuses - all map to 'Pending'
      'pending': { text: 'Pending', class: 'order-status-pending', icon: 'clock' },
      'new': { text: 'Pending', class: 'order-status-pending', icon: 'clock' },
      'received': { text: 'Pending', class: 'order-status-pending', icon: 'clock' },
      'cancelled': { text: 'Pending', class: 'order-status-pending', icon: 'clock' },
      'canceled': { text: 'Pending', class: 'order-status-pending', icon: 'clock' },
      
      // Preparing statuses - all map to 'Preparing'
      'preparing': { text: 'Preparing', class: 'order-status-preparing', icon: 'utensils' },
      'in-progress': { text: 'Preparing', class: 'order-status-preparing', icon: 'utensils' },
      'in progress': { text: 'Preparing', class: 'order-status-preparing', icon: 'utensils' },
      'processing': { text: 'Preparing', class: 'order-status-preparing', icon: 'utensils' },
      
      // Ready statuses - map to 'Ready'
      'ready': { text: 'Ready', class: 'order-status-ready', icon: 'check-circle' },
      'done': { text: 'Ready', class: 'order-status-ready', icon: 'check-circle' },
      'prepared': { text: 'Ready', class: 'order-status-ready', icon: 'check-circle' },
      
      // Ready for Pickup statuses - all map to 'Ready for Pickup'
      'completed': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' },
      'picked-up': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' },
      'to-pick-up': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' },
      'to pick up': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' },
      'ready for pickup': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' },
      'ready-for-pickup': { text: 'Ready for Pickup', class: 'order-status-ready', icon: 'check-circle' }
    };

    // Apply status mapping with Pending as default
    const statusInfo = statusMap[status] || { text: 'Pending', class: 'order-status-pending', icon: 'clock' };
    statusText = statusInfo.text;
    statusClass = statusInfo.class;
    statusIcon = statusInfo.icon;
    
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
    
    // Determine status class for the badge based on the status mapping
    // The statusClass is already set in the status mapping above
    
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
    await Promise.all([loadFacultyCurrentOrders(currentUser.uid), loadOrderHistory()])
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
      await loadFacultyCurrentOrders(currentUser.uid)
      // Load order history
      await loadOrderHistory()
      // Load top 3 favorites
      await loadTopFavorites(currentUser.uid)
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

// NOTIFICATION SYSTEM - Exact match to StudentProfile implementation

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

// Function to load notifications into the dropdown - exact match to StudentProfile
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
        window.location.href = `../FacultyOrder/FacultyOrder.html?orderId=${order.id}`;
      });

      notificationsContainer.appendChild(notificationEl);
    });
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

// Function to set up notification dropdown - exact match to StudentProfile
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

// Function to clear all notifications - exact match to StudentProfile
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

  // Force update the badge to respect the new clear time
  setTimeout(() => {
    updateNotificationBadge();
  }, 100);
}

// Function to set up real-time notification listener - exact match to StudentProfile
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

// Function to show in-app notification - exact match to StudentProfile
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

// Function to set up notification dropdown
function setupNotificationDropdown() {
  const notificationButton = document.querySelector('.notification-button');
  const dropdownContent = document.querySelector('.notification-dropdown-content');
  const clearAllButton = document.querySelector('.clear-all-notifications');

  if (!notificationButton || !dropdownContent) {
    console.log('Notification elements not found');
    return;
  }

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

// Export functions for global access
window.pickupOrder = pickupOrder;
window.reorderMeal = reorderMeal;
window.rateMeal = rateMeal;
window.orderMeal = orderMeal;
window.addToCart = addToCart;

// Initialize page
setupSignOutFunctionality();
setupNotificationDropdown();
loadAnnouncements();
loadFavoriteMeals();
loadOrderHistory();
}