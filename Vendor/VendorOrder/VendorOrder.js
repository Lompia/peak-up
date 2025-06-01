// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyBuOb8J37HzzHYdZfFGUhns1ZQPGeoBctM",
  authDomain: "login-3350f.firebaseapp.com",
  projectId: "login-3350f",
  storageBucket: "login-3350f.appspot.com",
  messagingSenderId: "39316395839",
  appId: "1:39316395839:web:d685f27adbe81961d1658a"
};

// Initialize Firebase
if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
}

const auth = firebase.auth();
const db = firebase.firestore();

// DOM Elements
const loadingScreen = document.getElementById('loadingScreen');
const tabButtons = document.querySelectorAll('.sidebar-button');
const tabContents = document.querySelectorAll('.tab-content');
const orderFilter = document.getElementById('order-filter');
const orderTemplate = document.getElementById('order-template');
const orderDetailsModal = document.getElementById('order-details-modal');
const closeModal = document.querySelector('.close-modal');
const messageContainer = document.getElementById('message-container');

// State
let currentTab = 'pending';
let currentFilter = 'all';
let orders = [];
let currentVendorId = null;

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
  checkAuthState();
  setupEventListeners();
  setupSidebar();
  setupProfileLink();
});

// Set up profile link navigation
function setupProfileLink() {
  const profileLink = document.querySelector('.user-profile .profile-link');
  if (profileLink) {
    // Clear any existing click handlers
    profileLink.onclick = null;
    // Set the correct href
    profileLink.href = '/Vendor/VendorProfile/VendorProfile.html';
    // Add a new click handler to ensure navigation works
    profileLink.addEventListener('click', (e) => {
      e.preventDefault();
      window.location.href = '/Vendor/VendorProfile/VendorProfile.html';
      return false;
    });
  }
}

// Check authentication state
function checkAuthState() {
  auth.onAuthStateChanged((user) => {
    if (user) {
      // User is signed in
      currentVendorId = user.uid;
      loadVendorData(user.uid);
      loadOrders();
      updateUserProfile(user);
    } else {
      // No user is signed in, redirect to login
      if (unsubscribeOrders) {
        unsubscribeOrders(); // Clean up listener if user signs out
        unsubscribeOrders = null;
      }
      window.location.href = '../../Vendor/VendorLogin/VendorLogin.html';
    }
  });
}

// Load vendor data
async function loadVendorData(vendorId) {
  try {
    const vendorDoc = await db.collection('vendors').doc(vendorId).get();
    if (vendorDoc.exists) {
      const vendorData = vendorDoc.data();
      updateVendorUI(vendorData);
    }
  } catch (error) {
    console.error('Error loading vendor data:', error);
    showMessage('Error loading vendor data', 'error');
  }
}

// Update vendor UI with data
function updateVendorUI(vendorData) {
  // Update vendor name and email
  const userNameElements = document.querySelectorAll('.user-name');
  const userEmailElements = document.querySelectorAll('.user-email');
  
  userNameElements.forEach(el => {
    if (vendorData.businessName) {
      el.textContent = vendorData.businessName;
    } else if (vendorData.firstName && vendorData.lastName) {
      el.textContent = `${vendorData.firstName} ${vendorData.lastName}`;
    }
  });
  
  if (vendorData.email) {
    userEmailElements.forEach(el => {
      el.textContent = vendorData.email;
    });
  }
  
  // Update profile picture if available
  if (vendorData.profilePicture) {
    document.querySelectorAll('.user-avatar').forEach(img => {
      img.src = vendorData.profilePicture;
    });
  }
}

// Load orders from Firestore
// Store the unsubscribe function for the listener
let unsubscribeOrders = null;

