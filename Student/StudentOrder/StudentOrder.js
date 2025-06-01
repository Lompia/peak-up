// Function to show loading screen
function showLoadingScreen() {
  const loadingScreen = document.querySelector(".loading-screen")
  if (loadingScreen) {
    loadingScreen.style.display = "flex"
    loadingScreen.style.opacity = "1"
  }
}

// Function to hide loading screen
function hideLoadingScreen() {
  const loadingScreen = document.querySelector(".loading-screen")
  if (loadingScreen) {
    loadingScreen.style.opacity = "0"
    setTimeout(() => {
      loadingScreen.style.display = "none"
    }, 300)
  }
}

// Make firebase and auth globally available
let firebaseApp;
let auth;
let db;

document.addEventListener("DOMContentLoaded", async () => {
  // Show loading screen when starting to load
  showLoadingScreen()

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
  try {
    // Import Firebase modules
    const firebase = window.firebase

    // Check if Firebase is already initialized
    if (!firebase.apps.length) {
      firebaseApp = firebase.initializeApp(firebaseConfig)
    } else {
      firebaseApp = firebase.app()
    }

    auth = firebase.auth()
    db = firebase.firestore()
    console.log("Firebase initialized successfully in StudentOrder.js")

    // Initialize sign out modal functionality first
    initializeSignOutModal()
    
    // Initialize the order page functionality
    await initializeOrderPage()
    
    // Set up notification listener for the current user
    setupNotificationListener()
    
  } catch (error) {
    console.error("Error initializing Firebase:", error)
  } finally {
    // Hide loading screen when done initializing
    setTimeout(hideLoadingScreen, 500)
  }
})

// Function to initialize sign out functionality
function initializeSignOutModal() {
  console.log('Initializing signout functionality...');
  const signoutModal = document.getElementById('signout-modal');
  const signoutBtn = document.getElementById('side-menu-signout');
  const confirmSignoutBtn = document.getElementById('confirm-signout');
  const cancelSignoutBtn = document.getElementById('cancel-signout');
  const closeModalBtn = document.querySelector('#signout-modal .close-modal');
  
  if (!signoutModal) {
    console.error('Signout modal not found!');
    return;
  }
  
  // Function to show the signout modal
  function showSignoutModal() {
    console.log('Showing signout modal');
    signoutModal.style.display = 'flex';
    // Add modal backdrop
    document.body.classList.add('modal-open');
  }
  
  // Function to hide the signout modal
  function hideSignoutModal() {
    console.log('Hiding signout modal');
    signoutModal.style.display = 'none';
    // Remove modal backdrop
    document.body.classList.remove('modal-open');
  }
  
  // Close modal when clicking on the X button or outside the modal
  if (closeModalBtn) {
    closeModalBtn.addEventListener('click', hideSignoutModal);
  }
  
  // Close modal when clicking outside the modal content
  signoutModal.addEventListener('click', function(e) {
    if (e.target === signoutModal) {
      hideSignoutModal();
    }
  });
  
  // Close modal with Escape key
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && signoutModal.style.display === 'flex') {
      hideSignoutModal();
    }
  });
  
  // Add click event to signout button
  if (signoutBtn) {
    console.log('Adding click event to signout button');
    signoutBtn.addEventListener('click', function(e) {
      e.preventDefault();
      e.stopPropagation();
      console.log('Signout button clicked');
      showSignoutModal();
    });
  } else {
    console.error('Signout button not found!');
  }
  
  // Add click event to confirm signout button
  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener('click', async function() {
      try {
        console.log('User confirmed signout');
        if (!auth) {
          console.error('Auth not initialized');
          return;
        }
        
        await auth.signOut();
        console.log('User signed out');
        
        // Clear any stored user data
        localStorage.removeItem('userType');
        sessionStorage.clear();
        
        // Redirect to login page
        window.location.href = '../../CustomerLogin/UserLogin/UserLogin.html';
      } catch (error) {
        console.error('Error signing out:', error);
        hideSignoutModal();
      }
    });
  } else {
    console.error('Confirm signout button not found!');
  }
  
  // Add click event to cancel button
  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener('click', function() {
      hideSignoutModal();
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', function(event) {
    if (event.target === signoutModal) {
      hideSignoutModal();
    }
  });
  
  // Debug: Check if the button is actually present and clickable
  console.log('Signout button found:', signoutBtn !== null);
  console.log('Signout modal found:', signoutModal !== null);
}

