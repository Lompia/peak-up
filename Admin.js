import { initializeAuthState, db, collection, query, where, onSnapshot, orderBy, limit, getDocs } from './AdminFirebaseConfig.js';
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
async function loadAdminData(user) {
  try {
    // Load statistics
    await loadStatistics();
    
    // Load recent activity
    await loadRecentActivity();
    
    // Load system status
    loadSystemStatus();
    
    // Initialize notifications
    initializeNotifications();
  } catch (error) {
    console.error("Error loading admin data:", error);
  }
}

// Load statistics
async function loadStatistics() {
  try {
    // Simple queries without any filters or ordering
    const ordersQuery = query(collection(db, 'orders'));
    const studentsQuery = query(collection(db, 'students'));
    const facultyQuery = query(collection(db, 'faculty'));
    const vendorsQuery = query(collection(db, 'vendors'));
    const billingQuery = query(collection(db, 'billing'));

    // Get all data at once
    const [ordersSnapshot, studentsSnapshot, facultySnapshot, vendorsSnapshot, billingSnapshot] = await Promise.all([
      getDocs(ordersQuery),
      getDocs(studentsQuery),
      getDocs(facultyQuery),
      getDocs(vendorsQuery),
      getDocs(billingQuery)
    ]);

    // Calculate statistics
    const totalOrders = ordersSnapshot.docs.filter(doc => {
      const status = doc.data().status;
      return ['pending', 'preparing', 'ready'].includes(status);
    }).length;

    const todayOrders = ordersSnapshot.docs.filter(doc => {
      const orderDate = doc.data().createdAt?.toDate();
      return orderDate && isToday(orderDate);
    }).length;

    const studentCount = studentsSnapshot.size;
    const facultyCount = facultySnapshot.size;
    const vendorStatus = vendorsSnapshot.size > 0 ? 'Active' : 'Inactive';

    // Calculate total revenue from billing
    const totalRevenue = billingSnapshot.docs.reduce((sum, doc) => {
      const amount = doc.data().totalAmount || 0;
      return sum + amount;
    }, 0);

    // Update UI with all statistics
    updateStatisticsUI({
      totalOrders,
      todayOrders,
      activeUsers: studentCount + facultyCount,
      vendorStatus,
      totalRevenue
    });

    // Log the counts for debugging
    console.log('Orders by status:', {
      pending: ordersSnapshot.docs.filter(doc => doc.data().status === 'pending').length,
      preparing: ordersSnapshot.docs.filter(doc => doc.data().status === 'preparing').length,
      ready: ordersSnapshot.docs.filter(doc => doc.data().status === 'ready').length,
      total: totalOrders
    });

    console.log('Total Revenue:', totalRevenue);

  } catch (error) {
    console.error("Error in loadStatistics:", error);
    // Update UI with error state
    updateStatisticsUI({
      totalOrders: 0,
      todayOrders: 0,
      activeUsers: 0,
      vendorStatus: 'Error',
      totalRevenue: 0
    });
  }
}

// Update statistics UI
function updateStatisticsUI(data) {
  // Update total orders
  const totalOrdersEl = document.querySelector('.stat-card:nth-child(1) .stat-value');
  if (totalOrdersEl && data.totalOrders !== undefined) {
    totalOrdersEl.textContent = data.totalOrders;
  }

  // Update active users
  const activeUsersEl = document.querySelector('.stat-card:nth-child(2) .stat-value');
  if (activeUsersEl && data.activeUsers !== undefined) {
    activeUsersEl.textContent = data.activeUsers;
  }

  // Update vendor status
  const vendorStatusEl = document.querySelector('.stat-card:nth-child(3) .stat-value');
  if (vendorStatusEl && data.vendorStatus !== undefined) {
    vendorStatusEl.textContent = data.vendorStatus;
  }

  // Update total revenue
  const totalRevenueEl = document.querySelector('.stat-card:nth-child(4) .stat-value');
  if (totalRevenueEl && data.totalRevenue !== undefined) {
    totalRevenueEl.textContent = `₱${data.totalRevenue.toFixed(2)}`;
  }

  // Hide the change indicator for total orders
  const changeElement = document.querySelector('.stat-card:nth-child(1) .stat-change');
  if (changeElement) {
    changeElement.style.display = 'none';
  }
}

// Load recent activity
async function loadRecentActivity() {
  try {
    const activityQuery = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const snapshot = await getDocs(activityQuery);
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
  } catch (error) {
    console.error("Error loading recent activity:", error);
    const activityList = document.querySelector('.activity-list');
    if (activityList) {
      activityList.innerHTML = '<div class="activity-item">Error loading activity</div>';
    }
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

// Function to count total orders
async function countTotalOrders() {
  try {
    const ordersRef = collection(db, 'orders');
    const statuses = ['pending', 'preparing', 'ready'];
    let totalOrders = 0;

    // Count orders for each status
    for (const status of statuses) {
      const q = query(ordersRef, where('status', '==', status));
      const querySnapshot = await getDocs(q);
      totalOrders += querySnapshot.size;
    }

    // Update the total orders display
    const totalOrdersElement = document.querySelector('.stat-card:nth-child(1) .stat-value');
    if (totalOrdersElement) {
      totalOrdersElement.textContent = totalOrders;
    }

    // Hide the change indicator
    const changeElement = document.querySelector('.stat-card:nth-child(1) .stat-change');
    if (changeElement) {
      changeElement.style.display = 'none';
    }
  } catch (error) {
    console.error('Error counting orders:', error);
  }
}

// Call the function when the page loads
document.addEventListener('DOMContentLoaded', () => {
  countTotalOrders();
}); 