async function loadOrders() {
  try {
    showLoading(true);
    
    // If there's an existing listener, unsubscribe from it first
    if (unsubscribeOrders) {
      unsubscribeOrders();
    }

    // Set up the real-time listener
    // Since we only have one vendor, we'll fetch all orders regardless of vendorId
    unsubscribeOrders = db
      .collection('orders')
      .orderBy('createdAt', 'desc')
      .onSnapshot(async (querySnapshot) => {
        orders = [];
        const orderPromises = [];
        
        querySnapshot.forEach(doc => {
          const orderData = {
            id: doc.id,
            ...doc.data(),
            // Ensure createdAt is a Date object
            createdAt: doc.data().createdAt?.toDate() || new Date()
          };
          
          // Add a promise to fetch customer info for each order
          const customerPromise = fetchCustomerInfo(orderData)
            .then(customerInfo => {
              // Add customer info to order data
              return { ...orderData, ...customerInfo };
            })
            .catch(error => {
              console.error(`Error fetching customer info for order ${doc.id}:`, error);
              return orderData; // Return original order data if customer fetch fails
            });
          
          orderPromises.push(customerPromise);
        });
        
        // Wait for all customer info to be fetched
        orders = await Promise.all(orderPromises);
        
        // Sort by createdAt in descending order (newest first)
        orders.sort((a, b) => b.createdAt - a.createdAt);

        renderOrders();
        showLoading(false); // Hide loading after initial load or updates
      }, (error) => {
        console.error('Error fetching real-time orders:', error);
        showMessage('Error fetching real-time orders', 'error');
        showLoading(false);
      });
  } catch (error) {
    console.error('Error loading orders:', error);
    showMessage('Error loading orders', 'error');
  } finally {
    showLoading(false);
  }
}

// Fetch customer information based on order data
async function fetchCustomerInfo(order) {
  if (!order.userId) {
    return { 
      customerName: order.userName || 'Unknown Customer',
      userType: order.userType || 'unknown'
    };
  }
  
  try {
    // If order already has userName, use it
    if (order.userName) {
      return {
        customerName: order.userName,
        userType: order.userType || 'unknown'
      };
    }
    
    // First try to get from the collection specified in the order
    let customerData = null;
    let customerDoc = null;
    
    if (order.userType === 'student') {
      customerDoc = await db.collection('students').doc(order.userId).get();
      if (customerDoc.exists) {
        customerData = customerDoc.data();
        const firstName = customerData.personal?.givenName || customerData.firstName || '';
        const lastName = customerData.personal?.familyName || customerData.lastName || '';
        const middleInitial = customerData.personal?.middleInitial ? customerData.personal.middleInitial + '.' : '';
        
        return {
          customerName: [firstName, middleInitial, lastName].filter(Boolean).join(' ') || 'Student',
          userType: 'student',
          studentId: customerData.studentId || customerData.id || ''
        };
      }
    } else if (order.userType === 'faculty') {
      customerDoc = await db.collection('faculty').doc(order.userId).get();
      if (customerDoc.exists) {
        customerData = customerDoc.data();
        const firstName = customerData.personal?.givenName || customerData.firstName || '';
        const lastName = customerData.personal?.familyName || customerData.lastName || '';
        const middleInitial = customerData.personal?.middleInitial ? customerData.personal.middleInitial + '.' : '';
        
        return {
          customerName: [firstName, middleInitial, lastName].filter(Boolean).join(' ') || 'Faculty',
          userType: 'faculty',
          facultyId: customerData.facultyId || customerData.id || ''
        };
      }
    }
    
    // If not found in the specific collection, try the other one
    if (!customerData) {
      // Try students if userType was faculty, or vice versa
      const altCollection = order.userType === 'student' ? 'faculty' : 'students';
      customerDoc = await db.collection(altCollection).doc(order.userId).get();
      
      if (customerDoc.exists) {
        customerData = customerDoc.data();
        const firstName = customerData.personal?.givenName || customerData.firstName || '';
        const lastName = customerData.personal?.familyName || customerData.lastName || '';
        const middleInitial = customerData.personal?.middleInitial ? customerData.personal.middleInitial + '.' : '';
        const userType = altCollection === 'students' ? 'student' : 'faculty';
        
        return {
          customerName: [firstName, middleInitial, lastName].filter(Boolean).join(' ') || (userType === 'student' ? 'Student' : 'Faculty'),
          userType: userType,
          id: customerData.id || ''
        };
      }
    }
    
    // If still not found, try users collection as fallback
    if (!customerData) {
      const userDoc = await db.collection('users').doc(order.userId).get();
      if (userDoc.exists) {
        const userData = userDoc.data();
        return { 
          customerName: userData.displayName || userData.name || userData.email || 'Unknown Customer',
          userType: userData.userType || order.userType || 'unknown'
        };
      }
    }
  } catch (error) {
    console.error(`Error fetching customer data for ${order.userId}:`, error);
  }
  
  // If all else fails, use the order's userName or a default
  return { 
    customerName: order.userName || 'Unknown Customer',
    userType: order.userType || 'unknown'
  };
}

