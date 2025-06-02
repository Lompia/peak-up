import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, limit } from './AdminFirebaseConfig.js';
import { initializeNotifications } from './AdminNotifications.js';

// DOM Elements
const menuToggle = document.querySelector('.menu-toggle');
const sidebar = document.querySelector('.sidebar');
const adminProfile = document.querySelector('.admin-profile');
const signoutModal = document.getElementById('signout-modal');
const cancelButton = document.querySelector('.cancel-button');
const signoutButton = document.querySelector('.signout-button');
const notificationBtn = document.querySelector('.notification-btn');
const notificationBadge = document.querySelector('.notification-badge');
const actionCards = document.querySelectorAll('.action-card');
const sidebarSignout = document.getElementById('sidebar-signout');

// Initialize auth state
initializeAuthState((user) => {
  // Load admin data when user is authenticated
  loadAdminData(user);
});

// Load admin data
function loadAdminData(user) {
  // Load statistics
  loadStatistics();
  
  // Load recent activity
  loadRecentActivity();
  
  // Load system status
  loadSystemStatus();
  
  // Initialize notifications
  initializeNotifications();
}

// Load statistics
function loadStatistics() {
  try {
    // Query orders collection
    const ordersQuery = query(collection(db, 'orders'));
    const usersQuery = query(collection(db, 'students'));
    const vendorsQuery = query(collection(db, 'vendors'));

    // Listen for orders changes
    onSnapshot(ordersQuery, 
      (snapshot) => {
        const totalOrders = snapshot.size;
        const todayOrders = snapshot.docs.filter(doc => {
          const orderDate = doc.data().createdAt?.toDate();
          return orderDate && isToday(orderDate);
        }).length;

        // Update UI
        updateStatisticsUI({
          totalOrders,
          todayOrders,
          activeUsers: 0, // Will be updated by users query
          vendorStatus: 'Active' // Will be updated by vendors query
        });
      },
      (error) => {
        console.error("Error loading orders:", error);
        updateStatisticsUI({
          totalOrders: 0,
          todayOrders: 0,
          activeUsers: 0,
          vendorStatus: 'Error'
        });
      }
    );

    // Listen for users changes
    onSnapshot(usersQuery, 
      (snapshot) => {
        const activeUsers = snapshot.size;
        updateStatisticsUI({
          activeUsers
        });
      },
      (error) => {
        console.error("Error loading users:", error);
        updateStatisticsUI({
          activeUsers: 0
        });
      }
    );

    // Listen for vendors changes
    onSnapshot(vendorsQuery, 
      (snapshot) => {
        const vendorStatus = snapshot.size > 0 ? 'Active' : 'Inactive';
        updateStatisticsUI({
          vendorStatus
        });
      },
      (error) => {
        console.error("Error loading vendors:", error);
        updateStatisticsUI({
          vendorStatus: 'Error'
        });
      }
    );
  } catch (error) {
    console.error("Error in loadStatistics:", error);
  }
}

// Update statistics UI
function updateStatisticsUI(data) {
  const totalOrdersEl = document.querySelector('.stat-value:nth-child(1)');
  const activeUsersEl = document.querySelector('.stat-value:nth-child(2)');
  const vendorStatusEl = document.querySelector('.stat-value:nth-child(3)');

  if (totalOrdersEl && data.totalOrders !== undefined) {
    totalOrdersEl.textContent = data.totalOrders;
  }
  if (activeUsersEl && data.activeUsers !== undefined) {
    activeUsersEl.textContent = data.activeUsers;
  }
  if (vendorStatusEl && data.vendorStatus !== undefined) {
    vendorStatusEl.textContent = data.vendorStatus;
  }
}

// Load recent activity
function loadRecentActivity() {
  try {
    const activityQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    onSnapshot(activityQuery, 
      (snapshot) => {
        const activityList = document.querySelector('.activity-list');
        if (!activityList) return;

        activityList.innerHTML = '';
        snapshot.forEach(doc => {
          const order = doc.data();
          const activityItem = createActivityItem({
            type: 'order',
            id: doc.id,
            text: `New order from ${order.customerName}`,
            time: order.createdAt
          });
          activityList.appendChild(activityItem);
        });
      },
      (error) => {
        console.error("Error loading recent activity:", error);
        const activityList = document.querySelector('.activity-list');
        if (activityList) {
          activityList.innerHTML = '<div class="activity-item">Error loading activity</div>';
        }
      }
    );
  } catch (error) {
    console.error("Error in loadRecentActivity:", error);
  }
}

