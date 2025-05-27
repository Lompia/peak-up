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

// Load user data into side menu
async function loadUserData(user) {
  if (!user) return;
  
  const userNameElement = document.getElementById('user-name');
  const userEmailElement = document.getElementById('user-email');
  const userAvatarElement = document.getElementById('user-avatar-img');
  
  try {
    // Get vendor data from Firestore
    const vendorDoc = await db.collection('vendors').doc(user.uid).get();
    
    if (vendorDoc.exists) {
      const vendorData = vendorDoc.data();
      
      // Update name - use only the given name if available, fallback to displayName or email
      if (userNameElement) {
        const givenName = vendorData.personal?.givenName || '';
        
        if (givenName) {
          // Only use the given name (first name)
          userNameElement.textContent = givenName;
        } else if (user.displayName) {
          // If no given name, try to extract first name from displayName
          const firstName = user.displayName.split(' ')[0];
          userNameElement.textContent = firstName;
        } else {
          // Fallback to email username if nothing else is available
          const emailUsername = user.email ? user.email.split('@')[0] : 'Vendor';
          userNameElement.textContent = emailUsername;
        }
      }
      
      // Update profile picture - check for base64 image first, then URL, then fallback to auth photo
      if (userAvatarElement) {
        if (vendorData.profilePictureBase64 && vendorData.profilePictureMimeType) {
          // Use base64 encoded image
          const imgSrc = `data:${vendorData.profilePictureMimeType};base64,${vendorData.profilePictureBase64}`;
          userAvatarElement.innerHTML = `
            <img src="${imgSrc}" 
                 alt="Profile" 
                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid #4CAF50;">
          `;
        } else if (vendorData.profilePictureUrl) {
          // Fallback to URL if base64 not available
          userAvatarElement.innerHTML = `
            <img src="${vendorData.profilePictureUrl}" 
                 alt="Profile" 
                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid #4CAF50;">
          `;
        } else if (user.photoURL) {
          // Fallback to auth photoURL
          userAvatarElement.innerHTML = `
            <img src="${user.photoURL}" 
                 alt="Profile" 
                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid #4CAF50;">
          `;
        } else {
          // Default avatar if no image is available
          userAvatarElement.innerHTML = `
            <div style="width: 100%; height: 100%; border-radius: 50%; background-color: #e0e0e0; display: flex; align-items: center; justify-content: center; border: 1px solid #4CAF50;">
              <i class="fas fa-user" style="font-size: 18px; color: #666;"></i>
            </div>
          `;
        }
      }
    } else {
      // Fallback to auth data if no vendor document exists
      if (userNameElement) {
        userNameElement.textContent = user.displayName || (user.email ? user.email.split('@')[0] : 'Vendor');
      }
      
      if (userAvatarElement) {
        if (user.photoURL) {
          userAvatarElement.innerHTML = `
            <img src="${user.photoURL}" 
                 alt="Profile" 
                 style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid #4CAF50;">
          `;
        } else {
          // Default avatar if no image is available
          userAvatarElement.innerHTML = `
            <div style="width: 100%; height: 100%; border-radius: 50%; background-color: #e0e0e0; display: flex; align-items: center; justify-content: center; border: 1px solid #4CAF50;">
              <i class="fas fa-user" style="font-size: 18px; color: #666;"></i>
            </div>
          `;
        }
      }
    }
    
    // Always update email if available
    if (userEmailElement && user.email) {
      userEmailElement.textContent = user.email;
    }
    
  } catch (error) {
    console.error('Error loading vendor data:', error);
    
    // Fallback to basic auth data if there's an error
    if (userNameElement) {
      userNameElement.textContent = user.displayName || (user.email ? user.email.split('@')[0] : 'Vendor');
    }
    
    if (userEmailElement && user.email) {
      userEmailElement.textContent = user.email;
    }
    
    if (userAvatarElement) {
      if (user.photoURL) {
        userAvatarElement.innerHTML = `
          <img src="${user.photoURL}" 
               alt="Profile" 
               style="width: 100%; height: 100%; border-radius: 50%; object-fit: cover; border: 1px solid #4CAF50;">
        `;
      } else {
        // Default avatar if no image is available
        userAvatarElement.innerHTML = `
          <div style="width: 100%; height: 100%; border-radius: 50%; background-color: #e0e0e0; display: flex; align-items: center; justify-content: center; border: 1px solid #4CAF50;">
            <i class="fas fa-user" style="font-size: 18px; color: #666;"></i>
          </div>
        `;
      }
    }
  }
}