// Render orders based on current tab and filter
function renderOrders() {
  // Filter orders by status
  let filteredOrders = orders.filter(order => {
    if (currentTab === 'pending') return order.status === 'pending';
    if (currentTab === 'preparing') return order.status === 'preparing';
    if (currentTab === 'ready') return order.status === 'ready';
    if (currentTab === 'completed') return order.status === 'completed';
    if (currentTab === 'cancelled') return order.status === 'cancelled';
    return true;
  });
  
  // Filter by order type if filter is set
  if (currentFilter !== 'all') {
    filteredOrders = filteredOrders.filter(order => order.userType === currentFilter);
  }
  
  // Get the current tab content element
  const tabContent = document.getElementById(`${currentTab}-content`);
  
  // Get table, loader, and empty state elements
  const tableContainer = tabContent.querySelector('.table-container');
  const tableBody = tabContent.querySelector('tbody');
  const loaderContainer = tabContent.querySelector('.loader-container');
  const emptyState = tabContent.querySelector('.empty-state');
  
  // Clear current table content
  if (tableBody) {
    tableBody.innerHTML = '';
  }
  
  // Show loader, hide table and empty state
  if (loaderContainer) loaderContainer.style.display = 'flex';
  if (tableContainer) tableContainer.style.display = 'none';
  if (emptyState) emptyState.style.display = 'none';
  
  // Show empty state if no orders
  if (filteredOrders.length === 0) {
    if (loaderContainer) loaderContainer.style.display = 'none';
    if (tableContainer) tableContainer.style.display = 'none';
    if (emptyState) {
      emptyState.style.display = 'flex';
      // Update empty state message based on current tab
      const emptyStateTitle = emptyState.querySelector('h3');
      const emptyStateText = emptyState.querySelector('p');
      if (emptyStateTitle) emptyStateTitle.textContent = `No ${currentTab} orders`;
      if (emptyStateText) emptyStateText.textContent = `There are no ${currentTab} orders to display.`;
    }
    return;
  }
  
  // Render orders in table
  filteredOrders.forEach(order => {
    const orderElement = createOrderElement(order);
    if (tableBody) {
      tableBody.appendChild(orderElement);
    }
  });
  
  // Hide loader, show table
  if (loaderContainer) loaderContainer.style.display = 'none';
  if (tableContainer) tableContainer.style.display = 'block';
}

