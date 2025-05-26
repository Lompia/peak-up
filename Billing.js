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
const tabButtons = document.querySelectorAll('.tab-button');
const tabContents = document.querySelectorAll('.tab-content');
const billingTableBody = document.getElementById('billing-table-body');
const emptyState = document.getElementById('empty-state');
const loader = document.getElementById('loader');
const signOutBtn = document.querySelector('.sign-out-button');
const signoutModal = document.getElementById('signout-modal');
const cancelSignoutBtn = document.getElementById('cancel-signout');
const confirmSignoutBtn = document.getElementById('confirm-signout');

// State
let currentVendorId = null;
let ordersData = [];

// Initialize the page
document.addEventListener('DOMContentLoaded', () => {
  checkAuthState();
  setupEventListeners();
});

// Clean up when the user navigates away
window.addEventListener('beforeunload', () => {
  // Unsubscribe from the real-time listener to prevent memory leaks
  if (unsubscribeOrders) {
    unsubscribeOrders();
    unsubscribeOrders = null;
  }
});

// Check authentication state
function checkAuthState() {
  showLoading(true);
  auth.onAuthStateChanged((user) => {
    if (user) {
      // User is signed in
      currentVendorId = user.uid;
      loadOrders();
    } else {
      // No user is signed in, redirect to login
      window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
    }
  });
}

// Setup event listeners
function setupEventListeners() {
  // Tab switching
  tabButtons.forEach(button => {
    button.addEventListener('click', () => {
      const tabName = button.getAttribute('data-tab');
      switchTab(tabName);
    });
  });

  // Sign out button
  if (signOutBtn) {
    signOutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      signoutModal.style.display = 'flex';
    });
  }

  // Cancel sign out
  if (cancelSignoutBtn) {
    cancelSignoutBtn.addEventListener('click', () => {
      signoutModal.style.display = 'none';
    });
  }

  // Confirm sign out
  if (confirmSignoutBtn) {
    confirmSignoutBtn.addEventListener('click', () => {
      auth.signOut().then(() => {
        window.location.href = 'CustomerLogin/UserLogin/UserLogin.html';
      }).catch((error) => {
        console.error('Error signing out:', error);
      });
    });
  }
}

// Switch between tabs
function switchTab(tabName) {
  // Update active tab button
  tabButtons.forEach(button => {
    if (button.getAttribute('data-tab') === tabName) {
      button.classList.add('active');
    } else {
      button.classList.remove('active');
    }
  });

  // Update active tab content
  tabContents.forEach(content => {
    if (content.id === `${tabName}-content`) {
      content.classList.add('active');
    } else {
      content.classList.remove('active');
    }
  });
}

// Store the unsubscribe function for the listener
let unsubscribeOrders = null;