// Function to set up real-time notification listener
function setupNotificationListener() {
  try {
    const currentUser = auth.currentUser;
    if (!currentUser) {
      console.warn('No authenticated user found for notification listener');
      return;
    }

    console.log('Setting up notification listener for user:', currentUser.uid);
    
    // Listen for new notifications for the current user
    return db.collection('notifications')
      .where('userId', '==', currentUser.uid)
      .where('read', '==', false)
      .orderBy('createdAt', 'desc')
      .limit(10)
      .onSnapshot(async (snapshot) => {
        snapshot.docChanges().forEach(async (change) => {
          if (change.type === 'added') {
            const notification = {
              id: change.doc.id,
              ...change.doc.data()
            };
            
            // Skip if this is an old notification (loaded on initial page load)
            if (notification.createdAt && notification.createdAt.toDate) {
              const fiveMinutesAgo = new Date();
              fiveMinutesAgo.setMinutes(fiveMinutesAgo.getMinutes() - 5);
              
              if (notification.createdAt.toDate() < fiveMinutesAgo) {
                return;
              }
            }
            
            // Show the notification
            showNotification(notification);
            
            // Mark as read after showing
            try {
              await db.collection('notifications').doc(notification.id).update({
                read: true
              });
            } catch (error) {
              console.error('Error marking notification as read:', error);
            }
          }
        });
      }, (error) => {
        console.error('Error in notification listener:', error);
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

// Function to initialize order page functionality
function initializeOrderPage() {
  console.log("Initializing order page functionality")

  if (!window.firebase || !window.firebase.auth) {
    console.error("Firebase not available")
    return
  }

  // Initialize hamburger menu functionality
  const hamburger = document.getElementById("hamburger")
  const body = document.body
  const container = document.querySelector(".container")
  const sideMenu = document.querySelector(".side-menu")

  hamburger.addEventListener("click", () => {
    body.classList.toggle("drawer-open")
    // Store the menu state in localStorage
    localStorage.setItem("menuOpen", body.classList.contains("drawer-open"))
  })

  // Restore menu state from localStorage on page load
  const menuOpen = localStorage.getItem("menuOpen") === "true"
  if (menuOpen) {
    body.classList.add("drawer-open")
  }

  // Close menu when clicking outside
  container.addEventListener("click", (e) => {
    if (body.classList.contains("drawer-open") && !sideMenu.contains(e.target) && !hamburger.contains(e.target)) {
      body.classList.remove("drawer-open")
      localStorage.setItem("menuOpen", "false")
    }
  })

  const auth = window.firebase.auth()
  const db = window.firebase.firestore()

  // Tab and content elements
  const tabButtons = document.querySelectorAll(".sidebar-button")
  const tabContents = document.querySelectorAll(".tab-content")
  const tabHeader = document.querySelector(".tab-header h2")

  // Handle tab switching
  tabButtons.forEach((button) => {
    button.addEventListener("click", () => {
      // Update active tab button
      tabButtons.forEach((btn) => btn.classList.remove("active"))
      button.classList.add("active")

      // Update active tab content
      const tabId = button.getAttribute("data-tab")
      tabContents.forEach((content) => content.classList.remove("active"))
      document.getElementById(`${tabId}-content`).classList.add("active")

      // Update the tab header text
      const headerText = tabId === "to-pick-up" ? "To Pick Up" : 
                        tabId === "receipts" ? "Receipts" :
                        tabId.charAt(0).toUpperCase() + tabId.slice(1)
      tabHeader.textContent = headerText

      // Load content for the selected tab
      if (tabId === "receipts") {
        loadReceipts()
      } else {
        loadOrders(tabId)
      }
    })
  })

  // Check authentication status and load user orders
  auth.onAuthStateChanged(async (user) => {
    if (user) {
      console.log("User is authenticated:", user.uid)
      // Update user profile in side menu
      updateUserProfile(user)

      // Initialize cart service with the current user
      if (window.cartService) {
        await window.cartService.initialize(user)
        updateCartCount()

        // Add listener for cart changes
        window.cartService.addListener(() => {
          updateCartCount()
        })
      }

      // ---- START: Real-time listener for order ready notifications ----
      const studentId = user.uid;
      const ordersRef = db.collection("orders");

      ordersRef
        .where("userId", "==", studentId) // Assuming 'userId' in 'orders' collection refers to the student
        .where("status", "==", "ready")
        .where("notified", "==", false)
        .onSnapshot(snapshot => {
          snapshot.docChanges().forEach(change => {
            if (change.type === "added" || change.type === "modified") {
              const orderData = change.doc.data();
              const orderId = change.doc.id;
              
              console.log(`Notification: Order ${orderId} is ready and not yet notified.`);
              
              // Display notification using the existing showMessage function
              showMessage(`Your order #${orderId.substring(0, 6)} is ready for pickup!`, "success");
              
              // Mark the order as notified in Firestore
              db.collection("orders").doc(orderId).update({ notified: true })
                .then(() => {
                  console.log(`Notification: Order ${orderId} marked as notified.`);
                })
                .catch(error => {
                  console.error(`Notification: Error marking order ${orderId} as notified:`, error);
                });
            }
          });
        }, error => {
          console.error("Error listening for ready order notifications:", error);
        });
      // ---- END: Real-time listener for order ready notifications ----

      // Load orders for the initial active tab
      loadOrders("to-pick-up")
    } else {
      console.log("User is not authenticated")
      // Redirect to login page
      window.location.href = "../../CustomerLogin/UserLogin/UserLogin.html"
    }
  })

  // Function to update user profile in side menu
  async function updateUserProfile(user) {
    console.log('Updating user profile for user:', user.uid);
    if (!user) {
      console.log('No user provided to updateUserProfile');
      return;
    }
    
    try {
      // Set default profile picture URL
      const defaultProfilePic = "https://cdn.builder.io/api/v1/image/assets/TEMP/dec1599325cd21f0edd723788d87abf77cad5fb4";
      
      console.log('Fetching user data from Firestore...');
      // First, try to get user data from the students collection
      let userDoc = await db.collection("students").doc(user.uid).get();
      let source = 'students collection';
      
      // If not found in students, try the users collection
      if (!userDoc.exists) {
        userDoc = await db.collection("users").doc(user.uid).get();
        source = 'users collection';
      }

      let userData = { email: user.email };
      if (userDoc.exists) {
        userData = { ...userData, ...userDoc.data() };
        console.log('User data found in', source, ':', userData);
      } else {
        console.log('No user data found in Firestore for user:', user.uid);
      }

      // Update user name
      const userName = document.querySelector(".user-name");
      if (userName) {
        if (userData.personal) {
          // Student collection format
          const name = `${userData.personal?.givenName || ""} ${userData.personal?.familyName || ""}`.trim() || "Student";
          console.log('Setting user name (from personal):', name);
          userName.textContent = name;
        } else {
          // Users collection format or fallback
          const name = userData.name || userData.email?.split('@')[0] || "User";
          console.log('Setting user name (fallback):', name);
          userName.textContent = name;
        }
      }

      // Update user email
      const userEmail = document.querySelector(".user-email");
      if (userEmail) {
        const email = userData.account?.email || userData.email || user.email || "No email";
        console.log('Setting user email:', email);
        userEmail.textContent = email;
      }

      // Function to update profile images
      const updateProfileImages = (url, source) => {
        console.log(`Updating profile images with URL (from ${source}):`, url);
        const images = document.querySelectorAll(".user-avatar, .profile-img, .profile-picture");
        console.log(`Found ${images.length} image elements to update`);
        
        images.forEach((img, index) => {
          console.log(`Updating image ${index + 1}:`, img);
          if (img) {
            img.src = url;
            // Ensure the image has the correct styling
            img.style.border = '1px solid #4CAF50';
            img.style.borderRadius = '50%';
            img.style.boxShadow = '0 2px 4px rgba(0, 0, 0, 0.1)';
            img.style.objectFit = 'cover';
            
            // Log when the image loads or fails to load
            img.onload = () => {
              console.log(`Image ${index + 1} loaded successfully from:`, url);
            };
            
            img.onerror = (e) => {
              console.error(`Error loading image ${index + 1} from:`, url, 'Error:', e);
              console.log('Falling back to default profile picture');
              img.src = defaultProfilePic;
            };
          }
        });
      };

      // Check for profile picture in different possible locations
      if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
        console.log('Using profile picture from base64 data');
        const base64Url = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
        updateProfileImages(base64Url, 'base64');
      } else if (userData.profilePicture) {
        console.log('Using profile picture from userData.profilePicture');
        updateProfileImages(userData.profilePicture, 'userData.profilePicture');
      } else if (userData.photoURL) {
        console.log('Using profile picture from userData.photoURL');
        updateProfileImages(userData.photoURL, 'userData.photoURL');
      } else if (user.photoURL) {
        console.log('Using profile picture from user.photoURL');
        updateProfileImages(user.photoURL, 'user.photoURL');
      } else {
        // If no profile picture is found, use the default
        console.log('No profile picture found, using default');
        updateProfileImages(defaultProfilePic, 'default');
      }
      
    } catch (error) {
      console.error("Error updating user profile:", error);
    }
  }

  // Function to load and display receipts
  async function loadReceipts() {
    if (!auth.currentUser) return

    const userId = auth.currentUser.uid
    const contentDiv = document.getElementById("receipts-content")
    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      console.log('Loading receipts for user:', userId);
      
      // First, try with both status and paymentStatus
      let ordersSnapshot;
      try {
        ordersSnapshot = await db
          .collection("orders")
          .where("userId", "==", userId)
          .where("status", "==", "completed")
          .orderBy("createdAt", "desc")
          .get();
          
        console.log('Found', ordersSnapshot.size, 'completed orders');
        
        // If no orders found, try with just completed status in case paymentStatus isn't set
        if (ordersSnapshot.empty) {
          console.log('No orders with paymentStatus complete, trying with just completed status');
          ordersSnapshot = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", "completed")
            .orderBy("createdAt", "desc")
            .get();
            
          console.log('Found', ordersSnapshot.size, 'orders with just completed status');
        }
      } catch (error) {
        console.error('Error querying orders:', error);
        // Fallback to a simpler query if there's an error with the compound query
        console.log('Trying fallback query...');
        ordersSnapshot = await db
          .collection("orders")
          .where("userId", "==", userId)
          .where("status", "==", "completed")
          .orderBy("createdAt", "desc")
          .get();
      }

      if (ordersSnapshot.empty) {
        console.log('No completed orders found');
        contentDiv.innerHTML = `
          <div class="empty-state">
            <i class="fas fa-receipt"></i>
            <p>No completed orders found</p>
          </div>
        `
        return
      }

      // Group orders by date
      const ordersByDate = {}
      ordersSnapshot.forEach((doc) => {
        const order = { id: doc.id, ...doc.data() }
        const date = order.createdAt ? order.createdAt.toDate().toDateString() : 'No date'
        
        if (!ordersByDate[date]) {
          ordersByDate[date] = []
        }
        ordersByDate[date].push(order)
      })

      // Create HTML for receipts
      let receiptsHTML = ''
      for (const [date, orders] of Object.entries(ordersByDate)) {
        const hasScrollClass = orders.length > 3 ? 'has-scroll' : ''
        receiptsHTML += `
          <div class="receipts-date-group">
            <h3 class="receipts-date">${date} ${orders.length > 3 ? `<span class="scroll-hint">← Scroll →</span>` : ''}</h3>
            <div class="receipts-list ${hasScrollClass}">
              ${orders.map(order => createReceiptCard(order)).join('')}
            </div>
          </div>
        `
      }

      contentDiv.innerHTML = `
        <div class="receipts-container">
          ${receiptsHTML}
        </div>
      `

    } catch (error) {
      console.error("Error loading receipts:", error)
      contentDiv.innerHTML = `
        <div class="error-state">
          <i class="fas fa-exclamation-circle"></i>
          <p>Error loading receipts. Please try again.</p>
        </div>
      `
    }
  }

  // Function to create a receipt card
  function createReceiptCard(order) {
    const orderDate = order.createdAt ? order.createdAt.toDate().toLocaleString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }) : 'No date'
    
    // Use the same order number logic as in createOrderCard for consistency
    const orderNumber = order.orderNumber || order.id
    const total = order.total ? `₱${parseFloat(order.total).toFixed(2)}` : '₱0.00'
    const itemsCount = order.items ? order.items.length : 0
    
    // Format order items for display (show first 2 items and count of remaining)
    let itemsPreview = ''
    if (order.items && order.items.length > 0) {
      const maxItemsToShow = 2
      const itemsToShow = order.items.slice(0, maxItemsToShow)
      const remainingItems = order.items.length - maxItemsToShow
      
      itemsPreview = itemsToShow.map(item => 
        `<div class="receipt-item">
          <span class="item-name">${item.quantity}x ${item.name}</span>
          <span class="item-price">₱${parseFloat(item.price).toFixed(2)}</span>
        </div>`
      ).join('')
      
      if (remainingItems > 0) {
        itemsPreview += `
          <div class="receipt-item more-items">
            +${remainingItems} more item${remainingItems > 1 ? 's' : ''}
          </div>
        `
      }
    }
    
    return `
      <div class="receipt-card" data-order-id="${order.id}">
        <div class="receipt-header">
          <div class="receipt-order-id">Order #${orderNumber}</div>
          <div class="receipt-status ${order.status}">
            ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
          </div>
        </div>
        
        <div class="receipt-body">
          <div class="receipt-info">
            <div class="info-row">
              <span class="info-label">Date & Time:</span>
              <span class="info-value">${orderDate}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Items:</span>
              <span class="info-value">${itemsCount} item${itemsCount !== 1 ? 's' : ''}</span>
            </div>

          </div>
          
          <div class="receipt-items">
            ${itemsPreview || '<div class="no-items">No items in this order</div>'}
          </div>
          
          <div class="receipt-total-row">
            <span>Total Amount:</span>
            <span class="total-amount">${total}</span>
          </div>
        </div>
        

      </div>
    `
  }

  // Function to load orders based on status
  async function loadOrders(status) {
    if (!auth.currentUser) return

    const userId = auth.currentUser.uid
    const statusMap = {
      "to-pick-up": ["pending", "preparing", "ready"], // Include multiple statuses for to-pick-up tab
      completed: "completed",
      cancelled: "cancelled",
    }

    const contentDiv = document.getElementById(`${status}-content`)
    contentDiv.innerHTML = '<div class="loader-container"><div class="loader"></div></div>'

    try {
      let ordersQuery
      try {
        if (status === "to-pick-up") {
          // For to-pick-up tab, we need to use array-contains-any for multiple statuses
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "in", statusMap[status])
            .orderBy("createdAt", "desc")
            .get()
        } else {
          // For other tabs, use the existing query with single status
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", statusMap[status])
            .orderBy("createdAt", "desc")
            .get()
        }
      } catch (indexError) {
        console.log("Index error, falling back to unordered query:", indexError)
        // If there's an index error, fall back to just filtering without sorting
        if (status === "to-pick-up") {
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "in", statusMap[status])
            .get()
        } else {
          ordersQuery = await db
            .collection("orders")
            .where("userId", "==", userId)
            .where("status", "==", statusMap[status])
            .get()
        }
      }

      contentDiv.innerHTML = "" // Clear loading indicator

      if (ordersQuery.empty) {
        // Display empty state with icon and message
        contentDiv.innerHTML = `
          <div class="empty-orders-message">
            <i class="fas fa-clipboard-list"></i>
            <p>No ${status.replace(/-/g, " ")} orders found</p>
            ${status === "to-pick-up" ? '<a href="../../MenuList.html" class="browse-menu-btn">Browse Menu</a>' : ""}
          </div>
        `
        return
      }

      // Create order cards for each order
      ordersQuery.forEach((doc) => {
        const orderData = doc.data()
        const orderCard = createOrderCard(doc.id, orderData)
        contentDiv.appendChild(orderCard)
      })
    } catch (error) {
      console.error("Error loading orders:", error)
      contentDiv.innerHTML = `
        <div class="error-message">
          <i class="fas fa-exclamation-circle"></i>
          <p>Error loading orders. Please try again later.</p>
          <p class="error-details">${error.message}</p>
        </div>
      `
    }
  }

  // Function to create an order card from Firestore data
  function createOrderCard(orderId, orderData) {
    const template = document.getElementById("order-template")
    const orderCard = template.content.cloneNode(true)

    // Set order number from order data or use the order ID as fallback
    const orderNumber = orderData.orderNumber || orderId
    orderCard.querySelector(".order-number").textContent = `Order #${orderNumber}`

    // Format date
    const orderDate = orderData.createdAt ? orderData.createdAt.toDate() : new Date()
    const formattedDate = formatDate(orderDate)
    
    // Add cancelled status badge if order is cancelled
    if (orderData.status === 'cancelled') {
      const statusBadge = document.createElement('div')
      statusBadge.className = 'status-badge cancelled'
      statusBadge.textContent = 'Cancelled'
      orderCard.querySelector(".order-card-header").appendChild(statusBadge)
    }
    
    orderCard.querySelector(".order-date").textContent = `Ordered on ${formattedDate}`

    // Add items to order
    const itemsContainer = orderCard.querySelector(".order-items")
    const itemTemplate = document.getElementById("item-template")

    let totalAmount = 0
    if (orderData.items && Array.isArray(orderData.items)) {
      orderData.items.forEach((item) => {
        const itemElement = itemTemplate.content.cloneNode(true)
        itemElement.querySelector(".item-name").textContent = `${item.name} x${item.quantity}`
        itemElement.querySelector(".item-price").textContent = `₱${(item.price * (item.quantity || 1)).toFixed(2)}`
        itemsContainer.appendChild(itemElement)

        totalAmount += item.price * (item.quantity || 1)
      })
    }

    orderCard.querySelector(".total-amount").textContent = `₱${totalAmount.toFixed(2)}`

    // Set up status badge
    const statusBadge = orderCard.querySelector(".status-badge")
    if (statusBadge) {
      // Remove all status classes first
      statusBadge.classList.remove('pending', 'preparing', 'ready', 'cancelled')
      
      // Format status text: lowercase for class, capitalized first letter for display
      const status = (orderData.status || 'pending').toLowerCase()
      const displayText = status.charAt(0).toUpperCase() + status.slice(1)
      statusBadge.textContent = displayText
      statusBadge.classList.add(status)
    }

    // Set up action buttons
    const readyButton = orderCard.querySelector(".order-ready-btn")
    const pickedButton = orderCard.querySelector(".order-picked-btn")
    const cancelOrderBtn = orderCard.querySelector(".cancel-order-btn")

    // Store the order data as a data attribute
    const order = {
      id: orderId,
      ...orderData,
      orderDate: orderDate,
      total: totalAmount,
    }

    if (orderData.status === "pending") {
      // Show all action buttons for pending orders
      if (readyButton) readyButton.style.display = "inline-block"
      if (pickedButton) pickedButton.style.display = "inline-block"

      // Set up cancel order button
      if (cancelOrderBtn) {
        cancelOrderBtn.style.display = "inline-block"
        // Store the order data as a JSON string in a data attribute
        cancelOrderBtn.setAttribute("data-order", JSON.stringify(order))
        // Add click event listener for the cancel button
        cancelOrderBtn.addEventListener("click", (e) => {
          e.stopPropagation()
          const orderData = JSON.parse(cancelOrderBtn.getAttribute("data-order"))
          openCancelOrderModal(orderData)
        })
      }

      // Set up picked up button - disabled and non-interactive
      if (pickedButton) {
        pickedButton.disabled = true;
        pickedButton.style.opacity = "0.7";
        pickedButton.style.cursor = "not-allowed";
        pickedButton.style.pointerEvents = "none";
      }
    } else if (orderData.status === "completed") {
      // For completed orders, show the new footer
      const orderFooter = orderCard.querySelector(".order-card-footer")
      orderFooter.innerHTML = `
        <div class="order-status">
          <span class="status-badge completed">Completed</span>
        </div>
        <div class="order-actions">
          <button class="order-again-btn">
            <i class="fas fa-redo"></i> Order Again
          </button>
        </div>
      `

      // Add event listener for Order Again button
      const orderAgainBtn = orderFooter.querySelector(".order-again-btn")
      if (orderAgainBtn) {
        orderAgainBtn.addEventListener("click", (e) => {
          e.stopPropagation()
          // Redirect to menu page to place a new order
          window.location.href = "../../MenuList.html"
        })
      }
    } else if (orderData.status === "cancelled") {
      // For cancelled orders, show Order Again button above cancellation details
      const orderFooter = orderCard.querySelector(".order-card-footer")
      const cancellationReason = orderData.cancellationReason || 'No reason provided';
      
      orderFooter.innerHTML = `
        <div class="order-actions">
          <button class="order-again-btn">
            <i class="fas fa-redo"></i> Order Again
          </button>
        </div>
        <div class="cancellation-details">
          <div class="cancellation-label">Cancellation Details</div>
          <div class="cancellation-reason">${cancellationReason}</div>
        </div>
      `
      
      // Add event listener for Order Again button
      const orderAgainBtn = orderFooter.querySelector(".order-again-btn");
      if (orderAgainBtn) {
        orderAgainBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          // Redirect to menu page to place a new order
          window.location.href = "../../MenuList.html";
        });
      }
    } else {
      // Hide action buttons for other statuses (like cancelled)
      if (readyButton) readyButton.style.display = "none"
      if (pickedButton) pickedButton.style.display = "none"
      if (cancelOrderBtn) cancelOrderBtn.style.display = "none"
    }

    return orderCard.firstElementChild
  }

  // Helper function to format dates
  function formatDate(date) {
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  // Function to open the cancel order modal
  function openCancelOrderModal(order) {
    const modal = document.getElementById("cancel-order-modal")
    const closeModal = modal.querySelector(".close-modal")
    const cancelButton = modal.querySelector("#cancel-cancellation")
    const confirmButton = modal.querySelector("#confirm-cancellation")
    const otherReasonInput = document.getElementById("other-reason")
    const reasonOptions = document.querySelectorAll('input[name="cancellationReason"]')

    // Reset form
    reasonOptions.forEach((option) => (option.checked = false))
    otherReasonInput.value = ""
    otherReasonInput.style.display = "none"

    // Show the modal with animation
    modal.classList.add("active")
    document.body.style.overflow = "hidden"

    // Handle close events
    const closeModalHandler = () => {
      modal.classList.remove("active")
      document.body.style.overflow = ""
    }

    closeModal.onclick = closeModalHandler
    cancelButton.onclick = closeModalHandler

    // Handle outside click
    window.onclick = (event) => {
      if (event.target === modal) {
        closeModalHandler()
      }
    }

    // Toggle other reason input
    reasonOptions.forEach((option) => {
      option.addEventListener("change", () => {
        otherReasonInput.style.display = option.value === "Other" ? "block" : "none"
      })
    })

    // Handle confirm cancellation
    confirmButton.onclick = async () => {
      const selectedReason = document.querySelector('input[name="cancellationReason"]:checked')

      if (!selectedReason) {
        alert("Please select a reason for cancellation")
        return
      }

      let reason = selectedReason.value
      if (reason === "Other") {
        reason = otherReasonInput.value.trim() || "No reason provided"
      }

      try {
        // Show loading state
        confirmButton.disabled = true
        confirmButton.textContent = "Cancelling..."

        // Update order status in Firestore
        await db.collection("orders").doc(order.id).update({
          status: "cancelled",
          cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
          cancellationReason: reason,
          updatedAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        })

        // Also update in user's orders subcollection if it exists
        try {
          const userDoc = await db.collection("students").doc(auth.currentUser.uid).get()
          if (userDoc.exists) {
            await db.collection("students").doc(auth.currentUser.uid).collection("orders").doc(order.id).update({
              status: "cancelled",
              cancelledAt: window.firebase.firestore.FieldValue.serverTimestamp(),
              cancellationReason: reason,
            })
          }
        } catch (userOrderError) {
          console.error("Error updating user order:", userOrderError)
          // Continue even if user order update fails
        }

        // Close modal and show success message
        closeModalHandler()
        showMessage("Order has been cancelled successfully", "success")

        // Reload orders
        loadOrders("to-pick-up")
        loadOrders("cancelled")
      } catch (error) {
        console.error("Error cancelling order:", error)
        alert("Failed to cancel order. Please try again.")
      } finally {
        confirmButton.disabled = false
        confirmButton.textContent = "Confirm Cancellation"
      }
    }
  }

  // Function to show a message to the user
  function showMessage(message, type = "info") {
    const messageDiv = document.createElement("div")
    messageDiv.className = `message ${type}`
    messageDiv.textContent = message

    // Add to the page
    document.body.appendChild(messageDiv)

    // Remove after 5 seconds
    setTimeout(() => {
      messageDiv.classList.add("fade-out")
      setTimeout(() => messageDiv.remove(), 300)
    }, 5000)
  }

  // Set up dynamic profile link in side menu
  const sideMenuLinks = document.querySelector(".side-menu-links")
  if (sideMenuLinks) {
    const userType = "student" // Assuming userType is defined somewhere
    const menuContent = `
      <a href="${userType === "faculty" ? "Faculty/FacultyProfile/FacultyProfile.html" : "Student/StudentProfile/StudentProfile.html"}" class="menu-link">
        <i class="fas fa-user-circle"></i>
        <span>${userType === "faculty" ? "Faculty Profile" : "Profile"}</span>
      </a>
      <a href="Student/StudentOrder/StudentOrder.html" class="menu-link" id="orders-link">
        <i class="fas fa-clipboard-list"></i>
        <span>Orders</span>
      </a>
      <a href="#" class="menu-link" id="side-menu-signout">
        <i class="fas fa-sign-out-alt"></i>
        <span>Sign Out</span>
      </a>
    `

    sideMenuLinks.innerHTML = menuContent

    // Reinitialize sign out button event listener
    const sideMenuSignoutBtn = document.getElementById("side-menu-signout")
    if (sideMenuSignoutBtn) {
      sideMenuSignoutBtn.addEventListener("click", (e) => {
        e.preventDefault()
        const signoutModal = document.getElementById("signout-modal")
        if (signoutModal) signoutModal.style.display = "flex"
      })
    }
  }

  // Make loadOrders available globally for the shared navigation
  window.loadOrders = (status) => {
    initializeOrderPage()
    const tabButtons = document.querySelectorAll(".sidebar-button")
    let targetButton = null
    tabButtons.forEach((button) => {
      if (button.getAttribute("data-tab") === status) {
        targetButton = button
      }
    })

    if (targetButton) {
      // Show loading screen
      const loadingScreen = document.getElementById("loading-screen")
      loadingScreen.style.display = "block"

      // Simulate a click on the target button
      targetButton.click()

      // Hide loading screen after 1 second
      setTimeout(() => {
        loadingScreen.style.display = "none"
      }, 1000)
    } else {
      console.warn(`No tab found with id: ${status}`)
    }
  }

  // Shopping cart functionality - redirect to MenuList
  const cartIcon = document.getElementById("cart-icon")
  const cartCount = document.getElementById("cart-count")

  // Update cart count on page load
  updateCartCount()

  // Set up cart icon click handler to redirect to MenuList
  if (cartIcon) {
    cartIcon.addEventListener("click", () => {
      window.location.href = "../../MenuList.html"
    })
  }

  // Function to update cart count
  function updateCartCount() {
    if (cartCount) {
      let totalItems = 0

      // If cart service is available and initialized, use it
      if (window.cartService && window.cartService.isInitialized) {
        totalItems = window.cartService.getTotalItems()
      } else {
        // Fallback to localStorage
        const cartItems = JSON.parse(localStorage.getItem("cartItems") || "[]")
        totalItems = cartItems.reduce((total, item) => total + item.quantity, 0)
      }

      cartCount.textContent = totalItems.toString()

      if (totalItems > 0) {
        cartCount.classList.add("visible")
      } else {
        cartCount.classList.remove("visible")
      }
    }
  }
}