// Create order element from template
function createOrderElement(order) {
  const orderElement = orderTemplate.content.cloneNode(true);
  const orderRow = orderElement.querySelector('.order-row');
  
  // Set order ID
  orderElement.querySelector('.order-id').textContent = order.id.substring(0, 8).toUpperCase();
  
  // Set customer info
  const customerName = orderElement.querySelector('.customer-name');
  customerName.textContent = order.customerName || 'Unknown Customer';
  
  // Set order type (student/faculty)
  const orderType = orderElement.querySelector('.order-type');
  const userTypeText = order.userType === 'student' ? 'Student' : 
                     order.userType === 'faculty' ? 'Faculty' : 'User';
  orderType.textContent = userTypeText;
  
  // Set status
  const statusBadge = orderElement.querySelector('.status-badge');
  statusBadge.textContent = order.status.charAt(0).toUpperCase() + order.status.slice(1);
  statusBadge.className = 'status-badge';
  statusBadge.classList.add(`status-${order.status}`);
  
  // Set order items
  const orderItemsContainer = orderElement.querySelector('.order-items');
  // Set item quantities
  const itemQuantitiesContainer = orderElement.querySelector('.item-quantities');
  
  // Clear existing content
  orderItemsContainer.innerHTML = '';
  itemQuantitiesContainer.innerHTML = '';
  
  // Add each item and its quantity
  order.items.forEach(item => {
    // Create item name element
    const itemElement = document.createElement('div');
    itemElement.className = 'order-item';
    itemElement.textContent = item.name;
    orderItemsContainer.appendChild(itemElement);
    
    // Create quantity element
    const quantityElement = document.createElement('div');
    quantityElement.className = 'item-quantity';
    quantityElement.textContent = item.quantity;
    itemQuantitiesContainer.appendChild(quantityElement);
  });
  
  // Set up action buttons
  const actionsCell = orderElement.querySelector('.order-actions');
  actionsCell.innerHTML = ''; // Clear existing buttons
  
  // Create buttons based on order status
  if (order.status === 'pending') {
    // Accept button
    const acceptBtn = document.createElement('button');
    acceptBtn.className = 'btn btn-accept';
    acceptBtn.textContent = 'Accept';
    acceptBtn.title = 'Accept Order';
    acceptBtn.addEventListener('click', () => updateOrderStatus(order.id, 'preparing'));
    actionsCell.appendChild(acceptBtn);
    
    // Reject button
    const rejectBtn = document.createElement('button');
    rejectBtn.className = 'btn btn-reject';
    rejectBtn.textContent = 'Reject';
    rejectBtn.title = 'Reject Order';
    rejectBtn.addEventListener('click', () => updateOrderStatus(order.id, 'cancelled'));
    actionsCell.appendChild(rejectBtn);
  } else if (order.status === 'preparing') {
    // Ready button
    const readyBtn = document.createElement('button');
    readyBtn.className = 'btn btn-ready';
    readyBtn.textContent = 'Ready';
    readyBtn.title = 'Mark as Ready for Pickup';
    readyBtn.addEventListener('click', () => updateOrderStatus(order.id, 'ready'));
    actionsCell.appendChild(readyBtn);
  } else if (order.status === 'ready') {
    // Complete button
    const completeBtn = document.createElement('button');
    completeBtn.className = 'btn btn-complete';
    completeBtn.textContent = 'Complete';
    completeBtn.title = 'Complete Order';
    completeBtn.addEventListener('click', () => updateOrderStatus(order.id, 'completed'));
    actionsCell.appendChild(completeBtn);
  }
  
  // Always add details button
  const detailsBtn = document.createElement('button');
  detailsBtn.className = 'btn btn-details';
  detailsBtn.textContent = 'Details';
  detailsBtn.title = 'View Order Details';
  detailsBtn.addEventListener('click', () => showOrderDetails(order));
  actionsCell.appendChild(detailsBtn);
  
  return orderElement;
}