// Load orders from Firestore using real-time listener - same as VendorOrder.js
function loadOrders() {
  try {
    showLoading(true);
    hideEmptyState();
    
    // If there's an existing listener, unsubscribe from it first
    if (unsubscribeOrders) {
      unsubscribeOrders();
    }

    // Set up the real-time listener - fetching all orders without vendor filtering
    console.log('Setting up real-time orders listener');
    unsubscribeOrders = db
      .collection('orders')
      .orderBy('createdAt', 'desc')
      .onSnapshot(async (querySnapshot) => {
        try {
          console.log('Received orders snapshot with', querySnapshot.size, 'orders');
          
          if (querySnapshot.empty) {
            console.log('No orders found in the database');
            ordersData = [];
            showEmptyState();
            showLoading(false);
            return;
          }
          
          // Process orders data
          const orderPromises = [];
          
          querySnapshot.forEach(doc => {
            const orderData = {
              id: doc.id,
              ...doc.data(),
              // Ensure createdAt is a Date object
              createdAt: doc.data().createdAt?.toDate() || new Date()
            };
            
            console.log('Processing order:', orderData.id, 'with status:', orderData.status);
            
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
          ordersData = await Promise.all(orderPromises);
          
          console.log('Total orders after processing:', ordersData.length);
          
          // Sort by createdAt in descending order (newest first)
          ordersData.sort((a, b) => b.createdAt - a.createdAt);

          // Render the orders in the table
          renderBillingTable();
          showLoading(false);
        } catch (error) {
          console.error('Error processing orders:', error);
          showEmptyState();
          showLoading(false);
        }
      }, (error) => {
        console.error('Error in orders snapshot listener:', error);
        showEmptyState();
        showLoading(false);
      });
  } catch (error) {
    console.error('Error setting up orders listener:', error);
    showEmptyState();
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

    // Try to get user data from students collection first
    let userDoc = await db.collection('students').doc(order.userId).get();
    let userType = 'student';

    // If not found in students, try faculty collection
    if (!userDoc.exists) {
      userDoc = await db.collection('faculty').doc(order.userId).get();
      userType = 'faculty';
    }

    // If not found in faculty, try users collection
    if (!userDoc.exists) {
      userDoc = await db.collection('users').doc(order.userId).get();
      userType = 'user';
    }

    if (userDoc.exists) {
      const userData = userDoc.data();
      const firstName = userData.firstName || '';
      const lastName = userData.lastName || '';
      const name = userData.name || `${firstName} ${lastName}`.trim();
      
      return {
        customerName: name || 'Unknown Customer',
        userType: userType
      };
    }
    
    return { 
      customerName: 'Unknown Customer',
      userType: 'unknown'
    };
  } catch (error) {
    console.error('Error fetching customer info:', error);
    return { 
      customerName: 'Unknown Customer',
      userType: 'unknown'
    };
  }
}

// Render the billing table with all orders
function renderBillingTable() {
  try {
    if (!billingTableBody) {
      console.error('Billing table body not found');
      return;
    }

    // Clear the table body
    billingTableBody.innerHTML = '';

    if (ordersData.length === 0) {
      showEmptyState();
      return;
    }

    // Hide empty state
    hideEmptyState();

    // Add each order to the table
    ordersData.forEach(order => {
    const row = document.createElement('tr');
    
    // Add click event to show order details (could be expanded in future)
    row.classList.add('order-row');
    row.setAttribute('data-order-id', order.id);
    
    // Format the order ID (first 6 characters or order number if available)
    let orderId = order.orderNumber || order.id.substring(0, 6);
    if (orderId.length > 10) {
      // If it's a long order number like PUP-CDO-20250527-1234, show only the last part
      const parts = orderId.split('-');
      if (parts.length > 2) {
        orderId = `#${parts[parts.length - 1]}`;
      } else {
        orderId = `#${orderId.substring(0, 6)}`;
      }
    } else {
      orderId = `#${orderId}`;
    }
    
    // Format the date
    const orderDate = formatDate(order.createdAt);
    
    // Format the amount with currency symbol
    const amount = formatCurrency(order.total || 0);
    
    // Create the status badge
    const statusBadge = createStatusBadge(order.status);
    
    // Get customer name with user type indicator
    let customerName = order.customerName || 'Unknown Customer';
    if (order.userType && order.userType !== 'unknown') {
      const userTypeLabel = order.userType === 'faculty' ? 'Faculty' : 'Student';
      customerName = `${customerName} <span class="user-type-label">${userTypeLabel}</span>`;
    }
    
    // Set the row HTML
    row.innerHTML = `
      <td>${orderId}</td>
      <td>${customerName}</td>
      <td>${amount}</td>
      <td>${statusBadge}</td>
      <td>${orderDate}</td>
    `;
    
    billingTableBody.appendChild(row);
    });
    
    // Add click event listeners to rows for potential future expansion
    document.querySelectorAll('.order-row').forEach(row => {
      row.addEventListener('click', () => {
        const orderId = row.getAttribute('data-order-id');
        // Could expand this to show order details in a modal
        console.log('Order clicked:', orderId);
      });
    });
  } catch (error) {
    console.error('Error rendering billing table:', error);
  }
}

// Create a status badge HTML
function createStatusBadge(status) {
  if (!status) return '<span class="status-badge status-pending">pending</span>';
  
  return `<span class="status-badge status-${status}">${status}</span>`;
}

// Format date to readable string
function formatDate(date) {
  if (!date) return 'N/A';
  
  try {
    // Convert to Date object if it's not already
    const dateObj = date instanceof Date ? date : new Date(date);
    
    // Format date: May 27, 2025 - 10:30 AM
    return dateObj.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      hour12: true
    });
  } catch (error) {
    console.error('Error formatting date:', error);
    return 'Invalid Date';
  }
}

// Format currency with PHP symbol
function formatCurrency(amount) {
  return `₱${parseFloat(amount).toFixed(2)}`;
}

// Show/hide loading state
function showLoading(show) {
  if (!loader) return;
  
  if (show) {
    loader.style.display = 'flex';
  } else {
    loader.style.display = 'none';
  }
}

// Show empty state
function showEmptyState() {
  if (!emptyState) return;
  
  emptyState.style.display = 'flex';
  
  if (billingTableBody) {
    billingTableBody.innerHTML = '';
  }
}

// Hide empty state
function hideEmptyState() {
  if (!emptyState) return;
  
  emptyState.style.display = 'none';
}