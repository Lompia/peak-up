// Import Firebase modules
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js"
import { getAuth, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js"
import { getFirestore, doc, getDoc, collection, query, where, orderBy, limit, onSnapshot, getDocs, writeBatch } from "https://www.gstatic.com/firebasejs/11.6.1/firebase-firestore.js"

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.firebasestorage.app",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a",
}

// Initialize Firebase
const app = initializeApp(firebaseConfig)
const auth = getAuth(app)
const db = getFirestore(app)

// User type constants
const USER_TYPES = {
  STUDENT: "student",
  FACULTY: "faculty",
  VENDOR: "vendor",
}

// Profile paths for different user types
const PROFILE_PATHS = {
  [USER_TYPES.STUDENT]: {
    profile: "Student/StudentProfile/StudentProfile.html",
    orders: "Student/StudentOrder/StudentOrder.html",
    settings: "Student/StudentProfile/AccountSettings.html",
  },
  [USER_TYPES.FACULTY]: {
    profile: "Faculty/FacultyProfile/FacultyProfile.html",
    orders: "Faculty/FacultyOrder/FacultyOrder.html",
    settings: "Faculty/FacultyProfile/AccountSettingsFaculty.html", // Updated path for faculty account settings
  },
  [USER_TYPES.VENDOR]: {
    profile: "Vendor/VendorProfile/VendorProfile.html",
    orders: "Vendor/VendorOrder/VendorOrder.html",
    settings: "Vendor/VendorEdit/VendorEdit.html",
  },
}

// Create a loading spinner element
function createSpinner() {
  const spinner = document.createElement('div');
  spinner.className = 'auth-spinner';
  spinner.innerHTML = `
    <div class="spinner-border" role="status" style="width: 1rem; height: 1rem; border-width: 0.15em;">
      <span class="visually-hidden">Loading...</span>
    </div>
  `;
  return spinner;
}

// Show loading spinner in profile button
function showProfileSpinner() {
  const profileButton = document.querySelector('.profile-button');
  if (profileButton) {
    // Create and add spinner if it doesn't exist
    if (!profileButton.querySelector('.auth-spinner')) {
      const spinner = createSpinner();
      profileButton.appendChild(spinner);
    }
  }
}

// Hide loading spinner in profile button
function hideProfileSpinner() {
  const spinner = document.querySelector('.profile-button .auth-spinner');
  if (spinner) {
    spinner.remove();
  }
}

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

// Function to load notifications (ready orders) into the dropdown using StudentProfile logic, without orderBy in Firestore query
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
      const getTimestamp = (order) => {
        const dateField = order.date || order.readyAt || order.updatedAt || order.orderDate || order.createdAt;
        if (!dateField) return 0;
        if (dateField.toDate) return dateField.toDate().getTime();
        if (typeof dateField === 'string') return new Date(dateField).getTime();
        if (dateField.seconds) return dateField.seconds * 1000; // Handle Firestore timestamps
        return new Date(dateField).getTime();
      };
      return getTimestamp(b) - getTimestamp(a);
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
      notificationEl.style.padding = '12px 16px';
      notificationEl.style.borderBottom = '1px solid #eee';
      notificationEl.style.cursor = 'pointer';
      notificationEl.style.transition = 'background-color 0.2s';
      notificationEl.addEventListener('mouseover', () => {
        notificationEl.style.backgroundColor = '#f5f5f5';
      });
      notificationEl.addEventListener('mouseout', () => {
        notificationEl.style.backgroundColor = 'transparent';
      });

      // Determine notification title based on order status and user role
      let notificationTitle = '';
      if (order.status === 'cancelled') {
        notificationTitle = `Order #${order.orderNumber || order.id} was rejected`;
      } else if (order.vendorId === currentUser.uid) {
        notificationTitle = `New ${order.status} order #${order.orderNumber || order.id}`;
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

      // Set click handler based on user role
      notificationEl.addEventListener('click', () => {
        if (order.vendorId === currentUser.uid) {
          window.location.href = `Vendor/VendorOrder/VendorOrder.html?orderId=${order.id}`;
        } else {
          window.location.href = `Student/StudentOrder/StudentOrder.html?orderId=${order.id}`;
        }
      });

      notificationsContainer.appendChild(notificationEl);
    });
  } catch (error) {
    console.error('Error loading notifications:', error);
  }
}