// Update order status
async function updateOrderStatus(orderId, newStatus) {
  try {
    showLoading(true);
    
    // Get the order data first
    const orderRef = db.collection('orders').doc(orderId);
    const orderDoc = await orderRef.get();
    const orderData = orderDoc.data();
    
    // Update the order status
    await orderRef.update({
      status: newStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    // Send notification based on status
    try {
      let notificationData = {
        userId: orderData.userId || orderData.studentId || orderData.user,
        orderId: orderId,
        type: 'status_update',
        status: newStatus,
        read: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        vendorId: currentVendorId,
        vendorName: orderData.vendorName || 'Vendor'
      };

      if (newStatus === 'preparing') {
        notificationData.title = 'Your order is being prepared';
        notificationData.message = `Your order #${orderData.orderNumber || orderId} is now being prepared.`;
      } else if (newStatus === 'ready') {
        notificationData.title = 'Your order is ready for pickup!';
        notificationData.message = `Your order #${orderData.orderNumber || orderId} is ready for pickup. Please collect it from the counter.`;
      }

      if (notificationData.title && notificationData.message) {
        await db.collection('notifications').add(notificationData);
        console.log('Notification sent for order:', orderId);
      }
    } catch (notificationError) {
      console.error('Error sending notification:', notificationError);
      // Don't fail the whole operation if notification fails
    }
    
    // Update local orders array
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex !== -1) {
      orders[orderIndex].status = newStatus;
    }
    
    // Re-render orders
    renderOrders();
    
    showMessage(`Order marked as ${newStatus}`, 'success');
    
    // Close modal if open
    if (orderDetailsModal && orderDetailsModal.classList.contains('active')) {
      orderDetailsModal.classList.remove('active');
    }
  } catch (error) {
    console.error('Error updating order status:', error);
    showMessage('Error updating order status', 'error');
  } finally {
    showLoading(false);
  }
}

// Show order details in modal
function showOrderDetails(order) {
  const modalBody = orderDetailsModal.querySelector('.modal-body .order-details');
  
  // Create order details HTML
  let itemsHtml = '';
  const total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  order.items.forEach(item => {
    itemsHtml += `
      <div class="order-item">
        <div class="item-name">${item.name}</div>
        <div class="item-quantity">x${item.quantity}</div>
        <div class="item-price">₱${(item.price * item.quantity).toFixed(2)}</div>
      </div>
    `;
  });
  
  modalBody.innerHTML = `
    <div class="order-detail-section">
      <h4>Order #${order.id.substring(0, 8).toUpperCase()}</h4>
      <p><strong>Status:</strong> <span class="status-badge status-${order.status}">
        ${order.status.charAt(0).toUpperCase() + order.status.slice(1)}
      </span></p>
      <p><strong>Customer:</strong> ${order.customerName || 'Unknown'}</p>
      <p><strong>Type:</strong> ${order.userType === 'student' ? 'Student' : 'Faculty'}</p>
      <p><strong>Order Time:</strong> ${formatOrderDate(order.createdAt)}</p>
    </div>
    
    <div class="order-detail-section">
      <h4>Order Items</h4>
      <div class="order-items">
        ${itemsHtml}
      </div>
      <div class="order-total">
        <strong>Total: ₱${total.toFixed(2)}</strong>
      </div>
    </div>
  `;
  
  // Show modal
  orderDetailsModal.classList.add('active');
}

// Helper function to format order date regardless of whether it's a Firestore Timestamp or Date object
function formatOrderDate(dateValue) {
  if (!dateValue) return 'N/A';
  
  try {
    // Check if it's a Firestore Timestamp (has toDate method)
    if (typeof dateValue.toDate === 'function') {
      return dateValue.toDate().toLocaleString();
    }
    
    // Check if it's already a Date object
    if (dateValue instanceof Date) {
      return dateValue.toLocaleString();
    }
    
    // If it's a timestamp number
    if (typeof dateValue === 'number') {
      return new Date(dateValue).toLocaleString();
    }
    
    // If it's an ISO string
    if (typeof dateValue === 'string') {
      return new Date(dateValue).toLocaleString();
    }
    
    // Fallback
    return 'Invalid Date';
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Error formatting date';
  }
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tab = button.getAttribute('data-tab');
      switchTab(tab);
    });
  });
  
  // Order filter
  if (orderFilter) {
    orderFilter.addEventListener('change', (e) => {
      currentFilter = e.target.value;
      renderOrders();
    });
  }
  
  // Close modal
  if (closeModal) {
    closeModal.addEventListener('click', () => {
      orderDetailsModal.classList.remove('active');
    });
  }
  
  // Close modal when clicking outside
  window.addEventListener('click', (e) => {
    if (e.target === orderDetailsModal) {
      orderDetailsModal.classList.remove('active');
    }
  });
  
  // Navigation and Sign out
  document.addEventListener('click', (e) => {
    // Handle dashboard item clicks
    const dashboardItem = e.target.closest('.dashboard-item');
    if (dashboardItem) {
      e.preventDefault();
      const target = dashboardItem.getAttribute('data-page');
      if (target === 'menu') {
        window.location.href = '/MenuListVendor.html';
      } else if (target === 'orders') {
        window.location.href = '/Vendor/VendorOrder/VendorOrder.html';
      }
    }
    
    // Handle sign out
    if (e.target.closest('#side-menu-signout, .signout-button')) {
      e.preventDefault();
      handleSignOut();
    }
  });
}

