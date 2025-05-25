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
});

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
async function loadOrders() {
  try {
    showLoading(true);
    
    // First get all orders for the vendor
    const ordersSnapshot = await db
      .collection('orders')
      .where('vendorId', '==', currentVendorId)
      .get();
    
    // Convert to array and sort client-side
    orders = [];
    ordersSnapshot.forEach(doc => {
      orders.push({
        id: doc.id,
        ...doc.data(),
        // Ensure createdAt is a Date object
        createdAt: doc.data().createdAt?.toDate() || new Date()
      });
    });
    
    // Sort by createdAt in descending order (newest first)
    orders.sort((a, b) => b.createdAt - a.createdAt);
    
    renderOrders();
  } catch (error) {
    console.error('Error loading orders:', error);
    showMessage('Error loading orders', 'error');
  } finally {
    showLoading(false);
  }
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
  
  // Clear current content
  tabContent.innerHTML = '';
  
  // Show empty state if no orders
  if (filteredOrders.length === 0) {
    tabContent.innerHTML = `
      <div class="empty-state">
        <i class="fas fa-inbox"></i>
        <h3>No orders found</h3>
        <p>There are no ${currentTab} orders to display.</p>
      </div>
    `;
    return;
  }
  
  // Render each order
  filteredOrders.forEach(order => {
    const orderElement = createOrderElement(order);
    tabContent.appendChild(orderElement);
  });
}

// Create order element from template
function createOrderElement(order) {
  const orderElement = orderTemplate.content.cloneNode(true);
  const orderCard = orderElement.querySelector('.order-card');
  
  // Set order ID
  orderElement.querySelector('.order-id').textContent = order.id.substring(0, 8).toUpperCase();
  
  // Set order type (student/faculty)
  const orderType = orderElement.querySelector('.order-type');
  orderType.textContent = order.userType === 'student' ? 'Student' : 'Faculty';
  
  // Set order time
  const orderTime = orderElement.querySelector('.order-time');
  if (order.createdAt) {
    const date = order.createdAt.toDate();
    orderTime.textContent = date.toLocaleString();
  }
  
  // Set customer info
  orderElement.querySelector('.customer-name').textContent = order.customerName || 'Unknown Customer';
  orderElement.querySelector('.customer-id').textContent = `(${order.userType === 'student' ? 'ID: ' : ''}${order.userId || 'N/A'})`;
  
  // Set status
  const statusBadge = orderElement.querySelector('.status-badge');
  statusBadge.textContent = order.status.charAt(0).toUpperCase() + order.status.slice(1);
  statusBadge.className = 'status-badge';
  statusBadge.classList.add(`status-${order.status}`);
  
  // Set order items
  const orderItemsContainer = orderElement.querySelector('.order-items');
  order.items.forEach(item => {
    const itemElement = document.createElement('div');
    itemElement.className = 'order-item';
    itemElement.innerHTML = `
      <div class="item-name">${item.name}</div>
      <div class="item-quantity">x${item.quantity}</div>
      <div class="item-price">₱${(item.price * item.quantity).toFixed(2)}</div>
    `;
    orderItemsContainer.appendChild(itemElement);
  });
  
  // Set total amount
  const total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  orderElement.querySelector('.total-amount').textContent = total.toFixed(2);
  
  // Set up action buttons
  const acceptBtn = orderElement.querySelector('.btn-accept');
  const rejectBtn = orderElement.querySelector('.btn-reject');
  const readyBtn = orderElement.querySelector('.btn-ready');
  const completeBtn = orderElement.querySelector('.btn-complete');
  
  // Show/hide buttons based on order status
  if (order.status === 'pending') {
    acceptBtn.style.display = 'inline-block';
    rejectBtn.style.display = 'inline-block';
    readyBtn.style.display = 'none';
    completeBtn.style.display = 'none';
    
    acceptBtn.addEventListener('click', () => updateOrderStatus(order.id, 'preparing'));
    rejectBtn.addEventListener('click', () => updateOrderStatus(order.id, 'cancelled'));
  } else if (order.status === 'preparing') {
    acceptBtn.style.display = 'none';
    rejectBtn.style.display = 'none';
    readyBtn.style.display = 'inline-block';
    completeBtn.style.display = 'none';
    
    readyBtn.addEventListener('click', () => updateOrderStatus(order.id, 'ready'));
  } else if (order.status === 'ready') {
    acceptBtn.style.display = 'none';
    rejectBtn.style.display = 'none';
    readyBtn.style.display = 'none';
    completeBtn.style.display = 'inline-block';
    
    completeBtn.addEventListener('click', () => updateOrderStatus(order.id, 'completed'));
  } else {
    // For completed or cancelled orders, hide all action buttons
    const actionsDiv = orderElement.querySelector('.order-actions');
    if (actionsDiv) actionsDiv.style.display = 'none';
  }
  
  // Add click event to view order details
  orderCard.addEventListener('click', (e) => {
    if (!e.target.classList.contains('btn')) {
      showOrderDetails(order);
    }
  });
  
  return orderElement;
}