// Check authentication state
function checkAuthState() {
  showLoading(true);
  auth.onAuthStateChanged((user) => {
    // Load user data into side menu if user is logged in
    if (user) {
      loadUserData(user);
    }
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

// Toggle side menu
function toggleSideMenu() {
  document.body.classList.toggle('drawer-open');
  
  // Toggle overflow hidden on body when menu is open to prevent scrolling
  if (document.body.classList.contains('drawer-open')) {
    document.body.style.overflow = 'hidden';
  } else {
    document.body.style.overflow = '';
  }
}

// Close side menu when clicking on overlay
function setupOverlayClick() {
  const overlay = document.querySelector('.overlay');
  if (overlay) {
    overlay.addEventListener('click', () => {
      if (document.body.classList.contains('drawer-open')) {
        toggleSideMenu();
      }
    });
  }
}

// Setup event listeners
function setupEventListeners() {
  // Hamburger menu toggle
  const hamburger = document.getElementById('hamburger');
  if (hamburger) {
    hamburger.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleSideMenu();
    });
  }
  
  // Setup overlay click to close menu
  setupOverlayClick();
  
  // Close menu when clicking on a menu item
  const menuItems = document.querySelectorAll('.dashboard-item');
  menuItems.forEach(item => {
    item.addEventListener('click', () => {
      if (document.body.classList.contains('drawer-open')) {
        toggleSideMenu();
      }
    });
  });
  
  // Handle sign out from side menu
  const sideMenuSignOut = document.getElementById('side-menu-signout');
  if (sideMenuSignOut) {
    sideMenuSignOut.addEventListener('click', (e) => {
      e.preventDefault();
      signoutModal.style.display = 'flex';
    });
  }

  // Tab switching - simplified since we only have one tab
  const ordersTab = document.querySelector('.tab-button[data-tab="orders"]');
  if (ordersTab) {
    ordersTab.addEventListener('click', () => {
      switchTab('orders');
    });
  }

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
  // Since we only have one tab now, just make sure it's active
  const ordersTab = document.querySelector('.tab-button[data-tab="orders"]');
  const ordersContent = document.getElementById('orders-content');
  
  if (ordersTab && ordersContent) {
    ordersTab.classList.add('active');
    ordersContent.classList.add('active');
  }
}

// Store the unsubscribe function for the listener
let unsubscribeOrders = null;

// Load orders from Firestore using real-time listener and save to billing collection
function loadOrders() {
  try {
    showLoading(true);
    hideEmptyState();
    
    // If there's an existing listener, unsubscribe from it first
    if (unsubscribeOrders) {
      unsubscribeOrders();
    }

    // Set up the real-time listener - fetching only completed and cancelled orders
    console.log('Setting up real-time orders listener for completed and cancelled orders');
    unsubscribeOrders = db
      .collection('orders')
      .where('status', 'in', ['completed', 'cancelled'])
      .orderBy('createdAt', 'desc')
      .onSnapshot(async (querySnapshot) => {
        try {
          console.log('Received orders snapshot with', querySnapshot.size, 'orders');
          
          if (querySnapshot.empty) {
            console.log('No orders found in the database');
            ordersData = [];
            renderBillingTable();
            showLoading(false);
            return;
          }
          
          // Process orders
          const orders = [];
          
          // Process each order document
          for (const doc of querySnapshot.docs) {
            const orderData = doc.data();
            const order = {
              id: doc.id,
              ...orderData
            };
            
            // Convert Firestore timestamp to Date
            if (order.createdAt && typeof order.createdAt.toDate === 'function') {
              order.createdAt = order.createdAt.toDate();
            }
            
            // Fetch customer info if not already included
            if (!order.customerName) {
              const customerInfo = await fetchCustomerInfo(order);
              order.customerName = customerInfo.customerName;
              order.userType = customerInfo.userType;
            }
            
            // Save order to billing collection if it doesn't exist there yet
            await saveToBillingCollection(order);
            
            orders.push(order);
          }
          
          // Update state and render
          ordersData = orders;
          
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

// Save order data to the billing collection
async function saveToBillingCollection(order) {
  try {
    // Only save completed or cancelled orders to billing collection
    if (order.status !== 'completed' && order.status !== 'cancelled') {
      console.log(`Skipping order ${order.id} with status ${order.status} - not eligible for billing`);
      return false;
    }
    
    // Check if this order already exists in the billing collection
    const billingRef = db.collection('billing').doc(order.id);
    const billingDoc = await billingRef.get();
    
    if (!billingDoc.exists) {
      console.log(`Saving order ${order.id} with status ${order.status} to billing collection`);
      
      // Create a billing record with necessary fields
      const billingData = {
        orderId: order.id,
        customerId: order.customerId || order.userId || null, // Use userId as fallback or null if both are undefined
        customerName: order.customerName,
        userType: order.userType,
        vendorId: order.vendorId,
        total: order.total || 0,
        status: order.status || 'pending',
        items: order.items || [],
        createdAt: order.createdAt,
        billingDate: new Date(), // When this billing record was created
        isPaid: order.status === 'completed', // Set paid status based on order status
        paymentMethod: order.paymentMethod || 'cash', // Default to cash if not specified
        notes: `Billing record created from order ${order.id}`
      };
      
      // Save to billing collection
      await billingRef.set(billingData);
      console.log(`Successfully saved to billing collection: ${order.id}`);
      return true;
    } else {
      // Billing record already exists, check if it needs updating
      const existingData = billingDoc.data();
      
      // Only update if order status has changed
      if (existingData.status !== order.status) {
        console.log(`Updating billing record ${order.id} with new status: ${order.status}`);
        
        await billingRef.update({
          status: order.status,
          isPaid: order.status === 'completed',
          lastUpdated: new Date()
        });
        
        console.log(`Successfully updated billing record: ${order.id}`);
      }
      
      return false; // No new record created
    }
  } catch (error) {
    console.error(`Error saving to billing collection:`, error);
    return false;
  }
}