// Switch between tabs
function switchTab(tab) {
  // Update active tab button
  tabButtons.forEach(btn => {
    if (btn.getAttribute('data-tab') === tab) {
      btn.classList.add('active');
    } else {
      btn.classList.remove('active');
    }
  });
  
  // Update tab content
  tabContents.forEach(content => {
    content.classList.remove('active');
    if (content.id === `${tab}-content`) {
      content.classList.add('active');
    }
  });
  
  // Update current tab and re-render
  currentTab = tab;
  document.querySelector('.tab-header h2').textContent = 
    `${tab.charAt(0).toUpperCase() + tab.slice(1).replace('-', ' ')} Orders`;
  
  renderOrders();
}

// Toggle side menu function
function toggleSideMenu() {
  const body = document.body;
  const overlay = document.querySelector('.overlay');
  const hamburger = document.getElementById('hamburger');
  
  // Toggle the drawer-open class on body
  const isOpening = !body.classList.contains('drawer-open');

  if (isOpening) {
    // Add the class when opening
    body.classList.add('drawer-open');
    // Overlay display and opacity are now controlled by CSS via .drawer-open
    
    // Disable body scroll on mobile
    if (window.innerWidth <= 1024) {
      body.style.overflow = 'hidden';
    }
    
    // Update hamburger icon
    if (hamburger) {
      hamburger.innerHTML = '<i class="fas fa-times"></i>';
      hamburger.setAttribute('aria-expanded', 'true');
    }
    
    localStorage.setItem('sideMenuOpen', 'true');
  } else {
    // Remove the class when closing
    body.classList.remove('drawer-open');
    // Overlay display and opacity are now controlled by CSS via .drawer-open
    
    // Re-enable body scroll
    body.style.overflow = '';
    
    // Update hamburger icon
    if (hamburger) {
      hamburger.innerHTML = '<i class="fas fa-bars"></i>';
      hamburger.setAttribute('aria-expanded', 'false');
    }
    
    localStorage.removeItem('sideMenuOpen');
  }
}

// Setup sidebar functionality
function setupSidebar() {
  const hamburger = document.getElementById('hamburger');
  const overlay = document.querySelector('.overlay');
  const menuLinks = document.querySelectorAll('.dashboard-item');
  
  // Initialize hamburger button
  if (hamburger) {
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSideMenu();
    });
    
    // Add keyboard support
    hamburger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        toggleSideMenu();
      }
    });
    
    // Set initial ARIA attributes
    hamburger.setAttribute('aria-expanded', 'false');
    hamburger.setAttribute('aria-label', 'Toggle menu');
    hamburger.setAttribute('tabindex', '0');
    hamburger.setAttribute('role', 'button');
  }
  
  // Set up menu links to work properly
  menuLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      // Only prevent default behavior for non-navigation links
      if (!link.getAttribute('href') || link.getAttribute('href') === '#') {
        e.preventDefault();
      }
      // Close the menu when a link is clicked on mobile
      if (window.innerWidth <= 1024) {
        toggleSideMenu();
      }
    });
  });
  
  // Close menu when clicking on overlay
  if (overlay) {
    overlay.addEventListener('click', () => {
      if (document.body.classList.contains('drawer-open')) {
        toggleSideMenu();
      }
    });
  }
  
  // Close menu when pressing Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) {
      toggleSideMenu();
    }
  });
  
  // Initialize side menu state on page load
  if (localStorage.getItem('sideMenuOpen') === 'true') {
    document.body.classList.add('drawer-open');
    // Overlay display and opacity are now controlled by CSS via .drawer-open
    // The 'overlay' variable in this scope is from querySelector for event listener, not for styling here.
    if (hamburger) {
      hamburger.innerHTML = '<i class="fas fa-times"></i>';
      hamburger.setAttribute('aria-expanded', 'true');
    }
    // Disable body scroll on mobile
    if (window.innerWidth <= 1024) {
      document.body.style.overflow = 'hidden';
    }
  }
  
  // Add click outside handler for mobile
  document.addEventListener('click', (e) => {
    const sideMenu = document.querySelector('.side-menu');
    const hamburger = document.getElementById('hamburger');
    const isClickInside = sideMenu?.contains(e.target) || hamburger?.contains(e.target);
    
    if (!isClickInside && window.innerWidth <= 1024 && document.body.classList.contains('drawer-open')) {
      toggleSideMenu();
    }
  });
  
  // Cleanup function (if needed in the future)
  return () => {
    // Any cleanup code can go here
  };
}