// Function to set up real-time notification listener (for badge updates)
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

// Function to display a notification to the user
function showNotification(notification) {
  // Check if the browser supports notifications
  if (!('Notification' in window)) {
    console.log('This browser does not support desktop notification');
    // Fallback to in-app notification
    showInAppNotification(notification);
    return;
  }

  // Check if notification permissions have been granted
  if (Notification.permission === 'granted') {
    // Create and show the notification
    const notificationObj = new Notification(notification.title || 'Order Update', {
      body: notification.message || 'Your order status has been updated',
      icon: '/images/logo.png' // Update this path to your notification icon
    });

    // Handle notification click
    notificationObj.onclick = function(event) {
      event.preventDefault();
      window.focus();
      // You can add navigation logic here if needed
      notificationObj.close();
    };
  } 
  // If permission hasn't been granted yet, request it
  else if (Notification.permission !== 'denied') {
    Notification.requestPermission().then(function(permission) {
      if (permission === 'granted') {
        showNotification(notification); // Retry showing the notification
      } else {
        showInAppNotification(notification);
      }
    });
  } else {
    // Fallback to in-app notification if permission is denied
    showInAppNotification(notification);
  }
}

// Function to show in-app notification (fallback)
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
  if (!notificationButton) return;

  // Create dropdown container if it doesn't exist
  let dropdownContainer = document.querySelector('.notification-dropdown-container');
  if (!dropdownContainer) {
    dropdownContainer = document.createElement('div');
    dropdownContainer.className = 'notification-dropdown-container';
    dropdownContainer.style.position = 'relative';
    dropdownContainer.style.display = 'inline-block';

    // Create dropdown content
    const dropdownContent = document.createElement('div');
    dropdownContent.className = 'notification-dropdown-content';
    dropdownContent.style.display = 'none';
    dropdownContent.style.position = 'absolute';
    dropdownContent.style.backgroundColor = '#fff';
    dropdownContent.style.minWidth = '300px';
    dropdownContent.style.maxWidth = '400px';
    dropdownContent.style.maxHeight = '400px';
    dropdownContent.style.overflowY = 'auto';
    dropdownContent.style.boxShadow = '0 2px 5px rgba(0,0,0,0.2)';
    dropdownContent.style.zIndex = '1000';
    dropdownContent.style.borderRadius = '8px';
    dropdownContent.style.top = 'calc(100% + 5px)';
    dropdownContent.style.right = '0';

    // Add header
    const header = document.createElement('div');
    header.className = 'notification-header';
    header.style.padding = '12px 16px';
    header.style.borderBottom = '1px solid #eee';
    header.style.display = 'flex';
    header.style.justifyContent = 'space-between';
    header.style.alignItems = 'center';
    header.innerHTML = `
      <h3 style="margin: 0; font-size: 16px; color: #333;">Notifications</h3>
      <button class="clear-all-notifications" style="background: none; border: none; color: #666; cursor: pointer; font-size: 14px;">Clear All</button>
    `;
    dropdownContent.appendChild(header);

    // Add notifications container
    const notificationsContainer = document.createElement('div');
    notificationsContainer.className = 'notifications-container';
    dropdownContent.appendChild(notificationsContainer);

    // Add empty state
    const emptyState = document.createElement('div');
    emptyState.className = 'notification-empty-state';
    emptyState.style.padding = '20px';
    emptyState.style.textAlign = 'center';
    emptyState.style.color = '#666';
    emptyState.innerHTML = 'No notifications';
    notificationsContainer.appendChild(emptyState);

    // Wrap the notification button in the dropdown container
    notificationButton.parentNode.insertBefore(dropdownContainer, notificationButton);
    dropdownContainer.appendChild(notificationButton);
    dropdownContainer.appendChild(dropdownContent);

    // Toggle dropdown on notification button click
    notificationButton.addEventListener('click', (e) => {
      e.stopPropagation();
      const isDisplayed = dropdownContent.style.display === 'block';
      dropdownContent.style.display = isDisplayed ? 'none' : 'block';
      
      if (!isDisplayed) {
        // Load notifications when dropdown is opened
        loadNotifications();
      }
    });

    // Close dropdown when clicking outside
    document.addEventListener('click', () => {
      dropdownContent.style.display = 'none';
    });

    // Handle clear all button
    const clearAllButton = dropdownContent.querySelector('.clear-all-notifications');
    clearAllButton.addEventListener('click', async (e) => {
      e.stopPropagation();
      await clearAllNotifications();
    });
  }
}