// Create activity item
function createActivityItem(activity) {
  const item = document.createElement('div');
  item.className = 'activity-item';
  item.innerHTML = `
    <div class="activity-icon">
      <i class="fas ${getActivityIcon(activity.type)}"></i>
    </div>
    <div class="activity-details">
      <p class="activity-text">${activity.text}</p>
      <p class="activity-time">${formatTimestamp(activity.time)}</p>
    </div>
    <button class="activity-action" onclick="handleActivityAction('${activity.type}', '${activity.id}')">
      View
    </button>
  `;
  return item;
}

// Get activity icon
function getActivityIcon(type) {
  switch (type) {
    case 'order':
      return 'fa-shopping-cart';
    case 'user':
      return 'fa-user';
    case 'vendor':
      return 'fa-store';
    default:
      return 'fa-bell';
  }
}

// Format timestamp
function formatTimestamp(timestamp) {
  if (!timestamp) return '';
  const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
  const now = new Date();
  const diff = now - date;
  
  // Less than 1 minute
  if (diff < 60000) {
    return 'Just now';
  }
  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  }
  // Less than 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  }
  // More than 24 hours
  return date.toLocaleDateString();
}

// Load system status
function loadSystemStatus() {
  // For now, we'll just set everything as operational
  // In a real application, you would check actual system status
  updateSystemStatusUI({
    server: 'Operational',
    database: 'Operational',
    api: 'Operational',
    payment: 'Operational'
  });
}

// Update system status UI
function updateSystemStatusUI(data) {
  const statusItems = document.querySelectorAll('.status-item');
  statusItems.forEach(item => {
    const statusDot = item.querySelector('.status-dot');
    const statusText = item.querySelector('.status-details span:last-child');
    if (statusDot && statusText) {
      statusDot.className = 'status-dot online';
      statusText.textContent = 'Operational';
    }
  });
}

// Handle activity action
function handleActivityAction(type, id) {
  switch (type) {
    case 'order':
      window.location.href = `AdminManageOrders.html?order=${id}`;
      break;
    case 'user':
      window.location.href = `AdminUserManagement.html?user=${id}`;
      break;
    case 'vendor':
      window.location.href = `AdminVendorManagement.html?vendor=${id}`;
      break;
  }
}

// Helper function to check if a date is today
function isToday(date) {
  const today = new Date();
  return date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
}

// Event Listeners
menuToggle.addEventListener('click', () => {
  sidebar.classList.toggle('active');
});

// Show signout modal when clicking profile or sidebar logout
adminProfile.addEventListener('click', () => {
  signoutModal.style.display = 'flex';
  setTimeout(() => signoutModal.classList.add('show'), 10);
});

sidebarSignout.addEventListener('click', (e) => {
  e.preventDefault();
  signoutModal.style.display = 'flex';
  setTimeout(() => signoutModal.classList.add('show'), 10);
});

// Hide signout modal when clicking cancel
cancelButton.addEventListener('click', () => {
  signoutModal.classList.remove('show');
  setTimeout(() => signoutModal.style.display = 'none', 300);
});

// Handle signout
signoutButton.addEventListener('click', () => {
  auth.signOut().then(() => {
    window.location.href = 'login.html';
  }).catch((error) => {
    console.error("Error signing out:", error);
  });
});

// Close modal when clicking outside
window.addEventListener('click', (e) => {
  if (e.target === signoutModal) {
    signoutModal.classList.remove('show');
    setTimeout(() => signoutModal.style.display = 'none', 300);
  }
});

// Handle notification click
notificationBtn.addEventListener('click', () => {
  // Implement notification panel
  console.log('Show notifications');
});

// Handle quick actions
actionCards.forEach(card => {
  card.addEventListener('click', () => {
    const action = card.getAttribute('data-action');
    switch (action) {
      case 'orders':
        window.location.href = 'AdminManageOrders.html';
        break;
      case 'vendor':
        window.location.href = 'AdminVendorManagement.html';
        break;
      case 'users':
        window.location.href = 'AdminUserManagement.html';
        break;
      case 'menu':
        window.location.href = 'AdminMenuInventory.html';
        break;
    }
  });
}); 