// Show loading screen
function showLoading(show) {
  if (show) {
    loadingScreen.style.display = 'flex';
  } else {
    loadingScreen.style.display = 'none';
  }
}

// Show message to user
function showMessage(message, type = 'info') {
  const messageElement = document.createElement('div');
  messageElement.className = `message ${type}`;
  messageElement.textContent = message;
  
  messageContainer.appendChild(messageElement);
  
  // Remove message after 3 seconds
  setTimeout(() => {
    messageElement.classList.add('fade-out');
    setTimeout(() => {
      messageElement.remove();
    }, 300);
  }, 3000);
}

// Update user profile in the UI
async function updateUserProfile(user) {
  try {
    let userDoc;
    let userData;
    
    // Prioritize 'vendors' collection
    const vendorDocRef = db.collection("vendors").doc(user.uid);
    userDoc = await vendorDocRef.get();

    if (userDoc.exists) {
      userData = userDoc.data();
      console.log("Displaying profile from 'vendors' collection.");
    } else {
      // Fallback to 'faculty' if marked as vendor
      const facultyDocRef = db.collection("faculty").doc(user.uid);
      userDoc = await facultyDocRef.get();
      if (userDoc.exists && userDoc.data().isVendor === true) {
        userData = userDoc.data();
        console.log("Displaying profile from 'faculty' collection (as vendor).");
      } else {
        console.log("User data not found for profile display.");
        // Set defaults or handle error
        document.querySelectorAll(".user-name").forEach(el => {
          el.textContent = "Vendor";
        });
        document.querySelectorAll(".user-email").forEach(el => {
          el.textContent = user.email || "No email";
        });
        return;
      }
    }
    
    // Update all user name elements with first and last name
    document.querySelectorAll(".user-name").forEach(el => {
      // Try to get name from personalInfo first, then fall back to other fields
      const firstName = userData.personalInfo?.firstName || userData.firstName || '';
      const lastName = userData.personalInfo?.lastName || userData.lastName || '';
      const fullName = `${firstName} ${lastName}`.trim();
      
      // Set the vendor's name with fallbacks
      el.textContent = fullName || 
                     userData.companyName || 
                     userData.businessName ||
                     userData.name || 
                     user.email?.split('@')[0] || 
                     'Vendor';
    });

    // Update all email elements
    document.querySelectorAll(".user-email").forEach(el => {
      el.textContent = userData.email || userData.account?.email || user.email || "No email";
    });
    
    // Update all avatar images
    document.querySelectorAll(".user-avatar, #user-avatar-img").forEach(avatarContainer => {
      // If it's an image, we'll update its src
      if (avatarContainer.tagName === 'IMG') {
        const img = new Image();
        img.onload = function() {
          avatarContainer.src = this.src;
          avatarContainer.classList.remove('loading');
        };
        img.onerror = function() {
          // If image fails to load, keep the default icon
          avatarContainer.classList.remove('loading');
        };
        
        // Set the image source based on available data
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          img.src = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
        } 
        else if (userData.profilePictureUrl || userData.profilePicture) {
          img.src = userData.profilePictureUrl || userData.profilePicture;
        }
        else if (userData.photoURL) {
          img.src = userData.photoURL;
        } else {
          avatarContainer.classList.remove('loading');
        }
      } 
      // If it's a div (inside an anchor), we'll update its content
      else if (avatarContainer.tagName === 'DIV') {
        // Create image element to handle loading
        const img = new Image();
        
        // When image loads successfully
        img.onload = function() {
          // Create a new image element
          const imgElement = document.createElement('img');
          imgElement.src = this.src;
          imgElement.alt = 'User';
          imgElement.className = 'user-avatar';
          
          // Clear the container and append the image
          while (avatarContainer.firstChild) {
            avatarContainer.removeChild(avatarContainer.firstChild);
          }
          avatarContainer.appendChild(imgElement);
          avatarContainer.classList.remove('loading');
        };
        
        // If image fails to load, keep the default avatar
        img.onerror = function() {
          avatarContainer.innerHTML = '<i class="fas fa-user"></i>';
          avatarContainer.classList.remove('loading');
        };
        
        // Set the image source based on available data
        if (userData.profilePictureBase64 && userData.profilePictureMimeType) {
          img.src = `data:${userData.profilePictureMimeType};base64,${userData.profilePictureBase64}`;
        } 
        else if (userData.profilePictureUrl || userData.profilePicture) {
          img.src = userData.profilePictureUrl || userData.profilePicture;
        }
        else if (userData.photoURL) {
          img.src = userData.photoURL;
        } else {
          // No profile picture available
          avatarContainer.innerHTML = '<i class="fas fa-user"></i>';
          avatarContainer.classList.remove('loading');
        }
      }
    });
    
  } catch (error) {
    console.error("Error fetching vendor data:", error);
    // Fallback to basic user info
    document.querySelectorAll(".user-name").forEach(el => {
      el.textContent = user.displayName || "Vendor";
    });
    document.querySelectorAll(".user-email").forEach(el => {
      el.textContent = user.email || "No email";
    });
  }
}