// Function to clear all notifications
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

  // Clear the notification badge
  const notificationButton = document.querySelector('.notification-button');
  if (notificationButton) {
    const badge = notificationButton.querySelector('.notification-badge');
    if (badge) badge.remove();
  }
}

document.addEventListener("DOMContentLoaded", () => {
  // Show loading spinner immediately when page loads
  showProfileSpinner();
  
  // Check authentication state and determine user type
  onAuthStateChanged(auth, async (user) => {
    if (user) {
      try {
        // Determine user type by checking different collections
        const userType = await determineUserType(user.uid)
        console.log("Detected user type:", userType)

        // Log data structure to help debug
        if (userType) {
          await logUserDataStructure(user.uid, userType)
        }

        if (userType) {
          // Store user type in session storage for other pages
          sessionStorage.setItem("userType", userType)

          // Fetch user data based on user type
          const userData = await fetchUserData(user.uid, userType)

          if (userData) {
            console.log(`${userType} data loaded:`, userData)

            // Update profile button with user name
            updateProfileButton(userData, userType)
            
            // Hide loading spinner after data is loaded
            hideProfileSpinner()

            // Store user data in sessionStorage for other pages
            sessionStorage.setItem(`${userType}Data`, JSON.stringify(userData))

            // Set up profile dropdown with correct paths
            setupProfileDropdown(userType)

            // Set up notification system
            setupNotificationDropdown();
            setupNotificationListener();
            
            // Initial update of notification badge
            await updateNotificationBadge();

            // Notify user of recently rejected (cancelled) orders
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
            console.log(`No ${userType} data found!`)
          }
        } else {
          console.log("User type could not be determined!")
          // Redirect to login as fallback
          window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
        }
      } catch (error) {
        console.error("Error fetching user data:", error)
      }
    } else {
      // If not authenticated, redirect to login page
      window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Determine user type by checking collections
  async function determineUserType(uid) {
    try {
      console.log("Determining user type for UID:", uid)

      // Check faculty collection first (changed order to prioritize faculty)
      const facultyRef = doc(db, "faculty", uid)
      const facultySnap = await getDoc(facultyRef)
      console.log("Faculty check result:", facultySnap.exists())
      if (facultySnap.exists()) {
        return USER_TYPES.FACULTY
      }

      // Check student collection
      const studentRef = doc(db, "students", uid)
      const studentSnap = await getDoc(studentRef)
      console.log("Student check result:", studentSnap.exists())
      if (studentSnap.exists()) {
        return USER_TYPES.STUDENT
      }

      // Check vendor collection
      const vendorRef = doc(db, "vendors", uid)
      const vendorSnap = await getDoc(vendorRef)
      console.log("Vendor check result:", vendorSnap.exists())
      if (vendorSnap.exists()) {
        return USER_TYPES.VENDOR
      }

      // No matching user type found
      return null
    } catch (error) {
      console.error("Error determining user type:", error)
      return null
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
        const userData = userSnap.data()

        // Normalize data structure for all user types
        if (!userData.personal) {
          userData.personal = {}

          // Copy name fields to personal object for consistency
          if (userData.givenName) userData.personal.givenName = userData.givenName
          if (userData.familyName) userData.personal.familyName = userData.familyName
          if (userData.name) userData.personal.name = userData.name

          // Also handle firstName/lastName fields for backward compatibility
          if (userData.firstName) userData.personal.firstName = userData.firstName
          if (userData.lastName) userData.personal.lastName = userData.lastName
        }

        return userData
      }
      return null
    } catch (error) {
      console.error(`Error fetching ${userType} data:`, error)
      return null
    }
  }

  // Log user data structure to help debug
  async function logUserDataStructure(uid, userType) {
    try {
      // Handle collection name correctly
      const collectionName = userType === USER_TYPES.FACULTY ? "faculty" : `${userType}s`
      const userRef = doc(db, collectionName, uid)
      const userSnap = await getDoc(userRef)

      if (userSnap.exists()) {
        const data = userSnap.data()
        console.log(`${userType} data structure:`, JSON.stringify(data, null, 2))

        // Log all possible name fields to help identify the correct one
        console.log("Possible name fields:")
        console.log("- name:", data.name)
        console.log("- firstName:", data.firstName)
        console.log("- lastName:", data.lastName)
        console.log("- givenName:", data.givenName)
        console.log("- familyName:", data.familyName)
        console.log("- personal.name:", data.personal?.name)
        console.log("- personal.firstName:", data.personal?.firstName)
        console.log("- personal.lastName:", data.personal?.lastName)
        console.log("- personal.givenName:", data.personal?.givenName)
        console.log("- personal.familyName:", data.personal?.familyName)
      }
    } catch (error) {
      console.error(`Error logging ${userType} data structure:`, error)
    }
  }

  // Get first name from user data with consistent field handling
  function getFirstName(userData) {
    // Check all possible first name fields in order of preference
    return (
      userData.personal?.givenName ||
      userData.givenName ||
      userData.personal?.firstName ||
      userData.firstName ||
      (userData.personal?.name ? userData.personal.name.split(" ")[0] : null) ||
      (userData.name ? userData.name.split(" ")[0] : null) ||
      null
    )
  }

  // Update profile button with user name
  function updateProfileButton(userData, userType) {
    const profileButtonText = document.querySelector(".profile-button span")
    if (profileButtonText) {
      // Get first name using the common function
      let firstName = getFirstName(userData)

      // If no name was found, use a default based on user type
      if (!firstName) {
        if (userType === USER_TYPES.FACULTY) {
          firstName = "Faculty"
        } else if (userType === USER_TYPES.STUDENT) {
          firstName = "Student"
        } else if (userType === USER_TYPES.VENDOR) {
          // For vendors, try business name first
          firstName = userData.businessName || "Vendor"
        }
      }

      console.log("Setting profile button text to:", firstName)
      profileButtonText.textContent = firstName
    }
  }

  // Set up profile dropdown with correct paths
  function setupProfileDropdown(userType) {
    const profileButton = document.querySelector(".profile-button")
    if (!profileButton) return

    // Clear existing dropdown if any
    const existingDropdown = document.querySelector(".profile-dropdown-content")
    if (existingDropdown) {
      existingDropdown.innerHTML = ""
    }

    // Get paths for the user type
    const paths = PROFILE_PATHS[userType]
    console.log(`Setting up dropdown for ${userType} with paths:`, paths)

    // Create dropdown options
    const options = [
      { text: "View Profile", href: paths.profile },
      { text: "My Orders", href: paths.orders },
      // Account Settings option removed as requested
    ]

    // Create or get dropdown content
    let dropdownContent = existingDropdown
    if (!dropdownContent) {
      // Create dropdown container if it doesn't exist
      const dropdownContainer = document.createElement("div")
      dropdownContainer.className = "profile-dropdown-container"
      dropdownContainer.style.position = "relative"
      dropdownContainer.style.display = "inline-block"

      // Create dropdown content
      dropdownContent = document.createElement("div")
      dropdownContent.className = "profile-dropdown-content"
      dropdownContent.style.display = "none"
      dropdownContent.style.position = "absolute"
      dropdownContent.style.backgroundColor = "#fff"
      dropdownContent.style.minWidth = "200px"
      dropdownContent.style.boxShadow = "0 2px 5px rgba(0,0,0,0.2)"
      dropdownContent.style.zIndex = "1000"
      dropdownContent.style.borderRadius = "8px"
      dropdownContent.style.top = "calc(100% + 5px)"
      dropdownContent.style.right = "0"

      // Wrap the profile button in the dropdown container
      profileButton.parentNode.insertBefore(dropdownContainer, profileButton)
      dropdownContainer.appendChild(profileButton)
      dropdownContainer.appendChild(dropdownContent)

      // Toggle dropdown on profile button click
      profileButton.addEventListener("click", (e) => {
        e.stopPropagation()
        const isDisplayed = dropdownContent.style.display === "block"
        dropdownContent.style.display = isDisplayed ? "none" : "block"
      })

      // Close dropdown when clicking outside
      document.addEventListener("click", () => {
        dropdownContent.style.display = "none"
      })
    }

    // Add options to dropdown
    options.forEach((option) => {
      const link = document.createElement("a")
      link.href = option.href
      link.textContent = option.text
      link.style.padding = "12px 16px"
      link.style.display = "block"
      link.style.textDecoration = "none"
      link.style.color = "#333"
      link.style.transition = "background-color 0.2s"

      // Account Settings option has been removed

      link.addEventListener("mouseover", () => {
        link.style.backgroundColor = "#f5f5f5"
      })

      link.addEventListener("mouseout", () => {
        link.style.backgroundColor = "transparent"
      })

      dropdownContent.appendChild(link)
    })
  }

  // Mobile menu toggle
  const createMobileMenu = () => {
    if (window.innerWidth <= 767 && !document.querySelector(".mobile-menu-button")) {
      const navContainer = document.querySelector(".nav-container")
      const mainNav = document.querySelector(".main-nav")

      // Create mobile menu button
      const mobileMenuButton = document.createElement("button")
      mobileMenuButton.className = "mobile-menu-button"
      mobileMenuButton.innerHTML = `
          <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        `

      // Insert before the auth buttons
      navContainer.insertBefore(mobileMenuButton, document.querySelector(".auth-buttons"))

      // Add click event
      mobileMenuButton.addEventListener("click", () => {
        if (mainNav.style.display === "flex") {
          mainNav.style.display = "none"
        } else {
          mainNav.style.display = "flex"
          mainNav.style.flexDirection = "column"
          mainNav.style.position = "absolute"
          mainNav.style.top = "64px"
          mainNav.style.left = "0"
          mainNav.style.right = "0"
          mainNav.style.backgroundColor = "white"
          mainNav.style.padding = "16px"
          mainNav.style.boxShadow = "0 4px 6px rgba(0, 0, 0, 0.1)"
        }
      })
    }
  }

  // Call on load and resize
  createMobileMenu()
  window.addEventListener("resize", createMobileMenu)

  // Smooth scrolling for anchor links
  document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener("click", function (e) {
      e.preventDefault()

      const targetId = this.getAttribute("href")
      if (targetId === "#") return

      const targetElement = document.querySelector(targetId)
      if (targetElement) {
        targetElement.scrollIntoView({
          behavior: "smooth",
        })
      }
    })
  })

  // Get modal elements
  const signoutModal = document.getElementById("signout-modal")
  const cancelSignoutBtn = document.getElementById("cancel-signout")
  const confirmSignoutBtn = document.getElementById("confirm-signout")
  const signoutBtn = document.querySelector(".signout-button")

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
        await signOut(auth)
        // Clear any stored data
        sessionStorage.clear()
        localStorage.clear()
        window.location.href = "CustomerLogin/UserLogin/UserLogin.html"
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

  // Navigation links
  const aboutUsLinks = document.querySelectorAll('a[href="#"]')
  const orderNowBtn = document.querySelector(".primary-button")
  const learnMoreBtn = document.querySelector(".secondary-button")

  // Event Listeners
  aboutUsLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      e.preventDefault()
      const href = link.textContent.toLowerCase()
      if (href.includes("about")) {
        window.location.href = "#about-peak-up"
        document.querySelector(".about-peak-up").scrollIntoView({ behavior: "smooth" })
      } else if (href.includes("contact")) {
        window.location.href = "#footer"
        document.querySelector(".footer").scrollIntoView({ behavior: "smooth" })
      }
    })
  })

  if (orderNowBtn) {
    orderNowBtn.addEventListener("click", (e) => {
      e.preventDefault()
      window.location.href = "MenuList.html"
    })
  }

  if (learnMoreBtn) {
    learnMoreBtn.addEventListener("click", (e) => {
      e.preventDefault()
      document.querySelector(".how-it-works").scrollIntoView({ behavior: "smooth" })
    })
  }

  // Footer links functionality
  const footerLinks = document.querySelectorAll(".footer-column a")
  footerLinks.forEach((link) => {
    link.addEventListener("click", (e) => {
      const linkText = link.textContent.toLowerCase()

      if (linkText === "contact us") {
        e.preventDefault()
        document.querySelector(".footer").scrollIntoView({ behavior: "smooth" })
      } else if (linkText === "our menu") {
        e.preventDefault()
        window.location.href = "MenuList.html"
      } else if (linkText === "about us") {
        e.preventDefault()
        document.querySelector(".about-peak-up").scrollIntoView({ behavior: "smooth" })
      }
    })
  })

  // Dish Animation
  const mainFoodImg = document.querySelector(".main-food-img")
  const smallDishes = document.querySelectorAll(".food-row .food-img")
  const dishImages = Array.from(smallDishes).map((img) => img.src)
  let currentIndex = 0

  function rotateDishes() {
    currentIndex = (currentIndex + 1) % dishImages.length

    // Fade out
    mainFoodImg.style.opacity = "0"

    setTimeout(() => {
      // Change image
      mainFoodImg.src = dishImages[currentIndex]
      // Fade in
      mainFoodImg.style.opacity = "1"
    }, 300)
  }

  // Add transition style to main food image
  if (mainFoodImg) {
    mainFoodImg.style.transition = "opacity 0.3s ease-in-out"

    // Start the rotation
    setInterval(rotateDishes, 3000)
  }

  // Direct override for faculty account settings link
  // This will find any existing "Account Settings" links and update them
  setTimeout(() => {
    const userType = sessionStorage.getItem("userType")
    if (userType === USER_TYPES.FACULTY) {
      console.log("Applying direct override for faculty account settings links")
      document.querySelectorAll("a").forEach((link) => {
        if (link.textContent.trim() === "Account Settings") {
          console.log("Found Account Settings link, updating href")
          link.href = "Faculty/FacultyProfile/AccountSettingsFaculty.html"

          // Add click event listener to ensure correct navigation
          link.addEventListener("click", (e) => {
            e.preventDefault()
            console.log("Faculty account settings clicked - using direct navigation")
            window.location.href = "Faculty/FacultyProfile/AccountSettingsFaculty.html"
          })
        }
      })
    }
  }, 1000) // Delay to ensure DOM is fully loaded
})