// Update order status
async function updateOrderStatus(orderId, newStatus) {
  try {
    showLoading(true);
    
    await db.collection('orders').doc(orderId).update({
      status: newStatus,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    // Update local orders array
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex !== -1) {
      orders[orderIndex].status = newStatus;
    }
    
    // Re-render orders
    renderOrders();
    
    showMessage(`Order marked as ${newStatus}`, 'success');
    
    // Close modal if open
    if (orderDetailsModal.classList.contains('active')) {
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
      <p><strong>Order Time:</strong> ${order.createdAt ? order.createdAt.toDate().toLocaleString() : 'N/A'}</p>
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
  
  // Sign out
  const signOutButtons = document.querySelectorAll('#side-menu-signout, .signout-button');
  signOutButtons.forEach(button => {
    button.addEventListener('click', handleSignOut);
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

// Setup sidebar functionality
function setupSidebar() {
  const hamburger = document.getElementById('hamburger');
  const sideMenu = document.querySelector('.side-menu');
  const overlay = document.querySelector('.overlay');
  const container = document.querySelector('.container');
  const header = document.querySelector('.header');
  
  // Function to update menu state
  function updateMenuState(isOpen) {
    if (isOpen) {
      // Menu is opening
      document.body.classList.add('drawer-open');
      
      // Show overlay on mobile
      if (window.innerWidth <= 992) {
        if (overlay) {
          overlay.style.display = 'block';
          // Trigger reflow
          void overlay.offsetWidth;
          overlay.style.opacity = '1';
        }
        // Disable body scroll on mobile
        document.body.style.overflow = 'hidden';
      }
      
      // Update hamburger icon
      if (hamburger) {
        hamburger.innerHTML = '<i class="fas fa-times"></i>';
        hamburger.setAttribute('aria-expanded', 'true');
      }
      
      localStorage.setItem('sideMenuOpen', 'true');
    } else {
      // Menu is closing
      document.body.classList.remove('drawer-open');
      
      // Hide overlay
      if (overlay) {
        overlay.style.opacity = '0';
        // Remove overlay after transition
        setTimeout(() => {
          if (overlay) overlay.style.display = 'none';
        }, 300);
      }
      
      // Re-enable body scroll
      document.body.style.overflow = '';
      
      // Update hamburger icon
      if (hamburger) {
        hamburger.innerHTML = '<i class="fas fa-bars"></i>';
        hamburger.setAttribute('aria-expanded', 'false');
      }
      
      localStorage.removeItem('sideMenuOpen');
    }
  }
  
  // Initialize hamburger button
  if (hamburger) {
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !document.body.classList.contains('drawer-open');
      updateMenuState(isOpen);
    });
    
    // Add keyboard support
    hamburger.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        const isOpen = !document.body.classList.contains('drawer-open');
        updateMenuState(isOpen);
      }
    });
    
    // Set initial ARIA attributes
    hamburger.setAttribute('aria-label', 'Toggle menu');
    hamburger.setAttribute('tabindex', '0');
    hamburger.setAttribute('role', 'button');
  }
  
  // Close menu when clicking on overlay (mobile only)
  if (overlay) {
    overlay.addEventListener('click', () => {
      if (window.innerWidth <= 992 && document.body.classList.contains('drawer-open')) {
        updateMenuState(false);
      }
    });
  }
  
  // Close menu when pressing Escape key or clicking outside on mobile
  function handleOutsideClick(e) {
    const isClickInside = sideMenu.contains(e.target) || hamburger.contains(e.target);
    if (!isClickInside && window.innerWidth <= 992 && document.body.classList.contains('drawer-open')) {
      updateMenuState(false);
    }
  }
  
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && document.body.classList.contains('drawer-open')) {
      updateMenuState(false);
    }
  });
  
  // Handle window resize
  function handleResize() {
    if (window.innerWidth > 992) {
      // On desktop, ensure menu is open if it was open before
      if (localStorage.getItem('sideMenuOpen') === 'true') {
        document.body.classList.add('drawer-open');
        if (overlay) overlay.style.display = 'none';
      }
    } else {
      // On mobile, close menu if open when resizing to mobile
      if (document.body.classList.contains('drawer-open')) {
        if (overlay) {
          overlay.style.display = 'block';
          overlay.style.opacity = '1';
        }
      }
    }
  }
  
  window.addEventListener('resize', handleResize);
  
  // Cleanup event listeners
  return () => {
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('click', handleOutsideClick);
  };
  
  // Initialize side menu state on page load
  if (localStorage.getItem('sideMenuOpen') === 'true') {
    updateMenuState(true);
  }
  
  // Add click outside handler for mobile
  document.addEventListener('click', handleOutsideClick);
  
  // Initial check for responsive behavior
  handleResize();
  
  return () => {
    // Cleanup event listeners
    window.removeEventListener('resize', handleResize);
    document.removeEventListener('click', handleOutsideClick);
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
function updateUserProfile(user) {
  // Update profile picture if available
  if (user.photoURL) {
    document.querySelectorAll('.user-avatar').forEach(img => {
      img.src = user.photoURL;
    });
  }
  
  // Update name and email
  if (user.displayName) {
    document.querySelectorAll('.user-name').forEach(el => {
      el.textContent = user.displayName;
    });
  }
  
  if (user.email) {
    document.querySelectorAll('.user-email').forEach(el => {
      el.textContent = user.email;
    });
  }
}