// Handle user sign out
function handleSignOut() {
  // Show the sign-out confirmation modal
  const signoutModal = document.getElementById('signout-modal');
  if (signoutModal) {
    signoutModal.classList.add('active');
    document.body.style.overflow = 'hidden'; // Prevent scrolling when modal is open
    
    // Add event listeners for the modal buttons
    const cancelBtn = document.getElementById('cancel-signout');
    const confirmBtn = document.getElementById('confirm-signout');
    const closeBtn = document.getElementById('close-signout-modal');
    
    // Function to close the modal
    const closeModal = () => {
      signoutModal.classList.remove('active');
      document.body.style.overflow = ''; // Re-enable scrolling
    };
    
    // Event listeners for the modal
    if (cancelBtn) {
      cancelBtn.onclick = closeModal;
    }
    
    if (closeBtn) {
      closeBtn.onclick = closeModal;
    }
    
    if (confirmBtn) {
      confirmBtn.onclick = () => {
        auth.signOut().then(() => {
          // Sign-out successful.
          window.location.href = '../../Vendor/VendorLogin/VendorLogin.html';
        }).catch((error) => {
          // An error happened.
          console.error('Error signing out:', error);
          showMessage('Error signing out. Please try again.', 'error');
          closeModal();
        });
      };
    }
    
    // Close modal when clicking outside of it
    window.onclick = (event) => {
      if (event.target === signoutModal) {
        closeModal();
      }
    };
  } else {
    // Fallback if modal doesn't exist
    auth.signOut().then(() => {
      window.location.href = '../../Vendor/VendorLogin/VendorLogin.html';
    });
  }
}
